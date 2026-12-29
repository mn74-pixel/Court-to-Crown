/* Time switch: the same courts today or in 2126. Owns the saved choice, the menu row, the chip in
   the game and its one-time hint. Self-contained: CourtEra({tr,button,stage,calm}) → {row,choose,sync}. */
window.CourtEra=({tr,button,stage,calm})=>{
 const KEY='ghostcourt.era',HINT='ghostcourt.eraHint',FAR=2126;
 const read=(k,other)=>{try{return CourtStore.getItem(k)??other}catch{return other}};
 const write=(k,v)=>{try{CourtStore.setItem(k,v)}catch{}};
 let far=read(KEY,'far')!=='now',told=read(HINT,'')==='seen',shown=false;
 const chip=document.createElement('button'),hint=document.createElement('div');
 chip.id='era50';chip.type='button';chip.hidden=true;hint.id='eraHint50';hint.hidden=true;
 chip.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4.5"/><ellipse cx="12" cy="12" rx="11" ry="4" transform="rotate(-24 12 12)"/></svg><span></span>';
 stage.append(chip,hint);
 World.era(far);
 const quiet=()=>{told=true;hint.hidden=true;write(HINT,'seen')};
 function choose(next){
  if(far===next)return;
  far=next;write(KEY,far?'far':'now');quiet();World.era(far);
  if(!calm()){stage.classList.remove('warp50');void stage.offsetWidth;stage.classList.add('warp50')}
 }
 chip.onclick=e=>{if(e.detail)chip.blur();choose(!far);sync(true)};
 hint.onclick=e=>{if(e.target.closest('button'))quiet()};
 stage.addEventListener('animationend',e=>{if(e.animationName==='warp50')stage.classList.remove('warp50')});
 // Only on courts that exist in both times. Drills and home courts have one look.
 function sync(playing){
  const on=playing&&World.travels;
  chip.hidden=!on;
  chip.lastElementChild.textContent=far?FAR:tr('Today','Hoy');
  chip.setAttribute('aria-label',far?tr('Court from 2126. Switch to today','Pista de 2126. Cambiar a hoy'):tr('Court of today. Switch to 2126','Pista de hoy. Cambiar a 2126'));
  if(!on){hint.hidden=true;return}
  if(!told&&!shown){
   shown=true;hint.hidden=false;
   hint.innerHTML='<span>'+tr('Tap to change the time of the court.','Toca para cambiar la época de la pista.')+'</span><button type="button" aria-label="'+tr('Hide hint','Ocultar consejo')+'">×</button>';
  }
 }
 const row=()=>'<div class="era50" role="group" aria-label="'+tr('Court era','Época de la pista')+'"><span>'+tr('Courts','Pistas')+'<small>'+(far?tr('Light floor, holograms, orbit','Suelo de luz, hologramas, órbita'):tr('Streets and arenas of today','Calles y estadios de hoy'))+'</small></span>'+
  [['now',tr('Today','Hoy')],['far',FAR]].map(([k,label])=>button('era-'+k,label,(k==='far')===far?'on':'').replace('<button','<button aria-pressed="'+((k==='far')===far)+'"')).join('')+'</div>';
 return {row,choose,sync,get far(){return far}};
};
