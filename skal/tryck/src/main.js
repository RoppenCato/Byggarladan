/* Main: the only file that touches the page. It joins the parts: the frame (Loop), the finger and keys (Input), the rules
   (Game), the look (View), the sounds, the music and what is kept (Save). The screens: start, play, paused, over.
   App is there for the AI's checks: App.screen(), App.state(), App.field(), App.best(), App.begin(). */
var App = (function () {
  var cv = document.getElementById('game'), store = Save.storage(window), F = RULES.field;
  var state = null, screen = 'start', best = 0, newBest = false, overT = 0, field = { x: 0, y: 0, w: 360, h: 640 }, seed = Date.now() % 2147483647;
  try { var m = /[?&]seed=(\d+)/.exec(window.location.search); if (m) seed = +m[1]; } catch (e) {}

  Log.install(window, store.memory ? null : store, RULES.log);
  Log.state(function () { return screen + (state ? ' t' + state.t.toFixed(1) + ' score ' + state.score + ' lives ' + state.lives + ' things ' + state.items.length : ''); });
  Sound.init(window); Music.init(window);
  if (RULES.music.src) Music.play(RULES.music.src, { vol: RULES.music.vol, loop: true });
  Save.setup({ storage: store, key: RULES.save.key, version: RULES.save.version, migrate: {} });   /* a change to what is saved: raise the version, add the step here */
  var kept = Save.read(); if (kept && kept.best > 0) best = kept.best;

  function layout(view) { field.w = Math.min(view.w, F.maxW); field.h = view.h; field.x = (view.w - field.w) / 2; field.y = 0; }
  function playH() { return field.h - F.ground; }
  function begin() { state = Game.make(seed++, field.w, playH()); screen = 'play'; newBest = false; overT = 0; Fx.clear(); Sound.play('tap'); }
  function finish() {
    screen = 'over'; overT = 0; Sound.play('lose');
    if (state.score > best) { best = state.score; newBest = true; Save.write({ best: best }); }
  }
  function tell(ev) {                                   /* what happened in the rules, made heard and seen */
    for (var i = 0; i < ev.length; i++) {
      var e = ev[i], x = field.x + e.x, y = field.y + e.y;
      if (e.type === 'catch') { Sound.play('pling', { pitch: 1 + Math.min(0.6, (state.streak % RULES.score.streakEvery) * 0.05) }); Fx.burst(x, y, RULES.color.good, 12, 150); Fx.word(x, y - 18, '+' + e.points, RULES.color.good); }
      else if (e.type === 'streak') { Sound.play('win'); Fx.word(x, y - 46, '+' + e.points, '#ffffff', 28); }
      else if (e.type === 'bad') { Sound.play('boom'); Fx.burst(x, y, RULES.color.bad, 18, 220); Fx.shake(9); }
      else if (e.type === 'miss') { Sound.play('miss'); Fx.burst(x, y, RULES.color.heart, 8, 90); Fx.shake(5); }
      else if (e.type === 'over') finish();
    }
  }
  function update(dt, view) {
    layout(view);
    var taps = Input.taps(), B = View.buttons(field), i, go = Input.pressed('a');
    if (screen === 'start') { if (taps.length || go) begin(); }
    else if (screen === 'play') {
      Game.resize(state, field.w, playH());
      var mine = [], pause = Input.pressed('pause');
      for (i = 0; i < taps.length; i++) { if (Draw.hit(B.pause, taps[i].x, taps[i].y)) pause = true; else mine.push({ x: taps[i].x - field.x, y: taps[i].y - field.y }); }
      if (pause) screen = 'paused'; else tell(Game.step(state, dt, mine));
    }
    else if (screen === 'paused') { if (taps.length || go || Input.pressed('pause')) screen = 'play'; }
    else if (screen === 'over') {
      overT += dt;
      if (overT >= RULES.over.wait) { for (i = 0; i < taps.length; i++) if (Draw.hit(B.again, taps[i].x, taps[i].y, 8)) go = true; if (go) begin(); }
    }
    Fx.step(dt); Input.endFrame(dt);
  }
  function draw(ctx, view) {
    var o = Fx.offset(); ctx.save(); ctx.translate(o.x, o.y);
    View.draw(ctx, view, field, state, screen, { best: best, newBest: newBest, time: Loop.time, overT: overT });
    Fx.draw(ctx); ctx.restore();
  }
  document.addEventListener('visibilitychange', function () { if (document.hidden && screen === 'play') screen = 'paused'; });   /* a game left behind waits */
  Input.bind(cv, Loop.toView, function () { Sound.unlock(); Music.unlock(); });
  Loop.start(cv, update, draw, RULES.view);
  return { screen: function () { return screen; }, state: function () { return state; }, field: function () { return field; }, best: function () { return best; }, begin: begin, lasting: function () { return Save.lasting(); } };
})();
