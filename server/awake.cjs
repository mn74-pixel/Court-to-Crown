'use strict';
// A Free Render service stops after 15 minutes without visits and then needs about a minute to start.
// The game visits its own public address every 10 minutes. The answer is a short fixed text and does not use the database.
// Only Render sets RENDER_EXTERNAL_URL, so nothing happens on other hosts. GC_AWAKE=0 switches it off.
function awake(env=process.env,{every=600000,visit=fetch}={}){
 const url=env.RENDER_EXTERNAL_URL;
 if(!url?.startsWith('https://')||env.GC_AWAKE==='0')return null;
 const timer=setInterval(async()=>{
  // A failed visit needs no action. The next one comes in 10 minutes.
  try{const r=await visit(url+'/court28',{signal:AbortSignal.timeout(20000)});await r.arrayBuffer()}catch{}
 },every);
 timer.unref();return timer;
}
module.exports=awake;
