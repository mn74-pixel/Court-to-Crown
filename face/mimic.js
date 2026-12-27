window.CourtFace.mimic = (() => {
"use strict";
// Expressions, from SlingToon's face-mimic.js. There the photo itself is warped.
// Here the head is a drawing, so the 478 face points move and the face is drawn again: lines stay crisp.
const POINTS = { browLeftOuter: 70, browLeftMid: 105, browLeftInner: 107, browRightOuter: 300, browRightMid: 334, browRightInner: 336, eyeLeftTop: 159, eyeLeftBottom: 145, eyeRightTop: 386, eyeRightBottom: 374, mouthLeft: 61, mouthRight: 291, mouthTop: 13, mouthBottom: 14, mouthUpper: 0, mouthLower: 17, noseTip: 4, chin: 152, cheekLeft: 205, cheekRight: 425 };
const OVAL = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109];
/* offsets in units of face height, y down */
const EXPR = {
  neutral: {}, blink: {},
  focus: { browLeftMid: [.01, .035], browRightMid: [-.01, .035], browLeftInner: [.02, .06], browRightInner: [-.02, .06], browLeftOuter: [0, -.01], browRightOuter: [0, -.01], eyeLeftTop: [0, .022], eyeRightTop: [0, .022], eyeLeftBottom: [0, -.01], eyeRightBottom: [0, -.01], mouthLeft: [-.02, .005], mouthRight: [.02, .005] },
  flight: { browLeftMid: [0, -.06], browRightMid: [0, -.06], browLeftInner: [0, -.055], browRightInner: [0, -.055], browLeftOuter: [0, -.04], browRightOuter: [0, -.04], eyeLeftTop: [0, -.02], eyeRightTop: [0, -.02], mouthTop: [0, -.012], mouthUpper: [0, -.012], mouthBottom: [0, .06], mouthLower: [0, .06], mouthLeft: [.02, .01], mouthRight: [-.02, .01] },
  win: { mouthLeft: [-.055, -.045], mouthRight: [.055, -.045], mouthTop: [0, -.012], mouthUpper: [0, -.014], mouthBottom: [0, .062], mouthLower: [0, .06], browLeftMid: [0, -.05], browRightMid: [0, -.05], browLeftInner: [0, -.03], browRightInner: [0, -.03], browLeftOuter: [0, -.03], browRightOuter: [0, -.03], eyeLeftBottom: [0, -.022], eyeRightBottom: [0, -.022] },
  miss: { browLeftOuter: [0, .04], browRightOuter: [0, .04], browLeftInner: [.01, -.045], browRightInner: [-.01, -.045], eyeLeftTop: [0, .02], eyeRightTop: [0, .02], mouthLeft: [-.01, .045], mouthRight: [.01, .045], mouthTop: [0, -.005], mouthLower: [0, -.01] } };
const MOODS = Object.keys(EXPR);
function express(pts, mood, faceH, strength = 1) {
  const shift = EXPR[mood] || {}, act = []; for (const n in shift) if (pts[POINTS[n]]) act.push([pts[POINTS[n]], shift[n]]);
  if (!act.length) return pts;
  const rim = OVAL.map(i => pts[i]).filter(Boolean), s2 = 2 * (faceH * .085) ** 2;
  return pts.map(p => { let x = 0, y = 0, w = 0, top = 0; for (const [a, m] of act) { const k = Math.exp(-((p.x - a.x) ** 2 + (p.y - a.y) ** 2) / s2); x += m[0] * k; y += m[1] * k; w += k; top = Math.max(top, k); } if (w < 1e-4) return p; let r = 0; for (const a of rim) r = Math.max(r, Math.exp(-((p.x - a.x) ** 2 + (p.y - a.y) ** 2) / (s2 * .25))); const g = top * (1 - r) * faceH * strength / w; return { x: p.x + x * g, y: p.y + y * g }; });
}

return {MOODS,express};
})();
