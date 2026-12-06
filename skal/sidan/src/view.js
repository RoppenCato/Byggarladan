/* View: how the game looks. Everything is drawn in code from the game's state; it changes nothing in it.
   var cam = View.camera(view, state)     how the level lies on the screen: { z, x, top, bottom, w, h }. z is the zoom (at least
                                          RULES.camera.across tiles are seen across and .down tiles up and down), x the level's
                                          left edge of the picture (it follows the hero and stops at the level's ends), top and
                                          bottom where the level's first and last row are on the screen. A place in the level is at
                                          ((x - cam.x) * cam.z, cam.top + y * cam.z) on the screen.
   View.camera(view, state, lastX, dt)    the same, gliding from where the picture was a moment ago (dt 0: staying there)
   View.world(ctx, view, cam, state, info) the sky, the level and the hero; info = { time, squash }
   View.front(ctx, view, state, screen, info) the numbers and the screens on top; screen is 'start' | 'play' | 'paused' | 'over',
                                          info = { best, newBest, time, overT }
   View.buttons(view) gives the boxes a press can land on (the same boxes the drawing uses, so they never drift apart). */
var View = (function () {
  function need(name, file) { return (typeof module !== 'undefined' && typeof require === 'function') ? require(file) : (typeof window !== 'undefined' ? window[name] : null); }
  var RULES = need('RULES', './rules.js'), Draw = need('Draw', '../grund/draw.js'), Game = need('Game', './game.js');
  var C = RULES.color, X = RULES.text, T = RULES.tile;
  function buttons(view) {
    return {
      pause: { x: view.w / 2 - 30, y: 0, w: 60, h: 60 },
      again: { x: view.w / 2 - 105, y: view.h / 2 + 62, w: 210, h: 60 }
    };
  }
  function camera(view, s, last, dt) {
    var K = RULES.camera, L = s.level, z = Math.min(view.w / (K.across * T), view.h / (K.down * T));
    var w = view.w / z, h = view.h / z, lw = L.cols * T, lh = L.rows * T;
    var x = lw <= w ? (lw - w) / 2 : Math.max(0, Math.min(lw - w, s.hero.x - w * K.lead));
    if (last != null && lw > w) x = Math.max(0, Math.min(lw - w, last + (x - last) * Math.min(1, (dt || 0) * K.ease)));   /* it glides after the hero from where it was */
    var spare = view.h - lh * z;                                                 /* room the level does not need: sky above it, earth under it */
    var top = spare >= 0 ? spare * (1 - K.under) : Math.max(spare, Math.min(0, view.h * 0.6 - s.hero.y * z));   /* a level higher than the screen follows the hero up and down too */
    return { z: z, x: x, top: top, bottom: top + lh * z, w: w, h: h };
  }

  /* ---- the backdrop: one calm sky, the same for every level ---- */
  function hills(ctx, view, base, shift, high, wave, color) {
    ctx.beginPath(); ctx.moveTo(-20, view.h + 20);
    for (var x = -20; x <= view.w + 20; x += 16) ctx.lineTo(x, base - high * (0.55 + 0.3 * Math.sin((x + shift) * wave) + 0.15 * Math.sin((x + shift) * wave * 2.7 + 1)));
    ctx.lineTo(view.w + 20, view.h + 20); ctx.closePath(); ctx.fillStyle = color; ctx.fill();
  }
  function backdrop(ctx, view, cam, time) {
    var hz = cam.bottom - 2 * T * cam.z, far = cam.x * cam.z, i;                 /* the horizon: about where the ground is */
    var g = ctx.createLinearGradient(0, 0, 0, Math.max(1, hz)); g.addColorStop(0, C.sky[0]); g.addColorStop(1, C.sky[1]);
    ctx.fillStyle = g; ctx.fillRect(-20, -20, view.w + 40, view.h + 40);
    Draw.circle(ctx, view.w * 0.74, hz * 0.3, 46, 'rgba(255,241,166,0.28)'); Draw.circle(ctx, view.w * 0.74, hz * 0.3, 27, C.sun);
    ctx.globalAlpha = 0.9;
    for (i = 0; i < 6; i++) {                                                    /* clouds: they drift, and move a little with the level */
      var span = view.w + 260, cx = (((i * 173 + 60 - far * 0.08 - time * 4) % span) + span) % span - 130, cy = hz * (0.2 + 0.09 * ((i * 5) % 7)), k = 15 + (i % 3) * 5;
      Draw.circle(ctx, cx - k * 1.1, cy + k * 0.25, k * 0.75, C.cloud); Draw.circle(ctx, cx, cy - k * 0.1, k, C.cloud); Draw.circle(ctx, cx + k * 1.2, cy + k * 0.3, k * 0.7, C.cloud);
      Draw.rect(ctx, cx - k * 1.8, cy + k * 0.3, k * 3.7, k * 0.7, k * 0.35, C.cloud);
    }
    ctx.globalAlpha = 1;
    hills(ctx, view, hz + 6, far * 0.15, 92 * cam.z, 0.011 / cam.z, C.hillFar);
    hills(ctx, view, hz + 22, far * 0.3 + 300, 62 * cam.z, 0.017 / cam.z, C.hillNear);
  }

  /* ---- the level, in its own units ---- */
  function limb(ctx, x0, y0, x1, y1, color, w) {                                 /* an arm or a leg: a thick line with a dark edge */
    ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1);
    ctx.strokeStyle = C.line; ctx.lineWidth = w + 3.5; ctx.stroke(); ctx.strokeStyle = color; ctx.lineWidth = w; ctx.stroke();
  }
  function hero(ctx, s, info) {
    var h = s.hero, q = info.squash || 0, run = h.ground && Math.abs(h.vx) > 15, ph = h.x / 10, sw = run ? Math.sin(ph) : 0, lift = run ? Math.cos(ph) : 0;
    var a = [sw * 7, -Math.max(0, lift) * 5], b = [-sw * 7, -Math.max(0, -lift) * 5], hand = [2 - sw * 8, -14 - Math.abs(sw) * 2];   /* the near foot, the far foot, the hand */
    if (!h.ground && h.vy < 0) { a = [6, -7]; b = [-7, -2]; hand = [9, -35]; }   /* on the way up: knees up, arm up */
    else if (!h.ground) { a = [4, 0]; b = [-5, -4]; hand = [11, -27]; }          /* on the way down: legs out */
    if (s.goal > 0) hand = [9, -37];                                             /* at the flag: a cheer */
    if (h.blink > 0 && !s.over && Math.floor(info.time * 14) % 2 === 0) ctx.globalAlpha = 0.35;   /* just put back: it blinks */
    ctx.save(); ctx.translate(h.x, h.y); ctx.scale(h.face * (1 + q * 0.16), 1 - q * 0.16);
    limb(ctx, -3, -12, b[0] - 2, b[1] - 2.5, C.heroLegs, 6);
    limb(ctx, 3, -12, a[0] + 2, a[1] - 2.5, C.heroLegs, 6);
    Draw.rect(ctx, -9, -27, 18, 17, 6, C.hero, C.line, 2.5);
    if (hand[1] > -28) limb(ctx, 0, -22, hand[0], hand[1], C.hero, 5);
    Draw.circle(ctx, 1, -33.5, 8.5, C.heroSkin, C.line, 2.5);
    ctx.beginPath(); ctx.arc(1, -35, 9, Math.PI, 0); ctx.closePath(); ctx.fillStyle = C.heroCap; ctx.fill(); ctx.strokeStyle = C.line; ctx.lineWidth = 2.5; ctx.stroke();
    Draw.rect(ctx, 7, -37, 9, 4, 2, C.heroCap, C.line, 2);                       /* the cap's peak points the way it runs */
    Draw.circle(ctx, 5.5, -31.5, 1.8, C.line);
    if (hand[1] <= -28) limb(ctx, -7, -23, hand[0] - 21, hand[1] - 4, C.hero, 5);   /* an arm in the air goes up behind the head */
    ctx.restore(); ctx.globalAlpha = 1;
  }
  function coin(ctx, k, time) {
    var bob = Math.sin(time * 3 + k.x * 0.03) * 2.5, turn = Math.abs(Math.cos(time * 2.2 + k.x * 0.02)), r = RULES.coin.r;
    ctx.save(); ctx.translate(k.x, k.y + bob); ctx.scale(0.4 + 0.6 * turn, 1);
    Draw.circle(ctx, 0, 0, r, C.coin, C.coinEdge, 2.5); Draw.circle(ctx, 0, 0, r * 0.5, C.coinLight);
    ctx.restore();
  }
  function spikes(ctx, c, r) {
    var x = c * T, y = (r + 1) * T, P = RULES.spike, w = T / 3;
    for (var i = 0; i < 3; i++) Draw.poly(ctx, [[x + i * w + 1, y - 3], [x + i * w + w / 2, y - P.h], [x + (i + 1) * w - 1, y - 3]], C.spike, C.spikeEdge, 2);
    Draw.rect(ctx, x + 1, y - 5, T - 2, 5, 2, C.spikeBase, C.spikeEdge, 1.5);
  }
  function flag(ctx, f, time, cheer) {
    var top = f.y - 3.1 * T, sp = cheer ? 11 : 4.5, w1 = Math.sin(time * sp) * 2, w2 = Math.sin(time * sp + 1.3) * 3.5;
    Draw.rect(ctx, f.x - 9, f.y - 6, 18, 6, 3, C.earthDark, C.line, 2);
    Draw.rect(ctx, f.x - 2.5, top, 5, 3.1 * T - 4, 2, C.pole, C.line, 2);
    Draw.poly(ctx, [[f.x + 3, top + 4], [f.x + 21, top + 4 + w1], [f.x + 39, top + 4 + w2], [f.x + 39, top + 28 + w2], [f.x + 21, top + 28 + w1], [f.x + 3, top + 28]], C.flag, C.flagEdge, 2.5);
    Draw.star(ctx, f.x + 21, top + 16 + w1, 7, C.text);
    Draw.circle(ctx, f.x, top, 5, C.coin, C.line, 2);
  }
  function at(L, c, r) { return Game.tile(L, Math.max(0, Math.min(L.cols - 1, c)), r); }   /* for the drawing a level goes on past its ends, so a shake never shows a bare edge */
  function ground(ctx, L, c0, c1) {                                              /* the tiles: earth first, then the grass, then the dark edges */
    var c, r, x, y, j;
    for (r = 0; r < L.rows; r++) for (c = c0; c <= c1; c++) {
      if (at(L, c, r) !== '#') continue;
      x = c * T; y = r * T; j = (c * 7 + r * 13) % 5;
      ctx.fillStyle = C.earth; ctx.fillRect(x - 0.4, y - 0.4, T + 0.8, T + 0.8 + (r === L.rows - 1 ? 24 : 0));   /* the lowest row goes on a little under the level: a shake shows earth there, not sky */
      Draw.circle(ctx, x + 8 + j * 5, y + 18 + j * 3, 2.4, C.earthDark); Draw.circle(ctx, x + 31 - j * 4, y + 31 - j * 2, 1.7, C.earthDark);
    }
    for (r = 0; r < L.rows; r++) for (c = c0; c <= c1; c++) {
      if (at(L, c, r) !== '#' || at(L, c, r - 1) === '#') continue;
      x = c * T; y = r * T;
      for (j = 0; j < 3; j++) Draw.circle(ctx, x + 7 + j * 13, y + 9, 5, C.grass);
      ctx.fillStyle = C.grass; ctx.fillRect(x - 0.4, y, T + 0.8, 10); ctx.fillStyle = C.grassLight; ctx.fillRect(x - 0.4, y, T + 0.8, 4);
    }
    ctx.strokeStyle = C.line; ctx.lineWidth = 2.5; ctx.lineCap = 'round'; ctx.beginPath();
    for (r = 0; r < L.rows; r++) for (c = c0; c <= c1; c++) {
      if (at(L, c, r) !== '#') continue;
      x = c * T; y = r * T;
      if (at(L, c, r - 1) !== '#') { ctx.moveTo(x, y); ctx.lineTo(x + T, y); }
      if (r + 1 < L.rows && at(L, c, r + 1) !== '#') { ctx.moveTo(x, y + T); ctx.lineTo(x + T, y + T); }
      if (at(L, c - 1, r) !== '#') { ctx.moveTo(x, y); ctx.lineTo(x, y + T); }
      if (at(L, c + 1, r) !== '#') { ctx.moveTo(x + T, y); ctx.lineTo(x + T, y + T); }
    }
    ctx.stroke();
  }
  function surface(L, c) { var r = L.rows; while (r > 0 && Game.tile(L, c, r - 1) === '#') r--; return r; }   /* the row where a column's ground begins, counted from the top */
  function world(ctx, view, cam, s, info) {
    var L = s.level, c, r, i, c0 = Math.floor(cam.x / T) - 1, c1 = Math.ceil((cam.x + cam.w) / T) + 1, low = L.rows * T;
    backdrop(ctx, view, cam, info.time);
    ctx.save(); ctx.translate(-cam.x * cam.z, cam.top); ctx.scale(cam.z, cam.z);   /* from here on: the level's own units */
    for (c = Math.max(0, c0); c <= Math.min(L.cols - 1, c1); c++) {              /* a gap is a dark hole, not a floor: darker the deeper it goes */
      if (Game.tile(L, c, L.rows - 1) === '#') continue;
      var a = c, b = c; while (a > 0 && Game.tile(L, a - 1, L.rows - 1) !== '#') a--;
      while (b + 1 < L.cols && Game.tile(L, b + 1, L.rows - 1) !== '#') b++;
      var rim = Math.max(surface(L, a - 1), surface(L, b + 1)) * T, dark = ctx.createLinearGradient(0, rim, 0, Math.min(low, rim + 1.6 * T));   /* open at the top, where the lower of its two sides ends */
      dark.addColorStop(0, C.pitOpen); dark.addColorStop(1, C.pit); ctx.fillStyle = dark; ctx.fillRect(a * T, rim, (b - a + 1) * T, low - rim + 21);
      c = b;
    }
    ground(ctx, L, c0, c1);
    for (r = 0; r < L.rows; r++) for (c = c0; c <= c1; c++) if (at(L, c, r) === '^') spikes(ctx, c, r);
    if (L.flag) flag(ctx, L.flag, info.time, s.goal > 0);
    for (i = 0; i < L.coins.length; i++) if (!L.coins[i].got && L.coins[i].x > cam.x - T && L.coins[i].x < cam.x + cam.w + T) coin(ctx, L.coins[i], info.time);
    hero(ctx, s, info);
    ctx.restore();
    var room = view.h - cam.bottom;                                              /* under the level: deep earth, where the finger's controls sit */
    if (room > 1) {
      ctx.fillStyle = C.pit; ctx.fillRect(-20, cam.bottom, view.w + 40, room + 20);
      for (i = 0; i < 14 && room > 50; i++) {
        var span = view.w + 80, px = (((i * 97 - cam.x * cam.z) % span) + span) % span - 40, py = cam.bottom + 18 + ((i * 53) % 100) / 100 * (room - 40);
        Draw.rect(ctx, px, py, 14 + (i % 3) * 8, 6 + (i % 2) * 3, 3, C.deep);
      }
    }
  }

  /* ---- the numbers and the screens, in the screen's units ---- */
  function hud(ctx, view, s, screen) {
    Draw.circle(ctx, 26, 29, 12, C.coin, C.coinEdge, 2.5); Draw.circle(ctx, 26, 29, 6, C.coinLight);
    Draw.text(ctx, s.score, 46, 30, { size: 26, align: 'left', weight: 800, color: C.text, outline: C.ink });
    for (var i = 0; i < RULES.lives; i++) Draw.heart(ctx, view.w - 24 - i * 28, 29, 13, i < s.lives ? C.heart : C.heartOff, i < s.lives ? C.ink : null, 2);
    if (screen !== 'over') Draw.text(ctx, X.level + ' ' + s.level.n, view.w / 2, 66, { size: 16, weight: 800, color: C.text, outline: C.ink });
    if (screen === 'play') { var b = buttons(view).pause, cx = b.x + b.w / 2, cy = 30; Draw.circle(ctx, cx, cy, 17, 'rgba(18,40,60,0.4)'); Draw.rect(ctx, cx - 6, cy - 7, 4, 14, 1.5, C.text); Draw.rect(ctx, cx + 2, cy - 7, 4, 14, 1.5, C.text); }
  }
  function front(ctx, view, s, screen, info) {
    var cx = view.w / 2, mid = view.h / 2, cy = view.h > view.w ? view.h * 0.33 : mid, w = Math.min(view.w - 28, 340);   /* held upright: the words go in the sky, over the level */
    if (screen !== 'start') hud(ctx, view, s, screen);
    if (screen === 'start') {
      Draw.rect(ctx, cx - w / 2, cy - 122, w, 244, 22, C.panel, 'rgba(255,255,255,0.14)', 1.5);
      Draw.text(ctx, X.title, cx, cy - 78, { size: 38, weight: 800, color: C.text, max: w - 40 });
      Draw.para(ctx, X.how, cx, cy - 30, w - 48, { size: 17, color: C.soft });
      ctx.globalAlpha = 0.6 + 0.4 * Math.sin(info.time * 4); Draw.text(ctx, X.start, cx, cy + 54, { size: 22, weight: 800, color: C.coin, max: w - 40 }); ctx.globalAlpha = 1;
      if (info.best > 0) Draw.text(ctx, X.best + ' ' + info.best, cx, cy + 92, { size: 16, color: C.soft, weight: 600 });
    }
    if (screen === 'paused') {
      ctx.fillStyle = C.dim; ctx.fillRect(-20, -20, view.w + 40, view.h + 40);
      Draw.text(ctx, X.paused, cx, mid - 20, { size: 38, weight: 800, color: C.text });
      Draw.text(ctx, X.resume, cx, mid + 24, { size: 18, color: C.soft, weight: 600, max: view.w - 40 });
    }
    if (screen === 'over') {
      ctx.fillStyle = C.dim; ctx.fillRect(-20, -20, view.w + 40, view.h + 40);
      Draw.rect(ctx, cx - 140, mid - 128, 280, 268, 22, C.panel, 'rgba(255,255,255,0.14)', 1.5);
      Draw.text(ctx, X.over, cx, mid - 88, { size: 34, weight: 800, color: C.text });
      Draw.text(ctx, X.score + ' · ' + X.level + ' ' + s.level.n, cx, mid - 46, { size: 15, color: C.soft, weight: 600 });
      Draw.text(ctx, s.score, cx, mid - 8, { size: 52, weight: 800, color: C.coin });
      Draw.text(ctx, info.newBest ? X.newBest : X.best + ' ' + info.best, cx, mid + 36, { size: 16, color: info.newBest ? C.heart : C.soft, weight: 700 });
      ctx.globalAlpha = info.overT >= RULES.over.wait ? 1 : 0.35; Draw.button(ctx, buttons(view).again, X.again, { fill: C.button, color: C.buttonText, size: 21 }); ctx.globalAlpha = 1;
    }
  }
  return { camera: camera, world: world, front: front, buttons: buttons };
})();
if (typeof module !== 'undefined') module.exports = View;
