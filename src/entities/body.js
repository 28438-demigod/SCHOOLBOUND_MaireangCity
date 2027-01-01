// The shape and the paint of a person. One smooth skinned surface per limb
// (lofted from cross-sections, joints blended between two bones), a modelled
// head, and one hand-painted texture sheet shared by everybody: faces, cloth
// folds, seams, buttons, hair. All lengths are fractions of the body height.
import * as THREE from 'three';
import { litMat, materialTier } from '../world/builder.js';
import { texFromCanvas } from '../world/textures.js';
import { clamp, lerp, rng } from '../core/util.js';
import { paintBands, paintInk, paintKhaoma, paintPrint } from './prints.js';
import { paintTattoo } from './tattoos.js';
import { FACES, FX, FY, SKIN, chinTo, faceIndex, faceShape, gauss, mix, paintFace, ss } from './face.js';

export const BONES = ['root', 'hips', 'spine', 'head', 'armL', 'foreL', 'armR', 'foreR', 'thighL', 'shinL', 'footL', 'thighR', 'shinR', 'footR', 'fistL', 'fistR', 'lapL', 'lapR'];
const BI = Object.fromEntries(BONES.map((b, i) => [b, i]));
export { SKIN };

// joint heights and offsets
export const JOINT = { ankle: 0.045, knee: 0.285, hip: 0.52, waist: 0.6, chest: 0.72, shoulder: 0.805, neck: 0.852, headC: 0.925, elbow: 0.64, wrist: 0.495, knuckle: 0.444, hx: 0.048 };

// ================================================================ paint ===
// A sheet of 256 px tiles, 8 to a row. First the faces (face.js: every
// skin and age), then greys that multiply the colour of the cloth, skin or hair.
const T = 256, COLS = 8, K0 = FACES.length; // (the first tile after the faces)
const on = (k, ...sub) => [(K0 + k) % COLS, Math.floor((K0 + k) / COLS), ...sub];
const TILE = { shirt: on(0), polo: on(1), tee: on(2), trouser: on(3), sleeve: on(4), skin: on(5), hair: on(6), plain: on(7, 0, 0), shoe: on(7, 1, 0), camo: on(7, 0, 1), pleat: on(7, 1, 1), leopard: on(8), farm: on(9), optic: on(10), che: on(11), rasta: on(12), khaoma: on(13), ink: on(14), bust: on(15) };
// Below them two rows for the player's own skin, finer, so that tattoos show well (tattoos.js): the trunk
// all the way round, the two arms from the shoulder to the wrist, and the neck in a tile of its own.
const KR = Math.ceil((K0 + 17) / COLS), ROWS = KR + 2, area = (c, r, w, h) => ({ c, r, w, h });
const OWN = { torso: area(0, KR, 4, 2), armL: area(4, KR, 2, 2), armR: area(6, KR, 2, 2), neck: area(...on(16), 1, 1) };
const faceTile = (o) => { const i = faceIndex(o); return [i % COLS, Math.floor(i / COLS)]; };
function tileUV(t, u, v) {
  if (t.w) { const m = 0.008; return [(t.c + t.w * (m + (1 - 2 * m) * clamp(u, 0, 1))) / COLS, 1 - (t.r + t.h * (m + (1 - 2 * m) * (1 - clamp(v, 0, 1)))) / ROWS]; }
  const sub = t.length > 2, m = sub ? 0.06 : 0.025, s = sub ? 0.5 : 1;
  const x = t[0] + (sub ? t[2] * 0.5 : 0) + s * (m + (1 - 2 * m) * clamp(u, 0, 1)), y = t[1] + (sub ? t[3] * 0.5 : 0) + s * (m + (1 - 2 * m) * (1 - clamp(v, 0, 1)));
  return [x / COLS, 1 - y / ROWS];
}
function paintCloth(g, kind, R) {
  if (kind === 'farm' || kind === 'optic' || kind === 'che') return paintPrint(g, kind);
  if (kind === 'khaoma') return paintKhaoma(g);
  if (kind === 'ink') return paintInk(g);
  if (kind === 'bust') { g.fillStyle = '#fff'; g.fillRect(0, 0, T, T); g.scale(T / 1024, T / 512); return paintTrunk(g); }
  const base = { skin: 255, hair: 206, plain: 255 }[kind] ?? 246;
  const grey = (v, a = 1) => `rgba(${v},${v},${v},${a})`;
  g.fillStyle = grey(base); g.fillRect(0, 0, T, T);
  if (kind === 'plain') return;
  if (kind === 'leopard') { // rosettes: a broken dark ring round a darker middle, row by row, and small spots between
    for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) {
      const x = ((i + (j % 2) / 2 + (R() - 0.5) * 0.3) / 9) * T, y = ((j + 0.5 + (R() - 0.5) * 0.3) / 9) * T, r = T / 25 * (0.85 + R() * 0.3), a = R() * 6.28;
      for (const wrap of [0, -T]) { g.fillStyle = grey(190); g.beginPath(); g.ellipse(x + wrap, y, r * 0.8, r * 0.7, a, 0, 7); g.fill(); g.strokeStyle = grey(38); g.lineWidth = r * 0.62; g.lineCap = 'round'; for (let k = 0; k < 3; k++) { g.beginPath(); g.ellipse(x + wrap, y, r, r * 0.86, a, k * 2.1, k * 2.1 + 1.15 + (k % 2) * 0.3); g.stroke(); } }
      g.fillStyle = grey(44); g.beginPath(); g.arc(x + T / 18, y + T / 17, r * 0.3, 0, 7); g.fill();
    }
    return;
  }
  if (kind === 'rasta') paintBands(g);
  const X = (u) => T * (0.025 + 0.95 * u), Y = (v) => T * (0.975 - 0.95 * v);
  const soft = (pts, w, v, a) => { g.strokeStyle = grey(v); g.lineCap = 'round'; for (let k = 5; k > 0; k--) { g.globalAlpha = a / 5; g.lineWidth = w * k / 2.6; g.beginPath(); g.moveTo(X(pts[0]), Y(pts[1])); g.quadraticCurveTo(X(pts[2]), Y(pts[3]), X(pts[4]), Y(pts[5])); g.stroke(); } g.globalAlpha = 1; };
  const fold = (u0, v0, u1, v1, w = 7, a = 0.34, bend = 0.03) => { a *= kind === 'sleeve' ? 0.4 : kind === 'trouser' ? 0.75 : 0.55; const mu = (u0 + u1) / 2 + bend, mv = (v0 + v1) / 2 - bend; soft([u0, v0, mu, mv, u1, v1], w, 70, a); soft([u0 + 0.022, v0 + 0.012, mu + 0.022, mv + 0.012, u1 + 0.022, v1 + 0.012], w * 0.8, 255, a * 0.8); };
  const seam = (u0, v0, u1, v1, a = 0.45, w = 1.3) => { g.strokeStyle = grey(50, a); g.lineWidth = w; g.beginPath(); g.moveTo(X(u0), Y(v0)); g.lineTo(X(u1), Y(v1)); g.stroke(); };
  const bandU = (u, w, v, a) => { for (let k = 6; k > 0; k--) { g.fillStyle = grey(v, a / 6); g.fillRect(X(u - w * k / 6), 0, 0.95 * T * 2 * w * k / 6, T); } };
  const bandV = (v0, w, v, a) => { for (let k = 6; k > 0; k--) { g.fillStyle = grey(v, a / 6); g.fillRect(0, Y(v0 + w * k / 6), T, 0.95 * T * 2 * w * k / 6); } };
  if (kind === 'skin') { bandV(0.52, 0.05, 90, 0.16); bandU(0.02, 0.16, 60, 0.2); bandU(0.98, 0.16, 60, 0.2); return; }
  if (kind === 'hair') {
    for (let k = 0; k < 420; k++) { const u = R(), w = 0.6 + R() * 2.2, v = R() < 0.55 ? 40 + R() * 60 : 235 + R() * 20; g.strokeStyle = grey(v | 0, 0.16 + R() * 0.3); g.lineWidth = w; g.beginPath(); const y = R() * T; g.moveTo(u * T, y); g.quadraticCurveTo(u * T + (R() - 0.5) * 14, y + 40, u * T + (R() - 0.5) * 18, y + 60 + R() * 120); g.stroke(); }
    bandV(0.02, 0.14, 0, 0.35); return;
  }
  // woven cloth: a faint grain, darker under the arms and down the sides
  for (let k = 0; k < 2600; k++) { g.fillStyle = grey(R() < 0.5 ? 190 : 255, 0.1); g.fillRect(R() * T, R() * T, 1 + R() * 2, 1); }
  if (kind === 'shirt' || kind === 'polo' || kind === 'tee') {
    bandU(0.25, 0.1, 60, 0.42); bandU(0.75, 0.1, 60, 0.42);
    bandV(0.02, 0.08, 60, 0.3);
    for (const s of [-1, 1]) { // front: from the armpits towards the chest, and gathered at the waist
      fold(0.5 + s * 0.2, 0.72, 0.5 + s * 0.09, 0.55, 8, 0.4, s * 0.02); fold(0.5 + s * 0.21, 0.6, 0.5 + s * 0.12, 0.36, 9, 0.36, s * 0.03);
      fold(0.5 + s * 0.17, 0.3, 0.5 + s * 0.06, 0.16, 8, 0.34, -s * 0.02); fold(0.5 + s * 0.1, 0.02, 0.5 + s * 0.12, 0.2, 7, 0.42, s * 0.01);
      fold(0.5 + s * 0.19, 0.02, 0.5 + s * 0.17, 0.24, 7, 0.4, 0); fold(0.5 + s * 0.045, 0.02, 0.5 + s * 0.06, 0.12, 6, 0.36, 0);
      const b = s > 0 ? 0.02 : 0.98; // back
      fold(b + s * 0.17, 0.7, b + s * 0.04, 0.5, 9, 0.4, 0); fold(b + s * 0.15, 0.4, b + s * 0.05, 0.22, 9, 0.36, 0); fold(b + s * 0.08, 0.02, b + s * 0.09, 0.22, 7, 0.4, 0); fold(b + s * 0.15, 0.02, b + s * 0.14, 0.16, 7, 0.36, 0);
    }
    seam(0, 0.8, 0.2, 0.8, 0.3); seam(0.8, 0.8, 1, 0.8, 0.3);
    if (kind === 'shirt') {
      seam(0.482, 0, 0.482, 1, 0.42); seam(0.518, 0, 0.518, 1, 0.55); bandU(0.524, 0.008, 40, 0.3);
      for (let k = 0; k < 7; k++) { g.fillStyle = grey(110); g.beginPath(); g.arc(X(0.5) + 0.8, Y(0.06 + k * 0.145) + 0.8, 3, 0, 7); g.fill(); g.fillStyle = grey(252); g.beginPath(); g.arc(X(0.5), Y(0.06 + k * 0.145), 2.3, 0, 7); g.fill(); }
      g.strokeStyle = grey(60, 0.55); g.lineWidth = 1.4; g.beginPath(); g.moveTo(X(0.575), Y(0.66)); g.lineTo(X(0.575), Y(0.45)); g.lineTo(X(0.61), Y(0.42)); g.lineTo(X(0.645), Y(0.45)); g.lineTo(X(0.645), Y(0.66)); g.stroke(); seam(0.57, 0.66, 0.65, 0.66, 0.6, 2.4); seam(0.575, 0.635, 0.645, 0.635, 0.3);
    } else if (kind === 'polo') { seam(0.485, 1, 0.485, 0.76, 0.5); seam(0.515, 1, 0.515, 0.76, 0.5); seam(0.485, 0.76, 0.515, 0.76, 0.5); for (const v of [0.8, 0.87, 0.94]) { g.fillStyle = grey(235); g.beginPath(); g.arc(X(0.5), Y(v), 2.2, 0, 7); g.fill(); g.strokeStyle = grey(90, 0.6); g.lineWidth = 0.8; g.stroke(); } }
    bandV(0.99, 0.05, 30, 0.3);
  } else if (kind === 'trouser' || kind === 'rasta') {
    bandU(0.02, 0.1, 40, 0.24); bandU(0.98, 0.1, 40, 0.24);
    if (kind !== 'rasta') { soft([0.5, 0, 0.5, 0.4, 0.5, 0.86], 5, 255, 0.55); soft([0.52, 0, 0.52, 0.4, 0.52, 0.86], 4, 60, 0.28); } // the ironed crease
    seam(0.25, 0, 0.25, 0.95, 0.4); seam(0.75, 0, 0.75, 0.95, 0.4);
    for (const s of [-1, 1]) {
      fold(0.5 + s * 0.2, 0.52, 0.5 + s * 0.04, 0.46, 8, 0.4, 0); fold(0.5 + s * 0.22, 0.42, 0.5 + s * 0.05, 0.4, 7, 0.36, 0); // knee
      fold(0.5 + s * 0.22, 0.9, 0.5 + s * 0.05, 0.8, 9, 0.42, 0); fold(0.5 + s * 0.2, 0.1, 0.5 + s * 0.02, 0.05, 8, 0.44, 0); fold(0.5 + s * 0.2, 0.17, 0.5 + s * 0.08, 0.12, 7, 0.32, 0);
      const b = s > 0 ? 0.02 : 0.98; fold(b, 0.5, b + s * 0.17, 0.46, 9, 0.46, 0); fold(b, 0.44, b + s * 0.16, 0.42, 8, 0.4, 0); fold(b, 0.08, b + s * 0.18, 0.04, 8, 0.4, 0); fold(b, 0.86, b + s * 0.18, 0.8, 9, 0.4, 0);
    }
    seam(0.02, 0.025, 0.98, 0.025, 0.4);
  } else if (kind === 'sleeve') {
    bandU(0.02, 0.12, 50, 0.24); bandU(0.98, 0.12, 50, 0.24); bandU(0.25, 0.09, 50, 0.2);
    for (const [a, b, c, d] of [[0.1, 0.85, 0.36, 0.7], [0.4, 0.8, 0.66, 0.64], [0.7, 0.88, 0.92, 0.7], [0.15, 0.55, 0.44, 0.46], [0.5, 0.5, 0.86, 0.44], [0.08, 0.34, 0.3, 0.24], [0.45, 0.3, 0.72, 0.2]]) fold(a, b, c, d, 8, 0.42, 0);
    seam(0, 0.07, 1, 0.07, 0.5); seam(0, 0.05, 1, 0.05, 0.25);
  }
}
function paintSmall(g, kind, R) { // 128 px tiles
  const S = T / 2, grey = (v, a = 1) => `rgba(${v},${v},${v},${a})`;
  g.fillStyle = grey(250); g.fillRect(0, 0, S, S);
  if (kind === 'shoe') {
    for (let k = 0; k < 5; k++) { g.strokeStyle = grey(70, 0.7); g.lineWidth = 4.5; g.beginPath(); g.moveTo(S * 0.36, S * (0.3 + k * 0.075)); g.lineTo(S * 0.64, S * (0.3 + k * 0.075)); g.stroke(); g.strokeStyle = grey(255); g.lineWidth = 2; g.stroke(); }
    g.strokeStyle = grey(60, 0.5); g.lineWidth = 1.5; for (const u of [0.31, 0.69]) { g.beginPath(); g.moveTo(S * u, S * 0.25); g.lineTo(S * u, S * 0.7); g.stroke(); }
    g.beginPath(); g.moveTo(0, S * 0.22); g.lineTo(S, S * 0.22); g.stroke();
  } else if (kind === 'camo') {
    for (const [v, n] of [[150, 16], [196, 14], [104, 12]]) for (let k = 0; k < n; k++) { g.fillStyle = grey(v); let x = R() * S, y = R() * S; for (let q = 0; q < 4; q++) { g.beginPath(); g.ellipse(x, y, 4 + R() * 9, 3 + R() * 5, R() * 3, 0, 7); g.fill(); x += (R() - 0.5) * 16; y += (R() - 0.5) * 10; } }
  } else if (kind === 'pleat') {
    for (let k = 0; k < 12; k++) { const x = S * (0.06 + 0.88 * k / 12), w = S * 0.88 / 12; const gr = g.createLinearGradient(x, 0, x + w, 0); gr.addColorStop(0, grey(120)); gr.addColorStop(0.3, grey(228)); gr.addColorStop(0.8, grey(255)); gr.addColorStop(1, grey(200)); g.fillStyle = gr; g.fillRect(x, 0, w + 1, S); }
  }
}

// A bare trunk (boxers, bout.js), 1024 x 512, the front in the middle: soft shading only, plain and sporty.
function paintTrunk(g) {
  const soft = (x, y, rx, ry, a) => { g.save(); g.translate(x, y); g.scale(rx, ry); const s = g.createRadialGradient(0, 0, 0, 0, 0, 1); s.addColorStop(0, `rgba(96,44,24,${a})`); s.addColorStop(1, 'rgba(96,44,24,0)'); g.fillStyle = s; g.fillRect(-1, -1, 2, 2); g.restore(); };
  for (const s of [-1, 1]) {
    soft(512 + s * 86, 262, 104, 26, 0.34); soft(512 + s * 168, 226, 40, 60, 0.22); soft(512 + s * 74, 74, 84, 14, 0.24); // under the chest, beside it, the collarbone
    soft(512 + s * 62, 400, 16, 110, 0.16); soft(512 + s * 256, 300, 70, 240, 0.26); // the belly's edge; down the sides
    for (const wx of [0, 1024]) { soft(wx + s * 104, 236, 90, 22, 0.24); soft(wx + s * 60, 170, 26, 92, 0.18); } // the shoulder blades
  }
  soft(512, 180, 14, 90, 0.26); soft(512, 390, 12, 110, 0.24); soft(512, 446, 9, 11, 0.5); for (const y of [318, 366]) soft(512, y, 74, 9, 0.16);
  for (const wx of [0, 1024]) soft(wx, 260, 16, 230, 0.32);
}
// The player's own skin with what เมฆ has drawn on it: painted when it changes, into the same sheet.
let sheet = null, ownKey = '';
export function paintOwn(ink = {}) {
  bodyMaterial();
  const key = JSON.stringify(ink || {}); if (key === ownKey) return; ownKey = key;
  const { g, k, map } = sheet, tone = (y0, h, a) => { const s = g.createLinearGradient(0, y0, 0, y0 + h); s.addColorStop(0, 'rgba(96,44,24,0)'); s.addColorStop(0.5, `rgba(96,44,24,${a})`); s.addColorStop(1, 'rgba(96,44,24,0)'); g.fillStyle = s; };
  const on = (t, w, h, fn) => { g.setTransform(k * t.w * T / w, 0, 0, k * t.h * T / h, t.c * T * k, t.r * T * k); g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip(); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); if (t.w > 1) { g.translate(w * 0.008, h * 0.008); g.scale(0.984, 0.984); } fn(); g.restore(); }; // (the edge that tileUV leaves out is painted over the seam)
  on(OWN.torso, 1024, 512, () => { paintTrunk(g); if (ink && ink.chest) { g.save(); g.translate(256, 0); paintTattoo(g, 'chest', ink.chest); g.restore(); } if (ink && ink.back) for (const x of [-256, 768]) { g.save(); g.beginPath(); g.rect(x < 0 ? -20 : 768, -8, 276, 540); g.clip(); g.translate(x, 0); paintTattoo(g, 'back', ink.back); g.restore(); } });
  for (const z of ['armL', 'armR']) on(OWN[z], 512, 1024, () => { // (the outside of the arm in the middle of the picture)
    tone(470, 170, 0.12); g.fillRect(0, 470, 512, 170); if (!ink || !ink[z]) return;
    const s = z === 'armL' ? 128 : -128; for (const x of [s - 512, s, s + 512]) { g.save(); g.translate(x, 0); g.beginPath(); g.rect(0, -16, 512, 1056); g.clip(); paintTattoo(g, z, ink[z]); g.restore(); }
  });
  on(OWN.neck, 512, 232, () => { tone(150, 160, 0.2); g.fillRect(0, 150, 512, 82); if (ink && ink.neck) paintTattoo(g, 'neck', ink.neck); });
  g.setTransform(1, 0, 0, 1, 0, 0); map.needsUpdate = true;
}

let sharedMat = null;
export function bodyMaterial() {
  if (sharedMat) return sharedMat;
  const k = materialTier() === 'low' ? 0.5 : 1;
  const c = document.createElement('canvas'); c.width = T * COLS * k; c.height = T * ROWS * k;
  const g = c.getContext('2d'), R = rng(77);
  const at = (col, row, fn, w = T) => { g.setTransform(k, 0, 0, k, col * T * k, row * T * k); g.save(); g.beginPath(); g.rect(0, 0, w, w); g.clip(); fn(); g.restore(); };
  FACES.forEach((f, i) => at(i % COLS, Math.floor(i / COLS), () => paintFace(g, T, f, R)));
  for (const [name, t] of Object.entries(TILE)) at(t[0] + (t[2] || 0) * 0.5, t[1] + (t[3] || 0) * 0.5, () => (t.length > 2 ? paintSmall(g, name, R) : paintCloth(g, name, R)), t.length > 2 ? T / 2 : T);
  const map = texFromCanvas(c, { repeat: false });
  sheet = { g, k, map };
  sharedMat = litMat({ vertexColors: true, map }, { roughness: 0.78 });
  return sharedMat;
}

// =============================================================== surfaces ==
// Smooth curve through rows of numbers keyed by their first column (monotone,
// so a limb never bulges past the sections it was given).
function curve(keys) {
  const k = [...keys].sort((a, b) => a[0] - b[0]), n = k.length, m = k[0].length;
  const slope = k.map((_, i) => Array.from({ length: m }, (_, c) => {
    if (i === 0 || i === n - 1) return 0;
    const d0 = (k[i][c] - k[i - 1][c]) / (k[i][0] - k[i - 1][0]), d1 = (k[i + 1][c] - k[i][c]) / (k[i + 1][0] - k[i][0]);
    return d0 * d1 <= 0 ? 0 : 2 * d0 * d1 / (d0 + d1);
  }));
  return (y) => {
    if (y <= k[0][0]) return k[0]; if (y >= k[n - 1][0]) return k[n - 1];
    let i = 0; while (y > k[i + 1][0]) i++;
    const h = k[i + 1][0] - k[i][0], t = (y - k[i][0]) / h, t2 = t * t, t3 = t2 * t;
    return k[i].map((p, c) => (2 * t3 - 3 * t2 + 1) * p + (t3 - 2 * t2 + t) * h * slope[i][c] + (-2 * t3 + 3 * t2) * k[i + 1][c] + (t3 - t2) * h * slope[i + 1][c]);
  };
}
// a cross-section [_, half width, front depth, back depth, squareness] at angle th (0 = front, + = the wearer's left)
function section(q, th) {
  const s = Math.sin(th), c = Math.cos(th), n = q[4] || 2;
  const r = Math.pow(Math.pow(Math.abs(s), n) + Math.pow(Math.abs(c), n), -1 / n);
  return [q[1] * r * s, (c > 0 ? q[2] : q[3]) * r * c];
}

class Mesh {
  constructor(H) { this.H = H; this.p = []; this.n = []; this.uv = []; this.c = []; this.si = []; this.sw = []; this.ix = []; }
  // rows x cols grid of points; `wrap`: the last column repeats the first.
  // Faces outward by itself: away from its own middle, or along `out`.
  // `like`: another set of points to take the shading from (a softer surface than the real one).
  grid(rows, cols, fn, { wrap = false, out = null, tile = TILE.plain, uv, color, weight, like = null }) {
    const base = this.p.length / 3, P = [], id = (i, j) => i * cols + j;
    for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) P.push(fn(i, j));
    const N = P.map(() => [0, 0, 0]), tri = [], V = like ? P.map((_, v) => like(Math.floor(v / cols), v % cols)) : P;
    let cx = 0, cy = 0, cz = 0; for (const q of P) { cx += q[0]; cy += q[1]; cz += q[2]; } cx /= P.length; cy /= P.length; cz /= P.length;
    let vol = 0;
    const add = (a, b, c) => {
      const A = V[a], B = V[b], C = V[c], ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = C[0] - A[0], vy = C[1] - A[1], vz = C[2] - A[2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      if (nx * nx + ny * ny + nz * nz < 1e-18) return;
      vol += out ? nx * out[0] + ny * out[1] + nz * out[2] : nx * (A[0] - cx) + ny * (A[1] - cy) + nz * (A[2] - cz);
      for (const v of [a, b, c]) { N[v][0] += nx; N[v][1] += ny; N[v][2] += nz; }
      tri.push(a, b, c);
    };
    for (let i = 0; i < rows - 1; i++) for (let j = 0; j < cols - 1; j++) { add(id(i, j), id(i, j + 1), id(i + 1, j + 1)); add(id(i, j), id(i + 1, j + 1), id(i + 1, j)); }
    const weld = (list) => { const s = [0, 0, 0]; for (const v of list) for (let k = 0; k < 3; k++) s[k] += N[v][k]; for (const v of list) N[v] = s; };
    if (wrap) for (let i = 0; i < rows; i++) weld([id(i, 0), id(i, cols - 1)]);
    for (const i of [0, rows - 1]) { const r = Array.from({ length: cols }, (_, j) => id(i, j)); if (r.every((v) => Math.abs(P[v][0] - P[r[0]][0]) + Math.abs(P[v][1] - P[r[0]][1]) + Math.abs(P[v][2] - P[r[0]][2]) < 1e-5)) weld(r); }
    const f = vol < 0 ? -1 : 1, col = new THREE.Color(), H = this.H;
    for (let k = 0; k < tri.length; k += 3) this.ix.push(base + tri[k], base + tri[k + (f > 0 ? 1 : 2)], base + tri[k + (f > 0 ? 2 : 1)]);
    let last = null;
    for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
      const v = id(i, j), q = P[v], n = N[v], l = f / (Math.hypot(...n) || 1);
      this.p.push(q[0] * H, q[1] * H, q[2] * H); this.n.push(n[0] * l, n[1] * l, n[2] * l);
      const [a, b] = uv ? uv(i, j, q) : [0.5, 0.5]; this.uv.push(...tileUV(tile, a, b));
      const cc = typeof color === 'function' ? color(i, j, q) : color; if (cc !== last) { col.set(cc); last = cc; } this.c.push(col.r, col.g, col.b);
      const w = typeof weight === 'string' ? [weight, 1] : weight(q, i, j);
      for (let k = 0; k < 4; k++) { this.si.push(k * 2 < w.length ? BI[w[k * 2]] : 0); this.sw.push(k * 2 < w.length ? w[k * 2 + 1] : 0); }
    }
  }
  // a limb or trunk: cross-sections `prof(y)` stacked at the heights `ys`
  loft(ys, prof, cols, o) {
    const cx = o.cx || 0, cz = o.cz || 0, a0 = o.from ?? -Math.PI, a1 = o.to ?? Math.PI, lo = Math.min(...ys), hi = Math.max(...ys);
    const v0 = o.v0 ?? lo, v1 = o.v1 ?? hi, cap = (o.capLo ? 1 : 0), rows = ys.length + cap + (o.capHi ? 1 : 0), whole = a1 - a0 > 6.28;
    const up = ys[ys.length - 1] > ys[0];
    this.grid(rows, cols + 1, (i, j) => {
      const first = up ? o.capLo : o.capHi, k = clamp(i - (first ? 1 : 0), 0, ys.length - 1), end = (first && i === 0) || ((up ? o.capHi : o.capLo) && i === rows - 1);
      const th = a0 + (a1 - a0) * (o.warp ? o.warp(j / cols) : j / cols), y = ys[k] + (o.tilt ? o.tilt(end ? Math.PI / 2 : th, ys[k]) : 0), q = prof(y, k), [x, z] = end ? [0, 0] : section(q, th);
      const g = o.mod ? o.mod(th, y, k) : 1;
      return [cx + (q[6] || 0) + x * g, y, cz + (q[5] || 0) + z * g];
    }, { wrap: whole, uv: (i, j, q) => [j / cols, (q[1] - v0) / (v1 - v0)], ...o });
  }
  // a bent tube through points [x, y, z, radius]
  tube(pts, sides, o) {
    this.grid(pts.length + 1, sides + 1, (i, j) => {
      const q = pts[Math.min(i, pts.length - 1)], a = pts[Math.max(0, Math.min(i, pts.length - 1) - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      let dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2]; const l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l;
      let ux = Math.abs(dy) > 0.7 ? 1 : 0, uy = Math.abs(dy) > 0.7 ? 0 : 1, uz = 0; const d = ux * dx + uy * dy; ux -= d * dx; uy -= d * dy; uz -= d * dz; const m = Math.hypot(ux, uy, uz); ux /= m; uy /= m; uz /= m;
      const wx = dy * uz - dz * uy, wy = dz * ux - dx * uz, wz = dx * uy - dy * ux, t = j / sides * Math.PI * 2, r = i === pts.length ? 0 : q[3], c = Math.cos(t) * r, s = Math.sin(t) * r * (o.flat || 1);
      return [q[0] + ux * c + wx * s, q[1] + uy * c + wy * s, q[2] + uz * c + wz * s];
    }, { wrap: true, uv: (i, j) => [j / sides, 1 - i / pts.length], ...o });
  }
  box(color, w, h, d, x, y, z, weight, { rx = 0, ry = 0, rz = 0 } = {}) {
    const g = new THREE.BoxGeometry(w, h, d); g.rotateX(rx); g.rotateZ(rz); g.rotateY(ry); g.translate(x, y, z);
    this.raw(g, color, weight);
  }
  ball(color, w, h, d, x, y, z, weight, seg = 10) { const g = new THREE.SphereGeometry(0.5, seg, Math.max(5, seg - 3)); g.scale(w, h, d); g.translate(x, y, z); this.raw(g, color, weight); }
  rod(color, w, h, x, y, z, weight, { rx = 0, rz = 0, seg = 8 } = {}) { const g = new THREE.CylinderGeometry(w / 2, w / 2, h, seg); g.rotateX(rx); g.rotateZ(rz); g.translate(x, y, z); this.raw(g, color, weight); }
  raw(g, color, weight) {
    const base = this.p.length / 3, P = g.attributes.position, N = g.attributes.normal, H = this.H, c = new THREE.Color(color), w = typeof weight === 'string' ? [weight, 1] : weight;
    for (let i = 0; i < P.count; i++) {
      this.p.push(P.getX(i) * H, P.getY(i) * H, P.getZ(i) * H); this.n.push(N.getX(i), N.getY(i), N.getZ(i)); this.uv.push(...tileUV(TILE.plain, 0.5, 0.5)); this.c.push(c.r, c.g, c.b);
      for (let k = 0; k < 4; k++) { this.si.push(k * 2 < w.length ? BI[w[k * 2]] : 0); this.sw.push(k * 2 < w.length ? w[k * 2 + 1] : 0); }
    }
    for (let i = 0; i < g.index.count; i++) this.ix.push(base + g.index.getX(i));
    g.dispose();
  }
  done() {
    const g = new THREE.BufferGeometry(), H = this.H;
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(this.sw, 4));
    g.setIndex(this.ix);
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, H / 2, 0), H);
    return g;
  }
}

// ================================================================= head ===
// [height from the middle of the head, half width, front, back, squareness]
const HEAD = curve([
  [-0.0650, 0.0150, 0.0260, 0.0100, 2.0], [-0.0605, 0.0235, 0.0430, 0.0160, 2.1], [-0.0540, 0.0300, 0.0465, 0.0240, 2.2], [-0.0440, 0.0355, 0.0470, 0.0340, 2.3],
  [-0.0320, 0.0395, 0.0470, 0.0440, 2.35], [-0.0180, 0.0425, 0.0465, 0.0520, 2.35], [-0.0020, 0.0440, 0.0460, 0.0570, 2.3], [0.0120, 0.0450, 0.0475, 0.0595, 2.25],
  [0.0280, 0.0450, 0.0470, 0.0595, 2.2], [0.0420, 0.0415, 0.0420, 0.0545, 2.1], [0.0540, 0.0325, 0.0325, 0.0430, 2.0], [0.0620, 0.0205, 0.0205, 0.0275, 2.0], [0.0665, 0, 0, 0, 2]
]);
const HZ = 0.006; // the head sits a little forward of the neck
// S: the shape of this one's face (face.js)
function headPoint(th, y, f, S) {
  const q = HEAD(y); let [x, z] = section(q, th);
  const low = ss(-0.012, -0.044, y);
  x *= S.wide * lerp(1, S.jaw, low) * lerp(1, S.chin / S.jaw, ss(-0.044, -0.0605, y)) * (1 + (S.cheek - 1) * gauss(y, -0.013, 0.016)) * (1 + (S.temple - 1) * gauss(y, 0.026, 0.016));
  if (S.jowl) x *= 1 + S.jowl * gauss(y, -0.046, 0.011);
  if (f) { x *= 0.975; z *= 0.985; }
  if (Math.cos(th) > 0.2) {
    const ax = Math.abs(x);
    z += 0.0135 * S.nose * gauss(x, 0, (0.0058 + 0.0035 * ss(0, -0.017, y)) * S.noseW) * Math.pow(ss(0.015, -0.0165, y), S.rise) * (1 - ss(-0.0185, -0.0245, y)); // nose
    z += S.tip * gauss(x, 0, 0.007) * gauss(y, -0.0165, 0.005);
    z -= 0.0042 * S.socket * gauss(ax, 0.0185, 0.0095) * gauss(y, 0.004, 0.0075); // eye sockets
    z += 0.0018 * S.brow * gauss(y, 0.0155, 0.005) * gauss(ax, 0.016, 0.016); // brow
    z += 0.0030 * S.lips * gauss(x, 0, 0.0115) * (gauss(y, -0.0318, 0.0032) + gauss(y, -0.0382, 0.0036)); // lips
    z -= 0.0015 * gauss(x, 0, 0.012) * gauss(y, -0.0455, 0.004);
    z += 0.0028 * S.chinZ * gauss(x, 0, 0.011) * gauss(y, -0.0545, 0.006); // chin
    z += 0.0016 * S.bone * gauss(ax, 0.029, 0.009) * gauss(y, -0.009, 0.009); // cheekbones
  }
  return [x, chinTo(y, S.long, S.nup), z + HZ];
}
// columns crowd together towards the face
const faceWarp = (t) => { const s = t * 2 - 1, a = Math.abs(s); return 0.5 + 0.5 * Math.sign(s) * (0.42 * a + 0.58 * a * a * a); };

function buildHead(M, o, hi, HC) {
  const f = o.female, S = faceShape(o), tile = faceTile(o), W = 'head';
  const at = (th, y, off = 0, s = S) => { const p = headPoint(th, y, f, s); const nx = Math.sin(th), nz = Math.cos(th), ny = y / 0.066 * 0.9 * ss(0, 0.066, y), l = Math.hypot(nx, ny, nz); return [p[0] + nx / l * off, HC + p[1] + ny / l * off, p[2] + nz / l * off]; };
  const ys = hi ? [-0.065, -0.0605, -0.054, -0.046, -0.0385, -0.0345, -0.031, -0.0245, -0.0205, -0.0165, -0.01, -0.002, 0.005, 0.0125, 0.02, 0.032, 0.044, 0.055, 0.062, 0.0665] : [-0.065, -0.056, -0.036, -0.021, -0.0145, 0.004, 0.02, 0.044, 0.06, 0.0665];
  const cols = hi ? 30 : 12, th = (j) => -Math.PI + 2 * Math.PI * faceWarp(j / cols);
  // (light falls softly on a girl's face: no hard shadow beside the nose or under the brow)
  const soft = f && hi ? { ...S, nose: S.nose * 0.42, tip: S.tip * 0.6, socket: S.socket * 0.35, brow: 0, bone: S.bone * 0.5, lips: S.lips * 0.7, chinZ: S.chinZ * 0.6 } : null;
  M.grid(ys.length, cols + 1, (i, j) => at(th(j), ys[i]), {
    like: soft && ((i, j) => at(th(j), ys[i], 0, soft)),
    wrap: true, tile, weight: W, color: '#ffffff',
    uv: (i, j, p) => { const a = Math.abs(th(j)); return [(a > 1.3 ? Math.sign(th(j)) * 0.047 : p[0]) / FX * 0.5 + 0.5, (p[1] - HC) / FY * 0.5 + 0.5]; }
  });
  // ears: a rimmed shell, not a ball
  for (const s of [1, -1]) {
    const ex = s * HEAD(0)[1] * 0.965 * S.wide * (f ? 0.975 : 1), n = hi ? 9 : 5, big = S.ears;
    M.grid(hi ? 4 : 3, n, (i, j) => { const t = j / (n - 1) * Math.PI * 1.25 - Math.PI * 0.62, r = [0.2, 1, 1.06, 0.55][i], b = [0.002, 0.0075, 0.004, 0][i]; return [ex + s * b * (0.6 + 0.4 * Math.cos(t)) * big * big, HC - 0.004 + Math.sin(t) * 0.0165 * r * Math.sqrt(big), 0.001 - Math.cos(t) * 0.0095 * r * Math.sqrt(big)]; },
      { out: [s, 0, -0.15], tile: TILE.skin, color: (i) => (i === 0 ? mix(o.skin, '#5a2415', 0.3) : o.skin), weight: W, uv: (i) => [0.5, 0.75 + i * 0.05] });
  }
  // neck
  const bw = (y) => { const h = ss(0.85, 0.885, y); return ['spine', 1 - h, 'head', h]; };
  const nw = (f ? 0.0235 : 0.0305) * Math.sqrt(o.build), nk = curve([[0.805, nw * 1.25, 0.030, 0.040, 2, -0.006], [0.85, nw, 0.0270, 0.0340, 2, -0.002], [0.87, nw * 0.97, 0.0270, 0.0330, 2, 0.001], [0.892, nw, 0.0250, 0.0360, 2, 0.003]]);
  M.loft(hi ? [0.805, 0.83, 0.85, 0.87, 0.892] : [0.805, 0.85, 0.892], nk, hi ? 14 : 8, { tile: o.own ? OWN.neck : o.tattoo ? TILE.ink : TILE.skin, color: o.skin, weight: (p) => bw(p[1]), capLo: true, ...(o.own ? { v0: 0.805, v1: 0.892 } : {}) });
  return { at, W, S };
}

// Hair is a shell over the skull: it starts at a hairline (a height for each
// angle), has its own thickness everywhere, and ends in a real edge.
function buildHair(M, o, hi, HC, at) {
  const hat = o.cap || o.beret || o.fedora; // hair lies flat under a hat
  const st = o.hairStyle, W = 'head', col = mix(mix(o.hair, '#6b5648', 0.16), '#c9c5bf', (o.grey || 0) * 0.4), R = rng(Math.round(o.height * 1000) + 5);
  const jit = Array.from({ length: 400 }, () => R() - 0.5), noise = (i, j) => jit[(i * 31 + j * 7) % 400];
  // light lies on hair in a ring round the crown
  const gloss = Array.from({ length: 9 }, (_, k) => mix(o.grey ? mix(o.hair, '#6b5648', 0.16) : col, mix(o.hair, '#d8c4b4', 0.55), k / 8 * 0.34)), glow = (i, j, q) => gloss[Math.round(8 * gauss(q[1] - HC, 0.047, 0.0085))];
  // going grey: the temples first, and in strands
  const shine = o.grey ? (i, j, q) => mix(glow(i, j, q), '#c9c5bf', clamp(o.grey * (0.42 + 0.5 * ss(0.045, -0.01, q[1] - HC) * ss(0.012, 0.035, Math.abs(q[0])) + 0.55 * jit[(j * 13) % 400]), 0, 0.85)) : glow;
  const A = (th) => Math.abs(Math.atan2(Math.sin(th), Math.cos(th)));
  // the ordinary hairline of a boy's haircut: forehead, temple, sideburn, round the ear, nape
  const line = (front = 0.041, side = -0.006, nape = -0.034) => curve([[0, front], [0.55, front - 0.001], [0.95, front - 0.008], [1.18, 0.016], [1.36, side], [1.62, 0.013], [1.95, 0.006], [2.3, nape + 0.012], [Math.PI, nape]]);
  const shell = (hl, thick, { color = shine, cols = hi ? 28 : 14, rows = hi ? 7 : 5, tile = TILE.hair, bumpy = 0, edge = 0.0015 } = {}) => {
    const top = 0.0665;
    M.grid(rows + 1, cols + 1, (i, j) => {
      const jj = j % cols, th = -Math.PI + 2 * Math.PI * faceWarp(j / cols), a = A(th), y0 = hl(a, th), s = Math.max(0, i - 1) / (rows - 1), y = i === rows ? top : y0 + (top - y0) * Math.sin(s * Math.PI / 2);
      const t = i === 0 ? -edge : hat && y > 0.012 ? Math.min(0.0035, thick(a, s, th, y)) : thick(a, s, th, y) + (bumpy && i < rows ? noise(i, jj) * bumpy : 0);
      return at(i === rows ? 0 : th, y, t);
    }, { wrap: true, tile, color, weight: W, uv: (i, j) => [(j / cols * 3) % 1.0001, i / rows] });
  };
  const H1 = (c) => (a) => c(a)[1];
  // a lock: a flat tapering tuft from a point on the skull
  const lock = (th, y, off, dir, len, w, bend = [0, 0, 0], flat = 0.45) => {
    if (hat && y > 0.012) return;
    const p = at(th, y, off), d = Math.hypot(...dir), q = (k) => [p[0] + dir[0] / d * len * k + bend[0] * k * k, p[1] + dir[1] / d * len * k + bend[1] * k * k, p[2] + dir[2] / d * len * k + bend[2] * k * k, w * (1 - k * k * 0.92)];
    M.tube(hi ? [q(0), q(0.45), q(0.8), q(1)] : [q(0), q(0.6), q(1)], hi ? 5 : 3, { tile: TILE.hair, color: col, weight: W, flat });
  };
  // hair hanging from the crown past the ears: outside, hem, inside
  const curtain = (from, len, t0, t1, { spread = 0, back = 0, curl = 0, layer = 0, wave = 0 } = {}) => {
    const cols = hi ? 20 : 9, n = hi ? (wave ? 10 : 7) : 5, hem = HC + len, W2 = (p) => { const k = len < -0.08 ? ss(HC - 0.06, HC - 0.13, p[1]) * 0.75 : 0; return ['head', 1 - k, 'spine', k]; };
    M.grid(n + 3, cols + 1, (i, j) => {
      const u = j / cols, th = from + (2 * Math.PI - 2 * from) * u, a = Math.PI - A(th), inside = i > n - 1, k = inside ? [1, 0.6, 0.2][i - n] : i / (n - 1);
      const y = lerp(0.043, len + layer * ss(1.75, from, A(th)), k) + (A(th) < 1.6 ? 0.004 : 0), yy = Math.max(y, -0.004), q = at(th, yy, (inside ? lerp(0.006, 0.0015 - 0.012 * ss(-0.045, -0.085, y), ss(0, 0.08, Math.min(u, 1 - u))) : lerp(0.006, lerp(t0, t1, k), ss(0, 0.13, Math.min(u, 1 - u)) * ss(-0.06, 0.2, k)) - curl * ss(0.72, 1, k) + wave * Math.sin(k * 13 + j * 0.8) * ss(0.25, 0.6, k) * ss(0, 0.2, Math.min(u, 1 - u))));
      const low = ss(-0.004, len, y);
      const hug = 1 - 0.2 * ss(-0.045, -0.1, y) * ss(1.75, from, A(th));
      return [q[0] * (1 + spread * low) * hug, HC + y + (i === n - 1 ? noise(1, j % cols) * (0.004 + layer * 0.1) : 0), (q[2] - HZ) * (1 + spread * 0.5 * low) + HZ - back * low * Math.cos(a)];
    }, { out: null, tile: TILE.hair, color: shine, weight: W2, uv: (i, j) => [(j / cols * 2) % 1.0001, 1 - i / (n + 2)] });
    return hem;
  };
  const fringe = (n, y, len, w, lean = () => 0, span = 0.62) => { for (let i = 0; i < n; i++) { const t = n > 1 ? i / (n - 1) * 2 - 1 : 0, th = t * span; lock(th, y, 0.007, [lean(t), -1, 0.16], len * (1 + jit[i + 40] * 0.3), w, [0, 0, -0.004], 0.4); } };
  const top = (a, s, lo, up) => lerp(lo, up, ss(0.1, 0.9, s));
  // hair combed over the forehead: a sheet from the crown (height y0) to a hem of points, `hem`
  // a height for each angle; `strand` columns run together into one point, `jag` deep
  const panel = (t0, t1, y0, hem, { o0 = 0.0095, o1 = 0.0075, bulge = 0.004, jag = 0.005, strand = 4, n = 24, lift = 0 } = {}) => {
    if (hat) { y0 = Math.min(y0, 0.03); if (hem(0) > 0.012) return; }
    const N = hi ? n : Math.round(n / 3), rows = hi ? 5 : 3, h = typeof hem === 'function' ? hem : () => hem, st2 = hi ? strand : 2;
    M.grid(rows + 2, N + 1, (i, j) => {
      const u = j / N, th = lerp(t0, t1, u), k = Math.min(1, i / rows), g = j / st2 + (hi ? 0.3 * Math.sin(j * 0.83 + t0 * 5) : 0), q = Math.max(0, Math.floor(g)), a = Math.abs((g - q) * 2 - 1), end = h(th) + jag * (a - 0.35) + noise(3, q) * jag * 1.1, side = ss(0, 0.1, Math.min(u, 1 - u));
      const y = lerp(y0, end, Math.pow(k, 0.92)), off = i > rows ? 0.001 : lerp(o0, o1, k) + bulge * Math.sin(Math.PI * k) * (0.35 + 0.65 * side) - 0.0014 * a * k + lift * k * k - 0.004 * (1 - side) * k;
      return at(th, i > rows ? end + 0.0025 : y, off);
    }, { out: [Math.sin((t0 + t1) / 2), 0.2, Math.cos((t0 + t1) / 2)], tile: TILE.hair, color: shine, weight: W, uv: (i, j) => [(j / N * 2) % 1.0001, 1 - i / (rows + 1)] });
  };
  const through = (pts) => { const c = curve(pts.map((q) => [...q])); return (v) => c(v)[1]; }; // a hem through [angle, height] points
  const parted = (pts, opt) => { const c = through(pts); for (const s of [1, -1]) panel(s > 0 ? pts[0][0] : -pts.at(-1)[0], s > 0 ? pts.at(-1)[0] : -pts[0][0], 0.0605, (th) => c(Math.abs(th)), opt); };
  const falls = (p) => { const k = ss(HC - 0.055, HC - 0.12, p[1]) * 0.8; return ['head', 1 - k, 'spine', k]; }; // tails and plaits: from the head down on to the shoulders

  if (o.helmet || o.hood) {
    if (o.helmet && o.female) curtain(1.15, -0.055, 0.012, 0.011);
    return;
  }
  if (o.hoodUp) { panel(-0.8, 0.8, 0.05, (th) => 0.012 + 0.006 * Math.cos(th * 3), { jag: 0.007, strand: 3 }); return; } // (what the hood leaves to be seen)
  if (st === 'bald') { shell(H1(line(0.052, -0.004, -0.03)), (a, s) => (s > 0.5 ? -0.007 : 0.0016), { cols: hi ? 22 : 12 }); return; }
  if (st === 'shaved') { shell(H1(line(0.042, 0.0, -0.028)), () => 0.0012, {}); return; }
  if (st === 'thin') { shell(H1(line(0.05, -0.004, -0.03)), (a, s) => (a < 1 ? 0.0028 : top(a, s, 0.0045, 0.0035)), {}); return; }
  if (st === 'crew') { shell(H1(line(0.042, -0.002, -0.03)), (a, s) => top(a, s, 0.0025, 0.0065), {}); return; }
  if (st === 'short') {
    shell(H1(line(0.037)), (a, s, th) => top(a, s, 0.006, 0.0135) + 0.003 * Math.sin(th * 3 + 1) * s, { bumpy: 0.003 });
    panel(-0.78, 0.78, 0.059, (th) => 0.031 + 0.005 * Math.sin(th * 2.2), { jag: 0.009, strand: 3, bulge: 0.003 });
  } else if (st === 'spiky' || st === 'up') {
    const tall = st === 'up';
    shell(H1(line(tall ? 0.044 : 0.041)), (a, s) => top(a, s, 0.0045, 0.012), { bumpy: 0.003 });
    const n = hi ? (tall ? 24 : 22) : 11;
    for (let i = 0; i < n; i++) { // tufts from the crown outwards, standing up and leaning the way they grow
      const q = Math.sqrt((i + 0.4) / n), a = i * 2.39996, x = Math.sin(a) * q, z = Math.cos(a) * q, y = 0.062 - q * q * 0.026, th = Math.atan2(x, z);
      const l = (tall ? 0.044 + 0.014 * (z + 0.3) : 0.027) * (0.85 + jit[i] * 0.45);
      lock(th, y, 0.006, [x * 0.7 + jit[i + 60] * 0.3, tall ? 1.5 : 1.0, z * (tall ? 0.25 : 0.75) + (tall ? 0.05 : 0.12)], l, tall ? 0.0115 : 0.0105, [0, 0, tall ? -0.006 : 0.003], 0.7);
    }
    if (!tall) fringe(hi ? 6 : 3, 0.045, 0.017, 0.0075, (t) => t * 0.6);
  } else if (st === 'bowl') {
    shell((a) => (a < 1.05 ? 0.024 : curve([[1.05, 0.02], [1.35, -0.008], [2.2, -0.016], [Math.PI, -0.03]])(a)[1]), (a, s) => top(a, s, 0.0095, 0.0125), {});
    panel(-1.05, 1.05, 0.056, (th) => 0.0195 - 0.006 * ss(0.6, 1.05, Math.abs(th)), { jag: 0.003, bulge: 0.0045, n: 30, strand: 3 });
  } else if (st === 'side') {
    shell(H1(line(0.041)), (a, s, th) => top(a, s, 0.005, 0.013) + 0.007 * ss(-0.6, 0.5, Math.sin(th)) * ss(0.2, 0.8, s) * (1 - ss(0.96, 1, s)), {});
    panel(-0.62, 0.95, 0.0625, through([[-0.62, 0.05], [-0.2, 0.0435], [0.35, 0.0385], [0.95, 0.029]]), { bulge: 0.0095, o0: 0.011, o1: 0.006, jag: 0.002, lift: 0.002 });
  } else if (st === 'middle') {
    shell(H1(line(0.045, -0.012)), (a, s, th) => top(a, s, 0.008, 0.013) - 0.005 * gauss(Math.sin(th), 0, 0.12) * (Math.cos(th) > 0 ? 1 : 0) * s, {});
    parted([[0.02, 0.055], [0.16, 0.042], [0.42, 0.025], [0.75, 0.009], [1.05, 0.004]], { bulge: 0.0065, jag: 0.004, n: 18, strand: 3 });
  } else if (st === 'bangs') { // soft hair down to the brows, the sides short
    shell(H1(line(0.041, -0.004, -0.03)), (a, s) => (s < 0.3 ? 0.003 : 0.005), {});
    shell((a) => 0.03 - 0.016 * ss(0.9, 1.7, a), (a, s) => top(a, s, 0.0035, 0.0145), { bumpy: 0.0015 });
    panel(-1.0, 1.0, 0.0595, (th) => 0.0205 + 0.004 * Math.sin(th * 2 + 0.6), { jag: 0.009, strand: 4, bulge: 0.0055, n: 28 });
  } else if (st === 'comma') { // parted, one side curling over the forehead like a comma
    shell(H1(line(0.042, -0.002, -0.028)), (a, s) => (s < 0.3 ? 0.003 : 0.005), {});
    shell((a) => 0.034 - 0.018 * ss(0.9, 1.7, a), (a, s) => top(a, s, 0.0035, 0.015), { bumpy: 0.0015 });
    panel(-0.34, 0.98, 0.0605, through([[-0.34, 0.052], [-0.1, 0.037], [0.2, 0.0225], [0.5, 0.0155], [0.78, 0.02], [0.98, 0.028]]), { bulge: 0.0085, jag: 0.005, strand: 4, n: 26 });
    panel(-1.0, -0.36, 0.0605, through([[-1.0, 0.012], [-0.65, 0.029], [-0.36, 0.05]]), { bulge: 0.005, jag: 0.004, n: 14 });
  } else if (st === 'sweep') { // brushed over to one side; `fringe: 'low'`: long, down to the eyes
    const low = o.fringe === 'low';
    shell(H1(line(0.041, -0.003, -0.03)), (a, s) => (s < 0.3 ? 0.004 : 0.0055), {});
    shell((a) => 0.031 - 0.017 * ss(0.9, 1.7, a), (a, s, th) => top(a, s, 0.0045, 0.0145) + 0.006 * ss(-0.6, 0.5, Math.sin(th)) * ss(0.2, 0.8, s) * (1 - ss(0.96, 1, s)), { bumpy: 0.0012 });
    panel(-0.58, 1.08, 0.0615, through(low ? [[-0.58, 0.05], [-0.25, 0.033], [0.1, 0.0175], [0.5, 0.0085], [0.8, 0.0065], [1.08, 0.002]] : [[-0.58, 0.052], [-0.25, 0.041], [0.1, 0.0295], [0.5, 0.0205], [0.8, 0.0155], [1.08, 0.011]]), { bulge: 0.0095, jag: 0.0055, strand: 4, n: 30, o0: 0.0115, o1: 0.007 });
    panel(-1.08, -0.54, 0.0605, through([[-1.08, 0.008], [-0.8, 0.02], [-0.54, 0.046]]), { bulge: 0.005, jag: 0.004, n: 14 });
  } else if (st === 'twoblock') {
    shell(H1(line(0.041, 0.002, -0.026)), (a, s) => (s < 0.3 ? 0.002 : 0.004), {}); // shaved sides
    shell((a) => 0.028 + 0.002 * ss(0.8, 1.6, a), (a, s) => top(a, s, 0.0075, 0.0155), { bumpy: 0.002 });
    if (o.fringe === 'low') panel(-0.98, 0.98, 0.0605, (th) => 0.0088 + 0.0022 * Math.sin(th * 2.4 - 0.5) - 0.003 * ss(0.6, 0.98, Math.abs(th)), { jag: 0.0075, strand: 3, bulge: 0.0085, n: 30 }); // over the eyebrows, nearly to the eyes
    else panel(-0.85, 0.85, 0.06, (th) => 0.019 + 0.006 * Math.sin(th * 2.6 - 0.4), { jag: 0.011, strand: 4, bulge: 0.0065, n: 26 });
  } else if (st === 'curly') {
    shell(H1(line(0.036, -0.004, -0.03)), (a, s) => top(a, s, 0.009, 0.0175), { bumpy: 0.0095, cols: hi ? 30 : 14, rows: hi ? 9 : 5 });
    const n = hi ? 26 : 9; for (let i = 0; i < n; i++) { const q = Math.sqrt((i + 0.5) / n), a = i * 2.39996, th = Math.atan2(Math.sin(a), Math.cos(a)); lock(th, 0.062 - q * q * 0.03, 0.0115, [Math.sin(a) * 0.6 + Math.cos(i * 4) * 0.9, -0.1, Math.cos(a) * 0.6 + Math.sin(i * 4) * 0.9], 0.0125, 0.0092, [Math.cos(i * 3) * 0.005, -0.004, Math.sin(i * 3) * 0.005], 0.9); }
  } else if (st === 'mullet') {
    shell(H1(line(0.039, -0.006, -0.04)), (a, s) => top(a, s, 0.006, 0.0135), { bumpy: 0.003 });
    const n = hi ? 9 : 5; for (let i = 0; i < n; i++) { const t = i / (n - 1) * 2 - 1; lock(Math.PI + t * 1.0, -0.014, 0.004, [Math.sin(t) * -0.15, -1, -0.12], 0.05 - Math.abs(t) * 0.012, 0.0105, [0, 0, -0.005], 0.5); }
    fringe(hi ? 6 : 3, 0.045, 0.019, 0.0085, (t) => 0.2 + t * 0.4);
  } else if (st === 'crop') { // a blunt short fringe high on the forehead, rough on top, the sides clipped to the skin
    const scalp = mix(o.skin, o.hair, 0.12);
    shell(H1(line(0.043, 0.001, -0.029)), (a, s, th, y) => 0.0013 + 0.0055 * ss(0.004, 0.04, y), { color: (i, j, q) => mix(scalp, col, ss(-0.012, 0.03, q[1] - HC)), rows: hi ? 10 : 5 });
    shell((a) => 0.036 + 0.003 * ss(0.8, 1.6, a), (a, s, th) => top(a, s, 0.0072, 0.0135) + 0.0005 * Math.sin(th * 23 + s * 9), { bumpy: 0.0012, cols: hi ? 34 : 14, rows: hi ? 9 : 5 });
    panel(-0.84, 0.84, 0.0585, (th) => 0.0315 + 0.0022 * ss(0.55, 0.84, Math.abs(th)), { jag: 0.0026, strand: 2, bulge: 0.0058, o0: 0.0118, o1: 0.0092, n: 34 });
  } else if (st === 'curtain') { // a boy's hair grown long: parted in the middle, down over the ears to the neck
    shell(H1(line(0.045, -0.012)), (a, s, th) => top(a, s, 0.0085, 0.013) - 0.005 * gauss(Math.sin(th), 0, 0.1) * (Math.cos(th) > 0 ? 1 : 0) * s, {});
    curtain(1.08, -0.052, 0.0118, 0.0105, { spread: 0.03, layer: 0.012, curl: 0.002 });
    parted([[0.02, 0.0555], [0.16, 0.044], [0.42, 0.026], [0.72, 0.002], [1.0, -0.022], [1.22, -0.032]], { bulge: 0.0075, jag: 0.005, n: 20, strand: 3 });
  } else if (st === 'fade' || st === 'vintage' || st === 'samurai' || st === 'lines') {
    // กอล์ฟ's own cuts: clippers from the skin up, the stubble darker towards the top
    const scalp = mix(o.skin, o.hair, 0.22), skin = mix(o.skin, '#ffffff', 0.1);
    const stubble = (lo, up) => (i, j, q) => mix(scalp, col, ss(lo, up, q[1] - HC));
    // lines shaved with the corner of the blade: a fine patch over the clipped hair,
    // skin-coloured along the paths ([angle, height] points)
    const shave = (t0, t1, lo, up, thick, paths, w, n = 44, m = 20) => {
      if (!hi) return;
      const R0 = 0.062, near = (th, y) => { let d = 1; for (const p of paths) for (let k = 0; k + 1 < p.length; k++) { const ax = p[k][0] * R0, ay = p[k][1], bx = p[k + 1][0] * R0 - ax, by = p[k + 1][1] - ay, u = Math.min(1, Math.max(0, ((th * R0 - ax) * bx + (y - ay) * by) / (bx * bx + by * by))); d = Math.min(d, Math.hypot(th * R0 - ax - bx * u, y - ay - by * u)); } return d; };
      const pt = (i, j) => { const th = lerp(t0, t1, j / n); return [th, lerp(lo(A(th)), up, i / m)]; };
      M.grid(m + 1, n + 1, (i, j) => { const [th, y] = pt(i, j); return at(th, y, thick(A(th), y) + (i === 0 || i === m || j === 0 || j === n ? -0.0005 : 0.0007)); }, { out: [Math.sin((t0 + t1) / 2), 0.1, Math.cos((t0 + t1) / 2)], tile: TILE.hair, weight: W, color: (i, j) => { const [th, y] = pt(i, j); return mix(skin, col, ss(w * 0.7, w * 1.25, near(th, y))); }, uv: (i, j) => [j / n, i / m] });
    };
    if (st === 'fade') {
      shell(H1(line(0.043, 0, -0.03)), (a, s, th, y) => 0.002 + 0.004 * ss(0.0, 0.04, y), { color: stubble(-0.022, 0.03), rows: hi ? 9 : 5 });
      shell((a) => 0.038 + 0.004 * ss(0.8, 1.6, a), (a, s) => top(a, s, 0.0075, 0.0135), { bumpy: 0.0045 });
      const n = hi ? 12 : 6; for (let i = 0; i < n; i++) { const t = i / (n - 1) * 2 - 1; lock(t * 0.62, 0.05 - (i % 2) * 0.003, 0.0085, [t * 0.5 + jit[i] * 0.7, -0.75, 0.55], 0.0165, 0.0082, [0, -0.003, 0], 0.55); }
    } else if (st === 'vintage') {
      const hl = H1(line(0.043, 0, -0.03)), low = (a, y) => 0.002 + 0.0045 * ss(-0.005, 0.035, y);
      shell(hl, (a, s, th, y) => low(a, y), { color: stubble(-0.03, 0.02), rows: hi ? 9 : 5 });
      shave(-2.4, -0.97, (a) => Math.max(hl(a) + 0.0005, 0.029), 0.0405, low, [[[-0.9, 0.0345], [-1.3, 0.0345], [-2.25, 0.034]]], 0.0019, 24, 10); // the parting
      // combed up and back from the forehead in one smooth wave, heavier away from the parting
      shell((a) => 0.037 + 0.003 * ss(0.8, 1.6, a), (a, s, th) => top(a, s, 0.0075, 0.014) + 0.0165 * gauss(th, 0.12, 0.72) * ss(0.02, 0.5, s) * (1 - 0.7 * ss(0.7, 1, s)) + 0.0045 * ss(-0.5, 0.7, Math.sin(th)) * s + 0.0008 * Math.sin(th * 16 + s * 5) * (1 - ss(0.85, 1, s)), { cols: hi ? 36 : 14, rows: hi ? 9 : 5 });
    } else if (st === 'samurai') {
      shell(H1(line(0.044, 0.001, -0.029)), () => 0.0024, { color: stubble(-0.06, 0.07), rows: hi ? 9 : 5 });
      shell((a) => 0.038 + 0.002 * ss(0.8, 1.6, a), (a, s, th) => top(a, s, 0.0055, 0.0085) + 0.001 * Math.sin(th * 14), { cols: hi ? 36 : 14 });
      const y = HC + 0.0745, z = -0.044;
      M.tube([[0, y - 0.017, z + 0.012, 0.0155], [0, y - 0.004, z + 0.002, 0.0115]], hi ? 8 : 5, { tile: TILE.hair, color: col, weight: W });
      M.tube([[0, y - 0.0065, z + 0.005, 0.0132], [0, y - 0.0015, z + 0.0005, 0.0128]], hi ? 8 : 5, { color: '#c8202a', weight: W });
      M.grid(hi ? 7 : 5, hi ? 11 : 7, (i, j) => { const n = hi ? 6 : 4, c = hi ? 10 : 6, p = i / n * Math.PI, t = j / c * Math.PI * 2, r = 1 + 0.09 * Math.sin(t * 3 + p * 5) * Math.sin(p); return [Math.sin(p) * Math.sin(t) * 0.0215 * r, y + 0.0095 + Math.cos(p) * 0.0155 * r, z - 0.005 + Math.sin(p) * Math.cos(t) * 0.0215 * r]; }, { wrap: true, tile: TILE.hair, color: col, weight: W, uv: (i, j) => [j / 10, i / 6] });
    } else {
      const hl = H1(line(0.042, -0.002, -0.03)), T0 = 0.0665, crew = (a, s) => top(a, s, 0.0028, 0.0075), of = (a, y) => crew(a, Math.asin(Math.min(1, Math.max(0, (y - hl(a)) / (T0 - hl(a))))) * 2 / Math.PI);
      shell(hl, crew, { rows: hi ? 9 : 5 });
      for (const s of [1, -1]) shave(s * 0.86, s * 2.95, (a) => hl(a) + 0.001, 0.048, of, [
        [[0.9, 0.026], [1.34, 0.044], [1.3, 0.029], [1.78, 0.045], [1.72, 0.028], [2.4, 0.042]].map(([a, y]) => [s * a, y]), // a flash of lightning
        ...[0.014, 0.004].map((y) => [[1.8, y + 0.003], [2.3, y], [2.92, y - 0.006]].map(([a, v]) => [s * a, v]))
      ], 0.002, 64, 26);
    }
  } else if (st === 'mohawk') {
    shell(H1(line(0.042, 0.002, -0.03)), () => 0.0016, {});
    const n = hi ? 11 : 6; for (let i = 0; i < n; i++) { const t = i / (n - 1), back = t > 0.42, y = back ? 0.065 - (t - 0.42) * 0.115 : 0.046 + t * 0.045, l = 0.046 - Math.abs(t - 0.4) * 0.03; lock(back ? Math.PI : 0, y, -0.001, [0, back ? 1.15 - t : 1, back ? -0.55 - t : 0.5 - t], l, 0.0125, [0, 0, -0.008], 0.62); }
  } else {
    // girls' and women's hair: a smooth cap with a parting, then what hangs from it
    const ear = st === 'ear', bob = st === 'bob', long = st === 'long' || st === 'wavy' || st === 'half', wavy = st === 'wavy', tied = !ear && !bob && !long;
    const fr = o.fringe || (tied ? 'side' : 'see');
    shell(tied ? H1(line(0.042, 0.002, -0.036)) : (a) => curve([[0, 0.044], [0.5, 0.037], [0.95, 0.014], [1.25, -0.014], [Math.PI, -0.03]])(a)[1], (a, s, th) => top(a, s, tied ? 0.005 : 0.009, tied ? 0.0095 : 0.0125) - (fr === 'part' || fr === 'back' ? 0.003 * gauss(Math.sin(th), 0, 0.09) * (Math.cos(th) > 0 ? 1 : 0) * s : 0), {});
    if (!tied) curtain(ear ? 1.12 : 1.02, ear ? -0.04 : bob ? -0.06 : wavy ? -0.135 : -0.15, 0.0125, long ? 0.012 : bob ? 0.0155 : 0.013, { spread: long ? (o.waves ? 0.2 : 0.12) : bob ? 0.05 : 0.02, back: long ? 0.014 : 0, curl: bob ? 0.007 : ear ? 0.004 : 0, layer: long ? 0.045 : 0, wave: wavy ? 0.0045 * (o.waves || 1) : 0 });
    // the fringe: straight, thin, parted in the middle, swept to one side; or combed back
    const free = tied ? { o0: 0.0085, o1: 0.0065 } : {};
    if (fr === 'full') panel(-0.92, 0.92, 0.0595, (th) => 0.0195 - 0.007 * ss(0.55, 0.92, Math.abs(th)), { ...free, jag: 0.0032, strand: 3, bulge: 0.0045, n: 30 });
    else if (fr === 'see') { panel(-0.62, 0.62, 0.0595, (th) => 0.023 - 0.004 * Math.abs(th), { ...free, jag: 0.0125, strand: 4, bulge: 0.0035, n: 24 }); for (const s of [1, -1]) panel(s > 0 ? 0.6 : -1.14, s > 0 ? 1.14 : -0.6, 0.056, through([[-1.14, -0.03], [-0.85, -0.004], [-0.6, 0.024], [0.6, 0.024], [0.85, -0.004], [1.14, -0.03]]), { ...free, jag: 0.004, n: 10, bulge: 0.0045 }); }
    else if (fr === 'part') parted([[0.015, 0.057], [0.2, 0.046], [0.48, 0.028], [0.78, 0.002], [1.14, -0.03]], { ...free, jag: 0.004, strand: 4, bulge: 0.0065, n: 20 });
    else if (fr === 'side') { panel(-0.48, 1.14, 0.0605, through([[-0.48, 0.054], [-0.15, 0.0415], [0.3, 0.0285], [0.75, 0.008], [1.14, -0.026]]), { ...free, jag: 0.004, strand: 4, bulge: 0.0065, n: 28 }); panel(-1.14, -0.5, 0.0605, through([[-1.14, -0.022], [-0.8, 0.014], [-0.5, 0.05]]), { ...free, jag: 0.004, bulge: 0.0045, n: 12 }); }
    // hair tied back leaves a strand on each side of the face
    if (tied && !hat) for (const s of [1, -1]) panel(s > 0 ? 0.98 : -1.32, s > 0 ? 1.32 : -0.98, 0.034, through([[-1.32, -0.03], [-1.16, -0.046], [-0.98, -0.037], [0.98, -0.037], [1.16, -0.046], [1.32, -0.03]]), { o0: 0.0085, o1: 0.0045, jag: 0.005, strand: 5, bulge: 0.0025, n: 8 });
    const band = o.band; // a hair tie, a hairband, clips
    if (st === 'braids') for (const s of [1, -1]) {
      const way = [[0.043, -0.022, -0.026], [0.05, -0.045, -0.012], [0.056, -0.068, 0.012], [0.058, -0.092, 0.038], [0.056, -0.12, 0.056], [0.052, -0.15, 0.064], [0.048, -0.178, 0.066]], c = [0, 1, 2].map((k) => curve(way.map((q, i) => [i / 6, q[k]]))), n = hi ? 15 : 7;
      M.tube([[s * 0.036, HC - 0.006, -0.036, 0.009], ...Array.from({ length: n }, (_, i) => { const t = i / (n - 1), [x, y, z] = c.map((q) => q(t)[1]); return [s * x, HC + y, z, (i % 2 ? 0.0118 : 0.0086) * (1 - 0.28 * t)]; })], hi ? 8 : 5, { tile: TILE.hair, color: col, weight: falls });
      M.tube([[s * 0.048, HC - 0.176, 0.066, 0.0082], [s * 0.0475, HC - 0.185, 0.066, 0.0082]], hi ? 7 : 4, { color: band || '#20242c', weight: falls });
      M.tube([[s * 0.0475, HC - 0.184, 0.066, 0.0062], [s * 0.047, HC - 0.198, 0.066, 0.0092], [s * 0.046, HC - 0.214, 0.065, 0.003]], hi ? 6 : 4, { tile: TILE.hair, color: col, weight: falls });
    } else if (st === 'twin') for (const s of [1, -1]) {
      M.tube([[s * 0.04, HC + 0.012, -0.034, 0.011], [s * 0.057, HC + 0.017, -0.042, 0.0105], [s * 0.066, HC + 0.004, -0.046, 0.0145], [s * 0.071, HC - 0.022, -0.046, 0.0155], [s * 0.0715, HC - 0.055, -0.042, 0.0135], [s * 0.069, HC - 0.085, -0.037, 0.0095], [s * 0.066, HC - 0.108, -0.033, 0.0035]], hi ? 9 : 5, { tile: TILE.hair, color: shine, weight: falls, flat: 0.85 });
      M.tube([[s * 0.047, HC + 0.0155, -0.037, 0.0135], [s * 0.056, HC + 0.018, -0.041, 0.0135]], hi ? 8 : 5, { color: band || '#20242c', weight: W });
    } else if (st === 'low') {
      const z = -0.05; M.tube([[0, HC - 0.03, z + 0.012, 0.014], [0, HC - 0.04, z - 0.006, 0.0125], [0, HC - 0.062, z - 0.014, 0.0165], [0, HC - 0.1, z - 0.012, 0.0155], [0, HC - 0.14, z - 0.008, 0.011], [0, HC - 0.165, z - 0.006, 0.004]], hi ? 9 : 5, { tile: TILE.hair, color: col, weight: falls, flat: 0.85 });
      M.tube([[0, HC - 0.036, z, 0.0142], [0, HC - 0.043, z - 0.009, 0.0142]], hi ? 8 : 5, { color: band || '#20242c', weight: W });
    } else if (st === 'half') {
      M.tube([[0, HC + 0.03, -0.06, 0.0135], [0, HC + 0.024, -0.074, 0.013], [0, HC - 0.004, -0.079, 0.0145], [0, HC - 0.04, -0.077, 0.005]], hi ? 8 : 5, { tile: TILE.hair, color: shine, weight: W, flat: 0.7 });
      bow(M, o.bow || band || '#20242c', 0, HC + 0.03, -0.078, -1, W, 0.026);
    }
    if (o.hairband && !hat) { // a flat band over the crown, from behind one ear to the other
      const n = hi ? 7 : 4, side = Array.from({ length: n }, (_, k) => { const y = lerp(0.006, 0.0635, Math.sin((k + 0.5) / n * Math.PI / 2)); return at(1.22, y, (tied ? 0.0062 : 0.0095) + (tied ? 0.004 : 0.0032) * ss(0.01, 0.05, y)); });
      const way = [...side, [0, side.at(-1)[1] + 0.0012, side.at(-1)[2]], ...side.map(([x, y, z]) => [-x, y, z]).reverse()], c = HC + 0.01;
      M.grid(way.length, 4, (r, q) => { const [x, y, z] = way[r], k = q % 3 ? 1.035 : 0.95; return [x * k, c + (y - c) * k, z + [-0.0062, -0.0052, 0.0052, 0.0062][q]]; }, { out: null, color: o.hairband, weight: W });
    }
    if (o.clip) { const s = o.clipSide || 1; for (const y of hi ? [0.027, 0.0215] : [0.024]) { const a = at(s * 0.86, y, 0.0145), b = at(s * 1.12, y - 0.004, 0.0145); M.tube([[...a, 0.0022], [...b, 0.0022]], 4, { color: o.clip, weight: W }); } }
    if (st === 'pony') {
      const z = -0.062;
      M.tube([[0, HC + 0.012, z + 0.012, 0.012], [0, HC + 0.014, z - 0.012, 0.0125], [0, HC - 0.012, z - 0.027, 0.0165], [0, HC - 0.05, z - 0.03, 0.0155], [0, HC - 0.085, z - 0.024, 0.011], [0, HC - 0.112, z - 0.016, 0.004]], hi ? 9 : 5, { tile: TILE.hair, color: col, weight: W, flat: 0.8 });
      M.tube([[0, HC + 0.0135, z + 0.002, 0.0145], [0, HC + 0.014, z - 0.008, 0.0145]], hi ? 8 : 5, { color: o.bow || '#20242c', weight: W });
      if (o.bow) bow(M, o.bow, 0, HC + 0.02, z - 0.012, -1, W, 0.026);
    } else if (st === 'bun') {
      M.grid(hi ? 7 : 5, hi ? 13 : 7, (i, j) => { const n = hi ? 6 : 4, c = hi ? 12 : 6, p = i / n * Math.PI, t = j / c * Math.PI * 2, r = 1 + 0.07 * Math.sin(t * 3 + p * 5) * Math.sin(p); return [Math.sin(p) * Math.sin(t) * 0.03 * r, HC + 0.054 + Math.sin(p) * Math.cos(t) * 0.028 * r, -0.054 - 0.021 * Math.cos(p) * r]; }, { wrap: true, tile: TILE.hair, color: col, weight: W, uv: (i, j) => [j / 12, i / 6] });
      if (o.sash) M.tube([[-0.034, HC + 0.072, -0.05, 0.003], [0, HC + 0.077, -0.06, 0.004], [0.036, HC + 0.084, -0.05, 0.0055]], 6, { color: '#e0b84a', weight: W });
    } else if (o.bow && !['half', 'braids', 'twin', 'low'].includes(st)) { const [x, y, z] = at(0.72, 0.047, 0.0135); bow(M, o.bow, x, y, z, 1, W, 0.027); }
  }
}
// a ribbon: two loops, two tails and a knot
function bow(M, color, x, y, z, dir, W, s) {
  for (const k of [1, -1]) {
    M.tube([[x + k * s * 0.08, y, z, s * 0.12], [x + k * s * 0.6, y + s * 0.18, z + dir * s * 0.1, s * 0.34], [x + k * s, y + s * 0.1, z, s * 0.24]], 6, { color, weight: W, flat: 0.45 });
    M.tube([[x, y, z, s * 0.12], [x + k * s * 0.35, y - s * 0.75, z + dir * s * 0.12, s * 0.2]], 4, { color, weight: W, flat: 0.35 });
  }
  M.box(color, s * 0.26, s * 0.3, s * 0.3, x, y, z + dir * s * 0.05, W);
}

// ================================================================= body ===
export function buildBody(o, hi = true) {
  const H = o.height, f = o.female, W = o.build, adult = !!o.adult, M = new Mesh(H), J = JOINT;
  const bw = Math.pow(W, 0.95), bd = Math.pow(W, 0.8), belly = o.belly || 0, slim = o.slim || 1;
  const soil = o.soil || 0, shirt = soil ? mix(o.shirt, '#b08a4e', 0.42 * soil) : o.shirt, long = o.shirtStyle === 'long' || o.longSleeve, tee = o.shirtStyle === 'tee', polo = o.shirtStyle === 'polo', nude = !!o.bare && !f; // (`bare`: a boxer without a shirt, boys and men only)
  const dim = (c, k) => '#' + new THREE.Color(c).multiplyScalar(k).getHexString();
  const cloth = o.camo ? TILE.camo : o.leopard ? TILE.leopard : null, sx = shoulderX(o);
  const C = (h, l) => (hi ? h : l);
  const waistW = (p) => { const k = ss(0.585, 0.645, p[1]); return ['hips', 1 - k, 'spine', k]; };

  // --- trunk: [height, half width, front, back, squareness]
  // figures: factors on the plain body, all within what one meets at any school (`waist`, `hips`, `shoulders`; `bust`: grown-ups only)
  const bust = f ? (adult ? 0.0165 * (o.bust || 1) : 0.0035) : 0.002, fuller = (y) => bust * gauss(y, 0.744, f && adult ? (y > 0.744 ? 0.036 : 0.025) : 0.03), trim = (y) => 1 + 0.7 * ((o.waist || 1) - 1) * gauss(y, 0.645, 0.045), wst = (y) => 1 + ((o.waist || 1) - 1) * gauss(y, 0.632, 0.05), hps = (y) => 1 + ((o.hips || 1) - 1) * gauss(y, 0.53, 0.06), shd = (y) => 1 + ((o.shoulders || 1) - 1) * ss(0.7, 0.79, y) * ss(0.86, 0.82, y);
  const fat = (y) => belly * gauss(y, 0.65, 0.07);
  const TR = curve(f ? [
    [0.585, 0.0770, 0.0510, 0.0530, 2.2], [0.61, 0.0735, 0.0495, 0.0490, 2.2], [0.65, 0.0745, 0.0500, 0.0480, 2.25], [0.70, 0.0815, 0.0540, 0.0515, 2.3], [0.745, 0.0875, 0.0570, 0.0540, 2.35],
    [0.785, 0.0910, 0.0530, 0.0550, 2.35], [0.807, 0.0920, 0.0470, 0.0520, 2.25], [0.823, 0.0800, 0.0410, 0.0465, 2.1], [0.838, 0.0540, 0.0355, 0.0415, 2.05], [0.850, 0.0390, 0.0325, 0.0380, 2], [0.859, 0.0340, 0.0310, 0.0365, 2]
  ] : [
    [0.585, 0.0840, 0.0535, 0.0530, 2.3], [0.61, 0.0830, 0.0530, 0.0500, 2.3], [0.65, 0.0855, 0.0545, 0.0505, 2.35], [0.70, 0.0925, 0.0580, 0.0545, 2.45], [0.745, 0.0995, 0.0610, 0.0580, 2.5],
    [0.785, 0.1050, 0.0570, 0.0590, 2.4], [0.807, 0.1060, 0.0505, 0.0555, 2.25], [0.823, 0.0930, 0.0440, 0.0495, 2.1], [0.838, 0.0630, 0.0380, 0.0445, 2.05], [0.850, 0.0440, 0.0350, 0.0405, 2], [0.859, 0.0385, 0.0335, 0.0390, 2]
  ]);
  const knit = o.hoodie || o.cardi || o.open || o.denim || ((o.varsity || o.sport || o.stripes || o.track) && o.shirt), untuck = !nude && (tee || knit || (!o.belt && !o.skirt && !long));
  const PV = curve([[0.468, 0.045, 0.034, 0.036, 2.2], [0.48, 0.076, 0.049, 0.057, 2.4], [0.505, 0.0925, 0.0560, 0.0680, 2.45], [0.54, 0.0960, 0.0575, 0.0690, 2.4], [0.575, f ? 0.0890 : 0.0905, 0.0555, 0.0610, 2.3], [0.605, f ? 0.077 : 0.0855, 0.0530, 0.0535, 2.25]]);
  const pelvis = (y, off = 0) => { const q = PV(y), k = f ? 1.03 : 1, g = fat(y); return [y, q[1] * bw * k * hps(y) * wst(y) + off + g * 0.012, q[2] * bd + off + g * 0.036, q[3] * bd * (f ? 1.04 : 1) * Math.sqrt(hps(y)) + off, q[4]]; };
  const trunk = (y, off = 0) => {
    const q = TR(y), g = fat(y), k = ss(0.86, 0.80, y), s = lerp(1, bw, k), d = lerp(1, bd, k), loose = nude ? 0 : 0.0035 + (o.baggy || 0) * ss(0.83, 0.76, y) + (untuck ? 0.004 * ss(0.7, 0.56, y) : 0);
    const flare = y < 0.585 ? (0.585 - y) * (f ? 0.28 : 0.2) : 0;
    const r = [y, q[1] * s * wst(y) * shd(y) + g * 0.012 + loose + flare + off, q[2] * d * trim(y) + g * 0.036 + fuller(y) + loose + flare + off, q[3] * d + g * 0.006 + loose + flare + off, q[4]];
    if (untuck && y < 0.63) { const p = pelvis(y); for (const c of [1, 2, 3]) r[c] = Math.max(r[c], p[c] + (o.skirt ? 0.013 : 0.004) + off); } // over the trousers
    return r;
  };
  const vneck = !tee && !o.collar && !o.hood && !o.suit && !o.sash, vdeep = o.under ? 0.056 : 0.034; // (`under`: a coloured T-shirt shows at the open neck)
  const neckTilt = (th, y) => ((tee ? -0.009 : -0.006) - (tee ? 0.010 : 0.006) * Math.cos(th) - (vneck ? vdeep * Math.max(0, 1 - Math.abs(th) / 0.42) : 0)) * ss(0.79, 0.859, y); // the neckline is lower in front
  const hem = untuck ? 0.525 : 0.588;
  const ys = hi ? [hem, ...(untuck ? [0.556, 0.588] : []), 0.603, 0.618, 0.645, 0.675, 0.705, ...(f && adult ? [0.721, 0.74, 0.757] : [0.735, 0.76]), 0.785, 0.803, 0.817, 0.828, 0.838, 0.848, 0.859] : [hem, 0.61, 0.66, 0.72, 0.775, 0.807, 0.828, 0.846, 0.859];
  const tTile = cloth || (tee || o.suit || knit || f && !(o.shirtStyle === 'short' && !adult) && !polo ? TILE.tee : polo ? TILE.polo : TILE.shirt);
  if (nude) { // skin from the waist up into the neck, the picture laid evenly round it
    const yy = hi ? [0.588, 0.6, 0.618, 0.645, 0.675, 0.7, 0.72, 0.74, 0.76, 0.785, 0.803, 0.817, 0.828, 0.838, 0.848, 0.859] : [0.588, 0.61, 0.66, 0.72, 0.775, 0.807, 0.828, 0.846, 0.859], n = C(30, 14), nw = 0.0305 * Math.sqrt(W);
    const prof = (y) => { const q = trunk(y), k = ss(0.834, 0.859, y), p = 0.0042 * gauss(y, 0.752, 0.03); return [y, lerp(q[1], nw * 1.01, k), lerp(q[2] + p, 0.0272, k), lerp(q[3], 0.0338, k), q[4]]; };
    const round = yy.map((y) => { const q = prof(y), l = [0]; for (let j = 1; j <= n; j++) { const a = section(q, -Math.PI + (j - 1) / n * 2 * Math.PI), b = section(q, -Math.PI + j / n * 2 * Math.PI); l.push(l[j - 1] + Math.hypot(a[0] - b[0], a[1] - b[1])); } return l.map((v) => v / l[n]); });
    M.loft(yy, prof, n, { tile: o.own ? OWN.torso : TILE.bust, color: o.skin, weight: waistW, uv: (i, j, q) => [round[i][j], (q[1] - 0.6) / 0.259] });
  } else M.loft([...ys], (y, i) => { const q = trunk(y); return i === 0 ? [y, q[1] - (untuck ? 0 : 0.004), q[2] - (untuck ? 0 : 0.004), q[3] - (untuck ? 0 : 0.004), q[4]] : q; }, C(22, 11), { tile: tTile, color: shirt, weight: waistW, tilt: neckTilt, v0: 0.6, v1: 0.859 });
  if (!nude) M.loft([0.79, 0.82, 0.84, 0.856], (y) => trunk(y, o.baggy && !hi ? -0.008 : -0.0035), C(16, 8), { tile: TILE.skin, color: o.skin, weight: 'spine', capHi: true, tilt: (th, y) => (-0.008 - 0.010 * Math.cos(th)) * ss(0.79, 0.859, y), mod: (th) => 1 - 0.07 * gauss(Math.abs(th), 0.55, 0.22) }); // the skin under the open neck
  if (o.under) M.loft([0.775, 0.8, 0.82, 0.836, 0.845], (y) => trunk(y, -0.0018), C(16, 8), { tile: TILE.tee, color: o.under, weight: 'spine', tilt: (th, y) => (-0.004 - 0.007 * Math.cos(th)) * ss(0.79, 0.845, y) });
  if (untuck) M.loft([hem, hem], (y, i) => { const q = trunk(y, i ? -0.02 : 0); return q; }, C(22, 11), { color: dim(shirt, 0.55), weight: 'hips' });

  // where the cloth is, for everything printed, sewn or hung on it
  const surfZ = (x, y, back) => { const q = trunk(y), t = Math.min(0.995, Math.abs(x) / q[1]), z = Math.pow(1 - Math.pow(t, q[4]), 1 / q[4]); return back ? -q[3] * z : q[2] * z; };
  const patch = (color, cx, cy, w, h, { rz = 0, back = false, off = 0.0016, nx = 1, ny = 1, taper = 1, tile = TILE.plain, flip = false } = {}) => {
    const c = Math.cos(rz), s = Math.sin(rz), sg = back ? -1 : 1;
    M.grid(ny + 1, nx + 1, (i, j) => { const v = i / ny - 0.5, u = (j / nx - 0.5) * lerp(taper, 1, i / ny), x = cx + u * w * c - v * h * s, y = cy + u * w * s + v * h * c, p = [x, y, surfZ(x, y, back) + sg * off]; return p; },
      { out: [0, 0, sg], color, weight: waistW, tile, uv: (i, j) => [flip ? 1 - j / nx : j / nx, i / ny] });
  };
  const disc = (color, cx, cy, r, { back = false, off = 0.0016, n = 10 } = {}) => { const sg = back ? -1 : 1; const m = r > 0.03 ? 4 : 1; M.grid(m + 1, n + 1, (i, j) => { const t = j / n * Math.PI * 2, x = cx + Math.sin(t) * r * i / m, y = cy + Math.cos(t) * r * i / m; return [x, y, surfZ(x, y, back) + sg * off]; }, { out: [0, 0, sg], color, weight: waistW }); };

  // --- hips and what covers them
  if (o.belt && !o.skirt && !untuck) {
    M.loft([0.590, 0.592, 0.608, 0.610], (y, i) => { const a = pelvis(y), b = trunk(y), e = (i === 0 || i === 3 ? 0.0005 : 0.003) + Math.max(0, belly - 1) * 0.0022; return [y, Math.max(a[1], b[1]) + e, Math.max(a[2], b[2]) + e, Math.max(a[3], b[3]) + e, 2.3]; }, C(22, 11), { color: o.belt, weight: waistW });
    if (!nude) patch('#c9b26a', 0, 0.6, 0.026, 0.017, { off: 0.005 + Math.max(0, belly - 1) * 0.0024 });
  }

  // --- legs
  const fit = slim * Math.pow(W, 0.9), thin = f ? 0.95 : 1;
  const bare = curve([[0.04, 0.0170, 0.0200, 0.0215, 2], [0.075, 0.0165, 0.0190, 0.0220, 2], [0.13, 0.0205, 0.0205, 0.0300, 2], [0.19, 0.0265, 0.0235, 0.0345, 2.1], [0.24, 0.0260, 0.0255, 0.0290, 2.1], [0.285, 0.0265, 0.0290, 0.0265, 2.2], [0.32, 0.0290, 0.0300, 0.0290, 2.1], [0.40, 0.0360, 0.0360, 0.0370, 2.1], [0.50, 0.0430, 0.0440, 0.0480, 2.1]]);
  const trouser = curve([[0.040, 0.0310, 0.0345, 0.0360, 2.2], [0.10, 0.0300, 0.0320, 0.0360, 2.2], [0.19, 0.0320, 0.0320, 0.0390, 2.2], [0.285, 0.0345, 0.0365, 0.0360, 2.3], [0.37, 0.0395, 0.0410, 0.0420, 2.3], [0.45, 0.0455, 0.0470, 0.0510, 2.3], [0.505, 0.0480, 0.0510, 0.0590, 2.3], [0.535, 0.0480, 0.0540, 0.0620, 2.3]]);
  const scale = (fn, k, kd = k) => (y) => { const q = fn(y); return [y, q[1] * k, q[2] * kd, q[3] * kd, q[4]]; };
  for (const side of [1, -1]) {
    const L = side > 0 ? 'L' : 'R', cx = side * J.hx * Math.min(1.12, bw) * (f ? 1.02 : 1);
    const leg = (p) => {
      if (p[1] > 0.4) { const h = ss(0.462, 0.565, p[1]); return ['thigh' + L, 1 - h, 'hips', h]; }
      const k = ss(0.318, 0.252, p[1]); return ['thigh' + L, 1 - k, 'shin' + L, k];
    };
    // one trouser leg, up to the waist: above the crotch its section opens into
    // half of the hips, so the two legs meet in a seam down the middle
    const half = (ys, prof, tile, v0) => {
      const n = C(16, 8);
      M.grid(ys.length, n + 1, (i, j) => {
        const y = ys[i], th = side * (-Math.PI + j / n * Math.PI * 2), q = prof(Math.min(y, 0.53)), [x, z] = section(q, th), k = ss(0.455, 0.535, y);
        if (k <= 0) return [cx + x, y, z];
        const p = pelvis(y, 0.001), out = th * side > 0, [hx, hz] = out ? section(p, th) : [0, section(p, 0)[1] * ((Math.cos(th) + 1) / 2) - p[3] * ((1 - Math.cos(th)) / 2)];
        return [lerp(cx + x, hx, k), y, lerp(z, hz, k)];
      }, { wrap: true, tile, color: o.pants, weight: leg, uv: (i, j) => [side > 0 ? j / n : 1 - j / n, (ys[i] - v0) / (0.6 - v0)] });
    };
    const shorts = o.pantsStyle === 'shorts' && !o.skirt, trous = !o.skirt && !shorts;
    if (trous) {
      const pr = scale(trouser, fit * thin), hemY = o.crop || 0.04;
      if (o.crop) M.loft([0.13, 0.1, 0.07, 0.04], scale(bare, thin * 1.03), C(12, 7), { cx, color: o.socks, weight: 'shin' + L });
      half((hi ? [0.605, 0.585, 0.56, 0.535, 0.515, 0.495, 0.478, 0.46, 0.42, 0.37, 0.33, 0.31, 0.295, 0.28, 0.265, 0.245, 0.2, 0.15, 0.1, 0.065, hemY] : [0.605, 0.55, 0.51, 0.475, 0.42, 0.325, 0.285, 0.245, 0.14, hemY]).filter((y) => y >= hemY), pr, o.rasta ? TILE.rasta : cloth || TILE.trouser, 0.04);
      M.loft([hemY, hemY + 0.01], (y, i) => { const q = pr(hemY); return i ? [y, 0.012, 0.014, 0.014, 2] : q; }, C(14, 7), { cx, color: dim(o.pants, 0.4), weight: 'shin' + L });
    } else {
      const pr = scale(bare, thin * Math.sqrt(W) * (shorts ? slim * 1.04 : 1)), topY = shorts ? 0.43 : 0.36;
      const sw = scale(curve([[0.355, 0.0510, 0.0530, 0.0560, 2.3], [0.44, 0.0485, 0.0505, 0.0550, 2.3], [0.505, 0.0480, 0.0520, 0.0590, 2.3], [0.535, 0.0480, 0.0540, 0.0620, 2.3]]), Math.pow(W, 0.9) * thin);
      const inside = (y) => { const q = pr(y), s = shorts && y > 0.35 ? sw(y) : null; return s ? [y, ...[1, 2, 3].map((c) => Math.min(q[c], s[c] * 0.93)), q[4]] : q; }; // (a thin leg's thigh stays within the shorts)
      M.loft(hi ? [topY, 0.42, 0.37, 0.335, 0.312, 0.295, 0.28, 0.265, 0.248, 0.22, 0.19, 0.155, 0.12, 0.08, 0.04].filter((y) => y <= topY) : [topY, 0.33, 0.285, 0.245, 0.19, 0.11, 0.04], inside, C(12, 7), { cx, tile: TILE.skin, color: o.skin, weight: leg, v0: 0.04, v1: 0.53 });
      if (shorts) {
        half(hi ? [0.605, 0.585, 0.56, 0.535, 0.515, 0.495, 0.478, 0.46, 0.42, 0.385, 0.355] : [0.605, 0.55, 0.51, 0.475, 0.42, 0.355], sw, o.rasta ? TILE.rasta : cloth || TILE.trouser, o.rasta ? 0.2 : 0.34);
        M.loft([0.355, 0.365], (y, i) => { const q = sw(0.355); return i ? [y, 0.030, 0.030, 0.030, 2] : q; }, C(14, 7), { cx, color: dim(o.pants, 0.4), weight: 'thigh' + L });
      } else M.loft(hi ? [0.545, 0.5, 0.42, 0.35, 0.31] : [0.54, 0.43, 0.31], scale(bare, 0.9), C(8, 6), { cx, color: dim(o.skirt, 0.6), weight: leg, capHi: true }); // under the skirt
      if (o.socks && o.socks !== o.skin) {
      const st = o.sockTop || (o.long ? 0.06 : shorts || !adult ? 0.125 : 0.052), calf = st > 0.2 ? [0.12, 0.155, 0.19] : [];
      M.loft(hi ? [0.04, 0.075, ...calf, st - 0.012, st - 0.002, st] : [0.04, ...calf, st], (y, i) => { const q = pr(y), e = y >= st - 0.0005 ? 0.0002 : 0.0022; return [y, q[1] + e, q[2] + e, q[3] + e, 2]; }, C(12, 7), { cx, color: o.socks, weight: 'shin' + L });
      }
    }
    // shoe: an upper on a sole, longer in front of the ankle than behind it
    const SH = curve([[-0.0400, 0.0100, 0.0300], [-0.0350, 0.0195, 0.0480], [-0.0200, 0.0235, 0.0570], [0.0020, 0.0245, 0.0560], [0.0220, 0.0255, 0.0440], [0.0480, 0.0285, 0.0340], [0.0720, 0.0285, 0.0290], [0.0920, 0.0225, 0.0235], [0.1020, 0.0120, 0.0170]]);
    const zs = hi ? [-0.04, -0.035, -0.02, 0.002, 0.022, 0.048, 0.072, 0.092, 0.102] : [-0.04, -0.02, 0.02, 0.07, 0.102], n = C(12, 7), fm = f ? 0.92 : 1;
    const shoe = (h0, h1, wide, color, tile, sq) => M.grid(zs.length + 2, n + 1, (i, j) => {
      const e = i === 0 || i === zs.length + 1, z = zs[clamp(i - 1, 0, zs.length - 1)], q = SH(z), t = -Math.PI + j / n * Math.PI * 2, [x, y] = section([0, 1, 1, 1, sq], t), top = h1 ?? q[2];
      return [cx + side * z * 0.09 + (e ? 0 : x * (q[1] * fm + wide)), e ? (h0 + top) / 2 : lerp(h0, top, y * 0.5 + 0.5), z * fm + (z > 0 ? wide : -wide) * 0.6];
    }, { wrap: true, color, tile, weight: 'foot' + L, uv: (i, j) => [j / n, 1 - i / (zs.length + 1)] });
    const pale = new THREE.Color(o.shoes).getHSL({}).l > 0.5;
    shoe(0.006, null, 0, o.shoes, TILE.shoe, 2.6);
    shoe(0, 0.013, 0.0022, pale ? '#d9d9d6' : dim(o.shoes, 0.55), TILE.plain, 5);
  }

  // --- skirt: hangs from the hips, follows the thighs (and shins, if long)
  if (o.skirt) {
    const hemY = o.long ? 0.075 : adult ? 0.262 : 0.268, topY = 0.612, pleats = !adult && !o.print && !o.hem, n = C(pleats ? 36 : 22, 12);
    const wH = (o.long ? 0.098 : pleats ? 0.128 : 0.112) * bw * hps(0.53), dH = (o.long ? 0.082 : pleats ? 0.098 : 0.08) * bd, knee = J.knee;
    const pr = (y, off = 0) => {
      const t = (topY - y) / (topY - hemY), a = pelvis(Math.max(y, 0.52)), k = ss(0.02, 1, t), e = 0.004 + off;
      return [y, Math.max(lerp(a[1], wH, k), y > 0.47 ? a[1] : 0) + e, Math.max(lerp(a[2], dH, k), y > 0.47 ? a[2] : 0) + e, Math.max(lerp(a[3], dH, k), y > 0.47 ? a[3] : 0) + e, 2.15];
    };
    const drape = (p) => {
      if (p[1] > 0.575) return waistW(p);
      const lg = ss(0.565, 0.43, p[1]), low = o.long ? ss(knee + 0.03, knee - 0.05, p[1]) : 0, l = ss(-0.045, 0.045, p[0]);
      return low > 0.001 && lg > 0.999 ? ['lapL', l * (1 - low), 'lapR', (1 - l) * (1 - low), 'shinL', l * low, 'shinR', (1 - l) * low] : ['hips', 1 - lg, 'lapL', lg * l, 'lapR', lg * (1 - l)];
    };
    const mod = pleats ? (th, y) => 1 + 0.05 * ss(0.6, 0.45, y) * Math.sin(th * 12) : (th, y) => 1 + 0.022 * ss(0.56, 0.36, y) * (Math.sin(th * 5 + 0.6) + 0.5 * Math.sin(th * 9));
    const rows = hi ? 9 : 5, yy = Array.from({ length: rows }, (_, i) => lerp(topY, hemY, i / (rows - 1)));
    M.loft(yy, (y) => pr(y), n, { color: o.skirt, tile: pleats ? TILE.pleat : TILE.plain, weight: drape, mod });
    M.loft([hemY, hemY + 0.02], (y, i) => { const q = pr(hemY); return i ? [y, q[1] * 0.72, q[2] * 0.72, q[3] * 0.72, 2] : q; }, n, { color: dim(o.skirt, 0.4), weight: drape, mod });
    if (!knit) M.loft([topY - 0.018, topY - 0.016, topY + 0.004, topY + 0.006], (y, i) => { const a = pr(Math.min(y, topY)), b = trunk(y), e = i === 0 || i === 3 ? 0 : 0.0025; return [y, Math.max(a[1], b[1]) + e, Math.max(a[2], b[2]) + e, Math.max(a[3], b[3]) + e, 2.2]; }, C(20, 10), { color: dim(o.skirt, 0.85), weight: waistW });
    const on = (th, y, off) => { const q = pr(y, off), [x, z] = section(q, th), g = mod(th, y); return [x * g, y, z * g]; };
    if (o.print) for (let k = 0; k < C(34, 16); k++) {
      const a = k * 2.4, y = topY - (topY - hemY) * (0.1 + (k * 0.37) % 0.84), r = 0.0105, m = C(5, 4);
      M.grid(2, m + 1, (i, j) => { const t = j / m * 6.2832; return on(a + Math.sin(t) * r * i / 0.1, y + Math.cos(t) * r * i, 0.0018); }, { out: [Math.sin(a), 0, Math.cos(a)], color: o.print[k % o.print.length], weight: drape });
    }
    if (o.hem) for (const [y0, h] of [[hemY + 0.004, 0.02], [hemY + 0.036, 0.006]]) M.loft([y0, y0 + h], (y) => pr(y, 0.0018), n, { color: o.hem, weight: drape, mod });
  }

  // --- arms
  for (const side of [1, -1]) {
    const L = side > 0 ? 'L' : 'R', cx = side * sx, aw = Math.pow(W, 0.8) * (f ? 0.86 : 1);
    const arm = (p) => { const k = ss(0.665, 0.615, p[1]); return ['arm' + L, 1 - k, 'fore' + L, k]; };
    const skinArm = scale(curve([[0.488, 0.0125, 0.0165, 0.0165, 2.1], [0.51, 0.0130, 0.0170, 0.0170, 2.1], [0.55, 0.0170, 0.0205, 0.0195, 2.1], [0.595, 0.0220, 0.0235, 0.0225, 2.1], [0.625, 0.0215, 0.0225, 0.0225, 2.1], [0.645, 0.0200, 0.0215, 0.0230, 2.1], [0.68, 0.0220, 0.0245, 0.0235, 2.1], [0.72, 0.0240, 0.0280, 0.0255, 2.1], [0.77, 0.0255, 0.0290, 0.0285, 2.1]]), aw);
    const capTop = 0.826, delt = (y) => Math.sqrt(Math.max(0.03, 1 - Math.pow((y - 0.79) / 0.0365, 2))), lean = (y) => 0.021 * Math.pow(clamp((y - 0.77) / 0.056, 0, 1), 1.6);
    const sl = curve(long ? [[0.500, 0.0200, 0.0225, 0.0225, 2.1], [0.51, 0.0195, 0.0225, 0.0225, 2.1], [0.56, 0.0235, 0.0260, 0.0255, 2.1], [0.61, 0.0265, 0.0280, 0.0280, 2.1], [0.645, 0.0260, 0.0280, 0.0290, 2.1], [0.72, 0.0300, 0.0330, 0.0320, 2.1], [0.775, 0.0330, 0.0370, 0.0365, 2.1], [0.80, 0.0330, 0.0375, 0.0375, 2.1]]
      : [[0.700, 0.0350, 0.0395, 0.0385, 2.1], [0.74, 0.0335, 0.0375, 0.0370, 2.1], [0.775, 0.0330, 0.0370, 0.0370, 2.1], [0.80, 0.0330, 0.0375, 0.0375, 2.1]]);
    const sleeve = (y) => { const q = sl(Math.min(y, 0.8)), k = y > 0.79 ? delt(y) : 1; return [y, q[1] * k * aw, q[2] * k * aw, q[3] * k * aw, 2.1, 0, -side * lean(y)]; };
    const end = long ? 0.5 : 0.7;
    const sys = long ? (hi ? [capTop, 0.822, 0.812, 0.798, 0.775, 0.74, 0.7, 0.672, 0.655, 0.64, 0.625, 0.608, 0.575, 0.54, 0.51, end] : [capTop, 0.814, 0.78, 0.69, 0.64, 0.59, end]) : (hi ? [capTop, 0.822, 0.812, 0.798, 0.775, 0.75, 0.72, end] : [capTop, 0.814, 0.78, end]);
    if (nude) { // the shoulder, its round muscle running into the chest
      const cap = (y) => { const a = skinArm(Math.min(y, 0.77)), b = sleeve(y), k = ss(0.72, 0.785, y); return [y, ...[1, 2, 3].map((c) => lerp(a[c], b[c] * 0.95, k)), 2.1, 0, y > 0.77 ? -side * lean(y) : 0]; };
      M.loft(hi ? [capTop, 0.822, 0.812, 0.798, 0.78, 0.755, 0.735, 0.705, 0.68, 0.662, 0.65, 0.638, 0.625, 0.61, 0.59, 0.56, 0.53, 0.505, 0.488] : [capTop, 0.814, 0.78, 0.74, 0.69, 0.655, 0.625, 0.58, 0.488], cap, C(14, 7), { cx, tile: o.own ? OWN['arm' + L] : TILE.skin, color: o.skin, weight: arm, v0: 0.488, v1: 0.826, capHi: true });
    } else {
    M.loft(sys, sleeve, C(12, 7), { cx, tile: cloth || TILE.sleeve, color: o.sleeves || shirt, weight: arm, capHi: true });
    M.loft([end, end + 0.008], (y, i) => { const q = sleeve(end); return i ? skinArm(y) : q; }, C(12, 7), { cx, color: dim(shirt, 0.5), weight: arm });
    }
    if (o.varsity) for (const y of [0.505, 0.516]) M.loft([y, y + 0.001, y + 0.006, y + 0.007], (v, i) => { const q = sleeve(v), e = i % 3 ? 0.0016 : 0; return [v, q[1] + e, q[2] + e, q[3] + e, 2.1]; }, C(12, 7), { cx, color: shirt, weight: arm });
    const round = (y, h, c) => M.loft([y, y + 0.001, y + h - 0.001, y + h], (v, i) => { const q = sleeve(v), e = i % 3 ? 0.0016 : 0; return [v, q[1] + e, q[2] + e, q[3] + e, 2.1, 0, q[6]]; }, C(12, 7), { cx, color: c, weight: arm }); // a band round the sleeve
    if (o.sport) { round(0.722, 0.026, o.sport[0]); round(0.708, 0.008, o.sport[1]); round(0.501, 0.012, dim(shirt, 0.8)); }
    if (o.stripes) for (const y of [0.512, 0.564, 0.616, 0.668, 0.72, 0.772]) round(y, 0.026, o.stripes);
    if (o.track) { // the ribbed cuff, and two pipings from the shoulder down the outside of the arm
      round(0.501, 0.014, dim(shirt, 0.72)); const row = C(15, 8);
      for (const th of [-0.24, 0.24]) M.grid(row, 2, (i, j) => { const y = lerp(0.517, 0.812, i / (row - 1)), q = sleeve(y), [x, z] = section([y, q[1] + 0.0016, q[2] + 0.0016, q[3] + 0.0016, 2.1], side * Math.PI / 2 + th + (j - 0.5) * 0.2); return [cx + x + q[6], y, z]; }, { out: [side, 0, 0], color: o.track, weight: arm });
    }
    if (o.denim) { round(0.501, 0.019, dim(shirt, 0.88)); round(0.5205, 0.0016, '#c98f4e'); }
    if (o.under && !long) M.loft([end - 0.014, end - 0.013, end + 0.004], (y) => { const q = sleeve(end); return [y, q[1] - 0.002, q[2] - 0.002, q[3] - 0.002, 2.1]; }, C(12, 7), { cx, color: o.under, weight: arm });
    if (o.collar && !long) M.loft([end - 0.0005, end + 0.001, end + 0.012, end + 0.0135], (y, i) => { const q = sleeve(Math.max(end, y)), e = i % 3 ? 0.0018 : 0; return [y, q[1] + e, q[2] + e, q[3] + e, 2.1]; }, C(12, 7), { cx, color: o.collar, weight: arm });
    if (!nude) M.loft(long ? [0.52, 0.505, 0.488] : hi ? [0.77, 0.735, 0.705, 0.68, 0.662, 0.65, 0.638, 0.625, 0.61, 0.59, 0.56, 0.53, 0.505, 0.488] : [0.74, 0.69, 0.655, 0.625, 0.58, 0.488], skinArm, C(10, 6), { cx, tile: o.own ? OWN['arm' + L] : o.tattoo ? TILE.ink : TILE.skin, color: o.skin, weight: arm, v0: o.own ? 0.488 : 0.49, v1: o.own ? 0.826 : 0.78 });
    // hand: palm towards the thigh, the fingers lightly curled
    const hc = o.glove || o.skin, big = (o.glove ? 1.35 : 1) * (f ? 0.9 : 1), fw = 'fore' + L, s = side, curl = (p) => { const k = ss(0.449, 0.438, p[1]); return [fw, 1 - k, 'fist' + L, k]; };
    const palm = curve([[0.440, 0.0085, 0.0215, 0.0205, 2.6], [0.455, 0.0100, 0.0225, 0.0210, 2.6], [0.475, 0.0115, 0.0205, 0.0185, 2.4], [0.494, 0.0120, 0.0160, 0.0160, 2.1]]);
    M.loft([0.494, 0.475, 0.455, 0.440], scale(palm, big), C(10, 6), { cx, tile: TILE.skin, color: hc, weight: fw, capLo: true, v0: 0, v1: 1 });
    const finger = (z, len, r) => { const y = 0.444; M.tube([[cx, y + 0.006, z, r], [cx - s * 0.0015, y - len * 0.42, z * 1.03, r * 0.98], [cx - s * 0.007, y - len * 0.78, z * 1.0, r * 0.88], [cx - s * 0.0135, y - len, z * 0.97, r * 0.6]], C(5, 4), { tile: TILE.skin, color: hc, weight: curl }); };
    if (hi) [[-0.0160, 0.031], [-0.0055, 0.038], [0.0055, 0.041], [0.0162, 0.037]].forEach(([z, l]) => finger(z * big, l * big, 0.0056 * big));
    else M.tube([[cx, 0.446, 0, 0.0115], [cx - s * 0.002, 0.425, 0, 0.0115], [cx - s * 0.012, 0.405, 0, 0.008]], 5, { tile: TILE.skin, color: hc, weight: curl, flat: 1.7 });
    M.tube([[cx - s * 0.002, 0.478, 0.0135 * big, 0.0075 * big], [cx - s * 0.006, 0.462, 0.0245 * big, 0.0066 * big], [cx - s * 0.009, 0.446, 0.0285 * big, 0.0052 * big]], C(5, 3), { tile: TILE.skin, color: hc, weight: fw });
    if (o.watch && s > 0) { M.loft([0.503, 0.5045, 0.5135, 0.515], (y, i) => { const q = skinArm(y), e = (long ? 0.004 : 0.0008) + (i % 3 ? 0.0022 : 0); return [y, q[1] * (long ? 1.35 : 1) + e, q[2] * (long ? 1.25 : 1) + e, q[3] * (long ? 1.25 : 1) + e, 2.1]; }, C(12, 6), { cx, color: o.watch, weight: fw }); if (hi) M.ball(mix(o.watch, '#ffffff', 0.55), 0.006, 0.015, 0.015, cx + s * (long ? 0.0225 : 0.0165), 0.509, 0, fw, 8); }
    if (o.stick && s < 0) M.tube([[cx - s * 0.008, 0.434, -0.05, 0.0062], [cx - s * 0.008, 0.434, 0.35, 0.005]], 6, { color: '#a9783f', weight: fw });
  }

  // --- collar, and what is worn on the chest
  const top = 0.859;
  if (!tee && !o.hood && !nude) {
    const gap = o.suit ? 0.62 : 0.3, c = o.collar || (o.suit ? '#f7f7f4' : shirt), n = C(18, 9);
    M.grid(4, n + 1, (i, j) => {
      const th = gap + (2 * Math.PI - 2 * gap) * (j / n), e = Math.pow(Math.abs(j / n * 2 - 1), 5), r = [0.0320, 0.0335, 0.0375, 0.0485 + 0.004 * e][i], y = [top - 0.012, top - 0.002, top - 0.003, o.hoodie ? top - 0.006 : top - 0.0165 - e * 0.012][i], back = Math.cos(th) < 0, front = o.hoodie ? 0 : ss(0.1, 0.85, Math.cos(th)) * [0, 0, 0.002, 0.0075][i];
      return [Math.sin(th) * r * (i === 3 ? 1.08 : 1) * lerp(1, bw, 0.5), y - 0.013 * Math.cos(th), Math.cos(th) * r * (back ? 1.08 : 1.0) + (i === 3 ? 0.003 * e : 0) + front - 0.002];
    }, { tile: TILE.plain, color: (i) => (i < 1 ? dim(c, 0.6) : c), weight: 'spine' });
  }
  if (soil) { // days of dust and mud on the clothes
    const mud = [mix(shirt, '#7a5426', 0.72), mix(shirt, '#93682f', 0.6), mix(shirt, '#5e3f1c', 0.8)];
    [[-0.045, 0.7, 0.024], [0.03, 0.655, 0.03], [0.058, 0.725, 0.015], [-0.02, 0.775, 0.013], [-0.062, 0.65, 0.017], [0.012, 0.7, 0.011]].slice(0, C(6, 4)).forEach(([x, y, r], i) => { for (const back of [false, true]) { disc(mud[i % 3], back ? -x * 0.9 : x, y + (back ? 0.02 : 0), r, { back, n: C(11, 6), off: 0.0012 + i * 0.0002 }); disc(mud[(i + 1) % 3], (back ? -x : x) + r * 0.6, y - r * 0.5, r * 0.6, { back, n: C(6, 4), off: 0.0016 + i * 0.0002 }); } });
  }
  if (o.strap) M.grid(C(33, 17), 2, (i, j) => { // a guitar strap: over the left shoulder, down to the right hip, and round the back
    const t = i / C(32, 16) * 2 * Math.PI, y = 0.695 + 0.132 * Math.sin(t) + (j - 0.5) * 0.024, q = trunk(y, (knit ? 0.006 : 0.0045)), [x, z] = section(q, t);
    return [x, y, z];
  }, { out: null, color: o.strap, weight: 'spine', tile: TILE.plain });
  if (o.packStraps) { // the two straps of a bag on the back (arms.js pack): over the shoulders, down the chest, back under the arms
    const way = curve([[0, 0.775, 2.62, 0, -0.12], [1, 0.815, 2.35, -0.003, -0.1], [2, 0.8385, 1.57, -0.0075, 0], [3, 0.822, 0.86, -0.003, 0.1], [4, 0.785, 0.6, 0, 0.12], [5, 0.74, 0.53, 0, 0.115], [6, 0.7, 0.57, 0.002, 0.1], [7, 0.668, 0.82, 0.008, 0.06], [8, 0.652, 1.3, 0.011, 0], [9, 0.648, 1.9, 0.011, 0], [10, 0.648, 2.45, 0.011, 0]]);
    for (const s of [1, -1]) M.grid(C(31, 14), 3, (i, j) => { const q = way(i / C(30, 13) * 10), y = q[1] + (j - 1) * q[3], [x, z] = section(trunk(y, j === 1 ? 0.0078 : 0.0045), q[2] + (j - 1) * q[4]); return [s * x, y, z]; }, { out: null, color: o.packStraps, weight: 'spine', tile: TILE.plain });
  }
  if (o.jacket) { // a padded winter jacket: seams all round, a zip, a knitted hem, a high collar
    const J2 = o.jacket;
    for (const y of [0.645, 0.7, 0.755]) M.loft([y - 0.002, y, y + 0.002], (v, i) => { const q = trunk(v, i === 1 ? 0.0035 : 0.0052); return q; }, C(22, 11), { color: dim(J2, 0.62), weight: waistW });
    patch(dim(J2, 0.5), 0, 0.705, 0.0075, 0.215, { ny: 8, off: 0.0062 }); patch('#d8dce0', 0, 0.802, 0.004, 0.018, { off: 0.0075 });
    for (const s of [1, -1]) patch(dim(J2, 0.55), s * 0.052, 0.655, 0.034, 0.004, { rz: s * 0.5, nx: 2, off: 0.0064 });
    M.loft([0.834, 0.84, 0.872, 0.878], (y, i) => { const k = i === 0 || i === 3 ? 0.001 : 0.006; return [y, 0.041 * lerp(1, bw, 0.5) + k, 0.0415 + k, 0.0455 + k, 2]; }, C(18, 9), { color: dim(J2, 0.8), weight: 'spine', tilt: (th) => -0.007 * Math.cos(th) });
  }
  if (knit) { // a hooded sweater, a cardigan open at the neck, a jacket left open, or one with sleeves of another colour, over the uniform
    M.loft([hem - 0.001, hem + 0.001, hem + 0.02, hem + 0.022], (y, i) => trunk(y, i % 3 ? 0.0022 : 0), C(22, 11), { color: dim(knit, 0.82), weight: waistW });
    if (o.hoodie || o.open) {
      const n = C(14, 8), nb = lerp(1, bw, 0.6); // the hood, lying on the back of the neck
      M.tube(Array.from({ length: n + 1 }, (_, i) => { const a = 0.62 + (2 * Math.PI - 1.24) * i / n, k = (1 - Math.cos(a)) / 2; return [Math.sin(a) * (0.047 + 0.006 * k) * nb, 0.836 + 0.012 * k, Math.cos(a) * (0.041 + 0.013 * k) - 0.004, 0.0085 + 0.0115 * k]; }), C(8, 5), { color: knit, weight: 'spine', tile: TILE.tee });
      patch(dim(knit, 0.93), 0, 0.79, 0.092, 0.07, { back: true, taper: 0.55, nx: 5, ny: 4, off: 0.011, tile: TILE.tee });
    }
    if (o.open) { // the zip left open: the white school shirt, its buttons and the belt between the two halves
      const y0 = hem + 0.003, y1 = 0.832, w = (y) => lerp(0.074, 0.05, (y - y0) / (y1 - y0)), row = C(13, 7);
      M.grid(row, 5, (i, j) => { const y = lerp(y0, y1, i / (row - 1)), x = (j / 4 - 0.5) * w(y); return [x, y, surfZ(x, y) + 0.0024]; }, { out: [0, 0, 1], color: '#f4f5f2', weight: waistW, tile: TILE.plain });
      patch(o.pants, 0, (y0 + 0.576) / 2, w(y0) - 0.001, 0.576 - y0, { nx: 4, ny: 2, off: 0.0032 });
      patch(o.belt || '#1a1a1a', 0, 0.583, w(0.583) - 0.002, 0.015, { nx: 4, off: 0.0038 }); patch('#c9ccd0', 0, 0.583, 0.016, 0.013, { off: 0.0052 });
      for (const y of [0.615, 0.655, 0.695, 0.735, 0.775]) disc('#d5d8d6', 0, y, 0.0032, { n: 6, off: 0.0036 });
      for (const s of [1, -1]) { // the two edges, with their zip
        const edge = (e0, e1, c, off) => M.grid(row, 2, (i, j) => { const y = lerp(hem - 0.001, y1 + 0.004, i / (row - 1)), x = s * (w(y) / 2 + (j ? e1 : e0)); return [x, y, surfZ(x, y) + off]; }, { out: [0, 0, 1], color: c, weight: waistW });
        edge(-0.002, 0.011, dim(knit, 0.82), 0.0072); edge(-0.004, -0.001, '#cfd3d8', 0.0066);
        patch(dim(knit, 0.7), s * 0.06, 0.645, 0.026, 0.004, { rz: s * 0.6, nx: 2, off: 0.003 });
      }
    } else if (o.varsity) { // buttons down the front, a striped hem and collar
      const V = o.varsity, ring = (y, k) => [y, 0.041 * lerp(1, bw, 0.5) + k, 0.0405 + k, 0.0445 + k, 2], low = { weight: 'spine', tilt: (th) => -0.009 * Math.cos(th) };
      patch(dim(knit, 0.72), 0, 0.68, 0.004, 0.29, { ny: 9, off: 0.0032 });
      for (const y of [0.79, 0.745, 0.7, 0.655, 0.61, 0.565]) disc(V, 0.0085, y, 0.0042, { n: 7, off: 0.0042 });
      for (const y of [hem + 0.004, hem + 0.014]) M.loft([y, y + 0.001, y + 0.006, y + 0.007], (v, i) => trunk(v, i % 3 ? 0.0036 : 0.001), C(22, 11), { color: V, weight: waistW });
      for (const s of [1, -1]) patch(V, s * 0.056, 0.635, 0.006, 0.042, { rz: s * -0.35, ny: 3, off: 0.003 });
      M.loft([0.836, 0.841, 0.8545, 0.857], (y, i) => ring(y, i % 3 ? 0.0045 : 0.0005), C(18, 9), { color: knit, ...low });
      M.loft([0.845, 0.846, 0.85, 0.851], (y, i) => ring(y, i % 3 ? 0.0056 : 0.004), C(18, 9), { color: V, ...low });
    } else if (o.track) { // a sports jacket done up: the zip, a high collar, pipings over the shoulders, two pockets
      patch(dim(knit, 0.6), 0, 0.682, 0.0085, 0.3, { ny: 9, off: 0.0032 }); patch('#c4c9ce', 0, 0.684, 0.0026, 0.296, { ny: 9, off: 0.004 }); patch('#e3e6e9', 0, 0.816, 0.005, 0.014, { off: 0.0052 });
      for (const s of [1, -1]) { patch(o.track, s * 0.046, 0.648, 0.003, 0.05, { rz: s * -0.3, ny: 3, off: 0.003 }); for (const back of [false, true]) patch(o.track, s * 0.058 * W, 0.782, 0.062 * W, 0.0052, { rz: s * (back ? -0.42 : 0.42), back, nx: 5, off: 0.0032 }); }
      M.loft([0.834, 0.84, 0.866, 0.871], (y, i) => { const k = i % 3 ? 0.0052 : 0.0006; return [y, 0.041 * lerp(1, bw, 0.5) + k, 0.041 + k, 0.045 + k, 2]; }, C(18, 9), { color: knit, weight: 'spine', tilt: (th) => -0.008 * Math.cos(th) });
      M.loft([0.8655, 0.8665, 0.8705, 0.8715], (y, i) => { const k = i % 3 ? 0.006 : 0.0045; return [y, 0.041 * lerp(1, bw, 0.5) + k, 0.041 + k, 0.045 + k, 2]; }, C(18, 9), { color: o.track, weight: 'spine', tilt: (th) => -0.008 * Math.cos(th) });
    } else if (o.sport || o.stripes) { // a sweater with a round neck: a chevron over the chest and the back, or stripes all the way down
      const low = { weight: 'spine', tilt: (th) => -0.009 * Math.cos(th) };
      M.loft([0.836, 0.841, 0.8545, 0.857], (y, i) => { const k = i % 3 ? 0.0045 : 0.0005; return [y, 0.041 * lerp(1, bw, 0.5) + k, 0.0405 + k, 0.0445 + k, 2]; }, C(18, 9), { color: o.sport ? o.sport[1] : o.stripes, ...low });
      if (o.sport) for (const back of [false, true]) for (const s of [1, -1]) for (const [y, h, c] of [[0.728, 0.03, o.sport[0]], [0.7, 0.009, o.sport[1]]]) patch(c, s * 0.046 * W, y, 0.1 * W, h, { rz: s * 0.4, back, nx: 6, off: 0.0024 });
      if (o.stripes) for (const y of [0.565, 0.617, 0.669, 0.721, 0.773]) M.loft([y, y + 0.001, y + 0.013, y + 0.025, y + 0.026], (v, i) => trunk(v, i % 4 ? (y < 0.64 ? 0.0052 : 0.0024) : 0), C(22, 11), { color: o.stripes, weight: waistW });
    } else if (o.denim) { // a jeans jacket: copper buttons, two pockets with flaps, and the seams sewn in ochre
      const st = '#c98f4e', dk = dim(knit, 0.86);
      patch(dk, 0, 0.68, 0.018, 0.29, { ny: 9, off: 0.0032 });
      for (const y of [0.8, 0.755, 0.71, 0.665, 0.62, 0.575]) disc('#d9a35f', 0, y, 0.004, { n: 7, off: 0.0044 });
      for (const s of [1, -1]) {
        patch(st, s * 0.0102, 0.68, 0.0013, 0.29, { ny: 9, off: 0.0036 });
        patch(dk, s * 0.05, 0.748, 0.04, 0.02, { nx: 4, off: 0.0044 }); patch(st, s * 0.05, 0.7385, 0.04, 0.0014, { nx: 4, off: 0.0048 }); disc('#d9a35f', s * 0.05, 0.743, 0.0032, { n: 6, off: 0.0056 });
        for (const x of [0.034, 0.064]) patch(st, s * (x - 0.007), 0.638, 0.0013, 0.19, { rz: s * -0.09, ny: 6, off: 0.003 });
      }
      for (const back of [false, true]) patch(st, 0, 0.772, 0.17 * W, 0.0014, { back, nx: 10, off: 0.003 });
      for (const s of [1, -1]) patch(st, s * 0.045, 0.66, 0.0013, 0.21, { rz: s * -0.12, back: true, ny: 6, off: 0.003 });
    } else if (o.hoodie) {
      patch(dim(knit, 0.88), 0, 0.638, 0.098, 0.05, { taper: 1.25, nx: 6, ny: 3, off: 0.0034, tile: TILE.tee });
      for (const s of [1, -1]) patch(o.emb === '#f4f4f4' ? '#20242c' : '#f1efe9', s * 0.0145, 0.793, 0.003, 0.05, { ny: 3, off: 0.0032 });
    } else {
      patch('#f4f5f2', 0, 0.775, 0.066, 0.13, { taper: 0.08, nx: 3, ny: 4, off: 0.002 });
      for (const s of [1, -1]) patch(dim(knit, 0.8), s * 0.0185, 0.772, 0.0085, 0.146, { rz: s * -0.235, nx: 1, ny: 5, off: 0.0036 });
      patch(dim(knit, 0.8), 0, 0.622, 0.0125, 0.172, { ny: 6, off: 0.0034 });
      for (const y of [0.69, 0.655, 0.62, 0.585]) disc('#f1ead8', 0, y, 0.0036, { n: 6, off: 0.0046 });
    }
  }
  if (o.vest) { // a plate carrier: front and back, straps over the shoulders, a row of pouches
    const V = o.vest, rim = [0, 4];
    M.loft([0.64, 0.643, 0.7, 0.786, 0.79], (y, i) => trunk(y, rim.includes(i) ? 0.003 : 0.0125), C(22, 11), { color: V, weight: waistW });
    for (const s of [1, -1]) for (const back of [false, true]) patch(dim(V, 0.8), s * 0.05, 0.806, 0.022, 0.05, { back, ny: 3, off: 0.01 });
    for (const x of [-0.054, -0.018, 0.018, 0.054]) M.box(dim(V, 0.72), 0.03, 0.05, 0.02, x, 0.667, surfZ(x, 0.667) + 0.018, 'spine');
    M.box(dim(V, 0.6), 0.062, 0.022, 0.006, 0, 0.752, surfZ(0, 0.752) + 0.0145, 'spine');
  }
  if (o.badge) { patch('#e0b84a', 0.05, 0.758, 0.02, 0.022, { off: 0.002 }); patch('#2a1d14', -0.05, 0.762, 0.04, 0.009, { off: 0.002, nx: 2 }); for (const s of [1, -1]) patch('#2a1d14', s * 0.05, 0.728, 0.034, 0.003, { off: 0.0026, nx: 2 }); }
  const emb = o.emb, chest = 0.765;
  if ((o.shirtStyle === 'short' || polo) && !nude && !knit && !o.print && !(f && adult && o.skirt)) {
    if (o.crest) { disc('#eef1f4', 0.05, 0.752, 0.0185, { n: C(14, 7) }); disc('#5d7486', 0.05, 0.752, 0.0145, { n: C(14, 7), off: 0.0024 }); disc('#dfe6ea', 0.05, 0.752, 0.0075, { n: C(10, 5), off: 0.0032 }); }
    else {
      // initials on the right breast, a name above the left pocket: rows of small stitches
      for (let k = 0; k < C(4, 1); k++) patch(emb, -0.05 + (hi ? (k - 1.5) * 0.0105 : 0), chest + 0.006, hi ? 0.0068 : 0.03, 0.0095);
      for (let k = 0; k < C(7, 1); k++) patch(emb, 0.05 + (hi ? (k - 3) * 0.006 : 0), chest + 0.016, hi ? 0.0035 : 0.034, 0.0055);
    }
  }
  if (tee && emb !== shirt && !o.race && !o.emblem && !o.art) { patch(emb, 0, 0.745, 0.075, 0.034, { nx: 4, ny: 2 }); patch(shirt, 0, 0.745, 0.063, 0.006, { nx: 3, off: 0.0024 }); patch(emb, 0, 0.717, 0.05, 0.008, { nx: 3 }); }
  if (o.tie) { // the girls' ribbon under the collar
    if (f) bow(M, o.tie, 0, 0.826, surfZ(0, 0.826) + 0.006, 1, 'spine', 0.026);
    else patch(o.tie, 0, 0.765, 0.022, 0.15, { taper: 1.5, ny: 4, off: 0.003 });
  }
  if (o.candy) { // round sugar-coated sweets all over, in even rows, each with a glint
    let q = 0; for (const back of [false, true]) for (let j = 0; j < 7; j++) for (let i = 0; i < 6 - j % 2; i++) {
      const x = (i - (5 - j % 2) / 2) * 0.031 * W, y = 0.612 + j * 0.029, c = o.candy[(q++ * 7 + j * 3) % o.candy.length]; if (y > 0.77 && Math.abs(x) < 0.03) continue;
      disc(c, x, y, 0.0098, { back, n: C(10, 6), off: 0.0024 }); if (hi) disc(mix(c, '#ffffff', 0.72), x - 0.003, y + 0.0038, 0.0026, { back, n: 5, off: 0.0034 });
    }
  }
  if (o.print) for (let k = 0; k < C(26, 12); k++) disc(o.print[k % o.print.length], ((k * 0.61) % 1 - 0.5) * 0.145 * W, 0.625 + ((k * 0.29) % 1) * 0.17, 0.0095, { back: k % 2 === 1, n: C(5, 4) });
  if (o.suit) {
    patch('#f7f7f4', 0, 0.781, 0.07, 0.136, { taper: 0.06, nx: 3, ny: 4, off: 0.002 });
    for (const s of [1, -1]) { patch(dim(o.suit, 1.25), s * 0.031, 0.768, 0.027, 0.132, { rz: s * -0.2, taper: 0.35, nx: 2, ny: 4, off: 0.0034 }); patch(dim(o.suit, 0.6), s * 0.0425, 0.768, 0.0025, 0.13, { rz: s * -0.24, ny: 4, off: 0.0046 }); }
    patch(o.tieColor || '#8c1d2f', 0, 0.777, 0.017, 0.12, { taper: 1.45, ny: 4, off: 0.0036 }); patch(dim(o.tieColor || '#8c1d2f', 0.8), 0, 0.841, 0.021, 0.015, { taper: 0.7, off: 0.005 });
    for (const y of [0.69, 0.655]) disc('#15151a', 0.006, y, 0.0042, { n: 6, off: 0.003 });
    patch('#f7f7f4', 0.055, 0.772, 0.026, 0.007, { nx: 2, off: 0.002 });
  }
  if (o.race) {
    for (const s of [1, -1]) for (const back of [false, true]) patch(o.race[0], s * 0.074 * W, 0.7, 0.016, 0.19, { ny: 6, back, off: 0.002 });
    for (let c = 0; c < C(8, 4); c++) for (let q = 0; q < 2; q++) { const w = C(0.0165, 0.033); patch((c + q) % 2 ? '#111111' : '#f4f4f4', (c - C(3.5, 1.5)) * w, 0.757 + q * 0.0165, w, 0.0165, { off: 0.002 }); }
    patch(o.race[1], 0, 0.728, 0.1, 0.02, { nx: 4, off: 0.002 });
  }
  if (o.art) { // a picture on the chest, and a bigger one on the back: [the tile, how high its middle, its size]
    const [tile, fy, fs, by, bs] = o.art;
    patch('#ffffff', 0, fy, fs * W, fs, { nx: C(8, 4), ny: C(8, 3), off: hi ? 0.0016 : 0.005, tile: TILE[tile] });
    if (bs) patch('#ffffff', 0, by, bs * W, bs, { nx: C(8, 4), ny: C(8, 3), off: hi ? 0.0016 : 0.005, back: true, flip: true, tile: TILE[tile] });
  }
  if (o.wrap) { // ผ้าขาวม้า tied round the waist over the shirt, its knot in front and both ends hanging down
    const cl = { tile: TILE.khaoma, color: '#ffffff' }, over = (y, e) => { const a = pelvis(y), b = trunk(y); return [y, Math.max(a[1], b[1]) + e, Math.max(a[2], b[2]) + e, Math.max(a[3], b[3]) + e, 2.25]; };
    M.loft([0.565, 0.568, 0.58, 0.594, 0.606, 0.609], (y, i) => over(y, i === 0 || i === 5 ? 0.0005 : 0.0062 + 0.0016 * (i % 2)), C(24, 12), { ...cl, weight: waistW, v0: 0.35, v1: 0.85 });
    const z = (y) => Math.max(over(Math.max(y, 0.5), 0)[2], 0.058) + 0.0085;
    for (const [x, y0, w, k] of [[0.016, 0.445, 0.034, 0], [0.047, 0.415, 0.038, 1]]) M.grid(C(8, 4), 5, (i, j) => { const t = i / (C(8, 4) - 1), y = lerp(0.59, y0, t); return [x + (j / 4 - 0.5) * w * lerp(0.45, 1, Math.min(1, t * 2.5)) + t * 0.006, y, z(y) + (k ? 0 : 0.003) + Math.sin(j * 2.2 + k) * 0.0022 * t]; },
      { out: [0, 0, 1], ...cl, weight: (p) => { const q = ss(0.54, 0.43, p[1]) * 0.8; return ['hips', 1 - q, 'thighL', q]; }, uv: (i, j) => [0.1 + k * 0.3 + j / 4 * 0.075, 0.9 - i / (C(8, 4) - 1) * 0.3] });
    M.ball('#c4474a', 0.017, 0.013, 0.011, 0.03, 0.588, z(0.588) + 0.003, 'hips', 8);
  }
  if (o.emblem === 'bull') {
    const y = 0.732, k = '#141414';
    patch(k, 0, y - 0.008, 0.044, 0.05, { taper: 0.5, nx: 2, ny: 2 }); patch(k, 0, y - 0.036, 0.026, 0.02, { taper: 0.8 });
    for (const s of [1, -1]) { patch(k, s * 0.031, y + 0.008, 0.022, 0.01, { rz: s * -0.25 }); patch('#f4e9c8', s * 0.034, y + 0.026, 0.03, 0.008, { rz: s * 0.55 }); patch('#f4e9c8', s * 0.047, y + 0.043, 0.007, 0.02, { rz: s * 0.15 }); disc('#ffffff', s * 0.0105, y, 0.0036, { n: 6, off: 0.0026 }); }
    patch('#f4e9c8', 0, y - 0.064, 0.105, 0.01, { nx: 4 });
  }
  if (o.amulet || o.whistle) {
    const c = o.amulet ? (o.candy ? '#3a2a18' : '#d9b23a') : typeof o.whistle === 'string' ? o.whistle : '#1a1a1a'; // (the cord)
    for (const s of [1, -1]) patch(c, s * 0.0195, 0.802, 0.0042, 0.092, { rz: s * -0.42, ny: 3, off: 0.003 });
    if (o.amulet) { if (o.candy) disc('#2a2118', 0, 0.752, 0.0175, { n: C(12, 6), off: 0.0038 }); disc('#d9b23a', 0, 0.752, 0.0145, { n: C(10, 6), off: 0.0045 }); disc('#6b4a24', 0, 0.752, 0.009, { n: C(8, 5), off: 0.0056 }); } else M.box('#ffd21f', 0.022, 0.013, 0.013, 0, 0.754, surfZ(0, 0.754) + 0.007, 'spine');
  }
  if (o.scarf) { // a scout's neckerchief: a triangle down the back, rolled round the neck, through a ring in front
    const k = o.scarf, dk = dim(k, 0.72);
    patch(k, 0, 0.785, 0.125, 0.1, { taper: 0.05, back: true, nx: 5, ny: 5, off: 0.0045 });
    for (const s of [1, -1]) {
      patch(k, s * 0.0235, 0.803, 0.019, 0.078, { rz: s * -0.5, nx: 2, ny: 4, off: 0.005 });
      patch(s > 0 ? k : dk, s * 0.011, 0.735, 0.019, 0.066, { rz: s * 0.2, taper: 1.35, nx: 2, ny: 4, off: s > 0 ? 0.0052 : 0.004 });
    }
    M.box('#8a5a2a', 0.02, 0.013, 0.012, 0, 0.77, surfZ(0, 0.77) + 0.006, 'spine');
  }
  if (o.sash) { // the shawl of a Thai dress, over the left shoulder, with a gold edge, and a gold belt
    for (const back of [false, true]) { patch(o.sash, 0, 0.73, 0.062, 0.25, { rz: -0.47, back, nx: 5, ny: 12, off: 0.0055 }); patch('#e0b84a', 0.0285, 0.7145, 0.008, 0.25, { rz: -0.47, back, nx: 2, ny: 10, off: 0.007 }); }
    M.loft([0.604, 0.606, 0.626, 0.628], (y, i) => { const q = trunk(y, i % 3 ? 0.006 : 0.002); return q; }, C(20, 10), { color: '#e0b84a', weight: waistW });
  }
  if (o.beads) for (let i = 0, n = 22; i < n; i++) { const t = i / (n - 1) * 2 - 1, x = t * 0.046, y = 0.735 + 0.092 * Math.pow(Math.abs(t), 1.7); M.ball(o.beads, 0.0125, 0.0125, 0.0125, x, y, surfZ(x, y) + 0.004, 'spine', 6); } // a string of wooden beads
  if (o.cape) { // a cloak over the shoulders, open in front, down to the calves; the lining inside
    const cp = curve([[0.15, 0.158, 0.06, 0.135, 2], [0.45, 0.142, 0.05, 0.112, 2], [0.7, 0.132, 0.05, 0.092, 2.2], [0.795, 0.124, 0.05, 0.08, 2.3], [0.83, 0.094, 0.048, 0.066, 2.2], [0.848, 0.052, 0.045, 0.05, 2]]);
    const yy = hi ? [0.15, 0.17, 0.3, 0.45, 0.6, 0.7, 0.77, 0.8, 0.82, 0.835, 0.848] : [0.15, 0.45, 0.7, 0.8, 0.848], fold = (th, y) => 1 + 0.05 * ss(0.75, 0.3, y) * Math.sin(th * 9), a0 = 1.72, a1 = Math.PI * 2 - 1.72;
    M.loft(yy, (y) => cp(y), C(34, 16), { from: a0, to: a1, color: (i) => (i === 0 ? '#c79a3c' : o.cape), weight: 'spine', mod: fold, out: [0, 0, -1] });
    M.loft(yy, (y) => { const q = cp(y); return [y, q[1] - 0.004, q[2] - 0.004, q[3] - 0.004, q[4]]; }, C(34, 16), { from: a0, to: a1, color: dim(o.cape, 0.55), weight: 'spine', mod: fold, out: [0, 0, 1] });
    M.loft([0.826, 0.838, 0.852, 0.862, 0.856], (y, i) => { const e = [0, 0.012, 0.014, 0.006, -0.004][i]; return [y, 0.05 + e, 0.05 + e, 0.052 + e, 2]; }, C(20, 10), { color: o.cape, weight: 'spine' }); // rolled round the neck
    M.ball('#c79a3c', 0.018, 0.018, 0.012, 0, 0.836, 0.062, 'spine', 8);
  }
  if (o.robe) for (const back of [false, true]) patch(o.robe, 0.004, 0.722, 0.088, 0.27, { rz: -0.47, back, nx: 6, ny: 12, off: 0.0062 }); // the folded cloth over a monk's left shoulder
  if (o.apron) {
    const a = (y) => { const q = trunk(clamp(y, hem, 0.85)), p = pelvis(clamp(y, 0.5, 0.6)); return Math.max(q[2], y < 0.62 ? p[2] : 0) + 0.008 + (0.6 - Math.min(0.6, y)) * 0.1; };
    M.grid(hi ? 15 : 7, 7, (i, j) => { const y = lerp(0.40, 0.8, i / (hi ? 14 : 6)), w = y > 0.62 ? 0.055 : 0.088, x = (j / 6 * 2 - 1) * w; return [x, y, a(y) * Math.pow(Math.max(0.05, 1 - Math.pow(Math.abs(x) / 0.112, 2.4)), 0.42)]; }, { out: [0, 0, 1], tile: TILE.tee, color: o.apron, weight: (p) => { const k = ss(0.52, 0.42, p[1]), l = ss(-0.04, 0.04, p[0]); return p[1] < 0.52 ? ['hips', 1 - k, 'thighL', k * l, 'thighR', k * (1 - l)] : waistW(p); }, uv: (i, j) => [j / 6, i / 6] });
  }
  if (o.catSuit) {
    const w = o.catSuit === true ? '#f7f7f4' : o.catSuit; disc(w, 0, 0.675, 0.058, { n: C(18, 9), off: 0.004 });
    for (const y of [0.682, 0.648]) patch('#9fb0bc', 0, y, 0.066, 0.0035, { nx: 6, off: 0.0056 }); for (const s of [1, -1]) patch('#9fb0bc', s * 0.031, 0.664, 0.0035, 0.036, { rz: s * -0.12, off: 0.0056 });
    M.loft([0.846, 0.849, 0.861, 0.864], (y, i) => [y, 0.045 + (i % 3 ? 0.004 : 0), 0.042 + (i % 3 ? 0.004 : 0), 0.045 + (i % 3 ? 0.004 : 0), 2], C(16, 8), { color: '#d8262e', weight: 'spine' });
    M.ball('#ffd21f', 0.028, 0.028, 0.028, 0, 0.842, 0.055, 'spine', 8);
  }
  if (o.trimmer) { // a brush cutter slung on the back: engine, tank, shaft, guard, straps
    const z = -trunk(0.74)[3] - 0.045, S = 'spine';
    M.box('#e2561f', 0.12, 0.1, 0.09, 0, 0.75, z, S); M.box('#f2f2ee', 0.1, 0.05, 0.08, 0, 0.67, z, S); M.box('#2a2a2a', 0.05, 0.05, 0.03, 0.03, 0.75, z - 0.055, S);
    M.rod('#c9ccd0', 0.016, 0.86, -0.05, 0.74, z - 0.01, S, { rz: 0.72, seg: 6 }); M.box('#e2561f', 0.11, 0.02, 0.1, 0.235, 0.41, z - 0.01, S, { rz: 0.5 });
    for (const s of [1, -1]) patch('#e2561f', s * 0.055, 0.715, 0.017, 0.2, { ny: 6, off: 0.004 });
  }

  // --- head, hair and what is worn on it
  const HC = J.headC, { at, S } = buildHead(M, o, hi, HC);
  buildHair(M, o, hi, HC, at);
  const arc = (y0, y1, a, off, color, n = C(12, 6), rows = C(5, 3)) => M.grid(rows, n + 1, (i, j) => at((j / n * 2 - 1) * a, lerp(y0, y1, i / (rows - 1)), off * (i === 0 || i === rows - 1 ? 0.55 : 1)), { out: [0, 0, 1], color, weight: 'head', tile: TILE.tee, uv: (i, j) => [0.4 + 0.2 * j / n, 0.4 + 0.1 * i] });
  if (o.beard) { // moustache, sideburns and a full beard, short: the hair rises out of the skin where it grows
    const nb = C(40, 14), rb = C(20, 8), col = mix(o.hair, '#5a4436', 0.18), stub = mix(o.skin, o.hair, 0.5);
    const grows = (th, y) => {
      const a = Math.abs(th), up = a > 0.52 ? lerp(-0.0285, 0.004, ss(0.55, 1.42, a)) : -0.0235, cheek = ss(up + 0.0025, up - 0.003, y), mouth = Math.hypot(a / 0.3, (y + 0.0352) / 0.0062), philtrum = a < 0.05 && y > -0.031 ? 0.75 : 1;
      return cheek * ss(0.82, 1.2, mouth) * philtrum;
    };
    M.grid(rb + 1, nb + 1, (i, j) => { const th = (j / nb * 2 - 1) * 1.5, y = lerp(-0.0645, 0.005, i / rb); return at(th, y, lerp(-0.0022, 0.0028, grows(th, y)) + (grows(th, y) > 0.9 ? ((i * 7 + j * 5) % 3) * 0.0003 : 0)); }, { out: [0, 0, 1], tile: TILE.hair, weight: 'head', color: (i, j) => mix(stub, col, ss(0.55, 1, grows((j / nb * 2 - 1) * 1.5, lerp(-0.0645, 0.005, i / rb)))), uv: (i, j) => [(j / nb * 2) % 1.0001, i / rb * 0.4] });
  }
  if (o.brows) for (const s of [1, -1]) { // a mighty pair of eyebrows
    const nb = C(16, 8);
    M.grid(4, nb + 1, (i, j) => {
      const t = j / nb, x = lerp(0.0042, 0.0335, t), v = i / 3 * 2 - 1, half = 0.0054 * (0.72 + 0.4 * Math.sin(Math.min(1, t * 1.25) * Math.PI * 0.62)) * (1 - 0.55 * t * t), y = 0.0156 + Math.sin(t * 2.2) * 0.0031 - t * t * 0.0034 + v * half;
      return at(s * Math.asin(Math.min(0.95, x / 0.0475)), y, Math.abs(v) > 0.9 || j === 0 || j === nb ? -0.0004 : 0.0024 + ((i + j) % 2) * 0.0005);
    }, { out: [0, 0, 1], color: o.hair, weight: 'head', tile: TILE.hair, uv: (u, v) => [u * 0.5, v * 0.3] });
  }
  // spots, and smudges of dirt
  if (o.spots && hi) for (const [th, y, r] of [[0.62, -0.012, 1], [0.78, -0.024, 0.8], [0.5, -0.027, 0.7], [-0.6, -0.016, 1], [-0.74, -0.005, 0.7], [-0.55, -0.03, 0.8], [0.22, 0.031, 0.8], [-0.12, 0.035, 0.7], [0.12, -0.052, 0.8], [0.92, -0.01, 0.7]]) { const p = at(th, y, 0.0002), k = 0.0044 * r; M.ball(mix(o.skin, '#b03a34', 0.55), k, k, k, p[0], p[1], p[2], 'head', 6); }
  if (soil) for (const [th, y, w, h] of [[0.72, -0.018, 0.2, 0.008], [-0.66, 0.0, 0.13, 0.011], [-0.25, 0.034, 0.22, 0.006]]) M.grid(3, 6, (i, j) => at(th + (j / 5 * 2 - 1) * w, y + (i - 1) * h * Math.sqrt(Math.max(0.05, 1 - (j / 5 * 2 - 1) ** 2)), 0.0007), { out: [Math.sin(th), 0, Math.cos(th)], color: mix(o.skin, '#4a2f14', 0.4), weight: 'head', tile: TILE.plain });
  if (o.shades) { // dark glasses
    const z = HZ + 0.0515;
    for (const s of [1, -1]) { M.grid(4, 7, (i, j) => { const u = (j / 6 * 2 - 1), v = (i / 3 * 2 - 1), k = 1 - 0.12 * v * v; return [s * 0.0187 + u * 0.0158 * k, HC + 0.003 + v * 0.0115 * (1 - 0.18 * u * u), z + 0.001 - Math.abs(s * 0.0187 + u * 0.0158) * 0.12]; }, { out: [0, 0, 1], color: '#0d0e11', weight: 'head' }); M.box('#c9a24a', 0.0022, 0.004, 0.056, s * 0.0425, HC + 0.006, HZ + 0.0205, 'head', { ry: s * 0.05 }); }
    M.box('#c9a24a', 0.010, 0.003, 0.003, 0, HC + 0.006, z, 'head');
  }
  if (o.glasses) { // square, or round with a thin frame
    const y = 0.003, z = HZ + 0.0515, w = S.wide * (f ? 0.95 : 0.975), rd = o.glasses === 'round', fc = o.frame || '#15161a', [rw, rh, sq, rim] = rd ? [0.0148, 0.0142, 2, 0.88] : [0.0145, 0.0108, 3.2, 0.84];
    for (const s of [1, -1]) {
      const cx = s * 0.0187, n = C(16, 8);
      M.grid(2, n + 1, (i, j) => { const t = j / n * 6.2832, k = i ? 1 : rim, [u, v] = section([0, rw * k, rh * k, rh * k, sq], t); return [cx + u, HC + y + v, z - Math.abs(cx + u) * 0.1]; }, { out: [0, 0, 1], color: fc, weight: 'head' });
      M.box(fc, 0.0022, 0.004, 0.056, s * 0.0425 * w, HC + y + 0.003, HZ + 0.0205, 'head', { ry: s * 0.05 });
      M.box(fc, 0.011 * w, 0.004, 0.0025, s * 0.0375 * w, HC + y + 0.003, z - 0.004, 'head', { ry: s * 0.25 });
    }
    M.box(fc, 0.010, 0.0022, 0.0022, 0, HC + y + 0.003, z, 'head');
  }
  if (o.mask) {
    const cup = (th, y) => 0.0034 + 0.009 * S.nose * gauss(th, 0, 0.3) * gauss(y, -0.0175, 0.012), nm = C(14, 6), rm = C(8, 4);
    M.grid(rm, nm + 1, (i, j) => { const th = (j / nm * 2 - 1) * 1.12, y = lerp(-0.0625, -0.007, i / (rm - 1)); return at(th, y, cup(th, y) * (i === 0 ? 0.55 : 1)); }, { out: [0, 0, 1], color: (i) => (i === (rm >> 1) ? dim(o.mask, 0.88) : o.mask), weight: 'head', tile: TILE.tee, uv: (i, j) => [0.4 + 0.2 * j / nm, 0.4 + 0.1 * i] });
    for (const s of [1, -1]) for (const y of [-0.012, -0.045]) M.tube([at(s * 1.08, y, 0.003).concat(0.0013), [s * 0.047, HC - 0.012, 0.006, 0.0013]], 3, { color: o.mask, weight: 'head' });
  }
  // hats: the same shell idea with a level rim
  const dome = (rim, thick, color, { rows = C(8, 5), cols = C(22, 12) } = {}) => M.grid(rows + 2, cols + 1, (i, j) => {
    const th = -Math.PI + 2 * Math.PI * j / cols, a = Math.abs(th), y0 = rim(a), s = Math.max(0, i - 1) / rows, y = y0 + (0.0665 - y0) * Math.sin(s * Math.PI / 2);
    return at(i > rows ? 0 : th, i > rows ? 0.0665 : y, i === 0 ? thick(a, 0) * 0.35 : thick(a, s));
  }, { wrap: true, color, weight: 'head', tile: TILE.plain });
  if (o.helmet) {
    dome((a) => lerp(0.022, -0.038, ss(0.75, 1.5, a)), (a, s) => lerp(0.0175, 0.021, s), o.helmet);
    M.grid(2, 9, (i, j) => { const p = at((j / 8 * 2 - 1) * 0.8, 0.024, 0.019); return i ? [p[0] * 1.06, p[1] - 0.004, p[2] + 0.026] : p; }, { out: [0, 1, 0], color: '#20242a', weight: 'head' });
    for (const s of [1, -1]) M.tube([at(s * 1.35, -0.02, 0.008).concat(0.003), at(s * 1.0, -0.05, 0.004).concat(0.003), at(s * 0.2, -0.064, 0.003).concat(0.003)], 4, { color: '#20242a', weight: 'head' });
  }
  if (o.hood) {
    dome((a) => lerp(0.028, -0.058, ss(0.6, 1.25, a)), () => 0.016, o.hood);
    for (const s of [1, -1]) { M.ball('#f7f7f4', 0.031, 0.037, 0.02, s * 0.0155, HC + 0.05, HZ + 0.054, 'head', C(10, 7)); M.ball('#111111', 0.009, 0.012, 0.008, s * 0.009, HC + 0.05, HZ + 0.0635, 'head', 6); }
  }
  if (o.hoodUp) { // the hood of a sweater over the head, open round the face, with a thick rim and a fold under the chin
    dome((a) => lerp(0.043, -0.082, ss(0.5, 1.2, a)), (a, k) => lerp(0.0155, 0.02, k) + 0.004 * gauss(a, Math.PI, 0.7), o.hoodUp, { rows: C(10, 5), cols: C(26, 12) });
    const n = C(18, 9), rim = Array.from({ length: n + 1 }, (_, i) => { const th = (i / n * 2 - 1) * 1.22, a = Math.abs(th); return at(th, lerp(0.043, -0.079, ss(0.5, 1.22, a)), 0.0135).concat(0.0052); });
    M.tube(rim, C(7, 4), { color: dim(o.hoodUp, 1.35), weight: 'head', tile: TILE.tee });
  }
  if (o.beret) {
    M.grid(C(7, 5), C(19, 11), (i, j) => { const n = C(6, 4), c = C(18, 10), t = j / c * Math.PI * 2, k = i / n, r = Math.cos(k * Math.PI / 2), sag = Math.sin(t) < 0 ? 1.28 : 0.98; return [Math.sin(t) * (0.049 + 0.013 * Math.sin(k * 3)) * r * sag, HC + 0.031 + 0.047 * Math.sin(k * Math.PI / 2) - (Math.sin(t) < 0 ? -Math.sin(t) * 0.02 * Math.sin(k * 2.6) : 0), Math.cos(t) * (0.058 + 0.008 * Math.sin(k * 3)) * r + HZ - 0.004]; }, { wrap: true, color: o.beret, weight: 'head', tile: TILE.tee, uv: () => [0.5, 0.5] });
    M.loft([HC + 0.024, HC + 0.034], () => [0, 0.0505, 0.0525, 0.0635, 2.2, HZ], C(18, 10), { color: dim(o.beret, 0.55), weight: 'head' });
    M.box('#e0b84a', 0.015, 0.016, 0.004, 0.022, HC + 0.045, HZ + 0.0515, 'head', { rx: -0.25, ry: 0.35 });
  }
  if (o.fedora) { // a soft hat with a pinched crown, a band and a brim
    const n = C(24, 12), dk = dim(o.fedora, 0.7);
    M.loft([HC + 0.024, HC + 0.03, HC + 0.062, HC + 0.083, HC + 0.088], (y, i) => { const k = [1.02, 1.03, 0.95, 0.84, 0.6][i]; return [0, 0.0535 * k, 0.062 * k, 0.066 * k, 2.2, HZ]; }, n, { color: o.fedora, weight: 'head', capHi: true });
    M.loft([HC + 0.031, HC + 0.032, HC + 0.045, HC + 0.046], (y, i) => { const k = i % 3 ? 1.05 : 1; return [0, 0.0535 * k, 0.062 * k, 0.066 * k, 2.2, HZ]; }, n, { color: o.hatBand || dk, weight: 'head' });
    for (const under of [0, 1]) M.grid(4, n + 1, (i, j) => { const t = j / n * Math.PI * 2 * (under ? -1 : 1), k = 1 + i / 3 * 0.62, up = 0.007 * (i / 3) ** 2 * (1 + Math.cos(2 * t) * -0.9) - 0.006 * (i / 3); return [Math.sin(t) * 0.0535 * k, HC + 0.029 + up - under * 0.0015, Math.cos(t) * 0.064 * k + HZ]; }, { out: [0, under ? -1 : 1, 0], color: under ? dk : o.fedora, weight: 'head', wrap: true });
  }
  if (o.cap) {
    dome((a) => 0.026 - 0.006 * ss(1, 2, a), (a, s) => lerp(0.0085, 0.0145, s), o.cap);
    M.grid(4, 11, (i, j) => { const t = (j / 10 * 2 - 1) * 0.95, p = at(t, 0.0285, 0.0085), k = Math.min(i, 2) / 2, reach = 0.05 * Math.pow(Math.cos(t * 1.35), 0.7); return [p[0] * (1 + 0.05 * k), p[1] - 0.006 * k - 0.05 * k * Math.abs(p[0]) - (i === 3 ? 0.004 : 0), p[2] + (reach || 0) * (i === 3 ? 0 : k)]; }, { out: [0, 1, 0.2], color: dim(o.cap, 0.85), weight: 'head' });
    if (o.capMark) { // the mark of นิกเก้ on the front: a tick, but upside down
      const t = [[-0.5, -0.1, 0.02], [-0.3, 0.16, 0.12], [-0.05, 0.08, 0.13], [0.25, -0.08, 0.08], [0.55, -0.26, 0.01]];
      M.grid(t.length, 2, (i, j) => { const [u, v, w] = t[i]; return at(u * 0.42, 0.047 + (v + (j - 0.5) * w * 1.6) * 0.03, 0.0165); }, { out: [0, 0, 1], color: o.capMark, weight: 'head' });
    }
  }
  return M.done();
}
export const shoulderX = (o) => (o.female ? 0.0905 : 0.1040) * Math.pow(o.build, 0.95) * (o.shoulders || 1);
