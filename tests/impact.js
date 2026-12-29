const assert=require('node:assert/strict');
require('../ball.js');require('../impact.js');
const at={x:0,y:0,z:0,set(x,y,z){this.x=x;this.y=y;this.z=z}};
const shots=[];
for(const [x,z] of [[0,4.5],[3,5],[-5,5.2]])for(const f of [{ok:true,clean:true,error:0},{ok:true,clean:false,error:6},{ok:false,clean:false,error:11}])
 shots.push({f,path:BallSim.courtShot(x,z,{points:1,dir:1,...f})});
let rim=0;
for(const {path} of shots){
 const fx=ImpactFX.create();let fired=0,alive=0;
 for(let u=0;u<1.76/path.seconds;u+=1/72/path.seconds){fired+=fx.follow(path,u,at);alive=Math.max(alive,fx.step(1/72))}
 const loud=path.ev.filter(e=>e.u>0&&e.speed>1&&e.u<1.7/path.seconds);
 assert(loud.length?fired>0:fired===0,JSON.stringify(path.ev));
 if(loud.some(e=>e.kind==='rim'))rim++;
 assert(alive<=56);
 for(const b of fx.bits)assert([b.x,b.y,b.z].every(Number.isFinite)&&b.y>=0);
 for(let i=0;i<120;i++)alive=fx.step(1/60);
 assert.equal(alive,0,'debris settles');
 // One pass over the same moment does not fire twice, a rewind stays silent.
 const u=1.7/path.seconds;assert.equal(fx.follow(path,u,at),0);assert.equal(fx.follow(path,.1,at),0);
}
assert(rim>0);
assert.equal(ImpactFX.create().burst('net',at,5,1),0);
console.log('impact ok');
