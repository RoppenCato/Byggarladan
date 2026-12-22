// The rules of the race, driven by bots in Node. It prints labelled values; a line that starts with !! is a fault
// (tests/run.js then fails the run). Read the values too: a number that looks odd is worth a look even when no line is marked.
// The base (finger, keys, save, sound) has its own tests in tests/grund.js.
const RULES = require('../src/rules.js'), Track = require('../src/track.js'), Game = require('../src/game.js'), View = require('../src/view.js');
const Pad = require('../grund/pad.js'), Save = require('../grund/save.js'), Rng = require('../grund/rng.js');
const DT = 1 / 60, C = RULES.car, T = RULES.track, EDGE = RULES.road.width / 2 + RULES.road.edge, SEEDS = 40, TOP = C.road.top;
const TALL = { w: 360, h: 800 }, WIDE = { w: 640, h: 360 };
function say(label, value, ok, why) { console.log((ok ? '   ' : '!! ') + label + ': ' + value + (ok ? '' : '   <- ' + why)); }
const f0 = v => v.toFixed(0), f1 = v => v.toFixed(1), f2 = v => v.toFixed(2), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const avg = a => a.reduce((x, y) => x + y, 0) / (a.length || 1), least = a => Math.min.apply(null, a), most = a => Math.max.apply(null, a);
const span = (a, f) => (f || f0)(least(a)) + ' to ' + (f || f0)(most(a)) + ', average ' + (f || f0)(avg(a));

// A driver like a person: looks at a point on the middle of the road a little ahead and steers at it, lifts and brakes for the
// bends it can see, eases off when the point ahead is further round than the car can turn, and does everything `react` late.
// nerve: how much of the tyres' grip it dares use; flat: never lifts; back: drives the track the wrong way round.
function person(o) {
  const hands = [], way = o.back ? -1 : 1;
  return (s, dt) => {
    const c = s.car, t = s.track, near = Track.nearest(t, c.x, c.y), v = Math.max(0, c.speed);
    const aim = Track.at(t, near.s + way * (o.reach + v * o.look)), far = Math.hypot(aim.x - c.x, aim.y - c.y) || 1;
    let turn = Math.atan2(aim.y - c.y, aim.x - c.x) - c.a; while (turn > Math.PI) turn -= 2 * Math.PI; while (turn < -Math.PI) turn += 2 * Math.PI;
    const wide = Math.sqrt(o.nerve * C.road.side * far / Math.max(1e-6, 2 * Math.abs(Math.sin(turn))));
    let allow = 1e9;
    for (let d = 0; d < o.see; d += t.step) {
      const k = Math.abs(Track.at(t, near.s + way * d).k); if (k < 1e-5) continue;
      const bend = Math.sqrt(o.nerve * C.road.side / k); allow = Math.min(allow, Math.sqrt(bend * bend + 2 * C.brake * o.foot * Math.max(0, d - v * o.react)));
    }
    const now = { steer: clamp(turn * o.gain, -1, 1), gas: !!o.flat || v < Math.min(allow, wide) - 4, brake: !o.flat && v > allow + 14 };
    hands.push(now); return hands.length > Math.round(o.react / (dt || DT)) ? hands.shift() : { steer: 0, gas: false, brake: false };
  };
}
const GOOD = { react: 0.2, nerve: 0.8, look: 0.3, reach: 50, gain: 2.2, see: 420, foot: 0.7 };      // someone who has driven the game a while
const SLOW = { react: 0.4, nerve: 0.55, look: 0.55, reach: 70, gain: 1.3, see: 520, foot: 0.45 };   // a first evening: late, careful, soft on the pedals
const FLAT = { react: 0.2, nerve: 1, look: 0.3, reach: 50, gain: 2.2, see: 0, foot: 1, flat: true }; // steers as well as the good one and never lifts
function race(seed, bot, o) {
  o = o || {}; const dt = o.dt || DT, s = o.state || Game.make(seed), n = { count: 0, go: 0, gate: 0, lap: 0, finish: 0, grass: 0, road: 0, missed: 0, back: 0 };
  const r = { s, n, longest: 0, wrong: 0, inputs: [], gates: [] }; let stay = 0;
  while (!s.over && s.t < (o.limit || 200) && !(o.until && o.until(s))) {
    const inp = bot(s, dt); if (o.keep) r.inputs.push(inp);
    Game.step(s, dt, inp).forEach(e => { n[e.type]++; if (e.type === 'gate') r.gates.push(e.gate); if (e.type === 'lap') r.gates.push(0); });
    stay = s.phase === 'race' && !s.car.onRoad ? stay + dt : 0; r.longest = Math.max(r.longest, stay); if (s.wrong > RULES.race.wrongAfter) r.wrong += dt;
  }
  return r;
}
function loose(s, far, speed, turned) {          // the car put on the road `far` round, rolling at `speed` along it (turned: facing the other way), the race on
  Game.place(s, far); const c = s.car; if (turned) c.a += Math.PI;
  c.vx = Math.cos(c.a) * speed; c.vy = Math.sin(c.a) * speed; c.speed = speed; s.phase = 'race'; s.count = 0; s.over = false; return s;
}
function free(s, speed, onRoad) {                // the car alone at 0, 0 pointing right, on road or on grass: for the car's own numbers (Game.drive knows no track)
  const c = s.car; c.x = 0; c.y = 0; c.a = 0; c.vx = speed; c.vy = 0; c.speed = speed; c.slip = 0; c.steer = 0; c.onRoad = onRoad !== false; return s;
}

console.log('-- the tracks of seeds 1 to ' + SEEDS);
const tracks = []; const t0 = Date.now(); for (let seed = 1; seed <= SEEDS; seed++) tracks.push(Track.make(seed)); const makeMs = (Date.now() - t0) / SEEDS;
function cuts(ax, ay, bx, by, cx, cy, dx, dy) {  // do the pieces a-b and c-d cross?
  const d = (bx - ax) * (dy - cy) - (by - ay) * (dx - cx); if (!d) return false;
  const u = ((cx - ax) * (dy - cy) - (cy - ay) * (dx - cx)) / d, w = ((cx - ax) * (by - ay) - (cy - ay) * (bx - ax)) / d;
  return u >= 0 && u <= 1 && w >= 0 && w <= 1;
}
function crossings(t) {
  let n = 0;
  for (let i = 0; i < t.n; i++) for (let j = i + 2; j < t.n; j++) {
    if (i === 0 && j === t.n - 1) continue;
    const a = (i + 1) % t.n, b = (j + 1) % t.n; if (cuts(t.x[i], t.y[i], t.x[a], t.y[a], t.x[j], t.y[j], t.x[b], t.y[b])) n++;
  }
  return n;
}
function tightest(t) {                           // the tightest bend, measured another way than the track maker does: the circle through three points 30 apart
  let r = 1e9;
  for (let i = 0; i < t.n; i++) {
    const a = (i + t.n - 3) % t.n, b = (i + 3) % t.n, ab = Math.hypot(t.x[i] - t.x[a], t.y[i] - t.y[a]), bc = Math.hypot(t.x[b] - t.x[i], t.y[b] - t.y[i]), ca = Math.hypot(t.x[a] - t.x[b], t.y[a] - t.y[b]);
    const twice = Math.abs((t.x[i] - t.x[a]) * (t.y[b] - t.y[a]) - (t.y[i] - t.y[a]) * (t.x[b] - t.x[a])); if (twice > 1e-9) r = Math.min(r, ab * bc * ca / (2 * twice));
  }
  return r;
}
function nearestParts(t) {                       // how near two different parts of the road come (parts more than half a tightest circle apart along it)
  const skip = Math.ceil(Math.PI * Track.limit() / t.step); let d = 1e9;
  for (let i = 0; i < t.n; i++) for (let j = i + skip; j <= i + t.n - skip && j < t.n; j++) d = Math.min(d, Math.hypot(t.x[i] - t.x[j], t.y[i] - t.y[j]));
  return d;
}
function uneven(t) { let w = 0; for (let i = 0; i < t.n; i++) { const j = (i + 1) % t.n; w = Math.max(w, Math.abs(Math.hypot(t.x[j] - t.x[i], t.y[j] - t.y[i]) / t.step - 1)); } return w; }
function startBend(t) { let k = 0; for (let d = -T.straight[0]; d <= T.straight[1]; d += t.step) k = Math.max(k, Math.abs(Track.at(t, d).k)); return 1 / Math.max(k, 1e-9); }
function gateTrouble(t) {                        // places on a checkpoint's line that lie on another part of the road (a car there would be counted wrongly)
  let bad = 0;
  for (const g of t.gates) for (let o = -g.half; o <= g.half; o += 6) {
    const near = Track.nearest(t, g.x - g.ty * o, g.y + g.tx * o); let gap = Math.abs(near.i - g.i); gap = Math.min(gap, t.n - gap) * t.step;
    if (near.d <= EDGE && gap > 200) bad++;
  }
  return bad;
}
function decorTrouble(t) {
  let onRoad = 0, onEach = 0;
  t.decor.forEach((d, i) => { if (Track.nearest(t, d.x, d.y).d < EDGE + d.r) onRoad++; for (let j = 0; j < i; j++) if (Math.hypot(d.x - t.decor[j].x, d.y - t.decor[j].y) < d.r + t.decor[j].r) onEach++; });
  return { onRoad, onEach };
}
{ const limit = T.bendSpeed * T.bendSpeed / C.road.side, minR = tracks.map(t => t.minR), own = tracks.map(tightest), len = tracks.map(t => t.len);
  say('the tightest bend a road may have', f0(limit) + ' units: the circle the car holds at ' + T.bendSpeed + ' units a second (' + f0(T.bendSpeed / TOP * 100) + '% of its top speed)', Math.abs(limit - Track.limit()) < 1e-9 && T.bendSpeed >= 0.5 * TOP && limit > C.turn.tight, 'the limit must come from the car: a bend it can take at a sensible speed, at least half its top');
  say('tracks that cross themselves', tracks.filter(t => crossings(t) > 0).length + ' of ' + SEEDS, tracks.every(t => crossings(t) === 0), 'a road must never cross itself');
  say('nearest two parts of a road come', f0(least(tracks.map(nearestParts))) + ' units, middle to middle (the road with its lines is ' + 2 * EDGE + ' wide)', least(tracks.map(nearestParts)) >= T.apart * RULES.road.width, 'two parts of the road are too near: raise track.apart');
  say('tightest bend of each track (radius)', span(minR) + '; measured another way ' + span(own), least(minR) >= limit && least(own) >= limit * 0.95, 'a bend is tighter than the car can take at track.bendSpeed');
  say('tracks with a bend that needs the brake (under ' + T.brakeBend + ')', tracks.filter(t => t.minR <= T.brakeBend).length + ' of ' + SEEDS, tracks.every(t => t.minR <= T.brakeBend), 'a track with only wide bends is driven with the gas held down');
  say('one lap is', span(len) + ' units', least(len) >= T.length[0] && most(len) <= T.length[1], 'outside track.length');
  say('tracks that still break a rule', tracks.filter(t => Track.fault(t)).length + ' of ' + SEEDS + ', most tries needed ' + most(tracks.map(t => t.tries)) + ' of ' + T.tries, tracks.every(t => !Track.fault(t)) && most(tracks.map(t => t.tries)) < T.tries, 'the maker ran out of tries and fell back on the oval');
  say('the road\'s points are evenly spread', 'at most ' + f1(most(tracks.map(uneven)) * 100) + '% off, ' + f0(avg(tracks.map(t => t.n))) + ' points a track', most(tracks.map(uneven)) < 0.03, 'the points must be one step apart all the way round, the last to the first too');
  say('the start points up the screen', tracks.filter(t => Math.hypot(t.tx[0], t.ty[0] + 1) < 0.02).length + ' of ' + SEEDS, tracks.every(t => Math.hypot(t.tx[0], t.ty[0] + 1) < 0.02), 'the start must point north');
  say('the gentlest the start stretch bends (radius)', 'at least ' + f0(least(tracks.map(startBend))), least(tracks.map(startBend)) >= 2 * limit, 'the start should be nearly straight');
  say('checkpoints', tracks[0].gates.length + ' a track, ' + f0(least(tracks.map(t => t.len / t.gates.length))) + ' units apart at the least; places where one reaches another part of the road: ' + tracks.reduce((n, t) => n + gateTrouble(t), 0), tracks.every(t => t.gates.length === RULES.race.gates && t.gates[0].i === 0 && gateTrouble(t) === 0), 'a checkpoint line must only lie over its own piece of road');
  const dec = tracks.map(decorTrouble), trees = tracks.map(t => t.decor.filter(d => d.kind === 'tree').length), tyres = tracks.map(t => t.decor.filter(d => d.kind === 'tyres').length);
  say('things beside the road', 'trees ' + span(trees) + '; tyre stacks ' + span(tyres) + '; on the road ' + dec.reduce((n, d) => n + d.onRoad, 0) + ', on each other ' + dec.reduce((n, d) => n + d.onEach, 0), dec.every(d => !d.onRoad && !d.onEach) && least(trees) >= 20 && least(tyres) >= 4, 'nothing may stand on the road or on another thing, and every track needs some');
  const again = Track.make(7), other = Track.make(8), same = JSON.stringify(again) === JSON.stringify(tracks[6]);
  say('seed 7 twice is the same road, seed 8 another', same + ', ' + (JSON.stringify(other.x) !== JSON.stringify(again.x)), same && JSON.stringify(other.x) !== JSON.stringify(again.x), 'the track must come from the seed alone');
  say('making a track takes', f1(makeMs) + ' ms', makeMs < 200, 'too slow for a start screen'); }

console.log('-- the car alone (no track)');
{ const s = Game.make(7); let t = 0;
  free(s, 0); while (s.car.speed < 0.95 * TOP && t < 20) { Game.drive(s, DT, { gas: true }); t += DT; }
  say('from standing to 95% of the top speed', f2(t) + ' s over ' + f0(s.car.x) + ' units (' + f1(s.car.x / C.long) + ' car lengths)', t > 1 && t < 4, 'a car that takes a whole straight to get going is dull; one that is there at once has no weight');
  free(s, 0); for (let i = 0; i < 1200; i++) Game.drive(s, DT, { gas: true });
  say('top speed on the road', f0(s.car.speed) + ' (shown as ' + f0(s.car.speed * RULES.hud.kmh) + ' ' + RULES.text.kmh + ')', Math.abs(s.car.speed - TOP) < 1e-6, 'the gas must take it to car.road.top and hold it there');
  free(s, TOP); t = 0; while (s.car.speed > 0 && t < 20) { Game.drive(s, DT, { brake: true }); t += DT; }
  say('braking from the top speed to a stop', f2(t) + ' s over ' + f0(s.car.x) + ' units (' + f1(s.car.x / C.long) + ' car lengths)', t < 2 && s.car.x > C.long, 'the brake should bite, and still take a moment');
  free(s, TOP); t = 0; while (s.car.speed > 0 && t < 60) { Game.drive(s, DT, {}); t += DT; }
  say('rolling from the top speed to a stop with no pedal', f1(t) + ' s over ' + f0(s.car.x) + ' units', t > 1.5 && t < 20, 'lifting off should slow the car, gently');
  free(s, 0); for (let i = 0; i < 120; i++) Game.drive(s, DT, { steer: 1 });
  say('full lock standing still for 2 s turns the car', f2(s.car.a) + ' radians, moved ' + f1(Math.hypot(s.car.x, s.car.y)), s.car.a === 0 && s.car.x === 0, 'a car does not turn on the spot');
  const circle = v => { free(s, v); s.car.steer = 1; const a0 = s.car.a; Game.drive(s, 1e-4, { steer: 1 }); return v / ((s.car.a - a0) / 1e-4); };
  say('the circle it turns at full lock (radius)', 'at 40: ' + f0(circle(40)) + ', at ' + T.bendSpeed + ': ' + f0(circle(T.bendSpeed)) + ', at ' + TOP + ': ' + f0(circle(TOP)), Math.abs(circle(40) - C.turn.tight) < 0.5 && Math.abs(circle(T.bendSpeed) - Track.limit()) < 0.5 && circle(TOP) > 1.5 * circle(T.bendSpeed), 'slow: car.turn.tight; fast: speed x speed / car.road.side, so more speed is a wider bend');
  free(s, 200); s.car.vy = 100; t = 0; while (t < 0.25 - 1e-9) { Game.drive(s, DT, { gas: true }); t += DT; }
  say('a sideways slide of 100 after a quarter second', f0(Math.abs(s.car.slip)) + ' on the road', Math.abs(s.car.slip) < 30 && Math.abs(s.car.slip) > 1, 'over 30 left is ice; under 1 is rails with no slide to see');
  free(s, 100, false); s.car.vy = 100; t = 0; while (t < 0.25 - 1e-9) { Game.drive(s, DT, { gas: true }); t += DT; }
  say('the same slide on the grass', f0(Math.abs(s.car.slip)), Math.abs(s.car.slip) > 30, 'the grass should be looser than the road');
  free(s, 120); let still = 0, turnedAt = 0; t = 0; while (t < 3) { Game.drive(s, DT, { brake: true }); t += DT; if (s.car.speed === 0) still++; if (!turnedAt && s.car.speed < 0) turnedAt = t; }
  say('the brake held from 120', 'backing after ' + f2(turnedAt) + ' s, then ' + f0(s.car.speed) + '; frames standing at exactly nothing ' + still, turnedAt > 0 && Math.abs(s.car.speed + C.reverse.top) < 1e-6 && still <= 1, 'the brake stops the car and then backs it, in one go, up to car.reverse.top');
  t = 0; while (s.car.speed <= 0 && t < 5) { Game.drive(s, DT, { gas: true }); t += DT; }
  say('the gas from full reverse', 'going forwards after ' + f2(t) + ' s', t < 1, 'the gas must turn a backing car round quickly');
  free(s, 0, false); for (let i = 0; i < 600; i++) Game.drive(s, DT, { gas: true });
  const grassTop = s.car.speed; free(s, TOP, false); t = 0; while (s.car.speed > 1.1 * C.grass.top && t < 9) { Game.drive(s, DT, { gas: true }); t += DT; }
  say('top speed on the grass', f0(grassTop) + ' (' + f0(grassTop / TOP * 100) + '% of the road\'s); coming on at the top speed it is down there after ' + f2(t) + ' s over ' + f0(s.car.x) + ' units', Math.abs(grassTop - C.grass.top) < 1e-6 && grassTop <= 0.5 * TOP && grassTop >= 0.2 * TOP && t < 1.5, 'the grass must be clearly slower, at once, and never a stop');
  const pulls = [C.road.gas[0], C.road.gas[1], C.grass.gas[0], C.grass.gas[1], C.reverse.gas];
  say('the weakest the gas ever pulls', least(pulls) + ' units a second each second', least(pulls) > 0, 'a pull of nothing somewhere is a car that can get stuck'); }

console.log('-- the countdown');
{ const s = Game.make(7), x = s.car.x, y = s.car.y, seen = []; let t = 0, moved = 0;
  while (s.phase === 'count' && t < 20) { Game.step(s, DT, { gas: true, steer: 1 }).forEach(e => seen.push(e.type === 'count' ? e.n : e.type)); t += DT; moved = Math.max(moved, Math.hypot(s.car.x - x, s.car.y - y)); }
  say('what is counted', seen.join(' ') + ' in ' + f2(t) + ' s', seen.join(' ') === '3 2 1 go' && Math.abs(t - RULES.race.count * RULES.race.countStep) < 2 * DT, 'three, two, one, go');
  say('the car with the gas held through it', 'moved ' + moved + ', clock ' + s.t, moved === 0 && s.t === 0, 'the car and the clock wait for go');
  const near = Track.nearest(s.track, x, y), g = s.track.gates[0], behind = (x - g.x) * g.tx + (y - g.y) * g.ty;
  say('the car waits', f0(-behind) + ' units behind the line, ' + f1(near.d) + ' from the middle of the road', Math.abs(behind + T.grid) < 2 && near.d < 2 && C.long / 2 < T.grid, 'on the road, its nose behind the line'); }

console.log('-- drivers: three laps on ' + SEEDS + ' tracks');
const runs = {};
for (const [name, o] of [['good', GOOD], ['slow', SLOW], ['flat', FLAT]]) { runs[name] = []; for (let seed = 1; seed <= SEEDS; seed++) runs[name].push(race(seed, person(o))); }
function told(name, what, rs) {
  const done = rs.filter(r => r.s.over), laps = [].concat.apply([], done.map(r => r.s.laps)), grass = rs.map(r => r.s.grassT), off = rs.filter(r => r.s.grassT > 0).length;
  console.log('   ' + name + ' (' + what + '): finished ' + done.length + ' of ' + rs.length + '; three laps ' + span(done.map(r => r.s.total), f1) + ' s; a lap ' + span(laps, f1) + ' s');
  console.log('      on the grass on ' + off + ' tracks, ' + f2(avg(grass)) + ' s a race on average (' + f1(avg(rs.map(r => r.s.grassT / Math.max(1, r.s.t))) * 100) + '% of the time), longest single stay ' + f2(most(rs.map(r => r.longest))) + ' s');
  return { done: done.length, total: avg(done.map(r => r.s.total)), off, longest: most(rs.map(r => r.longest)), share: avg(rs.map(r => r.s.grassT / Math.max(1, r.s.t))), laps };
}
{ const good = told('a good driver', 'sees 0.2 s late, uses 80% of the grip', runs.good), slow = told('a slow driver', 'sees 0.4 s late, uses 55% of the grip, soft on the brake', runs.slow), flat = told('gas held down', 'steers like the good driver, never lifts', runs.flat);
  say('the good driver finishes', good.done + ' of ' + SEEDS + ', share of the time on grass ' + f1(good.share * 100) + '%, longest stay ' + f2(good.longest) + ' s', good.done >= 0.9 * SEEDS && good.share < 0.02 && good.longest < 2, 'someone who drives well must get round nearly every track on the road; check the driver before the game');
  say('the slow driver finishes', slow.done + ' of ' + SEEDS + ', share of the time on grass ' + f1(slow.share * 100) + '%, longest stay ' + f2(slow.longest) + ' s', slow.done >= 0.9 * SEEDS && slow.share < 0.05 && slow.longest < 4, 'a careful beginner must get round too');
  say('a lap takes the good driver', span(good.laps, f1) + ' s, a round ' + f0(good.total) + ' s on average', least(good.laps) > 8 && most(good.laps) < 45, 'a lap under 8 s is over before it is seen, over 45 s is a long way for one mistake');
  say('the gas held down leaves the road', 'on ' + flat.off + ' of ' + SEEDS + ' tracks, ' + f1(avg(runs.flat.map(r => r.s.grassT))) + ' s on the grass a race', flat.off === SEEDS, 'every track must have a bend that needs the brake');
  say('and still gets round', flat.done + ' of ' + SEEDS + ' finish', flat.done === SEEDS, 'the grass slows, it never stops');
  const lost = runs.flat.filter((r, i) => r.s.over && runs.good[i].s.over && r.s.total < runs.good[i].s.total).length;
  say('lifting pays', 'the good driver is ' + f1((flat.total / good.total - 1) * 100) + '% faster than the gas held down, and slower on ' + lost + ' of ' + SEEDS + ' tracks', flat.total > good.total * 1.04 && lost <= SEEDS / 4, 'if never lifting is as fast, the grass costs too little (car.grass.top, car.grass.slow)');
  say('practice pays', 'the good driver is ' + f1((slow.total / good.total - 1) * 100) + '% faster than the slow one', slow.total > good.total * 1.03, 'there must be time to find');
  const hands = []; for (let seed = 1; seed <= SEEDS; seed++) hands.push(race(seed, () => ({ steer: 0, gas: true, brake: false }), { limit: 30 }));
  say('gas held and the wheel never touched', 'off the road on ' + hands.filter(r => r.s.grassT > 0).length + ' of ' + SEEDS + ' tracks, laps counted ' + most(hands.map(r => r.s.lap)) + ' at the most, put back on the road ' + hands.reduce((n, r) => n + r.n.back, 0) + ' times', hands.every(r => r.s.grassT > 0 && r.s.lap === 0), 'a car nobody steers must leave the road and count nothing'); }

console.log('-- laps and checkpoints');
{ const N = RULES.race.gates, lapLen = tracks[2].len;
  const a = race(3, person(GOOD));
  say('a proper race passes the checkpoints as', a.gates.slice(0, N + 1).join(' ') + ' ..., ' + a.n.gate + ' checkpoints and ' + a.n.lap + ' laps in all, missed ' + a.n.missed, a.gates.join('') === ('1234567'.slice(0, N - 1) + '0').repeat(RULES.race.laps) && a.n.lap === RULES.race.laps && a.n.finish === 1 && a.n.missed === 0, 'every checkpoint once a lap, in order, the line last');
  say('its laps add up to its time', a.s.laps.map(f2).join(' + ') + ' = ' + f2(a.s.total) + ', best ' + f2(a.s.bestLap), Math.abs(a.s.laps.reduce((x, y) => x + y, 0) - a.s.total) < 1e-9 && a.s.bestLap === least(a.s.laps), 'the total is the three laps, the best lap the least of them');
  const b = race(3, person(GOOD), { until: s => s.t > 1.2 }), bLine = b.s.track.gates[0], bPast = (b.s.car.x - bLine.x) * bLine.tx + (b.s.car.y - bLine.y) * bLine.ty;
  say('over the line from the grid', f0(bPast) + ' units past it: laps ' + b.s.lap + ', next checkpoint ' + b.s.next, bPast > 0 && b.s.lap === 0 && b.s.next === 1, 'the first crossing starts lap 1, it is not a lap');
  /* a checkpoint skipped: driven to the third, lifted over it to just before the fourth, then driven on */
  const c = race(3, person(GOOD), { until: s => s.next === 3 }), s = c.s, g4 = s.track.gates[4].i * s.track.step;
  loose(s, g4 - 40, 0); let bot = person(GOOD), was = 0, wraps = 0, missed = 0, lapsAtLine = -1, guard = 0;
  while (wraps < 2 && guard++ < 20000) { const ev = Game.step(s, DT, bot(s, DT)); ev.forEach(e => { if (e.type === 'missed') missed++; }); const at = Track.nearest(s.track, s.car.x, s.car.y).s; if (was > lapLen * 0.8 && at < lapLen * 0.2) { wraps++; if (wraps === 1) lapsAtLine = s.lap; } was = at; }
  say('one checkpoint skipped, then over the line', 'laps ' + lapsAtLine + ', told "missed" ' + missed + ' time', lapsAtLine === 0 && missed === 1, 'a lap with a checkpoint skipped is no lap, and the player is told once');
  say('driven round again past the one skipped', 'laps ' + s.lap + ', lap time ' + f1(s.laps[0] || 0) + ' s', s.lap === 1 && s.laps[0] > a.s.laps[0] * 1.5, 'going back for the checkpoint makes the lap count, with all the time it took');
  /* the wrong way */
  const w = race(3, person(Object.assign({ back: true }, GOOD)), { limit: 60 }), goneRound = w.s.t;
  say('a minute driven the wrong way round', 'laps ' + w.s.lap + ', checkpoints ' + w.n.gate + ', told "wrong way" for ' + f0(w.wrong) + ' s of ' + f0(goneRound), w.s.lap === 0 && w.n.gate === 0 && w.s.next === 1 && w.wrong > 30, 'backwards counts nothing and the player is told');
  const d = Game.make(3); d.next = 0; loose(d, 50, 150, true); for (let i = 0; i < 90; i++) Game.step(d, DT, { gas: true });
  const dBehind = (d.car.x - d.track.gates[0].x) * d.track.gates[0].tx + (d.car.y - d.track.gates[0].y) * d.track.gates[0].ty;
  say('over the line backwards with every checkpoint done', 'laps ' + d.lap + ' (the car is now ' + f0(-dBehind) + ' behind the line)', d.lap === 0 && dBehind < -20 && d.next === 0, 'the line counts only the road\'s way');
  const e = Game.make(3); e.next = 0; loose(e, 40, 0); for (let i = 0; i < 150; i++) Game.step(e, DT, { brake: true });
  const eLap0 = e.lap; for (let i = 0; i < 150; i++) Game.step(e, DT, { gas: true }); const eLap1 = e.lap;
  for (let i = 0; i < 150; i++) Game.step(e, DT, { brake: true }); for (let i = 0; i < 150; i++) Game.step(e, DT, { gas: true });
  say('backed over the line, forwards over it, and the same again', 'laps ' + eLap0 + ', then ' + eLap1 + ', then ' + e.lap, eLap0 === 0 && eLap1 === 1 && e.lap === 1, 'backing over the line is nothing, and the line counts once a lap');
  /* the clock is read at the line, not at the frame's end */
  const times = [1 / 60, 1 / 30, 0.1].map(dt => { const q = Game.make(3); q.next = 0; loose(q, -100, TOP); q.t = 10; const g = q.track.gates[0], want = 10 - ((q.car.x - g.x) * g.tx + (q.car.y - g.y) * g.ty) / (q.car.vx * g.tx + q.car.vy * g.ty); for (let i = 0; i < 60 && !q.lap; i++) Game.step(q, dt, { gas: true }); return Math.abs((q.laps[0] || 0) - want); });
  say('a lap time is off by at most', most(times).toExponential(1) + ' s at 60, 30 and 10 frames a second', most(times) < 1e-6, 'the lap time must not depend on where the frames fall'); }

console.log('-- the car never gets stuck');
{ const rng = Rng.seed(99); let places = 0, gasBad = 0, lockBad = 0, backBad = 0, home = 0, longest = 0;
  for (let seed = 1; seed <= 10; seed++) {
    const s = Game.make(seed), t = s.track;
    for (let k = 0; k < 30; k++) {
      let x, y, d; do { x = t.box.x - 250 + Rng.next(rng) * (t.box.w + 500); y = t.box.y - 250 + Rng.next(rng) * (t.box.h + 500); d = Track.nearest(t, x, y).d; } while (d < EDGE + 5 || d > T.lost - 60);
      const a = Rng.next(rng) * Math.PI * 2, put = () => { const c = s.car; s.phase = 'race'; s.over = false; c.x = x; c.y = y; c.a = a; c.vx = 0; c.vy = 0; c.speed = 0; c.slip = 0; c.steer = 0; c.onRoad = false; };
      places++;
      put(); for (let i = 0; i < 180; i++) Game.step(s, DT, { gas: true }); if (!s.car.onRoad && s.car.speed < 0.9 * C.grass.top) gasBad++;
      put(); for (let i = 0; i < 180; i++) Game.step(s, DT, { gas: true, steer: 1 }); if (!s.car.onRoad && s.car.speed < 0.9 * C.grass.top) lockBad++;
      put(); for (let i = 0; i < 180; i++) Game.step(s, DT, { brake: true }); if (!s.car.onRoad && s.car.speed > -0.9 * C.reverse.top) backBad++;
      put(); const bot = person(GOOD); let time = 0; while (!s.car.onRoad && time < 30) { Game.step(s, DT, bot(s, DT)); time += DT; } if (s.car.onRoad) home++; longest = Math.max(longest, time);
    }
  }
  say('from ' + places + ' places on the grass, pointing any way, standing still', 'full gas 3 s: stuck ' + gasBad + '; full gas and full lock: stuck ' + lockBad + '; backing: stuck ' + backBad, gasBad + lockBad + backBad === 0, 'after 3 s the car must be on the road or going at the grass\'s speed');
  say('a driver gets back to the road', 'from ' + home + ' of ' + places + ', the longest way took ' + f1(longest) + ' s', home === places && longest < 20, 'the road must be reachable from anywhere');
  const s = Game.make(4), t = s.track; race(4, person(GOOD), { state: s, until: q => q.next === 3 });
  const c = s.car; c.x = t.box.x - T.lost - 300; c.y = 0; c.vx = -80; c.vy = 0; const ev = Game.step(s, DT, { gas: true }), near = Track.nearest(t, c.x, c.y), g = t.gates[2];
  say('lost far out (over ' + T.lost + ' from the road)', 'told "' + ev.map(e => e.type).join(' ') + '", now ' + f1(near.d) + ' from the middle of the road, ' + f0(Math.hypot(c.x - g.x, c.y - g.y)) + ' past the last checkpoint passed, speed ' + c.speed + ', next checkpoint ' + s.next, ev.some(e => e.type === 'back') && near.d < 2 && Math.hypot(c.x - g.x, c.y - g.y) < 2 * C.long && c.speed === 0 && s.next === 3, 'a lost car is put back at the last checkpoint it passed, standing still, nothing won'); }

console.log('-- the same seed and the same hands are the same race');
{ const rnd = Math.random; Math.random = () => { throw new Error('the rules asked Math.random'); };
  let a, b, c, d, asked = '';
  try {
    a = race(7, person(GOOD), { keep: true }); b = race(7, person(GOOD));
    const s = Game.make(7); let i = 0, copy = s; for (; i < a.inputs.length; i++) { if (i === 1000) copy = JSON.parse(JSON.stringify(copy)); Game.step(copy, DT, a.inputs[i]); } c = copy;
    d = race(8, person(GOOD));
  } catch (e) { asked = e.message; }
  Math.random = rnd;
  say('the rules and the track maker ask Math.random', asked ? 'yes' : 'never', !asked, 'everything random must come from the seed');
  if (!asked) {
    say('seed 7 twice', f2(a.s.total) + ' and ' + f2(b.s.total), JSON.stringify(a.s) === JSON.stringify(b.s), 'the same seed and the same hands must give the same race to the last number');
    say('the state taken out as text in the middle and put back', f2(c.total) + ' against ' + f2(a.s.total), JSON.stringify(c) === JSON.stringify(a.s), 'the state must be plain data, all of it');
    say('seed 8 differs', f2(d.s.total) + ' on a lap of ' + f0(d.s.track.len) + ' against ' + f0(a.s.track.len), d.s.total !== a.s.total && d.s.track.len !== a.s.track.len, 'the seed does nothing');
  } }

console.log('-- a slow phone: frames a tenth of a second long');
{ let tried = 0, counted = 0;
  for (const seed of [1, 2, 3, 4, 5]) {
    const s = Game.make(seed), t = s.track;
    for (let i = 0; i < t.gates.length; i++) for (let off = 0.5; off < 36; off += 1.7) {
      loose(s, t.gates[i].i * t.step - off, TOP); s.next = i; s.lap = 0; s.laps = []; s.missed = false;
      for (let k = 0; k < 2; k++) Game.step(s, 0.1, { gas: true });
      tried++; if (s.next === (i + 1) % t.gates.length) counted++;
    }
  }
  say('checkpoints crossed at the top speed (' + f0(TOP * 0.1) + ' units a frame)', counted + ' of ' + tried + ' counted', counted === tried, 'a long frame must not carry the car through a checkpoint');
  const g = tracks[0].gates[3], hit = Game.crossed(g, g.x - g.tx * 900, g.y - g.ty * 900, g.x + g.tx * 900, g.y + g.ty * 900), wrong = Game.crossed(g, g.x + g.tx * 900, g.y + g.ty * 900, g.x - g.tx * 900, g.y - g.ty * 900), beside = Game.crossed(g, g.x - g.tx * 9 - g.ty * (g.half + 5), g.y - g.ty * 9 + g.tx * (g.half + 5), g.x + g.tx * 9 - g.ty * (g.half + 5), g.y + g.ty * 9 + g.tx * (g.half + 5));
  say('one move of 1800 units over a checkpoint', 'the road\'s way ' + f2(hit) + ' (the share of the move at the line), the other way ' + wrong + ', past its end ' + beside, Math.abs(hit - 0.5) < 1e-9 && wrong === -1 && beside === -1, 'the whole move is tested, one way only, no wider than the checkpoint');
  const rs = []; for (let seed = 1; seed <= 10; seed++) rs.push(race(seed, person(GOOD), { dt: 0.1 }));
  const fine = rs.filter(r => r.s.over && r.n.gate === (RULES.race.gates - 1) * RULES.race.laps && r.n.missed === 0).length;
  say('the good driver at 10 frames a second', 'finishes ' + rs.filter(r => r.s.over).length + ' of 10 with every checkpoint counted on ' + fine + '; three laps ' + f1(avg(rs.filter(r => r.s.over).map(r => r.s.total))) + ' s against ' + f1(avg(runs.good.slice(0, 10).map(r => r.s.total))) + ' s at 60; on the grass ' + f1(avg(rs.map(r => r.s.grassT))) + ' s a race', fine >= 9, 'the game must still be drivable, and counted right, on a slow phone'); }

console.log('-- the screen: an upright phone (360 x 800) and a wide window (640 x 360)');
{ Pad.setup({ stick: 'sideways', reach: RULES.pad.reach, buttons: [{ action: 'a', label: RULES.text.gas }, { action: 'b', label: RULES.text.brake }] });
  const inside = (b, v, reach) => b.x - reach >= 0 && b.y - reach >= 0 && b.x + b.w + reach <= v.w && b.y + b.h + reach <= v.h;
  for (const [name, v] of [['phone', TALL], ['wide', WIDE]]) {
    const B = View.buttons(v), pads = Pad.boxes(v), size = (b, reach) => Math.min(b.w, b.h) + 2 * reach;
    const padOk = pads.length === 2 && pads.every(p => 2 * p.r >= 60 && p.x - p.r >= 0 && p.x + p.r <= v.w && p.y + p.r <= v.h) && Math.hypot(pads[0].x - pads[1].x, pads[0].y - pads[1].y) >= pads[0].r + pads[1].r;
    say(name + ': the pause button', size(B.pause, 8) + ' units across with its reach, ' + f0(Math.abs(B.pause.x + B.pause.w / 2 - v.w / 2)) + ' from the middle, top at ' + B.pause.y, size(B.pause, 8) >= 60 && Math.abs(B.pause.x + B.pause.w / 2 - v.w / 2) < 1 && B.pause.y + B.pause.h < 70, 'top centre, at least 60 across');
    say(name + ': "' + RULES.text.again + '" and "' + RULES.text.next + '"', size(B.again, 4) + ' and ' + size(B.next, 4) + ' units across at the least, ' + f0(B.next.x - 4 - (B.again.x + B.again.w + 4)) + ' between their reaches', size(B.again, 4) >= 60 && size(B.next, 4) >= 60 && inside(B.again, v, 4) && inside(B.next, v, 4) && B.next.x - 4 >= B.again.x + B.again.w + 4, 'at least 60 across, inside the window, not on each other');
    say(name + ': ' + pads.map(p => '"' + p.label + '" at ' + f0(p.x) + ', ' + f0(p.y)).join('; '), 2 * pads[0].r + ' units across, ' + f0(Math.hypot(pads[0].x - pads[1].x, pads[0].y - pads[1].y)) + ' apart', padOk && pads.every(p => p.y - p.r > B.pause.y + B.pause.h + 8), 'the pedals must be inside the window, apart, and clear of the pause button');
    let worst = 1e9, where = '';
    for (const [dir, dx, dy] of [['up', 0, -1], ['down', 0, 1], ['left', -1, 0], ['right', 1, 0]]) {
      View.reset(); const s = { phase: 'race', car: { x: 0, y: 0, a: Math.atan2(dy, dx), vx: dx * TOP, vy: dy * TOP, speed: TOP, slip: 0, steer: 0, brake: false, onRoad: true } };
      for (let i = 0; i < 900; i++) View.step(s, v, 'play', DT);
      const p = View.at(v, 0, 0), cam = View.camera(), seen = (dx ? (dx > 0 ? v.w - p.x : p.x) : (dy > 0 ? v.h - p.y : p.y)) / cam.zoom; if (seen < worst) { worst = seen; where = dir; }
    }
    const needs = 0.4 * TOP + (TOP * TOP - T.bendSpeed * T.bendSpeed) / (2 * C.brake);
    say(name + ': road seen ahead at the top speed', 'at the least ' + f0(worst) + ' units (' + f2(worst / TOP) + ' s of driving), going ' + where, worst >= needs, 'less than ' + f0(needs) + ' units: no time to see a bend (0.4 s) and brake for it; raise camera.ahead or lower camera.zoom');
  }
  View.reset();
  say('times as the player reads them', [View.clock(62.456), View.clock(5.004), View.clock(59.999), View.clock(125.5, 1)].join('  '), View.clock(62.456) === '1:02.45' && View.clock(5.004) === '0:05.00' && View.clock(59.999) === '0:59.99' && View.clock(125.5, 1) === '2:05.5', 'minutes, seconds and hundredths, never rounded up past what was driven'); }

console.log('-- the engine\'s note');
{ const Sound = require('../grund/sound.js'), E = RULES.engine, R = E[E.kind], was = E.kind, list = []; let lo = 1, hi = 0, drops = 0, last = 0;
  for (let v = 0; v <= TOP; v += 1) { const r = Game.revs(v); lo = Math.min(lo, r); hi = Math.max(hi, r); if (r < last - 0.1) drops++; last = r; if (v % 60 === 0) list.push(f0(v) + ': ' + f2(r)); }
  say('the revs by the speed', list.join(', '), lo >= 0 && hi <= 1 && Game.revs(0) < 0.2 && Game.revs(TOP) > 0.9 && Game.revs(-40) === Game.revs(40), 'from idling to flat out, never outside 0 to 1, the same in reverse');
  say('the gear changes', drops + ' drops of the note on the way to the top speed, with ' + (was === 'elmotor' ? 'an electric motor' : E.gears + ' gears'), drops === (was === 'elmotor' ? 0 : E.gears - 1), 'the note drops once at each change, and never in an electric car');
  say('the engine\'s sound', '"' + E.kind + '", its note from ' + (R && R[0]) + ' to ' + (R && R[1]) + ', as loud as ' + E.vol, !!Sound.hums[E.kind] && !!R && R[0] > 0 && R[1] > R[0] && E.vol >= 0 && E.vol <= 2, 'the kind must be a hum the base has, with a note for idling and one for flat out');
  E.kind = 'elmotor'; let rising = true; for (let v = 1; v <= TOP; v++) if (Game.revs(v) < Game.revs(v - 1)) rising = false;
  say('an electric car', 'the revs only rise: ' + rising + ', its note from ' + E.elmotor[0] + ' to ' + E.elmotor[1], rising && !!Sound.hums.elmotor && E.elmotor[1] > E.elmotor[0], 'no gears: the whine follows the speed');
  say('an electric car standing still', 'heard ' + f2(Game.heard(0)) + ', at ' + f0(E.creep) + ' units a second ' + f2(Game.heard(E.creep)) + ', at the top speed ' + f2(Game.heard(TOP)), Game.heard(0) === 0 && Game.heard(E.creep) === 1 && Game.heard(TOP) === 1 && Game.heard(-E.creep / 2) === 0.5, 'silent when it stands, all there from the creep speed, the same in reverse');
  E.kind = 'motor'; let down = 0, before = 0; for (let v = 0; v <= TOP; v++) { const r = Game.revs(v); if (r < before - 0.1) down++; before = r; }
  say('a petrol engine', down + ' drops of the note with ' + E.gears + ' gears, and heard ' + f2(Game.heard(0)) + ' standing still', down === E.gears - 1 && Game.heard(0) === 1, 'it changes gear, and it idles'); E.kind = was; }

console.log('-- the best time');
{ say('is a new time the best?', 'first ever ' + Game.better(50, 0) + ', lower ' + Game.better(50, 60) + ', higher ' + Game.better(60, 50) + ', the same ' + Game.better(50, 50) + ', no time ' + Game.better(0, 50), Game.better(50, 0) && Game.better(50, undefined) && Game.better(50, 60) && !Game.better(60, 50) && !Game.better(50, 50) && !Game.better(0, 50), 'the lower time is the better one');
  Save.setup({ storage: Save.memory(), key: RULES.save.key, version: RULES.save.version, migrate: {} });
  Save.write({ best: { 7: 51.23 } }); const back = Save.read();
  say('kept and read back', JSON.stringify(back), !!back && back.best[7] === 51.23 && RULES.save.version >= 1, 'the best time of each track is kept by its seed');
  const words = Object.keys(RULES.text).map(k => RULES.text[k]);
  say('the words', words.length + ' texts, the name "' + RULES.text.title + '", the line on the start screen "' + RULES.text.how + '"', words.every(w => w && typeof w === 'string') && !/[{}]/.test(words.join(' ') + RULES.save.key), 'a text is empty or a name was never filled in'); }
