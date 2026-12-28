window.Armband=({p,S,tr,esc,button})=>{
 const shield=(medal=false)=>'<svg class="shield29" viewBox="0 0 64 72" aria-hidden="true"><path fill="currentColor" d="M32 2 61 11 58 45Q54 59 32 70 10 59 6 45L3 11Z"/><path fill="#10203d" d="M32 7 56 15 53 44Q48 56 32 64 16 56 11 44L8 15Z"/><path fill="currentColor" d="m18 18 9 4 5-9 5 9 9-4-3 10H21Z"/>'+(medal?'<path fill="currentColor" d="M45 32H24L19 52H41L43 46H28L30 38H44Z"/>':'<g stroke="currentColor" stroke-width="2" fill="none"><circle cx="32" cy="43" r="11"/><path d="M32 32v22M21 43h22M24 35q10 8 0 16M40 35q-10 8 0 16"/></g>')+'</svg>';
 const labels=()=>tr(['Shoot','Pass','Defend'],['Tiro','Pase','Defensa']);
 function card(promoted=false){
  const {win,points,earned}=Leadership.progress(p);
  const title=earned?(esc(p.club)||tr('Name your club','Nombra tu club')):tr('Earn the armband','Gana el brazalete');
  const status=earned?tr('CAPTAIN','CAPITÁN')+' · '+esc(S.name):tr('CAPTAIN · REED','CAPITÁN · REED');
  return button('band',''+shield(earned)+'<span><small>'+status+'</small><strong>'+title+'</strong>'+
   (earned?'<small>'+tr('My club','Mi club')+' ↗</small>':'<i><em style="width:'+100*points/30+'%"></em></i>')+'</span><b>'+
   (earned?'★':points+'/30<small>'+(win?'✓':'○')+' Brick Lane</small>')+'</b>','band29'+(earned?' gold29':'')+(promoted?' promote29':''));
 }
 function page(){
  const {marks,points,win,earned}=Leadership.progress(p);
  const h='<div class="crest29 '+(earned?'gold29':'')+'">'+shield(earned)+'<div><small>'+tr('MY CLUB','MI CLUB')+' · '+points+'/30</small><h2>'+ (earned?esc(p.club)||tr('Captain','Capitán'):tr('Captain Reed','Capitán Reed'))+'</h2></div></div>';
  if(earned)return h+'<p>'+tr('Reed: “You earned it. Give us a name.”','Reed: «Te lo ganaste. Danos un nombre».')+'</p>'+
   '<label for="club29">'+tr('Club name','Nombre del club')+'</label><input id="club29" autocomplete="off" maxlength="16" value="'+esc(p.club)+'" placeholder="Ghost United" aria-describedby="hint29">'+
   '<small id="hint29">'+tr('3–16 letters, numbers, spaces or hyphens. No personal details. Saved in this browser. Visible to friends when you lead.','3–16 letras, números, espacios o guiones. Sin datos personales. Se guarda aquí. Tus amigos lo verán cuando lideres.')+'</small><span id="err29" role="alert"></span>'+
   button('save29',tr('Save club','Guardar club'),'go play28')+button('friends29',tr('Play with friends','Jugar con amigos'))+button('tour',tr('Back to career','Volver a carrera'));
  const drill=(i,text,n)=>button('set29'+i,'<span>'+text+'</span><b>'+(n===10?'✓':n+'/10  ›')+'</b>','task29',n===10);
  return h+'<p class="sub">'+tr('Win at Brick Lane and train to 30. Then you lead and name the club.','Gana en Brick Lane y suma 30 puntos. Luego serás capitán y nombrarás al club.')+'</p>'+
   button('replay0','<span>Brick Lane · 3×3</span><b>'+(win?'✓':tr('Play','Jugar')+'  ›')+'</b>','task29',win)+
   '<div class="goals29">'+drill(2,tr('Shoot','Tiro'),marks[0])+drill(1,labels()[1],marks[1])+drill(3,labels()[2],marks[2])+'</div>'+
   '<small>'+tr('1 point per success. Aim for 5 in 10 tries. Every point stays. Crossover and driveway warm-up (+5) also count for shooting.','1 punto por acierto. Intenta 5 en 10 intentos. Conservas tus puntos. Cambios de mano y calentamiento (+5) cuentan para tiro.')+'</small>'+
   button('tour',tr('Back to career','Volver a carrera'));
 }
 function next(){
  const {marks,win,earned}=Leadership.progress(p);
  if(earned)return '';
  const j=marks.findIndex(x=>x<10);
  if(j<0)return !win?button('replay0',tr('Play Brick Lane','Jugar Brick Lane'),'go'):'';
  const i=[2,1,3][j];
  return button('set29'+i,labels()[j]+' · '+Leadership.series(p,i).target+tr(' more',' más')+'  →','go play28');
 }
 return {card,page,next};
};
