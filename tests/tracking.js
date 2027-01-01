'use strict';
const assert=require('node:assert/strict');
require('../movement.js');require('../tracking.js');require('../bounce.js');
global.window=global;require('../court-audio.js');
const person=(d,feet=.9,visible=1)=>{
 const p=Array(33).fill(null);
 for(let i=0;i<2;i++)for(const [id,y] of [[11,.18+1.3*d],[23,.49+d],[25,.71],[27,feet]])
  p[id+i]={x:.42+i*.16,y,visibility:id===27?visible:1};
 return p;
};
const tr=new RepTracking(1);let t=0,reps=0;
function send(p,n){while(n--)reps+=tr.frame(t+=83,p,480,640).count}
send(person(0),7);send(person(.06),2);send(person(.125,.9,0),3);
send(person(.05),2);send(person(0),5);assert.equal(reps,1);
send(person(.12),6);send(person(.12,.77),2);send(person(0),6);assert.equal(reps,2);
send(person(.12),6);send(null,10);send(person(0),6);assert.equal(reps,2);
send(person(.12),6);for(let i=0;i<5;i++)assert.equal(tr.frame(t+=85,person(0),640,480).count,0);
assert.equal(Movement.posture(2,Array(33),640,480),null);
const timer=new RepTracking(4);
const plank=Array(33).fill(null);
for(const [id,x,y] of [[11,.25,.44],[13,.25,.62],[23,.48,.47],[27,.84,.52]])plank[id]={x,y,visibility:1};
let seconds=0;
for(const t of [0,100,200,300,400,900,1000,1100])seconds+=timer.frame(t,plank,640,480).count;
assert.equal(seconds,0);
plank[25]={x:.65,y:.85,visibility:1};
for(let i=0;i<20;i++)assert.equal(timer.frame(1200+i*100,plank,640,480).count,0);
// Side view: elbows bending alone must not trigger a push-up.
function set(k,poses){
 const c=new Movement.Counter(k);let t=0,n=0;
 for(const [pose,ticks] of poses)for(let i=0;i<ticks;i++)n+=c.step(t+=83,pose).count;
 return n;
}
const extended={top:true,arms:120,view:1,base:230},bend={bottom:true,arms:115,view:1,base:230};
assert.equal(set(2,[[extended,5],[bend,5],[extended,5]]),0);
assert.equal(set(2,[[extended,5],[{...bend,arms:65},5],[extended,5]]),1);
const closed={low:true,top:true,closed:true};
assert.equal(set(3,[[closed,4],[{wide:true},3],[{high:true},2],[closed,4]]),1);
assert.equal(set(3,[[closed,4],[{wide:true},3],[{},4],[{high:true},3],[closed,4]]),0);
const b=Buffer.from(CourtAudio.pcm,'base64'),pcm=new Int16Array(b.buffer,b.byteOffset,b.length/2);
let start=0;
for(const [name,[n,len]] of Object.entries(CourtAudio.groups)){
 if(['rim','board','catch','street','wood'].includes(name)){
  let count=0;const mic=new Bounce(24000,e=>count+=e.count);
  mic.push(new Float32Array(29000));
  for(let i=0;i<20;i++){
   const off=start+i%n*len;
   mic.push(Float32Array.from(pcm.subarray(off,off+len),v=>.08*v/32768));
   mic.push(new Float32Array(15473-len));
  }
  assert.equal(count,['street','wood'].includes(name)?20:0,name);
 }
 start+=n*len;
}
console.log('Occluded ankles, view changes, side push-ups, staggered jacks, plank gaps and recorded audio controls OK');

const frozen=new RepTracking(1);
let ms=0;
for(const d of [0,0,0,0,0,0,.06,.12,.12,.12,.12])frozen.frame(ms+=83,person(d),480,640);
assert.equal(frozen.stale(ms+640),null);
assert.deepEqual(frozen.stale(ms+651),{count:0,cue:'frame',tracked:false,ready:false,depth:0});
assert.equal(frozen.stale(ms+850),null);
ms+=900;
for(let i=0;i<8;i++)assert.equal(frozen.frame(ms+=83,person(0),480,640).count,0);
for(const kind of [1,2,3,4]){
 const counter=new RepTracking(kind);
 counter.frame(0,null,640,480);
 assert.equal(counter.frame(0,null,640,480).count,0);
 assert.equal(counter.stale(800).count,0);
}
// A camera jump during descent must not splice two partial repetitions.
const cut=new RepTracking(1);
let ct=0,all=0;
function frames(depth,n,dx=0){
 for(let i=0;i<n;i++){
  const pose=person(depth);
  for(const a of pose)if(a)a.x+=dx;
  all+=cut.frame(ct+=83,pose,480,640).count;
 }
}
frames(0,8);frames(.13,6);frames(0,7,.28);assert.equal(all,0);
frames(.12,6,.28);frames(0,7,.28);assert.equal(all,1);
const floating=person(0);
floating[15]={x:.3,y:.1,visibility:1};floating[16]={x:.7,y:.1,visibility:1};
floating[28].y=.32;
assert.equal(Movement.posture(3,floating,480,640),null);
console.log('Torso continuity, interrupted squat and partial jack checks OK');
// A camera blackout between a push-up and standing back up must not complete it.
const dip={...bend,arms:65};
assert.equal(set(2,[[extended,5],[dip,6],[null,5],[extended,5]]),0);
assert.equal(set(2,[[extended,5],[dip,6],[null,1],[extended,5]]),1);
assert.equal(set(2,[[extended,5],[{...dip,base:NaN},6],[extended,5]]),0);
assert.equal(set(2,[[extended,5],[dip,6],[{...extended,view:2},6],[extended,5]]),0);
function jack(open){const p=person(0);for(let i=0;i<2;i++){p[15+i]={x:.3+.4*i,y:open?.08:.52,visibility:1};if(open)p[27+i].x=.3+.4*i}return p}
for(const [id,cue] of [[27,'feet'],[16,'hands'],[12,'shoulders']]){
 const p=jack(false),c=new RepTracking(3);p[id].x=1.1;
 for(let t=0;t<500;t+=100)c.frame(t,p,480,640);
 assert.equal(c.frame(500,p,480,640).cue,cue);
}
for(const gap of [100,200,450,900]){
 const c=new RepTracking(3);let n=0;
 for(const t of [0,100,200,300,300+gap,400+gap])n+=c.frame(t,jack(t===200||t===300),480,640).count;
 assert.equal(n,gap<390?1:0);
}
