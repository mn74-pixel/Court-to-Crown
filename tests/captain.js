'use strict';
const assert=require('node:assert/strict');
require('../tour.js');require('../ball.js');require('../captain.js');
const seed=n=>()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296);
const start=n=>new Courtside.Exhibition('Ace',4,seed(n));
const tick=(g,n)=>{for(let i=0;i<n&&!g.done;i++)g.step(.025)};
const vec=()=>({set(x,y,z){Object.assign(this,{x,y,z})}});
for(const d of [.38,.42,.73]){
 const from={x:-3,y:1.16,z:5},to={x:3,y:1.28,z:7},p=vec();
 BallSim.passAt(p,from,to,0,d);assert.equal(p.x,-3);assert.equal(p.y,from.y);
 BallSim.passAt(p,from,to,d/2,d);assert.equal(p.x,0);assert(Math.abs(p.y-1.22-9.81*d*d/8)<1e-8);
 BallSim.passAt(p,from,to,d,d);assert.equal(p.z,7);assert.equal(p.y,to.y);
}
{
 const g=start(1);
 assert(!g.request(3));assert(g.request(1));assert(g.request(1));assert.equal(g.next,null);
 assert(g.request(2));tick(g,68);assert.equal(g.at(0,2).name,'Sol');
 g.request(2);g.release(true,true,1);tick(g,72);
 assert.equal(g.phase,'clear');assert.equal(g.at(0,2).name,'Sol');assert.equal(g.loose.path.through!==null,true);
 g.turnover('out');tick(g,98);assert.equal(g.at(0,2).name,'Milo');assert.equal(g.next,null);
}
{
 const g=start(3);g.clock=.01;tick(g,72);assert.deepEqual(g.ot,[0,0]);assert.equal(g.attack,1);
 tick(g,80);g.release(true,true,1);tick(g,75);assert(g.done);assert.deepEqual(g.score,[0,2]);
}
const data=[0,1,2].map(()=>({shots:0,deep:0}));
const waits=[];
let games=0,shots=0,changes=0,tips=0;
for(let i=1;i<=90;i++){
 const g=start(12889*i),style=i%3,career=Tour.load(),before=JSON.stringify(career);
 assert.equal(new Set(g.people.slice(0,4).map(x=>x.no)).size,4);
 g.call(style);let prev=0,last=null,pending,when=0;
 for(let j=0;j<32000&&!g.done;j++){
  if(j===72||j===2900||j===6000){
   if(g.next===null){g.request(0);pending=g.at(0,0).id;when=g.elapsed}
  }
  const old=g.phase;g.step(.025);
  if(g.swaps.length!==prev){
   assert.equal(old,'check');
   for(const event of g.swaps.slice(prev)){
    if(event.side===0){assert.equal(event.out,pending);waits.push(g.elapsed-when)}
    assert(!g.active.includes(event.out));assert(g.active.includes(event.into));changes++;
   }
   prev=g.swaps.length;
  }
  if(g.phase==='tip'&&old!=='tip'){tips++;assert(g.tip.to.z< -1.6)}
  if(g.flight&&g.flight!==last){
   last=g.flight;shots++;
   assert.equal(last.path.through!==null,last.ok);
   assert.equal(last.points,g.range);assert(Object.values(last.path.drop).every(Number.isFinite));
   assert.equal(g.sc>0,true);
  }
 }
 assert(g.done&&g.score[0]!==g.score[1]);
 assert(g.ot||!g.clock||Math.max(...g.score)>=21);
 assert.equal(new Set(g.active).size,6);
 for(let side=0;side<2;side++){
  const players=g.people.slice(side*4,side*4+4);
  const sum=k=>players.reduce((s,a)=>s+a[k],0);
  assert.equal(sum('pts'),g.score[side]);
  for(const key of ['made','fg','reb','to','ast'])assert.equal(sum(key),g.stats[side][key],key);
  for(const a of players)assert(a.energy>=12&&a.energy<=100);
 }
 data[style].shots+=g.stats[0].fg;data[style].deep+=g.stats[0].long;
 Tour.settle(career,g);assert.equal(JSON.stringify(career),before);games++;
}
const rates=data.map(d=>Math.round(d.deep/d.shots*100));
assert(rates[1]<rates[0]-15&&rates[2]>rates[0]+15);
waits.sort((a,b)=>a-b);
console.log({games,shots,changes,tips,arcPct:rates,subMedian:Math.round(waits[Math.floor(waits.length/2)])});
{
 const bodies=[{x:0,z:8.25},{x:0,z:8.25},{x:-.1,z:8},null,{x:.43,z:7.89}];
 Tour.spacePlayers(bodies,0);
 assert.deepEqual(bodies[0],{x:0,z:8.25});
 for(const a of bodies)for(const b of bodies)if(a&&b&&a!==b)assert(Math.hypot(a.x-b.x,a.z-b.z)>.64);
}
