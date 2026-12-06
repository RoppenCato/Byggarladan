// The rules of run and jump, played by bots in Node. It prints labelled values; a line that starts with !! is a fault
// (tests/run.js then fails the run). Read the values too: a number that looks odd is worth a look even when no line is marked.
// The base (finger, keys, pad, save, sound) has its own tests in tests/grund.js.
const RULES = require('../src/rules.js'), Game = require('../src/game.js'), View = require('../src/view.js'), Rng = require('../grund/rng.js');
const DT = 1 / 60, T = RULES.tile, HERO = RULES.hero, SPEED = RULES.run.speed, SEEDS = 40, LEVELS = 8;
function say(label, value, ok, why) { console.log((ok ? '   ' : '!! ') + label + ': ' + value + (ok ? '' : '   <- ' + why)); }
const inTiles = u => (u / T).toFixed(2) + ' tiles';
const hand = (rows, n) => Game.make(1, n || 1, Game.read(rows));                 // a round on a level drawn by hand
const ledge = () => { const rows = []; for (let r = 0; r < 24; r++) rows.push(r >= 8 ? '#'.repeat(12) : r === 7 ? ' S' : ''); rows[0] = ' '.repeat(60); return rows; };   // high ground that ends in thin air
function tops(L) {                                                               // for every column: the row of its highest ground, -1 where there is none
  const out = []; for (let c = 0; c < L.cols; c++) { let top = -1; for (let r = 0; r < L.rows; r++) if (Game.tile(L, c, r) === '#') { top = r; break; } out.push(top); } return out;
}
function inGround(s) {                                                           // is any part of the hero's box inside a ground tile?
  const h = s.hero, e = 1e-4;
  for (let c = Math.floor((h.x - HERO.w / 2 + e) / T); c <= Math.floor((h.x + HERO.w / 2 - e) / T); c++) for (let r = Math.floor((h.y - HERO.h + e) / T); r <= Math.floor((h.y - e) / T); r++) if (Game.tile(s.level, c, r) === '#') return true;
  return false;
}

// One jump, played by the rules: run at full speed along a ledge and press at its end, holding the button for `holdFor` seconds.
// The answer is the path through the air: how far (x) and how high over the take-off (up) at each moment.
function flight(holdFor, dt) {
  const s = hand(ledge()), h = s.hero, path = []; let t0 = -1, x0 = 0;
  for (let i = 0; i < 2000 && !s.over; i++) {
    const press = t0 < 0 && h.x >= 12 * T - 2; if (press) { t0 = s.t; x0 = h.x; }
    Game.step(s, dt, { x: 1, jump: t0 >= 0 && s.t - t0 < holdFor, press });
    if (t0 >= 0) { path.push({ x: h.x - x0, up: 8 * T - h.y, t: s.t - t0 }); if (h.y > 12 * T) break; }
  }
  return path;
}
const topOf = path => Math.max(...path.map(p => p.up));
function reachAt(path, rise) { let d = -1; for (let i = 1; i < path.length; i++) if (path[i].up < path[i - 1].up && path[i].up >= rise) d = path[i].x; return d; }   // how far it has come when its feet sink through `rise` over the take-off; -1: never that high
const FULL = flight(9, DT), HIGH = topOf(FULL), FAR = reachAt(FULL, 0);

// What a player sees ahead on the ground it stands on: the next thing that needs a jump, and the best place to press for it.
function ahead(L, top, h) {
  let row = Math.round(h.y / T);
  for (let c = Math.floor(h.x / T); c < L.cols && c <= h.x / T + 7; c++) {
    if (Game.tile(L, c, row - 1) === '^') { let n = 1; while (Game.tile(L, c + n, row - 1) === '^') n++; return { id: 's' + c, at: (c + n / 2) * T - FAR / 2 }; }   // spikes: so that the top of the jump is over their middle
    if (top[c] === -1 || top[c] > row + RULES.level.stepDown) return { id: 'e' + c, at: c * T - 2 };                                                                // an edge: at the very end of the ground
    if (top[c] < row) return { id: 'w' + c, at: c * T - HERO.w / 2 - 14, wall: c * T };                                                                              // a step up: a little before the wall
    row = top[c];                                                                                                                                                     // a step down: just run on
  }
  return null;
}
// A player like a person: runs to the right, sees the next thing that needs a jump, aims its press at a good spot and misses that
// spot by up to `miss` seconds either way. After a landing it needs `see` seconds before it can press again; a careful one
// stands still for that moment when the next jump is close, a hasty one runs on. It holds the button down for a full jump.
function person(seed, o) {
  const rng = Rng.seed(seed); let level = null, top = null, aim = null, done = '', ready = 0, holdTo = 0, wasGround = true;
  return s => {
    const h = s.hero, L = s.level;
    if (L !== level) { level = L; top = tops(L); aim = null; done = ''; ready = s.t + o.see; }             // a new level: a look at it first
    if (h.ground && !wasGround) { ready = s.t + o.see * Rng.range(rng, 0.8, 1.2); done = ''; }             // just landed
    if (s.wait > 0) { ready = Math.max(ready, s.t + s.wait); aim = null; done = ''; }                      // just put back after a miss: it aims again
    wasGround = h.ground;
    if (h.ground) {
      const what = ahead(L, top, h);
      if (!what) aim = null;
      else if (what.id !== done && (!aim || aim.id !== what.id)) {
        aim = { id: what.id, at: what.at + Rng.range(rng, -o.miss, o.miss) * SPEED };
        if (what.wall) aim.at = Math.min(aim.at, what.wall - HERO.w / 2 - 1);                                // nobody waits for a spot inside the wall
      }
    }
    let x = 1, press = false;
    if (aim && h.x >= aim.at && s.t >= ready) { press = true; holdTo = s.t + 0.5; done = aim.id; aim = null; }
    else if (aim && o.careful && h.ground && s.t < ready && aim.at - h.x < (ready - s.t) * SPEED + 6) x = 0;
    return { x, jump: press || s.t < holdTo, press };
  };
}
const CAREFUL = { miss: 0.06, see: 0.25, careful: true }, HASTY = { miss: 0.06, see: 0.25, careful: false }, CLUMSY = { miss: 0.1, see: 0.4, careful: true }, SHAKY = { miss: 0.18, see: 0.3, careful: true };
const runner = () => ({ x: 1 });                                                 // only runs to the right, never jumps
function attempt(s, bot, seconds) {                                              // plays until the flag, the end of the lives or the time
  const r = { flag: false, hurt: 0, fall: 0, spikes: 0, coins: 0, of: s.level.coins.length, jumps: 0 };
  while (!s.over && !r.flag && s.t < seconds) for (const e of Game.step(s, DT, bot(s))) {
    if (e.type === 'goal') r.flag = true; else if (e.type === 'hurt') { r.hurt++; r[e.cause]++; } else if (e.type === 'coin') r.coins++; else if (e.type === 'jump') r.jumps++;
  }
  return r;
}
function share(kind, from, to) {                                                 // the share of tries that reach the flag, level by level
  const per = [], sum = { flag: 0, tries: 0, hurt: 0, coins: 0, of: 0, t: 0 };
  for (let n = from; n <= to; n++) {
    let got = 0;
    for (let seed = 1; seed <= SEEDS; seed++) { const s = Game.make(seed, n), r = attempt(s, person(seed * 31 + n, kind), 240); if (r.flag) { got++; sum.t += s.t; } sum.hurt += r.hurt; sum.coins += r.coins; sum.of += r.of; }
    per.push(got); sum.flag += got; sum.tries += SEEDS;
  }
  return { per, sum, text: per.map((g, i) => 'level ' + (from + i) + ': ' + Math.round(100 * g / SEEDS) + ' %').join(', '), worst: Math.min(...per) / SEEDS };
}

console.log('-- the jump (worked out by playing the rules: a run along a ledge and a press at its end)');
{ const short = topOf(flight(0.05, DT)), half = topOf(flight(0.15, DT)), air = FULL.find(p => p.up < 0).t, slow = topOf(flight(9, 0.1));
  say('a held press, how high', HIGH.toFixed(0) + ' units = ' + inTiles(HIGH), HIGH >= (RULES.level.stepUp[1] + 0.5) * T && HIGH <= 3.5 * T, 'it must clear the highest step with half a tile to spare, and stay on the screen');
  say('a held press, how far on flat ground', FAR.toFixed(0) + ' units = ' + inTiles(FAR) + ', ' + air.toFixed(2) + ' s in the air', FAR >= (RULES.level.gap[1] + 0.2) * T, 'it must be longer than the widest gap');
  say('how far when the landing is a tile higher, a tile lower', inTiles(reachAt(FULL, T)) + ', ' + inTiles(reachAt(FULL, -T)), reachAt(FULL, T) > 0 && reachAt(FULL, T) < FAR && reachAt(FULL, -T) > FAR, 'higher ground is nearer, lower ground further');
  say('a short press (0.05 s), how high', short.toFixed(0) + ' units = ' + inTiles(short), short < HIGH * 0.6 && short >= T, 'a short press must be a clearly lower jump, and still clear one tile');
  say('a half-long press (0.15 s)', inTiles(half), half > short + 8 && half < HIGH - 8, 'the height should follow how long the button is held');
  say('the same jump at 10 frames a second', inTiles(slow), Math.abs(slow - HIGH) < 0.12 * HIGH, 'a slow phone must not change the jump'); }

console.log('-- every gap, step, row of spikes and coin in levels 1 to ' + LEVELS + ', ' + SEEDS + ' seeds each');
{ const kinds = { gap: 0, up: 0, down: 0, spikes: 0, bridge: 0 }, bad = [], rowsOf = {}; let widest = 0, highest = 0, tight = 9, tightIs = '', coins = 0, coinHigh = 0, coinBad = 0, noFirst = 0, cols = [0, 0];
  for (let n = 1; n <= LEVELS; n++) for (let seed = 1; seed <= SEEDS; seed++) {
    const L = Game.build(seed, n), top = tops(L); let last = 0;
    if (n === 1) cols[0] += L.cols / SEEDS; if (n === LEVELS) cols[1] += L.cols / SEEDS;
    for (let c = 1; c < L.cols; c++) {
      if (top[c] === -1) continue;
      const wide = (c - last - 1) * T, rise = (top[last] - top[c]) * T;
      if (wide > 0) {                                                            // a gap: the hero's middle must travel its width less its own width
        kinds.gap++; widest = Math.max(widest, wide); if (Game.tile(L, c, top[c] + 1) !== '#') kinds.bridge++;
        const reach = reachAt(FULL, rise), spare = (reach - (wide - HERO.w)) / SPEED;
        if (spare < tight) { tight = spare; tightIs = (wide / T) + ' tiles wide' + (rise ? ', landing ' + Math.abs(rise / T) + (rise > 0 ? ' higher' : ' lower') : ''); }
        if (reach < 0 || spare < 0.15) bad.push('level ' + n + ' seed ' + seed + ' column ' + c + ': a gap of ' + wide / T + ' with ' + spare.toFixed(2) + ' s');
      } else if (rise > 0) { kinds.up++; highest = Math.max(highest, rise); if (HIGH - rise < T / 2) bad.push('level ' + n + ' seed ' + seed + ' column ' + c + ': a step of ' + rise / T); }
      else if (rise < 0) kinds.down++;
      last = c;
    }
    for (let r = 0; r < L.rows; r++) for (let c = 0; c < L.cols; c++) if (Game.tile(L, c, r) === '^' && Game.tile(L, c - 1, r) !== '^') {
      let len = 1; while (Game.tile(L, c + len, r) === '^') len++; kinds.spikes++; rowsOf[len] = (rowsOf[len] || 0) + 1;
      if (Game.tile(L, c - 1, r + 1) !== '#' || Game.tile(L, c + len, r + 1) !== '#' || Game.tile(L, c - 2, r + 1) !== '#' || Game.tile(L, c + len + 1, r + 1) !== '#') bad.push('level ' + n + ' seed ' + seed + ': spikes without flat ground on both sides');
    }
    for (const k of L.coins) {                                                   // a coin: over the highest ground near it, by how much?
      let ground = L.rows; for (let c = Math.floor(k.x / T) - 3; c <= Math.floor(k.x / T) + 3; c++) if (c >= 0 && c < L.cols && top[c] >= 0) ground = Math.min(ground, top[c]);
      const over = ground * T - k.y; coins++; coinHigh = Math.max(coinHigh, over); if (over > HIGH + HERO.h - 10) coinBad++;
    }
    const firstGap = top.indexOf(-1), firstSpike = L.tiles.reduce((m, row) => { const i = row.indexOf('^'); return i >= 0 && i < m ? i : m; }, 1e9), firstUp = top.findIndex((t, c) => c > 0 && t >= 0 && top[c - 1] >= 0 && t < top[c - 1]);
    if (firstUp >= 0 && firstUp < Math.min(firstGap < 0 ? 1e9 : firstGap, firstSpike)) noFirst++;
  }
  say('what there is to jump', kinds.gap + ' gaps (' + kinds.bridge + ' of them onto a platform), ' + kinds.up + ' steps up, ' + kinds.down + ' steps down, ' + kinds.spikes + ' rows of spikes', kinds.gap > 0 && kinds.bridge > 0 && kinds.up > 0 && kinds.down > 0 && kinds.spikes > 0, 'every kind of obstacle should come');
  say('the widest gap against the jump', inTiles(widest) + ' against ' + inTiles(FAR), widest <= RULES.level.gap[1] * T, 'no gap may be wider than RULES.level.gap says');
  say('the tightest gap (' + tightIs + '), time to press in', tight.toFixed(2) + ' s, and ' + RULES.jump.coyote.toFixed(2) + ' s more after the edge', tight >= 0.15, 'under 0.15 s is frame-perfect; raise jump.speed or run.speed, or lower level.gap');
  say('the highest step against the jump', inTiles(highest) + ' against ' + inTiles(HIGH), HIGH - highest >= T / 2, 'a step needs half a tile to spare');
  for (const len of Object.keys(rowsOf)) {                                       // spikes: every place to press from, tried
    const rows = [' S' + ' '.repeat(13) + '^'.repeat(+len), '#'.repeat(30 + +len)]; let good = 0;
    for (let at = 15 * T - 200; at <= 15 * T; at += 2) { const s = hand(rows); let pressed = false; while (!s.over && s.hero.x < (17 + +len) * T && s.t < 9) { const press = !pressed && s.hero.x >= at; pressed = pressed || press; Game.step(s, DT, { x: 1, jump: pressed, press }); } if (s.lives === RULES.lives) good++; }
    say('a row of ' + len + ' spikes (' + rowsOf[len] + ' of them), time to press in', (good * 2 / SPEED).toFixed(2) + ' s', good * 2 / SPEED >= 0.15, 'under 0.15 s is frame-perfect; lower level.spikes or make spike.inset bigger');
  }
  say('gaps, steps and spikes outside the jump', bad.length ? bad.slice(0, 3).join('; ') : 'none', bad.length === 0, 'the level maker made something that cannot be jumped fairly');
  say('the highest coin over the ground near it', inTiles(coinHigh) + ' (the hero reaches ' + inTiles(HIGH + HERO.h) + '), out of reach: ' + coinBad + ' of ' + coins, coinBad === 0, 'every coin must be within a jump');
  say('levels where a step comes before the first gap or spikes', noFirst, noFirst === 0, 'the first obstacle must be one that has to be jumped');
  say('how long a level is', 'level 1 about ' + cols[0].toFixed(0) + ' tiles, level ' + LEVELS + ' about ' + cols[1].toFixed(0), cols[1] > cols[0] * 1.3, 'the levels should grow'); }

console.log('-- a person plays (runs right, jumps at edges, steps and spikes; misses the best spot by up to 0.06 s; needs 0.25 s to see after a landing)');
{ const a = share(CAREFUL, 1, 5), b = share(CAREFUL, 6, 10), c = share(HASTY, 1, 5), d = share(HASTY, 6, 10), e = share(CLUMSY, 1, 10);
  say('reaches the flag with three lives, ' + SEEDS + ' seeds a level', a.text, a.worst >= 0.9, 'a person must be able to finish the first levels on most seeds');
  say('  lives lost a level, coins taken, seconds a level', (a.sum.hurt / a.sum.tries).toFixed(2) + ', ' + Math.round(100 * a.sum.coins / a.sum.of) + ' %, ' + (a.sum.t / Math.max(1, a.sum.flag)).toFixed(0) + ' s', a.sum.coins / a.sum.of > 0.5, 'most coins should lie on the way');
  say('the same person on the harder levels', b.text, b.worst >= 0.8, 'the hardest levels must still be possible');
  say('one who never stops to look (hasty)', c.text + ', ' + (c.sum.hurt / c.sum.tries).toFixed(2) + ' lives lost a level', c.worst >= 0.8, 'the first levels should forgive running on');
  say('  and on the harder levels', d.text + ', ' + (d.sum.hurt / d.sum.tries).toFixed(2) + ' lives lost a level', d.worst >= 0.5 && d.sum.hurt > c.sum.hurt, 'the later levels should ask for more care than the first, and still be possible');
  say('one who misses by up to 0.1 s and needs 0.4 s to see', 'levels 1 to 10: ' + Math.round(100 * e.sum.flag / e.sum.tries) + ' % reached, ' + (e.sum.hurt / e.sum.tries).toFixed(2) + ' lives lost a level', e.sum.flag / e.sum.tries >= 0.8, 'a clumsy player should get through most levels too');
  const f = share(SHAKY, 1, 10), early = (f.per[0] + f.per[1] + f.per[2]) / (3 * SEEDS), late = (f.per[7] + f.per[8] + f.per[9]) / (3 * SEEDS);
  say('one with shaky timing (misses by up to 0.18 s)', f.text, early >= 0.85 && late < early, 'the first levels should be kind to shaky timing, and the last ones ask for better: it gets harder level by level');
  let levels = 0, lost = 0; for (let seed = 1; seed <= SEEDS; seed++) { const s = Game.make(seed), bot = person(seed, HASTY); while (!s.over && s.t < 300) Game.step(s, DT, bot(s)); levels += s.level.n - 1; lost += RULES.lives - s.lives; }
  say('a whole round by the hasty one, five minutes at most', (levels / SEEDS).toFixed(1) + ' levels finished, ' + (lost / SEEDS).toFixed(1) + ' lives lost', levels / SEEDS >= 3, 'a round should last a few levels'); }

console.log('-- a player who only runs to the right');
{ let flags = 0, over = 0, fall = 0, spikes = 0, tries = 0;
  for (let n = 1; n <= 5; n++) for (let seed = 1; seed <= SEEDS; seed++) { const s = Game.make(seed, n), r = attempt(s, runner, 120); tries++; if (r.flag) flags++; if (s.over) over++; fall += r.fall; spikes += r.spikes; }
  say('levels 1 to 5, ' + SEEDS + ' seeds each', flags + ' flags in ' + tries + ' tries; all lives lost in ' + over + ' (' + fall + ' falls, ' + spikes + ' times on spikes)', flags === 0 && over === tries && fall > 0 && spikes > 0 && fall + spikes === tries * RULES.lives, 'without jumping nobody may reach the flag: every level needs a gap or spikes before anything else'); }
{ const s = Game.make(3), x = s.hero.x; for (let i = 0; i < 60 * 30; i++) Game.step(s, DT, {});
  say('nobody presses for 30 s', 'lives ' + s.lives + ', score ' + s.score + ', moved ' + (s.hero.x - x).toFixed(1), s.lives === RULES.lives && s.score === 0 && s.hero.x === x && !s.over, 'standing still is safe and gives nothing'); }

console.log('-- coyote time and the jump buffer');
{ const late = wait => { const s = hand(ledge()); let off = -1, jumped = false; for (let i = 0; i < 400; i++) { if (!s.hero.ground && off < 0) off = s.t; const press = off >= 0 && s.t - off >= wait && s.t - off < wait + DT; if (Game.step(s, DT, { x: 1, jump: press, press }).some(e => e.type === 'jump')) jumped = true; } return jumped; };
  const C = RULES.jump.coyote;
  say('a press ' + (C * 0.6).toFixed(2) + ' s after running off the edge', late(C * 0.6) ? 'jumps' : 'falls', late(C * 0.6), 'coyote time: a jump must still work a moment after the edge');
  say('a press ' + (C + 0.08).toFixed(2) + ' s after the edge', late(C + 0.08) ? 'jumps' : 'falls', !late(C + 0.08), 'too late must be too late (jump.coyote)');
  const s = hand(ledge()); let jumps = 0, presses = 0; for (let i = 0; i < 400 && s.hero.y < 14 * T; i++) { const press = s.hero.x >= 12 * T - 2 && i % 4 === 0; presses += press ? 1 : 0; jumps += Game.step(s, DT, { x: 1, jump: true, press }).filter(e => e.type === 'jump').length; }
  say('pressing ' + presses + ' times from the edge and on through the air', jumps + ' jump', jumps === 1 && presses > 5, 'one jump for each time on the ground');
  const drop = [' S', '', '', '', '', '', '', '########']; const fall = Game.make(1, 1, Game.read(drop)); fall.hero.ground = false; let land = 0; while (!fall.hero.ground && fall.t < 5) Game.step(fall, DT, {}); land = fall.t;
  const early = before => { const q = Game.make(1, 1, Game.read(drop)); q.hero.ground = false; let jumped = false; while (q.t < land + 0.3) { const press = q.t >= land - before && q.t < land - before + DT; if (Game.step(q, DT, { jump: press, press }).some(e => e.type === 'jump')) jumped = true; } return jumped; };
  const B = RULES.jump.buffer;
  say('a press ' + (B * 0.6).toFixed(2) + ' s before landing (the fall takes ' + land.toFixed(2) + ' s)', early(B * 0.6) ? 'jumps as it lands' : 'is lost', early(B * 0.6), 'the jump buffer: a press just before landing must jump');
  say('a press ' + (B + 0.1).toFixed(2) + ' s before landing', early(B + 0.1) ? 'jumps' : 'is forgotten', !early(B + 0.1), 'a press long before landing must not jump (jump.buffer)'); }

console.log('-- nothing passes through a tile, at 10 frames a second too');
{ const rows = []; for (let r = 0; r < 30; r++) rows.push(r === 26 ? '###' : ''); rows[0] = ' S' + ' '.repeat(6);
  const s = hand(rows); s.hero.ground = false; let fastest = 0; for (let i = 0; i < 40; i++) { Game.step(s, 0.1, {}); fastest = Math.max(fastest, s.hero.vy); }
  say('a fall of 25 tiles onto a platform one tile thick', 'stands at row ' + (s.hero.y / T) + ', fastest ' + fastest.toFixed(0) + ' units a second', s.hero.ground && s.hero.y === 26 * T && fastest >= RULES.jump.maxFall - 1, 'it fell through');
  const w = hand(['        #', ' S      #', '#########']); for (let i = 0; i < 30; i++) Game.step(w, 0.1, { x: 1 });
  say('a run into a wall', 'stops at ' + w.hero.x + ' (the wall is at ' + 8 * T + ')', w.hero.x === 8 * T - HERO.w / 2, 'it went into the wall');
  const l = hand(['#        ', '# S      ', '#########']); for (let i = 0; i < 30; i++) Game.step(l, 0.1, { x: -1 });
  say('and into one on the left', 'stops at ' + l.hero.x, l.hero.x === T + HERO.w / 2, 'it went into the wall');
  const roof = dt => { const c = hand(['#####', '', ' S', '#####']); let top = 1e9, bad = 0; for (let i = 0; i < 1 / dt; i++) { Game.step(c, dt, { jump: true, press: i === 0 }); top = Math.min(top, c.hero.y - HERO.h); if (inGround(c)) bad++; } return { top, bad, at: T * (c.level.rows - 3) }; };
  const r60 = roof(DT), r10 = roof(0.1);
  say('a jump under a roof', 'the head gets to ' + r60.top.toFixed(1) + ' (the roof ends at ' + r60.at + '); at 10 frames a second ' + r10.top.toFixed(1), r60.top >= r60.at && r60.top < r60.at + 3 && r10.top >= r10.at && !r60.bad && !r10.bad, 'the head must stop at the roof');
  const e = hand(['', ' S', '######']); for (let i = 0; i < 100; i++) Game.step(e, 0.1, { x: -1 }); const left = e.hero.x; for (let i = 0; i < 100; i++) Game.step(e, 0.1, { x: 1 });
  say('the ends of a level', 'from ' + left + ' to ' + e.hero.x + ' of ' + e.level.cols * T, left === HERO.w / 2 && e.hero.x === e.level.cols * T - HERO.w / 2, 'the hero must stay inside the level');
  let inside = 0, steps = 0;
  for (const dt of [0.1, DT]) for (let seed = 1; seed <= 20; seed++) {           // a player who presses anything, on real levels
    const rng = Rng.seed(seed * 77); let q = Game.make(seed, 1 + seed % LEVELS), inp = { x: 1 };
    for (let i = 0; i < 600; i++) { if (i % 3 === 0) inp = { x: Rng.pick(rng, [1, 1, 1, 0, -1]), jump: Rng.chance(rng, 0.6), press: Rng.chance(rng, 0.3) }; Game.step(q, dt, inp); steps++; if (inGround(q)) inside++; if (q.over) q = Game.make(seed + i, 1 + i % LEVELS); }
  }
  say('a player who presses anything, ' + steps + ' frames at 10 and at 60 a second', inside + ' frames with the hero inside the ground', inside === 0, 'the hero got into a tile'); }

console.log('-- lives');
{ const rows = ['', ' S       ^      F', '####  ###########'], s = hand(rows); let ev = [];
  while (s.lives === RULES.lives && s.t < 5) ev = Game.step(s, DT, { x: 1 });
  say('running into a gap', 'lives ' + s.lives + ', back at ' + s.hero.x + ', ' + s.hero.y + ', then ' + s.wait.toFixed(2) + ' s of waiting', s.lives === RULES.lives - 1 && s.hero.x === 3.5 * T && s.hero.y === (s.level.rows - 1) * T && ev.some(e => e.type === 'hurt' && e.cause === 'fall') && ev.some(e => e.type === 'back') && s.wait > 0, 'a fall costs a life and puts the hero on the last safe ground (the last tile before the gap)');
  const x0 = s.hero.x; Game.step(s, DT, { x: 1, jump: true, press: true });
  say('pressing while it waits', 'moved ' + (s.hero.x - x0) + ', on the ground ' + s.hero.ground, s.hero.x === x0 && s.hero.ground, 'the hero must stand still for hurt.wait, so the player sees where it is');
  let pressed = false; while (s.lives === RULES.lives - 1 && s.t < 12 && s.goal <= 0) { const press = !pressed && s.wait <= 0 && s.hero.x >= 4 * T - 2; pressed = pressed || press; ev = Game.step(s, DT, { x: 1, jump: pressed && !s.hero.ground, press }); }
  say('over the gap, then into the spikes', 'lives ' + s.lives + ', back at ' + s.hero.x + ' (the spikes are at ' + 9 * T + ')', s.lives === RULES.lives - 2 && s.hero.x === 7.5 * T && ev.some(e => e.type === 'hurt' && e.cause === 'spikes'), 'spikes cost a life; the last safe ground is the last tile with no spikes beside it');
  while (!s.over && s.t < 20) ev = Game.step(s, DT, { x: 1 });
  say('the third time', 'over ' + s.over + ', lives ' + s.lives + ', events after it: ' + Game.step(s, DT, { x: 1 }).length, s.over && s.lives === 0 && ev.some(e => e.type === 'over'), 'three lives, then the round is over and stands still');
  const kind = hand(['', ' S   ^', '########']); kind.hero.x = 5 * T - HERO.w / 2 + RULES.spike.inset - 1; Game.step(kind, 0, {}); const near = kind.lives; kind.hero.x += 3; Game.step(kind, 0, {});
  say('a toe at the edge of the spikes', (near === RULES.lives ? 'is spared' : 'is hurt') + ', a step further ' + (kind.lives < RULES.lives ? 'is hurt' : 'is spared'), near === RULES.lives && kind.lives === RULES.lives - 1, 'the part that hurts is spike.inset narrower than the drawing'); }

console.log('-- points, the flag and the next level');
{ const s = hand(['', ' S o o  F  ', '###########']); let all = [];
  while (s.goal <= 0 && s.t < 9) all = all.concat(Game.step(s, DT, { x: 1 }));
  const want = 2 * RULES.score.coin + RULES.score.level;
  say('two coins and the flag', s.score + ' points, ' + all.filter(e => e.type === 'coin').length + ' coins, ' + all.filter(e => e.type === 'goal').length + ' flag', s.score === want && s.coins === 2 && all.filter(e => e.type === 'goal').length === 1, 'expected ' + want);
  const t0 = s.t; let next = null; while (s.t < t0 + RULES.goal.wait + 0.5 && !next) next = Game.step(s, DT, { x: 1 }).find(e => e.type === 'level');
  say('after the flag', 'level ' + s.level.n + ' after ' + (s.t - t0).toFixed(2) + ' s, the hero at ' + s.hero.x.toFixed(0) + ', score ' + s.score + ', lives ' + s.lives, !!next && s.level.n === 2 && Math.abs(s.t - t0 - RULES.goal.wait) < 0.05 && Math.abs(s.hero.x - s.level.start.x) < 1 && s.score === want && s.lives === RULES.lives, 'the next level starts after goal.wait; points and lives stay');
  const over = hand(['', ' S       F', '##########']); while (over.goal <= 0 && over.t < 9) Game.step(over, DT, { x: 1, jump: true, press: over.hero.ground });
  say('jumping all the way to the flag', (over.goal > 0 ? 'reached' : 'missed') + ' at ' + inTiles(over.hero.x), over.goal > 0 && over.hero.x < 10 * T, 'the flag must count at any height'); }

console.log('-- the same seed and the same presses are the same game');
{ const run = seed => { const s = Game.make(seed), bot = person(5, HASTY); while (!s.over && s.t < 60) Game.step(s, DT, bot(s)); return JSON.stringify(s); };
  const a = run(7), b = run(7), c = run(8);
  say('seed 7 twice', a === b ? 'the same game, ' + a.length + ' letters of state' : 'different', a === b, 'the rules must not use Math.random');
  say('seed 8 differs', String(a !== c), a !== c && Game.build(7, 1).tiles.join() !== Game.build(8, 1).tiles.join(), 'the seed does nothing');
  say('the levels of one seed differ', String(Game.build(7, 1).tiles.join() !== Game.build(7, 2).tiles.join()), Game.build(7, 1).tiles.join() !== Game.build(7, 2).tiles.join(), 'every level should be new');
  say('the state is plain data', String(JSON.stringify(JSON.parse(a)) === a), JSON.stringify(JSON.parse(a)) === a, 'the state must survive being saved and read'); }

console.log('-- the camera');
for (const [name, view] of [['a phone held upright', { w: 360, h: 800 }], ['a wide window', { w: 640, h: 360 }]]) {
  const s = Game.make(7), L = s.level; let out = 0, lost = 0, cam = View.camera(view, s);
  const across = view.w / cam.z / T, down = view.h / cam.z / T, groundAt = (cam.top + s.hero.y * cam.z) / view.h;
  for (let x = HERO.w / 2; x <= L.cols * T - HERO.w / 2; x += 7) { s.hero.x = x; cam = View.camera(view, s); if (cam.x < 0 || cam.x + cam.w > L.cols * T + 1e-6) out++; if (x < cam.x || x > cam.x + cam.w) lost++; }
  say(name + ': tiles seen', across.toFixed(1) + ' across, ' + down.toFixed(1) + ' up and down', across >= RULES.camera.across - 1e-9 && down >= RULES.camera.down - 1e-9, 'at least ' + RULES.camera.across + ' across and ' + RULES.camera.down + ' up and down');
  say(name + ': the ground is', Math.round(groundAt * 100) + ' % of the way down the screen', view.h > view.w ? groundAt > 0.55 && groundAt < 0.85 : cam.top === 0 && Math.abs(cam.bottom - view.h) < 1e-6, 'upright: the ground in the lower part with sky above; wide: the level fills the height');
  say(name + ': walking the whole level', out + ' places where the picture leaves the level, ' + lost + ' where the hero is out of it', out === 0 && lost === 0, 'the camera follows the hero and stops at the ends');
}
{ const view = { w: 360, h: 800 }, s = Game.make(7); s.hero.x = 1500; const there = View.camera(view, s).x; s.hero.x = 300; const here = View.camera(view, s).x; let x = there, frames = 0, wrong = 0;
  while (Math.abs(x - here) > 1 && frames < 600) { const next = View.camera(view, s, x, DT).x; if (next > x || next < here - 1e-6) wrong++; x = next; frames++; }
  say('the hero is put back 30 tiles: the picture glides there', 'in ' + (frames * DT).toFixed(2) + ' s, ' + wrong + ' frames going the wrong way', frames > 3 && frames * DT < 1 && wrong === 0 && View.camera(view, s, x, 0).x === x, 'it should glide, be there within a second, and stay where it is when no time passes'); }
{ const B = View.buttons({ w: 360, h: 800 });
  say('the boxes to press', 'pause ' + B.pause.w + ' x ' + B.pause.h + ', again ' + B.again.w + ' x ' + B.again.h + ' (and 8 around it)', Math.min(B.pause.w, B.pause.h) >= 60 && B.again.w >= 60 && B.again.h + 16 >= 60, 'a thing to press is at least 60 units across with its reach'); }

console.log('-- a level drawn by hand');
{ const L = Game.read(['        o', ' S  o      ^   F ', '######  #########'], 3), s = Game.make(1, 3, L), r = attempt(s, person(1, CAREFUL), 30);
  say('what was read', L.cols + ' columns, ' + L.rows + ' rows, ' + L.coins.length + ' coins, start at ' + L.start.x + ', flag at ' + L.flag.x, L.cols === 17 && L.rows === RULES.rows && L.coins.length === 2 && L.start.x === 1.5 * T && L.flag.x === 15.5 * T && L.n === 3, 'S is the start, F the flag, o a coin, # ground, ^ spikes; short levels get sky on top');
  say('the person plays it', (r.flag ? 'reaches the flag' : 'does not reach it') + ' with ' + r.coins + ' of ' + r.of + ' coins, ' + r.hurt + ' lives lost', r.flag && r.hurt === 0, 'a hand-made level plays like a made one'); }
