// The shared figures (grund/figure.js), the two new shapes in Draw and the sums for movement (grund/ease.js), checked in Node.
// Every figure is drawn in every kind and pose, at many places in its cycle, on a stand-in for the canvas. The stand-in follows
// the moves, turns and cuts that are made, so it can say how many things were painted, where (the box round everything painted,
// in the caller's units), whether a number that is no number reached the canvas, and whether the canvas was left as it was found.
// It prints labelled values; a line that starts with !! is a fault (tests/run.js then fails the run). It cannot say that a figure
// looks right: the box has a page for looking, grund/figurer.html.
const Draw = require('../grund/draw.js'), Ease = require('../grund/ease.js'), Figure = require('../grund/figure.js');
function say(label, value, ok, why) { console.log((ok ? '   ' : '!! ') + label + ': ' + value + (ok ? '' : '   <- ' + why)); }
const near = (a, b, tol) => Math.abs(a - b) <= tol, f1 = n => (Math.round(n * 10) / 10).toFixed(1), TAU = Math.PI * 2;

const PAINTS = { fillRect: 1, strokeRect: 1, fill: 1, stroke: 1, fillText: 1, strokeText: 1, drawImage: 1 };
function canvas() {                                         // a canvas context that paints nothing and remembers what it was asked
  const st = { paints: 0, open: 0, alpha: 0, bad: [], caps: [], log: [], box: null };
  let m = [1, 0, 0, 1, 0, 0], path = null, cut = null; const stack = [];
  const own = { globalAlpha: 1, fillStyle: '#000', strokeStyle: '#000', lineWidth: 1, lineCap: 'butt', lineJoin: 'miter', font: '10px sans-serif', textAlign: 'start', textBaseline: 'alphabetic' };
  const wider = (b, c) => b ? [Math.min(b[0], c[0]), Math.min(b[1], c[1]), Math.max(b[2], c[2]), Math.max(b[3], c[3])] : c.slice();
  const mark = (x, y) => { const px = m[0] * x + m[2] * y + m[4], py = m[1] * x + m[3] * y + m[5]; path = wider(path, [px, py, px, py]); };
  const ring = (x, y, rx, ry, turn) => { const c = Math.cos(turn || 0), s = Math.sin(turn || 0), ex = Math.hypot(rx * c, ry * s), ey = Math.hypot(rx * s, ry * c); mark(x - ex, y - ey); mark(x + ex, y - ey); mark(x - ex, y + ey); mark(x + ex, y + ey); };
  const box = (x, y, w, h) => { mark(x, y); mark(x + w, y); mark(x, y + h); mark(x + w, y + h); };
  const paint = pad => {                                    // what is painted is the path, half a line wider when it is a stroke, and only inside the cut
    st.paints++; if (!path) return;
    const k = Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2])) * pad; let b = [path[0] - k, path[1] - k, path[2] + k, path[3] + k];
    if (cut) b = [Math.max(b[0], cut[0]), Math.max(b[1], cut[1]), Math.min(b[2], cut[2]), Math.min(b[3], cut[3])];
    if (b[0] <= b[2] && b[1] <= b[3]) st.box = wider(st.box, b);
  };
  const does = {
    save() { stack.push([m, cut, Object.assign({}, own)]); st.open++; },
    restore() { const s = stack.pop(); st.open--; if (s) { m = s[0]; cut = s[1]; Object.assign(own, s[2]); } },
    translate(x, y) { m = [m[0], m[1], m[2], m[3], m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]; },
    scale(x, y) { m = [m[0] * x, m[1] * x, m[2] * y, m[3] * y, m[4], m[5]]; },
    rotate(a) { const c = Math.cos(a), s = Math.sin(a); m = [m[0] * c + m[2] * s, m[1] * c + m[3] * s, m[2] * c - m[0] * s, m[3] * c - m[1] * s, m[4], m[5]]; },
    beginPath() { path = null; }, moveTo: mark, lineTo: mark, rect: box, ellipse: ring,
    quadraticCurveTo(a, b, x, y) { mark(a, b); mark(x, y); }, bezierCurveTo(a, b, c, d, x, y) { mark(a, b); mark(c, d); mark(x, y); },
    arcTo(a, b) { mark(a, b); }, arc(x, y, r) { ring(x, y, r, r, 0); },
    clip() { if (path) cut = cut ? [Math.max(cut[0], path[0]), Math.max(cut[1], path[1]), Math.min(cut[2], path[2]), Math.min(cut[3], path[3])] : path.slice(); },
    fill() { paint(0); }, stroke() { st.caps.push(own.lineCap); paint(own.lineWidth / 2); },
    fillRect(x, y, w, h) { const was = path; path = null; box(x, y, w, h); paint(0); path = was; },
    measureText(s) { return { width: String(s).length * 8 }; }
  };
  const ctx = new Proxy(own, {
    get(t, k) {
      if (k in t) return t[k];
      if (typeof k === 'symbol') return undefined;
      return function () {
        const args = Array.from(arguments);
        args.forEach(a => { if (typeof a === 'number' && !isFinite(a)) st.bad.push(k + ' was given ' + a); });
        st.log.push(k + '(' + args.map(a => typeof a === 'number' ? a.toFixed(3) : String(a)).join(',') + ')');
        if (does[k]) return does[k].apply(null, args);
        if (PAINTS[k]) st.paints++;
      };
    },
    set(t, k, v) {
      if (k === 'globalAlpha') st.alpha++;
      if ((k === 'fillStyle' || k === 'strokeStyle') && (typeof v !== 'string' || !v)) st.bad.push(k + ' was set to ' + v);
      if (k === 'lineWidth' && !(v > 0 && isFinite(v))) st.bad.push('lineWidth was set to ' + v);
      t[k] = v; st.log.push(k + '=' + v); return true;
    }
  });
  return { ctx, st, own };
}
function drawn(fn, o, x, y) {                               // one figure drawn on a fresh stand-in: what went wrong (or ''), and the box round it
  const c = canvas(), was = JSON.stringify(c.own); let err = '';
  try { fn(c.ctx, x || 0, y || 0, o); } catch (e) { err = 'it threw "' + e.message + '"'; }
  if (!err) err = !c.st.paints ? 'nothing was painted' : c.st.bad.length ? c.st.bad[0] : c.st.open ? c.st.open + ' save() left open' : c.st.alpha ? 'it set globalAlpha (a fade set by the game would be lost)' : JSON.stringify(c.own) !== was ? 'the canvas was not left as it was found' : '';
  return { err, st: c.st, box: c.st.box || [0, 0, 0, 0], log: c.st.log.join(' ') };
}
const PLACES = [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875, 0.999, 1, 1.25, -0.25];
function sweep(label, fn, bags) {                           // every bag of options (a function of the place in the cycle), at every place
  let n = 0, lo = Infinity, hi = 0; const wrong = [];
  for (const bag of bags) for (const p of PLACES) { const o = bag(p), r = drawn(fn, o, 100, 200); n++; lo = Math.min(lo, r.st.paints); hi = Math.max(hi, r.st.paints); if (r.err) wrong.push(JSON.stringify(o) + ': ' + r.err); }
  say(label, n + ' drawings, ' + lo + ' to ' + hi + ' things painted in each', wrong.length === 0, wrong.length + ' went wrong, the first: ' + wrong[0]);
}
const K = Figure.kinds, P = Figure.poses, each = (list, f) => [].concat(...list.map(f));

console.log('-- the oval and the line in Draw');
{ let c = canvas(); Draw.oval(c.ctx, 50, 40, 20, 10, '#fff', '#000', 2);
  say('an oval 20 across and 10 down', c.st.paints + ' things painted, from ' + f1(c.st.box[0]) + ', ' + f1(c.st.box[1]) + ' to ' + f1(c.st.box[2]) + ', ' + f1(c.st.box[3]), c.st.paints === 2 && near(c.st.box[0], 29, 0.01) && near(c.st.box[3], 51, 0.01) && !c.st.bad.length, 'a fill and a stroke, the radii each way and half the line outside');
  c = canvas(); Draw.oval(c.ctx, 50, 40, 20, 10, '#fff', null, 0, Math.PI / 2);
  say('the same oval turned a quarter', f1(c.st.box[2] - c.st.box[0]) + ' wide and ' + f1(c.st.box[3] - c.st.box[1]) + ' high, ' + c.st.paints + ' thing painted', c.st.paints === 1 && near(c.st.box[2] - c.st.box[0], 20, 0.01) && near(c.st.box[3] - c.st.box[1], 40, 0.01), 'turned a quarter it is 20 wide and 40 high');
  c = canvas(); Draw.oval(c.ctx, 0, 0, -3, 4, '#fff');
  say('an oval with a radius below 0', c.st.log.filter(l => l.indexOf('ellipse') === 0)[0], c.st.log.some(l => l.indexOf('ellipse(0.000,0.000,0.000,4.000') === 0), 'a browser throws on a radius below 0: it must be drawn as 0');
  c = canvas(); c.ctx.lineCap = 'butt'; Draw.line(c.ctx, 10, 10, 60, 10, '#fff', 6);
  say('a line 50 long and 6 wide', c.st.paints + ' thing painted, ' + f1(c.st.box[2] - c.st.box[0]) + ' by ' + f1(c.st.box[3] - c.st.box[1]) + ', drawn with ' + c.st.caps[0] + ' ends, the canvas left with ' + c.own.lineCap, c.st.paints === 1 && near(c.st.box[3] - c.st.box[1], 6, 0.01) && c.st.caps[0] === 'round' && c.own.lineCap === 'butt', 'one stroke with round ends, and the ends the game had set are put back');
  c = canvas(); Draw.line(c.ctx, 0, 0, 5, 5, '#fff', 2, 'butt');
  say('a line asked for with flat ends', c.st.caps[0], c.st.caps[0] === 'butt', 'cap says how the ends are'); }

console.log('-- the sums for movement');
{ const curves = ['in', 'out', 'inOut', 'back', 'bounce'], steps = Array.from({ length: 1001 }, (_, i) => i / 1000);
  const ends = curves.filter(c => Math.abs(Ease[c](0)) > 1e-9 || Math.abs(Ease[c](1) - 1) > 1e-9 || Ease[c](-3) !== Ease[c](0) || Ease[c](7) !== Ease[c](1) || Ease[c](NaN) !== Ease[c](0));
  say('every curve begins at 0 and ends at 1', curves.map(c => c + ' ' + Ease[c](0).toFixed(2) + ' to ' + Ease[c](1).toFixed(2)).join(', '), ends.length === 0, 'wrong ends, or a t outside 0 to 1 is not held at the end: ' + ends.join(', '));
  const out = curves.filter(c => c !== 'back').filter(c => steps.some(t => Ease[c](t) < -1e-9 || Ease[c](t) > 1 + 1e-9));
  say('in, out, inOut and bounce stay between 0 and 1', out.length ? out.join(', ') + ' go outside' : 'all inside', out.length === 0, 'only back may pass 1');
  const most = Math.max(...steps.map(Ease.back)), least = Math.min(...steps.map(Ease.back));
  say('back goes a little past 1', 'at most ' + most.toFixed(3) + ', at least ' + least.toFixed(3), most > 1.05 && most < 1.12 && least >= 0, 'a tenth past, and never below 0');
  const backs = ['in', 'out', 'inOut'].filter(c => steps.some((t, i) => i && Ease[c](t) < Ease[c](steps[i - 1]) - 1e-12));
  say('in, out and inOut never go backwards', backs.length ? backs.join(', ') + ' do' : 'none does', backs.length === 0, 'a move must not turn round on its way');
  say('halfway', 'in ' + Ease.in(0.5) + ', inOut ' + Ease.inOut(0.5) + ', out ' + Ease.out(0.5), Ease.in(0.5) < 0.2 && Ease.inOut(0.5) === 0.5 && Ease.out(0.5) > 0.8, 'in is slow first, out is fast first, inOut is half way at half time');
  say('clamp', [Ease.clamp(5, 0, 3), Ease.clamp(-1, 0, 3), Ease.clamp(2, 0, 3)].join(', '), Ease.clamp(5, 0, 3) === 3 && Ease.clamp(-1, 0, 3) === 0 && Ease.clamp(2, 0, 3) === 2, '3, 0 and 2');
  say('lerp from 10 to 20', [0, 0.25, 1, 1.5].map(t => Ease.lerp(10, 20, t)).join(', '), Ease.lerp(10, 20, 0) === 10 && Ease.lerp(10, 20, 0.25) === 12.5 && Ease.lerp(10, 20, 1) === 20 && Ease.lerp(10, 20, 1.5) === 25, '10, 12.5, 20, and 25 past the end (t is not held)');
  const w = [0, 0.5, 1, 1.5, 2].map(t => Ease.wave(t, 2)), wild = Array.from({ length: 500 }, (_, i) => Ease.wave(i * 0.137 - 20, 0.7));
  say('a wave of 2 seconds', w.map(v => v.toFixed(2)).join(', ') + '; with no period, at half a second ' + Ease.wave(0.5).toFixed(2), near(w[0], 0, 1e-9) && near(w[1], 0.5, 1e-9) && near(w[2], 1, 1e-9) && near(w[4], 0, 1e-9) && near(Ease.wave(0.5), 1, 1e-9) && Math.min(...wild) >= 0 && Math.max(...wild) <= 1, '0, up to 1 at half the period, back to 0, never outside');
  let a = 0, b = 0, c = 0; for (let i = 0; i < 30; i++) a = Ease.toward(a, 100, 5, 1 / 30); for (let i = 0; i < 60; i++) b = Ease.toward(b, 100, 5, 1 / 60); for (let i = 0; i < 7; i++) c = Ease.toward(c, 100, 5, 1 / 7);
  say('toward 100 for a second, at 30, 60 and 7 frames a second', a.toFixed(6) + ', ' + b.toFixed(6) + ', ' + c.toFixed(6), near(a, b, 1e-9) && near(a, c, 1e-9) && a > 99 && a < 100, 'the same place at any frame rate, nearly there and never past');
  say('toward, half a second at rate 5', Ease.toward(0, 100, 5, 0.5).toFixed(1) + ' of 100; downwards ' + Ease.toward(100, 0, 5, 0.5).toFixed(1), near(Ease.toward(0, 100, 5, 0.5), 91.8, 0.1) && near(Ease.toward(100, 0, 5, 0.5), 8.2, 0.1), 'about nine tenths of the way, either way');
  say('toward with no time or no rate', Ease.toward(3, 9, 5, 0) + ', ' + Ease.toward(3, 9, 0, 1) + ', a huge step ' + Ease.toward(3, 9, 5, 1e9), Ease.toward(3, 9, 5, 0) === 3 && Ease.toward(3, 9, 0, 1) === 3 && Ease.toward(3, 9, 5, 1e9) === 9, 'stays where it is; a huge step lands on the target, not past it');
  let ang = 3; const first = Ease.turn(3, -3, 5, 1 / 60); for (let i = 0; i < 600; i++) ang = Ease.turn(ang, -3, 5, 1 / 60);
  say('turn from 3 to -3 radians', 'first step to ' + first.toFixed(4) + ', ends at ' + ang.toFixed(4) + ' (the same way as ' + (ang - TAU).toFixed(4) + ')', first > 3 && near(ang, TAU - 3, 1e-6), 'the short way is on past 3.14, not back through 0'); }

console.log('-- every figure in every kind and pose, all the way round its cycle');
{ sweep('Figure.car', Figure.car, each(K.car, kind => [
    p => ({ kind, heading: p * TAU }), p => ({ kind, heading: -p * 9, steer: Math.sin(p * TAU) * 1.5, brake: p > 0.5, lean: Math.cos(p * TAU) * 2 }),
    p => ({ kind, long: 30 + p * 60, shadow: false, stripe: false }), p => ({ kind, color: '#2f7de1', stripe: '#fff', wide: 30 }), p => ({ kind, color: 'teal', top: 'white', edge: 'navy', glass: '#9cf' })]));
  sweep('Figure.carSide', Figure.carSide, each(K.carSide, kind => [
    p => ({ kind, spin: p * TAU }), p => ({ kind, face: -1, brake: true, spin: -p * 40, tilt: Math.sin(p * TAU) * 0.4 }), p => ({ kind, long: 30 + p * 60, color: '#abc', stripe: '#123' }), p => ({ kind, color: 'teal', stripe: false })]));
  sweep('Figure.person', Figure.person, each(P.person, pose => [
    p => ({ pose, phase: p }), p => ({ pose, phase: p, face: p * TAU }), p => ({ pose, phase: p, face: -p * 7, size: 20 + p * 60, shadow: false, shirt: 'red', hair: '#222' })]));
  sweep('Figure.runner', Figure.runner, each(P.runner, pose => [
    p => ({ pose, phase: p }), p => ({ pose, phase: p, face: -1, squash: p }), p => ({ pose, phase: p, size: 20 + p * 60, squash: 5, shirt: 'teal', cap: '#c00' })]));
  sweep('Figure.animal', Figure.animal, each(K.animal, kind => each(P.animal, pose => [
    p => ({ kind, pose, phase: p }), p => ({ kind, pose, phase: p, face: -1, size: 15 + p * 80 }), p => ({ kind, pose, phase: p, color: '#d9d2c4' }), p => ({ kind, pose, phase: p, color: 'black', mark: 'white', light: 'pink', edge: '#000' })])));
  const odd = [undefined, null, NaN, Infinity, -Infinity, 'soon', {}, true], bad = [];
  for (const [name, fn] of [['car', Figure.car], ['carSide', Figure.carSide], ['person', Figure.person], ['runner', Figure.runner], ['animal', Figure.animal]]) for (const v of odd) {
    const r = drawn(fn, { phase: v, pose: 'run', heading: v, spin: v, tilt: v, steer: v, lean: v, face: v, size: v, long: v, wide: v, squash: v }); if (r.err) bad.push(name + ' with ' + String(v) + ': ' + r.err);
  }
  say('a place, a size or a turn that is no number', odd.length + ' odd values to each figure', bad.length === 0, bad.length + ' went wrong, the first: ' + bad[0]); }

console.log('-- names it does not know');
{ const same = (fn, a, b) => { const x = drawn(fn, a), y = drawn(fn, b); return !x.err && !y.err && x.log === y.log; }, names = ['moonwalk', '', 'constructor', 'toString', '__proto__', 7, null, {}];
  const poses = [[Figure.person, 'person'], [Figure.runner, 'runner'], [Figure.animal, 'animal']].filter(f => names.some(n => !same(f[0], { pose: n, phase: 0.3 }, { pose: P[f[1]][0], phase: 0.3 }))).map(f => f[1]);
  say('a pose that is not in the list', 'drawn as the first pose (' + [P.person[0], P.runner[0], P.animal[0]].join(', ') + ')', poses.length === 0, 'not for ' + poses.join(', ') + ': a wrong name must give the first pose, never an error or an empty picture');
  const kinds = [[Figure.car, 'car'], [Figure.carSide, 'carSide'], [Figure.animal, 'animal']].filter(f => names.some(n => !same(f[0], { kind: n }, { kind: K[f[1]][0] }))).map(f => f[1]);
  say('a kind that is not in the list', 'drawn as the first kind (' + [K.car[0], K.carSide[0], K.animal[0]].join(', ') + ')', kinds.length === 0, 'not for ' + kinds.join(', '));
  const bare = [Figure.car, Figure.carSide, Figure.person, Figure.runner, Figure.animal].filter(fn => !same(fn, undefined, {}) || !same(fn, null, {})).length;
  say('no options at all', bare ? bare + ' figures differ or fail' : 'every figure is drawn with its defaults', bare === 0, 'the last argument may be left out');
  const differ = P.runner.filter((a, i) => P.runner.some((b, j) => j > i && drawn(Figure.runner, { pose: a, phase: 0.2 }).log === drawn(Figure.runner, { pose: b, phase: 0.2 }).log)).concat(P.animal.filter((a, i) => P.animal.some((b, j) => j > i && drawn(Figure.animal, { pose: a, phase: 0.2 }).log === drawn(Figure.animal, { pose: b, phase: 0.2 }).log)));
  say('every pose is a picture of its own', P.runner.length + ' of the runner, ' + P.animal.length + ' of the animal', differ.length === 0, 'drawn the same as another pose: ' + differ.join(', '));
  const still = each([[Figure.person, 'person'], [Figure.runner, 'runner'], [Figure.animal, 'animal']], f => P[f[1]].filter(pose => pose !== 'stand' || f[1] !== 'person').filter(pose => drawn(f[0], { pose, phase: 0.1 }).log === drawn(f[0], { pose, phase: 0.6 }).log).map(pose => f[1] + ' ' + pose));
  say('the phase moves every pose', still.length ? still.join(', ') + ' stand still' : 'all but the person standing, which is still', still.length === 0, 'a pose that does not answer to its phase cannot be animated');
  say('the phase goes round', 'phase 1.25 is drawn as 0.25', same(Figure.runner, { pose: 'run', phase: 1.25 }, { pose: 'run', phase: 0.25 }) && same(Figure.animal, { pose: 'walk', phase: -0.75 }, { pose: 'walk', phase: 0.25 }), 'a game passes time or distance on and on: the cycle must wrap'); }

console.log('-- where a figure is, and how big');
{ const span = b => f1(b[2] - b[0]) + ' across and ' + f1(b[3] - b[1]) + ' down', flip = (a, b) => near(a[0], -b[2], 0.01) && near(a[2], -b[0], 0.01) && near(a[1], b[1], 0.01) && near(a[3], b[3], 0.01);
  let b = drawn(Figure.car, { shadow: false }).box, t = drawn(Figure.car, { shadow: false, heading: Math.PI / 2 }).box, d = drawn(Figure.car, { shadow: false, long: 96 }).box, at = drawn(Figure.car, { shadow: false }, 300, 500).box;
  say('the car from above, long 48', span(b) + ', its middle at ' + f1((b[0] + b[2]) / 2) + ', ' + f1((b[1] + b[3]) / 2), near(b[2] - b[0], 50, 2) && near(b[3] - b[1], 25.5, 2) && near(b[0] + b[2], 0, 2) && near(b[1] + b[3], 0, 0.5), 'about 48 by 23 plus its outline and mirrors, round the place it is given');
  say('the same car pointing down the screen', span(t), near(t[2] - t[0], b[3] - b[1], 0.1) && near(t[3] - t[1], b[2] - b[0], 0.1), 'a quarter turn swaps long and wide');
  say('long 96, and drawn at 300, 500', span(d) + '; from ' + f1(at[0]) + ', ' + f1(at[1]), near(d[2] - d[0], (b[2] - b[0]) * 2, 0.1) && near(d[3] - d[1], (b[3] - b[1]) * 2, 0.1) && near(at[0], b[0] + 300, 0.01) && near(at[1], b[1] + 500, 0.01), 'twice as long is twice as big; x, y moves it and nothing else');
  for (const kind of K.carSide) {
    b = drawn(Figure.carSide, { kind }).box; t = drawn(Figure.carSide, { kind, face: -1 }).box; d = drawn(Figure.carSide, { kind, long: 96 }).box; const tall = kind === 'van' ? 0.5 : 0.42;
    say('the ' + kind + ' from the side, long 48', span(b) + ', ' + f1(-b[1]) + ' above the ground and ' + f1(b[3]) + ' below it', near(b[2] - b[0], 50, 1.5) && near(b[3], 0, 0.05) && near(-b[1], 48 * tall, 1) && flip(t, b) && near(-d[1], -b[1] * 2, 0.1), 'about 48 long and ' + tall + ' of that high, the tyres on the ground at y, the same mirrored when it faces left, twice as big at long 96');
  }
  b = drawn(Figure.person, { shadow: false }).box; d = drawn(Figure.person, { shadow: false, size: 76 }).box;
  say('the person from above, size 38', span(b) + ', from ' + f1(-b[1]) + ' above its middle to ' + f1(b[3]) + ' below', near(b[3] - b[1], 38, 0.5) && near(b[3], 38 * 0.45, 1) && near(b[2] - b[0], 38 * 0.85, 1.5) && near(b[0] + b[2], 0, 0.01) && near(d[3] - d[1], 76, 1), 'size is its height; the feet are size * 0.45 under the place it is given; it is size * 0.85 wide');
  b = drawn(Figure.runner, {}).box; t = drawn(Figure.runner, { face: -1 }).box; d = drawn(Figure.runner, { size: 88 }).box;
  say('the runner standing, size 44', span(b) + ', the top of the cap ' + f1(-b[1]) + ' above the ground, the soles ' + f1(b[3]) + ' into it', near(-b[1], 44, 1.5) && b[3] >= 0 && b[3] <= 44 * 0.06 && near(b[2] - b[0], 44 * 0.62, 2) && flip(t, b) && near(-d[1], -b[1] * 2, 0.1), 'size is the height to the top of the cap; the soles go a little into the ground (size * 0.05), as in the shell sidan; mirrored when it faces left');
  const low = pose => PLACES.map(p => drawn(Figure.runner, { pose, phase: p }).box[3]);
  say('the runner running', 'the lowest foot is ' + f1(Math.min(...low('run'))) + ' to ' + f1(Math.max(...low('run'))) + ' under the ground line', Math.min(...low('run')) > -0.5 && Math.max(...low('run')) <= 44 * 0.06, 'a foot is always down, and never deeper than when standing');
  for (const kind of K.animal) {
    b = drawn(Figure.animal, { kind, size: 40 }).box; t = drawn(Figure.animal, { kind, size: 40, face: -1 }).box; d = drawn(Figure.animal, { kind }).box;
    const feet = pose => PLACES.map(p => drawn(Figure.animal, { kind, size: 40, pose, phase: p }).box[3]), walk = feet('walk'), run = feet('run'), tops = PLACES.map(p => -drawn(Figure.animal, { kind, size: 40, pose: 'run', phase: p }).box[1]);
    say('the ' + kind + ' standing, size 40', span(b) + ', ' + f1(-b[1]) + ' above the ground with its ears and tail, ' + f1(b[3]) + ' below it; by itself it is ' + f1(-d[1]) + ' high', near(b[3], 0, 0.3) && -b[1] >= 39.5 && -b[1] <= 60 && flip(t, b), 'the feet on the ground at y, the head at its size above it (ears and a raised tail may reach higher), mirrored when it faces left');
    say('the ' + kind + ' walking and running', 'walking, the lowest foot is ' + f1(Math.min(...walk)) + ' to ' + f1(Math.max(...walk)) + ' from the ground; running ' + f1(Math.min(...run)) + ' to ' + f1(Math.max(...run)) + ', its top ' + f1(Math.min(...tops)) + ' to ' + f1(Math.max(...tops)) + ' up',
      Math.max(...walk) <= 0.3 && Math.min(...walk) >= -0.3 && Math.max(...run) <= 0.3 && Math.max(...run) >= -0.5 && Math.min(...run) >= -40 * 0.2, 'walking, a foot is always on the ground; running, the feet touch it in every round and never go through it, and the leap between is small');
  } }
