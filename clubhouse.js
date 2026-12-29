window.Clubhouse=({S,p,tr,esc,button,online,go})=>{
 const store=CourtStore,d=document.getElementById('house35'),api=store.request;
 let link=/^#club-([\w-]{16})$/.exec(location.hash)?.[1];
 let remote,busy=false,important=false;
 const ct=(en,es)=>tr(en,es);
 const state=()=>tr(...({
  saved:['Saved','Guardado'],offline:['Offline','Sin conexión'],pending:['Saving…','Guardando…'],
  session:['Sign in','Entrar'],conflict:['Review saves','Comparar'],checking:['Checking…','Comprobando…']
 }[store.status]||['Guest','Invitado']));
 function tag(){
  return button('house35','<svg width="23" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M7 18H5a4 4 0 0 1-1-8 7 7 0 0 1 14 0 4 4 0 0 1 1 8h-2M12 21V10m-4 4 4-4 4 4"/></svg>'+ct('Account & club','Cuenta y club')+'<span data-sync35>'+state()+'</span> ↗','entry35');
 }
 const labels=()=>{
  for(const el of document.querySelectorAll('[data-sync35]'))el.textContent=state();
  document.getElementById('signin35').textContent=ct('Account & club','Cuenta y club')+'  ↗';
 };
 labels();addEventListener('gc-save',labels);
 const act=(a,t,cls='')=>'<button type="button" class="'+cls+'" data-act="'+a+'">'+t+'</button>';
 const input=(key,title,max,v='',secret=false)=>'<label>'+title+'<input autocomplete="off" autocapitalize="off" spellcheck="false" type="'+(secret?'password':'text')+'" name="'+key+'" maxlength="'+max+'" value="'+esc(v)+'"></label>';
 const hint=t=>'<p>'+t+'</p>';
 const back=()=>act('open',ct('Back','Volver'));
 const row=(...els)=>'<div class="row35">'+els.join('')+'</div>';
 function page(title,body,lock=false){
  important=lock;
  d.innerHTML='<header><b>COURT TO CROWN &nbsp; / &nbsp; '+ct('PLAYER ID','FICHA')+'</b>'+(lock?'':act('close','×','x35'))+'</header>'+
   '<h2 id="heading35">'+title+'</h2>'+body+'<p role="status" id="msg35"></p>';
  d.classList.toggle('team35',!!d.querySelector('.badge35'));
  if(!d.open)d.showModal();
  d.scrollTop=0;
 }
 const privacy=()=>hint(ct('Use a nickname. Your profile, results, training totals and gear sync. Photos, audio and video stay on this device.','Usa un apodo. Se guardan perfil, resultados, entrenos y equipo. Fotos, audio y vídeo quedan en este dispositivo.'));
 const login=()=>input('access',ct('Private player key','Clave privada'),40,'',true)+act('login',ct('Sign in','Entrar'));
 function guest(){
  if(store.staticSite)return page(ct('Online court','Cancha online'),hint(ct('Accounts are available on the game server. Your solo progress stays on this site.','Las cuentas están en el servidor del juego. Tu progreso local se queda aquí.'))+'<a href="https://court-to-crown.onrender.com/?v=37" rel="noreferrer">'+ct('Open online court','Abrir cancha online')+' ↗</a>');
  page(ct('Player account','Cuenta de jugador'),
   card(S,p,ct('GUEST','INVITADO'),ct('On this device','En este dispositivo'))+
   (link?hint(ct('Sign in or create a player to accept the club invitation.','Entra o crea tu cuenta para aceptar la invitación.')):'')+
   hint(ct('Save a copy of this career. Keep your private key to sign in again. Your guest save stays separate.','Guarda una copia de tu carrera y conserva tu clave privada. Tu partida de invitado queda aparte.'))+
   act('signup',ct('Create player account','Crear cuenta'),'primary35')+privacy()+
   '<h3>'+ct('Already a player?','¿Ya tienes cuenta?')+'</h3>'+login());
 }
 function card(s,w,label,detail){
  return '<div class="card35"><span class="kit35" style="--kit:'+World.JERSEY[s.av[3]]+'">'+PlayerProfile.jersey(s.av)+'</span><div><small>'+esc(label)+'</small><strong>'+esc(s.name)+'</strong><span>'+detail+'</span></div><b>'+Math.min(w.round+1,30)+'<small>/ 30</small></b></div>';
 }
 function keyScreen(key){
  page(ct('Save your private key','Guarda tu clave privada'),hint(ct('Save this key in your password manager. It gives full access. No email recovery. Never send it to a teammate.','Guárdala en tu gestor de contraseñas. Da acceso total, sin recuperación por correo. No la compartas.'))+
   '<code>'+esc(key)+'</code>'+act('copy',ct('Copy private key','Copiar clave'))+act('finish',ct('I saved it · Continue','Ya la guardé · Continuar'),'primary35'),true);
 }
 function conflict(){
  const local=store.pack(S),cloud=remote.data;
  page(ct('Two saves','Dos partidas'),hint(ct('Another device saved progress. Compare before choosing. The selected career will replace the other one.','Hay cambios de otro dispositivo. La partida elegida sustituirá a la otra.'))+
   [local,cloud].map((r,i)=>card(r.player,r.world,i?ct('CLOUD','NUBE'):ct('THIS DEVICE','ESTE DISPOSITIVO'),r.world.wins+' W · '+r.world.coins+' ◈ · '+r.world.practice.reduce((a,b)=>a+b,0)+ct(' reps',' reps'))).join('')+
   hint(ct('Cloud update · ','Último guardado · ')+new Date(remote.updated).toLocaleString())+
   act('askPull',ct('Use cloud save','Usar nube'),'primary35')+act('askPush',ct('Keep this device’s save','Conservar esta partida')));
 }
 const account=()=>privacy()+
   act('askRotate',ct('Replace key & sign out other devices','Cambiar clave y cerrar otras sesiones'))+
   act('logout',ct('Sign out · Return to guest','Salir · Volver a invitado'))+
   (!remote.club?act('askDelete',ct('Delete account','Borrar cuenta'),'danger35'):'');
 function noClub(){
  const w=remote.data.world,a=Leadership.progress(w);
  return '<h3>'+ct('Join your club','Únete a un club')+'</h3>'+
   row(input('invite',ct('Club link or invite','Enlace o invitación'),230,link||''),act('join',ct('Join','Unirme'),'primary35'))+
   hint(ct('Members see your nickname, avatar, skill levels in games and captain badge.','Los miembros verán tu apodo, avatar, nivel en partidos e insignia.'))+
   '<h3>'+ct('Start a club','Fundar un club')+'</h3>'+
   (a.earned?row(input('title',ct('Club name · 3–16 letters or digits','Nombre · 3–16 letras o números'),16,w.club),act('found',ct('Create','Crear'),'primary35')):
   hint(ct('Win your first game and earn 30 captain points. You can join a club now.','Gana tu primer partido y suma 30 puntos. Ya puedes unirte a un club.'))+
   '<div class="meter35"><i style="width:'+100*a.points/30+'%"></i></div>'+act('band',ct('Captain training','Entreno de capitán')+' · '+a.points+'/30 · '+(a.win?'✓':'0/1 W')));
 }
 function roster(c){
  const me=store.id,owner=c.owner===me,n=c.roster.length,g=c.game;
  const members=c.roster.slice().sort((a,b)=>Number(b.id===c.owner)-Number(a.id===c.owner));
  const buttons=g?.ranked?hint(ct('League game · Open League to join','Partido de liga · Entra desde Liga')):g?(g.phase==='lobby'&&g.n<g.size*2?act('play0',ct('Join scrimmage','Entrar al partido')+' · '+g.n+'/'+2*g.size,'primary35'):hint(ct('Match in progress or full','En juego o completo'))):
   n>1?row(...[1,2,3].filter(i=>i*2<=n).map(i=>act('play'+i,i+' × '+i,'primary35'))):'';
  return '<div class="badge35"><b>'+esc(c.title.slice(0,2).toUpperCase())+'</b><div><small>'+ct('PRIVATE CLUB','CLUB PRIVADO')+' · '+n+'/12 · #'+c.id.slice(0,5).toUpperCase()+'</small><strong>'+esc(c.title)+'</strong></div></div>'+
   desk.links(remote)+(!g?.ranked&&buttons?'<h3>'+ct('Club scrimmage','Partido interno')+'</h3>' +buttons+hint(ct('Members only · Refresh to join','Solo miembros · Actualiza para entrar')):g?.ranked?buttons:'')+
   (owner&&n<12?act('invite',ct('Invite player','Invitar jugador'),buttons?'':'primary35')+hint(ct('One use · Replaces the last link · 48 h','Un uso · Sustituye el anterior · 48 h')):'')+
   members.map(r=>'<div class="member35">'+PlayerProfile.jersey(r.av)+'<div>'+esc(r.name)+(r.id===me?ct(' · You',' · Tú'):'')+'<small>'+(r.id===c.owner?ct('★ Club captain','★ Capitán del club'):r.earned?ct('Captain eligible','Puede ser capitán'):ct('Player','Jugador'))+'</small></div>'+(owner&&r.id!==me?act('manage:'+r.id,ct('Manage','Gestionar')):'')+'</div>').join('')+
   (owner&&n>1?hint(ct('Hand the club to an eligible member before leaving.','Pasa la capitanía antes de salir.')):act('askLeave',owner?ct('Close club','Cerrar club'):ct('Leave club','Salir del club'),'danger35'));
 }
 function home(){
  if(!store.id)return guest();
  if(remote.rev!==store.rev)return conflict();
  page(ct('My locker','Mi vestuario'),card(remote.data.player,remote.data.world,state(),new Date(remote.updated).toLocaleString([], {month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'}))+
    row(act('open',ct('↻ Refresh','↻ Actualizar')),act('settings',ct('Account','Cuenta')))+
    (remote.club?roster(remote.club):desk.links(remote)+noClub()));
 }
 const errorText=e=>tr(...({
  playing:['Match in progress. Try again after the game.','Partido en curso. Inténtalo al terminar.'],
  season:['New season. Refresh the league.','Nueva temporada. Actualiza la liga.'],
  many:['Too many open offers or challenges. Close one first.','Demasiadas ofertas o retos. Cierra uno antes.'],
  changed:['This is no longer available. Return to the locker and refresh.','Ya no está disponible. Vuelve al vestuario y actualiza.'],
  short:['Both clubs need a full lineup.','Ambos clubes necesitan suficientes jugadores.'],
  handover:['Hand over captaincy first.','Cede primero la capitanía.'],
  key:['Check your private player key.','Revisa tu clave privada.'],session:['Sign in again with your player key.','Vuelve a entrar con tu clave.'],
  invite:['Invalid, used or expired invitation.','Invitación no válida, usada o caducada.'],name:['Use 3–16 characters, including a letter.','Usa 3–16 caracteres con una letra.'],
  club:['Membership changed. Refresh.','La plantilla cambió. Actualiza.'],full:['Club is full.','Club completo.'],
  rate:['Wait a minute and try again.','Espera un minuto.'],room:['Room changed. Refresh the roster.','La sala cambió. Actualiza.'],
  owner:['Captain only.','Solo el capitán.'],captain:['Earn the armband first.','Primero gana la capitanía.'],
  conflict:['Refresh to compare saves.','Actualiza para comparar.'],
  unavailable:['Account service unavailable. Solo play still works.','Servicio no disponible. Puedes jugar en solitario.']
 }[e.message]||['Connection or storage unavailable. Try again.','No hay conexión o espacio. Inténtalo otra vez.']));
 async function open(){
  if(!store.id)return guest();
  page(ct('My locker','Mi vestuario'),hint(ct('Checking cloud save…','Sincronizando…')));
  try{remote=await store.sync();home()}
  catch(e){
   page(ct('Local save','Partida local'),hint(errorText(e))+(e.message==='session'?login():'')+
    act('open',ct('Retry','Reintentar'))+act('askDetach',ct('Return to guest on this device','Volver a invitado aquí')));
  }
 }
 const confirm=(action,t)=>page(ct('Confirm','Confirmar'),hint(t)+act(action,ct('Confirm','Confirmar'),'primary35')+back());
 const val=n=>d.querySelector('[name="'+n+'"]').value.trim();
 function message(t){const el=d.querySelector('#msg35');el.textContent=t;el.scrollIntoView({block:'nearest'})}
 const desk=CompetitionDesk({tr:ct,esc,act,page,api,remote:()=>remote,open,message,
  enterRoom:r=>{d.close();go('crew');online.admit(r)}});
 async function handle(a){
  if(a.startsWith('desk:'))return desk.handle(a.slice(5));
  const c=remote?.club,club=c?.id;
  if(a==='close'){d.close();return}
  if(a==='open')return open();
  if(a==='settings')return page(ct('My account','Mi cuenta'),account()+back());
  if(a==='band'){d.close();go('band');return}
  if(a==='signup'){
   localStorage.setItem('gc35.probe','1');localStorage.removeItem('gc35.probe');
   const r=await api(a,{data:store.pack(S)});
   try{store.install(r,S,true)}
   catch{keyScreen(r.login);message(ct('Save your key. Free browser storage, then sign in.','Guarda tu clave. Libera espacio y vuelve a entrar.'));return}
   return keyScreen(r.login);
  }
  if(a==='login'){
   const r=await api(a,{key:val('access')});
   if(store.id&&r.id!==store.id){await api('logout');throw Error('key')}
   if(!store.id)store.install(r,S);
   location.reload();return;
  }
  if(a==='finish'){location.reload();return}
  if(a==='copy'){
   try{await navigator.clipboard.writeText(d.querySelector('code').textContent);message(ct('Copied','Copiado'))}
   catch{message(ct('Select the text to copy it.','Selecciona el texto para copiarlo.'))}return;
  }
  if(a==='askPull'||a==='askPush')return confirm(a.slice(3),a==='askPull'?ct('Replace local progress with the cloud save?','¿Sustituir el progreso local?'):ct('Replace the cloud save with this device’s progress?','¿Sustituir el progreso de la nube?'));
  if(a==='Pull'){
   const latest=await api('me');
   if(latest.rev!==remote.rev){remote=latest;return conflict()}
   store.install(latest,S);location.reload();return;
  }
  if(a==='Push'){await store.preferDevice(remote);return open()}
  if(a==='askDetach')return confirm('detach',ct('Forget the local account and any unsynced changes? Your cloud career will remain. You need your key to sign in again.','¿Olvidar la copia local y los cambios no sincronizados? Necesitarás la clave para volver.'));
  if(a==='askDelete')return confirm('delete',ct('Permanently delete your account and its cloud career?','¿Borrar la cuenta y su carrera para siempre?'));
  if(a==='askRotate')return confirm('rotate',ct('Disable the old key and all other sessions?','¿Invalidar la clave y otras sesiones?'));
  if(a==='rotate')return keyScreen((await api(a)).login);
  if(['logout','detach','delete'].includes(a)){
   if(store.dirty&&a==='logout')return open();
   if(a!=='detach')await api(a);else await api('logout').catch(()=>{});
   store.exit();location.reload();return;
  }
  if(a==='askLeave')return confirm('leave',ct('Leave this club? Your offers close. An empty club will close and leave the standings.','¿Salir del club? Se eliminan tus ofertas. Sin miembros el club se cerrará y saldrá de la tabla.'));
  const [op,member]=a.split(':');
  if(op==='manage'){
   const r=c.roster.find(x=>x.id===member);
   return page(esc(r.name)+' #'+r.av[5],(r.earned?act('promote:'+member,ct('Hand over captaincy','Ceder capitanía')):'')+act('kick:'+member,ct('Remove player','Quitar jugador'),'danger35')+back());
  }
  if(op==='promote'||op==='kick'){
   const r=c.roster.find(x=>x.id===member);
   return confirm((op==='promote'?'transfer:':'remove:')+member,(op==='promote'?ct('Make captain','Nombrar capitán'):ct('Remove','Quitar'))+' · '+esc(r.name)+'?');
  }
  if(op.startsWith('play')){
   const room=await api('play',{club,size:Number(a.slice(4)),code:c.game?.code});
   d.close();go('crew');online.admit(room);return;
  }
  const args={club,member};
  if(a==='found')args.title=val('title');
  if(a==='join')args.invite=val('invite').split('#club-').pop();
  remote=await api(op,args);
  if(op==='join'&&link){link=null;history.replaceState(null,'',location.pathname+location.search)}
  if(op==='invite'){
   const url=location.origin+location.pathname+'#club-'+remote.invite;
   return page(ct('Club invitation','Invitación'),hint(ct('One use · 48 hours. Send only to your teammate.','Un uso · 48 horas. Solo para tu compañero.'))+'<code>'+esc(url)+'</code>'+act('copy',ct('Copy club link','Copiar enlace'),'primary35')+back());
  }
  home();
 }
 async function run(a){
  if(busy)return;
  busy=true;d.setAttribute('aria-busy','true');
  try{await handle(a)}catch(e){message(errorText(e))}
  finally{busy=false;d.removeAttribute('aria-busy')}
 }
 d.oncancel=e=>{if(important||busy)e.preventDefault()};
 d.onclose=()=>{d.innerHTML=''};
 d.onclick=e=>{const b=e.target.closest('[data-act]');if(b)run(b.dataset.act)};
 document.getElementById('signin35').onclick=()=>run('open');
 addEventListener('hashchange',()=>{
  link=/^#club-([\w-]{16})$/.exec(location.hash)?.[1];
  if(link&&!d.open&&!document.getElementById('tour').hidden)run('open');
 });
 if(link)setTimeout(()=>run('open'),200);
 return {tag,open:()=>run('open'),labels};
};
