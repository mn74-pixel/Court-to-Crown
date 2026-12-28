'use strict';
const assert=require('node:assert/strict');
require('../tour.js');require('../ball.js');require('../net.js');
const J=Journey,T=Tour;
const roundtrip=p=>T.load(JSON.parse(JSON.stringify(p)));
const legacy=[0,1,2,3,4,5,6,8,10,11,14,16,27,28,29,30];
for(const [r,index] of legacy.entries()){
 const s={round:r,driveway:true,cups:2,coins:75,practice:[31,11,15,12],skills:[8,9,10,11],records:[[Math.min(r,14),20,22,10,11]]};
 const p=T.load(s);
 assert.equal(p.round,index);assert.deepEqual(roundtrip(p),p);
 assert.equal(p.cups,s.cups);assert.equal(p.coins,75);assert.deepEqual(p.practice,s.practice);
 assert.deepEqual(p.skills,s.skills);assert.equal(s.records[0][0],Math.min(r,14));
}
assert.deepEqual(J.starts.slice(1).map((n,i)=>n-J.starts[i]),[3,3,5,6,8,5]);
const finish=(p,win=true,r=p.round)=>{
 const g=new T.Game(p,'match',r);g.done=true;g.score=win?[21,16]:[14,21];g.stats[0].ast=1;
 T.settle(p,g);const coins=p.coins;T.settle(p,g);assert.equal(p.coins,coins);return g;
};
{
 let p=T.load();finish(p,false);assert.equal(p.round,0);
 assert(J.alternate(p,true));p=roundtrip(p);
 const g=new T.Game(p);assert.equal(g.clock,180);assert.equal(g.rival,'Night Shift');
 g.newPoss(0,'rep');g.score=[6,4];g.release(true,true,1);for(let n=0;n<180;n++)g.step(.01);
 assert(g.done);T.settle(p,g);assert.equal(p.round,1);assert(!p.journey.route);assert(p.journey.via[0]);
 assert.equal(roundtrip(p).records[0][5],1);assert.equal(J.pending(p),0);
 assert(!J.decide(p,1,1));assert(J.decide(p,0,1));assert(!J.decide(p,0,0));
 const rep=p.journey.rep.slice();finish(p,false,0);assert.deepEqual(p.journey.rep,rep);assert(!p.journey.loss);
 p.round=27;finish(p,false);assert(!J.alternate(p,true));
}
{
 const p=T.load();assert(!J.choose(p,0));assert(!J.choose(p,6));
 p.practice.fill(410);
 for(let i=0;i<6;i++){
  assert(J.choose(p,i));assert.equal(J.lead(roundtrip(p)),i);
  const a=J.perks(p);
  assert(a[['deep','cross','block','board','pass','rim'][i]]>0);
  assert.equal(['deep','cross','block','board','pass','rim'].filter(k=>a[k]>0).length,1);
 }
 p.journey.rep[3]=60;
 const g=new T.Game(p,'shoot'),width=g.width;g.setGoal={reed:true};assert(g.width<width);
 g.train(2,true);assert.equal(p.skills[2],4);assert.equal(p.journey.xp[5],2);
}
for(const shot of [true,false]){
 const g=new T.Game(T.load());g.newPoss(0,'rep');g.posTime=g.period*g.center;
 g.act(g.side>0?'crossR':'crossL');for(let n=0;n<100;n++)g.step(.01);
 assert(g.canDunk);g.posTime=(g.center+(shot?0:.3))*g.period;g.act('shoot');
 const path=g.flight.path;
 assert.equal(!!path.dunk,shot);if(!shot)continue;
 const pt={set(x,y,z){Object.assign(this,{x,y,z});return this}};
 let prev;
 for(let t=0;t<=1760;t++){
  path.at(t/1000/path.seconds,pt);
  assert(pt.y>=.122);if(prev)assert(Math.hypot(pt.x-prev.x,pt.y-prev.y,pt.z-prev.z)<.014);
  prev={...pt};
 }
 path.at(1,pt);assert.equal(pt.y,BallSim.RIM_Y);assert.equal(Math.hypot(pt.x,pt.z),0);
 for(let n=0;n<87;n++)g.step(.01);assert.equal(g.score[0],0);g.step(.02);assert.equal(g.score[0],1);
 for(let n=0;n<90;n++)g.step(.01);assert.equal(g.score[0],1);
}
const endings=new Set();
for(let mask=0;mask<2048;mask++){
 const p=T.load();
 for(let n=0;n<30;n++){
  const i=J.pending(p);if(i>=0)assert(J.decide(p,i,(mask>>i)&1));
  assert.equal(J.pending(p),-1);finish(p);assert.equal(p.round,n+1);
  assert(p.journey.rep.every(v=>v>=0&&v<=100));
 }
 assert.equal(p.cups,1);const id=p.journey.ending;endings.add(id);
 assert(roundtrip(p).journey.endings[id]);J.reset(p);assert(p.journey.endings[id]);assert.equal(p.journey.ending,-1);
}
assert.equal(endings.size,5);
console.log('16 legacy stages, six roles, dunk, play-in, 2048 story paths and five endings verified.');
