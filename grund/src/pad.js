/* Pad: the controls on the screen for a finger, in games where something is steered. A stick (press anywhere that is not a
   button, and drag) and up to three round buttons at the bottom right. They are drawn only once a finger has been used; with
   keys the same moves come from the keyboard. A game that uses Pad asks Pad, never Input, for its moves, so finger and keys
   are one thing:  Pad.move() is { x, y, moving } with x and y from -1 to 1;  Pad.held('a');  Pad.pressed('a') (one frame).
   Pad.setup({ stick: 'free' | 'sideways' | 'none', buttons: [{ action: 'a', label: 'Hoppa' }], reach: 44 });
   Pad.update(view) first in update, before the game reads it;  Pad.draw(ctx, view) last in draw.
   Pad.boxes(view) gives the buttons' places ({ action, x, y, r }), for a test or for a game that must keep them free.
   Loads in Node: a test drives it with Input.point and Input.key. */
var Pad = (function () {
  function need(name, file) { return (typeof module !== 'undefined' && typeof require === 'function') ? require(file) : (typeof window !== 'undefined' ? window[name] : null); }
  var Input = need('Input', './input.js');
  var cfg = { stick: 'free', buttons: [], reach: 44, r: 34, color: 'rgba(255,255,255,0.22)', ink: '#ffffff' };
  var down = {}, fresh = {}, mv = { x: 0, y: 0, moving: false }, stickNow = { active: false }, last = [];
  function setup(o) { cfg.stick = 'free'; cfg.buttons = []; for (var k in o) cfg[k] = o[k]; down = {}; fresh = {}; }
  function boxes(view) {
    var out = [], r = cfg.r, spots = [[view.w - r - 22, view.h - r - 30], [view.w - r * 3 - 34, view.h - r - 18], [view.w - r - 18, view.h - r * 3 - 44]];
    for (var i = 0; i < cfg.buttons.length && i < spots.length; i++) out.push({ action: cfg.buttons[i].action, label: cfg.buttons[i].label || '', x: spots[i][0], y: spots[i][1], r: r });
    return out;
  }
  function onButton(bs, x, y) { for (var i = 0; i < bs.length; i++) if (Math.hypot(x - bs[i].x, y - bs[i].y) <= bs[i].r + 10) return bs[i]; return null; }
  function update(view) {
    var bs = boxes(view), ps = Input.pointers(), now = {}, i, b;
    for (i = 0; i < ps.length; i++) { b = onButton(bs, ps[i].x0, ps[i].y0); if (b) now[b.action] = true; }
    fresh = {}; for (i = 0; i < bs.length; i++) { var a = bs[i].action; if (now[a] && !down[a]) fresh[a] = true; down[a] = !!now[a]; }
    last = bs;
    var ax = Input.axis();
    stickNow = cfg.stick === 'none' ? { active: false, x: 0, y: 0, moving: false } : Input.stick(cfg.reach, function (x0, y0) { return !onButton(bs, x0, y0); });
    if (ax.moving) mv = cfg.stick === 'sideways' ? { x: ax.x > 0 ? 1 : ax.x < 0 ? -1 : 0, y: 0, moving: ax.x !== 0 } : { x: ax.x, y: ax.y, moving: true };   /* sideways: up or down held as well must not slow it */
    else if (stickNow.active && stickNow.moving) mv = { x: stickNow.x, y: cfg.stick === 'sideways' ? 0 : stickNow.y, moving: cfg.stick === 'sideways' ? Math.abs(stickNow.x) > 0.15 : true };
    else mv = { x: 0, y: 0, moving: false };
    if (cfg.stick === 'sideways') mv.y = 0;
    return mv;
  }
  function draw(ctx, view) {
    if (!Input.touch) return;
    var bs = last.length ? last : boxes(view), i, b;
    for (i = 0; i < bs.length; i++) {
      b = bs[i]; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fillStyle = down[b.action] ? 'rgba(255,255,255,0.42)' : cfg.color; ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 2; ctx.stroke();
      if (b.label) { ctx.font = '800 ' + (b.label.length > 5 ? 12 : 15) + 'px system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = cfg.ink; ctx.fillText(b.label, b.x, b.y + 1); }
    }
    if (cfg.stick === 'none') return;
    var cx = stickNow.active ? stickNow.x0 : 70, cy = stickNow.active ? stickNow.y0 : view.h - 78, kx = stickNow.active ? stickNow.x : 0, ky = stickNow.active && cfg.stick !== 'sideways' ? stickNow.y : 0;
    ctx.beginPath(); ctx.arc(cx, cy, cfg.reach, 0, Math.PI * 2); ctx.fillStyle = stickNow.active ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.07)'; ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,' + (stickNow.active ? 0.45 : 0.22) + ')'; ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath(); ctx.arc(cx + kx * cfg.reach, cy + ky * cfg.reach, 20, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,255,255,' + (stickNow.active ? 0.55 : 0.2) + ')'; ctx.fill();
  }
  return {
    setup: setup, update: update, draw: draw, boxes: boxes,
    move: function () { return mv; },
    held: function (a) { return !!down[a] || Input.held(a); },
    pressed: function (a) { return !!fresh[a] || Input.pressed(a); },
    stick: function () { return stickNow; }
  };
})();
if (typeof module !== 'undefined') module.exports = Pad;
