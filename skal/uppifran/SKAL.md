# The shell "uppifran": walk around, seen from above

For Claude, in English. This build was made from the shell `uppifran` on {{DATUM}}.

**What it is.** A little figure walks round a room of square tiles, bigger than the screen; the camera follows and stops at the
room's edges. Pick up every thing; then the door opens (a sound, rings and a glow at the door, an arrow at the screen's edge
when it is out of sight). Walking into the door starts the next level: a bigger room, more things, more of the red ones.
Patrollers roll back and forth along a dotted line. From level 3 there are chasers: they sleep until the figure is near, then
follow. A touch costs a life and gives a short time of safety (the figure blinks). Three lives. The score is the things picked
up in all; the best is kept. A finger dragged anywhere walks (the pad's stick), so do the arrow keys and WASD; Space or Enter
starts; Esc or P pauses. One page, upright on a phone or wide on a computer: the room fills the window under a bar with the
score, the level, the hearts and the pause button.

**Ideas it fits** (re-dress it, keep the rules): collect the parts in the workshop and mind the forklifts, a treasure hunt, a
maze, pick mushrooms and keep away from the wasps, gather the sheep before the wolf wakes, a night guard and burglars. Anything
that is "walk around, collect, keep away from what moves".

**Ideas it does not fit:** pressing things in time (use `tryck`), jumping between platforms (`sidan`), driving (`bil`),
thinking in turns (`rutnat`). Shooting or fighting back is not in it: it can be added (a new thing in `Game.step`), but say so.

## Where things are

| File | What | Change it for |
| --- | --- | --- |
| `src/rules.js` | every number and every word the player reads | speeds, lives, the room's size, how many things and red ones, how near is a hit, colours, the texts, the song |
| `src/game.js` | the rules, pure: a state and `Game.step(state, dt, move)`; `Game.layout(seed, level)` makes a room | a new kind of thing or danger, another way to win or lose, how the rooms are built |
| `src/view.js` | how it looks, drawn in code with `Draw`: the camera, the floor, the walls, the figures, the bar, the screens | what the hero, the things and the red ones are (`figure`, `coin`, `patroller`, `chaser`, `door`), the floor and the walls |
| `src/main.js` | joins it to the page: screens, the pad, sounds, effects, the save | which sound and effect an event gets, a new screen, a button on the pad |
| `tests/spel.js` | the rooms checked over many seeds, and bots that play the rules in Node | every new rule gets a line here |
| `grund/` | the base all builds share (frame, input, pad, drawing, sound, music, save, log) | rarely; a fix here is worth putting back in the box's `grund\src` |

How the parts fit: `Game` works in the room's own units, measured from the room's top left corner (a tile is `RULES.tile`
across). `View.camera(state, field)` says which part of the room is seen; a place in the room is on the screen at
`field.x + x - cam.x`, `field.y + y - cam.y`. The sparks (`Fx`) are drawn in the room, so they are given the room's places.
A level is made from the seed and its number alone, so `Game.make(seed, 5)` starts a test at level 5.

## The quickest changes

- **A first draft of his idea:** change `RULES.text` (the title and the one line that says how to play), `RULES.color`, and the
  drawings in `View`: `coin()` (the thing to pick up), `patroller()` and `chaser()` (the red ones), `figure()` (the hero),
  `ground()` and `walls()` (the place). Ten minutes; then show it.
- **Feel:** `RULES.hero.speed`, `patrol.speed`, `chase.speed`, `patrol.count`, `chase.fromLevel`, `thing.count`, `room.cols` and
  `rows`, `room.blocks`, `danger.touch`, `hero.safe`. Run the tests after: the "player like a person" lines say whether the
  first three levels can still be finished, and the fairness lines say what a change broke.
- **Easier or harder:** `lives`, `level.hardest` (how many levels until it stops growing), `chase.sees` (how near before a
  chaser wakes), `hint.things` (when the small arrows start pointing at what is left).
- **A button** (say, run or dig): `Pad.setup({ stick: 'free', buttons: [{ action: 'a', label: 'Spring' }] })` in `main.js`,
  read it with `Pad.held('a')`, and hand it to `Game.step` beside the move. On the start, pause and result screens the
  action `a` (Space, Enter) is the "go on" key: keep that, or pick `b`.
- **His song:** put the MP3 in `musik\`, set `RULES.music.src` to `'musik/<file>.mp3'`.
- **A new sound:** `Sound.def('name', [...])` in `main.js`, parts as plain data (see `grund/sound.js`).

## What to keep true

- The rules never call `Math.random` and never touch the page: `Game` must keep running in Node. A room comes from
  `Game.layout(seed, level)` only.
- Every floor tile can be reached (`Game.flood`, then `Game.mend`), every thing lies on floor that can be reached, and the door
  has free floor in front of it. The tests check 320 rooms; keep them at zero faults.
- Nothing dangerous within `RULES.danger.away` tiles of the start; a chaser starts asleep; a patroller's line always has a whole
  free row beside it; the hero is clearly faster than everything that hurts. A thing on a patroller's line can always be picked
  up from the row beside it, because the reach for a thing is longer than the touch of a red one: keep it so.
- The hero has one speed in every direction and never enters a wall, also in a slow frame (`dt` 0.1): `Game.step` cuts a frame
  into short pieces. Keep `RULES.hero.r` well under half a tile, or the figure no longer fits between two blocks.
- The walking is asked of `Pad` (finger and keys as one thing), never of `Input`. The press that lands on the pause button is
  used up in `main.js`, so it never becomes a walk.
- Anything pressed is at least 60 units across (the view is 360 units on its short side).
- A change to what is saved: raise `RULES.save.version` and add the step to `migrate` in `main.js`.
- The result screen waits `RULES.over.wait` before a press starts a new round, so a fast finger does not skip the score.
