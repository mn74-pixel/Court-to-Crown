'use strict';
const assert=require('node:assert/strict');
require('../movement.js');
// Synthetic front views. In 2D the knee can remain at 180° throughout.
function pose(d,{lean=0,shift=0,scale=1,mask=-1,side=false}={}){
 const a=Array(33).fill({x:0,y:0,visibility:0});
 for(let j=0;j<2;j++){
  if(j===mask)continue;
  const x=.4+j*.2;
  for(const [id,y] of [[11,.19+d*1.35+lean],[23,.49+d],[25,.71],[27,.9]])
   a[id+j]={x:side&&id===23?x-d:x,y:.9+scale*(y-.9)+shift,visibility:.98};
 }
 return Movement.posture(1,a,480,640);
}
const top=pose(0),bottom=pose(.115);
function session(ms=85){
 let n=0,t=0,c=new Movement.Counter(1);
 return (p,repeats=1)=>{
  for(let i=0;i<repeats;i++)n+=c.step(t+=ms,p).count;
  return n;
 };
}
for(const step of [55,83,125,170,250]){
 const f=session(step);
 f(bottom,8);assert.equal(f(top,8),0);
 for(let i=1;i<=5;i++){
  const cfg={mask:i%2,side:i%2===1};
  f(pose(.05,cfg),2);f(pose(.115,cfg),4);f(null);f(pose(.09,cfg),2);
  assert.equal(f(pose(0,cfg),6),i);
 }
}
const f=session();
f(top,6);
for(const p of [pose(.04),pose(0,{lean:.18}),pose(0,{shift:.055}),pose(0,{scale:.72}),pose(0,{shift:-.07})]){
 f(p,10);assert.equal(f(top,8),0);
}
f(bottom);assert.equal(f(top,10),0);
f(bottom,5);f(null,10);assert.equal(f(top,10),0);
f(bottom,5);f(null,3);assert.equal(f(top,10),1);
f(bottom,80);assert.equal(f(top,6),2);
console.log('Squats: front and side views, 4–18 Hz, interruptions, held poses, scale, motion and isolated errors OK');
const interrupted=new Movement.Counter(1);
for(let t=0;t<500;t+=80)interrupted.step(t,top);
assert(interrupted.ref);
assert.equal(interrupted.step(480,bottom).count,0);
assert.equal(interrupted.step(NaN,bottom).cue,'frame');
assert(!interrupted.ref);
for(let t=0;t<400;t+=80)assert.equal(interrupted.step(t,top).count,0);
// A half-second blackout must never connect descent and ascent.
for(const gap of [4,5,6]){
 const reps=session(85);reps(top,8);reps(bottom,6);reps(null,gap);assert.equal(reps(top,8),0);
 reps(bottom,6);assert.equal(reps(top,8),1);
}
