// Contact debris: sparks off the iron, chips of light off the glass, dust off the floor.
// One instanced mesh, so the whole effect costs a single draw call.
(function(root){
'use strict';
const SIZE=56,G=9.81;
const looks={
 rim:{n:11,ink:['#fff0ad','#ffb13d','#ff6d28'],size:.017,up:1.1,out:1.5,life:.5},
 board:{n:7,ink:['#ffffff','#bff4ff'],size:.013,up:.5,out:1.1,life:.38},
 floor:{n:10,ink:['#e9d3b4','#c9a880'],size:.026,up:.55,out:.95,life:.46}
};
// Seeded by the flight, so a replay throws the same debris.
function random(seed){let s=seed>>>0||1;return ()=>(s=Math.imul(s,48271)%2147483647,(s<0?s+=2147483647:s)/2147483647)}
function create(){
 const bits=Array.from({length:SIZE},()=>({life:0,x:0,y:0,z:0,vx:0,vy:0,vz:0,age:0,size:0,ink:''}));
 let next=0,path=null,last=0;
 function burst(kind,at,speed,seed){
  const look=looks[kind];if(!look)return 0;
  const force=Math.min(1,.25+speed/7),r=random(seed),n=Math.round(look.n*force);
  for(let i=0;i<n;i++){
   const b=bits[next];next=(next+1)%SIZE;
   const a=Math.PI*2*(i+r())/n,out=look.out*force*(.45+.55*r());
   b.x=at.x;b.z=at.z;b.y=kind==='floor'?.02:at.y-(kind==='rim'?.1:0);
   b.vx=Math.cos(a)*out;b.vz=kind==='board'?Math.abs(Math.sin(a))*out:Math.sin(a)*out;
   b.vy=look.up*force*(.5+r());
   b.age=0;b.life=look.life*(.7+.5*r());b.size=look.size*(.7+.6*r());
   b.ink=look.ink[Math.floor(r()*look.ink.length)];
  }
  return n;
 }
 // Fire each contact once, when the flight clock passes it. A new flight or a
 // jump back in time only moves the cursor.
 function follow(flight,u,point){
  if(flight!==path||u<last){path=flight;last=u;return 0}
  let n=0;
  for(const e of flight.ev)if(e.u>last&&e.u<=u&&e.speed>1){
   flight.at(e.u,point);
   n+=burst(e.kind==='wall'?'board':e.kind,point,e.speed,Math.round(e.u*1e5));
  }
  last=u;return n;
 }
 function step(dt){
  let alive=0;
  for(const b of bits){
   if(b.age>=b.life)continue;
   b.age+=dt;if(b.age>=b.life)continue;
   b.vy-=G*dt;const drag=Math.exp(-1.8*dt);b.vx*=drag;b.vz*=drag;
   b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;
   if(b.y<.012){b.y=.012;b.vy=Math.abs(b.vy)*.3;b.vx*=.6;b.vz*=.6}
   alive++;
  }
  return alive;
 }
 function clear(){path=null;last=0;for(const b of bits)b.life=0}
 return {bits,burst,follow,step,clear};
}
function mount(T,scene){
 const sim=create();
 const mesh=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshBasicMaterial({fog:false}),SIZE);
 mesh.frustumCulled=false;mesh.visible=false;scene.add(mesh);
 const m=new T.Matrix4(),ink=new T.Color(),at=new T.Vector3();
 return {
  frame(flight,u,dt,calm){
   if(calm){mesh.visible=false;return}
   if(flight)sim.follow(flight,u,at);
   mesh.visible=sim.step(Math.min(.05,Math.max(0,dt)))>0;
   if(!mesh.visible)return;
   sim.bits.forEach((b,i)=>{
    const k=b.age<b.life?b.size*(1-(b.age/b.life)**2):0;
    mesh.setMatrixAt(i,m.makeScale(k,k,k).setPosition(b.x,b.y,b.z));
    if(k)mesh.setColorAt(i,ink.set(b.ink));
   });
   mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
  },
  clear(){sim.clear();mesh.visible=false}
 };
}
root.ImpactFX={create,mount};
})(globalThis);
