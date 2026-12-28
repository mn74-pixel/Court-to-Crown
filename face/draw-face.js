window.CourtFace.studio = (() => {
"use strict";
// Auto-fit via local models, or use the manual oval without a server.
const {prepare,drawSheet,photoFace}=CourtFace.style;
const {measure,EYES,MOUTH}=CourtFace.manual;
const base=document.currentScript.src;
const at = p => new URL(p, base).href;
/* Claude serves no binary model files to a page, so there the same bytes come as text. */
const text = /claude|anthropic|frame\.localhost/.test(location.hostname), parts = [["face_landmarker", 3758596], ["selfie_multiclass", 16371837]];
const pull = async (name, size, add) => {
  const res = await fetch(at(`../models/${name}.${text ? "json" : "bin"}?v=10`)); if (!res.ok) throw new Error(`load ${name} ${res.status}`);
  const rd = res.body.getReader(), out = new Uint8Array(size), td = new TextDecoder(); let o = 0, left = "";
  const put = s => { const b = atob(s); for (let i = 0; i < b.length; i++) out[o++] = b.charCodeAt(i); };
  for (;;) { const { done, value } = await rd.read(); if (done) break; if (!text) { out.set(value, o); o += value.length; add(value.length); continue; } left += td.decode(value, { stream: true }).replace(/"/g, ""); const n = left.length & ~3; const was = o; put(left.slice(0, n)); left = left.slice(n); add(o - was); }
  if (o !== size) throw new Error(`load ${name} ${o}/${size}`); return out;
};
let ready = null;
const load = onPart => ready ||= (async () => {
  let n = 0; const all = parts[0][1] + parts[1][1], add = k => { n += k; onPart(Math.min(1, n / all)); };
  const [v, a, b] = await Promise.all([import(at("./vision_bundle.js?v=12")), pull(...parts[0], add), pull(...parts[1], add)]);
  const files = await v.FilesetResolver.forVisionTasks(at(".").replace(/\/$/, ""));
  const F = v.FaceLandmarker;
  // CPU on purpose: the GPU path mixes up hair and skin labels on iOS Safari.
  const marks = await F.createFromOptions(files, { baseOptions: { modelAssetBuffer: a, delegate: "CPU" }, runningMode: "IMAGE", numFaces: 5, minFaceDetectionConfidence: .5, minFacePresenceConfidence: .5 });
  const seg = await v.ImageSegmenter.createFromOptions(files, { baseOptions: { modelAssetBuffer: b, delegate: "CPU" }, runningMode: "IMAGE", outputCategoryMask: true, outputConfidenceMasks: true });
  return { marks, seg };
})().catch(e => { ready = null; throw e; });
const box = m => { let l = 1, t = 1, r = 0, b = 0; for (const p of m) { l = Math.min(l, p.x); r = Math.max(r, p.x); t = Math.min(t, p.y); b = Math.max(b, p.y); } return { l, t, r, b, w: r - l, h: b - t }; };
const surface = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
const SIZE = 768, SPAN = 2.5;
/* a frame is a square on the photo: centre, side and tilt, in photo pixels. The face fills the same part of it every time. */
const frameOf = (m, W, H) => { const b = box(m), fh = b.h * H, roll = Math.atan2((m[263].y - m[33].y) * H, (m[263].x - m[33].x) * W), side = Math.max(b.w * W, fh) * SPAN; return { cx: (b.l + b.r) / 2 * W + Math.sin(roll) * fh * .1, cy: (b.t + b.b) / 2 * H - Math.cos(roll) * fh * .1, side, roll, fh }; };
const toPhoto = (p, f) => { const z = f.side / SIZE, x = (p.x - .5) * SIZE * z, y = (p.y - .5) * SIZE * z, c = Math.cos(f.roll), s = Math.sin(f.roll); return { x: f.cx + x * c - y * s, y: f.cy + x * s + y * c }; };
const toFrame = (x, y, f) => { const c = Math.cos(f.roll), s = Math.sin(f.roll), a = x - f.cx, b = y - f.cy; return { x: (a * c + b * s) / f.side + .5, y: (b * c - a * s) / f.side + .5 }; };
/** paints what a frame sees */
function look(photo, f, cv, zoom = 1) { const g = cv.getContext("2d", { willReadFrequently: true }), S = cv.width, z = S / f.side * zoom; g.fillStyle = "#808080"; g.fillRect(0, 0, S, S); g.imageSmoothingQuality = "high"; g.save(); g.translate(S / 2, S / 2); g.rotate(-f.roll); g.scale(z, z); g.drawImage(photo, -f.cx, -f.cy); g.restore(); return g; }
const seen = new WeakMap();
/** Finds the faces, fits the frame to one of them and measures it. With a frame from the player it takes the face nearest to the oval and
    settles on it by itself. Returns { error, faces } or { crop, marks, mask, warn, data, frame, faces }. Nothing here is saved. */
async function analyse(photo, onPart = () => {}, wish = null) {
  const k = await load(onPart), W = photo.width, H = photo.height;
  if (!seen.has(photo)) seen.set(photo, (k.marks.detect(photo).faceLandmarks || []).map(m => frameOf(m, W, H)).sort((a, b) => b.side - a.side));
  const faces = seen.get(photo); let f = wish || faces[0]; if (!f) return { error: "noface", faces }; f = { ...f };
  const crop = surface(SIZE, SIZE); let marks = null, g;
  for (let n = 0; n < 3; n++) { g = look(photo, f, crop); const all = k.marks.detect(crop).faceLandmarks || []; if (!all.length) { if (marks) break; return { error: "noface", faces, frame: f }; }
    marks = all.sort((a, b) => Math.hypot(a[4].x - .5, a[4].y - .54) - Math.hypot(b[4].x - .5, b[4].y - .54))[0];
    const px = marks.map(p => { const q = toPhoto(p, f); return { x: q.x / W, y: q.y / H }; }), t = frameOf(px, W, H);
    if (Math.hypot(t.cx - f.cx, t.cy - f.cy) < f.side * .03 && Math.abs(t.side / f.side - 1) < .06 && Math.abs(t.roll - f.roll) < .04 || n === 2) break; f = t; }
  f.fh = f.side / SPAN; if (f.fh < 40) return { error: "small", faces, frame: f };
  if (!faces.some(o => Math.hypot(o.cx - f.cx, o.cy - f.cy) < f.side * .2)) faces.push({ ...f });
  const r=k.seg.segment(crop),mask={};
  try{
    const m=r.categoryMask;
    mask.width=m.width;mask.height=m.height;mask.categories=new Uint8Array(m.getAsUint8Array());
    const masks=r.confidenceMasks;
    if(masks?.length===6){
      const hair=masks[1].getAsFloat32Array(),face=masks[3].getAsFloat32Array(),body=masks[2].getAsFloat32Array(),extra=masks[5].getAsFloat32Array();
      if(hair.length===mask.categories.length){
        mask.prob=new Float32Array(hair.length);
        for(let i=0;i<hair.length;i++)mask.prob[i]=Math.min(1,hair[i]+face[i]+body[i]+extra[i]);
      }
    }
  }finally{r.close()}
  const a = Math.hypot(marks[4].x - marks[234].x, marks[4].y - marks[234].y), b = Math.hypot(marks[454].x - marks[4].x, marks[454].y - marks[4].y), turn = Math.min(a, b) / Math.max(a, b);
  const d = g.getImageData(0, 0, SIZE, SIZE).data; let lum = 0; for (const p of marks) { const i = ((Math.min(SIZE - 1, Math.max(0, p.y * SIZE | 0))) * SIZE + Math.min(SIZE - 1, Math.max(0, p.x * SIZE | 0))) * 4; lum += .3 * d[i] + .59 * d[i + 1] + .11 * d[i + 2]; }
  if (turn < .2) return { error: "turned", faces, frame: f };
  const others = faces.filter(o => Math.hypot(o.cx - f.cx, o.cy - f.cy) > f.side * .2).map(o => toFrame(o.cx, o.cy, f)).filter(p => Math.abs(p.x - .5) < 1 && Math.abs(p.y - .5) < 1);
  return { crop, marks, mask, others, frame: f, faces, keep: others.length ? .36 : .5, warn: turn < .52 ? "turned" : lum / marks.length < 42 ? "dark" : "", data: prepare(crop, marks, mask, others) };
}
/** Without the face finder: trusts the player's own aim. */
function byHand(photo, wish) { const f = wish ? { ...wish } : { cx: photo.width / 2, cy: photo.height * .46, side: Math.min(photo.width, photo.height) * 1.35, roll: 0 }, crop = surface(SIZE, SIZE); look(photo, f, crop); const m = measure(crop); return { ...m, crop, others: [], frame: f, faces: [], keep: .5, warn: "hand", hand: true, data: prepare(crop, m.marks, m.mask, []) }; }
/** How much hair to keep around the face, 0..1. */
const trim = (a, keep) => { if (keep !== a.keep) { a.keep = keep; a.data = prepare(a.crop, a.marks, a.mask, a.others, keep); } };
/** Draws the analysed face; quick enough to call again on every slider move. */
const draw = (a, opt) => opt.photo ? photoFace(a.data) : drawSheet(a.data, opt);
const ZOOM = 1.25;
/** The view in the editor: the photo inside the frame, the found head lit up, and the oval. */
function scan(photo, f, a, cv) { const S = cv.width, c = look(photo, f, cv, ZOOM);
  if (a) { const m = a.mask, t = surface(m.width, m.height), g = t.getContext("2d"), d = g.createImageData(m.width, m.height); for (let i = 0; i < m.categories.length; i++) { const k = m.categories[i]; d.data.set(k === 1 ? [79, 179, 217, 90] : k === 3 ? [255, 210, 58, 40] : [21, 17, 19, 150], i * 4); } g.putImageData(d, 0, 0); const w = S * ZOOM, o = (S - w) / 2; c.drawImage(t, o, o, w, w); c.fillStyle = "#fff"; if (!a.hand) for (let i = 0; i < 468; i += 4) c.fillRect(a.marks[i].x * w + o - .8, a.marks[i].y * w + o - .8, 1.6, 1.6); }
  const u = S * ZOOM / SPAN, oval = r => { c.beginPath(); c.ellipse(S / 2, S / 2 + u * .1, u * .385 * r, u * .52 * r, 0, 0, 7); }; if (!a) { c.fillStyle = "rgba(21,17,19,.55)"; oval(1.06); c.rect(S, 0, -S, S); c.fill("evenodd"); } oval(1.06); c.strokeStyle = "#151113"; c.lineWidth = 7; c.stroke(); c.strokeStyle = a ? "#ffd23a" : "#f2efe9"; c.lineWidth = 4; c.setLineDash(a ? [] : [10, 8]); c.stroke(); c.setLineDash([]); if (a ? a.hand : true) { c.strokeStyle = a ? '#ffd23a' : '#f2efe9'; c.lineWidth = 2; for (const y of [EYES, MOUTH]) { const w = u * (y < 0 ? .36 : .2); c.beginPath(); c.moveTo(S / 2 - w, S / 2 + u * (.1 + y)); c.lineTo(S / 2 + w, S / 2 + u * (.1 + y)); c.stroke(); } } }
/** view pixels to photo pixels, for dragging */
const reach = (f, cv) => f.side / cv.clientWidth / ZOOM;
const thumb = (photo, f, cv) => look(photo, f, cv, 1.7);

return {analyse,byHand,trim,draw,scan,reach,thumb};
})();
