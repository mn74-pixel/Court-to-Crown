const assert=require('node:assert/strict');require('../handle-goals.js');
for(const [mode,seq] of [[1,'LLLLLLLLLL'],[2,'LLLLLRRR'],[3,'LLRLRLR']]){
 const g=new HandleGoal(mode);let t=0;
 for(const c of seq){assert(!g.done);const ev={side:c==='L'?'left':'right',tracked:true,count:1};g.step(t+=400,ev);g.step(t,ev);g.step(t+90,ev);g.step(t+300,{...ev,tracked:false})}
 assert(g.done);g.step(t+4000,{cue:'signal'});assert(g.done);assert.equal(g.left+g.right,seq.length);
}
const g=new HandleGoal(3),ev={side:'left',tracked:true,count:1};g.step(500,ev);g.step(900,{cue:'signal'});assert.equal(g.value,0);g.step(1300,ev);g.step(4500,{...ev,side:'right'});assert.equal(g.value,1);
// A real outdoor sequence completes balance but not alternation.
for(const mode of [2,3]){
 const goal=new HandleGoal(mode),times=[6450,8050,9550,11150,18250,19350,23850];
 const progress=times.map((t,i)=>{goal.step(t,{...ev,side:'RLRLLLR'[i]==='R'?'right':'left'});return goal.value});
 assert.deepEqual(progress,mode===2?[1,2,3,4,5,5,6]:[1,2,3,4,1,1,1]);assert.equal(goal.done,mode===2);
}
