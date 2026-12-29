// Run only against an explicitly supplied test database, in an isolated schema.
'use strict';
const assert=require('node:assert/strict');
const service=require('../server/start.cjs');
const {randomUUID}=require('node:crypto');
async function run(){
 if(!process.env.GC_TEST_DB){console.log('SKIP: GC_TEST_DB not set');return}
 const {Pool}=require('pg');
 const schema='test_'+randomUUID().replaceAll('-','');
 const admin=new Pool({connectionString:process.env.GC_TEST_DB});
 await admin.query('CREATE SCHEMA '+schema);
 const pool=new Pool({connectionString:process.env.GC_TEST_DB,options:'-c search_path='+schema});
 let app,origin;
 async function boot(){
  const opt={pool,origin:'http://127.0.0.1:8951'};
  app=service(opt);await new Promise(r=>app.listen(0,'127.0.0.1',r));
  origin='http://127.0.0.1:'+app.address().port;
 }
 const stop=()=>new Promise(r=>app.close(r));
 function device(){
  let cookie='',id;
  return async(op,args={},status=200,path='/account35',site='http://127.0.0.1:8951')=>{
   const res=await fetch(origin+path,{method:'POST',headers:{origin:path==='/court28'?origin:site,cookie,'content-type':'application/json','x-court':'35'},body:JSON.stringify({id,op,...args})});
   const data=await res.json();assert.equal(res.status,status,op+' '+data.error);
   if(res.headers.has('set-cookie')){
    const line=res.headers.get('set-cookie');assert(line.includes('HttpOnly; SameSite=Strict'));
    cookie=line.split(';')[0];id=data.id;
   }
   return data;
  };
 }
 try{
  await boot();
  const a=device(),b=device(),c=device(),d=device();
  const data={player:{name:'Fox',av:[2,1,1,3,1,11],ex:[0,0,0],face3:'PRIVATE'},world:Tour.load(),league:League.restore()};
  data.world.practice=[10,10,0,10];data.world.wins=1;data.world.round=1;
  data.world.journey.choices[0]=1;data.world.reps[2]=6;
  data.world.video='PRIVATE';data.league.days=[{day:'2026-01-04',v:[1,1,0,0,0],extra:'PRIVATE'}];
  const {Room}=require('../server/live.cjs');
  const {month}=require('../server/competition.cjs');
  assert.equal(month(-1,new Date('2027-01-01T00:00:00Z')),'2026-12');
  const players=[a,b,c,d,device(),device(),device()],ids=[];
  for(const [i,user] of players.entries()){
   data.player.name='Fox'+i;
   ids.push((await user('signup',{data})).id);
  }
  const clubs=[];
  for(const [i,title] of ['West End','Union','Park'].entries()){
   const owner=players[i===2?6:i];
   const club=(await owner('found',{title})).club.id;clubs.push(club);
   if(i<2)for(const member of [players[i+2],players[i+4]]){
    const link=await owner('invite',{club});
    await member('join',{invite:link.invite});
   }
  }
  const [left,right,third]=clubs;
  const season=month();
  await c('enter',{club:left,size:1,season},403);
  await a('enter',{club:left,size:1,season:'2020-03'},409);
  await players[6]('enter',{club:third,size:2,season},409);
  let live;
  const tick=Room.prototype.tick;
  Room.prototype.tick=function(...args){
   if(this.fixture&&this.phase==='live')live=this;
   return tick.apply(this,args);
  };
  const court=(s,op)=>a(op,{code:s.code,token:s.token,value:true},200,'/court28');
  for(const size of [1,2,3]){
   const L={club:left,size,season},R={club:right,size,season};
   await a('enter',L);await b('enter',R);
   await a('challenge',{...L,target:left},409);
   const request=await a('challenge',{...L,target:right});
   const target=request.fixtures[0].id;
   await a('acceptGame',{...L,target},409);
   await a('lineup',{...L,target},409);
   await b('acceptGame',{...R,target});
   await players[6]('lineup',{club:third,size,season,target},409);
   const seats=[];
   for(let i=0;i<2*size;i++){
    const seat=await players[i]('lineup',{...i%2?R:L,target});
    assert(seat.ranked);assert.equal(Number(seat.id>=3),i%2);
    assert.deepEqual(seat.players[seat.id].levels,[5,5,5,5]);
    assert.deepEqual(seat.clubs,['West End','Union']);seats.push(seat);
   }
   await a('cancelGame',{...L,target},409);
   await a('play',{club:left,code:seats[0].code,size},409);
   await d('join',{code:seats[0].code},400,'/court28');
   await b('saveResult',{...R,target,h:0,a:7},400);
   for(const seat of seats)await court(seat,'ready');
   await new Promise(r=>setTimeout(r,60));
   assert.equal(live.fixture.id,target);
   if(size===1)await court(seats[1],'leave');
   else{
    // Accelerate the real match clock, shooting through normal input only.
    for(let i=0;i<12000&&live.phase==='live';i++){
     const g=live.game;
     if(g.phase==='live'&&(!g.meter||g.meter.t>=.78*g.meter.span))g.input(g.owner,{k:g.meter?'shoot':'hold',n:g.sequence});
     live.tick(Date.now(),.02);
    }
    assert.equal(live.reason,'score');
   }
   for(let i=0;i<50&&!live.saved;i++)await new Promise(r=>setTimeout(r,20));
   assert(live.saved);
   const table=await a('board',{size});
   assert.equal(table.players.length,2*size);
   assert.equal(table.clubs[0].wins,1);assert.equal(table.clubs[1].wins,0);
   assert.equal(table.clubs[0].diff,-table.clubs[1].diff);
   assert.equal(table.players.reduce((n,x)=>n+x.pts,0),size===1?0:live.game.score.reduce((a,b)=>a+b));
   assert.equal(table.fixtures[0].forfeit,size===1);
   assert(!JSON.stringify(table).includes('PRIVATE'));
   await b('challenge',{...R,target:left},409);
   assert.equal((await a('board',{size,previous:true})).clubs.length,0);
   console.log('Ranked',size,live.game.score,live.reason);
  }
  await stop();await boot();
  assert.equal((await c('board',{size:2})).recent.length,1);
  const x={club:left},y={club:right},z={club:third},e=players[6];
  await a('listMe',x,409);
  await b('bid',{...y,target:ids[2]},409);
  await c('listMe',x);
  assert.equal((await a('market',x)).candidates.length,0);
  assert.equal((await d('market',y)).candidates.length,0);
  await d('bid',{...y,target:ids[2]},403);
  const sent=await b('bid',{...y,target:ids[2]});
  const first=sent.outgoing[0].id;
  await d('sign',{...y,target:first,from:right},409);
  await c('decline',{...x,target:first});
  await c('sign',{...x,target:first,from:left},409);
  await c('unlist',x);await c('listMe',x);
  const offer=async(user,props)=>(await user('bid',{...props,target:ids[2]})).outgoing[0].id;
  const expired=await offer(b,y);
  await pool.query("UPDATE gc_offers SET expires=now()-interval '1 second' WHERE id=$1",[expired]);
  await c('sign',{...x,target:expired,from:left},409);
  const withdrawn=await offer(b,y);await b('withdraw',{...y,target:withdrawn});
  await c('sign',{...x,target:withdrawn,from:left},409);
  const one=await offer(b,y),two=await offer(e,z);
  assert.equal((await c('market',x)).incoming.length,2);
  // The target can fill up between sending a proposal and accepting it.
  const extras=Array.from({length:9},()=>randomUUID());
  await pool.query("INSERT INTO gc_players(id,club,access_hash,data) SELECT v,$1,v::text,'{}'::jsonb FROM unnest($2::uuid[]) AS v",[right,extras]);
  await c('sign',{...x,target:one,from:left},409);
  assert.equal((await c('me')).club.id,left);
  await pool.query('DELETE FROM gc_players WHERE id=ANY($1::uuid[])',[extras]);
  const original=await c('me');
  const room=await c('play',{club:left,size:1});
  await c('sign',{...x,target:one,from:left},409);
  await court(room,'leave');
  const action=target=>c('sign',{...x,target,from:left});
  const results=await Promise.allSettled([action(one),action(two)]);
  assert.equal(results.filter(r=>r.status==='fulfilled').length,1);
  const moved=await c('me');assert([right,third].includes(moved.club.id));
  assert.deepEqual(moved.data,original.data);assert.equal(moved.rev,original.rev);
  assert.equal((await a('me')).club.roster.length,2);
  assert.equal((await c('board',{size:3})).players.filter(v=>v.mine).length,1);
  const after=await c('market',{club:moved.club.id});
  assert.equal(after.incoming.length,0);assert.equal(after.moves.length,1);
  assert.equal(after.moves[0].source,'West End');
  await c('leave',{club:moved.club.id});await c('delete');
  assert.equal((await a('board',{size:3})).players.length,5);
  assert.equal((await a('board',{size:3})).clubs[0].wins,1);
  // A free agent can receive offers without joining a temporary club.
  const free=device(),who=await free('signup',{data});
  await free('listMe',{club:null});
  const bid=await b('bid',{...y,target:who.id});
  await free('sign',{club:null,target:bid.outgoing[0].id,from:null});
  assert.equal((await free('me')).club.id,right);
  assert.equal((await b('market',y)).candidates.length,0);
  console.log('Season, captain permissions, score integrity, transfers, restart, anonymity OK');
 }finally{
  if(app?.listening)await stop();await pool.end();
  await admin.query('DROP SCHEMA '+schema+' CASCADE');await admin.end();
 }
}
run().catch(e=>{console.error(e);process.exitCode=1});
