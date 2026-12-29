'use strict';
const assert=require('node:assert/strict');
require('../tour.js');
global.window=global;
require('../court-audio.js');
const {groups,rate,pcm}=CourtAudio,bytes=Buffer.from(pcm,'base64');
assert.equal(rate,24000);
let offset=0;
for(const [name,[count,length]] of Object.entries(groups)){
 const unique=new Set();
 for(let n=0;n<count;n++){
  let peak=0,power=0;
  const data=bytes.subarray(offset,offset+length*2);
  for(let i=0;i<length;i++){
   const v=data.readInt16LE(2*i)/32768;
   peak=Math.max(peak,Math.abs(v));power+=v*v;
  }
  assert(peak<.95&&peak>.1&&power>1,name);
  assert.equal(data.readInt16LE(0),0);
  assert.equal(data.readInt16LE(data.length-2),0);
  unique.add(power);offset+=data.length;
 }
 assert.equal(unique.size,count);
}
assert.equal(offset,bytes.length);
const p=Tour.load(null,101);
for(const fps of [20,30,60,90,120]){
 const g=new Tour.Game(p,'handle'),hits=[];
 const dt=1/fps;
 for(let i=0;i<2*fps;i++){
  if(i===Math.round(.8*fps))assert(g.act(g.handles.key));
  g.step(dt);
  if(g.floorImpact(dt))hits.push(g.elapsed);
 }
 assert.equal(hits.length,3,JSON.stringify({fps,hits}));
 for(const [j,t] of [.29,g.handAt+.2,g.handAt+.69].entries())assert(Math.abs(t-hits[j])<=dt+1e-6);
 assert.deepEqual(g.events,[]);
}
const pass=new Tour.Game(p,'pass');
assert(pass.act(pass.side<0?'passL':'passR'));
pass.step(.44);
assert.deepEqual(pass.events,['catch']);
for(const ok of [true,false]){
 const g=new Tour.Game(p,'shoot');
 g.release(ok,ok,1);g.scoreBall();g.scoreBall();
 assert.deepEqual(g.events,ok?['net']:[]);
}
require('../beat.js');
const calls=[],hit=Beat.hit;Beat.hit=(...args)=>calls.push(args);
const path={through:null,ev:[{u:.91,kind:'board',speed:4},{u:.98,kind:'rim',speed:6},{u:1.04,kind:'rim',speed:.2}]};
for(let i=0;i<2;i++){
 const shot={ev:0};
 for(const t of [.5,.92,.92,.99,1.08])Beat.contacts(shot,path,t);
}
assert.deepEqual(calls.map(x=>x[0]),['board','rim','board','rim']);
Beat.hit=hit;
// Exercise the real bus and voice selection with a silent context.
const played=[];
const ramps=[];const param=()=>({setValueAtTime(){},exponentialRampToValueAtTime(v,t){ramps.push(t)},setTargetAtTime(){},cancelScheduledValues(){}});
const node=()=>({connect(to){return to},gain:param(),delayTime:param(),knee:param(),threshold:param(),release:param(),attack:param(),ratio:param()});
let id=0;
global.AudioContext=class{
 constructor(){this.currentTime=0;this.sampleRate=44100;this.state='running'}
 resume(){}
 createBuffer(c,n,r){return {id:id++,n,r,getChannelData:()=>new Float32Array(n)}}
 createBufferSource(){return {...node(),playbackRate:{},start(){played.push(this.buffer)}}}
 createConvolver(){return node()}
 createDelay(){return node()}
 createGain(){return node()}
 createDynamicsCompressor(){return node()}
};
Beat.wake();
assert.equal(Beat.music,false);
for(const scene of [[0,true],[2,false],[3,false,true]]){
 Beat.scene(...scene);
 // With backing disabled no synthesizer or guide beat should be scheduled.
 Beat.step(0,0,0,[4,4,4,4,4],true);
}
assert.equal(played.length,0);
Beat.music=true;
assert.equal(Beat.music,true);
Beat.music=false;
Beat.scene(0,true);
function play(t,k){Beat.ctx.currentTime=t;Beat.hit(k)}
play(.2,'floor');play(.21,'floor');play(.8,'floor');
assert.equal(played.length,2);assert.notEqual(played[0].id,played[1].id);
assert(played.every(b=>b.n===groups.street[1]));
Beat.scene(3,false);
play(1,'catch');play(1.08,'floor');play(1.55,'floor');
assert.equal(played.length,4);assert.equal(played.at(-1).n,groups.wood[1]);
play(2,'rim');play(2.04,'rim');play(2.06,'swish');play(2.08,'swish');
assert.deepEqual(played.slice(-2).map(b=>b.n),[groups.rim[1],groups.net[1]]);
Beat.ctx.currentTime=2.55;Beat.hit('swish',true);
assert.equal(played.at(-1).n,groups.swish[1]);
Beat.mute(true);play(3,'floor');assert.equal(played.length,7);
console.log('Audio: PCM bank, timing at 20–120 fps, passes, makes, misses, replay, mute and overlapping hits OK');

assert.equal(ramps.length,2);
Beat.mute(false);Beat.scene(4,false);
Beat.bed(.35);Beat.cheer('wow');Beat.cheer('yes');
assert.equal(played.length,9);assert.equal(played.at(-1).r,16000);
Beat.scene(0,true);Beat.ctx.currentTime=5;Beat.cheer('wow');assert.equal(played.length,9);
