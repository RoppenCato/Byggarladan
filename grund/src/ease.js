/* Ease: the small sums behind movement that feels right. Pure: numbers in, a number out, nothing kept, no page.
   A curve takes t, how far through a move you are (0 at its start, 1 at its end; less and more are held at the ends), and gives
   back how far the thing has come: 0 at 0 and 1 at 1.
   Ease.out(t) fast, then slowing in to rest; Ease.in(t) slow, then faster; Ease.inOut(t) slow, fast, slow (0.5 at 0.5);
   Ease.back(t) goes a tenth past 1 and settles back (a thing that pops in); Ease.bounce(t) lands and bounces like a ball, never past 1.
   Ease.clamp(v, lo, hi) keeps v between lo and hi; Ease.lerp(a, b, t) is the place a share t of the way from a to b (t is not held).
   Ease.wave(time, period) goes 0, 1, 0 smoothly once every `period` seconds (1 when left out): bobbing, breathing, a glow, a blink.
   Ease.toward(value, target, rate, dt) moves value part of the way to target, the same at any frame rate; a higher rate is quicker
   (rate 5 is about nine tenths of the way in half a second), and it never goes past. Ease.turn(angle, target, rate, dt) is the same
   for an angle in radians, the short way round.
   A move:  x = Ease.lerp(from, to, Ease.out(t));    a follow:  cam.x = Ease.toward(cam.x, hero.x, 6, dt);
   a bob:   y - 4 * Ease.wave(time, 1.2);            a walk:    Figure's phase is (time / secondsForOneStep) % 1. */
var Ease = (function () {
  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
  function unit(t) { return t > 0 ? (t < 1 ? t : 1) : 0; }                      /* a t outside 0..1, or one that is no number, is held at an end */
  function lerp(a, b, t) { return a + (b - a) * t; }
  function into(t) { t = unit(t); return t * t * t; }
  function out(t) { t = 1 - unit(t); return 1 - t * t * t; }
  function inOut(t) { t = unit(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(2 - 2 * t, 3) / 2; }
  function back(t) { t = unit(t) - 1; return 1 + 2.70158 * t * t * t + 1.70158 * t * t; }
  function bounce(t) {
    t = unit(t);
    if (t < 4 / 11) return 7.5625 * t * t;
    if (t < 8 / 11) { t -= 6 / 11; return 7.5625 * t * t + 0.75; }
    if (t < 10 / 11) { t -= 9 / 11; return 7.5625 * t * t + 0.9375; }
    t -= 10.5 / 11; return 7.5625 * t * t + 0.984375;
  }
  function wave(time, period) { return 0.5 - 0.5 * Math.cos(time / (period || 1) * Math.PI * 2); }
  function toward(value, target, rate, dt) { return target + (value - target) * Math.exp(-Math.max(0, rate * dt)); }
  function turn(angle, target, rate, dt) {
    var d = (target - angle) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; else if (d < -Math.PI) d += Math.PI * 2;
    return angle + d * (1 - Math.exp(-Math.max(0, rate * dt)));
  }
  return { clamp: clamp, lerp: lerp, in: into, out: out, inOut: inOut, back: back, bounce: bounce, wave: wave, toward: toward, turn: turn };
})();
if (typeof module !== 'undefined') module.exports = Ease;
