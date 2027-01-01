'use strict';
const assert=require('node:assert/strict');
require('../tour.js');require('../movement.js');require('../bounce.js');
global.window=global;require('../court-audio.js');
const T=Tour;
// Legacy career, partial set, once-only reward, clock rollback and day change.
let p=T.load({day:42,round:6,coins:2,boosts:[1,2,1]},42);
assert.deepEqual(p.boosts,[1,2,1,0]);
assert(!T.wear(p,1));assert(!T.physicalRep(p,1,2,1));assert(!T.physicalRep(p,0,-1,1));
assert.equal(T.physicalRep(p,0,3,200).value,3);
assert(p.active<4.1);
p=T.load(JSON.parse(JSON.stringify(p)),42);
for(const [i,[goal,cash]] of T.physical.entries()){
 const before=p.coins;
 while(p.reps[i]<goal)assert(T.physicalRep(p,i,1,1));
 assert.equal(p.coins-before,cash);
 assert.equal(T.physicalRep(p,i,1,1),null);
}
assert.equal(p.coins,41);
assert(T.wear(p,1));assert(T.wear(p,0));assert(T.wear(p,1));assert.equal(p.coins,29);
assert(T.buy(p,3));assert.equal(p.coins,19);assert(!T.wear(p,2));
p=T.load(JSON.parse(JSON.stringify(p)),42);assert.equal(p.kicks,1);
T.calendar(p,41);assert(!T.physicalRep(p,1,1,1));T.calendar(p,42);assert(!T.physicalRep(p,1,1,1));
T.calendar(p,43);assert.deepEqual(p.reps,[0,0,0,0,0]);
p.active=599;assert.equal(T.physicalRep(p,1,1,1).bonus,20);
assert.equal(T.physicalRep(p,1,1,1).bonus,0);
assert.equal(p.round,6);
// Movement, occlusion and dropped camera frames.
const point=(x,y)=>({x:x/100,y:y/100,visibility:.99});
function pose(kind,coordinates){
 const a=Array(33).fill({x:0,y:0,visibility:0});
 for(const [i,xy] of Object.entries(coordinates))a[i]=point(...xy);
 return Movement.posture(kind,a,100,100);
}
const high=pose(1,{11:[45,20],23:[45,50],25:[45,70],27:[45,90]});
const low=pose(1,{11:[40,40],23:[28,70],25:[50,70],27:[50,90]});
const extended=pose(2,{11:[20,40],13:[20,55],15:[20,70],23:[50,45],27:[88,52]});
const bent=pose(2,{11:[20,54],13:[33,62],15:[20,70],23:[50,55],27:[88,57]});
const jack=open=>pose(3,{11:[40,30],12:[60,30],15:[25,open?10:50],16:[75,open?10:50],23:[40,55],24:[60,55],27:[open?24:44,90],28:[open?76:56,90]});
for(const [k,a,b] of [[1,high,low],[2,extended,bent],[3,jack(false),jack(true)]]){
 assert(a.top&&!a.bottom&&b.bottom&&!b.top);
 const c=new Movement.Counter(k);let t=0,n=0;
 const send=q=>{for(let i=0;i<5;i++){t+=90;n+=c.step(t,q).count}};
 send(b);send(a);send(a);assert.equal(n,0);send(b);send(b);send(a);assert.equal(n,1);
 send(b);send(null);send(null);send(a);assert.equal(n,1);send(b);t+=2500;send(a);assert.equal(n,1);
}
const plank=pose(4,{11:[25,44],13:[25,62],23:[48,47],27:[84,52]});
const hold=new Movement.Counter(4);let total=0;
for(let t=0;t<=10000;t+=100)total+=hold.step(t,t>3000&&t<7000?null:plank).count;
assert.equal(total,6);
// Feed edited recordings at different gains and sample rates through the exact worklet detector.
const b=Buffer.from(CourtAudio.pcm,'base64'),pcm=new Int16Array(b.buffer,b.byteOffset,b.length/2);
for(const rate of [24000,44100,48000]){
 for(const [offset,len] of [[0,9888],[49440,9360]]){
  for(const gain of [.045,.35]){
   let n=0;const detector=new Bounce(rate,event=>n+=event.count);
   detector.push(new Float32Array(rate*1.25));
   for(let i=0;i<20;i++){
    const start=offset+i%5*len;
    const packet=Float32Array.from({length:Math.round(rate*.53)},(_,j)=>{
     const ofs=Math.floor(j*24000/rate);return ofs<len?pcm[start+ofs]*gain/32768:0;
    });
    for(let j=0;j<packet.length;j+=128)detector.push(packet.subarray(j,j+128));
    if(i===1)assert.equal(n,0);
   }
   assert.equal(n,20);
  }
 }
 let n=0;const detector=new Bounce(rate,e=>n+=e.count);
 detector.push(new Float32Array(rate*2));
 detector.push(Float32Array.from({length:rate*3},(_,j)=>.035*Math.sin(j*2*Math.PI*180/rate)));
 assert.equal(n,0);
}
console.log('Real training: 5 exercise counters, interrupted sets, 240 recorded bounces, silence, steady tone, daily cap and equipment OK');
// Exercise the actual worklet across interruption boundaries.
const vm=require('node:vm'),source=require('node:fs').readFileSync(require.resolve('../bounce.js'),'utf8');
for(const mode of ['mute','empty']){
 let Meter,hits=0;
 vm.runInNewContext(source,{sampleRate:24000,registerProcessor:(_,cls)=>Meter=cls,AudioWorkletProcessor:class{constructor(){this.port={postMessage:e=>hits+=e.count}}}});
 const meter=new Meter(),silence=()=>meter.process([[new Float32Array(30000)]]);
 function impact(){const a=new Float32Array(12720);for(let i=0;i<9888;i++)a[i]=pcm[i]*.35/32768;meter.process([[a]])}
 silence();impact();impact();assert.equal(meter.detector.run,2);
 if(mode==='mute'){
  meter.port.onmessage({data:{epoch:1,paused:true}});impact();impact();impact();assert.equal(hits,0);
  meter.port.onmessage({data:{epoch:2,paused:false}});
 }else meter.process([[]]);
 impact();assert.equal(hits,0);silence();impact();impact();assert.equal(hits,0);impact();assert.equal(hits,3);
}
