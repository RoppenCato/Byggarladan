// The checks, run by themselves: every script parses and is loaded, no name is defined twice, and the build's own tests pass.
//   node verktyg/kontroll.mjs <bygge>     one build under byggen/ (its folder name)
//   node verktyg/kontroll.mjs             every build under byggen/
//   node verktyg/kontroll.mjs --skal      every shell: each is made into a fresh build under _prov/ and checked there
// Exit 1 when anything is wrong. The last line says it in one sentence.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { make } from './nytt-bygge.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
function run(dir, file) {
  const r = spawnSync(process.execPath, [path.join(dir, file)], { encoding: 'utf8', cwd: dir });
  return { ok: r.status === 0, out: ((r.stdout || '') + (r.stderr || '')).trim() };
}
function check(dir, label) {
  console.log('\n==== ' + label);
  let ok = true;
  for (const [what, file] of [['parse', 'tools/parsecheck.js'], ['names', 'tools/dupcheck.js'], ['tests', 'tests/run.js']]) {
    if (!fs.existsSync(path.join(dir, file))) { console.log('!! ' + what + ': ' + file + ' is missing'); ok = false; continue; }
    const r = run(dir, file); if (!r.ok) ok = false;
    console.log(what === 'tests' || !r.ok ? r.out : '   ' + what + ': ' + r.out.split('\n').pop());
  }
  const left = [];                                                               // a build must not carry an unfilled {{PLACEHOLDER}}
  (function walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (/\.(js|html|md)$/.test(e.name) && /\{\{[A-ZÅÄÖ]+\}\}/.test(fs.readFileSync(p, 'utf8'))) left.push(path.relative(dir, p)); } })(dir);
  if (left.length) { ok = false; console.log('!! a {{NAME}} was never filled in: ' + left.join(', ')); }
  return ok;
}
let bad = 0, n = 0;
if (args[0] === '--skal') {
  const tmp = path.join(root, '_prov'); fs.rmSync(tmp, { recursive: true, force: true }); fs.mkdirSync(tmp, { recursive: true });
  for (const shell of fs.readdirSync(path.join(root, 'skal')).filter(d => fs.existsSync(path.join(root, 'skal', d, 'index.html'))).sort()) {
    const r = make(shell, 'Prov ' + shell, tmp); n++; if (!check(r.dest, 'the shell ' + shell)) bad++;
  }
} else {
  const base = path.join(root, 'byggen');
  const names = args.length ? args : (fs.existsSync(base) ? fs.readdirSync(base).filter(d => fs.existsSync(path.join(base, d, 'index.html'))) : []);
  for (const name of names) { const dir = path.join(base, name); if (!fs.existsSync(dir)) { console.log('!! there is no build ' + name); bad++; n++; continue; } n++; if (!check(dir, 'the build ' + name)) bad++; }
  if (!names.length) console.log('there are no builds under byggen/ yet (the shells: node verktyg/kontroll.mjs --skal)');
}
console.log('\n' + (bad ? bad + ' of ' + n + ' did not pass' : n + ' checked, nothing wrong'));
process.exit(bad ? 1 : 0);
