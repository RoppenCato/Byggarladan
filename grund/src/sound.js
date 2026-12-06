/* Sound: the small sounds, made in code when they are played. No sound files, no other program.
   A sound is a list of parts, plain data: { wave: 'sine' | 'triangle' | 'square' | 'sawtooth' | 'noise', f: 440 or [from, to]
   (for noise: the tone of the hiss), t: seconds, at: seconds after the start, vol: 0 to 1 }.
   Sound.def('name', [parts]) adds or replaces one; Sound.play('name', { pitch: 1.2, vol: 0.8 }) plays it.
   Sound.init(window) reads ?mute=1 (no sound at all: the AI tests with it). Sound.unlock() must run inside a press or a key:
   the browser lets sound start only there. The same sound is not started twice within 30 ms (a pile of them is only loud).
   Sound.asked counts what was asked for, heard or not, so a test in Node can check that the right sound was called. */
var Sound = (function () {
  var win = null, ac = null, out = null, muted = false, level = 0.6, defs = {}, asked = {}, lastAt = {}, noiseBuf = null;
  function def(name, parts) { defs[name] = parts; }
  function init(w, o) { win = w; try { muted = /[?&]mute=1/.test(w.location.search); } catch (e) { muted = false; } if (o && o.vol != null) level = o.vol; }
  function unlock() {
    if (muted || !win) return;
    try {
      if (!ac) { var AC = win.AudioContext || win.webkitAudioContext; if (!AC) return; ac = new AC(); out = ac.createGain(); out.gain.value = level; out.connect(ac.destination); }
      if (ac.state === 'suspended') ac.resume();
    } catch (e) {}
  }
  function noise() {
    if (!noiseBuf) { noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); var d = noiseBuf.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    return noiseBuf;
  }
  function play(name, o) {
    asked[name] = (asked[name] || 0) + 1;
    var parts = defs[name]; if (!parts || !ac || muted || ac.state !== 'running') return false;
    var now = ac.currentTime; if (lastAt[name] != null && now - lastAt[name] < 0.03) return false; lastAt[name] = now;
    var pitch = (o && o.pitch) || 1, v = (o && o.vol != null) ? o.vol : 1;
    try {
      parts.forEach(function (p) {
        var at = now + 0.005 + (p.at || 0), dur = p.t || 0.1, peak = Math.max(0.0002, (p.vol != null ? p.vol : 0.5) * v), g = ac.createGain(), src, f = p.f || 440;
        var f0 = (f.length ? f[0] : f) * pitch, f1 = (f.length ? f[1] : f) * pitch;
        if (p.wave === 'noise') {
          src = ac.createBufferSource(); src.buffer = noise(); src.loop = true;
          var flt = ac.createBiquadFilter(); flt.type = 'lowpass'; flt.frequency.setValueAtTime(f0, at); if (f1 !== f0) flt.frequency.exponentialRampToValueAtTime(Math.max(20, f1), at + dur);
          src.connect(flt); flt.connect(g);
        } else {
          src = ac.createOscillator(); src.type = p.wave || 'sine'; src.frequency.setValueAtTime(f0, at); if (f1 !== f0) src.frequency.exponentialRampToValueAtTime(Math.max(20, f1), at + dur);
          src.connect(g);
        }
        g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(peak, at + Math.min(dur / 2, p.attack || 0.006)); g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
        g.connect(out); src.start(at); src.stop(at + dur + 0.03);
      });
    } catch (e) { return false; }
    return true;
  }
  /* The sounds every game starts with. Change the numbers, or add your own with Sound.def. */
  def('tap',   [{ wave: 'triangle', f: [520, 380], t: 0.06, vol: 0.35 }]);
  def('pling', [{ wave: 'sine', f: 880, t: 0.12, vol: 0.4 }, { wave: 'sine', f: 1320, t: 0.2, at: 0.06, vol: 0.3 }]);
  def('coin',  [{ wave: 'square', f: 988, t: 0.07, vol: 0.2 }, { wave: 'square', f: 1319, t: 0.22, at: 0.07, vol: 0.2 }]);
  def('jump',  [{ wave: 'square', f: [280, 620], t: 0.16, vol: 0.2 }]);
  def('step',  [{ wave: 'noise', f: [900, 300], t: 0.05, vol: 0.15 }]);
  def('miss',  [{ wave: 'sawtooth', f: [220, 110], t: 0.26, vol: 0.25 }]);
  def('boom',  [{ wave: 'noise', f: [1800, 120], t: 0.45, vol: 0.5 }, { wave: 'sine', f: [140, 40], t: 0.4, vol: 0.5 }]);
  def('win',   [{ wave: 'triangle', f: 523, t: 0.14, vol: 0.3 }, { wave: 'triangle', f: 659, t: 0.14, at: 0.12, vol: 0.3 }, { wave: 'triangle', f: 784, t: 0.14, at: 0.24, vol: 0.3 }, { wave: 'triangle', f: 1047, t: 0.4, at: 0.36, vol: 0.3 }]);
  def('lose',  [{ wave: 'triangle', f: 392, t: 0.2, vol: 0.3 }, { wave: 'triangle', f: 330, t: 0.2, at: 0.18, vol: 0.3 }, { wave: 'triangle', f: [262, 196], t: 0.5, at: 0.36, vol: 0.3 }]);
  return {
    def: def, init: init, unlock: unlock, play: play, asked: asked, defs: defs,
    muted: function () { return muted; }, ready: function () { return !!(ac && ac.state === 'running'); },
    vol: function (v) { level = v; if (out) out.gain.value = v; }
  };
})();
if (typeof module !== 'undefined') module.exports = Sound;
