/* RULES: every number the game is felt through, and every word the player reads, in one place. Changing how the game feels is
   changing a number here; nothing else has to be touched. Pairs like [110, 300] are "at the start, at the hardest". */
var RULES = {
  view: { short: 360 },                      /* the window's shorter side, in units; everything below is in units */
  field: { maxW: 420, ground: 18, top: 54 }, /* the play field is never wider than maxW; the ground's height; the room for the score */
  lives: 3,
  item: {
    r: 26,                                   /* how big a thing is (its radius) */
    reach: 14,                               /* how far outside it a finger still counts */
    fall: [110, 290],                        /* how fast it falls (units a second) */
    vary: 0.08,                              /* how much one thing's speed differs from the next (0.08 is 8 % either way) */
    every: [1.1, 0.45],                      /* seconds between two things */
    rampTime: 75,                            /* seconds of play until the hardest */
    badShare: [0.12, 0.3],                   /* how many are ones to leave alone */
    badAfter: 6,                             /* no bad ones the first seconds */
    apart: 2.3                               /* a new thing keeps this many radii away from the others, sideways */
  },
  score: { good: 1, streakEvery: 10, streakBonus: 5 },
  over: { wait: 0.7 },                       /* seconds the result stays before a press starts a new round */
  music: { src: '', vol: 0.5 },              /* a song file, say 'musik/latt.mp3'; empty means no music */
  save: { key: '{{NYCKEL}}.save', version: 1 },
  log: { keep: 1200, spikeMs: 50 },
  color: {
    sky: ['#2b2d6e', '#161736'], side: '#0f1026', ground: '#3d2f6b', groundEdge: '#6a55b0',
    good: '#ffd23f', goodEdge: '#a8740a', bad: '#e5484d', badEdge: '#6e1216',
    text: '#ffffff', soft: '#b9bbe8', heart: '#ff5d73', heartOff: 'rgba(255,255,255,0.18)', panel: 'rgba(15,16,38,0.86)', button: '#ffd23f', buttonText: '#1b1b2b'
  },
  text: {
    title: '{{BYGGE}}', how: 'Tryck på stjärnorna innan de når marken. Rör inte de röda.', start: 'Tryck för att börja',
    over: 'Slut!', score: 'Poäng', best: 'Bästa', newBest: 'Nytt rekord!', again: 'Spela igen', paused: 'Paus', resume: 'Tryck för att fortsätta'
  }
};
if (typeof module !== 'undefined') module.exports = RULES;
