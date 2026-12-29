'use strict';
const assert=require('node:assert/strict');
require('../tour.js');require('../ball.js');
const T=global.Tour;
const tick=(g,n)=>{for(let i=0;i<Math.round(n*100);i++)g.step(.01)};
const seed=()=>{let s=3;return ()=>((s=s*48271%2147483647)/2147483647)};
const live=(p,rand=seed())=>{const g=new T.Game(p,'match',p.round,rand);tick(g,.86);return g};
{
 const p=T.load(null,102);
 T.roll(p,174);assert.equal(p.missed,0);
 assert.equal(T.add(p,174,599),false);assert.equal(p.days,0);
 assert(T.add(p,174,1));assert.equal(p.coins,20);
 T.add(p,174,350);assert.equal(p.days,1);assert.equal(p.coins,20);
 p.start=175;
 T.roll(p,175);assert.equal(p.missed,0);assert.equal(p.streak,1);
 T.roll(p,176);assert.equal(p.missed,1);assert.equal(p.streak,0);
 T.add(p,176,600);T.roll(p,179);assert.equal(p.missed,3);assert.equal(T.form(p),.9925);
 T.roll(p,165);assert.equal(p.missed,3);assert.equal(T.add(p,165,600),false);
 T.roll(p,300);assert.equal(T.form(p),.97);
 const saved=T.load(JSON.parse(JSON.stringify(p)),300);assert.deepEqual(saved,p);
 assert(T.buy(p,0));assert(T.buy(p,1));assert(T.buy(p,2));assert.equal(p.coins,2);assert(!T.buy(p,0));assert.equal(T.form(p),.97);
 p.coins=200;for(let i=0;i<9;i++)T.buy(p,0);assert.equal(p.boosts[0],3);
 assert(!T.buy(p,-1));assert.equal(T.dateId(new Date(2026,2,30))-T.dateId(new Date(2026,2,29)),1);
}
{
 const c=T.circuit(),p=T.load();
 for(let i=0;i<4;i++){
  const g=new T.Game(p,T.drill[i]);
  assert(!T.advance(c,g,149));assert(!T.advance(c,g,0));assert(T.advance(c,g,1));assert.equal(c.block,i+1);
 }
 assert(c.done);assert.equal(c.seconds,600);assert(!T.advance(c,{},20));
}
{
 const p=T.load(),g=live(p);
 tick(g,12);assert.equal(g.stats[0].to,1);tick(g,1.8);assert.equal(g.attack,1);
 assert(!g.act('passL'));assert(g.act('shoot'));assert(!g.act('shoot'));
 const h=live(p);h.clock=.005;h.score=[20,20];tick(h,.02);assert(h.ot);assert.equal(h.attack,1);
 h.release(true,true,1);h.flight.points=1;tick(h,2);assert.equal(h.done,false);assert.equal(h.score[1],21);
 h.release(true,true,1);tick(h,2);assert(h.done);assert.equal(h.score[0],22);
 const m=live(p);m.clock=.1;m.posTime=m.period*.5;assert(m.act('shoot'));tick(m,2);assert(m.done);assert.equal(m.score[0],2);
 const n=live(p);n.score=[20,19];n.posTime=n.period*.5;n.act('shoot');tick(n,2);assert(n.done);assert.equal(n.score[0],22);
 const t=live(p);t.posTime=t.period*.5;t.act(t.side<0?'crossL':'crossR');tick(t,1.03);t.posTime=t.center*t.period;assert.equal(t.range,1);assert(t.act('shoot'));tick(t,2);assert.equal(t.score[0],1);assert.equal(t.phase,'clear');assert(!t.act('shoot'));
 const b=live(p,()=>0);b.act('shoot');tick(b,2);assert.equal(b.stats[0].reb,1);assert.equal(b.phase,'board');
 const r=live(p);r.act(r.side<0?'passL':'passR');tick(r,.45);r.posTime=r.center*r.period;r.act('shoot');tick(r,2);assert.equal(r.stats[0].ast,1);
}
{
 const p=T.load();for(const mode of T.drill){
  const g=new T.Game(p,mode,0,seed());
  for(let i=0;i<66000;i++){
   const k=g.side===-1?'L':'R';
   if(mode==='pass')g.act('pass'+k);
   if(mode==='guard'){if(!g.read)g.act('cross'+k);else if(g.delay-g.posTime<.2)g.act('shoot')}
   if(mode!=='guard'&&g.dist<.025)g.act(mode==='handle'?g.handles.key:'shoot');
   g.step(.01);
  }
  assert(g.reps>75);assert.equal(g.reps,g.good);assert(!g.done);
  console.log(mode,g.good,'correct reps in 11 minutes');
 }
}
{
 const p=T.load(),rng=seed();
 for(let r=0;r<T.total;r++){
  const pending=Journey.pending(p);if(pending>=0)assert(Journey.decide(p,pending,0));
  const g=live(p,rng);let n=0;
  while(!g.done&&n++<100000){
   const side=g.side<0?'L':'R';
   if(g.attack){if(!g.read)g.act('cross'+side);if(g.delay-g.posTime<.15)g.act('shoot')}
   else if(!g.assist&&g.sc>10)g.act('pass'+side);
   else if(g.dist<.02)g.act('shoot');
   g.step(.01)
  }
  assert(g.done&&g.score[0]>g.score[1]);assert.equal(T.settle(p,g),14);
  assert.equal(T.settle(p,g),undefined);assert.equal(p.round,r+1);
  for(let i=0;i<2;i++)assert.equal(g.score[i],g.stats[i].made+g.stats[i].two);
 }
 assert.equal(p.cups,1);assert.equal(p.bracket.length,3);assert.equal(p.wins,T.total);assert.equal(p.start,p.day+1);
 const replay=live(p);replay.score=[21,0];replay.done=true;T.settle(p,replay);assert.equal(p.cups,1);
 const loss=live(p);loss.score=[19,21];loss.done=true;assert.equal(T.settle(p,loss),5);assert.equal(p.wins,T.total+1);
 console.log('Career complete, 30 wins and 1 cup. Replay and defeat verified.');
}
{
 let n=0;
 const lineUp=live(T.load(null,102)).pos;
 for(const [x,z] of lineUp)assert(Math.hypot(x,z)>6.75);
 const drives=lineUp.slice(1).flatMap(([x])=>[-1,1].map(side=>[x*.45+side*1.15,3.25]));
 for(const [x,z] of [...lineUp,...drives,[0,7.65],[-3.4,6.45],[3.4,6.45],[0,4.2],[-2.2,3.8],[2.2,3.8],...[1,-1].flatMap(k=>[[1.3*k,1.8],[1.65*k,3.5],[1.15*k,3.25],[.38*k,3.25],[2.68*k,3.25],[1.735*k,3.25],[.565*k,3.25]])]){
  const d=Math.hypot(x,z),f=[-x/d,-z/d],s=[x+.33*f[0]-.1*f[1],2.18,z+.33*f[1]+.1*f[0]];
  for(const [ok,pf,v] of [[true,true,0],[true,false,0],[false,false,10],[false,false,-10]]){
   const path=BallSim.fly({s,f,h:1.05+d*.16,ok,pf,v,win:7});
   assert.equal(path.through!==null,ok,JSON.stringify([x,z,ok,pf,v]));n++;
  }
 }
 console.log(n,'half-court shot paths agree with the scoreboard.');
}
{
 // A temporary clock jump must not charge hundreds of missed days.
 const p=T.load({day:100,start:50,missed:2},100);
 T.roll(p,500);assert.equal(p.missed,402);
 const back=T.load(JSON.parse(JSON.stringify(p)),101);
 assert.equal(back.missed,3);assert.equal(back.day,101);assert(T.add(back,101,600));
 const old=T.load({day:108,active:71,start:109},105);
 assert.equal(old.start,106);assert.equal(old.active,71);assert(T.add(old,105,529));
}
{
 // Allow a last-second contest to resolve before the circuit ends.
 const p=T.load(),g=new T.Game(p,'guard',0,()=>.3),c=T.circuit();
 c.block=3;c.seconds=599.99;
 g.act(g.side<0?'crossL':'crossR');
 assert(!T.advance(c,g,.01));tick(g,2.25);assert(g.act('shoot'));assert(!T.advance(c,g,.01));
 tick(g,.4);assert(!T.advance(c,g,.01));tick(g,1.8);
 assert(T.advance(c,g,0));assert(c.done);assert.deepEqual(c.results,[[1,1]]);
}
{
 // The visible gold zone always permits a correctly directed crossover.
 for(const round of [0,6,14]){
  const p=T.load({skills:[0,0,400,0],boosts:[1,5,0],round}),g=live(p);
  assert(g.act(g.side<0?'passL':'passR'));tick(g,.5);
  g.posTime=g.period*(g.center+g.window-.0001);assert(g.act(g.side<0?'crossL':'crossR'));assert.equal(g.phase,'drive');
 }
 const p=T.load();
 for(let i=0;i<4;i++){
  const g=new T.Game(p,T.drill[i]);
  for(let n=1;n<T.rewards[i];n++)g.train(i,true);
  assert.equal(p.coins,i);g.train(i,true);assert.equal(p.coins,i+1);
 }
}
console.log('Clock correction, end-of-circuit defense, crossover window and practice credits OK.');
{
 // Check both starting hands, next-move previews and the fastest legal input.
 for(const side of [.1,.9]){
  const p=T.load({skills:[400,0,0,0]});
  const g=new T.Game(p,'handle',0,()=>side),h=g.handles;
  tick(g,9);assert.equal(g.reps,0);
  assert(!g.act('passL'));
  const seen=new Set();
  for(let i=0;i<80;i++){
   if(g.phase==='break'){assert(!g.act(h.key));tick(g,1.7)}
   const {move,key,next,nextSide}=h,hand=g.hand;
   seen.add(move);
   while(g.needle<.5-g.window)g.step(.005);
   assert(g.act(key));assert.equal(g.good,i+1);assert(!g.act(key));
   assert.equal(g.hand,move==='I'?hand:-hand);
   if(next){assert.equal(h.move,next);assert.equal(g.side,nextSide)}
   tick(g,.2);assert(Math.abs(g.dribbleHeight)<.001);
  }
  assert.equal(h.level,6);assert.equal(h.finished,10);assert.equal(h.best,8);
  assert.equal(seen.size,3);assert.equal(p.coins,2);
  tick(g,1.8);
  for(let i=0;i<8;i++){
   g.posTime=g.period/2;
   assert(g.act(h.key==='shoot'?'crossL':'shoot'));tick(g,.45);
  }
  assert.equal(h.score,0);assert.equal(h.level,5);assert.equal(g.combo,0);
  assert.equal(p.coins,2);assert.equal(g.good,80);
 }
 const g=new T.Game(T.load(),'handle',0,seed()),h=g.handles;
 g.posTime=g.period/2;assert(g.act(h.key));assert.equal(h.perfect,1);
 tick(g,20);assert.equal(g.reps,3);assert(h.waiting);
 const c=T.circuit();c.seconds=150;
 g.posTime=g.period/2;assert(g.act(h.key));assert(!T.advance(c,g,0));
 tick(g,.41);assert(T.advance(c,g,0));assert.equal(c.block,1);
 for(const offset of [0,.11]){
  const m=live(T.load());m.posTime=m.period*(.5+offset);
  assert(m.act(m.side<0?'crossL':'crossR'));assert.equal(m.throughLegs,offset===0);
  assert.equal(m.phase,'drive');assert.equal(m.range,1);
 }
 console.log('Handles: both hands, adaptive pace, gesture timing, idle, rewards, circuit and match variants OK.');
}
{
 const p=T.load({round:6,coins:12,played:8});
 assert(T.warmUp(p));assert(!T.warmUp(T.load(p)));
 assert.deepEqual(p.skills,[16,0,4,0]);assert.equal(p.coins,12);assert.equal(p.round,6);
 const rookie=T.load(),trained=T.load();
 T.drill.forEach((mode,i)=>{
  const g=new T.Game(trained,mode);
  g.train(i,false);assert.equal(trained.skills[i],0);
  for(let n=0;n<34;n++)g.train(i,true);
  assert.equal(trained.skills[i],102);assert.equal(trained.practice[i],34);
  assert.equal(T.level(trained,i),5);
 });
 for(let i=0;i<T.total;i++){
  const fresh=new T.Game(T.load({...rookie,round:i}));
  const expert=new T.Game(T.load({...trained,round:i}));
  assert(fresh.width<expert.width&&fresh.defenseWindow<expert.defenseWindow);
  assert(fresh.crossWindow<expert.crossWindow);
  for(const g of [fresh,expert]){
   tick(g,.9);
   g.posTime=(g.center+.04)*g.period;assert(g.act('shoot'));assert.equal(g.flight.ok,g===expert);
   g.newPoss(1,'check');tick(g,.9);assert(!g.showLane);
   const side=g.side<0?'crossL':'crossR';
   assert(!g.act(side));tick(g,g.delay*.5);assert(g.showLane);assert(g.act(side));
   g.posTime=g.delay-.18;g.cool=0;assert(g.act('shoot'));tick(g,.2);
   assert.equal(g.feedback,g===expert?'contest':'beaten');
   g.newPoss(0,'check');assert(g.center>=g.width&&g.center+g.width<=1);
  }
 }
 console.log('One-time driveway reward, drill growth, release and defensive windows in all rounds OK.');
}
{
 const p=T.load(null,102);
 const g=new T.Game(p,'shoot',0,seed());tick(g,.9);
 assert(g.touchShot);g.charge=g.posTime;assert.equal(g.needle,0);
 tick(g,g.chargeTime/2);assert(g.act('shoot'));assert(g.flight.ok);
 const d=new T.Game(p,'guard',0,seed());tick(d,.9);
 assert(d.act('shoot'));assert(!d.act('shoot'));tick(d,.70);assert(d.act('shoot'));
}
