/* Rng: chance that can be repeated. The game's rules never call Math.random: they draw from a seed kept in the game's state,
   so the same seed and the same presses give the same game (a test can replay it, a fault can be shown again).
   var r = Rng.seed(123); Rng.next(r) is 0 up to 1; Rng.range(r, a, b); Rng.int(r, a, b) both ends included; Rng.pick(r, list);
   Rng.chance(r, 0.25). r is plain data ({ s: number }), so it saves with the rest of the state.
   Effects that only look nice (sparks, shake) may use Math.random. */
var Rng = (function () {
  function seed(n) { return { s: (n >>> 0) || 1 }; }
  function next(r) { r.s = (r.s + 0x6D2B79F5) >>> 0; var t = r.s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  function range(r, a, b) { return a + (b - a) * next(r); }
  function int(r, a, b) { return a + Math.floor(next(r) * (b - a + 1)); }
  function pick(r, list) { return list[Math.floor(next(r) * list.length)]; }
  function chance(r, p) { return next(r) < p; }
  return { seed: seed, next: next, range: range, int: int, pick: pick, chance: chance };
})();
if (typeof module !== 'undefined') module.exports = Rng;
