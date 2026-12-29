/* The locker room: a real room around the same bodies that play the match. Nothing here knows the rules.
   ctx comes from world.js. The pictures of doors, bricks and tiles are cut from a Poly Haven photo (CC0). */
window.LockerRoom=ctx=>{
const {T,V,lerp,clamp,ease,P,mix,lens}=ctx;
const art=n=>window.CourtArt?.[n]||'models/scenes/'+n+'.webp';
const W=9,FRONT=6.4,BACK=-2.75,DOORS=-2.2,HIGH=3.1;
let room=null,cam=null,group=[],board=null,boardName='',was=null,since=0,ball=null;
const SIT={y:0,c:.405,l:.3,hR:[-.2,.96,.4],hL:[.2,.96,.4],fL:[.2,0,.44],fR:[-.2,0,.4],nod:-.12};
const LOW={...SIT,l:.52,hR:[-.13,.9,.5],hL:[.13,.9,.5],nod:.42};
const CLAP={y:0,c:.05,l:.05,hR:[-.05,1.36,.36],hL:[.05,1.36,.36],fL:[.19,0,.05],fR:[-.18,0,-.02]};
function build(){
 room=new T.Scene();room.background=new T.Color('#0c0f14');cam=new T.PerspectiveCamera(46,1,.1,30);
 // The same number and kind of lights as on the court: every material keeps its compiled program.
 const key=new T.DirectionalLight('#fff3e4',.74);key.position.set(-1.6,6,4.2);key.target.position.set(0,.6,-.8);key.castShadow=true;key.shadow.mapSize.set(1024,1024);
 Object.assign(key.shadow.camera,{left:-3.4,right:3.4,top:3.2,bottom:-3.2,near:1,far:14});key.shadow.bias=-.0015;key.shadow.normalBias=.02;
 const cold=new T.DirectionalLight('#b9d6ff',.5);cold.position.set(4,3,-1);const warm=new T.DirectionalLight('#ffd2a0',.34);warm.position.set(-4,2.4,1);
 room.add(new T.HemisphereLight('#dfe8f4','#6b4636',.5),key,key.target,cold,warm);
 const load=new T.TextureLoader,pic=(n,rx,ry,wrap=T.MirroredRepeatWrapping)=>{const t=load.load(art(n));t.wrapS=t.wrapT=wrap;t.repeat.set(rx,ry);t.anisotropy=8;return t};
 const std=o=>new T.MeshStandardMaterial({roughness:.7,metalness:0,envMapIntensity:.45,...o});
 const add=(geo,m,x,y,z,cast=true)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=cast;o.receiveShadow=true;room.add(o);return o};
 const box=(w,h,d,m,x,y,z,cast)=>add(new T.BoxGeometry(w,h,d),m,x,y,z,cast);
 const depth=FRONT-BACK,mid=(FRONT+BACK)/2;
 // terracotta tiles, 25 cm, every one a little different
 const tilesMap=ctx.tex(1024,1024,c=>{c.fillStyle='#a58f78';c.fillRect(0,0,1024,1024);for(let i=0;i<64;i++){const x=i%8*128,y=(i>>3)*128,r=n=>(Math.sin(i*12.9898+n*78.233)*43758.5453%1+1)%1,l=46+r(1)*9;c.fillStyle='hsl('+(15+r(2)*7)+' '+(30+r(3)*10)+'% '+l+'%)';c.fillRect(x+3,y+3,122,122);for(let k=0;k<34;k++){c.fillStyle='hsla(16 34% '+(l+(r(k+9)>.5?9:-9))+'% / .16)';c.beginPath();c.ellipse(x+8+r(k+40)*112,y+8+r(k+80)*112,2+r(k+120)*15,1+r(k+160)*7,r(k+200)*3,0,7);c.fill()}c.fillStyle='#ffffff14';c.fillRect(x+3,y+3,122,3);c.fillStyle='#0000001c';c.fillRect(x+3,y+122,122,3)}});tilesMap.wrapS=tilesMap.wrapT=T.RepeatWrapping;tilesMap.repeat.set(W/2,depth/2);
 const tiles=std({map:tilesMap,roughness:.42});lens.polish(tiles);
 const floor=add(new T.PlaneGeometry(W,depth),tiles,0,0,mid,false);floor.rotation.x=-Math.PI/2;
 const brick=std({map:pic('room-wall',W/2.2,HIGH/1.1),roughness:.86});add(new T.PlaneGeometry(W,HIGH),brick,0,HIGH/2,BACK,false);
 for(const s of [-1,1]){const m=std({map:pic('room-wall',depth/2.2,HIGH/1.1),roughness:.86,color:'#d9d4cc'}),o=add(new T.PlaneGeometry(depth,HIGH),m,s*W/2,HIGH/2,mid,false);o.rotation.y=-s*Math.PI/2}
 const roof=add(new T.PlaneGeometry(W,depth),std({color:'#3b4048',roughness:.95}),0,HIGH,mid,false);roof.rotation.x=Math.PI/2;
 const tube=new T.MeshBasicMaterial({color:'#fff8ea'}),frame=std({color:'#23272d',metalness:.4});
 for(const x of [-2.4,0,2.4])for(const z of [-1.1,1.6]){box(1.5,.07,.34,frame,x,HIGH-.04,z,false);box(1.4,.03,.26,tube,x,HIGH-.085,z,false)}
 // lockers: photographed doors on a real cabinet, 45 cm deep
 const wide=2.4,tall=1.8,steel=std({color:'#6d7680',roughness:.42,metalness:.55,envMapIntensity:.9});
 const doors=std({map:pic('room-doors',3,1,T.RepeatWrapping),roughness:.48,metalness:.25,envMapIntensity:.7});
 add(new T.PlaneGeometry(wide*3,tall),doors,0,tall/2+.1,DOORS,false);
 box(wide*3+.03,.035,.5,steel,0,tall+.117,(BACK+DOORS)/2);box(wide*3,.1,.42,std({color:'#1d2126'}),0,.05,(BACK+DOORS)/2-.03);
 for(const s of [-1,1])box(.02,tall,.5,steel,s*(wide*1.5+.01),tall/2+.1,(BACK+DOORS)/2);
 // bench: three planks, steel legs
 const wood=std({map:ctx.tex(256,64,c=>{c.fillStyle='#b98249';c.fillRect(0,0,256,64);for(let i=0;i<90;i++){c.fillStyle='rgba(84,45,16,'+(.05+.12*((i*37%17)/17))+')';c.fillRect(0,(i*23.7)%64,256,.6+(i%3)*.5)}}),roughness:.5});
 for(const i of [-1,0,1])box(3.5,.045,.115,wood,0,.455,-1.42+i*.128);
 for(const x of [-1.45,0,1.45]){box(.05,.43,.05,steel,x,.215,-1.54);box(.05,.43,.05,steel,x,.215,-1.3);box(.05,.04,.34,steel,x,.415,-1.42)}
 // things people bring
 const bag=std({color:'#17335c',roughness:.9}),strap=std({color:'#e8b54a',roughness:.8});
 const b=add(new T.CapsuleGeometry(.15,.36,8,18),bag,.72,.155,-1.62);b.rotation.set(0,.12,Math.PI/2);
 for(const s of [-.11,.11]){const o=add(new T.TorusGeometry(.153,.012,8,30),strap,.72+s,.155,-1.62);o.rotation.y=Math.PI/2+.12}
 const plastic=std({color:'#7fd3ff',transparent:true,opacity:.62,roughness:.1,envMapIntensity:1.4}),cap=std({color:'#f4f6f8'});
 for(const [x,z] of [[-1.3,-1.38],[-1.18,-1.46]]){add(new T.CylinderGeometry(.034,.034,.18,18),plastic,x,.568,z);add(new T.CylinderGeometry(.015,.02,.035,14),cap,x,.675,z)}
 const towel=std({color:'#e9edf2',roughness:1});box(.26,.03,.36,towel,1.3,.492,-1.42);box(.26,.24,.018,towel,1.3,.37,-1.232);
 ball=new T.Mesh(new T.SphereGeometry(BallSim.BALL,40,28),ctx.leather());ball.castShadow=true;ball.position.set(-1.02,BallSim.BALL,-.72);ball.rotation.set(.5,.4,.9);room.add(ball);
 // the name over the lockers
 board=add(new T.PlaneGeometry(2.7,.62),new T.MeshStandardMaterial({transparent:true,roughness:.8,envMapIntensity:.2}),0,2.4,BACK+.012,false);
 lens.show(room,o=>o===floor);
}
function sign(name){
 if(name===boardName)return;boardName=name;board.material.map?.dispose();
 board.material.map=ctx.tex(1024,236,c=>{c.clearRect(0,0,1024,236);c.font='150px Anton';c.textAlign='center';c.textBaseline='middle';const w=c.measureText(name).width,k=Math.min(1,960/w);c.setTransform(k,0,0,1,512*(1-k),0);c.fillStyle='#16335cf0';c.fillText(name,512,124)});
 board.material.needsUpdate=true;
}
/** move the first three bodies in; kind: 'before' | 'win' | 'loss' */
function enter(name){
 if(!room)build();
 sign(name);room.environment=lens.room;ball.material=ctx.leather();
 group=ctx.players().slice(0,3);was=group.map(p=>[p.g.position.clone(),p.g.rotation.y,p.g.visible]);
 group.forEach(p=>{room.add(p.g);p.g.visible=true;p.onCourt=false;p.stride=0});since=0;
}
function leave(){
 if(!was)return;const court=ctx.scene();
 group.forEach((p,i)=>{court.add(p.g);p.g.position.copy(was[i][0]);p.g.rotation.y=was[i][1];p.g.visible=was[i][2]});was=null;group=[];
}
const reach=(p,x,y,z,c)=>{p.g.updateMatrixWorld();const v=p.g.worldToLocal(V(x,y,z));return [v.x,v.y+.8*c,v.z]};
/** one picture. o: {kind, t, dt, join 0..1 (hands together), calm} */
function frame(o){
 const t=o.t,k=o.calm?1:ease(clamp(t/1.1,0,1)),join=ease(clamp(o.join||0,0,1)),sway=o.calm?0:1,win=o.kind==='win',loss=o.kind==='loss';
 group.forEach((p,i)=>{
  const s=i===1?-1:i?1:0,wave=sway*Math.sin(t*1.7+i*2.1);let x=s*.82,z=-1.4,a=-s*.3,pose;
  if(loss){
   x=s*.84;pose=mix(SIT,LOW,i?.9:.6+.12*wave);pose.nod+=.05*wave;p.mood(i===2&&t%4<.12?'blink':'miss');
  }else if(win){
   x=s*.76;z=i?-.95:-.6;a=-s*.42;
   const beat=t*3.1+i*1.3,hop=sway*Math.max(0,Math.sin(beat))*(i?.1:.05);
   pose=i===1?{...CLAP}:mix(P.idle,P.win,.92);pose.y=hop;pose.c+=.05*Math.max(0,-Math.sin(beat))*sway;
   if(i===1){const c=.07*(1+Math.sin(t*9.5))*sway;pose.hR[0]-=c;pose.hL[0]+=c;pose.hR=[pose.hR[0],1.36,.36];pose.hL=[pose.hL[0],1.36,.36]}
   p.mood('win');
  }else{
   const up=i?join:1;z=i?lerp(-1.4,-.52,join):lerp(-.55,-.98,join);x=s*lerp(.84,.6,join);a=i?-s*lerp(.32,1.15,join):0;
   const idle={...P.stand,hR:[-.29,.93+.012*wave,.1],hL:[.29,.95-.012*wave,.09],tw:.05*wave,turn:.12*wave};
   const seat={...SIT,nod:-.16+.05*wave,turn:-s*.32};pose=i?mix(seat,idle,up):idle;
   p.g.position.set(x,0,z);p.g.rotation.y=a;
   if(join>0){const c=.06+pose.c*.4,h=reach(p,s*.05,1.16+.035*i+.05*sway*Math.sin(t*7)*join,-.62,c);pose=mix(pose,{...P.idle,c,l:.16,hR:h,hL:[.3,.98,.12],nod:.12},join)}
   p.mood(t%(3.1+i*.7)<.12?'blink':join>.5?'win':'focus');
  }
  p.g.position.set(x,0,z);p.g.rotation.y=a;p.pose(pose);
 });
 const A=ctx.aspect(),wide=A>1.1,need=wide?4.1:lerp(2.35,1.8,join),fov=wide?40:46,far=Math.min(6.4,need/(2*Math.tan(fov*Math.PI/360)*A)+.9),d=wide?Math.max(4.3,far):far;
 const dx=wide?.95:0,drift=sway*.1*Math.sin(t*.32);
 cam.aspect=A;cam.fov=fov;cam.position.set(dx+drift+.35*(1-k),lerp(1.75,1.36,k),d-.95+.35*(1-k));cam.lookAt(dx+drift*.4,wide?1.02:.36,-.95);cam.updateProjectionMatrix();
 group.forEach(p=>p.settle(null,o.dt,t,o.calm));
 lens.render(room,cam,{t,calm:o.calm,wet:0,gloss:.16,rough:2.4,glow:.24});
}
return {enter,leave,frame,get on(){return !!was}};
};
