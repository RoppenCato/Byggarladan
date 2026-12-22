# The shell "bil": driving a car, seen from above

For Claude, in English. This build was made from the shell `bil` on {{DATUM}}.

**What it is.** A closed track made from a seed, a car seen from above, three laps on time. A countdown (3, 2, 1), then the
clock runs. Eight checkpoints must be passed in order, so no corner can be cut and nothing counts backwards. The grass is
slow and dusty and never a trap; there are no walls. After the third lap: the total time and the best lap. The best total of
each track is kept (lower is better). "Kör igen" is the same track again, "Ny bana" the next seed.
Keys: Up or W gas, Down or S brake and then reverse, Left and Right (A, D) steer, Esc or P pauses, Space or Enter starts.
Finger: drag sideways anywhere to steer, the buttons Gas and Broms at the bottom right, the pause button top centre.
The world is never turned (north is up); the camera looks ahead of the car and backs off as the speed rises.

**Ideas it fits** (re-dress it, keep the rules): a rally stage, a kart track, his own car in his own colours, a tractor round
the field, a boat between buoys, a delivery round against the clock, a time attack on a track he draws the numbers for.
Anything that is "steer something with weight round a course, fast".

**Ideas it does not fit:** other cars to race against or bump into (there is no other car and nothing to hit), a figure that
walks (use `uppifran`), a view from the side (`sidan`), thinking in turns (`rutnat`), pressing things in time (`tryck`).

## Where things are

| File | What | Change it for |
| --- | --- | --- |
| `src/rules.js` | every number and every word the player reads | how the car feels, the track's shape, laps, the camera, colours, the texts, the song |
| `src/track.js` | the road, pure: `Track.make(seed)`, `Track.nearest`, `Track.at` | another kind of course (a figure of eight, a stage from A to B) |
| `src/game.js` | the rules, pure: a state and `Game.step(state, dt, { steer, gas, brake })` | a new rule (fuel, damage, a ghost of the best lap), how the car answers |
| `src/view.js` | how it looks, drawn in code: the ground, the road, the car, the screens, the camera | the car's shape (`car()`, `body()`), what stands beside the road, the HUD |
| `src/main.js` | joins it to the page: screens, the pad, sounds, effects, the save | which sound and effect an event gets, a new screen |
| `tests/spel.js` | tracks checked over 40 seeds, and drivers that race the rules in Node | every new rule gets a line here |
| `grund/` | the base all builds share (frame, input, pad, drawing, sound, music, save, log) | rarely; a fix here is worth putting back in the box's `grund\src` |

`src/track.js` is this shell's own extra module (global `Track`); the other shells have no such file.

## The quickest changes

- **A first draft of his idea:** `RULES.text` (the title, the one line that says how to play), `RULES.color` (`car`, `carTop`,
  `carEdge`, `stripe` are the paint), and `car()` in `View` for the shape. Ten minutes; then show it.
- **Another track:** `RULES.track.seed`, or `?seed=N` in the address to try one. Wilder or calmer: `track.points`, `size`,
  `wobble`, `straights`. Tighter bends: lower `track.bendSpeed` (the tightest bend is the circle the car holds at that speed).
- **Feel of the car:** `RULES.car.road` (`top`, `gas`, `grip`, `side`), `brake`, `turn.tight`, `turn.wheel`. Lower `grip` slides
  more; lower `side` is a car that pushes wide at speed. The grass: `RULES.car.grass`. Run the tests after: the "good driver"
  and "gas held down" lines say whether the tracks can still be driven and whether lifting still pays.
- **Longer or shorter race:** `RULES.race.laps` (and the line `RULES.text.how`).
- **What is seen ahead:** `RULES.camera.zoom` and `ahead`; the test prints how many seconds of road are seen at top speed.
- **His song:** put the MP3 in `musik\`, set `RULES.music.src` to `'musik/<file>.mp3'`.
- **A new sound:** `Sound.def('name', [...])` in `main.js`, parts as plain data (see `grund/sound.js`). A recorded one from
  the box's sound box: `node verktyg/ljud.mjs <bygge> <name>` (`docs/plattform.md` in the box, "Sound").
- **The engine** is the base's hum `motor`, steered every frame by `engine()` in `main.js` from the car's speed and the gas
  (`Game.revs`: the note climbs through each gear and drops at the change). The numbers are `RULES.engine`: `kind: 'elmotor'`
  makes it an electric car (a whine with no gears, silent when the car stands still: `creep`), `vol: 0` takes it away, `gears` is
  how many changes. The recipe is the one in
  Robin's MrDriver, which he has heard; nobody has heard it in this game yet. The skid and the grass are short sounds repeated.

## What to keep true

- The rules and the track maker never call `Math.random` and never touch the page: `Game` and `Track` must keep running in
  Node. Tyre marks, dust and the camera are looks only; they live in `View` and are never saved.
- The push is always stronger than the drag, on every ground: a car that can stand still with the gas down is a bug.
- Every track needs a bend the car cannot take with the gas held (`track.brakeBend`) and no bend tighter than the circle it
  holds at `track.bendSpeed`. Change the car's `side` or `top` and these two move with it: run the tests.
- A checkpoint's line must only lie over its own piece of road (`track.gateReach` against `track.apart`); the test counts it.
- The whole move of a frame is tested against the checkpoints and the lap time is read at the line itself, so a slow phone
  counts the same laps and the same times.
- Anything pressed is at least 60 units across with its reach (the view is 360 units on its short side); the pedals are the
  base's `Pad`, and the game reads its moves through `Pad`, with the arrow keys Up and Down as gas and brake beside it.
- A change to what is saved: raise `RULES.save.version` and add the step to `migrate` in `main.js`. Now: `{ best: { seed: seconds } }`.
- The result screen waits `RULES.over.wait` before a press starts a new round, so a fast finger does not skip the time.
