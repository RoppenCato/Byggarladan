# The shell "sidan": run and jump, seen from the side

For Claude, in English. This build was made from the shell `sidan` on {{DATUM}}.

**What it is.** A little figure runs left and right and jumps through a level of square tiles, seen from the side. A short press
is a low jump, a held press a high one. Gaps, steps, platforms over gaps and spikes on the ground are in the way; coins are worth a
point each, and the flag at the end gives ten points and the next level, a little longer and harder. Falling into a gap or
touching spikes costs a life and puts the figure back on the last safe ground it stood on. Three lives. The best score is kept.
With a finger: a stick on the left and the button "Hoppa" on the right. With keys: the arrows or A/D, jump on Space, Enter or
Up; Esc or P pauses. The picture follows the figure; held upright the ground is in the lower part and the sky fills the rest.

**Ideas it fits** (re-dress it, keep the rules): a mechanic who runs through the workshop over oil spills and grease pits, a cat
on the rooftops, a frog over the pond, a knight to the castle gate, a parkour run. Anything that is "get to the end, jump at
the right moment".

**Ideas it does not fit:** a world seen from above (use `uppifran`), anything that drives or steers by turning (`bil`), pressing
things that fall or pop up (`tryck`), thinking in turns on a board (`rutnat`). Enemies that walk, shooting and doors with keys
are not here: each is a new rule in `Game`, not a re-dress.

## Where things are

| File | What | Change it for |
| --- | --- | --- |
| `src/rules.js` | every number and every word the player reads | the jump, the speed, how wide the gaps are, how long a level is, lives, points, colours, the texts, the song |
| `src/game.js` | the rules, pure: a state and `Game.step(state, dt, { x, jump, press })`; `Game.build(seed, n)` makes level n | a new obstacle, a new way to lose or win, how a level is put together |
| `src/view.js` | how it looks, drawn in code with `Draw`; `View.camera` says how the level lies on the screen | what the figure, the coin, the spikes and the flag are, the backdrop, the screens |
| `src/main.js` | joins it to the page: screens, the stick and the button (`Pad`), sounds, effects, the save | which sound and effect an event gets, a new screen |
| `tests/spel.js` | the jump measured, every level checked against it, bots that play like a person | every new rule gets a line here |
| `grund/` | the base all builds share (frame, input, pad, drawing, sound, music, save, log) | rarely; a fix here is worth putting back in the box's `grund\src` |

## The quickest changes

- **A first draft of his idea:** change `RULES.text` (the title and the one line that says how to play), `RULES.color`, and the
  drawings in `View`: `hero()`, `coin()`, `spikes()`, `flag()`, and `backdrop()` for the place. Ten minutes; then show it.
- **Feel of the jump:** `RULES.jump.speed` and `gravity` (how high: about 3 tiles now), `fall` (how crisply it lands), `cut` and
  `minTime` (how low a short press is), `RULES.run.speed`. Run the tests after: the section "the jump" prints how high and how
  far it goes, and the next one checks every gap and step in levels 1 to 8 against it.
- **Harder or kinder levels:** in `RULES.level`: `gap`, `spikes`, `stepUp` (the first number always comes, the second more and
  more often up to level `hardAt`), `rest` (flat tiles to breathe on after an obstacle), `parts` (how many obstacles), `often`
  (which obstacles come most). The lines "a person plays" say what share of tries reaches the flag, level by level, for a
  careful, a hasty, a clumsy and a shaky player.
- **A level drawn by hand:** `Game.read([' S   o    ^   F', '####  #########'], 1)` gives a level from text (`#` ground, `^`
  spikes, `o` a coin, `S` the start, `F` the flag), and `Game.make(seed, 1, level)` starts a round on it. The level after it is
  made from the seed again; to play only drawn levels, give `Game` a list of them where it now calls `build` for the next one.
  A drawn level may be higher than 8 rows: the picture then follows the figure up and down too.
- **A new obstacle:** a new letter in the tiles (see `tile()` and the spikes in `tick()`), a new `kind` in `build()`, its drawing
  in `View.world()`, and a line in the tests that the person bot still gets through.
- **His song:** put the MP3 in `musik\`, set `RULES.music.src` to `'musik/<file>.mp3'`.
- **A new sound:** `Sound.def('name', [...])` in `main.js`, parts as plain data (see `grund/sound.js`), played in `tell()`.

## What to keep true

- The rules never call `Math.random` and never touch the page: `Game` must keep running in Node. A level is made from the seed
  and the level's number alone, so the same seed is the same game.
- Every gap, step and row of spikes stays inside the jump with time to spare (the tests ask for 0.15 s to press in). A change to
  the jump or to `RULES.level` is not done until `node tests/run.js` says so and the careful person still reaches the flag.
- A frame is cut into pieces of at most `RULES.tick` seconds, so nothing passes through a tile even at 10 frames a second. Keep
  moving the figure sideways first and then up or down, each against the tiles.
- Coyote time and jump buffer (`RULES.jump.coyote`, `buffer`) are what make the jump feel fair on a phone. Do not set them to 0.
- Moves are read through `Pad` (`Pad.move()`, `Pad.held('a')`, `Pad.pressed('a')`), never straight from the finger; the Up key
  jumps too. `main.js` turns the stick into left, still or right with `RULES.pad.dead`, so Right and Up together still run at
  full speed.
- Anything pressed is at least 60 units across (the view is 360 units on its short side): the pause button, "Spela igen", the
  stick and the button "Hoppa".
- The picture never shows outside the level, and at least 12 tiles across and 8 down are seen (`RULES.camera`). Sparks and
  words (`Fx`) are given places in the level and drawn inside the camera's transform in `main.js`, so they stay where they
  happened.
- A change to what is saved: raise `RULES.save.version` and add the step to `migrate` in `main.js`.
- The result screen waits `RULES.over.wait` before a press starts a new round, so a fast finger does not skip the score.
