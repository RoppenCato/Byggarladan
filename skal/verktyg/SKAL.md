# The shell "verktyg": a tool that keeps what is written in

For Claude, in English. This build was made from the shell `verktyg` on {{DATUM}}.

**What it is.** A list, a form and a search. Press Ny, fill in, Spara. Press a thing to change it or take it away (Ångra brings
it back; there is no "are you sure?"). A tick marks a thing as done and puts it last. What is written is kept in the browser
on that phone or computer, with a version. A copy can be saved to a file, read in again, or copied as text.

**Ideas it fits:** notes job by job, a checklist before a car leaves, parts to order, time spent, a shopping list, a log of
songs made, what was lent to whom. Anything that is "things with a few fields".

**Ideas it does not fit:** something several people fill in together, or that must be the same on his phone and his computer:
what is kept here stays on the one device. Say that plainly when he asks for it; it needs a store on the net, which is a
decision for him and Robin (an account, maybe a cost).

## Where things are

| File | What | Change it for |
| --- | --- | --- |
| `src/falt.js` | the fields one thing holds, and every word (`TOOL`) | what the tool is about: the fields, their labels, the texts |
| `src/lista.js` | the list's rules, pure (`Items`) | a new order, a sum, a filter, a new kind of field |
| `src/main.js` | builds the page from `TOOL`, shows the list, keeps the state | a new thing on the page (a sum at the top, a filter button) |
| `src/stil.css` | the look; the colours are the few lines under `:root` | colours and sizes |
| `tests/lista.js` | the rules, in Node | every new rule gets a line |

## The quickest changes

- **A first draft of his idea:** the fields and the words in `TOOL`. The page builds itself from them. Ten minutes; then show it.
  Field types: `text`, `area`, `number`, `date`, `check`, `choice` (with `options`).
- **A sum or a count at the top:** work it out in `Items` (pure, with a test), show it in `main.js`.
- **Colours:** the eight lines under `:root` in `stil.css`.

## What to keep true

- What he has written is his. Never clear it, never change its shape without a migration: renaming or removing a field's `key`
  means raising `TOOL.save.version` and adding the step to `migrate` in `main.js`, with a test.
- Text he wrote goes onto the page with `textContent`, never as HTML.
- Taking away is undone with Ångra, not asked about first (a page inside the Claude app cannot show a question box).
- The line under the list says where things are kept. Inside the Claude app's page viewer the browser may have no storage:
  the tool then says so (`notKept`) and keeps things until the page closes. Do not hide that.
- **Trying it yourself:** always with `?prov=1` in the address (and `?mute=1`). The tool then keeps its things under a key of
  its own (`<key>.prov`) and the line under the list says "Provläge". Never add, change or take away a thing in his real list,
  and leave the pane on the address without `?prov=1` when you are done.
- **His job:** never a customer's name, registration number or phone number in a build that is put on an open address, and
  never a number about a car that he did not write in himself (see "Hans jobb" in the box's `CLAUDE.md`).
