'use strict';
require('../tour.js');
require('../league.js');
require('../career-data.js');
const {randomBytes,randomUUID,createHash}=require('node:crypto');
const {isDeepStrictEqual}=require('node:util');
const hash=v=>createHash('sha256').update(v).digest('hex');
const random=()=>randomBytes(24).toString('base64url');
function ensure(ok,code='invalid',status=400){
 if(!ok)throw Object.assign(Error(code),{publicCode:code,status});
}
const competition=require('./competition.cjs');
const studio=require('./studio.cjs');
const schema=`
 CREATE TABLE IF NOT EXISTS gc_clubs(
  id uuid PRIMARY KEY, title text NOT NULL, owner_id uuid UNIQUE NOT NULL,
  invite text UNIQUE, expires timestamptz);
 CREATE TABLE IF NOT EXISTS gc_players(
  id uuid PRIMARY KEY, access_hash text UNIQUE NOT NULL,
  club uuid REFERENCES gc_clubs(id) ON DELETE SET NULL,
  rev integer NOT NULL DEFAULT 1, data jsonb NOT NULL,
  updated timestamptz NOT NULL DEFAULT now());
 CREATE INDEX IF NOT EXISTS gc_roster ON gc_players(club);
 CREATE TABLE IF NOT EXISTS gc_sessions(
  digest text PRIMARY KEY, player uuid REFERENCES gc_players(id) ON DELETE CASCADE NOT NULL,
  expires timestamptz NOT NULL);
 CREATE INDEX IF NOT EXISTS gc_expiry ON gc_sessions(expires);`+competition.schema+studio.schema;
const normalize=d=>{
 ensure(d?.world?.journey&&Array.isArray(d.world.practice)&&d.world.practice.length===4);
 try{return CareerData.pack(d.player,d.world,d.league,d.done)}catch{ensure(false)}
};
const eligible=p=>Leadership.progress(p.data.world).earned;
function accounts({pool,origin,visitor,findGame,play}){
 const secure=origin?.startsWith('https://'), cookie=secure?'__Host-gc35':'gc35';
 const enabled=pool&&(secure||/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(origin));
 const limits=new Map();
 let init;
 async function transaction(fn){
  const c=await pool.connect();
  try{
   await c.query('BEGIN');
   await c.query("SET LOCAL lock_timeout='3s'");
   const q=async(sql,...args)=>(await c.query(sql,args)).rows;
   const result=await fn(q);
   await c.query('COMMIT');
   return result;
  }catch(e){await c.query('ROLLBACK').catch(()=>{});throw e}
  finally{c.release()}
 }
 async function handle(q,m,session){
  const {op}=m;
  let p,login,token,invite;
  if(['signup','login'].includes(op)){
   if(op==='signup'){
    login=random();
    [p]=await q('INSERT INTO gc_players(id,access_hash,data) VALUES($1,$2,$3) RETURNING *',randomUUID(),hash(login),normalize(m.data));
   }else{
    ensure(typeof m.key==='string'&&/^[\w-]{32}$/.test(m.key),'key',401);
    [p]=await q('SELECT * FROM gc_players WHERE access_hash=$1 FOR UPDATE',hash(m.key));
    ensure(p,'key',401);
   }
   token=random();
   await q('DELETE FROM gc_sessions WHERE digest=$1 OR expires<now()',session);
   await q("INSERT INTO gc_sessions VALUES($1,$2,now()+interval '30 days')",hash(token),p.id);
  }else{
   if(op==='logout'){
    await q('DELETE FROM gc_sessions WHERE digest=$1',session);
    return {token:'',body:{}};
   }
   if(studio.ops.includes(op)||competition.ops.includes(op)||['found','join','invite','remove','transfer','leave','delete','play'].includes(op))
    await q('SELECT pg_advisory_xact_lock(353510)');
   [p]=await q('SELECT p.* FROM gc_players p JOIN gc_sessions s ON p.id=s.player WHERE digest=$1 AND expires>now() FOR UPDATE OF p',session);
   ensure(p&&m.id===p.id,'session',401);
   if(studio.ops.includes(op))return {body:await studio.handle(q,p,m,ensure)};
   if(competition.ops.includes(op))return {body:await competition.handle(q,p,m,{findGame,play})};
   if(op==='save'){
    const data=normalize(m.data);
    // A lost response or a different JSON key order must not create a false conflict.
    if(isDeepStrictEqual(p.data,data))return {body:{rev:p.rev,updated:p.updated}};
    ensure(m.rev===p.rev,'conflict',409);
    await studio.credit(q,p,data);
    [p]=await q('UPDATE gc_players SET rev=rev+1,data=$1,updated=now() WHERE id=$2 RETURNING *',data,p.id);
    return {body:{rev:p.rev,updated:p.updated}};
   }
   if(op==='rotate'){
    login=random();
    await q('UPDATE gc_players SET access_hash=$1 WHERE id=$2',hash(login),p.id);
    await q('DELETE FROM gc_sessions WHERE player=$1 AND digest<>$2',p.id,session);
   }else if(op==='found'){
    ensure(!p.club&&eligible(p),'captain',403);
    const title=Leadership.name(m.title);
    ensure(title,'name');
    await competition.clearMarket(q,p.id);
    p.club=randomUUID();
    await q('INSERT INTO gc_clubs(id,title,owner_id) VALUES($1,$2,$3)',p.club,title,p.id);
    await q('UPDATE gc_players SET club=$1 WHERE id=$2',p.club,p.id);
   }else if(op==='join'){
    ensure(!p.club&&typeof m.invite==='string','invite');
    const [target]=await q('SELECT id FROM gc_clubs WHERE invite=$1 AND expires>now() FOR UPDATE',hash(m.invite));
    ensure(target,'invite');
    const list=await q('SELECT id FROM gc_players WHERE club=$1',target.id);
    ensure(list.length<12,'full');
    await competition.clearMarket(q,p.id);
    p.club=target.id;
    await q('UPDATE gc_clubs SET invite=NULL WHERE id=$1',p.club);
    await q('UPDATE gc_players SET club=$1 WHERE id=$2',p.club,p.id);
   }else if(op==='delete'){
    ensure(!p.club,'leave');
    await q('DELETE FROM gc_players WHERE id=$1',p.id);
    return {token:'',body:{}};
   }else if(op!=='me'){
    ensure(p.club&&m.club===p.club,'club',403);
    const [c]=await q('SELECT * FROM gc_clubs WHERE id=$1 FOR UPDATE',p.club);
    const owner=c.owner_id===p.id;
    if(op==='play'){
     const list=await q('SELECT id FROM gc_players WHERE club=$1',p.club);
     const existing=findGame(p.club);
     ensure(!existing?.fixture,'playing',409);
     ensure(existing?existing.phase==='lobby'&&existing.seats.filter(Boolean).length<existing.size*2&&m.code===existing.code:!m.code&&[1,2,3].includes(m.size)&&list.length>=2*m.size,'room');
     return {body:play(p,c,existing,m.size)};
    }
    if(op==='leave'){
     const active=findGame(p.club);
     ensure(!active?.seats.some(s=>s?.account===p.id)&&!active?.lineup?.some(s=>s.player===p.id),'playing',409);
     await competition.clearMarket(q,p.id);
     if(owner){
      ensure((await q('SELECT id FROM gc_players WHERE club=$1',p.club)).length===1,'transfer');
      ensure(!active,'playing',409);
      await q('DELETE FROM gc_fixtures WHERE finished IS NULL AND (home=$1 OR away=$1)',p.club);
      await q('DELETE FROM gc_clubs WHERE id=$1',p.club);
     }else await q('UPDATE gc_players SET club=NULL WHERE id=$1',p.id);
     p.club=null;
    }else{
     ensure(owner,'owner',403);
     if(op==='invite'){
      invite=randomBytes(12).toString('base64url');
      await q("UPDATE gc_clubs SET invite=$1,expires=now()+interval '48 hours' WHERE id=$2",hash(invite),p.club);
     }else{
      ensure(['remove','transfer'].includes(op)&&typeof m.member==='string'&&m.member!==p.id);
      const [other]=await q('SELECT * FROM gc_players WHERE club=$1 AND id::text=$2 FOR UPDATE',p.club,m.member);
      ensure(other,'club');
      await competition.clearMarket(q,other.id);
      if(op==='transfer'){
       await q('DELETE FROM gc_offers WHERE club=$1',p.club);
       ensure(eligible(other),'captain');
       await q('UPDATE gc_clubs SET owner_id=$1,invite=NULL WHERE id=$2',other.id,p.club);
      }else{
       const active=findGame(p.club);
       ensure(!active?.seats.some(s=>s?.account===other.id)&&!active?.lineup?.some(s=>s.player===other.id),'playing',409);
       await q('UPDATE gc_players SET club=NULL WHERE id=$1',other.id);
      }
     }
    }
   }
  }
  let club=null;
  if(p.club){
   const [c]=await q('SELECT * FROM gc_clubs WHERE id=$1',p.club);
   const roster=await q('SELECT id,data FROM gc_players WHERE club=$1 ORDER BY id',p.club);
   const game=findGame(p.club);
   club={id:p.club,title:c.title,owner:c.owner_id,roster:roster.map(r=>({
    id:r.id,name:r.data.player.name,av:r.data.player.av,earned:eligible(r)
   })),game:game&&{ranked:!!game.fixture,code:game.code,size:game.size,phase:game.phase,n:game.seats.filter(Boolean).length}};
  }
  let alerts;
  if(op==='me'){
   [alerts]=await q(`SELECT count(*)::int AS games,
    (array_agg(size ORDER BY accepted DESC,created DESC))[1] AS size,
    (SELECT count(*)::int FROM gc_offers WHERE player=$1 AND NOT declined AND expires>now()) AS offers
    FROM gc_fixtures WHERE season=$2 AND finished IS NULL AND (home=$3 OR away=$3)`,p.id,competition.month(),p.club);
  }
  return {token,body:{id:p.id,data:p.data,rev:p.rev,updated:p.updated,club,invite,login,alerts}};
 }
 const endpoint=async(req,res)=>{
  res.setHeader('Content-Type','application/json');
  try{
   ensure(enabled,'unavailable',503);
   ensure(req.method==='POST'&&req.headers.origin===origin&&req.headers['content-type']==='application/json'&&req.headers['x-court']==='35','origin',403);
   let body='';
   for await(const chunk of req.setEncoding('utf8')){body+=chunk;ensure(body.length<=65536)}
   let m;try{m=JSON.parse(body)}catch{ensure(false)}
   ensure(m&&typeof m.op==='string');
   const session=hash((req.headers.cookie||'').split(/;\s*/).find(x=>x.startsWith(cookie+'='))?.slice(cookie.length+1)||'');
   const now=Date.now();
   for(const [k,v] of limits)if(v.until<now)limits.delete(k);
   const auth=['signup','login'].includes(m.op);
   const ip=visitor(req,secure);
   const bucket=auth?'auth:'+ip:'user:'+session;
   const rate=limits.get(bucket)||{until:now+60000,n:0};
   limits.set(bucket,rate);ensure(++rate.n<=(auth?15:120),'rate',429);
   init??=transaction(async q=>{await q('SELECT pg_advisory_xact_lock(353509)');await q(schema)}).catch(e=>{init=null;throw e});
   await init;
   const {token,body:result}=await transaction(q=>handle(q,m,session));
   if(token!==undefined)res.setHeader('Set-Cookie',cookie+'='+token+'; Path=/; HttpOnly; SameSite=Strict; Max-Age='+(token?2592000:0)+(secure?'; Secure':''));
   res.end(JSON.stringify(result));
  }catch(e){
   res.statusCode=e.status||503;
   res.end(JSON.stringify({error:e.publicCode||'unavailable'}));
  }
 };
 endpoint.settle=r=>transaction(q=>competition.settle(q,r));
 return endpoint;
}
module.exports=accounts;
