/* E2 Weird World 3D — 8 Playable Voxel Realms, Landmarks & Mini-Games */
window.WWWorlds = (() => {
  const E = window.WWEntities;

  const REALMS = [
    { id: 'hub',     name: 'Weird World Hub',  sub: 'Floating Castles, Hoverbike Ramp & Dragons', bg: 0x7ec8f7, fog: 0x9bd8fb, track: 'hub',     waterY: -6,  spawn: [0, 1.5, 18] },
    { id: 'town',    name: 'E2 Main Street',   sub: 'Bank, La Oficina, E2 Garden & Sports Cars', bg: 0x6ec3f4, fog: 0x9dd8f8, track: 'town',    waterY: -4,  spawn: [0, 1.5, 22] },
    { id: 'toast',   name: 'Toast Valley',     sub: 'Giant Toaster, Jam River & Flying Toast',   bg: 0xfde68a, fog: 0xfef3c7, track: 'toast',   waterY: -1.5,spawn: [0, 1.5, 16] },
    { id: 'library', name: 'Living Library',   sub: 'Giant Smiling Bookcase & Floating Books',   bg: 0x3b2416, fog: 0x543420, track: 'library', waterY: -20, spawn: [0, 1.5, 18] },
    { id: 'sea',     name: 'Umbrella Sea',     sub: 'Umbrella Boat, Giant Keys & Crab Lighthouse',bg: 0x38bdf8, fog: 0x7dd3fc, track: 'sea',     waterY: 0,   spawn: [0, 2.5, 14] },
    { id: 'gravity', name: 'Gravity Flip Town',sub: 'Red Gravity Button & Walking Houses',       bg: 0x818cf8, fog: 0xa5b4fc, track: 'hub',     waterY: -6,  spawn: [0, 1.5, 16] },
    { id: 'space',   name: 'Space Laundromat', sub: 'Washing Machine Planet & Clothespin Rocket',bg: 0x0f0b29, fog: 0x1e1648, track: 'space',   waterY: -30, spawn: [0, 1.5, 16] },
    { id: 'storm',   name: 'Storm & Jam Peak', sub: 'Storm Cloud Lasso & Spoon Catapult',        bg: 0x60a5fa, fog: 0x93c5fd, track: 'storm',   waterY: -1.5,spawn: [0, 1.5, 16] }
  ];

  function addVoxelTree(group, x, y, z, leafColor = '#22c55e', trunkColor = '#78350f', scale = 1) {
    if(E.referenceTree){E.referenceTree(group,x,y,z,scale);return;}
    const t = new THREE.Group();
    t.add(E.box(0.8, 2.6, 0.8, trunkColor, 0, 1.3, 0));
    t.add(E.box(2.6, 1.6, 2.6, leafColor, 0, 3.0, 0));
    t.add(E.box(1.8, 1.2, 1.8, leafColor, 0, 4.1, 0));
    t.position.set(x, y, z);
    t.scale.setScalar(scale);
    group.add(t);
  }

  function addMushroom(group, x, y, z, capColor = '#be123c', scale = 1) {
    if(E.referenceMushroom){E.referenceMushroom(group,x,y,z,capColor,scale);return;}
    const m = new THREE.Group();
    m.add(E.box(1.1, 3.4, 1.1, '#f5ebe0', 0, 1.7, 0));
    m.add(E.box(3.8, 1.2, 3.8, capColor, 0, 3.7, 0));
    m.add(E.box(2.6, 0.8, 2.6, capColor, 0, 4.5, 0));
    // Glow under cap
    m.add(E.box(2.8, 0.3, 2.8, '#fef08a', 0, 3.0, 0, { emissive: '#fde047', ei: 0.9 }));
    // White spots
    m.add(E.box(0.6, 0.2, 0.6, '#ffffff', 0.9, 4.35, 0.8));
    m.add(E.box(0.5, 0.2, 0.5, '#ffffff', -1.0, 4.35, -0.7));
    m.position.set(x, y, z);
    m.scale.setScalar(scale);
    group.add(m);
  }

  function addBuilding(group, x, y, z, w, h, d, wallColor, roofColor, labelColor = '#facc15') {
    (group.userData.solids ||= []).push({x,z,hw:w/2,hd:d/2,bottom:y,top:y+h});
    const b = new THREE.Group();
    b.add(E.box(w, h, d, wallColor, 0, h / 2, 0));
    b.add(E.box(w + 0.6, 0.8, d + 0.6, roofColor, 0, h + 0.4, 0));
    b.add(E.box(1.4, 2.2, 0.2, '#451a03', 0, 1.1, d / 2 + 0.05));
    b.add(E.box(1.2, 1.2, 0.2, '#7dd3fc', -w * 0.28, h * 0.55, d / 2 + 0.05, { emissive: '#38bdf8', ei: 0.4 }));
    b.add(E.box(1.2, 1.2, 0.2, '#7dd3fc', w * 0.28, h * 0.55, d / 2 + 0.05, { emissive: '#38bdf8', ei: 0.4 }));
    b.add(E.box(w * 0.6, 0.5, 0.25, labelColor, 0, h - 0.6, d / 2 + 0.08));
    b.position.set(x, y, z);
    group.add(b);
  }

  function buildRealm(id) {
    const meta = REALMS.find(r => r.id === id) || REALMS[0];
    const group = new THREE.Group();
    const colliders = []; // { x, z, hw, hd, topY }
    const ramps = [];     // { x, z, hw, hd, startZ, endZ, startY, endY, boost }
    const vehicles = [];  // { mesh, type, x, y, z, ry, speed }
    const npcs = [];      // { mesh, name, charId, x, y, z, lines, questId }
    const interactables = []; // { mesh, x, y, z, r, label, onUse }
    const collectibles = [];  // { mesh, x, y, z, value, collected }
    const animated = [];      // fn(t, dt)
    const dragons = [];       // wild circling dragons

    const addPlat = (x, y, z, w, h, d, topCol, sideCol = '#64748b') => {
      group.add(E.box(w, h - 0.4, d, sideCol, x, y - h / 2 - 0.2, z));
      group.add(E.box(w, 0.45, d, topCol, x, y - 0.22, z));
      colliders.push({ x, z, hw: w / 2, hd: d / 2, topY: y });
    };

    const addCollectible = (x, y, z, color = '#facc15', value = 50) => {
      const m = E.box(0.75, 0.75, 0.75, color, x, y, z, { emissive: color, ei: 1.1 });
      group.add(m);
      collectibles.push({ mesh: m, x, y, z, value, collected: false });
    };

    const addPortal = (x, y, z, targetRealm, label, color = '#38bdf8') => {
      const p = new THREE.Group();
      p.add(E.box(0.4, 3.4, 0.4, '#334155', -1.4, 1.7, 0));
      p.add(E.box(0.4, 3.4, 0.4, '#334155', 1.4, 1.7, 0));
      p.add(E.box(3.2, 0.4, 0.4, '#334155', 0, 3.4, 0));
      const core = E.box(2.4, 2.8, 0.2, color, 0, 1.7, 0, { emissive: color, ei: 1.5, op: 0.72 });
      p.add(core);
      p.position.set(x, y, z);
      group.add(p);
      interactables.push({
        mesh: p, x, y, z, r: 2.8,
        label: 'Enter ' + label,
        onUse: (eng) => eng.switchRealm(targetRealm)
      });
      animated.push((t) => { core.scale.x = 0.92 + Math.sin(t * 4) * 0.06; });
    };

    // ==================== 1. WEIRD WORLD HUB ====================
    if (id === 'hub') {
      // Main green island
      addPlat(0, 0, 0, 54, 8, 54, '#4ade80', '#78716c');
      // Stone brick road
      group.add(E.box(6, 0.12, 46, '#cbd5e1', 0, 0.06, 0));
      // Glowing Cyan Energy Sky-Ramp (from video!) leading up to Sky Castle Island
      const rampY0 = 0.1, rampY1 = 14.2, rampZ0 = 4, rampZ1 = -24;
      const rampLen = Math.hypot(rampZ0 - rampZ1, rampY1 - rampY0);
      const rampAngle = Math.atan2(rampY1 - rampY0, rampZ0 - rampZ1);
      const rampMesh = E.box(4.8, 0.35, rampLen, '#22d3ee', 0, (rampY0 + rampY1) / 2, (rampZ0 + rampZ1) / 2, { emissive: '#06b6d4', ei: 1.6, op: 0.72 });
      rampMesh.rotation.x = rampAngle;
      group.add(rampMesh);
      ramps.push({ x: 0, hw: 2.8, startZ: rampZ0, endZ: rampZ1, startY: rampY0, endY: rampY1, boost: true });

      // Upper Floating Sky Castle Island
      addPlat(0, 14, -40, 34, 6, 30, '#4ade80', '#64748b');
      // Castle + Spinning Windmill
      addBuilding(group, -6, 14, -44, 10, 8, 8, '#e2e8f0', '#2563eb', '#facc15');
      const millBlades = new THREE.Group();
      millBlades.position.set(8, 22, -39.5);
      millBlades.add(E.box(8.5, 0.9, 0.25, '#fef3c7', 0, 0, 0));
      millBlades.add(E.box(0.9, 8.5, 0.25, '#fef3c7', 0, 0, 0));
      addBuilding(group, 8, 14, -44, 5.5, 9, 5.5, '#f5ebe0', '#b45309');
      group.add(millBlades);
      animated.push((_, dt) => { millBlades.rotation.z += dt * 1.1; });

      // Waterfall off the floating island
      const wf = E.box(4, 18, 1.2, '#38bdf8', -10, 5, -24.5, { emissive: '#0284c7', ei: 0.6, op: 0.8 });
      group.add(wf);

      // Giant glowing mushrooms & voxel trees
      addMushroom(group, -15, 0, 6, '#be123c', 1.2);
      addMushroom(group, 16, 0, -4, '#9333ea', 1.35);
      addMushroom(group, -17, 0, -14, '#db2777', 1.0);
      addVoxelTree(group, 14, 0, 14, '#22c55e');
      addVoxelTree(group, -16, 0, 16, '#4ade80');

      // Vehicles from the video: Hoverbike, Blue Scooter & Rideable Dragon
      const bike = E.createHoverbike();
      bike.position.set(0, 0, 17.5);
      group.add(bike);
      vehicles.push({ mesh: bike, type: 'hoverbike', x: 0, y: 0, z: 17.5, ry: Math.PI, speed: 0, maxSpeed: 26 });

      const scooter = E.createScooter();
      scooter.position.set(7, 0, 10);
      group.add(scooter);
      vehicles.push({ mesh: scooter, type: 'scooter', x: 7, y: 0, z: 10, ry: -0.6, speed: 0, maxSpeed: 16 });

      const rideDragon = E.createDragon(2.0125, '#2dd4bf', '#c084fc');
      rideDragon.position.set(-9, 0, 12);
      group.add(rideDragon);
      vehicles.push({ mesh: rideDragon, type: 'dragon', x: -9, y: 0, z: 12, ry: 0.4, speed: 0, maxSpeed: 24, canFly: true });

      // Wild flying dragons circling the sky
      for (let i = 0; i < 2; i++) {
        const wd = E.createDragon(1.3, i === 0 ? '#2dd4bf' : '#38bdf8', '#c084fc');
        group.add(wd);
        dragons.push({ mesh: wd, radius: 22 + i * 8, height: 18 + i * 5, speed: 0.45 + i * 0.15, phase: i * Math.PI });
      }

      // NPCs
      const kai = E.createCharacter('hero');
      kai.position.set(4, 0, 14);
      group.add(kai);
      npcs.push({ mesh: kai, charId: 'hero', name: 'Kai', x: 4, y: 0, z: 14, lines: [
        'Welcome to Weird World 3D! Hop on the Cyan Hoverbike with E and boost up the Glowing Sky Ramp!',
        'You can also ride the Teal Dragon and fly straight to the Sky Castle!'
      ], questId: 'ride_bike' });

      // Portals to other Weird World realms
      addPortal(-20, 0, 0, 'town', 'E2 Main Street', '#38bdf8');
      addPortal(20, 0, 0, 'toast', 'Toast Valley', '#facc15');
      addPortal(-20, 0, -18, 'library', 'Living Library', '#c084fc');
      addPortal(20, 0, -18, 'sea', 'Umbrella Sea', '#22d3ee');
      addPortal(-10, 14, -49, 'space', 'Space Laundromat', '#818cf8');
      addPortal(10, 14, -49, 'gravity', 'Gravity Flip Town', '#f472b6');

      // Collectibles
      addCollectible(0, 15.2, -30, '#38bdf8', 100);
      addCollectible(-12, 1.2, 4, '#facc15', 50);
      addCollectible(12, 1.2, -8, '#facc15', 50);
    }

    // ==================== 2. E2 MAIN STREET ====================
    else if (id === 'town') {
      addPlat(0, 0, 0, 62, 6, 52, '#65a30d', '#78716c');
      group.add(E.box(56, 0.12, 10, '#475569', 0, 0.06, 8)); // road
      group.add(E.box(56, 0.14, 0.4, '#facc15', 0, 0.08, 8)); // center line

      addBuilding(group, -18, 0, -8, 10, 7, 9, '#fef3c7', '#b45309', '#facc15'); // BANK
      addBuilding(group, 0, 0, -8, 12, 7, 9, '#e0f2fe', '#0284c7', '#38bdf8');  // LA OFICINA
      addBuilding(group, 18, 0, -8, 10, 6.5, 9, '#dcfce7', '#15803d', '#4ade80'); // E2 GARDEN
      addVoxelTree(group, -24, 0, 18, '#22c55e');
      addVoxelTree(group, 24, 0, 18, '#22c55e');

      const car = E.createCar('#ef4444');
      car.position.set(-8, 0, 8);
      car.rotation.y = Math.PI / 2;
      group.add(car);
      vehicles.push({ mesh: car, type: 'car', x: -8, y: 0, z: 8, ry: Math.PI / 2, speed: 0, maxSpeed: 22 });

      const mike = E.createCharacter('mike');
      mike.position.set(0, 0, 1);
      group.add(mike);
      npcs.push({ mesh: mike, charId: 'mike', name: 'Mike', x: 0, y: 0, z: 1, lines: [
        'Hi! I am Mike. I mostly live in La Oficina — come by any time!',
        'Try driving the red voxel sports car down E2 Main Street!'
      ] });

      const glove = E.createCharacter('glove');
      glove.position.set(14, 0, 2);
      group.add(glove);
      npcs.push({ mesh: glove, charId: 'glove', name: 'G Love', x: 14, y: 0, z: 2, lines: [
        'E2 Radio is spinning live island beats! Open your profile menu anytime to toggle sound.'
      ] });

      addPortal(-24, 0, 0, 'hub', 'Weird World Hub', '#4ade80');
      addPortal(24, 0, 0, 'storm', 'Storm & Jam Peak', '#f43f5e');
      addCollectible(0, 1.2, 16, '#facc15', 75);
    }

    // ==================== 3. TOAST VALLEY ====================
    else if (id === 'toast') {
      addPlat(0, 0, 0, 54, 6, 54, '#fde047', '#ca8a04');
      // Strawberry Jam River
      group.add(E.box(54, 0.25, 10, '#e11d48', 0, 0.05, -2, { emissive: '#be123c', ei: 0.4, op: 0.88 }));
      group.add(E.box(8, 0.35, 12, '#d97706', 0, 0.18, -2)); // Toast bridge

      // Giant Cyan Toaster
      const toaster = new THREE.Group();
      toaster.add(E.box(8, 6.5, 6, '#14b8a6', 0, 3.25, 0));
      toaster.add(E.box(5.8, 0.6, 1.6, '#1e293b', 0, 6.6, -1.2));
      toaster.add(E.box(5.8, 0.6, 1.6, '#1e293b', 0, 6.6, 1.2));
      toaster.add(E.box(4.8, 3.2, 0.8, '#fde68a', 0, 7.6, 0));
      toaster.position.set(-14, 0, -14);
      group.add(toaster);

      // Giant Jam Jar
      group.add(E.box(5, 6, 5, '#be123c', 15, 3, -14, { op: 0.9 }));
      group.add(E.box(5.4, 1.1, 5.4, '#f8fafc', 15, 6.4, -14));

      // Rideable Flying Toast
      const toast = E.createToastMount();
      toast.position.set(0, 0.2, 10);
      group.add(toast);
      vehicles.push({ mesh: toast, type: 'toast', x: 0, y: 0.2, z: 10, ry: Math.PI, speed: 0, maxSpeed: 21, canFly: true });

      addPortal(0, 0, -22, 'hub', 'Weird World Hub', '#38bdf8');
      addCollectible(-14, 9.8, -14, '#facc15', 100);
      addCollectible(15, 7.8, -14, '#f43f5e', 100);
    }

    // ==================== 4. LIVING LIBRARY ====================
    else if (id === 'library') {
      addPlat(0, 0, 0, 50, 6, 50, '#78350f', '#451a03');
      // Giant Smiling Bookcase
      const bc = E.createLivingLibrary();
      bc.position.set(0, 0, -18);
      group.add(bc);

      for(const x of [-16,16])(group.userData.solids ||= []).push({x,z:0,hw:1.5,hd:12,bottom:0,top:12.5});
      (group.userData.solids ||= []).push({x:-11,z:11,hw:2.4,hd:1.2,bottom:0,top:2.13});
      // Floating Magic Book Stairs
      const colors = ['#dc2626', '#16a34a', '#9333ea', '#2563eb', '#eab308'];
      for (let i = 0; i < 8; i++) {
        const bx = -4 + i * 1.4;
        const by = 1.2 + i * 1.15;
        const bz = 4 - i * 2.2;
        addPlat(bx, by, bz, 3.4, 0.7, 2.6, colors[i % colors.length], '#f8fafc');
        group.add(E.box(.18,.66,2.66,'#b28b48',bx-1.68,by-.35,bz));
        for(let line=0;line<3;line++)group.add(E.box(3.05,.025,.025,'#b9ad8c',bx+.08,by-.22-line*.12,bz+1.31));
        for(const side of [-1,1])group.add(E.box(.3,.025,.3,'#e8c66c',bx+side*1.35,by+.012,bz+.98));
      }
      addCollectible(5.8, 10.4, -11.4, '#facc15', 150);

      const rauru = E.createCharacter('rauru');
      rauru.position.set(-7, 0, 8);
      group.add(rauru);
      npcs.push({ mesh: rauru, charId: 'rauru', name: 'Sage Rauru', x: -7, y: 0, z: 8, lines: [
        'The Living Library holds floating stories. Climb the Magic Book Stairs to claim the Golden Tome!'
      ] });

      addPortal(0, 0, 21, 'hub', 'Weird World Hub', '#38bdf8');
    }

    // ==================== 5. UMBRELLA SEA ====================
    else if (id === 'sea') {
      // Timber Pool Coping Rim around Umbrella Lake
      for (const s of [-1, 1]) {
        group.add(E.box(40, 0.45, 1.2, '#b48a5a', 0, 0.15, s * 19.6));
        group.add(E.box(1.2, 0.45, 40, '#b48a5a', s * 19.6, 0.15, 0));
      }
      // Wooden Pier Dock with planks, pilings & warm lanterns
      addPlat(0, 1.5, 14, 10, .45, 10, '#b18a59', '#775638');
      for (let px = -4; px <= 4; px += 1.6) group.add(E.box(1.3, 0.1, 9.6, '#d69e66', px, 1.54, 14));
      for (const lx of [-4.6, 4.6]) {
        group.add(E.box(0.45, 2.4, 0.45, '#593722', lx, 1.5, 9.5));
        group.add(E.box(0.55, 0.6, 0.55, '#fef08a', lx, 2.85, 9.5, { emissive: '#facc15', ei: 1.4 }));
      }
      // Crab-Shoe Lighthouse Island
      addPlat(0, 1.5, -20, 16, 4, 16, '#84cc16', '#64748b');
      addBuilding(group, 0, 1.5, -22, 5, 10, 5, '#f8fafc', '#dc2626', '#facc15');
      // Rotating Lighthouse Beacon
      const beacon = new THREE.Group();
      beacon.position.set(0, 11.8, -22);
      beacon.add(E.box(2.2, 1.4, 2.2, '#fef08a', 0, 0, 0, { emissive: '#fde047', ei: 2.0 }));
      beacon.add(E.box(1.0, 0.6, 9.0, '#fef9c3', 0, 0, 4.5, { emissive: '#fde047', ei: 1.2, op: 0.35 }));
      group.add(beacon);
      animated.push((_, dt) => { beacon.rotation.y += dt * 1.4; });
      // Giant Crab on lighthouse
      group.add(E.box(3.5, 1.5, 2.5, '#f97316', 0, 13.5, -22));

      // Floating Giant Purple Button, Golden Key, Yellow Duck & Lily Pads
      const button=E.createLagoonButton();button.position.set(-12,.2,0);group.add(button);
      const key=E.createLagoonKey();key.position.set(11,.2,-3);group.add(key);
      const duck=E.createLagoonDuck();duck.position.set(12,.1,9);group.add(duck);
      for (const [lx, lz] of [[-7, 7], [-14, -10], [6, -12], [14, 2]]) {
        group.add(E.box(1.8, 0.12, 1.8, '#22c55e', lx, 0.06, lz));
      }
      animated.push((t) => { duck.position.y = 0.1 + Math.sin(t * 2.4) * 0.1; });

      // Rideable Red Umbrella Boat
      const boat = E.createUmbrellaBoat();
      boat.position.set(0, 0.1, 6);
      group.add(boat);
      vehicles.push({ mesh: boat, type: 'boat', x: 0, y: 0.1, z: 6, ry: Math.PI, speed: 0, maxSpeed: 18, isBoat: true });

      addPortal(0, 1.5, 17, 'hub', 'Weird World Hub', '#38bdf8');
      addCollectible(0, 2.8, -14, '#facc15', 120);
    }

    // ==================== 6. GRAVITY FLIP TOWN ====================
    else if (id === 'gravity') {
      addPlat(0, 0, 0, 48, 6, 48, '#4ade80', '#64748b');
      // Upside-down floating town above!
      const skyTown = new THREE.Group();
      skyTown.add(E.box(36, 3, 36, '#4ade80', 0, 22, 0));
      addBuilding(skyTown, -8, 14, -4, 6, 6, 6, '#fef3c7', '#ef4444');
      addBuilding(skyTown, 8, 14, 4, 6, 6, 6, '#e0f2fe', '#3b82f6');
      group.add(skyTown);

      // Red Gravity Flip Button
      const btnPed = new THREE.Group();
      btnPed.add(E.box(3.2, 1.2, 3.2, '#facc15', 0, 0.6, 0));
      const redBtn = E.box(2.2, 0.7, 2.2, '#ef4444', 0, 1.45, 0, { emissive: '#dc2626', ei: 1.2 });
      btnPed.add(redBtn);
      btnPed.position.set(0, 0, 0);
      group.add(btnPed);
      interactables.push({
        mesh: btnPed, x: 0, y: 0, z: 0, r: 3.2,
        label: 'Press GRAVITY FLIP!',
        onUse: (eng) => eng.toggleGravityFlip()
      });

      // Rideable chicken-leg house with a balcony and animated feet.
      for (const [hx, hz] of [[-13, -10], [13, 8]]) {
        const house = new THREE.Group();
        house.add(E.box(4.5, 3.8, 4.5, '#fef3c7', 0, 4.5, 0));
        for(let i=0;i<5;i++)house.add(E.box(5.6-i*.85,.4,5.6,'#b94e45',0,6.6+i*.35,0));
        house.add(E.box(0.7, 2.6, 0.7, '#f59e0b', -1.2, 1.3, 0));
        house.add(E.box(0.7, 2.6, 0.7, '#f59e0b', 1.2, 1.3, 0));
        house.position.set(hx, 0, hz);
        group.add(house);
        house.add(E.box(5,.25,2,'#b28b57',0,4.2,3));
        for(const x of [-2.2,2.2]){house.add(E.box(.15,1,.15,'#78563b',x,4.8,3.7));house.add(E.box(.16,.13,1.8,'#ae874e',x,5.3,3));}
        house.add(E.box(1.2,1.4,.1,'#ffda87',-1.2,4.8,2.3));house.add(E.box(1.2,1.4,.1,'#ffda87',1.2,4.8,2.3));
        for(const side of [-1,1])house.add(E.box(1.3,.3,1.8,'#f8c85a',side*1.2,.15,.5));
        if(hx<0){const seatPoint=new THREE.Object3D();seatPoint.position.set(0,9.1,0);house.add(seatPoint);house.add(E.box(3.3,.22,3.3,'#bc985f',0,8.25,0));for(const x of [-1.5,1.5]){house.add(E.box(.12,.8,3.1,'#765739',x,8.7,0));}house.add(E.box(1,.6,.12,'#705c45',0,8.8,.7));house.userData={seatPoint,seatY:9.1};vehicles.push({mesh:house,type:'walkinghouse',x:hx,y:0,z:hz,ry:0,maxSpeed:8});}
        animated.push(t=>{house.children[6].rotation.x=Math.sin(t*3)*.25;house.children[7].rotation.x=-Math.sin(t*3)*.25;});
      }

      addPortal(0, 0, 20, 'hub', 'Weird World Hub', '#38bdf8');
      addCollectible(0, 3.5, 0, '#f472b6', 100);
    }

    // ==================== 7. SPACE LAUNDROMAT ====================
    else if (id === 'space') {
      addPlat(0, 0, 0, 34, 5, 34, '#94a3b8', '#475569'); // Moon Crater Base
      // Giant Washing Machine
      const wm = new THREE.Group();
      wm.add(E.box(10, 12, 8, '#e2e8f0', 0, 6, 0));
      wm.add(E.box(6.4, 6.4, 1.2, '#38bdf8', 0, 6, 3.9, { emissive: '#0ea5e9', ei: 1.5, op: 0.8 }));
      wm.position.set(0, 0, -14);
      group.add(wm);

      // Clothesline with floating voxel socks
      group.add(E.box(30, 0.15, 0.15, '#f8fafc', 0, 7, 2));
      const sockColors = ['#ef4444', '#38bdf8', '#facc15', '#22c55e', '#a855f7'];
      sockColors.forEach((sc, i) => {
        group.add(E.box(1.1, 2.2, 0.6, sc, -10 + i * 5, 5.6, 2));
      });

      // Clothespin Rocket Mount
      const pin = new THREE.Group();
      pin.add(E.box(1.2, 0.9, 3.4, '#d97706', 0, 0.7, 0));
      pin.add(E.box(1.4, 0.5, 0.8, '#94a3b8', 0, 0.7, 0));
      pin.userData = { type: 'clothespin', seatY: 1.2 };
      pin.position.set(0, 0, 8);
      group.add(pin);
      vehicles.push({ mesh: pin, type: 'clothespin', x: 0, y: 0, z: 8, ry: Math.PI, speed: 0, maxSpeed: 24, canFly: true });

      addPortal(0, 0, 14, 'hub', 'Weird World Hub', '#38bdf8');
      addCollectible(0, 8, 2, '#facc15', 150);
    }

    // ==================== 8. STORM ORCHARD & JAM CATAPULT ====================
    else if (id === 'storm') {
      addPlat(0, 0, 0, 52, 6, 52, '#4ade80', '#78716c');
      // Apple Orchard
      for (const [tx, tz] of [[-14, -10], [-14, 4], [14, -10], [14, 4]]) {
        addVoxelTree(group, tx, 0, tz, '#16a34a');
      }

      // Rideable Grumpy Storm Cloud
      const cloud = E.createStormCloud();
      cloud.position.set(-8, 0.5, 8);
      group.add(cloud);
      vehicles.push({ mesh: cloud, type: 'cloud', x: -8, y: 0.5, z: 8, ry: 0, speed: 0, maxSpeed: 22, canFly: true });

      // Giant Silver Jam Spoon Catapult
      const spoon = new THREE.Group();
      spoon.add(E.box(1.2, 0.4, 7, '#cbd5e1', 0, 0.6, 0, { metal: 0.7, rough: 0.2 }));
      spoon.add(E.box(3.4, 0.6, 3.4, '#e2e8f0', 0, 0.7, -3.5, { metal: 0.7, rough: 0.2 }));
      spoon.position.set(8, 0, -4);
      group.add(spoon);
      interactables.push({
        mesh: spoon, x: 8, y: 0, z: -7.5, r: 3.2,
        label: 'Launch on Jam Spoon Catapult!',
        onUse: (eng) => eng.launchCatapult()
      });

      addPortal(0, 0, 21, 'hub', 'Weird World Hub', '#38bdf8');
      addCollectible(8, 12, -4, '#f43f5e', 150);
    }

    return { meta, group, colliders, ramps, vehicles, npcs, interactables, collectibles, animated, dragons };
  }

  return { REALMS, buildRealm };
})();
