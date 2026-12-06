/* Page: makes the page from the words in SITE. Pure: it takes the data and gives back HTML as text, so it runs in Node and a
   test can read what it made. Every word is escaped (a < in a title is shown as a <, it does not break the page). A link is
   kept only if it is a web address (http or https).
   Page.html(site) the whole page;  Page.songs(site) every song in page order ({ title, file, note });  Page.esc(text). */
var Page = (function () {
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function safeLink(href) { return /^https?:\/\//i.test(String(href || '')) ? String(href) : ''; }
  function songs(site) { var out = []; (site.parts || []).forEach(function (p) { if (p.type === 'songs') (p.songs || []).forEach(function (s) { out.push(s); }); }); return out; }
  function part(p, site, counter) {
    var h = p.heading ? '<h2>' + esc(p.heading) + '</h2>' : '', body = '';
    if (p.type === 'text') body = (p.text || []).map(function (t) { return '<p>' + esc(t) + '</p>'; }).join('');
    else if (p.type === 'songs') {
      if (!(p.songs || []).length) body = '<p class="empty">' + esc(p.empty || '') + '</p>';
      else body = '<ol class="songs">' + p.songs.map(function (s) {
        var i = counter.n++;
        return '<li class="song" data-song="' + i + '"><button class="play" type="button" data-song="' + i + '" aria-label="' + esc(site.words.play + ': ' + s.title) + '"><span class="icon"></span></button>' +
          '<div class="about"><strong>' + esc(s.title) + '</strong>' + (s.note ? '<span>' + esc(s.note) + '</span>' : '') + '<em class="state"></em></div><time></time>' +
          '<div class="bar"><i></i></div></li>';
      }).join('') + '</ol>';
    } else if (p.type === 'links') {
      var ok = (p.links || []).filter(function (l) { return safeLink(l.href); });
      if (!ok.length) return '';                                                  /* a part with nothing in it is left out, heading and all */
      body = '<ul class="links">' + ok.map(function (l) { return '<li><a href="' + esc(safeLink(l.href)) + '" rel="noopener">' + esc(l.label || l.href) + '</a></li>'; }).join('') + '</ul>';
    } else return '';
    return '<section class="part ' + esc(p.type) + '">' + h + body + '</section>';
  }
  function html(site) {
    var counter = { n: 0 };
    return '<header class="top"><h1>' + esc(site.title) + '</h1>' + (site.lead ? '<p class="lead">' + esc(site.lead) + '</p>' : '') + '</header>' +
      (site.parts || []).map(function (p) { return part(p, site, counter); }).join('') +
      (site.foot ? '<footer>' + esc(site.foot) + '</footer>' : '');
  }
  return { html: html, songs: songs, esc: esc, safeLink: safeLink };
})();
if (typeof module !== 'undefined') module.exports = Page;
