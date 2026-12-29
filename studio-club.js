window.StudioClub=({book,b,page,tr,esc,note,play,watch,alive})=>{
 const d=book.data,store=CourtStore;
 let club,info;
 const plans=()=>tr(['Screen & roll','Drive then pass','Two from the wing'],['Bloqueo y continuación','Entrada y pase','Dos desde el ala']);
 function show(){
  const {members,games,title,owner,plan,vote}=info;
  const handles=members.reduce((z,m)=>z+m.handles,0),passes=members.reduce((z,m)=>z+m.passes,0);
  const a=20*members.length,h=10*members.length,unlocked=handles>=a&&passes>=h;
  if(unlocked){d.clubLight=true;book.save()}
  const meter=(v,n,name)=>'<div class="s43line">'+name+'<b>'+v+'/'+n+'</b></div><progress value="'+v+'" max="'+n+'"></progress>';
  const kit=members.map((m,i)=>'<div class="kit43"><strong>'+m.num+'</strong><b>'+esc(m.name)+'</b><small>★ '+m.votes+' · '+(m.handles+m.passes)+' XP</small>'+
   (m.id===store.id?'':b('vote'+i,m.id===vote?'✓':tr('Vote','Votar')))+
   (m.play?b('clubvid'+i,'▶ TV'):'')+'</div>').join('');
  const record=games.map(g=>{const [us,them]=g.home?[g.h,g.a]:[g.a,g.h];return '<div class="s43line"><small>'+esc(String(g.finished).slice(0,10))+' · '+g.size+'×'+g.size+'</small><b>'+(us>them?'★ ':'')+us+' : '+them+'</b></div>'}).join('');
  page('CLUB HOUSE','<h2>'+esc(title)+'</h2><div class="s43box"><strong>'+tr('Weekly goal','Meta semanal')+'</strong>'+
   meter(handles,a,tr('Crossovers','Cambios'))+meter(passes,h,tr('Passes','Pases'))+
   '<p>'+tr('Practice together. Only successful reps in Practice count. New week every Monday UTC.','Entrenad juntos. Solo cuentan los aciertos en Entreno. Nueva semana cada lunes UTC.')+'</p>'+
   '<small>'+(unlocked?'✓ ':'')+tr('Reward · violet lights','Premio · luces violetas')+'</small></div>'+
   '<small>'+tr('Captain’s board','Pizarra del capitán')+'</small><strong>'+esc(plans()[plan])+'</strong>'+
   (owner?'<div class="s43pair">'+plans().map((n,i)=>b('plan'+i,n,i===plan?'mint':'')).join('')+'</div>':'')+
   b('clubplay',tr('Practice on club court','Entrenar en la cancha del club'),'mint')+
   '<small>'+tr('Player of the week · vote','Jugador de la semana · vota')+'</small><div class="s43kits">'+kit+'</div>'+
   (d.slots.length?b('pin43',tr('Show newest clip to club','Mostrar último vídeo al club')):'')+
   (members.some(m=>m.id===store.id&&m.play)?b('unpin43',tr('Hide my clip','Ocultar vídeo')):'')+
   (record?'<div class="s43box">'+record+'</div>':''));
 }
 async function load(op='hq43',extra={}){
  const token=page('CLUB HOUSE','<p>'+tr('Checking club…','Buscando club…')+'</p>');
  try{
   if(op==='hq43')club=(await store.sync())?.club?.id;
   if(!alive(token))return;
   if(!club)return page('CLUB HOUSE','<p>'+tr('Join a club under Career to train with other people. You can already build your own court and play solo.','Únete a un club en Carrera para entrenar con otras personas. Ya puedes crear tu cancha y jugar en solitario.')+'</p>'+b('court','MY COURT')+b('solo',tr('Play solo','Jugar solo'),'mint'));
   const state=await store.request(op,{club,...extra});
   if(!alive(token))return;
   info=state;show();
  }catch{if(alive(token))page('CLUB HOUSE',b('hq',tr('Club unavailable · retry','Club no disponible · reintentar'))+b('solo',tr('Play solo','Jugar solo')))}
 }
 return k=>{
  if(k==='hq')load();
  else if(k.startsWith('vote'))load('vote43',{player:info.members[+k.slice(4)].id});
  else if(k.startsWith('plan'))load('plan43',{plan:+k.at(-1)});
  else if(k==='pin43'||k==='unpin43')load('pin43',{link:k==='pin43'?d.slots[0].code:null});
  else if(k.startsWith('clubvid'))watch(Playbook.decode(info.members[+k.slice(7)].play).tape);
  else if(k==='clubplay')play(info.title,[d.clubLight?6:5,info.plan,info.plan,d.clubLight?3:0]);
  else return false;
  return true;
 };
};
