// The rules of press and catch, played by bots in Node. It prints labelled values; a line that starts with !! is a fault
// (tests/run.js then fails the run). Read the values too: a number that looks odd is worth a look even when no line is marked.
const RULES = require('../src/rules.js'), Game = require('../src/game.js'), Save = require('../grund/save.js'), Input = require('../grund/input.js');
const DT = 1 / 60, TALL = { w: 360, h: 800 - RULES.field.ground }, WIDE = { w: 420, h: 360 - RULES.field.ground };
function say(label, value, ok, why) { console.log((ok ? '   ' : '!! ') + label + ': ' + value + (ok ? '' : '   <- ' + why)); }
function play(seed, field, seconds, bot) {
  const s = Game.make(seed, field.w, field.h), n = { catch: 0, streak: 0, bad: 0, miss: 0, over: 0, taps: 0 };
  while (!s.over && s.t < seconds) { const taps = bot(s) || []; n.taps += taps.length; Game.step(s, DT, taps).forEach(e => { n[e.type]++; }); }
  return { s, n };
}
const nobody = () => [];
function careful(reaction, between) {            // a player who needs `reaction` seconds to see a thing and presses at most once every `between`
  let last = -9;
  return s => {
    if (s.t - last < between) return [];
    let pick = null; for (const it of s.items) if (it.kind === 'good' && it.age >= reaction && it.y > 0 && (!pick || it.y > pick.y)) pick = it;
    if (!pick) return []; last = s.t; return [{ x: pick.x, y: pick.y }];
  };
}
function greedy() { let last = -9; return s => { if (s.t - last < 0.2) return []; let pick = null; for (const it of s.items) if (it.y > 0 && (!pick || it.y > pick.y)) pick = it; if (!pick) return []; last = s.t; return [{ x: pick.x, y: pick.y }]; }; }

console.log('-- nobody presses');
{ const r = play(1, TALL, 120, nobody);
  say('the round ends', r.s.over + ' after ' + r.s.t.toFixed(1) + ' s', r.s.over && r.s.t < 40, 'a game nobody plays must end, and soon');
  say('lives lost to missed good ones', r.n.miss, r.n.miss === RULES.lives, 'every life should go to a good one that reached the ground');
  say('score', r.s.score, r.s.score === 0, 'no press, no points'); }

console.log('-- a careful player (sees a thing after 0.35 s, presses at most 4 times a second)');
for (const [name, field] of [['a phone held upright', TALL], ['a wide window', WIDE]]) {
  let worst = 1e9, total = 0;
  for (let seed = 1; seed <= 8; seed++) { const r = play(seed, field, 180, careful(0.35, 0.25)); worst = Math.min(worst, r.s.over ? r.s.t : 180); total += r.s.score; }
  say(name + ': shortest round of 8', worst.toFixed(0) + ' s, average score ' + (total / 8).toFixed(0), worst >= 180, 'a careful player must be able to keep up at the hardest; lower item.fall or raise item.every');
}

console.log('-- a slow player (sees a thing after 0.8 s, presses at most 1.5 times a second)');
{ let sum = 0, min = 1e9; for (let seed = 1; seed <= 8; seed++) { const r = play(seed, TALL, 600, careful(0.8, 0.66)); sum += r.s.t; min = Math.min(min, r.s.t); }
  say('average round', (sum / 8).toFixed(0) + ' s, shortest ' + min.toFixed(0) + ' s', sum / 8 >= 25 && sum / 8 < 600, 'a slow player should get a fair while and then lose: the game must get hard'); }

console.log('-- a player who presses everything');
{ const r = play(3, TALL, 300, greedy());
  say('the round ends', r.s.over + ' after ' + r.s.t.toFixed(1) + ' s, bad ones pressed ' + r.n.bad, r.s.over && r.n.bad >= 1, 'pressing the bad ones must cost'); }

console.log('-- the same seed and the same presses are the same game');
{ const a = play(7, TALL, 60, careful(0.35, 0.25)), b = play(7, TALL, 60, careful(0.35, 0.25)), c = play(8, TALL, 60, careful(0.35, 0.25));
  say('seed 7 twice', a.s.score + ' and ' + b.s.score, a.s.score === b.s.score && a.s.id === b.s.id, 'the rules must not use Math.random');
  say('seed 8 differs', c.s.id + ' things against ' + a.s.id, JSON.stringify(c.s.items) !== JSON.stringify(a.s.items) || c.s.id !== a.s.id, 'the seed does nothing'); }

console.log('-- the numbers that decide whether it is fair');
{ const I = RULES.item, fastest = I.fall[1] * (1 + I.vary), shortFall = (WIDE.h + I.r) / fastest;
  say('from the top to the ground at the hardest, in a wide window', shortFall.toFixed(2) + ' s', shortFall >= 1.0, 'under a second is faster than a finger; lower item.fall');
  say('good ones a second at the hardest', ((1 - I.badShare[1]) / I.every[1]).toFixed(2), (1 - I.badShare[1]) / I.every[1] <= 3, 'more than three presses a second, for good, is a strain');
  say('the size a finger must hit', (2 * (I.r + I.reach)) + ' units across', 2 * (I.r + I.reach) >= 60, 'a thing to press is at least 60 units across (the view is 360 units on its short side)');
  const s = Game.make(5, TALL.w, TALL.h); let close = 0, born = 0, seen = 0;
  while (s.t < 150) { Game.step(s, DT, []); s.lives = RULES.lives; if (s.id > seen) { seen = s.id; born++; const me = s.items[s.items.length - 1]; for (const it of s.items) if (it !== me && Math.abs(it.x - me.x) < I.r * 2 && Math.abs(it.y - me.y) < I.r * 2) close++; } }
  say('things that came in on top of another', close + ' of ' + born, close === 0, 'a new thing must not cover one that is there'); }

console.log('-- points');
{ const s = Game.make(1, TALL.w, TALL.h); let ev = [], bonus = 0;
  for (let i = 0; i < RULES.score.streakEvery; i++) { s.items.push({ id: 900 + i, kind: 'good', x: 100, y: 200, vy: 0, r: RULES.item.r, age: 1 }); ev = Game.step(s, 0, [{ x: 100, y: 200 }]); bonus += ev.filter(e => e.type === 'streak').length; }
  const want = RULES.score.streakEvery * RULES.score.good + RULES.score.streakBonus;
  say('after ' + RULES.score.streakEvery + ' in a row', s.score + ' points, ' + bonus + ' bonus', s.score === want && bonus === 1, 'expected ' + want);
  s.items.push({ id: 990, kind: 'bad', x: 100, y: 200, vy: 0, r: RULES.item.r, age: 1 }); Game.step(s, 0, [{ x: 100, y: 200 }]);
  say('a bad one pressed', 'lives ' + s.lives + ', in a row ' + s.streak, s.lives === RULES.lives - 1 && s.streak === 0, 'a life and the row should go');
  s.items.push({ id: 991, kind: 'good', x: 100, y: 200, vy: 0, r: RULES.item.r, age: 1 }); const before = s.score; Game.step(s, 0, [{ x: 100 + RULES.item.r + RULES.item.reach + 2, y: 200 }]);
  say('a press just outside the reach', s.score - before + ' points', s.score === before, 'a miss must not count'); }

console.log('-- the window changes size');
{ const s = Game.make(1, 360, 600); s.items.push({ id: 1, kind: 'good', x: 180, y: 300, vy: 100, r: 26, age: 0 }); Game.resize(s, 420, 300);
  say('a thing in the middle stays in the middle', s.items[0].x + ', ' + s.items[0].y, s.items[0].x === 210 && s.items[0].y === 150, 'things must keep their place in proportion'); }

console.log('-- what is kept');
{ const mem = Save.memory(); Save.setup({ storage: mem, key: 'test.save', version: 1, migrate: {} });
  say('nothing kept at first', String(Save.read()), Save.read() === null, 'a new player has no save');
  Save.write({ best: 41 }); const back = Save.read();
  say('the best score comes back', back && back.best, !!back && back.best === 41, 'what was written must be read');
  Save.setup({ storage: mem, key: 'test.save', version: 2, migrate: { 2: st => ({ best: st.best, rounds: 0 }) } }); const moved = Save.read();
  say('an older save is moved to the new shape', JSON.stringify(moved), !!moved && moved.best === 41 && moved.rounds === 0, 'a migration must run once, in order');
  const broken = { getItem() { throw new Error('no storage'); }, setItem() { throw new Error('no storage'); }, removeItem() {} };
  Save.setup({ storage: broken, key: 'test.save', version: 1, migrate: {} });
  say('a storage that refuses', 'read ' + Save.read() + ', write ' + Save.write({ best: 1 }), Save.read() === null && Save.write({ best: 1 }) === false, 'the game must go on without a save');
  const none = Save.storage({ get localStorage() { throw new Error('denied'); } });
  say('no storage in the browser', none.memory ? 'kept in memory' : 'real', none.memory === true, 'a page inside the Claude app has no storage: play on, in memory'); }

console.log('-- the finger');
{ Input.reset(); Input.point('down', 1, 50, 60);
  say('a press is seen', Input.taps().length + ' press at ' + Input.taps()[0].x + ', ' + Input.taps()[0].y, Input.taps().length === 1, 'one press, one tap');
  Input.endFrame(DT);
  say('and only for one frame', Input.taps().length, Input.taps().length === 0 && Input.down === true, 'a held finger is not a new press every frame');
  Input.point('move', 1, 120, 60); Input.point('up', 1, 120, 60); const sw = Input.swipes(24);
  say('a finger drawn to the right', sw.length ? sw[0].dir : 'nothing', sw.length === 1 && sw[0].dir === 'right', 'a swipe should have a direction');
  Input.endFrame(DT); Input.key('Space', true);
  say('the space key', Input.pressed('a'), Input.pressed('a') === true, 'space is the action a'); Input.reset(); }
