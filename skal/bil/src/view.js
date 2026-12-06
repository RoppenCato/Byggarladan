/* View: how the game looks. Everything is drawn in code from the game's state; it changes nothing in it.
   View.draw(ctx, view, state, screen, info)   view is the whole window in units, screen is 'start' | 'play' | 'paused' | 'over',
                                               info = { best, newBest, time, overT, seed }
   View.step(state, view, screen, dt)          once a frame: the camera follows the car, tyre marks and dust come and go
   View.reset()                                a new round: the marks and the dust go, the camera jumps to the car
   View.buttons(view)                          the boxes a press can land on (the same boxes the drawing uses, so they never drift apart)
   View.at(view, x, y)                         where a place in the world is in the window now; View.camera() is { x, y, zoom }
   View.car(ctx, car)                          the car, drawn at car.x, car.y pointing along car.a
   View.clock(seconds, places)                 a time as the player reads it: 1:02.45
   The world is drawn north up and is never turned: only the car turns. The camera looks a little ahead of the car and
   backs off as the speed rises, so the road ahead can be read. Marks, dust and the camera are looks only, never saved. */
var View = (function () {
  function need(name, file) { return (typeof module !== 'undefined' && typeof require === 'function') ? require(file) : (typeof window !== 'undefined' ? window[name] : null); }
  var RULES = need('RULES', './rules.js'), Draw = need('Draw', '../grund/draw.js');
  var C = RULES.color, T = RULES.text, INK = 'rgba(8,20,10,0.62)';
  var cam = { x: 0, y: 0, zoom: 1, fx: 0.5, fy: 0.5, set: false }, marks = [], puffs = [], wheelWas = [null, null], puffT = 0, kerbs = { of: null, runs: [] };
  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
  function clock(t, places) {
    var d = places == null ? 2 : places, p = Math.pow(10, d), u = Math.floor(t * p + 1e-6) / p, m = Math.floor(u / 60), sec = u - m * 60;
    return m + ':' + (sec < 10 ? '0' : '') + sec.toFixed(d);
  }
  function buttons(v) {
    var cx = v.w / 2, cy = v.h / 2;
    return { pause: { x: cx - 30, y: 0, w: 60, h: 60 }, again: { x: cx - 136, y: cy + 54, w: 152, h: 60 }, next: { x: cx + 26, y: cy + 54, w: 110, h: 60 } };
  }
  function startBox(v) {                      /* the start screen's panel: beside the car in a wide window, above it in a tall one */
    var w = Math.min(330, v.w - 24), wide = v.w >= 560;
    return { x: wide ? Math.max(12, v.w * 0.3 - w / 2) : (v.w - w) / 2, y: wide ? (v.h - 244) / 2 : Math.max(28, v.h * 0.27 - 122), w: w, h: 244, wide: wide };
  }
  function seat(v, screen) {                  /* where in the window the car sits (shares of its width and height) */
    if (screen === 'over') return v.w >= 560 ? { x: clamp(0.75 + 76 / v.w, 0.5, 0.9), y: 0.5 } : { x: 0.5, y: clamp(0.5 + 200 / v.h, 0.5, 0.88) };   /* beside or below the result, not under it */
    if (screen !== 'start') return { x: 0.5, y: RULES.camera.lift };
    var b = startBox(v); return b.wide ? { x: 0.73, y: 0.52 } : { x: 0.5, y: clamp(Math.max(0.66, (b.y + b.h + 70) / v.h), 0.5, 0.86) };
  }
  function follow(s, v, screen, dt) {
    var K = RULES.camera, c = s.car, to = seat(v, screen), zoomTo = screen === 'start' ? K.start : K.zoom[0] + (K.zoom[1] - K.zoom[0]) * clamp(Math.abs(c.speed) / RULES.car.road.top, 0, 1);
    var lx = c.vx * K.ahead, ly = c.vy * K.ahead, l = Math.hypot(lx, ly), most = K.most * Math.min(v.w, v.h) / 2 / (cam.set ? cam.zoom : zoomTo);
    if (l > most) { lx *= most / l; ly *= most / l; }
    if (!cam.set) { cam.x = c.x + lx; cam.y = c.y + ly; cam.zoom = zoomTo; cam.fx = to.x; cam.fy = to.y; cam.set = true; return; }
    var k = 1 - Math.exp(-K.follow * dt), kz = 1 - Math.exp(-K.ease * dt);
    cam.x += (c.x + lx - cam.x) * k; cam.y += (c.y + ly - cam.y) * k; cam.zoom += (zoomTo - cam.zoom) * kz; cam.fx += (to.x - cam.fx) * kz; cam.fy += (to.y - cam.fy) * kz;
  }
  function at(v, x, y) { return { x: (x - cam.x) * cam.zoom + v.w * cam.fx, y: (y - cam.y) * cam.zoom + v.h * cam.fy }; }
  function puff(x, y, color) { if (puffs.length < 90) puffs.push({ x: x + (Math.random() - 0.5) * 14, y: y + (Math.random() - 0.5) * 14, r: 5 + Math.random() * 6, t: 0, life: 0.45 + Math.random() * 0.35, color: color }); }
  function step(s, v, screen, dt) {
    follow(s, v, screen, dt);
    var c = s.car, F = RULES.fx, K = RULES.car, ca = Math.cos(c.a), sa = Math.sin(c.a), i;
    var slide = c.onRoad && (Math.abs(c.slip) > F.skid || (c.brake && c.speed > F.brakeMark)), dirt = !c.onRoad && Math.abs(c.speed) > F.dust, on = screen === 'play' && s.phase === 'race' && (slide || dirt);
    for (i = 0; i < 2; i++) {                                                     /* the two rear wheels draw the marks */
      var oy = (i ? 1 : -1) * (K.wide / 2 - 2), ox = -K.long * 0.3, w = { x: c.x + ca * ox - sa * oy, y: c.y + sa * ox + ca * oy }, was = wheelWas[i];
      if (on && was && Math.hypot(w.x - was.x, w.y - was.y) < 60) marks.push({ x0: was.x, y0: was.y, x1: w.x, y1: w.y, dirt: dirt });
      wheelWas[i] = on ? w : null;
    }
    if (marks.length > F.marks) marks.splice(0, marks.length - F.marks);
    if (on) { puffT -= dt; while (puffT <= 0) { puffT += dirt ? F.puffEvery : F.puffEvery * 3; puff(c.x - ca * K.long * 0.4, c.y - sa * K.long * 0.4, dirt ? C.dust : C.smoke); } }
    for (i = puffs.length - 1; i >= 0; i--) { puffs[i].t += dt; if (puffs[i].t >= puffs[i].life) puffs.splice(i, 1); }
  }
  function reset() { marks = []; puffs = []; wheelWas = [null, null]; cam.set = false; }

  function hash(i, j, k) { var h = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return h - Math.floor(h); }
  function ground(ctx, x0, y0, x1, y1) {      /* grass in big squares with small tufts, the same every frame, so the ground is seen to move */
    var G = RULES.decor.field, i, j, k;
    ctx.fillStyle = C.grass[0]; ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
    for (i = Math.floor(x0 / G); i * G < x1; i++) for (j = Math.floor(y0 / G); j * G < y1; j++) {
      if ((i + j) & 1) { ctx.fillStyle = C.grass[1]; ctx.fillRect(i * G, j * G, G, G); }
      for (k = 0; k < 5; k++) { var x = (i + hash(i, j, k)) * G, y = (j + hash(j, i, k + 9)) * G; ctx.fillStyle = k ? C.tuft : C.flower; ctx.beginPath(); ctx.arc(x, y, k ? 3.2 : 2.4, 0, Math.PI * 2); if (k) ctx.arc(x + 5, y + 2, 2.4, 0, Math.PI * 2); ctx.fill(); }
    }
  }
  function trace(ctx, t, a, b, closed) {
    ctx.beginPath(); ctx.moveTo(t.x[a % t.n], t.y[a % t.n]);
    for (var i = a + 1; i <= b; i++) ctx.lineTo(t.x[i % t.n], t.y[i % t.n]);
    if (closed) ctx.closePath();
  }
  function bends(t) {                         /* the stretches that get a red and white kerb, as [from, to] in the road's points; worked out once for each track */
    if (kerbs.of === t) return kerbs.runs;
    var n = t.n, lim = 1 / RULES.road.kerbBend, runs = [], start = 0, from = -1, i;
    while (start < n && Math.abs(t.k[start]) > lim) start++;
    if (start === n) runs.push([0, n]);
    else for (i = start; i <= start + n; i++) {
      var hot = i < start + n && Math.abs(t.k[i % n]) > lim;
      if (hot && from < 0) from = i;
      if (!hot && from >= 0) { runs.push([from - 2 + n, i + 1 + n]); from = -1; }
    }
    kerbs.of = t; kerbs.runs = runs; return runs;
  }
  function road(ctx, t) {                     /* the same line drawn four times: white edge, red kerb pieces in the bends, asphalt, the dashes down the middle */
    var R = RULES.road, runs = bends(t), i;
    ctx.lineJoin = 'round'; ctx.lineCap = 'butt';
    trace(ctx, t, 0, t.n - 1, true); ctx.strokeStyle = C.edge; ctx.lineWidth = R.width + R.edge * 2; ctx.stroke();
    ctx.strokeStyle = C.kerb; ctx.setLineDash([R.kerb, R.kerb]);
    for (i = 0; i < runs.length; i++) { trace(ctx, t, runs[i][0], runs[i][1], false); ctx.stroke(); }
    ctx.setLineDash([]); trace(ctx, t, 0, t.n - 1, true); ctx.strokeStyle = C.road; ctx.lineWidth = R.width; ctx.stroke();
    ctx.strokeStyle = C.mid; ctx.lineWidth = 3; ctx.setLineDash([26, 30]); ctx.stroke(); ctx.setLineDash([]);
  }
  function finishLine(ctx, t) {               /* the chequered line, and the box the car waits in */
    var g = t.gates[0], W = RULES.road.width, q = W / 10, gx = -RULES.track.grid + RULES.car.long / 2 + 8, gy = RULES.car.wide / 2 + 10, i, j;
    ctx.save(); ctx.translate(g.x, g.y); ctx.rotate(Math.atan2(g.ty, g.tx));
    ctx.fillStyle = C.edge; ctx.fillRect(-q, -W / 2, q * 2, W); ctx.fillStyle = C.tyre;
    for (i = 0; i < 2; i++) for (j = 0; j < 10; j++) if ((i + j) & 1) ctx.fillRect(-q + i * q, -W / 2 + j * q, q, q);
    ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 3; ctx.lineJoin = 'miter'; ctx.beginPath(); ctx.moveTo(gx - 24, -gy); ctx.lineTo(gx, -gy); ctx.lineTo(gx, gy); ctx.lineTo(gx - 24, gy); ctx.stroke();
    ctx.restore();
  }
  function posts(ctx, s, screen, time) {      /* a cone on each side of every checkpoint; the one wanted next has a line of light across the road */
    var G = s.track.gates, far = RULES.road.width / 2 + RULES.road.edge + 13;
    for (var i = 0; i < G.length; i++) {
      var g = G[i], want = screen !== 'start' && s.phase === 'race' && i === s.next, nx = -g.ty, ny = g.tx;
      if (want) {
        ctx.strokeStyle = C.gate; ctx.globalAlpha = 0.4 + 0.25 * Math.sin(time * 7); ctx.lineWidth = 5; ctx.setLineDash([12, 10]);
        ctx.beginPath(); ctx.moveTo(g.x + nx * far, g.y + ny * far); ctx.lineTo(g.x - nx * far, g.y - ny * far); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
      }
      for (var side = -1; side <= 1; side += 2) {
        var x = g.x + nx * far * side, y = g.y + ny * far * side;
        if (want) Draw.circle(ctx, x, y, 14, 'rgba(255,228,92,0.4)');
        Draw.circle(ctx, x, y, 7.5, i ? C.cone : C.edge, C.tyre, 2); Draw.circle(ctx, x, y, 2.8, i ? C.edge : C.tyre);
      }
    }
  }
  function trail(ctx) {
    ctx.lineCap = 'round'; ctx.lineWidth = 4.5;
    for (var pass = 0; pass < 2; pass++) {
      ctx.strokeStyle = pass ? C.dirt : C.mark; ctx.beginPath();
      for (var i = 0; i < marks.length; i++) if (!marks[i].dirt === !pass) { ctx.moveTo(marks[i].x0, marks[i].y0); ctx.lineTo(marks[i].x1, marks[i].y1); }
      ctx.stroke();
    }
    ctx.lineCap = 'butt';
  }
  function dust(ctx) {
    for (var i = 0; i < puffs.length; i++) { var p = puffs[i], k = p.t / p.life; ctx.globalAlpha = 0.55 * (1 - k); Draw.circle(ctx, p.x, p.y, p.r * (1 + 1.8 * k), p.color); }
    ctx.globalAlpha = 1;
  }
  function tyres(ctx, d) { Draw.circle(ctx, d.x + 1.5, d.y + 2.5, d.r, 'rgba(0,0,0,0.22)'); Draw.circle(ctx, d.x, d.y, d.r, C.tyreStack[d.tone], C.tyre, 2); Draw.circle(ctx, d.x, d.y, d.r * 0.4, 'rgba(0,0,0,0.5)'); }
  function tree(ctx, d) {
    Draw.circle(ctx, d.x + d.r * 0.22, d.y + d.r * 0.3, d.r, 'rgba(0,0,0,0.2)');
    Draw.circle(ctx, d.x, d.y, d.r, C.tree[d.tone], C.treeEdge, 2.2);
    Draw.circle(ctx, d.x - d.r * 0.26, d.y - d.r * 0.28, d.r * 0.52, C.treeLight); Draw.circle(ctx, d.x + d.r * 0.34, d.y + d.r * 0.2, d.r * 0.26, C.treeLight);
  }
  function body(ctx) {                        /* the car's outline, nose to the right, in a box 48 long and 20 wide */
    ctx.beginPath(); ctx.moveTo(-19, -10); ctx.lineTo(12, -10); ctx.bezierCurveTo(20, -10, 24, -7.5, 24, -3.5); ctx.lineTo(24, 3.5); ctx.bezierCurveTo(24, 7.5, 20, 10, 12, 10);
    ctx.lineTo(-19, 10); ctx.quadraticCurveTo(-24, 10, -24, 5.5); ctx.lineTo(-24, -5.5); ctx.quadraticCurveTo(-24, -10, -19, -10); ctx.closePath();
  }
  function car(ctx, c) {                      /* drawn nose to the right and turned to where it points; every number below is for a car 48 long and 23 wide */
    var K = RULES.car, lean = clamp(c.slip / 60, -1, 1) * 1.2, side, i;
    ctx.save(); ctx.translate(c.x, c.y);
    ctx.save(); ctx.translate(2.5, 4.5); ctx.rotate(c.a); ctx.scale(K.long / 48, K.wide / 23); Draw.rect(ctx, -24, -11.5, 48, 23, 7, 'rgba(0,0,0,0.28)'); ctx.restore();   /* its shadow on the ground */
    ctx.rotate(c.a); ctx.scale(K.long / 48, K.wide / 23);
    for (i = 0; i < 4; i++) {                                                     /* four wheels; the front two turn with the steering */
      ctx.save(); ctx.translate(i < 2 ? 14 : -14.5, (i % 2 ? 1 : -1) * 9.4); if (i < 2) ctx.rotate(c.steer * K.turn.lock);
      Draw.rect(ctx, -5.5, -3.1, 11, 6.2, 2, C.tyre); ctx.restore();
    }
    ctx.translate(0, -lean);                                                      /* the body leans out of the bend a little */
    for (side = -1; side <= 1; side += 2) Draw.rect(ctx, 3.2, side * 11.2 - 1.3, 3.2, 2.6, 1, C.car, C.carEdge, 1);   /* mirrors */
    body(ctx); ctx.fillStyle = C.car; ctx.fill();
    ctx.save(); ctx.clip(); ctx.fillStyle = C.stripe; ctx.fillRect(-25, -4.3, 50, 2.7); ctx.fillRect(-25, 1.6, 50, 2.7); ctx.restore();   /* two stripes, nose to tail */
    body(ctx); ctx.strokeStyle = C.carEdge; ctx.lineWidth = 2; ctx.lineJoin = 'round'; ctx.stroke();
    Draw.rect(ctx, -22.6, -9, 3, 18, 1.4, C.carEdge);                             /* the wing at the back */
    for (side = -1; side <= 1; side += 2) {
      Draw.rect(ctx, 18.8, side * 6.6 - 2.2, 3.8, 4.4, 1.6, C.lamp, C.carEdge, 0.9);                                    /* headlamps */
      if (c.brake) { Draw.circle(ctx, -25.5, side * 6.4, 5.6, C.glow); Draw.circle(ctx, -25, side * 6.4, 3.4, C.glow); }   /* the glow of the brake lamps */
      Draw.rect(ctx, -24.4, side * 6.4 - (c.brake ? 3.1 : 2.6), c.brake ? 3 : 2.4, c.brake ? 6.2 : 5.2, 1, c.brake ? C.tailOn : C.tail, C.carEdge, 0.8);
    }
    Draw.rect(ctx, -14.5, -8.4, 23, 16.8, 4.5, C.glass, C.glassEdge, 1.2);        /* the glass all round: a windscreen in front, a smaller window behind, thin ones along the sides */
    Draw.poly(ctx, [[3, -6.2], [5.6, -6.6], [4.6, -1.2], [2.2, -1]], 'rgba(255,255,255,0.28)');
    ctx.strokeStyle = C.car; ctx.lineWidth = 1.6; ctx.lineCap = 'round'; ctx.beginPath();                               /* the four posts that hold the roof */
    for (side = -1; side <= 1; side += 2) { ctx.moveTo(0, side * 6.4); ctx.lineTo(6.6, side * 7.4); ctx.moveTo(-9.6, side * 6.4); ctx.lineTo(-13.4, side * 7.4); }
    ctx.stroke(); ctx.lineCap = 'butt';
    Draw.rect(ctx, -10.5, -7.2, 11.5, 14.4, 3, C.carTop, C.carEdge, 1.1);         /* the roof */
    ctx.fillStyle = C.stripe; ctx.fillRect(-9.9, -4.3, 10.3, 2.7); ctx.fillRect(-9.9, 1.6, 10.3, 2.7);
    ctx.restore();
  }
  function world(ctx, v, s, screen, info) {
    var z = cam.zoom, fx = v.w * cam.fx, fy = v.h * cam.fy, m = 26 / z, x0 = cam.x - fx / z - m, y0 = cam.y - fy / z - m, x1 = cam.x + (v.w - fx) / z + m, y1 = cam.y + (v.h - fy) / z + m, D = s.track.decor, i, d;
    function seen(d) { return d.x + d.r * 1.4 > x0 && d.x - d.r * 1.4 < x1 && d.y + d.r * 1.4 > y0 && d.y - d.r * 1.4 < y1; }
    ctx.save(); ctx.translate(fx, fy); ctx.scale(z, z); ctx.translate(-cam.x, -cam.y);
    ground(ctx, x0, y0, x1, y1); road(ctx, s.track); finishLine(ctx, s.track); trail(ctx); posts(ctx, s, screen, info.time);
    for (i = 0; i < D.length; i++) { d = D[i]; if (d.kind === 'tyres' && seen(d)) tyres(ctx, d); }
    car(ctx, s.car); dust(ctx);
    for (i = 0; i < D.length; i++) { d = D[i]; if (d.kind === 'tree' && seen(d)) tree(ctx, d); }   /* the trees last: the car goes under their crowns */
    ctx.restore();
  }
  function hud(ctx, v, s, screen) {
    var R = RULES.race, share = clamp(Math.abs(s.car.speed) / RULES.car.road.top, 0, 1), gx = 46, gy = 92, a0 = Math.PI * 0.8, a1 = Math.PI * 2.2;
    Draw.text(ctx, T.lap + ' ' + Math.min(s.lap + 1, R.laps) + '/' + R.laps, 14, 30, { size: 23, align: 'left', weight: 800, color: C.text, outline: INK });
    Draw.text(ctx, clock(s.over ? s.total : s.t, 1), v.w - 14, 30, { size: 23, align: 'right', weight: 800, color: C.text, outline: INK });
    ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(gx, gy, 28, a0, a1); ctx.strokeStyle = INK; ctx.lineWidth = 10; ctx.stroke();   /* the speed: a dial and a number */
    ctx.beginPath(); ctx.arc(gx, gy, 28, a0, a0 + (a1 - a0) * Math.max(0.002, share)); ctx.strokeStyle = share > 0.9 ? C.warn : C.gold; ctx.lineWidth = 5.5; ctx.stroke(); ctx.lineCap = 'butt';
    Draw.text(ctx, Math.round(Math.abs(s.car.speed) * RULES.hud.kmh), gx, gy, { size: 19, weight: 800, color: C.text, outline: INK });
    Draw.text(ctx, T.kmh, gx, gy + 17, { size: 10, weight: 700, color: C.text, outline: INK });
    if (screen === 'play') { var b = buttons(v).pause, cx = b.x + b.w / 2, cy = b.y + b.h / 2; Draw.circle(ctx, cx, cy, 17, INK); Draw.rect(ctx, cx - 6.5, cy - 7.5, 4.5, 15, 1.5, C.text); Draw.rect(ctx, cx + 2, cy - 7.5, 4.5, 15, 1.5, C.text); }
  }
  function notes(ctx, v, s) {                 /* the countdown, and what a lost driver needs to know */
    var R = RULES.race, cx = v.w / 2, y = Math.max(98, v.h * 0.21), c = s.car, p = at(v, c.x, c.y), word = '';
    if (s.phase === 'count') {                                                    /* the number fits between the pause button and the car's nose, at its biggest too */
      var n = Math.max(1, Math.ceil(s.count / R.countStep - 1e-9)), part = clamp(n - s.count / R.countStep, 0, 1), pop = 1 + 0.45 * Math.pow(1 - part, 3);
      var low = p.y - RULES.car.long * 0.6 * cam.zoom - 10, r = clamp((low - 47) / 2.9, 16, 34), by = Math.min(y, low - r * 1.45);
      Draw.circle(ctx, cx, by, r * pop, C.panel, n > 1 ? C.warn : C.gold, r * 0.15); Draw.text(ctx, n, cx, by + r * 0.06, { size: r * 1.3 * pop, weight: 800, color: C.text });
      return;
    }
    if (Math.abs(p.y - y) < 60 && Math.abs(p.x - cx) < 130) y = p.y + 84;         /* the words keep clear of the car */
    if (s.phase === 'race' && s.t < 0.9) Draw.text(ctx, T.go, cx, y, { size: 46 * (1 + 0.4 * Math.pow(1 - s.t / 0.9, 3)), weight: 800, color: C.go, outline: INK, max: v.w - 30 });
    else if (s.phase === 'race') {
      word = s.missed ? T.missed : s.wrong > R.wrongAfter ? T.wrong : '';
      if (word) Draw.text(ctx, word, cx, y, { size: 24, weight: 800, color: C.warn, outline: INK, max: v.w - 30 });
      if (word || c.away > RULES.road.width * 1.5) {                              /* an arrow from the car to the checkpoint wanted next */
        var g = s.track.gates[s.next], a = Math.atan2(g.y - c.y, g.x - c.x);
        ctx.save(); ctx.translate(p.x + Math.cos(a) * 64, p.y + Math.sin(a) * 64); ctx.rotate(a); Draw.poly(ctx, [[15, 0], [-9, -12], [-3, 0], [-9, 12]], C.gate, INK, 2.5); ctx.restore();
      }
    }
  }
  function draw(ctx, v, s, screen, info) {
    var cx = v.w / 2, cy = v.h / 2;
    if (!cam.set) follow(s, v, screen, 0);
    world(ctx, v, s, screen, info);
    if (screen === 'start') {
      var b = startBox(v), bx = b.x + b.w / 2;
      Draw.rect(ctx, b.x, b.y, b.w, b.h, 22, C.panel, 'rgba(255,255,255,0.14)', 1.5);
      Draw.text(ctx, T.title, bx, b.y + 52, { size: 38, weight: 800, color: C.text, max: b.w - 36 });
      Draw.para(ctx, T.how, bx, b.y + 98, b.w - 44, { size: 16.5, color: C.soft });
      ctx.globalAlpha = 0.6 + 0.4 * Math.sin(info.time * 4); Draw.text(ctx, T.start, bx, b.y + 178, { size: 22, weight: 800, color: C.gold, max: b.w - 40 }); ctx.globalAlpha = 1;
      Draw.text(ctx, T.track + ' ' + info.seed + (info.best ? '  ·  ' + T.best + ' ' + clock(info.best) : ''), bx, b.y + 216, { size: 15, color: C.soft, weight: 600, max: b.w - 40 });
      return;
    }
    hud(ctx, v, s, screen);
    if (screen === 'play') notes(ctx, v, s);
    if (screen === 'paused') {
      var p = at(v, s.car.x, s.car.y), ty = clamp(p.y <= cy ? Math.max(p.y + 96, v.h * 0.66) : Math.min(p.y - 96, v.h * 0.3), 76, v.h - 56);   /* the words keep clear of the car */
      ctx.fillStyle = 'rgba(10,22,14,0.6)'; ctx.fillRect(0, 0, v.w, v.h);
      Draw.text(ctx, T.paused, cx, ty - 20, { size: 38, weight: 800, color: C.text });
      Draw.text(ctx, T.resume, cx, ty + 24, { size: 18, color: C.soft, weight: 600, max: v.w - 40 });
    }
    if (screen === 'over') {
      var B = buttons(v);
      ctx.fillStyle = 'rgba(10,22,14,0.45)'; ctx.fillRect(0, 0, v.w, v.h);
      Draw.rect(ctx, cx - 152, cy - 150, 304, 278, 22, C.panel, 'rgba(255,255,255,0.14)', 1.5);
      Draw.text(ctx, T.over, cx, cy - 116, { size: 32, weight: 800, color: C.text });
      Draw.text(ctx, T.time, cx, cy - 85, { size: 14, color: C.soft, weight: 600 });
      Draw.text(ctx, clock(s.total), cx, cy - 50, { size: 48, weight: 800, color: C.gold });
      Draw.text(ctx, T.bestLap + ' ' + clock(s.bestLap), cx, cy - 8, { size: 16, color: C.text, weight: 600 });
      Draw.text(ctx, info.newBest ? T.newBest : T.best + ' ' + clock(info.best), cx, cy + 20, { size: 16, color: info.newBest ? C.go : C.soft, weight: 700 });
      ctx.globalAlpha = info.overT >= RULES.over.wait ? 1 : 0.35;
      Draw.button(ctx, B.again, T.again, { fill: C.button, color: C.buttonText, size: 21 }); Draw.button(ctx, B.next, T.next, { fill: C.button2, color: C.buttonText, size: 17 }); ctx.globalAlpha = 1;
    }
  }
  return { draw: draw, step: step, reset: reset, buttons: buttons, at: at, car: car, clock: clock, camera: function () { return { x: cam.x, y: cam.y, zoom: cam.zoom }; } };
})();
if (typeof module !== 'undefined') module.exports = View;
