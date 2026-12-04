/* Terrain atlas: actual terrain samples, world coordinates and the playable road graph. */
window.WWMap=(()=>{
 const W=WWWorlds,terrainCache=new Map();let cleanup=()=>{},lastTravel={id:null,time:0};
 function travel(id){const now=performance.now();if(lastTravel.id===id&&now-lastTravel.time<600)return;lastTravel={id,time:now};WWEngine.teleportTo(id);}
 function doubleTap(element,action,single=null){let previous=null,start=null,timer=null;element.addEventListener('pointerdown',e=>{if(e.pointerType==='touch')start={x:e.clientX,y:e.clientY};});element.addEventListener('pointerup',e=>{if(e.pointerType!=='touch')return;if(start&&Math.hypot(e.clientX-start.x,e.clientY-start.y)>8){previous=null;return;}const now=performance.now();if(previous&&now-previous.time<400&&Math.hypot(e.clientX-previous.x,e.clientY-previous.y)<24){previous=null;clearTimeout(timer);e.preventDefault();action(e);}else{previous={time:now,x:e.clientX,y:e.clientY};clearTimeout(timer);if(single)timer=setTimeout(()=>{if(element.isConnected)single();},420);}});}
 const bounds=()=>({minX:-500,maxX:1680,minZ:-460,maxZ:860});
 const names={hub:'Dragon Skylands',town:'Village Plaza',toast:'Toast Valley',library:'Living Library',sea:'Umbrella Sea',gravity:'Gravity Flip Town',space:'Space Laundromat',storm:'Storm Orchard',blocky:'Blocky World Island'};
 const mapDistricts=()=>W.DISTRICTS.filter(d=>d.id!=='blocky').map(d=>({...d,name:names[d.id]||d.name}));
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 function baseMap(engine){
  if(!terrainCache.has('atlas')){
   const b=bounds(),canvas=document.createElement('canvas');canvas.width=2048;canvas.height=1152;const ctx=canvas.getContext('2d');
   const paint=(image,area)=>ctx.drawImage(image,(area.minX-b.minX)/(b.maxX-b.minX)*canvas.width,(area.minZ-b.minZ)/(b.maxZ-b.minZ)*canvas.height,(area.maxX-area.minX)/(b.maxX-b.minX)*canvas.width,(area.maxZ-area.minZ)/(b.maxZ-b.minZ)*canvas.height);
   const local={minX:-450,maxX:450,minZ:-400,maxZ:400},weirdMap=engine.captureMap(local),weirdCtx=weirdMap.getContext('2d'),pixels=weirdCtx.getImageData(0,0,weirdMap.width,weirdMap.height),water=[pixels.data[0],pixels.data[1],pixels.data[2]];
   for(let i=0;i<pixels.data.length;i+=4)if(Math.abs(pixels.data[i]-water[0])<=1&&Math.abs(pixels.data[i+1]-water[1])<=1&&Math.abs(pixels.data[i+2]-water[2])<=1)pixels.data[i+3]=0;
   weirdCtx.putImageData(pixels,0,0);ctx.fillStyle='#91c7ce';ctx.fillRect(0,0,canvas.width,canvas.height);paint(weirdMap,local);paint(WWBlockyMap.overview(),W.BLOCKY_BOUNDS);
   const point=(x,z)=>[(x-b.minX)/(b.maxX-b.minX)*canvas.width,(z-b.minZ)/(b.maxZ-b.minZ)*canvas.height];
   const link=W.WORLD_LAND_LINK;
   const fillLink=(inset,color)=>{
    ctx.beginPath();
    for(let x=link.start;x<=link.end;x+=8){const p=point(x,link.centerZ(x)-link.halfWidth(x)+inset);if(x===link.start)ctx.moveTo(p[0],p[1]);else ctx.lineTo(p[0],p[1]);}
    for(let x=link.end;x>=link.start;x-=8){const p=point(x,link.centerZ(x)+link.halfWidth(x)-inset);ctx.lineTo(p[0],p[1]);}
    ctx.closePath();ctx.fillStyle=color;ctx.fill();
   };
   fillLink(0,'#d8c593');fillLink(20,'#739457');
   ctx.lineCap='round';ctx.lineWidth=12/(b.maxX-b.minX)*canvas.width;ctx.strokeStyle='#b9b99d';ctx.beginPath();
   for(let x=link.start;x<=link.end;x+=8){const p=point(x,link.centerZ(x));if(x===link.start)ctx.moveTo(p[0],p[1]);else ctx.lineTo(p[0],p[1]);}
   ctx.stroke();
   terrainCache.set('atlas',canvas);
  }
  return terrainCache.get('atlas');
 }
 function mount(body,engine){
  cleanup();document.getElementById('modalBox').classList.add('atlas-modal');
  body.innerHTML='<div class="atlas-layout"><section class="atlas-main"><div class="atlas-topline"><span>WEIRD WORLD / GAME MAP</span><span>8 Weird World places</span></div><div class="atlas-viewport"><canvas class="atlas-canvas" aria-label="Overhead render of the actual playable 3D world"></canvas><div class="atlas-pins"></div><div class="atlas-compass" aria-hidden="true">N<span>&uarr;</span></div><div class="atlas-tools"><button type="button" data-action="in" aria-label="Zoom in">+</button><button type="button" data-action="out" aria-label="Zoom out">&minus;</button><button type="button" data-action="fit" aria-label="Show entire world">Fit</button><button type="button" data-action="locate" aria-label="Center on your position">You</button></div><div class="atlas-scale"></div></div><div class="atlas-legend"><span><i class="land-key"></i>Actual game world</span><span><i class="road-key"></i>Buildings & roads</span><span><i class="you-key"></i>You</span><span>Double-click / double-tap a place to teleport &middot; drag to pan</span></div></section><aside class="atlas-sidebar"><label class="atlas-search-label">Find a place<input class="atlas-search" type="search" placeholder="Search Weird World..."></label><div class="atlas-selected"></div><div class="atlas-places" aria-label="World destinations"></div></aside></div>';
  body.querySelector('.atlas-topline span:last-child').textContent='One big world / 22 places';
  const view=body.querySelector('.atlas-viewport'),canvas=body.querySelector('canvas'),ctx=canvas.getContext('2d'),pins=body.querySelector('.atlas-pins'),list=body.querySelector('.atlas-places'),selectedBox=body.querySelector('.atlas-selected'),search=body.querySelector('input');
  const b=bounds();let map=baseMap(engine);const districts=mapDistricts();let width=0,height=0,zoom=1,panX=0,panY=0,fit=1,chosen=mapDistricts().some(d=>d.id===engine.getCurrentRealmId())?engine.getCurrentRealmId():engine.getCurrentRealmId().startsWith('bw-')?'blocky':'hub',query='',drag=null,moved=false,disposed=false;
  const nodes=new Map(),cards=new Map();
  const project=(wx,wz)=>({x:width/2+panX+(wx-(b.minX+b.maxX)/2)*fit*zoom,y:height/2+panY+(wz-(b.minZ+b.maxZ)/2)*fit*zoom});
  const distance=d=>{const p=engine.getPosition();return Math.round(Math.hypot(d.x-p.x,d.z-p.z));};
  function select(id){chosen=id;const d=districts.find(d=>d.id===id);selectedBox.replaceChildren();const tag=document.createElement('small');tag.textContent=d.imported?'BLOCKY WORLD':'WEIRD WORLD';const title=document.createElement('h3');title.textContent=d.name;const activity=window.WWPlaces?.describe(d.id);const role=document.createElement('b');role.className='atlas-role';role.textContent=activity?'What to do: '+activity.title:'Explore this area';const desc=document.createElement('p');desc.textContent=activity?.text||d.sub;const dist=document.createElement('span');dist.className='atlas-distance';dist.textContent=distance(d)+' m from you';const go=document.createElement('button');go.type='button';go.className='atlas-go';go.textContent='Set destination';go.addEventListener('click',()=>{engine.setWaypoint(d.id);document.getElementById('modalBackdrop').hidden=true;});const travel=document.createElement('button');travel.type='button';travel.className='atlas-go atlas-teleport';travel.textContent='Teleport here';travel.addEventListener('click',()=>travel(d.id));const hint=document.createElement('small');hint.className='atlas-travel-hint';hint.textContent='Or double-click a map label or destination in the list.';const preview=document.createElement('img');preview.className='atlas-preview';preview.src=d.imported?'assets/maps/'+d.id+'.jpg':'assets/previews/'+d.id+'.jpg';preview.alt='Actual in-game view of '+d.name;const caption=document.createElement('small');caption.className='atlas-preview-caption';caption.textContent='ACTUAL IN-GAME VIEW';selectedBox.append(tag,title,preview,caption,role,desc,dist);for(const game of window.WWAdventures?.forDistrict(d.id)||[]){const play=document.createElement('button');play.type='button';play.className='atlas-go';play.textContent='Play '+game.title;play.onclick=()=>WWAdventures.start(game.id);selectedBox.append(play);}selectedBox.append(travel,go,hint);for(const [key,card]of cards)card.classList.toggle('active',key===id);draw();}
  for(const d of districts){
   const pin=document.createElement('button');pin.type='button';pin.className='atlas-pin map-marker';pin.dataset.district=d.id;pin.setAttribute('aria-label',d.name+(d.imported?' / Blocky World':''));pin.title=d.name+' - double-click to teleport';const label=document.createElement('span');label.textContent=d.name;pin.append(label);pin.addEventListener('click',e=>{if(e.pointerType!=='touch'&&!moved)select(d.id);});pin.addEventListener('dblclick',e=>{e.preventDefault();e.stopPropagation();if(!moved)travel(d.id);});doubleTap(pin,()=>{if(!moved)travel(d.id);},()=>select(d.id));pins.append(pin);nodes.set(d.id,pin);
   const card=document.createElement('button');card.type='button';card.className='atlas-place';card.dataset.district=d.id;card.setAttribute('aria-label','Show '+d.name+(d.imported?' / Blocky World':''));const name=document.createElement('b');name.textContent=d.name;const sub=document.createElement('small');sub.textContent=(d.imported?'Blocky World':'Weird World')+' / '+distance(d)+' m';card.append(name,sub);card.addEventListener('click',e=>{if(e.pointerType==='touch')return;select(d.id);const p=project(d.x,d.z);panX+=width/2-p.x;panY+=height/2-p.y;draw();});card.addEventListener('dblclick',e=>{e.preventDefault();travel(d.id);});doubleTap(card,()=>{if(!moved)travel(d.id);},()=>{select(d.id);const p=project(d.x,d.z);panX+=width/2-p.x;panY+=height/2-p.y;draw();});list.append(card);cards.set(d.id,card);
  }
  const you=document.createElement('div');you.className='atlas-you';you.textContent='YOU';you.setAttribute('aria-label','Your live location');pins.append(you);
  function draw(){
   if(!width||disposed)return;const ratio=Math.min(devicePixelRatio||1,2);ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,width,height);ctx.fillStyle='#294e60';ctx.fillRect(0,0,width,height);
   const corner=project(b.minX,b.minZ),scale=fit*zoom;ctx.imageSmoothingEnabled=true;ctx.drawImage(map,corner.x,corner.y,(b.maxX-b.minX)*scale,(b.maxZ-b.minZ)*scale);
   // Measured grid is part of the map, rather than a decorative road pattern.
   ctx.strokeStyle='#e3ebd812';ctx.lineWidth=1;for(let wx=Math.ceil(b.minX/100)*100;wx<b.maxX;wx+=100){const q=project(wx,0);ctx.beginPath();ctx.moveTo(q.x,0);ctx.lineTo(q.x,height);ctx.stroke();}for(let z=Math.ceil(b.minZ/100)*100;z<b.maxZ;z+=100){const q=project(0,z);ctx.beginPath();ctx.moveTo(0,q.y);ctx.lineTo(width,q.y);ctx.stroke();}
   ctx.font='700 11px Arial';ctx.fillStyle='#eaf2e1b8';ctx.textAlign='center';
   for(const [text,wx,z] of [['WEIRD WORLD',0,-152],['BLOCKY WORLD / 14 AREAS',1130,-100],['ONE BIG WORLD',490,100]]){const q=project(wx,z);ctx.fillText(text,q.x,q.y);}
   const playerPoint=project(engine.getPosition().x,engine.getPosition().z);
   const placed=[{x:playerPoint.x-21,y:playerPoint.y-12,w:42,h:24},{x:10,y:10,w:42,h:140},{x:width-45,y:8,w:40,h:60},{x:10,y:height-40,w:80,h:35}],sorted=districts;
   for(const d of districts){const p=project(d.x,d.z);placed.push({x:p.x-9,y:p.y-9,w:18,h:18});}
   for(const d of sorted){const p=project(d.x,d.z),pin=nodes.get(d.id),matches=!query||d.name.toLowerCase().includes(query);pin.hidden=p.x<-15||p.x>width+15||p.y<-15||p.y>height+15;pin.classList.toggle('selected',d.id===chosen);pin.classList.toggle('dimmed',!matches);pin.style.left=p.x+'px';pin.style.top=p.y+'px';if(pin.hidden)continue;
    const label=pin.firstChild;label.hidden=(zoom<2.5&&!d.imported&&d.id!=='hub')||(width<450&&zoom<2&&d.imported);label.textContent=d.id==='hub'&&zoom<2.5?'Weird World':d.name;if(label.hidden)continue;const w=Math.min(zoom<2.5?100:150,ctx.measureText(d.name).width+14),h=21;let best=null;
    const choices=[];for(const gap of [12,35,60,90])for(const [dx,dy]of [[gap,-10],[-w-gap,-10],[gap,-30],[-w-gap,14],[gap,14],[-w-gap,-30],[0,-gap-20],[0,gap]])choices.push([dx,dy]);
    for(const [dx,dy]of choices){const x=clamp(p.x+dx,8,width-w-8),y=clamp(p.y+dy,8,height-h-8),overlap=placed.reduce((sum,r)=>sum+Math.max(0,Math.min(x+w,r.x+r.w)-Math.max(x,r.x))*Math.max(0,Math.min(y+h,r.y+r.h)-Math.max(y,r.y)),0),score=overlap*20+Math.hypot(x-p.x,y-p.y);if(!best||score<best.score)best={x,y,w,h,score};}
    placed.push(best);label.style.left=(best.x-p.x)+'px';label.style.top=(best.y-p.y)+'px';label.style.width=w+'px';ctx.strokeStyle=d.id===chosen?'#ffe2a0':'#cedbc891';ctx.lineWidth=.8;ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(clamp(p.x,best.x,best.x+w),clamp(p.y,best.y,best.y+h));ctx.stroke();
   }
   const pos=engine.getPosition(),p=project(pos.x,pos.z);you.hidden=pos.x<b.minX||pos.x>b.maxX||pos.z<b.minZ||pos.z>b.maxZ;you.title=engine.getCurrentRealmName()+' / '+Math.round(pos.x)+', '+Math.round(pos.z);you.dataset.heading=String(engine.networkState().ry);you.style.setProperty('--heading',engine.networkState().ry+'rad');you.style.left=clamp(p.x,15,width-15)+'px';you.style.top=clamp(p.y,15,height-15)+'px';
   const metres=scale>1?50:100,bar=body.querySelector('.atlas-scale');bar.style.width=(metres*scale)+'px';bar.textContent=metres+' m';
  }
  function resize(){width=view.clientWidth;height=view.clientHeight;const ratio=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio);fit=Math.min((width-95)/(b.maxX-b.minX),(height-65)/(b.maxZ-b.minZ));draw();}
  function changeZoom(factor,px=width/2,py=height/2){const next=clamp(zoom*factor,1,5),r=next/zoom;panX=(panX+width/2-px)*r-(width/2-px);panY=(panY+height/2-py)*r-(height/2-py);zoom=next;draw();}
  view.addEventListener('wheel',e=>{e.preventDefault();const r=view.getBoundingClientRect();changeZoom(e.deltaY<0?1.15:1/1.15,e.clientX-r.left,e.clientY-r.top);},{passive:false});
  view.addEventListener('pointerdown',e=>{if(e.target.closest('.atlas-tools'))return;drag={x:e.clientX,y:e.clientY,panX,panY};moved=false;});
  const move=e=>{if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.hypot(dx,dy)>4)moved=true;if(moved){panX=drag.panX+dx;panY=drag.panY+dy;draw();}};
  const up=()=>{drag=null;setTimeout(()=>{moved=false;},0);};window.addEventListener('pointermove',move);window.addEventListener('pointerup',up);
  body.querySelector('.atlas-tools').addEventListener('click',e=>{const action=e.target.dataset.action;if(action==='in')changeZoom(1.35);if(action==='out')changeZoom(1/1.35);if(action==='fit'){zoom=1;panX=panY=0;draw();}if(action==='locate'){const p=engine.getPosition();zoom=Math.max(zoom,4);panX=-(p.x-(b.minX+b.maxX)/2)*fit*zoom;panY=-(p.z-(b.minZ+b.maxZ)/2)*fit*zoom;draw();}});
  search.addEventListener('input',()=>{query=search.value.trim().toLowerCase();for(const d of districts)cards.get(d.id).hidden=!!query&&!d.name.toLowerCase().includes(query);draw();});
  const travelAt=e=>{if(moved||e.target.closest('button'))return;const r=view.getBoundingClientRect(),x=(e.clientX-r.left-width/2-panX)/(fit*zoom)+(b.minX+b.maxX)/2,z=(e.clientY-r.top-height/2-panY)/(fit*zoom)+(b.minZ+b.maxZ)/2;const target=districts.filter(d=>d.imported?Math.abs(x-d.x)<=d.half&&Math.abs(z-d.z)<=d.half:Math.hypot(x-d.x,z-d.z)<39).sort((a,b)=>Math.hypot(x-a.x,z-a.z)-Math.hypot(x-b.x,z-b.z))[0];if(target)travel(target.id);};
  view.addEventListener('dblclick',travelAt);doubleTap(view,travelAt);
  const observer=new ResizeObserver(resize);observer.observe(view);select(chosen);requestAnimationFrame(resize);
  const timer=setInterval(()=>{if(!document.getElementById('modalBackdrop').hidden)draw();},500);
  cleanup=()=>{disposed=true;observer.disconnect();clearInterval(timer);window.removeEventListener('pointermove',move);window.removeEventListener('pointerup',up);};
 }
 return {mount,doubleTap,travel,invalidate:()=>terrainCache.clear(),dispose:()=>cleanup()};
})();
