// Makes a new build from a shell: a folder under byggen/ that holds everything it needs (the base, the shell's game, the checks,
// the papers) and runs on its own.
//   node verktyg/nytt-bygge.mjs <skal> "<the build's name>"        e.g.  node verktyg/nytt-bygge.mjs tryck "Fånga muttrarna"
//   node verktyg/nytt-bygge.mjs --lista                             the shells there are
//   ... --till <folder>                                             make it somewhere else than byggen/ (the checks use this)
// A shell with its own package.json brings its own tools (the 3D driving shell): it is copied as it is, without the base
// and the base's checks, and its build is installed, run and tested with npm (docs/plattform.md says how). Its package
// gets the build's name, and a build under byggen/ gets a line of its own in .claude/launch.json (its own test page, on
// a port of its own from 8801 up), so the app can show it beside the chat.
// The name is the player's (Swedish, any letters). The folder's name is made from it: small letters, no å ä ö, no spaces.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const shellsDir = path.join(root, 'skal');
const shells = () => fs.readdirSync(shellsDir).filter(d => fs.existsSync(path.join(shellsDir, d, 'index.html'))).sort();
const TEXT = /\.(js|mjs|cjs|ts|html|md|json|css|txt|svg)$/i;
export const ownTools = dir => fs.existsSync(path.join(dir, 'package.json'));   // true for a shell or a build that brings its own tools
const LEFT = n => n === 'SKAL.md' || n === 'node_modules' || n === 'dist';       // never copied from a shell

export function slug(name) {
  return name.toLowerCase().replace(/[åä]/g, 'a').replace(/ö/g, 'o').replace(/é/g, 'e').normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'bygge';
}
function copyDir(from, to, fill, skip) {
  fs.mkdirSync(to, { recursive: true });
  for (const e of fs.readdirSync(from, { withFileTypes: true })) {
    if (skip && skip(e.name)) continue;
    const a = path.join(from, e.name), b = path.join(to, e.name);
    if (e.isDirectory()) copyDir(a, b, fill, skip);
    else if (TEXT.test(e.name)) fs.writeFileSync(b, fill(fs.readFileSync(a, 'utf8')));
    else fs.copyFileSync(a, b);
  }
}
const launchFile = path.join(root, '.claude', 'launch.json');
const readJson = (file, or) => fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : or;
const writeJson = (file, j) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, JSON.stringify(j, null, 2) + '\n'); };
function freePort(key) {                                                         // the first port from 8801 that no other line of launch.json holds
  const used = new Set((readJson(launchFile, {}).configurations || []).filter(c => c.name !== key).map(c => c.port));
  let p = 8801; while (used.has(p)) p++; return p;
}
function ownSetup(dest, key, port) {                                             // a build with its own tools: its name, and its own test page
  for (const f of ['package.json', 'package-lock.json']) {
    const file = path.join(dest, f), j = readJson(file, null); if (!j) continue;
    j.name = key; if (j.packages && j.packages['']) j.packages[''].name = key;
    writeJson(file, j);
  }
  if (!port) return;
  const j = readJson(launchFile, { version: '0.0.1', configurations: [] }), rel = 'byggen/' + key;
  j.configurations = (j.configurations || []).filter(c => c.name !== key);       // Vite run by Node itself, as the box's own test page is: the same on every computer
  j.configurations.push({ name: key, runtimeExecutable: 'node', runtimeArgs: [rel + '/node_modules/vite/bin/vite.js', rel, '--port', String(port), '--strictPort'], port });
  writeJson(launchFile, j);
}
export function make(shell, name, destRoot) {
  if (!shells().includes(shell)) throw new Error('no shell named "' + shell + '". There is: ' + shells().join(', '));
  const key = slug(name), dest = path.join(destRoot || path.join(root, 'byggen'), key);
  if (fs.existsSync(dest)) throw new Error('there is already a build in ' + dest);
  const today = new Date().toISOString().slice(0, 10);
  const from = path.join(shellsDir, shell), own = ownTools(from), port = own && !destRoot ? freePort(key) : null;
  const runs = !own ? '`http://localhost:8791/byggen/' + key + '/` (the test page)'                       // where the build is looked at, for docs/laget.md
    : (port ? 'its own test page, the entry `' + key + '` in `.claude\\launch.json` (`http://localhost:' + port + '/`)' : '`npm run dev` in its folder (`http://localhost:5173/`)') +
      ', after `npm install` in its folder once; the built copy (`npm run build`) also at `http://localhost:8791/byggen/' + key + '/dist/`';
  const fill = t => t.replaceAll('{{BYGGE}}', name).replaceAll('{{GAME}}', name).replaceAll('{{NYCKEL}}', key).replaceAll('{{DATUM}}', today).replaceAll('{{SKAL}}', shell).replaceAll('{{PROVSIDA}}', runs);   // {{GAME}} is the name in Robin's starters
  copyDir(path.join(root, 'mallar', 'bygge'), dest, fill);                                   // the papers: beslut.md, docs/
  if (!own) {
    copyDir(path.join(root, 'grund', 'src'), path.join(dest, 'grund'), fill);                // the base every build shares
    copyDir(path.join(root, 'grund', 'tools'), path.join(dest, 'tools'), fill);              // the two checks
    copyDir(path.join(root, 'grund', 'tests'), path.join(dest, 'tests'), fill);              // the test runner
  }
  copyDir(from, dest, fill, LEFT);                                                           // the shell's own game and tests
  const about = path.join(from, 'SKAL.md');
  if (fs.existsSync(about)) { fs.mkdirSync(path.join(dest, 'docs'), { recursive: true }); fs.writeFileSync(path.join(dest, 'docs', 'skal.md'), fill(fs.readFileSync(about, 'utf8'))); }
  if (!own) {
    fs.mkdirSync(path.join(dest, 'musik'), { recursive: true });
    if (!fs.existsSync(path.join(dest, 'musik', 'README.md'))) fs.writeFileSync(path.join(dest, 'musik', 'README.md'), 'Här läggs låtarna (MP3 från Suno). Vilken som spelas står i `src/rules.js`, under `music`.\n');
  } else ownSetup(dest, key, port);
  return { dest, key, own, port };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (args[0] === '--lista' || !args.length) { console.log('shells: ' + shells().join(', ')); console.log('usage: node verktyg/nytt-bygge.mjs <skal> "<name>"'); process.exit(args.length ? 0 : 1); }
  const till = args.indexOf('--till'), destRoot = till >= 0 ? path.resolve(args[till + 1]) : null;
  const rest = args.filter((a, i) => till < 0 || (i !== till && i !== till + 1));
  if (rest.length < 2) { console.log('give a shell and a name: node verktyg/nytt-bygge.mjs tryck "Fånga muttrarna"'); process.exit(1); }
  try {
    const r = make(rest[0], rest.slice(1).join(' '), destRoot);
    const rel = path.relative(root, r.dest).replaceAll('\\', '/'), inside = !rel.startsWith('..') && !path.isAbsolute(rel);
    console.log('made ' + (inside ? rel : r.dest) + ' from the shell ' + rest[0]);
    if (r.own) console.log('it brings its own tools: run "npm install" in that folder once (needs the internet); then ' + (r.port ? 'its test page is the entry "' + r.key + '" in .claude/launch.json: http://localhost:' + r.port + '/' : '"npm run dev" there shows it') + ' (docs/plattform.md)');
    else if (!destRoot) console.log('try it: http://localhost:8791/byggen/' + r.key + '/   (the test page must be running: the entry "provsidan" in .claude/launch.json)');
    console.log('check it: node verktyg/kontroll.mjs ' + (destRoot ? '--mapp "' + r.dest + '"' : r.key));
  } catch (e) { console.log(e.message); process.exit(1); }
}
