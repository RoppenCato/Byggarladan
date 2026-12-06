import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { buildRoadGraph } from '../src/sim/roads.js';
import { placesOf, placeAt } from '../src/sim/places.js';
import { nextDelivery } from '../src/sim/jobs.js';
import { buildWorld } from '../src/sim/world.js';

// The places with a drive-in spot, and the one job that goes to them. Every town of the list is tried.
const DIR = new URL('../public/towns/', import.meta.url);
const index = JSON.parse(readFileSync(new URL('index.json', DIR), 'utf8'));
const load = (id) => JSON.parse(readFileSync(new URL(`${id}.json`, DIR), 'utf8'));

describe('the places of the towns', () => {
  for (const { id } of index.towns) {
    const town = load(id);
    const world = buildWorld(town);
    const graph = buildRoadGraph(town.roads);
    const free = (x, z) => !world.collide(x, z, 2).hit;
    const places = placesOf(town, graph, free);

    it(`${id}: places to drive to, each spot on a road with room for a car, never two on one spot`, () => {
      const kinds = {};
      for (const p of places) kinds[p.kind] = (kinds[p.kind] || 0) + 1;
      console.log(`  ${id}: ${places.length} places ${JSON.stringify(kinds)}`);
      expect(places.length).toBeGreaterThan(2);
      for (const p of places) {
        expect(p.name, p.id).toBeTruthy();
        expect(world.onRoad(p.sx, p.sz), `${p.name} ${p.kind}`).toBe(true);
        expect(free(p.sx, p.sz), `${p.name} ${p.kind} has room for a car`).toBe(true);
        expect(Math.hypot(p.sx - p.x, p.sz - p.z)).toBeLessThan(120);
      }
      for (let i = 0; i < places.length; i++) for (let j = 0; j < i; j++) expect(Math.hypot(places[i].sx - places[j].sx, places[i].sz - places[j].sz)).toBeGreaterThan(6);
      // The same town gives the same places.
      expect(placesOf(town, buildRoadGraph(town.roads), free)).toEqual(places);
    });

    it(`${id}: a delivery goes by road to a place, the same one every time it is asked`, () => {
      const job = nextDelivery(places, graph, town.spawn, 0, id);
      expect(job).toBeTruthy();
      expect(places).toContain(job.to);
      // Never shorter than the straight line, and long enough to be a drive.
      expect(job.metres).toBeGreaterThanOrEqual(Math.floor(Math.hypot(job.to.sx - town.spawn.x, job.to.sz - town.spawn.z)));
      expect(job.metres).toBeGreaterThan(30);
      expect(nextDelivery(places, graph, town.spawn, 0, id).to.id).toBe(job.to.id);
      // Ten in a row, each from where the last ended: more than one place is visited.
      const seen = new Set();
      let from = town.spawn;
      for (let n = 0; n < 10; n++) {
        const j = nextDelivery(places, graph, from, n, id);
        expect(j, `delivery ${n}`).toBeTruthy();
        seen.add(j.to.id);
        from = { x: j.to.sx, z: j.to.sz, heading: j.to.heading };
      }
      expect(seen.size).toBeGreaterThan(1);
    });
  }

  it('a town with nowhere to go has no delivery', () => {
    const graph = buildRoadGraph([{ k: 'street', w: 7, d: 1, n: 'A', p: [0, 0, 100, 0] }]);
    expect(nextDelivery([], graph, { x: 0, z: 0, heading: 0 })).toBeNull();
  });
});

describe('stopping at a place', () => {
  it('finds the place whose spot the car is in: the always-out kinds, or the ones a job asked for', () => {
    const places = [
      { id: 'fuel:0', kind: 'fuel', sx: 0, sz: 0, always: true },
      { id: 'hotel:1', kind: 'hotel', sx: 20, sz: 0, always: false },
    ];
    expect(placeAt(places, 1, 2)).toBe(places[0]);
    expect(placeAt(places, 10, 0)).toBeNull();
    expect(placeAt(places, 21, 0)).toBeNull();
    expect(placeAt(places, 21, 0, 4, new Set(['hotel:1']))).toBe(places[1]);
  });
});
