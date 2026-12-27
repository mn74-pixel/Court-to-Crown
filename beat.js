/* Ghost Court: the track. Five layers, each opened by the two shots from one spot.
   level 0 = silent, 1-2 = basic part, 3-4 = full part. 100 BPM, 16 steps a bar. */
window.Beat = (() => {
let ac, out, rec, nz, echo, on = true;
const STEP = 150, f = m => 440 * Math.pow(2, (m - 69) / 12);
const wake = () => { try { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); const c = ac.createDynamicsCompressor(); c.threshold.value = -14; c.ratio.value = 5; out = ac.createGain(); out.gain.value = on ? .55 : 0; out.connect(c); c.connect(ac.destination); rec = c; const n = ac.sampleRate, b = nz = ac.createBuffer(1, n, n), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; echo = ac.createDelay(1); echo.delayTime.value = .45; const g = ac.createGain(), w = ac.createGain(); g.gain.value = .32; w.gain.value = .4; echo.connect(g).connect(echo); echo.connect(w).connect(out); } ac.resume(); } catch (e) {} };
const osc = (at, type, a, b, slide, dur, vol, cut, send, det = 0) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.detune.value = det; o.frequency.setValueAtTime(a, at); if (b !== a) o.frequency.exponentialRampToValueAtTime(b, at + slide); g.gain.setValueAtTime(.0001, at); g.gain.linearRampToValueAtTime(vol, at + .006); g.gain.exponentialRampToValueAtTime(.001, at + dur); let n = o; if (cut) { const l = ac.createBiquadFilter(); l.type = 'lowpass'; l.frequency.setValueAtTime(cut, at); l.frequency.exponentialRampToValueAtTime(Math.max(120, cut * .3), at + dur); l.Q.value = 3; o.connect(l); n = l; } n.connect(g); g.connect(out); if (send) g.connect(echo); o.start(at); o.stop(at + dur + .02); };
const hiss = (at, dur, vol, type, hz, q = 1) => { const s = ac.createBufferSource(), l = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = nz; l.type = type; l.frequency.value = hz; l.Q.value = q; g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(.001, at + dur); s.connect(l).connect(g).connect(out); s.start(at, Math.random() * .5); s.stop(at + dur + .02); };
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
  if (L[4] && s && (L[4] > 2 || i < 8)) for (const d of [-8, 8]) osc(t, 'sawtooth', f(s) * .985, f(s), .04, .24, .1, 3800, true, d); } };
return {
  STEP, wake, get ctx() { return ac; }, get ready() { return !!ac && ac.state === 'running'; },
  mute(m) { on = !m; if (ac) out.gain.setTargetAtTime(on ? .55 : 0, ac.currentTime, .02); },
  /** step n of the track, dt seconds from now */
  step(n, dt, vibe, L, guide) { if (!this.ready || dt < -.06) return; const t = ac.currentTime + Math.max(0, dt - (guide ? ac.outputLatency || 0 : 0)) + .003, bar = (n >> 4) & 3, i = n & 15; if (guide) { if (i % 8 === 0) { L[0] || kick(t, .6); rim(t, .12); } else if (i % 4 === 0) hat(t, .1); } KIT[vibe](n, t, L, CH[bar], ROOT[bar], i, LEAD[bar][i]); },
  /** kind of touch; lvl 1 adds the chord, vol 0..1 is how hard the ball hit */
  hit(kind, lvl, vol = 1) { if (!this.ready) return; const t = ac.currentTime + .003; if (kind === 'swish') { hiss(t, .3, .5, 'bandpass', 3400, .8); osc(t, 'sine', 90, 45, .12, .3, .6); if (lvl) chord(t, [69, 72, 76, 81], .5, .035, 'sawtooth', 5000, true); } if (kind === 'rim') { osc(t, 'square', 410, 380, .05, .12, .12 * vol, 1800); osc(t, 'triangle', 233, 215, .1, .28, .25 * vol); } if (kind === 'board') { osc(t, 'sine', 150, 95, .06, .16, .5 * vol); hiss(t, .05, .25 * vol, 'bandpass', 700, 1.5); } if (kind === 'floor') { osc(t, 'sine', 118, 62, .05, .13, .55 * vol); hiss(t, .025, .16 * vol, 'bandpass', 420, 1); } if (kind === 'wall') hiss(t, .06, .2 * vol, 'highpass', 2600); if (kind === 'miss') hiss(t, .22, .12, 'bandpass', 600, .7); if (kind === 'go') hiss(t, .16, .22, 'bandpass', 900, .6); },
  crowd(stage,hot) {
   if(!this.ready||stage<2||!on)return;
   const at=ac.currentTime+.04,g=(stage-1)*(hot?1.45:1);
   for(let j=0;j<4;j++)hiss(at+j*.055,.65+.12*stage,.021*g,'bandpass',540+j*240,2.4);
   for(let j=0;j<stage*3;j++)clap(at+.08+(j*73%23)*.024,.016*g);
   if(hot&&stage===4)chord(at,[57,64,69,72,76],1,.019,'triangle',1600,true);
  },
  tap() { const d = ac.createMediaStreamDestination(); rec.connect(d); return { stream: d.stream, end() { try { rec.disconnect(d); } catch (e) {} } }; }
};
})();
