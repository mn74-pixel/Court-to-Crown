'use strict';
require('../ball.js');
require('../tour.js');
require('../street.js');
require('../versus.js');
require('../looks.js');
const {randomBytes,randomInt}=require('node:crypto');
const {judge,rules}=require('./absence.cjs');
const {Versus}=globalThis.Versus,alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const code=()=>Array.from({length:8},()=>alphabet[randomInt(alphabet.length)]).join('');
const check=(ok,message='invalid')=>{if(!ok)throw Error(message)};
const int=(x,max)=>Number.isInteger(x)&&x>=0&&x<=max;
const vector=(v,max)=>Array.isArray(v)&&v.length===max.length&&max.every((n,i)=>int(v[i],n));
const fresh=()=>({ready:false,vote:null});
class Room{
 constructor(size,now){
  check([1,2,3].includes(size));
  this.size=size;this.seats=Array(6).fill(null);this.code=code();this.created=now;this.phase='lobby';this.version=0;
 }
 join({name,av,levels,team,lead,ex,look},now){
  check(this.phase==='lobby','started');
  check(typeof name==='string'&&/^[a-zA-Z0-9]{1,10}$/.test(name)&&vector(av,[5,5,4,5,1,99])&&vector(levels,[10,10,10,10])&&(ex==null||vector(ex,[3,3,3]))&&(look==null||Array.isArray(look)&&look.length<20));
  const count=t=>this.seats.slice(3*t,3*t+3).filter(Boolean).length;
  if(team==null)team=Number(count(0)>count(1));
  check(int(team,1)&&count(team)<this.size,'full');
  const id=this.seats.findIndex((p,i)=>!p&&Math.floor(i/3)===team);
  const taken=n=>this.seats.some((p,i)=>p&&Math.floor(i/3)===team&&p.av[5]===n);
  av=av.slice();while(taken(av[5]))av[5]=(av[5]+1)%100;
  av[3]=team?0:1;
  this.seats[id]={name,av,levels,ex:ex||[0,0,0],look:Looks.clean(look),...Leadership.read(lead),token:randomBytes(24).toString('hex'),last:now,breaks:[],...fresh()};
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
 command(id,{op,value},now){
  const p=this.seats[id];
  if(this.fixture&&this.phase==='live'&&now-p.last>rules.grace)p.breaks.push([p.last,now]);
  p.last=now;
  if(op==='poll')return;
  if(op==='leave'){this.leave(id,now);return}
  if(op==='act'){
   if(this.phase==='live'&&!this.hold)this.game.input(id,value);
   return;
  }
  // Same friends, another game: whoever taps first opens the lobby again and is ready at once.
  if(op==='again'&&!this.fixture&&!this.quick&&this.phase!=='live'){
   if(this.phase==='ended'){this.phase='lobby';this.game=this.captains=this.reason=null;this.started=undefined;this.created=now;this.reset()}
   op='ready';value=true;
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
    this.game=new Versus(this.seats,this.size,this.captains);this.phase='live';this.started=now;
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
  return {public62:!!this.public62,ranked:!!this.fixture,saving:!!this.saving,clubGame:!!this.clubId,quick:!!this.quick,clubs:this.fixture?[this.fixture.left_title,this.fixture.right_title]:captains.map(i=>this.seats[i]?.club||''),code:this.code,id,size:this.size,version:this.version,phase:this.phase,reason:this.reason,hold:this.hold,
   players:this.seats.map(p=>p&&({name:p.name,av:p.av,ex:p.ex,look:p.look,levels:p.levels,ready:p.ready,vote:p.vote,earned:p.earned})),
   captains,game:this.phase==='ended'?{score:this.game.score}:this.game?.packet()};
 }
}
/** What every phone in the room gets, up to twenty times a second. */
const beat=r=>JSON.stringify({live:r.phase==='live',hold:!!r.hold,game:r.phase==='live'?r.game.packet():null});
module.exports={Room,beat};
