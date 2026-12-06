/* Main: the only file that touches the page. It joins the parts: the frame (Loop), the finger and keys (Input), the rules
   (Game), the look (View), the sounds, the music and what is kept (Save). The screens: start, play, paused, over (a board done).
   A card is picked with a press, or with the arrow keys and Space. The fewest moves on each level is kept.
   App is there for the AI's checks: App.screen(), App.state(), App.boxes(), App.best(), App.begin(level). */
var App = (function () {
  var cv = document.getElementById('game'), store = Save.storage(window);
  var state = null, screen = 'start', level = 1, bests = {}, newBest = false, overT = 0, cursor = -1, lastView = { w: 360, h: 640 }, seed = Date.now() % 2147483647;
  try { var m = /[?&]seed=(\d+)/.exec(window.location.search); if (m) seed = +m[1]; } catch (e) {}

  Log.install(window, store.memory ? null : store, RULES.log);
  Log.state(function () { return screen + (state ? ' level ' + state.level + ' moves ' + state.moves + ' found ' + state.found + '/' + state.pairs : ''); });
  Sound.init(window); Music.init(window);
  Sound.def('flip', [{ wave: 'triangle', f: [420, 620], t: 0.07, vol: 0.3 }]);
  Sound.def('back', [{ wave: 'triangle', f: [360, 250], t: 0.09, vol: 0.2 }]);
  if (RULES.music.src) Music.play(RULES.music.src, { vol: RULES.music.vol, loop: true });
  Save.setup({ storage: store, key: RULES.save.key, version: RULES.save.version, migrate: {} });   /* a change to what is saved: raise the version, add the step here */
  var kept = Save.read(); if (kept && kept.best) bests = kept.best;

  function begin(lv) { level = lv || 1; state = Game.make(seed++, level); screen = 'play'; newBest = false; overT = 0; cursor = -1; View.reset(); Fx.clear(); Sound.play('tap'); }
  function finish() {
    screen = 'over'; overT = 0; Sound.play('win');
    var old = bests[state.level]; if (!old || state.moves < old) { bests[state.level] = state.moves; newBest = !!old; Save.write({ best: bests }); }   /* the first time there is nothing to beat */
  }
  function mid(b) { return { x: b.x + b.w / 2, y: b.y + b.h / 2 }; }
  function tell(ev, bx) {                                /* what happened in the rules, made heard and seen */
    for (var i = 0; i < ev.length; i++) {
      var e = ev[i], p = bx[e.card] ? mid(bx[e.card]) : null, q = e.other != null && bx[e.other] ? mid(bx[e.other]) : null;
      if (e.type === 'flip') Sound.play('flip');
      else if (e.type === 'match') { Sound.play('pling', { pitch: 1 + Math.min(0.5, e.found * 0.04) }); View.pop(e.card); View.pop(e.other); Fx.burst(p.x, p.y, RULES.color.gold, 10, 140); Fx.burst(q.x, q.y, RULES.color.gold, 10, 140); }
      else if (e.type === 'nomatch') Sound.play('back');
      else if (e.type === 'done') finish();
    }
  }
  function moveCursor(bx) {                              /* the arrow keys walk a frame over the cards; Space picks */
    var n = state.cards.length, cols = bx.cols, dx = (Input.pressed('right') ? 1 : 0) - (Input.pressed('left') ? 1 : 0), dy = (Input.pressed('down') ? 1 : 0) - (Input.pressed('up') ? 1 : 0);
    if (!dx && !dy) return;
    if (cursor < 0) { cursor = 0; return; }
    var col = cursor % cols, row = Math.floor(cursor / cols);
    col = Math.max(0, Math.min(cols - 1, col + dx)); row = Math.max(0, Math.min(bx.rows - 1, row + dy)); cursor = Math.min(n - 1, row * cols + col);
  }
  function update(dt, view) {
    lastView = view;
    var taps = Input.taps(), B = View.buttons(view), i, go = Input.pressed('a');
    if (screen === 'start') { if (taps.length || go) begin(1); }
    else if (screen === 'play') {
      var bx = View.boxes(view, state), picks = [], pause = Input.pressed('pause');
      moveCursor(bx);
      for (i = 0; i < taps.length; i++) {
        if (Draw.hit(B.pause, taps[i].x, taps[i].y)) { pause = true; continue; }
        for (var c = 0; c < bx.length; c++) if (Draw.hit(bx[c], taps[i].x, taps[i].y, RULES.board.gap / 2)) { picks.push(c); cursor = -1; break; }
      }
      if (go && cursor >= 0) picks.push(cursor); else if (go && cursor < 0) cursor = 0;
      if (pause) screen = 'paused'; else tell(Game.step(state, dt, picks), bx);
    }
    else if (screen === 'paused') { if (taps.length || go || Input.pressed('pause')) screen = 'play'; }
    else if (screen === 'over') {
      overT += dt;
      if (overT >= RULES.over.wait) { for (i = 0; i < taps.length; i++) if (Draw.hit(B.next, taps[i].x, taps[i].y, 8)) go = true; if (go) begin(level + 1); }
    }
    View.step(dt, state); Fx.step(dt); Input.endFrame(dt);
  }
  function draw(ctx, view) {
    View.draw(ctx, view, state, screen, { best: state ? bests[state.level] || 0 : 0, newBest: newBest, time: Loop.time, overT: overT, cursor: cursor });
    Fx.draw(ctx);
  }
  document.addEventListener('visibilitychange', function () { if (document.hidden && screen === 'play') screen = 'paused'; });   /* a game left behind waits */
  Input.bind(cv, Loop.toView, function () { Sound.unlock(); Music.unlock(); });
  Loop.start(cv, update, draw, RULES.view);
  return {
    screen: function () { return screen; }, state: function () { return state; }, best: function () { return bests; }, begin: begin,
    boxes: function () { return state ? View.boxes(lastView, state) : []; }, field: function () { return { x: 0, y: 0, w: lastView.w, h: lastView.h }; }, lasting: function () { return Save.lasting(); }
  };
})();
