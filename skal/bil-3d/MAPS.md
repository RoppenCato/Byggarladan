# Maps: how to get a town and set it up

A map is one file, `public/towns/<id>.json`. The game reads every map the same way (`readMap` in
`src/sim/mapfile.js`), names no town in its code (`test/mapfile.test.js` checks), and fills in whatever a map leaves
out. There are three ways to a map, and one command for all of them:

```bash
npm run town <id>             # makes or checks the file, and rebuilds public/towns/index.json
npm run towns                 # every town of the config
npm run town <id> -- --fresh  # ask the map server again instead of using the saved answer
npm test                      # every listed town is checked: whole, a start on a street, inside its budget
```

## 1. A real place

Any place on Earth that OpenStreetMap has. One line in `tools/towns.config.mjs`:

```js
{ id: 'knivsta', name: 'Knivsta', country: 'Sweden', center: [59.7256, 17.7876], radius: 700 },
```

- `id`: small letters, digits and dashes; it is the file's name and what the save remembers.
- `center`: latitude and longitude, as a map site shows them when a point is right-clicked. Pick the station or the
  main street, not the town's geometric middle.
- `radius`: metres. The town is the **square** of 2 × radius round the centre. 700 is a 1.4 km square, about 2 km²:
  a town centre. 1 100 is about 5 km². 4 000 and more is the whole of a city (see "A big town" below).

Then `npm run town knivsta`. What happens:

1. One question to the Overpass API (`overpass-api.de`, free, no key, no account) for the square: every road, every
   building, rails, water, parks, woods, parking, shops, stations, addresses. The answer is saved in
   `tools/cache/<id>.osm.json` (not in git), so the processing can be run again with no network.
2. `tools/osm.mjs` (pure, tested on a fixture) turns it into metres round the centre (x grows east, z grows south,
   0.1 m) and sorts it: roads by kind and width, buildings with a height and a colour, areas, rails, fences, crossings
   and signals, the named places, the start.
3. The ground's heights come from a second free source, the Terrain Tiles on AWS Open Data (no key): a point every
   10 m. OpenStreetMap has no heights.
4. The file and the index are written, and the numbers a person wants are printed: roads, buildings, the size, the
   street the start is on, the first landmarks. **Read them.** A town with 12 buildings has a wrong centre.

**When the map server is busy** it answers 429 or 502 to 504. The tool waits and tries again by itself, six times,
from 15 seconds up to 8 minutes. Leave it running. If it gives up, try later: a town is fetched once and then lives in
the cache. Never loop the command yourself, and never fetch the same square again and again: it is a shared server
run by volunteers, and one polite question a town is the deal.

**The credit is not optional.** OpenStreetMap's licence (ODbL) asks for "© OpenStreetMap contributors" on screen
wherever its data is shown. The starter has the line on the start screen (`index.html`, `.credit`), with the heights'
source beside it. Keep it there, and in the game's published page.

**Fetching is a download onto Robin's PC and a request to someone else's server.** Ask him once for the town, by
name, before the first fetch; the cache then serves every later run.

### The options of a real town

All are left out for an ordinary inland town. Each exists because a real town needed it.

| Option | What it does | When |
| --- | --- | --- |
| `spawn: [lat, lon]` | the start is the street nearest this point | the centre's nearest street is a bad start |
| `lang: 'en'` | English words on nameless signs, the number first in an address ("12 Main Street") | default `'sv'`: Swedish words, "Storgatan 12". Another language: the word tables in `tools/osm.mjs` (`LANDMARKS`, `WORDS_EN`) |
| `look: 'palms'` | the town's own look (`src/view/look.js`) | a town that should not look like the default |
| `start: true` | a new game begins here | else the first of the list |
| `sea: true` | fetches the coastline and makes the sea (`tools/sea.mjs`) | a town on the coast: the map has no polygon for the sea, only its edge |
| `flat: 0` | level ground at this height, no height fetch | by the sea, or where towers read as hills in the height data |
| `lanes: true` | a street is as wide as its counted lanes (3.3 m each) | American towns, where the lanes are mapped |
| `maxHeight: 260` | buildings may be taller than 90 m | a town with towers |
| `noSidewalks: true` | leaves out pavements mapped as their own ways | towns where every pavement is a way (the game lays its own) |
| `noRails: ['light_rail']` | leaves out kinds of rail | a railway on a viaduct the game does not build |
| `airport: 'Name'` | the name for an airport the map has with none | |
| `swamp: true` | makes a marsh: water wherever there is no road bank, yard or wood (`tools/swamp.mjs`) | a wetland the map draws as a road and nothing |
| `only: 'road'` | marks a map that is a road and little else | a long bridge, a marsh road |
| `of: '<id>'` | this map is a part of another town | several maps shown as one place with parts |
| `gates: [{ to, out: [lat, lon], in: [lat, lon] }]` | a road to another map: where he drives out, where he comes in | more than one map (the file gets `gates` in metres; the starter does not use them yet: `EXPAND.md`) |
| `houseNumbers: { from, per }` | makes up numbers along named roads | a road with houses and no addresses |

### A big town

Above a radius of about 2 000 m the file is several megabytes and the town has tens of thousands of buildings. The
game is ready for it: the picture is only ever built in 600 m squares round the car, the file may be up to 6 MB, and
the budget test counts what is built round the start, not the whole. What to know:

- The first load reads the whole file once. 3 MB is fine on Wi-Fi; say the size to Robin before going larger.
- Check the heaviest place, not the start: `npm run weigh <id> high <x> <z>` round the busiest centre.
- A new 600 m square costs 50 to 150 ms when the car reaches it. That short stop is still there.
- Never fetch a square bigger than you need "to be safe". A wide square of sea or forest costs nothing; a wide square
  of city costs megabytes.

### Getting a place into the square

A named place Robin asks for ("the school, the bath house") is found on the map first, by its coordinates, and the
centre and radius set so it is 150 m or more inside the edge. After the fetch, look for its name among the landmarks
the tool prints. A place the map does not have (a shop that closed, a new one) is not invented from memory: say it is
missing and ask where it is.

### What a map may not show

**A real person's home is never marked.** The map includes every address in its square because streets have houses;
that is all. No ring, no sign, no name, no "for sale" on an address somebody lives at, and no person's name tied to
a house. A map's own `rules` (below) is where a game writes "never use this address". Ask Robin which addresses are
in the square for a reason, and write the rule before the first build he sees.

## 2. A made-up town

No network, no real place, the same town every time from the same numbers:

```js
{ id: 'gridby', name: 'Gridby', country: '', make: 'grid', seed: 7, blocks: 6, pitch: 100, start: true },
```

`tools/gridtown.mjs` draws streets in a grid (`blocks` a side, 4 to 8; `pitch` metres from street to street), blocks
of houses with yards, a park with a pond, a square, a station on a railway, ten named places and gentle hills. Every
name in it is made up. It is the starter's own town: small, quick to load, good for tests and for trying a new
feature before a real town. Another shape of made-up town (a village on one road, a race track) is a second maker
beside it that returns the same form.

## 3. A file from anywhere

Drawn by hand, or written by another program. Put `<id>.json` in `public/towns/`, add `{ id, name, given: true }`
to the config, and run the command: it checks the file and lists it. To only try a file without listing it, open the
game with `?map=<link to the file>`.

The smallest map there can be is two streets that cross:

```json
{ "v": 1, "name": "The Crossing",
  "roads": [ { "k": "street", "n": "Long Street", "p": [-200, 0, 0, 0, 200, 0] },
             { "k": "street", "n": "Cross Street", "p": [0, -200, 0, 0, 0, 200] } ] }
```

The command says in plain words what is wrong with a map that cannot be played ("Road 3 has the kind …").

## The file's form (version 1)

Metres; x grows east, z grows south. `p` is a flat list of points `[x0, z0, x1, z1, …]`; a ring does not repeat its
first point. Roads join where they share a point. Only `v` and `roads` are needed.

```
{ v: 1, id, name, country, kind,                 kind: real | made-up
  center: [lat, lon], radius,
  bounds: { minX, maxX, minZ, maxZ },            left out: a square round everything, 40 m to spare
  spawn: { x, z, heading, road },                left out: the street nearest the middle. heading in radians, 0 north
  roads:     [{ k, p, w?, d?, n?, o?, r?, b? }], k major | street | service | path (a path is not driven); w metres;
                                                 d 1 drivable; n the name; o 1 one-way along p; r 1 a roundabout;
                                                 b 1 a bridge
  rails:     [{ k, p }],                         k rail | tram
  buildings: [{ p, h?, c?, i?, n?, t?, a?, o? }], h metres (left out: 6); c a colour 0..7 (homes 0..3, shops 4..5,
                                                 work 6, civic 7); i holes; n and t a sign and its kind; a the
                                                 address; o an open roof (a canopy: no wall)
  areas:     [{ k, p, i?, sea? }],               k park | wood | water | pitch | parking | plaza | farm | sand | pool
  barriers:  [{ k, p }],                         k fence | hedge | wall: lines, and walls to the car
  spots:     [{ k, x, z }],                      k crossing | signal | bus
  landmarks: [{ n, t, x, z, b }],                the places that get a sign: the name, the kind, where, the building
  places:    [{ n, t, x, z }],                   every named place (the GPS, the map, the jobs); left out: the landmarks
  terrain:   { x0, z0, step, cols, rows, h, min, max },   h: base64 of Int16 decimetres, row by row. Left out: flat
  gates:     [{ to, x, z, ix, iz }],             roads to other maps
  rules:     { … },                              what is special to this map, for the game to read
  look, lang, maxHeight, only, of,               from the config's options
  stats, source, attribution, fetched }
```

The kinds of place (`t`): station, supermarket, shop, fuel, pharmacy, hospital, church, school, civic, hotel, food,
culture, sport, dealer, garage, carwash, estate, marina, airport. The game shows the kinds listed in
`src/data/places.js` and `SERVICES` (`src/sim/places.js`); the rest are in the file for the day they are wanted.

`index.json` is rebuilt by the command from the config, in its order: `{ v: 1, towns: [{ id, name, country, kind,
file, center, radius, stats, kb, fetched, start?, of?, only? }] }`. The start screen reads it. Never edit it by hand.

A change to the form that an old file cannot follow raises `v`; the game then says so instead of crashing, and every
town is made again from the cache (`npm run towns`).

## After a new town: the checks

1. `npm test`: `towns` (whole, the start on a road and clear of walls), `roads` (a route joins nearly any two
   houses, fast), `places` (every ring on a road with room for a car), `budget` (triangles a tile and in all, the
   file's size), `mapfile` (reads without a problem).
2. `npm run weigh <id>`: what it weighs, heaviest first. Trees and parked cars usually lead.
3. Drive it in the pane at 412 by 915: `?mute=1&town=<id>`. Look at the start, a bridge if it has one, the water's
   edge, a roundabout, the biggest crossing. Real map data has holes: a house in a street, a road that ends in a
   wall, a bridge that dips. Fix the tool's rule (`tools/osm.mjs`, with a test), never the town's file by hand, or
   the next fetch brings it back.
4. Send Robin a picture of the start and the link, with what to tap.

## A 2D game takes the same tool

Nothing in `tools/` knows about 3D. A top-down 2D game reads the same file: the roads as lines with a width, the
buildings as rings, the areas as rings, all in metres. Copy `tools/` (with `src/sim/geom.js`, `rand.js` and
`mapfile.js`, which it imports), the `town` scripts of `package.json` and `pngjs`, and draw the file your own way.
`src/sim/world.js` (walls and roads in grids, `onRoad`, `collide`) and `src/sim/roads.js` (the graph and the routes)
are pure as well and serve a 2D game unchanged.
