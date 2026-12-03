/* Terrain atlas: actual terrain samples, world coordinates and the playable road graph. */
window.WWMap=(()=>{
 const W=WWWorlds,terrainCache=new Map();let cleanup=()=>{};
 const bounds=()=>W.MAP_BOUNDS;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 function baseMap(){
  if(terrainCache.has('atlas'))return terrainCache.get('atlas');
  const b=bounds(),scale=1.5,c=document.createElement('canvas');c.width=(b.maxX-b.minX)*scale;c.height=(b.maxZ-b.minZ)*scale;
  const x=c.getContext('2d'),at=(wx,wz)=>[(wx-b.minX)*scale,(wz-b.minZ)*scale];
  function patch(wx,wz,size,h,color,shade=0){
   const p=at(wx,wz);x.fillStyle=color;x.fillRect(p[0],p[1],size*scale+.6,size*scale+.6);
   x.fillStyle=shade<0?'rgba(13,31,28,'+Math.min(.42,-shade)+')':'rgba(255,246,211,'+Math.min(.3,shade)+')';x.fillRect(p[0],p[1],size*scale+.6,size*scale+.6);
  }
  // The same five-metre cells used by the central floating terrain.
  for(let z=-160;z<=150;z+=5)for(let wx=-150;wx<=150;wx+=5)if(W.MAP_CORE_SAMPLE(wx,z)){
   const p=at(wx-2.5,z-2.5);x.fillStyle='#173d43';x.fillRect(p[0]+2,p[1]+5,5*scale+1,5*scale+1);
  }
  for(let z=-160;z<=150;z+=5)for(let wx=-150;wx<=150;wx+=5)if(W.MAP_CORE_SAMPLE(wx,z))patch(wx-2.5,z-2.5,5,0,'#8d9d65',Math.sin(wx*.13+z*.1)*.035);
  for(const d of W.DISTRICTS.filter(d=>d.imported)){
   const data=BlockyWorldSource(d.sourceId,{map:true,integrated:true}),n=data.resolution,cell=data.size*d.scale/n;
   const valid=q=>q&&q.h>-60&&!q.wet;
   // A thin coastline and relief shadow distinguish land from open water and void.
   data.grid.forEach((q,i)=>{if(!valid(q))return;const wx=d.x-d.half+(i%n)*cell,wz=d.z-d.half+Math.floor(i/n)*cell,p=at(wx,wz);x.fillStyle='#142f3c90';x.fillRect(p[0]+3,p[1]+5,cell*scale+1,cell*scale+1);});
   data.grid.forEach((q,i)=>{if(!valid(q))return;const ix=i%n,iz=Math.floor(i/n),wx=d.x-d.half+ix*cell,wz=d.z-d.half+iz*cell,left=data.grid[i-1],up=data.grid[i-n];let col=typeof q.color==='number'?'#'+q.color.toString(16).padStart(6,'0'):q.color;
    if(typeof col!=='string'||!col.startsWith('#'))col='#a49f7b';
    const slope=((left?.h??q.h)-q.h)*.027+((up?.h??q.h)-q.h)*.02;
    patch(wx,wz,cell,q.h,col,slope);
    const p=at(wx,wz);if(ix>0&&valid(left)&&q.h>4&&Math.floor(q.h/8)!==Math.floor(left.h/8)){x.strokeStyle='#3b443b35';x.lineWidth=.7;x.beginPath();x.moveTo(p[0],p[1]);x.lineTo(p[0],p[1]+cell*scale);x.stroke();}
    if(!ix||!iz||!valid(left)||!valid(up)){x.fillStyle='#d7d4ad80';x.fillRect(p[0],p[1],cell*scale,.8);}
   });
  }
  // Roads and bridges use the exact route points used by the game, including outer gates.
  for(const route of W.MAP_ROUTES||[]){x.beginPath();route.forEach((p,i)=>{const q=at(p.x,p.z);i?x.lineTo(...q):x.moveTo(...q);});x.lineJoin=x.lineCap='round';x.strokeStyle='#172d39b0';x.lineWidth=5;x.stroke();x.strokeStyle='#d8c598';x.lineWidth=2.4;x.stroke();}
  terrainCache.set('atlas',c);return c;
 }
 function mount(body,engine){
  cleanup();document.getElementById('modalBox').classList.add('atlas-modal');
  body.innerHTML='<div class="atlas-layout"><section class="atlas-main"><div class="atlas-topline"><span>WORLD ATLAS</span><span>22 places to discover</span></div><div class="atlas-viewport"><canvas class="atlas-canvas" aria-label="Shaded terrain map with actual islands, coastlines and local roads"></canvas><div class="atlas-pins"></div><div class="atlas-compass" aria-hidden="true">N<span>&uarr;</span></div><div class="atlas-tools"><button type="button" data-action="in" aria-label="Zoom in">+</button><button type="button" data-action="out" aria-label="Zoom out">&minus;</button><button type="button" data-action="fit" aria-label="Show entire world">Fit</button><button type="button" data-action="locate" aria-label="Center on your position">You</button></div><div class="atlas-scale"></div></div><div class="atlas-legend"><span><i class="land-key"></i>Terrain</span><span><i class="road-key"></i>Local roads</span><span><i class="you-key"></i>You</span><span>Double-click a place to teleport &middot; drag to pan</span></div></section><aside class="atlas-sidebar"><label class="atlas-search-label">Find a place<input class="atlas-search" type="search" placeholder="Search 22 destinations..."></label><div class="atlas-selected"></div><div class="atlas-places" aria-label="World destinations"></div></aside></div>';
  const view=body.querySelector('.atlas-viewport'),canvas=body.querySelector('canvas'),ctx=canvas.getContext('2d'),pins=body.querySelector('.atlas-pins'),list=body.querySelector('.atlas-places'),selectedBox=body.querySelector('.atlas-selected'),search=body.querySelector('input');
  const b=bounds(),map=baseMap(),districts=W.DISTRICTS;let width=0,height=0,zoom=1,panX=0,panY=0,fit=1,chosen=engine.getCurrentRealmId(),query='',drag=null,moved=false,disposed=false;
  const nodes=new Map(),cards=new Map();
  const project=(wx,wz)=>({x:width/2+panX+(wx-(b.minX+b.maxX)/2)*fit*zoom,y:height/2+panY+(wz-(b.minZ+b.maxZ)/2)*fit*zoom});
  const distance=d=>{const p=engine.getPosition();return Math.round(Math.hypot(d.x-p.x,d.z-p.z));};
  function select(id){chosen=id;const d=districts.find(d=>d.id===id);selectedBox.replaceChildren();const tag=document.createElement('small');tag.textContent=d.imported?'BLOCKY WORLD AREA':'VILLAGE ISLES';const title=document.createElement('h3');title.textContent=d.name;const activity=window.WWPlaces?.describe(d.id);const role=document.createElement('b');role.className='atlas-role';role.textContent=activity?'What to do: '+activity.title:'Explore this area';const desc=document.createElement('p');desc.textContent=activity?.text||d.sub;const dist=document.createElement('span');dist.className='atlas-distance';dist.textContent=distance(d)+' m from you';const go=document.createElement('button');go.type='button';go.className='atlas-go';go.textContent='Set destination';go.addEventListener('click',()=>{engine.setWaypoint(d.id);document.getElementById('modalBackdrop').hidden=true;});const travel=document.createElement('button');travel.type='button';travel.className='atlas-go atlas-teleport';travel.textContent='Teleport here';travel.addEventListener('click',()=>engine.teleportTo(d.id));const hint=document.createElement('small');hint.className='atlas-travel-hint';hint.textContent='Or double-click a map label or destination in the list.';selectedBox.append(tag,title,role,desc,dist,travel,go,hint);for(const [key,card]of cards)card.classList.toggle('active',key===id);draw();}
  for(const d of districts){
   const pin=document.createElement('button');pin.type='button';pin.className='atlas-pin map-marker';pin.setAttribute('aria-label',d.name);pin.title=d.name+' - double-click to teleport';const label=document.createElement('span');label.textContent=d.name;pin.append(label);pin.addEventListener('click',()=>{if(!moved)select(d.id);});pin.addEventListener('dblclick',e=>{e.preventDefault();e.stopPropagation();if(!moved)engine.teleportTo(d.id);});pins.append(pin);nodes.set(d.id,pin);
   const card=document.createElement('button');card.type='button';card.className='atlas-place';card.setAttribute('aria-label','Show '+d.name);const name=document.createElement('b');name.textContent=d.name;const sub=document.createElement('small');sub.textContent=(d.imported?'Blocky World':'Village Isles')+' / '+distance(d)+' m';card.append(name,sub);card.addEventListener('click',()=>{select(d.id);const p=project(d.x,d.z);panX+=width/2-p.x;panY+=height/2-p.y;draw();});card.addEventListener('dblclick',e=>{e.preventDefault();engine.teleportTo(d.id);});list.append(card);cards.set(d.id,card);
  }
  const you=document.createElement('div');you.className='atlas-you';you.textContent='YOU';pins.append(you);
  function draw(){
   if(!width||disposed)return;const ratio=Math.min(devicePixelRatio||1,2);ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,width,height);ctx.fillStyle='#294e60';ctx.fillRect(0,0,width,height);
   const corner=project(b.minX,b.minZ),scale=fit*zoom;ctx.imageSmoothingEnabled=true;ctx.drawImage(map,corner.x,corner.y,(b.maxX-b.minX)*scale,(b.maxZ-b.minZ)*scale);
   // Measured grid is part of the map, rather than a decorative road pattern.
   ctx.strokeStyle='#e3ebd812';ctx.lineWidth=1;for(let wx=Math.ceil(b.minX/100)*100;wx<b.maxX;wx+=100){const q=project(wx,0);ctx.beginPath();ctx.moveTo(q.x,0);ctx.lineTo(q.x,height);ctx.stroke();}for(let z=Math.ceil(b.minZ/100)*100;z<b.maxZ;z+=100){const q=project(0,z);ctx.beginPath();ctx.moveTo(0,q.y);ctx.lineTo(width,q.y);ctx.stroke();}
   ctx.font='600 10px Arial';ctx.fillStyle='#d9e9e04a';ctx.textAlign='center';for(const [text,wx,z] of [['THE SKY REACHES',130,-590],['VILLAGE ISLES',-45,-165],['EASTERN SEA',420,290]]){const q=project(wx,z);ctx.fillText(text,q.x,q.y);}
   const playerPoint=project(engine.getPosition().x,engine.getPosition().z);
   const placed=[{x:playerPoint.x-21,y:playerPoint.y-12,w:42,h:24},{x:10,y:10,w:42,h:140},{x:width-45,y:8,w:40,h:60},{x:10,y:height-40,w:80,h:35}],sorted=districts;
   for(const d of districts){const p=project(d.x,d.z);placed.push({x:p.x-9,y:p.y-9,w:18,h:18});}
   for(const d of sorted){const p=project(d.x,d.z),pin=nodes.get(d.id),matches=!query||d.name.toLowerCase().includes(query);pin.hidden=p.x<-15||p.x>width+15||p.y<-15||p.y>height+15;pin.classList.toggle('selected',d.id===chosen);pin.classList.toggle('dimmed',!matches);pin.style.left=p.x+'px';pin.style.top=p.y+'px';if(pin.hidden)continue;
    const label=pin.firstChild,w=Math.min(150,ctx.measureText(d.name).width+14),h=21;let best=null;
    const choices=[];for(const gap of [12,35,60,90])for(const [dx,dy]of [[gap,-10],[-w-gap,-10],[gap,-30],[-w-gap,14],[gap,14],[-w-gap,-30],[0,-gap-20],[0,gap]])choices.push([dx,dy]);
    for(const [dx,dy]of choices){const x=clamp(p.x+dx,8,width-w-8),y=clamp(p.y+dy,8,height-h-8),overlap=placed.reduce((sum,r)=>sum+Math.max(0,Math.min(x+w,r.x+r.w)-Math.max(x,r.x))*Math.max(0,Math.min(y+h,r.y+r.h)-Math.max(y,r.y)),0),score=overlap*20+Math.hypot(x-p.x,y-p.y);if(!best||score<best.score)best={x,y,w,h,score};}
    placed.push(best);label.style.left=(best.x-p.x)+'px';label.style.top=(best.y-p.y)+'px';label.style.width=w+'px';ctx.strokeStyle=d.id===chosen?'#ffe2a0':'#cedbc891';ctx.lineWidth=.8;ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(clamp(p.x,best.x,best.x+w),clamp(p.y,best.y,best.y+h));ctx.stroke();
   }
   const pos=engine.getPosition(),p=project(pos.x,pos.z);you.style.left=clamp(p.x,15,width-15)+'px';you.style.top=clamp(p.y,15,height-15)+'px';
   const metres=scale>1?50:100,bar=body.querySelector('.atlas-scale');bar.style.width=(metres*scale)+'px';bar.textContent=metres+' m';
  }
  function resize(){width=view.clientWidth;height=view.clientHeight;const ratio=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio);fit=Math.min((width-95)/(b.maxX-b.minX),(height-65)/(b.maxZ-b.minZ));draw();}
  function changeZoom(factor,px=width/2,py=height/2){const next=clamp(zoom*factor,1,5),r=next/zoom;panX=(panX+width/2-px)*r-(width/2-px);panY=(panY+height/2-py)*r-(height/2-py);zoom=next;draw();}
  view.addEventListener('wheel',e=>{e.preventDefault();const r=view.getBoundingClientRect();changeZoom(e.deltaY<0?1.15:1/1.15,e.clientX-r.left,e.clientY-r.top);},{passive:false});
  view.addEventListener('pointerdown',e=>{if(e.target.closest('.atlas-tools'))return;drag={x:e.clientX,y:e.clientY,panX,panY};moved=false;});
  const move=e=>{if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.hypot(dx,dy)>4)moved=true;if(moved){panX=drag.panX+dx;panY=drag.panY+dy;draw();}};
  const up=()=>{drag=null;setTimeout(()=>{moved=false;},0);};window.addEventListener('pointermove',move);window.addEventListener('pointerup',up);
  body.querySelector('.atlas-tools').addEventListener('click',e=>{const action=e.target.dataset.action;if(action==='in')changeZoom(1.35);if(action==='out')changeZoom(1/1.35);if(action==='fit'){zoom=1;panX=panY=0;draw();}if(action==='locate'){const p=engine.getPosition();zoom=Math.max(zoom,2.2);panX=-(p.x-(b.minX+b.maxX)/2)*fit*zoom;panY=-(p.z-(b.minZ+b.maxZ)/2)*fit*zoom;draw();}});
  search.addEventListener('input',()=>{query=search.value.trim().toLowerCase();for(const d of districts)cards.get(d.id).hidden=!!query&&!d.name.toLowerCase().includes(query);draw();});
  const observer=new ResizeObserver(resize);observer.observe(view);select(chosen);requestAnimationFrame(resize);
  const timer=setInterval(()=>{if(!document.getElementById('modalBackdrop').hidden)draw();},500);
  cleanup=()=>{disposed=true;observer.disconnect();clearInterval(timer);window.removeEventListener('pointermove',move);window.removeEventListener('pointerup',up);};
 }
 return {mount,dispose:()=>cleanup()};
})();
