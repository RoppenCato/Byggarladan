// The base every build shares, checked in Node: the finger and the keys, the on-screen pad, chance that can be repeated, and
// what is kept. It prints labelled values; a line that starts with !! is a fault (tests/run.js then fails the run).
const Input = require('../grund/input.js'), Pad = require('../grund/pad.js'), Rng = require('../grund/rng.js'), Save = require('../grund/save.js'), Sound = require('../grund/sound.js');
const DT = 1 / 60;
function say(label, value, ok, why) { console.log((ok ? '   ' : '!! ') + label + ': ' + value + (ok ? '' : '   <- ' + why)); }

console.log('-- the finger and the keys');
{ Input.reset(); Input.point('down', 1, 50, 60);
  say('a press is seen', Input.taps().length + ' press at ' + Input.taps()[0].x + ', ' + Input.taps()[0].y, Input.taps().length === 1, 'one press, one tap');
  Input.endFrame(DT);
  say('and only for one frame', Input.taps().length, Input.taps().length === 0 && Input.down === true, 'a held finger is not a new press every frame');
  Input.point('move', 1, 120, 60); Input.point('up', 1, 120, 60); const sw = Input.swipes(24);
  say('a finger drawn to the right', sw.length ? sw[0].dir : 'nothing', sw.length === 1 && sw[0].dir === 'right', 'a swipe should have a direction');
  Input.endFrame(DT); Input.key('Space', true);
  say('the space key', Input.pressed('a'), Input.pressed('a') === true, 'space is the action a');
  Input.endFrame(DT);
  say('a held key is not pressed again', Input.pressed('a') + ', held ' + Input.held('a'), Input.pressed('a') === false && Input.held('a') === true, 'pressed is for one frame');
  Input.key('ArrowRight', true); Input.key('ArrowDown', true); const ax = Input.axis();
  say('right and down together', ax.x.toFixed(2) + ', ' + ax.y.toFixed(2), Math.abs(Math.hypot(ax.x, ax.y) - 1) < 1e-9, 'a slanted move must not be faster than a straight one');
  Input.reset(); }

console.log('-- the pad on the screen');
{ const view = { w: 360, h: 800 }; Input.reset(); Pad.setup({ stick: 'free', buttons: [{ action: 'a', label: 'Hoppa' }] });
  const b = Pad.boxes(view)[0];
  say('the button', Math.round(b.x) + ', ' + Math.round(b.y) + ' and ' + (b.r * 2) + ' units across', b.r * 2 >= 60 && b.x + b.r <= view.w && b.y + b.r <= view.h, 'a button is at least 60 units across and inside the view');
  Input.point('down', 1, 100, 600); Input.point('move', 1, 144, 600); let m = Pad.update(view);
  say('a finger dragged to the right', m.x.toFixed(2) + ', ' + m.y.toFixed(2) + ', moving ' + m.moving, m.moving && Math.abs(m.x - 1) < 1e-9 && m.y === 0, 'a full drag is a full move');
  say('the button is not pressed by the stick', Pad.held('a'), Pad.held('a') === false, 'the stick must not press the button');
  Input.point('down', 2, b.x, b.y); Pad.update(view);
  say('a second finger on the button', 'pressed ' + Pad.pressed('a') + ', held ' + Pad.held('a') + ', still moving ' + Pad.move().moving, Pad.pressed('a') && Pad.held('a') && Pad.move().moving, 'steer and press at the same time');
  Input.endFrame(DT); Pad.update(view);
  say('the next frame', 'pressed ' + Pad.pressed('a') + ', held ' + Pad.held('a'), !Pad.pressed('a') && Pad.held('a'), 'pressed is for one frame');
  Input.point('up', 2, b.x, b.y); Input.point('up', 1, 144, 600); Input.endFrame(DT); m = Pad.update(view);
  say('both fingers lifted', 'held ' + Pad.held('a') + ', moving ' + m.moving, !Pad.held('a') && !m.moving, 'nothing held, nothing moves');
  Input.key('ArrowLeft', true); m = Pad.update(view);
  say('the left key', m.x + ', moving ' + m.moving, m.x === -1 && m.moving, 'keys steer the same way');
  Input.reset(); Pad.setup({ stick: 'sideways', buttons: [{ action: 'a' }] }); Input.point('down', 1, 100, 600); Input.point('move', 1, 100, 560); m = Pad.update(view);
  say('a sideways stick dragged straight up', m.x.toFixed(2) + ', ' + m.y + ', moving ' + m.moving, m.y === 0 && !m.moving, 'a sideways stick only goes left and right');
  Input.reset(); Input.press('right', true); Input.press('up', true); m = Pad.update(view);
  say('a sideways stick with the keys right and up held', m.x + ', ' + m.y + ', moving ' + m.moving, m.x === 1 && m.y === 0 && m.moving, 'up held as well must not slow the walk to the side');
  Input.reset(); Input.press('up', true); m = Pad.update(view);
  say('a sideways stick with only up held', m.x + ', ' + m.y + ', moving ' + m.moving, m.x === 0 && m.y === 0 && !m.moving, 'up alone is no move on a sideways stick');
  Input.reset(); }

console.log('-- chance that can be repeated');
{ const a = Rng.seed(42), b = Rng.seed(42), c = Rng.seed(43); let same = true, other = false, lo = 1, hi = 0, sum = 0;
  for (let i = 0; i < 2000; i++) { const x = Rng.next(a), y = Rng.next(b), z = Rng.next(c); if (x !== y) same = false; if (x !== z) other = true; lo = Math.min(lo, x); hi = Math.max(hi, x); sum += x; }
  say('the same seed twice', same ? 'the same 2000 numbers' : 'different', same, 'a seed must give the same numbers');
  say('another seed', other ? 'other numbers' : 'the same', other, 'a seed must matter');
  say('spread', lo.toFixed(3) + ' to ' + hi.toFixed(3) + ', average ' + (sum / 2000).toFixed(3), lo >= 0 && hi < 1 && Math.abs(sum / 2000 - 0.5) < 0.03, 'numbers from 0 up to 1, evenly');
  const r = Rng.seed(9); let ok = true; for (let i = 0; i < 500; i++) { const n = Rng.int(r, 2, 5); if (n < 2 || n > 5 || n !== Math.floor(n)) ok = false; }
  say('whole numbers from 2 to 5', ok ? 'all inside' : 'outside', ok, 'both ends included, nothing outside'); }

console.log('-- what is kept');
{ const mem = Save.memory(); Save.setup({ storage: mem, key: 'test.save', version: 1, migrate: {} });
  say('nothing kept at first', String(Save.read()), Save.read() === null, 'a new player has no save');
  Save.write({ best: 41 }); const back = Save.read();
  say('what was written comes back', back && back.best, !!back && back.best === 41, 'what was written must be read');
  Save.setup({ storage: mem, key: 'test.save', version: 2, migrate: { 2: st => ({ best: st.best, rounds: 0 }) } }); const moved = Save.read();
  say('an older save is moved to the new shape', JSON.stringify(moved), !!moved && moved.best === 41 && moved.rounds === 0, 'a migration must run once, in order');
  const broken = { getItem() { throw new Error('no storage'); }, setItem() { throw new Error('no storage'); }, removeItem() {} };
  Save.setup({ storage: broken, key: 'test.save', version: 1, migrate: {} });
  say('a storage that refuses', 'read ' + Save.read() + ', write ' + Save.write({ best: 1 }), Save.read() === null && Save.write({ best: 1 }) === false, 'the game must go on without a save');
  const none = Save.storage({ get localStorage() { throw new Error('denied'); } });
  say('no storage in the browser', none.memory ? 'kept in memory' : 'real', none.memory === true, 'a page inside the Claude app has no storage: play on, in memory'); }

console.log('-- the sounds');
{ const bad = Object.keys(Sound.defs).filter(k => !Array.isArray(Sound.defs[k]) || !Sound.defs[k].length || Sound.defs[k].some(p => !(p.t > 0) || p.t > 2 || (p.vol != null && (p.vol <= 0 || p.vol > 1))));
  say('the sounds that come with the base', Object.keys(Sound.defs).join(', '), bad.length === 0, 'a part with no length, over two seconds, or louder than 1: ' + bad.join(', '));
  say('a sound asked for in Node', Sound.play('pling') + ', counted ' + Sound.asked.pling, Sound.play('pling') === false && Sound.asked.pling >= 1, 'no sound engine in Node: nothing plays, the asking is counted');
  const odd = Object.keys(Sound.hums).filter(k => !Sound.hums[k].parts.length || Sound.hums[k].parts.some(p => p.t != null || !(p.f > 0) || (p.vol != null && (p.vol <= 0 || p.vol > 1))) || !(Sound.hums[k].o.vol > 0 && Sound.hums[k].o.vol <= 0.4));
  say('the sounds that keep going', Object.keys(Sound.hums).join(', '), odd.length === 0 && !!Sound.hums.motor, 'a hum has parts with a tone and no length, and is soft (0.4 at most): ' + odd.join(', '));
  say('a hum kept in Node', Sound.keep('motor', { pitch: 1.2 }) + ', asked for pitch ' + (Sound.kept.motor && Sound.kept.motor.pitch), Sound.keep('motor', { pitch: 1.2 }) === false && Sound.kept.motor.pitch === 1.2, 'nothing sounds in Node: what was asked is kept for a test to read');
  Sound.hush('motor'); say('and hushed', String(Sound.kept.motor), Sound.kept.motor === undefined, 'a hushed hum is no longer asked for'); }

console.log('-- the sounds with a sound engine (a stand-in for the browser\'s)');
{ const made = { osc: [], buf: [], gain: [], cut: [], stopped: 0 }; let tick = null, hide = null, ac = null;
  const param = () => ({ value: 0, setValueAtTime(v) { this.value = v; }, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime(v) { this.value = v; } });
  const node = (kind, extra) => { const n = Object.assign({ connect() {}, disconnect() {}, start() {}, stop() { made.stopped++; } }, extra); if (made[kind]) made[kind].push(n); return n; };
  class Engine {
    constructor() { ac = this; this.currentTime = 10; this.sampleRate = 8000; this.state = 'running'; this.destination = {}; }
    createGain() { return node('gain', { gain: param() }); }
    createOscillator() { return node('osc', { type: 'sine', frequency: param() }); }
    createBiquadFilter() { return node('cut', { type: 'lowpass', frequency: param(), Q: param() }); }
    createBufferSource() { return node('buf', { buffer: null, loop: false, playbackRate: param() }); }
    createBuffer(ch, n) { return { getChannelData: () => new Float32Array(n) }; }
    decodeAudioData(bytes, ok) { ok({ bytes: bytes.byteLength }); }
    resume() {}
  }
  const win = { AudioContext: Engine, location: { search: '' }, document: { hidden: false, addEventListener(type, fn) { hide = fn; } }, atob: s => Buffer.from(s, 'base64').toString('binary'), setInterval(fn) { tick = fn; return 1; } };
  const b64 = s => Buffer.from(s).toString('base64');
  Sound.init(win); Sound.pack({ mynt: { vol: 0.5, takes: [b64('one'), b64('two!')] } }); Sound.unlock();
  say('the engine starts at a press', 'ready ' + Sound.ready() + ', ready sounds decoded: ' + Sound.packed().join(', '), Sound.ready() && Sound.packed().join() === 'mynt', 'unlock makes the engine and decodes what was packed before it');
  let o0 = made.osc.length; const coded = Sound.play('pling');
  say('a coded sound', coded + ', ' + (made.osc.length - o0) + ' tones started', coded === true && made.osc.length - o0 === Sound.defs.pling.length, 'one tone for each part');
  let b0 = made.buf.length; const first = Sound.play('mynt'); ac.currentTime += 1; const second = Sound.play('mynt'), t1 = made.buf[made.buf.length - 2].buffer, t2 = made.buf[made.buf.length - 1].buffer;
  say('a ready sound', first + ' and ' + second + ', two takes of ' + t1.bytes + ' and ' + t2.bytes + ' bytes, as loud as ' + made.gain[made.gain.length - 1].gain.value, first && second && made.buf.length - b0 === 2 && t1 !== t2 && made.gain[made.gain.length - 1].gain.value === 0.5, 'a ready sound plays its file at its own level, and another take the next time');
  Sound.pack({ tap: { vol: 1, takes: [b64('knock')] } }); o0 = made.osc.length; b0 = made.buf.length; ac.currentTime += 1; Sound.play('tap');
  say('a ready sound with a coded sound\'s name', (made.buf.length - b0) + ' file, ' + (made.osc.length - o0) + ' tones', made.buf.length - b0 === 1 && made.osc.length === o0, 'the ready one takes the coded one\'s place (packed after the engine started, too)');
  o0 = made.osc.length; const g0 = made.gain.length; const on = Sound.keep('motor', { pitch: 1.2, vol: 0.5, open: 0.5 }), H = Sound.hums.motor, vg = made.gain[g0], cut = made.cut[made.cut.length - 1];
  const tones = made.osc.slice(o0).map(o => o.frequency.value), wantCut = H.o.cut[0] + (H.o.cut[1] - H.o.cut[0]) * 0.5;
  say('a hum kept', on + ', tones ' + tones.join(' and ') + ' Hz, the low-pass at ' + cut.frequency.value + ', as loud as ' + vg.gain.value.toFixed(3), on === true && tones.join() === H.parts.map(p => p.f * 1.2).join() && cut.frequency.value === wantCut && Math.abs(vg.gain.value - H.o.vol * 0.5) < 1e-9, 'pitch moves every part, open moves the low-pass, vol the level');
  Sound.keep('motor', { pitch: 0.5 }); say('kept again', (made.osc.length - o0) + ' tones in all, now ' + made.osc.slice(o0).map(o => o.frequency.value).join(' and ') + ' Hz', made.osc.length - o0 === H.parts.length && made.osc[o0].frequency.value === H.parts[0].f * 0.5, 'the same sources are steered, no new ones are started');
  ac.currentTime += 0.5; tick(); const faded = vg.gain.value; const s0 = made.stopped; ac.currentTime += 5; tick();
  say('nobody keeps it', 'half a second later as loud as ' + faded + ', five seconds later ' + (made.stopped - s0) + ' sources stopped', faded === 0 && made.stopped - s0 === H.parts.length, 'a hum that is not kept fades by itself and is then stopped: nothing is left droning');
  const g1 = made.gain.length; Sound.keep('motor', { vol: 1 }); const vg2 = made.gain[g1]; win.document.hidden = true; hide();
  say('the page is hidden', 'as loud as ' + vg2.gain.value + ', asked for: ' + Object.keys(Sound.kept).join(', '), vg2.gain.value === 0 && Object.keys(Sound.kept).length === 0, 'a hidden page hums nothing'); }
