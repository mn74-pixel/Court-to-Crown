/* People around the court. Twelve drawn spectators in four poses (our own characters, see models/scenes/fans.webp) stand
   in the first rows of a hall and behind the fence outside; every group is a single draw call.
   CourtCrowd.stands(root,level,accent,base,aisles,rnd) · around(scene) → {set({count,sun,light,seed}),hide} · paint(ctx,x,y,h,colour,who,pose)
   tick(t) moves everybody, cheer(power) lets them jump. */
window.CourtCrowd=(T=>{
'use strict';
const COLS=12,ROWS=4,HIGH=2.3,WIDE=1.226,FOOT=.06;                 // one cell of the picture, in metres
const u={art:{value:null},shirt:{value:null},t:{value:0},since:{value:99},power:{value:0}};
const pictures={},src=n=>window.CourtArt?.[n]||'models/scenes/'+n+'.webp';
const load=n=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>{pictures[n]=i;ok(i)};i.onerror=no;i.src=src(n)});
const texture=(i,mip)=>{const t=new T.Texture(i);t.generateMipmaps=mip;t.minFilter=mip?T.LinearMipmapLinearFilter:T.LinearFilter;t.anisotropy=4;t.needsUpdate=true;return t};
const ready=typeof Image==='undefined'?Promise.resolve(false):Promise.all([load('fans'),load('fans-shirt')]).then(([a,b])=>{u.art.value=texture(a,true);u.shirt.value=texture(b,false);return true}).catch(()=>false);
let start=-99,now=0,last=-1;
/* who: column of the picture. mood: x phase, y energy, z size. */
const VERTEX=`attribute vec3 mood;attribute float who;varying vec2 at;varying vec3 tone;varying float far;
uniform float t,since,power,flat51;uniform vec3 sun;
void main(){
 float wave=smoothstep(0.,.22,since-mood.x*.4)*(1.-smoothstep(1.4,2.9,since+mood.x*.9))*power;
 float up=step(1.05-mood.y*.9,wave+.001),clap=step(.66,mood.y)*step(.2,sin(t*.23+mood.x*40.));
 float pose=up>.5?(mood.x>.45?2.:3.):(clap>.5?1.:0.);
 float hop=up*abs(sin(t*7.4+mood.x*6.28))*.17*wave+clap*(1.-up)*abs(sin(t*8.+mood.x*6.28))*.012;
 vec2 q=vec2(position.x*${WIDE},(position.y*${HIGH}-${FOOT}))*mood.z;
 vec3 foot=instanceMatrix[3].xyz;
 q.x+=(q.y*.018)*sin(t*1.1+mood.x*30.);
 vec3 eye=(modelMatrix*vec4(foot,1.)).xyz,side=normalize(vec3(cameraPosition.z-eye.z,0.,eye.x-cameraPosition.x));
 vec3 p;if(flat51>.5){vec3 across=normalize(vec3(sun.z,0.,-sun.x));p=eye+across*q.x*.8+vec3(-sun.x,0.,-sun.z)/max(sun.y,.35)*(q.y+hop)+vec3(0.,.022,0.);}
 else p=eye+side*q.x+vec3(0.,q.y+hop,0.);
 at=vec2((who+position.x+.5)/${COLS}.,1.-(pose+1.-position.y)/${ROWS}.);
 #ifdef USE_INSTANCING_COLOR
 tone=instanceColor;
 #else
 tone=vec3(1.);
 #endif
 vec4 v=viewMatrix*vec4(p,1.);far=-v.z;gl_Position=projectionMatrix*v;}`;
const FRAGMENT=`varying vec2 at;varying vec3 tone;varying float far;uniform sampler2D art,shirt;uniform float flat51;uniform vec3 light;uniform vec4 haze;
void main(){vec4 c=texture2D(art,at);
 if(flat51>.5){if(c.a<.3)discard;gl_FragColor=vec4(0.,0.,.02,.34*c.a*light.x);return;}
 if(c.a<.5)discard;float m=texture2D(shirt,at).r;
 vec3 k=mix(c.rgb,c.rgb*tone*1.32,m)*light;
 gl_FragColor=vec4(mix(k,haze.rgb,haze.a*smoothstep(8.,40.,far)),1.);}`;
const quad=()=>{const g=new T.PlaneGeometry(1,1);g.translate(0,.5,0);return g};
function group(people,{light,sun,haze,shadow}){
 const g=quad(),n=people.length,mood=new Float32Array(n*3),who=new Float32Array(n);
 people.forEach((p,i)=>{mood.set([p.phase,p.energy,p.size],i*3);who[i]=p.who});
 g.setAttribute('mood',new T.InstancedBufferAttribute(mood,3));g.setAttribute('who',new T.InstancedBufferAttribute(who,1));
 const own={...u,light:{value:new T.Vector3(...light)},sun:{value:new T.Vector3(...(sun||[0,1,0])).normalize()},haze:{value:new T.Vector4(...(haze||[0,0,0,0]))}};
 const make=flat=>{
  const m=new T.InstancedMesh(g,new T.ShaderMaterial({uniforms:{...own,...(flat?{light:{value:new T.Vector3(shadow,0,0)}}:{}),flat51:{value:flat?1:0}},vertexShader:VERTEX,fragmentShader:FRAGMENT,side:T.DoubleSide,transparent:flat,depthWrite:!flat}),n);
  const o=new T.Matrix4(),c=new T.Color();people.forEach((p,i)=>{m.setMatrixAt(i,o.makeTranslation(p.x,p.y,p.z));m.setColorAt(i,c.set(p.shirt))});
  m.frustumCulled=false;m.visible=!!u.art.value;if(!m.visible)ready.then(ok=>{m.visible=ok});return m};
 return shadow?[make(false),make(true)]:[make(false)];
}
const person=(rnd,x,y,z,shirt)=>({x,y,z,shirt,who:Math.floor(rnd()*COLS)%COLS,phase:rnd(),energy:rnd(),size:.94+.1*rnd()});
/** The first three rows of a hall. */
function stands(root,level,accent,base,aisles,rnd){
 const palette=[base,base,accent,accent,'#e8e4da','#8c93a6','#3c4356','#20242f','#7d4a44','#c9ccd6'],people=[];
 for(let row=0;row<(level===4?6:3);row++){
  const seats=108+row*8;
  for(let j=0;j<seats;j++){
   const v=(j+.5*row)/seats;
   if(aisles&&Math.abs((v*10)%1-.5)<.088||!aisles&&j%13===0)continue;
   if(rnd()>[0,0,.54,.84,1][level])continue;
   const a=v*2*Math.PI,r=11.97+row*.59;
   people.push({...person(rnd,Math.sin(a)*r,row*.575-.02,5.5+Math.cos(a)*r,palette[Math.floor(rnd()*palette.length)%palette.length]),row});
  }
 }
 const rails=new T.MeshBasicMaterial({color:'#344469'});
 for(let i=1;i<=2;i++){const hoop=new T.Mesh(new T.TorusGeometry(11.64+i*.59,.033,6,112),rails);hoop.rotation.x=Math.PI/2;hoop.position.set(0,1.08+i*.575,5.5);root.add(hoop)}
 // Nearer to the floor means nearer to the light.
 for(let row=0;row<(level===4?6:3);row++){const l=.84-.065*row;for(const m of group(people.filter(p=>p.row===row),{light:[l,l,l*1.03]}))root.add(m)}
 return people.length;
}
/** Friends and passers-by behind the wire of an open court. */
function bleachers(root,rows,a,b,rnd,light=[.92,.91,.94]){
 const people=[],palette=[a,b,'#d7e5ea','#a43d26','#577aa0','#282835'];
 const deck=new T.InstancedMesh(new T.BoxGeometry(5.85,.38,.84),new T.MeshPhongMaterial({color:0x465163}),rows*2);
 for(let j=0;j<rows;j++)for(const side of [-1,1]){
  const cx=side*4.25,z=-3.37-j*.84;
  deck.setMatrixAt(j*2+(side>0?1:0),new T.Matrix4().makeScale(1,j+1,1).setPosition(cx,.19*(j+1),z));
  for(let i=0;i<8;i++){
   const x=cx+(i-3.5)*.705+.08*rnd();
   people.push(person(rnd,x,.38*(j+1),z,palette[Math.floor(rnd()*palette.length)]));
  }
 }
 root.add(deck,...group(people,{light}));
}
function around(scene){
 let mine=[];
 const hide=()=>{for(const m of mine){scene.remove(m);m.geometry.dispose();m.material.dispose();m.dispose()}mine=[]};
 function set({count=18,sun=[0,1,0],light=[1,1,1],shadow=.8,seed=1,haze}){
  hide();if(!count)return;
  let s=seed*7919+13;const rnd=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296),people=[],shirts=['#d8d4ca','#2b3140','#b0483a','#3b6ea8','#e0b04a','#4d5a4a','#7a7f8c','#f0eee8','#1d1f26','#8d5f8c'];
  for(let i=0;people.length<count&&i<count*8;i++){
   const k=rnd(),back=k<.6,x=back?-9.2+rnd()*18.4:(rnd()<.5?-1:1)*(10.5+rnd()*1.1),z=back?-3.95-rnd()*1.7:-2.6+rnd()*9.5;
   if(back&&Math.abs(x)>1.15&&Math.abs(x)<7.4||people.some(p=>Math.hypot(p.x-x,p.z-z)<.52))continue;
   people.push(person(rnd,x,0,z,shirts[Math.floor(rnd()*shirts.length)%shirts.length]));
  }
  const deck=new T.Group();bleachers(deck,count<20?1:count<36?2:3,shirts[3],shirts[2],rnd,light);
  mine=[...group(people,{light,sun,shadow,haze}),...deck.children];for(const m of mine){m.renderOrder=m.material.transparent?-4:-3;scene.add(m)}
 }
 return {set,hide,get count(){return mine[0]?.count||0}};
}
/** Draws one spectator into a flat picture: used for the far tiers of a big arena. */
const cloth={};
function sheet(colour){
 if(cloth[colour])return cloth[colour];
 const make=()=>{const c=document.createElement('canvas');c.width=COLS*40;c.height=ROWS*75;return c},a=make(),b=make(),x=a.getContext('2d'),y=b.getContext('2d'),w=a.width,h=a.height;
 x.drawImage(pictures.fans,0,0,w,h);y.drawImage(pictures['fans-shirt'],0,0,w,h);
 const p=x.getImageData(0,0,w,h),m=y.getImageData(0,0,w,h).data,c=new T.Color(colour);
 for(let i=0;i<m.length;i+=4){const k=m[i]/255;[c.r,c.g,c.b].forEach((v,j)=>{p.data[i+j]*=1+k*(v*1.32-1)})}
 x.putImageData(p,0,0);return cloth[colour]=a;
}
function paint(c,x,y,h,colour,who,pose){const s=sheet(colour),w=h*40/75;c.drawImage(s,(who%COLS)*40,pose*75,40,75,x-w/2,y-h,w,h)}
function forget(){for(const k in cloth)delete cloth[k]}
function cheer(power=1){start=now;u.power.value=Math.max(.3,Math.min(1.25,power))}
function tick(t,calm){if(t<last)start=-99;last=now=t;u.t.value=calm?0:t;u.since.value=calm?99:t-start}
return {stands,bleachers,around,paint,forget,cheer,tick,ready,get drawn(){return !!pictures['fans-shirt']&&!!pictures.fans}};
})(THREE);
