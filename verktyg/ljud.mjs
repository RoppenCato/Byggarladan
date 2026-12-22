// The ready sounds: looks in the box's sound box (ljudlada/) and puts sounds from it into a build.
//   node verktyg/ljud.mjs                        every sound in the box, by group: its name, what it is, how long
//   node verktyg/ljud.mjs --sok mynt             the sounds whose name, group or description holds the word
//   node verktyg/ljud.mjs <bygge>                the ready sounds that build has, and where they come from
//   node verktyg/ljud.mjs <bygge> mynt lock      puts those into the build (the ones it has stay)
//   node verktyg/ljud.mjs <bygge> tap=knapp      puts the box's "knapp" in under the game's own name "tap": it then plays
//                                                wherever the game plays 'tap', and no code changes
//   ... --vol 0.6                                with names: that much of the level Robin set by ear (0.6 is quieter, 1.5 is
//                                                louder, 1 is his level and what a sound gets without this)
//   node verktyg/ljud.mjs <bygge> --bort tap     takes one out again (the coded sound of that name, if any, is back)
//   ... --mapp <folder>                          instead of <bygge>: a build that lies somewhere else
// A build's sounds lie in its ljud/ljud.js, the files themselves written as text, so the page also opens straight from the
// file and a phone plays them without a wait. The page gets one line that loads it, after grund/sound.js. ljud/KALLOR.md says
// where each sound comes from. Play one with Sound.play('name'), as any other sound (grund/sound.js).
// After putting a sound in it says how loud it peaks, and against the coded sound it replaces: nobody here can hear, so that
// is what there is to go on before Pontus has listened.
// You choose the sounds for him (Robin, 2026-12-22). When he asks to change one he listens on the test page:
// /ljudlada/?visa=mynt,klocka,val (three, numbered, without names). /ljudlada/ (all of them) is for Claude and Robin.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), box = path.join(root, 'ljudlada');
const args = process.argv.slice(2);
const stop = msg => { console.log(msg); process.exit(1); };
const take = flag => { const i = args.indexOf(flag); if (i < 0) return null; const v = args[i + 1]; args.splice(i, 2); return v == null ? '' : v; };
if (!fs.existsSync(path.join(box, 'ljud.json'))) stop('!! the sound box is missing: ljudlada/ljud.json');
const all = JSON.parse(fs.readFileSync(path.join(box, 'ljud.json'), 'utf8')).ljud, byName = Object.fromEntries(all.map(s => [s.namn, s]));
const line = s => '  ' + s.namn.padEnd(15) + String(s.langd.toFixed(1) + ' s').padStart(7) + (s.filer.length > 1 ? ' x' + s.filer.length : '   ') + '  ' + s.ar;

const word = take('--sok'), folder = take('--mapp'), away = take('--bort'), volArg = take('--vol');
if (word != null || (!args.length && folder == null)) {
  const q = (word || '').toLowerCase(), hits = all.filter(s => !q || (s.namn + ' ' + s.grupp + ' ' + s.ar).toLowerCase().includes(q));
  let group = ''; for (const s of hits) { if (s.grupp !== group) { group = s.grupp; console.log('\n' + group); } console.log(line(s)); }
  console.log('\n' + hits.length + ' of ' + all.length + ' sounds' + (q ? ' hold "' + q + '"' : '') + '. You choose. Three for Pontus to hear, when he has asked to change a sound: the test page, /ljudlada/?visa=a,b,c');
  process.exit(0);
}
const dir = folder != null ? path.resolve(folder) : path.join(root, 'byggen', args.shift());
const page = path.join(dir, 'index.html'), file = path.join(dir, 'ljud', 'ljud.js');
if (!fs.existsSync(page)) stop('!! there is no build in ' + dir);
if (fs.existsSync(path.join(dir, 'package.json'))) stop('!! this build brings its own tools (the 3D driving shell): its sounds are made in its own src/audio/sound.js, not here');
const HEAD = '/* The ready sounds of this build, from the box\'s ljudlada. Written by verktyg/ljud.mjs: do not edit by hand (a change\n   is `node verktyg/ljud.mjs <bygge> ...`). name: { vol, ur (its name in the box), takes: the files themselves, as base64 }. */\nvar LJUD = ';
const TAIL = ';\nif (typeof Sound !== \'undefined\' && Sound.pack) Sound.pack(LJUD);\nif (typeof module !== \'undefined\') module.exports = LJUD;\n';
let have = {};
if (fs.existsSync(file)) { const t = fs.readFileSync(file, 'utf8'), a = t.indexOf('var LJUD = '), b = t.lastIndexOf(TAIL.slice(0, 20)); if (a < 0 || b < 0) stop('!! ' + file + ' is not as this tool wrote it: take it away and add the sounds again'); have = JSON.parse(t.slice(a + 11, b)); }
const list = () => { const names = Object.keys(have); console.log(names.length ? names.map(n => '  ' + (n === have[n].ur ? n : n + ' = ' + have[n].ur).padEnd(26) + 'vol ' + have[n].vol + '   ' + (byName[have[n].ur] ? byName[have[n].ur].ar : '(no longer in the box)')).join('\n') : '  no ready sounds in this build'); };

if (!args.length && away == null) { console.log('ready sounds in ' + path.basename(dir) + ':'); list(); process.exit(0); }
const vol = volArg == null ? null : +volArg; if (vol != null && !(vol > 0 && vol <= 4)) stop('!! --vol takes a number above 0 and at most 4, like 0.6 (1 is the level Robin set)');
if (away != null) { if (!have[away]) stop('!! the build has no ready sound named ' + away); delete have[away]; }
for (const a of args) {
  const [name, from] = a.includes('=') ? a.split('=') : [a, a], s = byName[from];
  if (!/^[A-Za-z][\w]*$/.test(name)) stop('!! "' + name + '" is no name for a sound (letters, digits and _)');
  if (!s) { const near = all.filter(x => x.namn.includes(from) || from.includes(x.namn)).map(x => x.namn); stop('!! the box has no sound named "' + from + '"' + (near.length ? ' (near it: ' + near.join(', ') + ')' : '') + '. See them all: node verktyg/ljud.mjs'); }
  have[name] = { vol: +(s.vol * (vol != null ? vol : 1)).toFixed(3), ur: s.namn, takes: s.filer.map(f => fs.readFileSync(path.join(box, 'filer', f)).toString('base64')) };
}
fs.mkdirSync(path.dirname(file), { recursive: true });
fs.writeFileSync(file, HEAD + JSON.stringify(have, null, 1) + TAIL);
const used = [...new Set(Object.values(have).map(h => h.ur))].filter(n => byName[n]);
fs.writeFileSync(path.join(dir, 'ljud', 'KALLOR.md'), '# Varifrån byggets färdiga ljud kommer\n\nLjuden är ur Byggarlådans ljudlåda. Allt är Robins egna ljud eller inspelningar som är CC0 eller fria att använda: ingen måste\nnämnas, men de som spelade in bad om det. Ta med den här listan om bygget läggs på en öppen adress.\n\n' + (used.length ? '| Ljud | Källa och licens |\n| --- | --- |\n' + used.map(n => '| `' + n + '` | ' + byName[n].kalla + ' |').join('\n') + '\n' : 'Bygget har inga färdiga ljud just nu.\n'));
let html = fs.readFileSync(page, 'utf8');
if (!/<script\s+src="ljud\/ljud\.js"/.test(html)) {
  const at = /^([ \t]*)<script\s+src="grund\/sound\.js"><\/script>[ \t]*\r?\n/m.exec(html);
  if (!at) stop('!! the page does not load grund/sound.js on a line of its own, so the sounds were written to ljud/ljud.js but nothing loads them: add <script src="ljud/ljud.js"></script> after the line that loads the base\'s sound');
  const nl = at[0].endsWith('\r\n') ? '\r\n' : '\n';
  html = html.slice(0, at.index + at[0].length) + at[1] + '<script src="ljud/ljud.js"></script>' + nl + html.slice(at.index + at[0].length);
  fs.writeFileSync(page, html);
  console.log('the page now loads ljud/ljud.js (one line added to index.html)');
}
console.log('ready sounds in ' + path.basename(dir) + ' (' + (fs.statSync(file).size / 1024).toFixed(0) + ' kB):'); list();

// How loud, in numbers. A coded sound peaks at about its loudest part times the base's own level (0.6); a ready sound's peak
// as played is in the box's list (topp). The coded sounds are the base's (grund/sound.js) and the build's own (Sound.def in src/).
const coded = {};
try { Object.assign(coded, createRequire(import.meta.url)(path.join(dir, 'grund', 'sound.js')).defs); } catch (e) {}
for (const f of fs.existsSync(path.join(dir, 'src')) ? fs.readdirSync(path.join(dir, 'src')).filter(x => x.endsWith('.js')) : []) {
  const t = fs.readFileSync(path.join(dir, 'src', f), 'utf8'), re = /Sound\.def\(\s*'(\w+)'\s*,\s*\[/g; let m;
  while ((m = re.exec(t))) {
    const i = m.index + m[0].length - 1; let depth = 0, j = i; for (; j < t.length; j++) { if (t[j] === '[') depth++; else if (t[j] === ']' && --depth === 0) break; }
    try { const parts = new Function('return ' + t.slice(i, j + 1))(); if (Array.isArray(parts)) coded[m[1]] = parts; } catch (e) {}
  }
}
const under = db => Math.round(-db) + ' dB under full';
for (const a of args) {
  const [name, from] = a.includes('=') ? a.split('=') : [a, a], s = byName[from], mine = s.topp + 20 * Math.log10(vol != null ? vol : 1), parts = coded[name];
  if (!parts || !parts.length) { console.log('how loud: ' + name + ' peaks ' + under(mine) + '.'); continue; }
  const old = 20 * Math.log10(0.6 * Math.max(...parts.map(p => p.vol != null ? p.vol : 0.5))), d = Math.round(mine - old), even = Math.min(4, (vol != null ? vol : 1) * Math.pow(10, (old - mine) / 20));
  console.log('how loud: ' + name + ' peaks ' + under(mine) + '; the coded "' + name + '" it replaces peaks about ' + under(old) + ', so it is ' + (d === 0 ? 'as loud at its peak' : Math.abs(d) + ' dB ' + (d < 0 ? 'quieter' : 'louder') + ' at its peak (--vol ' + even.toFixed(1) + ' would make them even)') + '. A peak is not how loud it sounds: his ear decides.');
}
