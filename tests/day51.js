'use strict';
const assert=require('node:assert/strict');
require('../ball.js');require('../tour.js');require('../street.js');
for(const t of [.26,.72,1.14]){
 const a={x:1,y:1.55,z:7},b={x:-3,y:2.55,z:1},out={set(x,y,z){Object.assign(this,{x,y,z})}};
 const pos=s=>{BallSim.airPass(out,a,b,s,t);return [out.x,out.y,out.z]};
 assert.deepEqual(pos(0),Object.values(a));assert.deepEqual(pos(t),Object.values(b));
 const m=pos(t/2);assert(m[0]<-1&&m[1]>2.05);
 const acc=(pos(t/2-.001)[1]-2*m[1]+pos(t/2+.001)[1])*1e6;
 assert(acc<-9.7&&acc>-13);
}
const p=Tour.load({}),l=p.legend;
p.coins=500;l.xp=200;
assert(!Legend.learn(l,1,1));assert(Legend.learn(l,1,0));assert(Legend.learn(l,1,1));
const o=Legend.offers(p,20800)[0];assert(Legend.sign(p,o));assert(!Legend.sign(p,o));assert.equal(p.coins,500-o.fee);
Legend.start(l,2);
const g=new Street.Match(p,0,Rival.seeded(5),Legend.setup(p));
for(let f=0;!g.done&&f<50000;f++)g.step(.02);
assert(g.done);Legend.finish(p,g,20800);
assert.equal(l.hist.length,1);assert.deepEqual(Tour.load(JSON.parse(JSON.stringify(p))).legend,l);
assert(!Legend.plus(p));p.round=30;assert(Legend.plus(p));assert.equal(l.loop,1);assert.equal(p.round,0);
console.log('Air passes, signing, tree, career save and NG+ OK');

// Zero-distance contact and pinned sideline must not launch either player.
{
 const game=new Street.Match(Tour.load({}),0,Rival.seeded(5));
 game.newPoss(0,'live');
 const F=game.floor,a=F[0],b=F[3];
 F.forEach((f,i)=>Object.assign(f,{x:i*2-5,z:8,vx:0,vz:0}));
 for(const [x,z] of [[0,2],[7.1,10.4],[-7.1,-.9],[7.1,1]]){
  Object.assign(a,{x,z,vx:2,vz:1});Object.assign(b,{x,z,vx:-2,vz:-1});
  game.bodies(a,false);
  assert(Math.abs(Math.hypot(a.x-b.x,a.z-b.z)-.64)<1e-6);
  for(const f of [a,b]){
   assert(Math.abs(f.x)<=7.1&&f.z>=-.9&&f.z<=10.4);
   assert(Math.hypot(f.x-x,f.z-z)<=.640001);
   assert(Math.hypot(f.vx,f.vz)<=2.24);
  }
 }
 Object.assign(a,{x:0,z:2,vx:-1,vz:0});Object.assign(b,{x:.61,z:2,vx:1,vz:0});
 game.bodies(a,false);assert.deepEqual([a.vx,b.vx],[-1,1]);
 Object.assign(game.holder,{x:0,z:3});Object.assign(game.onBall,{x:0,z:2});
 assert.equal(game.readDrive(game.holder),-1);
 game.onBall.z=4;
 const free=F.slice(3).filter(f=>f!==game.onBall);
 free.forEach((f,i)=>Object.assign(f,{x:i?2:-2,z:3,leap:-1,stun:0}));
 F[game.man[free[0].i-3]].task='cut';
 F[game.man[free[1].i-3]].task='spot';
 assert.equal(game.readDrive(game.holder),free[1].i);
 game.phase='pass';assert.equal(game.readDrive(game.holder),-1);
}
