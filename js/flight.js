/* Adapted from Open Arcade / J'aime Voler fly-core.js (free reuse):
 * https://openarcade.lol/flying/fly-core.js
 * Original model: actual-rate curves, quaternion Level/Acro attitude,
 * body-up thrust, hover fraction, tilt compensation, gravity and drag.
 * Weird World adds bounded substeps, beginner hover/braking assistance,
 * ride speed limits and keeps terrain/wall collision in the game engine. */
window.WWFlight=(()=>{
 const profiles=[{name:'Chill',center:140,max:420,expo:.35,twr:3.2,angle:38,yaw:160},{name:'Sport',center:200,max:670,expo:.54,twr:4.3,angle:55,yaw:260}];
 const settings={mode:'level',profile:0},states=new WeakMap(),G=9.81,rad=THREE.MathUtils.degToRad,clamp=THREE.MathUtils.clamp;
 function rate(x,center,max,expo){const a=Math.abs(x);return x*(a*a*a*expo+a*(1-expo))*Math.max(0,max-center)+center*x;}
 function create(p){return {q:new THREE.Quaternion().setFromEuler(new THREE.Euler(0,p.ry,0,'YXZ')),w:new THREE.Vector3(),vel:new THREE.Vector3(),heading:p.ry,hoverY:p.y,climbing:false,mode:settings.mode,pitch:0,bank:0};}
 function step(ride,p,input,dt){
  let s=states.get(ride);if(!s){s=create(p);states.set(ride,s);}s.vel.set(p.vx,p.vy,p.vz);
  const P=profiles[settings.profile],e=new THREE.Euler(0,0,0,'YXZ'),q=new THREE.Quaternion(),axis=new THREE.Vector3(),up=new THREE.Vector3(),precision=input.prec?.5:1;
  const thr=clamp(input.thr||0,-1,1),pitch=clamp(input.pitch||0,-1,1),yaw=clamp(input.yaw||0,-1,1),roll=clamp(input.roll||0,-1,1);
  if(s.mode!==settings.mode){s.mode=settings.mode;s.w.set(0,0,0);s.hoverY=p.y;}
  if(thr!==0||s.climbing){s.hoverY=p.y;s.climbing=thr!==0;}
  const count=Math.max(1,Math.ceil(Math.min(.1,dt)/(1/120))),h=Math.min(.1,dt)/count;
  for(let i=0;i<count;i++){
   if(settings.mode==='acro'){
    const target=new THREE.Vector3(-rad(rate(pitch,P.center,P.max,P.expo)), -rad(rate(yaw,P.center*.8,P.max*.6,P.expo)), -rad(rate(roll,P.center,P.max,P.expo))).multiplyScalar(precision);
    s.w.lerp(target,1-Math.exp(-h*35));const angle=s.w.length()*h;if(angle>0)s.q.multiply(q.setFromAxisAngle(axis.copy(s.w).normalize(),angle)).normalize();e.setFromQuaternion(s.q,'YXZ');s.heading=e.y;
   }else{
    s.heading-=rad(rate(yaw,P.yaw*.5,P.yaw,.3))*precision*h;
    const maxA=rad(P.angle)*(input.prec?.6:1);q.setFromEuler(e.set(-pitch*maxA,s.heading,-roll*maxA,'YXZ'));s.q.slerp(q,1-Math.exp(-h*9));s.w.set(0,0,0);
   }
   up.set(0,1,0).applyQuaternion(s.q);const hover=1/P.twr,frac=thr>=0?hover+(1-hover)*thr:hover*(1+thr);let acc=frac*P.twr*G;
   if(settings.mode==='level'){
    if(!thr)acc+=clamp((s.hoverY-p.y)*2-s.vel.y*2,-8,8);
    acc=Math.min(acc/Math.max(up.y,.5),P.twr*G);
   }
   if(input.boost)acc+=P.twr*G*.5;
   s.vel.addScaledVector(up,acc*h);s.vel.y-=G*h;
   const drag=.08+.021*s.vel.length()+(settings.mode==='level'&&!pitch&&!roll&&!yaw?.9:0);s.vel.multiplyScalar(Math.exp(-drag*h));
   const maxSpeed=Math.max(18,ride.maxSpeed||24)*(input.boost?1.65:1.3);if(s.vel.length()>maxSpeed)s.vel.setLength(maxSpeed);
   s.vel.y=clamp(s.vel.y,-(settings.mode==='level'?12:24),settings.mode==='level'?12:24);
  }
  if(p.y>=900){s.vel.y=Math.min(s.vel.y,-Math.min(12,(p.y-900)*2));s.hoverY=Math.min(900,s.hoverY);}
  e.setFromQuaternion(s.q,'YXZ');s.pitch=e.x;s.bank=e.z;Object.assign(p,{vx:s.vel.x,vy:s.vel.y,vz:s.vel.z,ry:s.heading});return s;
 }
 function toggle(){settings.mode=settings.mode==='level'?'acro':'level';return settings.mode;}
 function reset(ride){if(ride)states.delete(ride);}
 return {step,toggle,reset,settings,profiles,rate,state:ride=>states.get(ride)};
})();
