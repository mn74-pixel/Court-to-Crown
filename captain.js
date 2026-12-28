/* Courtside. A self-contained exhibition on the World Tour clock and ball physics. */
(function(host){
'use strict';
const T=host.Tour, clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const build=(id,name,no,role,finish,shoot,guard,glass)=>({
 id,name,no,role,finish,shoot,guard,glass,energy:100,pts:0,made:0,fg:0,ast:0,reb:0,to:0,seconds:0
});
function squad(name,number){
 const n=[4,8,11,23].filter(k=>k!==+number);
 return [
  build(0,name,+number,0,81,76,80,56),
  build(1,'Vega',n[0],1,66,95,58,50),
  build(2,'Milo',n[1],2,95,49,71,97),
  build(3,'Sol',n[2],3,73,71,96,79),
  build(4,'Rio',9,0,80,75,77,57),
  build(5,'Kai',12,1,69,92,60,55),
  build(6,'Max',15,2,91,54,76,96),
  build(7,'Teo',22,3,76,70,95,78)
 ];
}
class Exhibition extends T.Game{
 constructor(name,number,rng=Math.random){
  super(T.load(), 'match', 7,rng);
  this.exhibition=true;
  this.people=squad(name,number);
  this.order=[[0,1,2,3],[4,5,6,7]];
  this.tactic=0;this.next=null;this.swaps=[];this.run=[0,0];this.bestRun=[0,0];
  this.notice=null;this.noticeUntil=0;this.action=null;this.speed=1;
  this.checkLength=1.6;
 }
 get active(){return this.order.flatMap(a=>a.slice(0,3))}
 at(side,slot){return this.people[this.order[side][slot]]}
 get owner(){return this.at(this.attack,this.shooter)}
 swap(side,k){
  const row=this.order[side];
  const change={out:row[k],into:row[3],side,at:this.elapsed};
  [row[k],row[3]]=[row[3],row[k]];
  this.swaps.push(change);
  if(!side)this.next=null;
 }
 request(k){
  if(this.done||!Number.isInteger(k)||k<0||k>2)return false;
  this.next=this.next===k?null:k;
  return true;
 }
 call(k){
  if(!this.done&&[0,1,2].includes(k))this.tactic=k;
 }
 announce(kind,data,duration=1.65){
  this.notice={kind,data};this.noticeUntil=this.elapsed+duration;
 }
 check(){
  // Changes are applied only before the check ball, never on a make or a live rebound.
  const before=this.swaps.length;
  if(this.next!==null)this.swap(0,this.next);
  const energy=k=>this.at(1,k).energy;
  const tired=[0,1,2].sort((a,b)=>energy(a)-energy(b))[0];
  if(energy(tired)<76&&energy(3)>energy(tired)+12)this.swap(1,tired);
  if(this.swaps.length!==before)this.announce('change',this.swaps[before],2.65);

  this.phaseTo('live');
 }
 step(dt){
  if(this.done)return;
  if(this.phase==='check'){
   this.elapsed+=dt;this.time+=dt;this.flash-=dt;
   if(this.time>=this.checkLength)this.check();
   return;
  }
  if(this.phase==='tip'){
   this.elapsed+=dt;this.time+=dt;
   if(!this.ot)this.clock=Math.max(0,this.clock-dt);
   if(!this.ot&&!this.clock){this.finishClock();this.action=null;return}
   if(this.time>=this.tip.duration){
    this.newPoss(this.tip.side,'check');this.action=null;this.handAt=null;this.throughLegs=false;
    this.announce('out',null,1.2);
   }
   return;
  }
  if(this.phase!=='lost'){
   for(const row of this.order)for(let k=0;k<4;k++){
    const a=this.people[row[k]];
    if(k<3)a.seconds+=dt;
    a.energy=clamp(a.energy+dt*(k===3?.67:a===this.owner?-.39:-.235),12,100);
   }
  }
  const seq=this.sequence;
  super.step(dt);
  if(seq!==this.sequence){
   this.action=null;this.throughLegs=false;this.handAt=null;
   this.checkLength=1.25;
  }
 }
 turnover(msg){
  this.owner.to++;super.turnover(msg);
  if(msg==='out')this.stolen=false;
  this.announce(msg,this.owner,1.9);
 }
 choose(){
  const side=this.attack;
  const style=side?(this.score[0]-this.score[1]>=4?2:0):this.tactic;
  const two=this.how!=='board'&&this.rng()<(style===1?.13:style===2?.86:.47);
  const value=k=>{
   const a=this.at(side,k),b=this.at(1-side,k);
   return (two?a.shoot:a.finish)+a.energy*.24-b.guard*.26+this.rng()*32;
  };
  const quality=[0,1,2].map(value);
  let target=this.how==='board'?0:quality.indexOf(Math.max(...quality));
  if(!target&&this.how!=='board'&&this.rng()<.24)target=this.rng()<.5?1:2;
  this.action={two,target,style,passer:null,wait:.72+this.rng()*.75};
  this.side=target===1?-1:target===2?1:this.side;
 }
 autoPlay(){
  if(!this.action)this.choose();
  const a=this.action,s=this.attack;
  if(this.posTime<a.wait)return;
  if(a.target!==this.shooter){
   const from=this.shooter,to=a.target;
   a.passer=this.owner;
   const risk=.094+(100-a.passer.energy)*.001+(a.style===2?.02:0);
   if(this.rng()<risk){
    this.turnover(this.rng()<.62?'out':'steal');return;
   }
   this.lastPass={from,to,ok:true,correct:true};
   this.phaseTo('pass');a.wait=.56+this.rng()*.7;
   return;
  }
  const b=this.at(1-s,this.shooter),p=this.owner;
  if(!a.two&&!this.drive){
   if(this.rng()<.051+(b.guard-55)*.0014){this.turnover(this.rng()<.57?'out':'steal');return}
   this.drive=this.side;this.hand=this.side;this.oldHand=-this.side;this.handAt=this.elapsed;
   this.throughLegs=this.rng()<.33;
   this.pos[this.shooter]=[this.side*1.35,2.4+this.rng()*.95];
   this.assist=false;this.open=0;this.phaseTo('drive');a.wait=.52+this.rng()*.52;
   return;
  }
  if(!a.set){
   a.set=true;
   this.open=+(this.assist&&this.rng()<.58);
   if(!this.open)this.jump=this.posTime;
   a.wait=this.posTime+.16;
   return;
  }
  const long=this.range===2;
  const skill=long?p.shoot:p.finish;
  const rate=(long?.347:.628)+(skill-76)*.0053-(b.guard-76)*.0034
   +this.open*.063-(100-p.energy)*.0023+(100-b.energy)*.0011;
  const ok=this.rng()<clamp(rate,.13,.86);
  this.release(ok,ok&&this.rng()<.53,this.side);
 }
 release(ok,clean,dir){
  this.owner.fg++;
  super.release(ok,clean,dir);
 }
 scoreBall(){
  if(this.flight.scored)return;
  super.scoreBall();
  const a=this.owner;
  if(this.flight.ok){
   a.pts+=this.flight.points;a.made++;
   if(this.assist&&this.action?.passer)this.action.passer.ast++;
   this.run[this.attack]+=this.flight.points;this.run[1-this.attack]=0;
   this.bestRun[this.attack]=Math.max(this.bestRun[this.attack],this.run[this.attack]);
  }
  this.announce(this.flight.ok?'made':'miss',{player:a,pts:this.flight.points},1.7);
 }
 endFlight(){
  if(this.flight.ok||(!this.ot&&this.clock<=0)){super.endFlight();return}
  const drop=this.flight.path?.drop;
  const out=drop&&(drop.z< -1.6||drop.z>12.8||Math.abs(drop.x)>7.5);
  if(out){
   this.newPoss(1-this.attack,'check');this.announce('out',null,1.2);return;
  }
  // The two teams can knock the loose rebound over the baseline.
  // This chance depends on the carom, never on a substitution request.
  if(drop&&this.rng()<(drop.z<1?.39:.20)){
   const sign=drop.x<0?-1:1;
   this.tip={side:this.rng()<.54?1-this.attack:this.attack,
    from:drop,to:{x:sign*(2.5+this.rng()*2.5),y:host.BallSim.BALL,z:-1.73},
    duration:.62+Math.max(0,drop.z)*.06};
   this.phaseTo('tip');this.notice=null;return;
  }
  const weight=p=>p.glass*(.6+.004*p.energy);
  const w=this.active.map((id,i)=>{
   const attacking=(id>>2)===this.attack;
   const [x,z]=this.pos[i%3];
   const dist=drop?Math.hypot(drop.x-x,drop.z-(z-(attacking?0:1.2))):0;
   return weight(this.people[id])*(attacking?.42:1)/(1+.085*dist*dist);
  });
  let roll=this.rng()*w.reduce((a,b)=>a+b,0),index=w.findIndex(n=>(roll-=n)<=0);
  if(index<0)index=5;
  const side=Math.floor(index/3),slot=index%3,keep=side===this.attack;
  const rebounder=this.at(side,slot);
  rebounder.reb++;this.stats[side].reb++;
  // Rebounder takes the putback or starts the outlet.
  const row=this.order[side],j=keep?0:1;
  [row[slot],row[j]]=[row[j],row[slot]];
  if(side===0&&this.next!==null){
   if(this.next===slot)this.next=j;else if(this.next===j)this.next=slot;
  }
  this.newPoss(side,keep?'board':'clear');this.announce(keep?'oreb':'dreb',rebounder,1.4);
 }
}
host.Courtside={Exhibition,squad};
})(typeof window==='undefined'?globalThis:window);
