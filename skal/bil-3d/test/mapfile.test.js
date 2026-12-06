// Maps apart from the game (Robin, 2026-11-20: "the system needs to be separated from the maps so that any maps can
// be used"): a map is a file in the form MAPS.md gives, read through `readMap`; the game names no map.
import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { readMap, startMap, startOf, MAP_VERSION } from '../src/sim/mapfile.js';
import { makeGridTown } from '../tools/gridtown.mjs';
import { buildWorld } from '../src/sim/world.js';
import { buildRoadGraph, route } from '../src/sim/roads.js';
import { placesOf } from '../src/sim/places.js';
import { nextDelivery } from '../src/sim/jobs.js';
import { newCar, stepCar } from '../src/sim/car.js';
import { TOWNS } from '../tools/towns.config.mjs';

const DIR = join(import.meta.dirname, '..', 'public', 'towns');
const index = JSON.parse(readFileSync(join(DIR, 'index.json'), 'utf8'));
const DT = 1 / 60;

/** The smallest map there can be: two streets that cross, drawn by hand. */
const byHand = () => ({
  v: 1,
  name: 'The Crossing',
  roads: [
    { k: 'street', n: 'Long Street', p: [-200, 0, 0, 0, 200, 0] },
    { k: 'street', n: 'Cross Street', p: [0, -200, 0, 0, 0, 200] },
  ],
});

describe('reading a map', () => {
  it('plays the smallest map there can be: two streets drawn by hand, everything else filled in', () => {
    const { map, problems, notes } = readMap(byHand(), { id: 'crossing' });
    expect(problems).toEqual([]);
    expect(map.id).toBe('crossing');
    expect(map.roads[0].w).toBe(7);
    expect(map.roads[0].d).toBe(1);
    expect(map.buildings).toEqual([]);
    expect(map.terrain).toBe(null);
    expect(map.bounds).toEqual({ minX: -240, maxX: 240, minZ: -240, maxZ: 240 });
    expect(notes.join(' ')).toMatch(/flat/);
    // The start is on a street, heading along it.
    const world = buildWorld(map);
    expect(world.onRoad(map.spawn.x, map.spawn.z)).toBe(true);
    expect(world.heightAt(map.spawn.x, map.spawn.z)).toBe(0);
    // A map with no places has nowhere to deliver to, and says so with a null, not a crash.
    const graph = buildRoadGraph(map.roads);
    const places = placesOf(map, graph, (x, z) => !world.collide(x, z, 2).hit);
    expect(places).toEqual([]);
    expect(nextDelivery(places, graph, map.spawn)).toBeNull();
    // A car drives it.
    let car = newCar(map.spawn);
    for (let i = 0; i < 240; i++) car = stepCar(car, { cruise: 12, steer: 0 }, DT, world);
    expect(Math.hypot(car.x - map.spawn.x, car.z - map.spawn.z)).toBeGreaterThan(25);
  });

  it('does not change the file it is given', () => {
    const raw = byHand();
    const before = JSON.stringify(raw);
    readMap(raw, { id: 'x' });
    expect(JSON.stringify(raw)).toBe(before);
  });

  it('says in plain words what is wrong with a map that cannot be played', () => {
    expect(readMap(null).problems[0]).toMatch(/not a map/);
    expect(readMap({ v: 1, id: 'a' }).problems.join(' ')).toMatch(/no roads/);
    expect(readMap({ ...byHand(), v: 7 }, { id: 'a' }).problems.join(' ')).toMatch(/version 7/);
    expect(readMap({ v: 1, id: 'a', roads: [{ k: 'river', p: [0, 0, 1, 1] }] }).problems.join(' ')).toMatch(/major, street, service or path/);
    expect(readMap({ v: 1, id: 'a', roads: [{ k: 'street', p: [0, 0, 1] }] }).problems.join(' ')).toMatch(/two points/);
    expect(readMap({ v: 1, id: 'a', roads: [{ k: 'path', p: [0, 0, 10, 0] }] }).problems.join(' ')).toMatch(/No road can be driven/);
    expect(readMap({ ...byHand(), buildings: [{ p: [0, 0, 1, 1] }] }, { id: 'a' }).problems.join(' ')).toMatch(/Building 0/);
    expect(readMap(byHand()).problems.join(' ')).toMatch(/needs an id/);
    expect(readMap({ ...byHand(), terrain: { cols: 3, rows: 3, step: 10, h: 'AAAA' } }, { id: 'a' }).problems.join(' ')).toMatch(/heights/);
    for (const bad of [null, {}, { v: 1 }, { v: 1, roads: 'x' }]) expect(readMap(bad).map).toBe(null);
  });

  it('keeps a map’s own start and bounds, and finds a start when it has none', () => {
    const raw = { ...byHand(), bounds: { minX: -300, maxX: 300, minZ: -300, maxZ: 300 }, spawn: { x: -100, z: 0, heading: 1.57 } };
    const { map } = readMap(raw, { id: 'a' });
    expect(map.bounds.minX).toBe(-300);
    expect(map.spawn.x).toBe(-100);
    const s = startOf(map);
    expect(Math.abs(s.x) + Math.abs(s.z)).toBeLessThanOrEqual(100);
  });

  it('starts a new game in the map the index marks, else the first', () => {
    expect(startMap({ towns: [{ id: 'a' }, { id: 'b', start: true }] })).toBe('b');
    expect(startMap({ towns: [{ id: 'a' }, { id: 'b' }] })).toBe('a');
    expect(startMap(index)).toBeTruthy();
    expect(MAP_VERSION).toBe(1);
  });
});

describe('every map the game lists', () => {
  for (const entry of index.towns) {
    it(`${entry.name} reads without a problem`, () => {
      const raw = JSON.parse(readFileSync(join(DIR, `${entry.id}.json`), 'utf8'));
      const { map, problems } = readMap(raw, { id: entry.id });
      expect(problems).toEqual([]);
      expect(map.id).toBe(entry.id);
    });
  }
});

// (Every made-up town of the list: the starter's own is one.)
describe('a made-up town (not from OpenStreetMap)', () => {
  for (const cfg of TOWNS.filter((t) => t.make === 'grid')) {
    const made = makeGridTown(cfg);

    it(`${cfg.id} is the same town every time, and the one in the game's folder`, () => {
      expect(JSON.stringify(makeGridTown(cfg))).toBe(JSON.stringify(made));
      expect(JSON.stringify(makeGridTown({ ...cfg, seed: (cfg.seed || 7) + 1 }))).not.toBe(JSON.stringify(made));
      expect(readFileSync(join(DIR, `${cfg.id}.json`), 'utf8'), `run npm run town ${cfg.id}`).toBe(JSON.stringify(made));
    });

    it(`${cfg.id} is a whole town: a start on a street, places, a way by road to each, hills, no house in a street`, () => {
      const { map, problems } = readMap(made);
      expect(problems).toEqual([]);
      const world = buildWorld(map);
      const graph = buildRoadGraph(map.roads);
      const free = (x, z) => !world.collide(x, z, 2).hit;
      expect(world.onRoad(map.spawn.x, map.spawn.z)).toBe(true);
      expect(world.collide(map.spawn.x, map.spawn.z, 1.25).hit).toBe(false);
      const places = placesOf(map, graph, free);
      for (const kind of ['station', 'supermarket', 'hotel']) expect(places.some((p) => p.kind === kind), kind).toBe(true);
      expect(places.find((p) => p.kind === 'station').name).toBe(`${cfg.name} Station`);
      for (const p of places) expect(route(graph, map.spawn, { x: p.sx, z: p.sz }), p.name).toBeTruthy();
      expect(world.heightAt(0, 0)).not.toBe(world.heightAt(200, 150));
      for (const r of map.roads) for (let i = 0; i < r.p.length; i += 2) expect(world.collide(r.p[i], r.p[i + 1], 1.5).hit, `${r.n} at ${r.p[i]}, ${r.p[i + 1]}`).toBe(false);
    });
  }
});

describe('the game names no map', () => {
  it('no file of the game holds the id or the name of a listed map', () => {
    const names = index.towns.flatMap((t) => [t.id, t.name]);
    const files = [];
    const walk = (dir) => {
      for (const f of readdirSync(dir)) {
        const p = join(dir, f);
        if (statSync(p).isDirectory()) walk(p);
        else if (f.endsWith('.js')) files.push(p);
      }
    };
    walk(join(import.meta.dirname, '..', 'src'));
    const found = [];
    for (const f of files) {
      // Comments may tell where a rule came from; the code may not depend on a map.
      const code = readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
      for (const n of names) if (code.includes(`'${n}'`) || code.includes(`"${n}"`) || code.includes(`\`${n}\``) || new RegExp(`\\b${n}\\b\\s*:`).test(code)) found.push(`${f}: ${n}`);
    }
    expect(found).toEqual([]);
  });
});
