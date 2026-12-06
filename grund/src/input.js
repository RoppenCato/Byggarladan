/* Input: the finger, the mouse and the keys, read the same way in every game.
   Pointers (a finger and the mouse are the same thing here): Input.taps() is every press that began this frame, { id, x, y } in
   units; Input.lifts() every press that ended, with where it began and how far it moved; Input.swipes(min) the lifts that were
   a swipe, with a direction; Input.stick(reach, zone) the first held press as a stick, x and y from -1 to 1, measured from
   where it went down; Input.x, Input.y, Input.down the latest pointer.
   Keys and on-screen buttons are read through named actions: Input.held('left'), Input.pressed('a') (true the one frame it went
   down), Input.axis(). BIND is plain data. An on-screen button presses an action with Input.press('a', true).
   Input.endFrame(dt) once a frame, last in update. Input.bind(canvas, toView, onGesture) sets the page's listeners; onGesture
   runs inside every press, lift and key (the browser lets sound start only there; for a finger, only when it lifts). Nothing touches the window at load time, so it
   loads in Node: a test calls Input.point('down', 1, x, y) and Input.key('Space', true) itself. */
var Input = (function () {
  var BIND = {
    left: ['ArrowLeft', 'KeyA'], right: ['ArrowRight', 'KeyD'], up: ['ArrowUp', 'KeyW'], down: ['ArrowDown', 'KeyS'],
    a: ['Space', 'Enter', 'KeyZ'], b: ['KeyX', 'ShiftLeft', 'ShiftRight'], pause: ['Escape', 'KeyP']
  };
  var isHeld = {}, fresh = {}, byCode = {}, ptrs = {}, order = [], tapList = [], liftList = [];
  var api = { BIND: BIND, touch: false, x: 0, y: 0, down: false };
  function index() { byCode = {}; for (var a in BIND) BIND[a].forEach(function (c) { byCode[c] = a; }); }
  index();
  function press(a, isDown) { if (isDown && !isHeld[a]) fresh[a] = true; isHeld[a] = !!isDown; }
  function key(code, isDown) { var a = byCode[code]; if (!a) return false; press(a, isDown); return true; }
  function held(a) { return !!isHeld[a]; }
  function pressed(a) { return !!fresh[a]; }
  function axis() { var x = (held('right') ? 1 : 0) - (held('left') ? 1 : 0), y = (held('down') ? 1 : 0) - (held('up') ? 1 : 0), n = Math.hypot(x, y) || 1; return { x: x / n, y: y / n, moving: !!(x || y) }; }
  function point(kind, id, x, y) {
    var p = ptrs[id];
    if (kind === 'down') { if (p) return; ptrs[id] = { id: id, x: x, y: y, x0: x, y0: y, moved: 0, t: 0 }; order.push(id); tapList.push({ id: id, x: x, y: y }); }
    else if (!p) return;
    else {
      if (x != null) { p.moved = Math.max(p.moved, Math.hypot(x - p.x0, y - p.y0)); p.x = x; p.y = y; }
      if (kind !== 'move') { liftList.push({ id: id, x: p.x, y: p.y, x0: p.x0, y0: p.y0, moved: p.moved, t: p.t, cancelled: kind === 'cancel' }); delete ptrs[id]; order = order.filter(function (q) { return q !== id; }); }
    }
    if (x != null) { api.x = x; api.y = y; }
    api.down = order.length > 0;
  }
  function stick(reach, zone) {              /* zone(x0, y0) says which presses count (say, the left half); none given: any */
    for (var i = 0; i < order.length; i++) {
      var p = ptrs[order[i]]; if (zone && !zone(p.x0, p.y0)) continue;
      var dx = (p.x - p.x0) / (reach || 40), dy = (p.y - p.y0) / (reach || 40), n = Math.hypot(dx, dy);
      if (n > 1) { dx /= n; dy /= n; }
      return { active: true, x: dx, y: dy, moving: n > 0.15, x0: p.x0, y0: p.y0, px: p.x, py: p.y, id: p.id };
    }
    return { active: false, x: 0, y: 0, moving: false };
  }
  function swipes(min) {
    return liftList.filter(function (l) { return !l.cancelled && l.moved >= (min || 24); }).map(function (l) {
      var dx = l.x - l.x0, dy = l.y - l.y0; return { dir: Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'), x0: l.x0, y0: l.y0, x: l.x, y: l.y };
    });
  }
  function endFrame(dt) { fresh = {}; tapList = []; liftList = []; for (var i = 0; i < order.length; i++) ptrs[order[i]].t += dt || 0; }
  function reset() { isHeld = {}; fresh = {}; ptrs = {}; order = []; tapList = []; liftList = []; api.down = false; }
  function bind(cv, toView, onGesture) {
    var w = window, gesture = function () { if (onGesture) { try { onGesture(); } catch (e) {} } };
    cv.addEventListener('pointerdown', function (e) {
      gesture(); if (e.pointerType === 'touch') api.touch = true;
      var p = toView(e); point('down', e.pointerId, p.x, p.y);
      try { cv.setPointerCapture(e.pointerId); } catch (x) {}
      e.preventDefault();
    });
    cv.addEventListener('pointermove', function (e) { var p = toView(e); if (ptrs[e.pointerId]) point('move', e.pointerId, p.x, p.y); else { api.x = p.x; api.y = p.y; } });
    w.addEventListener('pointerup', function (e) { gesture(); var p = toView(e); point('up', e.pointerId, p.x, p.y); });   /* a finger counts as a gesture when it lifts, a mouse when it goes down */
    w.addEventListener('pointercancel', function (e) { point('cancel', e.pointerId); });
    cv.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    w.addEventListener('keydown', function (e) { gesture(); if (key(e.code, true)) e.preventDefault(); });
    w.addEventListener('keyup', function (e) { key(e.code, false); });
    w.addEventListener('blur', function () { reset(); });                     /* a key or a finger held while the window loses focus never comes up */
  }
  api.key = key; api.press = press; api.held = held; api.pressed = pressed; api.axis = axis; api.point = point; api.stick = stick;
  api.taps = function () { return tapList; }; api.lifts = function () { return liftList; }; api.swipes = swipes;
  api.pointers = function () { return order.map(function (id) { return ptrs[id]; }); };
  api.endFrame = endFrame; api.reset = reset; api.bind = bind; api.rebind = function (map) { for (var a in map) BIND[a] = map[a]; index(); };
  return api;
})();
if (typeof module !== 'undefined') module.exports = Input;
