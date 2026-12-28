'use strict';
const assert=require('node:assert/strict');
require('../tour.js');
require('../ball.js');
require('../driveway.js');
const {eligible,shot,project}=Driveway,profile=Tour.load();
assert(eligible(profile,false,false));
for(const changed of [{played:1},{active:1},{practice:[0,0,1,0]},{round:4},{cups:1},{skills:[1,0,0,0]}]){
 const p={...profile,...changed};
 assert(!eligible(p,false,false));
 assert(eligible(p,false,true));
 assert(!eligible(p,true,true));
}
assert(!eligible(profile,true,false));
const p={set(x,y,z){Object.assign(this,{x,y,z})}};
let shots=0,hits=0;
for(const width of [.16,.18,.22]){
 for(let step=0;step<=100;step++){
  const path=shot(step/100,width),made=Math.abs(step-50)<=Math.round(100*width);
  assert(path.aim);
  assert.equal(path.through!==null,made);
  if(made){
   path.at(path.through,p);
   const [x,y,r]=project(p);
   assert(Math.abs(x-472)<40&&Math.abs(y-464)<30&&r>40&&r<50);
   hits++;
  }
  for(let u=.1;u<1.2;u+=.01){
   path.at(u,p);
   const [x,y,r]=project(p);
   assert(y-r>70&&x-r>0&&x+r<941);
  }
  assert(path.ev.some(e=>e.kind==='floor'&&e.u<2.2));
  shots++;
 }
}
console.log(shots,'driveway shots,',hits,'baskets. Entry, projection and collision checks passed.');
{
 const D=Driveway,s=D.fresh();
 let reached=0;
 while(s.block<4){
  assert.deepEqual(D.restore(JSON.parse(JSON.stringify(s))),s);
  const move=D.nextMove(s);
  if(move!==null){
   assert(move===0||move===-s.hand);
   D.countMove(s,move,true);
  }else{
   const {width,side,center}=D.aim(s);
   assert(center>width&&center+width<1);
   for(const d of [-1.01,-1,0,1,1.01]){
    const path=D.shot(.5+d*width,width,side);
    assert.equal(path.through!==null,Math.abs(d)<=1);
   }
   D.countShot(s,true,true);
  }
  assert(++reached<50);
 }
 assert.deepEqual([s.shots,s.dribbles,s.made],[18,27,18]);
 assert.equal(D.restore(s),null);
 assert.equal(D.restore({...D.fresh(),hand:0}),null);
 assert.equal(D.restore({...D.fresh(),block:3,step:4}),null);
 const extra=D.fresh();
 for(let i=0;i<6;i++)D.countShot(extra,i<2,false);
 assert.equal(extra.block,0);assert(D.restore(extra));D.countShot(extra,true,false);
 assert.equal(extra.block,1);
 for(const side of [-1,1])for(const out of [side,-side]){
  for(const period of [775,930,1155]){
   const start=D.bounceAt(0,side,out,period),end=D.bounceAt(1,side,out,period);
   assert.equal(start.x,472+side*186);assert.equal(end.x,472+out*186);
   assert(Math.abs(start.y-end.y)<1e-6);
   const hit=D.bounceAt(.30,side,out,period);
   assert.equal(hit.y+hit.r,hit.ground);
   for(let j=0;j<=100;j++){
    const b=D.bounceAt(j/100,side,out,period);
    assert(b.y+b.r<=b.ground+1e-7&&b.x-b.r>0&&b.x+b.r<941);
   }
  }
 }
 for(const flip of [true,false]){
  assert.equal(D.marker(1,flip),D.marker(0,!flip));
  assert.equal(D.marker(.85,flip),.5);
 }
 console.log('Warm-up: 45 moves, missed targets, resumed progress, hand changes and pavement contact OK.');
}
{
 const D=Driveway;
 const legacy=Tour.load({driveway:true,skills:[16,0,4,0],round:8});
 assert.equal(Tour.homeLevel(legacy),2);
 assert.equal(Tour.homeLevel(Tour.load({driveway:false})),1);
 const first=D.fresh();delete first.level;assert.deepEqual(D.restore(first),D.fresh());
 assert.equal(D.restore({...first,level:7}),null);
 let profile=Tour.load({round:4,coins:7,active:33}),lastMs=Infinity,lastBeat=Infinity,lastMoves=0;
 for(let level=1;level<=Tour.homeMax;level++){
  assert.equal(Tour.homeLevel(profile),level);
  assert(!Tour.finishHome(profile,level+1));
  const s=D.fresh(level),goal=D.targetFor(level),a=D.aim(s);
  assert(a.width*a.speed<lastMs);lastMs=a.width*a.speed;
  const beat=D.tempo({...s,block:3},0,false);
  assert(beat.period*beat.width<lastBeat);lastBeat=beat.period*beat.width;
  const extra=D.fresh(level);
  for(let n=0;n<6;n++)D.countShot(extra,n<goal-1,false);
  assert.equal(extra.block,0);assert(D.restore(extra));
  D.countShot(extra,true,false);assert.equal(extra.block,1);
  while(s.block<4){
   assert.deepEqual(D.restore(s),s);
   const move=D.nextMove(s);
   if(move===null){
    const t=D.aim(s);assert(t.center-t.width>0&&t.center+t.width<1);
    D.countShot(s,true,true);
   }else D.countMove(s,move,true);
   assert(s.dribbles<100&&s.shots<=18);
  }
  assert(s.dribbles>lastMoves);lastMoves=s.dribbles;
  assert(Tour.finishHome(profile,level));
  profile=Tour.load(JSON.parse(JSON.stringify(profile)));
  assert(!Tour.finishHome(profile,level));
  console.log('Level',level,'goal',goal,'dribbles',s.dribbles,'opening window',Math.round(lastMs*2),'ms');
 }
 assert.deepEqual(profile.skills,[46,0,34,0]);assert.equal(profile.coins,7);
 assert.equal(profile.round,4);assert.equal(profile.active,33);
 assert.equal(Tour.homeLevel(profile),6);
 for(const calm of [true,false]){
  assert.equal(D.visitAt(-5,6200,calm),null);assert.equal(D.visitAt(6200,6200,calm),null);
  assert.deepEqual(D.visitAt(1150,6200,calm),D.visitAt(5050,6200,calm));
  assert.equal(D.visitAt(201,6200,calm).x===D.visitAt(3200,6200,calm).x,calm);
 }
}
