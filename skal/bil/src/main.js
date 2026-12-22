/* Main: the only file that touches the page. It joins the parts: the frame (Loop), the finger and keys (Input, Pad), the rules
   (Game), the look (View), the sounds, the music and what is kept (Save). The screens: start, play, paused, over.
   App is there for the AI's checks: App.screen(), App.state(), App.field(), App.camera(), App.engine() (what the engine's sound was last asked: pitch, open, vol),
   App.best(), App.seed(), App.begin(). */
var App = (function () {
  var cv = document.getElementById('game'), store = Save.storage(window), T = RULES.text, K = RULES.color;
  var state = null, screen = 'start', seed = RULES.track.seed, bests = {}, newBest = false, overT = 0, tyreT = 0, pull = 0, lifted = 0, engT = 0, field = { x: 0, y: 0, w: 360, h: 640 };
  try { var m = /[?&]seed=(\d+)/.exec(window.location.search); if (m) seed = +m[1]; } catch (e) {}

  Log.install(window, store.memory ? null : store, RULES.log);
  Log.state(function () { return screen + (state ? ' ' + state.phase + ' t' + state.t.toFixed(1) + ' lap ' + state.lap + ' gate ' + state.next + ' speed ' + state.car.speed.toFixed(0) + (state.car.onRoad ? '' : ' grass') : ''); });
  Sound.init(window); Music.init(window);
  Sound.def('count', [{ wave: 'square', f: 440, t: 0.16, vol: 0.2 }]);                                       /* the countdown's beeps, and the long one that says go */
  Sound.def('go', [{ wave: 'square', f: 880, t: 0.5, vol: 0.2 }, { wave: 'sine', f: 1320, t: 0.5, vol: 0.12 }]);
  Sound.def('gate', [{ wave: 'sine', f: 1175, t: 0.09, vol: 0.2 }]);                                         /* a checkpoint passed */
  Sound.def('lap', [{ wave: 'triangle', f: 784, t: 0.12, vol: 0.3 }, { wave: 'triangle', f: 1175, t: 0.26, at: 0.1, vol: 0.3 }]);
  Sound.def('skid', [{ wave: 'noise', f: [3200, 1800], t: 0.2, vol: 0.09 }]);                                /* tyres sliding on the road: soft, played again and again while it lasts */
  Sound.def('grass', [{ wave: 'noise', f: [520, 240], t: 0.24, vol: 0.14 }]);                                /* wheels on the grass */
  if (RULES.music.src) Music.play(RULES.music.src, { vol: RULES.music.vol, loop: true });
  Save.setup({ storage: store, key: RULES.save.key, version: RULES.save.version, migrate: {} });   /* a change to what is saved: raise the version, add the step here */
  var kept = Save.read(); if (kept && kept.best) bests = kept.best;                                 /* the best time of each track driven, by its seed */
  Pad.setup({ stick: 'sideways', reach: RULES.pad.reach, buttons: [{ action: 'a', label: T.gas }, { action: 'b', label: T.brake }] });
  state = Game.make(seed);                                                                          /* the track and the car wait behind the start screen */

  function begin() { state = Game.make(seed); screen = 'play'; newBest = false; overT = 0; pull = 0; lifted = 0; Fx.clear(); View.reset(); Sound.play('tap'); }
  function another() { seed++; begin(); }                                                           /* the next track */
  function finish() {
    var p = View.at(field, state.car.x, state.car.y);
    screen = 'over'; overT = 0; Sound.play('win'); Fx.burst(p.x, p.y, K.gold, 26, 260); Fx.burst(p.x, p.y, K.text, 14, 170);
    if (Game.better(state.total, bests[seed])) { bests[seed] = state.total; newBest = true; Save.write({ best: bests }); }   /* the lower time is the better one */
  }
  function tell(ev) {                                   /* what happened in the rules, made heard and seen */
    for (var i = 0; i < ev.length; i++) {
      var e = ev[i], p = View.at(field, state.car.x, state.car.y);
      if (e.type === 'count') Sound.play('count');
      else if (e.type === 'go') Sound.play('go');
      else if (e.type === 'gate') Sound.play('gate');
      else if (e.type === 'lap') { Sound.play('lap'); Fx.word(p.x, p.y - 38, View.clock(e.time), e.best && e.lap > 1 ? K.gold : K.text, 24); }
      else if (e.type === 'grass') { Sound.play('grass'); if (e.speed > RULES.fx.shake) Fx.shake(5); }
      else if (e.type === 'missed') Sound.play('miss');
      else if (e.type === 'back') { Sound.play('jump'); Fx.word(field.w / 2, field.h * 0.36, T.back, K.text, 20); }
      else if (e.type === 'finish') finish();
    }
  }
  function tyres(dt) {                                  /* a soft squeal while the car slides or brakes hard, a rumble while it is on the grass */
    var c = state.car, F = RULES.fx; tyreT -= dt; if (tyreT > 0 || state.phase !== 'race') return;
    if (!c.onRoad && Math.abs(c.speed) > F.dust) { Sound.play('grass', { vol: 0.7 }); tyreT = 0.2; }
    else if (c.onRoad && (Math.abs(c.slip) > F.skid || (c.brake && c.speed > F.brakeMark))) { Sound.play('skid', { pitch: 0.9 + Math.random() * 0.2 }); tyreT = 0.16; }
  }
  function engine(dt, gas) {                            /* the engine, heard while the game is on: its note follows the revs, it opens up with the gas and falls back when the foot lifts.
                                                           The recipe is MrDriver's (Robin has heard that one); a paused or finished game stops asking, and the hum fades by itself */
    var E = RULES.engine, R = E[E.kind]; if (!E.vol || !R) return;
    var v = Math.abs(state.car.speed), rev = Game.revs(state.car.speed); engT += dt; pull += ((gas ? 1 : 0) - pull) * Math.min(1, dt * 8);
    lifted = !gas && v > 12 ? lifted + dt : 0; var coast = Math.min(1, lifted / 0.6);
    var waver = 1 + 0.012 * Math.sin(engT * 5.3) + 0.009 * Math.sin(engT * 2.1 + 1.3) + 0.006 * Math.sin(engT * 11.7);            /* it never holds one note */
    Sound.keep(E.kind, { pitch: (R[0] + (R[1] - R[0]) * rev) * waver * (1 - 0.06 * coast), open: rev * (0.5 + pull * 0.5) * (1 - 0.35 * coast), vol: E.vol * Game.heard(state.car.speed) * (0.45 + 0.35 * rev + 0.3 * pull) * (1 - 0.3 * coast) });
  }
  function update(dt, view) {
    field.w = view.w; field.h = view.h; Pad.update(view);
    var taps = Input.taps(), B = View.buttons(view), go = Input.pressed('a') || Input.pressed('up'), i;
    if (screen === 'start') { if (taps.length || go) begin(); }
    else if (screen === 'play') {
      var pause = Input.pressed('pause'), turn = Pad.move().x;
      for (i = 0; i < taps.length; i++) if (Draw.hit(B.pause, taps[i].x, taps[i].y, 8)) pause = true;
      if (Input.axis().moving && turn) turn = turn > 0 ? 1 : -1;                  /* keys steer all or nothing (Pad shortens a sideways key while the gas key is held too) */
      if (pause) screen = 'paused';
      else { var gas = Pad.held('a') || Input.held('up'); tell(Game.step(state, dt, { steer: turn, gas: gas, brake: Pad.held('b') || Input.held('down') })); tyres(dt); engine(dt, gas); }
    }
    else if (screen === 'paused') { if (taps.length || go || Input.pressed('pause')) screen = 'play'; }
    else if (screen === 'over') {
      overT += dt; Game.step(state, dt, null);                                    /* the car rolls to a stop behind the result */
      if (overT >= RULES.over.wait) {
        var again = Input.pressed('a'), more = Input.pressed('b');                /* not the gas key: a foot still pumping it must not throw the result away */
        for (i = 0; i < taps.length; i++) { if (Draw.hit(B.again, taps[i].x, taps[i].y, 4)) again = true; else if (Draw.hit(B.next, taps[i].x, taps[i].y, 4)) more = true; }
        if (more) another(); else if (again) begin();
      }
    }
    View.step(state, view, screen, dt); Fx.step(dt); Input.endFrame(dt);
  }
  function draw(ctx, view) {
    var o = Fx.offset(); ctx.save(); ctx.translate(o.x, o.y);
    View.draw(ctx, view, state, screen, { best: bests[seed] || 0, newBest: newBest, time: Loop.time, overT: overT, seed: seed });
    Fx.draw(ctx); ctx.restore();
    if (screen === 'play') Pad.draw(ctx, view);
  }
  document.addEventListener('visibilitychange', function () { if (document.hidden && screen === 'play') screen = 'paused'; });   /* a game left behind waits */
  Input.bind(cv, Loop.toView, function () { Sound.unlock(); Music.unlock(); });
  Loop.start(cv, update, draw, RULES.view);
  return {
    screen: function () { return screen; }, state: function () { return state; }, field: function () { return field; }, camera: View.camera, engine: function () { return Sound.kept[RULES.engine.kind] || null; },
    best: function () { return bests[seed] || 0; }, seed: function () { return seed; }, begin: begin, another: another, lasting: function () { return Save.lasting(); }
  };
})();
