(function(root){
'use strict';
const R=root.RimSchool;
const icon='<svg viewBox="0 0 64 58" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true"><path d="M12 32l9 23h21l10-23M18 45h28M22 33l7 22m12-22-6 22M4 31h55"/><g transform="rotate(-34 32 15)" stroke="#142443" stroke-width="2.1"><circle cx="32" cy="15" r="15" fill="#ff985b"/><path d="M17 15h30M32 0v30M21 5q12 10 0 20M43 5q-12 10 0 20"/></g></svg>';
function UI($,tr,button){
 const title=()=>tr('Rim Lab','Laboratorio');
 const label=n=>[tr('Miss','Fallo'),tr('Layup','Bandeja'),tr('Dunk','Mate')][n];
 function card(n){
  return button('rim47',icon+'<span><b>'+title()+'</b><small>'+(n.rim==null?tr('6 finishes','6 tiros'):tr('Best ','Récord ')+n.rim+'/12')+'</small></span>','card47');
 }
 function result(g){
  const s=g.rimLab,d=s.rows.filter(x=>x.points===2).length;
  return '<section class="close46 lab47"><h3>'+title()+' · '+s.score+'/12</h3><b>'+
   (!s.closed?tr('Incomplete set','Serie incompleta'):s.record?tr('★ Personal best','★ Récord personal'):tr('Best ','Récord ')+g.p.night.rim+'/12')+'</b>'+
   '<div class="report47">'+s.rows.map(({points,offset})=>'<span class="p'+points+'">'+label(points)+'<small>'+(offset>0?'+':'')+offset+' ms</small></span>').join('')+'</div><p>'+
   d+' × '+label(2)+' &nbsp; / &nbsp; '+(g.good-d)+' × '+label(1)+'</p><small>'+tr('Timing from center · − early / + late','Tiempo respecto al centro · − pronto / + tarde')+'</small>'+
   button('rim47',tr('New set','Otra serie')+' ↻','go')+'</section>';
 }
 const keys=$('keys3'),track=$('track3');
 const cmd=(key,v)=>'<button data-rim="'+key+'">'+v+'</button>';
 function film(g,set,next){
  const s=g.rimLab,r=s.review,a=s.rows[s.rows.length-1];
  if(!$('scrub47')){
   keys.classList.remove('locked');
   keys.innerHTML='<div class="viewer47"><label class="rail48"><input type="range" min="0" max="1760" step="1" id="scrub47" aria-label="'+tr('Replay time','Tiempo de repetición')+'"></label>'+cmd('trace','⠔ '+tr('Path','Ruta'))+'</div><div>'+cmd('slow','')+cmd('angle','')+cmd('next',s.rows.length===6?tr('Results','Resultado'):tr('Next','Siguiente')+' ▶')+'</div>';
   const seek=$('scrub47');
   seek.oninput=()=>{r.playing=false;r.time=+seek.value/1000;r.drawn=null};
   keys.querySelector('[data-rim=slow]').onclick=()=>{if(!r.playing&&(r.time>=1.759||r.time===r.at))r.time=0;r.playing=!r.playing;r.drawn=null};
   const toggle=keys.querySelector('[data-rim=trace]');
   const paint=()=>toggle.setAttribute('aria-pressed',String(s.trace));
   paint();toggle.onclick=()=>{s.trace=!s.trace;r.drawn=null;paint()};
   keys.querySelector('[data-rim=angle]').onclick=()=>{
    s.angle=(s.angle+1)%3;r.drawn=null;
    if(s.angle===2){s.yaw=1.13;s.pitch=.36}
   };
   keys.querySelector('[data-rim=next]').onclick=next;
   keys.querySelector('[data-rim=slow]').id='slow47';
   keys.querySelector('[data-rim=angle]').id='angle47';
   seek.parentNode.style.setProperty('--impact',100*r.at/1.76+'%');
  }
  $('scrub47').value=Math.round(r.time*1000);
  set('slow47',r.playing?tr('Ⅱ Pause','Ⅱ Pausa'):'▶ 0.4×');
  set('angle47',[tr('Side','Lateral'),tr('Orbit','Órbita'),tr('Front','Frente')][s.angle]+' ↻');
  set('guide3',label(a.points)+(a.points?' +'+a.points:'')+'   /   '+Math.abs(a.offset)+' ms '+(a.offset<0?tr('early','antes'):a.offset>0?tr('late','tarde'):tr('center','centro')));
  set('feed3',(!s.rotated&&s.rows.length===1?tr('Drag to rotate','Arrastra para girar'):tr('Replay','Repetición'))+' · '+r.time.toFixed(2)+' s');
 }
 function hud(g,set,next){
  const s=g.rimLab,n=s.rows.length,k=Math.min(6,n+(s.review?0:1));
  const live=g.phase==='air'&&g.flight.scored&&g.flight.ok?(g.flight.path.dunk?2:1):0;
  set('us3',tr('Points','Puntos'));set('home3',s.score+live);
  if(live)set('feed3',label(live)+' +'+live);
  set('them3',tr('Best','Récord'));set('away3',g.p.night.rim??'–');
  set('time3','Rim Lab');set('count3',k+' / 6');
  set('play3',g.pos[0][0]<0?tr('Left','Izquierda'):tr('Right','Derecha'));
  set('daily3','★ '+(s.rows.filter(x=>x.points===2).length+Number(live===2)));
  track.hidden=!!s.review;
  if(s.review){film(g,set,next);return}
  if(g.phase==='live'){
   set('feed3',tr('Layup +1 · Dunk +2','Bandeja +1 · Mate +2'));
   set('guide3',tr('Tap Finish at the center','Pulsa Finalizar en el centro'));
   setButton(tr('Finish','Finalizar')+' ↑');
  }
 }
 function setButton(label){
  const b=keys.querySelector('[data-key=shoot]');
  if(b&&b.textContent!==label)b.textContent=label;
 }
 function timing(g){
  const can=g.canDunk&&(g.phase==='live'||g.phase==='air');
  track.classList.toggle('finish47',!!can);
  if(can)track.style.setProperty('--middle',100*g.dunkWindow/g.width+'%');
 }
 return {card,hud,timing,result};
}
root.RimUI=UI;
})(globalThis);
