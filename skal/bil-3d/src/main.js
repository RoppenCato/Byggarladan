// The game, wired together: the page's one script. It loads the list of towns, shows the start screen, loads a
// town, puts the car in it, and runs the loop: read the controls, step the simulation sixty times a second, draw.
// Everything it wires lives in a part of its own:
//
//   sim/     pure: the car, the town as the car feels it, the roads as a graph, the places, the job   (tested in Node)
//   rules/   pure: what the player has and what an action does to it, with the save's version       (tested in Node)
//   data/    the vehicles and the kinds of places, as plain data
//   view/    Three.js: the scene, the town's picture a square at a time, the car, the camera, the rings
//   ui/      the page: the controls, the HUD, the menus, the map
//   audio/   the sound, made in code
//
// The starter's game is small on purpose: drive, and deliver to the ring the blue line leads to. EXPAND.md says
// how each next thing is added. A test or the browser pane drives it through `window.dev` (and `?drive=1` stops
// the clock so `dev.step(n, input)` is the only thing that moves it).
import { createScene } from './view/scene.js';
import { createTownChunks } from './view/town/chunks.js';
import { setTownNight } from './view/town/index.js';
import { LOOKS, getLook } from './view/look.js';
import { QUALITY, createAutoQuality, lower } from './view/quality.js';
import { createChase } from './view/chase.js';
import { createPlayerCar } from './view/playerCar.js';
import { createRings } from './view/rings.js';
import { createGps } from './view/gps.js';
import { createFx } from './view/fx.js';
import { createControls, KEY_GEARS } from './ui/controls.js';
import { createHud } from './ui/hud.js';
import { createMenu } from './ui/menu.js';
import { createPauseMenu, createSettings } from './ui/menus.js';
import { createHowTo } from './ui/howto.js';
import { createLogPanel } from './ui/logPanel.js';
import { createStatus } from './ui/status.js';
import { createNav } from './ui/nav.js';
import { bakeTownMap, createMinimap, createMapScreen } from './ui/map.js';
import { createSound } from './audio/sound.js';
import { loadSettings, saveSettings } from './game/settings.js';
import { createSession } from './game/session.js';
import { loadIndex, loadTown } from './towns.js';
import { startMap } from './sim/mapfile.js';
import { buildWorld } from './sim/world.js';
import { buildRoadGraph, liftSpot, route, routeProgress, routeTurns, snapToRoad } from './sim/roads.js';
import { bodyOf, newCar, stepCar, CAR, carBetween } from './sim/car.js';
import { placesOf } from './sim/places.js';
import { nextDelivery } from './sim/jobs.js';
import { CAR_BY_ID, defaultLook, physicsOf, engineOf } from './data/cars.js';

const q = new URLSearchParams(location.search);
// The link's switches: ?mute=1 no sound (every page a test opens), ?drive=1 the clock stands still for a test,
// ?lite=1 the lowest picture, ?q=high|medium|low a picture level, ?fps=1 the frame counter, ?town=<id> straight
// into a town, ?map=<link> a map file from anywhere, ?hour=14 the time of day, ?look=<name> a look.json, ?fresh=1
// a new game.
const flags = { mute: q.has('mute'), drive: q.has('drive'), lite: q.has('lite'), fps: q.has('fps'), town: q.get('town'), map: q.get('map'), q: q.get('q'), hour: q.get('hour'), look: q.get('look') };
// The simulation's step. The picture is drawn as often as the screen asks, between the last two steps.
const DT = 1 / 60;

const errors = [];
window.addEventListener('error', (e) => errors.push(`${new Date().toISOString().slice(11, 19)} ${e.message}`));
window.addEventListener('unhandledrejection', (e) => errors.push(`${new Date().toISOString().slice(11, 19)} ${e.reason}`));

const settings = loadSettings();
// The picture's level: a switch of the link wins, then the setting, then what auto mode found last time, then high.
const forced = flags.lite ? 'low' : QUALITY[flags.q] ? flags.q : settings.quality !== 'auto' ? settings.quality : null;
let level = forced || settings.detected || 'high';
const auto = createAutoQuality();
const sound = createSound({ volume: settings.volume, muted: flags.mute });
window.addEventListener('pointerdown', () => sound.unlock(), { capture: true });
window.addEventListener('keydown', () => sound.unlock(), { capture: true });
document.addEventListener('click', (e) => e.target.closest && e.target.closest('button') && sound.ui('tap'), true);

const gameEl = document.getElementById('game');
const hudEl = document.getElementById('hud');
let look = getLook('plain');
const view = createScene(document.getElementById('view'), { quality: QUALITY[level], look });
const controls = createControls(gameEl);
const hud = createHud(hudEl, { onMenu: openPause });
const menu = createMenu(document.getElementById('menu'), { onPick: pickTown, onLog: () => logPanel.show(), onContinue: continueGame, onSettings: () => settingsUi.show() });
const logPanel = createLogPanel(document.body, { report });
const chase = createChase(view.camera);
const carMesh = createPlayerCar(view.envMap);
view.scene.add(carMesh.group);
const session = createSession({ fresh: q.has('fresh') });
const status = createStatus(hudEl);
const gps = createGps(view.scene);
const navUi = createNav(hudEl);
const rings = createRings(view.scene);
const fx = createFx(view.scene);
const minimap = createMinimap(hudEl, { onTap: openMap });
const mapScreen = createMapScreen(document.body, {
  onPick: (t) => {
    resume();
    // A place he picks on the map: the line goes there, and the delivery waits (its ring stays out).
    if (navigateTo(t)) state.detour = true;
  },
  onClose: resume,
  nearestRoad: (x, z, r) => {
    const s = state.graph && snapToRoad(state.graph, x, z, r);
    return s ? { x: s.x, z: s.z, name: state.graph.edges[s.e].road.n || null } : null;
  },
});

// Everything about the town being driven. `car` is the simulation's car; `prevCar` its step before (the picture
// is drawn between the two); `job` the delivery under way.
const state = { index: null, town: null, world: null, graph: null, places: [], car: null, prevCar: null, drawCar: null, chunks: null, group: null, kit: null, baked: null, job: null, detour: false, running: false, acc: 0, last: 0, time: 0, tick: 0, frameNo: 0, shown: 0, buildMs: 0, metres: 0, hour: flags.hour !== null && !Number.isNaN(Number(flags.hour)) ? Number(flags.hour) : 14, lastCrash: -9, touchedAt: -99, slowFor: 0, stuckFor: 0, offFor: 0, holdFor: 0, blockHints: 0 };
const nav = { target: null, route: null, turns: [], along: 0, left: 0, hint: 0, arrivedAt: null };
const frameLog = { times: new Float32Array(240), at: 0, n: 0 };

// The ground under the car, or the deck of the bridge it drove onto (never a bridge it passes under).
const heightAt = (x, z) => (state.world ? state.world.heightAt(x, z, state.car ? state.car.deck : null) : 0);
// A road's own height at a point: a bridge's deck, else the ground.
const roadHeight = (x, z, road) => (road && road.b && road.deck ? state.world.heightAt(x, z, road) : state.world.groundAt(x, z));
// The open roof over a point (a canopy) and the top of a building at a point: the camera keeps out of both.
const ceilingAt = (x, z) => (state.world ? state.world.ceilingAt(x, z) : null);
const solidAt = (x, z) => (state.world ? state.world.solidAt(x, z) : null);

// ---- The car being driven: its line of data/cars.js, and the simulation's numbers for it ------------------------
const driving = { entry: null, P: null };
function setDriving(id) {
  const entry = CAR_BY_ID[id] || CAR_BY_ID.pip;
  driving.entry = entry;
  driving.P = physicsOf(entry, CAR);
  carMesh.setCar(entry, defaultLook(entry));
  carMesh.setWear(0, 1);
  // Each car its own voice within its kind: a heavy one lower, a fast one higher, a quick one brighter.
  const st = entry.stats;
  sound.setEngine(engineOf(entry), { pitch: Math.max(0.6, Math.min(1.45, 1.3 - st.mass * 0.35 + (st.top - 150) / 600)), bright: Math.max(0.7, Math.min(2.2, 0.6 + st.accel / 20)) });
}
setDriving(session.state.car);
session.onEvents((events, s) => {
  status.events(events);
  status.show(s);
  if (events.some((e) => e.t === 'selected' || e.t === 'boughtCar' || e.t === 'loaded')) setDriving(s.car);
});
status.show(session.state);

// ---- The small buttons on the picture ---------------------------------------------------------------------------
function button(id, text, label, onPress) {
  const b = document.createElement('button');
  b.id = id;
  b.type = 'button';
  b.dataset.ui = '';
  b.textContent = text;
  if (label) b.setAttribute('aria-label', label);
  b.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    onPress();
  });
  hudEl.appendChild(b);
  return b;
}
// Stuck (wedged against a wall, or lost in a park): a button lifts the car back onto the nearest road. A young
// player needs it. It shows after a hit while the car stands, when the controls ask for speed and nothing moves,
// and after a long while slow off the roads; it is always in the pause menu.
const rescueBtn = button('rescue', '🛟 Tillbaka till vägen', null, () => rescue());
rescueBtn.hidden = true;
button('hornBtn', '📯', 'Tuta', () => {
  sound.unlock();
  sound.horn();
});

// ---- The menus ---------------------------------------------------------------------------------------------------
const pauseMenu = createPauseMenu({
  resume,
  rescue: () => {
    rescue();
    resume();
  },
  map: openMap,
  settings: () => settingsUi.show(),
  start: openMenu,
});
const settingsUi = createSettings({
  get: () => settings,
  set: applySetting,
  car: () => session.state.car,
  // (The stand-ins are all his to try: a game with a dealer sells them instead. EXPAND.md, "A car dealer".)
  onCar: (id) => session.act(session.state.cars.includes(id) ? { t: 'selectCar', model: id } : { t: 'buyCar', model: id, price: 0 }),
  onReset: () => {
    session.reset();
    if (state.town) nextJob();
  },
  onLog: () => logPanel.show(),
  onClose: () => {
    if (state.car && document.getElementById('menu').hidden) resume();
  },
  onTilt: () => controls.requestTilt(),
});
const howto = createHowTo({
  controls: () => settings.controls,
  onClose: () => {
    if (!settings.howtoSeen) {
      settings.howtoSeen = true;
      saveSettings(settings);
    }
    if (state.car && document.getElementById('menu').hidden) resume();
  },
});
document.getElementById('howtoBtn').addEventListener('click', () => howto.show());
controls.setTilt(settings.steering === 'tilt');
controls.setStickSide(settings.stickSide);
controls.setMode(settings.controls);
controls.onStickRow(() => sound.ui('tick'));
controls.onNotch((n) => hud.showNotch(n));
// A gear changed on the keyboard: shown under the speed, and heard.
let shownGear = 0;
controls.onGear((g) => {
  hud.showGear(g);
  if (g !== shownGear) sound.shift(g > shownGear);
  shownGear = g;
});
hud.showFps(flags.fps);

function applySetting(patch) {
  Object.assign(settings, patch);
  saveSettings(settings);
  if ('steering' in patch) controls.setTilt(settings.steering === 'tilt');
  if ('controls' in patch) controls.setMode(settings.controls);
  if ('navMode' in patch) setNavMode(settings.navMode);
  if ('stickSide' in patch) controls.setStickSide(settings.stickSide);
  if ('volume' in patch) sound.setVolumes(settings.volume);
  if ('quality' in patch) {
    const want = settings.quality === 'auto' ? settings.detected || 'high' : settings.quality;
    if (QUALITY[want] && want !== level) setLevel(want);
  }
}
function setLevel(l) {
  level = l;
  view.setQuality(QUALITY[level]);
  if (state.town) buildMeshes();
}
/** Auto mode found the frames too slow: one level down, remembered on this device. */
function stepDown() {
  const next = lower(level);
  if (next === level) return;
  settings.detected = next;
  saveSettings(settings);
  setLevel(next);
  errors.push(`bilden sänkt till ${QUALITY[next].name}`);
}

// ---- A town ------------------------------------------------------------------------------------------------------
/** Builds (or rebuilds, after a change of level) the town's picture: a 600 m square at a time, near the car. */
function buildMeshes() {
  if (state.chunks) {
    view.scene.remove(state.group);
    state.chunks.dispose();
  }
  const t0 = performance.now();
  state.chunks = createTownChunks(state.town, {
    quality: QUALITY[level],
    heightAt: state.world.groundAt,
    // (A town may name a look of its own in its line of tools/towns.config.mjs.)
    look: state.town.look && LOOKS[state.town.look] ? getLook(state.town.look) : look,
    openSea: state.world.hasSea ? state.world.openSea : null,
    // The world's own trees, parked cars and lamp posts: the picture shows what the car bumps into.
    trees: state.world.trees,
    parked: state.world.parked,
    furniture: state.world.props,
  });
  state.group = state.chunks.group;
  state.kit = state.chunks.kit;
  view.scene.add(state.group);
  if (state.car) state.shown = state.chunks.ensure(state.car.x, state.car.z, view.drawDistance());
  state.buildMs = Math.round(performance.now() - t0);
}

async function boot() {
  if (flags.look && /^[a-z0-9-]+$/.test(flags.look)) {
    try {
      const res = await fetch(new URL(`looks/${flags.look}.json`, document.baseURI));
      if (res.ok) look = getLook('plain', await res.json());
    } catch (err) {
      errors.push(`look ${flags.look}: ${err.message}`);
    }
  }
  try {
    state.index = await loadIndex();
    menu.setTowns(state.index.towns);
  } catch (err) {
    menu.say(`Kunde inte läsa in städerna: ${err.message}`);
    errors.push(String(err));
    return;
  }
  if (flags.map) startTown('map', flags.map);
  else if (flags.town) startTown(flags.town);
}

/** The town a new start goes to: the save's, if it is still in the list, else the list's own start. */
function homeTown() {
  const saved = session.state.town;
  return state.index.towns.some((t) => t.id === saved) ? saved : startMap(state.index);
}
function continueGame() {
  if (state.town) resume();
  else if (state.index) startTown(homeTown());
}
function pickTown(id) {
  startTown(id);
}

async function startTown(id, url = null) {
  state.running = false;
  const entry = state.index && state.index.towns.find((t) => t.id === id);
  menu.say(`Läser in ${entry ? entry.name : id}…`);
  let town;
  try {
    town = await loadTown(id, url);
  } catch (err) {
    menu.say(`Kunde inte läsa in ${id}: ${err.message}`);
    errors.push(String(err));
    return;
  }
  state.town = town;
  if (!url && session.state.town !== id) session.act({ t: 'travel', town: id });
  state.graph = buildRoadGraph(town.roads);
  state.world = buildWorld(town);
  state.places = placesOf(town, state.graph, (x, z) => !state.world.collide(x, z, 2).hit);
  state.car = newCar(town.spawn);
  state.prevCar = null;
  buildMeshes();
  rings.setPlaces(state.places);
  state.baked = bakeTownMap(town);
  const mapPlaces = town.places || town.landmarks || [];
  minimap.setTown(state.baked, mapPlaces);
  mapScreen.setTown(state.baked, mapPlaces);
  fx.clear();
  clearNav();
  state.job = null;
  nextJob();
  status.show(session.state);
  chase.reset(state.car, view.portrait(), heightAt, ceilingAt, solidAt);
  view.followLight(state.car.x, state.car.z);
  carMesh.update(state.car, 0, heightAt);
  hud.setTown(town.name);
  menu.say('');
  menu.hide();
  hud.show();
  controls.clear();
  controls.setVisible(true);
  hud.showNotch(0);
  // The driving hint at the first three starts, then no more (a tidy screen).
  if ((settings.startHints || 0) < 3) {
    settings.startHints = (settings.startHints || 0) + 1;
    saveSettings(settings);
    hud.hint(settings.controls === 'stick' ? 'Håll tummen på plattan längst ner: högre upp går fortare, åt sidan svänger. Släpp så stannar bilen. På en dator: W A S D, Shift för nästa växel.' : 'Tryck på GAS för att köra fortare och BROMS för att sakta ner. Sväng med resten av skärmen. På en dator: W A S D, Shift för nästa växel.', 8000);
  }
  state.running = true;
  state.acc = 0;
  auto.reset();
  updateDay(0);
  view.render();
  // A first start: how to play, before anything else (the game waits until it is closed).
  if (!settings.howtoSeen) {
    state.running = false;
    howto.show();
  }
}

function openMenu() {
  state.running = false;
  controls.clear();
  menu.say('');
  menu.setContinue(state.town ? 'Kör vidare' : 'Kör');
  hud.hide();
  controls.setVisible(false);
  menu.show();
}
function openPause() {
  if (!state.car) return;
  state.running = false;
  controls.clear();
  pauseMenu.show();
}
function openMap() {
  if (!state.car) return;
  state.running = false;
  controls.clear();
  mapScreen.show(state.car, nav.route, nav.target);
}
function resume() {
  if (!state.car) return;
  menu.hide();
  hud.show();
  controls.setVisible(true);
  state.running = true;
  state.last = 0;
}

/** Lifts a stuck car onto the nearest road of the town's main network, where there is room for it. */
function rescue() {
  const car = state.car;
  if (!car) return false;
  const { r, off } = bodyOf(driving.P);
  const free = (x, z, h) => !state.world.collide(x + Math.sin(h) * off, z - Math.cos(h) * off, r + 0.15).hit && !state.world.collide(x - Math.sin(h) * off, z + Math.cos(h) * off, r + 0.15).hit;
  const s = liftSpot(state.graph, car.x, car.z, car.heading, free);
  if (!s) return false;
  const road = state.graph.edges[s.e].road;
  state.car = { ...car, x: s.x, z: s.z, heading: s.heading, speed: 0, steer: 0, deck: road.b ? road : null, drift: 0, crash: 0, blocked: 0 };
  state.prevCar = null;
  state.stuckFor = 0;
  state.offFor = 0;
  state.slowFor = 0;
  state.touchedAt = -99;
  controls.setNotch(0);
  chase.reset(state.car, view.portrait(), heightAt, ceilingAt, solidAt);
  rescueBtn.hidden = true;
  return true;
}

// ---- The job: a delivery to a ring -------------------------------------------------------------------------------
/** The next delivery from where the car is: its ring, and the line to it. A town with no place to go has none. */
function nextJob() {
  const car = state.car;
  const d = nextDelivery(state.places, state.graph, { x: car.x, z: car.z, heading: car.heading }, session.state.deliveries, state.town.id);
  state.detour = false;
  state.holdFor = 0;
  if (!d) {
    state.job = null;
    clearNav();
    return;
  }
  // (A ring of the job's own kind at the place's spot on the road: view/rings.js draws whatever is place-like.)
  const spot = { id: `drop:${session.state.deliveries}`, kind: 'drop', name: d.to.name || 'leveransen', sx: d.to.sx, sz: d.to.sz, road: d.to.road };
  state.job = { spot, metres: d.metres };
  navigateTo({ x: spot.sx, z: spot.sz, name: spot.name });
}
/** Each picture: stopped in the delivery's ring for a third of a second, it is done and paid, and the next is set. */
function updateJob(dt) {
  const job = state.job;
  rings.update(dt, state.car.x, state.car.z, roadHeight, job ? [job.spot] : null, null);
  if (!job) return;
  const inRing = Math.hypot(job.spot.sx - state.car.x, job.spot.sz - state.car.z) < 4.2 && Math.abs(state.car.speed) < 1.4;
  state.holdFor = inRing ? state.holdFor + dt : 0;
  if (state.holdFor < 0.35) return;
  session.act({ t: 'delivered', metres: job.metres });
  sound.ui('jobDone');
  status.toast(`Levererat till ${job.spot.name}!`, 'level', 2600);
  nextJob();
}

// ---- The navigation: the line on the road, the turn on screen ---------------------------------------------------
/** Sets the line to a target { x, z, name }. False when no road leads there. */
function navigateTo(target) {
  const car = state.car;
  const r = route(state.graph, { x: car.x, z: car.z, heading: car.heading }, target);
  if (!r) {
    status.toast('Ingen väg leder dit.', 'warn');
    return false;
  }
  Object.assign(nav, { target, route: r, turns: routeTurns(r), along: 0, left: r.length, hint: 0, arrivedAt: null });
  gps.set(r, roadHeight);
  return true;
}
function clearNav() {
  Object.assign(nav, { target: null, route: null, turns: [], arrivedAt: null });
  gps.clear();
  navUi.hide();
  navBtn.hidden = true;
}
// The navigation's switch, a small button at the minimap's corner while a line is on: full (the line on the road
// and the turn sign), simple (the sign near a turn), off.
const NAV_MODES = { full: ['🧭', 'Vägvisning: hel'], simple: ['↱', 'Vägvisning: bara skylten före en sväng'], off: ['✕', 'Vägvisning: av'] };
const navBtn = document.getElementById('navBtn');
function setNavMode(m, say = false) {
  const mode = NAV_MODES[m] ? m : 'full';
  settings.navMode = mode;
  gps.setLine(mode === 'full');
  navUi.setMode(mode);
  navBtn.textContent = NAV_MODES[mode][0];
  navBtn.classList.toggle('off', mode === 'off');
  if (say) status.toast(NAV_MODES[mode][1], 'info', 2200);
}
navBtn.addEventListener('pointerdown', (e) => e.stopPropagation());
navBtn.addEventListener('click', () => {
  const order = ['full', 'simple', 'off'];
  setNavMode(order[(order.indexOf(settings.navMode) + 1) % 3], true);
  saveSettings(settings);
});
setNavMode(settings.navMode);

/** Each picture: the car's progress along the line, the next turn on screen, a new line when the car left this one. */
function updateNav(dt) {
  if (!nav.route) return;
  const car = state.car;
  const p = routeProgress(nav.route, car.x, car.z, nav.hint);
  nav.hint = p.i;
  nav.along = p.along;
  nav.left = p.left;
  gps.update(p.along, dt);
  let next = nav.turns.find((t) => t.at > p.along - 4) || null;
  // The line runs the other way from where the car faces: turn round first.
  const pts = nav.route.points;
  const i = Math.min(p.i, pts.length / 2 - 2);
  const sx = pts[i * 2 + 2] - pts[i * 2];
  const sz = pts[i * 2 + 3] - pts[i * 2 + 1];
  const sl = Math.hypot(sx, sz) || 1;
  if ((sx * Math.sin(car.heading) - sz * Math.cos(car.heading)) / sl < -0.4 && car.speed > -1) next = { dir: 'uturn', at: p.along };
  navUi.show(next, p.along, p.left, nav.target.name, true);
  navBtn.hidden = false;
  if (p.left < 14 && p.off < 12) {
    // At a place he picked on the map: a word, and the line goes back to the delivery.
    if (state.detour && nav.arrivedAt === null) {
      nav.arrivedAt = state.time;
      status.toast(`Framme${nav.target.name ? ': ' + nav.target.name : ''}!`, 'level', 2600);
    }
    if (state.detour && state.time - nav.arrivedAt > 2.5) {
      state.detour = false;
      if (state.job) navigateTo({ x: state.job.spot.sx, z: state.job.spot.sz, name: state.job.spot.name });
      else clearNav();
    }
    return;
  }
  // Off the line for a while (a wrong turn): a new one from where the car is.
  nav.offFor = p.off > 25 ? (nav.offFor || 0) + dt : 0;
  if (nav.offFor > 1.5) {
    nav.offFor = 0;
    navigateTo(nav.target);
  }
}

// ---- One step of the simulation ----------------------------------------------------------------------------------
function step(input) {
  const before = state.car;
  state.car = stepCar(before, input, DT, state.world, driving.P);
  const c = state.car;
  // Hit nose first (or tail first, backing up): the speed asked for that way comes off, so the car does not ram
  // on, and the control that gets it out flashes.
  if (c.blocked) {
    const say = controls.blocked(c.blocked);
    if (say && ++state.blockHints <= 2) hud.hint(say, 4000);
  }
  // Stuck: the controls ask for speed and the car does not move; or a long while slow off the roads.
  const asks = (Math.abs(input.cruise || 0) > 0.5 || input.gas) && !input.stop;
  state.stuckFor = asks && Math.abs(c.speed) < 0.3 ? state.stuckFor + DT : 0;
  state.offFor = !c.onRoad && Math.abs(c.speed) < 3 ? state.offFor + DT : 0;
  state.metres += Math.hypot(c.x - before.x, c.z - before.z);
  // A hit: the crash meter jumps (a scrape along a wall keeps it level and costs nothing more).
  if (c.crash > before.crash + 0.12 && state.time - state.lastCrash > 0.6) {
    state.lastCrash = state.time;
    sound.crash(c.crash);
    // Sparks off the front (or the back, reversing), and the camera shakes with the bump.
    const dir = c.speed >= 0 && before.speed >= 0 ? 1 : -1;
    const fx0 = Math.sin(c.heading) * dir;
    const fz0 = -Math.cos(c.heading) * dir;
    const half = driving.entry.shape.L / 2;
    fx.sparks(c.x + fx0 * half, heightAt(c.x, c.z) + 0.5, c.z + fz0 * half, -fx0, -fz0, c.crash);
    chase.shake(Math.min(0.3, 0.05 + c.crash * 0.3));
  }
  if (c.blocked || c.crash > 0.02) state.touchedAt = state.time;
}

// ---- One picture -------------------------------------------------------------------------------------------------
/** The hour moves (a day in forty-eight minutes): the sun, the sky, the lit windows, the car's lamps. */
function updateDay(dt) {
  if (flags.hour === null) state.hour = (state.hour + dt / 120) % 24;
  state.time += dt;
  const light = view.setDay(state.hour, dt);
  setTownNight(state.kit, light.night, state.time);
  carMesh.setNight(light.night);
  sound.setDay(light.night < 0.5);
}
/** The tyres' marks and smoke in a slide, the dust off the road. */
function updateFx(dt) {
  const car = state.drawCar || state.car;
  const sh = driving.entry.shape;
  const fx0 = Math.sin(car.heading);
  const fz0 = -Math.cos(car.heading);
  const rx = Math.cos(car.heading);
  const rz = Math.sin(car.heading);
  const wheels = [-1, 1].map((s) => {
    const x = car.x - fx0 * (sh.wb / 2) + rx * (sh.W / 2 - 0.2) * s;
    const z = car.z - fz0 * (sh.wb / 2) + rz * (sh.W / 2 - 0.2) * s;
    return [x, heightAt(x, z), z];
  });
  const slide = carMesh.flying || Math.abs(car.speed) < 5 ? 0 : Math.max(0, Math.min(1, (Math.abs(car.drift || 0) - 0.08) * 4));
  // The longer and the faster the slide, the more smoke.
  state.driftFor = slide > 0.15 ? (state.driftFor || 0) + dt : Math.max(0, (state.driftFor || 0) - dt * 3);
  fx.update(dt, wheels, slide, slide * (0.55 + Math.min(1.6, state.driftFor * 0.55) * Math.min(1.2, Math.abs(car.speed) / 18)), !car.onRoad);
}

function update(dt) {
  updateDay(dt);
  state.frameNo++;
  state.tick += dt;
  if (state.tick >= 1) {
    // Once a second: the odometer to the rules.
    state.tick = 0;
    if (state.metres > 1) session.act({ t: 'drove', metres: Math.round(state.metres) });
    state.metres = 0;
  }
  const c = state.car;
  // (Driven by the keys, the engine is heard in the gear he chose: its top is the gear's speed, or the car's own.)
  const gearTop = controls.keyDriving() ? Math.min(KEY_GEARS[controls.gear()] / 3.6, driving.P.maxSpeed) : null;
  const asked = gearTop ? (controls.pressed().gas ? gearTop : 0) : state.cruise || 0;
  sound.drive({ speed: c.speed, top: driving.P.maxSpeed, pull: Math.max(0, Math.min(1, (asked - c.speed) / 4)), drift: c.drift || 0, offRoad: !c.onRoad, running: true, gearTop, gas: gearTop ? controls.pressed().gas : false });
  state.slowFor = Math.abs(c.speed) < 2 ? state.slowFor + dt : 0;
  const afterHit = state.time - state.touchedAt < 8 && state.slowFor > 0.5;
  rescueBtn.hidden = !(afterHit || state.stuckFor > 2.5 || state.offFor > 10);
  updateNav(dt);
  updateJob(dt);
  if (state.frameNo % 2 === 0) minimap.draw(state.car, nav.route, nav.along, nav.target);
  // The car and the camera where the car is between its last two steps: smooth on a screen that shows more
  // pictures than the game takes steps (a phone at 90 or 120, a computer at 144).
  const seen = state.drawCar || state.car;
  carMesh.update(seen, dt, heightAt);
  updateFx(dt);
  chase.setBodyY(carMesh.group.position.y);
  chase.update(seen, dt, view.portrait(), heightAt, ceilingAt, solidAt);
  view.followLight(seen.x, seen.z);
  state.shown = state.chunks.update(view.camera.position.x, view.camera.position.z, view.drawDistance());
  hud.update(state.car, state.world, frames(), controls.notch());
}

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, state.last ? (now - state.last) / 1000 : 0);
  state.last = now;
  if (!state.running) {
    // Paused (a menu, a sheet): the car hushes.
    sound.drive({ speed: 0, top: 1, pull: 0, drift: 0, offRoad: false, running: false });
    return;
  }
  frameLog.times[frameLog.at] = dt * 1000;
  frameLog.at = (frameLog.at + 1) % frameLog.times.length;
  frameLog.n = Math.min(frameLog.n + 1, frameLog.times.length);
  if (!forced && auto.frame(dt * 1000) === 'down') stepDown();
  const input = controls.read();
  // The steering's quickness (a setting): more turns the wheel further for the same finger or lean.
  input.steer = Math.max(-1, Math.min(1, input.steer * (settings.sensitivity || 1)));
  state.cruise = input.cruise;
  state.acc += dt;
  let steps = 0;
  while (state.acc >= DT && steps < 4) {
    state.prevCar = state.car;
    step(input);
    state.acc -= DT;
    steps++;
  }
  if (steps === 4) state.acc = 0;
  state.drawCar = carBetween(state.prevCar, state.car, state.acc / DT);
  update(dt);
  view.render();
  state.drawCar = null;
}

// ---- The log: what a phone, which has no console, can tell us ---------------------------------------------------
/** The average and the worst of the last 240 pictures. */
function frames() {
  if (!frameLog.n) return null;
  let sum = 0;
  let worst = 0;
  for (let i = 0; i < frameLog.n; i++) {
    sum += frameLog.times[i];
    if (frameLog.times[i] > worst) worst = frameLog.times[i];
  }
  const avg = sum / frameLog.n;
  return { fps: Math.round(1000 / avg), avgMs: Math.round(avg * 10) / 10, worstMs: Math.round(worst * 10) / 10 };
}
/** The graphics card the browser draws with, as the browser names it (a software one means no card is used). */
function gpuName() {
  try {
    const gl = view.renderer.getContext();
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    return String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)).slice(0, 90);
  } catch {
    return 'okänt';
  }
}
/** The text of the log panel: what the player can copy and send. */
function report() {
  const f = frames();
  const info = view.renderer.info.render;
  const s = state.group ? state.group.userData.stats : null;
  return [
    `${document.title} ${new Date().toISOString().slice(0, 16).replace('T', ' ')}`,
    `Skärm: ${innerWidth} × ${innerHeight}, pixeltäthet ${devicePixelRatio}`,
    `Bild: ${QUALITY[level].name}${forced ? ' (vald)' : ' (auto)'}`,
    f ? `Bildrutor: ${f.fps} i sekunden (snitt ${f.avgMs} ms, sämst ${f.worstMs} ms)` : 'Bildrutor: ingen körning än',
    `Ritat: ${info.calls} anrop, ${info.triangles} trianglar`,
    // tools/dev/headless.mjs reads this line by its first word.
    `Grafikkort: ${gpuName()}`,
    s ? `Stad: ${state.town.name}, ${s.tiles} rutor (${state.shown} visas), ${s.meshes} delar, ${s.triangles} trianglar, byggd på ${state.buildMs} ms` : 'Stad: ingen inläst',
    `Fel: ${errors.length ? '' : 'inga'}`,
    ...errors.slice(-20).map((e) => `  ${e}`),
  ].join('\n');
}

// The top of the screen is one stack beside the minimap (index.html, #topStack): the turn sign, then the metres
// left, the news and the hint, each pushing the next down. A tap puts a piece of news or the hint away.
{
  const stack = document.getElementById('topStack');
  const hintAt = document.getElementById('hint');
  const el = (sel) => document.querySelector(sel);
  if (el('#nav')) document.getElementById('topRow').appendChild(el('#nav'));
  for (const sel of ['#navLeft', '#wallet .toasts']) if (el(sel)) stack.insertBefore(el(sel), hintAt);
  for (const sel of ['#hint', '#topStack .toasts']) if (el(sel)) el(sel).dataset.ui = '';
  stack.addEventListener('pointerdown', (e) => {
    const toast = e.target.closest('.toast');
    if (!toast && !e.target.closest('#hint')) return;
    e.preventDefault();
    e.stopPropagation();
    if (toast) toast.remove();
    else hintAt.classList.remove('on');
  }, true);
}

// ---- The page's handle for a test, the browser pane and a curious player ----------------------------------------
window.dev = {
  flags,
  errors,
  CAR,
  car: () => (state.car ? { ...state.car } : null),
  town: () => state.town,
  world: () => state.world,
  places: () => state.places,
  job: () => state.job,
  nav: () => nav,
  session,
  driving: () => driving,
  stats: () => (state.group ? { ...state.group.userData.stats, shown: state.shown, buildMs: state.buildMs, level } : null),
  frames,
  report,
  /** The picture's level: read it, or set it ('high' | 'medium' | 'low'). */
  quality: (l) => {
    if (l && QUALITY[l]) setLevel(l);
    return level;
  },
  /** Loads a town by its id (a promise). */
  load: (id) => startTown(id),
  /** What the last picture cost: draw calls and triangles. */
  drawn: () => {
    view.render();
    const i = view.renderer.info.render;
    return { calls: i.calls, triangles: i.triangles };
  },
  notch: (n) => (n === undefined ? controls.notch() : controls.setNotch(n)),
  rescue,
  /** n steps of 1/60 s with the given input (or the controls' own when none), then one picture drawn. */
  step(n = 1, input) {
    if (!state.car) throw new Error('no town loaded');
    const inp = input === undefined ? controls.read() : input;
    state.cruise = inp.cruise;
    for (let i = 0; i < n; i++) step(inp);
    state.prevCar = null;
    update(n * DT);
    view.render();
    return { ...state.car };
  },
  /** Puts the car down at rest at (x, z) facing `heading`, for a test or a picture. */
  place(x, z, heading = 0) {
    if (!state.car) throw new Error('no town loaded');
    state.car = { ...state.car, x, z, heading, speed: 0, steer: 0, deck: null };
    state.prevCar = null;
    controls.setNotch(0);
    chase.reset(state.car, view.portrait(), heightAt, ceilingAt, solidAt);
    update(0);
    view.render();
    return { ...state.car };
  },
};

boot();
// (`?drive=1`: nothing moves but by `dev.step`, so a hidden page can be driven by a test.)
if (!flags.drive) requestAnimationFrame(frame);
