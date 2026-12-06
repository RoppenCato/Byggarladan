// The one job of the starter: a delivery. From where he is, to a place of the map he can drive to, some way off.
// Pure and seeded: the same town, the same number and the same start give the same job on every phone. The pay is
// the rules' (rules/game.js); this file only says where to. More kinds of job are added here (EXPAND.md, "Jobs").
import { route } from './roads.js';
import { mulberry32, hash } from './rand.js';

// How far off a delivery is, in metres as the crow flies; a town too small for the least gives its furthest place.
export const DELIVERY = { least: 250, most: 1400 };

/**
 * The next delivery: { to (the place), route, metres (along the road) } or null when the town has no place to
 * drive to. `places` are sim/places.js's, `graph` the town's roads, `from` { x, z, heading }, `n` how many he
 * has done (so the next one differs), `seed` the town's id.
 */
export function nextDelivery(places, graph, from, n = 0, seed = 'town') {
  const rand = mulberry32(hash(`delivery:${seed}:${n}`));
  const far = (p) => Math.hypot(p.sx - from.x, p.sz - from.z);
  const fit = places.filter((p) => far(p) >= DELIVERY.least && far(p) <= DELIVERY.most);
  // A small town: whatever is furthest. Then a few tries for one the road reaches.
  const pool = fit.length ? fit : places.slice().sort((a, b) => far(b) - far(a)).slice(0, 3);
  for (let tries = 0; tries < 6 && pool.length; tries++) {
    const to = pool.splice(Math.floor(rand() * pool.length), 1)[0];
    const r = route(graph, from, { x: to.sx, z: to.sz });
    if (r && r.length > 30) return { to, route: r, metres: Math.round(r.length) };
  }
  return null;
}
