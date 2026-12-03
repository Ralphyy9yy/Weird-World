/* Detailed voxel props and landmark collision for Weird World only. */
(()=>{
 const E=WWEntities,W=WWWorlds,base=W.buildRealm;
 const names={hub:'Dragon Skylands',town:'Village Plaza',toast:'Toast Valley',library:'Living Library',sea:'Umbrella Sea',gravity:'Gravity Flip Town',space:'Space Laundromat',storm:'Storm Orchard'};for(const d of W.DISTRICTS.filter(d=>!d.imported))d.name=names[d.id]||d.name;
 function sculpt(parts){const group=new THREE.Group(),batches=new Map(),dummy=new THREE.Object3D();for(const p of parts){if(!batches.has(p[0]))batches.set(p[0],[]);batches.get(p[0]).push(p);}for(const [color,items]of batches){const mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),E.mat(color,{rough:.85,metal:0}),items.length);items.forEach(([c,x,y,z,w,h,d],i)=>{dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);});mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);}return group;}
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
  w.groundHeight=(x,z,y)=>lagoon(x,z)?Math.min(-3,oldGround(x,z,y)):oldGround(x,z,y);
  w.waterHeight=(x,z)=>lagoon(x,z)?.12:oldWater(x,z);
  for(let x=64;x<107;x+=2)for(let z=63;z<108;z+=2)if(lagoon(x,z))detail.push([((x+z)%6)?'#398da8':'#4b9db3',x,.08,z,2,.12,2]);
  // Voxel washing-machine bezel, stars and orchard apples.
  for(let i=0;i<20;i++){const a=i*Math.PI/10;detail.push(['#99b7c9',Math.sin(a)*3.2,6+Math.cos(a)*3.2,-109.8,.8,.8,.3]);}
  for(const x of [-99,-71])for(const z of [75,89])for(let i=0;i<6;i++)detail.push([i%3?'#db6b63':'#edbf5d',x+Math.sin(i*2)*1.3,3.7+Math.cos(i)*.5,z+Math.cos(i*2)*1.3,.38,.38,.38]);
  const models=sculpt(detail);models.name='Detailed Weird World landmarks';root.add(models);window.WWLook?.apply(models);
  w.playground={landmarkSolids:6,voxelDetails:detail.length};return w;
 };
})();
