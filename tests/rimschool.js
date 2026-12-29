'use strict';
const assert=require('node:assert/strict');
require('../tour.js');require('../ball.js');require('../net.js');
const R=RimSchool,net=CourtNet.weave();
const p=Tour.load();
const start=()=>{
 const g=new Tour.Game(p,'shoot');
 assert(R.start(g));return g;
};
for(const flag of ['studio','network','exhibition','setGoal','rack']){
 const g=new Tour.Game(p,'shoot');g[flag]=true;assert(!R.start(g));
}
assert(!R.start(new Tour.Game(p)));
assert.equal(Tour.load({night:{rim:13}}).night.rim,undefined);
assert.equal(Tour.load({night:{rim:'12'}}).night.rim,undefined);
const early=start();R.finish(early);assert.equal(p.night.rim,undefined);
for(const [offset,want] of [[1.13,0],[.73,1],[0,2],[-.43,2],[-.83,1],[-1.09,0]]){
 for(const step of [1/24,1/60,1/120]){
  const g=start();let width=1;
  for(let i=0;i<6;i++){
   assert(Math.sign(g.pos[0][0])===(i%2?1:-1));assert(g.width<=width);width=g.width;
   g.posTime=g.period*(g.center+offset*g.width);assert(g.act('shoot'));assert(!g.act('shoot'));
   for(let j=0;j<320&&g.phase==='air';j++)g.step(step);
   assert.equal(g.phase,'film47');assert(!g.act('shoot'));assert.equal(g.rimLab.score,want*(i+1));
   const snapshot=JSON.stringify(p),s=g.rimLab,r=s.review;
   assert.equal(g.reps,i+1);assert.equal(r.at>0&&r.at<1.76,true);
   const path=g.flight.path;
   assert.equal(path.through!=null,want!==0);assert.equal(!!path.dunk,want===2);
   if(want===2)assert.equal(path.handed,Math.sign(g.pos[0][0]));
   const time0=r.time;
   R.orbit(s,1,-1);assert.equal(s.angle,2);assert.equal(s.yaw,-1.48);assert.equal(s.pitch,-.36);
   R.orbit(s,-1,1);assert.equal(s.yaw,1.48);assert.equal(s.pitch,1.12);
   assert.equal(time0,r.time);assert.equal(g.reps,i+1);
   const first=net.rest.slice();net.deform(path,1.08,first);
   for(const time of [1.73,0,.24,.8,.93,.12,.91]){
    r.time=time;const view=R.sample(g,0);assert.equal(view.phase,'air');assert(view.replay);
    assert.equal(view.flight.scored,time>=r.at);
    const out=net.rest.slice();net.deform(path,time/path.seconds,out);assert(out.every(Number.isFinite));
    g.step(.1);R.review(g);
   }
   const again=net.rest.slice();net.deform(path,1.08,again);assert.deepEqual(first,again);
   r.time=0;r.playing=true;R.sample(g,1);assert.equal(r.time,.4);
   R.sample(g,5);assert(!r.playing);assert.equal(r.time,1.76);
   assert.equal(JSON.stringify(p),snapshot);
   assert.equal(R.advance(g),i!==5);
  }
  R.finish(g);const record=g.rimLab.record;R.finish(g);assert.equal(g.rimLab.record,record);
  assert.equal(p.night.rim,offset===1.13?0:offset===.73?6:12);
  assert.deepEqual(Tour.load(p).night,p.night);
 }
}
const vec=()=>({set(x,y,z){this.x=x;this.y=y;this.z=z;return this}});
for(const x of [.65,1.2,2.15,2.7]){
 const a=Finish.path(x,3.25),b=Finish.path(-x,3.25);
 let prev;
 for(let ms=0;ms<=1760;ms+=4){
  const u=ms/1000/a.seconds,v=a.at(u,vec()),w=b.at(u,vec());
  assert(Math.hypot(v.x+w.x,v.y-w.y,v.z-w.z)<.00001);
  assert(v.y>=.1219);
  if(prev)assert(Math.hypot(v.x-prev.x,v.y-prev.y,v.z-prev.z)<.05);
  prev=v;
  const h=Finish.hinge(u,[a]);assert(h>=-.09&&h<=.195);
 }
 assert(Finish.hinge(1,[a])>.06);assert.equal(Finish.hinge(2,[a]),0);
}
