// Inline coaching is optional. Reading or closing a tip never changes a save.
window.CourtCoach=(()=>{
 const key='ghostcourt.coach.';
 const seen=new Set();
 const copy={
  band:['Win the first solo game and train three skills. Your points never expire.','Gana el primer partido y entrena tres habilidades. Tus puntos se conservan.'],
  crew:['Quick match finds a rival automatically. For a private game, choose friends and share the invite.','El partido rápido busca rival. Para un partido privado, elige amigos y comparte la invitación.'],
  tour:['Tap Play for your next match. Everything else has its own place below: Modes, Player, Team, Phone.','Pulsa Jugar para tu próximo partido. Lo demás tiene su sitio abajo: Modos, Jugador, Equipo, Móvil.'],
  gym:['Challenges are quick games. Practice builds one skill. Real training counts your own moves.','Retos son partidas rápidas. Entreno mejora una habilidad. Físico cuenta tus propios movimientos.'],
  me51:['Every match gives XP. Every level gives a point for the skill tree.','Cada partido da XP. Cada nivel da un punto para el árbol.'],
  team51:['Pick your two starters. New players wait in the market every day.','Elige a tus dos titulares. Cada día hay jugadores nuevos en Fichajes.'],
  phone51:['Fans write after every match. Your answers change the next one.','Los fans escriben tras cada partido. Tus respuestas cambian el siguiente.'],
  hidden51:['Do what the hint says in any career match and the court opens.','Cumple la pista en cualquier partido de carrera y la cancha se abre.'],
  route3:['▶ is your next game. Replay a ✓ court without losing your place.','▶ es tu próximo partido. Repite una pista ✓ sin perder tu puesto.'],
  care:['Spend ◈ from practice here. Shoes change your look. The coach improves your shot.','Gasta aquí los ◈ del entreno. Las zapatillas cambian tu aspecto y el entrenador mejora tu tiro.'],
  real:['Choose a set, then tap Start. You can pause and finish it later today.','Elige una serie y pulsa Activar. Puedes pausar y terminarla hoy.']
 };
 function mount(root,id,tr,first=true,override){
  const button=root.querySelector('[data-tip]'),box=root.querySelector('[data-advice]');
  if(!box||!button)return;
  const text=override||tr(...(copy[id]||copy.tour));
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
