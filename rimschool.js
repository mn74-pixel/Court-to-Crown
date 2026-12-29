// Six finishes. The review camera samples the original path without advancing the game.
(function(root){
'use strict';
const spots=[[-1.2,3.25],[1.2,3.25],[-2.15,3],[2.15,3],[-.65,3.52],[.65,3.52]];
function ready(g){
 const s=g.rimLab;
 g.pos[0]=spots[s.rows.length].slice();
 g.side=-Math.sign(g.pos[0][0]);
 s.review=null;
}
function start(g){
 if(g.network||g.studio||g.exhibition||g.mode!=='shoot'||g.reps||g.rack||g.setGoal)return false;
 g.rimLab={rows:[],score:0,angle:2,yaw:1.13,pitch:.36,trace:true,rotated:false};
 ready(g);return true;
}
function review(g){
 const s=g.rimLab,f=g.flight;
 if(!s||s.review||!f?.scored||s.rows.length>=6)return;
 const path=f.path,points=path.dunk?2:f.ok?1:0;
 const at=path.seconds*(path.through??path.ev[0]?.u??1);
 s.score+=points;
 s.rows.push({points,offset:f.offset});
 s.review={at,time:at,playing:false};
 g.phaseTo('film47');
}
function advance(g){
 const s=g.rimLab;
 if(!s?.review||s.rows.length>=6)return false;
 g.newPoss(0,'rep');ready(g);return true;
}
function sample(g,dt){
 const r=g.rimLab.review;
 if(r.playing){
  r.time=Math.min(1.76,r.time+dt*.4);
  if(r.time>=1.76)r.playing=false;
 }
 const clip=Object.create(g);
 Object.assign(clip,{phase:'air',time:r.time,elapsed:g.elapsed-1.76+r.time,replay:true,flight:{...g.flight,scored:r.time>=r.at}});
 return clip;
}
// Camera movement is local to the player. Scrubbing never writes to the shot.
function orbit(s,dx,dy){
 if(!s?.review||!Number.isFinite(dx+dy))return;
 if(s.angle===0){s.yaw=0;s.pitch=0}
 if(s.angle===1){s.yaw=1.13;s.pitch=.17}
 s.angle=2;s.rotated=true;
 s.yaw=Math.max(-1.48,Math.min(1.48,s.yaw-3.1*dx));
 s.pitch=Math.max(-.36,Math.min(1.12,s.pitch+2*dy));
 s.review.drawn=null;
}
// Fit the shooter, hoop and ball to a portrait or landscape frame.
// For each projected bound, find the minimum eye distance along the
// view direction. This keeps the feet in view even after a layup.
function frame(s,p,b,ratio,zoom){
 const h=Math.max(.31,.47*ratio),v=h/ratio;
 const sin=Math.sin(s.yaw),cos=Math.cos(s.yaw);
 const anchors=[[p.x,p.y+.13,p.z,.33],[p.x,p.y+1.63,p.z,.39],
  [0,3.05,0,.32],[b.x,b.y,b.z,.19]];
 function solve(pitch){
  const u=Math.sin(pitch),w=Math.cos(pitch);
  let l=Infinity,r=-Infinity,a=Infinity,t=-Infinity;
  for(const [x,y,z,rad] of anchors){
   const f=sin*x+cos*z,X=cos*x-sin*z,Y=w*y-u*f,D=w*f+u*y;
   const ex=h*.88*D+rad*Math.hypot(1,h*.88),ey=v*.91*D+rad*Math.hypot(1,v*.91);
   l=Math.min(l,X-ex);r=Math.max(r,X+ex);a=Math.min(a,Y-ey);t=Math.max(t,Y+ey);
  }
  const cx=(l+r)/2,cy=(t+a)/2;
  const depth=Math.max((r-l)/(1.76*h),(t-a)/(1.82*v),
   4.52-.97*zoom+((p.x*sin+p.z*cos)*.68*w+(p.y+1.46)*u));
  const f=depth*w-cy*u;
  const eye=[cx*cos+f*sin,cy*w+depth*u,-cx*sin+f*cos];
  const aim=[eye[0]-sin*w,eye[1]-u,eye[2]-cos*w];
  return {eye,aim,fov:2*Math.atan(v)*180/Math.PI};
 }
 let pitch=s.pitch,view=solve(pitch);
 if(view.eye[1]<.28){
  let low=pitch,high=0;
  for(let i=0;i<7;i++){
   const mid=(low+high)/2;
   if(solve(mid).eye[1]<.28)low=mid;else high=mid;
  }
  view=solve(high);
 }
 return view;
}
function finish(g){
 const s=g.rimLab;
 if(s?.rows.length!==6||s.closed)return;
 const n=g.p.night;s.closed=true;
 s.record=n.rim==null||s.score>n.rim;
 if(s.record)n.rim=s.score;
}
root.RimSchool={start,review,advance,sample,finish,orbit,frame};
})(globalThis);
