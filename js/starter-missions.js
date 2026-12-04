/* Five automatic first-session missions. Progress and one-time rewards persist. */
window.WWMissions=(()=>{
 const UI=WWUI,definitions=[
 {id:'start_walk',title:'Find your feet',hint:'Walk 20 metres. Use WASD or the arrow keys.',goal:20,unit:'m',reward:50,destination:'hub'},
 {id:'start_sam',title:'Meet Sam',hint:'Sam is beside the bikes ahead of spawn. Walk near her and press E.',goal:1,unit:'chat',reward:75,destination:'hub'},
 {id:'start_ride',title:'Take a ride',hint:'Press E beside a bike or car, then travel 25 metres while riding.',goal:25,unit:'m',reward:100,destination:'hub'},
 {id:'start_fly',title:'First flight',hint:'Ride the dragon with E. Hold Space to rise; spend 5 seconds at least 3 metres above the ground.',goal:5,unit:'sec',reward:150,destination:'hub'},
 {id:'start_island',title:'Discover Blocky World',hint:'Open M, choose Blocky World Island, then Travel to any of its 14 areas.',goal:1,unit:'visit',reward:100,destination:'blocky'}];
 let engine,button,hud,last=null,clock=0,progress={};
 try{progress=JSON.parse(localStorage.getItem('ww-starter-missions-v1')||'{}');if(!progress||typeof progress!=='object')progress={};}catch{}
 let completed=[];try{completed=JSON.parse(localStorage.getItem('weird-world-save')||'{}').completed||[];}catch{}
 for(const d of definitions){UI.state.missions.push({...d,starter:true,done:completed.includes(d.id)});progress[d.id]=Number.isFinite(progress[d.id])?Math.max(0,Math.min(d.goal,progress[d.id])):0;}
 const state=id=>UI.state.missions.find(m=>m.id===id);
 function save(){try{localStorage.setItem('ww-starter-missions-v1',JSON.stringify(progress));}catch{}}
 function add(id,n){const d=definitions.find(d=>d.id===id);if(!d||state(id).done)return;progress[id]=Math.min(d.goal,(progress[id]||0)+n);if(progress[id]>=d.goal){UI.completeMission(id);save();}}
 function record(event){if(event==='sam'&&!document.body.classList.contains('titleOn'))add('start_sam',1);}
 function init(e){engine=e;button=document.createElement('button');button.id='starterMissions';button.type='button';button.onclick=()=>UI.openMissionsModal();document.getElementById('hudTools').append(button);hud=document.createElement('button');hud.id='starterMissionHUD';hud.type='button';hud.onclick=()=>UI.openMissionsModal();document.body.append(hud);paint();}
 function paint(){const done=definitions.filter(d=>state(d.id).done).length,next=definitions.find(d=>!state(d.id).done);const label='Missions '+done+'/5';if(button.textContent!==label)button.textContent=label;hud.hidden=!next;const text=next?'Mission '+(definitions.indexOf(next)+1)+'/5 · '+next.title+' — '+Math.floor(progress[next.id]||0)+'/'+next.goal+' '+next.unit+' · View':'';}
 function update(p,dt){if(document.body.classList.contains('titleOn')||UI.isModalOpen()){last=null;return;}if(last){const distance=Math.hypot(p.x-last.x,p.z-last.z);if(distance<Math.max(3,dt*70)){add(p.mount?'start_ride':'start_walk',distance);}}
  last={x:p.x,z:p.z};if(p.mount?.canFly&&engine.getAltitude().height>=3)add('start_fly',dt);if(p.x>600&&WWWorlds.BLOCKY_LAND(p.x,p.z))add('start_island',1);clock+=dt;if(clock>2){save();clock=0;}paint();}
 function render(body){const title=document.createElement('h3');title.textContent='Your first five missions';const intro=document.createElement('p');intro.textContent='Already active. Complete them in any order; progress saves automatically. Rewards are paid once.';body.append(title,intro);for(const d of definitions){const row=document.createElement('section');row.className='starter-quest';const heading=document.createElement('b');heading.textContent=(state(d.id).done?'✓ ':'')+d.title+' · +'+d.reward+' credits';const hint=document.createElement('p');hint.textContent=d.hint;const bar=document.createElement('progress');bar.max=d.goal;bar.value=state(d.id).done?d.goal:progress[d.id]||0;bar.setAttribute('aria-label',d.title+' progress');const detail=document.createElement('small');detail.textContent=state(d.id).done?'Completed':Math.floor(progress[d.id]||0)+' / '+d.goal+' '+d.unit;row.append(heading,hint,bar,detail);if(!state(d.id).done){const go=document.createElement('button');go.className='place-action';go.textContent=d.destination==='blocky'?'Explore the island':'Go to the village';go.onclick=()=>engine.teleportTo(d.destination);row.append(go);}body.append(row);}}
 return {init,update,record,render,status:()=>definitions.map(d=>({id:d.id,done:state(d.id).done,progress:progress[d.id]}))};
})();
