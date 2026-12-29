// Ghost TV uses the game canvas and the court mix. It never opens a microphone.
window.StudioFilm=({$,tr})=>{
 const cv=document.createElement('canvas'),ctx=cv.getContext('2d',{alpha:false});
 cv.width=540;cv.height=960;
 let rec,tap,stream,failed=false,ready,cancelled=false;
 const supported=()=>!!(cv.captureStream&&window.MediaRecorder);
 function start(){
  if(!supported())return false;
  try{
   stream=cv.captureStream(30);
   try{tap=Beat.tap();for(const t of tap.stream.getAudioTracks())stream.addTrack(t)}catch{}
   const mimeType=['video/mp4;codecs=avc1.42E01E,mp4a.40.2','video/webm;codecs=vp8,opus','video/mp4','video/webm'].find(n=>MediaRecorder.isTypeSupported(n));
   rec=new MediaRecorder(stream,{...(mimeType?{mimeType}:{}),videoBitsPerSecond:3400000});
   const parts=[];
   rec.ondataavailable=e=>{if(e.data.size)parts.push(e.data)};
   rec.onerror=()=>{failed=true};
   rec.onstop=()=>{
    stopTracks();
    if(ready&&!cancelled)ready(parts.length&&!failed?new Blob(parts,{type:parts[0].type||rec.mimeType}):null);
   };
   rec.start(500);return true;
  }catch{stopTracks();return false}
 }
 function stopTracks(){tap?.end();stream?.getTracks().forEach(t=>t.stop());stream=tap=null}
 function stop(fn){
  if(!fn)cancelled=true;
  ready=fn;
  if(rec?.state==='recording'||rec?.state==='paused')rec.stop();
  else{stopTracks();if(fn)fn(null)}
 }
 function draw(g,title,by,score,slow,ending){
  const c=ctx;
  c.fillStyle='#0a111c';c.fillRect(0,0,540,960);
  c.drawImage($('gl'),0,100,540,738);
  const grad=c.createLinearGradient(0,680,0,856);
  grad.addColorStop(0,'#0a111c00');grad.addColorStop(1,'#0a111c');
  c.fillStyle=grad;c.fillRect(0,680,540,176);
  c.fillStyle='#6cffe0';c.fillRect(0,0,540,6);
  c.textAlign='left';c.fillStyle='#ff623a';c.fillRect(25,31,9,38);
  c.font='400 41px Anton,Impact';c.fillStyle='white';c.fillText('CROWN TV',49,69);
  c.fillStyle='#6cffe0';c.textAlign='right';c.fillText(score,510,69,250);
  c.textAlign='left';c.fillStyle='#6cffe0';c.font='700 21px Barlow,sans-serif';
  c.fillText(ending?tr('FINAL','FINAL'):slow?'REPLAY  /  ½×':'COURT TO CROWN    /    3×3',26,803);
  c.fillStyle='white';c.font='400 56px Anton,Impact';c.fillText(title.toUpperCase(),24,874,493);
  c.font='700 25px Barlow,sans-serif';c.fillText(by,27,920,486);
  return cv;
 }
 return {start,stop,supported,draw};
};
