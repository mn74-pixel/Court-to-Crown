// One-handed finish. Time in seconds, distances in metres from the rim.
// The shot clock, replay and net all use exactly the same release.
(function(root){
 const clamp=x=>Math.min(1,Math.max(0,x)),smooth=x=>clamp(x)**2*(3-2*clamp(x));
 const arc=t=>Math.max(0,(t-.29)*(4.82-4.905*(t-.29)));
 function body(t,d){
  const k=smooth(t/.83),land=smooth((t-1.08)/.54);
  return {r:d+(.335-d)*k+.655*land,y:arc(t),lift:smooth((t-.18)/.57),
    bend:.17*(1-smooth(t/.36))+.15*Math.sin(Math.PI*smooth((t-1.2)/.35))**2};
 }
 function path(x,z){
  const d=Math.hypot(x,z),dx=x/d,dz=z/d;
  const seconds=.88,through=1,exit=.88+.42/2.5;
  const v=2.5,fall=(Math.sqrt(v*v+2*9.81*(2.63-.122))-v)/9.81,hit=exit+fall;
  const ev=[{kind:'rim',speed:4,u:.825/seconds},{kind:'floor',speed:v+9.81*fall,u:hit/seconds}];
  const aim={seconds,through,ev,clean:false,dunk:true,at(u,pos,q){
   const t=u*seconds,{r,y,lift,bend}=body(t,d);
   const free=smooth((t-.60)/.20),hand=(1-free)*(.14-.065*lift);
   let dist=(r-.38+.055*lift)*(1-free),h;
   if(t<.8){const k=smooth((t-.71)/.09);h=(1.2+y+.835*lift-.8*bend)*(1-k)+(3.25+(.8-t)*.65)*k}
   else if(t<.88)h=3.05+(.88-t)*v;
   else if(t<exit)h=3.05-v*(t-.88);
   else if(t<hit){const b=t-exit;h=2.63-v*b-4.905*b*b}
   else{const b=t-hit;h=Math.max(.122,.122+.74*(v+9.81*fall)*b-4.905*b*b);dist=.52*b}
   pos.set(dx*dist+dz*hand,h,dz*dist-dx*hand);
   if(q)q.set(dz*Math.sin(t),0,-dx*Math.sin(t),Math.cos(t));
   return pos;
  }};
  aim.drop={set(x,y,z){Object.assign(this,{x,y,z})}};aim.at(1.76/seconds,aim.drop);
  return aim;
 }
 function pose(t,d){
  const {r,y,lift:k,bend:c}=body(t,d),down=smooth((t-.84)/.52),wind=Math.sin(k*Math.PI);
  const reach=k-down,release=smooth((t-.62)/.2),pull=smooth((t-.81)/.11);
  const reachZ=.31-.11*k-.055*pull;
  return {r,c,y,l:.18-.08*reach,tw:.15*wind,roll:-.23*reach,nod:-.18*reach,wrist:1.55*smooth((t-.72)/.14)*(1-down),
   fL:[.145,.25*wind+.1*y,.15+.15*y],fR:[-.16,.07*y,-.12-.13*y],
   hR:[-.14+.065*k-.09*down,1.2+.78*reach+.042*release-.15*pull,reachZ],hL:[.14+.41*reach,1.31-.23*reach,.38-.26*reach]};
 }
 root.Finish={body,pose,path};
})(globalThis);
