/* Player: the rules of the song player, and nothing else. No page, no sound: a state (plain data) and functions that move it.
   One song plays at a time. Pressing the song that plays pauses it; pressing another starts that one; a song that ends starts
   the next, and the last one just stops.
   var p = Player.make(count)   { index: -1 (none chosen), playing: false, count }
   Player.press(p, i)           a song's button was pressed
   Player.ended(p)              the song that played came to its end
   Player.failed(p)             its file could not be played
   Player.clock(seconds)        '1:05', for showing time */
var Player = (function () {
  function make(count) { return { index: -1, playing: false, count: count || 0, failed: {} }; }
  function press(p, i) {
    if (i < 0 || i >= p.count) return p;
    if (i === p.index) p.playing = !p.playing; else { p.index = i; p.playing = true; }
    return p;
  }
  function ended(p) { if (p.index >= 0 && p.index < p.count - 1) { p.index++; p.playing = true; } else p.playing = false; return p; }
  function failed(p) { if (p.index >= 0) p.failed[p.index] = true; p.playing = false; return p; }
  function clock(sec) { if (!(sec >= 0) || !isFinite(sec)) return '0:00'; var s = Math.floor(sec), m = Math.floor(s / 60); s = s % 60; return m + ':' + (s < 10 ? '0' : '') + s; }
  return { make: make, press: press, ended: ended, failed: failed, clock: clock };
})();
if (typeof module !== 'undefined') module.exports = Player;
