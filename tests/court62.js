'use strict';
const assert=require('node:assert/strict');
const service=require('../server/start.cjs');
const session=k=>new Street.Session(Tour.load({}),0,k,Rival.seeded(123));
for(const k of ['shoot','finish','free']){
 const g=session(k),p=g.account;
 for(let n=0;n<6;n++){
  assert(g.act('hold'));g.meter.t=g.meter.span*Street.GREEN;assert(g.act('shoot'));
  assert(g.flight.ok);g.scoreBall();g.scoreBall();
  assert.equal(p.practice[2],n+1);assert.equal(p.skills[2],(n+1)*Tour.trainingXP);
  g.endFlight();
 }
 assert.equal(p.coins,1);assert.equal(p.round,0)
}
for(const k of ['duel1','duel3','one','handle','guard','pass']){
 const g=session(k);
 for(let i=0;i<20000&&!g.done;i++){
  if(g.phase==='live'&&!g.attack&&!g.meter)g.act(k==='handle'?'move':k==='pass'?'pass':'hold');
  if(g.meter&&g.meter.t>=g.meter.span*Street.GREEN)g.act('shoot');
  if(g.phase==='air'&&g.time>1.3)g.act('jump');
  g.step(.02);assert(!g.out(g.owner));assert(Number.isFinite(g.holder.x+g.holder.z))
 }
 if(g.duel||k==='one')assert(g.done);
 if(g.duel)assert.deepEqual(g.account.skills,[0,0,0,0]);
 if(['handle','pass','guard'].includes(k))assert(g.good>0,k);
}
for(const roll of [.01,.99]){
 const g=session('duel1');g.rng=()=>roll;
 Object.assign(g.holder,{x:0,z:1.75,vz:-4.6});Object.assign(g.onBall,{x:0,z:.9});g.sync();
 g.act('hold');g.meter.t=g.meter.span*Street.GREEN;g.act('shoot');
 if(roll<.5){
  assert(g.flight.poster);assert(g.flight.dunk);g.scoreBall();g.scoreBall();
  assert.equal(g.tally.posters,1);assert.equal(g.bar[0],26);assert.equal(g.poster62.length,6)
 }else assert.equal(g.flight.blocked,3);
}
const g=session('one');g.release(false,false,1,13,{kind:'jump'});g.time=1.38;
assert(g.act('jump'));assert(!g.act('jump'));assert(g.holder.boxed);
(async()=>{
 const app=service();await new Promise(r=>app.listen(0,'127.0.0.1',r));
 try{
  const url='http://127.0.0.1:'+app.address().port;
  const rpc=data=>fetch(url+'/court28',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}).then(r=>r.json());
  for(const size of [1,3]){
   const host=await rpc({op:'create',public62:true,name:'Private',size});
   assert(host.token);const list=await rpc({op:'list62'});
   assert.deepEqual(list.rooms,[{code:host.code,size,count:1}]);assert(!JSON.stringify(host).includes('Private'));
   for(let i=1;i<2*size;i++)assert((await rpc({op:'join',public62:true,code:host.code})).token);
   assert.deepEqual((await rpc({op:'list62'})).rooms,[])
  }
  assert((await (await fetch(url+'/models/sponsors.json')).json()).default.label)
 }finally{app.close()}
})();
