// The vehicles: three stand-ins, each a line of data. The rules read the prices, the simulation reads `physicsOf`,
// the view builds the car from `shape`. Pure data and pure functions. Every name and number here is a placeholder:
// the game's own line-up replaces them (EXPAND.md, "More vehicles"), and the Art Director's cars replace the
// shapes. Real makes are not named in a starter.
//
// shape (metres; the car's nose toward -z): L length, W width, H height, wb wheelbase, wr wheel radius, sill the
// body's bottom, belt the glass line, hood the hood's height at the windscreen, nose the front's top edge, tail the
// rear's top edge; along the car from the rear (0) to the front (1): rg the rear glass's foot, rr and rf the roof's
// rear and front ends, wb0 the windscreen's foot; style: hatch | wagon | sedan | fastback | van | suv | sports;
// p the cross-section's squareness (2 round, 8 boxy).
//
// stats: top (km/h), accel and brake (m/s²), grip and steer (1 is ordinary), mass (1 is an ordinary car).
// offRoad (0..1, optional): how much of its speed it keeps off the road; from 0.5 up it is at home on sand too.

/** The classes: the word on screen and the engine's voice (audio/sound.js: small | sporty | big | electric). */
export const CAR_CLASSES = {
  small: { name: 'Liten bil', engine: 'small' },
  sports: { name: 'Sportbil', engine: 'sporty' },
  pickup: { name: 'Pickup', engine: 'big' },
};

export const CARS = [
  {
    id: 'pip', name: 'Pip', cls: 'small', price: 0, paint: 0xe9503f,
    stats: { top: 115, accel: 7.5, brake: 14, grip: 1.0, steer: 1.05, mass: 0.9 },
    shape: { L: 3.6, W: 1.65, H: 1.5, wb: 2.45, wr: 0.3, sill: 0.24, belt: 0.98, hood: 0.92, nose: 0.66, tail: 0.86, rg: 0.04, rr: 0.16, rf: 0.6, wb0: 0.76, style: 'hatch', p: 3.4 },
  },
  {
    id: 'arrow', name: 'Arrow', cls: 'sports', price: 40000, paint: 0xf2b632,
    stats: { top: 240, accel: 13, brake: 17, grip: 1.25, steer: 1.05, mass: 1.1 },
    shape: { L: 4.35, W: 1.84, H: 1.27, wb: 2.5, wr: 0.34, sill: 0.17, belt: 0.82, hood: 0.74, nose: 0.52, tail: 0.8, rg: 0.12, rr: 0.3, rf: 0.52, wb0: 0.68, style: 'sports', p: 2.8 },
  },
  {
    id: 'mule', name: 'Mule', cls: 'pickup', price: 22000, paint: 0x3f7fbf, offRoad: 0.85,
    stats: { top: 150, accel: 7.5, brake: 12, grip: 0.92, steer: 0.88, mass: 1.5 },
    shape: { L: 5.1, W: 1.95, H: 1.82, wb: 3.1, wr: 0.4, sill: 0.36, belt: 1.18, hood: 1.12, nose: 0.9, tail: 1.1, rg: 0.04, rr: 0.09, rf: 0.6, wb0: 0.72, style: 'suv', p: 5 },
  },
];

export const CAR_BY_ID = Object.fromEntries(CARS.map((c) => [c.id, c]));
/** The engine's voice for a vehicle: its own (`engine`), or its class's. */
export const engineOf = (model) => model.engine || CAR_CLASSES[model.cls].engine;

/** A car's look as it comes: its own paint, plain rims, nothing fitted (view/car/build.js reads every field). */
export function defaultLook(model) {
  return { paint: model.paint, finish: 'gloss', rim: model.cls === 'small' ? 'steel' : 'five', rimColor: 0xc9ccd1, spoiler: 'none', lower: 0, tint: 0, stripes: null, decal: null, roofbox: false, exhaust: 'stock', kit: 'none', neon: null, plate: null };
}

/**
 * The simulation's numbers for a car: top speed (m/s), pull, brake, wheelbase, length and width (the body for the
 * walls), how far the wheels turn, how much the tail slides. `base` is the simulation's own defaults (`CAR` in
 * sim/car.js), passed in so this file needs nothing from the simulation.
 */
export function physicsOf(model, base = {}) {
  const s = model.stats;
  const sh = model.shape;
  const own = {};
  // A car at home off the road keeps most of its speed on the grass.
  if (model.offRoad) Object.assign(own, { offRoadFactor: model.offRoad, offRoadDrag: 1 });
  // On sand: how much of a beach vehicle it is, from how it goes off the road at all. A whole one keeps on the
  // beach what it has on grass; a road car has a third of its grass speed there, thirty km/h at most, and is
  // dragged down hard.
  const offF = own.offRoadFactor ?? base.offRoadFactor ?? 0.35;
  const offD = own.offRoadDrag ?? base.offRoadDrag ?? 2;
  const beach = Math.max(0, Math.min(1, ((model.offRoad ?? 0.5) - 0.5) / 0.45));
  own.sandFactor = Math.min(offF * (0.55 + 0.45 * beach), (8.5 + beach * 60) / (s.top / 3.6));
  own.sandDrag = offD * (1.7 - 0.7 * beach) * (1 - 0.7 * beach);
  return {
    ...base,
    ...own,
    length: sh.L,
    width: sh.W,
    wheelbase: sh.wb,
    maxSpeed: s.top / 3.6,
    accel: s.accel,
    brake: s.brake,
    steerMax: (base.steerMax ?? 0.55) * s.steer,
    steerMin: (base.steerMin ?? 0.16) * s.steer,
    grip: (base.grip ?? 4) * s.grip,
    driftGain: (base.driftGain ?? 0.55) / s.grip,
    mass: s.mass,
  };
}
