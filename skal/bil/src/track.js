/* Track: a closed road made from a seed, and nothing else. No page, no drawing: plain data, so it runs in Node and the same
   seed is the same road every time.
   var t = Track.make(seed)      the road: t.x[i], t.y[i] are points on its centre line, t.step apart, t.n of them, round and back
                                 to the first; t.tx[i], t.ty[i] the direction there; t.k[i] how sharply it bends there (1 / the
                                 bend's radius, + is a right turn); t.len one lap; t.minR the tightest bend; t.gates the
                                 checkpoints ({ i, x, y, tx, ty, half }, the first is the finish line); t.decor the trees and
                                 tyre stacks ({ kind, x, y, r, tone }); t.box what it all fits in; t.tries how many were drawn
   Track.nearest(t, x, y)        the place on the centre line nearest a point: { i, s (how far round), d (how far away), side }
   Track.at(t, s)                the centre line s units round from the start: { x, y, tx, ty, k, i }
   Track.limit()                 the tightest bend a road may have: the circle the car holds at RULES.track.bendSpeed
   Track.fault(t)                what is wrong with a road by the rules ('' when nothing is)
   How it is made: corner points round a middle, at uneven angles and distances, some flattened into straights, joined by a
   smooth curve. A bend too tight for the car has its corner eased until the car can take it. A loop that comes too near
   itself, is too short or long, or has no bend that needs the brake, is drawn again from new points; the last tries are
   rounder and the very last is a plain oval, so there is always a road. The start is put on the straightest stretch and the
   whole road is turned so the start points up the screen. */
var Track = (function () {
  function need(name, file) { return (typeof module !== 'undefined' && typeof require === 'function') ? require(file) : (typeof window !== 'undefined' ? window[name] : null); }
  var RULES = need('RULES', './rules.js'), Rng = need('Rng', '../grund/rng.js');
  function limit() { return RULES.track.bendSpeed * RULES.track.bendSpeed / RULES.car.road.side; }
  function corners(rng, calm) {               /* the corner points; calm 0 is as wild as the rules allow, 1 is an even oval */
    var T = RULES.track, n = Rng.int(rng, T.points[0], T.points[1]), mid = (T.size[0] + T.size[1]) / 2, wide = 1 + (Rng.range(rng, T.stretch[0], T.stretch[1]) - 1) * (1 - calm), pts = [], i;
    for (i = 0; i < n; i++) {
      var a = (i + Rng.range(rng, -0.5, 0.5) * T.wobble * (1 - calm)) / n * Math.PI * 2, r = mid + (Rng.range(rng, T.size[0], T.size[1]) - mid) * (1 - calm);
      pts.push([Math.cos(a) * r * wide, Math.sin(a) * r]);
    }
    for (i = 0; i < n; i++) if (Rng.chance(rng, T.straights * (1 - calm))) ease(pts, i, 1);    /* a point moved onto the line between its neighbours: a straight */
    if (Rng.chance(rng, 0.5)) pts.reverse();                                      /* half the tracks go round the other way */
    return pts;
  }
  function ease(pts, i, share) {              /* a corner point pulled towards the middle of its two neighbours: a gentler bend there */
    var n = pts.length, a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], p = pts[i];
    p[0] += ((a[0] + b[0]) / 2 - p[0]) * share; p[1] += ((a[1] + b[1]) / 2 - p[1]) * share;
  }
  function curve(c, per) {                    /* a smooth closed curve past the corner points (a cubic B-spline), `per` points for each */
    var out = [], n = c.length;
    for (var i = 0; i < n; i++) {
      var p0 = c[(i + n - 1) % n], p1 = c[i], p2 = c[(i + 1) % n], p3 = c[(i + 2) % n];
      for (var j = 0; j < per; j++) {
        var t = j / per, t2 = t * t, t3 = t2 * t, b0 = (1 - 3 * t + 3 * t2 - t3) / 6, b1 = (3 * t3 - 6 * t2 + 4) / 6, b2 = (-3 * t3 + 3 * t2 + 3 * t + 1) / 6, b3 = t3 / 6;
        out.push([b0 * p0[0] + b1 * p1[0] + b2 * p2[0] + b3 * p3[0], b0 * p0[1] + b1 * p1[1] + b2 * p2[1] + b3 * p3[1]]);
      }
    }
    return out;
  }
  function even(p, want) {                    /* the same curve as points one step apart (the step comes out near `want`) */
    var n = p.length, far = [0], len = 0, i, j = 0;
    for (i = 0; i < n; i++) { var q = p[(i + 1) % n]; len += Math.hypot(q[0] - p[i][0], q[1] - p[i][1]); far.push(len); }
    var m = Math.max(16, Math.round(len / want)), step = len / m, xs = [], ys = [];
    for (i = 0; i < m; i++) {
      var d = i * step; while (far[j + 1] < d) j++;
      var a = p[j], b = p[(j + 1) % n], u = (d - far[j]) / ((far[j + 1] - far[j]) || 1);
      xs.push(a[0] + (b[0] - a[0]) * u); ys.push(a[1] + (b[1] - a[1]) * u);
    }
    return { x: xs, y: ys, n: m, step: step, len: len };
  }
  function shape(t) {                         /* each point's direction and bend, measured two points back and two ahead */
    var n = t.n, w = 2, most = 0; t.tx = []; t.ty = []; t.k = [];
    for (var i = 0; i < n; i++) {
      var a = (i + n - w) % n, b = (i + w) % n, ax = t.x[i] - t.x[a], ay = t.y[i] - t.y[a], bx = t.x[b] - t.x[i], by = t.y[b] - t.y[i], l = Math.hypot(ax + bx, ay + by) || 1;
      t.tx.push((ax + bx) / l); t.ty.push((ay + by) / l);
      t.k.push(Math.atan2(ax * by - ay * bx, ax * bx + ay * by) / (w * t.step)); most = Math.max(most, Math.abs(t.k[i]));
    }
    t.minR = 1 / (most || 1e-9);
  }
  function fault(t) {                         /* what is wrong with this loop as a road ('' when nothing is) */
    var T = RULES.track, n = t.n, gap = T.apart * RULES.road.width, skip = Math.ceil(Math.PI * limit() / t.step), i, j;
    if (t.minR < limit()) return 'a bend is too tight';
    if (t.minR > T.brakeBend) return 'no bend needs the brake';
    if (t.len < T.length[0] || t.len > T.length[1]) return 'too short or too long';
    for (i = 0; i < n; i++) for (j = i + skip; j <= i + n - skip && j < n; j++) if (Math.hypot(t.x[i] - t.x[j], t.y[i] - t.y[j]) < gap) return 'two parts are too near each other';   /* parts further apart along the road than half the tightest circle */
    return '';
  }
  function straightest(t) {                   /* where the road bends least for a stretch: the start */
    var S = RULES.track.straight, back = Math.round(S[0] / t.step), fore = Math.round(S[1] / t.step), best = 0, bestK = 1e9;
    for (var i = 0; i < t.n; i++) { var m = 0; for (var j = -back; j <= fore; j++) m = Math.max(m, Math.abs(t.k[(i + j + t.n) % t.n])); if (m < bestK) { bestK = m; best = i; } }
    return best;
  }
  function settle(t, i0) {                    /* the start first in the lists, the road turned so the start points up, the middle of it all at 0, 0 */
    var n = t.n, a = -Math.PI / 2 - Math.atan2(t.ty[i0], t.tx[i0]), c = Math.cos(a), s = Math.sin(a), xs = [], ys = [], x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, i;
    for (i = 0; i < n; i++) { var j = (i0 + i) % n, x = t.x[j] * c - t.y[j] * s, y = t.x[j] * s + t.y[j] * c; xs.push(x); ys.push(y); x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    for (i = 0; i < n; i++) { xs[i] -= (x0 + x1) / 2; ys[i] -= (y0 + y1) / 2; }
    t.x = xs; t.y = ys; t.box = { x: -(x1 - x0) / 2, y: -(y1 - y0) / 2, w: x1 - x0, h: y1 - y0 }; shape(t);
  }
  function nearest(t, x, y) {
    var best = 1e18, bi = 0, bu = 0, n = t.n;
    for (var i = 0; i < n; i++) {
      var j = i + 1 === n ? 0 : i + 1, ax = t.x[i], ay = t.y[i], dx = t.x[j] - ax, dy = t.y[j] - ay, u = ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy);
      u = u < 0 ? 0 : u > 1 ? 1 : u; var ex = x - ax - dx * u, ey = y - ay - dy * u, d = ex * ex + ey * ey;
      if (d < best) { best = d; bi = i; bu = u; }
    }
    var px = t.x[bi] + (t.x[(bi + 1) % n] - t.x[bi]) * bu, py = t.y[bi] + (t.y[(bi + 1) % n] - t.y[bi]) * bu;
    return { i: bi, s: (bi + bu) * t.step, d: Math.sqrt(best), side: t.tx[bi] * (y - py) - t.ty[bi] * (x - px) >= 0 ? 1 : -1 };   /* side: 1 is to the right of the road's direction */
  }
  function at(t, s) {
    var f = ((s / t.step) % t.n + t.n) % t.n, i = Math.floor(f) % t.n, j = (i + 1) % t.n, u = f - Math.floor(f);
    return { x: t.x[i] + (t.x[j] - t.x[i]) * u, y: t.y[i] + (t.y[j] - t.y[i]) * u, tx: t.tx[i], ty: t.ty[i], k: t.k[i], i: i };
  }
  function decorate(t, rng) {                 /* things beside the road, so speed is felt: never on it, never on each other */
    var D = RULES.decor, edge = RULES.road.width / 2 + RULES.road.edge, out = [], gone = 0, i, x, y, r;
    function free(x, y, r) {
      if (nearest(t, x, y).d < edge + r + D.clear) return false;
      for (var q = 0; q < out.length; q++) if (Math.hypot(out[q].x - x, out[q].y - y) < out[q].r + r + 2) return false;
      return true;
    }
    function put(kind, x, y, r) { if (free(x, y, r)) out.push({ kind: kind, x: x, y: y, r: r, tone: Rng.int(rng, 0, 2) }); }
    for (i = 0; i < t.n; i++) {                                                   /* tyre stacks along the outside of the tight bends, `every` apart */
      var o = (t.k[i] > 0 ? -1 : 1) * (edge + D.tyres.out + D.tyres.r); gone += t.step * (1 + Math.abs(t.k[i] * o));
      if (Math.abs(t.k[i]) >= 1 / D.tyres.bend && gone >= D.tyres.every) { gone = 0; put('tyres', t.x[i] - t.ty[i] * o, t.y[i] + t.tx[i] * o, D.tyres.r); }
    }
    for (i = 0; i < t.n; i += Math.max(1, Math.round(D.trees.every / t.step))) {   /* trees along the road, on either side */
      r = Rng.range(rng, D.trees.r[0], D.trees.r[1]); var far = (Rng.chance(rng, 0.5) ? 1 : -1) * (edge + r + Rng.range(rng, D.trees.out[0], D.trees.out[1])), j = (i + Rng.int(rng, 0, 5)) % t.n;
      put('tree', t.x[j] - t.ty[j] * far, t.y[j] + t.tx[j] * far, r);
    }
    for (i = 0; i < D.trees.far; i++) {                                           /* and more trees further away, inside the loop and outside */
      r = Rng.range(rng, D.trees.r[0], D.trees.r[1]); x = t.box.x - 260 + Rng.next(rng) * (t.box.w + 520); y = t.box.y - 260 + Rng.next(rng) * (t.box.h + 520);
      put('tree', x, y, r);
    }
    return out;
  }
  function draw(c) {                          /* the corner points as a road; a bend that is too tight has its corner eased, again and again, until the car can take it */
    var T = RULES.track, t = null;
    for (var pass = 0; pass <= T.easeMost; pass++) {
      t = even(curve(c, 64), T.step); shape(t);
      if (t.minR >= limit()) break;
      var worst = 0, i, near = 0, nearD = 1e18;
      for (i = 1; i < t.n; i++) if (Math.abs(t.k[i]) > Math.abs(t.k[worst])) worst = i;
      for (i = 0; i < c.length; i++) { var d = Math.hypot(c[i][0] - t.x[worst], c[i][1] - t.y[worst]); if (d < nearD) { nearD = d; near = i; } }
      ease(c, near, T.ease);
    }
    return t;
  }
  function make(seed) {
    var T = RULES.track, rng = Rng.seed(seed), t = null, tries = 0, i;
    for (; tries < T.tries; tries++) {
      t = draw(corners(rng, Math.max(0, 1 - (T.tries - 1 - tries) / 4)));         /* the last four tries are rounder and rounder; the very last is a plain oval */
      if (!fault(t)) break;
    }
    settle(t, straightest(t));
    t.seed = seed; t.tries = Math.min(tries + 1, T.tries); t.gates = [];
    for (i = 0; i < RULES.race.gates; i++) { var g = Math.round(i * t.n / RULES.race.gates) % t.n; t.gates.push({ i: g, x: t.x[g], y: t.y[g], tx: t.tx[g], ty: t.ty[g], half: RULES.road.width / 2 + RULES.road.edge + T.gateReach }); }
    t.decor = decorate(t, rng);
    return t;
  }
  return { make: make, nearest: nearest, at: at, limit: limit, fault: fault };
})();
if (typeof module !== 'undefined') module.exports = Track;
