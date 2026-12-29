// Signed-in club competition and opt-in recruitment, inside the existing locker.
window.CompetitionDesk=({tr:t,esc,act,page,api,remote,open,enterRoom,message})=>{
 let size=3,previous=false,tab='clubs',board,market;
 const button=(key,label,style='')=>act('desk:'+key,label,style);
 const section=(title,body)=>'<section class="block36"><h3>'+title+'</h3>'+body+'</section>';
 const text=s=>'<p>'+s+'</p>';
 const rows=(...buttons)=>'<div class="strip36">'+buttons.join('')+'</div>';
 const format=i=>i+'×'+i;
 const date=v=>new Date(v).toLocaleString(t('en-GB','es-ES'),{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'});
 const emblem=(s,id='')=>'<i class="crest36" style="--h:'+((parseInt(id.slice(0,4),16)||19)%360)+'">'+esc(s.slice(0,2).toUpperCase())+'</i>';
 const team=id=>board.clubs.find(c=>c.id===id);
 const name=id=>esc(team(id)?.title||t('Former club','Club retirado'));
 const mine=()=>remote().club?.id||null;
 function panel(title,body,refresh){
  page(title,body);
  const el=document.querySelector('#house35 header b');
  el.innerHTML=act('open',t('‹ Locker','‹ Vestuario'),'nav36')+button(refresh,t('↻ Refresh','↻ Actualizar'),'nav36');
 }
 const confirm=(op,target,question,detail,back)=>page(question,text(detail)+button('do:'+op+':'+target,t('Confirm','Confirmar'),'primary35')+button(back,t('Cancel','Cancelar')));
 const clock=s=>new Date(s+'-01T00:00:00Z').toLocaleString(t('en-GB','es-ES'),{month:'long',year:'numeric',timeZone:'UTC'});
 const trophy='<svg viewBox="0 0 64 64" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"><path d="M16 8h32v10q0 19-16 23-16-4-16-23z" fill="#ffc85e22"/><path d="M16 12H5q0 16 15 18m28-18h11q0 16-15 18M32 41v10m-9 0h18l3 6H20Z"/><path fill="currentColor" stroke="none" d="m32 12 3 6 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1z"/></svg>';
 function links(r){
  const n=r.alerts||{};
  return '<div class="doors36">'+button('league',trophy+'<span>'+t('League','Liga')+'<small>'+(n.games?n.games+(n.games===1?t(' fixture',' partido'):t(' fixtures',' partidos')):t('Rankings','Clasificación'))+'</small></span>')+
   button('market','<svg viewBox="0 0 48 48" stroke="currentColor" stroke-width="4" fill="none"><path d="M5 15h35L30 5M43 32H8l10 10"/></svg><span>'+t('Transfers','Fichajes')+'<small>'+(n.offers?n.offers+(n.offers===1?t(' offer',' oferta'):t(' offers',' ofertas')):t('Market','Mercado'))+'</small></span>')+'</div>';
 }
 function standings(scorers){
  const list=scorers?board.players:board.clubs;
  if(!list.length)return text(scorers?t('The first final will open the scoring table.','La primera final abrirá la tabla de puntos.'):t('No entries yet in this format.','Aún no hay clubes en este formato.'));
  const head=scorers?['#',t('Player','Jugador'),'PJ','W','PTS']:['#',t('Club','Club'),'PJ','W','+/−','PTS'];
  head[2]=t('GP','PJ');head[3]=t('W','V');
  const body=list.map((r,i)=>{
   const own=scorers?r.mine:r.id===mine(),label=scorers?esc(r.name)+' <em>#'+r.num+'</em>':esc(r.title);
   return '<tr class="'+(own?'our36':'')+'"><td>'+(i+1)+'</td><td><div>'+(scorers?'':emblem(r.title,r.id))+'<span>'+label+'</span></div></td><td>'+r.games+'</td><td>'+r.wins+'</td>'+
    (scorers?'':'<td>'+(r.diff>0?'+':'')+r.diff+'</td>')+'<td>'+(scorers?r.pts:r.wins*3)+'</td></tr>';
  }).join('');
  return '<div class="grid36"><table><thead><tr>'+head.map(s=>'<th>'+s+'</th>').join('')+'</tr></thead><tbody>'+body+'</tbody></table></div>'+
   text(scorers?t('Points scored on court. Ties go to more wins, then fewer games.','Puntos en pista. Desempate por victorias y luego menos partidos.'):t('3 points per win. Ties go to point difference, then points scored.','3 puntos por victoria. Desempate por diferencia y puntos anotados.'));
 }
 const scores=items=>items.map(f=>'<div class="score36"><span>'+name(f.home)+'</span><b>'+f.h+' – '+f.a+(f.forfeit?' *':'')+'</b><span>'+name(f.away)+'</span></div>').join('')+
  (items.some(f=>f.forfeit)?text(t('* Forfeit','* Abandono')):'');
 const tile=(icon,title,sub,actions)=>'<div class="tile36"><div>'+icon+'<div><b>'+title+'</b><small>'+sub+'</small></div></div>'+actions+'</div>';
 function agendaView(){
  const club=mine(),{owner,clubs,fixtures}=board;
  const played=fixtures.filter(f=>f.finished);
  const agenda=fixtures.filter(f=>!f.finished).map(f=>{
   const incoming=f.away===club,id=incoming?f.home:f.away,r=team(id);
   const status='#'+id.slice(0,5).toUpperCase()+' · '+(f.room?f.room.phase==='lobby'?f.room.n+'/'+(size*2)+t(' in lobby',' en sala'):t('In progress','En juego'):
    f.accepted?t('Confirmed','Confirmado'):incoming?t('Challenge received','Reto recibido'):t('Challenge sent','Reto enviado'));
   const join=f.accepted&&(!f.room||f.room.phase==='lobby');
   const action=join?button('lineup:'+f.id,t('Join match','Jugar'),'primary35'):
    owner&&incoming&&!f.accepted?button('acceptGame:'+f.id,t('Accept','Aceptar'),'primary35'):'';
   const cancel=owner&&!f.room?button('cancelGame:'+f.id,incoming&&!f.accepted?t('Decline','Rechazar'):t('Cancel','Cancelar')):'';
   return tile(emblem(r?.title||'CTC',id),name(id),status,previous?'':rows(action,cancel));
  }).join('');
  const available=clubs.filter(r=>r.id!==club&&!fixtures.some(f=>f.home===r.id||f.away===r.id));
  const options=available.map(r=>tile(emblem(r.title,r.id),esc(r.title),r.wins+t(' W',' V')+' · '+(r.games-r.wins)+t(' L',' D')+' · #'+r.id.slice(0,5).toUpperCase(),
   owner&&r.members>=size&&team(club)?.members>=size?button('challenge:'+r.id,t('Challenge','Retar')):'')).join('');
  return (previous?'':agenda||text(t('No pending matches. Captains arrange games here.','Sin partidos pendientes. Los capitanes acuerdan los retos aquí.')))+
   (!previous&&team(club)&&owner?section(t('Opponents','Rivales'),options||text(t('No more opponents available yet.','Sin rivales disponibles por ahora.'))):'')+
   (played.length?section(t('My results','Mis resultados'),scores(played)):'')+
   (board.recent.length?section(t('Latest finals','Últimos resultados'),scores(board.recent)):'');
 }
 function showBoard(){
  const {clubs,season,owner,fixtures}=board,club=mine(),own=team(club);
  const pending=fixtures.filter(f=>!f.finished).length;
  const personal=tab==='players',list=personal?board.players:clubs;
  const entry=personal?list.find(p=>p.mine):own;
  const rank=entry?.games?'#'+(list.indexOf(entry)+1):format(size);
  const title=entry?esc(personal?entry.name:entry.title):personal?t('Top scorers','Anotadores'):t('Club league','Liga de clubes');
  const summary=entry?(personal?entry.pts:entry.wins*3)+' PTS · '+entry.wins+t(' W · ',' V · ')+(entry.games-entry.wins)+t(' L',' D'):
   list.length+(personal?t(' players',' jugadores'):t(' clubs',' clubes'));
  const hero='<div class="banner36">'+trophy+'<div><small>'+esc(clock(season).toUpperCase())+'</small><strong>'+title+'</strong><span>'+summary+'</span></div><b>'+rank+'</b></div>';
  const switcher=rows(...[1,2,3].map(i=>button('size:'+i,format(i),i===size?'on36':'')));
  const tabs=rows(...[['clubs',t('Clubs','Clubes')],['players',t('Scorers','Anotadores')],['games',t('Games','Partidos')+(pending&&!previous?' · '+pending:'')]].map(([k,v])=>button('tab:'+k,v,k===tab?'line36':'')));
  const enter=previous||own?'':owner&&remote().club?.roster.length>=size?button('enter',t('Enter league','Inscribir club')+' · '+format(size),'primary35'):
   text(!club?t('Join a club to compete.','Únete a un club para competir.'):owner?t('Recruit more players or choose a smaller format.','Ficha jugadores o elige otro formato.'):t('Your captain can enter the club.','Tu capitán puede inscribir al club.'));
  panel(t('Club league','Liga de clubes'),hero+switcher+enter+tabs+
   (tab==='games'?agendaView():standings(tab==='players'))+
   '<details class="rules36"><summary>'+t('Competition rules','Reglas de competición')+'</summary>'+text(t('One game per pair and format per month (UTC). Equal skills. First to 11 or ahead after 3 minutes. Leaving a live game costs your club a 0–7 loss. No individual points on forfeits.','Un partido por pareja y formato al mes (UTC). Nivel igualado. Gana quien llegue a 11 o lidere tras 3 minutos. Abandonar supone 0–7, sin puntos individuales.'))+'</details>'+
   button('month',previous?t('Current season','Temporada actual'):t('Previous season','Temporada anterior')),'reload');
 }
 function showMarket(){
  const {owner,until,incoming,outgoing,candidates,moves}=market;
  const offer=incoming.map(r=>tile(emblem(r.title,r.club),esc(r.title),'#'+r.club.slice(0,5).toUpperCase()+' · '+r.members+'/12 · '+date(r.expires),
   rows(button('decline:'+r.id,t('Decline','Rechazar')),button('sign:'+r.id,t('Review','Revisar'),'primary35')))).join('');
  const player=r=>'<i class="shirt36">'+r.num+'</i>';
  const options=candidates.map(r=>tile(player(r),esc(r.name),esc(r.title||t('Free agent','Sin club'))+' · '+r.pts+' PTS',
   button('bid:'+r.id,t('Offer','Ofertar')))).join('');
  const sent=outgoing.map(r=>tile('↗',esc(r.name),date(r.expires),button('withdraw:'+r.id,t('Withdraw','Retirar')))).join('');
  const card='<div class="banner36 market36"><div><small>'+t('TRANSFER MARKET','MERCADO')+'</small><strong>'+esc(remote().club?.title||remote().data.player.name)+'</strong><span>'+
   (owner?outgoing.length+'/8 '+t('offers open','ofertas abiertas'):until?t('Available until ','Disponible hasta ')+date(until):t('Private profile','Perfil privado'))+'</span></div><b>⇄</b></div>';
  const more=owner?text(t('Offer a place for up to 48 hours. Only players who opted in appear here. PTS counts all league baskets.','Ofrece una plaza por hasta 48 horas. Solo aparecen voluntarios. PTS suma sus puntos de liga.'))+
   (sent?section(t('Sent','Enviadas'),sent):'')+section(t('Available players','Jugadores disponibles'),options||text(t('No players available yet.','Aún no hay jugadores.')))+
   text(t('To move yourself, hand over captaincy first.','Para cambiar de club, cede primero la capitanía.')):
   (offer?section(t('Offers received','Ofertas recibidas'),offer):'')+
   (until?button('unlist',t('Stop receiving offers','Dejar de recibir ofertas')):button('listMe',t('Open to offers','Recibir ofertas'),'primary35'))+
   text(t('Listing lasts 7 days. Only you can approve a move. Your career and scoring record go with you. Club points stay with the team.','El anuncio dura 7 días. Solo tú aceptas fichajes. Conservas carrera y puntos personales. Los puntos del club se quedan.'));
  panel(t('Transfers','Fichajes'),card+more+(moves.length?section(t('My transfers','Mis fichajes'),moves.map(r=>'<div class="move36">'+esc(r.source||'—')+' → '+esc(r.destination||'—')+'<small>'+date(r.completed)+'</small></div>').join('')):''),'market');
 }
 async function handle(key){
  let [op,target,arg]=key.split(':');
  const club=mine();
  if(op==='league'){
   const alerts=remote().alerts;
   size=alerts?.size||remote().club?.game?.size||Math.min(3,remote().club?.roster.length||3);
   previous=false;tab=alerts?.games?'games':'clubs';
  }
  if(op==='size')size=Number(target);
  if(op==='month'){previous=!previous;tab='clubs'}
  if(op==='tab'){tab=target;size=board.size;previous=board.season!==board.current;return showBoard()}
  if(op==='enter')return confirm(op,'',t('Enter league?','¿Inscribir club?'),esc(remote().club.title)+' · '+format(size)+' · '+t('Signed-in players can see your club name and results for this month and the next.','Los jugadores con cuenta verán el nombre del club y los resultados de la temporada.'),'reload');
  if(op==='lineup')return confirm(op,target,t('Play for your club?','¿Jugar por tu club?'),t('Players see your nickname, avatar and number. Your nickname, number and points enter the scoring table. Leaving after tip-off means a 0–7 loss.','Los jugadores verán tu apodo, aspecto y dorsal. El apodo, dorsal y puntos saldrán en la tabla. Abandonar tras el inicio supone un 0–7.'),'reload');
  if(op==='challenge')return confirm(op,target,t('Challenge club?','¿Retar al club?'),name(target)+' #'+target.slice(0,5).toUpperCase()+' · '+format(size)+' · '+t('Their captain must accept before either team can play.','Su capitán debe aceptar para poder jugar.'),'reload');
  if(op==='cancelGame')return confirm(op,target,t('Cancel fixture?','¿Cancelar partido?'),t('Both clubs will see the fixture removed.','Se quitará el partido para ambos clubes.'),'reload');
  if(op==='listMe')return confirm(op,'',t('Open to offers?','¿Recibir ofertas?'),t('For 7 days captains can see your nickname, number, club and league points. No messages or contact details.','Durante 7 días los capitanes verán apodo, dorsal, club y puntos. Sin mensajes ni datos de contacto.'),'market');
  if(op==='unlist')return confirm(op,'',t('Leave the market?','¿Salir del mercado?'),t('All pending offers will close.','Se cerrarán todas las ofertas.'),'market');
  if(op==='sign'){
   const offer=market.incoming.find(r=>r.id===target);
   return confirm(op,target,t('Accept transfer?','¿Aceptar fichaje?'),esc(remote().club?.title||t('Free agent','Sin club'))+' → '+esc(offer.title)+' #'+offer.club.slice(0,5).toUpperCase()+'. '+t('You move immediately. Other offers close. New teammates will see your nickname and avatar.','El cambio es inmediato. Se cierran las demás ofertas. Tu equipo verá apodo y aspecto.'),'market');
  }
  if(op==='bid')return confirm(op,target,t('Send offer?','¿Enviar oferta?'),esc(market.candidates.find(r=>r.id===target).name)+' → '+esc(remote().club.title)+' · '+t('up to 48 h','hasta 48 h'),'market');
  if(op==='do'){op=target;target=arg}
  if(['market','listMe','unlist','bid','sign','withdraw','decline'].includes(op)){
   const r=await api(op,{club,target,from:club});
   if(r.signed){await open();message(t('Transfer complete. Welcome to your new club!','Fichaje completado. ¡Bienvenido!'));return}
   market=r;showMarket();return;
  }
  if(['reload','size','month','league'].includes(op))op='board';
  const r=await api(op,{club,target,season:board?.season,size,previous});
  if(op==='lineup')return enterRoom(r);
  board=r;
  if(op==='enter'||op==='challenge')tab='games';
  showBoard();
 }
 return {links,handle};
};
