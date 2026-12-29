const assert=require('node:assert/strict');
require('../ball.js');require('../tour.js');require('../moment.js');
const T=Tour,M=Moment;
// Deterministic game pairs: one runs at normal speed, one with the held breath.
const seeded=n=>()=>((n=Math.imul(n^n>>>15,1|n)+0x6d2b79f5|0)>>>0)/4294967296;
function play(ok,slow,setup){
 const real=Math.random;Math.random=seeded(7);
 const g=new T.Game(T.load(),'match',0);Math.random=real;g.rng=seeded(11);
 while(g.phase!=='live'||g.attack)g.step(1/120);
 setup(g);
 g.release(ok,false,1,ok?4:11);
 let seconds=0,low=1;
 while(g.phase==='air'){
  const r=slow?M.rate(g,false):1;low=Math.min(low,r);
  g.step(r/60);seconds+=1/60;assert(seconds<4);
 }
 return {score:g.score.slice(),stats:JSON.stringify(g.stats),low,seconds,flight:g.flight};
}
const point=g=>{g.score=[20,20]};
for(const ok of [true,false]){
 const a=play(ok,false,point),b=play(ok,true,point);
 assert.deepEqual(a.score,b.score);
 assert(b.low<.4&&b.low>=.29,'slow '+b.low);
 assert(b.seconds-a.seconds>.2&&b.seconds-a.seconds<1.1,String(b.seconds-a.seconds));
}
assert.equal(play(true,true,g=>{g.score=[3,2]}).low,1);
const flight={points:1};
const at=o=>M.decisive({flight,attack:0,score:[5,5],targetScore:21,clock:300,...o});
assert(!at({}));assert(at({clock:15}));assert(at({clock:15,score:[4,5]}));
assert(!at({clock:15,score:[8,5]}));assert(!at({clock:15,score:[1,5]}));
assert(at({score:[20,3]}));assert(at({ot:[5,5],score:[6,5]}));assert(!at({ot:[5,5]}));
for(const k of ['network','studio','exhibition','replay','rimLab'])assert(!at({score:[20,3],[k]:true}));
const day=(marks,used)=>at({training:true,daily:{marks,used}});
assert(day([0,1,2,3],3));assert(day([3,3,3,3],1));assert(!day([3,3,3,2],1));assert(!day([3,3,3],3));
assert(at({training:true,rack:Array(11)}));assert(!at({training:true,clock:5}));
// Reduced motion keeps real time.
assert.equal(M.rate({flight:{moment:true,path:{through:.7,seconds:1.2,ev:[]}},phase:'air',time:.75},true),1);
console.log('moment ok');
