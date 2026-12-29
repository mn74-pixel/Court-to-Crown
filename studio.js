// After Hours. One dialog and one frame owner; only a play log can cross devices.
window.GhostStudio=({$,tr,esc,S,p,go,resize,lost})=>{

 const dlg=document.createElement('dialog'),P=Playbook,book=StudioRecords(S,p),d=book.data;
 dlg.id='lab43';dlg.setAttribute('aria-labelledby','title43');document.body.appendChild(dlg);
 let dispose,render,last=0,rev=0,screen='',invite=null,tape,entry,mode,link,original,opponent,series;
 const b=(a,n,cls='',off=false)=>'<button data-lab="'+a+'" class="'+cls+'" '+(off?'disabled':'')+'>'+n+'</button>';
 const note=s=>{if($('msg43'))$('msg43').textContent=s};
 const safe=(n,alt='CTC')=>String(n||'').replace(/[^a-zA-Z0-9 ]/g,'').trim().slice(0,16)||alt;
 function bind(clean,frame){dispose=clean;render=frame;last=0}
 function leave(){
  rev++;const clean=dispose;bind();clean?.();
 }
 function close(){
  leave();dlg.close();dlg.innerHTML='';go('tour');resize();
 }
 function page(title,body,live=false){
  leave();screen=title;
  dlg.className=live?'inplay':'';
  dlg.innerHTML='<div class="s43wrap"><div class="s43nav">'+b(title==='AFTER HOURS'?'exit':'home',title==='AFTER HOURS'?'‹ GC':'‹')+'<h2 id="title43">'+esc(title)+'</h2>'+b('exit','×')+'</div><div class="s43body">'+body+
   '<p role="status" id="msg43">'+(book.local?'':tr('Device storage is full. New plays may not be saved.','Almacenamiento lleno. Puede que no se guarden las jugadas.'))+'</p></div></div>';
  if(!dlg.open)dlg.showModal();
  dlg.scrollTop=0;dlg.querySelector('.s43body').scrollTop=0;
  return rev;
 }
 const current=token=>rev===token&&dlg.open;
 const api={$,tr,esc,b,book,note,bind,page,resize,lost,S,complete,home,alive:current};
 const court=StudioCourt(api),training=StudioTraining(api),iq=StudioIQ(api);
 const club=StudioClub({...api,play:(title,design)=>launch('solo',own(title,design)),watch:v=>screening(v)});
 function own(title,design){
  return {...P.blank(),gear:d.gear.slice(),court:(design||d.court).slice(),title:safe(title||d.tag||S.name),team:[book.self()]};
 }
 const hero='<svg viewBox="0 0 220 166" aria-hidden="true"><g fill="none" stroke="#113834" stroke-width="2"><circle cx="130" cy="88" r="95"/><circle cx="130" cy="88" r="81"/><circle cx="130" cy="88" r="69"/></g><g transform="rotate(-27 131 88)" stroke="#101c29" stroke-width="5" fill="#ff6741"><circle cx="131" cy="88" r="63"/><path d="M68 88h126 M131 25v126 M91 38q47 50 0 100 M171 38q-47 50 0 100" fill="none"/></g><path fill="#fff6dc" d="M42 20l5 14 15 4-15 5-5 15-5-15-14-5 14-4zM185 119l4 10 10 4-10 4-4 11-4-11-11-4 11-4z"/></svg>';
 const card=()=>'<button class="launch43" data-do="studio43"><span>AFTER HOURS<small>PASS IT ON  /  GHOST DNA  /  TV</small></span><b>↗</b></button>';
 const kit=(title,desc,action)=>b(action,'<strong>'+title+'</strong><small>'+desc+'</small>','tile');
 const hint=()=>d.tip?'<aside>'+tr('One play. Seven seconds. Pass by link or finish solo. Hit gold to shoot.','Una jugada. Siete segundos. Pasa con un enlace o termina solo. Tira en dorado.')+b('dismiss','×')+'</aside>':'';
 function home(){
  opponent=null;series=null;
  const score=d.slots[0]&&P.decode(d.slots[0].code);
  page('AFTER HOURS','<div class="s43hero">'+hero+'<small>COURT TO CROWN &nbsp; / &nbsp; 03</small><h2>PASS<br>IT ON</h2><b>05 : 06 &nbsp; / &nbsp; 7.0 s</b></div>'+
   hint()+'<div class="s43pair">'+b('relay',tr('Start a chain','Empezar cadena'),'mint')+b('solo',tr('Play solo','Jugar solo'))+'</div>'+
   '<div class="s43grid">'+
   kit('BREAK MY GHOST',tr('Create or defend','Crear o defender'),'ghost')+
   kit('GHOST DNA',tr('My movement','Mis gestos'),'dna')+
   kit('MY COURT',tr('Level ','Nivel ')+(book.level()+1)+' / 7','court')+
   kit('GHOST RIVAL','KING  ·  '+d.wins+' : '+d.losses,'rival')+
   kit('BASKETBALL IQ',tr('Read the floor','Lee el juego'),'brain')+
   kit('REAL COURT',tr('Shot map','Mapa de tiro'),'range')+
   kit('CLUB HOUSE',tr('Weekly goals','Metas semanales'),'hq')+
   kit('CROWN TV',tr('Legends & clips','Leyendas y vídeos'),'tv')+
   '</div>'+(score?b('slot0','▶ &nbsp; '+esc(score.tape.title)+' · '+esc(d.slots[0].day),'row'):'')+
   b('paste',tr('Open a play code','Abrir un código'))+'<small>'+tr('Gallery and style saved on this device. League ratings stay equal.','Galería y estilo en este dispositivo. Atributos iguales en liga.')+'</small>');
 }
 function open(r){
  if(lost())return;
  opponent=series=null;
  invite=r||null;
  if(!invite)return home();
  const t=invite.tape,k=invite.kind;
  const title={p:'PASS IT ON',g:'BREAK MY GHOST',v:'MY COURT',c:'CROWN TV'}[k];
  page(title,'<div class="s43hero">'+hero+'<small>COURT TO CROWN</small><h2>'+esc(t.title)+'</h2></div><strong>'+esc(t.team.map(x=>x.n+' #'+x.av[5]).join(' → '))+'</strong>'+
   (k==='p'?'<p>'+tr('Watch the first part. Tap Catch when the ball arrives.','Mira la primera parte. Pulsa Recibir cuando llegue el balón.')+'</p>'+nameInput():'')+
   (k==='g'?defenseHelp():'')+
   b('accept',{p:tr('Receive the pass','Recibir el pase'),g:tr('Defend','Defender'),v:tr('Play here','Jugar aquí'),c:tr('Watch','Ver')}[k],'mint'));
 }
 const nameInput=()=>'<label>'+tr('Player name','Nombre')+'<input id="alias43" maxlength="10" value="'+esc(book.self().n)+'" autocomplete="off"></label>';
 const alias=()=>safe($('alias43')?.value||S.name,'Rookie').replaceAll(' ','').slice(0,10);
 const defenseHelp=()=>'<p>'+tr('One move. Match their drive with ← or →, or block as the shot leaves. Watch out for fakes.','Un intento. Sigue su entrada con ← o → o salta al inicio del tiro. Cuidado con las fintas.')+'</p>';
 function accept(){
  const {kind,tape:t}=invite;
  if(kind==='p'){
   const v=P.validate(t);v.team.push({...book.self(),n:alias()});launch('relay',v);
  }else if(kind==='v')beginSeries({...own(t.title,t.court),gear:t.gear});
  else if(kind==='g')launch('guard',t);
  else screening(t);
 }
 function launch(m,t){
  entry=null;mode=m;tape=t;
  original=JSON.stringify(t);court.run(tape,m,null,false,series?.score);
 }
 function create(m){
  mode=m;
  page(m==='relay'?'PASS IT ON':'BREAK MY GHOST',nameInput()+
   '<label>'+tr('Name your play','Nombre de la jugada')+'<input id="name43" maxlength="16" value="'+esc(d.tag||'Skyline')+'"></label>'+
   '<p>'+tr('Use letters and digits. Your link includes display names, kit numbers, avatar styles and moves. No photos.','Usa letras y números. El enlace incluye nombres, dorsales, estilos y gestos. Sin fotos.')+'</p>'+
   (m==='relay'?'<p>'+tr('Tap Pass it on to send the ball. The third player must finish.','Pulsa Pásala para enviar el balón. El tercer jugador debe finalizar.')+'</p>':'')+b('begin43',tr('Start · 7 seconds','Empezar · 7 segundos'),'mint'));
 }
 function share(kind,t){
  link=P.encode(kind,t);
  const local=location.protocol==='file:'||['127.0.0.1','localhost'].includes(location.hostname);
  const url=local?link:location.origin+location.pathname+link;
  page(kind==='p'?'PASS IT ON':kind==='v'?'MY COURT':kind==='g'?'BREAK MY GHOST':'CROWN TV',
   '<h2>'+esc(t.title)+'</h2><p>'+esc(t.team.map(v=>v.n).join(' → '))+'</p>'+
   '<p>'+tr('Includes names, avatars and play data. No camera footage.','Incluye nombres, avatares y la jugada. Sin vídeo de la cámara.')+'</p>'+
   (local?'<p>'+tr('Local copy · send this code to someone with this version of the game.','Copia local · envía el código a alguien con esta versión del juego.')+'</p>':'')+
   '<textarea id="url43" readonly rows="3">'+esc(url)+'</textarea>'+
   b('copy43',local?tr('Copy code','Copiar código'):tr('Copy link','Copiar enlace'),'mint')+
   (navigator.share?b('share43',tr('Share','Compartir')):'')+
   (kind==='p'?b('receive43',tr('Receive on this device','Recibir aquí')):kind==='v'?b('court','MY COURT'):b('result','CROWN TV')));
 }
 function screening(t,m=null,exporting=false){
  tape=t;entry=m;court.run(t,'tv',entry,exporting);
 }
 function complete(out){
  const g=out.g;
  if(out.mode==='tv'){
   if(out.exporting){
    if(!out.blob){result();return note(tr('Recording failed. Share the playable link instead.','Error al grabar. Comparte el enlace jugable.'))}
    const url=URL.createObjectURL(out.blob);
    page('CROWN TV','<video id="film43" controls playsinline src="'+url+'"></video><a class="mint" download="Court-to-Crown.'+(out.blob.type.includes('mp4')?'mp4':'webm')+'" href="'+url+'">'+tr('Download film','Descargar vídeo')+'</a>'+b('result',tr('Back','Volver')));
    bind(()=>URL.revokeObjectURL(url));return;
   }
   return result();
  }
  if(out.pass)return share('p',tape);
  if(series&&['guard','king'].includes(out.mode))return roundOver(out);
  if(out.defense){
   d.tries++;d.stops+=+out.defense.win;
   const code=P.encode('g',tape);
   const stats=d.results[code]||[0,0];stats[0]+=+out.defense.win;stats[1]++;
   d.results[code]=stats;
   if(Object.keys(d.results).length>48)delete d.results[Object.keys(d.results)[0]];
   book.save();
   if(CourtStore.id)CourtStore.request('defend43',{link:code,tick:out.defense.tick,k:out.defense.k}).catch(()=>{});
   page('BREAK MY GHOST','<h2>'+tr(out.defense.win?'STOPPED':'BEATEN',out.defense.win?'DEFENDIDO':'SUPERADO')+'</h2><strong>'+esc(tape.title)+' · '+stats.join(' / ')+'</strong>'+defenseHelp()+
    b('again',tr('Rematch','Revancha'),'mint',!!opponent)+(!opponent?b('watch','▶ CROWN TV'):'')+(opponent?b('nextLegend',tr('Next opponent','Siguiente rival')):''));
   return;
  }
  if(g.flight){d.runs++;book.store(tape,mode)}
  book.save();
  if(!g.flight)return page('07.0','<h2>'+tr('TIME UP','SE ACABÓ')+'</h2>'+b('again',tr('Try again','Reintentar'),'mint'));
  result(true);
 }
 function result(fresh=false){
  if(entry){
   page('CROWN TV','<small>'+esc(entry.day)+'</small><h2>'+esc(entry.who.n)+' · '+entry.score.join(' : ')+'</h2>'+
    (entry.cuts.length?b('watch','▶ '+tr('Match highlights','Resumen'),'mint')+videoBtn():'')+
    (entry.error?b('myIQ','BASKETBALL IQ'):'')+b('tv','‹ LEGENDS'));
   return;
  }
  const g=new P.Possession(tape).advance(1000),made=g.flight?.ok;
  const head=g.score[0]>6?tr('WIN','VICTORIA'):made?tr('TIE','EMPATE'):tr('MISS','FALLO');
  const stats=made?d.results[P.encode('g',tape)]:null;
  const token=page('CROWN TV','<div class="s43box"><small>'+esc(tape.title)+'</small><h2>'+head+' &nbsp; '+g.score.join(' : ')+'</h2><p>'+esc(tape.team.map(v=>v.n+' #'+v.av[5]).join(' → '))+'</p></div>'+
   (fresh?b('again',tr('Play again','Otra vez'),'mint'):'')+
   '<div class="s43pair">'+b('watch','▶ REPLAY')+videoBtn()+'</div>'+b('shareplay',tr('Share playable clip','Compartir jugada'))+
   (made?'<div class="s43box"><strong>BREAK MY GHOST</strong>'+b('challenge',tr('Challenge a friend','Retar a alguien'),'mint')+
    b('guard',tr('Defend this move','Defender la jugada'))+
    '<small>'+tr('Local stops','Defensas locales')+' · '+(stats||[0,0]).join(' / ')+'</small><small id="stats43"></small></div>':'')+
   b('tv','‹ LEGENDS'));
  if(made&&CourtStore.id)CourtStore.request('stats43',{link:P.encode('g',tape)}).then(v=>{
   if(current(token)&&v.tries)$('stats43').textContent=tr('Online stops','Defensas online')+' · '+v.stops+'/'+v.tries+'  '+(v.best?'★ '+v.best:'');
  }).catch(()=>{});
 }
 function videoBtn(){return StudioFilm({$,tr}).supported()?b('film',tr('Save 9:16','Guardar 9:16')):''}
 function gallery(){
  const row=(s,i)=>{const t=P.decode(s.code).tape;return b('slot'+i,esc(t.title)+' <small>'+esc(s.day)+' · '+t.team.length+' / 3</small>','row')};
  const match=(m,i)=>b('match'+i,'#'+(m.round+1)+' · '+esc(m.who.n)+' '+m.score.join(' : ')+' <small>'+esc(m.day)+'</small>','row');
  page('CROWN TV','<div class="s43box"><strong>LEGENDS</strong><p>★ '+p.wins+' '+tr('wins','victorias')+' · '+p.cups+' '+tr('cups','copas')+' · '+d.stops+' '+tr('stops','defensas')+'</p>'+
   b('tourney',tr('Face my past self','Contra mi yo anterior'))+'</div>'+
   d.legend.map((v,i)=>b('legend'+i,'★ '+esc(v.who.n)+' · '+esc(v.day))).join('')+
   '<small>'+tr('Last 32 plays · this device','Últimas 32 jugadas · dispositivo')+'</small>'+
   (d.slots.map(row).join('')||b('solo',tr('Record my first play','Grabar mi primera jugada'),'mint'))+
   '<small>'+tr('Career · last 24 games','Carrera · últimos 24 partidos')+'</small>'+d.history.map(match).join(''));
 }
 function ghosts(){
  page('BREAK MY GHOST',defenseHelp()+b('author',tr('Create my play','Crear jugada'),'mint')+
   b('example',tr('Defend against King','Defender a King'))+b('tourney',tr('Defend against myself','Defenderme a mí mismo')));
 }
 function example(){
  const v=own('Crown Shift');
  v.team=[P.player('King',[3,1,1,0,1,23],[2,3,2,2])];v.log=[[80,'fake'],[211,'R'],[392,'shot']];
  launch('guard',v);
 }
 function tournament(next){
  const eligible=d.legend.map(x=>x.move).concat(d.slots.map(s=>s.code)).filter(Boolean);
  if(!next)opponent={plays:[...new Set(eligible)].map(s=>P.decode(s)?.tape).filter(t=>t&&new P.Possession(t).advance(1000).flight?.ok).reverse().slice(0,5),index:0,start:d.stops};
  if(!opponent.plays.length){opponent=null;return page('LEGENDS','<p>'+tr('Score once to save an opponent.','Anota para guardar un rival.')+'</p>'+b('solo',tr('Play','Jugar'),'mint'))}
  if(opponent.index===opponent.plays.length){
   const line=(d.stops-opponent.start)+' / '+opponent.index;
   opponent=null;return page('LEGENDS','<h2>'+line+'</h2>'+b('tv','CROWN TV'));
  }
  launch('guard',opponent.plays[opponent.index++]);
 }
 function beginSeries(v){
  series={court:v,score:[0,0],turn:0,log:[]};
  nextTurn();
 }
 function nextTurn(){
  const v=series.court;
  if(series.turn%2===0){
   launch('king',{...v,team:[book.self()],king:book.king(),log:[]});
  }else{
   const i=Math.floor(series.turn/2),dir=d.scout.at(-1)===1?'R':'L';
   const plan=i%3===0?[[83,dir],[264,'shot']]:i%3===1?[[75,'fake'],[211,'shot']]:[[112,'pick'],[180,'lob']];
   const king=P.player('King',[3,1,1,0,1,23],[2,3,2,i%3]);
   launch('guard',{...v,team:[king],king:0,log:plan});
  }
 }
 function roundOver(out){
  const rival=out.mode==='guard',hit=rival?!out.defense.win:out.g.flight?.ok;
  const n=hit?(rival?new P.Possession(tape).advance(980).flight?.points:out.g.flight.points)||1:0;
  series.score[+rival]+=n;
  series.log.push({n,rival});series.turn++;
  if(!rival&&out.g.flight){d.runs++;book.store(tape,'king')}
  if(rival&&out.defense.win)d.stops++;
  const [a,z]=series.score,finish=rival&&(a!==z&&series.turn>=6||series.turn>=10);
  if(finish){
   if(a>z)d.wins++;else if(a<z)d.losses++;
   d.series.unshift({score:[a,z],day:book.day(),court:series.court.title,log:series.log});d.series=d.series.slice(0,20);
  }
  book.save();
  const msg=finish?(a>z?tr('YOU WIN','GANASTE'):a<z?tr('KING WINS','GANA KING'):tr('DRAW','EMPATE')):rival?tr('Your attack','Tu ataque'):tr('Defend against King','Defiende a King');
  page('GHOST RIVAL','<div class="s43box"><small>'+esc(series.court.title)+' / '+tr('Round ','Ronda ')+Math.ceil(series.turn/2)+'</small><h2>'+esc(S.name)+' '+a+' : '+z+' KING</h2><strong>'+msg+'</strong><p>'+series.log.map(x=>(x.rival?'K':'CTC')+' +'+x.n).join(' · ')+'</p></div>'+
   (finish?b('rematch43',tr('New match','Otra partida'),'mint'):(!rival?defenseHelp():'')+b('next43',tr('Continue','Continuar'),'mint'))+b('home',tr('Back','Volver')));
 }
 function rival(){
  const n=book.king();
  page('GHOST RIVAL','<div class="s43hero">'+hero+'<small>01 / 01</small><h2>KING</h2><b>'+d.wins+' : '+d.losses+'</b></div>'+
   '<p>'+tr(['Show me your first move.','Going left again? I’m already there.','I know your right hand.','I’ll crowd your jumper. Find a new angle.'],
    ['Enséñame tu primer gesto.','¿Otra vez a la izquierda? Ya estoy ahí.','Conozco tu derecha.','Voy a cerrar tu tiro. Busca otro ángulo.'])[n]+'</p>'+
   '<small>'+tr('King reads your last 12 drives and shots. Alternate attack and defense for three rounds. Ties add up to two more.','King lee tus últimas 12 entradas y tiros. Alterna ataque y defensa durante tres rondas. Hasta dos extras en caso de empate.')+'</small>'+
   b('king',tr('Take on King','Retar a King'),'mint')+b('example',tr('Defend','Defender'))+d.series.slice(0,6).map(v=>'<div class="s43line"><small>'+esc(v.day)+' · '+esc(v.court)+'</small><strong>'+v.score.join(' : ')+'</strong></div>').join(''));
 }
 function build(){
  const names=tr(['Driveway','Block','Park','Night court','Gym','Academy','Arena'],['Entrada','Barrio','Parque','Pista nocturna','Gimnasio','Academia','Estadio']);
  const lv=book.level(),n=d.court[0],colors=P.paint[d.court[1]];
  page('MY COURT','<div class="s43blueprint" style="--floor:'+colors[1]+';--stripe:'+colors[0]+'"><strong>'+esc(d.tag||safe(S.name))+'</strong></div>'+
   '<strong>'+names[n]+' · '+(n+1)+' / 7</strong><div class="s43levels">'+names.map((name,i)=>b('level'+i,(i+1)+'',i===n?'mint':'',i>lv)).join('')+'</div>'+
   '<small>'+book.xp()+' XP · '+(lv<6?names[lv+1]+' / '+book.thresholds[lv+1]+' XP':tr('All courts unlocked','Todas desbloqueadas'))+'</small>'+
   '<p>'+tr('Earn XP from plays, practice, camera sets, IQ and wins.','Gana XP con jugadas, entrenos, cámara, decisiones y victorias.')+'</p>'+
   '<label>'+tr('Floor lettering','Texto de la cancha')+'<input id="tag43" value="'+esc(d.tag||safe(S.name))+'" maxlength="16"></label>'+
   '<div class="s43pair">'+b('color',tr('Color','Color')+' · '+(d.court[1]+1))+b('pattern',tr('Pattern','Diseño')+' · '+(d.court[2]+1))+'</div>'+
   b('light',tr(['Daylight','Sunset','Moonlight','Club violet'],['Día','Atardecer','Noche','Violeta del club'])[d.court[3]])+
   '<div class="s43pair">'+b('rimStyle',tr('Rim','Aro')+' · '+tr(['Orange','Gold','Ice'],['Naranja','Oro','Hielo'])[d.gear[0]])+
   b('stands',tr('Fans','Grada')+' · '+(d.gear[1]+1))+
   b('track',['Trap','Reggaeton','Funk'][d.gear[2]])+b('music',tr('Music','Música')+' · '+(Beat.music?'ON':'OFF'))+'</div>'+
   '<div class="s43pair">'+b('solo',tr('Play here','Jugar aquí'),'mint')+b('visit',tr('Invite a friend','Invitar'))+'</div>'+b('king',tr('Home game · King','Partido local · King')));
 }
 function openCode(){
  const s=$('code43').value.trim(),r=P.decode(s.slice(s.indexOf('#')));
  if(!r)return note(tr('Invalid play code','Código no válido'));
  open(r);
 }
 async function action(k){
  if($('tag43')){d.tag=safe($('tag43').value);book.save()}
  if(k.startsWith('move'))return court.move(k.slice(4));
  if(k==='pause'||k==='catch43')return court.move(k);
  if(k==='exit')close();
  else if(k==='home'||k==='dismiss'){if(k==='dismiss'){d.tip=false;book.save()}opponent=null;home()}
  else if(k==='gym'){close();go('gym')}
  else if(k==='relay'||k==='author')create(k);
  else if(k==='begin43'){const v=own(safe($('name43').value));v.team[0].n=alias();launch(mode,v)}
  else if(k==='accept')accept();
  else if(k==='receive43')open(P.decode(link));
  else if(k==='openCode')openCode();
  else if(k==='paste')page('PASS IT ON','<textarea id="code43" rows="4" placeholder="#gc43-…"></textarea>'+b('openCode',tr('Open play','Abrir jugada'),'mint'));
  else if(k==='solo')launch('solo',own());
  else if(k==='ghost')ghosts();
  else if(k==='example')example();
  else if(k==='again')launch(mode,JSON.parse(original));
  else if(k==='rival')rival();
  else if(k==='king')beginSeries(own());
  else if(k==='next43')nextTurn();
  else if(k==='rematch43')beginSeries(series.court);
  else if(k==='music'){Beat.music=!Beat.music;build()}
  else if(['rimStyle','stands','track'].includes(k)){
   const i=['rimStyle','stands','track'].indexOf(k);d.gear[i]=(d.gear[i]+1)%3;book.save();build();
  }
  else if(k==='guard'){opponent=null;launch('guard',tape)}
  else if(k==='watch'||k==='film')screening(tape,entry,k==='film');
  else if(k==='result')result();
  else if(k==='challenge'||k==='shareplay')share(k==='challenge'?'g':'c',tape);
  else if(k==='copy43'||k==='share43'){
   const field=$('url43');const token=rev;
   try{
    if(k==='share43')await navigator.share({title:'Court to Crown',text:field.value});
    else{await navigator.clipboard.writeText(field.value);if(current(token))note(tr('Copied','Copiado'))}
   }catch(e){if(current(token)&&e.name!=='AbortError'){field.select();note(tr('Select and copy the code','Selecciona y copia el código'))}}
  }else if(k==='tv')gallery();
  else if(k==='tourney'||k==='nextLegend')tournament(k==='nextLegend');
  else if(k.startsWith('slot')){entry=null;tape=P.decode(d.slots[+k.slice(4)].code).tape;result()}
  else if(k.startsWith('match')||k.startsWith('legend')){entry=k.startsWith('match')?d.history[+k.slice(5)]:d.legend[+k.slice(6)];tape=null;result()}
  else if(k==='myIQ')iq('brain',entry.error);
  else if(k==='court')build();
  else if(k==='visit')share('v',own());
  else if(k.startsWith('level')){d.court[0]=+k.at(-1);book.save();build()}
  else if(['color','pattern','light'].includes(k)){
   const i=['','color','pattern','light'].indexOf(k);
   d.court[i]=(d.court[i]+1)%(i===1||i===3&&d.clubLight?4:3);book.save();build();
  }else if(!training.action(k)&&!iq(k))club(k);
 }
 dlg.addEventListener('click',e=>{
  const btn=e.target.closest('button[data-lab]');
  if(btn&&!btn.disabled)action(btn.dataset.lab);
 });
 dlg.addEventListener('keydown',e=>{
  if(!dlg.classList.contains('inplay')||e.metaKey||e.ctrlKey||e.altKey||e.repeat)return;
  const k={ArrowLeft:'L',KeyA:'L',ArrowRight:'R',KeyD:'R',KeyF:'fake',KeyP:'pass',KeyS:'pick',KeyE:'lob',Space:screen==='BREAK MY GHOST'?'block':'shot'}[e.code];
  if(k&&$('freeze43')?.hidden){e.preventDefault();court.move(k)}
 });
 dlg.oncancel=e=>{e.preventDefault();if(screen==='AFTER HOURS')close();else home()};
 function suspend(){if(!dlg.open)return;last=0;if($('dna43')||$('rim43')||dlg.classList.contains('inplay')&&screen==='CROWN TV')home()}
 document.addEventListener('visibilitychange',()=>{last=0;if(document.hidden)suspend()});
 addEventListener('pagehide',suspend);
 function frame(t){const dt=last?Math.min(.1,(t-last)/1000):0;last=t;render?.(dt)}
 return {get active(){return dlg.open},card,open,frame,archive:book.archive,before:book.before,after:book.after};
};
