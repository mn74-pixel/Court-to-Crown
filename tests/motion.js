'use strict';
const assert=require('node:assert/strict');
require('../motion.js');require('../ball.js');require('../net.js');
const {jump,step,dribble}=CourtMotion;
const apex=.032+2.57/9.81;
assert.equal(jump(0).height,0);
assert.ok(Math.abs(jump(apex).height-2.57**2/19.62)<1e-8);
assert.equal(jump(.6).height,0);assert(jump(.71).bend>.14);
assert.equal(dribble(0),0);assert.equal(dribble(1),0);
assert.equal(dribble(1/1.76),1);
for(let i=0;i<360;i++){
 const a=i/180*Math.PI;
 for(let dir=0;dir<=7;dir++){
  const [l,h]=step(a,1,dir*Math.PI/4,1),[r,k]=step(a,1,dir*Math.PI/4,-1);
  assert(l>r&&h>=0&&k>=0&&Math.min(h,k)<1e-12);
 }
 const b=dribble(i/360);assert(b>=0&&b<=1);
}
const {rest,deform,edges}=CourtNet.weave();assert.equal(rest.length,84*3);assert.equal(edges.length,156);
let count=0;
for(const d of [1.9,2.7,3.8,5,6.6,7.1,8.25,8.8])for(const a of [-1,-.38,0,.33,1])
 for(const ok of [true,false])for(const dir of [-1,1])for(const clean of ok?[false,true]:[false]){
 const path=BallSim.courtShot(d*Math.sin(a),d*Math.cos(a),{ok,clean,dir,error:ok?2:11});
 assert.equal(path.through!=null,ok);count++;
 function sample(t){
  const out=rest.slice();deform(path,(path.through??1)+t/path.seconds,out);
  assert.deepEqual(out.slice(0,36),rest.slice(0,36));
  assert(out.every(Number.isFinite));
  return out;
 }
 const at=sample(.07);
 if(ok){
  const delta=Math.max(...at.map((x,i)=>Math.abs(x-rest[i])));
  assert(delta>.003&&delta<.19);
  sample(.6);sample(.01);assert.deepEqual(at,sample(.07));
 }else assert.deepEqual(at,rest);
 assert.deepEqual(sample(1.11),rest);
}
console.log('Jump, footwork, bounce and net replay OK for',count,'shot paths.');

// Identical ground distance gives the same stride regardless of refresh rate.
function cut(fps){
 const state={};
 for(let i=0;i<=fps;i++){
  const t=i/fps,vx=t<.5?4:-4;
  CourtMotion.gait(state,{i:0,x:4*Math.min(t,1-t),z:0,vx,vz:0,a:0,leap:-1},t);
  assert(Number.isFinite(state.phase+state.run+state.head+state.bank));
  assert(state.run>=0&&state.run<=1);
  if(i===fps/2)assert(state.vx>0&&state.bank<0);
 }
 return state
}
const at30=cut(30),at60=cut(60),at120=cut(120);
assert(Math.abs(at30.phase-at120.phase)<1e-8);
assert(Math.abs(at60.vx-at120.vx)<.01);
const samplePose=n=>({hL:[n,1,.4],hR:[-n,1,.4],fL:[.2,0,.1],fR:[-.2,.1,0],tw:n});
CourtMotion.flow(at30,samplePose(0),1);
const blend=CourtMotion.flow(at30,samplePose(.5),1+1/60);
assert(blend.hL[0]>0&&blend.hL[0]<.25&&blend.fL[1]===0);
CourtMotion.gait(at30,{i:0,x:5,z:0,vx:0,vz:0,a:0,leap:-1},0);
assert.equal(at30.pose,null);
// Blender controls must leave the shot target alone and wrap across the stride seam.
{
 const pose=()=>({c:.12,l:.1,tw:0,hL:[.3,1,.2],hR:[-.3,1,.2],fL:[.2,0,0],fR:[-.2,0,0]});
 for(const name of ['finish','cut','guard','shot'])for(const sign of [-1,1]){
  for(let i=0;i<=100;i++){
   const p=pose();CourtMotion.accent(p,name,i/100,sign);
   assert.deepEqual(p.hL,pose().hL);assert.deepEqual(p.hR,pose().hR);
   assert(Object.values(p).flat().every(Number.isFinite));
   assert(p.fL[1]>=0&&p.fR[1]>=0);
   if(i===0||i===100)assert.equal(p.c,.12);
  }
 }
 for(const run of [.15,.5,1])for(const head of [0,1.57,-1.57,Math.PI]){
  let initial;for(let i=0;i<=240;i++){
   const phase=i*Math.PI/120,p=pose();
   CourtMotion.stride(p,{run,head,phase},false);
   assert(p.fL[0]>p.fR[0]&&p.fL[1]>=0&&p.fR[1]>=0);
   assert(Math.abs(CourtMotion.bounce(i/240))<.12);
   if(!i)initial=p.fL[2];if(i===240)assert(Math.abs(p.fL[2]-initial)<1e-8);
  }
 }
}
