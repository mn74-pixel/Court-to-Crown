'use strict';
const assert=require('node:assert/strict');
require('../tour.js');require('../ball.js');require('../league.js');require('../career-data.js');require('../movement.js');
const L=Spotlight, A=assert;
for(let bits=0;bits<512;bits++){
 let p=Tour.load();
 for(let j=0;j<3;j++){
  for(let i=0;i<3;i++){
   const k=(bits>>(i*3+j))&1,s=p.spotlight;
   A(L.choose(s,i,k,j));A(!L.choose(s,i,k,j));A(!L.claim(p,i));
   const x=L.offer(s,i,k);
   A(x.n>0);
   L.progress(p,x.metric,x.n);
   const coins=p.coins;A(L.claim(p,i));A(!L.claim(p,i));A.equal(p.coins,coins+x.pay);
   A(p.journey.rep.every(v=>v>=0&&v<=100));
   p=Tour.load(JSON.parse(JSON.stringify(p)));
  }
 }
 for(let i=0;i<3;i++){
  A(!L.choose(p.spotlight,i,0,3));
  A(L.wear(p,i+4));A(L.wear(p,i+8));
  const n=p.coins;A(L.wear(p,i+8));A.equal(n,p.coins);
 }
 A.equal(p.spotlight.ball,6);
}
const p=Tour.load(),s=p.spotlight;
A(!L.wear(p,1));A(!L.wear(p,7.5));A(!L.wear(p,17));
A(L.choose(s,0,0,0));A(L.choose(s,2,1,0));
const g=new Tour.Game(p,'shoot',0);
for(let i=0;i<4;i++){g.release(true,true,1,0);g.scoreBall();g.scoreBall()}
A.equal(s.paths[0].value,4);A.equal(s.shot.length,25);A(s.shot[1]>20&&s.shot[1]<85);
A.deepEqual(Tour.load(p).spotlight,s);A(L.claim(p,0));A(L.wear(p,1));A.equal(p.coins,0);
for(let i=0;i<10;i++)Tour.physicalRep(p,1,1,4);
A.equal(s.paths[2].value,1);A(L.claim(p,2));
A(L.choose(s,0,0,1));
const m=new Tour.Game(p,'match',0);m.done=true;m.score=[2,7];m.stats[0].two=1;m.stats[0].made=1;
m.network=true;Tour.settle(p,m);A.equal(s.paths[0].value,0);
m.network=false;Tour.settle(p,m);A.equal(s.paths[0].value,1);A(L.claim(p,0));
const data=CareerData.pack({name:'Ghost',av:[2,0,0,0,1,10],ex:[0,0,0]},p,null,false);
A.deepEqual(data.world.spotlight,s);
const bad=L.load({paths:[{log:[9],k:-3,value:999}],owned:Array(11).fill(true),ball:4,trim:-1,shot:['x']});
A.equal(bad.ball,0);A.equal(bad.trim,7);A.equal(bad.shot,null);
const out={set(x,y,z){Object.assign(this,{x,y,z})}};
for(const length of [0,1,4,8,13])for(const d of [.28,.38,.55,.72])for(const y of [1,1.4,1.9]){
 const a=BallSim.bouncePass({x:0,y,z:1},{x:length,y:1.55,z:1},d);
 const t=a.impact,h=.00001;
 const lo=a.at(out,t-h).x,mid=a.at(out,t).x,hi=a.at(out,t+h).x;
 A(hi-mid<=mid-lo+1e-8);A(Math.abs(a.at(out,d).x-length)<1e-8);
 A(Math.abs(out.y-1.55)<1e-8);A.equal(a.at(out,t).y,BallSim.BALL);
 A(a.angle(t+h)-a.angle(t)>=a.angle(t)-a.angle(t-h)-1e-9);
 const v=(a.at(out,t-h).y-BallSim.BALL)/h;
 A(Math.abs((a.at(out,t+h).y-BallSim.BALL)/h/v-BallSim.floorReturn(v))<.001);
}
const j=new Movement.Counter(3);
j.phase='down';j.start=0;
j.step(100,{high:true});j.step(150,null);j.step(200,{wide:true});A.equal(j.openHands,-Infinity);
console.log('512 story combinations, purchases, practice, shot chart, account save, signal loss and 60 bounce passes OK');
for(const [i,e] of L.events.entries())for(let k=0;k<2;k++){
 const p=Tour.load();A(!L.enter(p.spotlight,i,k));
 for(const j of e.pair)p.spotlight.paths[j].log=[0];
 A(L.enter(p.spotlight,i,k));
 const q=Tour.load(p);
 A.deepEqual(q.spotlight.ticket,[i,k]);
 const g=new Tour.Game(q,'match',0);g.done=true;g.score=[0,7];Tour.settle(q,g);
 A(!g.special.won);A(q.spotlight.ticket);
 const win=new Tour.Game(q,'match',0);win.done=true;win.score=[8,6];
 Object.assign(win.stats[0],{made:6,fg:10,two:2,ast:3,reb:3,to:0});
 Tour.settle(q,win);A(win.special.won);A.equal(q.coins,39);A.equal(q.spotlight.ticket,null);
 A.equal(Tour.load(q).spotlight.medals[i],k);
 A(!L.enter(q.spotlight,i,1-k));
}
