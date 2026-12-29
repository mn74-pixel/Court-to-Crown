// After Hours. Possessions are portable input logs. One tick = 10 ms.
// No image, account id, camera frame, clock from the device or trusted result in a link.
(function(root){
'use strict';
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
const int=(x,n)=>Number.isInteger(x)&&x>=0&&x<=n;
const vector=(v,max)=>Array.isArray(v)&&v.length===max.length&&max.every((m,i)=>int(v[i],m));
const commands=['L','R','fake','pick','pass','shot','lob'];
const paint=[['#6cffe0','#103852'],['#ff7444','#4c1638'],['#c9a0ff','#262156'],['#ffda67','#2c2230']];
const blank=()=>({court:[0,0,0,0],title:'GHOST',gear:[0,0,0],king:0,team:[],log:[]});
function player(name,av,dna){
 return {n:/^[A-Za-z0-9]{1,10}$/.test(name)?name:'Rookie',av:av.slice(0,6),dna:dna.slice(0,4)};
}
// Aim once. Launch speed, release height, gravity, spin and the collision
// solver decide the outcome. The gold segment is a guide, not a guarantee.
function jumpShot(x,z,error,dna){
 const d=Math.hypot(x,z),dx=-x/d,dz=-z/d;
 const seconds=1.02+.043*d+.022*(dna[2]-2),lift=seconds*.1,t=seconds-lift;
 const start=[x+dx*.33-.10*dz,2.18,z+dz*.33+.10*dx];
 const along=clamp(error,-4,4)*.113+.043,side=clamp(error,-3,3)*.045;
 const spin=8+d*.92+dna[2];
 const path=root.BallSim.release(start,[(dx*along-dz*side-start[0])/t,(3.05-start[1])/t+4.905*t,(dz*along+dx*side-start[2])/t],[spin*-dz,0,spin*dx],lift,seconds);
 path.drop={set(x,y,z){Object.assign(this,{x,y,z});return this}};
 path.at(1.76/seconds,path.drop);
 return path;
}
class Possession{
 constructor(tape){
  this.tape=tape;this.tick=0;this.next=0;this.phase='live';this.since=0;this.shooter=0;this.mode='match';
  this.score=[5,6];this.pos=[[0,8.25],[-3.6,6.1],[3.6,6.1]];
  this.network=true;this.size=3;this.order=[0,1,2,3,4,5];this.mine=0;
  this.players=this.order.map(i=>({av:tape.team[i]?.av||[i%5,(i+2)%5,1,i<3?1:0,1,[5,8,11,23,4,9][i]]}));
  this.attack=0;this.side=1;this.open=0;this.read=0;this.jump=-1;this.handAt=null;this.drive=0;this.clock=7;this.sc=7;
  this.elapsed=this.time=this.posTime=0;this.call=-1;this.fakeAt=-2;this.pickAt=-2;this.picked=false;
  this.done=false;this.reason='';this.studio=true;
 }
 get dna(){return this.tape.team[this.shooter]?.dna||[2,2,2,0]}
 get dribbleCycle(){return (this.elapsed-(this.handAt||0))*(1.31+this.dna[0]*.17)+.5}
 floorImpact(dt){return dt>0&&this.dribbleCycle%1<dt*(1.31+this.dna[0]*.17)?.46:0}
 get recipients(){return [1,0,2].filter(j=>j!==this.shooter)}
 get needle(){return this.posTime/1.76%1}
 get window(){return (this.open?.129:.091)*(this.tape.king===3&&!this.open?.73:1)}
 get range(){return Math.hypot(...this.pos[this.shooter])>6.75?2:1}
 get screened(){return this.elapsed-this.pickAt<1.6&&this.picked}
 legal(k){
  if(this.phase!=='live'||this.tick>=700||this.done||!commands.includes(k))return false;
  if(k==='L'||k==='R')return !this.drive;
  if(k==='fake')return this.fakeAt<0;
  if(k==='pick')return !this.picked&&this.shooter<2&&!this.drive;
  if(k==='pass')return this.shooter<2&&this.tick<610;
  if(k==='lob')return this.tick<618&&this.picked&&this.shooter<2&&this.elapsed-this.pickAt>.4;
  return true;
 }
 phaseTo(k){this.phase=k;this.since=this.tick;this.time=0}
 push(k){
  if(!this.legal(k)||this.tape.log.length>=18||this.next!==this.tape.log.length)return false;
  this.tape.log.push([this.tick,k]);this.play(k);this.next++;return true;
 }
 play(k){
  if(!this.legal(k))throw Error('move');
  if(k==='fake'){this.fakeAt=this.elapsed;this.phaseTo('fake');return}
  if(k==='pick'){this.picked=true;this.pickAt=this.elapsed;this.phaseTo('pick');return}
  if(k==='L'||k==='R'){
   const dir=k==='L'?-1:1;
   this.side=dir;this.hand=dir;this.oldHand=-dir;this.handAt=this.elapsed;this.drive=dir;
   const read=this.tape.king===(dir<0?1:2)&&!this.screened&&this.fakeAt<0;
   this.open=read?0:1;this.stuffed=read;this.throughLegs=!read;
   this.pos[this.shooter]=[dir*(read?2.45:1.35),read?5.4:3.25];
   this.phaseTo('drive');return;
  }
  if(k==='pass'||k==='lob'){
   const j=this.shooter+1,lob=k==='lob';
   if(lob)this.pos[j]=[j===1?-1:1,2.5];
   this.lastPass={from:this.shooter,to:j,ok:true,bounce:!lob&&!!this.drive,duration:lob?.82:this.drive?.6:.5,lob};
   this.phaseTo('pass');return;
  }
  const err=(this.needle-.5)/this.window;
  const [x,z]=this.pos[this.shooter],slam=this.drive&&this.open&&Math.abs(err)<.4;
  const path=slam?root.Finish.path(x,z):jumpShot(x,z,err,this.dna);
  this.shoot(path,this.range);
 }
 shoot(path,points){
  const ok=path.through!=null;
  this.flight={ok,clean:ok&&path.clean,path,points,ev:0,scored:false,dir:1,error:0};
  this.phaseTo('air');
 }
 end(reason){this.reason=reason;this.done=true}
 advance(to){
  while(!this.done&&this.tick<=to){
   const event=this.tape.log[this.next];
   if(event&&event[0]===this.tick){this.play(event[1]);this.next++;continue}
   if(this.tick>=to)break;
   this.tick++;
   this.elapsed=this.tick/100;this.time=(this.tick-this.since)/100;
   this.sc=this.clock=Math.max(0,7-this.elapsed);
   if(this.phase==='air'){
    const f=this.flight;
    if(f.ok&&!f.scored&&this.time>=f.path.through*f.path.seconds){f.scored=true;this.score[0]+=f.points}
    if(this.time>=Math.max(1.92,f.ok?f.path.through*f.path.seconds+.65:0))this.end(f.ok?'basket':'miss');
    continue;
   }
   if(this.tick>=700){this.end('clock');break}
   if(this.phase==='live')this.posTime+=.01;
   else if(this.phase==='pass'&&this.time>=this.lastPass.duration){
    this.shooter++;this.mine=this.shooter;this.open=1;this.drive=0;this.handAt=null;this.stuffed=false;
    this.picked=false;this.pickAt=this.fakeAt=-2;this.posTime=0;
    if(this.lastPass.lob)this.shoot(root.Finish.path(...this.pos[this.shooter]),1);
    else this.phaseTo('live');
   }else if(this.phase==='drive'&&this.time>=.93||this.phase==='fake'&&this.time>=.48||this.phase==='pick'&&this.time>=.55){
    if(this.phase==='fake')this.open=1;
    if(this.phase==='pick'){this.open=1;this.pos[this.shooter+1]=[this.shooter?1.6:-1.6,4.2]}
    this.posTime=0;this.phaseTo('live');
   }
  }
  return this;
 }
}
function validate(t){
 if(!t||!vector(t.gear??[0,0,0],[2,2,2])||!vector(t.court,[6,3,2,3])||typeof t.title!=='string'||!/^[a-zA-Z0-9 ]{1,16}$/.test(t.title)||!int(t.king,3)||
    !Array.isArray(t.team)||t.team.length<1||t.team.length>3||!Array.isArray(t.log)||t.log.length>18)throw Error('format');
 const out={...blank(),gear:t.gear?.slice()||[0,0,0],title:t.title,court:t.court.slice(),king:t.king};
 for(const p of t.team){
  if(typeof p?.n!=='string'||!/^[A-Za-z0-9]{1,10}$/.test(p.n)||!vector(p.av,[5,5,4,5,1,99])||!vector(p.dna,[4,4,4,2]))throw Error('player');
  out.team.push(player(p.n,p.av,p.dna));
 }
 let last=-1,passes=0;
 for(const m of t.log){
  if(!Array.isArray(m)||m.length!==2||!int(m[0],699)||m[0]<=last||!commands.includes(m[1]))throw Error('timing');
  if(m[1]==='pass')passes++;
  out.log.push(m.slice());last=m[0];
 }
 const g=new Possession(out).advance(1600);
 if(g.next!==out.log.length||passes>=3||out.team.length!==passes+(out.log.at(-1)?.[1]==='pass'?0:1))throw Error('roster');
 return out;
}
function addCPU(tape){
 const i=tape.team.length;
 if(i<3)tape.team.push(player('CPU'+i,[i,2+i,1,1,1,i===1?8:11],[2,2,2,0]));
}
function encode(kind,tape){
 return '#gc43-'+kind+'-'+btoa(JSON.stringify(validate(tape))).replaceAll('/','_').replaceAll('+','-').replace(/=+$/,'');
}
function decode(s){
 const m=/^#gc43-([pvgc])-([A-Za-z0-9_-]{1,1800})$/.exec(s);
 if(!m)return null;
 try{
  const tape=validate(JSON.parse(atob(m[2].replaceAll('_','/').replaceAll('-','+'))));
  const k=m[1],last=tape.log.at(-1)?.[1];
  if(k==='p'&&last!=='pass'||k==='v'&&tape.log.length||k==='g'&&!new Possession(tape).advance(1600).flight?.ok||
    k==='c'&&!['shot','lob'].includes(last))return null;
  return {kind:k,tape};
 }catch{return null}
}
// Reactions are checked against the exact authored event, not wall time.
function defense(tape,tick,k){
 const e=tape.log.find(([t,a])=>k==='block'?(a==='shot'||a==='lob')&&tick>=t-24&&tick<=t+29:a===k&&tick>=t&&tick<=t+48);
 return !!e;
}
root.Playbook={addCPU,blank,paint,Possession,player,validate,encode,decode,defense,jumpShot};
})(globalThis);
