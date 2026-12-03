/* Fits the fourteen original Blocky World levels into the existing continuous world. */
(() => {
 const W=WWWorlds,E=WWEntities,baseBuild=W.buildRealm;
 const layout=[
  ['canyon',-265,-105,.8,'west','hub'],['town',-275,85,.65,'west','town'],
  ['gateway',-235,300,.75,'coast','town'],['india',0,285,.75,'south','gravity'],
  ['valley',0,-270,.8,'north','space'],['library',-250,-320,.8,'north','canyon'],
  ['sky',0,-510,.8,'sky','valley'],['dragon',245,-510,.8,'sky','sky'],
  ['toast',275,-290,.75,'east','highway'],['highway',270,-90,.8,'east','toast'],
  ['euro',250,150,.8,'coast','sea'],['sea',455,170,.8,'coast','euro'],
  ['brolly',470,-80,.8,'coast','sea'],['diorama',250,370,.85,'south','euro']
 ];
 const catalog=BlockyWorldSource(null);
 const entrances={canyon:[-68,14],town:[132,-9],gateway:[-60,26],india:[0,-72],library:[18,45],highway:[-68,0],euro:[-90,45],diorama:[-9,-15]};
 const imported=layout.map(([sourceId,x,z,scale,region,from])=>{
  const info=BlockyWorldSource(sourceId,{preview:true,entry:entrances[sourceId]});
  const y=region==='coast'&&info.water>-50?-info.water*scale:0;
  return {id:'bw-'+sourceId,sourceId,name:info.name,sub:info.sub+' · Original Blocky World',rides:info.rides,x,z,y,scale,region,from,info,radius:info.size*scale*.56,half:info.size*scale/2,entry:{x:x+info.spawn[0]*scale,y:y+info.spawnY*scale,z:z+info.spawn[1]*scale},imported:true};
 });
 for(const [id,name] of [['town','Village Shops'],['toast','Buttercup Hamlet'],['library',"Bookkeeper's Grove"],['sea','Village Lagoon']]){const d=W.DISTRICTS.find(d=>d.id===id);if(d)d.name=name;}
 W.DISTRICTS.push(...imported);
 W.MAP_BOUNDS={minX:-390,maxX:575,minZ:-625,maxZ:490};
 const byId=id=>W.DISTRICTS.find(d=>d.id===id)||imported.find(d=>d.sourceId===id);
 W.buildRealm=()=>{
  const world=baseBuild(),root=world.group,oldGround=world.groundHeight;
  W.MAP_ROUTES=[];for(const v of [-85,0,85]){W.MAP_ROUTES.push([{x:-130,z:v},{x:130,z:v}],[{x:v,z:-125},{x:v,z:125}]);}
  W.MAP_CORE_SAMPLE=(x,z)=>world.naturalLand(x,z);
  const zones=new Map(),bridges=[],status={loads:0,unloads:0,pending:false};
  const dummy=new THREE.Object3D();
  const batch=(group,color,boxes)=>{const mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),E.mat(color,{rough:.9,metal:0}),boxes.length);boxes.forEach((b,i)=>{dummy.position.set(b.x,b.y,b.z);dummy.rotation.set(b.rx||0,b.ry||0,0);dummy.scale.set(b.w,b.h,b.d);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);});mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);return mesh;};
  function connect(a,b){
   const start=a.entry||{x:a.x,y:0,z:a.z},end=b.entry||{x:b.x,y:0,z:b.z};
   const length=Math.hypot(end.x-start.x,end.z-start.z),yaw=Math.atan2(end.x-start.x,end.z-start.z),nx=Math.cos(yaw),nz=-Math.sin(yaw);
   // Approach high terrain above its rim; descend only after reaching the level's safe spawn.
   const high=Math.max(start.y,end.y,b.info?b.y+b.info.maxHeight*b.scale+18:0);
   const ascent=a.outskirts?Math.min(.65,Math.max(.25,(high-start.y)/.65/length)):Math.min(.25,Math.max(.05,(high-start.y)/.8/length));
   let points=[{...start},{x:start.x+(end.x-start.x)*ascent,y:high,z:start.z+(end.z-start.z)*ascent},{x:start.x+(end.x-start.x)*.8,y:high,z:start.z+(end.z-start.z)*.8},{...end}];
   if(b.sourceId==='highway')points=[{...start},{x:165,y:high,z:-150},{x:190,y:high,z:-80},{...end}];
   if(b.sourceId==='library')points=[{...start},{x:end.x,y:high,z:b.z+b.half+15},{...end}];
   W.MAP_ROUTES.push(points);
   const group=new THREE.Group(),planks=[],posts=[],rails=[];
   for(let k=0;k<points.length-1;k++){
    const s=points[k],e=points[k+1],len=Math.hypot(e.x-s.x,e.z-s.z),angle=Math.atan2(e.y-s.y,len),yaw=Math.atan2(e.x-s.x,e.z-s.z),nx=Math.cos(yaw),nz=-Math.sin(yaw),slopeLength=Math.hypot(len,e.y-s.y);bridges.push({sx:s.x,sz:s.z,ex:e.x,ez:e.z,sy:s.y,ey:e.y,width:4.1});
    const count=Math.max(1,Math.ceil(slopeLength/2));
    for(let j=0;j<=count;j++){const t=j/count,x=s.x+(e.x-s.x)*t,z=s.z+(e.z-s.z)*t,y=s.y+(e.y-s.y)*t;
     planks.push({x,y:y-.1,z,w:8,h:.24,d:slopeLength/count+.08,ry:yaw,rx:-angle});
     if(j%3===0)for(const side of [-1,1]){posts.push({x:x+nx*side*4,y:y+.65,z:z+nz*side*4,w:.2,h:1.6,d:.2});rails.push({x:x+nx*side*4,y:y+1.2,z:z+nz*side*4,w:.13,h:.16,d:slopeLength/count*3+.1,ry:yaw,rx:-angle});}
    }
   }
   batch(group,'#ba995e',planks);batch(group,'#72533a',posts);batch(group,'#ddbf83',rails);root.add(group);
  }
  // Depart on the existing outer roads; tall bridges never start in a village plaza.
  const gates={
   westNorth:{x:-85,z:-125,label:'WEST | Canyon Railway'},
   westSouth:{x:-85,z:125,label:'WEST | E2 Main Street'},
   northEast:{x:85,z:-125,label:'NORTH / EAST | Valley + Highway'},
   southEast:{x:85,z:125,label:'EAST | Euroville + Sea'},
   south:{x:0,z:125,label:'SOUTH | Cold Street India'}
  };
  for(const gate of Object.values(gates)){
   gate.entry={x:gate.x,y:0,z:gate.z};gate.outskirts=true;
   for(const side of [-1,1])root.add(E.box(.3,3.5,.3,'#806343',gate.x+side*4.4,1.65,gate.z));
   root.add(E.box(9.3,.3,.4,'#aa8953',gate.x,3.25,gate.z));
   const canvas=document.createElement('canvas');canvas.width=768;canvas.height=96;
   const paint=canvas.getContext('2d');paint.fillStyle='#2b5145';paint.fillRect(0,0,768,96);paint.fillStyle='#ffedbb';paint.font='bold 28px Arial';paint.textAlign='center';paint.fillText(gate.label,384,59);
   const texture=new THREE.CanvasTexture(canvas);texture.encoding=THREE.sRGBEncoding;
   const sign=new THREE.Mesh(new THREE.PlaneGeometry(8,.95),new THREE.MeshBasicMaterial({map:texture,side:THREE.DoubleSide}));sign.position.set(gate.x,3.15,gate.z+.24);root.add(sign);
  }
  const departures={canyon:gates.westNorth,town:gates.westSouth,highway:gates.northEast,valley:gates.northEast,euro:gates.southEast,india:gates.south};
  for(const d of imported){const origin=departures[d.sourceId]||byId('bw-'+d.from)||byId(d.from);if(origin)connect(origin,d);}
  // Additional road loops connect the eastern and southern districts.
  connect(byId('bw-toast'),byId('bw-dragon'));
  const coastal=(x,z)=>((x>175&&x<570&&z>-175&&z<445)||(x>-335&&x<250&&z>210&&z<435))&&!(Math.abs(x)<75&&Math.abs(z-285)<78);
  const waterTiles=[[],[],[]];for(let x=-330;x<570;x+=10)for(let z=-170;z<440;z+=10)if(coastal(x+5,z+5))waterTiles[Math.abs((x+z)/10)%3].push({x:x+5,y:-.09,z:z+5,w:10.05,h:.08,d:10.05});waterTiles.forEach((tiles,i)=>{if(tiles.length){const m=batch(root,['#359bb9','#389fbc','#3ba3bf'][i],tiles);m.castShadow=false;}});
  function bridgeHeight(x,z,y){let best=-999;for(const b of bridges){const dx=b.ex-b.sx,dz=b.ez-b.sz,length2=dx*dx+dz*dz,t=((x-b.sx)*dx+(z-b.sz)*dz)/length2;if(t<0||t>1)continue;const px=b.sx+dx*t,pz=b.sz+dz*t;if(Math.hypot(x-px,z-pz)>b.width)continue;const height=b.sy+(b.ey-b.sy)*t;if(height<=y+2.5&&height>best)best=height;}return best;}
  function nativeGround(x,z,y=999){let best=-999;for(const zone of zones.values()){const d=zone.d;if(Math.abs(x-d.x)>d.half||Math.abs(z-d.z)>d.half)continue;const h=zone.native.ground((x-d.x)/d.scale,(z-d.z)/d.scale,(y-d.y)/d.scale)*d.scale+d.y;if(h>best)best=h;}return best;}
  world.groundHeight=(x,z,y=999)=>Math.max(oldGround(x,z),nativeGround(x,z,y),bridgeHeight(x,z,y));
  world.nativeBlocked=(x,z,y)=>{for(const zone of zones.values()){const d=zone.d;if(Math.abs(x-d.x)>d.half||Math.abs(z-d.z)>d.half)continue;if(zone.native.walls((x-d.x)/d.scale,(z-d.z)/d.scale,(y-d.y)/d.scale,.35/d.scale))return true;}return false;};
  world.waterHeight=(x,z)=>{for(const zone of zones.values()){const d=zone.d;if(Math.abs(x-d.x)>d.half||Math.abs(z-d.z)>d.half||d.info.water<-50)continue;const s=zone.native.sample((x-d.x)/d.scale,(z-d.z)/d.scale);if(s.wet)return d.y+s.water*d.scale;}return coastal(x,z)?0:null;};
  const tmp=new THREE.Vector3(),seat=new THREE.Vector3();
  function load(d){
   if(zones.has(d.id))return zones.get(d.id);
   const native=BlockyWorldSource(d.sourceId,{integrated:true}),zone={d,native,vehicles:[],npcs:[],last:performance.now()};native.group.position.set(d.x,d.y,d.z);native.group.scale.setScalar(d.scale);root.add(native.group);zones.set(d.id,zone);status.loads++;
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
   root.remove(zone.native.group);for(const v of zone.vehicles)if(!v.isRail)root.remove(v.mesh);
   world.vehicles=world.vehicles.filter(v=>v.sourceId!==zone.d.id);world.npcs=world.npcs.filter(n=>n.sourceId!==zone.d.id);
   const geometries=new Set(),materials=new Set(),textures=new Set();const collect=o=>{if(o.geometry)geometries.add(o.geometry);for(const m of(Array.isArray(o.material)?o.material:o.material?[o.material]:[])){if(m.userData.sharedCharacter)continue;materials.add(m);if(m.map)textures.add(m.map);}};zone.native.group.traverse(collect);zone.vehicles.forEach(v=>v.mesh.traverse(collect));geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());zones.delete(zone.d.id);status.unloads++;
  }
  world.updateImported=(dt,time,player)=>{
   const candidates=imported.filter(d=>!d.failed&&!zones.has(d.id)&&Math.hypot(player.x-d.x,player.z-d.z)<d.radius+115).sort((a,b)=>Math.hypot(player.x-a.x,player.z-a.z)-Math.hypot(player.x-b.x,player.z-b.z));
   if(candidates.length&&!status.pending){status.pending=true;setTimeout(()=>{try{load(candidates[0]);}catch(e){candidates[0].failed=true;status.error=String(e);console.error('Blocky World import failed',candidates[0].id,e);}finally{status.pending=false;}},20);}
   for(const zone of [...zones.values()]){
    const d=zone.d,pinned=zone.vehicles.some(v=>v===player.mount||Math.hypot(player.x-v.x,player.z-v.z)<90);
    if(!pinned&&Math.hypot(player.x-d.x,player.z-d.z)>d.radius+235){unload(zone);continue;}
    zone.native.group.visible=Math.hypot(player.x-d.x,player.z-d.z)<d.radius+145;
    if(!zone.native.group.visible&&!pinned)continue;
    zone.native.tick(dt,time,new THREE.Vector3((player.x-d.x)/d.scale,(player.y-d.y)/d.scale,(player.z-d.z)/d.scale));
    for(const v of zone.vehicles){if(v.isRail&&v!==player.mount)v.railStep(dt,0,false);else if(v!==player.mount){v.mesh.visible=Math.hypot(player.x-v.x,player.z-v.z)<145;v.animate(dt,time,0,false);}}
   }
  };
  world.imported={catalog:imported,zones,status,load,unload,bridges,gates:Object.values(gates).map(g=>g.entry),ground:nativeGround};
  return world;
 };
})();
