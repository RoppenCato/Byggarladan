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

Built, checked and pushed: `grund\`, `verktyg\`, `mallar\`, the papers, and the shells `tryck`, `rutnat`, `hemsida`,
`verktyg`. Each shell passed its checks and was used in a real browser at phone size and at computer size.

**In flight in the cloud, 2026-12-06:** the shells `uppifran` (walk around, seen from above), `sidan` (jump, seen from
the side) and `bil` (drive a car, seen from above). The cloud session pushes each when it is checked, moves its row in
`docs\skalen.md` from "Kommer" to "Finns", and then removes this paragraph. If this paragraph is still here, run
`git pull` before you touch `skal\`. If it is still here the day after, the cloud session was closed first: the shells
that are missing from `skal\` are yours to build, after the pattern of `skal\tryck` and the rules in `docs\plattform.md`.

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
