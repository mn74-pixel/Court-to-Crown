// Real Court. Every view is bound to the lifetime of a single screen.
window.StudioTraining=({$,tr,esc,book,b,page,bind,note})=>{
 const d=book.data,types=['rhythm','feet','release','pose'];
 const names=()=>tr(['Alternating hands','Defensive slides','Shooting motion','Celebration'],['Manos alternas','Pasos defensivos','Gesto de tiro','Celebración']);
 const zones=()=>tr(['Left corner','Left wing','Top','Right wing','Right corner','Free throws','Left layup','Right layup','Long range'],['Esquina izq.','Ala izq.','Centro','Ala der.','Esquina der.','Tiros libres','Entrada izq.','Entrada der.','Larga distancia']);
 let spot=0,undo=[],trial,picked;
 function dna(){
  const copy=tr(['Pace','Body lean','Release','Pose'],['Ritmo','Inclinación','Tiro','Pose']);
  page('PLAYER DNA','<div class="s43box"><strong>'+esc(book.self().n)+' #'+book.self().av[5]+'</strong>'+
   d.dna.map((n,i)=>'<div class="s43line">'+copy[i]+'<span>'+('●'.repeat(n+1))+'<i>'+('○'.repeat((i===3?2:4)-n))+'</i></span></div>').join('')+
   '</div><p>'+tr('Face the phone with room to move. Only style values are saved here. Camera frames stay on your device.','Mira al móvil con espacio para moverte. Solo se guardan valores de estilo aquí. Las imágenes se quedan en tu dispositivo.')+'</p>'+
   names().map((n,i)=>b('train'+i,n+' <small>'+ (i===3?'1':'4')+' ×</small>','row')).join('')+
   b('solo',tr('See my moves','Probar mis gestos'),'mint')+b('gym',tr('More drills','Más ejercicios'))+
   d.style.slice(0,5).map((s,i)=>b('restore'+i,esc(s.day)+' · '+esc(names()[s.index])+' ↺')).join(''));
 }
 function camera(i){
  const hints=tr(['Alternate your wrists between chest and hip. We count hand changes, not ball bounces.','Show your feet. Stand still, then slide toward each arrow.','Start with hands by your waist. Lift both as if shooting, then lower.','Hold a pose for a second. One arm up, both up, or arms wide.'],
   ['Alterna las manos entre pecho y cadera. Contamos cambios de mano, no botes.','Muestra los pies. Quédate quieto y sigue las flechas.','Empieza con las manos en la cintura. Sube ambas como al tirar y baja.','Mantén un segundo una mano arriba, ambas arriba o los brazos abiertos.']);
  page(names()[i],'<p>'+hints[i]+'</p><div class="s43cam"><video id="dna43" playsinline muted></video><canvas id="bones43"></canvas></div><strong id="cue43" aria-live="polite">'+tr('Starting camera…','Iniciando cámara…')+'</strong><progress id="reps43" value="0" max="'+(i===3?1:4)+'"></progress>'+b('dna',tr('Stop','Parar')));
  const ctrl=new AbortController(),signal=ctrl.signal;
  bind(()=>ctrl.abort());const samples=[];
  const fail=()=>{if(signal.aborted)return;ctrl.abort();$('cue43').textContent=tr('Camera unavailable. Check permissions and your connection.','Cámara no disponible. Revisa los permisos y la conexión.')};
  const cues={still:tr('Stand still for a moment','Quédate quieto un momento'),signal:tr('Waiting for video…','Esperando vídeo…'),dark:tr('More light needed','Busca más luz'),hands:tr('Show both hands','Muestra las manos'),feet:tr('Show both feet','Muestra los pies'),waist:tr('Keep hips in view','Muestra la cadera'),shoulders:tr('Show your shoulders','Muestra los hombros'),center:tr('Stay centered','En el centro'),frame:tr('Step into view','Entra en cuadro'),L:'←',R:'→',switch:'← →',lift:'↑',load:'↓',one:'✓',wide:'✓',V:'✓',pose:tr('Hold','Mantén')};
  WorkoutSensors.capture({kind:6,tracker:new MotionLab.Signature(types[i]),signal,video:$('dna43'),canvas:$('bones43'),fail,
   status:()=>{$('cue43').textContent=tr('Loading movement model…','Cargando el modelo…')},
   update:r=>{
    if(signal.aborted)return;
    if(r.count)samples.push(r.value);
    const total=i===3?1:4;
    $('cue43').textContent=(cues[r.cue]||'')+'   '+samples.length+' / '+total;
    $('reps43').value=samples.length;
    if(samples.length===total){
     ctrl.abort();trial=d.dna.slice();trial[i]=Math.round(samples.reduce((a,b)=>a+b)/samples.length);picked=i;
     const pose=tr(['One hand','Both hands','Arms wide'],['Una mano','Ambas manos','Brazos abiertos']);
     page(names()[i],'<div class="s43box"><h2>'+(i===3?pose[trial[i]]:trial[i]+1+' / 5')+'</h2><p>'+tr('Apply this style to your next play?','¿Usar este estilo en tu próxima jugada?')+'</p></div>'+b('applyDNA',tr('Save my move','Guardar gesto'),'mint')+b('train'+i,tr('Retry','Repetir'))+b('dna',tr('Discard','Descartar')));
    }
   }}).catch(fail);
 }
 function range(){
  const label=zones(),percent=i=>{const [m,n]=d.spots[i];return n?Math.round(m/n*100)+'%':'·'};
  const weak=d.spots.map(([m,n],i)=>({i,f:n?m/n:2,n})).filter(v=>v.n>=3).sort((a,b)=>a.f-b.f)[0];
  const map='<div class="s43map">'+d.spots.map((v,i)=>'<button data-lab="spot'+i+'" aria-pressed="'+(i===spot)+'" aria-label="'+label[i]+'">'+(i+1)+'<small>'+percent(i)+'</small></button>').join('')+'</div>';
  page('REAL COURT',map+'<strong>'+(spot+1)+' · '+label[spot]+'   '+d.spots[spot].join(' / ')+'</strong>'+
   '<div class="s43pair">'+b('made',tr('Made','Acierto'),'mint')+b('missed',tr('Missed','Fallo'))+'</div>'+
   b('undo',tr('Undo last attempt','Deshacer último tiro'),'',!undo.length)+b('rim',tr('Camera assist · Beta','Cámara · Beta'))+
   '<p>'+tr('Reed · ','Reed · ')+(weak?tr('Try five more from ','Haz cinco más desde ')+label[weak.i]:tr('Log three shots at each spot for a personal recommendation.','Registra tres tiros por zona para recibir una sugerencia.'))+'</p>');
 }
 function log(k){
  if(k==='undo'){if(!undo.length)return;const [i,m]=undo.pop();d.spots[i][0]-=m;d.spots[i][1]--;spot=i}
  else{const m=+(k==='made');d.spots[spot][0]+=m;d.spots[spot][1]++;undo.push([spot,m])}
  book.save();
 }
 function rim(){
  const names=zones();
  page('REAL COURT · '+(spot+1),'<div class="scope48">'+
   '<div class="s43cam rear"><video id="rim43" muted playsinline></video>'+
   '<canvas width="640" height="640" id="aim48" role="img" aria-label="'+tr('Tap the center of the hoop','Toca el centro del aro')+'"></canvas>'+
   '<span id="focus48">…</span></div><div class="adjust48">'+
   '<div class="s43line"><b>'+names[spot]+'</b><b id="total48"></b></div>'+
   '<label>'+tr('Rim size','Tamaño del aro')+' <input id="diam48" type="range" min="9" max="37" value="21"></label>'+
   '<div class="s43pair">'+b('lock48',tr('Lock hoop','Fijar aro'),'mint',true)+b('flip48','↻ '+tr('Camera','Cámara'))+'</div>'+
   '<p id="seen43" role="status">…</p>'+
   '<div class="s43pair">'+b('good48',tr('Made','Acierto'),'gold')+b('bad48',tr('Missed','Fallo'))+'</div>'+
   '<div class="s43pair">'+b('undo48',tr('Undo','Deshacer'))+b('range',tr('Shot map','Mapa'))+'</div>'+
   '<details><summary>'+tr('How to set up','Cómo empezar')+'</summary><p>'+
   tr('Set the phone down. Tap the rim, match the oval to its width, then lock it. Orange ball only. Check each suggestion. Only your taps update the map.',
   'Apoya el móvil. Toca el aro, ajusta el óvalo a su ancho y fíjalo. Solo balones naranjas. Verifica cada sugerencia. Solo tus pulsaciones actualizan el mapa.')+'</p></details></div></div>');
  HoopAssist({$,tr,bind,score:()=>d.spots[spot],canUndo:()=>undo.at(-1)?.[0]===spot,log});
 }
 function action(k){
  if(k==='dna')dna();
  else if(/^train[0-3]$/.test(k))camera(+k.at(-1));
  else if(k==='applyDNA'&&trial){
   d.dna=trial;d.sets++;d.style.unshift({day:book.day(),index:picked,dna:trial});d.style=d.style.slice(0,16);trial=null;book.save();dna();
  }else if(k.startsWith('restore')){d.dna=d.style[+k.slice(7)].dna.slice();book.save();dna()}
  else if(k==='range')range();
  else if(k==='rim')rim();
  else if(k.startsWith('spot')){spot=+k.slice(4);range()}
  else if(k==='made'||k==='missed'||k==='undo'){
   log(k);range();
  }else return false;
  return true;
 }
 return {action};
};
