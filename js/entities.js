/* E2 Weird World 3D — Smooth Voxel Characters, Vehicles, Dragons & Portraits */
window.WWEntities = (() => {
  const CAST = {
    dave:  { id: 'dave',  name: 'Dave',  tag: 'Founder',  skin: '#f0c4a0', hair: '#a87953', hairHighlight: '#c69a75', eye: '#3974bd', shirt: '#263f78', pants: '#30333a', shoes: '#e9e8e5', bag: null, hat: null, glasses: false, starter: true },
    ralph: { id: 'ralph', name: 'Ralph', tag: 'Sky Explorer', skin: '#e2ab7e', hair: '#754831', eye: '#3974bd', shirt: '#118b83', pants: '#343943', shoes: '#c83236', bag: '#f4c51e', curly: true, streak: '#16bbb6', jacket: true, starter: true },
    harsh: { id: 'harsh', name: 'Harsh', tag: 'Builder',  skin: '#dba67c', hair: '#17110f', shirt: '#ed86a5', pants: '#e3d6bc', shoes: '#f4f1e9', bag: null, hat: '#e2bd72', band: '#c9343b', glasses: true, shades: true, openShirt: true, cargo: true, starter: true },
    sam:   { id: 'sam',   name: 'Sam',   tag: 'Explorer', skin: '#e8a676', hair: '#1b1512', shirt: '#f0e4cc', pants: '#4f72b0', shoes: '#f4f4f4', bag: null, hat: null, ponytail: true, starter: false },
    raj:   { id: 'raj',   name: 'Raj',   tag: 'Chef',     skin: '#9c6b40', hair: '#14100e', shirt: '#191b20', pants: '#202226', shoes: '#f1eee8', bag: null, hat: null, glasses: true, suit: true, starter: true },
    erm:   { id: 'erm',   name: 'Ermalien', tag: 'Adventurer', skin: '#e8b08a', hair: '#4a2a18', shirt: '#f28bb4', pants: '#e8b08a', shoes: '#ec78ad', bag: '#df4c91', hat: '#f28bb4', band: '#f8c3da', glasses: true, visor: true, longHair: true, skirt: true, tennis: true, starter: true },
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

  // Soft cloth weave shared by characters for a smooth, natural finish.
  let clothTexture;
  function fabric(color){
    const m=mat(color,{rough:.76,metal:0});
    if(!clothTexture){const c=document.createElement('canvas');c.width=c.height=32;const x=c.getContext('2d');x.fillStyle='#fafafa';x.fillRect(0,0,32,32);for(let i=0;i<32;i++){x.fillStyle=i%2?'#f4f4f4':'#ffffff';x.fillRect(i,0,1,32);}clothTexture=new THREE.CanvasTexture(c);clothTexture.wrapS=clothTexture.wrapT=THREE.RepeatWrapping;clothTexture.magFilter=THREE.LinearFilter;}
    m.map=clothTexture;m.bumpMap=clothTexture;m.bumpScale=.002;return m;
  }
  function createCharacter(charId, appearance={}) {
    const c={...(CAST[charId]||CAST.dave),...appearance};
    const root=new THREE.Group(),body=new THREE.Group();root.add(body);
    const add=(parent,w,h,d,col,x=0,y=0,z=0,cloth=false)=>{const mesh=box(w,h,d,col,x,y,z,{rough:cloth?.76:.58,metal:0});if(cloth)mesh.material=fabric(col);mesh.material.userData.sharedCharacter=true;mesh.material.userData.colorCorrected=true;parent.add(mesh);return mesh;};
    const joint=(parent,r,col,x=0,y=0,z=0)=>{const m=new THREE.Mesh(new THREE.SphereGeometry(r,10,8),mat(col,{rough:.62,metal:0}));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;m.material.userData.sharedCharacter=true;m.material.userData.colorCorrected=true;parent.add(m);return m;};
    const knees=[],elbows=[],eyes=[];
    const legColor=c.skirt?c.skin:c.pants;
    const legs=[-1,1].map(side=>{
      const hip=new THREE.Group();hip.position.set(side*.155,.88,0);body.add(hip);
      joint(hip,.118,legColor,0,-.01,0);
      add(hip,.24,.40,.26,legColor,0,-.2,0,true);
      const knee=new THREE.Group();knee.position.y=-.39;hip.add(knee);knees.push(knee);
      joint(knee,.108,legColor,0,0,0);
      add(knee,.215,.34,.24,legColor,0,-.17,0,true);
      add(knee,.25,.14,.36,c.shoes,0,-.39,.05);
      add(knee,.26,.045,.375,'#f1f5f9',0,-.465,.05);
      if(c.tennis)add(knee,.22,.055,.27,'#f8d7e5',0,-.30,.11);
      if(c.cargo){add(hip,.14,.18,.035,'#d6c9b2',side*.10,-.21,.145,true);}
      return hip;
    });
    const torso=new THREE.Group();torso.position.y=1.18;body.add(torso);
    add(torso,.58,.60,.34,c.shirt,0,0,0,true);
    add(torso,.52,.08,.30,c.shirt,0,.28,0,true); // soft shoulder bevel
    add(torso,.50,.11,.32,c.shirt,0,-.33,0,true);
    add(torso,.51,.055,.35,'#493c32',0,-.375,0);
    add(torso,.09,.06,.025,'#d4af37',0,-.375,.18);
    add(torso,.20,.11,.20,c.skin,0,.35,0);
    for(const side of [-1,1]){const collar=add(torso,.13,.11,.035,'#f5f0e6',side*.10,.25,.18,true);collar.rotation.z=side*.32;}
    add(torso,.14,.14,.025,c.shirt,-.16,.04,.175,true);
    const arms=[-1,1].map(side=>{
      const arm=new THREE.Group();arm.position.set(side*.39,1.45,0);body.add(arm);
      joint(arm,.105,c.shirt,0,-.01,0);
      add(arm,.20,.29,.23,c.shirt,0,-.13,0,true);
      const elbow=new THREE.Group();elbow.position.y=-.28;arm.add(elbow);elbows.push(elbow);
      joint(elbow,.09,c.skin,0,0,0);
      add(elbow,.17,.23,.19,c.skin,0,-.11,0);
      add(elbow,.18,.085,.20,c.shirt,0,-.02,0,true);
      add(elbow,.17,.14,.18,c.skin,0,-.27,.02);
      return arm;
    });
    const head=new THREE.Group();head.position.y=1.84;body.add(head);
    // Smooth beveled head core
    add(head,.56,.56,.52,c.skin,0,0,0);
    add(head,.50,.60,.46,c.skin,0,0,0);
    add(head,.60,.48,.46,c.skin,0,0,0);
    for(const side of [-1,1]){
      add(head,.075,.14,.11,c.skin,side*.31,-.03,0);
      const eye=new THREE.Group();eye.position.set(side*.125,.02,.265);head.add(eye);eyes.push(eye);
      add(eye,.11,.085,.02,'#ffffff');
      add(eye,.065,.075,.025,c.eye||'#2c241e',0,0,.012);
      add(eye,.025,.025,.03,'#ffffff',-.015,.02,.016);
      const brow=add(head,.13,.032,.025,c.hair,side*.125,.11,.265);brow.rotation.z=-side*.06;
    }
    add(head,.07,.08,.05,c.skin,0,-.05,.275); // soft nose
    // Clean expressive smile & warm cheeks
    add(head,.15,.052,.02,'#7c3f38',0,-.155,.268);
    add(head,.11,.02,.015,'#fff7ed',0,-.138,.274);
    for(const side of [-1,1])add(head,.065,.032,.015,'#f4978e',side*.195,-.09,.262);
    add(head,.58,.14,.55,c.hair,0,.275,-.01);
    add(head,.58,.34,.12,c.hair,0,.11,-.23);
    for(const side of [-1,1])add(head,.075,.23,.28,c.hair,side*.265,.13,-.10);
    if(!c.hat)for(let i=0;i<9;i++){const lock=add(head,.13,.09+(i%3)*.02,.17,c.hair,-.23+(i%5)*.115,.33+(i%2)*.03,-.13+Math.floor(i/5)*.27);lock.rotation.z=(i%3-1)*.1;}
    if(c.curly){
      for(let i=0;i<11;i++)add(head,.13,.12+(i%3)*.012,.13,c.hair,-.25+(i%5)*.125,.35+(i%2)*.04,-.15+Math.floor(i/5)*.27);
      for(const x of [-.20,-.07,.07,.20])add(head,.11,.09,.13,c.hair,x,.26,.14);
    }
    if(c.ponytail)add(head,.19,.40,.15,c.hair,0,.04,-.34);
    if(c.beard)add(head,.44,.16,.07,c.beard,0,-.22,.25);
    if(c.glasses){for(const side of [-1,1]){add(head,.16,.115,.03,'#282b2d',side*.125,.025,.28);add(head,.115,.075,.035,c.shades?'#17191c':'#60a5fa',side*.125,.025,.292);}add(head,.07,.024,.03,'#282b2d',0,.045,.282);}
    if(c.visor){add(head,.74,.055,.42,c.hat,0,.35,.04,true);add(head,.53,.13,.34,c.hat,0,.40,-.08,true);add(head,.55,.045,.35,c.band,0,.37,-.075,true);}
    else if(c.hat){add(head,.82,.065,.76,c.hat,0,.35,0,true);add(head,.54,.23,.51,c.hat,0,.46,-.015,true);if(c.band)add(head,.56,.06,.53,c.band,0,.39,-.015);}
    if(c.longHair){add(head,.45,.28,.14,c.hair,0,-.20,-.28);for(const side of [-1,1])add(head,.13,.43,.20,c.hair,side*.25,-.20,-.08);}
    if(c.bag){add(torso,.40,.43,.17,c.bag,0,-.02,-.25,true);add(torso,.32,.17,.06,c.bag,0,-.10,-.36,true);add(torso,.085,.055,.025,'#ae813d',0,-.02,-.4);if(!c.jacket)for(const side of [-1,1])add(torso,.065,.57,.045,'#a88b52',side*.21,.005,.19,true);}
    if(c.skirt){add(body,.66,.20,.43,c.shirt,0,.77,0,true);add(body,.70,.075,.46,'#e879aa',0,.635,0,true);}
    if(c.jacket){
      for(const [i,side] of [-1,1].entries()){add(arms[i],.17,.25,.035,'#f3f0e6',0,-.13,.125,true);add(arms[i],.19,.045,.04,'#50b9ab',0,-.275,.135,true);}
      add(torso,.085,.49,.035,'#f4eee3',0,-.01,.185,true);add(torso,.56,.045,.035,'#52b9ac',0,-.32,.185,true);
      const strap=add(torso,.075,.84,.04,'#f4c51e',-.01,-.015,.22,true);strap.rotation.z=-.43;
      add(torso,.28,.26,.15,'#eebc18',-.22,-.23,.215,true);
      if(c.streak){const fringe=add(head,.24,.075,.13,c.streak,.13,.32,.21,true);fringe.rotation.z=-.22;}
      for(const knee of knees){add(knee,.035,.025,.19,'#f7f2e8',-.075,-.39,.235);add(knee,.035,.025,.19,'#f7f2e8',.075,-.39,.235);}
    }
    if(c.openShirt){
      add(torso,.28,.54,.04,'#f4eee4',0,-.005,.185,true);
      for(const side of [-1,1])add(torso,.17,.56,.045,c.shirt,side*.19,-.005,.20,true);
    }
    if(c.suit){
      add(torso,.14,.48,.04,'#e8e2d8',0,.01,.185,true);
      for(const side of [-1,1]){const lapel=add(torso,.12,.25,.035,'#292b30',side*.10,.15,.21,true);lapel.rotation.z=side*.32;}
    }
    if(c.tennis){
      const racket=new THREE.Group();racket.position.set(-.53,1.05,.29);racket.rotation.z=-.18;body.add(racket);
      add(racket,.055,.34,.055,'#23252b',0,-.25,0);
      for(const side of [-1,1])add(racket,.045,.37,.05,'#e879ad',side*.12,.12,0);
      for(const y of [-.06,.30])add(racket,.27,.045,.05,'#e879ad',0,y,0);
    }
    if(c.hairHighlight){for(const [x,y,z] of [[-.16,.37,.12],[-.02,.40,.15],[.12,.37,.10]]){const lock=add(head,.12,.055,.12,c.hairHighlight,x,y,z);lock.rotation.z=-.18;}}
    root.userData={legL:legs[0],legR:legs[1],armL:arms[0],armR:arms[1],knees,elbows,eyes,head,torso,body,charData:c,gait:0,amp:0,lastTime:0};return root;
  }

  function animateCharacter(charMesh,time,speed,isRiding){
    const u=charMesh.userData;if(!u?.knees)return;
    const dt=Math.max(0,Math.min(.05,time-(u.lastTime||time)));u.lastTime=time;
    const moving=!isRiding&&speed>.15;
    const targetAmp=isRiding?0:moving?Math.min(.75,speed*.095):0;
    u.amp=(u.amp||0)+(targetAmp-(u.amp||0))*(1-Math.exp(-dt*12));
    if(moving)u.gait+=dt*Math.min(14,4.5+speed*.75);
    const phase=u.gait,amount=u.amp;
    u.body.position.y=isRiding?-.12:amount>.04?Math.abs(Math.sin(phase))*amount*.055:Math.sin(time*2.1)*.014;
    u.body.rotation.x=isRiding?0:amount*.08; // gentle forward lean when walking/running
    u.body.rotation.z=isRiding?0:Math.sin(phase)*amount*.035;
    u.torso.rotation.y=isRiding?0:Math.sin(phase)*amount*.09;
    u.head.rotation.y=isRiding?0:Math.sin(time*.7)*.04;
    u.head.rotation.x=isRiding?-.08:Math.sin(time*1.9)*.015;
    const blink=time%4.6>4.46?.12:1;u.eyes.forEach(e=>e.scale.y=blink);
    [u.legL,u.legR].forEach((leg,i)=>{
      const step=Math.sin(phase+i*Math.PI);
      leg.rotation.x=isRiding?-1.12:step*amount;
      leg.rotation.z=isRiding?(i?-.13:.13):0;
      u.knees[i].rotation.x=isRiding?1.18:Math.max(0,-step)*amount*.9;
    });
    [u.armL,u.armR].forEach((arm,i)=>{
      const step=Math.sin(phase+i*Math.PI);
      arm.rotation.x=isRiding?-.72:-step*amount*.75;
      arm.rotation.z=isRiding?(i?.10:-.10):(i?.04:-.04);
      u.elbows[i].rotation.x=isRiding?-.65:-.12-Math.max(0,step)*amount*.3;
    });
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

  /* Voxel Sports Car */
  function createCar(color = '#ef4444') {
    const g = new THREE.Group();
    // Lower chassis & sculpted hood
    g.add(box(1.96, 0.48, 3.7, color, 0, 0.56, 0, { rough: 0.3, metal: 0.3 }));
    g.add(box(1.78, 0.24, 1.3, color, 0, 0.86, 1.05, { rough: 0.3, metal: 0.3 }));
    g.add(box(0.8, 0.08, 0.65, '#1e293b', 0, 0.99, 1.0, { rough: 0.5 })); // hood vent
    // Cabin & tinted windshield
    g.add(box(1.62, 0.56, 1.65, '#f8fafc', 0, 1.15, -0.22, { rough: 0.35 }));
    g.add(box(1.54, 0.42, 1.72, '#38bdf8', 0, 1.16, -0.2, { rough: 0.1, metal: 0.4, op: 0.72 }));
    // Side mirrors & rear spoiler
    g.add(box(0.24, 0.14, 0.18, color, -0.98, 0.96, 0.48));
    g.add(box(0.24, 0.14, 0.18, color, 0.98, 0.96, 0.48));
    g.add(box(1.88, 0.1, 0.32, '#1e293b', 0, 1.05, -1.72));
    g.add(box(0.14, 0.26, 0.18, '#334155', -0.68, 0.9, -1.72));
    g.add(box(0.14, 0.26, 0.18, '#334155', 0.68, 0.9, -1.72));
    // Headlights & Taillights
    g.add(box(0.36, 0.18, 0.12, '#fef08a', -0.64, 0.66, 1.86, { emissive: '#fde047', ei: 1.6 }));
    g.add(box(0.36, 0.18, 0.12, '#fef08a', 0.64, 0.66, 1.86, { emissive: '#fde047', ei: 1.6 }));
    g.add(box(0.42, 0.16, 0.1, '#ef4444', -0.62, 0.68, -1.86, { emissive: '#dc2626', ei: 1.4 }));
    g.add(box(0.42, 0.16, 0.1, '#ef4444', 0.62, 0.68, -1.86, { emissive: '#dc2626', ei: 1.4 }));
    const wheels = [];
    for (const [wx, wz] of [[-0.98, 1.15], [0.98, 1.15], [-0.98, -1.15], [0.98, -1.15]]) {
      const w = box(0.34, 0.72, 0.72, '#18181b', wx, 0.36, wz, { rough: 0.85 });
      w.add(box(0.38, 0.36, 0.36, '#e2e8f0', 0, 0, 0, { metal: 0.6, rough: 0.25 }));
      g.add(w);
      wheels.push(w);
    }
    g.userData = { type: 'car', wheels, seatY: 0.95 };
    return g;
  }

  /* Detailed Blue Voxel Scooter */
  function createScooter() {
    const g = new THREE.Group();
    g.add(box(0.54, 0.24, 1.42, '#0284c7', 0, 0.42, -0.04, { rough: 0.35, metal: 0.2 }));
    g.add(box(0.5, 0.32, 0.72, '#38bdf8', 0, 0.56, -0.35, { rough: 0.35 }));
    g.add(box(0.42, 0.82, 0.28, '#38bdf8', 0, 0.82, 0.56, { rough: 0.35 }));
    g.add(box(0.82, 0.08, 0.12, '#e2e8f0', 0, 1.24, 0.54, { metal: 0.6, rough: 0.2 }));
    g.add(box(0.24, 0.22, 0.16, '#fef08a', 0, 1.16, 0.66, { emissive: '#fde047', ei: 1.5 }));
    g.add(box(0.46, 0.16, 0.62, '#451a03', 0, 0.76, -0.26)); // leather seat
    g.add(box(0.26, 0.52, 0.52, '#1e293b', 0, 0.26, 0.58));
    g.add(box(0.26, 0.52, 0.52, '#1e293b', 0, 0.26, -0.58));
    g.userData = { type: 'scooter', seatY: 0.85 };
    return g;
  }

  /* Detailed Red Umbrella Boat (Weird World collage #3) */
  function createUmbrellaBoat() {
    const g = new THREE.Group();
    // Inverted ribbed umbrella hull
    g.add(box(2.5, 0.28, 2.5, '#dc2626', 0, 0.38, 0, { rough: 0.45 }));
    g.add(box(2.0, 0.26, 2.0, '#b91c1c', 0, 0.22, 0, { rough: 0.45 }));
    g.add(box(1.3, 0.18, 1.3, '#991b1b', 0, 0.08, 0));
    // White scalloped rim & radial ribs
    for (const s of [-1, 1]) {
      g.add(box(2.56, 0.08, 0.14, '#fef2f2', 0, 0.52, s * 1.22));
      g.add(box(0.14, 0.08, 2.56, '#fef2f2', s * 1.22, 0.52, 0));
      g.add(box(2.45, 0.08, 0.1, '#7f1d1d', 0, 0.54, s * 0.55));
      g.add(box(0.1, 0.08, 2.45, '#7f1d1d', s * 0.55, 0.54, 0));
    }
    // Cushioned wooden seat
    g.add(box(1.1, 0.18, 0.8, '#d97706', 0, 0.52, -0.15));
    // Curved wooden cane mast
    g.add(box(0.16, 2.0, 0.16, '#92400e', 0, 1.35, 0.65));
    g.add(box(0.46, 0.16, 0.16, '#92400e', 0.16, 2.32, 0.65));
    g.add(box(0.16, 0.34, 0.16, '#92400e', 0.34, 2.18, 0.65));
    // Brass bow lantern
    g.add(box(0.24, 0.28, 0.24, '#fef08a', 0, 0.68, 1.15, { emissive: '#facc15', ei: 1.4 }));
    g.userData = { type: 'boat', seatY: 0.65 };
    return g;
  }

  /* Detailed Giant Buttered Toast Flyer */
  function createToastMount() {
    const g = new THREE.Group();
    g.add(box(2.2, 0.44, 2.7, '#b45309', 0, 0.45, 0)); // golden crust
    g.add(box(1.88, 0.48, 2.38, '#fde68a', 0, 0.46, 0)); // soft bread
    g.add(box(0.95, 0.24, 0.95, '#facc15', 0, 0.78, 0.2, { emissive: '#eab308', ei: 0.25 })); // melting butter
    g.add(box(0.35, 0.18, 0.5, '#fde047', 0.45, 0.66, 0.45)); // butter drip
    g.userData = { type: 'toast', seatY: 0.88 };
    return g;
  }

  /* Detailed Grumpy Storm Cloud Mount */
  function createStormCloud() {
    const g = new THREE.Group();
    g.add(box(2.5, 0.95, 2.2, '#64748b', 0, 0.88, 0));
    g.add(box(1.9, 1.2, 1.8, '#94a3b8', 0, 1.06, 0));
    g.add(box(3.0, 0.7, 1.7, '#475569', 0, 0.74, 0.1));
    g.add(box(1.2, 0.65, 1.2, '#cbd5e1', -0.9, 1.15, -0.3));
    g.add(box(1.2, 0.65, 1.2, '#cbd5e1', 0.9, 1.15, -0.3));
    // Furrowed brows & glowing eyes
    g.add(box(0.36, 0.12, 0.12, '#0f172a', -0.45, 1.12, 1.12));
    g.add(box(0.36, 0.12, 0.12, '#0f172a', 0.45, 1.12, 1.12));
    g.add(box(0.24, 0.2, 0.12, '#fef08a', -0.45, 0.95, 1.12, { emissive: '#facc15', ei: 1.4 }));
    g.add(box(0.24, 0.2, 0.12, '#fef08a', 0.45, 0.95, 1.12, { emissive: '#facc15', ei: 1.4 }));
    g.add(box(0.6, 0.12, 0.12, '#0f172a', 0, 0.68, 1.12));
    // Jagged lightning bolts underneath
    g.add(box(0.18, 0.82, 0.18, '#facc15', -0.7, 0.15, 0.25, { emissive: '#fde047', ei: 1.8 }));
    g.add(box(0.18, 0.82, 0.18, '#facc15', 0.7, 0.15, -0.25, { emissive: '#fde047', ei: 1.8 }));
    g.userData = { type: 'cloud', seatY: 1.55 };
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
    // A low leather saddle keeps the rider tucked between the wing roots.
    g.add(box(1.0,.22,1.05,'#744832',0,2.31,-.12));
    g.add(box(1.12,.13,.18,'#e4b45d',0,2.45,.3));
    for(const side of [-1,1])g.add(box(.09,.55,1.05,'#553726',side*.79,1.75,-.12));
    g.scale.setScalar(scale);g.userData={type:'dragon',head,wingL,wingR,tail,seatY:2.46*scale};return g;
  }

  function animateDragon(dragon, time, flapSpeed = 5.5, flight = null) {
    const u = dragon.userData;
    if (!u || !u.wingL) return;
    const flap = Math.sin(flight?.phase ?? time * flapSpeed) * (flight?.glide ? .10 : .52) + (flight ? .08 : 0);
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
