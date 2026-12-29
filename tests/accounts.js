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
  data.world.coins=40;assert(District.buy(data.world,5));data.world.district.raw='PRIVATE';
  data.world.night=GameNight.load({rim:10,best:Array(12).fill(1),film:{round:0,rows:[[409,0,0,420,1,1,0]]}});
  data.world.video='PRIVATE';data.league.days=[{day:'2026-01-04',v:[1,1,0,0,0],extra:'PRIVATE'}];
  await a('signup',{data},403,'/account35','https://other.invalid');
  await a('me',{},401);
  const x=await a('signup',{data});
  assert(!JSON.stringify(x).includes('PRIVATE'));assert(x.login&&x.rev===1);
  assert(!JSON.stringify((await pool.query('SELECT * FROM gc_players')).rows).includes(x.login));
  await stop();await boot();
  const restored=await a('me');assert.equal(restored.data.world.reps[2],6);
  assert.equal(restored.data.world.journey.choices[0],1);
  assert.equal(restored.data.world.district.gear[0],5);
  assert.deepEqual(restored.data.world.night,data.world.night);
  await d('login',{key:'bad'},401);
  await d('login',{key:x.login});
  data.world.coins=37;
  const saved=await a('save',{data,rev:1});assert.equal(saved.rev,2);
  assert.equal((await a('save',{data,rev:1})).rev,2);
  await d('save',{data:restored.data,rev:1},409);
  assert.equal((await d('me')).data.world.coins,37);
  const {login}=await a('rotate');
  await d('me',{},401);await d('login',{key:x.login},401);await d('login',{key:login});
  await d('logout');await d('me',{},401);
  const y=await b('signup',{data:{...data,world:Tour.load(),player:{...data.player,name:'Puma'}}});
  await b('found',{title:'Bulls'},403);
  await b('save',{id:x.id,rev:2,data},401);
  const club=(await a('found',{title:'West End'})).club.id;
  const old=await a('invite',{club}),fresh=await a('invite',{club});
  await b('join',{invite:old.invite},400);
  const joined=await b('join',{invite:fresh.invite});
  assert.equal(joined.club.roster.length,2);
  // Studio club actions use the same signed-in roster as the league.
  await b('plan43',{club,plan:1},403);
  assert.equal((await a('plan43',{club,plan:2})).plan,2);
  await a('vote43',{club,player:x.id},400);
  const poll=await a('vote43',{club,player:y.id});
  assert.equal(poll.members[0].votes,1);assert.equal(poll.vote,y.id);
  const training=structuredClone(data);training.world.practice[0]+=6;training.world.practice[1]+=3;
  const before=await a('me');await a('save',{rev:before.rev,data:training});
  await a('save',{rev:before.rev,data:training});
  const hq=await b('hq43',{club});
  assert.equal(hq.members.find(v=>v.id===x.id).handles,6);
  assert.equal(hq.members.find(v=>v.id===x.id).passes,3);
  assert.equal(hq.plan,2);assert.equal(hq.vote,undefined);
  const move={...Playbook.blank(),team:[Playbook.player('Ghost',data.player.av,[2,2,2,0])],log:[[88,'shot']]};
  const link=Playbook.encode('g',move),clip=Playbook.encode('c',move);
  await a('pin43',{club,link:'fake'},400);
  await a('pin43',{club,link:clip});
  assert.equal((await b('hq43',{club})).members.find(v=>v.id===x.id).play,clip);
  const defense=await b('defend43',{link,k:'block',tick:98});
  assert.equal(defense.stops,1);assert.equal(defense.best,'Puma');
  const attempt=await b('defend43',{link,k:'block',tick:130});
  assert.equal(attempt.stops,1);assert.equal(attempt.tries,2);
  assert.equal((await a('stats43',{link})).stops,1);
  assert(!JSON.stringify(joined.club).includes('coins'));
  await c('signup',{data});await c('join',{invite:fresh.invite},400);
  await c('hq43',{club},403);
  await b('invite',{club},403);await b('remove',{club,member:x.id},403);
  await a('transfer',{club,member:y.id},400);
  await a('leave',{club},400);await a('delete',{},400);
  const r=await a('play',{club,size:1});
  await c('play',{club,code:r.code},403);
  await c('join',{code:r.code},400,'/court28');
  const s=await b('play',{club,code:r.code});
  for(const seat of [r,s])await c('ready',{code:r.code,token:seat.token,value:true},200,'/court28');
  assert.equal((await c('poll',{code:r.code,token:r.token},200,'/court28')).phase,'live');
  await c('leave',{code:r.code,token:r.token},200,'/court28');
  const players=[a,b,c];
  for(let i=3;i<6;i++){
   const player=device();await player('signup',{data});players.push(player);
  }
  for(const player of players.slice(2)){
   const link=await a('invite',{club});
   await player('join',{invite:link.invite});
  }
  for(const size of [2,3]){
   const seats=[await a('play',{club,size})],code=seats[0].code;
   for(const player of players.slice(1,2*size))seats.push(await player('play',{club,code}));
   for(const {token} of seats)await c('ready',{code,token,value:true},200,'/court28');
   for(const {token} of seats)assert.equal((await c('poll',{code,token},200,'/court28')).phase,'live');
   await c('leave',{code,token:seats[0].token},200,'/court28');
  }
  for(const player of players.slice(2))await player('leave',{club});
  await b('save',{data,rev:1});
  await a('transfer',{club,member:y.id});
  await b('remove',{club,member:x.id});assert.equal((await a('me')).club,null);
  await b('leave',{club});await b('delete');await b('login',{key:y.login},401);
  console.log('PostgreSQL: account, restart, device conflict, privacy, rotation, sessions, captain, invitation, roster and private match OK');
 }finally{
  if(app?.listening)await stop();await pool.end();
  await admin.query('DROP SCHEMA '+schema+' CASCADE');await admin.end();
 }
}
run().catch(e=>{console.error(e);process.exitCode=1});
