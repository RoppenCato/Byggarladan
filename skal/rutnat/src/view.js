/* View: how the board looks. Everything is drawn in code from the game's state; it changes nothing in it.
   View.draw(ctx, view, state, screen, info): screen is 'start' | 'play' | 'paused' | 'over', info = { best, newBest, time, overT, cursor }.
   View.boxes(view, state) gives every card's box, in the cards' order; View.buttons(view) the boxes a press can land on. The
   drawing and the presses use the same boxes, so they never drift apart.
   View.step(dt, state) turns the cards a little each frame (the look of a card turning; the rules already know the answer).
   SYMBOLS is the pictures on the cards: each has its own shape and its own colour, so they can be told apart by either. */
var View = (function () {
  function need(name, file) { return (typeof module !== 'undefined' && typeof require === 'function') ? require(file) : (typeof window !== 'undefined' ? window[name] : null); }
  var RULES = need('RULES', './rules.js'), Draw = need('Draw', '../grund/draw.js'), Game = need('Game', './game.js');
  var C = RULES.color, T = RULES.text, B = RULES.board, turn = [], pop = [];
  var INK = 'rgba(0,0,0,0.55)';
  var SYMBOLS = [
    function (ctx, x, y, r) { Draw.circle(ctx, x, y, r * 0.86, '#e5484d', INK, 2); },
    function (ctx, x, y, r) { Draw.rect(ctx, x - r * 0.78, y - r * 0.78, r * 1.56, r * 1.56, r * 0.18, '#3b82f6', INK, 2); },
    function (ctx, x, y, r) { Draw.poly(ctx, [[x, y - r * 0.9], [x + r * 0.92, y + r * 0.74], [x - r * 0.92, y + r * 0.74]], '#22a565', INK, 2); },
    function (ctx, x, y, r) { Draw.star(ctx, x, y + r * 0.04, r, '#f5b700', 5, 0, INK, 2); },
    function (ctx, x, y, r) { Draw.heart(ctx, x, y + r * 0.12, r * 1.25, '#ec4899', INK, 2); },
    function (ctx, x, y, r) { Draw.poly(ctx, [[x, y - r], [x + r * 0.72, y], [x, y + r], [x - r * 0.72, y]], '#8b5cf6', INK, 2); },
    function (ctx, x, y, r) { var a = r * 0.3, b = r * 0.9; Draw.poly(ctx, [[x - a, y - b], [x + a, y - b], [x + a, y - a], [x + b, y - a], [x + b, y + a], [x + a, y + a], [x + a, y + b], [x - a, y + b], [x - a, y + a], [x - b, y + a], [x - b, y - a], [x - a, y - a]], '#f97316', INK, 2); },
    function (ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, r * 0.9, Math.PI * 0.35, Math.PI * 1.65); ctx.arc(x + r * 0.5, y, r * 0.72, Math.PI * 1.42, Math.PI * 0.58, true); ctx.closePath(); ctx.fillStyle = '#1e3a8a'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.lineJoin = 'round'; ctx.stroke(); },
    function (ctx, x, y, r) { ctx.beginPath(); ctx.moveTo(x, y - r); ctx.bezierCurveTo(x + r * 1.1, y + r * 0.1, x + r * 0.7, y + r * 0.95, x, y + r * 0.95); ctx.bezierCurveTo(x - r * 0.7, y + r * 0.95, x - r * 1.1, y + r * 0.1, x, y - r); ctx.closePath(); ctx.fillStyle = '#06b6d4'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.lineJoin = 'round'; ctx.stroke(); },
    function (ctx, x, y, r) { var p = []; for (var i = 0; i < 6; i++) p.push([x + Math.cos(i * Math.PI / 3) * r * 0.92, y + Math.sin(i * Math.PI / 3) * r * 0.92]); Draw.poly(ctx, p, '#92400e', INK, 2); },
    function (ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, r * 0.62, 0, Math.PI * 2); ctx.strokeStyle = INK; ctx.lineWidth = r * 0.5 + 3; ctx.stroke(); ctx.strokeStyle = '#0d9488'; ctx.lineWidth = r * 0.5; ctx.stroke(); },
    function (ctx, x, y, r) { Draw.poly(ctx, [[x + r * 0.2, y - r], [x - r * 0.62, y + r * 0.12], [x - r * 0.05, y + r * 0.12], [x - r * 0.25, y + r], [x + r * 0.62, y - r * 0.2], [x + r * 0.05, y - r * 0.2]], '#65a30d', INK, 2); }
  ];
  function area(view) { return { x: 0, y: B.top, w: view.w, h: view.h - B.top }; }
  function boxes(view, s) {
    var a = area(view), n = s.cards.length, g = Game.grid(n, a.w, a.h), cw = g.w, ch = g.h, out = [];
    var gw = g.cols * cw + (g.cols - 1) * B.gap, gh = g.rows * ch + (g.rows - 1) * B.gap, x0 = a.x + (a.w - gw) / 2, y0 = a.y + (a.h - gh) / 2;
    for (var i = 0; i < n; i++) out.push({ x: x0 + (i % g.cols) * (cw + B.gap), y: y0 + Math.floor(i / g.cols) * (ch + B.gap), w: cw, h: ch });
    out.cols = g.cols; out.rows = g.rows;
    return out;
  }
  function buttons(view) {
    return { pause: { x: view.w / 2 - 20, y: 8, w: 40, h: 40 }, next: { x: view.w / 2 - 105, y: view.h / 2 + 62, w: 210, h: 56 } };
  }
  function reset() { turn = []; pop = []; }
  function step(dt, s) {
    if (!s) return;
    if (turn.length !== s.cards.length) { turn = []; pop = []; for (var j = 0; j < s.cards.length; j++) { turn.push(0); pop.push(0); } }
    for (var i = 0; i < s.cards.length; i++) {
      var want = s.cards[i].up || s.cards[i].done ? 1 : 0, k = dt / RULES.flipTime;
      turn[i] = want > turn[i] ? Math.min(want, turn[i] + k) : Math.max(want, turn[i] - k);
      pop[i] = Math.max(0, pop[i] - dt * 2.5);
    }
  }
  function card(ctx, b, c, i, time) {
    var k = turn[i] || 0, wide = Math.abs(1 - 2 * k), up = k > 0.5, grow = 1 + (pop[i] || 0) * 0.14;
    var w = Math.max(1, b.w * wide * grow), h = b.h * grow, x = b.x + b.w / 2 - w / 2, y = b.y + b.h / 2 - h / 2, r = Math.min(b.w, b.h) * 0.14;
    Draw.rect(ctx, x, y + 3, w, h, r, 'rgba(0,0,0,0.25)');
    if (up) {
      if (c.done) ctx.globalAlpha = 0.5 + (pop[i] || 0) * 0.5;
      Draw.rect(ctx, x, y, w, h, r, C.face, C.faceEdge, 2);
      ctx.save(); ctx.translate(b.x + b.w / 2, b.y + b.h / 2); ctx.scale(wide * grow, grow); SYMBOLS[c.sym % SYMBOLS.length](ctx, 0, 0, Math.min(b.w, b.h) * 0.3); ctx.restore();
      ctx.globalAlpha = 1;
    } else {
      Draw.rect(ctx, x, y, w, h, r, C.back, C.backEdge, 2);
      ctx.save(); ctx.translate(b.x + b.w / 2, b.y + b.h / 2); ctx.scale(wide, 1); var d = Math.min(b.w, b.h) * 0.24; Draw.poly(ctx, [[0, -d], [d, 0], [0, d], [-d, 0]], null, C.backMark, 3); Draw.circle(ctx, 0, 0, d * 0.28, C.backMark); ctx.restore();
    }
  }
  function hud(ctx, view, s, screen) {
    Draw.text(ctx, T.level + ' ' + s.level, 14, 18, { size: 13, align: 'left', color: C.soft, weight: 700 });
    Draw.text(ctx, T.moves + ' ' + s.moves, 14, 38, { size: 22, align: 'left', color: C.text, weight: 800 });
    Draw.text(ctx, T.pairs, view.w - 14, 18, { size: 13, align: 'right', color: C.soft, weight: 700 });
    Draw.text(ctx, s.found + ' / ' + s.pairs, view.w - 14, 38, { size: 22, align: 'right', color: C.text, weight: 800 });
    if (screen === 'play') { var p = buttons(view).pause, cx = p.x + p.w / 2, cy = p.y + p.h / 2; Draw.circle(ctx, cx, cy, 15, 'rgba(255,255,255,0.14)'); Draw.rect(ctx, cx - 6, cy - 7, 4, 14, 1.5, C.text); Draw.rect(ctx, cx + 2, cy - 7, 4, 14, 1.5, C.text); }
  }
  function draw(ctx, view, s, screen, info) {
    var cx = view.w / 2, cy = view.h / 2, i, g = ctx.createLinearGradient(0, 0, 0, view.h);
    g.addColorStop(0, C.table[0]); g.addColorStop(1, C.table[1]); ctx.fillStyle = g; ctx.fillRect(0, 0, view.w, view.h);
    if (s && screen !== 'start') {
      var bx = boxes(view, s);
      for (i = 0; i < s.cards.length; i++) card(ctx, bx[i], s.cards[i], i, info.time);
      if (info.cursor >= 0 && bx[info.cursor] && screen === 'play') { var q = bx[info.cursor]; Draw.rect(ctx, q.x - 4, q.y - 4, q.w + 8, q.h + 8, Math.min(q.w, q.h) * 0.16, null, C.cursor, 3); }
      hud(ctx, view, s, screen);
    }
    if (screen === 'start') {
      var low = view.h < 520, size = low ? 30 : 46, top = cy - (low ? 138 : 190);
      for (i = 0; i < 3; i++) { var bx0 = cx + (i - 1) * (size * 1.35) - size / 2; Draw.rect(ctx, bx0, top + 3, size, size * 1.2, 7, 'rgba(0,0,0,0.25)'); Draw.rect(ctx, bx0, top, size, size * 1.2, 7, i === 1 ? C.back : C.face, i === 1 ? C.backEdge : C.faceEdge, 2); if (i !== 1) SYMBOLS[3](ctx, bx0 + size / 2, top + size * 0.6, size * 0.3); }
      Draw.text(ctx, T.title, cx, cy - 62, { size: 40, weight: 800, color: C.text, max: view.w - 36, outline: 'rgba(0,0,0,0.35)' });
      Draw.para(ctx, T.how, cx, cy - 10, Math.min(view.w - 56, 420), { size: 17, color: C.soft });
      ctx.globalAlpha = 0.6 + 0.4 * Math.sin(info.time * 4); Draw.text(ctx, T.start, cx, cy + 96, { size: 22, weight: 800, color: C.gold, max: view.w - 40 }); ctx.globalAlpha = 1;
    }
    if (screen === 'paused') {
      ctx.fillStyle = 'rgba(5,20,21,0.72)'; ctx.fillRect(0, 0, view.w, view.h);
      Draw.text(ctx, T.paused, cx, cy - 20, { size: 38, weight: 800, color: C.text });
      Draw.text(ctx, T.resume, cx, cy + 24, { size: 18, color: C.soft, weight: 600, max: view.w - 40 });
    }
    if (screen === 'over') {
      ctx.fillStyle = 'rgba(5,20,21,0.5)'; ctx.fillRect(0, 0, view.w, view.h);
      Draw.rect(ctx, cx - 140, cy - 128, 280, 268, 22, C.panel, 'rgba(255,255,255,0.14)', 1.5);
      Draw.text(ctx, T.done, cx, cy - 88, { size: 34, weight: 800, color: C.text });
      Draw.text(ctx, T.level + ' ' + s.level + ' · ' + T.moves.toLowerCase(), cx, cy - 46, { size: 15, color: C.soft, weight: 600 });
      Draw.text(ctx, s.moves, cx, cy - 8, { size: 52, weight: 800, color: C.gold });
      Draw.text(ctx, info.newBest ? T.newBest : T.best + ' ' + info.best, cx, cy + 36, { size: 16, color: info.newBest ? '#ff8fa3' : C.soft, weight: 700 });
      ctx.globalAlpha = info.overT >= RULES.over.wait ? 1 : 0.35; Draw.button(ctx, buttons(view).next, T.next, { fill: C.button, color: C.buttonText, size: 21 }); ctx.globalAlpha = 1;
    }
  }
  return { draw: draw, boxes: boxes, buttons: buttons, step: step, reset: reset, pop: function (i) { pop[i] = 1; }, SYMBOLS: SYMBOLS };
})();
if (typeof module !== 'undefined') module.exports = View;
