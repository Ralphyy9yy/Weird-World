/* Detailed storybook library, built from batched voxel timber and individual book spines. */
WWEntities.createLivingLibrary=()=>{
 const g=new THREE.Group(),parts=new Map(),E=WWEntities;
 const box=(w,h,d,color,x,y,z)=>{if(!parts.has(color))parts.set(color,[]);parts.get(color).push([x,y,z,w,h,d]);};
 const wood='#80502e',dark='#493323',trim='#c18b44',gold='#e4b961',pages='#eadbb5',colors=['#a34445','#437f75','#516f9e','#90608c','#b38a43','#697b4a'];
 // Recessed shelves and carved frame on the smiling bookcase.
 box(16,14,2,wood,0,7,-.8);box(14.4,12.3,.18,dark,0,7,.28);
 for(const x of [-7.7,7.7]){box(.8,14.2,4.4,trim,x,7,0);for(let y=1;y<14;y+=2)box(.94,.18,4.6,gold,x,y,0);}
 for(const y of [.35,3.1,6.1,9.2,13.7])box(16.5,.34,4.6,trim,0,y,0);
 for(let row=0;row<4;row++)for(let i=0;i<24;i++){const x=-7+i*.61,y=.65+row*3.1,height=1.35+((i*7+row*3)%6)*.16;if(row===1&&Math.abs(x)<4.6||row===2&&Math.abs(x)<5.6)continue;box(.48,height,1.1,colors[(i+row*3)%6],x,y+height/2,1);for(const offset of [.17,height-.17])box(.42,.05,.03,gold,x,y+offset,1.57);box(.22,.34,.04,pages,x,y+height*.58,1.59);}
 // Friendly curved eyes, eyebrows and an illuminated, recessed smile.
 for(const side of [-1,1]){for(let i=-2;i<=2;i++){box(.56,.55,.35,dark,side*3.5+i*.43,10.7+(.6-Math.abs(i)*.24),2.28);box(.55,.23,.35,trim,side*3.5+i*.43,12.25+(.4-Math.abs(i)*.15),2.26);}box(1.3,.25,.15,'#ca8061',side*5.5,8.2,2.31);}
 box(7.7,4.2,.3,'#30251c',0,5.9,2.25);for(const side of [-1,1])box(.55,3.2,.65,trim,side*4,5.8,2.4);
 for(let i=-6;i<=6;i++){const x=i*.6,y=3.9+Math.pow(Math.abs(i)/6,1.7)*1.45;box(.65,.4,.6,gold,x,y,2.53);box(.42,.13,.28,'#fff0bb',x,y+.35,2.58);}
 for(let i=0;i<8;i++)box(.65,.2,.6,colors[i%6],Math.sin(i*1.2)*1.4,4.5+i*.28,2.58-i*.16);
 // Open reading hall: side stacks frame the actual floating-book route.
 for(const side of [-1,1]){for(const z of [9,17,25]){box(2.3,12.5,7,wood,side*16,6.25,z);box(.2,11.4,6.1,dark,side*14.75,6.4,z);for(let row=0;row<5;row++){const y=.7+row*2.25;box(2.7,.26,7.3,trim,side*16,y,z);for(let j=0;j<9;j++){const h=1.1+(j%4)*.18;box(.6,h,.55,colors[(row+j)%6],side*14.5,y+.15+h/2,z-2.7+j*.65);box(.04,.08,.45,gold,side*14.17,y+.45,z-2.7+j*.65);}}}
  for(const z of [5,13,21,29]){box(.8,16,.8,wood,side*17.8,8,z);box(1.2,.4,1.2,trim,side*17.8,1,z);box(1.5,.45,1.5,trim,side*17.8,15.7,z);}
 }
 for(const z of [5,17,29]){box(36.5,.6,1.1,wood,0,16,z);for(let i=0;i<6;i++)for(const side of [-1,1])box(2.7,.4,.8,trim,side*(16-i*1.9),13.2+i*.46,z);}
 // Floorboards, central runner, reading desk and hanging lantern frames.
 for(let x=-18;x<18;x+=1.5)for(let z=0;z<40;z+=4)box(1.46,.08,3.94,(x+z)%3?'#aa7c4c':'#b68a57',x,.07,z);
 box(7,.025,28,'#8e3f43',0,.13,19);for(const x of [-3.35,3.35])box(.08,.03,28,gold,x,.15,19);
 box(4.8,.25,2.4,trim,-11,2,29);for(const x of [-12.8,-9.2])box(.2,1.8,.2,wood,x,.95,29);box(1.4,.12,1.2,pages,-11,2.2,29);
 for(const z of [8,20,30]){box(.06,2,.06,dark,0,14.8,z);box(1.4,.15,1.4,trim,0,13.75,z);box(.75,1.2,.75,'#ffe0a0',0,13.05,z);for(const x of [-.5,.5])for(const dz of [-.5,.5])box(.09,1.45,.09,dark,x,13.1,z+dz);box(1.3,.16,1.3,trim,0,12.3,z);}
 const dummy=new THREE.Object3D();for(const [color,items]of parts){const material=E.mat(color,{rough:.82,metal:color===gold?.25:0});if(color==='#ffe0a0'){material.emissive.set('#ffad4b');material.emissiveIntensity=.7;}const mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),material,items.length);items.forEach((p,i)=>{dummy.position.set(...p.slice(0,3));dummy.scale.set(...p.slice(3));dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);});mesh.castShadow=mesh.receiveShadow=true;g.add(mesh);}for(const x of [-9,9]){const light=new THREE.PointLight(0xffd296,1.4,32,1);light.position.set(x,9,15);g.add(light);}g.name='Living Library reading hall';g.userData.voxelParts=[...parts.values()].reduce((n,a)=>n+a.length,0);return g;
};
