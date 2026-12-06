/* In-world services and travel jobs: every district has a purpose and a readable guide. */
window.WWPlaces=(()=>{
 const W=WWWorlds,E=WWEntities,UI=WWUI,P=UI.state.places,baseBuild=W.buildRealm;
 const purposes={
  blocky:['Blocky World Map','Fourteen separate games. Choose a numbered entrance on the Blocky World map or walk up to a coloured pad and press E.'],
  hub:['Skyway Garage','Play Dragon Sky Trail through eight sky gates, or paint your motorcycle at the garage.'],
  town:['E2 Main Street','Walk into 13 furnished shops, meet the staff, pick up a delivery and try a different character look.'],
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
 if(!P.visitedBuildings||typeof P.visitedBuildings!=='object')P.visitedBuildings={};
 if(!P.buildingTasks||typeof P.buildingTasks!=='object')P.buildingTasks={};
 const describe=id=>({title:purposes[id]?.[0]||'Visitor desk',text:purposes[id]?.[1]||'Explore this district and meet its local characters.'});
 const save=()=>UI.saveProgress();
 const addItem=(name,desc)=>{if(!UI.state.inventory.some(i=>i.name===name))UI.state.inventory.push({icon:'*',name,desc});};
 const buttons=(parent,label,fn,disabled=false)=>{const b=document.createElement('button');b.type='button';b.className='place-action';b.textContent=label;b.disabled=disabled;b.addEventListener('click',fn);parent.append(b);return b;};
 const text=(parent,tag,value,cls)=>{const e=document.createElement(tag);e.textContent=value;if(cls)e.className=cls;parent.append(e);return e;};
 const venues={
  bank:['E2 Bank','Check your E2 wallet and account balance.','A little marble-and-wood branch serving the whole island.'],
  office:['La Oficina','The staff board has island mail and delivery jobs.','Mike’s neighborhood office is open for parcel pickups and visitor information.'],
  garden:['E2 Garden','Water the community planters and collect a garden stamp.','Help the gardeners keep the flowers bright beside Main Street.'],
  clothes:['Clothes Store','Try on one of the five character looks from the portraits.','Browse the E2 character lookbook and try a different outfit in the world.'],
  coffee:['Coffee Shop','Order a coffee for a short walking-speed boost.','A cozy stop with warm coffee, window seats and a quiet counter.'],
  arcade:['Arcade','Open the adventure board and start a playable mini-game.','Three glowing cabinets are ready for a quick Weird World challenge.'],
  cinema:['Cinema','Read a story card and collect a ticket.','A tiny neighborhood cinema with its own view of Weird World.'],
  gym:['Big Gym','Train here to unlock faster walking boots.','Use the weights and training bench to prepare for a longer island walk.'],
  grocery:['Corner Grocery','Pick up a trail snack for a short speed boost.','Fresh fruit, pantry goods and snacks for the road.'],
  dhaba:['Punjabi Dhaba','Order a thali for a short walking-speed boost.','A friendly roadside dhaba with a warm meal waiting at the counter.'],
  'kain-tayo':['Kain Tayo','Order lunch and earn a local food stamp.','Pull up a chair for a Filipino meal before the next adventure.'],
  customs:['E2 Customs','Pick up your free Main Street visitor passport.','A small customs desk welcomes explorers arriving from other islands.'],
  radio:['E2 Radio','Choose a soundtrack for your time around the island.','The radio booth is live. Pick a station and let the music travel with you.']
 };
 function openBuilding(id,api){
  const v=venues[id];if(!v)return false;
  if(api)engine=api;
  UI.openModal(v[0],body=>{
   document.getElementById('modalBox').classList.add('place-modal');
   text(body,'small','E2 MAIN STREET · '+v[0].toUpperCase(),'place-eyebrow');text(body,'p',v[1],'place-purpose');
   const panel=document.createElement('div');panel.className='place-services';text(panel,'h3',v[0]);text(panel,'p',v[2]);body.append(panel);
   const complete=(key,item,reward=0)=>{
    if(P.buildingTasks[key])return false;
    P.buildingTasks[key]=true;if(item)addItem(item,'A keepsake from '+v[0]+'.');
    if(reward)UI.addWallet(reward,v[0]+' activity complete');
    save();return true;
   };
   if(!P.visitedBuildings[id]){
    P.visitedBuildings[id]=true;addItem(v[0]+' Visitor Stamp','Visited the interior of '+v[0]+'.');UI.addWallet(10,'Welcome inside '+v[0]);save();
   }
   if(id==='bank'){
    text(panel,'p','Balance: ₱'+UI.state.wallet.toLocaleString()+' credits.','place-status');
    buttons(panel,'Open full wallet',()=>UI.openWalletModal());
   }else if(id==='office'){
    buttons(panel,'Open the parcel and explorer board',()=>show('town'));
   }else if(id==='garden'){
    buttons(panel,P.buildingTasks.garden?'Planters watered · Garden stamp collected':'Water the planters · earn 35 credits',()=>{
     if(!complete('garden','E2 Garden Star',35))return;openBuilding(id,api);
    },!!P.buildingTasks.garden);
   }else if(id==='clothes'){
    const grid=document.createElement('div');grid.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(82px,1fr));gap:8px';panel.append(grid);
    Object.values(E.CAST).filter(c=>c.starter).forEach(c=>{
     const b=document.createElement('button');b.type='button';b.className='place-action';b.style.cssText+='display:grid;justify-items:center;text-align:center;padding:8px';
     const img=document.createElement('img');img.src='assets/characters/'+({dave:'dave-portrait.png',ralph:'ralph-portrait.png',harsh:'harsh-portrait.png',raj:'raj-portrait.png',erm:'erm-portrait.png'}[c.id]);img.alt='';img.style.cssText='width:48px;height:58px;object-fit:contain;background:#fff;border-radius:8px';
     const label=document.createElement('span');label.textContent=c.name;b.append(img,label);b.onclick=()=>{api?.setPlayerChar(c.id);UI.state.charId=c.id;UI.state.loggedName=c.name;UI.refreshAvatars();save();UI.showBanner('LOOKBOOK',c.name+' is ready for the island.');};grid.append(b);
    });
   }else if(id==='coffee'){
    const active=P.coffeeUntil>Date.now();buttons(panel,active?'Coffee boost active':'Order coffee · 20 credits · 60 second boost',()=>{if(!UI.spend(20)){text(panel,'p','You need 20 credits for a coffee.','place-status');return;}P.coffeeUntil=Date.now()+60000;addItem('Coffee Boost','Temporary +15% on-foot speed from the Coffee Shop.');save();openBuilding(id,api);},active);
   }else if(id==='arcade'){
    buttons(panel,'Choose an adventure',()=>window.WWAdventures?.show());
   }else if(id==='cinema'){
    text(panel,'p','Sam says: “Every road across this island leads to another little adventure. Pick a place, meet its people, and see what you discover.”','place-status');
    buttons(panel,P.buildingTasks.cinema?'Story card read · ticket in Inventory':'Collect the story ticket · earn 20 credits',()=>{
     if(!complete('cinema','Cinema Ticket',20))return;openBuilding(id,api);
    },!!P.buildingTasks.cinema);
   }else if(id==='gym'){
    buttons(panel,P.boots?'Walking boots owned':'Train and buy walking boots · 90 credits',()=>{if(P.boots)return;if(!UI.spend(90)){text(panel,'p','You need 90 credits for walking boots.','place-status');return;}P.boots=true;addItem('Walking Boots','Permanent +12% on-foot movement speed.');save();openBuilding(id,api);},!!P.boots);
   }else if(id==='grocery'){
    const active=P.snackUntil>Date.now();buttons(panel,active?'Trail snack boost active':'Buy a trail snack · 25 credits · 60 second boost',()=>{if(!UI.spend(25)){text(panel,'p','You need 25 credits for a trail snack.','place-status');return;}P.snackUntil=Date.now()+60000;addItem('Trail Snack','Temporary +20% on-foot speed from Corner Grocery.');save();openBuilding(id,api);},active);
   }else if(id==='dhaba'||id==='kain-tayo'){
    const active=P.mealUntil>Date.now();buttons(panel,active?'Meal boost active':'Order a thali · 30 credits · 90 second boost',()=>{if(!UI.spend(30)){text(panel,'p','You need 30 credits for lunch.','place-status');return;}P.mealUntil=Date.now()+90000;addItem(id==='dhaba'?'Punjabi Thali':'Kain Tayo Lunch','Temporary +15% on-foot speed after a local meal.');save();openBuilding(id,api);},active);
    if(id==='kain-tayo')buttons(panel,P.buildingTasks['kain-tayo']?'Local food stamp collected':'Collect your first-visit food stamp · earn 25 credits',()=>{if(!complete('kain-tayo','Kain Tayo Food Stamp',25))return;openBuilding(id,api);},!!P.buildingTasks['kain-tayo']);
   }else if(id==='customs'){
    buttons(panel,P.buildingTasks.customs?'Passport collected · ready to explore':'Collect a free Main Street explorer passport',()=>{if(!complete('customs','Main Street Passport'))return;openBuilding(id,api);},!!P.buildingTasks.customs);
   }else if(id==='radio'){
    const stations=[['Main Street','town'],['Dragon Skylands','hub'],['Toast Valley','toast'],['Living Library','library'],['Umbrella Sea','sea']];
    stations.forEach(([label,track])=>buttons(panel,'Play '+label,()=>{window.WWAudio.setTrack(track);UI.showBanner('E2 RADIO',label+' station is on.');}));
   }
   text(body,'p','You are inside '+v[0]+'. Walk back through the doorway to Main Street.','place-help');
  });
  return true;
 }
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
  for(const d of W.DISTRICTS.filter(d=>!d.imported&&d.id!=='blocky')){const p=d.imported?{x:d.entry.x+2.4,y:d.entry.y,z:d.entry.z}:d.id==='town'?{x:d.x,y:0,z:d.z+14}:{x:d.x-3,y:0,z:d.z+24};stations.set(d.id,p);
   const info=describe(d.id),canvas=document.createElement('canvas');canvas.width=768;canvas.height=144;const c=canvas.getContext('2d');c.fillStyle='#224f42';c.fillRect(0,0,768,144);c.strokeStyle='#d9bf75';c.lineWidth=9;c.strokeRect(5,5,758,134);c.textAlign='center';c.fillStyle='#ffe7ac';c.font='bold 37px Arial';c.fillText(info.title,384,61);c.fillStyle='#dfebd8';c.font='24px Arial';c.fillText('E  |  '+(d.id==='hub'?'Paint motorcycles':d.id==='town'?'13 walk-in shops + activities':d.id==='toast'?'Snacks + exploration':d.id==='library'?'Book delivery jobs':'Activities + exploration reward'),384,108);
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
 return {describe,show,openBuilding,update,renderMissions,getStation:id=>stations.get(id),speedMultiplier:()=> (P.boots?1.12:1)*(P.snackUntil>Date.now()?1.2:1)*(P.coffeeUntil>Date.now()?1.15:1)*(P.mealUntil>Date.now()?1.15:1)};
})();
