/* Draws the live match from street.js: bodies, ball, cameras, hot zones, and the recorder for instant replays.
   ctx comes from world.js and hands over the scene, the players and the shared effects. */
window.StreetView=ctx=>{
const {T,V,lerp,clamp,ease,P,mix,HELD,act,arc,shot,RIM}=ctx,S=()=>Street;
const turnTo=(a,b,k)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*k;
let eye=null,look=null,fov=50,wasSeq=-1,grab=null,ballAt=V(),paint=null,paintKey='',shake=0;
const REST={y:0,c:.05,l:.07,hR:[-.3,.95,.12],hL:[.3,.95,.12],fL:[.16,0,.03],fR:[-.16,0,-.03]};
const WALL={y:0,c:.13,l:.02,hR:[.06,1.16,.24],hL:[-.06,1.2,.27],fL:[.27,0,.02],fR:[-.27,0,.02]};
const DOWN={y:0,c:.5,l:.12,roll:.22,hR:[-.52,.36,-.1],hL:[.42,.78,.34],fL:[.3,0,.42],fR:[-.26,0,.2]};
/* ---- the floor glows where you are hot ---- */
function glow(g){
 const hot=[0,1,2,3,4,5].filter(z=>g.isHot(z)),on=hot.length&&!g.attack&&g.owner===0&&!g.replay&&!['clear','lost'].includes(g.phase),key=hot.join();
 if(!paint){
  const c=document.createElement('canvas');c.width=300;c.height=230;const t=new T.CanvasTexture(c);
  paint=new T.Mesh(new T.PlaneGeometry(15,11.5),new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,opacity:0,polygonOffset:true,polygonOffsetFactor:-3}));
  paint.rotation.x=-Math.PI/2;paint.position.set(0,.021,4.65);paint.userData.c=c;
 }
 if(paint.parent!==ctx.scene())ctx.scene().add(paint);
 if(key!==paintKey){
  paintKey=key;const c=paint.userData.c,x=c.getContext('2d'),im=x.createImageData(300,230);
  const at=(i,j)=>S().zone((i+.5)/20-7.5,(j+.5)/20-1.1);
  for(let j=0;j<230;j++)for(let i=0;i<300;i++){
   const z=at(i,j);if(!hot.includes(z))continue;
   const edge=[[4,0],[-4,0],[0,4],[0,-4]].some(([a,b])=>i+a<0||i+a>=300||j+b<0||j+b>=230||at(i+a,j+b)!==z),k=(j*300+i)*4;
   im.data[k]=255;im.data[k+1]=edge?170:104;im.data[k+2]=edge?70:28;im.data[k+3]=edge?190:(i+j)%9<2?74:46;
  }
  x.putImageData(im,0,0);paint.material.map.needsUpdate=true;
 }
 paint.material.opacity=lerp(paint.material.opacity,on?.62:0,.1);paint.visible=paint.material.opacity>.01;
}
/* ---- one frame ---- */
function frame(g,dt,opt={}){
 const ps=ctx.players(),ball=ctx.ball(),F=g.floor,t=g.elapsed,calm=opt.calm,off=3*g.attack,def=3-off,owner=off+g.shooter,air=g.phase==='air';
 const f=g.flight,u=air?g.time/f.path.seconds:0,dunk=air&&f.path.dunk,layup=air&&f.path.layup;
 const ui={t,beat:t*1.6667%1,levels:g.hot[0]>0||g.closing?[4,4,3,2,1]:[2,2,1,0,0],calm};
 ctx.markers.forEach(o=>o.visible=false);ctx.vibeLights(ui);
 const clear=g.phase==='clear',pass=g.phase==='pass',lost=g.phase==='lost',a=g.lastPass;
 const from=pass?off+a.from:g.from,to=pass?(a.ok?off+a.to:a.thief):owner,self=clear&&from===owner;
 const passTime=clear?g.time-.72:g.time,span=clear?.7:a?.duration??.4;
 const has=air?-1:clear?(self?(g.time>.3?from:-1):passTime<0?from:-1):pass?-1:lost?g.lost??owner:owner;
 const winding=g.meter||g.wind>0||g.fake>0;
 const dribbling=self&&g.time>.95||['live','board'].includes(g.phase)&&!winding&&g.phase!=='board'&&!(g.time<.16&&!g.drive);
 const cycle=g.dribbleCycle,ph=((cycle%1)+1)%1;
 const swing=ease(clamp((t-(g.handAt??-9))/.36,0,1)),hand=g.hand??-g.side,side=lerp(g.oldHand??hand,hand,swing);
 const plant=t-(g.handAt??-9)<.36?Math.sin(swing*Math.PI):0,split=g.throughLegs?plant:0;
 const q=(t-(g.handAt??-9))/.2,height=q<2?BallSim.handleHeight(.72,q*.2):CourtMotion.dribble(ph);
 const by=BallSim.BALL+.91*height,bx=-.52*side;
 if(dribbling&&!g.replay){const hit=g.floorImpact(dt);if(hit)Beat.hit('floor',false,hit*.8)}
 for(let i=0;i<6;i++){
  const p=ps[i],b=p.g,o=F[i];if(g.out(i)){b.visible=p.onCourt=false;continue}
  const guard=i>=def&&i<def+3,mine=i===owner,mark=guard&&i===g.onBall.i;b.visible=true;p.onCourt=true;
  const track=CourtMotion.gait(tracks[i],o,t),{run,head}=track;
  p.stride=track.phase;
  const reaction=air&&f.scored,happy=reaction&&f.ok===(i>=off&&i<off+3),blink=!calm&&(t+i*.69)%(3.3+i*.18)<.1;
  p.mood(reaction?happy?'win':'miss':air&&(mine||mark)?'flight':blink?'blink':mine||mark?'focus':'neutral');
  b.position.set(o.x,0,o.z);b.rotation.y=o.a;
  if(mine&&air&&!(o.boxed&&g.time>1.02&&f.at)){
   b.rotation.y=Math.atan2(-o.x,-o.z);b.updateMatrixWorld();
   track.pose=null;
   if(!f.at){
    const pos=b.position.clone(),n=pos.clone().negate().normalize(),r=V(-n.z,0,n.x),hold=HELD.clone().applyMatrix4(b.matrixWorld);
    if(ballAt.distanceTo(hold)<1.5)hold.copy(ballAt);
    f.at={p:pos,f:n,r,hold,local:b.worldToLocal(hold.clone())};
   }
   ctx.setShot(f);
   if(layup){
    const {p:st,motion,right}=Layup.pose(g.time,o.x,o.z);b.position.set(st.x,0,st.z);b.rotation.y=st.angle;b.updateMatrixWorld();
    const step=Math.sin(Math.PI*clamp(g.time/Layup.release,0,1));
    CourtMotion.accent(motion,f.style==='euro'?'cut':'finish',g.time/(Layup.release+.43),right?1:-1,.68);
    if(f.style==='euro'){b.position.x+=.34*Math.sin(2*Math.PI*g.time/Layup.release)*step;motion.roll=.19*step}
    if(f.style==='reverseLay'){b.rotation.y+=Math.PI*ease(clamp((g.time-.18)/.52,0,1));motion.tw=-.38*step}
    if(f.style==='float'){motion.y+=.12*step;motion.l=.04;motion.nod=-.25*step}
    b.updateMatrixWorld();
    if(g.time<Layup.release+.09){
     const c=V();f.path.at(u,c);if(u<.19)c.lerp(f.at.hold,1-ease(clamp(u/.19,0,1)));
     const l=b.worldToLocal(c),h=motion[right?'hR':'hL'],k=ease(clamp((g.time-Layup.release)/.09,0,1)),s=right?-1:1,up=ease(clamp((g.time-.22)/.34,0,1));
     const at=[l.x+s*.079*(1-up),l.y-motion.y+.8*motion.c-.098*up,l.z-.082+.044*up];for(let n=0;n<3;n++)h[n]=lerp(at[n],h[n],k);
    }
    motion.leftWrist=!right;p.pose(motion);
   }else if(dunk){
    const d=Math.hypot(o.x,o.z)||.01,pose=Finish.pose(g.time,d,f.path.handed);b.position.set(o.x*pose.r/d,0,o.z*pose.r/d);b.updateMatrixWorld();
    const drive=Math.sin(Math.PI*clamp(g.time/.88,0,1));
    if(f.style==='reverse'){b.rotation.y+=Math.PI*ease(clamp((g.time-.18)/.59,0,1));b.updateMatrixWorld()}
    if(f.style==='tomahawk'){pose.tw+=.47*drive;pose.l-=.24*drive}
    if(f.style==='putback'){pose.fL[1]+=.22*drive;pose.fR[1]+=.22*drive;pose.c*=.55}
    if(f.poster){pose.roll*=.35;pose.l+=.17*drive}
    CourtMotion.accent(pose,"finish",g.time/1.26,f.path.handed);
    if(g.time<.82){
     const c=V();f.path.at(u,c);if(u<.19)c.lerp(f.at.hold,1-ease(u/.19));
     const l=b.worldToLocal(c),s=f.path.handed,h=pose[s<0?'hL':'hR'],w=ease(clamp((.82-g.time)/.13,0,1)),at=[l.x-.05*s,l.y-pose.y+.8*pose.c-.054,l.z-.075];
     for(let n=0;n<3;n++)h[n]=lerp(h[n],at[n],w);
     if(f.style==='two'){pose[s<0?'hR':'hL']=[h[0]+s*.2,h[1],h[2]];pose.roll=0}
    }
    p.pose(pose);
   }else act(p,u,f,0);
   continue;
  }
  const walk=run*Math.sin(p.stride),leap=CourtMotion.jump(o.leap>=0?o.leap:-1),jump=leap.height/.337;
  let pose={...P.idle,c:(guard&&g.phase==='live'?.2:.1)+.02*Math.sin(t*4.6+i)+run*.036*Math.cos(2*p.stride)-jump*.1+leap.bend,l:(guard?.13:.12)+run*(.05+.075*Math.cos(head))+.33*leap.bend,y:leap.height,
   tw:.15*walk*Math.cos(head),roll:-.1*run*Math.sin(head),fL:CourtMotion.step(p.stride,run,head,1),fR:CourtMotion.step(p.stride,run,head,-1),
   hR:[-.36,1.08-.16*walk,.24+.2*walk],hL:[.36,1.08+.16*walk,.24-.2*walk]};
  if(!jump&&run>0)CourtMotion.stride(pose,track,guard);
  if(guard&&g.phase==='live'){
   if(!jump)CourtMotion.accent(pose,'guard',track.phase/Math.PI%1,Math.sin(head)<0?-1:1,run*Math.abs(Math.sin(head)));
   const near=clamp(1.6-Math.hypot(o.x-g.holder.x,o.z-g.holder.z),0,1);
   pose.hR=[-.58+.3*jump,1.2+.75*jump+.07*walk,.2+.05*walk+.12*near];pose.hL=[.58-.3*jump,1.2+.75*jump-.07*walk,.2-.05*walk+.12*near];pose.fL[0]+=.06;pose.fR[0]-=.06;
   if(winding&&mark&&!jump){pose.hR[1]=1.85;pose.hR[0]=-.2}
   if(o.reach>0){const k=Math.sin(Math.PI*clamp(o.reach/.3,0,1));pose.hR[2]+=.32*k;pose.hR[1]-=.2*k;pose.l+=.2*k}
  }else if(jump>0){pose.hR=[-.2,1.1+.95*jump,.2];pose.hL=[.2,1.1+.95*jump,.2]}
  if(o.stun>0&&o.fall){
   // Feet go one way, body the other; a hand catches the floor.
   const k=ease(clamp(o.stun/.35,0,1))*ease(clamp((1.25-o.stun)/.16,0,1)),s=o.vx<0?-1:1,d={...DOWN,roll:DOWN.roll*s};
   pose=mix(pose,s<0?d:{...d,hL:[-DOWN.hR[0],...DOWN.hR.slice(1)],hR:[-DOWN.hL[0],...DOWN.hL.slice(1)],fL:[-DOWN.fR[0],...DOWN.fR.slice(1)],fR:[-DOWN.fL[0],...DOWN.fL.slice(1)]},k);pose.roll=d.roll*k;
  }
  if(g.pick?.who===i&&g.pick.at)pose=mix(pose,WALL,ease(clamp((t-g.pick.at)/.2,0,1)));
  if(clear&&g.time<1&&!run)pose=mix(pose,REST,.7);
  if(mine&&(dribbling||has===i)){
   if(dribbling){
    pose.c=.145+.05*(1-height)+run*.04;pose.l=.17+.05*(1-height)+run*.105;pose.tw=.11*side+.09*walk;pose.roll-=.07*run*Math.sin(head);pose.roll+=.05*side;pose.turn=-pose.tw*.68;pose.tap=side<0?1:-1;
    pose[side<0?'hL':'hR']=[bx,Math.max(.94+.31*height,by+.142+pose.c*.8),.373+.12*run];
    pose[side<0?'hR':'hL']=[side*(.33+.038*run),1.1+.06*height+.07*walk*side,.36+.14*walk*side];
    if(q>=2){
     const control=CourtMotion.bounce(ph);
     pose[side<0?'hL':'hR'][2]+=control;
     pose.l-=control*.49;pose.tw+=control*side;
    }
    if(plant){CourtMotion.accent(pose,'cut',swing,hand);const load=plant*(1+.23*Math.cos(Math.PI*swing));pose.c+=.09*load;pose.l+=.17*load;pose.tw=.34*side;pose.roll=.13*side;pose.fL[0]+=.1*plant;pose.fR[0]-=.1*plant;pose.fL[2]-=.17*split*hand;pose.fR[2]+=.17*split*hand;
     for(const s of [-1,1]){const arm=pose[s<0?'hR':'hL'];arm[0]=lerp(arm[0],s*.34,plant);arm[1]=lerp(arm[1],1.04+.065*s*(2*swing-1)*hand,plant);arm[2]-=.35*split}}
   }
  }
  if(mine&&winding){
   // Gather: a dip of the knees, then the ball climbs with the meter.
   const k=g.meter?clamp(g.meter.t/(g.meter.span*S().GREEN),0,1.2):g.fake>0?Math.sin(Math.PI*clamp(g.fake/.34,0,1)):1-clamp(g.wind/.5,0,1);
   const dip=Math.sin(Math.PI*clamp(k,0,1)),rise=ease(clamp((k-.35)/.65,0,1));
   const h={...P.hold,c:P.hold.c+.14*dip,hR:[-.16,1.2-.16*dip+.36*rise,.36],hL:[.08,1.25-.16*dip+.36*rise,.39]};
   const square=ease(clamp(k*1.7,0,1));
   for(const foot of ['fL','fR'])h[foot]=pose[foot].map((v,j)=>lerp(v,h[foot][j],square));
   h.tw=pose.tw*(1-square);pose=h;
  }
  if((pass&&(i===from||i===to))||(clear&&!self&&(i===from||i===to&&passTime>.2))||has===i&&!dribbling&&!winding){
   const other=i===from?to:from,target=ps[other]?.g.position;
   if((pass||clear&&passTime>-.2)&&target&&other!==i)b.rotation.y=turnTo(o.a,Math.atan2(target.x-o.x,target.z-o.z),.8*ease(clamp((passTime+.2)/.2,0,1)));
   const give=i===from?Math.sin(Math.PI*clamp(passTime/.29,0,1)):0,take=i===to&&(pass||clear)?ease(clamp((passTime/span-.5)/.45,0,1)):has===i||i===from&&passTime<.1?1:0;
   if(i===from||take){
    const w=i===from&&passTime>.32?0:1,up=pass&&a.lob&&i===to?.62*take:0;
    const y=1.3+give*(pass&&a.bounce?-.2:a?.lob&&pass?.35:.05)+up,z=.46+.13*give-.1*take;
    if(w){pose.hL=[.15,y,z];pose.hR=[-.15,y,z];pose.y=Math.max(pose.y,up*.55)}
   }
  }
  if(g.phase==='board'&&mine){const k=Math.sin(Math.PI*clamp(g.time/.46,0,1));pose.y=.3*k;pose.hL=[.15,1.45+.4*k,.36];pose.hR=[-.15,1.45+.4*k,.36]}
  if(reaction&&!mine&&u>1.05&&run<.4&&f.ok&&(f.dunk||f.points===2||g.done)){
   const k=ease(clamp((u-1.05)/.25,0,1));pose=mix(pose,happy?P.win:P.nah,k*.9);
  }
  if(g.done){pose=mix(pose,(g.score[0]>g.score[1])===(i<3)?P.win:P.nah,ease(clamp(g.time/.4,0,1)))}
  // Use the same positions and velocities in live play and on tape.
  // Never move the dribbling hand or change the ball's path for contact.
  if(!calm&&!g.done&&!air&&o.stun<=0&&o.leap<0&&g.phase==='live'){
   const ca=Math.cos(o.a),sa=Math.sin(o.a),rival=guard?off:def;
   let near=null,gap=.96;
   for(let j=rival;j<rival+3;j++){
    if(g.out(j))continue;
    const d=Math.hypot(F[j].x-o.x,F[j].z-o.z);
    if(d<gap){gap=d;near=F[j]}
   }
   if(near){
    const dx=(near.x-o.x)/Math.max(.05,gap),dz=(near.z-o.z)/Math.max(.05,gap);
    const side=dx*ca-dz*sa,front=dx*sa+dz*ca;
    const slide=Math.min(1,Math.hypot(o.vx-near.vx,o.vz-near.vz)/4);
    const brace=ease(clamp((.96-gap)/.32,0,1))*(.62+.38*slide);
    pose.c+=.076*brace;pose.l-=.087*brace*front;
    pose.roll=(pose.roll||0)+.12*side*brace;
    pose.tw=(pose.tw||0)+.14*side*front*brace;
    if(guard&&!o.reach){
     const key=side>0?'hL':'hR',hand=pose[key];
     pose[key]=[hand[0]*(1-.32*brace),hand[1]+.17*brace,hand[2]+.09*brace];
    }
   }
   if(guard&&!mark){
    const dx=g.holder.x-o.x,dz=g.holder.z-o.z;
    pose.turn=clamp(Math.atan2(dx*ca-dz*sa,dx*sa+dz*ca),-.64,.64);
   }
   if(guard&&run>.05){
    const shuffle=Math.abs(Math.sin(head))*run;
    pose.c+=.045*shuffle;pose.roll-=.035*shuffle*Math.sin(head);
    pose.tw=(pose.tw||0)-.085*shuffle*Math.sin(p.stride);
   }
  }
  if(!calm&&!g.done){
   if(o.leap>=0){
    const u=clamp(o.leap/.78,0,1);
    CourtMotion.accent(pose,'board',u,i%2?1:-1,o.boxed?1:.55);
    if(o.boxed&&air&&jump>0){
     const reach=Math.sin(Math.PI*clamp((u-.04)/.64,0,1));
     const lead=(ballAt.x-o.x)*Math.cos(o.a)-(ballAt.z-o.z)*Math.sin(o.a)>0?'hL':'hR';
     pose[lead][1]+=.14*reach;
     pose[lead][2]+=.08*reach;
    }
   }else if(pass&&span>0&&(i===from||i===to)){
    const send=i===from,progress=clamp(passTime/span,0,1);
    const dir=ps[to].g.position.x>=ps[from].g.position.x?1:-1;
    CourtMotion.accent(pose,send?'dish':'receive',send?progress:clamp((progress-.38)/.62,0,1),dir);
   }
  }
  if(air&&f.poster&&mark){const hit=Math.sin(Math.PI*clamp((g.time-.32)/.72,0,1));pose.l-=.38*hit;pose.c+=.16*hit;pose.hL[1]+=.4*hit}
  if(air&&o.boxed&&jump>0){pose.hL=[.2,1.35+.75*jump,.25];pose.hR=[-.2,1.35+.75*jump,.25]}
  const tired=clamp(1-o.gas/60,0,1);if(!calm){const br=Math.sin(t*(4+3*tired)+i);p.shirt.scale.x=1+.012*br+.02*tired*br;pose.l+=.05*tired}
  if(!g.done&&o.leap<0&&o.stun<=0&&!winding&&!air&&!calm){
   const cycle=Math.sin(2*p.stride),shift=run*Math.cos(p.stride);
   pose.c+=.026*run*cycle+.085*track.brake;
   pose.roll=(pose.roll||0)+.057*shift-.16*track.bank;
   pose.tw=(pose.tw||0)+.065*walk*Math.cos(head);
   pose.l+=.043*run*run-.075*track.brake;
   pose.nod=(pose.nod||0)-.018*run*cycle;
   pose.pelvis=-.095*walk*Math.cos(head);
  }
  p.pose(CourtMotion.flow(track,pose,t,side<0?'hL':'hR',mine&&dribbling));
 }
 for(const p of ps)p.g.updateMatrixWorld();
 // ---- ball
 const palms=i=>ps[i].hand[0].getWorldPosition(V()).lerp(ps[i].hand[1].getWorldPosition(V()),.5);
 ctx.trail.forEach(o=>o.visible=false);
 if(air){
  if(!g.replay)Beat.contacts(f,f.path,u);
  arc(ball,f.at,u,f.path);
  if(!layup&&!dunk&&!calm&&f.blocked==null&&u>.15&&u<1)for(let i=0;i<(f.perfect?14:7);i++){const s=u-.013*(i+1);if(s>BallSim.LIFT){arc(ctx.trail[i],f.at,s,f.path,false);ctx.trail[i].material.opacity=(f.perfect?.6*(1-i/14):.3*(1-i/7))*clamp((1-u)/.15,0,1);ctx.trail[i].visible=true}}
  ctx.fx(u,{ok:f.ok,pf:f.perfect||dunk},[f.path]);
 }else{
  ctx.fx(0);const who=ps[owner].g;
  if(clear&&g.loose&&passTime<0){
   const path=g.loose.path,q=(( g.loose.blocked!=null?1.5:1.76)+g.time)/path.seconds,k=ease(clamp((g.time-.22)/.34,0,1));
   path.at(Math.min(q,1.95),ball.position,ball.quaternion);if(!g.replay&&g.time<.24)Beat.contacts(g.loose,path,q);ball.position.lerp(palms(from),k);
  }else if(g.phase==='board'){
   if(!grab||grab.s!==g.sequence)grab={s:g.sequence,at:ballAt.clone()};
   ball.position.lerpVectors(grab.at,palms(owner),ease(clamp(g.time/.2,0,1)));
  }else if(pass||clear&&!self&&passTime>=0){
   const k=clamp(passTime,0,span);
   if(pass&&a.bounce){a.arc??=BallSim.bouncePass(palms(from),palms(to),span);a.arc.at(ball.position,k);if(k>=a.arc.impact){if(!a.sounded&&!g.replay){Beat.hit('floor',false,.6);a.sounded=true}const e=a.arc.at(V(),span);ball.position.addScaledVector(palms(to).sub(e),ease((k-a.arc.impact)/(span-a.arc.impact)))}ball.quaternion.setFromAxisAngle(V(...a.arc.axis),a.arc.angle(k))}
   else{const src=pass?(a.start??=palms(from)):palms(from),dst=palms(to);
    if(pass&&a.lob){
     const end=a.catchAt??={x:a.goal.x,y:2.55,z:a.goal.z};
     BallSim.airPass(ball.position,src,end,k,span);
     const blend=ease(clamp((k/span-.82)/.18,0,1));ball.position.lerp(dst,blend);
    }else BallSim.airPass(ball.position,src,dst,k,span);
    ball.rotation.set(k*10,0,-k*3)}
  }else if(lost){
   if(!grab||grab.s!==-g.sequence)grab={s:-g.sequence,at:ballAt.clone()};
   ball.position.lerpVectors(grab.at,palms(g.lost??owner),ease(clamp(g.time/.24,0,1)));
  }else if(dribbling){
   ball.position.set(bx,by,.39+.13*clamp(Math.hypot(g.holder.vx,g.holder.vz)/5,0,1)-.42*split).applyMatrix4(who.matrixWorld);ball.rotation.set(t*5.2,.26*Math.sin(ph*Math.PI*2),-.78*side*plant);
   if(q>=0&&q<.65){
    if(trackStart!==g.handAt){trackStart=g.handAt;crossAt.copy(ballAt)}
    ball.position.y=lerp(crossAt.y,ball.position.y,ease(q/.65));
   }
   if(g.time<.3)ball.position.lerp(ballAt,1-ease(clamp((g.time-.16)/.14,0,1)));
  }else{
   ball.position.copy(palms(owner)).addScaledVector(V(0,1,0),winding?.1:.03);
   if(g.meter&&g.meter.t<.15){
    if(gatherMeter!==g.meter){gatherMeter=g.meter;gatherAt.copy(ballAt)}
    ball.position.lerp(gatherAt,1-ease(g.meter.t/.15));
   }
  }
 }
 ballAt.copy(ball.position);
 // ---- eyes follow the ball
 for(let i=0;i<6;i++){
  const p=ps[i];if(g.out(i)||i===owner&&!layup&&!dunk||F[i].stun>0)continue;const l=p.g.worldToLocal(ball.position.clone());if(l.z<-.6)continue;
  const w=air?.63:.34;p.head.rotation.y=lerp(p.head.rotation.y,clamp(Math.atan2(l.x,l.z),-.88,.88),w);p.head.rotation.x=lerp(p.head.rotation.x,-clamp(Math.atan2(l.y-1.6,Math.hypot(l.x,l.z)),-.27,.77),w);
 }
 // ---- rings under the feet: gold is you, teal the next pass, red the man with the ball
 if(!g.replay&&!g.done){
  const ring=(k,i,s=1)=>{const m=ctx.markers[k];m.visible=true;m.position.set(ps[i].g.position.x,.028,ps[i].g.position.z);m.scale.setScalar(s*(1+.04*Math.sin(t*7)))};
  ring(0,air&&!g.attack?owner:clear&&!g.attack?owner:g.mine,g.power?1.18:1);
  if(!g.attack&&g.phase==='live'&&opt.target!=null)ring(1,opt.target);
  if(!g.attack&&g.network&&g.mine!==owner)ring(1,owner);
  if(g.attack&&g.phase!=='clear')ring(2,owner);
 }
 glow(g);
 camera(g,dt,opt,ps,ball,{air,u,dunk,layup,calm,owner});
 const E=ctx.effects();E.debris.frame(air?f.path:null,u,dt,calm);ctx.press(air?f.path:null,u,dt,calm);
 ctx.ground(ps);ctx.decor(ui,g,ps);ctx.show(ui);
}
/* The lens stays behind the ball and always keeps the rim in the picture, so "up" on the stick means toward the basket. */
function camera(g,dt,opt,ps,ball,{air,u,dunk,layup,calm,owner}){
 const A=ctx.aspect(),h=g.floor[owner],b=ball.position,back=g.phase==='clear'||g.phase==='check';
 if(opt.shot){let at=null;const who=opt.shot(g,ps,ball,(e,l,f)=>{at=e.clone();shot(e,l,f)},A),star=who??opt.star??owner,hero=ps[star]?.g.position;eye=null;
  // The lens of a replay never looks through somebody's back.
  if(at)for(let i=0;i<6;i++)if(i!==star&&!g.out(i)){
   const p=ps[i].g.position,dx=hero.x-at.x,dz=hero.z-at.z,k=((p.x-at.x)*dx+(p.z-at.z)*dz)/(dx*dx+dz*dz||1);
   if(Math.hypot(p.x-at.x,p.z-at.z)<1.05||who!=null&&k>0&&k<1&&Math.hypot(at.x+dx*k-p.x,at.z+dz*k-p.z)<.5)ps[i].g.visible=false}
  return}
 if(opt.free){opt.free(shot);eye=null;return}
 const fx=air?lerp(h.x,b.x*.35,clamp(u*1.15,0,1)*.88):h.x,fz=air?lerp(h.z,Math.min(h.z,3.2),clamp(u,0,1)*(calm?.2:.5)):h.z;
 // A phone held upright is narrow: there the lens follows sideways much closer, so the ball never leaves the picture.
 const high=!opt.close,n=clamp((1.15-A)/.5,0,1),E=V(fx*(high?lerp(.42,.8,n):lerp(.62,.9,n)),high?6.1:3.75,fz+(high?7.6:5.9)),L=V(fx*(high?lerp(.3,.48,n):lerp(.44,.56,n)),high?.7:1.5,fz-(high?3.6:3.4));
 // Give the wings more room above the thumb controls on wide screens.
 const wide=clamp((A-1.1)/.55,0,1);
 const mode=globalThis.lens62||0,pass=g.phase==='pass',follow=pass?.48:air?.26:0;
 const hero=g.floor[g.mine]||h;
 if(mode===0){E.y+=.75;E.z+=.65;L.y+=.32}
 if(mode===2){E.x=lerp(E.x,hero.x,.48);E.y-=.45;L.x=lerp(L.x,hero.x,.35)}
 L.x+=follow*(b.x-L.x);L.y+=follow*clamp(b.y-1,0,2.4);
 E.z+=wide*(high?1.15:.88);L.y-=wide*.25;
 if(back)L.y+=.1;if(L.z<-.4)L.z=-.4;
 // Fit feet below the ball and leave the top strip for the clock.
 const feet=Math.max(h.z,hero.z),depth=Math.max(2,E.z-feet);
 const low=Math.atan2(E.y+.28,depth),top=Math.atan2(E.y-Math.max(3.55,b.y+.16),Math.max(3,E.z-Math.min(b.z,2)));
 const tilt=(low+top)*.5;
 if(wide>0)L.y=lerp(L.y,E.y-(E.z-L.z)*Math.tan(tilt),.76*wide);
 const fit=clamp((low-top)*180/Math.PI*1.41,44,67);
 const want=clamp(2*Math.atan(Math.tan((high?.4:.37))/Math.max(.3,A))*180/Math.PI,high?44:48,high?74:78);
 if(!eye||wasSeq<0){eye=E.clone();look=L.clone();fov=Math.max(want,fit)}
 wasSeq=g.sequence;const k=1-Math.exp(-dt*(air?4.4:4.6));eye.lerp(E,k);look.lerp(L,k);fov=lerp(fov,Math.max(want,fit)+(pass?5:air?3:0)-(g.closing&&!calm?2.5:0)-(air&&!calm?3*Math.sin(Math.PI*clamp(u,0,1)):0),k);
 shake=Math.max(0,shake-dt*2.6);const s=calm?0:shake*shake*.09,q=g.elapsed*61;
 shot(eye.clone().add(V(Math.sin(q)*s,Math.cos(q*1.3)*s,0)),look,fov);
 // Nobody may stand in front of the lens.
 for(let i=0;i<6;i++)if(i!==owner&&!g.out(i)&&ps[i].g.position.distanceTo(V(eye.x,0,eye.z))<1.5)ps[i].g.visible=false;
}
/* ---- recorder: the last seconds of the game, light enough to keep running ---- */
const FIELDS=['elapsed','time','phase','attack','shooter','hand','oldHand','handAt','throughLegs','side','drive','flight','lastPass','from','loose','wind','fake','lost','pick','posTime','sequence','done','how','cool'];
let trackStart=null,gatherMeter=null;const crossAt=V(),gatherAt=V();
const tape=[],tracks=Array.from({length:6},()=>({}));
function record(g){
 // A paused or disconnected match must never grow the replay buffer.
 const last=tape[tape.length-1];
 if(last&&g.elapsed-last.elapsed<1/32&&g.phase===last.phase&&g.sequence===last.sequence)return;
 if(tape.length>=360)tape.shift();
 const s={};for(const k of FIELDS)s[k]=g[k];if(g.meter)s.meter={...g.meter};
 s.floor=g.floor.map(f=>({i:f.i,x:f.x,z:f.z,vx:f.vx,vz:f.vz,a:f.a,stun:f.stun,fall:f.fall,boxed:f.boxed,leap:f.leap,reach:f.reach,gas:f.gas}));s.ball=ballAt.clone();s.man=g.man.slice();tape.push(s);
 while(tape.length&&g.elapsed-tape[0].elapsed>8)tape.shift();
}
function between(g,time){
 let i=tape.length-1;while(i>0&&tape[i].elapsed>time)i--;
 const a=tape[i],b=tape[i+1]||a,k=b===a?0:clamp((time-a.elapsed)/(b.elapsed-a.elapsed||1),0,1),v=Object.create(g);
 Object.assign(v,a);v.meter=a.meter||null;v.elapsed=lerp(a.elapsed,b.elapsed,k);if(a.phase===b.phase&&a.sequence===b.sequence)v.time=lerp(a.time,b.time,k);
 v.floor=a.floor.map((f,n)=>{const o=b.floor[n],p={...f,x:lerp(f.x,o.x,k),z:lerp(f.z,o.z,k),a:turnTo(f.a,o.a,k)};if(f.leap>=0&&o.leap>=0)p.leap=lerp(f.leap,o.leap,k);return p});
 v.replay=true;return v;
}
return {frame,record,between,tape,cut(){eye=null},bump(n=1){shake=Math.max(shake,n)},clear(){trackStart=gatherMeter=null;for(let i=0;i<6;i++)tracks[i]={};tape.length=0;grab=null;eye=null}};
};
