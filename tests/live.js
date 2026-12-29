'use strict';
const assert=require('node:assert/strict');
const {Room}=require('../server/live.cjs');
const service=require('../server/start.cjs');
const who=(i)=>({lead:{marks:[10,10,10],win:true},name:'Test'+i,av:[2,0,0,0,1,7],levels:[10,5,7,3]});
function setup(size){
 const r=new Room(size,0);
 for(let i=0;i<2*size;i++)r.join(who(i),0);
 for(const id of [0,3])r.command(id,{op:'vote',value:id+size-1},0);
 for(const [id,p] of r.seats.entries())if(p)r.command(id,{op:'ready',value:true},0);
 assert.equal(r.phase,'live');assert.deepEqual(r.captains,[size-1,size+2]);
 return r;
}
for(const size of [1,2,3]){
 const g=setup(size).game;
 for(let i=0;i<170;i++)g.step(.02);
 const id=g.owner,n=g.sequence;
 assert(g.input(id,{k:'hold',n}));
 assert(!g.input(g.def,{k:'cancelShot',n}));
 assert(!g.input(id,{k:'cancelShot',n:n-1}));
 assert(g.meter);
 const score=g.score.slice();
 assert(g.input(id,{k:'cancelShot',n}));
 for(let i=0;i<45;i++)g.step(.02);
 assert(!g.meter&&!g.flight);assert.equal(g.sequence,n);assert.deepEqual(g.score,score);
 assert(g.input(id,{k:'hold',n}));
}
for(const size of [1,2,3]){
 const r=setup(size),g=r.game;
 const tick=t=>{for(let i=0;i<t;i++)g.step(.02)};
 const owner=()=>g.owner,marker=()=>g.def;
 const act=(id,k)=>g.input(id,{k,n:g.sequence});
 assert.equal(owner(),r.captains[g.attack]);tick(170);
 assert.equal(g.phase,'live');
 assert.equal(act(marker(),'passL'),false);
 assert.equal(act(owner(),'call'),false);
 const defender=g.floor[marker()],seq=g.sequence;
 assert.ok(act(marker(),'jump'));tick(30);
 assert.ok(act(marker(),'jump'));tick(12);
 assert(defender.leap>=0&&defender.leap<.15,'buffered second contest');
 tick(42);assert.equal(defender.leap,-1);
 assert.ok(act(marker(),'jump'));assert.equal(g.sequence,seq);
 assert.ok(!g.input(owner(),{k:'hold',n:seq-1}));
 if(size>1){
  assert.ok(act(g.attack*3+g.recipients[0],'call'));
  const prev=owner();assert.ok(act(prev,'passL'));assert.equal(g.phase,'pass');const pass=g.lastPass;tick(80);
  if(pass.ok)assert.notEqual(owner(),prev);else assert(g.phase==='lost'||g.sequence!==seq);
 }else assert.equal(act(owner(),'passL'),false);
 for(let n=0;n<15000&&!g.done;n++){
  if(g.phase==='live'){
   if(!g.meter)act(owner(),'hold');
   else if(g.meter.t/g.meter.span>=.78)act(owner(),'shoot');
  }
  tick(1);
 }
 assert.ok(g.done);assert.ok(Math.max(...g.score)>=11||g.clock<=0);
 assert.ok(!JSON.stringify(r.state(0)).includes('token'));
 const h=setup(size);h.tick(4100,.02);assert.ok(h.hold);assert.equal(h.game.elapsed,0);
 h.command(0,{op:'poll'},20000);h.tick(20001,.01);assert.equal(h.reason,'left');
 const b=setup(size);b.game.score=[4,4];b.game.clock=.01; b.game.phase='live';b.tick(0,.02);assert.ok(b.game.ot);
 console.log('Live',size,'per side',g.score);
}
const app=service();
app.listen(0,'127.0.0.1',async()=>{
 const url='http://127.0.0.1:'+app.address().port+'/court28';
 const rpc=async body=>(await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})).json();
 try{
  assert.equal((await rpc({op:'create',size:3,...who(0),name:'<tag>'})).error,'invalid');
  const waiting=await rpc({op:'quick',...who(9)});
  assert.equal(waiting.phase,'lobby');
  assert.equal((await rpc({op:'join',code:waiting.code,...who(1)})).error,'missing');
  await rpc({op:'leave',code:waiting.code,token:waiting.token});
  const blue=await rpc({op:'quick',...who(0)});
  assert.equal(blue.phase,'lobby');
  const orange=await rpc({op:'quick',...who(4)});
  assert.equal(orange.code,blue.code);assert.equal(orange.phase,'live');
  assert.deepEqual(orange.captains,[null,null]);
  assert.deepEqual(orange.players.filter(Boolean).map(p=>p.name),['Blue','Orange']);
  assert.deepEqual(orange.players[0].levels,orange.players[3].levels);
  await rpc({op:'leave',code:blue.code,token:blue.token});
  assert.equal((await rpc({op:'poll',code:orange.code,token:orange.token})).reason,'left');
  const first=await rpc({op:'create',size:3,...who(0)});
  const {code}=first;const peers=[first];
  for(let i=1;i<6;i++)peers.push(await rpc({op:'join',code,...who(i)}));
  assert.equal(new Set(peers.map(x=>x.token)).size,6);
  assert.equal((await rpc({op:'join',code,...who(9)})).error,'full');
  const all=op=>Promise.all(peers.map(({token})=>rpc({op,token,code,value:true})));
  assert.equal((await rpc({op:'poll',code})).error,'missing');
  await all('ready');
  const snap=await all('poll');assert.ok(snap.every(r=>r.phase==='live'&&Number.isInteger(r.game.a)&&r.game.a===snap[0].game.a));
  await rpc({op:'leave',code,token:peers[0].token});
  assert.equal((await rpc({op:'poll',code,token:peers[1].token})).reason,'left');
  console.log('Six HTTP clients: roster, readiness and disconnection OK');
 }finally{app.close()}
});
