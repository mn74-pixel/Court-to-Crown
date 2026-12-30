/* Private rooms share the profile on join. Quick matches send only the request. */
window.CourtCrew=(()=>{
 'use strict';
 const offline=window.CourtStore?.staticSite??location.hostname.endsWith('.github.io');
 const invite=/^#crew-([A-Z2-9]{8})$/.exec(location.hash)?.[1];
 let fade;
 function bucket(points,side,clean){
  const el=document.getElementById('bucket28');
  el.className=(side?'red28 ':'')+(clean?'clean28':'');
  el.innerHTML='<b>+'+points+'</b>'+(clean?'<small>SWISH</small>':'');
  el.hidden=false;clearTimeout(fade);fade=setTimeout(()=>el.hidden=true,830);
 }
 function create({$,S,tr,esc,p,T,button,go,lost,menu,now,start,stop,look}){
  let room=null,token='',epoch=0,loop,running=null,version=-1,connected=offline?false:null,checking=false,notice='',busy=false;
  let listings62=[],friends=!!invite,capacity=1,team=null,code=invite||'',lastOK=0,stamp=0,seq=0,accepted=0,retrying=false;
  const panel=()=>$('crew28'),levels=()=>T.drill.map((_,i)=>T.level(p,i));
  const names=()=>tr(['Handles','Passing','Shooting','Defense'],['Bote','Pase','Tiro','Defensa']);
  const best=a=>Math.max(...a)?names()[a.indexOf(Math.max(...a))]:tr('Rookie','Novato');
  const msg=key=>tr(...({
   invalid:['Check your nickname and code.','Revisa tu apodo y el código.'],
   missing:['Room closed or code not found.','Sala cerrada o código incorrecto.'],
   place:['Your place was released. Join again from League → Games.','Se liberó tu plaza. Vuelve a entrar desde Liga → Partidos.'],
   started:['That match has started.','Ese partido ya empezó.'],
   full:['Side full. Pick another side.','Equipo completo. Elige otro.'],
   busy:['Too many requests. Try again shortly.','Demasiadas solicitudes. Inténtalo en un momento.'],
   retry:['Lost connection. Trying again…','Sin conexión. Reintentando…'],
   connection:['Lost connection. Try again.','Sin conexión. Vuelve a intentarlo.']
  }[key]||['Could not join.','No se pudo entrar.']));
  const artEl=$('tourArt'),title=artEl.querySelector('strong');
  function art(online){
   artEl.classList.toggle('night28',online);
   title.innerHTML=online?'MY<br><i>CREW</i>':'WORLD<br><i>TOUR</i>';
   if(online)$('artLabel').textContent=tr('PICKUP  /  ONLINE','PARTIDO  /  ONLINE');
  }
  function selector(live){
   const tab=(a,on,copy,svg)=>'<button data-do="'+a+'" aria-pressed="'+on+'"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">'+svg+'</svg>'+copy+'</button>';
   return '<div class="modes28">'+tab('tour',!live,tr('Solo · vs CPU','Solo · vs CPU'),'<circle cx="12" cy="7" r="4"/><path d="M4 21v-2a8 7 0 0 1 16 0v2"/>')+
    tab('crew',live,tr('Online · Crew','Online · Equipo'),'<path d="M2 9Q12 0 22 9M6 13Q12 7 18 13M9 17Q12 14 15 17"/><circle cx="12" cy="20" r="1"/>')+'</div>';
  }
  function skillCard(){
   const a=levels();
   return button('gym','<div><small>'+tr('Player development','Progreso del jugador')+'</small><b>'+best(a)+'</b></div><div class="levels28">'+a.map((n,i)=>'<div><small>'+names()[i]+'</small><i style="--lv:'+10*n+'%"></i>'+n+'</div>').join('')+'</div>','skill28');
  }
  const duels=()=>button('old','<svg viewBox="0 0 52 44" width="48" height="42" aria-hidden="true"><g fill="none" stroke="#88e8ff" stroke-width="2"><circle cx="20" cy="21" r="18" stroke-dasharray="3 4"/><circle cx="20" cy="21" r="12"/><path d="M37 9h11M39 15h12M39 21h7"/></g><circle cx="20" cy="21" r="7" fill="#ffb24c"/><path d="M13 21h14M20 14v14M14 17q8 4 12 8" stroke="#7b3923" fill="none"/></svg><span>'+tr('Shooting duels','Duelos de tiro')+'<small>'+tr('10 shots · Challenge a friend','10 tiros · Reta a un amigo')+'</small></span><b>↗</b>','duels28');
  const inputCode=()=>{if($('join28'))code=$('join28').value.toUpperCase().trim()};
  const opt=(key,label,on)=>'<button aria-pressed="'+on+'" data-do="'+key+'">'+label+'</button>';
  function entrance(){
   const launch=tr('Create room','Crear sala');
   const h='<div class="intro28"><div><small>COURT TO CROWN &nbsp; / &nbsp; '+tr('FRIENDLIES','AMISTOSOS')+'</small><h2>'+tr('Play with friends','Juega con amigos')+'</h2></div><b>'+capacity+'×'+capacity+'</b></div>';
   const fallback=duels();
   if(offline)return h+'<p class="sub">'+tr('Open the online court for live games. Your career stays here.','Abre la cancha online para jugar en directo. Tu carrera se queda aquí.')+'</p><a class="open29" href="https://court-to-crown.onrender.com/" rel="noreferrer">'+tr('Open online court','Abrir cancha online')+' ↗</a>'+fallback+button('tour',tr('← Play solo','← Jugar solo'));
   if(!connected)return h+'<p class="sub">'+(connected===null?tr('Checking server…','Buscando servidor…'):tr('Live rooms need the game server. This copy supports solo games and replay challenges.','Las salas necesitan el servidor. Aquí puedes jugar solo o compartir repeticiones.'))+'</p>'+(connected===false?button('check28',tr('Retry connection','Reconectar'))+fallback:'')+button('tour',tr('← Play solo','← Jugar solo'));
   if(!friends)return '<div class="intro28"><div><small>COURT TO CROWN / ONLINE</small><h2>'+tr('Find a game','Buscar partido')+'</h2></div></div>'+
    button('quick29',tr('Quick match · 1×1','Partido rápido · 1×1')+' ↗','go play28',busy)+
    '<small>'+tr('Auto-start with another player. Equal skills, no nickname or chat.','Inicio automático con otro jugador. Mismo nivel, sin apodos ni chat.')+'</small>'+
    '<h3>'+tr('Public challenges','Retos públicos')+'</h3><small>'+tr('Anonymous players · equal skills','Jugadores anónimos · mismo nivel')+'</small>'+
    [1,3].map(n=>button('public62-'+n,tr('Challenge','Retar')+' '+n+'v'+n,'',busy)).join('')+
    button('list62',tr('Find open challenges','Buscar retos'),'',busy)+listings62.map(r=>button('enter62-'+esc(r.code),tr('Accept','Aceptar')+' · '+r.size+'v'+r.size+' · '+r.count+'/'+(2*r.size),'',busy)).join('')+
    button('friends29',tr('Play with friends','Jugar con amigos')+' · 1×1 / 2×2 / 3×3','',busy)+
    button('house35',tr('Account & club','Cuenta y club')+' ↗','entry35',busy)+button('band',tr('Captain training','Entreno de capitán')+' · '+(esc(p.club)||Leadership.progress(p).points+'/30'),'',busy);
   const join='<div class="join28"><input id="join28" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="8" value="'+esc(code)+'" aria-label="'+tr('Room code','Código de sala')+'" placeholder="'+tr('Room code','Código de sala')+'">'+button('join28',tr('Join','Entrar'),'joinButton28',busy)+'</div><div class="pick28">'+[null,0,1].map((x,i)=>opt('team28'+i,tr(['Any side','Blue','Orange'],['Cualquiera','Azul','Naranja'])[i],team===x)).join('')+'</div>';
   const host='<div class="pick28">'+[1,2,3].map(i=>opt('size28'+i,i+' × '+i,i===capacity)).join('')+'</div>'+button('host28',launch+' &nbsp; ↗','go play28',busy);
   return h+'<p class="sub">'+tr('First to 11 · 3 min · No bots. Share only with friends.','A 11 puntos · 3 min · Sin bots. Solo con amigos.')+'</p>'+
    '<p class="identity28">'+esc(S.name)+' #'+S.av[5]+' &nbsp; / &nbsp; '+best(levels())+'</p>'+
    (code?join+'<hr>'+host:host+'<hr>'+join)+
    '<small>'+tr('Joining shares your nickname, avatar, skill levels and captain status. The captain’s club is visible.','Se comparten apodo, aspecto, nivel y capitanía. Se ve el club del capitán.')+'</small>'+button('back29',tr('← Online','← Online'));
  }
  const sides=()=>tr(['Blue','Orange'],['Azul','Naranja']).map((v,i)=>room?.clubs?.[i]||v);
  function lobby(){
   const {players:a,id,size}=room,me=a[id],side=Math.floor(id/3);
   if(room.quick)return '<div class="crest29"><div><small>1×1 · ONLINE</small><h2>'+tr('Finding a rival…','Buscando rival…')+'</h2></div></div><p class="sub">'+tr('Waiting for another player. You can cancel any time.','Esperando a otro jugador. Puedes cancelar cuando quieras.')+'</p>'+button('leave28',tr('Cancel search','Cancelar búsqueda'))+button('solo29',tr('Play solo instead','Jugar solo'),'go play28');
   const voters=a.slice(side*3,side*3+size).filter(x=>x?.earned).length;
   const count=a.filter(x=>x?.ready).length;
   const roster=[0,1].map(t=>{
    let rows='';
    for(let i=3*t;i<3*t+size;i++){
     const x=a[i],votes=a.filter(v=>v?.vote===i).length;
     const item=x?'<b>'+x.av[5]+'</b><span>'+(room.captains[t]===i?'★ ':'')+esc(x.name)+(i===id?' • '+tr('You','Tú'):'')+'<small>'+best(x.levels)+(votes?' · ★ '+votes:'')+'</small></span>'+(x.ready?'✓':''):'<span>＋ '+tr('Open spot','Plaza libre')+'</span>';
     rows+=x?.earned&&t===side&&voters>1?opt('vote28'+i,item,me.vote===i):'<div>'+item+'</div>';
    }
    return '<div><strong>'+esc(sides()[t])+(room.captains[t]===null?' · Reed':'')+'</strong>'+rows+'</div>';
   }).join('');
   return (room.public62?'<div class="intro28"><h2>'+tr('Public challenge','Reto público')+' · '+size+'×'+size+'</h2></div>'+tr('Open until all seats fill. Anonymous lineup.','Abierto hasta completar las plazas. Equipos anónimos.'):room.ranked?'<div class="intro28"><h2>'+tr('Club league','Liga de clubes')+' · '+size+'×'+size+'</h2></div>'+tr('Both teams join from League → Games. Equal skills.','Ambos equipos entran por Liga → Partidos. Nivel igualado.'):room.clubGame?'<div class="intro28"><h2>'+tr('Club scrimmage','Partido interno')+' · '+size+'×'+size+'</h2></div>'+tr('Teammates join from Account & club.','Tus compañeros entran desde Cuenta y club.'):'<div class="code28"><div><small>'+tr('Private room','Sala privada')+' · '+size+'×'+size+'</small><b>'+room.code+'</b></div>'+button('copy28',tr('Copy invite','Copiar enlace'))+'</div>')+
    '<div class="roster28">'+roster+'</div>'+'<small>'+(voters>1?tr('Tap an eligible teammate to vote. The captain (★) leads the first attack. Ties go to the first slot.','Vota a un candidato. El capitán (★) inicia el ataque. Desempata la primera plaza.'):voters?tr('★ Captain leads the first attack.','★ El capitán inicia el ataque.'):tr('Reed is your virtual captain. Only people play.','Reed es tu capitán virtual. Solo juegan personas.'))+'</small>'+
    '<small class="wide57">↻ '+tr('Turn sideways for a wider court','Gira a horizontal para ver más cancha')+'</small>'+
    button('ready28',(me.ready?tr('Ready ✓ · Undo','Listo ✓ · Cancelar'):tr('I’m ready','Estoy listo'))+' &nbsp; '+count+'/'+2*size,'go play28')+
    '<small>'+tr('New arrival? Confirm again. Everyone ready starts the game.','Si cambia la plantilla, confirma de nuevo. Todos listos inicia el partido.')+'</small>'+button('leave28',tr('Leave room','Salir de la sala'));
  }
  function result(){
   const win=room.game.score[Math.floor(room.id/3)]>room.game.score[1-Math.floor(room.id/3)];
   if(room.ranked){
    const counted=['score','forfeit'].includes(room.reason);
    const heading=counted?(win?tr('Victory','Victoria'):tr('Defeat','Derrota')):tr('No result','Sin resultado');
    const status=!counted?tr('Replay from League.','Repite desde Liga.'):room.saving?tr('Saving result…','Guardando resultado…'):
     (room.reason==='forfeit'?tr('Forfeit · ','Abandono · '):'')+(win?tr('+3 league points','+3 puntos de liga'):tr('Result recorded','Resultado registrado'));
    return '<div class="intro28"><div><small>'+tr('LEAGUE · FINAL','LIGA · FINAL')+'</small><h2>'+heading+'</h2></div><b>'+room.game.score.join(' : ')+'</b></div><p>'+status+'</p>'+
      button('house35',tr('Account & club → League','Cuenta y club → Liga'),'go play28')+button('leave28',tr('Back to online','Volver a online'));
   }
   const title=room.reason==='score'?(win?tr('Victory','Victoria'):tr('Defeat','Derrota')):room.reason==='left'?tr('A player left','Alguien ha salido'):tr('Room expired','La sala caducó');
   return '<div class="intro28"><div><small>'+tr('FRIENDLY · FINAL','AMISTOSO · FINAL')+'</small><h2>'+title+'</h2></div><b>'+room.game.score.join(' : ')+'</b></div><p>'+tr('Friendly games do not change career results.','Los amistosos no cambian la carrera.')+'</p>'+(room.quick?button('next29',tr('Find the next rival','Buscar otro rival'),'go play28'):button('again28',tr('Rematch','Revancha'),'go play28'))+button('leave28',tr('Back to online','Volver a online'));
  }
  function render(){
   const root=panel();if(!root)return;
   root.innerHTML='<div role="status" id="notice28">'+esc(notice)+'</div>'+(room?room.phase==='ended'?result():lobby():entrance());
  }
  function mount(){
   render();
   if(connected!==null||checking)return;
   checking=true;
   request(null).then(r=>connected=r.version===51&&r.quick===true).catch(()=>connected=false).finally(()=>{checking=false;render()});
  }
  async function request(data){
   if(offline)throw Error('unavailable');
   const cancel=new AbortController(),timer=setTimeout(()=>cancel.abort(),data?3800:15000);
   try{
    const r=await fetch('./court28',{method:data?'POST':'GET',signal:cancel.signal,cache:'no-store',credentials:'omit',
     headers:data?{'Content-Type':'application/json'}:{},body:data?JSON.stringify(data):undefined});
    const result=await r.json();if(!r.ok||result.error)throw Error(result.error||'connection');return result;
   }finally{clearTimeout(timer)}
  }
  function leave(){
   const exiting=running;
   clearTimeout(loop);epoch++;busy=false;
   if(room&&token)request({code:room.code,op:'leave',token}).catch(()=>{});
   room=null;token='';running=null;retrying=false;version=-1;notice='';code='';hang();
   if(location.hash.startsWith('#crew-'))history.replaceState(null,'',location.pathname+location.search);
   if(exiting)stop();else render();
  }
  function confirmLeave(){
   if($('worldDialog').open)return;
   if(room?.phase==='ended'){leave();return}
   const d=$('worldDialog');
   $('worldQuestion').textContent=room?.ranked&&room.phase==='live'?tr('Leave and forfeit 0–7 for your club?','¿Salir y perder 0–7 para tu club?'):tr('Leave this room? A live game will end for everyone.','¿Salir de la sala? El partido en curso terminará para todos.');
   $('worldCancel').hidden=false;$('worldCancel').textContent=tr('Stay','Quedarme');$('worldCancel').onclick=()=>d.close();
   $('worldAccept').textContent=tr('Leave','Salir');$('worldAccept').onclick=()=>{d.close();leave();go('tour')};d.oncancel=null;d.showModal();
  }
  function schedule(){clearTimeout(loop);if(room&&(room.phase!=='ended'||room.saving||!room.ranked&&!room.quick))loop=setTimeout(tickle,room.phase!=='live'?650:direct()?1000:90)}
  // While the line is down the stick travels with every question about the game.
  function tickle(){if(running&&room?.phase==='live'&&!direct())rpc('act',{s:running.stick.map(v=>Math.round(v*100))},true);else rpc('poll')}
  async function rpc(op,value,loops=op==='poll'){
   const ticket=epoch,n=++seq,joining=op==='join'||op==='create'||op==='quick';
   if(joining&&busy||!joining&&!room)return;
   if(joining){busy=true;notice='';render()}
   const data=value?.public62?{op,public62:true,size:value.size,code:value.code}:op==='quick'?{op}:joining?{op,code,lead:Leadership.claim(p),team:op==='create'?0:team,name:S.name,av:S.av.slice(0,6),levels:levels(),size:capacity,...look?.()}:
     {op,code:room.code,token,value};
   const asked=performance.now();
   try{
    const r=await request(data);
    if(ticket!==epoch||n<accepted){
     if(joining&&r.token)request({op:'leave',code:r.code,token:r.token}).catch(()=>{});
     return;
    }
    accepted=n;lastOK=performance.now();busy=false;
    if(retrying){retrying=false;notice='';version=-1}
    if(joining)token=r.token;
    room=r;
    if(r.phase==='live'){
     if(!running)begin(r);
     if(op!=='poll'||!direct())lag((lastOK-asked)/1000);
     running.apply(r.game);stamp=lastOK;
    }else if(r.phase==='ended'&&running){
     // The last basket stays on the screen for a moment; the result follows.
     const g=running,s=Math.floor(r.id/3);hang();
     if(r.reason==='score'&&!g.done){g.score=[r.game.score[s],r.game.score[1-s]];g.done=true;g.phase='done'}else if(!g.done)finished();
    }else if(r.version!==version){version=r.version;notice='';render()}
   }catch(e){
    if(ticket!==epoch||n<accepted)return;
    if(joining){busy=false;notice=msg(e.message);render();return}
    // Leaving costs a league game, so the phone keeps trying, also from the lobby: the game can start meanwhile.
    // The server decides after 20 to 45 seconds and keeps the result for two minutes.
    const silence=performance.now()-lastOK;
    if(e.message==='missing'||silence>(room.ranked?120000:12000)){
     const place=room.ranked&&room.phase==='lobby';
     leave();notice=msg(e.message!=='missing'?'connection':place?'place':'missing');render();return;
    }
    if(silence>4000&&!running&&!retrying){retrying=true;notice=msg('retry');render()}
   }finally{if(ticket===epoch&&(loops||joining))schedule()}
  }
  function action(a){
   if(a==='crew'){if(!room&&!busy){friends=false;go('crew')}return true}
   if(!panel())return false;
   inputCode();
   if(a==='list62'){request({op:'list62'}).then(x=>{listings62=x.rooms||[];notice=listings62.length?'':tr('No challenges yet','Sin retos');if(panel()&&!room)render()}).catch(()=>{notice=msg('connection');render()});return true}
   if(a.startsWith('public62-')||a.startsWith('enter62-')){if(!lost()){Beat.wake();rpc(a.startsWith('enter')?'join':'create',{public62:true,size:Number(a.at(-1)),code:a.split('-')[1]})}return true}
   if(a==='friends29'||a==='back29'){friends=a==='friends29';notice='';render()}
   else if(a==='quick29'){if(!lost()){Beat.wake();rpc('quick')}}
   else if(a==='next29'){leave();rpc('quick')}
   else if(a==='again28'){Beat.wake();rpc('again')}
   else if(a==='solo29'){leave();go('tour')}
   else if(a==='check28'){connected=null;mount()}
   else if(a.startsWith('size28')){capacity=Number(a.slice(-1));render()}
   else if(a.startsWith('team28')){team=[null,0,1][a.slice(-1)];render()}
   else if(a==='join28'||a==='host28'){
    if(lost())return true;
    if(a==='join28'&&!/^[A-Z2-9]{8}$/.test(code)){notice=msg('invalid');render();return true}
    Beat.wake();rpc(a==='join28'?'join':'create');
   }else if(a==='ready28'){Beat.wake();rpc('ready',!room.players[room.id].ready)}
   else if(a.startsWith('vote28'))rpc('vote',+a.slice(-1));
   else if(a==='copy28'){
    const link=location.origin+location.pathname+'#crew-'+room.code;
    const say=message=>{if($('notice28'))$('notice28').textContent=message};
    if(navigator.clipboard)navigator.clipboard.writeText(link).then(()=>say(tr('Link copied','Enlace copiado')),()=>say(link));else say(link);
   }else if(a==='leave28')leave();
   else{if(room?.phase==='lobby'){confirmLeave();return true}if(room||busy||invite)leave();return false}
   return true;
  }
  /* A live game: one open line to the server; plain requests take over by themselves when the line is missing. */
  let line=null,heard=-9,opened=0,pinged=0,rtt=.12,lastStick='',stickAt=0;
  const direct=()=>line?.readyState===1&&performance.now()-heard<1500;
  function connect(){
   if(!window.WebSocket||line||performance.now()-opened<2000)return;
   opened=performance.now();let l;
   try{l=line=new WebSocket(location.origin.replace(/^http/,'ws')+'/live51')}catch{line=null;return}
   const gone=()=>{if(line===l)line=null};
   l.onopen=()=>l.send(JSON.stringify({code:room?.code,token}));l.onclose=l.onerror=gone;
   l.onmessage=e=>{
    if(line!==l||!room||!running)return;const m=JSON.parse(e.data),t=performance.now();heard=lastOK=t;
    if(m.pong!=null){lag((t-m.pong)/1000);return}
    if(!m.live){if(room.phase==='live')rpc('poll');return}
    room.hold=m.hold;stamp=t;running.apply(m.game);
   };
  }
  const lag=v=>{rtt+=(clamp(v,.01,.6)-rtt)*.25;if(running)running.rtt=rtt+.035};
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  function hang(){const l=line;line=null;heard=-9;l?.close()}
  function say(m){
   if(room?.phase!=='live'||room.hold)return;
   if(direct())line.send(JSON.stringify(m));else rpc('act',m);
  }
  function begin(r){
   opened=-9e9;heard=-9;lastStick='';stickAt=pinged=0;
   running=new Versus.Mirror(r.players,r.size,r.id,say);running.rtt=rtt+.035;running.rival=sides()[r.id>2?0:1];running.place='';
   start(running);connect();
  }
  /** the network part of one frame; the season screen draws the rest */
  function frame(dt){
   const g=running;if(!g||!room)return;const t=performance.now(),fast=direct();
   connect();
   if(fast&&t-pinged>600){pinged=t;line.send('{"ping":'+Math.round(t)+'}')}
   const s=g.stick.map(v=>Math.round(v*100)),key=s.join();
   if(fast&&key!==lastStick&&t-stickAt>48){lastStick=key;stickAt=t;say({s})}
   const hold=room.hold||t-stamp>1700;$('live51')?.classList.toggle('hold51',!!hold);
   const w=$('wait51');if(w){w.hidden=!hold;if(hold)w.textContent=tr('Waiting for connection…','Esperando conexión…')}
   if(!hold)g.advance(Math.min(.1,dt));
  }
  function finished(){running=null;if($('worldDialog').open)$('worldDialog').close();stop()}
  addEventListener('pagehide',()=>{if(token&&room)fetch('./court28',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op:'leave',code:room.code,token}),keepalive:true}).catch(()=>{})});
  return {admit(r){epoch++;connected=true;room=r;token=r.token;version=r.version;lastOK=performance.now();busy=false;notice='';render();schedule()},selector,art,mount,duels,skillCard,action,frame,finished,leave,confirmLeave,sides(){const s=sides();return room&&room.id>2?[s[1],s[0]]:s}};
 }
 return {create,invite,bucket};
})();
