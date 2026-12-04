/* Material and foliage treatment based on the supplied warm cinematic introduction. */
window.WWLook=(()=>{
 const E=WWEntities;
 function texture(kind){const c=document.createElement('canvas');c.width=c.height=128;const p=c.getContext('2d');p.fillStyle='#f3f0e8';p.fillRect(0,0,128,128);let seed=731;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};for(let i=0;i<1400;i++){const v=210+Math.floor(rnd()*45);p.fillStyle='rgba('+v+','+v+','+v+',.20)';p.fillRect(rnd()*128,rnd()*128,1+rnd()*3,1+rnd()*3);}if(kind==='stone'){p.strokeStyle='#bfc1b5';p.lineWidth=1.4;for(let y=0;y<128;y+=16){p.beginPath();p.moveTo(0,y);p.lineTo(128,y);p.stroke();for(let x=(y%32?16:0);x<128;x+=32){p.beginPath();p.moveTo(x,y);p.lineTo(x,y+16);p.stroke();}}}if(kind==='wood'){for(let i=0;i<70;i++){p.strokeStyle=i%3?'#dbd6c8':'#c3bdac';p.lineWidth=.6;p.beginPath();p.moveTo(i*1.9,0);p.bezierCurveTo(i*1.9-4,40,i*1.9+4,80,i*1.9,128);p.stroke();}}const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;return t;}
 const grain=texture('grain'),stone=texture('stone'),wood=texture('wood');
 function apply(root){root.traverse(o=>{if(!o.isMesh)return;for(const m of(Array.isArray(o.material)?o.material:[o.material])){
  if(!m||m.userData.cinematic||m.userData.sharedCharacter||m.transparent||m.isMeshBasicMaterial||m.isShaderMaterial)continue;
  m.userData.cinematic=true;const rgb=m.color?.clone().convertLinearToSRGB(),hsl={};rgb?.getHSL(hsl);
  if(rgb&&hsl.s>.35&&hsl.h>.18&&hsl.h<.47){rgb.setHSL(.24+(hsl.h-.18)*.25,hsl.s*.88,hsl.l*.96);m.color.copy(rgb.convertSRGBToLinear());}
  if(!m.map){const isWood=rgb&&rgb.r>rgb.g*1.15&&rgb.g>rgb.b*1.12,isStone=rgb&&hsl.s<.22&&hsl.l>.38;m.map=isWood?wood:isStone?stone:grain;}
  if('roughness'in m){m.roughness=Math.max(.78,m.roughness);if((m.metalness||0)<.3)m.metalness=Math.min(m.metalness||0,.04);m.bumpMap=m.map;m.bumpScale=.045;}
  if('shininess'in m)m.shininess=Math.min(m.shininess,12);
  m.needsUpdate=true;
 }});}
 function greenery(world){
  const batches=new Map(),dummy=new THREE.Object3D();let seed=1947;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
  const block=(x,y,z,w,h,d,col,ry=0)=>{if(!batches.has(col))batches.set(col,[]);batches.get(col).push({x,y,z,w,h,d,ry});};
  for(let i=0;i<900;i++){const x=(rnd()-.5)*290,z=(rnd()-.5)*300;if(!world.naturalLand(x,z)||[-85,0,85].some(v=>Math.abs(x-v)<6||Math.abs(z-v)<6)||world.solids.some(s=>Math.abs(x-s.x)<s.hw+1&&Math.abs(z-s.z)<s.hd+1))continue;const h=.18+rnd()*.34,color=['#596f35','#738c42','#8c9c4c','#476b3b'][i%4];for(let j=0;j<3;j++)block(x+(j-1)*.14,h*.5,z,.07,h*(.7+j*.12),.13,color,rnd()*2);if(i%5===0)block(x,.12,z,.5,.2,.35,'#7b8e43');}
  for(let x=-16;x<=16;x+=1.3){if(Math.abs(x+11)<2||Math.abs(x-12)<2)continue;const length=2+Math.floor(rnd()*7);for(let j=0;j<length;j++){const y=13.4-j*.75,xx=x+Math.sin(j*1.7)*.35;block(xx,y,-23.1,.14,.85,.12,'#4b653b');if(j%2===0)for(const side of[-1,1])block(xx+side*.22,y-.1,-22.95,.42,.24,.28,j%3?'#658048':'#84944e');}}
  for(const [color,items]of batches){const m=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),E.mat(color,{rough:.95,metal:0}),items.length);items.forEach((p,i)=>{dummy.position.set(p.x,p.y,p.z);dummy.rotation.set(0,p.ry,0);dummy.scale.set(p.w,p.h,p.d);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix);});m.castShadow=false;m.receiveShadow=true;world.group.add(m);}
 }
 const build=WWWorlds.buildRealm;WWWorlds.buildRealm=()=>{const world=build();greenery(world);apply(world.group);world.meta.bg=0xd9c7a8;world.meta.fog=0xe8d4b2;return world;};
 return {apply};
})();
