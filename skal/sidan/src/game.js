/* Game: the rules of "run and jump, seen from the side", and nothing else. No page, no drawing, no sound: a state (plain data)
   and one function that moves it forward. So the rules run in Node, a bot can play them, and the same seed with the same
   presses is the same game.
   var s = Game.make(seed)             a new round on level 1 (Game.make(seed, n) starts on level n; a third argument is a
                                       level drawn by hand, see Game.read)
   var events = Game.step(s, dt, inp)  one frame: inp = { x: -1 | 0 | 1, jump: the button is held, press: it went down this frame };
                                       events say what happened ({ type: 'jump' | 'land' | 'coin' | 'hurt' | 'back' | 'goal' |
                                       'level' | 'over', x, y, ... }) for sound and effects
   Game.build(seed, n)                 level n of a seed: { n, cols, rows, tiles, coins, start, flag }. tiles is one string a row,
                                       from the top: '#' is ground, '^' is spikes, a space is air
   Game.read(['S   o  F', '########']) a level drawn by hand: also 'o' a coin, 'S' the start, 'F' the flag
   Game.tile(level, col, row)          what is in a square; outside the level's sides there is a wall
   The hero is a box: x is its middle, y its feet, y grows downwards. It runs, jumps (a short press is a low jump), takes
   coins, and reaches the flag for the next level. Spikes and falling out of the level cost a life and put it back on the last
   safe ground it stood on. The level is made from the seed out of obstacles in a row, a little longer and harder each level. */
var Game = (function () {
  function need(name, file) { return (typeof module !== 'undefined' && typeof require === 'function') ? require(file) : (typeof window !== 'undefined' ? window[name] : null); }
  var RULES = need('RULES', './rules.js'), Rng = need('Rng', '../grund/rng.js');
  var T = RULES.tile, E = 1e-6;
  function mix(pair, k) { return pair[0] + (pair[1] - pair[0]) * k; }
  function hard(n) { return Math.max(0, Math.min(1, (n - 1) / Math.max(1, RULES.level.hardAt - 1))); }   /* 0 on level 1, 1 on the hardest */
  function tile(L, c, r) { return (c < 0 || c >= L.cols) ? '#' : (r < 0 || r >= L.rows) ? ' ' : L.tiles[r].charAt(c); }

  /* ---- the level ---- */
  function read(rows, n) {
    var text = rows.slice(), cols = 0, i, c;
    for (i = 0; i < text.length; i++) cols = Math.max(cols, text[i].length);
    while (text.length < RULES.rows) text.unshift('');
    var L = { n: n || 1, cols: cols, rows: text.length, tiles: [], coins: [], start: { x: 1.5 * T, y: T }, flag: null };
    for (i = 0; i < text.length; i++) {
      var line = '';
      for (c = 0; c < cols; c++) {
        var ch = text[i].charAt(c);
        if (ch === 'o') L.coins.push({ x: (c + 0.5) * T, y: (i + 0.5) * T, got: false });
        else if (ch === 'S') L.start = { x: (c + 0.5) * T, y: (i + 1) * T };
        else if (ch === 'F') L.flag = { x: (c + 0.5) * T, y: (i + 1) * T };
        line += (ch === '#' || ch === '^') ? ch : ' ';
      }
      L.tiles.push(line);
    }
    return L;
  }
  function often(rng, table) {                                                   /* one name out of { name: how often } */
    var sum = 0, k; for (k in table) sum += table[k];
    var at = Rng.next(rng) * sum; for (k in table) { at -= table[k]; if (at < 0) return k; }
    return k;
  }
  function build(seed, n) {
    var V = RULES.level, k = hard(n), rng = Rng.seed((Math.imul(seed | 0, 0x9E3779B1) + Math.imul(n | 0, 0x85EBCA6B)) >>> 0);
    var rows = RULES.rows, cols = [], coins = [], g = V.startGround, i, q, c, w, r;
    var rest = Math.round(mix(V.rest, k)), parts = Math.round(mix(V.parts, k));
    function size(pair) { var most = mix(pair, k), whole = Math.floor(most); return Rng.int(rng, pair[0], whole + (Rng.chance(rng, most - whole) ? 1 : 0)); }   /* from the smallest up to what this level allows; the biggest comes more often level by level */
    function put(count, ground, plat, spike) { for (var j = 0; j < count; j++) cols.push({ g: ground, p: plat || 0, s: !!spike }); }   /* columns: ground this high, or a platform, or spikes on the ground */
    function coin(col, ground, up) { coins.push({ x: col * T, y: (rows - ground - up) * T, got: false }); }                             /* col counts tiles from the left and may end in .5 */
    put(V.ends, g);
    for (i = 0; i < parts; i++) {
      var kind = i === 0 ? Rng.pick(rng, ['gap', 'spikes']) : often(rng, V.often);   /* the first one always has to be jumped */
      c = cols.length;
      if (kind === 'gap') { w = size(V.gap); put(w, 0); if (Rng.chance(rng, V.coins.jump)) coin(c + w / 2, g, V.coins.high); }
      else if (kind === 'spikes') { w = size(V.spikes); put(w, g, 0, true); if (Rng.chance(rng, V.coins.jump)) coin(c + w / 2, g, V.coins.high); }
      else if (kind === 'step') {
        var up = Math.min(size(V.stepUp), V.ground[1] - g), down = Math.min(V.stepDown, g - V.ground[0]);
        if (up > 0 && (down <= 0 || Rng.chance(rng, 0.5))) g += up; else if (down > 0) g -= Rng.int(rng, 1, down);
      }
      else {                                                                     /* a bridge: a gap, a platform, a gap */
        var lift = (g < V.ground[1] && Rng.chance(rng, 0.5)) ? 1 : 0; w = Math.round(mix(V.bridge, k)) + Rng.int(rng, 0, 1);
        put(V.gap[0], 0); put(w, 0, g + lift); coin(c + V.gap[0] + w / 2, g + lift, V.coins.low); put(V.gap[0], 0);
      }
      w = rest + Rng.int(rng, 0, V.restVary); c = cols.length; put(w, g);        /* then flat ground to land on, with coins */
      var roll = Rng.next(rng), m = Math.min(3, w - 2);
      if (roll < V.coins.row) { for (q = 0; q < m; q++) coin(c + (w - m) / 2 + q + 0.5, g, V.coins.low); }
      else if (roll < V.coins.row + V.coins.lone && w >= 4) coin(c + w / 2, g, V.coins.high);
    }
    c = cols.length; put(V.ends + 1, g);
    var L = { n: n, cols: cols.length, rows: rows, tiles: [], coins: coins, start: { x: 1.5 * T, y: (rows - V.startGround) * T }, flag: { x: (c + V.ends - 1.5) * T, y: (rows - g) * T } };
    for (r = 0; r < rows; r++) {
      var line = '', high = rows - r;
      for (c = 0; c < cols.length; c++) line += (high <= cols[c].g || high === cols[c].p) ? '#' : (cols[c].s && high === cols[c].g + 1) ? '^' : ' ';
      L.tiles.push(line);
    }
    return L;
  }

  /* ---- the round ---- */
  function hero(L) { return { x: L.start.x, y: L.start.y, vx: 0, vy: 0, face: 1, ground: true, air: 0, buffer: 9, jumped: false, rise: 0, blink: 0, back: { x: L.start.x, y: L.start.y } }; }
  function make(seed, n, level) {
    var L = level || build(seed, n || 1);
    return { t: 0, seed: seed, score: 0, coins: 0, lives: RULES.lives, over: false, wait: 0, goal: 0, level: L, hero: hero(L) };
  }
  function hurt(s, ev, cause) {                                                  /* a life goes; the hero is put back on the last safe ground */
    var h = s.hero; s.lives--; ev.push({ type: 'hurt', cause: cause, x: h.x, y: Math.min(h.y, s.level.rows * T), lives: s.lives });
    if (s.lives <= 0) { s.lives = 0; s.over = true; ev.push({ type: 'over', score: s.score }); return; }
    h.x = h.back.x; h.y = h.back.y; h.vx = 0; h.vy = 0; h.face = 1; h.ground = true; h.air = 0; h.buffer = 9; h.jumped = false;
    h.blink = RULES.hurt.blink; s.wait = RULES.hurt.wait; ev.push({ type: 'back', x: h.x, y: h.y });
  }
  function solidIn(L, c0, c1, r0, r1) { for (var c = c0; c <= c1; c++) for (var r = r0; r <= r1; r++) if (tile(L, c, r) === '#') return true; return false; }
  function tick(s, dt, inp, ev) {                                                /* one small piece of a frame */
    var h = s.hero, L = s.level, R = RULES.run, J = RULES.jump, hw = RULES.hero.w / 2, hh = RULES.hero.h, c, r, i;
    s.t += dt;
    if (s.goal > 0) { s.goal -= dt; if (s.goal <= 0) { s.goal = 0; s.level = build(s.seed, L.n + 1); s.hero = hero(s.level); ev.push({ type: 'level', n: s.level.n, x: s.hero.x, y: s.hero.y }); return; } }
    if (s.wait > 0) s.wait -= dt;
    if (h.blink > 0) h.blink -= dt;
    var mine = s.wait <= 0 && s.goal <= 0, want = mine ? Math.max(-1, Math.min(1, inp.x || 0)) : 0, held = mine && !!inp.jump;

    /* sideways: towards the speed that is asked for */
    var acc = h.ground ? ((want && h.vx * want >= 0) ? R.accel : R.brake) : (want ? R.airAccel : R.airBrake), target = want * R.speed;
    if (h.vx < target) h.vx = Math.min(target, h.vx + acc * dt); else if (h.vx > target) h.vx = Math.max(target, h.vx - acc * dt);
    if (want) h.face = want > 0 ? 1 : -1;

    /* the jump: a press is remembered for `buffer` seconds, the ground for `coyote` seconds */
    h.buffer += dt;
    if (h.ground) { h.air = 0; h.jumped = false; } else h.air += dt;
    if (mine && h.buffer <= J.buffer && (h.ground || (h.air <= J.coyote && !h.jumped))) {
      h.vy = -J.speed; h.ground = false; h.jumped = true; h.rise = 0; h.buffer = 9; ev.push({ type: 'jump', x: h.x, y: h.y });
    }
    if (h.jumped && h.vy < 0) { h.rise += dt; if (!held && h.rise >= J.minTime && h.vy < -J.cut) h.vy = -J.cut; }
    h.vy = Math.min(J.maxFall, h.vy + (h.vy < 0 ? J.gravity : J.fall) * dt);

    /* move sideways, then up or down, and stop at the tiles */
    var r0 = Math.floor((h.y - hh + E) / T), r1 = Math.floor((h.y - E) / T);
    h.x += h.vx * dt;
    if (h.vx > 0) { c = Math.floor((h.x + hw - E) / T); if (solidIn(L, c, c, r0, r1)) { h.x = c * T - hw; h.vx = 0; } }
    else if (h.vx < 0) { c = Math.floor((h.x - hw + E) / T); if (solidIn(L, c, c, r0, r1)) { h.x = (c + 1) * T + hw; h.vx = 0; } }
    var c0 = Math.floor((h.x - hw + E) / T), c1 = Math.floor((h.x + hw - E) / T), was = h.ground, speed = h.vy;
    h.y += h.vy * dt; h.ground = false;
    if (h.vy >= 0) { r = Math.floor((h.y - E) / T); if (solidIn(L, c0, c1, r, r)) { h.y = r * T; h.vy = 0; h.ground = true; if (!was) ev.push({ type: 'land', x: h.x, y: h.y, speed: speed }); } }
    else { r = Math.floor((h.y - hh + E) / T); if (solidIn(L, c0, c1, r, r)) { h.y = (r + 1) * T + hh; h.vy = 0; } }

    /* coins */
    var K = RULES.coin, near = K.r + K.reach;
    for (i = 0; i < L.coins.length; i++) {
      var k = L.coins[i];
      if (!k.got && Math.abs(k.x - h.x) <= hw + near && k.y >= h.y - hh - near && k.y <= h.y + near) { k.got = true; s.coins++; s.score += RULES.score.coin; ev.push({ type: 'coin', x: k.x, y: k.y, points: RULES.score.coin }); }
    }
    if (s.goal > 0) return;                                                      /* at the flag nothing more can happen */

    /* the flag: the whole column counts, so it cannot be jumped over */
    if (L.flag && Math.abs(h.x - L.flag.x) <= hw + 6) { s.goal = RULES.goal.wait; s.score += RULES.score.level; ev.push({ type: 'goal', x: L.flag.x, y: L.flag.y, points: RULES.score.level, level: L.n }); return; }

    /* what costs a life: spikes, and falling out of the level */
    if (h.y > (L.rows + RULES.hurt.below) * T) { hurt(s, ev, 'fall'); return; }
    var P = RULES.spike;
    r0 = Math.floor((h.y - hh + E) / T); r1 = Math.floor((h.y - E) / T);
    for (c = c0; c <= c1; c++) for (r = r0; r <= r1; r++) {
      if (tile(L, c, r) === '^' && h.x + hw > c * T + P.inset && h.x - hw < (c + 1) * T - P.inset && h.y > (r + 1) * T - P.h + P.tip) { hurt(s, ev, 'spikes'); return; }
    }
    /* the last safe ground: a tile to stand on with no spikes beside it */
    if (h.ground) {
      c = Math.floor(h.x / T); r = Math.round(h.y / T);
      if (tile(L, c, r) === '#' && tile(L, c - 1, r - 1) !== '^' && tile(L, c, r - 1) !== '^' && tile(L, c + 1, r - 1) !== '^') { h.back.x = (c + 0.5) * T; h.back.y = r * T; }
    }
  }
  function step(s, dt, inp) {
    var ev = [];
    if (s.over) return ev;
    inp = inp || {};
    if (inp.press) s.hero.buffer = 0;
    var n = Math.max(1, Math.ceil(dt / RULES.tick - 1e-9)), part = dt / n;
    for (var i = 0; i < n && !s.over; i++) tick(s, part, inp, ev);
    return ev;
  }
  return { make: make, step: step, build: build, read: read, tile: tile, hard: hard, mix: mix };
})();
if (typeof module !== 'undefined') module.exports = Game;
