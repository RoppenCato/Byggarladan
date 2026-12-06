/* Game: the rules of a board of cards where pairs are found, and nothing else. No page, no drawing, no sound: a state (plain
   data) and one function that moves it forward. So the rules run in Node, a bot can play them, and the same seed with the same
   picks is the same game. A board game goes one move at a time; time only matters for how long two wrong cards stay up.
   var s = Game.make(seed, level)       a new board: RULES.pairs says how many pairs the level has
   var events = Game.step(s, dt, picks) picks are the cards pressed this frame, by their number (0 is the first card)
                                        events: { type: 'flip' | 'match' | 'nomatch' | 'back' | 'done', card, other, ... }
   Game.grid(count, w, h)               how many columns and rows fit a box best, and how big a card then is
   A card: { sym: which picture, up: face showing, done: its pair is found }. */
var Game = (function () {
  function need(name, file) { return (typeof module !== 'undefined' && typeof require === 'function') ? require(file) : (typeof window !== 'undefined' ? window[name] : null); }
  var RULES = need('RULES', './rules.js'), Rng = need('Rng', '../grund/rng.js');
  function pairsOf(level) { var p = RULES.pairs; return p[Math.min(p.length, Math.max(1, level)) - 1]; }
  function make(seed, level) {
    var n = pairsOf(level || 1), syms = [], i, rng = Rng.seed(seed), cards = [];
    for (i = 0; i < n; i++) { syms.push(i); syms.push(i); }
    for (i = syms.length - 1; i > 0; i--) { var j = Rng.int(rng, 0, i), tmp = syms[i]; syms[i] = syms[j]; syms[j] = tmp; }      /* a fair shuffle */
    for (i = 0; i < syms.length; i++) cards.push({ sym: syms[i], up: false, done: false });
    return { level: level || 1, cards: cards, open: [], wait: 0, moves: 0, found: 0, pairs: n, t: 0, over: false, rng: rng };
  }
  function turnBack(s, ev) { for (var i = 0; i < s.open.length; i++) s.cards[s.open[i]].up = false; ev.push({ type: 'back', card: s.open[0], other: s.open[1] }); s.open = []; s.wait = 0; }
  function pick(s, n, ev) {
    var c = s.cards[n]; if (!c || c.done || c.up && s.wait <= 0) return;
    if (s.wait > 0) { turnBack(s, ev); c = s.cards[n]; }                       /* two wrong cards are up: a new press turns them back at once */
    if (c.up) return;
    c.up = true; s.open.push(n); ev.push({ type: 'flip', card: n });
    if (s.open.length < 2) return;
    s.moves++;
    var a = s.cards[s.open[0]], b = s.cards[s.open[1]];
    if (a.sym === b.sym) {
      a.done = b.done = true; s.found++; ev.push({ type: 'match', card: s.open[0], other: s.open[1], found: s.found }); s.open = [];
      if (s.found === s.pairs) { s.over = true; ev.push({ type: 'done', moves: s.moves, level: s.level }); }
    } else { s.wait = RULES.flipBack; ev.push({ type: 'nomatch', card: s.open[0], other: s.open[1] }); }
  }
  function step(s, dt, picks) {
    var ev = [];
    if (s.over) return ev;
    s.t += dt;
    if (s.wait > 0) { s.wait -= dt; if (s.wait <= 0) turnBack(s, ev); }
    for (var i = 0; picks && i < picks.length && !s.over; i++) pick(s, picks[i], ev);
    return ev;
  }
  function grid(count, w, h) {                                                 /* the columns and rows that suit a box w by h, and how big a card then is */
    var B = RULES.board, best = null, want = (w / h) * B.shape;                 /* the columns-to-rows that would fill the box with cards of the liked shape */
    for (var cols = 1; cols <= count; cols++) {
      if (count % cols) continue;
      var rows = count / cols, cw = (w - B.pad * 2 - B.gap * (cols - 1)) / cols, ch = (h - B.pad * 2 - B.gap * (rows - 1)) / rows;
      var ch2 = Math.min(ch, Math.min(B.maxCard, cw) * B.tall), cw2 = Math.min(B.maxCard, cw, ch2 * B.wide);   /* a card is at most `tall` times higher than wide, and at most `wide` times wider than high */
      var g = { cols: cols, rows: rows, w: cw2, h: ch2, small: Math.min(cw2, ch2), off: Math.abs(Math.log((cols / rows) / want)) };
      var better = !best || (g.small >= B.minCard) !== (best.small >= B.minCard) ? (!best || g.small >= B.minCard) : (g.small >= B.minCard ? g.off < best.off : g.small > best.small);
      if (better) best = g;                                                      /* big enough to press comes first; among those, the board whose shape is nearest the window's */
    }
    return best;
  }
  return { make: make, step: step, grid: grid, pairsOf: pairsOf };
})();
if (typeof module !== 'undefined') module.exports = Game;
