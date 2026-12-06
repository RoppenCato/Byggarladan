# The shell "hemsida": a site

For Claude, in English. This build was made from the shell `hemsida` on {{DATUM}}.

**What it is.** One page, for a phone and a computer: a big title, a line under it, and parts in order: songs with a player
(one plays at a time, the next starts when one ends, a press on the line under a song jumps in it), text, and links. No canvas,
no game loop: plain HTML made from plain data. It comes with one short example tune made in code, so the player can be tried.

**Ideas it fits:** his music on a page to send to friends, a page about a build, an invitation, a page for a club or a hobby,
a price list. With a new kind of part: a gallery of pictures he took himself, opening hours, a map link.

**Ideas it does not fit:** something to play (use a game shell), or something where things are written in and kept (use `verktyg`).

## Where things are

| File | What | Change it for |
| --- | --- | --- |
| `src/innehall.js` | every word and every song, as plain data (`SITE`) | the title, the texts, the songs, the links, the order of the parts |
| `src/stil.css` | the look; the colours are the few lines under `:root` | colours, sizes, the shape of a song's row |
| `src/sida.js` | makes the page from the words, pure (`Page.html`) | a new kind of part |
| `src/spelare.js` | the player's rules, pure (`Player`) | shuffle, repeat, remembering where a song was |
| `src/main.js` | joins the buttons to the one audio player | what the page shows while a song plays |
| `tests/sida.js` | the page and the player, in Node | every new kind of part and every new rule gets a line |
| `musik/` | his songs (MP3, or WAV) | |

## The quickest changes

- **A first draft of his idea:** the words in `SITE` and the eight colours under `:root`. Ten minutes; then show it.
- **A song of his:** he puts the MP3 in `musik\`; add a line to the `songs` list (`title`, `file`, `note`). Remove the example.
  The test says if a song is listed but not in the folder.
- **A new part:** a new `type` in `SITE.parts`, a branch for it in `Page`'s `part()`, its look in `stil.css`, a line in the test.

## What to keep true

- Every word goes through `Page.esc`. A link is kept only if it is http or https.
- Anything pressed is at least 56 px across. The page reads well at 360 px wide and at 1280 px wide.
- No picture or font is loaded from another site. Pictures are his own files in the build, or drawn in CSS.
- His subscription with Suno decides what his songs may be used for. Ask before the page goes on an open address.
- Nothing about a customer, and nothing of his employer's, on a page others can open (see "Hans jobb" in the box's `CLAUDE.md`).
