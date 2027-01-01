/* Ghost Court: ball physics. Plain maths, no three.js, so it also runs in Node for tests.
   The tap decides the score (see tally in index.html). This file finds a real flight that ends the same way:
   it aims short for an early tap and long for a late one, then lets the ball bounce off rim, board and floor.
   The same shot always gives the same flight. Metres, seconds, u = game time (0 release, 1 ball at the rim). */
(root => {
const BALL = .122, RIM_Y = 3.05, RING = .235, TUBE = .018, NET = .42;
const LIFT = .1, SEC = 1.2, END = 2.4;            // ball leaves the hand at u = LIFT; one u lasts SEC seconds
const DT = 1 / 600, KEEP = 5;                      // physics step; every KEEP-th step is stored
const GRIP = .5, HOLLOW = 2 / 3;                   // friction, and the inertia of a hollow ball
const BOXES = [
  { kind: 'board', c: [0, 3.43, -.4], h: [.915, .535, .025], e: .68 },
  { kind: 'rim', c: [0, 3.04, -.31], h: [.07, .03, .08], e: .5 }];
const WALLS = [[2, 1, -2.55], [2, -1, -13.5], [0, 1, -9.4], [0, -1, -9.4]];   // axis, inward side, side * place
/* a size 7 ball in still air: drag slows it by .021 v^2, backspin holds it up, and the spin itself fades slowly */
const DRAG = .0213, MAGNUS = .0052, FADE = Math.exp(-.12 * DT);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* one contact: n points from the obstacle to the ball, deep is how far the ball is inside it */
let face = null;                                  // the way the last contact pushed, for the look of a squeezed ball
const bounce = (b, nx, ny, nz, deep, e) => {
  face = [nx, ny, nz];
  const { p, v, w } = b; p[0] += nx * deep; p[1] += ny * deep; p[2] += nz * deep;
  const vn = v[0] * nx + v[1] * ny + v[2] * nz; if (vn >= 0) return 0;
  const jn = -(1 + (vn > -.35 ? 0 : e)) * vn;
  /* speed of the ball's skin at the contact point, without the part along n */
  const sx = v[0] - BALL * (w[1] * nz - w[2] * ny) - vn * nx, sy = v[1] - BALL * (w[2] * nx - w[0] * nz) - vn * ny, sz = v[2] - BALL * (w[0] * ny - w[1] * nx) - vn * nz;
  const s = Math.hypot(sx, sy, sz), jt = s > 1e-6 ? Math.min(GRIP * jn, s / (1 + 1 / HOLLOW)) / s : 0, tx = -sx * jt, ty = -sy * jt, tz = -sz * jt;
  v[0] += nx * jn + tx; v[1] += ny * jn + ty; v[2] += nz * jn + tz;
  const k = -1 / (HOLLOW * BALL); w[0] += k * (ny * tz - nz * ty); w[1] += k * (nz * tx - nx * tz); w[2] += k * (nx * ty - ny * tx);
  return -vn;
};

// A hard impact compresses the ball more. Small bounces die out instead of chattering.
const floorReturn=speed=>clamp(.801-.009*speed,.66,.79)*clamp(speed/.85,0,1);
const drift = ({ v, w }) => {
  const [x, y, z] = v, [a, b, c] = w, k = DRAG * Math.sqrt(x * x + y * y + z * z);
  v[0] += (MAGNUS * (b * z - c * y) - k * x) * DT; v[1] += (MAGNUS * (c * x - a * z) - k * y) * DT; v[2] += (MAGNUS * (a * y - b * x) - k * z) * DT;
  w[0] *= FADE; w[1] *= FADE; w[2] *= FADE;
};
const step = (b, g, hit) => {
  const { p, v, w } = b; if (b.air) drift(b); for (let i = 0; i < 3; i++) p[i] += v[i] * DT;
  p[1]-=.5*g*DT*DT;v[1]-=g*DT;
  let d = Math.hypot(p[0], p[2]);
  if (Math.abs(p[1] - RIM_Y) < .16 && d > 1e-6) {
    const x = p[0] - p[0] / d * RING, y = p[1] - RIM_Y, z = p[2] - p[2] / d * RING, l = Math.hypot(x, y, z), deep = BALL + TUBE - l;
    if (deep > 0 && l>1e-8) {
      // Compression costs more energy on a fast, head-on impact.
      const speed=Math.max(0,-(v[0]*x+v[1]*y+v[2]*z)/l);
      hit('rim',bounce(b,x/l,y/l,z/l,deep,clamp(.59-.014*speed,.46,.59)));
    } }
  for (const o of BOXES) {
    const x = p[0] - o.c[0], y = p[1] - o.c[1], z = p[2] - o.c[2], a = x - clamp(x, -o.h[0], o.h[0]), c = y - clamp(y, -o.h[1], o.h[1]), f = z - clamp(z, -o.h[2], o.h[2]), l = Math.hypot(a, c, f);
    if (l > 0 && l < BALL) hit(o.kind, bounce(b, a / l, c / l, f / l, BALL - l, o.e)); }
  if (p[1] < BALL) hit('floor', bounce(b, 0, 1, 0, BALL - p[1], floorReturn(-v[1])));
  for (const [ax, s, at] of WALLS) { const deep = BALL + at - s * p[ax]; if (deep > 0 && p[1] < 4) hit('wall', bounce(b, ax ? 0 : s, 0, ax ? s : 0, deep, .5)); }
  /* the net is a funnel: it slows the ball, stops its way sideways and lets it drop out at the bottom */
  d = Math.hypot(p[0], p[2]); const depth = (RIM_Y - p[1]) / NET;
  if (b.in && depth > 0 && depth < 1.15) {
    const flare=clamp(depth,0,1),room=.074-.048*flare;
    const load=clamp((d-room+.025)/.035,0,1);
    // Tension increases near the throat. No instantaneous position snap.
    const drag=Math.exp(-(10+14*load)*DT);
    v[0]*=drag;v[2]*=drag;v[1]*=Math.exp(-(2+3.1*flare+2.6*load)*DT);
    if(d>room){
      const x=p[0]/d,z=p[2]/d,out=v[0]*x+v[2]*z;
      const impulse=(3600*(d-room)+Math.max(out,0)*175)*DT;
      v[0]-=impulse*x;v[2]-=impulse*z;
    }
  }
  if (!b.in && b.y >= RIM_Y - .04 && p[1] < RIM_Y - .04 && d < RING - TUBE) b.in = true;
  b.y = p[1];
};

/* where a free ball is after T seconds; coarse midpoint steps are within a millimetre of the fine ones */
const glide = (s, v, w, g, T) => {
  const n = 24, h = T / n, m = MAGNUS * Math.exp(-.06 * T), [a, , c] = w; let [px, py, pz] = s, [x, y, z] = v;
  for (let i = 0; i < n; i++) {
    let k = DRAG * Math.sqrt(x * x + y * y + z * z);
    const X = x + (-m * c * y - k * x) * h / 2, Y = y + (m * (c * x - a * z) - k * y - g) * h / 2, Z = z + (m * a * y - k * z) * h / 2;
    k = DRAG * Math.sqrt(X * X + Y * Y + Z * Z); px += X * h; py += Y * h; pz += Z * h;
    x += (-m * c * Y - k * X) * h; y += (m * (c * X - a * Z) - k * Y - g) * h; z += (m * a * Y - k * Z) * h;
  }
  return [px, py, pz];
};

/* a shot from s towards the rim, landing `along` metres long (minus = short) and `side` metres to the right */
const throwAt = (o, along, side) => {
  const T = (1 - LIFT) * (o.seconds||SEC), g = 8 * o.h / (T * T), e = [o.f[0] * along - o.f[1] * side, RIM_Y, o.f[1] * along + o.f[0] * side];
  const spin=o.seconds?clamp(7.6+Math.hypot(o.s[0],o.s[2])*1.04,9,16):13;
  const v = [(e[0] - o.s[0]) / T, (e[1] - o.s[1]) / T + g * T / 2, (e[2] - o.s[2]) / T], w = [-o.f[1] * spin, 0, o.f[0] * spin];
  /* the air bends the arc, so the hand has to throw a little harder: correct the launch until it still meets the aim */
  const go = v.slice();
  for (let i = 0; i < 3; i++) { const at = glide(o.s, go, w, g, T); for (let j = 0; j < 3; j++) go[j] += (e[j] - at[j]) / T; }
  return { g, b: { p: [...o.s], v: go, w, in: false, y: o.s[1], air: true } };
};

/* does this aim end the way the score says? A perfect tap goes in clean, any other basket touches rim or board first,
   so what the player sees is what the points say. A miss must drop well to the side: from behind the shooter a ball
   falling just in front of the net looks like a basket */
const fits = (o, along, side, touch) => {
  const SEC=o.seconds||1.2;
  const { g, b } = throwAt(o, along, side); let touched = false, felt = false; const m = Math.round((.85 - LIFT) * SEC / DT), last = o.ok ? 1.24 * SEC : o.seconds ? 1.76 : END * SEC;
  /* nothing is in the way before u = .85: skip the contact checks, landing exactly where the full steps would */
  for (let i = 0; i < m; i++) { drift(b); b.p[0] += b.v[0] * DT; b.p[1] += b.v[1] * DT; b.p[2] += b.v[2] * DT; b.p[1] -= .5 * g * DT * DT; b.v[1] -= g * DT; } b.y = b.p[1];
  for(let t=LIFT*SEC+m*DT;t<last;t+=DT){
    step(b,g,(kind,speed)=>{
      if(kind!=='floor'){touched=true;if(speed>.7)felt=true}
    });
    if(b.in)return o.ok&&(o.pf?!touched:felt)&&t+DT<1.2*SEC;
    if(!o.ok&&b.p[1]<RIM_Y-.1&&Math.abs(b.p[2]*o.f[0]-b.p[0]*o.f[1])<.3)return false;
    if(b.p[1]<RIM_Y-NET-BALL&&t>SEC){
      // A driveway rep must include the first pavement bounce. Reject long
      // rattles here rather than speeding up or cutting the visible flight.
      if(o.floorBy){
        const vy=b.v[1],fall=(vy+Math.sqrt(vy*vy+2*g*(b.p[1]-BALL)))/g;
        if(t+2*DT+fall>=o.floorBy*SEC)return false;
      }
      return !o.ok&&(felt||!touch);
    }
  }
  // Reject unresolved rattles before the 3×3 rebound handoff.
  return !o.floorBy && !o.seconds && !o.ok && (felt || !touch);
};

/** o: {s:[x,y,z] release point, f:[x,z] direction to the rim, h arc height, v timing in 10 ms steps or null, win half window, ok, pf} */
const plan = o => {
  const v = o.v === null ? -17 : o.v, sg = v < 0 ? -1 : 1, far = clamp((Math.abs(v) - o.win) / (17 - o.win), 0, 1);
  const want = o.ok ? v * .012 : sg * (.19 + far * .36), lean = o.pf ? 0 : ((Math.abs(v) * 7 + 3) % 9 - 4) / 4 * .03, s = Math.abs(v) % 2 ? 1 : -1, sides = o.ok ? [lean, -lean, 0] : [.06, -.06, .12, -.12, .2, -.2, .32, -.32].map(k => k * s);
  let aim = null;
  /* a near miss should hit the iron; only a wild tap may fall short of everything */
  for (const touch of !o.ok && far < .7 ? [true, false] : [false]) for (let n = 0; n < (touch ? 30 : 60) && !aim; n++) for (const k of n ? [1, -1] : [1]) for (const side of sides) { const a = want + k * n * .01; if (!aim && (o.ok || a * sg > 0) && fits(o, a, side, touch)) aim = [a, side]; }
  return aim;
};

const fly = o => {
  const aim=plan(o);
  return integrate(o,aim,throwAt(o,...(aim||[0,0])),LIFT);
};
// An explicitly released ball uses the same collision, spin and cord model as a jump shot.
function release(s,v,w,time,seconds){
  const b={p:s.slice(),v:v.slice(),w:w.slice(),in:false,y:s[1]};
  const d=Math.hypot(s[0],s[2])||1;
  return integrate({seconds,f:[-s[0]/d,-s[2]/d]},null,{g:9.81,b},time/seconds);
}
function integrate(o,aim,{g,b},LIFT){
  const SEC=o.seconds||1.2;
  const n = Math.ceil((END - LIFT) * SEC / DT / KEEP) + 1, P = new Float32Array(n * 3), Q = new Float32Array(n * 4), ev = [], seen = {}; let q = [0, 0, 0, 1], through = null, i = 0;
  const now = () => LIFT + (i+1) * DT / SEC;
  for (let k = 0; k < n; k++) { P.set(b.p, k * 3); Q.set(q, k * 4);
    for (let m = 0; m < KEEP; m++, i++) {
      step(b, g, (kind, speed) => { const u = now(); if (speed > .5 && !(u - seen[kind] < .05)) { seen[kind] = u; ev.push({ u, kind, speed, n: face }); } });
      if (b.in && through === null) through = now();
      const [x, y, z] = b.w, l = Math.hypot(x, y, z), a = l * DT / 2; if (l > 1e-6) { const s = Math.sin(a) / l, X = x * s, Y = y * s, Z = z * s, W = Math.cos(a), [c, d, e, f] = q; q = [W * c + X * f + Y * e - Z * d, W * d + Y * f + Z * c - X * e, W * e + Z * f + X * d - Y * c, W * f - X * c - Y * d - Z * e]; const r = Math.hypot(...q); q = q.map(j => j / r); } } }
  const place = u => clamp((u - LIFT) * SEC / (DT * KEEP), 0, n - 1.001);
  return { entry:o.f, seconds:SEC, aim, ev, through, clean: !ev.some(e => e.kind !== 'floor' && e.kind !== 'wall'),
    squeeze(u, out) { return squeeze(ev, u, SEC, out); },
    /** writes the ball's centre into pos and, when given, its turn into quat */
    at(u, pos, quat) { const a = place(u), k = a | 0, r = a - k, m = (A, w, j) => A[k * w + j] + (A[(k + 1) * w + j] - A[k * w + j]) * r; pos.set(m(P, 3, 0), m(P, 3, 1), m(P, 3, 2)); if (quat) quat.set(m(Q, 4, 0), m(Q, 4, 1), m(Q, 4, 2), m(Q, 4, 3)).normalize(); return pos; } };
};
/* How flat the ball is right now, as a share of its radius, and along which way. It gives for 28 ms on contact,
   springs back past round and rings out. Purely for the eye: the path never depends on it. */
function squash(seconds,speed){
  if(!(seconds>=0)||seconds>.32)return 0;
  const most=Math.min(.2,speed*.026);
  return seconds<.028?most*Math.sin(Math.PI*seconds/.028):-most*.42*Math.exp(-(seconds-.028)*17)*Math.sin((seconds-.028)*82);
}
function squeeze(ev,u,SEC,out={}){
  let last=null;for(const e of ev)if(e.u<=u&&(!last||e.u>=last.u))last=e;
  out.n=last?.n;out.amount=last?.n?squash((u-last.u)*SEC,last.speed):0;return out;
}
// A two-handed pass between moving targets. The launch speed is implied by
// the distance and duration. Time is in seconds, positions in court metres.
function passAt(out,from,to,seconds,duration){
 const t=clamp(seconds,0,duration),q=t/duration;
 out.set(from.x+(to.x-from.x)*q,from.y+(to.y-from.y)*q+4.905*t*(duration-t),from.z+(to.z-from.z)*q);
 return out;
}
// Linearised drag at mean speed. The analytic solution meets the moving
// catch point exactly. Gravity remains 9.81 m/s², including on high lobs.
function airPass(out,from,to,seconds,duration){
 const t=clamp(seconds,0,duration),dx=to.x-from.x,dy=to.y-from.y,dz=to.z-from.z;
 const rate=DRAG*Math.hypot(dx,dy,dz,2.4525*duration*duration)/duration;
 if(rate<1e-5)return passAt(out,from,to,t,duration);
 const q=Math.expm1(-rate*t)/Math.expm1(-rate*duration);
 out.set(from.x+dx*q,from.y+dy*q+9.81*(duration*q-t)/rate,from.z+dz*q);
 return out;
}
// Use the same release, spin and contact path for the renderer and rebound logic.
function courtShot(x,z,f){
 const d=Math.hypot(x,z)||1,fx=-x/d,fz=-z/d;
 // Keep gravity constant. Vary hang time instead of gravity with distance.
 // 1/30 s aligns both the lift point and the search shortcut to physics ticks.
 const seconds=Math.round(clamp(1+d*.047,1.08,1.4)*30)/30;
 const h=9.81*((1-LIFT)*seconds)**2/8;
 const path=fly({s:[x+.33*fx-.1*fz,2.18,z+.33*fz+.1*fx],f:[fx,fz],h,seconds,
  v:(f.clean?Math.min(2,f.error||0):f.error??(f.ok?0:10))*f.dir,win:7,ok:f.ok,pf:f.clean});
 const end={set(x,y,z){this.x=x;this.y=y;this.z=z}};
 path.at(1.76/seconds,end);
 path.drop={x:end.x,y:end.y,z:end.z};
 return path;
}
// Two ballistic arcs meet at BALL above the floor. Solve the impact time
// from the restitution constraint, including different release/catch heights.
function bouncePass(from,to,duration){
 const a=from.y-BALL,b=to.y-BALL;
 let lo=0,hi=duration;
 for(let i=0;i<18;i++){
  const t=(lo+hi)/2,r=duration-t;
  const speed=a/t+4.905*t;
  if(floorReturn(speed)*speed>b/r+4.905*r)lo=t;else hi=t;
 }
 const impact=(lo+hi)/2;
 // Solve horizontal release speed for an exact catch after a friction impulse.
 const dx=to.x-from.x,dz=to.z-from.z,length=Math.hypot(dx,dz),r=duration-impact;
 const speed=a/impact+4.905*impact,cap=GRIP*(1+floorReturn(speed))*speed;
 const slip=.4*(1-.28),v=Math.min(length/(duration-slip*r),(length+cap*r)/duration);
 const loss=Math.min(slip*v,cap),spin=.28*v/BALL;
 const axis=length?[dz/length,0,-dx/length]:[1,0,0];
 return {impact,axis,angle(t){
  const u=clamp(t,0,duration);
  return spin*u+Math.max(0,u-impact)*loss/(HOLLOW*BALL);
 },at(out,t){
  const u=clamp(t,0,duration),dt=u-impact;
  const q=length?(v*u-loss*Math.max(0,dt))/length:0;
  const vy=dt<0?-a/impact-4.905*impact:b/(duration-impact)+4.905*(duration-impact);
  out.set(from.x+(to.x-from.x)*q,BALL+dt*(vy-4.905*dt),from.z+(to.z-from.z)*q);
  return out;
 }};
}
// Timed handle drill: hand controls the downward stroke, floor determines
// initial return speed. Ease into the following guided cycle at zero velocity.
function handleHeight(start,t){
 const a=clamp(start,0,1),u=clamp(t/.2,0,2);
 if(u<1)return a*(1-u*u);
 const q=u-1,v=2*a*floorReturn(2*.82*a/.2);
 return q*(v+q*(3-2*v+q*(v-2)));
}
root.BallSim = { handleHeight,squash,floorReturn,release,bouncePass,passAt,airPass,courtShot,fly, BALL, RIM_Y, RING, NET, LIFT, SEC, END };
})(typeof window === 'undefined' ? globalThis : window);
