/* The live match between people, 1x1 to 3x3. Versus runs on the server and is the only judge.
   Mirror runs on each phone: it turns the court so that you are always player 0, moves your own legs at once,
   and glides everybody else between two messages. Both build on street.js, so online plays like the career. */
(function(root){
'use strict';
if(!root.Street&&typeof require==='function')require('./street.js');
const {Match,TOP,GREEN,CLOSE,swatPath}=root.Street,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),far=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const PHASES=['check','live','pass','air','clear','board','lost','done'],GOAL=11,CLOCK=180,num=Number.isFinite,to=(v,k)=>Math.round(v*k)/k;
const turn=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a)),same={stolen:'steal',blocked:'block'},away=i=>({x:40+4*i,z:60});
class Versus extends Match{
 /** players: six seats (null where nobody plays), captains: seat or null for each side */
 constructor(players,size,captains=[null,null],rng=Math.random){
  super(Tour.load(),0,rng,{length:GOAL,players,size});
  this.turns=captains.map(i=>i==null?0:i%3);this.newPoss(this.rng()<.5?0:1,'check');this.time=-2.15;
 }
 boot(){
  const {players,size}=this.rng.set;
  super.boot();
  this.network=true;this.players=players;this.size=size;this.clock=CLOCK;this.diff=.667;this.foe.iq=.3;
  this.sticks=this.floor.map(()=>[0,0]);this.calls=Array(6).fill(-9);this.buckets=Array(6).fill(0);this.turns=[0,0];
  this.wire=[];this.serial=0;this.passes=0;this.flip=0;this.grace=.2;this.talked=Array(6).fill(-9);
  this.cast=this.cast.map((_,i)=>{const p=players[i],v=n=>.52+.021*(p?.levels?.[n]??5);return {...p,name:p?.name||'',shoot:v(2),handle:v(0),guard:v(3),pass:v(1),board:.5,speed:.62,nerve:.5,iq:.4,confidence:.5,aggression:.5}});
 }
 out(i){return i%3>=this.size}
 sit(){this.floor.forEach((f,i)=>{if(this.out(i))Object.assign(f,away(i),{vx:0,vz:0,stun:1e9})})}
 stickOf(i){return this.sticks[i]}
 get know(){return {sure:0,press:0,pack:0,side:0,deny:0}}
 get power(){return this.hot[this.attack]>0}
 get recipients(){return super.recipients.filter(j=>j<this.size)}
 /** the closest pair of hands, whoever was meant to be there */
 get onBall(){
  const h=this.holder;let best=null,d=1e9;
  for(let j=0;j<this.size;j++){const g=this.floor[this.def+j],n=far(g,h)+(g.stun>0?4:0);if(n<d){d=n;best=g}}
  return best;
 }
 isHot(){return false}
 think(){this.brain=null}
 greet(){}
 runBack(){return this.from===this.owner?.92:.62}
 newPoss(side,how){
  super.newPoss(side,how);this.wish=null;this.stick=this.sticks[this.owner];
  if(how==='clear'||how==='check'){
   let j=this.turns[side]++%this.size;if(how==='clear'&&this.size>1&&3*side+j===this.from)j=(j+1)%this.size;
   this.shooter=j;if(how==='check')this.from=3*side+j;
  }
  this.floor.forEach(f=>{f.boxed=false;f.hop=0});this.sit();
 }
 // ---- the same words for both sides --------------------------------------------------------------------------------
 emit(kind,side,who=this.owner){this.wire.push([++this.serial,same[kind]||kind,side,who]);if(this.wire.length>14)this.wire.shift()}
 event(kind){super.event(kind);this.emit(kind,this.attack)}
 mood(kind,side,n){side^=this.flip;this.events.push(kind);this.emit(kind,side,this.actor??this.owner);this.mo=clamp(this.mo+(side?-n:n),-5,5)}
 charge(side,n){
  side^=this.flip;if(this.hot[side]>0||n>0&&this.bar[side]>=100)return;
  this.bar[side]=clamp(this.bar[side]+n*(n<0?1:.62),0,100);if(this.bar[side]>=100)this.emit('ready',side);
 }
 unleash(side=0){
  if(this.bar[side]<100||this.hot[side]>0||this.done)return false;
  this.bar[side]=0;this.hot[side]=12;for(let j=0;j<this.size;j++){const f=this.floor[3*side+j];f.gas=Math.min(100,f.gas+30)}
  this.emit('power',side);return true;
 }
 shake(side){this.flip=this.attack;this.actor=this.owner;const r=super.shake(side);this.flip=0;this.actor=null;return r}
 rob(i){
  this.flip=0;const side=i<3?0:1;this.lines[i].stl++;this.outlet=i;this.meter=null;this.lost=i;this.actor=i;
  this.charge(side,24);this.mood('steal',side,1);this.actor=null;this.turnover('steal');
 }
 swat(by,how){this.actor=by;super.swat(by,how);this.actor=null}
 bites(g){return g.leap>=0&&g.leap<.62&&far(g,this.holder)<2.6}
 pump(){this.flip=0;return super.pump()}
 /** a block is a jump at the right moment, close enough to touch the ball */
 stuffs(g,near,m,perfect){return !perfect&&g.stun<=0&&g.leap>.03&&g.leap<.52&&near<1.3&&this.rng()<(.3+.32*this.cast[g.i].guard)*(m.kind==='rim'?1.12:.9)*(1.25-.45*near)}
 greenFor(f,kind){
  const c=this.cast[f.i],d=Math.hypot(f.x,f.z),two=Tour.range(f.x,f.z)===2,contest=this.contest(f);
  let w=(kind==='rim'?.19:d<4.6?.135:two?clamp(.1-(d-6.75)*.03,.035,.1):.115)*(.5+.78*c.shoot)*(1-.76*contest)*(1-.3*(1-f.gas/100));
  if(this.hot[f.i<3?0:1]>0)w*=1.38;if(this.tight)w*=.95;
  if(this.assist&&this.posTime<1.6)w*=1.2;
  return clamp(w,.022,.34);
 }
 letGo(late){const m=this.meter;this.actor=null;return m?super.letGo(late):false}
 release(ok,clean,dir,error,how={}){
  // Both phones rebuild the flight from these numbers, so they are short ones.
  const h=this.holder;h.x=to(h.x,100);h.z=to(Math.max(h.z,.05),100);this.sync();
  super.release(ok,clean,dir,error,how);Object.assign(this.flight,{x:h.x,z:h.z,drive:this.drive});
  if(how.perfect&&this.attack)this.emit('green',1);
 }
 throwTo(j,lob){const ok=super.throwTo(j,lob);if(ok){this.lastPass.id=++this.passes;this.calls.fill(-9)}return ok}
 scoreBall(){
  const f=this.flight,a=this.attack,z=this.stats[a];if(f.scored)return;f.scored=true;
  const line=this.lines[f.who];this.actor=f.who;
  if(f.ok){
   this.score[a]+=f.points;this.buckets[f.who]+=f.points;z.made++;line.pts+=f.points;line.made++;if(f.points===2)z.two++;
   this.runs[a]+=f.points;this.runs[1-a]=0;
   if(this.assist&&this.feed!=null&&this.feed!==f.who){this.lines[this.feed].ast++;z.ast++}
   this.event('net');this.charge(a,(f.poster?20:0)+(f.perfect?20:10)+(f.dunk?12:0)+(this.assist?8:0));this.mood(f.dunk?'dunk':f.points===2?'two':'make',a,f.dunk?1.3:.8);
  }else if(f.blocked==null){this.charge(1-a,9);this.mood('stop',1-a,.5)}
  this.actor=null;
 }
 isOpenCut(f){
  const h=this.holder,d=Math.hypot(f.x,f.z);if(d>3.2||f.z<-.2||far(f,h)<2.4)return false;
  return ['cut','roll'].includes(f.task)||-(f.x*f.vx+f.z*f.vz)/(d||1)>.7||this.calls[f.i]>this.elapsed-1.6;
 }
 finishClock(){
  if(!this.ot&&this.score[0]===this.score[1]){this.ot=this.score.slice();this.outlet=null;this.newPoss(this.rng()<.5?0:1,'check');this.emit('overtime',0);return}
  this.done=true;this.phaseTo('done');
 }
 step(dt){
  if(this.done)return;this.stick=this.sticks[this.owner];
  super.step(dt);if(this.done)return;
  for(const f of this.floor){
   f.grab=Math.max(0,(f.grab||0)-dt);
   if(f.hop>this.elapsed&&f.leap<0&&f.stun<=0){f.hop=0;if(this.phase==='air'?!f.boxed:f.i>=this.def&&f.i<this.def+3)this.hop(f)}
  }
  const m=this.meter;
  if(m){const now=this.greenFor(this.holder,m.kind);if(now<m.green)m.green+=(now-m.green)*Math.min(1,dt*9)}
  else if(this.wish&&this.phase==='live'){if(this.elapsed>this.wish.until||this.windUp())this.wish=null}
 }
 hop(f,early=0){f.leap=early;f.gas=Math.max(0,f.gas-4);if(this.phase==='air')f.boxed=true}
 /** m: {s:[x,z] stick in hundredths, k: key, at: the moment on the thrower's own screen, r: delay in ms} */
 input(id,m){
  if(this.done||!m||typeof m!=='object'||!Number.isInteger(id)||this.out(id))return false;
  if(Array.isArray(m.s)&&num(m.s[0])&&num(m.s[1])){let [x,z]=m.s.map(v=>v/100);const l=Math.max(1,Math.hypot(x,z));this.sticks[id][0]=x/l;this.sticks[id][1]=z/l}
  if(m.n!=null&&m.n!==this.sequence)return false;
  let k=m.k;if(typeof k!=='string')return !!m.s;
  const f=this.floor[id],side=id<3?0:1,j=id%3,at=num(m.at)?m.at:null;
  if(k==='power')return this.unleash(side);
  if(k==='talk'){if(this.elapsed-this.talked[id]<4||!Number.isInteger(m.at)||m.at<0||m.at>7)return false;this.talked[id]=this.elapsed;this.emit('talk'+m.at,side,id);return true}
  const dir=k.endsWith('L')?-1:k.endsWith('R')?1:0;if(dir)k=k.slice(0,-1);
  if(side!==this.attack)return this.guard(f,k,clamp(num(m.r)?m.r/1000:0,0,.16));
  this.stick=this.sticks[this.owner];
  if(this.phase==='air'){if(f.leap>=0||f.boxed||k!=='jump'&&k!=='hold')return false;this.hop(f);return true}
  if(j!==this.shooter){
   if(this.phase==='pass'){
    const a=this.lastPass;if(!a?.lob||a.to!==j||!['hold','shoot','jump'].includes(k))return false;
    const now=this.time;if(at!=null&&Math.abs(at+a.duration-now)<.3)this.time=a.duration+at;const r=this.slam();this.time=now;return r;
   }
   if(this.phase!=='live')return false;
   if(k==='pick'){if(this.pick)return false;const h=this.holder;f.task='pick';f.until=this.elapsed+3.4;this.pick={who:id,dir:h.x>1?-1:h.x<-1?1:this.rng()<.5?-1:1,at:0};this.emit('pick',side,id);return true}
   if(['hold','shoot','jump','call','pass'].includes(k)){this.calls[id]=this.elapsed;this.emit('call',side,id);return true}
   return false;
  }
  if(this.phase!=='live')return false;
  // Only the current ball handler in this possession can stop a wind-up.
  if(k==='cancelShot'){
   if(id!==this.owner||m.n!==this.sequence||!this.meter&&!this.wish)return false;
   this.meter=this.wish=null;return true;
  }
  if(k==='hold'){if(this.windUp())return true;this.wish={until:this.elapsed+.3};return false}
  if(k==='shoot'){
   const w=this.meter;if(!w){this.wish=null;return false}
   if(at!=null&&at>=0&&Math.abs(at*w.span-w.t)<.3)w.t=Math.min(at,1.2)*w.span;
   return this.letGo();
  }
  if(k==='move'||k==='cross')return this.meter?this.pump():this.shake(dir);
  if(this.meter||f.stun>0)return false;
  if(!this.recipients.length)return false;
  if(k==='pass')return this.dish(dir);
  if(k==='pick'){if(this.size<2)return false;return this.callPick()}
  return false;
 }
 guard(f,k,r){
  if(k==='jump'||k==='hold'||k==='shoot'){
   if(this.phase==='air'){if(f.boxed)return false;if(f.leap>=0||f.stun>0){f.hop=this.elapsed+.4;return true}this.hop(f);return true}
   if(!['live','pass'].includes(this.phase))return false;
   // A tap that comes a moment too early is kept, never lost.
   if(f.leap>=0||f.stun>0){f.hop=this.elapsed+.4;return true}
   this.hop(f,r*.7);return true;
  }
  if(k!=='steal'&&k!=='move'||!['live','pass'].includes(this.phase)||f.stun>0||f.leap>=0||f.grab>0)return false;
  f.grab=.75;f.reach=.3;if(this.phase!=='live'||this.meter)return true;
  const h=this.holder,d=far(f,h),open=this.elapsed-(this.handAt??-9)<.44+r;
  const p=d>1.8?0:clamp(.1+.38*(open?1:0)+.3*(this.cast[f.i].guard-this.cast[h.i].handle)+(this.hot[f.i<3?0:1]>0?.08:0)-(d-1)*.18,.03,.7);
  if(this.rng()<p){this.rob(f.i);return true}
  if(d<2.2){f.stun=.36;this.emit('reach',f.i<3?0:1,f.i)}
  return true;
 }
 // ---- one message -------------------------------------------------------------------------------------------------
 packet(){
  const r=Math.round,c=v=>r(v*100),b=this.flight,a=this.lastPass,m=this.meter,p=this.pick,on=this.floor.filter(f=>!this.out(f.i));
  return {n:this.sequence,p:PHASES.indexOf(this.phase),t:to(this.time,1000),e:to(this.elapsed,1000),c:to(this.clock,100),sc:to(this.sc,100),q:to(this.posTime,1000),score:this.score,a:this.attack,h:this.shooter,o:this.ot?1:0,
   f:on.flatMap(f=>[c(f.x),c(f.z),c(f.vx),c(f.vz),c(f.a),f.leap<0?-1:c(f.leap),c(f.stun),f.fall?1:0,r(f.gas),c(f.reach||0)]),
   m:m?[r(m.t*1000),+(m.kind==='rim'),r(m.span*1000),r(m.green*1000)]:0,d:[r(this.mo*10),r(this.bar[0]),r(this.bar[1]),r(this.hot[0]*10),r(this.hot[1]*10)],
   b:b?[b.who,+b.ok,b.points,+b.clean,b.dir,b.error,+b.perfect,b.when==null?-1:r(b.when*1000),c(b.contest),+(b.kind==='rim'),+!!b.dunk,+!!b.lob,+b.scored,...(b.blocked!=null?[b.blocked,...b.s.map(v=>to(v,1000)),...b.v.map(v=>to(v,1000))]:[-1,b.x,b.z,b.drive,b.style||"",+!!b.poster])]:0,
   l:a?[a.id,a.from,a.to,+a.ok,a.thief??-1,+a.bounce,r(a.duration*1000),+!!a.lob,c(a.goal.x),c(a.goal.z)]:0,
   k:[this.hand??0,this.oldHand??0,this.handAt==null?-1:to(this.handAt,1000),this.side,this.drive,+!!this.throughLegs,this.from??-1,this.phase==='lost'?this.lost??-1:-1,+this.assist],
   i:p?[p.who,p.dir,to(p.at,1000)]:0,v:this.wire};
 }
}
const KIND={dunk:1,two:1,ankle:1,steal:1,block:1};
class Mirror extends Versus{
 /** id: your seat; send: puts one input on the wire */
 constructor(players,size,id,send){
  const side=id/3|0,me=id%3,L=i=>{const s=i/3|0;let j=i%3;if(s===side)j=j===me?0:j===0?me:j;return 3*(s^side)+j};
  const seen=[];players.forEach((p,i)=>seen[L(i)]=p);
  super(seen,size);this.L=L;this.id=id;this.send=send;this.goal=[];this.trail=[];this.rtt=.1;this.seen=-1;this.chatAt=-40;
  this.now=0;this.at=0;this.fresh=true;this.holdAt=-9;this.wait=0;this.jumped=-9;this.phase='check';this.events.length=0;this.wire.length=0;this.goals=0;
 }
 get mine(){return 0}
 get power(){return this.hot[0]>0}
 get holding(){return this.owner===0}
 get center(){return GREEN}
 stickOf(i){return i?null:this.stick}
 think(){}
 // ---- from the server
 apply(p){
  if(!this.fresh&&p.e<this.last)return;this.last=p.e;
  const {L,floor:F}=this,old=this.phase,phase=PHASES[p.p],turned=p.n!==this.sequence||this.fresh,first=this.fresh;this.fresh=false;this.at=this.now;
  const owner=L(3*p.a+p.h),wasAir=old==='air';
  if(turned){this.loose=wasAir&&(phase==='clear'||phase==='board')?this.flight:null;this.flight=null;this.meter=null;this.wait=0;this.pick=null;this.sequence=p.n;this.how=phase==='clear'||phase==='board'?phase:'check'}
  this.attack=owner/3|0;this.shooter=owner%3;
  const clock=(k,v,soft)=>{const e=v-this[k];this[k]=Math.abs(e)>.25||!soft?v:this[k]+e*.14};
  clock('elapsed',p.e,!first);clock('time',p.t,!turned&&old===phase);this.clock=p.c;this.sc=p.sc;clock('posTime',p.q,!turned&&old===phase);
  if(old!==phase){this.phase=phase;if(phase!=='live'){this.meter=null;this.wait=0;this.wind=0}}
  const s=this.attackSide=this.id/3|0,sc=[p.score[s],p.score[1-s]];
  for(const n of [0,1])if(sc[n]>this.score[n]){this.runs[n]+=sc[n]-this.score[n];this.runs[1-n]=0}
  this.score=sc;this.tally.down=Math.max(this.tally.down,sc[1]-sc[0]);this.ot=p.o?this.ot||sc.slice():null;this.done=phase==='done';
  this.mo=(s?-1:1)*p.d[0]/10;this.bar=[p.d[1+s],p.d[2-s]];this.hot=[p.d[3+s]/10,p.d[4-s]/10];if(this.now-(this.fired??-9)<this.rtt+.15)this.bar[0]=0;
  const [hand,oldHand,handAt,side,drive,legs,from,lost,assist]=p.k;
  if(this.now-(this.shook??-9)>this.rtt+.08){this.hand=hand||null;this.oldHand=oldHand||undefined;this.handAt=handAt<0?null:handAt;this.throughLegs=!!legs}
  this.side=side;this.drive=drive;this.from=from<0?null:L(from);this.lost=lost<0?null:L(lost);this.assist=!!assist;
  this.pick=p.i?{who:L(p.i[0]),dir:p.i[1],at:p.i[2]}:null;
  // Everybody on the floor.
  let n=0;
  for(let i=0;i<6;i++){
   if(this.out(i))continue;const [x,z,vx,vz,a,leap,stun,fall,gas,reach]=p.f.slice(n,n+=10).map((v,k)=>k===7||k===8?v:v/100),l=L(i),f=F[l],g=this.goal[l]||={};
   Object.assign(g,{x,z,vx,vz,a});f.gas=gas;f.stun=stun;f.fall=fall;const own=l===0,up=p.f[n-5]<0?-1:leap;
   if(!own||this.now-this.jumped>this.rtt+.12)if(up<0||f.leap<0||Math.abs(up-f.leap)>.12)f.leap=up;
   if(!own||this.now-(this.grabbed??-9)>this.rtt+.12)f.reach=Math.max(reach,f.reach||0);
   if(first||Math.hypot(f.x-x,f.z-z)>2.6||phase==='check'&&turned){Object.assign(f,{x,z,vx,vz,a});if(own)this.trail.length=0}
   else if(own&&this.leading){
    // Where was I when the server saw this? Move the difference in softly.
    const t=this.now-this.rtt;let q=this.trail[0];for(const o of this.trail)if(o.t<=t)q=o;else break;
    if(q){const ex=(x-q.x)*.2,ez=(z-q.z)*.2;f.x+=ex;f.z+=ez;for(const o of this.trail){o.x+=ex;o.z+=ez}}
   }
  }
  // The shot being prepared: yours runs on your own clock, theirs shows as the raised ball.
  if(p.m&&phase==='live'){
   const [t,rim,span,green]=[p.m[0]/1000,p.m[1],p.m[2]/1000,p.m[3]/1000];
   if(owner===0){if(this.meter){this.meter.known=true;this.meter.green=green}else if(!this.wait&&this.now-this.holdAt>this.rtt+.3)this.meter={t,kind:rim?'rim':'jump',span,green,known:true}}
   else this.wind=Math.max(.001,.5*(1-t/(span*GREEN)));
  }else{
   if(owner!==0)this.wind=0;
   if(this.meter&&(this.meter.known||this.now-this.holdAt>this.rtt+.35)&&this.now-this.holdAt>this.rtt)this.meter=null;
  }
  if(p.l){
   const [id,a,b,ok,thief,bounce,dur,lob,gx,gz]=p.l,o=this.lastPass?.id===id?this.lastPass:this.lastPass={id};
   const swap=j=>L(3*p.a+j)%3;Object.assign(o,{from:swap(a),to:swap(b),ok:!!ok,thief:thief<0?null:L(thief),bounce:!!bounce,duration:dur/1000,lob:!!lob,goal:{x:gx/100,z:gz/100}});
  }else this.lastPass=null;
  if(p.b&&phase==='air'){if(!this.flight)this.flight=this.launch(p.b);this.flight.scored=!!p.b[12];this.flight.lob=!!p.b[11]}
  for(const [k,kind,sd,who] of p.v)if(k>this.seen){if(this.seen>=0||p.v.length<3)this.tell(kind,sd===s,L(who));this.seen=k}
  if(this.seen<0)this.seen=0;
 }
 launch(b){
  const [who,ok,points,clean,dir,error,perfect,when,contest,rim,dunk,lob,scored,by]=b;
  const f={who:this.L(who),ok:!!ok,points,clean:!!clean,dir,error,perfect:!!perfect,when:when<0?null:when/1000,contest:contest/100,kind:rim?'rim':'jump',dunk:!!dunk,lob:!!lob,scored:!!scored,ev:0},h=this.floor[f.who];
  if(by>=0){f.blocked=this.L(by);f.s=b.slice(14,17);f.v=b.slice(17,20);f.path=swatPath(f.s,f.v);return f}
  const [x,z,drive,style,poster]=b.slice(14);f.style=style;f.poster=!!poster;h.x=x;h.z=z;h.vx=h.vz=0;f.x=x;f.z=z;f.drive=drive;
  if(dunk){f.clean=false;f.path=root.Finish.path(x,z,style)}else f.path=rim&&Math.hypot(x,z)<CLOSE+.4?root.Layup.path(x,z,f):root.BallSim.courtShot(x,z,f);
  return f;
 }
 tell(kind,us,who){
  if(kind.startsWith('talk')){if(who)this.events.push({talk:+kind[4],who});return}
  const e=us?{ankle:'ankle',steal:'steal',block:'block',dunk:'dunk',two:'two',make:'make',stop:'stop',power:'power'}[kind]:{ankle:'shook',steal:'stolen',block:'blocked',dunk:'against',two:'against',make:'against',power:'foe-power'}[kind];
  if(e){this.events.push(e);if(us&&who===0&&KIND[kind]&&this.elapsed-this.chatAt>16)this.brag=this.elapsed;return}
  if(kind==='call'&&us)this.calls[who]=this.elapsed;
  if(['net','catch','cross','set','overtime'].includes(kind)||us&&['ready','oop'].includes(kind)||us&&who===0&&['green','reach','tap'].includes(kind)||kind==='fooled'&&us||us&&kind==='call'&&who!==0)this.events.push(kind==='call'?{call:who}:kind);
 }
 // ---- every frame
 advance(dt){
  this.now+=dt;const F=this.floor,age=Math.min(.16,this.now-this.at),stale=this.now-this.at>.45;
  if(stale)return;
  this.elapsed+=dt;this.time+=dt;if(this.phase==='live')this.posTime+=dt;this.cool=Math.max(0,(this.cool||0)-dt);this.burst=Math.max(0,(this.burst||0)-dt);this.fake=Math.max(0,(this.fake||0)-dt);
  if(this.wind>0)this.wind=Math.max(.001,this.wind-dt);if(this.chat&&this.elapsed>this.chat.until)this.chat=null;
  for(const f of F){if(f.leap>=0){f.leap+=dt;if(f.leap>.78)f.leap=-1}f.reach=Math.max(0,(f.reach||0)-dt);f.grab=Math.max(0,(f.grab||0)-dt);if(!this.out(f.i))f.stun=Math.max(0,f.stun-dt)}
  if(this.meter){this.meter.t+=dt;if(this.meter.t>=this.meter.span*1.06)this.act('shoot')}
  if(this.wait>0){this.wait-=dt;this.wind=this.wait>0&&this.phase==='live'?.001:0}
  const me=F[0],off=this.attack===0,ball=this.owner===0&&off,[sx,sz]=this.stick,push=Math.hypot(sx,sz);
  const free=me.stun<=0&&(ball?this.phase==='live'&&!this.meter&&!this.wait:push>.14&&['live','pass','air'].includes(this.phase)&&!(off&&(this.lastPass?.lob&&this.phase==='pass'||this.phase==='air'||this.phase==='pass'&&this.lastPass?.to===0)));
  this.leading=free;
  for(const f of F){
   const g=this.goal[f.i];if(!g||this.out(f.i))continue;
   if(this.phase==='air'&&f.i===this.owner){f.a=Math.atan2(-f.x,-f.z);continue}
   if(f===me&&free){
    if(!(ball&&this.burst>0)){const top=this.top(f)*(ball?.96:off?1:.98*1.02*(f.leap>=0?.45:1)),k=push>.12?Math.min(1,push)/push:0;this.push(f,sx*k*top,sz*k*top,dt,off?15:17)}
    f.x=clamp(f.x+f.vx*dt,-7.1,7.1);f.z=clamp(f.z+f.vz*dt,-.9,10.4);
   }else{
    const x=g.x+g.vx*age,z=g.z+g.vz*age,d=Math.hypot(x-f.x,z-f.z),k=d>2.6?1:1-Math.exp(-dt*14),v=1-Math.exp(-dt*18);
    f.x+=(x-f.x)*k;f.z+=(z-f.z)*k;f.vx+=(g.vx-f.vx)*v;f.vz+=(g.vz-f.vz)*v;
   }
   let a=g.a;if(f===me&&free&&ball){const rim=Math.atan2(-f.x,-f.z);a=Math.hypot(f.vx,f.vz)>1.6?rim+turn(rim,Math.atan2(f.vx,f.vz))*.62:rim}
   f.a+=turn(f.a,a)*(1-Math.exp(-dt*13));
  }
  this.trail.push({t:this.now,x:me.x,z:me.z});while(this.trail.length>90)this.trail.shift();
  if(this.brag!=null&&!this.chat&&['clear','check','live'].includes(this.phase)){if(this.elapsed-this.brag<3){this.chatAt=this.elapsed;this.chat={to:3,until:this.elapsed+4.6,line:Math.floor(Math.random()*4)};this.events.push('chat')}this.brag=null}
 }
 step(){}
 // ---- the thumb: shown at once, decided by the server
 act(key){
  if(key==='cancelShot'){
   if(this.done||!this.holding||!this.meter||this.phase!=='live')return false;
   this.meter=null;this.holdAt=this.now;this.send({k:key,n:this.sequence});return true;
  }
  if(this.done||this.now-this.at>.45)return false;
  const me=this.floor[0],ball=this.holding,off=this.attack===0,live=this.phase==='live',r=Math.round(this.rtt*500),say=(k,at)=>{this.send({k,r,at,n:this.sequence});return true};
  if(!off){
   if(key==='jump'||key==='hold'||key==='shoot'){
    if(!['live','pass','air'].includes(this.phase)||this.phase==='air'&&me.boxed===this.sequence)return false;
    if(me.leap<0&&me.stun<=0){me.leap=0;this.jumped=this.now}if(this.phase==='air')me.boxed=this.sequence;return say('jump');
   }
   if(key!=='steal'&&key!=='move'||me.grab>0||me.leap>=0||me.stun>0||!['live','pass'].includes(this.phase))return false;
   me.grab=.75;me.reach=.3;this.grabbed=this.now;return say('steal');
  }
  if(this.phase==='air'){if(!['jump','hold'].includes(key)||me.boxed===this.sequence)return false;me.boxed=this.sequence;if(!ball){me.leap=0;this.jumped=this.now}return say('jump')}
  if(!ball){
   if(this.phase==='pass'&&this.lastPass?.lob&&this.lastPass.to===0&&this.lastPass.tap==null){const at=this.time-this.lastPass.duration;if(at<-.4)return false;this.lastPass.tap=at;return say('shoot',to(at,1000))}
   if(!live)return false;if(key==='pick')return say('pick');
   if(this.now-(this.called??-9)<.8)return false;this.called=this.now;return say('call');
  }
  if(!live||this.wait>0)return false;
  if(key==='hold'||key==='shoot'&&!this.meter){
   if(this.meter||me.stun>0||this.cool>.12)return false;
   const d=Math.hypot(me.x,me.z),kind=d<CLOSE&&me.z>-.2?'rim':'jump';
   this.meter={t:0,kind,span:(kind==='rim'?.52:.66)+(d>6.6?.05:0),green:this.greenFor(me,kind)};this.holdAt=this.now;return say('hold');
  }
  if(key==='shoot'){const at=this.meter.t/this.meter.span;this.shot=at;this.meter=null;this.wait=.35+this.rtt;this.wind=.001;return say('shoot',to(at,1000))}
  if(key==='move'){
   if(this.meter){this.meter=null;this.cool=.28;this.fake=.34;return say('move')}
   if(this.cool>0||me.stun>0)return false;
   const [sx]=this.stick,was=this.hand??-this.side,dir=(Math.abs(sx)>.35?(Math.sign(sx)===Math.sign(me.vx)&&Math.abs(me.vx)>1.4?-Math.sign(me.vx):Math.sign(sx)):-was)||1;
   this.oldHand=was;this.hand=dir;this.side=-dir;this.handAt=this.elapsed;this.shook=this.now;this.cool=.34;this.burst=.36;me.vx=dir*5.2*(1-.3*(1-me.gas/100));me.vz=Math.min(me.vz,-1.1);
   return say(dir<0?'moveL':'moveR');
  }
  if(this.meter||!this.recipients.length)return false;
  return key==='pass'||key==='pick'?say(key):false;
 }
 unleash(){if(this.bar[0]<100||this.hot[0]>0||this.done)return false;this.bar[0]=0;this.fired=this.now;this.send({k:'power'});return true}
 speak(i){const c=this.chat;if(!c)return null;this.chat=null;this.send({k:'talk',at:4*i+c.line});return {kind:'lift',line:c.line}}
}
root.Versus={Versus,Mirror,GOAL,CLOCK,PHASES};
})(globalThis);
