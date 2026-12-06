/* Main: the only file that touches the page. It joins the parts: the frame (Loop), the finger and keys (Input, Pad), the rules
   (Game), the look (View), the sounds, the music and what is kept (Save). The screens: start, play, paused, over.
   App is there for the AI's checks: App.screen(), App.state(), App.field() (the whole view), App.camera(), App.best(), App.begin(). */
var App = (function () {
  var cv = document.getElementById('game'), store = Save.storage(window), C = RULES.color;
  var screen = 'start', best = 0, newBest = false, overT = 0, squash = 0, camX = null, field = { x: 0, y: 0, w: 360, h: 640 }, seed = Date.now() % 2147483647;
  try { var m = /[?&]seed=(\d+)/.exec(window.location.search); if (m) seed = +m[1]; } catch (e) {}
  var state = Game.make(seed);                          /* the first level is already there, behind the start screen */

  Log.install(window, store.memory ? null : store, RULES.log);
  Log.state(function () { return screen + ' level ' + state.level.n + ' t' + state.t.toFixed(1) + ' x' + state.hero.x.toFixed(0) + ' score ' + state.score + ' lives ' + state.lives; });
  Sound.init(window); Music.init(window);
  Sound.def('hurt', [{ wave: 'square', f: [330, 120], t: 0.22, vol: 0.22 }, { wave: 'noise', f: [1500, 300], t: 0.16, vol: 0.3 }]);
  Sound.def('fall', [{ wave: 'sine', f: [620, 110], t: 0.42, vol: 0.32 }]);
  if (RULES.music.src) Music.play(RULES.music.src, { vol: RULES.music.vol, loop: true });
  Save.setup({ storage: store, key: RULES.save.key, version: RULES.save.version, migrate: {} });   /* a change to what is saved: raise the version, add the step here */
  var kept = Save.read(); if (kept && kept.best > 0) best = kept.best;
  Pad.setup({ stick: 'sideways', buttons: [{ action: 'a', label: RULES.text.jump }] });

  function begin() { state = Game.make(seed++); screen = 'play'; newBest = false; overT = 0; squash = 0; camX = null; Fx.clear(); Sound.play('tap'); }
  function finish() {
    screen = 'over'; overT = 0; Sound.play('lose');
    if (state.score > best) { best = state.score; newBest = true; Save.write({ best: best }); }
  }
  function tell(ev) {                                   /* what happened in the rules, made heard and seen; the places are the level's own */
    for (var i = 0; i < ev.length; i++) {
      var e = ev[i];
      if (e.type === 'jump') { Sound.play('jump', { vol: 0.7 }); squash = -1; Fx.burst(e.x, e.y, C.dust, 5, 55); }
      else if (e.type === 'land' && e.speed > 250) { Sound.play('step'); squash = Math.min(1, e.speed / 700); Fx.burst(e.x, e.y, C.dust, 6, 65); }
      else if (e.type === 'coin') { Sound.play('coin', { pitch: 1 + (state.coins % 5) * 0.04 }); Fx.burst(e.x, e.y, C.coin, 9, 110); Fx.word(e.x, e.y - 16, '+' + e.points, C.coin, 18); }
      else if (e.type === 'hurt') { Sound.play(e.cause === 'fall' ? 'fall' : 'hurt'); Fx.burst(e.x, e.y - 14, C.heart, 18, 200); Fx.shake(9); }
      else if (e.type === 'back') Fx.burst(e.x, e.y - 18, C.text, 8, 80);
      else if (e.type === 'goal') { Sound.play('win'); Fx.burst(e.x + 20, e.y - 100, C.flag, 14, 170); Fx.burst(e.x + 20, e.y - 100, C.coin, 10, 130); Fx.word(e.x, e.y - 140, '+' + e.points, C.text, 26); }
      else if (e.type === 'level') { Fx.clear(); squash = 0; camX = null; Fx.word(e.x + 60, e.y - 80, RULES.text.level + ' ' + e.n, C.text, 30); }
      else if (e.type === 'over') finish();
    }
  }
  function update(dt, view) {
    field.w = view.w; field.h = view.h;
    Pad.update(view);
    var taps = Input.taps(), B = View.buttons(view), i, go = Input.pressed('a') || Input.pressed('up');
    if (screen === 'start') { if (taps.length || go) begin(); }
    else if (screen === 'play') {
      var pause = Input.pressed('pause'), mx = Pad.move().x, dead = RULES.pad.dead;
      for (i = 0; i < taps.length; i++) if (Draw.hit(B.pause, taps[i].x, taps[i].y)) pause = true;
      if (pause) screen = 'paused';
      else tell(Game.step(state, dt, { x: mx > dead ? 1 : mx < -dead ? -1 : 0, jump: Pad.held('a') || Input.held('up'), press: Pad.pressed('a') || Input.pressed('up') }));
    }
    else if (screen === 'paused') { if (taps.length || go || Input.pressed('pause')) screen = 'play'; }
    else if (screen === 'over') {
      overT += dt;
      if (overT >= RULES.over.wait) { for (i = 0; i < taps.length; i++) if (Draw.hit(B.again, taps[i].x, taps[i].y, 8)) go = true; if (go) begin(); }
    }
    squash -= squash * Math.min(1, dt * 11);            /* the little squash after a landing fades */
    camX = View.camera(view, state, camX, dt).x;        /* the picture glides after the hero; a new level starts where the hero is */
    Fx.step(dt); Input.endFrame(dt);
  }
  function draw(ctx, view) {
    var o = Fx.offset(), cam = View.camera(view, state, camX, 0), info = { best: best, newBest: newBest, time: Loop.time, overT: overT, squash: squash };
    ctx.save(); ctx.translate(o.x, o.y);
    View.world(ctx, view, cam, state, info);
    ctx.save(); ctx.translate(-cam.x * cam.z, cam.top); ctx.scale(cam.z, cam.z); Fx.draw(ctx); ctx.restore();   /* sparks and words live in the level, so they stay where they happened */
    View.front(ctx, view, state, screen, info);
    ctx.restore();
    if (screen === 'play') Pad.draw(ctx, view);
  }
  document.addEventListener('visibilitychange', function () { if (document.hidden && screen === 'play') screen = 'paused'; });   /* a game left behind waits */
  Input.bind(cv, Loop.toView, function () { Sound.unlock(); Music.unlock(); });
  Loop.start(cv, update, draw, RULES.view);
  return {
    screen: function () { return screen; }, state: function () { return state; }, field: function () { return field; },
    camera: function () { return View.camera(field, state, camX, 0); }, best: function () { return best; }, begin: begin, lasting: function () { return Save.lasting(); }
  };
})();
