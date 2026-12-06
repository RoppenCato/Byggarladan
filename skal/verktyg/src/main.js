/* Main: the only file that touches the page. It builds the page from TOOL (the fields and the words), shows the list by the
   rules in Items, and keeps the state with Save (versioned). Text the user wrote is always put in with textContent, never as
   HTML. There is no "are you sure?" box: a thing taken away can be brought back with Ångra.
   App is there for the AI's checks: App.state(), App.shown(), App.open(id or 'new'), App.lasting(), App.trial().
   With ?prov=1 in the address the tool keeps its things under a key of its own: try it there, never in his real list. */
var App = (function () {
  var W = TOOL.words, F = TOOL.fields, root = document.getElementById('verktyg'), store = Save.storage(window);
  var trial = /[?&]prov=1(&|$)/.test(String((window.location && window.location.search) || ''));   /* ?prov=1: a store of its own, so a check never writes among what he has written */
  Log.install(window, store.memory ? null : store, { keep: 400 });
  Save.setup({ storage: store, key: TOOL.save.key + (trial ? '.prov' : ''), version: TOOL.save.version, migrate: {} });   /* a change to the fields' keys: raise the version, add the step here */
  var st = Items.take(Save.read()) || Items.make(), search = '', editing = null, gone = null, toastTimer = null, inputs = {};
  var headKey = (F.filter(function (f) { return f.type === 'text'; })[0] || F[0]).key, doneKey = Items.doneKey(F);

  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function keep() { Save.write(st); }
  function day(ms) { try { return new Date(ms).toLocaleDateString('sv-SE', { day: 'numeric', month: 'short' }); } catch (e) { return ''; } }

  var top = el('header', 'top'), h1 = el('h1', null, TOOL.title), lead = el('p', 'lead', TOOL.lead), count = el('span', 'count');
  var find = el('input', 'find'); find.type = 'search'; find.placeholder = W.search; find.setAttribute('aria-label', W.search);
  var list = el('ul', 'list'), empty = el('p', 'empty'), addBtn = el('button', 'add', '+ ' + W.add); addBtn.type = 'button';
  var notice = el('p', 'notice', (trial && W.trial ? W.trial + ' ' : '') + (Save.lasting() ? W.onlyHere : W.notKept)), more = el('div', 'more');
  var toast = el('div', 'toast'), sheet = el('div', 'sheet'), form = el('form', 'form'), pick = el('input'); pick.type = 'file'; pick.accept = '.json,application/json'; pick.hidden = true;
  h1.appendChild(count); top.appendChild(h1); top.appendChild(lead); top.appendChild(find);
  [['toFile', function () { Save.toFile(document, st, (TOOL.save.key || 'kopia') + '.json'); }], ['fromFile', function () { pick.click(); }], ['copy', copyAll]].forEach(function (b) { var n = el('button', 'plain', W[b[0]]); n.type = 'button'; n.addEventListener('click', b[1]); more.appendChild(n); });
  sheet.hidden = true; toast.hidden = true; sheet.appendChild(form);
  [top, empty, list, notice, more, pick, addBtn, toast, sheet].forEach(function (n) { root.appendChild(n); });

  function say(text, action, fn) {                       /* a line at the bottom that goes away by itself */
    toast.textContent = ''; toast.appendChild(el('span', null, text));
    if (action) { var b = el('button', 'plain', action); b.type = 'button'; b.addEventListener('click', function () { toast.hidden = true; fn(); }); toast.appendChild(b); }
    toast.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(function () { toast.hidden = true; }, 6000);
  }
  function show() {
    var rows = Items.shown(st, F, search);
    count.textContent = st.items.length ? ' ' + st.items.length + ' ' + W.count : '';
    empty.hidden = rows.length > 0; empty.textContent = st.items.length ? W.noHit : W.none;
    list.textContent = '';
    rows.forEach(function (it) {
      var li = el('li', 'item' + (doneKey && it.v[doneKey] ? ' done' : ''));
      if (doneKey) {
        var tick = el('button', 'tick'); tick.type = 'button'; tick.setAttribute('aria-label', F.filter(function (f) { return f.key === doneKey; })[0].label); tick.setAttribute('aria-pressed', it.v[doneKey] ? 'true' : 'false');
        tick.addEventListener('click', function (e) { e.stopPropagation(); var v = {}; for (var k in it.v) v[k] = it.v[k]; v[doneKey] = !v[doneKey]; Items.change(st, it.id, v, Date.now()); keep(); show(); });
        li.appendChild(tick);
      }
      var body = el('button', 'body'); body.type = 'button'; body.appendChild(el('strong', null, it.v[headKey] || ''));
      F.forEach(function (f) {
        if (f.key === headKey || f.type === 'check') return; var v = it.v[f.key]; if (v === '' || v == null) return;
        body.appendChild(el('span', f.type === 'area' ? 'long' : 'short', f.type === 'area' ? String(v) : f.label + ': ' + v));
      });
      body.appendChild(el('em', null, day(it.changed)));
      body.addEventListener('click', function () { open(it.id); });
      li.appendChild(body); list.appendChild(li);
    });
  }
  function open(id) {                                    /* the form, for a new thing or one that is there */
    editing = id; inputs = {}; form.textContent = '';
    var it = id === 'new' ? null : st.items.filter(function (x) { return x.id === id; })[0];
    if (id !== 'new' && !it) return;
    form.appendChild(el('h2', null, it ? W.editTitle : W.addTitle));
    F.forEach(function (f) {
      var wrap = el('label', 'field ' + f.type), input, val = it ? it.v[f.key] : (f.type === 'check' ? false : '');
      if (f.type === 'area') { input = el('textarea'); input.rows = 4; input.value = val == null ? '' : val; }
      else if (f.type === 'choice') { input = el('select'); [''].concat(f.options || []).forEach(function (o) { var op = el('option', null, o); op.value = o; input.appendChild(op); }); input.value = val || ''; }
      else if (f.type === 'check') { input = el('input'); input.type = 'checkbox'; input.checked = !!val; }
      else { input = el('input'); input.type = f.type === 'date' ? 'date' : 'text'; if (f.type === 'number') input.inputMode = 'decimal'; input.value = val == null ? '' : val; }
      if (f.hint && f.type !== 'check' && f.type !== 'choice') input.placeholder = f.hint;
      inputs[f.key] = input;
      if (f.type === 'check') { wrap.appendChild(input); wrap.appendChild(el('span', 'name', f.label)); } else { wrap.appendChild(el('span', 'name', f.label)); wrap.appendChild(input); }
      wrap.appendChild(el('span', 'error')); form.appendChild(wrap);
    });
    var row = el('div', 'buttons'), save = el('button', 'primary', W.save), cancel = el('button', 'plain', W.cancel); save.type = 'submit'; cancel.type = 'button';
    cancel.addEventListener('click', close); row.appendChild(save); row.appendChild(cancel);
    if (it) { var del = el('button', 'plain danger', W.remove); del.type = 'button'; del.addEventListener('click', function () { gone = Items.remove(st, it.id); keep(); close(); show(); say(W.removed, W.undo, function () { if (Items.restore(st, gone)) { keep(); show(); } }); }); row.appendChild(del); }
    form.appendChild(row); sheet.hidden = false; document.body.classList.add('open');
    var first = inputs[F[0].key]; if (first && first.focus && id === 'new') { try { first.focus(); } catch (e) {} }
  }
  function close() { sheet.hidden = true; editing = null; document.body.classList.remove('open'); }
  function submit(e) {
    e.preventDefault();
    var values = {}; F.forEach(function (f) { values[f.key] = f.type === 'check' ? inputs[f.key].checked : inputs[f.key].value; });
    var c = Items.check(values, F), marks = form.querySelectorAll('.error');
    F.forEach(function (f, i) { marks[i].textContent = c.errors[f.key] ? W[c.errors[f.key]] : ''; });
    if (!c.ok) { var bad = F.filter(function (f) { return c.errors[f.key]; })[0]; try { inputs[bad.key].focus(); } catch (x) {} return; }
    if (editing === 'new') Items.add(st, c.values, Date.now()); else Items.change(st, editing, c.values, Date.now());
    keep(); close(); show();
  }
  function copyAll() {
    var text = Items.asText(st, F, W);
    try { navigator.clipboard.writeText(text).then(function () { say(W.copied); }, function () { showText(text); }); } catch (e) { showText(text); }
  }
  function showText(text) {                              /* where copying is not allowed: the text in a box, to mark and copy by hand */
    editing = null; form.textContent = ''; form.appendChild(el('h2', null, W.copy));
    var box = el('textarea'); box.rows = 12; box.readOnly = true; box.value = text; form.appendChild(box);
    var row = el('div', 'buttons'), ok = el('button', 'primary', W.cancel); ok.type = 'button'; ok.addEventListener('click', close); row.appendChild(ok); form.appendChild(row);
    sheet.hidden = false; try { box.focus(); box.select(); } catch (e) {}
  }
  form.addEventListener('submit', submit);
  sheet.addEventListener('click', function (e) { if (e.target === sheet) close(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !sheet.hidden) close(); });
  addBtn.addEventListener('click', function () { open('new'); });
  find.addEventListener('input', function () { search = find.value; show(); });
  pick.addEventListener('change', function () {
    var file = pick.files && pick.files[0]; if (!file) return;
    Save.fromFile(file, function (data) { var next = Items.take(data); pick.value = ''; if (!next) { say(W.badFile); return; } var before = st; st = next; keep(); show(); say(W.readIn, W.undo, function () { st = before; keep(); show(); }); });
  });
  show();
  return { state: function () { return st; }, shown: function () { return Items.shown(st, F, search); }, open: open, close: close, lasting: function () { return Save.lasting(); }, trial: function () { return trial; } };
})();
