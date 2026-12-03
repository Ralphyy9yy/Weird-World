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
    {id:'storm',x:-85,z:85,name:'Storm Orchard'}
  ];
  districts.forEach(d=>Object.assign(d,{...W.REALMS.find(r=>r.id===d.id),...d}));
  W.DISTRICTS=districts;
  E.createMotorcycle=(color='#e49d32')=>{
    const g=new THREE.Group(),add=(...a)=>g.add(E.box(...a));
    add(.48,.35,1.55,color,0,.78,0);add(.55,.35,.65,color,0,1,.25);
    add(.43,.16,.85,'#26333c',0,1.07,-.4);add(.13,.8,.13,'#c0c9c9',-.18,.8,.83);add(.13,.8,.13,'#c0c9c9',.18,.8,.83);
    add(.92,.1,.12,'#283b44',0,1.25,.65);add(.32,.24,.2,'#ffe5ad',0,1.04,.95,{emissive:'#ffd782',ei:.7});
    add(.12,.2,.2,'#e4544b',0,.98,-1);add(.17,.16,.85,'#aab8bb',.3,.52,-.5);
    const wheels=[];for(const z of [-.85,.85]){
      const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.43,.43,.25,12),E.mat('#202a31',{rough:.9}));wheel.rotation.z=Math.PI/2;wheel.position.set(0,.43,z);wheel.castShadow=true;
      const hub=new THREE.Mesh(new THREE.CylinderGeometry(.22,.22,.27,8),E.mat('#9eb6ba',{metal:.6}));wheel.add(hub);g.add(wheel);wheels.push(wheel);
    }
    g.userData={seatY:1.16,wheels,type:'motorcycle'};return g;
  };
  W.buildRealm=()=>{
    const world={meta:{...W.REALMS[0],name:'Weird World!',sub:'One open world · walk, ride and fly',bg:0x87cfe9,fog:0xb8dfe7,waterY:-9,spawn:[0,1.5,18]},group:new THREE.Group(),colliders:[],ramps:[],vehicles:[],npcs:[],interactables:[],collectibles:[],animated:[],dragons:[],solids:[],chunks:[],districts};
    const root=world.group;
    const inst=(items,size,color)=>{
      if(!items.length)return;
      const m=new THREE.InstancedMesh(new THREE.BoxGeometry(...size),E.mat(color),items.length),dummy=new THREE.Object3D();
      items.forEach((p,i)=>{dummy.position.set(...p);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix);});m.castShadow=true;m.receiveShadow=true;root.add(m);return m;
    };
    E.makeReferenceTerrain(world);
    const roads=[],vertical=[],marks=[],verges=[];
    for(const z of [-85,0,85])for(let x=-130;x<=130;x+=5){roads.push([x,.015,z]);if(Math.abs(x)%15===0)marks.push([x,.045,z]);verges.push([x,.025,z-4.6],[x,.025,z+4.6]);}
    for(const x of [-85,0,85])for(let z=-125;z<=125;z+=5){vertical.push([x,.02,z]);if(Math.abs(z)%15===0)marks.push([x,.05,z]);}
    inst(roads,[5.05,.1,8],'#b9b99d');inst(vertical,[8,.1,5.05],'#b9b99d');inst(marks,[1.8,.035,.18],'#e7d6a3');
    let seed=193;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
    const trunks=[],leaf1=[],leaf2=[],flowers=[],rocks=[];
    for(let i=0;i<300;i++){
      const x=(rnd()-.5)*290,z=(rnd()-.5)*310;
      if(!world.naturalLand(x,z)||districts.some(d=>Math.abs(x-d.x)<33&&Math.abs(z-d.z)<33)||[-85,0,85].some(a=>Math.abs(x-a)<7||Math.abs(z-a)<7))continue;
      E.referenceTree(root,x,0,z,1+(i%3)*.15,i%7===0);
      if(i%3===0)world.solids.push({x,z,hw:.3,hd:.3,bottom:0,top:4});
    }
    for(let i=0;i<650;i++) {const x=(rnd()-.5)*300,z=(rnd()-.5)*320;if([-85,0,85].some(a=>Math.abs(x-a)<5||Math.abs(z-a)<5))continue;flowers.push([x,.2,z]);}
    for(let i=0;i<100;i++)rocks.push([(rnd()-.5)*300,-5-rnd()*3,(i%2?1:-1)*160]);

    for(const d of districts){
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
      // Direction sign above the district; map and travel share these coordinates.
      const cv=document.createElement('canvas');cv.width=512;cv.height=80;const ctx=cv.getContext('2d');ctx.fillStyle='#234b39';ctx.fillRect(0,0,512,80);ctx.fillStyle='#ffe5a4';ctx.font='bold 32px sans-serif';ctx.textAlign='center';ctx.fillText(d.name,256,53);
      const sign=new THREE.Mesh(new THREE.PlaneGeometry(7,1.09),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(cv),side:THREE.DoubleSide}));sign.position.set(d.x+14,3.2,d.z+28);root.add(sign);
      const bike=E.createMotorcycle(d.id==='hub'?'#e8a641':'#ce6351');bike.position.set(d.x+4,0,d.z+24);root.add(bike);world.vehicles.push({mesh:bike,type:'motorcycle',x:d.x+4,y:0,z:d.z+24,ry:Math.PI,maxSpeed:30,speed:0});
    }
    // A motorcycle and dragon are both easy to reach from the starting path.
    const welcomeBike=E.createMotorcycle('#eaad45');welcomeBike.position.set(2,0,18);root.add(welcomeBike);world.vehicles.push({mesh:welcomeBike,type:'motorcycle',x:2,y:0,z:18,ry:Math.PI,maxSpeed:30,speed:0});
    // Elevated scenic loop: accessible by road ramps and by flight.
    for(const x of [-130,130]){
      const ridge=E.box(15,7,220,'#8a987b',x,1.5,-5);root.add(ridge);root.add(E.box(15,.3,220,'#84b35c',x,5.15,-5));world.colliders.push({x,z:-5,hw:7.5,hd:110,topY:5.3});
      const length=Math.hypot(30,5.36),ramp=E.box(8,.25,length,'#9d9984',x,2.62,120);ramp.rotation.x=Math.atan2(5.36,30);root.add(ramp);world.ramps.push({x,hw:4,startZ:135,endZ:105,startY:-.06,endY:5.3});
    }
    E.finishReferenceArt(world);
    return world;
  };
})();
