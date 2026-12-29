/* The menu: five places, one job each. Play · Modes · Player · Team · Phone.
   Home({...}) → {page(tab,at), open(a), result(g), title(tab)}. It only builds HTML from the parts it is given;
   season.js owns the state and answers the buttons. */
window.Home=o=>{
'use strict';
const {p,S,tr,esc,T,button,lost,ui,parts}=o;
const icon=ui.icon,pad=n=>String(n).padStart(2,'0');
const TABS=[
 ['tour',['Play','Jugar'],'M12 3a9 9 0 1 0 .1 0M3 12h18M12 3v18M5.500 6q6 6 0 12M18.500 6q-6 6 0 12'],
 ['gym',['Modes','Modos'],'M4 4h7v7H4ZM13 4h7v7h-7ZM4 13h7v7H4ZM13 13h7v7h-7Z'],
 ['me51',['Player','Jugador'],'M12 4a4 4 0 1 0 .1 0M4 21q0-8 8-8t8 8'],
 ['team51',['Team','Equipo'],'M12 3 4 6v6q0 7 8 9 8-2 8-9V6ZM9 12l2 2 4-4'],
 ['phone51',['Phone','Móvil'],'M7 2h10a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1M10 19h4']
];
const parent={route3:'tour',crew:'tour',online:'tour',hidden51:'gym',skills32:'me51',band:'team51'};
const subs={
 gym:[['Challenges','Retos'],['Practice','Entreno'],['Real training','Físico']],
 me51:[['Skills','Habilidades'],['Gear','Equipación'],['Records','Récords']],
 team51:[['Line-up','Plantilla'],['Market','Fichajes'],['Club','Club']],
 phone51:[['Feed','Feed'],['Ranking','Ranking'],['Music','Música'],['Options','Opciones']]
};
const at={gym:0,me51:0,team51:0,phone51:0};
const alias={care:['me51',1],skills51:['me51',0],shop51:['me51',1],market51:['team51',1],music51:['phone51',2],train51:['gym',1]};
/** a place named by a button → the tab to show */
function open(a){
 const [tab,sub]=alias[a]||(/^(gym|me51|team51|phone51)-\d$/.test(a)?[a.slice(0,-2),+a.slice(-1)]:[a]);
 if(sub!=null)at[tab]=Math.min(subs[tab].length-1,sub);
 return tab;
}
const dot=n=>n?'<u>'+(n>9?'9+':n)+'</u>':'';
function nav(tab){
 const on=parent[tab]||tab,free=Legend.points(p.legend),news=p.legend.unread||0;
 return '<nav class="nav51" aria-label="'+tr('Main menu','Menú')+'">'+TABS.map(([id,n,d])=>'<button data-do="'+id+'" '+(id===on?'class="on" aria-current="page"':'')+'>'+icon(d)+'<span>'+tr(...n)+'</span>'+dot(id==='me51'?free:id==='phone51'?news:0)+'</button>').join('')+'</nav>';
}
const names={route3:['Season map','Mapa'],crew:['Play online','Jugar online'],hidden51:['Hidden courts','Canchas ocultas'],care:['Gear','Equipación'],skills32:['Player card','Ficha'],band:['Captain','Capitán']};
function head(tab){
 const l=p.legend,back=parent[tab],n=back?tr(...names[tab]):tab==='tour'?ui.name():tr(...TABS.find(t=>t[0]===tab)[1]);
 return '<header class="head51">'+(back?button(back,'‹','back51" aria-label="'+tr('Back','Volver')):button('team51-0',ui.crest(undefined,36),'mine51" aria-label="'+tr('Your team','Tu equipo')))+
  '<h2>'+esc(n)+'<small>'+(tab==='tour'?tr('Level ','Nivel ')+Legend.level(l.xp)+' · '+ui.num(l.fans)+' '+tr('followers','seguidores'):back?tr(...TABS.find(t=>t[0]===back)[1]):tr('Level ','Nivel ')+Legend.level(l.xp))+'</small></h2>'+
  button('shop51','◈ '+p.coins,'cash51" aria-label="'+tr('Credits: ','Créditos: ')+p.coins)+CourtCoach.button+'</header>'+CourtCoach.box;
}
const chips=tab=>subs[tab]?'<div class="subs51" role="group">'+subs[tab].map((n,i)=>'<button data-do="'+tab+'-'+i+'" '+(at[tab]===i?'class="on" aria-current="true"':'')+'>'+tr(...n)+'</button>').join('')+'</div>':'';
/** one line that leads somewhere */
const row=(a,d,title,sub,right='›',cls='',off=false)=>button(a,icon(d)+'<span>'+title+'<small>'+sub+'</small></span><b>'+right+'</b>','row51 '+cls,off);
const SKY={clear:'M12 7a5 5 0 1 0 .1 0M12 1v2M12 21v2M1 12h2M21 12h2M4 4l1.500 1.500M18.500 18.500 20 20M20 4l-1.500 1.500M5.500 18.500 4 20',rain:'M7 15a4 4 0 0 1 0-8 6 6 0 0 1 11 1 3.500 3.500 0 0 1 0 7M8 18l-1 3M12 18l-1 3M16 18l-1 3',snow:'M12 2v20M3 7l18 10M21 7 3 17',fog:'M4 8h16M6 12h14M4 16h12M8 20h12',wind:'M3 9h11a3 3 0 1 0-3-3M3 13h16a3 3 0 1 1-3 3M3 17h8'};
const sky=k=>'<span class="sky51">'+icon(SKY[k])+tr(...Weather.kinds[k].name)+'</span>';
const dots=()=>'<div class="road51" role="img" aria-label="'+tr('Match ','Partido ')+(p.round+1)+'/30">'+Array.from({length:30},(_,j)=>'<i class="'+(j<p.round?'won':j===p.round?'now':'')+(Journey.starts.includes(j)?' gate':'')+'"></i>').join('')+'</div>';
const lengths=()=>'<div class="len51" role="group" aria-label="'+tr('Match length','Duración')+'"><span>'+tr('Play to','Se juega a')+'</span>'+Legend.LENGTH.map((n,i)=>'<button data-do="l51-len-'+i+'" class="'+(p.legend.length===i?'on':'')+'" aria-pressed="'+(p.legend.length===i)+'">'+n+'</button>').join('')+'</div>';
/** what the next opponent does and what they know about you */
function scout(i,playIn){
 const foe=Rival.team(i,.5,playIn?1:0),known=Rival.plan(Rival.read(Rival.load(p.legend.habits),Rival.load(),.75));
 return '<div class="scout51"><p><b>'+tr(...foe.tactic.tag)+'</b> '+tr(...foe.tactic.tip)+'</p>'+(known==='none'?'':'<p class="know51">'+icon('M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12M12 9a3 3 0 1 0 .1 0')+'<span>'+tr(...Rival.plans[known])+'</span></p>')+'</div>';
}
function quickLinks(){return '<div class="tiles51">'+
  tile('crew','M2 9Q12 0 22 9M6 13Q12 7 18 13M9 17Q12 14 15 17M12 19.500a.5.5 0 1 0 .1 0',tr('Online','Online'),tr('Real people','Gente real'),'live51t')+
  tile('daily51','M4 5h16v15H4ZM4 9h16M8 2v4M16 2v4M10 14l2 2 3-4',tr('Court of the day','Pista del día'),Daily.today(p))+'</div>'}
function play(){
 const i=parts.stage(),win=p.round===T.total;
 const done=p.legend.cameraDate===T.dateId();
 let html=parts.notice()+quickLinks();
 const daily=row('real','M3 6h12v12H3ZM15 10l6-3v10l-6-3',done?tr('Camera training ✓','Cámara ✓'):tr('Train on camera','Entrena con cámara'),
  done&&p.legend.cameraDays%3===0?tr('Skill point earned','Punto ganado'):(p.legend.cameraDays%3)+' / 3 '+tr('days for +1 skill point','días para +1 punto de habilidad'),done?'✓':'›');
 if(Journey.pending(p)>=0)return html+parts.journal.event();
 if(win)return html+daily+'<section class="match51 champ51"><small>★ '+p.cups+'</small><h2>'+tr('World champions','Campeones del mundo')+'</h2></section>'+parts.journal.ending()+
  button('plus51',tr('New Game+','Nueva partida+')+'<small>'+tr('Same player, stronger world, 2 extra skill points','Mismo jugador, mundo más duro, 2 puntos extra')+'</small>','go',p.legend.loop>=9)+
  button('again',tr('New season, same difficulty','Nueva temporada, misma dificultad'))+tiles();
 const kind=parts.weather(i),foe=p.journey.route?Journey.opponent(p,i):T.clubs[i],place=Destinations.at(i,S.lang);
 html+='<section class="match51"><header><span>'+(p.journey.route?tr('Play-in','Repesca'):parts.title(i))+' · '+parts.chapter(Journey.chapter(i))+'</span>'+(kind==='clear'?'':sky(kind))+'</header>'+
  '<div class="vs51"><div>'+ui.crest(undefined,58)+'<b>'+esc(ui.name())+'</b></div><i>VS</i><div>'+parts.night.crest(i)+'<b>'+esc(foe)+'</b></div></div>'+
  '<small class="place51">'+esc(place.label)+'</small>'+
  button('match',tr('Play','Jugar')+' ▶','go',lost())+
  (kind==='clear'?'':'<p class="tip51">'+tr(...Weather.kinds[kind].tip)+'</p>')+
  scout(i,!!p.journey.route)+dots()+(p.journey.route?'':lengths())+'</section>';
 return html+daily+parts.journal.route()+
  (District.pending(p.district)>=0?row('press45','M4 5h16v11H9l-5 4Z',tr('A decision is waiting','Hay una decisión pendiente'),tr('Your answer changes your career','Tu respuesta cambia tu carrera'),'●','glow51'):'')+tiles();
}
const nodes=n=>n+' '+tr(n===1?'skill point to spend':'skill points to spend',n===1?'punto para gastar':'puntos para gastar');
function tiles(){
 const free=Legend.points(p.legend),found=p.legend.found.filter(Boolean).length;
 return (free?row('skills51','M13 2 5 14h6l-1 8 9-13h-7Z',nodes(free),tr('Make your player better','Mejora a tu jugador'),'›','glow51'):'')+
  '<div class="tiles51">'+
  tile('route3','M9 4 3 6v14l6-2 6 2 6-2V4l-6 2ZM9 4v14M15 6v14',tr('Season map','Mapa'),(Math.min(p.round+1,30))+' / 30')+
  tile('hidden51','M12 3a7 7 0 1 0 .1 0M17 17l4 4M10 8q3-2 4 .500 0 1.500-2 2v1M12 14v.2',tr('Hidden courts','Ocultas'),found+' / '+Legend.secrets.length)+'</div>';
}
const tile=(a,d,title,sub,cls='')=>button(a,icon(d)+'<span>'+title+'<small>'+sub+'</small></span>','tile51 '+cls);
const Daily={today(){const n=DailyCourt.today?DailyCourt.today():T.dateId(),m=DailyCourt.done(p,n);return m?DailyCourt.total(m)+' / '+DailyCourt.MAX:tr('Ready','Lista')}};
function modes(){
 const n=p.night,found=p.legend.found.filter(Boolean).length;
 return parts.daily()+'<h3>'+tr('Beat your record','Supera tu récord')+'</h3>'+
  row('race46','M12 3a9 9 0 1 0 .1 0M12 7v5l4 2',tr('Shot race','Reto de tiro'),n.best.length?tr('Best ','Récord ')+GameNight.points(n.best)+' / 18':tr('12 shots from 6 spots','12 tiros desde 6 zonas'),'▶','',lost())+
  row('rim47','M4 8h16M6 8l2 12h8l2-12M12 1v5M9 4l3 3 3-3',tr('Rim lab','Laboratorio del aro'),n.rim==null?tr('Layups and dunks, with replays','Bandejas y mates con repetición'):tr('Best ','Récord ')+n.rim+' / 12','▶','',lost())+
  row('old','M8 3a6 6 0 1 0 .1 0M16 9a6 6 0 1 1-.1 0',tr('Shooting duel','Duelo de tiro'),tr('10 shots, then challenge a friend','10 tiros y reta a un amigo'),'▶')+
  '<h3>'+tr('Something different','Algo distinto')+'</h3>'+
  row('studio43','M3 6h18v12H3ZM10 9l5 3-5 3ZM8 21h8',tr('After Hours','After Hours'),tr('Ghost DNA, Pass It On, Break My Ghost','Ghost DNA, Pass It On, Break My Ghost'))+
  row('captain','M5 3h14v18H5ZM8 7h8M8 11h5M9 16l2 2 4-4',tr('Be the coach','Sé el entrenador'),tr('You call the plays, the team runs them','Tú mandas las jugadas, el equipo juega'),'▶','',lost())+
  row('hidden51','M12 3a7 7 0 1 0 .1 0M17 17l4 4M10 8q3-2 4 .500 0 1.500-2 2v1M12 14v.2',tr('Hidden courts','Canchas ocultas'),found+' / '+Legend.secrets.length+' '+tr('found','encontradas'));
}
function hidden(){
 return '<p class="tip51">'+tr('They are on no map. Each one opens in its own way and has a rival nobody talks about.','No salen en ningún mapa. Cada una se abre a su manera y guarda un rival del que nadie habla.')+'</p>'+
  Legend.secrets.map((s,i)=>{const n=p.legend.found[i];return '<section class="secret51 s'+i+(n?'':' shut')+'"><span>'+(n?tr(...s.city):tr('Hidden','Oculta'))+'</span><h3>'+(n?tr(...s.name):'? ? ?')+'</h3>'+
   (n?'<p>'+tr('Rival: ','Rival: ')+s.rival+(n>1?' · <b>'+tr('Beaten ✓','Vencido ✓')+'</b>':'')+'</p>'+(s.weather==='clear'?'':sky(s.weather))+button('secret51-'+i,n>1?tr('Play again','Repetir')+' ▶':tr('Challenge them','Desafiar')+' ▶','main51',lost()):'<p>'+tr(...s.hint)+'</p>')+'</section>'}).join('');
}
const pages={
 tour:play,hidden51:hidden,
 gym:()=>[modes,parts.practice,parts.real][at.gym](),
 me51:()=>(at.me51===0?'<div class="who51">'+ui.photo()+'<div><b>'+esc(S.name)+'</b><small>#'+S.av[5]+' · '+tr('level ','nivel ')+Legend.level(p.legend.xp)+'</small></div>'+button('player',tr('Edit look','Editar aspecto'),'main51')+button('skills32',tr('Card','Ficha'))+'</div>':'')+[ui.tree,parts.gear,ui.records][at.me51](),
 team51:()=>[ui.lineup,ui.market,parts.club][at.team51](),
 phone51:()=>[ui.feed,ui.ranking,parts.music,parts.options][at.phone51](),
 route3:()=>parts.road(),skills32:()=>parts.journal.player(),band:()=>parts.band.page()
};
/** everything inside #tour, or null for a place built elsewhere */
function page(tab){
 const body=pages[tab];
 return '<div class="page51">'+head(tab)+chips(tab)+(body?body():'<div id="crew28" class="col"></div>')+'</div>'+nav(tab);
}
/* ---- after a live match ---- */
function result(g){
 const win=g.score[0]>g.score[1],secret=g.secret,final=win&&!secret&&g.unlock&&g.round===T.total-1,word=ReedSays.pick(g,S.lang),pending=Journey.pending(p)>=0;
 let s='<section class="end51 '+(win?'won':'lost')+'"><small>'+esc(secret?tr(...Legend.secrets[secret-1].name):Destinations.at(g.round,S.lang).label)+(g.ot?' · '+tr('Overtime','Prórroga'):'')+'</small><h2>'+(final?'★ '+tr('World champions','Campeones del mundo'):win?tr('Victory','Victoria'):tr('Defeat','Derrota'))+'</h2>'+
  '<div class="vs51"><div>'+ui.crest(undefined,46)+'<b>'+esc(ui.name())+'</b></div><strong>'+g.score[0]+' : '+g.score[1]+'</strong><div>'+(secret?'<span class="ask51">?</span>':parts.night.crest(g.round))+'<b>'+esc(g.rival)+'</b></div></div></section>';
 if(word)s+='<div class="reed49"><i aria-hidden="true">R</i><p><small>'+tr('Coach Reed','Míster Reed')+'</small>'+esc(word)+'</p></div>';
 if(secret)s+=win?button('hidden51',tr('Hidden courts','Canchas ocultas'),'go'):button('retry',tr('Rematch','Revancha')+' ▶','go',lost());
 else if(final)s+=button('tour',tr('Lift the trophy','Alzar la copa'),'go');
 else if(!win||!g.unlock)s+=button('retry',tr('Rematch','Revancha')+' ▶','go',lost());
 else if(pending)s+=button('tour',tr('Read message · ','Leer mensaje · ')+Journey.events[Journey.pending(p)][1],'go');
 else s+=button('match',tr('Next · ','Siguiente · ')+T.clubs[parts.stage()]+' ▶','go',lost());
 s+=ui.gain(g)+parts.extras(g)+(final?parts.journal.ending():'')+(!win&&g.unlock&&!secret?parts.journal.route():'');
 return s+ui.box(g)+'<div class="pair">'+button('tour',tr('Menu','Menú'))+(secret?button('retry',tr('Again','Repetir'),'',lost()):button('film46',tr('Shot map','Mapa de tiros')))+'</div>';
}
const art={tour:null,gym:['GAME<br><i>MODES</i>','MODOS<br><i>DE JUEGO</i>'],me51:['MY<br><i>PLAYER</i>','MI<br><i>JUGADOR</i>'],team51:['MY<br><i>TEAM</i>','MI<br><i>EQUIPO</i>'],phone51:['MY<br><i>FANS</i>','MIS<br><i>FANS</i>'],hidden51:['OFF<br><i>THE MAP</i>','FUERA<br><i>DEL MAPA</i>'],route3:['ROAD<br><i>TO GOLD</i>','CAMINO<br><i>AL ORO</i>'],skills32:['PLAYER<br><i>CARD</i>','MI<br><i>FICHA</i>'],band:['TEAM<br><i>CAPTAIN</i>','GRAN<br><i>CAPITÁN</i>'],care:['MY<br><i>GEAR</i>','MI<br><i>EQUIPO</i>']};
return {page,open,result,row,title:tab=>art[tab]?tr(...art[tab]):tr('GAME<br><i>DAY</i>','DÍA DE<br><i>PARTIDO</i>'),tab:id=>at[id],parent:t=>parent[t]||t};
};

