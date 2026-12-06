/* Music: a song file played as it is (an MP3 from Suno, put in the build's musik folder). No cutting, no other program.
   Music.init(window) reads ?mute=1. Music.play('musik/latt.mp3', { vol: 0.5, loop: true }) says which song is wanted; it starts
   at the first press or key (Music.unlock() runs there: the browser lets sound start only there). Music.stop(); Music.vol(0.3).
   The song pauses when the page is hidden and goes on when it is shown again. A looped MP3 has a short gap where it starts
   over; a song that should go round without a gap needs an ending that fades out. Music.wanted() tells a test what was asked for. */
var Music = (function () {
  var win = null, el = null, muted = false, want = null, unlocked = false, paused = false;
  function init(w) {
    win = w; try { muted = /[?&]mute=1/.test(w.location.search); } catch (e) { muted = false; }
    try { w.document.addEventListener('visibilitychange', function () { if (!el) return; if (w.document.hidden) { el.pause(); paused = true; } else if (paused) { paused = false; go(); } }); } catch (e) {}
  }
  function go() { try { var p = el.play(); if (p && p.catch) p.catch(function () {}); } catch (e) {} }
  function begin() {
    if (muted || !win || !want) return;
    try { if (el) el.pause(); el = new win.Audio(want.src); el.loop = want.loop !== false; el.volume = want.vol != null ? want.vol : 0.5; go(); } catch (e) { el = null; }
  }
  function play(src, o) { want = { src: src, vol: o && o.vol, loop: o ? o.loop : true }; if (unlocked) begin(); }
  function unlock() { unlocked = true; if (muted || !want) return; if (!el) begin(); else if (el.paused && !paused) go(); }   /* asked again at every gesture: the first one may have been refused */
  function stop() { want = null; if (el) { try { el.pause(); } catch (e) {} el = null; } }
  return { init: init, play: play, unlock: unlock, stop: stop, vol: function (v) { if (want) want.vol = v; if (el) el.volume = v; }, wanted: function () { return want; }, muted: function () { return muted; } };
})();
if (typeof module !== 'undefined') module.exports = Music;
