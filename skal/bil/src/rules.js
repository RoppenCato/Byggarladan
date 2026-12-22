/* RULES: every number the game is felt through, and every word the player reads, in one place. Changing how the car feels is
   changing a number here; nothing else has to be touched. Lengths are in units (the window's shorter side is 360 of them and
   the car is 48 long), speeds in units a second (300 is shown as 180 km/h). A pair like [240, 80] is "from, to", said beside it. */
var RULES = {
  view: { short: 360 },                      /* the window's shorter side, in units */
  race: {
    laps: 3,
    gates: 8,                                /* checkpoints round the track, the finish line is the first; they must be passed in order */
    count: 3, countStep: 0.8,                /* the countdown: how many numbers, seconds for each */
    wrongSpeed: 25, wrongAfter: 1            /* driving against the road faster than this, for this many seconds, shows "wrong way" */
  },
  car: {
    long: 48, wide: 23,
    road: {
      top: 300,                              /* the fastest it goes */
      gas: [240, 80],                        /* how hard it pulls: from standing still, near the top speed (units a second, each second) */
      grip: 9,                               /* how fast a sideways slide is taken away (higher is more like rails, lower more like ice) */
      side: 300                              /* the hardest it can turn at speed: a bend's radius is at least speed x speed / side */
    },
    grass: { top: 105, gas: [150, 100], grip: 3.5, side: 200,
             slow: 330 },                    /* a car that comes onto the grass faster than its top there loses this much speed a second */
    brake: 340,
    coast: [40, 130],                        /* what the car loses with no pedal: when slow, at the top speed */
    reverse: { top: 90, gas: 150 },
    turn: {
      tight: 70,                             /* the smallest circle it can turn (a radius), at low speed */
      wheel: 5,                              /* how fast the steering follows the hand (5: from straight to full in a fifth of a second) */
      lock: 0.5                              /* how far the front wheels are drawn turned (radians) */
    }
  },
  road: {
    width: 118, edge: 8,                     /* the asphalt, and the white line on each side (it counts as road) */
    kerbBend: 330, kerb: 15                  /* bends tighter than this radius get a red and white kerb, in pieces this long */
  },
  track: {
    seed: 5,                                 /* which track: another number is another track. ?seed=N in the address beats it */
    points: [12, 16],                        /* how many corner points the loop is drawn through: fewest, most */
    size: [400, 1000],                       /* how far from the middle a corner point may be: nearest, furthest */
    wobble: 0.7,                             /* how unevenly the points are spread round the loop (0 is evenly) */
    stretch: [0.8, 1.3],                     /* the whole loop made narrower or wider than a circle */
    straights: 0.3,                          /* how many of the corner points are flattened into a straight (0.3 is three in ten) */
    step: 10,                                /* the road is kept as points this far apart */
    bendSpeed: 205,                          /* the tightest bend can still be driven at this speed: tighter ones are eased until they can */
    brakeBend: 200,                          /* and every track has a bend tighter than this radius, so no track can be driven with the gas held down */
    ease: 0.3, easeMost: 80,                 /* how much a too tight corner is eased each time, and how many times at most */
    apart: 2,                                /* two parts of the road never come nearer each other than this many road widths */
    length: [3000, 7500],                    /* one lap is at least, at most this long */
    straight: [140, 260],                    /* the start has this much straight road behind and ahead of the line */
    tries: 12,                               /* a loop that still breaks a rule is drawn again from new points; the last few tries are rounder, the very last a plain oval */
    grid: 60,                                /* the car waits this far behind the line */
    gateReach: 90,                           /* a checkpoint reaches this far out on the grass on each side */
    lost: 700                                /* further than this from the road, the car is put back at the last checkpoint */
  },
  decor: {
    field: 170,                              /* the squares in the grass, so the ground is seen to move */
    trees: { every: 90, out: [26, 230], r: [15, 30], far: 70 },   /* a tree about every 90 units of road, this far outside its edge, this big; and 70 more further away */
    tyres: { bend: 300, every: 30, out: 20, r: 8 },               /* tyre stacks on the outside of bends tighter than this radius, this far apart */
    clear: 8                                 /* nothing stands nearer the road's edge than this */
  },
  camera: {
    start: 1.35,                             /* how near the picture is on the start screen */
    zoom: [1.1, 0.84],                       /* and in the race: standing still, at top speed */
    ahead: 0.45,                             /* it looks this many seconds of driving ahead of the car */
    most: 0.5,                               /* but never moves the car further from its place than this share of half the window's shorter side (more and it drives under the pause button) */
    follow: 4, ease: 1.5,                    /* how fast it catches up, how fast it zooms */
    lift: 0.46                               /* the car sits this far down the window (0.5 is the middle): the buttons are at the bottom */
  },
  hud: { kmh: 0.6 },                         /* the speed shown: units a second times this */
  pad: { reach: 48 },                        /* how far a finger is dragged sideways for full steering */
  fx: { skid: 24, brakeMark: 150, dust: 30, marks: 320, puffEvery: 0.035, shake: 150 },   /* sideways speed that leaves marks and squeals; braking above this speed leaves marks; dust above this speed on the grass; marks kept; a shake when leaving the road faster than this */
  engine: {                                  /* the engine's sound (the base's hums 'motor' and 'elmotor', grund/sound.js) */
    kind: 'motor',                           /* 'motor': a petrol engine with gears. 'elmotor': an electric car: a whine with no gears, silent when it stands still */
    vol: 1,                                  /* how loud; 0 is no engine sound at all */
    gears: 3,                                /* the note climbs through each gear and drops at the change */
    motor: [0.34, 1.5], elmotor: [1.8, 11],  /* the note of each kind: idling, flat out (1 is 100 Hz) */
    creep: 30                                /* an electric car's whine comes in from nothing over the first this many units a second */
  },
  over: { wait: 0.7 },                       /* seconds the result stays before a press starts a new round */
  music: { src: '', vol: 0.5 },              /* a song file, say 'musik/latt.mp3'; empty means no music */
  save: { key: '{{NYCKEL}}.save', version: 1 },
  log: { keep: 1200, spikeMs: 50 },
  color: {
    grass: ['#62b24f', '#5aa949'], tuft: '#4a9440', flower: '#f6f3c4', smoke: '#eef0f2', road: '#4d515c', mid: 'rgba(255,255,255,0.38)', edge: '#f3efe4', kerb: '#d8433b',
    car: '#f2572c', carTop: '#ff7a4d', carEdge: '#5e1a08', stripe: '#fff4e0', glass: '#1d2836', glassEdge: '#0e141c', tyre: '#17181c',
    lamp: '#fff6c2', tail: '#9d1d18', tailOn: '#ff4a3a', glow: 'rgba(255,45,30,0.34)', tree: ['#2f8a3c', '#3b9a45', '#28793a'], treeEdge: '#1b5227', treeLight: 'rgba(190,240,150,0.28)',
    tyreStack: ['#2a2c33', '#f1ede2', '#d8433b'], cone: '#ff9a2e', gate: '#ffe45c', dust: '#d9c79a', mark: 'rgba(20,20,24,0.34)', dirt: 'rgba(70,60,30,0.28)',
    text: '#ffffff', soft: '#d5e6cf', gold: '#ffd84a', warn: '#ff6b4a', go: '#63e06b', panel: 'rgba(18,28,22,0.88)', button: '#ffd84a', buttonText: '#1c2118', button2: '#e8efe4'
  },
  text: {
    title: '{{BYGGE}}', how: 'Kör tre varv så fort du kan. Håll dig på vägen.', start: 'Tryck för att börja',
    gas: 'Gas', brake: 'Broms', lap: 'Varv', kmh: 'km/h', go: 'KÖR!', track: 'Bana', wrong: 'Fel håll!', missed: 'Du missade en kontroll', back: 'Tillbaka på banan',
    over: 'I mål!', time: 'Tid', bestLap: 'Bästa varv', best: 'Rekord', newBest: 'Nytt rekord!', again: 'Kör igen', next: 'Ny bana',
    paused: 'Paus', resume: 'Tryck för att fortsätta'
  }
};
if (typeof module !== 'undefined') module.exports = RULES;
