/* Terrain atlas: actual terrain samples, world coordinates and the playable road graph. */
window.WWMap=(()=>{
 const W=WWWorlds,terrainCache=new Map();let cleanup=()=>{},lastTravel={id:null,time:0};
 function travel(id){const now=performance.now();if(lastTravel.id===id&&now-lastTravel.time<600)return;lastTravel={id,time:now};WWEngine.teleportTo(id);}
 function doubleTap(element,action,single=null){let previous=null,start=null,timer=null;element.addEventListener('pointerdown',e=>{if(e.pointerType==='touch')start={x:e.clientX,y:e.clientY};});element.addEventListener('pointerup',e=>{if(e.pointerType!=='touch')return;if(start&&Math.hypot(e.clientX-start.x,e.clientY-start.y)>8){previous=null;return;}const now=performance.now();if(previous&&now-previous.time<400&&Math.hypot(e.clientX-previous.x,e.clientY-previous.y)<24){previous=null;clearTimeout(timer);e.preventDefault();action(e);}else{previous={time:now,x:e.clientX,y:e.clientY};clearTimeout(timer);if(single)timer=setTimeout(()=>{if(element.isConnected)single();},420);}});}
 const bounds=()=>({minX:-300,maxX:1000,minZ:-560,maxZ:600});
 const names={hub:'Dragon Skylands',town:'Village Plaza',toast:'Toast Valley',library:'Living Library',sea:'Umbrella Sea',gravity:'Gravity Flip Town',space:'Space Laundromat',storm:'Storm Orchard',blocky:'Blocky World Island'};
 const mapDistricts=()=>W.DISTRICTS.filter(d=>d.id!=='blocky').map(d=>({...d,name:names[d.id]||d.name}));
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 function baseMap(engine){
  if(!terrainCache.has('atlas')){
   const b=bounds(),canvas=document.createElement('canvas');canvas.width=2048;canvas.height=1152;const ctx=canvas.getContext('2d');
   const paint=(image,area)=>ctx.drawImage(image,(area.minX-b.minX)/(b.maxX-b.minX)*canvas.width,(area.minZ-b.minZ)/(b.maxZ-b.minZ)*canvas.height,(area.maxX-area.minX)/(b.maxX-b.minX)*canvas.width,(area.maxZ-area.minZ)/(b.maxZ-b.minZ)*canvas.height);
   const local={minX:-450,maxX:450,minZ:-400,maxZ:400};let weirdMap,weirdCtx,pixels,water;
   try{weirdMap=engine.captureMap(local);weirdCtx=weirdMap.getContext('2d');pixels=weirdCtx.getImageData(0,0,weirdMap.width,weirdMap.height);water=[pixels.data[0],pixels.data[1],pixels.data[2]];}
   catch(error){
    // Keep the map and destination pins usable if a browser blocks WebGL map capture.
    weirdMap=document.createElement('canvas');weirdMap.width=900;weirdMap.height=800;weirdCtx=weirdMap.getContext('2d');const image=weirdCtx.createImageData(weirdMap.width,weirdMap.height);water=[21,81,105];
    for(let y=0;y<weirdMap.height;y++)for(let x=0;x<weirdMap.width;x++){const wx=local.minX+(x+.5)/weirdMap.width*(local.maxX-local.minX),wz=local.minZ+(y+.5)/weirdMap.height*(local.maxZ-local.minZ),land=!!W.MAP_CORE_SAMPLE?.(wx,wz),i=(y*weirdMap.width+x)*4,c=land?[120,179,78]:water;image.data[i]=c[0];image.data[i+1]=c[1];image.data[i+2]=c[2];image.data[i+3]=255;}
    weirdCtx.putImageData(image,0,0);pixels=image;
   }
   for(let y=0;y<weirdMap.height;y++){
    const worldZ=local.minZ+(y+.5)/weirdMap.height*(local.maxZ-local.minZ);
    for(let x=0;x<weirdMap.width;x++){
     const i=(y*weirdMap.width+x)*4,r=pixels.data[i],g=pixels.data[i+1],b=pixels.data[i+2],background=Math.abs(r-water[0])<=1&&Math.abs(g-water[1])<=1&&Math.abs(b-water[2])<=1;
     const ocean=g>130&&b>130&&b>=g-5&&g-r>20&&b-r>25,worldX=local.minX+(x+.5)/weirdMap.width*(local.maxX-local.minX),lake=Math.abs(worldX-85)<20&&Math.abs(worldZ-85)<20;
     if(background||(ocean&&!lake)||Math.abs(worldX)>125||Math.abs(worldZ)>125)pixels.data[i+3]=0;
    }
   }
   weirdCtx.putImageData(pixels,0,0);
   const ocean=ctx.createLinearGradient(0,0,canvas.width,canvas.height);ocean.addColorStop(0,'#1b6285');ocean.addColorStop(.52,'#155172');ocean.addColorStop(1,'#103e5c');ctx.fillStyle=ocean;ctx.fillRect(0,0,canvas.width,canvas.height);
   let seed=1471;const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
   for(let i=0;i<1400;i++){
    const x=random()*canvas.width,y=random()*canvas.height,length=28+random()*100,offset=(random()-.5)*10;
    ctx.strokeStyle=i%3?'rgba(181,226,235,.15)':'rgba(235,249,252,.25)';ctx.lineWidth=1+random()*1.1;ctx.beginPath();ctx.moveTo(x,y);ctx.bezierCurveTo(x+length*.3,y+offset,x+length*.7,y-offset,x+length,y+offset*.35);ctx.stroke();
   }
   const point=(x,z)=>[(x-b.minX)/(b.maxX-b.minX)*canvas.width,(z-b.minZ)/(b.maxZ-b.minZ)*canvas.height];
   // One cohesive pixel-scalloped island matching the reference layout
   const ix0=-190,ix1=890,iz0=-470,iz1=530;
   const fillPixelIsland=(pad,color,step=22)=>{
    ctx.fillStyle=color;
    for(let wx=ix0-pad;wx<=ix1+pad;wx+=step){
     for(let wz=iz0-pad;wz<=iz1+pad;wz+=step){
      const edgeX=Math.max(0,Math.abs(wx-350)-(540+pad-55));
      const edgeZ=Math.max(0,Math.abs(wz-30)-(500+pad-55));
      const jitter=Math.sin(wx*.03+wz*.02)*14+Math.cos(wz*.04)*12;
      if(Math.hypot(edgeX,edgeZ)<58+jitter){
       const p=point(wx,wz),pw=step/(b.maxX-b.minX)*canvas.width+1.5,ph=step/(b.maxZ-b.minZ)*canvas.height+1.5;
       ctx.fillRect(p[0]-pw/2,p[1]-ph/2,pw,ph);
      }
     }
    }
   };
   fillPixelIsland(46,'rgba(72,202,228,.28)',24);
   fillPixelIsland(26,'#ebd59c',20);
   fillPixelIsland(0,'#78b34e',20);
   // Subtle meadow checker variation
   ctx.fillStyle='rgba(140,200,82,.22)';
   for(let wx=ix0;wx<=ix1;wx+=35)for(let wz=iz0;wz<=iz1;wz+=35)if(((Math.round(wx/35)+Math.round(wz/35))&1)===0){
    const p=point(wx,wz),pw=35/(b.maxX-b.minX)*canvas.width,ph=35/(b.maxZ-b.minZ)*canvas.height;
    ctx.fillRect(p[0]-pw/2,p[1]-ph/2,pw,ph);
   }
   // Paint actual 3D Weird World & Blocky World captures seamlessly onto the island
   paint(weirdMap,local);paint(WWBlockyMap.overview(),W.BLOCKY_BOUNDS);
   // Accurate sandstone road network connecting all 15 areas just like the reference map
   const drawRoadPath=(pts)=>{
    ctx.beginPath();pts.forEach((pt,i)=>{const p=point(pt[0],pt[1]);if(i===0)ctx.moveTo(p[0],p[1]);else ctx.lineTo(p[0],p[1]);});
    ctx.lineCap='round';ctx.lineJoin='round';
    ctx.lineWidth=22/(b.maxX-b.minX)*canvas.width;ctx.strokeStyle='#c9a36b';ctx.stroke();
    ctx.lineWidth=14/(b.maxX-b.minX)*canvas.width;ctx.strokeStyle='#ecd7a6';ctx.stroke();
   };
   drawRoadPath([[0,0],[220,20],[480,20],[720,-40],[700,-290]]);
   drawRoadPath([[0,-115],[0,-290],[220,-240],[350,-240],[350,-390]]);
   drawRoadPath([[350,-240],[350,-100],[350,20]]);
   drawRoadPath([[0,115],[0,240],[220,240],[480,240],[720,220],[720,-40]]);
   drawRoadPath([[220,20],[220,240]]);drawRoadPath([[480,20],[480,240]]);
   drawRoadPath([[0,240],[60,420],[400,420],[480,240]]);
   // Open Sea northern wooden pier
   const pier=point(350,-475);ctx.fillStyle='#b47c48';ctx.fillRect(pier[0]-12,pier[1]-18,24,28);
   // Stylized snow-capped mountain peaks right of Mountain Highway
   for(const [mx,mz,ms] of [[465,-275,24],[525,-290,28],[580,-270,22]]){
    const mp=point(mx,mz);
    ctx.fillStyle='#6c7672';ctx.beginPath();ctx.moveTo(mp[0]-ms,mp[1]+ms*.7);ctx.lineTo(mp[0],mp[1]-ms*.9);ctx.lineTo(mp[0]+ms,mp[1]+ms*.7);ctx.closePath();ctx.fill();
    ctx.fillStyle='#f8fafc';ctx.beginPath();ctx.moveTo(mp[0]-ms*.36,mp[1]-ms*.32);ctx.lineTo(mp[0],mp[1]-ms*.9);ctx.lineTo(mp[0]+ms*.36,mp[1]-ms*.32);ctx.closePath();ctx.fill();
   }
   // Lush tree clusters framing the island perimeter and between districts
   for(let x=ix0+25;x<ix1-25;x+=32)for(const z of [iz0+24,iz1-24]){
    const p=point(x+(random()-.5)*12,z+(random()-.5)*12),size=8+random()*6;
    ctx.fillStyle='rgba(24,54,32,.35)';ctx.beginPath();ctx.ellipse(p[0]+2,p[1]+3,size*1.05,size*.7,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle=random()>.45?'#2f6d3e':'#458b46';ctx.beginPath();ctx.arc(p[0],p[1],size,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='rgba(164,218,96,.75)';ctx.beginPath();ctx.arc(p[0]-size*.25,p[1]-size*.28,size*.35,0,Math.PI*2);ctx.fill();
   }
   for(let z=iz0+40;z<iz1-40;z+=36)for(const x of [ix0+24,ix1-24]){
    const p=point(x+(random()-.5)*12,z+(random()-.5)*12),size=8+random()*6;
    ctx.fillStyle='rgba(24,54,32,.35)';ctx.beginPath();ctx.ellipse(p[0]+2,p[1]+3,size*1.05,size*.7,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle=random()>.45?'#2f6d3e':'#458b46';ctx.beginPath();ctx.arc(p[0],p[1],size,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='rgba(164,218,96,.75)';ctx.beginPath();ctx.arc(p[0]-size*.25,p[1]-size*.28,size*.35,0,Math.PI*2);ctx.fill();
   }
   // Glowing cyan Weird World 3x3 plaza border frame
   const tl=point(-115,-115),br=point(115,115);
   ctx.save();ctx.strokeStyle='#38bdf8';ctx.lineWidth=3.5;ctx.shadowColor='#38bdf8';ctx.shadowBlur=12;ctx.strokeRect(tl[0],tl[1],br[0]-tl[0],br[1]-tl[1]);ctx.restore();
   terrainCache.set('atlas',canvas);
  }
  return terrainCache.get('atlas');
 }
 function mount(body,engine){
  cleanup();document.getElementById('modalBox').classList.add('atlas-modal','storybook-atlas');
  body.innerHTML='<div class="atlas-layout"><section class="atlas-main"><div class="atlas-topline"><span>WEIRD WORLD / GAME MAP</span><span>8 Weird World places</span></div><div class="atlas-viewport"><canvas class="atlas-canvas" aria-label="Overhead render of the actual playable 3D world"></canvas><div class="atlas-pins"></div><div class="atlas-compass" aria-hidden="true">N<span>&uarr;</span></div><div class="atlas-tools"><button type="button" data-action="in" aria-label="Zoom in">+</button><button type="button" data-action="out" aria-label="Zoom out">&minus;</button><button type="button" data-action="fit" aria-label="Show entire world">Fit</button><button type="button" data-action="locate" aria-label="Center on your position">You</button></div><div class="atlas-scale"></div></div><div class="atlas-legend"><span><i class="land-key"></i>Actual game world</span><span><i class="road-key"></i>Buildings & roads</span><span><i class="you-key"></i>You</span><span>Double-click / double-tap a place to teleport &middot; drag to pan</span></div></section><aside class="atlas-sidebar"><label class="atlas-search-label">Find a place<input class="atlas-search" type="search" placeholder="Search Weird World..."></label><div class="atlas-selected"></div><div class="atlas-places" aria-label="World destinations"></div></aside></div>';
  body.querySelector('.atlas-topline span:last-child').textContent='One big world / 22 places';
  const title=document.createElement('div');title.className='storybook-map-title';title.innerHTML='<strong>WEIRD WORLD</strong><span>Explore the island / double-tap a destination to travel</span>';body.querySelector('.atlas-viewport').append(title);
  const drawer=document.createElement('button');drawer.type='button';drawer.className='map-places-toggle';drawer.textContent='Places';drawer.setAttribute('aria-expanded','false');drawer.onclick=()=>{const box=document.getElementById('modalBox'),open=box.classList.toggle('map-drawer-open');drawer.setAttribute('aria-expanded',String(open));};body.querySelector('.atlas-viewport').append(drawer);
  for(const [action,label] of [['blocky','Blocky'],['weird','Village']]){const button=document.createElement('button');button.type='button';button.dataset.action=action;button.textContent=label;body.querySelector('.atlas-tools').append(button);}
  const view=body.querySelector('.atlas-viewport'),canvas=body.querySelector('canvas'),ctx=canvas.getContext('2d'),pins=body.querySelector('.atlas-pins'),list=body.querySelector('.atlas-places'),selectedBox=body.querySelector('.atlas-selected'),search=body.querySelector('input');
  const b=bounds();let map=baseMap(engine);const districts=mapDistricts();let width=0,height=0,zoom=1,initialFocus=true,panX=0,panY=0,fit=1,chosen=mapDistricts().some(d=>d.id===engine.getCurrentRealmId())?engine.getCurrentRealmId():engine.getCurrentRealmId().startsWith('bw-')?'blocky':'hub',query='',drag=null,moved=false,disposed=false;
  const nodes=new Map(),cards=new Map();
  const project=(wx,wz)=>({x:width/2+panX+(wx-(b.minX+b.maxX)/2)*fit*zoom,y:height/2+panY+(wz-(b.minZ+b.maxZ)/2)*fit*zoom});
  const distance=d=>{const p=engine.getPosition();return Math.round(Math.hypot(d.x-p.x,d.z-p.z));};
  function select(id){chosen=id;const d=districts.find(d=>d.id===id);selectedBox.replaceChildren();const tag=document.createElement('small');tag.textContent=d.imported?'BLOCKY WORLD':'WEIRD WORLD';const title=document.createElement('h3');title.textContent=d.name;const activity=window.WWPlaces?.describe(d.id);const role=document.createElement('b');role.className='atlas-role';role.textContent=activity?'What to do: '+activity.title:'Explore this area';const desc=document.createElement('p');desc.textContent=activity?.text||d.sub;const dist=document.createElement('span');dist.className='atlas-distance';dist.textContent=distance(d)+' m from you';const go=document.createElement('button');go.type='button';go.className='atlas-go';go.textContent='Set destination';go.addEventListener('click',()=>{engine.setWaypoint(d.id);document.getElementById('modalBackdrop').hidden=true;});const teleportButton=document.createElement('button');teleportButton.type='button';teleportButton.className='atlas-go atlas-teleport';teleportButton.textContent='Teleport here';teleportButton.addEventListener('click',()=>travel(d.id));const hint=document.createElement('small');hint.className='atlas-travel-hint';hint.textContent='Or double-click a map label or destination in the list.';const preview=document.createElement('img');preview.className='atlas-preview';preview.src=d.imported?'assets/maps/'+d.id+'.jpg':'assets/previews/'+d.id+'.jpg';preview.alt='Actual in-game view of '+d.name;const caption=document.createElement('small');caption.className='atlas-preview-caption';caption.textContent='ACTUAL IN-GAME VIEW';selectedBox.append(tag,title,preview,caption,role,desc,dist);for(const game of window.WWAdventures?.forDistrict(d.id)||[]){const play=document.createElement('button');play.type='button';play.className='atlas-go';play.textContent='Play '+game.title;play.onclick=()=>WWAdventures.start(game.id);selectedBox.append(play);}selectedBox.append(teleportButton,go,hint);for(const [key,card]of cards)card.classList.toggle('active',key===id);draw();}
  for(const d of districts){
   const pin=document.createElement('button');pin.type='button';pin.className='atlas-pin map-marker';pin.dataset.district=d.id;pin.setAttribute('aria-label',d.name+(d.imported?' / Blocky World':''));pin.title=d.name+' - double-click to teleport';const label=document.createElement('span');label.textContent=d.name;pin.append(label);pin.addEventListener('click',e=>{if(e.pointerType!=='touch'&&!moved)select(d.id);});pin.addEventListener('dblclick',e=>{e.preventDefault();e.stopPropagation();if(!moved)travel(d.id);});doubleTap(pin,()=>{if(!moved)travel(d.id);},()=>select(d.id));pins.append(pin);nodes.set(d.id,pin);
   const card=document.createElement('button');card.type='button';card.className='atlas-place';card.dataset.district=d.id;card.setAttribute('aria-label','Show '+d.name+(d.imported?' / Blocky World':''));const name=document.createElement('b');name.textContent=d.name;const sub=document.createElement('small');sub.textContent=(d.imported?'Blocky World':'Weird World')+' / '+distance(d)+' m';card.append(name,sub);card.addEventListener('click',e=>{if(e.pointerType==='touch')return;select(d.id);const p=project(d.x,d.z);panX+=width/2-p.x;panY+=height/2-p.y;draw();});card.addEventListener('dblclick',e=>{e.preventDefault();travel(d.id);});doubleTap(card,()=>{if(!moved)travel(d.id);},()=>{select(d.id);const p=project(d.x,d.z);panX+=width/2-p.x;panY+=height/2-p.y;draw();});list.append(card);cards.set(d.id,card);
  }
  const you=document.createElement('div');you.className='atlas-you';you.textContent='YOU';you.setAttribute('aria-label','Your live location');pins.append(you);
  function draw(){
   if(!width||disposed)return;const ratio=Math.min(devicePixelRatio||1,2);ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,width,height);const sea=ctx.createLinearGradient(0,0,width,height);sea.addColorStop(0,'#034c61');sea.addColorStop(1,'#003d50');ctx.fillStyle=sea;ctx.fillRect(0,0,width,height);
   const corner=project(b.minX,b.minZ),scale=fit*zoom;ctx.imageSmoothingEnabled=true;ctx.drawImage(map,corner.x,corner.y,(b.maxX-b.minX)*scale,(b.maxZ-b.minZ)*scale);
   // Measured grid is part of the map, rather than a decorative road pattern.
   ctx.strokeStyle='#56bac525';ctx.lineWidth=1;for(let wx=Math.ceil(b.minX/100)*100;wx<b.maxX;wx+=100){const q=project(wx,0);ctx.beginPath();ctx.moveTo(q.x,0);ctx.lineTo(q.x,height);ctx.stroke();}for(let z=Math.ceil(b.minZ/100)*100;z<b.maxZ;z+=100){const q=project(0,z);ctx.beginPath();ctx.moveTo(0,q.y);ctx.lineTo(width,q.y);ctx.stroke();}
   ctx.font='700 11px Arial';ctx.fillStyle='#eaf2e1b8';ctx.textAlign='center';
   for(const [text,wx,z] of [['WEIRD WORLD',0,-152],['BLOCKY WORLD / 14 AREAS',1130,-100],['ONE BIG WORLD',490,100]]){const q=project(wx,z);ctx.fillText(text,q.x,q.y);}
   const playerPoint=project(engine.getPosition().x,engine.getPosition().z);
   const placed=[{x:playerPoint.x-21,y:playerPoint.y-12,w:42,h:24},{x:10,y:10,w:42,h:140},{x:width-45,y:8,w:40,h:60},{x:10,y:height-40,w:80,h:35}],sorted=districts;
   for(const d of districts){const p=project(d.x,d.z);placed.push({x:p.x-9,y:p.y-9,w:18,h:18});}
   for(const d of sorted){const p=project(d.x,d.z),pin=nodes.get(d.id),matches=!query||d.name.toLowerCase().includes(query);pin.hidden=p.x<-15||p.x>width+15||p.y<-15||p.y>height+15;pin.classList.toggle('selected',d.id===chosen);pin.classList.toggle('dimmed',!matches);pin.style.left=p.x+'px';pin.style.top=p.y+'px';if(pin.hidden)continue;
    ctx.font='800 12px system-ui, sans-serif';const label=pin.firstChild;label.hidden=(zoom<1.8&&!d.imported&&d.id!=='hub')||(width<450&&zoom<2&&d.imported);label.textContent=d.id==='hub'&&zoom<1.8?'Weird World':d.name;if(label.hidden)continue;const w=Math.min(200,Math.ceil(ctx.measureText(label.textContent).width)+22),h=24;let best=null;
    const choices=[[ -w/2,14 ]];for(const gap of [12,35,60,90])for(const [dx,dy]of [[gap,-10],[-w-gap,-10],[gap,-30],[-w-gap,14],[gap,14],[-w-gap,-30],[0,-gap-20],[0,gap]])choices.push([dx,dy]);
    for(const [dx,dy]of choices){const x=clamp(p.x+dx,8,width-w-8),y=clamp(p.y+dy,8,height-h-8),overlap=placed.reduce((sum,r)=>sum+Math.max(0,Math.min(x+w,r.x+r.w)-Math.max(x,r.x))*Math.max(0,Math.min(y+h,r.y+r.h)-Math.max(y,r.y)),0),score=overlap*20+Math.hypot(x-p.x,y-p.y);if(!best||score<best.score)best={x,y,w,h,score};}
    placed.push(best);label.style.left=(best.x-p.x)+'px';label.style.top=(best.y-p.y)+'px';label.style.width=w+'px';ctx.strokeStyle=d.id===chosen?'#ffe2a0':'#cedbc891';ctx.lineWidth=.8;ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(clamp(p.x,best.x,best.x+w),clamp(p.y,best.y,best.y+h));ctx.stroke();
   }
   const pos=engine.getPosition(),p=project(pos.x,pos.z);you.hidden=pos.x<b.minX||pos.x>b.maxX||pos.z<b.minZ||pos.z>b.maxZ||p.x<10||p.x>width-10||p.y<65||p.y>height-10;you.title=engine.getCurrentRealmName()+' / '+Math.round(pos.x)+', '+Math.round(pos.z);you.dataset.heading=String(engine.networkState().ry);you.style.setProperty('--heading',engine.networkState().ry+'rad');you.style.left=clamp(p.x,15,width-15)+'px';you.style.top=clamp(p.y,15,height-15)+'px';
   const metres=scale>1?50:100,bar=body.querySelector('.atlas-scale');bar.style.width=(metres*scale)+'px';bar.textContent=metres+' m';
  }
  function resize(){width=view.clientWidth;height=view.clientHeight;const ratio=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio);fit=Math.min((width-95)/(b.maxX-b.minX),(height-85)/(b.maxZ-b.minZ));if(initialFocus){initialFocus=false;zoom=1;panX=0;panY=22;draw();}else draw();}
  function focusIsland(which){const region=which==='blocky'?W.BLOCKY_BOUNDS:{minX:-175,maxX:175,minZ:-175,maxZ:175};const scale=Math.min((width-135)/(region.maxX-region.minX),(height-150)/(region.maxZ-region.minZ));zoom=clamp(scale/fit,1,7);panX=-((region.minX+region.maxX)/2-(b.minX+b.maxX)/2)*fit*zoom;panY=-((region.minZ+region.maxZ)/2-(b.minZ+b.maxZ)/2)*fit*zoom+28;draw();}
  function changeZoom(factor,px=width/2,py=height/2){const next=clamp(zoom*factor,1,7),r=next/zoom;panX=(panX+width/2-px)*r-(width/2-px);panY=(panY+height/2-py)*r-(height/2-py);zoom=next;draw();}
  view.addEventListener('wheel',e=>{e.preventDefault();const r=view.getBoundingClientRect();changeZoom(e.deltaY<0?1.15:1/1.15,e.clientX-r.left,e.clientY-r.top);},{passive:false});
  view.addEventListener('pointerdown',e=>{if(e.target.closest('.atlas-tools'))return;drag={x:e.clientX,y:e.clientY,panX,panY};moved=false;});
  const move=e=>{if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.hypot(dx,dy)>4)moved=true;if(moved){panX=drag.panX+dx;panY=drag.panY+dy;draw();}};
  const up=()=>{drag=null;setTimeout(()=>{moved=false;},0);};window.addEventListener('pointermove',move);window.addEventListener('pointerup',up);
  body.querySelector('.atlas-tools').addEventListener('click',e=>{const action=e.target.dataset.action;if(action==='blocky'||action==='weird')focusIsland(action);if(action==='in')changeZoom(1.35);if(action==='out')changeZoom(1/1.35);if(action==='fit'){zoom=1;panX=panY=0;draw();}if(action==='locate'){const p=engine.getPosition();zoom=Math.max(zoom,4);panX=-(p.x-(b.minX+b.maxX)/2)*fit*zoom;panY=-(p.z-(b.minZ+b.maxZ)/2)*fit*zoom;draw();}});
  search.addEventListener('input',()=>{query=search.value.trim().toLowerCase();for(const d of districts)cards.get(d.id).hidden=!!query&&!d.name.toLowerCase().includes(query);draw();});
  const travelAt=e=>{if(moved||e.target.closest('button'))return;const r=view.getBoundingClientRect(),x=(e.clientX-r.left-width/2-panX)/(fit*zoom)+(b.minX+b.maxX)/2,z=(e.clientY-r.top-height/2-panY)/(fit*zoom)+(b.minZ+b.maxZ)/2;const target=districts.filter(d=>d.imported?Math.abs(x-d.x)<=d.half&&Math.abs(z-d.z)<=d.half:Math.hypot(x-d.x,z-d.z)<39).sort((a,b)=>Math.hypot(x-a.x,z-a.z)-Math.hypot(x-b.x,z-b.z))[0];if(target)travel(target.id);};
  view.addEventListener('dblclick',travelAt);doubleTap(view,travelAt);
  // WWBlockyMap.overview() is synchronous; the old ready-promise no longer exists.
  // Calling .then() on that missing promise threw before openModal could reveal the map.
  const observer=new ResizeObserver(resize);observer.observe(view);select(chosen);requestAnimationFrame(resize);
  const timer=setInterval(()=>{if(!document.getElementById('modalBackdrop').hidden)draw();},500);
  cleanup=()=>{disposed=true;observer.disconnect();clearInterval(timer);window.removeEventListener('pointermove',move);window.removeEventListener('pointerup',up);};
 }
 return {mount,doubleTap,travel,invalidate:()=>terrainCache.clear(),dispose:()=>cleanup()};
})();
