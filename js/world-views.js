/* Render map and preview views from the exact scene used for gameplay. */
window.WWWorldViews={capture(renderer,scene,sun,{world,player,bounds,district,topDown=false,width=640,height=360,hide=[]}){
 const saved=[],remember=(o,visible)=>{if(o){saved.push([o,o.visible]);o.visible=visible;}};
 const previousTarget=renderer.getRenderTarget(),fog=scene.fog,background=scene.background;
 const lightPosition=sun.position.clone(),lightTarget=sun.target.position.clone(),shadow=sun.shadow.camera;
 const shadowBounds={left:shadow.left,right:shadow.right,top:shadow.top,bottom:shadow.bottom,far:shadow.far};
 const target=new THREE.WebGLRenderTarget(width,height,{minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter});target.texture.encoding=THREE.sRGBEncoding;
 try{
  for(const chunk of world.chunks){remember(chunk.group,true);chunk.moving.forEach(m=>remember(m,true));}
  for(const zone of world.imported?.zones.values()||[])remember(zone.native.group,!!bounds&&zone.d.x>=bounds.minX&&zone.d.x<=bounds.maxX&&zone.d.z>=bounds.minZ&&zone.d.z<=bounds.maxZ);
  for(const v of world.vehicles)if(v.sourceId&&bounds&&v.x>=bounds.minX&&v.x<=bounds.maxX&&v.z>=bounds.minZ&&v.z<=bounds.maxZ)remember(v.mesh,true);
  world.group.traverse(o=>{if(o.isSprite||o.userData.adventureCourse||o.userData.mapHide)remember(o,false);});
  remember(player,false);hide.forEach(o=>remember(o,false));scene.fog=null;
  let view;
  if(topDown){
   const x=(bounds.minX+bounds.maxX)/2,z=(bounds.minZ+bounds.maxZ)/2,w=bounds.maxX-bounds.minX,h=bounds.maxZ-bounds.minZ;
   view=new THREE.OrthographicCamera(-w/2,w/2,h/2,-h/2,.1,800);view.position.set(x,400,z);view.up.set(0,0,-1);view.lookAt(x,0,z);scene.background=new THREE.Color('#294e60');
   sun.position.set(x-180,300,z-140);sun.target.position.set(x,0,z);const extent=Math.max(220,w*.7,h*.7);shadow.left=shadow.bottom=-extent;shadow.right=shadow.top=extent;shadow.far=1600;
  }else{
   view=new THREE.PerspectiveCamera(52,width/height,.1,220);const d=district;
   const shots={hub:[26,27,47,0,7,-20],town:[27,21,39,0,4,-8],toast:[26,20,35,-1,5,-9],library:[0,14,29,0,7,-13],sea:[29,24,35,0,4,-8],gravity:[30,12,39,0,10,0],space:[24,23,32,0,6,-8],storm:[24,20,35,0,3,0],blocky:[45,105,50,0,2,0]};
   const a=shots[d.id];view.position.set(d.x+a[0],a[1],d.z+a[2]);view.lookAt(d.x+a[3],a[4],d.z+a[5]);sun.position.set(d.x-65,75,d.z-45);sun.target.position.set(d.x,6,d.z);
  }
  shadow.updateProjectionMatrix();sun.target.updateMatrixWorld();view.updateMatrixWorld();renderer.setRenderTarget(target);renderer.clear();renderer.render(scene,view);
  const pixels=new Uint8Array(width*height*4);renderer.readRenderTargetPixels(target,0,0,width,height,pixels);
  const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;const context=canvas.getContext('2d'),data=context.createImageData(width,height);
  for(let y=0;y<height;y++)data.data.set(pixels.subarray((height-y-1)*width*4,(height-y)*width*4),y*width*4);
  context.putImageData(data,0,0);return canvas;
 }finally{
  for(let i=saved.length-1;i>=0;i--)saved[i][0].visible=saved[i][1];scene.fog=fog;scene.background=background;sun.position.copy(lightPosition);sun.target.position.copy(lightTarget);sun.target.updateMatrixWorld();Object.assign(shadow,shadowBounds);shadow.updateProjectionMatrix();renderer.setRenderTarget(previousTarget);target.dispose();
 }
}};
