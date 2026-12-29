'use strict';
const assert=require('node:assert/strict');
require('../ball.js');require('../tour.js');require('../destinations.js');require('../net.js');
const all=Journey.clubs.map((_,i)=>Destinations.at(i,'en'));
assert.equal(all.length,30);
assert.equal(new Set(all.map(s=>s.city)).size,21);
assert.equal(new Set(all.map(s=>s.code)).size,16);
assert.deepEqual(all.slice(-3).map(s=>s.city),['Antwerp','Amsterdam','Vienna']);
for(const [i,s] of all.entries()){
 const eu=Destinations.at(i,'es');assert.equal(eu.id,s.id);
 assert(eu.nation&&eu.city&&s.city&&s.nation);
}
const vec=()=>({set(...a){this.a=a;return this},normalize(){return this}});
const point=(p,t)=>p.at(t/p.seconds,vec()).a;
const net=CourtNet.weave();
let attempts=0;
for(const ok of [true,false])for(const dir of [-1,1])for(const x of [.001,.38,1.15,2.7])
for(const error of ok?[3,4,5,6,7]:[8,9,10,11,12,13,14,15,16]){
 const shot={ok,dir,error};
 const a=Layup.path(x,3.25,shot),b=Layup.path(-x,3.25,shot);
 assert.equal(!!a.through,ok);assert.equal(a.through,b.through);
 assert.equal(a.ev[0].kind,'board');assert.deepEqual(a.ev,b.ev.map(e=>({...e,n:[-e.n[0]||0,e.n[1],e.n[2]]})),'the other hand mirrors every contact');
 const t=a.ev[0].u*a.seconds;
 assert(t>1&&t<1.1);assert(point(a,t-.012)[2]>point(a,t)[2]&&point(a,t+.012)[2]>point(a,t)[2]);
 if(ok){
  assert(a.through*a.seconds<1.45);
  const at=net.rest.slice();net.deform(a,a.through+.07,at);assert.notDeepEqual(at,net.rest);
 }
 let prev;
 for(let ms=0;ms<=1760;ms+=4){
  const pos=point(a,ms/1000),opp=point(b,ms/1000);
  assert(pos.every(Number.isFinite)&&pos[1]>=.1219);
  assert(Math.hypot(pos[0]+opp[0],pos[1]-opp[1],pos[2]-opp[2])<1e-5);
  if(prev)assert(Math.hypot(...pos.map((v,i)=>v-prev[i]))<.055);
  prev=pos;
 }
 const r=Layup.release;
 const l=point(a,r-.001),m=point(a,r),n=point(a,r+.001);
 assert(Math.hypot(...m.map((v,i)=>2*v-l[i]-n[i]))<.0004);
 assert.deepEqual(point(a,1.76),[a.drop.x,a.drop.y,a.drop.z]);
 attempts+=2;
}
for(const round of [0,5,12,21,29])for(const side of [-1,1])for(const factor of [-1.25,-.94,-.74,0,.73,.96,1.3]){
 const g=new Tour.Game(Tour.load(),'match',round,()=>side>0?.85:.22);
 g.newPoss(0,'rep');g.posTime=g.period*g.center;
 g.act(g.side>0?'crossR':'crossL');for(let i=0;i<100;i++)g.step(.01);
 assert(g.canDunk);g.posTime=(g.center+g.width*factor)*g.period;g.act('shoot');
 const p=g.flight.path,expected=Number(Math.abs(factor)<1);
 assert.equal(!!p.dunk,!factor);assert.equal(!!p.layup,!!factor);
 if(!factor)assert(p.ev.some(e=>e.kind==='floor'&&e.u*p.seconds<1.76));
 for(let i=1;i<=180;i++){
  g.step(.01);assert.equal(g.score[0],expected&&i/1000*10+1e-6>=p.through*p.seconds?1:0);
 }
 assert.equal(g.stats[0].made,expected);
}
console.log(attempts,'mirrored bank shots, 70 full drives, scoring and 30 tour stops verified.');
