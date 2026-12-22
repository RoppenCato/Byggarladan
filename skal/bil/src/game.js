/* Game: the rules of the race, and nothing else. No page, no drawing, no sound: a state (plain data) and one function that
   moves it forward. So the rules run in Node, a bot can drive them, and the same seed with the same pedals is the same race.
   var s = Game.make(seed)                 a new race on the track of that seed: the car on the grid, the countdown about to run
   var events = Game.step(s, dt, input)    one frame: input is { steer: -1 to 1, gas: true, brake: true }; events say what
                                           happened ({ type: 'count' | 'go' | 'gate' | 'lap' | 'finish' | 'grass' | 'road' |
                                           'missed' | 'back', ... }) for sound and effects
   The state: s.phase is 'count' | 'race' | 'done'; s.t the race clock; s.lap laps done; s.next the checkpoint wanted;
   s.laps the lap times; s.car is { x, y, a (where it points, radians), vx, vy, speed (forwards), slip (sideways), steer,
   gas, brake, onRoad, away (how far from the centre line) }; s.track the road (see track.js).
   The car: gas pulls it up to the ground's top speed, the brake stops it and then backs it, the steering turns it by how
   far it rolls (no speed, no turn) and no tighter than the tyres hold at that speed. Grass is slower and looser, never a trap.
   A lap counts when every checkpoint was crossed in order, the road's way; the line crossed any other way is nothing.
   Game.drive(s, dt, input) is the car alone (no laps, no clock), Game.place(s, far) puts it on the road, Game.better(time,
   best) says whether a total beats the best kept: all three are there for the tests. Game.revs(speed) is the engine's revs,
   0 to 1, and Game.heard(speed) how much of the engine is heard, 0 to 1: both for its sound only (main.js), they change nothing
   in the race. */
var Game = (function () {
  function need(name, file) { return (typeof module !== 'undefined' && typeof require === 'function') ? require(file) : (typeof window !== 'undefined' ? window[name] : null); }
  var RULES = need('RULES', './rules.js'), Track = need('Track', './track.js');
  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
  function mix(pair, k) { return pair[0] + (pair[1] - pair[0]) * clamp(k, 0, 1); }
  function place(s, far) {                    /* the car standing still on the centre line, `far` units round from the start, pointing along the road */
    var p = Track.at(s.track, far), c = s.car;
    c.x = p.x; c.y = p.y; c.a = Math.atan2(p.ty, p.tx); c.vx = 0; c.vy = 0; c.speed = 0; c.slip = 0; c.steer = 0; c.onRoad = true; c.away = 0;
  }
  function make(seed) {
    var s = {
      seed: seed, t: 0, phase: 'count', count: RULES.race.count * RULES.race.countStep, shown: 0, over: false,
      lap: 0, next: 1 % RULES.race.gates, lapStart: 0, lapT: 0, laps: [], bestLap: 0, total: 0, missed: false, wrong: 0, grassT: 0,
      car: { x: 0, y: 0, a: 0, vx: 0, vy: 0, speed: 0, slip: 0, steer: 0, gas: false, brake: false, onRoad: true, away: 0 },
      track: Track.make(seed)
    };
    place(s, -RULES.track.grid);
    return s;
  }
  function wheel(c, inp, dt) {                /* the steering follows the hand, not at once */
    var most = RULES.car.turn.wheel * dt; c.steer += clamp(clamp(inp.steer || 0, -1, 1) - c.steer, -most, most);
    c.gas = !!inp.gas && !inp.brake; c.brake = !!inp.brake;
  }
  function through(v, stop, go, dt) {         /* slow to a stop and spend the rest of the step going the other way (a car stopped at exactly nothing every step never turns round) */
    var t = -v / stop; return t >= dt ? v + stop * dt : go * (dt - t);
  }
  function drive(s, dt, inp) {                /* one step of the car: the wheel, where it points, the pedals, the grip, the move */
    var C = RULES.car, c = s.car, G = c.onRoad ? C.road : C.grass, f = c.vx * Math.cos(c.a) + c.vy * Math.sin(c.a);
    wheel(c, inp, dt);
    c.a += c.steer * f * Math.min(1 / C.turn.tight, G.side / Math.max(1, f * f)) * dt;   /* no speed, no turn; more speed, a wider bend */
    var ca = Math.cos(c.a), sa = Math.sin(c.a), vf = c.vx * ca + c.vy * sa, vl = c.vy * ca - c.vx * sa, k = Math.abs(vf) / C.road.top;
    if (inp.brake) vf = vf > 0 ? through(vf, -C.brake, -C.reverse.gas, dt) : Math.max(-C.reverse.top, vf - C.reverse.gas * dt);
    else if (inp.gas) vf = vf < 0 ? through(vf, C.brake, G.gas[0], dt) : vf < G.top ? Math.min(G.top, vf + mix(G.gas, vf / G.top) * dt) : vf;
    else vf = vf > 0 ? Math.max(0, vf - mix(C.coast, k) * dt) : Math.min(0, vf + mix(C.coast, k) * dt);
    if (Math.abs(vf) > G.top) vf = (vf > 0 ? 1 : -1) * Math.max(G.top, Math.abs(vf) - (G.slow || C.brake) * dt);   /* too fast for this ground: pulled down to its top speed, never under it */
    vl *= Math.exp(-G.grip * dt);                                                 /* the tyres take the sideways slide away */
    c.vx = ca * vf - sa * vl; c.vy = sa * vf + ca * vl; c.x += c.vx * dt; c.y += c.vy * dt; c.speed = vf; c.slip = vl;
  }
  function crossed(g, x0, y0, x1, y1) {       /* did the move from 0 to 1 cross this checkpoint's line the road's way? The share of the move done at the line, or -1 */
    var d0 = (x0 - g.x) * g.tx + (y0 - g.y) * g.ty, d1 = (x1 - g.x) * g.tx + (y1 - g.y) * g.ty;
    if (!(d0 < 0 && d1 >= 0)) return -1;
    var u = d0 / (d0 - d1), px = x0 + (x1 - x0) * u - g.x, py = y0 + (y1 - y0) * u - g.y;
    return Math.abs(py * g.tx - px * g.ty) <= g.half ? u : -1;
  }
  function gates(s, x0, y0, dt, ev) {         /* the whole move is tested against each line, so a long step cannot jump one */
    var G = s.track.gates, n = G.length, c = s.car;
    for (var i = 0; i < n; i++) {
      var u = crossed(G[i], x0, y0, c.x, c.y); if (u < 0) continue;
      if (i !== s.next) { if ((i - s.next + n) % n <= n / 2 && !s.missed) { s.missed = true; ev.push({ type: 'missed', gate: s.next }); } continue; }   /* a later one first: one was missed */
      s.missed = false; s.next = (i + 1) % n;
      if (i !== 0) { ev.push({ type: 'gate', gate: i, x: c.x, y: c.y }); continue; }
      var now = s.t - dt * (1 - u), time = now - s.lapStart, best = !s.bestLap || time < s.bestLap;   /* the clock at the line itself, not at the frame's end */
      s.laps.push(time); s.lapStart = now; s.lap++; if (best) s.bestLap = time;
      ev.push({ type: 'lap', lap: s.lap, time: time, best: best, x: c.x, y: c.y });
      if (s.lap >= RULES.race.laps) { s.phase = 'done'; s.over = true; s.total = now; ev.push({ type: 'finish', total: now, bestLap: s.bestLap }); }
    }
  }
  function step(s, dt, inp) {
    var ev = [], c = s.car, R = RULES.race, t = s.track; inp = inp || {};
    if (s.phase === 'count') {                                                    /* the wheels turn and the brake lamps light, the car waits */
      var n = Math.ceil(s.count / R.countStep - 1e-9); if (n !== s.shown) { s.shown = n; ev.push({ type: 'count', n: n }); }
      wheel(c, inp, dt); s.count -= dt;
      if (s.count <= 1e-9) { s.count = 0; s.phase = 'race'; ev.push({ type: 'go' }); }
      return ev;
    }
    var x0 = c.x, y0 = c.y, done = s.phase === 'done';
    if (done) { var ease = Math.exp(-2.5 * dt); c.vx *= ease; c.vy *= ease; drive(s, dt, {}); }   /* after the finish it rolls to a stop by itself */
    else { s.t += dt; drive(s, dt, inp); }
    var near = Track.nearest(t, c.x, c.y), on = near.d <= RULES.road.width / 2 + RULES.road.edge;
    if (on !== c.onRoad) { c.onRoad = on; if (!done) ev.push({ type: on ? 'road' : 'grass', x: c.x, y: c.y, speed: Math.abs(c.speed) }); }
    c.away = near.d; if (done) return ev;
    if (!on) s.grassT += dt;
    s.wrong = on && c.vx * t.tx[near.i] + c.vy * t.ty[near.i] < -R.wrongSpeed ? s.wrong + dt : 0;
    gates(s, x0, y0, dt, ev);
    s.lapT = s.t - s.lapStart;
    if (near.d > RULES.track.lost && !s.over) {                                   /* lost far out on the grass: back to the last checkpoint passed */
      var last = t.gates[(s.next + t.gates.length - 1) % t.gates.length]; place(s, last.i * t.step + RULES.car.long); ev.push({ type: 'back', x: c.x, y: c.y });
    }
    return ev;
  }
  function better(time, best) { return time > 0 && (!best || time < best); }      /* is this total a new best? The lower time wins; no best yet, any finished race is one */
  function revs(speed) {                                                         /* the engine's revs, 0 to 1, for its sound only: they climb through each gear and drop at the change (an electric car has no gears) */
    var E = RULES.engine, v = Math.abs(speed), frac = Math.min(1, v / RULES.car.road.top);
    if (E.kind === 'elmotor') return frac;
    if (v < 3) return 0.08;                                                      /* idling */
    var g = Math.min(E.gears - 0.001, frac * E.gears), inGear = g - Math.floor(g);
    return Math.floor(g) === 0 ? 0.12 + inGear * 0.88 : 0.38 + inGear * 0.62;
  }
  function heard(speed) {                                                        /* how much of the engine is heard at this speed, 0 to 1: a petrol engine idles, an electric car standing still is silent */
    var E = RULES.engine; return E.kind === 'elmotor' ? Math.min(1, Math.abs(speed) / E.creep) : 1;
  }
  return { make: make, step: step, place: place, drive: drive, crossed: crossed, better: better, revs: revs, heard: heard, mix: mix, clamp: clamp };
})();
if (typeof module !== 'undefined') module.exports = Game;
