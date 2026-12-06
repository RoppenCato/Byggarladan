/* RULES: every number the game is felt through, and every word the player reads, in one place. Changing how the game feels is
   changing a number here; nothing else has to be touched. Lengths are in the level's own units (one tile is `tile` of them),
   speeds in units a second, heights of the level in tiles. Pairs like [6, 16] are "on level 1, on the hardest level". */
var RULES = {
  view: { short: 360 },                      /* the window's shorter side, in units */
  tile: 40,                                  /* one square of the level */
  rows: 8,                                   /* how many tiles high a level is */
  lives: 3,
  hero: { w: 22, h: 36 },                    /* the box that touches things; the drawing is a little bigger */
  run: {
    speed: 200,                              /* full speed sideways */
    accel: 2000, brake: 2600,                /* how fast it gets going and stops on the ground (units a second, each second) */
    airAccel: 1500, airBrake: 1200           /* the same in the air: a little less grip */
  },
  jump: {
    speed: 660,                              /* the push upwards; with `gravity` it decides how high (about 3 tiles) */
    gravity: 1800, fall: 2400, maxFall: 820, /* the pull on the way up, on the way down (heavier: it lands crisply), and the fastest fall */
    cut: 180,                                /* letting go of the button on the way up slows the rise to this: a short press is a low jump */
    minTime: 0.07,                           /* the shortest press still jumps this long, so a tap clears one tile */
    coyote: 0.1,                             /* seconds after running off an edge when a jump still works */
    buffer: 0.12                             /* a press this long before landing still jumps */
  },
  tick: 0.01,                                /* a frame is cut into pieces no longer than this, so nothing passes through a tile */
  level: {
    hardAt: 8,                               /* the level where it is as hard as it gets; after that it stays there */
    parts: [6, 16],                          /* how many obstacles a level has */
    rest: [6, 4], restVary: 2,               /* flat tiles after each obstacle: at least this many, and up to restVary more */
    ends: 5,                                 /* flat tiles at the start and at the flag */
    ground: [1, 4], startGround: 2,          /* the lowest and the highest ground, and where a level starts (tiles from the bottom) */
    gap: [2, 3],                             /* how wide a gap is: the first number always, up to the second more and more often */
    spikes: [1, 2],                          /* how long a row of spikes is, the same way */
    stepUp: [1, 2], stepDown: 2,             /* how high a step up is, the same way; and the deepest step down */
    bridge: [4, 2],                          /* how wide the platform over a gap is (now and then one tile more) */
    often: { gap: 3, step: 3, bridge: 2, spikes: 3 },   /* how often each obstacle comes, against the others */
    coins: { row: 0.55, lone: 0.25, jump: 0.8, low: 0.6, high: 2.5 }   /* the share of flats with a row of coins, with one high coin, of jumps with a coin; how high (tiles) the low and the high ones hang */
  },
  coin: { r: 9, reach: 6 },                  /* its size, and how far outside it the hero still takes it */
  spike: { h: 20, inset: 7, tip: 7 },        /* how tall the spikes are drawn; the part that hurts is this much narrower and lower (kind to the player) */
  hurt: { wait: 0.45, blink: 1.2, below: 1.5 },  /* seconds before the hero moves again; seconds it blinks, to show where it is; tiles under the level where a fall counts */
  goal: { wait: 1.0 },                       /* seconds at the flag before the next level */
  score: { coin: 1, level: 10 },
  camera: {
    across: 12, down: 8,                     /* at least this many tiles are seen across, and up and down */
    lead: 0.4,                               /* where the hero is across the screen: 0.5 is the middle, less shows more of what comes */
    ease: 9,                                 /* how quickly the picture catches up with the hero; high is stiff, low is soft */
    under: 0.3                               /* held upright there is height to spare: this share of it goes under the ground, the rest is sky */
  },
  pad: { dead: 0.3 },                        /* how far the stick must be drawn before the hero runs */
  over: { wait: 0.7 },                       /* seconds the result stays before a press starts a new round */
  music: { src: '', vol: 0.5 },              /* a song file, say 'musik/latt.mp3'; empty means no music */
  save: { key: '{{NYCKEL}}.save', version: 1 },
  log: { keep: 1200, spikeMs: 50 },
  color: {
    sky: ['#63bfe6', '#dff4e3'], sun: '#fff1a6', cloud: '#ffffff', hillFar: '#a9dcc6', hillNear: '#82cb9c',
    earth: '#bb7a43', earthDark: '#9c6233', deep: '#5c3b25', pit: '#3d2617', pitOpen: 'rgba(61,38,23,0)', grass: '#62c244', grassLight: '#96e065', line: '#33241a',
    hero: '#ff7a33', heroLegs: '#27506e', heroSkin: '#ffdcb5', heroCap: '#27506e',
    coin: '#ffd23f', coinLight: '#fff3a8', coinEdge: '#a8740a',
    spike: '#f1f4f7', spikeEdge: '#39424e', spikeBase: '#c8323a',
    flag: '#e83e8c', flagEdge: '#8a1c4e', pole: '#f4f4f4', dust: '#efe3cc',
    text: '#ffffff', soft: '#d6e8f4', ink: 'rgba(18,40,60,0.6)', heart: '#ff4d6d', heartOff: 'rgba(18,40,60,0.28)',
    panel: 'rgba(20,42,64,0.88)', dim: 'rgba(16,34,54,0.55)', button: '#ffd23f', buttonText: '#1b1b2b'
  },
  text: {
    title: '{{BYGGE}}', how: 'Spring och hoppa till flaggan. Akta dig för taggarna.', start: 'Tryck för att börja',
    level: 'Bana', jump: 'Hoppa', over: 'Slut!', score: 'Poäng', best: 'Bästa', newBest: 'Nytt rekord!', again: 'Spela igen',
    paused: 'Paus', resume: 'Tryck för att fortsätta'
  }
};
if (typeof module !== 'undefined') module.exports = RULES;
