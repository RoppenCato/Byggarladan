// The game's own loop, run in a browser nobody sees. The preview pane does not run frames while it is hidden, and
// `dev.step` draws one picture at a time: neither shows a judder, a slow frame or a key that does nothing. This
// starts Chrome without a window, opens the game, holds keys for a few seconds of real frames, and prints the frame
// times, the car, and every error; `--shot` saves a picture of what it drew.
//
//   npm run dev                                  in one terminal (the game on its port)
//   npm run headless                             in another: http://localhost:5173/?mute=1, W held for 5 seconds
//   npm run headless -- --url "http://localhost:5173/?mute=1&town=gridby" --keys KeyW,KeyD --seconds 8
//   npm run headless -- --tap ShiftLeft --shot shot.png --size 412x915
//
// --keys   held the whole time (their `code`: KeyW, KeyA, KeyS, KeyD, Space, ArrowUp …); none: --keys ""
// --tap    pressed once a second after the start (a gear up: ShiftLeft)
// --chrome the browser's path, when it is not where it usually is (or set CHROME)
//
// It needs Chrome or Edge on the computer and Node 22 or later. Nothing is installed and nothing is downloaded.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const args = process.argv.slice(2);
const opt = (name, def) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] !== undefined ? args[i + 1] : def;
};
const url = opt('url', 'http://localhost:5173/?mute=1');
const keys = opt('keys', 'KeyW').split(',').filter(Boolean);
const tap = opt('tap', '');
const seconds = Number(opt('seconds', 5));
const shot = opt('shot', '');
const [width, height] = opt('size', '412x915').split('x').map(Number);
const port = Number(opt('port', 9333));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const CANDIDATES = [
  opt('chrome', process.env.CHROME || ''),
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
];
const chrome = CANDIDATES.find((p) => p && existsSync(p));
if (!chrome) {
  console.error('No Chrome or Edge found. Give its path: npm run headless -- --chrome "<path>"');
  process.exit(1);
}

const profile = mkdtempSync(join(tmpdir(), 'headless-'));
const browser = spawn(chrome, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, `--window-size=${width},${height}`, '--no-first-run', '--mute-audio', 'about:blank'], { stdio: 'ignore' });
const done = (code) => {
  browser.kill();
  // (The browser lets go of its folder a moment after it is told to close.)
  setTimeout(() => {
    try {
      rmSync(profile, { recursive: true, force: true });
    } catch {
      // left in the temp folder
    }
    process.exit(code);
  }, 400);
};

let target = null;
for (let i = 0; i < 60 && !target; i++) {
  try {
    const list = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
    target = list.find((t) => t.type === 'page');
  } catch {
    await sleep(250);
  }
}
if (!target) {
  console.error('The browser did not answer on its port.');
  done(1);
}
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r));
let id = 0;
const pending = new Map();
const errors = [];
ws.addEventListener('message', (m) => {
  const d = JSON.parse(m.data);
  if (d.id && pending.has(d.id)) {
    pending.get(d.id)(d);
    pending.delete(d.id);
  }
  if (d.method === 'Runtime.exceptionThrown') errors.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text);
  if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') errors.push(d.params.args.map((a) => a.value || a.description).join(' '));
});
const send = (method, params = {}) =>
  new Promise((r) => {
    const n = ++id;
    pending.set(n, r);
    ws.send(JSON.stringify({ id: n, method, params }));
  });
const evaluate = async (expr) => {
  const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
  if (r.result.exceptionDetails) return `ERR ${r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text}`;
  return r.result.result.value;
};
const key = (type, code) => evaluate(`window.dispatchEvent(new KeyboardEvent('${type}', { code: '${code}', bubbles: true })); 1`);

await send('Runtime.enable');
await send('Page.enable');
await send('Page.navigate', { url });
// Wait for the town: the game's `dev.town()` answers when it is built. (A link without `town=` stops at the start
// screen: its big button is tapped, as a player would.)
let town = null;
for (let i = 0; i < 80 && !town; i++) {
  await sleep(250);
  town = await evaluate(`typeof dev !== 'undefined' && dev.town() ? dev.town().id : null`);
  if (!town && i === 8) await evaluate(`(() => { const m = document.getElementById('menu'); const b = document.getElementById('continueBtn'); if (m && !m.hidden && b) b.click(); return 1; })()`);
}
if (!town || String(town).startsWith('ERR')) {
  console.error(`No town after 20 seconds at ${url}. Is the game running (npm run dev)? ${town || ''}`);
  console.error(JSON.stringify(errors.slice(0, 5)));
  done(1);
}
// Any sheet over the game is closed the way a player would: its own button.
await evaluate(`(() => { for (const b of document.querySelectorAll('.sheet:not([hidden]) .go')) b.click(); return 1; })()`);
await sleep(300);
const before = await evaluate(`JSON.stringify(dev.car())`);
for (const k of keys) await key('keydown', k);
if (tap) {
  await sleep(1000);
  await key('keydown', tap);
  await key('keyup', tap);
}
await sleep(Math.max(0, seconds * 1000 - (tap ? 1000 : 0)));
const frames = await evaluate(`JSON.stringify(dev.frames())`);
const after = await evaluate(`JSON.stringify(dev.car())`);
const gpu = await evaluate(`(dev.report().match(/Grafikkort: (.*)/) || [])[1] || ''`);
if (shot) {
  const r = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(shot, Buffer.from(r.result.data, 'base64'));
}
for (const k of keys) await key('keyup', k);
const a = JSON.parse(before);
const b = JSON.parse(after);
console.log(`town ${town}, ${width}x${height}, ${seconds} s with ${keys.join(' + ') || 'no key'}${tap ? `, ${tap} tapped` : ''}`);
console.log(`frames ${frames}${gpu ? ` on ${gpu}` : ''}`);
console.log(`the car went ${Math.hypot(b.x - a.x, b.z - a.z).toFixed(1)} m and is at ${(b.speed * 3.6).toFixed(0)} km/h`);
console.log(`errors ${errors.length}${errors.length ? `: ${JSON.stringify(errors.slice(0, 5))}` : ''}`);
if (shot) console.log(`picture ${shot}`);
ws.close();
done(errors.length ? 1 : 0);
