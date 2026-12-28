// League games with lost connections: 1, 2 and 3 players per side, fixed cases and random ones against a slow reference.
'use strict';
const assert=require('node:assert/strict');
const {Room}=require('../server/live.cjs');
const who=i=>({lead:{marks:[10,10,10],win:true},name:'Test'+i,av:[2,0,0,0,1,7],levels:[5,5,5,5]});
const failures=[];
const check=(name,fn)=>{try{fn();console.log('OK   '+name)}catch(e){failures.push(name);console.error('FAIL '+name+': '+e.message.split('\n')[0])}};
const ids=size=>[0,3].flatMap(o=>Array.from({length:size},(_,i)=>o+i));
function game(size){
 const r=new Room(size,0);
 for(const id of ids(size))r.join({...who(id),team:Math.floor(id/3)},0);
 r.fixture={left_title:'A',right_title:'B'};
 for(const id of ids(size))r.command(id,{op:'ready',value:true},0);
 assert.equal(r.phase,'live');r.game.score=[5,0];r.game.step=()=>{};
 return r;
}
// `away` lists [from,to] in ms for each seat. Players without a list reply every `poll` ms.
function run(size,away,{limit=120000,step=20,poll=step,order=ids(size)}={}){
 const r=game(size);let now=0,frozen=0,worst=0;
 for(;r.phase==='live'&&now<limit;now+=step){
  for(const id of order)if(away[id]?!away[id].some(([a,b])=>now>a&&now<b):now%poll===0)r.command(id,{op:'poll'},now);
  r.tick(now,.02);
  frozen=r.hold?frozen+step:0;worst=Math.max(worst,frozen);
 }
 return {r,now,worst,reason:r.phase==='live'?'live':r.reason,score:r.game.score.join(':')};
}
const repeat=(off,on,n,start=1000)=>Array.from({length:n},(_,i)=>[start+i*(off+on),start+i*(off+on)+off]);

check('breaks add up exactly, in any order of replies',()=>{
 for(const order of [[0,3],[3,0]])for(const poll of [20,60,100]){
  const long=run(1,{3:repeat(9020,1000,5)},{order,poll});
  assert.equal(long.reason,'forfeit','5 x 9.02 s, poll '+poll);assert.equal(long.score,'7:0');
  const short=run(1,{3:repeat(8900,1000,5)},{order,poll});
  assert.equal(short.reason,'live','5 x 8.9 s, poll '+poll);
 }
});
check('the limit also counts for a player who has just returned',()=>{
 // Four breaks of 10 s and one of 5.1 s. The last one ends right after the limit is crossed.
 const x=run(1,{3:[...repeat(10000,1000,4),[45000,50100]]},{poll:100});
 assert.equal(x.reason,'forfeit');assert(x.now<51000,'ended at '+x.now);
});
check('one side down with changing players cannot freeze the game',()=>{
 for(const size of [2,3]){
  // One Blue player is gone. Two Orange players lose the connection by turns.
  const x=run(size,{0:[[1000,1e9]],3:repeat(11000,1000,60,0),4:repeat(11000,1000,60,6000)},{limit:650000});
  assert.equal(x.reason,'timeout','size '+size);assert(x.now<30000,'ended at '+x.now);
  // The same with short moments when Orange is complete.
  const y=run(size,{0:[[1000,1e9]],3:repeat(11000,11400,60,0),4:repeat(11000,11400,60,11200)},{limit:650000});
  assert.notEqual(y.reason,'live');assert(y.now<50000,'ended at '+y.now);
  // Two Blue players by turns, Orange complete.
  const z=run(size,{0:repeat(11000,1000,60,0),1:repeat(11000,1000,60,6000)},{limit:650000});
  assert.equal(z.reason,'forfeit');assert.equal(z.score,'0:7');assert(z.now<25000,'ended at '+z.now);
 }
});
check('a player who dropped out can still read the result',()=>{
 const x=run(1,{3:[[1000,1e9]]});
 assert.equal(x.reason,'forfeit');assert(x.now<22000);
 x.r.tick(x.now+20,.02);x.r.tick(x.now+120000,.02);assert(x.r.seats[3],'result kept for two minutes after the end');
 x.r.command(3,{op:'poll'},x.now+120000);assert.equal(x.r.state(3).reason,'forfeit');
 x.r.tick(x.now+300000,.02);assert(!x.r.seats[3]);
});

// Plays exact reply times. `ticks` gives the moments when the server looks at the room.
// `end` closes the game at one moment: {at} by the score, {at,id} when that player leaves.
function replay(size,replies,ticks,order=ids(size),end){
 const r=game(size),at=Object.fromEntries(order.map(id=>[id,0]));
 if(end){
  replies=Object.fromEntries(order.map(id=>[id,replies[id].filter(t=>t<=end.at)]));
  ticks=[...ticks.filter(t=>t<end.at),end.at];
 }
 for(const now of ticks){
  if(end&&now===end.at&&end.id==null)r.game.step=()=>{r.game.done=true};
  // Replies since the last look, in time order.
  for(;;){
   let next=null;
   for(const id of order)if(replies[id][at[id]]<=now&&(next===null||replies[id][at[id]]<replies[next][at[next]]))next=id;
   if(next===null)break;
   r.command(next,{op:'poll'},replies[next][at[next]++]);
   if(r.phase!=='live')break;
  }
  if(end&&now===end.at&&end.id!=null&&r.phase==='live')r.command(end.id,{op:'leave'},now);
  r.tick(now,.02);
  if(r.phase!=='live')return {reason:r.reason,score:r.game.score.join(':'),now};
 }
 return {reason:'live',score:'',now:ticks.at(-1)};
}
const every=(step,from,limit)=>Array.from({length:Math.floor((limit-from)/step)},(_,i)=>from+i*step);
// Replies every 50 ms outside the breaks. A break starts and ends with a reply.
const answers=(list,limit)=>every(50,0,limit).filter(t=>!list.some(([a,b])=>t>a&&t<b)).concat(list.flat()).sort((a,b)=>a-b);
const verdict=x=>x.reason+' '+x.score;
check('the moment of a server check does not change the result',()=>{
 for(const size of [2,3]){
  const replies=Object.fromEntries(ids(size).map(id=>[id,answers([],60000)]));
  replies[0]=answers([[0,19000]],60000);replies[1]=answers([[18000,22020]],60000);
  for(let shift=0;shift<20;shift++)assert.equal(verdict(replay(size,replies,every(20,shift,60000))),'forfeit 0:7','size '+size+', shift '+shift);
 }
});
check('a rival who was back for two seconds only does not win',()=>{
 for(const [gone,flaky] of [[0,3],[3,0]]){
  const replies={[gone]:[0],[flaky]:answers([[0,18000],[20000,1e6]],60000).filter(t=>t<=20000)};
  for(const step of [10,20,37,250])assert.equal(replay(1,replies,every(step,0,60000)).reason,'timeout','step '+step);
 }
});
check('a rule broken before the final whistle decides, not the score',()=>{
 for(const size of [1,2,3])for(const [leader,rival,score] of [[0,3,'0:7'],[3,0,'7:0']])for(const step of [20,50]){
  const r=game(size);r.game.score=leader?[0,5]:[5,0];r.game.clock=4.48;
  r.game.step=dt=>{if((r.game.clock-=dt)<=0)r.game.done=true};
  let now=0;
  for(;r.phase==='live'&&now<60000;now+=step){
   for(const id of ids(size))if(!(id===leader&&now>0&&now<21000||id===rival&&now>19000&&now<22000))r.command(id,{op:'poll'},now);
   r.tick(now,step/1000);
  }
  assert.equal(r.reason+' '+r.game.score.join(':'),'forfeit '+score,'size '+size+', leader '+leader);
 }
});
check('a rule broken before somebody leaves decides, not the exit',()=>{
 for(const size of [1,2,3])for(const [gone,other,first,second] of [[0,3,'0:7','7:0'],[3,0,'7:0','0:7']]){
  const at=(quiet,exit,back)=>{
   const replies=Object.fromEntries(ids(size).map(id=>[id,answers([],60000)]));
   replies[gone]=[0];replies[other]=answers([[quiet,back??1e6]],60000).filter(t=>t<=quiet||back&&t>=back);
   return verdict(replay(size,replies,every(20,0,60000),ids(size),{at:exit,id:other}));
  };
  assert.equal(at(19000,20500),'forfeit '+first,'size '+size+': the limit came first');
  assert.equal(at(19000,19900),'forfeit '+second,'size '+size+': the exit came first');
  // Both sides were away for over 20 seconds before the exit. Nobody wins, the game can be played again.
  if(size===1)assert.equal(at(3000,23500),'timeout 5:0');
 }
});
check('a break cut short by the end of the game counts only up to that moment',()=>{
 // 44 s of breaks and 3 s of silence at the end. The player never comes back.
 const replies={0:answers([[1000,12000],[13000,24000],[25000,36000],[37000,48000]],60000).filter(t=>t<=50000),3:answers([],60000)};
 assert.equal(replay(1,replies,every(20,0,60000),ids(1),{at:53000}).reason,'score');
 assert.equal(verdict(replay(1,replies,every(20,0,60000))),'forfeit 0:7');
});
check('a game that became void before the final whistle stays void',()=>{
 // One side is away for 40.5 s. The rival was there for only 3.5 s of the first 40 and is silent again when the game ends.
 for(const [gone,flaky] of [[0,3],[3,0]]){
  const replies={[gone]:answers([[0,40500]],60000),[flaky]:answers([[0,36500],[39000,1e6]],60000).filter(t=>t<=39000)};
  for(const end of [{at:41000},{at:41000,id:gone},{at:41000,id:flaky}])assert.equal(verdict(replay(1,replies,every(20,0,60000),ids(1),end)),'timeout 5:0');
 }
});
check('a rule broken before the ten minute limit decides',()=>{
 const replies={0:answers([],579500),3:answers([[598000,1e6]],700000).filter(t=>t<=598000)};
 assert.equal(verdict(replay(1,replies,every(20,0,640000))),'forfeit 0:7');
});
check('an old lobby does not cut a running game',()=>{
 const r=game(1);r.created=-3599000;
 for(let now=0;now<5000;now+=20){for(const id of ids(1))r.command(id,{op:'poll'},now);assert(r.tick(now,.02),'room closed at '+now)}
});
// A slow and separate reading of the README rules, one millisecond at a time.
function reference(size,replies,limit,end){
 if(end){replies=Object.fromEntries(Object.entries(replies).map(([id,v])=>[id,[...v.filter(t=>t<end.at),end.at]]));limit=end.at}
 const seats=ids(size).map(id=>{
  const down=new Uint8Array(limit),list=replies[id];
  list.forEach((from,i)=>{const to=list[i+1]??1e9;if(to-from>4000)down.fill(1+i%250,from,Math.min(limit,to))});
  return {side:id<3?0:1,down,total:0};
 });
 const run=[0,0],alone=[0,0];
 for(let t=0;t<limit;t++){
  const down=[0,0],same=[0,0];
  for(const s of seats)if(s.down[t]){down[s.side]=1;if(s.down[t]===s.down[t-1])same[s.side]=1}
  const lost=[false,false];
  for(const k of [0,1]){
   if(!same[k])run[k]=alone[k]=0;
   if(!down[k])continue;
   run[k]++;if(!down[1-k])alone[k]++;
   lost[k]=run[k]>20000&&alone[k]>4000;
  }
  for(const s of seats)if(s.down[t]&&!down[1-s.side]&&++s.total>45000)lost[s.side]=true;
  if(lost[0]!==lost[1])return {t,reason:'forfeit',score:lost[0]?'0:7':'7:0'};
  if(lost[0]||run[0]>20000&&run[1]>20000||run[0]>40000||run[1]>40000)return {t,reason:'timeout',score:'5:0'};
 }
 if(end)return {t:limit,...end.id==null?{reason:'score',score:'5:0'}:{reason:'forfeit',score:end.id<3?'0:7':'7:0'}};
 return {t:limit,reason:'live',score:''};
}
check('random dropouts follow the rules, whatever the side, order or moment',()=>{
 let seed=37;const random=()=>(seed=(seed*1103515245+12345)%2147483648)/2147483648,pick=a=>a[Math.floor(random()*a.length)];
 const seen={},limit=110000;
 for(let n=0;n<300;n++){
  const size=1+n%3,away={},calm=n%5===0,busy=calm?.4:.3+random(),marks=[];
  for(const id of ids(size)){
   away[id]=[];
   if(random()<busy)for(let t=Math.floor(random()*12000);t<limit;){
    // Many breaks start near an earlier one and last about as long as a limit.
    if(marks.length&&random()<.4)t=Math.max(t,pick(marks)+Math.floor(random()*5000)-2500);
    const long=calm?500+Math.floor(random()*8000):Math.floor(random()<.5?pick([4000,18000,20000,40000])+random()*200-100:500+random()*15000);
    away[id].push([t,t+long]);marks.push(t,t+long);t+=long+(random()<.1?0:100+Math.floor(random()*(random()<.5?1500:15000)));
   }
  }
  // In every third case the whole network fails, for some a moment later.
  if(!calm&&(n%3===0||n%7===0)){
   const start=Math.floor(random()*40000),list=ids(size);
   for(const id of list){
    const a=start+Math.floor(random()*pick([200,4000,6000])),b=a+pick([12000,18000,21000,30000,45000])+Math.floor(random()*3000);
    away[id]=away[id].filter(([x,y])=>y<=a||x>=b).concat([[a,b]]).sort((x,y)=>x[0]-y[0]);
   }
  }
  const replies=Object.fromEntries(ids(size).map(id=>[id,answers(away[id],limit)]));
  const want=reference(size,replies,limit),looks=[every(20,0,limit),every(20,7,limit),every(100,33,limit),every(730,0,limit)];
  if(want.t>limit-6000&&want.reason!=='live')continue;
  seen[want.reason]=(seen[want.reason]||0)+1;
  for(const [i,ticks] of looks.entries()){
   const x=replay(size,replies,ticks,i%2?ids(size).reverse():ids(size));
   assert.equal(x.reason,want.reason,'case '+n+', look '+i);
   if(want.reason==='live')continue;
   assert.equal(x.score,want.score,'case '+n+', look '+i);
   assert(x.now>=want.t&&x.now<=want.t+5000,'case '+n+' at '+x.now+' instead of '+want.t);
  }
  const mirror=Object.fromEntries(Object.entries(replies).map(([id,v])=>[(+id+3)%6,v])),flip=replay(size,mirror,looks[0]);
  assert.equal(flip.reason,want.reason,'mirror, case '+n);
  if(want.reason==='forfeit')assert.equal(flip.score,want.score==='7:0'?'0:7':'7:0','mirror, case '+n);
 }
 console.log('     '+JSON.stringify(seen));
 assert(seen.forfeit>40&&seen.timeout>10&&seen.live>20);
});
check('random games that end by the score or by an exit follow the rules',()=>{
 let seed=+process.env.GC_SEED||38;const random=()=>(seed=(seed*1103515245+12345)%2147483648)/2147483648,pick=a=>a[Math.floor(random()*a.length)];
 const seen={},limit=90000;
 for(let n=0;n<(+process.env.GC_CASES||200);n++){
  const size=1+n%3,away={},marks=[];
  for(const id of ids(size)){
   away[id]=[];
   if(random()<.75)for(let t=Math.floor(random()*8000);t<limit;){
    if(marks.length&&random()<.5)t=Math.max(t,pick(marks)+Math.floor(random()*5000)-2500);
    const long=Math.floor(random()<.6?pick([3000,4000,11000,18000,20000,21000,40000])+random()*400-200:500+random()*12000);
    away[id].push([t,t+long]);marks.push(t,t+long);t+=long+100+Math.floor(random()*(random()<.5?1500:15000));
   }
  }
  const replies=Object.fromEntries(ids(size).map(id=>[id,answers(away[id],limit)]));
  // The end falls close to the moment when a limit runs out.
  const free=reference(size,replies,limit),near=free.reason==='live'?pick(marks.length?marks:[30000])+20000:free.t;
  const end={at:Math.max(1000,Math.min(limit-1,near+Math.floor(random()*5000)-1500))};
  if(n%2)end.id=pick(ids(size));
  // The score cannot end a game that waits for somebody.
  else if(ids(size).some(id=>end.at-replies[id].findLast(t=>t<=end.at)>4000))continue;
  const want=reference(size,replies,limit,end),kind=(end.id==null?'score':'exit')+(want.t<end.at?' too late: '+want.reason:' decides');
  seen[kind]=(seen[kind]||0)+1;
  for(const [i,ticks] of [every(20,0,limit),every(20,7,limit),every(100,33,limit),every(730,0,limit)].entries()){
   const x=replay(size,replies,ticks,i%2?ids(size).reverse():ids(size),end);
   assert.equal(verdict(x),want.reason+' '+(want.reason==='timeout'?'5:0':want.score),'case '+n+', look '+i+', '+kind);
  }
 }
 console.log('     '+JSON.stringify(seen));
 for(const kind of ['score decides','score too late: forfeit','exit decides','exit too late: forfeit','exit too late: timeout'])assert(seen[kind]>2,kind);
});
if(failures.length){console.error(failures.length+' failed');process.exitCode=1}
else console.log('League absence rules OK');
