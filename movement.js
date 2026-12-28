/* Image-plane geometry in video pixels. Quantities are relative to the
   player's own limb lengths. No frame history or biometric templates. */
(function(host){
'use strict';
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function angle(a,b,c){
 const cos=((a.x-b.x)*(c.x-b.x)+(a.y-b.y)*(c.y-b.y))/(dist(a,b)*dist(b,c));
 return Math.acos(Math.min(1,Math.max(-1,cos)))*180/Math.PI;
}
function posture(kind,points,w,h){
 if(!points||points.length<29)return null;
 const p=points.map(a=>({x:a.x*w,y:a.y*h,v:a.x>.005&&a.x<.995&&a.y>.005&&a.y<.995?a.visibility??1:0}));
 const confidence=ids=>Math.min(...ids.map(i=>p[i].v));
 const sq=kind===1;
 if(kind===3){
  if(confidence([11,12,15,16,23,24,27,28])<.52)return null;
  const span=dist(p[11],p[12]),gap=Math.abs(p[27].x-p[28].x);
  if(span<.06*w||p[27].y-p[11].y<.35*h)return null;
  const high=p[15].y<p[11].y-.38*span&&p[16].y<p[12].y-.38*span;
  const low=p[15].y>p[11].y+.5*span&&p[16].y>p[12].y+.5*span;
  return {top:low&&gap<span*1.28,bottom:high&&gap>span*1.36};
 }
 const need=sq?[11,23,25,27]:kind===2?[11,13,15,23]:[11,13,23,27];
 const left=confidence(need),right=confidence(need.map(i=>i+1));
 if(Math.max(left,right)<.53)return null;
 const k=right>left?1:0;
 const [s,e,r,b,n,a]=[11,13,15,23,25,27].map(i=>p[i+k]);
 if(sq){
  const leg=dist(b,n)+dist(n,a),knee=angle(b,n,a);
  if(leg<.21*h||s.y>=b.y||b.y>=a.y||n.y>=a.y||Math.abs(b.x-a.x)>leg*.75)return null;
  // Looking straight on, the thigh foreshortens before the knee angle
  // is apparent. Compare both thighs against the visible shins.
  const front=confidence([23,24,25,26,27,28])>.55&&dist(p[11],p[12])>leg*.24;
  const ratio=(p[25].y+p[26].y-p[23].y-p[24].y)/Math.max(1,p[27].y+p[28].y-p[25].y-p[26].y);
  const reach=(a.y-b.y)/leg;
  return {top:knee>149&&reach>.82&&(!front||ratio>.87),bottom:knee<121&&reach<.84||front&&ratio<.74};
 }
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
  const bend=Math.min(angle(p[11],p[13],p[15]),angle(p[12],p[14],p[16]));
  return {top:bend>137,bottom:bend<121,arms,base:(p[15].y+p[16].y)/2};
 }
 if(a.v<.46||length<w*.32||Math.abs(s.y-a.y)>length*.52||angle(s,b,a)<145||e.y<s.y-.04*length)return null;
 if(kind===4)return {hold:e.y>s.y+.06*length&&Math.abs(e.x-s.x)<length*.25};
 const elbow=angle(s,e,r),arm=dist(s,e)+dist(e,r),reach=(r.y-s.y)/arm;
 if(arm<.16*length||r.y<=s.y)return null;
 return {top:elbow>146&&reach>.68,bottom:elbow<117&&reach<.8};
}
class Counter{
 constructor(kind){this.kind=kind;this.last=null;this.fraction=0;this.reset()}
 reset(){this.ref=null;this.phase='start';this.candidate=null;this.valid=null;this.held=false}
 step(t,pose){
  const dt=this.last===null?0:t-this.last;this.last=t;
  if(dt<0||dt>650||this.valid!==null&&t-this.valid>550)this.reset();
  if(!pose){this.candidate=null;this.held=false;return {cue:'frame',count:0}}
  this.valid=t;
  if(this.kind===4){
   if(pose.hold&&this.held)this.fraction+=dt;
   this.held=pose.hold;
   const count=Math.floor(this.fraction/1000);this.fraction-=count*1000;
   return {cue:this.held?'hold':'frame',count};
  }
  let count=0;
  if(this.phase!=='start'&&t-this.start>14000)this.reset();
  if(pose.arms){
   if(this.ref&&Math.abs(pose.base-this.ref.base)>this.ref.arms*.22)this.reset();
   if(this.ref){
    pose.top=pose.top&&pose.arms>this.ref.arms*.87;
    pose.bottom=pose.bottom&&pose.arms<this.ref.arms*.78;
   }
   if(pose.top&&(!this.ref||pose.arms>this.ref.arms))this.ref=pose;
  }
  const want=this.phase==='down'?pose.bottom:pose.top;
  if(!want)this.candidate=null;
  else if(this.candidate===null)this.candidate=t;
  else if(t-this.candidate>=55){
   if(this.phase==='start'){this.start=t;this.phase='down'}
   else if(this.phase==='down'){this.phase='up';this.bottom=t}
   else if(t-this.bottom>=95&&t-this.start>=(this.kind===3?300:450)){
    count=1;this.phase='down';this.start=t;
   }
   this.candidate=null;
  }
  if(this.phase==='down'&&pose.top)this.start=t-70;
  return {cue:this.phase,count};
 }
}
host.Movement={posture,Counter};
})(globalThis);
