window.WorldRun=({$,S,show,now,fill,esc,calm,profileUI,position,lost,resize,face=()=>null})=>{
 const T=Tour,key='ghostcourt.world1',tr=(a,b)=>S.lang==='es'?b:a;
 const rimUI=RimUI($,tr,(...args)=>button(...args));
 const broadcast=CourtPresentation($,tr,calm);
 let profile,snapshot=null;
 try{snapshot=CourtStore.getItem(key);profile=T.load(JSON.parse(snapshot))}catch{profile=T.load()}
 const p=profile;World.look(p.legend.look);
 let circuit=null,game=null,tab=CourtCrew.invite?'crew':'tour',last=0,activeUntil=0,paused=false,oldTime=0,notice='',selected=-1,fromTour=false,music=0,step=0,clockSave=0;
 const stage=()=>Math.min(T.total-1,p.round),venue=i=>Weather.outdoor(i)?0:Math.min(4,Journey.chapter(i));
 const dialog=$('worldDialog');
 let stale=false;
 function ask(message,label,ok,required=false){
  if(dialog.open)dialog.close();
  $('worldQuestion').textContent=message;
  $('worldAccept').textContent=label;
  $('worldCancel').hidden=required;
  $('worldCancel').textContent=tr('Keep season','Conservar temporada');
  dialog.oncancel=e=>{if(required)e.preventDefault()};
  $('worldCancel').onclick=()=>dialog.close();
  $('worldAccept').onclick=()=>{dialog.close();ok()};
  dialog.showModal();
 }
 function current(){
  if(stale)return false;
  try{if(CourtStore.getItem(key)===snapshot)return true}catch{return true}
  stale=true;window.Workout?.close();paused=true;activeUntil=0;
  ask(tr('Progress changed in another tab. Reload to continue from the latest save.','El progreso cambió en otra pestaña. Recarga para seguir desde el último guardado.'),tr('Reload','Recargar'),()=>location.reload(),true);
  return false;
 }
 addEventListener('storage',e=>{if(e.key===key||e.key===null)current()});
 const save=()=>{if(!current())return false;try{
   const data=JSON.stringify(p);if(snapshot!==data){CourtStore.setItem(key,data);snapshot=data}
  }catch{$('storage').hidden=false}return true};
 const day=()=>{const d=T.dateId();if(d!==p.day){T.calendar(p,d);save()}};
 const num=n=>String(n).padStart(2,'0'),time=n=>Math.floor(n/60)+':'+num(Math.floor(n%60)),daily=()=>p.active>=600?'✓ '+time(p.active):time(p.active)+' / 10:00';
 const name=i=>tr(['The Block','City League','National Cup','Continental Tour','World Tour','Immortality'],['El barrio','Liga local','Copa nacional','Gira continental','Gira mundial','Inmortalidad'])[i];
 const story=i=>tr(['Jay runs point. Malik guards the rim. Make the city league.','King laughed at our team. Beat Academy for a sponsor.','Five wins for a ticket to Europe. Keep the locker room together.','Six cities. Six courts. Earn a spot on the World Tour.','Tokyo, New York, Dubai and Manila. Stay together through the noise.','Five games to gold. King is waiting in the final.'],['Jay dirige. Malik protege el aro. Llega a la liga local.','King se burló de nosotros. Vence a Academy y consigue un patrocinador.','Cinco victorias para llegar a Europa. Mantén unido al equipo.','Seis ciudades. Seis pistas. Gana una plaza mundial.','Tokio, Nueva York, Dubái y Manila. Unidos ante la presión.','Cinco partidos para el oro. King espera en la final.'])[i];
 const title=i=>{
  const c=Journey.chapter(i),start=Journey.starts[c];
  return i>=27?tr(['Quarterfinal','Semifinal','World final'],['Cuartos','Semifinal','Final mundial'])[i-27]:tr('Game ','Partido ')+(i-start+1)+' / '+(Journey.starts[c+1]-start);
 };
 const sky=i=>Weather.outdoor(i)?Weather.at(i,p.legend.rec[9]):'clear';
 const court=(i,training=false,open=false)=>{World.venue(training?0:venue(i),S.lang,training?'':(i>=27?title(i):name(Journey.chapter(i))).toUpperCase(),training,training?-1:i);if(open&&!training)World.weather(sky(i))};
 // Where the hidden courts are: kind of place, paint, floor, sky, rim, side
 const LAIR=[[1,1,1,3,1,0],[4,0,0,0,0,0],[2,2,2,2,2,0],[3,3,2,2,2,0]];
 const hideout=k=>{const x=Legend.secrets[k],d=LAIR[k];World.venue([0,0,0,0,1,2,4][d[0]],S.lang,tr(...x.name).toUpperCase(),false,-1,d);World.weather(x.weather)};
 const drills=()=>tr(['Crossover','Passing lanes','Spot shooting','On-ball defense'],['Cambio de mano','Líneas de pase','Tiro por zonas','Defensa al balón']);
 const tips=()=>tr(['Swipe ← → or tap on gold. Swipe ↓ for a dribble between the legs.','Tap an open teammate or swipe left or right.','Hold to build power. Release in green.','Slide to the arrow, then contest in the gold zone.'],['Desliza ← → o pulsa en dorado. Desliza ↓ para botar entre las piernas.','Toca al jugador libre o desliza a cada lado.','Mantén pulsado y suelta en verde.','Muévete hacia la flecha y salta en la zona dorada.']);
 const coin=()=>'<b class="cash">◈ '+p.coins+'</b>';
 const button=(a,v,cls='',off=false)=>'<button data-do="'+a+'" class="'+cls+'" '+(off?'disabled':'')+'>'+v+'</button>';
 const journal=Journal({p,tr,button,esc,S});
 const reviewUI=ReviewUI({tr,button,drills});
 const line=(i,mark)=>'<div class="rival3"><strong>'+num(i+1)+'</strong><span>'+(i===p.round?Journey.opponent(p,i):T.clubs[i])+'<small>'+(p.journey.via[i]?tr('Play-in ✓ · ','Repesca ✓ · '):'')+Destinations.at(i,S.lang).label+'</small><small>'+careerCourts[i][0]+' · '+title(i)+'</small></span><b>'+mark+'</b></div>';
 const dailyBlock=()=>'<div class="routine"><div><b>'+tr('Daily practice','Entreno diario')+'</b><span>'+daily()+'</span></div><i><em style="width:'+Math.min(100,p.active/6)+'%"></em></i><small>'+tr('Streak · ','Racha · ')+p.streak+(p.streak===1?tr(' day',' día'):tr(' days',' días'))+' &nbsp; / &nbsp; '+tr('Form ','Forma ')+(T.form(p)*100).toFixed(2)+'%</small></div>';
 const champ=()=>tr('World champions','Campeones del mundo');
 const rules=()=>'<details><summary>'+tr('Rules & daily form','Reglas y forma diaria')+'</summary><p>'+tr('One hoop, two teams of three. A basket inside the arc is 1 point, outside it 2. You choose if you play to 11, 15 or 21. When time runs out, the leader wins. Tied? The first team to score 2 more wins. You have 12 seconds to shoot. After a rebound in defence, take the ball out past the arc. No fouls and no free throws.','Una canasta, dos tríos. Dentro del arco vale 1 punto y fuera 2. Tú eliges si se juega a 11, 15 o 21. Al acabar el tiempo gana quien va por delante. ¿Empate? Gana quien sume 2 más primero. Tienes 12 segundos para tirar. Tras un rebote en defensa, saca el balón del arco. Sin faltas ni tiros libres.')+'</p><p>'+tr('Keyboard: W A S D to move, Space to shoot or jump, F for a move, E to pass or steal, Q for a screen, R for Takeover.','Teclado: W A S D para moverte, espacio para tirar o saltar, F para un regate, E para pasar o robar, Q para un bloqueo, R para el Takeover.')+'</p><p>'+tr('Starting the day after your first win, play 10 active minutes daily. Each missed day permanently reduces form by 0.25 percentage points. At 97% form, timing windows are 3% narrower.','Desde el día siguiente a tu primera victoria, juega 10 minutos activos al día. Cada día perdido resta 0,25 puntos porcentuales de forma permanentemente. Al 97 % de forma, el margen de tiempo se reduce un 3 %.')+'</p></details>';
 const teams=['Comets','Waves'];
 const bench=$('bench21');
 const roles=()=>tr(['Playmaker','Shooter','Rebounder','Stopper'],['Base','Tirador','Pívot','Defensor']);
 const captainName=()=>tr('Coach exhibition','Exhibición táctica');
 const matchLabel=()=>tr('Exhibition','Exhibición');
 const courtIcon='<svg viewBox="0 0 58 44" width="52" height="40" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="1" y="1" width="56" height="42" rx="4"/><path d="M7 1v6a22 22 0 0 0 44 0V1M20 1v15h18V1M23 16a6 6 0 1 0 12 0"/><circle cx="29" cy="7" r="3"/><g fill="#ffd065" stroke="#101c2f"><circle cx="14" cy="21" r="4"/><circle cx="41" cy="14" r="4"/><circle cx="27" cy="33" r="4"/></g></svg>';
 const captainCTA=()=>button('captain',courtIcon+'<span>'+captainName()+'<small>'+tr('Watch 3×3 · Tactics & subs','Ver 3×3 · Táctica y cambios')+'</small></span><b>▶</b>','captainCTA',lost());
 function showBench(){
  const g=game;
  if(!g?.exhibition||paused||stale||g.done)return;
  paused=true;
  const row=k=>{
   const a=g.at(0,k),energy=Math.round(a.energy);
   return '<b>'+num(a.no)+'</b><span>'+esc(a.name)+'<small>'+roles()[a.role]+'</small></span><span>'+a.pts+' PTS<small>'+a.ast+' AST · '+a.reb+' REB</small></span><span>'+energy+'%<i><em style="width:'+energy+'%;background:'+(energy<40?'#ff8b60':'#62e3be')+'"></em></i></span>';
  };
  bench.innerHTML='<header><h2 id="benchTitle">Comets</h2><button autofocus data-dismiss aria-label="'+tr('Close','Cerrar')+'">×</button></header>'+
   '<h3>'+tr('Coming in','Entra')+'</h3><div class="line21">'+row(3)+'</div>'+
   '<h3>'+tr('Choose who sits out','Elige quién sale')+'<span>'+tr('Energy','Energía')+'</span></h3>'+
   [0,1,2].map(k=>'<button class="line21" data-sub="'+k+'" aria-pressed="'+(k===g.next)+'">'+row(k)+'</button>').join('')+
   '<p>'+tr('Changes take effect at the next dead ball. Resting on the bench restores energy.','El cambio se hará con el próximo balón muerto. En el banquillo se recupera energía.')+'</p>'+
   (g.next!==null?'<button data-sub="'+g.next+'">'+tr('Cancel change','Cancelar cambio')+'</button>':'');
  bench.showModal();
 }
 function closeBench(){
  bench.close();
  if(!current()||lost()||document.hidden||$('run').hidden)return;
  paused=false;last=music=now();drawUI();
 }
 bench.oncancel=e=>{e.preventDefault();closeBench()};
 bench.onclick=e=>{
  const b=e.target.closest('button');
  if(!b)return;
  if(b.hasAttribute('data-sub'))game.request(+b.dataset.sub);
  closeBench();
 };
 $('captain21').onclick=e=>{
  const b=e.target.closest('button');
  if(!b||paused||!game?.exhibition||game.done)return;
  if(b.id==='swap21'){showBench();return}
  if(b.id==='pace21')game.speed=game.speed===1?2:game.speed===2?3:1;
  else if(b.hasAttribute('data-plan'))game.call(+b.dataset.plan);
  drawUI();
 };
 function captainUI(g,set){
  const n=g.notice,active=n&&g.noticeUntil>g.elapsed;
  const plan=tr(['Balanced','Drive','Two-point'],['Equilibrio','Penetrar','De dos']);
  const handler=g.phase==='clear'&&g.time<.69?g.at(g.attack,1):g.owner;
  const phase={tip:tr('Loose ball','Balón suelto'),check:tr('Check ball','Saque'),air:g.range===2?tr('Two-point shot','Tiro de dos'):tr('Inside shot','Tiro de uno'),drive:tr('Drive','Penetración'),pass:tr('Pass','Pase'),clear:tr('Clear the arc','Salir del arco'),board:tr('Putback','Palmeo'),live:tr('On the ball','Con balón')};
  let copy='#'+handler.no+' '+handler.name+' · '+(phase[g.phase]||tr('Turnover','Pérdida'));
  if(g.phase==='tip')copy=phase.tip;
  if(active){
   const d=n.data;
   if(n.kind==='made'||n.kind==='miss')copy=d.player.name+' · '+(n.kind==='made'?'+'+d.pts+'  /  '+d.player.pts+' PTS':tr('Missed shot','Tiro fallado'));
   else if(n.kind==='change')copy=teams[d.side]+' · '+g.people[d.out].name+' → '+g.people[d.into].name;
   else if(n.kind==='out')copy=tr('Out of bounds','Fuera de banda');
   else if(n.kind==='steal')copy=d.name+' · '+tr('Lost ball','Pérdida');
   else if(feedback[n.kind])copy=(d?d.name+' · ':'')+tr(...feedback[n.kind]);
  }
  set('us3',teams[0]);set('them3',teams[1]);set('home3',g.score[0]);set('away3',g.score[1]);
  set('time3',g.ot?'OT':time(Math.ceil(g.clock)));set('count3',Math.ceil(g.sc));
  set('play3',teams[g.attack]);set('feed3',copy);set('daily3','3×3');
  $('hud3').classList.toggle('def',!!g.attack);
  lens.classList.toggle('flight',g.phase==='air');
  const id=[g.tactic,g.speed,g.next,...g.order[0],g.action?.style,g.attack].join();
  if(selected===id)return;
  selected=id;
  for(let i=0;i<3;i++){
   const el=$('plan'+i);
   el.lastElementChild.textContent=plan[i];el.setAttribute('aria-pressed',String(i===g.tactic));
  }
  set('plan21',g.attack||g.action&&g.action.style!==g.tactic?tr('Next attack','Próximo ataque'):tr('Attack','Ataque'));
  set('pace21',g.speed+'×');
  $('pace21').setAttribute('aria-label',tr('Speed ','Velocidad ')+g.speed+'×');
  set('swap21',g.next===null?tr('⇄  Substitutions','⇄  Cambios'):'#'+g.at(0,g.next).no+' → #'+g.at(0,3).no+' · '+tr('Next stop','Al parar'));
  $('swap21').classList.toggle('queued',g.next!==null);
 }
 function captainRecap(g){
  const stats=(team,i)=>{
   const r=g.stats[i];
   return '<div class="box21"><header><b>'+team+' · '+g.score[i]+'</b><span>2PT '+r.two+'/'+r.long+' &nbsp; '+tr('Best run','Mejor racha')+' '+g.bestRun[i]+'–0</span></header>'+
    '<table><tr><th>'+tr('Player','Jugador')+'</th><th>PTS</th><th>FG</th><th>AST</th><th>REB</th><th>TO</th></tr>'+
    g.people.slice(i*4,i*4+4).map(a=>'<tr><td>'+esc(a.name)+'</td>'+(a.seconds?'<td>'+a.pts+'</td><td>'+a.made+'/'+a.fg+'</td><td>'+a.ast+'</td><td>'+a.reb+'</td><td>'+a.to+'</td>':'<td colspan="5">'+tr('Did not play','Sin jugar')+'</td>')+'</tr>').join('')+'</table></div>';
  };
  $('artLabel').textContent=matchLabel().toUpperCase()+'  /  3×3';
  $('recap').innerHTML='<div class="seasonHead"><h2>'+teams[+(g.score[1]>g.score[0])]+tr(' win',' ganan')+'</h2><h2>'+g.score.join(' : ')+(g.ot?' OT':'')+'</h2></div>'+
   teams.map(stats).join('')+'<p class="sub">'+tr('Exhibition only. No career rewards or daily minutes.','Exhibición sin premios ni minutos de entrenamiento.')+'</p><div class="pair">'+button('captain',tr('Rematch','Revancha'),'go')+button('tour',tr('Career','Carrera'))+'</div>';
 }
 function drivewayCard(){
  const level=T.homeLevel(p),session=Driveway.checkpoint(level);
  const title=tr('Driveway','Entrada'),label=tr('Level ','Nivel ')+level+' / '+T.homeMax;
  const subtitle=session?tr('Resume · Stage ','Continuar · Fase ')+(session.block+1)+' / 4':
    tr('Dribble & shoot · ','Bote y tiro · ')+Driveway.targetFor(level)+tr(' baskets per set',' canastas por serie');
  return button('driveway','<span class="homeCopy"><small>'+label+'</small>'+title+'<small>'+subtitle+'</small></span><b>↗</b>','homeCourt');
 }
 function driveway(manual){
  if(!current())return;
  day();
  Driveway.start({$,S,p,now,calm,manual,level:T.homeLevel(p),
   reward:level=>current()&&T.finishHome(p,level)&&save(),
   credit:dt=>{
    if(!current())return;
    day();T.add(p,p.day,dt);save();
   },
   onExit:()=>{if(!$('tour').hidden&&current())menu()}
  });
 }
 function realCard(){
  const done=T.physical.filter(([target],i)=>p.reps[i]>=target).length;
  return button('real','<span class="realIcon">'+Workout.icon(0)+'</span><span class="homeCopy"><small>'+tr('DAILY SETS','SERIES DIARIAS')+' · '+done+' / '+T.physical.length+'</small>'+tr('Real training','Entreno físico')+'<small>'+tr('Real ball · Squats · Push-ups','Balón · Sentadillas · Flexiones')+' + '+(T.physical.length-3)+'</small></span><b>↗</b>','realCard');
 }
 function real(){
  day();
  Workout.open({tr,p,T,day,menu,earn:(i,n,seconds)=>{
   if(!current())return null;
   const result=T.physicalRep(p,i,n,seconds);
   if(result&&save())return result;
   return null;
  },shop:()=>go('care')});
 }
 const band=Armband({p,S,tr,esc,button});
 let beforeBand;
 const online=CourtCrew.create({$,S,tr,esc,p,T,button,go,lost,menu,now,
  look:()=>({ex:S.ex,look:p.legend.look}),
  start(g){
   game=g;paused=false;circuit=null;last=now();selected=-1;close=false;
   $('pause3').hidden=true;$('pauseGame').textContent='×';$('pauseGame').setAttribute('aria-label',tr('Leave game','Salir'));
   songs.run(true);show('run');lensUI(true);
   World.venue(0,S.lang,'CTC   /   LIVE',false,2);World.lineup(S.av,2,g);live.start(g);drawUI();
  },
  stop(){World.bench();game=null;paused=false;$('pause3').hidden=true;go('crew')}
 });
 const house=Clubhouse({S,p,tr,esc,button,online,go});
 const studio=GhostStudio({$,S,tr,esc,p,go,resize,lost});
 const night=NightUI({p,S,tr,esc,button,current,lost,stage,begin,time});
 const rise=SpotlightUI({p,tr,esc,S,save,current,menu,go,begin,stage,lost});
 const daily49=DailyUI({p,S,tr,button,save});
 const leather=()=>World.setLeather(p.night.daily?.wear?'day':p.spotlight.ball);
 const cityCourt=n=>{const r=DailyCourt.plan(n).round;World.venue(venue(r),S.lang,Destinations.at(r,S.lang).city.toUpperCase(),false,r)};
 const breath=document.createElement('div');breath.id='breath49';$('stage').append(breath);
 const again=sel=>{menu();const el=sel&&$('tour').querySelector(sel);if(el){el.scrollIntoView({block:'nearest'});el.querySelector('button:not(:disabled)')?.focus({preventScroll:true})}};
 const say=text=>{if(text===undefined){const t=notice;notice='';return t?'<b class="gain23" role="status">'+esc(t)+'</b>':''}notice=text};
 const opponent=i=>T.clubs[i]||Journey.challengers[0];
 const ui=LegendUI({p,S,tr,esc,button,save,again,opponent,day:()=>T.dateId(),note:say,mine:c=>World.chip(c,p.legend.look.some(Boolean)?[...S.av,p.legend.look]:S.av,S.ex,face()),
  ask:(message,label,ok)=>{ask(message,label,ok);$('worldCancel').textContent=tr('Cancel','Cancelar')}});
 const songs=Playlist({p,S,tr,esc,save,again});
 const home=Home({p,S,tr,esc,T,button,lost,ui,parts:{
  stage,title,journal,night,band,chapter:name,weather:sky,notice:say,
  daily:()=>daily49.card(),practice:practiceList,real:()=>realList(),gear:gearList,road:roadList,music:()=>songs.page(),
  club:()=>profileUI.card(position(),p.club)+house.tag()+'<h3>'+tr('Contracts and captain','Contratos y capitán')+'</h3>'+rise.card()+rise.mission()+band.card()+journal.badge()+journal.phone(),
  options:()=>home.row('player','M12 4a4 4 0 1 0 .1 0M4 21q0-8 8-8t8 8',tr('Name, number, look','Nombre, dorsal, aspecto'),tr('Everything about your player','Todo sobre tu jugador'))+
   '<h3>'+tr('Match','Partido')+'</h3><div class="len51"><span>'+tr('Play to','Se juega a')+'</span>'+Legend.LENGTH.map((n,i)=>'<button data-do="l51-len-'+i+'" class="'+(p.legend.length===i?'on':'')+'" aria-pressed="'+(p.legend.length===i)+'">'+n+'</button>').join('')+'</div>'+live.options()+
   '<h3>'+tr('Help','Ayuda')+'</h3>'+controls()+rules()+home.row('old','M8 3a6 6 0 1 0 .1 0M16 9a6 6 0 1 1-.1 0',tr('Classic mode','Modo clásico'),tr('Shooting duels and the league','Duelos de tiro y la liga')),
  extras(g){
   let s=rise.report(g);const progress=Leadership.progress(p),delta=progress.points-beforeBand.points;
   if(progress.earned&&!beforeBand.earned)s+='<p>'+tr('Reed: “You earned the armband. Name your club.”','Reed: «Te ganaste el brazalete. Ponle nombre al club».')+'</p>'+band.card(true);
   const chips=[];
   if(g.sponsor)chips.push(tr('Sponsor bonus','Prima del patrocinador')+' +3 ◈');
   if(delta&&!progress.earned)chips.push('+'+delta+tr(' captain points',' puntos de capitán'));
   g.levels.forEach((lv,j)=>{if(T.level(p,j)>lv)chips.push(drills()[j]+' '+lv+' → '+T.level(p,j))});
   return s+(chips.length?'<div class="chips52">'+chips.map(c=>'<span>'+c+'</span>').join('')+'</div>':'');
  }
 }});
 const controls=()=>'<details><summary>'+tr('How to play a match','Cómo se juega un partido')+'</summary><p>'+tr('<b>Move</b> with the stick on the left. <b>Shoot</b>: hold the ball button, let go when the ring is green. <b>Pass</b> to a teammate or call a screen. A quick change of direction next to a defender can make them fall.','<b>Muévete</b> con el mando izquierdo. <b>Tira</b>: mantén el botón del balón y suelta en verde. <b>Pasa</b> o pide un bloqueo. Un cambio rápido junto al defensor puede tirarlo al suelo.')+'</p><p>'+tr('<b>Defence</b>: stay between your player and the rim, jump when they shoot, reach for the ball when it shows. Good plays fill Takeover: a short time when everything works.','<b>Defensa</b>: colócate entre tu rival y el aro, salta cuando tire y roba cuando enseñe el balón. Las buenas jugadas cargan el Takeover: un rato en el que todo sale.')+'</p></details>';
 const sessions62={free:'Free Shootaround',shoot:'Shooting Drill',finish:'Finishing Drill',handle:'Dribbling Drill',one:'1v1 Practice',pass:tr('Passing','Pases'),guard:tr('Defense','Defensa'),duel1:'1v1',duel3:'3v3'};
 function settle62(g){
  const l=p.legend,r=l.rivals62,won=g.score[0]>g.score[1],hits=g.tally.posters||0;
  const slot=(g.size===1?0:2)+Number(!won);
  r[slot]++;l.series62[4*g.round+slot]++;
  r[4]+=hits;if(l.auto62){r[5]+=hits;if(g.poster62)l.poster62=g.poster62}
  l.fans=Math.min(99999999,l.fans+(won?48:5)+g.score[0]*2+hits*36);
  l.unread=Math.min(24,l.unread+1);
 }
 function practiceList(){
  const effect=tr(['More time to cross','Better looks after a pass','More time to shoot','More time to contest'],['Más tiempo para cambiar','Mejores tiros tras pase','Más tiempo para tirar','Más tiempo para defender']);
  return Object.entries(sessions62).slice(0,5).map(([k,n])=>button('court62-'+k,n+' <small>'+({shoot:'5 × 2',finish:'6 × 1',handle:'10 × ↔',one:'11 PTS',free:'∞'})[k]+'</small>','drill3',lost())).join('')+ShotMap.picker(tr)+button('real','Real Training · ◉','alt32')+reviewUI.plan(p.focus)+dailyBlock()+
   button('circuit','<span>'+tr('10-minute circuit','Circuito de 10 min')+'</span><small>4 × 2:30</small>','go seasonCTA',lost())+
   (Journey.perks(p).extra?button('reed32',tr('Reed · 5 makes in 7 attempts','Reed · 5 canastas en 7 intentos')+'<small>'+tr('Tighter timing · +2 Finisher XP per make','Menos margen · +2 XP de Finisher por acierto')+'</small>','alt32'):'')+
   T.drill.map((d,j)=>{
    if(j===0||j===2)return '';const lv=T.level(p,j),need=Math.ceil((4*(lv+1)**2-p.skills[j])/T.trainingXP);
    const next=lv===10?tr('Max level','Nivel máximo'):need+(need===1?tr(' good rep to level up',' acierto para subir'):tr(' good reps to level up',' aciertos para subir'));
    return button(d,'<strong>0'+(j+1)+'</strong><span>'+drills()[j]+'<small>'+tips()[j]+'</small><small class="gain23">'+effect[j]+' · '+next+'</small></span><b>'+lv+'/10</b>','drill3',lost());
   }).join('')+
   '<details><summary>'+tr('How do credits work?','¿Cómo gano créditos?')+'</summary><p class="sub">'+tr('Practice without limits. Active play adds up across sessions. Menus, pauses and idle time do not count.','Entrena sin límite. El tiempo activo se acumula entre sesiones. Menús, pausas e inactividad no cuentan.')+'</p><p class="sub">'+tr('Earn 1 credit for 40 dribbles, 16 passes, 6 makes or 4 stops in practice. Complete 10 minutes for 20 credits. After your first win the daily goal starts the next day. Each missed day costs 0.25 percentage points of form permanently, up to 3.','Gana 1 crédito por 40 botes, 16 pases, 6 canastas o 4 defensas exitosas en el entreno. Diez minutos suman 20 créditos. La meta diaria empieza al día siguiente de tu primera victoria. Cada día perdido resta 0,25 puntos porcentuales de forma permanentemente, hasta 3.')+'</p></details>';
 }
 const realList=()=>'<p class="tip51">'+tr('Real moves in your room, counted by the camera or the phone in your hand. Pictures never leave this device.','Movimientos reales en tu habitación, contados por la cámara o el móvil. Las imágenes no salen de este dispositivo.')+'</p>'+realCard()+drivewayCard()+dailyBlock()+home.row('log','M5 4h14v17H5ZM9 2h6v4H9ZM8 11h8M8 15h6',tr('Log physical practice','Anotar entrenamiento físico'),tr('Trained without the phone? Write it down','¿Entrenaste sin el móvil? Apúntalo'));
 function gearList(){
  const items=tr(['Sports massage','Shooting coach','Team meal','Virtual shake'],['Masaje deportivo','Entrenador de tiro','Comida del equipo','Batido virtual']);
  const perks=tr(['More release time · 1 game per use','Permanent shooting upgrade · 5 levels','More time to contest · 1 game per use','More time to cross · 1 game per use'],['Más margen de tiro · 1 partido por uso','Mejora permanente de tiro · 5 niveles','Más margen para defender · 1 partido por uso','Más margen para cruzar · 1 partido por uso']);
  return say()+home.row('market44','M4 8h16l-1 13H5ZM8 8a4 4 0 0 1 8 0',tr('Gear shop','Tienda'),tr('Watches, chains, balls, trackers','Relojes, cadenas, balones, pulseras'))+
   '<h3>'+tr('Shoes','Zapatillas')+'<small>'+tr('Looks only','Solo estética')+'</small></h3><div class="shoes51">'+T.shoes.map(({color,price},k)=>{
    const owned=p.closet[k],equipped=p.kicks===k;
    return button('shoe'+k,'<i class="shoeIcon" style="color:'+(color||World.JERSEY[S.av[3]])+'">'+Workout.icon(5)+'</i><span>'+tr(['Team kit','Lagoon','Sunrise','Polar 05','Orbit 24','Volt 81'],['Equipo','Laguna','Amanecer','Polar 05','Orbit 24','Volt 81'])[k]+'</span><b>'+(equipped?tr('On feet','En uso'):owned?tr('Wear','Usar'):'◈ '+price)+'</b>',equipped?'on':'',equipped||!owned&&p.coins<price)
   }).join('')+'</div><h3>'+tr('Boosts','Mejoras')+'<small>'+tr('Game credits only','Solo créditos del juego')+'</small></h3>'+
   items.map((s,k)=>button('buy'+k,'<span>'+s+' · '+p.boosts[k]+'/'+[3,5,3,3][k]+'<small>'+perks[k]+'</small></span><b>◈ '+T.prices[k]+'</b>','drill3',p.coins<T.prices[k]||p.boosts[k]>=[3,5,3,3][k])).join('')+
   '<p class="sub">'+tr('Completed days · ','Días completos · ')+p.days+tr(' / Missed · ',' / Perdidos · ')+p.missed+'. '+tr('Upgrades never erase missed days.','Las mejoras no borran los días perdidos.')+'</p>';
 }
 function roadList(){
  const i=stage(),v=Journey.chapter(i);
  let html='<p>'+p.wins+' / '+p.played+tr(' games won · ',' victorias · ')+p.cups+' ★</p>'+Destinations.ticket(i,S.lang,careerCourts[i])+'<p class="sub">'+story(v)+'</p>';
  for(let j=0;j<6;j++){
   html+='<details '+(j===v?'open':'')+'><summary>0'+(j+1)+' &nbsp; '+name(j)+'</summary>';
   for(let k=Journey.starts[j];k<Journey.starts[j+1];k++)html+=button('replay'+k,line(k,k<p.round?'✓':k===p.round?'▶':'–'),'round3',k>p.round||lost());
   html+='</details>';
  }
  if(p.round>=27)html+='<h3>'+name(5)+'</h3><div class="scroll"><table>'+[27,28,29].map((k,j)=>{
   const r=p.bracket[j];return '<tr><td>'+title(k)+'</td><td>'+T.clubs[k]+'</td><td>'+(r?r[0]+' : '+r[1]:'·')+'</td></tr>'}).join('')+'</table></div>';
  return html+'<small>'+tr('Fictional tour and venues in real cities.','Gira y pistas ficticias en ciudades reales.')+'</small>';
 }
 function menu(){
  house.labels();day();leather();World.shoes(T.shoes[p.kicks].color);World.outfit(p.district);
  const i=stage(),win=p.round===T.total,live=tab==='crew',incoming=tab==='tour'&&Journey.pending(p)>=0,panel=$('panel'),top=panel.scrollTop;
  online.art(live);
  if(!live){
   $('tourArt').querySelector('strong').innerHTML=home.title(tab);
   $('artLabel').textContent=tab==='tour'?(win?'★ ':num(i+1)+' / 30   ·   ')+Destinations.at(i,S.lang).label.split(' · ')[0].toUpperCase():tr('LEVEL ','NIVEL ')+Legend.level(p.legend.xp)+'   /   '+S.name.toUpperCase();
  }
  $('tour').innerHTML=home.page(tab);
  CourtCoach.mount($('tour'),tab,tr,tab!=='band'&&tab!=='skills32'&&!incoming,incoming?tr('Pick one reply. The effect lasts for this season.','Elige una respuesta. Su efecto dura toda la temporada.'):null);
  if(live){World.venue(0,S.lang,'CTC   /   CREW',false,2);online.mount();return}
  profileUI.paint();ui.paint($('tour'));
  const badge=$('tour').querySelector('.player27'),trim=Spotlight.items[p.spotlight.trim][4];
  if(badge&&trim){badge.style.borderColor=trim;badge.style.boxShadow='inset 4px 0 '+trim}
  const found=p.legend.found.findIndex(Boolean);
  if(tab==='hidden51'&&found>=0)hideout(found);else court(i,tab==='gym'&&home.tab('gym')>0,true);
  panel.scrollTop=top;
 }
 // Keep the lens separate from the career save and from the match simulation.
 const viewKey='ghostcourt.camera',lens=$('lens3'),switcher=$('switch3'),map=$('map3'),pen=map.getContext('2d');
 let close=!matchMedia('(prefers-reduced-motion: reduce)').matches;
 try{const v=CourtStore.getItem(viewKey);if(v==='wide'||v==='close')close=v==='close'}catch{}
 function handlesUI(g){
  const h=g.handles,end=g.phase==='break';
  const inner=50*.065/g.window;
  $('zone3').style.setProperty('--from3',(50-inner)+'%');
  $('zone3').style.setProperty('--to3',(50+inner)+'%');
  const names={C:tr('Crossover','Cambio de mano'),I:tr('In & out','Finta de cambio'),L:tr('Between the legs','Entre las piernas')};
  const label=(m,d)=>m==='L'?names.L:d<0?'← '+names[m]:names[m]+' →';
  const text=(id,t)=>{$(id).textContent=t};
  text('swipe3',tr('Swipe or tap on gold','Desliza o pulsa en dorado'));
  text('series3',tr('Set ','Serie ')+String(h.set).padStart(2,'0'));
  text('next3',end?tr('Pace ','Ritmo ')+(h.level+1)+'/7':h.next?tr('Next  ','Luego  ')+label(h.next,h.nextSide):tr('Last move','Último cambio'));
  $('marks3').innerHTML=Array.from({length:8},(_,i)=>'<i class="'+(i===h.index?'now':['fail','hit','star'][h.marks[i]]||'')+'"></i>').join('');
  $('badge3').hidden=!end;
  if(end){
   text('grade3',h.score===8?tr('Flawless','Impecable'):h.score>=6?tr('Great set','Gran serie'):tr('Keep going','Sigue así'));
   text('total3',h.score+' / 8');
   text('guide3',tr('Next set','Siguiente serie'));
  }else text('guide3',label(h.move,g.side));
  $('dock3').classList.toggle('between3',end);
  const controls=[['crossL','←',tr('Left','Izquierda')],['shoot','↓',tr('Legs','Piernas')],['crossR','→',tr('Right','Derecha')]];
  $('keys3').innerHTML='<div>'+controls.map(([key,icon,name])=>'<button data-key="'+key+'" class="'+(!end&&key===h.key?'lit3':'')+'"><b>'+icon+'</b>'+name+'</button>').join('')+'</div>';
 }
 const live=MatchUI({$,S,tr,esc,calm:()=>calm,legend:()=>p.legend,save:()=>save(),pause:{get on(){return paused},awake(){activeUntil=now()+6500}}});
 const scenes=CourtCinema({$,S,tr,esc,calm:()=>calm,live});live.scenes=scenes;live.after=g=>!g.session&&current()&&scenes.after(g);
 const strip=document.createElement('div');strip.id='rack46';strip.hidden=true;strip.setAttribute('aria-hidden','true');
 $('run').append(strip);
 function lensUI(running){
  $('run').classList.toggle('labRun47',!!(running&&game.rimLab));
  $('track3').classList.remove('finish47');
  strip.hidden=!running||!(game.rack||game.daily);strip.classList.toggle('day49',!!(running&&game.daily));
  strip.dataset.n='';
  $('dock3').classList.remove('inZone3','hit31');
  $('count3').classList.remove('urgent31');
  lens.classList.remove('flight');
  const handles=running&&game.mode==='handle';
  swipe=null;
  $('stage').classList.toggle('gesture3',handles);
  $('stage').classList.toggle('swipe31',running&&!game.exhibition);
  $('handles3').hidden=!handles;
  $('run').classList.toggle('skills3',handles);
  $('dock3').classList.remove('between3');
  lens.hidden=!running||game.mode==='handle';
  map.hidden=lens.hidden||!close||game.mode==='shoot'||!!game.live;
  switcher.lastElementChild.textContent=close?tr('Zoom out','Alejar'):tr('Zoom in','Acercar');
  switcher.setAttribute('aria-label',close?tr('Show full court','Ver toda la pista'):tr('Follow the ball','Seguir el balón'));
 }
 switcher.onclick=e=>{
  if(paused||lens.hidden)return;
  if(e.detail)switcher.blur();
  close=!close;
  try{CourtStore.setItem(viewKey,close?'close':'wide')}catch{}
  lensUI(true);
 };
 function overhead(players,owner,target,ball){
  const c=pen;
  c.setTransform(2,0,0,2,108,23);c.clearRect(-54,-11.5,108,77);
  c.strokeStyle='#c9deff88';c.lineWidth=1;
  c.strokeRect(-21,-10,42,36);
  c.beginPath();c.ellipse(0,26,15.48,11.07,0,0,Math.PI);c.stroke();
  c.beginPath();c.ellipse(0,0,58.05,41.51,0,0,Math.PI);c.stroke();
  c.strokeStyle='#ffcb60';c.lineWidth=2;
  c.beginPath();c.moveTo(-7,-3);c.lineTo(7,-3);c.stroke();
  c.beginPath();c.arc(0,1,3,0,Math.PI*2);c.stroke();
  const dot=(x,y,r,fill,line,w)=>{
   c.beginPath();c.arc(x,y,r,0,Math.PI*2);
   if(fill){c.fillStyle=fill;c.fill()}
   if(line){c.lineWidth=w;c.strokeStyle=line;c.stroke()}
  };
  const paint=i=>{
   const pos=players[i].g.position,x=pos.x*8.6,y=pos.z*6.15;
   if(!game.exhibition&&!game.attack&&i===target&&game.phase==='live')dot(x,y,6,null,'#7effd3',1.8);
   dot(x,y,i===owner?4.6:3.6,i<3?'#7effd3':'#ff7848','#081427',1.3);
   if(i===owner)dot(x,y,5.6,null,'#ffcc39',1.4);
  };
  for(let j=0;j<6;j++)if(j!==owner&&(game.mode!=='pass'||j!==3))paint(j);
  paint(owner);
  dot(ball.x*8.6,ball.z*6.15,2.4,'#ffcc39','#1c1720',.7);
 }
 function screen(m){
  if(m!=='run'){songs.run(false);scenes.drop();live.stop();broadcast.reset();$('hud3').classList.remove('rack46')}
  if(m!=='run'){$('bucket28').hidden=true;breath.style.opacity=0}
  if(m!=='tour')online.art(false);
  lensUI(m==='run');
  const watching=!!(m==='run'&&game.exhibition);
  $('captain21').hidden=!watching;$('dock3').hidden=watching;
  $('run').classList.toggle('watch21',watching);
  $('tourArt').hidden=m!=='tour'&&m!=='recap';
  $('artLabel').textContent=(p.round===T.total?'★  ': '3×3  /  ')+tr('CHAPTER ','CAPÍTULO ')+num(Journey.chapter(stage())+1);
  if(m==='tour'){if(game?.exhibition)game=null;menu()}
  $('run').hidden=m!=='run';$('returnTour').textContent=tr('← 3×3 career','← Carrera 3×3');
  if(m==='recap'){
   if(game.rimLab||game.rack||game.daily){
    $('tourArt').querySelector('strong').innerHTML=game.daily?tr('DAILY<br><i>COURT</i>','PISTA<br><i>DEL DÍA</i>'):game.rimLab?'RIM<br><i>LAB</i>':tr('SHOT<br><i>RACE</i>','RETO DE<br><i>TIRO</i>');
    $('artLabel').textContent=tr('TRAINING   /   RESULTS','ENTRENO   /   RESULTADO');
   }
   recap();
  }
 }
 function go(to){tab=home.open(to);notice='';show('tour');$('panel').scrollTop=0}
 $('returnTour').onclick=()=>go('tour');
 function actions(e){
  const b=e.target.closest('[data-do]');if(!b||b.disabled)return;
  if(!current())return;const a=b.dataset.do;
  if(/^zone67-[0-5]$/.test(a))return begin('court62',stage(),{session:'shoot',zone67:Number(a.slice(-1))});
  if(a==='poster62'&&p.legend.poster62)return begin('court62',Math.min(stage(),p.legend.poster62[0]),{session:'poster'});
  if(a==='auto62'||a==='decline62'||a==='invite62'){
   if(a==='auto62')p.legend.auto62=!p.legend.auto62;
   else p.legend.decline62=a==='invite62'?0:stage()+1;
   save();menu();return
  }
  if(a.startsWith('court62-')&&Object.hasOwn(sessions62,a.slice(8)))return begin('court62',stage(),{session:a.slice(8)});
  if(a==='film46'||a==='night46')return night.open(a==='film46'?'film':'race');
  if(a==='rim47')return begin('shoot',stage(),{rim:true});
  if(a==='race46')return begin('shoot',stage(),{rack:true});
  if(a==='dailyPlay'||a==='dailyPractice')return begin('shoot',stage(),{daily:daily49.setup(a==='dailyPlay'?'run':'practice')});
  if(a==='dailyShare')return daily49.share($('recap').hidden?null:game,b);
  if(a==='dailyWear'){if(daily49.toggle()){leather();if($('recap').hidden)menu();else recap()}return}
  if(ui.act(a))return;
  if(b.dataset.opt!==undefined)return;
  if(songs.act(a))return;
  if(a.startsWith('secret51-'))return begin('match',Math.min(29,p.round),{secret:+a.slice(9)+1});
  if(a==='plus51')return ask(tr('Start again from the block against stronger clubs? Your player, team, skills, trophies and credits stay. You get 2 extra skill points.','¿Empezar de nuevo contra clubes más fuertes? Conservas jugador, equipo, habilidades, trofeos y créditos. Ganas 2 puntos de habilidad.'),tr('Start New Game+','Empezar partida+'),()=>{if(current()&&Legend.plus(p)){save();go('tour')}});
  if(a==='daily51'){go('gym-0');$('tour').querySelector('.daily49')?.scrollIntoView({block:'nearest'});return}
  if(a==='press45')return rise.open(2);
  if(a==='rise44'||a==='market44')return rise.open(a==='market44'?1:0);
  if(a==='studio43')return studio.open();
  if(a==='house35'){house.open();return}
  if(a==='reed32'&&Journey.perks(p).extra){begin('shoot',stage(),{reed:true,i:2,round:stage(),target:5,limit:7});return}
  if(a==='skills32'){go('skills32');return}
  if(a.startsWith('pick32-')){
   if(Journey.choose(p,a.endsWith('auto')?-1:Number(a.slice(7)))){save();menu();$('panel').scrollTop=0}
   return;
  }
  if(a.startsWith('choice32-')){
   const [,id,k]=a.split('-').map(Number);
   if(Journey.decide(p,id,k)){
    const row=Journey.events[id][k+5];notice='✓ '+tr(row[0],row[1]);save();menu();$('panel').scrollTop=0;
   }
   return;
  }
  if(a==='playin32'||a==='regular32'){
   if(Journey.alternate(p,a==='playin32')){save();go('tour')}
   return;
  }
  if(online.action(a))return;
  if(a==='save29'){
   const club=Leadership.name($('club29').value);
   if(!club||!Leadership.progress(p).earned){
    $('err29').textContent=tr('Use 3–16 characters with at least one letter. Start and end with a letter or digit.','Usa 3–16 caracteres con una letra como mínimo. Empieza y termina con letra o número.');return;
   }
   p.club=club;if(save())go('tour');return;
  }
  if(a==='friends29'){go('crew');online.action('friends29');return}
  if(a.startsWith('set29')){
   const i=Number(a.slice(-1)),goal=Leadership.series(p,i);
   if(goal)begin(T.drill[i],0,goal);
   return;
  }
  if(a==='player'||a==='log'){fromTour=true;fill();if(a==='player')profileUI.open();show(a==='player'?'edit':'train')}
  else if(a==='old'){fromTour=false;if($('duel').getAttribute('aria-pressed')==='true')show('home');else $('duel').click()}
  else if(a==='again')ask(tr('Start from the block? This resets the bracket and locks replays until you advance again. You keep trophies, skills and credits.','¿Volver al barrio? Se reinicia el cuadro y se bloquean las repeticiones hasta que avances. Conservas trofeos, habilidades y créditos.'),tr('Start season','Empezar'),()=>{
   if(!current())return;p.round=0;p.bracket=[];p.focus=null;Journey.reset(p);save();go('tour')
  });
  else if(a.startsWith('buy')){if(T.buy(p,Number(a.slice(3)))){save();notice=tr('Upgrade applied.','Mejora aplicada.');menu()}}
  else if(a.startsWith('shoe')){if(T.wear(p,Number(a.slice(4)))){save();notice=tr('Shoes equipped.','Zapatillas puestas.');menu()}}
  else if(a==='real')real();
  else if(a==='driveway')driveway(true);
  else if(a==='focus'&&p.focus)begin(T.drill[p.focus.i],p.focus.round,p.focus);
  else if(a==='backMatch'&&game?.setGoal)begin('match',game.setGoal.round);
  else if(a==='captain')begin(a,7);
  else if(a==='retry')begin(circuit?'circuit':game.mode,game.secret?Math.min(29,p.round):game.round,game.secret?{secret:game.secret}:undefined);
  else if(a==='match'||a==='circuit'||T.drill.includes(a))begin(a,stage());
  else if(a.startsWith('replay'))begin('match',Number(a.slice(6)));
  else go(a);
 }
 $('tour').onclick=$('recap').onclick=e=>{const o=e.target.closest('[data-opt]');if(o){live.option(o.dataset.opt);return again()}actions(e)};
 $('tour').onchange=e=>songs.change(e);
 /** a live match with your own team, today's sky and, on hidden courts, a rival of their own */
 function live51(i,secret){
  const x=secret&&Legend.secrets[secret-1],o=Legend.setup(p,x?{plus:x.plus,weather:x.weather,secret}:{weather:sky(i)});
  o.team=ui.looks(o.team);
  const g=new Street.Match(p,x?x.at:i,Math.random,o);if(x)g.rival=x.rival;return g;
 }
 // Offer rotation before the clock, boosts or a locker-room scene can start.
 const landscape57=matchMedia('(orientation: landscape)');
 let pending57=null;
 const shown57=new Set();
 function offerTurn57(wide,play){
  if(landscape57.matches===wide||shown57.has(wide)||!matchMedia('(max-width: 540px), (max-height: 540px)').matches||
     !(navigator.maxTouchPoints||matchMedia('(pointer:coarse)').matches)||!window.HTMLDialogElement)return false;
  if(pending57)return true;
  const panel=document.createElement('dialog');
  panel.id='turn57';panel.setAttribute('aria-labelledby','turnTitle57');
  const title=wide?tr('Turn sideways','Gira a horizontal'):tr('Hold upright','Gira a vertical');
  const why=wide?tr('See both wings and control the game with both thumbs.','Ve las dos bandas y juega con ambos pulgares.'):tr('Follow the full arc of your shot.','Sigue todo el arco del tiro.');
  panel.innerHTML='<div aria-hidden="true"><i></i><b>↻</b></div><strong id="turnTitle57">'+title+'</strong><p>'+why+'</p><small>'+tr('Screen stays put? Check rotation lock.','¿No gira? Revisa el bloqueo de giro.')+'</small><button></button>';
  panel.className=wide?'wide':'tall';
  panel.querySelector('button').textContent=wide?tr('Play in portrait','Jugar en vertical'):tr('Play in landscape','Jugar en horizontal');
  document.body.append(panel);
  const finish=run=>{
   if(pending57?.panel!==panel)return;
   pending57=null;panel.close();panel.remove();
   if(run){shown57.add(wide);play()}
  };
  panel.querySelector('button').onclick=()=>finish(true);
  panel.oncancel=e=>{e.preventDefault();finish(false)};
  pending57={panel,wide,finish};
  try{panel.showModal()}catch{pending57=null;panel.remove();return false}
  return true;
 }
 function begin(mode,i,focus){
  World.outfit(p.district);World.shoes(T.shoes[p.kicks].color);
  leather();
  $('pauseGame').setAttribute('aria-label',tr('Pause','Pausa'));
  const watch=mode==='captain';
  const secret=focus?.secret||0;
  if(lost()||(!watch&&i>p.round)||!current()||secret&&!p.legend.found[secret-1])return;
  if(mode==='match'&&!secret&&i===p.round&&Journey.pending(p)>=0){go('tour');return}
  if(T.drill.includes(mode)&&!focus?.daily&&!focus?.rack&&!focus?.rim)return begin('court62',i,{session:mode,plan:focus});
  if(mode==='circuit')return begin('court62',i,{session:'handle',circuit:true});
  if((mode==='court62'||mode==='match'||mode==='shoot'&&!focus?.rim)&&offerTurn57(mode!=='shoot',()=>begin(mode,i,focus)))return;
  day();const train=mode!=='match'&&!watch;
  circuit=focus?.circuit?T.circuit():null;
  game=focus?.session?new Street.Session(p,i,focus.session):watch?new Courtside.Exhibition(S.name,S.av[5]):mode==='match'?live51(i,secret):new T.Game(p,circuit?T.drill[0]:mode,i);game.used=watch?[0,0,0]:train?[0,p.boosts[1],0]:p.boosts.slice();
  beforeBand=Leadership.progress(p);
  if(focus?.plan){const plan=focus.plan;game.setGoal=plan.band||plan.reed?plan:MatchReview.series(plan)}
  else if(game.session&&!circuit){
   const limit={shoot:10,finish:6,handle:10}[game.session];
   if(limit)game.setGoal={limit,target:limit,standard:true}
  }
  if(focus?.zone67!=null)game.focusZone(focus.zone67);
  if(game.session==='poster'){
   const [,x,z,dx,dz,k]=p.legend.poster62;
   Object.assign(game.holder,{x:(x-800)/100,z:(z-200)/100});
   Object.assign(game.onBall,{x:(dx-800)/100,z:(dz-200)/100});game.sync();
   game.release(true,false,1,0,{kind:'rim',dunk:true,poster:true});
   const f=game.flight;f.style=['one','two','tomahawk','reverse','putback'][k]||'one';
   f.path=Finish.path(game.holder.x,game.holder.z,f.style);game.training=false
  }
  if(focus?.rim)RimSchool.start(game);
  if(focus?.rack)GameNight.start(game);
  if(focus?.daily){
   DailyCourt.start(game,focus.daily.day,focus.daily);daily49.played();
   if(location.hash.startsWith('#daily='))history.replaceState(null,'',location.pathname+location.search);
  }
  $('hud3').classList.toggle('rack46',!!(game.rack||game.daily));
  if(focus&&!focus.session&&!focus.rack&&!focus.rim&&!focus.daily&&!secret)game.setGoal=focus.band||focus.reed?focus:MatchReview.series(focus);
  if(!train&&!watch){notice='';for(const k of [0,2,3])if(p.boosts[k])p.boosts[k]--;save()}
  game.levels=T.drill.map((_,j)=>T.level(p,j));game.before=p.coins;game.unlock=!secret&&p.round===i;
  paused=false;activeUntil=0;last=now();music=last;step=0;selected=-1;
  $('pause3').hidden=true;$('pauseGame').textContent='Ⅱ';$('resume3').textContent=tr('Resume','Continuar');
  $('leave3').textContent=train?tr('Finish practice','Terminar entreno'):tr('Leave game','Salir del partido');
  $('restTitle').textContent=tr('Time out','Pausa');$('restHint').textContent=train?tr('Your practice time is saved.','Se guarda tu tiempo de entrenamiento.'):tr('Leaving ends this game. Your career stays at this round.','Salir termina este partido. Mantienes la ronda.');
  $('opts51')?.remove();
  if(game.live){
   $('restHint').textContent=tr('Hold the ball button and let go on green. Leaving ends this game; your career stays here.','Mantén el botón del balón y suelta en verde. Salir termina el partido; tu carrera sigue aquí.');
   const fresh=()=>{$('opts51')?.remove();$('music3').insertAdjacentHTML('beforebegin',live.options());$('opts51').onclick=e=>{const b=e.target.closest('[data-opt]');if(b){live.option(b.dataset.opt);fresh()}}};fresh();
  }
  if(focus?.rim)$('restHint').textContent=tr('Six attempts. Tap gold for a layup or the green center for a dunk. Drag the replay to study your timing.','Seis intentos. Oro para bandeja, menta para mate. Arrastra para ver la repetición.');
  else if(focus?.rack)$('restHint').textContent=tr('Finish all 12 shots for a record. Practice counts even if you leave.','Completa los 12 tiros para un récord. El entrenamiento se guarda aunque salgas.');
  else if(focus?.daily){
   $('restHint').textContent=game.daily.free?tr('Practice does not change your daily score.','El entreno no cambia tu resultado del día.'):tr('Every ball is saved. Leave now and finish it any time today.','Cada balón queda guardado. Puedes salir y terminarla hoy cuando quieras.');
   if(!game.daily.free)$('leave3').textContent=tr('Finish later','Terminar luego');
  }
  else if(game.session)$('restHint').textContent=game.duel?tr('First to seven. Tap Rebound as the ball drops.','A siete. Pulsa Rebote al caer el balón.'):game.setGoal?.reed?tr('Reed · 5 of 7','Reed · 5 de 7'):game.setGoal&&!game.setGoal.standard?reviewUI.goal(game.setGoal.i):tr('Active minutes and successful reps are saved.','Se guardan los minutos activos y los aciertos.');
  else if(focus&&!secret)$('restHint').textContent=focus.reed?tr('Reed · 5 of 7','Reed · 5 de 7'):focus.band?tr('Each success counts. Stop here or finish the set.','Cada acierto cuenta. Puedes parar o terminar la serie.'):reviewUI.goal(focus.i);
  if(watch)$('restHint').textContent=tr('Exhibition only. Choose the next attack or rest a player. No rewards or training minutes.','Exhibición. Elige el ataque o da descanso a un jugador. Sin premios ni minutos de entrenamiento.');
  if(game.session==='poster')$('leave3').textContent=tr('Close replay','Cerrar repetición');if(game.duel)$('leave3').textContent=tr('Leave duel','Salir del duelo');if(game.live)live.start(game);songs.run(!!game.live);
  Beat.wake();courtMix();show('run');
  if(watch)World.venue(2,S.lang,'COMETS   /   WAVES');else if(game.daily)cityCourt(game.daily.day);else if(secret)hideout(secret-1);else court(i,train&&!game.duel&&game.session!=='poster',true);
  World.lineup(S.av,i,game);drawUI();
  if(game.live&&!game.session)scenes.before(game,{legend:p.legend,us:p.legend.name||p.club||S.name||'CTC',place:secret?tr(...Legend.secrets[secret-1].name):careerCourts[i][0],chapter:!secret&&!(i%5)&&i===p.round?i/5:null});
  if(!train&&!watch&&!game.live)broadcast.introduce(game,Destinations.at(i,S.lang).label,careerCourts[i][0],p.club||'CTC',game.rival,game.playIn?tr('Play-in · 7','Repesca · 7'):title(i));
 }
 function end(){
  if(game.session){
   if(game.session==='poster'){paused=false;World.bench();go('phone51');return}
   if(!current()||game.closed)return;
   game.closed=true;paused=false;$('pause3').hidden=true;
   District.record(p,game);
   const goal=game.setGoal;
   if(goal?.i!=null&&!goal.standard&&!goal.band&&!goal.reed&&game.good>=goal.target&&p.focus?.i===goal.i)p.focus.trained=true;
   if(game.duel&&game.done)settle62(game);
   if(!save())return;
   World.bench();show('recap');return
  }
  if(game.exhibition){World.bench();show('recap');return}
  if(game.setGoal&&game.good>=game.setGoal.target){game.setGoal.met=true;if(game.setGoal.i!=null&&!game.setGoal.band&&!game.setGoal.reed&&p.focus?.i===game.setGoal.i)p.focus.trained=true}
  if(!current())return;day();if(game.secret){game.gain=Legend.finish(p,game,T.dateId());if(!save())return;World.bench();show('recap');return}District.record(p,game);if(game.rimLab)RimSchool.finish(game);if(game.rack)GameNight.finish(p,game);if(game.daily)DailyCourt.finish(p,game);T.settle(p,game);if(game.live)game.gain=Legend.finish(p,game,T.dateId());if(!save())return;if(!game.live)studio.archive(game);World.bench();show('recap');
 }
 function recap(){
  if(game.session){
   $('tourArt').querySelector('strong').textContent=sessions62[game.session];
   $('artLabel').textContent=game.score.join(' – ');
   $('recap').innerHTML='<h2>'+sessions62[game.session]+'</h2><p>'+(game.duel?game.score.join(' – '):tr('Successful reps','Aciertos')+' · '+game.good+'/'+game.reps+' · +'+(p.coins-game.before)+' ◈')+'</p>'+dailyBlock()+(circuit?circuit.results.map(([a,b],j)=>'<p>'+drills()[j]+' · '+a+'/'+b+'</p>').join(''):'')+(game.zone67!=null?'<p>'+tr(...Street.zones[game.zone67])+' · '+game.good+'/5 '+(game.good>=5?'✓':'')+'</p>':'')+button(circuit?'circuit':game.zone67!=null?'zone67-'+game.zone67:'court62-'+game.session,tr('Again','Repetir'))+button(game.duel?'phone51':'train51',tr('Back','Volver'))+ShotMap.chart(game.tally?.zones,tr);return
  }
  if(game.exhibition)return captainRecap(game);
  if(game.live){
   $('tourArt').querySelector('strong').innerHTML=game.score[0]>game.score[1]?tr('GAME<br><i>WON</i>','PARTIDO<br><i>GANADO</i>'):tr('NEXT<br><i>ONE</i>','A POR LA<br><i>SIGUIENTE</i>');
   $('artLabel').textContent=game.score.join(' : ')+'   ·   '+String(game.rival).toUpperCase();
   $('recap').innerHTML=home.result(game)+ShotMap.chart(game.tally?.zones,tr);ui.paint($('recap'));
   if(game.secret)hideout(game.secret-1);else court(game.round,false,true);return;
  }
  const g=game,win=g.score[0]>g.score[1],final=win&&g.unlock&&g.round===T.total-1;
  let s='<div class="seasonHead"><h2>'+(g.daily?Destinations.at(DailyCourt.plan(g.daily.day).round,S.lang).city:g.rimLab?tr('Finishing','Finalización'):g.training?drills()[T.drill.indexOf(g.mode)]:final?'★ '+champ():win?tr('Victory','Victoria'):tr('Defeat','Derrota'))+'</h2>'+coin()+'</div>';
  const progress=Leadership.progress(p),earned=progress.earned&&!beforeBand.earned;
  const delta=progress.points-beforeBand.points;
  if(earned)s+='<p>'+tr('Reed: “You earned the armband. Name your club.”','Reed: «Te ganaste el brazalete. Ponle nombre al club».')+'</p>'+band.card(true);
  if(g.rimLab)s+=rimUI.result(g);
  if(g.rack)s+=night.finish(g);
  if(g.daily)s+=daily49.result(g);
  if(g.setGoal?.reed)s+='<b class="gain23">Reed · '+(g.setGoal.met?'✓ ':'')+g.good+'/5 · +'+(2*g.good)+' Finisher XP</b>'+button('reed32',tr('New set','Otra serie'));
  else if(g.setGoal&&!g.setGoal.band)s+=reviewUI.finish(g);
  if(circuit){
   const rows=circuit.results.slice();if(!circuit.done)rows.push([g.good,g.reps]);
   s='<div class="seasonHead"><h2>'+tr('Circuit','Circuito')+' · '+time(circuit.seconds)+'</h2>'+coin()+'</div><table>'+rows.map(([ok,all],j)=>'<tr><td>'+drills()[j]+'</td><td>'+ok+' / '+all+'</td></tr>').join('')+'</table>';
  }else if(g.training)s+='<p>'+tr('Successful reps','Aciertos')+' &nbsp; '+g.good+'/'+g.reps+' &nbsp; · &nbsp; '+tr('Best streak','Mejor racha')+' '+g.best+'</p>';
  else{
   s+='<div class="scoreline">'+esc(S.name)+' &nbsp; '+g.score[0]+' : '+g.score[1]+' &nbsp; '+g.rival+(g.ot?' · OT':'')+'</div>';
   const word=ReedSays.pick(g,S.lang);
   if(word)s+='<div class="reed49"><i aria-hidden="true">R</i><p><small>'+tr('Coach Reed','Míster Reed')+'</small>'+esc(word)+'</p></div>';
   s+=night.tiles();
   if(final)s+=journal.ending();
   if(g.dunks)s+='<b class="gain23">'+tr('Dunks · ','Mates · ')+g.dunks+'</b>';
   if(g.sponsor)s+='<b class="gain23">'+tr('Sponsor bonus','Prima del patrocinador')+' +3 ◈</b>';
   if(!win&&g.unlock)s+=journal.route();
   s+=reviewUI.review(g)+ShotMap.chart(g.tally?.zones,tr);
   if(final)s+=button('tour',tr('Lift the trophy','Alzar la copa'),'go');
   else if(!win||!g.unlock)s+=button('retry',tr('Rematch','Revancha'),'go');
   else if(Journey.pending(p)>=0)s+=button('tour',tr('Read message · ','Leer mensaje · ')+Journey.events[Journey.pending(p)][1],'go');
   else s+=button('match',tr('Next · ','Siguiente · ')+T.clubs[stage()],'go');
   s+='<div class="scroll"><table><tr><th>3×3</th><th>FG</th><th>2PT</th><th>AST</th><th>REB</th><th>TO</th></tr>'+g.stats.map((r,j)=>'<tr><td>'+(j?g.rival:esc(S.name))+'</td><td>'+r.made+'/'+r.fg+'</td><td>'+r.two+'/'+r.long+'</td><td>'+r.ast+'</td><td>'+r.reb+'</td><td>'+r.to+'</td></tr>').join('')+'</table></div>';
   s+='<p class="sub">'+tr('Team totals · Field goals, two-pointers, assists, rebounds and turnovers.','Totales de equipo · tiros de campo, dobles, asistencias, rebotes y pérdidas.')+'</p>';


  }
  if(!circuit&&g.handles)s+='<div class="drillStats">'+[[tr('Sets','Series'),g.handles.finished],[tr('Best set','Mejor serie'),g.handles.finished?g.handles.best+'/8':'–'],[tr('Perfect','Perfectos'),g.handles.perfect]].map(([k,v])=>'<span>'+k+'<b>'+v+'</b></span>').join('')+'</div>';
  if(earned&&circuit)s+=band.card(true);
  if(!progress.earned&&(delta||g.setGoal?.band||(!beforeBand.win&&progress.win))){
   if(delta)s+='<b class="gain23">+'+delta+tr(' captain points',' puntos de capitán')+'</b>';
   s+=band.card()+band.next();
  }
  const gains=g.levels.map((lv,j)=>T.level(p,j)>lv?drills()[j]+' '+lv+' → '+T.level(p,j):'').filter(Boolean);
  if(gains.length)s+='<p class="gain23">'+tr('Level up! ','¡Subes de nivel! ')+gains.join(' · ')+'</p>';
  s+='<b>+ '+(p.coins-g.before)+' ◈</b>'+dailyBlock()+'<div class="pair">'+(g.rimLab||g.rack||g.daily||g.setGoal||!g.training&&(!win||!g.unlock||final)?'':button('retry',tr('Again','Repetir')))+(final?button('retry',tr('Rematch','Revancha')):button('tour',tr('Career','Carrera')))+'</div>'+button('gym',tr('Practice','Entrenar'));
  $('recap').innerHTML=s+(!g.training?studio.card():'');
  ($('recap').querySelector('.close46,.tiles46')||$('recap').querySelector('.seasonHead'))?.insertAdjacentHTML('afterend',rise.cardResult(g));
  const tip=$('recap').querySelector('.coach26');
  if(tip)tip.ontoggle=()=>{g.hideReview=!tip.open};
  if(g.daily)cityCourt(g.daily.day);else court(g.round,g.training);
 }
 const feedback={
  wrongMove:['Wrong move','Otro movimiento'],perfect:['Perfect!','¡Perfecto!'],goodMove:['Good!','¡Bien!'],cross:['Crossover','Cambio de mano'],timing:['Aim for gold','Busca el dorado'],wrong:['Other hand','Otra mano'],pass:['Open man','Pase al libre'],steal:['Steal','Robo'],trap:['Turnover','Pérdida'],open:['Open shot','Tiro libre de marca'],tight:['Contested','Con defensa'],lane:['Drive','Penetración'],cutoff:['Lane closed','Paso cerrado'],beaten:['Beaten','Superado'],contest:['Good contest','Bien defendido'],jump:['Contest the shot','Salta a defender'],early:['Early','Pronto'],late:['Late','Tarde'],one:['+1','+1'],two:['+2','+2'],stop:['Miss','Fallo'],oreb:['Offensive rebound','Rebote ofensivo'],dreb:['Defensive rebound','Rebote defensivo'],overtime:['Overtime · first to 2','Prórroga · a 2'],clock:['Shot clock violation','Posesión agotada'],complete:['10 minutes ✓ +20 ◈','10 minutos ✓ +20 ◈']
 };
 function drawUI(){
  const g=game,def=g.attack===1,shoot=g.mode==='shoot',pass=g.mode==='pass',handle=g.mode==='handle';
  const id=[g.sequence,g.attack,g.showLane,g.shooter,g.drive,g.side,g.read,g.jump>=0,g.phase,g.handles?.set,g.handles?.index].join();
  const set=(el,v)=>{if($(el).textContent!==String(v))$(el).textContent=v};
  if(g.exhibition)return captainUI(g,set);
  if(g.live){
   if(id!==selected){selected=id;set('us3',g.network?online.sides()[0]:p.legend.name||S.name);set('them3',g.rival);$('hud3').classList.toggle('def',def)}
   if(g.session==='poster'){set('us3','CTC');set('them3','REPLAY');set('time3','▶');set('count3','');set('home3','');set('away3','');return}
   if(g.session&&!g.duel&&g.session!=='one'){
    set('us3',g.zone67!=null?tr(...Street.zones[g.zone67]):sessions62[g.session]||'POSTER');set('them3',tr('Reps','Reps'));set('home3',g.good);set('away3',g.reps);
    set('time3',circuit?time(Math.ceil(600-circuit.seconds)):g.setGoal?g.reps+'/'+g.setGoal.limit:time(Math.floor(g.elapsed)));set('count3',g.zone67!=null?g.good+'/5':g.alone?'∞':Math.ceil(g.sc));return
   }
   set('home3',g.score[0]);set('away3',g.score[1]);set('time3',g.ot?'OT':time(Math.ceil(g.clock)));set('count3',Math.ceil(g.sc));$('count3').classList.toggle('urgent31',g.sc<=4&&g.phase==='live');return;
  }
  rimUI.timing(g);
  if(g.rimLab?.review){
   selected=-1;
   return rimUI.hud(g,set,()=>{
    if(paused||g!==game||!current())return;
    if(!RimSchool.advance(g)){end();return}
    lensUI(true);drawUI();
   });
  }
  if(id!==selected){
   selected=id;
   const move=def?tr('Slide','Cerrar'):tr('Cross','Cambio'),feed=tr('Pass','Pase');
   const btn=(k,v,hot=false)=>'<button data-key="'+k+'" class="'+(hot?'accent':'')+'">'+v+'</button>';
   const primary=g.daily?tr('Shoot','Tirar')+' · +'+(DailyCourt.BALLS-g.daily.used+(g.phase==='air'?1:0)):g.rack?tr('Shoot','Tirar')+' · '+(g.rack.length<6?1:2):def?tr('Contest','Saltar'):g.canDunk?tr('Finish · 1','Finalizar · 1'):tr('Shoot','Tirar')+' · '+g.range;
   const canMove=!shoot&&!pass&&(def||!g.drive)&&(!def||!g.read||g.mode==='guard')&&g.jump<0;
   const canPass=!def&&!handle&&!shoot;
   if(handle)handlesUI(g);else $('keys3').innerHTML=(canPass?'<div>'+btn('passL','↖ '+feed,g.side<0)+btn('passR',feed+' ↗',g.side>0)+'</div>':'')+'<div>'+(canMove?btn('crossL','← '+move,g.showLane&&g.side<0):'')+(!handle&&!pass?btn('shoot',g.touchShot?tr('Hold to shoot','Mantén para tirar')+' · '+g.range:primary):'')+(canMove?btn('crossR',move+' →',g.showLane&&g.side>0):'')+'</div>';
   if(def&&!g.showLane)for(const btn of $('keys3').querySelectorAll('[data-key^="cross"]'))btn.disabled=true;
   $('keys3').classList.toggle('locked',g.phase!=='live'||g.jump>=0);
   set('us3',handle?tr('Correct','Aciertos'):g.training?drills()[T.drill.indexOf(g.mode)]:S.name);
   set('them3',g.training?tr('Streak','Racha'):g.rival);
   $('hud3').classList.toggle('def',def);
   $('track3').hidden=pass;
   $('dock3').classList.toggle('power55',!!g.touchShot);
  }
  const pos=def?Math.min(1,g.posTime/g.delay):g.flight?.pin??(g.touchShot&&g.charge==null?0:g.needle);
  const width=def?g.defenseWindow/g.delay:g.window*2;
  $('zone3').style.width=100*width+'%';$('zone3').style.left=100*(def?1-width:g.center-width/2)+'%';
  $('pin3').style.left=100*pos+'%';
  $('dock3').classList.toggle('hit31',g.phase==='live'&&(def?pos>=1-width:Math.abs(pos-g.center)<=g.window));
  $('count3').classList.toggle('urgent31',!g.training&&g.sc<=4);
  if(g.daily){
   const row=daily49.strip(g);
   if(strip.dataset.n!==row.key){strip.innerHTML=row.html;strip.dataset.n=row.key}
  }else{
  set('home3',handle?g.good:g.training?g.good+'/'+g.reps:g.score[0]);set('away3',g.training?g.combo:g.score[1]);
  set('time3',g.setGoal?tr('Goal','Meta'):circuit?time(Math.ceil(600-circuit.seconds)):g.training?time(g.elapsed):g.ot?'OT':time(Math.ceil(g.clock)));
  set('count3',g.setGoal?g.good+'/'+g.setGoal.target:circuit?(circuit.block+1)+'/4':g.training?'∞':Math.ceil(g.sc));set('daily3',g.setGoal?tr('Tries ','Intentos ')+g.reps+'/'+g.setGoal.limit:daily());
  }
  if(g.rack){
   if(strip.dataset.n!==String(g.rack.length)){
    strip.innerHTML=Array.from({length:12},(_,i)=>'<i class="'+(i===g.rack.length?'next':i>g.rack.length?'':g.rack[i]?'hit':'miss')+'"></i>').join('');
    strip.dataset.n=g.rack.length;
   }
   set('us3',tr('Points','Puntos'));set('home3',GameNight.points(g.rack));
   set('time3',tr('Ball','Balón'));set('count3',Math.min(12,g.reps+(g.phase==='air'&&g.flight?.scored?0:1))+'/12');
   set('them3',tr('Best','Récord'));set('away3',GameNight.points(p.night.best));
   set('daily3',tr('Run','Racha')+' × '+g.combo);
  }
  if(handle){
   const on=g.dist<=g.window&&g.phase==='live';
   $('dock3').classList.toggle('inZone3',on);
   set('play3',tr('Pace ','Ritmo ')+(g.handles.level+1)+'/7');
   set('feed3',g.flash>0&&feedback[g.feedback]?tr(...feedback[g.feedback]):g.phase==='break'?tr('Set complete','Fin de serie'):tr('On gold','En dorado'));
   return;
  }
  const dir=g.side<0?'←':'→';
  let instruction=def?g.read?tr('Contest on gold','Salta en dorado'):tr('Slide ','Cierra ')+dir+tr(' then contest on gold',' y salta en dorado'):pass?dir+tr(' Pass to the open player ',' Pase al libre ')+dir:tr('Shoot on gold','Tira en dorado')+(shoot||g.drive?'':tr(' or cross ',' o cambia ')+dir);
  if(def&&!g.showLane)instruction=tr('Read the attack…','Observa el ataque…');
  if(g.canDunk&&g.phase==='live')instruction=tr('Gold · layup / Center · dunk','Oro · bandeja / Centro · mate');
  if(g.phase==='drive')instruction=g.throughLegs?tr('Between the legs','Entre las piernas'):tr('Drive to the rim','Penetra hacia el aro');
  if(g.phase==='board')instruction=tr('Offensive rebound','Rebote ofensivo');
  if(g.phase==='lost')instruction=tr('Turnover','Pérdida');
  if(g.phase==='clear')instruction=tr('Clear the arc','Salir del arco');
  if(g.phase==='check')instruction=tr('Check ball','Saque');
  if(g.phase==='air')instruction=g.flight?.path?.layup?tr('Off the glass','A tablero'):g.flight?.path?.dunk?tr('Dunk!','¡Mate!'):tr('Shot up','Lanzamiento');
  if(g.phase==='catch')instruction=g.lastPass.ok?tr('Catch','Recepción'):tr('Intercepted','Intercepción');
  if(g.phase==='pass')instruction=tr('Pass','Pase');
  if(g.phase==='live'&&g.touchShot)instruction=g.charge==null?tr('Hold · release in green','Mantén · suelta en verde'):pos<g.center-width/2?tr('Build power…','Carga…'):pos>g.center+width/2?tr('Too strong','Demasiada fuerza'):tr('Release!','¡Suelta!');
  if(g.phase==='live'&&pass)instruction=tr('Tap teammate or swipe ','Toca o desliza ')+dir;
  if(g.phase==='live'&&g.mode==='guard'&&g.jump>=0)instruction=tr('Landing…','Aterrizando…');
  if(!handle)set('guide3',instruction);
  lens.classList.toggle('flight',g.phase==='air');
  if(g.daily)return daily49.hud(g,set);
  set('feed3',g.flash>0&&feedback[g.feedback]?tr(...feedback[g.feedback]):'');
  if(g.rimLab)return rimUI.hud(g,set);
  if(g.rack){
   const lap=g.reps-(g.phase==='air'&&g.flight?.scored?1:0)>=6?2:1;
   set('play3',tr('Lap ','Vuelta ')+lap+'/2');
   if(g.phase==='air'&&g.flight.scored&&g.flight.ok)set('feed3','+'+lap);
   else if(g.phase==='live')set('feed3',lap===2?tr('Double points','Doble valor'):tr('1 per shot','1 por tiro'));
   return;
  }
  set('play3',DistrictUI.hud(g,p,tr)||(circuit?time(Math.ceil((circuit.block+1)*150-circuit.seconds)):g.training?tr('Practice','Entreno'):def?tr('Defense','Defensa'):tr('Offense','Ataque')));
 }
 function graphics(ready){
  if($('run').hidden)return;
  if(game?.network){if(!ready)online.leave();return}
  if(!ready)pause(true);
  $('resume3').disabled=!ready;
  $('restHint').textContent=ready?tr('Graphics restored. Resume when ready.','Gráficos recuperados. Puedes continuar.'):tr('Graphics interrupted. Game paused until the picture returns.','Se interrumpieron los gráficos. Juego en pausa hasta que vuelva la imagen.');
 }
 function courtMix(){
  Beat.scene(World.venueStage??venue(game.round),game.training);
  const withMusic=Beat.music;
  const el=$('music3');
  el.hidden=!S.snd;
  el.setAttribute('aria-pressed',String(withMusic));
  el.textContent=withMusic?tr('Music on','Música sí'):tr('Music off','Música no');
 }
 $('music3').onclick=()=>{
  Beat.music=!Beat.music;courtMix();
 };
 function pause(b){
  if(broadcast.showing){broadcast.stop();if(!b)return}
  if(game?.network){if(b&&!document.hidden)online.confirmLeave();return}
  if(b&&bench.open)bench.close();
  if(!b&&(lost()||!current()))return;
  if(!b)Beat.wake();
  cancelCharge();live.release();songs.pause(b);swipe=null;paused=b;activeUntil=0;last=now();music=last;$('pause3').hidden=!b;save()
 }
 $('pauseGame').onclick=()=>pause(true);$('resume3').onclick=()=>pause(false);
 $('leave3').onclick=()=>{if(game.training||game.session==='poster')end();else if(game.duel){World.bench();go('phone51')}else{World.bench();go('tour')}};
 function act(k){
  if(!game||broadcast.showing||game.exhibition||paused||document.hidden||lost()||$('run').hidden)return;
  if(game.network)return;
  if(game.live)return;
  if(game.setGoal&&(game.good>=game.setGoal.target||game.reps>=game.setGoal.limit))return;
  const decision=studio.before(game,k);
  const release=k==='shoot'&&!game.attack&&['match','shoot'].includes(game.mode)?game.needle:null;
  if(game.act(k)){
   if(release!=null&&game.phase==='air')game.flight.pin=release;
   studio.after(game,decision);activeUntil=now()+6500;drawUI()}
 }
 // Resolve a swipe once, as the finger crosses the threshold, not on release.
 const pad=$('stage');
 let swipe=null,held=null;
 function cancelCharge(){
  if(held)held.g.charge=null;
  held=null;
 }
 function hold(id){
  if(held||paused||!game?.touchShot||game.phase!=='live'||$('run').hidden)return;
  held={g:game,id,seq:game.sequence};
  game.charge=game.posTime;
 }
 function release(id,ok){
  if(!held||held.id!==id)return;
  const h=held;
  if(ok&&h.g===game&&game.sequence===h.seq&&game.phase==='live')act('shoot');
  cancelCharge();
 }
 window.addEventListener('pointerup',e=>release(e.pointerId,true),true);
 window.addEventListener('pointercancel',e=>release(e.pointerId,false),true);
 function interrupt57(){
  swipe=null;cancelCharge();
  if(!live.on||$('run').hidden)return;
  live.release();
  if(!game.network&&!game.done&&!paused&&!$('live51').hidden)pause(true);
 }
 window.addEventListener('blur',interrupt57);
 function rotate57(){
  interrupt57();
  requestAnimationFrame(()=>{
   resize();
   if(pending57&&landscape57.matches===pending57.wide)pending57.finish(!document.hidden);
  });
 }
 if(landscape57.addEventListener)landscape57.addEventListener('change',rotate57);
 else landscape57.addListener?.(rotate57);

 pad.addEventListener('pointerdown',e=>{
  if(!game||game.live||game.exhibition||broadcast.showing||paused||$('run').hidden||!e.isPrimary||e.button!==0||e.target.closest('button'))return;
  const film=game.rimLab?.review;
  if(!film&&game.phase!=='live')return;
  if(game.touchShot){hold(e.pointerId);pad.setPointerCapture(e.pointerId);return}
  swipe={id:e.pointerId,x:e.clientX,y:e.clientY,film,rep:game.reps,sequence:game.sequence};
  pad.setPointerCapture(e.pointerId);
 });
 function move(e){
  if(!swipe||swipe.id!==e.pointerId)return;
  const dx=e.clientX-swipe.x,dy=e.clientY-swipe.y;
  if(swipe.film){
   if(game?.rimLab?.review!==swipe.film||paused||$('run').hidden){swipe=null;return}
   if(Math.abs(dx)+Math.abs(dy)<1)return;
   RimSchool.orbit(game.rimLab,dx/Math.max(1,pad.clientWidth),dy/Math.max(1,pad.clientHeight));
   swipe.x=e.clientX;swipe.y=e.clientY;return;
  }
  if(Math.max(Math.abs(dx),Math.abs(dy))<24)return;
  const {rep,sequence}=swipe;swipe=null;
  if(!game||game.sequence!==sequence||game.reps!==rep||paused||$('run').hidden||game.phase!=='live')return;
  if(game.mode==='pass'&&Math.abs(dx)>=20){act(dx<0?'passL':'passR');return}
  const horizontal=Math.abs(dx)>Math.abs(dy)*1.12;
  if(!game.handles&&!$('keys3').querySelector('[data-key="'+(horizontal?dx<0?'crossL':'crossR':'shoot')+'"]:not(:disabled)'))return;
  if(horizontal)act(dx<0?'crossL':'crossR');
  else if(game.handles?dy>Math.abs(dx)*1.12:-dy>Math.abs(dx)*1.12)act('shoot');
 }
 pad.addEventListener('pointermove',move);
 for(const type of ['pointerup','pointercancel','lostpointercapture'])pad.addEventListener(type,e=>{
  if(type==='pointerup')move(e);
  if(type==='pointerup'&&swipe?.id===e.pointerId&&game?.mode==='pass'&&game.phase==='live'&&game.sequence===swipe.sequence&&game.reps===swipe.rep){
   const r=pad.getBoundingClientRect();
   let best=Infinity,key='';
   game.recipients.forEach((j,i)=>{
    const a=World.spot(j,1.1);if(!a?.seen)return;
    const d=Math.hypot(a.x+r.left-e.clientX,(a.y+r.top-e.clientY)*.63);
    if(d<best&&d<Math.max(45,r.width*.105)){best=d;key=i?'passR':'passL'}
   });
   if(key)act(key);
  }
  if(swipe?.id===e.pointerId)swipe=null;
 });
 $('keys3').addEventListener('pointerdown',e=>{const b=e.target.closest('[data-key]');if(b){e.preventDefault();if(game?.touchShot&&b.dataset.key==='shoot'){hold(e.pointerId);b.setPointerCapture(e.pointerId)}else act(b.dataset.key)}});
 $('keys3').onclick=e=>{const k=e.target.closest('[data-key]')?.dataset.key;if(!e.detail&&k)act(k)};
 window.addEventListener('keydown',e=>{if($('run').hidden||e.repeat||e.metaKey||e.ctrlKey||e.altKey||stale)return;if(game.rimLab?.review&&e.code!=='Escape')return;if(bench.open||game.exhibition&&e.code!=='Escape'||e.target===switcher&&e.code==='Space')return;if(e.code==='Escape'){pause(!paused);return}if(game.live){if(!paused&&live.key(e,true))e.preventDefault();return}const k={KeyA:'crossL',KeyD:'crossR',KeyQ:'passL',KeyE:'passR',Space:'shoot',ArrowLeft:'crossL',ArrowRight:'crossR'}[e.code];if(k&&!paused){e.preventDefault();if(game?.touchShot&&k==='shoot')hold('Space');else act(k)}});
 window.addEventListener('keyup',e=>{if(e.code==='Space')release('Space',true);if(live.on)live.key(e,false)});
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden&&game?.network)interrupt57();
  if(tab==='crew'&&($('tour').hidden===false||game?.network))return;
  if(document.hidden){activeUntil=0;if(!$('run').hidden)pause(true);save()}
  else if(current()){day();if(!$('tour').hidden)menu()}
 });
 addEventListener('pagehide',()=>{if(tab!=='crew')save()});
 function count(n,dt){
  if(dt<=0||dt>1||n>activeUntil||!document.hasFocus())return 0;
  const d=T.dateId();if(d<p.day)T.calendar(p,d);
  if(T.add(p,d,dt)){save();if(!$('run').hidden)game.say('complete',2)}
  if(n-clockSave>1000){clockSave=n;save()}return dt
 }
 function frame(n){
  const dt=(n-last)/1000;last=n;
  if(game?.network){playLive(n,dt);return}
  if(broadcast.frame(dt)){music=n;return}
  if(paused)return;
  // The first frames of a live match build shaders; that is not a player leaving.
  if(dt>1&&game.live&&(game.elapsed<4||dt<3)&&!document.hidden)return;
  if(dt>1){if(game.rimLab?.review){game.rimLab.review.playing=false;return}pause(true);return}
  if(game.rimLab?.review){
   activeUntil=0;music=n;
   // When the player studies a still, avoid drawing the same 3D frame 60 times a second.
   const lab=game.rimLab,r=lab.review;
   if(!r.playing&&r.drawn===r.time&&r.view===lab.angle&&n-r.rendered<300)return;
   const clip=RimSchool.sample(game,dt);
   r.rendered=n;r.view=lab.angle;r.drawn=r.time;
   World.halfCourt(clip,0,true,null);drawUI();return;
  }
  if(game.live)return playLive(n,dt);
  const active=game.exhibition?0:count(n,dt),slow=calm?0:Moment.depth(game),sim=dt*(game.exhibition?game.speed:Moment.rate(game,calm));
  for(let t=sim;t>0;t-=.025)game.step(Math.min(t,.025));
  if(T.advance(circuit,game,active)){
   if(circuit.done){end();return}
   broadcast.reset();const previous=game;game=new T.Game(p,T.drill[circuit.block],previous.round);
   lensUI(true);game.levels=previous.levels;game.before=previous.before;game.used=previous.used;selected=-1;activeUntil=0;save();
  }
  const g=game;
  if(+breath.style.opacity!==slow)breath.style.opacity=slow;
  if(g.daily?.dirty){g.daily.dirty=false;if(!save())return}
  for(const a of g.events.splice(0)){
   if(a==='net'){CourtCrew.bucket(g.flight?.points||g.range,g.attack,g.flight?.clean&&!g.flight?.path?.dunk);Beat.hit('swish',g.flight?.clean);Beat.crowd(g.training?0:venue(g.round),g.range===2)}
   else if(a==='catch')Beat.hit('catch')
  }
  if(g.rimLab?.review){
   lens.hidden=true;
   if(g.rimLab.rows.length===6&&current()){
    RimSchool.finish(g);save();
   }
   drawUI();return;
  }
  if(g.done||(g.rack?.length===12&&g.phase!=='air')||(g.daily&&DailyCourt.over(g)&&g.phase!=='air')||MatchReview.check(g)){end();return}
  if(n>music+500)music=n;
  while(music<n+90){Beat.step(step++,(music-n)/1000,S.vibe,[1,1,+!!g.combo,+(g.score[0]>=5),+(g.score[0]>=15)],false);music+=150}
  World.halfCourt(g,sim,close,map.hidden?null:overhead);if(!g.rimLab)broadcast.capture(g);drawUI();
 }
 function playLive(n,dt){
  const g=game;
  if(live.frame(dt,close)){music=n;if(g===game)drawUI();return}
  if(g.done){if(g.network)online.finished();else end();return}
  if(g.session==='poster'){
   g.step(Math.min(.05,dt)*.62);g.events.length=0;
   if(g.phase!=='air'){end();return}
   live.draw(dt,close);return
  }
  if(g.network){live.steer();online.frame(dt);if(g!==game)return}else{
   const active=count(n,dt);
   if(circuit&&T.advance(circuit,g,active)){
    if(circuit.done){end();return}
    District.record(p,g);game=new Street.Session(p,g.round,T.drill[circuit.block]);
    game.used=g.used;game.before=g.before;game.levels=g.levels;selected=-1;live.stop();live.start(game);save();return
   }
   if(g.session&&MatchReview.check(g)){end();return}
   live.steer()
  }
  const slow=calm||g.network?0:Moment.depth(g),sim=g.network?Math.min(.1,dt):dt*Moment.rate(g,calm)*live.rate();
  if(!g.network)for(let t=sim;t>0;t-=.02){g.step(Math.min(t,.02));if(g.done)break}
  if(+breath.style.opacity!==slow)breath.style.opacity=slow;
  for(const a of g.events.splice(0)){if(a==='net')CourtCrew.bucket(g.flight?.points||g.range,g.attack,g.flight?.clean&&!g.flight?.path?.dunk);live.event(a)}
  live.scores();
  if(n>music+500)music=n;
  while(music<n+90){const v=songs.vibe(step);if(v>=0)Beat.step(step,(music-n)/1000,v,[1,1,+(g.streak>1),+(g.score[0]>=5||g.power),+(g.closing||g.power)],false);step++;music+=songs.step}
  live.draw(sim,close);drawUI();
 }
 // A challenge link only fills the card. Nothing starts by itself.
 function receive(hash){
  if(!daily49.receive(hash))return false;
  tab='tour';
  if(!$('tour').hidden){go('tour');$('tour').querySelector('.daily49')?.scrollIntoView({block:'nearest'})}
  return true;
 }
 return {receive,studio,screen,look:{get:()=>p.legend.look,set(i,v){p.legend.look[i]=v;World.look(p.legend.look);save()}},frame,graphics,get club(){return p.club},intro:()=>driveway(false),back:()=>{const was=fromTour;fromTour=false;return was?'tour':'home'},
  classicTap(){oldTime=now();activeUntil=oldTime+6500},classic(n){count(n,(n-oldTime)/1000);oldTime=n},
  hero:()=>({round:stage(),tab,champ:p.round===T.total&&!game?.exhibition})};
};
