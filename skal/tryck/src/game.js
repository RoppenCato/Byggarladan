/* Game: the rules of "press and catch", and nothing else. No page, no drawing, no sound: a state (plain data) and one function
   that moves it forward. So the rules run in Node, a bot can play them, and the same seed with the same presses is the same game.
   var s = Game.make(seed, w, h)       a new round on a field w wide and h high (h is down to the ground)
   var events = Game.step(s, dt, taps) one frame: taps are [{ x, y }] in the field's own units; events say what happened
                                       ({ type: 'catch' | 'streak' | 'bad' | 'miss' | 'over', x, y, ... }) for sound and effects
   Game.resize(s, w, h)                the window changed: the things keep their place in proportion
   Things fall. A good one pressed gives a point; a good one that reaches the ground costs a life; a bad one pressed costs a
   life; a bad one that reaches the ground is nothing. It gets faster and thicker until RULES.item.rampTime. */
var Game = (function () {
  function need(name, file) { return (typeof module !== 'undefined' && typeof require === 'function') ? require(file) : (typeof window !== 'undefined' ? window[name] : null); }
  var RULES = need('RULES', './rules.js'), Rng = need('Rng', '../grund/rng.js');
  function make(seed, w, h) { return { t: 0, score: 0, lives: RULES.lives, streak: 0, caught: 0, missed: 0, items: [], next: 0.5, id: 0, over: false, w: w, h: h, rng: Rng.seed(seed) }; }
  function mix(pair, k) { return pair[0] + (pair[1] - pair[0]) * k; }
  function hard(s) { return Math.min(1, s.t / RULES.item.rampTime); }           /* 0 at the start, 1 at the hardest */
  function resize(s, w, h) {
    if (w === s.w && h === s.h) return;
    for (var i = 0; i < s.items.length; i++) { s.items[i].x *= w / s.w; s.items[i].y *= h / s.h; }
    s.w = w; s.h = h;
  }
  function spawn(s) {
    var I = RULES.item, k = hard(s), lo = I.r + 6, hi = s.w - I.r - 6, best = lo, bestGap = -1;
    for (var tries = 0; tries < 8; tries++) {                                    /* the place furthest from the others, of eight tries */
      var x = Rng.range(s.rng, lo, hi), gap = 1e9;
      for (var i = 0; i < s.items.length; i++) gap = Math.min(gap, Math.abs(s.items[i].x - x));
      if (gap > bestGap) { bestGap = gap; best = x; }
      if (gap >= I.r * I.apart) break;
    }
    var bad = s.t > I.badAfter && Rng.chance(s.rng, mix(I.badShare, k));
    s.items.push({ id: ++s.id, kind: bad ? 'bad' : 'good', x: best, y: -I.r, vy: mix(I.fall, k) * (1 + Rng.range(s.rng, -I.vary, I.vary)), r: I.r, age: 0 });
  }
  function hitBy(s, tx, ty) {                                                    /* the thing nearest the finger, within reach */
    var found = -1, foundD = 1e9;
    for (var i = 0; i < s.items.length; i++) { var it = s.items[i], d = Math.hypot(it.x - tx, it.y - ty); if (d <= it.r + RULES.item.reach && d < foundD) { foundD = d; found = i; } }
    return found;
  }
  function step(s, dt, taps) {
    var ev = [], i, it;
    if (s.over) return ev;
    s.t += dt;
    for (i = 0; taps && i < taps.length && s.lives > 0; i++) {                    /* the presses first: the player pressed what the last frame showed */
      var n = hitBy(s, taps[i].x, taps[i].y); if (n < 0) continue;
      it = s.items.splice(n, 1)[0];
      if (it.kind === 'good') {
        s.score += RULES.score.good; s.streak++; s.caught++; ev.push({ type: 'catch', x: it.x, y: it.y, points: RULES.score.good });
        if (s.streak % RULES.score.streakEvery === 0) { s.score += RULES.score.streakBonus; ev.push({ type: 'streak', x: it.x, y: it.y, points: RULES.score.streakBonus, streak: s.streak }); }
      } else { s.lives--; s.streak = 0; ev.push({ type: 'bad', x: it.x, y: it.y }); }
    }
    for (i = s.items.length - 1; i >= 0; i--) {
      it = s.items[i]; it.y += it.vy * dt; it.age += dt;
      if (it.y + it.r < s.h) continue;
      s.items.splice(i, 1);
      if (it.kind === 'good') { s.lives--; s.streak = 0; s.missed++; ev.push({ type: 'miss', x: it.x, y: s.h }); }
    }
    s.next -= dt;
    while (s.next <= 0) { spawn(s); s.next += mix(RULES.item.every, hard(s)); }
    if (s.lives <= 0) { s.lives = 0; s.over = true; ev.push({ type: 'over', score: s.score }); }
    return ev;
  }
  return { make: make, step: step, resize: resize, hard: hard, mix: mix };
})();
if (typeof module !== 'undefined') module.exports = Game;
