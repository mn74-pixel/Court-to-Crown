// Hosting behaviour: request limits behind a proxy, browser caching and stalled league games.
'use strict';
const assert=require('node:assert/strict');
const {Room}=require('../server/live.cjs');
const service=require('../server/start.cjs');
const who=i=>({lead:{marks:[10,10,10],win:true},name:'Test'+i,av:[2,0,0,0,1,7],levels:[5,5,5,5]});
const failures=[];
const check=async(name,fn)=>{try{await fn();console.log('OK   '+name)}catch(e){failures.push(name);console.error('FAIL '+name+': '+e.message.split('\n')[0])}};
function game(ranked){
 const r=new Room(1,0);
 for(const team of [0,1])r.join({...who(team),team},0);
 if(ranked)r.fixture={left_title:'A',right_title:'B'};
 for(const id of [0,3])r.command(id,{op:'ready',value:true},0);
 assert.equal(r.phase,'live');r.game.score=[5,0];
 return r;
}
// Blue polls all the time. Orange only calls in once per `every` ms.
function play(r,every,limit){
 let now=0;
 for(;r.phase==='live'&&now<limit;now+=20){
  r.command(0,{op:'poll'},now);
  if(now%every===0)r.command(3,{op:'poll'},now);
  r.tick(now,.02);
 }
 return now;
}
// Repeats a break of `off` ms and a connected stretch of `on` ms for each listed seat.
function breaks(r,off,on,limit,ids=[3],step=20,late=0){
 let now=0;
 for(;r.phase==='live'&&now<limit;now+=step){
  for(const id of [0,3]){
   const t=now-(id?late:0);
   if(!ids.includes(id)||t<0||t%(off+on)<on)r.command(id,{op:'poll'},now);
  }
  r.tick(now,Math.min(.1,step/1000));
 }
 return now;
}
async function serve(options,fn){
 const app=service(options);
 await new Promise(r=>app.listen(0,'127.0.0.1',r));
 try{await fn('http://127.0.0.1:'+app.address().port)}finally{app.close()}
}
const create=(url,headers={})=>fetch(url+'/court28',{method:'POST',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify({op:'create',size:1,...who(0)})}).then(r=>r.json());
const pool={query(){throw Error('unused')},connect(){throw Error('unused')}};
(async()=>{
 await check('stalled league game ends as a forfeit',()=>{
  const r=game(true),now=play(r,19000,600100);
  assert.equal(r.reason,'forfeit');assert.deepEqual(r.game.score,[7,0]);assert(now<120000);
 });
 await check('short signal loss does not cost the game',()=>{
  const r=game(true);
  let now=0;
  for(;now<60000&&r.phase==='live';now+=20){
   r.command(0,{op:'poll'},now);
   if(now<5000||now>17000)r.command(3,{op:'poll'},now);
   r.tick(now,.02);
  }
  assert.notEqual(r.reason,'forfeit');
 });
 await check('shared outage is charged to neither side',()=>{
  const r=game(true);
  for(let now=0;now<200000&&r.phase==='live';now+=20){
   if(now%15000===0)for(const id of [0,3])r.command(id,{op:'poll'},now);
   r.tick(now,.02);
  }
  assert.notEqual(r.reason,'forfeit');
 });
 await check('a shared outage with a small time difference is void',()=>{
  for(const [first,second] of [[0,3],[3,0]])for(const gap of [60,1500,3900]){
   const r=game(true);
   for(let now=0;now<60000&&r.phase==='live';now+=20){
    if(now<=5000)r.command(first,{op:'poll'},now);
    if(now<=5000+gap)r.command(second,{op:'poll'},now);
    r.tick(now,.02);
   }
   assert.equal(r.reason,'timeout',first+'/'+gap);
  }
 });
 await check('a rival who closes the game after the pause still wins',()=>{
  const r=game(true);
  for(let now=0;now<60000&&r.phase==='live';now+=20){
   if(now<=5000)r.command(3,{op:'poll'},now);
   if(now<=15000)r.command(0,{op:'poll'},now);
   r.tick(now,.02);
  }
  assert.equal(r.reason,'forfeit');assert.deepEqual(r.game.score,[7,0]);
 });
 await check('breaks count in real time from their first second',()=>{
  // Four breaks of 10 s are 40 s. The fifth crosses 45 s after about 5 s.
  for(const step of [20,250,1000]){
   const r=game(true),now=breaks(r,10000,1000,300000,[3],step);
   assert.equal(r.reason,'forfeit','step '+step);
   assert(now>=49000&&now<=52000,'step '+step+' ended at '+now);
  }
 });
 await check('breaks of up to four seconds are free',()=>{
  const r=game(true);breaks(r,3900,500,120000);assert.notEqual(r.reason,'forfeit');
 });
 await check('repeated shared outages are free with a small time difference',()=>{
  const r=game(true);breaks(r,10000,1000,150000,[0,3],20,60);assert.notEqual(r.reason,'forfeit');
 });
 await check('friendly games keep only the 20 second rule',()=>{
  const r=game(false);r.game.score=[0,0];
  breaks(r,10000,1000,88000);assert.equal(r.phase,'live');
  const h=game(false);breaks(h,21000,1000,60000);assert.equal(h.reason,'left');
 });
 await check('forwarded addresses count only from a private proxy',()=>{
  const visitor=require('../server/visitor.cjs');
  const from=(remoteAddress,headers={},proxied=true)=>visitor({socket:{remoteAddress},headers},proxied);
  for(const proxy of ['10.1.2.3','::ffff:10.1.2.3','172.20.0.4','127.0.0.1','::1','fd00::4'])
   assert.equal(from(proxy,{'cf-connecting-ip':'192.0.2.1'}),'192.0.2.1',proxy);
  for(const direct of ['203.0.113.5','::ffff:203.0.113.5','2001:db8::5','172.32.0.1'])
   assert.equal(from(direct,{'cf-connecting-ip':'192.0.2.1','x-forwarded-for':'192.0.2.1'}),direct.replace('::ffff:',''),direct);
  assert.equal(from('10.1.2.3',{'cf-connecting-ip':'nonsense','x-forwarded-for':'8.8.8.8, 192.0.2.9'}),'192.0.2.9');
  assert.equal(from('10.1.2.3',{'cf-connecting-ip':'x'.repeat(5000),'x-forwarded-for':'also bad'}),'10.1.2.3');
  assert.equal(from('10.1.2.3',{'cf-connecting-ip':'192.0.2.1'},false),'10.1.2.3');
  assert.equal(from('10.1.2.3',{'cf-connecting-ip':'2001:DB8::1'}),'2001:db8::1');
  assert.equal(from(undefined),'');
 });
 await check('players behind one proxy have separate limits',()=>serve({pool,origin:'https://court.example'},async url=>{
  for(let i=0;i<46;i++)await create(url,{'cf-connecting-ip':'192.0.2.1'});
  assert.equal((await create(url,{'cf-connecting-ip':'192.0.2.1'})).error,'busy');
  assert.equal((await create(url,{'cf-connecting-ip':'192.0.2.2'})).error,undefined);
 }));
 await check('a direct client cannot pick its own address',()=>serve({},async url=>{
  let last;
  for(let i=0;i<47;i++)last=await create(url,{'cf-connecting-ip':'192.0.2.'+i,'x-forwarded-for':'192.0.2.'+i});
  assert.equal(last.error,'busy');
 }));
 await check('login limit follows the visitor address',()=>serve({pool,origin:'https://court.example'},async url=>{
  const login=ip=>fetch(url+'/account35',{method:'POST',headers:{origin:'https://court.example','content-type':'application/json','x-court':'35','x-forwarded-for':'198.51.100.7','cf-connecting-ip':ip},body:'{"op":"login","key":"bad"}'}).then(r=>r.status);
  for(let i=0;i<15;i++)await login('192.0.2.1');
  assert.equal(await login('192.0.2.1'),429);
  assert.notEqual(await login('192.0.2.2'),429);
 }));
 await check('versioned files are cached, pages are revalidated',()=>serve({},async url=>{
  const head=async p=>(await fetch(url+p,{method:'HEAD'})).headers;
  assert.match((await head('/three.min.js?v=10')).get('cache-control'),/max-age=\d{5,}/);
  assert.match((await head('/models/pose_lite.bin')).get('cache-control'),/max-age=\d{5,}/);
  for(const p of ['/','/index.html?v=36','/offline.js','/offline.js?v=1','/three.min.js'])
   assert.equal((await head(p)).get('cache-control'),'no-cache',p);
  assert.equal((await head('/court28')).get('cache-control'),'no-store');
  assert.equal((await head('/account35')).get('cache-control'),'no-store');
  const tag=(await head('/')).get('etag');assert(tag);
  const again=await fetch(url+'/',{headers:{'if-none-match':tag}});
  assert.equal(again.status,304);
 }));
 if(failures.length){console.error(failures.length+' failed');process.exitCode=1}
 else console.log('Proxy limits, caching and stalled games OK');
})();
