// Inline coaching is optional. Reading or closing a tip never changes a save.
window.CourtCoach=(()=>{
 const key='ghostcourt.coach.';
 const seen=new Set();
 const copy={
  band:['Win the first solo game and train three skills. Your points never expire.','Gana el primer partido y entrena tres habilidades. Tus puntos se conservan.'],
  crew:['Quick match finds a rival automatically. For a private game, choose friends and share the invite.','El partido rápido busca rival. Para un partido privado, elige amigos y comparte la invitación.'],
  tour:['Tap Play to start 3×3. For an easier shot, pass to the marked side first.','Pulsa Jugar para empezar el 3×3. Pasa al lado marcado para facilitar el tiro.'],
  gym:['Real training uses your phone’s sensors. Choose Driveway to play on screen.','Entreno físico usa los sensores. Elige Entrada para jugar en pantalla.'],
  route3:['▶ is your next game. Replay a ✓ court without losing your place.','▶ es tu próximo partido. Repite una pista ✓ sin perder tu puesto.'],
  care:['Spend ◈ from practice here. Shoes change your look. The coach improves your shot.','Gasta aquí los ◈ del entreno. Las zapatillas cambian tu aspecto y el entrenador mejora tu tiro.'],
  real:['Choose a set, then tap Start. You can pause and finish it later today.','Elige una serie y pulsa Activar. Puedes pausar y terminarla hoy.']
 };
 function mount(root,id,tr,first=true,override){
  const button=root.querySelector('[data-tip]'),box=root.querySelector('[data-advice]');
  if(!box||!button)return;
  const text=override||tr(...copy[id]);
  const label=tr('Coach tip','Consejo');
  box.id='advice-'+id;button.setAttribute('aria-controls',box.id);button.setAttribute('aria-label',label);
  box.innerHTML='<span></span><button aria-label="'+tr('Hide tip','Ocultar consejo')+'">×</button>';
  box.firstChild.textContent=text;
  function show(visible){
   box.hidden=!visible;
   button.setAttribute('aria-expanded',String(visible));
   if(visible){
    seen.add(id);
    try{localStorage.setItem(key+id,'seen')}catch{}
   }
  }
  let fresh=!seen.has(id);
  try{fresh=fresh&&!localStorage.getItem(key+id)}catch{}
  show(first&&fresh);
  button.onclick=()=>{
   show(box.hidden);
   if(!box.hidden)box.scrollIntoView({block:'nearest'});
  };
  box.lastChild.onclick=()=>{show(false);button.focus({preventScroll:true})};
 }
 return {mount,button:'<button type="button" data-tip>?</button>',box:'<aside data-advice hidden></aside>'};
})();
