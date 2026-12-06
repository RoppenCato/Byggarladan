// The rules: the game as a pure function. `apply(state, action, ctx) → { state, events }`: intents go in ("this
// delivery is done"), the rules decide what it pays, the screen draws from the events. Nothing here touches the
// screen, the clock or chance (test/purity.test.js refuses them): what the rules need to know of the world
// comes in the action. The save carries a version, with a migration a step; a save that cannot be read gives a
// new game, never a crash.
//
// The starter's whole game: he owns a car, has money, and is paid for deliveries by the metre. Everything else is
// added the same way: a new action, a test for it, an event the screen shows (EXPAND.md).

export const STATE_VERSION = 1;
// What a delivery pays: a sum for turning up and a sum a metre of road. Placeholders until they are felt.
export const PAY = { base: 120, perMetre: 0.45 };

/** A new game: the first car, some money, the town to start in (null: the first of the list). */
export function newGame({ town = null } = {}) {
  return { v: STATE_VERSION, money: 500, car: 'pip', cars: ['pip'], town, deliveries: 0, metres: 0 };
}

const refuse = (state, reason) => ({ state, events: [{ t: 'refused', reason }] });

/**
 * One action applied. Actions:
 *   { t: 'delivered', metres }   a delivery done; `metres` the road from where it was taken to its ring
 *   { t: 'drove', metres }       road driven since the last time (the odometer)
 *   { t: 'travel', town }        he is in another town now
 *   { t: 'buyCar', model, price }, { t: 'selectCar', model }
 * Events: paid { amount, what }, delivered { n }, boughtCar { model }, selected { model }, refused { reason }.
 */
export function apply(state, action) {
  const s = { ...state };
  const ev = [];
  switch (action && action.t) {
    case 'delivered': {
      const metres = Number(action.metres);
      if (!Number.isFinite(metres) || metres < 0) return refuse(state, 'Den leveransen finns inte');
      const amount = Math.round((PAY.base + metres * PAY.perMetre) / 10) * 10;
      s.money += amount;
      s.deliveries += 1;
      ev.push({ t: 'paid', amount, what: 'delivery' }, { t: 'delivered', n: s.deliveries });
      return { state: s, events: ev };
    }
    case 'drove': {
      const metres = Number(action.metres);
      if (!Number.isFinite(metres) || metres < 0) return refuse(state, 'Den körningen finns inte');
      s.metres += metres;
      return { state: s, events: ev };
    }
    case 'travel': {
      if (typeof action.town !== 'string' || !/^[a-z0-9-]+$/.test(action.town)) return refuse(state, 'Den staden finns inte');
      s.town = action.town;
      return { state: s, events: ev };
    }
    case 'buyCar': {
      const price = Number(action.price);
      if (typeof action.model !== 'string' || !Number.isFinite(price) || price < 0) return refuse(state, 'Den bilen finns inte');
      if (s.cars.includes(action.model)) return refuse(state, 'Den har du redan');
      if (s.money < price) return refuse(state, 'Pengarna räcker inte');
      s.money -= price;
      s.cars = [...s.cars, action.model];
      s.car = action.model;
      ev.push({ t: 'paid', amount: -price, what: `car:${action.model}` }, { t: 'boughtCar', model: action.model });
      return { state: s, events: ev };
    }
    case 'selectCar': {
      if (!s.cars.includes(action.model)) return refuse(state, 'Den bilen är inte din');
      s.car = action.model;
      ev.push({ t: 'selected', model: action.model });
      return { state: s, events: ev };
    }
    default:
      return refuse(state, 'Det går inte');
  }
}

// The way up from each older save to the next: MIGRATIONS[1] turns a version 1 save into version 2, and so on.
const MIGRATIONS = {};

/** A save read back: a state of this version, or null when it cannot be read (then a new game starts). */
export function readSave(raw) {
  try {
    let s = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (!s || typeof s !== 'object' || !Number.isInteger(s.v) || s.v < 1 || s.v > STATE_VERSION) return null;
    while (s.v < STATE_VERSION) {
      const step = MIGRATIONS[s.v];
      if (!step) return null;
      s = { ...step(s), v: s.v + 1 };
    }
    // Whatever a newer build added is filled in from a new game, so an old save never lacks a field.
    const fresh = newGame();
    const out = { ...fresh, ...s };
    if (!Number.isFinite(out.money) || !Array.isArray(out.cars) || !out.cars.length) return null;
    if (!out.cars.includes(out.car)) out.car = out.cars[0];
    return out;
  } catch {
    return null;
  }
}
