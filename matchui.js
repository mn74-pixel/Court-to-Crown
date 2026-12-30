/* Everything you touch and read during a live match (street.js): stick, buttons, shot meter, momentum, takeover,
   talk, clutch time and instant replays. The season screen only starts it, steps the rules and asks for the next frame. */
window.MatchUI=({$,S,tr,esc,calm,legend,save,pause})=>{
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),stage=$('stage'),root=document.createElement('div');
root.id='live51';root.hidden=true;
const I={ball:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9.5"/><path d="M2.5 12h19M12 2.5v19M5.3 5.3c4 4 4 9.4 0 13.4M18.7 5.3c-4 4-4 9.4 0 13.4"/></svg>',
 move:'<svg viewBox="0 0 24 24"><path d="M3 7h9l-3-4M12 7l-3 4M21 17h-9l3-4M12 17l3 4"/></svg>',pass:'<svg viewBox="0 0 24 24"><path d="M3 17C7 7 14 5 21 8M15 4l6 4-5 5"/></svg>',
 pick:'<svg viewBox="0 0 24 24"><circle cx="9" cy="5" r="2.5"/><path d="M4 21V13q0-3 5-3t5 3v8M18 6v13M21 6v13"/></svg>',jump:'<svg viewBox="0 0 24 24"><path d="M12 21V4M5 11l7-7 7 7M5 21h14"/></svg>',
 steal:'<svg viewBox="0 0 24 24"><path d="M7 21c-3-3-4-6-4-9l3 1 0-7q1.5-2 3 0V4q1.5-2 3 0v2q1.5-2 3 0v3q2-1.5 3 0v6q0 4-3 6z"/></svg>',swap:'<svg viewBox="0 0 24 24"><circle cx="6" cy="6" r="3"/><circle cx="18" cy="18" r="3"/><path d="M12 5q7 0 7 7M12 19q-7 0-7-7M16.5 10l2.5 2.5L21.5 10M2.5 14L5 11.5 7.5 14"/></svg>',
 fire:'<svg viewBox="0 0 24 24"><path d="M12 1.5c1 4 6 6.5 6 12a6.5 6.5 0 0 1-13 .5c0-3 1.5-4.5 2.5-6.5 1 1 1.5 2 1.5 3C11.5 8 12.5 5 12 1.5z"/></svg>'};
root.innerHTML='<div id="edge51"></div><div id="mo51"><i></i></div><p id="say51" role="status" style="margin-block:0"></p><div id="big51" aria-hidden="true"></div><div id="zone51"></div><div id="stick51"><i></i></div><div id="gas51"><i></i></div>'+
 '<div id="meter51"><i></i><u></u><b></b></div><div id="note51"></div><div id="hint51" hidden><span></span><button type="button">×</button></div>'+
 '<div id="keys51"><button type="button" data-k="main"></button><button type="button" data-k="move"></button><button type="button" data-k="pass"></button><button type="button" data-k="pick"></button></div>'+
 '<button type="button" id="power51"><span>'+I.fire+'</span><em></em></button><div id="chips51"></div><p id="wait51" role="status" hidden></p><div id="film51"><b></b><button type="button"></button></div>';
stage.append(root);
const el=Object.fromEntries(['edge','mo','say','big','zone','stick','gas','meter','note','hint','keys','power','chips','film'].map(k=>[k,root.querySelector('#'+k+'51')]));
const [moBar,knob,gasBar,fill,green,pin,hintText,hintX,filmTag,filmSkip,powerWord]=[el.mo.firstChild,el.stick.firstChild,el.gas.firstChild,...el.meter.children,...el.hint.children,...el.film.children,el.power.lastChild];
const say51=t=>{el.say.textContent=t;el.say.classList.add('on');clearTimeout(sayT);sayT=setTimeout(()=>el.say.classList.remove('on'),1700+t.length*34)};
const voice=CourtVoice({lang:()=>S.lang==='es',show:say51});
const REPLAY='ghostcourt.replays';let sayT,noteT,bigT,g=null,keys={},stick=null,held=false,tapped=false,want=false,side=-1,touch=matchMedia('(pointer:coarse)').matches;
let clips=[],film=null,lastFilm=-99,films=0,replays=true,beatAt=0,tight=false,ended=0,wasScore='',noise=.2,ankle=0,wind=0,chatKey='',hint=-1,hintAt=0,learned=0,overlay=null;
try{replays=localStorage.getItem(REPLAY)!=='off'}catch{}
const me=()=>S.name,foe=()=>g.rival,nameOf=i=>i===0?me():g.cast[i].name.split(' ')[0];
/* ---- talk: friendly, and about basketball only ---- */
const lifts=[['Keep moving, we have them!','¡Seguid así, son nuestros!'],['Great look! Same again!','¡Buen pase! ¡Otra igual!'],['Hands up, one more stop!','¡Manos arriba, otra defensa!'],['Breathe. We run our play.','Respirad. Jugamos lo nuestro.']];
const dares=[['You left me open. Bold.','Me dejas solo. Qué valiente.'],['That was my warm-up move.','Eso era el calentamiento.'],['Want me to go slower?','¿Voy más despacio?'],['Tie your shoes, here I come.','Átate las zapas, que voy.']];
const tips=()=>[
 touch?tr('Drag on the left to run.','Arrastra a la izquierda para correr.'):tr('Run with W A S D or the arrows.','Corre con W A S D o las flechas.'),
 touch?tr('Hold the ball button, let go on green.','Mantén el botón del balón y suelta en verde.'):tr('Hold Space, let go on green.','Mantén Espacio y suelta en verde.'),
 tr('Jump as they shoot. Tap again on landing or try Steal.','Salta al tiro. Repite al caer o intenta robar.'),
 tr('Dribble when the defender leans the other way. They may fall.','Regatea cuando el defensor vaya al otro lado. Puede perder los pies.'),
 tr('A teammate is cutting: pass, then tap the ball at the rim.','Un compañero corta: pasa y toca el balón junto al aro.'),
 tr('Takeover is ready. Tap the flame.','Modo fuego listo. Toca la llama.'),
 tr('The floor glows where you shoot best.','El suelo brilla donde mejor tiras.')];
function tip(i,force){
 const l=legend();if(l.hints>>i&1||learned>>i&1||hint===i||hint>=0&&!force)return;
 hint=i;hintAt=g.elapsed;hintText.textContent=tips()[i];hintX.setAttribute('aria-label',tr('Hide hint','Ocultar consejo'));el.hint.hidden=false;
}
function known(i,forever=true){if(hint===i){hint=-1;el.hint.hidden=true}learned|=1<<i;const l=legend();if(forever&&!(l.hints>>i&1)){l.hints|=1<<i;save()}}
hintX.onclick=()=>{if(hint>=0)known(hint)};
/* ---- buttons ---- */
const btn=k=>el.keys.querySelector('[data-k='+k+']');
const role=()=>g.attack?2:g.network&&g.owner!==0?1:0; // 0 you have the ball, 1 a teammate has it, 2 defence
const board62=()=>g.phase==='air'&&!(g.flight.scored&&g.flight.ok)&&!g.alone;
function dress(){
 const d=g.attack,n=role();el.keys.classList.toggle('def',!!d);el.keys.classList.toggle('few',g.size===1||n===1);
 const rows=board62()?{main:['jump',tr('REBOUND','REBOTE')]}:d?{main:['jump',tr('Jump','Saltar')],move:['steal',tr('Steal','Robar')],...(g.network||g.size===1?{}:{pass:['swap',tr('Switch','Cambio')]})}:n?{main:['pass',tr('Call','Pedir')],move:['pick',tr('Screen','Bloqueo')]}:g.size===1?{main:['ball',tr('Shoot','Tirar')],move:['move',tr('Dribble','Regate')]}:{main:['ball',tr('Shoot','Tirar')],move:['move',tr('Dribble','Regate')],pass:['pass',tr('Pass','Pase')],pick:['pick',tr('Screen','Bloqueo')]};
 for(const k of ['main','move','pass','pick']){const b=btn(k);b.hidden=!rows[k];b.style.display=rows[k]?'':'none';if(rows[k])b.innerHTML=I[rows[k][0]]+'<span>'+rows[k][1]+'</span>'}
}
const busy=()=>!g||g.session==='poster'||film||ended||overlay||root.hidden||pause.on;
function press(k){
 if(busy())return;pause.awake();
 if(k==='main'){
  if(g.phase==='air'){if(board62())g.act('jump');return}
  if(g.attack){g.act('jump');known(2,false);if(g.phase==='live')Beat.fx('squeak',.7);return}
  if(role()){g.act('hold');return}
  if(g.meter&&tapped){shoot();return}
  held=true;tapped=false;want=!g.act('hold');return;
 }
 if(k==='move'&&role()===1){g.act('pick');return}
 if(k==='move'){if(g.act(g.attack?'steal':'move')&&!g.attack){Beat.fx('squeak');known(3,false)}return}
 g.act(k==='pick'?'pick':g.attack?'switch':'pass');
}
function shoot(){if(!g.meter)return;tapped=false;held=false;g.act('shoot')}
function release(k){
 if(k!=='main')return;const was=held;held=false;want=false;
 if(!was||busy()||g.attack||!g.meter)return;
 // A quick tap starts the meter; the next tap lets go. Holding works as well.
 if(g.meter.t<.17){tapped=true;return}
 shoot();
}
function cancelShot57(){
 held=want=tapped=false;
 if(!g||g.attack||g.phase!=='live'||!g.meter)return;
 if(g.network)g.act('cancelShot');
 else g.meter=null;
 el.meter._live=false;el.meter.className='';
}
for(const b of el.keys.children){
 b.onpointerdown=e=>{e.preventDefault();b.classList.add('down');try{b.setPointerCapture(e.pointerId)}catch{}press(b.dataset.k)};
 b.onpointercancel=b.onlostpointercapture=()=>{if(!b.classList.contains('down'))return;b.classList.remove('down');if(b.dataset.k==='main')cancelShot57()};
 b.onpointerup=()=>{if(!b.classList.contains('down'))return;b.classList.remove('down');release(b.dataset.k)};
 b.onclick=e=>{if(e.detail===0){press(b.dataset.k);if(b.dataset.k==='main')held=false,tapped=!!g?.meter}};
}
const power=()=>{if(busy())return;pause.awake();if(g.unleash())known(5)};
el.power.onpointerdown=e=>{e.preventDefault();power()};el.power.onclick=e=>{if(!e.detail)power()};
/* ---- stick: put the thumb down anywhere on the left ---- */
const REST=()=>{el.stick.style.left=el.stick.style.bottom=el.stick.style.top='';el.stick.classList.remove('on');knob.style.transform=''};
el.zone.onpointerdown=e=>{
 if(stick||busy())return;e.preventDefault();const r=stage.getBoundingClientRect(),x=clamp(e.clientX-r.left,58,r.width/2),y=clamp(e.clientY-r.top,60,r.height-60);
 stick={id:e.pointerId,x,y,dx:0,dy:0};try{el.zone.setPointerCapture(e.pointerId)}catch{}
 el.stick.classList.add('on');Object.assign(el.stick.style,{left:x-58+'px',top:y-58+'px',bottom:'auto'});
};
el.zone.onpointermove=e=>{
 if(stick?.id!==e.pointerId)return;const r=stage.getBoundingClientRect();let dx=e.clientX-r.left-stick.x,dy=e.clientY-r.top-stick.y;const d=Math.hypot(dx,dy),m=46;
 // The base follows a thumb that wanders off.
 if(d>m*1.5){stick.x+=dx*(1-m*1.5/d);stick.y+=dy*(1-m*1.5/d);el.stick.style.left=stick.x-58+'px';el.stick.style.top=stick.y-58+'px';dx*=m*1.5/d;dy*=m*1.5/d}
 const q=Math.min(1,m/Math.max(1,d));knob.style.transform='translate('+dx*q+'px,'+dy*q+'px)';stick.dx=clamp(dx/m,-1,1);stick.dy=clamp(dy/m,-1,1);
};
el.zone.onlostpointercapture=el.zone.onpointerup=el.zone.onpointercancel=e=>{if(stick?.id===e.pointerId){stick=null;REST()}};
function steer(){
 let x=stick?.dx||0,y=stick?.dy||0;
 if(!stick){x=(keys.right?1:0)-(keys.left?1:0);y=(keys.down?1:0)-(keys.up?1:0);const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}}
 g.stick=[x,y];if(Math.hypot(x,y)>.3){pause.awake();if(g.elapsed-hintAt>1.2)known(0)}
}
const MAP={KeyW:'up',ArrowUp:'up',KeyS:'down',ArrowDown:'down',KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right'},HIT={Space:'main',KeyF:'move',ShiftLeft:'move',KeyE:'pass',KeyQ:'pick',KeyJ:'main',KeyK:'move',KeyL:'pass',KeyI:'pick'};
/** keyboard; true when the key was ours */
function key(e,down){
 if(!g||root.hidden)return false;
 if(film&&down&&(e.code==='Space'||e.code==='Enter')){stopFilm();return true}
 if(MAP[e.code]){keys[MAP[e.code]]=down;return true}
 const k=HIT[e.code];if(k){if(e.repeat)return true;touch=false;btn(k)?.classList.toggle('down',down);down?press(k):release(k);return true}
 if(down&&!e.repeat){if(e.code==='KeyR'||e.code==='KeyT'){power();return true}if(g.chat&&(e.code==='Digit1'||e.code==='Digit2')){speak(e.code==='Digit1'?0:1);return true}}
 return false;
}
/* ---- messages ---- */
function big(text,cls=''){el.big.textContent=text;el.big.className='';void el.big.offsetWidth;el.big.className='on '+cls;clearTimeout(bigT);bigT=setTimeout(()=>el.big.className='',1300)}
function note(text,hit){el.note.textContent=text;el.note.className='on'+(hit?' hit':'');clearTimeout(noteT);noteT=setTimeout(()=>el.note.className='',900)}
function speak(i){const r=g?.speak(i);el.chips.classList.remove('on');chatKey='';if(!r)return;pause.awake();
 const line=(i?dares:lifts)[r.line];big(tr(...line),'cool');
 if(r.kind!=='lift')setTimeout(()=>g&&voice.event(r.kind,fillIn()),700)}
el.chips.onpointerdown=e=>{const b=e.target.closest('button');if(b){e.preventDefault();speak(+b.dataset.i)}};
el.chips.onclick=e=>{const b=e.target.closest('button');if(b&&!e.detail)speak(+b.dataset.i)};
const fillIn=(more={})=>({me:me(),foe:foe(),place:g.place||tr('the court','la pista'),who:g.flight?nameOf(g.flight.who):me(),...more});
const clip=(kind,from,to,rank)=>{clips.push({kind,from,to,rank,x:g.holder.x,z:g.holder.z});clips=clips.filter(c=>g.elapsed-c.from<7.5).sort((a,b)=>b.rank-a.rank).slice(0,4)};
const words={fooled:['Bit on the fake!','¡Picó la finta!'],shook:['Beaten off the dribble','Se te escapa'],reach:['Reached too early','Mano a destiempo'],clock:['Shot clock','Posesión agotada'],oreb:['Offensive board','Rebote de ataque'],dreb:['Rebound','Rebote']};
/** one event from the rules */
function event(a){
 if(a.talk!=null){const l=(a.talk>3?dares:lifts)[a.talk%4];say51(nameOf(a.who)+': '+tr(...l));return}
 if(a.call!=null){say51(nameOf(a.call)+tr(' wants the ball',' pide el balón'));Beat.fx('squeak',.5);return}
 const t=g.elapsed,f=g.flight,say=(k,m)=>voice.event(k,fillIn(m));
 if(a==='net'){Beat.hit('swish',f?.clean);if(f)World.live.bump(f.poster?1.23:f.dunk?1:.25)}
 else if(a==='catch')Beat.hit('catch');
 else if(a==='green'){note(tr('Perfect','Perfecto'),true);known(1);Beat.fx('ding')}
 else if(a==='ankle'){big(tr('Ankle breaker!','¡Tobillos rotos!'));say('ankle');Beat.cheer('wow');noise=1;World.live.bump(.6);ankle=.5;clip('ankle',t-1.15,t+1.05,5);known(3)}
 else if(a==='fooled'){note(tr(...words.fooled),true);Beat.cheer('wow',.35)}
 else if(a==='shook')big(tr(...words.shook),'bad');
 else if(a==='block'){big(tr('Blocked!','¡Tapón!'),'cool');say('block',{who:nameOf(f.blocked)});Beat.cheer('yes');Beat.hit('catch');noise=.9;World.live.bump(.8);clip('block',t-1,t+1.15,4)}
 else if(a==='blocked'){big(tr('Blocked','Taponado'),'bad');say('blocked');Beat.cheer('no',.7);Beat.hit('catch')}
 else if(a==='steal'){big(tr('Steal!','¡Robo!'),'cool');say('steal');Beat.cheer('yes',.6);noise=.8}
 else if(a==='stolen'){say('stolen');Beat.cheer('no',.5)}
 else if(a==='dunk'){const oop=f.lob;big(f.poster?'POSTER!':f.style==='putback'?'PUTBACK!':oop?'Alley-oop!':tr('Dunk!','¡Mate!'));say(oop?'oop':'dunk');Beat.cheer('wow');noise=1;clip(oop?'oop':'dunk',t-g.time-.9,t+.95,oop?6:4.5)}
 else if(a==='two'){big(tr('Two!','¡Dos!'));say('two');Beat.cheer('yes',.8);noise=.8}
 else if(a==='make'){say(f.perfect?'green':'make');Beat.cheer('yes',.45);noise=Math.max(noise,.55)}
 else if(a==='against'){say('against');Beat.cheer('no',.3)}
 else if(a==='stop')say('stop');
 else if(a==='ready'){Beat.fx('ding');tip(5,true)}
 else if(a==='power'){big(tr('Takeover!','¡Modo fuego!'));say('power');Beat.fx('rise');Beat.cheer('yes');noise=1}
 else if(a==='foe-power'){big(tr('They heat up','Se calientan'),'bad');say('foe-power')}
 else if(a==='overtime')big(tr('Overtime','Prórroga'));
 else if(a==='wind')wind=t;
 else if(a==='chat')chatKey='';
}
function scores(){
 const key=g.score.join();if(key===wasScore)return;const [a,b]=wasScore?wasScore.split(',').map(Number):[0,0];wasScore=key;
 if(g.runs[0]>=6&&g.runs[0]-(g.score[0]-a)<6)voice.event('run',fillIn({n:g.runs[0]}));
 if(a<b&&b-a<=2&&g.score[0]>=g.score[1]&&g.tally.down>=5)voice.event('comeback',fillIn());
}
/* ---- instant replay ---- */
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
const angles={
 dunk:(c,k,p,b)=>[V((c.x<0?-1:1)*(2.5+.5*k),.75+.5*k,3.1-.8*k),V(b.x*.6,lerp(b.y,2.2,.45),b.z*.5),46],
 ankle:(c,k,p,b)=>[V(p.x+(c.x<0?2.7:-2.7)*Math.cos(k*.7),.62,p.z-1.7-1.1*Math.sin(k*.9)),V(p.x,.88,p.z-.5),44],
 block:(c,k,p,b)=>[V(p.x+(c.x<0?3.3:-3.3),1.1,p.z+1.5-1.6*k),V(p.x*.7+b.x*.3,1.75,p.z*.7+b.z*.3),43],
 // First the shooter from the side, then the ball dropping toward the lens under the rim.
 deep:(c,k,p,b)=>{const r=Math.max(.5,Math.hypot(p.x,p.z)),x=-p.x/r,z=-p.z/r,s=p.x<0?1:-1;
  if(Math.hypot(b.x-p.x,b.z-p.z)>r*.42&&r>2)return [V(-s*(2.1-.3*k),2.1+.5*k,3.1-.6*k),V(b.x*.35,lerp(b.y,2.9,.5),b.z*.35),50];
  return [V(p.x+x*(1.1+.5*k)-z*s*2.7,1.05+.25*k,p.z+z*(1.1+.5*k)+x*s*2.7),V(p.x+x*.25,1.5+.25*Math.max(0,b.y-1.8),p.z+z*.25),46]}};
// Track the lob from the opposite baseline.
angles.oop=(c,k,p,b)=>[V((c.x<0?1:-1)*(3.2-.75*k),1.25+1.25*k,2.5+.7*k),V(.42*b.x,lerp(2.35,b.y,.48),.45*b.z),51];
const lerp=(a,b,k)=>a+(b-a)*k;
function startFilm(c){
 const tape=World.live.tape;if(!tape.length||tape[0].elapsed>c.from+.35)return false;
 film={...c,at:Math.max(c.from,tape[0].elapsed),end:Math.min(c.to,tape[tape.length-1].elapsed),shot:tape[tape.length-1]};
 films++;lastFilm=g.elapsed;filmTag.textContent=c.kind==='final'?tr('WINNER','GANADOR'):tr('REPLAY','REPETICIÓN');filmSkip.textContent=tr('Skip','Saltar');
 root.classList.add('film');el.film.classList.add('on');Beat.fx('whoosh');held=want=tapped=false;stick=null;REST();return true;
}
function stopFilm(){if(!film)return;film=null;root.classList.remove('film');el.film.classList.remove('on');World.live.cut();Beat.fx('whoosh',.7)}
el.film.onpointerdown=e=>{e.preventDefault();stopFilm()};filmSkip.onclick=e=>{e.stopPropagation();stopFilm()};
function filmFrame(dt){
 const c=film,span=c.end-c.from,k=clamp((c.at-c.from)/span,0,1);c.at+=dt*(.46+.48*Math.min(1,((k-.59)/.34)**2));
 if(c.at>=c.end){stopFilm();return false}
 const v=World.live.between(g,c.at),lens=angles[c.kind==='final'?(c.dunk?'dunk':'deep'):c.kind]||angles.deep;
 World.halfCourt(v,dt,true,null,{calm:false,shot:(g2,ps,ball,shot)=>{const p=ps[c.kind==='block'||c.kind==='ankle'||c.kind==='final'?v.owner:v.owner].g.position;shot(...lens(c,k,p,ball.position))}});
 return true;
}
/* ---- frame ---- */
const set=(e,k,v)=>{if(e['_'+k]===v)return;e['_'+k]=v;if(k==='t')e.textContent=v;else if(k==='s')e.style.transform=v;else e.classList.toggle(k,v)};
// Keep tap targets fixed. Fade only the control crossing a player.
let nextCheck=0;
function clearSight(){
 const now=performance.now();if(now<nextCheck)return;nextCheck=now+110;
 const bounds=stage.getBoundingClientRect();if(bounds.width<=bounds.height)return;
 const players=[];
 for(let i=0;i<6;i++)if(!g.out(i)){
  const a=World.spot(i,1),b=World.spot(i,0);
  if(a?.seen&&b)players.push({x:a.x+bounds.x,y:a.y+bounds.y,h:Math.abs(b.y-a.y)});
 }
 const controls=[el.stick,el.power,...el.keys.children];
 const boxes=controls.map(e=>e.getBoundingClientRect());
 controls.forEach((e,i)=>{
  const r=boxes[i],x=r.x+r.width/2,y=r.y+r.height/2;
  set(e,'over60',!!r.width&&players.some(p=>Math.abs(p.x-x)<r.width/2+.4*p.h&&Math.abs(p.y-y)<r.height/2+p.h));
 });
}
function draw(dt,close){
 const m=g.meter,mine=g.mine;
 const layout=role()+(board62()?3:0);if(side!==layout||!btn('main').firstChild){side=layout;dress();held=want=tapped=false}
 set(moBar,'s','scaleX('+(g.mo/5).toFixed(2)+')');set(el.mo,'away',g.mo<0);
 const gas=g.floor[mine].gas/100;set(gasBar,'s','scaleX('+gas.toFixed(2)+')');set(el.gas,'low',gas<.3);
 // takeover
 const p=g.power?100*g.hot[0]/18:g.bar[0],ready=g.bar[0]>=100&&!g.power;
 if(el.power._p!==Math.round(p)){el.power._p=Math.round(p);el.power.style.setProperty('--p',Math.round(p));el.power.setAttribute('aria-label',tr('Takeover ','Modo fuego ')+Math.round(p)+'%')}
 set(el.power,'ready',ready);set(el.power,'live',g.power);set(powerWord,'t',tr('TAKEOVER','MODO FUEGO'));
 // meter
 const free=g.phase==='live';
 if(want&&held&&free&&!g.attack)want=!g.act('hold');
 if(m&&!role()){
  const at=World.spot(g.owner,1.15);if(at){const x=clamp(at.x,10,stage.clientWidth-70);el.meter.style.transform='translate('+x+'px,'+at.y+'px)';el.note.style.transform='translate('+x+'px,'+at.y+'px)'}
  const top=1.06,w=m.green/top*100;green.style.height=w+'%';green.style.bottom=(Street.GREEN/top*100-w/2)+'%';
  const k=clamp(m.t/m.span/top,0,1);fill.style.transform='scaleY('+k+')';pin.style.bottom='calc('+k*100+'% - 2px)';
  el.meter.className='on';el.meter._live=true;
 }else if(el.meter._live&&!(g.network&&g.wait>0&&free)){
  el.meter._live=false;const f=g.flight;tapped=false;
  if(f&&g.phase==='air'&&f.when!=null&&f.blocked==null&&f.who<3){el.meter.className=(f.perfect?'hit ':'')+'end on';if(!f.perfect)note(typeof f.miss==='string'?f.miss:g.last51(f),false);setTimeout(()=>{if(!el.meter._live)el.meter.className=''},850)}
  else el.meter.className='';
 }
 const main=btn('main'),jump=g.floor[mine].leap;
 const airborne=g.attack&&jump>=0&&free;
 set(main,'recover',!!airborne);
 if(airborne){
  const step=Math.round(36*clamp(jump/.78,0,1));
  if(main._angle!==step){main._angle=step;main.style.setProperty('--landing',step*10+'deg')}
 }
 // defence cue: he raises the ball
 set(btn('main'),'cue',board62()&&Math.abs(g.time-(g.flight.blocked!=null?1.12:1.38))<.2||!!g.attack&&g.wind>0&&g.wind<.36&&g.floor[mine].leap<0||g.phase==='pass'&&!g.attack&&!!g.lastPass?.lob&&g.lastPass.tap==null&&g.time>g.lastPass.duration-.3);
 set(btn('main'),'off',!(free||g.phase==='pass'||g.phase==='air'));for(const k of ['move','pass','pick'])set(btn(k),'off',!free||k==='move'&&g.attack&&g.floor[mine].grab>0);
 // talk
 if(g.chat){const key=g.chat.to+'.'+g.chat.line+'.'+g.chatAt;if(key!==chatKey){chatKey=key;el.chips.innerHTML='<button type="button" data-i="0"><b>'+tr('Team','Equipo')+'</b>'+esc(tr(...lifts[g.chat.line]))+'</button><button type="button" data-i="1"><b>'+esc(g.cast[g.chat.to].name.split(' ')[0])+'</b>'+esc(tr(...dares[g.chat.line]))+'</button>';el.chips.classList.add('on')}}
 else if(chatKey){chatKey='';el.chips.classList.remove('on')}
 // clutch
 const c=!!g.closing;
 if(c!==tight){tight=c;if(c){voice.event('clutch',fillIn());Beat.cheer('yes',.8)}}
 set(el.edge,'tight',c&&!g.power);set(el.edge,'power',g.power);
 if(c&&!ended){beatAt-=dt;if(beatAt<=0){beatAt=g.clock<15||Math.max(...g.score)>=g.targetScore-1?.72:.95;Beat.heart(.9);if(!calm()){el.edge.classList.add('beat');setTimeout(()=>el.edge.classList.remove('beat'),140)}}}
 // the crowd follows the score: louder when it is close, when you lead, and right after a big play
 noise=Math.max(0,noise-dt*.22);const base=.22+.03*Math.max(0,g.mo)+(c?.25:0)+(Math.abs(g.score[0]-g.score[1])<3?.06:0)+Math.min(.12,g.round*.005);Beat.bed(clamp(Math.max(base,noise),0,1));
 // hints, one at a time, only until you have done it once
 if(hint<0&&!g.done&&free){
  if(!(learned&1)&&g.elapsed>1&&g.elapsed<20)tip(0);
  if(role()===1){}else if(!g.attack&&g.posTime>1.2)tip(1);else if(g.attack)tip(2);
  if(!role()&&g.recipients.some(j=>g.isOpenCut(g.floor[g.off+j])))tip(4);
  if(g.elapsed>45&&!g.attack)tip(3);
 }
 if(hint>=0&&g.elapsed-hintAt>(hint===0?9:6)){learned|=1<<hint;hint=-1;el.hint.hidden=true}
 if(replays&&!calm()&&!ended)World.live.record(g);
 World.halfCourt(g,dt,close,null,{calm:calm(),shot:ended?finale:undefined,target:role()||g.phase!=='live'?null:g.recipients.length?g.aim():null});
 clearSight();
}
/** after the whistle the lens walks around the best of the winners */
function finale(v,ps,ball,shot,A){
 const w=g.score[0]>g.score[1]?0:3,i=v.owner>=w&&v.owner<w+3?v.owner:w,p=ps[i].g,a=p.rotation.y-.55+(calm()?0:ended*.16),d=A<.8?3.3:2.9;
 if(g.phase!=='air')ball.position.set(p.position.x+Math.cos(p.rotation.y)*.62,BallSim.BALL,p.position.z-Math.sin(p.rotation.y)*.62);
 shot(V(p.position.x+Math.sin(a)*d,1.35,p.position.z+Math.cos(a)*d),V(p.position.x,1.12,p.position.z),46);return i;
}
/** true while a replay or the last celebration owns the picture */
function frame(dt,close){
 if(overlay){overlay(dt);return true}
 if(film){if(filmFrame(dt))return true;if(ended>9)return true}
 if(g.done&&!ended){ended=.01;const won=g.score[0]>g.score[1];held=want=false;big(won?tr('Victory!','¡Victoria!'):tr('Final','Final'),won?'':'bad');voice.event(won?'win':'loss',fillIn());Beat.fx('horn');Beat.cheer(won?'wow':'no');noise=won?1:.4;if(won&&!calm())World.live.bump(.8);
  const f=g.flight,t=g.elapsed;if(won&&f?.ok&&replays&&!calm())clips=[{kind:'final',dunk:f.dunk,from:t-2.5,to:t-.1,rank:9,x:g.holder.x,z:g.holder.z}];else clips=[]}
 if(ended){
  ended+=dt;g.time+=dt;g.elapsed+=dt;
  if(ended>1.9&&ended<9){ended=9;if(clips.length&&startFilm(clips.shift()))return true}
  if(ended>9){if(ended<99){ended=99;if(after?.(g))return true}return false}
  draw(dt,close);return true;
 }
 // A dead ball is the moment to look again.
 if(!g.network&&clips.length&&(g.phase==='clear'||g.phase==='check')&&g.elapsed>=clips[0].to){
  const c=clips.shift();clips=[];
  if(replays&&!calm()&&films<6&&g.elapsed-lastFilm>16&&g.elapsed-c.from<7.6&&startFilm(c))return true;
 }
 return false;
}
/** set by the season: may play a scene after the last whistle and then return true */
let after=null,scenes=null,called=false;
const greet=()=>{if(!called&&g&&!g.done){called=true;const m=g;setTimeout(()=>g===m&&!m.done&&voice.event('start',fillIn()),500)}};
function start(match){
 root.classList.toggle('poster62',match.session==='poster');g=match;films=0;lastFilm=-99;clips=[];film=null;ended=0;side=-1;tight=false;wasScore='';noise=.3;hint=-1;chatKey='';keys={};stick=null;held=want=tapped=false;ankle=0;overlay=null;
 REST();el.hint.hidden=true;el.chips.classList.remove('on');el.say.classList.remove('on');el.meter.className='';el.note.className='';el.big.className='';el.edge.className='';root.classList.remove('film');el.film.classList.remove('on');
 g.last51=f=>f.when<Street.GREEN?tr('Early','Pronto'):f.when>=1.05?tr('Too late','Muy tarde'):tr('Late','Tarde');
 document.body.classList.add('street51');root.hidden=false;World.live.clear();dress();called=false;setTimeout(()=>{if(g===match&&!overlay&&g.session!=='poster')greet()},60);
}
function stop(){g=null;film=null;overlay=null;root.hidden=true;document.body.classList.remove('street51');voice.stop();Beat.bed(0);keys={};stick=null}
/* ---- choices in the pause menu ---- */
function photo(){
 if(!g||g.network||!pause.on||overlay)return;
 const d=document.createElement('dialog');d.id='camera51';
 d.innerHTML='<img alt="Court to Crown"><div><label>'+tr('Orbit','Girar')+'<input type="range" min="-180" max="180" value="35"></label><label>Zoom<input type="range" min="2" max="8" step=".1" value="3.6"></label><button>'+tr('Focus','Enfoque')+'</button><a download="Court-to-Crown.png">'+tr('Save','Guardar')+'</a><button>'+tr('Back','Volver')+'</button></div>';
 document.body.append(d);const [az,z]=d.querySelectorAll('input'),[next,exit]=d.querySelectorAll('button');
 let i=g.owner,raf;
 function take(){
  if(!d.open)return;
  World.halfCourt(g,0,false,null,{calm:true,shot:(v,ps,ball,shot)=>{
   const a=az.value*Math.PI/180,r=+z.value,p=ps[i].g.position;
   shot(V(p.x+r*Math.sin(a),1.25,p.z+r*Math.cos(a)),V(p.x,p.y+1.05,p.z),44);return i;
  }});
  d.querySelector('img').src=d.querySelector('a').href=World.snap().toDataURL('image/png');
 }
 d.oninput=()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(take)};
 next.onclick=()=>{do{i=(i+1)%6}while(g.out(i));take()};
 exit.onclick=()=>d.close();d.onkeydown=e=>e.stopPropagation();
 d.onclose=()=>{cancelAnimationFrame(raf);d.remove();World.live.cut()};
 d.showModal();take();
}
const options=()=>'<div id="opts51"><button data-opt="lens62">'+tr('Camera','Cámara')+' · '+['Broadcast','Street','Player'][globalThis.lens62||0]+'</button><button data-opt="photo">'+tr("Photo mode","Modo foto")+' ⊙</button>'+[['replays',tr('Instant replays','Repeticiones'),replays],...(scenes?[['scenes',tr('Locker room and films','Vestuario y escenas'),scenes.on]]:[]),...(voice.can?[['speech',tr('Commentator speaks','El comentarista habla'),voice.speech]]:[])].map(([k,n,v])=>'<button type="button" data-opt="'+k+'" aria-pressed="'+v+'"><span>'+n+'</span><i>'+(v?tr('On','Sí'):'Off'.replace('Off',tr('Off','No')))+'</i></button>').join('')+'</div>';
function option(k){if(k==='lens62'){globalThis.lens62=((globalThis.lens62||0)+1)%3;World.live.cut();return}if(k==='photo')return photo();if(k==='scenes'&&scenes)scenes.on=!scenes.on;else if(k==='speech')voice.speech=!voice.speech;else if(k==='replays'){replays=!replays;try{localStorage.setItem(REPLAY,replays?'on':'off')}catch{}}}
return {start,stop,frame,draw,event,key,steer,scores,options,option,release:()=>{keys={};stick=null;REST();cancelShot57();root.querySelectorAll('button.down').forEach(b=>b.classList.remove('down'));if(g){g.stick=[0,0];if(g.network)g.send({s:[0,0]})}},
 get on(){return !!g},get game(){return g},get film(){return !!film},rate(){if(ankle>0&&!calm()){ankle-=1/60;return .38}return 1},
 set after(f){after=f},set scenes(s){scenes=s},
 set overlay(f){overlay=f;if(!f)greet();root.hidden=!!f||!g;document.body.classList.toggle('photo51',!!f)},voice};
};
