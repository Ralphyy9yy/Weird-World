/* E2 Weird World 3D — 8 Playable Voxel Realms, Landmarks & Mini-Games */
window.WWWorlds = (() => {
  const E = window.WWEntities;

  const REALMS = [
    { id: 'hub',     name: 'Weird World Hub',  sub: 'Floating Castles, Hoverbike Ramp & Dragons', bg: 0x7ec8f7, fog: 0x9bd8fb, track: 'hub',     waterY: -6,  spawn: [0, 1.5, 18] },
    { id: 'town',    name: 'E2 Main Street',   sub: 'Walk-in shops, La Oficina, E2 Garden & sports cars', bg: 0x6ec3f4, fog: 0x9dd8f8, track: 'town',    waterY: -4,  spawn: [0, 1.5, 8] },
    { id: 'toast',   name: 'Toast Valley',     sub: 'Giant Toaster, Jam River & Flying Toast',   bg: 0xfde68a, fog: 0xfef3c7, track: 'toast',   waterY: -1.5,spawn: [0, 1.5, 16] },
    { id: 'library', name: 'Living Library',   sub: 'Giant Smiling Bookcase & Floating Books',   bg: 0x3b2416, fog: 0x543420, track: 'library', waterY: -20, spawn: [0, 1.5, 18] },
    { id: 'sea',     name: 'Umbrella Sea',     sub: 'Umbrella Boat, Giant Keys & Crab Lighthouse',bg: 0x38bdf8, fog: 0x7dd3fc, track: 'sea',     waterY: 0,   spawn: [0, 2.5, 14] },
    { id: 'gravity', name: 'Gravity Flip Town',sub: 'Red Gravity Button & Walking Houses',       bg: 0x818cf8, fog: 0xa5b4fc, track: 'hub',     waterY: -6,  spawn: [0, 1.5, 16] },
    { id: 'space',   name: 'Space Laundromat', sub: 'Washing Machine Planet & Clothespin Rocket',bg: 0x0f0b29, fog: 0x1e1648, track: 'space',   waterY: -30, spawn: [0, 1.5, 16] },
    { id: 'storm',   name: 'Storm & Jam Peak', sub: 'Storm Cloud Lasso & Spoon Catapult',        bg: 0x60a5fa, fog: 0x93c5fd, track: 'storm',   waterY: -1.5,spawn: [0, 1.5, 16] }
  ];

  // Small self-contained toast so every prop inside a building can answer when you press E.
  let toastEl = null, toastTimer = 0;
  function say(msg) {
    if (typeof msg === 'function') msg = msg();
    try {
      if (!toastEl) {
        toastEl = document.createElement('div');
        toastEl.style.cssText = 'position:fixed;left:50%;bottom:18%;transform:translateX(-50%);max-width:80vw;padding:10px 18px;border-radius:12px;background:rgba(20,24,34,.92);color:#fff;font:600 15px Arial,sans-serif;z-index:99999;pointer-events:none;text-align:center;transition:opacity .25s;opacity:0;box-shadow:0 4px 18px rgba(0,0,0,.4)';
        document.body.appendChild(toastEl);
      }
      toastEl.textContent = msg; toastEl.style.opacity = '1';
      clearTimeout(toastTimer); toastTimer = setTimeout(() => { toastEl.style.opacity = '0'; }, 3200);
    } catch (e) { console.log(msg); }
  }
  const pickOne = list => () => list[Math.random() * list.length | 0];

  // ---------- Cut-away: when you walk into a building its front/side walls vanish (cleanly, no dithering) ----------
  // so the camera can look straight in at your character. Walls keep colliding; they just stop being drawn.
  let cutVenues = [];
  const _dir = new THREE.Vector3();
  function registerCutaway(root, x, y, z, w, d) {
    const walls = []; root.traverse(o => { if (o.isMesh && o.userData.fade) walls.push(o); });
    cutVenues.push({ walls, x, y, z, hw: w / 2, hd: d / 2, inside: false });
  }
  function updateCutaway(camera) {
    if (!camera || !cutVenues.length) return;
    camera.getWorldDirection(_dir);
    const cp = camera.position;
    for (const v of cutVenues) {
      // The third-person camera looks at the player, so where its view ray meets the floor is where you stand.
      let px = cp.x, pz = cp.z;
      if (_dir.y < -0.05) { const t = Math.min(30, (v.y + 1.2 - cp.y) / _dir.y); if (t > 0) { px = cp.x + _dir.x * t; pz = cp.z + _dir.z * t; } }
      const m = v.inside ? 1.2 : -0.1; // hysteresis so walls don't flicker at the doorway
      const near = (X, Z) => Math.abs(X - v.x) < v.hw + m && Math.abs(Z - v.z) < v.hd + m;
      const inside = near(px, pz) || (Math.abs(cp.y - v.y) < 14 && near(cp.x, cp.z));
      if (inside !== v.inside) { v.inside = inside; for (const o of v.walls) o.visible = !inside; }
    }
  }
  if (THREE.WebGLRenderer && !THREE.WebGLRenderer.prototype.__wwCutaway) {
    const origRender = THREE.WebGLRenderer.prototype.render;
    THREE.WebGLRenderer.prototype.render = function (scene, camera) { try { updateCutaway(camera); } catch (e) {} return origRender.call(this, scene, camera); };
    THREE.WebGLRenderer.prototype.__wwCutaway = true;
  }

  // ---------- Proper shop signs: a framed board with an icon and the name sized to fit ----------
  const shadeHex = (hex, k) => '#' + [1, 3, 5].map(i => Math.max(0, Math.min(255, Math.round(parseInt(hex.substr(i, 2), 16) * k))).toString(16).padStart(2, '0')).join('');
  const SIGN_ICONS = { bank: '🏦', office: '💼', garden: '🌿', arcade: '🕹️', cinema: '🎬', gym: '🏋️', grocery: '🛒', dhaba: '🍛', 'kain-tayo': '🍲', customs: '📦', radio: '📻', coffee: '☕', clothes: '👕', castle: '🏰', windmill: '🌾', lighthouse: '🔦' };
  function makeSign(text, icon, base, trim, sw, sh) {
    const c = document.createElement('canvas'); c.width = 1024; c.height = Math.max(128, Math.round(1024 * sh / sw));
    const g = c.getContext('2d'), W = c.width, H = c.height;
    const grad = g.createLinearGradient(0, 0, 0, H); grad.addColorStop(0, shadeHex(base, .75)); grad.addColorStop(1, shadeHex(base, .45));
    g.fillStyle = grad; g.fillRect(0, 0, W, H);
    g.strokeStyle = trim; g.lineWidth = H * .07; g.strokeRect(H * .07, H * .07, W - H * .14, H - H * .14);
    g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 3; g.strokeRect(H * .17, H * .17, W - H * .34, H - H * .34);
    let left = H * .22;
    if (icon) { g.font = Math.round(H * .56) + 'px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText(icon, left, H * .54); left += H * .78; }
    const avail = W - left - H * .26; let fs = H * .5;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    do { g.font = '800 ' + fs + 'px Georgia,"Times New Roman",serif'; fs -= 3; } while (g.measureText(text).width > avail && fs > 20);
    g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 6; g.shadowOffsetY = 3; g.fillStyle = '#fff3d0';
    g.fillText(text, left + avail / 2, H * .54);
    const tex = new THREE.CanvasTexture(c); tex.encoding = THREE.sRGBEncoding; tex.anisotropy = 4;
    return new THREE.Mesh(new THREE.PlaneGeometry(sw, sh), new THREE.MeshBasicMaterial({ map: tex }));
  }

  function addVoxelTree(group, x, y, z, leafColor = '#22c55e', trunkColor = '#78350f', scale = 1) {
    (group.userData.solids ||= []).push({ x, z, hw: 0.65 * scale, hd: 0.65 * scale, bottom: y, top: y + 5.2 * scale });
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

  // Hollow, walk-in building: doorway on the +z side, solid walls with a gap, open top, props inside.
  function addBuilding(group, x, y, z, w, h, d, wallColor, roofColor, labelColor = '#facc15', opts = {}) {
    const solids = (group.userData.solids ||= []);
    const b = new THREE.Group(), T = 0.4, doorW = 2.3, doorH = 3.1;
    const wall = (ww, hh, dd, px, py, pz, fade = true, color = wallColor) => {
      const m = E.box(ww, hh, dd, color, px, py, pz); m.userData.fade = fade; b.add(m);
      solids.push({ x: x + px, z: z + pz, hw: ww / 2, hd: dd / 2, bottom: y + py - hh / 2, top: y + py + hh / 2 });
    };
    const sideW = (w - doorW) / 2;
    wall(w, h, T, 0, h / 2, -d / 2 + T / 2, false);                    // back wall stays solid
    wall(T, h, d, -w / 2 + T / 2, h / 2, 0);                            // side walls
    wall(T, h, d, w / 2 - T / 2, h / 2, 0);
    wall(sideW, h, T, -(doorW + sideW) / 2, h / 2, d / 2 - T / 2);      // front, either side of the door
    wall(sideW, h, T, (doorW + sideW) / 2, h / 2, d / 2 - T / 2);
    wall(doorW, h - doorH, T, 0, h - (h - doorH) / 2, d / 2 - T / 2);   // lintel above the door
    b.add(E.box(w - T, 0.1, d - T, '#d8c7a1', 0, 0.05, 0));             // floor
    b.add(E.box(doorW + 0.3, 0.12, 0.7, '#9b7650', 0, 0.06, d / 2 + 0.3)); // doorstep
    for (const sd of [-1, 1]) b.add(E.box(0.16, doorH, 0.2, '#451a03', sd * doorW / 2, doorH / 2, d / 2 + 0.02)); // door frame
    // open-top roof rim so the camera can see in
    b.add(E.box(w + 0.6, 0.5, 0.5, roofColor, 0, h + 0.25, d / 2));
    b.add(E.box(w + 0.6, 0.5, 0.5, roofColor, 0, h + 0.25, -d / 2));
    b.add(E.box(0.5, 0.5, d + 0.6, roofColor, -w / 2, h + 0.25, 0));
    b.add(E.box(0.5, 0.5, d + 0.6, roofColor, w / 2, h + 0.25, 0));
    const wx = doorW / 2 + sideW / 2;
    for (const sd of [-1, 1]) b.add(E.box(1.1, 1.1, 0.12, '#7dd3fc', sd * wx, h * 0.55, d / 2 + 0.03, { emissive: '#38bdf8', ei: 0.4 }));
    {
      const sw = Math.min(w * 0.72, 6), sh = 1.05, sy = h - 1.0;
      b.add(E.box(sw + 0.35, sh + 0.35, 0.2, '#3b2a1c', 0, sy, d / 2 + 0.1));
      const sg = makeSign(opts.name || 'BUILDING', SIGN_ICONS[opts.icon], roofColor, labelColor, sw, sh);
      sg.position.set(0, sy, d / 2 + 0.215); b.add(sg);
    }
    b.add(E.box(0.5, 0.5, 0.5, '#ffe5a3', 0, h - 0.7, 0, { emissive: '#ffd26a', ei: 0.8 })); // lantern
    // interior props, one per interactive spot (dx/dz are relative to the building centre)
    for (const sp of opts.spots || []) {
      b.add(E.box(1.1, 0.8, 0.9, sp.color || '#8a5a32', sp.dx, 0.5, sp.dz));
      b.add(E.box(1.18, 0.14, 0.98, '#e4b961', sp.dx, 0.95, sp.dz));
      if (sp.top) b.add(E.box(0.5, 0.5, 0.5, sp.top, sp.dx, 1.35, sp.dz, { emissive: sp.top, ei: 0.35 }));
    }
    b.position.set(x, y, z);
    b.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });
    group.add(b);
    registerCutaway(b, x, y, z, w, d);
  }

  // Open-front E2 shop shells: players walk through the framed doorway and use the counter inside.
  function addTownVenue(group, x, y, z, w, d, id, name, wallColor, roof, front = 1) {
    const h = 5.2, doorW = 1.9, wallT = .34, solids = (group.userData.solids ||= []);
    const venue = new THREE.Group();
    const drawWall = (ww, hh, dd, px, py, pz, fade = true, color = wallColor) => {
      const mesh = E.box(ww, hh, dd, color, px, py, pz);mesh.userData.townWall=true;mesh.userData.fade=fade;venue.add(mesh);
      solids.push({ x: x + px, z: z + pz, hw: ww / 2, hd: dd / 2, bottom: y + py - hh / 2, top: y + py + hh / 2 });
    };
    // A raised stone sill and tiled floor make the threshold legible without blocking entry.
    venue.add(E.box(w + .55, .24, d + .55, '#9b7650', 0, .12, 0));
    venue.add(E.box(w - .35, .15, d - .35, '#d8c7a1', 0, .22, 0));
    drawWall(w, h, wallT, 0, h / 2, -front * (d / 2 - wallT / 2), false);
    drawWall(wallT, h, d, -w / 2 + wallT / 2, h / 2, 0);
    drawWall(wallT, h, d, w / 2 - wallT / 2, h / 2, 0);
    const sideW = (w - doorW) / 2;
    drawWall(sideW, h, wallT, -(doorW + sideW) / 2, h / 2, front * (d / 2 - wallT / 2));
    drawWall(sideW, h, wallT, (doorW + sideW) / 2, h / 2, front * (d / 2 - wallT / 2));
    drawWall(doorW, h - 2.35, wallT, 0, h - (h - 2.35) / 2, front * (d / 2 - wallT / 2));

    // Timber door frame, open double doors, striped awning and a shallow roof rim keep the interior visible.
    const doorZ = front * (d / 2 + .035);
    venue.add(E.box(.14, 2.45, .18, '#68452c', -doorW / 2, 1.22, doorZ));
    venue.add(E.box(.14, 2.45, .18, '#68452c', doorW / 2, 1.22, doorZ));
    venue.add(E.box(doorW + .24, .16, .2, roof, 0, 2.48, doorZ));
    venue.add(E.box(w + .38, .32, .38, roof, 0, h + .05, front * d / 2));
    venue.add(E.box(w + .38, .32, .38, roof, 0, h + .05, -front * d / 2));
    venue.add(E.box(.38, .32, d + .38, roof, -w / 2, h + .05, 0));
    venue.add(E.box(.38, .32, d + .38, roof, w / 2, h + .05, 0));
    venue.add(E.box(w + .1, .12, .16, '#f6e6bd', 0, h - .18, front * (d / 2 + .08)));
    // Bright windows flanking the entrance.
    for (const side of [-1, 1]) {
      venue.add(E.box(1.65, 1.65, .09, '#90d5e8', side * (w * .30), 2.3, front * (d / 2 + .025), { emissive: '#38bdf8', ei: .22, op: .82 }));
      venue.add(E.box(1.78, .10, .13, '#f7e4bd', side * (w * .30), 2.3, front * (d / 2 + .10)));
      venue.add(E.box(.10, 1.78, .13, '#f7e4bd', side * (w * .30), 2.3, front * (d / 2 + .10)));
    }
    // Framed facade sign above the doorway and windows (a real board, not a floating sprite).
    {
      const sw = Math.min(w - 1.2, 6.6), sh = 1.15, sy = 4.2, sz = front * (d / 2);
      venue.add(E.box(sw + .4, sh + .4, .22, '#3b2a1c', 0, sy, sz + front * .1));
      const sg = makeSign(name.toUpperCase(), SIGN_ICONS[id], roof, '#e5c87b', sw, sh);
      sg.position.set(0, sy, sz + front * .225); if (front < 0) sg.rotation.y = Math.PI; venue.add(sg);
    }
    // Warm counter, shelves and a clear shop-specific centerpiece.
    venue.add(E.box(w * .62, .95, .62, '#76523a', 0, .68, -front * (d * .19)));
    venue.add(E.box(w * .64, .12, .70, '#d2ad72', 0, 1.2, -front * (d * .19)));
    for (const side of [-1, 1]) {
      venue.add(E.box(.24, 2.35, .48, '#76523a', side * (w * .32), 1.32, -front * (d * .20)));
      for (let shelf = 0; shelf < 3; shelf++) {
        venue.add(E.box(.95, .12, .44, '#b48b59', side * (w * .32), .78 + shelf * .72, -front * (d * .20)));
        for (let item = 0; item < 2; item++) venue.add(E.box(.28, .34 + (item % 2) * .10, .24, [roof, '#f4c85b'][item], side * (w * .32 - .23 + item * .46), .98 + shelf * .72, -front * (d * .20)));
      }
    }
    if (id === 'bank') {
      venue.add(E.box(1.5, 1.25, .55, '#63727d', 0, 1.45, -front * (d * .37), { metal: .35 }));
      venue.add(E.box(.78, .78, .10, '#d5ad5e', 0, 1.45, -front * (d * .37) + front * .34, { metal: .4 }));
    } else if (id === 'office') {
      for (const x of [-1.7, 1.7]) { venue.add(E.box(1.25,.12,.85,'#68492f',x,1.5,-front*1.15)); venue.add(E.box(.85,.72,.08,'#3b4851',x,2.0,-front*1.38)); venue.add(E.box(.72,.48,.025,'#73c8da',x,2.02,-front*1.33,{emissive:'#38bdf8',ei:.35})); }
    } else if (id === 'garden') {
      for (const [i,x] of [-2.1, 0, 2.1].entries()) { venue.add(E.box(1.2,.38,.82,'#8c633c',x,.48,-front*1.55)); venue.add(E.box(1.03,.72,.67,'#5b9a48',x,.99,-front*1.55)); venue.add(E.box(.42,.50,.42,['#f2a6bc','#eac76d','#ab9be0'][i],x,1.56,-front*1.55)); }
    } else if (id === 'arcade') {
      for (const x of [-2, 0, 2]) { venue.add(E.box(1.12,2.1,.76,'#36304e',x,1.22,-front*1.55)); venue.add(E.box(.82,.78,.09,['#f26d91','#65d1cd','#f2c85a'][(x+2)%3],x,1.72,-front*1.13,{emissive:'#70d7dc',ei:.4})); venue.add(E.box(.48,.12,.16,'#d9c7f1',x,1.12,-front*1.08)); }
    } else if (id === 'cinema') {
      venue.add(E.box(3.8,2.05,.12,'#292b3e',0,3.35,-front*(d*.40)));
      venue.add(E.box(3.45,1.72,.04,'#687ba5',0,3.35,-front*(d*.40)+front*.09,{emissive:'#859bd0',ei:.32}));
      for (const x of [-1.6,0,1.6]) venue.add(E.box(1.0,.65,.78,'#8f3e4f',x,.55,front*.8));
    } else if (id === 'gym') {
      venue.add(E.box(.22,2.35,.22,'#566c83',-2,1.28,-front*1.45));
      for (const x of [-2.55,-1.45]) venue.add(E.box(.46,.65,.48,'#303b49',x,2.0,-front*1.45,{metal:.3}));
      venue.add(E.box(1.65,.18,.62,'#426078',2,.88,-front*1.5));
    } else if (id === 'grocery' || id === 'dhaba' || id === 'kain-tayo') {
      for (const x of [-2.15,0,2.15]) { venue.add(E.box(1.3,.2,1.1,'#80573a',x,.95,front*.45)); for(const side of [-1,1])venue.add(E.box(.12,.82,.12,'#68452f',x+side*.46,.45,front*.45)); }
      if(id==='grocery')for(let i=0;i<4;i++)venue.add(E.box(.38,.45,.38,['#ef765d','#f0cd5a','#72aa68','#80b8d0'][i],-1.5+i,.45,-front*1.7));
      else venue.add(E.box(.42,.72,.42,'#d4a24e',0,1.15,-front*1.5));
    } else if (id === 'customs') {
      for (let i=0;i<5;i++) venue.add(E.box(.82,.78,.78,['#bc8a52','#d6b16b','#9b744a'][i%3],-1.7+(i%3)*1.7,.58+Math.floor(i/3)*.76,-front*1.62));
      venue.add(E.box(2.2,.08,.08,'#ded8c9',0,2.2,-front*1.2));
    } else if (id === 'radio') {
      venue.add(E.box(2.6,.9,.8,'#344b50',0,.95,-front*1.5));
      venue.add(E.box(1.42,.72,.08,'#80d6c0',0,1.75,-front*1.86,{emissive:'#56c9ad',ei:.5}));
      for(const x of [-2.45,2.45])venue.add(E.box(.65,1.5,.48,'#38565a',x,1.25,-front*1.7));
    } else if (id === 'coffee') {
      for(const x of [-1.7,1.7]){venue.add(E.box(.95,.18,.95,'#80583d',x,.95,front*.55));venue.add(E.box(.12,.84,.12,'#6b482f',x,.48,front*.55));}
      venue.add(E.box(.55,.42,.5,'#f6e9cf',0,1.52,-front*1.5));venue.add(E.box(.12,.25,.12,'#8b5130',.2,1.52,-front*1.5));
    }
    // Interactive spots inside every shop (local offsets from the shop centre; back of the room = -front).
    const spots = [];
    const sp = (px, pz, label, msg, y = 1.2) => spots.push({ x: x + px, y, z: z + pz, label, msg });
    const back = k => -front * k, mid = front * .9;
    sp(-w * .32, back(d * .20) + mid, 'Browse the shelves', pickOne(['You browse the shelves and find something nice.', 'A shelf of local goods. Everything is handmade on the island.', 'You pick something up, read the label, and put it back.']));
    sp(w * .32, back(d * .20) + mid, 'Browse the shelves', pickOne(['Neatly stocked. Someone tidies these every morning.', 'You spot a bargain... and a price tag in pesos.']));
    if (id === 'bank') {
      sp(0, back(d * .37) + front * 1.0, 'Inspect the vault', 'The vault door is locked tight. A sign reads: "Closed for treasure counting."');
      sp(-w * .3, back(1.0), 'Use the ATM', pickOne(['ATM: Balance 1,000 pesos. Not bad, islander!', 'ATM: Please take your receipt. (There is no receipt.)']));
    } else if (id === 'office') {
      sp(-1.7, back(1.15) + front * .9, 'Sit at the desk', pickOne(['You check your email: 3 new messages, all about lunch.', 'You spin in the chair. Productivity +1.']));
      sp(1.7, back(1.15) + front * .9, 'Sit at the desk', 'A half-finished blueprint of Weird World is open on the monitor.');
    } else if (id === 'garden') {
      for (const px of [-2.1, 0, 2.1]) sp(px, back(1.55) + front * .9, 'Smell the flowers', pickOne(['Smells amazing! A bee waves hello.', 'You water the plants. They look happier already.', 'A tiny ladybug lands on your hand.']));
    } else if (id === 'arcade') {
      for (const px of [-2, 0, 2]) sp(px, back(1.55) + front * 1.1, 'Play arcade machine', () => 'GAME OVER! You scored ' + (1000 + Math.floor(Math.random() * 9000)) + ' points!');
    } else if (id === 'cinema') {
      sp(0, back(d * .40) + front * 1.2, 'Watch the movie', pickOne(['The screen shows a dragon riding a hoverbike. Roll credits!', 'You watch a short film about a toaster that learns to fly.']));
      sp(0, front * .8 + front * 1.0, 'Sit in the cinema seats', 'Comfy seats. You grab imaginary popcorn.');
    } else if (id === 'gym') {
      sp(-2, back(1.45) + front * 1.1, 'Lift weights', pickOne(['You lift! Strength +1. Your voxels feel bigger.', 'Huff... puff... 12 reps done!']));
      sp(2, back(1.5) + front * 1.1, 'Use the bench', 'You do a quick bench set. Nice form!');
    } else if (id === 'grocery') {
      sp(-1.5 + 1.5, back(1.7) + front * 1.0, 'Check the fruit crates', pickOne(['Fresh fruit! You grab an apple. Crunch!', 'The bananas look perfect today.']));
      sp(0, front * .45 + front * 1.0, 'Sit at the table', 'You rest for a moment and watch the street.');
    } else if (id === 'dhaba') {
      sp(0, back(1.5) + front * 1.1, 'Smell the pot', 'Butter chicken simmering. Your stomach rumbles loudly.');
      sp(0, front * .45 + front * 1.0, 'Sit at the table', 'A steaming cup of chai arrives. Perfect.');
    } else if (id === 'kain-tayo') {
      sp(0, back(1.5) + front * 1.1, 'Peek in the pot', 'Adobo! The whole shop smells of garlic and vinegar. "Kain tayo!"');
      sp(0, front * .45 + front * 1.0, 'Sit at the table', 'Rice, adobo, and good company. Sarap!');
    } else if (id === 'customs') {
      sp(0, back(1.62) + front * 1.1, 'Inspect the crates', pickOne(['Stamped: "Contents: 100% weird." Approved!', 'You find a crate of rubber ducks. Suspicious.']));
      sp(0, back(1.2) + front * 1.0, 'Stamp a passport', 'KA-CHUNK! Your passport now has a shiny new E2 stamp.');
    } else if (id === 'radio') {
      sp(0, back(1.5) + front * 1.1, 'Turn the radio dial', pickOne(['"You are listening to E2 Radio, live island beats!"', 'Static... then a smooth guitar riff comes through.']));
      sp(-2.45, back(1.7) + front * 1.0, 'Check the speakers', 'The speaker thumps right in your chest.');
    } else if (id === 'coffee') {
      sp(0, back(1.5) + front * 1.1, 'Brew a coffee', pickOne(['Hot, strong, and just the way you like it. Speed +1!', 'The barista draws a tiny dragon in the foam.']));
      sp(1.7, front * .55 + front * 1.0, 'Sit and sip', 'Cosy corner. You sip your coffee in peace.');
    } else if (id === 'clothes') {
      sp(0, back(d * .37) + front * 1.0, 'Try on an outfit', pickOne(['You try on a striped scarf. Very fashionable!', 'A hat with a tiny propeller. You take it.']));
    }
    // A small ceiling lantern marks the room center; the roof stays open so the camera can see inside.
    venue.add(E.box(.38, .12, .38, '#ffe5a3', 0, h - .45, -front * .15, { emissive: '#ffd26a', ei: .8 }));
    venue.position.set(x, y, z);
    venue.userData.venueId = id;
    venue.traverse(o=>{if(o.isMesh){o.castShadow=!!o.userData.townWall&&!o.userData.fade;o.receiveShadow=false;}});
    group.add(venue);
    registerCutaway(venue, x, y, z, w, d);

    const insideZ = z - front * (d / 2 - 1.45);
    const outsideZ = z + front * (d / 2 + 1.4);
    return { id, name, x, y, z, insideZ, outsideZ, front, spots };
  }

  function buildRealm(id) {
    const meta = REALMS.find(r => r.id === id) || REALMS[0];
    cutVenues = [];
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

    // Walk-in building with interactive props inside.
    const addEnterable = (x, y, z, w, h, d, wallC, roofC, labelC, spots, name, icon) => {
      addBuilding(group, x, y, z, w, h, d, wallC, roofC, labelC, { spots, name, icon });
      for (const s of spots) interactables.push({ x: x + s.dx, y, z: z + s.dz, r: 1.9, label: s.label, onUse: () => say(s.msg) });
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
      addEnterable(-6, 14, -44, 10, 8, 8, '#e2e8f0', '#2563eb', '#facc15', [
        { dx: 0, dz: -2.4, label: 'Sit on the royal throne', color: '#7c3aed', top: '#facc15', msg: 'You sit on the throne. "All hail the Hoverbike Monarch!"' },
        { dx: -3, dz: -1.5, label: 'Open the treasure chest', color: '#92400e', msg: pickOne(['You found 50 gold coins! (They are chocolate.)', 'Inside: a map to the Sky Ramp. You already know the way.']) },
        { dx: 3, dz: -1.5, label: 'Read the royal notice', color: '#475569', msg: 'Royal Notice: "No dragons indoors. Yes, we mean you, Teal."' }
      ], 'SKY CASTLE', 'castle');
      const millBlades = new THREE.Group();
      millBlades.position.set(8, 22, -39.5);
      millBlades.add(E.box(8.5, 0.9, 0.25, '#fef3c7', 0, 0, 0));
      millBlades.add(E.box(0.9, 8.5, 0.25, '#fef3c7', 0, 0, 0));
      addEnterable(8, 14, -44, 5.5, 9, 5.5, '#f5ebe0', '#b45309', '#facc15', [
        { dx: 0, dz: -1.2, label: 'Grind some flour', color: '#a8a29e', top: '#f8fafc', msg: 'The millstone rumbles. Fresh flour for the toast valley!' },
        { dx: -1.4, dz: 0.4, label: 'Check the flour sacks', color: '#d6c8a8', msg: 'A sleepy cat is napping on the flour sacks.' }
      ], 'OLD WINDMILL', 'windmill');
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

      // E2 Main Street now has three walk-in anchor buildings plus two furnished shop rows.
      const venues = [
        [-18,-8,10,9,'bank','E2 Bank','#f2d79d','#a85d31',1],
        [0,-8,12,9,'office','La Oficina','#bed9e8','#287b98',1],
        [18,-8,10,9,'garden','E2 Garden','#c7dfb6','#4e8a4d',1],
        [-24,-19,8,7.4,'clothes','Clothes Store','#f3c4d2','#b84e79',1],
        [-12,-19,8,7.4,'coffee','Coffee Shop','#e8c596','#75432e',1],
        [0,-19,8,7.4,'arcade','Arcade','#c9b5eb','#6947a0',1],
        [12,-19,8,7.4,'cinema','Cinema','#c3c9db','#3e4565',1],
        [24,-19,8,7.4,'gym','Big Gym','#c7d5e4','#507391',1],
        [-24,20,8,7.4,'grocery','Corner Grocery','#e8d5a3','#6a9b4a',-1],
        [-12,20,8,7.4,'dhaba','Punjabi Dhaba','#f0c7a3','#c25332',-1],
        [0,20,8,7.4,'kain-tayo','Kain Tayo','#edd0a1','#b34d36',-1],
        [12,20,8,7.4,'customs','E2 Customs','#c8d2d9','#576d83',-1],
        [24,20,8,7.4,'radio','E2 Radio','#b8d7d0','#397a72',-1]
      ];
      for (const [x,z,w,d,id,name,walls,roof,front] of venues) {
        const v=addTownVenue(group,x,0,z,w,d,id,name,walls,roof,front);
        interactables.push({
          x:v.x,y:0,z:v.insideZ,r:3.25,service:true,
          label:'Use '+name,
          onUse:api=>window.WWPlaces?.openBuilding(id,api)
        });
        for (const s of v.spots) interactables.push({ x: s.x, y: 0, z: s.z, r: 1.7, label: s.label, onUse: () => say(s.msg) });
      }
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
      addEnterable(0, 1.5, -22, 5, 10, 5, '#f8fafc', '#dc2626', '#facc15', [
        { dx: 0, dz: -1, label: 'Wind the lamp', color: '#b91c1c', top: '#fde047', msg: 'You crank the handle. The beacon spins faster!' },
        { dx: -1.4, dz: 0.5, label: 'Use the telescope', color: '#475569', msg: 'You spot an umbrella boat and a very smug crab on the roof.' }
      ], 'LIGHTHOUSE', 'lighthouse');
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
      // Upside-down floating town above (ceiling at y = 20.5)!
      const skyTown = new THREE.Group();
      skyTown.add(E.box(38, 3, 38, '#4ade80', 0, 22, 0));
      skyTown.add(E.box(38.4, 0.8, 38.4, '#64748b', 0, 23.8, 0));
      colliders.push({ x: 0, z: 0, hw: 19.2, hd: 19.2, topY: 24.2 });
      // Upside-down buildings hanging from the sky ceiling
      const invTown = new THREE.Group();
      invTown.position.set(0, 20.5, 0);
      invTown.rotation.z = Math.PI;
      addBuilding(invTown, -9, 0, -6, 6, 6, 6, '#fef3c7', '#ef4444', '#facc15');
      addBuilding(invTown, 9, 0, 6, 6, 6, 6, '#e0f2fe', '#3b82f6', '#38bdf8');
      addBuilding(invTown, -9, 0, 8, 5, 5, 5, '#fce7f3', '#ec4899', '#facc15');
      // These buildings are children of a 180°-rotated town group. Move their
      // local wall colliders into realm space so the physics grid can query them.
      // The opening in each front wall remains open because addBuilding records
      // the walls as separate segments around the doorway.
      for (const s of invTown.userData.solids || []) {
        (group.userData.solids ||= []).push({
          ...s,
          x: -s.x,
          bottom: 20.5 - s.top,
          top: 20.5 - s.bottom
        });
      }
      skyTown.add(invTown);
      // Ceiling Gravity Flip Return Button (upside down at y = 20.5)
      const topBtn = new THREE.Group();
      topBtn.position.set(0, 20.5, 0);
      topBtn.rotation.z = Math.PI;
      topBtn.add(E.box(3.2, 1.2, 3.2, '#facc15', 0, 0.6, 0));
      topBtn.add(E.box(2.2, 0.7, 2.2, '#ef4444', 0, 1.45, 0, { emissive: '#dc2626', ei: 1.4 }));
      skyTown.add(topBtn);
      (group.userData.solids ||= []).push({ x: 0, z: 0, hw: 1.6, hd: 1.6, bottom: 18.7, top: 20.5 });
      interactables.push({
        mesh: topBtn, x: 0, y: 19.5, z: 0, r: 3.8,
        label: 'Press GRAVITY FLIP! (Return)',
        onUse: (eng) => eng.toggleGravityFlip()
      });
      // Floating mailboxes & bicycles (from Weird World collage #2)
      const floatProps = [];
      for (const [fx, fy, fz, col] of [[-5, 9, 5, '#ef4444'], [6, 11, -5, '#ef4444'], [12, 8, -2, '#facc15'], [-12, 10, 2, '#38bdf8']]) {
        const mb = E.box(0.9, 1.1, 1.2, col, fx, fy, fz);
        group.add(mb);
        floatProps.push({ mesh: mb, baseY: fy, phase: fx + fz });
      }
      animated.push((t) => {
        floatProps.forEach(p => {
          p.mesh.position.y = p.baseY + Math.sin(t * 2 + p.phase) * 0.65;
          p.mesh.rotation.y = t * 0.6 + p.phase;
        });
      });
      group.add(skyTown);

      // Ground Red Gravity Flip Button
      const btnPed = new THREE.Group();
      btnPed.add(E.box(3.2, 1.2, 3.2, '#facc15', 0, 0.6, 0));
      const redBtn = E.box(2.2, 0.7, 2.2, '#ef4444', 0, 1.45, 0, { emissive: '#dc2626', ei: 1.4 });
      btnPed.add(redBtn);
      btnPed.position.set(0, 0, 0);
      group.add(btnPed);
      (group.userData.solids ||= []).push({ x: 0, z: 0, hw: 1.6, hd: 1.6, bottom: 0, top: 1.8 });
      colliders.push({ x: 0, z: 0, hw: 1.6, hd: 1.6, topY: 1.8 });
      interactables.push({
        mesh: btnPed, x: 0, y: 0, z: 0, r: 3.8,
        label: 'Press GRAVITY FLIP!',
        onUse: (eng) => eng.toggleGravityFlip()
      });

      // Sky Crystals up on the upside-down ceiling
      addCollectible(0, 18.8, -8, '#f472b6', 120);
      addCollectible(0, 18.8, 8, '#38bdf8', 120);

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

    return { meta, group, colliders, solids: group.userData.solids || [], ramps, vehicles, npcs, interactables, collectibles, animated, dragons };
  }

  return { REALMS, buildRealm };
})();
