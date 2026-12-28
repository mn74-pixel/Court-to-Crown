/* The first visit is automatic. Later workouts start only on request. */
(function(host){
'use strict';
const key='ghostcourt.driveway',W=941,H=1672,rx=472,ry=464;
function eligible(p,done,invited){
 return !done && (invited || !(p.played||p.round||p.cups||p.active||p.days||p.skills.some(Boolean)||p.practice.some(Boolean)));
}
const sessionKey='ghostcourt.driveway.session23';
// Down keeps the ball on this side. A cross always sends it to the other hand.
const drills=['DDCDCDCCDDCC','DC','CD','CC','DCC','CDC','CCD'];
const goals=[3,4,4,5,5,6];
const targetFor=level=>goals[level-1];
function fresh(level=1){
 return {level,block:0,rep:0,baskets:0,step:0,hand:1,shots:0,made:0,clean:0,dribbles:0,
  errors:0,perfect:0,streak:0,best:0,misses:0};
}
function sequence(s){
 const difficulty=s.level-1;
 if(s.block===1)return drills[0]+['','CD','CCDD','CDCCDC','CCDDCDCC','CDCCDDCCDCCD'][difficulty];
 if(s.block!==3)return '';
 const i=(s.rep+difficulty)%6;
 return drills[i+1]+['',i%2?'D':'C',i%2?'CD':'DC','CCD','DCCD','CDCDC'][difficulty];
}
function restore(raw){
 if(raw&&raw.level===undefined)raw={...raw,level:1}; // Old saved warm-up
 if(!raw||!targetFor(raw.level))return null;
 if(!raw||!Object.keys(fresh()).every(k=>Number.isSafeInteger(raw[k])&&Math.abs(raw[k])<=100000&&(k==='hand'?Math.abs(raw[k])===1:raw[k]>=0)))return null;
 const s=Object.fromEntries(Object.keys(fresh()).map(k=>[k,raw[k]]));
 if(s.block>3||s.step>sequence(s).length||s.made>s.shots||s.baskets>s.rep||s.clean>s.made||s.perfect>s.dribbles)return null;
 if(s.block===1?s.step===sequence(s).length:s.rep>=6&&s.baskets>=targetFor(s.level))return null;
 return s;
}
function nextMove(s){
 const move=sequence(s)[s.step];
 return move==='C'?-s.hand:move==='D'?0:null;
}
function nextBlock(s){
 s.block++;s.step=s.baskets=s.rep=s.misses=s.streak=0;s.hand=1;
}
function countShot(s,made,clean){
 s.shots++;s.rep++;s.step=0;
 if(made){s.baskets++;s.made++;s.misses=0;if(clean)s.clean++}
 else s.misses++;
 if(s.rep>=6&&s.baskets>=targetFor(s.level))nextBlock(s);
}
function countMove(s,direction,perfect){
 s.dribbles++;s.step++;s.streak++;s.best=Math.max(s.best,s.streak);
 if(direction)s.hand=direction;
 if(perfect)s.perfect++;
 if(s.block===1&&s.step===sequence(s).length)nextBlock(s);
}
function aim(s){
 const side=s.block===0?0:s.block===3?s.hand:[-1,1,1,-1,1,-1][s.rep%6];
 const rank=s.level-1;
 const center=s.block===0?.5+rank*[0,.022,-.025,.018,-.015,.026][s.rep%6]:s.block===3?[.56,.42,.64,.48,.36,.59][s.rep%6]:[.4,.62,.48,.59,.37,.52][s.rep%6];
 const base=s.block===0?Math.max(.125,.185-s.rep*.012):s.block===2?.119:.102;
 const help=Math.max(0,Math.min(4,Math.max(s.misses-1,s.rep-5)));
 return {side,center,width:Math.min(.24,base*(1-rank*.096)+.033*help),
  speed:(s.block===0?1340-Math.min(5,s.rep)*52:s.block===2?1040:925)*(1-rank*.052)+help*120};
}
function marker(a,reverse){
 const pin=Math.abs(a-.35);
 return reverse?1-pin:pin;
}
function tempo(s,errors,calm){
 const advanced=s.block===3,slow=calm?1.18:1,rank=s.level-1;
 return {period:((advanced?775:930-13*Math.min(11,s.step))*(1-rank*.052)+Math.min(3,errors)*75)*slow,
  width:Math.min(.149,(advanced?.108:.14)-rank*.008+.014*errors)};
}
// Each period goes from release, through one impact, to the next hand.
// The ball drops under gravity and loses energy on the paving. After contact
// the hand absorbs its upward speed, then guides it into the next bounce.
function bounceAt(a,from,to,period){
 const flight=.70,impact=.30,down=a<impact;
 const dt=period/1000,fall=impact*dt,rise=(flight-impact)*dt;
 const height=.96,gravity=9.81;
 const u=Math.min(a,flight)*dt;
 const drop=down?u*((height/fall-gravity*fall/2)+gravity*u/2):
  (rise-(u-fall))*(height/rise-gravity*(u-fall)/2);
 const depth=Math.max(0,Math.min(1,drop/height));
 const t=Math.min(1,a/flight),cross=from!==to;
 const x=rx+186*(from+(to-from)*t)+(cross?0:from*12*depth);
 const r=121-17*depth,ground=1270;
 const lift=a>flight?14*Math.sin(Math.PI*(a-flight)/(1-flight)):0;
 return {x,y:ground-r-265*(1-depth)-lift,r,ground,spin:cross?from*1.6*t:from*.32*t};
}
function shot(fraction,width,side=0){
 const bias=(fraction-.5)/width,ok=Math.abs(bias)<=1+1e-10;
 const v=ok?Math.round(bias*7):Math.sign(bias)*Math.min(17,8+Math.round((Math.abs(bias)-1)*6));
 const x=side*.355,z=side?3.77:3.15,d=Math.hypot(x,z);
 return BallSim.fly({floorBy:2.2,s:[x,1.70,z],f:[-x/d,-z/d],h:9.81*1.08**2/8,win:7,v,ok,pf:Math.abs(v)<=3});
}
function project(p){
 const k=8.5/(8.5-p.z);
 return [rx+p.x*350*k,ry+1.35*225+(1.7-p.y)*225*k+Math.max(0,p.y-3.05)*52,44*k];
}
// A small software sphere. Rotate the leather in object space, keep daylight
// fixed in world space. Cache the normal and light of each visible texel.
function basketball(){
 const side=288,cv=document.createElement('canvas');cv.width=cv.height=side;
 const c=cv.getContext('2d'),im=c.createImageData(side,side),bytes=im.data;
 const normals=new Float32Array(side*side*5);
 const grain=new Float32Array(65536);
 for(let i=0;i<grain.length;i++)grain[i]=Math.random()*.15+.925;
 for(let j=0;j<side;j++)for(let i=0;i<side;i++){
  const x=(i+.5)*2/side-1,y=1-(j+.5)*2/side,z2=1-x*x-y*y;
  if(z2<0)continue;
  const z=Math.sqrt(z2),L=Math.max(0,-.55*x+.7*y+.45*z);
  const a=(j*side+i)*5;
  normals[a]=x;normals[a+1]=y;normals[a+2]=z;
  normals[a+3]=.45+.53*L+.11*y+.09*(1-z);
  normals[a+4]=Math.pow(Math.max(0,-.32*x+.42*y+.848*z),16)*53+16*(1-z)**4;
  bytes[(j*side+i)*4+3]=Math.min(255,z2*side*70);
 }
 const basis=new THREE.Matrix4(),tilt=new THREE.Quaternion().setFromEuler(new THREE.Euler(.18,-.34,-.32));
 const q=new THREE.Quaternion();
 let last='';
 return (ctx,x,y,r,turn)=>{
  const pose=turn?turn.toArray().join(','):'rest';
  if(last!==pose){
   last=pose;
   if(turn)q.copy(turn).multiply(tilt);else q.copy(tilt);
   const m=basis.makeRotationFromQuaternion(q).elements;
   for(let j=0,i=0;j<bytes.length;j+=4,i+=5){
    if(!bytes[j+3])continue;
    const a=normals[i],b=normals[i+1],d=normals[i+2];
    const X=a*m[0]+b*m[1]+d*m[2],Y=a*m[4]+b*m[5]+d*m[6],Z=a*m[8]+b*m[9]+d*m[10];
    const dist=Math.min(Math.abs(X),Math.abs(Y),Math.abs(Math.abs(X)-.46-.64*Y*Y)*.84);
    const u=(X+.47*Z)*49+120,v=(Y-.36*Z)*49+120;
    const U=u+(Math.floor(v)%2)*.5,du=U%1-.5,dv=v%1-.5;
    const n=grain[(U|0)+256*(v|0)],pebble=du*du+dv*dv<.18?1+.24*(dv-du):.90;
    const s=normals[i+3]*n*pebble,g=normals[i+4]*n;
    const f=Math.min(1,Math.max(0,(dist-.021)*135));
    const glow=g+((dist>.029&&dist<.043)?15:0);
    bytes[j]=(29+229*f)*s+glow;bytes[j+1]=(21+79*f)*s*s+glow*.92;bytes[j+2]=(18+7*f)*s+glow*.73;
   }
   c.putImageData(im,0,0);
  }
  ctx.drawImage(cv,x-r,y-r,2*r,2*r);
 };
}
// The near edge of the iron and the white strands pass in front of a make.
// Use the original pixels as a foreground mask, keeping the open spaces clear.
function netMask(photo){
 const cv=document.createElement('canvas');cv.width=184;cv.height=180;
 const c=cv.getContext('2d');c.drawImage(photo,380,438,184,180,0,0,184,180);
 try{
  const im=c.getImageData(0,0,184,180),d=im.data;
  for(let y=0;y<180;y++)for(let i=0;i<184;i++){
   const j=(y*184+i)*4,x=Math.abs(i-92);
   const lip=27-21*Math.sqrt(Math.max(0,1-(x/89)**2));
   const white=Math.min(d[j],d[j+1],d[j+2]);
   d[j+3]=x<90&&y>=lip-3&&y<=lip+6?255:
    y>=lip&&x<Math.max(46,93-.4*y)&&y<176?Math.max(0,(white-171)*4):0;
  }
  c.putImageData(im,0,0);return cv;
 }catch{return null} // file: URLs may block pixel reads
}
function checkpoint(level){
 try{
  const data=restore(JSON.parse(localStorage.getItem(sessionKey)));
  if(data?.level===level)return data;
 }catch{}
 return null;
}
// The lower pane is behind the foot of the backboard. Use the same image
// coordinates as the ball so no part of the visitor can cover the frame.
function visitAt(elapsed,duration,calm){
 const edge=Math.min(elapsed,duration-elapsed);
 if(edge<=0)return null;
 const u=Math.min(1,edge/(calm?700:1050)),f=u*u*(3-2*u);
 return {alpha:(calm?f:Math.min(1,2*f))*.89,
  x:653+(calm?0:100*(1-f)),y:537+(calm?0:2*(1-f))};
}
function start({$,S,p,now,calm,reward,manual=false,level=1,credit,onExit}){
 if($('driveway').open)return;
 const url=new URL(location.href),invited=url.searchParams.get('intro')==='1';
 let done='',saved=checkpoint(level);
 try{
  done=localStorage.getItem(key);
 }catch{}
 if(invited){url.searchParams.delete('intro');try{history.replaceState(history.state,'',url)}catch{}}
 // Version 22 used "1". Keep those players in their careers unless they
 // explicitly open the one-time link to the extended warm-up.
 if(!manual&&(done==='23'||level>1||(!saved&&!eligible(p,!!done&&!invited,invited))))return;
 if(manual&&done!=='23')try{localStorage.setItem(key,'23')}catch{}
 const s=saved||fresh(level),goal=targetFor(level),tr=(en,es)=>S.lang==='es'?es:en;
 const dlg=$('driveway'),scene=$('yardScene'),photo=$('yardPhoto'),fx=$('yardFx');
 const pristine=dlg.innerHTML;
 const pane=$('yardPane'),glass=pane.getContext('2d'),guest=new Image();
 let arrival=0,duration=0,lastPose=null,previous=0,activeUntil=0,creditDue=0;
 function visit(t){
  if(!manual||!guest.naturalWidth)return;
  if(!arrival)arrival=t+3200+Math.random()*1800;
  if(!duration)duration=5700+Math.random()*2000;
  if(t<=arrival)return;
  const pose=mode==='done'?null:visitAt(t-arrival,duration,calm);
  if(!pose){
   if(lastPose)glass.clearRect(0,0,pane.width,pane.height);
   lastPose=null;arrival=t+13000+Math.random()*11000;duration=0;
   return;
  }
  if(lastPose&&lastPose.x===pose.x&&lastPose.y===pose.y&&lastPose.alpha===pose.alpha)return;
  glass.clearRect(0,0,pane.width,pane.height);
  glass.save();
  glass.scale(2,2);glass.translate(-644,-548);
  glass.beginPath();glass.moveTo(645,549);glass.lineTo(750,548);glass.lineTo(750,618);glass.lineTo(645,620);glass.clip();
  glass.globalAlpha=pose.alpha;glass.drawImage(guest,pose.x,pose.y,89,102);
  // Retain shadows and reflections in the original window glass.
  glass.globalCompositeOperation='source-atop';
  const shade=glass.createLinearGradient(0,548,0,620);
  shade.addColorStop(0,'#05122899');shade.addColorStop(.28,'#19284114');shade.addColorStop(1,'#0a14284d');
  glass.globalAlpha=1;glass.fillStyle=shade;glass.fillRect(644,548,108,74);
  glass.globalAlpha=.13;glass.drawImage(photo,0,0,W,H);
  glass.restore();lastPose=pose;
 }
 if(manual)guest.src='visitor.png?v=24';
 const c=fx.getContext('2d'),action=$('yardAction'),hands=$('yardHands'),pin=$('yardPin');
 const feedback=$('yardFeedback'),hint=$('yardHint'),legend=$('yardLegend'),cue=$('yardCue');
 const buttons=[$('yardLeft'),$('yardDown'),$('yardRight')];
 const titles=tr(['First shots','Ball control','Side shots','Dribble & shoot'],['Primeros tiros','Control de balón','Tiros laterales','Bote y tiro']);
 const pos=new THREE.Vector3(),turn=new THREE.Quaternion(),axis=new THREE.Vector3(.26,.12,1).normalize();
 let bonus=false,ready=false,mask,drawBall,observer,frameId,gesture,flight=null,mode,origin=0,dirty=true;
 let reverse=false,target,frac=0,rising=true,errors=0,cycle=null,accepted=null,spin=0,feedbackUntil=0,gate=0,idle=0;
 function resize(){
  const h=scene.clientHeight,w=scene.clientWidth,scale=Math.max(w/W,h/H);
  for(const el of [photo,fx]){
   el.style.width=W*scale+'px';el.style.height=H*scale+'px';
   el.style.left=(w-W*scale)/2+'px';el.style.top=(h-H*scale)*.24+'px';
  }
  pane.style.cssText='width:'+108*scale+'px;height:'+74*scale+'px;left:'+((w-W*scale)/2+644*scale)+'px;top:'+((h-H*scale)*.24+548*scale)+'px';
  const res=Math.min(1,scale*(devicePixelRatio||1));
  fx.width=Math.round(res*W);fx.height=Math.round(res*H);
  c.setTransform(fx.width/W,0,0,fx.height/H,0,0);
  dirty=true;
 }
 function save(finish=false){
  try{
   if(finish){localStorage.setItem(key,'23');localStorage.removeItem(sessionKey)}
   else localStorage.setItem(sessionKey,JSON.stringify(s));
  }catch{$('storage').hidden=false}
 }
 function exit(mark=true){
  if(!dlg.open)return;
  if(mark&&mode!=='done')save(!manual);
  if(creditDue)credit(creditDue);
  cancelAnimationFrame(frameId);observer?.disconnect();
  photo.onload=photo.onerror=null;
  dlg.close();dlg.innerHTML=pristine;dlg.oncancel=dlg.onkeydown=null;
  Beat.scene(0,false,true);
  removeEventListener('storage',sync);removeEventListener('hashchange',leave);
  onExit();
 }
 function leave(){exit(false)}
 function sync(e){if(e.key===key&&e.newValue||e.key===sessionKey&&e.newValue)leave()}
 function signal(msg,t,bad=false){
  feedback.textContent=msg;feedback.classList.toggle('bad',bad);feedbackUntil=t+(bad?420:295);
 }
 function zone(center,width){
  $('yardGold').style.insetInline=((center-width)*100)+'% '+((1-center-width)*100)+'%';
 }
 function layout(){
  const dribble=mode==='bounce',finished=mode==='done';
  $('yardTrack').hidden=finished;action.hidden=dribble;hands.hidden=!dribble;
  $('yardSkip').hidden=finished;cue.hidden=!dribble;
  $('yardTop').classList.remove('inFlight');
  $('yardSummary').hidden=!finished;
  $('yardStages').hidden=finished;
  const progress=s.block===1?s.step/sequence(s).length:Math.min(1,s.rep/6,s.baskets/goal);
  Array.from($('yardStages').children).forEach((el,i)=>{
   el.style.setProperty('--fill',(i<s.block?100:i>s.block?0:100*progress)+'%');
   el.classList.toggle('active',i===s.block);
  });
  action.disabled=!!flight||!ready;
  action.textContent=finished?(manual?tr('Practice  →','Entreno  →'):tr('World Tour  →','Gira mundial  →')):tr('Shoot','Tirar');
  if(finished){
   $('yardLabel').textContent=tr('Driveway  /  Results','Entrada  /  Resultados');
   legend.textContent=manual?(level===goals.length?tr('Top level complete','Nivel máximo superado'):tr('Unlocked level ','Nivel desbloqueado ')+(level+1)):tr('Warm-up complete','Calentamiento listo');
   hint.textContent=s.made+' / '+s.shots+tr(' baskets',' canastas');
   $('yardSummary').textContent=s.clean+tr(' swishes',' limpias')+'   ·   '+s.perfect+' / '+s.dribbles+tr(' perfect dribbles',' botes perfectos')+
    (bonus?(level===1?tr(' · +16 handles / +4 shooting',' · +16 bote / +4 tiro'):tr(' · +6 handles / +6 shooting',' · +6 bote / +6 tiro')):'');
   return;
  }
  const extra=s.rep>=6;
  const counter=s.block===1?(s.step+1)+' / '+sequence(s).length:extra?tr('Overtime','Extra'):(s.rep+1)+' / 6';
  legend.textContent=titles[s.block]+'  ·  '+counter;
  $('yardLabel').textContent=(manual?tr('Driveway · Lv ','Entrada · Nv ')+level:tr('Driveway','Entrada'))+'   /   0'+(s.block+1)+' / 04';
  if(dribble){
   const d=nextMove(s);
   buttons.forEach((b,i)=>b.classList.toggle('cue',i===d+1));
   hint.textContent=d===0?tr('Swipe down on gold','Desliza ↓ en dorado'):d<0?tr('Swipe left on gold','Desliza ← en dorado'):tr('Swipe right on gold','Desliza → en dorado');
   cue.replaceChildren();
   let hand=s.hand;
   const seq=sequence(s).slice(s.step);
   for(const move of (s.block===3?seq+'S':seq).slice(0,3)){
    const el=document.createElement('b');
    if(move==='C')hand*=-1;
    el.textContent=move==='S'?tr('SHOT','TIRO'):move==='D'?'↓':hand<0?'←':'→';
    cue.append(el);
   }
   zone(.5,cycle.width);
  }else{
   zone(target.center,target.width);
   hint.textContent=!manual&&s.rep===0&&s.block===0?tr('Tap when white hits gold','Pulsa al llegar al dorado'):
    s.baskets>=targetFor(s.level)?tr('Goal met  ·  ','Meta lograda  ·  ')+s.baskets+' / '+s.rep:
     tr('Make ','Anota ')+(goal-s.baskets)+tr(' more',' más');
   if(s.block!==0)action.textContent=tr('Shoot on gold','Tira en dorado');
  }
 }
 function begin(t,from=s.hand){
  dirty=true;gesture=null;origin=t;flight=null;
  if(!accepted||t>=feedbackUntil){feedback.textContent='';feedbackUntil=0}
  accepted=null;
  if(s.block===4){mode='done';bonus=reward(level);save(true)}
  else if(nextMove(s)!==null){
   mode='bounce';cycle={from,to:s.hand,...tempo(s,errors,calm),hit:false};frac=reverse?.65:.35;
  }else{
   mode='shot';target=aim(s);frac=0;rising=true;
  }
  layout();pin.style.left=(100*frac)+'%';
 }
 function input(direction){
  if(!ready||flight||accepted||document.hidden||!dlg.open)return;
  const t=now();
  if(t<gate)return;
  Beat.wake();
  if(manual&&mode!=='done')activeUntil=t+4500;
  if(mode==='done'){exit();return}
  if(mode==='shot'){
   if(direction!==null)return;
   const offset=(frac-target.center)*(rising?1:-1);
   flight={start:t,path:shot(.5+offset,target.width,target.side),ev:0,judged:false,early:offset<0};
   $('yardTop').classList.add('inFlight');action.disabled=true;feedback.textContent='';
   return;
  }
  if(direction===null)return;
  const delta=Math.abs(frac-.5);
  gate=t+145;idle=0;
  if(direction!==nextMove(s)||delta>cycle.width+1e-8){
   errors++;s.errors++;s.streak=0;
   signal(direction!==nextMove(s)?tr('Follow the arrow','Sigue la flecha'):
    cycle.a<.85?tr('Too early','Muy pronto'):tr('Too late','Muy tarde'),t,true);
   return;
  }
  const perfect=delta<=.057;
  accepted={direction,perfect};

  signal((perfect?tr('Perfect','Perfecto'):tr('Good','Bien'))+'  ×'+(s.streak+1),t);
 }
 function paint(x,y,r,q,ground,opacity){
  c.save();c.globalAlpha=opacity;
  if(ground<H+80){
   const shadow=c.createRadialGradient(0,0,0,0,0,1);
   shadow.addColorStop(0,'#1c1027a6');shadow.addColorStop(1,'#0c091100');
   c.save();c.translate(x+Math.max(0,ground-y-r)*.22,ground);c.scale(r*1.45,r*.36);
   c.fillStyle=shadow;c.fillRect(-1,-1,2,2);c.restore();
  }
  drawBall(c,x,y,r,q);c.restore();
 }
 function dribble(t){
  let a=(t-origin)/cycle.period;
  if(a>=1&&mode==='bounce'){
   const next=t-Math.min((a-1)*cycle.period,80);
   spin+=bounceAt(1,cycle.from,cycle.to,cycle.period).spin;
   reverse=!reverse;
   const from=s.hand;
   if(accepted){
    const to=accepted.direction||s.hand;
    countMove(s,accepted.direction,accepted.perfect);
    errors=0;save();
    if(nextMove(s)===null){
     // The last crossover still has to hit the floor and reach the other hand.
     mode='gather';cycle={from,to,period:cycle.period,hit:false};
     origin=next;hands.hidden=cue.hidden=$('yardTrack').hidden=true;
     hint.textContent=s.block===2?tr('Ball control complete','Control completado'):tr('Gather','Recoge');
     legend.textContent='';feedback.textContent='';
    }else{
     begin(next,from);
    }
   }else{
    idle++;
    s.streak=0;
    cycle={from,to:s.hand,...tempo(s,errors,calm),hit:false};origin=next;
    zone(.5,cycle.width);
   }
   a=(t-origin)/cycle.period;
  }
  if(mode==='gather'&&a>=1){begin(t);idle=0;return}
  cycle.a=a;
  const b=bounceAt(a,cycle.from,cycle.to,cycle.period);
  if(a>=.30&&!cycle.hit){
   cycle.hit=true;
   if(a<.55)Beat.hit('floor',false,(cycle.to===cycle.from?.66:.88)*(idle<4?1:.27));
  }
  // The marker reaches gold as the ball returns to the guiding hand.
  frac=marker(a,reverse);
  pin.style.left=(100*frac)+'%';
  turn.setFromAxisAngle(axis,spin+b.spin);
  paint(b.x,b.y,b.r,turn,b.ground,1);
 }
 function tick(t){
  if(!dlg.open)return;
  frameId=requestAnimationFrame(()=>tick(now()));
  if(document.hidden){previous=activeUntil=0;return}
  if(manual){
   if(previous&&t<activeUntil&&mode!=='done'&&t-previous<500&&document.hasFocus()){
    creditDue+=(t-previous)/1000;
    if(creditDue>=1){credit(creditDue);creditDue=0}
   }
   previous=t;visit(t);
  }
  if(feedbackUntil&&t>=feedbackUntil){feedback.textContent='';feedbackUntil=0}
  if(!flight&&mode==='shot'){
   const wave=((t-origin)/(target.speed*(calm?1.32:1)))%2;
   rising=wave<1;frac=1-Math.abs(1-wave);
   pin.style.left=(frac*100)+'%';
  }
  if(!dirty&&!flight&&(mode==='shot'||mode==='done'))return;
  dirty=false;c.clearRect(0,0,W,H);
  if(flight){
   const f=flight,path=f.path,u=(t-f.start)/1200;
   Beat.contacts(f,path,u);
   const madeIt=path.through!==null;
   if(!f.judged&&u>=(path.through??1.20)){
    f.judged=true;
    if(madeIt)Beat.hit('swish',path.clean);
    const msg=madeIt?(path.clean?tr('Swish!','¡Limpia!'):tr('Basket!','¡Canasta!')):
     f.early?tr('Too early','Muy pronto'):tr('Too late','Muy tarde');
    hint.textContent=msg+'  ·  '+(s.baskets+Number(madeIt))+' / '+(s.rep+1);
   }
   path.at(u,pos,turn);
   let [x,y,r]=project(pos);
   if(u<BallSim.LIFT){
    const a=(1-u/BallSim.LIFT)**1.5;
    x+=(rx+target.side*167-x)*a;y+=(1020-y)*a;r+=(139-r)*a;
   }
   const end=Math.min(2.23,(path.ev.find(e=>e.kind==='floor')?.u??1.67)+.26);
   paint(x,y,r,turn,ry+304+383*8.5/(8.5-pos.z),Math.min(1,Math.max(0,(end-u)/.14)));
   if(madeIt&&mask&&u>=path.through-.067&&y<690){
    const k=Math.max(0,u-path.through),swing=calm?0:Math.sin(k*21)*Math.exp(-k*6);
    c.drawImage(mask,380,438,184,180+14*swing);
   }
   if(u>=end){
    countShot(s,madeIt,path.clean);idle=errors=spin=0;
    if(s.block<4)save();
    begin(t);
   }
  }else if(mode==='bounce'||mode==='gather')dribble(t);
  else paint(rx+(mode==='done'?0:target.side*167),1020,139,null,1750,1);
 }
 $('yardSkip').textContent=manual?tr('Back','Volver'):tr('Skip','Omitir');
 const names=tr(['Left','Down','Right'],['Izquierda','Abajo','Derecha']);
 buttons.forEach((b,i)=>{
  b.textContent=['← ','↓ ','→ '][i]+names[i];
  b.onpointerdown=e=>{if(e.isPrimary&&e.button===0){e.preventDefault();input(i-1)}};
  b.onclick=e=>{if(!e.detail)input(i-1)};
 });
 scene.setAttribute('aria-label',tr('Driveway hoop','Canasta de casa'));
 $('yardSkip').onclick=()=>exit();
 dlg.oncancel=e=>{e.preventDefault();exit()};
 dlg.onkeydown=e=>{
  if(e.ctrlKey||e.altKey||e.metaKey||e.repeat)return;
  const d={ArrowLeft:-1,KeyA:-1,ArrowRight:1,KeyD:1,ArrowDown:0,KeyS:0}[e.code];
  if(d!==undefined){e.preventDefault();if(mode==='bounce')input(d)}
  else if(e.code==='Space'||e.code==='Enter'){
   if(e.target.closest('button'))return;
   e.preventDefault();input(null);
  }
 };
 action.onpointerdown=e=>{
  if(mode==='shot'&&e.isPrimary&&e.button===0){e.preventDefault();input(null)}
 };
 action.onclick=e=>{if(mode==='done'||!e.detail)input(null)};
 scene.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0||!ready||accepted||flight)return;
  if(mode==='shot'){input(null);return}
  if(mode==='bounce'){gesture={id:e.pointerId,x:e.clientX,y:e.clientY};scene.setPointerCapture(e.pointerId)}
 };
 scene.onpointermove=e=>{
  if(!gesture||gesture.id!==e.pointerId)return;
  const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;
  if(Math.abs(dx)>=22&&Math.abs(dx)>Math.abs(dy)){gesture=null;input(Math.sign(dx))}
  else if(dy>=22&&dy>Math.abs(dx)){gesture=null;input(0)}
 };
 scene.onpointerup=e=>{scene.onpointermove(e);gesture=null};
 scene.onpointercancel=scene.onlostpointercapture=()=>{gesture=null};
 dlg.showModal();scene.focus({preventScroll:true});begin(now());
 addEventListener('storage',sync);addEventListener('hashchange',leave);
 photo.onerror=leave;
 photo.onload=()=>{
  if(!dlg.open)return;
  Beat.scene(0,true);
  drawBall=basketball();mask=netMask(photo);
  observer=new ResizeObserver(resize);observer.observe(scene);resize();
  ready=true;begin(now());tick(origin);
 };
 photo.src='driveway.jpg?v=22';dlg.style.setProperty('--yard','url("'+photo.src+'")');
}
host.Driveway={checkpoint,visitAt,targetFor,sequence,eligible,shot,project,start,fresh,restore,nextMove,countMove,countShot,aim,tempo,marker,bounceAt};
})(typeof window==='undefined'?globalThis:window);
