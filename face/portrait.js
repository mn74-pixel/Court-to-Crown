window.CourtFace = {};
window.CourtFace.bounds = (() => {
"use strict";
// Where the head ends and which mask pixels belong to it. From FaceKit (SlingToon, portrait.js).
const clamp = (value, minimum, maximum) => Math.max(minimum, Math.min(maximum, value));
const FACE_CATEGORIES = Object.freeze({
  BACKGROUND: 0,
  HAIR: 1,
  BODY_SKIN: 2,
  FACE_SKIN: 3,
  CLOTHES: 4,
  ACCESSORIES: 5,
});

function boundsFromLandmarks(landmarks, indices = null) {
  const selected = indices?.length ? indices.map((index) => landmarks[index]).filter(Boolean) : landmarks;
  if (!selected?.length) return { left: 0.25, top: 0.2, right: 0.75, bottom: 0.82, width: 0.5, height: 0.62 };
  let left = 1;
  let top = 1;
  let right = 0;
  let bottom = 0;
  for (const point of selected) {
    left = Math.min(left, point.x);
    top = Math.min(top, point.y);
    right = Math.max(right, point.x);
    bottom = Math.max(bottom, point.y);
  }
  return { left, top, right, bottom, width: right - left, height: bottom - top };
}

function deriveHeadBounds(landmarks, mask) {
  const face = boundsFromLandmarks(landmarks);
  // Follow the detected face instead of reserving a large fixed skull area.
  // This gives a distant face the same final framing as a close selfie.
  const fallback = {
    left: clamp(face.left - face.width * 0.16, 0, 1),
    right: clamp(face.right + face.width * 0.16, 0, 1),
    top: clamp(face.top - face.height * 0.27, 0, 1),
    bottom: clamp(face.bottom + face.height * 0.11, 0, 1),
  };

  const hairX = [];
  const hairY = [];
  let foundHair = false;
  const scanLeft = clamp(face.left - face.width * 0.52, 0, 1);
  const scanRight = clamp(face.right + face.width * 0.52, 0, 1);
  const scanTop = clamp(face.top - face.height * 0.95, 0, 1);
  const scanBottom = clamp(face.top + face.height * 0.62, 0, 1);

  if (mask && mask.categories?.length === mask.width * mask.height) {
    for (let y = 0; y < mask.height; y += 1) {
      const normalizedY = (y + 0.5) / mask.height;
      if (normalizedY < scanTop || normalizedY > scanBottom) continue;
      for (let x = 0; x < mask.width; x += 1) {
        const normalizedX = (x + 0.5) / mask.width;
        if (normalizedX < scanLeft || normalizedX > scanRight) continue;
        if (mask.categories[y * mask.width + x] !== FACE_CATEGORIES.HAIR) continue;
        hairX.push(normalizedX);
        hairY.push(normalizedY);
      }
    }
  }

  foundHair = hairX.length >= 2;
  hairX.sort((a, b) => a - b);
  hairY.sort((a, b) => a - b);
  const percentile = (values, amount, fallbackValue) => values.length
    ? values[Math.round((values.length - 1) * amount)]
    : fallbackValue;
  const hairLeft = percentile(hairX, 0.02, fallback.left);
  const hairRight = percentile(hairX, 0.98, fallback.right);
  const hairTop = percentile(hairY, 0.02, fallback.top);

  const left = clamp(Math.min(fallback.left, hairLeft - (foundHair ? face.width * 0.055 : 0)), 0, 1);
  const right = clamp(Math.max(fallback.right, hairRight + (foundHair ? face.width * 0.055 : 0)), 0, 1);
  const top = clamp(Math.min(fallback.top, hairTop - (foundHair ? face.height * 0.045 : 0)), 0, 1);
  const bottom = fallback.bottom;
  return { left, top, right, bottom, width: right - left, height: bottom - top, face, foundHair };
}

function isHeadPixel(category, normalizedX, normalizedY, headBounds) {
  const face = headBounds.face;
  if (
    normalizedX < headBounds.left || normalizedX > headBounds.right ||
    normalizedY < headBounds.top || normalizedY > headBounds.bottom
  ) return false;
  if (category === FACE_CATEGORIES.HAIR || category === FACE_CATEGORIES.FACE_SKIN) return true;
  if (category === FACE_CATEGORIES.ACCESSORIES) {
    return normalizedY <= face.bottom + face.height * 0.05;
  }
  if (category === FACE_CATEGORIES.BODY_SKIN) {
    const earBand = normalizedX >= face.left - face.width * 0.14 && normalizedX <= face.right + face.width * 0.14;
    const verticalBand = normalizedY >= face.top + face.height * 0.14 && normalizedY <= face.bottom + face.height * 0.09;
    return earBand && verticalBand;
  }
  return false;
}

return {deriveHeadBounds,isHeadPixel,FACE_CATEGORIES};
})();
