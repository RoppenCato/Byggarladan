// Draws the screens without a browser. The other tests never draw, so a slip in view.js (the file a re-dress changes most) that
// parses fine and throws only when a screen is drawn would show first in the browser. Here the page's own scripts are loaded in
// the order index.html loads them, into a stand-in for the window with a canvas that counts what is painted on it. The game is
// started and stepped with ?drive=1, at the size of a phone held upright and of a wide window: the start screen, the game, the
// pause, and the result when it can be reached without playing well. A page without a canvas loop has nothing to draw here.
const fs = require('fs'), path = require('path'), vm = require('vm');
const dir = path.join(__dirname, '..');
function say(label, value, ok, why) { console.log((ok ? '   ' : '!! ') + label + ': ' + value + (ok ? '' : '   <- ' + why)); }

console.log('-- drawing the screens');
const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
const scripts = Array.from(html.matchAll(/<script[^>]*\ssrc="([^"]+)"/g)).map(m => m[1]);
if (scripts.indexOf('grund/loop.js') < 0) { console.log('   this page has no canvas of its own (it does not load grund/loop.js): nothing to draw here'); process.exit(0); }

const PAINTS = { fillRect: 1, strokeRect: 1, fill: 1, stroke: 1, fillText: 1, strokeText: 1, drawImage: 1 };
function world(W, H) {                                    // a window, a document and a canvas that take anything and paint nothing
  const count = { n: 0 }, heard = {}, mem = {};
  let clock = 0;
  const soft = base => new Proxy(base, { get(t, k) { return k in t ? t[k] : (typeof k === 'symbol' ? undefined : function () {}); }, set(t, k, v) { t[k] = v; return true; } });
  const listen = (type, fn) => { (heard[type] = heard[type] || []).push(fn); };
  const grad = { addColorStop() {} };
  const ctx = new Proxy({ globalAlpha: 1, fillStyle: '#000', strokeStyle: '#000', lineWidth: 1, font: '10px sans-serif', textAlign: 'start', textBaseline: 'alphabetic', lineCap: 'butt', lineJoin: 'miter', miterLimit: 10, shadowBlur: 0, shadowColor: 'rgba(0,0,0,0)', shadowOffsetX: 0, shadowOffsetY: 0, globalCompositeOperation: 'source-over', lineDashOffset: 0, filter: 'none', imageSmoothingEnabled: true }, {
    get(t, k) {
      if (k in t) return t[k];
      if (typeof k === 'symbol') return undefined;
      if (k === 'measureText') return s => ({ width: String(s).length * 8 });
      if (/^create(Linear|Radial|Conic)Gradient$/.test(k) || k === 'createPattern') return () => grad;
      if (k === 'getLineDash') return () => [];
      if (k === 'getTransform') return () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 });
      if (k === 'isPointInPath' || k === 'isPointInStroke') return () => false;
      return function () { if (PAINTS[k]) count.n++; };
    },
    set(t, k, v) { t[k] = v; return true; }
  });
  const element = () => soft({ style: {}, width: W, height: H, classList: soft({ contains() { return false; } }), getContext: () => ctx, getBoundingClientRect: () => ({ left: 0, top: 0, right: W, bottom: H, width: W, height: H }), addEventListener() {}, removeEventListener() {} });
  const canvas = element(); ctx.canvas = canvas;
  const document = soft({ hidden: false, visibilityState: 'visible', title: '', body: element(), documentElement: element(), getElementById: () => canvas, querySelector: () => canvas, querySelectorAll: () => [], createElement: element, addEventListener: listen, removeEventListener() {} });
  const storage = { getItem: k => (k in mem ? mem[k] : null), setItem(k, v) { mem[k] = String(v); }, removeItem(k) { delete mem[k]; } };
  const win = { innerWidth: W, innerHeight: H, devicePixelRatio: 1, document: document, localStorage: storage, console: console,
    location: { search: '?mute=1&drive=1&seed=7', href: 'file:///index.html?mute=1&drive=1&seed=7', protocol: 'file:' },
    performance: { now: () => (clock += 0.01) }, navigator: { userAgent: 'node', maxTouchPoints: 0 },
    requestAnimationFrame() { return 0; }, cancelAnimationFrame() {}, setTimeout() { return 0; }, clearTimeout() {}, setInterval() { return 0; }, clearInterval() {},
    addEventListener: listen, removeEventListener() {}, matchMedia: () => ({ matches: false, addEventListener() {}, addListener() {} }) };
  win.window = win; win.self = win;
  return { win: win, document: document, count: count, fire(type) { (heard[type] || []).forEach(fn => fn({ type: type, preventDefault() {} })); } };
}

for (const [name, W, H] of [['a phone held upright', 412, 915], ['a wide window', 1280, 720]]) {
  const w = world(W, H), g = w.win;
  try {
    vm.createContext(g);
    for (const s of scripts) vm.runInContext(fs.readFileSync(path.join(dir, s), 'utf8'), g, { filename: s });
  } catch (e) { say(name + ': the page starts', e.message + ' [' + String(e.stack).split('\n').slice(1, 3).map(l => l.trim()).join(' < ') + ']', false, 'a script threw while the page was loading'); continue; }
  if (!g.App || !g.Loop || !g.Loop.manual()) { say(name + ': the page starts', 'App ' + !!g.App + ', Loop ' + !!g.Loop, false, 'the page must make App and start Loop'); continue; }
  const shown = [];
  const look = (what, frames) => {                         // step some frames, and say what the screen is and how much was painted
    const before = w.count.n; g.Loop.step(frames); const made = (w.count.n - before) / frames, scr = g.App.screen();
    shown.push(scr); say(name + ': ' + what, 'the screen is "' + scr + '", ' + made.toFixed(0) + ' things painted a frame', made > 0, 'nothing was painted'); return scr;
  };
  try {
    look('before anything is pressed', 3);
    g.App.begin(); const playing = look('after the start', 40);
    w.document.hidden = true; w.fire('visibilitychange'); w.document.hidden = false; w.fire('visibilitychange');
    const paused = look('after the page was hidden for a moment', 3);
    if (playing === paused) say(name + ': a hidden page pauses', 'still "' + paused + '"', false, 'a game left behind must wait');
    g.App.begin(); const st = g.App.state();               // the result: one life left, the right key held, and time
    if (st && typeof st.lives === 'number') st.lives = 1;
    if (g.Input && g.Input.press) g.Input.press('right', true);
    let over = false; for (let i = 0; i < 180 && !over; i++) { g.Loop.step(20); over = g.App.screen() !== playing; }
    if (g.Input && g.Input.press) g.Input.press('right', false);
    if (over) look('after losing', 10); else console.log('   ' + name + ': the result was not reached by holding one key for a minute: look at that screen in the browser');
  } catch (e) { say(name + ': stepping the game', e.message + ' [' + String(e.stack).split('\n').slice(1, 3).map(l => l.trim()).join(' < ') + ']', false, 'a frame threw'); }
  const errs = g.Log ? g.Log.count() : 0;
  say(name + ': errors in the log', errs + (errs ? ' | ' + g.Log.lines().slice(0, 3).join(' | ') : ''), errs === 0, 'a frame\'s update or draw threw: the line says where');
}
process.exit(0);
