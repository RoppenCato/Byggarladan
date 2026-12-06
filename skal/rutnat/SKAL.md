# The shell "rutnat": a board of squares, one move at a time

For Claude, in English. This build was made from the shell `rutnat` on {{DATUM}}.

**What it is.** A board of cards, face down. Press two: a pair stays up, two different ones turn back after a moment. Find all
pairs in as few moves as possible. Each level has more pairs (6, 8, 10, 12). The fewest moves on each level is kept. There is no
way to lose and no clock. A finger or the mouse presses a card; the arrow keys walk a frame over the cards and Space picks.
The board lays itself out for the window: 3 x 4 upright on a phone, 4 x 3 in a wide window, and so on.

**Ideas it fits** (re-dress it, or keep the board and change the rules): memory with car parts or tools, a matching quiz (a
picture and its name), and with new rules anything that is a board and a move at a time: three in a row, a sliding puzzle,
lights out, a find-the-odd-one, a simple card game.

**Ideas it does not fit:** anything where something moves by itself in real time (use `tryck`, `uppifran`, `sidan` or `bil`).

## Where things are

| File | What | Change it for |
| --- | --- | --- |
| `src/rules.js` | every number and every word the player reads | how many pairs a level has, how long wrong cards stay up, colours, the texts, the song |
| `src/game.js` | the rules, pure: a state and `Game.step(state, dt, picks)`; `Game.grid` lays the board out | new rules for the board |
| `src/view.js` | how it looks; `SYMBOLS` is the pictures on the cards, `boxes()` where every card is | what the cards show, the table, the screens |
| `src/main.js` | joins it to the page: screens, sounds, effects, the cursor for keys, the save | which sound and effect an event gets |
| `tests/spel.js` | bots that play the rules in Node, and the board's layout at both sizes | every new rule gets a line here |
| `grund/` | the base all builds share | rarely |

## The quickest changes

- **A first draft of his idea:** change `RULES.text`, `RULES.color` and the pictures in `SYMBOLS` (one small drawing function
  each; a level never has more pairs than there are pictures, the test says so).
- **Easier or harder:** `RULES.pairs` (any even layout works: the board finds its own columns and rows) and `RULES.flipBack`.
- **Another board game:** keep `Game.grid`, `View.boxes`, the cursor and the screens; replace the state and `pick()` in
  `game.js` and what a square shows in `view.js`.
- **His song:** put the MP3 in `musik\`, set `RULES.music.src` to `'musik/<file>.mp3'`.

## What to keep true

- The rules never call `Math.random` and never touch the page: `Game` must keep running in Node.
- Every card is at least 60 units on its shorter side at both sizes (the test "the cards on the screen").
- A picture is told apart by its shape, not only by its colour.
- A fast player never has to wait: a press while two wrong cards are up turns them back at once.
- A change to what is saved: raise `RULES.save.version` and add the step to `migrate` in `main.js`.
