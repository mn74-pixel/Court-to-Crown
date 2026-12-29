// A short held breath on a shot that decides something. Only the seconds handed to
// the simulation are scaled. The flight was solved at release, so a slow frame
// cannot turn a miss into a basket, and it shows on makes and misses alike.
(function(root){
'use strict';
const BEFORE=.34,AFTER=.1,DEPTH=.7;
function decisive(g){
 const f=g.flight,a=g.attack;
 if(!f||g.network||g.studio||g.exhibition||g.replay||g.rimLab)return false;
 if(g.daily){
  const n=g.daily.marks.length,used=g.daily.used;
  return n===4&&(used===3||used===1&&g.daily.marks.every(m=>m===3));
 }
 if(g.rack)return g.rack.length===11;
 if(g.training)return false;
 const next=g.score[a]+f.points,lead=g.score[a]-g.score[1-a];
 if(g.ot)return next-g.ot[a]>=2;
 return next>=g.targetScore||g.clock<=20&&lead<=0&&lead+f.points>=0;
}
function contact(f){
 const p=f.path;
 return p?(p.through??p.ev.find(e=>e.kind==='rim'||e.kind==='board')?.u??1.07)*p.seconds:Infinity;
}
// 0 outside the window, 1 at the slowest point.
function depth(g){
 const f=g.flight;
 if(g.phase!=='air'||!f?.path)return 0;
 // Decide once. The score changes halfway through the window.
 f.moment??=decisive(g);
 if(!f.moment)return 0;
 const q=(g.time-contact(f)+BEFORE)/(BEFORE+AFTER);
 return q<=0||q>=1?0:Math.sin(Math.PI*q)**2;
}
const rate=(g,calm)=>calm?1:1-DEPTH*depth(g);
root.Moment={decisive,depth,rate};
})(globalThis);
