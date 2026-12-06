// The site, checked in Node: the page made from the words, the song player's rules, and that every song listed is in the folder.
// It prints labelled values; a line that starts with !! is a fault (tests/run.js then fails the run).
const fs = require('fs'), path = require('path');
const SITE = require('../src/innehall.js'), Page = require('../src/sida.js'), Player = require('../src/spelare.js');
function say(label, value, ok, why) { console.log((ok ? '   ' : '!! ') + label + ': ' + value + (ok ? '' : '   <- ' + why)); }
const count = (text, bit) => text.split(bit).length - 1;

console.log('-- the words on the page');
{ const html = Page.html(SITE), songs = Page.songs(SITE);
  say('the title', SITE.title, !!SITE.title && html.includes('<h1>' + Page.esc(SITE.title) + '</h1>'), 'a page has a title');
  say('songs listed and songs on the page', songs.length + ' and ' + count(html, '<li class="song"'), songs.length === count(html, '<li class="song"'), 'every song gets a row');
  const bad = songs.filter(s => !s.title || !s.file);
  say('every song has a title and a file', bad.length ? bad.length + ' without' : 'yes', bad.length === 0, 'a song needs both');
  const gone = songs.filter(s => s.file && !fs.existsSync(path.join(__dirname, '..', s.file)));
  say('every song file is in the folder', gone.length ? 'missing: ' + gone.map(s => s.file).join(', ') : 'yes', gone.length === 0, 'a song that is listed but not there cannot be played');
  const odd = songs.filter(s => s.file && !/\.(mp3|wav)$/i.test(s.file));
  say('song files are MP3 or WAV', odd.length ? odd.map(s => s.file).join(', ') : 'yes', odd.length === 0, 'other kinds do not play everywhere');
  const big = songs.filter(s => s.file && fs.existsSync(path.join(__dirname, '..', s.file)) && fs.statSync(path.join(__dirname, '..', s.file)).size > 12 * 1024 * 1024);
  say('no song over 12 MB', big.length ? big.map(s => s.file).join(', ') : 'yes', big.length === 0, 'a big file is slow to start on a phone'); }

console.log('-- words that could break a page');
{ const site = { title: 'Tom & <b>Jerry</b>', lead: '"citat" och \'apostrof\'', foot: '', words: SITE.words, parts: [
    { type: 'text', heading: '<script>alert(1)</script>', text: ['a < b > c'] },
    { type: 'songs', heading: 'Låtar', songs: [{ title: '<img src=x onerror=1>', file: 'musik/a.mp3', note: 'en "not"' }] },
    { type: 'links', heading: 'Länkar', links: [{ label: 'bra', href: 'https://example.com/a?b=1&c=2' }, { label: 'farlig', href: 'javascript:alert(1)' }, { label: 'tom', href: '' }] }] };
  const html = Page.html(site);
  say('no tag from the words gets through', count(html, '<script') + ' script, ' + count(html, '<img') + ' img, ' + count(html, '<b>') + ' b', !html.includes('<script') && !html.includes('<img') && !html.includes('<b>'), 'words are shown as words');
  say('the words are still there', html.includes('Tom &amp; &lt;b&gt;Jerry&lt;/b&gt;'), html.includes('Tom &amp; &lt;b&gt;Jerry&lt;/b&gt;'), 'escaped, not removed');
  say('only web addresses become links', count(html, '<a ') + ' link', count(html, '<a ') === 1 && !html.includes('javascript:'), 'a link that is not http or https is left out');
  const none = Page.html({ title: 'T', words: SITE.words, parts: [{ type: 'songs', heading: 'Låtar', empty: 'Inga än.', songs: [] }, { type: 'links', heading: 'Länkar', links: [] }] });
  say('no songs', none.includes('Inga än.') && !none.includes('<ol'), none.includes('Inga än.') && !none.includes('<ol'), 'an empty list shows its words');
  say('a part with no links', count(none, 'Länkar'), count(none, 'Länkar') === 0, 'an empty part is left out, heading and all');
  const two = Page.html({ title: 'T', words: SITE.words, parts: [{ type: 'songs', songs: [{ title: 'a', file: 'x.mp3' }] }, { type: 'text', text: ['mellan'] }, { type: 'songs', songs: [{ title: 'b', file: 'y.mp3' }, { title: 'c', file: 'z.mp3' }] }] });
  say('songs in two parts are numbered in a row', ['data-song="0"', 'data-song="1"', 'data-song="2"'].map(b => count(two, 'li class="song" ' + b)).join(''), ['0', '1', '2'].every(n => count(two, 'li class="song" data-song="' + n + '"') === 1), 'one number for each song'); }

console.log('-- the player');
{ const p = Player.make(3);
  say('at first', 'song ' + p.index + ', playing ' + p.playing, p.index === -1 && !p.playing, 'nothing plays before a press');
  Player.press(p, 1); say('the second song pressed', 'song ' + p.index + ', playing ' + p.playing, p.index === 1 && p.playing, 'it starts');
  Player.press(p, 1); say('pressed again', 'song ' + p.index + ', playing ' + p.playing, p.index === 1 && !p.playing, 'it pauses');
  Player.press(p, 1); Player.press(p, 0); say('another pressed while one plays', 'song ' + p.index + ', playing ' + p.playing, p.index === 0 && p.playing, 'one song at a time');
  Player.ended(p); say('a song ends', 'song ' + p.index + ', playing ' + p.playing, p.index === 1 && p.playing, 'the next one starts');
  Player.ended(p); Player.ended(p); say('the last song ends', 'song ' + p.index + ', playing ' + p.playing, p.index === 2 && !p.playing, 'it stops, it does not start over');
  Player.press(p, 7); Player.press(p, -1); say('a press outside the list', 'song ' + p.index, p.index === 2, 'nothing happens');
  Player.press(p, 0); Player.failed(p); say('a file that cannot be played', 'playing ' + p.playing + ', marked ' + !!p.failed[0], !p.playing && p.failed[0] === true, 'it stops and says so');
  say('the clock', [0, 5, 65, 600, NaN, -1].map(Player.clock).join(' '), [0, 5, 65, 600, NaN, -1].map(Player.clock).join(' ') === '0:00 0:05 1:05 10:00 0:00 0:00', 'minutes and two-digit seconds'); }
