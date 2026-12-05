/* Compress travel gaps while retaining the size of buildings, characters and rides. */
window.WWCompactWorld=(()=>{
 const axis=v=>{const a=Math.abs(v),sign=Math.sign(v);return a<=32?v:sign*(a>=53?a-15:32+(a-32)*6/21);};
 const inverseAxis=v=>{const a=Math.abs(v),sign=Math.sign(v);return a<=32?v:sign*(a>=38?a+15:32+(a-32)*21/6);};
 const core=(x,z)=>Math.abs(x)<170&&Math.abs(z)<180;
 const point=(x,z)=>(x< -105&&z< -105)?{x:x+15,z:z+15}:core(x,z)?{x:axis(x),z:axis(z)}:{x,z};
 const inverse=(x,z)=>core(x,z)?{x:inverseAxis(x),z:inverseAxis(z)}:{x,z};
 const base=WWWorlds.buildRealm;
 WWWorlds.buildRealm=(...args)=>{
  const world=base(...args),root=world.group,handled=new Set(),matrix=new THREE.Matrix4(),position=new THREE.Vector3(),quaternion=new THREE.Quaternion(),scale=new THREE.Vector3();root.updateMatrixWorld(true);
  // Whole district groups move rigidly; their local models and animations retain their dimensions.
  for(const chunk of world.chunks){const p=point(chunk.x,chunk.z);chunk.group.position.x+=p.x-chunk.x;chunk.group.position.z+=p.z-chunk.z;chunk.x=p.x;chunk.z=p.z;handled.add(chunk.group);}
  const items=new Set();for(const key of ['vehicles','npcs','collectibles','interactables'])for(const item of world[key]){if(items.has(item))continue;items.add(item);const p=point(item.x,item.z);if(item.mesh){item.mesh.position.x+=p.x-item.x;item.mesh.position.z+=p.z-item.z;handled.add(item.mesh);}Object.assign(item,p);}
  for(const dr of world.dragons){const p=point(dr.cx||0,dr.cz||0);dr.cx=p.x;dr.cz=p.z;handled.add(dr.mesh);}
  // Decorative batches contain geometry for several islands: translate each instance independently.
  const visit=o=>{if(handled.has(o))return;if(o.isInstancedMesh){for(let i=0;i<o.count;i++){o.getMatrixAt(i,matrix);matrix.decompose(position,quaternion,scale);const global=o.localToWorld(position.clone()),p=point(global.x,global.z);
      if((o.userData.continuousSurface||o.parent?.userData.terrainSurface)&&core(global.x,global.z)){
       const worldScale=o.getWorldScale(new THREE.Vector3()),width=scale.x*worldScale.x,depth=scale.z*worldScale.z;
       const left=axis(global.x-width/2),right=axis(global.x+width/2),near=axis(global.z-depth/2),far=axis(global.z+depth/2);
       p.x=(left+right)/2;p.z=(near+far)/2;scale.x*=(right-left)/width;scale.z*=(far-near)/depth;
      }
      global.x=p.x;global.z=p.z;o.worldToLocal(global);matrix.compose(global,quaternion,scale);o.setMatrixAt(i,matrix);}o.instanceMatrix.needsUpdate=true;o.frustumCulled=false;return;}
   if(o.isMesh||o.isSprite){if(o.geometry&&!o.geometry.boundingBox)o.geometry.computeBoundingBox();const center=o.geometry?.boundingBox?.getCenter(new THREE.Vector3())||new THREE.Vector3(),global=o.localToWorld(center),p=point(global.x,global.z),delta=new THREE.Vector3(p.x-global.x,0,p.z-global.z);const origin=o.getWorldPosition(new THREE.Vector3()).add(delta);o.parent.worldToLocal(origin);o.position.copy(origin);return;}
   [...o.children].forEach(visit);
  };[...root.children].forEach(visit);
  for(const key of ['colliders','solids'])for(const item of world[key])Object.assign(item,point(item.x,item.z));
  for(const ramp of world.ramps){ramp.x=axis(ramp.x);ramp.startZ=axis(ramp.startZ);ramp.endZ=axis(ramp.endZ);}
  for(const name of ['groundHeight','waterHeight','naturalLand','nativeBlocked']){const fn=world[name];if(fn)world[name]=(x,z,...rest)=>{const p=inverse(x,z);return fn(p.x,p.z,...rest);};}
  for(const d of WWWorlds.DISTRICTS.filter(d=>!d.imported)){const old={x:d.x,z:d.z};Object.assign(d,point(d.x,d.z));if(d.entry)Object.assign(d.entry,point(d.entry.x,d.entry.z));for(const game of WWAdventures.forDistrict(d.id)){const dx=d.x-old.x,dz=d.z-old.z;game.start[0]+=dx;game.start[2]+=dz;for(const p of game.points){p[0]+=dx;p[2]+=dz;}}const station=WWPlaces.getStation(d.id);if(station)Object.assign(station,point(station.x,station.z));}
  root.updateMatrixWorld(true);world.compact={spacing:70,spaceDistance:85};
  return window.WWMapIsland?WWMapIsland.apply(world):world;
 };
 return {point,inverse};
})();
