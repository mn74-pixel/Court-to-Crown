'use strict';
// Single origin and process. No accounts, media, chat, logs or persistent rooms.
const http=require('node:http'),path=require('node:path'),fs=require('node:fs');
const {Room}=require('./live.cjs');
const root=path.resolve(__dirname,'..');
const mime={html:'text/html; charset=utf-8',js:'text/javascript',css:'text/css',woff2:'font/woff2',jpg:'image/jpeg',png:'image/png',wasm:'application/wasm',mjs:'text/javascript'};
function service(){
 const rooms=new Map(),limits=new Map();
 function rpc(req,m){
  const now=Date.now(),{op,code,token}=m;
  if(op==='create'||op==='join'||op==='quick'){
   const ip=req.socket.remoteAddress,rate=limits.get(ip)||{time:now,count:0};
   if(++rate.count>45)throw Error('busy');
   limits.set(ip,rate);
   if(op==='quick'){
    const waiting=Array.from(rooms.values()).find(r=>r.quick&&r.phase==='lobby'&&r.seats[0]&&now-r.seats[0].last<3000);
    if(!waiting&&rooms.size>=150)throw Error('busy');
    const r=waiting||new Room(1,now);
    if(!waiting&&rooms.has(r.code))throw Error('busy');
    r.quick=true;
    // Neither personal profile nor club details enter the public queue.
    const id=r.join({name:waiting?'Orange':'Blue',av:[2,1,1,0,1,waiting?7:10],levels:[5,5,5,5]},now);
    rooms.set(r.code,r);
    if(waiting)for(const pos of [0,3])r.command(pos,{op:'ready',value:true},now);
    return {...r.state(id),token:r.seats[id].token};
   }
   if(rooms.size>=150&&op==='create')throw Error('busy');
   const r=op==='create'?new Room(m.size,now):rooms.get(code);
   if(!r||r.quick)throw Error('missing');
   if(op==='create'&&rooms.has(r.code))throw Error('busy');
   const id=r.join(m,now);rooms.set(r.code,r);
   return {...r.state(id),token:r.seats[id].token};
  }
  const r=rooms.get(code);if(!r)throw Error('missing');
  const id=r.seats.findIndex(s=>s&&s.token===token);
  if(id<0)throw Error('missing');
  const s=r.seats[id];
  if(now-(s.start||0)>=1000){s.start=now;s.n=0}
  if(++s.n>50)throw Error('busy');
  r.command(id,m,now);
  return op==='leave'?{}:r.state(id);
 }
 let last=performance.now();
 const tick=setInterval(()=>{
  const t=performance.now(),dt=Math.min(.1,(t-last)/1000),now=Date.now();last=t;
  for(const [code,r] of rooms)if(!r.tick(now,dt))rooms.delete(code);
  for(const [ip,r] of limits)if(now-r.time>60000)limits.delete(ip);
 },20);
 const app=http.createServer(async(req,res)=>{
  res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','no-referrer');
  res.setHeader('Cache-Control','no-store');
  const fail=()=>{res.writeHead(404);res.end()};
  const file=req.url.split('?')[0];
  if(file==='/court28'){
   res.setHeader('Content-Type','application/json');
   if(req.method==='GET')return res.end('{"version":28,"quick":true}');
   if(req.method!=='POST'||req.headers['content-type']!=='application/json'||(req.headers.origin&&!['https://'+req.headers.host,'http://'+req.headers.host].includes(req.headers.origin)))return fail();
   try{
    let b='';for await(const chunk of req){b+=chunk;if(b.length>1024)throw Error('invalid')}
    res.end(JSON.stringify(rpc(req,JSON.parse(b))));
   }catch(e){if(!res.headersSent)res.writeHead(400);res.end(JSON.stringify({error:['busy','missing','started','full'].includes(e.message)?e.message:'invalid'}))}
   return;
  }
  const key=file==='/'?'index.html':file.slice(1);
  if(!['GET','HEAD'].includes(req.method)||!/^(?:index\.html|driveway\.jpg|visitor\.png|[\w-]+(?:\.min)?\.(?:js|css)|(?:fonts|face|models)\/[\w./-]+)$/.test(key)||key.includes('..'))return fail();
  const full=path.join(root,key);
  fs.stat(full,(e,s)=>{
   if(e||!s.isFile())return fail();
   res.setHeader('Content-Type',mime[key.split('.').pop()]||'application/octet-stream');res.setHeader('Content-Length',s.size);
   if(req.method==='HEAD')return res.end();
   fs.createReadStream(full).on('error',()=>res.destroy()).pipe(res);
  });
 });
 app.on('close',()=>clearInterval(tick));return app;
}
if(require.main===module){
 const port=Number(process.env.PORT||8828);
 service().listen(port,process.env.HOST||'127.0.0.1',()=>console.log(process.pid,port));
}
module.exports=service;
