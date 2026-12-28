// The visits that keep a free host awake: only on Render, on time, and a failure never stops the server.
'use strict';
const assert=require('node:assert/strict'),{spawn}=require('node:child_process'),path=require('node:path');
const awake=require('../server/awake.cjs');
const wait=ms=>new Promise(done=>setTimeout(done,ms)),url='https://court.example';
(async()=>{
 const seen=[],visit=async u=>{seen.push(u);if(seen.length===2)throw Error('offline');return new Response('{}',{status:seen.length===3?503:200})};
 for(const env of [{},{RENDER_EXTERNAL_URL:''},{RENDER_EXTERNAL_URL:'http://court.example'},{RENDER_EXTERNAL_URL:url,GC_AWAKE:'0'}])
  assert.equal(awake(env,{every:5,visit}),null);
 await wait(40);assert.equal(seen.length,0);
 const timer=awake({RENDER_EXTERNAL_URL:url},{every:20,visit});
 await wait(400);clearInterval(timer);
 assert(seen.length>=4,'visits go on after a failure');assert(seen.every(u=>u===url+'/court28'));
 assert.equal(timer.hasRef(),false);
 // The default pause must stay below the 15 minutes of the host.
 const real=globalThis.setInterval;let pause;
 globalThis.setInterval=(run,ms)=>{pause=ms;return {unref(){}}};
 awake({RENDER_EXTERNAL_URL:url});globalThis.setInterval=real;
 assert(pause>=300000&&pause<=720000);
 // The real server starts with it and answers the address that it visits.
 const child=spawn(process.execPath,[path.join(__dirname,'../server/start.cjs')],{env:{PATH:process.env.PATH,PORT:'0',RENDER_EXTERNAL_URL:url},stdio:['ignore','pipe','inherit']});
 try{
  const line=await new Promise((done,fail)=>{child.stdout.once('data',d=>done(String(d)));child.once('exit',()=>fail(Error('server stopped')))});
  assert.match(line,/^\d+ \d+/);
 }finally{child.kill()}
 console.log('Self visits on a free host OK');
})().catch(e=>{console.error(e);process.exitCode=1});
