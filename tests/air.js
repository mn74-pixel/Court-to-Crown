// The ball in the air: drag shortens a throw, backspin holds it up, and replays without air stay as they were.
'use strict';
const assert=require('node:assert/strict');
require('../ball.js');
const at=()=>({set(x,y,z){this.p=[x,y,z];return this}});
const where=(path,u)=>{const o=at();path.at(u,o);return o.p};
// Saved tapes, layups and dunks fly in still, thin air: 9.81 m/s² and nothing else, or old codes would end differently.
{
 const s=[1,2,6],v=[-.4,4.5,-1.2],path=BallSim.release(s,v,[3,0,1],0,1);
 for(const t of [.2,.5,.8]){
  const p=where(path,t);
  for(const i of [0,1,2])assert(Math.abs(p[i]-(s[i]+v[i]*t-(i===1?4.905*t*t:0)))<.012,'plain flight at '+t);
 }
}
// A jump shot meets the rim plane where it was aimed although the air bends the arc.
let bent=0,squeezed=0;
for(const [x,z] of [[0,4.6],[3.2,4.2],[-5.2,5],[.4,8.1]])for(const f of [{ok:true,clean:true,error:0},{ok:true,clean:false,error:5},{ok:false,clean:false,error:11}]){
 const path=BallSim.courtShot(x,z,{points:1,dir:1,...f}),T=path.seconds,a=where(path,.1),b=where(path,.8);
 assert.equal(path.through!==null,f.ok);
 // Over level ground an ideal arc keeps its forward speed. This one loses some of it to the air.
 const run=(u,w)=>{const p=where(path,u),q=where(path,w);return Math.hypot(p[0]-q[0],p[2]-q[2])/(w-u)/T};
 const early=run(.12,.24),late=run(.66,.78);assert(late<early*.995&&late>early*.8,'drag '+early+' '+late);bent++;
 assert(b[1]>2.6&&a[1]>2);
 // The squeeze stays small, points along a unit normal and is gone soon after.
 const out={};
 for(let u=0;u<2.2;u+=.002){
  path.squeeze(u,out);
  assert(Number.isFinite(out.amount)&&Math.abs(out.amount)<=.2);
  if(out.n&&out.amount){squeezed++;assert(Math.abs(Math.hypot(...out.n)-1)<1e-6)}
 }
}
assert(bent===12&&squeezed>50);
assert.equal(BallSim.squash(-.01,9),0);assert.equal(BallSim.squash(.4,9),0);
assert(BallSim.squash(.014,8)>.15&&BallSim.squash(.04,8)<0,'flat first, then it springs past round');
console.log('Air drag, spin, plain replays and ball squeeze OK');
for(const a of [.05,.25,.6,1]){
 const h=t=>BallSim.handleHeight(a,t),dt=.000001;
 assert.equal(h(0),a);assert.equal(h(.2),0);assert(Math.abs(h(.4)-1)<1e-10);
 assert(Math.abs(h(.2+dt)/h(.2-dt)-BallSim.floorReturn(8.2*a))<.001);
 for(let i=1;i<=400;i++)assert((h(i/1000)-h((i-1)/1000))*(i<=200?-1:1)>=-1e-10);
}
