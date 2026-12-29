const assert=require('node:assert/strict');
require('../ball.js');require('../tour.js');require('../reed-says.js');
const R=ReedSays;
const row=(side,value,made)=>[300,side,0,500,value,made,0];
const game=(o={})=>({done:true,score:[21,12],clock:80,dunks:0,stats:[{made:9,fg:16,two:1,ast:2,reb:3,to:2},{}],tape46:[row(0,1,1),row(1,1,1),row(0,2,1)],...o});
assert(R.pick(game()));
for(const k of ['training','network','studio','exhibition'])assert.equal(R.pick(game({[k]:true})),'');
assert.equal(R.pick(game({done:false})),'');
// Same game, same line, in both languages.
const g=game(),en=R.pick(g,'en');assert.equal(R.pick(g,'en'),en);assert.notEqual(R.pick(g,'es'),en);
// Every template is complete, and the facts fill every placeholder.
const f=R.facts(game());
for(const [id,weight,test,a,b] of R.rules){
 assert.equal(a.length,b.length,id);assert(weight>0);assert.equal(typeof test(f),'boolean',id);
 for(const s of [...a,...b])for(const [,k] of s.matchAll(/\{(\w+)\}/g))assert(f[k]!==undefined,id+' '+k);
}
// A generic line appears only when nothing specific can be said.
for(let i=0;i<200;i++){
 const g=game({score:[21,9]});R.pick(g);assert(g.reed49.rule[1]>1);
}
// No remark twice in a row when there is a choice.
let prev='';
for(let i=0;i<200;i++){
 const g=game({score:[12,21],stats:[{made:3,fg:12,two:0,ast:0,reb:1,to:7},{}]});R.pick(g);
 assert.notEqual(g.reed49.rule[0],prev);prev=g.reed49.rule[0];
}
// Real matches of every kind, with nothing left unfilled.
for(let n=0;n<40;n++){
 const g=new Tour.Game(Tour.load(),'match',0);
 for(let i=0;!g.done&&i<200000;i++){
  g.step(1/30);
  if(g.phase==='live'&&(g.attack?g.posTime>g.delay*.8&&g.jump<0:g.dist<=g.window*(n%4?.9:2)))g.act('shoot');
 }
 assert(g.done);
 for(const lang of ['en','es']){const s=R.pick(g,lang);assert(s&&!/[{}]|undefined|NaN/.test(s),s)}
}
console.log('reed ok');
