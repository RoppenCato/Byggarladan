/* Figure: ready figures, drawn in code with Draw. Each call draws one figure at a place and keeps nothing: the game owns where it is,
   which pose it is in and how far through the pose (phase), and passes them in every frame. Everything is in units.
   The last argument is a bag of options; leave any out, or all of it, and the default in (brackets) is used. A pose or a kind
   that is not known gives the first one in its list, never an error. Figure.poses and Figure.kinds hold the lists.
   phase is a place in the pose's cycle from 0 to 1 and goes round (1.25 is 0.25): for a walk, (time / secondsForTwoSteps) % 1,
   or distance / unitsForTwoSteps so the feet keep up with the ground. A colour written '#rgb' or '#rrggbb' gives its own darker
   outline and lighter parts when those are left out. To fade or blink a figure set ctx.globalAlpha before the call and back after.

   Figure.car(ctx, x, y, o)       a car from above. x, y is its middle.
     kind 'car' | 'van' | 'pickup' ('car'); heading, radians: 0 points right, Math.PI / 2 down the screen (0); long (48); wide (long * 23 / 48);
     steer -1 to 1, the front wheels turned left to right (0); brake true lights the brake lamps (false); lean -1 to 1, the body
     pushed sideways out of a bend (0); shadow (true); color ('#f2572c'), top the roof, edge the outline, stripe two stripes nose
     to tail ('#fff4e0' on the car, none on the others; false for none), glass ('#1d2836').
   Figure.carSide(ctx, x, y, o)   the same cars from the side. x, y is the ground under its middle, where the tyres stand; it is long * 0.42 high (a van 0.5).
     kind as above ('car'); face 1 nose to the right, -1 to the left (1); long (48); spin, radians the wheels have rolled: distance
     driven / (long * 0.1) (0); tilt, radians the ground slopes: Math.atan2(rise, run), 0 is level (0); brake (false);
     color, edge, stripe, glass as above.
   Figure.person(ctx, x, y, o)    a person seen from above, as in a game where you walk round a room. x, y is its middle (the feet are size * 0.45 below).
     pose 'stand' | 'walk' ('stand'); phase (0), one round is a step with each foot; face, radians, the way it looks: 0 right,
     Math.PI / 2 down the screen towards the player, -Math.PI / 2 away (Math.PI / 2); size, its height (38; it is size * 0.85 wide);
     shadow (true); shirt ('#2f7de1'), skin ('#ffd9a8'), hair ('#6b4226'), shoe ('#2a2f45'), edge ('#232c36').
   Figure.runner(ctx, x, y, o)    a person seen from the side, as in a game where you run and jump. x, y is the ground under its feet; the soles go
     size * 0.05 into it, as in the shell sidan, so it stands in the grass and not on a line.
     pose 'stand' | 'run' | 'jump' | 'fall' | 'hurt' | 'cheer' ('stand'); phase (0): one round of run is a step with each foot, of the
     others a small movement on the spot (a breath, a flutter in the air, a wobble, a wave); face 1 right, -1 left (1); size, its
     height from the ground to the top of the cap (44; it is about size * 0.6 wide); squash 0 to 1, pressed together as it lands (0);
     shirt ('#ff7a33'), legs ('#27506e'), skin ('#ffdcb5'), cap ('#27506e'), edge ('#33241a').
   Figure.animal(ctx, x, y, o)    an animal on four legs seen from the side. x, y is the ground under its middle.
     kind 'dog' | 'cat' | 'horse' ('dog'); pose 'stand' | 'walk' | 'run' | 'jump' ('stand'); phase (0): one round of walk or run is a
     step with all four feet, of stand a breath and a wag of the tail; jump does not go round: 0 is taking off, 1 is landing, and it stays at the ends;
     face 1 right, -1 left (1); size, its height from the ground to the top of the head, ears not counted (dog 26, cat 20, horse 56;
     nose to tail it is about size * 1.5, a horse 1.15); color the coat (dog '#c98a4b', cat '#8a94a3', horse '#b06a35'),
     mark the darker parts: a dog's ears, a cat's stripes, a horse's mane and tail; light the muzzle, the socks and the tip of
     the tail (a horse has none until you give one); edge the outline.
   In jump and fall the game moves the figure; the pose only shapes it. Nothing here makes a shadow for a figure seen from the side:
   the game knows where the ground is (Draw.oval). */
var Figure = (function () {
  function need(name, file) { return (typeof module !== 'undefined' && typeof require === 'function') ? require(file) : (typeof window !== 'undefined' ? window[name] : null); }
  var Draw = need('Draw', './draw.js'), PI = Math.PI, TAU = PI * 2, SHADE = 'rgba(0,0,0,0.28)', LINE = 'rgba(0,0,0,0.26)';
  var LOOK = {
    car: { color: '#f2572c', top: '#ff7a4d', edge: '#5e1a08', stripe: '#fff4e0', glass: '#1d2836', glassEdge: '#0e141c', tyre: '#17181c', hub: '#cdd2da', lamp: '#fff6c2', tail: '#9d1d18', tailOn: '#ff4a3a', glow: 'rgba(255,45,30,0.34)' },
    person: { shirt: '#2f7de1', skin: '#ffd9a8', hair: '#6b4226', shoe: '#2a2f45', edge: '#232c36' },
    runner: { shirt: '#ff7a33', legs: '#27506e', skin: '#ffdcb5', cap: '#27506e', edge: '#33241a' }
  };
  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
  function num(v, or, above) { if (v == null) return or; v = +v; return isFinite(v) && (!above || v > 0) ? v : or; }   /* an option that is a number; anything else (and, for a size, 0 or less) gives the default */
  function cycle(phase) { var p = +phase; return isFinite(p) ? p - Math.floor(p) : 0; }   /* any number is a place in the cycle: 1.25 is 0.25 */
  function known(table, name, or) { return typeof name === 'string' && Object.prototype.hasOwnProperty.call(table, name) ? name : or; }   /* a name that is not in the list gives the first one */
  function look(o, base) { var c = {}, k; for (k in base) c[k] = o[k] || base[k]; return c; }
  function tone(color, k, or) {                 /* a colour made darker (k below 0) or lighter (k above 0); `or` when it is not written #rgb or #rrggbb */
    var m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(color || '')), to = k < 0 ? 0 : 255, s = Math.abs(k), c = [], h, i;
    if (!m) return or;
    h = m[1].length === 3 ? m[1].replace(/./g, '$&$&') : m[1];
    for (i = 0; i < 3; i++) { c[i] = parseInt(h.substr(i * 2, 2), 16); c[i] = Math.round(c[i] + (to - c[i]) * s); }
    return 'rgb(' + c.join(',') + ')';
  }
  function round(ctx, pts, r) {                 /* the path of a closed shape through the points, its corners rounded; a point may carry its own roundness as a third number */
    var n = pts.length, a = pts[n - 1], b = pts[0], i, p, q;
    ctx.beginPath(); ctx.moveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
    for (i = 0; i < n; i++) { p = pts[i]; q = pts[(i + 1) % n]; ctx.arcTo(p[0], p[1], q[0], q[1], p[2] != null ? p[2] : r); }
    ctx.closePath();
  }

  /* ---- the cars ---- */
  var CARS = {                                  /* from above, nose to the right, in a box 48 long and 23 wide: half the width, where the nose starts to round, how round the back corners are, where the mirrors sit, the glass and the roof as [from, long], how far the roof is in from the side */
    car: { hw: 10, nose: 12, tail: 5, mirror: 3.2, glass: [-14.5, 23], roof: [-10.5, 11.5], inset: 2.8, wing: true },
    van: { hw: 10.6, nose: 15, tail: 3.5, mirror: 10, glass: [5, 12.5], roof: [-22, 31.5], inset: 1.5, ribs: 3 },
    pickup: { hw: 10.2, nose: 12.5, tail: 3, mirror: 5.4, glass: [-6.5, 17], roof: [-3, 8.5], inset: 2.8, bed: [-22, 14.6] }
  };
  var SIDES = {                                 /* from the side, nose to the right, the ground at 0: the body's corners as [x, y, how round], the panes of glass, where the wheels are, the thin lines (doors, the edge of the bed) */
    car: { body: [[-24, -3.5, 1.5], [-24, -11, 3], [-17, -12, 2], [-11, -19, 4], [5, -19, 4], [12, -12, 2], [22, -11, 3.5], [24, -3.5, 2]],
           glass: [[[-14.4, -12.6], [-10.2, -17.4], [-3.4, -17.4], [-3.4, -12.6]], [[-1.4, -12.6], [-1.4, -17.4], [4.2, -17.4], [9, -12.6]]],
           wheels: [-14.5, 14.5], lines: [[-2.4, -12.2, -2.4, -5.6], [9.6, -11.6, 9.6, -5.6]] },
    van: { body: [[-24, -3.5, 1.5], [-24, -23, 3], [9, -23, 4], [17, -12.5, 2.5], [23, -11, 3], [24, -3.5, 2]],
           glass: [[[1.8, -13.2], [1.8, -21.2], [8.2, -21.2], [14.2, -13.2]]],
           wheels: [-15, 15], lines: [[0, -21.4, 0, -5.6], [-12.5, -21.4, -12.5, -5.6], [-12.5, -12.8, 0, -12.8]] },
    pickup: { body: [[-24, -3.5, 1.5], [-24, -12.5, 1.5], [-7, -12.5, 1], [-7, -19, 3], [4.5, -19, 3.5], [11.5, -12, 2], [22, -11, 3.5], [24, -3.5, 2]],
              glass: [[[-5.2, -12.8], [-5.2, -17.4], [3.8, -17.4], [8.6, -12.8]]],
              wheels: [-15, 15], lines: [[-7, -12, -7, -5.6], [9.4, -11.6, 9.4, -5.6], [-23, -10.6, -8, -10.6]] }
  };
  function carLook(o, kind) {
    var c = look(o, LOOK.car);
    if (o.color && !o.top) c.top = tone(o.color, 0.16, o.color);
    if (o.color && !o.edge) c.edge = tone(o.color, -0.62, '#1c1c22');
    c.stripe = o.stripe != null ? o.stripe : (kind === 'car' ? c.stripe : null);
    c.bed = tone(c.color, -0.45, 'rgba(0,0,0,0.45)');
    return c;
  }
  function hull(ctx, hw, nose, tail) {          /* the body's outline from above; with 10, 12, 5 it is the car of the shell `bil` */
    ctx.beginPath(); ctx.moveTo(-24 + tail, -hw); ctx.lineTo(nose, -hw); ctx.bezierCurveTo(nose + 8, -hw, 24, -hw + 2.5, 24, -hw + 6.5); ctx.lineTo(24, hw - 6.5); ctx.bezierCurveTo(24, hw - 2.5, nose + 8, hw, nose, hw);
    ctx.lineTo(-24 + tail, hw); ctx.quadraticCurveTo(-24, hw, -24, hw - tail * 0.9); ctx.lineTo(-24, -hw + tail * 0.9); ctx.quadraticCurveTo(-24, -hw, -24 + tail, -hw); ctx.closePath();
  }
  function car(ctx, x, y, o) {                  /* drawn nose to the right and turned to its heading; every number is for a car 48 long and 23 wide */
    o = o || {};
    var kind = known(CARS, o.kind, 'car'), K = CARS[kind], C = carLook(o, kind), len = num(o.long, 48, true), wide = num(o.wide, len * 23 / 48, true), a = num(o.heading, 0);
    var steer = clamp(num(o.steer, 0), -1, 1) * 0.5, lean = clamp(num(o.lean, 0), -1, 1) * 1.2, on = !!o.brake, hw = K.hw, gl = K.glass, rf = K.roof, front = rf[0] + rf[1], side, i;
    ctx.save(); ctx.translate(x, y);
    if (o.shadow !== false) { ctx.save(); ctx.translate(len * 2.5 / 48, len * 4.5 / 48); ctx.rotate(a); ctx.scale(len / 48, wide / 23); Draw.rect(ctx, -24, -11.5, 48, 23, 7, SHADE); ctx.restore(); }   /* its shadow on the ground */
    ctx.rotate(a); ctx.scale(len / 48, wide / 23);
    for (i = 0; i < 4; i++) {                                                     /* four wheels; the front two turn with the steering */
      ctx.save(); ctx.translate(i < 2 ? 14 : -14.5, (i % 2 ? 1 : -1) * (hw - 0.6)); if (i < 2) ctx.rotate(steer);
      Draw.rect(ctx, -5.5, -3.1, 11, 6.2, 2, C.tyre); ctx.restore();
    }
    ctx.translate(0, -lean);                                                      /* the body leans out of the bend a little */
    for (side = -1; side <= 1; side += 2) Draw.rect(ctx, K.mirror, side * (hw + 1.2) - 1.3, 3.2, 2.6, 1, C.color, C.edge, 1);   /* mirrors */
    hull(ctx, hw, K.nose, K.tail); ctx.fillStyle = C.color; ctx.fill();
    if (C.stripe) { ctx.save(); ctx.clip(); ctx.fillStyle = C.stripe; ctx.fillRect(-25, -4.3, 50, 2.7); ctx.fillRect(-25, 1.6, 50, 2.7); ctx.restore(); }   /* two stripes, nose to tail */
    hull(ctx, hw, K.nose, K.tail); ctx.strokeStyle = C.edge; ctx.lineWidth = 2; ctx.lineJoin = 'round'; ctx.stroke();
    if (K.wing) Draw.rect(ctx, -22.6, 1 - hw, 3, (hw - 1) * 2, 1.4, C.edge);       /* the wing at the back */
    if (K.bed) {                                                                  /* the open bed of a pickup */
      Draw.rect(ctx, K.bed[0], 1.9 - hw, K.bed[1], (hw - 1.9) * 2, 2, C.bed, C.edge, 1.1);
      for (i = -1; i <= 1; i++) Draw.line(ctx, K.bed[0] + 1.8, i * 3.7, K.bed[0] + K.bed[1] - 1.8, i * 3.7, LINE, 0.9);
    }
    for (side = -1; side <= 1; side += 2) {
      Draw.rect(ctx, 18.8, side * (hw - 3.4) - 2.2, 3.8, 4.4, 1.6, C.lamp, C.edge, 0.9);                                 /* headlamps */
      if (on) { Draw.circle(ctx, -25.5, side * (hw - 3.6), 5.6, C.glow); Draw.circle(ctx, -25, side * (hw - 3.6), 3.4, C.glow); }   /* the glow of the brake lamps */
      Draw.rect(ctx, -24.4, side * (hw - 3.6) - (on ? 3.1 : 2.6), on ? 3 : 2.4, on ? 6.2 : 5.2, 1, on ? C.tailOn : C.tail, C.edge, 0.8);
    }
    Draw.rect(ctx, gl[0], 1.6 - hw, gl[1], (hw - 1.6) * 2, 4.5, C.glass, C.glassEdge, 1.2);                              /* the glass under the roof: what shows of it is the windows */
    Draw.poly(ctx, [[front + 2, -6.2], [front + 4.6, -6.6], [front + 3.6, -1.2], [front + 1.2, -1]], 'rgba(255,255,255,0.28)');
    ctx.strokeStyle = C.color; ctx.lineWidth = 1.6; ctx.lineCap = 'round'; ctx.beginPath();                              /* the posts that hold the roof */
    for (side = -1; side <= 1; side += 2) {
      ctx.moveTo(front - 1, side * (hw - 3.6)); ctx.lineTo(gl[0] + gl[1] - 1.9, side * (hw - 2.6));
      if (rf[0] > gl[0] + 1) { ctx.moveTo(rf[0] + 0.9, side * (hw - 3.6)); ctx.lineTo(gl[0] + 1.1, side * (hw - 2.6)); }
    }
    ctx.stroke();
    Draw.rect(ctx, rf[0], K.inset - hw, rf[1], (hw - K.inset) * 2, 3, C.top, C.edge, 1.1);                               /* the roof */
    if (C.stripe) { ctx.fillStyle = C.stripe; ctx.fillRect(rf[0] + 0.6, -4.3, rf[1] - 1.2, 2.7); ctx.fillRect(rf[0] + 0.6, 1.6, rf[1] - 1.2, 2.7); }
    for (i = 1; i <= (K.ribs || 0); i++) Draw.line(ctx, rf[0] + rf[1] * i / (K.ribs + 1), K.inset + 1.8 - hw, rf[0] + rf[1] * i / (K.ribs + 1), hw - K.inset - 1.8, LINE, 0.9);
    ctx.restore();
  }
  function wheel(ctx, x, y, r, spin, C) {       /* a wheel from the side: the tyre, the rim, five holes that show it turning */
    Draw.circle(ctx, x, y, r, C.tyre); Draw.circle(ctx, x, y, r * 0.6, C.hub);
    for (var i = 0; i < 5; i++) Draw.circle(ctx, x + Math.cos(spin + i * TAU / 5) * r * 0.36, y + Math.sin(spin + i * TAU / 5) * r * 0.36, r * 0.13, C.tyre);
    Draw.circle(ctx, x, y, r * 0.12, C.tyre);
  }
  function carSide(ctx, x, y, o) {              /* drawn nose to the right on the ground at 0; every number is for a car 48 long */
    o = o || {};
    var kind = known(SIDES, o.kind, 'car'), K = SIDES[kind], C = carLook(o, kind), k = num(o.long, 48, true) / 48, on = !!o.brake, spin = num(o.spin, 0), g = K.glass[K.glass.length - 1], i;
    ctx.save(); ctx.translate(x, y); ctx.rotate(num(o.tilt, 0)); ctx.scale((o.face < 0 ? -1 : 1) * k, k);
    round(ctx, K.body, 2); ctx.fillStyle = C.color; ctx.fill();
    ctx.save(); ctx.clip();                                                       /* what lies on the body is cut to its shape */
    if (C.stripe) { ctx.fillStyle = C.stripe; ctx.fillRect(-25, -9, 50, 1.7); }
    ctx.fillStyle = 'rgba(0,0,0,0.16)'; ctx.fillRect(-25, -5.6, 50, 3);           /* the sill, a shade darker */
    for (i = 0; i < 2; i++) Draw.circle(ctx, K.wheels[i], -5, 6.6, C.edge);       /* the wheel arches */
    Draw.rect(ctx, 20.4, -10.4, 5, 2.9, 1.1, C.lamp, C.edge, 0.8);
    Draw.rect(ctx, -25, -10.7, 3.2, on ? 4 : 3.4, 1, on ? C.tailOn : C.tail, C.edge, 0.8);
    ctx.restore();
    round(ctx, K.body, 2); ctx.strokeStyle = C.edge; ctx.lineWidth = 2; ctx.lineJoin = 'round'; ctx.stroke();
    for (i = 0; i < K.glass.length; i++) { round(ctx, K.glass[i], 1.1); ctx.fillStyle = C.glass; ctx.fill(); ctx.strokeStyle = C.glassEdge; ctx.lineWidth = 1; ctx.stroke(); }
    Draw.poly(ctx, [[g[1][0] + 1.4, g[1][1] + 0.9], [g[1][0] + 3.2, g[1][1] + 0.9], [g[0][0] + 2.6, g[0][1] - 0.9], [g[0][0] + 0.8, g[0][1] - 0.9]], 'rgba(255,255,255,0.28)');   /* a shine on the pane nearest the nose */
    for (i = 0; i < K.lines.length; i++) Draw.line(ctx, K.lines[i][0], K.lines[i][1], K.lines[i][2], K.lines[i][3], LINE, 0.9);
    for (i = 0; i < 2; i++) wheel(ctx, K.wheels[i], -5, 5, spin, C);
    if (on) { Draw.circle(ctx, -25, -8.8, 5.4, C.glow); Draw.circle(ctx, -24.6, -8.8, 3.2, C.glow); }
    ctx.restore();
  }

  /* ---- the people ---- */
  function person(ctx, x, y, o) {               /* from above: feet, a body with two hands, a round head; the face and the eyes sit on the side it looks towards. Every number is for one 35.2 high */
    o = o || {};
    var C = look(o, LOOK.person), face = num(o.face, PI / 2), cs = Math.cos(face), sn = Math.sin(face), sw = o.pose === 'walk' ? Math.sin(cycle(o.phase) * TAU) : 0, k = num(o.size, 38, true) / 35.2, hy = -8, i, a;
    ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
    if (o.shadow !== false) Draw.oval(ctx, 0, 12, 12, 4.5, 'rgba(0,0,0,0.2)');
    Draw.oval(ctx, -4.8, 12 - Math.max(0, sw) * 3.5, 4.8, 3.6, C.shoe); Draw.oval(ctx, 4.8, 12 - Math.max(0, -sw) * 3.5, 4.8, 3.6, C.shoe);
    ctx.translate(0, -Math.abs(sw) * 1.3);                                         /* a small bounce in the step */
    Draw.rect(ctx, -9, -3, 18, 15, 6.5, C.shirt, C.edge, 2.2);
    Draw.circle(ctx, -10.6, 5 + sw * 3, 3.7, C.skin, C.edge, 1.8); Draw.circle(ctx, 10.6, 5 - sw * 3, 3.7, C.skin, C.edge, 1.8);
    Draw.circle(ctx, 0, hy, 10.5, C.hair, C.edge, 2.2);
    ctx.save(); ctx.beginPath(); ctx.arc(0, hy, 9.4, 0, TAU); ctx.clip();          /* the head is a ball of hair; the face is a patch on it that goes round to the back when it looks away */
    Draw.oval(ctx, cs * 7 * (1 - 0.25 * Math.max(0, sn)), hy + 2.5 + Math.max(0, sn) * 1.5, 9.5 * clamp((sn + 0.9) / 1.3, 0, 1), 8.5, C.skin);
    for (i = -1; i <= 1; i += 2) { a = face + i * 0.5; if (Math.sin(a) > -0.1) Draw.circle(ctx, Math.cos(a) * 7.4, hy + 1.5 + Math.sin(a) * 2, 1.8, C.edge); }
    ctx.restore(); ctx.restore();
  }
  function limb(ctx, x0, y0, x1, y1, color, w, edge) {   /* an arm or a leg: a thick line with a dark edge */
    ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1);
    ctx.strokeStyle = edge; ctx.lineWidth = w + 3.5; ctx.stroke(); ctx.strokeStyle = color; ctx.lineWidth = w; ctx.stroke();
  }
  var RUNNER = { stand: 1, run: 1, jump: 1, fall: 1, hurt: 1, cheer: 1 };
  function runner(ctx, x, y, o) {               /* from the side, looking right, the feet at 0; every number is for one 44 high */
    o = o || {};
    var C = look(o, LOOK.runner), pose = known(RUNNER, o.pose, 'stand'), t = cycle(o.phase) * TAU, s = Math.sin(t), q = clamp(num(o.squash, 0), 0, 1), k = num(o.size, 44, true) / 44;
    var sw = pose === 'run' ? s : 0, lift = pose === 'run' ? Math.cos(t) : 0, up = 0, lean = 0, far = null;
    var a = [sw * 7, -Math.max(0, lift) * 5], b = [-sw * 7, -Math.max(0, -lift) * 5], hand = [2 - sw * 8, -14 - Math.abs(sw) * 2];   /* the near foot, the far foot, the hand */
    if (pose === 'stand') up = 0.4 - 0.4 * Math.cos(t);                           /* a breath */
    else if (pose === 'jump') { a = [6, -7 + s]; b = [-7 - s, -2]; hand = [9, -35]; }           /* on the way up: knees up, arm up */
    else if (pose === 'fall') { a = [4 + s, 0]; b = [-5 - s, -4]; hand = [11, -27 - s * 1.5]; }   /* on the way down: legs out */
    else if (pose === 'cheer') hand = [9 + s * 3, -37];                           /* an arm in the air, waving */
    else if (pose === 'hurt') { a = [8, -1.5]; b = [-5, 0]; hand = [13.5, -19 + s * 2]; far = [-13, -29 - s * 2]; lean = -0.24 - s * 0.05; }   /* knocked back: one arm flung out in front, one behind */
    ctx.save(); ctx.translate(x, y); ctx.scale((o.face < 0 ? -1 : 1) * k * (1 + q * 0.16), k * (1 - q * 0.16)); ctx.rotate(lean);
    limb(ctx, -3, -12, b[0] - 2, b[1] - 2.5, C.legs, 6, C.edge);
    limb(ctx, 3, -12, a[0] + 2, a[1] - 2.5, C.legs, 6, C.edge);
    ctx.translate(0, -up);
    if (far) limb(ctx, -5, -22, far[0], far[1], C.shirt, 5, C.edge);
    Draw.rect(ctx, -9, -27, 18, 17, 6, C.shirt, C.edge, 2.5);
    if (hand[1] > -28 || far) limb(ctx, 0, -22, hand[0], hand[1], C.shirt, 5, C.edge);
    Draw.circle(ctx, 1, -33.5, 8.5, C.skin, C.edge, 2.5);
    ctx.beginPath(); ctx.arc(1, -35, 9, PI, 0); ctx.closePath(); ctx.fillStyle = C.cap; ctx.fill(); ctx.strokeStyle = C.edge; ctx.lineWidth = 2.5; ctx.stroke();
    Draw.rect(ctx, 7, -37, 9, 4, 2, C.cap, C.edge, 2);                            /* the cap's peak points the way it looks */
    if (pose === 'hurt') { Draw.line(ctx, 4, -33.2, 7, -30.2, C.edge, 1.5); Draw.line(ctx, 7, -33.2, 4, -30.2, C.edge, 1.5); Draw.circle(ctx, 5.4, -27.6, 1.3, C.edge); }   /* a cross for an eye, an open mouth */
    else Draw.circle(ctx, 5.5, -31.5, 1.8, C.edge);
    if (hand[1] <= -28 && !far) limb(ctx, -7, -23, hand[0] - 21, hand[1] - 4, C.shirt, 5, C.edge);   /* an arm in the air goes up behind the head */
    ctx.restore();
  }

  /* ---- the animals ---- */
  var ANIMALS = {                               /* seen from the side, nose to the right, the ground at 0, in the kind's own measure (it is scaled to `size` afterwards).
                                                   rump and chest: the two balls the body hangs between [x, y, radius]; hip and shoulder: where the legs begin;
                                                   bones: the lengths of [hind upper, hind lower, fore upper, fore lower]; neck: where it leaves the body, and how wide at the body and at the head;
                                                   head: [forward of the neck, up from it (minus), radius]; snout: [long, how far it points down (radians), wide]; eye: from the head's middle;
                                                   tail: where it begins, [long, wide, how much it curls], how far up it points standing, walking, running (radians), how much it wags */
    dog: { size: 26, color: '#c98a4b', mark: '#7a4a22', light: '#f6e6cb', edge: '#3f2610', lw: 1.9,
           rump: [-9, -15.2, 5.2], chest: [8, -15.6, 6.2], hip: [-9.5, -14.5], shoulder: [8.5, -14], bones: [6.7, 6.4, 5.5, 5.3], legW: 4.2, toe: 1.9, sock: 0.5, apart: 2.2,
           neck: [10.5, -19.5], neckW: [8, 6.4], head: [5, -6, 5.6], snout: [6.2, 0.22, 4.8], muzzle: true, nose: 1.5, eye: [1.9, -1.7, 1.2],
           ears: 'flop', ear: [-2.4, -3.4, 9.6, 5.6], tailAt: [-13, -18.4], tail: [9.5, 3, 0.6], tailUp: { stand: 1.15, walk: 0.95, run: 0.3, jump: 0.5 }, wag: 0.38, tip: true },
    cat: { size: 20, color: '#8a94a3', mark: '#5c6573', light: '#f1f3f6', edge: '#2b3038', lw: 1.6,
           rump: [-7.5, -12.4, 4.4], chest: [6.5, -12.4, 4.5], hip: [-8, -11.6], shoulder: [7, -11.4], bones: [5.2, 4.9, 4.4, 4.3], legW: 3.2, toe: 1.5, sock: 0.5, apart: 1.8,
           neck: [8, -14.6], neckW: [6.5, 5.6], head: [3.4, -4.4, 5.4], snout: [2.6, 0.3, 4.4], muzzle: true, nose: 0.9, pink: true, eye: [2.1, -1.2, 1.15],
           ears: 'point', ear: [-0.5, 0.42, 4.8, 0.46], whiskers: true, stripes: [-6, -1.5, 3],
           tailAt: [-11, -13.6], tail: [15, 2.8, 0.75], tailUp: { stand: 1.25, walk: 1.35, run: 0.2, jump: 0.45 }, wag: 0.16 },
    horse: { size: 56, color: '#b06a35', mark: '#4a2a14', light: null, edge: '#3a1f0e', lw: 1.7,
             rump: [-11, -29, 7], chest: [10, -28.5, 7.2], hip: [-11.5, -27], shoulder: [10.5, -26], bones: [12.7, 12.3, 11.6, 11.4], legW: 3.9, toe: 1.1, sock: 0.5, hoof: 0.8, apart: 2.6,
             neck: [12, -32.5], neckW: [11, 7], head: [8.5, -13.6, 4.4], snout: [8.6, 0.95, 5.4], nose: 0.75, eye: [0.9, -1.1, 1.3],
             ears: 'point', ear: [-0.25, 0.3, 4.2, 0.3], mane: 4.6,
             tailAt: [-16.4, -33], tail: [17, 5, -0.55], tailUp: { stand: -1.2, walk: -1.05, run: -0.3, jump: -0.2 }, wag: 0.07, hair: true }
  };
  var GAITS = {                                 /* at: where in the round each foot lands (near hind, far hind, near fore, far fore); duty: the share of the round a foot is on the ground;
                                                   stride and lift: how long and how high a step is, in leg lengths; rock: how much the body tips (radians); hop: how high it lifts, in leg lengths; low: how far it crouches */
    stand: { stride: 0, lift: 0, low: 0 },
    walk: { at: [0, 0.5, 0.25, 0.75], duty: 0.62, stride: 0.55, lift: 0.2, rock: 0, hop: 0.02, low: 0.02 },
    run: { at: [0, 0.1, 0.5, 0.6], duty: 0.36, stride: 1.5, lift: 0.32, rock: 0.09, hop: 0.1, low: 0.04, ahead: 0.12 },
    jump: { air: true, low: 0 }
  };
  function ink(ctx, parts, edge, lw) {          /* every part first a little bigger in the edge colour, then in its own: parts that touch become one shape with one outline. A part marked `on` lies on the others and has no edge. */
    var pass, i, j, p, q, c, more;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (pass = 0; pass < 2; pass++) for (i = 0; i < parts.length; i++) {
      p = parts[i]; if (!pass && p.on) continue;
      c = pass ? p.c : edge; more = pass ? 0 : lw; ctx.beginPath();
      if (p.r != null) { ctx.ellipse(p.x, p.y, p.r + more, (p.ry || p.r) + more, p.a || 0, 0, TAU); ctx.fillStyle = c; ctx.fill(); continue; }
      q = p.p; ctx.moveTo(q[0][0], q[0][1]);
      if (p.bend) ctx.quadraticCurveTo(q[1][0], q[1][1], q[2][0], q[2][1]); else for (j = 1; j < q.length; j++) ctx.lineTo(q[j][0], q[j][1]);
      if (p.w) { ctx.strokeStyle = c; ctx.lineWidth = p.w + more * 2; ctx.stroke(); continue; }
      ctx.closePath(); ctx.fillStyle = c; ctx.fill(); if (!pass) { ctx.strokeStyle = c; ctx.lineWidth = lw * 2; ctx.stroke(); }
    }
  }
  function footAt(u, duty) {                    /* a foot's place in its step as [along, lifted]: on the ground going back for `duty` of the round, then lifted and brought forward */
    u -= Math.floor(u);
    if (u < duty) return [0.5 - u / duty, 0];
    var s = (u - duty) / (1 - duty); return [-0.5 * Math.cos(PI * s), Math.sin(PI * s)];
  }
  function animal(ctx, x, y, o) {
    o = o || {};
    var K = ANIMALS[known(ANIMALS, o.kind, 'dog')], pose = known(GAITS, o.pose, 'stand'), G = GAITS[pose], ph = G.air ? clamp(num(o.phase, 0), 0, 1) : cycle(o.phase), t = ph * TAU, own = !!o.color, coat = o.color || K.color;
    var C = { coat: coat, far: tone(coat, -0.24, coat), mark: o.mark || (own ? tone(coat, -0.42, coat) : K.mark), light: o.light || (K.light ? (own ? tone(coat, 0.72, coat) : K.light) : null), edge: o.edge || (own ? tone(coat, -0.7, '#25211e') : K.edge) };
    var lw = K.lw, legH = -K.hip[1], ground = -(K.legW / 2 + lw), high = -(K.neck[1] + K.head[1] - K.head[2]) + lw, k = num(o.size, K.size, true) / high;
    var rock = G.air ? -0.3 + 0.56 * ph : G.rock ? -G.rock * Math.cos(t - 0.2 * TAU) : 0, hop = G.hop ? legH * G.hop * (0.5 - 0.5 * Math.cos(2 * t - 0.4 * TAU)) : G.at || G.air ? 0 : 0.3 - 0.3 * Math.cos(t);
    var nod = G.air ? -rock * 0.6 : G.rock ? -rock * 0.6 + 0.1 : G.at ? 0.05 * Math.sin(2 * t) : 0.03 * Math.sin(t);
    var px = (K.rump[0] + K.chest[0]) / 2, py = (K.rump[1] + K.chest[1]) / 2, cp = Math.cos(rock), sp = Math.sin(rock), cn = Math.cos(nod), sn = Math.sin(nod);
    var back = [], main = [], over = [], R = K.rump, T = K.chest, hd = K.head, i;
    function B(bx, by) { var dx = bx - px, dy = by - py; return [px + dx * cp - dy * sp, py + dy * cp + dx * sp - hop + G.low * legH]; }   /* a place on the body, where it is now that the body rocks and lifts */
    function H(hx, hy) { return B(K.neck[0] + hx * cn - hy * sn, K.neck[1] + hy * cn + hx * sn); }                                          /* a place on the head, counted from where the neck begins */
    function leg(hip, l1, l2, bend, n) {        /* hip, joint, foot and toe; bend 1 puts the joint in front (a foreleg), -1 behind (a hind leg) */
      var far = n % 2, hx = hip[0] + (far ? K.apart : 0), h = B(hx, hip[1]), list = far ? back : main, e = bend > 0 ? ph : 1 - ph, st, fx, fy;
      if (G.air) { st = bend > 0 ? [0.25 + 0.3 * e, 0.55 + 0.3 * e] : [-0.05 - 0.6 * e, 0.72 + 0.1 * e]; st = B(hx + (st[0] + (far ? 0.1 : 0)) * legH, hip[1] + st[1] * legH); fx = st[0]; fy = Math.min(st[1], ground); }   /* in the air: forelegs tucked then reaching for the ground, hind legs pushing off then gathered */
      else { st = G.at ? footAt(ph - G.at[n], G.duty) : [0, 0]; fx = hx + (bend > 0 ? 0 : -0.06 * legH) + (st[0] * G.stride + (G.ahead || 0)) * legH; fy = ground - st[1] * G.lift * legH; }
      var dx = fx - h[0], dy = fy - h[1], d = Math.hypot(dx, dy) || 0.001, r = clamp(d, Math.abs(l1 - l2) + 0.01, (l1 + l2) * 0.995), ux = dx / d, uy = dy / d;
      var al = (l1 * l1 - l2 * l2 + r * r) / (2 * r), off = Math.sqrt(Math.max(0, l1 * l1 - al * al)) * bend, kx = h[0] + ux * al + uy * off, ky = h[1] + uy * al - ux * off;
      var ex = h[0] + ux * r, ey = h[1] + uy * r, air = clamp((ground - ey) / 2, 0, 1), vx = (ex - kx) / l2, vy = (ey - ky) / l2;                /* the foot: on its mark, or as far as the leg reaches. A foot on the ground lies flat; in the air it hangs with the leg */
      var toe = [ex + (1 + (vy - 1) * air) * K.toe, ey - vx * air * K.toe], foot = [ex, ey];
      list.push({ p: [h, [kx, ky], foot, toe], w: K.legW, c: far ? C.far : C.coat });
      if (C.light) list.push({ p: [[kx + (ex - kx) * K.sock, ky + (ey - ky) * K.sock], foot, toe], w: K.legW, c: far ? tone(C.light, -0.18, C.light) : C.light, on: 1 });
      if (K.hoof) list.push({ p: [[kx + (ex - kx) * K.hoof, ky + (ey - ky) * K.hoof], foot, toe], w: K.legW, c: C.edge, on: 1 });
    }
    var up = K.tailUp[pose] + K.wag * Math.sin(G.at ? t : 2 * t), tl = K.tail, base = B(K.tailAt[0], K.tailAt[1]), bendAt = up - tl[2] + rock, tipAt = up + rock + (K.hair ? 0 : K.wag * 0.6 * Math.sin((G.at ? t : 2 * t) - 1));
    var tip = [base[0] - Math.cos(tipAt) * tl[0], base[1] - Math.sin(tipAt) * tl[0]], tail = { p: [base, [base[0] - Math.cos(bendAt) * tl[0] * 0.55, base[1] - Math.sin(bendAt) * tl[0] * 0.55], tip], bend: 1, w: tl[1], c: K.hair ? C.mark : C.coat };
    (K.hair ? back : main).push(tail);
    if (K.tip && C.light) main.push({ x: tip[0], y: tip[1], r: tl[1] * 0.5, c: C.light, on: 1 });
    leg(K.hip, K.bones[0], K.bones[1], -1, 1); leg(K.shoulder, K.bones[2], K.bones[3], 1, 3);
    leg(K.hip, K.bones[0], K.bones[1], -1, 0); leg(K.shoulder, K.bones[2], K.bones[3], 1, 2);
    var n0 = B(K.neck[0], K.neck[1]), hc = H(hd[0], hd[1]), nl = Math.hypot(hc[0] - n0[0], hc[1] - n0[1]) || 1, ax = (hc[0] - n0[0]) / nl, ay = (hc[1] - n0[1]) / nl, w0 = K.neckW[0] / 2, w1 = K.neckW[1] / 2, turn = rock + nod;
    if (K.mane) back.push({ p: [[n0[0] + ay * (w0 - 0.4) - ax * 2, n0[1] - ax * (w0 - 0.4) - ay * 2], [(n0[0] + hc[0]) / 2 + ay * (w0 + 1.2), (n0[1] + hc[1]) / 2 - ax * (w0 + 1.2)], [hc[0] + ay * (hd[2] - 0.2), hc[1] - ax * (hd[2] - 0.2)]], bend: 1, w: K.mane, c: C.mark });
    main.push({ x: B(R[0], R[1])[0], y: B(R[0], R[1])[1], r: R[2], c: C.coat }, { x: B(T[0], T[1])[0], y: B(T[0], T[1])[1], r: T[2], c: C.coat });
    main.push({ p: [B(R[0], R[1] - R[2]), B(T[0], T[1] - T[2]), B(T[0], T[1] + T[2]), B(R[0], R[1] + R[2])], c: C.coat });
    main.push({ p: [[n0[0] + ay * w0, n0[1] - ax * w0], [hc[0] + ay * w1, hc[1] - ax * w1], [hc[0] - ay * w1, hc[1] + ax * w1], [n0[0] - ay * w0, n0[1] + ax * w0]], c: C.coat });
    if (K.ears === 'point') for (i = 1; i >= 0; i--) {                              /* two ears on top of the head: the far one first, a shade darker */
      var ea = K.ear[i] + turn, eh = K.ear[3], e0 = [hc[0] + Math.sin(ea - eh) * hd[2] * 0.9, hc[1] - Math.cos(ea - eh) * hd[2] * 0.9], e1 = [hc[0] + Math.sin(ea) * (hd[2] + K.ear[2]), hc[1] - Math.cos(ea) * (hd[2] + K.ear[2])], e2 = [hc[0] + Math.sin(ea + eh) * hd[2] * 0.9, hc[1] - Math.cos(ea + eh) * hd[2] * 0.9];
      (i ? back : main).push({ p: [e0, e1, e2], c: i ? C.far : C.coat });
      if (!i && K.pink) main.push({ p: [[e0[0] * 0.55 + e1[0] * 0.2 + e2[0] * 0.25, e0[1] * 0.55 + e1[1] * 0.2 + e2[1] * 0.25], [e0[0] * 0.2 + e1[0] * 0.62 + e2[0] * 0.18, e0[1] * 0.2 + e1[1] * 0.62 + e2[1] * 0.18], [e0[0] * 0.2 + e1[0] * 0.2 + e2[0] * 0.6, e0[1] * 0.2 + e1[1] * 0.2 + e2[1] * 0.6]], c: '#f2a7b3', on: 1 });
    }
    main.push({ x: hc[0], y: hc[1], r: hd[2], c: C.coat });
    var sa = K.snout[1] + turn, sx = Math.cos(sa), sy = Math.sin(sa), s0 = [hc[0] + sx * hd[2] * 0.35, hc[1] + sy * hd[2] * 0.35], s1 = [s0[0] + sx * K.snout[0], s0[1] + sy * K.snout[0]];
    main.push({ p: [s0, s1], w: K.snout[2], c: K.muzzle && C.light ? C.light : C.coat });
    if (K.stripes) for (i = 0; i < K.stripes.length; i++) main.push({ p: [B(K.stripes[i], R[1] - R[2] + 1), B(K.stripes[i] - 0.9, R[1] - R[2] + 4.4)], w: 1.4, c: C.mark, on: 1 });
    if (K.whiskers) for (i = -1; i <= 1; i += 2) main.push({ p: [[s1[0] - sx * 0.6, s1[1] + 0.6], [s1[0] + sx * 3.6 - sy * i * 1.5, s1[1] + sy * 3.6 + sx * i * 1.5 + 0.6]], w: 0.5, c: 'rgba(255,255,255,0.85)', on: 1 });
    main.push({ x: s1[0] + sx * K.snout[2] * 0.3 + sy * K.snout[2] * 0.26, y: s1[1] + sy * K.snout[2] * 0.3 - sx * K.snout[2] * 0.26, r: K.nose, c: K.pink ? '#e58b99' : C.edge, on: 1 });
    var ey = H(hd[0] + K.eye[0], hd[1] + K.eye[1]);
    main.push({ x: ey[0], y: ey[1], r: K.eye[2], c: C.edge, on: 1 }, { x: ey[0] + K.eye[2] * 0.35, y: ey[1] - K.eye[2] * 0.35, r: K.eye[2] * 0.36, c: '#ffffff', on: 1 });
    if (K.ears === 'flop') {                                                       /* one ear that hangs from the top of the head, and flies back in a run */
      var fl = (G.rock ? 0.9 + 0.3 * Math.sin(2 * t) : G.air ? 0.8 : G.at ? 0.12 * Math.sin(2 * t) : 0.05 * Math.sin(t)) + turn, at = H(hd[0] + K.ear[0], hd[1] + K.ear[1]);
      over.push({ x: at[0] - Math.sin(fl) * K.ear[2] * 0.42, y: at[1] + Math.cos(fl) * K.ear[2] * 0.42, r: K.ear[3] / 2, ry: K.ear[2] / 2, a: fl, c: C.mark });
    }
    if (K.mane) over.push({ p: [H(hd[0] - 1.4, hd[1] - hd[2] + 0.4), H(hd[0] + 2.2, hd[1] - hd[2] + 2)], w: 2.4, c: C.mark });   /* the forelock */
    ctx.save(); ctx.translate(x, y); ctx.scale((o.face < 0 ? -1 : 1) * k, k);
    ink(ctx, back, C.edge, lw); ink(ctx, main, C.edge, lw); ink(ctx, over, C.edge, lw * 0.85);
    ctx.restore();
  }
  return { car: car, carSide: carSide, person: person, runner: runner, animal: animal,
           kinds: { car: Object.keys(CARS), carSide: Object.keys(SIDES), animal: Object.keys(ANIMALS) },
           poses: { person: ['stand', 'walk'], runner: Object.keys(RUNNER), animal: Object.keys(GAITS) } };
})();
if (typeof module !== 'undefined') module.exports = Figure;
