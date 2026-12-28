'use strict';
require('../ball.js');
require('../tour.js');
const {randomBytes,randomInt}=require('node:crypto');
const {judge,rules}=require('./absence.cjs');
const T=globalThis.Tour, alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const code=()=>Array.from({length:8},()=>alphabet[randomInt(alphabet.length)]).join('');
const check=(ok,message='invalid')=>{if(!ok)throw Error(message)};
const int=(x,max)=>Number.isInteger(x)&&x>=0&&x<=max;
const vector=(v,max)=>Array.isArray(v)&&v.length===max.length&&max.every((n,i)=>int(v[i],n));
const fresh=()=>({ready:false,vote:null});
const fields='score clock sc ot sequence phase time elapsed attack shooter side pos posTime hand handAt oldHand drive throughLegs lastPass jump read open how range center period window recipients order call deny'.split(' ');
// Reuse the solo clock, rebounds, pass animations and ball physics. Neither side has an AI turn.
class Live extends T.Game{
 constructor(players,size,captains){
  super(T.load(), 'match',0);
  this.buckets=Array(6).fill(0);
  this.network=true;this.players=players;this.size=size;this.clock=120;
  this.round=2;this.turns=captains.map(i=>i==null?0:i%3);this.serial=0;this.notice='';
  this.newPoss(randomInt(2),'check');this.time=-2.15;
 }
 newPoss(a,how){
  super.newPoss(a,this.size===1&&how==='clear'?'check':how);
  if(!this.players)return;
  this.plan='human';this.call=-1;this.deny=-1;this.handAt=null;
  const shift=this.turns[a]++%this.size;
  this.order=Array.from({length:6},(_,i)=>i%3<this.size?3*Math.floor(i/3)+(i%3+shift)%this.size:i);
 }
 get period(){return 1.85}
 get recipients(){return super.recipients.filter(i=>i<this.size)}
 skill(i,defense=false){
  const who=this.order[(defense?1-this.attack:this.attack)*3+this.shooter];
  return this.players[who].levels[i];
 }
 get width(){return (this.range===1?.121:.075)+.003*this.skill(2)+(this.open?.027:0)}
 say(label,duration){super.say(label,duration);this.serial++;this.notice=label}
 input(id,k,seq,shooter){
  if(this.phase!=='live'||seq!==this.sequence||shooter!==this.shooter||this.done)return false;
  const n=this.order.indexOf(id),j=n%3,def=Math.floor(n/3)!==this.attack;
  if(j!==this.shooter){
   if(def&&k==='deny'){this.deny=j;return true}
   if(!def&&k==='call'){this.call=j;return true}
   return false;
  }
  if(def){
   if(k==='shoot'&&(this.jump<0||this.posTime-this.jump>1.3)){this.jump=this.posTime;return true}
   if((k==='crossL'||k==='crossR')&&!this.read&&!this.drive){this.read=k==='crossL'?-1:1;return true}
   return false;
  }
  if(k==='shoot'){
   const guarded=this.jump>=0&&this.posTime-this.jump<=.36+.015*this.skill(3,true);
   const width=this.width*(guarded?.46:1),ok=this.dist<=width;
   this.release(ok,this.dist<width*.47,this.needle<this.center?-1:1,ok?3:12);
   if(!ok&&guarded)this.say('block');
   return true;
  }
  if((k==='crossL'||k==='crossR')&&!this.drive){
   const dir=k==='crossL'?-1:1;
   if(this.read===dir||this.dist>.15+this.skill(0)*.006){this.turnover('steal');return true}
   this.hand=dir;this.oldHand=-dir;this.handAt=this.elapsed;this.side=dir;
   this.drive=dir;this.open=1;this.throughLegs=this.dist<.06;
   this.pos[j]=[dir*1.35,3.2];this.phaseTo('drive');this.clearDefense();return true;
  }
  if(k==='passL'||k==='passR'){
   const to=this.recipients[k==='passL'?0:1];if(to==null)return false;
   const ok=this.deny!==to||this.dist<.07+.006*this.skill(1);
   this.lastPass={from:j,to,ok,correct:ok&&this.call===to,bounce:!!this.drive,duration:this.drive?.56:.42};
   this.phaseTo('pass');this.clearDefense();return true;
  }
  return false;
 }
 clearDefense(){this.call=this.deny=this.jump=-1;this.read=0}
 scoreBall(){
  const slot=this.order[this.attack*3+this.shooter],before=this.score[this.attack];
  super.scoreBall();
  this.buckets[slot]+=this.score[this.attack]-before;
 }
 endFlight(){
  if(Math.max(...this.score)>=7){this.finishClock();return}
  super.endFlight();
 }
 packet(){
  const data=Object.fromEntries(fields.map(k=>[k,this[k]]));
  if(this.flight){
   const {ok,clean,dir,error,points}=this.flight;
   data.shot={ok,clean,dir,error,points};
  }
  data.serial=this.serial;data.notice=this.flash>0?this.notice:'';
  return data;
 }
}
class Room{
 constructor(size,now){
  check([1,2,3].includes(size));
  this.size=size;this.seats=Array(6).fill(null);this.code=code();this.created=now;this.phase='lobby';this.version=0;
 }
 join({name,av,levels,team,lead},now){
  check(this.phase==='lobby','started');
  check(typeof name==='string'&&/^[a-zA-Z0-9]{1,10}$/.test(name)&&vector(av,[5,5,4,5,1,99])&&vector(levels,[10,10,10,10]));
  const count=t=>this.seats.slice(3*t,3*t+3).filter(Boolean).length;
  if(team==null)team=Number(count(0)>count(1));
  check(int(team,1)&&count(team)<this.size,'full');
  const id=this.seats.findIndex((p,i)=>!p&&Math.floor(i/3)===team);
  const taken=n=>this.seats.some((p,i)=>p&&Math.floor(i/3)===team&&p.av[5]===n);
  av=av.slice();while(taken(av[5]))av[5]=(av[5]+1)%100;
  av[3]=team?0:1;
  this.seats[id]={name,av,levels,...Leadership.read(lead),token:randomBytes(24).toString('hex'),last:now,breaks:[],...fresh()};
  this.reset();return id;
 }
 reset(){for(const p of this.seats)if(p)Object.assign(p,fresh());this.version++}
 leave(id,now){
  if(this.phase==='live'){
   if(!this.fixture){this.phase='ended';this.reason='left'}
   else if(!this.settle(now,true))this.forfeit(id<3?0:1);
  }
  this.seats[id]=null;
  this.reset();
 }
 // In a league game the first broken rule decides. So every end of a game looks for an earlier one first.
 settle(now,closing){
  const end=this.fixture&&judge([0,3].map(i=>this.seats.slice(i,i+3).filter(Boolean)),now,this.started,closing);
  if(!end)return false;
  if(end.void){this.phase='ended';this.reason='timeout';this.version++}
  else this.forfeit(end.loser);
  return true;
 }
 finish(reason,now){
  if(!this.settle(now,true)){this.phase='ended';this.reason=reason;this.version++}
 }
 forfeit(side){
  this.phase='ended';this.reason='forfeit';this.game.score=side?[7,0]:[0,7];this.reset();
 }
 leaders(){
  return [0,3].map(offset=>{
   const side=this.seats.slice(offset,offset+this.size);
   let leader=null,best=-1;
   side.forEach((s,i)=>{
    if(!s?.earned)return;
    const votes=side.filter(x=>x?.vote===offset+i).length;
    if(votes>best){leader=offset+i;best=votes}
   });
   return leader;
  });
 }
 command(id,{op,value,seq,shooter},now){
  const p=this.seats[id];
  if(this.fixture&&this.phase==='live'&&now-p.last>rules.grace)p.breaks.push([p.last,now]);
  p.last=now;
  if(op==='poll')return;
  if(op==='leave'){this.leave(id,now);return}
  if(op==='act'){
   if(this.phase==='live'&&!this.hold)this.game.input(id,value,seq,shooter);
   return;
  }
  if(this.phase!=='lobby')return;
  if(op==='vote'){
   check(int(value,5)&&this.seats[value]?.earned&&Math.floor(value/3)===Math.floor(id/3));
   p.vote=value;
  }else if(op==='ready'){
   p.ready=!!value;
   if(this.seats.filter(s=>s&&s.ready).length===2*this.size){
    if(this.fixture)this.lineup=this.seats.map((s,slot)=>s&&({slot,player:s.account})).filter(Boolean);
    this.captains=this.leaders();
    this.game=new Live(this.seats,this.size,this.captains);this.phase='live';this.started=now;
   }
  }else check(false);
  this.version++;
 }
 tick(now,dt){
  const age=Math.max(0,...this.seats.map(s=>s?now-s.last:0));
  if(this.fixture&&this.phase==='live')this.settle(now);
  else{
   // After a league game a player who dropped out has two minutes to come back and read the result.
   if(this.phase==='ended')this.over??=now;
   const open=this.fixture&&this.over&&now-this.over<=125000;
   for(let i=0;i<6;i++)if(!open&&this.seats[i]&&now-this.seats[i].last>20000)this.leave(i,now);
  }
  if(this.phase==='live'){
   this.hold=age>rules.grace;
   if(now-this.started>600000)this.finish('timeout',now);
   else if(!this.hold){
    this.game.step(dt);this.game.events.length=0;
    if(this.game.done)this.finish('score',now);
   }
  }
  return this.seats.some(Boolean)&&now-(this.started??this.created)<3600000;
 }
 state(id){
  const captains=this.captains||this.leaders();
  return {ranked:!!this.fixture,saving:!!this.saving,clubGame:!!this.clubId,quick:!!this.quick,clubs:this.fixture?[this.fixture.left_title,this.fixture.right_title]:captains.map(i=>this.seats[i]?.club||''),code:this.code,id,size:this.size,version:this.version,phase:this.phase,reason:this.reason,hold:this.hold,
   players:this.seats.map(p=>p&&({name:p.name,av:p.av,levels:p.levels,ready:p.ready,vote:p.vote,earned:p.earned})),
   captains,game:this.phase==='ended'?{score:this.game.score}:this.game?.packet()};
 }
}
module.exports={Room};
