// The rules of walk around, seen from above, played by bots in Node. It prints labelled values; a line that starts with !! is a
// fault (tests/run.js then fails the run). Read the values too: a number that looks odd is worth a look even when no line is marked.
// The base (finger, keys, pad, save, sound) has its own tests in tests/grund.js.
const RULES = require('../src/rules.js'), Game = require('../src/game.js'), View = require('../src/view.js'), Rng = require('../grund/rng.js');
const DT = 1 / 60, T = RULES.tile, SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]], LEVELS = 8, SEEDS = 40;
function say(label, value, ok, why) { console.log((ok ? '   ' : '!! ') + label + ': ' + value + (ok ? '' : '   <- ' + why)); }
const tileAt = (room, x, y) => Math.floor(y / T) * room.cols + Math.floor(x / T);
const toSeg = (px, py, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, n = dx * dx + dy * dy, k = n ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / n)) : 0; return Math.hypot(px - ax - dx * k, py - ay - dy * k); };
function play(seed, bot, o) {               // o: { level, seconds, toLevel, dt }: plays until the time is out, the round is over or toLevel is reached
  const s = Game.make(seed, o.level || 1), n = { take: 0, open: 0, hit: 0, wake: 0, next: 0, over: 0 }; let foeGap = 1e9;
  while (!s.over && s.t < o.seconds && s.level < (o.toLevel || 1e9)) {
    Game.step(s, o.dt || DT, bot(s)).forEach(e => { n[e.type]++; });
    for (const f of s.foes) foeGap = Math.min(foeGap, Game.gap(s.room, f.x, f.y) - f.r);
  }
  return { s, n, foeGap };
}
const still = () => ({ x: 0, y: 0 });
function way(room, from, wanted, shut) {    // a search over the tiles: the tiles to walk, one by one, from `from` to the nearest wanted tile, never through a shut one
  const prev = new Map([[from, -1]]), q = [from];
  for (let h = 0; h < q.length; h++) {
    let k = q[h];
    if (wanted.has(k)) { const path = []; while (k !== from) { path.unshift(k); k = prev.get(k); } return path; }
    const c = k % room.cols, r = (k - c) / room.cols;
    for (const [dc, dr] of SIDES) { const kk = (r + dr) * room.cols + c + dc; if (Game.wall(room, c + dc, r + dr) || prev.has(kk) || (shut && shut.has(kk))) continue; prev.set(kk, k); q.push(kk); }
  }
  return null;
}
const aim = (he, x, y) => { const n = Math.hypot(x - he.x, y - he.y); return n < 1 ? { x: 0, y: 0 } : { x: (x - he.x) / n, y: (y - he.y) / n }; };
const centre = (room, k) => ({ x: Game.mid(k % room.cols), y: Game.mid(Math.floor(k / room.cols)) });
// A player like a person. It finds the way with a search over the tiles and walks it tile by tile. It keeps away from the red
// ones: it sees what they do only `reaction` seconds late (and guesses they go on as they went, a patroller turning at the ends
// of its line), never plans through a tile one of them will be near in the next half second, waits beside a thing that is
// guarded, and steps aside when one comes close.
// It makes up its mind at most once every `think` seconds (and at once when it picks something up or is hit).
function human(reaction, think) {
  let seen = [], before = null, last = -9, level = 0, left = -1, wasSafe = false, path = [], goal = null, lean = null, lines = [];
  return s => {
    const room = s.room, he = s.hero, here = tileAt(room, he.x, he.y);
    if (s.level !== level) { level = s.level; seen = []; before = null; last = -9; }
    seen.push({ t: s.t, foes: s.foes.map(f => ({ x: f.x, y: f.y })) });
    while (seen.length > 1 && seen[1].t <= s.t - reaction) before = seen.shift();
    if (s.t - last >= think || s.things.length !== left || (s.safe > 0) !== wasSafe) {
      last = s.t; left = s.things.length; wasSafe = s.safe > 0;
      const old = seen[0], keep = (he.r + RULES.patrol.r) * RULES.danger.touch + 6, ahead = 0.5, shut = new Set(); lines = [];
      if (s.safe < 0.6) for (let i = 0; i < old.foes.length; i++) {               // just hit and still blinking: nothing can hurt, so walk on
        const f = old.foes[i], g = before ? before.foes[i] : f, span = before ? old.t - before.t : 1, vx = (f.x - g.x) / span, vy = (f.y - g.y) / span, p = s.foes[i];
        let x0 = f.x + vx * (s.t - old.t), y0 = f.y + vy * (s.t - old.t), x1 = x0 + vx * ahead, y1 = y0 + vy * ahead;
        if (p.kind === 'patrol') {                                                // its line is drawn on the floor: a person knows it turns at the ends
          const len = Math.hypot(p.bx - p.ax, p.by - p.ay), ux = (p.bx - p.ax) / len, uy = (p.by - p.ay) / len, at = t => { let u = ((f.x - p.ax) * ux + (f.y - p.ay) * uy + (vx * ux + vy * uy) * t) % (2 * len); if (u < 0) u += 2 * len; return u > len ? 2 * len - u : u; };
          let lo = 1e9, hi = -1e9; for (let t = s.t - old.t; t <= s.t - old.t + ahead + 1e-9; t += 0.05) { lo = Math.min(lo, at(t)); hi = Math.max(hi, at(t)); }
          x0 = p.ax + ux * lo; y0 = p.ay + uy * lo; x1 = p.ax + ux * hi; y1 = p.ay + uy * hi;
        }
        lines.push([x0, y0, x1, y1]);
        for (let r = Math.floor((Math.min(y0, y1) - keep) / T); r <= Math.floor((Math.max(y0, y1) + keep) / T); r++) for (let c = Math.floor((Math.min(x0, x1) - keep) / T); c <= Math.floor((Math.max(x0, x1) + keep) / T); c++)
          if (!Game.wall(room, c, r) && toSeg(Game.mid(c), Game.mid(r), x0, y0, x1, y1) < keep) shut.add(r * room.cols + c);
      }
      const wanted = new Set(s.door.open ? [tileAt(room, s.door.fx, s.door.fy)] : s.things.map(it => tileAt(room, it.x, it.y))), beside = new Set();
      for (const k of wanted) for (const [dc, dr] of SIDES) { const c = k % room.cols + dc, r = Math.floor(k / room.cols) + dr; if (!Game.wall(room, c, r)) beside.add(r * room.cols + c); }
      goal = null; lean = null;
      path = way(room, here, wanted, shut);
      if (path) goal = s.door.open ? s.door : null;                               // the door is walked into; a thing is picked up on the way to its tile's middle
      else {                                                                      // all of them guarded right now: go beside the nearest, and reach for it from there
        path = way(room, here, beside, shut);
        const end = path ? (path.length ? path[path.length - 1] : here) : -1;
        if (path && !s.door.open) lean = s.things.find(it => { const k = tileAt(room, it.x, it.y); return Math.abs(k % room.cols - end % room.cols) + Math.abs(Math.floor(k / room.cols) - Math.floor(end / room.cols)) === 1; }) || null;
      }
      if (!path && shut.has(here)) {                                              // a red one is close and there is nowhere useful to go: step to the tile furthest from them
        let best = -1, to = here;
        for (const [dc, dr] of SIDES.concat([[0, 0]])) { const c = here % room.cols + dc, r = Math.floor(here / room.cols) + dr; if (Game.wall(room, c, r)) continue; let near = 1e9; for (const l of lines) near = Math.min(near, toSeg(Game.mid(c), Game.mid(r), l[0], l[1], l[2], l[3])); if (near > best) { best = near; to = r * room.cols + c; } }
        path = [to];
      }
      if (!path) path = [];                                                       // the way is shut for now: wait
    }
    while (path.length) { const p = centre(room, path[0]); if (Math.hypot(p.x - he.x, p.y - he.y) > 4) return aim(he, p.x, p.y); path.shift(); }
    if (goal) return aim(he, goal.x, goal.y);
    if (lean) {                                                                   // a step towards the guarded thing, as long as that place stays clear of the red ones
      const to = aim(he, lean.x, lean.y), x = he.x + to.x * 4, y = he.y + to.y * 4; let clear = 1e9;
      for (const l of lines) clear = Math.min(clear, toSeg(x, y, l[0], l[1], l[2], l[3]));
      if (clear >= (he.r + RULES.patrol.r) * RULES.danger.touch + 3) return to;
    }
    return { x: 0, y: 0 };
  };
}
function reckless() {                       // walks the shortest way to the nearest red one and stays on it
  return s => {
    const room = s.room, he = s.hero; let f = null;
    for (const g of s.foes) if (!f || Math.hypot(g.x - he.x, g.y - he.y) < Math.hypot(f.x - he.x, f.y - he.y)) f = g;
    if (!f) return { x: 0, y: 0 };
    const path = way(room, tileAt(room, he.x, he.y), new Set([tileAt(room, f.x, f.y)]), null);
    if (!path || path.length < 2) return aim(he, f.x, f.y);
    const p = centre(room, path[0]); return aim(he, p.x, p.y);
  };
}
function empty(seed) {                      // a room with no blocks, no things and nothing dangerous, the hero in its middle: for trying one rule at a time
  const s = Game.make(seed || 1), room = s.room;
  for (let r = 1; r < room.rows - 1; r++) for (let c = 1; c < room.cols - 1; c++) room.tiles[r * room.cols + c] = 0;
  s.foes = []; s.things = [{ id: 900, x: Game.mid(1), y: Game.mid(1), r: RULES.thing.r }]; s.hero.x = Game.mid(8); s.hero.y = Game.mid(9);
  return s;
}
const guard = (x, y) => ({ id: 800, kind: 'patrol', x, y, r: RULES.patrol.r, ax: x, ay: y, bx: x, by: y, toB: true, dx: 1, dy: 0, roll: 0 });

console.log('-- the rooms: levels 1 to ' + LEVELS + ', ' + SEEDS + ' seeds each');
{ let lost = 0, badThings = 0, badDoor = 0, nearest = 1e9, noLane = 0, badLine = 0, awakeAtStart = 1e9, mended = 0, shortOfThings = 0, table = [], last = null, shrank = 0;
  for (let level = 1; level <= LEVELS; level++) {
    const row = { size: '', things: [1e9, 0], patrols: [1e9, 0], chasers: [1e9, 0], blocks: 0 };
    for (let seed = 1; seed <= SEEDS; seed++) {
      const L = Game.layout(seed, level), room = L, dist = Game.flood(room, L.start.c, L.start.r), at = (c, r) => r * L.cols + c, far = (c, r) => Math.hypot(c - L.start.c, r - L.start.r);
      let floor = 0, inner = (L.cols - 2) * (L.rows - 2);
      for (let r = 1; r < L.rows - 1; r++) for (let c = 1; c < L.cols - 1; c++) if (!Game.wall(room, c, r)) { floor++; if (dist[at(c, r)] < 0) lost++; }
      row.size = L.cols + ' x ' + L.rows; row.blocks += (inner - floor) / inner / SEEDS; mended += L.mended;
      const seenAt = new Set();
      for (const p of L.things) { if (dist[at(p.c, p.r)] < 1 || seenAt.has(at(p.c, p.r))) badThings++; seenAt.add(at(p.c, p.r)); }
      if (L.things.length !== Game.count(RULES.thing.count, level)) shortOfThings++;
      const d = L.door, onEdge = d.c === 0 || d.r === 0 || d.c === L.cols - 1 || d.r === L.rows - 1;
      if (!onEdge || !Game.wall(room, d.c, d.r) || dist[at(d.fc, d.fr)] < 0 || Math.abs(d.c - d.fc) + Math.abs(d.r - d.fr) !== 1 || far(d.c, d.r) < RULES.door.away) badDoor++;
      for (const p of L.patrols) {
        const len = Math.abs(p.c1 - p.c0) + Math.abs(p.r1 - p.r0) + 1, dc = Math.sign(p.c1 - p.c0), dr = Math.sign(p.r1 - p.r0); let a = true, b = true;
        if (len < RULES.patrol.len[0] || len > RULES.patrol.len[1]) badLine++;
        for (let i = 0; i < len; i++) { const c = p.c0 + dc * i, r = p.r0 + dr * i; nearest = Math.min(nearest, far(c, r)); if (Game.wall(room, c, r)) badLine++; if (Game.wall(room, c - dr, r - dc)) a = false; if (Game.wall(room, c + dr, r + dc)) b = false; }
        if (!a && !b) noLane++;
      }
      for (const p of L.chasers) { nearest = Math.min(nearest, far(p.c, p.r)); awakeAtStart = Math.min(awakeAtStart, dist[at(p.c, p.r)]); if (dist[at(p.c, p.r)] < 0) badLine++; }
      for (const [k, list] of [['things', L.things], ['patrols', L.patrols], ['chasers', L.chasers]]) { row[k][0] = Math.min(row[k][0], list.length); row[k][1] = Math.max(row[k][1], list.length); }
      if (seed === 1) { if (last && (L.cols < last.cols || L.rows < last.rows || L.things.length < last.things)) shrank++; last = { cols: L.cols, rows: L.rows, things: L.things.length }; }
    }
    table.push(row);
  }
  const span = p => p[0] === p[1] ? '' + p[0] : p[0] + ' to ' + p[1];
  table.forEach((row, i) => console.log('   level ' + (i + 1) + ': ' + row.size + ' tiles, blocks ' + (row.blocks * 100).toFixed(0) + ' %, things ' + span(row.things) + ', patrollers ' + span(row.patrols) + ', chasers ' + span(row.chasers)));
  say('floor tiles that cannot be reached from the start', lost, lost === 0, 'every floor tile must be reachable');
  say('things on a wall, on the start, unreachable or two on one tile', badThings, badThings === 0, 'every thing must be reachable and alone on its tile');
  say('rooms with fewer things than the rules ask for', shortOfThings, shortOfThings === 0, 'the room is too small for RULES.thing.count');
  say('doors not in the outer wall, not reachable, or nearer the start than ' + RULES.door.away + ' tiles', badDoor, badDoor === 0, 'the door must be reachable and away from the start');
  say('the nearest a red one or its line comes to the start', nearest.toFixed(1) + ' tiles', nearest >= RULES.danger.away, 'nothing dangerous within ' + RULES.danger.away + ' tiles of the start');
  say('patrol lines through a wall or of the wrong length', badLine, badLine === 0, 'a line is ' + RULES.patrol.len.join(' to ') + ' floor tiles');
  say('patrol lines with no free row beside them', noLane, noLane === 0, 'there must always be a way past a patroller');
  say('the nearest a chaser starts, in steps of walking', awakeAtStart === 1e9 ? 'none' : awakeAtStart + ' (it wakes at ' + RULES.chase.sees + ')', awakeAtStart > RULES.chase.sees, 'a chaser must be asleep when the level begins');
  say('level after level', shrank ? 'a room or its things shrank' : 'bigger rooms, more things', shrank === 0, 'the next level must not be smaller');
  const few = table.filter((row, i) => row.patrols[0] < Math.ceil(Game.count(RULES.patrol.count, i + 1) / 2) || row.chasers[0] !== row.chasers[1]).length;
  say('levels where a room got under half its patrollers or lost a chaser', few, few === 0, 'the room has no place for them: fewer blocks, a bigger room or a smaller danger.away');
  console.log('   tiles changed by the mending, in all ' + (LEVELS * SEEDS) + ' rooms: ' + mended); }

console.log('-- the mending of a room with a closed-off part');
{ const room = { cols: 9, rows: 7, tiles: [] };
  for (let r = 0; r < 7; r++) for (let c = 0; c < 9; c++) room.tiles.push(c === 0 || r === 0 || c === 8 || r === 6 || c === 4 ? 1 : 0);   // a wall down the middle
  for (const k of [3 * 9 + 6, 2 * 9 + 6, 4 * 9 + 6, 3 * 9 + 5, 3 * 9 + 7]) room.tiles[k] = 1;
  room.tiles[3 * 9 + 6] = 0; room.tiles[2 * 9 + 5] = 1; room.tiles[2 * 9 + 7] = 1; room.tiles[4 * 9 + 5] = 1; room.tiles[4 * 9 + 7] = 1;       // and one tile walled in two deep
  const before = Game.flood(room, 1, 1).filter((d, k) => d < 0 && room.tiles[k] === 0).length, changed = Game.mend(room, 1, 1), after = Game.flood(room, 1, 1).filter((d, k) => d < 0 && room.tiles[k] === 0).length;
  say('floor tiles out of reach', before + ' before, ' + after + ' after, ' + changed + ' tiles changed', before > 0 && after === 0, 'the mending must leave no floor out of reach'); }

console.log('-- the hero and the walls');
{ let steps = 0, least = 1e9, inWall = 0;
  for (const dt of [1 / 60, 1 / 30, 0.1]) for (let seed = 1; seed <= 16; seed++) {
    const s = Game.make(seed, 1 + seed % LEVELS), rng = Rng.seed(seed * 31 + 7); let mv = { x: 0, y: 0 };
    for (let i = 0; i < 1500; i++) {
      if (i % 12 === 0) { const a = Rng.range(rng, 0, Math.PI * 2), k = Rng.range(rng, 0.2, 1.5); mv = Rng.chance(rng, 0.08) ? { x: 0, y: 0 } : { x: Math.cos(a) * k, y: Math.sin(a) * k }; }
      s.foes = []; Game.step(s, dt, mv); steps++;
      least = Math.min(least, Game.gap(s.room, s.hero.x, s.hero.y)); if (Game.wall(s.room, Math.floor(s.hero.x / T), Math.floor(s.hero.y / T))) inWall++;
    }
  }
  say('walking at random, ' + steps + ' frames of 1/60, 1/30 and 0.1 s', 'the nearest its middle came to a wall: ' + least.toFixed(4) + ' (its radius is ' + RULES.hero.r + ')', least >= RULES.hero.r - 1e-6 && inWall === 0, 'the hero went into a wall');
  const s = empty(); for (let i = 0; i < 100; i++) Game.step(s, 0.1, { x: -1, y: 0 });
  say('straight at the wall for 10 s, in frames of 0.1 s', 'stops at x ' + s.hero.x.toFixed(2) + ' (the wall ends at ' + T + ')', Math.abs(s.hero.x - T - RULES.hero.r) < 1e-6, 'it must stop with its edge on the wall');
  const x0 = s.hero.x, y0 = s.hero.y; for (let i = 0; i < 60; i++) Game.step(s, DT, { x: -1, y: 1 });
  say('slanted against the wall for 1 s', 'slid ' + (s.hero.y - y0).toFixed(1) + ' units along it, ' + Math.abs(s.hero.x - x0).toFixed(4) + ' into it', s.hero.y - y0 > RULES.hero.speed * 0.6 && Math.abs(s.hero.x - x0) < 1e-6, 'it must slide along a wall, not stick to it');
  const g = empty(); g.room.tiles[6 * g.room.cols + 7] = 1; g.room.tiles[6 * g.room.cols + 9] = 1; g.hero.x = Game.mid(8) + 12; g.hero.y = Game.mid(8);
  for (let i = 0; i < 120; i++) Game.step(g, DT, { x: 0, y: -1 });
  say('into a gap one tile wide, 12 units off its middle', 'ends at tile row ' + Math.floor(g.hero.y / T), g.hero.y < 6 * T, 'the round hero must slip round the corner into the gap'); }

console.log('-- one speed in every direction');
{ const gone = (mv, dt) => { const s = empty(), x0 = s.hero.x, y0 = s.hero.y; for (let i = 0; i < Math.round(1 / dt); i++) Game.step(s, dt, mv); return Math.hypot(s.hero.x - x0, s.hero.y - y0); };
  const straight = gone({ x: 1, y: 0 }, DT), slanted = gone({ x: Math.SQRT1_2, y: Math.SQRT1_2 }, DT), both = gone({ x: 1, y: 1 }, DT), light = gone({ x: 0.2, y: -0.1 }, DT), slow = gone({ x: -1, y: 1 }, 0.1);
  say('units walked in a second', 'straight ' + straight.toFixed(2) + ', slanted ' + slanted.toFixed(2) + ', two keys at once ' + both.toFixed(2) + ', a stick barely moved ' + light.toFixed(2) + ', slanted in frames of 0.1 s ' + slow.toFixed(2),
    [straight, slanted, both, light, slow].every(d => Math.abs(d - RULES.hero.speed) < 1e-6), 'every direction must be ' + RULES.hero.speed + ' units a second'); }

console.log('-- picking up, the door, the next level');
{ const s = empty(), he = s.hero; s.things = [{ id: 1, x: he.x + 20, y: he.y, r: RULES.thing.r }, { id: 2, x: he.x + 200, y: he.y, r: RULES.thing.r }];
  let ev = Game.step(s, 0, null);
  say('a thing within reach', 'score ' + s.score + ', left ' + s.things.length + ', events ' + ev.map(e => e.type).join(' '), s.score === RULES.score.thing && s.things.length === 1 && ev.length === 1 && ev[0].type === 'take' && !s.door.open, 'one thing, one point, the door still shut');
  s.things[0].x = he.x + he.r + RULES.thing.r + RULES.thing.reach + 2; ev = Game.step(s, 0, null);
  say('a thing just out of reach', 'score ' + s.score, s.score === RULES.score.thing && ev.length === 0, 'it must not be picked up');
  he.x = s.door.fx; he.y = s.door.fy; const to = aim(he, s.door.x, s.door.y); let n = 0; for (let i = 0; i < 60; i++) n += Game.step(s, DT, to).length;
  say('walking into the shut door for a second', 'level ' + s.level + ', events ' + n, s.level === 1 && n === 0, 'a shut door is a wall');
  he.x = Game.mid(8); he.y = Game.mid(9); s.things[0].x = he.x; s.things[0].y = he.y; ev = Game.step(s, 0, null).concat(Game.step(s, DT, null));
  say('the last thing', 'events ' + ev.map(e => e.type).join(' ') + ', door open ' + s.door.open, ev.map(e => e.type).join(' ') === 'take open' && s.door.open, 'the last thing opens the door, once');
  he.x = s.door.fx; he.y = s.door.fy; s.lives = 2; const size = s.room.cols * s.room.rows, score = s.score; ev = []; for (let i = 0; i < 60 && s.level === 1; i++) ev = ev.concat(Game.step(s, DT, to));
  say('walking into the open door', 'level ' + s.level + ', ' + s.room.cols + ' x ' + s.room.rows + ' tiles, ' + s.things.length + ' things, score ' + s.score + ', lives ' + s.lives + ', events ' + ev.map(e => e.type).join(' '),
    s.level === 2 && s.room.cols * s.room.rows > size && s.things.length > Game.count(RULES.thing.count, 1) && s.score === score && s.lives === 2 && ev.length === 1 && ev[0].type === 'next' && !s.door.open, 'the next level: a bigger room, more things, the score and the lives kept'); }

console.log('-- the red ones');
{ const s = empty(), he = s.hero, touch = (he.r + RULES.patrol.r) * RULES.danger.touch;
  s.foes = [guard(he.x + touch + 0.5, he.y)]; let ev = Game.step(s, DT, null);
  say('a red one just out of touch', 'lives ' + s.lives, s.lives === RULES.lives && ev.length === 0, 'no hit before they touch');
  s.foes[0].x = s.foes[0].ax = s.foes[0].bx = he.x + touch - 0.5; ev = Game.step(s, DT, null);
  say('a red one touching', 'lives ' + s.lives + ', safe for ' + s.safe.toFixed(2) + ' s, events ' + ev.map(e => e.type).join(' '), s.lives === RULES.lives - 1 && s.safe > 0 && ev.length === 1 && ev[0].type === 'hit', 'a touch costs one life and gives a time of safety');
  let n = 0; for (let i = 0; i < Math.floor((RULES.hero.safe - 0.1) / DT); i++) n += Game.step(s, DT, null).length;
  say('standing on it while safe', 'lives ' + s.lives + ', events ' + n, s.lives === RULES.lives - 1 && n === 0 && s.safe > 0, 'no second hit during the safety');
  ev = []; for (let i = 0; i < 12; i++) ev = ev.concat(Game.step(s, DT, null));
  const second = s.lives; for (let i = 0; i < Math.ceil((RULES.hero.safe + 0.1) / DT); i++) ev = ev.concat(Game.step(s, DT, null));
  say('still on it when the safety ends, twice', 'lives ' + second + ' then ' + s.lives + ', over ' + s.over + ', events ' + ev.map(e => e.type).join(' '), second === RULES.lives - 2 && s.lives === 0 && s.over && ev.map(e => e.type).join(' ') === 'hit hit over', 'three hits end the round');
  const t = s.t; ev = Game.step(s, DT, { x: 1, y: 0 });
  say('a frame after the end', 'events ' + ev.length + ', time moved ' + (s.t - t), ev.length === 0 && s.t === t, 'nothing happens once the round is over');
  const walk = empty(); walk.foes = [guard(Game.mid(3), Game.mid(3))]; const f = walk.foes[0]; f.bx = Game.mid(6); let turns = 0, was = f.toB, out = 0;
  for (let i = 0; i < 600; i++) { Game.step(walk, DT, null); if (f.toB !== was) { turns++; was = f.toB; } if (f.x < f.ax - 1e-6 || f.x > f.bx + 1e-6 || f.y !== f.ay) out++; }
  say('a patroller in 10 s on a line of 4 tiles', turns + ' turns, ' + out + ' frames off its line', turns >= 3 && out === 0, 'it must walk back and forth and keep to its line'); }

console.log('-- the chasers');
{ const s = empty(), he = s.hero, H = RULES.chase, home = Game.mid(3 + H.sees + 2);
  he.x = Game.mid(3); s.level = H.fromLevel; s.foes = [{ id: 801, kind: 'chase', x: home, y: he.y, r: H.r, awake: false, rest: 0, dx: 0, dy: 1 }]; const f = s.foes[0];
  let n = 0; for (let i = 0; i < 300; i++) n += Game.step(s, DT, null).length;
  say('the hero ' + (H.sees + 2) + ' tiles away for 5 s', 'awake ' + f.awake + ', moved ' + Math.abs(f.x - home).toFixed(1) + ', events ' + n, !f.awake && f.x === home && n === 0, 'a chaser sleeps until the hero is within ' + H.sees + ' tiles');
  let ev = []; for (let i = 0; i < 60; i++) ev = ev.concat(Game.step(s, DT, { x: 1, y: 0 }));
  const woke = ev.filter(e => e.type === 'wake').length, x1 = f.x; for (let i = 0; i < 60; i++) Game.step(s, DT, null);
  const speed = Game.mix(H.speed, Game.hard(s.level));
  say('the hero walks towards it', 'woke ' + woke + ' time, then came ' + (x1 - f.x).toFixed(1) + ' units nearer in a second (its speed is ' + speed.toFixed(1) + ')', woke === 1 && f.awake && Math.abs(x1 - f.x - speed) < 0.01, 'it wakes once and follows at its own speed');
  ev = []; for (let i = 0; i < 600 && !ev.length; i++) ev = Game.step(s, DT, null).filter(e => e.type === 'hit');
  const at = f.x; for (let i = 0; i < 60; i++) Game.step(s, DT, null);
  say('it reaches the hero', 'lives ' + s.lives + ', then it rests: moved ' + Math.abs(f.x - at).toFixed(1) + ' in the next second', s.lives === RULES.lives - 1 && f.x === at && f.rest > 0, 'after a hit it stands still, so the hero can get away');
  const c = empty(); c.level = H.fromLevel; c.hero.x = Game.mid(1); c.hero.y = Game.mid(1); c.foes = [{ id: 802, kind: 'chase', x: Game.mid(1 + H.loses + 3), y: Game.mid(1), r: H.r, awake: true, rest: 0, dx: 0, dy: 1 }]; Game.step(c, DT, null);
  say('an awake one with the hero ' + (H.loses + 3) + ' tiles away', 'awake ' + c.foes[0].awake, c.foes[0].awake === false, 'it falls asleep again beyond ' + H.loses + ' tiles'); }

console.log('-- a player who stands still at the start');
{ let hurt = 0, rounds = 0;
  for (let level = 1; level <= LEVELS; level++) for (let seed = 1; seed <= 10; seed++) { const r = play(seed, still, { level, seconds: 60 }); rounds++; if (r.s.lives < RULES.lives) hurt++; }
  say('rounds of a minute in which it was hit', hurt + ' of ' + rounds, hurt === 0, 'nothing dangerous may come to the start by itself'); }

console.log('-- a player like a person (sees the red ones 0.3 s late, changes its mind at most 5 times a second), levels 1 to 3');
{ let done = 0, lives = 0, time = 0, hits = 0, slowest = 0, foeGap = 1e9; const lost = [];
  for (let seed = 1; seed <= SEEDS; seed++) {
    const r = play(seed, human(0.3, 0.2), { seconds: 600, toLevel: 4 }); foeGap = Math.min(foeGap, r.foeGap); hits += r.n.hit;
    if (r.s.level >= 4) { done++; lives += r.s.lives; time += r.s.t; slowest = Math.max(slowest, r.s.t); } else lost.push(seed + (r.s.over ? ' (lost in level ' + r.s.level + ')' : ' (ran out of time in level ' + r.s.level + ')'));
  }
  say('rounds that got through all three', done + ' of ' + SEEDS + ' (' + Math.round(done / SEEDS * 100) + ' %)' + (lost.length ? ', not seed ' + lost.join(', ') : ''), done >= SEEDS * 0.8, 'a careful player must finish the first three levels on most seeds');
  console.log('   those rounds: ' + (time / Math.max(1, done)).toFixed(0) + ' s on average for the three levels, the slowest ' + slowest.toFixed(0) + ' s, ' + (lives / Math.max(1, done)).toFixed(1) + ' lives left; hits in all rounds ' + hits);
  say('the least room between a red one and a wall', foeGap.toFixed(2) + ' units', foeGap >= -1.5, 'the red ones must stay on the floor'); }

console.log('-- the same player, as far as it gets (10 minutes at most)');
{ let sum = 0, low = 99, high = 0, score = 0;
  for (let seed = 1; seed <= 12; seed++) { const r = play(seed, human(0.3, 0.2), { seconds: 600 }); sum += r.s.level; low = Math.min(low, r.s.level); high = Math.max(high, r.s.level); score += r.s.score; }
  say('the level it reached', 'from ' + low + ' to ' + high + ', on average ' + (sum / 12).toFixed(1) + ', average score ' + (score / 12).toFixed(0), sum / 12 >= 3, 'it should get past the first levels'); }

console.log('-- a slower player (sees them 0.6 s late, changes its mind twice a second), level 1');
{ let done = 0; for (let seed = 1; seed <= SEEDS; seed++) { const r = play(seed, human(0.6, 0.5), { seconds: 300, toLevel: 2 }); if (r.s.level >= 2) done++; }
  say('rounds that finished the first level', done + ' of ' + SEEDS + ' (' + Math.round(done / SEEDS * 100) + ' %)', done >= SEEDS * 0.8, 'the first level must be kind to a slow player'); }

console.log('-- a player who walks straight into the red ones');
{ let over = 0, longest = 0, score = 0;
  for (let seed = 1; seed <= SEEDS; seed++) { const r = play(seed, reckless(), { level: 1 + seed % 3, seconds: 120 }); if (r.s.over) over++; longest = Math.max(longest, r.s.t); score += r.s.score; }
  say('rounds lost', over + ' of ' + SEEDS + ', the longest ' + longest.toFixed(0) + ' s', over === SEEDS, 'touching the red ones must end the round'); }

console.log('-- the same seed and the same moves are the same game');
{ const a = play(7, human(0.3, 0.2), { seconds: 40 }), b = play(7, human(0.3, 0.2), { seconds: 40 }), c = play(8, human(0.3, 0.2), { seconds: 40 });
  say('seed 7 twice', 'score ' + a.s.score + ' and ' + b.s.score + ', level ' + a.s.level + ' and ' + b.s.level, JSON.stringify(a.s) === JSON.stringify(b.s), 'the rules must not use Math.random');
  say('seed 8 differs', 'score ' + c.s.score, JSON.stringify(c.s.room.tiles) !== JSON.stringify(a.s.room.tiles) || c.s.level !== a.s.level, 'the seed does nothing');
  say('a room asked for twice', 'level 5 of seed 3', JSON.stringify(Game.layout(3, 5)) === JSON.stringify(Game.layout(3, 5)) && JSON.stringify(Game.layout(3, 5)) !== JSON.stringify(Game.layout(3, 6)), 'a level is made from the seed and its number alone'); }

console.log('-- the numbers that decide whether it is fair');
{ const fastest = Math.max(RULES.patrol.speed[1], RULES.chase.speed[1]), touch = (RULES.hero.r + RULES.patrol.r) * RULES.danger.touch, beside = T - (T / 2 - RULES.hero.r);
  say('the hero against the fastest red one', RULES.hero.speed + ' against ' + fastest + ' units a second', RULES.hero.speed >= fastest * 1.5, 'the hero must be clearly faster than everything that hurts');
  say('how far the hero gets while it is safe', (RULES.hero.speed * RULES.hero.safe / T).toFixed(1) + ' tiles', RULES.hero.speed * RULES.hero.safe >= 4 * T, 'the safety must be long enough to get away');
  say('a chaser rests longer than the safety lasts', RULES.chase.rest + ' s against ' + RULES.hero.safe + ' s', RULES.chase.rest > RULES.hero.safe, 'or it hits again the moment the blinking ends');
  say('walking in the row beside a patroller', 'at least ' + beside + ' units between their middles, a touch is ' + touch.toFixed(1), beside > touch + 4, 'the free row beside a line must be safe to walk');
  say('the hero in a gap one tile wide', (T - 2 * RULES.hero.r) + ' units to spare', T - 2 * RULES.hero.r >= 10, 'under 10 units to spare is fiddly with a finger');
  const reach = RULES.hero.r + RULES.thing.r + RULES.thing.reach;
  say('a thing is picked up from', reach + ' units away', reach >= T / 2 + (T / 2 - RULES.hero.r), 'walking through a tile anywhere must pick up the thing in it');
  say('a thing lying on a patroller\'s line, reached for from the row beside it', 'picked up from ' + reach + ', a touch is ' + touch.toFixed(1), reach >= touch + 4, 'the reach for a thing must be longer than a red one\'s touch, or such a thing costs a life');
  say('a chaser gives up further away than it wakes', RULES.chase.loses + ' against ' + RULES.chase.sees + ' tiles', RULES.chase.loses > RULES.chase.sees + 1, 'or it flickers between asleep and awake');
  const words = Object.keys(RULES.text).filter(k => typeof RULES.text[k] !== 'string' || !RULES.text[k].length);
  say('the words the player reads', Object.keys(RULES.text).length + ' texts', words.length === 0, 'empty: ' + words.join(', ')); }

console.log('-- the camera and the things to press');
{ let bad = 0, n = 0; const rng = Rng.seed(5);
  for (const [w, h] of [[360, 800 - RULES.hud.h], [640, 360 - RULES.hud.h], [360, 640 - RULES.hud.h], [1200, 1100]]) for (let level = 1; level <= LEVELS; level += 7) {
    const s = Game.make(3, level), f = { x: 0, y: RULES.hud.h, w, h }, rw = s.room.cols * T, rh = s.room.rows * T;
    for (let i = 0; i < 200; i++) {
      s.hero.x = Rng.range(rng, T + 13, rw - T - 13); s.hero.y = Rng.range(rng, T + 13, rh - T - 13); const cam = View.camera(s, f), sx = s.hero.x - cam.x, sy = s.hero.y - cam.y; n++;
      if (sx < 13 || sx > w - 13 || sy < 13 || sy > h - 13) bad++;                                             // the hero is always in sight
      if (rw > w ? (cam.x < 0 || cam.x > rw - w) : Math.abs(cam.x - (rw - w) / 2) > 1e-9) bad++;               // the camera stops at the room's edges; a room smaller than the window sits in its middle
      if (rh > h ? (cam.y < 0 || cam.y > rh - h) : Math.abs(cam.y - (rh - h) / 2) > 1e-9) bad++;
      if (rw > w && s.hero.x > w / 2 && s.hero.x < rw - w / 2 && Math.abs(sx - w / 2) > 1e-9) bad++;           // and away from the edges the hero is in the middle
    }
  }
  say('the camera, ' + n + ' places in rooms of level 1 and ' + LEVELS + ' at four window sizes', bad + ' wrong', bad === 0, 'the camera must follow the hero and stop at the room\'s edges');
  for (const [name, view] of [['a phone held upright', { w: 360, h: 800 }], ['a wide window', { w: 640, h: 360 }]]) {
    const B = View.buttons(view), inside = b => b.x >= 0 && b.y >= 0 && b.x + b.w <= view.w && b.y + b.h <= view.h;
    say(name + ': pause and play again', B.pause.w + ' x ' + B.pause.h + ' at the top centre, ' + B.again.w + ' x ' + B.again.h, inside(B.pause) && inside(B.again) && Math.min(B.pause.w, B.pause.h, B.again.w, B.again.h) >= 60 && B.pause.y === 0 && Math.abs(B.pause.x + B.pause.w / 2 - view.w / 2) < 1e-9, 'a thing to press is at least 60 units across and inside the window');
  }
  const L1 = Game.layout(1, 1);
  say('the first room against the two windows', (L1.cols * T) + ' x ' + (L1.rows * T) + ' units', L1.cols * T > 640 && L1.rows * T > 800 - RULES.hud.h, 'the room should be bigger than the screen, upright and wide'); }
