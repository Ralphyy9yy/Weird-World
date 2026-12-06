/* Shared-room presence and chat. Live transport: one WebSocket to a Cloudflare Durable Object room (/api/ws).
   Fallback: Ralph's original HTTP polling (/api/multiplayer on serve.py or Vercel), else Solo. */
window.WWMultiplayer=(()=>{
 const peers=new Map(),id=crypto.randomUUID?crypto.randomUUID():Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,"0")).join("");
 const room=(new URLSearchParams(location.search).get('room')||'village').replace(/[^a-zA-Z0-9_-]/g,'').slice(0,40)||'village',root='weird-world/3d/v2/'+room+'/';
 let engine,scene,status,elapsed=0,connected=false,failures=0,retryAt=0;
 // A random fun name for the floating name tag; players can change it from the Online button.
 const ADJ=['Sky','Toast','Wobbly','Cosmic','Fizzy','Turbo','Sleepy','Brave','Pixel','Jolly','Mossy','Zippy'],NOUN=['Dragon','Duck','Wizard','Biker','Llama','Comet','Goblin','Pilot','Panda','Rocket','Waffle','Yeti'];
 const cleanName=t=>String(t||'').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff<>]/g,'').replace(/\s+/g,' ').trim().slice(0,16);
 let myName='';try{myName=cleanName(localStorage.getItem('ww-mp-name'));}catch{}
 if(!myName){myName=ADJ[Math.random()*ADJ.length|0]+NOUN[Math.random()*NOUN.length|0]+(Math.random()*90+10|0);try{localStorage.setItem('ww-mp-name',myName);}catch{}}
 let myWsId='',tpUntil=0,mode='ws',ws=null,wsFails=0,wsTimer=null,roomIndex=0,onlineCount=1,lastSent=null,lastSentAt=0,httpChecked=false;
 function label(text){const c=document.createElement('canvas');c.width=256;c.height=48;const g=c.getContext('2d');g.fillStyle='#173b30';g.fillRect(0,0,256,48);g.font='bold 24px Arial';g.textAlign='center';g.fillStyle='#fff';g.fillText(text,128,33);const tex=new THREE.CanvasTexture(c),sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,depthTest:false}));sprite.scale.set(3.5,.66,1);sprite.position.y=3.7;return sprite;}
 function magicBook(){const g=new THREE.Group(),mat=c=>new THREE.MeshLambertMaterial({color:c});const add=(w,h,d,c,x,y,z)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(c));m.position.set(x,y,z);g.add(m);};add(3.8,.18,2.8,'#5b2a7a',0,-.48,0);add(3.72,.06,2.72,'#c99a3a',0,-.59,0);add(3.35,.14,2.45,'#f3e6c4',0,-.36,0);add(.28,.2,2.8,'#3f1f5e',0,-.32,0);add(.12,.04,1.7,'#c9302a',0,-.25,.9);for(const s of[-1,1])add(.28,.08,.28,'#ffd36a',s*1.65,-.25,1.1);return g;}
 function sayBubble(parent,text){if(!parent||typeof text!=='string')return;const c=document.createElement('canvas');c.width=512;c.height=128;const g=c.getContext('2d');g.font='bold 32px Arial';const words=text.replace(/[\r\n]+/g,' ').slice(0,300).split(/\s+/),lines=[];let line='';for(const word of words){const next=line?line+' '+word:word;if(g.measureText(next).width>460&&line){lines.push(line);line=word;}else line=next;}if(line)lines.push(line);const shown=lines.slice(0,3);g.fillStyle='rgba(255,255,255,.96)';g.strokeStyle='#173b30';g.lineWidth=8;g.beginPath();g.roundRect(8,8,496,112,20);g.fill();g.stroke();g.fillStyle='#173b30';g.textAlign='center';g.textBaseline='middle';g.font='bold 30px Arial';shown.forEach((s,i)=>g.fillText(s,256,64+(i-(shown.length-1)/2)*34,460));const tex=new THREE.CanvasTexture(c),sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,depthTest:false}));sprite.scale.set(Math.min(7,Math.max(3.2,shown.reduce((n,s)=>Math.max(n,g.measureText(s).width),0)/72)),1.05,1);sprite.position.y=5;parent.add(sprite);setTimeout(()=>{parent.remove(sprite);tex.dispose();sprite.material.dispose();},5000);}
 function remove(key){const p=peers.get(key);if(!p)return;scene.remove(p.group);p.tag.material.map.dispose();p.tag.material.dispose();peers.delete(key);badge();}
 function badge(){document.getElementById('peopleBadge').textContent=String(1+peers.size);if(status&&mode==='ws'&&connected)status.textContent='Online · '+Math.max(onlineCount,1+peers.size);}
 function receive(topic,bytes){if(!topic.startsWith(root)||bytes.length>2048)return;const key=topic.slice(root.length);if(key===id||!/^[a-zA-Z0-9-]{1,40}$/.test(key))return;let m;try{m=JSON.parse(bytes.toString());}catch{return;}
  if(m.kind==='bye'){remove(key);return;}
  if(m.kind==='chat'){const p=peers.get(key);if(p&&typeof m.text==='string'&&Date.now()-(p.chatAt||0)>500){p.chatAt=Date.now();sayBubble(p.group,m.text);WWUI.receiveChat({charId:p.charId,name:p.name,time:new Date().toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'}),text:m.text.slice(0,300)});}return;}
  if(m.kind!=='pose'||![m.x,m.y,m.z,m.ry].every(v=>Number.isFinite(v)&&Math.abs(v)<10000)||!WWEntities.CAST[m.charId])return;
  if(!m.active){remove(key);return;}let p=peers.get(key);
  if(p&&p.charId!==m.charId){remove(key);p=null;}
  if(!p){if(peers.size>=32)return;const group=new THREE.Group(),body=WWEntities.createCharacter(m.charId),name=cleanName(m.nm)||WWEntities.CAST[m.charId].name,tag=label(name);group.add(body,tag);scene.add(group);group.position.set(m.x,m.y,m.z);p={group,body,tag,name,charId:m.charId};peers.set(key,p);badge();}
  if(m.parachute&&!p.canopy){p.canopy=WWParachute.create();p.group.add(p.canopy);}if(p.canopy)p.canopy.visible=!!m.parachute;
  if(m.nm&&cleanName(m.nm)!==p.name){p.name=cleanName(m.nm);p.group.remove(p.tag);p.tag.material.map.dispose();p.tag.material.dispose();p.tag=label(p.name);p.group.add(p.tag);}
  if(p.flashNext){p.flashNext=false;p.group.position.set(m.x,m.y,m.z);ring(m.x,m.y,m.z,0x9fe8ff);}
  Object.assign(p,{target:m,last:Date.now(),loc:WWWorlds.DISTRICTS.find(d=>d.id===m.realm)?.name||'Open Meadows'});
  const mountKey=String(m.mount||'').toLowerCase().replace(/[^a-z]/g,'');
  if(p.mount!==mountKey){if(p.ride)p.group.remove(p.ride);p.ride=null;p.mount=mountKey;if(['motorcycle','hoverbike','dragon'].includes(mountKey)){p.ride=mountKey==='dragon'?WWEntities.createDragon(2.0125):mountKey==='motorcycle'?WWEntities.createMotorcycle('#236a73'):WWEntities.createHoverbike();p.group.add(p.ride);}else if(mountKey==='magicbook'){p.ride=magicBook();p.group.add(p.ride);}}
 }

 // ---------- Teleport to another online player ----------
 const rings=[];
 function ring(x,y,z,color){if(!scene)return;const g=new THREE.RingGeometry(.3,.6,32),mt=new THREE.MeshBasicMaterial({color,transparent:true,opacity:.9,side:THREE.DoubleSide,depthWrite:false}),m=new THREE.Mesh(g,mt);m.rotation.x=-Math.PI/2;m.position.set(x,y+.15,z);scene.add(m);const beam=new THREE.Mesh(new THREE.CylinderGeometry(.5,.5,6,16,1,true),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.35,side:THREE.DoubleSide,depthWrite:false}));beam.position.set(x,y+3,z);scene.add(beam);rings.push({m,beam,age:0});}
 function stepRings(dt){for(let i=rings.length-1;i>=0;i--){const r=rings[i];r.age+=dt;const k=r.age/.7;r.m.scale.setScalar(1+k*5);r.m.material.opacity=Math.max(0,.9*(1-k));r.beam.scale.set(1-k*.6,1,1-k*.6);r.beam.material.opacity=Math.max(0,.35*(1-k));if(k>=1){scene.remove(r.m,r.beam);r.m.geometry.dispose();r.m.material.dispose();r.beam.geometry.dispose();r.beam.material.dispose();rings.splice(i,1);}}}
 function screenFlash(){let d=document.getElementById('tpFlash');if(!d){d=document.createElement('div');d.id='tpFlash';document.body.append(d);}d.classList.remove('go');void d.offsetWidth;d.classList.add('go');}
 function onTeleportEvent(m){const p=peers.get(m.id);if(p){ring(p.group.position.x,p.group.position.y,p.group.position.z,0x9fe8ff);p.flashNext=true;}
  if(m.to===myWsId)WWUI.showBanner('TELEPORT!',(cleanName(m.nm)||'A player')+' teleported to you');}
 function teleportTo(key){
  const p=peers.get(key);if(!p||!p.target)return {ok:false,reason:'gone'};
  const left=tpUntil-Date.now();if(left>0)return {ok:false,reason:'cooldown',left};
  // Player coordinates are world-wide, but collision/terrain queries use the
  // current realm. Load the peer's realm before resolving a safe landing spot.
  const targetRealm=p.target.realm;
  if(targetRealm&&engine.getCurrentRealmId&&engine.getCurrentRealmId()!==targetRealm){
   if(!engine.teleportTo(targetRealm))return {ok:false,reason:'realm'};
  }
  if(WWUI.isModalOpen&&WWUI.isModalOpen())document.getElementById('modalBackdrop').hidden=true;
  const m=p.target,from=engine.networkState();
  ring(from.x,from.y,from.z,0xffe27a);screenFlash();
  const spot=engine.teleportNear(m.x,m.y,m.z);if(!spot)return {ok:false,reason:'fail'};
  ring(spot.x,spot.y,spot.z,0x9fe8ff);tpUntil=Date.now()+4000;lastSent=null;lastSentAt=0;
  wsSend({t:'tp',to:key});
  WWUI.showBanner('TELEPORTED!','Next to '+p.name);
  return {ok:true,spot};}
 let pending=[],busy=false,cursor=0;
 function publish(m){if(mode==='ws'){if(m.kind==='chat'){wsSend({t:'chat',text:m.text});}else if(m.kind==='pose')sendPose(m);return;}if(m.kind==='chat')pending.push(m);}
 function wsSend(o){if(ws&&ws.readyState===1){const s=JSON.stringify(o);if(s.length<=1024)ws.send(s);}}
 // Send our pose ~5 times a second while moving, and a small heartbeat every 4 s when standing still.
 function sendPose(m){const now=Date.now();const r=v=>Math.round(v*100)/100;const pose={kind:'pose',x:r(m.x),y:r(m.y),z:r(m.z),ry:r(m.ry),gravity:m.gravity,charId:m.charId,mount:m.mount,parachute:!!m.parachute,realm:m.realm,active:!!m.active};
  const changed=!lastSent||Object.keys(pose).some(k=>pose[k]!==lastSent[k]);if((changed&&now-lastSentAt>=190)||now-lastSentAt>4000){lastSent=pose;lastSentAt=now;wsSend({t:'p',d:pose});}}
 function setStatus(text,title){if(status){status.textContent=text;status.title=title;}}
 function connectWs(){clearTimeout(wsTimer);if(!engine)return;if(document.hidden){wsTimer=setTimeout(connectWs,2000);return;}
  let opened=false;const url='wss://weird-world-harsh.harshcool.workers.dev/api/ws?room='+encodeURIComponent(room)+'&n='+roomIndex;
  try{ws=new WebSocket(url);}catch{return wsFailed();}
  const sock=ws;
  sock.onopen=()=>{opened=true;wsSend({t:'hi',nm:myName,c:engine.networkState().charId});lastSent=null;lastSentAt=0;};
  sock.onmessage=e=>{if(sock!==ws||typeof e.data!=='string'||e.data.length>4096)return;let m;try{m=JSON.parse(e.data);}catch{return;}
   if(m.t==='welcome'){myWsId=m.id||'';connected=true;wsFails=0;failures=0;onlineCount=m.count||1;setStatus('Online · '+onlineCount,'Room '+room+(roomIndex?' #'+(roomIndex+1):'')+' · you are '+myName+' · click to rename or invite');for(const p of m.peers||[])if(p.d)receive(root+p.id,JSON.stringify({...p.d,nm:p.nm}));}
   else if(m.t==='p'&&m.d)receive(root+m.id,JSON.stringify({...m.d,nm:m.nm}));
   else if(m.t==='leave')remove(m.id);
   else if(m.t==='count'){onlineCount=m.n||1;badge();}
   else if(m.t==='chat')receive(root+m.id,JSON.stringify({kind:'chat',text:m.text}));
   else if(m.t==='tp'&&typeof m.id==='string')onTeleportEvent(m);
   else if(m.t==='full'){roomIndex=(roomIndex+1)%8;}};
  sock.onclose=e=>{if(sock!==ws)return;ws=null;connected=false;for(const key of [...peers.keys()])remove(key);if(e.code===4001){wsTimer=setTimeout(connectWs,300);return;}if(!opened)return wsFailed();setStatus('Reconnecting…','Connection lost, trying again');wsTimer=setTimeout(connectWs,Math.min(30000,1000*2**Math.min(wsFails++,5)));};
  sock.onerror=()=>{};}
 async function wsFailed(){wsFails++;connected=false;
  // Use HTTP polling where WebSockets are unavailable (for example, on Vercel).
  if(!httpChecked){httpChecked=true;mode='http';failures=0;retryAt=0;}
  if(mode==='http'){await sync();return;}
  setStatus('Solo','Multiplayer unavailable right now; retrying in the background');wsTimer=setTimeout(connectWs,Math.min(60000,2000*2**Math.min(wsFails,5)));}
 function rename(){WWUI.openModal('Online play',body=>{const p=document.createElement('p');p.textContent='Your name tag (other players see this):';const input=document.createElement('input');input.value=myName;input.maxLength=16;input.style.cssText='width:100%;font-size:16px;padding:8px;box-sizing:border-box;margin-bottom:10px';const save=document.createElement('button');save.type='button';save.className='place-action';save.textContent='Save name';save.onclick=()=>{const n=cleanName(input.value);if(n){myName=n;try{localStorage.setItem('ww-mp-name',n);}catch{}wsSend({t:'hi',nm:n});WWUI.showBanner('NAME SAVED',n);}document.getElementById('modalBackdrop').hidden=true;};
  const u=new URL(location.href);u.search='';u.searchParams.set('room',room);const p2=document.createElement('p');p2.textContent='Invite a friend with this link:';const link=document.createElement('input');link.value=u.href;link.readOnly=true;link.style.cssText='width:100%;padding:8px;box-sizing:border-box';const copy=document.createElement('button');copy.type='button';copy.className='place-action';copy.textContent='Copy invite';copy.onclick=async()=>{try{await navigator.clipboard.writeText(u.href);WWUI.showBanner('INVITE COPIED','Send this link to a friend to join your room.');}catch{link.select();}};
  body.append(p,input,save,p2,link,copy);setTimeout(()=>input.focus(),50);});}
 async function sync(){if(mode!=='http'||busy||!engine||document.hidden||Date.now()<retryAt)return;busy=true;const messages=pending.splice(0,8);try{const response=await fetch('/api/multiplayer',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({room,id,cursor,pose:{kind:'pose',...engine.networkState()},messages}),signal:AbortSignal.timeout(5000)});if(response.status===501){mode='offline';pending.unshift(...messages);connected=false;status.textContent='Solo';status.title='This local web server does not support multiplayer. Run python serve.py --port 8787 to enable it.';return;}if(!response.ok){const failure=await response.json().catch(()=>null),code=failure?.error;const detail=code==='room_full'?'This room already has 32 players.':code==='room_limit'?'Too many active rooms are being used right now.':code==='multiplayer_storage_not_configured'?'Multiplayer is not configured on this Vercel deployment.':code==='multiplayer_storage_unavailable'?'The multiplayer storage service is unavailable.':'Multiplayer endpoint unavailable.';throw Error(detail);}const data=await response.json();if(data&&data.offline){connected=false;return;}connected=true;failures=0;status.textContent='Online';status.title='Room: '+room+' · click to copy invite';for(const p of data.peers)receive(root+p.id,JSON.stringify(p.pose));for(const message of data.messages)receive(root+message.id,JSON.stringify(message.message));cursor=data.cursor;const live=new Set(data.peers.map(p=>p.id));for(const key of peers.keys())if(!live.has(key))remove(key);}catch(error){pending.unshift(...messages);pending=pending.slice(0,8);connected=false;failures++;retryAt=Date.now()+Math.min(60000,1500*2**Math.min(failures,6));status.textContent='Solo';status.title=error instanceof Error?error.message:'Multiplayer endpoint unavailable.';}finally{busy=false;}}
 function init(e,s){engine=e;scene=s;status=document.createElement('button');status.id='networkStatus';status.hidden=true;status.textContent='Connecting…';status.title='Online play';status.onclick=rename;document.body.append(status);setInterval(sync,500);setInterval(()=>{if(ws&&ws.readyState===1)ws.send('ping');},25000);connectWs();
  window.addEventListener('pagehide',()=>{if(ws)try{ws.close(1000);}catch{}if(mode==='http')navigator.sendBeacon('/api/multiplayer',new Blob([JSON.stringify({room,id,leave:true})],{type:'application/json'}));});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!ws&&mode==='ws'){wsFails=0;connectWs();}});}
 function update(dt,t){if(!engine)return;stepRings(dt);elapsed+=dt;if(elapsed>.1){elapsed=0;publish({kind:'pose',...engine.networkState()});}for(const [key,p]of peers){if(Date.now()-p.last>12000){remove(key);continue;}const m=p.target,dist=p.group.position.distanceTo(new THREE.Vector3(m.x,m.y,m.z));p.group.position.lerp(new THREE.Vector3(m.x,m.y,m.z),dist>30?1:1-Math.exp(-dt*12));const a=Math.atan2(Math.sin(m.ry-p.group.rotation.y),Math.cos(m.ry-p.group.rotation.y));p.group.rotation.y+=a*(1-Math.exp(-dt*12));p.body.rotation.z=m.gravity<0?Math.PI:0;p.body.position.y=p.mount==='dragon'?4:p.mount?1:0;WWEntities.animateCharacter(p.body,t,dist>.1?4:0,!!p.mount);if(p.mount==='dragon')WWEntities.animateDragon(p.ride,t,4.4);else if(p.mount==='magicbook'&&p.ride){p.ride.position.y=-.55+Math.sin(t*2.2+p.group.id)*.08;p.ride.rotation.z=Math.sin(t*1.3+p.group.id)*.035;}}}
 return {init,update,chat:text=>{const clean=String(text).slice(0,300);const avatar=engine?.playerObject?.();if(avatar)sayBubble(avatar,clean);else engine?.showChatBubble?.(clean);publish({kind:'chat',text:clean});},people:()=>[...peers.entries()].map(([k,p])=>({id:k,charId:p.charId,name:p.name+' (Player)',loc:p.loc})),teleportTo,tpCooldown:()=>Math.max(0,tpUntil-Date.now()),state:()=>({connected,room,roomIndex,mode,name:myName,count:onlineCount,peers:peers.size,peerList:[...peers.entries()].map(([k,p])=>({id:k,name:p.name,charId:p.charId,x:+p.group.position.x.toFixed(2),z:+p.group.position.z.toFixed(2),tx:p.target?.x,tz:p.target?.z,realm:p.target?.realm}))}),receive};
})();
