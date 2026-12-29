// Pose samples live only for this set. A style consists of four small integers.
(function(root){
'use strict';
const band=n=>Math.min(4,Math.max(0,Math.round(n)));
class Signature{
 constructor(kind){this.kind=kind;this.reset()}
 reset(){
  this.last=this.base=this.held=this.side=this.t0=this.candidate=this.open=null;
  this.sideAt=0;this.next='R';this.previous=null;
 }
 stale(t){if(this.last!=null&&t-this.last>420){this.reset();return {tracked:false,count:0,cue:'frame'}}}
 frame(t,p,w,h){
  const missing={tracked:false,count:0,cue:'frame'};
  if(!Number.isFinite(t)||!p){this.reset();return missing}
  if(t===this.last)return missing;
  if(t<this.last||t-this.last>420||w!==this.w||h!==this.h)this.reset();
  this.last=t;this.w=w;this.h=h;
  const foot=this.kind==='feet',hands=this.kind==='rhythm',shot=this.kind==='release';
  const need=[11,12,23,24,...(foot?[27,28]:[15,16])];
  if(!w||!h||need.some(i=>!(p?.[i]?.visibility>=.58&&p[i].x>.015&&p[i].x<.985&&p[i].y>.015&&p[i].y<.985))){
   this.reset();return missing;
  }
  const mid=(i,k)=>(p[i][k]+p[i+1][k])/2;
  const span=(mid(23,'y')-mid(11,'y'))*h,cx=mid(23,'x')*w;
  if(span<h*.105||span>h*.64||this.previous&&(Math.abs(this.previous.x-cx)>span*.75||Math.abs(this.previous.span/span-1)>.32)){
   this.reset();return missing;
  }
  this.previous={x:cx,span};
  const ratio=i=>(mid(11,'y')-p[i].y)*h/span;
  const out={tracked:true,count:0,cue:'center'};
  const hold=(v,delay)=>{
   if(!v||v!==this.candidate){this.candidate=v;this.t0=t;return false}
   if(this.held===v||t-this.t0<delay)return false;
   this.held=v;return true;
  };
  if(foot){
   const feet=mid(27,'x')*w;
   if(!this.base){
    if(hold('C',460))this.base={cx,feet};
    return out;
   }
   const shift=(this.base.cx-cx)/span,step=(this.base.feet-feet)/span;
   const dir=shift>.38&&step>.25?'R':shift<-.38&&step<-.25?'L':Math.abs(shift)<.22?'C':null;
   out.cue=this.next;
   if(hold(dir,95)&&dir===this.next){
    this.next=dir==='R'?'L':'R';
    out.count=1;out.value=band(4*(Math.abs(shift)-.31));out.cue=this.next;
   }
   return out;
  }
  const a=ratio(15),b=ratio(16);
  if(hands){
   const d=a-b;
   const dir=Math.max(a,b)<.25?(d>.32?'R':d<-.32?'L':null):null;
   out.cue=this.side==='L'?'R':this.side==='R'?'L':'switch';
   if(hold(dir,60)&&this.side!==dir){
    const gap=t-this.sideAt;
    if(this.side&&gap>=180&&gap<=1540){out.count=1;out.value=band((870-gap)/136)}
    this.side=dir;this.sideAt=t;
   }
  }else if(shot){
   const state=Math.max(a,b)<-.44?'low':Math.max(a,b)>.59&&Math.min(a,b)>.02?'up':null;
   out.cue=this.open===null?'load':'lift';
   if(hold(state,90)){
    if(state==='low')this.open=t;
    if(state==='up'&&this.open!==null){
     if(t-this.open<2800){out.count=1;out.value=band(Math.max(a,b)*4-2)}
     this.open=null;
    }
   }
  }else{
   const spread=Math.abs(p[16].x-p[15].x)*w/span;
   const pose=Math.min(a,b)>.49?'V':Math.max(a,b)>.55&&Math.min(a,b)<-.28?'one':spread>1.8&&Math.abs(a)+Math.abs(b)<.84?'wide':null;
   out.cue=pose||'pose';
   if(hold(pose,720)){out.count=1;out.value=['one','V','wide'].indexOf(pose)}
  }
  return out;
 }
}
// A manually framed rim. Detect an orange moving ball above then below it.
// Suggestions require confirmation. No credit, ranking or coins depend on this.
class Rim{
 constructor(){this.reset()}
 reset(){this.last=null;this.up=null;this.cool=0;this.prev=null}
 sample(t,pixels,w,h){
  if(t<=this.last||t-this.last>270||this.w!==w||this.h!==h)this.reset();
  this.last=t;this.w=w;this.h=h;
  const prev=this.prev;this.prev=new Uint8Array(w*h);
  let count=0,x=0,y=0;
  for(let i=0;i<w*h;i++){
   const j=i*4,r=pixels[j],g=pixels[j+1],b=pixels[j+2];
   if(r>82&&r>g*1.27&&g>b*1.24&&g>r*.29){
    this.prev[i]=1;
    if(prev&&!prev[i]){count++;x+=i%w;y+=Math.floor(i/w)}
   }
  }
  if(t<this.cool||count<w*h*.002||count>w*h*.17)return false;
  x/=count*w;y/=count*h;
  if(x<.27||x>.73){this.up=null;return false}
  if(y<.46)this.up={x,t};
  else if(y>.56&&this.up&&t-this.up.t<510&&Math.abs(this.up.x-x)<.2){
   this.up=null;this.cool=t+980;return true;
  }
  return false;
 }
}
root.MotionLab={Signature,Rim};
})(globalThis);
