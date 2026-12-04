/* Reference-led voxel art: layered cliffs, hand-built villages and storybook creatures. */
(() => {
 const E=WWEntities, buckets=new WeakMap();
 const grainCanvas=document.createElement('canvas');grainCanvas.width=grainCanvas.height=32;const grain=grainCanvas.getContext('2d');grain.fillStyle='#ffffff';grain.fillRect(0,0,32,32);for(let i=0;i<80;i++){const tone=233+(i%5)*4;grain.fillStyle='rgb('+tone+','+tone+','+tone+')';grain.fillRect((i*13)%32,(i*19)%32,2+(i%4),2+(i%3));}const grainTexture=new THREE.CanvasTexture(grainCanvas);grainTexture.magFilter=THREE.NearestFilter;grainTexture.wrapS=grainTexture.wrapT=THREE.RepeatWrapping;
 const palette={grass:'#69b83e',lime:'#98d754',earth:'#79543f',stone:'#879393',dark:'#576e79',cream:'#f8e5bd',wood:'#6c4128',gold:'#ffcb57',teal:'#47b6b1'};
 class Voxels {
  constructor(group){this.group=group;this.colors=new Map();}
  box(x,y,z,w,h,d,color,ry=0){if(!this.colors.has(color))this.colors.set(color,[]);this.colors.get(color).push([x,y,z,w,h,d,ry]);}
  flush(){const dummy=new THREE.Object3D();for(const [color,items] of this.colors){const geo=new THREE.BoxGeometry(1,1,1),mat=E.mat(color,{rough:.84,metal:0}).clone();mat.map=grainTexture;mat.bumpMap=grainTexture;mat.bumpScale=.035;mat.polygonOffset=true;mat.polygonOffsetFactor=1;mat.polygonOffsetUnits=1;const mesh=new THREE.InstancedMesh(geo,mat,items.length);items.forEach((p,i)=>{dummy.position.set(p[0],p[1],p[2]);dummy.scale.set(p[3],p[4],p[5]);dummy.rotation.set(0,p[6],0);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);});mesh.castShadow=true;mesh.receiveShadow=true;mesh.userData.referenceArt=true;this.group.add(mesh);}this.colors.clear();}
 }
 const art=g=>{if(!buckets.has(g))buckets.set(g,new Voxels(g));return buckets.get(g);};
 function tree(g,x,y,z,s=1,pink=false){
  const a=art(g),b=(dx,dy,dz,w,h,d,c)=>a.box(x+dx*s,y+dy*s,z+dz*s,w*s,h*s,d*s,c);
  b(0,2.4,0,.75,4.8,.75,'#795135');b(.7,3.2,0,1.6,.55,.55,'#795135');b(-.7,3.7,.2,1.5,.55,.5,'#91603d');
  const colors=pink?['#cc58a1','#e780b9','#f7a3d4','#ffc2e0']:['#35783b','#4b983d','#73b944','#9cd754'];
  for(let j=0;j<4;j++)for(let k=0;k<7;k++){
   const angle=k*2.4+j*.9,r=(j===3?.6:1.35)+(k%2)*.32;
   b(Math.cos(angle)*r,4+j*.58+(k%3)*.19,Math.sin(angle)*r,1.5+(k%2)*.3,1.1,1.5,colors[j]);
  }
  b(-.12,.4,.1,1.2,.8,.95,'#87603c');
 }
 function mushroom(g,x,y,z,color='#bf3268',s=1){
  const a=art(g),b=(dx,dy,dz,w,h,d,c)=>a.box(x+dx*s,y+dy*s,z+dz*s,w*s,h*s,d*s,c);
  b(0,2.5,0,1.3,5,1.3,'#f5d9b9');b(.1,2.5,.7,.25,4,.12,'#d6ae8b');
  for(let row=0;row<3;row++){
   const radius=[3.4,2.8,1.9][row];
   for(let xx=-radius;xx<=radius;xx+=.65)for(let zz=-radius;zz<=radius;zz+=.65){
    if(xx*xx+zz*zz>radius*radius)continue;
    b(xx,5+row*.6,zz,.68,.65,.68,row===0?'#f5b54e':color);
    if(row>0&&Math.abs(Math.sin(xx*14+zz*9))>.94)b(xx,5.4+row*.6,zz,.4,.16,.4,'#ffe0c5');
   }
  }
  for(let i=-2;i<=2;i++)b(i*.8,4.58,0,.13,.15,4,'#fff0a7');
 }
 function cottage(g,x,y,z,wall,roof,name){
  const a=art(g),b=(dx,dy,dz,w,h,d,c)=>a.box(x+dx,y+dy,z+dz,w,h,d,c);
  b(0,.28,0,6.5,.55,5.5,'#a3a69a');b(0,2.45,0,6,4.4,5,wall);
  for(let j=0;j<4;j++)for(let k=0;k<7;k++)if((j+k)%3===0)b(-2.6+k*.82,.65+j*.9,2.53,.65,.23,.1,'#d5c5a4');
  for(const dx of [-2.85,2.85]){b(dx,2.5,2.57,.22,4.5,.22,'#76543a');b(dx,2.5,-2.5,.22,4.5,.22,'#76543a');}
  b(0,4.45,2.6,6.3,.22,.25,'#76543a');
  for(let row=0;row<6;row++)for(const side of [-1,1])for(let zz=-3;zz<=3;zz+=.75){
   b(side*(3.35-row*.55),4.65+row*.48,zz,.8,.26,.82,(row+Math.round(zz*4))%3===0?'#ffb66d':roof);
  }
  b(0,7.35,0,.48,.3,6.7,roof);b(1.9,6.7,-1.5,.85,2.5,.85,'#c0b59c');b(1.9,8,-1.5,1.05,.25,1.05,'#7e8179');
  b(0,1.65,2.6,1.45,2.8,.25,'#38768a');b(0,1.7,2.78,.12,2.6,.12,'#245367');b(.47,1.55,2.82,.12,.12,.12,'#efc15b');b(0,.15,3.1,2,.3,1,'#c8c6ad');
  for(const dx of [-1.95,1.95]){
   b(dx,2.75,2.62,1.4,1.7,.22,'#684b37');b(dx,2.75,2.76,1.13,1.45,.18,'#ffd981');b(dx,2.75,2.9,.11,1.48,.15,'#fff0c6');b(dx,2.75,2.9,1.15,.11,.15,'#fff0c6');
   for(const side of [-1,1])b(dx+side*.84,2.75,2.65,.32,1.7,.18,'#4d8a86');
   b(dx,1.7,2.9,1.65,.36,.65,'#79563b');
   for(let k=0;k<5;k++){b(dx-.6+k*.3,2,2.95,.25,.25,.3,k%2?'#f6afcf':'#e65197');b(dx-.6+k*.3,1.87,3.2,.13,.36,.13,'#5c9a42');}
  }
  b(0,4,2.8,2.5,.55,.22,'#785037');
  b(-2.75,3.9,2.85,.35,.6,.35,'#ffce73');b(-2.75,4.27,2.85,.55,.15,.55,'#63513d');
 }
 E.referenceTree=tree;E.referenceMushroom=mushroom;E.referenceCottage=cottage;
 E.makeReferenceTerrain=world=>{
  const g=new THREE.Group();g.name="Continuous terrain";g.userData.terrainSurface=true;world.group.add(g);const a=art(g),districts=world.districts,cell=5;
  const natural=(x,z)=>{
    const wave=Math.sin(x*.075+z*.06)*5+Math.cos(z*.11-x*.04)*4;
    const rx=Math.max(0,Math.abs(x)-95),rz=Math.max(0,Math.abs(z)-95);
    const inMain=Math.hypot(rx,rz)<26+wave;
    const inLagoon=Math.abs(x-85)<20&&Math.abs(z-85)<20;
    return inMain&&!inLagoon;
  };
  const onH=(x,z)=>(Math.abs(z+85)<=4&&x>=-87.5&&x<=2.5)||(Math.abs(z)<=4&&Math.abs(x)<=87.5)||(Math.abs(z-85)<=4&&Math.abs(x)<=87.5);
  const onV=(x,z)=>(Math.abs(x+85)<=4&&Math.abs(z)<=87.5)||(Math.abs(x)<=4&&Math.abs(z)<=87.5)||(Math.abs(x-85)<=4&&z>=-2.5&&z<=87.5);
  const road=(x,z)=>onH(x,z)||onV(x,z);
  world.hasRoadSegment=(axis,fixed,pos)=>axis==='h'?(fixed===-85?pos>=-85&&pos<=0:Math.abs(pos)<=85):(fixed===85?pos>=0&&pos<=85:Math.abs(pos)<=85);
  const cells=new Set();
  for(let x=-150;x<=150;x+=cell)for(let z=-160;z<=150;z+=cell){
   if(!natural(x,z))continue;cells.add(x+','+z);
   const depth=12+Math.floor((Math.sin(x*.16)+Math.cos(z*.11)+2)*3);
   a.box(x,-.32,z,5.0,.4,5.0,['#63ac3f','#75bd48','#83c650'][Math.abs(Math.round(x+z))%3]);
   a.box(x,-1.12,z,5.0,1.25,5.0,'#8a6144');
   for(let level=0;level<depth;level+=3){const shrink=level/depth*.42;const size=5-shrink*3;a.box(x+(Math.sin(z+level)*.35),-3-level,z,size,3.1,size,['#7b8d90','#9ca99f','#627b86','#8e9997'][Math.abs(Math.round(x+z+level))%4]);}
   if(!natural(x+5,z)||!natural(x-5,z)||!natural(x,z+5)||!natural(x,z-5)){
    for(let j=0;j<3;j++)a.box(x+Math.sin(j*3+x)*2,-1-j*2,z+Math.cos(j+z)*2,1.7,2.3,1.7,'#a7b3a4');
    if(Math.abs(Math.sin(x*9+z*4))>.985){for(let k=0;k<6;k++)a.box(x+1.5,-2.5-k*3,z+2.4,1.1,3.2,.5,k%2?'#82e0ef':'#bbf3f4');}
   }
  }
  world.groundHeight=(x,z)=>{if(road(x,z))return -.02;return cells.has(Math.round(x/cell)*cell+','+Math.round(z/cell)*cell)?-.05:-999;};
  world.naturalLand=(x,z)=>cells.has(Math.round(x/cell)*cell+','+Math.round(z/cell)*cell);
  // Wooden suspension railings over the ravines; only between connected districts.
  for(const z of [-85,0,85])for(let x=-85;x<=85;x+=2.5)if(world.hasRoadSegment('h',z,x)&&!natural(x,z)){
   a.box(x,.09,z,2.48,.2,7.8,'#b18b54');for(const side of [-1,1]){a.box(x,1,z+side*3.8,.16,1.9,.16,'#805638');a.box(x,1.45,z+side*3.8,2.6,.13,.13,'#e0bd7e');world.solids.push({x,z:z+side*3.8,hw:1.35,hd:.18,bottom:-.5,top:2.2,fence:true});}
  }
  for(const x of [-85,0,85])for(let z=-85;z<=85;z+=2.5)if(world.hasRoadSegment('v',x,z)&&!natural(x,z)){
   a.box(x,.1,z,7.8,.2,2.48,'#b18b54');for(const side of [-1,1]){a.box(x+side*3.8,1,z,.16,1.9,.16,'#805638');a.box(x+side*3.8,1.45,z,.13,.13,2.6,'#e0bd7e');world.solids.push({x:x+side*3.8,z,hw:.18,hd:1.35,bottom:-.5,top:2.2,fence:true});}
  }
 };
 E.finishReferenceArt=world=>{
  const g=world.group,a=art(g);
  // A complete castle silhouette above the cyan skyway.
  const castle=new THREE.Group();castle.position.set(0,14,-44);g.add(castle);const c=art(castle),b=(x,y,z,w,h,d,col)=>c.box(x,y,z,w,h,d,col);
  for(const x of [-11,11]){
   b(x,7,0,5.5,14,5.5,'#d9d9bf');b(x,1,0,6.1,2,6.1,'#8b9999');
   for(let j=0;j<8;j++){const width=6.5-j*.67;b(x,14.2+j*.6,0,width,.6,width,j%2?'#397daf':'#468fb5');}
   for(let j=0;j<6;j++)for(const side of [-1,1]){b(x+side*2.8,2+j*1.9,.5,.25,.3,1,'#b5bba9');}
   for(const y of [4.5,9,12]){b(x,y,2.81,1.1,1.6,.15,'#5c7f83');b(x,y,2.92,.7,1.25,.12,'#ffda85');}
   b(x,20,0,.16,3.2,.16,'#6d5839');b(x+1.1,21,0,2.1,.85,.12,'#f7c950');
   world.solids.push({x,z:-44,hw:2.75,hd:2.75,bottom:14,top:33});
  }
  b(0,4,-5,21,8,3,'#d7d8c1');b(0,8.3,-5,22,.55,3.8,'#969f96');
  for(let x=-9;x<=9;x+=2.1)b(x,9,-5,1.15,1.3,3.8,'#e2dfc9');
  for(let x=-7;x<=7;x+=3.5){b(x,4.7,-3.4,1.4,2,.2,'#7d9ba0');b(x,4.7,-3.2,.85,1.55,.1,'#ffd67c');}
  world.solids.push({x:0,z:-49,hw:10.5,hd:1.5,bottom:14,top:23});
  // Broken stone strata hide the flat face of the original castle island.
  for(let x=-16;x<=16;x+=2.2){const height=10+(Math.round(x*3)%4);a.box(x,12-height/2,-24.7+Math.sin(x)*.5,2.3,height,2.3,['#91a6a8','#bcc5b3','#718a96'][Math.abs(Math.round(x))%3]);a.box(x,13.8,-24.5,2.3,.6,2.6,'#80bd4f');a.box(x*.7,-1+Math.sin(x)*2,-29,2.6,5,3,'#718792');}
  for(const x of [-11,12])for(let j=0;j<10;j++){a.box(x,12-j*2.2,-23.15,1.3,2.3,.45,j%2?'#78deec':'#c2f7f1');if(j%2===0)a.box(x+.4,11.5-j*2.2,-22.9,.25,1.4,.2,'#f2ffff');}
  // Surreal landmarks from the other reference panels remain part of this same world.
  // Toast Valley: grill ribs, golden toast, a butter trail and jam jar gingham lid.
  for(let j=0;j<9;j++)a.box(68+j*.75,6.6,-14,.3,.22,4.8,'#3c6768');
  for(let i=0;i<7;i++)a.box(71-2+i*.65,8.8+(i>0&&i<6?.35:0),-14,.66,.55,.85,'#f6d38c');
  for(let i=0;i<7;i++){a.box(96+i*.65,.55+Math.sin(i)*.12,-3,.5,.3,.5,'#f4b64d');}
  for(let xx=-2;xx<=2;xx++)for(let zz=-2;zz<=2;zz++)a.box(100+xx,7.02,-14+zz,.99,.2,.99,(xx+zz)%2?'#f8eee0':'#d85766');
  // The Living Library's expressive arched brows and bright, book-filled shelves.
  for(const dx of [-3.5,3.5]){a.box(-85+dx,11.8,-100.8,2.7,.5,.4,'#bd8c4a');a.box(-85+dx-1.1,11.3,-100.7,.5,.8,.4,'#bd8c4a');a.box(-85+dx+1.1,11.3,-100.7,.5,.8,.4,'#bd8c4a');}
  for(let i=0;i<9;i++){const dx=-3.2+i*.8,y=4.4+Math.pow(Math.abs(dx)/3.2,1.5)*1.6;a.box(-85+dx,y,-100.5,.83,.45,.5,'#ffcf69');}
  for(let j=0;j<2;j++)for(let i=0;i<16;i++)a.box(-92+i*.9,1.5+j*1.9,-100.8,.65,1.2+(i%3)*.2,.4,['#b93a66','#588ea7','#d3a248','#6a9c5c'][i%4]);
  // Turquoise water and raised planks preserve the umbrella-lake silhouette.
  a.box(85,.005,85,50,.12,50,'#309ec5');
  for(let j=0;j<20;j++){a.box(62+j*2.4,.14,85,2.3,.17,7.7,'#c0a574');a.box(85,.15,62+j*2.4,7.7,.17,2.3,'#c0a574');}
  for(let j=0;j<45;j++){const x=63+(j*17%45),z=63+(j*23%44);if(Math.abs(x-85)<5||Math.abs(z-85)<5)continue;a.box(x,.08,z,1.5,.06,.16,j%2?'#8ae0e5':'#5ec8d9');}
  // A cheerful crab crowns the lighthouse at Umbrella Lake.
  for(const side of [-1,1]){
   a.box(85+side*.7,15.1,63,.24,1.2,.24,'#f5aa48');a.box(85+side*.7,15.8,63,.6,.65,.6,'#fff1cb');a.box(85+side*.7,15.8,63.33,.25,.32,.1,'#2c3b3b');
   a.box(85+side*2.2,14.1,63,.35,.3,2,'#e8963d');a.box(85+side*2.5,14.8,63.7,.8,1,.8,'#f5ab46');
   for(let j=0;j<3;j++)a.box(85+side*1.9,13.2,62+j*.7,1.6,.25,.25,'#ea9840');
  }
  a.box(85,13.3,64.4,1,.2,.1,'#653d32');
  // Moonstone washing machine: stepped circular door and floating laundry bubbles.
  for(let i=0;i<24;i++){const angle=i*Math.PI/12;a.box(Math.cos(angle)*3.5,6+Math.sin(angle)*3.5,-109.4,.85,.85,.5,i%2?'#abcbd2':'#f2f0de');}
  for(let i=0;i<24;i++){const angle=i*2.39,r=2+i%5;a.box(Math.cos(angle)*r,4+(i%6)*1.25,-102+Math.sin(angle)*5,.3+(i%3)*.15,.3+(i%3)*.15,.3+(i%3)*.15,['#a5e9ef','#dbc4f3','#f5f3dd'][i%3]);}
  // Oversized bird feet make the walking cottages read like the reference.
  for(const [hx,hz] of [[-13,75],[13,93]])for(const side of [-1,1]){a.box(hx+side*1.2,.4,hz+.3,1.2,.7,2,'#edb443');for(let j=0;j<3;j++)a.box(hx+side*1.2-.45+j*.45,.18,hz+1.4,.32,.3,1.1,'#f5c356');}
  // Giant mushrooms, lush flowers and glowing crystals from the reference islands.
  for(const [x,z,s,col] of [[-19,4,1.3,'#d33e75'],[21,-3,1.6,'#9a4bc2'],[-28,-17,1.5,'#c7487e'],[29,-26,1.25,'#b051b3'],[-31,21,1.1,'#ce6288']])mushroom(g,x,0,z,col,s);
  const petals=['#e979c9','#aa6cdd','#fbabda','#bfa3f4','#ffd46b'];
  let seed=543;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
  for(let i=0;i<1600;i++){
   const x=(rnd()-.5)*290,z=(rnd()-.5)*300;
   if(!world.naturalLand(x,z)||[-85,0,85].some(v=>Math.abs(x-v)<6||Math.abs(z-v)<6)||world.solids.some(s=>Math.abs(x-s.x)<s.hw+1&&Math.abs(z-s.z)<s.hd+1))continue;
   const y=.2+rnd()*.3,color=petals[i%petals.length];a.box(x,y,z,.1,y*2,.1,'#4a993f');
   for(const [dx,dz] of [[-.24,0],[.24,0],[0,-.24],[0,.24]])a.box(x+dx,y*2,z+dz,.3,.17,.3,color);a.box(x,y*2+.09,z,.17,.16,.17,'#ffe68c');
  }
  for(const [x,z] of [[-23,-22],[25,19],[-30,11],[34,-14]])for(let j=0;j<5;j++){
   const h=.5+(j%3)*.45,xx=x+Math.sin(j*2)*1.1,zz=z+Math.cos(j*2)*1.1;a.box(xx,h/2,zz,.35,h,.35,['#b377e7','#68e0e4','#ffc86a'][j%3]);a.box(xx,h,zz,.2,.22,.2,'#eff9df');
  }
  // Texture-like stepping on the older rectangular sky islands.
  for(let i=0;i<6;i++){const angle=i*1.15,x=Math.cos(angle)*65,z=-35+Math.sin(angle)*45,y=8+(i%3)*7;
   for(let j=0;j<40;j++){const dx=(j%8-3.5)*1.7,dz=(Math.floor(j/8)-2)*2.4;if(Math.abs(dx)>5&&Math.abs(dz)>3)continue;a.box(x+dx,y-2-(j%4)*1.3,z+dz,1.7,3+(j%3)*1.3,1.7,['#82979a','#a0ada1','#677f8c'][j%3]);}
  }
  const flush=[];g.traverse(o=>{if(buckets.has(o))flush.push(o);});flush.forEach(o=>art(o).flush());
  world.meta.bg=0x67bcea;world.meta.fog=0xaad7e5;world.meta.waterY=-35;
 };
})();
