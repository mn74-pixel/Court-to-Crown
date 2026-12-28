// A two-step finish from either wing. Coordinates are relative to the rim.
// The inside foot plants, the outside knee and shooting hand rise together.
(function(root){
 const clamp=x=>Math.min(1,Math.max(0,x)),smooth=x=>clamp(x)**2*(3-2*clamp(x));
 const mix=(a,b,k)=>a+(b-a)*k;
 const release=.59,seconds=1.18;
 function body(t,x,z){
  const sign=Math.sign(x)||1,flight=Math.max(0,t-.27);
  const y=Math.max(0,flight*(3.28-4.905*flight));
  const settle=smooth((t-.97)/.53);
  const k=1-(1-clamp(t/.89))**2;
  const bend=.16*(1-smooth((t-.18)/.12))+.17*Math.sin(Math.PI*smooth((t-.925)/.265))**2;
  return {x:mix(x,sign*.59,k)+sign*.18*settle,z:mix(z,.79,k)+.55*settle,
   angle:Math.atan2(-sign*Math.abs(x),-z)*(1-smooth(t/.48))-sign*Math.PI*smooth(t/.48),y,bend};
 }
 function carry(t,x,z){
  const p=body(t,x,z),side=Math.sign(x)||1;
  const lift=smooth((t-.23)/.36),gather=smooth(t/.24),f=smooth((t-.39)/.2);
  return [mix(p.x+side*(.04+lift*.19),side*.83,f),
    mix(1.09+.27*gather+.58*lift+p.y-p.bend*.6,2.48,f),
    mix(p.z-.36+.1*lift,.78,f)];
 }
 function pose(t,x,z){
  const p=body(t,x,z),right=x>=0,side=right?1:-1;
  const run=Math.sin(2*Math.PI*clamp(t/.335)),lift=smooth((t-.21)/.4);
  const fall=smooth((t-.66)/.55),stretch=lift-fall;
  const motion={y:p.y,c:p.bend,l:.21-.22*stretch,roll:-side*.12*stretch,
   nod:-.23*stretch,tw:side*(run*.14+.1*stretch),wrist:smooth((t-.54)/.15)*(1-fall),
   fL:[.145,0,.03],fR:[-.145,0,.03]};
  const knee=Math.sin(Math.PI*smooth((t-.25)/.72));
  const lead=motion[right?'fR':'fL'],plant=motion[right?'fL':'fR'];
  lead[1]=Math.max(0,run)*.18+.36*knee;
  lead[2]+=.19*run+.39*knee;
  plant[1]=Math.max(0,-run)*.13;
  plant[2]-=.19*run+.16*knee;
  motion[right?'hR':'hL']=[-side*(.23+.14*fall),1.87-.83*fall,.23];
  motion[right?'hL':'hR']=[side*(.15+.38*stretch),1.24-.12*stretch,.34-.28*stretch];
  return {p,motion,right};
 }
 function path(x,z,shot){
  const side=Math.sign(x)||1,late=shot.dir>0;
  // Tangential spin changes how the ball comes off the glass. The actual
  // impact, rim contacts, cord load and rebound all come from BallSim.
  const [cut,lift]=shot.ok?(shot.error>=6?[1.30,4.2]:late?[1.44,4.08]:[1.50,3.90]):
    late?(shot.error>=12?[2,4.1]:[1.84,4.1]):(shot.error>=12?[.98,3.9]:[1.12,3.8]);
  const start=carry(release,x,z);
  const v=[-side*cut,lift,-2.35],spin=[6,-3*side,-5*side],radSec=Math.hypot(...spin);
  const arc=root.BallSim.release(start,v,spin,release,seconds);
  const free=arc.at;
  arc.layup=true;arc.side=side;
  arc.at=(u,pos,q)=>{
   if(u*seconds>=release)return free(u,pos,q);
   // Match both linear and angular velocity at the last fingertip contact.
   const t=u*seconds,dt=t-release,h=dt*clamp(1+dt/.12)**2;
   if(q){
    const a=radSec*h*.5,k=Math.sin(a)/radSec;
    q.set(spin[0]*k,spin[1]*k,spin[2]*k,Math.cos(a));
   }
   const [px,py,pz]=carry(t,x,z);
   pos.set(px+h*v[0],py+h*v[1],pz+h*v[2]);return pos;
  };
  arc.drop={set(x,y,z){Object.assign(this,{x,y,z})}};
  arc.at(1.76/seconds,arc.drop);
  return arc;
 }
 root.Layup={path,pose,release};
})(globalThis);
