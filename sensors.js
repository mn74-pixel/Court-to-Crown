// One short-lived capture session. Camera and microphone are mutually exclusive.
// The caller owns the abort signal; late grants are stopped before use.
const stop=stream=>stream.getTracks().forEach(track=>track.stop());
window.WorkoutSensors={async capture({kind,signal,video,canvas,update,fail,status,tracker}){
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
   {audio:false,video:{facingMode:'user',width:{ideal:640},height:{ideal:480},frameRate:{ideal:20}}};
 stream=await navigator.mediaDevices.getUserMedia(constraints);
 if(signal.aborted){stop(stream);return}
 for(const track of stream.getTracks())track.onended=()=>{if(!signal.aborted)fail('ended')};
 if(audio){
  await context.audioWorklet.addModule('./bounce.js?v=34');
  if(signal.aborted)return;
  source=context.createMediaStreamSource(stream);
  node=new AudioWorkletNode(context,'court-meter');
  node.port.onmessage=({data})=>{if(!signal.aborted)update(data)};
  node.onprocessorerror=()=>{if(!signal.aborted)fail('ended')};
  source.connect(node);node.connect(context.destination);
  await context.resume();return;
 }
 status('loading');
 video.srcObject=stream;await video.play();
 if(signal.aborted)return;
 const {FilesetResolver,PoseLandmarker}=await import('./face/vision_bundle.js?v=12');
 const files=await FilesetResolver.forVisionTasks('./face');
 if(signal.aborted)return;
 model=await PoseLandmarker.createFromOptions(files,{baseOptions:{modelAssetPath:'models/pose_lite.bin',delegate:'CPU'},runningMode:'VIDEO',numPoses:1});
 if(signal.aborted){model.close();return}
 const counter=tracker||new RepTracking(kind);
 const feed=document.createElement('canvas'),ctx=feed.getContext('2d',{alpha:false});
 const overlay=canvas.getContext('2d');
 const edges=[[11,12],[11,13],[13,15],[12,14],[14,16],[11,23],[12,24],[23,24],[23,25],[24,26],[25,27],[26,28]];
 let previous=-1,then=-1000;
 function frame(){
  if(signal.aborted)return;
  id=requestAnimationFrame(frame);
  const t=performance.now();
  if(video.readyState<2||previous===video.currentTime){
   const lost=counter.stale(t);
   if(lost){overlay.clearRect(0,0,canvas.width,canvas.height);update(lost)}
   return;
  }
  if(t-then<72)return;
  if(video.currentTime<previous)counter.reset();
  then=t;previous=video.currentTime;
  const scale=640/Math.max(video.videoWidth,video.videoHeight);
  const w=Math.round(video.videoWidth*scale),h=Math.round(video.videoHeight*scale);
  if(!w||!h)return;
  if(w!==feed.width||h!==feed.height){
   counter.reset();
   canvas.width=feed.width=w;canvas.height=feed.height=h;
  }
  try{
   ctx.drawImage(video,0,0,w,h);
   const p=model.detectForVideo(feed,t).landmarks[0];
   const result=counter.frame(t,p,w,h);
   overlay.clearRect(0,0,w,h);

   if(p){
    overlay.lineWidth=4;overlay.lineCap='round';overlay.strokeStyle=result.tracked&&(kind!==1||result.ready)?'#7effd3':'#ffb341';
    overlay.beginPath();
    for(const [a,b] of edges){
     if(p[a].visibility<.53||p[b].visibility<.53)continue;
     overlay.moveTo(p[a].x*w,p[a].y*h);overlay.lineTo(p[b].x*w,p[b].y*h);
    }
    overlay.stroke();
   }
   update(result);
  }catch{fail('model')}
 }
 frame();
}};
