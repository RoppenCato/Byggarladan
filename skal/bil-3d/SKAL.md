# The shell "bil-3d": drive a car in a town, in 3D

For Claude, in English. This build was made from the shell `bil-3d` on {{DATUM}}.

**What it is.** A car seen from behind in a town built from a map file. A blue line on the road and a turn sign lead to a
ring; stopping in it pays by the metre and gives the next delivery. One town to begin with: Gridby, made up, with Swedish
street names. A round map that opens to the whole town, day and night, three stand-in cars, a save. On a phone one thumb on a
pad at the bottom (or two pedals); on a computer W A S D with gears on Shift and Q. Every word on screen is Swedish.

It is Robin's starter `driving-3d`, cut from his game MrDriver (which he made for Pontus), brought into the box on 2026-12-06.

**Ideas it fits:** drive in his own town (a real one from the map), deliveries, taxi, a tow truck, a workshop to drive cars
to, a test drive.

**Ideas it does not fit:** a small game seen from above (the shell `bil` is a tenth of the size and needs nothing fetched),
racing on a track with laps (nothing here counts laps), anything without a car.

## This is the big shell: it brings its own tools

The other shells are plain files on the box's `grund\`. This one is not: it has Three.js for the drawing, Vite for its test
page and its built copy, and Vitest for its tests. So, in the build's folder (`byggen\<name>\`):

| What | How | Note |
| --- | --- | --- |
| Fetch the helper programs | `npm install` | once for each build, needs the internet, about a minute. Say so to Pontus first. |
| Its test page | the entry with the build's name in the box's `.claude\launch.json` (made with the build; its address is in `docs\laget.md`) | changes show at once. It is not the box's test page at 8791. |
| The checks | `node verktyg/kontroll.mjs <name>` from the box's folder (runs `npm test`: 20 files, 158 tests when the shell was made) | |
| The built copy | `npm run build` makes `dist\` | plain files with relative addresses. "Mina byggen" on the box's test page links to it, and it is what goes to the phone. Build it again after every change he should see there. |
| An installable copy | `npm run build:app` | only for an address of its own (https). Never on the test page: it keeps old files in the browser. |

`README.md` in the build says how the code is laid out, `MAPS.md` how to get a town, `EXPAND.md` how each next thing is added
(traffic, people, more cars, shops, police, music). `docs\platform-3d.md` and `docs\lessons-mrdriver.md` are the platform's
rules and MrDriver's lessons. Those pages were written for Robin's three studios. Read them like this here:

- "Robin" picks, feels and decides: here that is **Pontus**.
- "The Art Director" and "the Sound Director": here that is **you**.
- "MrDriver has it working at `C:\dev\MrDriver`": that code is on Robin's computer, not here. Build from the description,
  or say it is a thing to ask Robin for.
- "Blender", "the template", "the three chats": not here. Cars are made from numbers (`src/data/cars.js`) and shapes in code.

## The quickest changes

- **A first draft of his idea:** the name is already filled in. Change the line under it on the start screen (`index.html`,
  "Kör runt i staden."; the same words are the app's description in `vite.config.js`). Only if his idea asks for it: the
  cars' names and paint (`src/data/cars.js`), what a delivery is called (`src/data/places.js`, `drop`, and the words in
  `src/main.js`). Then show it.
- **His own town:** one line in `tools/towns.config.mjs` with the place's latitude, longitude and a radius in metres (signs
  and addresses are Swedish unless the line says another `lang`); then `npm run town <id>` and `npm test`. It asks OpenStreetMap's free map server once (the internet; busy at
  times: `MAPS.md` says what to do). Start small: a radius of 700 is a town centre. The map credit on the start screen must
  stay. Never the street where a customer lives as a named place, and nothing from his employer's premises he would not put on
  an open page.
- **Feel:** `CAR` in `src/sim/car.js` (pull, brake, grip, how the tail slides), `KEY_GEARS`, `NOTCHES` and `STICK_ROWS` in
  `src/ui/controls.js` (the speeds of the pad and the gears), `PAY` in `src/rules/game.js`, `DELIVERY` in `src/sim/jobs.js`.
  The numbers are the ones Robin felt in MrDriver; Pontus feels them again. He knows how a car behaves better than you do:
  ask him what is wrong in his own words and change one number at a time.
- **The look:** `LOOKS` in `src/view/look.js`; try one without a build with `?look=<name>`.
- **His song:** not wired yet. `sound.music(on)` and `sound.song(id)` in `src/audio/sound.js` are the empty hooks, with a
  volume of their own in Inställningar; `EXPAND.md`, "Music". An MP3 from Suno goes in `public\musik\` and is played as it is.

## Looking at it yourself

Open the test page with `?mute=1&town=gridby` at 412 by 915 (a phone held upright) and at a wide window. The app's pane does
not move the game while hidden: `window.dev.step(120, { cruise: 14, steer: 0 })` drives two seconds and draws one picture;
`?drive=1` stops the game's own loop so only `dev.step` moves it. `dev.report()` is the text of "Logg och bildrutor".
`npm run headless` runs the real loop in a browser nobody sees and prints frame times and errors (needs the test page up).
You cannot hear it and you cannot feel the steering on a thumb: say so, and let Pontus judge both on his phone.

## What to keep true

- `src/sim`, `src/rules` and `src/data` never touch the page, the clock, the network or `Math.random`
  (`test/purity.test.js` refuses it). The whole game is tested in Node.
- The game names no town in its code; a town is a file read through `readMap` (`src/sim/mapfile.js`). What that file says
  about a broken map is English, for you: tell Pontus in plain words.
- The picture has a budget (`test/budget.test.js`). When a town grows too heavy, make the town smaller or the thing lighter;
  do not raise the number.
- A change to what is saved: raise `STATE_VERSION` and add the step to `MIGRATIONS` in `src/rules/game.js`.
- The save and the settings are kept under this build's own key (`src/game/session.js`, `src/game/settings.js`). Do not
  rename it once he has played: his game would be gone.
- Every word he reads is Swedish. New words go where the old ones are (`index.html`, `src/ui/`, `src/main.js`, `src/data/`).
- One thing at a time, each with its test (`EXPAND.md`, "How anything is added here").
