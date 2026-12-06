# Överlämning: från molnet till den lokala sessionen

Written 2026-12-06 by the cloud session that built the kit, for the Claude session Robin opened in this folder on his own
PC (Robin, 2026-12-06: "Det finns en lokal session nu i Byggarlådan. Du kan flytta dit och ta bort den här chatten").
Read it once, do what is left, then delete this file: the lasting record is `om-ladan.md`.

## Who you are talking to

**Robin, not Pontus.** The kit is not on Pontus's computer yet. `CLAUDE.md` is written for the Claude that will build for
Pontus; until Robin has set it up there, you are finishing the kit with Robin. Robin's own rules for how to work with him:

- Swedish, plain words, short sentences. He reads on his phone.
- Show, don't describe: a picture or a link he can open, and say exactly how to try it.
- His decisions are written "(Robin, date)" with his own words; yours are marked "mitt val". Nothing he decided is reopened
  without saying so.
- Don't ask about everything. Decide, mark it, show it. One question goes in plain words; a round of several goes as
  choice boxes.
- What he decided, word for word, is in `om-ladan.md`. The short of it: Pontus chats with Claude the way Robin does; it is
  not a course; one Claude does everything; prepared shells that quickly become drafts to try; browser games; no Blender,
  no Sonic Pi; simple.

## Where the work stands

Built, checked and pushed: `grund\`, `verktyg\`, `mallar\`, the papers, and every shell in `docs\skalen.md`. Each plain
shell passed its checks on a fresh build and was played in a real browser at phone size and at computer size. Nothing is in
flight in the cloud any more: the cloud chat is closed, and everything here is yours.

## What is left

0. **Bring in Robin's driving starter as the shell `bil-3d`. This comes first.** (Robin, 2026-12-06: "Theres a new game
   template added for a driving game. Make sure that will be part of his package")
   - **Where it is:** `C:\dev\2D game template\starters\driving-3d` on this PC, committed there on 2026-12-06 by Arthur, GD
     (the MrDriver session), not pushed to GitHub. The cloud session could not read it, so nothing below is tried on the
     real files. What is known comes from Arthur's own report: Vite and Three.js; the car, a town built from a map file,
     the camera, the GPS line, a round map and one job (a delivery); thumb pad, pedals and tilt on a phone, W A S D with
     gears on a computer; three stand-in cars and the made-up town Gridby, all made in code; sounds made in code;
     `README.md`, `MAPS.md` (a real town is one line and one command) and `EXPAND.md`; 158 tests; about 11 700 lines.
     Arthur can be asked (`ListAgents` on this PC).
   - **Copy it, never move it:** the whole folder to `skal\bil-3d\`, without `node_modules\` and `dist\`. The template
     stays as it is. Its origin goes in `om-ladan.md` under "Vad som kommer från Robins mall".
   - **The tools are ready for it** and tried with a stand-in: a shell with its own `package.json` is copied whole by
     `nytt-bygge.mjs`, checked with its own `npm test` by `kontroll.mjs`, left out of `visa-skalen.mjs`, and listed by
     the test page with a link to its `dist\`. `docs\plattform.md` has the section. Check each of these against the real
     thing: `node verktyg/nytt-bygge.mjs bil-3d "Min stad"`, `npm install`, `npm test`, `npm run dev`, `npm run build`.
   - **What to look at:** where `{{GAME}}` stands (the tool fills it with the build's name, which has spaces and Swedish
     letters: that must not land in the package's name; `{{NYCKEL}}` is the safe one). The save key. Whether the built
     copy works from a subfolder and as a private page (Vite's `base`). A line in `.claude\launch.json` for its test page.
   - **Make it Pontus's:** every word the player reads in Swedish. A `SKAL.md` like the other shells' (what it is, where
     the numbers are, how to re-dress it, what `EXPAND.md` offers). A real town is a download from OpenStreetMap: his
     Claude does it on his ask, and the map's licence line ("© OpenStreetMap contributors") goes on the page.
   - **Then the papers:** move `bil-3d` from "Kommer" to "Finns" in `docs\skalen.md`; in `CLAUDE.md`, under "Du gör allt,
     och enkelt", say in a line that this one shell has its own tools and where that is explained; note what was tried in
     `om-ladan.md`; in `README.md`, say that the first build from it needs the internet.
   - **Show Robin:** a picture at phone size and how to try it.
1. **Try on a real Windows PC what the cloud could not.** `node verktyg/kontroll.mjs --skal` (every shell, built fresh).
   A build opened by double-clicking its `index.html`. The test page from `.claude\launch.json` beside the chat. The
   phone on the same Wi-Fi (`node verktyg/server.js 8791 --lan`). Whether you have the tool that puts out a private page
   for the phone. Write what you find under "Provat och inte provat" in `om-ladan.md`.
2. **Play the part of Pontus once.** In a fresh chat in this folder, write the test sentence from `README.md` ("Jag vill
   göra ett spel där man fångar muttrar som faller.") and see whether `CLAUDE.md` makes Claude do the right thing: a draft
   first, plain words, no commands handed to him. Fix `CLAUDE.md` where it does not. Delete the trial build afterwards.
3. **Robin's open judgements** are listed last in `om-ladan.md`: the words in `CLAUDE.md`, the list of shells, the name,
   whose GitHub. Show him, don't decide for him.
4. **How it sounds.** Nobody has heard the sounds or the example tune. Robin has to listen.

## Things that are not written anywhere else

- `C:\dev\Byggarladan` on Robin's PC was first made by another session and held only `HANDOVER.md` and `utkast\`. Both are
  out of date; `om-ladan.md` and `CLAUDE.md` replace them. Ask Robin before deleting them.
- Robin has two private pages in his Claude account, made from this kit: **Skalen** (every finished shell behind one
  first page, made with `node verktyg/visa-skalen.mjs <folder>` and put out as it is) and **Tryck och fånga** (the first
  shell alone). Put out a new version of Skalen when a shell is added or changed, so his link stays the same.
- In the Claude app's viewer a page cannot save a file, cannot open a question box, and gets no `?mute=1`. A shell must
  work without all three. Sound starts only from a press, and for a finger that is the lift.
- Never run `git add -A` here while another session is writing in `skal\`. Add what you made, by name.
- The Drok repo and its studios (Victor, Leonard, Hugh) have nothing to do with this kit. Nothing of the kit goes there.

## From the builders of `uppifran`, `sidan` and `bil`

Three helpers built these shells and reported what they met. None of it is done. Put what is worth keeping where it
belongs before this file goes.

- **New check, not yet in the papers:** `grund\tests\rita.js` draws every screen without a browser, at both sizes, and a
  slip in a `view.js` becomes a `!!` line with the file and the line. It reaches the result screen only where one held
  key loses the game (`tryck`, `sidan`); for the others it says so. `docs\plattform.md` should say that it exists, under
  "Checking". A way for every shell to show its result screen to the check (a small `App` hook) would close the gap.
- **Fixed in the base:** a sideways stick driven by keys went at 0.71 when up or down was held too (`grund\src\pad.js`).
  `sidan` and `bil` still carry their own one-line way round it in `main.js`; harmless, can go.
- **Wished for in the base:** a `keepOut` box in `Pad.setup`, so a free stick never starts on the pause button
  (`uppifran` cancels the press itself); a way to hide the resting stick; `Draw` has no oval and no line; `Fx` draws in
  screen units only, so a shell with a camera draws its sparks inside its own transform; `Sound` has no sound that plays
  on with pitch set each frame, so `bil` has no engine sound; two pad buttons' press zones overlap by about 7 units.
- **For any check that sends real touches:** a touch move reaches the page one frame late, so with `?drive=1` wait two
  frames before `Loop.step`; a touch end must name the finger that lifts; put the finger down, then drag.
- **Seen and left:** in `bil`, trees are drawn over the car, and in a square window the result panel covers the corners
  of the lap and time; in `uppifran`, a coin can lie behind "Tryck för att börja"; in `sidan`, the cap is clipped at the
  level's left wall, and on a phone held sideways the stick and the button lie over the ground.
- **Numbers nobody has felt,** only bots: in `uppifran` the hero's speed against the red ones' (150 against 50 to 80)
  and how long the late levels run; in `sidan` the whole jump (`jump.speed`, `gravity`, `fall`, `run.speed`, `jump.cut`);
  in `bil` the grip (`car.road.grip` 9: someone who loves cars may want more slide), the grass, and how far ahead the
  camera sees. Each shell's `src\rules.js` has them in one place. Robin and Pontus are the ones to feel them.
- **Choices in `bil` for Robin to judge:** "Kör igen" is the same track and "Ny bana" the next; the best time is kept
  for each track; nothing beside the road can be hit.
