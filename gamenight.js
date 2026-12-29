// Fixed-length, numeric-only career tape. No names, photos, camera data or network events.
(function(root){
'use strict';
const valid=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
const bounds=[[0,601],[0,1],[-750,750],[0,1200],[1,2],[0,1],[0,31]];
const points=a=>a.reduce((s,n,i)=>s+n*(i<6?1:2),0);
const rack=a=>Array.isArray(a)&&a.length===12&&a.every(n=>n===0||n===1)?a.slice():[];
function load(raw){
 const last=rack(raw?.last),best=rack(raw?.best);
 const out={last,best:!best.length||points(last)>points(best)?last.slice():best,film:null};
 if(valid(raw?.rim,0,12))out.rim=raw.rim;
 const daily=root.DailyCourt?.load(raw?.daily);if(daily)out.daily=daily;
 const f=raw?.film;
 if(!valid(f?.round,0,29)||!Array.isArray(f.rows)||!f.rows.length||f.rows.length>300)return out;
 if(!f.rows.every(a=>Array.isArray(a)&&a.length===bounds.length&&bounds.every(([l,h],i)=>valid(a[i],l,h))))return out;
 out.film={round:f.round,playIn:f.playIn===true,rows:f.rows.map(a=>a.slice())};
 return out;
}
function start(g){
 if(g.mode!=='shoot'||g.reps||g.network||g.studio||g.exhibition)return false;
 g.rack=[];return true;
}
function log(g,f){
 if(g.network||g.studio||g.exhibition)return;
 if(g.daily){root.DailyCourt.log(g,f);return}
 if(g.rack&&g.rack.length<12){g.rack.push(+!!f.ok);return}
 if(g.mode!=='match')return;
 const [x,z]=g.pos[g.shooter];
 const bits=+!!g.assist+2*!!f.path?.dunk+4*!!f.path?.layup+8*!!f.clean+16*!!g.drive;
 (g.tape46??=[]).push([g.ot?601:Math.ceil(g.clock),g.attack,Math.round(x*100),Math.round(z*100),f.points,+!!f.ok,bits]);
}
function finish(p,g){
 if(g.network||g.studio||g.exhibition)return;
 const n=p.night;
 if(g.rack?.length===12&&!g.rackClosed){
  g.rackClosed=true;n.last=g.rack.slice();
  g.record46=!n.best.length||points(n.last)>points(n.best);
  if(g.record46)n.best=n.last.slice();
 }
 if(g.mode==='match'&&g.done)n.film=load({film:{round:g.round,playIn:!!g.playIn,rows:g.tape46}}).film;
}
function read(rows){
 const score=[0,0],runs=[0,0],peak=[0,0],stats=[[0,0],[0,0]];
 let lead=0,changes=0,turn=-1;
 const shots=rows.map(([clock,side,x,z,value,made,flags],i)=>{
  stats[side][1]++;stats[side][0]+=made;
  if(made){
   score[side]+=value;runs[1-side]=0;runs[side]+=value;
   peak[side]=Math.max(peak[side],runs[side]);
   const next=Math.sign(score[0]-score[1]);
   if(next&&next!==lead){if(lead)changes++;lead=next;turn=i}
   else if(next&&score[side]-value===score[1-side])turn=i;
  }
  return {clock,side,x,z,value,made,flags,score:score.slice(),margin:score[0]-score[1]};
 });
 return {shots,score,peak,changes,turn,stats};
}
root.GameNight={load,start,log,finish,read,points};
})(globalThis);
