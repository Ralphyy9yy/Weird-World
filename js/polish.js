/* Art direction: E2's village warmth, Weird World's floating voxel landscapes. */
(() => {
  const E = WWEntities, W = WWWorlds;
  const original = W.buildRealm;
  const makeLabel = (text, color = '#fff4c6') => {
    const c = document.createElement('canvas'); c.width=512; c.height=96;
    const g=c.getContext('2d'); g.fillStyle='#254c39'; g.fillRect(0,0,512,96);
    g.strokeStyle='#d7b568';g.lineWidth=8;g.strokeRect(4,4,504,88);
    g.fillStyle=color;g.textAlign='center';g.font='bold 38px sans-serif';g.fillText(text,256,62);
    const m=new THREE.Mesh(new THREE.PlaneGeometry(5, .94),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),side:THREE.DoubleSide}));return m;
  };
  W.buildRealm = id => {
    const r=original(id), g=r.group; r.solids = g.userData.solids || [];
    let seed=2349; const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
    const staticBoxes=[];
    const box=(w,h,d,c,x,y,z,o)=>{const m=E.box(w,h,d,c,x,y,z,o);g.add(m);if(!o?.op)staticBoxes.push(m);return m;};
    // An instanced bed of small blocks adds richness without hundreds of draw calls.
    function instances(color, positions, size) {
      const m=new THREE.InstancedMesh(new THREE.BoxGeometry(...size),E.mat(color),positions.length);
      const dummy=new THREE.Object3D(); positions.forEach((p,i)=>{dummy.position.set(...p);dummy.rotation.y=rand()*.3;dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix);});
      m.castShadow=true;m.receiveShadow=true;g.add(m);
    }
    function tree(x,y,z,s=1,pink=false) {
      r.solids.push({x,z,hw:.65*s,hd:.65*s,bottom:y,top:y+5.2*s});
      if(E.referenceTree){E.referenceTree(g,x,y,z,s,pink);return;}
      box(.65*s,3.6*s,.65*s,'#785135',x,y+1.8*s,z);
      for(let j=0;j<3;j++) box((3.1-j*.65)*s,1.25*s,(3-j*.6)*s,pink?['#ec7bb9','#f49ed1','#ffc0df'][j]:['#398b39','#61a942','#86c94c'][j],x+(j%2)*.25*s,y+(3.1+j*.82)*s,z);
      box(1.4*s,.4*s,.6*s,'#785135',x+.65*s,y+2.5*s,z);
    }
    function cottage(x,y,z,color,roof,name) {
      const w=6,d=5; r.solids.push({x,z,hw:3,hd:2.5,bottom:y,top:y+8});
      if(E.referenceCottage){E.referenceCottage(g,x,y,z,color,roof,name);return;}
      box(w,4.2,d,color,x,y+2.1,z);
      for(let i=0;i<5;i++) { const width=7-i*1.15; box(width,.48,6,roof,x,y+4.4+i*.42,z); }
      box(.22,4.1,.24,'#725035',x-2.8,y+2,z+2.58);box(.22,4.1,.24,'#725035',x+2.8,y+2,z+2.58);
      box(1.25,2.3,.18,'#47686a',x,y+1.15,z+2.56);
      box(.12,.13,.14,'#edc85d',x+.38,y+1.1,z+2.7);
      [-1.9,1.9].forEach(dx=>{
        box(1.25,1.45,.18,'#704f34',x+dx,y+2.1,z+2.6);
        box(.98,1.2,.2,'#ffdc86',x+dx,y+2.1,z+2.71,{emissive:'#ffc96c',ei:.35});
        box(.08,1.2,.25,'#fff0c8',x+dx,y+2.1,z+2.8);box(1.1,.08,.25,'#fff0c8',x+dx,y+2.1,z+2.8);
        box(1.5,.3,.65,'#71523a',x+dx,y+1.3,z+2.8);
        for(let j=0;j<4;j++)box(.22,.24,.25,j%2?'#f6a0cf':'#f4d068',x+dx-.5+j*.32,y+1.6,z+2.85);
      });
      box(.7,2,.7,'#c6b99b',x+1.8,y+5.7,z-1);
      const l=makeLabel(name);l.position.set(x,y+3.65,z+2.72);l.scale.setScalar(.65);g.add(l);
    }
    // Every landscape gets stone strata, grass tufts, flowers and scattered rocks.
    if(!['library','space','sea'].includes(id)) {
      const greens=[],pinks=[],yellows=[],stones=[];
      for(let i=0;i<260;i++) {
        let x=(rand()-.5)*50,z=(rand()-.5)*48;
        if(Math.abs(x)<4||Math.hypot(x,z-16)<5)continue;
        greens.push([x,.22,z]); if(i%3===0)pinks.push([x,.47,z]);if(i%3===1)yellows.push([x,.42,z]);
      }
      for(let i=0;i<90;i++){const side=i%4;let x=(rand()-.5)*53,z=(rand()-.5)*53;if(side<2)x=(side?1:-1)*26;else z=(side===2?1:-1)*26;stones.push([x,-1-rand()*4,z]);}
      instances('#75b747',greens,[.16,.46,.16]); instances('#f8a9df',pinks,[.3,.18,.3]);instances('#ffdf75',yellows,[.25,.18,.25]);instances('#9c9e8d',stones,[1.8,1.2,1.7]);
    }
    if(id==='hub') {
      r.meta.bg=0x80c8e7;r.meta.fog=0xb5dbe4;
      // Lower village frames a clear central route to the cyan skyway.
      cottage(-17,0,-8,'#f2dfb0','#a94b45','THE LITTLE INN');
      cottage(16,0,-14,'#e9e5c8','#3d7792','E2 GARDEN');
      cottage(-17,0,19,'#efdbb5','#486d9a','LA OFICINA');
      cottage(19,0,19,'#ffe3b0','#c46a49','THE TRADING POST');
      for(const [x,z,s,p] of [[-23,8,1.7,false],[23,4,1.5,false],[-24,-20,1.9,false],[24,23,1.6,true],[-8,24,1.2,true],[23,-23,1.3,true]])tree(x,0,z,s,p);
      // Cobblestones instead of a featureless slab.
      const tiles=[];for(let z=-21;z<26;z+=1.3)for(let x=-2.6;x<3;x+=1.3)tiles.push([x+((Math.round(z)%2)*.15),.14,z]);
      instances('#c4c3a7',tiles,[1.18,.16,1.18]);
      // Chunky tapering cliff undersides and floating satellite gardens.
      for(let j=0;j<4;j++)box(46-j*9,2.2,46-j*9,['#737f76','#727a74','#68737a','#5b6872'][j],0,-8-j*1.9,0);
      for(let i=0;i<6;i++) {
        const a=i*1.15, x=Math.cos(a)*65, z=-35+Math.sin(a)*45,y=8+(i%3)*7;
        box(12,1.2,11,'#7db54e',x,y,z);box(11,3.5,10,'#8e9a8b',x,y-2.3,z);box(7,3,7,'#7a877e',x,y-5,z);box(3,3,3,'#65777a',x,y-7,z);
        tree(x,y+.6,z,1.2,i%2===0);
        const fall=box(.85,20,1.2,'#8ee5f5',x+3,y-10,z+5,{op:.65,emissive:'#5dcae7',ei:.3});
        r.animated.push(t=>{fall.material.opacity=.55+Math.sin(t*2+i)*.1;});
      }
      // Castle turrets, battlements, pennants, and tiled blue roofs.
      for(const x of [-12,1]) {
        box(4,11,4,'#d4d6c7',x,19.5,-44);
        for(let j=0;j<5;j++)box(5-j*.8,.65,5-j*.8,'#427b95',x,25.3+j*.6,-44);
        for(let j=0;j<3;j++)box(.6,.7,.7,'#eef0d8',x-1.5+j*1.5,25,-41.9);
        box(.2,3,.2,'#6f5534',x,29,-44);box(1.6,.75,.12,'#e8bf5c',x+.8,29.5,-44);
        box(.7,1.5,.15,'#ffda87',x,23,-41.95,{emissive:'#ffc65c',ei:.8});
      }
      for(let i=0;i<7;i++) {box(1.4,.9,.8,'#e1dfc7',-11+i*2,23.2,-39);}
      // Suspension fences and warm lanterns bordering the approach.
      for(const x of [-4.3,4.3])for(let z=7;z<25;z+=4){box(.3,1.5,.3,'#86613f',x,.75,z);box(.65,.2,.65,'#b19153',x,1.55,z);r.solids.push({x,z,hw:.16,hd:.16,bottom:0,top:1.65,fence:true});if(x<0&&z===23)continue;box(.14,.16,4,'#b79965',x,1.25,z+1.7);box(.14,.14,4,'#8a6d47',x,.6,z+1.7);r.solids.push({x,z:z+1.7,hw:.18,hd:2,bottom:0,top:1.4,fence:true});}
      for(const [x,z] of [[-6,10],[6,10],[-6,-7],[6,-7]]) {
        box(.2,3,.2,'#594b37',x,1.5,z);box(.65,.8,.65,'#ffd581',x,3.1,z,{emissive:'#ffc15b',ei:1});box(.9,.18,.9,'#554a39',x,3.6,z);
      }
    }
    if(id==='town') {
      cottage(-18,0,-18,'#f4dfac','#c28d4b','BANK');cottage(0,0,-18,'#e2e5d9','#567e88','LA OFICINA');cottage(18,0,-18,'#cfe6ba','#4b8c56','E2 GARDEN');
      for(let x=-24;x<=24;x+=8)tree(x,0,21,1.2,x%16===0);
    }
    if(id==='library') {
      for(let x=-21;x<=21;x+=7)for(let j=0;j<4;j++) {
        box(5.7,.25,1,'#c1894c',x,2+j*2.5,-23);
        for(let k=0;k<7;k++)box(.55,1.1+rand(),.8,['#bf4856','#529a89','#d7ab55','#7771ad'][k%4],x-2.2+k*.7,2.7+j*2.5,-23);
      }
    }
    // Instanced sprites of drifting light around each realm.
    const fireflies=[];for(let i=0;i<28;i++)fireflies.push([(rand()-.5)*45,1+rand()*7,(rand()-.5)*40]);
    instances('#f5e6a3',fireflies,[.07,.07,.07]);
    // Batch architectural blocks by material to keep laptop draw calls low.
    const batches=new Map();staticBoxes.forEach(m=>{if(!batches.has(m.material))batches.set(m.material,[]);batches.get(m.material).push(m);});
    batches.forEach((meshes,material)=>{
      const positions=[],normals=[],uvs=[];
      meshes.forEach(m=>{m.updateMatrix();const geo=m.geometry.toNonIndexed();geo.applyMatrix4(m.matrix);positions.push(...geo.attributes.position.array);normals.push(...geo.attributes.normal.array);uvs.push(...geo.attributes.uv.array);geo.dispose();g.remove(m);m.geometry.dispose();});
      const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geo.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));const mesh=new THREE.Mesh(geo,material);mesh.castShadow=true;mesh.receiveShadow=true;g.add(mesh);
    });
    return r;
  };
  // Render real 3D characters into the selection cards with a single shared renderer.
  let portraitRenderer;
  E.drawCharacterPortrait = (canvas,id) => {
    if(!portraitRenderer) {portraitRenderer=new THREE.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});portraitRenderer.setSize(256,320);portraitRenderer.outputEncoding=THREE.sRGBEncoding;}
    const scene=new THREE.Scene();scene.add(new THREE.HemisphereLight(0xffffff,0x788361,.8));const sun=new THREE.DirectionalLight(0xffe7ba,1.05);sun.position.set(-3,5,6);scene.add(sun);
    const char=E.createCharacter(id);char.rotation.y=-.28;scene.add(char);
    const cam=new THREE.PerspectiveCamera(30,256/320,.1,30);cam.position.set(0,1.45,5.3);cam.lookAt(0,1.05,0);portraitRenderer.render(scene,cam);
    canvas.getContext('2d').drawImage(portraitRenderer.domElement,0,0,canvas.width,canvas.height);
    char.traverse(o=>{if(o.geometry)o.geometry.dispose();});
  };
  // The cinematic is the default starter and resumes when returning to character selection.
  const intro=document.getElementById('introVideo');
  const syncIntro=()=>{if(document.body.classList.contains('titleOn')&&!intro.hidden)intro.play().catch(()=>{});else intro.pause();};
  new MutationObserver(syncIntro).observe(document.body,{attributes:true,attributeFilter:['class']});
  syncIntro();
  document.getElementById('sceneToggle').addEventListener('click',e=>{ const video=document.getElementById('introVideo');video.hidden=!video.hidden;if(video.hidden)video.pause();else video.play().catch(()=>{});e.currentTarget.textContent=video.hidden?'LIVE 3D WORLD · VIEW CINEMATIC':'CINEMATIC INTRO · VIEW LIVE WORLD'; });
  let soundStarted=false;
  document.getElementById('titleSound').addEventListener('click',e=>{WWAudio.ensure();WWAudio.startMusic('hub');const muted=WWAudio.setMuted(soundStarted ? !WWAudio.isMuted() : false);soundStarted=true;e.currentTarget.textContent=muted?'♫ Sound off':'♫ Sound on';});
})();
