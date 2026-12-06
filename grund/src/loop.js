/* Loop: the frame. The canvas fills the window, on a phone held upright and in a wide window on a computer alike. The view is
   measured in units: the window's shorter side is always `short` units (RULES.view.short) and the longer side is whatever the
   window gives. So Loop.w and Loop.h change with the window, and a game lays itself out from them every frame.
   Loop.start(canvas, update, draw, { short: 360 }) once; then update(dt, view) and draw(ctx, view, dt), view = { w, h } in units.
   Loop.toView(pointerEvent) gives the event's place in units. dt is clamped (a tab that was hidden does not step the game an
   hour) and the frame's parts are timed for the frame log.
   ?drive=1: the page makes no frames of its own; the AI steps them with Loop.step(n), so a hidden pane still moves and a check
   can be repeated exactly. Loads in Node (nothing touches the window before start). */
var Loop = (function () {
  var cv = null, ctx = null, short = 360, last = 0, running = false, manual = false, fake = 0, tick = null, lw = 0, lh = 0, win = null;
  var api = { w: 360, h: 640, scale: 1, dpr: 1, frames: 0, time: 0, skip: false };
  function need(name, file) { return (typeof module !== 'undefined' && typeof require === 'function') ? require(file) : (typeof window !== 'undefined' ? window[name] : null); }
  var Log = need('Log', './log.js');
  function fit() {
    var dpr = Math.min(2, win.devicePixelRatio || 1), ww = Math.max(1, win.innerWidth), wh = Math.max(1, win.innerHeight);
    lw = win.innerWidth; lh = win.innerHeight;
    cv.width = Math.round(ww * dpr); cv.height = Math.round(wh * dpr); cv.style.width = ww + 'px'; cv.style.height = wh + 'px';
    api.scale = Math.min(ww, wh) / short; api.dpr = dpr; api.w = ww / api.scale; api.h = wh / api.scale;
  }
  function toView(e) { var r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * api.w, y: (e.clientY - r.top) / r.height * api.h }; }
  function runFrame(now) {
    if (win.innerWidth !== lw || win.innerHeight !== lh) fit();          /* some phone browsers change size without a resize event */
    var dt = last ? Math.min(0.1, (now - last) / 1000) : 1 / 60; last = now; api.time += dt; api.frames++;
    var view = { w: api.w, h: api.h }, t0 = win.performance.now();
    try { tick.update(dt, view); } catch (e) { if (Log) Log.err('update', e); }
    var t1 = win.performance.now();
    if (!api.skip) { var k = api.scale * api.dpr; ctx.setTransform(k, 0, 0, k, 0, 0); try { tick.draw(ctx, view, dt); } catch (e) { if (Log) Log.err('draw', e); } }
    var t2 = win.performance.now();
    if (Log) Log.frame(t2 - t0, { update: t1 - t0, draw: t2 - t1 });
  }
  function frame(now) { if (!running) return; runFrame(now); win.requestAnimationFrame(frame); }
  function start(canvas, update, draw, view) {
    win = window; cv = canvas; ctx = cv.getContext('2d'); short = (view && view.short) || 360; tick = { update: update, draw: draw };
    fit(); win.addEventListener('resize', fit);
    win.document.addEventListener('visibilitychange', function () { last = 0; });
    running = true;
    try { manual = /[?&]drive=1/.test(win.location.search); } catch (e) { manual = false; }
    if (manual) runFrame(fake); else win.requestAnimationFrame(frame);
  }
  function step(n) { for (var i = 0; i < (n || 1); i++) { fake += 1000 / 60; runFrame(fake); } return api.frames; }
  api.start = start; api.step = step; api.toView = toView; api.stop = function () { running = false; };
  api.ctx = function () { return ctx; }; api.canvas = function () { return cv; }; api.manual = function () { return manual; };
  return api;
})();
if (typeof module !== 'undefined') module.exports = Loop;
