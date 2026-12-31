window.createHub=({$,S,t,day,show,save,choose,startTeam,tally,esc})=>{
 const L=League, tr=(a,b)=>S.lang==='es'?b:a, key='ghostcourt.league1';
 let D=L.restore();try{D=L.restore(JSON.parse(CourtStore.getItem(key)))}catch{}
 const persist=()=>{D.club=S.av[3];try{CourtStore.setItem(key,JSON.stringify(D))}catch{$('storage').hidden=false}};
 D.club=S.av[3];
 let stage=Math.min(4,D.stage), quick=false, preview=stage;
 const stages=()=>tr(['Tryouts','Club qualifier','Quarterfinal','Semifinal','Final'],['Pruebas','Clasificación','Cuartos de final','Semifinal','Final']);
 const floors=()=>tr(['The Yard','Club gym','City court','Metro arena','Crown arena'],['El patio','Pista del club','Pabellón local','Arena metropolitana','Arena de la corona']);
 const actions=()=>tr(['Shoot around','Qualify','Play quarterfinal','Play semifinal','Play final'],['Entrenar','Clasificarse','Jugar cuartos','Jugar semifinal','Jugar final']);
 const positions=()=>tr(['Point guard','Shooting guard','Small forward','Power forward','Center'],['Base','Escolta','Alero','Ala-pívot','Pívot']);
 const traits=()=>tr(['Playmaker','Sharpshooter','Slasher','Rebounder','Rim protector'],['Organizador','Especialista en tiro','Penetrador','Reboteador','Protector del aro']);
 const tactics=()=>tr(['Pick and roll','Five-out','Motion offense'],['Bloqueo y continuación','Cinco abiertos','Ataque en movimiento']);
 const names=()=>tr(['Shooting','Ball handling','Speed','Vertical jump','Passing'],['Tiro','Manejo','Velocidad','Salto vertical','Pase']);
 const label=(el,en,es)=>$(el).textContent=tr(en,es);
 const pct=(m,a)=>a?(100*m/a).toFixed(1)+'%':'–';
 const pair=(m,a)=>m+'/'+a;
 const table=(head,rows)=>'<div class="scroll"><table><thead><tr>'+head.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
 const box=(z,g)=>[pair(z.m,z.a),pct(z.m,z.a),pair(z.m-z.t,z.a-z.u),pair(z.t,z.u),pct(z.t,z.u),z.pts,'+'+z.bonus,g];
 const titles=()=>['FG','FG%','2P','3P','3P%','PTS',tr('Bonus','Extra'),'CTC'];
 const legend=()=>tr('FG · field goals made / attempted. 2P and 3P split the attempts by range. PTS counts baskets only. CTC includes rhythm bonuses and the gold ball. Timeouts without a shot are excluded from FG%.','FG · tiros de campo anotados / intentados. 2P y 3P separan los tiros por distancia. PTS cuenta solo canastas. CTC incluye extras de ritmo y balón de oro. Si se agota el tiempo sin tirar, no cuenta en FG%.');
 const select=(id,list,v)=>{const e=$(id);e.innerHTML=list.map((n,i)=>'<option value="'+i+'">'+n+'</option>').join('');e.value=v};
 const badge=(i)=>'<svg viewBox="0 0 64 72" aria-hidden="true"><path fill="'+L.colors[i]+'" d="M32 1 61 10V36Q60 57 32 71 4 57 3 36V10Z"/><path fill="#0b1120" d="M32 6 56 14V36Q55 53 32 65 9 53 8 36V14Z"/><text x="32" y="49" text-anchor="middle" fill="'+L.colors[i]+'" font-family="Anton,Impact" font-size="38">'+L.clubs[i][0]+'</text></svg>';
 const card=()=>{const sk=L.progress(D.days);
 $('card').innerHTML=badge(D.club)+'<div><small>'+L.clubs[D.club]+' &nbsp; / &nbsp; '+L.pos[D.pos]+'</small><strong>'+esc(S.name)+' &nbsp;#'+S.av[5]+'</strong>'+traits()[D.trait]+'</div><div class="meter">'+sk.map((x,i)=>'<div>'+names()[i]+' <b>'+x+'/5</b><i style="--level:'+20*x+'%"></i></div>').join('')+'</div>';
 };
 const initClub=()=>{D.club=S.av[3];select('clubName',L.clubs,D.club);select('role',positions(),D.pos);select('trait',traits(),D.trait);card()};
 for(const [el,k] of [['clubName','club'],['role','pos'],['trait','trait']])$(el).onchange=()=>{D[k]=+$(el).value;if(k==='club'){S.av[3]=D.club;save()}persist();card();choose(null)};
 const training=()=>{
  const units=tr(['Made shots','Dribbles','Sprints','Rope jumps','Completed passes'],['Canastas','Botes','Esprints','Saltos de comba','Pases completados']);
  const log=D.days.find(x=>x.day===day());
  $('drills').innerHTML=units.map((u,i)=>'<label>'+u+'<small>'+names()[i]+' · '+tr('Daily cap ','Máximo diario ')+L.targets[i]+'</small><input type="number" id="drill'+i+'" min="0" max="'+L.targets[i]+'" inputmode="numeric" value="'+(log?.v[i]??(i===0&&S.day===day()?Math.min(S.made,50):0))+'"></label>').join('');
  $('coach').checked=!!log||S.coach&&S.day===day();
  $('trainMsg').textContent=tr('Confirmed days in your log · ','Días confirmados · ')+D.days.length;
  $('drills').oninput=()=>{$('coach').checked=false;$('trainMsg').textContent=tr('Ask your coach to confirm the new totals.','Pide a tu entrenador que confirme los nuevos totales.')};
 };
 $('log').onclick=()=>{
  if(!$('coach').checked){label('trainMsg','Coach confirmation required.','Falta la confirmación del entrenador.');return}
  const v=L.targets.map((n,i)=>Math.min(n,Math.max(0,Math.floor(+$('drill'+i).value)||0)));
  if(!v.some(Boolean)){label('trainMsg','Enter today’s training first.','Introduce el entrenamiento de hoy.');return}
  D.days=D.days.filter(x=>x.day!==day()).concat({day:day(),v}).slice(-30);
  S.made=v[0];S.day=day();S.coach=true;persist();save();training();$('lvl').textContent=t().lvl(Math.floor(v[0]/10));label('trainMsg','Session logged. Updated your player card.','Sesión guardada. Ficha actualizada.');
 };
 function pick(i){quick=false;stage=i;preview=i;choose(L.rival(i));show('home')}
 function openRoad(){preview=stage;show('road')}
 $('career').onclick=()=>pick(Math.min(4,D.stage));
 $('duel').onclick=()=>{quick=true;choose(0);show('home')};
 $('route').onclick=openRoad;
 $('toClub').onclick=()=>show('club');
 $('toStats').onclick=()=>show('stats');
 $('roadList').onclick=e=>{const b=e.target.closest('[data-round]');if(!b)return;preview=+b.dataset.round;road();World.venue(preview,S.lang)};
 $('enterRound').onclick=()=>{if(preview<=D.stage)pick(preview)};
 $('advance').onclick=()=>pick(Math.min(4,D.stage));
 $('restartCup').onclick=()=>{D.stage=0;D.cup=[null,null,null];persist();pick(0)};
 const need=i=>i===0?tr('Make 3 of 10 shots. Tap when the white ring meets the gold ring.','Anota 3 de 10 tiros. Toca cuando coincidan los dos aros.'):tr('Beat ','Supera a ')+L.rival(i).name+' · '+tally(L.rival(i).q,0,false).sum+' CTC';
 function bracket(){
  const score=i=>D.cup[i-2]!=null?D.cup[i-2]+' : '+tally(L.rival(i).q,0,false).sum:'–';
  const you=i=>i<=D.stage?tr('You','Tú'):'?';
  const rows=[
   [stages()[2],you(2),'Nico',score(2)],
   ['', 'Nova','Cruz',D.stage>2?'18 : 13':'–'],
   ['', 'Ace','Rex',D.stage>2?'23 : 12':'–'],
   ['', 'Sky','Jay',D.stage>2?'19 : 17':'–'],
   [stages()[3],you(3),D.stage>2?'Nova':'?',score(3)],
   ['',D.stage>2?'Ace':'?',D.stage>2?'Sky':'?',D.stage>3?'27 : 20':'–'],
   [stages()[4],you(4),D.stage>3?'Ace':'?',score(4)]];
  return table([tr('Round','Ronda'),'A','B','CTC'],rows)+'<p class="sub">'+tr('Other matchups are simulated. Retries preserve your first winning score.','Los otros cruces son simulados. Al repetir, se conserva tu primera victoria.')+'</p>';
 }
 function road(){
  label('bracketTitle','Cup bracket','Cuadro de la copa');
  $('knockout').innerHTML=bracket();
  $('roadList').innerHTML=stages().map((n,i)=>'<button data-round="'+i+'" aria-pressed="'+(preview===i)+'"><b>0'+(i+1)+'</b><span>'+n+'<small>'+floors()[i]+'</small></span><i>'+(i<D.stage?'✓':i===D.stage?tr('LIVE','JUGAR'):tr('Preview','Vista'))+'</i></button>').join('');
  $('enterRound').disabled=preview>D.stage;$('enterRound').textContent=preview>D.stage?tr('Win the previous round','Supera la ronda anterior'):actions()[preview];
  $('roundGoal').textContent=need(preview);$('restartCup').hidden=D.stage!==5;
 }
 function home(rival){
  $('career').setAttribute('aria-pressed',!quick);$('duel').setAttribute('aria-pressed',quick);
  $('bots').hidden=!quick;$('route').hidden=quick;
  $('play').textContent=quick?t().play:actions()[stage];
  if(quick&&rival.real&&rival.old)$('vsub').textContent+=' '+tr('Classic rules · no gold ball.','Reglas clásicas · sin balón de oro.');
  if(!quick){
   $('vs').textContent=(D.stage===5&&stage===4?tr('Champions','Campeones'):stages()[stage]);
   $('vsub').textContent=need(stage);
   $('route').innerHTML='<span>'+floors()[stage]+' &nbsp; ↗</span><div>'+stages().map((v,i)=>'<i class="'+(i===stage?'now':i<D.stage?'past':'')+'"></i>').join('')+'</div>';
  }
 }
 function finish(fin){
  const z=L.stats(fin.me.r),i=quick?5:stage;
  fin.stage=i;
  fin.passed=!quick&&L.advance(stage,z,fin.me.sum,fin.g.sum);
  if(fin.passed&&D.stage===stage){if(stage>=2)D.cup[stage-2]=fin.me.sum;D.stage++}
  D.history=[{stage:i,name:fin.name,for:fin.me.sum,against:fin.g.sum,z},...D.history].slice(0,50);
  D.last={n:S.name,a:S.av.slice(),e:S.ex.slice(),p:D.pos,c:D.club,t:D.trait,q:fin.q.slice(),s:L.progress(D.days)};
  persist();
 }
 function results(f){
  $('cupWin').hidden=!(f.stage===4&&f.passed);
  const z=L.stats(f.me.r),b=L.stats(f.g.r),team=f.team;
  $('advance').hidden=!!team||!f.passed||f.stage===4;
  $('advance').textContent=tr('Next round','Siguiente ronda')+'  →';
  $('resultStatus').textContent=team?tr('Club duel','Duelo de clubes'):f.stage===5?tr('Quick duel','Duelo rápido'):f.passed?(f.stage===4?tr('★ Cup champions ★','★ Campeones de copa ★'):tr('Round cleared','Ronda superada')):tr('Try again','Inténtalo de nuevo');
  $('teamCodes').hidden=!!team||f.stage===5;
  if(f.stage===0)$('res').textContent=z.m+'/10 · '+tr('Made shots','Canastas');
  const sides=team?[team.a,team.b].map((s,i)=>L.clubs[s.c]+(i?' B':' A')):[S.name,f.name];
  if(team)$('res').textContent=sides[0]+' '+f.me.sum+' : '+f.g.sum+' '+sides[1];
  $('box').innerHTML=table(['',...titles()],[ [esc(sides[0]),...box(z,f.me.sum)], [esc(sides[1]),...box(b,f.g.sum)] ]);
  if(team){
    $('box').innerHTML+=[team.a,team.b].map((s,k)=>table([sides[k],'#','FG','PTS','CTC'],s.f.map((p,j)=>{
      const i=2*(4-j),a=L.stats((k?f.g:f.me).r.slice(i,i+2),i);
      return [L.pos[j]+' · '+esc(p.n),p.a[5],pair(a.m,a.a),a.pts,a.pts+a.bonus];
    }))).join('');
  }
  $('shotTitle').textContent=team?tr('Shot chart · A','Mapa de tiro · A'):tr('Shot chart','Mapa de tiro');$('shotReport').innerHTML='<p>'+tr('Best run','Mejor racha')+' <b>'+z.run+'</b> · '+tr('Swishes','Limpias')+' <b>'+z.sw+'</b> · '+tr('Expired','Sin lanzar')+' <b>'+z.out+'</b></p>';
  const late=f.q.filter(x=>x>3).length,early=f.q.filter(x=>x!==null&&x< -3).length;
  $('advice').textContent=team?tr('Two attempts per position. Each player adds one layer to the anthem.','Dos tiros por posición. Cada jugador añade una capa al himno.'):z.out?tr('Release before the shot clock expires.','Lanza antes de que se agote el tiempo.'):late>early?tr('Late release. Tap a little earlier.','Tiro tardío. Toca un poco antes.'):early>late?tr('Early release. Let the ring close a little more.','Tiro anticipado. Espera un poco más.'):tr('Keep the same release rhythm from every spot.','Mantén el ritmo desde cada posición.');
  $('legend').textContent=legend()+(f.old?tr(' Classic rules · no gold ball.',' Reglas clásicas · sin balón de oro.'):'');
  $('videoPrivacy').hidden=!!team||$('videoPrivacy').hidden;
  $('dots').hidden=!!team;
  $('again').textContent=t().again;
  drawMap(f.me.r);
 }
 function drawMap(r){
  const c=$('map').getContext('2d');c.clearRect(0,0,660,340);
  c.save();c.translate(330,50);c.lineWidth=3;c.strokeStyle='#68798e';c.strokeRect(-80,-46,160,197);c.beginPath();c.arc(0,151,55,0,Math.PI);c.stroke();
  c.beginPath();c.arc(0,0,226,-.2,Math.PI+.2);c.stroke();
  c.strokeStyle='#ff7840';c.strokeRect(-25,-14,50,1);c.beginPath();c.arc(0,0,8,0,7);c.stroke();
  c.textAlign='center';c.font='bold 20px system-ui';
  for(let i=0;i<5;i++){
   const a=[0,.5,-.5,.32,-.2][i],d=[2.9,3.8,4.8,7.1,7.6][i]*33.5,x=d*Math.sin(a),y=d*Math.cos(a);
   const v=r.slice(i*2,i*2+2),m=v.filter(q=>q.ok).length,n=v.filter(q=>q.v!==null).length;
   c.fillStyle=m===2?'#67edc4':m?'#ffc248':'#ff9675';c.beginPath();if(c.roundRect)c.roundRect(x-25,y-16,50,32,12);else c.rect(x-25,y-16,50,32);c.fill();c.fillStyle='#08101c';c.fillText(m+'/'+n,x,y+7);
  }c.restore();
 }
 function stats(){
  const h=D.history,z=L.aggregate(h);
  $('statContent').innerHTML=h.length?table(titles(),[box(z,z.pts+z.bonus)])+'<p class="sub">'+legend()+'</p>'+table([tr('Round','Ronda'),tr('Rival','Rival'),'CTC','FG%'],h.map(x=>[stages()[x.stage]||tr('Duel','Duelo'),esc(x.name),x.for+' : '+x.against,pct(x.z.m,x.z.a)])):tr('Finish a shooting series to see your stats.','Completa una serie de tiros para ver tus estadísticas.');
 }
 const roleText=()=>L.pos.map((v,i)=>v+' · '+positions()[i]);
 function club(){
  $('myCode').value=D.last?L.playerCode(D.last):'';
  $('myCode').placeholder=tr('Complete 10 shots first','Completa 10 tiros primero');
  $('myCode').hidden=!D.last;$('copyPlayer').hidden=!D.last;
  $('codeInfo').textContent=D.last?tr('Last series · ','Última serie · ')+D.last.n+' · '+L.pos[D.last.p]+' · #'+D.last.a[5]:$('myCode').placeholder;
  select('tactic',tactics(),+$('tactic').value||0);
  select('sideName',L.clubs,$('sideName').value===''?D.club:+$('sideName').value);
  for(let i=0;i<5;i++)$('slotName'+i).textContent=roleText()[i];
  explain();
 }
 const explain=()=>{$('planDetail').textContent=tr(['Extra space for PF and C.','Extra space for PG and SG.','Even spacing across all five roles.'],['Más espacio para el ala-pívot y el pívot.','Más espacio para los dos exteriores.','Espacios para las cinco posiciones.'])[+$('tactic').value]};
 $('slots').innerHTML=L.pos.map((p,i)=>'<label><span id="slotName'+i+'"></span><input id="slot'+i+'" type="text" maxlength="60" autocomplete="off" placeholder="CTC1-…"><small id="detail'+i+'"></small></label>').join('');
 const inspect=()=>L.pos.map((_,i)=>{const p=L.parse($('slot'+i).value);$('detail'+i).textContent=p?.n?p.n+'  #'+p.a[5]+' · '+L.pos[p.p]:$('slot'+i).value?'×':'';return p?.n?p:null});
 $('slots').oninput=()=>{inspect();$('clubMsg').textContent=''};
 $('tactic').onchange=explain;
 $('buildTeam').onclick=()=>{
  persist();const a={c:+$('sideName').value,t:+$('tactic').value,v:S.vibe,seed:D.seed,f:inspect()};
  if(!L.teamOK(a)){$('teamA').value='';label('clubMsg','Use five valid codes with different nicknames.','Usa cinco códigos válidos con apodos distintos.');return}
  const prior=L.parse($('teamA').value);
  if(prior?.f&&prior.f.every((p,i)=>L.playerCode(p)===L.playerCode(a.f[i])))a.seed=prior.seed;
  $('teamA').value=L.teamCode(a);label('clubMsg','Team A ready. Add the opposing team below.','Equipo A listo. Añade el rival abajo.');
 };
 $('demo').onclick=()=>{
  const a=L.demo(0),b=L.demo(1);
  a.f.forEach((p,i)=>$('slot'+i).value=L.playerCode(p));inspect();$('tactic').value='0';$('sideName').value='0';explain();
  $('teamA').value=L.teamCode(a);$('teamB').value=L.teamCode(b);$('clubMsg').textContent='';$('match').scrollIntoView({block:'end'});
 };
 $('match').onclick=()=>{
  const a=L.parse($('teamA').value),b=L.parse($('teamB').value);
  if(!L.teamOK(a)||!L.teamOK(b)||L.teamCode(a)===L.teamCode(b)){label('matchMsg','Enter two different team codes.','Introduce dos códigos de equipo distintos.');return}
  $('matchMsg').textContent='';startTeam(a,b);
 };
 for(const [id,field] of [['copyPlayer','myCode'],['copyTeam','teamA']])$(id).onclick=async()=>{
  const e=$(field);if(!e.value){label('matchMsg','Build your team first.','Crea tu equipo primero.');return}
  e.focus();e.select();let ok=false;
  try{await navigator.clipboard.writeText(e.value);ok=true}catch{try{ok=document.execCommand('copy')}catch{}}
  $(id).textContent=ok?tr('Copied','Copiado'):tr('Select and copy','Selecciona y copia');
 };
 const words={
 career:['Cup','Copa'],duel:['Quick duel','Duelo rápido'],toClub:['Teams','Equipos'],toStats:['Stats','Estadísticas'],toTrain:['Training','Entreno'],toEdit:['Player','Jugador'],toCode:['Challenge code','Código de reto'],restartCup:['New cup','Nueva copa'],roadTitle:['Road to the final','Camino a la final'],statTitle:['Last 50 series','Últimas 50 series'],trainH:['Training log','Registro de entreno'],trainP:['Enter today’s totals. Every 10 makes widen the timing window until midnight. Each daily cap earns one skill level, up to 5 over 30 logged sessions.','Introduce el total del día. Cada 10 canastas amplían el margen hasta medianoche. Cada máximo diario suma un nivel, hasta 5 en 30 sesiones.'],log:['Confirm session','Confirmar sesión'],teamTitle:['Starting five','Quinteto titular'],copyPlayer:['Copy player code','Copiar código de jugador'],demo:['Load example lineups','Cargar quintetos de ejemplo'],buildTeam:['Build team A','Crear equipo A'],copyTeam:['Copy team A','Copiar equipo A'],match:['Watch club duel','Ver duelo de clubes'],teamCodes:['Team lineup tools','Herramientas de equipo'],instructions:['Each code includes a nickname, avatar settings, skills and shot timing. Share only with your coach.','Cada código incluye apodo, avatar, habilidades y ritmo. Compártelo solo con tu entrenador.'],coachTitle:['Coach’s board','Pizarra del entrenador'],coachHelp:['Paste a player code in each position. Both sides take ten shots. Tactics and skills affect the timing.','Pega un código por posición. Cada equipo lanza diez veces. La táctica y las habilidades influyen en el ritmo.'],teamLabelA:['Team A','Equipo A'],teamLabelB:['Team B','Equipo B'],tacLabel:['Offense','Ataque'],clubLabel:['Jersey style','Camiseta'],playerClub:['Club colors','Colores del club'],roleLabel:['Position','Posición'],traitLabel:['Playing style','Estilo de juego'],boxTitle:['Box score','Estadísticas'],shotTitle:['Shot chart','Mapa de tiro'],storage:['Storage full. Progress is temporary.','Sin espacio. El progreso es temporal.'],helpTitle:['Scoring','Puntuación'],roadBack:['Menu','Menú']};
 function render(mode,rival,fin){
  Object.entries(words).forEach(([id,m])=>label(id,...m));
  $('helpText').textContent=tr('Six attempts inside the arc (2 PTS), four behind it (3 PTS). CTC adds 1 per swish, 1 per make from the fourth in a row and 3 extra on the last basket. A tie requires a replay to advance.','Seis tiros de dos puntos y cuatro triples. CTC suma 1 por tiro limpio, 1 por acierto desde el cuarto seguido y 3 extra por la última canasta. Si empatas, repite para avanzar.');
  if(mode==='home')home(rival);
  if(mode==='road')road();
  if(mode==='edit')initClub();
  if(mode==='stats')stats();
  if(mode==='club')club();
  if(mode==='train'&&$('drills').dataset.lang!==S.lang){training();$('drills').dataset.lang=S.lang}
  if(mode==='end'&&fin){results(fin);if(fin.team)$('watch').textContent=tr('Watch team anthem','Ver himno del equipo')}
  const venue=mode==='road'?preview:mode==='train'?0:mode==='club'||mode==='end'&&fin?.team?3:quick?1:stage;
  if(!['game','clip','run','tour','recap'].includes(mode))World.venue(venue,S.lang);

 }
 $('teamCodes').onclick=()=>show('club');
 return {render,finish,training,card,position:()=>positions()[D.pos],init:real=>{quick=real;if(!quick)choose(L.rival(stage))},quick:()=>{quick=true},stage:()=>quick?null:stage};
};
