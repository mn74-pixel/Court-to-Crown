/* Image-plane geometry in video pixels. Quantities are relative to the
   player's own limb lengths. No frame history or biometric templates. */
(function(host){
'use strict';
if(!host.Squat&&typeof require==='function')require('./squat.js');
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function angle(a,b,c){
 const cos=((a.x-b.x)*(c.x-b.x)+(a.y-b.y)*(c.y-b.y))/(dist(a,b)*dist(b,c));
 return Math.acos(Math.min(1,Math.max(-1,cos)))*180/Math.PI;
}
function posture(kind,points,w,h){
 if(!points||points.length<29||!Number.isFinite(w+h)||!(w>0&&h>0))return null;
 const p=Array.from({length:29},(_,i)=>{
  const a=points[i],v=a?.visibility??1;
  return a&&a.x>.005&&a.x<.995&&a.y>.005&&a.y<.995&&Number.isFinite(v)?
    {x:a.x*w,y:a.y*h,v}:{x:0,y:0,v:0};
 });
 const confidence=ids=>Math.min(...ids.map(i=>p[i].v));
 if(kind===1)return host.Squat.read(p,h,angle);
 if(kind===3){
  if(confidence([11,12,15,16,23,24,27,28])<.52)return null;
  const span=dist(p[11],p[12]),gap=Math.abs(p[27].x-p[28].x);
  if(span<.06*w||[0,1].some(i=>p[27+i].y-p[11+i].y<.35*h||
     p[23+i].y<=p[11+i].y||p[23+i].y>=p[27+i].y))return null;
  const high=p[15].y<p[11].y-.38*span&&p[16].y<p[12].y-.38*span;
  const low=p[15].y>p[11].y+.5*span&&p[16].y>p[12].y+.5*span;
  const wide=gap>span*1.36,closed=gap<span*1.28;
  return {top:low&&closed,bottom:high&&wide,wide,high,low,closed,
    depth:Math.min(1,Math.max(0,(gap/span-1)/.75))};
 }
 const need=kind===2?[11,13,15,23]:[11,13,23,27];
 const left=confidence(need),right=confidence(need.map(i=>i+1));
 if(Math.max(left,right)<.53)return null;
 const k=right>left?1:0;
 const [s,e,r,b,n,a]=[11,13,15,23,25,27].map(i=>p[i+k]);
 // Require a near-horizontal torso and aligned legs to reject curls or
 // standing arm movements. The elbow must bend AND the shoulder descend.
 const length=dist(s,a);
 if(kind===2&&confidence([11,12,13,14,15,16,23,24])>.6&&dist(p[11],p[12])>.13*h){
  // Oblique/front view: the feet may be behind the hips. Both hands
  // must be planted near hip height or lower, wider than the shoulders.
  const arms=(p[15].y+p[16].y-p[11].y-p[12].y)/2;
  const hips=(p[23].y+p[24].y)/2;
  if(dist(p[15],p[16])<dist(p[11],p[12])*.85||arms<h*.06||
     Math.min(p[15].y,p[16].y)<hips-h*.04||hips-(p[11].y+p[12].y)/2>arms*.9)return null;
  const angles=[angle(p[11],p[13],p[15]),angle(p[12],p[14],p[16])];
  const bend=Math.min(...angles);
  return {top:bend>137,bottom:bend<121&&Math.max(...angles)<152,view:2,arms,base:(p[15].y+p[16].y)/2};
 }
 if(a.v<.46||length<w*.32||Math.abs(s.y-a.y)>length*.52||angle(s,b,a)<145||e.y<s.y-.04*length)return null;
 if(kind===4){
  const straight=n.v<.46||angle(b,n,a)>143;
  return {hold:straight&&e.y>s.y+.06*length&&Math.abs(e.x-s.x)<length*.25};
 }
 const elbow=angle(s,e,r),arm=dist(s,e)+dist(e,r),reach=(r.y-s.y)/arm;
 if(arm<.16*length||r.y<=s.y)return null;
 return {top:elbow>146&&reach>.68,bottom:elbow<117&&reach<.8,arms:r.y-s.y,base:r.y,view:1};
}
class Counter{
 constructor(kind){if(kind===1)return new host.Squat.Tracker();this.kind=kind;this.last=null;this.fraction=0;this.reset()}
 reset(){this.switchAt=null;this.openHands=this.openFeet=-Infinity;this.ref=null;this.phase='start';this.candidate=null;this.valid=null;this.held=false}
 step(t,pose){
  if(!Number.isFinite(t)){this.last=null;this.reset();return {cue:'frame',count:0}}
  if(t===this.last&&pose)return {cue:'frame',count:0};
  const dt=this.last===null?0:t-this.last;this.last=t;
  if(dt<0||dt>650||this.valid!==null&&t-this.valid>550)this.reset();
  // Two isolated estimates cannot confirm the bottom of a rep.
  if(this.valid!==null&&t-this.valid>270)this.candidate=null;
  if((this.kind===2||this.kind===3)&&this.valid!==null&&t-this.valid>390)this.reset();
  if(this.kind===2&&pose&&(!Number.isFinite(pose.arms+pose.base)||pose.arms<=0))pose=null;
  if(!pose){
   // Never pair arms and feet observed on opposite sides of a lost frame.
   this.openHands=this.openFeet=-Infinity;
   this.candidate=null;this.held=false;return {cue:'frame',count:0}}
  if(this.kind!==2)this.valid=t;
  if(this.kind===4){
   if(pose.hold&&this.held&&dt<=300)this.fraction+=dt;
   this.held=pose.hold;
   const count=Math.floor(this.fraction/1000);this.fraction-=count*1000;
   return {cue:this.held?'hold':'frame',count,depth:this.fraction/1000};
  }
  let count=0;
  if(this.phase!=='start'&&t-this.start>14000)this.reset();
  let depth=pose.depth||0;
  if(this.kind===3&&this.phase==='down'){
   if(pose.high)this.openHands=t;
   if(pose.wide)this.openFeet=t;
   if(pose.top)this.openHands=this.openFeet=-Infinity;
   // Feet may already be closing while hands reach the apex.
   if((pose.high||pose.wide)&&t-Math.min(this.openHands,this.openFeet)<=175)pose={...pose,bottom:true};
  }
  if(pose.arms){
   pose={...pose};
   if(this.ref&&pose.view!==this.ref.view){
    // Track the gap from the last usable view, not the last detected body.
    // Once we switch cameras the user must establish a new top position.
    this.switchAt??=t;this.candidate=null;
    if(t-this.switchAt<270)return {cue:'frame',count:0};
    this.reset();
   }
   this.switchAt=null;
   if(this.ref&&Math.abs(pose.base-this.ref.base)>this.ref.arms*.22)this.reset();
   this.valid=t;
   if(this.ref){
    depth=Math.min(1,Math.max(0,(1-pose.arms/this.ref.arms)/.32));
    pose.top=pose.top&&pose.arms>this.ref.arms*.84;
    pose.bottom=pose.bottom&&pose.arms<this.ref.arms*.78;
   }
   if(pose.top){
    if(!this.ref)this.ref={...pose};
    else for(const key of ['arms','base'])this.ref[key]+=.16*(pose[key]-this.ref[key]);
   }
  }
  const want=this.phase==='down'?pose.bottom:pose.top;
  if(!want)this.candidate=null;
  else if(this.candidate===null)this.candidate=t;
  else if(t-this.candidate>=55){
   if(this.phase==='start'){this.start=t;this.phase='down'}
   else if(this.phase==='down'){this.phase='up';this.bottom=t}
   else if(t-this.bottom>=95&&t-this.start>=(this.kind===3?300:450)){
    count=1;this.phase='down';this.start=t;this.openHands=this.openFeet=-Infinity;
   }
   this.candidate=null;
  }
  if(this.phase==='down'&&pose.top)this.start=t-70;
  return {cue:this.phase,count,depth};
 }
}
host.Movement={posture,Counter};
})(globalThis);
