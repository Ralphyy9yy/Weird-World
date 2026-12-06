/* Detailed voxel props and landmark collision for Weird World only. */
(()=>{
 const E=WWEntities,W=WWWorlds,base=W.buildRealm;
 const names={hub:'Dragon Skylands',town:'E2 Main Street',toast:'Toast Valley',library:'Living Library',sea:'Umbrella Sea',gravity:'Gravity Flip Town',space:'Space Laundromat',storm:'Storm Orchard'};for(const d of W.DISTRICTS.filter(d=>!d.imported))d.name=names[d.id]||d.name;
 function sculpt(parts){const group=new THREE.Group(),batches=new Map(),dummy=new THREE.Object3D();for(const p of parts){if(!batches.has(p[0]))batches.set(p[0],[]);batches.get(p[0]).push(p);}for(const [color,items]of batches){const mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),E.mat(color,{rough:.85,metal:0}),items.length);items.forEach(([c,x,y,z,w,h,d],i)=>{dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);});mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);}return group;}
 function addCozyArcade(w){
  const x=23.5,z=-13,room=new THREE.Group(),parts=[],dropMeshes=[];
  room.name="Courier's Cozy Arcade";room.position.set(x,0,z);
  const part=(color,px,py,pz,width,height,depth)=>parts.push([color,px,py,pz,width,height,depth]);
  const box=(...args)=>{const mesh=E.box(...args);room.add(mesh);return mesh;};
  const annex=new THREE.Group();annex.position.set(31.5,0,z);
  annex.add(E.box(9.2,7.6,27,'#78716c',0,-4.2,0));
  annex.add(E.box(9.2,.45,27,'#4ade80',0,-.205,0));
  w.group.add(annex);w.chunks.push({group:annex,x:31.5,z,moving:[]});
  w.colliders.push({x:31.5,z,hw:4.6,hd:13.5,topY:.02});
  w.group.add(E.box(24,.12,2.4,'#cbd5e1',12,.06,-7));
  box(15.8,.28,14.4,'#604536',0,.14,0);
  w.colliders.push({x,z,hw:7.9,hd:7.2,topY:.36});
  w.solids||=[];
  for(let side of [-1,1]){
   part('#28424a',side*7.45,3.61,0,.5,6.5,14.4);
   part('#75543b',side*7.15,.85,0,.12,.55,13.4);
   part('#b87c49',side*7.13,6.95,0,.75,.3,14.5);
   w.solids.push({x:x+side*7.45,z,hw:.25,hd:7.2,bottom:.36,top:6.86});
  }
  part('#684736',-5.95,3.61,-6.8,3.1,6.5,.4);
  part('#684736',5.95,3.61,-6.8,3.1,6.5,.4);
  part('#76543c',0,.82,-6.8,9,.92,.4);
  part('#28424a',0,6.15,-6.8,9,1.42,.4);
  part('#d09a5e',0,1.35,-6.53,9,.14,.12);
  part('#d09a5e',0,5.63,-6.53,9,.14,.12);
  part('#d09a5e',-4.48,3.49,-6.53,.14,4.2,.12);
  part('#d09a5e',4.48,3.49,-6.53,.14,4.2,.12);
  w.solids.push({x,z:z-6.8,hw:7.7,hd:.2,bottom:.36,top:6.86});
  box(9,4.05,.08,'#28576a',0,3.49,-6.56,{op:.72,emissive:'#124257',ei:.32});
  for(let i=0;i<6;i++){
   const bx=-3.9+i*1.55,bw=1.1+(i%3)*.25,bh=1.3+(i%4)*.52;
   part(i%2?'#253a55':'#304a68',bx,bh/2+1.42,-6.94,bw,bh,.16);
   for(let j=0;j<2+(i%3);j++)part(j%2?'#ffbf68':'#48d7dd',bx-.28+(j%2)*.55,1.7+j*.52,-6.82,.12,.2,.04);
  }
  const rainColors=['#84e5ef','#62cadc','#b2f3ed'];
  for(let i=0;i<14;i++){
   const length=.28+(i%4)*.12,mesh=E.box(.035,length,.025,rainColors[i%3],-4.1+(i%7)*1.32,2.1+(i%5)*.64,-6.48,{op:.78,emissive:'#4db9cf',ei:.65});
   room.add(mesh);dropMeshes.push(mesh);
  }
  for(let i=0;i<9;i++){
   const px=-6.4+i*1.6,pz=-5.6+(i%2)*.18;
   part((i+Math.floor(i/2))%2?'#9a6543':'#b77d51',px,.33,pz,1.52,.06,1.28);
  }
  for(let ix=0;ix<9;ix++)for(let iz=0;iz<9;iz++){
   const color=(ix+iz)%2?'#b48258':'#c49365';
   part(color,-6.4+ix*1.6,.33,-5.7+iz*1.38,1.54,.06,1.32);
  }
  part('#534044',0,.38,1.2,5.1,.08,2.5);
  part('#a84d61',0,.44,1.2,4.65,.06,2.05);
  const machineColors=['#35d9cc','#ff6689','#ffc45c','#8c82ff'];
  for(let i=0;i<4;i++){
   const mx=-5.2+i*3.47,mz=-4.45,color=machineColors[i];
   part('#202a38',mx,1.42,mz,1.45,2.12,.96);
   part(i%2?'#49506a':'#39475b',mx,2.55,mz,.95,.42,.9);
   part('#28d9cd',mx,2.96,mz,.62,.12,.72);
   w.solids.push({x:x+mx,z:z+mz,hw:.76,hd:.52,bottom:.36,top:3.2});
   box(1.02,.92,.09,i%2?'#345e76':'#38695f',mx,2.02,mz+.51,{emissive:color,ei:1.2});
   box(.96,.075,.11,'#172334',mx,1.34,mz+.55);
   box(.12,.25,.12,'#ef5d6e',mx-.25,1.18,mz+.62,{emissive:'#ef5d6e',ei:.75});
   for(let j=0;j<3;j++)box(.12,.1,.1,['#ffe16a','#f16c9a','#5ce1d1'][j],mx+.02+j*.2,1.23,mz+.62,{emissive:['#ffe16a','#f16c9a','#5ce1d1'][j],ei:.7});
   part(color,mx-.71,1.55,mz,.08,1.42,.82);
   part('#f3c877',mx+.71,1.55,mz,.08,1.42,.82);
  }
  part('#412e31',5.9,.98,2.45,2.45,1.25,1.05);
  part('#bc8550',5.9,1.66,2.45,2.7,.16,1.22);
  part('#f4d296',5.15,1.93,2.3,.52,.45,.65);
  part('#ce6849',5.9,1.93,2.35,.52,.45,.65);
  part('#4b986f',6.65,1.93,2.3,.52,.45,.65);
  w.solids.push({x:x+5.9,z:z+2.45,hw:1.23,hd:.53,bottom:.36,top:1.61});
  for(let side of [-1,1]){
   part('#876143',side*6.9,3.6,7.08,.42,6.3,.42);
   part('#634630',side*7.35,5.45,6.28,1.2,.35,2.05);
   part('#f4b65d',side*6.86,4.14,7.34,.3,.58,.12);
   part('#f9c86d',side*6.86,4.14,7.18,.5,.78,.12);
  }
  part('#b56348',0,5.4,6.75,8.2,.38,2.7);
  for(let i=-3;i<=3;i++)part(i%2?'#f0bd73':'#f3d09a',i*1.17,5.62,6.75,1.08,.08,2.62);
  for(let side of [-1,1])part('#b88650',side*7.3,6.95,0,.9,.28,14.6);
  part('#b88650',0,6.95,-6.9,14.8,.28,.8);
  const flowerTree=new THREE.Group();
  flowerTree.position.set(-9.1,0,2.5);
  flowerTree.add(E.box(1.15,2.8,1.15,'#754a32',0,1.4,0));
  for(const [tx,ty,tz,size]of [[0,3.1,0,2.5],[-1.2,3.65,.1,1.8],[1.2,3.55,-.2,1.9],[0,4.15,-.7,1.65]]){
   flowerTree.add(E.box(size,size*.72,size,'#dc83b7',tx,ty,tz));
   flowerTree.add(E.box(size*.34,size*.34,size*.34,'#ffd77c',tx-.18,ty+.1,tz+.55,{emissive:'#ffc65f',ei:.45}));
  }
  flowerTree.add(E.box(2.8,.45,2.8,'#667d55',0,.22,0));
  room.add(flowerTree);
  for(let i=0;i<6;i++)part('#d4ac73',-2+i*.8,.405,4.2,1.12,.09,.8);
  const maker=E.createCharacter('mike');
  maker.position.set(x+5.9,.36,z+.9);w.group.add(maker);
  w.npcs.push({mesh:maker,charId:'mike',name:'The Courier',x:x+5.9,y:.36,z:z+.9,lines:[
   "Welcome to my cozy little arcade! The machines are all handmade - take a look around.",
   'The rainy city outside is just a backdrop. Inside, pick a cabinet and make yourself at home.'
  ]});
  const signCanvas=document.createElement('canvas');signCanvas.width=1024;signCanvas.height=192;
  const ctx=signCanvas.getContext('2d');ctx.fillStyle='#153a3c';ctx.fillRect(0,0,1024,192);
  ctx.strokeStyle='#e7b66d';ctx.lineWidth=12;ctx.strokeRect(8,8,1008,176);
  ctx.textAlign='center';ctx.fillStyle='#ffe0a0';ctx.font='bold 76px Arial';ctx.fillText("COURIER'S ARCADE",512,94);
  ctx.fillStyle='#9ce1d6';ctx.font='bold 30px Arial';ctx.fillText('OPEN TO EXPLORERS',512,146);
  const signTexture=new THREE.CanvasTexture(signCanvas);signTexture.encoding=THREE.sRGBEncoding;
  const sign=new THREE.Sprite(new THREE.SpriteMaterial({map:signTexture,depthWrite:false}));
  sign.scale.set(7.5,1.4,1);sign.position.set(0,6.35,7.06);room.add(sign);
  const light=new THREE.PointLight(0xffbf72,1.35,23);light.position.set(0,4.8,0);room.add(light);
  room.add(sculpt(parts));w.group.add(room);
  w.animated.push((_,dt)=>{for(const drop of dropMeshes){drop.position.y-=dt*1.2;if(drop.position.y<1.7)drop.position.y=5.25;}});
  return {x,z,walkable:true,machines:4};
 }
 E.createToastMount=()=>{const p=[],inside=(x,z)=>Math.abs(x)<=6&&Math.abs(z)<=8&&!(Math.abs(x)>4&&Math.abs(z)>6);for(let x=-6;x<=6;x++)for(let z=-8;z<=8;z++)if(inside(x,z)){const edge=!inside(x+1,z)||!inside(x-1,z)||!inside(x,z+1)||!inside(x,z-1);p.push([edge?'#b77538':(x*7+z*13)%5===0?'#e5bc6c':'#f3d795',x*.19,.47,z*.19,.195,.28,.195]);if(!edge&&(x*11+z*17)%19===0)p.push(['#c89b54',x*.19,.62,z*.19,.065,.015,.07]);}p.push(['#ffdc66',0,.73,.25,.8,.19,.75],['#fff0a2',-.06,.84,.21,.67,.035,.6],['#f7c64a',.5,.64,.35,.45,.05,.3],['#f7c64a',.68,.58,.35,.12,.15,.23]);const g=sculpt(p);g.userData={type:'toast',seatY:.88};return g;};
 E.createStormCloud=()=>{const p=[];for(let x=-4;x<=4;x++)for(let y=-1;y<=2;y++)for(let z=-3;z<=3;z++){const h=Math.sin(x*1.5)*.5+Math.cos(z*1.4)*.5;if(x*x/22+z*z/14+(y-h)*(y-h)/5>1.1)continue;p.push([y>0?'#c1c4d9':y===0?'#979db6':'#707b98',x*.35,1+y*.35,z*.35,.36,.36,.36]);}for(const side of [-1,1]){p.push(['#fff8e8',side*.5,1.22,1.14,.35,.35,.08],['#243b50',side*.5,1.17,1.2,.18,.21,.08],['#34455e',side*.5,1.47,1.17,.4,.12,.08]);for(let i=0;i<4;i++)p.push(['#ffe47d',side*.65+(i%2)*.13,.35-i*.19,.1,.15,.24,.18]);}p.push(['#34455e',0,.88,1.2,.45,.1,.08]);const g=sculpt(p);g.userData={type:'cloud',seatY:1.85};return g;};
 W.buildRealm=()=>{const w=base(),root=w.group,detail=[];
  const solid=(x,z,hw,hd,bottom,top)=>w.solids.push({x,z,hw,hd,bottom,top});
  solid(71,-14,4,3,0,6.6);solid(100,-14,2.7,2.7,0,6.8);solid(-85,-103,8,2,0,14);solid(0,-114,5,4,0,12);solid(-6,-44,5,4,14,24);solid(8,-44,2.75,2.75,14,24);
  // Layered toaster trim, controls and a checkered preserve-jar lid.
  for(const side of [-1,1]){detail.push(['#438d91',71+side*4.03,3,-14,.1,5.5,5.5]);for(let j=0;j<6;j++)detail.push(['#213c48',71+side*4.1,1.1+j*.35,-14,.12,.1,2.8]);}
  detail.push(['#c2d9d0',71,.35,-14,8.4,.35,6.4],['#b8d7ce',71,6.55,-14,8.3,.22,6.3],['#ef7453',75.3,3.7,-14,.6,.3,1.2]);
  for(let x=-2;x<=2;x++)for(let z=-2;z<=2;z++)detail.push([(x+z)%2?'#e46167':'#fff0d3',100+x,7.03,-14+z,1,.25,1]);
  detail.push(['#fff0d3',100,3.2,-11.45,3.4,2.4,.1],['#e77b87',100,3.2,-11.35,1.4,1.4,.1],['#66884b',100,4,-11.3,.7,.2,.12]);
  // Library smile, gilded cornices and individual shelf books.
  for(let x=-7;x<=7;x++)detail.push(['#c7954a',-85+x,14.3,-103,.93,.5,4.4]);
  for(const side of [-1,1])for(let i=0;i<5;i++)detail.push(['#edc37a',-85+side*(3.2+i*.55),4.7+(i*.32),-100.85,.6,.35,.24]);
  detail.push(['#ffcf80',-85,4.55,-100.8,6,.3,.25]);
  // Space ride: real separated wooden jaws and metal spring.
  const pin=w.vehicles.find(v=>v.type==='clothespin'&&!v.sourceId);if(pin){const old=pin.mesh;root.remove(old);const p=[];for(const y of [.48,.95]){p.push(['#dfad62',0,y,0,1.25,.27,3.7],['#f5ce86',0,y+.15,0,1.12,.04,3.55]);for(let i=0;i<4;i++)p.push(['#ba8244',0,y+.17,-1.3+i*.26,1,.02,.06]);}for(let i=0;i<6;i++)p.push(['#8d9aab',0,.75,-.3+i*.12,1.45,.14,.07]);pin.mesh=sculpt(p);pin.mesh.position.set(pin.x,pin.y,pin.z);pin.mesh.userData={type:'clothespin',seatY:1.18};root.add(pin.mesh);}
  // Friendly stepping-stone banks and real depth on the jam river.
  for(let x=61;x<=109;x+=3)for(const z of [-7.5,3.5])detail.push(['#ba685c',x,.16,z,2.6,.32,.65]);
  // A real lagoon: submerged ground, separate dock/island collision, floating boats and swimming.
  const oldGround=w.groundHeight,oldWater=w.waterHeight;
  const lagoon=(x,z)=>Math.abs(x-85)<22&&Math.abs(z-85)<23&&!(Math.abs(x-85)<5.3&&Math.abs(z-99)<5.3)&&!(Math.abs(x-85)<8.3&&Math.abs(z-65)<8.3);
  w.groundHeight=(x,z,y)=>lagoon(x,z)?-3:oldGround(x,z,y);
  w.waterHeight=(x,z)=>lagoon(x,z)?.12:oldWater(x,z);
  // One transparent lagoon surface lives in ride-polish.js.
  // Voxel washing-machine bezel, stars and orchard apples.
  for(let i=0;i<20;i++){const a=i*Math.PI/10;detail.push(['#99b7c9',Math.sin(a)*3.2,6+Math.cos(a)*3.2,-109.8,.8,.8,.3]);}
  for(const x of [-99,-71])for(const z of [75,89])for(let i=0;i<6;i++)detail.push([i%3?'#db6b63':'#edbf5d',x+Math.sin(i*2)*1.3,3.7+Math.cos(i)*.5,z+Math.cos(i*2)*1.3,.38,.38,.38]);
  const arcade=addCozyArcade(w);
  const models=sculpt(detail);models.name='Detailed Weird World landmarks';root.add(models);window.WWLook?.apply(models);
  w.playground={landmarkSolids:6,voxelDetails:detail.length,arcade};return w;
 };
})();
