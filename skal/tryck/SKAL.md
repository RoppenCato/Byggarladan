# The shell "tryck": press and catch

For Claude, in English. This build was made from the shell `tryck` on {{DATUM}}.

**What it is.** Things fall from the top. Pressing a good one gives a point. A good one that reaches the ground costs a life.
Pressing a bad one costs a life. Three lives. It gets faster and thicker for 75 seconds, then stays there. The best score is kept.
One finger or the mouse; Space or Enter starts; Esc or P pauses. Upright on a phone, a centred field in a wide window.

**Ideas it fits** (re-dress it, keep the rules): catch nuts and bolts and leave the rusty ones, pop balloons, swat flies, stop
the cars before the crossing, sort good parts from bad. Anything that is "press the right things in time".

**Ideas it does not fit:** anything where the player moves a figure (use `uppifran`, `sidan` or `bil`), or thinks in turns (`rutnat`).

## Where things are

| File | What | Change it for |
| --- | --- | --- |
| `src/rules.js` | every number and every word the player reads | speed, how many, lives, points, colours, the texts, the song |
| `src/game.js` | the rules, pure: a state and `Game.step(state, dt, taps)` | a new kind of thing, a new way to lose or win |
| `src/view.js` | how it looks, drawn in code with `Draw` | what the things are (a star, a nut, a balloon), the backdrop, the screens |
| `src/main.js` | joins it to the page: screens, sounds, effects, the save | which sound and effect an event gets, a new screen |
| `tests/spel.js` | bots that play the rules in Node | every new rule gets a line here |
| `grund/` | the base all builds share (frame, input, drawing, sound, music, save, log) | rarely; a fix here is worth putting back in the box's `grund\src` |

## The quickest changes

- **A first draft of his idea:** change `RULES.text` (the title and the one line that says how to play), `RULES.color`, and the two
  drawings in `View` (`thing()`: the good one and the bad one). Ten minutes; then show it.
- **Feel:** `RULES.item.fall`, `every`, `rampTime`, `badShare`. Run the tests after: the "careful player" lines say whether it can
  still be played at the hardest.
- **His song:** put the MP3 in `musik\`, set `RULES.music.src` to `'musik/<file>.mp3'`.
- **A new sound:** `Sound.def('name', [...])` in `main.js`, parts as plain data (see `grund/sound.js`).

## What to keep true

- The rules never call `Math.random` and never touch the page: `Game` must keep running in Node.
- A thing to press is at least 60 units across with its reach (the view is 360 units on its short side).
- A change to what is saved: raise `RULES.save.version` and add the step to `migrate` in `main.js`.
- The result screen waits `RULES.over.wait` before a press starts a new round, so a fast finger does not skip the score.
