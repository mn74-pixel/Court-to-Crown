// The phone keeps a league game through a lost connection. The server alone decides about a forfeit.
'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {Room}=require('../server/live.cjs');
const src=fs.readFileSync(require.resolve('../crew.js'),'utf8');
const who=i=>({lead:{marks:[10,10,10],win:true},name:'Test'+i,av:[2,0,0,0,1,7],levels:[5,5,5,5]});
const element=()=>new Proxy({open:false,style:{},dataset:{},textContent:'',innerHTML:'',classList:{toggle(){},add(){},remove(){},contains:()=>false}},
 {get:(o,k)=>k in o?o[k]:k==='querySelector'?element:k==='querySelectorAll'?()=>[]:()=>{},set:(o,k,v)=>{o[k]=v;return true}});
async function session(ranked,lobby){
 let time=1000,timers=[],down=false,stopped=0,started=0;
 const sent=[],nodes={},r=new Room(1,time);
 for(const team of [0,1])r.join({...who(team),team},time);
 if(ranked)r.fixture={left_title:'A',right_title:'B'};
 const begin=()=>{for(const id of [0,3])r.command(id,{op:'ready',value:true},time);r.game.step=()=>{}};
 if(!lobby)begin();
 const token=r.seats[0].token;
 const context={Versus,window:{},location:{hash:'',hostname:'court.example',pathname:'/',search:''},history:{replaceState(){}},navigator:{},AbortController,addEventListener(){},
  document:{getElementById:element,addEventListener(){}},performance:{now:()=>time},Leadership:{claim:()=>({}),progress:()=>({points:0})},Beat:{wake(){},hit(){}},
  setTimeout:(run,delay)=>{const t={run,at:time+delay};timers.push(t);return t},clearTimeout:t=>{timers=timers.filter(x=>x!==t)},
  fetch:async(url,{body})=>{
   const m=body?JSON.parse(body):null;
   if(down)throw Error('offline');
   if(m)sent.push(m.op);
   if(m&&!r.seats[0])return {ok:false,json:async()=>({error:'missing'})};
   if(m&&m.op!=='join')r.command(0,m,time);
   return {ok:true,json:async()=>JSON.parse(JSON.stringify(m?m.op==='leave'?{}:{...r.state(0),token}:{version:28,quick:true}))};
  }};
 context.globalThis=context;vm.runInNewContext(src,context);
 const crew=context.window.CourtCrew.create({$:id=>nodes[id]??=element(),S:{name:'A',av:[0,0,0,0,0,1]},tr:a=>a,esc:x=>x,p:{},T:{drill:[],level:()=>5},
  button:()=>'',go(){},lost:()=>false,menu(){},now:()=>time,start(){started++},stop(){stopped++;crew.mount()}});
 crew.admit(JSON.parse(JSON.stringify({...r.state(0),token})));
 return {sent,r,begin,panel:()=>nodes.crew28?.innerHTML||'',stopped:()=>stopped,started:()=>started,down:v=>{down=v},
  async pass(ms){
   for(const end=time+ms;time<end;time+=20){
    for(const t of timers.filter(t=>t.at<=time)){timers=timers.filter(x=>x!==t);t.run()}
    await new Promise(setImmediate);
    r.command(3,{op:'poll'},time);r.tick(time,.02);
   }
  }};
}
(async()=>{
 const short=await session(true);
 await short.pass(1000);assert(short.sent.filter(k=>k==='act').length>=8);
 short.down(true);await short.pass(16000);short.down(false);await short.pass(2000);
 assert(!short.sent.includes('leave'),'a break of 16 s must not send a forfeit');
 assert.equal(short.r.phase,'live');assert.equal(short.stopped(),0);

 const long=await session(true);
 await long.pass(1000);long.down(true);await long.pass(30000);
 assert.equal(long.r.reason,'forfeit');assert.deepEqual(long.r.game.score,[0,7]);
 long.down(false);await long.pass(2000);
 assert(!long.sent.includes('leave'));assert.equal(long.stopped(),1);assert.match(long.panel(),/Forfeit/);

 // The rival gets ready while this phone is offline and still shows the lobby.
 const start=await session(true,true);
 await start.pass(1000);start.down(true);await start.pass(100);start.begin();await start.pass(16000);
 assert.match(start.panel(),/Trying again/);
 start.down(false);await start.pass(2000);
 assert.equal(start.r.phase,'live');assert(!start.sent.includes('leave'));assert.equal(start.started(),1);

 const lobby=await session(true,true);
 await lobby.pass(1000);lobby.down(true);await lobby.pass(8000);assert.match(lobby.panel(),/Trying again/);
 lobby.down(false);await lobby.pass(2000);assert.doesNotMatch(lobby.panel(),/Trying again/);

 // The server frees a place in the lobby after 20 s. The phone says how to come back.
 const place=await session(true,true);
 await place.pass(1000);place.down(true);await place.pass(25000);assert(!place.r.seats[0]);
 place.down(false);await place.pass(5000);assert.match(place.panel(),/League → Games/);

 const late=await session(true);
 await late.pass(1000);late.down(true);await late.pass(110000);late.down(false);await late.pass(4000);
 assert.equal(late.stopped(),1);assert.match(late.panel(),/Forfeit/);

 const gone=await session(true);
 await gone.pass(1000);gone.down(true);await gone.pass(130000);
 assert.equal(gone.stopped(),1);assert.match(gone.panel(),/Lost connection/);

 const friendly=await session(false);
 await friendly.pass(1000);friendly.down(true);await friendly.pass(16000);
 assert.equal(friendly.stopped(),1);assert.match(friendly.panel(),/Lost connection/);
 console.log('Phone client in league and friendly dropouts OK');
})().catch(e=>{console.error(e);process.exitCode=1});
