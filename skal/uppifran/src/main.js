/* Main: the only file that touches the page. It joins the parts: the frame (Loop), the finger and keys (Input, and Pad for the
   walking), the rules (Game), the look (View), the sounds, the music and what is kept (Save). The screens: start, play, paused, over.
   App is there for the AI's checks: App.screen(), App.state(), App.field(), App.cam(), App.best(), App.begin().
   A place in the room is on the screen at field.x + x - cam.x, field.y + y - cam.y. */
var App = (function () {
  var cv = document.getElementById('game'), store = Save.storage(window);
  var state = null, screen = 'start', best = 0, newBest = false, overT = 0, bump = 0, glint = 0, field = { x: 0, y: 0, w: 360, h: 640 }, cam = { x: 0, y: 0 }, seed = Date.now() % 2147483647;
  try { var m = /[?&]seed=(\d+)/.exec(window.location.search); if (m) seed = +m[1]; } catch (e) {}

  Log.install(window, store.memory ? null : store, RULES.log);
  Log.state(function () { return screen + (state ? ' level ' + state.level + ' t' + state.t.toFixed(1) + ' score ' + state.score + ' lives ' + state.lives + ' left ' + state.things.length + ' foes ' + state.foes.length : ''); });
  Sound.init(window); Music.init(window);
  Sound.def('door', [{ wave: 'triangle', f: 659, t: 0.12, vol: 0.3 }, { wave: 'triangle', f: 880, t: 0.12, at: 0.1, vol: 0.3 }, { wave: 'triangle', f: 1319, t: 0.5, at: 0.2, vol: 0.3 }, { wave: 'sine', f: [1319, 2637], t: 0.5, at: 0.2, vol: 0.12 }]);
  Sound.def('ouch', [{ wave: 'square', f: [330, 110], t: 0.22, vol: 0.22 }, { wave: 'noise', f: [1400, 200], t: 0.18, vol: 0.3 }]);
  Sound.def('wake', [{ wave: 'sawtooth', f: [150, 260], t: 0.16, vol: 0.18 }, { wave: 'sawtooth', f: [260, 180], t: 0.2, at: 0.14, vol: 0.18 }]);
  if (RULES.music.src) Music.play(RULES.music.src, { vol: RULES.music.vol, loop: true });
  Pad.setup({ stick: 'free', buttons: [] });                                      /* a finger dragged anywhere walks; the arrows and WASD walk too */
  Save.setup({ storage: store, key: RULES.save.key, version: RULES.save.version, migrate: {} });   /* a change to what is saved: raise the version, add the step here */
  var kept = Save.read(); if (kept && kept.best > 0) best = kept.best;
  state = Game.make(seed);                                                        /* the room behind the start screen is the one the first round is played in */

  function layout(view) { var top = screen === 'start' ? 0 : RULES.hud.h; field.x = 0; field.y = top; field.w = view.w; field.h = view.h - top; }
  function begin() { state = Game.make(seed++); screen = 'play'; newBest = false; overT = 0; bump = 0; Fx.clear(); Sound.play('tap'); }
  function finish() {
    screen = 'over'; overT = 0; Sound.play('lose');
    if (state.score > best) { best = state.score; newBest = true; Save.write({ best: best }); }
  }
  function tell(ev) {                                   /* what happened in the rules, made heard and seen; the sparks live in the room, so x and y are the room's */
    for (var i = 0; i < ev.length; i++) {
      var e = ev[i];
      if (e.type === 'take') { Sound.play('coin', { pitch: 1 + Math.min(0.5, (state.total - e.left) * 0.03) }); Fx.burst(e.x, e.y, RULES.color.thing, 12, 140); Fx.word(e.x, e.y - 18, '+' + e.points, RULES.color.thing); bump = 1; }
      else if (e.type === 'open') { Sound.play('door'); Fx.burst(e.x, e.y, RULES.color.thing, 26, 240); Fx.burst(state.hero.x, state.hero.y, RULES.color.doorOpen, 14, 180); }
      else if (e.type === 'hit') { Sound.play('ouch'); Fx.burst(e.x, e.y, RULES.color.bad, 18, 220); Fx.shake(10); }
      else if (e.type === 'wake') { Sound.play('wake'); Fx.word(e.x, e.y - 24, '!', RULES.color.bad, 30); }
      else if (e.type === 'next') { Sound.play('win'); Fx.clear(); Fx.burst(e.x, e.y, RULES.color.doorOpen, 20, 200); }
      else if (e.type === 'over') finish();
    }
  }
  function update(dt, view) {
    layout(view); Pad.update(view);
    var taps = Input.taps(), B = View.buttons(view), i, go = Pad.pressed('a');
    if (screen === 'start') { if (taps.length || go) begin(); }
    else if (screen === 'play') {
      var pause = Pad.pressed('pause');
      for (i = 0; i < taps.length; i++) if (Draw.hit(B.pause, taps[i].x, taps[i].y)) { pause = true; Input.point('cancel', taps[i].id); }   /* that press is used up: it can never become a walk */
      if (pause) screen = 'paused'; else tell(Game.step(state, dt, Pad.move()));
      if (screen === 'play' && state.door.open && (glint -= dt) <= 0) { glint = 0.3; Fx.burst(state.door.x, state.door.y, RULES.color.thing, 3, 90); }   /* the open door glitters */
    }
    else if (screen === 'paused') { if (taps.length || go || Pad.pressed('pause')) screen = 'play'; }
    else if (screen === 'over') {
      overT += dt;
      if (overT >= RULES.over.wait) { for (i = 0; i < taps.length; i++) if (Draw.hit(B.again, taps[i].x, taps[i].y, 8)) go = true; if (go) begin(); }
    }
    layout(view); cam = View.camera(state, field);
    bump = Math.max(0, bump - dt * 6);
    Fx.step(dt); Input.endFrame(dt);
  }
  function sparks(ctx) { Fx.draw(ctx); }
  function draw(ctx, view) {
    var o = Fx.offset(); ctx.save(); ctx.translate(o.x, o.y);
    View.draw(ctx, view, field, state, screen, { best: best, newBest: newBest, time: Loop.time, overT: overT, cam: cam, bump: bump, sparks: sparks });
    ctx.restore();
    if (screen === 'play') Pad.draw(ctx, view);
  }
  document.addEventListener('visibilitychange', function () { if (document.hidden && screen === 'play') screen = 'paused'; });   /* a game left behind waits */
  Input.bind(cv, Loop.toView, function () { Sound.unlock(); Music.unlock(); });
  Loop.start(cv, update, draw, RULES.view);
  return { screen: function () { return screen; }, state: function () { return state; }, field: function () { return field; }, cam: function () { return cam; }, best: function () { return best; }, begin: begin, lasting: function () { return Save.lasting(); } };
})();
