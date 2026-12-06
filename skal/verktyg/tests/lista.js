// The tool's rules, checked in Node: what may be written in, the list's order, taking away and bringing back, and reading a copy
// from a file. It prints labelled values; a line that starts with !! is a fault (tests/run.js then fails the run).
const TOOL = require('../src/falt.js'), Items = require('../src/lista.js'), Save = require('../grund/save.js');
function say(label, value, ok, why) { console.log((ok ? '   ' : '!! ') + label + ': ' + value + (ok ? '' : '   <- ' + why)); }
const F = [{ key: 'rubrik', label: 'Rubrik', type: 'text', required: true }, { key: 'text', label: 'Anteckning', type: 'area' }, { key: 'antal', label: 'Antal', type: 'number' }, { key: 'sort', label: 'Sort', type: 'choice', options: ['a', 'b'] }, { key: 'klar', label: 'Klar', type: 'check', done: true }];

console.log('-- the fields of this tool');
{ const keys = TOOL.fields.map(f => f.key), kinds = ['text', 'area', 'number', 'date', 'check', 'choice'];
  say('fields', keys.join(', '), keys.length > 0 && new Set(keys).size === keys.length && keys.every(k => /^[a-z][a-z0-9_]*$/.test(k)), 'every field needs its own key, small letters without å ä ö');
  const odd = TOOL.fields.filter(f => kinds.indexOf(f.type) < 0 || !f.label || (f.type === 'choice' && !(f.options || []).length));
  say('every field has a label and a known type', odd.length ? odd.map(f => f.key).join(', ') : 'yes', odd.length === 0, 'types: ' + kinds.join(', ') + '; a choice needs options');
  say('a heading for the list', (TOOL.fields.filter(f => f.type === 'text')[0] || {}).key, TOOL.fields.some(f => f.type === 'text'), 'the first text field is the heading');
  const missing = ['add', 'save', 'cancel', 'remove', 'removed', 'undo', 'search', 'none', 'noHit', 'needed', 'notNumber', 'onlyHere', 'notKept'].filter(w => !TOOL.words[w]);
  say('the words', missing.length ? 'missing: ' + missing.join(', ') : 'all there', missing.length === 0, 'every word the page shows'); }

console.log('-- what may be written in');
{ let c = Items.check({ rubrik: '  Byta olja  ', text: ' rad 1\nrad 2 ', antal: '2,5', sort: 'a', klar: 1 }, F);
  say('a filled form', JSON.stringify(c.values), c.ok && c.values.rubrik === 'Byta olja' && c.values.antal === 2.5 && c.values.klar === true && c.values.text === 'rad 1\nrad 2', 'spaces trimmed, a decimal comma is a number, a tick is true or false');
  c = Items.check({ rubrik: '   ', antal: 'tre' }, F);
  say('an empty heading and a word for a number', JSON.stringify(c.errors), !c.ok && c.errors.rubrik === 'needed' && c.errors.antal === 'notNumber', 'both must be said');
  c = Items.check({ rubrik: 'x', antal: '', sort: 'zzz' }, F);
  say('nothing in a number, and a choice that is not one', c.values.antal + ', "' + c.values.sort + '"', c.ok && c.values.antal === null && c.values.sort === '', 'an empty number is no number; an unknown choice is no choice');
  c = Items.check(undefined, F);
  say('nothing at all', JSON.stringify(c.errors), !c.ok && c.errors.rubrik === 'needed', 'no fault, only "needed"'); }

console.log('-- the list');
{ const st = Items.make(), v = (rubrik, klar, text) => Items.check({ rubrik, klar, text }, F).values;
  const a = Items.add(st, v('Bromsar', false, 'fram'), 1000), b = Items.add(st, v('Däck', false, 'vinter'), 2000), c = Items.add(st, v('Lack', true, 'röd'), 3000);
  say('three things', st.items.map(i => i.id).join(','), st.items.length === 3 && a.id === 1 && c.id === 3 && st.nextId === 4, 'each gets its own number');
  say('the order shown', Items.shown(st, F, '').map(i => i.v.rubrik).join(', '), Items.shown(st, F, '').map(i => i.v.rubrik).join() === 'Däck,Bromsar,Lack', 'newest first, ticked last');
  Items.change(st, a.id, v('Bromsar bak', false, 'bak'), 4000);
  say('one changed', Items.shown(st, F, '').map(i => i.v.rubrik).join(', '), Items.shown(st, F, '')[0].v.rubrik === 'Bromsar bak', 'a changed thing comes first');
  say('a search', Items.shown(st, F, ' VINTER ').map(i => i.v.rubrik).join(', '), Items.shown(st, F, ' VINTER ').length === 1, 'any text field, big or small letters');
  say('a search with no hit', Items.shown(st, F, 'zzz').length, Items.shown(st, F, 'zzz').length === 0, 'nothing');
  const gone = Items.remove(st, b.id);
  say('one taken away', st.items.map(i => i.v.rubrik).join(', '), st.items.length === 2 && gone.item.id === b.id, 'it is gone from the list');
  say('and brought back', Items.restore(st, gone) + ': ' + st.items.map(i => i.id).join(','), st.items.map(i => i.id).join() === '1,2,3', 'in the same place');
  say('brought back twice', Items.restore(st, gone) + ', ' + st.items.length + ' things', st.items.length === 3, 'never two of the same');
  say('a thing that is not there', Items.remove(st, 99) + ', ' + Items.change(st, 99, {}, 1), Items.remove(st, 99) === null && Items.change(st, 99, {}, 1) === null, 'no fault');
  const d = Items.add(st, v('Ny', false, ''), 5000);
  say('a new thing after one was taken away and brought back', d.id, d.id === 4, 'a number is never used twice');
  const text = Items.asText(st, F, { yes: 'Ja', no: 'Nej' });
  say('everything as text', text.split('\n\n').length + ' blocks, first: ' + text.split('\n')[0], text.split('\n\n').length === 4 && text.indexOf('Rubrik: Ny') === 0 && text.indexOf('Klar: Ja') > 0, 'a block for each thing, a line for each field that has something'); }

console.log('-- kept, and read back');
{ const mem = Save.memory(); Save.setup({ storage: mem, key: 't.save', version: 1, migrate: {} });
  const st = Items.make(); Items.add(st, { rubrik: 'A', klar: false }, 10); Items.add(st, { rubrik: 'B', klar: true }, 20); Save.write(st);
  const back = Items.take(Save.read());
  say('written and read', back && back.items.map(i => i.v.rubrik).join(',') + ', next number ' + back.nextId, !!back && back.items.length === 2 && back.nextId === 3, 'the same list comes back');
  say('nothing kept yet', String(Items.take(null)), Items.take(null) === null, 'a new user starts with an empty list');
  say('a file that is something else', [Items.take({}), Items.take({ items: 'x' }), Items.take({ items: [{ id: 1 }] }), Items.take('text')].join(','), [Items.take({}), Items.take({ items: 'x' }), Items.take({ items: [{ id: 1 }] }), Items.take('text')].every(x => x === null), 'not a list: refuse it whole');
  const messy = Items.take({ nextId: 1, items: [{ id: 5, made: 1, v: { rubrik: 'a' } }, { id: 5, made: 2, v: { rubrik: 'b' } }, { v: { rubrik: 'c' } }] });
  say('a file with the same number twice and one without', messy.items.map(i => i.id).join(',') + ', next ' + messy.nextId, new Set(messy.items.map(i => i.id)).size === 3 && messy.nextId > Math.max(...messy.items.map(i => i.id)), 'every thing ends up with its own number'); }
