/* RULES: every number the game is felt through, and every word the player reads, in one place. Changing how the game feels is
   changing a number here; nothing else has to be touched. */
var RULES = {
  view: { short: 360 },                      /* the window's shorter side, in units; everything below is in units */
  board: { top: 58, pad: 12, gap: 8, minCard: 60, maxCard: 112, tall: 1.25, wide: 1.5, shape: 1.15 },   /* room for the score; the edge; between cards; a card's smallest side and largest width; how much higher than wide, and wider than high, it may be; the height / width it likes */
  pairs: [6, 8, 10, 12],                     /* pairs on level 1, 2, 3, 4; later levels keep the last number */
  flipBack: 0.9,                             /* seconds two cards that are not a pair stay up */
  flipTime: 0.16,                            /* seconds a card takes to turn (the look only) */
  over: { wait: 0.7 },                       /* seconds the result stays before a press goes on */
  music: { src: '', vol: 0.5 },              /* a song file, say 'musik/latt.mp3'; empty means no music */
  save: { key: '{{NYCKEL}}.save', version: 1 },
  log: { keep: 1200, spikeMs: 50 },
  color: {
    table: ['#14514f', '#0b2a2b'], back: '#f2b84b', backEdge: '#8a5a12', backMark: '#fff3d1', face: '#fffaf0', faceEdge: '#cfc4ad', done: 'rgba(255,255,255,0.14)',
    text: '#ffffff', soft: '#bfe0d8', gold: '#ffd23f', panel: 'rgba(8,30,31,0.9)', button: '#ffd23f', buttonText: '#1b1b2b', cursor: '#ffffff', ink: '#22302f'
  },
  text: {
    title: '{{BYGGE}}', how: 'Vänd två kort i taget och hitta paren. Så få drag som möjligt.', start: 'Tryck för att börja',
    level: 'Bana', moves: 'Drag', pairs: 'Par', done: 'Klart!', best: 'Bästa', newBest: 'Nytt rekord!', next: 'Nästa bana', paused: 'Paus', resume: 'Tryck för att fortsätta'
  }
};
if (typeof module !== 'undefined') module.exports = RULES;
