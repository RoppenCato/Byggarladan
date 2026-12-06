/* View: how the game looks. Everything is drawn in code from the game's state; it changes nothing in it.
   View.draw(ctx, view, field, state, screen, info): view is the whole window in units, field the play field's box inside it,
   screen is 'start' | 'play' | 'paused' | 'over', info = { best, newBest, time, overT }.
   View.buttons(field) gives the boxes a press can land on (the same boxes the drawing uses, so they never drift apart). */
var View = (function () {
  function need(name, file) { return (typeof module !== 'undefined' && typeof require === 'function') ? require(file) : (typeof window !== 'undefined' ? window[name] : null); }
  var RULES = need('RULES', './rules.js'), Draw = need('Draw', '../grund/draw.js');
  var C = RULES.color, T = RULES.text;
  function buttons(f) {
    return {
      pause: { x: f.x + f.w / 2 - 20, y: f.y + 8, w: 40, h: 40 },
      again: { x: f.x + f.w / 2 - 105, y: f.y + f.h / 2 + 62, w: 210, h: 56 }
    };
  }
  function backdrop(ctx, view, f) {
    Draw.clear(ctx, view, C.side);
    var g = ctx.createLinearGradient(0, f.y, 0, f.y + f.h); g.addColorStop(0, C.sky[0]); g.addColorStop(1, C.sky[1]);
    ctx.fillStyle = g; ctx.fillRect(f.x, f.y, f.w, f.h);
    for (var i = 0; i < 26; i++) {                                               /* small fixed dots: a sky, the same every frame */
      var px = f.x + ((i * 97) % 101) / 101 * f.w, py = f.y + ((i * 57) % 89) / 89 * (f.h - 60);
      Draw.circle(ctx, px, py, 0.8 + (i % 3) * 0.5, 'rgba(255,255,255,' + (0.18 + (i % 4) * 0.07) + ')');
    }
    var gy = f.y + f.h - RULES.field.ground;
    ctx.fillStyle = C.ground; ctx.fillRect(f.x, gy, f.w, RULES.field.ground); ctx.fillStyle = C.groundEdge; ctx.fillRect(f.x, gy, f.w, 3);
  }
  function thing(ctx, it, f, time) {
    var x = f.x + it.x, y = f.y + it.y, turn = (it.id * 1.7) + time * (it.id % 2 ? 1.1 : -1.1);
    if (it.kind === 'good') {
      Draw.circle(ctx, x, y, it.r * 1.05, 'rgba(255,210,63,0.16)');
      Draw.star(ctx, x, y, it.r, C.good, 5, turn, C.goodEdge, 2.5);
      Draw.circle(ctx, x - it.r * 0.18, y - it.r * 0.2, it.r * 0.13, 'rgba(255,255,255,0.75)');
    } else {
      Draw.star(ctx, x, y, it.r, C.bad, 10, turn, C.badEdge, 2.5);
      Draw.circle(ctx, x, y, it.r * 0.5, C.badEdge);
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 3.5; ctx.lineCap = 'round'; var k = it.r * 0.2;
      ctx.beginPath(); ctx.moveTo(x - k, y - k); ctx.lineTo(x + k, y + k); ctx.moveTo(x + k, y - k); ctx.lineTo(x - k, y + k); ctx.stroke();
    }
  }
  function hud(ctx, f, s, screen) {
    Draw.star(ctx, f.x + 26, f.y + 28, 13, C.good, 5, 0, C.goodEdge, 2);
    Draw.text(ctx, s ? s.score : 0, f.x + 46, f.y + 29, { size: 26, align: 'left', weight: 800, color: C.text, outline: 'rgba(0,0,0,0.35)' });
    for (var i = 0; i < RULES.lives; i++) Draw.heart(ctx, f.x + f.w - 24 - i * 28, f.y + 29, 13, s && i < s.lives ? C.heart : C.heartOff);
    if (screen === 'play') { var b = buttons(f).pause, cx = b.x + b.w / 2, cy = b.y + b.h / 2; Draw.circle(ctx, cx, cy, 15, 'rgba(255,255,255,0.14)'); Draw.rect(ctx, cx - 6, cy - 7, 4, 14, 1.5, C.text); Draw.rect(ctx, cx + 2, cy - 7, 4, 14, 1.5, C.text); }
  }
  function draw(ctx, view, f, s, screen, info) {
    var cx = f.x + f.w / 2, cy = f.y + f.h / 2, i;
    backdrop(ctx, view, f);
    ctx.save(); ctx.beginPath(); ctx.rect(f.x, f.y, f.w, f.h); ctx.clip();
    if (s) for (i = 0; i < s.items.length; i++) thing(ctx, s.items[i], f, info.time);
    ctx.restore();
    if (screen !== 'start') hud(ctx, f, s, screen);
    if (screen === 'start') {
      var low = f.h < 520;                                                         /* a low, wide window: a smaller star, so nothing is cut */
      Draw.star(ctx, cx, cy - (low ? 124 : 150), low ? 24 : 44, C.good, 5, Math.sin(info.time * 1.4) * 0.25, C.goodEdge, 3);
      Draw.text(ctx, T.title, cx, cy - 70, { size: 40, weight: 800, color: C.text, max: f.w - 36, outline: 'rgba(0,0,0,0.35)' });
      Draw.para(ctx, T.how, cx, cy - 14, f.w - 56, { size: 17, color: C.soft });
      ctx.globalAlpha = 0.6 + 0.4 * Math.sin(info.time * 4); Draw.text(ctx, T.start, cx, cy + 96, { size: 22, weight: 800, color: C.good, max: f.w - 40 }); ctx.globalAlpha = 1;
      if (info.best > 0) Draw.text(ctx, T.best + ' ' + info.best, cx, cy + 140, { size: 16, color: C.soft, weight: 600 });
    }
    if (screen === 'paused') {
      ctx.fillStyle = 'rgba(10,10,30,0.6)'; ctx.fillRect(f.x, f.y, f.w, f.h);
      Draw.text(ctx, T.paused, cx, cy - 20, { size: 38, weight: 800, color: C.text });
      Draw.text(ctx, T.resume, cx, cy + 24, { size: 18, color: C.soft, weight: 600, max: f.w - 40 });
    }
    if (screen === 'over') {
      ctx.fillStyle = 'rgba(10,10,30,0.45)'; ctx.fillRect(f.x, f.y, f.w, f.h);
      Draw.rect(ctx, cx - 140, cy - 128, 280, 268, 22, C.panel, 'rgba(255,255,255,0.12)', 1.5);
      Draw.text(ctx, T.over, cx, cy - 88, { size: 34, weight: 800, color: C.text });
      Draw.text(ctx, T.score, cx, cy - 46, { size: 15, color: C.soft, weight: 600 });
      Draw.text(ctx, s ? s.score : 0, cx, cy - 8, { size: 52, weight: 800, color: C.good });
      Draw.text(ctx, info.newBest ? T.newBest : T.best + ' ' + info.best, cx, cy + 36, { size: 16, color: info.newBest ? C.heart : C.soft, weight: 700 });
      ctx.globalAlpha = info.overT >= RULES.over.wait ? 1 : 0.35; Draw.button(ctx, buttons(f).again, T.again, { fill: C.button, color: C.buttonText, size: 21 }); ctx.globalAlpha = 1;
    }
  }
  return { draw: draw, buttons: buttons };
})();
if (typeof module !== 'undefined') module.exports = View;
