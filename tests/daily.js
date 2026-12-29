const assert=require('node:assert/strict');
require('../ball.js');require('../tour.js');
const D=DailyCourt,T=Tour;
const fresh=()=>T.load();
// Drive a game to the next live moment, then shoot in or outside the window.
function live(g){for(let i=0;g.phase!=='live'||g.cool>0;i++){assert(i<4000);g.step(1/120)}}
function shoot(g,hit){
 live(g);
 for(let i=0;;i++){
  assert(i<4000);
  if(hit?g.dist<=g.window*.4:g.dist>g.window*1.6)break;
  g.step(1/240);
 }
 assert(g.act('shoot'));const f=g.flight;
 while(g.phase==='air')g.step(1/60);
 return f;
}
const begin=(p,day,o)=>{const g=new T.Game(p,'shoot',0);assert(D.start(g,day,o));return g};
const now=20816;

// The plan depends on the day only, stays on the court and can always be made.
let two=0;const cities=new Set;
for(let day=now-10;day<now+400;day++){
 const a=D.plan(day);
 assert.equal(a.spots.length,5);assert(a.round>=0&&a.round<30);cities.add(a.round);
 for(const [i,s] of a.spots.entries()){
  assert(Math.abs(s.x)<=6.9&&s.z>.4&&s.z<=8.3,JSON.stringify(s));
  assert(s.center-s.width>.05&&s.center+s.width<.95);
  for(const o of a.spots.slice(i+1))assert(Math.hypot(o.x-s.x,o.z-s.z)>1.2,day+' spots overlap');
  if(day%9===0)for(const clean of [true,false]){
   const path=BallSim.courtShot(s.x,s.z,{ok:true,clean,points:1,dir:1,error:clean?0:7});
   assert(path.through>0&&path.through*path.seconds<1.76,day+' '+i);
  }
 }
 two+=a.spots.filter(s=>new T.Game(fresh(),'shoot',0)&&Math.hypot(s.x,s.z)>6.75).length;
}
assert(two>=410*1.9,'two shots from behind the arc');
assert(cities.size>=28);
const copy=JSON.stringify(D.plan(now));for(let k=1;k<20;k++)D.plan(now+k);
assert.equal(JSON.stringify(D.plan(now)),copy);

// 3 for the first ball, 2 for the second, 1 for the third, 0 after three misses.
let p=fresh(),g=begin(p,now);
const coins=p.coins;
shoot(g,true);assert.deepEqual(g.daily.marks,[3]);
assert.deepEqual(g.pos[0],[D.plan(now).spots[1].x,D.plan(now).spots[1].z]);
shoot(g,false);shoot(g,true);assert.deepEqual(g.daily.marks,[3,2]);
shoot(g,false);shoot(g,false);shoot(g,true);assert.deepEqual(g.daily.marks,[3,2,1]);
for(let i=0;i<3;i++)shoot(g,false);
assert.deepEqual(g.daily.marks,[3,2,1,0]);

// Leaving keeps the run, and a ball that was already released stays spent.
live(g);while(g.dist<=g.window*1.6)g.step(1/240);
assert(g.act('shoot'));
p=T.load(JSON.parse(JSON.stringify(p)));
assert.deepEqual(D.pending(p,now),[now,1,3,2,1,0]);
g=begin(p,now);assert.equal(g.daily.used,1);assert(!g.daily.free);
shoot(g,true);assert(D.over(g));assert(!g.act('shoot'));
assert.deepEqual(D.done(p,now),[3,2,1,0,2]);
assert.equal(p.night.daily.best,8);assert.equal(p.night.daily.played,1);
const paid=p.coins;D.finish(p,g);assert.equal(p.coins,paid);assert.equal(g.daily.coins,2);assert(paid>=coins+2);

// Leaving on the very last ball closes the run instead of offering another one.
p=fresh();p.night.daily=D.load({open:[now,3,3,3,3,3]});
g=begin(p,now);assert(D.over(g)&&g.daily.closed);assert.deepEqual(D.done(p,now),[3,3,3,3,0]);

// The second run of a day and a friend's other day are practice.
g=begin(p,now);assert(g.daily.free);for(let i=0;i<5;i++)shoot(g,true);
assert.deepEqual(D.done(p,now),[3,3,3,3,0]);assert.equal(p.night.daily.played,1);assert.equal(p.night.daily.perfect,0);
assert(begin(p,now+1,{today:now}).daily.free);
assert(!begin(p,now+1).daily.free);
// Moving the clock back gives no second scored run.
assert(begin(p,now-1).daily.free);

// Lifetime points open one cosmetic, once.
p=fresh();p.night.daily=D.load({points:50,played:9,best:9});
g=begin(p,now);for(let i=0;i<5;i++)shoot(g,true);
assert(g.daily.unlocked&&g.daily.record);assert.equal(p.night.daily.perfect,1);
g=begin(p,now+1);for(let i=0;i<5;i++)shoot(g,true);assert(!g.daily.unlocked);

// Saves are rebuilt from known numbers only.
assert.equal(D.load(null),null);assert.equal(D.load('x'),null);
const bad=D.load({played:-1,points:1e9,best:99,last:[now,1,2,3,4,1],open:[now,9],wear:true,extra:'<b>'});
assert.deepEqual(bad,{played:0,points:99999,perfect:0,best:15,last:null,open:null,wear:true});
assert.equal(D.load({points:10,wear:true}).wear,false);
assert(!('daily' in T.load().night));

// Links: strict, no markup, one day of slack for time zones.
assert.deepEqual(D.decode('#'+D.code(now,[3,2,1,0,3])),{day:now,marks:[3,2,1,0,3]});
for(const s of ['','#daily=','#daily=20816-3210','#daily=20816-32104','#daily=20816-321033','#daily=20816-32103<','#daily=2081x-32103','daily=20816-32103',null])assert.equal(D.decode(s),null,String(s));
assert(D.playable({day:now+1},now)&&D.playable({day:now-1},now)&&!D.playable({day:now-2},now));
assert.equal(D.grid([3,2]),'🟢🟡⬜⬜⬜');

// Other modes are untouched.
for(const mode of ['match','pass','handle'])assert(!D.start(new T.Game(fresh(),mode,0),now));
console.log('daily ok');
