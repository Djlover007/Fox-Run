// Fox Run in 3D: drei Spuren, Kamera hinter dem Fuchs. Nutzt Spielstand, Ton und Anzeige aus index.html (Objekt A).
window.makeFox3D=function(canvas,A){
'use strict';
const {lerp,clamp,rnd,pick,hash}=A,TAU=Math.PI*2,INK=0x3a1d0c,LW=2.2;
const R=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(60,1,.3,190);
scene.fog=new THREE.Fog(0xffffff,42,104);
const hemi=new THREE.HemisphereLight(0xffffff,0xe8d8c0,2.1),sunL=new THREE.DirectionalLight(0xffffff,1.6);
sunL.position.set(-3,7,5);scene.add(hemi,sunL);

/* ---------- Material: Comic-Schattierung, gebogene Welt, Kontur ---------- */
const uB={value:new THREE.Vector2(0,.0021)},grad=new THREE.DataTexture(new Uint8Array([70,150,255]),3,1,THREE.RedFormat);
grad.minFilter=grad.magFilter=THREE.NearestFilter;grad.needsUpdate=true;
function bend(m,out){
  m.onBeforeCompile=s=>{
    s.uniforms.uB=uB;
    let v='uniform vec2 uB;\n'+(out?'attribute vec3 sn;\n':'')+s.vertexShader;
    if(out)v=v.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed+=sn*'+out.toFixed(3)+';');
    s.vertexShader=v.replace('#include <project_vertex>','#include <project_vertex>\nfloat bz=max(0.,-mvPosition.z-8.);mvPosition.y-=bz*bz*uB.y;mvPosition.x+=bz*bz*uB.x;gl_Position=projectionMatrix*mvPosition;');
  };
  m.customProgramCacheKey=()=>'fox'+(out||0);return m;
}
const toon=o=>bend(new THREE.MeshToonMaterial(Object.assign({vertexColors:true,gradientMap:grad},o)));
const flat=o=>bend(new THREE.MeshBasicMaterial(o));
const MAT=toon(),LINE=bend(new THREE.MeshBasicMaterial({color:INK,side:THREE.BackSide}),.038),LINE2=bend(new THREE.MeshBasicMaterial({color:INK,side:THREE.BackSide}),.06);

/* ---------- Baukasten: viele Teile zu einer Form verschmelzen ---------- */
const box=(x,y,z)=>new THREE.BoxGeometry(x,y,z),ball=(r,d)=>new THREE.SphereGeometry(r,d||14,Math.round((d||14)*.7)),
  cyl=(a,b,h,n)=>new THREE.CylinderGeometry(a,b,h,n||12),cone=(r,h,n)=>new THREE.ConeGeometry(r,h,n||12),rock=r=>new THREE.IcosahedronGeometry(r,0),tor=(r,t)=>new THREE.TorusGeometry(r,t,8,18);
function build(parts){ // [Form, Farbe, Ort, Drehung, Groesse, ohneKontur]
  const P=[],N=[],C=[],S=[],m=new THREE.Matrix4(),q=new THREE.Quaternion(),c=new THREE.Color();
  for(const [g0,col,p,r,s,plain] of parts){
    const g=g0.index?g0.toNonIndexed():g0.clone(),k=Array.isArray(s)?s:[s||1,s||1,s||1];
    m.compose(new THREE.Vector3(...(p||[0,0,0])),q.setFromEuler(new THREE.Euler(...(r||[0,0,0]))),new THREE.Vector3(...k));g.applyMatrix4(m);
    const pa=g.attributes.position.array,na=g.attributes.normal.array,sum={},key=i=>(pa[i]*500|0)+'_'+(pa[i+1]*500|0)+'_'+(pa[i+2]*500|0);
    c.set(col);
    for(let i=0;i<pa.length;i+=3){const a=sum[key(i)]||(sum[key(i)]=[0,0,0]);a[0]+=na[i];a[1]+=na[i+1];a[2]+=na[i+2];}
    for(let i=0;i<pa.length;i+=3){
      const a=sum[key(i)],l=plain?1e9:Math.hypot(...a)||1;
      P.push(pa[i],pa[i+1],pa[i+2]);N.push(na[i],na[i+1],na[i+2]);C.push(c.r,c.g,c.b);S.push(a[0]/l,a[1]/l,a[2]/l);
    }
  }
  const g=new THREE.BufferGeometry(),f=(n,a)=>g.setAttribute(n,new THREE.Float32BufferAttribute(a,3));
  f('position',P);f('normal',N);f('color',C);f('sn',S);return g;
}
function solid(geo,noLine){const o=new THREE.Group(),a=new THREE.Mesh(geo,MAT);a.frustumCulled=false;o.add(a);if(!noLine){const b=new THREE.Mesh(geo,LINE);b.frustumCulled=false;o.add(b);}return o;}
const M4=new THREE.Matrix4(),V=new THREE.Vector3(),Q=new THREE.Quaternion(),E=new THREE.Euler(),K=new THREE.Vector3();
function inst(geo,mat,n,line){
  const a=new THREE.InstancedMesh(geo,mat,n);a.frustumCulled=false;scene.add(a);let b=null,i=0;
  if(line){b=new THREE.InstancedMesh(geo,line,n);b.instanceMatrix=a.instanceMatrix;b.frustumCulled=false;scene.add(b);}
  return{a,b,start(){i=0;},put(x,y,z,ry,sx,sy,sz,rx){if(i>=n)return;M4.compose(V.set(x,y,z),Q.setFromEuler(E.set(rx||0,ry||0,0)),K.set(sx,sy??sx,sz??sx));a.setMatrixAt(i++,M4);},end(){a.count=i;if(b)b.count=i;a.instanceMatrix.needsUpdate=true;}};
}

/* ---------- Boden ---------- */
function tex(w,h,fn,rx,ry){const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=4;return t;}
const LEN=180,TL=12;
const grassT=tex(256,256,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);for(let i=0;i<70;i++){const x=hash(i)*w,y=hash(i+300)*h,s=5+hash(i+9)*9;g.fillStyle=i%3?'#dfe8d2':'#cbdcb8';for(const [dx,dy] of [[0,0],[w,0],[-w,0],[0,h],[0,-h]]){g.beginPath();g.ellipse(x+dx,y+dy,s*1.5,s*.6,0,0,TAU);g.fill();}}},160/TL,LEN/TL);
const pathT=tex(512,512,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);
  for(let i=0;i<60;i++){const x=30+hash(i+50)*(w-60),y=hash(i+500)*h,s=6+hash(i+77)*12;g.fillStyle=i%2?'#dccbbb':'#ecdfd2';for(const d of [0,h,-h]){g.beginPath();g.ellipse(x,y+d,s*1.3,s*.8,0,0,TAU);g.fill();}}
  g.fillStyle='rgba(255,255,255,.75)';for(const u of [1/3,2/3])for(let k=0;k<4;k++){g.beginPath();g.roundRect(u*w-6,k*h/4+20,12,60,6);g.fill();}
  g.fillStyle='#b79c86';for(const s of [0,1]){g.beginPath();g.moveTo(s*w,0);for(let y=0;y<=h;y+=8)g.lineTo(s?w-15-Math.sin(y/h*TAU*5)*6:15+Math.sin(y/h*TAU*4)*6,y);g.lineTo(s*w,h);g.fill();}},1,LEN/TL);
function plane(w,y,map,sx){const g=new THREE.PlaneGeometry(w,LEN,sx,90);g.rotateX(-Math.PI/2);const m=new THREE.Mesh(g,flat({map}));m.position.set(0,y,-20);m.frustumCulled=false;scene.add(m);return m;}
const grass=plane(160,0,grassT,8),way=plane(LW*3+.7,.03,pathT,2);

/* ---------- Umgebung ---------- */
const W1='#ffffff',W2='#cfcfcf',W3='#b2b2b2';
const leafM=toon(),leafM2=toon(),trunkM=toon(),hillM=flat({fog:false}),hillM2=flat({fog:false});
const N=46;
const roundT=inst(build([[ball(1.35,10),W1,[0,3.5,0]],[ball(1,9),W2,[1,2.8,.3]],[ball(1.05,9),W2,[-1,2.7,-.1]],[ball(.9,9),W1,[.1,2.7,.9]]]),leafM,N,LINE2);
const pineT=inst(build([[cone(1.75,2.2,9),W3,[0,2,0]],[cone(1.4,2,9),W2,[0,3.2,0]],[cone(1,1.8,9),W1,[0,4.4,0]]]),leafM2,N,LINE2);
const trunkT=inst(build([[cyl(.24,.36,2.6,8),W1,[0,1.1,0]]]),trunkM,N*2,LINE2);
const bushT=inst(build([[ball(.62,8),W1,[0,.32,0]],[ball(.48,8),W2,[.6,.24,.1]],[ball(.45,8),W2,[-.55,.22,0]]]),leafM,70,LINE);
const tuftT=inst(build([[cone(.09,.5,4),W1,[0,.2,0]],[cone(.08,.4,4),W2,[.14,.15,.03],[0,0,-.4]],[cone(.08,.4,4),W2,[-.14,.15,0],[0,0,.4]]]),leafM,150);
const flowT=inst(build([[cyl(.03,.03,.4,4),'#4fa331',[0,.2,0]],[ball(.13,7),'#ffffff',[0,.44,0],0,[1.3,.6,1.3]],[ball(.07,6),'#ffc52e',[0,.52,0]]]),MAT,50);
const shadT=inst(new THREE.CircleGeometry(1,16).rotateX(-Math.PI/2),flat({color:0x2a1205,transparent:true,opacity:.2,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),180);
const cloudT=inst(build([[ball(2,10),W1,[0,0,0]],[ball(1.6,10),W1,[2,-.3,0]],[ball(1.5,10),W1,[-2,-.4,0]],[ball(1.1,8),W1,[3.4,-.7,0]]]),new THREE.MeshBasicMaterial({color:0xffffff,fog:false,transparent:true,opacity:.9}),12);
const sun=new THREE.Mesh(new THREE.CircleGeometry(9,32),new THREE.MeshBasicMaterial({fog:false})),halo=new THREE.Mesh(new THREE.CircleGeometry(13.5,32),new THREE.MeshBasicMaterial({fog:false,transparent:true,opacity:.3}));
scene.add(halo,sun);
// Bergkette: vorne und hinten, damit auch das Startbild einen Hintergrund hat
function ridge(mat,r,h,seed){const p=[];for(let i=0;i<30;i++)p.push([ball(1,10),W1,[Math.cos(i/30*TAU)*r,-6,Math.sin(i/30*TAU)*r],0,[13+hash(i+seed)*9,h+hash(i*2+seed)*h*.8,13]]);const m=new THREE.Mesh(build(p),mat);m.material.vertexColors=false;m.frustumCulled=false;scene.add(m);return m;}
const plainHill=c=>new THREE.MeshBasicMaterial({color:c,fog:false});
const hA=ridge(plainHill(0xffffff),140,17,3),hB=ridge(plainHill(0xffffff),118,10,17);

/* ---------- Dinge auf dem Weg ---------- */
const BR='#9b6237',BD='#75451f',CUT='#f0c88c';
const hive=[[cyl(.05,.05,9,6),'#5a9c3a',[0,6.6,0]]];
[[2.2,.3],[1.95,.5],[1.66,.6],[1.36,.55],[1.1,.36]].forEach(([y,r],i)=>hive.push([ball(r,14),i%2?'#f0ab22':'#ffc13a',[0,y,0],0,[1,.42/r*.55,1]]));
hive.push([ball(.17,10),INK,[0,1.5,.56],0,[1,1,.4],1]);
const spikes=[];for(let i=0;i<34;i++){const a=hash(i)*Math.PI,b=(hash(i+40)-.35)*1.9;spikes.push([cone(.09,.34,5),i%2?'#7a5238':'#5f3d28',[Math.cos(a)*.42*Math.cos(b),.42+Math.sin(a)*.42*Math.cos(b)*.95,-Math.sin(b)*.5],[-b*.9,0,a-Math.PI/2],1,1]);}
const GEO={
 stumpf:build([[cyl(.6,.78,.8,12),BR,[0,.4,0]],[cyl(.52,.52,.05,12),CUT,[0,.82,0],0,1,1],[cyl(.3,.3,.02,12),'#d9a562',[0,.855,0],0,1,1],[cyl(.2,.2,.02,12),CUT,[0,.87,0],0,1,1],[ball(.26,8),BR,[.66,.12,.3]],[ball(.26,8),BR,[-.66,.12,.28]]]),
 stein:build([[rock(.72),'#9aa5ad',[0,.32,0],[.4,.3,0],[1.1,.85,1]],[rock(.4),'#b9c3c9',[.52,.18,.4],[1,0,.4]],[ball(.3,8),'#5cae45',[-.35,.8,.1],0,[1.2,.35,1.1]]]),
 fels:build([[rock(1.05),'#8d99a3',[0,.7,0],[.3,.5,.1],[1,1.15,.9]],[rock(.85),'#a4afb7',[.05,1.9,0],[.8,.1,.5],[.95,1.15,.85]],[rock(.42),'#b9c3c9',[-.72,.25,.55],[1,.5,.4]],[ball(.5,9),'#5cae45',[.05,2.72,0],0,[1.2,.4,1.1]]]),
 stapel:build([[-.55,.36],[.18,.36],[.9,.36],[-.18,.98],[.54,.98]].flatMap(([x,y])=>[[cyl(.36,.36,1.4,12),BR,[x-.17,y,0],[Math.PI/2,0,0]],[cyl(.28,.28,.04,12),CUT,[x-.17,y,.71],[Math.PI/2,0,0],1,1],[cyl(.14,.14,.04,12),'#d9a562',[x-.17,y,.73],[Math.PI/2,0,0],1,1]])),
 stamm:build([[cyl(.42,.46,7.6,12),BR,[0,.42,0],[0,0,Math.PI/2]],[cyl(.34,.34,.04,12),CUT,[-3.81,.42,0],[0,0,Math.PI/2],1,1],[cyl(.13,.16,.6,8),BR,[1.5,.85,.1],[.3,0,-.4]],[ball(.4,9),'#5cae45',[-1.4,.78,0],0,[1.7,.3,.9]],[ball(.3,8),'#5cae45',[2.7,.78,.1],0,[1.5,.3,.9]],[cyl(.09,.11,.3,8),'#fff1dc',[-2.6,.98,.1]],[ball(.24,10),'#e24a3b',[-2.6,1.14,.1],0,[1,.6,1]]]),
 ast:build([[cyl(.34,.5,5,10),BR,[-4.2,2,0]],[cyl(.34,.5,5,10),BR,[4.2,2,0]],[cyl(.27,.3,8.6,10),BR,[0,1.5,0],[0,0,Math.PI/2+.02]],...[-3,-1.7,-.4,1,2.3,3.3].map((x,i)=>[ball(.46,9),i%2?'#4f9f3c':'#6cbf4b',[x,1.72,.06],0,[1.35,.62,1]]),[ball(1.5,10),'#5cb650',[-4.2,4.9,0]],[ball(1.5,10),'#4f9f3c',[4.2,4.9,0]]]),
 bach:build([[box(160,.03,4.3),'#94704a',[0,.045,0],0,1,1],[box(160,.03,3.5),'#38a9dc',[0,.065,0],0,1,1],[box(160,.03,.16),'#d6f4ff',[0,.075,1.68],0,1,1],[box(160,.03,.16),'#d6f4ff',[0,.075,-1.68],0,1,1],...[[-2.6,.4],[-.4,-.7],[1.8,.7],[3,-.5],[-5,-.4],[6,.3]].map(([x,z])=>[box(1.1,.03,.12),'#9fe2fb',[x,.08,z],0,1,1]),[rock(.5),'#9aa5ad',[-4.4,.15,1.7]],[rock(.62),'#9aa5ad',[4.5,.15,-1.6],[1,0,0]],[rock(.4),'#b9c3c9',[5.2,.1,1.9]]]),
 pilz:build([[cyl(.26,.34,.6,10),'#fff1dc',[0,.3,0]],[new THREE.SphereGeometry(.88,16,8,0,TAU,0,Math.PI/2),'#ff5fa0',[0,.48,0],0,[1,.72,1]],[cyl(.87,.6,.1,16),'#ffd3e4',[0,.45,0]],[ball(.2,8),W1,[.3,.98,.32],0,[1,.45,1],1],[ball(.17,8),W1,[-.42,.92,.28],0,[1,.6,1],1],[ball(.2,8),W1,[-.1,1.09,-.1],0,[1,.35,1],1],[ball(.15,8),W1,[.1,.76,.77],0,[1,1,.4],1]]),
 igel:build([[ball(.48,12),'#7a5238',[0,.42,-.05],0,[1,.92,1.12]],[ball(.33,12),'#f3cf9f',[0,.33,.42],0,[1,.85,1.1]],[ball(.09,8),INK,[0,.36,.82],0,1,1],[ball(.06,8),INK,[.15,.46,.7],0,1,1],[ball(.06,8),INK,[-.15,.46,.7],0,1,1],...spikes]),
 korb:build(hive),
 eule:build([[ball(.44,12),'#a585cc',[0,1.55,0],0,[1,1.15,.9]],[ball(.3,10),'#ecdffa',[0,1.4,.2],0,[1,1.1,.8],1],[ball(.17,10),W1,[.17,1.74,.32],0,1,1],[ball(.17,10),W1,[-.17,1.74,.32],0,1,1],[ball(.085,8),INK,[.16,1.73,.46],0,1,1],[ball(.085,8),INK,[-.16,1.73,.46],0,1,1],[cone(.08,.18,6),'#ffb52e',[0,1.6,.46],[2,0,0],1,1],[cone(.12,.32,5),'#8b6bb0',[.27,2.05,0],[0,0,-.4]],[cone(.12,.32,5),'#8b6bb0',[-.27,2.05,0],[0,0,.4]]])
};
const wingG=build([[ball(.5,10),'#8b6bb0',[.5,0,0],0,[1.1,.14,.6]]]);
// Mass fuer Zusammenstoesse: halbe Breite, halbe Tiefe, unten, oben, Schattengroesse
const BOX={stumpf:[.6,.5,0,.72,.95],stein:[.65,.55,0,.8,1],fels:[.8,.7,0,2.6,1.25],stapel:[.75,.65,0,1.15,1.1],stamm:[3.6,.35,0,.72,0],ast:[3.6,.3,1.02,1.75,0],bach:[9,1.75,0,0,0],pilz:[.85,.75,0,1.05,.95],igel:[.42,.5,0,.72,.6],korb:[.55,.5,1.02,2.35,.6],eule:[.5,.4,1.05,2.05,.6]};
const pool={};
function take(k){
  const p=pool[k]||(pool[k]=[]);let o=p.pop();
  if(!o){o=solid(GEO[k],k==='bach');if(k==='eule')for(const s of [0,1]){const w=solid(wingG);w.position.set(s?-.3:.3,1.6,0);w.scale.x=s?-1:1;const h=new THREE.Group();h.add(w);o.add(w);o.userData['w'+s]=w;}}
  o.rotation.set(0,0,0);o.scale.set(1,1,1);scene.add(o);return o;
}
const give=o=>{if(o.mesh){scene.remove(o.mesh);pool[o.k].push(o.mesh);o.mesh=null;}};
const coinT=inst(build([[cyl(.36,.36,.1,18),'#ffc52e',[0,0,0],[Math.PI/2,0,0]],[cyl(.25,.25,.12,18),'#e09a10',[0,0,0],[Math.PI/2,0,0],1,1],[cyl(.18,.18,.14,18),'#ffdf6e',[0,0,0],[Math.PI/2,0,0],1,1]]),toon({emissive:0x5a3500}),90,LINE);
const PM={};for(const k of ['mag','dbl','shd']){const t=tex(128,128,g=>{g.translate(64,64);g.scale(2.7,2.7);g.beginPath();g.arc(0,0,21,0,TAU);g.fillStyle='#fff';g.fill();g.lineWidth=3;g.strokeStyle='#3a1d0c';g.stroke();g.fillStyle=A.PCOL[k];g.beginPath();g.arc(0,0,17,0,TAU);g.fill();A.icon(g,k);},1,1);PM[k]=flat({map:t,transparent:true,alphaTest:.3});}
const powG=new THREE.PlaneGeometry(1.35,1.35);
const fxT=inst(build([[rock(1),W1]]),(()=>{const m=toon({emissive:0x333333});return m;})(),70);
fxT.a.setColorAt(0,new THREE.Color());
const dotT=tex(32,32,g=>{g.fillStyle='#fff';g.beginPath();g.arc(16,16,15,0,TAU);g.fill();},1,1);
const WN=90,wG=new THREE.BufferGeometry(),wP=new Float32Array(WN*3);wG.setAttribute('position',new THREE.BufferAttribute(wP,3));
const wea=new THREE.Points(wG,new THREE.PointsMaterial({size:.16,map:dotT,transparent:true,alphaTest:.4,fog:false}));wea.frustumCulled=false;if(!A.calm)scene.add(wea);

/* ---------- Fuchs ---------- */
const fox=new THREE.Group(),bodyG=new THREE.Group();fox.add(bodyG);scene.add(fox);
let F=null,foxId='';
function makeFox(s){
  if(F)F.all.forEach(m=>{m.parent.remove(m);m.children[0].geometry.dispose();});
  const all=[],mk=(parts,par,p)=>{const m=solid(build(parts));if(p)m.position.set(...p);par.add(m);all.push(m);return m;};
  const body=mk([[ball(.36,16),s.f,[0,.66,.02],0,[.92,.88,1.5]],[ball(.3,14),s.b,[0,.6,-.32],0,[.85,.95,.8],1],[ball(.28,14),s.b,[0,.5,.05],0,[.9,.7,1.4],1]],bodyG);
  const head=mk([[ball(.4,18),s.f,[0,.1,-.12],0,[1.08,.92,.96]],[cone(.23,.5,12),s.f,[0,-.02,-.56],[-Math.PI/2,0,0],[1.1,1,.85]],
    [ball(.22,12),s.b,[.2,-.06,-.34],0,[1,.75,.9],1],[ball(.22,12),s.b,[-.2,-.06,-.34],0,[1,.75,.9],1],[cone(.2,.44,12),s.b,[0,-.085,-.565],[-Math.PI/2,0,0],[1.05,1,.6],1],
    [ball(.085,10),INK,[0,.02,-.82],0,[1.1,.9,1],1],[ball(.08,10),INK,[.18,.15,-.47],0,[.8,1.3,.6],1],[ball(.08,10),INK,[-.18,.15,-.47],0,[.8,1.3,.6],1],[ball(.028,6),W1,[.19,.2,-.515],0,1,1],[ball(.028,6),W1,[-.17,.2,-.515],0,1,1],
    [cone(.18,.46,10),s.f,[.24,.55,-.04],[0,0,-.22],[1,1,.6]],[cone(.18,.46,10),s.f,[-.24,.55,-.04],[0,0,.22],[1,1,.6]],
    [cone(.11,.3,10),s.l,[.24,.52,-.1],[0,0,-.22],[1,1,.5],1],[cone(.11,.3,10),s.l,[-.24,.52,-.1],[0,0,.22],[1,1,.5],1],
    [cone(.1,.17,10),s.l,[.27,.695,-.04],[0,0,-.22],[1,1,.66],1],[cone(.1,.17,10),s.l,[-.27,.695,-.04],[0,0,.22],[1,1,.66],1]],bodyG,[0,1,-.5]);
  const prof=[[0,0],[.1,.05],[.2,.28],[.27,.52],[.25,.72]],tip=[[.25,.72],[.19,.9],[.1,1.03],[0,1.1]],lat=a=>new THREE.LatheGeometry(a.map(v=>new THREE.Vector2(...v)),14);
  const tail=mk([[lat(prof),s.f],[lat(tip),s.b]],bodyG,[0,.72,.44]);
  const scarf=mk([[tor(.29,.095),s.s,[0,0,0],[1.15,0,0],[1.05,1,1]]],bodyG,[0,.84,-.34]);
  const flag=mk([[box(.2,.05,.5),s.s,[0,0,.25]],[box(.24,.055,.1),s.s,[0,0,.5]]],bodyG,[.2,.95,-.18]);
  const leg=(x,z)=>mk([[cyl(.1,.085,.34,9),s.f,[0,-.15,0]],[cyl(.09,.09,.16,9),s.l,[0,-.36,0]],[ball(.115,9),s.l,[0,-.42,-.04],0,[1,.7,1.25]]],bodyG,[x,.5,z]);
  F={all,body,head,tail,scarf,flag,legs:[leg(.17,-.34),leg(-.17,-.34),leg(.18,.32),leg(-.18,.32)]};foxId=s.id;
}
const shield=new THREE.Mesh(ball(1.15,24),new THREE.MeshBasicMaterial({color:0x7fd6ff,transparent:true,opacity:.32,depthWrite:false}));scene.add(shield);

/* ---------- Spielregeln ---------- */
const V0=12,V1=25,GR=40,JV=13.4;
let G=null;
function start(g){
  if(G)G.obs.forEach(give);if(G)G.ps.forEach(p=>p.mesh&&scene.remove(p.mesh));
  G=g;Object.assign(G,{lane:0,px:0,v:V0,next:34,nextPow:rnd(130,190),tut:A.S.tut3?9:0,x:0,flip:0});
}
function add(k,x,l,ex){const o=Object.assign({k,x,l,cx:l*LW,b:BOX[k],vx:0},ex);G.obs.push(o);return o;}
const coins=(x,l,n,y,gap)=>{for(let i=0;i<n;i++)G.cs.push({x:x+i*(gap||1.7),cx:l*LW,h:y||.75});};
const arc=(x,l,n,top,w)=>{for(let i=0;i<n;i++){const u=i/(n-1)*2-1;G.cs.push({x:x+u*w,cx:l*LW,h:.75+top*(1-u*u)});}};
const LOW=['stumpf','stein','stapel'],air=()=>G.v*2*JV/GR/2;
function put(k,x,l){return add(k,x,l,k==='igel'?{vx:-2.2}:k==='eule'?{vx:-3}:{});}
function spawn(){
  const x=G.next,m=x,hard=clamp(m/1500,0,1);let len=0;
  if(G.tut<4){
    const st=G.tut++,o=st===0?add('fels',x,0,{hint:'Zur Seite wischen = Spur wechseln'}):st===1?add('stamm',x,0,{hint:'Tippen = Springen'}):st===2?add('ast',x,0,{hint:'Nach unten wischen = Ducken'}):add('bach',x,0,{hint:'In der Luft nochmal tippen = Doppelsprung'});
    if(st===0){coins(x-3,1,5);coins(x-3,-1,5);}else if(st===1||st===3)for(const l of [-1,0,1])arc(x,l,5,1.7,air()*.8);
    if(st===3){A.S.tut3=1;A.save();}
    G.next=x+26;return;
  }
  const L=[-1,0,1].sort(()=>Math.random()-.5),r=Math.random();
  const lowK=()=>m>90&&Math.random()<.25?'igel':pick(LOW),duckK=()=>m>140&&Math.random()<.4?'eule':'korb';
  if(r<.13){add('stamm',x,0);if(Math.random()<.8)arc(x,L[0],5,1.7,air()*.8);}
  else if(r<.24){add('ast',x,0);coins(x-2.5,L[0],4,.55);}
  else if(r<.35){add('bach',x,0);arc(x,L[0],5,1.7,air()*.8);}
  else if(r<.52){ // zwei Felsen, eine Luecke
    add('fels',x,L[0]);add('fels',x,L[1]);const q=Math.random();
    if(q<.3+hard*.2)put(lowK(),x,L[2]),arc(x,L[2],5,1.7,air()*.8);else if(q<.45+hard*.35)put(duckK(),x,L[2]),coins(x-2.5,L[2],4,.55);else coins(x-3.5,L[2],5);
  }
  else if(r<.62){const k=add('pilz',x,L[0]);arc(x+G.v*.5,L[0],8,4.3,G.v*.38);if(Math.random()<.5)put('fels',x,L[1]);len=G.v*.45;}
  else if(r<.84){ // gemischte Reihe
    put(Math.random()<.4?'fels':lowK(),x,L[0]);if(Math.random()<.45+hard*.4)put(Math.random()<.5?duckK():lowK(),x,L[1]);
    if(Math.random()<.75)coins(x-3.5,L[2],5);else{put(lowK(),x,L[2]);arc(x,L[2],5,1.7,air()*.8);}
  }
  else{ // Muenzschlange ueber die Spuren
    let l=L[0];for(let i=0;i<3;i++){coins(x+i*6,l,3);l=l?0:pick([-1,1]);}len=16;G.next=x+len+G.v*.45;return;
  }
  G.next=x+len+3+G.v*(rnd(.92,1.3)-hard*.12);
}
function puff(x,y,ax,n,c,sp){for(let i=0;i<n;i++)G.fx.push({x,cx:ax,h:y,vx:rnd(-1,1)*sp,vy:rnd(.3,1.4)*sp,vz:rnd(-1,1)*sp,r:rnd(.08,.17),c,t:0,l:rnd(.3,.6)});}
function jump(){
  if(G.dead)return;
  if(!G.jumps){G.vh=JV;G.jumps=1;A.sfx('jump');puff(G.x,.1,G.px,5,0xffffff,2);}
  else if(G.jumps===1){G.vh=JV*.92;G.jumps=2;G.flip=1;A.sfx('jump2');puff(G.x,G.h,G.px,6,0xffffff,2);}
  else return;
  G.air=true;G.duck=0;G.cnt.jump++;
}
function duck(){if(G.dead)return;if(G.air)G.vh=-26;G.duck=.62;G.flip=0;}
function side(d){if(G.dead)return;const l=clamp(G.lane+d,-1,1);if(l!==G.lane){G.lane=l;A.sfx('ui');}}
function hit(o){
  if(G.inv>0){if(o.k==='bach'){G.vh=JV;G.air=true;G.jumps=1;}return;}
  if(G.pw.shd>0){
    G.pw.shd=0;G.inv=1.1;A.sfx('pop');A.buzz(40);A.toast('Gerettet!',1200);
    if(o.k==='bach'){G.vh=JV*1.1;G.air=true;G.jumps=1;G.duck=0;}else{o.gone=1;o.gy=0;o.gv=11;puff(o.x,1,o.cx,10,0xffffff,4);}return;
  }
  G.dead=.001;G.killer=o.k;G.fell=o.k==='bach';G.shake=A.calm?0:1;G.duck=0;G.flip=0;G.vh=G.fell?3:8;A.buzz([60,40,90]);A.sfx(G.fell?'splash':'hit');
  puff(G.x+.5,G.h+.7,G.px,12,G.fell?0x9fe2fb:0xffd95c,5);
}
function fxStep(dt){for(const f of G.fx){f.t+=dt;f.x+=f.vz*dt;f.cx+=f.vx*dt;f.h+=f.vy*dt;f.vy-=12*dt;}G.fx=G.fx.filter(f=>f.t<f.l);}
function step(dt){
  time+=dt;
  if(G.dead){G.dead+=dt;G.vh-=GR*dt;G.h+=G.vh*dt;if(!G.fell){if(G.h<0){G.h=0;G.vh=0;}else G.x-=3*dt;}if(G.dead>1&&A.mode==='run')A.over();fxStep(dt);return;}
  G.m=G.x;const k=1-Math.exp(-G.m/1100);G.v=lerp(V0,V1,k);
  G.x+=G.v*dt;G.ph+=dt*(9+G.v*.35);
  if(G.inv>0)G.inv-=dt;for(const p in G.pw)if(G.pw[p]>0)G.pw[p]-=dt;
  const tx=G.lane*LW,mv=dt*(14+G.v*.25);G.vxs=clamp(tx-G.px,-1,1);G.px=Math.abs(tx-G.px)<=mv?tx:G.px+Math.sign(tx-G.px)*mv;
  if(G.air){G.vh-=GR*dt;G.h+=G.vh*dt;if(G.h<=0){G.h=0;G.vh=0;G.air=false;G.jumps=0;G.sq=1;G.flip=0;puff(G.x,.1,G.px,4,0xffffff,2);}}
  if(G.duck>0&&!G.air)G.duck-=dt;
  if(G.flip>0)G.flip=Math.max(0,G.flip-dt*2.6);
  G.sq=Math.max(0,G.sq-dt*6);
  while(G.next<G.x+125)spawn();
  if(G.x+100>G.nextPow){G.ps.push({x:G.nextPow,cx:pick([-1,0,1])*LW,h:1.9,k:pick(['mag','dbl','shd'])});G.nextPow+=rnd(230,360);}
  const b=Math.floor(G.m/400);if(b!==G.bio){G.bio=b;A.toast(A.BIO[b%4].n+' · '+A.fmt(b*400)+' m',2200);}
  const top=G.h+(G.duck>0?.8:1.3);
  for(const o of G.obs){
    if(o.gone){o.gv-=GR*dt;o.gy+=o.gv*dt;o.x+=(G.v+14)*dt;continue;}
    const d=o.x-G.x;if(d<48)o.x+=o.vx*dt;if(o.sq>0)o.sq-=dt*3;
    const [hw,hd,y0,y1]=o.b,inX=Math.abs(o.cx-G.px)<hw+.28;
    if(!o.past&&d<-hd-.5){o.past=1;if(y0>0&&inX&&top<y0+.1)G.cnt.duck++;}
    if(o.k==='bach'){if(!G.air&&Math.abs(d)<hd-.25)hit(o);continue;}
    if(!inX||Math.abs(d)>hd+.4)continue;
    if(o.k==='pilz'){if(!o.sq&&G.vh<=0&&G.h<y1){o.sq=1;G.vh=19;G.air=true;G.jumps=1;G.duck=0;G.cnt.pilz++;A.sfx('pilz');A.buzz(20);puff(o.x,1,o.cx,8,0xffb3d3,3);}continue;}
    if(top>y0+.05&&G.h<y1-.08){hit(o);if(G.dead)return;}
  }
  const cy=G.h+.7,mag=G.pw.mag>0;
  for(const c of G.cs){
    const dx=c.x-G.x,dl=c.cx-G.px,dy=c.h-cy,d=Math.hypot(dx,dl,dy);
    if(mag&&d<9){const q=Math.min(1,(G.v+16)*dt/d);c.x-=dx*q;c.cx-=dl*q;c.h-=dy*q;}
    if(Math.abs(dx)<.85&&Math.abs(dl)<.95&&Math.abs(dy)<1.05){c.x=-1e9;G.coins+=G.pw.dbl>0?2:1;A.sfx('coin');puff(G.x+.5,cy,G.px,2,0xffd95c,3);}
  }
  for(const p of G.ps)if(Math.abs(p.x-G.x)<.9&&Math.abs(p.cx-G.px)<1.1&&Math.abs(p.h-cy)<1.7){const u=A.UPS.find(u=>u.id===p.k);G.pw[p.k]=G.pm[p.k]=A.upDur(u);p.x=-1e9;G.cnt.pow++;A.sfx('pow');A.buzz(25);A.toast(u.n+'!',1300);}
  const cut=G.x-14;
  G.obs=G.obs.filter(o=>{if(o.x>cut&&!(o.gy<-6)&&!(o.gone&&o.x>G.x+90))return true;give(o);return false;});
  G.cs=G.cs.filter(c=>c.x>cut);G.ps=G.ps.filter(p=>{if(p.x>cut)return true;if(p.mesh)scene.remove(p.mesh);return false;});
  fxStep(dt);
}
function revive(){G.obs=G.obs.filter(o=>{if(o.x>G.x+24||o.x<G.x-3)return true;give(o);return false;});G.shake=0;}

/* ---------- Bild ---------- */
let isReal=false,time=0,intro=1,mx=0,pk='',P={},slow=0,cnt=0,pr=2;
const col=(o,h)=>o.setStyle(h),cp=new THREE.Vector3(),cl=new THREE.Vector3(),tc=new THREE.Color();
const mix=(a,b,t)=>'#'+new THREE.Color(a).lerp(new THREE.Color(b),t).getHexString();
function palette(m){
  const q=m/400,i=Math.floor(q),f=clamp((q-i-.88)/.12,0,1),a=A.BIO[i%4],b=A.BIO[(i+1)%4],key=i%4+':'+(f*30|0);P.i=(f>.5?i+1:i)%4;
  if(key===pk)return;pk=key;const c=k=>mix(a[k],b[k],f);P.night=lerp(a.night,b.night,f);
  const low=c('low'),win=x=>x.n==='Winterwald'?'#d8ecf0':x.tree,win2=x=>x.n==='Winterwald'?'#8fc0c0':x.tree2;
  canvas.style.background='linear-gradient('+c('sky')+' 0%,'+low+' 48%)';col(scene.fog.color,low);
  col(grass.material.color,c('grass'));col(way.material.color,mix(mix(a.dirt,b.dirt,f),'#ffe2b8',.38));
  col(leafM.color,mix(win(a),win(b),f));col(leafM2.color,mix(win2(a),win2(b),f));col(trunkM.color,c('trunk'));
  col(hA.material.color,c('hill'));col(hB.material.color,c('hill2'));col(sun.material.color,c('sun'));col(halo.material.color,c('sun'));
  hemi.intensity=lerp(2.1,1.65,P.night);sunL.intensity=lerp(1.6,1.1,P.night);cloudT.a.material.opacity=lerp(.9,.18,P.night);
  col(wea.material.color,['#ffc4dc','#ff9a2e','#ffffff','#e9ff8a'][P.i]);
}
function row(off,gap,z0,z1,fn){for(let i=Math.floor((off-z1)/gap);i*gap<off-z0;i++)fn(i,off-i*gap);}
let real=null;
function render(dt){
  if(A.real){if(!real){real=window.makeFoxReal(R,api,A);}if(!isReal){isReal=true;size();}return real.render(dt);}
  if(isReal){isReal=false;R.shadowMap.enabled=false;size();}
  const menu=A.mode==='menu',hold=A.mode==='pause'||A.mode==='over';let hint='';
  if(menu){mx+=dt*8;time+=dt;G.x=0;G.ph+=dt*13;}
  if(A.skin().id!==foxId)makeFox(A.skin());
  const off=1000+(menu?mx:G.x+mx);palette(menu?0:G.m);
  // Kamera: im Startbild von vorn, beim Losrennen schwenkt sie hinter den Fuchs
  intro=clamp(intro+(menu?dt*2:-dt*1.5),0,1);const e=intro*intro*(3-2*intro),port=cam.aspect<1;
  const ang=Math.PI*e*.86,rad=lerp(port?7.6:6.6,port?7:7.2,e),cx=G.px*.72*(1-e);
  cp.set(cx+Math.sin(ang)*rad,lerp(4.1+G.h*.22,1.7,e),Math.cos(ang)*rad);cl.set(cx,lerp(1.25+G.h*.3,port?1.5:1.55,e),lerp(-6,0,e));
  if(G.shake>0){G.shake=Math.max(0,G.shake-dt*3);cp.x+=rnd(-.25,.25)*G.shake;cp.y+=rnd(-.2,.2)*G.shake;}
  cam.position.copy(cp);cam.lookAt(cl);const fov=port?lerp(70,58,e):lerp(56,46,e);if(Math.abs(cam.fov-fov)>.01){cam.fov=fov;cam.updateProjectionMatrix();}
  uB.value.x=menu?0:Math.sin(G.x*.006)*.0012*(1-e);
  // Boden und Himmel
  grassT.offset.y=pathT.offset.y=(off/TL)%1;
  const back=e>.5?-1:1;sun.position.set(cp.x+(back>0?34:-30),port?48:36,cp.z-128*back);halo.position.copy(sun.position);halo.position.z-=back;sun.lookAt(cp);halo.lookAt(cp);
  hA.position.set(cp.x,-4,cp.z);hB.position.copy(hA.position);
  const z0=e>.5?-30:-104,z1=e>.02?62:9;
  for(const t of [roundT,pineT,trunkT,bushT,tuftT,flowT,shadT,cloudT,coinT,fxT])t.start();
  row(off,6.2,z0,z1,(i,d)=>{for(const s of [-1,1]){const h=hash(i*2+(s>0?500:0)),z=-(-d)*1,x=s*(6.4+hash(i*7+s)*2.6+(hash(i*3+s)>.55?5.5:0)),k=.85+h*.5,zz=z+h*3;
    (hash(i*11+s)>.5?pineT:roundT).put(x,0,zz,h*6,k);trunkT.put(x,0,zz,h*6,k);shadT.put(x+.5,.04,zz,0,1.5*k);}});
  row(off,4.4,z0,z1,(i,d)=>{const s=i%2?1:-1,h=hash(i+900);bushT.put(s*(5+h*1.3),0,d,h*6,.8+h*.5);});
  row(off,1.5,Math.max(z0,-60),z1,(i,d)=>{const s=i%2?1:-1,h=hash(i+77);tuftT.put(s*(3.75+h*.5),0,d,h*6,1+h*.5);if(P.i!==2&&i%5===0)flowT.put(-s*(4.3+h*3),0,d+.5,h*5,1+h*.6);});
  for(let i=0;i<12;i++){const w=260;cloudT.put(((hash(i)*w+time*1.6)%w)-w/2,24+hash(i+30)*24,cp.z-back*(85+hash(i+60)*20),0,1.1+hash(i+4)*1.3);}
  // Hindernisse
  if(!menu)for(const o of G.obs){
    const z=-(o.x-G.x);if(z<-112)continue;if(!o.mesh)o.mesh=take(o.k);const m=o.mesh;
    if(o.hint&&-z<26&&-z>-1&&A.mode==='run')hint=o.hint;
    m.position.set(o.gone?o.cx:o.cx,o.gone?o.gy:0,z);if(o.gone)m.rotation.x-=dt*9;
    if(o.k==='pilz'){const q=o.sq>0?1-Math.sin(o.sq*Math.PI)*.45:1;m.scale.set(2-q,q,2-q);}
    if(o.k==='igel'){m.rotation.z=Math.sin(time*13)*.1;}
    if(o.k==='korb')m.rotation.y=Math.sin(time*2+o.x)*.25;
    if(o.k==='eule'){m.position.y+=Math.sin(time*5)*.06;const w=Math.sin(time*15)*.6;m.userData.w0.rotation.z=w;m.userData.w1.rotation.z=-w;}
    if(o.b[4]&&!o.gone)shadT.put(o.cx,.05,z,0,o.b[4]);
  }
  if(!menu){for(const c of G.cs){const z=-(c.x-G.x);if(z>-100&&z<8)coinT.put(c.cx,c.h,z,time*3.4+c.x*.25,1);}
    for(const p of G.ps){if(!p.mesh){p.mesh=new THREE.Mesh(powG,PM[p.k]);p.mesh.frustumCulled=false;scene.add(p.mesh);}p.mesh.position.set(p.cx,p.h+Math.sin(time*4)*.15,-(p.x-G.x));shadT.put(p.cx,.05,-(p.x-G.x),0,.5);}}
  // Fuchs
  const vis=!(G.inv>0&&!G.dead&&(time*14|0)%2);fox.visible=vis;
  const du=G.duck>0&&!G.dead,ph=G.ph,an=G.air&&!G.dead;
  fox.position.set(G.px,G.fell?Math.max(G.h,-2.2):G.h,0);fox.rotation.set(0,0,0);bodyG.rotation.set(0,0,0);bodyG.position.set(0,0,0);
  if(!menu){fox.rotation.y=-(G.vxs||0)*.5;fox.rotation.z=-(G.vxs||0)*.16;}
  if(G.flip>0){bodyG.position.y=.7;bodyG.rotation.x=-G.flip*TAU*-1;const a=bodyG.rotation.x;bodyG.position.set(0,.7-.7*Math.cos(a),-.7*Math.sin(a));}
  if(G.dead&&!G.fell){const a=Math.min(1,G.dead*2.5);fox.rotation.z=a*1.35;fox.position.y+=a*.3;fox.rotation.y=a*.5;}
  const bob=an||G.dead?0:Math.abs(Math.sin(ph))*.09,sq=G.sq*.16;
  fox.scale.set(du?1.12:1+sq*.6,du?.54:1-sq,du?1.15:1);F.body.position.y=bob;F.body.rotation.x=an?.0:Math.sin(ph*2)*.05;
  F.head.position.y=1+bob*.6+(du?.05:0);F.head.rotation.set(an?.12:Math.sin(ph*2+1)*.05,menu?Math.sin(time*.9)*.25:0,0);
  F.scarf.position.y=.84+bob*.8;F.flag.position.y=.95+bob*.8;F.flag.rotation.set(.25+Math.sin(ph*2.2)*.3,Math.sin(ph*1.3)*.25,0);
  F.tail.position.y=.72+bob;F.tail.rotation.set((du?1.5:an?clamp(1.15+G.vh*.03,.7,1.6):.95)+Math.sin(ph*2)*.08,0,Math.sin(ph)*.24);
  F.legs.forEach((l,i)=>{const fr=i<2;l.rotation.x=du?(fr?1.3:-1.3):an?(fr?1:-1):G.dead?(fr?.9:-.9):Math.sin(ph+(fr?0:2.4)+(i%2)*.6)*.95;l.position.y=.5+bob*.6;});
  if(!G.fell&&vis){const s=clamp(1-G.h/9,.45,1);shadT.put(G.px,.055,.05,0,.62*s,1,.9*s);}
  shield.visible=!menu&&G.pw.shd>0&&!G.dead;shield.position.set(G.px,G.h+.75,0);shield.scale.setScalar(1+Math.sin(time*6)*.03);
  let fi=0;for(const f of G.fx){const a=1-f.t/f.l;fxT.put(f.cx,f.h,-(f.x-G.x),f.t*9,f.r*a*1.6);if(fi<70)fxT.a.setColorAt(fi++,tc.set(f.c));}
  if(fi)fxT.a.instanceColor.needsUpdate=true;
  for(const t of [roundT,pineT,trunkT,bushT,tuftT,flowT,shadT,cloudT,coinT,fxT])t.end();
  // Bluetenblaetter, Laub, Schnee, Gluehwuermchen
  const sp=[.7,1.5,2,.15][P.i],nw=[30,70,90,45][P.i];
  for(let i=0;i<WN;i++){const j=i*3;wP[j]=i<nw?cp.x+(hash(i)-.5)*22+Math.sin(time+i)*.6:0;wP[j+1]=i<nw?8-((hash(i+200)*8+time*sp*(.6+hash(i+9)))%8):-50;wP[j+2]=cp.z-back*(2+((hash(i+400)*24-(menu?0:off)*(.8+hash(i)*.4))%24+24)%24);}
  wG.attributes.position.needsUpdate=true;
  R.render(scene,cam);
  // Langsames Handy: Aufloesung schrittweise senken
  if(!hold&&dt>0&&A.auto){slow+=dt;if(++cnt===90){if(slow/90>.0235&&pr>1){pr=Math.max(1,pr-.35);size();}slow=cnt=0;}}
  return hint;
}
function size(){const w=innerWidth||360,h=innerHeight||640;R.setPixelRatio(Math.min(devicePixelRatio||1,isReal?real.prNow():pr));R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();}
size();
const api={start,step,render,size,jump,duck,side,revive,info:()=>R.info.render,get G(){return G;},BOX,setPr(){size();},get real(){return real;}};
return api;
};
