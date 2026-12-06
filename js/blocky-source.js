/* Imported from the user-supplied Blocky World (14 worlds).html.
 * Original terrain builders, scenery, characters, rides and animations are isolated per district.
 * Normalized-source SHA-256: 4907ae0621a3cf1f1037d206965c83fe0472b2f2007dff3f1768b605b5a7e92d */
window.BlockyWorldSource=function(id,options={}) {
const renderer={capabilities:{getMaxAnisotropy:()=>4}};
const camera=new THREE.PerspectiveCamera(),scene=new THREE.Scene();
const STYLES={},AMBS={},isTouch=false;let ac=null,sfxBus=null,musicBus=null,T=0,yaw=0,runT=false,jumpHeld=false,downHeld=false;
const keys={},player={pos:new THREE.Vector3(),vehicle:null};
function stompSound(v){if(v>.35)try{WWAudio.sfx.land()}catch(e){}} /* was missing: riding the dino threw an error every step */
function tone(){} function nz(){} function roarSound(){WWAudio.sfx.dragon();} function whistle(){WWAudio.sfx.mount();} function exitVehicle(){}
const TAU=Math.PI*2,V3=THREE.Vector3,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t;
const angDiff=(a,b)=>{let d=(b-a)%TAU;if(d>Math.PI)d-=TAU;if(d<-Math.PI)d+=TAU;return d};

let rng=Math.random;
function seed(n){let a=n>>>0;rng=()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const rr=(a,b)=>a+rng()*(b-a),rp=a=>a[rng()*a.length|0],rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0];
function hash2(x,z,s){let h=(Math.imul(x|0,374761393)+Math.imul(z|0,668265263)+Math.imul(s|0,1442695041))|0;h=Math.imul(h^(h>>>13),1274126177);h^=h>>>16;return(h>>>0)/4294967296}
function vnoise(x,z,s){const xi=Math.floor(x),zi=Math.floor(z),xf=x-xi,zf=z-zi,u=xf*xf*(3-2*xf),v=zf*zf*(3-2*zf);
  const a=hash2(xi,zi,s),b=hash2(xi+1,zi,s),c=hash2(xi,zi+1,s),d=hash2(xi+1,zi+1,s);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v}
function fbm(x,z,s,o=4){let t=0,a=.5,f=1,n=0;for(let i=0;i<o;i++){t+=a*vnoise(x*f,z*f,s+i*17);n+=a;a*=.5;f*=2}return t/n}

/* block texture: a 1 m grid with a little speckle, multiplied by vertex colours */
const blockTex=(()=>{const c=document.createElement('canvas');c.width=c.height=32;const x=c.getContext('2d');
  x.fillStyle='#fff';x.fillRect(0,0,32,32);
  for(let i=0;i<170;i++){const v=Math.random()<.5?0:255;x.fillStyle=`rgba(${v},${v},${v},${Math.random()*.07})`;x.fillRect(Math.random()*32|0,Math.random()*32|0,2,2)}
  x.fillStyle='rgba(0,0,0,.15)';x.fillRect(0,0,32,1);x.fillRect(0,0,1,32);x.fillStyle='rgba(255,255,255,.1)';x.fillRect(1,1,31,1);x.fillRect(1,1,1,31);
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.NearestFilter;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return t})();
const worldMat=new THREE.MeshLambertMaterial({map:blockTex,vertexColors:true});
const glowMat=new THREE.MeshBasicMaterial({vertexColors:true});
const SHARED=new Set([worldMat,glowMat]);

/* geometry accumulator */
class Geo{
  constructor(){this.p=[];this.n=[];this.c=[];this.u=[];this.i=[];this.v=0}
  quad(a,b,c,d,n,ca,cb,cc,cd,ua,ub,uc,ud){
    const P=this.p,N=this.n,C=this.c,U=this.u,v=this.v;
    P.push(a[0],a[1],a[2],b[0],b[1],b[2],c[0],c[1],c[2],d[0],d[1],d[2]);
    for(let k=0;k<4;k++)N.push(n[0],n[1],n[2]);
    C.push(ca[0],ca[1],ca[2],cb[0],cb[1],cb[2],cc[0],cc[1],cc[2],cd[0],cd[1],cd[2]);
    U.push(ua[0],ua[1],ub[0],ub[1],uc[0],uc[1],ud[0],ud[1]);
    this.i.push(v,v+1,v+2,v,v+2,v+3);this.v+=4;
  }
  mesh(mat){
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(this.n,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(this.u,2));
    g.setIndex(this.v>65000?new THREE.Uint32BufferAttribute(this.i,1):new THREE.Uint16BufferAttribute(this.i,1));
    g.computeBoundingSphere();return new THREE.Mesh(g,mat||worldMat);
  }
}
const _c=new THREE.Color(),_m=new THREE.Matrix4(),_q=new THREE.Quaternion(),_e=new THREE.Euler(),_s=new V3(),_p=new V3(),_v=new V3();
function rgb(c,k=1){_c.set(c).convertSRGBToLinear();return[_c.r*k,_c.g*k,_c.b*k]}
/* box: [w,h,d,colour,x,y,z,rx,ry,rz,grid] centred at x,y,z */
const BOXF=[ // corner signs for each face (a,b,c,d), normal, uv axes
  [[1,-1,1],[1,-1,-1],[1,1,-1],[1,1,1],[1,0,0],'z','y'],
  [[-1,-1,-1],[-1,-1,1],[-1,1,1],[-1,1,-1],[-1,0,0],'z','y'],
  [[-1,1,-1],[-1,1,1],[1,1,1],[1,1,-1],[0,1,0],'x','z'],
  [[-1,-1,-1],[1,-1,-1],[1,-1,1],[-1,-1,1],[0,-1,0],'x','z'],
  [[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1],[0,0,1],'x','y'],
  [[1,-1,-1],[-1,-1,-1],[-1,1,-1],[1,1,-1],[0,0,-1],'x','y']];
const UVQ=[[0,0],[1,0],[1,1],[0,1]];
function addBox(G,b){
  const [w,h,d,col,x,y,z,rx=0,ry=0,rz=0,gr=0]=b;
  _e.set(rx,ry,rz);_q.setFromEuler(_e);const rot=rx||ry||rz;
  const cc=rgb(col),hw=w/2,hh=h/2,hd=d/2,dims={x:w,y:h,z:d};
  for(const f of BOXF){
    const pts=[];
    for(let k=0;k<4;k++){const s=f[k];_v.set(s[0]*hw,s[1]*hh,s[2]*hd);if(rot)_v.applyQuaternion(_q);pts.push([_v.x+x,_v.y+y,_v.z+z])}
    _v.set(f[4][0],f[4][1],f[4][2]);if(rot)_v.applyQuaternion(_q);
    const uv=gr?UVQ.map(q=>[q[0]*dims[f[5]]/gr,q[1]*dims[f[6]]/gr]):[[.5,.5],[.5,.5],[.5,.5],[.5,.5]];
    G.quad(pts[0],pts[1],pts[2],pts[3],[_v.x,_v.y,_v.z],cc,cc,cc,cc,uv[0],uv[1],uv[2],uv[3]);
  }
}
function partMesh(list,glow){const G=new Geo();for(const b of list)addBox(G,b);const m=G.mesh(glow?glowMat:worldMat);return m}

/* ================= world state ================= */
let N=160,HALF=80,CELL=1;
let H=null,L=null;            // heightmap, current level
let world=null;               // THREE.Group for the level
let solids=[],sgrid=new Map(),lightCands=[],vehicles=[],npcs=[],anims=[],water=null,waterT={value:0};
let decor=[];                // decorative boxes seen while building (checked for missing colliders afterwards)
let SG=null,GG=null;          // static geo accumulators while building
function terrH(x,z){const ix=Math.floor(x/CELL+HALF),iz=Math.floor(z/CELL+HALF);if(ix<0||iz<0||ix>=N||iz>=N)return L.edge;return H[iz*N+ix]}
const skey=(ix,iz)=>(ix+64)*512+(iz+64);
function solid(x0,y0,z0,x1,y1,z1){
  const s=[Math.min(x0,x1),Math.min(y0,y1),Math.min(z0,z1),Math.max(x0,x1),Math.max(y0,y1),Math.max(z0,z1)];solids.push(s);
  for(let ix=Math.floor(s[0]/8);ix<=Math.floor(s[3]/8);ix++)for(let iz=Math.floor(s[2]/8);iz<=Math.floor(s[5]/8);iz++){const k=skey(ix,iz);if(!sgrid.has(k))sgrid.set(k,[]);sgrid.get(k).push(s)}
}
/* Solid-looking decoration (tree trunks, posts, rocks, walls, props) that the level forgot to make solid gets a simple box
   collider, so walking and every ride respect it. Overhead decoration (awnings, canopies) only counts for flying. */
function autoSolidify(){
  let added=0;
  for(const b of decor){
    const [w,h,d,,x,y,z,rx,ry,rz]=b;
    if(Math.abs(rx)>.15||Math.abs(rz)>.15||h<.8||w>80||d>80)continue;
    const c=Math.abs(Math.cos(ry)),sn=Math.abs(Math.sin(ry)),hw=(w*c+d*sn)/2,hd=(w*sn+d*c)/2,bot=y-h/2,top=y+h/2;
    if(top>400)continue;
    const gr=groundAt(x,z,bot+.3);
    const attached=bot<gr+1.2;
    if(!(attached?(top-gr>=1&&Math.max(hw,hd)>=.15):(bot<gr+25&&Math.min(hw,hd)>=.75)))continue;
    let covered=false;for(const s of cellSolids(x,z)){if(x>s[0]-.2&&x<s[3]+.2&&z>s[2]-.2&&z<s[5]+.2&&bot<s[4]&&top>s[1]){covered=true;break}}
    if(covered)continue;
    solid(x-hw,attached?Math.min(bot,gr):bot,z-hd,x+hw,top,z+hd);added++;
  }
  decor=[];return added;
}
function cellSolids(x,z){return sgrid.get(skey(Math.floor(x/8),Math.floor(z/8)))||[]}
/* decorative box, solid box, glowing box */
function B(w,h,d,c,x,y,z,o){if(options.integrated&&id==='india'&&w===16&&h===14&&Math.abs(z+78)<.01){B(2,14,6,c,-7,8,z,o);B(2,14,6,c,7,8,z,o);B(12,3,6,c,0,13.5,z,o);return;}const b=[w,h,d,c,x,y,z,o&&o.rx||0,o&&o.ry||0,o&&o.rz||0,o&&o.g||0];if(options.integrated&&!(o&&(o.solid||o.glow||o.nosolid)))decor.push(b);addBox(o&&o.glow?GG:SG,b);if(o&&o.solid)solid(x-w/2,y-h/2,z-d/2,x+w/2,y+h/2,z+d/2)}
function S(w,h,d,c,x,y,z,o){B(w,h,d,c,x,y,z,Object.assign({solid:true},o))}
function GL(w,h,d,c,x,y,z,o){B(w,h,d,c,x,y,z,Object.assign({glow:true},o))}
/* highest walkable surface under (x,z) that is not far above y */
function groundAt(x,z,y=999){
  let g=terrH(x,z);
  for(const s of cellSolids(x,z))if(x>s[0]&&x<s[3]&&z>s[2]&&z<s[5]&&s[4]<=y+0.7&&s[4]>g)g=s[4];
  return g;
}
function hitWall(x,z,y,r,step=1.05){
  for(const [dx,dz] of [[r,0],[-r,0],[0,r],[0,-r],[r*.7,r*.7],[-r*.7,r*.7],[r*.7,-r*.7],[-r*.7,-r*.7]])if(terrH(x+dx,z+dz)>y+step)return true;
  for(const s of cellSolids(x,z)){
    if(s[4]<=y+step-0.35||s[1]>=y+1.75)continue;
    const cx=clamp(x,s[0],s[3]),cz=clamp(z,s[2],s[5]);if((cx-x)**2+(cz-z)**2<r*r)return true;
  }
  return false;
}
function inBounds(x,z,m=1.5){return Math.abs(x)<HALF*CELL-m&&Math.abs(z)<HALF*CELL-m}
function inWater(x,z){return L.water>-50&&(!L.waterZone||L.waterZone(x,z))}

/* ================= terrain mesher ================= */
const AO=[1,.8,.68,.56];
function buildTerrain(){
  H=new Float32Array(N*N);const TC=new Array(N*N),SC=new Array(N*N);const BT=L.floating?new Float32Array(N*N):null;const VOID=L.voidY??-1e9;
  for(let iz=0;iz<N;iz++)for(let ix=0;ix<N;ix++){const i=iz*N+ix,r=L.terrain((ix-HALF+.5)*CELL,(iz-HALF+.5)*CELL);H[i]=Math.floor(r[0]/CELL+1e-6)*CELL;TC[i]=r[1];SC[i]=r[2];if(BT)BT[i]=H[i]<VOID?1e9:Math.floor((r[3]??-1e9)/CELL)*CELL}
  const hAt=(ix,iz)=>(ix<0||iz<0||ix>=N||iz>=N)?L.edge:H[iz*N+ix];
  const bAt=(ix,iz)=>(!BT||ix<0||iz<0||ix>=N||iz>=N)?(BT?1e9:-1e9):BT[iz*N+ix];
  const G=new Geo();
  for(let iz=0;iz<N;iz++)for(let ix=0;ix<N;ix++){
    const i=iz*N+ix,h=H[i];if(h<VOID)continue;
    const x0=(ix-HALF)*CELL,z0=(iz-HALF)*CELL,x1=x0+CELL,z1=z0+CELL,bt=BT?BT[i]:-1e9;
    const j=.93+hash2(ix,iz,7)*.13,top=rgb(TC[i],j);
    const occ=(dx,dz)=>{const s1=hAt(ix+dx,iz)>h?1:0,s2=hAt(ix,iz+dz)>h?1:0,c=hAt(ix+dx,iz+dz)>h?1:0;return s1&&s2?3:s1+s2+c};
    const o=[occ(-1,-1),occ(-1,1),occ(1,1),occ(1,-1)].map(k=>AO[k]);
    const tc=k=>[top[0]*o[k],top[1]*o[k],top[2]*o[k]];
    G.quad([x0,h,z0],[x0,h,z1],[x1,h,z1],[x1,h,z0],[0,1,0],tc(0),tc(1),tc(2),tc(3),[0,0],[0,1],[1,1],[1,0]);
    const sc=SC[i];
    for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const nh0=hAt(ix+dx,iz+dz),nb=bAt(ix+dx,iz+dz),nvoid=nh0<VOID,nh=nvoid?-1e9:nh0;
      const segs=[];if(nh<h)segs.push([Math.max(nh,bt),h]);if(BT&&!nvoid&&nb>bt&&nb<h)segs.push([bt,Math.min(nb,h)]);
      const emit=(y0,y1,col,dark)=>{
        const cb=rgb(col,j*dark),ct=rgb(col,j);let a,b,c,d,n;
        if(dx===1){a=[x1,y0,z1];b=[x1,y0,z0];c=[x1,y1,z0];d=[x1,y1,z1];n=[1,0,0]}
        else if(dx===-1){a=[x0,y0,z0];b=[x0,y0,z1];c=[x0,y1,z1];d=[x0,y1,z0];n=[-1,0,0]}
        else if(dz===1){a=[x0,y0,z1];b=[x1,y0,z1];c=[x1,y1,z1];d=[x0,y1,z1];n=[0,0,1]}
        else{a=[x1,y0,z0];b=[x0,y0,z0];c=[x0,y1,z0];d=[x1,y1,z0];n=[0,0,-1]}
        G.quad(a,b,c,d,n,cb,cb,ct,ct,[0,y0/CELL],[1,y0/CELL],[1,y1/CELL],[0,y1/CELL]);
      };
      for(const [lo0,hi] of segs){if(hi-lo0<1e-6)continue;
        if(typeof sc==='function'){for(let y=Math.max(lo0,hi-40);y<hi-1e-6;y+=CELL)emit(y,y+CELL,sc(y,ix,iz,h),y>=h-CELL-1e-6?.97:.9)}
        else{const lo=Math.max(lo0,hi-60);emit(lo,hi,sc,hi-lo>2?.7:.86)}}
    }
    if(BT&&bt>-1e8){const bc=rgb(typeof sc==='function'?sc(bt,ix,iz,h):sc,.55*j);G.quad([x0,bt,z0],[x1,bt,z0],[x1,bt,z1],[x0,bt,z1],[0,-1,0],bc,bc,bc,bc,[0,0],[1,0],[1,1],[0,1])}
  }
  const m=G.mesh(worldMat);m.receiveShadow=true;m.castShadow=true;world.add(m);
}
/* water with gentle faceted waves done in the vertex shader */
function waveY(x,z,t){return(Math.sin(x*.25+t*1.3)+Math.sin(z*.21+t*1.1)*.8+Math.sin((x+z)*.11+t*.7)*.6)*L.waveAmp}
function buildWater(){
  const wb=L.waterBox||[0,0,560,560];const g=new THREE.PlaneGeometry(wb[2],wb[3],Math.max(8,Math.round(wb[2]/3.3)),Math.max(8,Math.round(wb[3]/3.3)));g.rotateX(-Math.PI/2);g.translate(wb[0],0,wb[1]);
  const m=new THREE.MeshPhongMaterial({color:L.waterCol,transparent:true,opacity:.86,shininess:90,specular:0x9fc8ff,flatShading:true});
  m.onBeforeCompile=sh=>{sh.uniforms.uT=waterT;sh.uniforms.uA={value:L.waveAmp};
    sh.vertexShader='uniform float uT;uniform float uA;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvec4 wp=modelMatrix*vec4(transformed,1.);transformed.y+=(sin(wp.x*.25+uT*1.3)+sin(wp.z*.21+uT*1.1)*.8+sin((wp.x+wp.z)*.11+uT*.7)*.6)*uA;')};
  water=new THREE.Mesh(g,m);water.position.y=L.water;water.receiveShadow=true;world.add(water);
}


const parts=[];let partI=0;
function puff(x,y,z,col,n=1,size=.5,vy=1.2,spread=.4,grow=1.6){if(!world)return;for(let k=0;k<n;k++){let p;if(parts.length<48){const m=new THREE.Mesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshBasicMaterial({color:col,transparent:true,depthWrite:false}));world.add(m);p={m,v:new V3(),life:0,s:1,grow:1};parts.push(p);}else p=parts[partI++%parts.length];p.m.visible=true;p.m.material.color.set(col).convertSRGBToLinear();p.m.position.set(x+rnd(-spread,spread),y,z+rnd(-spread,spread));p.v.set(rnd(-.4,.4),vy,rnd(-.4,.4));p.life=1;p.s=size;p.grow=grow;}}
function updateParts(dt){for(const p of parts)if(p.life>0){p.life-=dt*.7;p.m.visible=p.life>0;p.m.position.addScaledVector(p.v,dt);p.m.scale.setScalar(p.s*(1+(1-p.life)*p.grow));p.m.material.opacity=Math.max(0,p.life*.6);}}
/* ================= signs ================= */
function signTex(lines,fg,bg,w=512,h=128){
  const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');
  x.fillStyle=bg;x.fillRect(0,0,w,h);x.strokeStyle=fg;x.lineWidth=6;x.strokeRect(9,9,w-18,h-18);
  x.fillStyle=fg;x.textAlign='center';x.textBaseline='middle';
  if(lines.length===1){let fs=h*.56;const f=lines[0].font||'Rubik';x.font=`700 ${fs}px ${f}, Arial, sans-serif`;while(x.measureText(lines[0].t).width>w*.86&&fs>16){fs-=3;x.font=`700 ${fs}px ${f}, Arial, sans-serif`}x.fillText(lines[0].t,w/2,h*.54)}
  else{let fs=h*.42;x.font=`700 ${fs}px ${lines[0].font||'Rubik'}, Arial, sans-serif`;while(x.measureText(lines[0].t).width>w*.86&&fs>14){fs-=3;x.font=`700 ${fs}px ${lines[0].font||'Rubik'}, Arial, sans-serif`}x.fillText(lines[0].t,w/2,h*.4);x.font=`700 ${h*.2}px Rubik, Arial, sans-serif`;x.globalAlpha=.85;x.fillText(lines[1].t,w/2,h*.77)}
  const t=new THREE.CanvasTexture(c);t.anisotropy=4;return t;
}
function sign(lines,fg,bg,w,h,x,y,z,ry,glow=true){
  const t=signTex(lines,fg,bg);const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),glow?new THREE.MeshBasicMaterial({map:t}):new THREE.MeshLambertMaterial({map:t}));
  m.position.set(x,y,z);m.rotation.y=ry;world.add(m);B(w+.2,h+.2,.12,'#2a2220',x-Math.sin(ry)*.08,y,z-Math.cos(ry)*.08,{ry});return m;
}
/* big block letters (5x7 font) */
const FONT={E:['11111','10000','10000','11110','10000','10000','11111'],'2':['01110','10001','00001','00010','00100','01000','11111'],W:['10001','10001','10001','10101','10101','11011','10001'],O:['01110','10001','10001','10001','10001','10001','01110'],R:['11110','10001','10001','11110','10100','10010','10001'],L:['10000','10000','10000','10000','10000','10000','11111'],D:['11110','10001','10001','10001','10001','10001','11110'],' ':['0','0','0','0','0','0','0']};
function bigText(str,cx,baseY,z,bs,col){
  const total=[...str].reduce((a,ch)=>a+(FONT[ch][0].length+1),0)-1;let x=cx-total*bs/2;
  for(const ch of str){const f=FONT[ch];for(let r=0;r<7;r++)for(let c=0;c<f[r].length;c++)if(f[r][c]==='1'){
      const px=x+(c+.5)*bs,py=baseY+(6-r+.5)*bs;B(bs,bs,bs*1.2,col,px,py,z,{g:bs});
      if(r===6){const gy=terrH(px,z);if(gy<baseY)B(bs*.5,baseY-gy,bs*.5,'#9aa0a8',px,(baseY+gy)/2,z)}
    }x+=(f[0].length+1)*bs}
}
/* ================= people ================= */
const pmats=new Map();
function PM(c,basic){const k=c+(basic?'b':'');if(!pmats.has(k)){const m=basic?new THREE.MeshBasicMaterial({color:c}):new THREE.MeshLambertMaterial({color:c});pmats.set(k,m);SHARED.add(m)}return pmats.get(k)}
const unitBox=new THREE.BoxGeometry(1,1,1);
function bx(w,h,d,c,x,y,z,p,basic){const m=new THREE.Mesh(unitBox,PM(c,basic));m.scale.set(w,h,d);m.position.set(x,y,z);p.add(m);return m}
const SKIN=['#f1c9a5','#e0ac80','#c68b5e','#8d5a3b','#5e3b26','#f6d7bf','#b57b52'];
const HAIR=['#1b1410','#3b2416','#6b4423','#a8722f','#d9c07a','#2a2a2a','#7a7a7a'];
const SHIRT=['#c0392b','#2e86de','#27ae60','#f39c12','#8e44ad','#16a085','#d35400','#e84393','#34495e','#f1c40f','#ecf0f1','#1abc9c','#7d5a3c'];
const PANTS=['#2c3e50','#34495e','#3d3d5c','#5d4037','#1f2a44','#4a5568','#6b6b6b'];
function person(o={}){
  const g=new THREE.Group();
  const skin=o.skin||pick(SKIN),hair=o.hair||pick(HAIR),shirt=o.shirt||pick(SHIRT),pants=o.pants||pick(PANTS),shoe=o.shoe||'#2a1d14';
  if(options.integrated&&window.WWEntities){const model=WWEntities.createCharacter('hero',{skin,hair,shirt,pants,shoes:shoe,bag:null,curly:!!o.curly,ponytail:!!o.long,beard:o.beard?hair:null,glasses:!!(o.glasses||o.shades),hat:o.hat?(o.hat==='straw'?'#d8b36a':o.capCol||'#c0392b'):null});const u=model.userData;return {g:model,legs:[u.legL,u.legR],arms:[u.armL,u.armR],torso:u.torso,head:u.head,phase:0,amp:0,enhanced:true,time:0};}

  const legs=[],arms=[];
  for(const s of[-1,1]){const hip=new THREE.Group();hip.position.set(s*.13,.8,0);g.add(hip);bx(.24,.8,.26,pants,0,-.4,0,hip);bx(.26,.13,.34,shoe,0,-.74,.03,hip);if(o.sneaker)bx(.27,.04,.35,'#f4f4f4',0,-.8,.03,hip);legs.push(hip)}
  const torso=new THREE.Group();torso.position.y=.8;g.add(torso);
  const tw=o.puffer?.6:.52,td=o.puffer?.38:.3;
  bx(tw,.62,td,shirt,0,.31,0,torso);
  if(o.puffer)for(const y of[.12,.32,.52])bx(tw+.02,.04,td+.02,'#000000',0,y,0,torso);
  if(o.shawl)bx(tw+.06,.24,td+.06,o.shawl,0,.5,0,torso);
  for(const s of[-1,1]){const sh=new THREE.Group();sh.position.set(s*(tw/2+.1),.58,0);torso.add(sh);bx(o.puffer?.24:.2,.6,o.puffer?.26:.22,shirt,0,-.24,0,sh);bx(.18,.14,.2,skin,0,-.58,0,sh);arms.push(sh)}
  const head=new THREE.Group();head.position.y=.62;torso.add(head);
  bx(.44,.44,.42,skin,0,.22,0,head);
  if(o.glasses||o.shades){for(const s of[-1,1]){bx(.16,.13,.03,'#0a0a0a',s*.1,.25,.222,head);if(!o.shades)bx(.06,.06,.02,'#ffffff',s*.1,.25,.24,head);bx(.02,.03,.2,'#0a0a0a',s*.225,.27,.12,head)}bx(.06,.03,.03,'#0a0a0a',0,.28,.222,head)}
  else for(const s of[-1,1])bx(.07,.07,.02,'#111',s*.1,.25,.215,head);
  bx(.13,.03,.02,'#7a3b2a',0,.1,.215,head);
  bx(.46,.12,.44,hair,0,.46,0,head);bx(.46,.3,.08,hair,0,.32,-.2,head);
  if(o.curly)for(let i=0;i<30;i++){const a=Math.random()*TAU;bx(.14,.14,.14,hair,Math.cos(a)*rnd(.1,.25),rnd(.44,.6),Math.sin(a)*rnd(.05,.22)-.02,head)}
  if(o.long)bx(.46,.5,.1,hair,0,.12,-.22,head);
  if(o.beard)bx(.44,.14,.04,hair,0,.06,.215,head);
  if(o.hat==='straw'){bx(.8,.06,.8,'#d8b36a',0,.52,0,head);bx(.48,.16,.46,'#d8b36a',0,.62,0,head);bx(.49,.05,.47,'#b03030',0,.56,0,head)}
  if(o.hat==='cap'){bx(.48,.14,.46,o.capCol||'#c0392b',0,.53,0,head);bx(.4,.04,.2,o.capCol||'#c0392b',0,.47,.3,head)}
  if(o.hat==='beanie')bx(.48,.2,.46,o.capCol||'#7a2a2a',0,.55,0,head);
  g.traverse(m=>{if(m.isMesh)m.castShadow=true});
  return {g,legs,arms,torso,head,phase:Math.random()*TAU,amp:0};
}
function animWalk(p,sp,dt,swim){
  if(p.enhanced){p.time+=dt;WWEntities.animateCharacter(p.g,p.time,sp,false);return;}
  if(sp>.05)p.phase+=dt*sp*(swim?2:3.6);
  p.amp+=((sp>.05?Math.min(1,sp/1.5)*(sp>5?.95:.6):0)-p.amp)*Math.min(1,dt*8);
  const s=Math.sin(p.phase),a=p.amp;
  if(swim){p.legs[0].rotation.set(-.3+s*.4,0,0);p.legs[1].rotation.set(-.3-s*.4,0,0);p.arms[0].rotation.set(-2.6+Math.sin(p.phase)*1.2,0,0);p.arms[1].rotation.set(-2.6+Math.sin(p.phase+Math.PI)*1.2,0,0);p.torso.rotation.x=.5;p.torso.position.y=.8;return}
  p.torso.rotation.x=0;
  p.legs[0].rotation.set(s*a,0,0);p.legs[1].rotation.set(-s*a,0,0);
  p.arms[0].rotation.set(-s*a*.9,0,0);p.arms[1].rotation.set(s*a*.9,0,0);
  p.torso.position.y=.8+Math.abs(Math.cos(p.phase))*.05*a;
}
function poseSit(p,drive){if(p.enhanced){WWEntities.animateCharacter(p.g,p.time||0,0,true);return;}p.legs.forEach(l=>l.rotation.set(-Math.PI/2+.15,0,0));p.arms.forEach(a=>a.rotation.set(drive?-1.15:-.4,0,0));p.torso.rotation.x=0;p.torso.position.y=.8}
function poseStand(p){if(p.enhanced){WWEntities.animateCharacter(p.g,p.time||0,0,false);return;}p.legs.forEach(l=>l.rotation.set(0,0,0));p.arms.forEach(a=>a.rotation.set(-.6,0,0));p.torso.rotation.x=0;p.torso.position.y=.8}

/* ================= scenery ================= */
const PINE=['#2f6b3a','#2a5e34','#356f3e','#23542e'],OAK=['#4f9a3c','#5aa844','#468d36','#3d7f30'];
function pine(x,z,s=1,snow){
  const y=terrH(x,z);if(y<=L.water+0.3)return;
  S(.5*s,2*s,.5*s,'#5a3a22',x,y+s,z);
  const tiers=[3.4,2.8,2.1,1.4,.7];
  tiers.forEach((w,i)=>{B(w*s,1.1*s,w*s,rp(PINE),x,y+(2+i*1.05+.55)*s,z);if(snow&&i>1)B(w*s*.9,.15*s,w*s*.9,'#f4f7fb',x,y+(2+i*1.05+1.12)*s,z)});
}
function oak(x,z,s=1,blossom){
  const y=terrH(x,z);if(y<=L.water+0.3)return;
  S(.6*s,3.2*s,.6*s,'#5b3b23',x,y+1.6*s,z);
  for(let i=0;i<14;i++){const a=rr(0,TAU),r=rr(0,1.6)*s;B(rr(1,1.8)*s,rr(.9,1.5)*s,rr(1,1.8)*s,blossom&&rng()<.25?rp(['#e58fb8','#f3a7c9']):rp(OAK),x+Math.cos(a)*r,y+(3.6+rr(-.6,1.2))*s,z+Math.sin(a)*r)}
}
function palm(x,z){
  const y=terrH(x,z);const lean=rr(0,TAU),k=rr(.15,.3);let px=x,pz=z,py=y;
  for(let i=0;i<9;i++){B(.45,.75,.45,i%2?'#8a6a45':'#7a5a38',px,py+.37,pz,{ry:lean});px+=Math.cos(lean)*k*i*.18;pz+=Math.sin(lean)*k*i*.18;py+=.72}
  solid(x-.3,y,z-.3,x+.3,y+2,z+.3);
  for(let i=0;i<7;i++){const a=i/7*TAU;B(.5,.12,2.6,i%2?'#3f9a3a':'#4caf42',px+Math.cos(a)*1.1,py+.1-.25,pz+Math.sin(a)*1.1,{ry:-a+Math.PI/2,rx:.35})}
  B(.3,.3,.3,'#6b4a2a',px+.25,py-.2,pz);B(.3,.3,.3,'#6b4a2a',px-.2,py-.25,pz+.2);
}
function rock(x,z,s=1){const y=terrH(x,z);B(1.4*s,.9*s,1.1*s,'#8f8c88',x,y+.4*s,z,{ry:rr(0,3),solid:true});B(.8*s,.6*s,.9*s,'#a3a09b',x+.5*s,y+.7*s,z+.2*s,{ry:rr(0,3)})}
function flowers(x,z,n=6){for(let i=0;i<n;i++){const fx=x+rr(-1.5,1.5),fz=z+rr(-1.5,1.5),y=terrH(fx,fz);B(.08,.35,.08,'#3c7a2a',fx,y+.17,fz);B(.22,.18,.22,rp(['#ffd34d','#ff7aa8','#ffffff','#b48cff','#ff6a3d']),fx,y+.42,fz)}}
function grassTufts(x,z,n=4){for(let i=0;i<n;i++){const fx=x+rr(-1,1),fz=z+rr(-1,1),y=terrH(fx,fz);B(.12,rr(.3,.6),.12,'#5aa83c',fx,y+.2,fz,{ry:rr(0,3)})}}
function lampPost(x,z,y,style=0,col='#ffcf7a'){
  y=y??terrH(x,z);
  if(style===1){S(.2,4.6,.2,'#1a1a1f',x,y+2.3,z);B(.5,.3,.5,'#1a1a1f',x,y+.15,z);for(const s of[-1,1]){B(.9,.08,.08,'#1a1a1f',x+s*.45,y+4.4,z);GL(.3,.4,.3,col,x+s*.85,y+4.1,z)}lightCands.push(new V3(x,y+4,z))}
  else{S(.22,5,.22,'#1d1f26',x,y+2.5,z);B(.6,.12,.6,'#1d1f26',x,y+5.06,z);GL(.4,.55,.4,col,x,y+4.72,z);lightCands.push(new V3(x,y+4.4,z))}
}
/* drifting clouds made of blocks */
function cloud(x,y,z,s=1){
  const G=new Geo();for(let i=0;i<9;i++)addBox(G,[rr(4,9)*s,rr(2,3.5)*s,rr(4,8)*s,i%3?'#ffffff':'#eef2f8',rr(-6,6)*s,rr(0,2.5)*s,rr(-4,4)*s]);
  const m=G.mesh(new THREE.MeshLambertMaterial({map:blockTex,vertexColors:true,emissive:0x666666}));m.position.set(x,y,z);m.userData.mapHide=true;world.add(m);
  anims.push(dt=>{m.position.x+=dt*1.2;if(m.position.x>180)m.position.x=-180});
}

/* ================= vehicles ================= */
function wheel(r,w,col,x,y,z,parent){const g=new THREE.Group();g.position.set(x,y,z);const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,w,12),PM(col));m.rotation.z=Math.PI/2;m.castShadow=true;g.add(m);const h=new THREE.Mesh(new THREE.CylinderGeometry(r*.45,r*.45,w+.02,8),PM('#9aa0a8'));h.rotation.z=Math.PI/2;g.add(h);parent.add(g);return g}
function addVehicle(v){v.g.traverse(m=>{if(m.isMesh)m.castShadow=true});world.add(v.g);vehicles.push(v);return v}
function carModel(type,col){
  const g=new THREE.Group(),body=new THREE.Group();g.add(body);const wheels=[];let p,seat=new THREE.Object3D(),name;
  if(type==='sports'){
    const O=col||'#f07a1f',K='#151515',GLS='#22314a';name='orange coupe';
    body.add(partMesh([[2.0,.55,4.4,O,0,.62,0],[2.04,.2,4.3,shade(O,.7),0,.36,0],[.26,.02,1.7,K,-.22,.905,1.25],[.26,.02,1.7,K,.22,.905,1.25],[1.7,.62,1.9,GLS,0,1.19,-.35],[1.62,.08,1.4,O,0,1.53,-.4],[.26,.02,1.4,K,-.22,1.58,-.4],[.26,.02,1.4,K,.22,1.58,-.4],[1.9,.08,.42,K,0,1.08,-2.05],[.08,.25,.08,K,-.7,.95,-2.05],[.08,.25,.08,K,.7,.95,-2.05],[1.2,.25,.06,K,0,.6,2.21],[.2,.12,.3,O,-1.08,1.0,.5],[.2,.12,.3,O,1.08,1.0,.5]]));
    body.add(partMesh([[.52,.14,.06,'#eaf6ff',-.62,.76,2.21],[.52,.14,.06,'#eaf6ff',.62,.76,2.21],[.5,.12,.06,'#ff2a2a',-.62,.8,-2.21],[.5,.12,.06,'#ff2a2a',.62,.8,-2.21]],true));
    for(const sx of[-1,1])for(const sz of[-1,1])wheels.push(wheel(.36,.32,'#141414',sx*.95,.36,sz*1.45,g));
    seat.position.set(.42,-.52,-.3);p={max:34,acc:15,turn:1.8,cam:7,r:.36};
  }else if(type==='jeep'){
    const R=col||'#d0302a',K='#1d1d1d';name='Jeep';
    body.add(partMesh([[2.0,.8,3.8,R,0,.95,0],[1.9,.14,1.35,R,0,1.42,1.2],[1.4,.55,.08,K,0,1.0,1.92],[.35,.25,1.1,K,-1.02,1.25,1.3],[.35,.25,1.1,K,1.02,1.25,1.3],[.35,.25,1.1,K,-1.02,1.25,-1.3],[.35,.25,1.1,K,1.02,1.25,-1.3],
      [.12,1.1,.12,K,-.86,1.9,-.45],[.12,1.1,.12,K,.86,1.9,-.45],[1.84,.12,.12,K,0,2.45,-.45],[.12,.12,1.5,K,-.86,2.45,-1.15],[.12,.12,1.5,K,.86,2.45,-1.15],[.12,1.1,.12,K,-.86,1.9,-1.85],[.12,1.1,.12,K,.86,1.9,-1.85],[1.84,.12,.12,K,0,2.45,-1.85],
      [1.9,.6,.06,'#2a3e5a',0,1.72,.55,-.25],[1.96,.08,.1,K,0,2.04,.47],[.6,.5,.6,'#2b2b2b',-.45,1.5,-.2],[.6,.5,.6,'#2b2b2b',.45,1.5,-.2],[.6,.7,.15,'#2b2b2b',-.45,1.75,-.55],[.6,.7,.15,'#2b2b2b',.45,1.75,-.55],[1.8,.45,.6,'#2b2b2b',0,1.45,-1.4],[2.04,.25,.25,K,0,.62,2.0],[2.04,.25,.25,K,0,.62,-1.98]]));
    for(let i=0;i<5;i++)body.add(partMesh([[.06,.45,.04,'#9aa0a8',-.5+i*.25,1.02,1.95]]));
    body.add(partMesh([[.32,.32,.06,'#fff6d8',-.56,1.15,1.95],[.32,.32,.06,'#fff6d8',.56,1.15,1.95],[.3,.15,.06,'#ff2a2a',-.7,1.1,-1.92],[.3,.15,.06,'#ff2a2a',.7,1.1,-1.92]],true));
    const sp=wheel(.45,.35,K,0,1.15,-2.15,body);sp.rotation.y=Math.PI/2;
    for(const sx of[-1,1])for(const sz of[-1,1])wheels.push(wheel(.48,.42,'#151515',sx*1.0,.48,sz*1.25,g));
    seat.position.set(.45,.95,-.1);p={max:24,acc:11,turn:1.9,cam:7.5,r:.48};
  }else if(type==='rickshaw'){
    const Y='#f3c21b',Gr='#2f8a4a',K='#1d1d1d';name='auto-rickshaw';
    body.add(partMesh([[1.5,.5,2.3,Gr,0,.6,-.1],[.95,1.0,.6,Gr,0,.95,1.15],[1.3,.08,.06,'#cfe3f0',0,1.65,1.12,-.2],[1.6,.12,2.5,K,0,2.15,-.2],[1.62,.08,2.52,Y,0,2.06,-.2],[.06,1.1,1.6,Y,-.78,1.55,-.5],[.06,1.1,1.6,Y,.78,1.55,-.5],[1.5,1.1,.06,Y,0,1.55,-1.32],[1.3,.4,.6,'#5a3a22',0,1.05,-.8],[1.3,.6,.12,'#5a3a22',0,1.4,-1.12],[.06,1.3,.06,K,-.65,1.5,.8],[.06,1.3,.06,K,.65,1.5,.8],[.9,.06,.06,'#888',0,1.35,.7],[1.3,.3,.15,Y,0,.5,-1.3]]));
    body.add(partMesh([[.22,.22,.05,'#fff6d8',0,1.25,1.47]],true));
    wheels.push(wheel(.3,.2,'#151515',0,.3,1.3,g));wheels.push(wheel(.3,.2,'#151515',-.72,.3,-.75,g));wheels.push(wheel(.3,.2,'#151515',.72,.3,-.75,g));
    seat.position.set(0,.1,.45);p={max:14,acc:7,turn:2.4,cam:6,r:.3};
  }else{ // sedan / traffic
    const C=col||pick(['#2e86de','#ecf0f1','#2c3e50','#16a085','#8e44ad','#7f8c8d','#c0392b']);name='car';
    body.add(partMesh([[1.9,.6,4.2,C,0,.65,0],[1.96,.14,4.1,shade(C,.7),0,.36,0],[1.7,.62,2.2,'#2b3a55',0,1.25,-.25],[1.74,.1,2.0,C,0,1.6,-.25],[2.02,.2,.22,'#8a8f98',0,.45,2.12],[2.02,.2,.22,'#8a8f98',0,.45,-2.12]]));
    body.add(partMesh([[.42,.18,.06,'#fff3c4',-.6,.78,2.11],[.42,.18,.06,'#fff3c4',.6,.78,2.11],[.42,.16,.06,'#ff3b30',-.6,.8,-2.11],[.42,.16,.06,'#ff3b30',.6,.8,-2.11]],true));
    for(const sx of[-1,1])for(const sz of[-1,1])wheels.push(wheel(.35,.3,'#141414',sx*.92,.35,sz*1.35,g));
    seat.position.set(.42,-.45,-.2);p={max:22,acc:10,turn:1.8,cam:7,r:.35};
  }
  body.add(seat);
  return {kind:'car',g,body,wheels,seat,p,name,yaw:0,speed:0,vy:0,pose:'drive'};
}
function shade(c,k){return '#'+new THREE.Color(c).multiplyScalar(k).getHexString()}
function boatModel(type){
  const g=new THREE.Group(),body=new THREE.Group();g.add(body);const seat=new THREE.Object3D();let p,name,extra={};
  if(type==='sail'){
    name='sailboat';
    body.add(partMesh([[1.8,.5,4.4,'#6a3f22',0,.05,0],[.2,.7,4.4,'#8b5a32',-.9,.45,0],[.2,.7,4.4,'#8b5a32',.9,.45,0],[1.3,.7,.8,'#8b5a32',0,.45,2.55],[.7,.7,.6,'#8b5a32',0,.45,3.1],[1.8,.7,.2,'#8b5a32',0,.45,-2.2],[1.6,.06,4.2,'#b07a48',0,.62,0],[1.3,.3,.5,'#5a3a22',0,.8,-1.4],[.16,5.6,.16,'#5a3a22',0,3.4,.7],[.12,.12,2.6,'#5a3a22',0,1.4,-.55]]));
    const sail=new THREE.Group();sail.position.set(0,0,.7);body.add(sail);
    for(let i=0;i<7;i++){const w=2.5-i*.3;sail.add(partMesh([[.05,.72,w,i%2?'#f4efe4':'#8a5a36',0,1.9+i*.72,-w/2-.05]]))}
    seat.position.set(0,.65,-1.35);p={max:9,acc:3,turn:.95,cam:9};extra.sail=sail;
  }else{
    name='ferry';
    body.add(partMesh([[3.2,1.2,8,'#f2f2f2',0,.4,0],[3.24,.22,8.04,'#1f5fa8',0,.85,0],[2.2,1.2,1.4,'#f2f2f2',0,.4,4.5],[1.2,1.2,.8,'#f2f2f2',0,.4,5.4],[2.6,1.6,3.8,'#f5f5f5',0,1.8,-.8],[2.64,.45,3.84,'#2b3a55',0,2.0,-.8],[2.9,.12,4.3,'#1f5fa8',0,2.66,-.8],[.12,.7,.12,'#d9d9d9',0,3.1,-.8],[3.1,.06,.06,'#d9d9d9',0,1.4,3.6],[3.1,.06,.06,'#d9d9d9',0,1.4,-3.9]]));
    seat.position.set(0,1.0,1.8);p={max:8,acc:2.5,turn:.6,cam:14};
  }
  body.add(seat);
  return Object.assign({kind:'boat',g,body,seat,p,name,yaw:0,speed:0,pose:'sit'},extra);
}
function balloonModel(cols){
  const g=new THREE.Group();const G=new Geo(),q=.7,R=4.4,cy=8.6;
  for(let y=-R;y<=R;y+=q)for(let x=-R;x<=R;x+=q)for(let z=-R;z<=R;z+=q){
    const yy=y<0?y*1.25:y,d=Math.sqrt(x*x+yy*yy+z*z),rr2=R*(y<0?1-(-y/R)*.35:1);
    if(d<rr2&&d>rr2-q*1.2&&!(y<-R*.75&&Math.hypot(x,z)<1.2)){const a=Math.atan2(z,x),seg=Math.floor((a+Math.PI)/TAU*8),band=Math.abs(y)<1;addBox(G,[q,q,q,band?cols[2]:cols[seg%2],x,cy+y,z])}
  }
  const env=G.mesh(worldMat);g.add(env);
  g.add(partMesh([[1.5,1.0,1.5,'#8b5a2b',0,.5,0],[1.6,.15,1.6,'#5a3a1a',0,1.05,0],[.06,3.4,.06,'#3a2a1a',-.7,2.7,-.7],[.06,3.4,.06,'#3a2a1a',.7,2.7,-.7],[.06,3.4,.06,'#3a2a1a',-.7,2.7,.7],[.06,3.4,.06,'#3a2a1a',.7,2.7,.7],[.6,.3,.6,'#555',0,3.2,0]]));
  const flame=new THREE.Mesh(unitBox,PM('#ffa531',true));flame.scale.set(.3,.6,.3);flame.position.set(0,3.6,0);g.add(flame);
  const seat=new THREE.Object3D();seat.position.set(0,.25,0);g.add(seat);
  return {kind:'balloon',g,body:g,seat,flame,p:{max:6,cam:14},name:'hot-air balloon',yaw:0,speed:0,vy:0,vel:new V3(),pose:'stand'};
}
function trainModel(coaches=2){
  const cars=[];
  const loco=new THREE.Group();
  const blk='#26262b',red='#b2332a',gold='#d8b25a';
  loco.add(partMesh([[2.0,.4,6.4,'#1d1d1d',0,.95,0],[2.3,2.3,1.9,'#3a2a22',0,2.45,-1.9],[2.5,.15,2.2,'#1d1d1d',0,3.65,-1.9],[1.8,.5,.6,red,0,.75,3.3,.5],[.5,.5,.06,'#ffe9a8',0,2.6,3.06]]));
  loco.add(partMesh([[.4,.4,.06,'#fff3c4',0,2.6,3.1]],true));
  const boiler=new THREE.Mesh(new THREE.CylinderGeometry(.9,.9,4.2,16),PM(blk));boiler.rotation.x=Math.PI/2;boiler.position.set(0,2.05,.95);loco.add(boiler);
  for(const z of[-.4,1.2,2.6]){const b=new THREE.Mesh(new THREE.CylinderGeometry(.93,.93,.08,16),PM(gold));b.rotation.x=Math.PI/2;b.position.set(0,2.05,z);loco.add(b)}
  const chim=new THREE.Mesh(new THREE.CylinderGeometry(.42,.28,1.2,12),PM(blk));chim.position.set(0,3.4,2.3);loco.add(chim);
  const dome=new THREE.Mesh(new THREE.CylinderGeometry(.35,.42,.6,12),PM(gold));dome.position.set(0,3.05,.7);loco.add(dome);
  const wl=[];for(const z of[-1.6,-.1,1.4])for(const s of[-1,1]){const w=wheel(.62,.22,red,s*1.0,.65,z,loco);wl.push(w)}
  cars.push({g:loco,len:6.8,wheels:wl,chimney:new V3(0,4.1,2.3)});
  const tender=new THREE.Group();tender.add(partMesh([[2.2,1.4,3.6,blk,0,1.6,0],[2.0,.4,3.2,'#111',0,2.45,0],[2.0,.3,3.8,'#1d1d1d',0,.8,0]]));
  const tw=[];for(const z of[-1,1])for(const s of[-1,1])tw.push(wheel(.42,.2,red,s*1.0,.45,z,tender));
  cars.push({g:tender,len:4,wheels:tw});
  for(let i=0;i<coaches;i++){const c=new THREE.Group();c.add(partMesh([[2.4,2.0,7,'#7a3b2a',0,2.0,0],[2.6,.3,7.2,'#3a2a22',0,3.15,0],[2.2,.3,7.4,'#1d1d1d',0,.85,0],[2.44,.5,6.2,'#ffe4a8',0,2.45,0],[2.46,.08,7.02,gold,0,1.6,0]]));
    for(let k=-2;k<=2;k++)c.add(partMesh([[2.48,.5,.2,'#7a3b2a',0,2.45,k*1.3+.65]]));
    const cw=[];for(const z of[-2.4,2.4])for(const s of[-1,1])cw.push(wheel(.42,.2,'#2a2a2a',s*1.0,.45,z,c));cars.push({g:c,len:7.6,wheels:cw})}
  const seat=new THREE.Object3D();seat.position.set(.4,1.25,-1.9);loco.add(seat);
  cars.forEach(c=>c.g.traverse(m=>{if(m.isMesh)m.castShadow=true}));
  return {kind:'train',cars,g:loco,seat,p:{max:16,cam:12},name:'steam train',speed:0,pose:'stand'};
}
function planeModel(){
  const g=new THREE.Group();
  g.add(partMesh([[1.2,1.1,5,'#f4f4f4',0,0,0],[1.22,.25,5.02,'#1f5fbf',0,-.1,0],[1.0,.9,.6,'#1f5fbf',0,0,2.7],[9,.16,1.5,'#1f5fbf',0,.35,.4],[8.6,.18,1.3,'#f4f4f4',0,.36,.4],[.12,1.4,1.0,'#1f5fbf',0,.9,-2.3],[3.2,.12,.8,'#f4f4f4',0,.3,-2.3],[.1,.9,.1,'#555',-.8,-.8,.6],[.1,.9,.1,'#555',.8,-.8,.6],[.25,.25,3.2,'#f4f4f4',-.8,-1.3,.6],[.25,.25,3.2,'#f4f4f4',.8,-1.3,.6]]));
  const prop=new THREE.Group();prop.position.set(0,0,3.05);prop.add(partMesh([[.12,2.2,.06,'#333',0,0,0],[2.2,.12,.06,'#333',0,0,0],[.25,.25,.2,'#d8b25a',0,0,.05]]));g.add(prop);
  const pilot=person({skin:'#e3b48c',hair:'#1b1410',shirt:'#ff8fb1',hat:'straw',shades:true});pilot.g.position.set(0,-.2,.4);poseSit(pilot,true);g.add(pilot.g);
  g.traverse(m=>{if(m.isMesh)m.castShadow=true});
  return {g,prop};
}
/* ================= the E2 dino (rideable) ================= */
function dinoBandTex(){const c=document.createElement('canvas');c.width=128;c.height=96;const x=c.getContext('2d');
  for(let r=0;r<12;r++){const w=128-r*10.5;x.fillStyle=r%3===2?'#c22f25':'#d63a2f';x.fillRect((128-w)/2,r*8,w,8)}
  x.font='700 34px Rubik, Arial, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillStyle='#fff';x.fillText('E2',64,30);return new THREE.CanvasTexture(c)}
function dinoModel(){
  const root=new THREE.Group(),body=new THREE.Group();root.add(body);
  const O='#f08c2a',OD='#d9731c',BELLY='#f7c46c',CLAW='#fff7e6';
  bx(2.1,1.9,3.4,O,0,3.0,0,body);bx(1.8,1.3,2.8,BELLY,0,2.62,.4,body);
  bx(2.15,.1,.35,OD,0,3.96,1.15,body);bx(2.15,.1,.35,OD,0,3.96,-1.25,body);
  bx(1.3,1.5,1.4,O,0,3.95,1.55,body).rotation.x=.3;bx(1.42,.3,1.52,'#d63a2f',0,3.55,1.5,body).rotation.x=.3;
  const band=new THREE.Mesh(new THREE.PlaneGeometry(1.5,1.125),new THREE.MeshLambertMaterial({map:dinoBandTex(),transparent:true,alphaTest:.5,side:THREE.DoubleSide}));band.position.set(0,3.05,2.12);band.rotation.x=.25;body.add(band);
  const head=new THREE.Group();head.position.set(0,4.35,2.0);body.add(head);
  bx(1.5,1.2,1.7,O,0,.35,.55,head);bx(1.3,.75,1.3,O,0,.12,1.9,head);bx(1.52,.14,.5,OD,0,.98,.95,head);
  const eyes=[];for(const s of[-1,1]){const eg=new THREE.Group();eg.position.set(s*.4,.68,1.42);head.add(eg);bx(.42,.44,.08,'#ffffff',0,0,0,eg);bx(.22,.28,.06,'#111111',-s*.04,-.04,.06,eg);bx(.08,.08,.04,'#ffffff',-s*.09,.04,.1,eg,true);eyes.push(eg)}
  for(const s of[-1,1])bx(.12,.06,.1,'#7a3a10',s*.3,.5,2.45,head);
  for(const z of[1.5,1.9,2.3])for(const s of[-1,1])bx(.12,.16,.12,CLAW,s*.56,-.3,z,head);
  const jaw=new THREE.Group();jaw.position.set(0,-.22,.6);head.add(jaw);bx(1.25,.36,2.0,'#e98022',0,-.2,1.0,jaw);bx(1.05,.06,1.8,'#7a1f1f',0,0,1.0,jaw);
  const arms=[];for(const s of[-1,1]){const ar=new THREE.Group();ar.position.set(s*.85,3.2,1.5);body.add(ar);bx(.28,.8,.3,O,0,-.32,.1,ar);bx(.3,.12,.14,CLAW,0,-.72,.18,ar);ar.rotation.x=-.7;arms.push(ar)}
  bx(1.75,.08,1.9,'#2c6fb7',0,3.98,-.15,body);bx(1.4,.3,1.4,'#6b4426',0,4.1,-.15,body);bx(1.2,.4,.2,'#5a381e',0,4.35,-.85,body);bx(.22,.4,.22,'#5a381e',0,4.35,.5,body);
  for(const s of[-1,1]){bx(.4,.75,.95,'#a87a4a',s*1.25,3.55,-.45,body);bx(.44,.14,.97,'#5a381e',s*1.25,3.86,-.45,body)}
  const seat=new THREE.Object3D();seat.position.set(0,3.45,-.15);body.add(seat);
  const tail=[];let par=body;
  [[1.6,1.5],[1.25,1.15],[.95,.85],[.7,.6],[.45,.4]].forEach(([w,h],i)=>{const p=new THREE.Group();p.position.set(0,i?-.05:3.15,i?-.95:-1.55);par.add(p);bx(w,h,1.05,O,0,0,-.5,p);if(i===1||i===3)bx(w+.02,.08,.3,OD,0,h/2,-.5,p);tail.push(p);par=p});
  const legs=[],shins=[],feet=[];
  for(const s of[-1,1]){const hip=new THREE.Group();hip.position.set(s*.95,2.75,-.35);root.add(hip);bx(.85,1.5,1.25,O,0,-.55,.05,hip);
    const shin=new THREE.Group();shin.position.y=-1.2;hip.add(shin);bx(.55,1.1,.55,O,0,-.45,-.12,shin);feet.push(bx(.85,.36,1.25,OD,0,-1.37,.25,shin));
    for(const x of[-.28,0,.28])bx(.18,.16,.22,CLAW,x,-1.45,.95,shin);legs.push(hip);shins.push(shin)}
  root.traverse(m=>{if(m.isMesh)m.castShadow=true});
  return {kind:'dino',name:'dino',g:root,body,head,jaw,eyes,arms,tail,legs,shins,feet,seat,p:{max:16,acc:9,turn:2.2,cam:11},yaw:0,speed:0,vy:0,pose:'ride',phase:0,amp:0,lastS:true,roarT:0,blinkT:3,lookY:0};
}
function poseRide(p){p.legs[0].rotation.set(-.55,0,-1.15);p.legs[1].rotation.set(-.55,0,1.15);p.arms.forEach(a=>a.rotation.set(-.95,0,0));p.torso.rotation.x=0;p.torso.position.y=.8}
let shake=0;
function driveDino(v,dt,r,f,run){
  const max=run?v.p.max:7;
  if(f>0)v.speed+=v.p.acc*f*dt*(v.speed<0?2:1);else if(f<0)v.speed+=v.p.acc*f*dt*(v.speed>0?2:.5);else v.speed*=Math.exp(-dt*2.5);
  v.speed=clamp(v.speed,-3,max);
  v.yaw-=r*v.p.turn*dt*(v.speed<-.1?-1:1);
  const P=v.g.position;
  if(Math.abs(v.speed)>.01){const nx=P.x+Math.sin(v.yaw)*v.speed*dt,nz=P.z+Math.cos(v.yaw)*v.speed*dt,g=groundAt(nx,nz,P.y+1.3);
    const stuck=hitWall(P.x,P.z,P.y,1.2,1.3);
    const blocked=!inBounds(nx,nz,2.5)||g-P.y>1.3||(!stuck&&hitWall(nx,nz,P.y,1.2,1.3))||(inWater(nx,nz)&&g<L.water-1.6);
    if(blocked)v.speed*=-.2;else{P.x=nx;P.z=nz}}
  const g2=groundAt(P.x,P.z,P.y+1.3);
  if(g2>=P.y){P.y+=(g2-P.y)*Math.min(1,dt*12);v.vy=0}else{v.vy-=25*dt;P.y=Math.max(g2,P.y+v.vy*dt)}
  v.g.rotation.set(0,v.yaw,0);
}
function animDino(d,dt){
  const sp=Math.abs(d.speed),runF=clamp((sp-7)/9,0,1),moving=sp>.25;
  if(moving)d.phase+=dt*sp/(2.4+runF*1.8)*Math.PI;
  d.amp+=((moving?Math.min(1,sp/3)*(.5+.35*runF):0)-d.amp)*Math.min(1,dt*6);
  const a=d.amp,s=Math.sin(d.phase),c=Math.cos(d.phase);
  d.legs[0].rotation.x=s*a;d.legs[1].rotation.x=-s*a;d.shins[0].rotation.x=Math.max(0,c)*a*1.1;d.shins[1].rotation.x=Math.max(0,-c)*a*1.1;
  d.body.position.y=Math.abs(s)*.16*a-.06*a+Math.sin(T*2.2)*.03;d.body.rotation.z=c*.05*a;d.body.rotation.x=runF*.12;
  d.arms.forEach((ar,i)=>{ar.rotation.x=-.7+Math.sin(d.phase+(i?0:Math.PI))*.25*a+Math.sin(T*2)*.05});
  d.tail.forEach((t,i)=>{t.rotation.y=Math.sin(T*1.6-i*.7)*.08+c*.12*a*(i+1)/3;t.rotation.x=i===0?.05+runF*.15:-.04+runF*.03});
  let env=0;if(d.roarT>0){d.roarT-=dt;const p=1-d.roarT/1.7;env=p<.12?p/.12:p>.8?Math.max(0,(1-p)/.2):1}
  d.head.rotation.x=Math.cos(d.phase*2)*.06*a-.45*env-runF*.1;
  const ridden=player.vehicle===d;
  if(!ridden){const P=player.pos,D=d.g.position,dist=Math.hypot(P.x-D.x,P.z-D.z);d.lookY=dist<15?clamp(angDiff(d.yaw,Math.atan2(P.x-D.x,P.z-D.z)),-.8,.8):0}else d.lookY=0;
  d.head.rotation.y+=(d.lookY-d.head.rotation.y)*Math.min(1,dt*3);
  d.jaw.rotation.x=.65*env+(env>0?Math.sin(T*45)*.04*env:0)+(runF>.5?.12:0);
  d.blinkT-=dt;const bl=d.blinkT<.12&&d.blinkT>0?.1:1;if(d.blinkT<0)d.blinkT=rnd(2.5,6);d.eyes.forEach(e=>e.scale.y=bl);
  const sg=s>=0;
  if(moving&&sg!==d.lastS){d.feet[sg?1:0].getWorldPosition(_v);puff(_v.x,_v.y+.1,_v.z,'#b8a48c',runF>.3?4:2,.4,.8,.5,1.8);
    const vol=(.25+.6*runF)*(ridden?1:clamp(1-camera.position.distanceTo(_v)/45,.1,1));stompSound(vol);if(ridden)shake=Math.max(shake,.03+.16*runF)}
  d.lastS=sg;
}
function dinoRoar(d){if(d.roarT>0)return;d.roarT=1.7;roarSound();shake=Math.max(shake,.35);
  for(const n of npcs){const P=n.p.g.position;if(P.distanceTo(d.g.position)<20&&!n.talk){n.wait=0;n.tx=P.x+(P.x-d.g.position.x)*1.5;n.tz=P.z+(P.z-d.g.position.z)*1.5}}}
/* ================= shared level pieces ================= */
function dome(x,y,z,r,col,fin='#d8b25a'){const st=[1,.93,.82,.66,.46,.24];st.forEach((k,i)=>B(2*r*k,r*.34,2*r*k,col,x,y+i*r*.34+r*.17,z));B(.16,r*.7,.16,fin,x,y+st.length*r*.34+r*.35,z);B(.34,.34,.34,fin,x,y+st.length*r*.34+r*.75,z)}
function birds(cx,cy,cz,n,R,col='#f4f4f4'){
  const list=[];for(let i=0;i<n;i++){const g=new THREE.Group();bx(.3,.18,.5,col,0,0,0,g);const w1=new THREE.Group(),w2=new THREE.Group();g.add(w1,w2);bx(.7,.05,.3,col,.35,0,0,w1);bx(.7,.05,.3,col,-.35,0,0,w2);world.add(g);list.push({g,w1,w2,a:rr(0,TAU),r:R*rr(.6,1.2),h:cy+rr(-3,3),sp:rr(.25,.45),f:rr(0,6)})}
  anims.push((dt,t)=>{for(const b of list){b.a+=b.sp*dt;const x=cx+Math.cos(b.a)*b.r,z=cz+Math.sin(b.a)*b.r;b.g.position.set(x,b.h+Math.sin(t*.7+b.f)*1.5,z);b.g.rotation.y=-b.a;const fl=Math.sin(t*12+b.f)*.7;b.w1.rotation.z=fl;b.w2.rotation.z=-fl}});
}
/* a path of points with arc-length sampling, for trains and AI */
function makePath(pts,closed){
  const P=pts.slice();if(closed)P.push(pts[0]);const cum=[0];for(let i=1;i<P.length;i++)cum.push(cum[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][2]-P[i-1][2]));
  const len=cum[cum.length-1];
  return {len,closed,at(s){if(closed)s=((s%len)+len)%len;else s=clamp(s,0,len);let lo=0,hi=cum.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(cum[m]<=s)lo=m;else hi=m}
    const a=P[lo],b=P[hi],t=(s-cum[lo])/((cum[hi]-cum[lo])||1);return {x:lerp(a[0],b[0],t),y:lerp(a[1],b[1],t),z:lerp(a[2],b[2],t),yaw:Math.atan2(b[0]-a[0],b[2]-a[2])}}};
}
function railTrack(path,step=1.1){
  for(let s=0;s<path.len;s+=step){const p=path.at(s),q=path.at(s+step);const ry=Math.atan2(q.x-p.x,q.z-p.z),seg=Math.hypot(q.x-p.x,q.z-p.z);
    B(2.5,.18,.38,'#6b4a2a',p.x,p.y+.09,p.z,{ry});
    for(const sd of[-.75,.75]){const ox=Math.cos(ry)*sd,oz=-Math.sin(ry)*sd;B(.14,.16,seg+.05,'#8f949c',(p.x+q.x)/2+ox,p.y+.26,(p.z+q.z)/2+oz,{ry})}}
}
function addTrain(path,s0,opts={}){
  const t=trainModel(opts.coaches??2);t.path=path;t.s=s0;t.dir=1;t.auto=true;t.wait=0;t.smokeT=0;t.cruise=opts.speed||8;t.y0=opts.y0||0;
  t.cars.forEach(c=>world.add(c.g));placeTrain(t);vehicles.push(t);return t;
}
function placeTrain(t){
  let off=0;
  t.cars.forEach((c,i)=>{if(i>0)off+=(t.cars[i-1].len+c.len)/2+.6;const p=t.path.at(t.s-off);c.g.position.set(p.x,p.y+t.y0,p.z);c.g.rotation.y=p.yaw;c.s=t.s-off});
  t.yaw=t.cars[0].g.rotation.y;
}
function npcArea(n,area,styleFn){
  for(let i=0;i<n;i++){for(let tries=0;tries<20;tries++){const x=rnd(area[0],area[1]),z=rnd(area[2],area[3]);const g=groundAt(x,z,99);if(inWater(x,z)&&g<L.water)continue;if(hitWall(x,z,g,.4))continue;
    const p=person(styleFn?styleFn():{});p.g.position.set(x,g,z);world.add(p.g);npcs.push({p,area,tx:x,tz:z,wait:rnd(0,3),speed:rnd(1,1.6),face:rnd(0,TAU)});break}}
}
const STR=y=>['#b5532e','#c96a3a','#d9884e','#a8452a','#e2a86b','#c25b35'][((Math.floor(y/2)%6)+6)%6];

/* ================= the levels ================= */
const LEVELS=[];

/* 1. Canyon Railway */
LEVELS.push({id:'canyon',rides:['Steam train','Hot-air balloon'],cardAcc:'#ff7a4a',name:'Canyon Railway',blurb:'Steam trains, a wooden trestle and hot-air balloons.',music:'western',musicName:'Banjo folk',amb:'river',
  sky:{top:'#3f86e6',hor:'#cfe6ff',bot:'#a9bccb'},fog:['#cfe2f5',70,260],sun:{dir:[.5,.8,.3],col:'#fff4dc',int:.92},hemi:['#bcd8ff','#a0683a',.52],ambL:['#ffffff',.18],
  water:3.4,waterCol:'#3d8fb0',waveAmp:.07,edge:10,spawn:[-62,7,Math.PI/2],
  art:{top:'#3f86e6',hor:'#cfe6ff',ground:'#c96a3a',acc:'#d63a2f'},
  terrain(x,z){
    const rx=6*Math.sin(z/22),d=Math.abs(x-rx),n=fbm(x*.05,z*.05,3);
    if(d<4.5)return[2,'#d8c08a',STR];
    if(d<18){let h=2+2*Math.floor((d-4.5)/2.2)+(n>.62?1:0);if(Math.abs(z)<2.5)h=Math.min(h,13);h=Math.min(h,14);return[h,h>=14?'#6aa443':'#c98a5a',STR]}
    if(Math.abs(z)<2.6)return[14,'#9b8a78',STR];
    let h=14+Math.floor(n*3.2);const b=fbm(x*.025+9,z*.025-4,11);if(b>.6)h+=Math.min(14,Math.floor((b-.6)*90));
    if(Math.abs(z)<7)h=Math.min(h,15);
    return[h,h>19?'#d9884e':(fbm(x*.08,z*.08,5)>.5?'#6aa443':'#79ae4c'),STR];
  },
  build(){
    const ty=14;
    for(let x=-74;x<=74;x+=1.1)B(.38,.18,2.6,'#6b4a2a',x,ty+.09,0);
    for(const s of[-1,1])B(150,.16,.14,'#8f949c',0,ty+.26,s*.75);
    S(40,.5,3.8,'#7a5232',0,ty-.25,0,{g:1});
    for(let x=-18;x<=18;x+=3){const gy=terrH(x,0),hg=ty-.5-gy;if(hg<=.5)continue;
      for(const s of[-1,1])S(.5,hg,.5,'#6b4426',x,gy+hg/2,s*1.6);
      for(let y=gy+2.5;y<ty-1.5;y+=3.2){B(.25,.25,3.5,'#5a3a1e',x,y,0);B(.2,4.2,.2,'#5a3a1e',x+1.5,y+1.4,1.6,{rz:.75});B(.2,4.2,.2,'#5a3a1e',x+1.5,y+1.4,-1.6,{rz:-.75})}}
    for(const s of[-1,1]){B(40,.12,.12,'#5a3a1e',0,ty+.95,s*1.8);for(let x=-19.5;x<=19.5;x+=2)B(.12,.95,.12,'#5a3a1e',x,ty+.48,s*1.8)}
    for(const sx of[-1,1]){const cx=sx*66;S(11,.6,4,'#9a7a55',cx,ty+.3,3.6,{g:1});
      for(const px of[-4.5,4.5])for(const pz of[2,5.2])S(.3,3.3,.3,'#5a3a1e',cx+px,ty+2.25,pz);
      B(11.6,.3,4.8,'#a33a2a',cx,ty+4,3.6);B(11.6,.25,2.6,'#8a2f22',cx,ty+4.25,3.6);
      sign([{t:sx<0?'WEST CANYON':'EAST CANYON'}],'#3a2414','#f2d9a6',4.4,.9,cx,ty+3.2,5.62,0,false);
      S(2.2,.45,.55,'#6b4426',cx+2,ty+.85,5)}
    for(let i=0;i<200;i++){const x=rr(-78,78),z=rr(-78,78),rx=6*Math.sin(z/22);if(Math.abs(x-rx)<20||Math.abs(z)<6||Math.abs(x-30)<6&&Math.abs(z-22)<6)continue;const h=terrH(x,z);if(h>19)continue;if(rng()<.8)pine(x,z,rr(.8,1.3));else rock(x,z,rr(.6,1.2))}
    for(let i=0;i<60;i++){const x=rr(-78,78),z=rr(-78,78);if(Math.abs(z)<4)continue;if(terrH(x,z)<15)flowers(x,z,3);else grassTufts(x,z,3)}
    for(let i=0;i<14;i++){const z=rr(-75,75),x=6*Math.sin(z/22)+rr(-3,3);if(Math.abs(z)>4)B(rr(.8,1.6),rr(.6,1.2),rr(.8,1.6),'#8f8c88',x,2.4,z,{ry:rr(0,3)})}
    const b1=balloonModel(['#d63a2f','#f5c518','#2f6fd0']);b1.g.position.set(30,terrH(30,22),22);addVehicle(b1);
    S(5,.3,5,'#9a7a55',30,terrH(30,22)+.15,22,{g:1});
    const b2=balloonModel(['#2f8a4a','#f4efe4','#d63a2f']);world.add(b2.g);let ba=0;anims.push((dt,t)=>{ba+=dt*.05;b2.g.position.set(Math.cos(ba)*50,38+Math.sin(t*.3)*3,Math.sin(ba)*50-10);b2.flame.visible=Math.sin(t*2)>.6});
    const path=makePath([[-64,ty+.34,0],[64,ty+.34,0]],false);addTrain(path,30,{coaches:2,speed:8});
    for(let i=0;i<12;i++)cloud(rr(-170,170),rr(45,70),rr(-170,170),rr(.8,1.5));
    npcArea(8,[-70,-60,2,6],()=>({hat:rng()<.4?'cap':null}));npcArea(4,[60,70,2,6]);
  }});

/* 2. Open Sea */
const ISL=[[0,0,16,9],[-46,-32,10,7],[42,-46,9,8],[56,34,11,7],[-52,44,8,6.5],[12,-72,7,6.5]];
LEVELS.push({id:'sea',rides:['Sailboat','Swimming'],cardAcc:'#5fd4ff',name:'Open Sea',blurb:'Sail between islands while a seaplane buzzes overhead.',music:'island',musicName:'Island marimba',amb:'waves',
  sky:{top:'#2f7fe0',hor:'#c4e6ff',bot:'#7fb6d8'},fog:['#c4e2f7',90,320],sun:{dir:[.4,.75,.5],col:'#fff6e0',int:.95},hemi:['#c8e4ff','#c9b07a',.55],ambL:['#ffffff',.2],
  water:5.3,waterCol:'#1f78b8',waveAmp:.3,edge:0,spawn:[0,5,0],boatRange:190,
  art:{top:'#2f7fe0',hor:'#c4e6ff',ground:'#1f78b8',acc:'#f4efe4'},
  terrain(x,z){let h=1+fbm(x*.05,z*.05,2)*2;for(const I of ISL){const d=Math.hypot(x-I[0],z-I[1])/I[2];if(d<1.3)h=Math.max(h,I[3]*(1-d*d*.72)+fbm(x*.15,z*.15,5)*1.5)}
    h=Math.floor(h);return[h,h>=7?(fbm(x*.1,z*.1,8)>.5?'#62ab45':'#73b550'):h>=5?'#ecd9a0':'#c9b98a',h>=7?'#8a6a45':'#dcc68e']},
  build(){
    const dy=6.4;S(3,.25,22,'#a87a4a',0,dy-.12,20,{g:1});
    for(let z=10;z<=31;z+=3)for(const s of[-1,1])B(.3,dy,.3,'#6b4a2a',s*1.35,dy/2,z);
    for(const s of[-1,1]){B(.1,.1,22,'#6b4a2a',s*1.45,dy+.9,20);for(let z=9.5;z<=31;z+=2)B(.1,.9,.1,'#6b4a2a',s*1.45,dy+.45,z)}
    const boat=boatModel('sail');boat.g.position.set(3.6,L.water,27);boat.yaw=0;addVehicle(boat);
    // beach shack
    const sy=terrH(-6,-4);S(5,3,4,'#c9a46a',-6,sy+1.5,-4);B(1.2,2,.1,'#5a3a22',-6,sy+1,-1.95);GL(.9,.7,.08,'#ffe9b0',-4.6,sy+1.9,-1.96);
    for(let i=0;i<4;i++)B(6.2-i*1.2,.5,5.2-i*1.2,i%2?'#d9b46a':'#c9a24f',-6,sy+3.25+i*.5,-4);
    sign([{t:'COCONUT SHACK'}],'#5a2a10','#ffe9b0',3.2,.7,-6,sy+2.55,-1.9,0,false);
    for(const I of ISL){const n=Math.round(I[2]*.6);for(let i=0;i<n;i++){const a=rr(0,TAU),r=I[2]*rr(.25,.62),x=I[0]+Math.cos(a)*r,z=I[1]+Math.sin(a)*r;const h=terrH(x,z);if(h<6)continue;if(Math.abs(x)<3&&z>6)continue;if(rng()<.7)palm(x,z);else rock(x,z,rr(.5,1))}}
    for(let i=0;i<30;i++){const I=rp(ISL),a=rr(0,TAU),r=I[2]*rr(.1,.5),x=I[0]+Math.cos(a)*r,z=I[1]+Math.sin(a)*r;if(terrH(x,z)>=7)flowers(x,z,3)}
    // lighthouse
    {const lx=42,lz=-46,ly=terrH(lx,lz);for(let i=0;i<8;i++)S(2.6-i*.12,1.8,2.6-i*.12,i%2?'#ffffff':'#d63a2f',lx,ly+.9+i*1.8,lz);
     const top=ly+14.4;S(3,.3,3,'#333',lx,top+.15,lz);GL(1.6,1.4,1.6,'#fff3b0',lx,top+1,lz);B(2.2,.5,2.2,'#d63a2f',lx,top+1.95,lz);
     const beam=new THREE.Mesh(unitBox,new THREE.MeshBasicMaterial({color:'#fff6c8',transparent:true,opacity:.25,depthWrite:false}));beam.scale.set(.6,.6,30);beam.position.set(lx,top+1,lz);world.add(beam);
     const piv=new THREE.Group();piv.position.set(lx,top+1,lz);world.add(piv);beam.position.set(0,0,15);piv.add(beam);anims.push(dt=>{piv.rotation.y+=dt*.8})}
    for(let i=0;i<25;i++){const a=rr(0,TAU),r=rr(20,75),x=Math.cos(a)*r,z=Math.sin(a)*r;if(terrH(x,z)<4&&rng()<.5)B(rr(1,2.5),rr(5,6.5),rr(1,2.5),'#7d7a74',x,3,z,{ry:rr(0,3),solid:true})}
    const pl=planeModel();world.add(pl.g);let pa=0;anims.push((dt,t)=>{pa+=dt*.22;const R=62;pl.g.position.set(Math.cos(pa)*R,30+Math.sin(t*.4)*3,Math.sin(pa)*R);pl.g.rotation.set(0,-pa+Math.PI,0);pl.g.rotation.z=.35;pl.prop.rotation.z+=dt*40});
    birds(0,22,10,10,24);
    for(let i=0;i<16;i++)cloud(rr(-180,180),rr(40,70),rr(-180,180),rr(1,1.8));
    npcArea(5,[-8,8,-8,8],()=>({hat:rng()<.5?'straw':null,shades:rng()<.4}));
  }});

/* 3. Mountain Highway */
const RR=th=>56+6*Math.sin(3*th+.5);
LEVELS.push({id:'highway',rides:['Sports car','Jeep'],cardAcc:'#ffa53d',name:'Mountain Highway',blurb:'A golden-hour loop road and a fast orange coupe.',music:'synth',musicName:'Synthwave',amb:'wind',
  sky:{top:'#40609e',hor:'#ffb877',bot:'#c98a5a'},fog:['#f0b27f',60,230],sun:{dir:[-.75,.22,-.45],col:'#ffc58a',int:1.2},hemi:['#ffd2a6','#5a4030',.55],ambL:['#ffd9b0',.22],
  water:4.2,waterCol:'#3a7fb0',waveAmp:.05,edge:40,spawn:[40,6,Math.PI/2],
  art:{top:'#40609e',hor:'#ffb877',ground:'#3a3c42',acc:'#f07a1f'},
  terrain(x,z){
    if(Math.abs(x-42)<10&&Math.abs(z)<9)return[6,'#b9b4ab','#7a5a38'];
    const r=Math.hypot(x,z),th=Math.atan2(z,x),d=r-RR(th),ad=Math.abs(d);
    if(ad<8.5)return[6,'#3a3c42','#6b6157'];
    if(ad<11)return[6,'#8f877c','#6b6157'];
    const n=fbm(x*.03,z*.03,7);
    if(d<0){let h=6-Math.min(2,(-d-11)*.08)+Math.floor(n*2.4);if(r<16)h=Math.min(h,3);return[h,r<19&&h<=4?'#d9c98f':(fbm(x*.1,z*.1,3)>.55?'#6aa443':'#79ae4c'),'#7a5a38']}
    const t=d-11;let h=Math.min(52,6+Math.floor(t*.75+n*t*.9));
    return[h,h>36?'#f4f7fb':h>22?'#9a9590':(n>.5?'#5f9a3f':'#6aa443'),h>13?'#8a857f':'#7a5a38'];
  },
  build(){
    const ry=6.02;let prev=null;const pts=[];
    for(let th=0;th<TAU+.001;th+=.02)pts.push(th);
    const lineAt=(off,col,w,dash,y=ry)=>{for(let i=0;i<pts.length-1;i++){if(dash&&i%2)continue;const a=pts[i],b=pts[i+1],ra=RR(a)+off,rb=RR(b)+off;const x1=Math.cos(a)*ra,z1=Math.sin(a)*ra,x2=Math.cos(b)*rb,z2=Math.sin(b)*rb;if(options.integrated&&id==='highway'&&Math.abs(off)>9&&x1< -42&&Math.abs(z1)<8)continue;B(w,.03,Math.hypot(x2-x1,z2-z1)*(dash?.9:1.02),col,(x1+x2)/2,y,(z1+z2)/2,{ry:Math.atan2(x2-x1,z2-z1)})}};
    lineAt(-.15,'#f2c230',.14,false);lineAt(.15,'#f2c230',.14,false);lineAt(-3.9,'#f4f4f4',.14,true);lineAt(3.9,'#f4f4f4',.14,true);lineAt(-7.8,'#f4f4f4',.16,false);lineAt(7.8,'#f4f4f4',.16,false);
    for(const off of[-9.8,9.8]){lineAt(off,'#c9cdd3',.1,false,6.75);for(let i=0;i<pts.length;i+=3){const a=pts[i],r=RR(a)+off;if(options.integrated&&id==='highway'&&Math.cos(a)*r< -42&&Math.abs(Math.sin(a)*r)<8)continue;B(.16,.8,.16,'#8a8f98',Math.cos(a)*r,6.4,Math.sin(a)*r)}}
    // fuel stop
    for(const px of[38,46])for(const pz of[-4,4])S(.4,4.6,.4,'#d9d9d9',px,6+2.3,pz);
    B(11,.45,10,'#f2f2f2',42,10.8,0);B(11.1,.5,10.1,'#d63a2f',42,10.4,0);
    for(const pz of[-2,2]){S(.8,1.5,.5,'#d63a2f',42,6.75,pz);GL(.5,.35,.06,'#bdf3ff',42,7.1,pz+.27)}
    S(7,4,6,'#e9e2d6',34.5,8,0);GL(.08,1.6,3.6,'#ffe2a8',37.99,7.6,0);B(.1,2.4,1.2,'#5a3a22',38,7.2,2.3);
    sign([{t:'E2 FUEL'}],'#ffffff','#d63a2f',4.6,1.1,38.1,10.7,0,Math.PI/2);
    const sp=carModel('sports');sp.g.position.set(43,6,-6.5);sp.yaw=Math.PI/2;addVehicle(sp);
    const jp=carModel('jeep');jp.g.position.set(43,6,6.5);jp.yaw=Math.PI/2;addVehicle(jp);
    // E2 on the hillside
    {let mx=0;for(let x=-9;x<=9;x++)mx=Math.max(mx,terrH(x,-77));bigText('E2',0,mx+.3,-77,2.3,'#f4f4f4')}
    for(let i=0;i<340;i++){const x=rr(-79,79),z=rr(-79,79);const r=Math.hypot(x,z),d=r-RR(Math.atan2(z,x));if(Math.abs(d)<13||r<19||Math.abs(x-42)<12&&Math.abs(z)<11||options.integrated&&id==='highway'&&x< -42&&Math.abs(z)<9)continue;const h=terrH(x,z);if(h>30)continue;pine(x,z,rr(.8,1.4),h>20)}
    for(let i=0;i<40;i++){const x=rr(-40,40),z=rr(-40,40);if(Math.hypot(x,z)>20&&Math.hypot(x,z)<42)flowers(x,z,3)}
    // AI traffic around the loop
    const traffic=[];
    for(let i=0;i<7;i++){const c=carModel('sedan');world.add(c.g);c.g.traverse(m=>{if(m.isMesh)m.castShadow=true});const lane=[-5.8,-2,2,5.8][i%4];traffic.push({c,th:i/7*TAU,lane,dir:lane<0?1:-1,v:rr(13,19),cur:15})}
    anims.push(dt=>{for(const a of traffic){
      const r=RR(a.th)+a.lane;const x=Math.cos(a.th)*r,z=Math.sin(a.th)*r;
      let want=a.v;const ahead=a.dir;const fx=-Math.sin(a.th)*ahead,fz=Math.cos(a.th)*ahead;
      const PP=player.vehicle?player.vehicle.g.position:player.pos;const dx=PP.x-x,dz=PP.z-z;const along=dx*fx+dz*fz,side=Math.abs(dx*fz-dz*fx);
      if(along>0&&along<14&&side<2.5)want=Math.max(0,(along-6)*1.5);
      a.cur+=(want-a.cur)*Math.min(1,dt*2);a.th+=a.dir*a.cur*dt/r;
      const r2=RR(a.th)+a.lane,x2=Math.cos(a.th)*r2,z2=Math.sin(a.th)*r2;
      a.c.g.position.set(x2,6,z2);a.c.g.rotation.y=Math.atan2(x2-x,z2-z)||a.c.g.rotation.y;
      for(const w of a.c.wheels)w.rotation.x+=a.cur*dt/.35;
    }});
    for(let i=0;i<10;i++)cloud(rr(-170,170),rr(60,80),rr(-170,170),rr(1,1.6));
    birds(0,30,0,8,40,'#2a2420');
  }});

/* 4. Cold Street, India */
const SHOPS=[['à¤šà¤¾à¤¯','CHAI'],['à¤•à¤¿à¤°à¤¾à¤¨à¤¾ à¤¸à¥à¤Ÿà¥‹à¤°','KIRANA STORE'],['à¤®à¤¿à¤ à¤¾à¤ˆ','SWEETS'],['à¤¦à¤µà¤¾à¤–à¤¾à¤¨à¤¾','CLINIC'],['à¤¸à¤®à¥‹à¤¸à¤¾','SAMOSA'],['à¤ªà¤¾à¤¨','PAAN'],['à¤¦à¤°à¥à¤œà¤¼à¥€','TAILOR'],['à¤¬à¤¿à¤°à¤¯à¤¾à¤¨à¥€','BIRYANI'],['à¤¸à¤¬à¥à¤œà¤¼à¥€','VEGETABLES'],['à¤®à¥‹à¤¬à¤¾à¤‡à¤²','MOBILE']];
LEVELS.push({id:'india',rides:['Auto-rickshaw'],cardAcc:'#ffd34d',name:'Cold Street, India',blurb:'Foggy lanes, chai stalls and auto-rickshaws.',music:'raga',musicName:'Evening raga',amb:'city',
  sky:{top:'#46557a',hor:'#9aa6ba',bot:'#6a7080'},fog:['#8e9aae',6,72],sun:{dir:[.3,.6,.5],col:'#b8c4dc',int:.38},hemi:['#9fb0d0','#4a4038',.42],ambL:['#ffcf9a',.12],night:true,
  water:-99,edge:1,spawn:[0,62,Math.PI],
  art:{top:'#46557a',hor:'#9aa6ba',ground:'#6f6a64',acc:'#f3c21b'},
  terrain(x,z){const ax=Math.abs(x);if(ax<5.6)return[1,['#6f6a64','#7a736b','#615c57','#857d73'][hash2(Math.floor(x),Math.floor(z),3)*4|0],'#5a554f'];return[1,ax<7?'#8d8478':'#6a625a','#5a524a']},
  build(){
    const PAL=['#5f8f8b','#c49a5a','#c97b6b','#8d8a86','#d8c58f','#6d86a6','#a77a9a','#b9b09a'];let si=0;
    for(const s of[-1,1]){let z=-74;while(z<74){const w=Math.min(rr(6,10),74-z);if(w<3)break;const zc=z+w/2;
      if(s<0&&zc>-26&&zc<-17){S(1,10,w,'#4a4440',-16,6,zc);z+=w;continue}
      const h=Math.floor(rr(9,16)),col=rp(PAL),fx=s*7,ry=s<0?Math.PI/2:-Math.PI/2;
      S(8,h,w,col,s*11,1+h/2,zc,{g:1});B(8.3,.4,w+.2,shade(col,.75),s*11,1+h,zc);
      const sh=SHOPS[si++%SHOPS.length];const lit=rng()<.85;
      if(lit){GL(.06,2.4,w-1.6,rp(['#ffcf7a','#ffd99a','#ffc070']),fx-s*.04,2.3,zc);lightCands.push(new V3(fx-s*1.5,3,zc))}else B(.06,2.4,w-1.6,'#4a4a4a',fx-s*.04,2.3,zc);
      B(.4,.3,w-1.4,'#3a3a3a',fx-s*.2,3.65,zc);
      sign([{t:sh[0],font:'"Noto Sans Devanagari"'},{t:sh[1]}],rp(['#ffffff','#ffe14d','#ffeacc']),rp(['#b3261e','#1f5fa8','#2f7a3a','#7a1f5a','#c25a10']),Math.min(w-1.2,5),1.25,fx-s*.08,4.5,zc,ry);
      for(let fy=6.2;fy<h;fy+=3){
        for(let wz=z+1.4;wz<z+w-.8;wz+=2.3){const on=rng()<.45;B(.12,1.6,1.3,'#3a2f28',fx-s*.02,fy,wz);(on?GL:B)(.08,1.3,1.0,on?rp(['#ffd08a','#ffe2b0','#ffbf70']):'#2a3040',fx-s*.06,fy,wz);if(rng()<.25)B(.5,.5,.8,'#d9d9d9',fx-s*.3,fy-1,wz+.4)}
        if(rng()<.4){S(1.3,.15,w*.6,'#8a8178',fx-s*.65,fy-.9,zc);B(.08,.6,w*.6,'#2b2b2b',fx-s*1.25,fy-.55,zc);if(rng()<.5)B(.05,.7,w*.4,rp(['#d63a2f','#f3c21b','#2e86de','#e84393']),fx-s*1.0,fy-.1,zc)}
      }
      if(rng()<.5)B(1.4,1.2,1.4,'#2b2b2b',s*12,1+h+.6,zc);
      z+=w+.01}}
    for(const z of[-78,78])S(16,14,6,'#7d7468',0,8,z,{g:1});
    // poles, lamps, wires
    const wires=[];const poles=[];
    for(const s of[-1,1])for(let z=-66;z<=66;z+=12){const x=s*6.3;S(.32,9,.32,'#6b6258',x,5.5,z);B(1.8,.15,.15,'#6b6258',x,9.2,z);if(rng()<.5)B(.8,1,.6,'#5a5a5a',x+s*.3,7.6,z);
      B(1.3,.1,.1,'#3a3a3a',x-s*.6,7.9,z);GL(.4,.25,.5,'#ffd08a',x-s*1.2,7.75,z);lightCands.push(new V3(x-s*1.2,7.3,z));poles.push([x,z,s])}
    const wire=(a,b,sag)=>{let p=a;for(let i=1;i<=8;i++){const t=i/8,q=[lerp(a[0],b[0],t),lerp(a[1],b[1],t)-sag*4*t*(1-t),lerp(a[2],b[2],t)];wires.push(...p,...q);p=q}};
    for(const p of poles){const nx=poles.find(q=>q[2]===p[2]&&q[1]===p[1]+12);for(const dy of[9.2,8.8,8.4])if(nx)wire([p[0]+rr(-.8,.8),dy,p[1]],[nx[0]+rr(-.8,.8),dy,nx[1]],rr(.6,1.2));
      if(p[2]<0)wire([p[0],9,p[1]],[6.3,9,p[1]+rr(-6,6)],1.5);
      for(let k=0;k<2;k++)wire([p[0],8.6,p[1]],[p[2]*7,rr(5,9),p[1]+rr(-5,5)],.6)}
    {const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(wires,3));world.add(new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:'#111111'})))}
    // parked bikes
    const bike=(x,z,ry)=>{const c=rp(['#b3261e','#1d1d1d','#1f5fa8']);B(.25,.7,.7,'#1a1a1a',x,1.35,z+.75*Math.cos(ry),{ry});B(.25,.7,.7,'#1a1a1a',x,1.35,z-.75*Math.cos(ry),{ry});B(.35,.4,1.3,c,x,1.75,z,{ry});B(.3,.15,.7,'#151515',x,2.0,z-.2,{ry});B(.7,.06,.06,'#888',x,2.25,z+.55,{ry});solid(x-.3,1,z-.9,x+.3,2.1,z+.9)};
    const RK=[[3.6,52],[-3.8,20],[3.8,-30],[-3.6,-52]];for(let i=0;i<8;i++){const s=rp([-1,1]),z=rr(-60,60);if(RK.some(k=>Math.sign(k[0])===s&&Math.abs(k[1]-z)<5))continue;bike(s*rr(4.6,5.2),z,0)}
    // rickshaws
    for(const [x,z,yw] of [[3.6,52,Math.PI],[-3.8,20,0],[3.8,-30,Math.PI],[-3.6,-52,0]]){const r=carModel('rickshaw');r.g.position.set(x,1,z);r.yaw=yw;addVehicle(r)}
    // chai stall
    {const cx=-5.2,cz=40;S(2.6,1.1,1.3,'#4f7a96',cx,1.55,cz);for(const px of[-1.2,1.2])for(const pz of[-.6,.6])B(.08,2.4,.08,'#555',cx+px,2.2,cz+pz);B(3.1,.12,1.9,'#c0392b',cx,3.4,cz);
     B(.5,.25,.5,'#333',cx+.6,2.22,cz);B(.42,.42,.42,'#c9c9c9',cx+.6,2.55,cz);GL(.3,.08,.3,'#ff8a2a',cx+.6,2.36,cz);
     for(let i=0;i<5;i++)B(.14,.2,.14,'#f4efe4',cx-.8+i*.22,2.2,cz+.3);
     sign([{t:'à¤šà¤¾à¤¯',font:'"Noto Sans Devanagari"'},{t:'CHAI â‚¹10'}],'#ffe14d','#7a1f1f',2.2,.9,cx+1.42,2.85,cz,Math.PI/2);
     lightCands.push(new V3(cx+1,2.8,cz));let st=0;anims.push(dt=>{st-=dt;if(st<0){st=.25;puff(cx+.6,2.85,cz,'#f4f4f4',1,.22,1.1,.08,2)}});
     const seller=person({shawl:'#8a2a2a',hat:'beanie',capCol:'#3a3a5a'});seller.g.position.set(cx-.9,1,cz);seller.g.rotation.y=Math.PI/2;poseStand(seller);world.add(seller.g);
     S(2,.45,.5,'#6b4426',cx+3,1.25,cz+2.5)}
    // a cow taking a nap in the road
    {const x=2.4,z=-8;S(1.1,.8,2.1,'#f2efe8',x,1.45,z);B(.55,.55,.8,'#f2efe8',x,1.7,z+1.3);B(.4,.3,.3,'#e8b8a8',x,1.55,z+1.75);for(const s of[-1,1])B(.08,.3,.08,'#d9c9a0',x+s*.2,2.05,z+1.15);B(.5,.4,.6,'#3a3a3a',x+.3,1.7,z-.3);B(.4,.3,.5,'#3a3a3a',x-.35,1.6,z+.5);B(.12,.12,.8,'#f2efe8',x,1.3,z-1.4)}
    // fruit cart
    {const x=5,z=8;S(2.2,.9,1.2,'#7a4a2a',x,1.6,z);for(let i=0;i<16;i++)B(.28,.28,.28,rp(['#f3a21b','#d63a2f','#6aa443','#ffe14d']),x+rr(-.9,.9),2.2,z+rr(-.4,.4))}
    npcArea(20,[-5,5,-70,70],()=>({shawl:rng()<.5?rp(['#8a2a2a','#c9b08a','#5a3a6a','#b0602a']):null,hat:rng()<.4?'beanie':null,capCol:rp(['#3a3a5a','#7a2a2a','#2a4a3a']),puffer:rng()<.3,shirt:rp(['#3a3a4a','#5a4a3a','#6a2a2a','#2a3a5a','#4a4a4a','#7a6a5a'])}));
  }});

/* 5. E2 World Valley */
const VCX=z=>10*Math.sin(z/28);
LEVELS.push({id:'valley',rides:['Jeep','Steam train'],cardAcc:'#8be06a',name:'E2 World Valley',blurb:'Jeep trails, pine forests and a looping steam train.',music:'adv',musicName:'Adventure',amb:'birds',
  sky:{top:'#3a8ae0',hor:'#ffe2b8',bot:'#9aa870'},fog:['#e2e6dc',70,250],sun:{dir:[.6,.55,.4],col:'#ffe4b8',int:.95},hemi:['#cfe0ff','#7a6040',.52],ambL:['#ffffff',.2],
  water:6.4,waterCol:'#3d8fb0',waveAmp:.05,edge:40,spawn:[14,40,Math.PI],
  art:{top:'#3a8ae0',hor:'#ffe2b8',ground:'#68a642',acc:'#d0302a'},
  terrain(x,z){
    const e=Math.hypot(x/62,z/50),ed=(e-1)*55,n=fbm(x*.035,z*.035,21);
    const rd=Math.abs(x-VCX(z));let h,top;
    if(Math.hypot(x-28,z-12)<7){return[4,'#c9b98a','#8a6a45']}
    if(ed<-5)h=7+Math.floor(n*3.5);
    else if(ed<5)h=7;
    else{const t=ed-5;h=7+Math.floor(t*.7+n*t*.8);if(z<-52)h+=Math.floor((-52-z)*.9);h=Math.min(h,55)}
    if(rd<3.2&&Math.abs(z)<56){h=Math.min(h,ed<-5?h:7);top=rp2(x,z,['#a07850','#946d47','#a9825a'])}
    else if(Math.abs(ed)<2.6)top='#8f877c';
    else top=h>36?'#f4f7fb':h>24?'#9a9590':(fbm(x*.1,z*.1,4)>.5?'#68a642':'#79ae4c');
    return[h,top,h>24?'#8a857f':'#7a5a38'];
  },
  build(){
    const pts=[];for(let i=0;i<360;i++){const a=i/360*TAU;pts.push([Math.cos(a)*62,7,Math.sin(a)*50])}
    const path=makePath(pts,true);railTrack(path,1.15);addTrain(path,40,{coaches:2,speed:9,y0:.34});
    {let mx=0;for(let x=-27;x<=27;x++)mx=Math.max(mx,terrH(x,-62));bigText('E2 WORLD',0,mx+.2,-62,1.25,'#f7f7f7')}
    {const cx=-24,cz=18,y=terrH(cx,cz);for(let i=0;i<6;i++){S(7,.55,.55,'#7a4a2a',cx,y+.3+i*.55,cz-2.7);S(7,.55,.55,'#7a4a2a',cx,y+.3+i*.55,cz+2.7);S(.55,.55,5.4,'#6a3f22',cx-3.5,y+.3+i*.55,cz);S(.55,.55,5.4,'#6a3f22',cx+3.5,y+.3+i*.55,cz)}
     for(let i=0;i<4;i++)B(8-i*1.8,.6,6.6-i*.4,'#5a3020',cx,y+3.6+i*.6,cz);B(1,3,1,'#7d7a74',cx+2,y+4.5,cz-1.5);B(1.2,1.8,.1,'#4a2a18',cx+3.79,y+.9,cz);GL(.1,.8,1,'#ffe2a8',cx+3.8,y+1.9,cz+1.8);
     let st=0;anims.push(dt=>{st-=dt;if(st<0){st=.5;puff(cx+2,y+6.2,cz-1.5,'#d9d9d9',1,.4,1.2,.15,2.5)}})}
    for(let i=0;i<320;i++){const x=rr(-79,79),z=rr(-79,79);const e=Math.hypot(x/62,z/50),ed=(e-1)*55;if(Math.abs(ed)<5||Math.abs(x-VCX(z))<5||Math.hypot(x-28,z-12)<9||Math.hypot(x+24,z-18)<6)continue;const h=terrH(x,z);if(h>30)continue;
      if(ed<-5&&rng()<.35)oak(x,z,rr(.8,1.2),rng()<.3);else pine(x,z,rr(.8,1.4),h>22)}
    for(let i=0;i<70;i++){const x=rr(-55,55),z=rr(-42,42);if(Math.abs(x-VCX(z))<4)continue;if(rng()<.5)flowers(x,z,4);else grassTufts(x,z,4)}
    for(let i=0;i<20;i++){const x=rr(-70,70),z=rr(-60,60);if(Math.abs(x-VCX(z))>5)rock(x,z,rr(.6,1.4))}
    const jp=carModel('jeep');jp.g.position.set(10.5,terrH(10.5,36),36);jp.yaw=Math.PI;addVehicle(jp);
    sign([{t:'E2 WORLD â†’'}],'#ffffff','#2f7a3a',2.6,.8,15.5,terrH(15.5,30)+2.2,30,-Math.PI/2,false);B(.15,2,.15,'#5a3a22',15.5,terrH(15.5,30)+1,30.1);
    for(let i=0;i<14;i++)cloud(rr(-170,170),rr(55,75),rr(-170,170),rr(.9,1.6));
    birds(0,35,0,9,45,'#3a3028');
    npcArea(6,[-20,20,10,45],()=>({hat:rng()<.4?'cap':null}));
  }});
function rp2(x,z,a){return a[hash2(Math.floor(x),Math.floor(z),9)*a.length|0]}

/* 6. Gateway of India */
LEVELS.push({id:'gateway',rides:['Ferry'],cardAcc:'#ffb070',name:'Gateway of India',blurb:'A sunset waterfront by Mumbai\'s great arch.',music:'sunset',musicName:'Bansuri and tabla',amb:'harbor',
  sky:{top:'#3b4f8f',hor:'#ffa860',bot:'#d07a4a'},fog:['#f2a874',60,250],sun:{dir:[.12,.13,-1],col:'#ffb070',int:1.05},hemi:['#ffc9a0','#5a4a3a',.62],ambL:['#ffd0a0',.22],
  water:1,waterCol:'#2f6f8a',waveAmp:.2,edge:2,spawn:[0,26,Math.PI],boatRange:190,
  art:{top:'#3b4f8f',hor:'#ffa860',ground:'#cdbb9a',acc:'#c8a373'},
  terrain(x,z){if(z<-12)return[-2,'#8f8470','#7a7060'];if(z<-11)return[2,'#b9a88a','#a69578'];
    if(Math.abs(x+22)<2&&z<-10)return[-2,'#8f8470','#7a7060'];
    return[2,z<34?(((Math.floor(x/2)+Math.floor(z/2))&1)?'#cdbb9a':'#bfae8e'):'#a89a85','#9a8a70']},
  build(){
    const GZ=-1.5,y0=2.8,ST='#c8a373',TR='#a9845a',DK='#7f6140';
    S(30,.8,12,TR,0,2.4,GZ,{g:1});
    for(const s of[-1,1]){S(9.5,13,9,ST,s*8.25,y0+6.5,GZ,{g:1});
      for(const fz of[-1,1]){B(3.6,7,.3,DK,s*8.25,y0+3.5+.4,GZ+fz*4.55);B(2.6,.6,.3,DK,s*8.25,y0+7.6,GZ+fz*4.55);B(1.4,.5,.3,DK,s*8.25,y0+8.1,GZ+fz*4.55);B(4.6,.4,.5,TR,s*8.25,y0+9,GZ+fz*4.6)}
      for(const px of[s*3.75,s*12.75])for(const fz of[-1,1])B(.8,13,.6,TR,px,y0+6.5,GZ+fz*4.6)}
    S(7,3.2,9,ST,0,y0+14.6,GZ,{g:1});
    for(const s of[-1,1]){S(1.2,1,9,ST,s*2.9,y0+11.5,GZ);S(.9,.9,9,ST,s*2.1,y0+12.45,GZ);S(.8,.5,9,ST,s*1.2,y0+12.85,GZ)}
    for(const y of[y0+13.1,y0+16.2])B(26.8,.45,9.7,TR,0,y,GZ);
    S(26,3.6,9,ST,0,y0+18,GZ,{g:1});
    for(let i=-4;i<=4;i++)for(const fz of[-1,1])B(1.4,1.8,.2,DK,i*2.6,y0+18,GZ+fz*4.55);
    B(26.8,.4,9.8,TR,0,y0+20,GZ);
    for(let x=-12.4;x<=12.5;x+=1.24)for(const fz of[-1,1])B(.6,.6,.4,ST,x,y0+20.5,GZ+fz*4.6);
    dome(0,y0+20.2,GZ,3,ST);
    for(const sx of[-1,1])for(const sz of[-1,1]){S(2.8,3.4,2.8,ST,sx*11.6,y0+21.9,GZ+sz*3.2);B(1,1.6,.1,DK,sx*11.6,y0+21.9,GZ+sz*3.2+sz*1.42);dome(sx*11.6,y0+23.6,GZ+sz*3.2,1.5,ST)}
    B(.12,5,.12,'#d9d9d9',0,y0+25,GZ);B(1.6,.9,.04,'#ff9933',.8,y0+27,GZ);
    // sea wall railing and lamps
    for(let x=-70;x<=70;x+=2){if(Math.abs(x+22)<2.5)continue;B(.12,.9,.12,'#2b2b2b',x,2.45,-11.4);if(x<70)B(2,.1,.1,'#2b2b2b',x+1,2.9,-11.4)}
    solid(-72,2,-11.6,-24.5,3.2,-11.2);solid(-19.5,2,-11.6,72,3.2,-11.2);
    for(let x=-60;x<=60;x+=10)lampPost(x,-10.2,2,1);
    // jetty and ferry
    S(4,.3,14,'#8a6a45',-22,1.65,-17,{g:1});for(let z=-23;z<=-11;z+=3)for(const s of[-1,1])B(.3,4,.3,'#5a3a22',-22+s*1.8,0,z);
    const fe=boatModel('ferry');fe.g.position.set(-17,L.water,-21);fe.yaw=Math.PI;addVehicle(fe);
    const fleet=[];for(let i=0;i<3;i++){const f=boatModel('ferry');world.add(f.g);f.g.traverse(m=>{if(m.isMesh)m.castShadow=true});fleet.push({f,a:i*2.1,R:rr(30,60),cz:-80})}
    anims.push((dt,t)=>{for(const o of fleet){o.a+=dt*2.2/o.R;const x=Math.cos(o.a)*o.R*1.5,z=o.cz+Math.sin(o.a)*o.R*.6;o.f.g.position.set(x,L.water+waveY(x,z,t)*.6,z);o.f.g.rotation.set(0,-o.a,0)}});
    // Taj-style hotel
    {const hx=54,hz=26;S(40,16,24,'#eadfc8',hx,10,hz,{g:1});B(40.4,.5,24.4,'#c9b08a',hx,18.2,hz);
     for(let x=hx-18.5;x<=hx+18.5;x+=2.4)for(let y=5;y<17;y+=3){const on=rng()<.55;(on?GL:B)(1.1,1.6,.1,on?'#ffd99a':'#5a6070',x,y,hz-12.05);B(1.4,.25,.2,'#c9b08a',x,y-1,hz-12.1)}
     for(const [dx,dz] of [[-18,-10],[18,-10],[-18,10],[18,10]]){S(5,4,5,'#eadfc8',hx+dx,20.3,hz+dz);dome(hx+dx,22.3,hz+dz,2.4,'#b84a3a')}
     dome(hx,18.4,hz,5,'#b84a3a');sign([{t:'HOTEL'}],'#7a1f1f','#f4ead2',4,1,hx,16.6,hz-12.2,Math.PI,false)}
    // city blocks to the west
    for(let i=0;i<5;i++){const x=-28-i*10,z=rr(30,45),h=rr(8,16);S(8,h,9,rp(['#d9c9a8','#c8b48e','#e0d4bc','#b9a78a']),x,2+h/2,z,{g:1});for(let y=5;y<h;y+=3)for(let k=-3;k<=3;k+=2){const on=rng()<.4;(on?GL:B)(.9,1.3,.1,on?'#ffd99a':'#5a6070',x+k,y,z-4.55)}}
    for(let x=-60;x<=60;x+=9){if(Math.abs(x)<16)continue;palm(x,30)}
    for(const x of[-32,-14,14,32]){S(2,.45,.6,'#5a3a22',x,2.7,-8);B(2,.5,.1,'#5a3a22',x,3.1,-8.3)}
    // vendor carts
    for(const [x,z,c] of [[-26,4,'#d63a2f'],[24,6,'#2e86de'],[-8,16,'#f3c21b']]){S(1.8,1,1,'#7a4a2a',x,2.9,z);B(.08,2.2,.08,'#555',x,3.6,z);B(2.6,.15,2.6,c,x,4.7,z)}
    {const x=12,z=12;for(let i=0;i<7;i++){const bxx=x+rr(-.8,.8),bzz=z+rr(-.8,.8),by=rr(5.4,6.6);B(.5,.6,.5,rp(['#ff6a8a','#ffd34d','#6ad1ff','#9a6aff','#7aff8a']),bxx,by,bzz);B(.03,by-3.2,.03,'#dddddd',(bxx+x)/2,(by+3.2)/2,(bzz+z)/2)}}
    birds(0,30,-2,16,14,'#8a8a8a');birds(20,12,-60,8,30,'#f4f4f4');
    for(let i=0;i<10;i++)cloud(rr(-170,170),rr(55,75),rr(-200,60),rr(1,1.6));
    npcArea(26,[-40,40,-9,30],()=>({hat:rng()<.2?'cap':null,shirt:rp(['#f4f4f4','#e8c36a','#c0392b','#2e86de','#ff9933','#27ae60','#8e44ad','#ecf0f1'])}));
  }});

/* 7. E2 Main Street (layout from the E2 World map: 1 map pixel = 0.1 m) */
const TX=px=>(px-2750)*.1,TZ=py=>(py-1340)*.1;
const TOWN=[ // id, sign, x, y, w, h, door, height, depth, wall, roof type, roof colour
 ['welcome','WELCOME CENTER',1459,1084,210,132,103,5.2,0,'#f3e7c9','gable','#2f8077'],
 ['clothes','CLOTHES',1671,1080,204,136,102,6,0,'#d8c6a0','gable','#3e3b46'],
 ['chateau','CHATEAU',1877,1039,320,177,161,15.5,13,'#f4ead2','mansard','#5a6e94'],
 ['arcade','THE ARCADE',2202,1076,192,140,99,8.5,0,'#4b1f6d','flat','#3a1752'],
 ['bank','E2 BANK',2400,1056,150,160,77,7,0,'#f2dc96','hip','#36426e'],
 ['oficina','LA OFICINA',2565,1050,263,166,145,8,0,'#eef1f2','flat','#dfe4e6'],
 ['coffee','COFFEE SHOP',2842,1031,186,185,145,6.4,0,'#6f8f6b','gable','#2e3a5e'],
 ['indian','PUNJABI DHABA',3042,1016,171,200,94,6.6,0,'#e3a74c','gable','#b8553a'],
 ['biggym','THE BIG GYM',3229,1066,209,150,111,6.4,0,'#9b2f27','gable','#b9583c'],
 ['kaintayo','KAIN TAYO',3496,1060,220,156,108,6,0,'#efe1c3','gable','#c0603f'],
 ['theater','CINEMA',3732,1096,196,120,79,7.4,0,'#f1ede0','flat','#2f5fa8'],
 ['garage','THE GARAGE',1401,1321,289,145,144,7,0,'#a4aab0','flat','#4a4f57'],
 ['broadway','BROADWAY',1724,1312,216,150,108,8.6,0,'#8b1d24','flat','#6a1219'],
 ['customs','E2 CUSTOMS',1954,1361,260,101,130,5.6,9,'#23535a','gable','#3b3f45'],
 ['photo','PHOTO STUDIO',2228,1312,147,150,119,7.6,0,'#2c3c8f','hip','#4b3f8f'],
 ['comedy','COMEDY',2389,1390,96,72,48,4.6,6.4,'#a8443a','flat','#4a3a52'],
 ['gallery','GALLERY',2488,1345,176,117,88,5.8,9,'#d9c8a6','gable','#3a3540'],
 ['grocery','CORNER GROCERY',2666,1312,153,150,124,8,0,'#a6432c','flat','#7a2e1e'],
 ['garden','E2 GARDEN',2835,1312,164,150,83,5,0,'#6f8f5c','glass','#2f6b55'],
 ['radio','E2 RADIO',3015,1269,190,193,27,5,10.9,'#6b2f17','flat','#4a2a1a'],
 ['orangestore','ORANGE STORE',3222,1338,230,124,114,6.6,9.5,'#f6f3ee','flat','#f28c28']];
const PLAZA=[[2662,1442,548,20],[3212,1420,250,24],[1714,1442,950,20],[2344,1518,16,50],[2288,1512,128,16],[2292,1276,94,40],[2375,1276,14,190],[1690,1276,34,190],[2819,1316,16,150],[2999,1316,16,150]];
const DIRT=[[1500,1000,150,50],[2200,1010,180,50],[2470,990,90,60],[3110,1000,110,40],[1700,1290,180,20],[2010,1290,180,40],[2580,1285,80,35],[3260,1275,160,45]];
const FOLK=[
 ['Marco',1892,1245,'#c68863','#2a1c12','#d94f30','#33526e',0,['Beautiful day for a walk down Main Street.','I wave at everybody on this street. It is my whole thing.']],
 ['Priya',2152,1245,'#8a5a34','#120d0b','#7a3fa0','#26324a',1,["Have you tried the tacos from Raj's truck yet? So good."]],
 ['Tomas',2612,1250,'#e8b48c','#6b4423','#2e7d4f','#5a4632',0,['Main Street is my favorite loop on the whole island.']],
 ['Ana',3077,1245,'#f0c8a0','#b5522a','#e8b93b','#7a2e3a',1,['This island is the friendliest place I have ever lived.']],
 ['Leo',3232,1245,'#6e4525','#0e0e12','#2b5ea7','#d8d2c4',0,['If you see G Love at the radio station, tell him Leo says hi.']],
 ['Mia',3512,1262,'#ffd9b3','#e3c565','#e56aa0','#3c5a78',1,['I am collecting hellos today. You are number twelve!']],
 ['Ken',3792,1250,'#d9a066','#3a3a40','#4a4e57','#22242c',0,['Nice day to be outside, right?']],
 ['Rosa',3872,1262,'#a0663a','#571f14','#c22f4e','#efe6d0',1,['The garden by the radio station smells amazing today.']],
 ['Eli',3990,1255,'#8a5a34','#d8d8dc','#3f8f8a','#4a3626',0,['I walk this street every morning. Best habit I ever made.']],
 ['June',3600,1258,'#f0c4a0','#7a4a21','#5b8c3e','#8a3324',1,['Welcome to Main Street! We are glad you are here.']],
 ['Jishal',1681,1490,'#b07a4e','#17130f','#191a20','#191a20',0,['Hi, I am Jishal. Yes, the suit is everyday wear.','Have you seen the Garage yet? The go-karts are my favorite.','Sam put me in the world. Best day ever, honestly.']],
 ['Sam',1520,1243,'#f0c8a0','#1a1410','#f2e6a8','#3a5a8a',1,['Welcome to E2! I am Sam. Ask me anything: what to do, where things are, how to earn pesos.','Golden hour out by the ferry is unreal.','New here? Start with the Welcome Coin inside the Welcome Center.']],
 ['Dave',2272,1580,'#f0c8a0','#cfcfd4','#2f6fd0','#33415a',0,['Welcome to E2! I write the songs around here.','The view from Peaceful Lookout is unreal.','Grab a car and hit the beach. Any of them. They are all ours.']]];
function nameTag(name){const c=document.createElement('canvas');c.width=256;c.height=64;const x=c.getContext('2d');x.font='800 30px Rubik, sans-serif';const tw=Math.min(240,x.measureText(name).width+30);x.fillStyle='rgba(22,24,30,.85)';x.beginPath();x.rect(128-tw/2,10,tw,44);x.fill();x.fillStyle='#fff';x.textAlign='center';x.textBaseline='middle';x.fillText(name,128,33);
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c)}));s.scale.set(1.7,.42,1);s.position.y=2.45;return s}
function townBuilding(b){
  const [id,sg,px,py,pw,ph,door,H,Dd,wall,rt,rc]=b,W=pw*.1,D=Dd||clamp(ph*.1*.72,6.5,12),x0=TX(px),zf=TZ(py+ph)-1.2,cx=x0+W/2,cz=zf-D/2,gy=1,top=gy+H,dX=TX(px+door);
  S(W,H,D,wall,cx,gy+H/2,cz,{g:1});B(W+.12,.4,D+.12,shade(wall,.78),cx,gy+.2,cz);B(W+.2,.3,D+.2,shade(wall,.85),cx,top-.15,cz);
  const glass=id==='oficina'||id==='orangestore';
  // roof
  if(rt==='gable'||rt==='glass'){const k=Math.max(3,Math.round(Math.min(3.2,D*.32)/.5));for(let i=0;i<k;i++)B(W+.7,.5,(D+.9)*(1-i/k),rt==='glass'?(i%2?'#cff3ea':'#b8e6da'):shade(rc,1-i*.03),cx,top+.25+i*.5,cz,{g:.5})}
  else if(rt==='hip'){for(let i=0;i<6;i++){const k=1-i/6*.85;B((W+.6)*k,.5,(D+.6)*k,shade(rc,1-i*.03),cx,top+.25+i*.5,cz,{g:.5})}}
  else if(rt==='mansard'){for(let i=0;i<5;i++){const k=1-i*.05;B((W+.4)*k,.7,(D+.4)*k,rc,cx,top+.35+i*.7,cz,{g:.7})}B(W*.76,.3,D*.76,shade(rc,.85),cx,top+3.65,cz);
    for(let i=0;i<9;i++){const x=x0+2.2+i*(W-4.4)/8;B(1.1,1.4,.8,wall,x,top+1.6,zf+.1);GL(.6,.7,.06,'#bfe4f7',x,top+1.6,zf+.52)}}
  else{B(W,.2,D,shade(rc,.9),cx,top+.1,cz);for(const s of[-1,1]){B(W+.2,.7,.35,rc,cx,top+.35,cz+s*(D/2));B(.35,.7,D,rc,cx+s*(W/2),top+.35,cz)}}
  // shop front
  const ff=zf+.06;
  if(glass){B(W-.4,H-2.2,.1,'#bfe6f2',cx,gy+(H-2.2)/2+.3,ff);for(let x=x0+.3;x<x0+W;x+=W/6)B(.18,H-2.2,.14,'#f8fafa',x,gy+(H-2.2)/2+.3,ff+.02);GL(W-1,1.2,.06,'#fff4dc',cx,gy+1.1,ff+.04)}
  else{
    for(const [a,c] of [[x0+.7,dX-1.5],[dX+1.5,x0+W-.7]]){const sp=c-a;if(sp<1.2)continue;B(sp+.24,2.5,.1,shade(wall,.6),(a+c)/2,gy+1.75,ff);GL(sp,2.1,.08,id==='arcade'?'#9a6aff':'#ffe6b0',(a+c)/2,gy+1.75,ff+.03)}
    for(let y=gy+4.4;y<top-1.2;y+=2.9)for(let x=x0+1.4;x<x0+W-1;x+=2.5){const on=rng()<.3;B(1.5,1.8,.1,'#f2eee4',x+.6,y,ff);(on?GL:B)(1.2,1.5,.08,on?'#ffd879':'#93c6e6',x+.6,y,ff+.03)}}
  B(2,2.9,.12,'#3a2a1c',dX,gy+1.45,ff);B(1.6,2.6,.1,id==='arcade'?'#6a2a9a':'#2f6b5a',dX,gy+1.3,ff+.04);GL(.9,.7,.05,'#ffd879',dX,gy+1.8,ff+.1);
  const sw=Math.min(W*.72,7.5);sign([{t:sg}],id==='arcade'?'#ffffff':'#fff6dc',id==='arcade'?'#2b0f45':shade(rc,.8),sw,.95,cx,gy+3.45,zf+.2,0);
  // back windows
  for(let y=gy+1.6;y<top-1;y+=2.9)for(let x=x0+1.4;x<x0+W-1;x+=2.6){const on=rng()<.2;(on?GL:B)(1.2,1.5,.08,on?'#ffd879':'#93c6e6',x+.6,y,zf-D-.05)}
  // specials
  if(id==='arcade'){for(const x of[x0+.15,x0+W-.15])GL(.18,H,.18,'#3ff2ff',x,gy+H/2,ff+.05);GL(W,.2,.18,'#ff3fd0',cx,top-.2,ff+.05);for(let i=0;i<3;i++)B(10-i*3.2,1.2,.6,wall,cx,top+.6+i*1.2,zf-.3)}
  if(id==='theater'||id==='broadway'||id==='comedy'){for(let k=0;k<=Math.floor(sw/.5);k++)for(const y of[gy+3.45-.55,gy+3.45+.55])GL(.14,.14,.14,'#fff2b0',cx-sw/2+k*.5,y,zf+.42)}
  if(id==='radio'){const tx=x0+W-3.4,tz=zf-D+3;for(let i=0;i<13;i++){const w=1.8*(1-i/16);for(const[sx,sz]of[[-1,-1],[1,-1],[-1,1],[1,1]])B(.12,1,.12,i%2?'#f2f2f2':'#d6332b',tx+sx*w/2,top+i+.5,tz+sz*w/2);B(w,.08,w,i%2?'#f2f2f2':'#d6332b',tx,top+i+1,tz)}GL(.4,.4,.4,'#ff3030',tx,top+13.3,tz)}
  if(id==='grocery'){for(let i=0;i<Math.floor(W/.6);i++)B(.6,.1,1.7,i%2?'#f3ece0':'#e0302f',x0+.3+i*.6,gy+3.0,ff+.85,{rx:.35});const cr=['#e0302f','#5fbf4f','#ff8c3a','#ffd34d','#a8d84f','#8a3aa0'];for(let k=0;k<6;k++){const x=x0+1.1+k*1.45;B(1.2,.55,.9,'#a87a4a',x,gy+.28,ff+.8);B(1,.18,.7,cr[k],x,gy+.62,ff+.8)}}
  if(id==='coffee'){for(let i=0;i<14;i++)B(.6,.1,1.4,i%2?'#f3e6c4':'#8a4a2a',x0+.6+i*.6,gy+3.0,ff+.7,{rx:.35});for(const x of[x0+2,x0+5])S(1,.8,1,'#4a2c18',x,gy+.4,ff+2.4)}
  if(id==='chateau'){for(const x of[x0+3,x0+W-3])B(.8,2,.8,'#b0563c',x,top+4.6,cz)}
  if(id==='indian'||id==='kaintayo'){for(const x of[dX-1.6,dX+1.6]){B(.24,.35,.24,'#ffcf6a',x,gy+2.2,ff+.2,{glow:true})}}
  if(id==='garden'){for(let k=0;k<6;k++)flowers(x0+1+k*(W-2)/5,zf+1.2,4)}
  if(id==='garage'){for(let k=0;k<3;k++)B(.9,.3,.9,'#1d1d1f',x0-.6,gy+.15+k*.3,zf-.6)}
}
LEVELS.push({id:'town',name:'E2 Main Street',blurb:'The island\'s Main Street: the arcade, the cinema, Kain Tayo and friendly locals.',rides:['Jeep','Coupe','Talk to locals'],cardAcc:'#ffd34d',music:'town',musicName:'Sunny ukulele',amb:'birds',size:280,
  sky:{top:'#4f9be8',hor:'#d8efff',bot:'#a9c6dc'},fog:['#cfe8f7',90,300],sun:{dir:[.45,.75,.35],col:'#fff3dc',int:.9},hemi:['#eaf6ff','#6a8a4a',.6],ambL:['#ffffff',.16],
  water:.4,waterCol:'#3d8fd6',waveAmp:.12,edge:-2,spawn:[TX(2298),TZ(1236),Math.PI],boatRange:180,
  art:{top:'#4f9be8',hor:'#d8efff',ground:'#7cc35a',acc:'#ffd34d'},
  terrain(x,z){const px=x*10+2750,py=z*10+1340;
    const land=(px>1440&&px<4100&&py>880&&py<1740)||(px>1362&&px<=1440&&py>1300&&py<1740);
    if(!land)return[-2,'#d8c79a','#c9b88a'];
    const inR=r=>px>=r[0]&&px<r[0]+r[2]&&py>=r[1]&&py<r[1]+r[3];
    if((py>=1216&&py<1276)||inR([1376,1462,2530,56])||inR([1376,1473,480,135]))return[1,rp2(x,z,['#a6a6ab','#9b9ba1','#aeaeb3','#a0a0a6']),'#8a8a90'];
    if((py>=1202&&py<1216)||PLAZA.some(inR))return[1,rp2(x,z,['#cfc4ab','#c6bba2','#d4c9b1']),'#c8bea8'];
    if(DIRT.some(inR))return[1,'#d9c38c','#b9a36c'];
    const edge=Math.min(px-1440,4100-px,py-880,1740-py);if(edge<25&&!(px<1440))return[1,'#ecd9a0','#d8c48a'];
    return[1,((Math.floor(x/2)+Math.floor(z/2))&1)?'#67a646':'#609c41','#8a6a45']},
  build(){
    for(const b of TOWN)townBuilding(b);
    const inside=(x,z,m)=>TOWN.some(b=>{const W=b[4]*.1,D=b[8]||clamp(b[5]*.1*.72,6.5,12),x0=TX(b[2]),zf=TZ(b[3]+b[5])-1.2;return x>x0-m&&x<x0+W+m&&z>zf-D-m&&z<zf+m});
    const doorNear=x=>TOWN.some(b=>Math.abs(TX(b[2]+b[6])-x)<3.2);
    // fountain, gazebo, benches
    {const x=TX(2314),z=TZ(1338);S(4.4,.7,4.4,'#c8c2b8',x,1.35,z,{g:.5});B(3.8,.1,3.8,'#6ab8f0',x,1.72,z);S(.6,1.8,.6,'#c8c2b8',x,2.6,z);B(1.6,.3,1.6,'#c8c2b8',x,3.5,z);B(1.2,.08,1.2,'#6ab8f0',x,3.66,z);
     let st=0;anims.push(dt=>{st-=dt;if(st<0){st=.12;puff(x+rnd(-.3,.3),3.8,z+rnd(-.3,.3),'#bfe6ff',1,.15,2.2,.1,.5)}})}
    {const x=TX(2328),z=TZ(1518);S(6.4,.3,6.4,'#e8e2d4',x,1.15,z);for(const[a,c]of[[-1,-1],[1,-1],[-1,1],[1,1]])S(.25,3,.25,'#f6f3ee',x+a*2.8,2.8,z+c*2.8);for(let i=0;i<5;i++)B(7.2-i*1.4,.45,7.2-i*1.4,i%2?'#c8604a':'#b8553f',x,4.5+i*.45,z)}
    for(const px of[2294,2358]){const x=TX(px),z=TZ(1392);S(2.4,.45,.6,'#a8743e',x,1.45,z);B(2.4,.5,.12,'#a8743e',x,1.95,z+.3)}
    // lamps along both sides of Main Street
    for(let px=1560;px<4060;px+=130){const x=TX(px);if(!doorNear(x))lampPost(x,TZ(1210),1);if(px<3900&&!inside(TX(px+40),TZ(1282),.4))lampPost(TX(px+40),TZ(1282),1)}
    for(let px=1500;px<3900;px+=150){const x=TX(px);if(!inside(x,TZ(1524),.4))lampPost(x,TZ(1524),1)}
    // trees: forest to the north, park to the south
    for(let i=0;i<260;i++){const x=TX(rr(1450,4090)),z=TZ(rr(890,1020));if(!inside(x,z,1.5))pine(x,z,rr(.8,1.3))}
    for(let i=0;i<110;i++){const x=TX(rr(1450,4090)),z=TZ(rr(1600,1725));const px=x*10+2750;if(!inside(x,z,1.5)&&!(px>2250&&px<2450))(rng()<.5?pine:oak)(x,z,rr(.8,1.2),rng()<.3)}
    for(let i=0;i<40;i++){const x=TX(rr(3930,4090)),z=TZ(rr(1290,1460));if(!inside(x,z,1.5))oak(x,z,rr(.9,1.2),rng()<.4)}
    for(const [px,py] of [[2304,1492],[2388,1492],[2304,1536],[2388,1536],[1942,1222],[2106,1222]])flowers(TX(px),TZ(py),5);
    // townsfolk you can talk to
    for(const f of FOLK){const [name,hx,hy,skin,hair,shirt,pants,long,lines]=f;const p=person({skin,hair,shirt,pants,long:!!long,hat:name==='Sam'?'straw':null});
      const x=TX(hx),z=TZ(hy);p.g.position.set(x,groundAt(x,z,99),z);p.g.add(nameTag(name));world.add(p.g);
      npcs.push({p,area:[x-10,x+10,z-1.2,z+1.2],tx:x,tz:z,wait:rnd(0,3),speed:rnd(1,1.4),face:0,talk:{name,lines,li:-1}})}
    npcArea(10,[TX(1500),TX(4000),TZ(1220),TZ(1272)]);
    const jp=carModel('jeep');jp.g.position.set(TX(1660),1,TZ(1262));jp.yaw=Math.PI/2;addVehicle(jp);
    const sp=carModel('sports');sp.g.position.set(TX(1620),1,TZ(1495));sp.yaw=Math.PI/2;addVehicle(sp);
    for(let i=0;i<14;i++)cloud(rr(-200,200),rr(55,80),rr(-200,200),rr(1,1.6));
    birds(TX(2300),26,TZ(1300),10,30,'#f4f4f4');
  }});

/* 8. Tabletop Isle: a terraced diorama island on a cosy wooden table (half-size blocks) */
const haloTex=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');const g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,244,210,1)');g.addColorStop(.25,'rgba(255,205,130,.5)');g.addColorStop(1,'rgba(255,180,90,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)})();
function halo(x,y,z,s,op=1){const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:haloTex,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:op}));sp.position.set(x,y,z);sp.scale.set(s,s,1);world.add(sp);return sp}
const TI={
  tiers:[4,7.5,11,14.5],TABLE:64,
  R:th=>45+4*Math.sin(3*th+.7)+2.5*Math.sin(5*th+2)+1.5*Math.sin(9*th),
  f(x,z){return 11.5*Math.exp(-((x+9)**2+(z+15)**2)/882)+8*Math.exp(-((x-24)**2+(z+11)**2)/288)+2.2*Math.exp(-((x+30)**2+(z-2)**2)/162)+(fbm(x*.08,z*.08,31)-.5)*2.2},
  bay(x,z){return((x-4)/16)**2+((z-25)/11)**2},
  // the shape before paths and pads: table, coast, bay, terraces
  base(x,z){const r=Math.hypot(x,z);if(r>TI.TABLE)return -30;const Rr=TI.R(Math.atan2(z,x));if(r>Rr)return 0;
    const e=TI.bay(x,z);if(e<1)return 1;if(e<1.3)return 4;
    let t=clamp(Math.floor(TI.f(x,z)/2.6),0,3);if(r>Rr-3)t=Math.min(t,Math.max(0,Math.floor((Rr-r)/1)));return TI.tiers[t]},
  paths:[[[2,13.5],[-3,8],[-6,0],[-8,-8],[-9,-15]],[[-6,0],[-18,3],[-27,-2]],[[-8,-8],[4,-11],[17,-12],[22,-11]],[[2,13.5],[14,11],[25,6],[29,3]],[[-3,8],[-14,15],[-21,20]],[[17,-12],[13,-24],[6,-31]],[[-9,-15],[-14,-22]]],
  houses:[[-29,-3,0,6,5,'#9a6a3a'],[24,-13.5,Math.PI,6.5,5,'#8a5530'],[30.5,1.5,-Math.PI/2,5.5,4.5,'#a0703f'],[-22,21.5,0,5,4.5,'#8a5530'],[-15,-25,0,5.5,4.5,'#9a6a3a'],[6,-33,0,5,4,'#a0703f']],
  pH:null,pad:null,
  prep(){const n=N,pH=new Float32Array(n*n).fill(NaN);TI.pH=pH;const idx=(x,z)=>{const ix=Math.floor(x/CELL+HALF),iz=Math.floor(z/CELL+HALF);return(ix<0||iz<0||ix>=n||iz>=n)?-1:iz*n+ix};
    TI.pad=TI.houses.map(h=>{const sw=(Math.abs(Math.sin(h[2]))>.5),w=(sw?h[4]:h[3])+3,d=(sw?h[3]:h[4])+3;return{x0:h[0]-w/2,x1:h[0]+w/2,z0:h[1]-d/2,z1:h[1]+d/2,y:TI.base(h[0],h[1])}});
    for(const pl of TI.paths){const pts=[];for(let i=0;i<pl.length-1;i++){const [ax,az]=pl[i],[bx,bz]=pl[i+1],L2=Math.hypot(bx-ax,bz-az),k=Math.ceil(L2/.25);for(let j=0;j<k;j++){const t=j/k;pts.push([ax+(bx-ax)*t,az+(bz-az)*t])}}pts.push(pl[pl.length-1]);
      const g=pts.map(p=>{const pd=TI.pad.find(q=>p[0]>q.x0&&p[0]<q.x1&&p[1]>q.z0&&p[1]<q.z1);return pd?pd.y:TI.base(p[0],p[1])});const k=.25*1.05;
      for(let i=1;i<g.length;i++)g[i]=Math.min(g[i],g[i-1]+k);for(let i=g.length-2;i>=0;i--)g[i]=Math.min(g[i],g[i+1]+k);
      pts.forEach((p,i)=>{const dx=(pts[Math.min(i+1,pts.length-1)][0]-pts[Math.max(i-1,0)][0]),dz=(pts[Math.min(i+1,pts.length-1)][1]-pts[Math.max(i-1,0)][1]),l=Math.hypot(dx,dz)||1,nx=-dz/l,nz=dx/l;
        for(let o=-1.1;o<=1.1;o+=.25){const j=idx(p[0]+nx*o,p[1]+nz*o);if(j<0)continue;const v=Math.floor(g[i]/.5)*.5;if(isNaN(pH[j])||v<pH[j])pH[j]=v}})}},
  terrain(x,z){
    const r=Math.hypot(x,z);
    if(r>TI.TABLE)return[-30,'#3a2a22','#2a1d16'];
    const Rr=TI.R(Math.atan2(z,x));
    if(r>Rr){const pl=Math.floor((x+64)/1.5);const c=['#8a5a36','#7d5131','#93633d','#86562f'][pl%4];return[0,r>TI.TABLE-1.2?'#5a3a22':shade(c,.94+hash2(Math.floor(x),Math.floor(z*.3),5)*.1),'#4a2e1a']}
    const ix=Math.floor(x/CELL+HALF),iz=Math.floor(z/CELL+HALF),p=TI.pH[iz*N+ix];
    const rock=y=>{const c=['#77736f','#85807a','#6a6662','#8e8983','#7d7975','#706b66'][Math.floor(hash2((ix>>1)*13+(iz>>1)*7,Math.floor(y),3)*6)];return (y%1)<.01?shade(c,.82):c};
    if(!isNaN(p))return[p,rp2(x*2,z*2,['#b9ad97','#a99d88','#c2b6a0','#9f9480']),rock];
    const pd=TI.pad.find(q=>x>q.x0&&x<q.x1&&z>q.z0&&z<q.z1);if(pd)return[pd.y,rp2(x*2,z*2,['#9a8a6a','#8f7f60','#a3936f']),rock];
    const h=TI.base(x,z),e=TI.bay(x,z);
    if(e<1)return[h,'#c9b98a',rock];
    if(e<1.12)return[h,rp2(x*2,z*2,['#e6d39c','#dcc890']),rock];
    if(r>Rr-1.2)return[h,rp2(x*2,z*2,['#5f7f3e','#7d7975','#57793a']),rock];
    const n=fbm(x*.15,z*.15,8);return[h,n>.64?'#6aa646':n>.42?'#5c9a3e':'#4f8a35',rock];
  },
  waterZone:(x,z)=>TI.bay(x,z)<1.02,
  cottage(cx,cz,ry,w,d,roofC){
    const y=terrH(cx,cz),cs=Math.cos(ry),sn=Math.sin(ry);
    const P=(dx,dz)=>[cx+dx*cs+dz*sn,cz-dx*sn+dz*cs];
    const b=(bw,bh,bd,c,dx,yy,dz,o={})=>{const [x,z]=P(dx,dz);B(bw,bh,bd,c,x,yy,z,Object.assign({ry},o))};
    const g=(bw,bh,bd,c,dx,yy,dz)=>b(bw,bh,bd,c,dx,yy,dz,{glow:true});
    b(w+.5,.9,d+.5,'#8a857f',0,y+.45,0,{g:.5});
    b(w,2.7,d,'#eadcbf',0,y+.9+1.35,0,{g:.5});
    for(const sx of[-1,1])for(const sz of[-1,1])b(.28,2.7,.28,'#5a3a22',sx*(w/2-.1),y+2.25,sz*(d/2-.1));
    for(const yy of[y+1,y+3.5])b(w+.06,.22,d+.06,'#5a3a22',0,yy,0);
    for(const sz of[-1,1]){b(.2,2.5,.06,'#5a3a22',-w/4,y+2.25,sz*(d/2+.02));b(.2,2.5,.06,'#5a3a22',w/4,y+2.25,sz*(d/2+.02))}
    b(1.1,1.9,.12,'#5a3420',0,y+1.85,d/2+.04);g(.4,.4,.06,'#ffd88a',0,y+2.3,d/2+.11);
    for(const sx of[-1,1]){b(1.0,1.0,.1,'#5a3a22',sx*(w/2-1.25),y+2.4,d/2+.03);g(.75,.75,.08,'#ffcf7a',sx*(w/2-1.25),y+2.4,d/2+.06);b(1.0,1.0,.1,'#5a3a22',sx*(w/2-1.25),y+2.4,-d/2-.03);g(.75,.75,.08,'#ffcf7a',sx*(w/2-1.25),y+2.4,-d/2-.06);b(1.2,.18,.3,'#7a5a3a',sx*(w/2-1.25),y+1.83,d/2+.15)}
    for(const sx of[-1,1]){b(.1,.9,.9,'#5a3a22',sx*(w/2+.03),y+2.4,0);g(.08,.7,.7,'#ffcf7a',sx*(w/2+.06),y+2.4,0)}
    const k=7;for(let i=0;i<k;i++){const f=1-i/k;b(w+1,.4,(d+1.2)*f,shade(roofC,1-i*.04),0,y+3.75+i*.4,0,{g:.5})}
    b(w+1.1,.25,.5,shade(roofC,.7),0,y+3.75+k*.4,0);
    const [chx,chz]=P(w/2-1.1,-d/4);B(.8,2.4,.8,'#7d7873',chx,y+5.6,chz,{g:.5});
    let st=rnd(0,1);anims.push(dt=>{st-=dt;if(st<0){st=.6;puff(chx,y+6.9,chz,'#c9c2b8',1,.25,.9,.08,2.2)}});
    const [lx,lz]=P(.9,d/2+.25);GL(.25,.35,.25,'#ffcf6a',lx,y+2.75,lz);lightCands.push(new V3(lx,y+2.6,lz+.5));halo(lx,y+2.75,lz,1.6,.8);
    const hw=(Math.abs(sn)>.5?d:w)/2+.3,hd=(Math.abs(sn)>.5?w:d)/2+.3;solid(cx-hw,y,cz-hd,cx+hw,y+3.6,cz+hd);
  },
  lantern(x,z){const y=terrH(x,z);B(.14,1.4,.14,'#2a2a2e',x,y+.7,z);GL(.3,.38,.3,'#ffcf6a',x,y+1.55,z);B(.36,.08,.36,'#2a2a2e',x,y+1.78,z);lightCands.push(new V3(x,y+1.6,z));halo(x,y+1.55,z,1.4,.7)},
  boulder(x,z,s){const y=terrH(x,z);B(1.3*s,1*s,1.1*s,rp(['#7d7873','#6f6a66','#8a857f']),x,y+.45*s,z,{ry:rr(0,3),g:.5,solid:true});B(.8*s,.7*s,.8*s,'#8f8a84',x+.4*s,y+.9*s,z+.2*s,{ry:rr(0,3),g:.5});B(.6*s,.25*s,.7*s,'#6f9a4a',x,y+1.02*s,z,{ry:rr(0,3)})},
  pier(x0,z0,x1,z1,w,y){const along=Math.abs(x1-x0)>Math.abs(z1-z0);const L2=along?Math.abs(x1-x0):Math.abs(z1-z0);const cx=(x0+x1)/2,cz=(z0+z1)/2;
    S(along?L2:w,.25,along?w:L2,'#a07444',cx,y-.12,cz);for(let s=0;s<=L2;s+=.6)B(along?.06:w,.02,along?w:.06,'#7a5530',along?Math.min(x0,x1)+s:cx,y+.01,along?cz:Math.min(z0,z1)+s);
    for(let s=0;s<=L2;s+=2.4)for(const o of[-1,1]){const px=along?Math.min(x0,x1)+s:cx+o*(w/2-.1),pz=along?cz+o*(w/2-.1):Math.min(z0,z1)+s;B(.3,y-.5,.3,'#5a3a20',px,(y+.5)/2,pz);B(.32,.5,.32,'#6b4a2a',px,y+.25,pz)}}
};
LEVELS.push({id:'diorama',name:'Tabletop Isle',blurb:'A tiny terraced island on a cosy table: stone stairs, cottages, docks and a glowing lamp.',rides:['Sailboat','Stairs galore'],cardAcc:'#ffcf6a',music:'cozy',musicName:'Music box',amb:'cozy',size:260,cell:.5,
  sky:{top:'#1c140f',hor:'#4a3324',bot:'#140d0a'},fog:['#3a2a20',75,210],sun:{dir:[-.45,.8,.35],col:'#ffcf96',int:.66},hemi:['#ffcf98','#2a1d12',.4],ambL:['#ffc890',.12],night:true,
  water:2.6,waterCol:'#2f78c0',waveAmp:.06,edge:-30,poolInt:.5,waterBox:[4,25,36,26],spawn:[1,12.5,Math.PI],
  art:{top:'#1c140f',hor:'#4a3324',ground:'#6fae45',acc:'#ffcf6a'},
  prep:TI.prep,terrain:TI.terrain,waterZone:TI.waterZone,
  build(){
    seed(4242);
    for(const h of TI.houses)TI.cottage(...h);
    // the big lamp on the top terrace
    {const x=-9,z=-17,y=terrH(x,z);S(1.4,.6,1.4,'#3a3a40',x,y+.3,z);S(.4,7,.4,'#2a2a2e',x,y+3.8,z);B(1.4,.15,1.4,'#2a2a2e',x,y+7.3,z);GL(1,1,1,'#fff1c4',x,y+7.9,z);B(1.3,.2,1.3,'#2a2a2e',x,y+8.5,z);
     lightCands.push(new V3(x,y+7.4,z));const hl=halo(x,y+7.9,z,7);anims.push((dt,t)=>{hl.scale.setScalar(7+Math.sin(t*2.3)*.3)})}
    // docks and boats
    TI.pier(2,13.6,2,27,2.2,3.1);TI.pier(-1,25.5,5,25.5,2,3.1);TI.pier(19.5,22,12,22,2,3.1);TI.pier(-11,26,-5,26,1.8,3.1);
    for(const [x,z] of[[3.2,15],[0.8,16.5],[18.6,21.2],[-10,25.4]]){B(.8,.8,.8,'#9a6a3a',x,3.5,z,{g:.4});B(.82,.1,.82,'#6b4a2a',x,3.65,z)}
    for(const [x,z] of[[1,18],[17,22.8]]){B(.7,.9,.7,'#7a4a2a',x,3.55,z);B(.74,.1,.74,'#4a4a4a',x,3.4,z);B(.74,.1,.74,'#4a4a4a',x,3.75,z)}
    const boat=boatModel('sail');boat.g.position.set(5.6,L.water,21.5);boat.yaw=Math.PI;addVehicle(boat);
    {const x=-7,z=29.5;B(1.2,.4,3,'#7a4a2a',x,2.75,z);B(.15,.5,3,'#8b5a32',x-.6,2.9,z);B(.15,.5,3,'#8b5a32',x+.6,2.9,z);B(1.0,.1,.3,'#a07444',x,3.05,z+.5);anims.push((dt,t)=>{})}
    // lanterns along the paths
    for(const pl of TI.paths)for(let i=0;i<pl.length-1;i++){const [ax,az]=pl[i],[bx,bz]=pl[i+1],L2=Math.hypot(bx-ax,bz-az);for(let s=3;s<L2;s+=7){const t=s/L2,x=ax+(bx-ax)*t,z=az+(bz-az)*t,nx=-(bz-az)/L2,nz=(bx-ax)/L2;TI.lantern(x+nx*1.7,z+nz*1.7)}}
    // trees, bushes, rocks, flowers, fences on cliff edges
    const onPath=(x,z)=>{const ix=Math.floor(x/CELL+HALF),iz=Math.floor(z/CELL+HALF);for(let a=-3;a<=3;a++)for(let b2=-3;b2<=3;b2++){const j=(iz+b2)*N+ix+a;if(!isNaN(TI.pH[j]))return true}return false};
    const onPad=(x,z,m=1)=>TI.pad.some(q=>x>q.x0-m&&x<q.x1+m&&z>q.z0-m&&z<q.z1+m);
    const ok=(x,z,m)=>{const r=Math.hypot(x,z),Rr=TI.R(Math.atan2(z,x));return r<Rr-2&&TI.bay(x,z)>1.35&&!onPath(x,z)&&!onPad(x,z,m)};
    for(let i=0;i<360;i++){const x=rr(-48,48),z=rr(-48,48);if(!ok(x,z,2))continue;const k=rng();if(k<.45)pine(x,z,rr(.6,1.15),false);else if(k<.78)oak(x,z,rr(.55,.9),rng()<.3);else TI.boulder(x,z,rr(.6,1.3))}
    // rocky crags standing out of the terraces
    for(let i=0,n=0;i<200&&n<10;i++){const x=rr(-40,40),z=rr(-40,30);if(!ok(x,z,3))continue;n++;const y=terrH(x,z),hh=rr(2.5,5);for(let k=0;k*1.1<hh;k++){const s=1-k*.12;B(rr(1.6,2.4)*s,1.2,rr(1.6,2.4)*s,rp(['#77736f','#85807a','#6a6662','#8e8983']),x+rr(-.3,.3),y+.6+k*1.1,z+rr(-.3,.3),{ry:rr(0,3),g:.5,solid:true})}B(1.4,.3,1.4,'#5c9a3e',x,y+.75+Math.ceil(hh/1.1)*1.1-.5,z)}
    for(let i=0;i<260;i++){const x=rr(-48,48),z=rr(-48,48);if(!ok(x,z,.5))continue;const y=terrH(x,z),k=rng();
      if(k<.4)B(rr(.6,1.2),rr(.5,.9),rr(.6,1.2),rp(['#4f8f3a','#5aa044','#3f7f30']),x,y+.3,z,{ry:rr(0,3)});
      else if(k<.75){for(let j=0;j<4;j++){const fx=x+rr(-.8,.8),fz=z+rr(-.8,.8),fy=terrH(fx,fz);B(.06,.22,.06,'#3c7a2a',fx,fy+.11,fz);B(.16,.12,.16,rp(['#ffd34d','#ff7aa8','#ffffff','#b48cff','#ff6a3d']),fx,fy+.27,fz)}}
      else for(let j=0;j<5;j++){const fx=x+rr(-.6,.6),fz=z+rr(-.6,.6),fy=terrH(fx,fz);B(.08,rr(.2,.45),.08,'#6aae3c',fx,fy+.15,fz,{ry:rr(0,3)})}}
    for(let iz=2;iz<N-2;iz+=3)for(let ix=2;ix<N-2;ix+=3){const h=H[iz*N+ix];if(h<3)continue;const x=(ix-HALF+.5)*CELL,z=(iz-HALF+.5)*CELL;if(!isNaN(TI.pH[iz*N+ix])||onPad(x,z,.5))continue;
      for(const [dx,dz] of[[1,0],[-1,0],[0,1],[0,-1]]){const nh=H[(iz+dz*2)*N+ix+dx*2];if(nh!==undefined&&h-nh>=2&&rng()<.55){const fx=x+dx*.35,fz=z+dz*.35;B(.12,.8,.12,'#6b4a2a',fx,h+.4,fz);B(dz?1.5:.08,.08,dx?1.5:.08,'#7a5530',fx,h+.62,fz);B(dz?1.5:.08,.08,dx?1.5:.08,'#7a5530',fx,h+.3,fz)}}}
    for(let i=0;i<60;i++){const a=rr(0,TAU),Rr=TI.R(a),r=Rr+rr(-.5,1.6),x=Math.cos(a)*r,z=Math.sin(a)*r;if(Math.hypot(x,z)<TI.TABLE-2&&TI.bay(x,z)>1.4)TI.boulder(x,z,rr(.8,1.6))}
    for(let i=0;i<26;i++){const a=rr(0,TAU),x=4+Math.cos(a)*16*rr(1.02,1.12),z=25+Math.sin(a)*11*rr(1.02,1.12);TI.boulder(x,z,rr(.6,1.1))}
    // a well and benches
    {const x=-2,z=-3,y=terrH(x,z);if(!onPath(x,z)){S(1.6,.8,1.6,'#8a857f',x,y+.4,z,{g:.5});B(1.2,.05,1.2,'#2f78c0',x,y+.78,z);for(const s of[-1,1])B(.15,1.6,.15,'#5a3a22',x+s*.7,y+1.4,z);for(let i=0;i<4;i++)B(2-i*.4,.2,1.4-i*.2,'#8a5530',x,y+2.25+i*.2,z)}}
    // sheep wandering on the meadows
    const flock=[];for(let i=0;i<6;i++){for(let t=0;t<30;t++){const x=rr(-38,38),z=rr(-38,30);if(!ok(x,z,1))continue;const g=new THREE.Group();bx(.9,.7,1.2,'#f4f1ea',0,.7,0,g);bx(.4,.4,.42,'#2a2a2a',0,.85,.7,g);for(const [a,c] of[[-1,-1],[1,-1],[-1,1],[1,1]])bx(.14,.45,.14,'#2a2a2a',a*.3,.22,c*.4,g);g.traverse(m=>{if(m.isMesh)m.castShadow=true});g.position.set(x,terrH(x,z),z);world.add(g);flock.push({g,tx:x,tz:z,w:rnd(0,4),hx:x,hz:z});break}}
    anims.push((dt,t)=>{for(const s of flock){const P=s.g.position;if(s.w>0){s.w-=dt;continue}const dx=s.tx-P.x,dz=s.tz-P.z,d=Math.hypot(dx,dz);if(d<.3){s.w=rnd(2,6);s.tx=s.hx+rnd(-4,4);s.tz=s.hz+rnd(-4,4);continue}
      const nx=P.x+dx/d*.7*dt,nz=P.z+dz/d*.7*dt,ng=terrH(nx,nz);if(Math.abs(ng-P.y)>.6){s.tx=P.x;s.tz=P.z;continue}P.x=nx;P.z=nz;P.y=ng+Math.abs(Math.sin(t*8))*.05;s.g.rotation.y=Math.atan2(dx,dz)}});
    // fireflies
    const ff=[];for(let i=0;i<45;i++){const m=new THREE.Mesh(unitBox,PM('#fff3a8',true));m.scale.setScalar(.12);const a=rr(0,TAU),r=rr(5,40);const x=Math.cos(a)*r,z=Math.sin(a)*r;world.add(m);ff.push({m,x,z,y:Math.max(3,terrH(x,z))+rr(1,4),p:rr(0,6)})}
    anims.push((dt,t)=>{for(const f of ff){f.m.position.set(f.x+Math.sin(t*.4+f.p)*1.5,f.y+Math.sin(t*.9+f.p*2)*.6,f.z+Math.cos(t*.5+f.p)*1.5);f.m.visible=Math.sin(t*2.2+f.p*3)>-.3}});
    // the room around the table
    B(200,44,30,'#2b3448',0,-8,-118);B(200,30,14,'#323c52',0,22,-128);for(const s of[-1,1])B(18,36,40,'#2b3448',s*100,-12,-110);for(let i=0;i<3;i++)B(56,14,10,'#3a4560',-62+i*62,20,-103);
    {const x=86,z=-6;B(3,60,90,'#141418',x,8,z,{rz:.28});GL(.4,54,82,'#2f6f9a',x-1.6,8.4,z,{rz:.28});for(let i=0;i<3;i++)for(let j=0;j<2;j++)GL(.5,10,12,rp(['#f2d9a6','#e9c67a','#f4e2bc']),x-2.2+j*0,22-j*14,z-24+i*24,{rz:.28})}
    {const x=46,z=-40,y=0;for(let i=0;i<16;i++){const a=i/16*TAU;B(1.4,5.5,.9,'#f4efe6',x+Math.cos(a)*2.6,y+2.75,z+Math.sin(a)*2.6,{ry:-a+Math.PI/2})}B(5,.3,5,'#e9e2d6',x,y+.15,z);B(4.6,.2,4.6,'#4a2a18',x,y+5,z);B(.8,3,2.6,'#f4efe6',x+3.4,y+2.8,z);solid(x-3,0,z-3,x+3,5.5,z+3);
     let st=0;anims.push(dt=>{st-=dt;if(st<0){st=.4;puff(x+rnd(-1.5,1.5),5.4,z+rnd(-1.5,1.5),'#bdb2a6',1,.4,1.5,.2,2.4)}})}
    {const x=-95,z=30;B(1.2,70,1.2,'#2a2a2e',x,5,z);B(14,10,14,'#e8cf9a',x,42,z);halo(x,38,z,40,.5);lightCands.push(new V3(x,36,z))}
  }});

/* helper: boxes in a rotated local frame (front of the frame is local +z) */
function frame(cx,cz,ry){const cs=Math.cos(ry),sn=Math.sin(ry);const P=(dx,dz)=>[cx+dx*cs+dz*sn,cz-dx*sn+dz*cs];
  const b=(w,h,d,c,dx,y,dz,o={})=>{const [x,z]=P(dx,dz);B(w,h,d,c,x,y,z,Object.assign({},o,{ry:(o.ry||0)+ry}))};
  return {P,b,g:(w,h,d,c,dx,y,dz,o={})=>b(w,h,d,c,dx,y,dz,Object.assign({glow:true},o))}}

/* 9. Euroville: a European harbour town */
const EU={
  streets:[[-95,95,36,55],[-7,7,-44,36],[-24,24,-42,-2],[-95,95,-29,-15],[-14,14,-60,-42],[37,41,-92,36],[49,53,-92,36]],
  PAST:['#f2d7a6','#e9b8a0','#cfe0d8','#f4e6c4','#d9c6e6','#bcd6e8','#f0c9a8','#e6d9b8','#c9dcb4','#f3ddd0'],
  ROOF:['#b5532e','#a8452a','#c0603f','#8a3a2a','#9c4a30'],
  cobble:(x,z)=>rp2(x,z*1.3,['#b0a493','#a3978a','#bbae9c','#9c9184','#aa9d8c']),
  house(cx,cz,ry,w,d,o={}){
    const F=frame(cx,cz,ry),y=2,h=o.h||Math.round(rr(9,15)),col=o.col||rp(EU.PAST),roof=rp(EU.ROOF),fz=d/2;
    F.b(w,h,d,col,0,y+h/2,0,{g:1});F.b(w+.1,1.2,d+.1,shade(col,.72),0,y+.6,0);F.b(w+.25,.3,d+.25,'#e9e2d6',0,y+h-.15,0);
    const hw=(Math.abs(Math.sin(ry))>.5?d:w)/2,hd=(Math.abs(Math.sin(ry))>.5?w:d)/2;solid(cx-hw,y,cz-hd,cx+hw,y+h,cz+hd);
    // ground floor
    const dx=rr(-w/2+1.4,w/2-1.4);F.b(1.4,2.6,.15,'#4a2e1c',dx,y+1.3,fz+.05);F.b(1.6,.2,.2,'#e9e2d6',dx,y+2.7,fz+.08);
    if(o.cafe||rng()<.45){for(const s of[-1,1]){const wx=dx+s*(w/4+.6);if(Math.abs(wx)>w/2-.8||Math.abs(wx-dx)<1.3)continue;F.b(1.9,1.9,.1,'#e9e2d6',wx,y+1.7,fz+.04);F.g(1.6,1.6,.08,o.cafe?'#ffd9a0':rp(['#ffe2b0','#cfe6f0']),wx,y+1.7,fz+.07)}}
    // upper windows with shutters and flower boxes
    for(let fy=y+4.4,fl=0;fy<y+h-1.2;fy+=3,fl++)for(let wx=-w/2+1.3;wx<w/2-.9;wx+=2.2){
      const on=rng()<.25;F.b(1.1,1.6,.1,'#f4efe6',wx+.45,fy,fz+.04);F.b(.85,1.35,.08,on?'#ffd99a':'#7fa6c0',wx+.45,fy,fz+.07,on?{glow:true}:{});
      if(rng()<.6){const sc=rp(['#3f7a5a','#2e5f8a','#6a3a2a','#3a6a8a']);F.b(.32,1.4,.08,sc,wx-.25,fy,fz+.06);F.b(.32,1.4,.08,sc,wx+1.15,fy,fz+.06)}
      if(fl===0||rng()<.35){F.b(1.15,.28,.35,'#6b4426',wx+.45,fy-.95,fz+.2);for(let k=0;k<4;k++)F.b(.2,.2,.2,rp(['#e8475f','#ffd34d','#f08bd0','#ff8c3a','#ffffff']),wx+.05+k*.27,fy-.72,fz+.22);F.b(1.1,.12,.3,'#4f9e3f',wx+.45,fy-.8,fz+.2)}}
    // roof: stepped gable facing the street, or a plain pitched roof
    if(o.dutch??rng()<.4){const k=Math.ceil(w/2/.8);for(let i=0;i<k;i++){const ww=w-i*1.6;if(ww<1)break;F.b(ww,.8,.5,col,0,y+h+.4+i*.8,fz-.25);F.b(ww+.1,.12,.6,'#e9e2d6',0,y+h+.8+i*.8,fz-.25)}
      for(let i=0;i<5;i++)F.b(w*(1-i/5),.6,d-.6,shade(roof,1-i*.04),0,y+h+.3+i*.6,-.3,{g:.5})}
    else for(let i=0;i<6;i++){const f=1-i/6;F.b(w+.5,.55,(d+.8)*f,shade(roof,1-i*.04),0,y+h+.27+i*.55,0,{g:.5})}
    if(rng()<.5){const [chx,chz]=F.P(w/2-1,-d/4);B(.7,1.6,.7,'#8a6a5a',chx,y+h+2.4,chz)}
    if(o.cafe){const cols=o.awn||['#c0392b','#f4efe6'];for(let i=0;i<Math.floor(w/.6);i++)F.b(.6,.1,2.1,cols[i%2],-w/2+.3+i*.6,y+3.1,fz+1,{rx:.3});
      sign([{t:o.cafe}],'#fff6dc',shade(cols[0],.8),Math.min(w*.7,5),.8,F.P(0,fz+.2)[0],y+3.95,F.P(0,fz+.2)[1],ry);
      for(const k of[-1,1]){const [tx,tz]=F.P(k*w/4,fz+2.6);S(.9,.08,.9,'#f4efe6',tx,y+.95,tz);B(.12,.9,.12,'#2a2a2e',tx,y+.45,tz);B(.06,1.8,.06,'#d9d9d9',tx,y+1.9,tz);for(let i=0;i<4;i++)B(2.2-i*.5,.14,2.2-i*.5,i%2?'#f4efe6':cols[0],tx,y+2.8+i*.12,tz);
        for(const q of[-1,1]){const [hx,hz]=F.P(k*w/4+q*.85,fz+2.6);B(.5,.08,.5,'#6b4426',hx,y+.5,hz);B(.5,.6,.08,'#6b4426',hx+q*.0,y+.8,hz+.25*Math.cos(ry)*q)}}}
  },
  stall(x,z,ry,cols){const F=frame(x,z,ry),y=2;F.b(3,1,1.4,'#8a5a32',0,y+.5,0);const [sx,sz]=F.P(0,0);solid(sx-1.6,y,sz-1.6,sx+1.6,y+1,sz+1.6);
    for(const a of[-1.4,1.4])for(const c of[-.6,.6])F.b(.1,2.4,.1,'#5a3a22',a,y+1.2,c);for(let i=0;i<6;i++)F.b(.55,.1,2,cols[i%2],-1.4+i*.55+.25,y+2.5,0,{rx:.2});
    for(let i=0;i<5;i++)F.b(.5,.25,.6,'#a87a4a',-1.2+i*.6,y+1.12,.2);for(let i=0;i<14;i++)F.b(.18,.18,.18,rp(['#e0302f','#5fbf4f','#ff8c3a','#ffd34d','#8a3aa0','#a8d84f']),-1.3+rr(0,2.6),y+1.33,.2+rr(-.2,.2))},
  bridge(zc,W){const tops=[];for(let x=37;x<53;x++){const top=2+Math.round(3*Math.sin(Math.PI*(x+.5-37)/16))/2;tops.push(top);S(1.02,top-1.2,W,'#b8ae9c',x+.5,(top+1.2)/2,zc,{g:.5});for(const s of[-1,1])S(1.02,.9,.45,'#a39886',x+.5,top+.45,zc+s*(W/2-.22),{g:.5})}
    B(8.4,1.2,W+.2,'#9a9288',45,.8,zc,{g:.5});for(const s of[-1,1])B(1.2,2.4,W+.3,'#8f877c',45+s*4.4,.6,zc,{g:.5})},
};
LEVELS.push({id:'euro',name:'Euroville',blurb:'An E2 World harbour town: cobbled streets, a fountain plaza, cafes, a canal and a clock tower.',rides:['Dino','Sailboat'],cardAcc:'#ffb36b',music:'euro',musicName:'Accordion waltz',amb:'harbor',size:200,
  sky:{top:'#4f86d0',hor:'#ffd6a0',bot:'#c9a27a'},fog:['#f0d2a8',90,290],sun:{dir:[-.72,.38,.42],col:'#ffcc8a',int:1.0},hemi:['#ffe2bf','#6a5040',.55],ambL:['#ffd9b0',.18],
  water:.5,waterCol:'#2f7fa8',waveAmp:.12,edge:-3,spawn:[0,30,Math.PI],boatRange:190,
  art:{top:'#4f86d0',hor:'#ffd6a0',ground:'#b0a493',acc:'#ffb36b'},
  terrain(x,z){
    if(z>55&&x>56&&x<64&&z<93)return[2,'#a9a39b','#8a857f'];
    if(z>56)return[-3,'#c9b98a','#a8986a'];
    if(z>55)return[2,'#9a948a','#8a857f'];
    if(Math.abs(x-45)<4&&z>-92)return[-2,'#7a7266','#8f877c'];
    const pr=Math.hypot(x,z+22);if(pr<14&&Math.abs(pr%3)<.9)return[2,'#c9bca6','#8a857f'];
    return[2,EU.cobble(x,z),'#8a857f']},
  build(){
    const occ=[[-9.5,9.5,-86,-58],[-3.6,3.6,-60,-53]];
    const walk=EU.streets.concat([[41,49,-95,56]]);
    const ov=(a,b)=>a[0]<b[1]-.01&&a[1]>b[0]+.01&&a[2]<b[3]-.01&&a[3]>b[2]+.01;
    const free=r=>r[0]>-98&&r[1]<98&&r[2]>-98&&r[3]<55.5&&!walk.some(w=>ov(r,w))&&!occ.some(o=>ov(r,o));
    const CAFES=[['CAFE ROSA',['#c0392b','#f4efe6']],['BAR CENTRAL',['#1f5fa8','#f4efe6']],['PATISSERIE',['#2f7a5a','#f4efe6']],['GELATERIA',['#e8475f','#fff4d6']]];let ci=0;
    const place=(rect,isPlaza)=>{
      const [x0,x1,z0,z1]=rect,d=9;
      const sides=[[x0,x1,'n'],[x0,x1,'s'],[z0,z1,'w'],[z0,z1,'e']];
      for(const [a,bnd,sd] of sides){let s=a;while(s<bnd-4){const w=Math.min(rr(7,10),bnd-s);if(w<5){s+=w;continue}
        let r,cx,cz,ry;
        if(sd==='n'){r=[s,s+w,z0-d,z0];cx=s+w/2;cz=z0-d/2;ry=0}else if(sd==='s'){r=[s,s+w,z1,z1+d];cx=s+w/2;cz=z1+d/2;ry=Math.PI}
        else if(sd==='w'){r=[x0-d,x0,s,s+w];cx=x0-d/2;cz=s+w/2;ry=Math.PI/2}else{r=[x1,x1+d,s,s+w];cx=x1+d/2;cz=s+w/2;ry=-Math.PI/2}
        if(free(r)){const o={};if(isPlaza&&(sd==='w'||sd==='e')&&ci<CAFES.length&&rng()<.7){o.cafe=CAFES[ci][0];o.awn=CAFES[ci][1];ci++}
          const W=(sd==='w'||sd==='e')?w:w;EU.house(cx,cz,ry,W,d,o);occ.push(r)}
        s+=w+.02}}};
    place(EU.streets[2],true);for(const i of[1,0,3,4,5,6])place(EU.streets[i],false);
    // fountain
    {const x=0,z=-22,y=2;for(let i=0;i<8;i++){const a=i/8*TAU;S(3.2,.9,1,'#d9d0c2',x+Math.cos(a)*3.6,y+.45,z+Math.sin(a)*3.6,{ry:-a+Math.PI/2})}B(7,.1,7,'#4aa3d8',x,y+.7,z);S(1,2.4,1,'#d9d0c2',x,y+1.2,z);S(2.6,.4,2.6,'#d9d0c2',x,y+2.5,z);B(2.2,.08,2.2,'#4aa3d8',x,y+2.72,z);S(.5,1.4,.5,'#d9d0c2',x,y+3.4,z);
     solid(x-4.2,y,z-4.2,x+4.2,y+.9,z+4.2);let st=0;anims.push(dt=>{st-=dt;if(st<0){st=.06;puff(x+rnd(-.2,.2),y+4.1,z+rnd(-.2,.2),'#cfeaff',1,.16,3,.15,.4)}});
     for(let i=0;i<6;i++){const a=i/6*TAU;S(2,.45,.6,'#8a5a32',x+Math.cos(a)*11,y+.45,z+Math.sin(a)*11,{ry:-a+Math.PI/2})}}
    // market stalls along the south edge of the plaza
    for(const [x,c] of[[-20,['#c0392b','#f4efe6']],[-13,['#2f7a5a','#f4efe6']],[13,['#d68910','#fff4d6']],[20,['#1f5fa8','#f4efe6']]])EU.stall(x,-4.4,Math.PI,c);
    // church with a clock tower
    {const y=2,cz=-71;S(14,11,24,'#e8dcc4',0,y+5.5,cz,{g:1});for(let i=0;i<7;i++)B(15.2*(1-i/7),.65,25,shade('#5a6270',1-i*.04),0,y+11.3+i*.65,cz,{g:.5});
     for(const s of[-1,1])for(let k=0;k<4;k++){B(.12,4,1.4,'#e9e2d6',s*7.05,y+6,cz-8+k*5.2);GL(.08,3.4,1,rp(['#6a8fe0','#e0a04a','#c0504a','#5fb07a']),s*7.1,y+6,cz-8+k*5.2)}
     GL(2.6,2.6,.1,'#ffb84a',0,y+8.5,cz+12.05);B(3,3,.08,'#9a8a6a',0,y+8.5,cz+12.02);
     const tx=0,tz=-56.5;S(6.6,22,6.6,'#ddd0b6',tx,y+11,tz,{g:1});B(7,.5,7,'#c9bca0',tx,y+12,tz);B(7,.5,7,'#c9bca0',tx,y+22,tz);
     B(2,3.2,.2,'#4a2e1c',tx,y+1.6,tz+3.32);B(2.4,.4,.25,'#c9bca0',tx,y+3.3,tz+3.35);
     for(const [fx,fz,ry] of[[0,3.32,0],[3.32,0,Math.PI/2],[0,-3.32,Math.PI],[-3.32,0,-Math.PI/2]]){const F=frame(tx+fx,tz+fz,ry);for(const q of[-1,1])F.b(.9,2.6,.15,'#2a2420',q*1.2,y+19.6,0)}
     for(let i=0;i<6;i++)B(6.4*(1-i/6),1.5,6.4*(1-i/6),shade('#5f9e8a',1-i*.03),tx,y+22.75+i*1.5,tz,{g:.5});B(.2,2,.2,'#d8b25a',tx,y+32.2,tz);B(1.2,.2,.2,'#d8b25a',tx,y+32.6,tz);
     const faceTex=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');x.fillStyle='#f4efe2';x.beginPath();x.arc(64,64,62,0,7);x.fill();x.lineWidth=6;x.strokeStyle='#2a2420';x.stroke();
       for(let i=0;i<12;i++){const a=i/12*TAU;x.lineWidth=i%3?3:6;x.beginPath();x.moveTo(64+Math.sin(a)*48,64-Math.cos(a)*48);x.lineTo(64+Math.sin(a)*58,64-Math.cos(a)*58);x.stroke()}return new THREE.CanvasTexture(c)})();
     const hands=[];for(const [fx,fz,ry] of[[0,3.36,0],[3.36,0,Math.PI/2],[0,-3.36,Math.PI],[-3.36,0,-Math.PI/2]]){
       const fm=new THREE.Mesh(new THREE.PlaneGeometry(3.4,3.4),new THREE.MeshBasicMaterial({map:faceTex,transparent:true}));fm.position.set(tx+fx,y+15.8,tz+fz);fm.rotation.y=ry;world.add(fm);
       const pv=new THREE.Group();pv.position.copy(fm.position);pv.rotation.y=ry;world.add(pv);const hr=new THREE.Group(),mn=new THREE.Group();pv.add(hr,mn);
       bx(.18,.85,.05,'#2a2420',0,.38,.05,hr);bx(.12,1.3,.05,'#2a2420',0,.6,.08,mn);hands.push([hr,mn])}
     anims.push(()=>{const d=new Date(),m=d.getMinutes()+d.getSeconds()/60,h=(d.getHours()%12)+m/60;for(const [hr,mn] of hands){hr.rotation.z=-h/12*TAU;mn.rotation.z=-m/60*TAU}});
     sign([{t:'E2 EUROVILLE'}],'#3a2a1a','#f2e2bc',5,.9,tx,y+4.4,tz+3.42,0,false)}
    // canal: bridges and railings
    EU.bridge(-22,14);EU.bridge(45.5,19);
    for(const xr of[40.85,49.15])for(const [a,c] of[[-92,-29],[-15,36]]){S(.3,1,c-a,'#2a2a2e',xr,2.5,(a+c)/2);for(let z=a;z<c;z+=2)B(.12,1,.12,'#2a2a2e',xr,2.5,z)}
    // harbour: bollards, crates, boats, lighthouse
    for(let x=-90;x<=90;x+=8)if(Math.abs(x-45)>6&&Math.abs(x-60)>5){S(.5,.7,.5,'#2a2a2e',x,2.35,54.6)}
    for(const x of[-70,-48,22,80])for(let k=0;k<3;k++)S(1,1,1,'#9a6a3a',x+(k%2)*1.05,2.5+Math.floor(k/2),37.2,{g:.5});
    const sb=boatModel('sail');sb.g.position.set(-30,L.water,63);sb.yaw=Math.PI/2;addVehicle(sb);
    for(const [x,z,yw] of[[-8,64,-Math.PI/2],[18,66,Math.PI/2],[34,62,Math.PI/2]]){const fb=boatModel('sail');fb.g.position.set(x,L.water,z);fb.yaw=yw;world.add(fb.g);fb.g.traverse(m=>{if(m.isMesh)m.castShadow=true});anims.push((dt,t)=>floatBoat(fb,t))}
    {const lx=60,lz=89;for(let i=0;i<7;i++)S(3-i*.15,2,3-i*.15,i%2?'#d63a2f':'#f4f4f4',lx,3+i*2,lz,{g:.5});S(3.4,.3,3.4,'#333',lx,16.15,lz);GL(1.8,1.6,1.8,'#fff3b0',lx,17.1,lz);B(2.4,.5,2.4,'#d63a2f',lx,18.15,lz)}
    // lamps and planters along the street edges
    for(const [x0,x1,z0,z1] of[EU.streets[0],EU.streets[1],EU.streets[3],EU.streets[4]]){const along=(x1-x0)>(z1-z0);
      for(let s=(along?x0:z0)+6;s<(along?x1:z1)-3;s+=14){if(along){if(Math.abs(s-45)<9)continue;for(const e of[z0+.9,z1-.9])if(!(e>54))lampPost(s,e,2,1)}else for(const e of[x0+.9,x1-.9])lampPost(e,s,2,1)}}
    for(const [x,z] of[[-23,-41],[23,-41],[-23,-3],[23,-3]])lampPost(x,z,2,1);
    for(let i=0;i<14;i++){const x=rr(-90,90);if(Math.abs(x-45)<8||Math.abs(x)<9)continue;const z=rp([-28.2,-15.8]);S(1.4,.6,.7,'#8a5a32',x,2.3,z);for(let k=0;k<5;k++)B(.25,.25,.25,rp(['#e8475f','#ffd34d','#f08bd0','#ff8c3a']),x-.5+k*.25,2.72,z)}
    const dn=dinoModel();dn.g.position.set(-1,2,22);dn.yaw=Math.PI;world.add(dn.g);vehicles.push(dn);
    npcArea(7,[-20,20,-40,-6]);npcArea(6,[-80,80,39,52]);
    birds(10,22,62,10,30,'#f4f4f4');
    for(let i=0;i<12;i++)cloud(rr(-200,200),rr(60,85),rr(-200,200),rr(1,1.6));
  }});

/* 10. Sky Island: floating islands above a sea of clouds */
const SKYI=[[0,0,20,30],[56,-8,16,34],[-52,14,15,27],[8,-60,14,38],[-40,-46,11,32],[44,54,13,29],[-24,60,10,25]];
const SKY={
  pairs:[[0,1],[0,2],[0,3],[3,4],[1,5],[2,6]],
  falls:[[0,2.2],[2,3.6],[5,1.2],[3,-.6]],
  isl(x,z){for(let k=0;k<SKYI.length;k++){const I=SKYI[k],a=Math.atan2(z-I[1],x-I[0]),rr2=I[2]*(1+.13*Math.sin(3*a+k*1.7)+.07*Math.sin(5*a+k));const d=Math.hypot(x-I[0],z-I[1])/rr2;if(d<1)return{k,I,d}}return null},
  segs:[],streams:[],
  edgePoint(k,dirx,dirz){const I=SKYI[k];let r=0;while(r<60){const q=SKY.isl(I[0]+dirx*r,I[1]+dirz*r);if(!q||q.k!==k)break;r+=.25}return r},
  prep(){SKY.segs=[];SKY.streams=[];SKY.bridges=[];
    for(const [a,b] of SKY.pairs){const A=SKYI[a],Bi=SKYI[b],dx=Bi[0]-A[0],dz=Bi[1]-A[1],l=Math.hypot(dx,dz),ux=dx/l,uz=dz/l;
      const ra=SKY.edgePoint(a,ux,uz)-1.2,rb=SKY.edgePoint(b,-ux,-uz)-1.2;const s=[A[0]+ux*ra,A[1]+uz*ra],e=[Bi[0]-ux*rb,Bi[1]-uz*rb];
      SKY.bridges.push({s,e,ux,uz});SKY.segs.push([A[0],A[1],s[0],s[1]],[Bi[0],Bi[1],e[0],e[1]])}
    for(const [k,ang] of SKY.falls){const I=SKYI[k],ux=Math.cos(ang),uz=Math.sin(ang),r=SKY.edgePoint(k,ux,uz);SKY.streams.push({k,x0:I[0]+ux*4,z0:I[1]+uz*4,x1:I[0]+ux*(r-.1),z1:I[1]+uz*(r-.1),ux,uz,px:I[0]+ux*4,pz:I[1]+uz*4})}},
  dseg(x,z,s){const [ax,az,bx2,bz]=s,vx=bx2-ax,vz=bz-az,t=clamp(((x-ax)*vx+(z-az)*vz)/(vx*vx+vz*vz||1),0,1);return Math.hypot(x-ax-vx*t,z-az-vz*t)},
  side(y,ix,iz,h){const k=h-y;if(k<=1.01)return'#6a8f3e';if(k<3.01)return'#8a5a36';if(k<6.01)return'#7a6248';return['#8a857f','#7a7672','#948f88','#6f6b67'][Math.floor(hash2(ix>>1,Math.floor(y),iz>>1)*4)]},
  terrain(x,z){const q=SKY.isl(x,z);if(!q)return[-100,'#000000','#000000',1e9];
    const {k,I,d}=q,n=fbm(x*.07,z*.07,k*9+3);let h=I[3]+Math.floor(n*2.2)-(d>.88?1:0);
    const bot=h-(2+Math.floor((1-Math.pow(d,1.3))*I[2]*(.8+fbm(x*.2,z*.2,4)*.5)));
    for(const s of SKY.streams){if(s.k!==k)continue;if(Math.hypot(x-s.px,z-s.pz)<3)return[h-1,'#3f9fe0',SKY.side,bot];if(SKY.dseg(x,z,[s.x0,s.z0,s.x1,s.z1])<1.1)return[h-1,'#4aa8e8',SKY.side,bot]}
    if(SKY.segs.some(s=>SKY.dseg(x,z,s)<2.2))return[h,rp2(x,z,['#d9c38c','#cfb680','#e0cc98']),SKY.side,bot];
    const g=fbm(x*.12,z*.12,5);return[h,g>.62?'#8ccf5a':g>.42?'#79c04c':'#6aae42',SKY.side,bot]},
};
const fallTex=(()=>{const c=document.createElement('canvas');c.width=32;c.height=128;const x=c.getContext('2d');x.fillStyle='#5ab4f0';x.fillRect(0,0,32,128);
  for(let i=0;i<60;i++){x.fillStyle=Math.random()<.5?'rgba(255,255,255,.55)':'rgba(30,110,200,.4)';x.fillRect(Math.random()*32|0,Math.random()*128|0,2,10+Math.random()*24)}
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;return t})();
LEVELS.push({id:'sky',name:'Sky Island',blurb:'Floating islands above the clouds, waterfalls, rope bridges and a lookout tower.',rides:['Dino','Bridges'],cardAcc:'#8fd8ff',music:'airy',musicName:'Harp in the clouds',amb:'sky',size:200,
  sky:{top:'#3d8be6',hor:'#d9f0ff',bot:'#ffffff'},fog:['#e2f3ff',120,380],sun:{dir:[.4,.85,.3],col:'#fff6e6',int:1.0},hemi:['#dff0ff','#8aa07a',.62],ambL:['#ffffff',.2],
  water:-99,edge:-100,floating:true,voidY:-50,fallY:0,spawn:[4,6,Math.PI],
  art:{top:'#3d8be6',hor:'#d9f0ff',ground:'#79c04c',acc:'#8fd8ff'},
  prep:SKY.prep,terrain:SKY.terrain,
  build(){
    // rope bridges with plank decks and solid rails
    for(const br of SKY.bridges){const [sx,sz]=br.s,[ex,ez]=br.e,len=Math.hypot(ex-sx,ez-sz),yaw=Math.atan2(ex-sx,ez-sz),nx=Math.cos(yaw),nz=-Math.sin(yaw);
      const ys=terrH(sx,sz),ye=terrH(ex,ez),sag=Math.min(2,len*.035);const yAt=t=>lerp(ys,ye,t)-sag*Math.sin(Math.PI*t);
      for(let s=-.6;s<=len+.6;s+=.6){const t=clamp(s/len,0,1),px=sx+(ex-sx)*s/len,pz=sz+(ez-sz)*s/len,y=yAt(t);
        B(4.2,.18,.5,rp(['#a0744a','#8a6038','#b08050']),px,y-.09,pz,{ry:yaw});
        for(let o=-1.8;o<=1.81;o+=.6){const qx=px+nx*o,qz=pz+nz*o;solid(qx-.45,y-.4,qz-.45,qx+.45,y,qz+.45)}
        for(const o of[-2.25,2.25]){const qx=px+nx*o,qz=pz+nz*o;solid(qx-.3,y,qz-.3,qx+.3,y+1.15,qz+.3)}}
      for(let s=0;s<=len;s+=3){const t=s/len,px=sx+(ex-sx)*t,pz=sz+(ez-sz)*t,y=yAt(t);for(const o of[-2.2,2.2]){B(.18,1.3,.18,'#6b4a2a',px+nx*o,y+.6,pz+nz*o);
        const s2=Math.min(len,s+3),t2=s2/len,y2=yAt(t2);if(s2>s){const mx=sx+(ex-sx)*(s+s2)/2/len,mz=sz+(ez-sz)*(s+s2)/2/len;B(.07,.07,s2-s,'#d9c49a',mx+nx*o,(y+y2)/2+1.15,mz+nz*o,{ry:yaw,rx:-Math.atan2(y2-y,s2-s)});B(.05,.05,s2-s,'#d9c49a',mx+nx*o,(y+y2)/2+.6,mz+nz*o,{ry:yaw,rx:-Math.atan2(y2-y,s2-s)})}}}}
    // waterfalls pouring off the edges
    for(const s of SKY.streams){const top=terrH(s.x1-s.ux*.4,s.z1-s.uz*.4)+.05,x=s.x1+s.ux*.5,z=s.z1+s.uz*.5,yb=-12,yaw=Math.atan2(s.ux,s.uz);
      const t=fallTex.clone();t.needsUpdate=true;t.repeat.set(1,(top-yb)/8);const m=new THREE.Mesh(new THREE.BoxGeometry(2.4,top-yb,.5),new THREE.MeshBasicMaterial({map:t,transparent:true,opacity:.85,depthWrite:false}));
      m.position.set(x,(top+yb)/2,z);m.rotation.y=yaw;world.add(m);anims.push(dt=>{t.offset.y+=dt*1.4});
      let st=0;anims.push(dt=>{st-=dt;if(st<0){st=.12;puff(x+rnd(-1,1),top-.2,z,'#e6f6ff',1,.35,.4,.3,1.5);puff(x+rnd(-1.5,1.5),yb+2,z+rnd(-1,1),'#ffffff',1,.9,1.2,.5,2.2)}})}
    const onSeg=(x,z,m)=>SKY.segs.some(s=>SKY.dseg(x,z,s)<m)||SKY.streams.some(s=>Math.hypot(x-s.px,z-s.pz)<4||SKY.dseg(x,z,[s.x0,s.z0,s.x1,s.z1])<2.2);
    const deep=(x,z,m)=>{const q=SKY.isl(x,z);return q&&q.d<m};
    // lookout tower on island B
    {const tx=63,tz=-15,y=terrH(tx,tz);S(5,10,5,'#9a6a3a',tx,y+5,tz,{g:1});for(const [a,c] of[[-1,-1],[1,-1],[-1,1],[1,1]])B(.5,10.4,.5,'#6b4426',tx+a*2.5,y+5.2,tz+c*2.5);
      for(const yy of[y+3.5,y+7])for(const [fx,fz] of[[0,2.53],[2.53,0],[0,-2.53],[-2.53,0]])B(fx?.1:1.2,1,fz?.1:1.2,'#3a2a20',tx+fx,yy,tz+fz);
      const step=(x,z,top,w,d)=>{S(w,.5,d,'#b08050',x,top-.25,z,{g:.5});B(.2,top-y-.5,.2,'#6b4426',x,(y+top-.5)/2,z)};
      let k=0;const flights=[[-1,1,'x'],[1,1,'z-'],[1,-1,'x-'],[-1,-1,'z']];
      for(let s=0;s<5;s++){k++;step(tx-2+s,tz+3.3,y+k*.5,1,1.6)}step(tx+3.3,tz+3.3,y+k*.5,1.6,1.6);
      for(let s=0;s<5;s++){k++;step(tx+3.3,tz+2-s,y+k*.5,1.6,1)}step(tx+3.3,tz-3.3,y+k*.5,1.6,1.6);
      for(let s=0;s<5;s++){k++;step(tx+2-s,tz-3.3,y+k*.5,1,1.6)}step(tx-3.3,tz-3.3,y+k*.5,1.6,1.6);
      for(let s=0;s<4;s++){k++;step(tx-3.3,tz-2+s,y+k*.5,1.6,1)}
      const py=y+10;S(5,.4,5,'#a07444',tx,py-.2,tz,{g:.5});S(8.2,.4,1.6,'#a07444',tx,py-.2,tz+3.3,{g:.5});S(8.2,.4,1.6,'#a07444',tx,py-.2,tz-3.3,{g:.5});S(1.6,.4,5,'#a07444',tx+3.3,py-.2,tz,{g:.5});S(1.6,.4,1.6,'#a07444',tx-3.3,py-.2,tz+1.7);
      S(8.2,1.1,.2,'#6b4426',tx,py+.55,tz-4.05);S(.2,1.1,8.2,'#6b4426',tx+4.05,py+.55,tz);S(8.2,1.1,.2,'#6b4426',tx,py+.55,tz+4.05);
      for(const [a,c] of[[-1,-1],[1,-1],[-1,1],[1,1]])B(.3,3.4,.3,'#6b4426',tx+a*3.9,py+1.7,tz+c*3.9);for(let i=0;i<5;i++)B(9.2-i*1.9,.5,9.2-i*1.9,shade('#b8553a',1-i*.04),tx,py+3.6+i*.5,tz,{g:.5});
      B(.1,2,.1,'#ddd',tx,py+7.1,tz);B(1.2,.7,.05,'#ff7a3d',tx+.6,py+7.6,tz)}
    // trees, flowers and rocks, away from paths and edges
    for(let i=0;i<260;i++){const x=rr(-75,75),z=rr(-80,80);if(!deep(x,z,.82)||onSeg(x,z,3.5)||Math.hypot(x-63,z+15)<7||Math.hypot(x-4,z-6)<5)continue;const k=rng();if(k<.5)oak(x,z,rr(.7,1.1),rng()<.5);else if(k<.7)pine(x,z,rr(.7,1.1));else if(k<.85)rock(x,z,rr(.5,1))}
    for(let i=0;i<220;i++){const x=rr(-75,75),z=rr(-80,80);if(!deep(x,z,.9)||onSeg(x,z,2.5))continue;if(rng()<.5)flowers(x,z,4);else grassTufts(x,z,4)}
    // floating crystals and little floating rocks
    for(const [x,y,z] of[[16,40,-20],[-20,36,30],[30,44,24],[-30,40,-20]]){const g=partMesh([[1,2.2,1,'#8ff3ff',0,0,0,0,0,.6],[.6,1.4,.6,'#c8fbff',.5,-.4,.3,0,0,-.5]],true);g.position.set(x,y,z);world.add(g);const hl=halo(x,y,z,6,.5);let collected=false;anims.push((dt,t)=>{if(collected)return;g.position.y=y+Math.sin(t+x)*.8;g.rotation.y+=dt*.6;hl.position.y=g.position.y;if(Math.hypot(player.pos.x-x,player.pos.z-z)<2.2&&Math.abs(player.pos.y-g.position.y)<2.8){collected=true;world.remove(g);world.remove(hl)}})}
    for(let i=0;i<10;i++){const x=rr(-110,110),z=rr(-110,110);if(SKY.isl(x,z)||SKY.isl(x+6,z)||SKY.isl(x-6,z))continue;const s=rr(1.5,3.5),y=rr(15,45);
      const m=partMesh([[s*2,s*.6,s*2,'#79c04c',0,0,0],[s*1.8,s*.8,s*1.8,'#8a5a36',0,-s*.7,0],[s*1.2,s,s*1.2,'#7a7672',0,-s*1.5,0],[s*.6,s*.8,s*.6,'#6f6b67',0,-s*2.3,0]]);m.position.set(x,y,z);m.castShadow=true;world.add(m);anims.push((dt,t)=>{m.position.y=y+Math.sin(t*.5+x)*1.2})}
    // the sea of clouds below
    for(let i=0;i<340;i++){const x=rr(-230,230),z=rr(-230,230);B(rr(10,26),rr(3,6),rr(10,24),rp(['#ffffff','#f4f8fc','#eef4fa']),x,rr(-16,-9),z)}
    for(let i=0;i<16;i++)cloud(rr(-200,200),rr(50,80),rr(-200,200),rr(1,1.8));
    for(let i=0;i<8;i++)cloud(rr(-180,180),rr(18,34),rr(-180,180),rr(.8,1.2));
    const dn=dinoModel();dn.g.position.set(-5,terrH(-5,3),3);dn.yaw=Math.PI*.8;world.add(dn.g);vehicles.push(dn);
    birds(0,45,0,10,50,'#ffffff');
    npcArea(4,[-6,6,-6,6],()=>({hat:rng()<.4?'straw':null}));
  }});
/* ================= Blocky World plug-in API (v1) =================
   Worlds live in their own files (worlds/*.js) and call BW.registerWorld({...}).
   See README.md for the full contract. Everything here uses the engine helpers:
   B (box), S (solid box), GL (glowing box), solid, partMesh, groundAt, hitWall,
   terrH, puff, halo, lightCands, anims, vehicles, npcs, world, rr/rp (seeded random). */
const BW={
  version:1,
  /* add a world to the world-select menu. def.musicStyle / def.ambience are optional
     plug-in audio ({bpm,mk,play} and {start,event}); def.cover is an optional image URL. */
  registerWorld(def){
    if(def.musicStyle){STYLES['w_'+def.id]=def.musicStyle;def.music='w_'+def.id}
    if(def.ambience){AMBS['w_'+def.id]=def.ambience;def.amb='w_'+def.id}
    const d=Object.assign({rides:[],cardAcc:'#ffd34d',musicName:'',amb:'',size:200,water:-99,waterCol:'#3d8fb0',waveAmp:.05,edge:-10,
      sky:{top:'#3a8ae0',hor:'#dff0ff',bot:'#ffffff'},fog:['#dfeefa',90,300],sun:{dir:[.5,.8,.3],col:'#fff4e0',int:1},hemi:['#dff0ff','#7a8a6a',.6],ambL:['#ffffff',.2],
      spawn:[0,0,Math.PI]},def);
    d.art=Object.assign({top:d.sky.top,hor:d.sky.hor,ground:'#6aae42',acc:d.cardAcc},def.art||{});
    const at=LEVELS.findIndex(l=>l.id===d.id);if(at>=0)LEVELS[at]=d;else LEVELS.push(d);return d;
  },
  /* attach a world-select picture (any image URL or data: URI) */
  setCover(id,url){const l=LEVELS.find(l=>l.id===id);if(l)l.cover=url},
  /* put a ride (vehicle object) into the world on the ground at x,z */
  place(v,x,z,yaw=0,y){v.g.position.set(x,y??groundAt(x,z,99),z);v.yaw=yaw;v.g.rotation.y=yaw;v.g.traverse(m=>{if(m.isMesh)m.castShadow=true});world.add(v.g);vehicles.push(v);return v},
  /* shared flight model for flying rides. io comes from the game loop: {ridden,r,f,run,up,down}.
     o: {cruise,boost,walk,climb,turn,radius,maxY,sink(=vy when idle in air),idleSink(when nobody rides)} */
  fly(v,dt,io,o){
    const P=v.g.position;let g=groundAt(P.x,P.z,P.y+.6);const onG=P.y<=g+.06;
    if(io.ridden){
      let tgt=io.f>0?(io.run?o.boost:o.cruise)*io.f:io.f<0?-o.cruise*.35:0;if(onG&&!io.up&&o.walk!=null)tgt=Math.sign(tgt)*Math.min(Math.abs(tgt),o.walk*(io.run?1.8:1));
      v.speed+=(tgt-v.speed)*Math.min(1,dt*(tgt?1.6:1.1));v.yaw-=io.r*o.turn*dt*(onG?1.2:1);
      const vt=io.up?o.climb:io.down?-o.climb*1.2:(onG?0:(o.sink||0));v.vy+=(vt-v.vy)*Math.min(1,dt*2.6);
    }else{v.speed*=Math.exp(-dt*1.4);const vt=onG?0:(o.idleSink||0);v.vy+=(vt-v.vy)*Math.min(1,dt*2)}
    const nx=P.x+Math.sin(v.yaw)*v.speed*dt,nz=P.z+Math.cos(v.yaw)*v.speed*dt;
    if(!inBounds(nx,nz,4)||hitWall(nx,nz,P.y,o.radius||1.2))v.speed*=-.25;else{P.x=nx;P.z=nz}
    let ny=P.y+v.vy*dt;g=groundAt(P.x,P.z,Math.max(P.y,ny)+.6);if(ny<g){ny=g;if(v.vy<0)v.vy=0}ny=Math.min(ny,o.maxY||90);if(ny>=(o.maxY||90)&&v.vy>0)v.vy=0;P.y=ny;
    v.bank=lerp(v.bank||0,(io.ridden?-io.r:0)*.35*clamp(Math.abs(v.speed)/(o.cruise||8),0,1),Math.min(1,dt*3));
    v.g.rotation.set(0,v.yaw,0);if(v.body){v.body.rotation.z=v.bank;v.body.rotation.x=-clamp(v.vy*.045,-.35,.35)}
    return {onG:P.y<=g+.06,g};
  },
  flyHint(action){return (touch,E)=>touch?`Up / Down to fly Â· ${E} to land`:`<kbd>Space</kbd> up Â· <kbd>C</kbd> down Â· <kbd>Shift</kbd> fast${action?` Â· <kbd>R</kbd> ${action}`:''} Â· <kbd>E</kbd> land`},
  /* a talking prop: walk up and press E. update(n,dt) lets it animate. */
  talker(name,lines,x,y,z,o={}){const g=new THREE.Object3D();g.position.set(x,y,z);const n={p:{g},talk:{name,lines,li:-1},bubbleY:o.bubbleY||2.9,update:o.update||(()=>{})};npcs.push(n);return n},
  /* a lamp that lights up the night (glow box, soft halo, real point light nearby) */
  lamp(x,y,z,col='#ffcf6a',s=.4,haloSize=3){GL(s,s*1.2,s,col,x,y,z);lightCands.push(new V3(x,y-.2,z));if(haloSize)halo(x,y,z,haloSize,.7)},
  /* voxel disc lying flat (buttons, lemon slices...). solid:true makes it walkable */
  disc(r,h,col,x,y,z,o={}){const st=o.step||Math.max(.5,r/10),ry=o.ry||0;
    for(let a=-r;a<r-1e-6;a+=st){const m=a+st/2,w=2*Math.sqrt(Math.max(0,r*r-m*m));if(w<.2)continue;const c=typeof col==='function'?col(m,r):col;
      if(o.vertical)B(w,st,h,c,x,y+m,z,{ry,glow:o.glow});else B(w,h,st,c,x+Math.sin(ry)*m,y,z+Math.cos(ry)*m,{ry,glow:o.glow})}
    if(o.solid&&!o.vertical){const t=y+h/2,b=y-h/2;solid(x-r*.71,b,z-r*.71,x+r*.71,t,z+r*.71);solid(x-r*.95,b,z-r*.4,x+r*.95,t,z+r*.4);solid(x-r*.4,b,z-r*.95,x+r*.4,t,z+r*.95)}},
  /* walkable rope bridge from s=[x,z] to e=[x,z] between terrain heights */
  ropeBridge(s,e,o={}){const [sx,sz]=s,[ex,ez]=e,len=Math.hypot(ex-sx,ez-sz),yaw=Math.atan2(ex-sx,ez-sz),nx=Math.cos(yaw),nz=-Math.sin(yaw);
    const ys=o.ys??terrH(sx,sz),ye=o.ye??terrH(ex,ez),sag=Math.min(2,len*.035),W=o.w||4.2;const yAt=t=>lerp(ys,ye,t)-sag*Math.sin(Math.PI*t);
    for(let d=-.6;d<=len+.6;d+=.6){const t=clamp(d/len,0,1),px=sx+(ex-sx)*d/len,pz=sz+(ez-sz)*d/len,y=yAt(t);
      B(W,.18,.5,rp(o.planks||['#a0744a','#8a6038','#b08050']),px,y-.09,pz,{ry:yaw});
      for(let q=-W/2+.3;q<=W/2-.29;q+=.6){const qx=px+nx*q,qz=pz+nz*q;solid(qx-.45,y-.4,qz-.45,qx+.45,y,qz+.45)}
      for(const q of[-W/2-.15,W/2+.15]){const qx=px+nx*q,qz=pz+nz*q;solid(qx-.3,y,qz-.3,qx+.3,y+1.15,qz+.3)}}
    for(let d=0;d<=len;d+=3){const t=d/len,px=sx+(ex-sx)*t,pz=sz+(ez-sz)*t,y=yAt(t);for(const q of[-W/2-.1,W/2+.1]){B(.18,1.3,.18,o.post||'#6b4a2a',px+nx*q,y+.6,pz+nz*q);
      const d2=Math.min(len,d+3),y2=yAt(d2/len);if(d2>d){const mx=sx+(ex-sx)*(d+d2)/2/len,mz=sz+(ez-sz)*(d+d2)/2/len;B(.07,.07,d2-d,o.rope||'#d9c49a',mx+nx*q,(y+y2)/2+1.15,mz+nz*q,{ry:yaw,rx:-Math.atan2(y2-y,d2-d)})}}}},
  /* starfield for night skies (not affected by fog) */
  stars(n=900,r=360,col='#ffffff'){const p=new Float32Array(n*3);for(let i=0;i<n;i++){const a=Math.random()*TAU,y=Math.random()*.95+.05,k=Math.sqrt(1-y*y);p[i*3]=Math.cos(a)*k*r;p[i*3+1]=y*r;p[i*3+2]=Math.sin(a)*k*r}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));const m=new THREE.Points(g,new THREE.PointsMaterial({color:col,size:1.6,sizeAttenuation:false,fog:false,transparent:true,opacity:.9}));m.frustumCulled=false;world.add(m);anims.push(()=>m.position.copy(camera.position));return m},
};
/* ===== Weird World: The Living Library =====
   A giant hall of bookshelves. A friendly old bookshelf with a face talks to you,
   giant floating books form a stairway up to a hidden gallery, books fly around
   like birds, and you can ride a Magic Book through the air.            */
(()=>{
const BOOKS=['#8e1f2a','#1f3f7a','#2f6b3a','#c9962e','#5b2a7a','#1f6f74','#7a3f1c','#e6d7b0','#a8402a','#33507a','#6b8a2a','#b0306a'];
const LIB={
  side(y,ix,iz,h){if(y>=33)return'#3a2312';const row=Math.floor((y-2)/4),w=(y-2)-row*4;if(h<=12&&h>2&&Math.abs(ix-80)<6&&iz<38)return'#7a4a26';
    if(w>=3||y<2)return'#5b3519';const k=hash2(ix*3+iz*5,row,11);if(k<.07)return'#24150b';return BOOKS[Math.floor(hash2(ix+iz*7,row,12)*BOOKS.length)]},
  rows:[[16,18],[28,30],[40,42]],
  terrain(x,z){const ax=Math.abs(x),az=Math.abs(z),m=Math.max(ax,az);
    if(m>56){if(x>56&&x<59&&az<20)return[22,rp2(x,z,['#6a3c1e','#74431f']),LIB.side];return[36,'#3a2312',LIB.side]}
    if(m>52){if(x<-52&&az<12)return[2,'#9a6638',LIB.side];return[12,m<53?'#c99a3a':'#7a1c26',LIB.side]}
    if(ax<5&&z<-42&&z>=-52)return[2+Math.ceil(-42-z),ax>4?'#c99a3a':'#8a1f2a',LIB.side];
    if(ax>10&&ax<40&&LIB.rows.some(r=>az>=r[0]&&az<r[1]))return[10,'#4a2c16',LIB.side];
    const d=Math.hypot(x,z);if(d<10)return[2,d>9?'#c99a3a':d>7.5?'#7a1c26':d>6.5?'#c99a3a':((Math.floor(x/2)+Math.floor(z/2))&1)?'#5b2a7a':'#3f1f5e',LIB.side];
    if(ax<3||az<3)return[2,(ax>=2&&ax<3&&az>=3)||(az>=2&&az<3&&ax>=3)?'#c99a3a':'#8a1f2a',LIB.side];
    const ix=Math.floor(x),iz=Math.floor(z);return[2,((ix>>1)+(iz>>1))&1?'#b07a45':'#9a6638',LIB.side]},
};
function bookMesh(col,w=1.2,d=.9){const g=new THREE.Group(),l=new THREE.Group(),r=new THREE.Group();g.add(l,r);
  l.add(partMesh([[w/2,.08,d,col,-w/4,0,0],[w/2-.08,.06,d-.08,'#f3e6c4',-w/4,.07,0]]));r.add(partMesh([[w/2,.08,d,col,w/4,0,0],[w/2-.08,.06,d-.08,'#f3e6c4',w/4,.07,0]]));return{g,l,r}}
function magicBook(){
  const g=new THREE.Group(),body=new THREE.Group();g.add(body);
  body.add(partMesh([[3.6,.16,2.7,'#5b2a7a',0,0,0],[3.7,.06,2.8,'#c99a3a',0,-.1,0],[.3,.24,2.7,'#3f1f5e',0,.02,0],
    [1.65,.3,2.5,'#f3e6c4',-.86,.22,0,0,0,.06],[1.65,.3,2.5,'#f3e6c4',.86,.22,0,0,0,-.06],[1.5,.02,2.3,'#d8c8a0',-.86,.38,0,0,0,.06],[1.5,.02,2.3,'#d8c8a0',.86,.38,0,0,0,-.06],
    [.12,.04,1.6,'#c9302a',0,.4,1.8],[.12,.6,.04,'#c9302a',.05,.1,1.35]]));
  const page=new THREE.Group();page.position.set(0,.4,0);body.add(page);page.add(partMesh([[1.5,.02,2.3,'#fff6dc',.76,0,0]]));
  body.add(partMesh([[.5,.5,.5,'#ffd36a',1.45,.2,1.2],[.3,.3,.3,'#fff3b0',-1.4,.2,-1.15]],true));
  const seat=new THREE.Object3D();seat.position.set(0,.42,-.1);body.add(seat);
  let sp=0,pt=0;
  return {kind:'magicbook',name:'Magic Book',g,body,seat,page,p:{max:16,cam:9},yaw:0,speed:0,vy:0,pose:'sit',reach:4.5,quiet:true,flies:true,camH:2.6,
    hint:BW.flyHint('sparkle'),
    onEnter(){if(ac)[84,88,91,96].forEach((m,i)=>tone(ac.currentTime+i*.07,m,.5,{type:'sine',vol:.05,dest:sfxBus}))},
    action(v){const P=v.g.position;for(let i=0;i<24;i++)puff(P.x+rnd(-2,2),P.y+rnd(.5,2.5),P.z+rnd(-2,2),pick(['#ffd36a','#fff3b0','#c9a0ff']),1,.25,rnd(1,3),.6,.4);if(ac)[96,100,103,108].forEach((m,i)=>tone(ac.currentTime+i*.05,m,.3,{type:'sine',vol:.04,dest:sfxBus}))},
    update(v,dt,io){BW.fly(v,dt,io,{cruise:9,boost:17,walk:4,climb:5.5,turn:1.9,radius:1.6,maxY:33,sink:0,idleSink:-2});
      v.body.position.y=.7+Math.sin(io.T*2.2)*.15;pt+=dt*(1+Math.abs(v.speed)*.3);v.page.rotation.z=-Math.abs(Math.sin(pt*1.3))*2.6;
      sp-=dt;if(Math.abs(v.speed)>2&&sp<0){sp=.06;const P=v.g.position;puff(P.x-Math.sin(v.yaw)*1.8+rnd(-1,1),P.y+.6,P.z-Math.cos(v.yaw)*1.8,pick(['#ffd36a','#c9a0ff','#fff3b0']),1,.18,.2,.2,.3)}}};
}
BW.registerWorld({id:'library',name:'The Living Library',blurb:'A towering hall of books. Chat with the old bookshelf, climb the floating book stairs and fly a Magic Book.',
  rides:['Magic Book','Book stairs','Talking shelf'],cardAcc:'#ffb75a',musicName:'Celesta waltz',size:160,night:true,poolInt:1.25,
  sky:{top:'#140b06',hor:'#3a2412',bot:'#1a0f08'},fog:['#3a2412',70,190],sun:{dir:[.35,.9,.25],col:'#ffd9a0',int:.6},hemi:['#ffcf9a','#5a3a22',.6],ambL:['#ffd9b0',.26],
  water:-99,edge:36,spawn:[18,8,-Math.PI/2],
  art:{top:'#2a160c',hor:'#7a4a24',ground:'#9a6638',acc:'#ffb75a'},
  terrain:LIB.terrain,
  musicStyle:{bpm:92,spb:12,mk(){return[phrase12(121,.5,4,4,12,7),phrase12(122,.55,4,4,12,4)]},
    play(s,b,t,P,sp){const prog=[0,3,4,0,5,3,4,4],c=prog[b%8],R=57,DOR=[0,2,3,5,7,9,10],ch=k=>deg(R,DOR,c+k);
      if(s===0)tone(t,ch(-7),.7,{type:'triangle',vol:.2,cut:700});
      if(s===4||s===8)[0,2,4].forEach(k=>tone(t,ch(k),.3,{type:'triangle',vol:.03,cut:2000}));
      const n=P[[0,0,1,0][Math.floor(b/4)%4]][(b%4)*12+s];if(n){const m=deg(R+12,DOR,n.d);tone(t,m,.9,{type:'sine',vol:.07,a:.002,send:true});tone(t,m+24,.4,{type:'sine',vol:.02,a:.002});tone(t,m+31,.2,{type:'sine',vol:.007})}}},
  ambience:{start(){loopNoise('lowpass',300,.02,.7,.05,.006)},
    event(t){if(Math.random()<.55){nz(t,.05,'bandpass',2600,.05,1,sfxBus);nz(t+.07,.06,'bandpass',2100,.04,1,sfxBus)}else for(let i=0;i<4;i++)tone(t+i*.5,95,.03,{type:'square',vol:.01,cut:3000,dest:sfxBus});return rnd(1.5,5)}},
  build(){
    // ceiling beams and tall windows with light shafts
    for(let z=-48;z<=48;z+=16)B(114,1.2,1.4,'#3a2312',0,37,z);B(1.4,1.2,114,'#3a2312',-40,37.6,0);B(1.4,1.2,114,'#3a2312',40,37.6,0);
    const shaftMat=new THREE.MeshBasicMaterial({color:'#ffe2a0',transparent:true,opacity:.07,blending:THREE.AdditiveBlending,depthWrite:false,fog:false});
    const win=(x,z,ry)=>{const ox=Math.sin(ry),oz=Math.cos(ry);GL(5,13,.1,'#ffe7b0',x+ox*.06,23,z+oz*.06,{ry});for(let k=0;k<3;k++)GL(5-k*1.4-.8,.9,.1,'#ffe7b0',x+ox*.06,30+k*.9,z+oz*.06,{ry});
      B(.3,15,.2,'#3a2312',x+ox*.1,23.5,z+oz*.1,{ry});for(const y of[18,23,28])B(5.2,.3,.2,'#3a2312',x+ox*.1,y,z+oz*.1,{ry});B(6,.5,.6,'#5b3519',x+ox*.3,16.3,z+oz*.3,{ry});
      const m=new THREE.Mesh(new THREE.BoxGeometry(4.6,34,3),shaftMat);m.position.set(x+ox*9,15,z+oz*9);m.rotation.set(0,ry,0,'YXZ');m.rotateX(.52);world.add(m);halo(x+ox*.5,24,z+oz*.5,9,.35)};
    for(const x of[-36,-12,12,36]){win(x,-56,0);win(x,56,Math.PI)}for(const z of[-36,36]){win(-56,z,Math.PI/2);win(56,z,-Math.PI/2)}
    // balcony railings (gaps at the grand stairs, the book stairs and the talking shelf)
    const rail=(ax,a0,a1,fixed,isX)=>{for(let a=a0;a<=a1;a+=2){const [x,z]=isX?[a,fixed]:[fixed,a];B(.3,1.2,.3,'#5b3519',x,12.6,z)}
      const mid=(a0+a1)/2,len=a1-a0;if(isX){B(len,.2,.3,'#c99a3a',mid,13.2,fixed);S(len,1.25,.3,'#5b3519',mid,12.62,fixed,{g:0})}else{B(.3,.2,len,'#c99a3a',fixed,13.2,mid);S(.3,1.25,len,'#5b3519',fixed,12.62,mid)}};
    rail(0,-52,-5.5,-52.2,true);rail(0,5.5,52,-52.2,true);rail(0,-52,52,52.2,true);rail(0,-52,-7,52.2,false);rail(0,-1,52,52.2,false);rail(0,-52,-12,-52.2,false);rail(0,12,52,-52.2,false);
    // the grand staircase: brass rails
    for(const s of[-5.2,5.2])for(let z=-42;z>=-52;z-=1.5)B(.2,1.1,.2,'#c99a3a',s,2+(-42-z)+1.1,z);
    // chandeliers
    const chand=(x,z,r,y)=>{B(.15,37-y,.15,'#2a1a10',x,(37+y)/2,z);B(r*2+.4,.25,.4,'#c99a3a',x,y,z);B(.4,.25,r*2+.4,'#c99a3a',x,y,z);
      for(let i=0;i<8;i++){const a=i/8*TAU,cx=x+Math.cos(a)*r,cz=z+Math.sin(a)*r;B(.2,.5,.2,'#f3e6c4',cx,y+.4,cz);GL(.18,.3,.18,'#ffd36a',cx,y+.8,cz);if(i%2===0)lightCands.push(new V3(cx,y,cz))}
      const h=halo(x,y+.8,z,r*3.2,.55);anims.push((dt,t)=>h.scale.setScalar(r*3.2+Math.sin(t*3+x)*.25))};
    chand(0,0,4,25);for(const [x,z] of[[-26,-24],[26,-24],[-26,24],[26,24]])chand(x,z,2.6,24);
    // reading tables with candles and open books
    for(const [x,z] of[[-25,9.5],[25,9.5],[-25,-9.5],[25,-9.5],[-25,23],[25,-23]]){S(6,.4,3,'#6a3c1e',x,3.6,z);for(const [a,c] of[[-2.7,-1.2],[2.7,-1.2],[-2.7,1.2],[2.7,1.2]])B(.3,1.4,.3,'#4a2c16',x+a,2.7,z+c);
      const b=bookMesh(rp(BOOKS),2,1.4);b.g.position.set(x-1,3.85,z);b.l.rotation.z=.1;b.r.rotation.z=-.1;world.add(b.g);BW.lamp(x+2,4.15,z+.4,'#ffd36a',.22,2.2);B(.3,.4,.3,'#f3e6c4',x+2,3.95,z+.4);
      for(const c of[-1,1])S(1.2,1,1.2,'#5b3519',x+c*1.6,2.5,z+c*2.4,{g:.5})}
    // book pile staircase up onto a bookcase
    for(let k=0;k<8;k++){const x=12+k*2,top=3+k;for(let y=2;y<top;y+=1){const c=rp(BOOKS);B(2.3,.9,2.6,c,x,y+.45,38.6,{ry:rr(-.15,.15)});B(2.1,.7,.08,'#f3e6c4',x,y+.45,37.28)}solid(x-1.1,2,37.4,x+1.1,top,39.8)}
    // the floating book stairway to the secret gallery
    const cx=45,cz=-4,R=7;for(let k=0;k<15;k++){const a=-k/15*TAU,x=cx+Math.cos(a)*R,z=cz+Math.sin(a)*R,top=12.7+k*(9.3/14),col=BOOKS[k%BOOKS.length],ry=a;
      B(3.8,.62,2.8,col,x,top-.31,z,{ry});B(3.5,.5,.1,'#f3e6c4',x+Math.cos(a)*1.4*0,top-.31,z,{ry:ry+Math.PI/2});B(3.9,.1,.3,'#c99a3a',x,top-.05,z,{ry});solid(x-1.6,top-.62,z-1.6,x+1.6,top,z+1.6);
      if(k%3===0)halo(x,top-1,z,3.5,.4)}
    {const a=-14/15*TAU,x=45+Math.cos(a)*7,z=-4+Math.sin(a)*7;S(56.4-x+1.2,.4,2.6,'#8a5a32',(x+57.6)/2,21.8,z)}
    rail(0,-20,-3,56.2,false);rail(0,1,20,56.2,false);
    // the golden book in the gallery
    {const g=new THREE.Group();g.position.set(57.5,22,6);const b=bookMesh('#ffcf3a',2.4,1.8);b.g.position.y=1.6;b.l.rotation.z=.25;b.r.rotation.z=-.25;g.add(b.g);world.add(g);S(1.6,1.2,1.6,'#5b3519',57.5,22.6,6);
      halo(57.5,24,6,6,.8);lightCands.push(new V3(57.5,24.5,6));anims.push((dt,t)=>{b.g.position.y=1.7+Math.sin(t*2)*.2;b.g.rotation.y+=dt*.6});
      BW.talker('The Golden Book',['You found me! Nobody climbs all the way up here.','My last page says: "The End?" ...and then, "Never!"','Psst: ride the Magic Book and press R for sparkles.'],55.6,22,6,{bubbleY:3.6});
      for(const z of[-16,-2,14])BW.lamp(58.6,24.5,z,'#ffd36a',.3,2.5)}
    // THE LIVING BOOKSHELF (west wall)
    {const X=-50,shelfBooks=[];S(6,22,24,'#8a5a32',-53,13,0);B(.4,22.6,.6,'#5b3519',X+.1,13,-12);B(.4,22.6,.6,'#5b3519',X+.1,13,12);B(.6,1,25,'#5b3519',X+.2,24.4,0);B(.6,1,25,'#5b3519',X+.2,2.4,0);
      for(const side of[-1,1])for(let r=0;r<5;r++){const y=3+r*4.2;B(.5,.3,5.4,'#5b3519',X+.15,y,side*9);for(let i=0;i<15;i++){const h=rr(2.4,3.6),z=side*(6.5+i*.36),g=partMesh([[.48,h,.5,rp(BOOKS),0,0,0],[.5,h+.03,.08,'#c99a3a',.03,0,.22]]);g.position.set(X+.28,y+.15+h/2,z);world.add(g);shelfBooks.push({g,v:new V3(),spin:new V3(),loose:false})}}
      // A running bump into the face of the shelf sends all 150 loose books flying.
      let prevX=player.pos.x,prevZ=player.pos.z,scattered=false;anims.push(dt=>{const dx=player.pos.x-prevX,dz=player.pos.z-prevZ;prevX=player.pos.x;prevZ=player.pos.z;
        if(!scattered&&Math.abs(player.pos.x-(X+1))<2.7&&Math.abs(player.pos.z)<13&&Math.hypot(dx,dz)>.018){scattered=true;for(const b of shelfBooks){b.loose=true;b.v.set(rnd(3,13),rnd(3,12),rnd(-16,16));b.spin.set(rnd(-7,7),rnd(-7,7),rnd(-7,7));}}
        if(scattered)for(const b of shelfBooks)if(b.loose){b.v.y-=22*dt;b.g.position.addScaledVector(b.v,dt);b.g.rotation.x+=b.spin.x*dt;b.g.rotation.y+=b.spin.y*dt;b.g.rotation.z+=b.spin.z*dt;if(b.g.position.y<2.2){b.g.position.y=2.2;b.v.multiplyScalar(.35);b.spin.multiplyScalar(.45);if(b.v.length()<.8){b.v.set(0,0,0);b.spin.set(0,0,0);b.loose=false;}}}});
      B(.3,20,12,'#b07c44',X+.05,13.5,0);
      const face=new THREE.Group();face.position.set(X+.2,0,0);world.add(face);
      const eyes=partMesh([[.4,.5,2.4,'#3a2210',0,17.6,-3.4],[.4,.8,.5,'#3a2210',0,16.9,-4.6],[.4,.8,.5,'#3a2210',0,16.9,-2.2],[.4,.5,2.4,'#3a2210',0,17.6,3.4],[.4,.8,.5,'#3a2210',0,16.9,4.6],[.4,.8,.5,'#3a2210',0,16.9,2.2],
        [.3,1.2,1.8,'#e8907a',0,14.6,-5],[.3,1.2,1.8,'#e8907a',0,14.6,5]]);face.add(eyes);
      const brows=partMesh([[.4,.35,2.6,'#5b3519',0,19.4,-3.4,-.15],[.4,.35,2.6,'#5b3519',0,19.4,3.4,.15]]);face.add(brows);
      face.add(partMesh([[.4,6,10,'#3a1a08',0,9.4,0],[.5,1,10.4,'#5b3519',.05,12.7,0]]));
      const glow=partMesh([[.3,1,9,'#ffc861',.12,0,0]],true);glow.position.y=9.4;face.add(glow);
      const jaw=new THREE.Group();jaw.position.set(0,12.2,0);face.add(jaw);jaw.add(partMesh([[.7,6.2,10.4,'#b07c44',.1,-3.1,0],[.75,.5,10.6,'#5b3519',.1,-.1,0],[.4,.5,1,'#fff6dc',.25,-.2,-3],[.4,.5,1,'#fff6dc',.25,-.2,3]]));
      face.add(partMesh([[2.4,1.4,2.6,'#b07c44',2.2,5.2,-13.6],[2,.5,.5,'#b07c44',3.6,5.9,-12.6],[2.2,.5,.5,'#b07c44',3.7,5.3,-12.6],[2,.5,.5,'#b07c44',3.6,4.7,-12.6],[1.4,.5,.5,'#b07c44',3.2,6,-14.8]]));
      halo(X+1.5,9.5,0,12,.6);lightCands.push(new V3(X+2,9,0));
      // books flying out of the mouth
      const fly=[];for(let i=0;i<6;i++){const b=bookMesh(rp(BOOKS),1.4,1);world.add(b.g);fly.push({b,t:i/6})}
      let talkT=0,blink=0;
      const n=BW.talker('Old Shelf',['Ahh, a visitor! I have read every book in this library. Twice.','Mind the flying books. They only nibble a little.','Climb the floating book stairs on the east balcony. Something golden waits at the top.','Take the Magic Book for a spin! Space to rise, C to sink, Shift to zoom.','Shhh! ...sorry. Old library habit.'],X+2.6,2,0,{bubbleY:13,
        update(n,dt){const near=Math.hypot(player.pos.x-n.p.g.position.x,player.pos.z-n.p.g.position.z)<14;talkT+=dt*(near?7:2.2);
          const open=near?.5+Math.abs(Math.sin(talkT))*.5:.35+Math.sin(talkT)*.1;jaw.position.y=12.2-open*4;glow.scale.y=open*4+.01;glow.position.y=12.2-open*2;
          brows.position.y=near?.4+Math.sin(talkT*.5)*.1:0;blink-=dt;eyes.scale.y=blink<0&&blink>-.15?.4:1;if(blink<-.15)blink=rnd(2,5)}});
      anims.push((dt,t)=>{for(const f of fly){f.t+=dt*.11;if(f.t>1)f.t-=1;const k=f.t,x=X+1+k*55,y=9+Math.sin(k*Math.PI)*18,z=Math.sin(k*5+f.b.g.id)*10;f.b.g.position.set(x,y,z);f.b.g.rotation.set(0,Math.PI/2,Math.sin(t*3)*.2);
        const fl=.5+Math.sin(t*12+f.b.g.id)*.6;f.b.l.rotation.z=fl;f.b.r.rotation.z=-fl;f.b.g.scale.setScalar(Math.min(1,k*8,(1-k)*8))}})}
    // a flock of books flying around the hall like birds
    {const list=[];for(let i=0;i<16;i++){const b=bookMesh(rp(BOOKS),1.3,.9);world.add(b.g);list.push({b,a:rr(0,TAU),r:rr(14,38),h:rr(15,29),sp:rr(.18,.32)*(i%2?1:-1),f:rr(0,6)})}
      anims.push((dt,t)=>{for(const o of list){o.a+=o.sp*dt;o.b.g.position.set(Math.cos(o.a)*o.r,o.h+Math.sin(t*.8+o.f)*1.2,Math.sin(o.a)*o.r);o.b.g.rotation.y=-o.a+(o.sp>0?0:Math.PI);const fl=.3+Math.sin(t*10+o.f)*.7;o.b.l.rotation.z=fl;o.b.r.rotation.z=-fl}})}
    // a spinning globe, ladders and floating dust in the light
    {const g=new THREE.Group();g.position.set(-30,6.2,-23);const parts=[];for(let x=-1.6;x<=1.6;x+=.4)for(let y=-1.6;y<=1.6;y+=.4)for(let z=-1.6;z<=1.6;z+=.4){const d=Math.hypot(x,y,z);if(d<1.7&&d>1.25)parts.push([.4,.4,.4,fbm(x*.9+5,z*.9+y*.7,3)>.52?'#4f9a3a':'#2f6fb0',x,y,z])}
      g.add(partMesh(parts));world.add(g);S(.5,2.4,.5,'#c99a3a',-30,3.2,-23);B(4.2,.3,.3,'#c99a3a',-30,6.2,-23,{rz:.4});S(2,.3,2,'#5b3519',-30,2.15,-23);anims.push(dt=>{g.rotation.y+=dt*.4})}
    for(const [x,z] of[[16,15.7],[-30,27.7],[34,-27.7],[-18,-39.7]]){for(const s of[-.6,.6])B(.15,9,.15,'#7a4a26',x+s,6.4,z,{rx:z>0?.12:-.12});for(let y=3;y<10.5;y+=1)B(1.3,.12,.12,'#7a4a26',x,y,z+(y-6.4)*(z>0?.12:-.12)*0)}
    {const n=420,p=new Float32Array(n*3);for(let i=0;i<n;i++){p[i*3]=rr(-52,52);p[i*3+1]=rr(3,32);p[i*3+2]=rr(-52,52)}const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(p,3));
      const m=new THREE.Points(geo,new THREE.PointsMaterial({color:'#ffd89a',size:.16,transparent:true,opacity:.75,blending:THREE.AdditiveBlending,depthWrite:false}));world.add(m);anims.push((dt,t)=>{m.position.y=Math.sin(t*.2)*1.5;m.rotation.y=t*.01})}
    // the front desk and its librarian
    {const x=8,z=-30;S(10,1.6,2.4,'#6a3c1e',x,2.8,z);B(10.4,.2,2.8,'#c99a3a',x,3.7,z);BW.lamp(x-3.6,4.4,z,'#7aff9a',.3,2.4);for(let i=0;i<5;i++)B(.6,rr(.8,1.4),.9,rp(BOOKS),x+2+i*.62,4.2,z);
      const p=person({shirt:'#3f1f5e',pants:'#2a1d14',hair:'#d8d8d8'});p.g.position.set(x,2,z-2);p.g.rotation.y=0;world.add(p.g);
      npcs.push({p,area:[x-1,x+1,z-2.4,z-1.6],tx:x,tz:z-2,wait:999,speed:1,face:0,talk:{name:'Librarian Paige',lines:['Welcome to the Living Library! Please do not feed the books.','The old bookshelf on the west wall loves visitors. Go say hi.','Overdue? Pfft. Some of these books have been flying around for 300 years.'],li:-1}})}
    npcArea(7,[-45,45,-45,45]);
    BW.place(magicBook(),14,2,-Math.PI/2);
  }});
})();
/* world-select cover */
/* ===== Weird World: Toast Valley =====
   A breakfast countryside: butter-cube houses, a river of strawberry jam,
   a lemon-slice windmill, a giant jam jar and a teal toaster that launches
   you into the sky on a slice of toast you can steer like a glider.      */
(()=>{
const RX=z=>30*Math.sin(z*.025)+10*Math.sin(z*.06+1);
const TV={
  plaza:[-20,18,14],village:[-62,-8,22,58],
  paths:[[-20,18,24,20],[-20,18,-50,22],[-50,22,-60,48],[-20,18,-22,-30],[24,20,50,-48],[-22,-30,-52,-40]],
  hills:[[52,-50,22,9],[-58,-62,20,8],[66,48,24,6],[-74,74,20,7]],
  dseg(x,z,s){const [ax,az,bx2,bz]=s,vx=bx2-ax,vz=bz-az,t=clamp(((x-ax)*vx+(z-az)*vz)/(vx*vx+vz*vz||1),0,1);return Math.hypot(x-ax-vx*t,z-az-vz*t)},
  side(y,ix,iz,h){const k=h-y;if(k<=1.01)return'#5fae3c';if(k<3.01)return'#c98a4a';return['#b0763a','#a56a32','#bb8244'][Math.floor(hash2(ix,Math.floor(y),iz)*3)]},
  terrain(x,z){const dr=Math.abs(x-RX(z)),e=Math.max(Math.abs(x),Math.abs(z));
    let h=6+Math.floor(Math.max(0,fbm(x*.03,z*.03,31)-.5)*16);
    for(const [hx,hz,r,hh] of TV.hills){const d=Math.hypot(x-hx,z-hz)/r;if(d<1)h=Math.max(h,6+Math.floor((1-d*d)*hh))}
    if(e>84)h+=Math.floor((e-84)*.8);
    const [px,pz,pr]=TV.plaza,dp=Math.hypot(x-px,z-pz);if(dp<pr)return[6,((Math.floor(x/2)+Math.floor(z/2))&1)?'#f4e2b8':'#ead2a0',TV.side];
    const [vx0,vx1,vz0,vz1]=TV.village;if(x>vx0&&x<vx1&&z>vz0&&z<vz1)h=6;
    if(dr<5)return[3,'#7a0a2a',TV.side];if(dr<7.5)return[6,rp2(x,z,['#e0a860','#d89a52','#e8b46e']),TV.side];
    if(TV.paths.some(s=>TV.dseg(x,z,s)<2))return[h,rp2(x,z,['#e2b46a','#d9a85e','#ebc07a']),TV.side];
    const g=fbm(x*.1,z*.1,33);return[h,g>.62?'#8cc85a':g>.44?'#79b84a':'#69a940',TV.side]},
};
function lemonParts(r,depth){const out=[];const st=Math.max(.5,r/9);for(let x=-r;x<r;x+=st)for(let y=-r;y<r;y+=st){const cx=x+st/2,cy=y+st/2,d=Math.hypot(cx,cy);if(d>r)continue;
  const a=(Math.atan2(cy,cx)+TAU)%(TAU/10);let c=d>r-st*1.1?'#f2c21a':d>r-st*2?'#fffbe6':(a<.12||d<st*1.2)?'#fff6d0':(((x*7+y*3)|0)&1)?'#ffe24a':'#ffd21a';out.push([st,st,depth,c,cx,cy,0])}return out}
function butterHouse(x,z,s,ry){const y=terrH(x,z),cy=y+s/2;S(s,s,s,'#ffd84a',x,cy,z,{ry});B(s+.4,.5,s+.4,'#fff0a0',x,y+s+.25,z,{ry});B(s*.5,.45,s*.4,'#fff7c8',x+.4,y+s+.7,z-.3,{ry:ry+.3});
  const fx=Math.sin(ry),fz=Math.cos(ry),sx=Math.cos(ry),sz=-Math.sin(ry);
  for(let i=0;i<5;i++){const o=rr(-s/2+.4,s/2-.4),l=rr(.6,1.6);B(.5,l,.2,'#fff0a0',x+fx*(s/2+.05)+sx*o,y+s-l/2,z+fz*(s/2+.05)+sz*o,{ry})}
  B(1.3,2.2,.2,'#a8452a',x+fx*(s/2+.05),y+1.1,z+fz*(s/2+.05),{ry});GL(.25,.25,.1,'#ffd36a',x+fx*(s/2+.15)+sx*.4,y+1.2,z+fz*(s/2+.15)+sz*.4,{ry});
  for(const o of[-s/3,s/3]){B(1.4,1.4,.2,'#8a5a32',x+fx*(s/2+.06)+sx*o,y+s*.62,z+fz*(s/2+.06)+sz*o,{ry});B(1.1,1.1,.22,'#bfe8ff',x+fx*(s/2+.08)+sx*o,y+s*.62,z+fz*(s/2+.08)+sz*o,{ry});B(.12,1.1,.24,'#8a5a32',x+fx*(s/2+.1)+sx*o,y+s*.62,z+fz*(s/2+.1)+sz*o,{ry})}
  for(const sd of[-1,1]){B(.2,1.3,1.3,'#8a5a32',x+sx*sd*(s/2+.06),y+s*.6,z+sz*sd*(s/2+.06),{ry});B(.22,1,1,'#bfe8ff',x+sx*sd*(s/2+.08),y+s*.6,z+sz*sd*(s/2+.08),{ry})}
  for(let i=0;i<3;i++)flowers(x+fx*(s/2+1.2)+sx*rr(-s/2,s/2),z+fz*(s/2+1.2)+sz*rr(-s/2,s/2),3)}
function fruitTree(x,z,s,fruit){const y=terrH(x,z);B(.8*s,3.4*s,.8*s,'#7a4a26',x,y+1.7*s,z);
  for(let i=0;i<7;i++){const ox=rr(-1.6,1.6)*s,oy=rr(3.4,5.6)*s,oz=rr(-1.6,1.6)*s,k=rr(1.6,2.4)*s;B(k,k,k,rp(['#4f9a32','#5aa83a','#468a2c']),x+ox,y+oy,z+oz)}
  for(let i=0;i<9;i++)B(.55*s,.55*s,.55*s,fruit,x+rr(-2.4,2.4)*s,y+rr(3,6.2)*s,z+rr(-2.4,2.4)*s);solid(x-.5,y,z-.5,x+.5,y+3.4*s,z+.5)}
function berry(x,z,s){const y=terrH(x,z);const p=[];for(let k=0;k<4;k++){const w=s*(1-k*.2);p.push([w,s*.45,w,'#e0203a',0,s*.25+k*s*.42,0])}p.push([s*.3,s*.3,s*.3,'#e0203a',0,s*1.9,0]);
  for(let i=0;i<14;i++){const a=rr(0,TAU),k=rr(.2,1.5),w=s*(1-k/1.9*.6)/2+.02;p.push([.14,.14,.14,'#ffe680',Math.cos(a)*w,k*s*.9+.2,Math.sin(a)*w])}
  for(let i=0;i<5;i++){const a=i/5*TAU;p.push([s*.5,.15,s*.22,'#3f9a2a',Math.cos(a)*s*.3,s*1.95,Math.sin(a)*s*.3,0,-a,0])}p.push([.15,s*.4,.15,'#3f9a2a',0,s*2.2,0]);
  const m=partMesh(p);m.position.set(x,y,z);m.rotation.y=rr(0,TAU);m.castShadow=true;world.add(m);solid(x-s*.45,y,z-s*.45,x+s*.45,y+s*1.8,z+s*.45)}
function toastModel(){
  const g=new THREE.Group(),body=new THREE.Group();g.add(body);
  // A compact, toast-coloured touring sailplane: long fuselage, cockpit canopy,
  // tapered high-aspect wings, ailerons and a conventional tailplane.
  body.add(partMesh([
    [.62,.52,4.8,'#a8622a',0,0,0],[.48,.4,2.1,'#f2c879',0,.04,1.15],[.28,.28,1.6,'#a8622a',0,-.02,3.05],
    [.72,.58,1.35,'#76b9d8',0,.38,.25],[.78,.12,1.45,'#d9f2f6',0,.68,.22],
    [3.2,.16,2.5,'#d9a050',0,.02,.15],
    [2.8,.14,2.35,'#f2c879',-3,.02,.02,0,.035,0],[2.8,.14,2.35,'#f2c879',3,.02,.02,0,-.035,0],
    [2.9,.08,.2,'#a8622a',0,.12,1.12],[2.5,.07,.18,'#a8622a',-3,.11,.98,0,.035,0],[2.5,.07,.18,'#a8622a',3,.11,.98,0,-.035,0],
    [1.25,.07,.42,'#d9a050',-1.1,.13,-.68],[1.25,.07,.42,'#d9a050',1.1,.13,-.68],
    [2.8,.12,.95,'#f2c879',0,.02,-2.45],[2.35,.08,.18,'#a8622a',0,.11,-2.05],
    [.14,1.0,1.25,'#a8622a',0,.48,-2.58],[.18,.55,.18,'#d9a050',0,1.22,-2.55],
    [1.5,.12,.25,'#a8622a',0,.12,-2.15]
  ]));
  const seat=new THREE.Object3D();seat.position.set(0,.1,-.15);body.add(seat);
  const pilot=person({shirt:'#ffffff',pants:'#3a4a5a',hair:'#5a3a22',shades:true});pilot.g.scale.setScalar(.72);pilot.g.position.set(0,.12,.1);poseSit(pilot,true);body.add(pilot.g);
  return {kind:'toast',name:'toast glider',g,body,seat,p:{max:20,cam:10},yaw:Math.PI,speed:0,vy:0,pose:'sit',reach:6.5,quiet:true,camH:2.2,mode:'rest',flat:0,idle:0,
    get hintKey(){return this.mode},
    hint(t,E){return this.mode==='air'?(t?'Steer Â· Jump to float Â· E to hop off':'<kbd>A</kbd><kbd>D</kbd> steer Â· <kbd>W</kbd> faster Â· <kbd>Space</kbd> float Â· <kbd>E</kbd> hop off'):(t?'Jump to launch again Â· E to get off':'<kbd>Space</kbd> launch again Â· <kbd>E</kbd> get off')},
    onEnter(v){if(v.mode==='rest'){v.launch(v,21,7);v.toaster.pop()}},
    launch(v,vy,sp){v.mode='air';v.vy=vy;v.speed=sp;const P=v.g.position;for(let i=0;i<14;i++)puff(P.x+rnd(-2,2),P.y+rnd(0,2),P.z+rnd(-2,2),pick(['#f2c879','#e0a860','#ffffff']),1,.35,rnd(1,4),.8,1.2);
      if(ac){const t=ac.currentTime;tone(t,88,.6,{type:'sine',vol:.08,dest:sfxBus});tone(t,100,.8,{type:'sine',vol:.04,dest:sfxBus});tone(t+.05,52,.25,{type:'sine',vol:.12,slide:12,slideT:.25,dest:sfxBus})}},
    update(v,dt,io){const P=v.g.position;
      if(v.mode==='rest'){v.flat=0;P.copy(v.restPos);v.yaw=Math.PI}
      else{
        if(v.mode==='air'){if(io.ridden){v.yaw-=io.r*1.7*dt;const tgt=io.f>0?(io.run?22:16):io.f<0?5:11;v.speed+=(tgt-v.speed)*Math.min(1,dt*1.2)}else v.speed*=Math.exp(-dt*.5);
          v.vy-=11*dt;v.vy=Math.max(v.vy,io.up?-1.2:-3.4)}
        else{v.speed*=Math.exp(-dt*2);v.vy=0;if(io.ridden){v.yaw-=io.r*1.5*dt;if(io.f)v.speed=Math.max(v.speed,io.f*3);if(io.up)v.launch(v,13,10)}}
        const nx=P.x+Math.sin(v.yaw)*v.speed*dt,nz=P.z+Math.cos(v.yaw)*v.speed*dt;if(!inBounds(nx,nz,4)||hitWall(nx,nz,P.y,1.4))v.speed*=-.3;else{P.x=nx;P.z=nz}
        let ny=P.y+v.vy*dt;const g=v.vy>0?-1e9:groundAt(P.x,P.z,Math.max(P.y,ny)+.6),wl=L.water;const floor=Math.max(g,wl-.2);
        if(ny<=floor){ny=floor;if(v.mode==='air'){v.mode='ground';puff(P.x,floor+.3,P.z,'#e0a860',6,.5,1.5,1.2,1.5);if(ac)nz(ac.currentTime,.25,'lowpass',600,.2,1,sfxBus)}}
        else if(v.mode==='ground'&&ny>floor+.4)v.mode='air';
        P.y=ny;v.flat=Math.min(1,v.flat+dt*3);
        if(!io.ridden&&v.mode==='ground'){v.idle+=dt;if(v.idle>5){v.idle=0;v.mode='rest';puff(P.x,P.y+1,P.z,'#ffffff',8,.8,2,1.5,2)}}else v.idle=0}
      v.bank=lerp(v.bank||0,v.mode==='air'?-io.r*.45:0,Math.min(1,dt*3));v.g.rotation.set(0,v.yaw,0);
      v.body.rotation.set(-(1-v.flat)*Math.PI/2+(v.mode==='air'?-clamp(v.vy*.03,-.3,.3):0),0,v.bank);v.body.position.y=.3*v.flat+2.2*(1-v.flat)}};
}
BW.registerWorld({id:'toast',name:'Toast Valley',blurb:'Butter-cube houses, a river of strawberry jam and a toaster-launched touring glider.',
  rides:['Toast glider','Jam swimming'],cardAcc:'#ffcf3a',musicName:'Breakfast marimba',amb:'birds',size:200,
  sky:{top:'#3a96ee',hor:'#fff1c8',bot:'#c8e09a'},fog:['#fff4d8',100,320],sun:{dir:[.5,.75,.35],col:'#fff1d0',int:1.0},hemi:['#e8f4ff','#8aa060',.6],ambL:['#ffffff',.2],
  water:5.5,waterCol:'#b3123f',waveAmp:.04,edge:30,spawn:[-20,32,Math.PI],
  art:{top:'#3a96ee',hor:'#fff1c8',ground:'#84c64e',acc:'#ffcf3a'},
  terrain:TV.terrain,
  musicStyle:{bpm:116,mk(){return[phrase(131,.55,4,4,12,7),phrase(132,.6,4,4,12,4)]},
    play(s,b,t,P,sp){const prog=[0,3,4,0,5,3,1,4],c=prog[b%8],R=60,ch=k=>deg(R,MAJ,c+k);
      if(s===0||s===10)tone(t,ch(-7),.22,{type:'triangle',vol:.24,cut:800});if(s===6)tone(t,ch(-3),.18,{type:'triangle',vol:.16,cut:800});
      if(s%4===2)[0,2,4].forEach(k=>tone(t,ch(k)+12,.12,{type:'triangle',vol:.03,cut:3000}));
      const n=P[[0,0,1,0][Math.floor(b/4)%4]][(b%4)*16+s];if(n){const m=deg(R+12,MAJ,n.d);tone(t,m,.3,{type:'triangle',vol:.1,cut:3200,a:.002,send:true});tone(t,m+12,.12,{type:'sine',vol:.03,a:.002})}
      if(s===0||s===8)kick(t,.45);if(s===4||s===12){nz(t,.06,'bandpass',1800,.14,1);nz(t+.015,.05,'bandpass',2200,.1,1)}if(s%2===1)shaker(t,.35)}},
  build(){
    // the giant teal toaster on the plaza
    const tx=-20,tz=10,ty=6;
    S(9,6,5.2,'#3fc0b8',tx,ty+3,tz);B(9.4,5.4,5.6,'#36aaa3',tx,ty+3,tz);B(8.6,.4,4.8,'#d8e8ec',tx,ty+6.15,tz);
    for(const dz of[-1.1,1.1])B(5.2,.42,.9,'#222a2e',tx,ty+6.17,tz+dz);
    for(const [a,c] of[[-4,-2.2],[4,-2.2],[-4,2.2],[4,2.2]])B(.9,.6,.9,'#2a3a3e',tx+a,ty+.3,tz+c);
    B(.6,1.6,.6,'#d8e8ec',tx+4.8,ty+2.6,tz+.6);GL(.5,.5,.5,'#ff6a3a',tx+4.8,ty+4.4,tz+.6);B(.3,.3,.3,'#2a3a3e',tx+4.85,ty+1.8,tz-1.2);
    const lever=new THREE.Group();lever.position.set(tx+4.9,ty+3.8,tz-1.2);lever.add(partMesh([[.9,.5,.9,'#e8302a',.35,0,0],[.2,.2,.2,'#d8e8ec',0,0,0]]));world.add(lever);
    B(6,2.4,.12,'#f4f4f4',tx,ty+3.4,tz+2.82);B(5.6,2,.14,'#3fc0b8',tx,ty+3.4,tz+2.83);B(1.8,1.6,.16,'#f2c879',tx,ty+3.4,tz+2.85);B(1.4,.3,.18,'#a8622a',tx,ty+4.1,tz+2.86);
    const deco=toastModel();deco.body.rotation.x=-Math.PI/2;deco.body.position.y=2.2;deco.g.position.set(tx+1.6,ty+3.6,tz+1.1);deco.g.rotation.y=Math.PI;world.add(deco.g);
    const t=toastModel();t.restPos=new V3(tx-1.6,ty+3.6,tz-1.1);t.toaster={pop(){lever.position.y=ty+2.6;setTimeout(()=>lever.position.y=ty+3.8,700)}};BW.place(t,t.restPos.x,t.restPos.z,Math.PI,t.restPos.y);
    BW.talker('Chef Crumb',['Bonjour! This is the biggest toaster in the world.','Walk up to the toast in the slot and press E. Hold on tight!','In the air: steer with A and D, W to go faster, Space to float down slowly.','When you land, press Space to launch again. The toast comes home by itself.'],tx-6.5,6,tz+5,{bubbleY:3.2});
    {const p=person({shirt:'#ffffff',pants:'#2a2a2a',hair:'#6a4a2a',hat:'straw'});p.g.position.set(tx-6.5,6,tz+5);p.g.rotation.y=.6;world.add(p.g)}
    // toast-slice bridges over the jam river
    for(const z of[20,-40,62]){const cx=RX(z);for(let x=cx-11;x<=cx+11;x+=2){B(2.1,.6,4.4,'#a8622a',x,6.2,z);B(1.8,.62,3.9,'#f2c879',x,6.2,z)}solid(cx-11.5,5,z-2.2,cx+11.5,6.5,z+2.2);
      for(const s of[-2.4,2.4]){B(23,.5,.4,'#a8622a',cx,7.2,z+s);for(let x=cx-11;x<=cx+11;x+=2.75)B(.4,1,.4,'#a8622a',x,6.8,z+s);solid(cx-11.5,6.5,z+s-.2,cx+11.5,7.6,z+s+.2)}}
    // butter-cube village
    const spots=[[-55,0,6],[-42,4,5],[-58,16,7],[-40,22,5.5],[-54,34,6],[-38,44,5],[-56,50,6.5],[-30,54,5]];
    for(const [x,z,s] of spots)butterHouse(x,z,s,Math.atan2(-20-x,26-z));
    for(let i=0;i<26;i++){const x=rr(-90,90),z=rr(-90,90);if(Math.abs(x-RX(z))<9||Math.hypot(x+20,z-18)<16||TV.paths.some(s=>TV.dseg(x,z,s)<3))continue;const y=terrH(x,z),s=rr(1,2.2);S(s,s,s,'#ffd84a',x,y+s/2,z,{g:.5});B(s+.1,.2,s+.1,'#fff0a0',x,y+s+.1,z)}
    // lemon windmill on the hill
    {const x=52,z=-50,y=terrH(x,z);for(let k=0;k<5;k++){const w=6-k*.8;S(w,3,w,k%2?'#f4e2b8':'#ead2a0',x,y+1.5+k*3,z)}B(3.4,2.4,3.4,'#c9302a',x,y+16.2,z);B(2.4,1,2.4,'#c9302a',x,y+17.8,z);
      B(1.4,2.2,.2,'#7a4a26',x,y+1.1,z+3.05);for(const k of[1,2,3])GL(.8,.8,.2,'#ffd36a',x,y+k*3.4,z+3.05-k*.4);
      const wheel=partMesh(lemonParts(7,.6));const hub=new THREE.Group();hub.position.set(x,y+14,z+3.2);hub.add(wheel);world.add(hub);B(.8,.8,1.2,'#7a4a26',x,y+14,z+2.6);anims.push(dt=>{hub.rotation.z+=dt*.5})}
    for(const [x,z,r,ry] of[[-30,-88,14,0],[88,-10,12,Math.PI/2],[20,90,13,Math.PI],[-90,30,11,-Math.PI/2]]){const m=partMesh(lemonParts(r,1.2));m.position.set(x,terrH(x,z)+r*.55,z);m.rotation.y=ry;world.add(m)}
    // the giant jam jar spilling into the river
    {const x=-50,z=-40,y=terrH(x,z);S(8,10,8,'#a5103a',x,y+5,z);B(8.3,9.4,8.3,'#c8305a',x,y+5,z);for(const [a,c] of[[-4.2,-2],[-4.2,2],[2,-4.2],[-2,4.2]])B(Math.abs(a)>4?.1:1,7,Math.abs(a)>4?1:.1,'#ffd0dc',x+a,y+5.5,z+c);
      for(let i=0;i<4;i++)for(let j=0;j<4;j++)B(2.2,2,2.2,(i+j)&1?'#ffffff':'#e8302a',x-3.3+i*2.2,y+11,z-3.3+j*2.2);solid(x-4.4,y+10,z-4.4,x+4.4,y+12,z+4.4);B(8.9,.5,8.9,'#e8302a',x,y+10.2,z);
      B(5,4,.2,'#fff6e6',x,y+5,z+4.25);B(2,2,.22,'#e0203a',x,y+5,z+4.3);B(1.2,.6,.24,'#3f9a2a',x,y+6.2,z+4.3);
      for(let i=0;i<10;i++){const k=i/10;B(2.6,.6,2.4,i%2?'#b3123f':'#c8184a',x+5+k*14,6.05-k*.6,z+2+k*3)}
      let dt0=0;anims.push(dt=>{dt0-=dt;if(dt0<0){dt0=.3;puff(x+4.4,y+8,z+2,'#c8184a',1,.4,-1,.2,1)}})}
    // strawberries, fruit trees and sugar cubes
    for(let i=0;i<34;i++){const x=rr(-88,88),z=rr(-88,88);if(Math.abs(x-RX(z))<10||Math.hypot(x+20,z-18)<17||TV.paths.some(s=>TV.dseg(x,z,s)<3.5))continue;if(x>-64&&x<24&&z>-10&&z<60&&rng()<.6)continue;
      const k=rng();if(k<.3)berry(x,z,rr(1.2,2.2));else if(k<.75)fruitTree(x,z,rr(.8,1.2),rp(['#ffd21a','#ff9a1a']));else{const y=terrH(x,z);for(let j=0;j<3;j++)S(1.4,1.4,1.4,'#fbfbf6',x+j*.3,y+.7+j*1.4,z-j*.2,{ry:j*.3})}}
    for(let i=0;i<180;i++){const x=rr(-88,88),z=rr(-88,88);if(Math.abs(x-RX(z))<8||Math.hypot(x+20,z-18)<15)continue;if(rng()<.5)flowers(x,z,4);else grassTufts(x,z,4)}
    for(let i=0;i<14;i++)cloud(rr(-180,180),rr(42,70),rr(-180,180),rr(1,1.8));
    birds(0,40,0,8,60);
    npcArea(6,[-60,-24,-6,56]);
  }});
})();
/* world-select cover */
/* ===== Weird World: Umbrella Sea =====
   A turquoise sea full of giant lost things: buttons and keys you can hop
   across, rubber ducks, a message in a bottle, a teacup island and a pile of
   shoes with a lighthouse on top, guarded by a crab. Sail an upside-down
   umbrella or a rubber duck.                                             */
(()=>{
const ISL=[[0,40,13,'sand'],[30,-38,15,'rock'],[-62,-24,9,'sand'],[72,38,8,'sand']];
const US={
  side(y,ix,iz,h){const k=h-y;if(y<4)return'#c8b880';if(k<=1.01&&h>7)return'#6aae42';return k<3?'#e8d49a':['#9a948a','#8a857f','#a8a298'][Math.floor(hash2(ix,Math.floor(y),iz)*3)]},
  terrain(x,z){let h=1+Math.floor(fbm(x*.05,z*.05,41)*2.4),top=rp2(x,z,['#d8c890','#cfbf86','#e0d29a']);
    for(const [cx,cz,r,kind] of ISL){const a=Math.atan2(z-cz,x-cx),rr2=r*(1+.12*Math.sin(3*a+cx)+.06*Math.sin(5*a)),d=Math.hypot(x-cx,z-cz)/rr2;if(d>=1.25)continue;
      const ih=d<1?Math.floor(5.6+(1-d)*(kind==='rock'?5:3.2)):Math.floor(5-(d-1)*14);if(ih<=h)continue;h=ih;
      top=kind==='rock'?(h>8?rp2(x,z,['#6aae42','#79c04c']):rp2(x,z,['#9a948a','#8a857f','#a8a298'])):h>7.5?rp2(x,z,['#79c04c','#6aae42']):rp2(x,z,['#f2e2b0','#ead8a2','#f6e8bc'])}
    return[h,top,US.side]},
};
function strip(x0,z0,x1,z1,w,y0,y1){const l=Math.hypot(x1-x0,z1-z0),n=Math.max(1,Math.ceil(l/1.2));for(let i=0;i<=n;i++){const t=i/n,x=lerp(x0,x1,t),z=lerp(z0,z1,t);solid(x-w/2,y0,z-w/2,x+w/2,y1,z+w/2)}}
function button(x,z,r,col){const top=5.95;BW.disc(r,.8,col,x,top-.4,z,{solid:true});BW.disc(r*.78,.12,shade(col,.85),x,top+.02,z);
  for(const [a,c] of[[-1,-1],[1,-1],[-1,1],[1,1]])B(r*.22,.16,r*.22,shade(col,.55),x+a*r*.22,top+.05,z+c*r*.22)}
function key(x,z,len,ry){const top=5.9,fx=Math.sin(ry),fz=Math.cos(ry),sx=Math.cos(ry),sz=-Math.sin(ry);const G='#ffc93a',D='#d99a1a';
  B(1.8,.7,len,G,x,top-.35,z,{ry});B(1.9,.14,len,D,x,top-.6,z,{ry});
  const bx=x-fx*(len/2+2.2),bz=z-fz*(len/2+2.2);BW.disc(2.8,.7,(m,r)=>Math.abs(m)<1?D:G,bx,top-.35,bz,{ry,solid:true});BW.disc(1.1,.74,'#d99a1a',bx,top-.34,bz,{ry});
  for(const [o,w] of[[len/2-1,2.4],[len/2-2.6,1.6],[len/2-4.4,2]])B(w,.7,1,G,x+fx*o+sx*(.9+w/2),top-.35,z+fz*o+sz*(.9+w/2),{ry});
  strip(x-fx*len/2,z-fz*len/2,x+fx*len/2,z+fz*len/2,1.9,top-.7,top)}
function duckParts(s,col='#ffd21a'){return[[2.2*s,1.4*s,3*s,col,0,.7*s,0],[2.4*s,.8*s,2.4*s,col,0,.5*s,-.3*s],[1.2*s,.9*s,.8*s,col,0,1.2*s,-1.6*s],
  [1.5*s,1.5*s,1.4*s,col,0,2.1*s,1*s],[.9*s,.4*s,.9*s,'#ff8a1a',0,1.9*s,2*s],[.2*s,.3*s,.2*s,'#111',-.55*s,2.4*s,1.5*s],[.2*s,.3*s,.2*s,'#111',.55*s,2.4*s,1.5*s],
  [.3*s,.9*s,1.4*s,shade(col,.88),-1.15*s,.95*s,-.2*s],[.3*s,.9*s,1.4*s,shade(col,.88),1.15*s,.95*s,-.2*s]]}
function umbrellaBoat(){const g=new THREE.Group(),body=new THREE.Group();g.add(body);const p=[];
  for(let k=0;k<6;k++){const r=.7+k*.42,y=.05+k*.3;for(let i=0;i<16;i++){const a=i/16*TAU;p.push([.95+k*.2,.32,.5,k===5&&i%2===0?'#f4f4f4':i%2?'#d8202a':'#ec3a3a',Math.cos(a)*r,y,Math.sin(a)*r,0,-a+Math.PI/2,0])}}
  p.push([1.6,.3,1.6,'#b0181f',0,0,0]);for(let i=0;i<8;i++){const a=i/8*TAU;p.push([.12,.12,2.6,'#5a3a22',Math.cos(a)*1.3,.85,Math.sin(a)*1.3,.52,-a+Math.PI/2,0])}
  p.push([.22,3.6,.22,'#7a4a26',0,1.9,-.4],[.22,.22,1,'#7a4a26',0,3.7,-.0],[.22,.9,.22,'#7a4a26',0,3.3,.45],[.24,.24,.24,'#c99a3a',0,3.8,-.4]);
  body.add(partMesh(p));const seat=new THREE.Object3D();seat.position.set(0,.45,.5);body.add(seat);
  return {kind:'boat',name:'umbrella boat',g,body,seat,p:{max:10,acc:3.6,turn:1.25,cam:9},yaw:0,speed:0,pose:'sit',
    action(v){v.spin=(v.spin||0)+TAU;if(ac)[76,79,83].forEach((m,i)=>tone(ac.currentTime+i*.06,m,.2,{type:'triangle',vol:.05,dest:sfxBus}))},
}}
function duckBoat(){const g=new THREE.Group(),body=new THREE.Group();g.add(body);body.add(partMesh(duckParts(1.5)));const seat=new THREE.Object3D();seat.position.set(0,1.95,-.8);body.add(seat);
  return {kind:'boat',name:'rubber duck',g,body,seat,p:{max:8,acc:3,turn:1.1,cam:10},yaw:0,speed:0,pose:'sit',
    action(){if(!ac)return;const t=ac.currentTime;for(const d of[0,.22]){tone(t+d,62,.18,{type:'sawtooth',vol:.08,cut:1400,slide:-4,slideT:.16,dest:sfxBus});tone(t+d,74,.14,{type:'square',vol:.03,cut:1800,slide:-3,slideT:.12,dest:sfxBus})}}}}
BW.registerWorld({id:'brolly',name:'Umbrella Sea',blurb:'A sea of giant lost things: hop across buttons and keys, sail an umbrella and visit the crab in the shoe lighthouse.',
  rides:['Umbrella boat','Rubber duck','Button hopping'],cardAcc:'#3fd0e8',musicName:'Steel-pan calypso',size:220,
  sky:{top:'#2f8ee8',hor:'#d6f2ff',bot:'#9fe0f0'},fog:['#d8f2fb',110,340],sun:{dir:[.5,.8,.25],col:'#fff6e6',int:1.0},hemi:['#e4f4ff','#4aa0b0',.62],ambL:['#ffffff',.2],
  water:5,waterCol:'#22b8d8',waveAmp:.22,edge:1,boatRange:100,spawn:[0,46,Math.PI],
  art:{top:'#2f8ee8',hor:'#d6f2ff',ground:'#22b8d8',acc:'#ff4a4a'},
  terrain:US.terrain,
  musicStyle:{bpm:108,mk(){return[phrase(141,.6,4,4,12,7),phrase(142,.62,4,4,12,4)]},
    play(s,b,t,P,sp){const prog=[0,3,4,0,0,3,4,4],c=prog[b%8],R=60,ch=k=>deg(R,MAJ,c+k);
      if(s===0||s===6||s===10)tone(t,ch(s===6?-3:-7),.2,{type:'triangle',vol:.24,cut:700});
      if(s===4||s===12||s===14)[0,2,4].forEach(k=>tone(t,ch(k)+12,.1,{type:'square',vol:.012,cut:2200}));
      const n=P[[0,0,1,0][Math.floor(b/4)%4]][(b%4)*16+s];if(n){const m=deg(R+12,MAJ,n.d);tone(t,m,.5,{type:'sine',vol:.08,a:.002,send:true});tone(t,m+12,.25,{type:'triangle',vol:.03,a:.002});tone(t,m+19,.15,{type:'sine',vol:.012})}
      if(s===0||s===8)kick(t,.4);if(s%2===0)shaker(t,.5);if(s===6||s===14)nz(t,.05,'bandpass',900,.1,2)}},
  ambience:{start(){loopNoise('lowpass',480,.05,.5,.09,.035)},
    event(t){const f=rnd(84,90);tone(t,f,.35,{type:'sine',vol:.025,slide:-5,slideT:.3,dest:sfxBus});tone(t+.4,f-2,.3,{type:'sine',vol:.02,slide:-5,slideT:.25,dest:sfxBus});return rnd(4,10)}},
  build(){
    // stepping path of giant buttons and keys from Beach Island to the Shoe Lighthouse
    const A=[1,26],Bp=[26,-22],dx=Bp[0]-A[0],dz=Bp[1]-A[1],Lp=Math.hypot(dx,dz),ux=dx/Lp,uz=dz/Lp,ry=Math.atan2(ux,uz);
    const seq=[['b',3.4,'#8a4ad8'],['b',3,'#3a8ae8'],['k',10],['b',3.2,'#ffc93a'],['b',3.6,'#e84a7a'],['k',9],['b',3.2,'#3ac0a0'],['b',3.4,'#8a4ad8']];let sd=0;
    for(const it of seq){const len=it[0]==='b'?it[1]*2:it[1]+5.2;const c=sd+len/2+(it[0]==='k'?2.6-it[1]/2+it[1]/2:0);const x=A[0]+ux*(sd+len/2),z=A[1]+uz*(sd+len/2);
      if(it[0]==='b')button(x,z,it[1],it[2]);else key(x+ux*2.6,z+uz*2.6,it[1],ry);sd+=len-.4;if(sd>Lp)break}
    for(const [x,z,r,c] of[[-30,20,4,'#3a8ae8'],[50,10,3.5,'#e84a7a'],[-40,-60,5,'#ffc93a'],[60,-70,3,'#8a4ad8'],[-20,80,3.6,'#3ac0a0']])button(x,z,r,c);
    key(-70,50,9,.8);key(80,-30,10,2.1);
    // the Shoe Lighthouse
    {const X=30,Z=-38,y0=terrH(X,Z);
      S(5.4,1,10,'#3a2a1e',X,y0+.5,Z);S(5,4,7,'#8a5a32',X,y0+3,Z+1.2);S(5,9,4.4,'#7a4a26',X,y0+5.5,Z-2.6);B(5.2,1,4.6,'#5a3a22',X,y0+9.6,Z-2.6);B(4.2,.6,3,'#6a4428',X,y0+4.9,Z+3);
      for(let i=0;i<4;i++)B(4.4,.18,.3,'#f4f4f4',X,y0+4+i*.9,Z+.2-i*.2,{rx:.3});
      const pY=y0+10.1;S(7,.4,7,'#a07444',X,pY+.2,Z-2.6);for(const [a,c] of[[-3.4,0],[3.4,0],[0,3.4]])S(a?.2:7,1.1,a?7:.2,'#6b4426',X+a,pY+.95,Z-2.6+c);S(2.5,1.1,.2,'#6b4426',X+2.25,pY+.95,Z-6);
      for(let k=0;k<6;k++){const r=1.9-k*.12;B(r*2,1.6,r*2,k%2?'#f4f4f4':'#e0302a',X,pY+1.2+k*1.6,Z-2.6)}S(3.8,9.6,3.8,'#f4f4f4',X,pY+5,Z-2.6,{g:0});
      B(3.4,.4,3.4,'#2a2a2e',X,pY+10.4,Z-2.6);GL(2,1.8,2,'#fff2a0',X,pY+11.5,Z-2.6);B(2.6,.4,2.6,'#e0302a',X,pY+12.6,Z-2.6);B(1.4,.6,1.4,'#e0302a',X,pY+13.1,Z-2.6);halo(X,pY+11.5,Z-2.6,8,.8);
      const beam=new THREE.Mesh(new THREE.BoxGeometry(1.6,1.2,40),new THREE.MeshBasicMaterial({color:'#fff6c0',transparent:true,opacity:.18,blending:THREE.AdditiveBlending,depthWrite:false}));beam.geometry.translate(0,0,20);
      const bg=new THREE.Group();bg.position.set(X,pY+11.5,Z-2.6);bg.add(beam);world.add(bg);anims.push(dt=>{bg.rotation.y+=dt*.8});
      // wooden steps (each rise is under 0.7 so you can walk up): ground -> boot toe -> past the boot -> platform
      const step=(x,z,top,w,d)=>{const g=terrH(x,z);if(top<=g+.05)return;S(w,top-g,d,'#a07444',x,(top+g)/2,z,{g:.5})};
      {const g0=terrH(X-3.6,Z+16.4),n=Math.ceil((y0+5-g0)/.6);for(let k=0;k<n;k++)step(X-3.6,Z+.6+n-k-.5,g0+(y0+5-g0)*(k+1)/n,3.4,1.8)}step(X-4,Z-.4,y0+5,3.6,2.8);
      for(let k=0;k<10;k++)step(X-4.4,Z-1.8-k*.9,y0+5+5.5*(k+1)/10,3.2,1.65);
      S(5.4,.4,2.8,'#a07444',X-2.9,y0+10.3,Z-11.2,{g:.5});S(2.8,.4,5.4,'#a07444',X-1,y0+10.3,Z-8.8,{g:.5});
      // sneakers piled beside the boot
      const sneaker=(x,z,ry,col)=>{const y=terrH(x,z);S(3.4,.7,7,'#f4f4f4',x,y+.35,z,{ry});S(3.2,2,5,col,x,y+1.7,z-.8,{ry});B(3.2,1.2,2,col,x+Math.sin(ry)*2.5,y+1.2,z+Math.cos(ry)*2.5,{ry});
        for(let i=0;i<3;i++)B(2.4,.15,.25,'#ffffff',x+Math.sin(ry)*(.6+i*.6),y+2.4-i*.25,z+Math.cos(ry)*(.6+i*.6),{ry})};
      sneaker(X+6,Z+2,.4,'#e8303a');sneaker(X+5.5,Z-7.5,-.6,'#3a6ae8');
      // the crab
      const crab=new THREE.Group();const claw=new THREE.Group(),claw2=new THREE.Group();
      crab.add(partMesh([[2.4,1,1.8,'#ff7a2a',0,.9,0],[2,.4,1.4,'#ff9a4a',0,1.5,0],[.18,.7,.18,'#ff7a2a',-.4,1.9,.6],[.18,.7,.18,'#ff7a2a',.4,1.9,.6],[.36,.36,.36,'#fff',-.4,2.3,.6],[.36,.36,.36,'#fff',.4,2.3,.6],[.18,.18,.1,'#111',-.4,2.3,.8],[.18,.18,.1,'#111',.4,2.3,.8],[.8,.12,.1,'#a8301a',0,1.15,.92]]));
      for(const s of[-1,1])for(let i=0;i<3;i++)crab.add(partMesh([[.9,.2,.2,'#e8601a',s*1.5,.5,-.6+i*.6,0,0,s*-.5]]));
      claw.position.set(-1.5,1.3,.6);claw.add(partMesh([[.3,1,.3,'#ff7a2a',0,.5,0],[.8,.6,.6,'#ff7a2a',0,1.2,0],[.3,.5,.3,'#ff9a4a',.3,1.7,0]]));claw2.position.set(1.5,1.1,.6);claw2.add(partMesh([[.3,.7,.3,'#ff7a2a',0,.35,0],[.7,.5,.5,'#ff7a2a',0,.9,0]]));crab.add(claw,claw2);
      const cy=pY+.4,cz0=Z;crab.position.set(X,cy,cz0);world.add(crab);
      const n=BW.talker('Captain Pinch',['Ahoy! Welcome to my lighthouse. Yes, it is a boot. Yes, I live on it.','Lost something? Everything lost ends up in Umbrella Sea. Buttons, keys, ducks, shoes...','Grab the umbrella boat at the beach. Press R to give it a spin!','The message in the bottle is about me. It is NOT true. Probably.'],X,pY+.4,cz0+1.6,{bubbleY:3.4,
        update(n,dt){const t=T;crab.position.x=X+Math.sin(t*.6)*1.6;n.p.g.position.x=crab.position.x;claw.rotation.z=Math.sin(t*6)*.6-.3;claw2.rotation.z=Math.sin(t*4+1)*.2;crab.rotation.y=Math.sin(t*.3)*.3}})}
    // rubber ducks bobbing around, and paper boats sailing in circles
    const ducks=[];for(const [x,z,s] of[[14,14,1],[-16,30,.8],[40,-10,1.3],[-36,-8,1],[56,-52,.9],[-8,-30,1.6],[24,60,1]]){const m=partMesh(duckParts(s));m.position.set(x,5,z);m.rotation.y=rr(0,TAU);m.castShadow=true;world.add(m);ducks.push({m,x,z,f:rr(0,6)})}
    const boats=[];for(let i=0;i<5;i++){const m=partMesh([[1.2,.5,2.6,'#fbfbf6',0,.25,0],[.1,1.4,2.2,'#f0f0ea',0,1,0],[.9,.1,1.6,'#fbfbf6',0,.55,0]]);world.add(m);boats.push({m,a:rr(0,TAU),r:rr(20,70),sp:rr(.05,.1),f:rr(0,6)})}
    anims.push((dt,t)=>{for(const d of ducks){d.m.position.y=5+waveY(d.x,d.z,t)*.8-.3;d.m.rotation.z=Math.sin(t*1.4+d.f)*.08;d.m.rotation.x=Math.cos(t*1.1+d.f)*.06}
      for(const b of boats){b.a+=b.sp*dt;const x=Math.cos(b.a)*b.r,z=Math.sin(b.a)*b.r;b.m.position.set(x,5+waveY(x,z,t)*.8,z);b.m.rotation.set(Math.sin(t+b.f)*.1,-b.a,0)}});
    // the message in a bottle
    {const g=new THREE.Group();const glass=new THREE.MeshLambertMaterial({color:'#bfeff0',transparent:true,opacity:.42,depthWrite:false});
      const add=(w,h,d,x,y,z,m)=>{const q=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);q.position.set(x,y,z);g.add(q)};
      add(1.6,1.6,4,0,0,0,glass);add(.8,.8,1.4,0,0,2.7,glass);g.add(partMesh([[.6,.6,.6,'#b08050',0,0,3.6],[.9,.9,2.6,'#f4e6c0',0,0,-.2],[.95,.3,.1,'#c9302a',0,0,-.2]]));
      const bx=10,bz=30;g.position.set(bx,5,bz);world.add(g);
      const n=BW.talker('Message in a bottle',['"To whoever finds this: the crab owes me three buttons." - signed, a Duck','"P.S. If you hop across the buttons and keys you can walk all the way to the lighthouse."'],bx,5,bz,{bubbleY:2.2,
        update(n,dt){g.position.y=5+waveY(bx,bz,T)*.8-.2;g.rotation.y=Math.sin(T*.4)*.6;g.rotation.z=Math.sin(T*1.2)*.2}})}
    // the teacup island
    {const x=-44,z=8;BW.disc(7,.6,'#f4f4f4',x,5.6,z,{solid:true});BW.disc(5.6,.2,'#7ab8e8',x,5.95,z);
      for(let i=0;i<20;i++){const a=i/20*TAU;S(2.1,4,.5,i%4?'#f4f4f4':'#7ab8e8',x+Math.cos(a)*3.6,8,z+Math.sin(a)*3.6,{ry:-a+Math.PI/2})}BW.disc(3.3,.4,'#9a5a2a',x,9.2,z,{solid:true});
      for(const y of[7,9])B(.6,.6,2,'#f4f4f4',x+4.3,y,z,{ry:Math.PI/2});B(.6,2.6,.6,'#f4f4f4',x+4.9,8,z);S(2,1,1.4,'#f4f4f4',x-5.4,6.4,z,{g:.5});S(1.6,1,1.4,'#f4f4f4',x-4.2,7.4,z)}
    // a floating pencil and a giant spool of thread
    {const x=-14,z=-48;B(14,1.2,1.2,'#ffcf3a',x,5.2,z,{ry:.5});B(1.6,1.1,1.1,'#f2a0b0',x-7.4*Math.cos(.5),5.2,z+7.4*Math.sin(.5),{ry:.5});B(1.4,.7,.7,'#3a2a1e',x+7.6*Math.cos(.5),5.2,z-7.6*Math.sin(.5),{ry:.5})}
    {const x=62,z=-6;BW.disc(3.4,.6,'#c9a070',x,5.5,z,{solid:true});for(let y=6;y<9.6;y+=.6)BW.disc(2.6,.6,'#5a8ae8',x,y,z);BW.disc(3.4,.6,'#c9a070',x,9.9,z,{solid:true})}
    // sea arches and floating islands on the horizon
    for(const [x,z,ry] of[[-88,60,.4],[90,70,-.5],[-95,-80,.9]]){const fx=Math.cos(ry),fz=-Math.sin(ry);for(const s of[-1,1])B(5,26,5,'#9a948a',x+fx*s*8,13,z+fz*s*8);for(let k=-2;k<=2;k++)B(5,4,5,'#8a857f',x+fx*k*4,25-Math.abs(k)*.6,z+fz*k*4);B(22,1,6,'#6aae42',x,27.6,z,{ry})}
    for(const [x,y,z,s] of[[-70,38,-95,4],[60,44,-100,5],[100,34,10,3.5],[-100,40,20,4]]){const m=partMesh([[s*3,s*.7,s*3,'#79c04c',0,0,0],[s*2.6,s,s*2.6,'#8a5a36',0,-s*.8,0],[s*1.8,s*1.2,s*1.8,'#7a7672',0,-s*1.9,0],[s*.8,s,s*.8,'#6f6b67',0,-s*2.9,0]]);m.position.set(x,y,z);world.add(m);
      const t=fallTex.clone();t.needsUpdate=true;t.repeat.set(1,4);const f=new THREE.Mesh(new THREE.BoxGeometry(1.6,y-5,.4),new THREE.MeshBasicMaterial({map:t,transparent:true,opacity:.8,depthWrite:false}));f.position.set(x+s*1.4,(y+5)/2,z);world.add(f);anims.push(dt=>{t.offset.y+=dt*1.2})}
    // beach island: palms, a little dock and the two boats
    for(const [x,z] of[[-6,44],[7,47],[-9,36],[5,36],[-62,-26],[72,40]])palm(x,z);
    for(let i=0;i<5;i++)S(2.6,.3,1.4,'#a07444',-12-i*1.4,5.75,40,{g:.5});for(const z of[39.2,40.8])B(.3,2,.3,'#6b4426',-17.6,5,z);
    for(let i=0;i<40;i++){const x=rr(-12,12),z=rr(30,52);if(terrH(x,z)>7)grassTufts(x,z,3)}
    const ub=BW.place(umbrellaBoat(),-20,42,-Math.PI/2,5);anims.push(dt=>{if(ub.spin>0){const d=Math.min(ub.spin,dt*7);ub.spin-=d;ub.body.rotation.y+=d}});BW.place(duckBoat(),8,22,Math.PI*.9,5);
    for(let i=0;i<10;i++)cloud(rr(-180,180),rr(40,70),rr(-180,180),rr(1,1.8));
    birds(0,30,0,8,60,'#ffffff');
    npcArea(3,[-8,8,34,48],()=>({hat:'straw'}));
  }});
})();
/* world-select cover */
/* ===== Weird World: Dragon Skies =====
   Floating islands at night under a dancing aurora: a lantern meadow, a grove of
   giant glowing mushrooms, cherry-blossom ruins, a snowy crystal peak and a little
   castle. Ride a friendly flying dragon between them.                       */
(()=>{
const DI=[ // x, z, radius, top height, kind
  [0,0,20,30,'meadow'],[-62,-40,18,34,'mushroom'],[56,-52,17,38,'blossom'],[62,46,18,42,'crystal'],[-56,52,16,36,'castle'],[4,-80,9,46,'rock'],[-92,6,7,28,'rock'],[96,-4,8,32,'rock']];
const TOP={meadow:['#3f7a4a','#4a8a52','#356a40'],mushroom:['#6a4a8a','#5a3f7a','#7a5a9a'],blossom:['#4a8a4a','#e8a0c8','#56964e'],crystal:['#e8f0ff','#dce6fa','#f4f8ff'],castle:['#4a8a4a','#3f7a40','#56964e'],rock:['#4a8a4a','#3f7a40','#56964e']};
const DS={
  pairs:[[0,1],[0,4]],falls:[[0,2.4],[1,-2.2],[3,.6],[2,-.9]],bridges:[],streams:[],
  isl(x,z){for(let k=0;k<DI.length;k++){const I=DI[k],a=Math.atan2(z-I[1],x-I[0]),r=I[2]*(1+.13*Math.sin(3*a+k*1.9)+.07*Math.sin(5*a+k));const d=Math.hypot(x-I[0],z-I[1])/r;if(d<1)return{k,I,d}}return null},
  edge(k,ux,uz){const I=DI[k];let r=0;while(r<60){const q=DS.isl(I[0]+ux*r,I[1]+uz*r);if(!q||q.k!==k)break;r+=.25}return r},
  prep(){DS.bridges=[];DS.streams=[];
    for(const [a,b] of DS.pairs){const A=DI[a],Bi=DI[b],dx=Bi[0]-A[0],dz=Bi[1]-A[1],l=Math.hypot(dx,dz),ux=dx/l,uz=dz/l;const ra=DS.edge(a,ux,uz)-1.4,rb=DS.edge(b,-ux,-uz)-1.4;
      DS.bridges.push({s:[A[0]+ux*ra,A[1]+uz*ra],e:[Bi[0]-ux*rb,Bi[1]-uz*rb]})}
    for(const [k,ang] of DS.falls){const I=DI[k],ux=Math.cos(ang),uz=Math.sin(ang),r=DS.edge(k,ux,uz);DS.streams.push({k,x0:I[0]+ux*4,z0:I[1]+uz*4,x1:I[0]+ux*(r-.1),z1:I[1]+uz*(r-.1),ux,uz})}},
  dseg(x,z,ax,az,bx2,bz){const vx=bx2-ax,vz=bz-az,t=clamp(((x-ax)*vx+(z-az)*vz)/(vx*vx+vz*vz||1),0,1);return Math.hypot(x-ax-vx*t,z-az-vz*t)},
  side(y,ix,iz,h){const k=h-y;if(k<=1.01)return h>40?'#e8f0ff':'#3f6a3a';if(k<3.01)return'#5a4030';return['#5a5868','#4a4858','#646274','#3f3e4c'][Math.floor(hash2(ix>>1,Math.floor(y),iz>>1)*4)]},
  terrain(x,z){const q=DS.isl(x,z);if(!q)return[-100,'#000000','#000000',1e9];const {k,I,d}=q,n=fbm(x*.07,z*.07,k*7+5);
    let h=I[3]+Math.floor(n*2.4)-(d>.88?1:0);if(I[4]==='crystal')h+=Math.floor(Math.max(0,.55-d)*14);
    const bot=h-(3+Math.floor((1-Math.pow(d,1.3))*I[2]*(.85+fbm(x*.2,z*.2,6)*.5)));
    for(const s of DS.streams){if(s.k!==k)continue;if(DS.dseg(x,z,s.x0,s.z0,s.x1,s.z1)<1.1)return[h-1,'#4ab0f0',DS.side,bot]}
    for(const b of DS.bridges){if(Math.hypot(x-b.s[0],z-b.s[1])<3||Math.hypot(x-b.e[0],z-b.e[1])<3)return[h,'#a89a80',DS.side,bot]}
    return[h,rp2(x,z,TOP[I[4]]),DS.side,bot]},
};
function dragonModel(){
  const g=new THREE.Group(),body=new THREE.Group();g.add(body);const T1='#3fb8a8',T2='#35a090',CR='#f4e6c0',WG='#b89ae8',WD='#9a7ad0';
  body.add(partMesh([[2.4,2.1,4.2,T1,0,2.5,0],[2,.5,3.6,CR,0,1.5,.1],[2.2,.6,3.8,T2,0,3.6,-.1],[1.6,1.6,1.4,T1,0,3.4,2.4],[1.2,.5,1.2,CR,0,2.7,2.5]].concat([0,1,2,3].map(i=>[.5,.6,.6,CR,0,3.95+(i%2)*.1,1.6-i*1.1]))));
  const head=new THREE.Group();head.position.set(0,4.1,3.2);body.add(head);
  head.add(partMesh([[2.2,1.9,2.2,T1,0,.4,.5],[1.8,1,1.4,T1,0,0,1.9],[1.6,.4,1.2,CR,0,-.4,1.9],[.3,.15,.3,'#2a5a52',-.45,.25,2.6],[.3,.15,.3,'#2a5a52',.45,.25,2.6],
    [.7,.8,.15,'#ffffff',-.62,.75,1.62],[.7,.8,.15,'#ffffff',.62,.75,1.62],[.42,.5,.1,'#1a1a2a',-.6,.7,1.7],[.42,.5,.1,'#1a1a2a',.6,.7,1.7],[.16,.16,.1,'#ffffff',-.5,.88,1.76],[.16,.16,.1,'#ffffff',.7,.88,1.76],
    [.45,.25,.1,'#f2a0b0',-.95,.15,1.62],[.45,.25,.1,'#f2a0b0',.95,.15,1.62],[1,.12,.1,'#2a5a52',0,-.2,2.62],
    [.4,1,.4,CR,-.7,1.7,-.1,-.4],[.4,1,.4,CR,.7,1.7,-.1,-.4],[.3,.5,.3,CR,-.7,2.3,-.5,-.8],[.3,.5,.3,CR,.7,2.3,-.5,-.8],[.4,.4,.4,CR,0,1.5,-.4],[.5,.3,.5,CR,-1.2,1,0],[.5,.3,.5,CR,1.2,1,0]]));
  const wings=[];for(const s of[-1,1]){const w=new THREE.Group();w.position.set(s*1.1,3.5,.4);body.add(w);
    w.add(partMesh([[3.4,.35,.45,WD,s*1.7,0,0],[2.6,.3,.4,WD,s*4.4,.35,-.3,0,s*.3,s*.12],[3.2,.14,2.6,WG,s*1.8,-.05,-1.4],[2.4,.14,2.2,WG,s*4.2,.25,-1.5,0,s*.2,0],[1.2,.14,1.2,WG,s*5.6,.45,-.9],[.1,.16,2.4,WD,s*2.6,0,-1.4],[.1,.16,2,WD,s*4,.25,-1.4]]));wings.push(w)}
  const tail=[];let parent=body,tz=-2.1,ty=2.6;for(let i=0;i<5;i++){const t=new THREE.Group();t.position.set(0,i?0:ty,i?-1.1:tz);parent.add(t);const s=1-i*.16;
    t.add(partMesh([[1.3*s,1.1*s,1.3,T1,0,0,-.55],[.4*s,.5*s,.5,CR,0,.6*s,-.55]]));tail.push(t);parent=t}
  tail[4].add(partMesh([[.4,.9,.9,CR,0,.4,-1.3,.5]]));
  const legs=[];for(const [x,z] of[[-.9,1.3],[.9,1.3],[-.9,-1.3],[.9,-1.3]]){const l=new THREE.Group();l.position.set(x,1.7,z);body.add(l);l.add(partMesh([[.7,1.5,.8,T2,0,-.75,0],[.8,.35,1.1,CR,0,-1.55,.15]]));legs.push(l)}
  const seat=new THREE.Object3D();seat.position.set(0,3.85,.3);body.add(seat);body.add(partMesh([[1.6,.25,1.4,'#c9302a',0,3.75,.3],[1.7,.1,1.5,'#f0c040',0,3.62,.3]]));
  let ph=0,breath=0,flash=0;
  return {kind:'dragon',name:'dragon',g,body,head,wings,tail,legs,seat,p:{max:22,cam:13},yaw:0,speed:0,vy:0,pose:'ride',reach:5.5,quiet:true,flies:true,camH:5,
    get hintKey(){return this.autoLand?'land':flash>0?'void':'fly'},
    hint(t,E){return this.autoLand?'Landing...':flash>0?'Fly over an island to land':BW.flyHint('sparkle breath')(t,E)},
    onEnter(){if(!ac)return;const t=ac.currentTime;tone(t,70,.3,{type:'triangle',vol:.07,slide:7,slideT:.25,dest:sfxBus});tone(t+.25,79,.35,{type:'sine',vol:.05,dest:sfxBus})},
    canExit(v){const P=v.g.position,gr=groundAt(P.x,P.z,P.y+.5);if(P.y<=gr+.6)return true;if(gr<-40){flash=2;return false}v.autoLand=true;return false},
    action(){breath=1.2;if(ac){const t=ac.currentTime;tone(t,74,.6,{type:'sawtooth',vol:.05,cut:2400,slide:5,slideT:.2,vib:3,vibF:9,dest:sfxBus});tone(t+.1,86,.5,{type:'sine',vol:.04,slide:-3,slideT:.4,dest:sfxBus})}},
    update(v,dt,io){if(v.autoLand){io=Object.assign({},io,{down:true,up:false,f:0})}
      flash-=dt;const st=BW.fly(v,dt,io,{cruise:12,boost:22,walk:4.5,climb:7,turn:1.7,radius:2,maxY:95,sink:0,idleSink:0});
      if(v.autoLand&&st.onG){v.autoLand=false;if(player.vehicle===v)exitVehicle(true)}
      const air=!st.onG,mv=Math.abs(v.speed);ph+=dt*(air?(io.up?11:7):3+mv);
      for(let i=0;i<2;i++){const s=i?1:-1;v.wings[i].rotation.z=air?s*Math.sin(ph)*(.55+(io.up?.25:0)):s*(-.95+Math.sin(ph*.5)*.05);v.wings[i].rotation.y=air?0:s*-.5}
      v.tail.forEach((t,i)=>{t.rotation.y=Math.sin(io.T*2+i*.7)*.18*(1+mv*.03);t.rotation.x=air?.05:-.08+i*.04});
      v.legs.forEach((l,i)=>{l.rotation.x=air?.9:Math.sin(ph+(i%2?Math.PI:0)+(i>1?Math.PI:0))*Math.min(.6,mv*.15)});
      v.head.rotation.x=Math.sin(io.T*1.5)*.05-(air?.1:0);v.body.position.y=air?Math.sin(ph)*.18:0;
      if(breath>0){breath-=dt;const P=v.g.position,fx=Math.sin(v.yaw),fz=Math.cos(v.yaw);for(let i=0;i<3;i++)puff(P.x+fx*6.2+rnd(-.3,.3),P.y+v.body.position.y+4.2,P.z+fz*6.2+rnd(-.3,.3),pick(['#8ff3ff','#ffb3e8','#ffe680','#c9a0ff']),1,.35,rnd(-.2,.6),.25,.8)}
      if(air&&mv>8&&Math.random()<dt*20){const P=v.g.position;puff(P.x+rnd(-4,4),P.y+3,P.z+rnd(-2,2),'#bfe8ff',1,.15,0,.1,.3)}}};
}
function mushroom(x,z,h,r,cap){const y=terrH(x,z);S(r*.5,h,r*.5,'#e8e0d0',x,y+h/2,z);B(r*.6,.6,r*.6,'#d8d0c0',x,y+.3,z);
  for(let k=0;k<3;k++){const w=r*2*(1-k*.25);S(w,.9,w,cap,x,y+h+.45+k*.9,z,{g:.5})}GL(r*1.7,.25,r*1.7,'#ffd08a',x,y+h-.1,z);
  for(let i=0;i<7;i++){const a=rr(0,TAU),q=rr(.3,.85)*r*(i<4?1:.6),yy=y+h+(i<4?1.1:2.0);B(r*.3,.25,r*.3,'#fff6ee',x+Math.cos(a)*q,yy,z+Math.sin(a)*q)}
  lightCands.push(new V3(x,y+h-.8,z));halo(x,y+h-.6,z,r*3,.55)}
function blossomTree(x,z,s){const y=terrH(x,z);S(1.4*s,6*s,1.4*s,'#6a4430',x,y+3*s,z);B(4*s,.9*s,.9*s,'#6a4430',x+1.6*s,y+6*s,z,{rz:.4});B(.9*s,.9*s,4*s,'#6a4430',x,y+6.4*s,z-1.4*s,{rx:-.4});
  for(let i=0;i<16;i++){const k=rr(2,3.6)*s;B(k,k*.8,k,rp(['#f4a6d0','#f8bce0','#e890c0','#ffd0ea']),x+rr(-3.5,3.5)*s,y+rr(6.5,9.5)*s,z+rr(-3.5,3.5)*s)}
  for(let i=0;i<10;i++)GL(.3,.3,.3,'#ffe0f4',x+rr(-4,4)*s,y+rr(6,10)*s,z+rr(-4,4)*s);let pt=0;anims.push(dt=>{pt-=dt;if(pt<0){pt=.18;puff(x+rnd(-5,5)*s,y+8*s,z+rnd(-5,5)*s,'#f8bce0',1,.18,-.6,.6,.2)}})}
BW.registerWorld({id:'dragon',name:'Dragon Skies',blurb:'Floating islands under the aurora: glowing mushrooms, cherry-blossom ruins, a crystal peak, and a dragon to fly.',
  rides:['Flying dragon','Rope bridges'],cardAcc:'#b89ae8',musicName:'Aurora dreams',size:220,night:true,poolInt:1.2,
  sky:{top:'#070b26',hor:'#3a2a6a',bot:'#120a2a'},fog:['#1c1846',120,340],sun:{dir:[-.35,.75,.45],col:'#c4d4ff',int:.55},hemi:['#8aa0ff','#2a2050',.6],ambL:['#a8b0ff',.28],
  water:-99,edge:-100,floating:true,voidY:-50,fallY:0,spawn:[0,9,Math.PI],
  art:{top:'#0a1030',hor:'#4a3a8a',ground:'#3f7a4a',acc:'#b89ae8'},
  prep:DS.prep,terrain:DS.terrain,
  musicStyle:{bpm:70,mk(){return[phrase(151,.34,4,7,15,9),phrase(152,.38,4,8,16,7)]},
    play(s,b,t,P,sp){const prog=[0,5,3,4],c=prog[b%4],R=50,DOR=[0,2,3,5,7,9,10],ch=k=>deg(R,DOR,c+k);
      if(s===0){tone(t,ch(-7),sp*15,{type:'sine',vol:.13,a:.6,hold:.5});[0,2,4,6].forEach(k=>tone(t,ch(k)+12,sp*16,{type:'sawtooth',vol:.006,cut:900,a:1.2,hold:.8}))}
      if(s%2===0)tone(t,ch([0,2,4,7,9,7,4,2][s/2])+24,.9,{type:'sine',vol:.028,a:.002,send:true});
      const n=P[[0,0,1,0][Math.floor(b/4)%4]][(b%4)*16+s];if(n){const m=deg(R+12,DOR,n.d);tone(t,m,Math.max(1,n.len*sp*1.3),{type:'triangle',vol:.06,cut:2600,a:.04,vib:.4,send:true});tone(t,m+12,.7,{type:'sine',vol:.014,a:.01})}}},
  ambience:{start(){loopNoise('bandpass',300,.026,1,.05,.014)},event(t){for(let i=0;i<3;i++)tone(t+i*.16,rnd(96,104),1.4,{type:'sine',vol:.012,dest:sfxBus});return rnd(4,9)}},
  build(){
    BW.stars(1100);
    // the aurora: shimmering curtains far away in the sky
    {const mk=(x,z,ry,c1,c2,ph)=>{const geo=new THREE.PlaneGeometry(320,70,64,1);const mat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,fog:false,
      uniforms:{t:waterT,c1:{value:new THREE.Color(c1)},c2:{value:new THREE.Color(c2)},ph:{value:ph}},
      vertexShader:'uniform float t;uniform float ph;varying vec2 vUv;void main(){vUv=uv;vec3 p=position;p.z+=sin(p.x*.025+t*.35+ph)*18.+sin(p.x*.07+t*.6)*5.;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
      fragmentShader:'uniform float t;uniform float ph;uniform vec3 c1;uniform vec3 c2;varying vec2 vUv;void main(){float s=.55+.45*sin(vUv.x*40.+t*1.3+ph)*sin(vUv.x*13.-t*.7);float a=smoothstep(0.,.25,vUv.y)*(1.-vUv.y)*s*smoothstep(0.,.18,vUv.x)*smoothstep(1.,.82,vUv.x);gl_FragColor=vec4(mix(c1,c2,vUv.y)*a*.9,1.);}'});
      const m=new THREE.Mesh(geo,mat);m.position.set(x,95,z);m.rotation.y=ry;m.frustumCulled=false;world.add(m)};
      mk(0,-170,0,'#3affa0','#8a5aff',0);mk(-160,20,Math.PI/2,'#3affc8','#c060ff',2);mk(150,-60,-Math.PI/2.6,'#5aff8a','#5a8aff',4)}
    {const mx=-160,my=110,mz=-150;halo(mx,my,mz,60,.6);BW.disc(9,1,'#eef2ff',mx,my,mz,{vertical:true,glow:true,ry:.8})}
    // rope bridges and waterfalls
    for(const br of DS.bridges)BW.ropeBridge(br.s,br.e,{rope:'#e8d8b0'});
    for(const s of DS.streams){const top=terrH(s.x1-s.ux*.4,s.z1-s.uz*.4)+.05,x=s.x1+s.ux*.5,z=s.z1+s.uz*.5,yb=-14;
      const t=fallTex.clone();t.needsUpdate=true;t.repeat.set(1,(top-yb)/8);const m=new THREE.Mesh(new THREE.BoxGeometry(2.4,top-yb,.5),new THREE.MeshBasicMaterial({map:t,transparent:true,opacity:.75,depthWrite:false,color:'#a8c8ff'}));
      m.position.set(x,(top+yb)/2,z);m.rotation.y=Math.atan2(s.ux,s.uz);world.add(m);anims.push(dt=>{t.offset.y+=dt*1.3});halo(x,top-1,z,4,.4)}
    const isl=k=>DI[k],onIsl=(x,z,k,m)=>{const q=DS.isl(x,z);return q&&q.k===k&&q.d<m};
    const bridgeNear=(x,z)=>DS.bridges.some(b=>Math.hypot(x-b.s[0],z-b.s[1])<5||Math.hypot(x-b.e[0],z-b.e[1])<5);
    // Lantern Meadow (start)
    for(let i=0;i<140;i++){const x=rr(-18,18),z=rr(-18,18);if(!onIsl(x,z,0,.9)||Math.hypot(x,z-8)<4||Math.hypot(x-6,z+4)<6||bridgeNear(x,z))continue;const y=terrH(x,z),c=rp(['#ff7ad8','#7af0ff','#ffe066','#b07aff']);
      B(.12,.6,.12,'#2f6a3a',x,y+.3,z);GL(.35,.35,.35,c,x,y+.75,z);if(i%9===0){halo(x,y+.8,z,1.6,.6)}}
    for(const [x,z] of[[-8,-8],[9,8],[-10,6],[12,-10]]){const y=terrH(x,z);B(.25,3,.25,'#3a2a20',x,y+1.5,z);B(.8,.15,.8,'#3a2a20',x,y+3.1,z);BW.lamp(x,y+3.5,z,'#ffcf6a',.5,3)}
    {const x=6,z=-4,y=terrH(x,z);for(let i=0;i<14;i++){const a=i/14*TAU;B(1.4,.8,.8,'#8a6a40',x+Math.cos(a)*4.2,y+.4,z+Math.sin(a)*4.2,{ry:-a})}}
    // Mushroom Grove
    {const [cx,cz]=isl(1);for(const [dx,dz,h,r,c] of[[0,0,14,4.5,'#d8304a'],[-7,6,9,3,'#e8486a'],[6,-7,10,3.2,'#c02a6a'],[8,6,7,2.4,'#d8304a'],[-6,-8,6,2.2,'#a040c0'],[-11,-1,5,1.8,'#e8486a'],[11,0,5,1.6,'#a040c0']])mushroom(cx+dx,cz+dz,h,r,c);
      for(let i=0;i<40;i++){const x=cx+rr(-15,15),z=cz+rr(-15,15);if(!onIsl(x,z,1,.85)||bridgeNear(x,z))continue;const y=terrH(x,z),r=rr(.4,.8);B(r*.5,r*1.6,r*.5,'#e8e0d0',x,y+r*.8,z);GL(r*1.6,r*.6,r*1.6,rp(['#ff6a9a','#c86aff','#6af0ff']),x,y+r*1.7,z)}}
    // Blossom Ruins
    {const [cx,cz]=isl(2),y=terrH(cx,cz);blossomTree(cx+2,cz+1,1.2);
      for(const [dx,dz,ry] of[[-8,-4,.3],[6,-9,-.6],[-5,8,1.2]]){const fx=Math.cos(ry),fz=-Math.sin(ry),yy=terrH(cx+dx,cz+dz);for(const s of[-1,1])S(1.6,7,1.6,'#9a98a8',cx+dx+fx*s*2.6,yy+3.5,cz+dz+fz*s*2.6);B(7.4,1.2,1.8,'#8a8898',cx+dx,yy+7.6,cz+dz,{ry});
        for(let i=0;i<4;i++)B(.3,rr(1,3),.3,'#4a8a3a',cx+dx+fx*rr(-3,3),yy+rr(4,7),cz+dz+fz*rr(-3,3)+.9)}
      for(let k=0;k<5;k++)S(5,1,1.4,'#9a98a8',cx-10+k*.0,terrH(cx-10,cz)+.5+k,cz-4+k*1.3,{g:.5});BW.lamp(cx+8,y+1.5,cz+4,'#ffb3e8',.4,3)}
    // Crystal Peak
    {const [cx,cz]=isl(3);for(let i=0;i<70;i++){const x=cx+rr(-16,16),z=cz+rr(-16,16);if(!onIsl(x,z,3,.85))continue;if(rng()<.38&&Math.hypot(x-cx+6,z-cz+6)>7)pine(x,z,rr(.7,1.2),true);else{const y=terrH(x,z),h=rr(1.5,4);GL(.8,h,.8,rp(['#8ff3ff','#bfe8ff','#a0c8ff']),x,y+h/2,z,{ry:rr(0,1),rz:rr(-.3,.3)});if(rng()<.3)halo(x,y+h/2,z,3,.5)}}
      const y=terrH(cx-6,cz-6);for(const s of[-1,1])S(2,6,2,'#6a6878',cx-6+s*3,y+3,cz-6);S(8,2,2.4,'#6a6878',cx-6,y+7,cz-6);for(let i=0;i<5;i++)GL(.6,rr(1,2.4),.6,'#8ff3ff',cx-6+rr(-2,2),y+rr(.5,1.5),cz-6-rr(0,1.5),{rz:rr(-.4,.4)});halo(cx-6,y+2,cz-6,6,.7);lightCands.push(new V3(cx-6,y+2,cz-6))}
    // Castle Isle
    {const [cx,cz]=isl(4),y=terrH(cx,cz);S(9,12,9,'#9a98a8',cx,y+6,cz);for(let i=-4;i<=4;i+=2)for(const [a,c] of[[i,-4.3],[i,4.3],[-4.3,i],[4.3,i]])B(1.2,1.2,1.2,'#8a8898',cx+a,y+12.6,cz+c);
      for(const [a,c] of[[-4.5,-4.5],[4.5,-4.5],[-4.5,4.5],[4.5,4.5]]){S(3,15,3,'#a8a6b6',cx+a,y+7.5,cz+c);for(let k=0;k<4;k++)B(3.4-k*.8,1,3.4-k*.8,'#3a5ab0',cx+a,y+15.5+k,cz+c);B(.1,2,.1,'#ddd',cx+a,y+20,cz+c);B(1.2,.7,.05,'#3fb8a8',cx+a+.6,y+20.4,cz+c)}
      B(3,4.4,.3,'#3a2a20',cx,y+2.2,cz+4.6);for(const s of[-2,2]){B(1.6,4,.1,'#3fb8a8',cx+s,y+8,cz+4.56);B(1.6,.3,.12,'#f4e6c0',cx+s,y+8,cz+4.6);B(.3,1.6,.12,'#f4e6c0',cx+s,y+8,cz+4.6)}
      for(const [a,c] of[[-2,4.6],[2,4.6]])BW.lamp(cx+a*2,y+4,cz+c+.3,'#ffcf6a',.4,3);for(let i=0;i<3;i++)for(const s of[-1,1])GL(.8,1.2,.1,'#ffd36a',cx+s*2.4,y+5+i*3,cz-4.56)}
    // rock islets, fireflies and glowing crystals in the air
    for(const k of[5,6,7]){const [cx,cz]=isl(k);for(let i=0;i<5;i++){const x=cx+rr(-5,5),z=cz+rr(-5,5);if(onIsl(x,z,k,.7))pine(x,z,rr(.6,1),false)}BW.lamp(cx,terrH(cx,cz)+.5,cz,'#8ff3ff',.6,4)}
    for(const [x,y,z] of[[-30,48,-10],[30,52,0],[0,58,40],[-20,44,-70],[40,60,-20]]){const m=partMesh([[1.2,2.6,1.2,'#8ff3ff',0,0,0,0,0,.6],[.7,1.6,.7,'#ffb3e8',.6,-.5,.3,0,0,-.5]],true);m.position.set(x,y,z);world.add(m);const h=halo(x,y,z,7,.5);let collected=false;anims.push((dt,t)=>{if(collected)return;m.position.y=y+Math.sin(t+x)*1;m.rotation.y+=dt*.5;h.position.y=m.position.y;if(Math.hypot(player.pos.x-x,player.pos.z-z)<2.2&&Math.abs(player.pos.y-m.position.y)<2.8){collected=true;world.remove(m);world.remove(h)}})}
    {const n=500,p=new Float32Array(n*3);for(let i=0;i<n;i++){const I=DI[i%5];p[i*3]=I[0]+rr(-I[2],I[2]);p[i*3+1]=I[3]+rr(1,10);p[i*3+2]=I[1]+rr(-I[2],I[2])}const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(p,3));
      const m=new THREE.Points(geo,new THREE.PointsMaterial({color:'#e8ff9a',size:.3,transparent:true,opacity:.9,blending:THREE.AdditiveBlending,depthWrite:false}));world.add(m);anims.push((dt,t)=>{m.position.y=Math.sin(t*.7)*.8;m.material.opacity=.6+Math.sin(t*3)*.3})}
    for(let i=0;i<260;i++){const x=rr(-240,240),z=rr(-240,240);B(rr(10,26),rr(3,6),rr(10,24),rp(['#3a3470','#2e2a60','#443e80']),x,rr(-18,-10),z)}
    for(let i=0;i<10;i++)cloud(rr(-180,180),rr(22,40),rr(-180,180),rr(.8,1.3));
    BW.place(dragonModel(),6,-4,Math.PI*.15);
    npcArea(3,[-8,8,-8,8]);
    BW.talker('Sky Keeper',['That is Puff, our dragon. She is very friendly and loves sparkles.','Press E to climb on. Space flies up, C goes down, Shift goes fast.','Press R and Puff breathes rainbow sparkles!','Press E again and she lands by herself. Just do not ask her to land over the void.'],-4,terrH(-4,2),2,{bubbleY:3})
    ;{const p=person({shirt:'#3a5ab0',hair:'#e8e8e8'});p.g.position.set(-4,terrH(-4,2),2);p.g.rotation.y=.8;world.add(p.g)}
  }});
})();
/* world-select cover */

function floatBoat(v,t){const P=v.g.position;P.y=L.water+waveY(P.x,P.z,t)*.8;const k=L.waveAmp;v.g.rotation.set(Math.sin(t*1.3+P.x*.2)*k*.25,v.yaw,Math.cos(t*1.1+P.z*.2)*k*.3,'YXZ')}

function trainStep(v,dt,f){
  if(v.auto){
    if(v.path.closed){v.speed+=(v.cruise-v.speed)*Math.min(1,dt*.5)}
    else{const front=v.s,back=v.s-totalLen(v);
      if(v.wait>0){v.wait-=dt;v.speed=0;if(v.wait<=0)v.dir*=-1}
      else{v.speed+=(v.cruise*v.dir-v.speed)*Math.min(1,dt*.6);if(v.dir>0&&front>v.path.len-4||v.dir<0&&back<4){v.speed=0;v.wait=5}}}
  }else{
    v.speed+=f*5*dt;v.speed*=f?1:Math.exp(-dt*.1);v.speed=clamp(v.speed,v.path.closed?0:-v.p.max,v.p.max);
    if(!v.path.closed){if(v.s>v.path.len-3&&v.speed>0||v.s-totalLen(v)<3&&v.speed<0)v.speed=0}
  }
  v.s+=v.speed*dt;placeTrain(v);
  for(const c of v.cars)for(const w of c.wheels)w.rotation.x+=v.speed*dt/.6;
  v.smokeT-=dt;if(Math.abs(v.speed)>.5&&v.smokeT<0){v.smokeT=.5/Math.max(1,Math.abs(v.speed)*.4);const c=v.cars[0];_v.copy(c.chimney);c.g.localToWorld(_v);world.worldToLocal(_v);puff(_v.x,_v.y,_v.z,'#e8e8e8',1,.7,2.2,.2,3);if(ac&&Math.random()<.5)nz(ac.currentTime,.12,'bandpass',900,.04,1,sfxBus)}
}
function totalLen(v){let s=0;v.cars.forEach((c,i)=>{if(i>0)s+=(v.cars[i-1].len+c.len)/2+.6});return s}


if(id==null)return LEVELS.map(l=>({id:l.id,name:l.name,sub:l.blurb,rides:l.rides,size:(l.size||160)*(l.cell||1),spawn:l.spawn}));
L=LEVELS.find(l=>l.id===id);if(!L)throw new Error('Unknown Blocky World district: '+id);
N=L.size||160;HALF=N/2;CELL=L.cell||1;seed(1000+LEVELS.indexOf(L)*77);if(L.prep)L.prep();
if(options.integrated&&id==='library'){const original=L.terrain;L.terrain=(x,z)=>Math.abs(x-18)<4.5&&z>=44?[2,'#9a6638','#5b3519']:original(x,z);}
if(options.integrated&&id==='highway'){
 L.edge=6; // Outside collision probes must match the open road entrance, not a 40m wall.
 const terrain=L.terrain;L.terrain=(x,z)=>x< -42&&Math.abs(z)<7?[6,'#3a3c42','#6b6157']:terrain(x,z);
}
const entry=options.entry||L.spawn;
const info={id:L.id,name:L.name,sub:L.blurb,rides:L.rides,size:N*CELL,spawn:entry,water:L.water,night:!!L.night,sky:L.sky,fog:L.fog,spawnY:Math.floor(L.terrain(entry[0],entry[1])[0]/CELL)*CELL};
if(options.map){
 const resolution=64,grid=[];
 for(let z=0;z<resolution;z++)for(let x=0;x<resolution;x++){
  const px=(x/resolution-.5)*N*CELL,pz=(z/resolution-.5)*N*CELL,r=L.terrain(px,pz);
  grid.push({h:r[0],color:r[1],wet:inWater(px,pz)&&r[0]<L.water,water:L.water});
 }
 blockTex.dispose();worldMat.dispose();glowMat.dispose();
 return {resolution,size:N*CELL,grid};
}
if(options.preview){let maximum=info.spawnY;for(let x=-HALF*CELL;x<HALF*CELL;x+=Math.max(10,HALF*CELL/5))for(let z=-HALF*CELL;z<HALF*CELL;z+=Math.max(10,HALF*CELL/5))maximum=Math.max(maximum,L.terrain(x,z)[0]);info.maxHeight=maximum;return info;}
world=new THREE.Group();decor=[];SG=new Geo();GG=new Geo();buildTerrain();
if(L.water>-50){const span=N*CELL;if(!L.waterBox||L.waterBox[2]>span+10||L.waterBox[3]>span+10)L.waterBox=[0,0,span,span];buildWater();}
L.build();if(options.integrated&&id==='library')B(9,2,5,'#7a4a26',18,35,56);if(options.integrated)info.autoSolids=autoSolidify();const staticMesh=SG.mesh(worldMat);staticMesh.castShadow=staticMesh.receiveShadow=true;world.add(staticMesh);if(GG.v)world.add(GG.mesh(glowMat));SG=GG=null;
world.traverse(o=>{if(o.isMesh&&o.material&&!o.material.vertexColors&&!o.material.userData.colorCorrected){const list=Array.isArray(o.material)?o.material:[o.material];for(const m of list)if(m.color&&!m.userData.colorCorrected){m.color.convertSRGBToLinear();m.userData.colorCorrected=true;}}});
vehicles.forEach(v=>{if(v.kind!=='train'){v.g.rotation.y=v.yaw||0;v.home=v.g.position.clone();v.homeYaw=v.yaw||0;}});
let animateGround=0;
BW.fly=(v,dt,io)=>({onG:v.g.position.y<=animateGround+.2,g:animateGround});
return {group:world,info,vehicles,npcs,solids,
 ground:(x,z,y)=>groundAt(x,z,y),terrain:(x,z)=>terrH(x,z),
 walls:(x,z,y,r=.35)=>hitWall(x,z,y,r),
 sample:(x,z)=>({height:terrH(x,z),water:L.water,wet:inWater(x,z)}),
 tick(dt,time,localPlayer){T=time;waterT.value=time;if(localPlayer){player.pos.copy(localPlayer);camera.position.copy(localPlayer);}for(const fn of anims)fn(dt,time);for(const n of npcs){if(n.update)n.update(n,dt);if(n.p?.enhanced){n.p.time+=dt;WWEntities.animateCharacter(n.p.g,n.p.time,0,false);}}updateParts(dt);},
 animate(v,dt,time,speed,isRiding,ground){v.speed=speed;animateGround=ground;const pos=v.g.position.clone(),ry=v.g.rotation.y;
   if(v.kind==='dino'){animDino(v,dt);}else if(v.update){v.update(v,dt,{ridden:isRiding,r:0,f:speed>1?1:0,run:speed>16,up:false,down:false,T:time});}
   if(v.wheels)for(const w of v.wheels)w.rotation.x+=speed*dt/(v.p.r||.4);
   if(v.sail)v.sail.rotation.y=Math.sin(time*.8)*.2;
   v.g.position.copy(pos);v.g.rotation.y=ry;
 },
 train(v,dt,throttle,ridden){v.auto=!ridden;trainStep(v,dt,throttle);},
 action(v){if(v.action)v.action(v);else if(v.kind==='dino')dinoRoar(v);else if(v.kind==='train')whistle();},
 spawn:{x:L.spawn[0],y:groundAt(L.spawn[0],L.spawn[1],99),z:L.spawn[1]}
};
};
