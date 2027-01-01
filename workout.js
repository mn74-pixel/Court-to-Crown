/* Real training UI. Only totals cross the boundary to the career save. */
window.Workout=(()=>{
'use strict';
let close=null;
const icon=i=>{
 const d=[
  '<circle cx="24" cy="24" r="19"/><path d="M5 24h38M24 5v38M10 11q15 13 0 26M38 11q-15 13 0 26"/>',
  '<circle cx="30" cy="7" r="4"/><path d="M27 15L14 28l17 1-3 13h8M23 18l7 3 12-6M17 29l-4 12h8"/>',
  '<circle cx="40" cy="16" r="4"/><path d="M4 35l15-7 14-7-7 7 6 8h7M5 36h5"/>',
  '<circle cx="24" cy="8" r="4"/><path d="M24 16v11M6 8l9 10 9-2 9 2 9-10M10 42l14-15 14 15"/>',
  '<circle cx="39" cy="15" r="4"/><path d="M5 33l12-10 15-3-3 13h14M5 33h5"/>',
  '<path fill="currentColor" d="M4 16q9 8 15-6l12 12 11 4q4 1 3 8H4Z"/><path d="M4 39h40"/>'
 ][i];
 return '<svg viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3.3" stroke-linecap="round" stroke-linejoin="round">'+d+'</svg>'
};
function open({tr,T,p,menu,day,earn,shop}){
 if(close)return;
 const names=tr(['Real dribbling','Squats','Push-ups','Jumping jacks','Plank'],['Bote real','Sentadillas','Flexiones','Saltos de tijera','Plancha']);
 const instructions=tr([
  'Set the phone out of the way. Wait for GO, then dribble one ball at a steady pace. The first three bounces count together. Other impacts can fool the mic.',
  'Keep the phone still. Stand with shoulders and feet in view. Wait for READY, then squat and stand back up.',
  'Place the phone to your side, low and steady. Show your whole body. Start with arms extended, lower and return.',
  'Face the phone. Keep hands and feet in view. Start feet together, open wide with hands overhead, then return.',
  'Place the phone to your side. Keep shoulders, hips and feet in view. Hold a plank. The timer pauses between holds.'
 ],[
  'Aparta el móvil. Espera la señal y bota un balón a ritmo constante. Los tres primeros botes cuentan juntos. Otros golpes pueden confundir al micro.',
  'Apoya el móvil. De pie, muestra hombros y pies. Espera la señal LISTO, baja y vuelve a subir.',
  'Coloca el móvil a un lado, bajo y estable. Muestra todo el cuerpo. Empieza con los brazos extendidos, baja y vuelve a subir.',
  'Mira al móvil. Muestra manos y pies. Empieza con pies juntos, abre las piernas y eleva las manos, luego vuelve.',
  'Coloca el móvil a un lado. Muestra hombros, caderas y pies. Mantén la plancha. El reloj se pausa entre intentos.'
 ]);
 const help=tr([
  'Use a firm floor in a quiet spot. Wait for the meter to settle. If you pause, start with three steady bounces again.',
  'Face the phone or turn sideways. The vertical bar follows your movement. If tracking stops, stand still to recalibrate. Your count stays saved.',
  'Try landscape mode for more space. The counter needs to see your shoulders, elbows and wrists throughout the move.',
  'Leave room above your head. The counter checks both hands and both feet before it counts the return.',
  'Use landscape mode to fit your whole body in the frame. Each full second counts, even across several holds.'
 ],[
  'Busca un suelo firme y un lugar tranquilo. Espera al medidor. Tras una pausa, vuelve a dar tres botes seguidos.',
  'Mira al móvil o ponte de lado. La barra sigue tu movimiento. Si pierdes la señal, quédate de pie para recalibrar. Conservas tus repeticiones.',
  'Prueba el modo horizontal. El contador tiene que ver hombros, codos y muñecas durante todo el movimiento.',
  'Deja espacio sobre la cabeza. El contador comprueba ambas manos y ambos pies antes de contar el regreso.',
  'Usa el modo horizontal para mostrar todo el cuerpo. Cada segundo completo cuenta aunque hagas pausas.'
 ]);
 const mic=tr('Microphone','Micrófono'),cam=tr('Camera','Cámara'),title=tr('Real training','Entreno físico');
 const dlg=document.createElement('dialog');dlg.id='workout';dlg.setAttribute('aria-label',title);
 document.body.append(dlg);
 let run=null,k=null,timer,facing='user';
 const get=id=>dlg.querySelector('#'+id);
 function stop(){
  clearInterval(timer);const old=run;run=null;old?.abort();
 }
 close=()=>{
  stop();close=null;
  document.removeEventListener('visibilitychange',hide);removeEventListener('pagehide',hide);removeEventListener('hashchange',exit);
  dlg.close();dlg.remove();menu();
 };
 function exit(){close?.()}
 function hide(e){
  if(run&&(document.hidden||e.type==='pagehide'))setup('paused');
 }
 document.addEventListener('visibilitychange',hide);addEventListener('pagehide',hide);addEventListener('hashchange',exit);
 dlg.oncancel=e=>{e.preventDefault();if(k===null)exit();else list()};
 function layout(label,body,live=false){
  dlg.classList.toggle('isLive',live);
  dlg.innerHTML='<div class="wkShell"><div class="wkHead"><span>COURT <i>TO</i> CROWN</span><b>◈ '+p.coins+'</b>'+CourtCoach.button+'<button id="wkBack">'+label+'</button></div>'+CourtCoach.box+body+'</div>';
  get('wkBack').onclick=()=>k===null?exit():list();
  CourtCoach.mount(dlg,k===null?'real':'set'+k,tr,k===null,k===null?null:help[k]);
  dlg.scrollTop=0;
 }
 const privacy=window.CourtStore?.id?tr('Only workout totals sync. Camera and audio stay here.','Solo se guardan totales en la nube. El audio y vídeo quedan aquí.'):tr('Processed on this device. No recordings or uploads.','Análisis local. Sin grabaciones ni envíos.');
 const unit=i=>i===4?' s':'';
 function stamp(){
  const l=p.legend,done=l.cameraDate===p.day;
  const progress=done&&l.cameraDays%3===0?3:l.cameraDays%3;
  const title=done?tr('Today complete ✓','Hoy completado ✓'):tr('Camera challenge','Reto con cámara');
  const tip=tr('Finish any one camera set. Three days earn a skill point. Rest days keep your progress.','Completa una serie con cámara. Tres días dan un punto de habilidad. Descansar no borra el progreso.');
  return '<section class="stamp52"><strong>'+title+' · '+l.cameraDays+' ★</strong><span>'+[0,1,2].map(i=>'<i class="'+(i<progress?'on':'')+'"></i>').join('')+'</span><details><summary>'+progress+' / 3 ★  ·  '+tr('How to earn +1 skill point','Cómo ganar +1 punto')+'</summary>'+tip+'</details></section>';
 }
 function list(){
  stop();k=null;day();
  const total=T.physical.reduce((a,[goal,value],i)=>a+(p.reps[i]<goal?value:0),0);
  layout(tr('Back','Volver'),'<div class="wkIntro"><small>'+tr('TODAY','HOY')+' · '+tr('Up to ','Hasta ')+total+' ◈ '+tr('left','disponibles')+'</small><h2>'+title+'</h2><p>'+tr('Each set pays once per day.','Cada serie da créditos una vez al día.')+'</p></div>'+stamp()+'<div class="wkList">'+T.physical.map(([goal,cash],i)=>{
   const count=p.reps[i],done=count===goal;
   return '<button data-set="'+i+'" '+(done?'disabled':'')+'><i>'+icon(i)+'</i><span>'+names[i]+'<small>'+(i?cam:mic)+' · '+count+' / '+goal+unit(i)+'</small></span><b>'+(done?'✓':'+'+cash+' ◈')+'</b><em style="width:'+100*count/goal+'%"></em></button>'
  }).join('')+'</div><p class="wkNote">'+privacy+' '+tr('Optional. You can earn credits in regular practice too.','Opcional. También puedes ganar créditos en el entreno normal.')+'</p><button id="wkShop">'+tr('Shoes & recovery','Zapatillas y cuidados')+' ↗</button>');
  dlg.querySelectorAll('[data-set]').forEach(b=>b.onclick=()=>{k=+b.dataset.set;setup()});
  get('wkShop').insertAdjacentHTML('beforebegin','<button id="goals68" class="wkGo">'+tr('Camera · Ball control','Cámara · Control del balón')+'</button>');
  get('goals68').onclick=()=>{k=0;practiceMenu()};
  get('wkShop').onclick=()=>{exit();shop()};
 }
 const errors={
  paused:tr('Session paused. Sensors off.','Sesión en pausa. Sensores apagados.'),
  denied:tr('Access blocked. Check site permissions or choose another exercise.','Acceso bloqueado. Revisa los permisos o elige otro ejercicio.'),
  ended:tr('Signal interrupted. Check your device and retry.','Señal interrumpida. Revisa el dispositivo e inténtalo de nuevo.'),
  model:tr('Could not load motion tracking. Check your connection and retry.','No se pudo cargar el seguimiento. Revisa la conexión e inténtalo de nuevo.'),
  unsupported:tr('Open the HTTPS game in a recent browser with sensor support.','Abre el juego HTTPS en un navegador reciente compatible.'),
  day:tr('Check your date and reopen training.','Revisa la fecha y vuelve a abrir el entrenamiento.')
 };
 function setup(error){
  stop();
  const [goal,cash]=T.physical[k];
  layout(tr('All sets','Series'),'<div class="wkIntro"><small>'+tr('TODAY','HOY')+' · '+p.reps[k]+' / '+goal+unit(k)+' · +'+cash+' ◈</small><h2>'+names[k]+'</h2></div><div class="wkArt">'+icon(k)+'</div><p class="wkGuide">'+instructions[k]+'</p><p class="wkNote">'+privacy+' '+tr('Access stops when you leave or finish.','El acceso termina al salir o completar la serie.')+'</p>'+(error?'<p role="alert">'+errors[error]+'</p>':'')+(k?'<button id="switch48" class="switch48"></button>':'')+'<button class="wkGo" id="wkStart">'+(k?tr('Start camera','Activar cámara'):tr('Start microphone','Activar micrófono'))+'</button>');
  if(k){
   window.WorkoutSensors?.warm?.();
   const toggle=get('switch48');
   const label=()=>{toggle.textContent='↻  '+(facing==='user'?tr('Front camera','Cámara frontal'):tr('Rear camera','Cámara trasera'))};
   toggle.onclick=()=>{facing=facing==='user'?'environment':'user';label()};label();
  }
  get('wkStart').onclick=()=>start();
  if(k===0){
   get('wkStart').insertAdjacentHTML('beforebegin','<button class="switch48" id="hands68"></button>');
   get('hands68').textContent=tr('Camera lab · orange ball · both hands · no coins','Cámara · balón naranja · ambas manos · sin monedas');
   get('hands68').onclick=practiceMenu;
  }
 }
 function finish(cash,bonus,earned){
  stop();
  layout(tr('All sets','Series'),'<div class="wkIntro"><small>'+names[k]+' · '+p.reps[k]+unit(k)+'</small><h2>'+tr('Set complete','Serie completa')+'</h2></div><div class="wkArt">+'+cash+' ◈</div><p class="wkGuide">'+(earned?(earned===2?tr('+1 ★ · Skill point unlocked! Spend it under Player. ','+1 ★ · ¡Punto desbloqueado! Úsalo en Jugador. '):tr('+1 ★ for today. ','+1 ★ por hoy. ')):'')+(bonus?tr('Daily bonus +20 ◈ · ','Bono diario +20 ◈ · '):'')+tr('Saved. Sensors off. Take a break.','Guardado. Sensores apagados. Descansa.')+'</p><button class="wkGo" id="wkDone">'+tr('All sets','Todas las series')+'</button><button id="wkShop">'+tr('Shoes & recovery','Zapatillas y cuidados')+' ↗</button>');
  get('wkDone').insertAdjacentHTML('beforebegin',stamp());get('wkDone').onclick=list;get('wkShop').onclick=()=>{exit();shop()};
 }
 const modes=()=>tr(['Free practice','10 bounces','3 per hand','Alternate hands × 6'],['Práctica libre','10 botes','3 por mano','Alterna × 6']);
 function practiceMenu(){
  window.WorkoutSensors?.warm?.();
  stop();layout(tr('Back','Volver'),'<div class="wkIntro"><small>'+tr('CAMERA · BETA · NO COINS','CÁMARA · BETA · SIN MONEDAS')+'</small><h2>'+tr('Ball control','Control del balón')+'</h2><p>'+tr('Face the camera. Keep feet and ball in view. For alternating hands, switch after each bounce. A 3 s gap resets the streak.','Mira a la cámara. Muestra los pies y el balón. Alterna en cada bote. Una pausa de 3 s reinicia la racha.')+'</p></div>'+modes().map((name,i)=>'<button class="wkGo" style="margin:4px auto;min-height:44px" data-mode="'+i+'">'+name+'</button>').join(''));
  dlg.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>start(true,+b.dataset.mode));
 }
 function start(lab=false,mode=0){
  if(run)return;
  if(T.dateId()!==p.day||p.day!==p.repDay){setup('day');return}
  run=new AbortController();const {signal}=run;
  // Nobody touches the phone during a set. Keep it awake until the sensors stop.
  navigator.wakeLock?.request('screen').then(lock=>{
   const free=()=>lock.release().catch(()=>{});
   if(signal.aborted)free();else signal.addEventListener('abort',free,{once:true});
  }).catch(()=>{});
  const [goal]=T.physical[k];
  let recent=false,value=p.reps[k],bonus=0,last=performance.now(),lastSignal=last,started=false;
  layout(tr('Stop','Parar'),'<div class="wkLive"><div class="wkMonitor">'+(lab||k?'<video id="wkVideo" autoplay muted playsinline></video><canvas id="wkBones"></canvas>'+(k!==4?'<div id="wkDepth" aria-hidden="true"><i></i></div>':''):'<div class="wkBall">'+icon(0)+'</div><div id="wkLevel"></div>')+'</div><div class="wkScore"><small>'+names[k]+' · '+(k?cam:mic)+'</small><div><strong id="wkValue">'+value+'</strong> / '+goal+unit(k)+'</div><progress id="wkBar" value="'+value+'" max="'+goal+'"></progress><p id="wkCue" role="status"></p><button id="wkPause">'+tr('Pause & save','Pausa y guarda')+'</button></div></div>',true);
  const cue=get('wkCue'),scores=lab?new HandleGoal(mode):null;
  if(lab){
   get('wkDepth').hidden=true;get('wkBar').hidden=!mode;
   get('wkBar').max=scores.target||1;get('wkBar').value=0;
   get('wkBar').insertAdjacentHTML('beforebegin','<small id="aim68"></small>');
   get('aim68').textContent=modes()[mode];
   get('wkValue').parentElement.textContent='0 · 0';
   dlg.querySelector('.wkScore small').textContent=tr('LEFT · RIGHT','IZQUIERDA · DERECHA');
   get('wkPause').textContent=tr('End practice','Terminar');
  }
  const prompts={orange:tr('Show one orange ball','Muestra un balón naranja'),bounce:tr('Dribble in front of you','Bota delante de ti'),
   signal:tr('Video paused · waiting…','Vídeo en pausa…'),dark:tr('More light needed','Busca más luz'),waist:tr('Show your hips','Muestra la cadera'),
   shoulders:tr('Show your shoulders','Muestra los hombros'),hands:tr('Keep hands and feet in view','Muestra manos y pies'),feet:tr('Show both feet','Muestra ambos pies'),
   counted:tr('Counted ✓','Repetición ✓'),allow:tr('Allow access to start','Permite el acceso'),loading:tr('Loading movement tracker…','Cargando seguimiento…'),
   frame:tr('Show your whole body','Muestra todo el cuerpo'),start:k===1?tr('Stand tall','De pie'):k===3?tr('Feet together','Junta los pies'):tr('Arms extended','Extiende los brazos'),
   down:k===3?tr('Open','Abre'):tr('Lower','Baja'),up:k===3?tr('Close','Cierra'):tr('Come up','Sube'),hold:tr('Holding','Mantén'),
   quiet:tr('Quiet for 1 second','Silencio 1 segundo'),go:tr('GO · 3 steady bounces','YA · 3 botes seguidos'),rhythm:tr('Keep the rhythm','Sigue el ritmo')
  };
  if(k===1)Object.assign(prompts,{
   frame:tr('Show shoulders and feet','Muestra hombros y pies'),
   start:tr('Stand tall to reset','Ponte de pie para calibrar'),
   calibrating:tr('Stay still…','Sin moverte…'),
   down:tr('READY · Squat','LISTO · Baja'),up:tr('Stand back up','Vuelve a subir'),
   lower:tr('Squat','Baja'),counted:tr('Counted ✓','Repetición ✓')
  });
  const depth=get('wkDepth');
  function status(s,percent){
   if(!started)lastSignal=performance.now();
   if(signal.aborted)return;
   const text=s==='download'?tr('Loading tracker ','Cargando ')+percent+'%':s==='prepare'?tr('Starting tracker…','Iniciando…'):prompts[s];
   if(text&&cue.textContent!==text)cue.textContent=text;
  }
  function fail(s){if(!signal.aborted)setup(s)}
  function update(data){
   if(signal.aborted||document.hidden)return;
   const now=performance.now();lastSignal=now;
   if(!started){last=now;started=true}
   if(lab){
    scores.step(now,data);
    if(data.side)last=now;
    dlg.querySelector('.wkScore div').textContent=scores.left+' · '+scores.right;
    get('wkBar').value=scores.value;
    if(mode)get('aim68').textContent=modes()[mode]+' · '+scores.value+'/'+scores.target;
    if(scores.done){
     stop();layout(tr('All sets','Series'),'<div class="wkIntro"><small>'+modes()[mode]+' ✓</small><h2>'+tr('Challenge complete','Reto completado')+'</h2><p>'+tr('Left','Izquierda')+' '+scores.left+' · '+tr('Right','Derecha')+' '+scores.right+'</p></div><button class="wkGo" id="again68">'+tr('Repeat','Repetir')+'</button><button class="switch48" id="other68">'+tr('Change challenge','Cambiar reto')+'</button>');
     get('again68').onclick=()=>start(true,mode);get('other68').onclick=practiceMenu;return;
    }
    status(data.cue);return;
   }
   if(k===0)get('wkLevel').style.setProperty('--level',data.meter);
   if(depth){
    depth.style.setProperty('--progress',data.depth||0);
    depth.dataset.phase=data.cue;
   }
   if(k===1){
    status(data.cue!=='down'?data.cue:data.depth>.34?'lower':data.count||now-last<430&&value>0&&started&&recent?'counted':'down');
    if(data.count)recent=true;
   }else if(k&&k!==4&&(data.count||now-last<420&&recent)){
    recent=true;status('counted');
   }else if(k&&data.cue&&(!['frame','start'].includes(data.cue)||now-last<7500)){
    status(data.cue);
   }else if(now-last>7500&&!data.count){
    const advice=tr(['Try a quieter spot. Keep a steady beat.','Step back and show your feet.','Turn sideways. Show both hands.','Keep hands and feet in view.','Turn sideways. Show your feet.'],
      ['Busca silencio y mantén el ritmo.','Aléjate hasta mostrar los pies.','Ponte de lado. Muestra las manos.','Muestra manos y pies.','Ponte de lado. Muestra los pies.'])[k];
    if(cue.textContent!==advice)cue.textContent=advice;
   }else status(data.cue||(!data.ready?'quiet':data.run>=3?'rhythm':'go'));
   if(!data.count)return;
   if(T.dateId()!==p.day){fail('day');return}
   const result=earn(k,data.count,(now-last)/1000);
   if(signal.aborted)return;
   if(!result){fail('day');return}
   last=now;value=result.value;bonus+=result.bonus;
   get('wkBar').value=value;get('wkValue').textContent=value;
   if(result.bonus)dlg.querySelector('.wkHead b').textContent='◈ '+p.coins;
   if(result.cash)finish(result.cash,bonus,result.stamp);
  }
  status('allow');
  get('wkPause').onclick=()=>lab?practiceMenu():setup('paused');
  timer=setInterval(()=>{
   const now=performance.now();
   if(!started&&now-lastSignal>60000){fail(k||lab?'model':'ended');return}
   if(started&&(now-last>90000||now-lastSignal>8000))fail('paused');
  },1000);
  WorkoutSensors.capture({kind:lab?7:k,tracker:lab?new Dribble():undefined,facing,signal,video:get('wkVideo'),canvas:get('wkBones'),status,fail,update})
   .catch(err=>fail(['NotAllowedError','SecurityError'].includes(err.name)?'denied':errors[err.message]?err.message:err.name==='NotFoundError'||err.name==='NotReadableError'?'ended':(k||lab)?'model':'unsupported'));
 }
 list();dlg.showModal();
}
return {icon,open,get active(){return !!close},close:()=>close?.()};
})();
