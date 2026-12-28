// Local colour matting. The large model locates the head. Only an uncertain
// strip near that head is allowed to change. Keep RGB guidance in the crop.
(function(host){
'use strict';
const clamp=x=>Math.min(1,Math.max(0,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
function refine(d,head,prior,w,shape){
 const n=head.length,h=n/w,alpha=head.slice();
 // Separable running box sums. Estimate hair/skin and background only
 // from neighbouring pixels that are well inside or outside the contour.
 function box(src,r){
  const tmp=new Float32Array(n),out=new Float32Array(n);
  for(let y=0;y<h;y++){
   let sum=0;
   for(let x=-r;x<w;x++){
    if(x+r<w)sum+=src[y*w+x+r];
    if(x>r)sum-=src[y*w+x-r-1];
    if(x>=0)tmp[y*w+x]=sum;
   }
  }
  for(let x=0;x<w;x++){
   let sum=0;
   for(let y=-r;y<h;y++){
    if(y+r<h)sum+=tmp[(y+r)*w+x];
    if(y>r)sum-=tmp[(y-r-1)*w+x];
    if(y>=0)out[y*w+x]=sum;
   }
  }
  return out;
 }
 const inner=box(head,2),fg=new Float32Array(n),bg=new Float32Array(n);
 for(let i=0;i<n;i++){
  const p=prior?prior[i]:head[i];
  fg[i]=inner[i]>24.85&&p>.65?1:0;
  bg[i]=inner[i]<.15&&p<.35?1:0;
 }
 const hair=shape?box(shape.hair,6):null;
 const jaw=shape?Math.min(shape.pts[132].y,shape.pts[361].y)-shape.fh*.12:h;
 const original=d.slice();
 const samples=[];
 for(const r of [3,6,10,14])for(let i=0;i<16;i++){
  const t=i*Math.PI/8;
  samples.push(Math.round(Math.sin(t)*r)*w+Math.round(Math.cos(t)*r));
 }
 const radius=11;
 function stats(mask){
  const weight=box(mask,radius),tmp=new Float32Array(n),channels=[];
  for(let k=0;k<3;k++){
   for(let i=0;i<n;i++)tmp[i]=mask[i]*d[i*4+k];
   channels.push(box(tmp,radius));
  }
  return {weight,channels};
 }
 const F=stats(fg),B=stats(bg),near=box(head,6);
 for(let y=6;y<h-6;y++)for(let x=6;x<w-6;x++){
  const i=y*w+x,j=i*4;
  if(near[i]<.01||near[i]>168.99)continue;
  const nf=F.weight[i],nb=B.weight[i];
  if(nf<12||nb<12)continue;
  const soft=near[i]/169,core=inner[i]/25;
  const base=prior?prior[i]*.3+core*.48+soft*.22:core*.74+soft*.26;
  let dot=0,dist=0;
  for(let k=0;k<3;k++){
   const b=B.channels[k][i]/nb,v=F.channels[k][i]/nf-b;
   dot+=v*(d[j+k]-b);dist+=v*v;
  }
  // With poor colour separation, trust the head outline. At a strong
  // edge infer partial coverage from the local foreground/background line.
  const blend=.94*dist/(dist+1050)*smooth(Math.min(soft,1-soft)*4.5);
  const coverage=clamp(dot/(dist+1));
  const free=hair?smooth(hair[i]/34):1;
  const guided=smooth((base+blend*(coverage-base)-.16)/.68);
  // A neck can be almost the same colour as a chin. Never grow the
  // jaw into it. Keep the ear silhouette when its texture is ambiguous.
  const contour=smooth((head[i]*.68+core*.32-.18)/.68);
  const facial=contour*(1-(1-smooth(core*1.35))*blend*(1-coverage));
  const protect=shape?smooth((y-jaw)/15)*(1-free):0;
  let a=guided+(facial-guided)*protect;
  // Avoid coloured halos where the background changes abruptly, e.g.
  // a bright wall beside a dark collar. A local average misses those.
  if(a>.01&&soft<.96&&x>=14&&x<w-14&&y>=14&&y<h-14){
   let inside=1e6,outside=1e6,best=-1;
   for(const offset of samples){
    const t=i+offset,k=t*4;
    if(!fg[t]&&!bg[t])continue;
    const err=(original[k]-d[j])**2+(original[k+1]-d[j+1])**2+(original[k+2]-d[j+2])**2;
    if(fg[t])inside=Math.min(inside,err);
    else if(err<outside){outside=err;best=k;}
   }
   if(inside<1e6&&outside<inside){
    const match=smooth((inside-outside)/(inside+260))*smooth(1-outside/1800);
    a*=1-match*(1-smooth((soft-.56)/.4));
    // Suppress colour spill from a saturated backdrop in mixed pixels.
    if(best>=0&&soft<.78){
     const fg0=F.channels[0][i]/nf,fg1=F.channels[1][i]/nf,fg2=F.channels[2][i]/nf;
     const r=original[best]-fg0,g=original[best+1]-fg1,b=original[best+2]-fg2;
     const intensity=(r+g+b)/3;
     const u=r-intensity,v=g-intensity,z=b-intensity;
     const tint=u*u+v*v+z*z;
     if(tint>1800){
      const amount=clamp((u*(d[j]-fg0)+v*(d[j+1]-fg1)+z*(d[j+2]-fg2))/tint);
      const k=amount*smooth((.78-soft)/.35)*smooth((tint-1800)/5000);
      a*=1-k*.7;
      d[j]-=u*k*.7;d[j+1]-=v*k*.7;d[j+2]-=z*k*.7;
     }
    }
   }
  }
  alpha[i]=a;
  if(a<=0||a>=1)continue;
  for(let k=0;k<3;k++){
   const b=B.channels[k][i]/nb,c=d[j+k];
   const correction=(c-b)*(1-a)/Math.max(a,.32);
   d[j+k]=c+blend*Math.max(-38,Math.min(38,correction));
  }
 }
 const average=box(alpha,1);
 for(let i=0;i<n;i++){
  const m=average[i]/9;
  if(m>0&&m<1)alpha[i]=clamp((alpha[i]*.67+m*.33-.045)/.91);
 }
 return alpha;
}
if(typeof module!=='undefined'&&module.exports)module.exports={refine};
else host.CourtFace.matte={refine};
})(globalThis);
