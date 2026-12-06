// Loads the list of towns and a town's file. The files are made by `npm run town <id>` (tools/fetch-town.mjs) into
// public/towns; how to get one, and what one holds, is in MAPS.md. Every map goes through one checked door
// (`readMap` in sim/mapfile.js): it says in plain words what is wrong with a file that cannot be played and fills
// in what a map may leave out. `?map=<link>` tries a file from anywhere without adding it to the list.
import { readMap } from './sim/mapfile.js';

const base = new URL('towns/', document.baseURI);

export async function loadIndex() {
  const res = await fetch(new URL('index.json', base), { cache: 'no-cache' });
  if (!res.ok) throw new Error(`towns/index.json: ${res.status}`);
  const index = await res.json();
  if (index.v !== 1 || !Array.isArray(index.towns)) throw new Error('towns/index.json has an unknown form');
  return index;
}

/** The town `id` of the list, or the map at `url`: read, checked, and with what it left out filled in. */
export async function loadTown(id, url = null) {
  if (!url && !/^[a-z0-9-]+$/.test(id)) throw new Error(`bad town id ${id}`);
  const res = await fetch(url ? new URL(url, document.baseURI) : new URL(`${id}.json`, base));
  if (!res.ok) throw new Error(`${url || `towns/${id}.json`}: ${res.status}`);
  const { map, problems } = readMap(await res.json(), { id });
  if (!map) throw new Error(problems.join(' '));
  return map;
}
