/* A 10 ms energy meter and impact detector shared by the worklet and tests.
   No stream samples leave the audio thread. Outputs are always silent. */
(function(host){
'use strict';
class Bounce {
 constructor(rate,send){
  this.send=send;
  this.frame=Math.round(rate*.01);
  this.hi=1-Math.exp(-2*Math.PI*62/rate);
  this.lo=1-Math.exp(-2*Math.PI*390/rate);
  this.n=this.clock=this.dc=this.low=this.band=this.energy=this.wide=0;
  this.reset();
 }
 reset(){
  this.floor=.0004;this.avg=.0004;this.last=-100;this.gap=0;this.run=0;this.peak=0;this.attack=0;
 }
 push(samples){
  for(let i=0;i<samples.length;i++){
   const x=samples[i];this.dc+=this.hi*(x-this.dc);
   const v=x-this.dc;this.low+=this.lo*(v-this.low);this.band+=this.lo*(this.low-this.band);
   this.energy+=this.band*this.band;this.wide+=v*v;
   if(++this.n===this.frame){
    this.measure(Math.sqrt(this.energy/this.n),Math.sqrt(this.wide/this.n));
    this.n=this.energy=this.wide=0;
   }
  }
 }
 measure(a,wide){
  const t=++this.clock;
  // First second is for room noise. Require an abrupt low-frequency attack,
  // then a second frame of resonance. Reject a lone click and the return echo.
  if(t<=100)this.floor+=.08*(a-this.floor);
  else this.floor+=(a<this.floor?.055:.003)*(Math.min(a,4*this.floor)-this.floor);
  const gate=Math.max(.0014,this.floor*3.4,this.avg*2.35);
  let count=0;
  if(this.attack){
   if(a>this.attack*.32&&a>wide*.19){
    const gap=t-this.last;
    if(gap>128||this.gap&&Math.max(gap/this.gap,this.gap/gap)>1.85)this.run=0;
    this.gap=this.run?gap:0;this.run++;this.last=t;
    count=this.run===3?3:this.run>3?1:0;
   }
   this.attack=0;
  }
  if(t>100&&t-this.last>=22&&a>gate&&a>wide*.24)this.attack=gate;
  this.avg+=.13*(a-this.avg);
  if(t-this.last>128)this.gap=this.run=0;
  this.peak=Math.max(this.peak,a);
  if(count||t%6===0){
   this.send({count,run:this.run,ready:t>100,meter:Math.min(1,this.peak/Math.max(.009,7*this.floor)),time:t*.01});
   this.peak=0;
  }
 }
}
if(typeof registerProcessor==='function'){
 class CourtMeter extends AudioWorkletProcessor{
  constructor(){super();this.detector=new Bounce(sampleRate,event=>this.port.postMessage(event))}
  process(inputs){const data=inputs[0]?.[0];if(data)this.detector.push(data);return true}
 }
 registerProcessor('court-meter',CourtMeter);
}else host.Bounce=Bounce;
})(globalThis);
