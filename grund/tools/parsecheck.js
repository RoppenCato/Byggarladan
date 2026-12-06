// Parse check: every script the page loads (src= files and inline scripts) is compiled with new Function, so a syntax fault is
// found before a browser is opened (the Survival game's lesson 12). Also says when a src= file is missing,
// and when a file in src/ is not loaded by the page (a file nobody loads is a rule nobody runs).
//   node tools/parsecheck.js            prints 'all scripts parse' or each fault; exit 1 on any
const fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..'), html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
let bad = 0, n = 0;
function check(label, code) { n++; try { new Function(code); } catch (e) { bad++; console.log('SYNTAX ' + label + ': ' + e.message); } }
for (const m of html.matchAll(/<script\s+src="([^"]+)"[^>]*>/g)) { const f = path.join(root, m[1]); if (!fs.existsSync(f)) { bad++; console.log('MISSING ' + m[1]); continue; } check(m[1], fs.readFileSync(f, 'utf8')); }
for (const m of html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)) check('index.html inline', m[1]);
for (const f of fs.readdirSync(path.join(root, 'src'))) if (f.endsWith('.js') && !html.includes('src/' + f)) { bad++; console.log('NOT LOADED by index.html: src/' + f); }
console.log(bad ? bad + ' bad' : 'all scripts parse (' + n + ')');
process.exit(bad ? 1 : 0);
