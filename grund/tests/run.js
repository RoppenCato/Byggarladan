// Runs every tests/*.js in a row (npm test runs the parse and duplicate checks first). A test prints labelled values; a line that
// starts with !! is a fault. Here, unlike the Survival game, a !! line fails the run (exit 1), so a checker can read it.
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const dir = __dirname, files = fs.readdirSync(dir).filter(f => f.endsWith('.js') && f !== 'run.js').sort();
let faults = 0;
for (const f of files) {
  const r = spawnSync(process.execPath, [path.join(dir, f)], { encoding: 'utf8' });
  const out = (r.stdout || '') + (r.stderr || '');
  console.log('== ' + f + (r.status ? ' (exit ' + r.status + ')' : ''));
  console.log(out.trim());
  const bad = out.split('\n').filter(l => /^\s*!!/.test(l)).length; if (bad || r.status) faults += bad || 1;
}
console.log(faults ? '\n' + faults + ' fault line(s) marked !!' : '\nno faults in ' + files.length + ' test file(s)');
process.exit(faults ? 1 : 0);
