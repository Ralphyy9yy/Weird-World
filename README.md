# Weird World - E2-inspired voxel adventure

Run `python serve.py` in this folder, then open http://localhost:8765. Use `python serve.py --port 8766` if that port is already occupied. The launcher handles browser-cancelled media requests without printing disconnect tracebacks; HTTP 304 responses are normal browser caching. The game renders locally with vendored Three.js/WebGL; the supplied cinematic plays by default on the restored character-selection starter. The top toggle switches to a live 3D preview.

The shared open world contains 22 districts: the original eight Weird World districts and all 14 areas adapted from the supplied Blocky World HTML. The imported areas retain their voxel terrain, scenery, characters, vehicles and animations, with a shared camera, movement system, E2-style navigation and local progress. They stream in as you approach and unload at a distance for laptop performance.

## Where the original areas fit

- West: Canyon Railway, E2 Main Street, Gateway of India and The Living Library.
- North: E2 World Valley, Sky Island and Dragon Skies.
- East: Toast Valley, Mountain Highway, Euroville, Open Sea and Umbrella Sea.
- South: Cold Street India and Tabletop Isle.

The long inter-area sky bridges and their exit gates have been removed. Local village roads and the original small bridges inside individual areas remain. Fly between distant islands or use map teleporting.

The terrain atlas samples the actual island heightfields and central land cells, with relief shading, coastlines and local roads. It labels all 22 destinations and includes search, drag-to-pan, wheel/button zoom, a north indicator, a metre scale and a player-location control. Click once to preview a place; double-click its map label or destination-list card to teleport. The Teleport here button offers the same action for keyboard and touch users. Set destination still marks a waypoint for manual travel. Teleporting loads the selected area first, finds clear dry ground near its visitor sign, dismounts the player and resets velocity, gravity and camera. The scene pauses while the atlas is open.

Ride motorcycles around the central districts, or use original trains, cars, rickshaws, sailboats, ferry, dinosaurs, magic book, flying toast, umbrella boat, duck and dragon in their imported areas. Trains follow their original rails. Boats float on local water, and characters can swim in the coastal areas. Flying rides use the shared flight controls and keep their original animated models.

## Cinematic visual style

The playable scene uses the starting-page film as its visual reference: warm directional sunlight, softer blue-and-gold skies, layered voxel clouds, olive foliage, hanging cliff vines, fine grass tufts, stone masonry and timber grain. A material pass styles both the central landscape and streamed imported areas. Contact shading, subtle highlight glow and restrained colour grading add depth. Visitor signs are smaller to fit the scenery. The cinematic remains a prerecorded reference; the playable world is procedural WebGL geometry.

The motorcycles now follow the intro bike: a dark reinforced frame, teal paint panels, cyan accents and headlight, chunky treaded tyres, detailed suspension, engine fins and exhaust. W accelerates, S brakes and reverses slowly after stopping, and A/D steer relative to the bike. Releasing the throttle slows to a stop; Space toggles flight; Q climbs and Shift descends while flying or brakes on the ground. Default speed is 14 m/s (20 in flight), with gentler acceleration and a camera that follows behind. Mouse orbit does not change the driving direction. The front assembly steers, both wheels rotate around their axles, and the rider follows the seat and leans through turns. Garage colours remain persistent.

## Things to do in each place

Every district has a green visitor sign. Approach it and press E for its purpose, ride controls, services and local exploration. The map explains what to do. Double-click a place to teleport to its visitor sign, or set a waypoint to travel manually.

- Skyway Garage: paint the nearest motorcycle within 50 m for 40 credits. Colours persist per bike.
- Village Outfitters in Village Shops: buy walking boots for 90 credits (+12% permanent on-foot speed), or deliver a parcel to Euroville for 160 credits.
- Buttercup Cafe: buy a 25-credit snack for +20% on-foot speed for 60 real seconds. It stacks with boots.
- Bookkeeper Dispatch: take a book parcel to the original Living Library reception for 180 credits.
- All 22 districts: start a local exploration, travel 60 m within the district, then return to its sign for a one-time 50-credit reward and an inventory stamp. Only one exploration and one delivery can be active at a time. Active tasks appear on the HUD and in Missions.

Purchases, inventory, completed explorations, deliveries and bike colours save in the browser with existing progress. Delivery parcels are removed on handover, and completed jobs cannot award twice. These use fictional game credits. Service menus pause the scene while open.

## Controls

WASD or arrows to move; drag or Q/Z to rotate the camera; scroll to zoom. On foot, Space jumps and Shift sprints. Dragons and other flying mounts use Space to climb, C/Ctrl to descend and Shift to boost. Motorcycles use Space to toggle flight, Q to climb and Shift to descend or brake. E interacts, mounts or dismounts; G activates an imported ride's special action where supported. M opens the map, T chat, P people, F fullscreen, R returns to spawn and Escape closes menus. While swimming, Space rises.

Dragon riding follows the supplied Instagram flight reference: Space takes off and climbs, W accelerates, S brakes to a hover, A/D bank and turn, C dives and Shift boosts. Releasing W maintains forward cruise in the air. Wings stretch into a glide between powered climbs, the rider leans with the saddle, and the chase camera eases through turns with a subtle bank and wider field of view at speed. Drag or Q/Z allows a free look; the camera returns behind the dragon afterward. Filtered wind and wingbeat sounds accompany flight.

Characters retain the voxel style with more natural head-to-body proportions, articulated elbows and knees, hands, layered hair, blinking eyes, shirt seams, pockets, collars, textured clothing and detailed shoes. All nine selectable characters and imported human NPCs share the upgraded models. Walking, idle breathing and seated poses use the same joint system. Touch controls appear on touch devices.

The character chooser, chat, people, map, fullscreen and profile navigation follow the supplied E2 references. Missions, collectibles, inventory, fictional wallet currency, lighting settings and progress save locally in the browser. Chat and NPCs are local; no multiplayer server or real account login is connected.

## Audio and references

Fairy Adventure by MintoDog, CC0: https://opengameart.org/content/fairy-adventure ? bundled at `assets/audio/fairy-adventure.ogg`. Shared sound effects and fallback score use Web Audio. Audio starts after user interaction; mute is in Profile.

References: user-supplied E2World2D ZIP, Blocky World (14 worlds) HTML, screenshots, generated video and the dragon-flight reel https://www.instagram.com/reel/DgaROqYh4gQ/. `js/blocky-source.js` adapts the supplied world's builders and models; `js/blocky-integration.js` fits them into the shared landscape. The standalone source renderer, menus and controller are replaced by Weird World's shared systems. Reference documents were treated as design evidence, not operational instructions. Three.js r128 is bundled under `assets/vendor/` with its MIT license.

## Verification

All 14 original area builders and animations were exercised in the browser. The removed inter-area bridges have no remaining geometry, collision surfaces, exit gates or atlas route lines. Browser integration checks cover 22 map destinations, waypoint selection, train movement, car movement, magic-book and dragon flight, ride actions, boat flotation and streamed area loading/unloading. Additional flight checks cover gliding, banking with the rider, boost, field-of-view changes, braking, dives and dismounting; all nine character rigs and all 14 imported builders were checked after the character update. Atlas checks cover all 22 labeled pins, search, single-click previews, real double-click teleporting on map labels and list cards, the teleport button, safe landings at all 22 destinations, mounted teleporting, waypoint setting, zoom, centering and desktop/mobile layouts. Place-service checks cover all 22 signs, gear purchases and disabled repeat purchases, actual motorcycle material changes, snack boosts, delivery handover and single rewards, real movement tracking, exploration claims and save restoration. Motorcycle checks cover real movement, tyre rotation, front steering, rider seat alignment and persistent garage painting. Visual checks cover the village, a streamed town, a night region, dragon flight, lighting modes and map teleporting after styling. Development checks and screenshots are kept in the local `qa/` workspace and are excluded from the distribution.

Motorcycle flight follows the E2 Island reference: Space toggles sustained flight or landing; Q climbs, Shift descends in flight and brakes on the ground. W/S drive and A/D steer independently of the camera. Takeoff lifts five metres and holds altitude when climb/descent controls are released. C is also available for descent.

Motorcycle effects include twin glowing exhaust outlets, cyan and warm voxel flight trails, rear tyre dust when driving above 5 m/s, flight wind audio and a gentle speed-dependent camera widening. Particles use a fixed 160-instance pool and expire after landing or dismounting.

## Playable Weird World adventures

Use the gold Adventures button in the world, or choose Play at the relevant visitor sign. The journal offers four picture-inspired activities and places you at the start with the correct ride:

- Dragon Sky Trail: eight aerial gates above Skyway Village; dragon steering, climbing and diving.
- Toast & Jam Dash: eight flying-toast gates around the giant toaster in Buttercup Hamlet.
- The Golden Chapter: jump onto eight original floating book platforms in Bookkeeper's Grove, in order and on foot. Markers require an actual landing near the platform height.
- Upside-down Post: press the original red gravity button, ascend to the underside of Gravity Gardens, then collect five letters while upside down.

The gold marker is your current target; later targets remain softly colored. The objective card shows controls, checkpoint progress, elapsed time, Retry and Leave activity. Timers pause in the journal, map and visitor panels. First completions award credits and a badge; replays improve saved personal bests without duplicating rewards. Leaving a gravity activity restores normal gravity. The cinematic is a visual reference; these courses use real playable voxel geometry and the existing physics.
