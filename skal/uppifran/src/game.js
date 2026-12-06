/* Game: the rules of "walk around, seen from above", and nothing else. No page, no drawing, no sound: a state (plain data) and one
   function that moves it forward. So the rules run in Node, a bot can play them, and the same seed with the same moves is the same game.
   var s = Game.make(seed, level)      a new round (level 1 when none is given): s.room, s.hero, s.things, s.foes, s.door
   var events = Game.step(s, dt, move) one frame: move is { x, y }, the way the player steers (any length: the hero has one speed);
                                       events say what happened ({ type: 'take' | 'open' | 'hit' | 'wake' | 'next' | 'over', x, y, ... })
   Game.layout(seed, level)            the room of that level as plain data: tiles (1 is wall), start, door, things, patrols, chasers
   A room of square tiles with a wall round it and blocks inside; every floor tile can be reached (flood, then mend). The hero
   picks up every thing; then the door opens, and walking into it starts the next level: a bigger room, more things, more of the
   red ones. Patrollers walk back and forth along a line that always has a free row beside it. Chasers sleep until the hero is
   near, then follow the shortest way. A touch costs a life and gives a short time of safety. Nothing dangerous is near the start.
   Places are in units, measured from the room's top left corner; a tile is RULES.tile across. */
var Game = (function () {
  function need(name, file) { return (typeof module !== 'undefined' && typeof require === 'function') ? require(file) : (typeof window !== 'undefined' ? window[name] : null); }
  var RULES = need('RULES', './rules.js'), Rng = need('Rng', '../grund/rng.js');
  var SLICE = 1 / 60;                                                             /* a frame is cut into pieces no longer than this, so a slow frame carries nothing through a wall */
  var SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  var SHAPES = [                                                                  /* the blocks, as tiles from their top left corner */
    [[0, 0]], [[0, 0], [1, 0]], [[0, 0], [0, 1]], [[0, 0], [1, 0], [2, 0]], [[0, 0], [0, 1], [0, 2]], [[0, 0], [1, 0], [0, 1], [1, 1]],
    [[0, 0], [1, 0], [0, 1]], [[0, 0], [1, 0], [1, 1]], [[0, 0], [0, 1], [1, 1]], [[1, 0], [0, 1], [1, 1]], [[0, 0], [1, 0], [2, 0], [3, 0]], [[0, 0], [0, 1], [0, 2], [0, 3]]
  ];
  function mix(pair, k) { return pair[0] + (pair[1] - pair[0]) * k; }
  function hard(level) { return Math.max(0, Math.min(1, (level - 1) / (RULES.level.hardest - 1))); }   /* 0 at level 1, 1 at the hardest */
  function count(pair, level) { return Math.round(mix(pair, hard(level))); }
  function mid(n) { return (n + 0.5) * RULES.tile; }                              /* the middle of tile number n, in units */
  function wall(room, c, r) { return c < 0 || r < 0 || c >= room.cols || r >= room.rows || room.tiles[r * room.cols + c] === 1; }
  function flood(room, c0, r0) {                                                  /* steps of walking from one tile to every other; -1 where it cannot be reached */
    var dist = [], n = room.cols * room.rows, q = [r0 * room.cols + c0], head = 0, i;
    for (i = 0; i < n; i++) dist.push(-1);
    if (wall(room, c0, r0)) return dist;
    dist[q[0]] = 0;
    while (head < q.length) {
      var k = q[head++], c = k % room.cols, r = (k - c) / room.cols;
      for (i = 0; i < 4; i++) { var cc = c + SIDES[i][0], rr = r + SIDES[i][1], kk = rr * room.cols + cc; if (!wall(room, cc, rr) && dist[kk] < 0) { dist[kk] = dist[k] + 1; q.push(kk); } }
    }
    return dist;
  }
  function mend(room, c0, r0) {                                                   /* every floor tile must be reachable: open a block beside a closed-off part, or fill the part in */
    var cols = room.cols, rows = room.rows, changed = 0;
    for (var round = 0; round < cols * rows; round++) {
      var dist = flood(room, c0, r0), lost = [], opened = false, c, r, i;
      for (r = 1; r < rows - 1; r++) for (c = 1; c < cols - 1; c++) if (!wall(room, c, r) && dist[r * cols + c] < 0) lost.push(r * cols + c);
      if (!lost.length) return changed;
      for (r = 1; r < rows - 1 && !opened; r++) for (c = 1; c < cols - 1 && !opened; c++) {
        if (!wall(room, c, r)) continue;
        var near = false, far = false;
        for (i = 0; i < 4; i++) { var cc = c + SIDES[i][0], rr = r + SIDES[i][1]; if (wall(room, cc, rr)) continue; if (dist[rr * cols + cc] >= 0) near = true; else far = true; }
        if (near && far) { room.tiles[r * cols + c] = 0; changed++; opened = true; }
      }
      if (!opened) { for (i = 0; i < lost.length; i++) room.tiles[lost[i]] = 1; changed += lost.length; }
    }
    return changed;
  }
  function spread(rng, pool, taken, apart) {                                      /* the place in the pool furthest from those taken, of ten tries; it leaves the pool */
    var at = 0, best = -1;
    for (var tries = 0; tries < 10; tries++) {
      var k = Rng.int(rng, 0, pool.length - 1), gap = 1e9;
      for (var j = 0; j < taken.length; j++) gap = Math.min(gap, Math.hypot(taken[j].c - pool[k].c, taken[j].r - pool[k].r));
      if (gap > best) { best = gap; at = k; }
      if (gap >= apart) break;
    }
    return pool.splice(at, 1)[0];
  }
  function layout(seed, level) {
    var R = RULES.room, D = RULES.danger, P = RULES.patrol, H = RULES.chase, rng = Rng.seed((Math.imul(seed | 0, 73856093) ^ Math.imul(level | 0, 19349663)) >>> 0);
    var cols = count(R.cols, level), rows = count(R.rows, level), room = { cols: cols, rows: rows, tiles: [] }, c, r, i, k, tries;
    for (r = 0; r < rows; r++) for (c = 0; c < cols; c++) room.tiles.push(c === 0 || r === 0 || c === cols - 1 || r === rows - 1 ? 1 : 0);
    var start = { c: Rng.int(rng, 3, cols - 4), r: Rng.int(rng, 3, rows - 4) };
    function far(c1, r1) { return Math.hypot(c1 - start.c, r1 - start.r); }        /* squares from the start, as the crow flies */

    /* the door: a tile in the wall round the room, away from the start; the floor in front of it is kept free */
    var spots = [];
    for (c = 2; c < cols - 2; c++) { spots.push({ c: c, r: 0, fc: c, fr: 1 }); spots.push({ c: c, r: rows - 1, fc: c, fr: rows - 2 }); }
    for (r = 2; r < rows - 2; r++) { spots.push({ c: 0, r: r, fc: 1, fr: r }); spots.push({ c: cols - 1, r: r, fc: cols - 2, fr: r }); }
    var good = spots.filter(function (p) { return far(p.c, p.r) >= RULES.door.away; });
    var door = good.length ? Rng.pick(rng, good) : spots.reduce(function (a, b) { return far(b.c, b.r) > far(a.c, a.r) ? b : a; });

    /* the blocks: shapes dropped at random; one never touches another, so the floor between them stays open */
    var own = [], want = Math.round((cols - 2) * (rows - 2) * R.blocks), made = 0, id = 0;
    for (i = 0; i < cols * rows; i++) own.push(0);
    function free(c1, r1) {
      if (c1 < 1 || r1 < 1 || c1 > cols - 2 || r1 > rows - 2) return false;
      if (Math.abs(c1 - start.c) <= R.clear && Math.abs(r1 - start.r) <= R.clear) return false;
      if (Math.abs(c1 - door.fc) <= 1 && Math.abs(r1 - door.fr) <= 1) return false;
      for (var dr = -1; dr <= 1; dr++) for (var dc = -1; dc <= 1; dc++) if (own[(r1 + dr) * cols + c1 + dc]) return false;
      return true;
    }
    for (tries = 0; tries < want * 40 && made < want; tries++) {
      var shape = Rng.pick(rng, SHAPES), bc = Rng.int(rng, 1, cols - 2), br = Rng.int(rng, 1, rows - 2), fits = true;
      for (i = 0; i < shape.length && fits; i++) fits = free(bc + shape[i][0], br + shape[i][1]);
      if (!fits) continue;
      id++;
      for (i = 0; i < shape.length; i++) { k = (br + shape[i][1]) * cols + bc + shape[i][0]; own[k] = id; room.tiles[k] = 1; made++; }
    }
    var mended = mend(room, start.c, start.r), dist = flood(room, start.c, start.r);

    /* the things to pick up: on floor that can be reached, not on the start, spread out */
    var things = [], pool = [], n = count(RULES.thing.count, level);
    for (r = 1; r < rows - 1; r++) for (c = 1; c < cols - 1; c++) if (dist[r * cols + c] >= 2) pool.push({ c: c, r: r });
    for (i = 0; i < n && pool.length; i++) things.push(spread(rng, pool, things, RULES.thing.apart));

    /* the patrollers: a straight line of floor, away from the start, apart from the other lines, with a whole free row beside it
       (so there is always a way past) */
    var patrols = [], lineAt = [], wantP = count(P.count, level);
    for (i = 0; i < cols * rows; i++) lineAt.push(0);
    function lineFits(c1, r1, dc, dr, len) {
      var sideA = true, sideB = true;
      for (var j = 0; j < len; j++) {
        var lc = c1 + dc * j, lr = r1 + dr * j;
        if (wall(room, lc, lr) || far(lc, lr) < D.away || (lc === door.fc && lr === door.fr)) return false;
        for (var er = -1; er <= 1; er++) for (var ec = -1; ec <= 1; ec++) if (lineAt[(lr + er) * cols + lc + ec]) return false;
        if (wall(room, lc - dr, lr - dc)) sideA = false;
        if (wall(room, lc + dr, lr + dc)) sideB = false;
      }
      return sideA || sideB;
    }
    for (tries = 0; tries < wantP * 80 && patrols.length < wantP; tries++) {
      var len = Rng.int(rng, P.len[0], P.len[1]), flat = Rng.chance(rng, 0.5), pc = Rng.int(rng, 1, cols - 2), pr = Rng.int(rng, 1, rows - 2), dc = flat ? 1 : 0, dr = flat ? 0 : 1, back = Rng.chance(rng, 0.5);
      if (!lineFits(pc, pr, dc, dr, len)) continue;
      for (i = 0; i < len; i++) lineAt[(pr + dr * i) * cols + pc + dc * i] = 1;
      patrols.push({ c0: pc, r0: pr, c1: pc + dc * (len - 1), r1: pr + dr * (len - 1), back: back });
    }

    /* the chasers: asleep, further from the start than they can sense, apart from each other */
    var chasers = [], homes = [], wantC = level < H.fromLevel ? 0 : Math.min(H.max, 1 + Math.floor((level - H.fromLevel) / H.every));
    for (r = 1; r < rows - 1; r++) for (c = 1; c < cols - 1; c++) if (dist[r * cols + c] >= H.sees + 2 && far(c, r) >= D.away && !lineAt[r * cols + c]) homes.push({ c: c, r: r });
    for (i = 0; i < wantC && homes.length; i++) chasers.push(spread(rng, homes, chasers, H.apart));
    return { cols: cols, rows: rows, tiles: room.tiles, start: start, door: door, things: things, patrols: patrols, chasers: chasers, mended: mended };
  }
  function enter(s, level) {                                                      /* the state becomes that level's room; score, lives and the time of safety go along */
    var L = layout(s.seed, level), i, p;
    s.level = level; s.levelT = 0; s.flow = null;
    s.room = { cols: L.cols, rows: L.rows, tiles: L.tiles };
    s.hero = { x: mid(L.start.c), y: mid(L.start.r), r: RULES.hero.r, face: Math.PI / 2, walk: 0, moving: false };
    s.door = { c: L.door.c, r: L.door.r, x: mid(L.door.c), y: mid(L.door.r), fx: mid(L.door.fc), fy: mid(L.door.fr), open: false, openT: 0 };
    s.things = []; s.foes = [];
    for (i = 0; i < L.things.length; i++) s.things.push({ id: ++s.id, x: mid(L.things[i].c), y: mid(L.things[i].r), r: RULES.thing.r });
    s.total = s.things.length;
    for (i = 0; i < L.patrols.length; i++) {
      p = L.patrols[i];
      var ax = mid(p.c0), ay = mid(p.r0), bx = mid(p.c1), by = mid(p.r1), n = Math.hypot(bx - ax, by - ay) || 1, way = p.back ? -1 : 1;
      s.foes.push({ id: ++s.id, kind: 'patrol', x: p.back ? bx : ax, y: p.back ? by : ay, r: RULES.patrol.r, ax: ax, ay: ay, bx: bx, by: by, toB: !p.back, dx: (bx - ax) / n * way, dy: (by - ay) / n * way, roll: 0 });
    }
    for (i = 0; i < L.chasers.length; i++) s.foes.push({ id: ++s.id, kind: 'chase', x: mid(L.chasers[i].c), y: mid(L.chasers[i].r), r: RULES.chase.r, awake: false, rest: 0, dx: 0, dy: 1 });
  }
  function make(seed, level) {
    var s = { seed: seed, level: 0, levelT: 0, t: 0, score: 0, lives: RULES.lives, safe: 0, over: false, id: 0, total: 0, room: null, hero: null, door: null, things: [], foes: [], flow: null };
    enter(s, level || 1);
    return s;
  }
  function gap(room, x, y) {                                                      /* how far a point is from the nearest wall, among the tiles round it */
    var T = RULES.tile, c = Math.floor(x / T), r = Math.floor(y / T), best = 1e9;
    for (var rr = r - 1; rr <= r + 1; rr++) for (var cc = c - 1; cc <= c + 1; cc++) {
      if (!wall(room, cc, rr)) continue;
      best = Math.min(best, Math.hypot(x - Math.max(cc * T, Math.min(x, cc * T + T)), y - Math.max(rr * T, Math.min(y, rr * T + T))));
    }
    return best;
  }
  function pushOut(room, p, rad) {                                                /* a circle moved out of the walls it went into, the deepest first: that is what makes it slide along them */
    var T = RULES.tile;
    for (var pass = 0; pass < 6; pass++) {
      var c = Math.floor(p.x / T), r = Math.floor(p.y / T), deep = 1e-9, px = 0, py = 0;
      for (var rr = r - 1; rr <= r + 1; rr++) for (var cc = c - 1; cc <= c + 1; cc++) {
        if (!wall(room, cc, rr)) continue;
        var dx = p.x - Math.max(cc * T, Math.min(p.x, cc * T + T)), dy = p.y - Math.max(rr * T, Math.min(p.y, rr * T + T)), d = Math.hypot(dx, dy);
        if (d < 1e-9) return false;                                               /* its middle is inside a wall: there is no way to say which side is out */
        if (rad - d > deep) { deep = rad - d; px = dx / d * deep; py = dy / d * deep; }
      }
      if (!px && !py) return true;
      p.x += px; p.y += py;
    }
    return gap(room, p.x, p.y) >= rad - 1e-6;
  }
  function walk(s, h, move) {
    var he = s.hero, x = (move && move.x) || 0, y = (move && move.y) || 0, n = Math.hypot(x, y);
    he.moving = n > 0.01;
    if (!he.moving) return;
    var v = RULES.hero.speed * h, p = { x: he.x + x / n * v, y: he.y + y / n * v };   /* one speed whatever the length of the move: a slanted walk is not faster */
    he.face = Math.atan2(y, x);
    if (!pushOut(s.room, p, he.r)) return;                                        /* no free place that way: it stays where it is */
    he.walk += Math.hypot(p.x - he.x, p.y - he.y); he.x = p.x; he.y = p.y;
  }
  function take(s, ev) {
    var he = s.hero, i, it;
    for (i = s.things.length - 1; i >= 0; i--) {
      it = s.things[i];
      if (Math.hypot(it.x - he.x, it.y - he.y) > he.r + it.r + RULES.thing.reach) continue;
      s.things.splice(i, 1); s.score += RULES.score.thing;
      ev.push({ type: 'take', x: it.x, y: it.y, points: RULES.score.thing, left: s.things.length });
    }
    if (!s.door.open && !s.things.length) { s.door.open = true; s.door.openT = 0; ev.push({ type: 'open', x: s.door.x, y: s.door.y }); }
  }
  function atDoor(s) {                                                            /* the hero is up against the door's tile */
    var T = RULES.tile, d = s.door, he = s.hero;
    return Math.hypot(he.x - Math.max(d.c * T, Math.min(he.x, d.c * T + T)), he.y - Math.max(d.r * T, Math.min(he.y, d.r * T + T))) <= he.r + RULES.door.reach;
  }
  function flowTo(s) {                                                            /* steps of walking from the hero's tile to every tile; worked out again only when the hero changes tile */
    var T = RULES.tile, c = Math.floor(s.hero.x / T), r = Math.floor(s.hero.y / T), k = r * s.room.cols + c;
    if (!s.flow || s.flow.at !== k) s.flow = { at: k, dist: flood(s.room, c, r) };
    return s.flow.dist;
  }
  function follow(s, f, v) {                                                      /* a chaser goes tile by tile down the shortest way, along the middle of the tiles, and straight at the hero in the last one */
    var T = RULES.tile, room = s.room, dist = flowTo(s), c = Math.floor(f.x / T), r = Math.floor(f.y / T), here = dist[r * room.cols + c], tx = s.hero.x, ty = s.hero.y, i, off, m;
    if (here < 0) return;
    if (here > 0) {
      var least = here, bc = c, br = r;
      for (i = 0; i < 4; i++) { var cc = c + SIDES[i][0], rr = r + SIDES[i][1], d = wall(room, cc, rr) ? -1 : dist[rr * room.cols + cc]; if (d >= 0 && d < least) { least = d; bc = cc; br = rr; } }
      tx = mid(bc); ty = mid(br);
      if (bc !== c) { off = mid(r) - f.y; m = Math.max(-v, Math.min(v, off)); f.y += m; v -= Math.abs(m); ty = f.y; }   /* first onto the tile's middle line, then along it */
      else { off = mid(c) - f.x; m = Math.max(-v, Math.min(v, off)); f.x += m; v -= Math.abs(m); tx = f.x; }
    }
    var dx = tx - f.x, dy = ty - f.y, n = Math.hypot(dx, dy);
    if (n > 1e-6) { var go = Math.min(v, n); f.x += dx / n * go; f.y += dy / n * go; f.dx = dx / n; f.dy = dy / n; }
  }
  function foes(s, h, ev) {
    var k = hard(s.level), H = RULES.chase, i, f;
    for (i = 0; i < s.foes.length; i++) {
      f = s.foes[i];
      if (f.kind === 'patrol') {
        var tx = f.toB ? f.bx : f.ax, ty = f.toB ? f.by : f.ay, dx = tx - f.x, dy = ty - f.y, n = Math.hypot(dx, dy), v = mix(RULES.patrol.speed, k) * h;
        if (n <= v) { f.x = tx; f.y = ty; f.toB = !f.toB; f.roll += n; }
        else { f.x += dx / n * v; f.y += dy / n * v; f.dx = dx / n; f.dy = dy / n; f.roll += v; }
      } else {
        var d = flowTo(s)[Math.floor(f.y / RULES.tile) * s.room.cols + Math.floor(f.x / RULES.tile)];
        if (!f.awake && d >= 0 && d <= H.sees) { f.awake = true; ev.push({ type: 'wake', x: f.x, y: f.y }); }
        else if (f.awake && d > H.loses) f.awake = false;
        if (f.rest > 0) f.rest = Math.max(0, f.rest - h);
        else if (f.awake) follow(s, f, mix(H.speed, k) * h);
      }
    }
  }
  function hits(s, ev) {
    var he = s.hero, i, f;
    if (s.safe > 0) return;
    for (i = 0; i < s.foes.length; i++) {
      f = s.foes[i];
      if (Math.hypot(f.x - he.x, f.y - he.y) >= (he.r + f.r) * RULES.danger.touch) continue;
      s.lives--; s.safe = RULES.hero.safe;
      if (f.kind === 'chase') f.rest = RULES.chase.rest;                           /* the one that hit stands still a while, so the hero can get away */
      ev.push({ type: 'hit', x: he.x, y: he.y, kind: f.kind, lives: s.lives });
      if (s.lives <= 0) { s.lives = 0; s.over = true; ev.push({ type: 'over', score: s.score, level: s.level }); }
      return;
    }
  }
  function slice(s, h, move, ev) {                                                /* one short piece of a frame; true when a new level began */
    s.t += h; s.levelT += h; if (s.safe > 0) s.safe = Math.max(0, s.safe - h);
    if (s.door.open) s.door.openT += h;
    walk(s, h, move);
    take(s, ev);
    if (s.door.open && atDoor(s)) { enter(s, s.level + 1); ev.push({ type: 'next', level: s.level, x: s.hero.x, y: s.hero.y }); return true; }
    foes(s, h, ev);
    hits(s, ev);
    return false;
  }
  function step(s, dt, move) {
    var ev = [];
    if (s.over) return ev;
    var n = Math.max(1, Math.ceil(dt / SLICE - 1e-9)), h = dt / n;
    for (var i = 0; i < n && !s.over; i++) if (slice(s, h, move, ev)) break;      /* a new room: the rest of the frame is dropped */
    return ev;
  }
  return { make: make, step: step, layout: layout, flood: flood, mend: mend, wall: wall, gap: gap, mid: mid, hard: hard, mix: mix, count: count };
})();
if (typeof module !== 'undefined') module.exports = Game;
