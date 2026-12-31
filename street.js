/* The live match: everyone on the floor moves, thinks and gets tired. Pure rules on top of Tour.Game.
   Metres and seconds; the rim stands over 0,0 and the court opens toward +z. Players 0-2 are ours, 3-5 theirs.
   Practice uses Session below. Archived plays retain tour.js; games between people build on this file in versus.js. */
(function(root){
'use strict';
if(!root.Rival&&typeof require==='function')require('./rival.js');
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,k)=>a+(b-a)*k,far=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),R=root.Rival;
const TOP=[[0,8.05],[-4.9,5.2],[4.9,5.2]];                    // where a possession starts
const SPOTS=[[-6.1,2],[-4.95,5.2],[0,7.75],[4.95,5.2],[6.1,2]];   // corners, wings, top
const WIDE=7.1,DEEP=10.4,BACK=-.9,CLOSE=3.35;                 // the floor a foot may touch; CLOSE is layup range
const GREEN=.78;                                             // where the perfect release sits on the meter
/* 0 rim, 1 and 2 mid-range left and right, 3 to 5 deep left, centre, right */
function zone(x,z){
 const d=Math.hypot(x,z);if(d<2.5)return 0;
 if(Tour.range(x,z)===1)return x<0?1:2;
 const a=Math.atan2(x,z);return a<-.42?3:a>.42?5:4;
}
const zones=[['the rim','el aro'],['left mid-range','media distancia izquierda'],['right mid-range','media distancia derecha'],['deep left','triple izquierdo'],['deep centre','triple frontal'],['deep right','triple derecho']];
const mate=(n,a)=>({name:n,shoot:a[0],handle:a[1],guard:a[2],board:a[3],speed:a[4],nerve:a[5]??.6,aggression:.5,iq:.55,confidence:.6});
const starters=[mate('Flash',[.5,.52,.44,.4,.58]),mate('Tank',[.42,.36,.56,.62,.44])];
/* what the skill tree can add; zero for a beginner */
const dry={slip:0,far:0,run:1};
const plain={green:0,deep:0,finish:0,fatigue:0,speed:0,handle:0,ankle:0,pass:0,lob:0,steal:0,block:0,board:0,charge:0,clutch:0,hot:0,talk:0,wall:0,lungs:0,mates:0,long:0};
class Match extends Tour.Game{
 /** set: {length, team:[two mates], fx, habits, heat, style, plus} */
 constructor(profile,round,rng=Math.random,set={}){
  super(profile,'match',round,Object.assign(()=>rng(),{set}));
  this.rng=rng;
 }
 boot(){
  const set=this.rng.set||{},lv=i=>Math.min(10,Math.floor(Math.sqrt(this.p.skills[i]/4)));
  this.live=true;this.set=set;this.fx={...plain,...set.fx};
  this.weather=set.weather||'clear';this.sky=root.Weather?.kinds[this.weather]||dry;if(set.secret)this.secret=set.secret;
  if(!this.playIn&&set.length)this.targetScore=set.length;
  if(!this.playIn)this.clock=this.targetScore>15?600:this.targetScore>11?420:300;
  this.diff=clamp(this.diff*.88+(set.plus||0)*.18,0,1.35);
  this.foe=R.team(this.round,Math.min(1,this.diff),this.playIn?1:0);this.scheme=this.foe.tactic;
  const f=this.fx,me=mate('',[.42+lv(2)*.042,.44+lv(0)*.042,.42+lv(3)*.042,.46+f.board,.56+f.speed]);
  const lift=m=>({...m,shoot:m.shoot+f.mates,guard:m.guard+f.mates,handle:m.handle+f.mates,board:m.board+f.mates,speed:m.speed+f.mates*.5});
  this.cast=[me,...(set.team||starters).map(lift),...this.foe.players];
  this.floor=this.cast.map((who,i)=>({i,x:TOP[i%3][0],z:TOP[i%3][1]-(i>2?1.4:0),vx:0,vz:0,a:Math.PI,stun:0,leap:-1,air:0,gas:100,task:null,until:0,lean:0}));
  this.man=[0,1,2];this.stick=[0,0];this.habits=R.load(set.habits);this.tonight=R.load();
  this.mo=0;this.bar=[0,0];this.hot=[0,0];this.heat=set.heat||[];this.fire=Array.from({length:6},()=>[0,0]);this.streak=0;
  this.cold=0;this.meter=null;this.chat=null;this.chatAt=-40;this.log=[];
  this.tally={green:0,ankle:0,block:0,steal:0,dunk:0,oop:0,power:0,talk:0,clutch:0,stop:0,deep:0,best:0,down:0,shots:0,zones:Array.from({length:6},()=>[0,0])};
  this.lines=this.cast.map(()=>({pts:0,ast:0,reb:0,stl:0,blk:0,made:0,fg:0}));this.runs=[0,0];
 }
 // ---- who is who ----------------------------------------------------------------------------------------------------
 get off(){return 3*this.attack}
 get def(){return 3-this.off}
 get owner(){return this.off+this.shooter}
 get holder(){return this.floor[this.owner]}
 guardOf(j){return this.floor[this.def+Math.max(0,this.man.indexOf(j))]}
 get onBall(){return this.guardOf(this.shooter)}
 /** hooks for games between people: whose stick moves this man, and who sits out in a smaller game */
 stickOf(i){return i===this.mine?this.stick:null}
 out(){return false}
 bites(g){return g.stun<=0&&far(g,this.holder)<2.2&&this.rng()<.62-.42*this.cast[g.i].iq}
 /** a hand on a release that was not perfect */
 stuffs(g,near,m,perfect,contest){return !perfect&&g.stun<=0&&near<1.2&&this.rng()<(.06+.16*this.diff+.14*this.cast[g.i].guard)*(m.kind==='rim'?1.15:.7)*contest}
 runBack(){return .62}
 /** the player under your thumb */
 get mine(){return this.attack?this.onBall.i:this.owner}
 get tight(){return !this.done&&(Math.max(...this.score)>=this.targetScore-3||this.clock<=45||!!this.ot)&&Math.abs(this.score[0]-this.score[1])<=3}
 get closing(){return this.tight&&(this.stage||'')!=='check'}
 get know(){return R.read(this.habits,this.tonight,this.foe.iq)}
 get power(){return this.hot[0]>0}
 get recipients(){return [0,1,2].filter(j=>j!==this.shooter)}
 get center(){return GREEN}
 get dribbleClock(){return this.elapsed-(this.handAt!=null?this.handAt+.4:0)}
 mood(kind,side,n){this.event(kind);this.mo=clamp(this.mo+(side?-n:n),-5,5)}
 charge(side,n){
  if(this.hot[side]>0||n>0&&this.bar[side]>=100)return;
  this.bar[side]=clamp(this.bar[side]+n*(n<0?1:side?.42+.2*this.diff:.5*(1+this.fx.charge)),0,100);
  if(this.bar[side]>=100)if(side){this.bar[1]=0;this.hot[1]=11;this.event('foe-power')}else this.event('ready');
 }
 unleash(){
  if(this.bar[0]<100||this.hot[0]>0||this.done)return false;
  this.bar[0]=0;this.hot[0]=18+this.fx.long;this.floor.slice(0,3).forEach(f=>f.gas=Math.min(100,f.gas+30));this.tally.power++;this.event('power');this.say('power',1.4);return true;
 }
 // ---- possessions ---------------------------------------------------------------------------------------------------
 newPoss(side,how){
  if(!this.floor)this.boot();
  const from=this.outlet;this.outlet=null;
  this.loose=(how==='clear'||how==='board')&&this.phase==='air'?this.flight:null;
  this.sequence++;this.attack=side;this.how=how;this.stolen=false;this.sc=12;this.open=0;this.drive=0;this.assist=false;this.feed=null;
  this.jump=-1;this.read=0;this.side=this.rng()<.5?-1:1;this.flight=null;this.posTime=0;this.lastPass=null;this.meter=null;this.pick=null;this.lane=0;
  this.helpIndex=-1;this.man=[0,1,2];this.throughLegs=false;this.wind=0;this.fake=0;this.idle=0;this.cool=0;this.brain=null;this.fooled=0;
  if(how==='board'){
   this.shooter=from!=null?from%3:0;this.drive=1;
  }else{
   // The one with the ball feeds the point guard at the top; a point guard with the ball feeds the wing.
   this.shooter=0;this.from=from!=null&&(from<3)===(side===0)?from:3*side+(this.size===1?0:1);
   if(this.from===3*side&&this.size!==1)this.shooter=this.size===2||this.rng()<.5?1:2;
  }
  this.floor.forEach(f=>{f.task=null;f.until=0});
  if(how==='check'){this.floor.forEach((f,i)=>{const [x,z]=TOP[i%3],g=(i>2)!==!!side;f.x=x*(g?.8:1);f.z=g?z-1.75:z;f.vx=f.vz=0;f.stun=0})}
  this.pos=[0,1,2].map(j=>this.spotOf(j));
  this.phaseTo(how==='clear'?'clear':how==='board'?'board':how==='check'?'check':'live');
  if(side)this.think();
 }
 spotOf(j){const f=this.floor[this.off+j];return [f.x,f.z]}
 sync(){for(let j=0;j<3;j++){const f=this.floor[this.off+j];this.pos[j][0]=f.x;this.pos[j][1]=f.z}}
 // ---- chances -------------------------------------------------------------------------------------------------------
 /** how much a shot is disturbed: 0 alone, 1 smothered */
 contest(f){
  let worst=0;const d=Math.hypot(f.x,f.z)||1;
  for(let j=0;j<3;j++){
   const g=this.floor[(f.i<3?3:0)+j];if(g.stun>0)continue;
   const gap=far(f,g),front=((g.x-f.x)*-f.x+(g.z-f.z)*-f.z)/(gap*d||1);
   const up=g.leap>=0&&g.leap<.6?1.18:.8,skill=.74+.3*this.cast[g.i].guard+(g.i<3?this.fx.wall:0)+(this.hot[g.i<3?0:1]>0?.12:0);
   worst=Math.max(worst,clamp((2.15-gap)/1.45,0,1)*(.55+.45*clamp(front+.35,0,1))*up*skill);
  }
  return clamp(worst,0,1);
 }
 isHot(z){const h=this.heat[z]||[0,0],n=this.fire[z];return n[0]>=2&&n[0]/n[1]>=.6||h[1]>=8&&h[0]/h[1]>=[.62,.5,.5,.42,.42,.42][z]}
 /** width of the green on the shot meter, as a share of the meter */
 greenFor(f,kind){
  const c=this.cast[f.i],me=f.i<3?this.fx:plain,z=zone(f.x,f.z),d=Math.hypot(f.x,f.z),contest=this.contest(f);
  const base=kind==='rim'?.185:d<4.6?.128:this.range===1?.108:clamp(.09-(d-6.75)*.03,.03,.09);
  let w=base*(.62+.86*c.shoot)*(1-.7*contest)*(1-.32*(1-f.gas/100)*(1-me.fatigue));
  w+=me.green+(this.range===2?me.deep:0)+(kind==='rim'?me.finish:0)+(this.isHot(z)&&f.i===0?.012+me.hot:0);
  w*=1+.03*(f.i<3?this.mo:-this.mo);
  if(f.i<3&&this.power)w*=1.42;
  if(f.i<3&&this.tight)w*=.9+me.clutch;
  if(this.assist&&this.posTime<1.6)w*=1.18+me.pass;
  if(kind!=='rim'&&d>4.6)w*=1-this.sky.far*(d>6.75?2:1);
  return clamp(w*(.985+.015*form(this.p)),.022,.34);
 }
 get width(){return this.meter?this.meter.green/2:.05}
 get range(){return Tour.range(...this.pos[this.shooter])}
 get canDunk(){const h=this.holder,d=Math.hypot(h.x,h.z);return d<3.15&&h.z>-.1&&h.gas>16&&this.contest(h)<(this.power?.86:.62)}
 // ---- the thumb -----------------------------------------------------------------------------------------------------
 /** keys: hold, shoot, move, pass, pick, jump, steal, power; the old left and right names still work */
 act(key){
  if(this.done)return false;
  if(key==='power')return this.unleash();
  const side=key.endsWith('L')?-1:key.endsWith('R')?1:0;
  if(side)key=key.slice(0,-1);
  if(this.attack)return this.defend(key==='shoot'||key==='hold'?'jump':key==='cross'||key==='move'?'steal':key);
  if(this.phase==='pass'&&this.lastPass?.lob&&(key==='hold'||key==='shoot'))return this.slam();
  if(this.phase==='air'&&(key==='jump'||key==='hold')){return this.box(this.floor[this.owner])}
  if(this.phase!=='live')return false;
  if(key==='hold')return this.windUp();
  if(key==='shoot'){if(!this.meter){this.windUp();return !!this.meter}return this.letGo()}
  if(key==='move'||key==='cross')return this.meter?this.pump():this.shake(side);
  if(this.meter)return false;
  if(key==='pass')return this.dish(side);
  if(key==='pick')return this.callPick();
  return false;
 }
 windUp(){
  const h=this.holder;if(this.meter||h.stun>0||this.cool>.12)return false;
  const d=Math.hypot(h.x,h.z),kind=d<CLOSE&&h.z>-.2?'rim':'jump';
  this.meter={approach:Math.hypot(h.vx,h.vz),t:0,kind,span:(kind==='rim'?.52:.66)+(d>6.6?.05:0),green:this.greenFor(h,kind),from:[h.x,h.z]};
  return true;
 }
 letGo(late=false){
  const m=this.meter,h=this.holder;if(!m)return false;
  const at=late?1.06:m.t/m.span,miss=Math.max(0,Math.abs(at-GREEN)-m.green/2),perfect=miss===0,contest=this.contest(h),two=this.range===2;
  const pressure=1-.55*contest;
  const p=perfect?1:clamp((m.kind==='rim'?.66:two?.34:.47)*(.7+.6*this.cast[h.i].shoot)*pressure-miss*(m.kind==='rim'?1.4:2),.02,.8);
  const ok=perfect||this.rng()<p,dir=at<GREEN?-1:1,error=ok?perfect?Math.round(3*Math.abs(at-GREEN)/(m.green/2)):6:Math.min(16,8+Math.round(26*miss+3*contest));
  root.District.scout(this,'shoot');
  R.note(this.tonight,m.kind==='rim'?'rim':two?'deep':'mid');
  root.MatchReview.mark(this.book,2,perfect?null:dir<0?'early':'late',[h.x,h.z]);
  this.drive=m.kind==='rim'?this.drive||Math.sign(h.x)||1:0;this.open=contest<.35?1:0;this.meter=null;
  const g=this.onBall;
  const approach=m.approach||0,traits=this.cast[h.i],stop=this.cast[g.i];
  const contact=m.kind==='rim'&&g.stun<=0&&far(h,g)<1.32&&contest>.34&&h.gas>16&&approach>1.8&&Math.hypot(h.x,h.z)<2.65;
  if(contact&&miss<.09){
   const lift=traits.speed*.55+traits.board*.45,strength=traits.board*.65+traits.guard*.35;
   const odds=clamp(.17+.25*lift+.24*strength+.055*approach+.17*h.gas/100-.31*stop.guard-.2*contest-2*miss+(perfect?.14:0),.08,.91);
   const roll=this.rng();
   if(roll>odds&&(g.leap>=0||roll>.85)){this.swat(g.i,{at,contest});return true}
   const made=roll<=odds;
   this.release(made,false,dir,made?0:14,{kind:'rim',perfect:perfect&&made,at,contest,dunk:made,poster:made,approach});return true
  }
  if(this.stuffs(g,far(h,g),m,perfect,contest)){this.swat(g.i,{at,perfect,contest});return true}
  this.release(ok,perfect,dir,error,{kind:m.kind,perfect,at,contest,approach});return true;
 }
 slam(){
  const a=this.lastPass;if(a.tap!=null||!a.ok)return false;
  a.tap=this.time-a.duration;if(Math.abs(a.tap)>.34){a.tap=null;return false}
  this.event('tap');return true;
 }
 pump(){this.meter=null;this.cool=.28;this.fake=.34;const g=this.onBall;
  if(this.bites(g)){g.leap=0;g.stun=.62;g.fly=true;this.event('fooled');this.say('fooled',.8)}
  return true;
 }
 /** change of hands: a burst to the other side; a guard leaning the wrong way loses the feet */
 shake(side){
  const h=this.holder,c=this.cast[h.i];if(this.cool>0||h.stun>0)return false;
  const [sx]=this.stick,was=this.hand??-this.side;
  const dir=side||(Math.abs(sx)>.35?(Math.sign(sx)===Math.sign(h.vx)&&Math.abs(h.vx)>1.4?-Math.sign(h.vx):Math.sign(sx)):-was)||1;
  this.oldHand=was;this.hand=dir;this.side=-dir;this.handAt=this.elapsed;this.throughLegs=this.rng()<.45;
  root.District.scout(this,dir<0?'crossL':'crossR');R.note(this.tonight,dir<0?'left':'right');R.note(this.tonight,'move');
  const spam=clamp(1-(this.elapsed-(this.moveAt??-9))/1.5,0,1);this.moveAt=this.elapsed;
  const tired=1-h.gas/100,g=this.onBall,gap=far(g,h),lean=g.vx*-dir,reach=gap<1.5&&g.stun<=0;
  const quick=4.5+1.3*c.handle+(h.i<3?this.fx.handle:0)*4;
  h.vx=dir*quick*(1-.3*tired);h.vz=Math.min(h.vz,-1.1);h.gas=Math.max(0,h.gas-5);this.cool=.34;this.burst=.36;
  // Hand on the ball: close guard, repeated moves, tired legs.
  const risk=reach&&(!this.network||g.reach>0)?clamp(.02+.035*this.diff+.26*spam+.12*tired+.1*(this.cast[g.i].guard-c.handle)-(h.i<3?this.fx.handle:0)-(this.power?.05:0),.01,.5)*clamp((1.55-gap)/.6,0,1):0;
  if(this.rng()<risk){root.MatchReview.mark(this.book,0,'late');this.rob(g.i);return true}
  root.MatchReview.mark(this.book,0,null);if(h.i===0)this.p.skills[0]++;
  const guess=this.know.side*dir>.28?.16:0;
  const chance=gap<2.3&&g.stun<=0&&lean>.7?clamp(.02+.05*lean+.22*c.handle+(h.i<3?this.fx.ankle:0)-.32*this.cast[g.i].iq-guess-.2*spam+(this.power?.18:0)+this.sky.slip,.04,.85):0;
  if(this.rng()<chance){
   g.stun=1.25;g.fall=1;g.vx=-dir*1.6;g.vz=-.4;this.tally.ankle++;this.mood('ankle',0,1.4);this.charge(0,20);this.say('ankle',1.3);this.brag=this.elapsed;
  }else if(gap<2.6&&g.stun<=0){g.late=.2+.26*c.handle*(1-.5*this.cast[g.i].iq)-guess*.6;g.vx*=.55}
  return true;
 }
 /** pass to the man you point at, or to the one with the most room */
 dish(side=0){
  const f=this.floor[this.off+this.aim(side)],h=this.holder;root.District.scout(this,f.x<h.x?'passL':'passR');R.note(this.tonight,'pass');
  return this.throwTo(f.i%3,this.isOpenCut(f));
 }
 /** who gets the next pass, 0 to 2 */
 aim(side=0){
  const h=this.holder,[sx,sz]=this.stick,aim=Math.hypot(sx,sz)>.35;let best=null,top=-1e9;
  for(const j of this.recipients){
   const f=this.floor[this.off+j],d=far(f,h)||1,room=this.room(f);
   let v=Math.min(room,3)*.8-Math.abs(d-4.5)*.06+(this.isOpenCut(f)?2.2:0);
   if(this.calls?.[f.i]>this.elapsed-2.4)v+=1.7;
   if(aim)v+=2.6*((f.x-h.x)*sx+(f.z-h.z)*sz)/(d*Math.hypot(sx,sz));
   if(side)v+=side===Math.sign(f.x-h.x)?3:-3;
   if(v>top){top=v;best=j}
  }
  return best;
 }
 isOpenCut(f){return Math.hypot(f.x,f.z)<3&&f.z>-.2&&['cut','roll'].includes(f.task)&&Math.hypot(f.x-this.holder.x,f.z-this.holder.z)>2.6}
 room(f){let m=9;for(let j=0;j<3;j++){const g=this.floor[(f.i<3?3:0)+j];if(g.stun<=0)m=Math.min(m,far(f,g))}return m}
 throwTo(j,lob){
  const h=this.holder,f=this.floor[this.off+j],us=!this.attack,net=this.network,d=far(h,f);
  const duration=lob?clamp(.97+d*.023,1.02,1.2):clamp(d/11.5,.26,.72),c=this.cast[h.i];
  // Where the ball will meet the catcher; a runner is led.
  const goal={x:clamp(f.x+f.vx*duration*.55,-WIDE,WIDE),z:clamp(f.z+f.vz*duration*.55,.3,DEEP)};
  let thief=null;
  for(let k=0;k<3;k++){
   const g=this.floor[this.def+k];if(g.stun>0)continue;
   const L=d||1,ux=(goal.x-h.x)/L,uz=(goal.z-h.z)/L,s=(g.x-h.x)*ux+(g.z-h.z)*uz;
   if(s<.8||s>L-.25)continue;
   const off=Math.abs((g.x-h.x)*uz-(g.z-h.z)*ux);
   const reach=(lob?.2:.42)+(us&&!net?.1*this.diff+.12*this.know.deny:.08*this.cast[g.i].guard+this.fx.steal*.6)+((net?g.reach>0:g.i===this.mine&&this.reaching>0)?.3:0);
   if(off<reach&&this.rng()<(net?.36+(g.reach>0?.2:0)-.12*c.handle:us?.32+.22*this.diff-.22*c.handle-this.fx.pass:.3+.35*this.cast[g.i].guard)){thief=g.i;break}
  }
  this.lastPass={from:h.i%3,to:j,ok:thief==null,correct:thief==null,thief,bounce:!lob&&thief==null&&d<6&&this.room(h)<1.5,duration,lob,goal};
  if(us)root.MatchReview.mark(this.book,1,thief==null?null:'covered');
  if(lob){R.note(this.tonight,'lob');f.task='rise'}
  this.pick=null;this.feed=h.i;this.phaseTo('pass');return true;
 }
 callPick(){
  if(this.pick||this.phase!=='live')return false;
  const h=this.holder,near=this.recipients.map(j=>this.floor[this.off+j]).sort((a,b)=>far(a,h)-far(b,h)-(this.cast[a.i].board-this.cast[b.i].board))[0];
  const dir=Math.abs(this.stick[0])>.3?Math.sign(this.stick[0]):h.x>1?-1:h.x<-1?1:this.rng()<.5?-1:1;
  near.task='pick';near.until=this.elapsed+3.4;this.pick={who:near.i,dir,at:0};this.event('pick');return true;
 }
 // ---- defence -------------------------------------------------------------------------------------------------------
 defend(key){
  const g=this.onBall,h=this.holder;
  if(this.phase==='air'&&key==='jump')return this.box(g);
  if(!['live','pass'].includes(this.phase)||g.stun>0)return false;
  if(key==='jump'){if(g.leap>=0)return false;g.leap=0;g.gas=Math.max(0,g.gas-5);this.jump=this.posTime;return true}
  if(key==='steal'){
   if(this.cool>0||g.leap>=0)return false;
   this.cool=.75;this.reaching=.3;g.reach=.3;if(this.phase!=='live'||this.wind>0)return true;
   const d=far(g,h),open=this.elapsed-(this.handAt??-9)<.42;
   const p=d>1.75?0:clamp(.1+.38*(open?1:0)+.2*(this.cast[g.i].guard-this.cast[h.i].handle)+this.fx.steal+(this.power?.08:0)+this.sky.slip-(d-1)*.18,.03,.72);
   if(this.rng()<p){root.MatchReview.mark(this.book,3,null);this.rob(g.i);return true}
   root.MatchReview.mark(this.book,3,'early');g.stun=.42;this.say('reach',.6);return true;
  }
  if(key==='switch'||key==='pass'){
   // Hand the ball carrier over to the closest other defender.
   const next=[0,1,2].map(k=>this.floor[this.def+k]).filter(x=>x!==g).sort((a,b)=>far(a,h)-far(b,h))[0],a=g.i%3,b=next.i%3;
   [this.man[a],this.man[b]]=[this.man[b],this.man[a]];return true;
  }
  return false;
 }
 box(f){if(f.leap>=0||f.boxed||f.stun>0)return false;f.gas=Math.max(0,f.gas-4);f.boxed=true;f.leap=0;return true}
 rob(i){
  const side=i<3?0:1;this.lines[i].stl++;this.outlet=i;this.meter=null;this.lost=i;
  if(side===0){this.tally.steal++;this.charge(0,25);this.mood('steal',0,1);this.p.skills[3]++;this.brag=this.elapsed}
  else{this.charge(1,22);this.charge(0,-15);this.mood('stolen',1,1)}
  this.turnover('steal');
 }
 // ---- flights -------------------------------------------------------------------------------------------------------
 release(ok,clean,dir,error,how={}){
  const h=this.holder,z=this.stats[this.attack],points=this.range,B=root.BallSim,x=h.x,zz=Math.max(h.z,.05);
  h.gas=Math.max(0,h.gas-4);z.fg++;this.lines[h.i].fg++;if(points===2)z.long++;
  const f=this.flight={ok,points,clean:ok&&clean,dir,error,scored:false,ev:0,who:h.i,perfect:!!how.perfect,when:how.at,contest:how.contest??0,zone:zone(x,zz),kind:how.kind};
  if(how.dunk||how.kind==='rim'&&ok&&(how.perfect||how.slam)&&this.canDunk){
   f.poster=!!how.poster;
   f.style=this.how==='board'&&this.posTime<1?'putback':zz<.85?'reverse':how.approach>3.7?'tomahawk':f.poster||this.cast[h.i].board>.62?'two':'one';
   f.clean=false;f.path=root.Finish.path(x,zz,f.style);f.dunk=true;
  }else if(how.kind==='rim'&&Math.hypot(x,zz)<CLOSE+.4){f.style=zz<.92?'reverseLay':Math.abs(h.vx)>1.25?'euro':'float';f.path=root.Layup.path(x,zz,f)}
  else f.path=B.courtShot(x,zz,f);
  h.vx=h.vz=0;h.x=x;h.z=zz;this.sync();
  this.floor.forEach(o=>o.boxed=false);
  if(how.perfect&&!this.attack){this.tally.green++;this.event('green')}
  this.phaseTo('air');
 }
 /** a blocked shot keeps real flight: the hand sends the ball back over the floor */
 swat(by,how={}){
  const h=this.holder,g=this.floor[by],d=Math.hypot(h.x,h.z)||1,points=this.range;
  const a=Math.atan2(h.x-g.x,h.z-g.z)+(this.rng()-.5)*1.3,speed=2.6+this.rng()*2.4;
  this.stats[this.attack].fg++;this.lines[h.i].fg++;this.lines[by].blk++;
  const s=[h.x-.33*h.x/d,2.42,h.z-.33*h.z/d],v=[Math.sin(a)*speed,1.4+this.rng()*1.6,Math.cos(a)*speed],path=swatPath(s,v);
  this.flight={ok:false,points,clean:false,dir:1,error:16,scored:false,ev:0,who:h.i,blocked:by,path,s,v,contest:1,zone:zone(h.x,h.z),when:how.at};
  h.vx=h.vz=0;g.leap=Math.max(g.leap,.12);this.floor.forEach(o=>o.boxed=false);
  if(by<3){this.tally.block++;this.charge(0,25);this.mood('block',0,1.4);this.p.skills[3]+=2;this.brag=this.elapsed}
  else{this.charge(1,22);this.mood('blocked',1,1.2)}
  this.say(by<3?'block':'blocked',1.1);this.phaseTo('air');
 }
 scoreBall(){
  const f=this.flight;if(f.scored)return;
  super.scoreBall();
  const us=!this.attack,line=this.lines[f.who],n=f.ok?1:0;
  if(f.who===0&&f.blocked==null){this.tally.shots++;this.tally.zones[f.zone][1]++;this.tally.zones[f.zone][0]+=n;this.fire[f.zone][1]++;this.fire[f.zone][0]=n?this.fire[f.zone][0]+1:0;if(!n)this.fire[f.zone][1]=0}
  if(f.ok){
   line.pts+=f.points;line.made++;this.streak=us?this.streak+1:0;this.tally.best=Math.max(this.tally.best,this.streak);
   this.runs[this.attack]+=f.points;this.runs[1-this.attack]=0;
   if(us){if(f.poster){
     // Store only the release geometry for the in-game replay.
     this.poster62=[this.round,Math.round(this.holder.x*100)+800,Math.round(this.holder.z*100)+200,Math.round(this.onBall.x*100)+800,Math.round(this.onBall.z*100)+200,Math.max(0,['one','two','tomahawk','reverse','putback'].indexOf(f.style))];this.tally.posters=(this.tally.posters||0)+1;this.charge(0,20)}this.charge(0,(f.perfect?20:9)+(f.dunk?12:0)+(this.assist?8:0));this.mood(f.dunk?'dunk':f.points===2?'two':'make',0,f.dunk?1.3:.8);
    if(f.dunk){this.tally.dunk++;this.brag=this.elapsed}if(f.lob&&f.dunk)this.tally.oop++;if(f.points===2){this.tally.deep++;this.brag=this.elapsed}if(this.tight)this.tally.clutch++}
   else{this.charge(1,16);this.mood('against',1,.9)}
   if(this.assist&&this.feed!=null&&this.feed!==f.who)this.lines[this.feed].ast++;
   this.say(f.dunk?f.lob?'oop':'dunk':f.points===2?'two':'one',1.1);
  }else if(f.blocked==null){
   if(us){this.mo=clamp(this.mo-.35,-5,5)}else{this.tally.stop++;this.charge(0,8);this.mood('stop',0,.5);
    if(f.contest>.45&&this.onBall.i<3){this.p.skills[3]++;root.MatchReview.mark(this.book,3,null)}}
  }
  this.tally.down=Math.max(this.tally.down,this.score[1]-this.score[0]);
 }
 endFlight(){
  const f=this.flight;
  if(this.ot?this.score[this.attack]-this.ot[this.attack]>=2:Math.max(...this.score)>=this.targetScore||this.clock<=0){this.finishClock();return}
  if(f.ok){this.outlet=this.crashers(3-this.off,f.path.drop)[0].i;this.newPoss(1-this.attack,'clear');return}
  // The closest hands win the ball most of the time; strength and a timely jump help.
  const d=f.path.drop,spot={x:clamp(d.x,-WIDE,WIDE),z:clamp(d.z,.2,DEEP)};let sum=0;
  const w=this.floor.map(o=>{if(this.out(o.i)||o.stun>0)return 0;const v=(.35+this.cast[o.i].board+(o.i<3?this.fx.board:0)+(o.boxed&&o.leap>=0&&far(o,spot)<2.4?(1.1+this.cast[o.i].board)*clamp(1-Math.abs(o.leap-.38)/.38,0,1):0))/(.25+far(o,spot)**2);sum+=v;return v});
  let pick=this.rng()*sum,i=0;while(i<5&&(pick-=w[i])>0)i++;
  const side=i<3?0:1,keep=side===this.attack;
  this.stats[side].reb++;this.lines[i].reb++;this.outlet=i;
  if(side===0){this.p.skills[3]+=keep?1:0;this.charge(0,keep?12:6)}else if(this.network)this.charge(1,keep?12:6);
  this.newPoss(side,keep?'board':'clear');this.say(keep?'oreb':'dreb',.75);
 }
 // ---- time ----------------------------------------------------------------------------------------------------------
 step(dt){
  if(this.done)return;
  this.elapsed+=dt;this.time+=dt;this.flash-=dt;this.cool-=dt;this.reaching=(this.reaching||0)-dt;this.fake=Math.max(0,(this.fake||0)-dt);this.burst=Math.max(0,(this.burst||0)-dt);this.cold=Math.max(0,this.cold-dt);
  for(const s of [0,1])if(this.hot[s]>0){this.hot[s]-=dt;if(this.hot[s]<=0){this.hot[s]=0;if(!s)this.event('fade')}}
  this.mo-=Math.sign(this.mo)*Math.min(Math.abs(this.mo),dt*.035);
  if(this.chat&&this.elapsed>this.chat.until)this.chat=null;
  for(const f of this.floor){
   f.stun=Math.max(0,f.stun-dt);f.late=Math.max(0,(f.late||0)-dt);f.reach=Math.max(0,(f.reach||0)-dt);if(f.stun<=0)f.fall=f.fly=0;
   if(f.leap>=0){f.leap+=dt;if(f.leap>.78)f.leap=-1}
   const pace=Math.hypot(f.vx,f.vz),us=f.i<3;
   f.gas=clamp(f.gas+dt*(pace>3.6?-(this.stickOf(f.i)?4.2:1.6)*(1-(us?this.fx.lungs:0)):pace>1.5?1.1:4.6),0,100);
  }
  const was=this.phase;this.move(dt);this.sync();
  if(was==='check'||was==='lost'){
   if(this.time>=(was==='lost'?.7:.85))if(was==='lost')this.newPoss(1-this.attack,this.stolen?'clear':'check');else{this.phaseTo('live');this.greet()}
   return;
  }
  if(!this.ot)this.clock=Math.max(0,this.clock-dt);
  if(was==='air'){
   const p=this.flight.path,hit=p.through??p.ev.find(e=>e.kind==='rim'||e.kind==='board')?.u??1.07;
   if(this.time>=hit*p.seconds)this.scoreBall();
   if(this.time>=(this.flight.blocked!=null?1.5:1.76)){this.scoreBall();this.endFlight();this.greet()}
   return;
  }
  if(!this.ot&&this.clock<=0&&was!=='pass'){this.finishClock();return}
  if(was==='clear'||was==='board'){if(this.time>=(was==='clear'?.8+this.runBack():.5)){this.phaseTo('live');if(was==='clear')this.lastPass=null}return}
  this.sc=Math.max(0,this.sc-dt);if(this.sc<=0&&!this.meter){this.outlet=null;this.turnover('clock');this.charge(1-this.attack,8);return}
  if(was==='pass'){if(this.time>=this.lastPass.duration)this.arrive();return}
  this.posTime+=dt;
  if(this.meter){this.meter.t+=dt;if(this.meter.t>=this.meter.span*1.06+(this.grace||0))this.letGo(true)}
  if(this.attack)this.command(dt);
 }
 arrive(){
  const a=this.lastPass,us=!this.attack||this.network,f=this.floor[this.off+a.to];
  // The tap for an alley-oop may come a moment after the catch.
  if(a.ok&&a.lob&&us&&a.tap==null&&this.time<a.duration+.12+(this.grace||0))return;
  if(!a.ok){this.lost=a.thief;this.rob(a.thief);return}
  this.event('catch');if(us)this.p.skills[1]++;
  this.shooter=a.to;this.assist=true;this.drive=0;this.open=1;this.posTime=0;this.cool=0;this.hand=null;this.handAt=null;f.task=null;this.side=f.x<0?-1:1;this.sync();
  if(a.lob){
   const hit=a.tap!=null&&Math.abs(a.tap)<=.13+this.fx.lob,contest=this.contest(f);
   this.phaseTo('live');this.drive=Math.sign(f.x)||1;
   const ok=hit||this.rng()<(a.tap!=null?.6:.5)*(1-.4*contest);
   this.release(ok,hit,1,ok?0:10,{kind:'rim',perfect:hit&&us,dunk:hit,slam:hit,contest});this.flight.lob=true;if(hit)this.event('oop');return;
  }
  if(!us&&this.brain)this.think(true);
  this.phaseTo('live');this.say(this.contest(f)<.3?'open':'tight',.6);
 }
 finishClock(){
  if(!this.ot&&this.score[0]===this.score[1]){this.ot=this.score.slice();this.outlet=null;this.newPoss(1,'check');this.say('overtime',1.8);return}
  this.done=true;this.phaseTo('done');
 }
 // ---- talk ----------------------------------------------------------------------------------------------------------
 /** two lines to choose from after a big play; the game does not wait */
 greet(){
  if(this.session||this.brag==null||this.elapsed-this.brag>3||this.elapsed-this.chatAt<24||this.done)return;
  this.brag=null;this.chatAt=this.elapsed;const to=3+Math.floor(this.rng()*3);
  this.chat={to,until:this.elapsed+4.6,line:Math.floor(this.rng()*4)};this.event('chat');
 }
 /** 0 lifts your own team; 1 tests the nerve of the rival, and can backfire */
 speak(i){
  const c=this.chat;if(!c)return null;this.chat=null;this.tally.talk++;
  if(!i){this.mo=clamp(this.mo+.8,-5,5);this.charge(0,5);return {kind:'lift',line:c.line}}
  const who=this.cast[c.to],shaken=this.rng()<clamp(.86-.75*who.nerve+this.fx.talk+.03*this.mo,.08,.92);
  if(shaken){this.cold=26;this.mo=clamp(this.mo+1.2,-5,5);this.charge(0,8);this.mood('shaken',0,.2)}else{this.mo=clamp(this.mo-1.1,-5,5);this.charge(1,18);this.event('backfire')}
  return {kind:shaken?'shaken':'backfire',line:c.line,who:who.name,to:c.to};
 }
 // ---- legs ----------------------------------------------------------------------------------------------------------
 seek(f,x,z,top,dt,grip=11){
  const dx=x-f.x,dz=z-f.z,d=Math.hypot(dx,dz),want=Math.min(top,d*4.2);
  this.push(f,d>.02?dx/d*want:0,d>.02?dz/d*want:0,dt,grip);
 }
 push(f,vx,vz,dt,grip){
  // Airborne players carry takeoff velocity. Regain traction during landing.
  const air=f.leap>.032&&f.leap<.556,land=f.leap>=.556&&f.leap<.74;
  const speed=Math.hypot(f.vx,f.vz),dot=f.vx*vx+f.vz*vz;
  const braking=dot<0||(!vx&&!vz);
  const traction=air?.14:land?.55+2.44*(f.leap-.556):1;
  const ax=vx-f.vx,az=vz-f.vz,l=Math.hypot(ax,az);
  const m=grip*dt*traction*(braking?1+.13*Math.min(1,speed/4):1);
  if(l>m){f.vx+=ax/l*m;f.vz+=az/l*m}else{f.vx=vx;f.vz=vz}
 }
 top(f){const c=this.cast[f.i],us=f.i<3;return (3.75+1.25*c.speed)*(.8+.2*Math.min(1,f.gas/45))*(this.hot[us?0:1]>0?1.1:1)*this.sky.run}
 move(dt){
  const F=this.floor,off=this.off,def=this.def,air=this.phase==='air',h=F[this.owner],still=this.phase==='check'||this.done;
  this.helpIndex=this.readDrive(h);
  for(const f of F){
   if(this.out(f.i))continue;
   if(still){this.push(f,0,0,dt,30);continue}
   if(f.stun>0){this.push(f,0,0,dt,f.fall?5:9);continue}
   if(f.i>=off&&f.i<off+3)this.attackMove(f,h,dt,air);else this.guardMove(f,h,dt,air);
  }
  for(const f of F)if(!this.out(f.i)){
   const x=f.x+f.vx*dt,z=f.z+f.vz*dt;
   f.x=clamp(x,-WIDE,WIDE);f.z=clamp(z,BACK,DEEP);
   if(x!==f.x)f.vx=0;
   if(z!==f.z)f.vz=0;
  }
  this.bodies(h,air);
  for(const f of F){
   // Shoulders: the ball looks at the rim, guards look at their man, everyone else at the ball when standing.
   const pace=Math.hypot(f.vx,f.vz),guard=f.i>=def&&f.i<def+3;let a;
   if(f===h&&!air&&this.phase!=='clear'){const rim=Math.atan2(-f.x,-f.z);a=pace>1.6&&!this.meter?mixAngle(rim,Math.atan2(f.vx,f.vz),.62):rim}
   else if(guard&&!air&&this.phase==='live'){const m=F[off+this.man[f.i-def]];a=Math.atan2(m.x-f.x,m.z-f.z);if(pace>3.4)a=mixAngle(a,Math.atan2(f.vx,f.vz),.55)}
   else if(pace>1.7)a=Math.atan2(f.vx,f.vz);
   else a=Math.atan2(h.x-f.x,h.z-f.z);
   if(air&&f===h)a=Math.atan2(-f.x,-f.z);
   const turn=Math.atan2(Math.sin(a-f.a),Math.cos(a-f.a)),most=dt*(f===h?13:10);f.a+=clamp(turn,-most,most);
  }
 }
 attackMove(f,h,dt,air){
  const top=this.top(f),j=f.i%3;
  if(this.phase==='clear'){const [x,z]=TOP[j];const p=this.loose?.path.drop;if(f.i===this.from&&this.time<this.runBack()){if(p)this.seek(f,clamp(p.x,-WIDE,WIDE),clamp(p.z+.3,.3,DEEP),5.4,dt,22);else this.push(f,0,0,dt,14)}else this.seek(f,x,z,7.2,dt,24);return}
  if(this.phase==='lost'){this.push(f,0,0,dt,8);return}
  if(this.phase==='board'){if(f===h)this.push(f,0,0,dt,22);else this.space(f,h,top,dt);return}
  if(air){
   if(f===h){
    const stick=this.stickOf(f.i);
    if(stick&&this.time>.76&&!this.flight.dunk&&!this.flight.path.layup)this.push(f,stick[0]*top,stick[1]*top,dt,13);
    else f.vx=f.vz=0;return
   }
   const p=this.flight.path.drop,near=this.crash(f,p);
   if(near<2)this.seek(f,clamp(p.x,-6,6)+(near?.7:0),clamp(p.z,.4,7)+.5,top,dt);else this.seek(f,TOP[0][0],6.6,top*.7,dt);return;
  }
  if(f===h){
   if(this.phase==='pass'){this.push(f,f.vx*.3,f.vz*.3,dt,10);return}
   if(this.meter){const rim=this.meter.kind==='rim',d=Math.hypot(f.x,f.z)||1;this.push(f,rim&&d>1.25?-f.x/d*2.9:0,rim&&d>1.25?-f.z/d*2.9:0,dt,rim?16:19);return}
   const thumb=this.stickOf(f.i);
   if(thumb){
    if(this.burst>0){this.push(f,f.vx,f.vz,dt,4);return}
    const [x,z]=thumb,l=Math.hypot(x,z),k=l>.12?Math.min(1,l)/l:0;
    this.push(f,x*k*top*.96,z*k*top*.96,dt,15);
   }else this.brainMove(f,top,dt);
   return;
  }
  if(this.phase==='pass'&&f.i===off(this)+this.lastPass.to){const g=this.lastPass.goal;this.seek(f,g.x,g.z,top,dt,16);return}
  const own=this.stickOf(f.i),lean=own?Math.hypot(...own):0;
  if(lean>.14&&['live','pass'].includes(this.phase)&&f.task!=='rise'){
   if(this.pick?.who===f.i)this.pick=null;f.task=null;f.until=this.elapsed+.5;const k=Math.min(1,lean)/lean;this.push(f,own[0]*k*top,own[1]*k*top,dt,15);return;
  }
  if(this.pick&&this.pick.who===f.i){this.screen(f,h,top,dt);return}
  this.space(f,h,top,dt);
 }
 screen(f,h,top,dt){
  const g=this.onBall,p=this.pick;
  if(this.elapsed>f.until||this.phase!=='live'){f.task='roll';f.until=this.elapsed+2.2;this.pick=null;return}
  if(!p.at){
   const x=g.x+p.dir*.72,z=g.z+.12;this.seek(f,x,z,top*1.12,dt,17);
   if(Math.hypot(f.x-x,f.z-z)<.3){p.at=this.elapsed;this.event('set');
    // Switching clubs swap the men at once.
    if(!this.attack&&!this.network&&(this.scheme.id==='switch'||this.rng()<.2*this.foe.iq)){const a=g.i-this.def,b=this.man.indexOf(f.i%3);[this.man[a],this.man[b]]=[this.man[b],this.man[a]];this.guardOf(this.shooter).late=.3}}
   return;
  }
  this.push(f,0,0,dt,30);
  if(this.elapsed-p.at>1.15||far(f,h)>3.4){f.task='roll';f.until=this.elapsed+2.4;this.pick=null}
 }
 /** players without the ball: wide when it is driven, a cut when nobody looks, always away from each other */
 space(f,h,top,dt){
  if((f.task==='cut'||f.task==='roll')&&this.elapsed<f.until){
   const side=Math.sign(f.x)||1,x=side*.85,z=1.35;this.seek(f,x,z,top*1.04,dt,13);return;
  }
  if(f.task==='rise')return;
  if(!f.spot||this.elapsed>f.until){
   const mate=this.floor[this.off+3-this.shooter-f.i%3],inside=Math.hypot(h.x,h.z)<4.6;let best=0,top2=-1e9;
   SPOTS.forEach(([x,z],k)=>{
    const o=mate.spot;let v=Math.min(5,Math.hypot(x-h.x,z-h.z))-.38*Math.hypot(x-f.x,z-f.z);
    if(o!=null&&Math.hypot(SPOTS[o-1][0]-x,SPOTS[o-1][1]-z)<2.6)v-=5;if(inside&&(k===0||k===4))v+=1.2;
    if(v>top2){top2=v;best=k+1}
   });
   const g=this.guardOf(f.i%3),cutNow=this.phase==='live'&&f.spot&&!inside&&this.rng()<(this.network?.24:f.i<3?.34:.16+.2*this.diff)&&far(g,f)<2.9;
   f.spot=best;f.task=cutNow?'cut':null;f.until=this.elapsed+(cutNow?1.7:1.3+this.rng()*1.7);
  }
  const [x,z]=SPOTS[f.spot-1];this.seek(f,x+.12*Math.sin(this.elapsed*1.7+f.i),z+.12*Math.cos(this.elapsed*1.4+f.i),top*.86,dt);
 }
 crashers(s,p){return [0,1,2].map(j=>this.floor[s+j]).filter(o=>!this.out(o.i)).sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z))}
 crash(f,p){return this.crashers(f.i<3?0:3,p).indexOf(f)}
 // One weak-side helper per drive. Prefer leaving the least dangerous
 // shooter, keep a cutter covered, and avoid swapping jobs every frame.
 readDrive(h){
  if(this.phase!=='live'||this.network&&this.size===1)return -1;
  const g=this.onBall,r=Math.hypot(h.x,h.z);
  if(r>5||g.stun<=0&&Math.hypot(g.x,g.z)<r-.15&&far(g,h)<1.9)return -1;
  let best=-1,cost=Infinity;
  for(let n=0;n<3;n++){
   const f=this.floor[this.def+n],m=this.floor[this.off+this.man[n]];
   if(f===g||m===h||f.stun>0||f.leap>=0||this.out(f.i)||this.out(m.i))continue;
   const risk=m.task==='cut'||m.task==='roll'?2.4:this.cast[m.i].shoot*1.35;
   const value=far(f,h)+risk-.85*this.cast[f.i].iq-(this.helpIndex===f.i?.72:0);
   if(value<cost){best=f.i;cost=value}
  }
  return best;
 }
 guardMove(f,h,dt,air){
  const us=f.i<3||this.network,top=this.top(f)*(us?.98:.9+.12*this.diff),j=this.man[f.i-this.def],m=this.floor[this.off+j],[sx,sz]=this.stickOf(f.i)||[0,0],push=Math.hypot(sx,sz);
  if(push>.14&&(this.phase==='live'||this.phase==='pass'||air)){const k=Math.min(1,push)/push*(f.leap>=0&&this.network?.45:1);this.push(f,sx*k*top*1.02,sz*k*top*1.02,dt,17);return}
  if(this.phase==='clear'||this.phase==='lost'||this.phase==='board'){
   if(this.phase==='lost'){this.push(f,0,0,dt,8);return}
   const [x,z]=TOP[j],d=Math.hypot(x,z);this.seek(f,x-x/d*1.7,z-z/d*1.7,6.6,dt,20);return;
  }
  if(air){
   if(f.leap>=0&&f.leap<.7&&m===h){this.push(f,f.vx*.2,f.vz*.2,dt,9);return}
   const p=this.flight.path.drop,n=this.crash(f,p);
   if(n<2)this.seek(f,clamp(p.x,-6,6)-(n?.6:0),clamp(p.z,.3,7)-.25,top,dt);else this.seek(f,0,2.6,top*.7,dt);return;
  }
  const k=this.attack||this.network?null:this.know,d=Math.hypot(m.x,m.z)||1;
  // Close out only after seeing the pass. Brake short of the receiver
  // so a pump fake can still beat an overcommitted defender.
  if(!this.network&&this.phase==='pass'&&this.lastPass?.to===j&&this.time>.19-.11*this.cast[f.i].iq){
   const {x,z}=this.lastPass.goal,l=Math.hypot(x,z)||1;
   const gap=Math.min(l*.55,this.lastPass.lob?.44:.82);
   this.seek(f,x-x/l*gap,z-z/l*gap,top,dt,14);return;
  }
  if(m===h){
   // What the guard sees is a moment old. A quicker mind and quicker feet shorten that moment.
   const lag=clamp((us?.17:.3-.1*this.diff-.1*this.cast[f.i].iq)+(f.late||0),.07,.7),s=f.seen||=[h.x,h.z,0,0],q=1-Math.exp(-dt/lag);
   if(Math.hypot(s[0]-h.x,s[1]-h.z)>3){s[0]=h.x;s[1]=h.z}
   s[0]+=(h.x-s[0])*q;s[1]+=(h.z-s[1])*q;s[2]+=(h.vx-s[2])*q;s[3]+=(h.vz-s[3])*q;
   const x=s[0]+s[2]*.16,z=s[1]+s[3]*.16,l=Math.hypot(x,z)||1;
   let gap=us?1.12:this.scheme.gap-.32*k.press+.2*k.pack;if(this.meter)gap=.74;if(this.wind>0)gap=.95;if(d<3.4)gap=Math.min(gap,.86);
   const shade=k?k.side*.34:0;gap=Math.min(gap,Math.max(.2,l-.5));
   this.seek(f,x-x/l*gap+shade*z/l,z-z/l*gap-shade*x/l,top*(this.meter?1:.98),dt,f.late>0?6:12);
   if(!this.attack&&!this.network&&this.meter&&f.leap<0&&this.meter.t>this.meter.span*(.34+.3*(1-this.cast[f.i].iq))&&far(f,h)<1.9&&!f.up){f.up=true;if(this.rng()<.5+.4*this.cast[f.i].guard)f.leap=0}
   if(!this.meter)f.up=false;
   return;
  }
  // Away from the ball: between man and rim, a step toward the ball, and into the paint when a drive gets through.
  const helper=this.helpIndex===f.i;
  if(helper){
   const l=Math.hypot(h.x,h.z)||1,gap=Math.min(1.1,l*.45);
   const lead=.08+.09*this.cast[f.i].iq;
   this.seek(f,h.x-h.x/l*gap+lead*h.vx,Math.max(.15,h.z-h.z/l*gap+lead*h.vz),top*(us?.86:.8+.2*this.foe.iq),dt,11);
   if(!this.network&&this.meter&&f.leap<0&&this.meter.kind==='rim'&&far(f,h)<1.5&&!f.up){f.up=true;if(this.rng()<.35)f.leap=0}return}
  f.up=false;
  let sag=1.25+(k?.95*k.pack-.4*k.press:.35)+(d>6.5?.35:0);const cutter=m.task==='cut'||m.task==='roll';if(cutter)sag=.55+(f.late||0);
  const bx=(h.x-m.x),bz=(h.z-m.z),bl=Math.hypot(bx,bz)||1,deny=cutter?.2:.55+(k?.5*k.deny:.1);
  // Split the two passing lanes when a teammate rotates to the basket.
  const weak=this.helpIndex>=0?this.floor[this.off+this.man[this.helpIndex-this.def]]:null;
  const split=weak&&!cutter?Math.min(.33,1.35/Math.max(1,far(m,weak))):0;
  this.seek(f,m.x-m.x/d*sag+bx/bl*deny+(weak?(weak.x-m.x)*split:0),m.z-m.z/d*sag+bz/bl*deny+(weak?(weak.z-m.z)*split:0),top*(cutter?.93:.9),dt,10);
 }
 bodies(h,air){
  const F=this.floor;
  const firm=f=>{
   if(this.pick?.who===f.i&&this.pick.at)return 24;
   if(f===h&&(air||this.meter))return 8;
   if(f.stun>0)return .48;
   const c=this.cast[f.i],planted=f.leap<0&&Math.hypot(f.vx,f.vz)<.85;
   return (.74+.46*c.board+.35*c.guard)*(planted?1.32:1)*(this.scheme.id==='physical'&&f.i>2&&!this.network?1.18:1);
  };
  for(let n=0;n<4;n++){
   let touching=false;
   for(let i=0;i<6;i++)for(let j=i+1;j<6;j++){
    if(this.out(i)||this.out(j))continue;
    const a=F[i],b=F[j],dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz);
    if(d>=.64-1e-7)continue;
    touching=true;
    // At identical centres use a unit normal pointing along the free axis.
    const edge=Math.abs(a.x)>WIDE-.64;
    const nx=d>1e-6?dx/d:edge?0:1,nz=d>1e-6?dz/d:edge?1:0;
    const wa=firm(a),wb=firm(b),k=wb/(wa+wb),push=.64-d;
    const shift=(o,t)=>{
     const x=o.x,z=o.z;
     o.x=clamp(x+t*nx,-WIDE,WIDE);o.z=clamp(z+t*nz,BACK,DEEP);
     return (o.x-x)*nx+(o.z-z)*nz;
    };
    const moved=-shift(a,-push*k),rest=push-moved;
    const left=rest-shift(b,rest);if(left>1e-7)shift(a,-left);
    // Inelastic normal impulse with limited tangential friction. Preserve
    // sliding around a screen and never pull separating players together.
    const vx=a.vx-b.vx,vz=a.vz-b.vz,v=vx*nx+vz*nz;
    if(v<=0)continue;
    const drag=clamp(vz*nx-vx*nz,-.16*v,.16*v);
    const x=nx*v-nz*drag,z=nz*v+nx*drag;
    a.vx-=x*k;a.vz-=z*k;b.vx+=x*(1-k);b.vz+=z*(1-k);
   }
   if(!touching)break;
  }
 }
 // ---- the other team with the ball ----------------------------------------------------------------------------------
 think(again=false){
  const t=this.scheme,r=this.rng(),d=this.diff;
  const kind=again&&this.rng()<.45?'shoot':r<t.deep?'deep':r<t.deep+t.rim?'rim':'pass';
  this.brain={kind,wait:again?.22+this.rng()*.5:Math.max(.5,1.35-.4*d+t.pace+this.rng()*.9),t:0,dir:this.rng()<.5?-1:1,stuck:0,moves:0,passes:(this.brain?.passes||0)+(again?1:0)};
  if(!again&&(t.id==='pnr'&&this.rng()<.72||this.rng()<.14))this.brain.pick=true;
 }
 brainMove(f,top,dt){
  const b=this.brain,g=this.onBall;if(!b){this.push(f,0,0,dt,10);return}
  if(this.wind>0||this.fake>0){const d=Math.hypot(f.x,f.z)||1,rim=b.go==='rim'&&d>1.3;this.push(f,rim?-f.x/d*2.6:0,rim?-f.z/d*2.6:0,dt,14);return}
  if(this.burst>0){this.push(f,f.vx,f.vz,dt,4);return}
  if(b.go==='rim'){
   const d=Math.hypot(f.x,f.z)||1,side=g.stun>0?0:clamp(1.5-far(f,g),0,1)*b.dir,ux=-f.x/d,uz=-f.z/d;
   this.push(f,(ux+uz*-side*.9)*top,(uz+ux*side*.9)*top,dt,13);return;
  }
  // Sizing the guard up at the arc.
  const x=clamp(b.home?.[0]??f.x,-5.4,5.4)+b.dir*.9*Math.sin(b.t*2.1),z=b.home?.[1]??f.z;b.home??=[f.x,f.z];this.seek(f,x,z,2.6,dt,9);
 }
 command(dt){
  const b=this.brain,h=this.holder,g=this.onBall,d=Math.hypot(h.x,h.z);if(!b)return;b.t+=dt;
  if(this.fake>0)return;
  if(this.wind>0){this.wind-=dt;if(this.wind<=0)this.fire2(b);return}
  if(b.pick&&b.t>.35){b.pick=false;this.callPick();b.wait=Math.max(b.wait,1.6);b.kind=this.rng()<.7?'rim':'deep';b.dir=this.pick?.dir||b.dir}
  const gap=far(h,g),open=g.stun>0?9:gap,rush=this.sc<3;
  if(b.go==='rim'){
   const ahead=g.stun<=0&&Math.hypot(g.x,g.z)<d&&gap<1.05;b.stuck=ahead?b.stuck+dt:Math.max(0,b.stuck-dt);
   if(d<2.35||d<3.2&&!ahead){this.gather('rim');return}
   if(b.stuck>.34&&b.moves<2&&this.rng()<.45+.35*this.cast[h.i].handle){this.cross();b.stuck=0;return}
   if(b.stuck>.5){const o=this.free();if(o&&this.rng()<.45+.5*this.cast[h.i].iq){this.throwTo(o.i%3,false);return}
    if(d<6){this.gather('jump');return}b.stuck=.2;b.dir*=-1}
   return;
  }
  if(!rush&&b.t<b.wait){
   // A guard who leaves the shooter alone is punished, sooner by the confident ones.
   if(open>2.35&&b.t>.4&&this.rng()<dt*(1.2+2*this.cast[h.i].confidence))this.gather('jump');
   if(b.moves<1&&b.t>b.wait*.55&&this.scheme.id==='iso'&&this.rng()<dt*1.6)this.cross();
   return;
  }
  if(b.kind==='pass'&&b.passes<3&&!rush){const o=this.free(true);b.kind=this.rng()<.5?'deep':'rim';if(o){this.throwTo(o.i%3,this.isOpenCut(o));return}}
  if(b.kind==='rim'||(b.kind==='deep'||b.kind==='shoot')&&open<1.25&&this.rng()<.6){b.go='rim';b.kind='rim';if(this.rng()<.5)this.cross();return}
  this.gather('jump');
 }
 free(any){
  const c=this.recipients.map(j=>this.floor[this.off+j]).map(f=>[this.room(f)+(this.isOpenCut(f)?1.5:0)+this.rng()*.6,f]).sort((a,b)=>b[0]-a[0])[0];
  return c[0]>(any?1.3:1.7)?c[1]:null;
 }
 cross(){
  const h=this.holder,g=this.onBall,b=this.brain;b.moves++;b.dir*=-1;const dir=b.dir;
  this.oldHand=this.hand??-dir;this.hand=dir;this.handAt=this.elapsed;this.throughLegs=this.rng()<.4;this.burst=.3;
  h.vx+=dir*(2.6+1.4*this.cast[h.i].handle);h.vz-=.5;this.event('cross');
  if(g.stun<=0&&far(g,h)<1.7&&g.vx*-dir>2.4&&this.rng()<.1+.2*this.diff){g.stun=.7;g.fall=1;this.mood('shook',1,.8);this.say('shook',.9)}else if(g.i!==this.mine||Math.hypot(...this.stick)<.14)g.late=.12+.16*this.cast[h.i].handle;
 }
 /** the wind-up is the moment to jump; smart players sometimes only show it */
 gather(kind){
  const b=this.brain,c=this.cast[this.owner];b.go=kind==='rim'?'rim':b.go;b.shot=kind;this.wind=kind==='rim'?.4:.5;
  b.fake=this.sc>3&&(b.fakes||0)<1&&this.rng()<(this.scheme.id==='iso'?.3:.1)+.14*c.iq;this.event('wind');
 }
 fire2(b){
  const h=this.holder,g=this.onBall,c=this.cast[h.i];this.wind=0;
  if(b.fake){b.fake=false;b.fakes=1;this.fake=.22;if(g.leap>=0){this.fooled=.6;g.late=.5;b.go='rim';b.kind='rim'}else{b.kind=this.rng()<.6?'rim':'deep';b.wait=b.t+.25}return}
  const contest=this.contest(h),rim=b.shot==='rim'||Math.hypot(h.x,h.z)<CLOSE,two=this.range===2;
  const up=g.leap,near=far(g,h);
  if(g.i<3&&g.stun<=0&&up>=.04&&up<.42&&near<1.35&&this.rng()<(.05+.24*this.cast[g.i].guard+this.fx.block+(this.power?.12:0))*(1.3-near*.5)){root.MatchReview.mark(this.book,3,null);this.swat(g.i);return}
  if(contest<.3)root.MatchReview.mark(this.book,3,'late');
  const nerve=this.tight?.1*(c.nerve-.5):0;
  let p=(rim?.69:two?.42:.53)+.34*(c.shoot-.5)+.08*this.diff-(rim?.27:.3)*contest-.018*this.mo+nerve-(this.cold>0?.07:0)+(this.hot[1]>0?.12:0)-.1*(1-h.gas/100)+(this.assist?.03:0);
  const ok=this.rng()<clamp(p,.05,.86);this.drive=rim?Math.sign(h.x)||1:0;this.open=contest<.35?1:0;
  const slam=rim&&contest<.45&&c.speed+c.board>.8+this.rng()*.6;
  this.release(ok,ok&&this.rng()<.4,this.rng()<.5?-1:1,ok?Math.round(this.rng()*5):9+Math.round(this.rng()*6),{kind:rim?'rim':'jump',slam,contest});
 }
}
/** the flight of a blocked shot, the same on every phone */
function swatPath(s,v){
 const path=root.BallSim.release(s,v,[6,0,4],root.BallSim.LIFT*1.2,1.2);
 path.drop={set(x,y,z){Object.assign(this,{x,y,z})}};path.at(1.5/1.2,path.drop);return path;
}
const off=g=>g.off,form=p=>1-Math.min(p.missed||0,12)*.0025;
const mixAngle=(a,b,k)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*k;
// Keep match-only skill effects on a scratch roster. Only completed reps pay out.
class Session extends Match{
 constructor(profile,round,kind,rng=Math.random){
  super(JSON.parse(JSON.stringify(profile)),round,rng,root.Legend.setup(profile));
  this.mode=kind==="finish"?"shoot":kind;this.account=profile;this.session=kind;this.duel=kind.startsWith('duel');
  this.size=['duel3','pass','guard'].includes(kind)?3:1;
  this.alone=['free','shoot','finish','handle'].includes(kind);
  this.training=!this.duel;this.playIn=false;this.targetScore=this.duel?7:kind==='one'?11:9999;
  this.resetRep();
 }
 out(i){return this.size===1&&(i%3!==0||this.alone&&i===3)}
 get recipients(){return this.size===1?[]:super.recipients}
 free(any){return this.size===1?null:super.free(any)}
 think(again){super.think(again);if(this.size===1){this.brain.pick=false;if(this.brain.kind==='pass')this.brain.kind='rim'}}
 act(k){if(this.size===1&&/^(pass|switch|pick)/.test(k))return false;return super.act(k)}
 focusZone(id){
  if(this.session!=='shoot'||!Number.isInteger(id)||id<0||id>5)return false;
  this.zone67=id;this.setGoal={limit:10,target:5,standard:true};
  this.placeZone();this.sync();return true
 }
 placeZone(){
  const [x,z]=[[0,2],[-4,3],[4,3],[-6,4],[0,7.3],[6,4]][this.zone67];
  Object.assign(this.holder,{x,z,a:Math.atan2(-x,-z)});
 }
 resetRep(){
  this.newPoss(+(this.session==='guard'),'check');
  this.floor.forEach(f=>{f.leap=-1;f.boxed=false});
  for(const f of this.floor)if(this.out(f.i)){f.x=30+f.i;f.z=30}
  const h=this.holder;
  if(this.session==='finish'){h.x=this.reps%2?-1.6:1.6;h.z=2}
  if(this.zone67!=null)this.placeZone();
  else if(this.session==='shoot'){const a=[-1.3,-.65,0,.65,1.3][this.reps%5];h.x=5.8*Math.sin(a);h.z=5.8*Math.cos(a)}
  this.sync();this.phaseTo('live');
 }
 train(i,yes){
  if(this.duel||this.session==="poster")return;
  if(i===2&&this.zone67!=null)yes=yes&&this.flight.zone===this.zone67;
  else if(i===2&&(this.session==='finish'&&this.flight.kind!=='rim'||this.session==='shoot'&&this.flight.kind==='rim'))yes=false;
  if(!['one','free'].includes(this.session)&&i!==({shoot:2,finish:2,handle:0,guard:3,pass:1})[this.session])return;
  const scratch=this.p;this.p=this.account;
  try{super.train(i,yes)}finally{this.p=scratch}
 }
 shake(side){const prev=this.hand,ok=super.shake(side);if(ok)this.train(0,this.phase==='live'&&this.hand!==prev);return ok}
 arrive(){const mine=!this.attack;super.arrive();if(mine&&this.phase!=='pass')this.train(1,!this.attack&&['live','air'].includes(this.phase))}
 scoreBall(){if(this.flight.scored)return;super.scoreBall();if(this.attack)this.train(3,!this.flight.ok)}
 endFlight(){
  if(this.alone||['pass','guard'].includes(this.session))this.resetRep();else super.endFlight()
 }
 step(dt){
  const drill=!this.duel&&this.session!=='one';
  if(drill){this.clock=300;if(this.alone)this.sc=12}
  super.step(dt);
  if(drill&&this.attack!==+(this.session==='guard')){
   if(this.session==='guard'&&this.how==='clear')this.train(3,true);
   this.resetRep()
  }
 }
}
root.Street={Session,Match,swatPath,zone,zones,SPOTS,TOP,GREEN,CLOSE,starters,mate,plain};
})(globalThis);
