/* World run. Pure game and training rules; units are seconds and metres. */
(function(host){
'use strict';
if(!host.Layup&&typeof require==='function')require('./layup.js');
if(!host.Finish&&typeof require==='function')require('./finish.js');
if(!host.Journey&&typeof require==='function')require('./journey.js');
if(!host.Spotlight&&typeof require==='function')require('./spotlight.js');
if(!host.District&&typeof require==='function')require('./district.js');
if(!host.DailyCourt&&typeof require==='function')require('./daily.js');
if(!host.GameNight&&typeof require==='function')require('./gamenight.js');
if(!host.RimSchool&&typeof require==='function')require('./rimschool.js');
const N=host.GameNight;
const D=host.District,L=host.Spotlight;
const J=host.Journey,clubs=J.clubs;
const homeMax=6;
const total=clubs.length, goal=600, prices=[8,18,12,10];
const trainingXP=3;
if(!host.Legend&&typeof require==='function')require('./legend.js');
if(!host.Leadership&&typeof require==='function')require('./leadership.js');
if(!host.RealRules&&typeof require==='function')require('./real-rules.js');
if(!host.MatchReview&&typeof require==='function')require('./review.js');
const R=host.RealRules,Review=host.MatchReview;
const {physical,shoes,wear}=R;
const physicalRep=(p,i,n,seconds)=>{
 const result=R.physicalRep(p,i,n,seconds,add);
 if(result?.cash){R.cameraDay(p,i,result);L.progress(p,'set')}
 return result;
};
const rewards=[40,16,6,4];
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
function dateId(t=new Date()){return Math.round(Date.UTC(t.getFullYear(),t.getMonth(),t.getDate())/86400000)}
const num=(n,max=1e8)=>Number.isInteger(n)&&n>=0&&n<=max?n:0;
function load(s={},day=dateId()){
 s=s||{};
 const arr=(x,l,m)=>Array.from({length:l},(_,i)=>num(x?.[i],m));
 const p={focus:Review.load(s.focus),driveway:s.driveway===true,homeCleared:s.driveway===true?Math.max(1,num(s.homeCleared,homeMax)):0,day:num(s.day)||day,active:Number.isFinite(s.active)?clamp(s.active,0,86400):0,
  practice:arr(s.practice,4,1e8),previous:null,round:num(s.round,total),start:num(s.start),missed:num(s.missed),streak:num(s.streak),days:num(s.days),
  coins:num(s.coins),wins:num(s.wins),played:num(s.played),skills:arr(s.skills,4,1e8),
  ...R.loadProgress(s,day),
  boosts:arr(s.boosts,4,5),cups:num(s.cups),records:[],bracket:[]};
 if(p.focus&&p.focus.round>p.round)p.focus=null;
 if(Array.isArray(s.bracket))p.bracket=s.bracket.slice(0,3).map(x=>arr(x,2,1000));
 if(Array.isArray(s.records))p.records=s.records.filter(x=>Array.isArray(x)&&(x.length===5||x.length===6&&x[5]===1)&&x.every(y=>Number.isInteger(y)&&y>=0&&y<10000)&&x[0]<total).slice(0,40).map(r=>r.slice());
 if(s.previous&&num(s.previous.day)&&s.previous.day<p.day){
  const q=s.previous;
  p.previous={day:q.day,active:clamp(Number(q.active)||0,0,86400),missed:num(q.missed),streak:num(q.streak)};
 }
 J.migrate(p,s);p.spotlight=L.load(s.spotlight);p.district=D.load(s.district,p);p.night=N.load(s.night);p.legend=host.Legend.load(s.legend);
 p.club=host.Leadership.progress(p).earned?host.Leadership.name(s.club):'';
 calendar(p,day);return p;
}
// Keep the previous local day to undo a clock jump without undoing genuine missed days.
function calendar(p,day){
 if(day<p.day){
  const q=p.previous;
  if(q&&q.day<=day){
   Object.assign(p,q);
  }else p.day=day;
  p.previous=null;
  if(p.start>day+1)p.start=day+1;
 }
 roll(p,day);
}
function roll(p,day){
 R.refresh(p,day);
 if(day<=p.day)return;
 p.previous={day:p.day,active:p.active,missed:p.missed,streak:p.streak};
 const skip=day-p.day-1+(p.active<goal?1:0);
 if(skip)p.streak=0;
 if(p.start)p.missed+=Math.max(0,day-Math.max(p.start,p.day+(p.active>=goal?1:0)));
 p.day=day;p.active=0;
}
function add(p,day,seconds){
 roll(p,day);if(seconds<=0||!Number.isFinite(seconds)||day!==p.day)return false;
 const before=p.active;p.active=Math.min(86400,before+seconds);
 if(before<goal&&p.active>=goal){p.days++;p.streak++;p.coins+=20;return true}return false;
}
const form=p=>1-Math.min(p.missed,12)*.0025;
const level=(p,i)=>Math.min(10,Math.floor(Math.sqrt(p.skills[i]/4)));
function warmUp(p){
 if(p.driveway)return false;
 p.driveway=true;p.homeCleared=1;p.skills[0]+=16;p.skills[2]+=4;
 return true;
}
function homeLevel(p){return Math.min(homeMax,p.homeCleared+1)}
function finishHome(p,stage){
 if(stage!==homeLevel(p)||stage<=p.homeCleared)return false;
 if(stage===1)return warmUp(p);
 p.homeCleared=stage;
 p.skills[0]+=6;p.skills[2]+=6;
 return true;
}
function buy(p,i){
 if(!Number.isInteger(i)||i<0||i>3||!prices[i]||p.coins<prices[i]||p.boosts[i]>=[3,5,3,3][i])return false;
 p.boosts[i]++;p.coins-=prices[i];return true;
}
function settle(p,g){
 if(g.network||g.exhibition||g.done!==true||g.claimed||g.mode!=='match')return;
 g.claimed=true;Review.finish(p,g);
 const win=g.score[0]>g.score[1],money=win?14:5;
 J.finish(p,g,win);L.match(p,g,win);D.match(p,g,win);N.finish(p,g);
 p.coins+=money;p.played++;
 p.records.unshift([g.round,...g.score,g.stats[0].made,g.stats[0].fg,...(g.playIn?[1]:[])]);p.records.length=Math.min(40,p.records.length);
 if(win){p.wins++;if(!p.start)p.start=p.day+1;
  if(g.round===p.round&&p.round<total){if(p.round>=27)p.bracket[p.round-27]=g.score.slice();p.round++;if(p.round===total)p.cups++}}
 return money;
}
const stats=()=>({fg:0,made:0,two:0,long:0,ast:0,reb:0,to:0});
const range=(x,z)=>Math.hypot(x,z)>6.75||Math.abs(x)>6.6?2:1;
// Stagger the top and wings, keeping all three release points beyond the arc.
const base=[ [0,8.25],[-2.58,6.65],[2.58,6.65] ];
const spots=[[0,4.2],[-2.2,3.8],[2.2,3.8],[-3.4,6.45],[3.4,6.45],[0,7.65]];
// Four equal blocks. Only active time advances the circuit and every block ends on a dead ball.
function circuit(){return {seconds:0,block:0,results:[],done:false}}
function advance(c,g,seconds){
 if(!c||c.done)return false;
 c.seconds=Math.min(goal,c.seconds+seconds);
 if(c.seconds<(c.block+1)*150||g.phase!=='live'||g.jump>=0||g.read||(g.mode==='handle'&&g.cool>0))return false;
 c.results.push([g.good,g.reps]);c.block++;c.done=c.block===4;return true;
}
// Resolve body overlap in the floor plane. The handler is anchored so a
// closing defender cannot push an already released shot over the arc.
function spacePlayers(points,owner){
 const gap=.67;
 for(let sweep=0;sweep<5;sweep++){
  let moved=false;
  for(let i=0;i<points.length;i++)for(let j=i+1;j<points.length;j++){
   const a=points[i],b=points[j];
   if(!a||!b)continue;
   let dx=b.x-a.x,dz=b.z-a.z;
   const d2=dx*dx+dz*dz;
   if(d2>=gap*gap-1e-6)continue;
   const d=Math.sqrt(d2);
   if(d<1e-6){dx=1;dz=0}else{dx/=d;dz/=d}
   const part=i===owner?0:j===owner?1:.5,shift=gap-d;
   a.x-=dx*shift*part;a.z-=dz*shift*part;
   b.x+=dx*shift*(1-part);b.z+=dz*shift*(1-part);moved=true;
  }
  if(!moved)break;
 }
}
const drill=['handle','pass','shoot','guard'];
class Game{
 constructor(profile,mode='match',round=profile.round,rng=Math.random){
  this.p=profile;this.mode=mode;this.round=clamp(round,0,total-1);this.rng=rng;this.training=mode!=='match';
  this.perks=J.perks(profile);
  this.playIn=!this.training&&this.round===profile.round&&profile.journey.route;
  this.rival=J.opponent(profile,this.round);
  this.targetScore=this.playIn?7:21;
  this.book=this.training?null:Review.observe();
  this.score=[0,0];this.stats=[stats(),stats()];this.clock=this.playIn?180:600;this.elapsed=0;this.ot=null;
  this.good=0;this.reps=0;this.combo=0;this.best=0;this.sequence=0;this.events=[];
  this.attack=0;this.shooter=0;this.done=false;this.cool=0;this.feedback='';this.flash=0;
  this.side=1;this.pos=base.map(a=>[...a]);this.diff=this.training?0:this.round/(total-1)*(this.playIn ? .75 : 1);
  this.newPoss(mode==='guard'?1:0,'check');
  if(mode==='handle'){
   this.hand=-this.side;
   this.handles={set:0,level:0,best:0,perfect:0,finished:0};
   this.startSet();
  }
 }
 event(key){this.events.push(key)}
 say(msg,time=.9){this.feedback=msg;this.flash=time}
 phaseTo(name){this.phase=name;this.time=0}
 newPoss(side,how){
  this.loose=(how==='clear'||how==='board')&&this.phase==='air'?this.flight:null;
  this.sequence++;this.aiMoved=false;this.attack=side;this.how=how;this.stolen=false;this.sc=12;this.shooter=0;this.open=0;this.drive=0;
  this.assist=false;this.jump=-1;this.read=0;this.side=this.rng()<.5?-1:1;
  this.pos=base.map(a=>[...a]);this.flight=null;this.posTime=0;this.lastPass=null;
  if(this.mode==='handle')this.pos[0]=[0,7.65];
  if(this.mode==='shoot')this.pos[0]=spots[this.reps%spots.length].slice();
  if(this.daily)host.DailyCourt.place(this);
  this.cover45=!side&&!this.training&&!this.exhibition&&!this.network&&!this.studio&&this.sequence>1?this.mark45??-1:-1;
  this.plan=side&&!this.training&&!this.exhibition?Review.play(this.round,this.rng()):this.rng()<.44?'deep':this.rng()<.55?'cut':'kick';
  this.delay=this.training?2.45:2.55-this.diff*.74+this.rng()*.55;
  if(side&&!this.training&&!this.exhibition)this.delay+=Review.scout(this.round).pace;
  this.phaseTo(how==='clear'?'clear':how==='board'?'board':how==='check'&&!this.training?'check':'live');
  if(how==='board'){this.pos[0]=[this.side*1.3,1.8];this.drive=1;this.plan='putback'}
 }
 // The marker and the shot resolution use the same release interval.
 get center(){
  if(this.daily)return host.DailyCourt.spot(this).center;
  if(this.training||this.exhibition||this.sequence===1&&!this.assist&&!this.drive)return .5;
  return [.48,.6,.42,.55,.44,.58,.51][(this.sequence+3*this.shooter+2*Math.abs(this.drive)+this.round)%7];
 }
 get width(){
  const p=this.p,close=this.range===1;
  if(this.rimLab)return [.162,.14,.12][Math.floor(this.rimLab.rows.length/2)]??.12;
  if(this.daily)return host.DailyCourt.spot(this).width;
  if(this.training)return (close?.16:.108)*form(p)*(this.rack?(this.reps>=6?.51:.76):this.setGoal?.reed ? .52 : 1);
  const base=close?.075-.021*this.diff:.026-.004*this.diff;
  const space=this.open*(this.drive?.012+.002*level(p,0):.003+.00135*level(p,1));
  const skill=level(p,2)*(close?.008:.0046);
  const help=p.boosts[1]*.002+((this.used||p.boosts)[0]?.009:0);
  const touch=close?this.perks.rim:this.perks.deep+(this.shooter===1?this.perks.wing:0);
  const trap=!this.network&&!this.exhibition&&!this.studio&&!this.attack&&this.cover45>=0;
  const pattern=this.assist?1:this.drive?2:0;
  const read=trap?(this.cover45===pattern?-.003:.003):0;
  return (base+space+skill+help+touch+read)*form(p);
 }
 get canDunk(){return !!this.rimLab||this.mode==="match"&&!this.exhibition&&!this.network&&!this.attack&&!!this.drive&&!!this.open&&this.range===1&&this.how!=="board"}
 get range(){return range(...this.pos[this.shooter])}
 // Each set specifies dribbles rather than absolute directions. Keep possession
 // in the actual hand after a mistake so the next cue is still possible.
 startSet(){
  const h=this.handles;
  h.set++;h.marks=[];h.index=0;h.waiting=h.set===1||h.idle>=2;h.idle=0;
  const patterns=['CCICICCI','CLCLICCL','IICLCLIC','LCLICLII'];
  h.pattern=h.set<=4?patterns[h.set-1]:patterns[1+Math.floor(this.rng()*3)].split('').map((m,i)=>i%3===0?'CIL'[Math.floor(this.rng()*3)]:m).join('');
  h.tempo=h.set===1?[1,1,1.15,1,1.15,1,1,1]:[1.2,1,.91,1.15,1,.92,.92,1.12];
  this.cue();
 }
 cue(){
  const h=this.handles;
  h.move=h.pattern[h.index];
  this.side=h.move==='I'?this.hand:-this.hand;
  h.key=h.move==='L'?'shoot':this.side<0?'crossL':'crossR';
  h.next=h.pattern[h.index+1];
  h.nextSide=h.next==='I'?this.side:-this.side;
  h.duration=Math.max(1.02,(1.64-.095*h.level)*h.tempo[h.index]);
  this.posTime=0;
 }
 rep(key){
  const h=this.handles,correct=key===h.key,ok=correct&&this.dist<=this.window;
  const perfect=ok&&this.dist<=.065;
  if(key){
   h.waiting=false;h.idle=0;
   const dest=key==='shoot'?-this.hand:key==='crossL'?-1:1;
   h.action=key==='shoot'?'L':dest===this.hand?'I':'C';
   h.startHeight=this.dribbleHeight;
   this.oldHand=this.hand;this.hand=dest;this.handAt=this.elapsed;this.cool=.40;
  }else if(++h.idle>=2)h.waiting=true;
  const label=!key?'timing':!correct?'wrongMove':!ok?this.needle<.5?'early':'late':perfect?'perfect':'goodMove';
  this.train(0,ok);this.say(label,.44);
  if(perfect)h.perfect++;
  h.marks.push(perfect?2:ok?1:0);
  h.index++;
  if(h.index===8){
   const made=h.marks.filter(Boolean).length;
   h.score=made;h.best=Math.max(h.best,made);h.finished++;
   h.level=clamp(h.level+(made>=6?1:made<4?-1:0),0,6);
   this.phaseTo('break');this.posTime=0;
  }else this.cue();
 }
 // Both the animation and the audio use the same clock. A hand change
 // hits bottom 200 ms into the move, independently of the input frame.
 get dribbleClock(){
  const moving=this.handles||this.drive&&(!this.attack||this.exhibition)&&this.how!=='board';
  return this.elapsed-(moving&&this.handAt!=null?this.handAt+.4:0);
 }
 get dribbleCycle(){
  return this.dribbleClock/(this.handles?.58:1/1.65)+.5;
 }
 floorImpact(dt){
  if(dt<=0||dt>.15)return 0;
  const t=this.dribbleClock;
  if(t<0)return t>=-.2&&t-dt<-.2?.79:0;
  const period=this.handles?.58:1/1.65;
  if(this.dribbleCycle%1>=dt/period)return 0;
  if(this.handles)return this.handles.waiting&&this.elapsed>4?.27:.57;
  return this.attack?.44:.56;
 }
 get dribbleHeight(){
  const t=this.elapsed-(this.handAt??0);
  // One full downstroke and rebound with each move, then a steady pound dribble.
  if(this.handAt!=null&&t<.4){
   const q=t/.2;
   if(host.BallSim?.handleHeight)return host.BallSim.handleHeight(this.handles.startHeight,t);
   return q<1?this.handles.startHeight*(1-q*q):1-(2-q)**2;
  }
  const f=this.dribbleCycle%1;
  return 4*f*(1-f);
 }
 get touchShot(){return this.mode==='shoot'&&!this.rack&&!this.daily&&!this.rimLab&&!this.exhibition}
 get chargeTime(){return this.range===1?.96:1.28}
 get period(){if(this.daily)return host.DailyCourt.spot(this).period;if(this.rimLab)return 1.65-.1*Math.floor(this.rimLab.rows.length/2);return this.mode==='handle'?this.handles.duration:1.55-this.diff*.29}
 get needle(){if(this.touchShot&&this.charge!=null)return Math.min(1,Math.max(0,this.posTime-this.charge)/this.chargeTime);return (this.posTime/this.period)%1}
 get window(){return this.mode==='handle'?(.22+level(this.p,0)*.004)*form(this.p):this.width}
 get defenseWindow(){
  if(this.training)return .32*form(this.p);
  return (.14+this.perks.block+.022*level(this.p,3)+((this.used||this.p.boosts)[2]?.055:0)-.042*this.diff)*form(this.p);
 }
 get showLane(){return this.training||!this.attack||this.aiMoved||this.plan==='putback'}
 get crossWindow(){
  const extra=!this.training&&!this.exhibition&&(this.used||this.p.boosts)[3] ? .014 : 0;
  return Math.max(this.width,(.113+level(this.p,0)*.009-.041*this.diff)*form(this.p))+extra+this.perks.cross;
 }
 get recipients(){return [1,0,2].filter(j=>j!==this.shooter)}
 get dunkWindow(){return this.rimLab?this.width*.48:Math.min(.045+(this.canDunk?this.perks.rim:0),this.width*.55)}
 get dist(){return Math.abs(this.needle-this.center)}
 train(i,yes){
  this.reps++;this.combo=yes?this.combo+1:0;this.best=Math.max(this.combo,this.best);
  if(!yes)return;
  if(this.setGoal?.reed&&this.perks.extra)this.p.journey.xp[5]+=2;
  this.good++;this.p.skills[i]+=trainingXP+(this.perks.extra?1:0);
  D.train(this.p,this,i);this.p.practice[i]++;L.progress(this.p,drill[i]);
  if(this.p.practice[i]%rewards[i]===0)this.p.coins++;
 }
 act(key){
  if(this.rack?.length>=12||this.daily&&host.DailyCourt.over(this)||this.done||this.phase!=='live'||this.cool>0)return false;
  if(this.handles){
   if(!['crossL','crossR','shoot'].includes(key))return false;
   this.rep(key);return true;
  }
  const dir=key.endsWith('L')?-1:1,correct=dir===this.side;
  if(this.attack){
   if(key==='shoot'&&this.jump<0){this.jump=this.posTime;return true}
   if(key.startsWith('cross')&&this.jump<0&&(!this.read||this.mode==='guard'&&this.read!==dir)&&this.showLane){this.read=dir;this.cool=.18;this.say(correct?'cutoff':'beaten',.5);return true}
   return false;
  }
  if(key.startsWith('cross')&&this.mode==='match'&&!this.drive){
   D.scout(this,key);const ok=correct&&this.dist<=this.crossWindow;
   Review.mark(this.book,0,!correct?'side':ok?null:this.needle<this.center?'early':'late');
   this.oldHand=-this.side;this.hand=dir;this.handAt=this.elapsed;
   if(!ok){this.turnover(correct?'steal':'trap');return true}
   this.throughLegs=this.dist<=.065;
   this.p.skills[0]++;this.assist=false;this.drive=dir;this.open=1;this.say('lane');
   this.pos[this.shooter]=[clamp(this.pos[this.shooter][0]*.45+dir*1.15,-2.7,2.7),3.25];
   this.phaseTo('drive');return true;
  }
  if(key.startsWith('pass')&&['pass','match'].includes(this.mode)){
   D.scout(this,key);const target=this.recipients[dir<0?0:1];
   const ok=correct||(!this.training&&this.rng()<(.24+this.perks.pass+level(this.p,1)*.025)*form(this.p));
   const bounce=ok&&(this.training?this.reps%2===1:!!this.drive||this.shooter!==0&&target!==0);
   this.lastPass={from:this.shooter,to:target,ok,correct,bounce,duration:bounce?.56:.42};
   this.phaseTo('pass');return true;
  }
  if(key==='shoot'&&['shoot','match'].includes(this.mode)){
   D.scout(this,key);const ok=this.dist<=this.width;
   const dir=this.needle<this.center?-1:1;
   Review.mark(this.book,2,ok?null:dir<0?'early':'late',this.pos[this.shooter]);
   const error=ok?Math.round(7*this.dist/this.width):Math.min(16,8+Math.round(28*(this.dist-this.width)));
   this.release(ok,this.dist<this.dunkWindow,dir,error);return true;
  }
  return false;
 }
 turnover(msg){this.stolen=msg!=='clock';this.stats[this.attack].to++;this.say(msg);this.phaseTo('lost')}
 release(ok,clean,dir,error){
  const z=this.stats[this.attack],points=this.range;
  z.fg++;if(points===2)z.long++;
  this.flight={ok,points,clean:ok&&clean,dir,error,scored:false,ev:0};
  if(this.daily)host.DailyCourt.release(this);
  if(this.rimLab)this.flight.offset=Math.round(1000*(this.needle-this.center)*this.period);
  if(this.canDunk&&ok&&clean){
   this.flight.clean=false;
   this.flight.path=host.Finish.path(...this.pos[this.shooter]);
   this.dunks=(this.dunks||0)+1;
  }else if(this.canDunk&&host.BallSim){
   this.flight.path=host.Layup.path(...this.pos[this.shooter],this.flight);
  }else if(host.BallSim)this.flight.path=host.BallSim.courtShot(...this.pos[this.shooter],this.flight);
  this.phaseTo('air');
 }
 scoreBall(){
  const f=this.flight,z=this.stats[this.attack];if(f.scored)return;f.scored=true;N.log(this,f);
  if(f.ok){this.score[this.attack]+=f.points;z.made++;if(f.points===2)z.two++;if(this.assist)z.ast++;
   this.say(f.points===2?'two':'one');this.event('net');
  }else{this.say(this.attack?'stop':f.dir===-1?'early':'late')}
  if(!this.attack){
   if(!this.network&&!this.exhibition&&!this.studio&&f.path?.aim&&this.p.spotlight){
    const shot=this.p.spotlight.shot=L.trace(f);
    if(shot){const list=this.p.district.shots;list.unshift([shot[3],shot[1]]);if(list.length>12)list.pop()}
   }
   if(this.training)this.train(2,f.ok);else if(f.ok)this.p.skills[2]++;
  }
 }
 finishClock(){
  if(!this.ot&&this.score[0]===this.score[1]){this.ot=this.score.slice();this.newPoss(1,'check');this.say('overtime',1.8);return}
  this.done=true;this.phaseTo('done');
 }
 endFlight(){
  const f=this.flight;
  if(this.rimLab){host.RimSchool.review(this);return}
  if(this.training){this.newPoss(this.attack,'rep');return}
  if((this.ot?this.score[this.attack]-this.ot[this.attack]>=2:Math.max(...this.score)>=this.targetScore||this.clock<=0)){this.finishClock();return}
  if(f.ok){this.newPoss(1-this.attack,'clear');return}
  // Long rebounds give the wings a better chance than a short drop in traffic.
  const drop=f.path?.drop;
  const chance=drop?clamp(.11+.045*Math.hypot(drop.x,drop.z),.11,.36):.18;
  const keep=this.rng()<chance+(this.attack?-1:1)*this.perks.board;
  const side=keep?this.attack:1-this.attack;
  this.stats[side].reb++;this.newPoss(side,keep?'board':'clear');this.say(keep?'oreb':'dreb',.75)
 }
 step(dt){
  if(this.done||this.phase==='film47')return;
  this.elapsed+=dt;this.time+=dt;this.flash-=dt;this.cool-=dt;
  if(this.phase==='break'){
   if(this.time>=1.65){this.startSet();this.phaseTo('live')}
   return;
  }
  if(this.phase==='check'||this.phase==='lost'){
   if(this.time>=.85){if(this.phase==='lost')this.newPoss(1-this.attack,this.stolen?'clear':'check');else this.phaseTo('live')}return;
  }
  if(!this.training&&!this.ot)this.clock=Math.max(0,this.clock-dt);
  if(this.phase==='air'){
   const path=this.flight.path;
   const contact=path?.through??path?.ev.find(e=>e.kind==='rim'||e.kind==='board')?.u??1.07;
   if(this.time>=contact*(path?.seconds??1.2))this.scoreBall();
   if(this.time>=1.76){this.scoreBall();this.endFlight()}
   return;
  }
  if(!this.training){
   if(!this.ot&&this.clock<=0){this.finishClock();return}
   this.sc=Math.max(0,this.sc-dt);if(this.sc<=0){this.turnover('clock');return}
  }
  if(this.phase==='clear'||this.phase==='board'){if(this.time>=(this.phase==='clear'?1.42:.58))this.phaseTo('live');return}
  if(this.phase==='pass'){
   if(this.time>=(this.lastPass.duration??.42)){
    const a=this.lastPass;
    if(a.ok)this.event('catch');
    if(this.training){this.train(1,a.ok);this.say(a.ok?'pass':'steal',.6);this.shooter=a.to;this.phaseTo('catch');return}
    if(!this.exhibition)Review.mark(this.book,1,a.correct?null:'covered');
    if(!a.ok){this.turnover('steal');return}
    if(a.correct)this.p.skills[1]++;
    this.pos[a.from]=base[a.from].slice();this.shooter=a.to;this.assist=true;this.drive=0;this.open=+a.correct;this.side=this.rng()<.5?-1:1;
    this.posTime=0;this.phaseTo('live');this.say(a.correct?'open':'tight',.6);
   }return
  }
  if(this.phase==='catch'){if(this.time>.54)this.newPoss(0,'rep');return}
  if(this.phase==='drive'){if(this.time>.96){this.phaseTo('live');this.posTime=0}return}
  // Reserve enough time for the previous bounce, even at the fastest pace.
  if(this.handles&&this.cool>this.period*.23)return;
  this.posTime+=dt;
  if(this.mode==='guard'&&this.jump>=0&&this.posTime-this.jump>=.68)this.jump=-1;
  if(this.network)return;
  if(this.exhibition){this.autoPlay();return}
  if(this.attack){
   if(!this.aiMoved&&this.posTime>=this.delay*.44){
    this.aiMoved=true;
    if(this.plan==='cut'){this.pos[0]=[1.65*this.side,3.5];this.drive=this.side}
    if(this.plan==='kick'){this.lastPass={from:0,to:this.side<0?1:2,ok:true,correct:true};this.assist=true}
   }
   if(this.plan==='kick'&&this.shooter===0&&this.posTime>=this.delay*.44+.38){this.shooter=this.lastPass.to;this.event('catch')}
   if(this.posTime>=this.delay){
    const jump=this.jump>=0&&this.delay-this.jump<=this.defenseWindow;
    const read=this.read===this.side,stop=jump&&read;
    Review.mark(this.book,3,!read?'lane':this.jump<0?'jump':!jump?'early':null);
    if(this.training)this.train(3,stop);else if(stop)this.p.skills[3]++;
    const defense=level(this.p,3);
    const rate=(this.range===2?.56:.76)+this.diff*.18
      -(jump?.10+.008*defense:0)-(read?.06+.004*defense:0)-(stop?.12+.009*defense:0);
    const ok=this.training?!stop:this.rng()<clamp(rate,.05,.93);
    this.say(stop?'contest':this.jump<0?'jump':'beaten');
    this.release(ok,ok&&this.rng()<.55,this.side);
   }
  }else if(this.mode==='handle'&&this.posTime>=this.period){
   if(this.handles.waiting)this.posTime=0;else this.rep(null)
  }
 }
}
host.Tour={physical,physicalRep,shoes,wear,homeLevel,homeMax,finishHome,warmUp,trainingXP,spacePlayers,Game,clubs,total,prices,rewards,dateId,calendar,roll,load,add,form,level,buy,settle,goal,drill,range,circuit,advance};
})(typeof window==='undefined'?globalThis:window);
