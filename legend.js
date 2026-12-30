/* The long career behind the matches: skill tree, own team, fans, history, records, trophies and secrets.
   Pure rules and one small saved object (p.legend). Loaded by tour.js, so it travels with the cloud save. */
(function(root){
'use strict';
if(!root.Rival&&typeof require==='function')require('./rival.js');
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),int=(v,max,d=0)=>Number.isInteger(v)&&v>=0?Math.min(max,v):d,R=root.Rival;
/* ---- skill tree: five branches, four steps each, three levels a step ---- */
const branches=[['Shooting','Tiro','#ffc241'],['Attack','Ataque','#ff7a45'],['Playmaking','Creación','#5cf5d3'],['Defence','Defensa','#7fb0ff'],['Mind','Mente','#c79bff']];
/* key, name EN, name ES, what a level does EN, ES, value of one level */
const nodes=[
 [['green','Soft touch','Toque suave','Wider green on every shot','Zona verde más ancha',.008],['hot','Hot hand','Mano caliente','More from your favourite spots','Más ventaja en tus zonas',.008],['deep','Long range','Largo alcance','Steadier from outside the arc','Más seguro desde lejos',.007],['clutch','Ice veins','Sangre fría','Steady hands in clutch time','Pulso firme en el final',.11]],
 [['speed','First step','Primer paso','Faster with the ball','Más rápido con balón',.06],['handle','Tight handle','Bote seguro','Harder to steal from, sharper moves','Más difícil de robar',.018],['ankle','Ankle breaker','Rompetobillos','Defenders fall more often','Los rivales caen más',.07],['finish','Above the rim','Sobre el aro','Easier layups and dunks','Bandejas y mates más fáciles',.017]],
 [['pass','Vision','Visión','Safer passes, better assists','Pases seguros, mejores asistencias',.05],['mates','Leader','Líder','Your teammates play better','Tus compañeros juegan mejor',.03],['lob','Lob artist','Alley-oop','More time to catch the lob','Más margen en el alley-oop',.028],['charge','Showtime','Espectáculo','Takeover fills faster','El Takeover carga antes',.15]],
 [['wall','Quick feet','Pies rápidos','Shots over you miss more','Te tiran peor',.055],['board','Rebounder','Reboteador','More rebounds','Más rebotes',.07],['steal','Pickpocket','Manos rápidas','More steals','Más robos',.045],['block','Shot blocker','Taponador','More blocks','Más tapones',.055]],
 [['lungs','Engine','Motor','You tire more slowly','Te cansas menos',.13],['fatigue','Second wind','Segundo aire','Tired legs hurt the shot less','El cansancio afecta menos',.15],['talk','Sharp tongue','Labia','Your words hit harder','Tus palabras pesan más',.08],['long','Unstoppable','Imparable','Takeover lasts longer','El Takeover dura más',2.5]]
];
const TOP=3,COUNT=20,cost=(step,level)=>step===3?2:1;
const level=xp=>{let n=1;while(xp>=need(n+1)&&n<60)n++;return n},need=n=>Math.round(45*(n-1)+7.5*(n-1)*(n-2));
const spent=t=>t.reduce((a,l,i)=>a+l*cost(i%4),0);
const budget=l=>level(l.xp)-1+l.loop*2+Math.floor((l.cameraDays||0)/3)-spent(l.tree);
const points=l=>Math.max(0,budget(l));
/** a step opens with one level in the step before it */
const open=(l,b,s)=>s===0||l.tree[b*4+s-1]>0;
const can=(l,b,s)=>open(l,b,s)&&l.tree[b*4+s]<TOP&&points(l)>=cost(s);
function learn(l,b,s){if(!can(l,b,s))return false;l.tree[b*4+s]++;return true}
function forget(l){l.tree.fill(0)}
function effects(l){const o={};nodes.forEach((row,b)=>row.forEach((n,s)=>{o[n[0]]=n[5]*l.tree[b*4+s]}));return o}
/* ---- market: every player comes out of one number ---- */
const jobs=[['Shooter','Tirador'],['Playmaker','Base'],['Big man','Pívot'],['Stopper','Defensor'],['All-rounder','Completo']];
const LIFT=[[.16,.02,-.06,-.08,0],[0,.16,-.03,-.08,.09],[-.1,-.1,.07,.18,-.09],[-.07,-.03,.17,.05,.03],[.03,.03,.03,.03,.03]];
/** seed fixes the person; tier 0 to 5 the quality; grown is what they learned with you */
function player(seed,tier=0,grown=0){
 const r=R.seeded(seed*31+7),who=R.person(seed),job=Math.floor(r()*5),base=.36+tier*.075+r()*.06,pot=Math.round(clamp(6+r()*22-tier*1.6,3,26));
 const g=Math.min(grown,pot)/100,v=LIFT[job].map(x=>clamp(base+x+(r()-.5)*.1+g,.18,.97));
 const t=()=>clamp(.12+r()*.8,.1,.94),p={seed,tier,...who,job,shoot:v[0],handle:v[1],guard:v[2],board:v[3],speed:v[4],aggression:t(),iq:t(),confidence:t(),nerve:t()};
 p.rate=Math.round(100*(.3*p.shoot+.2*p.handle+.2*p.guard+.15*p.board+.15*p.speed));p.pot=p.rate+pot-Math.min(grown,pot);
 p.wage=Math.max(1,Math.round((p.rate-38)/9+p.confidence));p.fee=Math.max(8,Math.round((p.rate-34)*1.5+pot*.6));
 return p;
}
const FIRST=[[1,0],[2,0]];   // Flash and Tank: free, loyal, from the block
function mates(row){return row[0]<3?{...root.Street?.starters?.[row[0]-1],...(row[0]===1?{name:'Flash',nick:'Zip',job:1}:{name:'Tank',nick:'The Wall',job:2}),seed:row[0],tier:0,home:true}:player(row[0],row[1],row[2])}
/** a teammate as the court sees him: growth and mood included */
function person(row){
 const p=mates(row),grown=row[0]<3?Math.min(20,row[2])/100:0,mood=(row[3]-60)*.0009,k=x=>clamp(x+grown+mood,.15,.97);
 if(row[0]<3){Object.assign(p,row[0]===1?{shoot:.5,handle:.52,guard:.44,board:.4,speed:.58,iq:.62,confidence:.7,nerve:.5,aggression:.4}:{shoot:.42,handle:.36,guard:.56,board:.62,speed:.44,iq:.5,confidence:.5,nerve:.72,aggression:.7});p.wage=0;p.fee=0}
 for(const s of ['shoot','handle','guard','board','speed'])p[s]=k(p[s]);
 p.rate=Math.round(100*(.3*p.shoot+.2*p.handle+.2*p.guard+.15*p.board+.15*p.speed));if(row[0]<3)p.pot=p.rate+Math.max(0,20-row[2]);
 p.mood=row[3];p.grown=row[2];return p;
}
/** six free players a day; better clubs attract better names */
function offers(p,day){
 const l=p.legend,r=R.seeded(day*17+p.round*5+l.shuffle*101),top=clamp(p.round/6,0,5);
 return Array.from({length:6},(_,i)=>{const seed=100+Math.floor(r()*99999),tier=clamp(Math.round(top-1.2+r()*2.2+(i===0?.8:0)),0,5);return player(seed,tier)}).filter(a=>!l.squad.some(s=>s[0]===a.seed));
}
function sign(p,offer){const l=p.legend;if(l.squad.length>=8||p.coins<offer.fee||l.squad.some(s=>s[0]===offer.seed))return false;p.coins-=offer.fee;l.squad.push([offer.seed,offer.tier,0,70]);return true}
function release(p,i){const l=p.legend,row=l.squad[i];if(!row||row[0]<3||l.squad.length<3)return 0;const back=Math.round(person(row).fee*.4);l.squad.splice(i,1);l.pair=l.pair.map(n=>n===i?-1:n>i?n-1:n);l.pair=l.pair.map((n,k)=>n>=0?n:l.squad.findIndex((_,j)=>!l.pair.includes(j)&&j>=0));if(l.pair[0]===l.pair[1])l.pair=[0,1];p.coins+=back;return back}
function start(l,i){if(l.pair.includes(i)||!l.squad[i])return false;l.pair=[l.pair[1],i];return true}
const team=l=>l.pair.map(i=>person(l.squad[i]));
const wages=l=>l.pair.reduce((a,i)=>a+(person(l.squad[i]).wage||0),0);
/* ---- trophies: id, EN, ES, how EN, how ES, test ---- */
const S=(p,g)=>p.legend,W=g=>g&&g.score[0]>g.score[1],t=g=>g?.tally||{};
const trophies=[
 ['First win','Primera victoria','Win a match','Gana un partido',(p,g)=>W(g)],
 ['Ankle taker','Rompetobillos','Drop a defender with a move','Tira a un defensor con un cambio',(p,g)=>t(g).ankle>0],
 ['Green light','Luz verde','8 perfect releases in a match','8 tiros perfectos en un partido',(p,g)=>t(g).green>=8],
 ['Air mail','Correo aéreo','Score an alley-oop','Anota un alley-oop',(p,g)=>t(g).oop>0],
 ['No entry','Prohibido el paso','4 blocks in a match','4 tapones en un partido',(p,g)=>t(g).block>=4],
 ['Quick hands','Manos rápidas','4 steals in a match','4 robos en un partido',(p,g)=>t(g).steal>=4],
 ['Cold blood','Sangre fría','Win by one or two points','Gana por uno o dos puntos',(p,g)=>W(g)&&g.score[0]-g.score[1]<=2],
 ['Never over','Nunca se acaba','Win after trailing by 5','Remonta 5 puntos',(p,g)=>W(g)&&t(g).down>=5],
 ['Lockdown','Cerrojo','Allow 5 points or fewer','Recibe 5 puntos o menos',(p,g)=>W(g)&&g.score[1]<=5],
 ['Range','Largo alcance','5 two-pointers in a match','5 tiros de dos en un partido',(p,g)=>t(g).deep>=5],
 ['On fire','En llamas','Win 5 in a row','Gana 5 seguidos',p=>p.legend.rec[7]>=5],
 ['General manager','Director deportivo','Sign a player','Ficha a un jugador',p=>p.legend.squad.some(s=>s[0]>2)],
 ['Dream team','Equipo soñado','Two starters rated 75','Dos titulares con 75',p=>team(p.legend).every(m=>m.rate>=75)],
 ['Known face','Cara conocida','10 000 followers','10 000 seguidores',p=>p.legend.fans>=10000],
 ['Superstar','Superestrella','500 000 followers','500 000 seguidores',p=>p.legend.fans>=500000],
 ['Regular','Habitual','Play 50 matches','Juega 50 partidos',p=>p.legend.rec[9]>=50],
 ['Explorer','Exploración','Find a hidden court','Encuentra una cancha oculta',p=>p.legend.found.some(Boolean)],
 ['Ghost hunter','Cazafantasmas','Beat every secret rival','Vence a todos los rivales secretos',p=>p.legend.found.every(n=>n>1)],
 ['World champion','Campeón mundial','Win the final','Gana la final',p=>p.cups>0],
 ['Again','Otra vez','Finish New Game+','Termina New Game+',p=>p.legend.loop>0&&p.round===30]
];
/* ---- hidden courts ---- */
const secrets=[
 {name:['Rooftop 88','Azotea 88'],city:['Behind the water tanks','Tras los depósitos'],rival:'NIGHT SHIFT',hint:['Make two defenders fall in one match.','Haz caer a dos defensores en un partido.'],how:g=>g.tally?.ankle>=2,at:5,plus:.6,design:0,weather:'clear'},
 {name:['The Old Gym','El Gimnasio Viejo'],city:['Closed since 1987','Cerrado desde 1987'],rival:'THE JANITORS',hint:['Win a match by ten points.','Gana un partido por diez puntos.'],how:g=>W(g)&&g.score[0]-g.score[1]>=10,at:12,plus:.8,design:1,weather:'clear'},
 {name:['Storm Cage','Jaula de Tormenta'],city:['Under the bridge','Bajo el puente'],rival:'THUNDER FIVE',hint:['Win a match in the rain.','Gana un partido bajo la lluvia.'],how:g=>W(g)&&g.weather==='rain',at:20,plus:1,design:2,weather:'rain'},
 {name:['Court Zero','Cancha Cero'],city:['Nobody knows','Nadie lo sabe'],rival:'THE GHOSTS',hint:['Become the world champion.','Sé campeón del mundo.'],how:(g,p)=>p.cups>0,at:29,plus:1.4,design:3,weather:'fog'}
];
/* ---- records ---- */
const records=[['Points in a match','Puntos en un partido'],['Perfect releases','Tiros perfectos'],['Ankle breakers','Rompetobillos'],['Blocks','Tapones'],['Steals','Robos'],['Assists','Asistencias'],['Dunks','Mates'],['Win streak','Racha de victorias'],['Biggest win','Mayor victoria'],['Matches','Partidos'],['Wins','Victorias'],['Career points','Puntos en total']];
/* ---- world ranking: 199 rivals who never stop playing; your score decides the place ---- */
function rating(p){const l=p.legend;return Math.round(900+l.rec[10]*16+p.round*34+l.loop*420+p.cups*160+Math.min(400,l.xp*.12)+Math.min(200,l.rec[7]*20)-Math.max(0,l.rec[9]-l.rec[10])*3)}
const ladder=()=>ladder.list||=Array.from({length:199},(_,i)=>({name:R.person(5000+i).name,pts:Math.round(3300*Math.exp(-i/92)-190-(i*37%11))}));
function rank(p){const v=rating(p),i=ladder().findIndex(r=>v>r.pts);return i<0?200+Math.round((520-Math.min(520,v-400))*3.2):i+1}
function around(p,name){const all=ladder().map(r=>({...r}));all.push({name,pts:rating(p),me:true});all.sort((a,b)=>b.pts-a.pts);const at=all.findIndex(r=>r.me),pos=rank(p);
 const rows=all.map((r,i)=>({...r,pos:i+1}));if(at>=199)rows[at].pos=pos;return [...rows.slice(0,3),...rows.slice(Math.max(3,at-2),at+3)]}
/* ---- phone: kind, EN, ES. {me} {foe} {n} {mate} are filled in ---- */
const accounts={fan:['@courtside_kid','@la_grada'],paper:['3×3 Daily','Diario 3×3'],foe:['','' ],mate:['',''],coach:['Coach Reed','Míster Reed'],mum:['Mum','Mamá'],odd:['@net_inspector','@inspector_de_redes']};
const lines={
 win:[['fan','{me} again! {n} on the board. I lost my voice.','¡{me} otra vez! {n} en el marcador. Me quedé sin voz.'],['paper','{me} beat {foe} {n}. The street has a new favourite.','{me} gana a {foe} {n}. La calle tiene favorito.'],['mum','Well played! Eat something now.','¡Bien jugado! Ahora come algo.'],['fan','Who else rewatched that {n} three times?','¿Quién más vio ese {n} tres veces?']],
 loss:[['foe','Good game, {me}. Same time next week?','Buen partido, {me}. ¿La semana que viene?'],['coach','One loss, one lesson. Tomorrow we work.','Una derrota, una lección. Mañana trabajamos.'],['fan','Still my team. See you at the next one.','Sigue siendo mi equipo. Nos vemos en el próximo.'],['paper','{foe} stop {me}, {n}.','{foe} frena a {me}, {n}.']],
 ankle:[['fan','Somebody help that defender up, please.','Que alguien levante a ese defensor, por favor.'],['odd','Floor inspected: no banana peel found. It was {me}.','Suelo revisado: no había plátano. Fue {me}.']],
 green:[['odd','{n} perfect shots. The net asked for a day off.','{n} tiros perfectos. La red pide un día libre.']],
 oop:[['mate','You throw it, I catch it. Easy job.','Tú la lanzas, yo la cojo. Trabajo fácil.']],
 block:[['fan','{n} blocks. That rim is private property.','{n} tapones. Ese aro es propiedad privada.']],
 close:[['paper','Decided at the last basket: {n}.','Decidido en la última canasta: {n}.']],
 sign:[['mate','New shirt, new home. Thanks, {me}!','Camiseta nueva, casa nueva. ¡Gracias, {me}!']],
 secret:[['odd','There is a court that is not on the map. {me} found it.','Hay una cancha que no sale en el mapa. {me} la encontró.']],
 trophy:[['coach','Another one for the shelf. Dust it now and then.','Otro para la estantería. Quítale el polvo a veces.']],
 low:[['mate','Captain, my pay is late. We should talk.','Capi, mi sueldo se retrasa. Hablemos.']]
};
const kinds=Object.keys(lines);
/** a post is [kind, line, number, likes, rival round, answered] */
function post(l,kind,n=0,foe=0,seed=0){const k=kinds.indexOf(kind),j=seed%lines[kind].length;l.feed.unshift([k,j,int(n,9999),Math.round(12+l.fans*(.04+.03*(seed%5))),int(foe,60),0]);l.feed.length=Math.min(24,l.feed.length);l.unread=Math.min(24,l.unread+1)}
function read(l,row,me,mate,foe,lang){
 const kind=kinds[row[0]],[who,en,es]=lines[kind][row[1]]||lines[kind][0],n=['win','loss','close'].includes(kind)?Math.floor(row[2]/100)+':'+row[2]%100:row[2];
 return {who:who==='foe'?foe:who==='mate'?mate:accounts[who][lang],icon:who,text:(lang?es:en).replaceAll('{me}',me).replaceAll('{foe}',foe).replaceAll('{n}',n).replaceAll('{mate}',mate),likes:row[3],done:row[5]};
}
/** 1 thanks the fans, 2 promises more; a promise brings more people and a stronger next rival */
function answer(l,i,how){const row=l.feed[i];if(!row||row[5])return 0;row[5]=how;const gain=Math.round(how===1?6+l.fans*.004:14+l.fans*.012);l.fans+=gain;if(how===1)l.squad.forEach(s=>s[3]=Math.min(100,s[3]+3));else l.dare=1;return gain}
/* ---- one career, checked field by field ---- */
const grid=(s,n,max)=>Array.from({length:n},(_,i)=>int(s?.[i],max));
function load(s){
 s=s&&typeof s==='object'?s:{};
 const l={series62:grid(s.series62,120,99999),poster62:Array.isArray(s.poster62)&&s.poster62.length===6?grid(s.poster62,6,1800):null,rivals62:grid(s.rivals62,6,99999),decline62:int(s.decline62,31),auto62:s.auto62!==false,cameraDate:int(s.cameraDate,1e8),cameraDays:int(s.cameraDays,1e8),xp:int(s.xp,99999),tree:grid(s.tree,COUNT,TOP),habits:R.load(s.habits),heat:Array.from({length:6},(_,i)=>{const a=int(s.heat?.[i]?.[1],9999);return [int(s.heat?.[i]?.[0],a),a]}),
  name:typeof s.name==='string'&&/^[\p{L}\p{N}][\p{L}\p{N} .'-]{0,14}$/u.test(s.name)?s.name:'',logo:[int(s.logo?.[0],5),int(s.logo?.[1],7,0),int(s.logo?.[2],7,6),int(s.logo?.[3],7)],
  squad:[],pair:[0,1],shuffle:int(s.shuffle,999),fans:int(s.fans,99999999,120),feed:[],unread:int(s.unread,24),dare:int(s.dare,1),hist:[],rec:grid(s.rec,records.length,99999),run:int(s.run,999),won:grid(s.won,trophies.length,99999),
  loop:int(s.loop,9),found:grid(s.found,secrets.length,2),look:grid(s.look,8,15),length:int(s.length,2),list:int(s.list,63,63),hints:int(s.hints,1023),film:int(s.film,1023)};
 const seen=new Set;for(const r of Array.isArray(s.squad)?s.squad:[])if(Array.isArray(r)&&Number.isInteger(r[0])&&r[0]>0&&!seen.has(r[0])&&l.squad.length<8){seen.add(r[0]);l.squad.push([int(r[0],200000),int(r[1],5),int(r[2],40),int(r[3],100,70)])}
 for(const k of [2,1])if(!seen.has(k)&&l.squad.length<8)l.squad.unshift([k,0,0,75]);
 const a=int(s.pair?.[0],7,0),b=int(s.pair?.[1],7,1);if(a!==b&&l.squad[a]&&l.squad[b])l.pair=[a,b];
 for(const f of Array.isArray(s.feed)?s.feed.slice(0,24):[])if(Array.isArray(f)&&lines[kinds[f[0]]])l.feed.push([f[0],int(f[1],lines[kinds[f[0]]].length-1),int(f[2],9999),int(f[3],99999999),int(f[4],60),int(f[5],2)]);
 for(const h of Array.isArray(s.hist)?s.hist.slice(0,100):[])if(Array.isArray(h)&&h.length>=9)l.hist.push(Array.from({length:9},(_,i)=>int(h[i],99999)));
 if(!points2(l))l.tree.fill(0);
 return l;
}
const points2=l=>budget(l)>=0;
/** what a match needs to know about you */
const LENGTH=[11,15,21];
function setup(p,o={}){const l=p.legend,bonus=l.dare?.25:0;
 return {length:LENGTH[l.length],team:team(l),fx:effects(l),habits:l.habits,heat:l.heat,plus:l.loop*.55+(o.plus||0)+bonus,weather:o.weather,secret:o.secret};
}
/** book one finished match; returns what the result screen shows */
function finish(p,g,day=0){
 const l=p.legend;if(!g?.tally||g.booked)return null;g.booked=true;
 const y=g.tally,won=W(g),me=g.lines[0],before=level(l.xp),out={fans:l.fans,trophies:[],found:-1,wage:0};
 const xp=12+(won?22:6)+Math.min(40,y.green*2+y.ankle*4+y.block*3+y.steal*3+y.oop*5+y.dunk*2+y.clutch*2);l.xp+=xp;out.xp=xp;out.level=level(l.xp);out.up=out.level-before;
 g.tonight.forEach((n,i)=>l.habits[i]=Math.min(999,l.habits[i]+n));R.fade(l.habits);
 y.zones.forEach(([m,a],i)=>{l.heat[i][0]+=m;l.heat[i][1]+=a;if(l.heat[i][1]>60){l.heat[i][0]=Math.round(l.heat[i][0]*.7);l.heat[i][1]=Math.round(l.heat[i][1]*.7)}});
 l.run=won?l.run+1:0;l.dare=0;
 const r=l.rec,top=(i,v)=>{if(v>r[i]){r[i]=v;if(v>1)(out.records||=[]).push(i)}};
 top(0,me.pts);top(1,y.green);top(2,y.ankle);top(3,y.block);top(4,y.steal);top(5,me.ast);top(6,y.dunk);top(7,l.run);if(won)top(8,g.score[0]-g.score[1]);
 r[9]++;if(won)r[10]++;r[11]=Math.min(99999,r[11]+me.pts);
 l.hist.unshift([int(day,99999),g.secret?40+g.secret-1:g.round,g.score[0],g.score[1],me.pts,me.ast,me.reb,y.green,Math.min(9,y.ankle)]);l.hist.length=Math.min(100,l.hist.length);
 // Teammates learn by playing, and they like to win and to be paid.
 for(const i of l.pair){const row=l.squad[i],a=person(row),wage=a.wage||0;row[2]=Math.min(40,row[2]+(won?2:1)*(row[3]>45?1:0));let mood=won?4:-3;
  if(wage){if(p.coins>=wage){p.coins-=wage;out.wage+=wage}else{mood-=14;out.late=true;post(l,'low',0,g.round,row[0])}}row[3]=clamp(row[3]+mood,0,100)}
 l.squad.forEach((row,i)=>{if(!l.pair.includes(i))row[3]=clamp(row[3]-1,20,100)});
 if(y.posters){l.rivals62[4]+=y.posters;if(l.auto62){l.rivals62[5]+=y.posters;if(g.poster62)l.poster62=g.poster62}}
 const buzz=1+.8*(y.posters||0)+.12*y.ankle+.1*y.dunk+.15*y.oop+.04*y.green+.05*y.block;l.fans=Math.min(99999999,Math.round(l.fans+(won?45:12)*(1+g.round*.55)*buzz+l.fans*(won?.055:.01)));out.fans=l.fans-out.fans;
 const mark=g.score[0]*100+g.score[1],seed=r[9]*7+g.score[0];post(l,won?'win':'loss',mark,g.round,seed);
 if(y.ankle)post(l,'ankle',y.ankle,g.round,seed);else if(y.oop)post(l,'oop',y.oop,g.round,seed);else if(y.block>2)post(l,'block',y.block,g.round,seed);else if(y.green>5)post(l,'green',y.green,g.round,seed);else if(Math.abs(g.score[0]-g.score[1])<=2)post(l,'close',mark,g.round,seed);
 if(g.secret){if(won&&l.found[g.secret-1]<2){l.found[g.secret-1]=2;out.beaten=g.secret-1}}
 else secrets.forEach((s,i)=>{if(!l.found[i]&&s.how(g,p)&&out.found<0){l.found[i]=1;out.found=i;post(l,'secret',0,g.round,seed)}});
 out.trophies=award(p,g,day);
 return out;
}
function award(p,g,day=0){const l=p.legend,got=[];trophies.forEach((a,i)=>{if(!l.won[i]&&a[4](p,g)){l.won[i]=Math.max(1,int(day,99999,1));got.push(i)}});if(got.length)post(l,'trophy',0,g?.round||0,got[0]);return got}
/** the season again, against stronger clubs; everything you own stays */
function plus(p){if(p.round<30||p.legend.loop>=9)return false;p.legend.loop++;p.round=0;p.bracket=[];p.focus=null;root.Journey?.reset(p);return true}
root.Legend={branches,nodes,TOP,cost,level,need,points,open,can,learn,forget,effects,jobs,player,person,offers,sign,release,start,team,wages,trophies,secrets,records,rating,rank,around,post,read,answer,load,setup,finish,award,plus,LENGTH};
})(globalThis);
