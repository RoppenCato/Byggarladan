// Makes one page that shows every shell, so they can be tried side by side and one can be picked: a first page with a button
// for each shell, and each shell made into a build beside it (only what the page needs: index.html, grund/, src/, musik/).
//   node verktyg/visa-skalen.mjs            makes _prov/skalen/ ; open http://localhost:8791/_prov/skalen/ (the test page)
//   node verktyg/visa-skalen.mjs <folder>   makes it there instead
// The folder holds nothing but the page's own files, so it can also be put out as it is (a private page for the phone).
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { make, ownTools } from './nytt-bygge.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dest = path.resolve(process.argv[2] || path.join(root, '_prov', 'skalen'));
const SHOW = {                                   // what each shell is called on the first page, and its one line; the order shown
  tryck: ['Tryck och fånga', 'Saker faller. Tryck på de rätta i tid.'],
  uppifran: ['Gå runt', 'En figur sedd uppifrån. Plocka allt, akta dig för de röda.'],
  sidan: ['Hoppa', 'Spring och hoppa mellan plattor, sett från sidan.'],
  bil: ['Köra bil', 'En bil sedd uppifrån. Tre varv på tid.'],
  rutnat: ['Hitta paren', 'Ett bräde med kort. Ett drag i taget.'],
  hemsida: ['Min musik', 'En hemsida med låtar och en spelare.'],
  verktyg: ['Min lista', 'Ett verktyg: en lista som sparar det du skriver.']
};
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const all = fs.readdirSync(path.join(root, 'skal')).filter(d => fs.existsSync(path.join(root, 'skal', d, 'index.html')));
const shells = all.filter(d => !ownTools(path.join(root, 'skal', d))), left = all.filter(d => !shells.includes(d));   // a shell with its own tools is not plain files: it is shown by its own test page
shells.sort((a, b) => (Object.keys(SHOW).indexOf(a) + 100) % 100 - (Object.keys(SHOW).indexOf(b) + 100) % 100 || a.localeCompare(b));

fs.rmSync(dest, { recursive: true, force: true }); fs.mkdirSync(dest, { recursive: true });
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'skalen-'));
const cards = [];
for (const shell of shells) {
  const [name, line] = SHOW[shell] || [shell, ''];
  const built = make(shell, name, tmp);
  fs.mkdirSync(path.join(dest, shell));
  for (const part of ['index.html', 'grund', 'src', 'musik']) {
    const from = path.join(built.dest, part); if (!fs.existsSync(from)) continue;
    if (part === 'musik' && !fs.readdirSync(from).some(f => !f.endsWith('.md'))) continue;   // no songs: no folder
    fs.cpSync(from, path.join(dest, shell, part), { recursive: true, filter: f => !f.endsWith('.md') });
  }
  const used = fs.readFileSync(path.join(dest, shell, 'index.html'), 'utf8');   // only the base files this page loads go along
  for (const f of fs.readdirSync(path.join(dest, shell, 'grund'))) if (!used.includes('grund/' + f)) fs.rmSync(path.join(dest, shell, 'grund', f));
  cards.push('<button class="b" type="button" data-skal="' + esc(shell) + '" data-namn="' + esc(name) + '"><span><strong>' + esc(name) + '</strong><em>' + esc(line) + '</em></span><i>Prova</i></button>');
}
fs.rmSync(tmp, { recursive: true, force: true });

fs.writeFileSync(path.join(dest, 'index.html'), `<!doctype html>
<html lang="sv">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Skalen</title>
<style>
  * { box-sizing: border-box; }
  html, body { margin: 0; height: 100%; }
  body { background: #f6f1e7; color: #22201c; font-family: system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif; font-size: 17px; line-height: 1.4; }
  #lista { max-width: 620px; margin: 0 auto; padding: 32px 18px 40px; }
  h1 { font-size: 2.2rem; line-height: 1.05; letter-spacing: -0.02em; margin: 0 0 6px; }
  p { color: #6b655a; margin: 0 0 22px; }
  .b { display: flex; width: 100%; align-items: center; justify-content: space-between; gap: 14px; text-align: left; background: #fffdf8; border: 1px solid #ddd4c2; border-radius: 16px; padding: 16px 16px 16px 18px; margin: 0 0 10px; min-height: 76px; font: inherit; color: inherit; cursor: pointer; }
  .b strong { display: block; font-size: 1.15rem; }
  .b em { display: block; font-style: normal; color: #6b655a; font-size: 0.94rem; }
  .b i { flex: none; font-style: normal; font-weight: 700; color: #fff; background: #1f5f5b; border-radius: 999px; padding: 9px 18px; }
  #visa { position: fixed; inset: 0; display: flex; flex-direction: column; background: #111; }
  #visa[hidden] { display: none; }
  #rad { flex: none; height: 48px; display: flex; align-items: center; gap: 10px; padding: 0 8px; background: #22201c; color: #fff; }
  #rad button { height: 40px; padding: 0 16px; border-radius: 20px; border: 1px solid rgba(255,255,255,0.35); background: transparent; color: #fff; font: inherit; font-weight: 700; cursor: pointer; }
  #rad span { font-weight: 700; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  iframe { flex: 1; width: 100%; border: 0; display: block; background: #111; }
</style>
</head>
<body>
<div id="lista">
  <h1>Skalen</h1>
  <p>Varje skal är ett litet färdigt bygge. Tryck på ett för att prova det.</p>
  ${cards.join('\n  ')}
</div>
<div id="visa" hidden>
  <div id="rad"><button type="button" id="tillbaka">← Skalen</button><span id="namn"></span></div>
  <iframe id="ram" title="Skalet" allow="autoplay; fullscreen"></iframe>
</div>
<script>
  (function () {
    var visa = document.getElementById('visa'), ram = document.getElementById('ram'), namn = document.getElementById('namn'), lista = document.getElementById('lista');
    function open(skal, text) { namn.textContent = text; ram.src = skal + '/index.html'; visa.hidden = false; lista.hidden = true; try { ram.focus(); } catch (e) {} }
    function close() { visa.hidden = true; lista.hidden = false; ram.src = 'about:blank'; }
    lista.addEventListener('click', function (e) { var b = e.target.closest ? e.target.closest('button.b') : null; if (b) open(b.getAttribute('data-skal'), b.getAttribute('data-namn')); });
    document.getElementById('tillbaka').addEventListener('click', close);
  })();
</script>
</body>
</html>
`);
const rel = path.relative(root, dest).replaceAll('\\', '/'), inside = !rel.startsWith('..') && !path.isAbsolute(rel);
console.log('made ' + (inside ? rel : dest) + ' with ' + shells.length + ' shells: ' + shells.join(', '));
if (left.length) console.log('left out, they bring their own tools: ' + left.join(', '));
console.log(inside ? 'open http://localhost:8791/' + rel + '/   (the test page must be running)' : 'open ' + path.join(dest, 'index.html'));
