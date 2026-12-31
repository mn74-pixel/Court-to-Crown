// Match-only observations. Defense is graded on the player's read and jump,
// never on whether a well contested shot happens to go in.
(function(host){
'use strict';
const kinds=['handle','pass','shoot','guard'];
const styleIds=[0,1,2,3,2,1,3,1,2,1,3,2,3,1,0,2,3,1,2,3,1,2,1,0,3,1,2,3,1,0];
const styles=[
 {deep:.44,cut:.31,pace:0,tag:['Balanced','Equilibrado'],tip:['After a drive, hit the center to dunk.','Tras penetrar, apunta al centro para el mate.']},
 {deep:.67,cut:.16,pace:-.06,tag:['Perimeter shooters','Tiro exterior'],tip:['Stay close at the arc.','Defiende de cerca en el arco.']},
 {deep:.21,cut:.62,pace:.09,tag:['Drives to the rim','Penetraciones'],tip:['Protect the lane.','Protege la zona.']},
 {deep:.22,cut:.17,pace:.03,tag:['Pass to the wing','Pase al alero'],tip:['Watch the open wing.','Vigila al alero libre.']}
];
function scout(round){return styles[styleIds[round]||0]}
function play(round,r){
 const s=scout(round);
 return r<s.deep?'deep':r<s.deep+s.cut?'cut':'kick';
}
const targets=[4,4,3,3],limit=6;
function load(s){
 if(!s||!Number.isInteger(s.i)||!kinds[s.i]||![s.good,s.n].every(Number.isSafeInteger)||
    s.good<0||s.good>=s.n||s.n<3||s.n>5000||!Number.isInteger(s.round)||s.round<0||s.round>=30)return null;
 return {i:s.i,good:s.good,n:s.n,round:s.round,trained:s.trained===true};
}
function observe(){
 return {metrics:kinds.map(()=>({n:0,good:0,errors:{}})),shots:[]};
}
function mark(book,i,error,spot){
 if(!book)return;
 const m=book.metrics[i];m.n++;
 if(!error)m.good++;
 else m.errors[error]=(m.errors[error]||0)+1;
 if(spot)book.shots.push({x:spot[0],z:spot[1],made:!error});
}
function suggest(book,round){
 let best=null,high=0;
 book.metrics.forEach(({good,n,errors},i)=>{
  if(n<3||good===n)return;
  // A repeated pattern should beat one mistake in a small sample.
  const score=(n-good)/(n+3);
  if(score<=high)return;
  const ranked=Object.keys(errors).sort((a,b)=>errors[b]-errors[a]);
  const why=errors[ranked[0]]>errors[ranked[1]]||ranked.length===1?ranked[0]:'mixed';
  best={i,n,good,round,trained:false,why};high=score;
 });
 return best;
}
function finish(p,g){
 if(!g.book||!g.done||g.training||g.exhibition||g.review)return;
 const last=p.focus;
 const compare=last?.trained?{last,now:g.book.metrics[last.i]}:null;
 const next=suggest(g.book,g.round);
 g.review={next,compare};
 p.focus=load(next);
}
function series(plan){return {i:plan.i,round:plan.round,target:targets[plan.i],limit,ended:false}}
function check(g){
 const s=g.setGoal;
 if(!s||s.ended||g.good<s.target&&g.reps<s.limit)return false;
 // Keep the result of the last shot, catch or hand change visible.
 if(g.phase==='air'||g.phase==='catch'||g.cool>0)return false;
 s.ended=true;s.met=g.good>=s.target;
 if(!s.standard&&!s.band&&!s.reed&&s.met&&s.i!=null&&g.p.focus?.i===s.i)g.p.focus.trained=true;
 return true;
}
host.MatchReview={scout,play,observe,mark,suggest,finish,load,series,check,targets,limit};
})(globalThis);
