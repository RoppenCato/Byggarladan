# How it runs, is checked and is put out

For Claude, in English. Pontus never needs to read this. Everything here is a page for the browser: plain JavaScript, a canvas
or plain HTML, no build step, no framework, nothing to install but Node (Robin, 2026-12-06: "Vi vill göra det enkelt").
The one exception is a shell that brings its own tools, last under "A build".

## A build

`node verktyg/nytt-bygge.mjs <skal> "<name>"` makes `byggen/<name>/`, a folder that holds everything it needs:

```
index.html     the page: plain <script src> lines in order
grund/         the base, copied from the box's grund/src when the build was made
src/           this build's own files: rules.js (numbers and words), game.js (rules), view.js (look), main.js (the page)
tests/         run.js and the build's tests (Node)
tools/         parsecheck.js, dupcheck.js
beslut.md      Pontus decisions
docs/          delar.md, ideer.md, prov.md, laget.md, skal.md
musik/         his songs
```

A fix to `grund/` inside a build stays in that build. If it would serve every build, make it in the box's `grund/src` too
(and say so in `om-ladan.md`).

### A shell that brings its own tools

A shell with a `package.json` of its own (the 3D driving shell, `bil-3d`) is too big for plain script lines: it has its own
libraries, its own test page and a build step. The box treats it as a whole:

- `nytt-bygge.mjs` copies it as it is (no `grund/`, no `tools/`, never `node_modules/` or `dist/`), fills in the name
  (the page's title, the package's name, the keys of the save), and adds the papers (`beslut.md`, `docs/`).
- The first time, run `npm install` in the build's folder. It fetches the libraries and needs the internet. Tell Pontus it
  takes about a minute and happens once for each build. (`kontroll.mjs` does it by itself when it has not been done.)
- Its test page is a line of its own in `.claude/launch.json`, added by `nytt-bygge.mjs`: the build's folder name, Vite run
  by Node, a port of its own from 8801 up. Start it by that name, like `provsidan`; it shows beside the chat and a change
  shows at once. The address is in the build's `docs/laget.md`. When a build is moved to `arkiv\`, take its line out.
- `node verktyg/kontroll.mjs <bygge>` runs the build's own `npm test`.
- "Mina byggen" on the box's test page cannot show its files as they are. It links to the built copy (`dist/`, made by
  `npm run build`) when there is one: plain files with relative addresses and nothing kept in the browser. Build it again
  after a change Pontus should see there. The built copy is also what goes to the phone: the same Wi-Fi first
  (`http://<address>:8791/byggen/<name>/dist/`). As a private page it has not been tried: the built script is one file of
  about 760 kB with the drawing library in it, and a page in the viewer gets no address flags, no tilt steering and no
  installing.
- `npm run build:app` makes the installable copy (a manifest and a service worker). Only for an https address of its own,
  which is an open address: only when Pontus asks. Never on the test page, where it would keep showing old files.
- The build's `docs/skal.md` and its own `README.md` say the rest. The rules of this page still hold: numbers in one place,
  rules that a test can run without a screen, finger and keys, Swedish on everything Pontus sees.

### Several drafts of one idea

When the idea fits more than one shell (`CLAUDE.md`, "En bred idé får några varianter"), each variant is a build of its own:

- `nytt-bygge.mjs` once for each, with a working name from his words and what tells it apart ("Bilspel på bana", "Bilspel i
  stan"). The folder keeps that name. Use the same name beside the number in the chat: it is what he sees on "Mina byggen".
- **The order.** The first one he gets is the one that is quickest to make ready: a small shell that already is his idea.
  If a shell that brings its own tools is among them, start its `npm install` in the background before anything else.
- **Dressing.** A shell that already is his idea gets its name and the line that says how to play, nothing more. A shell
  that needs new drawings to be his idea is the slowest: make it last.
- **Trying.** What changed is what is tried. A variant whose game files are untouched since the shell: start it and play a
  little at both sizes, with no errors. A variant with new drawings or words: the whole round under "Checking".
- **While he plays the first one,** never touch the tab he has in front. Open a tab of your own in the background
  (`tabs_create`), give its `tabId` to every call, and step the game yourself there (`?drive=1`, `Loop.step(n)`). A shell with
  its own tools is tried there as its built copy (`/byggen/<name>/dist/?mute=1`), not on its own test page, which opens a
  tab of its own. Close your tab when you are done.
- **Saving.** One save for each, when it has been checked and tried, so that one can be taken back alone.
- **The papers.** In each: one line in `docs\laget.md` (one of the drafts of this idea, and which the others are). The rest
  of the papers are written for the one he chooses.
- **The link in the chat** is the build on the box's test page (`http://localhost:8791/byggen/<name>/`), and for a shell with
  its own tools its built copy there (`.../<name>/dist/`, made with `npm run build`). Then all of them are also on "Mina
  byggen", the first page of the test page.
- **The picture in the chat** is the game while it is played, not its start screen, at the size of a phone held upright.
  Send it with the app's tool for sending a file to the user, if this session has one. If it has none, say so: the pane
  beside the chat is then the picture.
- **The ones he does not choose:** move the folder to `arkiv\<name>\`, add the line to `arkiv\README.md`, take a line of
  theirs out of `.claude/launch.json`, and save. `node_modules/` need not come along: `npm install` makes it again.

## The code

- Every file is one global module in an IIFE, ending `if (typeof module !== 'undefined') module.exports = Name;`. It touches no
  window at load time, so it loads in Node for the tests. Only `src/main.js` touches the page.
- A module gets another with `need('Name', './file.js')` (require in Node, the global in the page). No `import`: the page
  must also open straight from the file.
- Comments at the end of a line or in `/* */`. Never code after `//` on the same line (dupcheck finds it).
- Code and comments in English. Everything the player reads in Swedish, in `RULES.text`.
- **Units.** `Loop` makes the window's shorter side `RULES.view.short` units (360). `Loop.w` and `Loop.h` are the view now.
  Lay out from them every frame: a phone held upright is about 360 x 800, a wide window about 640 x 360.
- **A thing to press** is at least 60 units across, with its reach.
- **Input.** `Input.taps()`, `lifts()`, `swipes()`, `stick()` for the finger and the mouse alike; `Input.held('left')`,
  `pressed('a')`, `axis()` for keys and on-screen buttons. Every game works with a finger alone and with keys alone.
- **Rules are pure.** A state (plain data) and `step(state, dt, input)`. No `Math.random` (use `Rng` with a seed in the state),
  no page, no drawing, no sound. Effects (`Fx`) may use `Math.random`.
- **Numbers live in `src/rules.js`.** A change of feel is a change of a number there.
- **What is saved** has a version. A change to its shape: raise `RULES.save.version`, add the step to `migrate`.
- **Sound** is made in code (`Sound.def`, `Sound.play`). It can start only inside a press, a lift or a key; `Input.bind` runs
  `Sound.unlock()` there. **Music** is a file played as it is (`RULES.music.src`).

## The address flags

- `?mute=1` no sound at all. Always test with it.
- `?drive=1` the page makes no frames of its own; step them with `Loop.step(n)`. A hidden preview pane still moves, and a
  check can be repeated exactly.
- `?seed=7` the same game every time.
- `?prov=1` (the shell `verktyg` only) the tool keeps its things under a key of its own, and says "Provläge" under the list.
  Try a tool there, so that nothing you write lands among what he has written.
- `App.screen()`, `App.state()`, `App.field()` tell a check what the game shows.

## Checking

```
node verktyg/kontroll.mjs <bygge>     parse + names + the build's tests; exit 1 and lines marked !! on a fault
node verktyg/kontroll.mjs --skal      every shell, each made into a fresh build under _prov/
node verktyg/kontroll.mjs --mapp <f>  one build that lies somewhere else (made with nytt-bygge --till <folder>)
```

Then try it yourself in the preview at two sizes, about 412 x 915 (a phone held upright) and about 1280 x 720, with `?mute=1`:
start it, play it, lose, start again. Look at a picture of each. `Log.count()` must be 0. Say what you did not try.
A game that cannot be lost (`bil`) is driven to its end instead; if you do not get there, say that the result screen is not tried.
A tool or a page has nothing to lose: for a tool (with `?prov=1` too) add a thing, leave a needed field empty and see the
message, search for it, change it, tick it, take it away and bring it back with Ångra. For a page, press every link.

A test prints labelled values; a line starting `!!` is a fault. Every new rule gets a line. A bot that plays like a person
(needs time to see, presses a few times a second) must be able to keep up: that is what says a game can be played.

**The drawing check** (`tests/rita.js` in a build, from `grund/tests/`, run with the build's tests) draws every screen without
a browser, at both sizes. A slip in `src/view.js` that parses but throws when a screen is drawn becomes a `!!` line with the
file and the line. It reaches the result screen only where one held key loses the game (`tryck`, `sidan`); for the others it
says so. It counts what is painted, not whether it looks right: looking is still yours.

**A check that sends real touches** in the preview: a touch move reaches the page one frame late, so with `?drive=1` wait two
frames before `Loop.step`. A touch end must name the finger that lifts. Put the finger down first, then drag.

## The test page on the computer

`.claude/launch.json` starts `node verktyg/server.js 8791` (the entry `provsidan`). `http://localhost:8791/` lists the
builds ("Mina byggen"); a build is at `http://localhost:8791/byggen/<name>/`. Nothing is cached. A build also opens straight
from its `index.html` (not one from a shell that brings its own tools: that one has its own entry, above).

## To the phone

In this order. Which of them works on Pontus computer is noted in `om-ladan.md` once it has been tried there.

1. **A private page in his Claude app** (if this session has a tool that publishes pages, an "artifact"): publish the build's
   `index.html`, `grund/` and `src/` (and `musik/` if used), nothing else. Only he can open it, on any of his devices.
   Inside that viewer: the address flags do not work; the browser's storage may be missing (`Save.storage` then keeps things
   in memory and the best score is forgotten when the page closes: say so); sound starts at the first press (for a finger
   that is the lift); no downloads; the page cannot open a browser question box (`confirm`, `prompt`).
   Lasting data across his devices needs the viewer's own storage capability: read the tool's guide before promising it.
2. **The same Wi-Fi:** `node verktyg/server.js 8791 --lan` prints an address the phone can open while the computer is on.
   Windows asks once whether Node may be reached on the network: explain the box first (rule 10 in `CLAUDE.md`).
3. **An open address** (GitHub Pages or the like): only when Pontus asks for it in the chat, once for each time, and only
   after the check under "Hans jobb" in `CLAUDE.md`. Setting it up the first time is a thing to ask Robin about.

## Saving

"Spara" is a git commit in the box's folder, one for each thing that is done, with a line in Swedish about what changed and
why. Add what belongs to that thing, by its path (the build's folder; `.claude/launch.json` when a build got a line there),
never everything at once: other things may lie unsaved in the folder. A new draft is one save: the build as the tool made
it and its first dressing together. Never rewrite history. "Ångra det senaste" is `git revert` of the last commit (a new commit that takes it back), never
a reset. Whether saves are also sent to GitHub depends on how Robin set the box up: see `om-ladan.md`. Never store a password
or a key in a file.
