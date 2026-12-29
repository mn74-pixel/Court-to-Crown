/* Ghost Court: the 3D street court, the players and the cameras. Needs three.min.js and ball.js. */
window.World = (() => {
const T = THREE, V = (x, y, z) => new T.Vector3(x, y, z), UP = V(0, 1, 0), lerp = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = k => k * k * (3 - 2 * k);
const SKIN = ['#f6cdb0', '#e2a67c', '#c4875a', '#9a5f38', '#6d4128', '#43281b'], HAIR = ['#17120f', '#43271a', '#8d5429', '#dcb25a', '#c9365c'], JERSEY = ['#ff3d14', '#2446e8', '#f2b417', '#f2efe9', '#1a1a1d', '#d42a78'];
const RIM = V(0, 3.05, 0), DIST = [2.9, 3.8, 4.8, 7.1, 7.6], ANG = [0, .5, -.5, .32, -.2];
let outfit=null,boardLight;
function gearGeometry(n){
 const [coords,index]=GearMesh[n],g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(coords.map(x=>x/10000),3));
 g.setIndex(index);g.computeVertexNormals();return g;
}
function dress(player){
 if(!player||!outfit)return;
 const [,,,watch,chain,label]=outfit.gear;
 for(const [k,id] of [[0,watch],[1,chain]]){
  const key=k?'chain':'watch';
  if(!player[key]&&id>=0){
   const o=player[key]=mesh(gearGeometry(k),new T.MeshPhongMaterial({shininess:62,specular:0xaaaaaa}),k?player.torso:player.g,false);
   if(!k){
    const face=mesh(new T.CylinderGeometry(.019,.019,.004,16),new T.MeshBasicMaterial({color:0x102032}),o,false);
    face.rotation.x=Math.PI/2;face.position.z=.051;
   }
  }
  if(player[key]){
   player[key].visible=id>=0;
   if(id>=0)player[key].material.color.set(District.items[id][3]);
  }
 }
 if(player.label!==label){
  player.label=label;
  const m=player.shirt.material;
  m.map.dispose();m.map=jersey(player.kit,false,District.items[label]?.[0]);m.map.wrapS=T.RepeatWrapping;m.map.offset.x=.5;
 }
}
let kicks=null,customBall=null,customID=0;
let arena, lens, future, court, dusk, view=[], viewKey='', era=false, gl, scene, cam, sun, W = 1, H = 1, me, ghost, ball, gball, trail = [], net, crowd, tubes = [], woof = [], cones = [], city, sparks, flash, hoop, skins;
const canvas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };
const tex = (w, h, f) => { const t = new T.CanvasTexture(canvas(w, h, f)); t.anisotropy = 8; return t; };
let ramp; const toon = (color, map) => new T.MeshToonMaterial({ color, map: map || null, gradientMap: ramp });
const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(77);
/* ink outline: the same shape again, pushed out a fixed width on screen */
const inkMat = new T.ShaderMaterial({ side: T.BackSide, vertexShader: 'void main(){vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);vec3 n=normalize(normalMatrix*normal);p.xy+=normalize(n.xy+1e-5)*.0031*p.w*clamp(3./p.w,.5,1.);gl_Position=p;}', fragmentShader: 'void main(){gl_FragColor=vec4(.055,.045,.05,1.);}' });
const ghostMat = new T.ShaderMaterial({ transparent: true, blending: T.AdditiveBlending, uniforms: { t: { value: 0 } }, vertexShader: 'varying vec3 n,v;varying float y;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-p.xyz);y=(modelMatrix*vec4(position,1.)).y;gl_Position=projectionMatrix*p;}', fragmentShader: 'uniform float t;varying vec3 n,v;varying float y;void main(){float f=pow(1.-abs(dot(n,v)),1.6);float s=.75+.25*step(.5,fract(y*28.-t*2.));gl_FragColor=vec4(vec3(.55,.9,1.)*(f*1.25+.13)*s,1.);}' });
const mesh = (g, m, parent, ink = true) => { if(m.vertexColors&&!g.attributes.color)g.setAttribute('color',new T.BufferAttribute(new Float32Array(g.attributes.position.count*3).fill(1),3));
 const o = new T.Mesh(g, m); o.layers.enable(1);if (m !== ghostMat) { o.castShadow = true; if (ink) o.add(new T.Mesh(g, inkMat)); } parent && parent.add(o); return o; };
/* a limb is a unit cylinder stretched between two joints */
const cyl = {}; const limbGeo = (a, b) => cyl[a + '_' + b] ||= new T.CylinderGeometry(a, b, 1, 14, 1);
const sph = {}; const ballGeo = r => sph[r] ||= new T.SphereGeometry(r, 20, 14);
const d0 = V(0, 0, 0);
const span = (o, a, b) => { d0.subVectors(a, b); const l = d0.length() || .001; o.position.addVectors(a, b).multiplyScalar(.5); o.quaternion.setFromUnitVectors(UP, d0.divideScalar(l)); o.scale.set(1, l, 1); };
const knee = (a, b, l1, l2, pole) => { const d = V().subVectors(b, a); let L = d.length(); d.normalize(); if (L > l1 + l2 - .002) { L = l1 + l2 - .002; b.copy(a).addScaledVector(d, L); } const k = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - k * k)), p = pole.clone().addScaledVector(d, -pole.dot(d)).normalize(); return V().copy(a).addScaledVector(d, k).addScaledVector(p, h); };
const shoe = [Athlete.trainer(false),Athlete.trainer(true),CourtCraft.laces()];
const tank=Anatomy.garment(Athlete.torso(),false),trunks=Anatomy.garment(Athlete.part('shorts'),true);
const R = .148;                                   // head radius, a touch larger than life so faces read
const headGeo = (() => { const g = new T.SphereGeometry(R, 64, 42), p = g.attributes.position; for (let i = 0; i < p.count; i++) { let x = p.getX(i) / R, y = p.getY(i) / R, z = p.getZ(i) / R; if (y < 0) { const k = -y; x *= 1 - .19 * k * k - .045 * k; z = z > 0 ? z * (1 - .1 * k * k) + .1 * k : z * (1 - .4 * k); } else z *= z < 0 ? 1.08 : 1; // Defined jaw, cheekbones, brow ridge, eye sockets and nose bridge.
    const gauss=(dx,dy,w,h)=>Math.exp(-((dx/w)**2+(dy/h)**2));
    const front=Math.max(0,z),side=Math.abs(x);
    const cheek=gauss(side-.47,y+.19,.26,.18),chin=gauss(x,y+.83,.44,.28);
    x*=.925+.055*cheek-.04*chin;
    z+=front*(.052*cheek+.104*chin+.18*gauss(x,y+.15,.132,.19)
      +.032*gauss(side-.33,y-.15,.31,.095)-.041*gauss(side-.32,y,.20,.095));
    p.setXYZ(i,x*R,y*(y<0?1.14:1.18)*R,z*R); } g.computeVertexNormals(); return g; })();
const shell = (r, th, noise, sy = 1.17) => { const g = new T.SphereGeometry(r, 40, 24, 0, Math.PI * 2, 0, th), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = 1 + noise * (Math.sin(x * 90) * Math.sin(y * 80 + 1) * Math.sin(z * 85 + 2)); p.setXYZ(i, x * n, y * n * sy, z * n * 1.06); } g.computeVertexNormals(); return g; };
const shade = (h, k) => '#' + new T.Color(h).multiplyScalar(k).getHexString();
const face = (av, ex,small=false) => tex(small?512:1024, small?256:512, (c, w, h) => {
  if(small){c.scale(.5,.5);w*=2;h*=2}
  const sk = SKIN[av[0]], hr = HAIR[av[2]], ink = '#1b1113', dk = shade(sk, .74), brow = av[2] === 3 ? '#8a6528' : av[2] === 4 ? '#5d1c30' : hr, [ey, mo, xt] = ex;
  c.fillStyle = sk; c.fillRect(0, 0, w, h); c.lineCap = c.lineJoin = 'round';
  const glow=c.createRadialGradient(246,220,16,256,258,245);
  glow.addColorStop(0,'#ffecbe28');glow.addColorStop(.52,'#d8755214');glow.addColorStop(1,'#29132d33');
  c.fillStyle=glow;c.fillRect(0,0,w,h);
  for(const x of [173,339]){
   const g=c.createRadialGradient(x,297,0,x,297,53);g.addColorStop(0,'#b52e1630');g.addColorStop(1,'#b52e1600');
   c.fillStyle=g;c.fillRect(x-54,243,108,108);
  }
  if (av[1] === 5) { const g = c.createLinearGradient(0, 150, 0, 262); g.addColorStop(0, hr); g.addColorStop(1, hr + '00'); c.fillStyle = g; c.fillRect(0, 0, 118, 270); c.fillRect(394, 0, 630, 270); c.fillStyle = hr; c.fillRect(0, 0, w, 150); }
  c.fillStyle = dk; c.globalAlpha = .16; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(256 + s * 118, 285); c.quadraticCurveTo(256 + s * 74, 318, 256 + s * 62, 352); c.quadraticCurveTo(256 + s * 110, 352, 256 + s * 134, 300); c.fill(); } c.globalAlpha = 1;
  c.globalAlpha=.32;c.fillStyle = dk; c.beginPath(); c.moveTo(256, 245); c.lineTo(276, 302); c.quadraticCurveTo(262, 314, 240, 306); c.lineTo(262, 298); c.fill();c.globalAlpha=1;
  if (xt === 3) { c.fillStyle = shade(sk, .6); for (const [x, y] of [[196, 290], [208, 300], [184, 302], [222, 292], [304, 292], [316, 302], [328, 290], [292, 300], [256, 272]]) { c.beginPath(); c.arc(x, y, 2.6, 0, 7); c.fill(); } }
  for (const s of [-1, 1]) { const x = 256 + s * 60, y = 256;
    if (ey === 2 || (ey === 3 && s > 0)) { c.strokeStyle = ink; c.lineWidth = 8; c.beginPath(); c.moveTo(x - 28, y + 5); c.quadraticCurveTo(x, y - 17, x + 28, y + 5); c.stroke(); }
    else { const t = ey === 1 ? 14 : 21; c.save(); c.beginPath(); c.moveTo(x - 31, y + 3); c.quadraticCurveTo(x - 4, y - t * 1.5, x + 31, y - (s > 0 ? 5 : -3)); c.quadraticCurveTo(x + 4, y + t * 1.05, x - 31, y + 3); c.fillStyle = '#f7f2ea'; c.fill(); c.clip(); c.fillStyle = av[0] < 2 ? '#3f5a4c' : '#3a2115'; c.beginPath(); c.arc(x, y - 2, 15, 0, 7); c.fill(); c.fillStyle = '#0c0808'; c.beginPath(); c.arc(x, y - 1, 7.5, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(x + 5, y - 6, 3.6, 0, 7); c.fill(); c.fillStyle = '#0003'; c.fillRect(x - 40, y - 30, 80, 20); c.restore();
      c.strokeStyle = ink; c.lineWidth = 7; c.beginPath(); c.moveTo(x - 32, y + 3); c.quadraticCurveTo(x - 4, y - t * 1.5, x + 32, y - (s > 0 ? 5 : -3)); c.stroke(); c.strokeStyle = dk; c.lineWidth = 3; c.beginPath(); c.moveTo(x - 20, y + t * .95); c.lineTo(x + 20, y + t * .9); c.stroke(); }
    const a = ey === 1 ? 11 : 1; c.fillStyle = brow; c.beginPath(); c.moveTo(x - s * 32, y - 30 + a); c.quadraticCurveTo(x + s * 6, y - 50 + a * .4, x + s * 40, y - 33 - a * .3); c.quadraticCurveTo(x + s * 6, y - 38 + a * .4, x - s * 31, y - 18 + a); c.fill(); }
  const my = 352, lip = shade(sk, .62); c.strokeStyle = shade(sk, .34); c.lineWidth = 5;
  if (mo === 1) { c.fillStyle = '#f7f2ea'; c.beginPath(); c.moveTo(212, my - 7); c.quadraticCurveTo(256, my + 5, 300, my - 9); c.quadraticCurveTo(284, my + 25, 256, my + 25); c.quadraticCurveTo(228, my + 25, 212, my - 7); c.fill(); c.stroke(); }
  else { c.fillStyle = lip; c.beginPath(); c.ellipse(256, my + 9, 25, 9, 0, 0, Math.PI); c.fill(); c.beginPath(); if (mo === 0) { c.moveTo(218, my - 3); c.quadraticCurveTo(262, my + 14, 298, my - 10); } else if (mo === 2) { c.moveTo(222, my + 3); c.lineTo(290, my + 2); } else if (mo === 4) { c.moveTo(220, my + 13); c.quadraticCurveTo(256, my - 12, 292, my + 13); } else { c.moveTo(220, my + 5); c.quadraticCurveTo(268, my + 10, 300, my - 13); } c.stroke(); }
});
/* A masked photo or a drawing, as a solid: the outline of the drawing is blown up like a balloon, the drawing goes on the front
   and hair on the back. img.sheet holds one photo or 3 x 2 expressions, img.meta where chin, nose and ears are. */
const MOODS = ['neutral', 'blink', 'focus', 'flight', 'win', 'miss'];
const drawnHead = img => { if (img.geo) return img; const m = img.meta, C = img.sheet.width / (img.photo ? 1 : 3), n = 160, G = 56, a = canvas(n, n, c => c.drawImage(img.sheet, 0, 0, C, C, 0, 0, n, n)).getContext('2d').getImageData(0, 0, n, n).data, S = .335 / m.fh, px = S / n, D = .128, flat = m.line * S * 1.3, dist = new Float32Array(n * n);
  const out = []; for (let y = -1; y <= n; y++) for (let x = -1; x <= n; x++) if (x < 0 || y < 0 || x >= n || y >= n || a[(y * n + x) * 4 + 3] < 128) { let edge = false; for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const p = x + u, q = y + v; if (p >= 0 && q >= 0 && p < n && q < n && a[(q * n + p) * 4 + 3] >= 128) edge = true; } if (edge) out.push(x, y); }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (a[(y * n + x) * 4 + 3] >= 128) { let b = 1e9; for (let i = 0; i < out.length; i += 2) b = Math.min(b, (x - out[i]) ** 2 + (y - out[i + 1]) ** 2); dist[y * n + x] = Math.max(0, Math.sqrt(b) * px - flat); }
  let z = dist.map(d => { const k = 1 - Math.min(1, d / D); return Math.sqrt(1 - k * k); }); for (let pass = 0; pass < 4; pass++) { const o = z.slice(); for (let y = 1; y < n - 1; y++) for (let x = 1; x < n - 1; x++) { const i = y * n + x; o[i] = dist[i] ? (z[i] * 2 + z[i - 1] + z[i + 1] + z[i - n] + z[i + n]) / 6 : 0; } z = o; }
  /* the solid ends just inside the drawn ink line; its rim is snapped to that edge so both halves meet cleanly */
  const inner = (x, y) => x >= 0 && y >= 0 && x < n && y < n && dist[y * n + x] > 0, rim = []; let below = 0; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (inner(x, y)) { if (!(inner(x - 1, y) && inner(x + 1, y) && inner(x, y - 1) && inner(x, y + 1))) rim.push(x, y); if (y / n > m.chin[1] + m.fh * .07) below++; } img.long = below > n * n * .008;
  const snap = (u, v) => { const X = u * n - .5, Y = v * n - .5; let b = 1e9, k = 0; for (let i = 0; i < rim.length; i += 2) { const d = (X - rim[i]) ** 2 + (Y - rim[i + 1]) ** 2; if (d < b) { b = d; k = i; } } let x = 0, y = 0, w = 0; for (let i = 0; i < rim.length; i += 2) { const d = (rim[k] - rim[i]) ** 2 + (rim[k + 1] - rim[i + 1]) ** 2; if (d < 9) { const g = Math.exp(-d / 4); x += rim[i] * g; y += rim[i + 1] * g; w += g; } } return [(x / w + .5) / n, (y / w + .5) / n]; };
  const grid = []; for (let j = 0; j <= G; j++) for (let i = 0; i <= G; i++) { const u = i / G, v = j / G; grid.push(inner(Math.round(u * n - .5), Math.round(v * n - .5)) ? [u, v, 1] : [...snap(u, v), 0]); }
  const at = (u, v) => { const x = clamp(u * n - .5, 0, n - 1.001), y = clamp(v * n - .5, 0, n - 1.001), i = x | 0, j = y | 0, p = x - i, q = y - j; return lerp(lerp(z[j * n + i], z[j * n + i + 1], p), lerp(z[(j + 1) * n + i], z[(j + 1) * n + i + 1], p), q); };
  const cx = (m.chin[0] + m.nose[0] + m.brow[0]) / 3, make = side => { const pos = [], uv = [], idx = []; for (let j = 0; j <= G; j++) for (let i = 0; i <= G; i++) { const [u, v, inn] = grid[j * (G + 1) + i], h = inn ? at(u, v) : 0; let d = side * h * (side > 0 ? .118 : .15); if (side > 0 && inn) { const X = (u - m.nose[0]) * S, Y = (v - m.nose[1]) * S, t = clamp((v - m.brow[1]) / (m.nose[1] - m.brow[1]), 0, 1); d += .026 * Math.exp(-(X * X) / .0004 - (Y > 0 ? Y * Y / .0002 : 0) - (Y < 0 ? (1 - t) * 2.2 : 0)); } pos.push((u - cx) * S, (m.chin[1] - v) * S, d); uv.push(u, 1 - v); } const on = (i, j) => { const p = j * (G + 1) + i; return grid[p][2] || grid[p + 1][2] || grid[p + G + 1][2] || grid[p + G + 2][2]; };
    for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) if (on(i, j)) { const p = j * (G + 1) + i, q = p + 1, r = p + G + 1, s = r + 1; side > 0 ? idx.push(p, r, q, q, r, s) : idx.push(p, q, r, q, s, r); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g; };
  /* back of the head: hair down to the nape, skin below the ears when the hair is short */
  const rgb = c => `rgb(${c})`, back = canvas(256, 256, c => { c.drawImage(img.sheet, 0, 0, C, C, 0, 0, 256, 256); c.globalCompositeOperation = 'source-in'; c.fillStyle = rgb(m.bald ? m.skin : m.hair); c.fillRect(0, 0, 256, 256); c.globalCompositeOperation = 'source-atop'; const y = (m.ear + m.fh * .2) * 256, X = m.chin[0] * 256, w = m.fw * 256; c.fillStyle = rgb(m.skin); if (!img.long) { c.beginPath(); c.moveTo(X - w * .62, y - w * .06); c.quadraticCurveTo(X, y + w * .22, X + w * .62, y - w * .06); c.lineTo(X + w * .62, 256); c.lineTo(X - w * .62, 256); c.fill(); }
    if (!m.bald && !img.photo) { c.strokeStyle = 'rgba(0,0,0,.22)'; c.lineWidth = 3; c.lineCap = 'round'; for (let i = -4; i <= 4; i++) { c.beginPath(); c.moveTo(X + i * w * .05, y - w * 1.0); c.quadraticCurveTo(X + i * w * .17, y - w * .7, X + i * w * .13, y - w * .12); c.stroke(); } } });
  img.geo = [make(1), make(-1)]; img.tex = new T.CanvasTexture(img.sheet); img.tex.anisotropy = 8; if (!img.photo) img.tex.repeat.set(1 / 3, 1 / 2); img.back = new T.CanvasTexture(back); return img; };
const jersey=(av,away,label)=>tex(1024,512,(c,w,h)=>{
 const j=JERSEY[av[3]],k=[2,3].includes(av[3])?'#111932':'#fff9e9',dark=shade(j,.49);
 const fill=c.createLinearGradient(0,0,0,h);
 fill.addColorStop(0,shade(j,1.08));fill.addColorStop(.59,j);fill.addColorStop(1,dark);
 c.fillStyle=fill;c.fillRect(0,0,w,h);
 for(let y=0;y<512;y+=8)for(let x=y%16?4:0;x<1024;x+=8){c.fillStyle='#06133529';c.fillRect(x,y,3,4)}
 // Tailored panels and tonal speed stripes behind the lettering.
 for(const x of [0,512,1024]){
  c.save();c.translate(x,0);
  for(const sign of [-1,1]){
   c.save();c.scale(sign,1);
   c.fillStyle='#10142c27';c.fill(new Path2D('M115 512 L170 212 L181 31 L235 18 L230 512Z'));
   for(let i=0;i<5;i++){
    c.fillStyle=i===0?'#fff5b92b':'#23132e23';
    c.save();c.translate(0,i*35);c.fill(new Path2D('M0 266 L208 168 L208 186 L0 284 Z'));c.restore();
   }
   c.restore();
  }
  c.restore();
 }
 for(const x of [256,768]){
  c.fillStyle=dark;c.fillRect(x-47,0,94,h);
  c.fillStyle=k;c.fillRect(x-52,0,6,h);c.fillRect(x+46,0,6,h);
  for(let i=0;i<10;i++){
   c.fillStyle=i%3?'#07132a33':k+'45';
   c.fill(new Path2D('M'+(x-46)+' '+(460-i*36)+'l46 -42 46 42v19l-46 -42 -46 42Z'));
  }
 }
 c.textAlign='center';c.lineJoin='round';
 for(const x of [512,0,1024]){
  c.fillStyle=dark;c.fillRect(x-160,0,320,29);c.fillStyle=k;c.fillRect(x-160,28,320,8);
  c.save();c.translate(x,414);c.scale(.8,1);c.font='400 213px Anton,Impact,sans-serif';
  c.strokeStyle='#10132edf';c.lineWidth=21;c.strokeText(av[5],0,6);
  c.strokeStyle=dark;c.lineWidth=15;c.strokeText(av[5],0,0);
  c.fillStyle=k;c.fillText(av[5],0,0);c.restore();
  c.font='400 53px Anton,Impact,sans-serif';
  c.strokeStyle=dark;c.lineWidth=7;c.strokeText(away?'RIVALS':label||'GHOST',x,190,325);
  c.fillText(away?'RIVALS':label||'GHOST',x,190,325);
  for(const d of [-1,1]){
   c.save();c.translate(x+d*84,100);c.transform(1,0,-.24,1,0,0);
   for(let i=0;i<3;i++)c.fillRect(-18+i*13,0,8,19-i*4);
   c.restore();
  }
 }
 c.fillStyle='#10162884';c.fillRect(0,474,w,38);c.fillStyle=k;c.fillRect(0,478,w,5);
});

class Player {
  constructor(av, ex, img, isGhost, away=false,isBench=false) {
    const g = this.g = new T.Group(), M = isGhost ? () => ghostMat : Athlete.material, tone = img && !isGhost && img.meta.tone, sk = M(tone ? `rgb(${tone.map(v => Math.round(v * .87))})` : SKIN[av[0]]), j = JERSEY[av[3]], top = M('#ffffff', isGhost ? null : jersey(av,away)), sh = M(shade(j, .67)), trim = M(av[3] === 3 ? '#1a1a1d' : '#f2efe9'), sleeve = av[4] ? M(av[3] === 4 ? '#f2efe9' : '#1d1b1e') : sk, kick = M(av[3] === 4 ? '#ff3d14' : j), hair = M(HAIR[av[2]]);
    const shorts=isGhost?ghostMat:M('#fff',tex(512,512,(c,w,h)=>Athlete.trim(c,w,h,shade(j,.89),[2,3].includes(av[3])?'#10213b':'#fff4e7',shade(j,.45))));
    this.kit=av.slice();this.label=-1;this.kick=kick;this.defaultKick=kick.color?.clone();
    if (top.map) { top.map.wrapS = T.RepeatWrapping; top.map.offset.x = .5; }
    this.thigh = []; this.short = [];  this.shin = []; this.sock = []; this.foot = []; this.arm = []; this.tape=[]; this.hand = []; this.kn = [];
    for (let i = 0; i < 2; i++) {
      this.thigh.push(mesh(Athlete.part('thigh'), sk, g,false)); this.short.push(mesh(trunks, shorts, g,false));  this.kn.push(mesh(ballGeo(.058), sk, g, false)); this.shin.push(mesh(Athlete.part('calf'), sk, g,false)); this.sock.push(mesh(Athlete.part('sock'), trim, g));
      const f = new T.Group(); mesh(shoe[0], kick, f); mesh(shoe[1], trim, f);
      if(!isGhost){
        mesh(shoe[2],trim,f,false);
        const patch=mesh(new T.BoxGeometry(.082,.036,.045),sleeve===sk?sh:sleeve,f,false);
        patch.position.set(0,.081,-.073);patch.rotation.x=.2;
        const cuff=mesh(limbGeo(.055,.055),kick,g,false);this.sock[i].add(cuff);cuff.position.y=.24;cuff.scale.y=.12;
      }
      g.add(f); this.foot.push(f);
      const arm = i === 1 ? sleeve : sk; this.arm.push(mesh(Anatomy.arm(),arm,g));
      const hd = mesh(Anatomy.hand, sk, g, false);
      if(!isGhost){
        const thumb=mesh(ballGeo(.023),sk,hd,false);
        thumb.position.set(i?.036:-.036,-.006,.016);thumb.scale.set(.59,1.31,.64);thumb.rotation.z=i?.66:-.66;
        this.tape.push(mesh(limbGeo(.038,.037),trim,g,false));
      }
      this.hand.push(hd); }
    this.pelvis = mesh(Athlete.part('waist'), sh, g, false);
    const t = this.torso = new T.Group(); g.add(t);
    const b = this.shirt = mesh(tank, top, t,false); b.position.y = .25;

    const tr = mesh(ballGeo(.1), sk, t, false); tr.scale.set(1.02, .38, .72); tr.position.y = .462; mesh(Athlete.part('neck'), sk, t).position.y = .54; t.children[t.children.length - 1].scale.y = .14;
    const h = this.head = new T.Group(); h.position.set(0, .73, .015); t.add(h);
    if (img && !isGhost) { this.img = drawnHead(img); for (let i = 0; i < 2; i++) { const m = img.photo ? new T.MeshLambertMaterial({map:i ? img.back : img.tex,color:0xaaaaaa,emissive:0x888888,emissiveMap:i ? img.back : img.tex}) : toon('#ffffff', i ? img.back : img.tex); const o = mesh(img.geo[i], m, h, !img.photo); o.position.set(0, -.186, -.012); } }
    else {
      this.skin = mesh(headGeo, isGhost ? ghostMat : M('#ffffff', face(av, ex,!!isBench)), h).material; if (!isGhost) { this.small=isBench;this.maps = { neutral: this.skin.map }; this.look = [av, ex]; }

      for (const s of [-1, 1]) { const e = mesh(ballGeo(.03), sk, h); e.scale.set(.45, 1.1, .75); e.position.set(s * R * .93, -.012, -.012); }
      const add = (geo, x, y, z, rx = 0) => { const o = mesh(geo, hair, h); o.position.set(x, y, z); o.rotation.x = rx; return o; }, k = av[1];
      if (k === 0) add(shell(R * 1.053, 1.54, .02), 0, .008, -.008, -.42);
      if (k === 1) add(shell(R * 1.5, 1.72, .05, 1.05), 0, .035, -.045, -.62);
      if (k === 2) { add(shell(R * 1.06, 1.42, .008), 0, .006, -.008, -.44); add(ballGeo(.05), 0, .07, -.18); const a = add(limbGeo(.052, .02), 0, 0, 0); span(a, V(0, .08, -.2), V(0, -.2, -.27)); }
      if (k === 3) { add(shell(R * 1.06, 1.42, .008), 0, .006, -.008, -.44); for (const s of [-1, 1]) add(shell(.075, 3.1, .05, 1), s * .1, .165, -.05); }
      if (k === 4) { add(shell(R * 1.09, 1.45, .012), 0, .008, -.01, -.46); const o = add(shell(R, 3.1, .02, 1.7), 0, -.1, -.075); o.scale.set(1.08, 1, .62); }
      if (k === 5) { const o = add(shell(R * .9, 1.62, .09, .95), 0, .085, -.012, -.12); o.scale.y = 1.1; }
      if (av[4]) { const o = mesh(new T.CylinderGeometry(R * 1.067, R * 1.085, .037, 40, 1, true), isGhost ? ghostMat : M(av[3] === 3 ? '#1a1a1d' : '#f2efe9'), h); o.material.side = T.DoubleSide; o.position.set(0,.058,-.011);o.scale.z=1.107;o.rotation.x=-.114; }
      if (ex[2] === 1) for (const s of [-1, 1]) { const o = mesh(new T.TorusGeometry(.043, .0055, 8, 24), M('#17120f'), h, false); o.position.set(s * .055, .002, R * .98); o.rotation.y = s * .3; const l = mesh(limbGeo(.005, .005), M('#17120f'), h, false); span(l, V(s * .095, .006, R * .85), V(s * .14, .006, 0)); }
      if (ex[2] === 2) { const m = isGhost ? ghostMat : new T.MeshToonMaterial({ color: '#ff8a1e', gradientMap: ramp, transparent: true, opacity: .72, side: T.DoubleSide }); const o = new T.Mesh(new T.CylinderGeometry(R * 1.07, R * 1.06, .075, 24, 1, true, -1.05, 2.1), m); o.position.y = .003; h.add(o); for (const y of [-.036, .042]) { const e = mesh(new T.TorusGeometry(R * 1.065, .006, 6, 30, 2.1), M('#17120f'), h, false); e.rotation.set(Math.PI / 2, 0, Math.PI / 2 - 1.05); e.position.y = y; } }
    }
  }
  free() { this.shared=new Set([headGeo,...shoe,...Object.values(cyl),...Object.values(sph)]); if (this.img) this.img.geo.forEach(g=>g.dispose()); for (const k in this.maps) this.maps[k].dispose(); this.g.traverse(o => { if(o.geometry&&!o.geometry.userData.kit&&!this.shared.has(o.geometry))o.geometry.dispose(); if (o.material && o.material !== inkMat && o.material !== ghostMat) { o.material.map && o.material.map.dispose(); o.material.dispose(); } }); scene.remove(this.g); }
  /** change the expression: another cell of the drawn sheet, or another painted face */
  mood(n) { if (this.now === n) return; this.now = n; if (this.img) { if (this.img.photo) return; const k = Math.max(0, MOODS.indexOf(n)); this.img.tex.offset.set(k % 3 / 3, k < 3 ? .5 : 0); return; } if (!this.maps) return; const [av, ex] = this.look, x = { focus: [1, 2, ex[2]], flight: [ex[0] > 1 ? 0 : ex[0], 2, ex[2]], win: [2, 1, ex[2]], miss: [1, 4, ex[2]], blink: [2, ex[1], ex[2]] }[n]; this.skin.map = this.maps[n] ||= x ? face(av, x,this.small) : this.maps.neutral; }
  pose(p) {
    this.g.footHeight=p.y;
    const y = p.y, hip = V(0, .95 - p.c + y, 0), lean = p.l; this.pelvis.position.copy(hip);this.pelvis.rotation.y=(p.tw||0)*.21; this.torso.position.copy(hip); this.torso.rotation.set(lean, p.tw || 0, p.roll || 0); this.head.rotation.set(-lean * .8 + (p.nod || 0), (p.turn || 0), -.54*(p.roll||0));
    const swish=(p.fL[2]-p.fR[2])*1.9+(p.tw||0)*1.8;
    Anatomy.fold(this.shirt,swish+.48*(p.hR[1]-p.hL[1])+.24*y);
    for (let i = 0; i < 2; i++) { const s = i ? -1 : 1, f = i ? p.fR : p.fL, a = V(s * .092, hip.y - .02, 0), an = V(f[0], f[1] + y * .92 + .1, f[2] - y * .25), kn = knee(a, an, .43, .43, V(s * .22, 0, 1));
      span(this.thigh[i], V().lerpVectors(a,kn,.58), kn); const e = V().lerpVectors(a, kn, .84); span(this.short[i], V(a.x * .88, a.y + .024, -.005), e);  Anatomy.fold(this.short[i],s*swish+f[1]*2+.45*y); this.kn[i].position.copy(kn);this.kn[i].scale.set(.98,1.08,1.05); span(this.shin[i], kn, an); span(this.sock[i], V().lerpVectors(an, kn, .36), an);
      const pitch=clamp(y*1.4+f[1]*2.1,0,.54);
      this.foot[i].position.set(an.x,an.y-.086,an.z);
      this.foot[i].rotation.set(pitch,s*.15,0);
      const sh = V(s * .194, .443, 0).applyEuler(this.torso.rotation).add(hip), h = V(...(i ? p.hR : p.hL)); h.y += y - p.c * .8; const el = knee(sh,h,.297,.283,V(s*(p.tap===s?.44:.75),-.7,-.35)); Anatomy.flex(this.arm[i].geometry,sh,el,h);
      if(this.tape[i])span(this.tape[i],V().lerpVectors(h,el,.217),V().lerpVectors(h,el,.041));
      if(!i&&this.watch?.visible){
        this.watch.position.copy(this.tape[i].position);this.watch.quaternion.copy(this.tape[i].quaternion);
      }
      this.hand[i].position.copy(h);this.hand[i].quaternion.setFromUnitVectors(UP,V().subVectors(el,h).normalize());
      if(p.hL[0]<0&&p.hR[0]>0){
        this.hand[i].rotateY(s*.85);this.hand[i].rotateX(-.32);
      }
      if(p.wrist&&i===(p.leftWrist?0:1))this.hand[i].rotateX(-p.wrist);
      if(p.tap===s)this.hand[i].quaternion.slerp(new T.Quaternion().setFromEuler(new T.Euler(-1.22,0,-s*.13)),.78); }
    this.g.updateMatrixWorld();
  }
}
const P = { hold: { y: 0, c: .13, l: .16, hR: [-.18, 1.25, .365], hL: [.065, 1.305, .41], fL: [.17, 0, .1], fR: [-.15, 0, -.05] }, shot: { y: 0, c: 0, l: .02, hR: [-.14, 1.98, .3], hL: [.13, 1.8, .24], fL: [.13, 0, .05], fR: [-.13, 0, 0] }, win: { y: 0, c: .06, l: -.06, hR: [-.3, 1.93, .08], hL: [.3, 1.02, .16], fL: [.24, 0, .1], fR: [-.2, 0, -.05] }, nah: { y: 0, c: .03, l: .22, hR: [-.17, 1.6, .02], hL: [.17, 1.6, .02], fL: [.16, 0, 0], fR: [-.16, 0, 0], nod: .35 }, cross: { y: 0, c: .01, l: -.06, hR: [.148, 1.2, .201], hL: [-.15, 1.30, .179], fL: [.21, 0, .03], fR: [-.21, 0, .03] }, idle: { y: 0, c: .07, l: .08, hR: [-.36, 1.02, .22], hL: [.33, .95, .1], fL: [.2, 0, .14], fR: [-.17, 0, -.07] } };
const mix = (a, b, k) => { const o = {}; for (const n of ['y', 'c', 'l', 'nod', 'tw', 'turn']) o[n] = lerp(a[n] || 0, b[n] || 0, k); for (const n of ['hR', 'hL', 'fL', 'fR']) o[n] = a[n].map((v, i) => lerp(v, b[n][i], k)); return o; };
const HELD = V(-.07, 1.29, .43);
const place = (o, i, side = 0) => { const a = ANG[i], d = DIST[i], f = V(-Math.sin(a), 0, -Math.cos(a)), r = V(-f.z, 0, f.x), p = V(-f.x * d, 0, -f.z * d).addScaledVector(r, side * 1.35).addScaledVector(f, side * (i>=3?-.15:-.5)); o.g.position.copy(p); o.g.rotation.y = Math.atan2(RIM.x - p.x, RIM.z - p.z); o.g.updateMatrixWorld(); const F = V(RIM.x - p.x, 0, RIM.z - p.z).normalize(); return { p, f: F, r: V(-F.z, 0, F.x), i }; };
/* one shot: u=0 release, u=1 ball at the rim */
const act = (who,u,res,load) => {
 if(u<0)return who.pose({...P.hold,c:P.hold.c+load*.07});
 const k=ease(clamp(u/BallSim.LIFT,0,1)),ext=ease(clamp((u-.1)/.105,0,1));
 const duration=res?.path?.seconds||BallSim.SEC;
 const {height,bend}=CourtMotion.jump(u*duration);
 const up={...P.shot,hR:[-.103,2.038-height+.142*ext,.269+.116*ext],hL:[.059,2.075-height-.11*ext,.314-.06*ext]};
 const p=mix(P.hold,up,k);
 // Follow the same gather curve as the ball until the shooting wrist extends.
 if(u<BallSim.LIFT&&res?.at?.local){
   const {x,y,z}=res.at.local;
   const lift=Math.max(.78,y);
   p.hR=[lerp(x-.075,-.103,k),lerp(lift+.057,2.038-height,k),lerp(z-.068,.269,k)+.081*4*k*(1-k)];
   p.hL=[lerp(x+.13,.059,k),lerp(lift+.1,2.075-height,k),lerp(z-.035,.314,k)+.081*4*k*(1-k)];
   p.c+=(1-k)*Math.max(0,1.08-y)*.16;
 }
 p.y=height;p.c+=bend;p.nod=-.13*k;p.wrist=1.54*ext;
 const settle=ease(clamp((u-.52)/.48,0,1));
 p.hL[1]-=.8*settle;p.hL[0]+=.26*settle;
 p.hR[1]-=.51*settle;p.hR[0]-=.12*settle;
 p.l+=.17*bend;
 if(u>1.04&&res)return who.pose(mix(p,res.ok?P.win:P.nah,ease(clamp((u-1.04)/.28,0,1))));
 who.pose(p);
};
/* the flight comes from ball.js; the same shot is worked out once and then replayed at any moment */
const flights = new Map(), handOff = at => { const s = at.p.clone().addScaledVector(at.f, .33).addScaledVector(at.r, .1); s.y = 2.18; return s; };
const flight = (at, side, r) => { const key = [at.i, side, r.v, r.ok, r.pf, r.win].join(); let f = flights.get(key); if (!f) { if (flights.size > 400) flights.clear(); f = BallSim.fly({ s: handOff(at).toArray(), f: [at.f.x, at.f.z], h: 1.05 + DIST[at.i] * .16, v: r.v, win: r.win, ok: r.ok, pf: r.pf }); flights.set(key, f); } return f; };
const arc = (o, at, u, fl, turn = true) => { if(fl.dunk||fl.layup){
    fl.at(u,o.position,turn?o.quaternion:null);
    if(u<.19)o.position.lerp(at.hold,1-ease(clamp(u/.19,0,1)));
    return;
  } if (u < BallSim.LIFT) { const k=ease(clamp(u/BallSim.LIFT,0,1));
  o.position.lerpVectors(at.hold,handOff(at),k).addScaledVector(at.f,.081*4*k*(1-k)); if (turn) o.quaternion.identity(); } else fl.at(u, o.position, turn ? o.quaternion : null); };

/* Painted city panorama, one draw call. A separate seed keeps the floor and rivals stable. */
function district(){
 let seed=127;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const map=tex(3072,1024,(c,w,h)=>{
  const rect=(x,y,a,b,color)=>{c.fillStyle=color;c.fillRect(x,y,a,b)};
  const line=(x,y,X,Y,color,width=1)=>{c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.strokeStyle=color;c.lineWidth=width;c.stroke()};
  const sky=c.createLinearGradient(0,0,0,630);
  ['#152747','#453a69','#ae4f76','#fc8555','#ffcf7e'].forEach((a,i)=>sky.addColorStop(i/4,a));
  rect(0,0,w,h,sky);
  const sx=w/2-164,sy=487;
  const glow=c.createRadialGradient(sx,sy,19,sx,sy,308);
  glow.addColorStop(0,'#ffec92');glow.addColorStop(.38,'#ff923f99');glow.addColorStop(1,'#ff675600');
  rect(0,0,w,h,glow);
  Rooftop.dusk(c,w,sx,sy);
  c.fillStyle='#fff4c4';c.beginPath();c.arc(sx,sy,36,0,7);c.fill();
  for(let i=0;i<64;i++){
   const x=rand()*w,y=200+rand()*330;
   for(let j=0;j<7;j++){
    c.fillStyle=j===0?'#ffc49a50':'#73356821';
    c.beginPath();c.ellipse(x+rand()*130,y-rand()*12,12+rand()*95,1+rand()*4,-.038,0,7);c.fill()
   }
  }
  for(let i=0;i<9;i++){
   const x=sx+162+rand()*137,y=sy-90+rand()*55;
   line(x-6,y-2,x,y+1,'#512942',1.7);line(x,y+1,x+5,y-3,'#512942',1.7);
  }
  for(let j=0;j<3;j++){
   const ink=['#ad5860','#593959','#1e213e'][j],edge=['#c46864','#794362','#303050'][j];
   for(let x=-15;x<w;){
    const a=20+j*17+rand()*36,center=Math.abs(x+a/2-w/2);
    const y=610+42*j-rand()*(100+j*32)-Math.min(1,center/570)*rand()*170;
    const lip=x<w/2?a-7:0;
    rect(x,y,a,h-y,ink);rect(x+lip,y,7,h-y,edge);
    rect(x,y,a,2,'#ef8e6959');rect(x+5,y-7,a*.28,8,ink);
    if(rand()>.36){
     const m=x+a*.64;
     line(m,y,m,y-38,ink,1.7);line(m-7,y-32,m+7,y-32,ink);
     Rooftop.shine(c,m,y-38,10,10,'#ff755c94');
     rect(m-1,y-39,2,2,'#ffe9b5')
    }
    const size=j===2?11:7;
    for(let b=y+7;b<h;b+=size*1.35){
     if(j===2)rect(x,b+size,a,.9,'#171931');
     for(let l=x+8;l<x+a-6;l+=size){
      const on=rand();
      if(on>.967)Rooftop.shine(c,l+2,b+3,size*1.25,size*1.32,'#ff904641');
      rect(l,b,size*.56,size*.7,on>.89?'#ffcd83':on>.79?'#fa814e':on>.54?edge:'#0f173a28');
      if(j===2)rect(l+2,b,1,8,'#25132170')
     }
    }
    if(j===2&&rand()>.53){
     for(let k=y+14;k<730;k+=30){
      rect(x-2,k,30,2,'#141932');line(x,k-6,x+28,k-6,'#141932');
      for(let p=0;p<29;p+=4)rect(x+p,k-6,1,6,'#141932');
      line(x+24,k,x+4,k+30,'#141932',2);
     }
    }
    x+=a+rand()*6;
   }
  }
  const haze=c.createLinearGradient(0,464,0,737);
  haze.addColorStop(0,'#ff824900');haze.addColorStop(.4,'#ff745d34');haze.addColorStop(1,'#794f9900');
  rect(0,464,w,273,haze);
  for(const x of [1150,1722,2410,520]){
   const color='#212039';
   for(const i of [-1,1]){line(x+i*15,504,x+i*20,700,color,3);line(x+i*15,535,x-i*16,578,color,2)}
   rect(x-21,485,42,49,color);rect(x-21,487,4,43,'#784053');
   for(let y=490;y<533;y+=12)rect(x-22,y,44,2,'#12162e');
   c.fillStyle=color;c.beginPath();c.moveTo(x-25,485);c.lineTo(x,470);c.lineTo(x+25,485);c.fill()
  }
  c.strokeStyle='#211c33';c.lineWidth=1.6;
  for(let j=0;j<3;j++){
   c.beginPath();c.moveTo(950,370+24*j);c.quadraticCurveTo(1530,617-6*j,1900,380+j*15);c.stroke()
  }
  // Continue the towers below court level, even from the tactical camera.
  const dusk=c.createLinearGradient(0,600,0,990);
  dusk.addColorStop(0,'#1b254100');dusk.addColorStop(1,'#141e38');
  rect(0,600,w,h-600,dusk);
  const fade=c.createLinearGradient(0,0,0,190);fade.addColorStop(0,'#0000');fade.addColorStop(1,'#000');
  c.globalCompositeOperation='destination-in';rect(0,0,w,h,fade);
 });
 map.wrapS=T.RepeatWrapping;map.repeat.x=-2;map.offset.x=.5;
 city=new T.MeshBasicMaterial({map,side:T.BackSide,transparent:true,depthWrite:false,fog:false});
 const skyline=new T.Mesh(new T.CylinderGeometry(29,29,30.375,128,1,true),city);
 skyline.position.set(0,4.59,5.5);skyline.renderOrder=-4;scene.add(skyline);
}

// Soft floor contact remains visible even when the light casts a long shadow.
const contacts=[];
function buildShadows(){
 const map=tex(64,64,c=>{
  const g=c.createRadialGradient(32,32,1,32,32,32);
  g.addColorStop(0,'#060617');g.addColorStop(.52,'#09081980');g.addColorStop(1,'#0e061600');
  c.fillStyle=g;c.fillRect(0,0,64,64);
 });
 const geom=new T.PlaneGeometry(1,1);
 for(let i=0;i<19;i++){
  const m=new T.Mesh(geom,new T.MeshBasicMaterial({map,transparent:true,opacity:.58,depthWrite:false}));
  m.rotation.x=-Math.PI/2;m.visible=false;contacts.push(m);scene.add(m)
 }
}
function ground(players){
 for(let i=0;i<12;i++){
  const p=players[i>>1],m=contacts[i+7];
  m.visible=!!p?.g.visible;
  if(!m.visible)continue;
  const foot=p.foot[i%2];
  foot.getWorldPosition(m.position);
  const height=Math.max(0,m.position.y-.025);
  m.position.y=.019;m.rotation.z=p.g.rotation.y+foot.rotation.y;
  m.scale.set(.266+height*.48,.474+height*.26,1);
  m.material.opacity=.67*Math.max(0,1-height*4.1);
 }
 for(let i=0;i<7;i++){
  const m=contacts[i],o=i===6?ball:players[i]?.g;
  m.visible=!!o?.visible;
  if(!m.visible)continue;
  m.position.set(o.position.x,.018,o.position.z);
  if(i===6){
   const y=o.position.y;
   m.visible=y<2.6;
   m.material.opacity=.8/(1+1.6*y);
   m.scale.setScalar(.32+y*.27)
  }else{
   const h=Math.min(o.footHeight||0,1);
   m.scale.set(1.23,.68,1);
   m.material.opacity=.58-.33*h
  }
 }
}

// A single indexed mesh of round cords. Shared knot positions drive both
// families of diagonals. Only the vertex buffer changes during a swish.
function weaveNet(){
  const {edges,rest,deform}=CourtNet.weave(),colors=[],indices=[],sides=6;
  for(const [a,b] of edges){
    const base=colors.length/3;
    for(let i=0;i<sides;i++){
      const n=base+i*2,m=base+(i+1)%sides*2;
      indices.push(n,m,n+1,n+1,m,m+1);
      const light=.76+.24*Math.cos(i*2*Math.PI/sides);
      for(const j of [a,b])colors.push(light*.92,light*.96,light);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setIndex(indices);
  geo.setAttribute('position',new T.BufferAttribute(new Float32Array(colors.length),3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
  mesh.frustumCulled=false;
  const live=rest.slice(),start=V(),end=V(),dir=V(),normal=V(),binormal=V();
  const offsets=Array.from({length:sides},(_,i)=>[Math.cos(i*Math.PI/3)*.005,Math.sin(i*Math.PI/3)*.005]);
  function update(){
    let n=0;
    const pos=geo.attributes.position;
    for(const [a,b] of edges){
      start.fromArray(live,3*a);end.fromArray(live,3*b);
      dir.subVectors(end,start).normalize();
      normal.copy(start).setY(0).normalize();binormal.crossVectors(dir,normal).normalize();
      normal.crossVectors(binormal,dir);
      for(const [u,v] of offsets){
        const x=normal.x*u+binormal.x*v,y=normal.y*u+binormal.y*v,z=normal.z*u+binormal.z*v;
        pos.setXYZ(n++,start.x+x,start.y+y,start.z+z);
        pos.setXYZ(n++,end.x+x,end.y+y,end.z+z);
      }
    }
    pos.needsUpdate=true;
  }
  mesh.userData={rest,live,update,deform};update();return mesh;
}

const build = () => {
  ramp = new T.DataTexture(new Uint8Array([88, 88, 88, 255, 176, 176, 176, 255, 255, 255, 255, 255]), 3, 1); ramp.magFilter = ramp.minFilter = T.NearestFilter; ramp.needsUpdate = true;
  scene.fog = new T.Fog('#c8604a', 26, 95);
  const sky = new T.Mesh(new T.SphereGeometry(120, 24, 16), new T.ShaderMaterial({ side: T.BackSide, fog: false, depthWrite: false, vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p;void main(){float y=p.y;float s=max(0.,dot(p,normalize(vec3(-.32,.1,-1.))));vec3 c=mix(vec3(1.,.47,.2),vec3(.74,.25,.27),smoothstep(-.02,.2,y));c=mix(c,vec3(.13,.2,.27),smoothstep(.14,.52,y));c=mix(c,vec3(.04,.09,.13),smoothstep(.45,1.,y));c+=vec3(1.,.55,.2)*pow(s,14.)*.35;c=mix(c,vec3(1.,.87,.6),smoothstep(.9925,.9935,s));gl_FragColor=vec4(c,1.);}' })); scene.add(sky);
  dusk=sky;scene.add(new T.HemisphereLight('#a8c4d8', '#7a3a2a', .62)); sun = new T.DirectionalLight('#ffd6a4', .82); sun.position.set(-7, 9, -13); sun.target.position.set(0, 0, 5); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 40 }); sun.shadow.bias = -.002; sun.shadow.normalBias = .02; scene.add(sun, sun.target);
  const rim = new T.DirectionalLight('#b1dfff', .59); rim.position.set(6, 5, 14); scene.add(rim);
  const keyLight=new T.DirectionalLight('#ffe5c7',.56);
  keyLight.position.set(-5.4,6,6.8);scene.add(keyLight);
  /* painted court, x -12..12, z -4..20 */
  const px = 2048 / 24, X = x => (x + 12) * px, Z = z => (z + 4) * px, ft = tex(2048, 2048, (c, w) => {
    c.fillStyle = '#3a3739'; c.fillRect(0, 0, w, w); c.fillStyle = '#17324a'; c.fillRect(X(-7.6), Z(-1.6), 15.2 * px, 14 * px); c.save(); c.beginPath(); c.rect(X(-7.6), Z(-1.6), 15.2 * px, 14 * px); c.clip();
    c.fillStyle = '#e4431d'; c.beginPath(); c.arc(X(0), Z(0), 6.75 * px, 0, 7); c.fill(); c.fillStyle = '#f0b429'; c.beginPath(); c.moveTo(X(-7.6), Z(7)); c.lineTo(X(-1), Z(12.4)); c.lineTo(X(-7.6), Z(12.4)); c.fill(); c.fillStyle = '#f2efe9'; c.beginPath(); c.moveTo(X(7.6), Z(5.2)); c.lineTo(X(7.6), Z(6.4)); c.lineTo(X(1.6), Z(12.4)); c.lineTo(X(.4), Z(12.4)); c.fill();
    c.save(); c.translate(X(0), Z(10.1)); c.fillStyle = '#f2efe9aa'; c.textAlign = 'center';
    c.font = '400 55px Anton,Impact,sans-serif'; c.fillText('GHOST COURT', 0, 0, 3.15 * px); c.restore();
    c.fillStyle = '#17324a'; c.fillRect(X(-2.45), Z(-1.6), 4.9 * px, 5.8 * px); c.restore();
    c.strokeStyle = '#f2efe9'; c.lineWidth = 9; c.strokeRect(X(-7.6), Z(-1.6), 15.2 * px, 14 * px); c.strokeRect(X(-2.45), Z(-1.6), 4.9 * px, 5.8 * px); c.beginPath(); c.arc(X(0), Z(4.2), 1.8 * px, 0, Math.PI); c.moveTo(X(-6.6), Z(-1.6)); c.lineTo(X(-6.6), Z(1.4)); c.arc(X(0), Z(0), 6.75 * px, Math.PI - .21, .21, true); c.lineTo(X(6.6), Z(-1.6)); c.stroke();
    for (let i = 0; i < 9000; i++) { c.fillStyle = rnd() > .5 ? '#ffffff0b' : '#00000018'; const s = 1 + rnd() * 5; c.fillRect(rnd() * w, rnd() * w, s, s); } c.strokeStyle = '#2b292b66'; for (let i = 0; i < 130; i++) { c.lineWidth = 1 + rnd() * 4; const x = rnd() * w, y = rnd() * w; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (rnd() - .5) * 150, y + (rnd() - .5) * 90); c.stroke(); }
    c.strokeStyle = '#1b191b50'; c.lineWidth = 2; for (let i = 0; i < 7; i++) { let x = rnd() * w, y = rnd() * w; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 9; k++) c.lineTo(x += (rnd() - .5) * 130, y += (rnd() - .3) * 90); c.stroke(); } });
  const floor = new T.Mesh(new T.PlaneGeometry(24, 24), new T.MeshPhongMaterial({map:ft,shininess:32,specular:0x030304})); floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, 8); floor.receiveShadow = true; scene.add(floor);court=floor;
  buildShadows();
  const first=scene.children.length;
  /* low walls with graffiti, fence, posts */
  const wall = (w, x, z, ry, word, col) => { const m = new T.Mesh(new T.PlaneGeometry(w, 1.15), new T.MeshLambertMaterial({ map: tex(2048, 128, (c, W0, H0) => { c.fillStyle = '#7b4a40'; c.fillRect(0, 0, W0, H0); c.fillStyle = '#653a33'; for (let y = 0; y < 8; y++) for (let k = 0; k < 40; k++) if ((k * 7 + y * 3) % 5 < 2) c.fillRect(k * 52 + (y % 2) * 26, y * 16, 49, 13); c.fillStyle='#101e37af';c.fillRect(0,0,W0,H0);
  for(let u=0;u<W0;u+=64){
    c.fillStyle=u%128?'#ff7b344f':'#327c9c60';c.beginPath();c.moveTo(u,128);c.lineTo(u+106,0);c.lineTo(u+76,0);c.fill()
  }
  c.font = '400 italic 82px Anton,Impact,sans-serif'; c.lineWidth = 12; c.lineJoin = 'round'; for (let k = 0; k < 4; k++) { c.strokeStyle = '#17120f'; c.fillStyle = col[k % col.length]; c.strokeText(word[k % word.length], 100 + k * 510, 100); c.fillText(word[k % word.length], 100 + k * 510, 100); } }) })); m.userData.boundary=true;m.position.set(x, .575, z); m.rotation.y = ry; m.receiveShadow = true; scene.add(m); };
  const words = ['NO MISS','GHOST','ON BEAT','SWISH'], cols = ['#f2efe9', '#f0b429', '#4fb3d9', '#ff5a2e'];
  wall(19, 0, -2.6, 0, words, cols); wall(19, 0, 13.6, Math.PI, words, cols); wall(16.2, -9.5, 5.5, Math.PI / 2, words, cols); wall(16.2, 9.5, 5.5, -Math.PI / 2, words, cols);
  const fence = tex(64, 64, c => { c.strokeStyle = '#d9d3cc'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 0); c.lineTo(64, 64); c.moveTo(64, 0); c.lineTo(0, 64); c.stroke(); }), dark = new T.MeshLambertMaterial({ color: '#2a2729' });
  for (const [w, x, z, ry] of [[19, 0, -2.6, 0], [19, 0, 13.6, 0], [16.2, -9.5, 5.5, Math.PI / 2], [16.2, 9.5, 5.5, Math.PI / 2]]) { const t = fence.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(w * 5, 14); const m = new T.Mesh(new T.PlaneGeometry(w, 2.8), new T.MeshBasicMaterial({ map: t, transparent: true, side: T.DoubleSide, opacity: .21, depthWrite: false })); m.position.set(x, 2.55, z); m.rotation.y = ry; scene.add(m); for (let k = 0; k <= 4; k++) { const o = new T.Mesh(new T.CylinderGeometry(.045, .045, 4, 8), dark), d = (k / 4 - .5) * w; o.position.set(ry ? x : x + d, 2, ry ? z + d : z); scene.add(o); } const r = new T.Mesh(new T.CylinderGeometry(.035, .035, w, 8), dark); r.position.set(x, 3.95, z); r.rotation.set(ry ? Math.PI / 2 : 0, 0, ry ? 0 : Math.PI / 2); scene.add(r); }
  district();
  const street=scene.children.slice(first);
  /* hoop */
  const steel = toon('#2a2729'), red = toon('#ff4a1c'), pole = mesh(new T.CylinderGeometry(.09, .11, 3.5, 14), steel, scene); pole.position.set(0, 1.75, -1.75); const armB = mesh(limbGeo(.06, .06), steel, scene); span(armB, V(0, 3.4, -1.75), V(0, 3.3, -.45));
  // Laminated glass, enamel target and padded lower frame.
  const glass=tex(512,300,(c,w,h)=>{
    const pane=c.createLinearGradient(0,0,180,h);
    pane.addColorStop(0,'#b3d6e28f');pane.addColorStop(.55,'#8ab2cf55');pane.addColorStop(1,'#53759b99');
    c.fillStyle=pane;c.fillRect(0,0,w,h);
    for(const x of [104,144,412]){
      c.fillStyle='#f0fcff22';c.beginPath();c.moveTo(x,0);c.lineTo(x+26,0);c.lineTo(x-102,h);c.lineTo(x-128,h);c.fill();
    }
    for(const [color,width] of [['#172842',24],['#fffdf5',14]]){
      c.strokeStyle=color;c.lineWidth=width;c.strokeRect(176,128,160,122);c.strokeRect(12,12,w-24,h-24);
    }
    c.fillStyle='#ffffff';c.font='italic 900 34px Helvetica';c.fillText('GC',34,68);
    c.fillStyle='#152a42';c.fillRect(0,h-19,w,19);
    c.fillStyle='#effaff';c.font='italic 900 16px Helvetica';c.fillText('3×3',437,64);
    c.fillStyle='#d2eafb';c.fillRect(38,75,49,2);
    c.fillStyle='#e7fcff48';for(const x of [24,480])c.fillRect(x,23,5,248);
  });
  const bb=new T.Mesh(new T.PlaneGeometry(1.83,1.07),new T.MeshBasicMaterial({map:glass,side:T.DoubleSide,transparent:true,depthWrite:false}));
  bb.position.set(0,3.43,-.375);scene.add(bb);
  // The hall lights slide across the pane as the camera moves.
  const sheen=new T.Mesh(bb.geometry,new T.MeshStandardMaterial({color:'#56667c',roughness:.16,metalness:1,transparent:true,blending:T.AdditiveBlending,depthWrite:false,envMapIntensity:.62}));
  sheen.position.copy(bb.position);sheen.position.z+=.004;sheen.renderOrder=1;scene.add(sheen);
  // Edge-lit acrylic. Only visible for a made shot, behind the rim.
  const led=tex(512,300,(c,w,h)=>{
    c.strokeStyle=c.shadowColor='#fff';c.shadowBlur=14;c.lineWidth=7;
    c.strokeRect(10,10,w-20,h-20);
    c.lineWidth=2;c.strokeRect(18,18,w-36,h-36);
  });
  boardLight=new T.Mesh(bb.geometry,new T.MeshBasicMaterial({map:led,transparent:true,side:T.DoubleSide,depthWrite:false}));
  boardLight.renderOrder=2;boardLight.visible=false;boardLight.position.copy(bb.position);boardLight.position.z+=.006;scene.add(boardLight);
  const bumper=mesh(new T.BoxGeometry(1.855,.086,.084),toon('#203750'),scene);bumper.position.set(0,2.93,-.4);
  const ring = mesh(new T.TorusGeometry(.235,.018,12,56),new T.MeshStandardMaterial({color:'#ff4813',roughness:.3,metalness:.42,envMapIntensity:.9,emissive:0x521000}),scene); ring.rotation.x = Math.PI / 2; ring.position.copy(RIM); hoop = ring; const br = mesh(new T.BoxGeometry(.14, .06, .16), red, scene); br.position.set(0, 3.04, -.31);
  CourtCraft.fixture(scene,ring);
  net=weaveNet();net.position.copy(RIM);scene.add(net);
  const sound=scene.children.length;
  /* speakers and the five light tubes: one per layer of the track */
  const TC = ['#ff3d14', '#f0b429', '#f2efe9', '#4fb3d9', '#ff5fa0']; for (const s of [-1, 1]) for (let k = 0; k < 2; k++) { const b = mesh(new T.BoxGeometry(1.25, 1.25, .8), steel, scene); b.position.set(s * 3.6, .63 + k * 1.27, -1.7); const w = mesh(new T.CylinderGeometry(.44, .34, .1, 28), toon('#5a5457'), scene, false); w.rotation.x = Math.PI / 2; w.position.set(s * 3.6, .63 + k * 1.27, -1.27); const d = mesh(ballGeo(.14), toon('#f0b429'), w, false); d.position.y = .02; woof.push(w); }
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { const o = new T.Mesh(new T.CylinderGeometry(.05, .05, 1, 10), new T.MeshBasicMaterial({ color: TC[i] })); o.position.set(s * (4.7 + i * .55), 1, -2.3); o.userData = { i }; scene.add(o); tubes.push(o); }
  /* crew along the fence */
  const crew = tex(1024, 512, (c) => { for (let i = 0; i < 6; i++) { const x = 85 + i * 170, s = .90 + (i * 37 % 10) / 62; c.save(); c.translate(x, 510); c.scale(s, s); c.fillStyle = c.strokeStyle = '#1a1318'; c.lineCap = 'round'; c.lineWidth = 34; c.beginPath(); c.moveTo(-20, -180); c.lineTo(-27, -14); c.moveTo(20, -180); c.lineTo(28, -14); c.stroke(); c.beginPath(); c.roundRect(-44, -345, 88, 180, 26); c.fill();c.fillRect(-15,-372,30,39);c.fillRect(-30,-20,20,20);c.fillRect(20,-20,20,20);
    c.fillStyle=['#382535','#242039','#2c2230'][i%3];
    c.beginPath();c.roundRect(-43,-338,86,142,24);c.fill();
    c.fillStyle='#edb97570';c.font='bold 50px Helvetica';c.textAlign='center';c.fillText([4,12,8,6,9,23][i],0,-247);
    c.fillStyle='#1a1318'; c.lineWidth = 23; c.beginPath(); c.moveTo(-36, -318); i % 2 ? c.lineTo(-62, -400) : c.lineTo(-58, -235); i % 2 && c.lineTo(-40, -455); c.moveTo(36, -318); i % 3 ? c.lineTo(62, -250) : (c.lineTo(64, -385), c.lineTo(46, -450)); c.stroke(); c.beginPath(); c.ellipse(0, -388, 28, 34, 0, 0, 7); c.fill(); if (i % 3 === 1) { c.beginPath(); c.arc(0, -402, 46, 0, 7); c.fill(); } if (i % 3 === 0) { c.fillRect(-30, -424, 62, 18); c.fillRect(10, -416, 40, 9); } if (i % 3 === 2) { c.beginPath(); c.roundRect(-38, -425, 76, 80, 34); c.fill(); } if (i % 2) { c.fillStyle = '#ffe9b8'; c.fillRect(-52, -478, 20, 32); } c.restore(); } });
  crowd = []; for (let i = 0; i < 26; i++) { const g = new T.PlaneGeometry(.68, 2.05), k = i * 5 % 6, uv = g.attributes.uv; for (let j = 0; j < 4; j++) uv.setX(j, (uv.getX(j) + k) / 6); const m = new T.Mesh(g, new T.MeshBasicMaterial({ map: crew, transparent: true, alphaTest: .4 })); const side = i % 13; if (side < 7) { m.position.set((side - 3) * 2.1 + (i > 12 ? .9 : 0), 1, 12.9 - (i > 12 ? .35 : 0)); m.rotation.y = Math.PI; } else { const s = i > 12 ? 1 : -1; m.position.set(s * 8.9, 1, 2.2 + (side - 7) * 1.75); m.rotation.y = -s * Math.PI / 2; } m.userData.k = rnd() * 6; crowd.push(m); scene.add(m); }
  /* floodlights */
  for (const [x, z] of [[-8.8, -2.2], [8.8, -2.2], [-8.8, 13.2], [8.8, 13.2]]) { const o = mesh(new T.CylinderGeometry(.08, .1, 7.5, 10), steel, scene, false); o.position.set(x, 3.75, z); const l = new T.Mesh(new T.BoxGeometry(1.1, .5, .2), new T.MeshBasicMaterial({ color: '#fff3d0' })); l.position.set(x, 7.5, z); l.lookAt(0, 0, 5); scene.add(l); const cg = new T.ConeGeometry(2.6, 9, 24, 1, true); cg.translate(0, -4.5, 0); cg.rotateX(-Math.PI / 2); const cm = new T.Mesh(cg, new T.MeshBasicMaterial({ color: '#ffdf9e', transparent: true, opacity: .05, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false })); cm.position.copy(l.position); cm.lookAt(0, 0, 5); cones.push(cm); }
  lens=CourtLens(T,gl);future=CourtFuture({scene,gl,tex,lens});lens.polish(floor.material,future.floor);
  arena=CourtArena({scene,floor,sun,tex,street,extras:scene.children.slice(sound)});
  /* leather with pebbles and eight panels; the last ball of a match is gold */
  const leather=(...tints)=>CourtCraft.leather(tex,...tints);
  skins = [leather('#d35b1b','#a8410f','#f58036'),leather('#e3ab1c','#ab7708','#ffe178'),leather('#ff8421','#c6400e','#ffba50')];
  const bg=new T.SphereGeometry(.122,48,32),grain=leather();
  ball = mesh(bg,new T.MeshStandardMaterial({map:skins[0],bumpMap:grain,bumpScale:.0016,roughness:.56,metalness:0,envMapIntensity:.3}),scene); gball = mesh(bg, ghostMat, scene);
  for (let i = 0; i < 16; i++) { const o = new T.Mesh(ballGeo(.1), new T.MeshBasicMaterial({ color: i % 2 ? '#ff7a2a' : '#ffc64a', transparent: true, opacity: .5 * (1 - i / 16), blending: T.AdditiveBlending, depthWrite: false })); o.scale.setScalar(1 - i / 20); o.visible = false; scene.add(o); trail.push(o); }
  const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(270), 3)); sparks = new T.Points(sg, new T.PointsMaterial({ color: '#ffd77a', size: .041, map: tex(32, 32, c => { const g = c.createRadialGradient(16, 16, 2, 16, 16, 16); g.addColorStop(0, '#fff'); g.addColorStop(.5, '#fffc'); g.addColorStop(1, '#fff0'); c.fillStyle = g; c.fillRect(0, 0, 32, 32); }), transparent: true, blending: T.AdditiveBlending, depthWrite: false })); sparks.frustumCulled = false; sparks.userData = Array.from({ length: 90 }, () => { const a = rnd() * 6.283, s = 1 + rnd() * 3.4; return [Math.cos(a) * s, rnd() * 4.4 - .4, Math.sin(a) * s]; }); scene.add(sparks); flash = new T.PointLight('#ffb35a', 0, 9); flash.position.copy(RIM); scene.add(flash);
};
// What the floor may mirror: everything but the floor, its soft shadows and the ink outlines.
const reflectable=()=>lens.show(scene,o=>o===court||contacts.includes(o)||o.material===inkMat||o.userData.under);
/* A fast ball flattens where it lands and rings back to round. The matrix is built by hand for that
   moment only: turn first, then squeeze along the contact, whatever way the ball is spinning. */
const dent={},pressAt=V(),presser=new T.Matrix4(),turned=new T.Matrix4();let dropSpeed=0,lastY=0;
function press(path,u,dt,calm){
 let n=null,k=0;
 if(path){path.squeeze?.(u,dent);if(dent.n){n=dent.n;k=dent.amount}}
 else if(dt>0){
  dropSpeed=Math.max(dropSpeed*Math.exp(-dt*7),Math.abs(ball.position.y-lastY)/dt);
  const near=1-(ball.position.y-BallSim.BALL)/.055;
  if(near>0&&near<=1.4&&dropSpeed>1.2){n=[0,1,0];k=Math.min(.15,dropSpeed*.022)*Math.min(1,near)}
 }
 lastY=ball.position.y;
 if(!n||calm||Math.abs(k)<.004){ball.matrixAutoUpdate=true;return}
 const [x,y,z]=n,s=-k,w=k*.45;   // shorter along the contact, a little wider across it
 presser.set(1+w+(s-w)*x*x,(s-w)*x*y,(s-w)*x*z,0,(s-w)*x*y,1+w+(s-w)*y*y,(s-w)*y*z,0,(s-w)*x*z,(s-w)*y*z,1+w+(s-w)*z*z,0,0,0,0,1);
 turned.makeRotationFromQuaternion(ball.quaternion);
 pressAt.copy(ball.position).addScaledVector(V(x,y,z),-Math.max(0,k)*BallSim.BALL);
 ball.matrixAutoUpdate=false;ball.matrix.copy(presser).multiply(turned).setPosition(pressAt);ball.matrixWorldNeedsUpdate=true;
}
const show=(s,g)=>lens.render(scene,cam,{t:s.t,calm:s.calm,gloss:future.open?.62:arena.shine,rough:future.open?.7:1.7,glow:future.open?.24:.3,cool:future.open?1:0});
const shot = (pos, look, fov) => { cam.position.copy(pos); cam.fov = fov; cam.updateProjectionMatrix(); cam.lookAt(look); };
/* the net: every knot is pushed out of the ball's way, dragged down with it, and whips back up after */
const knots = (u, list) => { const data=net.userData,{rest,live:a}=data;
  const active=list.some(f=>f.through!=null&&u>=f.through-.06/f.seconds&&u<f.through+1.09/f.seconds);
  if(!active&&!data.moving)return;
  data.moving=active;a.set(rest);
  if(!active){data.update();return}
  for(const f of list)data.deform(f,u,a);
  data.update(); };
/* the steel rings after a hard touch */
const shake = (u,list)=>{
 const a=Finish.hinge(u,list),arm=.235;
 hoop.position.set(0,RIM.y-arm*Math.sin(a),arm*(Math.cos(a)-1));
 hoop.rotation.x=Math.PI/2+a;net.position.copy(hoop.position);net.rotation.x=a;
};
const fx = (u,res,list=[])=>{
  knots(u,list);shake(u,list);
  const path=list[0],on=res?.ok&&(res.pf||res.gold)&&path?.through!=null&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
  const k=on?(u-path.through)*path.seconds:1;
  boardLight.visible=on&&k>=0&&k<.63;
  if(boardLight.visible){
    boardLight.material.color.setHex(path.dunk?0x63ffe0:0xffc241);
    boardLight.material.opacity=.95*Math.sin(Math.PI*Math.sqrt(k/.63))**2;
  }
  sparks.visible=k>0&&k<.52;
  if(sparks.visible){
    const p=sparks.geometry.attributes.position;
    sparks.userData.forEach(([x,y,z],i)=>{
      const r=.233/Math.hypot(x,z)+k*.38;
      p.setXYZ(i,x*r,RIM.y+y*k*.44-2.9*k*k,z*r);
    });
    p.needsUpdate=true;sparks.material.opacity=.67*(1-k/.52)**2;
  }
  flash.intensity=sparks.visible?.72*Math.exp(-k*10):0;
};
const vibeLights = (s) => { const L = s.levels || [0, 0, 0, 0, 0], b = Math.pow(1 - s.beat, 2), sum = L.reduce((a, v) => a + v, 0) / 20; tubes.forEach(o => { const l = L[o.userData.i], h = .25 + l * .62 + (l ? b * .5 : 0); o.scale.y = h; o.position.y = h / 2; o.material.opacity = 1; }); woof.forEach(o => o.scale.setScalar(1 + b * .12 * (L[0] ? 1 : .35))); cones.forEach(o => o.material.opacity = .02 + sum * .06 + b * .05 * (L[1] ? 1 : 0)); city.color.setScalar(.93 + sum * .07 + (L[2] && !s.calm ? b * .035 : 0)); crowd.forEach(o => o.position.y = 1 + (s.calm ? 0 : Math.abs(Math.sin((s.t * 1.6667 + (o.userData.k > 3 ? .5 : 0)) * Math.PI)) * (.02 + sum * .22))); ghostMat.uniforms.t.value = s.t; };
/* The half court uses the same skeletons, net, collision physics and player face as the studio. */
const squad=[],markers=[];
let lastShot=null,trophy;
function cup(){
 const g=new T.Group();
 const gold=new T.MeshPhongMaterial({color:'#ffbe28',specular:'#ffefbc',shininess:30});
 const bronze=new T.MeshPhongMaterial({color:'#a65715',specular:'#ffbd7d',shininess:20});
 const part=(geo,m,y)=>{const a=new T.Mesh(geo,m);a.position.y=y;g.add(a);return a};
 part(new T.CylinderGeometry(.24,.28,.14,8),toon('#121e36'),.08);
 part(new T.CylinderGeometry(.18,.24,.055,8),gold,.172);
 const pts=[[.16,.19],[.11,.25],[.072,.42],[.12,.54],[.26,.68],[.28,.815],[.245,.84],[.208,.69],[0,.66]];
 part(new T.LatheGeometry(pts.map(([x,y])=>new T.Vector2(x,y)),40),gold,0);
 for(const dir of [-1,1]){
   const h=part(new T.TorusGeometry(.14,.024,8,36),gold,.687);
   h.position.x=dir*.255;h.scale.y=1.1;
 }
 part(new T.SphereGeometry(.21,36,24),gold,.997);
 for(let i=0;i<3;i++){const seam=part(new T.TorusGeometry(.21,.006,6,36),bronze,.997);seam.rotation.set(i===2?Math.PI/2:0,i*Math.PI/2,0)}
 g.position.set(-.115,0,5.19);g.scale.setScalar(.91);scene.add(g);return g;
}
function bench(){
  squad.splice(0).forEach(o=>o.free());
  markers.splice(0).forEach(o=>{scene.remove(o);o.material.dispose();o.geometry.dispose()});
  debris?.clear();me.g.visible=true;me.onCourt=false;lastShot=null;ball.material.emissive.setHex(0);
  trail.forEach((o,i)=>{o.visible=false;o.material.opacity=.5*(1-i/16)});
}
function setLeather(id){
  // Keep only one extra leather texture resident. Shared ghosts keep a neutral ball.

  if(id!==customID){
    customBall?.dispose();
    customBall=id?CourtCraft.leather(tex,...(id==='day'?['#f2743d','#b0305f','#ffe6a3']:Spotlight.items[id][4])):null;customID=id;
  }
}
function lineup(av,round,g){
  bench();if(trophy)trophy.visible=false;me.mood('focus');
  const alt=[1,0,1,1,2,3][av[3]],numbers=[4,8,11].filter(n=>n!==+av[5]);
  if(g?.network){
    me.g.visible=false;
    for(const slot of g.players){
      const p=new Player(slot?.av||av,[0,0,0],null,false,squad.length>=3,true);
      scene.add(p.g);squad.push(p);p.g.visible=false;
    }
  }else if(g?.exhibition){
    for(const a of g.people.slice(1)){
      const i=a.id,seed=i+round;
      const p=new Player([(seed*5+1)%6,(seed*3+i)%6,seed%5,i<4?av[3]:alt,i%2,a.no],[i%2,2,0],null,false,i>=4,true);
      scene.add(p.g);squad.push(p);p.g.visible=false;
    }
  }else for(let i=1;i<=5;i++){
    const leo=i===1&&g?.p?.journey?.choices[4]===1;
    const reserve=i===2&&round===25&&g?.p?.journey?.choices[9]>=0;
    const seed=leo?7:reserve?9:i+(i<3?1:round);
    if(leo||reserve)numbers[i-1]=[23,17,33].filter(n=>n!==+av[5])[i-1];
    const p=new Player([(seed*5+1)%6,(seed*3+i)%6,seed%5,i<3?av[3]:alt,i%2,i<3?numbers[i-1]:i*3],[i%2,2,0],null,false,i>=3,true);
    scene.add(p.g);squad.push(p)
  }
  for(const color of ['#ffda45','#4bffe4','#fa714a']){
    const o=new T.Mesh(new T.RingGeometry(.5,.57,48),new T.MeshBasicMaterial({color,side:T.DoubleSide}));
    o.rotation.x=-Math.PI/2;o.visible=false;scene.add(o);markers.push(o);
  }
  ghost.g.visible=gball.visible=false;trail.forEach(o=>o.visible=false);const equipped=(g?.p?.spotlight?.ball||g?.p?.night?.daily?.wear)&&customBall;ball.material.map=equipped||skins[2];ball.material.emissive.setHex(equipped?0x0b0b10:0x291000);ball.visible=true;
}
/* Frame the ball handler and the rim, independent of the player's distance from the arc.
   The wide lens remains available for reading off-ball movement. */
function courtCamera(g,aspect,focus,air,u,close,calm){
  const solo=g.mode==='handle',range=g.mode==='shoot',wide=aspect>1.3;
  const degrees=360/Math.PI;
  if(solo){
    shot(V(.012,.71,5.05),V(0,.936,7.65),Math.max(50,Math.atan(.349/aspect)*degrees));return;
  }
  if(range&&!close){
    // Reset only between reps. Stay behind the shooter through the release,
    // with room for both the backboard and the peak of a long shot.
    const back=focus.clone().setY(0).normalize(),right=V(back.z,0,-back.x);
    const eye=focus.clone().addScaledVector(back,4.1).addScaledVector(right,1.05).setY(3.2);
    const look=focus.clone().addScaledVector(back,-1.7).setY(2.07);
    shot(eye,look,Math.atan(Math.max(.61,.35/aspect))*degrees);return;
  }
  if(!close){
    // A lower, fixed half-court view. Reserve room for the shot apex and the
    // near edge of the ball carrier's ring independently of screen shape.
    const z=13.2,eye=V(0,4.7,z);
    const low=Math.atan2(eye.y,z-8.95),high=Math.atan2(eye.y-5.38,z-4.25);
    const tilt=(low+high)*.5;
    const field=Math.max(Math.tan((low-high)*.5)*1.055,.491/aspect);
    shot(eye,V(0,eye.y-Math.tan(tilt)*7, z-7),Math.atan(field)*degrees);return;
  }
  if(g.mode==='pass'){
    // Keep both wings and the open passing lane visible for the full drill.
    shot(V(0,3.3,12.75),V(0,1.4,6.75),Math.max(47,Math.atan(.558/aspect)*degrees));return;
  }
  const pos=focus.clone().setY(0),d=Math.max(.01,pos.length());
  const back=pos.clone().normalize(),right=V(back.z,0,-back.x);
  const a=clamp(aspect,.44,1),narrow=clamp((.69-a)/.25,0,1);
  // A cut above and to the side of the rim, always in front of the glass.
  if(air&&u>=.81&&!calm){
    const side=pos.x>0?-1:1;
    const distance=2.1+narrow*.55;
    const view=V(side*distance,4.48,1.42);
    const center=RIM.clone().lerp(ball.position,.38*(1-ease(clamp((u-.81)/.26,0,1))));
    center.y+=.04;
    const aim=V().subVectors(center,view).normalize(),toward=V().subVectors(ball.position,view);
    const z=Math.max(.1,toward.dot(aim));
    const across=V().crossVectors(aim,UP).normalize(),up=V().crossVectors(across,aim);
    const h=Math.max((Math.abs(toward.dot(across))+.18)/aspect,Math.abs(toward.dot(up))+.18);
    const minField=Math.max(wide?35:41,Math.atan(.31/a)*degrees);
    shot(view,center,clamp(Math.atan(h/z)*degrees,minField,88));return;
  }
  if(range&&!air&&!calm){
    const eye=pos.clone().addScaledVector(back,-2.62).addScaledVector(right,-.56).setY(1.34);
    shot(eye,pos.clone().setY(.96),Math.max(46,Math.atan(.36/aspect)*degrees));return;
  }
  const side=1.18-.66*narrow;
  const eye=pos.clone().addScaledVector(back,3.35+.5*narrow).addScaledVector(right,side).setY(2.42);
  const forward=Math.min(1.68,d*.34);
  const look=pos.clone().addScaledVector(back,-forward).addScaledVector(right,.06).setY(1.52);
  let fov=wide?57:58+5*narrow;
  if(air){
    const k=ease(clamp((u-.05)/.43,0,1));
    look.lerp(ball.position,k*.84);
    fov+=k*4;
  }
  shot(eye,look,fov);
}

// The drill camera faces the player. Local +X is screen right here.
function handlePose(g,calm){
  const h=g.handles,t=g.elapsed,dir=g.hand,prev=g.oldHand||dir;
  const u=clamp((t-(g.handAt??-1))/.4,0,1),k=ease(u),dip=Math.sin(Math.PI*u);
  const legs=h.action==='L',fake=h.action==='I',height=g.dribbleHeight;
  const shift=lerp(prev,dir,k),feint=fake?dir*dip:0;
  const x=.49*shift-.41*feint,y=.122+.82*height,z=.40-(legs?.43:0)*dip+.07*feint*dir;
  const split=legs?.225*dip:0,weight=.085*shift-.16*feint;
  const bend=.145+.06*(1-height)+.04*dip;
  const hands=s=>{
    const active=s===dir?k:1-k;
    const reach=prev===dir?+(s===dir):active;
    const follow=(fake?.205:.12)*dip;
    return [s*(.42+.07*reach-follow),lerp(1.285+.05*dip,1.242-.225*(1-height),reach),lerp(.42,.39-(legs?.39*dip:0),reach)];
  };
  const pose={...P.idle,tap:dir,c:bend,l:.19+.14*dip,tw:.22*shift-.45*feint,roll:-.08*shift+.19*feint,turn:-.17*shift+.28*feint,nod:.035*(1-height),
    fL:[.33-weight,0,.03+dir*split],fR:[-.33-weight,0,-.04-dir*split],hL:hands(1),hR:hands(-1)};
  me.g.position.x=-weight;me.g.rotation.y=Math.PI;
  me.pose(pose);
  ball.position.set(x,y,z).applyMatrix4(me.g.matrixWorld);
  ball.rotation.set(t*4,shift*.7,-x*2.7);
  if(!calm&&dip>.05)for(let i=0;i<5;i++){
    const q=u-.045*(i+1);if(q<0)break;
    const wave=Math.sin(q*Math.PI),a=lerp(prev,dir,ease(q));
    const bx=.49*a-(fake?.41*dir*wave:0);
    const by=q<.5?h.startHeight*(1-4*q*q):1-4*(1-q)**2;
    const o=trail[i];o.visible=true;o.material.opacity=.26*(1-i/5)*dip;
    o.position.set(bx,.122+.82*by,.4-(legs?.43:0)*wave).applyMatrix4(me.g.matrixWorld);
  }
}

function savePlayers(){
  const players=[me,...squad].map(p=>({pos:p.g.position.clone(),stride:p.stride,onCourt:p.onCourt}));
  return {players,lastShot,position:ball.position.clone(),rotation:ball.quaternion.clone()};
}
function restorePlayers(frame){
  lastShot=frame.lastShot;ball.position.copy(frame.position);ball.quaternion.copy(frame.rotation);
  [me,...squad].forEach((p,i)=>{
    const a=frame.players[i];
    p.g.position.copy(a.pos);p.stride=a.stride;p.onCourt=a.onCourt;
  });
}
function introduce(g,q){
  const view=Object.create(g);
  view.intro=ease(q);view.elapsed=q*2.25;
  halfCourt(view,0,false,null);
}
// Sparks and dust where the ball touches iron, glass or floor.
let debris;
// A single instanced mesh, evaluated once per attempt in court coordinates.
let flightDots;
function showPath(flight){
 if(!flightDots||flightDots.parent!==scene){
  flightDots=new T.InstancedMesh(new T.SphereGeometry(1,8,6),new T.MeshBasicMaterial({fog:false}),27);
  const line=new T.BufferGeometry();
  line.setAttribute('position',new T.BufferAttribute(new Float32Array(27*3),3));
  const trace=new T.Line(line,new T.LineBasicMaterial({color:'#fff8ca',transparent:true,opacity:.58,depthWrite:false}));
  trace.frustumCulled=flightDots.frustumCulled=false;flightDots.add(trace);scene.add(flightDots);
 }
 flightDots.visible=true;
 const {path,at}=flight;
 if(flightDots.userData.path===path)return;
 flightDots.userData.path=path;
 const pos=V(),m=new T.Matrix4(),col=new T.Color(),count=flightDots.count;
 const end=Math.min(1.68/path.seconds,(path.through??path.ev[0]?.u??1)+.26);
 const positions=flightDots.children[0].geometry.attributes.position;
 const source={position:pos};
 for(let i=0;i<count;i++){
  const u=lerp(.08,end,i/(count-1)),radius=i%4===0?.033:.018;
  arc(source,at,u,path,false);
  positions.setXYZ(i,pos.x,pos.y,pos.z);
  flightDots.setMatrixAt(i,m.makeScale(radius,radius,radius).setPosition(pos));
  flightDots.setColorAt(i,col.set(u>(path.through??path.ev[0]?.u??1)?'#ffbb5c':i%4?'#98ffe6':'#fffbe6'));
 }
 positions.needsUpdate=flightDots.instanceMatrix.needsUpdate=flightDots.instanceColor.needsUpdate=true;
}
function halfCourt(g,dt,close,map){
  const pool=[me,...squad],ps=g.network?g.order.map(i=>squad[i]):g.exhibition?g.active.map(i=>pool[i]):pool;
  if(g.exhibition)for(const row of g.order){const sub=pool[row[3]];sub.g.visible=false;sub.onCourt=false}
  const off=3*g.attack,def=3-off,owner=off+g.shooter;
  const t=g.elapsed,ui={t,beat:t*1.6667%1,levels:[2,2,1,0,0],calm:matchMedia('(prefers-reduced-motion: reduce)').matches};
  const solo=g.mode==='handle',range=g.mode==='shoot',pass=g.mode==='pass',air=g.phase==='air',u=g.time/(g.flight?.path?.seconds??BallSim.SEC);
  const driving=g.phase==='drive',driveTime=g.time;
  const ph=Math.max(0,g.dribbleCycle%1),bounce=CourtMotion.dribble(ph);
  const dunk=air&&g.flight.path?.dunk,layup=air&&g.flight.path?.layup;
  const target=g.recipients[g.side<0?0:1],aiPass=!g.exhibition&&g.attack&&g.lastPass&&g.plan==='kick'&&g.shooter===0;
  const passer=g.phase==='pass'||aiPass,clear=g.phase==='clear';
  const dot=(id,k)=>{const a=ps[k].g;const m=markers[id];m.visible=a.visible;m.position.copy(a.position);m.position.y=.028;m.scale.setScalar(1+.05*Math.sin(t*7))};
  markers.forEach(o=>o.visible=false);vibeLights(ui);
  const gather=g.loose&&(g.phase==='board'||clear);
  const inbound=gather&&g.time<.36;
  const catcher=clear?off+1:off;
  const dribbling=solo||(!passer&&!clear&&!gather&&['live','drive','board','catch'].includes(g.phase));
  const catching=g.phase==='live'&&g.time<.14&&!g.drive&&(g.lastPass||g.how==='clear'||g.how==='check');
  const impact=g.intro==null&&dribbling&&!catching&&g.floorImpact(dt);
  if(impact)Beat.hit('floor',false,impact);
  const switchTime=ease(clamp((t-(g.handAt??-1))/.4,0,1));
  const across=lerp(g.oldHand||-g.side,g.hand||-g.side,switchTime);
  const ballSide=g.drive&&(!g.attack||g.exhibition)&&g.how!=='board'?across:-g.side;
  const plant=driving?Math.sin(switchTime*Math.PI):0;
  const split=g.throughLegs?plant:0;
  const qDrive=driveTime/.2,priorHeight=CourtMotion.dribble(((g.handAt??0)*1.65+.5)%1);
  const height=driving&&qDrive<2?(qDrive<1?priorHeight*(1-qDrive*qDrive):1-(2-qDrive)**2):bounce;
  const dribbleY=BallSim.BALL+.91*height;
  const dribbleX=-.534*ballSide;
  const from=passer?off+g.lastPass.from:off+1,to=passer?off+g.lastPass.to:off;
  const passTime=clear?g.time-.69:aiPass?g.posTime-g.delay*.44:g.time;
  const passSpan=clear?.73:aiPass?.38:(g.lastPass?.duration??.42);
  for(let i=0;i<6;i++){
    const p=ps[i],a=p.g,j=i%3,guard=i>=def&&i<def+3;
    a.visible=g.network?j<g.size:(solo||range)?i===0:!pass||i!==def;
    if(!a.visible)continue;
    let [x,z]=g.pos[j];
    const has=i===owner,mark=guard&&j===g.shooter;
    const reaction=air&&g.flight.scored&&g.flight.ok;
    const blink=!ui.calm&&(t+i*.69+.43)%(3.4+i*.18)<.102;
    const missed=air&&!g.flight.ok&&u>.78;
    p.mood(reaction?(guard?'miss':'win'):missed&&has?'miss':air&&(has||mark)?'flight':
      blink?'blink':has||mark?'focus':'neutral');
    if(guard){
      const offset=j===target&&!g.attack&&!g.exhibition?2.45:1.04;
      z-=offset;x*=.84;
      if(mark){
        if(!close){
          // Keep the on-ball defender clear of the handler in projection.
          const side=Math.abs(g.pos[j][0])>1.8?-Math.sign(g.pos[j][0]):g.attack?(g.read||g.side):-g.side;
          x=g.pos[j][0]+side*.80;
          z=Math.max(.65,g.pos[j][1]-1.45-g.open*.48);
        }else{
          const d=Math.hypot(...g.pos[j])||1,dx=g.pos[j][0]/d,dz=g.pos[j][1]/d;
          const slide=.66+(g.attack?g.read*.28:-g.side*.19);
          const gap=Math.min(d-.6,1.42+g.open*.65);
          x=g.pos[j][0]-gap*dx+slide*dz;z=g.pos[j][1]-gap*dz-slide*dx;
        }
      }
    }
    if(guard&&!g.attack&&!g.network&&!g.exhibition&&!g.studio&&g.cover45>=0&&g.phase==='live'){
      if(mark&&g.cover45===0)z+=.29;
      if(!mark&&g.cover45===1){x*=.89;z+=.36}
      if(mark&&g.cover45===2){x-=.22*g.side;z-=.25}
    }
    if(mark&&(dunk||layup)){
      const step=ease(clamp(g.time/.58,0,1));
      x=lerp(x,layup?-.48*g.flight.path.side:g.pos[j][0]*.39-g.side*1.03,step);z=lerp(z,.91,step);
    }
    if(g.studio){
      if(mark){
        if(g.stuffed){x=g.pos[j][0]*.89;z=g.pos[j][1]-.78}
        if(g.screened){x+=.65*g.side;z+=.55}
        if(g.tape.king===3&&!g.open)z+=.57;
        if(g.cover)x+=g.cover*.8;
      }
      if(!guard&&j===g.shooter+1&&g.screened){
        const roll=ease(clamp((t-g.pickAt-.55)/.86,0,1));
        x=lerp(g.pos[g.shooter][0]-.9,g.lastPass?.lob?g.pos[j][0]:x,roll);
        z=lerp(g.pos[g.shooter][1]-1.12,z,roll);
      }
    }
    if(!has&&!mark){x+=.14*Math.sin(t*2+j);z+=.18*Math.cos(t*2+j)}
    if(clear&&i===off+1){
      const k=ease(clamp((g.time-.73)/1.62,0,1));x=lerp(-.65,x,k);z=lerp(1.05,z,k)
    }
    // Wings cut to the glass while the shot is in the air. Let the
    // rebounder move toward the actual carom instead of a fixed spot.
    if((air||g.phase==='tip')&&!g.training&&!has&&!mark){
      const k=air?ease(clamp((g.time-.4)/1.26,0,1)):1;
      const spot=g.flight.path?.drop;
      x=lerp(x,clamp((spot?.x||0)*.62,-2,2)+(j===1?-1:1)*(guard?.77:1.65),k);
      z=lerp(z,clamp(spot?.z||0,.25,3)+(guard?.52:1.44),k);
    }
    if(gather&&i===catcher){
      const spot=g.loose.path.drop;
      const k=ease(clamp((g.time-.22)/(clear?.51:.33),0,1));
      x=lerp(clamp(spot.x,-5.7,5.7),x,k);
      z=lerp(clamp(spot.z+.4,.48,6),z,k);
    }
    const stepX=x-a.position.x,stepZ=z-a.position.z;
    const distance=Math.hypot(stepX,stepZ);
    const desired=Math.min(7.5,Math.sqrt(40*distance));
    if(g.studio)p.speed=clamp(desired,Math.max(0,(p.speed||0)-dt*29),(p.speed||0)+dt*25);
    const speed=g.studio?p.speed:desired;
    const travel=has&&air||solo||range||t<=dt+.0001||!p.onCourt?1:Math.min(1,dt*speed/(distance||1));
    p.onCourt=true;
    const gait=g.studio?1+(g.tape.team[j]?.dna[0]??2)*.057-.114:1;
    p.stride=(p.stride||0)+Math.min(.85,distance*travel)*3.35*gait;
    a.position.lerp(V(x,0,z),travel);
    a.rotation.y=guard?Math.atan2(g.pos[j][0]-x,g.pos[j][1]-z):Math.atan2(-x,-z);
    if((passer||clear&&passTime>-.22)&&(i===from||i===to)){
      const target=ps[i===from?to:from].g.position;
      const direction=Math.atan2(target.x-a.position.x,target.z-a.position.z)-a.rotation.y;
      const k=ease(clamp((passTime+(clear?.22:0))/.14,0,1));
      a.rotation.y+=Math.atan2(Math.sin(direction),Math.cos(direction))*k*.73;
    }
    if(solo)continue;
    if(has&&air){
      if(g.replay&&g.flight.at)lastShot=g.flight;
      if(lastShot!==g.flight){
        lastShot=g.flight;
        a.updateMatrixWorld();
        const pos=a.position.clone(),f=pos.clone().negate().normalize(),r=V(-f.z,0,f.x);
        const hold=HELD.clone().applyMatrix4(a.matrixWorld);
        if((dunk||layup||u<=BallSim.LIFT)&&ball.position.distanceTo(hold)<1.32)hold.copy(ball.position);
        lastShot.at={p:pos,f,r,hold,local:a.worldToLocal(hold.clone())};
        lastShot.path??=BallSim.courtShot(pos.x,pos.z,lastShot);
      }
      if(layup){
        const {p:step,motion,right}=Layup.pose(g.time,x,z);
        a.position.set(step.x,0,step.z);a.rotation.y=step.angle;
        if(g.time<Layup.release+.09){
          const center=V();
          lastShot.path.at(u,center);
          if(u<.19)center.lerp(lastShot.at.hold,1-ease(clamp(u/.19,0,1)));
          const local=a.worldToLocal(center);
          const hand=motion[right?'hR':'hL'];
          const follow=ease(clamp((g.time-Layup.release)/.09,0,1));
          const s=right?-1:1;
          const raise=ease(clamp((g.time-.22)/.34,0,1));
          const contact=[local.x+s*.079*(1-raise),local.y-motion.y+.8*motion.c-.098*raise,local.z-.082+.044*raise];
          for(let k=0;k<3;k++)hand[k]=lerp(contact[k],hand[k],follow);
        }
        motion.leftWrist=!right;p.pose(motion);
      }else if(dunk){
        const d=Math.hypot(x,z),pose=Finish.pose(g.time,d,g.flight.path.handed);
        a.position.set(x*pose.r/d,0,z*pose.r/d);
        // Keep the outside palm on the ball through the gather, even off a low dribble.
        if(g.time<.82){
          const center=V();
          lastShot.path.at(u,center);
          if(u<.19)center.lerp(lastShot.at.hold,1-ease(u/.19));
          const local=a.worldToLocal(center),side=lastShot.path.handed;
          const hand=pose[side<0?'hL':'hR'],weight=ease(clamp((.82-g.time)/.13,0,1));
          const grip=[local.x-.05*side,local.y-pose.y+.8*pose.c-.054,local.z-.075];
          for(let k=0;k<3;k++)hand[k]=lerp(hand[k],grip[k],weight);
        }
        p.pose(pose);
      }else act(p,u,g.flight,0);
      if(g.studio&&reaction&&u>1.16){
        const k=ease(clamp((u-1.16)/.23,0,1)),v=g.dna[3];
        const high=[.48,1.98,.16],wide=[.83,1.51,.18],arm=v===2?wide:high;
        const sign={...P.win,tw:.17*Math.sin(k*3),hL:v?arm:P.win.hL,hR:[-arm[0],arm[1],arm[2]]};
        p.pose(mix(dunk?Finish.pose(g.time,Math.hypot(x,z),g.flight.path.handed):P.win,sign,k));
        a.rotation.y+=k*2.35;
      }
      continue;
    }
    const run=range?0:clamp((speed-1)/3.8,0,1),walk=run*Math.sin(p.stride),sway=.024*Math.sin(t*5+i);
    const heading=Math.atan2(stepX,stepZ)-a.rotation.y;
    let leap=0;
    if(mark&&g.studio&&g.phase==='fake')leap=g.time;
    else if(mark&&g.studio&&air&&!g.open&&!g.defending&&!dunk)leap=g.time;
    else if(mark&&(g.network||g.attack)&&g.jump>=0)leap=g.posTime-g.jump+(air?g.time:0);
    else if(mark&&(dunk||layup))leap=g.time-(layup?.32:.44);
    else if(!g.network&&mark&&!g.attack&&air&&!g.open)leap=g.time-.03;
    const block=CourtMotion.jump(leap),jump=block.height/.337;
    const pose={...P.idle,c:(guard?.19:.105)+sway+run*.036*Math.cos(2*p.stride)-jump*.1+block.bend,l:(guard?.12:.16)+run*.08,y:block.height,
      tw:.13*walk,roll:-.08*run*Math.sin(heading),
      fL:CourtMotion.step(p.stride,run,heading,1),fR:CourtMotion.step(p.stride,run,heading,-1),
      hR:[-.4,1.1-.14*walk,.25],hL:[.4,1.1+.14*walk,.25]};
    if(guard){
      pose.hR=[-.56+.26*jump,1.27+.67*jump+.07*walk,.17+.05*walk];
      pose.hL=[.56-.26*jump,1.26+.66*jump-.07*walk,.17-.05*walk];
      pose.fL[0]+=.047;pose.fR[0]-=.047;
      pose.roll+=.04*Math.sin(t*3+i);
    }else if(!has){
      pose.hR[2]+=.18*walk;pose.hL[2]-=.18*walk;
    }
    if(has&&!passer&&!clear){
      pose.c=.19+.05*(1-height)+sway*.46;pose.l=.24+.055*(1-height);pose.tw=.11*ballSide;
      pose.roll=(g.studio?.035+.021*g.dna[1]:.052)*ballSide;pose.turn=-pose.tw*.68;
      pose.tap=ballSide<0?1:-1;
      pose[ballSide<0?'hL':'hR']=[dribbleX,Math.max(.94+.31*height,dribbleY+.142+pose.c*.8),.373];
      pose[ballSide<0?'hR':'hL']=[ballSide*.309,1.2+.06*height,.477];
      if(driving){
        pose.c+=.067*plant;pose.l+=.17*plant;pose.tw=.32*across;
        pose.roll=.1*across;
        pose.fL[0]+=.09*plant;pose.fR[0]-=.09*plant;
        pose.fL[2]-=.17*g.side*split;pose.fR[2]+=.17*g.side*split;
        for(const s of [-1,1]){
          const arm=pose[s<0?'hR':'hL'];
          arm[0]=lerp(arm[0],s*.34,plant);arm[2]-=.35*split;
        }
      }
    }
    if(passer&&(i===from||i===to)||clear&&i===from||has&&(clear||g.phase==='board'||g.phase==='check')){
      const lay=gather&&i===catcher?Math.sin(Math.PI*clamp(g.time/.47,0,1)):0;
      const reach=lay*clamp((g.loose?.path?.drop.y||0)-1.12,-.38,.67);
      const give=passer&&i===from?Math.sin(Math.PI*clamp(passTime/.29,0,1)):0;
      const take=passer&&i===to?ease(clamp((passTime/passSpan-.54)/.45,0,1)):0;
      const y=1.32+reach+give*(g.lastPass?.bounce?-.21:.055),z=.47+.12*give-.11*take;
      pose.tw+=give*.13;pose.l+=give*.08;
      pose.y=.32*Math.max(0,reach);pose.hL=[.15,y,z];pose.hR=[-.15,y,z];
    }
    if(g.studio&&!ui.calm){
      const tired=clamp(t/8,0,1),breath=Math.sin(t*5.4+i*1.3);
      pose.l+=tired*(.043+.014*breath);pose.c+=.014*tired*breath;
      p.shirt.scale.x=1+.016*breath+.027*run;
      p.shirt.rotation.z=.022*walk;
    }
    if(g.studio&&has&&(g.phase==='fake'||g.phase==='pick')){
      const f=g.phase==='fake'?Math.sin(g.time/.48*Math.PI):0;
      Object.assign(pose,mix(P.hold,P.shot,f*.87));
      pose.c+=.055*(1-f);
    }
    if(g.studio&&air&&guard&&!mark&&g.time>.48){
      const brace=ease(clamp((g.time-.48)/.7,0,1));
      pose.c+=.093*brace;pose.fL[0]+=.09*brace;pose.fR[0]-=.09*brace;
      pose.hL[0]+=.16*brace;pose.hR[0]-=.16*brace;
    }
    if(mark&&guard){
      const closeIn=clamp((1.32-Math.hypot(x-g.pos[j][0],z-g.pos[j][1]))/.64,0,1);
      const brace=dunk?Math.sin(Math.PI*clamp(g.time/.74,0,1)):closeIn;
      pose.roll+=.15*brace*g.side;pose.tw-=.21*brace*g.side;
      pose.c+=.055*brace;pose.hR[2]-=.12*brace;pose.hL[2]-=.12*brace;
    }
    // Shift the shoulders over the planted foot. Keep ball and hand contacts anchored.
    if(!ui.calm&&!has&&!jump&&g.phase==='live'){
      pose.roll=(pose.roll||0)+.057*walk;
      pose.tw=(pose.tw||0)+.094*walk;
      pose.c+=.012*run*Math.abs(walk);
      pose.nod=(pose.nod||0)+.025*Math.cos(2*p.stride)*run;
    }
    p.pose(pose);
  }
  if(g.rimLab){
    const ring=markers[0];
    ring.visible=!air;ring.scale.setScalar(1.16);
    ring.position.copy(ps[0].g.position);ring.position.y=.024;
  }
  if(g.rack||g.daily){
    const golden=!!g.rack&&g.reps-(air&&g.flight?.scored?1:0)>=6;
    if(golden)ball.material.map=skins[1];
    const ring=markers[golden?0:1];
    ring.visible=true;
    ring.position.copy(ps[0].g.position);ring.position.y=.024;
    ring.scale.setScalar(ui.calm?1.12:1.13+.05*Math.sin(5*t));
    if(air&&g.flight.scored&&g.flight.ok&&!ui.calm){
      const halo=markers[2],q=clamp((g.time-(g.flight.path?.through??1)*g.flight.path.seconds)/.45,0,1);
      halo.visible=q<1;halo.position.set(0,3.05-.35*q,0);
      halo.scale.setScalar(.41+q*.86);halo.material.transparent=true;halo.material.opacity=1-q;
    }
  }
  if(!solo&&!range){
    Tour.spacePlayers(ps.map(p=>p.g.visible?p.g.position:null),owner);
    for(const p of ps)if(p.g.visible)p.g.updateMatrixWorld();
    if(g.phase!=='tip')dot(0,clear&&g.time<.69?off+1:owner);
    if(g.network){
      dot(1,g.order.indexOf(g.mine));markers[1].scale.setScalar(1.31);
      if(g.call>=0&&g.phase==='live')dot(2,off+g.call);
    }else if(!g.exhibition&&!g.attack&&!air)dot(1,target);
    if(!g.network&&!g.exhibition&&g.attack)dot(2,def+g.shooter)
  }
  const who=ps[owner].g;
  trail.forEach(o=>o.visible=false);
  if(solo){fx(0);handlePose(g,ui.calm)}else if(air){
    if(!g.replay)Beat.contacts(lastShot,lastShot.path,u);
    if(!g.rimLab?.review&&!layup&&!dunk&&!ui.calm&&u>.15&&u<1)for(let i=0;i<(lastShot.clean?13:7);i++){
      const q=u-.013*(i+1);
      if(q>BallSim.LIFT){
        arc(trail[i],lastShot.at,q,lastShot.path,false);
        trail[i].material.opacity=(lastShot.clean?.56*(1-i/13):.33*(1-i/7))*clamp((1-u)/.15,0,1);
        trail[i].visible=true;
      }
    }
    arc(ball,lastShot.at,u,lastShot.path);fx(u,{ok:lastShot.ok,pf:lastShot.clean||dunk},[lastShot.path]);
  }else{
    fx(0);ball.rotation.x=t*6;
    const palms=i=>ps[i].hand[0].getWorldPosition(V()).lerp(ps[i].hand[1].getWorldPosition(V()),.5);
    if(g.phase==='tip'){
      BallSim.passAt(ball.position,g.tip.from,g.tip.to,g.time,g.tip.duration);
      ball.rotation.x=g.time*14;
    }else if(inbound){
      const k=ease(g.time/.36);
      const path=g.loose.path,at=(1.76+g.time)/path.seconds;
      path.at(at,ball.position,ball.quaternion);
      if(g.time<.2)Beat.contacts(g.loose,path,at);
      ball.position.lerp(palms(catcher),k);
    }else if(g.phase==='board'){
      ball.position.copy(palms(owner));
    }else if(passer||clear){
      const q=clamp(passTime,0,passSpan);
      const pass=g.lastPass;
      if(passer&&pass.bounce){
        // Freeze the release. Ease into the moving hands only after impact.
        pass.arc??=BallSim.bouncePass(palms(from),palms(to),passSpan);
        pass.arc.at(ball.position,q);
        if(q>=pass.arc.impact){
          if(!pass.sounded){Beat.hit('floor',false,.62);pass.sounded=true}
          const target=palms(to),end=pass.arc.at(V(),passSpan);
          ball.position.addScaledVector(target.sub(end),ease((q-pass.arc.impact)/(passSpan-pass.arc.impact)));
        }
        ball.quaternion.setFromAxisAngle(V(...pass.arc.axis),pass.arc.angle(q));
      }else{
        BallSim.passAt(ball.position,palms(from),palms(to),q,passSpan);
        if(pass?.lob)ball.position.y+=1.38*Math.sin(Math.PI*q/passSpan);
        ball.rotation.set(q*10,0,-q*3);
      }
    }else if(g.studio&&(g.phase==='fake'||g.phase==='pick'))ball.position.copy(palms(owner)).addScaledVector(UP,.08);
    else if(g.phase==='check'||g.phase==='lost'){ball.position.copy(g.phase==='check'?palms(owner):HELD.clone().applyMatrix4(who.matrixWorld))}
    else {
      ball.position.set(dribbleX,dribbleY,.39-.42*split).applyMatrix4(who.matrixWorld);
      // The ball changes spin through the legs instead of turning as a rigid prop.
      ball.rotation.set(t*5.2,.26*Math.sin(ph*Math.PI*2),-.78*across*plant);
      if(catching)ball.position.lerp(HELD.clone().applyMatrix4(who.matrixWorld),1-ease(g.time/.14));
    }
  }
  if(layup||dunk){
    const track=ease(clamp((g.time-.36)/.39,0,1));
    for(const i of [owner,def+g.shooter]){
      const player=ps[i],local=player.g.worldToLocal(ball.position.clone());
      const a=clamp(Math.atan2(local.x,local.z),-1,1);
      const above=local.y-1.64-player.g.footHeight;
      player.head.rotation.y=lerp(player.head.rotation.y,a,track*.76);
      player.head.rotation.x=lerp(player.head.rotation.x,-clamp(Math.atan2(above,Math.hypot(local.x,local.z)),0,.72),track*.87);
    }
  }
  if(!solo)for(let i=0;i<ps.length;i++){
    const player=ps[i];
    if(!player.g.visible||i===owner||((dunk||layup)&&i===def+g.shooter))continue;
    const local=player.g.worldToLocal(ball.position.clone());
    if(local.z<-.6)continue;
    const weight=air?.63:.36;
    player.head.rotation.y=lerp(player.head.rotation.y,clamp(Math.atan2(local.x,local.z),-.88,.88),weight);
    player.head.rotation.x=lerp(player.head.rotation.x,-clamp(Math.atan2(local.y-1.6,Math.hypot(local.x,local.z)),-.27,.77),weight);
  }
  const focus=who.position.clone();
  // Keep the arc in view during the outlet instead of orbiting the inbound player.
  if(g.phase==='tip')focus.set(0,0,4.2);
  else if(clear)focus.set(g.pos[0][0],0,g.pos[0][1]);
  else if(passer){
    const q=passTime/passSpan;
    focus.lerpVectors(ps[from].g.position,ps[to].g.position,ease(clamp(q,0,1)));
  }
  if(g.intro!=null){
    const k=g.intro;
    shot(V(4.6-3.1*k,2.1+1.5*k,12.5+.7*k),V(0,1.58,5.6),Math.max(47,Math.atan(.46/(W/H))*360/Math.PI));
  }else if(g.rimLab&&air&&g.rimLab.review){
    // Fixed lenses let the player scrub in either direction without camera drift.
    const side=Math.sign(g.pos[0][0])||1;
    const q=clamp((g.time-.18)/.57,0,1),k=ui.calm?0:ease(q);
    const lab=g.rimLab;
    if(lab.trace)showPath(lastShot);
    if(lab.angle===2){
      focus.y=Math.max(0,who.footHeight||0);
      if(ui.calm)focus.set(g.pos[0][0],0,g.pos[0][1]);
      const frame=RimSchool.frame(lab,focus,ui.calm?RIM:ball.position,W/H,ui.calm?0:k);
      shot(V(...frame.eye),V(...frame.aim),frame.fov);
    }else if(lab.angle===1){
      shot(V(side*4.85,2.95,2.58),V(0,1.94,1.12-.73*k),Math.max(52,Math.atan(.352/(W/H))*360/Math.PI));
    }else{
      shot(V(-side*1.72,1.45,5.92),V(0,1.68+.54*k,1.16),Math.max(54,Math.atan(.315/(W/H))*360/Math.PI));
    }
  }else if(layup&&close&&!ui.calm){
    const t=g.time,s=g.flight.path.side,k=ease(clamp(t/.7,0,1));
    const follow=ease(clamp((t-.55)/.52,0,1)),out=ease(clamp((t-1.25)/.56,0,1));
    const eye=V(s*(2.25+1.12*k),2.42+1.33*follow,focus.z+3.45-2.05*k);
    const look=focus.clone().multiplyScalar(.7-.56*follow).setY(1.56+.39*k+.99*follow-.87*out);
    shot(eye,look,Math.max(56,Math.atan(.33/(W/H))*360/Math.PI));
  }else if(dunk&&close&&!ui.calm){
    const t=g.time,k=ease(clamp(t/.72,0,1)),v=ease(clamp((t-.96)/.57,0,1));
    const back=focus.clone().normalize(),right=V(back.z,0,-back.x);
    const eye=focus.clone().addScaledVector(back,3.8-1.42*k).addScaledVector(right,1+1.66*k).setY(2.42+.18*k);
    const look=focus.clone().multiplyScalar(.56).setY(1.52+.78*k-.83*v);
    shot(eye,look,Math.max(57,Math.atan(.31/(W/H))*360/Math.PI));
  }else if(g.studio&&(!air||!close)){
    const pan=ui.calm?0:Math.sin(t*.64)*.52;
    shot(V(pan,5.25,15.25),V(0,1.65,5),Math.max(52,Math.atan(.466/(W/H))*360/Math.PI));
  }else courtCamera(g,W/H,focus,air,u,close,ui.calm);
  if(close&&!solo&&!range){
    // Avoid a teammate occupying the lens when the ball is in the paint.
    const axis=cam.getWorldDirection(V());
    for(let i=0;i<ps.length;i++){
      const body=ps[i].g;
      if(i!==owner&&body.position.clone().sub(cam.position).dot(axis)<2.05)body.visible=false;
    }
  }
  if(map)map(ps,clear&&g.time<.69?off+1:owner,target,ball.position);
  debris??=ImpactFX.mount(T,scene);
  if(g.rimLab?.review||solo)debris.clear();
  else debris.frame(air?lastShot?.path:null,u,dt,ui.calm);
  press(air?lastShot?.path:null,u,dt,ui.calm);
  ground(ps);arena.update(ui,g);future.update(ui,ball,ps,g,cam);show(ui);
  if(flightDots)flightDots.visible=false;
}

return {
  setLeather,lineup,bench,halfCourt,savePlayers,restorePlayers,introduce,SKIN, HAIR, JERSEY,
  init(c) { gl = new T.WebGLRenderer({ canvas: c, antialias: true, powerPreference: 'high-performance' }); gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFShadowMap; scene = new T.Scene(); cam = new T.PerspectiveCamera(45, 1, .1, 260); build(); },
  size(w, h, dpr) { W = w; H = h; gl.setPixelRatio(dpr); gl.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); },
  venue(n,l,caption,practice=false,round=-1,design){
    view=[n,l,caption,practice,round,design];
    if(hoop){
      const finish=design?.[4]||0;
      hoop.material.color.set(['#ff4813','#ffdb62','#74fce9'][finish]);
      hoop.material.emissive.setHex([0x681501,0x793907,0x035755][finish]);
    }
    if(!arena)return;
    const key=JSON.stringify([era,...view]);if(key===viewKey)return;viewKey=key;
    // Drills and home courts designed by the player keep their own look.
    if(era&&!practice&&!design){
      const [name,a,b]=careerCourts[round]||['Ghost Court','#5cf5d3','#14264c'];
      arena.clear();dusk.visible=false;
      court.material.map=future.select(a,b,Destinations.at(round,l)?.city||name,Math.max(0,round));
      court.material.color.set('#ffffff');court.material.specular.setHex(0x1a2036);
      sun.color.set('#dbe9ff');sun.intensity=.92;scene.fog.color.set('#060a1c');scene.fog.near=34;scene.fog.far=120;
    }else{
      future.hide();dusk.visible=true;arena.select(n,l,caption,practice,round,design);
      const row=careerCourts[round];lens.studio(design||!row?'#ffd3a0':row[1],n?'#cfe4ff':'#ffb27a',n?.10:.2);
    }
    scene.environment=lens.room;
    reflectable();
  },
  outfit(d){outfit=d;dress(me)},
  /** the same courts today or a century on; keeps the current place */
  era(on){on=!!on;if(era===on)return;era=on;if(view.length)this.venue(...view)},
  /** true where both eras exist: not for drills and home courts designed by the player */
  get travels(){return view.length>0&&!view[3]&&!view[5]},
  get year(){return era?2126:0},get open2126(){return !!future?.open},get lens(){return lens},
  shoes(color){kicks=color;if(me)color?me.kick.color.set(color):me.kick.color.copy(me.defaultKick)},
  player(av, ex, img) { me && me.free(); me = new Player(av, ex, img);dress(me); if(kicks)me.kick.color.set(kicks);scene.add(me.g); },
  rival(av, ex) { ghost && ghost.free(); ghost = new Player(av, ex, null, true); scene.add(ghost.g); },
  /** s: {mode,i,u,gu,res,gres,load,beat,t,levels,calm,hot} ; returns the ball's place on screen */
  draw(s) {
    const blink = s.t % 3.7 < .13 ? 'blink' : 'neutral', shotMood = (u, r, l) => u < 0 ? l > .3 ? 'focus' : blink : u < 1 ? 'flight' : r && r.ok ? 'win' : 'miss'; me.mood(s.mood || (s.mode === 'hero' ? s.spin ? 'win' : 'neutral' : s.mode === 'shot' ? shotMood(s.u, s.res, s.load || 0) : blink));
    if(s.tour?.champ&&!trophy)trophy=cup();
    if(trophy){trophy.visible=!!s.tour?.champ;trophy.rotation.y=s.calm?0:Math.sin(s.t*.65)*.4}
    vibeLights(s); const tall = cam.aspect < .8, wide = cam.aspect > 1.35, F = f => tall ? f * 1.18 : wide ? f * .82 : f, sway = s.calm ? 0 : Math.sin(s.t * .5) * .12; ball.visible = true; gball.visible = ghost.g.visible = true; trail.forEach(o => o.visible = false); ball.material.map = s.tour&&customBall||skins[0]; let on = null;
    if (s.mode === 'home' || s.mode === 'edit') { fx(0); const b = s.beat2, bounce = CourtMotion.dribble((b+.5)%1), idle = (ph) => ({ ...P.idle, c: P.idle.c + .025 * Math.sin((b + ph) * 6.283), tap:-1,hR: [-.389, .87 + .18 * bounce, .3] });
      const base = V(0, 0, 5.2); me.g.position.copy(base); me.g.rotation.y = Math.PI + (s.mode === 'edit' ? (s.turn || 0) + sway * 1.6 : .28); if(s.tour){
        ghost.g.visible=gball.visible=false;
        me.g.rotation.y=-.28+sway;me.g.position.x=.55;
        me.pose(s.tour.champ?P.win:idle(0));me.g.updateMatrixWorld();
        ball.visible=!s.tour.champ;ball.position.set(-.39,.122+.72*bounce,.31).applyMatrix4(me.g.matrixWorld);ball.rotation.x=s.t*5;
        shot(V(-.25+sway,1.15,8.35),V(-.15,1.14,5.2),Math.max(44,2*Math.atan(.405/cam.aspect)*57.296));
      }else if (s.mode === 'edit') { me.pose({ ...P.cross, c: .012 + .01 * Math.sin(b * 6.283) }); ball.position.set(.62, .122, 4.9); ghost.g.visible = gball.visible = false; // Keep the hair and eyes clear of the language buttons on short screens.
        const target = H < 250 ? 1.65 : H < 340 ? 1.56 : 1.49;
        shot(V(sway, 1.62, 3.35), V(0, me.img ? Math.max(target,1.60) : target, 5.2), 38); }
      else { me.g.position.x = .42; me.pose(idle(0)); me.g.updateMatrixWorld(); ball.position.set(-.38, .122 + .72 * bounce, .28).applyMatrix4(me.g.matrixWorld); ball.rotation.set(b * 3, 0, 0); ghost.g.position.set(-.52, 0, 5.75); ghost.g.rotation.y = Math.PI - .3; ghost.pose({ ...P.cross, c: .012 + .012 * Math.sin(b * 6.283) }); gball.visible = false; if(s.preview){
       const a=.38+sway*.7;
       shot(V(2.4+Math.sin(a)*3.3,2.25,10.6),V(0,2.12,2.5),F(57));
      }else shot(V(.08+sway*.6,.98,1.56),V(-.01,(me.img?1.13:1.04)+(H<275?.12:0),5.4),Math.max(H<275?46:41,32/cam.aspect)); cam.updateMatrixWorld(); const at = o => { const v = o.g.position.clone().setY(1).project(cam); return (v.x + 1) / 2 * W; }; on = { me: at(me), foe: at(ghost) }; }
    } else if (s.mode === 'hero') { fx(0); const k = s.k; me.g.position.set(0, 0, 5.2); me.g.rotation.y = Math.PI; if (s.spin) { me.pose({ ...P.idle, c: .03, hR: [-.33, 1.72, .22], hL: [.27, 1.0, .14] }); me.g.updateMatrixWorld(); ball.position.set(-.33, 1.91, .22).applyMatrix4(me.g.matrixWorld); ball.rotation.set(.3, s.t * 12, 0); } else { me.pose(P.cross); ball.position.set(.6, .122, 4.8); } ghost.g.visible = !s.spin; gball.visible = false; ghost.g.position.set(-.95, 0, 6.3); ghost.g.rotation.y = Math.PI - .2; ghost.pose(P.nah); const a = lerp(-.5, .35, ease(k)); shot(V(Math.sin(a) * 3.1, lerp(.55, 1.15, k), 5.2 - Math.cos(a) * 3.1), V(0, 1.12, 5.2), F(38)); }
    else { const sp = s.i >> 1, A = place(me, sp), G = place(ghost, sp, -1), fm = s.u < 0 ? null : flight(A, 0, s.res), fg = s.gu < 0 ? null : flight(G, -1, s.gres); ball.material.map = skins[s.gold ? 1 : 0]; act(me, s.u, s.res, s.load || 0); act(ghost, s.gu, s.gres, s.load || 0);
      for (const [w, at] of [[me, A], [ghost, G]]) { at.hold = HELD.clone(); at.hold.y -= .1 + (s.u < 0 ? (s.load || 0) * .056 : 0); at.hold.applyMatrix4(w.g.matrixWorld); }
      if (s.u < 0) { ball.position.copy(A.hold); ball.quaternion.identity(); } else arc(ball, A, s.u, fm); if (s.gu < 0) gball.position.copy(G.hold); else arc(gball, G, s.gu, fg); fx(s.u, s.res, fm ? fg ? [fm, fg] : [fm] : []);
      if (s.u > .1 && s.u < 1.15 && (s.hot || s.gold || (s.res && s.res.pf))) { trail.forEach((o, i) => { const u = s.u - (i + 1) * .016; if (u > .1) { arc(o, A, u, fm, false); o.visible = true; } }); }
      const aim = [A.p.clone().addScaledVector(A.f, 2.5).addScaledVector(A.r, .62 + sway).setY(1.34), A.p.clone().addScaledVector(A.r, -.28).setY(1.18), F(wide ? 42 : 40)], fly = [A.p.clone().addScaledVector(A.f, -2.35).addScaledVector(A.r, .55).setY(1.45), A.p.clone().lerp(RIM, .72).setY(2.25), F(46)]; let c = s.cam || 'game';
      if (c === 'game') { if (s.calm) { shot(...(s.u < 0 ? aim : fly)); } else { const k = s.u < 0 ? 0 : ease(clamp(s.u / .34, 0, 1)); if (k <= 0) shot(...aim); else if (k >= 1) shot(fly[0].addScaledVector(A.f, clamp(s.u - .34, 0, 1) * .5), fly[1].lerp(ball.position, .25), fly[2]); else { const a = lerp(0, 1, k), side = A.p.clone().addScaledVector(A.r, 2.6).setY(1.4), p = V().lerpVectors(V().lerpVectors(aim[0], side, a), V().lerpVectors(side, fly[0], a), a); shot(p, V().lerpVectors(aim[1], fly[1], a * a), lerp(aim[2], fly[2], a)); } } if (!s.calm && s.res && s.res.pf && s.u > 1) { const q = Math.exp(-(s.u - 1) * 9) * .05; cam.position.x += Math.sin(s.t * 90) * q; cam.position.y += Math.cos(s.t * 77) * q; } }
      if (c === 'low') shot(A.p.clone().addScaledVector(A.f, 1.7).addScaledVector(A.r, 1.1 - s.k * .7).setY(.35), A.p.clone().setY(lerp(1.15, 1.6, s.k)), F(56));
      if (c === 'rim') { const e = A.p.x > .1 ? -1 : 1; shot(V(e * (1.15 - s.k * .25), 4.0, .12), V(A.p.x * .05, 2.93, .16), F(50)); }   /* always in front of the board, across from the shooter */
      if (c === 'orbit') { const a = lerp(-1.1, 1.0, s.k); shot(A.p.clone().addScaledVector(A.f, Math.cos(a) * -2.7).addScaledVector(A.r, Math.sin(a) * 2.7).setY(lerp(.7, 1.9, s.k)), V().lerpVectors(A.p.clone().setY(1.5), ball.position, clamp(s.u * .7, 0, .6)), F(50)); }
      cam.updateMatrixWorld(); const v = ball.position.clone().project(cam); on = { x: (v.x + 1) / 2 * W, y: (1 - v.y) / 2 * H }; }
    press(null,0,0);ground([me]);arena.update(s);future.update(s,ball,[me,null,null,ghost],null,cam);show(s); return on;
  },
  /** the player's flight for shot i: { ev, through }, see ball.js */
  flight(i, res) { return flight(place(me, i >> 1), 0, res); },
  /** works out the rival's flight ahead of time, so nothing stutters at the release */
  ready(i, res) { flight(place(ghost, i >> 1, -1), -1, res); },
  /** small round portrait for the score bar */
  chip(cv, av, ex, img) { const c = cv.getContext('2d'); c.clearRect(0, 0, cv.width, cv.height); if (img) { const m = img.meta, C = img.sheet.width / (img.photo ? 1 : 3), w = Math.min(1, m.fh * 1.75) * C, x = clamp((m.nose[0] + m.brow[0]) / 2 * C - w / 2, 0, C - w), y = clamp((m.top + m.fh * .42) * C - w / 2, 0, C - w); c.drawImage(img.sheet, x, y, w, w, 0, 0, cv.width, cv.height); return; } c.drawImage(this.portrait(av, ex), 0, 0, cv.width, cv.height); },
  portrait(av, ex) { const p = new Player(av, ex, null), sc = new T.Scene(), r = new T.WebGLRenderTarget(160, 160), c2 = new T.PerspectiveCamera(24, 1, .1, 9), buf = new Uint8Array(160 * 160 * 4); sc.background = new T.Color('#c8604a'); sc.add(p.g, new T.HemisphereLight('#ffffff', '#7a3a2a', .75)); const l = new T.DirectionalLight('#ffe2bd', .7); l.position.set(2, 3, 4); sc.add(l); p.pose(P.cross); c2.position.set(.28, 1.72, 1.35); c2.lookAt(0, 1.67, 0); gl.setRenderTarget(r); gl.render(sc, c2); gl.readRenderTargetPixels(r, 0, 0, 160, 160, buf); gl.setRenderTarget(null); r.dispose(); p.g.traverse(o => { if (o.material && o.material !== inkMat) { o.material.map && o.material.map.dispose(); o.material.dispose(); } }); return canvas(160, 160, c => { const d = c.createImageData(160, 160); for (let y = 0; y < 160; y++) d.data.set(buf.subarray((159 - y) * 640, (160 - y) * 640), y * 640); c.putImageData(d, 0, 0); }); }
};
})();
