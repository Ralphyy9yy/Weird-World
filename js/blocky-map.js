/* Travel map for the physically playable Blocky World region. */
window.WWBlockyMap=(()=>{
 function overview(){const b=WWWorlds.BLOCKY_BOUNDS;const canvas=document.createElement('canvas');canvas.width=canvas.height=900;const ctx=canvas.getContext('2d');for(let x=0;x<900;x+=10)for(let z=0;z<900;z+=10)if(WWWorlds.BLOCKY_LAND(b.minX+x+5,b.minZ+z+5)){ctx.fillStyle=WWWorlds.BLOCKY_LAND(b.minX+x+5,b.minZ+z+5,20)?'#739457':'#d8c593';if(b.minX+x>=690&&b.minZ+z>=-110&&((b.minX+x-690)%220<14||(b.minZ+z+110)%220<14))ctx.fillStyle='#d8c593';ctx.fillRect(x,z,10,10);}return canvas;}
 function mount(body){
  const districts=WWWorlds.BLOCKY_DISTRICTS,b=WWWorlds.BLOCKY_BOUNDS;
  document.getElementById('modalBox').classList.add('blocky-atlas-modal');
  const intro=document.createElement('p');intro.className='place-purpose';intro.textContent='One large island, with all 14 original areas on shared land. Walk, ride or fly between them. Double-click a place to travel there.';
  const point=(x,z)=>[(x-b.minX)/(b.maxX-b.minX)*900,(z-b.minZ)/(b.maxZ-b.minZ)*900];
  const layout=document.createElement('div');layout.className='blocky-atlas';const view=document.createElement('div');view.className='blocky-atlas-view';const canvas=overview();
  view.append(canvas);const list=document.createElement('div');list.className='blocky-atlas-list';
  for(const d of districts){const pin=document.createElement('button');pin.className='blocky-region-pin';pin.textContent=d.name;const [x,z]=point(d.x,d.z);pin.style.left=x/9+'%';pin.style.top=z/9+'%';pin.onclick=()=>WWEngine.setWaypoint(d.id);pin.ondblclick=()=>WWMap.travel(d.id);WWMap.doubleTap(pin,()=>WWMap.travel(d.id));view.append(pin);const card=document.createElement('article');card.className='blocky-game-card';const name=document.createElement('b');name.textContent=d.name;const rides=document.createElement('small');rides.textContent=d.rides.join(' / ');const go=document.createElement('button');go.textContent='Travel';go.onclick=()=>WWEngine.teleportTo(d.id);card.append(name,rides,go);list.append(card);}
  const you=document.createElement('span');you.className='blocky-you';you.textContent='YOU';const update=()=>{const p=WWEngine.getPosition(),[x,z]=point(p.x,p.z);you.hidden=x<0||x>900||z<0||z>900;you.style.left=x/9+'%';you.style.top=z/9+'%';};view.append(you);update();const timer=setInterval(()=>{if(!view.isConnected)clearInterval(timer);else update();},200);
  layout.append(view,list);const back=document.createElement('button');back.className='place-action';back.textContent='Return to Weird World';back.onclick=()=>WWEngine.teleportTo('hub');body.append(intro,layout,back);
 }
 return {mount,overview};
})();
