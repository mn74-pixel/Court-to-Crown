// Anatomical sides from unmirrored pose landmarks. Only retain trajectory numbers.
(function(root){
class Dribble{
 constructor(){this.reset()}
 reset(){this.seen=null;this.history=[];this.last=null;this.flight=null}
 stale(t){if(this.last!==null&&t-this.last>260){this.reset();return true}}
 frame(t,p,w,h,ctx,video){
  const miss=cue=>{const keep=this.history;this.reset();if(cue==='orange')this.history=keep;return {cue,count:0,tracked:false}};
  if(this.last!==null&&(t<=this.last||t-this.last>260))this.reset();
  this.last=t;
  const visible=i=>p?.[i]?.visibility>=.5&&p[i].x>0&&p[i].x<1&&p[i].y>0&&p[i].y<1;
  const ankles=[27,28].filter(visible);
  if(![11,12,23,24].every(visible)||!ankles.length)return miss('hands');
  const floor=Math.max(...ankles.map(i=>p[i].y))*h,H=floor-(p[11].y+p[12].y)*h/2;
  if(H<h*.20)return miss('frame');
  ctx.drawImage(video,0,0,w,h);
  const a=ctx.getImageData(0,0,w,h).data,step=3,n=Math.ceil(w/step),rows=Math.ceil(h/step),mask=new Uint8Array(n*rows);
  for(let y=0;y<rows;y++)for(let x=0;x<n;x++){
   const i=4*step*(y*w+x),r=a[i],g=a[i+1],b=a[i+2];
   if((r>60&&r-g>27&&r>1.36*g&&r-b>33&&g>b-13&&g-b<30)||r>85&&g>26&&r>1.38*g&&r<3.6*g&&g>1.32*b&&r-b>55)mask[y*n+x]=1;
  }
  // Probe circular cores even when the ball touches skin or floor markings.
  const prior=this.seen;
  if(prior&&(t-prior.t>225||Math.abs(prior.H-H)>(H<h*.62?.34:.22)*H||Math.abs(floor-prior.floor)>(H<h*.62?.24:.16)*H||Math.abs(p[23].x-prior.hip)*w>.35*H))this.release=this.seen=this.flight=null;
  // Three binary colour masks only. No raw image data.
  const past=this.history.length===3?this.history.shift():null;
  this.history.push(mask);
  let ball,best=.55;
  const rings=[.068,.09,.113,.14].map(radius=>{
   const r=radius*H/step,offsets=[];
   for(let i=0;i<16;i++)for(const k of [.72,.4,1.33])offsets.push(Math.round(k*r*Math.sin(i*Math.PI/8))*n+Math.round(k*r*Math.cos(i*Math.PI/8)));
   return {radius,r,offsets};
  });
  const cx=w*(p[23].x+p[24].x)/2;
  for(let y=1;y<rows;y++)for(let x=1;x<n;x++){
   if(!mask[y*n+x]||Math.abs(x*step-cx)>.99*H||y*step<floor-.92*H||y*step>floor+.13*H)continue;
   for(const {radius,r,offsets} of rings){
    if(x<r||x+r>=n||y<r||y+r>=rows)continue;
    let score=0;const pos=y*n+x;
    for(let i=0;i<48;i+=3)score+=(mask[pos+offsets[i]]||0)+.4*(mask[pos+offsets[i+1]]||0)-.82*(mask[pos+offsets[i+2]]||0);
    score=score/22.4-Math.abs(radius-.09)*2;
    if(this.seen&&score>.43&&Math.hypot(x*step-prior.x,y*step-prior.y)<.38*H)score+=.125;
    // Prefer plausible lateral travel over static red objects in the background.
    if(H<h*.62&&this.seen){
     const lateral=Math.abs(x*step-prior.x)/H;
     if(lateral>.65&&t-prior.t<145)score-=.37;
     else if(lateral<.27&&score>.38&&Math.abs(y*step-prior.y)<.64*H)score+=.16;
    }
    if(H<h*.62&&past?.length===mask.length&&past[pos]){
     let same=0;for(let i=0;i<48;i+=3)same+=past[pos+offsets[i]]||0;
     if(same>=12)score-=.52;
    }
    if(score>best){best=score;ball={x:x*step,y:y*step}}
   }
  }
  // Backlit ball against a bright court. Require a dark core with a brighter perimeter.
  let redCourt=false;
  if(H>h*.33){
   let red=0;for(let i=0;i<mask.length;i+=7)red+=mask[i];redCourt=red*7>mask.length*.18;
   if(redCourt)ball=null;
   let bestDark=.58;
   const lum=(x,y)=>{const i=4*(y*w+x);return (a[i]+2*a[i+1]+a[i+2])/4};
   const rays=Array.from({length:16},(_,i)=>[Math.cos(i*Math.PI/8),Math.sin(i*Math.PI/8)]);
   if(redCourt)for(const ratio of [.084,.101,.12]){
    const r=ratio*H,step=Math.max(4,Math.round(r*.18));
    const offsets=rays.map(([x,y])=>[Math.round(x*r*.68),Math.round(y*r*.68),Math.round(x*r*1.24),Math.round(y*r*1.24)]);
    for(let y=Math.ceil(Math.max(r,floor-H*.83));y<Math.min(h-r,floor+.09*H);y+=step)for(let x=Math.ceil(Math.max(.45*r,cx-H));x<Math.min(w-.45*r,cx+H);x+=step){
     if(lum(x,y)>139||ankles.some(i=>Math.hypot(x-p[i].x*w,y-p[i].y*h)<.14*H))continue;
     let good=0,total=0;
     for(const [ix,iy,ox,oy] of offsets){
      if(x+ox<0||x+ox>=w||y+oy>=h||y+oy<0)continue;
      total++;const inner=lum(x+ix,y+iy);
      if(inner<145&&lum(x+ox,y+oy)>inner+31)good++;
     }
     const quality=good/total-.012*(16-total);
     if(total>=10&&quality>bestDark){bestDark=quality;ball={x,y}}
    }
   }
  }
  if(!ball){
   // Preserve only a measured descent. A missing bottom never counts.
   if(!this.seen||(!redCourt&&this.flight?.bottom)||t-prior.t>125)return miss('orange');
   return {count:0,tracked:false,cue:'orange'};
  }
  if(this.seen&&t-prior.t>150&&Math.abs(ball.x-prior.x)>.46*H)this.flight=null;
  this.seen={...ball,H,t,floor,hip:p[23].x};
  const {x,y}=ball,dist=i=>!(p[i]?.visibility>=.18)?10:Math.hypot(x-p[i].x*w,y-p[i].y*h)/H,L=dist(15),R=dist(16);
  const hand=Math.min(L,R)<(redCourt?.35:.29)&&Math.abs(L-R)>.055?(L<R?'left':'right'):null;
  // A crossover belongs to the hand that pushed down, before the catch.
  // Hold a close, elevated contact through brief jumps to a shoe or jersey.
  if(this.release&&t-this.release.t>650)this.release=null;
  if(redCourt&&hand&&y<floor-.53*H&&Math.min(L,R)<.25){
   const wrist=p[hand==='left'?15:16];
   if(wrist.visibility>=.6&&wrist.y*h<floor-.43*H)this.release={t,hand,y:wrist.y*h};
  }
  let f=this.flight,side=null;
  if(f&&(t-f.t>1250||Math.hypot(f.x-x,f.y-y)>.76*H||Math.abs(f.floor-floor)>(H<h*.62?.24:.19)*H))this.flight=f=null;
  if(f){
   f.x=x;f.y=y;
   if(!f.bottom&&hand&&y<f.start-.025*H){f.start=y;f.hand=hand;f.t=t}
   if(y-f.start>.145*H&&y>floor-.28*H){
    const r=this.release;
    if(!f.bottom&&redCourt&&r&&t-r.t>=90){
     const wrist=p[r.hand==='left'?15:16];
     if(wrist?.visibility>=.5&&wrist.y*h-r.y>.095*H)f.hand=r.hand;
    }
    f.bottom=Math.max(f.bottom,y);
   }
   if(f.bottom-y>.135*H&&hand&&t-f.t>=195&&(!redCourt||y<floor-.30*H&&t-f.t>=300)){side=f.hand;this.flight=this.release=null}
  }
  if(!this.flight&&hand&&y<floor-(redCourt?.285:.205)*H)this.flight={hand,t,x,y,start:y,bottom:0,floor};
  return {tracked:true,count:side?1:0,side,cue:'bounce'};
 }
}
root.Dribble=Dribble;
})(globalThis);
