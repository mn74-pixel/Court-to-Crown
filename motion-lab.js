// Pose samples live only for this set. A style consists of four small integers.
(function(root){
'use strict';
const band=n=>Math.min(4,Math.max(0,Math.round(n)));
class Signature{
 constructor(kind){this.kind=kind;this.reset()}
 reset(){
  this.last=this.base=this.held=this.side=this.t0=this.candidate=this.open=null;
  this.sideAt=0;this.next='R';this.previous=this.origin=null;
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
    // Require one stable starting pose. A slow slide during calibration
    // must not become the neutral position halfway across the screen.
    if(!this.origin||Math.abs(cx-this.origin.cx)>span*.105||Math.abs(feet-this.origin.feet)>span*.14){
     this.origin={cx,feet};this.candidate=null;
    }
    out.cue='still';
    if(hold('C',460)){this.base={cx,feet};out.cue=this.next}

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
// The preview is a center-cropped square. The draggable ellipse spans 40% of
// the sampling area. Keep that entire area inside the actual sensor image.
function framing(x,y,diameter,w,h){
 const size=Math.max(.225,Math.min(.94,diameter/.4)),side=Math.min(w,h);
 const clip=n=>Math.max(size/2,Math.min(1-size/2,n));
 x=clip(x);y=clip(y);
 return {x,y,diameter:size*.4,size,sx:(w-side)/2+(x-size/2)*side,sy:(h-side)/2+(y-size/2)*side,sw:size*side};
}
class Rim{
 constructor(){this.reset()}
 reset(){
  this.last=this.up=this.point=null;this.cool=0;this.ready=false;
  this.path=[];this.prev?.fill(0);
 }
 sample(t,pixels,w,h){
  const n=w*h;
  if(!Number.isFinite(t)||!pixels||pixels.length!==n*4||!(w>0&&h>0)){this.reset();return false}
  if(this.last===t)return false;
  if(t<this.last||t-this.last>270||this.w!==w||this.h!==h)this.reset();
  if(this.w!==w||this.h!==h){
   this.w=w;this.h=h;this.prev=new Uint8Array(n);this.mask=new Uint8Array(n);this.queue=new Int32Array(n);
  }
  this.last=t;this.point=null;
  const {prev,mask,queue}=this;
  let changed=0;
  for(let i=0;i<n;i++){
   const j=i*4,r=pixels[j],g=pixels[j+1],b=pixels[j+2];
   const orange=+(r>68&&r>g*1.22&&g>b*1.17&&g>r*.27&&r-b>42);
   mask[i]=orange&&!prev[i]?1:0;
   changed+=orange!==prev[i];prev[i]=orange;
  }
  if(!this.ready||t<this.cool||changed>n*.19){
   this.up=null;this.path=[];this.ready=true;return false;
  }
  if(this.up&&t-this.up.t>410){this.up=null;this.path=[]}
  // Keep separate objects separate. Averaging two orange sleeves can put
  // a fictitious ball exactly in the middle of the hoop.
  let best=0;
  const visit=j=>{if(mask[j]){mask[j]=0;queue[tail++]=j}};
  let tail;
  for(let i=0;i<n;i++){
   if(!mask[i])continue;
   let left=w,right=0,top=h,bottom=0,cx=0,cy=0;
   tail=0;visit(i);
   for(let j=0;j<tail;j++){
    const u=queue[j],x=u%w,y=(u/w)|0;
    cx+=x;cy+=y;left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
    if(x>0)visit(u-1);if(x<w-1)visit(u+1);
    if(y>0)visit(u-w);if(y<h-1)visit(u+w);
   }
   const dx=(right-left+1)/w,dy=(bottom-top+1)/h;
   if(tail<n*.002||tail>n*.081||dx>.335||dy>.335||dx>dy*3.4||dy>dx*2.35||tail<dx*dy*n*.24)continue;
   const x=(cx/tail+.5)/w,y=(cy/tail+.5)/h;
   if(Math.abs(x-.5)>.27)continue;
   const weight=tail*(1-Math.abs(x-(this.up?.x??.5)));
   if(weight>best){best=weight;this.point={x,y,t,area:tail}}
  }
  if(!this.point){this.up=null;this.path=[];return false}
  const {x,y,area}=this.point,a=this.up;
  if(a&&(Math.abs(x-a.x)>.19||y<a.y-.045||Math.max(area,a.area)>5*Math.min(area,a.area))){
   this.path=[];this.up=null;
  }
  if(y<.46){this.up=this.point;this.path.push(this.point);this.path=this.path.slice(-5);return false}
  if(!this.up)return false;
  this.path.push(this.point);this.path=this.path.slice(-6);
  if(y<.56)return false;
  this.up=null;
  const crossing=a.x+(x-a.x)*(.5-a.y)/(y-a.y);
  if(Math.abs(crossing-.5)>.146||Math.abs(x-.5)>.205||t-a.t>390||y-a.y>.64||y-a.y<.12)return false;
  this.cool=t+1050;return true;
 }
}
root.MotionLab={Signature,Rim,framing};
})(globalThis);
