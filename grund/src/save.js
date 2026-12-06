/* Save: what the player has (a best score, a list, a game half played) kept in the browser's storage, with a version and
   migrations, plus Save to a file and Load from a file. Robin's Survival game, lesson 22: every change to what is saved needs a
   once-migration, and a save made under another layout is dropped rather than loaded wrong.
   Save.setup({ storage: Save.storage(window), key: 'mitt-bygge.save', version: 1, migrate: { 2: function (s) { ... } } });
   Save.write(state); Save.read() (null when there is none; migrations run in order); Save.tick(dt, getState) saves every
   `every` seconds; Save.toFile(document, state, name); Save.fromFile(file, cb).
   Save.storage(window) is the browser's own storage when it can be used, and a store in memory when it cannot (a page shown
   inside the Claude app has none): the game then plays the same and forgets when the page closes. Save.lasting() says which.
   Loads in Node with a fake storage. */
var Save = (function () {
  var S = { storage: null, key: 'game.save', version: 1, layoutKey: '', migrate: {}, every: 10, t: 0, last: null, why: '' };
  function setup(o) { for (var k in o) S[k] = o[k]; }
  function write(state) {
    var rec = { v: S.version, layout: S.layoutKey, t: Date.now(), state: state };
    try { S.storage.setItem(S.key, JSON.stringify(rec)); S.last = rec; return true; } catch (e) { S.why = 'cannot write: ' + e.message; return false; }
  }
  function read() {
    var txt = null; try { txt = S.storage.getItem(S.key); } catch (e) { S.why = 'cannot read: ' + e.message; return null; }
    if (!txt) { S.why = 'no save'; return null; }
    var rec; try { rec = JSON.parse(txt); } catch (e) { S.why = 'the save is not readable'; return null; }
    return take(rec);
  }
  function take(rec) {                        /* a record from storage or a file: the layout checked, the migrations run */
    if (!rec || typeof rec !== 'object' || !rec.state) { S.why = 'not a save'; return null; }
    if (S.layoutKey && rec.layout !== S.layoutKey) { S.why = 'a save from another world layout (' + rec.layout + ')'; return null; }
    var v = rec.v || 1, st = rec.state;
    while (v < S.version) { v++; if (S.migrate[v]) st = S.migrate[v](st) || st; }   /* each step is written once, when the shape changes */
    S.why = ''; S.last = rec; return st;
  }
  function clear() { try { S.storage.removeItem(S.key); } catch (e) {} S.last = null; }
  function tick(dt, getState) { S.t += dt; if (S.t >= S.every) { S.t = 0; write(getState()); } }
  function toFile(doc, state, name) {
    var rec = { v: S.version, layout: S.layoutKey, t: Date.now(), state: state };
    var a = doc.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(rec)], { type: 'application/json' })); a.download = name || 'save.json'; doc.body.appendChild(a); a.click(); doc.body.removeChild(a);
  }
  function memory() { var m = {}; return { memory: true, getItem: function (k) { return Object.prototype.hasOwnProperty.call(m, k) ? m[k] : null; }, setItem: function (k, v) { m[k] = String(v); }, removeItem: function (k) { delete m[k]; } }; }
  function storage(w) { try { var st = w.localStorage, k = '__prov__'; st.setItem(k, '1'); st.removeItem(k); return st; } catch (e) { return memory(); } }
  function fromFile(file, cb) { var r = new FileReader(); r.onload = function () { var rec = null; try { rec = JSON.parse(r.result); } catch (e) {} cb(take(rec), S.why); }; r.readAsText(file); }
  return { setup: setup, write: write, read: read, take: take, clear: clear, tick: tick, toFile: toFile, fromFile: fromFile, storage: storage, memory: memory, lasting: function () { return !!(S.storage && !S.storage.memory); }, why: function () { return S.why; }, version: function () { return S.version; } };
})();
if (typeof module !== 'undefined') module.exports = Save;
