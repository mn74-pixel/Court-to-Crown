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
 const r=setup(size),g=r.game;
 const tick=t=>{for(let i=0;i<t;i++)g.step(.02)};
 const act=(id,k)=>g.input(id,k,g.sequence,g.shooter);
 const owner=()=>g.order[g.attack*3+g.shooter];
 const marker=()=>g.order[(1-g.attack)*3+g.shooter];
 assert.equal(owner(),r.captains[g.attack]);tick(157);
 assert.equal(g.phase,'live');
 assert.equal(act(marker(),'passL'),false);
 assert.equal(act(owner(),'call'),false);
 assert.equal(act(owner(),'passR'),size===3);
 if(size===3){tick(24);assert.equal(g.shooter,2)}
 if(size>1){
  const to=g.recipients[0],player=g.order[g.attack*3+to];
  assert.ok(act(player,'call'));
  assert.ok(act(owner(),'passL'));tick(24);
  assert.equal(owner(),player);assert.equal(g.open,1);
  assert.ok(act(g.order[(1-g.attack)*3+g.recipients[0]],'deny'));
  assert.ok(act(owner(),'passL'));tick(24);assert.equal(g.phase,'lost');tick(120);
 }else assert.equal(act(owner(),'passL'),false);
 assert.ok(act(marker(),'crossL'));assert.ok(act(owner(),'crossL'));assert.equal(g.phase,'lost');tick(126);
 const old=g.sequence;
 assert.ok(!g.input(owner(),'shoot',old-1,g.shooter));
 while(g.dist>.05)tick(1);assert.ok(act(owner(),'crossR'));tick(51);assert.equal(g.drive,1);
 for(let n=0;n<8000&&!g.done;n++){
  if(g.phase==='live'&&g.dist<.012)assert.ok(act(owner(),'shoot'));
  tick(1);
 }
 assert.ok(g.done);assert.ok(Math.max(...g.score)>=7);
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
  const snap=await all('poll');assert.ok(snap.every(r=>r.phase==='live'&&r.game.attack===snap[0].game.attack));
  await rpc({op:'leave',code,token:peers[0].token});
  assert.equal((await rpc({op:'poll',code,token:peers[1].token})).reason,'left');
  console.log('Six HTTP clients: roster, readiness and disconnection OK');
 }finally{app.close()}
});
