// Fills the sound box from Robin's sound library. FOR ROBIN'S COMPUTER ONLY: it needs ffmpeg and his game template with its
// library (C:\dev\2D game template\library\sounds). Pontus computer never runs this; the box holds what it made.
//   node ljudlada/fyll-pa.mjs                         reads urval.json, writes filer/*.mp3, ljud.json, index.html, KALLOR.md
//   ... --mall "D:/somewhere/2D game template"        the template lies somewhere else
//   ... --ffmpeg "C:/Dev/ffmpeg/bin"                  the folder with ffmpeg.exe, when it is not on PATH
// Every sound is copied, never moved: the originals stay as they are. A copy is made mono MP3 (every browser and phone plays
// it) at the level of the original. The level Robin set by ear in his own game goes along as a number (vol), counted over to
// the base's own level (grund/src/sound.js starts at 0.6), so a ready sound is as loud here as it is in Robin's game.
// The box is rebuilt whole: filer/ is emptied first, so a sound taken out of urval.json leaves the box.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url)), args = process.argv.slice(2);
const opt = (name, or) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : or; };
const mall = opt('--mall', 'C:/dev/2D game template'), lib = path.join(mall, 'library', 'sounds');
const bin = opt('--ffmpeg', fs.existsSync('C:/Dev/ffmpeg/bin/ffmpeg.exe') ? 'C:/Dev/ffmpeg/bin' : '');
const ffmpeg = bin ? path.join(bin, 'ffmpeg') : 'ffmpeg', ffprobe = bin ? path.join(bin, 'ffprobe') : 'ffprobe';
const run = (exe, a) => { const r = spawnSync(exe, a, { encoding: 'utf8' }); return { ok: r.status === 0, out: (r.stdout || '') + (r.stderr || '') }; };
if (!fs.existsSync(path.join(lib, 'index.json'))) { console.log('!! no sound library at ' + lib + ' (give --mall "<the template\'s folder>")'); process.exit(1); }
if (!run(ffmpeg, ['-version']).ok) { console.log('!! ffmpeg was not found (give --ffmpeg "<its bin folder>")'); process.exit(1); }

const GAME = { s: 'Survival game', z: 'Zite' }, BASE = 0.6;      // BASE: the level grund/src/sound.js starts at
// Where each set's sounds come from, as Robin's studios wrote it down (the template's library: sounds\survival\free\CREDITS.md
// and each set's NOTES.md). Every recording is CC0 or free for any use; no credit is required.
const SOURCE = {
  's:ui': 'Kenney, RPG Audio (CC0, kenney.nl/assets/rpg-audio): Robins val, putsade i hans ljudateljé.',
  's:combat': 'Gjorda i Sonic Pi i Robins ljudateljé för Survival-spelet.',
  's:chapter1': 'Robins ljudateljé (Survival-spelet), i lager av Wood Chopping Sound Pack, rubberduck (100 CC0 metal and wood SFX), Kenney och Beach Ocean Waves (jasinski, klippt av qubodup, OpenGameArt). Allt CC0 eller fritt att använda.',
  's:flesh': 'Robins ljudateljé (Survival-spelet), i lager av inspelningar som alla är CC0: BigSoundBank (Joseph Sardin), qubodup, Independent.nu, EZduzziteh, HaelDB, rubberduck.',
  's:weather': 'Robins ljudateljé (Survival-spelet), av inspelningar från BigSoundBank (Joseph Sardin, CC0).',
  's:ships': 'Robins ljudateljé (Survival-spelet), av inspelningar som alla är CC0 (BigSoundBank, Joseph Sardin).',
  's:free:swing_e': '3 melee sounds, remaxim, ur qubodups "Swish" (fritt att använda: public domain, CC0 eller WTFPL), opengameart.org/content/3-melee-sounds.',
  's:free:swing_f': '3 melee sounds, remaxim, ur qubodups "Swish" (fritt att använda: public domain, CC0 eller WTFPL), opengameart.org/content/3-melee-sounds.',
  's:free:raise_e': 'Kenney, Impact Sounds (CC0, kenney.nl/assets/impact-sounds).',
  's:free:clink_a': 'Kenney (CC0, kenney.nl).',
  's:free:block_a': 'rubberduck, 100 CC0 metal and wood SFX (OpenGameArt, CC0).',
  'z:ui': 'Robins ljudateljé (Zite), byggt av inspelningar som alla är CC0 (Kenney, rubberduck, BigSoundBank); klockor, horn och stråkar gjorda i Sonic Pi.',
  'z:fight': 'Robins ljudateljé (Zite), i lager av Survival-spelets ljud och inspelningar som är CC0 eller fria att använda (BigSoundBank, qubodup, Independent.nu, EZduzziteh, HaelDB, rubberduck, Kenney, remaxim).'
};
const sourceOf = (g, set, name) => SOURCE[g + ':' + set + ':' + name] || SOURCE[g + ':' + set] || null;

const pick = JSON.parse(fs.readFileSync(path.join(here, 'urval.json'), 'utf8'));
const index = JSON.parse(fs.readFileSync(path.join(lib, 'index.json'), 'utf8')).sounds;
function levelOf(dir, name) {                                  // the level Robin's studio set: the sound's own .json, or the set's
  const base = name.replace(/^(ui|fight)-/, '').replace(/-/g, '_');
  for (const c of [name, base]) { const p = path.join(dir, c + '.json'); if (fs.existsSync(p)) { const j = JSON.parse(fs.readFileSync(p, 'utf8')); if (typeof j.gain === 'number') return j.gain; } }
  for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.json'))) { let j; try { j = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')); } catch (e) { continue; } if (j && j.sounds && j.sounds[name] && typeof j.sounds[name].gain === 'number') return j.sounds[name].gain; }
  return null;
}
const out = path.join(here, 'filer'); fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
const sounds = [], faults = [], seen = new Set();
for (const p of pick.ljud) {
  const [g, set, name] = p.ur.split(':'), entry = index.find(s => s.game === GAME[g] && s.set === set && s.name === name);
  if (!/^[a-z][a-z0-9_]*$/.test(p.n) || seen.has(p.n)) { faults.push(p.n + ': a name is small letters, digits and _, and is used once'); continue; }
  seen.add(p.n);
  if (!entry) { faults.push(p.n + ': the library has no ' + p.ur); continue; }
  const src = sourceOf(g, set, name); if (!src) { faults.push(p.n + ': no source and licence written down for ' + p.ur + ' (add it to SOURCE)'); continue; }
  const files = entry.files.map(f => path.join(mall, f)).sort().slice(0, p.max || 3), dir = path.dirname(files[0]).replace(/[\\/]game$/, '');
  const vol = p.vol != null ? p.vol : levelOf(dir, name); if (vol == null) { faults.push(p.n + ': the library gives no level for ' + p.ur + ' (give "vol" in urval.json)'); continue; }
  const takes = []; let longest = 0, peak = -99;
  files.forEach((f, i) => {
    const to = p.n + '_' + (i + 1) + '.mp3';
    const r = run(ffmpeg, ['-v', 'error', '-y', '-i', f, '-map_metadata', '-1', '-ac', '1', '-codec:a', 'libmp3lame', '-q:a', '2', '-id3v2_version', '0', path.join(out, to)]);
    if (!r.ok) { faults.push(p.n + ': ffmpeg could not make ' + to + ': ' + r.out.trim().split('\n').pop()); return; }
    const d = +run(ffprobe, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).out.trim();
    const m = /max_volume: (-?[\d.]+) dB/.exec(run(ffmpeg, ['-hide_banner', '-i', path.join(out, to), '-af', 'volumedetect', '-f', 'null', '-']).out);
    longest = Math.max(longest, d || 0); if (m) peak = Math.max(peak, +m[1]); takes.push(to);
  });
  if (!takes.length) continue;
  sounds.push({ namn: p.n, grupp: pick.grupper[p.g], ar: p.ar, vol: +(vol / BASE).toFixed(3), langd: +longest.toFixed(2), topp: +(peak + 20 * Math.log10(vol)).toFixed(1), filer: takes, ur: GAME[g] + ', ' + set + '/' + name, kalla: src });
}
if (faults.length) { console.log(faults.map(f => '!! ' + f).join('\n')); process.exit(1); }

const today = new Date().toISOString().slice(0, 10);
fs.writeFileSync(path.join(here, 'ljud.json'), JSON.stringify({ om: 'Ljudlådan: färdiga ljud att lägga i ett bygge med node verktyg/ljud.mjs. Skriven av ljudlada/fyll-pa.mjs: ändra inte för hand. vol är nivån Robin satte efter örat i sitt eget spel, räknad om till lådans grundnivå (0,6) så att ljudet blir lika starkt här som där. langd är sekunder. topp är hur starkt ljudet som mest blir då (dB under fullt).', gjord: today, grupper: pick.grupper, ljud: sounds }, null, 1) + '\n');

const bySource = {}; for (const s of sounds) (bySource[s.kalla] = bySource[s.kalla] || []).push(s.namn);
fs.writeFileSync(path.join(here, 'KALLOR.md'), '# Ljudlådans källor\n\nVarje ljud här kommer ur Robins egna spel (Survival-spelet och Zite). Hans ljudateljéer har gjort dem, av egna ljud ur Sonic Pi\noch av inspelningar som är CC0 (fria för alla, också i något som säljs) eller uttryckligen fria att använda. Ingen behöver\nnämnas, men de som spelade in bad om det, så här står de. Robins egna anteckningar finns i hans spelguide:\n`library\\sounds\\survival\\free\\CREDITS.md` och varje ljudmapps `NOTES.md`.\n\nNär ett bygge läggs på en öppen adress: ta med den här listan för de ljud bygget använder (`node verktyg/ljud.mjs <bygge>` säger vilka).\n\n| Ljud | Källa och licens |\n| --- | --- |\n' +
  Object.keys(bySource).map(k => '| ' + bySource[k].map(n => '`' + n + '`').join(', ') + ' | ' + k + ' |').join('\n') + '\n\nGjord ' + today + ' av `ljudlada/fyll-pa.mjs`, ur `urval.json`.\n');

const data = sounds.map(s => ({ n: s.namn, g: s.grupp, a: s.ar, v: s.vol, l: s.langd, f: s.filer }));
fs.writeFileSync(path.join(here, 'index.html'), `<!doctype html>
<html lang="sv">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Ljudlådan</title>
<!-- The sound box, to listen to. Written by ljudlada/fyll-pa.mjs: do not edit by hand. It opens straight from the file and on the
     test page (/ljudlada/). ?visa=mynt,klocka,val shows only those, numbered and without their names: three to choose between. -->
<style>
  body { margin: 0; background: #f6f1e7; color: #22201c; font-family: system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif; padding: 24px 16px 60px; }
  main { max-width: 620px; margin: 0 auto; }
  h1 { font-size: 30px; margin: 0 0 4px; } h2 { font-size: 15px; letter-spacing: .06em; text-transform: uppercase; color: #6b655a; margin: 26px 0 8px; }
  p { color: #6b655a; margin: 0 0 16px; }
  input { width: 100%; box-sizing: border-box; font: inherit; font-size: 17px; padding: 12px 14px; border: 1px solid #ddd4c2; border-radius: 12px; background: #fffdf8; }
  .s { display: flex; align-items: center; gap: 14px; background: #fffdf8; border: 1px solid #ddd4c2; border-radius: 14px; padding: 10px 14px; margin: 0 0 8px; }
  .s button { flex: none; width: 60px; height: 60px; border-radius: 50%; border: 0; background: #1f5f5b; color: #fff; font-size: 22px; cursor: pointer; }
  .s button.on { background: #e0862a; }
  .s b { display: block; font-size: 18px; } .s span { color: #6b655a; font-size: 15px; } .s i { font-style: normal; color: #9a9384; font-size: 13px; white-space: nowrap; margin-left: auto; }
  .s .nr { font-size: 30px; font-weight: 800; color: #1f5f5b; width: 26px; text-align: center; }
</style>
</head>
<body>
<main>
<h1 id="rubrik">Ljudlådan</h1>
<p id="rad">Tryck på en knapp för att lyssna. Tryck igen för nästa tagning av samma ljud.</p>
<input id="sok" type="search" placeholder="Sök, till exempel mynt eller steg" autocomplete="off">
<div id="lista"></div>
</main>
<script>
var LJUD = ${JSON.stringify(data)};
(function () {
  var lista = document.getElementById('lista'), sok = document.getElementById('sok'), playing = null, turn = {};
  var m = /[?&]visa=([^&]+)/.exec(location.search), only = m ? decodeURIComponent(m[1]).split(',') : null;
  if (only) { document.getElementById('rubrik').textContent = 'Lyssna och välj'; document.getElementById('rad').textContent = 'Tryck på varje knapp och säg vilken siffra som låter bäst.'; sok.style.display = 'none'; }
  function play(s, btn) {
    if (playing) { playing.a.pause(); playing.b.classList.remove('on'); }
    var i = turn[s.n] = ((turn[s.n] == null ? -1 : turn[s.n]) + 1) % s.f.length, a = new Audio('filer/' + s.f[i]);
    a.volume = Math.min(1, s.v * 0.6);   /* as loud as in a game: the level times the base's own */ btn.classList.add('on'); playing = { a: a, b: btn };
    a.onended = function () { btn.classList.remove('on'); }; a.play().catch(function () { btn.classList.remove('on'); });
  }
  function show() {
    var q = sok.value.trim().toLowerCase(), group = '', nr = 0; lista.textContent = '';
    var list = only ? only.map(function (n) { return LJUD.filter(function (s) { return s.n === n; })[0]; }).filter(Boolean) : LJUD;
    list.forEach(function (s) {
      if (q && (s.n + ' ' + s.a + ' ' + s.g).toLowerCase().indexOf(q) < 0) return;
      if (!only && s.g !== group) { group = s.g; var h = document.createElement('h2'); h.textContent = group; lista.appendChild(h); }
      var row = document.createElement('div'), btn = document.createElement('button'), txt = document.createElement('div'), len = document.createElement('i');
      row.className = 's'; btn.textContent = '\\u25B6'; btn.onclick = function () { play(s, btn); };
      if (only) { var no = document.createElement('div'); no.className = 'nr'; no.textContent = ++nr; row.appendChild(no); }
      btn.setAttribute('aria-label', 'Spela ' + (only ? nr : s.n));
      txt.innerHTML = '<b></b><span></span>'; txt.firstChild.textContent = s.n; txt.lastChild.textContent = s.a;
      if (only) txt.removeChild(txt.firstChild);   /* three to choose between are a number and what it is: he says the number, the name is the box's own */
      len.textContent = s.l.toFixed(1).replace('.', ',') + ' s' + (s.f.length > 1 ? ' \\u00B7 ' + s.f.length + ' tagningar' : '');
      row.appendChild(btn); row.appendChild(txt); row.appendChild(len); lista.appendChild(row);
    });
  }
  sok.oninput = show; show();
})();
</script>
</body>
</html>
`);
const bytes = fs.readdirSync(out).reduce((n, f) => n + fs.statSync(path.join(out, f)).size, 0);
console.log(sounds.length + ' sounds, ' + fs.readdirSync(out).length + ' files, ' + (bytes / 1024).toFixed(0) + ' kB in ljudlada/filer');
console.log('loudest as played (dB under full): ' + sounds.slice().sort((a, b) => b.topp - a.topp).slice(0, 5).map(s => s.namn + ' ' + s.topp).join(', '));
console.log('quietest as played: ' + sounds.slice().sort((a, b) => a.topp - b.topp).slice(0, 5).map(s => s.namn + ' ' + s.topp).join(', '));
