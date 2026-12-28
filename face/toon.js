window.CourtFace.style = (() => {
"use strict";
// Both styles use the same head silhouette. Only the cartoon sheet can be saved.
const {deriveHeadBounds,isHeadPixel,FACE_CATEGORIES:K}=CourtFace.bounds;
const {MOODS,express}=CourtFace.mimic;
const N = 384, INK = [23, 17, 19], clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), css = c => `rgb(${c.map(Math.round)})`, mul = (c, k) => c.map(v => v * k);
const canvas = (w, h = w) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
const blur = (s, r, w = N) => { const h = s.length / w; for (let pass = 0; pass < 2; pass++) { const o = new Float32Array(s.length); for (let y = 0; y < h; y++) { let t = 0; for (let x = -r; x <= r; x++) t += s[y * w + clamp(x, 0, w - 1)]; for (let x = 0; x < w; x++) { o[y * w + x] = t / (2 * r + 1); t += s[y * w + Math.min(w - 1, x + r + 1)] - s[y * w + Math.max(0, x - r)]; } } const q = new Float32Array(s.length); for (let x = 0; x < w; x++) { let t = 0; for (let y = -r; y <= r; y++) t += o[clamp(y, 0, h - 1) * w + x]; for (let y = 0; y < h; y++) { q[y * w + x] = t / (2 * r + 1); t += o[Math.min(h - 1, y + r + 1) * w + x] - o[Math.max(0, y - r) * w + x]; } } s = q; } return s; };
const ramp = (s, a, b) => s.map(v => clamp((v - a) / (b - a), 0, 1));
const pct = (list, p) => { const a = Float32Array.from(list).sort(); return a[Math.floor((a.length - 1) * p)] ?? 0; };
const BROW = [[46, 53, 52, 65, 55, 107, 66, 105, 63, 70], [276, 283, 282, 295, 285, 336, 296, 334, 293, 300]];
const EYE = [{ up: [33, 246, 161, 160, 159, 158, 157, 173, 133], lo: [155, 154, 153, 145, 144, 163, 7], c: 468, e: 470, side: -1 }, { up: [263, 466, 388, 387, 386, 385, 384, 398, 362], lo: [382, 381, 380, 374, 373, 390, 249], c: 473, e: 475, side: 1 }];
const LIP_OUT = [61, 185, 40, 39, 37, 0, 267, 269, 270, 409, 291, 375, 321, 405, 314, 17, 84, 181, 91, 146], LIP_TOP = [78, 191, 80, 81, 82, 13, 312, 311, 310, 415, 308], LIP_LOW = [324, 318, 402, 317, 14, 87, 178, 88, 95];
const OVAL = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109];
/* smooth line through points */
const trace = (c, p, close) => { c.beginPath(); if (close) { const m = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }), s = m(p[p.length - 1], p[0]); c.moveTo(s.x, s.y); p.forEach((q, i) => { const e = m(q, p[(i + 1) % p.length]); c.quadraticCurveTo(q.x, q.y, e.x, e.y); }); c.closePath(); } else { c.moveTo(p[0].x, p[0].y); for (let i = 1; i < p.length - 1; i++) c.quadraticCurveTo(p[i].x, p[i].y, (p[i].x + p[i + 1].x) / 2, (p[i].y + p[i + 1].y) / 2); const l = p[p.length - 1]; c.lineTo(l.x, l.y); } };

/** Everything that stays the same between expressions and slider moves is worked out once here. */
function prepare(src, marks, mask, others = [], keep = others.length ? .36 : .5) {
  const W = src.width, H = src.height, hb = deriveHeadBounds(marks, mask), f = hb.face, mw = mask.width, mh = mask.height, midX = (f.left + f.right) / 2;
  /* long hair may hang below the chin, in a rounded edge */
  const low = x => f.bottom + f.height * (keep * .84 - .5 * ((x - midX) / Math.max(.01, hb.width)) ** 2), ear = Math.max(marks[132].y, marks[361].y), wide = f.width * .62;
  /* someone else's hair: closer to their face than to this one */
  const cy = (f.top + f.bottom) / 2, theirs = (u, v) => { const d = (u - midX) ** 2 + (v - cy) ** 2; return others.some(o => (u - o.x) ** 2 + (v - o.y) ** 2 < d); }, reach = f.width * (.5 + keep * 1.1);
  const hairM = new Float32Array(mw * mh), headM = new Float32Array(mw * mh); let L = 1, R = 0, T = 1, B = 0;
  for (let y = 0; y < mh; y++) for (let x = 0; x < mw; x++) { const i = y * mw + x, k = mask.categories[i], u = (x + .5) / mw, v = (y + .5) / mh; let hair = 0, skin = 0;
    if (k === K.HAIR && u > hb.left - .01 && u < hb.right + .01 && v > hb.top - .01 && v < low(u) && Math.abs(u - midX) < reach && !theirs(u, v)) hair = 1;
    else if (k !== K.HAIR && isHeadPixel(k, u, v, hb) && v < ear + f.height * .03 && Math.abs(u - midX) < wide) { if (k === K.ACCESSORIES && v < f.top + f.height * .12) hair = 1; else skin = 1; }
    hairM[i] = hair; headM[i] = hair || skin; }
  /* keep only the piece that is joined to the face */
  const seen = new Uint8Array(mw * mh), todo = []; for (let v = f.top; v < f.bottom; v += 1 / mh) for (const u of [midX, midX - f.width * .3, midX + f.width * .3]) todo.push(Math.floor(v * mh) * mw + Math.floor(u * mw));
  while (todo.length) { const i = todo.pop(); if (i < 0 || i >= seen.length || seen[i] || !headM[i]) continue; seen[i] = 1; const x = i % mw; if (x) todo.push(i - 1); if (x < mw - 1) todo.push(i + 1); todo.push(i - mw, i + mw); }
  for (let i = 0; i < seen.length; i++) { if (!seen[i]) { hairM[i] = headM[i] = 0; continue; } const u = (i % mw + .5) / mw, v = (Math.floor(i / mw) + .5) / mh; L = Math.min(L, u); R = Math.max(R, u); T = Math.min(T, v); B = Math.max(B, v); }
  for (const i of OVAL) { const p = marks[i]; L = Math.min(L, p.x); R = Math.max(R, p.x); T = Math.min(T, p.y); B = Math.max(B, p.y); }
  const pad = 14, s = Math.min((N - pad * 2) / ((R - L) * W), (N - pad * 2) / ((B - T) * H)), ox = N / 2 - (L + R) / 2 * W * s, oy = N / 2 - (T + B) / 2 * H * s;
  const pts = marks.map(p => ({ x: p.x * W * s + ox, y: p.y * H * s + oy })), fh = Math.hypot(pts[152].x - pts[10].x, pts[152].y - pts[10].y), fw = Math.hypot(pts[454].x - pts[234].x, pts[454].y - pts[234].y);
  const up = (m,raw=false) => { const a = canvas(mw, mh), g = a.getContext("2d"), d = g.createImageData(mw, mh); for (let i = 0; i < m.length; i++) d.data[i * 4 + 3] = m[i] * 255; g.putImageData(d, 0, 0); const b = canvas(N), q = b.getContext("2d", { willReadFrequently: true }); q.imageSmoothingQuality = "high"; q.drawImage(a, ox, oy, W * s, H * s); const e = q.getImageData(0, 0, N, N).data, o = new Float32Array(N * N); for (let i = 0; i < o.length; i++) o[i] = e[i * 4 + 3] / 255; return raw?o:blur(o, 3); };
  const oc = canvas(N), og = oc.getContext("2d", { willReadFrequently: true }); trace(og, OVAL.map(i => pts[i]), true); og.fill(); const od = og.getImageData(0, 0, N, N).data;
  const hair = ramp(up(hairM), .4, .6), head = ramp(up(headM), .4, .6); for (let i = 0; i < head.length; i++) head[i] = Math.max(head[i], od[i * 4 + 3] / 255, hair[i]);
  /* Aligned crop for the photo and brightness for the cartoon. */
  const pc = canvas(N), pg = pc.getContext("2d", { willReadFrequently: true }); pg.imageSmoothingQuality = "high"; pg.drawImage(src, ox, oy, W * s, H * s); const d = pg.getImageData(0, 0, N, N).data, lum = new Float32Array(N * N), hv = [[], [], []], sv = [[], [], []], hl = [], sl = [];
  for (let i = 0; i < lum.length; i++) lum[i] = .3 * d[i * 4] + .59 * d[i * 4 + 1] + .11 * d[i * 4 + 2];
  const soft = blur(lum, Math.round(fh * .018)), strands = blur(lum, 3);
  for (let i = 0; i < lum.length; i += 3) { if (hair[i] > .95) { hl.push(strands[i]); for (let k = 0; k < 3; k++) hv[k].push(d[i * 4 + k]); } else if (od[i * 4 + 3] > 250) { sl.push(soft[i]); for (let k = 0; k < 3; k++) sv[k].push(d[i * 4 + k]); } }
  const skin = sv.map(v => pct(v, .58)), hasHair = hl.length > N * N * .01, hairC = hasHair ? hv.map(v => pct(v, .5)) : mul(skin, .3);
  const iris = EYE.map(e => { const p = pts[e.c]; if (!p) return [58, 38, 28]; const x = Math.round(p.x), y = Math.round(p.y), r = [[], [], []]; for (let a = -4; a <= 4; a++) for (let b = -1; b <= 4; b++) { const i = (clamp(y + b, 0, N - 1) * N + clamp(x + a, 0, N - 1)) * 4; for (let k = 0; k < 3; k++) r[k].push(d[i + k]); } return r.map(v => pct(v, .62)); });
  return { pixels:pc, confidence:mask.prob?up(mask.prob,true):null, pts, fh, fw, hair, head, soft, strands, skin, hairC, hasHair, iris: mix(iris[0], iris[1], .5), sP: [pct(sl, .06), pct(sl, .24), pct(sl, .5), pct(sl, .93)], hP: [pct(hl, .3), pct(hl, .84)] };
}
/** skin and hair colours pushed towards the game's warm, flat palette */
const palette = p => { let s = p.skin, m = Math.max(...s) || 1; s = mul(s, clamp(m, 96, 238) / m); const y = .3 * s[0] + .59 * s[1] + .11 * s[2]; s = s.map(v => clamp(y + (v - y) * 1.12, 0, 255)); s = mix(s, [Math.min(255, y * 1.3 + 12), y * .98, y * .74], .45); let h = p.hairC; const hy = .3 * h[0] + .59 * h[1] + .11 * h[2]; h = h.map(v => clamp(hy + (v - hy) * 1.35, 12, 255)); if (h[1] > h[0] * .84 && h[1] > h[2] + 8) h[1] = Math.max(h[2], h[0] * .8); if (h[0] > h[2] * 2) h[2] = h[0] * .5; return { skin: s, dark: mix(mul(s, .74), [120, 40, 40], .1), light: mix(s, [255, 244, 224], .32), hair: h, hairD: mul(h, .6), hairL: mix(h, [255, 226, 180], .24) }; };

/** opt: { detail 0..1, glasses, hair: 0..5 or -1 } ; returns a 3 x 2 sheet of expressions and what the 3D head needs */
function drawSheet(p, opt = {}) {
  const detail = opt.detail ?? .55, C = palette(p), base = canvas(N), g = base.getContext("2d"), im = g.createImageData(N, N), D = im.data, { hair, head, soft, strands, sP, hP, fh, fw, pts } = p;
  /* 1. flat shapes */
  const line = Math.max(3, Math.round(fh * .016)), ring = ramp(blur(head, line), .08, .2), hairInk = ramp(blur(hair, Math.max(1, line - 2)), .16, .34);
  const cut = Math.min(sP[2] * (.62 + detail * .27), sP[1] + (sP[2] - sP[1]) * .4), shadow = new Float32Array(N * N), glow = new Float32Array(N * N);
  for (let i = 0; i < shadow.length; i++) { shadow[i] = detail > .04 && soft[i] < cut ? 1 : 0; glow[i] = detail > .3 && soft[i] > sP[3] ? 1 : 0; }
  /* no shadow blobs over eyes and mouth: those are drawn on top as lines */
  const near = (a, x, y, r) => (x - a.x) ** 2 + ((y - a.y) * 1.5) ** 2 < r * r, eyes = [mixP(pts[33], pts[133]), mixP(pts[263], pts[362])], mouth = mixP(pts[61], pts[291]);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (eyes.some(e => near(e, x, y, fh * .16)) || near(mouth, x, y, fh * .19)) { shadow[y * N + x] = 0; glow[y * N + x] = 0; }
  const sh = ramp(blur(shadow, 3), .42, .58), gl = ramp(blur(glow, 3), .45, .6), hs = new Float32Array(N * N), hh = new Float32Array(N * N); for (let i = 0; i < hs.length; i++) { hs[i] = strands[i] < hP[0] ? 1 : 0; hh[i] = strands[i] > hP[1] ? 1 : 0; } const hd = ramp(blur(hs, 3), .42, .58), hg = ramp(blur(hh, 3), .45, .6);
  for (let i = 0; i < N * N; i++) { let c = mix(mix(C.skin, C.light, gl[i] * .7), C.dark, sh[i]); c = mix(c, INK, hairInk[i] * (1 - hair[i])); c = mix(c, mix(mix(C.hair, C.hairL, hg[i]), C.hairD, hd[i]), hair[i]); c = mix(INK, c, head[i]); const a = Math.max(ring[i], head[i]); for (let k = 0; k < 3; k++) D[i * 4 + k] = c[k]; D[i * 4 + 3] = a * 255; }
  g.putImageData(im, 0, 0); g.lineJoin = g.lineCap = "round";
  /* jaw line, where hair hangs behind the face */
  g.save(); g.globalCompositeOperation = "source-atop"; g.strokeStyle = css(INK); g.lineWidth = line * .8; trace(g, [132, 58, 172, 136, 150, 149, 176, 148, 152, 377, 400, 378, 379, 365, 397, 288, 361].map(i => pts[i]), false); g.stroke(); g.restore();
  /* 2. features, once per expression */
  const sheet = canvas(N * 3, N * 2), q = sheet.getContext("2d");
  MOODS.forEach((mood, n) => { const c = canvas(N), x = c.getContext("2d"); x.drawImage(base, 0, 0); x.globalCompositeOperation = "source-atop"; features(x, p, C, mood, opt, line); q.drawImage(c, (n % 3) * N, Math.floor(n / 3) * N); });
  return headInfo(p,sheet,C,line);
}

// One masked texture with the original colour and detail. No cartoon expressions.
function photoFace(p) {
  const sheet = canvas(N), g = sheet.getContext("2d");
  g.drawImage(p.pixels,0,0);
  const im = g.getImageData(0,0,N,N);
  const alpha=CourtFace.matte.refine(im.data,p.head,p.confidence,N,p);
  for (let i=0;i<alpha.length;i++) im.data[4*i+3] = Math.round(alpha[i]*255);
  g.putImageData(im,0,0);
  const C = {skin:p.skin, dark:mul(p.skin,.84), hair:p.hairC};
  return {...headInfo(p,sheet,C,1), photo:true};
}
function headInfo({pts,fh,fw,hasHair},sheet,C,line) {
  const r = v => Math.round(v / N * 1000) / 1000;
  return { sheet, skin: C.skin, meta: { v: 1, chin: [r(pts[152].x), r(pts[152].y)], top: r(pts[10].y), nose: [r(pts[4].x), r(pts[4].y)], brow: [r(pts[168].x), r(pts[168].y)], ear: r((pts[234].y + pts[454].y) / 2), fh: r(fh), fw: r(fw), hair: C.hair.map(Math.round), skin: C.dark.map(Math.round), tone: C.skin.map(Math.round), bald: !hasHair, line: r(line) } };
}
const mixP = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
function features(c, p, C, mood, opt, line) {
  const { fh, fw } = p, P = express(p.pts, mood, fh, 1), at = l => l.map(i => P[i]), ink = css(INK), lw = k => Math.max(1.4, fh * k); c.lineCap = c.lineJoin = "round";
  /* nose: a side plane, the wings and the tip */
  const lit = P[4].x > (P[234].x + P[454].x) / 2 ? 1 : -1, wing = lit > 0 ? [98, 129] : [327, 358]; c.fillStyle = css(C.dark); c.beginPath(); c.moveTo(P[6].x, P[6].y); c.quadraticCurveTo(P[4].x - lit * fw * .015, P[195].y, P[4].x, P[4].y); c.lineTo(P[2].x, P[2].y); c.lineTo(P[wing[0]].x, P[wing[0]].y); c.quadraticCurveTo(P[wing[1]].x + lit * fw * .035, P[195].y, P[6].x, P[6].y); c.globalAlpha = .75; c.fill(); c.globalAlpha = 1;
  c.strokeStyle = css(mix(C.dark, INK, .6)); c.lineWidth = lw(.013); trace(c, at([129, 98, 97, 2, 326, 327, 358]), false); c.stroke();
  /* eyes */
  for (const e of EYE) { let up = at(e.up), lo = at(e.lo); const o = p.pts, wideO = Math.abs(o[e.up[0]].x - o[e.up[8]].x), mid = mixP(P[e.up[0]], P[e.up[8]]), open0 = Math.max(wideO * .3, o[e.lo[3]].y - o[e.up[4]].y), grow = 1.24, big = q => ({ x: mid.x + (q.x - mid.x) * grow, y: mid.y + (q.y - mid.y) * grow }); up = up.map(big); lo = lo.map(big);
    const raw = lo[3].y - up[4].y, want = wideO * .4; if (mood !== "blink" && raw > wideO * .08 && raw < want) { const k = want / raw, cy = (lo[3].y + up[4].y) / 2, st = q => ({ x: q.x, y: q.y + (q.y - cy) * (k - 1) * Math.max(0, 1 - ((q.x - mid.x) / (wideO * .62)) ** 2) }); up = up.map(st); lo = lo.map(st); }
    const gap = lo[3].y - up[4].y, closed = mood === "blink" || gap < wideO * .1;
    if (closed) { const l = [up[0], ...lo.slice().reverse(), up[8]].map((v, i, a) => ({ x: v.x, y: mid.y + Math.sin(i / (a.length - 1) * Math.PI) * open0 * .28 })); c.strokeStyle = ink; c.lineWidth = lw(.024); trace(c, l, false); c.stroke(); continue; }
    c.save(); trace(c, [...up, ...lo], true); c.fillStyle = "#f6f1e8"; c.fill(); c.clip(); const ic = p.pts[e.c] || mid, r = wideO * .27, ix = ic.x, iy = ic.y + (P[e.up[0]].y - o[e.up[0]].y) * .5, iy0 = .3 * p.iris[0] + .59 * p.iris[1] + .11 * p.iris[2], ir = mix(p.iris.map(v => clamp(iy0 + (v - iy0) * 1.5, 14, 210)), [74, 46, 30], .14);
    c.fillStyle = css(INK); disc(c, ix, iy, r * 1.12); c.fillStyle = css(ir); disc(c, ix, iy, r * .9); c.fillStyle = "#0c0809"; disc(c, ix, iy, r * .48); c.fillStyle = "#fff"; disc(c, ix + r * .32, iy - r * .38, r * .26); c.fillStyle = "rgba(20,10,20,.2)"; c.fillRect(ix - wideO, up[4].y - 4, wideO * 2, gap * .26 + 4); c.restore();
    c.strokeStyle = ink; c.lineWidth = lw(.026); trace(c, up, false); c.stroke(); c.beginPath(); c.moveTo(up[1].x, up[1].y); c.lineTo(up[0].x + e.side * fh * .018, up[0].y - fh * .006); c.stroke(); c.strokeStyle = css(mix(C.dark, INK, .35)); c.lineWidth = lw(.008); trace(c, [up[0], ...lo.slice().reverse(), up[8]], false); c.stroke();
    const y0 = -Math.max(fh * .024, gap * .32); trace(c, up.slice(1, 8).map(v => ({ x: v.x, y: v.y + y0 })), false); c.stroke(); }
  /* brows */
  const bc = mix(mul(p.hasHair ? C.hair : [60, 40, 32], .62), INK, .25); c.fillStyle = c.strokeStyle = css(bc); c.lineWidth = lw(.014); for (const b of BROW) { trace(c, at(b), true); c.fill(); c.stroke(); }
  /* mouth */
  const lip = mix(mul(C.skin, .74), [176, 52, 56], .32), inner = at([...LIP_TOP, ...LIP_LOW]), gap = P[14].y - P[13].y, mw = Math.abs(P[291].x - P[61].x);
  c.fillStyle = css(lip); trace(c, at(LIP_OUT), true); c.globalAlpha = .82; c.fill(); c.globalAlpha = 1;
  if (gap > fh * .022) { c.save(); trace(c, inner, true); c.fillStyle = "#3a1418"; c.fill(); c.clip(); c.fillStyle = "#f6f1e8"; const t = Math.min(gap * .62, fh * .05); c.beginPath(); at(LIP_TOP).forEach((v, i) => i ? c.lineTo(v.x, v.y - 2) : c.moveTo(v.x, v.y - 2)); at(LIP_TOP).reverse().forEach(v => c.lineTo(v.x, v.y + t)); c.fill(); if (gap > fh * .07) { c.fillStyle = "#b9444c"; c.beginPath(); c.ellipse(P[14].x, P[14].y + gap * .06, mw * .24, gap * .3, 0, 0, 7); c.fill(); } c.restore(); c.strokeStyle = ink; c.lineWidth = lw(.012); trace(c, inner, true); c.stroke(); }
  else { c.strokeStyle = ink; c.lineWidth = lw(.02); trace(c, [P[61], ...at(LIP_TOP).slice(1, -1), P[291]], false); c.stroke(); }
  c.strokeStyle = css(C.dark); c.lineWidth = lw(.014); c.beginPath(); c.moveTo(P[17].x - mw * .16, P[17].y + fh * .03); c.quadraticCurveTo(P[17].x, P[17].y + fh * .044, P[17].x + mw * .16, P[17].y + fh * .03); c.stroke();
  if (mood === "win") { c.strokeStyle = css(mix(C.dark, INK, .3)); c.lineWidth = lw(.011); for (const s of [-1, 1]) { const m = P[s < 0 ? 61 : 291]; c.beginPath(); c.moveTo(m.x + s * fh * .035, m.y - fh * .05); c.quadraticCurveTo(m.x + s * fh * .06, m.y - fh * .005, m.x + s * fh * .035, m.y + fh * .035); c.stroke(); } }
  if (opt.freckles) { c.fillStyle = css(mix(C.dark, [110, 52, 30], .45)); [[-.3, .02], [-.24, .05], [-.35, .06], [-.2, .01], [-.28, .09], [-.15, .06], [.3, .02], [.24, .05], [.35, .05], [.2, .01], [.28, .09], [.15, .06], [.02, -.02], [-.04, .03]].forEach(([u, v], i) => { const a = p.pts[234], b = p.pts[454], n = p.pts[195]; disc(c, n.x + (b.x - a.x) * u, n.y + (b.y - a.y) * u + fh * (v + .035), fh * (.0062 + i % 3 * .0014)); }); }
  if (opt.glasses) { const o = p.pts; c.strokeStyle = ink; c.lineWidth = lw(.022); const e = [mixP(o[33], o[133]), mixP(o[263], o[362])], rx = fw * .175, ry = fh * .115; for (const m of e) { c.beginPath(); c.roundRect ? c.roundRect(m.x - rx, m.y - ry * .85, rx * 2, ry * 1.9, rx * .5) : c.ellipse(m.x, m.y, rx, ry, 0, 0, 7); c.fillStyle = "rgba(200,232,245,.16)"; c.fill(); c.stroke(); } c.beginPath(); c.moveTo(e[0].x + rx, e[0].y - ry * .1); c.quadraticCurveTo((e[0].x + e[1].x) / 2, e[0].y - ry * .45, e[1].x - rx, e[1].y - ry * .1); c.moveTo(e[0].x - rx, e[0].y - ry * .2); c.lineTo(o[234].x - fw * .06, o[234].y); c.moveTo(e[1].x + rx, e[1].y - ry * .2); c.lineTo(o[454].x + fw * .06, o[454].y); c.stroke(); }
}
const disc = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };

return {prepare,drawSheet,photoFace};
})();
