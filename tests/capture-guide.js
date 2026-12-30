'use strict';
const assert=require('node:assert/strict');
require('../capture-guide.js');require('../motion-lab.js');
const {framing,Rim,Signature}=MotionLab;
for(const [w,h] of [[1920,1080],[480,640],[320,320]])for(const x of [0,.38,.99])for(const y of [.05,.51,1]){
 const r=framing(x,y,.23,w,h),side=Math.min(w,h);
 assert(r.sx>=0&&r.sy>=0&&r.sx+r.sw<=w+.0001&&r.sy+r.sw<=h+.0001);
 assert(Math.abs((r.sx+r.sw/2-(w-side)/2)/side-r.x)<.00001);
 assert(Math.abs((r.sy+r.sw/2-(h-side)/2)/side-r.y)<.00001);
}
function shot(events){
 const rim=new Rim();let hits=0;
 for(const [t,...blobs] of events){
  const px=new Uint8ClampedArray(96*96*4);
  for(const [x,y,w=14,h=w] of blobs)for(let i=0;i<w;i++)for(let j=0;j<h;j++)
   px.set([231,98,22,255],4*((j+y)*96+i+x));
  if(rim.sample(t,px,96,96))hits++;
 }
 return hits;
}
const a=[41,19],b=[41,54];
assert.equal(shot([[0],[40,a],[97,[40,35]],[171,b],[221,a],[298,b]]),1);
assert.equal(shot([[0],[90,b],[172,a]]),0);
assert.equal(shot([[0],[90,a],[150],[190,b]]),0);
assert.equal(shot([[0],[90,a],[390,b]]),0);
assert.equal(shot([[0],[90,a],[90,b]]),0);
assert.equal(shot([[0],[90,[6,19],[76,19]],[180,[6,54],[76,54]]]),0);
assert.equal(shot([[0],[90,[31,20,33,8]],[190,[31,55,33,8]]]),0);
assert.equal(shot([[0],[90,a],[130,[0,4,91,70]],[190,b]]),0);
assert.equal(shot([[0,a],[90,a],[170,b]]),0);
const ac=new AbortController();let cb,canceled;
const track={muted:false};
const video={readyState:4,currentTime:1,srcObject:{getVideoTracks:()=>[track]},
 requestVideoFrameCallback(f){cb=f;return 5},cancelVideoFrameCallback(i){canceled=i}};
const next=CaptureGuide.frames(video,ac.signal);
assert.equal(next(),undefined);
cb(30,{mediaTime:.04});assert.equal(next(),.04);
video.currentTime=2;assert.equal(next(),undefined);
cb(50,{mediaTime:.04});assert.equal(next(),undefined);
track.muted=true;cb(80,{mediaTime:.08});assert.equal(next(),undefined);
ac.abort();assert.equal(canceled,5);assert.equal(next(),undefined);
const p=Array.from({length:33},(_,i)=>({x:.3,y:i>=27?.88:i>=23?.62:.34,visibility:1}));
const slide=new Signature('feet');
for(let i=0;i<12;i++){
 p.forEach(j=>j.x+=.028);
 assert.equal(slide.frame(i*78,p,480,640).cue,'still');
}
for(let i=12;i<21;i++)slide.frame(i*78,p,480,640);
assert(slide.base);p[27].visibility=0;
assert.equal(CaptureGuide.advice(p,'feet'),'feet');
assert.equal(slide.frame(1700,p,480,640).count,0);assert(!slide.base);
console.log('Frame identity, hoop alignment, occlusion, motion, stance and signal loss verified');
// Camera still renders but the browser never delivers its promised callback.
{
 let now=0,total=1,dropped=0;
 const session=new AbortController();
 const camera={readyState:4,currentTime:0,requestVideoFrameCallback:()=>1,
  getVideoPlaybackQuality:()=>({totalVideoFrames:total,droppedVideoFrames:dropped})};
 const poll=CaptureGuide.frames(camera,session.signal,()=>now);
 assert.equal(poll(),undefined);
 now=250;total++;assert.equal(poll(),.25);
 now=370;camera.currentTime=1;assert.equal(poll(),undefined);
 total++;dropped++;assert.equal(poll(),undefined);
 now=500;total++;assert.equal(poll(),.5);
 camera.paused=true;total++;assert.equal(poll(),undefined);
 session.abort();camera.paused=false;assert.equal(poll(),undefined);
}
{
 const recovery=CaptureGuide.recovery(), input={x:.295,y:.705,z:.082,visibility:1};
 const model={detectForVideo:()=>({landmarks:[[input,{...input,x:.02}]]})};
 const ctx={drawImage(){},fillRect(){}};
 const detect=()=>recovery.detect(ctx,{},360,640,model,500);
 recovery.observe(0,false);recovery.observe(450,false);
 const [p,edge]=detect();
 assert(Math.abs(p.x-.25)<1e-6&&Math.abs(p.y-.75)<1e-6&&edge.visibility===0);
 recovery.observe(550,true);assert.equal(detect()[0].x,p.x);
 recovery.reset();assert.equal(detect()[0].x,input.x);
 model.detectForVideo=()=>({landmarks:[]});assert.equal(detect(),undefined);
}
{
 const r=CaptureGuide.recovery(),ctx={drawImage(_,x,y,w){this.zoom=w/640},fillRect(){}};
 let p=Array.from({length:33},()=>({x:.5,y:.5,z:0,visibility:1}));
 const read=t=>r.detect(ctx,{},640,360,{detectForVideo:()=>({landmarks:p?[p]:[]})},t);
 read(0);r.observe(0,true);p=null;
 for(const t of [70,180,290]){assert.equal(read(t),undefined);r.observe(t,false)}
 assert.equal(read(350),undefined);assert(ctx.zoom>1);
 r.observe(470,false);read(550);assert.equal(ctx.zoom,1);
 r.reset();read(800);assert.equal(ctx.zoom,1);
}
