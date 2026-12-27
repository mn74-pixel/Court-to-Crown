// Every possible shot: does the simulated ball end the way the score says?
require('../ball.js');
const DIST = [2.9, 3.8, 4.8, 7.1, 7.6], ANG = [0, .5, -.5, .32, -.2], WIN = [10, 9, 8, 7, 6];
const vec = () => ({ set(...a) { this.a = a; return this; }, normalize() { return this; } });
let n = 0, bad = [], worst = 0, tally = {}, times = [];
for (let sp = 0; sp < 5; sp++) for (const side of [0, -1]) for (let b = 0; b <= 5; b++) for (const v of [null, ...Array.from({ length: 35 }, (_, i) => i - 17)]) {
  const a = ANG[sp], d = DIST[sp], f = [-Math.sin(a), -Math.cos(a)], r = [-f[1], f[0]];
  const p = [-f[0] * d + r[0] * side * 1.35 - f[0] * side * (sp>=3?.15:.5) * 1, -f[1] * d + r[1] * side * 1.35 - f[1] * side * (sp>=3?.15:.5)];
  const l = Math.hypot(...p); if ((l>6.75)!==(sp>=3)) throw Error('three-point line'); const F = [-p[0] / l, -p[1] / l], R = [-F[1], F[0]];
  const s = [p[0] + F[0] * .33 + R[0] * .1, 2.18, p[1] + F[1] * .33 + R[1] * .1];
  const win = WIN[sp] + b * .5, ok = v !== null && Math.abs(v) <= win, pf = ok && Math.abs(v) <= 3;
  const t = performance.now(), o = BallSim.fly({ s, f: F, h: 1.05 + d * .16, v, win: WIN[sp], ok, pf }); const ms = performance.now() - t; times.push(ms); worst = Math.max(worst, ms); n++;
  const id = JSON.stringify({ sp, side, b, v, ok, pf });
  if (!o.aim) bad.push('no aim ' + id); if ((o.through !== null) !== ok) bad.push('wrong end ' + id); if (pf && !o.clean) bad.push('not clean ' + id);
  if (ok && !pf && !o.ev.some(e => e.u <= o.through && e.kind !== 'floor')) bad.push('untouched ' + id);
  if (ok && o.through > 1.21) bad.push('late ' + id);
  const q = vec(); for (let u = .1; u < 2.4; u += .01) { o.at(u, q); if (q.a.some(x => !isFinite(x)) || q.a[1] < .12 || Math.abs(q.a[0]) > 9.5) { bad.push('place ' + id + q.a); break; } }
  if (ok) for (let u = o.through; u < 1.4; u += .003) { o.at(u, q); if (q.a[1] > 2.66 && q.a[1] < 3.0 && Math.hypot(q.a[0], q.a[2]) > .115) { bad.push('through the side of the net ' + id); break; } }
  if (!ok) for (let u = .95; u < 1.6; u += .005) { o.at(u, q); if (q.a[1] < 2.95 && q.a[1] > 2.63 && Math.abs(q.a[2] * F[0] - q.a[0] * F[1]) < .28) { bad.push('looks like a basket ' + id); break; } }
  const k = (pf ? 'perfect' : ok ? 'good' : v === null ? 'slow' : v < 0 ? 'early' : 'late') + ': ' + ([...new Set(o.ev.filter(e => e.u < 1.4 && e.kind !== 'floor').map(e => e.kind))].join('+') || 'no touch'); tally[k] = (tally[k] || 0) + 1;
}
console.log(n, 'shots, wrong:', bad.length, bad.slice(0, 12), 'slowest ms', worst.toFixed(1), 'median', times.sort((a, b) => a - b)[n >> 1].toFixed(2), '99%', times[n * .99 | 0].toFixed(1)); console.log(tally);

if(bad.length)process.exitCode=1;
