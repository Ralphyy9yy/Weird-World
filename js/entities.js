/* E2 Weird World 3D — Smooth Voxel Characters, Vehicles, Dragons & Portraits */
window.WWEntities = (() => {
  const CAST = {
    dave:  { id: 'dave',  name: 'Dave',  tag: 'Founder',  skin: '#f0c4a0', hair: '#c4c6d0', shirt: '#2b45b8', pants: '#cdb184', shoes: '#6a4326', bag: '#facc15', hat: null, glasses: false, starter: true },
    harsh: { id: 'harsh', name: 'Harsh', tag: 'Builder',  skin: '#dba67c', hair: '#17110f', shirt: '#ee88aa', pants: '#e3d6bc', shoes: '#f4f4f4', bag: null, hat: '#e2bd72', band: '#d23a3a', glasses: true, starter: true },
    sam:   { id: 'sam',   name: 'Sam',   tag: 'Explorer', skin: '#e8a676', hair: '#1b1512', shirt: '#f0e4cc', pants: '#4f72b0', shoes: '#f4f4f4', bag: null, hat: null, ponytail: true, starter: true },
    raj:   { id: 'raj',   name: 'Raj',   tag: 'Chef',     skin: '#9c6b40', hair: '#14100e', shirt: '#26355e', pants: '#3a3f4a', shoes: '#f4f4f4', bag: null, hat: null, glasses: true, starter: true },
    erm:   { id: 'erm',   name: 'Erm',   tag: 'Adventurer', skin: '#e8b08a', hair: '#4a2a18', shirt: '#f28bb4', pants: '#46649c', shoes: '#6a4326', bag: '#a855f7', hat: '#f28bb4', band: '#2e9e5b', glasses: true, starter: true },
    hero:  { id: 'hero',  name: 'Kai',   tag: 'Sky Rider', skin: '#e2ab7e', hair: '#754831', shirt: '#2457b2', pants: '#344454', shoes: '#f7eacb', bag: '#facc15', curly: true, starter: false },
    mike:  { id: 'mike',  name: 'Mike',  tag: 'La Oficina', skin: '#f0c4a0', hair: '#6a4226', shirt: '#6f7d4e', pants: '#7a5638', shoes: '#f4f4f4', starter: false },
    glove: { id: 'glove', name: 'G Love', tag: 'E2 Radio', skin: '#8a5a3a', hair: '#262020', shirt: '#f2cc48', pants: '#343a4c', shoes: '#f4f4f4', glasses: true, starter: false },
    rauru: { id: 'rauru', name: 'Sage Rauru', tag: 'Sky King', skin: '#f0c4a0', hair: '#ffffff', shirt: '#8b5cf6', pants: '#312e81', shoes: '#fbbf24', beard: '#ffffff', starter: false }
  };

  const matCache = new Map();
  function mat(color, opts = {}) {
    const key = color + '|' + (opts.rough ?? 0.55) + '|' + (opts.metal ?? 0.08) + '|' + (opts.emissive || '') + '|' + (opts.op ?? 1);
    if (matCache.has(key)) return matCache.get(key);
    const m = new THREE.MeshStandardMaterial({
      color,
      roughness: opts.rough ?? 0.55,
      metalness: opts.metal ?? 0.08,
      emissive: opts.emissive ? new THREE.Color(opts.emissive) : new THREE.Color(0x000000),
      emissiveIntensity: opts.ei ?? 0.8,
      transparent: (opts.op ?? 1) < 1,
      opacity: opts.op ?? 1
    });
    m.color.convertSRGBToLinear();
    if (opts.emissive) m.emissive.convertSRGBToLinear();
    matCache.set(key, m);
    return m;
  }

  function box(w, h, d, color, x = 0, y = 0, z = 0, opts = {}) {
    const geo = new THREE.BoxGeometry(w, h, d, 3, 3, 3);
    const radius = Math.min(.045, w*.12, h*.12, d*.12);
    const pos = geo.attributes.position, normal = geo.attributes.normal;
    for (let i=0; i<pos.count; i++) {
      const edge = (v, half) => Math.abs(v) < half-.00001 ? Math.sign(v)*(half-radius) : v;
      const x=edge(pos.getX(i),w/2),y=edge(pos.getY(i),h/2),z=edge(pos.getZ(i),d/2);
      const ix=Math.max(-w/2+radius,Math.min(w/2-radius,x));
      const iy=Math.max(-h/2+radius,Math.min(h/2-radius,y));
      const iz=Math.max(-d/2+radius,Math.min(d/2-radius,z));
      const dx=x-ix,dy=y-iy,dz=z-iz,l=Math.hypot(dx,dy,dz)||1;
      pos.setXYZ(i,ix+dx/l*radius,iy+dy/l*radius,iz+dz/l*radius);
      normal.setXYZ(i,dx/l,dy/l,dz/l);
    }
    const mesh = new THREE.Mesh(geo, mat(color, opts));
    mesh.position.set(x, y, z);
    mesh.castShadow = opts.cast !== false;
    mesh.receiveShadow = opts.recv !== false;
    return mesh;
  }

  /* Smooth Voxel Character with articulated limbs, accessories & shadows */
  function createCharacter(charId) {
    const c = CAST[charId] || CAST.dave;
    const root = new THREE.Group();

    const body = new THREE.Group();
    root.add(body);

    // Legs (pivoted at hip y = 0.72)
    const legL = new THREE.Group();
    legL.position.set(-0.16, 0.72, 0);
    legL.add(box(0.24, 0.52, 0.26, c.pants, 0, -0.26, 0));
    legL.add(box(0.26, 0.18, 0.32, c.shoes, 0, -0.61, 0.03));
    legL.add(box(0.26, 0.06, 0.32, '#ffffff', 0, -0.69, 0.03));

    const legR = new THREE.Group();
    legR.position.set(0.16, 0.72, 0);
    legR.add(box(0.24, 0.52, 0.26, c.pants, 0, -0.26, 0));
    legR.add(box(0.26, 0.18, 0.32, c.shoes, 0, -0.61, 0.03));
    legR.add(box(0.26, 0.06, 0.32, '#ffffff', 0, -0.69, 0.03));

    body.add(legL, legR);

    // Torso
    const torso = new THREE.Group();
    torso.position.set(0, 1.08, 0);
    torso.add(box(0.62, 0.72, 0.34, c.shirt, 0, 0, 0));
    // Collar / undershirt detail
    torso.add(box(0.26, 0.14, 0.36, '#ffffff', 0, 0.28, 0));

    // Explorer backpack / yellow crossbody bag
    if (c.bag) {
      torso.add(box(0.44, 0.48, 0.18, c.bag, 0, -0.02, -0.24));
      torso.add(box(0.46, 0.1, 0.2, '#eab308', 0, 0.16, -0.24));
    }

    body.add(torso);

    // Arms (pivoted at shoulder y = 1.38)
    const armL = new THREE.Group();
    armL.position.set(-0.42, 1.38, 0);
    armL.add(box(0.2, 0.42, 0.22, c.shirt, 0, -0.18, 0));
    armL.add(box(0.18, 0.24, 0.2, c.skin, 0, -0.48, 0));

    const armR = new THREE.Group();
    armR.position.set(0.42, 1.38, 0);
    armR.add(box(0.2, 0.42, 0.22, c.shirt, 0, -0.18, 0));
    armR.add(box(0.18, 0.24, 0.2, c.skin, 0, -0.48, 0));

    body.add(armL, armR);

    // Head
    const head = new THREE.Group();
    head.position.set(0, 1.78, 0);
    head.add(box(0.66, 0.62, 0.62, c.skin, 0, 0, 0));

    // Eyes
    head.add(box(0.11, 0.13, 0.05, '#1e1b18', -0.15, 0.02, 0.31));
    head.add(box(0.11, 0.13, 0.05, '#1e1b18', 0.15, 0.02, 0.31));
    head.add(box(0.04, 0.05, 0.06, '#ffffff', -0.17, 0.05, 0.315));
    head.add(box(0.04, 0.05, 0.06, '#ffffff', 0.13, 0.05, 0.315));
    // Cheeks & smile
    head.add(box(0.09, 0.06, 0.04, '#f4978e', -0.22, -0.09, 0.31));
    head.add(box(0.09, 0.06, 0.04, '#f4978e', 0.22, -0.09, 0.31));
    head.add(box(0.16, 0.05, 0.04, '#a8523f', 0, -0.15, 0.31));

    if (c.glasses) {
      head.add(box(0.22, 0.16, 0.06, '#18181b', -0.16, 0.03, 0.32));
      head.add(box(0.22, 0.16, 0.06, '#18181b', 0.16, 0.03, 0.32));
      head.add(box(0.14, 0.05, 0.06, '#18181b', 0, 0.05, 0.32));
    }

    // Hair
    head.add(box(0.72, 0.2, 0.68, c.hair, 0, 0.32, 0));
    head.add(box(0.72, 0.44, 0.2, c.hair, 0, 0.14, -0.26));
    if (c.curly) {
      head.add(box(0.78, 0.24, 0.72, c.hair, 0, 0.38, -0.02));
      head.add(box(0.24, 0.2, 0.24, c.hair, -0.28, 0.38, 0.18));
      head.add(box(0.24, 0.2, 0.24, c.hair, 0.28, 0.38, 0.18));
    }
    if (c.ponytail) {
      head.add(box(0.22, 0.38, 0.2, c.hair, 0, 0.02, -0.4));
    }
    if (c.beard) {
      head.add(box(0.54, 0.26, 0.16, c.beard, 0, -0.22, 0.28));
    }
    if (c.hat) {
      head.add(box(0.98, 0.08, 0.96, c.hat, 0, 0.38, 0));
      head.add(box(0.68, 0.26, 0.66, c.hat, 0, 0.52, 0));
      if (c.band) head.add(box(0.7, 0.08, 0.68, c.band, 0, 0.44, 0));
    }

    // Small layered locks, ears and a satchel give each explorer a fuller silhouette.
    if(!c.hat)for(let i=0;i<7;i++)head.add(box(.2,.16,.23,c.hair,-.3+(i%4)*.2,.36+(i%2)*.07,-.19+Math.floor(i/4)*.4));
    for(const side of [-1,1])head.add(box(.12,.2,.2,c.skin,side*.36,-.02,0));
    head.add(box(.19,.08,.07,'#fff1d0',0,-.13,.35));
    head.add(box(.1,.1,.09,c.skin,0,-.04,.36));
    head.scale.setScalar(1.1);
    if(c.bag){const strap=box(.08,.8,.05,'#e5b63f',0,1.1,.205);strap.rotation.z=-.65;body.add(strap);body.add(box(.32,.26,.14,c.bag,.24,.86,.22));}
    body.add(head);

    root.userData = { legL, legR, armL, armR, head, torso, body, charData: c };
    return root;
  }

  function animateCharacter(charMesh, time, speed, isRiding) {
    const u = charMesh.userData;
    if (!u || !u.legL) return;
    if (isRiding) {
      u.legL.rotation.x = -1.1;
      u.legR.rotation.x = -1.1;
      u.armL.rotation.x = -0.65;
      u.armR.rotation.x = -0.65;
      u.body.position.y = -0.15;
      return;
    }
    u.body.position.y = speed > 0.2 ? Math.abs(Math.sin(time * 10)) * 0.07 : Math.sin(time * 2.2) * 0.02;
    const swing = speed > 0.2 ? Math.sin(time * 10) * Math.min(0.75, speed * 0.12) : 0;
    u.legL.rotation.x = swing;
    u.legR.rotation.x = -swing;
    u.armL.rotation.x = -swing * 0.85;
    u.armR.rotation.x = swing * 0.85;
  }

  /* Sleek Voxel Hoverbike from the Video */
  function createHoverbike() {
    const g = new THREE.Group();
    // Main chassis
    g.add(box(0.56, 0.42, 1.95, '#1e293b', 0, 0.58, 0, { rough: 0.3, metal: 0.5 }));
    g.add(box(0.62, 0.16, 1.4, '#0f172a', 0, 0.78, -0.05, { rough: 0.35, metal: 0.4 }));
    // Glowing cyan strips
    g.add(box(0.64, 0.08, 1.15, '#22d3ee', 0, 0.62, 0.05, { emissive: '#06b6d4', ei: 1.4 }));
    // Seat
    g.add(box(0.48, 0.14, 0.72, '#334155', 0, 0.88, -0.25));
    // Front fork & handlebars
    g.add(box(0.24, 0.56, 0.24, '#475569', 0, 0.92, 0.74));
    g.add(box(0.92, 0.1, 0.12, '#94a3b8', 0, 1.15, 0.68));
    // Headlight
    g.add(box(0.28, 0.16, 0.12, '#e0f2fe', 0, 0.88, 0.98, { emissive: '#38bdf8', ei: 1.8 }));
    // Taillight
    g.add(box(0.32, 0.12, 0.1, '#ef4444', 0, 0.82, -1.0, { emissive: '#ef4444', ei: 1.4 }));

    // Chunky voxel wheels
    const wheelF = new THREE.Group();
    wheelF.position.set(0, 0.42, 0.88);
    wheelF.add(box(0.34, 0.78, 0.78, '#0f172a', 0, 0, 0, { rough: 0.8 }));
    wheelF.add(box(0.38, 0.4, 0.4, '#38bdf8', 0, 0, 0, { emissive: '#0ea5e9', ei: 0.7 }));

    const wheelR = new THREE.Group();
    wheelR.position.set(0, 0.42, -0.88);
    wheelR.add(box(0.42, 0.82, 0.82, '#0f172a', 0, 0, 0, { rough: 0.8 }));
    wheelR.add(box(0.46, 0.42, 0.42, '#38bdf8', 0, 0, 0, { emissive: '#0ea5e9', ei: 0.7 }));

    // Twin blue thruster flames
    const flameL = box(0.16, 0.16, 0.48, '#38bdf8', -0.18, 0.58, -1.24, { emissive: '#0ea5e9', ei: 2.2, op: 0.88 });
    const flameR = box(0.16, 0.16, 0.48, '#38bdf8', 0.18, 0.58, -1.24, { emissive: '#0ea5e9', ei: 2.2, op: 0.88 });
    g.add(wheelF, wheelR, flameL, flameR);

    g.userData = { type: 'hoverbike', wheelF, wheelR, flameL, flameR, seatY: 0.95 };
    return g;
  }

  /* Voxel Sports Car / Jeep */
  function createCar(color = '#ef4444') {
    const g = new THREE.Group();
    g.add(box(1.9, 0.62, 3.6, color, 0, 0.62, 0, { rough: 0.35, metal: 0.25 }));
    g.add(box(1.62, 0.58, 1.75, '#f8fafc', 0, 1.2, -0.2, { rough: 0.4 }));
    g.add(box(1.5, 0.42, 1.5, '#7dd3fc', 0, 1.2, -0.18, { rough: 0.15, metal: 0.3, op: 0.75 }));
    // Headlights
    g.add(box(0.32, 0.2, 0.1, '#fef08a', -0.62, 0.68, 1.82, { emissive: '#fde047', ei: 1.5 }));
    g.add(box(0.32, 0.2, 0.1, '#fef08a', 0.62, 0.68, 1.82, { emissive: '#fde047', ei: 1.5 }));
    const wheels = [];
    for (const [wx, wz] of [[-0.95, 1.1], [0.95, 1.1], [-0.95, -1.1], [0.95, -1.1]]) {
      const w = box(0.32, 0.7, 0.7, '#18181b', wx, 0.35, wz, { rough: 0.85 });
      w.add(box(0.36, 0.32, 0.32, '#cbd5e1', 0, 0, 0));
      g.add(w);
      wheels.push(w);
    }
    g.userData = { type: 'car', wheels, seatY: 0.95 };
    return g;
  }

  /* Blue Voxel Scooter (from video) */
  function createScooter() {
    const g = new THREE.Group();
    g.add(box(0.48, 0.32, 1.35, '#38bdf8', 0, 0.48, 0));
    g.add(box(0.34, 0.72, 0.26, '#38bdf8', 0, 0.82, 0.54));
    g.add(box(0.76, 0.08, 0.12, '#e2e8f0', 0, 1.18, 0.52));
    g.add(box(0.42, 0.14, 0.54, '#334155', 0, 0.7, -0.22));
    g.add(box(0.24, 0.52, 0.52, '#1e293b', 0, 0.26, 0.56));
    g.add(box(0.24, 0.52, 0.52, '#1e293b', 0, 0.26, -0.56));
    g.userData = { type: 'scooter', seatY: 0.8 };
    return g;
  }

  /* Red Umbrella Boat (from Weird World collage #3) */
  function createUmbrellaBoat() {
    const g = new THREE.Group();
    g.add(box(2.2, 0.45, 2.2, '#dc2626', 0, 0.25, 0));
    g.add(box(1.8, 0.35, 1.8, '#991b1b', 0, 0.45, 0));
    g.add(box(1.5, 0.18, 1.5, '#fca5a5', 0, 0.35, 0));
    // Cane mast
    g.add(box(0.16, 1.8, 0.16, '#92400e', 0, 1.15, 0.55));
    g.add(box(0.42, 0.16, 0.16, '#92400e', 0.15, 2.02, 0.55));
    g.userData = { type: 'boat', seatY: 0.55 };
    return g;
  }

  /* Giant Buttered Toast Flyer (from Weird World collage #2) */
  function createToastMount() {
    const g = new THREE.Group();
    g.add(box(2.1, 0.42, 2.6, '#d97706', 0, 0.45, 0)); // crust
    g.add(box(1.8, 0.46, 2.3, '#fde68a', 0, 0.45, 0)); // bread
    g.add(box(0.85, 0.24, 0.85, '#facc15', 0, 0.74, 0.25)); // melting butter
    g.userData = { type: 'toast', seatY: 0.85 };
    return g;
  }

  /* Grumpy Storm Cloud Mount (from Weird World collage #3) */
  function createStormCloud() {
    const g = new THREE.Group();
    g.add(box(2.4, 0.9, 2.1, '#64748b', 0, 0.85, 0));
    g.add(box(1.8, 1.15, 1.7, '#94a3b8', 0, 1.0, 0));
    g.add(box(2.8, 0.65, 1.6, '#475569', 0, 0.72, 0.1));
    // Grumpy face
    g.add(box(0.22, 0.18, 0.1, '#0f172a', -0.45, 0.95, 1.06));
    g.add(box(0.22, 0.18, 0.1, '#0f172a', 0.45, 0.95, 1.06));
    g.add(box(0.55, 0.1, 0.1, '#0f172a', 0, 0.68, 1.06));
    // Lightning bolts underneath
    g.add(box(0.16, 0.75, 0.16, '#facc15', -0.65, 0.15, 0.2, { emissive: '#fde047', ei: 1.8 }));
    g.add(box(0.16, 0.75, 0.16, '#facc15', 0.65, 0.15, -0.2, { emissive: '#fde047', ei: 1.8 }));
    g.userData = { type: 'cloud', seatY: 1.5 };
    return g;
  }

  /* Smooth Animated Voxel Dragon (Teal & Lavender Wings from Weird World collage #1) */
  function createDragon(scale = 1, color = '#38b6ad', wingColor = '#bb8bde') {
    const g=new THREE.Group();
    g.add(box(1.65,1.35,2.6,color,0,1.55,0));
    g.add(box(1.3,.45,2.1,'#f5dbac',0,1,.12));
    g.add(box(1.1,1.25,.85,color,0,2,1.05));
    const head=new THREE.Group();head.position.set(0,2.55,1.35);
    head.add(box(1.5,1.15,1.35,color,0,.12,.18));
    head.add(box(1.4,.48,.82,'#f6dfb6',0,-.23,.8));
    head.add(box(1.3,.25,.7,color,0,.03,.86));
    // Wide eyes and a toothy, friendly smile, matching the reference dragon.
    for(const side of [-1,1]) {
      head.add(box(.39,.48,.13,'#fff9e5',side*.43,.3,.91));
      head.add(box(.2,.32,.15,'#173944',side*.43,.29,.99));
      head.add(box(.08,.12,.17,'#ffffff',side*.43-.05,.38,1.01));
      head.add(box(.2,.1,.08,'#285b60',side*.45,.62,.86));
      head.add(box(.2,.43,.22,'#f2d6a4',side*.48,.86,-.2));
      head.add(box(.28,.22,.26,'#f9e4bd',side*.61,.62,-.48));
      head.add(box(.09,.07,.05,'#287e7f',side*.35,.1,1.22));
    }
    head.add(box(.71,.22,.09,'#563c44',0,-.25,1.23));
    head.add(box(.57,.08,.1,'#fff6dc',0,-.19,1.25));
    head.add(box(.29,.06,.1,'#e8939e',0,-.32,1.25));g.add(head);
    const wingL=new THREE.Group(),wingR=new THREE.Group();wingL.position.set(-.75,2,.15);wingR.position.set(.75,2,.15);
    for(const [wing,side] of [[wingL,-1],[wingR,1]]) {
      for(let i=0;i<8;i++) {
        const length=2.6-i*.18,x=side*(.25+i*.44),z=-.5-i*.07;
        wing.add(box(.47,.13,length,wingColor,x,.1+i*.07,z));
        if(i%2===0)wing.add(box(.12,.18,length+.12,'#d5b9eb',x,.18+i*.07,z));
        wing.add(box(.5,.21,.25,'#c8a6e8',x,.16+i*.07,z+length/2));
      }
      wing.add(box(2.9,.23,.23,color,side*1.4,.33,.85));
    }
    g.add(wingL,wingR);
    const tail=new THREE.Group();tail.position.set(0,1.55,-1.1);
    for(let i=0;i<8;i++) {
      const size=.85-i*.085,z=-.35-i*.46,y=Math.sin(i*.45)*.45;
      tail.add(box(size,size,.62,color,Math.sin(i*.4)*.45,y,z));
      tail.add(box(.2,.25,.3,'#f5dcb1',Math.sin(i*.4)*.45,y+size/2+.1,z));
    }
    g.add(tail);
    for(const [x,z] of [[-.69,.8],[.69,.8],[-.69,-.75],[.69,-.75]]) {
      g.add(box(.43,.72,.5,color,x,.65,z));g.add(box(.5,.28,.65,'#f5dbad',x,.23,z+.12));
      for(let i=0;i<3;i++)g.add(box(.1,.11,.17,'#fff0c8',x-.16+i*.16,.2,z+.45));
    }
    for(let i=0;i<5;i++)g.add(box(.28,.3,.32,'#f8dfaf',0,2.36,-1+i*.44));
    g.scale.setScalar(scale);g.userData={type:'dragon',head,wingL,wingR,tail,seatY:2.25*scale};return g;
  }

  function animateDragon(dragon, time, flapSpeed = 5.5) {
    const u = dragon.userData;
    if (!u || !u.wingL) return;
    const flap = Math.sin(time * flapSpeed) * 0.52;
    u.wingL.rotation.z = flap;
    u.wingR.rotation.z = -flap;
    u.tail.rotation.y = Math.sin(time * 3.5) * 0.25;
    u.head.rotation.x = Math.sin(time * 2.2) * 0.08;
  }

  /* Crisp 2D Canvas Avatar Portrait for Starter Cards, HUD, Chat & Profile */
  function drawAvatar(canvas, charId) {
    if (!canvas) return;
    const c = CAST[charId] || CAST.dave;
    const g = canvas.getContext('2d');
    const w = canvas.width, h = canvas.height;
    g.clearRect(0, 0, w, h);

    // Sky circle backdrop
    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#7dd3fc');
    grad.addColorStop(1, '#38bdf8');
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);

    const s = w / 48;
    // Shoulders
    g.fillStyle = c.shirt;
    g.fillRect(10 * s, 32 * s, 28 * s, 18 * s);
    // Head
    g.fillStyle = c.skin;
    g.fillRect(12 * s, 11 * s, 24 * s, 22 * s);
    // Hair
    g.fillStyle = c.hair;
    g.fillRect(11 * s, 7 * s, 26 * s, 8 * s);
    g.fillRect(10 * s, 11 * s, 4 * s, 8 * s);
    g.fillRect(34 * s, 11 * s, 4 * s, 8 * s);

    if (c.hat) {
      g.fillStyle = c.hat;
      g.fillRect(6 * s, 9 * s, 36 * s, 4 * s);
      g.fillRect(12 * s, 3 * s, 24 * s, 7 * s);
      if (c.band) {
        g.fillStyle = c.band;
        g.fillRect(12 * s, 8 * s, 24 * s, 2 * s);
      }
    }

    // Eyes
    g.fillStyle = '#1e1b18';
    g.fillRect(16 * s, 19 * s, 4 * s, 5 * s);
    g.fillRect(28 * s, 19 * s, 4 * s, 5 * s);
    g.fillStyle = '#ffffff';
    g.fillRect(16 * s, 19 * s, 1.6 * s, 2 * s);
    g.fillRect(28 * s, 19 * s, 1.6 * s, 2 * s);

    if (c.glasses) {
      g.strokeStyle = '#18181b';
      g.lineWidth = 2 * s;
      g.strokeRect(14 * s, 18 * s, 8 * s, 6 * s);
      g.strokeRect(26 * s, 18 * s, 8 * s, 6 * s);
      g.beginPath();
      g.moveTo(22 * s, 20 * s);
      g.lineTo(26 * s, 20 * s);
      g.stroke();
    }

    // Smile
    g.fillStyle = '#a8523f';
    g.fillRect(20 * s, 27 * s, 8 * s, 2.2 * s);
  }

  return {
    CAST,
    box,
    mat,
    createCharacter,
    animateCharacter,
    createHoverbike,
    createCar,
    createScooter,
    createUmbrellaBoat,
    createToastMount,
    createStormCloud,
    createDragon,
    animateDragon,
    drawAvatar
  };
})();
