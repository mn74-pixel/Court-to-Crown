// One-handed finish. Time in seconds, distances in metres from the rim.
// The shot clock, replay and net all use exactly the same release.
(function(root){
 const clamp=x=>Math.min(1,Math.max(0,x)),smooth=x=>clamp(x)**2*(3-2*clamp(x));
 const arc=t=>Math.max(0,(t-.29)*(4.82-4.905*(t-.29)));
 function body(t,d){
  const k=smooth(t/.83),land=smooth((t-1.08)/.54);
  return {r:d+(.335-d)*k+.655*land,y:arc(t),lift:smooth((t-.18)/.57),
    bend:.12*(1-smooth(t/.34))+.095*Math.sin(Math.PI*smooth(t/.29))**2+.19*Math.sin(Math.PI*smooth((t-1.24)/.34))**2};
 }
 function path(x,z,style){
  const d=Math.hypot(x,z),dx=d?x/d:0,dz=d?z/d:1,handed=x<0?-1:1;
  const seconds=.88,v=2.5;
  const drop=root.BallSim.release([0,3.05,0],[.5*dx,-v,.5*dz],[2*dz,0,-2*dx],seconds,seconds);
  const ev=[{kind:'rim',speed:4,u:.825/seconds},...drop.ev];
  const aim={handed,seconds,through:1,ev,clean:false,dunk:true,at(u,pos,q){
   if(u>1)return drop.at(u,pos,q);
   const t=u*seconds,{r,y,lift,bend}=body(t,d);
   const free=smooth((t-.60)/.20),hand=handed*(1-free)*(.14-.065*lift);
   let dist=(r-.38+.055*lift)*(1-free),h;
   if(t<.8){const k=smooth((t-.66)/.14);h=(1.2+y+.835*lift-.8*bend)*(1-k)+(3.25+(.8-t)*v)*k}
   else h=3.05+(.88-t)*v;
   if(style==='tomahawk')dist+=.57*Math.sin(Math.PI*clamp((t-.21)/.52))**2;
   pos.set(dx*dist+dz*hand,h,dz*dist-dx*hand);
   if(q)q.set(dz*Math.sin(t-seconds),0,-dx*Math.sin(t-seconds),Math.cos(t-seconds));
   return pos;
  }};
  aim.drop={set(x,y,z){Object.assign(this,{x,y,z})}};aim.at(1.76/seconds,aim.drop);
  return aim;
 }
 function pose(t,d,handed=1){
  const {r,y,lift:k,bend:c}=body(t,d),down=smooth((t-.84)/.52),wind=Math.sin(k*Math.PI);
  const reach=k-down,release=smooth((t-.62)/.2),pull=smooth((t-.81)/.11);
  const reachZ=.31-.11*k-.055*pull;
  const gather=Math.sin(Math.PI*clamp(t/.29)),step=Math.sin(Math.PI*clamp((t-.99)/.28));
  const p={r,c,y,l:.18-.08*reach,tw:.15*wind,roll:-.23*reach,nod:-.18*reach,wrist:1.55*smooth((t-.72)/.14)*(1-down),
   fL:[.145,.12*gather+.30*wind+.12*y,.15+.15*y-.26*gather],fR:[-.16,.07*y+.13*step,-.12-.13*y+.24*step],
   hR:[-.14+.065*k-.09*down,1.2+.78*reach+.042*release-.15*pull,reachZ],hL:[.14+.41*reach,1.31-.23*reach,.38-.26*reach]};
  if(handed<0){
   for(const pair of [['hL','hR'],['fL','fR']]){
    const [a,b]=pair;[p[a],p[b]]=[p[b],p[a]];p[a][0]*=-1;p[b][0]*=-1;
   }
   p.leftWrist=true;p.tw*=-1;p.roll*=-1;
  }
  return p;
 }
 // Breakaway rim on a rear hinge. Impacts excite a damped rotation,
 // while a dunk loads the spring until the hand releases it.
 function hinge(u,paths){
  let angle=0;
  for(const f of paths){
   for(const e of f.ev){
    const t=(u-e.u)*f.seconds;
    if(t<0||t>.8||!['rim','board'].includes(e.kind))continue;
    angle+=Math.min(7,e.speed)*(e.kind==='board'?.002:.009)*Math.sin(49*t)*Math.exp(-8*t);
   }
   if(f.dunk){
    const t=u*f.seconds-.795;
    if(t>=0&&t<.12)angle+=.157*smooth(t/.12);
    else if(t>=.12&&t<.92){
     const x=t-.12;
     angle+=.157*Math.exp(-9*x)*(Math.cos(29*x)+9/29*Math.sin(29*x));
    }
   }
  }
  return Math.min(.195,Math.max(-.09,angle));
 }
 root.Finish={body,pose,path,hinge};
})(globalThis);
