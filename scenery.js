/* Real places around the open courts: photographs taken all the way round (Poly Haven, CC0), laid over the ground and
   the sky, with a painted court on real asphalt and a wire fence. Until the pictures are here the drawn court stays.
   CourtScenery({T,scene,gl,lens,sun,court,tex}) → {set(place,look), weather(kind), hide(), place(...), on, floor}. */
window.CourtScenery=o=>{
'use strict';
const {T,scene,gl,lens,sun,court,tex,change=()=>{}}=o;
const FRONT=[1/12,5/12,40/180,115/180];              // what the sharp picture covers: u from, u to, v from, v to (from the top)
/* sun: where from (x,y,z), colour, power. sky/ground: soft light. paint: outside, court, key, second line. */
const places={
 courtyard:{h:2,sun:[[-6,11,4],'#fff3e2',.9],soft:['#cfd6e0','#6d6358',.74],paint:['#4c4f52','#35608c','#b5492f','#f0c24a'],lens:['#fff1dc','#c9d8ea',.62]},
 sunset:{h:2.2,sun:[[-8,6,-9],'#ffb98a',.72],soft:['#aeb6d6','#6b6673',.7],paint:['#35425c','#b4553a','#27426a','#ffcf7a'],lens:['#ffb27a','#93a9d8',.42]},
 bridge:{h:1.9,sun:[[7,6,-12],'#ffe2a6',1.05],soft:['#d9d2bd','#8a7650',.66],paint:['#57534c','#c98f3a','#2f5a70','#fff3d0'],lens:['#ffd890','#e8e2c8',.5]},
 bund:{h:2,sun:[[-5,10,3],'#ffe3c2',.78],soft:['#8f86c8','#6a4a3a',.62],paint:['#2b2740','#4b4391','#1d2550','#ff8fc0'],lens:['#ffb45e','#9a7bff',.22],night:1},
 square:{h:2,sun:[[-5,12,5],'#f4f4fb',.82],soft:['#d5d7e2','#6e5757',.78],paint:['#6b3f3c','#3b4c60','#b8402f','#f4d98a'],lens:['#f2f2ff','#d8dcec',.66]},
 pier:{h:2,sun:[[-7,10,3],'#eef4ff',.82],soft:['#c3d6ee','#8d9090',.78],paint:['#5b6f7c','#2f7f93','#c4583a','#f6e7b8'],lens:['#e6f0ff','#bcd2ec',.64]},
 wharf:{h:2,sun:[[-6,11,4],'#f3f7ff',.88],soft:['#bfd0e4','#75716c',.76],paint:['#3c4650','#2a6796','#d39a2e','#ffffff'],lens:['#eaf3ff','#b6cbe4',.6]},
 park:{h:1.8,sun:[[-8,8,5],'#fff0d2',.98],soft:['#bfd9ee','#3f5a50',.72],paint:['#2c5a56','#2f7562','#a4462f','#ffe08a'],lens:['#fff0d0','#b4d4ee',.6]},
 amber:{h:2,sun:[[-5,10,4],'#ffd9a0',.8],soft:['#8a7a68','#7a5c38',.6],paint:['#3b3029','#8d4630','#232d3f','#ffcf66'],lens:['#ffc46a','#7f6a50',.2],night:1}
};
const LOOK={clear:[[1,1,1],[.7,.76,.86],0],rain:[[.62,.68,.77],[.42,.48,.57],.42],fog:[[.86,.89,.93],[.74,.78,.83],.84],snow:[[.93,.96,1.02],[.80,.84,.91],.5],wind:[[1,.98,.95],[.7,.72,.76],.08]};
const u={far:{value:null},near:{value:null},eye:{value:new T.Vector3(0,2,6)},tint:{value:new T.Vector3(1,1,1)},haze:{value:new T.Vector4(.7,.76,.86,0)}};
/* A dome whose lower half lies on the ground: what the camera saw below the horizon is the street we stand on. */
const dome=(()=>{const R=70,g=new T.SphereGeometry(R,72,48),p=g.attributes.position;
 for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);if(y<0){const k=Math.min(1,2.05/Math.max(.0001,-y));p.setXYZ(i,x*k,-2.05*Math.min(1,-y/2.05),z*k)}}
 g.computeBoundingSphere();return g})();
const sky=new T.Mesh(dome,new T.ShaderMaterial({uniforms:u,side:T.BackSide,depthWrite:false,fog:false,
 vertexShader:'varying vec3 at;void main(){vec4 w=modelMatrix*vec4(position,1.);at=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
 fragmentShader:`varying vec3 at;uniform sampler2D far,near;uniform vec3 eye,tint;uniform vec4 haze;
 // A slightly wider lens in the middle of the view: more of the place fits a phone held upright.
 float wide(float x){float q=1.-4.*x*x;return x*(1.+.42*q*q);}
 void main(){vec3 d=normalize(at-eye);vec2 m=vec2(atan(d.z,d.x)*.15915494+.25,acos(clamp(d.y,-1.,1.))*.31830989);
  float turn=m.x-floor(m.x+.5);m=vec2(.25+wide(turn),.5+wide(m.y-.5));
  vec3 c=texture2D(far,vec2(m.x,1.-m.y)).rgb;
  vec2 f=(m-vec2(${FRONT[0].toFixed(6)},${FRONT[2].toFixed(6)}))/vec2(${(FRONT[1]-FRONT[0]).toFixed(6)},${(FRONT[3]-FRONT[2]).toFixed(6)}),e=min(f,1.-f);
  float k=smoothstep(0.,.05,min(e.x,e.y));if(k>0.)c=mix(c,texture2D(near,vec2(f.x,1.-f.y)).rgb,k);
  c*=tint;c=mix(c,haze.rgb,haze.a*smoothstep(.5,-.02,d.y)*smoothstep(-.6,-.04,d.y));
  gl_FragColor=vec4(c,1.);}`}));
sky.renderOrder=-6;sky.frustumCulled=false;sky.visible=false;scene.add(sky);
/* ---- the wire fence behind and beside the court ---- */
const cage=new T.Group();cage.visible=false;scene.add(cage);
function buildCage(){
 const wire=tex(128,128,c=>{c.clearRect(0,0,128,128);c.lineCap='round';for(const [w,s] of [[7,'#39424c'],[3.2,'#aab4be']]){c.lineWidth=w;c.strokeStyle=s;for(const [a,b,x,y] of [[0,64,64,0],[64,0,128,64],[128,64,64,128],[64,128,0,64]]){c.beginPath();c.moveTo(a,b);c.lineTo(x,y);c.stroke()}}});
 wire.wrapS=wire.wrapT=T.RepeatWrapping;wire.anisotropy=8;
 const steel=new T.MeshStandardMaterial({color:'#4b545d',roughness:.42,metalness:.75,envMapIntensity:.7}),H=4.1;
 const bar=(r,l,x,y,z,ax)=>{const o=new T.Mesh(new T.CylinderGeometry(r,r,l,10),steel);o.position.set(x,y,z);if(ax==='x')o.rotation.z=Math.PI/2;if(ax==='z')o.rotation.x=Math.PI/2;o.castShadow=ax!=='x';cage.add(o)};
 for(const [w,x,z,side] of [[20,0,-3.4,0],[13,-10,3.1,1],[13,10,3.1,1]]){
  const map=wire.clone();map.needsUpdate=true;map.repeat.set(w/.115,H/.115);
  const o=new T.Mesh(new T.PlaneGeometry(w,H),new T.MeshStandardMaterial({map,transparent:true,side:T.DoubleSide,depthWrite:false,roughness:.5,metalness:.5,envMapIntensity:.8}));
  o.position.set(x,H/2,z);if(side)o.rotation.y=Math.PI/2;o.renderOrder=-2;cage.add(o);
  const n=side?4:6;for(let i=side?1:0;i<=n;i++){const d=(i/n-.5)*w;bar(.045,H+.06,side?x:x+d,H/2,side?z+d:z)}
  for(const y of [.08,H*.5,H])bar(.028,w,x,y,z,side?'z':'x');
 }
}
/* ---- the painted court on asphalt ---- */
let seed=7;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const S=2048/24,mix=(a,b,k)=>'#'+new T.Color(a).lerp(new T.Color(b),k).getHexString();
function edge(c){                                       // the paint ends here, worn along the rim
 c.beginPath();const p=[],L=-8.9,R=8.9,A=-2.95,B=13.7,add=(x,z)=>p.push([x+(rnd()-.5)*.07,z+(rnd()-.5)*.07]);
 for(let x=L;x<R;x+=.35)add(x,A);for(let z=A;z<B;z+=.35)add(R,z);for(let x=R;x>L;x-=.35)add(x,B);for(let z=B;z>A;z-=.35)add(L,z);
 p.forEach(([x,z],i)=>i?c.lineTo(x,z):c.moveTo(x,z));c.closePath();
}
function markings(c,line,second,width=.055){
 c.strokeStyle=line;c.lineWidth=width;c.lineCap='butt';
 c.strokeRect(-7.5,-1.6,15,14);c.strokeRect(-2.45,-1.6,4.9,5.8);
 c.beginPath();c.arc(0,4.2,1.8,0,Math.PI);c.stroke();c.setLineDash([.24,.2]);c.beginPath();c.arc(0,4.2,1.8,Math.PI,2*Math.PI);c.stroke();c.setLineDash([]);
 c.beginPath();c.arc(0,0,1.3,0,Math.PI);c.stroke();
 c.strokeStyle=second;c.beginPath();c.moveTo(-6.6,-1.6);c.lineTo(-6.6,1.415);c.arc(0,0,6.75,Math.PI-.211,.211,true);c.lineTo(6.6,-1.6);c.stroke();
 c.fillStyle=line;for(const s of [-1,1])for(const z of [.2,1.1,2.1,3.05])c.fillRect(s*2.45,z,s*.17,.055);
}
function paint(k,name){
 seed=[...k].reduce((a,x)=>a*31+x.charCodeAt(0)|0,17);const [out,main,key,second]=places[k].paint;
 return tex(2048,2048,(c,w)=>{
  c.clearRect(0,0,w,w);c.save();c.scale(S,S);c.translate(12,4);
  edge(c);c.save();c.clip();
  c.fillStyle=out;c.fillRect(-12,-4,24,24);c.fillStyle=main;c.fillRect(-7.5,-1.6,15,14);
  c.save();c.beginPath();c.rect(-7.5,-1.6,15,14);c.clip();c.fillStyle=mix(main,'#ffffff',.085);c.beginPath();c.arc(0,0,6.75,0,7);c.fill();c.restore();
  c.fillStyle=key;c.fillRect(-2.45,-1.6,4.9,5.8);c.beginPath();c.arc(0,4.2,1.8,0,Math.PI);c.fill();
  c.save();c.translate(0,9.85);c.textAlign='center';c.fillStyle=mix(main,'#ffffff',.3);c.font='400 1px Anton,Impact,sans-serif';c.fillText(name,0,0,8.4);c.restore();
  markings(c,'#f4f2ea',second);
  // Years of sun and shoes: the colour is never even.
  for(let i=0;i<260;i++){const x=-9+rnd()*18,z=-3+rnd()*17,r=.5+rnd()*2.4,g=c.createRadialGradient(x,z,0,x,z,r),v=rnd()>.5?'255,250,238':'12,14,22',a=.02+rnd()*.045;g.addColorStop(0,'rgba('+v+','+a+')');g.addColorStop(1,'rgba('+v+',0)');c.fillStyle=g;c.fillRect(x-r,z-r,2*r,2*r)}
  // The busiest places are rubbed through to the asphalt.
  for(let i=0;i<5200;i++){const q=rnd()*6.283,r=Math.pow(rnd(),.8)*7.6,x=Math.cos(q)*r,z=Math.abs(Math.sin(q))*r*.95-.6,s=.008+rnd()*rnd()*.05;c.fillStyle='rgba(70,68,66,'+(.12+rnd()*.3)+')';c.fillRect(x,z,s,s*(.4+rnd()))}
  c.lineCap='round';for(let i=0;i<150;i++){const x=-7+rnd()*14,z=-1+rnd()*12,q=rnd()*6.28,l=.08+rnd()*.5;c.strokeStyle='rgba(16,15,18,'+(.05+rnd()*.13)+')';c.lineWidth=.008+rnd()*.022;c.beginPath();c.moveTo(x,z);c.quadraticCurveTo(x+Math.cos(q)*l*.5,z+Math.sin(q)*l*.6,x+Math.cos(q+.3)*l,z+Math.sin(q+.3)*l);c.stroke()}
  for(let i=0;i<7;i++){let x=-9+rnd()*18,z=-3+rnd()*16,q=rnd()*6.28;c.strokeStyle='rgba(20,19,20,.5)';c.lineWidth=.012+rnd()*.012;c.beginPath();c.moveTo(x,z);for(let j=0;j<26;j++){q+=(rnd()-.5)*.9;c.lineTo(x+=Math.cos(q)*.16,z+=Math.sin(q)*.16)}c.stroke()}
  c.restore();c.restore();
 });
}
/** a drawn court keeps its picture but ends where the photographed ground begins */
function trim(map){const c=map.image.getContext('2d'),w=map.image.width;c.save();c.resetTransform();c.globalCompositeOperation='destination-in';c.scale(w/24,w/24);c.translate(12,4);edge(c);c.fill();c.restore();map.needsUpdate=true}
/* ---- pictures, one place in memory at a time ---- */
const art=name=>window.CourtArt?.[name]||'models/scenes/'+name+'.webp';
const load=name=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=art(name)});
const texture=i=>{const t=new T.Texture(i);t.generateMipmaps=false;t.minFilter=T.LinearFilter;t.wrapS=T.RepeatWrapping;t.needsUpdate=true;return t};
const grit={value:null},rough={value:0};
load('grit').then(i=>{const t=new T.Texture(i);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;t.needsUpdate=true;grit.value=t}).catch(()=>{});
let hemi=null,rest=null,now='',ask=0,ready='';
const find=()=>hemi||=scene.children.find(o=>o.isHemisphereLight);
function light(p){
 find();rest||={sky:hemi.color.clone(),ground:hemi.groundColor.clone(),power:hemi.intensity,at:sun.position.clone()};
 hemi.color.set(p.soft[0]);hemi.groundColor.set(p.soft[1]);hemi.intensity=p.soft[2];
 sun.position.set(...p.sun[0]);sun.color.set(p.sun[1]);sun.intensity=p.sun[2];
}
function hide(){
 ask++;now='';sky.visible=cage.visible=false;rough.value=0;court.material.transparent=false;
 if(rest){hemi.color.copy(rest.sky);hemi.groundColor.copy(rest.ground);hemi.intensity=rest.power;sun.position.copy(rest.at)}
}
/** place: a name from the list; look: {name, own, fence}. own keeps the court the player designed. */
function set(place,look={}){
 const p=places[place];if(!p){hide();return Promise.resolve(false)}
 const mine=++ask;now=place;
 const show=()=>{
  u.eye.value.set(0,p.h,6);light(p);
  if(!cage.children.length)buildCage();cage.visible=look.fence!==false;sky.visible=true;
  if(look.own)trim(court.material.map);else{court.material.map.dispose();court.material.map=paint(place,(look.name||'GHOST COURT').toUpperCase())}
  court.material.transparent=true;court.material.color.set(p.night?'#a9a6b4':'#b4b2ae');rough.value=grit.value?1:0;
  scene.fog.color.set(p.night?'#1b1a2a':'#aeb9c6');scene.fog.near=60;scene.fog.far=220;
  scene.environment=lens.studio(...p.lens);change();return true;
 };
 if(ready===place)return Promise.resolve(show());
 return Promise.all([load(place),load(place+'-front')]).then(([a,b])=>{
  if(mine!==ask)return false;
  u.far.value?.dispose();u.near.value?.dispose();u.far.value=texture(a);u.near.value=texture(b);ready=place;return show();
 }).catch(()=>false);
}
function weather(kind){const [tint,haze,a]=LOOK[kind]||LOOK.clear,n=places[now]?.night?.42:1;u.tint.value.set(...tint);u.haze.value.set(haze[0]*n,haze[1]*n,haze[2]*n,a)}
const head='uniform sampler2D grit;uniform float rough51;';
/* Pebbles of the asphalt under the paint: they shade the colour and turn the light. */
const relief=`if(rough51>0.){vec3 g1=texture2D(grit,vCourt.xz*.62).rgb,g2=texture2D(grit,vCourt.zx*.17+.31).rgb;
 vec2 tilt=(g1.xy-.5)*1.5+(g2.xy-.5)*.7;vec3 up=normalize((viewMatrix*vec4(normalize(vec3(tilt.x,1.,-tilt.y)),0.)).xyz);normal=normalize(mix(normal,up,rough51*(1.-.7*wet)));
 diffuseColor.rgb*=mix(1.,(.62+.76*g1.z)*(.8+.4*g2.z),rough51);}`;
return {set,hide,weather,places,find:place=>places[place],get on(){return sky.visible},get place(){return now},floor:{uniforms:{grit,rough51:rough},head,body:'',relief}};
};
