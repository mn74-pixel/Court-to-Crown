// Short-lived camera observations only. Never infer a whole pose or finish a
// rep from a missing joint. Stretch the usable window around a squat's turn.
(function(host){
'use strict';
class Tracking {
 constructor(kind){this.kind=kind;this.reset()}
 reset(){
  this.counter=new host.Movement.Counter(this.kind);
  this.anchor=null;this.feet=null;this.last=null;this.loss=null;this.lastResult=null;
 }
 // A stalled stream must clear the last green pose even without new frames.
 stale(now){
  if(this.last===null||now-this.last<650)return null;
  this.reset();
  return {count:0,cue:'frame',tracked:false,ready:false,depth:0};
 }
 frame(t,points,w,h){
  if(!Number.isFinite(t)||!Number.isFinite(w)||!Number.isFinite(h)||w<=0||h<=0){this.reset();return {count:0,cue:'frame',tracked:false}}
  if(this.last!==null&&t<=this.last)return {count:0,cue:'frame',tracked:false};
  if(w!==this.w||h!==this.h||this.last!==null&&t-this.last>640)this.reset();
  this.w=w;this.h=h;this.last=t;
  const kind=this.kind;
  let m=host.Movement.posture(kind,points,w,h),assisted=false;
  // Never finish the previous person's rep after a large camera cut.
  // Compare matching, visible torso joints only. Ignore ordinary vertical
  // movement and a single noisy hip. No identity or images are retained.
  if(m){
   const next=[11,12,23,24].map(i=>{
    const a=points[i];
    return a?.visibility>=.55?{x:a.x,y:a.y}:null;
   });
   if(this.anchor){
    const changes=next.flatMap((v,i)=>{
     const u=this.anchor[i];
     return u&&v?[Math.max(Math.abs(v.x-u.x)/.2,Math.abs(v.y-u.y)/.35)]:[];
    });
    if(changes.length>=2&&changes.filter(d=>d>1).length>=Math.ceil(changes.length*.75))this.reset();
   }
   this.anchor=next;this.last=t;
  }
  if(kind===1&&points?.length>=29){
   if(m){
    if(!this.counter.ref||Math.abs(m.ankle-this.counter.ref.ankle)<.13*this.counter.ref.span)
     this.feet={t,joints:points.slice(27,29).map(a=>a&&{...a}),knees:points.slice(25,27).map(a=>a&&{...a})};
   }else if(this.counter.ref&&this.counter.phase==='down'&&this.feet&&t-this.feet.t<=300){
    const fixed=points.slice();
    for(let i=0;i<2;i++){
     const a=points[27+i],k=points[25+i],prior=this.feet.knees[i];
     if(a?.visibility<.38&&k?.visibility>=.62&&prior?.visibility>=.62&&
         Math.abs(k.y-prior.y)*h<.2*this.counter.ref.span&&Math.abs(k.x-prior.x)*w<.32*this.counter.ref.span)
      fixed[27+i]=this.feet.joints[i];
    }
    m=host.Movement.posture(kind,fixed,w,h);
    // Only bridge a turn after a measured descent, never start calibration.
    if(!m||this.counter.filter.depth<.055||m.top&&m.span>.91*this.counter.ref.span)m=null;
    else assisted=true;
   }
  }
  const state=this.counter.step(t,m);
  if(m&&!assisted){this.loss=null;this.lastResult=state}
  else{
   this.loss??=t;
   if(!m&&this.lastResult&&t-this.loss<150&&kind!==4)
    return {...this.lastResult,count:0,tracked:false};
   if(t-this.loss>400){
    const seen=i=>{const a=points?.[i];return a&&(a.visibility??1)>=(kind===3?.52:.48)&&a.x>.005&&a.x<.995&&a.y>.005&&a.y<.995};
    const missing=i=>kind===3?(!seen(i)||!seen(i+1)):(!seen(i)&&!seen(i+1));
    if(missing(11))state.cue='shoulders';
    else if(kind!==2&&missing(27))state.cue='feet';
    else if((kind===2||kind===3)&&missing(15))state.cue='hands';
   }
  }
  return {...state,tracked:!!m&&!assisted&&state.cue!=='frame'};
 }
}
host.RepTracking=Tracking;
})(globalThis);
