/* Playable picture-inspired adventures, shared by visitor signs and the adventure journal. */
window.WWAdventures=(()=>{
 const UI=WWUI,E=WWEntities,W=WWWorlds,base=W.buildRealm;
 const games=[
  {id:'dragon',district:'hub',title:'Dragon Sky Trail',tag:'FLY + EXPLORE',type:'dragon',reward:220,color:0x63dfd5,desc:'Ride your dragon through eight glowing sky gates above the village.',help:'W speed, S brake, A/D turn. Space climbs, C descends. Fly through the gold gate.',start:[-9,0,12],points:[[-9,9,2],[-9,15,-14],[9,21,-27],[28,25,-12],[31,22,12],[17,17,28],[-4,12,30],[-14,8,16]],radius:4},
  {id:'toast',district:'toast',title:'Toast & Jam Dash',tag:'RIDE FLYING TOAST',type:'toast',reward:180,color:0xf5bd53,desc:'Launch on a slice of toast and weave through the butter-yellow gates around the giant toaster.',help:'WASD/arrows steer relative to the camera. Space rises, C descends. Follow the gold gate.',start:[85,.2,10],points:[[85,7,0],[76,12,-8],[65,15,-17],[76,17,-29],[98,14,-23],[105,10,-6],[99,6,12],[85,4,16]],radius:3.8},
  {id:'books',district:'library',title:'The Golden Chapter',tag:'JUMP BETWEEN BOOKS',reward:240,color:0xc69cf5,desc:'Climb eight floating books to recover the Golden Chapter from the smiling library.',help:'On foot only. WASD moves; Space jumps. Land on the next golden book marker. Retry if you fall.',start:[-89,0,-79],points:Array.from({length:8},(_,i)=>[-89+i*1.4,1.2+i*1.15,-81-i*2.2]),radius:1.55},
  {id:'gravity',district:'gravity',title:'Upside-down Post',tag:'FLIP GRAVITY + COLLECT',reward:200,color:0xf18ec7,desc:'Press the giant red gravity button, then collect five lost letters beneath the upside-down village.',help:'Walk to the red button and press E to flip gravity. Walk across the ceiling to each gold letter.',start:[0,0,87],points:[[-7,19.5,89],[-11,19.5,82],[0,19.5,76],[11,19.5,83],[6,19.5,94]],radius:2.1}
 ];
 let world,run=null,last=null,engine=null,clock=0;const courses=new Map();
 const saved=UI.state.places;if(!saved.adventures||typeof saved.adventures!=='object')saved.adventures={};
 function node(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text)n.textContent=text;return n;}
 function close(){document.getElementById('modalBackdrop').hidden=true;document.getElementById('modalBox').classList.remove('adventure-modal');}
 function show(){
  UI.openModal('Choose your next weird adventure',body=>{
   document.getElementById('modalBox').classList.add('adventure-modal');
   const intro=node('div','adventure-intro');intro.append(node('small','','WEIRD WORLD / ADVENTURE JOURNAL'),node('h2','','Small hero. Very strange world.'),node('p','','Four playable adventures inspired by the floating islands, dragons, toast and storybook worlds.'));body.append(intro);const collection=node('button','collection-feature');collection.type='button';collection.setAttribute('aria-label','Play Blocky World - 14 original worlds');const art=node('span','collection-feature-art');art.setAttribute('aria-hidden','true');for(let i=0;i<3;i++)art.append(node('i'));const copy=node('span','collection-feature-copy');copy.append(node('small','','THE ORIGINAL COLLECTION'),node('strong','','Blocky World'),node('span','','14 worlds. Trains, dragons, flying toast and more.'));const cta=node('span','collection-feature-cta','Play 14 Worlds');collection.append(art,copy,cta);collection.onclick=()=>WWCollection.openOriginal();body.append(collection);
   const grid=node('div','adventure-grid');body.append(grid);
   for(const g of games){const card=node('article','adventure-card '+g.id),art=node('div','adventure-art');art.setAttribute('aria-hidden','true');art.append(node('span','',g.id==='dragon'?'SKY TRAIL':g.id==='toast'?'BUTTER RUN':g.id==='books'?'GOLDEN CHAPTER':'THIS WAY UP?'));card.append(art);const content=node('div','adventure-content');content.append(node('small','',g.tag),node('h3','',g.title),node('p','',g.desc));const record=saved.adventures[g.id];content.append(node('div','adventure-meta',record?'Completed / best '+record.best.toFixed(1)+'s':g.points.length+' checkpoints / '+g.reward+' credits'));const b=node('button','place-action',record?'Play again':'Start adventure');b.onclick=()=>start(g.id);content.append(b);card.append(content);grid.append(card);}
  });
 }
 function start(id){const g=games.find(g=>g.id===id);if(!g||!window.WWEngine)return false;engine=WWEngine;if(!engine.beginAdventure(g.district,g.type,g.start))return false;close();if(run)courses.get(run.game.id).visible=false;run={game:g,index:0,time:0};last=null;courses.get(id).visible=true;refreshMarkers();UI.showBanner(g.title,g.help);return true;}
 function refreshMarkers(){if(!run)return;courses.get(run.game.id).children.forEach((m,i)=>{m.visible=i>=run.index;m.material.color.setHex(i===run.index?0xffd56c:run.game.color);m.material.opacity=i===run.index?1:.3;});}
 function stop(){if(run)courses.get(run.game.id).visible=false;run=null;last=null;document.getElementById('adventureHUD').hidden=true;}
 function install(w){world=w;courses.clear();for(const g of games){const group=new THREE.Group();group.visible=false;w.group.add(group);courses.set(g.id,group);
  g.points.forEach((p,i)=>{const mat=new THREE.MeshBasicMaterial({color:g.color,transparent:true,opacity:.4,toneMapped:false,depthWrite:false});let geometry;
   if(g.type)geometry=new THREE.TorusGeometry(g.radius,.16,4,16);else geometry=new THREE.OctahedronGeometry(g.id==='books'?.48:.65,0);
   const m=new THREE.Mesh(geometry,mat);m.position.set(p[0],p[1]+(g.id==='gravity'?-.8:1),p[2]);if(g.type){const prev=i?g.points[i-1]:g.start;m.lookAt(prev[0],prev[1]+1,prev[2]);}group.add(m);
  });
 }
 if(!document.getElementById('adventureButton')){const b=node('button','','Adventures');b.id='adventureButton';b.onclick=show;document.body.append(b);const hud=node('div','');hud.id='adventureHUD';hud.hidden=true;hud.append(node('strong','adventure-title'),node('span','adventure-goal'),node('small','adventure-controls'));const progress=node('progress');progress.max=1;hud.append(progress);const actions=node('div','adventure-actions');for(const [label,fn]of [['Retry',()=>run&&start(run.game.id)],['Leave activity',()=>{engine?.resetAdventureGravity();stop();}]]){const b=node('button','',label);b.onclick=fn;actions.append(b);}hud.append(actions);document.body.append(hud);}
 return w;}
 W.buildRealm=()=>install(base());
 function update(p,dt){clock+=dt;if(!run)return;const g=run.game;run.time+=dt;const target=g.points[run.index],rightRide=g.type?p.mount?.type===g.type:!p.mount;
 const gravityReady=g.id!=='gravity'||p.gravityDir<0;
 const point={x:p.x,y:p.y,z:p.z};let distance=Math.hypot(p.x-target[0],p.y-target[1],p.z-target[2]);
 if(last&&g.type){const dx=point.x-last.x,dy=point.y-last.y,dz=point.z-last.z,l=dx*dx+dy*dy+dz*dz;if(l>0&&l<225){const t=Math.max(0,Math.min(1,((target[0]-last.x)*dx+(target[1]-last.y)*dy+(target[2]-last.z)*dz)/l));distance=Math.min(distance,Math.hypot(last.x+dx*t-target[0],last.y+dy*t-target[1],last.z+dz*t-target[2]));}}
 last=point;
 if(rightRide&&gravityReady&&distance<g.radius&&(g.type||(p.onGround&&(g.id!=='books'||Math.abs(p.y-target[1])<.4)))){
  WWAudio.sfx.click();run.index++;refreshMarkers();
  if(run.index===g.points.length){const time=run.time,old=saved.adventures[g.id];saved.adventures[g.id]={best:Math.min(old?.best??Infinity,time),plays:(old?.plays||0)+1};if(!old){UI.state.inventory.push({icon:'*',name:g.title+' Badge',desc:'Completed all '+g.points.length+' checkpoints.'});UI.addWallet(g.reward,'Adventure complete');}UI.saveProgress();engine?.resetAdventureGravity();stop();UI.showBanner('ADVENTURE COMPLETE',g.title+' / '+time.toFixed(1)+'s'+(!old?' / +'+g.reward+' credits':' / personal best '+saved.adventures[g.id].best.toFixed(1)+'s'));return;}
 }
 const hud=document.getElementById('adventureHUD');hud.hidden=false;hud.querySelector('strong').textContent=g.title+' / '+run.time.toFixed(1)+'s';hud.querySelector('.adventure-goal').textContent=!rightRide?(g.type?'Return to your '+g.type+' or Retry':'Dismount to continue on foot'):!gravityReady?'Press E at the red gravity button':(g.id==='books'?'Land on book ':g.id==='gravity'?'Collect letter ':'Fly through gate ')+(run.index+1)+' / '+g.points.length;hud.querySelector('small').textContent=g.help;hud.querySelector('progress').value=run.index/g.points.length;
 const m=courses.get(g.id).children[run.index];if(!g.type)m.rotation.y=clock*1.6;
 }
 return {show,start,stop,update,forDistrict:id=>games.filter(g=>g.district===id),state:()=>run?{id:run.game.id,index:run.index,time:run.time,points:run.game.points}:null};
})();
