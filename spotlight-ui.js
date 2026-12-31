window.SpotlightUI=({p,tr,esc,S,save,current,menu,go,begin,stage,lost})=>{
 const L=Spotlight,s=p.spotlight,txt=x=>tr(...x),dlg=document.createElement('dialog');
 dlg.id='rise44';dlg.setAttribute('aria-label','Spotlight');document.body.appendChild(dlg);
 let eventsOpen=false,route=0,tab=0,preview=0,note='';
 const labels=()=>tr(['Street','Team','Fans','Trust','Sponsors'],['Calle','Equipo','Fans','Confianza','Patrocinio']);
 const goals={
  handle:['Good crosses','Cambios buenos'],pass:['Good passes','Pases buenos'],shoot:['Shots made','Aciertos'],guard:['Stops','Defensas'],
  set:['Daily set','Serie diaria'],made:['Field goals','Canastas'],two:['Two-pointers','Dobles'],reb:['Rebounds','Rebotes'],ast:['Assists','Asistencias'],win:['Wins','Victorias']
 };
 const btn=(id,label,cls='',off=false)=>'<button type="button" class="'+cls+'" data-rise="'+id+'" '+(off?'disabled':'')+'>'+label+'</button>';
 const shop=DistrictUI(p,tr,btn,labels);
 let store=true;
 const lane=i=>txt(L.routes[i]),done=()=>s.paths.reduce((n,a)=>n+a.log.length,0);
 const ready=a=>a.k>=0&&a.value===L.offer(s,s.paths.indexOf(a),a.k).n;
 const extra=(i,k)=>L.events[i].name+' · '+txt(L.events[i].goals[k]);
 function syncRecap(){
  const target=document.querySelector('#recap .launch44');
  if(target)target.replaceWith(makeCard());
  const amount=document.querySelector('#recap .seasonHead .cash');
  if(amount)amount.textContent='◈ '+p.coins;
 }
 function cardResult(g){
  return card()+report(g);
 }
 function report(g){
  let out=shop.report(g);
  if(g.special){
   const {i,k,won}=g.special;
   out+='<b class="gain23">'+extra(i,k)+' · '+(won?'★ +20 ◈':tr('Try again','Reintentar'))+'</b>';
  }
  return out;
 }
 const card=()=>'<div class="launch44"><button data-do="rise44"><span>★ &nbsp; SPOTLIGHT</span><small>'+ (s.paths.some(ready)?tr('Collect reward','Cobrar premio'):done()+' / 9')+'</small></button>'+(District.pending(p.district)>=0?'<button data-do="press45">'+tr('Choose','Decide')+' ●</button>':'')+'<button data-do="market44">'+tr('Market','Tienda')+' ↗</button></div>';
 const names=()=>tr(['Contracts','Market','My story','Shot lab'],['Contratos','Tienda','Historia','Mi tiro']);
 function art(c){
  return '<svg viewBox="0 0 170 150" aria-hidden="true"><defs><radialGradient id="l44" cx=".28" cy=".2" r=".82"><stop stop-color="#fff5da"/><stop offset=".46" stop-color="'+c+'"/><stop offset="1" stop-color="'+c+'" stop-opacity=".46"/></radialGradient></defs><g stroke="'+c+'" fill="none" opacity=".55"><ellipse cx="92" cy="85" rx="81" ry="38" transform="rotate(-38 92 85)"/><circle cx="92" cy="77" r="72" stroke-dasharray="2 5"/></g><g transform="rotate(-31 92 77)" fill="none" stroke="#101621" stroke-width="4"><circle cx="92" cy="77" r="54" fill="url(#l44)"/><path d="M92 23Q68 77 92 131M38 77Q93 100 146 77M55 38C94 74 53 89 53 114M127 36C85 58 99 104 126 119"/></g><path fill="#fff6de" d="M34 22l3 13 13 4-13 3-3 13-4-13-13-3 13-4zM145 96l3 10 10 3-10 3-3 10-3-10-10-3 10-3z"/></svg>';
 }
 function hero(title,line,c){
  return '<header style="--shine:'+c+'">'+art(c)+'<small>CTC &nbsp; / &nbsp; '+esc(S.name)+' &nbsp; #'+S.av[5]+'</small><h2>'+title+'</h2><b>'+line+'</b></header>';
 }
 const where=x=>x.metric==='set'?tr('Real training','Entreno físico'):Tour.drill.includes(x.metric)?tr('Practice','Entrenar'):tr('Career · team total','Carrera · equipo');
 const task=x=>where(x)+' · '+txt(goals[x.metric]);
 const title=(i,j,k)=>txt(L.acts[i][j][k+3].name);
 const effects=x=>'<small>+ '+x.pay+' ◈ &nbsp; +8 '+labels()[x.up]+' &nbsp; −3 '+labels()[x.down]+'</small>';
 const meter=(v,n)=>'<div class="rail"><i style="width:'+100*v/n+'%"></i></div>';
 // The last choice controls the next scene, including the final message.
 const scenes=[
  [
   [['Your jumper drew a crowd. The scout wants one more look.','Tu tiro atrajo al público. El ojeador quiere verte otra vez.'],['King passed the ball away. The scouts noticed your defense.','King soltó el balón. Los ojeadores vieron tu defensa.']],
   [['Your range earned a camp invite. Reed calls during warm-up.','Tus dobles te abrieron el campus. Reed llama al calentar.'],['You held the paint. The city wants a rematch tonight.','Dominaste la zona. La ciudad quiere la revancha esta noche.']],
   [['Reed gives you the keys. Tomorrow you lead the morning session.','Reed te da las llaves. Mañana diriges el entreno.'],['King signs the game ball. The next challenger is already waiting.','King firma el balón. Ya espera el siguiente rival.']]
  ],[
   [['Your crossover is trending. CTC TV wants to know who taught you.','Tu cambio es viral. CTC TV pregunta quién te enseñó.'],['The pass went viral. The receiver never made the cut.','Tu pase se hizo viral. El receptor quedó fuera del vídeo.']],
   [['A billboard goes up with your face. Orbit wants a full tour.','Tu foto aparece en un cartel. Orbit quiere una gira.'],['The crew interview sold out the gym. Orbit wants a closing act.','La entrevista llenó el gimnasio. Orbit busca un cierre de gira.']],
   [['Orbit prints your number on the first run. You sign the first ball for Reed.','Orbit imprime tu número. Firmas el primer balón para Reed.'],['The crowd chants your name before the lights come on.','El público canta tu nombre antes de que se enciendan las luces.']]
  ],[
   [['The rookies start looking up before they dribble.','Los novatos levantan la vista antes de botar.'],['Your workout caught on. The whole block turns up.','Tu rutina se hizo popular. Vino todo el barrio.']],
   [['Your second unit finally stops the starters. They want their own gym.','Los suplentes frenaron a los titulares. Quieren su propio gimnasio.'],['Your clinic filled the park. The kids ask when you’re coming back.','Tu taller llenó el parque. Los chicos preguntan cuándo vuelves.']],
   [['A new generation wears your colours. The youngest player takes the first shot.','Otra generación lleva tus colores. El más joven tira primero.'],['The court belongs to the players. They vote for you as their first captain.','La cancha es de los jugadores. Te eligen primer capitán.']]
  ]
 ];
 function contracts(){
  const i=route,a=s.paths[i],j=a.log.length,row=L.acts[i][j],x=L.offer(s,i,a.k);
  let html=hero(lane(i),j===3?'★ '+title(i,2,a.log[2]):tr('Contract ','Contrato ')+(j+1)+' / 3',L.colors[i])+
   '<div class="row">'+s.paths.map((r,n)=>btn('route-'+n,lane(n)+'<small>'+(ready(r)?'★ ':r.k>=0?'● ':'')+r.log.length+'/3</small>',i===n?'on':'')).join('')+'</div>';
  if(s.hint)html+='<aside>'+btn('hint','×')+tr('Take one offer per path. Play all three at once. Reputation affects your season. Gear stays yours.','Acepta una oferta por camino. Puedes seguir los tres. La reputación afecta a la temporada. Conservas el equipo.')+'</aside>';
  if(j)html+='<p class="scene44">'+txt(scenes[i][j-1][a.log[j-1]])+'</p>';
  if(!row)return html+'<h3>★ '+L.items[4+i][0]+'</h3><p>'+tr('Your signature ball is ready.','Tu balón exclusivo está listo.')+'</p>'+btn('item-'+(4+i),tr('See reward','Ver premio'),'main');
  if(j)html+='<small>↳ '+title(i,j-1,a.log[j-1])+' · '+(a.log[j-1]===0?tr('First offer −1 action · second +4 ◈','Primera −1 acción · segunda +4 ◈'):tr('First offer +4 ◈ · second −1 action','Primera +4 ◈ · segunda −1 acción'))+'</small>';
  html+='<h3>'+row[0]+'</h3><p>'+tr(row[1],row[2])+'</p>';
  if(x){
   const ok=ready(a);
   return html+'<article><b>'+txt(x.name)+'</b>'+effects(x)+meter(a.value,x.n)+task(x)+' · '+a.value+'/'+x.n+'</article>'+
    btn(ok?'claim':'play',ok?tr('Collect reward','Cobrar premio'):x.metric==='set'?tr('Open training','Abrir entrenamiento'):Tour.drill.includes(x.metric)?tr('Start drill','Entrenar'):tr('Go to career','Ir a carrera'),'main')+
    (ok?'':btn('switch',tr('Cancel contract · reset progress','Cancelar contrato · perder progreso'),'quiet'));
  }
  return html+[0,1].map(k=>{
   const y=L.offer(s,i,k);return btn('take-'+k,'<strong>'+txt(y.name)+' ↗</strong><span>'+task(y)+' × '+y.n+'</span>'+effects(y),'choice');
  }).join('')+'<small>'+tr('Reward includes reputation changes shown above.','El premio incluye los cambios de reputación indicados.')+'</small>';
 }
 function specials(){
  return '<h3>'+tr('Crossover events','Eventos cruzados')+'</h3><small>'+tr('Finish a contract on each linked path. Meet one team goal in a single career game for a medal and 20 ◈. Retry for free.','Completa un contrato en cada camino indicado. Cumple un objetivo de equipo en un partido para ganar una medalla y 20 ◈. Reintentos gratis.')+'</small>'+
   L.events.map((e,i)=>{
    const medal=s.medals[i],open=L.unlocked(s,i),live=s.ticket?.[0]===i;
    const prompt=medal>=0?'★ '+txt(e.goals[medal]):live?'● '+txt(e.goals[s.ticket[1]]):e.pair.map(lane).join(' + ');
    return '<article><b>'+e.name+'</b>'+prompt+
     (live?btn('career',tr('Go to career','Ir a carrera'),'main')+btn('drop',tr('Leave event','Salir del evento'),'quiet'):
      !open||medal>=0||s.ticket?'':e.goals.map((goal,k)=>btn('enter-'+(2*i+k),txt(goal)+' ↗')).join(''))+'</article>';
   }).join('');
 }
 function market(){
  const j=preview,[name,cost,r,n,c]=L.items[j],ok=L.available(s,j),own=s.owned[j],worn=k=>k===s.trim||k===s.ball&&!p.night.daily?.wear,active=worn(j);
  const color=j<7?c?.[2]||'#ff8547':c||'#a3b8c5';
  const need=ok?'':lane(r)+' · '+s.paths[r].log.length+'/'+n;
  const label=active?tr('Equipped','En uso'):own?tr('Equip','Usar'):!ok?need+' ↗':p.coins<cost?tr('Missing ','Faltan ')+(cost-p.coins)+' ◈':tr('Buy & equip · ','Comprar y usar · ')+cost+' ◈';
  const grid=(from,end)=>'<div class="rack">'+L.items.slice(from,end).map(([m,price,,,t],q)=>{
   const k=q+from;
   return btn('item-'+k,'<i class="'+(k<7?'orb':'trim')+'" style="--ink44:'+(k<7?t?.[2]||'#ff8547':t||'#9db7c7')+'"></i>'+m+'<small>'+(s.owned[k]?worn(k)?'✓':tr('Owned','Tuyo'):!L.available(s,k)?lane(L.items[k][2]):price+' ◈')+'</small>',j===k?'on':'');
  }).join('')+'</div>';
  return '<div class="row">'+btn('store',tr('Store','Tienda'),store?'on':'')+btn('gear',tr('Balls & frames','Balones y marcos'),!eventsOpen&&!store?'on':'')+btn('events',tr('Events','Eventos')+' · '+s.medals.filter(m=>m>=0).length+'/3',eventsOpen?'on':'')+'</div>'+(store?shop.shelf():eventsOpen?specials():hero(name,j<7?tr('Career ball','Balón de carrera'):tr('Profile frame','Marco de perfil'),color)+
   (j>=7?'<article style="border-color:'+color+';box-shadow:inset 4px 0 '+color+'">'+esc(S.name)+' &nbsp; #'+S.av[5]+'</article>':'')+
   btn(ok?'wear':'route-'+r,label,'main',active||ok&&!own&&cost>p.coins)+
   '<small>'+tr('Cosmetic only · earn credits by playing.','Solo estética · gana créditos jugando.')+'</small><h3>'+tr('Ball collection','Balones')+'</h3>'+grid(0,7)+'<h3>'+tr('Profile frames','Marcos')+'</h3>'+grid(7,11));
 }
 function story(){
  return hero(done()===9?tr('Triple crown','Triple corona'):tr('My story','Historia'),done()+' / 9',L.items[s.trim][4]||L.colors[route])+
   '<div class="stats">'+p.journey.rep.map((v,k)=>'<span>'+labels()[k]+'<b>'+v+'</b></span>').join('')+'</div>'+
   shop.press()+s.paths.map((a,i)=>'<article style="border-left:4px solid '+L.colors[i]+'"><b>'+lane(i)+'</b>'+
    a.log.map((k,j)=>'<p>✓ '+title(i,j,k)+'</p>').join('')+(a.k>=0?'<p>● '+title(i,a.log.length,a.k)+' · '+a.value+'/'+L.offer(s,i,a.k).n+'</p>':'')+
    btn('route-'+i,a.log.length===3?'★ '+L.items[4+i][0]:tr('Open','Abrir')+' ↗','quiet')+'</article>').join('');
 }
 function lab(){
  const f=p.spotlight.shot;
  let html=hero(tr('Shot lab','Mi tiro'),tr('Last jump shot','Último tiro en suspensión'),'#8fc5ff');
  if(f){
   const [length,angle,peak,result,...h]=f,points=h.map((y,i)=>(12+i*14)+','+(159-y*.21)).join(' ');
   html+='<article><b>'+tr(['Early','Late','Basket','Swish'],['Pronto','Tarde','Canasta','Limpia'])[result]+'</b>'+
    '<svg class="plot" viewBox="0 0 310 168"><path stroke="#33465d" d="M10 159H300M10 95H300M10 31H300"/><path stroke="#ff7850" stroke-width="4" d="M276 95h30"/><polyline fill="none" stroke="#83efd3" stroke-width="3" points="'+points+'"/></svg>'+
    '<div class="stats"><span>'+tr('Distance','Distancia')+'<b>'+length/100+' m</b></span><span>'+tr('Release','Salida')+'<b>'+angle+'°</b></span><span>'+tr('Apex','Altura')+'<b>'+peak/100+' m</b></span></div></article>'+
    '<p>'+tr(['Wait a little longer for gold.','Release a little earlier.','Find the middle of the gold zone.','Clean make. Repeat the rhythm.'],['Espera un poco más.','Suelta un poco antes.','Busca el centro dorado.','Tiro limpio. Repite el ritmo.'])[result]+'</p>';
  }else html+='<p>'+tr('Take a jump shot in practice or career to see its flight here.','Tira en entrenamiento o carrera para ver la trayectoria aquí.')+'</p>';
  return html+btn('shoot',tr('Spot shooting','Tiro por zonas')+' ↗','main',lost());
 }
 function draw(){
  dlg.style.setProperty('--ac',L.colors[route]);
  dlg.innerHTML='<div class="top44"><b>★ SPOTLIGHT</b><span>'+p.coins+' ◈</span>'+btn('exit','×')+'</div><nav>'+names().map((n,i)=>btn('tab-'+i,n,tab===i?'on':'')).join('')+'</nav><div class="body44"><div role="status">'+note+'</div>'+[contracts,market,story,lab][tab]()+'</div>';
  for(const button of dlg.querySelectorAll('[data-rise=exit],[data-rise=hint],[data-rise=tips]'))button.setAttribute('aria-label',tr('Close','Cerrar'));
  if(!dlg.open)dlg.showModal();
  dlg.querySelector('.body44').scrollTop=0;
 }
 function open(t=0){
  tab=t;note='';store=true;eventsOpen=false;preview=s.ball;
  const i=s.paths.findIndex(ready);if(i>=0)route=i;else if(s.paths[route].log.length===3)route=Math.max(0,s.paths.findIndex(a=>a.log.length<3));
  draw();
 }
 dlg.onclick=e=>{
  const b=e.target.closest('[data-rise]');if(!b||b.disabled)return;
  const [cmd,arg]=b.dataset.rise.split('-'),k=Number(arg),a=s.paths[route];
  if(cmd==='exit'){dlg.close();return}
  if(!current()){dlg.close();return}
  note='';
  if(cmd==='tab')tab=k;
  else if(cmd==='route'){route=k;tab=0}
  else if(cmd==='item'){preview=k;tab=1;store=false;eventsOpen=false}
  else if(cmd==='store'||cmd==='events'||cmd==='gear'){store=cmd==='store';eventsOpen=cmd==='events'}
  else if(cmd==='drill'){if(!lost()){dlg.close();begin(Tour.drill[k],stage())}return}
  else if(cmd==='career'){dlg.close();go('tour');return}
  else if(cmd==='play'||cmd==='shoot'){
   const m=cmd==='shoot'?'shoot':L.offer(s,route,a.k).metric;
   dlg.close();if(Tour.drill.includes(m))begin(m,stage());else go(m==='set'?'gym':'tour');return;
  }else if(cmd==='switch'){
   b.dataset.rise='cancel';b.textContent=tr('Confirm cancellation','Confirmar cancelación');return;
  }else{
   note=shop.handle(cmd,k);
   if(cmd==='enter')L.enter(s,k>>1,k%2);
   if(cmd==='drop')s.ticket=null;
   if(cmd==='hint')s.hint=false;
   if(cmd==='cancel'){a.k=-1;a.value=0}
   if(cmd==='take')L.choose(s,route,k,a.log.length);
   if(cmd==='wear'&&L.wear(p,preview)){note='✓ '+L.items[preview][0];if(preview<7&&p.night.daily)p.night.daily.wear=false}
   if(cmd==='claim'){
    const x=L.offer(s,route,a.k);
    if(L.claim(p,route))note='✓ '+txt(x.name)+' +'+x.pay+' ◈';
   }
   if(!save()){dlg.close();return}
  }
  draw();
 };
 function makeCard(){const el=document.createElement('div');el.innerHTML=card();return el.firstChild}
 dlg.onclose=()=>{if(!document.getElementById('tour').hidden)menu();else if(!document.getElementById('recap').hidden)syncRecap()};
 return {card,open,cardResult,report,mission:()=>s.ticket?'<small class="gain23">★ '+extra(...s.ticket)+'</small>':''};
};
