const assert=require('node:assert/strict'),fs=require('fs');
const src=__dirname+'/..';
require(src+'/league.js');
const h=fs.readFileSync(src+'/index.html','utf8');
const tally=new Function(['WIN','spot','tally'].map(n=>h.match(new RegExp('^const '+n+'=.*$','m'))[0]).join('\n')+';return tally')();
const L=League;
assert.deepEqual([0,1,2,3,4].map(i=>tally(L.rival(i).q,0).sum),[4,7,11,15,21]);
assert.equal(L.advance(0,{m:2},5,4),false);
assert.equal(L.advance(0,{m:3},5,4),true);
assert.equal(L.advance(4,{m:5},21,21),false);
assert.deepEqual(L.stats(tally(Array(10).fill(0),0).r),{m:10,a:10,t:4,u:4,pts:24,bonus:20,out:0,run:10,sw:10});
assert.deepEqual(L.stats(tally(Array(10).fill(null),0).r),{m:0,a:0,t:0,u:0,pts:0,bonus:0,out:10,run:0,sw:0});
assert.deepEqual(L.progress(Array(8).fill({v:L.targets})),[5,5,5,5,5]);
assert.deepEqual(L.restore({days:[null,[],{day:'2026-02-20',v:L.targets},{day:'2026-02-20',v:L.targets}],stage:8,history:[{},null],last:123}).days.length,1);
for(const s of ['GC1-','GC5-','GC1-abc.123.a','GC5-000000000-1-2-3-4-5', 'GC5-'+Array(6).fill(null).join('-'),null,23])assert.equal(L.parse(s),null);
const A=L.demo(0),B=L.demo(1);
for(const t of [A,B]){
 for(const p of t.f)assert.deepEqual(L.parse(L.playerCode(p)),p);
 assert.deepEqual(L.parse(L.teamCode(t)),t);
 assert.equal(!!L.teamOK({...t,f:Array(5).fill(t.f[0])}),false);
}
for(let i=0;i<1000;i++){
 A.seed=i;A.t=i%3;B.seed=i+200;B.t=(i+1)%3;
 A.f[2].q[5]=i%2?null:i%35-17;
 const a=L.play(A,B),b=L.play(L.parse(L.teamCode(A)),L.parse(L.teamCode(B)));
 assert.deepEqual(a,b);
 for(const side of a){
  const res=tally(side.shots,0,false);
  let total=0;
  for(let n=0;n<10;n+=2){const z=L.stats(res.r.slice(n,n+2),n);total+=z.pts+z.bonus}
  assert.equal(total,res.sum);
 }
}
console.log('PASS 1000 team pairs, 10 codes, player rows, missed clock, cup, limits, corrupt data');
for(const code of [L.teamCode(L.demo(0)),L.playerCode(L.demo(0).f[0])]){
 assert(code.startsWith('CTC'));
 assert.deepEqual(L.parse(code.replace(/^CTC/,'GC')),L.parse(code));
}
