/* The driveway is a one-off tutorial. No writes to the player's World Tour save. */
(function(host){
'use strict';
const key='ghostcourt.driveway',W=941,H=1672,rx=472,ry=464;
function eligible(p,done,invited){
 return !done && (invited || !(p.played||p.round||p.cups||p.active||p.days||p.skills.some(Boolean)||p.practice.some(Boolean)));
}
function shot(fraction,width){
 const bias=(fraction-.5)/width,ok=Math.abs(bias)<=1+1e-10;
 const v=ok?Math.round(bias*7):Math.sign(bias)*Math.min(17,8+Math.round((Math.abs(bias)-1)*6));
 // A 1.08 s flight in the simulator, with a regulation rim at 3.05 m.
 return BallSim.fly({s:[0,1.70,3.15],f:[0,-1],h:9.81*1.08**2/8,win:7,v,ok,pf:Math.abs(v)<=3});
}
function project(p){
 const k=8.5/(8.5-p.z);
 return [rx+p.x*350*k,ry+1.35*225+(1.7-p.y)*225*k,44*k];
}
// A small software sphere. Rotate the leather in object space, keep daylight
// fixed in world space. Cache the normal and light of each visible texel.
function basketball(){
 const side=288,cv=document.createElement('canvas');cv.width=cv.height=side;
 const c=cv.getContext('2d'),im=c.createImageData(side,side),bytes=im.data;
 const normals=new Float32Array(side*side*5);
 const grain=new Float32Array(65536);
 for(let i=0;i<grain.length;i++)grain[i]=Math.random()*.15+.925;
 for(let j=0;j<side;j++)for(let i=0;i<side;i++){
  const x=(i+.5)*2/side-1,y=1-(j+.5)*2/side,z2=1-x*x-y*y;
  if(z2<0)continue;
  const z=Math.sqrt(z2),L=Math.max(0,-.55*x+.7*y+.45*z);
  const a=(j*side+i)*5;
  normals[a]=x;normals[a+1]=y;normals[a+2]=z;
  normals[a+3]=.45+.53*L+.11*y+.09*(1-z);
  normals[a+4]=Math.pow(Math.max(0,-.32*x+.42*y+.848*z),16)*53+16*(1-z)**4;
  bytes[(j*side+i)*4+3]=Math.min(255,z2*side*70);
 }
 const basis=new THREE.Matrix4(),tilt=new THREE.Quaternion().setFromEuler(new THREE.Euler(.18,-.34,-.32));
 const q=new THREE.Quaternion();
 let last='';
 return (ctx,x,y,r,turn)=>{
  const pose=turn?turn.toArray().join(','):'rest';
  if(last!==pose){
   last=pose;
   if(turn)q.copy(turn).multiply(tilt);else q.copy(tilt);
   const m=basis.makeRotationFromQuaternion(q).elements;
   for(let j=0,i=0;j<bytes.length;j+=4,i+=5){
    if(!bytes[j+3])continue;
    const a=normals[i],b=normals[i+1],d=normals[i+2];
    const X=a*m[0]+b*m[1]+d*m[2],Y=a*m[4]+b*m[5]+d*m[6],Z=a*m[8]+b*m[9]+d*m[10];
    const dist=Math.min(Math.abs(X),Math.abs(Y),Math.abs(Math.abs(X)-.46-.64*Y*Y)*.84);
    const u=(X+.47*Z)*49+120,v=(Y-.36*Z)*49+120;
    const U=u+(Math.floor(v)%2)*.5,du=U%1-.5,dv=v%1-.5;
    const n=grain[(U|0)+256*(v|0)],pebble=du*du+dv*dv<.18?1+.24*(dv-du):.90;
    const s=normals[i+3]*n*pebble,g=normals[i+4]*n;
    const f=Math.min(1,Math.max(0,(dist-.021)*135));
    const glow=g+((dist>.029&&dist<.043)?15:0);
    bytes[j]=(29+229*f)*s+glow;bytes[j+1]=(21+79*f)*s*s+glow*.92;bytes[j+2]=(18+7*f)*s+glow*.73;
   }
   c.putImageData(im,0,0);
  }
  ctx.drawImage(cv,x-r,y-r,2*r,2*r);
 };
}
// The near edge of the iron and the white strands pass in front of a make.
// Use the original pixels as a foreground mask, keeping the open spaces clear.
function netMask(photo){
 const cv=document.createElement('canvas');cv.width=184;cv.height=180;
 const c=cv.getContext('2d');c.drawImage(photo,380,438,184,180,0,0,184,180);
 try{
  const im=c.getImageData(0,0,184,180),d=im.data;
  for(let y=0;y<180;y++)for(let i=0;i<184;i++){
   const j=(y*184+i)*4,x=Math.abs(i-92);
   const lip=27-21*Math.sqrt(Math.max(0,1-(x/89)**2));
   const white=Math.min(d[j],d[j+1],d[j+2]);
   d[j+3]=x<90&&y>=lip-3&&y<=lip+6?255:
    y>=lip&&x<Math.max(46,93-.4*y)&&y<176?Math.max(0,(white-171)*4):0;
  }
  c.putImageData(im,0,0);return cv;
 }catch{return null} // file: URLs may block pixel reads
}
function start({$,S,p,now,calm}){
 const url=new URL(location.href),invited=url.searchParams.get('intro')==='1';
 let done=false;
 try{done=!!localStorage.getItem(key)}catch{}
 if(invited){url.searchParams.delete('intro');try{history.replaceState(history.state,'',url)}catch{}}
 if(!eligible(p,done,invited))return;
 const tr=(en,es)=>S.lang==='es'?es:en;
 const dlg=$('driveway'),scene=$('yardScene'),photo=$('yardPhoto'),fx=$('yardFx');
 const c=fx.getContext('2d'),action=$('yardAction'),hands=$('yardHands'),pin=$('yardPin');
 const feedback=$('yardFeedback'),hint=$('yardHint'),legend=$('yardLegend');
 let ready=false,mask,drawBall,observer,frameId,gesture,last=0,phase='shoot',n=0,made=0,hand=1;
 let flight=null,cross=null,frac=0,width=.18,origin=0,wrongUntil=0,rising=true;
 const pos=new THREE.Vector3(),turn=new THREE.Quaternion(),axis=new THREE.Vector3(0,0,1);
 function resize(){
  const h=scene.clientHeight,w=scene.clientWidth,scale=Math.max(w/W,h/H);
  for(const el of [photo,fx]){
   el.style.width=W*scale+'px';el.style.height=H*scale+'px';
   el.style.left=(w-W*scale)/2+'px';el.style.top=(h-H*scale)*.24+'px';
  }
  const res=Math.min(1,scale*(devicePixelRatio||1));
  fx.width=Math.round(res*W);fx.height=Math.round(res*H);
  c.setTransform(fx.width/W,0,0,fx.height/H,0,0);
  last=0;
 }
 function exit(mark=true){
  if(!dlg.open)return;
  if(mark)try{localStorage.setItem(key,'1')}catch{$('storage').hidden=false}
  cancelAnimationFrame(frameId);observer?.disconnect();
  dlg.close();dlg.replaceChildren();dlg.remove();dlg.oncancel=dlg.onkeydown=null;
  Beat.scene(0,false,true);
  removeEventListener('storage',sync);removeEventListener('hashchange',leave);
 }
 function leave(){exit(false)}
 function sync(e){if(e.key===key&&e.newValue)leave()}
 function ui(){
  const shooting=phase==='shoot',finished=phase==='done';
  $('yardTrack').hidden=!shooting;
  action.hidden=phase==='cross';hands.hidden=phase!=='cross';
  $('yardSkip').hidden=finished;
  legend.textContent=finished?tr('Warm-up complete','Calentamiento listo'):
   shooting?tr('First shots','Primeros tiros')+'  ·  '+(n+1)+' / 3':'Crossover  ·  '+(n+1)+' / 4';
  hint.textContent=finished?made+tr(' / 3 baskets  ·  4 crossovers',' / 3 canastas  ·  4 cambios'):
   shooting?tr('Tap when white hits gold','Pulsa al llegar al dorado'):
   hand===1?tr('← Swipe left','← Desliza a la izquierda'):tr('Swipe right →','Desliza a la derecha →');
  action.textContent=finished?tr('World Tour  →','Gira mundial  →'):tr('Shoot','Tirar');
  action.disabled=!!flight;
  $('yardLeft').classList.toggle('cue',hand===1);$('yardRight').classList.toggle('cue',hand===-1);
  $('yardGold').style.insetInline=(50-width*100)+'%';
  $('yardTop').classList.remove('inFlight');feedback.textContent='';
 }
 function input(direction){
  if(!ready||flight||cross||document.hidden||!dlg.open)return;
  Beat.wake();
  if(phase==='done'){exit();return}
  if(phase==='shoot'){
   if(direction)return;
   flight={start:now(),path:shot(frac,width),ev:0,judged:false,early:(frac<.5)===rising};
   $('yardTop').classList.add('inFlight');action.disabled=true;feedback.textContent='';
  }else if(direction){
   if(direction===hand){wrongUntil=now()+550;feedback.textContent=tr('Other side','Al otro lado');return}
   cross={start:now(),bounce:false};feedback.textContent='';
  }
 }
 function paint(x,y,r,q,ground,opacity){
  c.save();c.globalAlpha=opacity;
  if(ground<H+80){
   const shadow=c.createRadialGradient(0,0,0,0,0,1);
   shadow.addColorStop(0,'#1c1027a6');shadow.addColorStop(1,'#0c091100');
   c.save();c.translate(x+Math.max(0,ground-y-r)*.22,ground);c.scale(r*1.45,r*.36);
   c.fillStyle=shadow;c.fillRect(-1,-1,2,2);c.restore();
  }
  drawBall(c,x,y,r,q);c.restore();
 }
 function tick(t){
  if(!dlg.open)return;
  frameId=requestAnimationFrame(()=>tick(now()));
  if(document.hidden)return;
  if(!flight&&!cross&&last){
   if(phase==='shoot')meter(t);
   if(wrongUntil&&t>wrongUntil){feedback.textContent='';wrongUntil=0}
   return;
  }
  last=t;c.clearRect(0,0,W,H);
  if(flight){
   const f=flight,path=f.path,u=(t-f.start)/1200;
   Beat.contacts(f,path,u);
   const madeIt=path.through!==null;
   if(!f.judged&&u>=(path.through??1.20)){
    f.judged=true;
    if(madeIt){made++;Beat.hit('swish',path.clean)}
    const msg=madeIt?(path.clean?tr('Swish!','¡Limpia!'):tr('Basket!','¡Canasta!')):
     f.early?tr('Too early','Muy pronto'):tr('Too late','Muy tarde');
    hint.textContent=msg+'  ·  '+made+' / '+(n+1);
   }
   path.at(u,pos,turn);
   let [x,y,r]=project(pos);
   if(u<BallSim.LIFT){
    const a=(1-u/BallSim.LIFT)**1.5;
    y+=(1070-y)*a;r+=(151-r)*a;
   }
   const end=Math.min(2.23,(path.ev.find(e=>e.kind==='floor')?.u??1.67)+.26);
   paint(x,y,r,turn,ry+304+383*8.5/(8.5-pos.z),Math.min(1,Math.max(0,(end-u)/.14)));
   if(madeIt&&mask&&u>=path.through-.067&&y<690){
    const k=Math.max(0,u-path.through),s=calm?0:Math.sin(k*21)*Math.exp(-k*6);
    c.drawImage(mask,380,438,184,180+14*s);
   }
   if(u>=end){
    if(++n===3){phase='cross';n=0}
    width=madeIt?.16:.22;flight=null;last=0;origin=t;ui();
   }
  }else if(cross){
   const a=Math.min(1,(t-cross.start)/620),b=a<.46?a/.46:(1-a)/.54;
   const h=.55*b+.45*b*b,r=124-39*h;
   if(a>=.46&&!cross.bounce){Beat.hit('floor',false,.92);cross.bounce=true}
   turn.setFromAxisAngle(axis,hand*Math.PI*2*a);
   paint(rx+hand*195*(1-2*a),890+322*h,r,turn,1297,1);
   if(a===1){
    hand*=-1;cross=null;last=0;
    if(++n===4){phase='done';try{localStorage.setItem(key,'1')}catch{}}
    ui();
   }
  }else if(phase==='shoot'){meter(t);paint(rx,1070,151,null,1750,1)}
  else if(phase==='cross')paint(rx+hand*195,890,124,null,1297,1);
  else paint(rx,1070,151,null,1750,1);
 }
 function meter(t){
  const wave=((t-origin)/(calm?1900:1320))%2;
  rising=wave<1;frac=1-Math.abs(1-wave);
  pin.style.left=(frac*100)+'%';
 }
 $('yardSkip').textContent=tr('Skip','Omitir');
 $('yardLabel').textContent=tr('Prologue  /  The driveway','Prólogo  /  La entrada');
 $('yardLeft').textContent=tr('← Left','← Izquierda');$('yardRight').textContent=tr('Right →','Derecha →');
 scene.setAttribute('aria-label',tr('Driveway hoop','Canasta de casa'));
 $('yardSkip').onclick=()=>exit();
 dlg.oncancel=e=>{e.preventDefault();exit()};
 dlg.onkeydown=e=>{
  if(e.ctrlKey||e.altKey||e.metaKey||e.repeat)return;
  const d={ArrowLeft:-1,KeyA:-1,ArrowRight:1,KeyD:1}[e.code];
  if(d){e.preventDefault();if(phase==='cross')input(d)}
  else if(e.code==='Space'||e.code==='Enter'){
   if(e.target.closest('button'))return;
   e.preventDefault();input(0);
  }
 };
 // Time the press, not the release. A synthetic click still works for accessibility.
 action.onpointerdown=e=>{
  if(phase==='shoot'&&e.isPrimary&&e.button===0){e.preventDefault();input(0)}
 };
 action.onclick=e=>{if(phase==='done'||!e.detail)input(0)};
 $('yardLeft').onclick=()=>input(-1);$('yardRight').onclick=()=>input(1);
 scene.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0||!ready||cross||flight)return;
  if(phase==='shoot'){input(0);return}
  if(phase==='cross'){gesture={id:e.pointerId,x:e.clientX,y:e.clientY};scene.setPointerCapture(e.pointerId)}
 };
 scene.onpointermove=e=>{
  if(!gesture||gesture.id!==e.pointerId)return;
  const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;
  if(Math.abs(dx)>=24&&Math.abs(dx)>Math.abs(dy)){gesture=null;input(Math.sign(dx))}
 };
 scene.onpointerup=e=>{scene.onpointermove(e);gesture=null};
 scene.onpointercancel=scene.onlostpointercapture=()=>{gesture=null};
 dlg.showModal();scene.focus({preventScroll:true});ui();action.disabled=true;
 addEventListener('storage',sync);addEventListener('hashchange',leave);
 photo.onerror=leave;
 photo.onload=()=>{
  if(!dlg.open)return;
  Beat.scene(0,true);
  drawBall=basketball();mask=netMask(photo);
  observer=new ResizeObserver(resize);observer.observe(scene);resize();
  action.disabled=false;ready=true;origin=now();tick(origin);
 };
 photo.src='driveway.jpg?v=22';dlg.style.setProperty('--yard','url("'+photo.src+'")');
}
host.Driveway={eligible,shot,project,start};
})(typeof window==='undefined'?globalThis:window);
