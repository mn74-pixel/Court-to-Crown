/* Screens for the long career: skill tree, own team and market, phone, ranking, records and trophies.
   Every function returns HTML; act() answers the buttons. The rules live in legend.js. */
window.LegendUI=({p,S,tr,esc,button,save,again,ask,opponent,day,note,mine=()=>{}})=>{
const L=Legend,l=()=>p.legend,lang=()=>S.lang==='es'?1:0,t=a=>a[lang()],num=n=>n>=1e6?(n/1e6).toFixed(1).replace('.0','')+' M':n>=10000?Math.floor(n/1000)+' k':String(n).replace(/\B(?=(\d{3})+(?!\d))/g,' ');
const go=(a,label,cls='',off=false,extra='')=>'<button type="button" data-do="l51-'+a+'" class="'+cls+'" '+(off?'disabled ':'')+extra+'>'+label+'</button>';
const icon=(d,cls='')=>'<svg viewBox="0 0 24 24" class="ic51 '+cls+'" aria-hidden="true">'+d.split('|').map(x=>'<path d="'+x+'"/>').join('')+'</svg>';
let node=-1,look=-1,mate=-1,own='';
/* ---- crest: shape, two colours, one sign ---- */
const SHAPE=['M32 2 60 11 56 44 32 62 8 44 4 11Z','M32 3A29 29 0 1 1 31.9 3Z','M32 2 58 17V47L32 62 6 47V17Z','M6 6H58V40Q58 52 32 62 6 52 6 40Z','M32 2 44 14 61 17 53 32 58 50 40 51 32 62 24 51 6 50 11 32 3 17 20 14Z','M10 5H54L61 32 54 59H10L3 32Z'];
const TINT=['#ffc241','#5cf5d3','#ff6a4d','#7fb0ff','#c79bff','#f4f1ea','#101a2e','#3ec46d'];
const SIGN=[
 'M32 16A16 16 0 1 1 31.9 16ZM16 32H48M32 16V48M21 21Q32 32 21 43M43 21Q32 32 43 43',
 'M35 12 20 35H31L28 52 45 28H34Z',
 'M14 24 24 32 32 17 40 32 50 24 46 46H18Z',
 'M32 13 37 26 51 27 40 36 44 50 32 42 20 50 24 36 13 27 27 26Z',
 'M32 12C38 22 46 26 46 38A14 14 0 0 1 18 38C18 32 22 29 24 24 27 27 28 29 29 31 32 25 32 19 32 12Z',
 'M18 48V28A14 14 0 0 1 46 28V48L41 43 36 48 32 43 28 48 23 43ZM26 27V31M38 27V31',
 'M12 42 22 22 30 34 37 18 52 42Z',
 'M32 14C44 14 50 22 50 22L46 38C44 46 32 52 32 52S20 46 18 38L14 22S20 14 32 14ZM25 28L31 31M39 28L33 31'
];
function crest(logo=l().logo,size=34){
 const a=TINT[logo[1]],b=TINT[logo[2]],line=[0,5,7].includes(logo[3]);
 return '<svg viewBox="0 0 64 64" width="'+size+'" height="'+size+'" class="crest51" aria-hidden="true"><path d="'+SHAPE[logo[0]]+'" fill="'+a+'" stroke="#ffffff" stroke-opacity=".85" stroke-width="2.5"/><path d="'+SHAPE[logo[0]]+'" fill="none" stroke="'+b+'" stroke-width="3.4" transform="translate(5.1 5.1) scale(.84)"/><path d="'+SIGN[logo[3]]+'" fill="'+(line?'none':b)+'" stroke="'+b+'" stroke-width="'+(line?3.2:1)+'" stroke-linejoin="round" stroke-linecap="round"/></svg>';
}
const name=()=>l().name||p.club||S.name;
/* ---- faces: painted after the page is up, one a frame, so a list of players never stutters ---- */
const face=(seed,size=52)=>'<canvas class="face51" width="'+size*2+'" height="'+size*2+'" style="width:'+size+'px;height:'+size+'px" data-face="'+seed+'" aria-hidden="true"></canvas>';
let queue=[],run=0;
function paint(root){
 queue=[...root.querySelectorAll('canvas[data-face]')];if(run)return;
 const next=()=>{const c=queue.shift();run=0;if(!c)return;if(c.isConnected&&!document.hidden){try{if(c.dataset.face<0)mine(c);else{const o=person(+c.dataset.face);World.chip(c,[...o.av,o.look],o.ex)}}catch{}}if(queue.length)run=requestAnimationFrame(()=>setTimeout(next,12))};
 if(queue.length)run=requestAnimationFrame(next);
}
/** the same face on the card, in the market and on the court */
const person=seed=>Looks.of(seed,S.av[3]);
const looks=team=>team.map(m=>({...m,look:person(m.seed)}));
/* ---- skill tree ---- */
const SKILL=[
 ['M12 3a9 9 0 1 0 .1 0M12 8a4 4 0 1 0 .1 0','M12 3c3 5 6 6 6 11a6 6 0 0 1-12 0c0-3 2-4 3-6 2 2 2 2 3-5','M3 19q9-22 18-4M17 15h4v-4','M12 2v20M3 7l18 10M21 7 3 17'],
 ['M3 17l6-6 4 4 8-9M15 6h6v6','M8 3v8a4 4 0 0 0 8 0V3M4 21h16','M4 20l6-7 3 3 3-9M16 7l4 4M3 13l4-2','M5 21V9h14v12M9 9V3h6v6M12 13v5'],
 ['M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12M12 9a3 3 0 1 0 .1 0','M12 3l2.7 5.8 6.3.7-4.7 4.3 1.3 6.2L12 17l-5.6 3 1.3-6.2L3 9.500l6.300-.7Z','M4 20C4 9 12 5 19 6M15 2l4 4-4 4M7 20h6','M12 2l2 7h7l-6 4 3 8-6-5-6 5 3-8-6-4h7Z'],
 ['M7 3v9l-3 5h7l2-5V3M13 12l5 5h3v3H4v-3','M4 8h16M6 8l2 12h8l2-12M12 2v4M9 4l3-2 3 2','M6 12V6a1.500 1.500 0 0 1 3 0v5V4a1.500 1.500 0 0 1 3 0v7V5a1.500 1.500 0 0 1 3 0v7V8a1.500 1.500 0 0 1 3 0v7q0 6-6 6-4 0-6-4l-3-5q2-2 3 0','M12 2 4 5v7q0 7 8 10 8-3 8-10V5ZM8 12h8'],
 ['M12 5v14M12 8Q5 5 4 13q0 7 4 6 4-1 4-6M12 8q7-3 8 5 0 7-4 6-4-1-4-6','M20 12a8 8 0 1 1-3-6M17 2v5h-5','M3 5h18v11H10l-5 4v-4H3ZM8 9h8M8 12h5','M13 2 5 14h6l-1 8 9-13h-7Z']
];
const X=[31,95.500,160,224.500,289],Y=[232,170,108,46];
function tree(){
 const o=l(),free=L.points(o),lines=[],dots=[];
 for(let b=0;b<5;b++){
  const c=L.branches[b][2],on=s=>o.tree[b*4+s]>0;
  lines.push('<path d="M160 292C160 262 '+X[b]+' 282 '+X[b]+' '+Y[0]+'" stroke="'+c+'" class="'+(on(0)?'on':'')+'"/>');
  for(let s=0;s<3;s++)lines.push('<path d="M'+X[b]+' '+Y[s]+'V'+Y[s+1]+'" stroke="'+c+'" class="'+(on(s+1)?'on':on(s)?'near':'')+'"/>');
  for(let s=0;s<4;s++){
   const i=b*4+s,n=L.nodes[b][s],lv=o.tree[i],can=L.can(o,b,s),state=lv===L.TOP?'max':lv?'some':L.open(o,b,s)?'open':'shut';
   dots.push('<button type="button" data-do="l51-node-'+i+'" class="node51 '+state+(can?' can':'')+(i===node?' sel':'')+'" style="--c:'+c+';left:'+X[b]/3.2+'%;top:'+Y[s]/3.2+'%" aria-pressed="'+(i===node)+'" aria-label="'+t([n[1],n[2]])+' '+lv+'/'+L.TOP+'">'+icon(SKILL[b][s])+'<i>'+[0,1,2].map(k=>'<u class="'+(k<lv?'on':'')+'"></u>').join('')+'</i></button>');
  }
 }
 const lvl=L.level(o.xp),from=L.need(lvl),to=L.need(lvl+1);
 return '<div class="lead51"><div><small>'+tr('Level','Nivel')+'</small><b>'+lvl+'</b></div><div class="xp51"><span>'+(free?free+tr(free===1?' skill point to spend':' skill points to spend',free===1?' punto para gastar':' puntos para gastar'):(to-o.xp)+' XP '+tr('to the next point','para el próximo punto'))+'</span><i><em style="width:'+Math.round(100*(o.xp-from)/(to-from))+'%"></em></i></div></div>'+
  '<div class="tree51" role="group" aria-label="'+tr('Skill tree','Árbol de habilidades')+'"><svg viewBox="0 0 320 320" aria-hidden="true">'+lines.join('')+'</svg>'+dots.join('')+'<span class="root51"><small>'+tr('Points','Puntos')+'</small>'+free+'</span></div>'+
  '<div class="names51">'+L.branches.map(b=>'<b style="color:'+b[2]+'">'+t(b)+'</b>').join('')+'</div>'+detail();
}
function detail(){
 if(node<0)return '<p class="tip51">'+tr('Tap a circle to see what it does. Skills grow from the bottom up. You get a point with every level.','Toca un círculo para ver qué hace. El árbol crece desde abajo. Cada nivel da un punto.')+'</p>';
 const b=node>>2,s=node%4,o=l(),n=L.nodes[b][s],lv=o.tree[node],cost=L.cost(s),open=L.open(o,b,s),short=L.points(o)<cost;
 const label=lv===L.TOP?tr('Fully learned','Aprendida del todo'):!open?tr('First learn: ','Antes aprende: ')+t([L.nodes[b][s-1][1],L.nodes[b][s-1][2]]):short?tr('You need ','Necesitas ')+cost+(cost===1?tr(' point',' punto'):tr(' points',' puntos')):tr('Learn · ','Aprender · ')+cost+(cost===1?tr(' point',' punto'):tr(' points',' puntos'));
 return '<section class="card51 pick51" style="--c:'+L.branches[b][2]+'"><header>'+icon(SKILL[b][s])+'<div><b>'+t([n[1],n[2]])+'</b><small>'+t(L.branches[b])+' · '+tr('level ','nivel ')+lv+'/'+L.TOP+'</small></div></header><p>'+t([n[3],n[4]])+'.</p>'+go('learn',label,'main51',!L.can(o,b,s))+'</section>'+
  (o.tree.some(Boolean)?go('forget',tr('Take all points back','Recuperar todos los puntos'),'link51'):'');
}
/* ---- team ---- */
const STAT=[['shoot','Shot','Tiro'],['handle','Handle','Bote'],['guard','Defence','Defensa'],['board','Boards','Rebote'],['speed','Speed','Velocidad']];
const bars=a=>'<div class="bars51">'+STAT.map(([k,en,es])=>'<span><small>'+tr(en,es)+'</small><i><em style="width:'+Math.round(a[k]*100)+'%"></em></i><b>'+Math.round(a[k]*100)+'</b></span>').join('')+'</div>';
const nature=a=>['aggression','iq','confidence','nerve'].map(k=>{const w=Rival.words[k][+(a[k]>=.5)][lang()];return '<span>'+w+'</span>'}).join('');
const feel=m=>m>=75?tr('Happy','Con ganas'):m>=50?tr('Fine','Bien'):m>=30?tr('Restless','Inquieto'):tr('Wants to leave','Quiere irse');
const row=(a,i,act,open,right,sub)=>'<button type="button" data-do="l51-'+act+'-'+i+'" class="man51" aria-expanded="'+open+'">'+face(a.seed)+'<span><b>'+esc(a.name)+'</b><small>'+sub+'</small></span>'+right+'</button>';
function lineup(){
 const o=l(),cards=o.squad.map((r,i)=>({a:L.person(r),i,on:o.pair.includes(i)})).sort((x,y)=>y.on-x.on||y.a.rate-x.a.rate);
 const pay=L.wages(o),line=c=>{
  const {a,i,on}=c,open=mate===i;
  return '<div class="slot51'+(on?' on':'')+(open?' open':'')+'">'+row(a,i,'mate',open,'<strong>'+a.rate+'</strong>',t(L.jobs[a.job])+' · “'+esc(a.nick)+'” · '+feel(a.mood))+
   (open?'<div class="more51">'+bars(a)+'<div class="chips52">'+nature(a)+'</div><p>'+tr('Can reach ','Puede llegar a ')+a.pot+' · '+(a.wage?tr('pay ','sueldo ')+a.wage+' ◈ '+tr('a match','por partido'):tr('plays for free, from your block','juega gratis, es de tu barrio'))+'</p><div class="pair">'+
    (on?'<em class="ok51">'+tr('Starts with you','Titular')+' ✓</em>':go('start-'+i,tr('Put in the line-up','Poner de titular'),'main51'))+(a.home?'':go('drop-'+i,tr('Release · +','Dejar ir · +')+Math.round(a.fee*.4)+' ◈','',o.squad.length<3))+'</div></div>':'')+'</div>'};
 return note()+editor()+'<h3>'+tr('On the court','En la pista')+'<small>'+tr('You + two','Tú + dos')+(pay?' · '+tr('pay ','sueldos ')+pay+' ◈':'')+'</small></h3>'+
  '<div class="slot51 on you51"><div class="man51">'+face(-1)+'<span><b>'+esc(S.name||tr('You','Tú'))+'</b><small>'+tr('Captain','Capitán')+' · '+tr('level ','nivel ')+L.level(o.xp)+'</small></span><strong>★</strong></div></div>'+
  cards.filter(c=>c.on).map(line).join('')+
  (cards.length>2?'<h3>'+tr('Bench','Banquillo')+'<small>'+o.squad.length+'/8</small></h3>'+cards.filter(c=>!c.on).map(line).join(''):'')+
  '<button type="button" data-do="team51-1" class="line51"><span>'+tr('Find new players','Buscar jugadores')+'</span><b>›</b></button>';
}
function editor(){
 const o=l(),lab=[tr('Shape','Forma'),tr('Main colour','Color principal'),tr('Second colour','Segundo color'),tr('Sign','Símbolo')];
 const pick=(k,count,draw)=>'<div class="swatch51" role="group" aria-label="'+lab[k]+'"><small>'+lab[k]+'</small><div>'+Array.from({length:count},(_,i)=>go('logo-'+k+'-'+i,draw(i),'',false,'aria-pressed="'+(o.logo[k]===i)+'" aria-label="'+lab[k]+' '+(i+1)+'"')).join('')+'</div></div>',with_=(k,v)=>o.logo.map((x,i)=>i===k?v:x);
 return '<details class="card51 club51"'+(own==='club'?' open':'')+'><summary>'+crest(undefined,58)+'<span><small>'+tr('Your team','Tu equipo')+'</small><b>'+esc(name())+'</b></span><i>'+tr('Edit','Editar')+'</i></summary>'+
  '<label for="name51">'+tr('Team name','Nombre del equipo')+'</label><div class="pair"><input id="name51" type="text" maxlength="15" value="'+esc(o.name)+'" placeholder="'+esc(p.club||'Crowns')+'" autocomplete="off">'+go('name',tr('Save','Guardar'),'main51')+'</div><p id="err51" role="status"></p>'+
  pick(0,6,i=>crest(with_(0,i),34))+pick(1,8,i=>'<i style="background:'+TINT[i]+'"></i>')+pick(2,8,i=>'<i style="background:'+TINT[i]+'"></i>')+pick(3,8,i=>crest(with_(3,i),34))+'</details>';
}
function market(){
 const list=L.offers(p,day()),o=l(),full=o.squad.length>=8;
 return note()+'<h3>'+tr('Free players today','Jugadores libres hoy')+'<small>'+tr('New names every day','Nombres nuevos cada día')+'</small></h3>'+
  list.map((a,i)=>{const open=look===a.seed;return '<div class="slot51'+(open?' open':'')+'">'+row(a,a.seed,'see',open,'<strong>'+a.rate+'</strong><em class="fee51'+(p.coins<a.fee?' no':'')+'">◈ '+a.fee+'</em>',t(L.jobs[a.job])+' · “'+esc(a.nick)+'”')+
   (open?'<div class="more51">'+bars(a)+'<div class="chips52">'+nature(a)+'</div><p>'+tr('Can reach ','Puede llegar a ')+a.pot+' · '+tr('pay ','sueldo ')+a.wage+' ◈ '+tr('a match','por partido')+'</p>'+
    go('sign-'+i,full?tr('Your team is full','Tu equipo está completo'):p.coins<a.fee?tr('Missing ','Te faltan ')+(a.fee-p.coins)+' ◈':tr('Sign for ','Fichar por ')+a.fee+' ◈','main51',full||p.coins<a.fee)+'</div>':'')+'</div>'}).join('')+
  '<p class="tip51">'+tr('Credits come from matches and practice. There is nothing to buy with real money. Happy players learn faster, unpaid ones lose heart.','Los créditos salen de partidos y entrenos. No se compra nada con dinero real. Los jugadores contentos aprenden antes; sin sueldo se desaniman.')+'</p>';
}
/* ---- phone ---- */
const tone={fan:'#ffc241',paper:'#f4f1ea',foe:'#ff7a45',mate:'#5cf5d3',coach:'#7fb0ff',mum:'#ff9fc6',odd:'#c79bff'};
function feed(){
 const o=l(),me=S.name||'Player',team=L.team(o);o.unread=0;
 const stage=Math.min(29,p.round),r=o.rivals62,player=esc(Rival.team(stage,0,p.journey.route?1:0).players[0].name),club=esc(opponent(stage));
 const record=o.series62.slice(stage*4,stage*4+4);
 const invite=o.decline62===stage+1?button('invite62',tr('Show challenge','Ver reto')):
  '<article class="post51"><i>1</i><div><b>'+player+' · AI</b><p>'+tr('Still hiding behind your team? First to seven.','¿Te escondes detrás de tu equipo? A siete.')+'</p>'+
  button('court62-duel1',tr('Accept · 1v1','Aceptar · 1v1'))+button('decline62',tr('Decline','Rechazar'))+'</div></article>';
 const rivalry='<h3>'+tr('Rivalries · AI','Rivalidades · IA')+'</h3>'+invite+
  button('court62-duel1',player+' · 1v1 · '+record[0]+' – '+record[1])+button('court62-duel3',club+' · 3v3 · '+record[2]+' – '+record[3])+
  button('crew',tr('Public challenges ↗','Retos públicos ↗'))+
  '<details><summary>'+tr('Private messages · AI','Mensajes privados · IA')+'</summary><p>'+player+' · '+(record[0]>record[1]?tr('You got me. Rematch?','Me ganaste. ¿Revancha?'):tr('My court, my rules.','Mi pista, mis reglas.'))+'</p><p>'+club+' · '+tr('Bring your three.','Trae a tu equipo.')+'</p>'+
  (r[0]+r[2]||r[4]?'<p>ARC 09 · '+tr('We are scouting your next game.','Observamos tu próximo partido.')+'</p>':'')+'</details>'+
  button('auto62','Poster → Feed · '+(o.auto62?'ON':'OFF'))+ (o.poster62?button('poster62','▶ '+tr('Replay latest poster','Repetir último póster')):'')+(r[5]?'<article class="post51"><i>★</i><div><b>CTC Highlights</b><p>POSTER × '+r[5]+'</p></div></article>':'');
 const posts=o.feed.map((f,i)=>{
  const buddy=team[(f[2]+i)%2]?.name||'Flash',a=L.read(o,f,me,buddy,opponent(f[4]),lang());
  return '<article class="post51"><i style="background:'+tone[a.icon]+'">'+esc(a.who.replace('@','')[0].toUpperCase())+'</i><div><b>'+esc(a.who)+'</b><p>'+esc(a.text)+'</p><footer><span>♥ '+num(a.likes)+'</span>'+
   (a.done?'<em>'+(a.done===1?tr('You: Thank you all!','Tú: ¡Gracias a todos!'):tr('You: Wait for the next one.','Tú: Esperad al próximo.'))+'</em>':i<3?go('ans-'+i+'-1',tr('Thank you all!','¡Gracias a todos!'))+go('ans-'+i+'-2',tr('Wait for the next one','Esperad al próximo')):'')+'</footer></div></article>'}).join('');
 return '<div class="fans51"><div><b>'+num(o.fans)+'</b><small>'+tr('followers','seguidores')+'</small></div><div><b>#'+L.rank(p)+'</b><small>'+tr('world ranking','ranking mundial')+'</small></div><div><b>'+o.rec[10]+'</b><small>'+tr('wins','victorias')+'</small></div></div>'+
  rivalry+(posts||r[5]?'<p class="tip51">'+tr('A thank you lifts your team. A promise brings more followers and a hungrier rival.','Dar las gracias anima al equipo. Una promesa trae seguidores y un rival con más hambre.')+'</p>'+posts:'<div class="void51"><b>'+tr('Quiet in here','Todo tranquilo')+'</b><p>'+tr('Play a match and people will start talking.','Juega un partido y la gente empezará a hablar.')+'</p>'+button('tour',tr('Go to the match','Ir al partido'),'main51')+'</div>')+
  '<small class="fic51">'+tr('All accounts in this phone are made up.','Todas las cuentas de este teléfono son inventadas.')+'</small>';
}
const ranking=()=>'<h3>'+tr('World ranking','Ranking mundial')+'<small>'+L.rating(p)+' '+tr('points','puntos')+'</small></h3><ol class="rank51">'+L.around(p,S.name||tr('You','Tú')).map((r,i,a)=>(i&&r.pos>a[i-1].pos+1?'<li class="gap51" aria-hidden="true">···</li>':'')+'<li'+(r.me?' class="me" aria-current="true"':'')+'><b>'+r.pos+'</b><span>'+esc(r.name)+'</span><i>'+r.pts+'</i></li>').join('')+'</ol><p class="tip51">'+tr('Career rivals are fictional. Wins, rounds and streaks move you up.','Rivales ficticios. Subes con victorias, rondas nuevas y rachas.')+'</p>';
/* ---- records, trophies, history ---- */
const cup=icon('M7 3h10v6a5 5 0 0 1-10 0ZM7 5H3q0 5 4 5M17 5h4q0 5-4 5M12 14v4M8 21h8M9 18h6');
function records(){
 const o=l(),n=o.won.filter(Boolean).length,secret=L.secrets;
 return '<h3>'+tr('Trophies','Trofeos')+'<small>'+n+'/'+L.trophies.length+'</small></h3><div class="shelf51">'+L.trophies.map((a,i)=>'<div class="'+(o.won[i]?'won':'')+'">'+cup+'<b>'+t(a)+'</b><small>'+t([a[2],a[3]])+'</small></div>').join('')+'</div>'+
  '<h3>'+tr('Career records','Récords')+'</h3><dl class="recs51">'+L.records.map((r,i)=>'<div><dt>'+t(r)+'</dt><dd>'+num(o.rec[i])+'</dd></div>').join('')+'</dl>'+
  '<h3>'+tr('Your spots','Tus zonas')+'<small>'+tr('Last 60 shots each','Últimos 60 tiros por zona')+'</small></h3>'+heat(o.heat)+
  '<h3>'+tr('Last 100 career games','Últimos 100 de carrera')+'<small>'+o.rec[10]+'–'+(o.rec[9]-o.rec[10])+'</small></h3>'+(o.hist.length?'<div class="hist51">'+o.hist.map(h=>'<div class="'+(h[2]>h[3]?'w':'')+'"><b>'+h[2]+':'+h[3]+'</b><span>'+esc(h[1]>=40?secret[h[1]-40]?.rival||'':opponent(h[1]))+'<small>'+date(h[0])+'</small></span><i>'+h[4]+' PTS · '+h[5]+' AST · '+h[6]+' REB</i></div>').join('')+'</div>':'<p class="tip51">'+tr('Your first match will be written here.','Aquí se escribirá tu primer partido.')+'</p>');
}
const date=n=>{try{return new Date(n*864e5).toLocaleDateString(S.lang==='es'?'es':'en',{day:'numeric',month:'short',timeZone:'UTC'})}catch{return ''}};
/** half court from above with six zones; made of made/tried pairs */
function heat(z){
 const xy=[[60,32],[27,34],[93,34],[17,86],[60,92],[103,86]],names=tr(['Rim','Left','Right','Left arc','Top arc','Right arc'],['Aro','Izquierda','Derecha','Arco izq.','Arco central','Arco der.']);
 return '<div class="heat51"><svg viewBox="0 0 120 110" role="img" aria-label="'+z.map(([m,a],i)=>names[i]+' '+m+'/'+a).join(', ')+'"><rect x="2" y="2" width="116" height="106" rx="5" class="floor"/><path d="M42 2V46H78V2M48 46a12 12 0 0 0 24 0M10 2V20Q14 74 60 76 106 74 110 20V2M53 9H67"/><circle cx="60" cy="13" r="3.500"/>'+
  z.map(([m,a],i)=>{const r=a?m/a:0,hot=a>=6&&r>=.55,cold=a>=6&&r<.3;return '<g class="'+(hot?'hot':cold?'cold':a?'mid':'')+'"><circle cx="'+xy[i][0]+'" cy="'+xy[i][1]+'" r="'+(a?11:8)+'"/><text x="'+xy[i][0]+'" y="'+(xy[i][1]+3)+'">'+(a?Math.round(r*100):'–')+'</text></g>'}).join('')+'</svg><p>'+tr('Percent made. Shoot often from the same place and it turns into your hot zone with a wider green.','Porcentaje de acierto. Si tiras mucho desde un sitio, se vuelve tu zona caliente con más verde.')+'</p></div>';
}
/* ---- result of a live match ---- */
function gain(g){
 const o=l(),x=g.gain;if(!x)return '';
 const lvl=x.level,from=L.need(lvl),to=L.need(lvl+1),free=L.points(o),s=[];
 s.push('<section class="card51 gain51"><div class="lead51"><div><small>'+tr('Level','Nivel')+'</small><b>'+lvl+'</b></div><div class="xp51"><span>+'+x.xp+' XP'+(x.up?' · <strong>'+tr('Level up!','¡Subes de nivel!')+'</strong>':'')+'</span><i><em style="width:'+Math.round(100*(o.xp-from)/(to-from))+'%"></em></i></div></div>');
 s.push('<div class="chips52"><span>◈ +'+Math.max(0,p.coins-g.before+x.wage)+'</span>'+(x.wage?'<span>'+tr('Team pay −','Sueldos −')+x.wage+' ◈</span>':'')+'<span>+'+num(x.fans)+' '+tr('followers','seguidores')+'</span>'+(x.records||[]).slice(0,3).map(i=>'<span class="gold">'+tr('Record: ','Récord: ')+t(L.records[i])+' '+o.rec[i]+'</span>').join('')+(x.late?'<span class="bad">'+tr('Not enough credits for the team pay','Faltan créditos para los sueldos')+'</span>':'')+'</div>');
 if(free)s.push('<button type="button" data-do="skills51" class="line51 glow51"><span>'+free+tr(free===1?' skill point waits for you':' skill points wait for you',free===1?' punto te espera':' puntos te esperan')+'</span><b>›</b></button>');
 s.push('</section>');
 for(const i of x.trophies)s.push('<div class="prize51">'+cup+'<span><small>'+tr('New trophy','Nuevo trofeo')+'</small><b>'+t(L.trophies[i])+'</b></span></div>');
 if(x.found>=0)s.push('<button type="button" data-do="hidden51" class="prize51 odd">'+icon('M12 3a7 7 0 1 0 .1 0M17 17l4 4M9 10a3 3 0 0 1 3-3')+'<span><small>'+tr('You found a hidden court','Encontraste una cancha oculta')+'</small><b>'+t(L.secrets[x.found].name)+'</b></span><b>›</b></button>');
 if(x.beaten!=null)s.push('<div class="prize51 odd">'+cup+'<span><small>'+tr('Secret rival beaten','Rival secreto vencido')+'</small><b>'+L.secrets[x.beaten].rival+'</b></span></div>');
 return s.join('');
}
function box(g){
 const me=[S.name||tr('You','Tú'),...g.cast.slice(1).map(c=>c.name)],line=(i)=>{const a=g.lines[i];return '<tr><td>'+esc(me[i])+'</td><td>'+a.pts+'</td><td>'+a.ast+'</td><td>'+a.reb+'</td><td>'+a.stl+'</td><td>'+a.blk+'</td><td>'+a.made+'/'+a.fg+'</td></tr>'};
 const head=n=>'<tr><th>'+esc(n)+'</th><th>PTS</th><th>AST</th><th>REB</th><th>STL</th><th>BLK</th><th>FG</th></tr>';
 return '<details class="card51"><summary>'+tr('Match numbers','Datos del partido')+'</summary><div class="scroll"><table>'+head(name())+[0,1,2].map(line).join('')+head(g.rival)+[3,4,5].map(line).join('')+'</table></div>'+heat(g.tally.zones)+'</details>';
}
/* ---- buttons ---- */
const redraw=()=>{save();again()};
function act(a){
 if(!a.startsWith('l51-'))return false;
 const [,k,x,y]=a.split('-'),i=+x,o=l();
 if(k==='node'){node=node===i?-1:i;again('.pick51')}
 else if(k==='learn'){if(L.learn(o,node>>2,node%4)){Beat.wake?.();Beat.fx?.('ding',.7);redraw()}}
 else if(k==='forget')ask(tr('Take back every skill point? You can spend them again at once.','¿Recuperar todos los puntos? Puedes volver a gastarlos enseguida.'),tr('Take back','Recuperar'),()=>{L.forget(o);redraw()});
 else if(k==='mate'){mate=mate===i?-1:i;again('.open .more51')}
 else if(k==='see'){look=look===i?-1:i;again('.open .more51')}
 else if(k==='start'){if(L.start(o,i)){redraw()}}
 else if(k==='drop')ask(tr('Release this player? You get part of the fee back.','¿Dejar ir a este jugador? Recuperas parte del precio.'),tr('Release','Dejar ir'),()=>{L.release(p,i);mate=-1;redraw()});
 else if(k==='sign'){const a=L.offers(p,day())[i];if(a&&L.sign(p,a)){L.post(o,'sign',0,p.round%30,0);L.award(p,null,day());look=-1;note('✓ '+a.name+tr(' is on your team.',' está en tu equipo.'));redraw()}}
 else if(k==='logo'){own='club';o.logo[i]=+y;redraw()}
 else if(k==='name'){
  const v=document.getElementById('name51').value.trim().replace(/\s+/g,' ');
  if(v&&!/^[\p{L}\p{N}][\p{L}\p{N} .'-]{0,14}$/u.test(v)){document.getElementById('err51').textContent=tr('Use up to 15 letters or digits.','Usa hasta 15 letras o números.');return true}
  o.name=v;own='';redraw();
 }
 else if(k==='ans'){const n=L.answer(o,i,+y);if(n){note('+'+num(n)+tr(' followers',' seguidores'));redraw()}}
 else if(k==='len'){o.length=i;redraw()}
 return true;
}
return {photo:()=>face(-1,58),tree,lineup,market,feed,ranking,records,gain,box,heat,crest,name,paint,person,looks,act,icon,num,go,cup};
};
