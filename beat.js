/* Court to Crown: the track. Five layers, each opened by the two shots from one spot.
   level 0 = silent, 1-2 = basic part, 3-4 = full part. 100 BPM, 16 steps a bar. */
window.Beat = (() => {
let ac, out, rec, nz, echo, backing, duck, on = true;
// The old 3×3 preference cannot opt a player into music across all modes.
const musicKey='ghostcourt.musicAll';
let useMusic=false, sceneLevel=.72;
try{useMusic=localStorage.getItem(musicKey)==='on'}catch{}
let bed=null,floor='street', mix=useMusic?sceneLevel:0, bank, lastCrowd=-Infinity;
const last={},takes={};
let hall=0,roomBus=null,practice=false,previousFan='';
const fans={};
function recording(key){
 if(fans[key])return fans[key];
 const encoded=window.CourtFans?.[key];if(!encoded)return;
 const data=atob(encoded),b=ac.createBuffer(1,data.length/2,16000),x=b.getChannelData(0);
 for(let i=0;i<x.length;i++)x[i]=((data.charCodeAt(2*i)|data.charCodeAt(2*i+1)<<8)<<16>>16)/32768;
 return fans[key]=b;
}
// One shared stereo room response. Reflections arrive before a diffuse, dark tail.
function room(){
 if(!hall||!ac.createConvolver)return;
 if(roomBus)return roomBus;
 const rate=ac.sampleRate,len=Math.ceil(rate*1.52),ir=ac.createBuffer(2,len,rate);
 let seed=317;
 for(let c=0;c<2;c++){
  const x=ir.getChannelData(c);let smooth=0;
  for(let i=Math.floor(.042*rate);i<len;i++){
   seed=(Math.imul(seed,1664525)+1013904223)>>>0;
   smooth+=.38*(seed/2147483648-1-smooth);
   x[i]=smooth*.07*Math.sqrt(48000/rate)*Math.exp(-4.9*(i/rate-.042));
  }
  for(const [ms,v] of [[22,.36],[41,.26],[67,.17],[95,.11]])x[Math.round((ms+c*3)*rate/1000)]+=v;
 }
 const cv=ac.createConvolver();cv.normalize=false;cv.buffer=ir;
 const wet=ac.createGain();wet.gain.value=.28+.075*hall;cv.connect(wet).connect(out);
 roomBus={cv,wet};return roomBus;
}
function space(stage,training=false){
 practice=!!training;hall=training?0:Math.min(4,Math.max(0,Number(stage)||0));
 floor=hall?'wood':'street';
 if(roomBus)roomBus.wet.gain.setTargetAtTime(hall?.28+.075*hall:0,ac.currentTime,.018);
 if(bed&&practice)bed.gain.setTargetAtTime(0,ac.currentTime,.05);
}

// Unpack once on the first gesture. The browser resamples at playback and
// every voice reads from an immutable, mono AudioBuffer.
function loadBank(){
  if(bank||!window.CourtAudio)return;
  const {rate,groups,pcm}=window.CourtAudio,bytes=atob(pcm);
  let i=0;
  bank={};
  for(const [name,[count,length]] of Object.entries(groups)){
    bank[name]=Array.from({length:count},()=>{
      const b=ac.createBuffer(1,length,rate),x=b.getChannelData(0);
      for(let j=0;j<length;j++,i+=2){
        const word=bytes.charCodeAt(i)+256*bytes.charCodeAt(i+1);
        x[j]=(word>=32768?word-65536:word)/32768;
      }
      return b;
    });
  }
}
function musicLevel(v){
  mix=v;
  if(ac)backing.gain.setTargetAtTime(v,ac.currentTime,.025);
}
const STEP = 150, f = m => 440 * Math.pow(2, (m - 69) / 12);
const wake = () => { try { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); const c = ac.createDynamicsCompressor(); c.threshold.value = -10; c.knee.value = 9; c.attack.value = .002; c.release.value = .14; c.ratio.value = 5; out = ac.createGain(); out.gain.value = on ? .55 : 0; out.connect(c); backing=ac.createGain(); backing.gain.value=mix; duck=ac.createGain(); backing.connect(duck).connect(out); c.connect(ac.destination); rec = c; const n = ac.sampleRate, b = nz = ac.createBuffer(1, n, n), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; echo = ac.createDelay(1); echo.delayTime.value = .45; const g = ac.createGain(), w = ac.createGain(); g.gain.value = .32; w.gain.value = .4; echo.connect(g).connect(echo); echo.connect(w).connect(backing); } ac.resume(); loadBank(); } catch (e) {} };
const osc = (at, type, a, b, slide, dur, vol, cut, send, det = 0) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.detune.value = det; o.frequency.setValueAtTime(a, at); if (b !== a) o.frequency.exponentialRampToValueAtTime(b, at + slide); g.gain.setValueAtTime(.0001, at); g.gain.linearRampToValueAtTime(vol, at + .006); g.gain.exponentialRampToValueAtTime(.001, at + dur); let n = o; if (cut) { const l = ac.createBiquadFilter(); l.type = 'lowpass'; l.frequency.setValueAtTime(cut, at); l.frequency.exponentialRampToValueAtTime(Math.max(120, cut * .3), at + dur); l.Q.value = 3; o.connect(l); n = l; } n.connect(g); g.connect(backing); if (send) g.connect(echo); o.start(at); o.stop(at + dur + .02); };
const hiss = (at, dur, vol, type, hz, q = 1, bus = backing) => { const s = ac.createBufferSource(), l = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = nz; l.type = type; l.frequency.value = hz; l.Q.value = q; g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(.001, at + dur); s.connect(l).connect(g).connect(bus); s.start(at, Math.random() * .5); s.stop(at + dur + .02); };
const kick = (t, v = .9) => { osc(t, 'sine', 160, 44, .09, .32, v); hiss(t, .012, v * .3, 'highpass', 3000); }, snare = (t, v = .5) => { hiss(t, .17, v, 'bandpass', 1900, .7); osc(t, 'triangle', 210, 160, .05, .1, v * .5); }, clap = (t, v = .45) => { for (const d of [0, .012, .026]) hiss(t + d, d > .02 ? .16 : .02, v, 'bandpass', 1300, 1.2); }, hat = (t, v = .16, d = .035) => hiss(t, d, v, 'highpass', 8500), rim = (t, v = .25) => { osc(t, 'square', 1700, 1100, .02, .035, v * .4); hiss(t, .03, v, 'bandpass', 2600, 3); }, cow = (t, v = .1) => { osc(t, 'square', 560, 560, 0, .12, v, 2400); osc(t, 'square', 845, 845, 0, .12, v, 2400); };
const chord = (t, notes, dur, vol, type, cut, send) => notes.forEach((n, i) => { osc(t, type, f(n), f(n), 0, dur, vol, cut, send, -7); osc(t, type, f(n), f(n), 0, dur, vol, cut, false, 7); });
const has = (s, i) => s[i] === 'x', CH = [[57, 60, 64, 67], [53, 57, 60, 64], [48, 55, 60, 64], [55, 59, 62, 65]], ROOT = [33, 29, 36, 31];
const LEAD = [[76, 0, 0, 72, 0, 0, 74, 0, 76, 0, 79, 0, 76, 0, 0, 0], [77, 0, 0, 76, 0, 0, 72, 0, 69, 0, 72, 0, 0, 0, 0, 0], [76, 0, 0, 79, 0, 0, 76, 0, 74, 0, 72, 0, 0, 0, 0, 0], [74, 0, 0, 71, 0, 0, 74, 0, 77, 0, 76, 0, 74, 0, 0, 0]];
const KIT = {
0: (n, t, L, c, r, i, s) => { // trap
  if (L[0]) { if (has(L[0] > 2 ? 'x-----x---x--x--' : 'x---------x-----', i)) kick(t); if (i === 8) clap(t, .55); }
  if (L[1]) { if (i % 2 === 0) hat(t); if (L[1] > 2 && (i === 7 || i === 14 || i === 15)) { hat(t, .13); hat(t + .05, .12); hat(t + .1, .12); } if (i === 4) rim(t, .2); }
  if (L[2]) { if (has(L[2] > 2 ? 'x-----x---x-----' : 'x---------x-----', i)) osc(t, 'sine', f(r + (i === 10 ? 12 : 0)) * 1.02, f(r), .12, .75, .62), osc(t, 'sawtooth', f(r + 12), f(r + 12), 0, .3, .07, 500); }
  if (L[3]) { if (i === 0) chord(t, c, 2.2, .035, 'sawtooth', 1500, true); if (L[3] > 2 && (i === 6 || i === 12)) chord(t, c.map(k => k + 12), .25, .03, 'triangle', 0, true); }
  if (L[4] && s && (L[4] > 2 || i < 8)) osc(t, 'triangle', f(s + 12), f(s + 12), 0, .42, .17, 0, true), osc(t, 'sine', f(s + 24), f(s + 24), 0, .2, .05); },
1: (n, t, L, c, r, i, s) => { // reggaeton
  if (L[0]) { if (i % 4 === 0) kick(t, .85); if (has('---x--x----x--x-', i)) snare(t, .42); }
  if (L[1]) { if (L[1] > 2 ? i % 2 === 0 : i % 4 === 2) hat(t, .15, i % 4 === 2 ? .08 : .03); if (L[1] > 2 && has('---x--x----x--x-', i)) rim(t, .22); if (i === 15) hat(t, .1); }
  if (L[2] && has(L[2] > 2 ? 'x--x--x-x--x--x-' : 'x-----x-x-----x-', i)) osc(t, 'sine', f(r + 12), f(r + 12), 0, .26, .5), osc(t, 'square', f(r + 12), f(r + 12), 0, .2, .07, 700);
  if (L[3] && has(L[3] > 2 ? '--x--xx---x--xx-' : '---x--x----x--x-', i)) chord(t, c.map(k => k + 12), .16, .045, 'square', 2200, i > 8);
  if (L[4] && s && (L[4] > 2 || i < 8)) osc(t, 'sawtooth', f(s), f(s), 0, .3, .1, 3200, true), osc(t, 'sine', f(s + 12), f(s + 12), 0, .3, .12); },
2: (n, t, L, c, r, i, s) => { // funk
  if (L[0]) { if (has(L[0] > 2 ? 'x--x--x---x--x--' : 'x-------x-x-----', i)) kick(t, .85); if (i % 8 === 4) snare(t, .55); }
  if (L[1]) { if (L[1] > 2 || i % 2 === 0) hat(t, i % 4 === 2 ? .17 : .1, i === 14 ? .16 : .03); if (L[1] > 2 && has('x--x--x-x--x----', i)) cow(t, .05); if (L[1] > 2 && has('-------x-x------', i)) snare(t, .12); }
  if (L[2]) { const b = L[2] > 2 ? [0, , 12, , , 0, , 10, 12, , 0, , , 7, 10, 12] : [0, , , 12, , , 10, , 0, , , , 7, , , ]; if (b[i] !== undefined) osc(t, 'sawtooth', f(r + 12 + b[i]), f(r + 12 + b[i]), 0, .19, .3, b[i] > 9 ? 2200 : 1100), osc(t, 'sine', f(r + 12 + b[i]), f(r + 12 + b[i]), 0, .2, .3); }
  if (L[3] && has(L[3] > 2 ? '--x--x-x--x--x--' : '------x-------x-', i)) chord(t, c.map(k => k + 12), .11, .05, 'sawtooth', 3600);
  if (L[4] && s && (L[4] > 2 || i < 8)) for (const d of [-8, 8]) osc(t, 'sawtooth', f(s) * .985, f(s), .04, .24, .1, 3800, true, d); },
3: (n, t, L, c, r, i, s) => { // lo-fi: late hats, a soft kit, chords through a warm filter
  const late = i % 4 === 2 ? .022 : i % 2 ? .034 : 0;
  if (L[0]) { if (has('x------x--x-----', i)) { osc(t, 'sine', 118, 46, .07, .26, .62); } if (i % 8 === 4) { hiss(t, .15, .2, 'bandpass', 1500, .8); osc(t, 'triangle', 190, 150, .05, .09, .12); } }
  if (L[1] && i % 2 === 0) hiss(t + late, .035, i % 4 ? .07 : .045, 'highpass', 6800);
  if (L[1] && n % 5 === 0) hiss(t + .04, .012, .02, 'bandpass', 2600, 5);
  if (L[2] && has('x-----x---x-----', i)) osc(t, 'sine', f(r + 12 + (i === 10 ? 7 : 0)), f(r + 12), .05, .5, .36);
  if (L[3] && (i === 0 || i === 7)) chord(t, [...c, c[1] + 12], i ? .7 : 1.5, .034, 'triangle', 1050, true);
  if (L[4] && s && i % 3 === 0) osc(t + late, 'sine', f(s + 12), f(s + 12), 0, .5, .09, 0, true); },
4: (n, t, L, c, r, i, s) => { // house: four on the floor
  if (L[0]) { if (i % 4 === 0) kick(t, .88); if (i % 8 === 4) clap(t, .4); }
  if (L[1]) { if (i % 4 === 2) hat(t, .2, .09); if (L[1] > 2 && i % 2) hat(t, .06); if (has('-----x-----x--x-', i)) rim(t, .16); }
  if (L[2] && i % 4) osc(t, 'sawtooth', f(r + 12 + (i % 4 === 3 ? 12 : 0)), f(r + 12), .02, .13, .2, 620);
  if (L[3] && has('x--x--x---x--x--', i)) chord(t, c.map(k => k + 12), .14, .038, 'sawtooth', 2700, i === 6);
  if (L[4] && s && (n >> 6) % 2) osc(t, 'square', f(s), f(s), 0, .16, .06, 2300, true); },
5: (n, t, L, c, r, i, s) => { // drill: sliding low end, broken hats
  const two = (n >> 4) & 1;
  if (L[0]) { if (has(two ? '---x--x-----x---' : 'x-----x---x-----', i)) kick(t, .8); if (i === 8 || (two && i === 14)) snare(t, i === 8 ? .55 : .28); }
  if (L[1]) { if (has('x--x--x-x--x--x-', i)) hat(t, .14); if (i === 11 || (two && i === 5)) for (const d of [.035, .07]) hat(t + d, .1); if (i === 4) rim(t, .16); }
  if (L[2] && has(two ? 'x---------x--x--' : 'x-----x-------x-', i)) osc(t, 'sine', f(r + (i > 9 ? 12 : 0)), f(r + (i > 9 ? 5 : 0)), .2, .62, .62), osc(t, 'sawtooth', f(r + 12), f(r + 5), .2, .28, .05, 430);
  if (L[3] && (i === 0 || i === 10)) chord(t, c.slice(0, 3).map(k => k + 12), i ? .5 : 1.6, .022, 'sawtooth', 1250, true);
  if (L[4] && s) osc(t, 'triangle', f(s + 12), f(s + 12), 0, .3, .1, 0, true); } };
return {
  STEP, wake, get ctx() { return ac; }, get ready() { return !!ac && ac.state === 'running'; },
  mute(m) { on = !m; if (ac) out.gain.setTargetAtTime(on ? .55 : 0, ac.currentTime, .02); },
  /** step n of the track, dt seconds from now */
  step(n, dt, vibe, L, guide) { if (!this.ready || !on || !mix || dt < -.06) return; const t = ac.currentTime + Math.max(0, dt - (guide ? ac.outputLatency || 0 : 0)) + .003, bar = (n >> 4) & 3, i = n & 15; if (guide) { if (i % 8 === 0) { L[0] || kick(t, .6); rim(t, .12); } else if (i % 4 === 0) hat(t, .1); } KIT[vibe](n, t, L, CH[bar], ROOT[bar], i, LEAD[bar][i]); },
  /** a song from the device goes through the same volume, mute and ducking as the built-in tracks */
  song(el){if(ac)try{const g=ac.createGain();g.gain.value=1.3;ac.createMediaElementSource(el).connect(g).connect(backing)}catch{}},
  get music(){return useMusic},
  set music(value){
    useMusic=!!value;
    musicLevel(useMusic?sceneLevel:0);
    try{localStorage.setItem(musicKey,useMusic?'on':'off')}catch{}
  },
  space,
  scene(stage,training=false,classic=false){
    space(stage,training);
    sceneLevel=classic?.72:training?.14:.24;
    musicLevel(useMusic?sceneLevel:0);
  },
  // Cursor belongs to a single shot, never to a cached/replayed trajectory.
  contacts(shot,path,u){
    while(shot.ev<path.ev.length&&path.ev[shot.ev].u<=u){
      const e=path.ev[shot.ev++];
      if(u-e.u>.13||e.speed<.8)continue;
      const level=e.kind==='floor' ? (path.through!==null ? .64 : .79) : 1;
      this.hit(e.kind,false,level*Math.min(1,.17+e.speed/8));
    }
  },
  hit(kind,clean=false,vol=1){
    if(!this.ready||!on)return;
    const t=ac.currentTime+.002;
    // The net after a rim or board hit is softer than a clean make.
    const name=kind==='floor'?floor:kind==='wall'?'board':
      kind==='swish'&&!clean?'net':kind;
    const clips=bank?.[name];
    if(!clips)return;
    // Merge rapid contacts of the same kind. A rim touch can still be
    // followed immediately by the net. No score stingers or menu dribbles.
    const gap=kind==='floor'?.145:kind==='swish'?.32:.095;
    if(t-last[kind]<gap||(kind==='floor'&&t-last.catch<.16))return;
    last[kind]=t;
    const count=clips.length,previous=takes[name]??-1;
    const index=count===1?0:(previous+1+Math.floor(Math.random()*(count-1)))%count;
    takes[name]=index;
    const s=ac.createBufferSource(),gain=ac.createGain();
    s.buffer=clips[index];
    const force=Math.min(1,Math.max(0,vol));
    s.playbackRate.value=.984+Math.random()*.032+(kind==='floor'?(force-.6)*.07:0);
    const level=kind==='swish'?(clean?1.04:.87):kind==='wall'?.24:kind==='catch'?.54:kind==='rim'?.83:.92;
    gain.gain.value=level*force;
    s.connect(gain).connect(out);
    if(kind==='floor'&&!hall){
      gain.gain.setValueAtTime(level*force,t+.075);
      gain.gain.exponentialRampToValueAtTime(.0001,t+.245);
    }else if(hall&&['floor','board','rim','catch'].includes(kind)){
      const bus=room();if(bus)gain.connect(bus.cv);
    }
    s.start(t);
    if(kind==='swish'||kind==='rim'||kind==='board'){
      const d=duck.gain;
      d.cancelScheduledValues(t);d.setTargetAtTime(kind==='swish'?.43:.69,t,.012);
      d.setTargetAtTime(1,t+(kind==='swish'?.17:.09),.126);
    }
  },
  crowd(stage,hot) {
    if(stage>=2&&(hot||stage>=4)&&ac&&ac.currentTime-lastCrowd>=4)this.cheer(hot?'wow':'yes',hot?.84:.52);
  },
  bed(level){
    if(!this.ready)return;
    const t=ac.currentTime,v=on&&!practice?Math.min(1,Math.max(0,level)):0;
    if(!bed){
      if(!v)return;
      const b=recording('room');if(!b)return;
      const s=ac.createBufferSource(),g=ac.createGain();s.buffer=b;s.loop=true;g.gain.value=0;
      s.connect(g).connect(out);s.start();bed=g;
    }
    bed.gain.setTargetAtTime(v*(.13+.053*hall),t,v?.32:.08);
  },
  cheer(joy,force=1){
    if(!this.ready||!on||practice||ac.currentTime-lastCrowd<.82)return;
    const key=joy==='no'?'murmur':joy==='wow'?'roar':previousFan==='clap'?'rise':'clap';
    const b=recording(key);if(!b)return;
    lastCrowd=ac.currentTime;previousFan=key;
    const t=lastCrowd+.11+Math.random()*.09,s=ac.createBufferSource(),g=ac.createGain();
    s.buffer=b;s.playbackRate.value=.965+Math.random()*.07;
    const volume=(.22+.108*hall)*(.37+.63*Math.min(1,force));
    g.gain.setValueAtTime(volume,t);
    g.gain.setTargetAtTime(0,t+.65+force*1.25,.4);
    s.connect(g).connect(out);s.start(t);
  },
  heart(v=1){if(!this.ready||!on)return;const t=ac.currentTime+.01;for(const [d,f0,g] of [[0,62,.5],[.17,50,.34]]){const o=ac.createOscillator(),a=ac.createGain();o.frequency.setValueAtTime(f0,t+d);o.frequency.exponentialRampToValueAtTime(34,t+d+.13);a.gain.setValueAtTime(.0001,t+d);a.gain.linearRampToValueAtTime(g*v,t+d+.014);a.gain.exponentialRampToValueAtTime(.001,t+d+.2);o.connect(a).connect(out);o.start(t+d);o.stop(t+d+.24)}},
  /** short effects: rise (takeover), whoosh (replay), squeak (shoe), horn (end) */
  fx(name,v=1){
    if(!this.ready||!on)return;const t=ac.currentTime+.01;
    const tone=(type,a,b,dur,vol,at=t)=>{const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(a,at);o.frequency.exponentialRampToValueAtTime(b,at+dur);g.gain.setValueAtTime(.0001,at);g.gain.linearRampToValueAtTime(vol*v,at+.02);g.gain.exponentialRampToValueAtTime(.001,at+dur);o.connect(g).connect(out);o.start(at);o.stop(at+dur+.03)};
    if(name==='rise'){tone('sawtooth',70,280,.7,.12);tone('sine',55,42,1,.5,t+.55);hiss(t,.75,.09,'highpass',2400,1,out);hiss(t+.55,.6,.16,'lowpass',700,1,out)}
    else if(name==='whoosh')hiss(t,.34,.13,'bandpass',900,.8,out);
    else if(name==='squeak'){tone('triangle',1500+Math.random()*500,2300,.07,.045);tone('triangle',2100,1500,.05,.03,t+.06)}
    else if(name==='ding')tone('sine',1320,1300,.35,.14),tone('sine',1980,1960,.3,.07);
    else if(name==='horn')for(const f0 of [233,277,349])tone('sawtooth',f0,f0*.995,1.1,.07);
  },
  tap() { const d = ac.createMediaStreamDestination(); rec.connect(d); return { stream: d.stream, end() { try { rec.disconnect(d); } catch (e) {} } }; }
};
})();
