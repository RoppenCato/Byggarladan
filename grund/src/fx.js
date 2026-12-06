/* Fx: what makes a press feel like something. Sparks, words that float up, a shake of the screen. Looks only: nothing here
   changes the game's rules, so it may use Math.random and it is never saved.
   Fx.burst(x, y, color, count, speed); Fx.word(x, y, '+1', color, size); Fx.shake(amount);
   Fx.step(dt) once a frame; Fx.draw(ctx) on top of the game; Fx.offset() is how far the screen is shaken right now ({ x, y });
   Fx.clear() when a new round starts. Fx.calm(true) turns the shake off (for a player who does not want it). */
var Fx = (function () {
  var bits = [], words = [], shakeAmt = 0, calm = false, MAX = 240;
  function burst(x, y, color, count, speed) {
    for (var i = 0; i < (count || 10) && bits.length < MAX; i++) { var a = Math.random() * Math.PI * 2, v = (speed || 120) * (0.35 + Math.random() * 0.65); bits.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, r: 2 + Math.random() * 3, t: 0, life: 0.35 + Math.random() * 0.35, color: color || '#fff' }); }
  }
  function word(x, y, str, color, size) { words.push({ x: x, y: y, str: String(str), color: color || '#fff', size: size || 22, t: 0, life: 0.8 }); if (words.length > 40) words.shift(); }
  function shake(amount) { if (!calm) shakeAmt = Math.max(shakeAmt, amount || 6); }
  function step(dt) {
    var i, b;
    for (i = bits.length - 1; i >= 0; i--) { b = bits[i]; b.t += dt; if (b.t >= b.life) { bits.splice(i, 1); continue; } b.vy += 420 * dt; b.x += b.vx * dt; b.y += b.vy * dt; }
    for (i = words.length - 1; i >= 0; i--) { b = words[i]; b.t += dt; if (b.t >= b.life) { words.splice(i, 1); continue; } b.y -= 46 * dt; }
    shakeAmt = Math.max(0, shakeAmt - 40 * dt);
  }
  function draw(ctx) {
    var i, b, k;
    for (i = 0; i < bits.length; i++) { b = bits[i]; k = 1 - b.t / b.life; ctx.globalAlpha = Math.max(0, k); ctx.fillStyle = b.color; ctx.beginPath(); ctx.arc(b.x, b.y, b.r * (0.5 + k * 0.5), 0, Math.PI * 2); ctx.fill(); }
    for (i = 0; i < words.length; i++) {
      b = words[i]; k = 1 - b.t / b.life; ctx.globalAlpha = Math.max(0, Math.min(1, k * 2));
      ctx.font = '800 ' + b.size + 'px system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = Math.max(2, b.size * 0.16); ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.strokeText(b.str, b.x, b.y); ctx.fillStyle = b.color; ctx.fillText(b.str, b.x, b.y);
    }
    ctx.globalAlpha = 1;
  }
  function offset() { return shakeAmt > 0.2 ? { x: (Math.random() * 2 - 1) * shakeAmt, y: (Math.random() * 2 - 1) * shakeAmt } : { x: 0, y: 0 }; }
  return { burst: burst, word: word, shake: shake, step: step, draw: draw, offset: offset, clear: function () { bits = []; words = []; shakeAmt = 0; }, calm: function (on) { calm = !!on; if (calm) shakeAmt = 0; }, count: function () { return bits.length + words.length; } };
})();
if (typeof module !== 'undefined') module.exports = Fx;
