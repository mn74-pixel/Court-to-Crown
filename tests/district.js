'use strict';
const A=require('node:assert/strict');
require('../tour.js');require('../ball.js');require('../career-data.js');require('../movement.js');
const D=District;
const legacy=Tour.load({kicks:2,closet:[true,false,true],coins:37});
A.equal(legacy.district.gear[0],2);A.equal(legacy.coins,37);
A(!D.buy(legacy,5));A(!D.buy(legacy,-1));A(!D.buy(legacy,'5'));
for(const [i,[,category,price]] of D.items.entries()){
 const p=Tour.load({coins:price});
 A(D.buy(p,i));A.equal(p.coins,0);
 const snapshot=JSON.stringify(p);
 A.equal(D.buy(p,i),category!==1);A.equal(JSON.stringify(p),snapshot);
 A.deepEqual(Tour.load(p).district,p.district);
 if(category===0)A.deepEqual([Tour.shoes[i].price,p.kicks],[price,i]);
 if(category===1){
  const n=D.targets[i-6],skill=D.drills[i-6],g=new Tour.Game(p,Tour.drill[skill]);
  g.train(skill,false);
  for(let j=1;j<n;j++)g.train(skill,true);
  A.equal(p.district.reps,n-1);
  A(!D.buy(p,7));g.train(skill,true);g.train(skill,true);
  A.equal(p.district.mix,-1);A.equal(g.mixBonus,7);
  D.record(p,g);D.record(p,g);A.equal(p.district.sets.length,1);
 }
}
for(let mask=0;mask<64;mask++){
 const p=Tour.load({coins:100});D.buy(p,18+mask%3);
 A(!D.answer(p,0,1));
 for(let k=0;k<6;k++){
  const m=new Tour.Game(p);m.stats[0].two=m.stats[0].ast=m.stats[0].made=m.stats[0].fg=2;
  m.done=true;m.score=[21,16];Tour.settle(p,m);
  const c=p.coins;Tour.settle(p,m);A.equal(c,p.coins);
  A.equal(m.royalty,3);A.equal(m.agentBonus,k?2:undefined);
  A.equal(D.pending(p.district),k);
  A(D.answer(p,k,mask>>k&1));A(!D.answer(p,k,1));A.equal(D.pending(p.district),-1);
  A(p.journey.rep.every(v=>v>=0&&v<=100));
 }
 A.deepEqual(Tour.load(p).district,p.district);
}
const p=Tour.load(),g=new Tour.Game(p);
for(let i=0;i<6;i++)D.scout(g,'shoot');
A.equal(g.cover45,-1);g.newPoss(0,'check');A.equal(g.cover45,0);
const w=g.width;g.cover45=-1;A(Math.abs(g.width-w-.003)<1e-8);
for(const key of ['network','exhibition']){
 const game=new Tour.Game(p);game[key]=true;
 game.done=true;D.scout(game,'passR');Tour.settle(p,game);
 A.equal(game.reads45,undefined);A.equal(p.district.games,0);
}
const bad=Tour.load({district:{mix:12,history:['x'],gear:[5,9,20,13,16,19],shots:[[],null],face:'PRIVATE'}});
A.deepEqual(bad.district.gear,[0,-1,-1,-1,-1,-1]);A.equal(bad.district.mix,-1);
A(!JSON.stringify(bad).includes('PRIVATE'));
const clock=new Movement.Counter(4);
for(const t of [0,250,500,500,NaN,750,1000])A.equal(clock.step(t,{hold:true}).count,0);
A.equal(clock.step(1250,{hold:true}).count,1);
