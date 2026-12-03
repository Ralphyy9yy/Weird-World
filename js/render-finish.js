/* Gentle contact shading gives small voxel blocks depth without an external postprocess library. */
window.WWRenderFactory=(renderer,scene,camera)=>{
 const size=new THREE.Vector2();renderer.getDrawingBufferSize(size);
 const target=new THREE.WebGLRenderTarget(size.x,size.y,{minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:true});
 target.texture.encoding=THREE.sRGBEncoding;target.depthTexture=new THREE.DepthTexture(size.x,size.y,THREE.UnsignedIntType);
 const post=new THREE.Scene(),ortho=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
 const material=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{image:{value:target.texture},depth:{value:target.depthTexture},pixel:{value:new THREE.Vector2(1/size.x,1/size.y)},near:{value:camera.near},far:{value:camera.far}},vertexShader:'varying vec2 uv0;void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`
 varying vec2 uv0;uniform sampler2D image;uniform sampler2D depth;uniform vec2 pixel;uniform float near;uniform float far;
 float distanceAt(vec2 uv){float z=texture2D(depth,uv).x*2.-1.;return 2.*near*far/(far+near-z*(far-near));}
 void main(){
  vec3 color=texture2D(image,uv0).rgb;float center=distanceAt(uv0);float shade=0.;
  for(int i=0;i<8;i++){float angle=float(i)*.785398;vec2 offset=vec2(cos(angle),sin(angle))*pixel*7.;float delta=center-distanceAt(uv0+offset);shade+=smoothstep(.15,.45,delta)*(1.-smoothstep(.7,2.5,delta));}
  color*=1.-min(.28,shade*.047);
  float luma=dot(color,vec3(.2126,.7152,.0722));
  color=mix(vec3(luma),color,.94);
  color=mix(color*vec3(.96,.99,1.015),color*vec3(1.035,1.012,.96),smoothstep(.18,.85,luma));
  color=(color-.42)*1.045+.42;
  vec3 bloom=vec3(0.);for(int i=0;i<4;i++){float a=float(i)*1.5708;bloom+=max(texture2D(image,uv0+vec2(cos(a),sin(a))*pixel*3.).rgb-.82,0.);}
  color+=bloom*.045;
  float vignette=1.-dot(uv0-.5,uv0-.5)*.14;color*=vignette;
  gl_FragColor=vec4(color,1.);
 }`});post.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),material));
 const api={drawCalls:0,render(){renderer.getDrawingBufferSize(size);if(size.x!==target.width||size.y!==target.height){target.setSize(size.x,size.y);material.uniforms.pixel.value.set(1/size.x,1/size.y);}renderer.setRenderTarget(target);renderer.render(scene,camera);api.drawCalls=renderer.info.render.calls;renderer.setRenderTarget(null);renderer.render(post,ortho);}};return api;
};
