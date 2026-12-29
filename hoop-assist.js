// Rear-camera shot suggestions are never committed without a tap.
window.HoopAssist=({$,tr,bind,score,canUndo,log})=>{
 const video=$('rim43'),overlay=$('aim48'),c=overlay.getContext('2d'),size=$('diam48');
 const btn=k=>overlay.closest('.scope48').querySelector('[data-lab="'+k+'48"]');
 const status=$('seen43'),tag=$('focus48'),lock=btn('lock'),tracker=new MotionLab.Rim();
 const cv=document.createElement('canvas'),read=cv.getContext('2d',{willReadFrequently:true});
 cv.width=cv.height=96;
 const set=(el,text)=>{if(el.textContent!==text)el.textContent=text};
 const hint=tr('Tap the rim, adjust the oval, then lock.','Toca el aro, ajusta el óvalo y fíjalo.');
 const follow=tr('Watching for an orange ball','Buscando el balón naranja');
 let target=MotionLab.framing(.5,.5,.21,1,1),locked=false,facing='environment',session,ready=false,drag=false;
 let until=0,trail=[],dot=null,paused=false;
 function clear(){tracker.reset();dot=null;trail=[];until=0}
 function draw(){
  const x=target.x*640,y=target.y*640,d=target.diameter*640,r=d/2;
  c.clearRect(0,0,640,640);
  const a=locked?'#74ffda':'#ffce67';
  c.lineWidth=3;c.strokeStyle=a;c.lineJoin=c.lineCap='round';
  for(const sign of [-1,1]){
   c.beginPath();c.moveTo(x+sign*(r+20),y);c.lineTo(x+sign*(r+6),y);c.stroke();
   if(!locked){c.beginPath();c.moveTo(x,y+sign*(d*.12+19));c.lineTo(x,y+sign*(d*.12+6));c.stroke()}
  }
  c.beginPath();c.ellipse(x,y,r,d*.112,0,0,Math.PI*2);
  c.lineWidth=7;c.strokeStyle='#04121fa1';c.stroke();c.lineWidth=3;c.strokeStyle=a;c.stroke();
  if(trail.length){
   c.beginPath();for(const p of trail)c.lineTo(x+(p.x-.5)*d/.4,y+(p.y-.5)*d/.4);
   c.strokeStyle='#fff4c4';c.lineWidth=4;c.stroke();
  }
  if(dot){
   c.beginPath();c.arc(x+(dot.x-.5)*d/.4,y+(dot.y-.5)*d/.4,10,0,Math.PI*2);
   c.fillStyle='#ff892c';c.fill();c.strokeStyle='#fff';c.stroke();
  }
 }
 function adjust(x,y){
  target=MotionLab.framing(x,y,+size.value/100,video.videoWidth||1,video.videoHeight||1);
  clear();draw();
 }
 function refresh(){
  set($('total48'),score().join(' / '));btn('undo').disabled=!canUndo();
  size.disabled=locked;lock.disabled=!ready;
  set(lock,locked?tr('Adjust','Ajustar'):tr('Lock hoop','Fijar aro'));
  set(tag,paused?tr('PAUSED','EN PAUSA'):locked?tr('TRACKING','SEGUIMIENTO'):tr('AIM','ENCUADRE'));
  overlay.parentElement.classList.toggle('locked48',locked);
  if(ready)set(status,paused?tr('Video paused · waiting…','Vídeo en pausa…'):locked?follow:hint);
 }
 function place(e){
  const rect=overlay.getBoundingClientRect();
  adjust((e.clientX-rect.x)/rect.width,(e.clientY-rect.y)/rect.height);
 }
 overlay.onpointerdown=e=>{
  if(locked||!e.isPrimary||e.button!==0)return;
  drag=e.pointerId;overlay.setPointerCapture(drag);place(e);
 };
 overlay.onpointermove=e=>{if(drag===e.pointerId&&!locked)place(e)};
 overlay.onlostpointercapture=()=>drag=false;
 size.oninput=()=>adjust(target.x,target.y);
 lock.onclick=()=>{locked=!locked;clear();refresh();draw()};
 for(const [key,kind] of [['good','made'],['bad','missed'],['undo','undo']]){
  btn(key).onclick=()=>{log(kind);clear();refresh();draw();if(session.signal.aborted)set(tag,'MANUAL')};
 }
 async function start(){
  session?.abort();session=new AbortController();
  const {signal}=session;
  let stream,id,stamp=-1,last=0,shape='';
  const stop=()=>stream?.getTracks().forEach(t=>t.stop());
  signal.addEventListener('abort',()=>{cancelAnimationFrame(id);stop();video.srcObject=null},{once:true});
  const fail=()=>{
   if(signal.aborted)return;
   session.abort();locked=ready=false;clear();draw();refresh();set(tag,tr('MANUAL','MANUAL'));
   set(status,tr('No video. You can still log shots.','Sin vídeo. Puedes anotar a mano.'));
  };
  paused=ready=locked=false;refresh();adjust(.5,.5);
  set(status,tr('Starting camera…','Activando cámara…'));
  try{
   stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:facing},width:{ideal:1280},height:{ideal:720}},audio:false});
   if(signal.aborted)return stop();
   video.srcObject=stream;
   const track=stream.getVideoTracks()[0];track.onended=fail;
   const lost=()=>{if(signal.aborted)return;paused=true;clear();draw();refresh()};
   track.onmute=lost;
   await video.play();if(signal.aborted)return;
   const frame=CaptureGuide.frames(video,signal);
   ready=true;refresh();last=performance.now();
   function sample(t){
    if(signal.aborted)return;
    id=requestAnimationFrame(sample);
    if(t-last<32)return;
    const time=frame();
    if(time==null){
     if(!paused&&t-last>320)lost();
     return;
    }
    const w=video.videoWidth,h=video.videoHeight;
    if(!w||!h)return;
    if(shape!==w+'x'+h){
     if(shape)locked=false;
     shape=w+'x'+h;adjust(target.x,target.y);refresh();
    }
    if(paused||time<stamp||stamp>=0&&time-stamp>.27){paused=false;clear();draw();refresh()}
    last=t;stamp=time;
    if(!locked)return;
    const {sx,sy,sw}=target;
    try{
     read.drawImage(video,sx,sy,sw,sw,0,0,96,96);
     const hit=tracker.sample(t,read.getImageData(0,0,96,96).data,96,96);
     if(hit){until=t+2400;set(status,tr('Possible basket · confirm below','Posible canasta · confirma abajo'))}
     if(until&&t>=until){until=0;set(status,follow)}
     if(hit||!until){trail=tracker.path.slice();dot=tracker.point;draw()}
    }catch{fail()}
   }
   id=requestAnimationFrame(sample);
  }catch{fail()}
 }
 btn('flip').onclick=()=>{facing=facing==='user'?'environment':'user';start()};
 bind(()=>session?.abort());start();
};
