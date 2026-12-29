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
 g.rimLab={rows:[],score:0,angle:0};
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
function finish(g){
 const s=g.rimLab;
 if(s?.rows.length!==6||s.closed)return;
 const n=g.p.night;s.closed=true;
 s.record=n.rim==null||s.score>n.rim;
 if(s.record)n.rim=s.score;
}
root.RimSchool={start,review,advance,sample,finish};
})(globalThis);
