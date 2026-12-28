// The same editor serves the first visit, career and shooting duels.
// A saved player, challenge or interrupted workout takes precedence over setup.
(function(host){
'use strict';
function firstVisit(storage,params){
 if(params.get('intro')==='1')return false;
 return !['ghostcourt','ghostcourt.world1','ghostcourt.league1','ghostcourt.driveway','ghostcourt.driveway.session23']
  .some(key=>storage.getItem(key)!==null);
}
function jersey(av){
 const ink=av[3]===2||av[3]===3?'#101e35':'#fff9e6';
 return '<svg class="jersey27" viewBox="0 0 56 60" aria-hidden="true">'+
 '<path d="M7 6 19 2Q28 15 37 2L49 6Q45 21 54 24L52 56Q28 60 4 56L2 24Q11 20 7 6Z" fill="'+World.JERSEY[av[3]]+'" stroke="#ffffff85" stroke-width="1.5"/>'+
 '<path d="M15 4Q28 24 41 4M4 51Q28 55 52 51M11 5Q15 20 3 28M45 5Q41 20 53 28" fill="none" stroke="'+ink+'" opacity=".86" stroke-width="2"/>'+
 '<text x="28" y="43" fill="'+ink+'" text-anchor="middle" font-family="Anton,Impact" font-size="24">'+av[5]+'</text></svg>';
}
function create({$,S,esc,getFace=()=>null,paint=()=>{}}){
 const portrait=()=>getFace()?Uniform.tag:jersey(S.av);
 const tr=(en,es)=>S.lang==='es'?es:en;
 let welcome=false;
 const panes=['profileFields','playerLook','playerPhoto'];
 const tabs=[...$('profileTabs').children];
 function switchTo(i){
  panes.forEach((id,j)=>{
   $(id).hidden=i!==j;
   tabs[j].setAttribute('aria-pressed',String(i===j));
  });
  $('panel').scrollTop=0;
 }
 tabs.forEach((b,i)=>b.onclick=()=>switchTo(i));
 function open(first=false,photo=false){
  welcome=first;
  $('profileStats').open=false;
  switchTo(photo?2:0);
 }
 function title(){
  $('profileKit').innerHTML=portrait();
  $('profileTitle').textContent=welcome?tr('Create your player','Crea tu jugador'):tr('My profile','Mi perfil');
  $('later27').classList.toggle('quickDone',!welcome);
  $('profileStats').hidden=welcome;
  $('later27').textContent=welcome?tr('Later','Más tarde'):tr('Done ✓','Listo ✓');
  $('edone').textContent=welcome?tr('Start warm-up →','Calentar →'):tr('Done  ✓','Listo  ✓');
 }
 function render(editing){
  $('edit').classList.toggle('fitting',editing);
  title();
  const labels=tr(['Profile','Look','Photo'],['Perfil','Aspecto','Foto']);
  tabs.forEach((b,i)=>b.textContent=labels[i]);
  $('profileTabs').setAttribute('aria-label',tr('Player settings','Ajustes de jugador'));
  $('nickLabel').textContent=tr('Nickname','Apodo');
  $('nick').placeholder=tr('Your nickname','Tu apodo');
  $('nickHelp').textContent=tr('Keep your real name private. Use up to 10 letters or digits.','Evita tu nombre real. Usa hasta 10 letras o números.');
  $('kitLabel').textContent=tr('Number','Número');
  $('profileStatsLabel').textContent=tr('Duel skills','Habilidades de duelo');
  $('optional27').textContent=tr('Optional · You can play without a photo.','Opcional · Puedes jugar sin foto.');
 }
 function card(position,club){
  const named=S.name!=='Player';
  const heading=named?esc(S.name)+' · #'+S.av[5]:tr('Complete your profile','Completa tu perfil');
  const line=named?(club?esc(club):League.clubs[S.av[3]])+' · '+esc(position):tr('Nickname · Number · Look','Apodo · Número · Aspecto');
  const action=named?tr('Edit profile','Editar perfil'):tr('Set up','Crear');
  return '<button data-do="player" class="player27 '+(named?'named':'empty')+'">'+portrait()+
   '<span><strong>'+heading+'</strong><small>'+line+'</small></span><b>'+action+' ↗</b></button>';
 }
 return {open,render,title,card,paint,photo:()=>switchTo(2),get welcome(){return welcome},leave(){welcome=false}};
}
host.PlayerProfile={create,firstVisit,jersey};
})(globalThis);
