// Fox Run, realistische Ansicht: Fell, Sonnenschatten, Spiegelungen. Spielregeln kommen aus spiel3d.js (C), Rest aus index.html (A).
window.makeFoxReal=function(R,C,A){
'use strict';
const {lerp,clamp,hash}=A,TAU=Math.PI*2,LW=2.2,M=window.FOX_MODEL,T3=THREE;
const scene=new T3.Scene(),cam=new T3.PerspectiveCamera(60,1,.2,400);
const mobileLow=!!A.calm;

/* ---------- Rauschen ---------- */
const PR=new Float32Array(65536);for(let i=0;i<65536;i++)PR[i]=hash(i+.37);
const lat=(x,y,s)=>PR[(x*157+y*2311+s*7919)&65535];
function vn(x,y,p,s){const xi=Math.floor(x),yi=Math.floor(y),fx=x-xi,fy=y-yi,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy),a=((xi%p)+p)%p,b=(a+1)%p,c=((yi%p)+p)%p,d=(c+1)%p;
  const q=lat(a,c,s),r=lat(b,c,s),e=lat(a,d,s),g=lat(b,d,s);return q+(r-q)*u+(e-q)*v+(q-r-e+g)*u*v;}
function fbm(x,y,p,s,o){let v=0,a=.5,t=0;for(let i=0;i<o;i++){v+=a*vn(x*p,y*p,p,s+i);t+=a;a*=.5;p*=2;}return v/t;}
function n3(x,y,z){const f=(a,b,s)=>vn(a+200,b+200,4096,s);const zi=Math.floor(z),t=z-zi,u=t*t*(3-2*t);return lerp(f(x,y,(zi&63)+3),f(x,y,((zi+1)&63)+3),u);}
const fb3=(x,y,z)=>n3(x,y,z)*.55+n3(x*2.1,y*2.1,z*2.1)*.28+n3(x*4.3,y*4.3,z*4.3)*.17;
const mixc=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
const hx=h=>[1,3,5].map(i=>parseInt(h.substr(i,2),16));
// fn(u,v) -> [Hoehe, r,g,b]; ergibt Farb- und Normalentextur
function maps(n,fn,str,rx,ry){
  const h=new Float32Array(n*n),c=new Uint8ClampedArray(n*n*4),nm=new Uint8ClampedArray(n*n*4);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=y*n+x,r=fn(x/n,y/n);h[i]=r[0];c[i*4]=r[1];c[i*4+1]=r[2];c[i*4+2]=r[3];c[i*4+3]=255;}
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=y*n+x,dx=(h[y*n+(x+1)%n]-h[y*n+(x+n-1)%n])*str,dy=(h[((y+1)%n)*n+x]-h[((y+n-1)%n)*n+x])*str,l=1/Math.hypot(dx,dy,1);nm[i*4]=127.5-dx*l*127.5;nm[i*4+1]=127.5+dy*l*127.5;nm[i*4+2]=127.5+l*127.5;nm[i*4+3]=255;}
  const mk=(d,srgb)=>{const k=document.createElement('canvas');k.width=k.height=n;k.getContext('2d').putImageData(new ImageData(d,n,n),0,0);const t=new T3.CanvasTexture(k);t.wrapS=t.wrapT=T3.RepeatWrapping;t.repeat.set(rx||1,ry||1);t.anisotropy=8;if(srgb)t.colorSpace=T3.SRGBColorSpace;return t;};
  return{map:mk(c,true),normalMap:mk(nm,false)};
}
function cells(u,v,p,s){ // Kiesel: Abstand zum naechsten Stein
  const x=u*p,y=v*p,xi=Math.floor(x),yi=Math.floor(y);let b=9,id=0,b2=9;
  for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){const a=((xi+i)%p+p)%p,c=((yi+j)%p+p)%p,dx=xi+i+.15+lat(a,c,s)*.7-x,dy=yi+j+.15+lat(a,c,s+1)*.7-y,d=dx*dx+dy*dy;if(d<b){b2=b;b=d;id=lat(a,c,s+2);}else if(d<b2)b2=d;}
  return[Math.sqrt(b),id,Math.sqrt(b2)];
}
const pathM=maps(512,(u,v)=>{
  const a=fbm(u,v,4,1,5),f=fbm(u,v,32,9,3),[d,id]=cells(u,v,22,30),[d2,id2]=cells(u,v,46,40);let c=mixc(hx('#7a6146'),hx('#b89a74'),clamp(a*1.5-.25+(f-.5)*.5,0,1)),h=a*.8+f*.35;
  const r=.16+id*.26;if(id>.8&&d<r){const q=1-d/r;h+=.5*Math.sqrt(q)+.1;c=mixc(hx('#6d665d'),hx('#b3a894'),id2*.4+f*.6);}
  else if(d<r+.07&&id>.8)c=mixc(c,[52,40,30],.3);
  if(id2>.86&&d2<.3){h+=.22*(1-d2/.3);c=mixc(c,hx('#a39884'),.6);}
  return[h,...c];},3.2);
const mossM=maps(512,(u,v)=>{const a=fbm(u,v,5,60,5),f=fbm(u,v,48,70,3),g=clamp((a-.32)*2.4,0,1);const c=mixc(mixc(hx('#4a4530'),hx('#5f6b2c'),g),hx('#8b9a45'),clamp(f*1.6-.6,0,1)*.7);return[a+f*.7,...c];},3);
const barkM=maps(256,(u,v)=>{const w=fbm(u,v,4,80,3)*.35,r=Math.abs(vn((u+w*.2)*14,v*3,14,90)-.5)*2,f=fbm(u,v,24,95,3),h=Math.pow(r,.7);return[h*1.2+f*.3,...mixc(hx('#241a13'),hx('#7d6650'),clamp(h*.8+f*.5-.1,0,1))];},3.4);
const rockM=maps(256,(u,v)=>{const a=fbm(u,v,4,110,5),f=fbm(u,v,32,120,3),k=Math.abs(fbm(u,v,3,130,4)-.5)*8,h=a+f*.35-(k<.25?.3:0);const l=clamp((fbm(u,v,6,140,3)-.56)*8,0,1);return[h,...mixc(mixc(hx('#57544f'),hx('#a5a097'),clamp(a*1.3-.2+(f-.5)*.6,0,1)),hx('#8b8f5a'),l*.55)];},2.6);
const cutM=maps(256,(u,v)=>{const x=u-.5,y=v-.5,r=Math.hypot(x,y),a=Math.atan2(y,x),w=r+.012*Math.sin(a*3)+.006*Math.sin(a*7+2),ring=.5+.5*Math.sin(w*170+2*vn(u*6,v*6,6,150)),cr=Math.abs(Math.sin(a*4.5+1.3))<.025+r*.03?1:0,f=fbm(u,v,24,155,2);return[ring*.35-cr*.8,...mixc(mixc(hx('#d0a672'),hx('#96683c'),ring*.65+f*.25),[50,32,20],r>.46?.8:cr*.7)];},2);
const nestM=maps(256,(u,v)=>{const y=v*9+.35*Math.sin(u*TAU*2)+vn(u*8,v*8,8,160)*.6,s=y-Math.floor(y),f=fbm(u,v,24,165,3);return[Math.sin(s*Math.PI)*.9+f*.3,...mixc(hx('#5e4a30'),hx('#d2b27a'),clamp(Math.sin(s*Math.PI)*.75+f*.4-.1,0,1))];},3);
const featM=maps(256,(u,v)=>{const k=12,y=v*k,yi=Math.floor(y),x=u*k+(yi&1)*.5,fx=x-Math.floor(x)-.5,fy=y-yi,d=Math.hypot(fx*1.5,(fy-.2)*1.1),f=fbm(u,v,32,175,2),sp=Math.abs(fx)<.07?1:0;return[1-d+f*.2,...mixc(mixc(hx('#8d7050'),hx('#cbb28c'),clamp(d*.9+f*.3,0,1)),hx('#33241a'),clamp((d-.5)*5,0,1)*.8+sp*.45)];},2);
const waterN=maps(256,(u,v)=>[fbm(u,v,5,185,4)+.5*fbm(u,v,14,190,3),255,255,255],2.6,18,1.4).normalMap;

/* ---------- Himmel je Landschaft, auch als Spiegel- und Umgebungslicht ---------- */
const BI=[
 {zen:'#2f6fb8',hor:'#cfe0e6',sun:'#fff1d6',sd:[-.62,.62,-.48],cl:.46,cc:'#ffffff',cs:'#93a3b3',fog:'#bccfd2',si:4.6,ei:1.25,near:22,far:150,leaf:'#6f9a35',pine:'#4a6a35',gr:'#86a046',gd:'#b9c58a',bark:'#d8c9b8',snow:0,path:'#ffffff',ex:.95},
 {zen:'#5d86b4',hor:'#f7d3a0',sun:'#ffc98a',sd:[-.72,.34,-.6],cl:.4,cc:'#ffe3c0',cs:'#a88d86',fog:'#e6c49b',si:5.2,ei:1.2,near:16,far:125,leaf:'#d07a22',pine:'#6c6a30',gr:'#a98f43',gd:'#c9a467',bark:'#d9bfa4',snow:0,path:'#e8c9a4',ex:.95},
 {zen:'#8fa6bd',hor:'#e6ebef',sun:'#fff5ea',sd:[-.6,.5,-.62],cl:.68,cc:'#f4f6f8',cs:'#b3bdc8',fog:'#dbe2e8',si:2.6,ei:1.05,near:14,far:120,leaf:'#9a8f7c',pine:'#4b6456',gr:'#b9b49a',gd:'#ffffff',bark:'#c5bfba',snow:1,path:'#cfd3da',ex:.86},
 {zen:'#0a1738',hor:'#304a75',sun:'#a9c4f5',sd:[-.5,.6,-.62],cl:.42,cc:'#3b4c6e',cs:'#0c1426',fog:'#24385a',si:3.4,ei:2.6,near:12,far:110,leaf:'#4b7048',pine:'#38564a',gr:'#4f7a58',gd:'#7f9a86',bark:'#a5aab5',snow:0,path:'#b4bed0',ex:1.5,night:1}];
const V3=a=>new T3.Vector3(...a).normalize(),CL=h=>new T3.Color(h);
const skyMat=new T3.ShaderMaterial({side:T3.BackSide,depthWrite:false,fog:false,uniforms:{zen:{value:CL('#fff')},hor:{value:CL('#fff')},sun:{value:CL('#fff')},sd:{value:V3([0,1,0])},cl:{value:.5},cc:{value:CL('#fff')},cs:{value:CL('#fff')},night:{value:0},fogc:{value:CL('#fff')}},
 vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 d;uniform vec3 zen,hor,sun,sd,cc,cs,fogc;uniform float cl,night;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,v=0.;for(int i=0;i<6;i++){v+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return v;}
void main(){vec3 v=normalize(d);float y=max(v.y,0.),s=max(dot(v,sd),0.);
 vec3 c=mix(hor,zen,pow(y,.5));c+=sun*(pow(s,6.)*.16+pow(s,60.)*.35)*(1.-night*.6);
 if(night>.5){vec2 q=v.xz/(v.y+.35)*60.;float st=step(.985,h(floor(q)))*smoothstep(.45,.1,length(fract(q)-.5));c+=st*.9*smoothstep(.05,.3,y);}
 c+=sun*(night>.5?smoothstep(.9992,.9995,s)*3.:smoothstep(.9988,.9996,s)*18.);
 vec2 p=v.xz/(v.y+.12)*1.15+3.;float f=fb(p),g=fb(p+sd.xz*.22);float a=smoothstep(1.-cl-.12,1.-cl+.2,f)*smoothstep(.0,.16,v.y);
 vec3 k=mix(cc,cs,clamp((f-g)*-2.5+f*.85-.12,0.,1.));k+=sun*pow(s,8.)*.35*(1.-a*.5);c=mix(c,k,a*.92);
 c=mix(fogc,c,smoothstep(-.01,.13,v.y));gl_FragColor=vec4(c,1.);}`});
const dome=new T3.Mesh(new T3.SphereGeometry(1,24,16),skyMat),bakeS=new T3.Scene();bakeS.add(dome);
const pm=new T3.PMREMGenerator(R);
const col=h=>CL(h);
function bakeSky(b){
  const u=skyMat.uniforms;for(const k of ['zen','hor','sun','cc','cs'])u[k].value.set(b[k]);u.fogc.value.set(b.fog);u.sd.value.copy(V3(b.sd));u.cl.value=b.cl;u.night.value=b.night||0;
  const rt=new T3.WebGLCubeRenderTarget(768,{type:T3.HalfFloatType}),cc=new T3.CubeCamera(.1,10,rt),tm=R.toneMapping;R.toneMapping=T3.NoToneMapping;cc.update(R,bakeS);R.toneMapping=tm;
  return{sky:rt.texture,env:pm.fromCubemap(rt.texture).texture};
}
const skyCache=[];const sky=i=>skyCache[i]||(skyCache[i]=bakeSky(BI[i]));

/* ---------- Licht ---------- */
scene.fog=new T3.Fog(0xffffff,20,150);
const sun=new T3.DirectionalLight(0xffffff,3);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0006;sun.shadow.normalBias=.035;sun.shadow.radius=3;
Object.assign(sun.shadow.camera,{left:-17,right:17,top:24,bottom:-15,near:1,far:90});scene.add(sun,sun.target);sun.target.position.set(0,0,-9);
const sky2=new T3.HemisphereLight(0xffffff,0x6b5a40,.35);scene.add(sky2);

/* ---------- Material ---------- */
const uSnow={value:0},uT={value:0};
function pbr(o,x){ // x: snow, leaf, wind
  x=x||{};const m=new T3.MeshStandardMaterial(Object.assign({roughness:.92,metalness:0},o));
  m.onBeforeCompile=s=>{
    s.uniforms.uSnow=uSnow;s.uniforms.uT=uT;
    s.vertexShader='uniform float uT;varying vec3 vWN;varying vec3 vWP;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
mat3 mW=mat3(modelMatrix);vec3 ip=modelMatrix[3].xyz;
#ifdef USE_INSTANCING
mW=mW*mat3(instanceMatrix);ip+=instanceMatrix[3].xyz;
#endif
vWN=mW*objectNormal;vWP=ip+position;`+(x.wind?`
float iz=0.;
#ifdef USE_INSTANCING
iz=instanceMatrix[3].z;
#endif
float sw=sin(uT*1.7+ip.x*.7+iz*.5)+.5*sin(uT*3.9+position.x*2.+iz);transformed.xz+=vec2(sw,sw*.6)*${x.wind.toFixed(3)}*position.y;`:''));
    let f='uniform float uSnow;varying vec3 vWN;varying vec3 vWP;\n'+s.fragmentShader;
    if(x.leaf)f=f.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal=normalize(vNormal);');
    if(x.snow)f=f.replace('#include <map_fragment>',`#include <map_fragment>
float sn=smoothstep(${x.snow[0].toFixed(2)},${x.snow[1].toFixed(2)},normalize(vWN).y+diffuseColor.g*.4-.1)*uSnow;`).replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,vec3(.66,.71,.79),sn);');
    s.fragmentShader=f;
  };
  const key=JSON.stringify(x);m.customProgramCacheKey=()=>'echt'+key;return m;
}
const nS=v=>new T3.Vector2(v,v);
const barkMat=pbr({...barkM,normalScale:nS(1.3)},{snow:[.45,.8]}),rockMat=pbr({...rockM,vertexColors:true,normalScale:nS(1.1),roughness:.88},{snow:[.35,.75]}),cutMat=pbr({...cutM,roughness:.8},{snow:[.7,1.2]}),nestMat=pbr({...nestM}),featMat=pbr({...featM,roughness:.8});
const plain=(c,o,x)=>pbr(Object.assign({color:c},o),x);

/* ---------- Formen ---------- */
const mesh=(g,m,p,r,s)=>{const o=new T3.Mesh(g,m);if(p)o.position.set(...p);if(r)o.rotation.set(...r);if(s)Array.isArray(s)?o.scale.set(...s):o.scale.setScalar(s);o.castShadow=o.receiveShadow=true;return o;};
const grp=(...a)=>{const g=new T3.Group();a.forEach(o=>o&&g.add(o));return g;};
function warp(g,fn){const p=g.attributes.position,v=new T3.Vector3();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);fn(v,i);p.setXYZ(i,v.x,v.y,v.z);}g.computeVertexNormals();return g;}
function weldN(g){const p=g.attributes.position,n=g.attributes.normal,m={};for(let i=0;i<p.count;i++){const k=[p.getX(i),p.getY(i),p.getZ(i)].map(q=>Math.round(q*2e3)).join();const a=m[k]||(m[k]=[0,0,0]);a[0]+=n.getX(i);a[1]+=n.getY(i);a[2]+=n.getZ(i);}
  for(let i=0;i<p.count;i++){const a=m[[p.getX(i),p.getY(i),p.getZ(i)].map(q=>Math.round(q*2e3)).join()],l=Math.hypot(...a)||1;n.setXYZ(i,a[0]/l,a[1]/l,a[2]/l);}return g;}
function rockG(seed,sx,sy,sz,moss,det){ // Fels mit Kanten und Moos
  const g=new T3.IcosahedronGeometry(1,det||9);warp(g,v=>{const n=fb3(v.x*1.3+seed*7,v.y*1.3+20,v.z*1.3+30),e=Math.abs(n3(v.x*1.7+seed,v.y*1.7+9,v.z*1.7+50)-.5);const r=.72+n*.62-e*.42+fb3(v.x*5+seed,v.y*5,v.z*5+9)*.1;v.multiplyScalar(r);v.x*=sx;v.y=v.y*sy;v.z*=sz;if(v.y<-.25*sy)v.y=-.25*sy;});weldN(g);
  const p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv,c=new Float32Array(p.count*3);
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);uv.setXY(i,(x+z*.8)*.55,(y+z*.35)*.55);const m=clamp((n.getY(i)-.45)*2.2+(fb3(x*2+seed,y*2,z*2)-.5)*2.5+((moss??1)-1)*.6,0,1)*Math.min(1,moss??1),a=.62+.38*clamp((y+.2*sy)/(.7*sy),0,1);c[i*3]=lerp(1,.42,m)*a;c[i*3+1]=lerp(1,.62,m)*a;c[i*3+2]=lerp(1,.16,m)*a;}
  g.setAttribute('color',new T3.BufferAttribute(c,3));return g;
}
function logG(r0,r1,h,seed,rep,bump,open){const g=new T3.CylinderGeometry(r1,r0,h,22,Math.max(4,Math.round(h*3)),open!==false);
  warp(g,v=>{const a=Math.atan2(v.z,v.x),t=v.y/h+.5,k=1+(vn(a/TAU*7+7,v.y*1.3+seed*3+40,7,seed+5)-.5)*(bump??.18)*2;v.x*=k;v.z*=k;});weldN(g);const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*Math.max(1,Math.round(r0*4)),uv.getY(i)*h*(rep||.55));return g;}
function lathe(pts,n){return new T3.LatheGeometry(pts.map(p=>new T3.Vector2(...p)),n||28);}

/* ---------- Blaetter: Karten mit gemalten Zweigen ---------- */
function cardTex(n,fn){const k=document.createElement('canvas');k.width=k.height=n;const g=k.getContext('2d');fn(g,n);
  // Randfarbe ausdehnen, damit keine hellen Saeume entstehen
  const d=g.getImageData(0,0,n,n),b=d.data;let r=0,q=0,s=0,c=0;for(let i=0;i<b.length;i+=4)if(b[i+3]>200){r+=b[i];q+=b[i+1];s+=b[i+2];c++;}for(let i=0;i<b.length;i+=4)if(b[i+3]<40){b[i]=r/c;b[i+1]=q/c;b[i+2]=s/c;b[i+3]=1;}g.putImageData(d,0,0);
  const t=new T3.CanvasTexture(k);t.colorSpace=T3.SRGBColorSpace;t.anisotropy=4;return t;}
const leafT=cardTex(512,(g,n)=>{g.translate(n/2,n/2);g.strokeStyle='#6d5c48';g.lineWidth=5;for(let i=0;i<9;i++){const a=i/9*TAU+hash(i);g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(Math.cos(a+.3)*n*.2,Math.sin(a+.3)*n*.2,Math.cos(a)*n*.4,Math.sin(a)*n*.4);g.stroke();}
  for(let i=0;i<230;i++){const a=hash(i)*TAU,r=Math.sqrt(hash(i+300))*n*.43,l=n*(.045+hash(i+600)*.03),v=105+hash(i+900)*135+(i/230-.5)*50;g.save();g.translate(Math.cos(a)*r,Math.sin(a)*r);g.rotate(a+(hash(i+50)-.5)*2.4);g.fillStyle='rgb('+[v*(.93+hash(i+20)*.12),v,v*.86].map(x=>clamp(x,0,255)|0)+')';g.beginPath();g.moveTo(-l,0);g.quadraticCurveTo(-l*.1,-l*.75,l,0);g.quadraticCurveTo(-l*.1,l*.75,-l,0);g.fill();g.strokeStyle='rgba(60,60,40,.35)';g.lineWidth=1.4;g.beginPath();g.moveTo(-l,0);g.lineTo(l*.9,0);g.stroke();g.restore();}});
const pineT=cardTex(512,(g,n)=>{const br=(x,y,a,l,d)=>{const ex=x+Math.cos(a)*l,ey=y+Math.sin(a)*l;g.strokeStyle='#7b6248';g.lineWidth=d?3:6;g.beginPath();g.moveTo(x,y);g.lineTo(ex,ey);g.stroke();const m=l/3.2|0;for(let i=0;i<m;i++){const t=i/m,px=lerp(x,ex,t),py=lerp(y,ey,t),L=(d?26:30)*(1-t*.35);for(const s of [-1,1]){const v=100+hash(i*7+s+l)*125,q=a+s*(.75+hash(i+s*3)*.35);g.strokeStyle='rgb('+[v*.92|0,v|0,v*.88|0]+')';g.lineWidth=2.6;g.beginPath();g.moveTo(px,py);g.lineTo(px+Math.cos(q)*L,py+Math.sin(q)*L);g.stroke();}}
    if(!d)for(let i=0;i<9;i++){const t=.08+i*.1;for(const s of [-1,1])br(lerp(x,ex,t),lerp(y,ey,t),a+s*.72,l*(.46-t*.33),1);}};br(n/2,n*.99,-Math.PI/2,n*.9,0);});
const fernT=cardTex(256,(g,n)=>{g.strokeStyle='#8a9a55';g.lineWidth=4;g.beginPath();g.moveTo(n/2,n);g.lineTo(n/2,6);g.stroke();for(let i=0;i<30;i++){const t=i/30,y=n-6-t*(n-16),l=Math.sin(Math.pow(1-t,.8)*Math.PI*.86+.1)*n*.45;for(const s of [-1,1]){const v=120+hash(i+s)*110;g.fillStyle='rgb('+[v*.85|0,v|0,v*.55|0]+')';g.beginPath();g.moveTo(n/2,y+4);g.quadraticCurveTo(n/2+s*l*.6,y-9,n/2+s*l,y-12);g.quadraticCurveTo(n/2+s*l*.5,y+7,n/2,y+7);g.fill();}}});
const card=(t,wind,snow)=>pbr({map:t,alphaTest:t===pineT?.24:.36,side:T3.DoubleSide,roughness:.75,vertexColors:true},{leaf:1,wind,snow});
const leafMat=card(leafT,.012,[.25,.9]),pineMat=card(pineT,.006,[.15,.85]),fernMat=card(fernT,.05,[.3,1]),ivyMat=card(leafT,0,[.25,.9]);
function cards(list){ // [Mitte, Richtung hoch, Richtung rechts, halbe Breite, halbe Hoehe, Normale, Helligkeit]
  const P=[],N=[],U=[],C2=[],I=[];list.forEach(([c,u,r,w,h,n,l],k)=>{for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]){P.push(c.x+r.x*a*w+u.x*b*h,c.y+r.y*a*w+u.y*b*h,c.z+r.z*a*w+u.z*b*h);N.push(n.x,n.y,n.z);U.push((a+1)/2,(b+1)/2);C2.push(l,l,l);}const o=k*4;I.push(o,o+1,o+2,o,o+2,o+3);});
  const g=new T3.BufferGeometry(),f=(n,a,s)=>g.setAttribute(n,new T3.Float32BufferAttribute(a,s));f('position',P,3);f('normal',N,3);f('uv',U,2);f('color',C2,3);g.setIndex(I);return g;}
const rv=k=>new T3.Vector3(hash(k)-.5,hash(k+1000)-.5,hash(k+2000)-.5).normalize();
function crown(n,cy,rx,ry,s,seed){const L=[];for(let i=0;i<n;i++){const d=rv(i*3+seed),r=.55+hash(i+seed*2)*.45,c=new T3.Vector3(d.x*rx*r,cy+d.y*ry*r,d.z*rx*r),u=rv(i+seed+500),q=new T3.Vector3().crossVectors(u,rv(i+seed+700)).normalize(),m=new T3.Vector3(d.x,d.y*.8+.35,d.z).normalize(),k=s*(.75+hash(i+9)*.5);L.push([c,u,q,k,k,m,(.42+.58*r)*(.72+.28*clamp(d.y+.6,0,1))]);}return cards(L);}
function fir(h,seed){const L=[];for(let y=.16;y<.985;y+=.045){const n=Math.round(lerp(10,4,y)),len=lerp(.36,.045,Math.pow(y,.85))*h;for(let i=0;i<n;i++){const a=i/n*TAU+y*31+seed+hash(i+y*90)*.5,dr=lerp(-.42,.25,y),u=new T3.Vector3(Math.cos(a)*Math.cos(dr),Math.sin(dr),Math.sin(a)*Math.cos(dr)),r=new T3.Vector3(-Math.sin(a),.12*(hash(i+3)-.5),Math.cos(a)),c=u.clone().multiplyScalar(len*.5);c.y+=y*h;L.push([c,u,r,len*.42,len*.5,new T3.Vector3(Math.cos(a)*.7,.75,Math.sin(a)*.7).normalize(),.55+.45*hash(i*5+y*70)]);}}return cards(L);}

/* ---------- Landschaft in Abschnitten ---------- */
const CH=40,SEG=6,chunks=[];
const grassG=(()=>{const P=[],N=[],C2=[],I=[];for(let b=0;b<11;b++){const a=hash(b)*TAU,r=hash(b+20)*.2,h=.24+hash(b+40)*.34,l=.05+hash(b+60)*.2,w=.013+hash(b+80)*.012,x=Math.cos(a)*r,z=Math.sin(a)*r,dx=Math.cos(a+1),dz=Math.sin(a+1),o=P.length/3;for(const [t,s] of [[0,1],[0,-1],[.55,.8],[.55,-.8],[1,0]]){P.push(x-Math.sin(a+1)*w*s+dx*l*t*t,h*t*(1-.15*t),z+Math.cos(a+1)*w*s+dz*l*t*t);N.push(dx*.35*t,1,dz*.35*t);const k=.3+.7*t;C2.push(k,k,k*.9);}I.push(o,o+1,o+2,o+1,o+3,o+2,o+2,o+3,o+4);}
  const g=new T3.BufferGeometry(),f=(n,a)=>g.setAttribute(n,new T3.Float32BufferAttribute(a,3));f('position',P);f('normal',N);f('color',C2);g.setIndex(I);return g;})();
const grassMat=pbr({vertexColors:true,side:T3.DoubleSide,roughness:.8},{leaf:1,wind:.12,snow:[.55,1.3]});
const trunkG=logG(.34,.12,7,3,.4,.2),firTG=logG(.26,.03,1,5,3.2,.12),crownG=[crown(120,0,2.6,2.1,.95,11),crown(120,0,2.3,2.6,.9,77)],firG=[fir(1,1),fir(1,8)];
const bushG=crown(46,.45,.85,.5,.5,31),fernG=cards([...Array(9)].map((_,i)=>{const a=i/9*TAU+hash(i),u=new T3.Vector3(Math.cos(a)*.75,.66,Math.sin(a)*.75).normalize();return[u.clone().multiplyScalar(.42),u,new T3.Vector3(-Math.sin(a),0,Math.cos(a)),.17,.42,new T3.Vector3(Math.cos(a)*.4,.9,Math.sin(a)*.4).normalize(),.8+hash(i+4)*.2];}));
const stoneG=rockG(5,.5,.38,.45,.5,4),flowG=(()=>{const g=new T3.SphereGeometry(.028,6,4);return g;})();
const shroomG=(()=>lathe([[0,.0],[.018,0],[.014,.09],[.06,.085],[.055,.115],[0,.135]],10))();
const matsShared={flow:plain('#ffffff',{roughness:.6}),shroom:plain('#a5673a',{roughness:.6})};
const m4=new T3.Matrix4(),qq=new T3.Quaternion(),ee=new T3.Euler(),vv=new T3.Vector3(),ss=new T3.Vector3();
const mat=(x,y,z,rx,ry,rz,sx,sy,sz)=>new T3.Matrix4().compose(vv.set(x,y,z),qq.setFromEuler(ee.set(rx,ry,rz)),ss.set(sx,sy,sz));
const variant=[0,1].map(vr=>{
  const S=vr*5000+17,o={};const L=k=>o[k]||(o[k]=[]);let k=S;const r=()=>hash(k++*1.37);
  for(let i=0;i<1150;i++){const s=r()<.5?-1:1,d=Math.pow(r(),1.7),x=s*(3.65+d*13+r()*.3),z=-r()*CH,h=.75+r()*.75;L('grass').push(mat(x,-.02,z,0,r()*7,0,h*1.15,h*(d<.05?.7:1),h*1.15));}
  const trees=[];for(let i=0;i<46;i++){const s=i%2?1:-1,near=i<13,x=s*(near?6.3+r()*3.4:10+Math.pow(r(),.8)*30),z=-(near?(i+.5)/13*CH:r()*CH);if(trees.some(t=>Math.hypot(t[0]-x,t[1]-z)<2.3))continue;trees.push([x,z]);
    if(r()<.45){const h=.85+r()*.6,ry=r()*7,lx=(r()-.5)*.08,lz=(r()-.5)*.08;L('trunk').push(mat(x,3.4*h,z,lx,ry,lz,h,h,h));const q=vr^(i&1);L('crown'+q).push(mat(x,7.1*h,z,0,ry,0,h*1.1,h*1.1,h*1.1));L('crown'+(1-q)).push(mat(x+(r()-.5)*2.4*h,5.7*h,z+(r()-.5)*2.4*h,0,ry+2,0,h*.75,h*.7,h*.75));}
    else{const h=7+r()*8,ry=r()*7;L('firT').push(mat(x,h*.48,z,0,ry,0,h*.09,h*.96,h*.09));L('fir'+(i&1)).push(mat(x,0,z,0,ry,0,h,h,h));}}
  for(let i=0;i<15;i++){const s=r()<.5?-1:1;L('bush').push(mat(s*(4.9+r()*7),-.05,-r()*CH,0,r()*7,0,.7+r()*.8,.6+r()*.7,.7+r()*.8));}
  for(let i=0;i<46;i++){const s=r()<.5?-1:1,h=.8+r()*.9;L('fern').push(mat(s*(4+Math.pow(r(),1.5)*9),0,-r()*CH,0,r()*7,0,h,h,h));}
  for(let i=0;i<20;i++){const s=r()<.5?-1:1,h=.25+Math.pow(r(),2)*1.5;L('stone').push(mat(s*(3.7+h*.5+r()*5),.05*h,-r()*CH,r()*.3,r()*7,0,h,h,h));}
  for(let i=0;i<60;i++){const s=r()<.5?-1:1,h=1+r()*.7,x=s*(3.8+r()*5),z=-r()*CH,y=.3+r()*.2;for(let j=0;j<3;j++)L('flow').push(mat(x+r()*.12,y+r()*.05,z+r()*.12,0,0,0,h,h*.6,h));}
  for(let i=0;i<14;i++){const s=r()<.5?-1:1,h=1+r()*1.6;L('shroom').push(mat(s*(3.7+r()*2.4),0,-r()*CH,0,0,(r()-.5)*.3,h,h,h));}
  return o;
});
const KIND={grass:[grassG,grassMat,0],trunk:[trunkG,barkMat,1],crown0:[crownG[0],leafMat,1],crown1:[crownG[1],leafMat,1],firT:[firTG,barkMat,1],fir0:[firG[0],pineMat,1],fir1:[firG[1],pineMat,1],bush:[bushG,leafMat,1],fern:[fernG,fernMat,1],stone:[stoneG,rockMat,1],flow:[flowG,matsShared.flow,0],shroom:[shroomG,matsShared.shroom,1]};
const attr=variant.map(o=>{const q={};for(const k in o){const a=new Float32Array(o[k].length*16);o[k].forEach((m,i)=>m.toArray(a,i*16));q[k]=new T3.InstancedBufferAttribute(a,16);}return q;});
for(let i=0;i<SEG;i++)chunks.push([0,1].map(v=>{const g=new T3.Group();for(const k in attr[v]){const [ge,ma,sh]=KIND[k],im=new T3.InstancedMesh(ge,ma,0);im.instanceMatrix=attr[v][k];im.count=attr[v][k].count;im.frustumCulled=false;im.receiveShadow=true;im.userData.sh=sh;im.name=k;g.add(im);}scene.add(g);return g;}));
// Boden
const LEN=260;
function plane(w,y,m,tw,sx){const g=new T3.PlaneGeometry(w,LEN,sx||1,1);g.rotateX(-Math.PI/2);const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*w/tw,uv.getY(i)*LEN/tw);const o=new T3.Mesh(g,m);o.position.set(0,y,-60);o.receiveShadow=true;o.frustumCulled=false;scene.add(o);return o;}
const groundMat=pbr({...mossM,normalScale:nS(1.2)},{snow:[.1,.5]}),pathMat=pbr({...pathM,normalScale:nS(1.4),roughness:.95,transparent:true,polygonOffset:true,polygonOffsetFactor:-1,depthWrite:false},{snow:[.78,1.06]});
plane(150,0,groundMat,5);const TW=6;
const wayO=plane(8.2,.012,pathMat,TW,1);
// weicher, unregelmaessiger Wegrand
const edgeT=(()=>{const w=128,h=256,k=document.createElement('canvas');k.width=w;k.height=h;const g=k.getContext('2d'),d=g.createImageData(w,h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const e=Math.min(x,w-1-x)/w,s=x<w/2?0:9,n=fbm(e*2+.1,y/h,8,200+s,4)-.5,a=clamp((e-.045+n*.12)*22,0,1),i=(y*w+x)*4;d.data[i]=d.data[i+1]=d.data[i+2]=a*255;d.data[i+3]=255;}g.putImageData(d,0,0);const t=new T3.CanvasTexture(k);t.wrapT=T3.RepeatWrapping;t.channel=1;return t;})();
{const g=wayO.geometry,p=g.attributes.position,a=new Float32Array(p.count*2);for(let i=0;i<p.count;i++){a[i*2]=p.getX(i)/8.2+.5;a[i*2+1]=-p.getZ(i)/12;}g.setAttribute('uv1',new T3.BufferAttribute(a,2));pathMat.alphaMap=edgeT;}

/* ---------- Fuchs mit Fell ---------- */
const dec=(s,A2)=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new A2(u.buffer);};
const FS=.0172,fox=new T3.Group(),foxIn=new T3.Group();scene.add(fox);fox.add(foxIn);
const pI=dec(M.pos,Int16Array),fPos=new Float32Array(pI.length);for(let i=0;i<pI.length;i++)fPos[i]=pI[i]/300;
const baseG=new T3.BufferGeometry();baseG.setAttribute('position',new T3.BufferAttribute(fPos,3));baseG.setIndex(new T3.BufferAttribute(dec(M.idx,Uint16Array),1));baseG.computeVertexNormals();
const sw=dec(M.sw,Uint8Array),swf=new Float32Array(sw.length);for(let i=0;i<sw.length;i+=4){const t=sw[i]+sw[i+1]+sw[i+2]+sw[i+3];for(let j=0;j<4;j++)swf[i+j]=sw[i+j]/t;}
baseG.setAttribute('skinIndex',new T3.BufferAttribute(new Uint16Array(dec(M.si,Uint8Array)),4));baseG.setAttribute('skinWeight',new T3.BufferAttribute(swf,4));
baseG.setAttribute('mask',new T3.BufferAttribute(dec(M.col,Uint8Array),4,true));const furL=dec(M.fur,Uint8Array),furF=new Float32Array(furL.length);for(let i=0;i<furL.length;i++)furF[i]=furL[i]/20;baseG.setAttribute('fur',new T3.BufferAttribute(furF,1));
const nodes=M.bones.map(b=>{if(!b)return null;const o=new T3.Bone();o.name=b.n;if(b.t)o.position.set(...b.t);if(b.r)o.quaternion.set(...b.r);return o;});
M.bones.forEach((b,i)=>b&&b.c.forEach(c=>nodes[i].add(nodes[c])));
const ib=dec(M.ibm,Float32Array),skel=new T3.Skeleton(M.joints.map(i=>nodes[i]),M.joints.map((_,i)=>new T3.Matrix4().fromArray(ib,i*16)));
foxIn.add(nodes[2]);foxIn.scale.setScalar(FS);foxIn.rotation.y=Math.PI;
const noise3=(()=>{const n=32,d=new Uint8Array(n*n*n);for(let i=0;i<d.length;i++)d[i]=(PR[(i*7+13)&65535]*255)|0;const t=new T3.Data3DTexture(d,n,n,n);t.format=T3.RedFormat;t.minFilter=t.magFilter=T3.LinearFilter;t.wrapS=t.wrapT=t.wrapR=T3.RepeatWrapping;t.unpackAlignment=1;t.needsUpdate=true;return t;})();
const cF={value:CL('#fff')},cW={value:CL('#fff')},cD={value:CL('#fff')},uN={value:noise3},uV={value:new T3.Vector3()};
function furMat(shell){
  const m=new T3.MeshStandardMaterial({roughness:.82,metalness:0,envMapIntensity:.9});
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,{cF,cW,cD,uN,uV});
    s.vertexShader='attribute vec4 mask;attribute float fur;'+(shell?'attribute float shell;':'')+'uniform vec3 uV;varying vec4 vMask;varying vec3 vB;varying float vH;varying float vFur;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
vMask=mask;vB=position;vFur=fur;vH=${shell?'shell':'0.'};
${shell?'vec3 fd=normalize(normal+vec3(0.,-.42,-.95)*shell*.9+uV*shell*shell);transformed+=fd*fur*shell;':''}`);
    s.fragmentShader='uniform vec3 cF,cW,cD;uniform highp sampler3D uN;varying vec4 vMask;varying vec3 vB;varying float vH;varying float vFur;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
float st=texture(uN,vB*.052).r;float cl=texture(uN,vB*.0135+.3).r;float tone=texture(uN,vB*.006+.6).r;
${shell?'float th=.24+vH*vH*.5;if(st*.72+cl*.28<th)discard;if(vFur<.25)discard;':''}
vec4 mk=vMask;float sh=(cl-.5)*.5;mk.x=smoothstep(.3+sh*.6,.7+sh*.6,mk.x);float wd=smoothstep(.35,.65,vMask.y+sh);
float dk=smoothstep(.3,.7,vMask.z+sh*.8);vec3 fc=mix(cF*(.78+tone*.5),cW,wd);fc=mix(fc,cD,dk);
float back=smoothstep(38.,62.,vB.y)*(1.-wd)*(1.-smoothstep(20.,50.,vB.z))*smoothstep(-40.,-10.,vB.z);fc=mix(fc,fc*vec3(.7,.58,.5),back*.65*(.5+st));
fc=mix(fc,vec3(.012),smoothstep(.4,.7,vMask.w));fc*=mix(.34,1.18,${shell?'vH':'.25'})*(.82+st*.36);diffuseColor.rgb=fc;`);
  };m.customProgramCacheKey=()=>'fell'+shell;return m;
}
const bodyM=furMat(false),shellM=furMat(true),NS=mobileLow?10:14;
const foxB=new T3.SkinnedMesh(baseG,bodyM);foxB.castShadow=foxB.receiveShadow=true;foxB.frustumCulled=false;
const sG=new T3.InstancedBufferGeometry();for(const k in baseG.attributes)sG.setAttribute(k,baseG.attributes[k]);sG.setIndex(baseG.index);sG.instanceCount=NS;
{const a=new Float32Array(NS);for(let i=0;i<NS;i++)a[i]=(i+1)/NS;sG.setAttribute('shell',new T3.InstancedBufferAttribute(a,1));}
const foxS=new T3.SkinnedMesh(sG,shellM);foxS.receiveShadow=true;foxS.frustumCulled=false;
foxIn.add(foxB,foxS);foxB.bind(skel,new T3.Matrix4());foxS.bind(skel,new T3.Matrix4());
// Glanzaugen am Kopf
{const hb=nodes.find(n=>n&&n.name==='b_Head_05'),ji=M.joints.findIndex(i=>nodes[i]===hb),inv=new T3.Matrix4().fromArray(ib,ji*16);
 const em=new T3.MeshStandardMaterial({color:'#b06a18',roughness:.08,metalness:.1}),pu=new T3.MeshStandardMaterial({color:'#050302',roughness:.05});
 const put=(r,m,x,y,z)=>{const o=new T3.Mesh(new T3.SphereGeometry(r,18,14),m);o.position.set(x,y,z).applyMatrix4(inv);hb.add(o);};
 const gl=new T3.MeshBasicMaterial({color:'#fff6e8'});
 for(const s of [-1,1]){const x=7.5,y=62,z=54;put(2.25,pu,s*x,y,z);put(2,em,s*(x+.33),y+.05,z+.4);put(1.5,pu,s*(x+.75),y+.08,z+.85);put(.42,gl,s*(x+1.55),y+.95,z+1.7);}}
const mixer=new T3.AnimationMixer(foxIn),act={};
for(const a of M.anim){const tr=a.ch.map(c=>{const n=M.bones[c.b].n,t=dec(c.t,Float32Array);if(c.p==='r'){const v=dec(c.v,Int16Array),f=new Float32Array(v.length);for(let i=0;i<v.length;i++)f[i]=v[i]/32767;return new T3.QuaternionKeyframeTrack(n+'.quaternion',t,f);}return new T3.VectorKeyframeTrack(n+'.position',t,dec(c.v,Float32Array));});act[a.n]=mixer.clipAction(new T3.AnimationClip(a.n,-1,tr));act[a.n].play();act[a.n].setEffectiveWeight(0);}
const RUN=act.Run.getClip().duration;let wRun=0;
const SK={rot:['#c4702c','#e6dccb','#241812'],polar:['#cdd3d8','#eef0f2','#a7adb5'],silber:['#33373c','#b9bec3','#0f1012'],wald:['#5c7430','#d5d8b0','#1d2611'],nacht:['#2d2759','#8d86c4','#0d0a1e'],gold:['#cf9226','#f3e2b8','#5a3a0c']};
let skinId='';

/* ---------- Hindernisse ---------- */
const redMat=plain('#a3170f',{roughness:.28}),creamMat=plain('#d9cdb4',{roughness:.7}),greyMat=plain('#8f8574'),quillMat=plain('#ffffff',{vertexColors:true,roughness:.6}),snoutMat=plain('#7a5b40'),blackMat=plain('#080605',{roughness:.15}),eyeMat=plain('#e08a10',{roughness:.08}),beakMat=plain('#3a332b',{roughness:.4}),mudMat=pbr({map:pathM.map,normalMap:pathM.normalMap,color:'#8a7a6a',roughness:.55,transparent:true,depthWrite:false});
const waterMat=new T3.MeshStandardMaterial({color:'#1b4c50',roughness:.07,metalness:.15,normalMap:waterN,normalScale:nS(.38),transparent:true,opacity:.95,envMapIntensity:.75});
const mossPad=(x,y,z,sx,sz,s)=>mesh(rockG(s,1,.4,1,2.2,5),rockMat,[x,y,z],0,[sx,.22,sz]);
const ivy=(n,w,seed)=>{const L=[];for(let i=0;i<n;i++){const x=(hash(i+seed)-.5)*w,d=hash(i*2+seed)*.42,u=rv(i+seed),r=new T3.Vector3().crossVectors(u,rv(i+seed+60)).normalize(),s=.17+hash(i+8)*.14;L.push([new T3.Vector3(x,.22-d,(hash(i+77+seed)-.5)*.5),u,r,s,s,new T3.Vector3(0,.5,.85).normalize(),.5+hash(i+5)*.5]);}return cards(L);};
const quills=(()=>{const P=[],N=[],C2=[];for(let i=0;i<620;i++){const a=hash(i+3)*TAU,h=hash(i+903),y=h*.95-.08,r=Math.sqrt(Math.max(0,1-y*y)),d=new T3.Vector3(Math.cos(a)*r,y,Math.sin(a)*r);if(d.z>.62&&d.y<.62)continue;const b=new T3.Vector3(d.x*.36,.32+d.y*.33,d.z*.5-.05),t=d.clone().add(new T3.Vector3((hash(i)-.5)*.5,.15,-.45)).normalize(),e=b.clone().addScaledVector(t,.17+hash(i+5)*.07),s=new T3.Vector3().crossVectors(t,rv(i)).normalize().multiplyScalar(.0085),q=new T3.Vector3().crossVectors(t,s).normalize().multiplyScalar(.0085);
  for(const [u,v] of [[s,q],[q,s.clone().negate()],[s.clone().negate(),q.clone().negate()],[q.clone().negate(),s]]){for(const [p,c] of [[b.clone().add(u),.1],[b.clone().add(v),.1],[e,.62]]){P.push(p.x,p.y,p.z);N.push(d.x,d.y,d.z);C2.push(c,c*.84,c*.64);}}}
  const g=new T3.BufferGeometry(),f=(n,a)=>g.setAttribute(n,new T3.Float32BufferAttribute(a,3));f('position',P);f('normal',N);f('color',C2);return g;})();
quillMat.side=T3.DoubleSide;
const strip=(w,z,seed,n)=>{const s=n||90,P=[],U=[],N=[],I=[];for(let i=0;i<=s;i++){const x=(i/s-.5)*w;for(const d of [-1,1]){P.push(x,0,d*(z+(fbm(i/s,.3+d*.2,12,seed+d,4)-.5)*1.5));U.push(x/6,d*z/6);N.push(0,1,0);}if(i<s){const o=i*2;I.push(o,o+1,o+2,o+1,o+3,o+2);}}const g=new T3.BufferGeometry();g.setAttribute('position',new T3.Float32BufferAttribute(P,3));g.setAttribute('normal',new T3.Float32BufferAttribute(N,3));g.setAttribute('uv',new T3.Float32BufferAttribute(U,2));g.setIndex(I);return g;};
const wingG=(()=>{const s=new T3.Shape();s.moveTo(0,.12);s.quadraticCurveTo(.5,.34,1.05,.12);for(let i=0;i<7;i++){const x=1.08-i*.15;s.lineTo(x,-.12-i*.045-.06);s.lineTo(x-.06,-.05-i*.045);}s.lineTo(0,-.32);const g=new T3.ShapeGeometry(s,8);g.rotateX(-Math.PI/2+.25);return g;})();
const wingMat=pbr({...featM,side:T3.DoubleSide,roughness:.8});
const MK={
 stumpf(){const g=logG(.66,.56,.8,7,.6,.16);warp(g,v=>{if(v.y<-.1){const a=Math.atan2(v.z,v.x),k=1+Math.pow((-.1-v.y)/.3,2)*(.25+.35*Math.max(0,Math.sin(a*5+1)));v.x*=k;v.z*=k;}});weldN(g);const t=new T3.CircleGeometry(.56,30);warp(t,v=>{const a=Math.atan2(v.y,v.x);const k=1+(vn(-a/TAU*7+7,.8*.65*1+41,7,12)-.5)*.2;v.x*=k;v.y*=k;});t.rotateX(-Math.PI/2);return grp(mesh(g,barkMat,[0,.4,0]),mesh(t,cutMat,[0,.795,0]),mossPad(-.42,.42,.36,.24,.2,3),mesh(shroomG,matsShared.shroom,[.6,.1,.45],0,1.7),mesh(shroomG,matsShared.shroom,[.72,.04,.36],0,1.3));},
 stein(){return grp(mesh(rockG(2,.95,1.02,.85,1),rockMat,[0,.12,0]),mesh(rockG(8,.42,.4,.4,.6,5),rockMat,[.62,.05,.42]));},
 fels(){return grp(mesh(rockG(4,1.02,1.75,.95,.9,12),rockMat,[0,.42,0]),mesh(rockG(9,.86,1.35,.85,1.1,11),rockMat,[.06,1.62,-.05],[0,1,.1]),mesh(rockG(12,.5,.45,.45,.8,5),rockMat,[-.72,.08,.6]),mesh(fernG,fernMat,[.6,.0,.75],0,.7));},
 stapel(){const g=grp();const L=logG(.31,.3,1.5,9,.5,.1);[[-.64,.3],[0,.3],[.64,.3],[-.32,.85],[.32,.85]].forEach(([x,y],i)=>{const z=(hash(i+3)-.5)*.16;g.add(mesh(L,barkMat,[x,y,z],[Math.PI/2,i*1.3,0]));const c=new T3.CircleGeometry(.3,22);g.add(mesh(c,cutMat,[x,y,z+.75],[0,0,i*2]));});return g;},
 stamm(){const g=grp(mesh(logG(.44,.38,7.8,14,.5,.2),barkMat,[0,.36,0],[0,0,Math.PI/2]),mesh(new T3.CircleGeometry(.42,24),cutMat,[3.9,.36,0],[0,Math.PI/2,0]),mesh(new T3.CircleGeometry(.38,24),cutMat,[-3.9,.36,0],[0,-Math.PI/2,0]),mesh(logG(.1,.05,.7,2,1),barkMat,[1.7,.85,.1],[.4,0,-.5]));for(const [x,s] of [[-2.7,1],[-1.3,2],[.4,3],[2.6,4]])g.add(mossPad(x,.7,.05,.5+hash(s)*.4,.26,s+20));for(let i=0;i<6;i++)g.add(mesh(shroomG,matsShared.shroom,[-3+i*.13+hash(i)*.1,.62+hash(i+4)*.1,.3],[.5,0,0],1+hash(i)*.8));return g;},
 ast(){const g=grp(mesh(logG(.5,.36,8,21,.4,.2),barkMat,[-4.2,3.8,0],[0,0,.05]),mesh(logG(.46,.32,8,25,.4,.2),barkMat,[4.25,3.8,-.1],[0,1,-.05]),mesh(logG(.25,.2,8.8,27,.5,.25),barkMat,[0,1.42,0],[0,0,Math.PI/2+.02]),mesh(ivy(90,7.4,5),ivyMat,[0,1.42,0]),mesh(crownG[0],leafMat,[-4.3,8.4,0],0,1),mesh(crownG[1],leafMat,[4.4,8.4,0],0,1));for(const x of [-2.2,.3,2.3])g.add(mossPad(x,1.58,0,.6,.2,x*3+30));return g;},
 bach(){const g=grp(mesh(strip(110,2.15,300),mudMat,[0,.022,0]),mesh(strip(110,1.75,320),waterMat,[0,.035,0]));g.children.forEach((o,i)=>{o.castShadow=false;o.renderOrder=2+i;});for(let i=0;i<34;i++){const s=i%2?1:-1,x=(hash(i+60)-.5)*22,k=.2+hash(i+90)*.5;g.add(mesh(stoneG,rockMat,[x,.02,s*(1.85+hash(i+7)*.45)],[0,i,0],Math.abs(x)<3.6?k*.35:k));}return g;},
 pilz(){const cap=lathe([[.0,1.02],[.2,1.0],[.45,.92],[.68,.77],[.83,.58],[.86,.5],[.8,.47]],40);cap.computeVertexNormals();const g=grp(mesh(cap,redMat),mesh(lathe([[.8,.48],[.5,.53],[.16,.56]],40),plain('#e6dcc4',{side:T3.DoubleSide})),mesh(lathe([[0,0],[.3,0],[.26,.1],[.17,.25],[.16,.58]],22),creamMat),mesh(lathe([[.17,.42],[.3,.36],[.31,.34],[.17,.38]],22),plain('#e8e0cc',{side:T3.DoubleSide})));
  for(let i=0;i<42;i++){const a=i*2.4,r=.1+Math.sqrt((i+.5)/42)*.72,y=1.03-Math.pow(r,2.4)*.72;g.add(mesh(stoneG,creamMat,[Math.cos(a)*r,y-.015,Math.sin(a)*r],[0,i,0],[.09+hash(i)*.07,.07,.09+hash(i+5)*.07]));}return g;},
 igel(){const g=grp(mesh(new T3.SphereGeometry(1,20,14),plain('#3a2c20'),[0,.32,-.05],0,[.36,.32,.5]),mesh(quills,quillMat),mesh(new T3.SphereGeometry(1,16,12),snoutMat,[0,.24,.42],0,[.19,.17,.2]),mesh(new T3.ConeGeometry(.12,.3,14),snoutMat,[0,.22,.62],[Math.PI/2,0,0]),mesh(new T3.SphereGeometry(.035,10,8),blackMat,[0,.23,.78]));for(const s of [-1,1])g.add(mesh(new T3.SphereGeometry(.028,10,8),blackMat,[s*.1,.31,.58]),mesh(new T3.SphereGeometry(.06,10,8),snoutMat,[s*.16,.39,.44],0,[1,1,.4]),mesh(new T3.SphereGeometry(.07,8,6),snoutMat,[s*.18,.05,.3],0,[.8,.6,1.4]),mesh(new T3.SphereGeometry(.07,8,6),snoutMat,[s*.18,.05,-.3],0,[.8,.6,1.4]));return g;},
 korb(){const n=lathe([[0,.98],[.16,1.0],[.34,1.12],[.47,1.35],[.52,1.62],[.47,1.9],[.33,2.14],[.14,2.28],[0,2.31]],36);warp(n,v=>{const a=Math.atan2(v.z,v.x),k=1+(vn(a/TAU*6+6,v.y*4+20,6,7)-.5)*.16;v.x*=k;v.z*=k;});weldN(n);const g=grp(mesh(n,nestMat),mesh(new T3.CircleGeometry(.09,18),blackMat,[0,1.24,.475],[.35,0,0]),mesh(logG(.055,.04,9,2,.6,.3),barkMat,[0,6.7,0]),mesh(ivy(14,.8,40),ivyMat,[0,2.35,0]));g.userData.bees=[];for(let i=0;i<7;i++){const b=mesh(new T3.SphereGeometry(.028,8,6),plain(i%2?'#2a1a08':'#b8801a'),0,0,[1,1,1.7]);g.userData.bees.push(b);g.add(b);}return g;},
 eule(){const g=grp(mesh(lathe([[0,1.02],[.15,1.05],[.29,1.22],[.32,1.45],[.27,1.68],[.2,1.76]],26),featMat),mesh(new T3.SphereGeometry(.27,24,18),featMat,[0,1.86,.03],0,[1.05,.92,.95]),mesh(new T3.ConeGeometry(.045,.14,10),beakMat,[0,1.8,.31],[2.5,0,0]));for(const s of [-1,1]){g.add(mesh(new T3.SphereGeometry(.13,18,14),plain('#c9b593'),[s*.115,1.87,.2],[0,s*.25,0],[1,1.1,.5]),mesh(new T3.SphereGeometry(.062,16,12),eyeMat,[s*.115,1.88,.245]),mesh(new T3.SphereGeometry(.036,12,10),blackMat,[s*.118,1.88,.285]),mesh(new T3.ConeGeometry(.055,.19,8),featMat,[s*.17,2.12,.02],[0,0,-s*.35]));const w=mesh(wingG,wingMat);const h=grp(w);h.position.set(s*.22,1.62,0);h.scale.x=s;g.add(h);g.userData['w'+(s>0?0:1)]=h;}return g;}
};
const pool={};let used={};
function get(k){const p=pool[k]||(pool[k]=[]),i=used[k]=(used[k]||0)+1;let o=p[i-1];if(!o){o=grp(MK[k]());o.userData=o.children[0].userData;p.push(o);scene.add(o);}o.visible=true;o.rotation.set(0,0,0);o.scale.set(1,1,1);return o;}
// Muenzen, Extras, Staub
const coinG=(()=>{const g=lathe([[0,.035],[.2,.035],[.22,.02],[.27,.02],[.29,.055],[.335,.055],[.35,.03],[.35,-.03],[.335,-.055],[.29,-.055],[.27,-.02],[.22,-.02],[.2,-.035],[0,-.035]],36);g.rotateX(Math.PI/2);return g;})();
const coinI=new T3.InstancedMesh(coinG,new T3.MeshStandardMaterial({color:'#ffb52e',metalness:1,roughness:.24,envMapIntensity:1.9,emissive:'#6b3a00',emissiveIntensity:.35}),90);coinI.frustumCulled=false;coinI.castShadow=true;scene.add(coinI);
const ringG=new T3.TorusGeometry(.56,.055,12,40),discG=new T3.CircleGeometry(.54,36),ringM=new T3.MeshStandardMaterial({color:'#e8c47a',metalness:1,roughness:.2,envMapIntensity:1.5}),iconM={};
for(const k of ['mag','dbl','shd']){const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');const gr=g.createRadialGradient(50,40,5,64,64,72);gr.addColorStop(0,'#fff');gr.addColorStop(.25,A.PCOL[k]);gr.addColorStop(1,'#1a0f08');g.fillStyle=gr;g.fillRect(0,0,128,128);g.translate(64,64);g.scale(2.9,2.9);A.icon(g,k);const t=new T3.CanvasTexture(c);t.colorSpace=T3.SRGBColorSpace;iconM[k]=new T3.MeshStandardMaterial({map:t,roughness:.2,emissive:'#ffffff',emissiveMap:t,emissiveIntensity:.35,side:T3.DoubleSide});MK['p_'+k]=()=>grp(mesh(ringG,ringM),mesh(discG,iconM[k]));}
const shield=new T3.Mesh(new T3.SphereGeometry(1.45,40,28),new T3.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:uT},vertexShader:'varying vec3 n,v,p;void main(){vec4 q=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-q.xyz);p=position;gl_Position=projectionMatrix*q;}',fragmentShader:'varying vec3 n,v,p;uniform float t;void main(){float f=pow(1.-abs(dot(n,v)),2.6);float w=.5+.5*sin(p.y*9.-t*4.);gl_FragColor=vec4(mix(vec3(.35,.7,1.),vec3(1.),f*.6),f*.75+w*.05+.03);}'}));scene.add(shield);
function dots(n,size,add){const k=document.createElement('canvas');k.width=k.height=64;const g=k.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'#fff');r.addColorStop(add?.2:.45,add?'rgba(255,255,255,.55)':'rgba(255,255,255,.8)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64);const ge=new T3.BufferGeometry();ge.setAttribute('position',new T3.BufferAttribute(new Float32Array(n*3),3));ge.setAttribute('color',new T3.BufferAttribute(new Float32Array(n*3),3));const p=new T3.Points(ge,new T3.PointsMaterial({size,map:new T3.CanvasTexture(k),transparent:true,depthWrite:false,vertexColors:true,blending:add?T3.AdditiveBlending:T3.NormalBlending}));p.frustumCulled=false;scene.add(p);return p;}
const dust=dots(70,.42),snowP=dots(260,.075),glow=dots(50,.2,true);
const flyG=new T3.CircleGeometry(.05,7).scale(1.2,.6,1),flyM=pbr({side:T3.DoubleSide,roughness:.7}),fly=new T3.InstancedMesh(flyG,flyM,70);fly.frustumCulled=false;scene.add(fly);

/* ---------- Bild ---------- */
let time=0,intro=1,cur=-1,key='',slow=0,cnt=0,lvl=0,off0=1000,wet=0;
const CC=new T3.Color(),CD=new T3.Color(),mixH=(a,b,t,o)=>o.set(a).lerp(CC.set(b),t),cp=new T3.Vector3(),ct=new T3.Vector3(),sd=new T3.Vector3();
function look(m){
  const q=m/400,i=Math.floor(q),f=clamp((q-i-.9)/.1,0,1),a=BI[i%4],b=BI[(i+1)%4],n=(f>.5?i+1:i)%4,k=(i%4)+':'+(f*40|0);
  if(f>.02&&!skyCache[(i+1)%4])sky((i+1)%4);
  if(n!==cur){cur=n;const s=sky(n);scene.background=s.sky;scene.environment=s.env;}
  if(k===key)return n;key=k;
  const g=(o,p)=>mixH(a[p],b[p],f,o),l=p=>lerp(a[p],b[p],f);
  g(scene.fog.color,'fog');
  // beim Wechsel kurz dichter Nebel, darin tauscht der Himmel
  const d=1-Math.abs(f*2-1);scene.fog.near=lerp(l('near'),2,d);scene.fog.far=lerp(l('far'),50,d);scene.backgroundBlurriness=d*.5;
  g(sun.color,'sun');sun.intensity=l('si');sky2.intensity=.3*l('ei');sd.copy(V3(a.sd)).lerp(V3(b.sd),f).normalize();sun.position.copy(sun.target.position).addScaledVector(sd,45);
  g(leafMat.color,'leaf');g(ivyMat.color,'leaf');g(pineMat.color,'pine');g(grassMat.color,'gr');g(groundMat.color,'gd');g(pathMat.color,'path');g(barkMat.color,'bark');fernMat.color.copy(grassMat.color).multiplyScalar(1.15);
  uSnow.value=l('snow');R.userExposure=l('ex');for(const t of [groundMat,grassMat,leafMat,pineMat,barkMat,rockMat,pathMat,fernMat,bodyM,shellM])t.envMapIntensity=l('ei');
  matsShared.flow.color.set(['#f4f0e2','#c88fd0','#ffffff','#b7c8ff'][n]);
  return n;
}
function render(dt){
  const G=C.G,menu=A.mode==='menu',hold=A.mode==='pause'||A.mode==='over';let hint='';time+=dt;uT.value=time;
  if(menu){G.x=0;}
  const off=off0+G.x,bi=look(menu?0:G.m);
  if(A.skin().id!==skinId){skinId=A.skin().id;const s=SK[skinId]||SK.rot;cF.value.set(s[0]);cW.value.set(s[1]);cD.value.set(s[2]);}
  intro=clamp(intro+(menu?dt*2:-dt*1.3),0,1);const e=intro*intro*(3-2*intro),port=cam.aspect<1;
  const ang=Math.PI*e*.83,rad=lerp(port?7.4:6.3,port?6.3:5.2,e),cx=G.px*.74*(1-e);
  cp.set(cx+Math.sin(ang)*rad,lerp(3.35+G.h*.25,1.25,e),Math.cos(ang)*rad);ct.set(cx-(port?0:.1)*e,lerp(1.15+G.h*.3,port?.8:.95,e),lerp(-6,-.35,e));
  if(!menu&&!hold&&!G.dead&&!G.air)cp.y+=Math.sin(G.ph)*.025;
  if(G.shake>0){G.shake=Math.max(0,G.shake-dt*3);cp.x+=Math.sin(time*90)*.2*G.shake;cp.y+=Math.cos(time*77)*.16*G.shake;}
  cam.position.copy(cp);cam.lookAt(ct);const fov=port?lerp(68,50,e):lerp(54,40,e),as=innerWidth/innerHeight;if(Math.abs(cam.fov-fov)>.01||cam.aspect!==as){cam.fov=fov;cam.aspect=as;cam.updateProjectionMatrix();}
  // Landschaft
  const c0=Math.floor(off/CH),back=e>.5;
  chunks.forEach((pr,i)=>{const id=c0+i-(back?2:e>.02?2:1),z=off-id*CH;pr.forEach((g,v)=>{g.visible=(id&1)===v;if(g.visible){g.position.z=z;const near=z>-22&&z<62,mid=z>-62&&z<90;g.children.forEach(o=>{o.castShadow=!!o.userData.sh&&near;if(o.name==='flow')o.visible=bi!==2&&near;if(o.name==='fern')o.visible=bi!==2&&mid;if(o.name==='grass')o.visible=mid;if(o.name==='shroom'||o.name==='stone')o.visible=mid;});}});});
  mossM.map.offset.y=mossM.normalMap.offset.y=(off/5)%1;pathM.map.offset.y=pathM.normalMap.offset.y=(off/TW)%1;edgeT.offset.y=(off/12)%1;
  waterN.offset.set((time*.12)%1,(time*.03)%1);
  // Hindernisse
  used={};
  if(!menu){
    for(const o of G.obs){const z=-(o.x-G.x);if(z<-135||z>12)continue;const m=get(o.k),u=m.userData;
      if(o.hint&&-z<26&&-z>-1&&A.mode==='run')hint=o.hint;
      m.position.set(o.cx,o.gone?o.gy:0,z);if(o.gone)m.rotation.x-=time*8;else if(/^(stein|fels|stumpf|pilz)$/.test(o.k))m.children[0].rotation.y=o.rr??(o.rr=o.k==='fels'?(hash(o.x)-.5)*.6:hash(o.x)*6);
      if(o.k==='pilz'){const q=o.sq>0?1-Math.sin(o.sq*Math.PI)*.35:1;m.scale.set(2-q,q,2-q);}
      if(o.k==='igel'){m.position.y=Math.abs(Math.sin(time*11))*.025;m.rotation.z=Math.sin(time*11)*.05;}
      if(o.k==='korb'){m.rotation.z=Math.sin(time*1.4+o.x)*.03;u.bees.forEach((b,i)=>{const a=time*(2.6+i*.5)+i*1.7;b.position.set(Math.cos(a)*(.62+.12*Math.sin(a*2.3)),1.55+Math.sin(a*1.7)*.45,Math.sin(a)*.6);b.rotation.y=-a;});}
      if(o.k==='eule'){const w=Math.sin(time*11)*.65;m.position.y=-Math.sin(time*11)*.05;u.w0.rotation.z=w;u.w1.rotation.z=-w;}
    }
    for(const p of G.ps){const m=get('p_'+p.k);m.position.set(p.cx,p.h+Math.sin(time*3)*.12,-(p.x-G.x));m.rotation.y=Math.sin(time*2)*.5;}
  }
  for(const k in pool)for(let i=used[k]||0;i<pool[k].length;i++)pool[k][i].visible=false;
  let n=0;if(!menu)for(const c of G.cs){const z=-(c.x-G.x);if(z>-110&&z<6&&n<90){m4.compose(vv.set(c.cx,c.h,z),qq.setFromEuler(ee.set(0,time*3+c.x*.25,0)),ss.set(1,1,1));coinI.setMatrixAt(n++,m4);}}coinI.count=n;coinI.instanceMatrix.needsUpdate=true;
  // Fuchs
  const du=G.duck>0&&!G.dead,an=G.air&&!G.dead;
  fox.visible=!(G.inv>0&&!G.dead&&(time*14|0)%2);fox.position.set(G.px,G.fell?Math.max(G.h,-1.6):G.h,.25);fox.rotation.set(0,0,0);fox.scale.set(1,1,1);foxIn.position.set(0,0,0);foxIn.rotation.set(0,Math.PI,0);
  wRun=menu?0:clamp(wRun+dt*6,0,1);act.Survey.setEffectiveWeight(1-wRun);act.Run.setEffectiveWeight(wRun);act.Walk.setEffectiveWeight(0);
  let sp=menu?1:G.dead?0:an?0:clamp(G.v/11,.9,1.9);
  if(an){const want=RUN*(G.vh>0?.42:.02);let d=((want-act.Run.time)%RUN+RUN)%RUN;act.Run.time+=d*Math.min(1,dt*9);}
  mixer.update(dt*(hold?0:sp));
  if(!menu){fox.rotation.y=-(G.vxs||0)*.42;fox.rotation.z=-(G.vxs||0)*.13;}
  if(an&&!(G.flip>0))fox.rotation.x=clamp(G.vh*.022,-.32,.3);
  if(G.flip>0){const a=G.flip*TAU;fox.rotation.x=a;fox.position.y+=.62-.62*Math.cos(a);fox.position.z-=.62*Math.sin(a);}
  if(du)fox.scale.set(1.06,.6,1.08);else if(G.sq>0)fox.scale.set(1+G.sq*.05,1-G.sq*.1,1);
  if(G.dead&&!G.fell){const a=Math.min(1,G.dead*2.6);fox.rotation.z=a*1.4;fox.position.y+=a*.2;}
  uV.value.set(0,an?-clamp(G.vh*.03,-.35,.35):0,menu?.15*Math.sin(time*1.3):-.35);
  shield.visible=!menu&&G.pw.shd>0&&!G.dead;shield.position.set(G.px,G.h+.72,.2);
  sun.target.position.x=cx;sun.target.updateMatrixWorld();sun.position.copy(sun.target.position).addScaledVector(sd,45);
  // Staub und Wetter
  {const p=dust.geometry.attributes.position,c=dust.geometry.attributes.color;let i=0;for(const f of G.fx){if(i>=70)break;p.setXYZ(i,f.cx,f.h,-(f.x-G.x));CC.set(f.c===0xffffff?(bi===2?'#e8eef4':'#a08c70'):f.c).multiplyScalar(1-f.t/f.l*.4);if(bi===3)CC.multiplyScalar(.45);c.setXYZ(i,CC.r,CC.g,CC.b);i++;}dust.geometry.setDrawRange(0,i);p.needsUpdate=c.needsUpdate=true;dust.material.opacity=.7;}
  const bz=back?1:-1,wz=(i,s,sc)=>cp.z+bz*(3+((hash(i+400)*s-off*bz*-sc)%s+s)%s);
  snowP.visible=bi===2;if(snowP.visible){const p=snowP.geometry.attributes.position,c=snowP.geometry.attributes.color;for(let i=0;i<260;i++){p.setXYZ(i,cp.x+(hash(i)-.5)*20+Math.sin(time*.8+i)*.5,8-((hash(i+200)*8+time*(1+hash(i+9)))%8),wz(i,20,1));if(!wet)c.setXYZ(i,1,1,1);}wet=1;p.needsUpdate=c.needsUpdate=true;}
  glow.visible=bi===3;if(glow.visible){const p=glow.geometry.attributes.position,c=glow.geometry.attributes.color;for(let i=0;i<50;i++){const k=Math.pow(Math.max(0,Math.sin(time*1.3+i*2)),2);p.setXYZ(i,cp.x+(i%2?1:-1)*(2.5+hash(i)*8)+Math.sin(time*.5+i)*.6,.4+hash(i+20)*2.2+Math.sin(time*.7+i)*.3,wz(i,28,1));c.setXYZ(i,k*.9,k,k*.25);}p.needsUpdate=c.needsUpdate=true;}
  fly.visible=bi<2;if(fly.visible){fly.count=bi===1?70:16;flyM.color.set(bi===1?'#c96a1c':'#f2dfe0');for(let i=0;i<fly.count;i++){m4.compose(vv.set(cp.x+(hash(i)-.5)*18+Math.sin(time*.9+i)*.7,7-((hash(i+200)*7+time*(.5+hash(i+9)*.6))%7),wz(i,24,1)),qq.setFromEuler(ee.set(time*2+i,time*1.4+i*2,i)),ss.set(1,1,1));fly.setMatrixAt(i,m4);}fly.instanceMatrix.needsUpdate=true;}
  R.toneMapping=T3.ACESFilmicToneMapping;R.toneMappingExposure=R.userExposure||.85;R.shadowMap.enabled=true;R.shadowMap.type=T3.PCFSoftShadowMap;
  R.render(scene,cam);
  R.toneMapping=T3.NoToneMapping;R.toneMappingExposure=1;
  if(!hold&&dt>0&&A.auto){slow+=dt;if(++cnt===40){const q=slow/40;if(q>.024&&lvl<5)degrade();if(q>.04&&lvl<5)degrade();slow=cnt=0;}}
  return hint;
}
// Langsames Handy: stufenweise vereinfachen
function degrade(){lvl++;
  if(lvl===1)C.setPr(1.25);else if(lvl===2){C.setPr(1);}else if(lvl===3){sun.shadow.mapSize.set(1024,1024);if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null;}chunks.flat().forEach(g=>g.children.forEach(o=>{if(o.name==='grass')o.count=500;}));}
  else if(lvl===4){const a=sG.attributes.shell;for(let i=0;i<9;i++)a.array[i]=(i+1)/9;a.needsUpdate=true;sG.instanceCount=9;C.setPr(.85);}else sun.castShadow=false;
}
look(0);
return{render,degrade,scene,cam,fox,info:()=>({lvl,...R.info.render}),pr:1.5,prNow:()=>[1.5,1.25,1,1,.85,.85][lvl],nodes,BI,look};
};
