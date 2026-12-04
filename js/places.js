/* In-world services and travel jobs: every district has a purpose and a readable guide. */
window.WWPlaces=(()=>{
 const W=WWWorlds,E=WWEntities,UI=WWUI,P=UI.state.places,baseBuild=W.buildRealm;
 const purposes={
  blocky:['Blocky World Map','Fourteen separate games. Choose a numbered entrance on the Blocky World map or walk up to a coloured pad and press E.'],
  hub:['Skyway Garage','Play Dragon Sky Trail through eight sky gates, or paint your motorcycle at the garage.'],
  town:['Village Outfitters','Buy permanent walking boots or take a parcel delivery to Toast Valley.'],
  toast:['Buttercup Cafe','Play Toast & Jam Dash on flying toast around the giant toaster. Buy a trail snack for a walking boost.'],
  library:['Bookkeeper Dispatch','Play The Golden Chapter: jump across eight floating books. You can also take a book delivery job.'],
  sea:['Lagoon Landing','Play Umbrella Harbour Hunt, sail between giant floating objects, or dismount in the lagoon to swim.'],
  gravity:['Gravity Playground','Drive the chicken-leg house, or play Upside-down Post: flip gravity and collect five letters on the ceiling.'],
  space:['Moonstone Lookout','Play Lost Socks in Space: fly a wooden clothespin around the giant space washing machine.'],
  storm:['Storm Orchard','Play Stormcloud Orchard: pilot the grumpy voxel cloud through six weather gates above the apple trees.'],
  blocky:['Blocky World Collection','Visit the 14 original Blocky World areas: Canyon Railway, E2 Main Street, Gateway of India, Cold Street India, E2 World Valley, The Living Library, Sky Island, Dragon Skies, Toast Valley, Mountain Highway, Euroville, Open Sea, Umbrella Sea and Tabletop Isle.'],
  'bw-canyon':['Canyon Railway','Ride the steam train along its rails or fly the hot-air balloon above the canyon.'],
  'bw-town':['Main Street Welcome Desk','Meet the local NPCs, drive the Jeep or coupe, and explore the original main street.'],
  'bw-gateway':['Gateway Waterfront','Sail the ferry and explore the waterfront around the Gateway of India.'],
  'bw-india':['Rickshaw Stop','Drive an auto-rickshaw through the street and discover the chai stalls.'],
  'bw-valley':['Valley Trailhead','Follow the valley by Jeep or steam train and explore the pine landscape.'],
  'bw-library':['Living Library Reception','Deliver the book parcel here, climb the book stairs or fly the Magic Book.'],
  'bw-sky':['Sky Island Landing','Ride the dinosaur and cross the rope bridges between floating islands.'],
  'bw-dragon':['Dragon Flight School','Mount the dragon: Space climbs, W speeds up, S brakes, A/D bank and C dives.'],
  'bw-toast':['Toast Launchpad','Ride the flying toast over the jam river and giant toaster.'],
  'bw-highway':['Mountain Motor Stop','Drive the orange coupe or Jeep along the mountain road.'],
  'bw-euro':['Euroville Post Desk','Deliver the outfitters parcel here, meet the dinosaur or sail the harbour.'],
  'bw-sea':['Open Sea Marina','Take the sailboat between islands. Dismount in water to swim; Space rises.'],
  'bw-brolly':['Umbrella Dock','Sail the umbrella boat or rubber duck. G activates a ride trick when supported.'],
  'bw-diorama':['Tabletop Visitor Desk','Explore the miniature island, walk its stairs and take the little sailboat.']
 };
 const jobs=[{id:'books',from:'library',to:'town',name:'Village book delivery',reward:180},{id:'parcel',from:'town',to:'toast',name:'Toast Valley parcel delivery',reward:160}];
 let world=null,engine=null,stations=new Map(),last=null,saveClock=0;
 for(const key of ['surveys','deliveries'])if(!Array.isArray(P[key]))P[key]=[];
 if(!P.paints||typeof P.paints!=='object')P.paints={};
 const describe=id=>({title:purposes[id]?.[0]||'Visitor desk',text:purposes[id]?.[1]||'Explore this district and meet its local characters.'});
 const save=()=>UI.saveProgress();
 const addItem=(name,desc)=>{if(!UI.state.inventory.some(i=>i.name===name))UI.state.inventory.push({icon:'*',name,desc});};
 const buttons=(parent,label,fn,disabled=false)=>{const b=document.createElement('button');b.type='button';b.className='place-action';b.textContent=label;b.disabled=disabled;b.addEventListener('click',fn);parent.append(b);return b;};
 const text=(parent,tag,value,cls)=>{const e=document.createElement(tag);e.textContent=value;if(cls)e.className=cls;parent.append(e);return e;};
 function show(id,message=''){
  if(id==='blocky'){WWCollection.show();return;}
  const d=W.DISTRICTS.find(d=>d.id===id),info=describe(id);if(!d)return;
  UI.openModal(info.title,body=>{
   document.getElementById('modalBox').classList.add('place-modal');
   text(body,'small',d.name,'place-eyebrow');text(body,'p',info.text,'place-purpose');
   if(message)text(body,'p',message,'place-status');
   const services=document.createElement('div');services.className='place-services';body.append(services);
   for(const game of window.WWAdventures?.forDistrict(id)||[])buttons(services,'Play '+game.title,()=>WWAdventures.start(game.id));
   if(id==='hub'){
    buttons(services,'Open Blocky World Collection - 14 original areas',()=>WWCollection.show());
    text(services,'h3','Motorcycle paint shop');text(services,'p','Paint the nearest motorcycle within 50 m. Your colour is saved for this bike. 40 credits per change.');
    for(const [name,color]of [['Ocean blue','#3b91c5'],['Forest green','#438b61'],['Sunset red','#ce6351']])buttons(services,'Paint '+name+' - 40 credits',()=>{
     const station=stations.get(id),bike=world.vehicles.filter(v=>v.type==='motorcycle'&&Math.hypot(v.x-station.x,v.z-station.z)<50).sort((a,b)=>Math.hypot(a.x-station.x,a.z-station.z)-Math.hypot(b.x-station.x,b.z-station.z))[0];
     if(!bike)return show(id,'Bring a motorcycle within 50 m of the garage first.');if(P.paints[bike.paintKey]===color)return show(id,'This motorcycle already has that colour.');if(!UI.spend(40))return show(id,'You need 40 credits. Try an exploration or delivery job.');paint(bike,color);P.paints[bike.paintKey]=color;save();show(id,'Motorcycle painted '+name+'.');
    });
   }
   if(id==='town'){
    text(services,'h3','Explorer gear');text(services,'p','Walking boots permanently increase your on-foot speed by 12%. Vehicles keep their own speed.');buttons(services,P.boots?'Walking boots owned':'Buy walking boots - 90 credits',()=>{if(P.boots)return;if(!UI.spend(90))return show(id,'You need 90 credits. Complete an exploration to earn more.');P.boots=true;addItem('Walking Boots','Permanent +12% on-foot movement speed.');save();show(id,'Walking boots equipped. Your walking and running speed is now 12% faster.');},P.boots);
   }
   if(id==='toast'){
    const seconds=Math.max(0,Math.ceil((P.snackUntil-Date.now())/1000));text(services,'h3','Trail snacks');text(services,'p','A trail snack gives 20% extra on-foot speed for 60 real seconds. It stacks with walking boots.');buttons(services,seconds?'Snack boost active - '+seconds+'s':'Buy and eat snack - 25 credits',()=>{if(P.snackUntil>Date.now())return;if(!UI.spend(25))return show(id,'You need 25 credits.');P.snackUntil=Date.now()+60000;save();show(id,'Snack eaten. Your on-foot boost lasts 60 seconds.');},seconds>0);
   }
   const incoming=jobs.find(j=>P.activeDelivery===j.id&&j.to===id);
   if(incoming){text(services,'h3','Delivery arrival');text(services,'p','The recipient is ready for your '+incoming.name.toLowerCase()+'.');buttons(services,'Hand over parcel - earn '+incoming.reward+' credits',()=>{if(P.activeDelivery!==incoming.id||P.deliveries.includes(incoming.id))return;P.deliveries.push(incoming.id);P.activeDelivery=null;UI.state.inventory=UI.state.inventory.filter(i=>i.name!=='Delivery Parcel');UI.addWallet(incoming.reward,'Delivery completed');save();show(id,'Parcel delivered. '+incoming.reward+' credits added to your wallet.');});}
   for(const job of jobs.filter(j=>j.from===id)){
    const dest=W.DISTRICTS.find(d=>d.id===job.to);text(services,'h3',job.name);text(services,'p','Collect a parcel here and bring it to the visitor desk in '+dest.name+'. Reward: '+job.reward+' credits.');
    buttons(services,P.deliveries.includes(job.id)?'Delivery completed':P.activeDelivery===job.id?'Delivery in progress':'Take delivery job',()=>{if(P.activeDelivery||P.deliveries.includes(job.id))return;P.activeDelivery=job.id;addItem('Delivery Parcel',job.name+' - bring to '+dest.name+'.');engine.setWaypoint(job.to);save();show(id,'Parcel collected. '+dest.name+' is marked as your destination. Open the map to plan your route.');},!!P.activeDelivery||P.deliveries.includes(job.id));
   }
   if(P.activeDelivery&&!incoming){const job=jobs.find(j=>j.id===P.activeDelivery);if(job){const dest=W.DISTRICTS.find(d=>d.id===job.to);text(body,'p','Carrying: '+job.name+'. Deliver at '+dest.name+'.','place-progress');buttons(body,'Mark delivery destination',()=>{engine.setWaypoint(job.to);show(id,'Delivery destination marked on your map.');});}}
   const explored=P.surveys.includes(id),active=P.activeSurvey;
   text(body,'h3','Local exploration');text(body,'p','Travel 60 m around this district, then return to this sign. Walk, ride or fly. Earn 50 credits once per district.','place-purpose');
   if(explored)text(body,'p','Exploration completed. You earned this district stamp.','place-progress');
   else if(active?.id===id){text(body,'p',Math.min(60,Math.floor(active.distance||0))+' / 60 m explored','place-progress');buttons(body,'Finish exploration - earn 50 credits',()=>{if(P.activeSurvey?.id!==id||P.activeSurvey.distance<60||P.surveys.includes(id))return;P.surveys.push(id);P.activeSurvey=null;addItem('Explorer Stamp: '+d.name,'Completed the local exploration in '+d.name+'.');UI.addWallet(50,'Exploration complete: '+d.name);save();show(id,'Exploration complete! Your stamp is in Inventory.');},active.distance<60);}
   else buttons(body,active?'Finish your active exploration first':'Start local exploration',()=>{if(P.activeSurvey)return;P.activeSurvey={id,distance:0};last=null;save();show(id,'Explore 60 m within '+d.name+', then return to this sign. Check Missions for progress.');},!!active);
   if(active){buttons(body,'Abandon exploration (no reward)',()=>{P.activeSurvey=null;save();show(id,'Exploration abandoned. You can start a new one.');});}
   if(active&&active.id!==id){const d2=W.DISTRICTS.find(d=>d.id===active.id);text(body,'p','Active exploration: '+d2.name+' ('+Math.min(60,Math.floor(active.distance||0))+'/60 m).','place-progress');}
   text(body,'p','Ride controls: E boards or dismounts; WASD/arrows move; Shift boosts. Flying rides use Space to rise and C to descend. G activates a special action when supported.','place-help');
   text(body,'p','Press Escape to return to the world. Approach a visitor sign and press E to open it.','place-help');
  });
 }
 function paint(bike,color){(bike.mesh.userData.paintPanels||bike.mesh.children.slice(0,2)).forEach(m=>{if(m.isMesh)m.material=E.mat(color);});}
 function install(w){
  world=w;stations=new Map();if(P.activeSurvey&&!W.DISTRICTS.some(d=>d.id===P.activeSurvey.id))P.activeSurvey=null;for(const v of w.vehicles.filter(v=>v.type==='motorcycle')){v.paintKey=Math.round(v.x)+','+Math.round(v.z);if(P.paints[v.paintKey])paint(v,P.paints[v.paintKey]);}
  for(const d of W.DISTRICTS.filter(d=>!d.imported&&d.id!=='blocky')){const p=d.imported?{x:d.entry.x+2.4,y:d.entry.y,z:d.entry.z}:{x:d.x-3,y:0,z:d.z+24};stations.set(d.id,p);
   const info=describe(d.id),canvas=document.createElement('canvas');canvas.width=768;canvas.height=144;const c=canvas.getContext('2d');c.fillStyle='#224f42';c.fillRect(0,0,768,144);c.strokeStyle='#d9bf75';c.lineWidth=9;c.strokeRect(5,5,758,134);c.textAlign='center';c.fillStyle='#ffe7ac';c.font='bold 37px Arial';c.fillText(info.title,384,61);c.fillStyle='#dfebd8';c.font='24px Arial';c.fillText('E  |  '+(d.id==='hub'?'Paint motorcycles':d.id==='town'?'Gear + delivery jobs':d.id==='toast'?'Snacks + exploration':d.id==='library'?'Book delivery jobs':'Activities + exploration reward'),384,108);
   const texture=new THREE.CanvasTexture(canvas);texture.encoding=THREE.sRGBEncoding;const sign=new THREE.Sprite(new THREE.SpriteMaterial({map:texture}));sign.scale.set(2.8,.525,1);sign.position.set(p.x,p.y+2.25,p.z);w.group.add(sign);w.group.add(E.box(.14,2.2,.14,'#80633c',p.x,p.y+1.05,p.z));w.group.add(E.box(.9,.09,.9,'#d6b66d',p.x,p.y+.04,p.z));
   w.interactables.push({...p,service:true,r:3,label:'Open '+info.title,onUse:api=>{engine=api;show(d.id);}});
  }
  if(!document.getElementById('activityHUD')){const hud=document.createElement('button');hud.id='activityHUD';hud.type='button';hud.hidden=true;hud.addEventListener('click',()=>UI.openMissionsModal());document.body.append(hud);}
  last=null;return w;
 }
 W.buildRealm=()=>install(baseBuild());
 function update(player,dt){
  const hud=document.getElementById('activityHUD'),bits=[];if(P.activeSurvey)bits.push('Explore '+Math.min(60,Math.floor(P.activeSurvey.distance||0))+'/60 m'+(P.activeSurvey.distance>=60?' - return to the sign':''));if(P.activeDelivery){const job=jobs.find(j=>j.id===P.activeDelivery);if(job)bits.push('Deliver to '+W.DISTRICTS.find(d=>d.id===job.to).name);}hud.hidden=!bits.length;if(hud.textContent!==bits.join(' | '))hud.textContent=bits.join(' | ');
  const current={x:player.x,z:player.z},active=P.activeSurvey;if(active&&last){const d=W.DISTRICTS.find(d=>d.id===active.id),step=Math.hypot(current.x-last.x,current.z-last.z);if(d&&step<5&&Math.hypot(current.x-d.x,current.z-d.z)<(d.radius||39)+12){const before=active.distance||0;active.distance=Math.min(60,before+step);if(before<60&&active.distance>=60){UI.showBanner('EXPLORATION READY','Return to the '+describe(d.id).title+' sign');save();}}}last=current;saveClock+=dt;if(active&&saveClock>2){save();saveClock=0;}
 }
 function renderMissions(body){
  if(P.activeSurvey){const d=W.DISTRICTS.find(d=>d.id===P.activeSurvey.id);text(body,'h3','Exploration: '+d.name);text(body,'p',Math.min(60,Math.floor(P.activeSurvey.distance||0))+'/60 m. Return to the visitor sign to collect 50 credits.','place-progress');}
  if(P.activeDelivery){const job=jobs.find(j=>j.id===P.activeDelivery);if(job){text(body,'h3',job.name);text(body,'p','Take your parcel to '+W.DISTRICTS.find(d=>d.id===job.to).name+' visitor desk. Reward: '+job.reward+' credits.','place-progress');}}
  if(!P.activeSurvey&&!P.activeDelivery)text(body,'p','Visit a green visitor sign and press E for local activities, exploration rewards and delivery jobs.','place-purpose');
 }
 return {describe,show,update,renderMissions,getStation:id=>stations.get(id),speedMultiplier:()=> (P.boots?1.12:1)*(P.snackUntil>Date.now()?1.2:1)};
})();
