'use strict';
const assert=require('node:assert/strict'),WS=require('ws'),service=require('../server/start.cjs');
const {once}=require('node:events');
(async()=>{
 const app=service(),sockets=[];
 app.listen(0,'127.0.0.1');await once(app,'listening');
 const addr='127.0.0.1:'+app.address().port;
 const rpc=async body=>(await fetch('http://'+addr+'/court28',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})).json();
 try{
  const a=await rpc({op:'quick'}),b=await rpc({op:'quick'});
  assert.equal(a.code,b.code);assert.equal(b.phase,'live');
  const streams=[[],[]];
  for(const [i,{code,token}] of [a,b].entries()){
   const s=new WS('ws://'+addr+'/live51');sockets.push(s);
   s.on('message',d=>{const p=JSON.parse(d);if(p.game)streams[i].push(p.game)});
   await once(s,'open');s.send(JSON.stringify({code,token}));
  }
  const wait=async cond=>{for(let i=0;i<320;i++){
   if(cond())return;
   if(i%20===0)for(const s of sockets)s.send('{"ping":1}');
   await new Promise(r=>setTimeout(r,25));
  }throw Error('timed out waiting for live state')};
  await wait(()=>streams.every(q=>q.at(-1)?.p===1));
  const {a:attack,n}=streams[0].at(-1),guard=1-attack;
  const up=p=>p.n===n&&p.f[guard*10+5];
  for(let i=0;i<3;i++){
   streams.forEach(q=>q.length=0);
   sockets[guard].send(JSON.stringify({k:'jump',n}));
   await wait(()=>streams.every(q=>q.some(p=>up(p)>0)));
   await wait(()=>streams.every(q=>up(q.at(-1))===-1));
  }
  await rpc({op:'leave',code:a.code,token:a.token});
  assert.equal((await rpc({op:'poll',code:b.code,token:b.token})).reason,'left');
  console.log('Both clients saw three separate defensive jumps in the same possession');
 }finally{sockets.forEach(s=>s.terminate());app.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
