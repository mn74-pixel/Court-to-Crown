'use strict';
require('../ball.js');require('../finish.js');require('../playbook.js');
const {createHash}=require('node:crypto');
const schema=`
 CREATE TABLE IF NOT EXISTS gc_studio_week(
 club uuid REFERENCES gc_clubs ON DELETE CASCADE, player uuid REFERENCES gc_players ON DELETE CASCADE,
 week int, handles int DEFAULT 0, passes int DEFAULT 0, vote uuid REFERENCES gc_players ON DELETE SET NULL,
 play text, PRIMARY KEY(club,player,week));
 CREATE TABLE IF NOT EXISTS gc_studio_plan(
 club uuid PRIMARY KEY REFERENCES gc_clubs ON DELETE CASCADE, plan int NOT NULL);
 CREATE TABLE IF NOT EXISTS gc_studio_stops(
 player uuid REFERENCES gc_players ON DELETE CASCADE, play text, tries int DEFAULT 0, stops int DEFAULT 0,
 updated timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(player,play));
 CREATE INDEX IF NOT EXISTS gc_studio_play ON gc_studio_stops(play);`;
const ops=['hq43','plan43','vote43','pin43','defend43','stats43'];
const week=()=>Math.floor((Date.now()/86400000+3)/7);
async function credit(q,p,data){
 if(!p.club)return;
 const old=p.data.world,now=data.world;
 const delta=i=>Math.max(0,Math.min(50,now.practice[i]-old.practice[i]));
 if(!delta(0)&&!delta(1))return;
 await q(`INSERT INTO gc_studio_week(club,player,week,handles,passes) VALUES($1,$2,$3,$4,$5)
 ON CONFLICT(club,player,week) DO UPDATE SET handles=gc_studio_week.handles+$4,passes=gc_studio_week.passes+$5`,
 p.club,p.id,week(),delta(0),delta(1));
}
async function handle(q,p,m,ensure){
 const {op,club}=m,w=week();
 if(op==='defend43'||op==='stats43'){
  const link=typeof m.link==='string'&&Playbook.decode(m.link);
  ensure(link?.kind==='g');
  const key=createHash('sha256').update(Playbook.encode('g',link.tape)).digest('hex');
  if(op==='defend43'){
   ensure(['L','R','block','wait'].includes(m.k)&&Number.isInteger(m.tick)&&m.tick>=0&&m.tick<=1000);
   const win=Playbook.defense(link.tape,m.tick,m.k);
   await q(`INSERT INTO gc_studio_stops(player,play,tries,stops) VALUES($1,$2,1,$3)
    ON CONFLICT(player,play) DO UPDATE SET tries=gc_studio_stops.tries+1,stops=gc_studio_stops.stops+$3,updated=now()`,p.id,key,+win);
   await q(`DELETE FROM gc_studio_stops WHERE player=$1 AND play IN
    (SELECT play FROM gc_studio_stops WHERE player=$1 ORDER BY updated DESC OFFSET 100)`,p.id);
  }
  const [scores]=await q(`SELECT SUM(tries)::int AS tries,SUM(stops)::int AS stops FROM gc_studio_stops WHERE play=$1`,key);
  const [best]=await q(`SELECT data->'player'->>'name' AS name FROM gc_studio_stops JOIN gc_players ON id=player
   WHERE play=$1 AND stops>0 ORDER BY stops DESC,tries ASC,gc_studio_stops.updated ASC LIMIT 1`,key);
  return {...scores,best:best?.name};
 }
 ensure(p.club&&club===p.club,'club',403);
 const [c]=await q('SELECT title,owner_id FROM gc_clubs WHERE id=$1',club);
 ensure(c,'club',409);
 const owner=c.owner_id===p.id;
 if(op==='plan43'){
  ensure(owner,'owner',403);ensure([0,1,2].includes(m.plan));
  await q('INSERT INTO gc_studio_plan VALUES($1,$2) ON CONFLICT(club) DO UPDATE SET plan=$2',club,m.plan);
 }else if(op==='vote43'){
  ensure(typeof m.player==='string'&&m.player!==p.id);
  const member=await q('SELECT 1 FROM gc_players WHERE club=$1 AND id::text=$2',club,m.player);
  ensure(member.length);
  await q(`INSERT INTO gc_studio_week(club,player,week,vote) VALUES($1,$2,$3,$4)
   ON CONFLICT(club,player,week) DO UPDATE SET vote=$4`,club,p.id,w,m.player);
 }else if(op==='pin43'){
  if(m.link!==null)ensure(typeof m.link==='string'&&Playbook.decode(m.link)?.kind==='c');
  await q(`INSERT INTO gc_studio_week(club,player,week,play) VALUES($1,$2,$3,$4)
   ON CONFLICT(club,player,week) DO UPDATE SET play=$4`,club,p.id,w,m.link);
 }
 const members=await q(`SELECT p.id,p.data->'player'->>'name' AS name,p.data->'player'->'av'->5 AS num,
  coalesce(s.handles,0) AS handles,coalesce(s.passes,0) AS passes,s.play,
  (SELECT count(*)::int FROM gc_studio_week v JOIN gc_players u ON v.player=u.id AND v.club=u.club
   WHERE v.club=$1 AND v.week=$2 AND v.vote=p.id) AS votes
  FROM gc_players p LEFT JOIN gc_studio_week s ON s.player=p.id AND p.club=s.club AND s.week=$2
  WHERE p.club=$1 ORDER BY votes DESC,name,p.id`,club,w);
 const games=await q(`SELECT h,a,home=$1 AS home,finished,size FROM gc_fixtures
  WHERE finished IS NOT NULL AND (home=$1 OR away=$1) ORDER BY finished DESC LIMIT 8`,club);
 const [plan]=await q('SELECT plan FROM gc_studio_plan WHERE club=$1',club);
 const [mine]=await q('SELECT vote FROM gc_studio_week WHERE club=$1 AND player=$2 AND week=$3',club,p.id,w);
 return {members,owner,title:c.title,games,plan:plan?.plan||0,vote:mine?.vote};
}
module.exports={ops,credit,handle,schema};
