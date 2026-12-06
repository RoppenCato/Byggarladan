// The test page on this computer: shows the whole folder in the browser, with a first page that lists the builds.
//   node verktyg/server.js              http://localhost:8791   (only this computer can open it)
//   node verktyg/server.js 8791 --lan   the phone on the same Wi-Fi can open it too; the address is printed
// Nothing is kept by the browser between two looks (no-store), so a change shows at the next reload. Node only, nothing to install.
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os');
const root = path.resolve(__dirname, '..'), args = process.argv.slice(2);
const port = +(args.find(a => /^\d+$/.test(a)) || 8791), lan = args.includes('--lan');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.md': 'text/plain; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.ico': 'image/x-icon', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.m4a': 'audio/mp4', '.woff2': 'font/woff2' };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function builds() {
  const dir = path.join(root, 'byggen'); if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter(d => fs.existsSync(path.join(dir, d, 'index.html'))).map(d => {
    const html = fs.readFileSync(path.join(dir, d, 'index.html'), 'utf8'), m = /<title>([^<]*)<\/title>/i.exec(html);
    const own = fs.existsSync(path.join(dir, d, 'package.json'));                /* it brings its own tools: only its built copy (dist/) is plain files */
    return { dir: d, title: m ? m[1] : d, changed: fs.statSync(path.join(dir, d)).mtimeMs, own: own, built: own && fs.existsSync(path.join(dir, d, 'dist', 'index.html')) };
  }).sort((a, b) => b.changed - a.changed);
}
function front() {
  const list = builds().map(b => b.own && !b.built
    ? '<div class="b"><strong>' + esc(b.title) + '</strong><em>Har en egen provsida. Be Claude starta den.</em></div>'
    : '<a class="b" href="/byggen/' + encodeURIComponent(b.dir) + (b.own ? '/dist/' : '/') + '"><strong>' + esc(b.title) + '</strong><span>Öppna</span></a>').join('\n');
  return '<!doctype html><html lang="sv"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Mina byggen</title><style>' +
    'body{margin:0;background:#f6f1e7;color:#22201c;font-family:system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;padding:28px 20px}h1{font-size:32px;margin:0 0 4px}p{color:#6b655a;margin:0 0 20px}' +
    '.b{display:flex;align-items:center;justify-content:space-between;background:#fffdf8;border:1px solid #ddd4c2;border-radius:14px;padding:16px;margin:0 0 10px;color:inherit;text-decoration:none;font-size:18px;max-width:560px}' +
    '.b span{font-size:14px;font-weight:700;color:#1f5f5b;border:1px solid #ddd4c2;border-radius:999px;padding:5px 14px}.b em{font-style:normal;font-size:14px;color:#6b655a}</style></head><body><h1>Mina byggen</h1>' +
    '<p>' + (list ? 'Det senast ändrade står överst.' : 'Här finns inget än. Be Claude om ett första utkast.') + '</p>' + list + '</body></html>';
}
const server = http.createServer((req, res) => {
  let rel; try { rel = decodeURIComponent(req.url.split('?')[0]); } catch (e) { res.writeHead(400); return res.end('bad address'); }
  const head = { 'Cache-Control': 'no-store' };
  if (rel === '/') { res.writeHead(200, Object.assign({ 'Content-Type': TYPES['.html'] }, head)); return res.end(front()); }
  let file = path.join(root, rel);
  if (file !== root && !file.startsWith(root + path.sep)) { res.writeHead(403); return res.end('outside the folder'); }
  if (rel.split('/').some(part => part.startsWith('.') && part.length > 1)) { res.writeHead(404); return res.end('not shown'); }   /* .git, .claude and the like are never shown */
  fs.stat(file, (err, st) => {
    if (!err && st.isDirectory()) { if (!rel.endsWith('/')) { res.writeHead(302, { Location: rel + '/' }); return res.end(); } file = path.join(file, 'index.html'); }
    fs.readFile(file, (e, data) => {
      if (e) { res.writeHead(404, Object.assign({ 'Content-Type': 'text/plain; charset=utf-8' }, head)); return res.end('Hittar inte ' + rel); }
      res.writeHead(200, Object.assign({ 'Content-Type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream' }, head)); res.end(data);
    });
  });
});
server.on('error', e => { console.log(e.code === 'EADDRINUSE' ? 'the port ' + port + ' is taken: the test page is probably running already' : e.message); process.exit(1); });
server.listen(port, lan ? '0.0.0.0' : '127.0.0.1', () => {
  console.log('the test page: http://localhost:' + port);
  if (lan) for (const list of Object.values(os.networkInterfaces())) for (const a of list || []) if (a.family === 'IPv4' && !a.internal) console.log('on the phone, same Wi-Fi: http://' + a.address + ':' + port);
});
