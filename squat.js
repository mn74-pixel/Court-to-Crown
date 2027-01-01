// Measurements in the image plane, scaled to this session's standing pose.
// No camera frames or player measurements are persisted.
(function(host){
'use strict';
const clamp=x=>Math.min(1,Math.max(0,x));
function read(p,h,angle){
 const legs=[];
 for(const j of [0,1]){
  const [s,b,k,a]=[11,23,25,27].map(i=>p[i+j]);
  if(![s,b,k,a].every(x=>x&&Number.isFinite(x.x+x.y+x.v)))continue;
  const confidence=Math.min(s.v,b.v,k.v,a.v);
  if(confidence<.38||s.y>=b.y||b.y>=a.y||k.y>=a.y)continue;
  const shin=a.y-k.y,span=a.y-b.y,reach=a.y-s.y,knee=angle(b,k,a);
  if(!Number.isFinite(knee)||shin<h*.047||reach<h*.175||Math.abs(b.x-a.x)>reach*.86)continue;
  legs.push({confidence,span,reach,shin,knee,ankle:a.y});
 }
 if(!legs.length)return null;
 // A side view can hide one leg. Do not flip the active side frame by
 // frame as the visibility estimates cross one another.
 const weight=a=>a.confidence**2, sum=legs.reduce((s,a)=>s+weight(a),0);
 const m={};
 for(const key of ['span','reach','shin','knee','ankle'])
  m[key]=legs.reduce((s,a)=>s+weight(a)*a[key],0)/sum;
 m.size=h;
 m.top=m.knee>146&&m.span>1.68*m.shin&&m.reach>.29*h&&m.span>.16*h;
 m.bottom=m.knee<121||m.span<1.68*m.shin;
 return m;
}
class Tracker{
 constructor(){this.reset()}
 reset(){
  this.interval=0;this.glitch=null;this.phase='start';this.ref=null;this.last=null;this.valid=null;this.filter=null;
  this.candidate=null;this.peak=0;this.prep=null;this.start=null;this.bottom=null;
 }
 result(cue,depth=0,count=0){
  return {cue,count,depth:clamp(depth/.18),ready:!!this.ref,phase:this.phase};
 }
 confirm(t,ok,ms){
  if(!ok){this.candidate=null;return false}
  if(this.candidate===null){this.candidate=t;return false}
  if(t-this.candidate<ms)return false;
  this.candidate=null;return true;
 }
 step(t,m){
  // Never infer a change of position from a stale or damaged video timestamp.
  if(!Number.isFinite(t)){this.reset();return this.result('frame')}
  if(t===this.last)return this.result('frame',this.filter?.depth||0);
  if(this.last!==null&&(t<this.last||t-this.last>650)||this.valid!==null&&t-this.valid>Math.max(390,2.1*this.interval))this.reset();
  // Permit one missed sample at 4 Hz, without bridging long gaps at 12 Hz.
  if(this.last!==null&&this.last===this.valid&&m&&t-this.last<=260)
   this.interval=this.interval?.8*this.interval+.2*(t-this.last):t-this.last;
  this.last=t;
  if(!m){
   // A dropped sample cannot confirm or undo a transition.
   if(this.valid!==null&&t-this.valid<=230)
    return this.ref?this.result(this.phase,this.filter.depth):this.result(this.prep?'calibrating':'start');
   this.candidate=null;this.prep=null;
   return this.result('frame');
  }
  if(this.ref&&m.size!==this.ref.size)this.reset();
  const gap=this.valid===null?0:t-this.valid;
  this.valid=t;
  if(gap>320){this.prep=null;this.candidate=null}
  if(!this.ref){
   if(!m.top){this.prep=null;this.candidate=null;return this.result('start')}
   if(!this.prep||Math.abs(m.span-this.prep.span)>.062*this.prep.span){
    this.prep=m;this.candidate=t;
   }
   if(!this.confirm(t,true,195))return this.result('calibrating');
   this.ref={...m};this.phase='down';this.filter={depth:0,body:0,thigh:0};
   return this.result('down');
  }
  const r=this.ref;
  // Ignore a moving phone, a cut to another player, or a step out of frame.
  if(this.start!==null&&t-this.start>14000){this.reset();return this.result('start')}
  if(Math.abs(m.ankle-r.ankle)>.22*r.span||Math.abs(m.shin-r.shin)>.48*r.shin||
    m.span>1.23*r.span){
   // A bad ankle estimate for one or two samples is not a new person.
   this.glitch??=t;
   this.candidate=null;
   if(t-this.glitch<195)return this.result('frame',this.filter.depth);
   this.reset();return this.result('start');
  }
  this.glitch=null;
  const f=this.filter,alpha=1-Math.exp(-Math.min(gap,200)/48);
  const smooth=(key,x)=>f[key]+=alpha*(x-f[key]);
  const depth=smooth('depth',(r.span-m.span)/r.span);
  const body=smooth('body',(r.reach-m.reach)/r.span);
  const thigh=smooth('thigh',((r.span-r.shin)-(m.span-m.shin))/r.span);
  // Walking away shrinks thigh and shin together. Require a real
  // change in their proportions or a visible bend from the side.
  const bent=thigh>.11&&m.span/m.shin<.925*r.span/r.shin||m.knee<Math.min(140,r.knee-19);
  const upright=depth<.085&&body<.14&&m.knee>Math.min(146,r.knee-13);
  if(this.phase==='down'){
   if(upright){
    this.start=null;this.peak=0;
    // Refine a standing reference slowly, without learning a crouch.
    if(m.top&&Math.abs(depth)<.045)for(const k of ['span','reach','shin','ankle','knee'])r[k]+=.055*(m[k]-r[k]);
   }else if(this.start===null)this.start=t;
   if(this.start!==null)this.peak=Math.max(this.peak,depth);
   if(this.confirm(t,depth>=.18&&body>=.12&&bent,60)){
    this.phase='up';this.bottom=t;
   }
  }else if(this.confirm(t,upright,55)){
   const valid=t-this.bottom>=135&&t-this.start>=390&&this.peak>=.18;
   this.phase='down';this.start=null;this.peak=0;
   return this.result('down',depth,+valid);
  }
  return this.result(this.phase,depth);
 }
}
host.Squat={read,Tracker};
})(globalThis);
