/* Blocky World is an island destination with its original 14-area collection. */
(()=>{
 const W=WWWorlds,E=WWEntities,base=W.buildRealm;
 const catalog=typeof BlockyWorldSource==='function'?BlockyWorldSource(null,{integrated:true}):[];
 W.buildRealm=(...args)=>{
  const world=base(...args);
  const x=-145,z=-145;

  const island=new THREE.Group();
  island.name='Blocky World Island';
  island.position.set(x,0,z);
  island.add(E.box(78,4,78,'#4a5568',0,-2,0));
  island.add(E.box(74,.35,74,'#d8c37a',0,.18,0));
  island.add(E.box(68,.55,68,'#596b52',0,.45,0));

  const ring=['#ffd34d','#8fd8ff','#ffb36b','#8be06a','#ff7a4a','#b89ae8','#3fd0e8','#ffb75a','#ffcf3a','#ffa53d','#ffcf6a','#5fd4ff','#ffd34d','#a3be68'];
  catalog.forEach((level,i)=>{
   const angle=i/catalog.length*Math.PI*2,r=25;
   const px=Math.cos(angle)*r,pz=Math.sin(angle)*r;
   const pad=new THREE.Group();pad.position.set(px,0,pz);pad.rotation.y=-angle+Math.PI/2;
   pad.add(E.box(5.2,.18,3.6,ring[i%ring.length],0,.85,0));
   for(const side of [-1,1]){pad.add(E.box(.2,3,.2,'#4b3e2a',side*1.9,2.2,-.7));pad.add(E.box(.22,2.7,.22,ring[i%ring.length],side*1.65,2.2,-.7,{emissive:ring[i%ring.length],ei:.3}));}
   pad.add(E.box(4,.24,.3,'#d6ba77',0,3.7,-.7));
   const cv=document.createElement('canvas');cv.width=512;cv.height=96;const c=cv.getContext('2d');c.fillStyle='#214e49';c.fillRect(0,0,512,96);c.fillStyle='#fff0c3';c.textAlign='center';c.font='bold 29px Arial';c.fillText((i+1)+'. '+level.name,256,57);const tag=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(cv)}));tag.position.set(0,4.25,-.7);tag.scale.set(5.5,1.03,1);pad.add(tag);island.add(pad);
   world.colliders.push({x:x+px,z:z+pz,hw:2.5,hd:1.8,topY:.94});
   world.interactables.push({x:x+px,y:.94,z:z+pz,r:3.2,service:true,blockyGame:level.id,label:'Play '+level.name,onUse:()=>window.WWCollection?.openOriginal(level.id)});

  });

  island.add(E.box(16,.18,8,'#b9b99d',0,.75,-8));
  island.add(E.box(4,.8,4,'#775638',0,1.2,-8));
  island.add(E.box(4.4,.16,4.4,'#c4a366',0,1.68,-8));

  for(const px of [-1.8,1.8])island.add(E.box(.14,3.4,.14,'#775638',px,1.7,-9.7));
  const canvas=document.createElement('canvas');canvas.width=768;canvas.height=176;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#214e49';ctx.fillRect(0,0,768,176);
  ctx.strokeStyle='#d6bd78';ctx.lineWidth=12;ctx.strokeRect(6,6,756,164);
  ctx.fillStyle='#ffdf8c';ctx.textAlign='center';ctx.font='bold 44px Arial';ctx.fillText('BLOCKY WORLD',384,77);
  ctx.font='28px Arial';ctx.fillStyle='#e8ead6';ctx.fillText('COLLECTION / 14 ORIGINAL AREAS',384,127);
  const texture=new THREE.CanvasTexture(canvas);texture.encoding=THREE.sRGBEncoding;
  const sign=new THREE.Sprite(new THREE.SpriteMaterial({map:texture}));
  sign.position.set(0,4.2,-9.7);sign.scale.set(8,1.84,1);
  island.add(sign);
  world.group.add(island);
  world.chunks.push({group:island,x,z,moving:[]});
  world.colliders.push({x,z,hw:34,hd:34,topY:.75});
  world.interactables.push({
   x:x,y:.75,z:z,r:6,service:true,
   label:'Open Blocky World - 14 areas',
   onUse:()=>window.WWCollection?.show()
  });

  world.imported={
   catalog,
   zones:new Map(),
   status:{loads:0,unloads:0,pending:false,error:null},
   bridges:[],gates:[],
   ground:(gx,gz)=>Math.abs(gx-x)<34&&Math.abs(gz-z)<34?0.75:-999,
   load:()=>catalog.length?catalog[0]:null
  };
  world.waterHeight=(gx,gz)=>Math.abs(gx-x)>34||Math.abs(gz-z)>34?world.meta.waterY:null;
  world.nativeBlocked=()=>false;
  world.updateImported=()=>{};
  return world;
 };
})();
