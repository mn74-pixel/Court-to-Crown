// One short-lived capture session. Camera and microphone are mutually exclusive.
// The caller owns the abort signal; late grants are stopped before use.
const stop=stream=>stream.getTracks().forEach(track=>track.stop());
let warming=false;
window.WorkoutSensors={warm(){
 if(warming||window.CourtPocket||navigator.connection?.saveData||!isSecureContext)return;
 warming=true;
 // Warm only static tracker resources. Never open devices before Start.
 for(const path of ['./models/pose_lite.bin','./face/vision_bundle.js?v=12']){
  const link=document.createElement('link');link.rel='preload';link.as='fetch';link.crossOrigin='anonymous';link.href=path;document.head.append(link);
 }
},async capture({kind,signal,video,canvas,update,fail,status,tracker,facing='user'}){
 const audio=kind===0;
 if(!navigator.mediaDevices?.getUserMedia||!isSecureContext)throw Error('unsupported');
 let stream,context,model,source,node,id;
 signal.addEventListener('abort',()=>{
  cancelAnimationFrame(id);
  if(stream)stop(stream);
  if(node){node.port.onmessage=null;node.disconnect();node.port.close()}
  source?.disconnect();context?.close().catch(()=>{});
  if(video)video.srcObject=null;
  model?.close();
 },{once:true});
 if(audio){
  const AC=window.AudioContext||window.webkitAudioContext;
  if(!AC||!window.AudioWorkletNode)throw Error('unsupported');
  context=new AC();
  // Resume from the button gesture, before any asynchronous permission prompt.
  context.resume().catch(()=>{if(!signal.aborted)fail('unsupported')});
 }
 const constraints=audio?{audio:{channelCount:1,echoCancellation:false,autoGainControl:false,noiseSuppression:false},video:false}:
   {audio:false,video:{facingMode:{ideal:facing},width:{ideal:960},height:{ideal:720},frameRate:{ideal:24}}};
 stream=await navigator.mediaDevices.getUserMedia(constraints);
 if(signal.aborted){stop(stream);return}
 for(const track of stream.getTracks())track.onended=()=>{if(!signal.aborted)fail('ended')};
 if(audio){
  await context.audioWorklet.addModule('./bounce.js?v=68');
  if(signal.aborted)return;
  source=context.createMediaStreamSource(stream);
  node=new AudioWorkletNode(context,'court-meter');
  const mic=stream.getAudioTracks()[0];let epoch=0;
  const interrupt=()=>{
   if(signal.aborted)return;
   node.port.postMessage({epoch:++epoch,paused:mic.muted});
   update({count:0,run:0,ready:false,meter:0,time:0});
  };
  mic.onmute=mic.onunmute=interrupt;
  if(mic.muted)interrupt();
  node.port.onmessage=({data})=>{if(!signal.aborted&&!mic.muted&&data.epoch===epoch)update(data)};
  node.onprocessorerror=()=>{if(!signal.aborted)fail('ended')};
  source.connect(node);node.connect(context.destination);
  await context.resume();return;
 }
 const rear=(stream.getVideoTracks()[0]?.getSettings?.().facingMode||facing)==='environment';
 video.parentElement?.classList.toggle('rear48',rear);
 status('loading');
 video.muted=true;video.playsInline=true;video.srcObject=stream;await video.play();
 if(signal.aborted)return;
 const {FilesetResolver,PoseLandmarker}=await import('./face/vision_bundle.js?v=12');
 const [files,weights]=await Promise.all([FilesetResolver.forVisionTasks('./face'),(async()=>{
  const res=await fetch('./models/pose_lite.bin',{signal,priority:'high'});
  if(!res.ok)throw Error('model');
  const size=Number(res.headers.get('content-length'));
  if(res.headers.get('content-encoding')||!res.body?.getReader||!size||size>24000000)return new Uint8Array(await res.arrayBuffer());
  const reader=res.body.getReader(),out=new Uint8Array(size);let offset=0;
  for(;;){const {done,value}=await reader.read();if(done)break;out.set(value,offset);offset+=value.length;
   if(kind!==6)status('download',Math.floor(100*offset/size));}
  if(offset!==size)throw Error('model');return out;
 })()]);
 if(kind!==6)status('prepare');
 if(signal.aborted)return;
 model=await PoseLandmarker.createFromOptions(files,{baseOptions:{modelAssetBuffer:weights,delegate:'CPU'},runningMode:'VIDEO',numPoses:1,minPoseDetectionConfidence:.43,minPosePresenceConfidence:.43,minTrackingConfidence:.61});
 if(signal.aborted){model.close();return}
 const counter=tracker||new RepTracking(kind);
 const feed=document.createElement('canvas'),ctx=feed.getContext('2d',{alpha:false});
 const overlay=canvas.getContext('2d');
 const recover=CaptureGuide.recovery(),draw=CaptureGuide.paint(),nextFrame=CaptureGuide.frames(video,signal);
 let dim=0,missing=null,check=0,stalled=false;
 const track=stream.getVideoTracks()[0];
 const reset=()=>{
  recover.reset();counter.reset();overlay.clearRect(0,0,canvas.width,canvas.height);missing=null;dim=0;
  stalled=true;
  if(!signal.aborted)update({tracked:false,cue:'signal',count:0});
 };
 track.onmute=reset;
 let previous=-1,then=performance.now()-65;
 function frame(){
  if(signal.aborted)return;
  id=requestAnimationFrame(frame);
  const t=performance.now();
  if(t-then<64)return;
  const media=nextFrame();
  if(media==null){
   const lost=counter.stale(t);
   if(lost||!stalled&&t-then>650)reset();
   return;
  }
  if(media<previous||previous>=0&&media-previous>.62)counter.reset();
  stalled=false;then=t;previous=media;
  const scale=640/Math.max(video.videoWidth,video.videoHeight);
  const w=Math.round(video.videoWidth*scale),h=Math.round(video.videoHeight*scale);
  if(!Number.isFinite(w+h)||!w||!h)return;
  if(w!==feed.width||h!==feed.height){
   recover.reset();counter.reset();
   canvas.width=feed.width=w;canvas.height=feed.height=h;
  }
  try{
   const p=recover.detect(ctx,video,w,h,model,t);
   const result=counter.frame(t,p,w,h,ctx,video);
   recover.observe(t,result.tracked||result.count);
   draw(overlay,p,w,h,result.tracked&&(kind!==1||result.ready),t);
   if(result.tracked||result.count){missing=null;dim=0}
   else{
    missing??=t;
    if(t-missing>360){
     if(t>=check){
      // Check a narrow central strip, only while the pose is missing.
      const sample=ctx.getImageData(w>>2,h>>1,Math.max(1,w>>1),1).data;
      let light=0;
      for(let i=0;i<sample.length;i+=4)light+=sample[i]+2*sample[i+1]+sample[i+2];
      dim=light<34*sample.length?dim+1:0;check=t+170;
     }
     const hint=CaptureGuide.advice(p,tracker?.kind||kind);
     if(dim>=3)result.cue='dark';
     else if(hint!=='frame')result.cue=hint;
    }
   }
   update(result);
  }catch{fail('model')}
 }
 frame();
}};
