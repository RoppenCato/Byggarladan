// Duplicate check (from the Survival game, 2026-10-21, where it caught three real bugs no test did): a name declared twice in one
// scope (a second `function x` silently wins over the first wherever it is called), a statement swallowed by a // comment on the
// same line, and here also a global declared in two files (the page's scripts share one window).
//   node tools/dupcheck.js              every grund/*.js, src/*.js and the page's inline scripts
//   node tools/dupcheck.js file.js ...  these files
// Exits 1 when anything is found.
const fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..'), args = process.argv.slice(2);
const jsIn = d => fs.existsSync(path.join(root, d)) ? fs.readdirSync(path.join(root, d)).filter(f => f.endsWith('.js')).map(f => d + '/' + f) : [];
const files = args.length ? args : jsIn('grund').concat(jsIn('src'), ['index.html']);
function scan(sc) {
  const decl = {}, stack = [0], swallowed = scan.swallowed = [], tops = scan.tops = []; let i = 0, n = sc.length, line = 1, last = '', lastWord = '';
  const REGEX_BEFORE = /[(,=:\[!&|?{};+\-*%<>~^]|^$/, isWordStart = c => /[A-Za-z_$]/.test(c), isWord = c => /[\w$]/.test(c);
  while (i < n) {
    const c = sc[i], d = sc[i + 1];
    if (c === '\n') { line++; i++; continue; }
    if (c === '/' && d === '/') { const c0 = i; while (i < n && sc[i] !== '\n') i++; const ct = sc.slice(c0 + 2, i); if (/\b(var|let|const)\s+[A-Za-z_$][\w$]*\s*=\s*[^\n]*;/.test(ct) || /(^|[^\w$.'"`])(if|for|while)\s*\([^\n]*[;{]\s*$/.test(ct)) swallowed.push({ line, text: ct.trim().slice(0, 60) }); continue; }
    if (c === '/' && d === '*') { i += 2; while (i < n && !(sc[i] === '*' && sc[i + 1] === '/')) { if (sc[i] === '\n') line++; i++; } i += 2; continue; }
    if (c === '"' || c === "'" || c === '`') { const q = c; i++; while (i < n && sc[i] !== q) { if (sc[i] === '\\') i++; if (sc[i] === '\n') line++; i++; } i++; last = 'str'; continue; }
    if (c === '/' && (REGEX_BEFORE.test(last) || lastWord === 'return' || lastWord === 'typeof' || lastWord === 'case')) { i++; let inClass = false; while (i < n && (inClass || sc[i] !== '/') && sc[i] !== '\n') { if (sc[i] === '\\') i++; else if (sc[i] === '[') inClass = true; else if (sc[i] === ']') inClass = false; i++; } i++; last = 'rx'; continue; }
    if (c === '{') { stack.push(i); last = '{'; i++; continue; }
    if (c === '}') { if (stack.length > 1) stack.pop(); last = '}'; i++; continue; }
    if (isWordStart(c)) {
      let j = i; while (j < n && isWord(sc[j])) j++; const w = sc.slice(i, j);
      if (w === 'function' && last !== '.') {
        let k = j; while (k < n && /\s/.test(sc[k])) k++; if (sc[k] === '*') k++; while (k < n && /\s/.test(sc[k])) k++;
        let m = k; while (m < n && isWord(sc[m])) m++;
        if (m > k && sc[m] !== '.' && (() => { let z = m; while (z < n && /\s/.test(sc[z])) z++; return sc[z] === '('; })()) { const name = sc.slice(k, m), scope = stack[stack.length - 1]; (decl[scope + ':' + name] = decl[scope + ':' + name] || { name, lines: [] }).lines.push(line); if (scope === 0) tops.push(name); }
      }
      if ((w === 'var' || w === 'let' || w === 'const') && last !== '.') {
        let k = j; while (k < n && /\s/.test(sc[k])) k++; let m = k; while (m < n && isWord(sc[m])) m++; const nm = sc.slice(k, m), scope = stack[stack.length - 1];
        if (scope === 0 && nm) tops.push(nm);
        if (/^[A-Z][A-Z0-9_]+$/.test(nm)) { (decl[scope + ':' + nm] = decl[scope + ':' + nm] || { name: nm, lines: [] }).lines.push(line); }
      }
      lastWord = w; last = 'word'; i = j; continue;
    }
    if (!/\s/.test(c)) { last = c; lastWord = ''; }
    i++;
  }
  return Object.values(decl).filter(q => q.lines.length > 1);
}
let bad = 0; const globals = {};
files.forEach(f => {
  const text = fs.readFileSync(path.resolve(root, f), 'utf8'), scripts = f.endsWith('.html') ? [...text.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1]) : [text];
  scripts.forEach((sc, si) => {
    const dups = scan(sc), sw = scan.swallowed, tag = f + (scripts.length > 1 ? ' (script ' + (si + 1) + ')' : '');
    if (dups.length) { bad++; console.log(tag + ': ' + dups.map(q => q.name + ' at lines ' + q.lines.join(', ')).join('; ')); }
    if (sw.length) { bad++; console.log(tag + ': a statement swallowed by a // comment on the same line (end-of-line comments only, or /* */): ' + sw.map(q => 'line ' + q.line + ' "' + q.text + '"').join('; ')); }
    scan.tops.forEach(nm => { (globals[nm] = globals[nm] || []).push(f); });
  });
});
Object.keys(globals).forEach(nm => { const fl = [...new Set(globals[nm])]; if (fl.length > 1) { bad++; console.log('the global ' + nm + ' is declared in ' + fl.join(' and ') + ' (the page has one window: the later wins)'); } });
console.log(bad ? bad + ' fault(s)' : 'no name defined twice in one scope, no statement swallowed by a comment, no global declared twice');
process.exit(bad ? 1 : 0);
