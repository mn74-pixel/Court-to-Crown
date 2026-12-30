/* Around a match: the locker room before and after, and a short walk-out film. Always skippable, never a rule of its own:
   the only thing it can change is one small team talk, listed in TALKS. */
window.CourtCinema=({$,S,tr,esc,calm,live,crest})=>{
const KEY='ghostcourt.scenes',stage=$('stage'),root=document.createElement('div');root.id='room51';root.hidden=true;stage.append(root);
let on=true;try{on=localStorage.getItem(KEY)!=='off'}catch{}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),ease=k=>k*k*(3-2*k),mix=(a,b,k)=>a+(b-a)*k;
/* ---- one team talk per match ---- */
const TALKS=[
 {id:'fire',name:['Bring the energy','A tope de energía'],what:['Your takeover starts 30% full','El modo fuego empieza al 30%'],back:['Loud and fast. I like it.','Alto y rápido. Me gusta.'],go:g=>{g.bar[0]=Math.max(g.bar[0],30)}},
 {id:'wall',name:['Lock them down','Cerrojo atrás'],what:['More steals and blocks tonight','Más robos y tapones esta noche'],back:['Nobody gets to the rim.','Nadie llega al aro.'],go:g=>{g.fx={...g.fx,steal:g.fx.steal+.07,block:g.fx.block+.06}}},
 {id:'calm',name:['Trust the shot','Confía en el tiro'],what:['A wider green on the shot meter','Zona verde más ancha al tirar'],back:['Deep breath. Good shots only.','Respira. Solo buenos tiros.'],go:g=>{g.fx={...g.fx,green:g.fx.green+.012}}}
];
const CHAPTERS=[['Chapter 1 · Nobody knows your name','Capítulo 1 · Nadie sabe tu nombre'],['Chapter 2 · People start to watch','Capítulo 2 · La gente empieza a mirar'],['Chapter 3 · They have a plan for you','Capítulo 3 · Tienen un plan para ti'],['Chapter 4 · The big halls','Capítulo 4 · Los grandes pabellones'],['Chapter 5 · No easy nights','Capítulo 5 · No hay noches fáciles'],['Chapter 6 · For the ring','Capítulo 6 · Por el anillo']];
const SAY={
 before:[['Shoes tied. Let us go.','Zapatillas atadas. Vamos.'],['I heard they talk a lot. Fine by me.','Dicen que hablan mucho. Por mí, bien.'],['You draw two, I am open in the corner.','Si te cierran dos, estoy en la esquina.'],['Same as in practice, only louder.','Como en el entreno, pero con más ruido.']],
 star:[['Their number one is {who}. Stay in front.','Su referencia es {who}. No le pierdas de cara.']],
 run:[['{n} wins in a row. Nobody say it out loud.','{n} victorias seguidas. Que nadie lo diga en voz alta.']],
 lost:[['Last game is gone. This one is ours.','El último partido ya pasó. Este es nuestro.']],
 win:[['That is how you share a ball!','¡Así se comparte un balón!'],['Did you hear them out there?','¿Oísteis a la gente?'],['Leave the ball here. It needs a rest.','Dejad el balón aquí. Necesita descansar.']],
 close:[['My heart is still in the last minute.','Mi corazón sigue en el último minuto.']],
 loss:[['We had it. Next time we finish it.','Lo teníamos. La próxima lo cerramos.'],['Heads up. We learn and we come back.','Cabeza alta. Aprendemos y volvemos.'],['They were better tonight. Only tonight.','Hoy fueron mejores. Solo hoy.']]
};
const TRAIT={aggression:['Hungry','Agresivo'],iq:['Reads the game','Lee el juego'],confidence:['Sure of the shot','Seguro'],nerve:['Ice cold','Sangre fría']};
let g=null,kind='',t=0,join=0,done=null,film=null,ready=false,left=0;
const line=(set,n,fill={})=>{let s=tr(...SAY[set][n%SAY[set].length]);for(const k in fill)s=s.replace('{'+k+'}',fill[k]);return s};
const first=i=>g.cast[i].name.split(' ')[0];
const star=()=>[3,4,5].reduce((a,i)=>(g.cast[i].rate||0)>(g.cast[a].rate||0)?i:a,3);
const quote=(i,text)=>'<blockquote><b>'+esc(first(i))+'</b>'+esc(text)+'</blockquote>';
/** true when a scene took over the picture; call after World.lineup() */
function before(game,info){
 if(!on||game.network)return false;g=game;kind='before';t=join=0;film=null;ready=false;
 const l=info.legend,foe=g.foe||info.foe,run=l?.run||0,lost=l?.hist?.[0]&&l.hist[0][2]<l.hist[0][3],n=(l?.rec?.[9]||0)+g.round;
 const what=run>2&&n%2?line('run',0,{n:run}):lost&&n%2?line('lost',0):n%3===1?line('star',0,{who:g.cast[star()].name.split(' ')[0]}):line('before',n);
 g.stage51=info;
 root.innerHTML='<div class="top51"><small>'+tr('Locker room','Vestuario')+'</small><b>'+esc(info.us)+' <i>vs</i> '+esc(String(g.rival))+'</b></div>'+
  '<div class="sheet51">'+(foe?.tactic?'<p class="plan51"><b>'+esc(tr(...foe.tactic.tag))+'</b> '+esc(tr(...foe.tactic.tip))+'</p>':'')+quote(1+n%2,what)+
  '<h3>'+tr('What do you tell your team?','¿Qué le dices al equipo?')+'</h3><div class="talks51">'+TALKS.map((a,i)=>'<button type="button" data-talk="'+i+'"><b>'+tr(...a.name)+'</b><span>'+tr(...a.what)+'</span></button>').join('')+'</div>'+
  '<button type="button" class="skip51" data-skip>'+tr('Straight to the court','Directo a la pista')+'</button></div>';
 open(info.us);return true;
}
function after(game,then){
 if(!on||game.network||calm())return false;g=game;const won=g.score[0]>g.score[1],d=Math.abs(g.score[0]-g.score[1]),n=g.score[0]+g.score[1]*3;kind=won?'win':'loss';t=0;film=null;ready=false;done=then;left=8;
 const best=[0,1,2].reduce((a,i)=>g.lines[i].pts+g.lines[i].ast+g.lines[i].reb>g.lines[a].pts+g.lines[a].ast+g.lines[a].reb?i:a,0),b=g.lines[best];
 root.innerHTML='<div class="top51"><small>'+(won?tr('After the win','Tras la victoria'):tr('After the game','Tras el partido'))+'</small><b>'+g.score.join(' : ')+'</b></div>'+
  '<div class="sheet51">'+quote(1+n%2,won&&d<=2?line('close',0):line(won?'win':'loss',n))+
  '<p class="best51"><small>'+tr('Best on the floor','Lo mejor del partido')+'</small><b>'+esc(best?g.cast[best].name:S.name||tr('You','Tú'))+'</b><span>'+b.pts+' '+tr('points','puntos')+' · '+b.ast+' '+tr('assists','asistencias')+' · '+b.reb+' '+tr('rebounds','rebotes')+'</span></p>'+
  '<button type="button" class="go51" data-skip>'+tr('See the result','Ver el resultado')+'</button></div>';
 open(g.stage51?.us||'CTC');Beat.cheer(won?'yes':'no',won?.5:.2);return true;
}
function open(us){root.className=kind;root.hidden=false;World.room.enter(String(us).toUpperCase());document.body.classList.add('room51');live.overlay=frame;Beat.fx('whoosh',.6)}
function close(){
 if(!g)return;const f=done;World.room.leave();root.hidden=true;root.innerHTML='';document.body.classList.remove('room51','film51');g=null;film=null;done=null;live.overlay=null;f?.();
}
root.onclick=e=>{
 if(!g)return;if(film){if(film.at>.15)close();return}
 const b=e.target.closest('button');if(!b||ready)return;
 if(b.dataset.skip!==undefined){close();return}
 const talk=TALKS[b.dataset.talk];if(!talk)return;
 ready=true;talk.go(g);g.talk51=talk.id;Beat.hit('catch');b.classList.add('chosen');
 root.querySelector('.sheet51').innerHTML=quote(1+g.round%2,tr(...talk.back))+'<p class="plan51"><b>'+tr(...talk.name)+'</b> '+tr(...talk.what)+'</p>';
};
/* ---- the walk-out film: the place, their best player, you ---- */
function roll(){
 if(calm()){close();return}
 World.room.leave();document.body.classList.add('film51');const info=g.stage51,s=star(),c=g.cast[s];
 const trait=Object.keys(TRAIT).reduce((a,k)=>(c[k]||0)>(c[a]||0)?k:a,'iq');
 film={at:0,cut:-1,shots:[
  {for:1.55,small:info.chapter!=null?tr(...CHAPTERS[info.chapter]):tr('Tonight','Hoy'),big:info.place,see:(k,ps)=>[[mix(3.6,1.8,k),mix(4.6,2.45,k),mix(15.5,12.6,k)],[0,mix(.9,1.5,k),3],54]},
  {for:1.35,small:tr('Watch out for','Cuidado con')+' · '+tr(...TRAIT[trait]),big:c.name,see:(k,ps)=>face(ps[s].g,mix(-.75,-.35,k),mix(2.15,1.75,k),mix(1.05,1.5,k)),who:s},
  {for:1.35,small:info.us,big:S.name||tr('You','Tú'),see:(k,ps)=>face(ps[0].g,mix(.8,.3,k),mix(2.4,1.8,k),mix(1.08,1.48,k)),who:0}
 ]};
 root.innerHTML='<div class="title51"><small></small><b></b></div><button type="button" class="next51">'+tr('Skip','Saltar')+'</button>';root.className='film';Beat.cheer('yes',.7);
}
const face=(o,side,far,h)=>{const a=o.rotation.y+side;return [[o.position.x+Math.sin(a)*far,h,o.position.z+Math.cos(a)*far],[o.position.x,1.52,o.position.z],38]};
function frame(dt){
 if(!g)return;dt=Math.min(dt,.05);
 if(film){
  film.at+=dt;let u=film.at,n=0;while(n<film.shots.length&&u>film.shots[n].for)u-=film.shots[n++].for;
  if(n>=film.shots.length){close();return}
  const s=film.shots[n];
  if(n!==film.cut){film.cut=n;const box=root.querySelector('.title51');box.children[0].textContent=s.small;box.children[1].textContent=s.big;box.style.animation='none';void box.offsetWidth;box.style.animation='';Beat.fx('whoosh',.5)}
  // The introduction must not consume game time.
  World.halfCourt(g,dt,true,null,{calm:false,star:s.who,shot:(x,ps,ball,shot)=>{const [e,l,f]=s.see(ease(clamp(u/s.for,0,1)),ps);shot(new THREE.Vector3(...e),new THREE.Vector3(...l),f)}});
  return;
 }
 t+=dt;if(ready){join=Math.min(1,join+dt*1.5);if(join>=1&&(left+=dt)>.75){left=0;roll();return}}else if(kind==='before')left=0;
 else if((left-=dt)<=0){close();return}
 World.room.frame({kind,t,dt,join,calm:calm()});
}
return {before,after,close,TALKS,drop(){done=null;close()},get showing(){return !!g},get on(){return on},set on(v){on=v;try{localStorage.setItem(KEY,v?'on':'off')}catch{}}};
};
