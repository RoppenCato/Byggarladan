// The rules of the board of pairs, played by bots in Node. It prints labelled values; a line that starts with !! is a fault
// (tests/run.js then fails the run). The base (finger, keys, save, sound) has its own tests in tests/grund.js.
const RULES = require('../src/rules.js'), Game = require('../src/game.js'), View = require('../src/view.js'), Rng = require('../grund/rng.js');
const DT = 1 / 60, TALL = { w: 360, h: 800 }, WIDE = { w: 640, h: 360 }, LEVELS = RULES.pairs.length + 1;
function say(label, value, ok, why) { console.log((ok ? '   ' : '!! ') + label + ': ' + value + (ok ? '' : '   <- ' + why)); }

// a player who remembers every card that has been shown (the best a person can do)
function remembers(s) {
  const seen = {}, done = () => s.over; let guard = 0;
  const flip = n => { Game.step(s, DT, [n]); seen[n] = s.cards[n].sym; };
  while (!done() && guard++ < 1000) {
    while (s.wait > 0) Game.step(s, DT, []);
    let pair = null; const bySym = {};
    for (const k in seen) { const n = +k; if (s.cards[n].done) continue; if (bySym[seen[k]] != null) { pair = [bySym[seen[k]], n]; break; } bySym[seen[k]] = n; }
    if (pair) { flip(pair[0]); flip(pair[1]); continue; }
    const fresh = s.cards.map((c, i) => i).filter(i => !s.cards[i].done && seen[i] == null);
    flip(fresh[0]);
    const mate = Object.keys(seen).map(Number).find(n => n !== fresh[0] && !s.cards[n].done && seen[n] === s.cards[fresh[0]].sym);
    flip(mate != null ? mate : fresh[1]);
  }
  return s;
}
// a player who remembers nothing and presses any card that is face down
function forgets(s, seed) { const r = Rng.seed(seed); let guard = 0; while (!s.over && guard++ < 200000) { const down = s.cards.map((c, i) => i).filter(i => !s.cards[i].done && !s.cards[i].up); Game.step(s, 0.5, down.length ? [Rng.pick(r, down)] : []); } return s; }

console.log('-- the boards');
for (let level = 1; level <= LEVELS; level++) {
  let bad = 0, shapes = new Set();
  for (let seed = 1; seed <= 40; seed++) { const s = Game.make(seed, level), count = {}; s.cards.forEach(c => { count[c.sym] = (count[c.sym] || 0) + 1; }); if (s.cards.length !== s.pairs * 2 || Object.values(count).some(n => n !== 2)) bad++; shapes.add(s.cards.map(c => c.sym).join(',')); }
  const s = Game.make(1, level);
  say('level ' + level, s.pairs + ' pairs, ' + s.cards.length + ' cards, ' + shapes.size + ' different boards of 40', bad === 0 && shapes.size >= 39 && s.pairs <= View.SYMBOLS.length, 'two of every picture, a new board for every seed, and a picture for every pair');
}

console.log('-- a player who remembers everything');
for (let level = 1; level <= LEVELS; level++) {
  let worst = 0, sum = 0; const n = Game.pairsOf(level);
  for (let seed = 1; seed <= 60; seed++) { const s = remembers(Game.make(seed, level)); if (!s.over) worst = 1e9; worst = Math.max(worst, s.moves); sum += s.moves; }
  say('level ' + level + ' (' + n + ' pairs)', 'most moves ' + worst + ', average ' + (sum / 60).toFixed(1), worst <= 2 * n - 1, 'with a perfect memory a board never takes more than ' + (2 * n - 1) + ' moves');
}

console.log('-- a player who remembers nothing');
{ let worst = 0; for (let seed = 1; seed <= 20; seed++) { const s = forgets(Game.make(seed, LEVELS), seed); if (!s.over) worst = 1e9; worst = Math.max(worst, s.moves); }
  say('the biggest board still ends', 'most moves ' + worst, worst < 5000, 'the game must always be able to end'); }

console.log('-- the rules, one by one');
{ const s = Game.make(3, 1), a = 0, mate = s.cards.findIndex((c, i) => i !== a && c.sym === s.cards[a].sym), other = s.cards.findIndex((c, i) => i !== a && c.sym !== s.cards[a].sym);
  let ev = Game.step(s, DT, [a]);
  say('one card pressed', 'up ' + s.cards[a].up + ', moves ' + s.moves, s.cards[a].up && s.moves === 0 && ev[0].type === 'flip', 'a move is two cards');
  Game.step(s, DT, [a]);
  say('the same card pressed again', 'open ' + s.open.length + ', moves ' + s.moves, s.open.length === 1 && s.moves === 0, 'a card cannot be paired with itself');
  ev = Game.step(s, DT, [other]);
  say('a card that is not its pair', 'moves ' + s.moves + ', both up ' + (s.cards[a].up && s.cards[other].up) + ', waiting ' + s.wait.toFixed(2) + ' s', s.moves === 1 && s.wait > 0 && ev.some(e => e.type === 'nomatch'), 'both stay up a moment');
  for (let t = 0; t < RULES.flipBack + 0.1; t += DT) Game.step(s, DT, []);
  say('after the wait', 'up ' + s.cards[a].up + ' and ' + s.cards[other].up, !s.cards[a].up && !s.cards[other].up && s.open.length === 0, 'two wrong cards turn back by themselves');
  Game.step(s, DT, [a]); Game.step(s, DT, [other]); const third = s.cards.findIndex((c, i) => i !== a && i !== other); Game.step(s, DT, [third]);
  say('a third card pressed during the wait', 'the two are down ' + (!s.cards[a].up && !s.cards[other].up) + ', the third is up ' + s.cards[third].up, !s.cards[a].up && !s.cards[other].up && s.cards[third].up && s.open.length === 1, 'a fast player must not have to wait');
  const s2 = Game.make(3, 1); Game.step(s2, DT, [a]); ev = Game.step(s2, DT, [mate]);
  say('a pair', 'found ' + s2.found + ', done ' + s2.cards[a].done + ' and ' + s2.cards[mate].done, s2.found === 1 && s2.cards[a].done && s2.cards[mate].done && ev.some(e => e.type === 'match'), 'a pair stays found');
  Game.step(s2, DT, [a]);
  say('a found card pressed', 'open ' + s2.open.length, s2.open.length === 0, 'a found card does nothing');
  Game.step(s2, DT, [999]); Game.step(s2, DT, [-1]);
  say('a press outside the cards', 'open ' + s2.open.length, s2.open.length === 0, 'no fault, nothing happens'); }

console.log('-- the same seed and the same presses are the same game');
{ const a = forgets(Game.make(11, 2), 5), b = forgets(Game.make(11, 2), 5), c = Game.make(12, 2);
  say('seed 11 twice', a.moves + ' and ' + b.moves + ' moves', a.moves === b.moves, 'the rules must not use Math.random');
  say('seed 12 is another board', c.cards.map(k => k.sym).join('') !== Game.make(11, 2).cards.map(k => k.sym).join(''), c.cards.map(k => k.sym).join('') !== Game.make(11, 2).cards.map(k => k.sym).join(''), 'the seed does nothing'); }

console.log('-- the cards on the screen');
for (const [name, view] of [['a phone held upright', TALL], ['a wide window', WIDE]]) {
  let smallest = 1e9, outside = 0, overlap = 0, shape = [];
  for (let level = 1; level <= LEVELS; level++) {
    const s = Game.make(1, level), bx = View.boxes(view, s); shape.push(bx.cols + 'x' + bx.rows);
    bx.forEach((b, i) => { smallest = Math.min(smallest, b.w, b.h); if (b.x < 0 || b.y < RULES.board.top || b.x + b.w > view.w || b.y + b.h > view.h) outside++; for (let j = 0; j < i; j++) { const o = bx[j]; if (b.x < o.x + o.w && o.x < b.x + b.w && b.y < o.y + o.h && o.y < b.y + b.h) overlap++; } });
  }
  say(name, 'boards ' + shape.join(' ') + ', the smallest card side ' + smallest.toFixed(0) + ' units', smallest >= 60 && outside === 0 && overlap === 0, 'every card at least 60 units, inside the view, below the score, not on another (' + outside + ' outside, ' + overlap + ' overlapping)');
}
