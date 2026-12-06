/* Log: the error log and the frame log, kept by the page (the Survival game's lesson 7: without them "it got laggy" is a guess).
   Every error (a thrown one, an unhandled promise, a frame's update or draw) goes to Log.errText(); every second of play writes
   a line to Log.frameText() (fps, the average and worst frame, what the frame spent its time on, the game's state); a frame over
   RULES.log.spikeMs writes a SPIKE line at once. The last lines are kept in browser storage too (when there is one), so a crash that reloads the page keeps its trail. Loads in Node (no window at load time). */
var Log = (function () {
  var errs = [], frames = [], n = 0, keep = 1200, spikeMs = 50, storage = null, stateFn = null, onErr = null;
  var sec = { t: 0, count: 0, sum: 0, worst: 0, parts: {} };
  function push(arr, txt) { arr.push(txt); if (arr.length > keep) arr.splice(0, arr.length - keep); }
  function stamp() { return new Date().toISOString().slice(11, 19); }
  function state() { try { return stateFn ? stateFn() : ''; } catch (e) { return ''; } }
  function err(where, e) {
    var msg = where + ': ' + (e && e.message ? e.message : String(e)), st = e && e.stack ? String(e.stack).split('\n').slice(1, 4).map(function (l) { return l.trim(); }).join(' < ') : '';
    n++; push(errs, stamp() + ' ' + msg + (st ? ' [' + st + ']' : '') + (state() ? ' | ' + state() : ''));
    try { if (storage) storage.setItem('game.errlog', errs.slice(-300).join('\n')); } catch (x) {}
    if (onErr) { try { onErr(msg); } catch (x) {} }
  }
  function frame(ms, parts) {              /* called once a frame with the frame's milliseconds and its parts {update, draw} */
    var now = Date.now(); if (!sec.t) sec.t = now;
    sec.count++; sec.sum += ms; if (ms > sec.worst) sec.worst = ms; for (var k in parts) sec.parts[k] = (sec.parts[k] || 0) + parts[k];
    if (ms > spikeMs) push(frames, stamp() + ' SPIKE ' + ms.toFixed(0) + 'ms | ' + partsText(parts) + ' | ' + state());
    if (now - sec.t >= 1000) {
      var avg = sec.sum / sec.count, pp = {}; for (var j in sec.parts) pp[j] = sec.parts[j] / sec.count;
      push(frames, stamp() + ' fps ' + sec.count + ' avg ' + avg.toFixed(1) + 'ms worst ' + sec.worst.toFixed(0) + 'ms | ' + partsText(pp) + ' | ' + state());
      sec = { t: now, count: 0, sum: 0, worst: 0, parts: {} };
    }
  }
  function partsText(p) { var out = []; for (var k in p) out.push(k + ' ' + (+p[k]).toFixed(1)); return out.join(' '); }
  function install(w, store, rules) {       /* the page's listeners: window errors and unhandled promises */
    storage = store || null; if (rules) { keep = rules.keep || keep; spikeMs = rules.spikeMs || spikeMs; }
    w.addEventListener('error', function (ev) { err('error', ev.error || ev.message); });
    w.addEventListener('unhandledrejection', function (ev) { err('promise', ev.reason); });
  }
  function download(doc, name, txt) {       /* a text file to the downloads folder */
    var a = doc.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'text/plain' })); a.download = name; doc.body.appendChild(a); a.click(); doc.body.removeChild(a);
  }
  return {
    err: err, frame: frame, install: install, download: download,
    state: function (f) { stateFn = f; }, onError: function (f) { onErr = f; },
    errText: function () { return errs.join('\n'); }, frameText: function () { return frames.join('\n'); },
    count: function () { return n; }, lines: function () { return errs.slice(); }, frameLines: function () { return frames.slice(); },
    setup: function (o) { if (o.keep) keep = o.keep; if (o.spikeMs) spikeMs = o.spikeMs; }
  };
})();
if (typeof module !== 'undefined') module.exports = Log;
