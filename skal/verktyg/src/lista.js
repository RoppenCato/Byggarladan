/* Items: the rules of the list, and nothing else. No page, no storage, no clock: a state (plain data) and functions that
   change it. The time is handed in, so a test can decide what "now" is.
   var st = Items.make()                     { nextId: 1, items: [] }
   Items.check(values, fields)               { ok, errors: { key: 'needed' | 'notNumber' }, values: cleaned }
   Items.add(st, values, now)                a new thing, with an id and when it was made
   Items.change(st, id, values, now)         new values for a thing
   Items.remove(st, id) -> gone              takes it out;  Items.restore(st, gone) puts it back where it was
   Items.shown(st, fields, search)           what the list shows: the search applied, ticked things last, newest first
   Items.asText(st, fields)                  everything as plain text, for copying
   Items.take(data)                          a state read from a file, checked; null when it is not one */
var Items = (function () {
  function make() { return { nextId: 1, items: [] }; }
  function check(values, fields) {
    var out = {}, errors = {}, ok = true;
    fields.forEach(function (f) {
      var v = values ? values[f.key] : undefined;
      if (f.type === 'check') v = !!v;
      else if (f.type === 'number') {
        var t = String(v == null ? '' : v).trim().replace(',', '.');                /* a Swedish decimal comma is a number too */
        if (t === '') v = null; else if (isFinite(Number(t))) v = Number(t); else { errors[f.key] = 'notNumber'; ok = false; v = null; }
      } else v = String(v == null ? '' : v).trim();
      if (f.required && (v === '' || v === null) && !errors[f.key]) { errors[f.key] = 'needed'; ok = false; }
      if (f.type === 'choice' && v !== '' && (f.options || []).indexOf(v) < 0) v = '';
      out[f.key] = v;
    });
    return { ok: ok, errors: errors, values: out };
  }
  function find(st, id) { for (var i = 0; i < st.items.length; i++) if (st.items[i].id === id) return i; return -1; }
  function add(st, values, now) { var it = { id: st.nextId++, made: now, changed: now, v: values }; st.items.push(it); return it; }
  function change(st, id, values, now) { var i = find(st, id); if (i < 0) return null; st.items[i].v = values; st.items[i].changed = now; return st.items[i]; }
  function remove(st, id) { var i = find(st, id); if (i < 0) return null; return { at: i, item: st.items.splice(i, 1)[0] }; }
  function restore(st, gone) { if (!gone || find(st, gone.item.id) >= 0) return false; st.items.splice(Math.min(gone.at, st.items.length), 0, gone.item); return true; }
  function doneKey(fields) { for (var i = 0; i < fields.length; i++) if (fields[i].type === 'check' && fields[i].done) return fields[i].key; return null; }
  function shown(st, fields, search) {
    var q = String(search || '').trim().toLowerCase(), dk = doneKey(fields);
    var list = st.items.filter(function (it) {
      if (!q) return true;
      return fields.some(function (f) { var v = it.v[f.key]; return f.type !== 'check' && v != null && String(v).toLowerCase().indexOf(q) >= 0; });
    });
    return list.slice().sort(function (a, b) {
      var da = dk && a.v[dk] ? 1 : 0, db = dk && b.v[dk] ? 1 : 0;
      return da - db || b.changed - a.changed || b.id - a.id;
    });
  }
  function asText(st, fields, words) {
    return shown(st, fields, '').map(function (it) {
      return fields.map(function (f) { var v = it.v[f.key]; if (f.type === 'check') v = v ? (words ? words.yes : 'yes') : (words ? words.no : 'no'); return v === '' || v == null ? null : f.label + ': ' + v; }).filter(Boolean).join('\n');
    }).join('\n\n');
  }
  function take(data) {
    if (!data || typeof data !== 'object' || !Array.isArray(data.items)) return null;
    var st = make(), top = 0;
    for (var i = 0; i < data.items.length; i++) {
      var it = data.items[i]; if (!it || typeof it !== 'object' || typeof it.v !== 'object' || it.v === null) return null;
      var id = typeof it.id === 'number' && it.id > 0 && find(st, it.id) < 0 ? it.id : 0;
      st.items.push({ id: id, made: +it.made || 0, changed: +it.changed || +it.made || 0, v: it.v }); top = Math.max(top, id);
    }
    st.items.forEach(function (x) { if (!x.id) x.id = ++top; });                    /* a thing without a usable id gets a new one */
    st.nextId = Math.max(top + 1, +data.nextId || 1);
    return st;
  }
  return { make: make, check: check, add: add, change: change, remove: remove, restore: restore, shown: shown, asText: asText, take: take, doneKey: doneKey };
})();
if (typeof module !== 'undefined') module.exports = Items;
