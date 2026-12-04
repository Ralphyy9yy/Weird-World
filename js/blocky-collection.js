/* The original fourteen levels live in their own collection, outside the Weird World map. */
window.WWCollection=(()=>{
 const W=WWWorlds,E=WWEntities,UI=WWUI,base=W.buildRealm;
 function show(){
  UI.openModal('Blocky World Collection',body=>{
   document.getElementById('modalBox').classList.add('collection-modal');
   const intro=document.createElement('p');intro.className='place-purpose';intro.textContent='Your 14 original Blocky World areas. Choose one to visit. The main map stays focused on Weird World games.';body.append(intro);
   const back=document.createElement('button');back.type='button';back.className='place-action';back.textContent='Return to Weird World village';back.onclick=()=>{WWAdventures.stop();WWEngine.teleportTo('hub');};body.append(back);
   const launch=document.createElement('button');launch.type='button';launch.className='place-action collection-launch';launch.textContent='Play Blocky World - choose from all 14 worlds';launch.onclick=()=>openOriginal();body.append(launch);
   const note=document.createElement('p');note.className='place-help';note.textContent='The collection includes a swim-to-shore fix. Your untouched original is also available from its own link.';body.append(note);
  });
 }
 function openOriginal(){
  const wasMuted=WWAudio.isMuted();WWAudio.setMuted(true);
  UI.openModal('Blocky World / 14 worlds',body=>{
   document.getElementById('modalBox').classList.add('collection-modal','collection-player');
   const toolbar=document.createElement('div');toolbar.className='collection-toolbar';const back=document.createElement('button');back.type='button';back.className='place-action';back.textContent='Back to collection';back.onclick=show;const tab=document.createElement('a');tab.href='assets/blocky-world-playable.html';tab.target='_blank';tab.rel='noopener';tab.textContent='Open full page';const untouched=document.createElement('a');untouched.href='assets/original-blocky-world.html';untouched.target='_blank';untouched.rel='noopener';untouched.textContent='Untouched original';const hint=document.createElement('small');hint.textContent='Swim toward a low edge + Space to climb out. Esc releases the mouse.';toolbar.append(back,hint,tab,untouched);body.append(toolbar);
   const frame=document.createElement('iframe');frame.className='original-blocky-frame';frame.title='Blocky World - fourteen worlds with shore climbing';frame.src='assets/blocky-world-playable.html';frame.allow='autoplay; fullscreen';frame.allowFullscreen=true;body.append(frame);
   const observer=new MutationObserver(()=>{if(document.getElementById('modalBackdrop').hidden||!frame.isConnected){observer.disconnect();frame.remove();document.getElementById('modalBox').classList.remove('collection-player');WWAudio.setMuted(wasMuted);}});
   observer.observe(document.getElementById('modalBackdrop'),{attributes:true,attributeFilter:['hidden']});observer.observe(body,{childList:true});
  });
 }
 W.buildRealm=()=>{
  const w=base(),g=new THREE.Group();g.name='Blocky World Collection desk';g.position.set(9,0,29);
  // A physical village kiosk rather than floating destination labels.
  g.add(E.box(2.8,1.2,1.5,'#775638',0,.6,0));g.add(E.box(3,.16,1.65,'#c4a366',0,1.28,0));
  for(const x of [-1.2,1.2])g.add(E.box(.14,2.8,.14,'#775638',x,1.4,-.55));
  const c=document.createElement('canvas');c.width=768;c.height=176;const ctx=c.getContext('2d');ctx.fillStyle='#214e49';ctx.fillRect(0,0,768,176);ctx.strokeStyle='#d6bd78';ctx.lineWidth=12;ctx.strokeRect(6,6,756,164);ctx.fillStyle='#ffdf8c';ctx.textAlign='center';ctx.font='bold 44px Arial';ctx.fillText('BLOCKY WORLD',384,77);ctx.font='28px Arial';ctx.fillStyle='#e8ead6';ctx.fillText('COLLECTION / 14 ORIGINAL AREAS',384,127);
  const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;const sign=new THREE.Mesh(new THREE.PlaneGeometry(2.8,.64),new THREE.MeshBasicMaterial({map:t,side:THREE.DoubleSide}));sign.position.set(0,2.45,-.54);g.add(sign);w.group.add(g);
  w.interactables.push({x:9,y:0,z:30.5,r:3,service:true,label:'Open Blocky World Collection',onUse:show});
  return w;
 };
 return {show,openOriginal};
})();
