/* Reusable, bounded voxel exhaust and tyre dust; one draw call for the trail. */
window.WWBikeEffects=function(scene){
  const capacity=160,dummy=new THREE.Object3D(),local=new THREE.Vector3();
  const palette=[0x38bef8,0xfb933c,0xd6c5a5].map(c=>new THREE.Color(c));
  const mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false}),capacity);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);mesh.frustumCulled=false;mesh.name='Motorcycle exhaust and tyre dust';scene.add(mesh);
  const particles=Array.from({length:capacity},()=>({position:new THREE.Vector3(),velocity:new THREE.Vector3(),life:0,maxLife:1,size:0}));
  let cursor=0,carry=0,lastBike=null,emitted=0,active=0;
  for(let i=0;i<capacity;i++){dummy.scale.setScalar(0);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,palette[0]);}
  function outlets(bike){
    if(bike.mesh.userData.exhaustGlow)return bike.mesh.userData.exhaustGlow;
    const group=new THREE.Group();group.name='Flight exhaust glow';
    for(const x of [-.39,.39]){
      const flame=new THREE.Mesh(new THREE.BoxGeometry(.15,.15,.65),new THREE.MeshBasicMaterial({color:0x65eaff,toneMapped:false}));
      flame.position.set(x,.53,-1.22);group.add(flame);
      const core=new THREE.Mesh(new THREE.BoxGeometry(.08,.08,.38),new THREE.MeshBasicMaterial({color:0xffe3a1,toneMapped:false}));core.position.set(x,.53,-1.12);group.add(core);
    }
    bike.mesh.add(group);bike.mesh.userData.exhaustGlow=group;return group;
  }
  function emit(bike,side,flight,speed){
    const p=particles[cursor],index=cursor;cursor=(cursor+1)%capacity;
    local.set(side,flight?.53:.16,flight?-1.38:-1.18);bike.mesh.localToWorld(local);p.position.copy(local);
    p.velocity.set(-Math.sin(bike.ry)*(flight?4:1)+(Math.random()-.5)*1.5,flight?.3+Math.random()*.6:1+Math.random(),-Math.cos(bike.ry)*(flight?4:1)+(Math.random()-.5)*1.5);
    p.life=p.maxLife=flight?.5:.6;p.size=flight?.20+Math.random()*.10:.17+Math.random()*.12;
    mesh.setColorAt(index,palette[flight?(Math.random()<.55?0:1):2]);emitted++;
  }
  return {
    update(dt,bike,grounded,speed){
      if(lastBike&&lastBike!==bike)outlets(lastBike).visible=false;
      lastBike=bike;
      const flight=!!bike?.bikeFlying;
      if(bike){const glow=outlets(bike);glow.visible=flight;glow.scale.z=.9+Math.sin(performance.now()*.035)*.12+Math.min(1,speed/20)*.25;}
      const emitting=bike&&(flight||(grounded&&speed>5));
      if(emitting){carry+=dt*(flight?65:24);while(carry>=1){carry--;if(flight){emit(bike,-.39,true,speed);emit(bike,.39,true,speed);}else emit(bike,(Math.random()-.5)*.3,false,speed);}}else carry=0;
      active=0;
      for(let i=0;i<capacity;i++){
        const p=particles[i];p.life=Math.max(0,p.life-dt);
        if(p.life>0){active++;p.velocity.y-=dt*2;p.position.addScaledVector(p.velocity,dt);dummy.position.copy(p.position);dummy.rotation.set(p.life*2,p.life*3,0);dummy.scale.setScalar(p.size*p.life/p.maxLife);}else dummy.scale.setScalar(0);
        dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;mesh.visible=active>0;
    },
    state(){return {active,emitted,capacity,flightGlow:!!lastBike?.mesh.userData.exhaustGlow?.visible};}
  };
};

