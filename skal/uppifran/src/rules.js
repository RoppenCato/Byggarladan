/* RULES: every number the game is felt through, and every word the player reads, in one place. Changing how the game feels is
   changing a number here; nothing else has to be touched. Pairs like [50, 75] are "at level 1, at the hardest level". */
var RULES = {
  view: { short: 360 },                      /* the window's shorter side, in units; everything below is in units */
  hud: { h: 54 },                            /* the bar at the top: score, level, hearts and the pause button */
  tile: 40,                                  /* the side of one square of floor or wall */
  lives: 3,
  level: { hardest: 8 },                     /* the rooms grow and fill up until this level; after it they stay as hard */
  room: {
    cols: [17, 24], rows: [19, 26],          /* squares across and down, the wall round the room included */
    blocks: 0.15,                            /* how much of the floor is blocks (0.15 is 15 %) */
    clear: 1                                 /* squares kept free round the place the hero starts */
  },
  hero: {
    r: 13,                                   /* how big the hero is (its radius); well under half a tile, so it fits between two blocks */
    speed: 150,                              /* units a second, the same in every direction */
    safe: 1.8                                /* seconds of safety (it blinks) after a hit */
  },
  thing: {
    r: 10,                                   /* how big a thing to pick up is (its radius) */
    reach: 6,                                /* how far outside it the hero still picks it up */
    count: [8, 22],                          /* how many in a room */
    apart: 3                                 /* squares between two of them, when there is room */
  },
  door: {
    away: 7,                                 /* squares from the start to the door, at least */
    reach: 6                                 /* how near the open door counts as walking into it */
  },
  patrol: {                                  /* the ones that walk back and forth along a line */
    r: 14, speed: [50, 75], count: [3, 10],
    len: [3, 6]                              /* squares in a line: the shortest and the longest */
  },
  chase: {                                   /* the ones that sleep until the hero comes near, then follow */
    r: 14, speed: [60, 80],
    fromLevel: 3, every: 2, max: 3,          /* the first one comes at this level, one more every second level, never more than max */
    sees: 6,                                 /* it wakes when the hero is this many squares of walking away */
    loses: 10,                               /* and falls asleep again when the hero is this far away */
    rest: 2.6,                               /* seconds it stands still after it has hit the hero */
    apart: 6                                 /* squares between two of them */
  },
  danger: {
    away: 5,                                 /* nothing dangerous within this many squares of the start */
    touch: 0.85                              /* how near is a hit: 1 is the moment the two outlines meet, lower is kinder */
  },
  score: { thing: 1 },
  hint: { things: 3 },                       /* when this few things are left, small arrows at the edge point at them */
  over: { wait: 0.7 },                       /* seconds the result stays before a press starts a new round */
  music: { src: '', vol: 0.5 },              /* a song file, say 'musik/latt.mp3'; empty means no music */
  save: { key: '{{NYCKEL}}.save', version: 1 },
  log: { keep: 1200, spikeMs: 50 },
  color: {
    outside: '#1d2b24', floor: ['#bfe096', '#b5d98b'], tuft: '#9fca78', track: 'rgba(120,24,28,0.2)',
    wall: '#74828f', wallTop: '#8f9dab', wallFace: '#525e6a', edge: '#232c36',
    shirt: '#2f7de1', skin: '#ffd9a8', hair: '#6b4226', shoe: '#2a2f45',
    thing: '#ffd23f', thingEdge: '#9a6a08', thingShine: '#fff4b8',
    bad: '#e5484d', badEdge: '#6e1216', asleep: '#cf7d80',
    door: '#a87242', doorEdge: '#4a2f16', doorOpen: '#fff6c9', glow: '255,214,80',
    text: '#ffffff', soft: '#cfe3c4', heart: '#ff5d73', heartOff: 'rgba(255,255,255,0.2)',
    hud: '#1c2a22', dim: 'rgba(16,28,20,0.72)', panel: 'rgba(22,36,28,0.93)', button: '#ffd23f', buttonText: '#1b2b1f'
  },
  text: {
    title: '{{BYGGE}}', how: 'Plocka allt och gå till dörren. Akta dig för de röda.', start: 'Tryck för att börja',
    level: 'Nivå', left: 'kvar', open: 'Dörren är öppen!', sep: '  ·  ',
    over: 'Slut!', score: 'Poäng', best: 'Bästa', newBest: 'Nytt rekord!', again: 'Spela igen', paused: 'Paus', resume: 'Tryck för att fortsätta'
  }
};
if (typeof module !== 'undefined') module.exports = RULES;
