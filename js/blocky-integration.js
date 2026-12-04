/* Fits the fourteen original Blocky World levels into the existing continuous world. */
(() => {
 const W=WWWorlds,E=WWEntities,baseBuild=W.buildRealm;
 const catalog=BlockyWorldSource(null);
 const POSITIONS={
  canyon:[0,-290], sea:[350,-390], highway:[350,-240], india:[700,-290],
  gateway:[350,-100], valley:[220,20], town:[480,20], diorama:[720,-40],
  euro:[0,240], sky:[220,240], library:[480,240], toast:[720,220],
  brolly:[60,420], dragon:[400,420]
 };
 const layout=catalog.map(level=>[level.id,...(POSITIONS[level.id]||[480,20]),.65,'blocky',null]);
 const entrances={canyon:[-68,14],town:[132,-9],gateway:[-60,26],india:[0,-72],library:[18,45],highway:[43,-12],euro:[-90,45],diorama:[-9,-15]};
 const imported=layout.map(([sourceId,x,z,scale,region,from])=>{
  const info=BlockyWorldSource(sourceId,{preview:true,entry:entrances[sourceId]});
  const y=info.water>-50?-info.water*scale:0;
  return {id:'bw-'+sourceId,sourceId,name:info.name,sub:info.sub+' · Original Blocky World',rides:info.rides,x,z,y,scale,region,from,info,radius:info.size*scale*.56,half:info.size*scale/2,entry:{x:x+info.spawn[0]*scale,y:y+info.spawnY*scale,z:z+info.spawn[1]*scale},imported:true};
 });
 W.BLOCKY_DISTRICTS=imported;
 W.BLOCKY_BOUNDS={minX:-190,maxX:890,minZ:-470,maxZ:530};
 const landStart=120,landEnd=240,linkProgressAt=x=>Math.max(0,Math.min(1,(x-landStart)/(landEnd-landStart)));
 const landHalfWidthAt=()=>480;
 const landCenterZAt=()=>20;
 W.WORLD_LAND_LINK={start:landStart,end:landEnd,halfWidth:landHalfWidthAt,centerZ:landCenterZAt};
 // Unified rounded-square island enclosing Weird World and all 14 Blocky World areas.
 W.BLOCKY_LAND=(x,z,inset=0)=>{const qx=Math.abs(x-350)-(540-90-inset),qz=Math.abs(z-30)-(500-90-inset);return Math.hypot(Math.max(qx,0),Math.max(qz,0))+Math.min(Math.max(qx,qz),0)<=90-8*(1+Math.sin(z*.015+x*.006));};
 const alias=W.DISTRICTS.find(d=>d.id==='blocky');if(alias)Object.assign(alias,{x:350,z:30,radius:0,entry:{...imported[0].entry},name:'Blocky World Island'});
 W.DISTRICTS.push(...imported);
 W.buildRealm=()=>{
  const world=baseBuild(),root=world.group,oldGround=world.groundHeight;
  W.MAP_ROUTES=[];for(const v of [-85,0,85]){W.MAP_ROUTES.push([{x:-130,z:v},{x:130,z:v}],[{x:v,z:-125},{x:v,z:125}]);}
  W.MAP_CORE_SAMPLE=(x,z)=>world.naturalLand(x,z);
  const zones=new Map(),bridges=[],status={loads:0,unloads:0,pending:false};
  const dummy=new THREE.Object3D();
  const batch=(group,color,boxes)=>{const mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),E.mat(color,{rough:.9,metal:0}),boxes.length);boxes.forEach((b,i)=>{dummy.position.set(b.x,b.y,b.z);dummy.rotation.set(b.rx||0,b.ry||0,0);dummy.scale.set(b.w,b.h,b.d);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);});mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);return mesh;};
  // The original Blocky areas share the same world scene without game-launch portals.
  const region=W.BLOCKY_BOUNDS,inside=(x,z)=>W.BLOCKY_LAND(x,z);
  const land=[],beach=[];
  for(let x=-190;x<890;x+=10)for(let z=-470;z<530;z+=10)if(inside(x+5,z+5))(W.BLOCKY_LAND(x+5,z+5,20)?land:beach).push({x:x+5,y:-14,z:z+5,w:10,h:4,d:10});
  batch(root,'#739457',land);batch(root,'#d8c593',beach);
  const ocean=E.box(1600,.15,1600,'#399fb7',350,-15.2,30);ocean.castShadow=false;root.add(ocean);
  const seaFloor=-15.2;
  const weirdLandHeight=(x,z)=>{
   const radius=Math.hypot(x/420,z/370),edge=1+.025*Math.sin(x*.025+z*.02)+.02*Math.cos(z*.035-x*.02);
   if(radius>edge||(Math.abs(x-85)<20&&Math.abs(z-85)<20))return -999;
   const t=Math.max(0,Math.min(1,(radius-.36)/(edge-.36))),ease=t*t*(3-2*t);
   return -12*ease;
  };
  const expandedLand=[],expandedBeach=[];
  for(let x=-440;x<440;x+=10)for(let z=-390;z<390;z+=10){
   const px=x+5,pz=z+5,top=weirdLandHeight(px,pz);
   if(top<=seaFloor||oldGround(px,pz)>-100)continue;
   const height=top-seaFloor,box={x:px,y:seaFloor+height/2,z:pz,w:10,h:height,d:10};
   (Math.hypot(px/420,pz/370)>.9?expandedBeach:expandedLand).push(box);
  }
  for(const surface of [batch(root,'#739457',expandedLand),batch(root,'#d8c593',expandedBeach)])if(surface)surface.userData.continuousSurface=true;
  // A broad, gently sloping land causeway joins the enlarged Weird World shore to Blocky World.
  const startHeight=weirdLandHeight(landStart,landCenterZAt(landStart));
  const landHeight=x=>{const t=Math.max(0,Math.min(1,(x-landStart)/(landEnd-landStart))),ease=t*t*(3-2*t);return startHeight+(-12-startHeight)*ease;};
  const causeway=[],causewayBeach=[],causewayRoad=[];
  for(let x=landStart;x<landEnd;x+=10){
   const top=landHeight(x+5),height=top-seaFloor,halfWidth=landHalfWidthAt(x+5),centerZ=landCenterZAt(x+5);
   for(let z=-420;z<650;z+=10){
    if(Math.abs(z+5-centerZ)>halfWidth)continue;
    const box={x:x+5,y:seaFloor+height/2,z:z+5,w:10,h:height,d:10};
    (Math.abs(z+5-centerZ)<halfWidth-25?causeway:causewayBeach).push(box);
    if(Math.abs(z+5-centerZ)<10)causewayRoad.push({x:x+5,y:top+.06,z:z+5,w:10,h:.12,d:10});
   }
  }
  for(const surface of [batch(root,'#739457',causeway),batch(root,'#d8c593',causewayBeach),batch(root,'#b9b99d',causewayRoad)])if(surface)surface.userData.continuousSurface=true;
  const mainRoad=[];
  for(let x=85;x<landStart;x+=10){const top=Math.max(weirdLandHeight(x+5,0),oldGround(x+5,0));for(let z=-10;z<10;z+=10)mainRoad.push({x:x+5,y:top+.06,z:z+5,w:10,h:.12,d:10});}
  const roadSurface=batch(root,'#68716c',mainRoad);if(roadSurface)roadSurface.userData.continuousSurface=true;
  const lanes=[];for(let x=690;x<1580;x+=10)for(let z=-110;z<780;z+=10){const gx=(x-800+110)%220,gz=(z+110)%220;if(inside(x+5,z+5)&&(gx<14||gz<14))lanes.push({x:x+5,y:-11.96,z:z+5,w:10,h:.08,d:10});}
  batch(root,'#d8c593',lanes);
  function nativeGround(x,z,y=999){let best=-999;for(const zone of zones.values()){const d=zone.d;const ax=Math.abs(x-d.x),az=Math.abs(z-d.z),distance=Math.max(ax,az);if(distance>d.half+24)continue;if(distance>d.half){const ratio=(d.half-.02)/distance,ex=(x-d.x)*ratio/d.scale,ez=(z-d.z)*ratio/d.scale,edge=Math.max(-12,zone.native.terrain(ex,ez)*d.scale+d.y);best=Math.max(best,edge+(-12-edge)*(distance-d.half)/24);continue;}const h=zone.native.ground((x-d.x)/d.scale,(z-d.z)/d.scale,(y-d.y)/d.scale)*d.scale+d.y;if(h>best)best=h;}return best;}
  const onCauseway=(x,z)=>x>=landStart&&x<=landEnd&&Math.abs(z-landCenterZAt(x))<=landHalfWidthAt(x);
  const onWeirdLand=(x,z)=>weirdLandHeight(x,z)>-100;
  const oldNaturalLand=world.naturalLand;
  world.naturalLand=(x,z)=>oldNaturalLand(x,z)||onWeirdLand(x,z)||inside(x,z)||onCauseway(x,z);
  world.groundHeight=(x,z,y=999)=>Math.max(oldGround(x,z,y),onWeirdLand(x,z)?weirdLandHeight(x,z):-999,inside(x,z)?-12:onCauseway(x,z)?landHeight(x):-999,nativeGround(x,z,y));
  world.nativeBlocked=(x,z,y)=>{for(const zone of zones.values()){const d=zone.d;if(Math.abs(x-d.x)>d.half||Math.abs(z-d.z)>d.half)continue;if(zone.native.walls((x-d.x)/d.scale,(z-d.z)/d.scale,(y-d.y)/d.scale,.35/d.scale))return true;}return false;};
  world.waterHeight=(x,z)=>{if(onCauseway(x,z))return -15;for(const zone of zones.values()){const d=zone.d;if(Math.abs(x-d.x)>d.half||Math.abs(z-d.z)>d.half||d.info.water<-50)continue;const s=zone.native.sample((x-d.x)/d.scale,(z-d.z)/d.scale);if(s.wet)return d.y+s.water*d.scale;}if(Math.abs(x-85)<18&&Math.abs(z-85)<18)return null;if(onWeirdLand(x,z))return -15;return x>500&&!inside(x,z)?-15:null;};
  const tmp=new THREE.Vector3(),seat=new THREE.Vector3();
  function load(d){
   if(zones.has(d.id))return zones.get(d.id);
   const native=BlockyWorldSource(d.sourceId,{integrated:true}),zone={d,native,vehicles:[],npcs:[],last:performance.now()};native.group.position.set(d.x,d.y,d.z);native.group.scale.setScalar(d.scale);root.add(native.group);zones.set(d.id,zone);status.loads++;
   // Broad earth slopes join the original level edges to the shared walking ground.
   const vertices=[],colors=[],color=new THREE.Color('#739457');
   for(let side=0;side<4;side++)for(let a=-d.half;a<d.half;a+=4){const end=Math.min(d.half,a+4),edge=t=>side===0?[t,-d.half]:side===1?[d.half,t]:side===2?[-t,d.half]:[-d.half,-t],p=edge(a),q=edge(end),outer=v=>v.map(n=>n*(d.half+24)/d.half),o=outer(p),r=outer(q),h=v=>Math.max(-12,native.terrain(Math.max(-d.half+.02,Math.min(d.half-.02,v[0]))/d.scale,Math.max(-d.half+.02,Math.min(d.half-.02,v[1]))/d.scale)*d.scale+d.y);for(const v of [[...p,h(p)],[...q,h(q)],[...r,-12],[...p,h(p)],[...r,-12],[...o,-12]]){vertices.push(v[0]+d.x,v[2],v[1]+d.z);colors.push(color.r,color.g,color.b);}}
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
   const geometries=new Set(),materials=new Set(),textures=new Set();const collect=o=>{if(o.geometry)geometries.add(o.geometry);for(const m of(Array.isArray(o.material)?o.material:o.material?[o.material]:[])){if(m.userData.sharedCharacter)continue;materials.add(m);if(m.map)textures.add(m.map);}};zone.native.group.traverse(collect);zone.vehicles.forEach(v=>v.mesh.traverse(collect));geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());zones.delete(zone.d.id);status.unloads++;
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
  world.imported={catalog:imported,zones,status,load,unload,bridges,gates:[],ground:nativeGround};
  world.enterBlocky=()=>load(imported[0]);
  return world;
 };
})();
