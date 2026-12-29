// Coordinates are in the video plane. The video and overlay use the same fit and mirror.
(function(root){
'use strict';
const links=[[11,12],[11,13],[13,15],[12,14],[14,16],[11,23],[12,24],[23,24],[23,25],[24,26],[25,27],[26,28]];
const joints=[11,12,13,14,15,16,23,24,25,26,27,28];
const valid=a=>a?.visibility>=.53&&Number.isFinite(a.x+a.y)&&a.x>.01&&a.x<.99&&a.y>.01&&a.y<.99;
function advice(p,kind){
 const seen=i=>valid(p?.[i]);
 const both=i=>seen(i)&&seen(i+1),either=i=>seen(i)||seen(i+1);
 if(!either(11)&&!either(23))return 'frame';
 if(!(kind===1||kind===2||kind===4?either:both)(11))return 'shoulders';
 if(['rhythm','release','pose',3].includes(kind)&&!both(15)||kind===2&&!either(15))return 'hands';
 if(!(kind===1||kind===2||kind===4?either:both)(23))return 'waist';
 if((kind===1||kind===4)&&!either(27)||[3,'feet'].includes(kind)&&!both(27))return 'feet';
 return 'frame';
}
// Only smooth the display. Counters receive the original estimates.
function paint(){
 const prior=[];
 return (c,p,w,h,active,t)=>{
  c.clearRect(0,0,w,h);
  const pts=[],a=active?'#60ffcf':'#ffc35c',r=Math.max(2.1,Math.min(w,h)*.0076);
  for(const i of joints){
   const u=p?.[i],v=prior[i];
   if(!valid(u)){prior[i]=null;continue}
   let x=u.x*w,y=u.y*h;
   if(v&&t>v.t&&t-v.t<185&&Math.hypot(x-v.x,y-v.y)<r*10){
    const blend=Math.exp((v.t-t)/61);x+=(v.x-x)*blend;y+=(v.y-y)*blend;
   }
   pts[i]=prior[i]={x,y,t};
  }
  c.save();c.lineCap='round';c.lineJoin='round';
  c.beginPath();
  for(const [i,j] of links)if(pts[i]&&pts[j]){
   c.moveTo(pts[i].x,pts[i].y);c.lineTo(pts[j].x,pts[j].y);
  }
  c.lineWidth=r*1.6;c.strokeStyle='#032134aa';c.stroke();
  c.lineWidth=r*.76;c.strokeStyle=a;c.stroke();
  c.fillStyle='#061d2f';c.lineWidth=r*.6;
  for(const i of joints)if(pts[i]){
   c.beginPath();c.arc(pts[i].x,pts[i].y,i===15||i===16?r*1.5:r,0,Math.PI*2);c.fill();c.stroke();
  }
  c.restore();
 };
}
// When available, use decoded video frames to detect a stalled stream.
// A separate animation tick remains alive for the lost-signal prompt.
function frames(video,signal,clock=()=>performance.now()){
 let id,stamp,sequence=0,used=0,prior,lastPresented,backup=false;
 let callbacks=typeof video.requestVideoFrameCallback==='function';
 let lastFresh=clock();
 function schedule(){
  try{id=video.requestVideoFrameCallback(mark)}catch{callbacks=false}
 }
 function mark(_,meta){
  if(signal.aborted||backup)return;
  stamp=meta?.mediaTime;sequence++;
  schedule();
 }
 function presented(){
  try{
   const q=video.getVideoPlaybackQuality?.();
   if(q?.totalVideoFrames>0)return q.totalVideoFrames-(q.droppedVideoFrames||0);
  }catch{}
  return video.webkitDecodedFrameCount;
 }
 if(callbacks)schedule();
 signal.addEventListener('abort',()=>{if(id!=null)video.cancelVideoFrameCallback?.(id)},{once:true});
 return ()=>{
  const track=video.srcObject?.getVideoTracks?.()[0];
  if(signal.aborted||video.readyState<2||video.paused||track?.muted||track?.readyState==='ended')return;
  const now=clock();
  if(!backup&&callbacks&&sequence!==used){
   used=sequence;
   if(Number.isFinite(stamp)&&stamp!==prior){
    lastFresh=now;lastPresented=presented();prior=stamp;return stamp;
   }
  }
  // Some camera previews render without firing callbacks. Never count
  // advancing wall time alone as evidence of another frame.
  const n=presented(),old=lastPresented;
  lastPresented=n;
  if(Number.isFinite(n)){
   if(old==null||n<=old||callbacks&&!backup&&now-lastFresh<180)return;
   backup=true;
   return now/1000;
  }
  if(callbacks||!Number.isFinite(video.currentTime)||video.currentTime===prior)return;
  prior=video.currentTime;return prior;
 };
}
// Retry with a margin around the entire frame if the detector loses its crop.
// Keep a successful crop stable. Never pass synthetic or cached joints to scoring.
function recovery(){
 let margin=0,since=null;
 return {
  reset(){margin=0;since=null},
  observe(t,ok){
   if(ok){since=null;return}
   since??=t;
   if(t-since>=420){margin=margin?0:.09;since=t}
  },
  detect(ctx,source,w,h,model,t){
   const m=margin,s=1-2*m;
   if(m){ctx.fillStyle='#444';ctx.fillRect(0,0,w,h)}
   ctx.drawImage(source,w*m,h*m,w*s,h*s);
   const p=model.detectForVideo(ctx.canvas,t).landmarks[0];
   if(!m||!p)return p;
   return p.map(a=>{
    const x=(a.x-m)/s,y=(a.y-m)/s;
    return {...a,x,y,z:a.z/s,visibility:x<0||y<0||x>1||y>1?0:a.visibility};
   });
  }
 };
}
root.CaptureGuide={paint,advice,frames,recovery};
})(globalThis);
