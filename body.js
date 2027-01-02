/* Court to Crown: the players' bodies. One skinned person: skin, face, hair, kit and shoes on a light skeleton.
   Shapes come from body-data.js (MakeHuman assets, CC0 1.0). Needs three.min.js. */
window.Body=(()=>{
const T=THREE,D=BodyData,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),Q=()=>new T.Quaternion(),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,k)=>a+(b-a)*k,smooth=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
const J=Object.fromEntries(Object.entries(D.joints).map(([k,v])=>[k,V(...v)])),N=Object.fromEntries(D.bones.map((b,i)=>[b,i])),COUNT=D.bones.length;
const SKIN=['#f6cdb0','#e2a67c','#c4875a','#9a5f38','#6d4128','#43281b'];
/* ---------- data ---------- */
const bytes=s=>{const b=atob(s),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a};
// Test the posed hand surface, including triangle interiors. Translate the
// four hand joints together so finger articulation and skin weights survive.
function clearGrip(g,m,side,ball,wrist){
 const cache=g.userData.gripCache ||= {};
 let c=cache[side];
 if(!c){
  const ids=['hand','fA','fB','thumb'].map(k=>N[k+side]),a=g.attributes,
   j=a.skinIndex.array,w=a.skinWeight.array,p=a.position.array,idx=g.index.array,
   vertices=[],faces=[],points=[],weights=[],map=new Map();
  function add(i){
   if(map.has(i))return map.get(i);
   const v=vertices.length;map.set(i,v);vertices.push(i);points.push(V());
   let sum=0;for(let k=i*4;k<i*4+4;k++)if(ids.includes(j[k]))sum+=w[k]/255;
   weights.push(sum);return v
  }
  for(let i=0;i<idx.length;i+=3){
   const x=p[idx[i]*3]*(side==='L'?1:-1);
   if(x<.485)continue;
   const u=add(idx[i]),v=add(idx[i+1]),z=add(idx[i+2]);
   if(Math.min(weights[u],weights[v],weights[z])>.5)faces.push(u,v,z)
  }
  c=cache[side]={ids,j,w,p,vertices,faces,points,weights,tri:new T.Triangle(),q:V(),dir:V()}
 }
 const {ids,j,w,p,vertices,faces,points,weights,tri,q,dir}=c;
 for(let v=0;v<vertices.length;v++){
  const i=vertices[v],x=p[i*3],y=p[i*3+1],z=p[i*3+2],a=points[v].set(0,0,0);
  for(let k=i*4;k<i*4+4;k++){
   if(!w[k])continue;
   const l=j[k]*16,t=w[k]/255;
   a.x+=t*(m[l]*x+m[l+4]*y+m[l+8]*z+m[l+12]);
   a.y+=t*(m[l+1]*x+m[l+5]*y+m[l+9]*z+m[l+13]);
   a.z+=t*(m[l+2]*x+m[l+6]*y+m[l+10]*z+m[l+14]);
  }
 }
 for(let pass=0;pass<6;pass++){
  let best=.1223**2;
  for(let k=0;k<faces.length;k+=3){
   tri.a=points[faces[k]];tri.b=points[faces[k+1]];tri.c=points[faces[k+2]];
   tri.closestPointToPoint(ball,q);const d=q.distanceToSquared(ball);
   if(d<best){best=d;dir.subVectors(q,ball)}
  }
  if(best>=.1223**2||best<1e-10)break;
  dir.setLength(Math.min(.009,.1224-Math.sqrt(best)));
  for(const id of ids){const l=id*16;m[l+12]+=dir.x;m[l+13]+=dir.y;m[l+14]+=dir.z}
  wrist.add(dir);
  for(let v=0;v<points.length;v++)points[v].addScaledVector(dir,weights[v])
 }
}

const opened={};
function open(n){
 if(opened[n])return opened[n];
 const d=D.parts[n],o=opened[n]={n:d.n,p:new Int16Array(bytes(d.p).buffer),j:bytes(d.j),w:bytes(d.w),b:d.b&&new Int8Array(bytes(d.b).buffer),c:new Uint16Array(bytes(d.c).buffer),t:new Int16Array(bytes(d.t).buffer),i:new Uint16Array(bytes(d.i).buffer),s:d.s&&bytes(d.s)};
 if(d.m)Object.assign(o,{mi:new Uint16Array(bytes(d.mi).buffer),m:new Int8Array(bytes(d.m).buffer),mk:d.mk,ms:d.ms});
 return o;
}
const crossed=(p,tri,c)=>{ // smooth normals on the welded surface
 const n=new Float32Array(p.length);
 for(let k=0;k<tri.length;k+=3){
  const a=c[tri[k]]*3,b=c[tri[k+1]]*3,d=c[tri[k+2]]*3,ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2],vx=p[d]-p[a],vy=p[d+1]-p[a+1],vz=p[d+2]-p[a+2],x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;
  for(const i of [a,b,d]){n[i]+=x;n[i+1]+=y;n[i+2]+=z}
 }
 for(let i=0;i<n.length;i+=3){const l=Math.hypot(n[i],n[i+1],n[i+2])||1;n[i]/=l;n[i+1]/=l;n[i+2]/=l}
 return n;
};
const spread=(a,c,k)=>{const o=new Float32Array(c.length*k);for(let i=0;i<c.length;i++)for(let j=0;j<k;j++)o[i*k+j]=a[c[i]*k+j];return o};
const cache=new Map();
/** Geometry of one part for one person: face shape and build are mixed in here, moods stay as live morphs. */
function geometry(n,look,cut){
 const key=n+'|'+look.key+(cut?'|'+cut:'');
 let g=cache.get(key);if(g){g.users++;return g}
 const o=open(n),p=new Float32Array(o.n*3);
 for(let i=0;i<p.length;i++)p[i]=o.p[i]/16000+(o.b?o.b[i]/4000*look.build:0);
 const shape=(name,k,to)=>{const s=o.ms?o.ms.indexOf(name):-1;if(s<0||!k)return false;const at=s*o.mi.length*3;for(let i=0;i<o.mi.length;i++)for(let j=0;j<3;j++)to[o.mi[i]*3+j]+=o.m[at+i*3+j]*o.mk*k;return true};
 for(const name in look.face)shape(name,look.face[name],p);
 let tri=o.i;
 if(cut==='sleeve'){ // nothing of the arm is drawn under a shooting sleeve
  const A=J.uarmR,B=J.farmR,C=J.handR,q=V(),e=V().subVectors(B,A),f=V().subVectors(C,B),el=e.lengthSq(),fl=f.lengthSq(),in1=o.under||=(()=>{const u=new Uint8Array(o.n);for(let i=0;i<o.n;i++){q.set(o.p[i*3]/16000,o.p[i*3+1]/16000,o.p[i*3+2]/16000);if(q.x>-.2)continue;const a=V().subVectors(q,A).dot(e)/el,b=V().subVectors(q,B).dot(f)/fl;u[i]=a>.6&&(b<.82)?1:0}return u})(),keep=[];
  for(let k=0;k<tri.length;k+=3)if(!(in1[o.c[tri[k]]]&&in1[o.c[tri[k+1]]]&&in1[o.c[tri[k+2]]]))keep.push(tri[k],tri[k+1],tri[k+2]);tri=new Uint16Array(keep);
 }else if(cut){const keep=[];for(let k=0;k<tri.length;k+=3){const up=i=>{const a=o.c[tri[k+i]]*3;return p[a+1]>1.525};if(!(up(0)&&up(1)&&up(2)))keep.push(tri[k],tri[k+1],tri[k+2])}tri=new Uint16Array(keep)}
 g=new T.BufferGeometry();const nor=crossed(p,o.i,o.c),A=(name,a,k,norm)=>g.setAttribute(name,new T.BufferAttribute(a,k,norm));
 A('position',spread(p,o.c,3),3);A('normal',spread(nor,o.c,3),3);
 const uv=new Float32Array(o.t.length);for(let i=0;i<uv.length;i++)uv[i]=o.t[i]/8192;A('uv',uv,2);
 const J4=new Uint8Array(o.c.length*4),W4=new Uint8Array(o.c.length*4);for(let i=0;i<o.c.length;i++)for(let j=0;j<4;j++){J4[i*4+j]=o.j[o.c[i]*4+j];W4[i*4+j]=o.w[o.c[i]*4+j]}
 A('skinIndex',J4,4);A('skinWeight',W4,4,true);g.setIndex(new T.BufferAttribute(tri,1));
 if(o.s)g.userData.scalp=o.s,g.userData.corner=o.c;
 if(o.ms&&o.ms.includes('blink')&&n!=='eyes'){
  g.morphAttributes.position=[];g.morphAttributes.normal=[];g.morphTargetsRelative=true;
  for(const name of D.ex){const d=new Float32Array(p.length);shape(name,1,d);const q=p.map((v,i)=>v+d[i]),m=crossed(q,o.i,o.c).map((v,i)=>v-nor[i]);g.morphAttributes.position.push(new T.BufferAttribute(spread(d,o.c,3),3));g.morphAttributes.normal.push(new T.BufferAttribute(spread(m,o.c,3),3))}
 }
 g.boundingSphere=new T.Sphere(V(0,1,0),6);g.users=1;g.key51=key;cache.set(key,g);return g;
}
const letGo=g=>{if(--g.users<1){cache.delete(g.key51);g.dispose()}};
/* ---------- pictures ---------- */
const art={},waiting=[];
const picture=n=>art[n]||=(()=>{const t=new T.Texture();t.anisotropy=8;t.wrapS=t.wrapT=T.ClampToEdgeWrapping;t.image=canvas(1,1,c=>{if(n.startsWith('skin')){c.fillStyle='#999';c.fillRect(0,0,1,1)}});t.needsUpdate=true;waiting.push(new Promise(ok=>{const i=new Image();i.onload=()=>{t.dispose();t.image=i;t.needsUpdate=true;ok()};i.onerror=ok;i.src=(window.BodyArt&&BodyArt[n])||'models/body/'+n+'.webp?v=51'}));return t})();
const canvas=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);return c};
const tex=(w,h,f,rep)=>{const t=new T.CanvasTexture(canvas(w,h,f));t.anisotropy=8;if(rep)t.wrapS=T.RepeatWrapping;return t};
const shade=(h,k)=>'#'+new T.Color(h).multiplyScalar(k).getHexString();
const seeded=s=>()=>(s=(s*16807)%2147483647)/2147483647;
const once={};
/** height map of worn cloth: soft folds plus the tiny holes of sports mesh */
const cloth=kind=>once[kind]||=tex(1024,512,(c,w,h)=>{
 const r=seeded(kind==='shirt'?31:67);c.fillStyle='#808080';c.fillRect(0,0,w,h);c.lineCap='round';c.filter='blur(7px)';
 for(let i=0;i<(kind==='shirt'?46:54);i++){
  const x=r()*w,y=r()*h,l=60+r()*170,a=kind==='shirt'?(r()-.5)*1.1+(y>h*.6?.0:.5*Math.sign(r()-.5)):(r()-.5)*.35,dx=Math.sin(a)*l,dy=Math.cos(a)*l*(kind==='shirt'?.6:1.1),o=.10+r()*.2;
  for(const wrap of [-w,0,w])for(const [off,col] of [[-7,'255,255,255'],[7,'0,0,0']]){c.strokeStyle='rgba('+col+','+o+')';c.lineWidth=9+r()*9;c.beginPath();c.moveTo(x+wrap+off,y);c.quadraticCurveTo(x+wrap+off+dx*.2+12,y+dy*.5,x+wrap+off+dx,y+dy);c.stroke()}
 }
 c.filter='none';c.fillStyle='rgba(0,0,0,.20)';for(let y=0;y<h;y+=5)for(let x=(y/5%2)*3;x<w;x+=6)c.fillRect(x,y,2,2);
},true);
const ribs=()=>once.ribs||=tex(256,64,(c,w,h)=>{for(let x=0;x<w;x+=4){c.fillStyle='#b8b8b8';c.fillRect(x,0,4,h);c.fillStyle='#5a5a5a';c.fillRect(x,0,1.4,h)}},true);
const weave=()=>once.weave||=tex(128,128,(c,w,h)=>{c.fillStyle='#888';c.fillRect(0,0,w,h);for(let y=0;y<h;y+=4)for(let x=0;x<w;x+=4){c.fillStyle=(x+y)%8?'#aaa':'#555';c.fillRect(x,y,3,3)}},true);
/** printed jersey: 1.02 m around, .54 m tall; x 0 is the chest, the middle is the back */
const jersey=(av,JERSEY,away,label,fine)=>{const W=fine?2048:1024,H=W/2,m=W/1.02,j=JERSEY[av[3]],pale=[2,3].includes(av[3]),ink=pale?'#10182c':'#fffaf0',deep=shade(j,pale?.8:.55),edge=pale?'#ffffff':'#0c1020';
 return tex(W,H,(c)=>{
  c.fillStyle=j;c.fillRect(0,0,W,H);
  let g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,'rgba(255,255,255,.07)');g.addColorStop(.6,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.16)');c.fillStyle=g;c.fillRect(0,0,W,H);
  for(let k=0;k<26;k++){c.fillStyle=k%2?'rgba(255,255,255,.022)':'rgba(0,0,0,.03)';c.fillRect(0,k*H/26,W,H/52)}
  // side panels with a slim double piping
  for(const x of [W*.25,W*.75]){const a=.052*m,b=.092*m,p=new Path2D('M'+(x-a)+' 0L'+(x+a)+' 0Q'+(x+a*.8)+' '+H*.5+' '+(x+b)+' '+H+'L'+(x-b)+' '+H+'Q'+(x-a*.8)+' '+H*.5+' '+(x-a)+' 0Z');c.fillStyle=deep;c.fill(p);c.lineWidth=.007*m;c.strokeStyle=ink;c.stroke(p);
   c.save();c.clip(p);c.strokeStyle='rgba(255,255,255,.10)';c.lineWidth=.004*m;for(let y=-20;y<H+40;y+=.022*m){c.beginPath();c.moveTo(x-b,y+.05*m);c.lineTo(x,y);c.lineTo(x+b,y+.05*m);c.stroke()}c.restore()}
  const word=(t,x,y,size,wide,line)=>{c.font='400 '+size*m+'px Anton,Impact,sans-serif';c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';c.save();c.translate(x,y);const k=Math.min(1,wide*m/c.measureText(t).width);c.scale(k,1);c.strokeStyle=edge;c.lineWidth=line*2.1*m;c.strokeText(t,0,0);c.strokeStyle=deep;c.lineWidth=line*m;c.strokeText(t,0,0);c.fillStyle=ink;c.fillText(t,0,0);
   c.globalCompositeOperation='source-atop';c.restore()};
  const name=(away?'RIVALS':label||'CTC')+'';
  for(const x of [0,W]){word(name,x,H*.40,.062,.27,.006);word(av[5]+'',x,H*.655,.165,.25,.012)}
  word(name,W/2,H*.26,.05,.25,.005);word(av[5]+'',W/2,H*.57,.225,.3,.014);
 },true)};
const shortsArt=(j,pale)=>tex(1024,1024,(c,w,h)=>{const ink=pale?'#10182c':'#fffaf0',deep=shade(j,pale?.8:.55);
 c.fillStyle=j;c.fillRect(0,0,w,h);const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'rgba(0,0,0,.2)');g.addColorStop(.2,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.12)');c.fillStyle=g;c.fillRect(0,0,w,h);
 c.fillStyle=deep;c.fillRect(0,0,w,h*.085);c.fillStyle='rgba(255,255,255,.08)';for(let x=0;x<w;x+=8)c.fillRect(x,0,3,h*.085);
 const x=w*.75,p=new Path2D('M'+(x-64)+' '+h*.085+'L'+(x+64)+' '+h*.085+'Q'+(x+40)+' '+h*.6+' '+(x+120)+' '+h+'L'+(x-120)+' '+h+'Q'+(x-40)+' '+h*.6+' '+(x-64)+' '+h*.085+'Z');c.fillStyle=deep;c.fill(p);c.strokeStyle=ink;c.lineWidth=11;c.stroke(p);
 c.fillStyle=ink;c.fillRect(0,h-34,w,12);c.fillStyle=deep;c.fillRect(0,h-22,w,22);
 c.strokeStyle='rgba(0,0,0,.2)';c.lineWidth=2;c.setLineDash([8,6]);c.beginPath();c.moveTo(0,h-42);c.lineTo(w,h-42);c.stroke();
},true);
/* shoe pictures follow the flat pattern of the upper: toe at the bottom, heel at both top corners */
const shoeArt=()=>once.shoe||=tex(1024,1024,(c,w,h)=>{
 c.fillStyle='#f4f4f4';c.fillRect(0,0,w,h);const X=x=>x*w,Y=y=>y*h; // knit upper
 for(let y=0;y<h;y+=6)for(let x=(y/6%2)*4;x<w;x+=8){c.fillStyle='rgba(0,0,0,.13)';c.fillRect(x,y,3,3)}
 c.fillStyle='#b9b9b9';c.fill(new Path2D('M0 330 L190 300 Q300 640 300 1024 L0 1024Z'));c.fill(new Path2D('M1024 330 L770 300 Q690 640 700 1024 L1024 1024Z'));
 c.fillStyle='#8d8d8d';c.beginPath();c.ellipse(X(.485),Y(.965),X(.24),Y(.115),0,0,7);c.fill();
 c.strokeStyle='rgba(0,0,0,.35)';c.lineWidth=4;c.setLineDash([10,7]);c.beginPath();c.ellipse(X(.485),Y(.965),X(.255),Y(.13),0,Math.PI,0);c.stroke();c.setLineDash([]);
 c.save();c.strokeStyle='#eee';c.lineWidth=13;c.lineCap='round';
 for(const side of [-1,1])for(let i=0;i<3;i++){
  const start=490+side*(230+i*54);c.beginPath();c.moveTo(start,372);c.quadraticCurveTo(start-side*66,521,start-side*34,643);c.stroke()
 }
 c.restore();
 c.fillStyle='#777';c.fill(new Path2D('M400 420 Q490 380 580 420 L560 740 Q490 780 425 740Z')); // tongue
});
const laceArt=()=>once.lace||=tex(1024,1024,(c,w,h)=>{
 c.clearRect(0,0,w,h);c.lineCap='round';c.strokeStyle='#fff';
 for(let i=0;i<7;i++){const y=450+i*42,k=1-i*.045;c.lineWidth=13;for(const s of [-1,1]){c.beginPath();c.moveTo(490-s*92*k,y);c.quadraticCurveTo(490,y+26,490+s*92*k,y+38);c.stroke()}}
 // side mark: three rising bars, our own pattern
 for(const s of [-1,1])for(let i=0;i<3;i++){c.fillStyle='#fff';c.save();c.translate(490+s*(205+i*34),700-i*20);c.rotate(-s*.42);c.fillRect(-9,-62-i*16,18,124+i*20);c.restore()}
 c.lineWidth=9;c.strokeStyle='#ffffffcc';c.beginPath();c.moveTo(330,430);c.quadraticCurveTo(385,640,405,800);c.moveTo(650,430);c.quadraticCurveTo(595,640,575,800);c.stroke();
});
/* ---------- materials ---------- */
const std=o=>new T.MeshStandardMaterial({roughness:.8,metalness:0,envMapIntensity:.45,...o});
function skinMaterial(tone,dark,freckled){
 const m=std({map:picture(dark?'skin-dark':'skin-light'),roughness:dark?.59:.65,envMapIntensity:dark?.48:.33,vertexColors:true});
 m.bumpMap=m.map;m.bumpScale=.0012;m.color.set(tone).multiplyScalar(1/(dark?.64:.71));
 m.onBeforeCompile=s=>{ // light bleeds a little through skin, and it reddens where it does
  if(freckled){ // irregular dots over the nose and cheeks, fixed to the face at rest
   s.vertexShader='varying vec3 vRest;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvRest=position;');
   s.fragmentShader='varying vec3 vRest;\nfloat dots(vec2 p){vec2 c=floor(p);float d=0.;for(int i=-1;i<2;i++)for(int j=-1;j<2;j++){vec2 q=c+vec2(i,j);vec3 r=fract(sin(vec3(dot(q,vec2(127.1,311.7)),dot(q,vec2(269.5,183.3)),dot(q,vec2(419.2,371.9))))*43758.5);d=max(d,step(.42,r.z)*(1.-smoothstep(.12,.17+.16*r.z,length(p-q-r.xy))));}return d;}\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n{float w=smoothstep(.075,.1,vRest.z)*smoothstep(1.566,1.582,vRest.y)*(1.-smoothstep(1.6,1.616,vRest.y))*(1.-smoothstep(.042,.06,abs(vRest.x)));diffuseColor.rgb*=1.-.4*w*dots(vRest.xy*210.)*vec3(.7,1.,1.15);}');
  }
  s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_end>','#include <lights_fragment_end>\nreflectedLight.directDiffuse+=diffuseColor.rgb*vec3(.085,.036,.023)*(1.-.55*abs(dot(normal,normalize(vViewPosition))));');
 };
 m.customProgramCacheKey=()=>'skin51'+(freckled?'f':'');
 return m;
}
const STYLE=['short04','afro01','ponytail01','short03','long01','short02'],MORE=[null,'bob02','braid01','short01',''];
/** hair of one person; an empty name is a shaved head */
const mane=av=>av[6]?.[4]?MORE[av[6][4]]:STYLE[av[1]]||STYLE[0];
const gear=av=>{const n=av[6]?.[6]||0;return {band:n?n===1||n===3:!!av[4],sleeve:n?n===2||n===3:!!av[4]}};
/** how much beard grows at one point of the face at rest: 1 stubble, 2 goatee, 3 full */
function whiskers(kind,x,y,z){
 const a=Math.abs(x),S=(from,to,v)=>{const k=clamp((v-from)/(to-from),0,1);return k*k*(3-2*k)};
 const lips=(1-S(.021,.027,a))*S(1.531,1.535,y)*(1-S(1.559,1.562,y))*S(.12,.13,z),front=S(.03,.05,z)*S(1.478,1.496,y);
 const lip=S(1.558,1.562,y)*(1-S(1.57,1.575,y))*(1-S(.026,.034,a))*S(.125,.14,z);
 const chin=(1-S(.026,.036,a))*(1-S(1.553,1.565,y))*S(.085,.11,z)*S(1.488,1.5,y);
 // The cheek line climbs from the corner of the mouth to the sideburn.
 const cheek=front*(1-S(-.006,.006,y-(1.552+Math.max(0,a-.03)*1.35)));
 return (1-lips)*(kind===2?Math.max(lip,chin)*.86:Math.max(lip,cheek)*(kind===1?.4:.88));
}
/** who this is: a face mixed from the avatar numbers, the same every time */
function person(av,ex,seed=0){
 const n=(av[0]*7+av[1]*5+av[2]*3+(av[5]||0)*11+seed*13)>>>0,pick=(k,list)=>list[(n*k+(n>>2))%list.length],dark=av[0]>2,face={};
 if(dark){face.african=.75;face.caucasian=.1}else if(av[0]===2){face.asian=.45;face.african=.25}else{face.caucasian=.8}
 face[pick(1,['square','oval','round','square'])]=pick(3,[.5,.8,.65]);
 face[pick(5,['nose','hump','jaw','lips'])]=pick(2,[.4,.6,.3]);if(pick(3,[0,1]))face.jaw=(face.jaw||0)+.35;
 let build=pick(1,[-.35,0,.35,.6,.15]),brow=pick(1,[1,4]);const l=av[6];
 // What the player picked in the editor goes over the automatic mix.
 if(l){
  if(l[0]){for(const k of ['square','oval','round','jaw'])delete face[k];Object.assign(face,[,{square:.85},{oval:.9},{round:.85},{square:.45,jaw:.75},{oval:.6,round:-.35}][l[0]])}
  if(l[1]){for(const k of ['nose','hump','lips'])delete face[k];Object.assign(face,[,{nose:-.3},{nose:.75},{hump:.7},{lips:.75},{nose:-.45,lips:-.3}][l[1]])}
  if(l[2])build=[,-.45,-.1,.25,.6,.95][l[2]];if(l[3])brow=[,1,4][l[3]];
 }
 return {face,build,dark,brow,key:n+'.'+av[0]+'.'+av[1]+(l?'.'+l.join(''):'')};
}
/* ---------- the skeleton ---------- */
const X1=V(),Y1=V(),Z1=V(),M1=new T.Matrix4();
const frame=(y,z,q=Q())=>{Y1.copy(y).normalize();Z1.copy(z).addScaledVector(Y1,-Y1.dot(z));if(Z1.lengthSq()<1e-8)Z1.set(0,0,1).addScaledVector(Y1,-Y1.z);Z1.normalize();X1.crossVectors(Y1,Z1);return q.setFromRotationMatrix(M1.makeBasis(X1,Y1,Z1))};
const bend=(a,k,b)=>{const d=V().subVectors(b,a).normalize(),p=V().subVectors(k,a);return p.addScaledVector(d,-p.dot(d))};
const knee=(a,b,l1,l2,pole)=>{const d=V().subVectors(b,a);let L=d.length();d.normalize();if(L>l1+l2-.002){L=l1+l2-.002;b.copy(a).addScaledVector(d,L)}if(L<.12){L=.12;b.copy(a).addScaledVector(d,L)}const k=(l1*l1-l2*l2+L*L)/(2*L),h=Math.sqrt(Math.max(0,l1*l1-k*k)),p=pole.clone().addScaledVector(d,-pole.dot(d)).normalize();return {at:V().copy(a).addScaledVector(d,k).addScaledVector(p,h),pole:p}};
const HIP=V(0,.946,-.008),CHEST=V(0,.935,.018),HEADAT=V().subVectors(J.head,CHEST),NECKAT=V().subVectors(J.neck,CHEST),REST={};
for(const x of 'LR'){
 const s=x==='L'?1:-1,j=n=>J[n+x],arm=bend(j('uarm'),j('farm'),j('hand')),f=V().subVectors(j('fA'),j('hand')),a=V().subVectors(j('k2'),j('k5')),palm=s>0?V().crossVectors(f,a):V().crossVectors(a,f);
 REST[x]={uarm:frame(V().subVectors(j('farm'),j('uarm')),arm),farm:frame(V().subVectors(j('hand'),j('farm')),arm),hand:frame(f,palm),thigh:frame(V().subVectors(j('shin'),j('thigh')),V(0,0,1)),shin:frame(V().subVectors(j('foot'),j('shin')),V(0,0,1)),foot:Q().setFromAxisAngle(V(0,1,0),s*D.yaw),sole:V(j('foot').x,D.floor,j('foot').z)};
}
const ID=Q(),ONE=V(1,1,1),swingTwist=(q,y)=>{const d=q.x*y.x+q.y*y.y+q.z*y.z,t=new T.Quaternion(y.x*d,y.y*d,y.z*d,q.w);return t.lengthSq()<1e-8?Q():t.normalize()};
/* ---------- one player ---------- */
class Rig{
 /** kit: {JERSEY,HAIR,ghost,away,small,img,label,cartoon} */
 constructor(av,ex,k){
  const g=this.g=k.group,ghost=k.ghost,look=this.look=person(av,ex,k.away?3:0),skinTone=k.tone||SKIN[av[0]],dark=look.dark,j=k.JERSEY[av[3]],pale=[2,3].includes(av[3]),accent=window.Looks?.colours[av[6]?.[7]||0]||(av[3]===3?'#1a1a1d':'#f2efe9'),hairTone=k.HAIR[av[2]],hair=mane(av),wears=gear(av),beard=k.cartoon?0:av[6]?.[5]||0;
  this.meshes=[];this.own=[];this.side={L:{},R:{}};
  this.matrices=new Float32Array(COUNT*16);
  this.skeleton=new T.Skeleton(D.bones.map(()=>new T.Bone()));this.skeleton.boneMatrices=this.matrices;this.skeleton.update=()=>{if(this.skeleton.boneTexture)this.skeleton.boneTexture.needsUpdate=true};
  // three.js copies the matrices into a bigger texture array: from here on we write straight into that one.
  this.skeleton.computeBoneTexture();this.matrices=this.skeleton.boneMatrices;
  for(let i=0;i<COUNT;i++)M1.identity().toArray(this.matrices,i*16);
  const add=(n,m,shadow=true,cut)=>{
   const geo=geometry(n,look,cut),o=new T.SkinnedMesh(geo,ghost||m);
   o.bindMode='detached';o.bind(this.skeleton,new T.Matrix4());o.frustumCulled=false;o.castShadow=shadow&&!ghost;o.receiveShadow=!ghost;o.userData.part=n;g.add(o);this.meshes.push(o);
   if(ghost){o.renderOrder=3;const d=new T.SkinnedMesh(geo,k.veil);d.bindMode='detached';d.bind(this.skeleton,new T.Matrix4());d.frustumCulled=false;d.renderOrder=2;d.morphTargetInfluences=o.morphTargetInfluences;g.add(d)}
   else if(!this.own.includes(m))this.own.push(m);
   return o;
  };
  const headless=k.cartoon,skin=ghost?null:skinMaterial(skinTone,dark,ex[2]===3);
  const body=this.body=add('skin',skin,true,headless?'cut':gear(av).sleeve?'sleeve':'');this.skin=skin;
  if(!ghost){ // hair roots darken the scalp; the colour lives in the vertices
   const s=body.geometry.userData.scalp,c=body.geometry.userData.corner,col=new Float32Array(c.length*3),h=new T.Color(hairTone),sk=new T.Color(skinTone),mix=[h.r/sk.r,h.g/sk.g,h.b/sk.b].map(v=>clamp(v*(dark?1.8:1.25),.1,1.3)),keep=k.bald?0:hair===''?.5:hair==='afro01'?1:.9,at=body.geometry.attributes.position;
   for(let i=0;i<c.length;i++){const a=Math.max(s[c[i]]/255*keep,beard?whiskers(beard,at.getX(i),at.getY(i),at.getZ(i)):0);for(let q=0;q<3;q++)col[i*3+q]=lerp(1,mix[q],a)}
   if(!body.geometry.attributes.color)body.geometry.setAttribute('color',new T.BufferAttribute(col,3));
  }
  if(!headless){
   const hairy=(n,color,test=.34)=>std({map:picture(n),color,alphaTest:test,side:T.DoubleSide,roughness:.78,envMapIntensity:.22});
   const fine=(n,color)=>std({map:picture(n),color,transparent:true,alphaTest:.04,depthWrite:false,side:T.DoubleSide,roughness:.8,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
   if(!ghost){
    add('eyes',std({map:picture('eye'),color:'#e9e4df',roughness:.12,envMapIntensity:.9}),false);
    add('brow'+look.brow,fine('brow'+look.brow,shade(hairTone,.6)),false);
    add('lashes',fine('lashes','#ffffff'),false);
    add('teeth',std({color:'#cfc6b8',roughness:.35}),false);
   }
   if(!k.bald&&hair){
    const n=hair;
    const mane=add(n,ghost?null:hairy('hair-'+n,new T.Color(hairTone).multiplyScalar(1.28)));this.mane=mane;
   }
  }
  this.shirtMaterial=ghost||std({map:k.shirt,bumpMap:cloth('shirt'),color:0xe9ebef,bumpScale:.008,roughness:.86,side:T.DoubleSide,envMapIntensity:.3});
  add('jersey',this.shirtMaterial);add('piping',std({color:accent,bumpMap:ribs(),bumpScale:.002,side:T.DoubleSide}));
  add('shorts',std({map:ghost?null:shortsArt(shade(j,.97),pale),bumpMap:cloth('shorts'),color:0xe9ebef,bumpScale:.009,roughness:.85,side:T.DoubleSide,envMapIntensity:.3}));
  const knit=std({color:accent,bumpMap:ribs(),bumpScale:.0022,roughness:.92,envMapIntensity:.2});add('sock',knit);
  const kick=this.kick=ghost?{color:null}:std({color:k.kick,map:shoeArt(),bumpMap:shoeArt(),bumpScale:.002,roughness:.55,side:T.DoubleSide});
  add('shoe',ghost?null:kick);add('collar',ghost?null:kick);
  if(!ghost){
   const lace=std({color:accent,map:laceArt(),transparent:true,alphaTest:.3,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});add('shoe',lace,false);
   add('sole',std({color:'#dedbd2',roughness:.78}));
  }else add('sole',null);
  if(wears.sleeve)add('sleeve',std({color:av[3]===4?'#f2efe9':'#17161a',bumpMap:weave(),bumpScale:.0012,roughness:.6}));if(wears.band&&(!headless||k.bandOnCartoon))add('headband',std({color:accent,bumpMap:ribs(),bumpScale:.002,roughness:.95}));
  if(!ghost){add('bandL',knit);if(!wears.sleeve)add('bandR',knit)}
  this.mood=0;this.face=new Float32Array(D.ex.length);this.sway={L:0,R:0,tail:0,tx:0};this.now=0;
 }
 /** p: joints from the game's motion, in the player's own space (see Player.pose) */
 settle(p,o={}){
  const m=this.matrices,set=(b,at,q,rest,restQ=ID,scale=ONE)=>{ // live * inverse(rest)
   const d=Q().copy(q).multiply(Q().copy(restQ).invert());M1.compose(V(),d,scale);const e=M1.elements,x=rest.x,y=rest.y,z=rest.z;e[12]=at.x-(e[0]*x+e[4]*y+e[8]*z);e[13]=at.y-(e[1]*x+e[5]*y+e[9]*z);e[14]=at.z-(e[2]*x+e[6]*y+e[10]*z);M1.toArray(m,N[b]*16);return d;
  };
  const torso=Q().setFromEuler(p.torso),breath=o.breath||0,chest=V(1+breath*.5,1,1+breath);
  const place=v=>V().copy(v).applyQuaternion(torso).add(p.hip);
  const pel=Q().setFromEuler(p.pelvis);set('pelvis',p.hip,pel,HIP);set('torso',p.hip,torso,CHEST,ID,chest);
  const turn=Q().setFromEuler(p.head),half=Q().slerp(turn,.45),nq=Q().copy(torso).multiply(half),neck=place(NECKAT);set('neck',neck,nq,J.neck);
  const top=V().subVectors(HEADAT,NECKAT).applyQuaternion(nq).add(neck),hq=Q().copy(torso).multiply(turn);set('head',top,hq,J.head);
  this.headAt=top;this.headQ=hq;
  const root=V(0,.022,-.108).applyQuaternion(hq).add(top),t=this.sway;
  set('tail',root,Q().copy(hq).multiply(Q().setFromEuler(new T.Euler(t.tail,0,t.tx))),V().copy(J.head).add(V(0,.022,-.108)));
  for(const x of 'LR'){
   const s=x==='L'?1:-1,i=x==='L'?0:1,R=REST[x],leg=p.legs[i],n=b=>b+x;
   const th=frame(V().subVectors(leg.kn,leg.a),leg.pole),sn=frame(V().subVectors(leg.an,leg.kn),leg.pole);
   const td=set(n('thigh'),leg.a,th,J[n('thigh')],R.thigh);set(n('shin'),leg.kn,sn,J[n('shin')],R.shin);
   set(n('foot'),leg.sole,leg.foot,R.sole,R.foot);
   // shorts hang from the hip: they follow the leg late and swing past it
   const cq=Q().copy(pel).slerp(td,.86).multiply(Q().setFromEuler(new T.Euler(t[x],0,s*.02)));
   set('cloth'+x,leg.a,cq,J[n('thigh')]);
   const arm=p.arms[i],sh=arm.sh,h=V().copy(arm.h);let palm,finger,curl=arm.curl??.3,near=0;
   const fore=V().subVectors(arm.h,arm.el).normalize(),up=smooth(-.25,.25,h.y-sh.y);
   palm=V(-s*.95,0,-.35).lerp(V(-s*.12,-.1,1),up).normalize();finger=V().copy(fore);
   if(arm.flat){palm.lerp(V(0,-1,.12),arm.flat).normalize();finger.lerp(V(-s*.1,-.12,1),arm.flat).normalize();curl=.22}
   if(o.ball){ // open the hand onto the leather
    const d=V().subVectors(o.ball,h),L=d.length();near=1-smooth(.2,.33,L);
    if(near>0){
     const nrm=d.normalize(),f=V().copy(fore).addScaledVector(V(0,1,0),.55).addScaledVector(nrm,-V().copy(fore).addScaledVector(V(0,1,0),.55).dot(nrm)).normalize();
     const grip=V().copy(o.ball).addScaledVector(nrm,-(.121+.033)).addScaledVector(f,-.088);h.lerp(grip,near);
     palm.lerp(nrm,near).normalize();finger.lerp(f,near).normalize();curl=lerp(curl,.31+.105*smooth(.17,.28,L),near);
    }
   }
   if(arm.wrist)finger.addScaledVector(palm,Math.tan(clamp(arm.wrist,-1.1,1.25))*(1-near)).normalize();
   const k=knee(sh,h,.297,.283,arm.pole),uq=frame(V().subVectors(k.at,sh),k.pole),fq=frame(V().subVectors(h,k.at),k.pole),hq2=frame(finger,palm);
   const ud=set(n('uarm'),sh,uq,J[n('uarm')],R.uarm),fd=set(n('farm'),k.at,fq,J[n('farm')],R.farm),hd=set(n('hand'),h,hq2,J[n('hand')],R.hand);
   set(n('delt'),sh,Q().copy(torso).slerp(ud,.5),J[n('uarm')]);
   const axis=V().subVectors(J[n('hand')],J[n('farm')]).normalize(),tw=swingTwist(Q().copy(fd).invert().multiply(hd),axis);
   set(n('twist'),h,Q().copy(fd).multiply(Q().slerp(tw,.55)),J[n('hand')]);
   // fingers: a rest curve, more in a fist, spread flat on the ball
   const bendX=a=>Q().copy(R.hand).multiply(Q().setFromAxisAngle(V(1,0,0),a)).multiply(Q().copy(R.hand).invert()),at=(joint,q,from,o0)=>V().subVectors(J[n(joint)],from).applyQuaternion(q).add(o0);
   const a1=at('fA',hd,J[n('hand')],h),q1=Q().copy(hd).multiply(bendX(curl*.9-.12));set(n('fA'),a1,q1,J[n('fA')]);
   const a2=at('fB',q1,J[n('fA')],a1);set(n('fB'),a2,Q().copy(q1).multiply(bendX(curl*1.35-.1+near*.07-.085*near*(1-near)*4)),J[n('fB')]);
   const a3=at('thumb',hd,J[n('hand')],h);set(n('thumb'),a3,Q().copy(hd).multiply(bendX(curl*.35+near*.12+.055*near*(1-near)*4)),J[n('thumb')]);
   if(near>0)clearGrip(this.body.geometry,m,x,o.ball,h);
   this.side[x]={h,el:k.at,sh,hq:hq2,kn:leg.kn};
  }
 }
 /** springs for cloth and hair, eyelids and moods; dt in seconds */
 live(dt,speed,t){
  dt=clamp(dt,0,.05);const s=this.sway,w=this.want||0,f=this.face,k=1-Math.exp(-dt*9);
  const v=this.v||={L:0,R:0,tail:0,tx:0},goal=this.goal||{L:0,R:0,tail:0,tx:0};
  for(const n of ['L','R','tail','tx']){v[n]+=((goal[n]-s[n])*150-v[n]*13)*dt;s[n]=clamp(s[n]+v[n]*dt,-.7,.7)}
  if(!this.nextBlink)this.nextBlink=t+1+Math.random()*3;
  let lid=0;if(t>this.nextBlink){const a=(t-this.nextBlink)/.205;lid=a<.32?smooth(0,.32,a):1-smooth(.32,1,a);if(a>=1)this.nextBlink=t+1.6+Math.random()*3.6}
  const target=this.targets||[0,0,0,0,0];for(let i=0;i<f.length;i++)f[i]=lerp(f[i],target[i],k);
  for(const o of this.meshes)if(o.morphTargetInfluences){for(let i=0;i<f.length;i++)o.morphTargetInfluences[i]=f[i];o.morphTargetInfluences[0]=Math.max(f[0],lid)}
 }
 express(n){this.targets={neutral:[0,.12,.1,0,0],blink:[1,0,0,0,0],focus:[0,0,.75,0,0],flight:[0,.1,.2,.55,0],win:[0,1,0,.35,0],miss:[0,0,.35,0,.85]}[n]||[0,.1,0,0,0]}
 free(){for(const o of this.meshes)letGo(o.geometry);for(const m of this.own){if(m.map&&m.map.isCanvasTexture&&!Object.values(once).includes(m.map))m.map.dispose();m.dispose()}this.skeleton.boneTexture?.dispose()}
}
/** warm the pictures one player needs; resolves when they can be drawn */
const ready=()=>{for(const n of ['skin-light','skin-dark','eye','lashes','brow1','brow4',...STYLE.map(n=>'hair-'+n),...MORE.filter(Boolean).map(n=>'hair-'+n)])picture(n);return Promise.all(waiting.slice())};
return {Rig,person,jersey,picture,ready,knee,J,CHEST,HEADAT,STYLE,part:n=>open(n),SKIN};
})();
