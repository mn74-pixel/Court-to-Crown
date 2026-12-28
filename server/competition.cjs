'use strict';
// A fixture has two club sides. Only a live Room can write a score.
const {randomUUID}=require('node:crypto');
const schema=`
 CREATE TABLE IF NOT EXISTS gc_entries(
  season text, size smallint CHECK(size BETWEEN 1 AND 3), club uuid REFERENCES gc_clubs ON DELETE CASCADE,
  PRIMARY KEY(season,size,club));
 CREATE TABLE IF NOT EXISTS gc_fixtures(
  id uuid PRIMARY KEY,season text NOT NULL,size smallint NOT NULL, home uuid NOT NULL, away uuid NOT NULL,
  CHECK(home<>away), accepted boolean NOT NULL DEFAULT false, created timestamptz NOT NULL DEFAULT now(),
  h smallint,a smallint,forfeit boolean,finished timestamptz,
  CHECK((finished IS NULL AND h IS NULL AND a IS NULL) OR (finished IS NOT NULL AND h IS NOT NULL AND a IS NOT NULL AND h<>a)));
 CREATE UNIQUE INDEX IF NOT EXISTS gc_one_pair ON gc_fixtures(season,size,least(home,away),greatest(home,away));
 CREATE TABLE IF NOT EXISTS gc_box(
  fixture uuid REFERENCES gc_fixtures ON DELETE CASCADE, player uuid REFERENCES gc_players ON DELETE CASCADE,
  side smallint NOT NULL, points smallint NOT NULL,PRIMARY KEY(fixture,player));
 CREATE TABLE IF NOT EXISTS gc_market(
  player uuid PRIMARY KEY REFERENCES gc_players ON DELETE CASCADE, until_at timestamptz NOT NULL);
 CREATE TABLE IF NOT EXISTS gc_offers(
  id uuid PRIMARY KEY, player uuid REFERENCES gc_market ON DELETE CASCADE, club uuid REFERENCES gc_clubs ON DELETE CASCADE,
  expires timestamptz NOT NULL, declined boolean NOT NULL DEFAULT false, UNIQUE(player,club));
 CREATE TABLE IF NOT EXISTS gc_moves(
  id uuid PRIMARY KEY, player uuid REFERENCES gc_players ON DELETE CASCADE,
  source uuid,destination uuid, completed timestamptz NOT NULL DEFAULT now());
 CREATE INDEX IF NOT EXISTS gc_moves_by_player ON gc_moves(player,completed);`;
function check(ok,code='changed',status=409){
 if(!ok)throw Object.assign(Error(code),{publicCode:code,status});
}
const month=(offset=0,now=new Date())=>new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth()+offset,1)).toISOString().slice(0,7);
const ops=['board','enter','challenge','acceptGame','cancelGame','lineup','market','listMe','unlist','bid','withdraw','decline','sign'];
const clearMarket=(q,id)=>q('DELETE FROM gc_market WHERE player=$1',id);
async function market(q,p,m,owner,findGame){
 const {op,target}=m;
 const id=p.id,club=p.club;
 await q('DELETE FROM gc_market WHERE until_at<=now()');
 await q('DELETE FROM gc_offers WHERE expires<=now()');
 if(op==='listMe'){
  check(!owner,'handover');
  await q("INSERT INTO gc_market VALUES($1,now()+interval '7 days') ON CONFLICT DO NOTHING",id);
 }
 if(op==='unlist')await clearMarket(q,id);
 if(op==='bid'){
  check(owner,'owner',403);
  const [candidate]=await q(`SELECT p.id FROM gc_market m JOIN gc_players p ON p.id=m.player
   WHERE p.id::text=$1 AND p.club IS DISTINCT FROM $2 AND NOT EXISTS(SELECT 1 FROM gc_clubs WHERE owner_id=p.id)`,target,club);
  check(candidate);
  const [limits]=await q(`SELECT (SELECT count(*) FROM gc_players WHERE club=$1) AS members,
   (SELECT count(*) FROM gc_offers WHERE club=$1 AND NOT declined) AS sent,
   (SELECT count(*) FROM gc_offers WHERE player=$2 AND NOT declined) AS inbox`,club,candidate.id);
  check(limits.members<12,'full');check(limits.sent<8&&limits.inbox<8,'many');
  const sent=await q(`INSERT INTO gc_offers SELECT $1,player,$2,least(until_at,now()+interval '48 hours'),false
   FROM gc_market WHERE player=$3 ON CONFLICT DO NOTHING RETURNING id`,randomUUID(),club,candidate.id);
  check(sent.length);
 }
 if(op==='withdraw'){
  check(owner,'owner',403);
  check((await q('DELETE FROM gc_offers WHERE club=$1 AND id::text=$2 AND NOT declined RETURNING id',club,target)).length);
 }
 if(op==='decline'||op==='sign'){
  const [offer]=await q('SELECT club FROM gc_offers WHERE id::text=$1 AND player=$2 AND NOT declined',target,id);
  check(offer);
  if(op==='decline')await q('UPDATE gc_offers SET declined=true WHERE id=$1',target);
  else{
   check(!owner,'handover');
   check(offer.club!==club&&m.from===club);
   const active=club&&findGame(club);
   check(!active?.seats.some(s=>s?.account===id)&&!active?.lineup?.some(s=>s.player===id),'playing');
   check((await q('SELECT id FROM gc_players WHERE club=$1',offer.club)).length<12,'full');
   await q('INSERT INTO gc_moves(id,player,source,destination) VALUES($1,$2,$3,$4)',randomUUID(),id,club,offer.club);
   await q('UPDATE gc_players SET club=$1 WHERE id=$2',offer.club,id);
   await clearMarket(q,id);
   return {signed:true};
  }
 }
 const [listing]=await q('SELECT until_at FROM gc_market WHERE player=$1',id);
 const incoming=await q(`SELECT o.id,o.club,c.title,o.expires,(SELECT count(*)::int FROM gc_players WHERE club=c.id) AS members
   FROM gc_offers o JOIN gc_clubs c ON c.id=o.club WHERE o.player=$1 AND NOT declined ORDER BY expires`,id);
 const outgoing=owner?await q(`SELECT o.id,p.data->'player'->>'name' AS name,o.expires FROM gc_offers o
   JOIN gc_players p ON p.id=o.player WHERE o.club=$1 AND NOT declined ORDER BY expires`,club):[];
 const candidates=owner?await q(`SELECT p.id,p.data->'player'->>'name' AS name,c.title,
   p.data->'player'->'av'->5 AS num,(SELECT coalesce(sum(points),0)::int FROM gc_box WHERE player=p.id) AS pts
   FROM gc_market m JOIN gc_players p ON p.id=m.player LEFT JOIN gc_clubs c ON c.id=p.club
   WHERE p.club IS DISTINCT FROM $1 AND NOT EXISTS(SELECT 1 FROM gc_offers WHERE player=p.id AND club=$1)
   ORDER BY m.until_at DESC,p.id LIMIT 100`,club):[];
 const moves=await q(`SELECT a.title AS source,b.title AS destination,m.completed FROM gc_moves m
  LEFT JOIN gc_clubs a ON a.id=m.source LEFT JOIN gc_clubs b ON b.id=m.destination
  WHERE m.player=$1 ORDER BY m.completed DESC LIMIT 10`,id);
 return {until:listing?.until_at,incoming,outgoing,candidates,moves,owner};
}
async function board(q,p,s,size,owner,findGame){
 const clubs=await q(`WITH scores AS (
   SELECT home AS club,h AS scored,a AS conceded FROM gc_fixtures WHERE season=$1 AND size=$2 AND finished IS NOT NULL
   UNION ALL SELECT away,a,h FROM gc_fixtures WHERE season=$1 AND size=$2 AND finished IS NOT NULL)
   SELECT c.id,c.title,count(s.club)::int AS games,count(*) FILTER(WHERE scored>conceded)::int AS wins,
   coalesce(sum(scored-conceded),0)::int AS diff,coalesce(sum(scored),0)::int AS scored,
   (SELECT count(*)::int FROM gc_players WHERE club=c.id) AS members
   FROM gc_entries e JOIN gc_clubs c ON e.club=c.id LEFT JOIN scores s ON c.id=s.club
   WHERE e.season=$1 AND e.size=$2 GROUP BY c.id ORDER BY wins DESC,diff DESC,scored DESC,c.title,c.id`,s,size);
 const players=await q(`SELECT p.data->'player'->>'name' AS name,p.data->'player'->'av'->5 AS num,
   p.id=$3 AS mine, count(*)::int AS games,sum(b.points)::int AS pts,
   count(*) FILTER(WHERE (b.side=0)=(f.h>f.a))::int AS wins
   FROM gc_box b JOIN gc_fixtures f ON f.id=b.fixture JOIN gc_players p ON p.id=b.player
   WHERE f.season=$1 AND f.size=$2 GROUP BY p.id ORDER BY pts DESC,wins DESC,games ASC,name,p.id`,s,size,p.id);
 const fixtures=await q(`SELECT f.id,home,away,accepted,h,a,forfeit,finished,created FROM gc_fixtures f
  WHERE season=$1 AND size=$2 AND (home=$3 OR away=$3) ORDER BY finished DESC,created DESC`,s,size,p.club);
 for(const f of fixtures){
  const room=findGame(f.home);
  if(room?.fixture?.id===f.id)f.room={phase:room.phase,n:room.seats.filter(Boolean).length};
 }
 const recent=await q(`SELECT home,away,h,a,forfeit FROM gc_fixtures WHERE season=$1 AND size=$2 AND finished IS NOT NULL ORDER BY finished DESC LIMIT 6`,s,size);
 return {season:s,current:month(),size,owner,clubs,players,fixtures,recent};
}
async function handle(q,p,m,{findGame,play}){
 const {op,size,target}=m,club=p.club;
 const [c]=club?await q('SELECT * FROM gc_clubs WHERE id=$1',club):[];
 const owner=c?.owner_id===p.id;
 if(op!=='board')check(m.club===club,'club');
 if(['market','listMe','unlist','bid','withdraw','sign','decline'].includes(op))return market(q,p,m,owner,findGame);
 const s=op==='board'&&m.previous?month(-1):month();
 check([1,2,3].includes(size),'invalid',400);
 if(op==='board')return board(q,p,s,size,owner,findGame);
 check(s===m.season,'season');
 check(owner||op==='lineup'&&club,'owner',403);
 const enough=async id=>(await q('SELECT id FROM gc_players WHERE club=$1',id)).length>=size;
 if(op==='enter'){
  check(await enough(club),'short');
  await q('INSERT INTO gc_entries VALUES($1,$2,$3) ON CONFLICT DO NOTHING',s,size,club);
 }else if(op==='challenge'){
  const [rival]=await q('SELECT club FROM gc_entries WHERE season=$1 AND size=$2 AND club::text=$3',s,size,target);
  check(rival&&rival.club!==club&&(await q('SELECT 1 FROM gc_entries WHERE season=$1 AND size=$2 AND club=$3',s,size,club)).length);
  check(await enough(club)&&await enough(rival.club),'short');
  check((await q('SELECT 1 FROM gc_fixtures WHERE season=$1 AND size=$2 AND home=$3 AND finished IS NULL',s,size,club)).length<5,'many');
  check((await q('INSERT INTO gc_fixtures(id,season,size,home,away) VALUES($1,$2,$3,$4,$5) ON CONFLICT DO NOTHING RETURNING id',randomUUID(),s,size,club,rival.club)).length);
 }else{
  const [f]=await q(`SELECT f.*,l.title AS left_title,r.title AS right_title FROM gc_fixtures f JOIN gc_clubs l ON l.id=home JOIN gc_clubs r ON r.id=away
    WHERE f.id::text=$1 AND season=$2 AND size=$3 AND $4 IN (home,away) AND finished IS NULL`,target,s,size,club);
  check(f);
  const game=findGame(f.home)||findGame(f.away);
  if(op==='cancelGame'){
   check(game?.fixture?.id!==f.id,'playing');
   await q('DELETE FROM gc_fixtures WHERE id=$1',f.id);
  }else if(op==='acceptGame'){
   check(!f.accepted&&club===f.away);
   check(await enough(f.home)&&await enough(f.away),'short');
   await q('UPDATE gc_fixtures SET accepted=true WHERE id=$1',f.id);
  }else{
   check(op==='lineup'&&f.accepted);
   check(await enough(f.home)&&await enough(f.away),'short');
   check(!game||game.fixture?.id===f.id&&game.phase==='lobby','playing');
   return play(p,c,game,size,f);
  }
 }
 return board(q,p,s,size,owner,findGame);
}
// Transactional, idempotent final whistle. Player scores follow their account.
async function settle(q,r){
 const {id}=r.fixture,[h,a]=r.game.score,forfeit=r.reason==='forfeit';
 await q('SELECT pg_advisory_xact_lock(353510)');
 const rows=await q('UPDATE gc_fixtures SET h=$2,a=$3,finished=now(),forfeit=$4 WHERE id=$1 AND finished IS NULL RETURNING id',id,h,a,forfeit);
 if(!rows.length)return;
 for(const {player,slot} of r.lineup){
  await q('INSERT INTO gc_box VALUES($1,$2,$3,$4)',id,player,slot<3?0:1,forfeit?0:r.game.buckets[slot]);
 }
}
module.exports={schema,ops,clearMarket,handle,settle,month};
