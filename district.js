// Earned credits only. Stats are from solo play. Never read hardware, real health data or the match server.
(function(root){
'use strict';
const categories=[['Shoes','Zapatillas'],['Blends','Batidos'],['Trackers','Sensores'],['Watches','Relojes'],['Jewellery','Joyas'],['My brand','Mi marca']];
const items=[
 ['Original',0,0,'#ff8159'],['Lagoon',0,12,'#50ffe1'],['Sunrise',0,24,'#ffbf44'],
 ['Polar 05',0,32,'#91cbff'],['Orbit 24',0,36,'#fd86c4'],['Volt 81',0,40,'#b9ff53'],
 ['Mango',1,3,'#ffb84f'],['Berry',1,3,'#fa79c9'],['Mint',1,3,'#6bf5d5'],
 ['Arc Scan',2,14,'#5de3fc'],['Court IQ',2,18,'#b5f579'],['Split 4',2,20,'#ffb05a'],
 ['Pace',3,16,'#7ef6ff'],['Streak',3,20,'#ffe07d'],['Premiere',3,25,'#fd91ce'],
 ['Link',4,15,'#d7eaff'],['Crown',4,29,'#ffd164'],['Prism',4,44,'#e79cff'],
 ['NORTH',5,24,'#93e7ff'],['PULSE',5,24,'#f993c6'],['UNION',5,24,'#62f5c5']
];
const perks=[
 ['Your team colours.','Tus colores.'],['Teal finish.','Acabado turquesa.'],['Amber finish.','Acabado ámbar.'],
 ['Ice blue high tops.','Botas azul hielo.'],['Pink high tops.','Botas rosas.'],['Lime high tops.','Botas lima.'],
 ['Make 5 practice shots','Anota 5 tiros de práctica'],['Get 8 good practice passes','Da 8 pases buenos en el entreno'],['Make 4 practice stops','Consigue 4 defensas en el entreno'],
 ['Last 12 virtual jump shots and release timing.','Últimos 12 tiros virtuales y momento de salida.'],
 ['See what your CPU rival expects and how to counter.','Lee al rival y encuentra una respuesta.'],
 ['Compare success in the last four practice sessions.','Compara tus últimas cuatro sesiones de práctica.'],
 ['Live drill pace per minute.','Ritmo por minuto en directo.'],['Live personal best for each drill.','Mejor racha por ejercicio en directo.'],
 ['Appear at a premiere.','Asiste a un estreno.'],['Team portrait.','Foto de equipo.'],['Cover shoot.','Portada de revista.'],['Solo campaign.','Campaña en solitario.'],
 ['Training label. Win a game.','Marca de entreno. Gana un partido.'],['Streetwear. Make two long shots in a game.','Moda urbana. Anota dos dobles en un partido.'],['Team uniform. Make two assists in a game.','Uniforme. Da dos asistencias en un partido.']
];
const effects={14:[0,-2,7,-2,3],15:[1,3,3,0,0],16:[0,-3,9,-2,4],17:[0,-6,14,-4,6],18:[1,0,0,4,0],19:[0,0,4,0,1],20:[0,4,0,1,0]};
const scenes=[
 ['AGENT','Who should negotiate your next deals?','¿Quién negociará tus contratos?', ['Coach Reed','Reed',[1,3,0,5,0]],['Nova Media','Nova Media',[0,-2,6,0,5]]],
 ['PRESS','Reporters want a name for the headline.','La prensa pide un nombre para la portada.', ['Credit the bench','Destaca al banquillo',[1,7,0,3,-2]],['Talk about my game','Habla de mi juego',[2,-4,8,-2,3]]],
 ['LOCKER ROOM','Your teammate was cut from the campaign.','Tu compañero se quedó fuera del anuncio.', ['Share the spotlight','Comparte el foco',[0,9,-2,4,-3]],['Keep the solo deal','Firma en solitario',[0,-7,7,-2,8]]],
 ['AGENT','The final rehearsal clashes with practice.','El ensayo coincide con el entrenamiento.', ['Keep training','Entrena',[2,2,-2,7,-1]],['Take the stage','Sube al escenario',[0,-3,9,-6,4]]],
 ['PRESS','A rival challenges you after the game.','Un rival te reta tras el partido.', ['Invite a rematch','Ofrece la revancha',[5,3,0,4,0]],['Call a live show','Anuncia un directo',[3,-2,8,-3,4]]],
 ['GHOST','The block wants to wear your label.','El barrio quiere vestir tu marca.', ['Make a team line','Viste al equipo',[4,8,0,3,-3]],['Make a limited drop','Edición limitada',[1,-4,6,0,9]]]
];
const num=(n,max=1e6)=>Number.isInteger(n)&&n>=0?Math.min(n,max):0;
const vec=(v,n,m)=>Array.from({length:n},(_,i)=>num(v?.[i],m));
const rows=(v,n,w)=>Array.isArray(v)?v.slice(0,n).filter(a=>Array.isArray(a)&&a.length===w).map(a=>vec(a,w,10000)):[];
const targets=[5,8,4],drills=[2,1,3];
function load(raw,p){
 const v=raw||{},owned=items.map(([,c],i)=>c===0?!!p.closet[i]:c!==1&&v.owned?.[i]===true);
 const gear=categories.map((_,c)=>{
  const i=v.gear?.[c];return c===0?p.kicks:Number.isInteger(i)&&owned[i]&&items[i][1]===c?i:-1;
 });
 const mix=[6,7,8].includes(v.mix)?v.mix:-1;
 const history=Array.isArray(v.history)?v.history.slice(0,6).filter(x=>x===0||x===1):[];
 return {owned,gear,mix,reps:mix<0?0:num(v.reps,targets[mix-6]-1),history,
  games:num(v.games),brand:vec(v.brand,3),best:vec(v.best,4),moves:vec(v.moves,3,60),
  shots:rows(v.shots,12,2),sets:rows(v.sets,4,3).filter(a=>a[0]<4),tips:v.tips!==false};
}
function rep(p,d){p.journey.rep=p.journey.rep.map((v,i)=>Math.min(100,Math.max(0,v+d[i])))}
function pending(d){return d.history.length<scenes.length&&d.games>d.history.length?d.history.length:-1}
function answer(p,scene,k){
 const d=p.district;
 if(scene<0||pending(d)!==scene||![0,1].includes(k))return false;
 rep(p,scenes[scene][3+k][2]);d.history.push(k);return true;
}
function buy(p,i){
 if(!Number.isInteger(i)||!items[i])return false;
 const d=p.district,[,c,price]=items[i];
 if(!c){
  if(!root.RealRules.wear(p,i))return false;
  d.owned[i]=true;d.gear[0]=i;return true;
 }
 if(c===1){
  if(d.mix!==-1||p.coins<price)return false;
  p.coins-=price;d.mix=i;d.reps=0;return true;
 }
 if(!d.owned[i]){
  if(p.coins<price)return false;
  p.coins-=price;d.owned[i]=true;if(effects[i])rep(p,effects[i]);
 }
 d.gear[c]=i;return true;
}
function train(p,g,i){
 const d=p.district;if(!d||g.network||g.exhibition)return;
 d.best[i]=Math.max(d.best[i],g.combo);
 const j=d.mix-6;
 if(drills[j]===i&&++d.reps>=targets[j]){
  d.mix=-1;d.reps=0;p.coins+=7;g.mixBonus=(g.mixBonus||0)+7;
 }
}
function record(p,g){
 if(!g.training||g.network||g.exhibition||g.studio||!g.reps||g.logged45)return;
 const i=root.Tour.drill.indexOf(g.mode);if(i<0)return;
 g.logged45=true;const d=p.district;d.sets.unshift([i,g.good,g.reps]);d.sets.length=Math.min(4,d.sets.length);
}
function tendency(moves){
 const sum=moves.reduce((a,b)=>a+b,0);
 return sum<6?-1:moves.findIndex(n=>n/sum>=.62);
}
function match(p,g,win){
 const d=p.district;if(!d)return;
 d.games++;
 const z=g.stats[0],j=d.gear[5]-18;
 if([win,z.two>=2,z.ast>=2][j]){
  d.brand[j]++;g.royalty=3;p.coins+=3;
 }
 if(d.history[0]===0&&win||d.history[0]===1&&z.two>=2){g.agentBonus=2;p.coins+=2}
 d.moves=d.moves.map((n,i)=>Math.min(60,Math.floor(n*.5)+(g.reads45?.[i]||0)));
}
function scout(g,key){
 if(g.network||g.training||g.exhibition||g.studio||g.attack||g.mode!=='match'||!g.p?.district)return;
 const i=key==='shoot'?0:key.startsWith('pass')?1:2;
 g.reads45??=[0,0,0];g.reads45[i]++;
 const prior=g.p.district.moves;
 g.mark45=tendency(prior.map((n,j)=>n+g.reads45[j]));
}
root.District={categories,items,perks,effects,targets,drills,scenes,load,buy,match,record,train,answer,pending,tendency,scout};
})(globalThis);
