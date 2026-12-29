'use strict';
const assert=require('node:assert/strict');
require('../ball.js');require('../tour.js');require('../street.js');
for(const t of [.26,.72,1.14]){
 const a={x:1,y:1.55,z:7},b={x:-3,y:2.55,z:1},out={set(x,y,z){Object.assign(this,{x,y,z})}};
 const pos=s=>{BallSim.airPass(out,a,b,s,t);return [out.x,out.y,out.z]};
 assert.deepEqual(pos(0),Object.values(a));assert.deepEqual(pos(t),Object.values(b));
 const m=pos(t/2);assert(m[0]<-1&&m[1]>2.05);
 const acc=(pos(t/2-.001)[1]-2*m[1]+pos(t/2+.001)[1])*1e6;
 assert(acc<-9.7&&acc>-13);
}
const p=Tour.load({}),l=p.legend;
p.coins=500;l.xp=200;
assert(!Legend.learn(l,1,1));assert(Legend.learn(l,1,0));assert(Legend.learn(l,1,1));
const o=Legend.offers(p,20800)[0];assert(Legend.sign(p,o));assert(!Legend.sign(p,o));assert.equal(p.coins,500-o.fee);
Legend.start(l,2);
const g=new Street.Match(p,0,Rival.seeded(5),Legend.setup(p));
for(let f=0;!g.done&&f<50000;f++)g.step(.02);
assert(g.done);Legend.finish(p,g,20800);
assert.equal(l.hist.length,1);assert.deepEqual(Tour.load(JSON.parse(JSON.stringify(p))).legend,l);
assert(!Legend.plus(p));p.round=30;assert(Legend.plus(p));assert.equal(l.loop,1);assert.equal(p.round,0);
console.log('Air passes, signing, tree, career save and NG+ OK');
