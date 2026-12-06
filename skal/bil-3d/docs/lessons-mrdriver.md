# What MrDriver taught: a 3D driving game in real towns (Arthur, GD, 2026-11-05; kept current to 2026-12-06)

MrDriver is Robin's driving game in real towns built from OpenStreetMap, for his brother who loves cars, at
`C:\dev\MrDriver\Game Developer`: Knivsta, Norrköping and Örnsköldsvik in Sweden, and Miami with Key West, the Seven
Mile Bridge and the Everglades. It began on 2026-11-04. The stack: Vite, Three.js, plain JavaScript, Vitest; the
simulation pure and tested in Node, the view separate; played in the phone's browser as an installable app and on a
computer with the keys (`platforms\phone-3d.md`). In two days it went from free driving to most of a game: jobs,
money, a car dealer and a customizing garage, houses, traffic, sound, a bot that plays it. In a month more: a whole
city, the sea and boats, roads between maps, animals that live, beaches, a keyboard with gears.

**A new driving game starts from the starter `starters\driving-3d`**, cut from this game: it drives, it has a
made-up town and the tool that fetches real ones (`MAPS.md` in the starter says how to get a map), and
its `EXPAND.md` says how each thing below is added when Robin asks for it, and where MrDriver's own is.

Numbered, one paragraph each, with the why. "(Robin, date)" marks his decisions; "mine" the Game Developer's. The
game's own record is its `docs\lessons.md`, `docs\playtests.md` and `docs\state\`.

## The town from the map

1. **A town is a file made once** (Robin, 2026-11-04): Overpass for the roads, buildings, water, parks, barriers,
   shops and addresses; a second source for the ground's heights (Terrain Tiles, AWS Open Data: OpenStreetMap has
   none); one JSON file per town of about 2 km², under 1.5 MB; the raw answers cached so the processing can change
   without the network. Adding a town is one line and one command.

2. **The map data needs cleaning before it is a game.** Buildings traced from aerial photos reach a metre or two into
   the street: push every corner inside a drivable road back to its kerb (MrDriver moved 488 corners in Norrköping). A
   one-way street mapped against its traffic is turned round. A petrol station's canopy is `building=roof`: an open
   slab on posts, never a wall. A traffic light at a junction node stands in the street unless it looks for a spot
   off every road. Every one of these was found by driving, not by reading the data.

3. **"Where you shouldn't drive" is in the data**: barriers (fences, hedges, walls), rails (open at the crossings),
   water (open under bridges), trees and parked cars stop the car (Robin asked for invisible walls, 2026-11-04).

4. **Lay everything on the ground's own triangles**: the ground mesh is two flat triangles a cell; a road read on a
   smooth surface between the grid points sinks 20 cm into a slope and the grass pokes through. One height function
   for the ground, the roads, the car and the props.

5. **Roads are three strips side by side** (pavement, road, pavement) that never overlap, each segment a plain quad,
   the corners filled, all drivable roads at one height. A wide ribbon with mitred corners folds over itself at a
   roundabout (Robin's round 4).

6. **A bridge is a state, not a height**: the car is on a deck only when it drives onto it along its direction and
   stays on it until it leaves the footprint; the deck humps for 4.6 m of clearance over a road; the slope on a deck is
   read along the deck itself (a curved bridge read 4 m behind the car found the ground 8 m down and stopped it).
   Concrete side walls and piers make it read as a bridge.

7. **The roads as a graph** (junctions where the map's ways share a point, a bridge never meeting the street under
   it): A* routes in 2 ms in a town of 1 500 junctions, one-way streets kept, turning round costed. Keep the main
   network (the biggest connected piece): routes, drive-in spots and the "back to the road" lift prefer it, or they
   land on a stub behind a car park with no way out.

## Driving on a phone

8. **Tap the speed, steer with both thumbs** (Robin, 2026-11-04, round 1: "You cant gas and steer at the same
   time"): GAS and BROMS step a cruise speed in notches (0, 15, 30, 50, 70, 90 km/h), BRAKE held stops, two quick taps
   pull the handbrake; the rest of the screen steers by how far from the middle the finger is.

9. **A hill that does not change the speed is not a hill** (Robin, round 2: "too mild"): the cruise gives way on a
   climb and runs on a descent, gravity in full, the relief drawn and felt 1.5 times its real size.

10. **Every extra drag stays under the weakest pull that must beat it**: the grass's drag (5 m/s²) was stronger than
    the reverse (4 m/s²), so a car facing a fence on a lawn was stuck for good. A "Till vägen" button lifts a stuck
    car onto the nearest road of the main network; a young player needs it.

11. **A hit lets go** (Robin, 2026-11-05: "When you hit cars/walls etc you get stuck very easily and its hard to
    move"). The car is two circles, nose and tail, not one in the middle. A glancing hit turns it along the wall and
    it slides on (a car that moves only the way it points loses its speed into a wall it points at); a square hit
    stops it, takes the tapped speed off and flashes BRAKE; one tap backs up, one tap on GAS goes on. The scrape's
    loss is once per push, not every step; the pedals carry through zero, or a slope holds the car. Checked by
    `tools\dev\stuck.mjs`: free within 6 s went from 29 to 40% of hits (7 to 9 taps) to 75 to 87% (under 2 taps).

12. **The camera keeps out of things**: under an open roof it stays under it; a building between the car and the
    camera brings the camera in closer and higher. Pictures from the pane showed the inside of walls before this.

## A game on real places

13. **The places are the map's**: petrol stations, car washes, garages, dealers, estate agents, shops, cafés,
    pharmacies, hotels, the station, each with a drive-in ring on the road at its entrance (stop in it and it opens).
    A town without one the game needs gets a made-up one at a fitting real building, marked as made up. Every ring is
    checked to have room for a car.

14. **Jobs between real addresses** (taxi, groceries, hot food, medicine, a customer's car, street races round
    junction checkpoints) give the town a reason to be learned. Houses for sale are real homes with their address; a
    block of flats sells one flat, or nothing in a town centre is affordable. A real person's own home is never marked
    or sold (assumption 5 of MrDriver's plan, Robin's brother's address); one house on his street is for sale.

15. **Traffic on the graph** on the right-hand lane, keeping its distance, giving way at junctions, stopping for a
    car in its lane (a car's width either side, not 3 m: oncoming cars queued for the player down the middle) and for
    people on a zebra crossing; people on the pavements hop aside from the player's car. Pure and seeded, so tested.

## Testing a game like this

16. **A bot plays it headless** before anyone says a town is done: it takes the board's jobs, drives with a pure
    pursuit test driver, refuels, is paid through the rules, and reports stuck spots, unreachable places and money per
    hour. Its first runs found the buildings in the streets, the grass that held the reverse, the stub lift and the
    balance. A test driver sets its speed from the curve to its aim point (or it orbits a point inside its turning
    circle) and backs up after a few seconds without progress. Its stuck count is partly its own driving: read the
    trail before fixing the town.

17. **A town audit test**: one main network holding nearly all the road (98.5% and 99.2%), the start on a road with
    room, every place and house reachable by road from the start and from the station.

## A big town (2026-11-20)

18. **A town ten times the size is built a piece at a time.** Norrköping whole (52 km², 10 000 houses) was 6.2
    million triangles and 1.3 GB when built at once. The file is still read whole (5 MB); the picture is made a
    600 m square at a time near the camera and freed behind it, and the tiles beyond the draw distance are hidden.
    Everything that picked "a random street" (traffic, people) picks a near one, and every cap set for the small
    town grows with the area. One square takes 50 to 150 ms to make, a short stop at speed: spread a square's
    making over several pictures from the first day.

19. **One function says where a thing may stand** (Robin, 2026-11-20: "There are lampposts in the streets"). Each
    lamp, tree and parked car was put beside its own road and never asked about the next road, a house or a bend.
    The world has one `free(x, z, margin)`; every scatter asks it, and a test walks the whole town's list.

20. **One huge area gets its own grid.** The sea was one shape of 3 000 corners with 39 holes over every cell of
    the world's grid: every tree, lamp and car asked it point by point. A feature that covers the town gets a grid
    of its own (a bit a cell, filled a row at a time), and the exact edge is asked only near the shore.

21. **Count what a picture costs by name before cutting anything.** The guess in Key West was palms and roofs.
    A count by name said: 300 sign pictures, each a batch of its own, and four batches of parked cars a tile. On a
    phone the cost is one batch per thing, not its triangles. The budget test builds a town the way the game does
    (its look, its sea), or it measures another town.

## Water (2026-11-30)

22. **The sea is not on the map as water.** OpenStreetMap draws lakes and rivers as areas but the sea only as its
    coastline, ways with the land on their left. A town by the sea came out as streets on grass. For a coast town
    the tool fetches the coastline wider than the town, chains it, cuts it to the square and closes it along the
    square's edge. Look at the map's picture before anything else.

23. **A marsh is a sea with a great many islands.** The swamp needed water a boat runs on, land a car stays on,
    banks to moor at and bridges to pass under: all of which the sea had. So the tool makes the marsh as a sea and
    the game needed nothing new. Before a new kind of ground, ask which old one it is.

24. **A boat is the car with other numbers.** The water is its road and the shores are its walls; it is hired or
    bought at a station the game finds on a shore with a road near; the car waits there. A river town is not a sea
    town (steep banks, several heights, low bridges): what is built on level water is tried in the hilly town
    before it is switched on there.

## More than one map (2026-11-30)

25. **A road between two maps is a ring at the map's edge.** Each map names its roads out (`gates`: where he
    drives out, where he comes in from there); stopping in the ring loads the other map at its own gate. A long
    road can be a map of its own with nothing but the road (the Seven Mile Bridge). Real places 35 to 200 km apart
    are not made one map. The start screen lists a town once, with its parts to choose under it (Robin,
    2026-11-30: "Borde inte alla de ställena sitta ihop som 'Miami'?").

26. **What the map lacks goes in the town's line, not in the code.** Its look, the language of its signs, lanes
    as wide as the map says, level ground, the start, a name for a nameless airport: options on the town's one
    line. A place Robin names that the map does not name is placed at an address the map has, written down as
    placed; a place no source can find is not invented, and he is asked for a street.

27. **Fetch once.** The free map server is sometimes too busy for half an hour. The raw answer is cached beside
    the tool and the processing runs from it; what a town still lacks is added in its line, never by a second
    fetch for one fact.

## Life in the town (2026-11-30)

28. **What will ever move or be hit starts in the simulation.** The first flamingos and alligators were baked
    into the town's tiles; to walk, fly and stop a car they came out, into a list the simulation steps and a few
    instanced meshes that hold only those near the camera. So did the bathers, the dolphins and the sharks.

29. **What stands by the hundred thousand is not kept: it is found from its square's number.** The Everglades'
    245 000 mangroves are in no file and no list. A tree is a pure function of its eight-metre square; the picture
    asks for the squares it builds and a boat asks for the nine round it. Winding channels are where two smooth
    fields of numbers pass through nothing, so they join into one web.

30. **What he should see is inside the camera's own cone.** Dolphins beside the boat and a little behind were
    never seen: the camera behind a boat on an upright phone sees fifteen degrees to each side. Before the bow they
    are the whole picture. Look from the game's camera, not from a free one.

31. **Every kind of vehicle gets its own rider, its own beat and its own camera** (Robin, 2026-11-21: "Skateboard
    looks and feels bad"). A skateboard built as a small car was a plank with a stiff man on a car's even pull. It
    needed a rider who moves, a kick and a glide, and a camera at its size.

32. **The ground changes the drive.** Sand holds a road car to a third of what grass does and lets a buggy, a
    quad and a jeep go as on grass (Robin, 2026-11-30); a number on each vehicle says how much of a beach vehicle
    it is. A speed off the road is eased down to its cap, so a test asks for speed the way the game does (the
    speed strip), not with the pedal to the floor.

## On a computer (2026-11-30)

33. **W, A, S, D, gears on Shift, the drift on Space** (Robin: "Driving should be with aswd, and you shift gear
    with shift, going faster up. drifting with spacebar"). W held is the gas up to the gear's speed, let go and
    the car rolls; S is the brake and then backs; Q shifts down (Ctrl with W closes the tab). The engine is heard
    in the gear he chose, bouncing on its limiter at the top, with a clunk at each shift. A finger on the screen
    takes the driving back.

34. **"Very laggy on pc" was the fixed step, not the card.** A picture took 2 to 3 ms on his PC; the car stood
    still in most of a fast screen's pictures and then jumped. The car and the camera are drawn between the last
    two steps (the template's common mistake 83, found on the phone ten days before on the other branch and never
    brought to this one). Measure a picture's cost before blaming the card.

## Money and small things

35. **A balance set from a formula is read on the real board.** "Two or three jobs for a simple car" was tuned on
    a job of 1.5 km; the board offered 2 to 3 km and a race paid a whole car. After setting money, open the job
    board and read three real offers against three real prices.

36. **Other racers are trusted by their time, not their skill**: each rival's speed is scaled so it drives the
    course in a share of the par, so "the fastest is 10% under par" is a line of data and a test.

37. **A light at bumper height does not light the road**: it grazes it. The beam hangs above the roof.

## The felt numbers (MrDriver; "pending" until Robin has played them on his phone)

| What | Number | Robin's word |
| --- | --- | --- |
| the car (a 2012 VW Up) | 3.54 by 1.64 m, top 115 km/h, 0 to 50 in about 2.6 s, brake 14 m/s² | his car, 2026-11-04 |
| the notches | 0, 15, 30, 50, 70, 90 km/h; one below backs up at 10; BRAKE held 0.35 s stops | his idea, round 1 |
| the grass | 35% of the top speed, 2 m/s² of drag (under the reverse's 4) | pending |
| the hills | the relief 1.5 times real; a 10% climb takes a quarter off the notch | "too mild" before; pending after |
| a hit | square on (within 37°): stopped, a quarter back, the speed off; glancing: turned along the wall, half the angle a step, the speed along it less 30% of the speed into it; the car two circles of half its width | "you get stuck very easily" before; pending after |
| the handbrake | two taps within 0.3 s; 0.65 s; the turn 1.6 times tighter, the slide up to 50° | pending |
| traffic | 50 km/h on big roads, 40 on streets, 7.5 m apart; 26, 16, 8 cars by quality | pending |
| the rings | 3.2 m; stop under 5 km/h for a third of a second | pending |
| the money | start 1 500 kr; a taxi job about 700 to 1 100 kr; the bot earns 4 300 to 7 000 kr an hour | pending |
| the goals | a first upgrade about 10 min, the first car (38 000 kr) about 2 h, a first home (60 000 to 170 000 kr) a few hours | pending |
| the draw calls | 366, 315, 158 at high, medium, low in Norrköping's centre | (the pane) |
| the stick | a pad 28% high and 48% wide at the right, the middle or the left; seven rows (back, stop, 15, 30, 50, 70, 90); straight within 12% of the way to its edge, full lock at 85% | his idea, 2026-11-05; "too big area to steer" with the whole width |
| the keyboard's gears | 30, 50, 70, 100, 140, 190 km/h, then the car's own top; Shift up, Q down; Space held drifts | his idea, 2026-11-30; the speeds pending |
| sand | a road car 22 to 31 km/h (a third of grass) and 3.4 m/s² of drag; a buggy, a quad and a jeep as on grass | "Buggys etc should probably be moer convinent and easy on beaches than cars" (2026-11-30); pending |
| a big town | built in 600 m squares; drawn to 760, 560, 400 m at high, medium, low; a square 50 to 150 ms to make | pending |
| the budgets | 1 700 000 triangles built round a point at high; the script 1 200 kB (342 kB as fetched); a town file 1.5 MB, a city 6 MB | mine |
| alligators | 3.7 to 5.2 m long | "De är ju generellt sätt större än människor" (2026-11-30) |
