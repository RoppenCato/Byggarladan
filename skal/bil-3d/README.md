# bil-3d: the shell for a driving game in towns from map data

A small working driving game, cut from Robin's game MrDriver (2026-12-06): a car you look at from behind, a town built
from a map file, a GPS line to follow, deliveries that pay, on a phone with one thumb and on a computer with W, A, S, D.
Low-poly 3D in Three.js, built with Vite. It is Robin's starter `driving-3d`, brought into Byggarlådan as a shell
with every word on screen in Swedish. `docs/skal.md` (in a build) says how the box runs it and how to read these pages
there: read that one first.

Three ideas hold it together:

1. **The driving is a pure function.** `src/sim`, `src/rules` and `src/data` never touch the screen, the clock, the
   network or `Math.random` (`test/purity.test.js` refuses it). `stepCar(car, input, dt, world)` gives the next car;
   `apply(state, action)` gives the next save and the events the screen shows. So the whole game is tested in Node, and
   the same town gives the same trees, parked cars and jobs on every phone.
2. **A town is one file, read through one door.** `npm run town <id>` makes `public/towns/<id>.json` from a line of
   config: a real place from OpenStreetMap, or a made-up grid town. The game reads every map through `readMap`
   (`src/sim/mapfile.js`) and names no town anywhere in its code. **`MAPS.md` says how to get a map.**
3. **The picture has a budget.** The town is built in squares of 600 m round the car, a few dozen meshes each, at
   three levels of detail the phone picks by itself. `test/budget.test.js` builds every town in Node and fails when one
   grows too heavy, long before a phone stutters.

Everything in it that a player sees or hears is a stand-in: three plain cars made from numbers, one look, sounds made
in code, Swedish working words. **`EXPAND.md` says how each next thing is added** (traffic, people, more cars, boats,
more towns, money and shops, music), which files to touch, and where MrDriver has it working.

## Run it

Needs Node 22.12 or newer.

```bash
npm install        # the dependencies (Three.js, Vite, Vitest): once for each build, needs the internet
npm test           # the simulation, the rules, the towns and the budgets, in Node
npm run dev        # Vite at http://localhost:5173/, this computer only (the box gives a build its own port: --port)
npm run build      # plain files into dist/, with relative addresses: plays from any folder, keeps nothing in the browser
npm run build:app  # the same as a PWA: manifest, icons, service worker (only for a copy put out on its own address)
npm run preview    # serves dist/ at http://localhost:4173/
npm run town <id>  # makes a town's file from its line in tools/towns.config.mjs (MAPS.md)
npm run weigh      # what a town weighs round its start, by kind of thing (trees, roofs, parked cars …)
npm run headless   # the real game loop in a browser nobody sees: frames, errors, a picture (needs npm run dev)
npm run icons      # remakes the placeholder icons (tools/make-icons.mjs)
```

## On a phone

`npm run build`, then the box's test page with `--lan` (`node verktyg/server.js 8791 --lan`, from the box's folder):
a phone on the same Wi-Fi opens `http://<the address it prints>/byggen/<name>/dist/`. `npm run dev -- --host` does
the same with the dev server. Over plain http on the Wi-Fi a phone gives no tilt steering and no installing: those
need https. Installing ("Add to Home screen") needs `npm run build:app` and the `dist/` folder on an https address of
its own, which is "an open address" in the box's words: only when Pontus asks. `docs/platform-3d.md` has the
phone's rules.

## Judge it at phone size

The judging size is 412 by 915, a phone in portrait. In the Claude desktop app the browser pane opens the game through
the box's `.claude/launch.json` (the entry with the build's name, added when the build was made). Open
`http://localhost:<its port>/?mute=1&town=gridby`.

- **The pane does not run frames while it is hidden.** `window.dev.step(n, input)` runs n steps of 1/60 s and draws one
  picture: `dev.step(120, { cruise: 14, steer: 0 })` drives two seconds at 50 km/h. `?drive=1` stops the game's own loop
  altogether, so only `dev.step` moves it.
- **`npm run headless`** runs the real loop (keys held, real frames) and prints the frame times and every error. Use it
  for anything about smoothness, and for the keyboard.
- `window.dev` also has `car()`, `town()`, `places()`, `job()`, `frames()`, `report()`, `quality('low')`, `load(id)`,
  `drawn()` (draw calls and triangles), `place(x, z, heading)` and `rescue()`.
- Nobody here hears the sound: test with `?mute=1`, and let a person judge every sound (`test/sound.test.js` only
  proves that it runs and that a gear change is there to hear).

The switches of the address: `?mute=1` no sound · `?town=<id>` straight into a town · `?map=<link>` a map file from
anywhere, not in the list · `?q=high|medium|low` the picture's level · `?lite=1` the lowest · `?fps=1` the frame
counter · `?hour=21` the time of day · `?look=<name>` a look from `public/looks/<name>.json` · `?drive=1` no loop.

## What it does today

The start screen lists the towns (one: Gridby, made up). **Kör** puts the car on Storgatan. On a phone the thumb
rests on the pad at the bottom: higher up is faster (15, 30, 50, 70, 90), sideways steers, two quick taps pull the
handbrake; Inställningar has pedals instead, tilt steering, and the pad's side. On a computer W is the gas, S the
brake and reverse, A and D steer, Shift shifts up, Q down, Space drifts; the engine is heard in the gear chosen. A
blue line on the road and a turn sign lead to a ring; stopping in it pays by the metre and gives the next delivery.
The round map opens the whole town; a place tapped there can be driven to. The day turns to night and the lamps come
on. A crash shows "Tillbaka till vägen". The game saves after every delivery and comes back on reload. **Logg och
bildrutor** on the start screen shows what the device drew and every error (a phone has no console).

## Where things live

```
src/main.js             the wiring: the flags, the loop (a fixed step of 1/60 s, the picture drawn between two steps),
                        the menus, the delivery, the GPS, window.dev
src/towns.js            loads the list and a town's file, through readMap
src/sim/car.js          the car: CAR (every felt number), stepCar, carBetween (smooth on a fast screen)
src/sim/world.js        a town file into walls, roads, bridges, trees, parked cars: onRoad, collide, heightAt
src/sim/roads.js        the road graph, the GPS's route, the turns, "back to the road"
src/sim/mapfile.js      readMap: the one door every map comes through
src/sim/places.js       the map's shops and stations as rings on the road; SERVICES, ALWAYS, MADE_UP (empty)
src/sim/jobs.js         the one job: a delivery
src/sim/                terrain (heights), trees, parked (parked cars), furniture (lamp posts), geom, rand
src/rules/game.js       the save and the rules: newGame, apply, readSave (a version and a migration a step)
src/data/cars.js        the three stand-in cars as numbers; src/data/places.js the kinds of place
src/game/               session (holds the save, writes it), settings
src/view/scene.js       the renderer, the light, the fog; sky.js the day; chase.js the camera; quality.js the levels
src/view/look.js        the palette and the light as data: LOOKS.plain and LOOKS.palms
src/view/town/          a town file into meshes: chunks.js (600 m squares round the car), ground, roads, buildings,
                        props (trees, lamps, bushes), signs, materials
src/view/car/           a car from its shape numbers: build.js, shape.js, wheels.js, low.js (the parked ones), plate.js
src/view/playerCar.js   the player's car in the scene; MAKERS (other kinds of vehicle, empty)
src/view/               rings.js (the drive-in rings), gps.js (the line on the road), fx.js (tyre marks, smoke)
src/ui/controls.js      the stick, the pedals, tilt, the keyboard with gears
src/ui/                 hud, nav (the turn sign), map (the minimap and the big map), menu, menus, status, howto, logPanel
src/audio/sound.js      every sound, made in code: the engine by class and gear, tyres, wind, crashes, the town's hum
index.html              the page and all its styles
tools/                  fetch-town.mjs (npm run town), osm.mjs, terrain.mjs, sea.mjs, swamp.mjs, gridtown.mjs,
                        towns.config.mjs (the list of towns), dev/weigh.mjs, dev/headless.mjs
public/towns/           the towns' files and index.json
test/                   20 files: purity, car, drift, cruise, hits, walls, roads, places, mapfile, towns, osm,
                        budget, sound, keyboard, stick, css, terrain, geom, parked, inside
```

## Making it yours

1. The name is the page's `<title>` and `<h1>` in `index.html` (the install name is read from the title). The box's
   `nytt-bygge.mjs` has already filled it in, with the package's name and the keys of the save
   (`src/game/session.js`) and the settings (`src/game/settings.js`).
2. **Get your town** (`MAPS.md`): one line in `tools/towns.config.mjs`, `npm run town <id>`, `npm test`. Keep Gridby
   for testing or take its line out. A real town needs the internet once; its signs are Swedish unless the line
   says another `lang`.
3. **Ask Pontus what the game is** before growing it, after he has driven the draft: which town, which cars, what
   the player does for money, police or none (the box's `docs/fragor.md`). The shell decides none of that.
4. The words on screen are Swedish working words in `index.html`, `src/ui/`, `src/main.js`, `src/data/` and
   `src/rules/game.js`. The street and shop names of the made-up town are in `tools/gridtown.mjs` (then
   `npm run town gridby`). What a broken map file says (`src/sim/mapfile.js`) is English, for you.
5. The felt numbers are in `CAR` (`src/sim/car.js`), `KEY_GEARS`, `NOTCHES` and `STICK_ROWS` (`src/ui/controls.js`),
   `PAY` (`src/rules/game.js`) and `DELIVERY` (`src/sim/jobs.js`). They are MrDriver's as Robin felt them, or marked
   "mine": he feels them again in a new game.
6. When the save's shape changes, raise `STATE_VERSION` and add the step in `MIGRATIONS` (`src/rules/game.js`), so
   nobody loses a game.
7. Grow it with `EXPAND.md`, one thing at a time, each with its test.

## What is a stand-in, and whose it is to replace

In the box there is one Claude: where this page and `EXPAND.md` name the Art Director or the Sound Director, that is
you, and where they say Robin picks or feels, that is Pontus.

| Stand-in | Whose | How |
| --- | --- | --- |
| The three cars (Pip, Arrow, Mule) | you make, Pontus picks from three | numbers in `src/data/cars.js`; a made model through `MAKERS` or `CAR_DETAILS` |
| The look (`plain`, `palms`) | you make, Pontus picks from three stills | `src/view/look.js`, or a `public/looks/<name>.json` tried with `?look=` |
| Every sound | you make, his ear judges | `src/audio/sound.js`; nobody has heard these in this shell |
| The icons | you | `public/pwa-192x192.png`, `public/pwa-512x512.png` (`npm run icons`) |
| The town Gridby and every name in it | Pontus | `tools/towns.config.mjs`, `tools/gridtown.mjs` |
| The words, the money, the pay | Pontus | `index.html`, `src/ui/`, `src/rules/game.js` |

Where it came from: the lessons of the game it was cut from are in `docs/lessons-mrdriver.md` (the felt numbers, what
went wrong and its rule), and the platform's rules in `docs/platform-3d.md`. Both are copies from Robin's template
(2026-12-06) and still speak of the template's folders; the game itself, MrDriver, is on Robin's computer.
