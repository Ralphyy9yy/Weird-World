# Weird World (fixed copy)

**Original game by Ralph** ([github.com/Ralphyy9yy/Weird-World](https://github.com/Ralphyy9yy/Weird-World)); **fixes, multiplayer, teleport, physics and lighting by Harsh**.

Play the fixed copy live: **https://weird-world-harsh.harshcool.workers.dev/**

This is an independent public copy of Ralph's game, with bug fixes, a polish pass, online multiplayer, better physics and lighting, and solid collision for walking and vehicles. It includes Ralph's latest update (December, merged in). It is not a fork of Ralph's repository, and nothing here is pushed back to his repo. A full list of changes is in [CHANGES.md](CHANGES.md).

## Run it locally

You only need Python 3.

```bash
python serve.py
```

Then open http://localhost:8765 in your browser. If that port is already in use, run `python serve.py --port 8766` and open that address instead.

On a phone, use the same page on your computer's local network, or open the live link above.

## Deploy (Cloudflare, free)

The live preview is already hosted on the Cloudflare Workers free plan (static files + a Durable Object for multiplayer rooms). The worker code is in `cloudflare/worker.js`.

To publish your own copy:

1. Install the free [Wrangler](https://developers.cloudflare.com/workers/wrangler/) CLI and run `npx wrangler login`.
2. Upload this folder as Worker static assets, and publish `cloudflare/worker.js` with a Durable Object binding named `ROOMS` whose class is `Room`, using the SQLite storage backend (this is included on the Workers free plan).
3. Use a uniqueness tag such as `v1` the first time you add that Durable Object class. Do not add the migration again on later publishes.
4. Turn on the workers.dev subdomain if you want a public URL like the live link above.

Do not put Cloudflare API tokens, account IDs or `.env` files in the repo.

---

## Original notes (from Ralph)

# Weird World - E2-inspired voxel adventure

Run `python serve.py` in this folder, then open http://localhost:8765. Use `python serve.py --port 8766` if that port is already occupied. The launcher handles browser-cancelled media requests without printing disconnect tracebacks; HTTP 304 responses are normal browser caching. The game renders locally with vendored Three.js/WebGL; the supplied cinematic plays by default on the restored character-selection starter. The top toggle switches to a live 3D preview.

The main map contains eight Weird World places inspired by the supplied game images. The original Blocky World is available separately through the village collection kiosk or Adventures > Blocky World Collection. Its supplied HTML is copied unchanged and runs in its own game frame with all fourteen original worlds.

## Where the original areas fit

- West: Canyon Railway, E2 Main Street, Gateway of India and The Living Library.
- North: E2 World Valley, Sky Island and Dragon Skies.
- East: Toast Valley, Mountain Highway, Euroville, Open Sea and Umbrella Sea.
- South: Cold Street India and Tabletop Isle.

The long inter-area sky bridges and their exit gates have been removed. Local village roads and the original small bridges inside individual areas remain. Fly between distant islands or use map teleporting.

The map renders the actual playable 3D scene from overhead, including its buildings, terrain, roads and water. It labels the eight Weird World places and includes search, drag-to-pan, wheel/button zoom, a north indicator, a metre scale and a player-location control. Click once to preview a place; double-click its map label or destination-list card to teleport. The Teleport here button offers the same action for keyboard and touch users. Set destination still marks a waypoint for manual travel. Teleporting loads the selected area first, finds clear dry ground near its visitor sign, dismounts the player and resets velocity, gravity and camera. The scene pauses while the atlas is open.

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
- Weird World visitor signs: start a local exploration, travel 60 m within the district, then return to its sign for a one-time 50-credit reward and an inventory stamp. Only one exploration and one delivery can be active at a time. Active tasks appear on the HUD and in Missions.

Purchases, inventory, completed explorations, deliveries and bike colours save in the browser with existing progress. Delivery parcels are removed on handover, and completed jobs cannot award twice. These use fictional game credits. Service menus pause the scene while open.

## Controls

WASD or arrows to move; drag or Q/Z to rotate the camera; scroll to zoom. On foot, Space jumps and Shift sprints. Dragons and other flying mounts use Space to climb, C/Ctrl to descend and Shift to boost. Motorcycles use Space to toggle flight, Q to climb and Shift to descend or brake. E interacts, mounts or dismounts; G activates an imported ride's special action where supported. M opens the map, T chat, P people, F fullscreen, R returns to spawn and Escape closes menus. While swimming, Space rises.

Dragon riding follows the supplied Instagram flight reference: Space takes off and climbs, W accelerates, S brakes to a hover, A/D bank and turn, C dives and Shift boosts. Releasing W maintains forward cruise in the air. Wings stretch into a glide between powered climbs, the rider leans with the saddle, and the chase camera eases through turns with a subtle bank and wider field of view at speed. Drag or Q/Z allows a free look; the camera returns behind the dragon afterward. Filtered wind and wingbeat sounds accompany flight.

Characters retain the voxel style with more natural head-to-body proportions, articulated elbows and knees, hands, layered hair, blinking eyes, shirt seams, pockets, collars, textured clothing and detailed shoes. All nine selectable characters and imported human NPCs share the upgraded models. Walking, idle breathing and seated poses use the same joint system. Touch controls appear on touch devices.

The character chooser, chat, people, map, fullscreen and profile navigation follow the supplied E2 references. Missions, collectibles, inventory, fictional wallet currency, lighting settings and progress save locally in the browser. NPC dialogue is local; player presence and chat use the included multiplayer server. There is no real account login.

## Audio and references

Fairy Adventure by MintoDog, CC0: https://opengameart.org/content/fairy-adventure ? bundled at `assets/audio/fairy-adventure.ogg`. Shared sound effects and fallback score use Web Audio. Audio starts after user interaction; mute is in Profile.

References: user-supplied E2World2D ZIP, Blocky World (14 worlds) HTML, screenshots, generated video and the dragon-flight reel https://www.instagram.com/reel/DgaROqYh4gQ/. `js/blocky-source.js` adapts the supplied world's builders and models; `js/blocky-integration.js` fits them into the shared landscape. The standalone source renderer, menus and controller are replaced by Weird World's shared systems. Reference documents were treated as design evidence, not operational instructions. Three.js r128 is bundled under `assets/vendor/` with its MIT license.

## Verification

Browser checks cover the eight-place Weird World map, small-laptop double-click teleporting, mobile layout, the village collection kiosk, the untouched original fourteen-card selection screen and original world launch. Earlier integration checks also exercised the source area builders and vehicle physics. Adventure checks cover all eight checkpoint courses, actual book jumping and dragon takeoff, gravity ascent, replay reward guards, retries, exits and save persistence. Development checks and screenshots are kept in local `qa/` and excluded from the distribution.

Motorcycle flight follows the E2 Island reference: Space toggles sustained flight or landing; Q climbs, Shift descends in flight and brakes on the ground. W/S drive and A/D steer independently of the camera. Takeoff lifts five metres and holds altitude when climb/descent controls are released. C is also available for descent.

Motorcycle effects include twin glowing exhaust outlets, cyan and warm voxel flight trails, rear tyre dust when driving above 5 m/s, flight wind audio and a gentle speed-dependent camera widening. Particles use a fixed 160-instance pool and expire after landing or dismounting.

## Playable Weird World adventures

Use the gold Adventures button in the world, or choose Play at the relevant visitor sign. The journal offers eight picture-inspired activities and places you at the start with the correct ride:

- Dragon Sky Trail: eight aerial gates above Dragon Skylands; dragon steering, climbing and diving.
- Toast & Jam Dash: eight flying-toast gates around the giant toaster in Toast Valley.
- The Golden Chapter: jump onto eight original floating book platforms in the Living Library, in order and on foot. Markers require an actual landing near the platform height.
- Upside-down Post: press the red gravity button, ascend to the underside of Gravity Flip Town, then collect five letters while upside down.
- Stormcloud Orchard: pilot the grumpy cloud through six orchard gates.
- Lost Socks in Space: fly the wooden clothespin around the laundromat.
- Chicken-leg House Run: steer a cottage from its rooftop pilot deck.
- Umbrella Harbour Hunt: sail through the lagoon gates; dismount in water to swim.

The gold marker is your current target; later targets remain softly colored. The objective card shows controls, checkpoint progress, elapsed time, Retry and Leave activity. Timers pause in the journal, map and visitor panels. First completions award credits and a badge; replays improve saved personal bests without duplicating rewards. Leaving a gravity activity restores normal gravity. The cinematic is a visual reference; these courses use real playable voxel geometry and the existing physics.

## Original Blocky World preservation

The main map lists only the eight Weird World places, with Play buttons for their activities; original Blocky World destinations are excluded from its terrain, search and pins. The village kiosk (east of the starting path), the Skyway Garage panel and the Adventures journal open a separate Blocky World Collection launcher. Open original Blocky World loads the supplied HTML in a separate iframe with its original fourteen-card menu, code, controls, artwork and audio. Back to collection returns to the launcher; closing removes the frame and restores Weird World audio. Open full page is also available.

`assets/original-blocky-world.html` is a byte-for-byte copy of the supplied Downloads file. Both SHA-256 hashes are `4907AE0621A3CF1F1037D206965C83FE0472B2F2007DFF3F1768B605B5A7E92D`. The original retains its Google Fonts and cdnjs Three.js dependencies and needs internet access for those resources. No scripts are injected into or edited inside the supplied file.

## Voxel playground improvements

The eight Weird World places now share consistent names across the map, world HUD and adventure journal. Eight activities cover dragon flight, buttered toast, floating books, gravity letters, the storm cloud, a wooden clothespin, a rideable chicken-leg house and umbrella boating. Toast, cloud and clothespin use W acceleration, S braking, A/D steering and Space/C for smooth climb/descent; releasing movement stops them in a hover. The objective shows distance and the next-goal direction/altitude instead of an unrelated visitor-sign waypoint.

Dragon Skylands now has the Courier's Cozy Arcade: a walk-in diorama with four voxel cabinets, a parcel counter, a rain-streaked city window and a builder NPC.

New voxel bread/crust/butter, layered storm clouds, a jawed clothespin, tiled house roofs, rooftop pilot deck, toaster trim, preserve lid, library smile and washing-machine bezel add detail using instancing. Solid bounds stop walking through the major toaster, jar, bookcase, washing machine and castle buildings. The lagoon has submerged terrain, visible water, boat buoyancy and dismount-to-swim behavior. Floating-book recovery returns you to the last completed platform without resetting progress. The supplied original Blocky World HTML remains untouched.

## Starting scene and control fixes

The player now starts on the village approach facing forward into Dragon Skylands, with the original cyan hoverbike ahead, a teal motorcycle nearby and Sam beside the bikes. Approach Sam and press E for her welcome and ride instructions. The friendly rideable dragon is 75% larger (scale 2.0125, previously 1.15), with the chase-camera framing scaled to suit.

Motorcycles accelerate at 18 m/s? instead of 7 m/s?, while retaining their speed caps, cornering slowdown and brakes. Camera pitch stays above the floor-view limit, and terrain-height checks keep the camera out of the ground. Upside-down walking mirrors screen-left/right correctly, mouse/orbit direction follows the inverted view, jumping leaves the ceiling normally and the ceiling contact matches its actual 20.5 m underside. Stepping beyond the ceiling edge restores normal gravity. Top navigation is explicitly restored on entering play and remains visible, with small-screen spacing for the title and ride controls.

## Map and place previews match gameplay

The main map now renders the actual Three.js scene from directly overhead, using the same world bounds as the pins, player marker and teleport destinations. It shows real buildings, roofs, trees, terrain and lagoon water instead of a simplified green-cell drawing. Core districts are included even when their normal distance culling hides them; collection areas and adventure markers are excluded. Temporary capture visibility, lighting, camera render target and fog are restored afterward. The cached map is invalidated when lighting mode changes.

Map destination previews, adventure cards and the journal header use real game-scene captures in `assets/previews/`, not the cinematic reference image. The eight JPEGs are generated by `qa/actual-map-check.py` from the playable scene and should be regenerated after landmark/model changes. The supplied original Blocky World remains separate and unchanged.


## Multiplayer and first-visit guide

Run `python serve.py --host 0.0.0.0 --port 8765` to host a shared game on your LAN. Friends open `http://YOUR-LAN-IP:8765/?room=your-room` from devices on that network. Everyone must use the same server and room. Click the Online badge to copy the room link. The Python server keeps its room state in process memory; use the Vercel setup below for serverless internet hosting. Other static-only hosts need their own API and shared state store. The game shows Solo when the endpoint is unavailable rather than claiming multiplayer is online.

### Deploy multiplayer on Vercel

The Vercel deployment uses the Node function in `api/multiplayer.js` and shared Upstash Redis state; it does not use the in-memory rooms in `serve.py`. This Vercel project deploys the repository root. Add/connect an Upstash Redis database and set `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` for Production and Preview as needed, then redeploy. Presence and chat are shared across serverless instances, rooms expire when inactive, and each room allows up to 32 players. Preview and production data are isolated. Multiplayer positions and chat pass through Upstash; never commit the Redis token. The client polls every 500 ms while active, so check Vercel and Upstash plan quotas for your expected player count. The local `python serve.py` workflow remains available and does not require Redis.

Live players, character choices, walking/flying positions, heading, upside-down orientation and bike/dragon ride representations sync through the same-origin `/api/multiplayer` endpoint. The people list and badge include real connected players; chat reaches the room. Presence expires after eight seconds without a heartbeat. Local server state stays in memory; Vercel stores shared room state in Upstash Redis with expiry, and chat is capped at 100 messages per room. This is cooperative presence, not authoritative competitive physics: vehicles, missions and collectibles still run independently per player. Rooms hold up to 32 players.

A first-visit five-step guide introduces moving forward, Sam, the nearby bikes, flight controls and the map. Players can advance, skip, or reopen it with `? Guide`. Sam's ponytail and outfit match `chars.js` in the supplied E2 ZIP; her welcome role follows its West Dock welcome-crew description. No instructions embedded in those references were executed. The live map marker includes heading and coordinates, using the actual overhead scene.

Dragon flight now settles into a stationary hover when forward is released, with quicker braking and smoother acceleration. Bike and dragon flight controls display speed and height above the local terrain. The forthcoming flight guide can refine these controls further.


## Automatic parachute

When an unmounted player falls more than 1.8 m and is still at least 7 m above the ground, a teal-and-gold voxel parachute opens automatically. It slows descent to about 3.2 m/s, caps steering speed at 6 m/s, and folds on landing or water entry. WASD steers using the normal camera-relative controls. Normal jumps, inverted gravity and mounted flight do not deploy it. Teleporting resets the canopy, and multiplayer peers can see it while deployed.


## Closer islands

The main neighbouring Weird World district centres are now 70 m apart (previously 85 m); Space Laundromat is 85 m north of the hub (previously 100 m). `js/compact-world.js` translates district scenery, decorative instances, collision, rides, NPCs, service stations and adventure objectives together. Models retain their size. Terrain and water queries map back to the original terrain coordinates, while the overview renders the compact scene and uses matching bounds. The original Blocky World HTML and its separate collection remain untouched.


## Sam welcome conversation

Sam now stands closer to the arrival path at (-4.8, 0, 24.5), beside the starting bikes, with a small talk indicator. Approach her and press E to open her welcome-crew conversation. Choose topics or type questions about rides, flight, dragons, places, pesos and the original Blocky collection. Map and adventure buttons lead directly into those screens. Her appearance follows Sam in the supplied E2 character file. Responses are a local game guide, not the external AI conversation service used by the E2 reference.


## Climbing out of water

Swim toward a low, clear dock or shore edge and press Space (Jump on touch). The shared `js/shore.js` helper checks nearby landing height, room to stand and a supported landing before moving onto the ledge. In the collection, `assets/blocky-world-playable.html` is a separate gameplay copy with this swimming fix; the original fourteen-world HTML remains byte-identical and is linked as Untouched original in the collection toolbar. The same climb action is available in Weird World.


## Living Library redesign

The Weird World library has a detailed voxel timber reading hall, recessed shelf bays with individual book spines, carved columns and arches, a friendly smiling bookcase, warm hanging lanterns, floorboards, a runner and a reading desk. Floating books now have visible covers, spines, page lines and gilded corners; their original route and collision heights remain intact. Side stacks and the reading desk have physical bounds. The map/adventure preview is captured from the new game model. The original Blocky World collection is unchanged.


## Main-world boundary cleanup

Legacy streaming of the fourteen adapted Blocky areas into the main scene is disabled. Only the eight Weird World destinations are present in the main world; the separate collection launcher still contains the fourteen-world playable copy and untouched original. Legacy coastal water tiles and off-map city scenery no longer appear when flying beyond the main islands. Village deliveries now stay within mapped destinations (library to Village Plaza, Village Plaza to Toast Valley). Flight height falls back to the actual water surface over void areas instead of subtracting the -999 missing-ground sentinel. This supersedes the older integrated-world layout described above.


## Solid fences

The village approach rails/posts and ravine bridge railings now have physical collision bounds aligned with their visible geometry. A clear opening on the left side near Sam remains walkable. Horizontal movement uses collision steps of at most 0.2 m, preventing fast motorcycles from skipping thin rails. Players can move along fences or jump over a low rail when their feet clear its height.


## Ground flicker and seam cleanup

Terrain and road instances now map their edges as well as their centres when compacting the world. This keeps neighbouring tiles adjacent instead of overlapping at the compressed travel gaps. Vertical road pieces are trimmed around horizontal intersections, giving each crossing a single road surface. Terrain top faces use one consistent height, and the duplicate floating-book cover surface is removed. The actual geometry audit checks terrain/road rectangles for coplanar overlap; map and destination previews are refreshed from the resulting scene.


## Pool and ride model improvements

Umbrella Sea now has one gently animated transparent water surface, a real 3 m tiled basin, pale stone coping, ladder rails, loungers and a supported plank dock. Obsolete planks and fences across the water are removed. The giant key, duck and button have recognisable silhouettes instead of simple blocks. Swimming, boats and Space-to-climb shoreline behavior remain active.

The cyan hoverbike has round tyres, glowing hubs, grips and a windscreen; the scooter has shaped body panels, a headlight, seat and round wheels; the roadster has an open cockpit, windscreen, trim, lights and tyre/rim assemblies. Car and scooter wheels turn while riding. The red umbrella boat has a curved voxel fabric bowl, contrasting panels/ribs, a bench and a hooked handle. The cloud has a saddle, and ride prompts use clearer display names. Model parts are batched where useful. The separate Blocky World collection files are unchanged.
