/* One continuous world: themed districts share terrain, roads, airspace and physics. */
(() => {
  const W=WWWorlds,E=WWEntities,buildDistrict=W.buildRealm;
  const districts=[
    {id:'hub',x:0,z:0,name:'Skyway Village'},
    {id:'town',x:-85,z:0,name:'E2 Main Street'},
    {id:'toast',x:85,z:0,name:'Toast Valley'},
    {id:'library',x:-85,z:-85,name:'Living Library'},
    {id:'sea',x:85,z:85,name:'Umbrella Lake'},
    {id:'gravity',x:0,z:85,name:'Gravity Gardens'},
    {id:'space',x:0,z:-100,name:'Moonstone Observatory'},
    {id:'storm',x:-85,z:85,name:'Storm Orchard'},
    {id:'blocky',x:-145,z:-145,name:'Blocky World',entry:{x:-145,y:0,z:-121},radius:38,sub:'14 original Blocky World areas'}
  ];
  districts.forEach(d=>Object.assign(d,{...W.REALMS.find(r=>r.id===d.id),...d}));
  W.DISTRICTS=districts;
  E.createMotorcycle=(color='#236a73')=>{
    const g=new THREE.Group(),paintPanels=[],buckets=new Map(),dummy=new THREE.Object3D();
    const add=(w,h,d,col,x,y,z,opts={})=>{const mesh=E.box(w,h,d,col,x,y,z,opts);g.add(mesh);return mesh;};
    // The two paintable body panels stay separate from the dark chassis and cyan trim.
    paintPanels.push(add(.57,.34,.64,color,0,1.12,.16));
    paintPanels.push(add(.62,.25,.57,color,0,.91,-.32));
    const block=(w,h,d,col,x,y,z,rx=0,ry=0,rz=0)=>{if(!buckets.has(col))buckets.set(col,[]);buckets.get(col).push({w,h,d,x,y,z,rx,ry,rz});};
    block(.49,.13,.9,'#2b3030',0,1.25,-.35);block(.47,.10,.29,'#3b4140',0,1.32,-.64);
    block(.36,.48,.52,'#48575a',0,.67,-.03);block(.47,.13,.6,'#1c3035',0,.43,-.05);
    for(const side of [-1,1]){
      block(.09,.13,1.25,'#263e44',side*.28,.69,-.05,.18);
      block(.09,.55,.1,'#a9b7b6',side*.24,.92,.49,0,0,side*-.18);
      block(.12,.12,.92,'#263e44',side*.28,.71,-.58,-.22);
      block(.19,.18,.79,'#566465',side*.39,.53,-.51);
      block(.24,.24,.16,'#b2bfba',side*.39,.53,-.94);
      block(.25,.09,.16,'#28373a',side*.45,.55,-.18);
      block(.035,.05,.50,'#59d5d1',side*.32,.94,-.27);
      block(.035,.055,.40,'#59d5d1',side*.297,1.16,.16);
      for(let i=0;i<4;i++)block(.015,.038,.4,'#9faaa5',side*.19,.54+i*.075,-.03);
      block(.10,.46,.11,'#a8b6b4',side*.24,.83,-.64,-.25);
      for(let i=0;i<5;i++)block(.16,.028,.16,'#30464b',side*.24,.65+i*.07,-.63-i*.018);
    }
    block(.58,.11,.57,'#1c3035',0,1.07,-.91);block(.36,.10,.11,'#d86751',0,1.13,-1.15);
    block(.25,.16,.035,'#d5d6bf',0,.94,-1.16);
    block(.17,.09,.17,'#253b40',0,1.35,.38);
    block(.26,.07,.19,'#6ae5e1',0,1.40,.39,-.2);
    for(const [col,parts]of buckets){const mat=E.mat(col,{rough:.68,metal:col==='#a8b6b4'?.5:.12}),mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),mat,parts.length);parts.forEach((p,i)=>{dummy.position.set(p.x,p.y,p.z);dummy.scale.set(p.w,p.h,p.d);dummy.rotation.set(p.rx,p.ry,p.rz);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);});mesh.castShadow=mesh.receiveShadow=true;g.add(mesh);}
    const front=new THREE.Group();front.position.set(0,0,.97);g.add(front);
    const detail=(parent,w,h,d,col,x,y,z,opts={})=>{const mesh=E.box(w,h,d,col,x,y,z,opts);parent.add(mesh);return mesh;};
    for(const side of [-1,1]){const fork=detail(front,.105,.83,.105,'#a6b7b8',side*.235,.92,-.08,{metal:.6,rough:.35});fork.rotation.x=-.18;detail(front,.16,.25,.17,'#30454b',side*.235,.65,-.035);detail(front,.22,.09,.12,'#14272e',side*.48,1.48,-.23);}
    detail(front,.95,.075,.09,'#687d7f',0,1.48,-.23,{metal:.6,rough:.3});detail(front,.14,.32,.14,'#30464b',0,1.30,-.25);
    detail(front,.43,.28,.22,'#243e44',0,1.28,.09);
    detail(front,.32,.14,.025,'#a7f4ee',0,1.28,.216,{emissive:'#67e5e0',ei:.8});
    detail(front,.42,.25,.055,'#355961',0,1.56,-.015,{metal:.25,rough:.25});
    detail(front,.48,.08,.56,'#254650',0,1.16,.04);
    const wheels=[];
    for(const [parent,z]of [[g,-1.0],[front,0]]){
      const wheel=new THREE.Group();wheel.position.set(0,.54,z);parent.add(wheel);wheels.push(wheel);
      const tire=new THREE.Mesh(new THREE.CylinderGeometry(.51,.51,.34,16),E.mat('#17252a',{rough:.97,metal:0}));tire.rotation.z=Math.PI/2;wheel.add(tire);tire.castShadow=true;
      for(const side of [-1,1]){const rim=new THREE.Mesh(new THREE.CylinderGeometry(.32,.32,.028,12),E.mat('#92a7a5',{rough:.4,metal:.65}));rim.rotation.z=Math.PI/2;rim.position.x=side*.184;wheel.add(rim);const hub=new THREE.Mesh(new THREE.CylinderGeometry(.13,.13,.055,10),E.mat('#30484e',{rough:.45,metal:.4}));hub.rotation.z=Math.PI/2;hub.position.x=side*.204;wheel.add(hub);}
      const tread=new THREE.InstancedMesh(new THREE.BoxGeometry(.37,.075,.14),E.mat('#243238',{rough:1,metal:0}),20);
      for(let i=0;i<20;i++){const angle=i*Math.PI/10;dummy.position.set(0,Math.cos(angle)*.51,Math.sin(angle)*.51);dummy.rotation.set(angle,0,0);dummy.scale.set(1,1,1);dummy.updateMatrix();tread.setMatrixAt(i,dummy.matrix);}wheel.add(tread);
    }
    const seatPoint=new THREE.Object3D();seatPoint.position.set(0,1.29,-.32);g.add(seatPoint);
    g.userData={seatY:1.29,seatPoint,wheels,wheelRadius:.54,frontAssembly:front,paintPanels,type:'motorcycle'};return g;
  };
  W.buildRealm=()=>{
    const world={meta:{...W.REALMS[0],name:'Weird World!',sub:'One open world · walk, ride and fly',bg:0x87cfe9,fog:0xb8dfe7,waterY:-9,spawn:[-85,.2,8]},group:new THREE.Group(),colliders:[],ramps:[],vehicles:[],npcs:[],interactables:[],collectibles:[],animated:[],dragons:[],solids:[],chunks:[],districts};
    const root=world.group;
    const inst=(items,size,color)=>{
      if(!items.length)return;
      const m=new THREE.InstancedMesh(new THREE.BoxGeometry(...size),E.mat(color),items.length),dummy=new THREE.Object3D();
      items.forEach((p,i)=>{dummy.position.set(p[0],p[1],p[2]);dummy.scale.set(1,1,p.length>3?p[3]/size[2]:1);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix);});m.castShadow=true;m.receiveShadow=true;root.add(m);return m;
    };
    E.makeReferenceTerrain(world);
    const roads=[],vertical=[],marks=[],verges=[];
    const inLake=(x,z)=>Math.abs(x-85)<18&&Math.abs(z-85)<18;
    for(const z of [-85,0,85])for(let x=-85;x<=85;x+=5)if(world.hasRoadSegment('h',z,x)&&!inLake(x,z)){roads.push([x,.015,z]);if(Math.abs(x)%15===0)marks.push([x,.045,z]);verges.push([x,.025,z-4.6],[x,.025,z+4.6]);}
    for(const x of [-85,0,85])for(let z=-85;z<=85;z+=5)if(world.hasRoadSegment('v',x,z)&&!inLake(x,z)){
      let spans=[[z-2.5,z+2.5]];
      for(const cross of [-85,0,85])if(world.hasRoadSegment('h',cross,x)){const next=[];for(const [a,b]of spans){if(b<=cross-4||a>=cross+4)next.push([a,b]);else{if(a<cross-4)next.push([a,cross-4]);if(b>cross+4)next.push([cross+4,b]);}}spans=next;}
      for(const [a,b]of spans)if(b-a>.001)vertical.push([x,.015,(a+b)/2,b-a]);
    }
    for(const mesh of [inst(roads,[5.0,.1,8],'#b9b99d'),inst(vertical,[8,.1,5.0],'#b9b99d')])if(mesh)mesh.userData.continuousSurface=true;inst(marks,[1.8,.035,.18],'#e7d6a3');
    let seed=193;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
    // Open-field cottages, roadside inns, and a meadow windmill hamlets between districts.
    const meadowBuildings=[
      [-42,-42,'#f4dfac','#c2593f','Meadow Inn'],
      [42,-42,'#e2ece9','#3b82f6','Sky Bakery'],
      [-42,42,'#fef3c7','#16a34a','Greenhouse'],
      [42,42,'#fde68a','#d97706','Honey Mill'],
      [74,-76,'#f5ebe0','#dc2626','Hill Cottage'],
      [96,-92,'#e0f2fe','#0284c7','Lake Lookout'],
      [-106,-24,'#fce7f3','#be185d','Flower Shop'],
      [106,-56,'#dcfce7','#15803d','Forest Lodge'],
      [-106,46,'#fef9c3','#ca8a04','Sun Cafe'],
      [16,-106,'#e2e8f0','#475569','North Gate']
    ];
    for(const [bx,bz,wall,roof,name] of meadowBuildings){
      if(!world.naturalLand(bx,bz))continue;
      E.referenceCottage(root,bx,0,bz,wall,roof,name);
      world.solids.push({x:bx,z:bz,hw:3.3,hd:2.8,bottom:0,top:8});
    }
    // Meadow Windmill at the top-right open field (85, -85)
    if(world.naturalLand(85,-85)){
      const wm=new THREE.Group();wm.position.set(85,0,-85);
      wm.add(E.box(5.6,9,5.6,'#f5ebe0',0,4.5,0));
      wm.add(E.box(6.2,1.6,6.2,'#b45309',0,9.6,0));
      wm.add(E.box(1.5,2.4,.2,'#451a03',0,1.2,2.85));
      const blades=new THREE.Group();blades.position.set(0,8.2,3.1);
      blades.add(E.box(9.5,.9,.25,'#fef3c7',0,0,0));
      blades.add(E.box(.9,9.5,.25,'#fef3c7',0,0,0));
      wm.add(blades);root.add(wm);
      world.solids.push({x:85,z:-85,hw:2.9,hd:2.9,bottom:0,top:10});
      world.animated.push((_,dt)=>{blades.rotation.z+=dt*.9;});
    }
    const trunks=[],leaf1=[],leaf2=[],flowers=[],rocks=[];
    for(let i=0;i<300;i++){
      const x=(rnd()-.5)*290,z=(rnd()-.5)*310;
      if(!world.naturalLand(x,z)||districts.some(d=>Math.abs(x-d.x)<33&&Math.abs(z-d.z)<33)||[-85,0,85].some(a=>Math.abs(x-a)<7||Math.abs(z-a)<7)||meadowBuildings.some(b=>Math.abs(x-b[0])<7&&Math.abs(z-b[1])<7)||(Math.abs(x-85)<8&&Math.abs(z+85)<8))continue;
      const sc=1+(i%3)*.15;
      E.referenceTree(root,x,0,z,sc,i%7===0);
      world.solids.push({x,z,hw:.65*sc,hd:.65*sc,bottom:0,top:5.2*sc});
    }
    // Glowing voxel street lights along the main avenues (cast real warm light in Night Mode).
    world.nightLamps=[];
    const addStreetLamp=(lx,lz,armX=0,armZ=0)=>{
      const lp=new THREE.Group();lp.position.set(lx,0,lz);
      lp.add(E.box(.26,3.8,.26,'#1e293b',0,1.9,0));
      lp.add(E.box(.5,0.22,.5,'#334155',0,.11,0));
      lp.add(E.box(.22+Math.abs(armX),.18,.22+Math.abs(armZ),'#1e293b',armX*.5,3.75,armZ*.5));
      const bulb=E.box(.56,.62,.56,'#fef08a',armX,3.38,armZ,{emissive:'#fbbf24',ei:1.6});
      bulb.userData.nightLamp=true;
      lp.add(bulb);
      lp.add(E.box(.74,.16,.74,'#0f172a',armX,3.72,armZ));
      root.add(lp);
      world.solids.push({x:lx,z:lz,hw:.25,hd:.25,bottom:0,top:4});
      world.nightLamps.push({x:lx+armX,y:3.3,z:lz+armZ,bulb});
    };
    for(const z of [-85,0,85])for(let x=-80;x<=80;x+=26){
      if(Math.abs(x)<10||Math.abs(Math.abs(x)-85)<10||inLake(x,z))continue;
      if(world.hasRoadSegment('h',z,x))addStreetLamp(x,z-4.8,0,.55);
    }
    for(const x of [-85,0,85])for(let z=-80;z<=80;z+=26){
      if(Math.abs(z)<10||Math.abs(Math.abs(z)-85)<10||inLake(x,z))continue;
      if(world.hasRoadSegment('v',x,z))addStreetLamp(x+4.8,z,-.55,0);
    }
    for(let i=0;i<650;i++) {const x=(rnd()-.5)*300,z=(rnd()-.5)*320;if([-85,0,85].some(a=>Math.abs(x-a)<5||Math.abs(z-a)<5))continue;flowers.push([x,.2,z]);}
    for(let i=0;i<100;i++)rocks.push([(rnd()-.5)*300,-5-rnd()*3,(i%2?1:-1)*160]);

    for(const d of districts.filter(d=>d.id!=='blocky')){
      const r=buildDistrict(d.id);r.group.position.set(d.x,0,d.z);root.add(r.group);
      // Portal doors disappear: roads connect all districts directly.
      r.interactables=r.interactables.filter(it=>{if(it.label.startsWith('Enter ')){r.group.remove(it.mesh);return false;}return true;});
      const moving=[];
      for(const key of ['vehicles','npcs','collectibles'])for(const item of r[key]){
        r.group.remove(item.mesh);item.x+=d.x;item.z+=d.z;item.mesh.position.x+=d.x;item.mesh.position.z+=d.z;root.add(item.mesh);moving.push(item.mesh);world[key].push(item);
      }
      for(const dr of r.dragons){r.group.remove(dr.mesh);root.add(dr.mesh);dr.cx=d.x;dr.cz=d.z;world.dragons.push(dr);moving.push(dr.mesh);}
      for(const c of r.colliders)world.colliders.push({...c,x:c.x+d.x,z:c.z+d.z});
      for(const c of r.solids||[])world.solids.push({...c,x:c.x+d.x,z:c.z+d.z});
      for(const ramp of r.ramps)world.ramps.push({...ramp,x:ramp.x+d.x,startZ:ramp.startZ+d.z,endZ:ramp.endZ+d.z});
      for(const it of r.interactables)world.interactables.push({...it,x:it.x+d.x,z:it.z+d.z});
      world.animated.push(...r.animated);world.chunks.push({group:r.group,x:d.x,z:d.z,moving});
      const bike=E.createMotorcycle(d.id==='hub'?'#236a73':'#375b60');bike.position.set(d.x+4,0,d.z+24);root.add(bike);world.vehicles.push({mesh:bike,type:'motorcycle',x:d.x+4,y:0,z:d.z+24,ry:Math.PI,maxSpeed:30,speed:0});
    }
    // A motorcycle and dragon are both easy to reach from the starting path.
    const welcomeBike=E.createMotorcycle('#236a73');welcomeBike.position.set(3,0,19);root.add(welcomeBike);world.vehicles.push({mesh:welcomeBike,type:'motorcycle',x:3,y:0,z:19,ry:Math.PI,maxSpeed:30,speed:0});
    const sam=E.createCharacter('sam');sam.position.set(-4.8,0,24.5);sam.rotation.y=.3;root.add(sam);
    world.npcs.push({mesh:sam,charId:'sam',name:'Sam',x:-4.8,y:0,z:24.5,lines:[
      'Hi! I am Sam. The cyan hoverbike just ahead is yours to try. Walk up and press E to ride.',
      'WASD moves and steers the hoverbike. The teal motorcycle beside it can fly: Space toggles flight, Q climbs and Shift descends.',
      'Our friendly dragon is on the left. Press E beside the dragon to ride, Space to climb and C to descend. Open Adventures for a guided flight!'
    ]});world.animated.push(t=>E.animateCharacter(sam,t,0,false));
    const samCanvas=document.createElement('canvas');samCanvas.width=256;samCanvas.height=64;const sg=samCanvas.getContext('2d');sg.fillStyle='#214c40';sg.fillRect(0,0,256,64);sg.font='bold 25px Arial';sg.textAlign='center';sg.fillStyle='#fff0bd';sg.fillText('Sam | Talk [E]',128,42);const samTag=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(samCanvas),transparent:true,depthTest:true}));samTag.position.set(0,3.25,0);samTag.scale.set(2.8,.7,1);sam.add(samTag);
    E.finishReferenceArt(world);
    return world;
  };
})();
