// The towns of the game. One line per town; then `npm run town <id>` makes public/towns/<id>.json and lists it in
// public/towns/index.json, which the start screen reads. MAPS.md says the whole of it: how to pick the square, every
// option, what to do when the map server is busy, and what the town's file holds.
//
// A real town:    { id, name, country, center: [latitude, longitude], radius (metres: the town is the square of
//                   2 × radius round the centre) } and the options of MAPS.md (sea, flat, look, lang, spawn, gates …).
// A made-up town: { id, name, make: 'grid', seed, blocks (a side, 4 to 8), pitch (metres from street to street) }.
// A file of your own: put <id>.json in public/towns and add { id, name, given: true }.
//
// `start: true` marks the town a new game begins in (else the first).

export const TOWNS = [
  // The starter's own town, made up: it plays with no network and names no real place. The name is a working name.
  { id: 'gridby', name: 'Gridby', country: '', make: 'grid', seed: 7, blocks: 6, pitch: 100, start: true },
  // A real town is one line like this one (a small square of a real place to try the fetch with):
  // { id: 'knivsta', name: 'Knivsta', country: 'Sweden', center: [59.7256, 17.7876], radius: 700 },
];
