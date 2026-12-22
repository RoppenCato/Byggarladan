/* Sound: the small sounds. There are three kinds, and no other program is needed for any of them.
   1. Made in code when it is played (no file). A sound is a list of parts, plain data: { wave: 'sine' | 'triangle' | 'square' |
      'sawtooth' | 'noise', f: 440 or [from, to] (for noise: the tone of the hiss), t: seconds, at: seconds after the start,
      vol: 0 to 1 }. Sound.def('name', [parts]) adds or replaces one.
   2. Ready sounds from the box's ljudlada (recordings: hits, steps, coins, animals, fanfares). `node verktyg/ljud.mjs <bygge> <name>`
      puts them into the build's ljud/ljud.js, which hands them over with Sound.pack({ name: { vol, takes: [the file as base64] } }).
      A ready sound with the name of a coded one takes its place (that tool's tap=knapp), so the game's code need not change;
      until it is decoded, a moment after the first press, the coded one plays. Several takes: another one each time.
   Sound.play('name', { pitch: 1.2, vol: 0.8 }) plays either kind.
   3. A sound that keeps going (an engine, wind). Sound.hum('name', [parts], { cut: [300, 2500], q: 2, vol: 0.2 }) defines it:
      parts with no length ({ wave, f, vol }; noise takes band: 0.6 for a band instead of a low-pass), all through one low-pass
      when `cut` is given. Sound.keep('name', { pitch: 1.4, vol: 0.8, open: 0.5 }) makes it heard and steers it: call it every
      frame while it should be heard. It fades by itself a moment after the last call (a pause, a hidden page, the end of a
      round), so nothing is left droning. pitch multiplies every part's f; open (0 to 1) moves the low-pass from cut[0] to
      cut[1]. Sound.hush('name') stops one at once, Sound.hush() all of them. 'motor' and 'elmotor' come with the base.
   Sound.init(window) reads ?mute=1 (no sound at all: the AI tests with it). Sound.unlock() must run inside a press or a key:
   the browser lets sound start only there. The same sound is not started twice within 30 ms (a pile of them is only loud).
   Sound.asked counts what was asked for, heard or not, and Sound.kept holds the last thing each hum was asked, so a test in
   Node can check that the right sound was called. Sound.packed() names the ready sounds that are decoded.
   There is no limiter at the end, on purpose: the browser's own (a DynamicsCompressor with the numbers of Robin's MrDriver) was
   measured here to take 8 dB off a short click and add 4 dB to a long sound. Keep the loud ones few instead. */
var Sound = (function () {
  var win = null, ac = null, out = null, muted = false, level = 0.6, defs = {}, asked = {}, lastAt = {}, noiseBuf = null;
  var packs = {}, bufs = {}, lastTake = {}, hums = {}, voices = {}, kept = {}, watch = null;
  function def(name, parts) { defs[name] = parts; }
  function hum(name, parts, o) { hums[name] = { parts: parts, o: o || {} }; }
  function init(w, o) {
    win = w; try { muted = /[?&]mute=1/.test(w.location.search); } catch (e) { muted = false; } if (o && o.vol != null) level = o.vol;
    try { w.document.addEventListener('visibilitychange', function () { if (w.document.hidden) hush(); }); } catch (e) {}   /* a hidden page hums nothing */
  }
  function unlock() {
    if (muted || !win) return;
    try {
      if (!ac) { var AC = win.AudioContext || win.webkitAudioContext; if (!AC) return; ac = new AC(); out = ac.createGain(); out.gain.value = level; out.connect(ac.destination); decode(); }
      if (ac.state === 'suspended') ac.resume();
    } catch (e) {}
  }
  function noise() {
    if (!noiseBuf) { noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); var d = noiseBuf.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    return noiseBuf;
  }
  function bytes(b64) { var s = win.atob(b64), a = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a.buffer; }
  function decode() {                                    /* the ready sounds become buffers once there is a sound engine */
    if (!ac) return;
    Object.keys(packs).forEach(function (name) {
      var p = packs[name]; if (p.sent) return; p.sent = true; bufs[name] = [];
      (p.takes || []).forEach(function (b64) {
        try { var pr = ac.decodeAudioData(bytes(b64), function (buf) { bufs[name].push(buf); }, function () {}); if (pr && pr.catch) pr.catch(function () {}); } catch (e) {}
      });
    });
  }
  function pack(p) { for (var k in p) packs[k] = { vol: p[k].vol, takes: p[k].takes, sent: false }; decode(); }
  function play(name, o) {
    asked[name] = (asked[name] || 0) + 1;
    var parts = defs[name], takes = bufs[name], ready = !!(takes && takes.length);
    if ((!parts && !ready) || !ac || muted || ac.state !== 'running') return false;
    var now = ac.currentTime; if (lastAt[name] != null && now - lastAt[name] < 0.03) return false; lastAt[name] = now;
    var pitch = (o && o.pitch) || 1, v = (o && o.vol != null) ? o.vol : 1;
    try {
      if (ready) {
        var n = takes.length > 1 ? Math.floor(Math.random() * takes.length) : 0; if (takes.length > 1 && n === lastTake[name]) n = (n + 1) % takes.length; lastTake[name] = n;
        var bs = ac.createBufferSource(), bg = ac.createGain(); bs.buffer = takes[n]; bs.playbackRate.value = pitch; bg.gain.value = (packs[name].vol != null ? packs[name].vol : 1) * v;
        bs.connect(bg); bg.connect(out); bs.start(now + 0.005); return true;
      }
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
  function voice(h) {                                    /* a hum's sources, started silent */
    var g = ac.createGain(), cut = null, into = g, srcs = []; g.gain.value = 0; g.connect(out);
    if (h.o.cut) { cut = ac.createBiquadFilter(); cut.type = 'lowpass'; cut.Q.value = h.o.q || 1; cut.frequency.value = h.o.cut[0]; cut.connect(g); into = cut; }
    h.parts.forEach(function (p) {
      var pg = ac.createGain(), src, param, f = p.f || (p.wave === 'noise' ? 800 : 110); pg.gain.value = p.vol != null ? p.vol : 0.5; pg.connect(into);
      if (p.wave === 'noise') {
        src = ac.createBufferSource(); src.buffer = noise(); src.loop = true;
        var flt = ac.createBiquadFilter(); flt.type = p.band ? 'bandpass' : 'lowpass'; if (p.band) flt.Q.value = p.band; flt.frequency.value = f; src.connect(flt); flt.connect(pg); param = flt.frequency;
      } else { src = ac.createOscillator(); src.type = p.wave || 'sine'; src.frequency.value = f; src.connect(pg); param = src.frequency; }
      src.start(); srcs.push({ src: src, param: param, f: f });
    });
    if (!watch && win.setInterval) watch = win.setInterval(tend, 120);
    return { g: g, cut: cut, srcs: srcs, last: ac.currentTime };
  }
  function drop(name) { var v = voices[name]; if (!v) return; delete voices[name]; try { v.srcs.forEach(function (s) { s.src.stop(); }); v.g.disconnect(); } catch (e) {} }
  function tend() {                                      /* a hum nobody keeps fades away, and after a while its sources are stopped */
    if (!ac) return; var now = ac.currentTime;
    Object.keys(voices).forEach(function (name) {
      var v = voices[name], idle = now - v.last;
      if (idle > 0.25) { try { v.g.gain.setTargetAtTime(0, now, 0.06); } catch (e) {} }
      if (idle > 4) drop(name);
    });
  }
  function keep(name, o) {
    kept[name] = o || {};
    var h = hums[name]; if (!h || !ac || muted || ac.state !== 'running') return false;
    var now = ac.currentTime, v = voices[name], pitch = (o && o.pitch) || 1, vol = (o && o.vol != null) ? o.vol : 1, open = (o && o.open != null) ? Math.max(0, Math.min(1, o.open)) : 1;
    try {
      if (!v) v = voices[name] = voice(h);
      v.last = now;
      v.srcs.forEach(function (s) { s.param.setTargetAtTime(Math.max(20, s.f * pitch), now, 0.05); });
      if (v.cut) v.cut.frequency.setTargetAtTime(h.o.cut[0] + (h.o.cut[1] - h.o.cut[0]) * open, now, 0.08);
      v.g.gain.setTargetAtTime((h.o.vol != null ? h.o.vol : 0.2) * vol, now, 0.1);
    } catch (e) { return false; }
    return true;
  }
  function hush(name) {
    if (name) delete kept[name]; else Object.keys(kept).forEach(function (k) { delete kept[k]; });
    if (!ac) return; var now = ac.currentTime;
    (name ? [name] : Object.keys(voices)).forEach(function (n) { var v = voices[n]; if (!v) return; v.last = now - 1; try { v.g.gain.setTargetAtTime(0, now, 0.03); } catch (e) {} });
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
  /* The two engines, as Robin's driving game MrDriver makes them (he has heard those): a saw and a square an octave down through
     a low-pass that opens with the gas; an electric car is a sine and a triangle that whine. pitch 1 is 100 Hz: a petrol engine
     runs from about 0.34 (idling) to 1.5, an electric one from 1.8 to 11. */
  hum('motor',   [{ wave: 'sawtooth', f: 100, vol: 1 }, { wave: 'square', f: 50, vol: 0.5 }], { cut: [300, 2500], q: 2, vol: 0.19 });
  hum('elmotor', [{ wave: 'sine', f: 100, vol: 1 }, { wave: 'triangle', f: 50, vol: 0.5 }], { cut: [150, 1250], q: 2, vol: 0.07 });
  return {
    def: def, hum: hum, pack: pack, init: init, unlock: unlock, play: play, keep: keep, hush: hush, asked: asked, kept: kept, defs: defs, hums: hums,
    packed: function () { return Object.keys(bufs).filter(function (k) { return bufs[k].length > 0; }); },
    muted: function () { return muted; }, ready: function () { return !!(ac && ac.state === 'running'); },
    vol: function (v) { level = v; if (out) out.gain.value = v; }
  };
})();
if (typeof module !== 'undefined') module.exports = Sound;
