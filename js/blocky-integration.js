/* Weird World: one square island laid out from the Weird World map.
   Replaces the old Blocky World integration (separate ellipse, causeway and second island).
   Load it where the old file was. WWCompactWorld calls WWMapIsland.apply(world) last. */
window.WWMapIsland=(()=>{
 const W=WWWorlds,E=WWEntities;

 /* ---------- Map data, in pixels of the reference map. North (up) is -z. ---------- */
 const SCALE=2.2;                         // world units per map pixel
 const ORIGIN={px:460,py:520,x:0,z:-5};   // centre of the walled garden = Weird World core
 const toWorld=(px,py)=>({x:ORIGIN.x+(px-ORIGIN.px)*SCALE,z:ORIGIN.z+(py-ORIGIN.py)*SCALE});
 const toMap=(x,z)=>({px:ORIGIN.px+(x-ORIGIN.x)/SCALE,py:ORIGIN.py+(z-ORIGIN.z)/SCALE});
 const COAST={px:726,py:560,halfW:424,halfH:432,corner:55,beach:22};
 const GARDEN={left:375,right:547,top:435,bottom:607,gate:15};
 // Order matters: the more specific names are matched first.
 const PLACES=[
  {label:'Gateway of India', px:770, py:390,id:'gateway',match:/gateway/},
  {label:'Cold Street, India',px:1042,py:257,id:'india',  match:/cold|india/},
  {label:'Umbrella Sea',     px:500, py:838,             match:/umbrella/},
  {label:'Open Sea',         px:737, py:173,             match:/open.?sea|ocean|\bsea\b/},
  {label:'Canyon Railway',   px:488, py:265,id:'canyon', match:/canyon/},
  {label:'Mountain Highway', px:794, py:265,id:'highway',match:/highway|mountain/},
  {label:'Tabletop Isle',    px:1045,py:451,id:'diorama',match:/tabletop|diorama/},
  {label:'E2 World Valley',  px:665, py:501,             match:/e2.?world|world.?valley/},
  {label:'E2 Main Street',   px:869, py:503,id:'town',   match:/main.?street/},
  {label:'Euroville',        px:440, py:663,id:'euro',   match:/euro/},
  {label:'Sky Island',       px:636, py:663,             match:/sky.?island/},
  {label:'The Living Library',px:838,py:662,id:'library',match:/library/},
  {label:'Toast Valley',     px:1042,py:662,             match:/toast/},
  {label:'Dragon Skies',     px:793, py:826,             match:/dragon/}
 ];
 const ROADS=[
  [[737,150],[737,268],[700,270],[700,340],[635,340],[635,422],[585,425],[585,517],[547,517]],
  [[737,268],[794,268]],
  [[498,335],[498,355],[462,355],[462,435]],
  [[375,517],[352,517]],
  [[460,607],[460,645],[440,663],[390,668]],
  [[460,645],[525,645],[525,800]],
  [[525,645],[525,625],[745,625],[745,800]],
  [[595,517],[595,625]],
  [[665,501],[670,625],[636,663]],
  [[440,785],[440,805],[525,800],[660,800],[660,862]],
  [[660,800],[745,798],[950,798],[950,900],[905,960]],
  [[838,780],[838,798]],
  [[950,798],[950,700],[975,700],[975,640],[1042,640],[1042,662]],
  [[1042,640],[1042,615]],
  [[975,640],[975,580],[885,580],[885,640],[838,662]],
  [[885,580],[770,580],[770,480],[710,480],[710,450]],
  [[770,480],[770,390]],
  [[869,503],[885,580]],
  [[930,580],[930,400],[1040,400],[1040,330],[1042,257]],
  [[975,580],[975,545],[1045,451]],
  [[793,826],[793,798]]
 ];
 // Forest patches: [centre px, centre py, radius x, radius y]
 const FORESTS=[
  [520,190,100,35],[640,200,75,45],[885,195,80,35],[1060,210,70,22],[365,300,35,60],[620,290,50,35],
  [920,330,75,40],[1080,350,45,50],[355,390,35,35],[360,575,28,55],[640,465,45,40],[640,570,55,45],
  [725,555,30,55],[980,450,40,55],[1090,570,35,60],[975,590,35,25],[570,720,40,65],[705,725,35,60],
  [765,760,25,30],[915,755,25,35],[370,760,40,45],[385,910,50,45],[490,930,80,30],[600,900,45,55],
  [700,930,45,35],[905,900,40,50],[1010,890,40,40],[1085,860,30,60],[1060,930,55,28]
 ];

 /* ---------- Land shape ---------- */
 const GROUND=-.05,TILE_TOP=-.14,SEA=-3,CELL=10,SKIRT=24;
 const coastDistance=(x,z)=>{ // map pixels; negative = on land
  const p=toMap(x,z),r=COAST.corner;
  const qx=Math.abs(p.px-COAST.px)-(COAST.halfW-r),qy=Math.abs(p.py-COAST.py)-(COAST.halfH-r);
  const wobble=3*Math.sin(p.px*.11+p.py*.07)+2*Math.cos(p.py*.13-p.px*.05);
  return Math.hypot(Math.max(qx,0),Math.max(qy,0))+Math.min(Math.max(qx,qy),0)-r+wobble;
 };
 const snap=v=>Math.floor(v/CELL)*CELL+CELL/2;
 const onLand=(x,z)=>coastDistance(snap(x),snap(z))<=0;
 // The Weird World swimming lagoon (after compaction) stays open water.
 const inLagoon=(x,z)=>x>48&&x<92&&z>47&&z<93;
 const nw=toWorld(COAST.px-COAST.halfW-6,COAST.py-COAST.halfH-6),se=toWorld(COAST.px+COAST.halfW+6,COAST.py+COAST.halfH+6);
 const bounds={minX:Math.floor(nw.x/CELL)*CELL,maxX:Math.ceil(se.x/CELL)*CELL,minZ:Math.floor(nw.z/CELL)*CELL,maxZ:Math.ceil(se.z/CELL)*CELL};
 const roads=ROADS.map(line=>line.map(([px,py])=>toWorld(px,py)));

 /* ---------- Place the 14 original areas on their map markers ---------- */
 const catalog=BlockyWorldSource(null);
 const entrances={canyon:[-68,14],town:[132,-9],gateway:[-60,26],india:[0,-72],library:[18,45],highway:[43,-12],euro:[-90,45],diorama:[-9,-15]};
 const unused=new Map(catalog.map(l=>[l.id,l]));
 const text=l=>(l.id+' '+(l.name||BlockyWorldSource(l.id,{preview:true}).name||'')).toLowerCase();
 const chosen=new Map();
 const claim=(place,level)=>{if(level&&!chosen.has(place)&&unused.has(level.id)){chosen.set(place,level.id);unused.delete(level.id);}};
 for(const p of PLACES)if(p.id)claim(p,unused.get(p.id));
 for(const p of PLACES)claim(p,[...unused.values()].find(l=>p.match.test(text(l))));
 for(const p of PLACES)if(!chosen.has(p)){const l=unused.values().next().value;if(l){console.warn('Map place "'+p.label+'" had no name match; using level "'+l.id+'"');claim(p,l);}}

 const gardenMin=toWorld(GARDEN.left,GARDEN.top),gardenMax=toWorld(GARDEN.right,GARDEN.bottom);
 const placed=PLACES.filter(p=>chosen.has(p)).map(p=>({p,...toWorld(p.px,p.py)}));
 // Largest half-width that keeps an area clear of its neighbours and the walled garden.
 const room=a=>{
  let half=Math.max(gardenMin.x-a.x,a.x-gardenMax.x,gardenMin.z-a.z,a.z-gardenMax.z)-SKIRT-4;
  for(const b of placed)if(a!==b)half=Math.min(half,Math.max(Math.abs(a.x-b.x),Math.abs(a.z-b.z))/2-SKIRT-2);
  return Math.max(30,half);
 };
 const imported=placed.map(a=>{
  const sourceId=chosen.get(a.p),info=BlockyWorldSource(sourceId,{preview:true,entry:entrances[sourceId]});
  const scale=Math.min(.7,room(a)*2/info.size),y=info.water>-50?-info.water*scale:0;
  return {id:'bw-'+sourceId,sourceId,name:a.p.label,sub:info.sub+' · Original Blocky World',rides:info.rides,x:a.x,z:a.z,y,scale,region:'blocky',from:null,info,radius:info.size*scale*.56,half:info.size*scale/2,entry:{x:a.x+info.spawn[0]*scale,y:y+info.spawnY*scale,z:a.z+info.spawn[1]*scale},imported:true};
 });
 const footprint=(d,x,z)=>Math.abs(x-d.x)<=d.half+SKIRT&&Math.abs(z-d.z)<=d.half+SKIRT;

 W.BLOCKY_DISTRICTS=imported;
 W.BLOCKY_BOUNDS=bounds;
 W.BLOCKY_LAND=(x,z,inset=0)=>coastDistance(x,z)<=-inset/SCALE;
 W.WORLD_LAND_LINK={start:0,end:0,halfWidth:()=>0,centerZ:()=>0}; // no causeway: it is one island
 W.ISLAND={bounds,toWorld,toMap,onLand,roads,places:PLACES,garden:{min:gardenMin,max:gardenMax}};
 W.DISTRICTS.push(...imported);

 function apply(world){
  const root=world.group,oldGround=world.groundHeight,oldWater=world.waterHeight;
  const dummy=new THREE.Object3D();
  const batch=(color,boxes,name)=>{
   if(!boxes.length)return null;
   const mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),E.mat(color,{rough:.9,metal:0}),boxes.length);
   boxes.forEach((b,i)=>{dummy.position.set(b.x,b.y,b.z);dummy.rotation.set(0,b.ry||0,0);dummy.scale.set(b.w,b.h,b.d);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);});
   mesh.instanceMatrix.needsUpdate=true;mesh.receiveShadow=true;mesh.frustumCulled=false;if(name)mesh.name=name;root.add(mesh);return mesh;
  };
  // Remove the old ragged core terrain, its ravine bridges and their invisible rails.
  for(const child of [...root.children])if(child.name==='Continuous terrain')root.remove(child);
  world.solids=world.solids.filter(s=>!(s.fence&&s.bottom===-.5));

  const alias=W.DISTRICTS.find(d=>d.id==='blocky');
  if(alias&&imported[0])Object.assign(alias,{x:70,z:-75,radius:0,entry:{...imported[0].entry},name:'Blocky World'});

  /* Ground tiles, merged into strips. Tiles under each area are separate so they can be hidden. */
  const tiles=(list,type,test)=>{
   for(let z=bounds.minZ;z<bounds.maxZ;z+=CELL){
    let start=null;
    for(let x=bounds.minX;x<=bounds.maxX;x+=CELL){
     const cx=x+CELL/2,cz=z+CELL/2,d=coastDistance(cx,cz);
     const ok=x<bounds.maxX&&d<=0&&(d>-COAST.beach?'sand':'grass')===type&&!inLagoon(cx,cz)&&test(cx,cz);
     if(ok&&start===null)start=x;
     if(!ok&&start!==null){list.push({x:(start+x)/2,y:(TILE_TOP-8)/2,z:cz,w:x-start,h:TILE_TOP+8,d:CELL});start=null;}
    }
   }
   return list;
  };
  const open=(x,z)=>!imported.some(d=>footprint(d,x,z));
  batch('#739457',tiles([],'grass',open),'Island grass');
  batch('#e6cf94',tiles([],'sand',open),'Island beach');
  const patches=new Map(imported.map(d=>{
   const own=(x,z)=>footprint(d,x,z);
   return [d.id,[batch('#739457',tiles([],'grass',own)),batch('#e6cf94',tiles([],'sand',own))].filter(Boolean)];
  }));
  const showPatch=(id,on)=>patches.get(id).forEach(m=>{m.visible=on;});

  const ocean=E.box(bounds.maxX-bounds.minX+1600,.15,bounds.maxZ-bounds.minZ+1600,'#1d6f8f',(bounds.minX+bounds.maxX)/2,SEA-.08,(bounds.minZ+bounds.maxZ)/2);
  // The lagoon basin sits at -3, so the sea surface lies just below it.
  ocean.position.y=-3.2;ocean.castShadow=false;root.add(ocean);

  /* Roads */
  const paving=[],joints=[];
  for(const line of roads){
   for(let i=1;i<line.length;i++){
    const a=line[i-1],b=line[i],length=Math.hypot(b.x-a.x,b.z-a.z),n=Math.max(1,Math.ceil(length/6)),ry=Math.atan2(b.x-a.x,b.z-a.z);
    for(let j=0;j<n;j++){const t=(j+.5)/n,x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t;if(open(x,z)&&onLand(x,z))paving.push({x,y:-.1,z,w:9,h:.12,d:length/n+.3,ry});}
   }
   for(const p of line)if(open(p.x,p.z)&&onLand(p.x,p.z))joints.push({x:p.x,y:-.085,z:p.z,w:13,h:.12,d:13});
  }
  batch('#dcc592',paving,'Island roads');batch('#cfae78',joints);
  W.MAP_ROUTES=roads;

  /* Stone wall around the Weird World garden, with a gate on each side */
  const wall=[],caps=[],gate=GARDEN.gate*SCALE,mid=toWorld(GARDEN.left+86,GARDEN.top+82);
  const run=(horizontal,fixed,from,to,centre)=>{
   for(const [a,b] of [[from,centre-gate],[centre+gate,to]]){
    const length=b-a,c=(a+b)/2,x=horizontal?c:fixed,z=horizontal?fixed:c,w=horizontal?length:3,d=horizontal?3:length;
    wall.push({x,y:1,z,w,h:2.2,d});caps.push({x,y:2.25,z,w:w+.4,h:.35,d:d+.4});
    world.solids.push({x,z,hw:w/2,hd:d/2,bottom:-.5,top:2.4});
   }
  };
  run(true,gardenMin.z,gardenMin.x,gardenMax.x,mid.x);run(true,gardenMax.z,gardenMin.x,gardenMax.x,mid.x);
  run(false,gardenMin.x,gardenMin.z,gardenMax.z,mid.z);run(false,gardenMax.x,gardenMin.z,gardenMax.z,mid.z);
  batch('#8d9a9a',wall,'Garden wall');batch('#c3cbc4',caps);

  /* Forests */
  let seed=811;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
  const nearRoad=(x,z)=>roads.some(l=>l.some((b,i)=>{if(!i)return false;const a=l[i-1],dx=b.x-a.x,dz=b.z-a.z,t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-a.x-dx*t,z-a.z-dz*t)<11;}));
  const inGarden=(x,z)=>x>gardenMin.x-8&&x<gardenMax.x+8&&z>gardenMin.z-8&&z<gardenMax.z+8;
  const trunks=[],low=[],midLeaf=[],top=[];
  const plant=(x,z)=>{
   if(coastDistance(x,z)>-COAST.beach-3||inGarden(x,z)||!open(x,z)||nearRoad(x,z))return;
   const s=1.1+rnd()*.6;
   trunks.push({x,y:1.2*s,z,w:.9*s,h:2.4*s,d:.9*s});
   low.push({x,y:3*s,z,w:5*s,h:1.8*s,d:5*s});midLeaf.push({x,y:4.7*s,z,w:3.5*s,h:1.7*s,d:3.5*s});top.push({x,y:6.3*s,z,w:1.9*s,h:1.6*s,d:1.9*s});
  };
  for(const [px,py,rx,ry] of FORESTS){
   const c=toWorld(px,py),count=Math.round(rx*ry/18);
   for(let i=0;i<count;i++){const a=rnd()*Math.PI*2,r=Math.sqrt(rnd());plant(c.x+Math.cos(a)*r*rx*SCALE,c.z+Math.sin(a)*r*ry*SCALE);}
  }
  for(let i=0;i<500;i++)plant(bounds.minX+rnd()*(bounds.maxX-bounds.minX),bounds.minZ+rnd()*(bounds.maxZ-bounds.minZ));
  batch('#795135',trunks);batch('#2f6b35',low);batch('#43873b',midLeaf);batch('#68a844',top);

  /* ---------- Streaming of the original areas ---------- */
  const zones=new Map(),status={loads:0,unloads:0,pending:false};
  function nativeGround(x,z,y=999){
   let best=-999;
   for(const zone of zones.values()){
    const d=zone.d,distance=Math.max(Math.abs(x-d.x),Math.abs(z-d.z));
    if(distance>d.half+SKIRT)continue;
    if(distance>d.half){const ratio=(d.half-.02)/distance,ex=(x-d.x)*ratio/d.scale,ez=(z-d.z)*ratio/d.scale,edge=Math.max(-12,zone.native.terrain(ex,ez)*d.scale+d.y);best=Math.max(best,edge+(GROUND-edge)*(distance-d.half)/SKIRT);continue;}
    best=Math.max(best,zone.native.ground((x-d.x)/d.scale,(z-d.z)/d.scale,(y-d.y)/d.scale)*d.scale+d.y);
   }
   return best;
  }
  const loadedAt=(x,z)=>[...zones.values()].some(zone=>footprint(zone.d,x,z));
  world.naturalLand=(x,z)=>onLand(x,z);
  world.groundHeight=(x,z,y=999)=>{
   const base=oldGround(x,z,y);
   if(inLagoon(x,z))return base;
   const island=onLand(x,z)&&!loadedAt(x,z)?GROUND:-999;
   return Math.max(base,island,nativeGround(x,z,y));
  };
  world.nativeBlocked=(x,z,y,rad=.35)=>{for(const zone of zones.values()){const d=zone.d;if(Math.abs(x-d.x)>d.half||Math.abs(z-d.z)>d.half)continue;if(zone.native.walls((x-d.x)/d.scale,(z-d.z)/d.scale,(y-d.y)/d.scale,rad/d.scale))return true;}return false;};
  world.waterHeight=(x,z)=>{
   if(inLagoon(x,z))return oldWater(x,z);
   for(const zone of zones.values()){const d=zone.d;if(Math.abs(x-d.x)>d.half||Math.abs(z-d.z)>d.half||d.info.water<-50)continue;const s=zone.native.sample((x-d.x)/d.scale,(z-d.z)/d.scale);if(s.wet)return d.y+s.water*d.scale;}
   return onLand(x,z)?null:SEA;
  };
  W.MAP_CORE_SAMPLE=(x,z)=>onLand(x,z);

  const tmp=new THREE.Vector3(),seat=new THREE.Vector3();
  function load(d){
   if(zones.has(d.id))return zones.get(d.id);
   const native=BlockyWorldSource(d.sourceId,{integrated:true}),zone={d,native,vehicles:[],npcs:[],last:performance.now()};native.group.position.set(d.x,d.y,d.z);native.group.scale.setScalar(d.scale);root.add(native.group);zones.set(d.id,zone);status.loads++;showPatch(d.id,false);
   // Earth slopes join the area edges to the island ground.
   const vertices=[],colors=[],color=new THREE.Color('#739457');
   for(let side=0;side<4;side++)for(let a=-d.half;a<d.half;a+=4){
    const end=Math.min(d.half,a+4),edge=t=>side===0?[t,-d.half]:side===1?[d.half,t]:side===2?[-t,d.half]:[-d.half,-t],p=edge(a),q=edge(end),outer=v=>v.map(n=>n*(d.half+SKIRT)/d.half),o=outer(p),r=outer(q);
    const h=v=>Math.max(-12,native.terrain(Math.max(-d.half+.02,Math.min(d.half-.02,v[0]))/d.scale,Math.max(-d.half+.02,Math.min(d.half-.02,v[1]))/d.scale)*d.scale+d.y);
    for(const v of [[...p,h(p)],[...q,h(q)],[...r,TILE_TOP],[...p,h(p)],[...r,TILE_TOP],[...o,TILE_TOP]]){vertices.push(v[0]+d.x,v[2],v[1]+d.z);colors.push(color.r,color.g,color.b);}
   }
   const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geo.computeVertexNormals();zone.skirt=new THREE.Mesh(geo,new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}));root.add(zone.skirt);
   native.group.updateMatrixWorld(true);
   for(const v of native.vehicles){
    const isRail=v.kind==='train';let mesh;
    v.g.getWorldPosition(tmp);const pos=tmp.clone();
    if(isRail)mesh=v.g;else{mesh=new THREE.Group();mesh.position.copy(pos);mesh.scale.setScalar(d.scale);mesh.rotation.y=v.yaw||0;native.group.remove(v.g);v.g.position.set(0,0,0);v.g.rotation.y=0;mesh.add(v.g);root.add(mesh);}
    const adapter={mesh,type:v.name||v.kind,x:pos.x,y:pos.y,z:pos.z,ry:v.yaw||0,maxSpeed:(v.p.max||12)*d.scale,speed:0,canFly:!!v.flies||['dragon','magicbook','toast','balloon'].includes(v.kind),isBoat:v.kind==='boat',isRail,sourceId:d.id,native:v,zone,
     getSeat(){root.updateMatrixWorld(true);v.seat.getWorldPosition(seat);return seat.clone();},
     nativeAction(){native.action(v);},
     animate(dt,time,speed,ridden,vertical=0){if(isRail)return;v.vy=vertical/d.scale;const restore=v.g.position.clone();v.g.position.set((mesh.position.x-d.x)/d.scale,(mesh.position.y-d.y)/d.scale,(mesh.position.z-d.z)/d.scale);v.yaw=adapter.ry;native.animate(v,dt,time,speed/d.scale,ridden,(world.groundHeight(adapter.x,adapter.z,adapter.y)-d.y)/d.scale);v.g.position.copy(restore);if(v.spin>0&&v.body){const turn=Math.min(v.spin,dt*6);v.spin-=turn;v.body.rotation.y+=turn;}if(adapter.isBoat){v.g.rotation.z=Math.sin(time*1.1)*.025;v.g.rotation.x=Math.cos(time*.9)*.02;}},
     railStep(dt,throttle,ridden){native.train(v,dt,throttle,ridden);native.group.updateMatrixWorld(true);v.g.getWorldPosition(tmp);adapter.x=tmp.x;adapter.y=tmp.y;adapter.z=tmp.z;adapter.ry=v.yaw;},
    };
    mesh.userData.seatY=(v.seat.position.y||1)*d.scale;zone.vehicles.push(adapter);world.vehicles.push(adapter);
   }
   for(const n of native.npcs){if(!n.talk)continue;n.p.g.getWorldPosition(tmp);const adapter={mesh:n.p.g,charId:'hero',name:n.talk.name+' · NPC',x:tmp.x,y:tmp.y,z:tmp.z,lines:n.talk.lines.map(line=>line.replace(/press R/gi,'press G').replace('Press E again and she lands by herself. Just do not ask her to land over the void.','Use C to descend toward an island, then press E to hop off.')),sourceId:d.id};zone.npcs.push(adapter);world.npcs.push(adapter);}
   return zone;
  }
  function unload(zone){
   root.remove(zone.native.group);root.remove(zone.skirt);zone.skirt.geometry.dispose();zone.skirt.material.dispose();for(const v of zone.vehicles)if(!v.isRail)root.remove(v.mesh);
   world.vehicles=world.vehicles.filter(v=>v.sourceId!==zone.d.id);world.npcs=world.npcs.filter(n=>n.sourceId!==zone.d.id);
   const geometries=new Set(),materials=new Set(),textures=new Set();const collect=o=>{if(o.geometry)geometries.add(o.geometry);for(const m of(Array.isArray(o.material)?o.material:o.material?[o.material]:[])){if(m.userData.sharedCharacter)continue;materials.add(m);if(m.map)textures.add(m.map);}};zone.native.group.traverse(collect);zone.vehicles.forEach(v=>v.mesh.traverse(collect));geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());zones.delete(zone.d.id);status.unloads++;showPatch(zone.d.id,true);
  }
  world.updateImported=(dt,time,player)=>{
   const candidates=imported.filter(d=>!d.failed&&!zones.has(d.id)&&Math.hypot(player.x-d.x,player.z-d.z)<d.half+95).sort((a,b)=>Math.hypot(player.x-a.x,player.z-a.z)-Math.hypot(player.x-b.x,player.z-b.z));
   if(candidates.length&&!status.pending){status.pending=true;setTimeout(()=>{try{load(candidates[0]);}catch(e){candidates[0].failed=true;status.error=String(e);console.error('Blocky World import failed',candidates[0].id,e);}finally{status.pending=false;}},20);}
   for(const zone of [...zones.values()]){
    const d=zone.d,pinned=zone.vehicles.some(v=>v===player.mount||Math.hypot(player.x-v.x,player.z-v.z)<90);
    if(!pinned&&Math.hypot(player.x-d.x,player.z-d.z)>d.half+300){unload(zone);continue;}
    zone.native.group.visible=Math.hypot(player.x-d.x,player.z-d.z)<d.half+260;
    if(!zone.native.group.visible&&!pinned)continue;
    zone.native.tick(dt,time,new THREE.Vector3((player.x-d.x)/d.scale,(player.y-d.y)/d.scale,(player.z-d.z)/d.scale));
    for(const v of zone.vehicles){if(v.isRail&&v!==player.mount)v.railStep(dt,0,false);else if(v!==player.mount){v.mesh.visible=Math.hypot(player.x-v.x,player.z-v.z)<145;v.animate(dt,time,0,false);}}
   }
  };
  world.imported={catalog:imported,zones,status,load,unload,bridges:[],gates:[],ground:nativeGround};
  world.enterBlocky=()=>load(imported[0]);
  root.updateMatrixWorld(true);
  return world;
 }
 return {apply};
})();