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
