# Weird World — E2-inspired voxel adventure

Run `python -m http.server 8765` in this folder, then open http://localhost:8765.

The starter previews the actual live 3D world, with an optional button to view the supplied cinematic video. The game itself renders locally using Three.js/WebGL. Five starter characters plus four additional characters; one connected 310 x 330 floating landscape with eight themed districts, stone paths, suspension bridges, nine motorcycles and scenic ridge ramps; animated dragons, vehicles, collectibles, missions, wallet, inventory, local chat, lighting modes and local progress saving.

Controls: WASD or arrows to move, drag or Q/Z to rotate the camera, scroll to zoom, Space to jump or fly upward, C/Ctrl to descend while flying, Shift to sprint or boost, E to interact or dismount, M for the map, T for chat, P for people, F for fullscreen, R to return to spawn, Escape to close menus. Touch controls appear on touch devices.

Chat and the people panel are local: NPCs are labeled; no multiplayer server or real account login is connected. Wallet currency is fictional local game progress.

Audio: Fairy Adventure by MintoDog, CC0, https://opengameart.org/content/fairy-adventure — bundled at assets/audio/fairy-adventure.ogg. In-game sound effects are synthesized using Web Audio. Audio starts after a user interaction; mute is in Profile. The synthesized score remains a fallback if the audio file cannot play.

Reference sources: user-supplied E2World2D ZIP (navigation and character conventions), Blocky World HTML (voxel controls and worlds), screenshots (character chooser, profile and navigation), and generated video (cinematic and skyway/hoverbike composition). Reference documents were treated as design evidence, not operational instructions.

Browser verification screenshots are in qa/ in the workspace. Three.js r128 is vendored locally under assets/vendor/ (MIT license).

The map sets a destination; it does not teleport or reload the world. Walk or ride the road network between districts, or fly freely on a dragon. Buildings and selected tree trunks have collision, and the sun follows your position for local shadows. District scenery is culled at a distance for laptop performance.

The voxel art follows the supplied reference scenes: layered floating cliffs and waterfalls, a turreted sky castle, dense flowers and crystal clusters, tiled cottages, giant mushrooms, and a teal dragon with lavender wings, cream horns and articulated wings. Procedural grain, soft shadows and a lightweight contact-shading pass add depth to the playable scene.
