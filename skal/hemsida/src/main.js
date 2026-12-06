/* Main: the only file that touches the page. It puts the page made by Page into the document and joins the song buttons to
   one audio player, by the rules in Player. ?mute=1: the songs "play" without sound, so the AI can test the buttons.
   App is there for the AI's checks: App.player() (the player's state), App.songs(), App.press(i). */
var App = (function () {
  var root = document.getElementById('sida'), list = Page.songs(SITE), p = Player.make(list.length), audio = new Audio(), muted = false;
  try { muted = /[?&]mute=1/.test(window.location.search); } catch (e) {}
  var store = null; try { store = window.localStorage; store.getItem('x'); } catch (e) { store = null; }
  Log.install(window, store, { keep: 400 });
  root.innerHTML = Page.html(SITE);
  audio.preload = 'none'; audio.muted = muted;

  function rows() { return root.querySelectorAll('li.song'); }
  function show() {                                       /* the page follows the player's state */
    var r = rows();
    for (var i = 0; i < r.length; i++) {
      var on = i === p.index, playing = on && p.playing, b = r[i].querySelector('button.play');
      r[i].classList.toggle('on', on); r[i].classList.toggle('playing', playing); r[i].classList.toggle('failed', !!p.failed[i]);
      b.setAttribute('aria-label', (playing ? SITE.words.pause : SITE.words.play) + ': ' + list[i].title);
      r[i].querySelector('.state').textContent = p.failed[i] ? SITE.words.missing : (playing ? SITE.words.nowPlaying : '');
      if (!on) { r[i].querySelector('.bar i').style.width = '0%'; }
    }
  }
  function sync(changed) {                                /* the audio follows the player's state */
    if (p.index < 0) return;
    if (changed) { audio.src = list[p.index].file; audio.currentTime = 0; }
    if (p.playing) { var go = audio.play(); if (go && go.catch) go.catch(function () { Player.failed(p); show(); }); } else audio.pause();
    show();
  }
  function press(i) { var before = p.index; Player.press(p, i); delete p.failed[i]; sync(p.index !== before); }
  root.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('button.play') : null; if (b) { press(+b.getAttribute('data-song')); return; }
    var bar = e.target.closest ? e.target.closest('.bar') : null;               /* a press on the line under a song jumps there */
    if (bar && bar.parentNode.classList.contains('on') && audio.duration > 0) { var box = bar.getBoundingClientRect(); audio.currentTime = Math.max(0, Math.min(1, (e.clientX - box.left) / box.width)) * audio.duration; }
  });
  audio.addEventListener('timeupdate', function () {
    var r = rows()[p.index]; if (!r) return;
    r.querySelector('.bar i').style.width = (audio.duration > 0 ? audio.currentTime / audio.duration * 100 : 0) + '%';
    r.querySelector('time').textContent = Player.clock(audio.currentTime) + (audio.duration > 0 ? ' / ' + Player.clock(audio.duration) : '');
  });
  audio.addEventListener('ended', function () { var before = p.index; Player.ended(p); sync(p.index !== before); });
  audio.addEventListener('error', function () { if (p.index >= 0 && audio.src) { Player.failed(p); show(); } });
  show();
  return { player: function () { return p; }, songs: function () { return list; }, press: press, audio: function () { return audio; } };
})();
