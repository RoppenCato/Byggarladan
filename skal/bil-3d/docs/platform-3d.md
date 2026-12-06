# A low-poly 3D game on a phone, in the browser, installable (Arthur, GD; MrDriver, kept current to 2026-12-06)

MrDriver's platform: Chrome on Android first, a Progressive Web App built with Vite, Three.js for the drawing, the
simulation (the car, the town as the car feels it) in plain JavaScript tested in Node. It plays on a computer too,
with the keyboard. The starter is `starters\driving-3d\`; its `README.md`, `MAPS.md` and `EXPAND.md` say the rest, and
`lessons\mrdriver-3d-real-towns.md` what the game it came from learnt.

## When this platform fits

A game seen from a camera in a 3D world, on a phone: driving, flying, exploring. Short sessions, one or two thumbs,
play anywhere, friends by a link. On a computer the same build takes W, A, S, D. Not for a game that needs a mouse to
aim.

## The stack

| Piece | Choice | Why |
| --- | --- | --- |
| Drawing | Three.js: WebGL, flat colours on merged meshes, instanced trees, lamps and parked cars, one shadow map | Low-poly means few materials and few textures: a 200 m tile is a few dozen draw calls |
| Language | Plain JavaScript modules (ES2022), JSDoc where it helps | Fast to write; Vite's build parses everything; Vitest tests the simulation |
| Build | Vite with `vite-plugin-pwa` | A dev server a phone on the LAN can open; an installable build with a manifest and a service worker that caches the towns too |
| Simulation | `src\sim\`: `stepCar(car, input, dt, world) → car`, a fixed step of 1/60 s | Pure; tested headless; the screen draws the car it is given |
| Rules | `src\rules\game.js`: `apply(state, action) → { state, events }` | Pure; the save has a version and a migration a step |
| Town data | `public\towns\<id>.json` made by `npm run town <id>` (OpenStreetMap through Overpass, or a made-up town) | One file a town, bundled with the game, read through one checked door (`MAPS.md`) |
| Save | `localStorage`: the game under one key, the settings under another, each with a version | A broken save gives a new game, never a crash |
| Hosting | Cloudflare Pages, free, static (Robin's account; published on his own ask) | `GUIDE.md` section 11 |

## How it is run

- `npm run dev` in `Game Developer\`: Vite on the game's own port (the setup script's `--port`; another game on the
  PC may hold 5173), and on the LAN for a phone (Vite prints the address). In the browser pane through the root
  `.claude\launch.json` (entry `game`).
- Switches of the address: `?town=<id>` skips the menu; `?mute=1` keeps the sound off (every page the AI opens);
  `?q=high|medium|low` and `?lite=1` set the picture's level; `?fps=1` shows the frame counter; `?hour=21` the time
  of day; `?map=<link>` a map file from anywhere; `?drive=1` stops the game's own loop so `window.dev.step(n, input)`
  is the only thing that moves it.
- `npm run build` into `dist\`; `npm run preview` serves the built app, the one that installs.
- `window.dev` gives the pane the car, the town, the places, the job, the frame log, the errors, `load(id)`,
  `quality(level)`, `drawn()` (draw calls and triangles) and `step`.

## How it is tested

1. `npm test`: Vitest over `test\`: the car (speeds, turning, hits, hills, drifting, no NaN), the roads and the
   routes, the map tool on a fixture, every town file (whole, playable, under its size), the budgets (each town built
   in Node at the high and the low level, triangles counted), the keyboard and the stick, the sound on a made-up
   device, and the purity test that keeps `src\sim`, `src\rules` and `src\data` away from Three.js, the screen, the
   clock and `Math.random`. The tests print the numbers.
2. The build: `npm run build` parses everything; the budget test then reads the script's size.
3. The browser pane at 412 by 915: a screenshot, the console read, `window.dev.step` to drive. **The pane does not run
   frames while it is hidden**, so a judder, a slow frame or a held key is never judged there.
4. `npm run headless`: the game's real loop in a Chrome nobody sees, keys held for a few seconds, the frame times
   and every error printed, a picture saved. This is how smoothness and the keyboard are checked.
5. Robin's phone and his computer: the LAN link while he is home, the public site otherwise; "Log and frames" on the
   start screen shows what his device drew.

## How Robin plays, and his size

A phone held upright: 412 by 915 design pixels (his phone's CSS size). One thumb on a pad at the bottom (its height
the speed, sideways the steering) or tapped pedals; nothing smaller than a thumb. On a computer: W gas, S brake and
reverse, A and D steer, Shift a gear up, Q down, Space the handbrake. He installs from Chrome's prompt; after a
publish the service worker serves the old build for a load: the second load has the new one.

## What it costs

- **The script**: Three.js is about 650 kB (170 kB gzipped); the starter's whole script 765 kB (220 kB gzipped).
  MrDriver with everything in it reached 1 100 kB: split the script before raising its budget.
- **A town file**: 75 kB for the made-up town, 300 kB to 1.5 MB for a town centre of a few km², 2 to 6 MB for the
  whole of a city (25 000 buildings). Read whole at the town's start; say the size to Robin before a big one.
- **The picture**: built in squares of 600 m round the car and dropped behind it, so a city costs what its densest
  kilometre costs. Budgets (`test\budget.test.js`): 70 000 triangles and 60 meshes in a 200 m tile; 1.7 million
  triangles built at the high level, 1.4 at the low. A new square costs 50 to 150 ms when the car reaches it.
- **The frame**: 60 pictures a second on Robin's phone, 30 on a weak one. Three levels (high, medium, low) picked by
  the game from the first seconds' frame times and kept; the pixel ratio capped at 2; one shadow map that follows the
  car, off at low; fog hides the edge of what is built.
- **A fast screen**: the simulation steps 60 times a second whatever the screen does; the picture is drawn between
  the last two steps (`carBetween`), or a 144 Hz screen shows the car jumping. "Very laggy on pc" was this, not the
  graphics card.

## How it is published

Cloudflare Pages (`GUIDE.md` section 11: the project once a game, made by Robin; the publish on his own ask, one ask
one publish). After a publish the AI compares the live `assets\index-*.js` name with `dist\index.html` and opens the
live site in the pane, on its second load.

## Questions this platform adds to the questionnaire

Upright, sideways or both; which phone is the weakest it must run on (decides the levels); whether it should also be
played on a computer, and with which keys; whether the game should install from the first build; which towns, how
much of each, and what in them may not be shown (`questions_startup.md` has the driving questions).
