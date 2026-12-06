# Ways to expand: what to add when Robin asks for it

The starter is small on purpose: one car, one town, one job. Robin, 2026-12-06, on what the starter should hold:
"Yes but also with ideas on how to expand easily if user requests it". This page is those ideas. Each one says what he
might say, what is **ready** in the starter (a hook already in the code), what to **add**, and where **MrDriver** has
it working, so it is copied and cut down rather than written again.

MrDriver is at `C:\dev\MrDriver\Game Developer` (branch `main`) **on Robin's computer**; its `docs\state\*.md` say
how each system stands and `docs\lessons.md` what went wrong. In Byggarlådan it is not there: where this page says
"MrDriver has it working", build the thing from the description here, and if the real code would save days, say that
it is a thing to ask Robin for. `docs/lessons-mrdriver.md` has MrDriver's lessons by number ("lesson 15" below is
that file's). **Take the code, not the content**: MrDriver's own cars, songs, towns and words
are MrDriver's. A new game makes its own with the same machinery, unless Robin says to take them.

## How anything is added here

The same six steps every time, and one thing at a time:

1. **Data**: a line or a table in `src/data/` or a number in a config. Balancing is editing numbers.
2. **Simulation**: a pure file in `src/sim/`, seeded (`sim/rand.js`), with a test in Node. No screen, no clock. What
   will ever move or be hit starts here, not in the view (lesson 28).
3. **Rules**: an action in `apply` (`src/rules/game.js`) that takes an intent ("this delivery is done") and gives
   events; a test for it; `STATE_VERSION` and a migration when the save's shape changes.
4. **View**: draws what the simulation says, by the tile (`src/view/town/`), instanced. Then `npm run weigh` and
   `npm test` (the budget) before it is called done.
5. **Screen**: the words and the buttons in `src/ui/`, shown from the rules' events (`src/ui/status.js`).
6. **Show Robin**: a picture at 412 by 915 and a link, with what to tap. He decides how it feels.

Ask first when the thing is his to decide: what the player does for money, what may be hit, what is shown of a real
place. Big work gets three (a look, a hero car, a song): three real stills or three pieces, he picks.

---

## Cars

### More vehicles

**He says:** "more cars", "a van", "a fast one". **Ready:** a car is one line in `CARS` (`src/data/cars.js`): the
shape as about twenty numbers (`src/view/car/shape.js` lofts the body from them, in the styles hatch, wagon, sedan,
fastback, van, suv, sports) and the stats (`physicsOf` turns them into the simulation's numbers). The class gives the
engine's voice. **Add:** the line; a class if it is a new kind. Nothing else: the parked cars, the picker in Settings
and the save take it. **Test:** `test/car.test.js` drives `CAR`; add the new car's top speed and stopping distance.
**MrDriver:** `src/data/cars.js` (about forty). **Watch out:** real makes and models are not named; a shape is a
likeness in numbers, and the name is made up.

### A car that looks like no other

**He says:** "it needs the wing", "pop-up lamps", "it looks like every other car". **Ready:** `CAR_DETAILS`
(`src/view/car/build.js`): a car with `detail: '<key>'` in its line gets its lamps, grilles, wings and pipes from
`CAR_DETAILS[key].build(ctx)` in place of the plain ones. **MrDriver:** `src/view/car/exotic.js`, `extra.js`.
**Watch out:** Robin reads smooth true-to-life models as "old time computer graphics": pick a bold direction with the
Art Director first, three stills, he picks.

### More kinds of vehicle

**He says:** "a motorbike", "a bicycle", "a skateboard", "a beach buggy". **Ready:** `MAKERS`
(`src/view/playerCar.js`): an entry with `kind: 'bike'` is built by `MAKERS.bike(entry, look, { env })` and must
return the same handle a car's model has. `offRoad` in a line makes it at home on grass and sand
(`sandFactor`, `sandDrag` in `src/sim/car.js`). The camera follows nearer with `chase.setNear(k)`.
**Add:** the maker, the rider on it, its numbers. **MrDriver:** `src/view/car/ride.js`. **Watch out:** every kind
gets its own rider, its own beat and its own camera (lesson 31); a small vehicle with a car's camera looks like a toy
far away.

### Each town its own cars

**Ready:** `TOWN_MODELS` (`src/sim/parked.js`): `{ '<town id>': [['pip', 5], ['mule', 1]] }` gives a town its own
mix of parked cars, by weight; `PARKED_MODELS` is the mix everywhere else. The same table serves the traffic.

### A car dealer

**He says:** "you should buy cars", "a garage". **Ready:** the rules already have `buyCar` (refused without the
money) and `selectCar`; the car picker in Settings is a stand-in that buys at price 0 (`src/main.js`, `onCar`).
**Add:** see "Shops and what a place does" below, with a dealer as the first shop; send the line's `price`.
**MrDriver:** `src/ui/shop.js`, `src/view/showroom.js` (the car turning on a floor), and a used-car market with wear
and haggling in `src/data/blocket.js`, `src/ui/blocket.js`.

### Wear, dirt and fuel

**Ready:** `playerCar.setWear(dirt, condition)` already dulls and dirties the paint. **Add:** the numbers in the
save, what a kilometre costs, the car wash and the garage as shops. **MrDriver:** `src/sim/range.js`,
`src/ui/range.js` (how far the tank goes), `src/data/economy.js`.

### The view from inside the car

**Ready:** `chase.setInside({ fwd, up })` (`src/view/chase.js`, `test/inside.test.js`); null goes back behind the
car. **Add:** a button, and the eye's place in each car's line.

---

## The town

### More towns, and choosing between them

**Ready:** every town in `tools/towns.config.mjs` with a file is on the start screen; the save remembers the town
(`travel` in the rules). `MAPS.md` has how to get one. **Add:** nothing for a second town but its line.

### Driving from one town to another

**He says:** "you should be able to drive there". **Ready:** `gates` on a town's line puts the roads out into its
file, in metres. **Add:** a ring at each gate (`src/view/rings.js` draws rings; `placeAt` finds the one the car is
in), and on stopping in it `startTown(to)` with the car put at the other map's `in` point. **MrDriver:**
`src/sim/gates.js`. Parts of one place under one name on the start screen (`of` on a line): `src/ui/menu.js`.
**Watch out:** he comes in at the gate that names where he came from (lesson 25).

### A town by the sea, a marsh

**Ready:** `sea: true` and `swamp: true` on a town's line make the water (`tools/sea.mjs`, `tools/swamp.mjs`); the
world knows it (`hasSea`, `inSea`, `openSea`, `shoresNear`, `waterAt`) and stops a car at the shore; the ground is
not built under the open sea. **Add:** how the water looks (a sea plane, the surf) and what is on it.
**MrDriver:** `src/view/town/ground.js` and `materials.js` (the surf), `src/sim/florida.js` (beaches with people,
palms, dunes), `src/sim/thicket.js` (mangrove tunnels). Lessons 20, 22, 23.

### Boats

**He says:** "driving on the water". **Ready:** the world has `collideBoat` (the shores are a boat's walls) and the
sound has a boat's four engines (`outboard`, `jet`, `fan`, `paddle` in `src/audio/sound.js`). **Add:** a boat as a
vehicle with `kind: 'boat'` and a maker; the car's own step with the water for its road and `collideBoat` for its
walls; where boats are hired. **MrDriver:** `src/main.js` (how a boat is stepped), `src/sim/marinas.js` and
`src/view/marinas.js` (the stations at the water's edge). Lesson 24: a boat is the car with other numbers.

### Another look, night, weather

**Ready:** a look is data (`LOOKS` in `src/view/look.js`): the palette and the light by the hour. A town names its
own (`look` on its line); `?look=<name>` tries `public/looks/<name>.json` without a build; `?hour=21` sets the time.
Night is already there (the lamps, the windows, the car's lights). **Add:** the Art Director's look as a third
entry. Rain and snow are not built anywhere yet. **Watch out:** a light at bumper height does not light the road
(lesson 37); paint a thing or draw it, never both (the box's `docs\common-mistakes.md`).

### Things to knock over, and money that glitters

**He says:** "street details you can knock down", "they should drop money". **Ready:** `src/sim/furniture.js`
already scatters lamp posts, signs, bins, cones, boxes, meters and more over the town, the same on every phone, with
what each weighs (`THINGS`) and what it drops (`moneyIn`); the lamp posts are drawn, and `hideLamp`
(`src/view/town/props.js`) takes a fallen one out. In the starter the car drives through them. **Add:** the hit
(a thing under its `min` speed stops the car, over it flies or tips), the other things drawn, the coins.
**MrDriver:** `src/sim/things.js`, `src/view/things.js` (with the glitter on what holds money), `src/sim/coins.js`,
`src/view/coins.js`. Lesson 19: one function says where a thing may stand (`world.free`).

### Ramps and stunts

**MrDriver:** `src/sim/ramps.js`, `src/view/ramps.js`; the car already leaves the ground and lands
(`playerCar`'s body height, `chase.setBodyY`).

---

## Life

### Traffic

**He says:** "there should be other cars". **Ready:** the road graph (`src/sim/roads.js`: junctions, stretches,
one-ways), the low car model for many (`src/view/car/low.js`), the parked cars' mix. **Add:** `src/sim/traffic.js`
(cars on the graph in the right-hand lane, keeping their distance, giving way, stopping for the player),
`src/view/traffic.js`, and the traffic as walls to the car (`withTraffic(world, traffic)`). **MrDriver:** those two
files, `src/sim/signals.js` (the lights), `test/traffic.test.js`. **Test:** a car bumped stops for two seconds from
the first touch and then drives on; the player is never shoved into a wall. Lesson 15. **Ask Robin:** which side of
the road, how many, and what a crash costs.

### People

**He says:** "the town is empty". **Ready:** the map's crossings and bus stops are in the file (`spots`).
**MrDriver:** `src/sim/people.js`, `src/view/figures.js`: people keep to the pavements, cross at the crossings (the
traffic stops for them), and are never run over. **Ask Robin first** what happens when a car meets a person in a
new game: it is a design decision and a rating decision, not a detail.

### Animals

**MrDriver:** `src/sim/animals.js`, `src/view/animals.js`: birds that fly up, animals that move off or are solid,
dolphins that run ahead of a boat. Lessons 28 to 30: an animal starts in the simulation; what stands by the hundred
thousand is found from its square's number, not kept; what he should see is put inside the camera's cone.

### A tram or a train that runs

**Ready:** the rails are in the file and drawn. **MrDriver:** `src/sim/tram.js`, `src/view/tram.js`.

---

## The game

### Jobs

**He says:** "taxi", "pizza delivery", "a race". **Ready:** `nextDelivery` (`src/sim/jobs.js`) picks a place and
routes to it; the ring, the blue line, the turn sign and the pay are wired in `src/main.js` (`nextJob`,
`updateJob`); the rules pay by the metre (`PAY`). **Add:** a kind on the job (`{ kind: 'taxi', from, to }`) with its
own pay and its own rule (a taxi fare wants a smooth drive, hot food a fast one); a board to choose from.
**MrDriver:** `src/sim/jobs.js`, `src/game/jobs.js`, `src/ui/jobs.js` (the board), `src/sim/rivals.js` and
`src/view/ghost.js` (races against others). Lessons 14, 35 and 36: read the balance on the real board, not from the
formula; trust a rival by its time.

### Shops and what a place does

**He says:** "you should be able to tank", "a car wash", "buy things". **Ready:** every named place of the map is
already a place with a ring spot (`src/sim/places.js`); three tables there are empty on purpose:
`SERVICES` (what each kind sells, in the order its panel lists it), `ALWAYS` (the kinds whose ring is always out),
`MADE_UP` (the kinds a town must have, and the made-up place's name when the map has none: `{ fuel: 'Pump & Go' }`).
`placeAt` finds the ring the car stands in. **Add:** the rows a place offers and what each costs, a panel, an action
in the rules for each. **MrDriver:** `src/game/services.js` (the rows), `src/ui/placePanel.js`,
`src/data/economy.js`. Lesson 13: the places are the map's.

### Houses to buy

**MrDriver:** `src/sim/houses.js`, `src/ui/houses.js`. **Watch out:** a real person's address is never for sale and
never marked. The map's own `rules` (`neverForSale`) is where that is written, before the first build (`MAPS.md`).

### Goals, achievements, meets

**MrDriver:** `src/data/achievements.js`, `src/ui/achievements.js`, `src/sim/meets.js`, `src/data/meets.js`.

### Police, damage you can see, playing together

Not built in any of Robin's games yet. Each is a design question before it is code: ask what it should feel like, and
start with the smallest version that can be driven.

---

## Sound

### Music

**Ready:** `sound.music(on)` (the start screen's) and `sound.song(id)` (while driving) are there and empty, with
their own volume in Settings and their own gain (`src/audio/sound.js`). **Add:** the Sound Director's songs, played
into that gain. Any song is three different pieces of about a minute first; Robin picks; the pick is finished.
**MrDriver:** `src/audio/songs.js` (songs written as notes in code). Its car radio (`src/audio/radio.js`) plays a
real station live from the broadcaster's own open API: that needs the broadcaster's terms read and Robin's yes, for
each game anew.

### Better sounds

Every sound in the starter is made in code and **nobody has heard it**. A sound starts from a reference Robin likes;
the Sound Director replaces the stand-ins one kind at a time (the engine first: it is heard all the time).
`test/sound.test.js` runs every engine on a made-up sound device, so a replacement cannot crash a phone.

---

## Testing and shipping

### A bot that plays the game

**MrDriver:** `tools/bot.mjs`, `src/sim/autopilot.js`: it takes jobs and drives them headless for hours, and finds
the corner where a route ends in a wall before a player does. Worth adding as soon as there is more than one job
(lesson 16), with the town audit (lesson 17).

### Another language

The words are in `index.html` and `src/ui/`; `lang` on a town's line sets its signs and addresses. Keep every word
on screen in one list (`docs/names.md`) from the day the game has a name.

### Putting it on the web

`npm run build:app` makes `dist/` as an installable app; any static host serves it (Cloudflare Pages is free). The
account, the site's name and every publish are Pontus': publish only when he asks, check the live page on its second
load (the first shows the old build from the phone's cache), and send him the link. `docs/platform-3d.md` has the
rest, and the box's `docs\plattform.md` ("To the phone") the order to try things in.

### When the script grows

The starter's script is about 765 kB (220 kB as a phone fetches it), most of it Three.js. `test/budget.test.js`
holds a ceiling. When the game reaches it, split the script so a part loads when first needed (the big map, the
shop); do not just raise the number.
