/* E2 Weird World 3D — Smooth Three.js Voxel Engine, Physics & Desktop/Laptop Controls */
(() => {
  const E = window.WWEntities;
  const W = window.WWWorlds;
  const A = window.WWAudio;
  const UI = window.WWUI;

  const canvas = document.getElementById('c');
  // Phones and tablets get a lighter render setting so the game stays smooth (same look, fewer pixels).
  const isTouchDevice = (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) || (('ontouchstart' in window) && navigator.maxTouchPoints > 0 && window.innerWidth < 1024);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !isTouchDevice, powerPreference: 'high-performance' });
  const maxPixelRatio = isTouchDevice ? 1.75 : 2;
  let pixelRatio = Math.min(window.devicePixelRatio || 1, maxPixelRatio);
  renderer.setPixelRatio(pixelRatio);
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = isTouchDevice ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;

  const scene = new THREE.Scene();
  const bikeEffects=WWBikeEffects(scene);
  const parachute=WWParachute.controller(scene);
  const camera = new THREE.PerspectiveCamera(65, window.innerWidth / window.innerHeight, 0.6, 650);
  const occlusionRaycaster=new THREE.Raycaster(),occludedMeshes=new Map();
  function restoreOccludedMeshes(keep=new Set()){
    for(const [mesh,wasVisible] of occludedMeshes){if(keep.has(mesh))continue;mesh.visible=wasVisible;occludedMeshes.delete(mesh);}
  }
  function hideOccluder(mesh){
    if(occludedMeshes.has(mesh))return;
    occludedMeshes.set(mesh,mesh.visible);mesh.visible=false;
  }
  function updateCharacterVisibility(){
    // Spring-arm wall collision keeps the camera inside rooms, so walls stay solid without flickering transparent.
    restoreOccludedMeshes();
  }

  const finish=WWRenderFactory(renderer,scene,camera);
  if (isTouchDevice) finish.setLevel(1); // phones: skip the depth-based passes, keep the colour grade

  // Lighting
  // Warm golden key light (low, friendly afternoon sun) + a soft sky-blue / warm-grass hemisphere fill, so shadows stay
  // gentle and slightly blue instead of black. The sun direction below matches the sun drawn in the sky.
  const SUN_OFFSET = new THREE.Vector3(-76, 56, -55);
  const hemi = new THREE.HemisphereLight(0xbddcf6, 0x76704a, 0.56);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffd29a, 1.95);
  sun.position.copy(SUN_OFFSET);
  sun.castShadow = true;
  sun.shadow.mapSize.set(isTouchDevice ? 1024 : 2048, isTouchDevice ? 1024 : 2048);
  sun.shadow.camera.near = 10;
  sun.shadow.camera.far = 230;
  const SHADOW_HALF = isTouchDevice ? 40 : 45;
  sun.shadow.camera.left = -SHADOW_HALF;
  sun.shadow.camera.right = SHADOW_HALF;
  sun.shadow.camera.top = SHADOW_HALF;
  sun.shadow.camera.bottom = -SHADOW_HALF;
  sun.shadow.bias = isTouchDevice ? -0.0007 : -0.0004;
  sun.shadow.normalBias = (2 * SHADOW_HALF / (isTouchDevice ? 1024 : 2048)) * 1.8; // ~1.8 shadow pixels: no stripes (acne), no floating shadows
  sun.shadow.radius = 2.5;
  scene.add(sun);

  // Decorative floating voxel clouds
  const cloudGroup = new THREE.Group();
  const cloudColors=['#c6af92','#ebd3b2','#fff0d4'],cloudParts=cloudColors.map(()=>[]);
  for(let i=0;i<28;i++){const angle=i*2.399,radius=140+(i%5)*44,cx=Math.cos(angle)*radius,cz=Math.sin(angle)*radius,cy=67+(i%4)*17;for(let x=-18;x<=18;x+=6)for(let z=-10;z<=10;z+=5){const radius2=(x*x)/(22*22)+(z*z)/(14*14);if(radius2>1)continue;const height=4+Math.sqrt(1-radius2)*13;for(let y=0;y<height;y+=5){const layer=Math.min(2,Math.floor(y/6));cloudParts[layer].push([cx+x,cy+y+Math.sin(x+i)*1.2,cz+z,7,6,6]);}}}
  cloudParts.forEach((parts,i)=>{const material=E.mat(cloudColors[i],{rough:1,metal:0}),mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),material,parts.length),dummy=new THREE.Object3D();parts.forEach((p,j)=>{dummy.position.set(p[0],p[1],p[2]);dummy.scale.set(p[3],p[4],p[5]);dummy.updateMatrix();mesh.setMatrixAt(j,dummy.matrix);});mesh.castShadow=false;cloudGroup.add(mesh);});
  scene.add(cloudGroup);

  // Water plane
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x0ea5e9, roughness: 0.2, metalness: 0.1, transparent: true, opacity: 0.84
  });
  const waterMesh = new THREE.Mesh(new THREE.PlaneGeometry(700, 700, 24, 24), waterMat);
  waterMesh.rotation.x = -Math.PI / 2;
  waterMesh.receiveShadow = true;
  scene.add(waterMesh);

  // Storybook sky: blue zenith, warm horizon and a soft voxel sun.
  const skyCanvas=document.createElement('canvas');skyCanvas.width=16;skyCanvas.height=256;
  const skyPaint=skyCanvas.getContext('2d'),skyGradient=skyPaint.createLinearGradient(0,0,0,256);
  skyGradient.addColorStop(0,'#5b89b8');skyGradient.addColorStop(.38,'#8eb7d4');skyGradient.addColorStop(.52,'#ecc896');skyGradient.addColorStop(.7,'#f5c98e');skyGradient.addColorStop(1,'#f2d6aa');skyPaint.fillStyle=skyGradient;skyPaint.fillRect(0,0,16,256);
  const skyTexture=new THREE.CanvasTexture(skyCanvas);skyTexture.encoding=THREE.sRGBEncoding;
  const skyDome=new THREE.Mesh(new THREE.SphereGeometry(510,24,16),new THREE.MeshBasicMaterial({map:skyTexture,side:THREE.BackSide,depthWrite:false,fog:false,toneMapped:false}));skyDome.renderOrder=-10;scene.add(skyDome);
  // Twinkling starfield dome for Night Mode
  const starGeo=new THREE.BufferGeometry(),starPos=[];
  for(let i=0;i<500;i++){const th=Math.random()*Math.PI*2,ph=Math.acos(Math.random()*.85+.12),r=460;starPos.push(r*Math.sin(ph)*Math.cos(th),r*Math.cos(ph),r*Math.sin(ph)*Math.sin(th));}
  starGeo.setAttribute('position',new THREE.Float32BufferAttribute(starPos,3));
  const starField=new THREE.Points(starGeo,new THREE.PointsMaterial({color:0xfffbeb,size:2.6,transparent:true,opacity:0.9,fog:false,depthWrite:false}));
  starField.visible=false;scene.add(starField);
  // Dynamic warm street-light pool for Night Mode (follows nearest lamps around player)
  const nightLights=Array.from({length:3},()=>{const pl=new THREE.PointLight(0xffb84d,0,26,1.6);scene.add(pl);return pl;});
  const HORIZON=new THREE.Color('#e9d2b0'); // haze colour at the bottom of the sky: distant fog fades into this
  const sunCanvas=document.createElement('canvas');sunCanvas.width=sunCanvas.height=128;const sp=sunCanvas.getContext('2d'),sg=sp.createRadialGradient(64,64,3,64,64,64);sg.addColorStop(0,'#fffde8');sg.addColorStop(.17,'#fff8be');sg.addColorStop(.32,'#ffe4a080');sg.addColorStop(1,'#ffd88c00');sp.fillStyle=sg;sp.fillRect(0,0,128,128);
  const glow=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(sunCanvas),depthWrite:false,fog:false,transparent:true}));glow.position.copy(SUN_OFFSET).setLength(470);glow.scale.set(90,90,1);scene.add(glow);

  // Player state
  const player = {
    x: 0, y: .2, z: 26,
    vx: 0, vy: 0, vz: 0,
    ry: Math.PI,
    onGround: false,
    gravityDir: 1,
    charId: 'dave',
    mesh: null,
    mount: null
  };

  // Camera orbit state (smooth for both mouse drag & laptop trackpad, with spring-arm wall collision)
  const cam = { yaw: 0, pitch: 0.2, dist: 12.5, smoothDist: 12.5, pivotX: 0, pivotY: 2, pivotZ: 26, dragging: false, lastX: 0, lastY: 0 };

  // Dragon flight keeps heading and momentum separate from the orbit camera.
  const dragonFlight={owner:null,speed:0,bank:0,pitch:0,glide:0,flap:0,phase:0};
  let currentRealm = null;
  let realmId = 'hub';
  let lightingMode = 0;
  let activePrompt = null;
  let stepTimer = 0;

  // Input state
  const keys = {};
  const touchStick = { x: 0, y: 0, active: false, id: null, ox: 0, oy: 0 };

  function setPlayerChar(charId) {
    player.charId = charId;
    if (player.mesh) scene.remove(player.mesh);
    player.mesh = E.createCharacter(charId);
    scene.add(player.mesh);
  }

  const DAY_SUN = 1.95, DAY_HEMI = .56;
  function setLightingMode(mode) {
    window.WWMap?.invalidate();
    lightingMode = mode;
    if (mode === 0) { // Golden Day
      hemi.intensity = DAY_HEMI;
      hemi.color.setHex(0xcce4f7); hemi.groundColor.setHex(0x5d6b3f);
      sun.color.setHex(0xffd29a);
      sun.intensity = DAY_SUN;
      renderer.toneMappingExposure = 1.04;
      starField.visible = false;
      nightLights.forEach(l => l.intensity = 0);
      UI.showBanner('LIGHTING', 'Golden Day');
    } else if (mode === 1) { // Sunset
      hemi.intensity = 0.65;
      hemi.color.setHex(0xfdba74); hemi.groundColor.setHex(0x4a3525);
      sun.color.setHex(0xfb923c);
      sun.intensity = 1.45;
      renderer.toneMappingExposure = 1.0;
      starField.visible = false;
      nightLights.forEach(l => l.intensity = 1.2);
      UI.showBanner('LIGHTING', 'Weird Sunset');
    } else { // Cool Dark Night Mode
      hemi.intensity = 0.28;
      hemi.color.setHex(0x2d3f75); hemi.groundColor.setHex(0x0c1326);
      sun.color.setHex(0x7aa2f7);
      sun.intensity = 0.42;
      renderer.toneMappingExposure = 0.92;
      starField.visible = true;
      UI.showBanner('LIGHTING', 'Starry Night Mode');
    }
  }

  let waypoint = null;
  function setWaypoint(id) {
    const destination=W.DISTRICTS.find(d=>d.id===id),station=window.WWPlaces?.getStation(id);
    waypoint=destination?{...destination,x:station?.x??destination.x,z:station?.z??destination.z}:null;
    if(waypoint) UI.showBanner('DESTINATION SET',waypoint.name + (destination.imported?' - Follow the map; press E beside a ride or local':' - Find the green visitor sign; press E'));
  }
  function teleportTo(id){
    parachute.reset();
    if(id==='blocky')id=WWWorlds.BLOCKY_DISTRICTS[0].id;
    const d=W.DISTRICTS.find(d=>d.id===id);if(!d)return false;
    try{if(d.imported)currentRealm.imported.load(d);}catch(error){UI.showBanner('TRAVEL UNAVAILABLE','This area could not load. Try again.');return false;}
    const anchor=window.WWPlaces?.getStation(id)||d.entry||{x:d.x,y:0,z:d.z};let landing=null;
    const offsets=[[0,0]];for(const r of [1.5,3,5,8])for(let i=0;i<8;i++)offsets.push([Math.cos(i*Math.PI/4)*r,Math.sin(i*Math.PI/4)*r]);
    for(const [dx,dz]of offsets){const x=anchor.x+dx,z=anchor.z+dz,y=getGroundY(x,z,(anchor.y||0)+2),water=currentRealm.waterHeight?.(x,z);
      if(y<-50||!Number.isFinite(y)||(water!=null&&y<water-.7))continue;
      if(currentRealm.nativeBlocked?.(x,z,y+.15)||currentRealm.solids.some(s=>Math.abs(x-s.x)<s.hw+.4&&Math.abs(z-s.z)<s.hd+.4&&y<s.top&&y+2>s.bottom))continue;
      landing={x,y:y+.12,z};break;
    }
    if(!landing){UI.showBanner('NO CLEAR LANDING','Try another destination.');return false;}
    if(['dragon','motorcycle'].includes(player.mount?.type)){player.mount.mesh.rotation.x=0;player.mount.mesh.rotation.z=0;}
    player.mount=null;Object.assign(player,landing,{vx:0,vy:0,vz:0,ry:Math.PI,gravityDir:1,onGround:false,swimming:false});
    dragonFlight.owner=null;activePrompt=null;for(const key of Object.keys(keys))keys[key]=false;
    player.mesh.position.set(player.x,player.y,player.z);player.mesh.rotation.set(0,player.ry,0);cam.yaw=0;cam.pitch=.16;
    document.getElementById('modalBackdrop').hidden=true;document.getElementById('modePill').hidden=true;document.getElementById('prompt').hidden=true;
    window.WWMap?.dispose();engineApi.preparePlayCamera();realmId=d.id;
    UI.state.visitedRealms.add(id);UI.refreshAvatars();setWaypoint(id);
    document.getElementById('placeName').textContent='Weird World! - '+d.name;
    A.setTrack(d.imported?(['library','dragon','toast'].includes(d.sourceId)?d.sourceId:['sea','brolly','gateway','euro'].includes(d.sourceId)?'sea':'hub'):(W.REALMS.find(r=>r.id===id)?.track||'hub'));
    A.updateEngine(false,0);A.updateWind(false,0);A.sfx.portal();UI.showBanner('ARRIVED',d.name+(d.imported?' - Walk freely; E rides / talks, G uses ride abilities':' - Press E at the visitor sign'));return true;
  }
  function getAltitude(){
    const ground=getGroundY(player.x,player.z,player.y);
    if(Number.isFinite(ground)&&ground>-100)return {height:Math.max(0,player.y-ground),surface:'ground'};
    const water=currentRealm.waterHeight?.(player.x,player.z)??currentRealm.meta.waterY??0;
    return {height:Math.max(0,player.y-water),surface:'water'};
  }
    // Teleport next to a point (another player): get off any ride, pick a free spot on a small ring around them so we don't overlap.
  function teleportNear(x,y,z){
      if(player.mount){const m=player.mount;try{WWFlight.reset(m);}catch(e){}if(['dragon','motorcycle'].includes(m.type)){m.mesh.rotation.x=0;m.mesh.rotation.z=0;}player.mount=null;try{A.updateEngine(false,0);}catch(e){}document.getElementById('modePill').hidden=true;}
      const free=(qx,qz,gy)=>{if(!(gy>-50))return false;if(currentRealm.nativeBlocked&&currentRealm.nativeBlocked(qx,qz,gy+.1,.5))return false;
        for(const sd of WWColliders.query(currentRealm,qx,qz,1)){let top=sd.top,bottom=sd.bottom;if(sd.fence){top=Math.max(top,3.2);bottom=Math.min(bottom,-.5);}
          if(top<=gy+STEP_UP||bottom>=gy+1.8)continue;const cx=Math.max(sd.x-sd.hw,Math.min(sd.x+sd.hw,qx)),cz=Math.max(sd.z-sd.hd,Math.min(sd.z+sd.hd,qz));if((qx-cx)**2+(qz-cz)**2<.55*.55)return false;}return true;};
      let best=null;const a0=Math.random()*Math.PI*2;
      for(const rad of [2.4,3.4,4.6])for(let k=0;k<8&&!best;k++){const an=a0+k*Math.PI/4,qx=x+Math.cos(an)*rad,qz=z+Math.sin(an)*rad,gy=getGroundY(qx,qz,y+1.5);if(free(qx,qz,gy))best={x:qx,z:qz,gy};}
      if(!best){const gy=getGroundY(x,z,y+1.5);best={x:x+2.4,z,gy:Number.isFinite(gy)?gy:y};}
      const air=y>best.gy+3;                       // they're flying / parachuting: arrive in the air beside them
      player.x=best.x;player.z=best.z;player.y=air?y:best.gy+.05;
      player.vx=player.vy=player.vz=0;player.onGround=!air;prevPose=null;lastPose=null;
      player.ry=Math.atan2(x-best.x,z-best.z);cam.yaw=player.ry+Math.PI;
      return {x:player.x,y:player.y,z:player.z};
    }
  function switchRealm(id) {
    if(currentRealm) {setWaypoint(id); return;}
    currentRealm = W.buildRealm('hub');
    try { WWColliders.augment(currentRealm); } catch (e) { console.warn('auto colliders skipped', e); }
    scene.add(currentRealm.group);
    scene.background = new THREE.Color(currentRealm.meta.bg);
    scene.fog = new THREE.FogExp2(currentRealm.meta.fog, .0024);
    waterMesh.position.y = currentRealm.meta.waterY;
    [player.x,player.y,player.z] = currentRealm.meta.spawn;
    cam.yaw=0;
    A.setTrack('hub');
    document.getElementById('placeName').textContent='Weird World! · Dragon Skylands';
  }

  function toggleGravityFlip() {
    player.gravityDir *= -1;
    player.onGround=false;
    parachute.reset();
    player.gravityCooldown = 2.5;
    A.sfx.gravity();
    player.vy = -player.gravityDir * 8;
    UI.completeMission('flip_gravity');
    UI.showBanner('GRAVITY FLIPPED!', player.gravityDir < 0 ? 'Upside-Down Sky Town' : 'Back to Earth');
  }

  function launchCatapult() {
    A.sfx.catapult();
    player.vy = 26;
    player.vz = -14;
    player.onGround = false;
    UI.completeMission('spoon_launch');
    UI.showBanner('WHEEE!', 'Jam Spoon Launch!');
  }

  let curStepUp = .55, curColTol = 1.5;
  function getGroundY(x, z, curY, noSolids) {
    let best = currentRealm?.groundHeight ? currentRealm.groundHeight(x,z,curY) : -999;
    if (!currentRealm) return best;

    // Platforms
    for (const c of currentRealm.colliders) {
      if (Math.abs(x - c.x) <= c.hw + 0.35 && Math.abs(z - c.z) <= c.hd + 0.35) {
        if (curY >= c.topY - (window.WWAdventures?.state()?.id==='books'?.45:curColTol) && c.topY > best) best = c.topY;
      }
    }

    // Low solid objects (benches, curbs, crates, roofs you land on) can be stood on: step up small ones, land on any from above.
    if (!noSolids && currentRealm.solids) for (const s of WWColliders.query(currentRealm, x, z, .3)) {
      if (s.fence || s.top <= best || curY < s.top - curStepUp - .01 || s.top - s.bottom < .2) continue;
      if (Math.abs(x - s.x) <= s.hw + .1 && Math.abs(z - s.z) <= s.hd + .1) best = s.top;
    }

    // Cyan Energy Sky-Ramp
    for (const r of currentRealm.ramps) {
      if (Math.abs(x - r.x) <= r.hw) {
        const minZ = Math.min(r.startZ, r.endZ);
        const maxZ = Math.max(r.startZ, r.endZ);
        if (z >= minZ && z <= maxZ) {
          const t = (r.startZ - z) / (r.startZ - r.endZ);
          const ry = r.startY + t * (r.endY - r.startY);
          if (ry > best) best = ry;
        }
      }
    }
    return best;
  }

  // Is a walking-size body (radius .45, 1.8 tall) free of solids at this spot?
  function isSpotFree(x, y, z) {
    if (currentRealm.nativeBlocked?.(x, z, y, .45)) return false;
    for (const sd of WWColliders.query(currentRealm, x, z, 1)) {
      let top = sd.top, bottom = sd.bottom;
      if (sd.fence) { top = Math.max(top, 3.2); bottom = Math.min(bottom, -.5); }
      if (top <= y + STEP_UP || bottom >= y + 1.8) continue;
      if (Math.abs(x - sd.x) < sd.hw + .45 && Math.abs(z - sd.z) < sd.hd + .45) return false;
    }
    return true;
  }
  function findFreeSpot(x, y, z) {
    if (isSpotFree(x, y, z)) return { x, z };
    for (const r of [1.2, 2.2, 3.2, 4.5]) for (let k = 0; k < 16; k++) {
      const a = k * Math.PI / 8, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
      if (getGroundY(px, pz, y) > -50 && isSpotFree(px, y, pz)) return { x: px, z: pz };
    }
    return null;
  }

  function interact() {
    if (UI.advanceDialog()) return;
    if (player.mount) {
      // Only get off where there is room: look for the nearest free spot (not inside a wall / building / prop).
      const spot = findFreeSpot(player.x, player.y, player.z);
      if (!spot) { UI.showBanner('NO ROOM TO GET OFF', 'Move to open ground first, then press E again.'); return; }
      if (spot.x !== player.x || spot.z !== player.z) { player.x = spot.x; player.z = spot.z; prevPose = null; lastPose = null; }
      A.sfx.dismount();WWFlight.reset(player.mount);
      if(['dragon','motorcycle'].includes(player.mount.type)){player.mount.mesh.rotation.x=0;player.mount.mesh.rotation.z=0;}
      player.mount = null;
      A.updateEngine(false, 0);
      document.getElementById('modePill').hidden = true;
      return;
    }
    if (!activePrompt) return;
    activePrompt.action();
  }

  function updatePrompt() {
    const pEl = document.getElementById('prompt');
    const pTxt = document.getElementById('promptText');
    activePrompt = null;

    if (player.mount || UI.isModalOpen() || !document.getElementById('dialog').hidden) {
      pEl.hidden = true;
      return;
    }

    let bestDist = 3.8;
    // Check vehicles & dragons (boats get wider reach so players can board from docks, shore, or water)
    for (const v of currentRealm.vehicles) {
      const horiz = Math.hypot(player.x - v.x, player.z - v.z);
      const vert = Math.abs(player.y - v.y);
      const maxReach = Math.max(3.8, v.isBoat ? 6.2 : 0, v.native?.reach ? v.native.reach * (v.zone?.d?.scale || 1) : 0);
      if (horiz < maxReach && vert < 3.6 && horiz < bestDist + (v.isBoat ? 2.4 : 0)) {
        bestDist = horiz;
        activePrompt = {
          label: (v.isBoat ? 'Sail ' : 'Ride ') + (v.mesh.userData.displayName||(v.type.charAt(0).toUpperCase()+v.type.slice(1))),
          action: () => {
            WWFlight.reset(v);player.mount = v;if(v.type==='motorcycle'){v.driveSpeed=0;v.steerAngle=0;v.bikeFlying=false;v.canFly=false;v.flightHeld=!!keys[' '];cam.yaw=v.ry+Math.PI;}
            player.x=v.x;player.y=v.y;player.z=v.z;player.ry=v.ry;player.vx=player.vy=player.vz=0;player.swimming=false;
            if(['toast','cloud','clothespin'].includes(v.type))v.flightSpeed=0;if(v.native?.onEnter)v.native.onEnter(v.native);
            A.sfx.mount();
            const mp = document.getElementById('modePill');
            mp.textContent = `${v.isBoat ? 'Sailing' : 'Riding'} ${v.type.toUpperCase()} · WASD to ${v.isBoat ? 'sail' : 'move'} · ${isTouchDevice?'tap ACT':'E'} to dismount`;
            mp.hidden = false;
            if (v.type === 'dragon') {
              A.sfx.dragon();
              UI.completeMission('fly_dragon');
            }
          }
        };
      }
    }

    // Check interactables (portals, gravity button, spoon catapult)
    for (const it of currentRealm.interactables) {
      if(it.service)continue;
      const dist = Math.hypot(player.x - it.x, player.z - it.z,player.y-(it.y||0));
      if (dist < it.r && dist < bestDist) {
        bestDist=dist;activePrompt = { label: it.label, action: () => it.onUse(engineApi) };
      }
    }

    // Check NPCs
    for (const n of currentRealm.npcs) {
      const dist = Math.hypot(player.x - n.x, player.z - n.z,player.y-(n.y||0));
      if (dist < 3.4 && dist < bestDist) {
        bestDist=dist;activePrompt = {
          label: 'Talk to ' + n.name,
          action: () => {
            A.sfx.click();
            if(n.charId==='sam')WWSam.show(engineApi);else UI.showDialog(n.charId, n.name, n.lines);
          }
        };
      }
    }

    for(const it of currentRealm.interactables.filter(it=>it.service)){const distance=Math.hypot(player.x-it.x,player.z-it.z,player.y-(it.y||0));if(distance<Math.min(it.r,bestDist)){bestDist=distance;activePrompt={label:it.label,action:()=>it.onUse(engineApi)};}}

    if (activePrompt) {
      pTxt.textContent = activePrompt.label;
      pEl.hidden = false;
    } else {
      pEl.hidden = true;
    }
  }

  // ==================== INPUT LISTENERS (Desktop + Laptop + Touch) ====================
  // G toggles the personal glider; mounted rides keep their own G action.
  window.addEventListener('keydown', (e) => {
    if (e.key.toLowerCase() !== 'g' || e.repeat || document.activeElement?.tagName === 'INPUT') return;
    if (document.body.classList.contains('titleOn') || UI.isModalOpen()) return;
    if (player.mount) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    togglePlayerGlide();
  }, true);
  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (e.repeat && ['e','m','t','p','f'].includes(k)) return;
    if ([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(k) && document.activeElement?.tagName !== 'INPUT') e.preventDefault();
    if (k === 'f' && document.activeElement?.tagName !== 'INPUT') document.getElementById('btnFull').click();
    if (document.activeElement && document.activeElement.tagName === 'INPUT') {
      if (k === 'escape') { document.activeElement.blur(); document.getElementById('chatModal').hidden = true;document.getElementById('modalBackdrop').hidden=true; }
      return;
    }
    if (k === ' ' && !e.repeat) jumpBuf = JUMP_BUFFER;
    keys[k] = true;
    if(k==='x'&&!e.repeat&&player.mount?.canFly&&!UI.isModalOpen()){const mode=WWFlight.toggle();UI.showBanner('FLIGHT: '+mode.toUpperCase(),mode==='level'?'Auto-level and hover assistance':'Expert controls: arrows pitch / roll; X returns to Level');}
    if(k===' '&&!e.repeat&&player.mount?.type==='motorcycle'&&!UI.isModalOpen()&&document.getElementById('dialog').hidden)player.mount.flightRequested=true;
    if (k === 'escape') { document.getElementById('modalBackdrop').hidden = true; document.getElementById('chatModal').hidden = true; document.getElementById('profilePopover').hidden = true; document.getElementById('peoplePopover').hidden = true; }
    if (k === 'e' || (k === ' ' && !document.getElementById('dialog').hidden)) {
      e.preventDefault();
      interact();
    } else if (k === 'm') {
      UI.openMapModal();
    } else if (k === 't') {
      e.preventDefault();
      document.getElementById('btnChat').click();
    } else if (k === 'p') {
      document.getElementById('btnPeople').click();
    } else if (k === 'g' && player.mount?.nativeAction) {
      player.mount.nativeAction();
    } else if (k === 'r') {
      const [sx, sy, sz] = currentRealm.meta.spawn;
      player.x = sx; player.y = sy; player.z = sz;
      player.vx = player.vy = player.vz = 0;
    }
  });
  window.addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });

  window.addEventListener('blur', () => { Object.keys(keys).forEach(k => keys[k] = false); cam.dragging = false; });

  // Laptop & Desktop Mouse Drag + Optional Pointer Lock + Scroll Zoom
  canvas.addEventListener('mousedown', (e) => {
    if (UI.isModalOpen()) return;
    cam.dragging = true;
    cam.lastX = e.clientX;
    cam.lastY = e.clientY;
  });
  window.addEventListener('mousemove', (e) => {
    if (document.pointerLockElement === canvas) {
      cam.yaw -= e.movementX * 0.0032 * player.gravityDir;
      cam.pitch = Math.max(-0.25, Math.min(1.15, cam.pitch + e.movementY * 0.0028));
    } else if (cam.dragging) {
      const dx = e.clientX - cam.lastX;
      const dy = e.clientY - cam.lastY;
      cam.lastX = e.clientX;
      cam.lastY = e.clientY;
      cam.yaw -= dx * 0.0055 * player.gravityDir;
      cam.pitch = Math.max(-0.25, Math.min(1.15, cam.pitch + dy * 0.0045));
    }
  });
  window.addEventListener('mouseup', () => { cam.dragging = false; });
  canvas.addEventListener('wheel', (e) => {
    cam.dist = Math.max(2.5, Math.min(24, cam.dist + e.deltaY * 0.01));
  }, { passive: true });

  // Touch stick & buttons
  const stickEl = document.getElementById('stick');
  const knobEl = document.getElementById('knob');
  const resetStick = () => { touchStick.active = false; touchStick.id = null; touchStick.x = touchStick.y = 0; knobEl.style.transform = ''; };
  stickEl.addEventListener('touchstart', (e) => {
    if (touchStick.active) return;
    const t = e.changedTouches[0];
    touchStick.active = true;
    touchStick.id = t.identifier;
    const rect = stickEl.getBoundingClientRect();
    touchStick.ox = rect.left + rect.width / 2;
    touchStick.oy = rect.top + rect.height / 2;
    touchStick.r = Math.max(30, rect.width / 2 - 14);
    moveStick(t);
    e.preventDefault();
  }, { passive: false });
  function moveStick(t) {
    const dx = t.clientX - touchStick.ox;
    const dy = t.clientY - touchStick.oy;
    const r = touchStick.r || 36;
    const mag = Math.min(r, Math.hypot(dx, dy));
    const ang = Math.atan2(dy, dx);
    const nx = Math.cos(ang) * mag;
    const ny = Math.sin(ang) * mag;
    knobEl.style.transform = `translate(${nx}px, ${ny}px)`;
    touchStick.x = nx / r;
    touchStick.y = ny / r;
  }
  window.addEventListener('touchmove', (e) => {
    if (!touchStick.active) return;
    for (const t of e.changedTouches) if (t.identifier === touchStick.id) moveStick(t);
  }, { passive: true });
  // Only let go of the stick when the finger that holds it lifts (other fingers can press JUMP / ACT meanwhile).
  const endStick = (e) => { for (const t of e.changedTouches) if (t.identifier === touchStick.id) resetStick(); };
  window.addEventListener('touchend', endStick);
  window.addEventListener('touchcancel', endStick);

  // Drag anywhere on the world with one finger to look around; pinch with two fingers to zoom.
  const lookTouches = new Map();
  let pinchStart = 0, pinchDist = 0;
  canvas.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'touch' || UI.isModalOpen()) return;
    lookTouches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (lookTouches.size === 2) { const [a, b] = [...lookTouches.values()]; pinchStart = Math.hypot(a.x - b.x, a.y - b.y); pinchDist = cam.dist; }
    try { canvas.setPointerCapture(e.pointerId); } catch {}
  });
  canvas.addEventListener('pointermove', (e) => {
    const prev = lookTouches.get(e.pointerId);
    if (!prev || e.pointerType !== 'touch') return;
    const cur = { x: e.clientX, y: e.clientY };
    lookTouches.set(e.pointerId, cur);
    if (lookTouches.size >= 2) {
      const [a, b] = [...lookTouches.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinchStart > 0) cam.dist = Math.max(2.5, Math.min(24, pinchDist * pinchStart / Math.max(20, d)));
      return;
    }
    cam.yaw -= (cur.x - prev.x) * 0.0065 * player.gravityDir;
    cam.pitch = Math.max(-0.25, Math.min(1.15, cam.pitch + (cur.y - prev.y) * 0.0055));
  });
  const endLook = (e) => { lookTouches.delete(e.pointerId); pinchStart = 0; };
  canvas.addEventListener('pointerup', endLook);
  canvas.addEventListener('pointercancel', endLook);
  // Stop iOS Safari from zooming the page with a pinch.
  for (const ev of ['gesturestart', 'gesturechange']) document.addEventListener(ev, (e) => e.preventDefault());

  document.getElementById('bAct').addEventListener('click', interact);
  // JUMP behaves exactly like holding the Space key (jump, climb with a dragon, take off / land a bike).
  const holdKey = (el, key, code) => {
    let down = false;
    const press = (e) => { if (down) return; down = true; e.preventDefault(); el.classList.add('pressed'); keys[key] = true; window.dispatchEvent(new KeyboardEvent('keydown', { key, code, bubbles: true })); };
    const release = (e) => { if (!down) return; down = false; e && e.preventDefault && e.preventDefault(); el.classList.remove('pressed'); keys[key] = false; window.dispatchEvent(new KeyboardEvent('keyup', { key, code, bubbles: true })); };
    el.addEventListener('pointerdown', press);
    el.addEventListener('pointerup', release);
    el.addEventListener('pointercancel', release);
    el.addEventListener('pointerleave', release);
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    return release;
  };
  holdKey(document.getElementById('bJump'), ' ', 'Space');
  holdKey(document.getElementById('bUp'), 'q', 'KeyQ');
  holdKey(document.getElementById('bDown'), 'c', 'KeyC');
  function togglePlayerGlide(){
    const started=parachute.toggleGlide(player),state=parachute.state(),pill=document.getElementById('modePill');
    if(state.gliding){pill.hidden=false;pill.textContent='WINGS OUT · WASD to steer · G to fold wings';}
    else if(!started){pill.hidden=false;pill.textContent=player.mount?'Get off your ride to glide':player.swimming?'Leave the water to glide':'Glide unavailable here';setTimeout(()=>{if(!parachute.state().gliding)pill.hidden=true;},1800);}
    else pill.hidden=true;
  }
  document.getElementById('bGlide')?.addEventListener('click',togglePlayerGlide);
  document.getElementById('prompt').addEventListener('click', interact);
  // After a mouse click, drop keyboard focus from the button so Space (jump) can't "press" it again by accident.
  document.addEventListener('click', (e) => { const btn = e.target.closest && e.target.closest('button'); if (btn && e.detail > 0 && !document.body.classList.contains('titleOn')) btn.blur(); });

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });
  // Phones report the new size a moment after rotating, so re-check a few times (and when the browser bars hide/show).
  window.addEventListener('orientationchange', () => [60, 250, 600].forEach(ms => setTimeout(() => window.dispatchEvent(new Event('resize')), ms)));
  if (window.visualViewport) window.visualViewport.addEventListener('resize', () => window.dispatchEvent(new Event('resize')));

  // Steady framerate: if the device struggles, quietly render fewer pixels (and later, no soft shadows).
  // If it recovers, bring the sharpness back. Looks the same, just a little softer on slow phones.
  let slowTime = 0, fastTime = 0, perfSamples = 0, perfLevel = 0;
  const minPixelRatio = 1, nativeRatio = () => Math.min(window.devicePixelRatio || 1, maxPixelRatio);
  function applyPixelRatio(r) { pixelRatio = r; renderer.setPixelRatio(r); renderer.setSize(window.innerWidth, window.innerHeight); }
  function adaptQuality(rawDt) {
    if (document.hidden || document.body.classList.contains('titleOn') || rawDt > 0.5) { slowTime = fastTime = 0; return; }
    if (perfSamples++ < 90) return; // let the world finish loading first
    if (rawDt > 0.034) { slowTime += rawDt; fastTime = 0; } else if (rawDt < 0.022) { fastTime += rawDt; slowTime = Math.max(0, slowTime - rawDt * 2); }
    if (slowTime > 1.5) {
      slowTime = 0;
      if (pixelRatio > minPixelRatio + 0.01) applyPixelRatio(Math.max(minPixelRatio, pixelRatio - 0.2));
      else if (perfLevel === 0) { perfLevel = 1; renderer.shadowMap.enabled = false; scene.traverse(o => { if (o.material) [].concat(o.material).forEach(m => { m.needsUpdate = true; }); }); }
      else if (perfLevel === 1) { perfLevel = 2; finish.setLevel(2); scene.traverse(o => { if (o.material) [].concat(o.material).forEach(m => { m.needsUpdate = true; }); }); } // last resort: no post-processing at all
    } else if (fastTime > 6 && perfLevel === 0 && pixelRatio < nativeRatio() - 0.01) {
      fastTime = 0; applyPixelRatio(Math.min(nativeRatio(), pixelRatio + 0.1));
    }
  }

  // ==================== MAIN GAME LOOP ====================
  // ==================== FIXED-TIMESTEP PHYSICS ====================
  // The simulation always advances in 1/60 s steps, so walking speed, jump height and collisions are identical at
  // 30, 60 or 144 fps. The picture is drawn at the real frame rate by blending between the last two physics steps.
  const H = 1 / 60;
  const WALK_ACCEL = 15, AIR_ACCEL = 5, WALK_FRICTION = 13, AIR_FRICTION = 1.2;   // 1/s rates: quick but not instant, not icy
  const GRAVITY = 26, FALL_MULT = 1.65, CUT_MULT = 3.2, JUMP_SPEED = 11.5, MAX_FALL = 42;
  const COYOTE = .11, JUMP_BUFFER = .13, STEP_UP = .55, STEP_DOWN = .6;
  let bumpCool = 0, jumpBuf = 0, coyote = 0, jumpAge = 1, acc = 0, prevPose = null, lastPose = null, stepOff = 0, landKick = 0, camDip = 0, camGround = null, lastSafe = null, lastSafeT = 0, steerIn = 0;
  const flightIn = { pitch: 0, yaw: 0, roll: 0 };
  let ridingRail = false, inLen = 0, sprinting = false, horizSpeed = 0, ridingDragon = false, ridingBike = false, ridingAirToy = false, flightState = null;

  // Size of the thing that collides: circles (radius + offsets along the heading) and height.
  function bodyProfile(m) {
    if (!m) return { r: .38, off: [0], h: 1.8 };
    const t = m.type;
    if (t === 'dragon') return { r: 1.5, off: [1.3, -1.3], h: 2.6 };
    if (m.canFly || ['toast', 'cloud', 'clothespin'].includes(t)) return { r: .9, off: [.6, -.6], h: 1.8 };
    if (t === 'walkinghouse') return { r: 2.4, off: [0], h: 6 };
    if (m.isBoat) return { r: .9, off: [1.2, -1.2], h: 1.8 };
    if (t === 'car') return { r: .8, off: [1.1, -1.1], h: 1.8 };
    return { r: .5, off: [.75, -.55], h: 1.8 };       // motorcycle, scooter, hoverbike
  }

  function physicsStep(dt) {
    ridingRail=!!player.mount?.isRail;
    if(ridingRail){const throttle=UI.isModalOpen()?0:Math.max(-1,Math.min(1,(keys['w']||keys['arrowup']?1:0)-(keys['s']||keys['arrowdown']?1:0)-touchStick.y));player.mount.railStep(dt,throttle,true);player.x=player.mount.x;player.y=player.mount.y;player.z=player.mount.z;player.ry=player.mount.ry;player.vx=player.vy=player.vz=0;}
    // Movement input
    let inX = touchStick.x, inZ = touchStick.y;
    if (!UI.isModalOpen() && document.getElementById('dialog').hidden) {
      if (keys['w'] || keys['arrowup']) inZ -= 1;
      if (keys['s'] || keys['arrowdown']) inZ += 1;
      if (keys['a'] || keys['arrowleft']) inX -= 1;
      if (keys['d'] || keys['arrowright']) inX += 1;
    }
    const bikeTurn=Math.max(-1,Math.min(1,inX)),bikeThrottle=Math.max(-1,Math.min(1,-inZ));
    steerIn+=(bikeTurn-steerIn)*(1-Math.exp(-dt*9)); // eases steering in/out so the bike is easy to control
    inLen = Math.hypot(inX, inZ);
    if (inLen > 1) { inX /= inLen; inZ /= inLen; }

    sprinting = !!(keys['shift']);
    const baseSpeed = player.mount ? (player.mount.maxSpeed || 20) * (sprinting ? 1.35 : 1) : (player.swimming ? (sprinting?6:4) : (sprinting ? 12.5 : 8.0)) * (!player.mount ? (window.WWPlaces?.speedMultiplier()||1) : 1);

    // Camera-relative movement direction
    const forwardX = -Math.sin(cam.yaw), forwardZ = -Math.cos(cam.yaw);
    const rightX = Math.cos(cam.yaw)*player.gravityDir, rightZ = -Math.sin(cam.yaw)*player.gravityDir;
    const moveX = (forwardX * -inZ + rightX * inX);
    const moveZ = (forwardZ * -inZ + rightZ * inX);

    ridingDragon=player.mount?.type==='dragon';ridingBike=player.mount?.type==='motorcycle';ridingAirToy=['toast','cloud','clothespin'].includes(player.mount?.type);
    { const dn=document.getElementById('bDown'),up=document.getElementById('bUp'),flying=!!player.mount?.canFly&&!ridingRail&&(!ridingBike||player.mount.bikeFlying);if(dn)dn.hidden=!flying;if(up)up.hidden=!(flying&&ridingBike); }
    {const glideBtn=document.getElementById('bGlide');if(glideBtn){glideBtn.hidden=!!player.mount||player.gravityDir<0||player.swimming;glideBtn.textContent=parachute.state().gliding?'FOLD WINGS':'GLIDE';}}
    const flightButton=document.getElementById('flightMode');if(flightButton){flightButton.hidden=!player.mount?.canFly;flightButton.textContent='Flight: '+WWFlight.settings.mode.toUpperCase()+' (X)';}
    document.getElementById('modePill').classList.toggle('dragon-flight-pill',ridingDragon||ridingBike||ridingAirToy);
    flightState=null;
    const flyingRide=!!player.mount?.canFly&&!ridingRail&&(!ridingBike||player.mount.bikeFlying);
    const flightControls=()=>{
      const bike=ridingBike,enabled=!UI.isModalOpen()&&document.getElementById('dialog').hidden;
      const thr=enabled?((bike?keys['q']:keys[' '])? .65:(keys['c']||keys['control']||(bike&&keys['shift']))?-.8:0):0;
      const input={thr,pitch:enabled?Math.max(-1,Math.min(1,inZ)):0,yaw:enabled?Math.max(-1,Math.min(1,touchStick.x+(keys['d']?1:0)-(keys['a']?1:0))):0,roll:enabled?((keys['arrowright']?1:0)-(keys['arrowleft']?1:0)):0,boost:enabled&&!!(bike?keys['b']:keys['shift']),prec:!!keys['alt']};
      { const k=1-Math.exp(-dt*7); flightIn.pitch+=(input.pitch-flightIn.pitch)*k; flightIn.yaw+=(input.yaw-flightIn.yaw)*k; flightIn.roll+=(input.roll-flightIn.roll)*k; input.pitch=flightIn.pitch; input.yaw=flightIn.yaw; input.roll=flightIn.roll; } // momentum: stick changes ease in instead of snapping
      // A small coordinated bank makes A/D turns feel natural in beginner mode.
      if(WWFlight.settings.mode==='level'&&!input.roll)input.roll=input.yaw*.3;
      flightState=WWFlight.step(player.mount,player,input,dt);
      document.getElementById('modePill').hidden=true;
      return flightState;
    };
    if(flyingRide){
      if(ridingBike){const pressed=!!keys[' '];if(player.mount.flightRequested||(pressed&&!player.mount.flightHeld)){player.mount.flightRequested=false;player.mount.bikeFlying=false;player.mount.canFly=false;WWFlight.reset(player.mount);}player.mount.flightHeld=pressed;}
      flightControls();
      if(ridingDragon){dragonFlight.speed=Math.hypot(player.vx,player.vz);dragonFlight.pitch=flightState.pitch;dragonFlight.bank=flightState.bank;dragonFlight.glide=!keys[' '];dragonFlight.phase+=dt*(keys[' ']?5.8:2.8);const beat=Math.floor(dragonFlight.phase/(Math.PI*2));if(!dragonFlight.glide&&beat!==dragonFlight.flap)A.sfx.flap();dragonFlight.flap=beat;}
    } else if(ridingBike){
      const bike=player.mount,enabled=!UI.isModalOpen()&&document.getElementById('dialog').hidden;
      const throttle=enabled?bikeThrottle:0,turn=enabled?steerIn:0;
      bike.driveSpeed=Number.isFinite(bike.driveSpeed)?bike.driveSpeed:0;
      const flightPressed=enabled&&!!keys[' '];
      if(bike.flightRequested||(flightPressed&&!bike.flightHeld)){bike.flightRequested=false;bike.bikeFlying=!bike.bikeFlying;bike.canFly=bike.bikeFlying;if(bike.bikeFlying){bike.flightHeight=player.y+5;player.vy=4;WWFlight.reset(bike);A.sfx.jump();}}
      bike.flightHeld=flightPressed;
      const braking=enabled&&sprinting&&!bike.bikeFlying;
      const target=braking?0:throttle>0.05?(bike.bikeFlying?20:14)*(1-Math.abs(turn)*.22):throttle<-.05?(bike.driveSpeed>.1?0:-3):0;
      const rate=braking?26:throttle<0&&bike.driveSpeed>0?22:throttle>0?18:8;
      bike.driveSpeed+=Math.sign(target-bike.driveSpeed)*Math.min(Math.abs(target-bike.driveSpeed),rate*dt);
      bike.steerAngle+=( -turn*.34-(bike.steerAngle||0))*(1-Math.exp(-dt*6));
      player.ry-=turn*dt*1.25*Math.min(1,Math.abs(bike.driveSpeed)/4)*(bike.driveSpeed<0?-1:1);
      player.vx=Math.sin(player.ry)*bike.driveSpeed;player.vz=Math.cos(player.ry)*bike.driveSpeed;
      const pill=document.getElementById('modePill');pill.hidden=false;pill.textContent=isTouchDevice?(bike.bikeFlying?'Flying bike · '+Math.round(getAltitude().height)+' m up':'Motorcycle')+' | '+Math.round(Math.abs(bike.driveSpeed)*3.6)+' km/h | Stick drives | JUMP takes off':(bike.bikeFlying?'Flying bike ? '+Math.round(getAltitude().height)+' m above '+getAltitude().surface:'Motorcycle')+' | '+Math.round(Math.abs(bike.driveSpeed)*3.6)+' km/h | W/S drive | A/D steer | Space fly / land | Q climb | Shift descend / brake';
    } else if (inLen > 0.05 && !ridingRail) {
      const planted = player.onGround || player.swimming;
      const response = 1-Math.exp(-dt*(player.mount ? (player.mount.type === 'motorcycle' ? 4 : 9) : (planted ? WALK_ACCEL : AIR_ACCEL)));
      player.vx += (moveX*baseSpeed-player.vx)*response;
      player.vz += (moveZ*baseSpeed-player.vz)*response;
      const targetRy = Math.atan2(moveX, moveZ);
      let diff = targetRy - player.ry;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      player.ry += diff * Math.min(1, dt * 12);
      if(player.mount?.type==='motorcycle')player.mount.steerAngle=Math.max(-.4,Math.min(.4,diff));
    } else {
      const drag = Math.exp(-dt * ((player.onGround || player.swimming || player.mount) ? WALK_FRICTION : AIR_FRICTION));
      player.vx *= drag;
      player.vz *= drag;
      if (Math.abs(player.vx) < .01) player.vx = 0;
      if (Math.abs(player.vz) < .01) player.vz = 0;
    }

    horizSpeed = Math.hypot(player.vx, player.vz);
    A.updateWind(ridingDragon||ridingAirToy||(ridingBike&&player.mount.bikeFlying),horizSpeed/28);

    // Flying vs Ground Gravity
    if(flightState||parachute.state().gliding){ /* Flight controllers integrate their own vertical motion. */
    } else if(ridingRail){player.vy=0;
    } else {
      // Snappy jump: coyote time (can still jump just after leaving a ledge), jump buffering (a press just before
      // landing still jumps), variable height (let go early = shorter hop) and faster falling than rising.
      const gd = player.gravityDir;
      coyote = player.onGround ? COYOTE : Math.max(0, coyote - dt);
      jumpBuf = Math.max(0, jumpBuf - dt);
      jumpAge += dt;
      if (((jumpBuf > 0 && coyote > 0) || (keys[' '] && player.onGround)) && !ridingBike) {
        player.vy = JUMP_SPEED * gd; player.onGround = false; coyote = 0; jumpBuf = 0; jumpAge = 0;
        A.sfx.jump();
      }
      const rising = player.vy * gd > 0;
      const held = !!keys[' '];
      const grav = !rising ? GRAVITY * FALL_MULT : (!held && jumpAge > .07 ? GRAVITY * CUT_MULT : GRAVITY);
      player.vy -= grav * gd * dt;
      if (player.vy * gd < -MAX_FALL) player.vy = -MAX_FALL * gd;
    }

    if(player.swimming&&!player.mount&&keys[' ']&&inLen>.05&&!UI.isModalOpen()){
      const water=currentRealm.waterHeight?.(player.x,player.z);
      if(water!=null){const ledge=WWShore.find({x:player.x,y:player.y,z:player.z,dx:moveX,dz:moveZ,water,ground:getGroundY,clear:(x,z,y)=>!currentRealm.nativeBlocked?.(x,z,y)&&!currentRealm.solids.some(s=>Math.abs(x-s.x)<s.hw+.35&&Math.abs(z-s.z)<s.hd+.35&&y<s.top&&y+1.8>s.bottom)});if(ledge){Object.assign(player,ledge,{vy:0,swimming:false,onGround:true});A.sfx.land();}}
    }
    if (player.gravityCooldown > 0) player.gravityCooldown = Math.max(0, player.gravityCooldown - dt);
    player.noParachute = realmId === 'gravity' || player.gravityCooldown > 0;
    parachute.physics(player,getGroundY(player.x,player.z,player.y),dt,{
      forward:-inZ,
      turn:inX,
      flare:sprinting||!!keys[' '],
      dive:!!(keys['c']||keys['control']||keys['arrowdown'])
    });
    // ---------- Collision with walls, buildings and props (walking and every ride) ----------
    // The body is 1-2 circles (front/back of a vehicle) pushed out of every box it overlaps, in small sub-steps. That means:
    // no tunnelling at speed, sliding along walls, and being pushed out if you start (or dismount) inside something.
    const mnt = player.mount, isFlyingMount = !!mnt?.canFly;
    const prof = bodyProfile(mnt);
    const canStep = !isFlyingMount && player.gravityDir > 0 && player.onGround;
    curStepUp = mnt ? .35 : STEP_UP;                       // vehicles only roll up tiny curbs
    const stepAllow = canStep ? curStepUp : .05;
    const hx = Math.sin(player.ry), hz = Math.cos(player.ry);
    const nativeHit = () => { if (!currentRealm.nativeBlocked) return false; for (const o of prof.off) if (currentRealm.nativeBlocked(player.x + hx * o, player.z + hz * o, player.y, prof.r)) return true; return false; };
    let impact = 0;
    const pushOut = () => {
      for (let pass = 0; pass < 3; pass++) {
        let moved = false;
        for (const o of prof.off) {
          const qx = player.x + hx * o, qz = player.z + hz * o;
          for (const sd of WWColliders.query(currentRealm, qx, qz, prof.r + .3)) {
            let top = sd.top, bottom = sd.bottom;
            if (sd.fence) { if (!isFlyingMount) top = Math.max(top, 3.2); bottom = Math.min(bottom, -0.5); }
            const bodyLow = player.gravityDir < 0 ? player.y - prof.h : player.y;
            const bodyHigh = player.gravityDir < 0 ? player.y : player.y + prof.h;
            if (top <= bodyLow + stepAllow || bottom >= bodyHigh - .02) continue;   // ignore surfaces outside the body, including when upside down
            const cx = Math.max(sd.x - sd.hw, Math.min(sd.x + sd.hw, qx)), cz = Math.max(sd.z - sd.hd, Math.min(sd.z + sd.hd, qz));
            const dx = qx - cx, dz = qz - cz, d2 = dx * dx + dz * dz;
            if (d2 >= prof.r * prof.r) continue;
            let ux, uz, pen;
            if (d2 > 1e-8) { const dd = Math.sqrt(d2); ux = dx / dd; uz = dz / dd; pen = prof.r - dd; }
            else {   // centre is inside the box: leave through the nearest side
              const a1 = sd.x + sd.hw - qx, a2 = qx - (sd.x - sd.hw), a3 = sd.z + sd.hd - qz, a4 = qz - (sd.z - sd.hd), mn = Math.min(a1, a2, a3, a4);
              if (mn === a1) { ux = 1; uz = 0; pen = a1 + prof.r; } else if (mn === a2) { ux = -1; uz = 0; pen = a2 + prof.r; }
              else if (mn === a3) { ux = 0; uz = 1; pen = a3 + prof.r; } else { ux = 0; uz = -1; pen = a4 + prof.r; }
            }
            player.x += ux * pen; player.z += uz * pen; moved = true;
            const vn = player.vx * ux + player.vz * uz;
            if (vn < 0) { impact = Math.max(impact, -vn); player.vx -= vn * ux; player.vz -= vn * uz; }   // slide: drop only the part pushing into the wall
          }
        }
        if (!moved) break;
      }
    };
    // Spawned / teleported inside a voxel-zone wall: step out to the nearest free spot.
    if (nativeHit()) {
      const sx0 = player.x, sz0 = player.z; let freed = false;
      for (let rr = .4; rr <= 4 && !freed; rr += .4) for (let k = 0; k < 12 && !freed; k++) {
        player.x = sx0 + Math.cos(k * Math.PI / 6) * rr; player.z = sz0 + Math.sin(k * Math.PI / 6) * rr;
        if (!nativeHit()) freed = true;
      }
      if (!freed) { player.x = sx0; player.z = sz0; }
    }
    pushOut();
    const speedH = Math.max(Math.abs(player.vx), Math.abs(player.vz));
    const collisionSteps = Math.max(1, Math.min(14, Math.ceil(speedH * dt / .22)));
    for (let step = 0; step < collisionSteps; step++) {
      const dx = player.vx * dt / collisionSteps, dz = player.vz * dt / collisionSteps;
      const ox = player.x, oz = player.z;
      player.x += dx; if (nativeHit()) { player.x = ox; impact = Math.max(impact, Math.abs(player.vx)); player.vx = 0; }
      player.z += dz; if (nativeHit()) { player.z = oz; impact = Math.max(impact, Math.abs(player.vz)); player.vz = 0; }
      pushOut();
    }
    // Head-on hit: a vehicle loses most of its speed and the camera gives a small bump; glancing hits just slide.
    bumpCool = Math.max(0, bumpCool - dt);
    if (impact > 2.5 && mnt) {
      if (Number.isFinite(mnt.driveSpeed)) mnt.driveSpeed *= impact > 6 ? .35 : .7;
      if (impact > 5 && bumpCool === 0) { bumpCool = .4; landKick = Math.max(landKick, Math.min(.3, impact / 60)); try { A.sfx.land(); } catch (e) {} }
    }
    const prevY = player.y;
    player.y += player.vy * dt;
    // Head bump: moving up into the underside of a roof / bridge / balcony stops you instead of passing through it.
    if (player.gravityDir > 0 && player.vy > 0) {
      const headNow = player.y + prof.h, headPrev = prevY + prof.h;
      for (const o of prof.off) for (const sd of WWColliders.query(currentRealm, player.x + hx * o, player.z + hz * o, prof.r)) {
        if (sd.fence || sd.bottom < headPrev - .06 || sd.bottom > headNow || sd.top - sd.bottom < .15) continue;
        if (Math.abs(player.x + hx * o - sd.x) < sd.hw + prof.r * .7 && Math.abs(player.z + hz * o - sd.z) < sd.hd + prof.r * .7) { player.y = sd.bottom - prof.h - .01; player.vy = 0; break; }
      }
    }

    // Ground / Ramp collision
    const wasOnGround = player.onGround;
    curColTol = wasOnGround ? 1.5 : .35;   // airborne: don't snap up through a floor/roof from below
    const gY = getGroundY(player.x, player.z, Math.max(player.y, Math.min(prevY, player.y + 1.5)));
    curColTol = 1.5;
    if(ridingRail){player.onGround=true;} else if (player.gravityDir > 0) {
      const drop = player.y - gY;
      if (player.y <= gY) {
        if (!wasOnGround && player.vy < -6) { A.sfx.land(); landKick = Math.min(.35, -player.vy / 70); }
        if (wasOnGround && gY - player.y > .04 && gY - player.y <= 1.2) stepOff -= gY - player.y; // smooth small steps up
        player.y = gY;
        player.vy = 0;
        player.onGround = true;
      } else if (wasOnGround && player.vy <= 0 && drop <= STEP_DOWN && !flightState && !parachute.state().gliding && !player.swimming) {
        // Walking down a slope or off a small ledge: stay glued to the ground instead of bouncing / falling in steps.
        if (drop > .04) stepOff += drop;
        player.y = gY; player.vy = 0; player.onGround = true;
      } else {
        player.onGround = false;
      }
      // Cyan Sky-Ramp boost!
      if (currentRealm && currentRealm.ramps.length) {
        const r = currentRealm.ramps[0];
        if (Math.abs(player.x - r.x) <= r.hw && player.z <= r.startZ && player.z >= r.endZ && player.onGround) {
          if (player.mount && player.mount.type === 'hoverbike') {
            UI.completeMission('ride_bike');
          }
          if (horizSpeed > 6 && Math.random() < 0.15) A.sfx.ramp();
        }
      }
    } else {
      // Upside-down ceiling clamp in Gravity Flip Town
      if (player.y >= 20.5) {
        player.y = 20.5;
        player.vy = 0;
        player.onGround = true;
      } else player.onGround=false;
      const gDist = W.DISTRICTS.find(d => d.id === 'gravity');
      if (Math.abs(player.x - (gDist?.x ?? 0)) > 19 || Math.abs(player.z - (gDist?.z ?? 70)) > 19) {
        player.gravityDir = 1; player.vy = 0; player.onGround = false;
      }
    }

    // Water / Boat float or Void Respawn
    const localWater=currentRealm.waterHeight?.(player.x,player.z);
    const waterLevel=localWater ?? currentRealm.meta.waterY;
    const wasSwimming=!!player.swimming;player.swimming=false;
    if(!player.mount&&localWater!=null&&player.y<localWater-.65&&gY<localWater-.7){player.swimming=true;player.y=localWater-.65;player.vy=keys[' ']?4:0;player.onGround=false;}
    if(!player.mount&&(player.swimming||wasSwimming)){const pill=document.getElementById('modePill');pill.hidden=!player.swimming;pill.textContent='Swimming - move toward a low edge + Space to climb out';}
    if (player.mount && player.mount.isBoat && player.y < waterLevel + 0.15) {
      player.y = waterLevel + 0.15;
      player.vy = 0;
      player.onGround = true;
    } else if (player.y < -18 || !Number.isFinite(player.x + player.y + player.z) || Math.abs(player.x) > 6000 || Math.abs(player.z) > 6000) {
      // Fell out of the world: go back to the last safe spot you stood on (or the spawn).
      const [sx, sy, sz] = currentRealm.meta.spawn;
      player.x = sx; player.y = sy + 1.5; player.z = sz; player.mount = player.mount?.isRail ? player.mount : null;
      player.vx = player.vy = player.vz = 0; player.gravityDir = 1; stepOff = 0; prevPose = null;
      UI.showBanner('BACK ON TRACK', 'You fell off the world, so we put you back on solid ground.');
    } else if (player.onGround && !player.swimming && !player.mount && gY > -5) {
      lastSafeT += dt; if (lastSafeT > .5) { lastSafeT = 0; lastSafe = { x: player.x, y: player.y, z: player.z, realm: currentRealm }; }
    }

  }


  let lastT = performance.now();
  function loop(now) {
    requestAnimationFrame(loop);
    const rawDt = (now - lastT) / 1000;
    lastT = now;
    adaptQuality(rawDt);
    frame(rawDt, now / 1000, true);
  }
  function frame(rawDt, t, draw) {
    const dt = Math.min(0.05, rawDt);
    // Keep the atlas responsive on laptops and prevent flight drifting while planning.
    if(!document.getElementById('modalBackdrop').hidden&&(document.getElementById('modalBox').classList.contains('atlas-modal')||document.getElementById('modalBox').classList.contains('place-modal')||document.getElementById('modalBox').classList.contains('adventure-modal')||document.getElementById('modalBox').classList.contains('collection-modal'))){A.updateEngine(false,0);A.updateWind(false,0);acc=0;return;}
    if(currentRealm?.updateImported)currentRealm.updateImported(dt,t,player);

    // Gentle starter camera orbit
    if (document.body.classList.contains('titleOn')) {
      if (!document.getElementById('introVideo').hidden) return;
      currentRealm?.chunks.forEach(c=>{c.group.visible=Math.hypot(c.x,c.z)<110;c.moving.forEach(m=>m.visible=c.group.visible);});
      currentRealm?.animated.forEach(fn => fn(t, dt));
      currentRealm?.dragons.forEach(d => { const a=t*d.speed+d.phase; d.mesh.position.set((d.cx||0)+Math.cos(a)*d.radius,d.height+Math.sin(t)*1.5,(d.cz||0)+Math.sin(a)*d.radius); d.mesh.rotation.y=-a; E.animateDragon(d.mesh,t+d.phase,4); });
      camera.position.set(43+Math.sin(t*.055)*3, 31, 65);
      camera.lookAt(0,9,-29);
      bikeEffects.update(dt,null,false,0);
    skyDome.position.copy(camera.position);
      window.WWMultiplayer?.update(dt,t);
      if(draw)finish.render();
      acc=0;prevPose=null;
      return;
    }

    // Laptop keyboard camera turn fallback (Q/Z or J/L)
    if (!UI.isModalOpen()) {
      if (keys['q'] && player.mount?.type!=='motorcycle') cam.yaw += dt * 2.1 * player.gravityDir;
      if (keys['z']) cam.yaw -= dt * 2.1 * player.gravityDir;
    }

    // Run as many fixed steps as the elapsed time needs (at most 12, so a long stall can't spiral).
    if (lastPose && (Math.abs(player.x - lastPose.x) + Math.abs(player.z - lastPose.z) + Math.abs(player.y - lastPose.y) > 1e-6)) prevPose = null; // moved by something else (teleport / mount)
    acc += Math.min(rawDt, .2);
    let stepped = 0;
    while (acc >= H) {
      prevPose = { x: player.x, y: player.y, z: player.z, ry: player.ry };
      physicsStep(H);
      acc -= H;
      if (++stepped >= 12) { acc = 0; break; }
    }
    lastPose = { x: player.x, y: player.y, z: player.z, ry: player.ry };
    // Draw the in-between pose so motion is smooth at any refresh rate.
    const phys = lastPose;
    let ix = phys.x, iy = phys.y, iz = phys.z, iry = phys.ry;
    if (prevPose && !ridingRail) {
      const d = Math.abs(phys.x - prevPose.x) + Math.abs(phys.y - prevPose.y) + Math.abs(phys.z - prevPose.z);
      if (d < 3) {
        const a = acc / H;
        ix = prevPose.x + (phys.x - prevPose.x) * a; iy = prevPose.y + (phys.y - prevPose.y) * a; iz = prevPose.z + (phys.z - prevPose.z) * a;
        const dr = Math.atan2(Math.sin(phys.ry - prevPose.ry), Math.cos(phys.ry - prevPose.ry)); iry = prevPose.ry + dr * a;
      }
    }
    stepOff *= Math.exp(-dt * 12); if (Math.abs(stepOff) < .001) stepOff = 0;
    const ey = iy + stepOff;
    player.x = ix; player.y = ey; player.z = iz; player.ry = iry;
    // These flags can change between steps (mounting a ride), so refresh them for drawing.
    ridingDragon = player.mount?.type === 'dragon'; ridingBike = player.mount?.type === 'motorcycle'; ridingAirToy = ['toast', 'cloud', 'clothespin'].includes(player.mount?.type);
    if (!player.mount) flightState = null;
    window.WWMultiplayer?.update(dt, t);   // sends the interpolated position
    window.WWPlaces?.update(player,dt);
    window.WWAdventures?.update(player,dt);

    parachute.update(player,dt,t);
    // Update Player / Mount Mesh
    if (player.mount) {
      const m = player.mount;
      m.x = player.x; m.y = player.y; m.z = player.z; m.ry = player.ry;
      if(!m.isRail){m.mesh.position.set(m.x, m.y, m.z);m.mesh.rotation.y=m.ry;}
      if(['car','scooter'].includes(m.type))for(const wheel of m.mesh.userData.wheels||[])wheel.rotation.x+=horizSpeed*dt/.4;
      if(m.animate)m.animate(dt,t,horizSpeed,true,player.vy);
      if(m.type==='motorcycle'){const target=inLen>.05?(m.steerAngle||0):0;m.mesh.userData.frontAssembly.rotation.y+=(target-m.mesh.userData.frontAssembly.rotation.y)*(1-Math.exp(-dt*8));m.mesh.rotation.x+=((m.bikeFlying?Math.max(-.2,Math.min(.2,-player.vy*.025)):0)-m.mesh.rotation.x)*(1-Math.exp(-dt*6));m.mesh.rotation.z+=(-target*Math.min(1,horizSpeed/12)*.6-m.mesh.rotation.z)*(1-Math.exp(-dt*6));}
      if(ridingDragon){
        m.mesh.rotation.x=dragonFlight.pitch;m.mesh.rotation.z=dragonFlight.bank;
        const wings=m.native?.wings;
        if(wings)wings.forEach((wing,i)=>{wing.rotation.z=(i?1:-1)*(Math.sin(dragonFlight.phase)*(dragonFlight.glide?.10:.52)+.08);wing.rotation.y=0;});
      }

      if(flightState)m.mesh.quaternion.copy(flightState.q);
      const seatY = m.mesh.userData.seatY || 1.0;
      if(m.getSeat||m.mesh.userData.seatPoint){const seat=m.getSeat?m.getSeat():m.mesh.userData.seatPoint.getWorldPosition(new THREE.Vector3()),up=new THREE.Vector3(0,.76,0).applyQuaternion(m.mesh.quaternion);player.mesh.position.copy(seat.sub(up));}else {m.mesh.updateMatrixWorld(true);player.mesh.position.copy(m.mesh.localToWorld(new THREE.Vector3(0,(seatY-.76)/m.mesh.scale.y,0)));}
      player.mesh.rotation.y = player.ry;
      E.animateCharacter(player.mesh, t, horizSpeed, true);
      player.mesh.rotation.x=ridingDragon?dragonFlight.pitch:ridingBike?m.mesh.rotation.x:0;player.mesh.rotation.z=ridingDragon?dragonFlight.bank:m.type==='motorcycle'?m.mesh.rotation.z:0;
      player.mesh.userData.body.rotation.x=ridingDragon?.22:m.type==='motorcycle'?.18:0;

      if(flightState)player.mesh.quaternion.copy(flightState.q);
      if (m.type === 'motorcycle') {
        m.mesh.userData.wheels.forEach(w=>w.rotation.x += (m.driveSpeed??horizSpeed)*dt/(m.mesh.userData.wheelRadius||.54));
        A.updateEngine(true,horizSpeed/30);
      } else if (m.type === 'hoverbike') {
        const u = m.mesh.userData;
        const pulse = sprinting ? 1.6 + Math.sin(t * 35) * 0.4 : 0.8 + Math.sin(t * 20) * 0.2;
        if (u.flameL) u.flameL.scale.z = pulse;
        if (u.flameR) u.flameR.scale.z = pulse;
        A.updateEngine(true, horizSpeed / 20);
      } else if (m.type === 'dragon') {
        E.animateDragon(m.mesh, t, 4.4, {phase:dragonFlight.phase,glide:dragonFlight.glide});
        A.updateEngine(false,0);
      }
    } else {
      A.updateEngine(false, 0);
      player.mesh.position.set(player.x, player.y, player.z);
      dragonFlight.owner=null;player.mesh.rotation.x=0;
      player.mesh.rotation.y = player.ry;
      player.mesh.rotation.z = player.gravityDir < 0 ? Math.PI : 0;
      E.animateCharacter(player.mesh, t, horizSpeed, false);
      player.mesh.userData.body.rotation.x=player.swimming?-.25:0;
      if (player.onGround && horizSpeed > 1.5) {
        stepTimer -= dt;
        if (stepTimer <= 0) {
          A.sfx.step();
          stepTimer = sprinting ? 0.22 : 0.34;
        }
      }
    }

    // Animate world elements, wild dragons, and collectibles
    if (currentRealm) {
      currentRealm.animated.forEach(fn => fn(t, dt));
      currentRealm.dragons.forEach(d => {
        const ang = t * d.speed + d.phase;
        d.mesh.position.set((d.cx||0)+Math.cos(ang) * d.radius, d.height + Math.sin(t * 2) * 1.5, (d.cz||0)+Math.sin(ang) * d.radius);
        d.mesh.rotation.y = -ang;
        E.animateDragon(d.mesh, t + d.phase, 5.5);
      });
      currentRealm.collectibles.forEach(col => {
        if (col.collected) return;
        const cKey = col._key || (col._key = Math.round(col.x) + ',' + Math.round(col.y) + ',' + Math.round(col.z));
        if (!col._checkedSave) {
          col._checkedSave = true;
          if (UI.isCrystalCollected?.(cKey)) { col.collected = true; col.mesh.visible = false; return; }
        }
        col.mesh.rotation.y += dt * 2.2;
        col.mesh.position.y = col.y + Math.sin(t * 3 + col.x) * 0.22;
        if (Math.hypot(player.x - col.x, player.z - col.z) < 1.8 && Math.abs(player.y - col.y) < 2.2) {
          col.collected = true;
          col.mesh.visible = false;
          UI.markCrystalCollected?.(cKey);
          UI.addWallet(col.value, 'Collected Sky Crystal!');
        }
      });
      updatePrompt();
    }

    // District discovery never reloads the scene or changes your mount.
    const district = W.DISTRICTS.find(d => Math.hypot(player.x-d.x,player.z-d.z)<(d.radius||39));
    const districtId = district?.id || 'meadows';
    if(realmId!==districtId){
      realmId=districtId;
      document.getElementById('placeName').textContent='Weird World! · '+(district?.name || 'Open Meadows');
      if(district){UI.state.visitedRealms.add(district.id);UI.refreshAvatars();if(district.imported)A.setTrack(['library','dragon','toast'].includes(district.sourceId)?district.sourceId:['sea','brolly','gateway','euro'].includes(district.sourceId)?'sea':'hub');else A.setTrack(W.REALMS.find(r=>r.id===district.id)?.track||'hub');if(district.id==='toast'||district.id==='bw-toast')UI.completeMission('visit_toast');}
      if(player.gravityDir<0&&districtId!=='gravity'){player.gravityDir=1;player.vy=0;}
    }
    const regionNight=!!district?.info?.night&&lightingMode===0;
    const isDarkNight=regionNight||lightingMode===2;
    starField.visible=isDarkNight;
    if(isDarkNight)starField.position.copy(camera.position);
    skyDome.material.color.lerp(new THREE.Color(isDarkNight?0x161f42:lightingMode===1?0xffd5bc:0xffffff),Math.min(1,dt*2));
    if(lightingMode===0){sun.intensity+=((regionNight?.45:DAY_SUN)-sun.intensity)*Math.min(1,dt*2);hemi.intensity+=((regionNight?.28:DAY_HEMI)-hemi.intensity)*Math.min(1,dt*2);}
    const fogTarget=new THREE.Color(isDarkNight?0x0c1328:currentRealm.meta.fog);if(!isDarkNight&&lightingMode===0&&!/^(space|library)$/.test(currentRealm.meta.id))fogTarget.lerp(HORIZON,.62);scene.fog.color.lerp(fogTarget,Math.min(1,dt*2));
    // Snap the 3 warm street-light PointLights to the nearest street lamps when in Night or Sunset mode.
    if((isDarkNight||lightingMode===1)&&currentRealm?.nightLamps?.length){
      const near=currentRealm.nightLamps.map(l=>({l,d:Math.hypot(l.x-player.x,l.z-player.z)})).sort((a,b)=>a.d-b.d);
      nightLights.forEach((pl,idx)=>{const item=near[idx];if(item&&item.d<48){pl.position.set(item.l.x,item.l.y,item.l.z);pl.intensity=isDarkNight?2.8:1.1;}else pl.intensity=0;});
    }else nightLights.forEach(pl=>pl.intensity=0);
    for(const chunk of currentRealm.chunks){const visible=Math.hypot(player.x-chunk.x,player.z-chunk.z)<110;chunk.group.visible=visible;chunk.moving.forEach(m=>m.visible=m===player.mount?.mesh || Math.hypot(player.x-m.position.x,player.z-m.position.z)<110);}
    let journey='OPEN WORLD · '+Math.round(player.x)+', '+Math.round(player.z);
    const adventure=window.WWAdventures?.state();if(adventure){const target=adventure.points[adventure.index],distance=Math.hypot(target[0]-player.x,target[2]-player.z),vertical=target[1]-player.y;journey='Next goal: '+Math.round(distance)+' m '+(target[2]<player.z?'N':'S')+(target[0]<player.x?'W':'E')+(Math.abs(vertical)>2?' / '+(vertical>0?'climb ':'descend ')+Math.round(Math.abs(vertical))+' m':'');}
    else if(waypoint){const distance=Math.hypot(waypoint.x-player.x,waypoint.z-player.z);journey=distance<18?'✓ Arrived at '+waypoint.name:waypoint.name+' · '+Math.round(distance)+' m · '+(waypoint.z<player.z?'N':'S')+(waypoint.x<player.x?'W':'E');}
    document.getElementById('journeyHUD').textContent=journey;
    { // Snap the shadow window to whole shadow-map pixels so shadows don't shimmer while you walk.
      const texel = (2 * SHADOW_HALF) / sun.shadow.mapSize.x;
      const dir = SUN_OFFSET.clone().normalize(), rgt = new THREE.Vector3(0, 1, 0).cross(dir).normalize(), upv = dir.clone().cross(rgt);
      const tx = player.x, ty = player.y + 6, tz = player.z;
      const a = tx * rgt.x + ty * rgt.y + tz * rgt.z, b = tx * upv.x + ty * upv.y + tz * upv.z;
      const da = Math.round(a / texel) * texel - a, db = Math.round(b / texel) * texel - b;
      sun.target.position.set(tx + rgt.x * da + upv.x * db, ty + rgt.y * da + upv.y * db, tz + rgt.z * da + upv.z * db);
      sun.position.copy(sun.target.position).add(SUN_OFFSET);
      sun.target.updateMatrixWorld();
      glow.position.copy(camera.position).addScaledVector(dir, 470);
    }
    // Gentle cloud drift
    cloudGroup.rotation.y += dt * 0.008;

    // Chase the dragon's heading; mouse drag and Q/Z still allow a free look.
    if((ridingDragon||ridingBike||ridingAirToy)&&!cam.dragging&&(!keys['q']||ridingBike)&&!keys['z']&&!document.pointerLockElement){
      let delta=player.ry+Math.PI-cam.yaw;delta=Math.atan2(Math.sin(delta),Math.cos(delta));cam.yaw+=delta*(1-Math.exp(-dt*(ridingBike?3.2:2.3)));
    }
    const flightRatio=ridingDragon?Math.min(1,horizSpeed/30):ridingBike&&player.mount.bikeFlying?Math.min(1,horizSpeed/24)*.6:0;
    const targetFov=flightState?65+Math.min(1,Math.hypot(player.vx,player.vy,player.vz)/42)*18:65+flightRatio*(sprinting?12:7);
    camera.fov+=(targetFov-camera.fov)*(1-Math.exp(-dt*2));camera.updateProjectionMatrix();
    const dragonScale=ridingDragon?player.mount.mesh.scale.y/1.15:1;
    camDip=Math.max(camDip*Math.exp(-dt*8),landKick);landKick=0;if(camDip<.002)camDip=0;
    const camTargetY=player.y-camDip*player.gravityDir+(player.mount?.type==='walkinghouse'?9.5:ridingDragon?3.1*dragonScale:1.8)*player.gravityDir;
    const chaseDistance=cam.dist+(player.mount?.type==='walkinghouse'?5:0)+(ridingDragon?3+flightRatio*3+Math.max(0,dragonScale-1)*5:0);
    cam.pitch=Math.max(-0.25,Math.min(1.15,cam.pitch));
    const chasePitch=Math.max(-0.25,cam.pitch+(ridingDragon?dragonFlight.pitch*.3:0));
    const dirX=Math.sin(cam.yaw)*Math.cos(chasePitch),dirY=Math.sin(chasePitch)*player.gravityDir,dirZ=Math.cos(cam.yaw)*Math.cos(chasePitch);
    // Smooth the pivot (player head) rather than lerping camera.position across room corners.
    const pivRate=1-Math.exp(-dt*(ridingDragon?6:18));
    if(Math.hypot(player.x-cam.pivotX,player.z-cam.pivotZ)>12){cam.pivotX=player.x;cam.pivotY=camTargetY;cam.pivotZ=player.z;}
    else{cam.pivotX+=(player.x-cam.pivotX)*pivRate;cam.pivotY+=(camTargetY-cam.pivotY)*pivRate;cam.pivotZ+=(player.z-cam.pivotZ)*pivRate;}
    // Spring-arm raycast against walls, roofs & native Blocky World buildings so 360-degree swipes stay indoors.
    let allowedDist=chaseDistance;
    if(currentRealm&&!document.body.classList.contains('titleOn')){
      const midX=cam.pivotX+dirX*(chaseDistance*.5),midZ=cam.pivotZ+dirZ*(chaseDistance*.5);
      for(const sd of WWColliders.query(currentRealm,midX,midZ,chaseDistance*.6+2)){
        if(sd.fence||sd.top<=player.y+0.65)continue;
        const minX=sd.x-sd.hw-.15,maxX=sd.x+sd.hw+.15,minY=sd.bottom-.15,maxY=sd.top+.15,minZ=sd.z-sd.hd-.15,maxZ=sd.z+sd.hd+.15;
        let tmin=0,tmax=allowedDist;
        const slab=(o,d,lo,hi)=>{if(Math.abs(d)<1e-6)return o>=lo&&o<=hi;const t1=(lo-o)/d,t2=(hi-o)/d,a=Math.min(t1,t2),b=Math.max(t1,t2);tmin=Math.max(tmin,a);tmax=Math.min(tmax,b);return tmin<=tmax;};
        if(slab(cam.pivotX,dirX,minX,maxX)&&slab(cam.pivotY,dirY,minY,maxY)&&slab(cam.pivotZ,dirZ,minZ,maxZ)&&tmin>0.05){
          allowedDist=Math.min(allowedDist,Math.max(0.55,tmin-0.45));
        }
      }
      if(currentRealm.nativeBlocked){
        for(let s=0.45;s<=allowedDist;s+=0.35){
          if(currentRealm.nativeBlocked(cam.pivotX+dirX*s,cam.pivotZ+dirZ*s,cam.pivotY+dirY*s,0.28)){
            allowedDist=Math.max(0.55,s-0.45);break;
          }
        }
      }
    }
    const distRate=1-Math.exp(-dt*(allowedDist<cam.smoothDist?34:7));
    cam.smoothDist+=(allowedDist-cam.smoothDist)*distRate;
    camera.position.set(cam.pivotX+dirX*cam.smoothDist,cam.pivotY+dirY*cam.smoothDist,cam.pivotZ+dirZ*cam.smoothDist);
    if(player.gravityDir>0)camera.position.y=Math.max(camera.position.y,getGroundY(camera.position.x,camera.position.z,Math.max(player.y,camera.position.y),true)+.45);
    else camera.position.y=Math.min(camera.position.y,19.6);
    const roll=ridingDragon?dragonFlight.bank*.18:0;
    camera.up.set(Math.cos(cam.yaw)*roll,player.gravityDir,-Math.sin(cam.yaw)*roll).normalize();
    camera.lookAt(cam.pivotX+(ridingDragon||ridingBike?Math.sin(player.ry)*(ridingBike?2:3):0),cam.pivotY,cam.pivotZ+(ridingDragon||ridingBike?Math.cos(player.ry)*(ridingBike?2:3):0));
    if(player.mesh&&!player.mount)player.mesh.visible=cam.smoothDist>0.85;
    updateCharacterVisibility();

    bikeEffects.update(dt,ridingBike?player.mount:null,player.onGround,horizSpeed);
    skyDome.position.copy(camera.position);
    if(draw)finish.render();
    // Hand the exact physics pose back (unless something moved the player during drawing, e.g. a teleport).
    if (player.x === ix && player.z === iz && player.y === ey && player.ry === iry) { player.x = phys.x; player.y = phys.y; player.z = phys.z; player.ry = phys.ry; }
    else { prevPose = null; stepOff = 0; }
  }


  const engineApi = {
    beginAdventure(district,type,start){
      const d=W.DISTRICTS.find(d=>d.id===district);if(!d)return false;
      teleportTo(district);
      const v=type?currentRealm.vehicles.filter(v=>v.type===type).sort((a,b)=>Math.hypot(a.x-start[0],a.z-start[2])-Math.hypot(b.x-start[0],b.z-start[2]))[0]:null;
      if(type&&!v)return false;
      setWaypoint(null);player.mount=v;player.x=start[0];player.y=start[1];player.z=start[2];player.ry=Math.PI;player.vx=player.vy=player.vz=0;player.gravityDir=1;player.onGround=false;
      if(v){v.x=player.x;v.y=player.y;v.z=player.z;v.ry=player.ry;v.mesh.position.set(v.x,v.y,v.z);if(['toast','cloud','clothespin'].includes(v.type))v.flightSpeed=0;if(v.native?.onEnter)v.native.onEnter(v.native);}
      cam.yaw=0;cam.pitch=.3;engineApi.preparePlayCamera();return true;
    },
    resetAdventureGravity(){player.gravityDir=1;player.vy=0;},
    enterPlay(){
      parachute.reset();
      player.mount=null;[player.x,player.y,player.z]=currentRealm.meta.spawn;player.vx=player.vy=player.vz=0;player.ry=Math.PI;player.gravityDir=1;player.onGround=false;cam.yaw=0;cam.pitch=.2;setWaypoint(null);engineApi.preparePlayCamera();
    },
    setPlayerChar,
    preparePlayCamera: () => {const y=player.y+1.8;camera.position.set(player.x+Math.sin(cam.yaw)*Math.cos(cam.pitch)*cam.dist,y+Math.sin(cam.pitch)*cam.dist,player.z+Math.cos(cam.yaw)*Math.cos(cam.pitch)*cam.dist);camera.lookAt(player.x,y,player.z);},
    setWaypoint,
    teleportTo,
    teleportNear,
    networkState:()=>({x:player.x,y:player.y,z:player.z,ry:player.ry,gravity:player.gravityDir,charId:player.charId,mount:player.mount?.type||null,parachute:parachute.state().open,realm:realmId,active:!document.body.classList.contains("titleOn")}),
    getAltitude,
    getPosition: () => ({x:player.x,y:player.y,z:player.z}),
    captureDistrictMap(id){const d=W.BLOCKY_DISTRICTS.find(d=>d.id===id);if(!d)throw Error('Unknown Blocky area');const existed=currentRealm.imported.zones.has(id),zone=currentRealm.imported.load(d);try{return engineApi.captureMap({minX:d.x-d.half,maxX:d.x+d.half,minZ:d.z-d.half,maxZ:d.z+d.half});}finally{if(!existed)currentRealm.imported.unload(zone);}},
    captureMap(bounds){const width=1000,height=Math.max(320,Math.round(width*(bounds.maxZ-bounds.minZ)/(bounds.maxX-bounds.minX)));return WWWorldViews.capture(renderer,scene,sun,{world:currentRealm,player:player.mesh,bounds,topDown:true,width,height,hide:[cloudGroup,skyDome]});},
    inspectWorld: () => ({districts:W.DISTRICTS.length,bridgeSegments:currentRealm.imported?.bridges.length||0,mapRoutes:W.MAP_ROUTES.length,imported:currentRealm.imported?{loaded:[...currentRealm.imported.zones.keys()],loads:currentRealm.imported.status.loads,unloads:currentRealm.imported.status.unloads,error:currentRealm.imported.status.error}:null,vehicles:currentRealm.vehicles.map(v=>v.type),ground:[[-40,0],[40,0],[-85,-45],[85,45],[130,80]].map(([x,z])=>getGroundY(x,z,10))}),
    setLightingMode,
    switchRealm,
    toggleGravityFlip,
    launchCatapult,
    getCurrentRealmId: () => realmId,
    getCurrentRealmName: () => W.DISTRICTS.find(d=>d.id===realmId)?.name || 'Open Meadows',
    getCurrentTrack: () => currentRealm ? currentRealm.meta.track : 'hub'
  };

  window.WWEngine = engineApi;
  engineApi.debug = () => ({x:player.x,y:player.y,z:player.z,gravity:player.gravityDir,grounded:player.onGround,mount:player.mount?.type,realm:realmId,worldObjects:currentRealm?.group.children.length,flight:player.mount?.canFly,swimming:!!player.swimming,dragon:{speed:dragonFlight.speed,bank:dragonFlight.bank,pitch:dragonFlight.pitch,glide:dragonFlight.glide,heading:player.ry,fov:camera.fov,riderRoll:player.mesh.rotation.z},keys:{...keys},modal:UI.isModalOpen(),waypoint:waypoint?.id,drawCalls:finish.drawCalls});
  if(new URLSearchParams(location.search).has('qa'))engineApi.qa={
    capturePreview(id){const district=W.DISTRICTS.find(d=>d.id===id&&!d.imported);return WWWorldViews.capture(renderer,scene,sun,{world:currentRealm,player:player.mesh,district,hide:[cloudGroup,skyDome]}).toDataURL('image/jpeg',.9);},
    parachute:()=>parachute.state(),
    // Deterministic test helper: runs real game frames without drawing, pretending the screen runs at `fps`.
    simulate(seconds,fps,held={}){const saved={};for(const k of Object.keys(held)){saved[k]=keys[k];keys[k]=held[k];}let t=performance.now()/1000;const n=Math.round(seconds*fps);let maxY=-1e9,minY=1e9;for(let i=0;i<n;i++){t+=1/fps;frame(1/fps,t,false);maxY=Math.max(maxY,player.y);minY=Math.min(minY,player.y);}for(const k of Object.keys(saved))keys[k]=saved[k]||false;return {x:player.x,y:player.y,z:player.z,vy:player.vy,onGround:player.onGround,maxY,minY};},
    setPlayer(x,y,z){player.x=x;player.y=y;player.z=z;player.vx=player.vy=player.vz=0;prevPose=null;lastPose=null;},
    realm:()=>currentRealm,
    setRy(r){player.ry=r;},
    setCamYaw(y){cam.yaw=y;},
    playerState(){return {x:player.x,y:player.y,z:player.z,ry:player.ry,vx:player.vx,vy:player.vy,vz:player.vz,mount:player.mount?.type||null,speed:player.mount?.driveSpeed,onGround:player.onGround};},
    mountVehicle(v){if(!v){player.mount=null;return;}player.mount=v;player.x=v.x;player.y=v.y;player.z=v.z;player.ry=v.ry||0;player.vx=player.vy=player.vz=0;prevPose=null;lastPose=null;},
    scene:()=>scene,
    setVy(v){player.vy=v;},
    physicsInfo(){return {H,acc,stepOff,steps:'fixed 60Hz'};},
        cameraState(){return {pitch:cam.pitch,yaw:cam.yaw,x:camera.position.x,y:camera.position.y,z:camera.position.z,up:camera.up.y,ground:getGroundY(camera.position.x,camera.position.z,Math.max(player.y,camera.position.y))};},
    startScene(){return {spawn:currentRealm.meta.spawn,oldBike:currentRealm.vehicles.filter(v=>v.type==='hoverbike').map(v=>({x:v.x,y:v.y,z:v.z})),sam:currentRealm.npcs.filter(n=>n.charId==='sam').map(n=>({x:n.x,y:n.y,z:n.z})),dragon:currentRealm.vehicles.filter(v=>v.type==='dragon'&&!v.sourceId).map(v=>({scale:v.mesh.scale.y,seatY:v.mesh.userData.seatY}))};},
    adventurePosition(x,y,z,gravity=1){player.x=x;player.y=y;player.z=z;player.vx=player.vy=player.vz=0;player.gravityDir=gravity;player.onGround=true;},
    visit(id){const d=W.DISTRICTS.find(d=>d.id===id);if(!d)throw new Error('Unknown district');if(d.imported)currentRealm.imported.load(d);player.mount=null;player.x=d.entry?.x??d.x;player.y=(d.entry?.y??0)+2;player.z=d.entry?.z??d.z;player.vx=player.vy=player.vz=0;cam.yaw=0;engineApi.preparePlayCamera();},
    mount(id,name){const v=currentRealm.vehicles.find(v=>v.sourceId===id&&v.type===name);if(!v)throw new Error('Ride not found: '+name);player.mount=v;player.x=v.x;player.y=v.y;player.z=v.z;player.ry=v.ry;player.vx=player.vy=player.vz=0;if(['toast','cloud','clothespin'].includes(v.type))v.flightSpeed=0;if(v.native?.onEnter)v.native.onEnter(v.native);},
    bikeEffects(){return bikeEffects.state();},
    bikeState(){const m=player.mount;if(m?.type!=='motorcycle')return null;return {flying:!!m.bikeFlying,flightHeight:m.flightHeight,verticalSpeed:player.vy,grounded:player.onGround,speed:m.driveSpeed||0,heading:player.ry,cameraHeading:cam.yaw,wheelRotation:m.mesh.userData.wheels.map(w=>w.rotation.x),steering:m.mesh.userData.frontAssembly.rotation.y,lean:m.mesh.rotation.z,riderLean:player.mesh.rotation.z,panels:m.mesh.userData.paintPanels.length,seatError:player.mesh.localToWorld(new THREE.Vector3(0,.76,0)).distanceTo(m.mesh.userData.seatPoint.getWorldPosition(new THREE.Vector3()))};},
    serviceState(){return {stations:currentRealm.interactables.filter(i=>i.service).length,bikes:currentRealm.vehicles.filter(v=>v.type==='motorcycle').map(v=>({key:v.paintKey,color:v.mesh.children[0].material.color.clone().convertLinearToSRGB().getHexString()}))};},
    visitStation(id){activePrompt=null;document.getElementById('prompt').hidden=true;const p=WWPlaces.getStation(id);if(!p)throw new Error('No station');if(id.startsWith('bw-'))currentRealm.imported.load(W.DISTRICTS.find(d=>d.id===id));player.mount=null;player.x=p.x;player.y=p.y;player.z=p.z;player.vx=player.vy=player.vz=0;engineApi.preparePlayCamera();},
    auditRoutes(){const central=[],blockedCore=[];for(const b of currentRealm.imported.bridges){const len=Math.hypot(b.ex-b.sx,b.ez-b.sz),n=Math.ceil(len);for(let j=0;j<=n;j++){const t=j/n,x=b.sx+(b.ex-b.sx)*t,z=b.sz+(b.ez-b.sz)*t,y=b.sy+(b.ey-b.sy)*t;if(Math.abs(x)<45&&Math.abs(z)<45)central.push({x,y,z});if(Math.abs(x)<145&&Math.abs(z)<145&&currentRealm.solids.some(s=>Math.abs(x-s.x)<s.hw+4&&Math.abs(z-s.z)<s.hd+4&&y<s.top+.3&&y>s.bottom-1))blockedCore.push({x,y,z});}}return {centralCrossings:central.length,blockedCore:blockedCore.length,gates:currentRealm.imported.gates};},
    auditBridges(id){const d=W.DISTRICTS.find(d=>d.id===id);currentRealm.imported.load(d);const blocked=[];let samples=0;for(const bridge of currentRealm.imported.bridges){const len=Math.hypot(bridge.ex-bridge.sx,bridge.ez-bridge.sz);for(let j=0;j<=Math.ceil(len);j++){const t=j/Math.ceil(len),x=bridge.sx+(bridge.ex-bridge.sx)*t,z=bridge.sz+(bridge.ez-bridge.sz)*t,y=bridge.sy+(bridge.ey-bridge.sy)*t;if(Math.abs(x-d.x)>d.half||Math.abs(z-d.z)>d.half)continue;samples++;if(currentRealm.nativeBlocked(x,z,y+.12))blocked.push({x,y,z});}}return {id,samples,blocked:blocked.length,examples:blocked.slice(0,3)};},
    rides(id){return currentRealm.vehicles.filter(v=>v.sourceId===id).map(v=>({name:v.type,fly:v.canFly,rail:v.isRail,boat:v.isBoat}));}
  };
  setPlayerChar('dave');
  switchRealm('hub');
  UI.init(engineApi);
  WWMultiplayer.init(engineApi,scene);
  const hudTools=document.createElement('div');hudTools.id='hudTools';hudTools.setAttribute('aria-label','World actions');
  for(const id of ['adventureButton','networkStatus']){const button=document.getElementById(id);if(button)hudTools.append(button);}
  document.getElementById('hudL').append(hudTools,document.getElementById('modePill'));
  const flightModeButton=document.createElement('button');flightModeButton.id='flightMode';flightModeButton.type='button';flightModeButton.className='place-action';flightModeButton.hidden=true;flightModeButton.title='Level: auto-level + hover assistance. Acro: expert flips and rolls. X switches modes.';flightModeButton.onclick=()=>WWFlight.toggle();document.getElementById('hudTools').append(flightModeButton);
  document.getElementById('journeyHUD').addEventListener('click',()=>UI.openMapModal());
  requestAnimationFrame(loop);
})();
