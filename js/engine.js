/* E2 Weird World 3D — Smooth Three.js Voxel Engine, Physics & Desktop/Laptop Controls */
(() => {
  const E = window.WWEntities;
  const W = window.WWWorlds;
  const A = window.WWAudio;
  const UI = window.WWUI;

  const canvas = document.getElementById('c');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;

  const scene = new THREE.Scene();
  const bikeEffects=WWBikeEffects(scene);
  const parachute=WWParachute.controller(scene);
  const camera = new THREE.PerspectiveCamera(65, window.innerWidth / window.innerHeight, 0.6, 650);

  const finish=WWRenderFactory(renderer,scene,camera);

  // Lighting
  const hemi = new THREE.HemisphereLight(0xcce4f7, 0x5d6b3f, 0.62);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffcf88, 2.15);
  sun.position.set(35, 55, 30);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 5;
  sun.shadow.camera.far = 160;
  const d = 45;
  sun.shadow.camera.left = -d;
  sun.shadow.camera.right = d;
  sun.shadow.camera.top = d;
  sun.shadow.camera.bottom = -d;
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = .065;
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
  const sunCanvas=document.createElement('canvas');sunCanvas.width=sunCanvas.height=128;const sp=sunCanvas.getContext('2d'),sg=sp.createRadialGradient(64,64,3,64,64,64);sg.addColorStop(0,'#fffde8');sg.addColorStop(.17,'#fff8be');sg.addColorStop(.32,'#ffe4a080');sg.addColorStop(1,'#ffd88c00');sp.fillStyle=sg;sp.fillRect(0,0,128,128);
  const glow=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(sunCanvas),depthWrite:false,fog:false,transparent:true}));glow.position.set(-190,85,-240);glow.scale.set(90,90,1);scene.add(glow);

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

  // Camera orbit state (smooth for both mouse drag & laptop trackpad)
  const cam = { yaw: 0, pitch: 0.2, dist: 12.5, dragging: false, lastX: 0, lastY: 0 };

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

  function setLightingMode(mode) {
    window.WWMap?.invalidate();
    lightingMode = mode;
    if (mode === 0) { // Golden Day
      hemi.intensity = 0.46;
      sun.color.setHex(0xffd6a0);
      sun.intensity = 1.85;
      UI.showBanner('LIGHTING', 'Golden Day');
    } else if (mode === 1) { // Sunset
      hemi.intensity = 0.65;
      sun.color.setHex(0xfb923c);
      sun.intensity = 1.45;
      UI.showBanner('LIGHTING', 'Weird Sunset');
    } else { // Aurora Night
      hemi.intensity = 0.55;
      sun.color.setHex(0x93c5fd);
      sun.intensity = 0.75;
      UI.showBanner('LIGHTING', 'Aurora Night');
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
  function switchRealm(id) {
    if(currentRealm) {setWaypoint(id); return;}
    currentRealm = W.buildRealm('hub');
    scene.add(currentRealm.group);
    scene.background = new THREE.Color(currentRealm.meta.bg);
    scene.fog = new THREE.FogExp2(currentRealm.meta.fog, .0028);
    waterMesh.position.y = currentRealm.meta.waterY;
    [player.x,player.y,player.z] = currentRealm.meta.spawn;
    cam.yaw=0;
    A.setTrack('hub');
    document.getElementById('placeName').textContent='Weird World! · Dragon Skylands';
  }

  function toggleGravityFlip() {
    player.gravityDir *= -1;
    player.onGround=false;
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

  function getGroundY(x, z, curY) {
    let best = currentRealm?.groundHeight ? currentRealm.groundHeight(x,z,curY) : -999;
    if (!currentRealm) return best;

    // Platforms
    for (const c of currentRealm.colliders) {
      if (Math.abs(x - c.x) <= c.hw + 0.35 && Math.abs(z - c.z) <= c.hd + 0.35) {
        if (curY >= c.topY - (window.WWAdventures?.state()?.id==='books'?.45:1.5) && c.topY > best) best = c.topY;
      }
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

  function interact() {
    if (UI.advanceDialog()) return;
    if (player.mount) {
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
    // Check vehicles & dragons
    for (const v of currentRealm.vehicles) {
      const dist = Math.hypot(player.x - v.x, player.z - v.z, player.y-v.y);
      if (dist < bestDist) {
        bestDist = dist;
        activePrompt = {
          label: 'Ride ' + (v.mesh.userData.displayName||(v.type.charAt(0).toUpperCase()+v.type.slice(1))),
          action: () => {
            WWFlight.reset(v);player.mount = v;if(v.type==='motorcycle'){v.driveSpeed=0;v.steerAngle=0;v.bikeFlying=false;v.canFly=false;v.flightHeld=!!keys[' '];cam.yaw=v.ry+Math.PI;}
            player.x=v.x;player.y=v.y;player.z=v.z;player.ry=v.ry;player.vx=player.vy=player.vz=0;
            if(['toast','cloud','clothespin'].includes(v.type))v.flightSpeed=0;if(v.native?.onEnter)v.native.onEnter(v.native);
            A.sfx.mount();
            const mp = document.getElementById('modePill');
            mp.textContent = `Riding ${v.type.toUpperCase()} · E to dismount`;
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
  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (e.repeat && ['e','m','t','p','f','h'].includes(k)) return;
    if ([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(k) && document.activeElement?.tagName !== 'INPUT') e.preventDefault();
    if (k === 'f' && document.activeElement?.tagName !== 'INPUT') document.getElementById('btnFull').click();
    if (document.activeElement && document.activeElement.tagName === 'INPUT') {
      if (k === 'escape') { document.activeElement.blur(); document.getElementById('chatModal').hidden = true;document.getElementById('modalBackdrop').hidden=true; }
      return;
    }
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
    } else if (k === 'h') {
      const bar = document.getElementById('ctrlBar');
      bar.hidden = !bar.hidden;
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
      cam.pitch = Math.max(0.12, Math.min(1.15, cam.pitch + e.movementY * 0.0028));
    } else if (cam.dragging) {
      const dx = e.clientX - cam.lastX;
      const dy = e.clientY - cam.lastY;
      cam.lastX = e.clientX;
      cam.lastY = e.clientY;
      cam.yaw -= dx * 0.0055 * player.gravityDir;
      cam.pitch = Math.max(0.12, Math.min(1.15, cam.pitch + dy * 0.0045));
    }
  });
  window.addEventListener('mouseup', () => { cam.dragging = false; });
  canvas.addEventListener('wheel', (e) => {
    cam.dist = Math.max(5, Math.min(24, cam.dist + e.deltaY * 0.01));
  }, { passive: true });

  // Touch stick & buttons
  const stickEl = document.getElementById('stick');
  const knobEl = document.getElementById('knob');
  stickEl.addEventListener('touchstart', (e) => {
    const t = e.changedTouches[0];
    touchStick.active = true;
    touchStick.id = t.identifier;
    const rect = stickEl.getBoundingClientRect();
    touchStick.ox = rect.left + rect.width / 2;
    touchStick.oy = rect.top + rect.height / 2;
  }, { passive: true });
  window.addEventListener('touchmove', (e) => {
    if (!touchStick.active) return;
    for (const t of e.changedTouches) {
      if (t.identifier === touchStick.id) {
        const dx = t.clientX - touchStick.ox;
        const dy = t.clientY - touchStick.oy;
        const mag = Math.min(36, Math.hypot(dx, dy));
        const ang = Math.atan2(dy, dx);
        const nx = Math.cos(ang) * mag;
        const ny = Math.sin(ang) * mag;
        knobEl.style.transform = `translate(${nx}px, ${ny}px)`;
        touchStick.x = nx / 36;
        touchStick.y = ny / 36;
      }
    }
  }, { passive: true });
  window.addEventListener('touchend', () => {
    touchStick.active = false;
    touchStick.x = touchStick.y = 0;
    knobEl.style.transform = '';
  });
  document.getElementById('bAct').addEventListener('click', interact);
  document.getElementById('bJump').addEventListener('click', () => { keys[' '] = true; setTimeout(() => keys[' '] = false, 160); });
  document.getElementById('prompt').addEventListener('click', interact);

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  // ==================== MAIN GAME LOOP ====================
  let lastT = performance.now();
  function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;
    const t = now / 1000;
    window.WWMultiplayer?.update(dt,t);
    window.WWOnboarding?.update(player,dt);
    // Keep the atlas responsive on laptops and prevent flight drifting while planning.
    if(!document.getElementById('modalBackdrop').hidden&&(document.getElementById('modalBox').classList.contains('atlas-modal')||document.getElementById('modalBox').classList.contains('place-modal')||document.getElementById('modalBox').classList.contains('adventure-modal')||document.getElementById('modalBox').classList.contains('collection-modal'))){A.updateEngine(false,0);A.updateWind(false,0);return;}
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
      finish.render();
      return;
    }

    // Laptop keyboard camera turn fallback (Q/Z or J/L)
    if (!UI.isModalOpen()) {
      if (keys['q'] && player.mount?.type!=='motorcycle') cam.yaw += dt * 2.1 * player.gravityDir;
      if (keys['z']) cam.yaw -= dt * 2.1 * player.gravityDir;
    }

    const ridingRail=!!player.mount?.isRail;
    if(ridingRail){const throttle=UI.isModalOpen()?0:((keys['w']||keys['arrowup']?1:0)-(keys['s']||keys['arrowdown']?1:0));player.mount.railStep(dt,throttle,true);player.x=player.mount.x;player.y=player.mount.y;player.z=player.mount.z;player.ry=player.mount.ry;player.vx=player.vy=player.vz=0;}
    // Movement input
    let inX = touchStick.x, inZ = touchStick.y;
    if (!UI.isModalOpen() && document.getElementById('dialog').hidden) {
      if (keys['w'] || keys['arrowup']) inZ -= 1;
      if (keys['s'] || keys['arrowdown']) inZ += 1;
      if (keys['a'] || keys['arrowleft']) inX -= 1;
      if (keys['d'] || keys['arrowright']) inX += 1;
    }
    const bikeTurn=Math.max(-1,Math.min(1,inX)),bikeThrottle=Math.max(-1,Math.min(1,-inZ));
    const inLen = Math.hypot(inX, inZ);
    if (inLen > 1) { inX /= inLen; inZ /= inLen; }

    const sprinting = !!(keys['shift']);
    const baseSpeed = player.mount ? (player.mount.maxSpeed || 20) * (sprinting ? 1.35 : 1) : (player.swimming ? (sprinting?6:4) : (sprinting ? 12.5 : 8.0)) * (!player.mount ? (window.WWPlaces?.speedMultiplier()||1) : 1);

    // Camera-relative movement direction
    const forwardX = -Math.sin(cam.yaw), forwardZ = -Math.cos(cam.yaw);
    const rightX = Math.cos(cam.yaw)*player.gravityDir, rightZ = -Math.sin(cam.yaw)*player.gravityDir;
    const moveX = (forwardX * -inZ + rightX * inX);
    const moveZ = (forwardZ * -inZ + rightZ * inX);

    const ridingDragon=player.mount?.type==='dragon',ridingBike=player.mount?.type==='motorcycle',ridingAirToy=['toast','cloud','clothespin'].includes(player.mount?.type);
    const flightButton=document.getElementById('flightMode');if(flightButton){flightButton.hidden=!player.mount?.canFly;flightButton.textContent='Flight: '+WWFlight.settings.mode.toUpperCase()+' (X)';}
    document.getElementById('modePill').classList.toggle('dragon-flight-pill',ridingDragon||ridingBike||ridingAirToy);
    let flightState=null;
    const flyingRide=!!player.mount?.canFly&&!ridingRail&&(!ridingBike||player.mount.bikeFlying);
    const flightControls=()=>{
      const bike=ridingBike,enabled=!UI.isModalOpen()&&document.getElementById('dialog').hidden;
      const thr=enabled?((bike?keys['q']:keys[' '])? .65:(keys['c']||keys['control']||(bike&&keys['shift']))?-.8:0):0;
      const input={thr,pitch:enabled?Math.max(-1,Math.min(1,inZ)):0,yaw:enabled?Math.max(-1,Math.min(1,touchStick.x+(keys['d']?1:0)-(keys['a']?1:0))):0,roll:enabled?((keys['arrowright']?1:0)-(keys['arrowleft']?1:0)):0,boost:enabled&&!!(bike?keys['b']:keys['shift']),prec:!!keys['alt']};
      // A small coordinated bank makes A/D turns feel natural in beginner mode.
      if(WWFlight.settings.mode==='level'&&!input.roll)input.roll=input.yaw*.3;
      flightState=WWFlight.step(player.mount,player,input,dt);
      const pill=document.getElementById('modePill');pill.hidden=false;pill.textContent='Flight '+WWFlight.settings.mode.toUpperCase()+' | '+Math.round(Math.hypot(player.vx,player.vy,player.vz)*3.6)+' km/h | W/S tilt | A/D turn | '+(bike?'Q climb / C descend | Space land | B boost':'Space climb / C descend | Shift boost')+' | Arrows pitch / roll | Alt precision | X mode';
      return flightState;
    };
    if(flyingRide){
      if(ridingBike){const pressed=!!keys[' '];if(player.mount.flightRequested||(pressed&&!player.mount.flightHeld)){player.mount.flightRequested=false;player.mount.bikeFlying=false;player.mount.canFly=false;WWFlight.reset(player.mount);}player.mount.flightHeld=pressed;}
      flightControls();
      if(ridingDragon){dragonFlight.speed=Math.hypot(player.vx,player.vz);dragonFlight.pitch=flightState.pitch;dragonFlight.bank=flightState.bank;dragonFlight.glide=!keys[' '];dragonFlight.phase+=dt*(keys[' ']?5.8:2.8);const beat=Math.floor(dragonFlight.phase/(Math.PI*2));if(!dragonFlight.glide&&beat!==dragonFlight.flap)A.sfx.flap();dragonFlight.flap=beat;}
    } else if(ridingBike){
      const bike=player.mount,enabled=!UI.isModalOpen()&&document.getElementById('dialog').hidden;
      const throttle=enabled?bikeThrottle:0,turn=enabled?bikeTurn:0;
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
      const pill=document.getElementById('modePill');pill.hidden=false;pill.textContent=(bike.bikeFlying?'Flying bike ? '+Math.round(getAltitude().height)+' m above '+getAltitude().surface:'Motorcycle')+' | '+Math.round(Math.abs(bike.driveSpeed)*3.6)+' km/h | W/S drive | A/D steer | Space fly / land | Q climb | Shift descend / brake';
    } else if (inLen > 0.05 && !ridingRail) {
      const response = player.mount?.type === 'motorcycle' ? 1-Math.exp(-dt*4) : 1;
      player.vx += (moveX*baseSpeed-player.vx)*response;
      player.vz += (moveZ*baseSpeed-player.vz)*response;
      const targetRy = Math.atan2(moveX, moveZ);
      let diff = targetRy - player.ry;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      player.ry += diff * Math.min(1, dt * 12);
      if(player.mount?.type==='motorcycle')player.mount.steerAngle=Math.max(-.4,Math.min(.4,diff));
    } else {
      player.vx *= Math.max(0, 1 - dt * 10);
      player.vz *= Math.max(0, 1 - dt * 10);
    }

    const horizSpeed = Math.hypot(player.vx, player.vz);
    A.updateWind(ridingDragon||ridingAirToy||(ridingBike&&player.mount.bikeFlying),horizSpeed/28);

    // Flying vs Ground Gravity
    if(flightState){ /* Body-up thrust and gravity were integrated by WWFlight. */
    } else if(ridingRail){player.vy=0;
    } else {
      if (keys[' '] && player.onGround && !ridingBike) {
        player.vy = 11.5 * player.gravityDir;
        player.onGround = false;
        A.sfx.jump();
      }
      player.vy -= 26 * player.gravityDir * dt;
    }

    if(player.swimming&&!player.mount&&keys[' ']&&inLen>.05&&!UI.isModalOpen()){
      const water=currentRealm.waterHeight?.(player.x,player.z);
      if(water!=null){const ledge=WWShore.find({x:player.x,y:player.y,z:player.z,dx:moveX,dz:moveZ,water,ground:getGroundY,clear:(x,z,y)=>!currentRealm.nativeBlocked?.(x,z,y)&&!currentRealm.solids.some(s=>Math.abs(x-s.x)<s.hw+.35&&Math.abs(z-s.z)<s.hd+.35&&y<s.top&&y+1.8>s.bottom)});if(ledge){Object.assign(player,ledge,{vy:0,swimming:false,onGround:true});A.sfx.land();}}
    }
    parachute.physics(player,getGroundY(player.x,player.z,player.y),dt,!UI.isModalOpen());
    const pad = player.mount ? 0.55 : 0.38;
    const isFlyingMount = !!player.mount?.canFly;
    const blocked = (x, z) => currentRealm.nativeBlocked?.(x, z, player.y) || (currentRealm.solids || []).some(s => {
      const effectiveTop = (s.fence && !isFlyingMount) ? Math.max(s.top, 3.2) : s.top;
      const effectiveBottom = s.fence ? Math.min(s.bottom, -0.5) : s.bottom;
      return player.y < effectiveTop && player.y + 1.8 > effectiveBottom && Math.abs(x - s.x) < s.hw + pad && Math.abs(z - s.z) < s.hd + pad;
    });
    // Small collision steps keep fast bikes from skipping through thin fence rails.
    const collisionSteps=Math.max(1,Math.ceil(Math.max(Math.abs(player.vx),Math.abs(player.vz))*dt/.2));
    for(let step=0;step<collisionSteps;step++){
      const dx=player.vx*dt/collisionSteps,dz=player.vz*dt/collisionSteps;
      if(!blocked(player.x+dx,player.z))player.x+=dx;else if(flightState)player.vx=0;
      if(!blocked(player.x,player.z+dz))player.z+=dz;else if(flightState)player.vz=0;
    }
    player.y += player.vy * dt;

    // Ground / Ramp collision
    const gY = getGroundY(player.x, player.z, player.y);
    if(ridingRail){player.onGround=true;} else if (player.gravityDir > 0) {
      if (player.y <= gY) {
        if (!player.onGround && player.vy < -6) A.sfx.land();
        player.y = gY;
        player.vy = 0;
        player.onGround = true;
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
      if(Math.abs(player.x)>18||Math.abs(player.z-(W.DISTRICTS.find(d=>d.id==='gravity')?.z??85))>18){player.gravityDir=1;player.vy=0;player.onGround=false;}
    }

    // Water / Boat float or Void Respawn
    const localWater=currentRealm.waterHeight?.(player.x,player.z);
    const waterLevel=localWater ?? currentRealm.meta.waterY;
    const wasSwimming=!!player.swimming;player.swimming=false;
    if(!player.mount&&localWater!=null&&player.y<localWater-.65&&gY<localWater-.7){player.swimming=true;player.y=localWater-.65;player.vy=keys[' ']?4:0;player.onGround=false;}
    if(!player.mount&&(player.swimming||wasSwimming)){const pill=document.getElementById('modePill');pill.hidden=!player.swimming;pill.textContent='Swimming - move toward a low edge + Space to climb out';}
    if (player.mount && player.mount.isBoat && player.y < waterLevel + 0.2) {
      player.y = waterLevel + 0.2;
      player.vy = 0;
      player.onGround = true;
    } else if (player.y < -18) {
      const [sx, sy, sz] = currentRealm.meta.spawn;
      player.x = sx; player.y = sy + 2; player.z = sz;
      player.vx = player.vy = player.vz = 0;
    }

    window.WWMissions?.update(player,dt);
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
        col.mesh.rotation.y += dt * 2.2;
        col.mesh.position.y = col.y + Math.sin(t * 3 + col.x) * 0.22;
        if (Math.hypot(player.x - col.x, player.z - col.z) < 1.8 && Math.abs(player.y - col.y) < 2.2) {
          col.collected = true;
          col.mesh.visible = false;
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
    skyDome.material.color.lerp(new THREE.Color(regionNight||lightingMode===2?0x66639c:lightingMode===1?0xffd5bc:0xffffff),Math.min(1,dt*2));
    if(lightingMode===0){sun.intensity+=((regionNight?.65:1.85)-sun.intensity)*Math.min(1,dt*2);hemi.intensity+=((regionNight?.4:.46)-hemi.intensity)*Math.min(1,dt*2);}
    const fogTarget=new THREE.Color(regionNight?district.info.fog[0]:currentRealm.meta.fog);scene.fog.color.lerp(fogTarget,Math.min(1,dt*2));
    for(const chunk of currentRealm.chunks){const visible=Math.hypot(player.x-chunk.x,player.z-chunk.z)<110;chunk.group.visible=visible;chunk.moving.forEach(m=>m.visible=m===player.mount?.mesh || Math.hypot(player.x-m.position.x,player.z-m.position.z)<110);}
    let journey='OPEN WORLD · '+Math.round(player.x)+', '+Math.round(player.z);
    const adventure=window.WWAdventures?.state();if(adventure){const target=adventure.points[adventure.index],distance=Math.hypot(target[0]-player.x,target[2]-player.z),vertical=target[1]-player.y;journey='Next goal: '+Math.round(distance)+' m '+(target[2]<player.z?'N':'S')+(target[0]<player.x?'W':'E')+(Math.abs(vertical)>2?' / '+(vertical>0?'climb ':'descend ')+Math.round(Math.abs(vertical))+' m':'');}
    else if(waypoint){const distance=Math.hypot(waypoint.x-player.x,waypoint.z-player.z);journey=distance<18?'✓ Arrived at '+waypoint.name:waypoint.name+' · '+Math.round(distance)+' m · '+(waypoint.z<player.z?'N':'S')+(waypoint.x<player.x?'W':'E');}
    document.getElementById('journeyHUD').textContent=journey;
    sun.position.set(player.x-65,player.y+75,player.z-45);sun.target.position.set(player.x,player.y+6,player.z);sun.target.updateMatrixWorld();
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
    const camTargetY=player.y+(player.mount?.type==='walkinghouse'?9.5:ridingDragon?3.1*dragonScale:1.8)*player.gravityDir;
    const chaseDistance=cam.dist+(player.mount?.type==='walkinghouse'?5:0)+(ridingDragon?3+flightRatio*3+Math.max(0,dragonScale-1)*5:0);
    cam.pitch=Math.max(.12,Math.min(1.15,cam.pitch));
    const chasePitch=Math.max(.12,cam.pitch+(ridingDragon?dragonFlight.pitch*.3:0));
    const cx=player.x+Math.sin(cam.yaw)*Math.cos(chasePitch)*chaseDistance;
    const cy=camTargetY+Math.sin(chasePitch)*chaseDistance*player.gravityDir;
    const cz=player.z+Math.cos(cam.yaw)*Math.cos(chasePitch)*chaseDistance;
    camera.position.lerp(new THREE.Vector3(cx,cy,cz),1-Math.exp(-dt*(ridingDragon?4:10)));
    if(player.gravityDir>0)camera.position.y=Math.max(camera.position.y,getGroundY(camera.position.x,camera.position.z,Math.max(player.y,camera.position.y))+.6);
    else camera.position.y=Math.min(camera.position.y,19.9);
    const roll=ridingDragon?dragonFlight.bank*.18:0;
    camera.up.set(Math.cos(cam.yaw)*roll,player.gravityDir,-Math.sin(cam.yaw)*roll).normalize();
    camera.lookAt(player.x+(ridingDragon||ridingBike?Math.sin(player.ry)*(ridingBike?2:3):0),camTargetY,player.z+(ridingDragon||ridingBike?Math.cos(player.ry)*(ridingBike?2:3):0));

    bikeEffects.update(dt,ridingBike?player.mount:null,player.onGround,horizSpeed);
    skyDome.position.copy(camera.position);
    finish.render();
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
    networkState:()=>({x:player.x,y:player.y,z:player.z,ry:player.ry,gravity:player.gravityDir,charId:player.charId,mount:player.mount?.type||null,parachute:parachute.state().open,realm:realmId,active:!document.body.classList.contains("titleOn")}),
    getAltitude,
    getPosition: () => ({x:player.x,y:player.y,z:player.z}),
    captureDistrictMap(id){const d=W.BLOCKY_DISTRICTS.find(d=>d.id===id);if(!d)throw Error('Unknown Blocky area');const existed=currentRealm.imported.zones.has(id),zone=currentRealm.imported.load(d);try{return engineApi.captureMap({minX:d.x-d.half,maxX:d.x+d.half,minZ:d.z-d.half,maxZ:d.z+d.half});}finally{if(!existed)currentRealm.imported.unload(zone);}},
    captureMap(bounds){return WWWorldViews.capture(renderer,scene,sun,{world:currentRealm,player:player.mesh,bounds,topDown:true,width:960,height:1005,hide:[cloudGroup,skyDome]});},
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
  WWOnboarding.init(engineApi);
  WWMissions.init(engineApi);
  const flightModeButton=document.createElement('button');flightModeButton.id='flightMode';flightModeButton.type='button';flightModeButton.className='place-action';flightModeButton.hidden=true;flightModeButton.title='Level: auto-level + hover assistance. Acro: expert flips and rolls. X switches modes.';flightModeButton.onclick=()=>WWFlight.toggle();document.getElementById('hudTools').append(flightModeButton);
  document.getElementById('journeyHUD').addEventListener('click',()=>UI.openMapModal());
  requestAnimationFrame(loop);
})();
