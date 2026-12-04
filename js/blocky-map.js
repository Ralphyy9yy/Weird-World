/* Travel map for the physically playable Blocky World region. */
window.WWBlockyMap=(()=>{
 let isReady=false;const images=new Map(),ready=Promise.all(WWWorlds.BLOCKY_DISTRICTS.map(d=>new Promise(resolve=>{const image=new Image();images.set(d.id,image);image.onload=image.onerror=resolve;image.src='assets/maps/'+d.id+'.jpg';})));ready.then(()=>isReady=true);
 function overview(){const districts=WWWorlds.BLOCKY_DISTRICTS,b=WWWorlds.BLOCKY_BOUNDS;const canvas=document.createElement('canvas');canvas.width=canvas.height=900;const ctx=canvas.getContext('2d');ctx.fillStyle='#399fb7';ctx.fillRect(0,0,900,900);for(let x=0;x<900;x+=10)for(let z=0;z<900;z+=10)if(WWWorlds.BLOCKY_LAND(b.minX+x+5,b.minZ+z+5)){ctx.fillStyle=WWWorlds.BLOCKY_LAND(b.minX+x+5,b.minZ+z+5,20)?'#739457':'#d8c593';if(b.minX+x>=690&&b.minZ+z>=-110&&((b.minX+x-690)%220<14||(b.minZ+z+110)%220<14))ctx.fillStyle='#d8c593';ctx.fillRect(x,z,10,10);}
  const point=(x,z)=>[(x-b.minX)/(b.maxX-b.minX)*900,(z-b.minZ)/(b.maxZ-b.minZ)*900];
  for(const d of districts){const image=images.get(d.id);if(image?.complete&&image.naturalWidth){const [x,z]=point(d.x-d.half,d.z-d.half);ctx.drawImage(image,x,z,d.half*2,d.half*2);continue;}const sample=BlockyWorldSource(d.sourceId,{map:true,integrated:true}),cell=sample.size*d.scale/sample.resolution;sample.grid.forEach((s,i)=>{if(s.h< -50)return;const [x,z]=point(d.x-d.half+(i%sample.resolution)*cell,d.z-d.half+Math.floor(i/sample.resolution)*cell);ctx.fillStyle=s.wet?'#399fb7':s.color;ctx.fillRect(x,z,cell+1,cell+1);});}
  // Overlay the exact scene for areas currently streamed into gameplay.
  const loaded=new Set(WWEngine.inspectWorld().imported.loaded),actual=loaded.size?WWEngine.captureMap(b):null;
  for(const d of districts.filter(d=>loaded.has(d.id))){const [x,z]=point(d.x-d.half,d.z-d.half),size=d.half*2;ctx.drawImage(actual,x/900*actual.width,z/900*actual.height,size/900*actual.width,size/900*actual.height,x,z,size,size);}
return canvas;}
 function mount(body){
  const districts=WWWorlds.BLOCKY_DISTRICTS,b=WWWorlds.BLOCKY_BOUNDS;
  document.getElementById('modalBox').classList.add('blocky-atlas-modal');
  const intro=document.createElement('p');intro.className='place-purpose';intro.textContent='One large island, with all 14 original areas on shared land. Walk, ride or fly between them. Double-click a place to travel there.';
  const point=(x,z)=>[(x-b.minX)/(b.maxX-b.minX)*900,(z-b.minZ)/(b.maxZ-b.minZ)*900];
  const layout=document.createElement('div');layout.className='blocky-atlas';const view=document.createElement('div');view.className='blocky-atlas-view';const canvas=overview();
  ready.then(()=>{if(view.isConnected)canvas.getContext('2d').drawImage(overview(),0,0);});
  view.append(canvas);const list=document.createElement('div');list.className='blocky-atlas-list';
  for(const d of districts){const pin=document.createElement('button');pin.className='blocky-region-pin';pin.textContent=d.name;const [x,z]=point(d.x,d.z);pin.style.left=x/9+'%';pin.style.top=z/9+'%';pin.onclick=()=>WWEngine.setWaypoint(d.id);pin.ondblclick=()=>WWMap.travel(d.id);WWMap.doubleTap(pin,()=>WWMap.travel(d.id));view.append(pin);const card=document.createElement('article');card.className='blocky-game-card';const name=document.createElement('b');name.textContent=d.name;const rides=document.createElement('small');rides.textContent=d.rides.join(' / ');const go=document.createElement('button');go.textContent='Travel';go.onclick=()=>WWEngine.teleportTo(d.id);card.append(name,rides,go);list.append(card);}
  const you=document.createElement('span');you.className='blocky-you';you.textContent='YOU';const update=()=>{const p=WWEngine.getPosition(),[x,z]=point(p.x,p.z);you.hidden=x<0||x>900||z<0||z>900;you.style.left=x/9+'%';you.style.top=z/9+'%';};view.append(you);update();const timer=setInterval(()=>{if(!view.isConnected)clearInterval(timer);else update();},200);
  layout.append(view,list);const back=document.createElement('button');back.className='place-action';back.textContent='Return to Weird World';back.onclick=()=>WWEngine.teleportTo('hub');body.append(intro,layout,back);
 }
 return {mount,overview,ready,get isReady(){return isReady;}};
})();
