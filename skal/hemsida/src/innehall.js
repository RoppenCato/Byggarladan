/* SITE: every word on the page, and every song, as plain data. Changing the page is changing this file; nothing else has to
   be touched. Parts come in the order they stand here. A part is one of:
     { type: 'text',  heading: '...', text: ['a paragraph', 'another'] }
     { type: 'songs', heading: '...', songs: [{ title: '...', file: 'musik/name.mp3', note: 'a line about it' }] }
     { type: 'links', heading: '...', links: [{ label: '...', href: 'https://...' }] }
   A song's file lies in the build's musik folder (MP3, or WAV). An empty list shows `empty` instead. */
var SITE = {
  title: '{{BYGGE}}',
  lead: 'Här är mina låtar. Tryck på en för att lyssna.',
  parts: [
    { type: 'songs', heading: 'Låtar', empty: 'Inga låtar än. De kommer snart.', songs: [
      { title: 'Exempel', file: 'musik/exempel.wav', note: 'En kort slinga som följer med, så att spelaren går att prova. Byt ut den mot en egen låt.' }
    ] },
    { type: 'text', heading: 'Om', text: ['Skriv några rader här om vem du är och vad sidan är till för.', 'Det går bra med flera stycken.'] },
    { type: 'links', heading: 'Länkar', links: [] }
  ],
  foot: '{{BYGGE}}',
  words: { play: 'Spela', pause: 'Pausa', missing: 'Hittar inte låten.', nowPlaying: 'Spelas nu' }
};
if (typeof module !== 'undefined') module.exports = SITE;
