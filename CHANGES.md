# Changes made to Weird World (fix + polish pass)

Ralph's idea, art, style and code structure are unchanged. Only small fixes were made.

## Bug fixes
- **Empty white bar at the bottom-left of the screen.** The mission tracker pill (`#starterMissionHUD`) built its text ("Mission 1/5 · Find your feet — 3/20 m · View") but never put it on the button, so players saw a blank bar. Fixed (starter-missions.js).
- **Mobile: couldn't look around.** Camera drag only listened to mouse events, which phones don't send while dragging. Added one-finger drag to look and two-finger pinch to zoom (engine.js).
- **Mobile: joystick stopped whenever any finger lifted.** Letting go of JUMP/ACT froze the stick. The stick now only releases when its own finger lifts, and also handles `touchcancel` (engine.js).
- **Mobile: JUMP button was just a 0.16 s tap.** It could not climb with a dragon, take off / land the flying bike, or answer dialogs. JUMP now acts like holding the Space key. Added small UP / DOWN buttons that only show while flying (engine.js, index.html, style.css).
- **Mobile: trains ignored the joystick.** Rail rides only listened to W/S keys; the stick now drives them too (engine.js).
- **Tablets got no touch controls** (the check required width < 1024). Now uses `pointer: coarse` as well (ui.js, engine.js).
- **Multiplayer polled every 0.5 s forever when the server is missing** (e.g. a static host), flooding the console and network. It now backs off (1.5 s up to 60 s), and pauses while the tab is hidden (multiplayer.js).
- **Music kept playing when the tab / phone app was in the background.** It now pauses and resumes (audio.js).
- **Space could "press" a focused button** after a mouse click (e.g. Next / HUD buttons). Buttons now drop focus after a click (engine.js).

## Polish
- Adaptive quality: phones render at up to 1.25x pixel ratio, 1024 shadow map and cheaper shadow filter; if the framerate drops the game quietly lowers resolution (and finally shadows), and raises it again if things recover (engine.js).
- Touch-friendly texts: guide steps, ride prompts, flight pill and the mount message say "joystick / JUMP / ACT" instead of keyboard keys on touch devices (onboarding.js, engine.js, style.css).
- Pressed-state feedback on the touch buttons, no iOS text-callout / tap highlight / pinch-zoom of the page (style.css, engine.js).
- Re-checked on orientation change.
- Smaller downloads for the hosted preview: intro video 15 MB -> 2.4 MB (same 1280x720, re-encoded) and soundtrack 4.6 MB -> 1.4 MB (Vorbis q1). Originals are untouched in Ralph's repo.

## Known limits
- Online multiplayer needs the Vercel + Redis endpoint in `api/multiplayer.js` (or `python serve.py` locally). On a static host the game shows "Solo" and plays normally.

## Online multiplayer on Cloudflare (free)
- **New `cloudflare/worker.js`:** one Worker serves the static game files and routes `/api/ws` to a **Durable Object room** (SQLite storage backend, which is on the Workers Free plan). It uses the **WebSocket Hibernation API** (`ctx.acceptWebSocket`), so idle players cost nothing, and `ping`/`pong` keepalives are auto-answered for free.
- **Rooms:** up to 16 players per room. When a room is full, the client moves on to the next one (`room#0` … `room#7`). `?room=name` still makes a private room, and the invite button copies the link.
- **Messages:** the same pose format as before (`x, y, z, ry, gravity, charId, mount, parachute, realm, active`). The client sends about 5 times a second while moving and a heartbeat every 4 s when standing still. The server relays to the others, and Ralph's existing code interpolates and draws other players with the real character models, rides and parachutes.
- **Names:** players get a random fun name (e.g. "TurboLlama42") on a floating tag. Click the **Online · N** button to rename yourself or copy an invite.
- **Join and leave:** the online count updates live, leaving removes the avatar immediately, and the client auto-reconnects with backoff (1 s up to 30 s).
- **Fallback:** if WebSockets aren't available (e.g. `python serve.py` or Vercel), the client falls back to Ralph's original HTTP `/api/multiplayer` polling, and otherwise plays **Solo**.
- **Safety:** 1 KB max message size and 15 messages/s per socket (extra messages are dropped). Coordinates are validated, names are stripped of control and markup characters and capped at 16, chat is capped at 200 characters and 1 message per 0.7 s.
- **Not used:** E2 World's MQTT approach (public brokers on ports 8084/8884/8081). Those ports are often blocked (they were unreachable from our test machine), the brokers have no uptime guarantee, and anyone can read or write the topics.

## Physics pass (same game, better feel)
Before this, movement was calculated once per drawn frame using the frame time, so jump height, speed and collisions depended on the frame rate, and walking changed speed instantly (no weight).

- **Fixed timestep + interpolation** (`engine.js`: `physicsStep` / `frame`): the world is simulated in exact 1/60 s steps; the picture blends between the last two steps. Jump height and run speed are identical at 30, 60 or 120 fps (checked by `tests/phys.cjs`; a stall is capped at 12 steps so it can never spiral). Multiplayer sends the interpolated position. Train rides are not interpolated so the rider never drifts from the carriage.
- **Walking**: quick acceleration and a short slide-to-stop (neither icy nor instant); less steering in mid-air.
- **Jump**: coyote time (0.11 s after leaving a ledge), jump buffering (0.13 s before landing), variable height (tap = hop, hold = full jump), faster fall than rise (x1.65), terminal fall speed 42 m/s.
- **Slopes and steps**: ground "sticks" when walking down slopes/small drops (no bouncing), steps up to 0.55 m are climbed with a smoothed camera, low objects (benches, crates, curbs) can be walked up onto, and tall solids can be landed on from above.
- **Walls**: moving along a wall slides instead of sticking (the blocked axis loses speed); if you ever end up inside a solid you can walk out instead of being stuck.
- **Falling out of the world**: speed clamp, and a safe respawn at the last solid spot you stood on (with a short banner); bad/NaN positions are also recovered.
- **Flying and bike**: stick/steering input is eased in (momentum) so turning and banking are smooth but still easy to control.
- **Camera**: follows the interpolated player so it stays jitter-free; a tiny dip on hard landings.
- Test helper: add `?qa` to the URL, then `WWEngine.qa.simulate(seconds, fps, {keys})` runs real frames without drawing (used for the 30/120 fps checks).

## Lighting pass (Ralph's look, nicer light)
- **Sun**: warm golden key light (`#ffd29a`) from a lower afternoon angle (about 30 degrees) for longer, friendlier shadows. The sun drawn in the sky now sits in the same direction as the real light.
- **Fill**: soft sky-blue / warm-grass hemisphere light, so shadows are gently blue instead of black.
- **Colour**: output was already sRGB + ACES filmic tone mapping (kept).
- **Shadows**: tuned shadow camera range and bias, and the shadow window snaps to whole shadow-map pixels so shadows do not shimmer when you walk.
- **Fog**: lighter fog whose colour blends toward the sky's horizon haze, so distance fades into the sky.
- **Glow**: the existing subtle bloom is kept (desktop only).
- **Phones**: shadow map 1024 + smaller shadow area, and the post pass is the light version (colour grade + vignette only, no depth sampling). If the frame rate still drops, the adaptive quality lowers resolution, then turns shadows off, then turns post-processing off completely.

## Collision pass (bike / dragon / other vehicles went through walls and props)
What was wrong:
- A lot of solid-looking things had **no collider at all**: only every third tree trunk in the open world was solid, and most lamp posts, rocks, props and many wall/prop pieces inside the 14 Blocky World areas (hundreds per area) were just pictures, so bikes, cars, dragons and walking players passed straight through them. In a scripted test, 97 of 107 bike rides into those missing-collider objects ended up inside them.
- A rider who started inside something (parked next to a new wall, teleport, dismount) was put in "ghost mode" and could then go through everything.
- Vehicles were a single point, so a long bike's nose poked through walls. Flying vehicles had no ceiling/roof check, and platform snapping could pop a rider up through a floor.
- The dino ride crashed the game loop every step (`stompSound` was missing in the original code).

What changed:
- **New `js/colliders.js`**: a small spatial grid (fast even with thousands of colliders) and `augment()`, which finds solid-looking meshes without a collider (trunks, posts, rocks, walls, props, canopies) and adds simple box colliders. The Blocky World areas get the same automatically while they build (`autoSolidify` in `blocky-source.js`). Open world: +1301 colliders (about 110 at ground level, the rest overhead canopy boxes that only matter for flying); the 14 Blocky areas add about 2,200 more.
- **Sub-stepped circle collision** for walking and every ride (1-2 circles sized per vehicle, dragon is larger): pushed out of walls, slides along them, no tunnelling at top speed, and anything that starts or ends up inside a solid is pushed out instead of ghosting.
- **Head-on hit**: a vehicle keeps about a third of its speed (or 70% on a lighter hit) and the camera gets a small bump; glancing hits just slide.
- **Curbs and floors**: vehicles roll up only tiny (0.35 m) curbs, walking keeps 0.55 m; moving up into a roof/bridge/balcony from below stops at the underside, and airborne riders no longer snap up through floors. Stairs still work.
- **Dismount**: you only get off on a free spot nearby; if there is no room you see "No room to get off" and stay on the ride.
- Dino ride error fixed (added the missing `stompSound`).
- Tests (in `tests/`): `ridetest.cjs` (bike/dragon at top speed into hundreds of solids), `zonetest.cjs` (rides and walks into walls/props in every Blocky area), `spawnin.cjs` (spawn/dismount inside solids), `reach.cjs`, `routes.cjs`.

## Merge with Ralph's December update (his `main` merged into this repo)
Ralph's 9 new commits were merged with a real `git merge`, so his history is kept. They add: the unified island (Weird World and Blocky World joined into one island), the new illustrated "peanut island" map with pixel-scalloped coast and labels, upgraded vehicles, the Umbrella Lake pool, and **Courier's Cozy Arcade** (a new building in the starting plaza with arcade machines, a rain wall and a neon sign).
- Two small conflicts: `css/style.css` (kept both Ralph's new map styles and our phone-control styles) and `js/blocky-integration.js` (took Ralph's rewritten island code, then re-applied our `nativeBlocked(x,z,y,radius)` collision radius).
- Our fixes, multiplayer, physics, lighting and collision all still work on the merged island: the automatic collider pass now finds Ralph's new trees, props and arcade pieces too (about 6,900 added automatically), and walking/riding into walls, the arcade and the 14 Blocky areas was re-tested.
- Known, small: one low rock overhang in the Canyon area (head clearance about 1.3 m) can be walked under. It was there before the merge too.

## Teleport to another player + rotation (new)
- **Who's playing** (top-right players button, key `P`): a frosted card with the subtitle "Tap a player to teleport to them". Your row is highlighted with "(you)". Every other online player gets a light-blue **➤ Teleport** pill (the whole row is tappable). Works with mouse, keyboard and phone touch.
- Teleport drops you on a free spot 2.4 to 4.6 m from them (never inside a wall or prop), facing them, gets you off any ride, plays a blue flash and a light ring/beam at both ends, and has a 4 second cooldown ("Wait 3s").
- Synced through the existing Durable Object: your move is sent as a small `tp` message; the other player sees a flash ring and a "Name teleported to you" banner. The worker rate-limits it (1.5 s per player).
- **Rotate button** (phones only, next to fullscreen): goes fullscreen and tries to lock landscape (`screen.orientation.lock`). Where that is not supported (for example iPhone Safari) it shows a friendly "Turn your phone" hint instead.
- **Rotation**: the canvas and camera re-fit on rotate (checked a few times after the rotation settles, plus visual viewport changes). In landscape the joystick and buttons move into compact positions and the top bar tightens so nothing overlaps; portrait is unchanged.
