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
