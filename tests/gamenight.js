'use strict';
const A=require('node:assert/strict');
require('../tour.js');require('../ball.js');require('../career-data.js');
const N=GameNight;
const old=Tour.load({coins:16,records:[[0,21,17,14,20]]});
A.deepEqual(old.night,{best:[],last:[],film:null});
A.equal(old.coins,16);A.equal(old.records.length,1);
for(let mask=0;mask<4096;mask++){
 const r=Array.from({length:12},(_,i)=>(mask>>i)&1);
 const score=r.slice(0,6).filter(Boolean).length+2*r.slice(6).filter(Boolean).length;
 A.equal(N.points(r),score);A.deepEqual(N.load({last:r}).best,r);
}
const p=Tour.load();
const train=(hits,count)=>{
 const g=new Tour.Game(p,'shoot');
 A(N.start(g));let width;
 for(let j=0;j<count;j++){
  if(j===0)width=g.width;if(j===6)A(g.width<width);
  g.release(hits,true,1,0);g.scoreBall();g.scoreBall();g.endFlight();
 }
 A.equal(g.rack.length,count);A.equal(g.reps,count);
 if(count===12)A(!g.act('shoot'));
 N.finish(p,g);return g;
};
train(true,10);A.deepEqual(p.night.best,[]);
A(train(true,12).record46);A(!train(false,12).record46);
A.equal(N.points(p.night.best),18);A.equal(N.points(p.night.last),0);
let seed=123;
const rand=()=>((seed=seed*48271%2147483647)/2147483647);
for(let i=0;i<30;i++){
 const player=Tour.load({round:i}),g=new Tour.Game(player,'match',i,rand);
 A(!N.start(g));
 for(let step=0;step<50000&&!g.done;step++){
  if(!g.attack&&g.phase==='live'){
   if(!g.drive&&!g.assist&&rand()<.012)g.act(g.side>0?'passR':'passL');
   else if(g.dist<g.width*.7||g.posTime>1.3)g.act('shoot');
  }else if(g.attack&&g.showLane&&!g.read)g.act(g.side>0?'crossR':'crossL');
  g.step(.02);
 }
 A(g.done);Tour.settle(player,g);
 const film=player.night.film,book=N.read(film.rows);
 A.deepEqual(book.score,g.score);
 A.deepEqual(book.stats,g.stats.map(t=>[t.made,t.fg]));
 A.equal(book.shots[book.turn].side,+(g.score[1]>g.score[0]));
 A.deepEqual(Tour.load(player).night,player.night);
}
const moves=[[100,0,0,420,1,1,0],[90,1,0,420,1,1,0],[80,1,0,420,1,1,0],[601,0,0,765,2,1,1]];
const b=N.read(moves);A.equal(b.changes,2);A.equal(b.turn,3);A.deepEqual(b.peak,[2,2]);
for(const flag of ['network','studio','exhibition']){
 const g=new Tour.Game(p);g[flag]=true;g.done=true;N.log(g,{points:1,ok:true});N.finish(p,g);
 A(!g.tape46);A(!p.night.film);
}
for(const bad of [null,{},[],[null],[[0,0,0,0,2,0,'x']],Array(301).fill(moves[0])]){
 A.equal(N.load({film:{round:2,rows:bad}}).film,null);
}

// A tie followed by the same team retaking the lead is a new decisive basket.
const tied=N.read([moves[0],moves[1],moves[0]]);
A.equal(tied.turn,2);A.equal(tied.changes,0);
