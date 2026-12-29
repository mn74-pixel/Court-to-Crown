// Three independent stories. Only identifiers and bounded counters travel with a save.
(function(root){
'use strict';
const routes=[['Champion','Campeón'],['Superstar','Superestrella'],['Captain','Capitán']];
const colors=['#ffc659','#ff8fb2','#6bf2ce'];
// Each choice defines an action, target, reputation gains and trade-off.
const pick=(en,es,metric,n,up,down)=>({name:[en,es],metric,n,up,down});
const acts=[
 [
  ['REED','The gym is yours before dawn. What do we work on?','El gimnasio es tuyo al amanecer. ¿Qué entrenamos?',
   pick('Own the elbow','Domina el tiro','shoot',4,3,2),pick('Shut down King','Frena a King','guard',4,0,2)],
  ['REED','Scouts are in the stands. What should they see?','Hay ojeadores en la grada. ¿Qué quieres mostrar?',
   pick('Score from deep','Anota de lejos','two',2,0,1),pick('Control the paint','Domina la zona','reb',3,3,4)],
  ['GHOST','One last spot at camp. Work with Reed or take on the city?','Queda una plaza en el campus. ¿Entrenas con Reed o retas a la ciudad?',
   pick('Reed’s protégé','Discípulo de Reed','win',3,3,2),pick('Street champion','Campeón de la calle','made',12,0,3)]
 ],[
  ['ORBIT','Our first shoot has room for one scene. Pick the opener.','Solo cabe una escena en el anuncio. Elige la primera toma.',
   pick('One-take handles','Bote sin cortes','handle',8,2,3),pick('Trick passes','Pases de fantasía','pass',6,4,0)],
  ['GC TV','The clip took off. Who gets the next interview?','El vídeo se hizo viral. ¿Quién dará la próxima entrevista?',
   pick('A solo cover','Portada en solitario','made',5,2,1),pick('Bring the crew','Invita al equipo','ast',2,1,4)],
  ['ORBIT','The tour starts tonight. Who owns the show?','La gira empieza hoy. ¿Quién protagoniza el espectáculo?',
   pick('Signature deal','Marca propia','two',4,4,1),pick('Fan favourite','Ídolo del público','win',2,2,3)]
 ],[
  ['GHOST','The local court needs a coach. How do you open your first session?','La cancha necesita un entrenador. ¿Cómo abres tu primera sesión?',
   pick('Teach the extra pass','Enseña a pasar','pass',4,1,2),pick('Run a real workout','Entrenamiento real','set',1,3,4)],
  ['THE BLOCK','There is one free evening. Where do you spend it?','Te queda una tarde libre. ¿Dónde la pasas?',
   pick('Team practice','Entreno colectivo','guard',7,1,0),pick('Street clinic','Taller en la calle','handle',16,0,4)],
  ['GHOST','The neighbourhood has backed you. What do you leave behind?','El barrio te ha apoyado. ¿Qué le dejas?',
   pick('A youth academy','Una escuela','ast',4,3,4),pick('A players’ club','Un club de jugadores','win',3,1,2)]
 ]
];
// Price, route, chapters required, ball leather palette or profile trim.
const items=[
 ['Ember',0,-1,0,null],['Solar',12,0,1,['#eda31a','#a64f12','#ffec80']],
 ['Candy',12,1,1,['#ec327d','#961058','#ff97c7']],['Glacier',12,2,1,['#26b8bd','#135c86','#94fff2']],
 ['Crown',0,0,3,['#fff7dd','#a76618','#ffdb83']],['Ultraviolet',0,1,3,['#7b33d3','#412397','#ff90fc']],
 ['Concrete',0,2,3,['#94bbd2','#324465','#effaff']],
 ['Classic',0,-1,0,''],['Finals',18,0,2,'#ffc659'],['Flash',18,1,2,'#ff8fb2'],['District',18,2,2,'#6bf2ce']
];
const count=(n,max)=>Number.isInteger(n)&&n>=0?Math.min(max,n):0;
function offer(s,i,k){
 const a=s.paths[i],step=a.log.length;
 if(step===3||![0,1].includes(k))return null;
 const x=acts[i][step][3+k],same=step>0&&a.log[step-1]===k;
 return {...x,n:x.n-(same?1:0),same,pay:[12,18,28][step]+(step>0&&!same?4:0)};
}
function available(s,j){
 const item=items[j];return !!item&&(item[1]===0&&item[2]===-1||s.paths[item[2]].log.length>=item[3]);
}
// A crossover is won within one completed match. No entry fees or time limits.
const events=[
 {name:'Prime Time',pair:[0,1],goals:[['Win with a two-pointer','Gana con un doble'],['Make 2 two-pointers','Anota 2 dobles']],test:(z,w,k)=>k?z.two>=2:w&&z.two>=1},
 {name:'All Stars',pair:[1,2],goals:[['Win with an assist','Gana con una asistencia'],['Make 3 assists','Da 3 asistencias']],test:(z,w,k)=>k?z.ast>=3:w&&z.ast>=1},
 {name:'Home Court',pair:[2,0],goals:[['Win without turnovers','Gana sin pérdidas'],['Grab 3 rebounds','Consigue 3 rebotes']],test:(z,w,k)=>k?z.reb>=3:w&&z.to===0}
];
const unlocked=(s,i)=>events[i]?.pair.every(j=>s.paths[j].log.length>0);
function enter(s,i,k){
 if(!Number.isInteger(i)||!unlocked(s,i)||s.medals[i]>=0||![0,1].includes(k)||s.ticket)return false;
 s.ticket=[i,k];return true;
}
function load(v){
 const s={paths:routes.map((_,i)=>{
  const raw=v?.paths?.[i],log=[];
  for(const k of (Array.isArray(raw?.log)?raw.log.slice(0,3):[])){if(k!==0&&k!==1)break;log.push(k)}
  return {log,k:log.length<3&&[0,1].includes(raw?.k)?raw.k:-1,value:0};
 }),hint:v?.hint!==false};
 s.paths.forEach((a,i)=>{if(a.k!==-1)a.value=count(v?.paths[i].value,offer(s,i,a.k).n)});
 s.medals=events.map((_,i)=>unlocked(s,i)&&[0,1].includes(v?.medals?.[i])?v.medals[i]:-1);
 s.ticket=null;
 if(Array.isArray(v?.ticket))enter(s,v.ticket[0],v.ticket[1]);
 s.owned=items.map((item,j)=>available(s,j)&&(!item[1]||v?.owned?.[j]===true));
 const valid=j=>Number.isInteger(j)&&s.owned[j];
 s.ball=valid(v?.ball)&&v.ball<7?v.ball:0;
 s.trim=valid(v?.trim)&&v.trim>=7?v.trim:7;
 s.shot=Array.isArray(v?.shot)&&v.shot.length===25&&v.shot.every((n,i)=>Number.isInteger(n)&&n>=0&&n<=([2000,90,750,3][i]??750))?v.shot.slice():null;
 return s;
}
function choose(s,i,k,step){
 const a=s.paths[i];if(!a||step!==a.log.length||a.k!==-1||!offer(s,i,k))return false;
 a.k=k;return true;
}
function progress(p,metric,n=1){
 const s=p.spotlight;if(!s||!(n>0&&Number.isSafeInteger(n)))return;
 s.paths.forEach((a,i)=>{
  const x=offer(s,i,a.k);if(x?.metric===metric)a.value=Math.min(x.n,a.value+n);
 });
}
function claim(p,i){
 const s=p.spotlight,a=s.paths[i];if(!a)return false;
 const x=offer(s,i,a.k);if(!x||a.value!==x.n)return false;
 a.log.push(a.k);a.k=-1;a.value=0;
 const r=p.journey.rep;r[x.up]=Math.min(100,r[x.up]+8);r[x.down]=Math.max(0,r[x.down]-3);
 p.coins+=x.pay;
 items.forEach((item,j)=>{if(!item[1]&&available(s,j))s.owned[j]=true});
 return true;
}
function wear(p,j){
 const s=p.spotlight;if(!Number.isInteger(j)||!available(s,j))return false;
 if(!s.owned[j]){
  if(p.coins<items[j][1])return false;
  p.coins-=items[j][1];s.owned[j]=true;
 }
 s[j<7?'ball':'trim']=j;return true;
}
function match(p,g,win){
 const z=g.stats[0];for(const k of ['made','two','reb','ast'])progress(p,k,z[k]);
 if(win)progress(p,'win');
 const s=p.spotlight;
 if(s?.ticket){
  const [i,k]=s.ticket,won=events[i].test(z,win,k);
  g.special={i,k,won};
  if(won){s.medals[i]=k;s.ticket=null;p.coins+=20}
 }
}
// Only a side profile of the most recent in-game jumper, never camera frames.
function trace(f){
 const out={set(x,y,z){Object.assign(this,{x,y,z})}},h=[];
 let distance,angle,x,z;
 for(let j=0;j<=20;j++){
  f.path.at(.1+.9*j/20,out);
  if(!j){x=out.x;z=out.z;distance=Math.hypot(x,z)}
  if(j===1){
   const dt=.045*f.path.seconds;
   angle=Math.atan2(out.y-h[0]+4.905*dt*dt,Math.hypot(out.x-x,out.z-z));
  }
  h.push(out.y);
 }
 return [Math.round(distance*100),Math.round(angle*180/Math.PI),Math.round(Math.max(...h)*100),f.ok?f.path.clean?3:2:f.dir<0?0:1,...h.map(y=>Math.round(y*100))];
}
root.Spotlight={events,unlocked,enter,trace,routes,colors,acts,items,load,offer,available,choose,progress,claim,wear,match};
})(globalThis);
