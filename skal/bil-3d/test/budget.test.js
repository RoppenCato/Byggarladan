import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { TILE } from '../src/view/town/index.js';
import { createTownChunks } from '../src/view/town/chunks.js';
import { buildWorld } from '../src/sim/world.js';
import { QUALITY } from '../src/view/quality.js';
import { LOOKS, getLook } from '../src/view/look.js';

// The budgets. Each town of the list is built here in Node at the high and the low level, as the phone would, and
// the numbers printed; a change that makes a town much heavier fails here, long before a phone stutters. The town's
// numbers are what a real town of a few km² needed in the game this starter came from (the made-up town is far
// under them): set your own once the game has its look and its phone, and tighten them (docs/platform.md). `npm run weigh` prints the same for one town, part by part.
const DIR = join(import.meta.dirname, '..', 'public', 'towns');
const BUDGET = {
  // the most triangles in any one tile, and the most meshes in any one tile
  tileTriangles: 70000,
  tileMeshes: 60,
  // everything built within the draw distance of the start, at each level
  town: { high: 1700000, low: 1400000 },
  // a town file on disk: a town of a few km², and the whole of a city (read whole, its picture built a chunk at a time)
  fileKB: 1500,
  bigFileKB: 6000,
  // the page's script before gzip (the starter is about 765 kB, 220 kB as the phone fetches it). When a game
  // reaches its budget, split the script (load a part when it is first needed); do not just raise the number.
  scriptKB: 900,
};
const index = JSON.parse(readFileSync(join(DIR, 'index.json'), 'utf8'));

function townStats(id, level, distance = null) {
  const town = JSON.parse(readFileSync(join(DIR, `${id}.json`), 'utf8'));
  const world = buildWorld(town);
  const t0 = performance.now();
  // As the game builds it (main.js, buildMeshes): the chunks within the draw distance of the start, with the
  // town's own look, and no ground under the open sea.
  const chunks = createTownChunks(town, {
    quality: QUALITY[level],
    heightAt: world.groundAt,
    look: town.look && LOOKS[town.look] ? getLook(town.look) : getLook('plain'),
    openSea: world.hasSea ? world.openSea : null,
    trees: world.trees,
    parked: world.parked,
    furniture: world.props,
  });
  chunks.ensure(town.spawn.x, town.spawn.z, distance ?? QUALITY[level].drawDistance);
  const stats = { ...chunks.stats };
  const tiles = [...chunks.chunks.values()].flatMap((c) => c.tiles);
  const ms = performance.now() - t0;
  let maxTri = 0;
  let maxMeshes = 0;
  for (const t of tiles) {
    let tri = 0;
    let meshes = 0;
    t.group.traverse((o) => {
      if (!o.geometry) return;
      meshes++;
      tri += (o.geometry.attributes.position.count / 3) * (o.isInstancedMesh ? o.count : 1);
    });
    maxTri = Math.max(maxTri, tri);
    maxMeshes = Math.max(maxMeshes, meshes);
  }
  return { stats, maxTri, maxMeshes, ms, big: town.radius > 2000, kb: Math.round(statSync(join(DIR, `${id}.json`)).size / 1024) };
}

describe('the budgets', () => {
  for (const { id } of index.towns) {
    for (const level of ['high', 'low']) {
      it(`${id} at ${level} stays inside the budget`, () => {
        const { stats, maxTri, maxMeshes, ms, kb, big } = townStats(id, level);
        console.log(`  ${id} ${level}: ${stats.tiles} tiles of ${TILE} m, ${stats.meshes} meshes, ${Math.round(stats.triangles / 1000)}k triangles; the heaviest tile ${Math.round(maxTri / 1000)}k triangles, ${maxMeshes} meshes; built in ${ms.toFixed(0)} ms; the file ${kb} kB`);
        expect(stats.tiles).toBeGreaterThan(3);
        expect(stats.triangles).toBeGreaterThan(1000);
        expect(stats.triangles).toBeLessThan(BUDGET.town[level]);
        expect(maxTri).toBeLessThan(BUDGET.tileTriangles);
        expect(maxMeshes).toBeLessThan(BUDGET.tileMeshes);
        expect(kb).toBeLessThan(big ? BUDGET.bigFileKB : BUDGET.fileKB);
      });
    }
  }

  it('the low level draws fewer bushes than the high, and every lamp post and tree', () => {
    // Over the same ground (the low level also sees less far).
    const id = index.towns[0].id;
    const high = townStats(id, 'high', 500).stats;
    const low = townStats(id, 'low', 500).stats;
    expect(low.bushes).toBeLessThan(high.bushes);
    expect(low.trees).toBe(high.trees); // the trees stop the car, so all of them are always drawn
    expect(low.lamps).toBe(high.lamps); // and a lamp post is knocked over (or stops a slow car): the same on every phone
  });

  it("the page's script stays small", () => {
    let kb = 0;
    try {
      const dist = join(import.meta.dirname, '..', 'dist', 'assets');
      for (const f of readdirSync(dist)) if (f.endsWith('.js')) kb = Math.max(kb, statSync(join(dist, f)).size / 1024);
    } catch {
      return; // no build yet: npm run build makes it
    }
    console.log(`  the script: ${Math.round(kb)} kB (before gzip)`);
    expect(kb).toBeLessThan(BUDGET.scriptKB);
  });
});
