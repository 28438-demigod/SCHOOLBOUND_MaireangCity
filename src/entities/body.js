// The shape and the paint of a person. One smooth skinned surface per limb
// (lofted from cross-sections, joints blended between two bones), a modelled
// head, and one hand-painted texture sheet shared by everybody: faces, cloth
// folds, seams, buttons, hair. All lengths are fractions of the body height.
import * as THREE from 'three';
import { litMat, materialTier } from '../world/builder.js';
import { texFromCanvas } from '../world/textures.js';
import { clamp, lerp, rng } from '../core/util.js';

export const BONES = ['root', 'hips', 'spine', 'head', 'armL', 'foreL', 'armR', 'foreR', 'thighL', 'shinL', 'footL', 'thighR', 'shinR', 'footR', 'fistL', 'fistR', 'lapL', 'lapR'];
const BI = Object.fromEntries(BONES.map((b, i) => [b, i]));
export const SKIN = { light: '#e8b98f', tan: '#c99572', brown: '#b07a55', dark: '#8a5a3c' };
const SKINS = Object.values(SKIN);

const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const gauss = (x, m, s) => Math.exp(-((x - m) / s) * ((x - m) / s));
const mix = (a, b, t) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();

// joint heights and offsets
export const JOINT = { ankle: 0.045, knee: 0.285, hip: 0.52, waist: 0.6, chest: 0.72, shoulder: 0.805, neck: 0.852, headC: 0.925, elbow: 0.64, wrist: 0.495, knuckle: 0.444, hx: 0.048 };

// ================================================================ paint ===
// A 2048 x 1280 sheet of 256 px tiles. Rows 0-2: faces (6 kinds x 4 skins).
// Rows 3-4: greys that multiply the colour of the cloth, skin or hair.
const T = 256, COLS = 8, ROWS = 5;
const TILE = { shirt: [0, 3], polo: [1, 3], tee: [2, 3], trouser: [3, 3], sleeve: [4, 3], skin: [5, 3], hair: [6, 3], plain: [7, 3, 0, 0], shoe: [7, 3, 1, 0], camo: [7, 3, 0, 1], pleat: [7, 3, 1, 1], tiger: [0, 4] };
const FACES = ['boyA', 'boyB', 'girlA', 'girlB', 'man', 'woman'];
const faceTile = (kind, skin) => { const i = FACES.indexOf(kind) + 6 * Math.max(0, SKINS.indexOf(skin)); return [i % 8, i >> 3]; };
function tileUV(t, u, v) {
  const sub = t.length > 2, m = sub ? 0.06 : 0.025, s = sub ? 0.5 : 1;
  const x = t[0] + (sub ? t[2] * 0.5 : 0) + s * (m + (1 - 2 * m) * clamp(u, 0, 1)), y = t[1] + (sub ? t[3] * 0.5 : 0) + s * (m + (1 - 2 * m) * (1 - clamp(v, 0, 1)));
  return [x / COLS, 1 - y / ROWS];
}
// the face tile is a flat front view: x in +-0.05, y in +-0.07 around the middle of the head
const FX = 0.05, FY = 0.07;

function paintFace(g, kind, skin, R) {
  const X = (x) => (x / FX * 0.5 + 0.5) * 0.95 * T + 0.025 * T, Y = (y) => (0.5 - y / FY * 0.5) * 0.95 * T + 0.025 * T;
  const px = 0.95 * T / (2 * FX), py = 0.95 * T / (2 * FY);
  const girl = kind.startsWith('girl') || kind === 'woman', adult = kind === 'man' || kind === 'woman', B = kind.endsWith('B');
  const dark = mix(skin, '#2a0f06', 0.62), light = mix(skin, '#ffe9d2', 0.5);
  g.fillStyle = skin; g.fillRect(0, 0, T, T);
  // a soft blot: stacked ellipses instead of a blur (not every phone has canvas filters)
  const blot = (x, y, rx, ry, col, a, n = 9) => { g.fillStyle = col; for (let k = n; k > 0; k--) { g.globalAlpha = a / n; g.beginPath(); g.ellipse(X(x), Y(y), rx * px * k / n * 1.25, ry * py * k / n * 1.25, 0, 0, 7); g.fill(); } g.globalAlpha = 1; };
  const line = (pts, w, col, a = 1) => { g.strokeStyle = col; g.globalAlpha = a; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(X(pts[0][0]), Y(pts[0][1])); if (pts.length === 3) g.quadraticCurveTo(X(pts[1][0]), Y(pts[1][1]), X(pts[2][0]), Y(pts[2][1])); else for (const p of pts.slice(1)) g.lineTo(X(p[0]), Y(p[1])); g.stroke(); g.globalAlpha = 1; };
  // light from above: brow, cheekbones, nose; shade at the sides and under the jaw
  blot(0, 0.032, 0.03, 0.016, light, 0.3); blot(0, -0.047, 0.012, 0.007, light, 0.25);
  for (const s of [1, -1]) {
    blot(s * 0.026, -0.008, 0.012, 0.008, light, 0.32);
    blot(s * 0.047, -0.01, 0.011, 0.055, dark, 0.42);
    blot(s * 0.031, -0.032, 0.011, 0.018, dark, 0.2);
    blot(s * 0.0125, 0.007, 0.007, 0.008, dark, 0.34); // the inner corner of the eye
    blot(s * 0.0185, 0.0095, 0.013, 0.005, dark, 0.3);
    if (girl) blot(s * 0.026, -0.014, 0.01, 0.007, '#d9544f', 0.22);
  }
  blot(0, -0.066, 0.05, 0.01, dark, 0.7);
  // nose
  blot(0, -0.004, 0.0035, 0.016, light, 0.42);
  blot(0, -0.0165, 0.0045, 0.0035, light, 0.3);
  for (const s of [1, -1]) {
    blot(s * 0.0072, -0.008, 0.0035, 0.012, dark, 0.26);
    line([[s * 0.0078, -0.0145], [s * 0.0112, -0.0195], [s * 0.0066, -0.0222]], 2, dark, 0.5);
    g.fillStyle = '#1d0b06'; g.globalAlpha = 0.8; g.beginPath(); g.ellipse(X(s * 0.0044), Y(-0.0216), 0.0021 * px, 0.0011 * py, -s * 0.25, 0, 7); g.fill(); g.globalAlpha = 1;
  }
  blot(0, -0.0245, 0.008, 0.0025, dark, 0.4);
  // eyes
  const ey = 0.003, ew = girl ? 0.0092 : 0.0088, eh = girl ? 0.0045 : B ? 0.0032 : 0.0037;
  for (const s of [1, -1]) {
    const cx = s * 0.0187, inX = cx - s * ew, outX = cx + s * ew, tilt = 0.0007;
    const lid = () => { g.beginPath(); g.moveTo(X(inX), Y(ey - 0.0008)); g.quadraticCurveTo(X(cx - s * 0.001), Y(ey + eh * 1.75), X(outX), Y(ey + tilt)); g.quadraticCurveTo(X(cx + s * 0.001), Y(ey - eh * 1.3), X(inX), Y(ey - 0.0008)); g.closePath(); };
    g.fillStyle = '#eee9e2'; lid(); g.fill();
    g.save(); lid(); g.clip();
    const ir = 0.0044 * px;
    g.fillStyle = '#2c170d'; g.beginPath(); g.arc(X(cx), Y(ey + 0.0004), ir, 0, 7); g.fill();
    g.fillStyle = '#54301a'; g.beginPath(); g.arc(X(cx), Y(ey - 0.0008), ir * 0.7, 0, 7); g.fill();
    g.fillStyle = '#070404'; g.beginPath(); g.arc(X(cx), Y(ey + 0.0003), ir * 0.48, 0, 7); g.fill();
    g.fillStyle = 'rgba(20,8,4,.42)'; g.fillRect(X(-FX), Y(ey + eh * 1.2), 2 * FX * px, eh * 0.6 * py); // shadow of the lid
    g.restore();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(X(cx + 0.0014), Y(ey + 0.0018), 1.7, 0, 7); g.fill();
    line([[inX, ey - 0.0008], [cx - s * 0.001, ey + eh * 1.75], [outX + s * (girl ? 0.0012 : 0), ey + tilt + (girl ? 0.0008 : 0)]], girl ? 3.6 : 2.5, '#140a07', 0.95);
    line([[inX, ey - 0.001], [cx, ey - eh * 1.35], [outX, ey + tilt]], 1.2, dark, 0.6);
    line([[inX + s * 0.001, ey + 0.0035], [cx, ey + eh * 1.75 + 0.0042], [outX, ey + 0.0032]], 1.4, dark, 0.5); // the fold above
    if (adult) line([[inX, ey - 0.0055], [cx, ey - 0.0095], [outX, ey - 0.005]], 1.6, dark, 0.34);
    // eyebrow: short strokes that follow its arch
    const by = girl ? 0.0148 : 0.0138, bw = girl ? 0.0013 : B ? 0.0021 : 0.0026;
    for (let k = 0; k <= 26; k++) {
      const t = k / 26, bx = cx - s * 0.0098 + s * 0.0212 * t, yy = by + Math.sin(t * 2.2) * 0.0028 - t * t * 0.0026, w = bw * (0.75 + 0.5 * Math.sin(t * 3)) * (1 - 0.45 * t);
      line([[bx, yy - w], [bx + s * (0.0016 + R() * 0.0012), yy + w]], 2.1, '#17100d', girl ? 0.55 : 0.72);
    }
  }
  // mouth
  const my = -0.0345, mw = girl ? 0.0122 : 0.0136, lip = mix(skin, girl ? '#b03a48' : '#7c3a34', girl ? 0.6 : 0.42);
  g.fillStyle = lip; g.globalAlpha = 0.9;
  g.beginPath(); g.moveTo(X(-mw), Y(my)); g.quadraticCurveTo(X(-0.006), Y(my + 0.0046), X(0), Y(my + 0.0032)); g.quadraticCurveTo(X(0.006), Y(my + 0.0046), X(mw), Y(my)); g.closePath(); g.fill();
  g.fillStyle = mix(lip, '#ffd2c0', 0.2);
  g.beginPath(); g.moveTo(X(-mw * 0.93), Y(my)); g.quadraticCurveTo(X(0), Y(my - (girl ? 0.0108 : 0.0098)), X(mw * 0.93), Y(my)); g.closePath(); g.fill(); g.globalAlpha = 1;
  line([[-mw, my + 0.0004], [0, my - 0.0012], [mw, my + 0.0004]], 2, '#3a120e', 0.85);
  blot(0, my - 0.0025, 0.005, 0.0014, '#fff0e4', 0.3);
  blot(0, my - 0.0085, 0.009, 0.0022, dark, 0.4);
  if (adult) for (const s of [1, -1]) line([[s * 0.0118, -0.0195], [s * 0.0185, -0.028], [s * 0.0178, -0.037]], 2.2, dark, 0.38); // smile lines
  if (kind === 'man') { blot(0, -0.045, 0.026, 0.014, '#20242a', 0.2); for (const y of [0.028, 0.034]) line([[-0.018, y], [0, y + 0.002], [0.018, y]], 1.3, dark, 0.2); }
}

function paintCloth(g, kind, R) {
  const base = { skin: 255, hair: 206, plain: 255 }[kind] ?? 246;
  const grey = (v, a = 1) => `rgba(${v},${v},${v},${a})`;
  g.fillStyle = grey(base); g.fillRect(0, 0, T, T);
  if (kind === 'plain') return;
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
  } else if (kind === 'trouser' || kind === 'tiger') {
    if (kind === 'tiger') for (let k = 0; k < 17; k++) for (let q = 0; q < 2; q++) { // bent stripes round the leg, thin at both ends, across the seam at the back too
      const u0 = q * 0.5 + 0.25 * (k % 2) + (R() - 0.5) * 0.12, v = (k + 0.5 + (R() - 0.5) * 0.3) / 17, len = 0.17 + R() * 0.09, h = 0.013 + R() * 0.007, dip = (R() < 0.5 ? -1 : 1) * (0.015 + R() * 0.02);
      for (const wrap of [-1, 0, 1]) {
        const c = u0 + wrap, a = X(c - len), b = X(c + len), m = X(c);
        g.fillStyle = grey(26); g.beginPath(); g.moveTo(a, Y(v)); g.quadraticCurveTo(m, Y(v + dip - h * 2), b, Y(v)); g.quadraticCurveTo(m, Y(v + dip + h * 2), a, Y(v)); g.fill();
      }
    }
    bandU(0.02, 0.1, 40, 0.24); bandU(0.98, 0.1, 40, 0.24);
    soft([0.5, 0, 0.5, 0.4, 0.5, 0.86], 5, 255, 0.55); soft([0.52, 0, 0.52, 0.4, 0.52, 0.86], 4, 60, 0.28); // the ironed crease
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

let sharedMat = null;
export function bodyMaterial() {
  if (sharedMat) return sharedMat;
  const k = materialTier() === 'low' ? 0.5 : 1;
  const c = document.createElement('canvas'); c.width = T * COLS * k; c.height = T * ROWS * k;
  const g = c.getContext('2d'), R = rng(77);
  const at = (col, row, fn, w = T) => { g.setTransform(k, 0, 0, k, col * T * k, row * T * k); g.save(); g.beginPath(); g.rect(0, 0, w, w); g.clip(); fn(); g.restore(); };
  for (const skin of SKINS) for (const f of FACES) { const [x, y] = faceTile(f, skin); at(x, y, () => paintFace(g, f, skin, R)); }
  for (const [name, t] of Object.entries(TILE)) at(t[0] + (t[2] || 0) * 0.5, t[1] + (t[3] || 0) * 0.5, () => (t.length > 2 ? paintSmall(g, name, R) : paintCloth(g, name, R)), t.length > 2 ? T / 2 : T);
  const map = texFromCanvas(c, { repeat: false });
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
  grid(rows, cols, fn, { wrap = false, out = null, tile = TILE.plain, uv, color, weight }) {
    const base = this.p.length / 3, P = [], id = (i, j) => i * cols + j;
    for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) P.push(fn(i, j));
    const N = P.map(() => [0, 0, 0]), tri = [];
    let cx = 0, cy = 0, cz = 0; for (const q of P) { cx += q[0]; cy += q[1]; cz += q[2]; } cx /= P.length; cy /= P.length; cz /= P.length;
    let vol = 0;
    const add = (a, b, c) => {
      const A = P[a], B = P[b], C = P[c], ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = C[0] - A[0], vy = C[1] - A[1], vz = C[2] - A[2];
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
function headPoint(th, y, f, wide = 1) {
  const q = HEAD(y); let [x, z] = section(q, th);
  if (f && y > -0.03) { x *= 0.975; z *= 0.985; }
  if (f && y <= -0.03) x *= 0.93;
  x *= wide;
  if (Math.cos(th) > 0.2) {
    const ax = Math.abs(x);
    z += 0.0135 * gauss(x, 0, 0.0058 + 0.0035 * ss(0, -0.017, y)) * ss(0.014, -0.0165, y) * (1 - ss(-0.0185, -0.0245, y)); // nose
    z -= 0.0042 * gauss(ax, 0.0185, 0.0095) * gauss(y, 0.004, 0.0075); // eye sockets
    z += 0.0018 * gauss(y, 0.0155, 0.005) * gauss(ax, 0.016, 0.016) * (f ? 0.4 : 1); // brow
    z += 0.0030 * gauss(x, 0, 0.0125) * (gauss(y, -0.0318, 0.0032) + gauss(y, -0.0382, 0.0036)); // lips
    z -= 0.0015 * gauss(x, 0, 0.012) * gauss(y, -0.0455, 0.004);
    z += 0.0028 * gauss(x, 0, 0.012) * gauss(y, -0.0545, 0.006); // chin
    z += 0.0016 * gauss(ax, 0.029, 0.009) * gauss(y, -0.009, 0.009); // cheekbones
  }
  return [x, y, z + HZ];
}
// columns crowd together towards the face
const faceWarp = (t) => { const s = t * 2 - 1, a = Math.abs(s); return 0.5 + 0.5 * Math.sign(s) * (0.42 * a + 0.58 * a * a * a); };

function buildHead(M, o, hi, HC) {
  const f = o.female, kids = !o.adult, wide = o.belly || o.build > 1.12 ? 1.06 : o.build < 0.9 ? 0.96 : 1;
  const k = o.face ?? Math.abs(Math.round(o.height * 1000) + (o.hairStyle || '').length) % 2; // (`face`: the player keeps theirs whatever the haircut)
  const kind = f ? (kids ? (k ? 'girlA' : 'girlB') : 'woman') : kids ? (k ? 'boyA' : 'boyB') : 'man';
  const known = SKINS.includes(o.skin), tile = faceTile(kind, known ? o.skin : SKIN.tan), W = 'head';
  const at = (th, y, off = 0) => { const p = headPoint(th, y, f, wide), q = HEAD(y); const nx = Math.sin(th), nz = Math.cos(th), ny = y / 0.066 * 0.9 * ss(0, 0.066, y), l = Math.hypot(nx, ny, nz); return [p[0] + nx / l * off, HC + y + ny / l * off, p[2] + nz / l * off]; };
  const ys = hi ? [-0.065, -0.0605, -0.054, -0.046, -0.0385, -0.0345, -0.031, -0.0245, -0.0205, -0.0165, -0.01, -0.002, 0.005, 0.0125, 0.02, 0.032, 0.044, 0.055, 0.062, 0.0665] : [-0.065, -0.056, -0.036, -0.021, -0.0145, 0.004, 0.02, 0.044, 0.06, 0.0665];
  const cols = hi ? 26 : 12, th = (j) => -Math.PI + 2 * Math.PI * faceWarp(j / cols);
  M.grid(ys.length, cols + 1, (i, j) => at(th(j), ys[i]), {
    wrap: true, tile, weight: W, color: '#ffffff',
    uv: (i, j, p) => { const a = Math.abs(th(j)); return [(a > 1.3 ? Math.sign(th(j)) * 0.047 : p[0]) / FX * 0.5 + 0.5, (p[1] - HC) / FY * 0.5 + 0.5]; }
  });
  // ears: a rimmed shell, not a ball
  for (const s of [1, -1]) {
    const ex = s * HEAD(0)[1] * 0.965 * wide, n = hi ? 9 : 5;
    M.grid(hi ? 4 : 3, n, (i, j) => { const t = j / (n - 1) * Math.PI * 1.25 - Math.PI * 0.62, r = [0.2, 1, 1.06, 0.55][i], b = [0.002, 0.0075, 0.004, 0][i]; return [ex + s * b * (0.6 + 0.4 * Math.cos(t)), HC - 0.004 + Math.sin(t) * 0.0165 * r, 0.001 - Math.cos(t) * 0.0095 * r]; },
      { out: [s, 0, -0.15], tile: TILE.skin, color: (i) => (i === 0 ? mix(o.skin, '#5a2415', 0.3) : o.skin), weight: W, uv: (i) => [0.5, 0.75 + i * 0.05] });
  }
  // neck
  const bw = (y) => { const h = ss(0.85, 0.885, y); return ['spine', 1 - h, 'head', h]; };
  const nw = (f ? 0.0265 : 0.0305) * Math.sqrt(o.build), nk = curve([[0.805, nw * 1.25, 0.030, 0.040, 2, -0.006], [0.85, nw, 0.0270, 0.0340, 2, -0.002], [0.87, nw * 0.97, 0.0270, 0.0330, 2, 0.001], [0.892, nw, 0.0250, 0.0360, 2, 0.003]]);
  M.loft(hi ? [0.805, 0.83, 0.85, 0.87, 0.892] : [0.805, 0.85, 0.892], nk, hi ? 14 : 8, { tile: TILE.skin, color: o.skin, weight: (p) => bw(p[1]), capLo: true });
  return { at, W };
}

// Hair is a shell over the skull: it starts at a hairline (a height for each
// angle), has its own thickness everywhere, and ends in a real edge.
function buildHair(M, o, hi, HC, at) {
  const hat = o.cap || o.beret; // hair lies flat under a hat
  const st = o.hairStyle, W = 'head', col = mix(o.hair, '#6b5648', 0.16), R = rng(Math.round(o.height * 1000) + 5);
  const jit = Array.from({ length: 400 }, () => R() - 0.5), noise = (i, j) => jit[(i * 31 + j * 7) % 400];
  const A = (th) => Math.abs(Math.atan2(Math.sin(th), Math.cos(th)));
  // the ordinary hairline of a boy's haircut: forehead, temple, sideburn, round the ear, nape
  const line = (front = 0.041, side = -0.006, nape = -0.034) => curve([[0, front], [0.55, front - 0.001], [0.95, front - 0.008], [1.18, 0.016], [1.36, side], [1.62, 0.013], [1.95, 0.006], [2.3, nape + 0.012], [Math.PI, nape]]);
  const shell = (hl, thick, { color = col, cols = hi ? 28 : 14, rows = hi ? 7 : 5, tile = TILE.hair, bumpy = 0, edge = 0.0015 } = {}) => {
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
  const curtain = (from, len, t0, t1, { spread = 0, back = 0 } = {}) => {
    const cols = hi ? 18 : 9, n = hi ? 7 : 5, hem = HC + len, W2 = (p) => { const k = len < -0.08 ? ss(HC - 0.06, HC - 0.13, p[1]) * 0.75 : 0; return ['head', 1 - k, 'spine', k]; };
    M.grid(n + 3, cols + 1, (i, j) => {
      const u = j / cols, th = from + (2 * Math.PI - 2 * from) * u, a = Math.PI - A(th), inside = i > n - 1, k = inside ? [1, 0.6, 0.2][i - n] : i / (n - 1);
      const y = lerp(0.034, len, k) + (A(th) < 1.6 ? 0.004 : 0), yy = Math.max(y, -0.004), q = at(th, yy, j === 0 || j === cols ? 0.007 : (inside ? 0.0015 : lerp(t0, t1, k)));
      const low = ss(-0.004, len, y);
      return [q[0] * (1 + spread * low), HC + y + (i === n - 1 ? noise(1, j % cols) * 0.004 : 0), (q[2] - HZ) * (1 + spread * 0.5 * low) + HZ - back * low * Math.cos(a)];
    }, { out: null, tile: TILE.hair, color: col, weight: W2, uv: (i, j) => [(j / cols * 2) % 1.0001, 1 - i / (n + 2)] });
    return hem;
  };
  const fringe = (n, y, len, w, lean = () => 0, span = 0.62) => { for (let i = 0; i < n; i++) { const t = n > 1 ? i / (n - 1) * 2 - 1 : 0, th = t * span; lock(th, y, 0.007, [lean(t), -1, 0.16], len * (1 + jit[i + 40] * 0.3), w, [0, 0, -0.004], 0.4); } };
  const top = (a, s, lo, up) => lerp(lo, up, ss(0.1, 0.9, s));

  if (o.helmet || o.hood) {
    if (o.helmet && o.female) curtain(1.15, -0.055, 0.012, 0.011);
    return;
  }
  if (st === 'bald') { shell(H1(line(0.052, -0.004, -0.03)), (a, s) => (s > 0.5 ? -0.007 : 0.0016), { cols: hi ? 22 : 12 }); return; }
  if (st === 'shaved') { shell(H1(line(0.042, 0.0, -0.028)), () => 0.0012, {}); return; }
  if (st === 'thin') { shell(H1(line(0.05, -0.004, -0.03)), (a, s) => (a < 1 ? 0.0028 : top(a, s, 0.0045, 0.0035)), {}); return; }
  if (st === 'crew') { shell(H1(line(0.042, -0.002, -0.03)), (a, s) => top(a, s, 0.0025, 0.0065), {}); return; }
  if (st === 'short') {
    shell(H1(line(0.037)), (a, s, th) => top(a, s, 0.006, 0.0135) + 0.003 * Math.sin(th * 3 + 1) * s, { bumpy: 0.003 });
    fringe(hi ? 7 : 4, 0.044, 0.021, 0.0085, (t) => 0.45 - t * 0.1);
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
    fringe(hi ? 9 : 5, 0.036, 0.026, 0.0085, () => 0, 0.86);
  } else if (st === 'side') {
    shell(H1(line(0.041)), (a, s, th) => top(a, s, 0.005, 0.013) + 0.007 * ss(-0.6, 0.5, Math.sin(th)) * ss(0.2, 0.8, s) * (1 - ss(0.96, 1, s)), {});
    const n = hi ? 8 : 4; for (let i = 0; i < n; i++) { const t = i / (n - 1); lock(-0.55 + t * 0.95, 0.053 - t * 0.004, 0.0085, [1.5, -0.35 - t * 0.7, 0.35], 0.034, 0.0095, [0.004, -0.009, -0.004], 0.5); }
  } else if (st === 'middle') {
    shell(H1(line(0.045, -0.012)), (a, s, th) => top(a, s, 0.008, 0.013) - 0.005 * gauss(Math.sin(th), 0, 0.12) * (Math.cos(th) > 0 ? 1 : 0) * s, {});
    const n = hi ? 5 : 3; for (const s of [1, -1]) for (let i = 0; i < n; i++) { const t = i / (n - 1); lock(s * (0.1 + t * 0.8), 0.052 - t * 0.012, 0.007, [s * (1.1 - t * 0.6), -0.9, 0.25], 0.038 + t * 0.008, 0.0095, [s * 0.003, -0.012, -0.004], 0.5); }
  } else if (st === 'twoblock') {
    shell(H1(line(0.041, 0.002, -0.026)), (a, s) => (s < 0.3 ? 0.002 : 0.004), {}); // shaved sides
    shell((a) => 0.028 + 0.004 * ss(0.8, 1.6, a), (a, s) => top(a, s, 0.0115, 0.0165), { bumpy: 0.003 });
    fringe(hi ? 8 : 4, 0.042, 0.027, 0.0095, (t) => 0.35 + jit[5] * 0.3, 0.75);
  } else if (st === 'curly') {
    shell(H1(line(0.036, -0.004, -0.03)), (a, s) => top(a, s, 0.009, 0.0175), { bumpy: 0.0095, cols: hi ? 30 : 14, rows: hi ? 9 : 5 });
    const n = hi ? 26 : 9; for (let i = 0; i < n; i++) { const q = Math.sqrt((i + 0.5) / n), a = i * 2.39996, th = Math.atan2(Math.sin(a), Math.cos(a)); lock(th, 0.062 - q * q * 0.028, 0.011, [Math.sin(a) + Math.cos(i * 4) * 0.9, 0.35, Math.cos(a) + Math.sin(i * 4) * 0.9], 0.018, 0.0078, [Math.cos(i * 3) * 0.009, -0.008, Math.sin(i * 3) * 0.009], 0.8); }
  } else if (st === 'mullet') {
    shell(H1(line(0.039, -0.006, -0.04)), (a, s) => top(a, s, 0.006, 0.0135), { bumpy: 0.003 });
    const n = hi ? 9 : 5; for (let i = 0; i < n; i++) { const t = i / (n - 1) * 2 - 1; lock(Math.PI + t * 1.0, -0.014, 0.004, [Math.sin(t) * -0.15, -1, -0.12], 0.05 - Math.abs(t) * 0.012, 0.0105, [0, 0, -0.005], 0.5); }
    fringe(hi ? 6 : 3, 0.045, 0.019, 0.0085, (t) => 0.2 + t * 0.4);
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
    const ear = st === 'ear', bob = st === 'bob', long = st === 'long', tied = st === 'pony' || st === 'bun';
    shell(tied ? H1(line(0.041, 0.002, -0.036)) : (a) => curve([[0, 0.043], [0.5, 0.036], [0.95, 0.014], [1.25, -0.014], [Math.PI, -0.03]])(a)[1], (a, s, th) => top(a, s, tied ? 0.005 : 0.009, tied ? 0.0085 : 0.0125) - 0.003 * gauss(Math.sin(th - 0.25), 0, 0.1) * (Math.cos(th) > 0 ? 1 : 0) * s, {});
    if (!tied) curtain(ear ? 1.12 : 1.02, ear ? -0.03 : bob ? -0.058 : -0.15, 0.0125, long ? 0.012 : bob ? 0.0145 : 0.013, { spread: long ? 0.12 : bob ? 0.06 : 0.02, back: long ? 0.014 : 0 });
    if (!tied || st === 'pony') { // a soft fringe swept to both sides
      const n = hi ? 8 : 4; for (let i = 0; i < n; i++) { const t = i / (n - 1) * 2 - 1; lock(t * 0.72, 0.05 - Math.abs(t) * 0.006, 0.006, [t * 1.1 + 0.15, -1, 0.2], 0.026 + Math.abs(t) * 0.012, 0.008, [t * 0.003, -0.004, -0.004], 0.42); }
    }
    if (st === 'pony') {
      const z = -0.062;
      M.tube([[0, HC + 0.012, z + 0.012, 0.012], [0, HC + 0.014, z - 0.012, 0.0125], [0, HC - 0.012, z - 0.027, 0.0165], [0, HC - 0.05, z - 0.03, 0.0155], [0, HC - 0.085, z - 0.024, 0.011], [0, HC - 0.112, z - 0.016, 0.004]], hi ? 9 : 5, { tile: TILE.hair, color: col, weight: W, flat: 0.8 });
      M.tube([[0, HC + 0.0135, z + 0.002, 0.0145], [0, HC + 0.014, z - 0.008, 0.0145]], hi ? 8 : 5, { color: o.bow || '#20242c', weight: W });
      if (o.bow) bow(M, o.bow, 0, HC + 0.02, z - 0.012, -1, W, 0.026);
    } else if (st === 'bun') {
      M.grid(hi ? 7 : 5, hi ? 13 : 7, (i, j) => { const n = hi ? 6 : 4, c = hi ? 12 : 6, p = i / n * Math.PI, t = j / c * Math.PI * 2, r = 1 + 0.07 * Math.sin(t * 3 + p * 5) * Math.sin(p); return [Math.sin(p) * Math.sin(t) * 0.03 * r, HC + 0.032 + Math.sin(p) * Math.cos(t) * 0.028 * r, -0.066 - 0.02 * Math.cos(p) * r]; }, { wrap: true, tile: TILE.hair, color: col, weight: W, uv: (i, j) => [j / 12, i / 6] });
      if (o.sash) M.tube([[-0.034, HC + 0.05, -0.062, 0.003], [0, HC + 0.055, -0.072, 0.004], [0.036, HC + 0.062, -0.062, 0.0055]], 6, { color: '#e0b84a', weight: W });
    } else if (o.bow) bow(M, o.bow, 0.03, HC + 0.045, -0.02, 1, W, 0.022);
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
  const soil = o.soil || 0, shirt = soil ? mix(o.shirt, '#b08a4e', 0.42 * soil) : o.shirt, long = o.shirtStyle === 'long' || o.longSleeve, tee = o.shirtStyle === 'tee', polo = o.shirtStyle === 'polo';
  const dim = (c, k) => '#' + new THREE.Color(c).multiplyScalar(k).getHexString();
  const cloth = o.camo ? TILE.camo : null, sx = shoulderX(o);
  const C = (h, l) => (hi ? h : l);
  const waistW = (p) => { const k = ss(0.585, 0.645, p[1]); return ['hips', 1 - k, 'spine', k]; };

  // --- trunk: [height, half width, front, back, squareness]
  const bust = f ? (adult ? 0.0115 : 0.0035) : 0.002;
  const fat = (y) => belly * gauss(y, 0.65, 0.07);
  const TR = curve(f ? [
    [0.585, 0.0770, 0.0510, 0.0530, 2.2], [0.61, 0.0735, 0.0495, 0.0490, 2.2], [0.65, 0.0745, 0.0500, 0.0480, 2.25], [0.70, 0.0815, 0.0540, 0.0515, 2.3], [0.745, 0.0875, 0.0570, 0.0540, 2.35],
    [0.785, 0.0910, 0.0530, 0.0550, 2.35], [0.807, 0.0920, 0.0470, 0.0520, 2.25], [0.823, 0.0800, 0.0410, 0.0465, 2.1], [0.838, 0.0540, 0.0355, 0.0415, 2.05], [0.850, 0.0390, 0.0325, 0.0380, 2], [0.859, 0.0340, 0.0310, 0.0365, 2]
  ] : [
    [0.585, 0.0840, 0.0535, 0.0530, 2.3], [0.61, 0.0830, 0.0530, 0.0500, 2.3], [0.65, 0.0855, 0.0545, 0.0505, 2.35], [0.70, 0.0925, 0.0580, 0.0545, 2.45], [0.745, 0.0995, 0.0610, 0.0580, 2.5],
    [0.785, 0.1050, 0.0570, 0.0590, 2.4], [0.807, 0.1060, 0.0505, 0.0555, 2.25], [0.823, 0.0930, 0.0440, 0.0495, 2.1], [0.838, 0.0630, 0.0380, 0.0445, 2.05], [0.850, 0.0440, 0.0350, 0.0405, 2], [0.859, 0.0385, 0.0335, 0.0390, 2]
  ]);
  const untuck = tee || (!o.belt && !o.skirt && !long);
  const PV = curve([[0.468, 0.045, 0.034, 0.036, 2.2], [0.48, 0.076, 0.049, 0.057, 2.4], [0.505, 0.0925, 0.0560, 0.0680, 2.45], [0.54, 0.0960, 0.0575, 0.0690, 2.4], [0.575, f ? 0.0890 : 0.0905, 0.0555, 0.0610, 2.3], [0.605, f ? 0.077 : 0.0855, 0.0530, 0.0535, 2.25]]);
  const pelvis = (y, off = 0) => { const q = PV(y), k = f ? 1.03 : 1, g = fat(y); return [y, q[1] * bw * k + off + g * 0.012, q[2] * bd + off + g * 0.036, q[3] * bd * (f ? 1.04 : 1) + off, q[4]]; };
  const trunk = (y, off = 0) => {
    const q = TR(y), g = fat(y), k = ss(0.86, 0.80, y), s = lerp(1, bw, k), d = lerp(1, bd, k), loose = 0.0035 + (untuck ? 0.004 * ss(0.7, 0.56, y) : 0);
    const flare = y < 0.585 ? (0.585 - y) * (f ? 0.28 : 0.2) : 0;
    const r = [y, q[1] * s + g * 0.012 + loose + flare + off, q[2] * d + g * 0.036 + bust * gauss(y, 0.748, 0.03) + loose + flare + off, q[3] * d + g * 0.006 + loose + flare + off, q[4]];
    if (untuck && y < 0.63) { const p = pelvis(y); for (const c of [1, 2, 3]) r[c] = Math.max(r[c], p[c] + 0.004 + off); } // over the trousers
    return r;
  };
  const vneck = !tee && !o.collar && !o.hood && !o.suit && !o.sash;
  const neckTilt = (th, y) => ((tee ? -0.009 : -0.006) - (tee ? 0.010 : 0.006) * Math.cos(th) - (vneck ? 0.034 * Math.max(0, 1 - Math.abs(th) / 0.42) : 0)) * ss(0.79, 0.859, y); // the neckline is lower in front
  const hem = untuck ? 0.525 : 0.588;
  const ys = hi ? [hem, ...(untuck ? [0.556, 0.588] : []), 0.603, 0.618, 0.645, 0.675, 0.705, 0.735, 0.76, 0.785, 0.803, 0.817, 0.828, 0.838, 0.848, 0.859] : [hem, 0.61, 0.66, 0.72, 0.775, 0.807, 0.828, 0.846, 0.859];
  const tTile = cloth || (tee || o.suit || f && !(o.shirtStyle === 'short' && !adult) && !polo ? TILE.tee : polo ? TILE.polo : TILE.shirt);
  M.loft([...ys], (y, i) => { const q = trunk(y); return i === 0 ? [y, q[1] - (untuck ? 0 : 0.004), q[2] - (untuck ? 0 : 0.004), q[3] - (untuck ? 0 : 0.004), q[4]] : q; }, C(22, 11), { tile: tTile, color: shirt, weight: waistW, tilt: neckTilt, v0: 0.6, v1: 0.859 });
  M.loft([0.79, 0.82, 0.84, 0.856], (y) => trunk(y, -0.0035), C(16, 8), { tile: TILE.skin, color: o.skin, weight: 'spine', capHi: true, tilt: (th, y) => (-0.008 - 0.010 * Math.cos(th)) * ss(0.79, 0.859, y) }); // the skin under the open neck
  if (untuck) M.loft([hem, hem], (y, i) => { const q = trunk(y, i ? -0.02 : 0); return q; }, C(22, 11), { color: dim(shirt, 0.55), weight: 'hips' });

  // where the cloth is, for everything printed, sewn or hung on it
  const surfZ = (x, y, back) => { const q = trunk(y), t = Math.min(0.995, Math.abs(x) / q[1]), z = Math.pow(1 - Math.pow(t, q[4]), 1 / q[4]); return back ? -q[3] * z : q[2] * z; };
  const patch = (color, cx, cy, w, h, { rz = 0, back = false, off = 0.0016, nx = 1, ny = 1, taper = 1, tile = TILE.plain } = {}) => {
    const c = Math.cos(rz), s = Math.sin(rz), sg = back ? -1 : 1;
    M.grid(ny + 1, nx + 1, (i, j) => { const v = i / ny - 0.5, u = (j / nx - 0.5) * lerp(taper, 1, i / ny), x = cx + u * w * c - v * h * s, y = cy + u * w * s + v * h * c, p = [x, y, surfZ(x, y, back) + sg * off]; return p; },
      { out: [0, 0, sg], color, weight: waistW, tile, uv: (i, j) => [j / nx, i / ny] });
  };
  const disc = (color, cx, cy, r, { back = false, off = 0.0016, n = 10 } = {}) => { const sg = back ? -1 : 1; const m = r > 0.03 ? 4 : 1; M.grid(m + 1, n + 1, (i, j) => { const t = j / n * Math.PI * 2, x = cx + Math.sin(t) * r * i / m, y = cy + Math.cos(t) * r * i / m; return [x, y, surfZ(x, y, back) + sg * off]; }, { out: [0, 0, sg], color, weight: waistW }); };

  // --- hips and what covers them
  if (o.belt && !o.skirt && !untuck) {
    M.loft([0.590, 0.592, 0.608, 0.610], (y, i) => { const a = pelvis(y), b = trunk(y), e = i === 0 || i === 3 ? 0.0005 : 0.003; return [y, Math.max(a[1], b[1]) + e, Math.max(a[2], b[2]) + e, Math.max(a[3], b[3]) + e, 2.3]; }, C(20, 10), { color: o.belt, weight: waistW });
    patch('#c9b26a', 0, 0.6, 0.026, 0.017, { off: 0.005 });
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
      const pr = scale(trouser, fit * thin);
      half(hi ? [0.605, 0.585, 0.56, 0.535, 0.515, 0.495, 0.478, 0.46, 0.42, 0.37, 0.33, 0.31, 0.295, 0.28, 0.265, 0.245, 0.2, 0.15, 0.1, 0.065, 0.04] : [0.605, 0.55, 0.51, 0.475, 0.42, 0.325, 0.285, 0.245, 0.14, 0.04], pr, o.tiger ? TILE.tiger : cloth || TILE.trouser, 0.04);
      M.loft([0.04, 0.05], (y, i) => { const q = pr(0.04); return i ? [y, 0.012, 0.014, 0.014, 2] : q; }, C(14, 7), { cx, color: dim(o.pants, 0.4), weight: 'shin' + L });
    } else {
      const pr = scale(bare, thin * Math.sqrt(W) * (shorts ? slim * 1.04 : 1)), topY = shorts ? 0.47 : 0.36;
      M.loft(hi ? [topY, 0.42, 0.37, 0.335, 0.312, 0.295, 0.28, 0.265, 0.248, 0.22, 0.19, 0.155, 0.12, 0.08, 0.04].filter((y) => y <= topY) : [topY, 0.33, 0.285, 0.245, 0.19, 0.11, 0.04], pr, C(12, 7), { cx, tile: TILE.skin, color: o.skin, weight: leg, v0: 0.04, v1: 0.53 });
      if (shorts) {
        const sw = scale(curve([[0.355, 0.0510, 0.0530, 0.0560, 2.3], [0.44, 0.0485, 0.0505, 0.0550, 2.3], [0.505, 0.0480, 0.0520, 0.0590, 2.3], [0.535, 0.0480, 0.0540, 0.0620, 2.3]]), Math.pow(W, 0.9) * thin);
        half(hi ? [0.605, 0.585, 0.56, 0.535, 0.515, 0.495, 0.478, 0.46, 0.42, 0.385, 0.355] : [0.605, 0.55, 0.51, 0.475, 0.42, 0.355], sw, cloth || TILE.trouser, 0.34);
        M.loft([0.355, 0.365], (y, i) => { const q = sw(0.355); return i ? [y, 0.030, 0.030, 0.030, 2] : q; }, C(14, 7), { cx, color: dim(o.pants, 0.4), weight: 'thigh' + L });
      } else M.loft(hi ? [0.545, 0.5, 0.42, 0.35, 0.31] : [0.54, 0.43, 0.31], scale(bare, 0.9), C(8, 6), { cx, color: dim(o.skirt, 0.6), weight: leg, capHi: true }); // under the skirt
      if (o.socks !== o.skin) {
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
    const wH = (o.long ? 0.098 : pleats ? 0.128 : 0.112) * bw, dH = (o.long ? 0.082 : pleats ? 0.098 : 0.08) * bd, knee = J.knee;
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
    M.loft([topY - 0.018, topY - 0.016, topY + 0.004, topY + 0.006], (y, i) => { const a = pr(Math.min(y, topY)), b = trunk(y), e = i === 0 || i === 3 ? 0 : 0.0025; return [y, Math.max(a[1], b[1]) + e, Math.max(a[2], b[2]) + e, Math.max(a[3], b[3]) + e, 2.2]; }, C(20, 10), { color: dim(o.skirt, 0.85), weight: waistW });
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
    M.loft(sys, sleeve, C(12, 7), { cx, tile: cloth || TILE.sleeve, color: shirt, weight: arm, capHi: true });
    M.loft([end, end + 0.008], (y, i) => { const q = sleeve(end); return i ? skinArm(y) : q; }, C(12, 7), { cx, color: dim(shirt, 0.5), weight: arm });
    if (o.collar && !long) M.loft([end - 0.0005, end + 0.001, end + 0.012, end + 0.0135], (y, i) => { const q = sleeve(Math.max(end, y)), e = i % 3 ? 0.0018 : 0; return [y, q[1] + e, q[2] + e, q[3] + e, 2.1]; }, C(12, 7), { cx, color: o.collar, weight: arm });
    M.loft(long ? [0.52, 0.505, 0.488] : hi ? [0.77, 0.735, 0.705, 0.68, 0.662, 0.65, 0.638, 0.625, 0.61, 0.59, 0.56, 0.53, 0.505, 0.488] : [0.74, 0.69, 0.655, 0.625, 0.58, 0.488], skinArm, C(10, 6), { cx, tile: TILE.skin, color: o.skin, weight: arm, v0: 0.49, v1: 0.78 });
    // hand: palm towards the thigh, the fingers lightly curled
    const hc = o.glove || o.skin, big = (o.glove ? 1.35 : 1) * (f ? 0.9 : 1), fw = 'fore' + L, s = side, curl = (p) => { const k = ss(0.449, 0.438, p[1]); return [fw, 1 - k, 'fist' + L, k]; };
    const palm = curve([[0.440, 0.0085, 0.0215, 0.0205, 2.6], [0.455, 0.0100, 0.0225, 0.0210, 2.6], [0.475, 0.0115, 0.0205, 0.0185, 2.4], [0.494, 0.0120, 0.0160, 0.0160, 2.1]]);
    M.loft([0.494, 0.475, 0.455, 0.440], scale(palm, big), C(10, 6), { cx, tile: TILE.skin, color: hc, weight: fw, capLo: true, v0: 0, v1: 1 });
    const finger = (z, len, r) => { const y = 0.444; M.tube([[cx, y + 0.006, z, r], [cx - s * 0.0015, y - len * 0.42, z * 1.03, r * 0.98], [cx - s * 0.007, y - len * 0.78, z * 1.0, r * 0.88], [cx - s * 0.0135, y - len, z * 0.97, r * 0.6]], C(5, 4), { tile: TILE.skin, color: hc, weight: curl }); };
    if (hi) [[-0.0160, 0.031], [-0.0055, 0.038], [0.0055, 0.041], [0.0162, 0.037]].forEach(([z, l]) => finger(z * big, l * big, 0.0056 * big));
    else M.tube([[cx, 0.446, 0, 0.0115], [cx - s * 0.002, 0.425, 0, 0.0115], [cx - s * 0.012, 0.405, 0, 0.008]], 5, { tile: TILE.skin, color: hc, weight: curl, flat: 1.7 });
    M.tube([[cx - s * 0.002, 0.478, 0.0135 * big, 0.0075 * big], [cx - s * 0.006, 0.462, 0.0245 * big, 0.0066 * big], [cx - s * 0.009, 0.446, 0.0285 * big, 0.0052 * big]], C(5, 3), { tile: TILE.skin, color: hc, weight: fw });
    if (o.stick && s < 0) M.tube([[cx - s * 0.008, 0.434, -0.05, 0.0062], [cx - s * 0.008, 0.434, 0.35, 0.005]], 6, { color: '#a9783f', weight: fw });
  }

  // --- collar, and what is worn on the chest
  const top = 0.859;
  if (!tee && !o.hood) {
    const gap = o.suit ? 0.62 : 0.3, c = o.collar || (o.suit ? '#f7f7f4' : shirt), n = C(18, 9);
    M.grid(4, n + 1, (i, j) => {
      const th = gap + (2 * Math.PI - 2 * gap) * (j / n), e = Math.pow(Math.abs(j / n * 2 - 1), 5), r = [0.0320, 0.0335, 0.0375, 0.0485 + 0.004 * e][i], y = [top - 0.012, top - 0.002, top - 0.003, top - 0.0165 - e * 0.012][i], back = Math.cos(th) < 0;
      return [Math.sin(th) * r * (i === 3 ? 1.08 : 1) * lerp(1, bw, 0.5), y - 0.013 * Math.cos(th), Math.cos(th) * r * (back ? 1.08 : 1.0) + (i === 3 ? 0.003 * e : 0) - 0.002];
    }, { tile: TILE.plain, color: (i) => (i < 1 ? dim(c, 0.6) : c), weight: 'spine' });
  }
  if (soil) { // days of dust and mud on the clothes
    const mud = [mix(shirt, '#7a5426', 0.72), mix(shirt, '#93682f', 0.6), mix(shirt, '#5e3f1c', 0.8)];
    [[-0.045, 0.7, 0.024], [0.03, 0.655, 0.03], [0.058, 0.725, 0.015], [-0.02, 0.775, 0.013], [-0.062, 0.65, 0.017], [0.012, 0.7, 0.011]].slice(0, C(6, 4)).forEach(([x, y, r], i) => { for (const back of [false, true]) { disc(mud[i % 3], back ? -x * 0.9 : x, y + (back ? 0.02 : 0), r, { back, n: C(11, 6), off: 0.0012 + i * 0.0002 }); disc(mud[(i + 1) % 3], (back ? -x : x) + r * 0.6, y - r * 0.5, r * 0.6, { back, n: C(6, 4), off: 0.0016 + i * 0.0002 }); } });
  }
  if (o.jacket) { // a padded winter jacket: seams all round, a zip, a knitted hem, a high collar
    const J2 = o.jacket;
    for (const y of [0.645, 0.7, 0.755]) M.loft([y - 0.002, y, y + 0.002], (v, i) => { const q = trunk(v, i === 1 ? 0.0035 : 0.0052); return q; }, C(22, 11), { color: dim(J2, 0.62), weight: waistW });
    patch(dim(J2, 0.5), 0, 0.705, 0.0075, 0.215, { ny: 8, off: 0.0062 }); patch('#d8dce0', 0, 0.802, 0.004, 0.018, { off: 0.0075 });
    for (const s of [1, -1]) patch(dim(J2, 0.55), s * 0.052, 0.655, 0.034, 0.004, { rz: s * 0.5, nx: 2, off: 0.0064 });
    M.loft([0.834, 0.84, 0.872, 0.878], (y, i) => { const k = i === 0 || i === 3 ? 0.001 : 0.006; return [y, 0.041 * lerp(1, bw, 0.5) + k, 0.0415 + k, 0.0455 + k, 2]; }, C(18, 9), { color: dim(J2, 0.8), weight: 'spine', tilt: (th) => -0.007 * Math.cos(th) });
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
  if ((o.shirtStyle === 'short' || polo) && !o.print && !(f && adult && o.skirt)) {
    if (o.crest) { disc('#eef1f4', 0.05, 0.752, 0.0185, { n: C(14, 7) }); disc('#5d7486', 0.05, 0.752, 0.0145, { n: C(14, 7), off: 0.0024 }); disc('#dfe6ea', 0.05, 0.752, 0.0075, { n: C(10, 5), off: 0.0032 }); }
    else {
      // initials on the right breast, a name above the left pocket: rows of small stitches
      for (let k = 0; k < C(4, 1); k++) patch(emb, -0.05 + (hi ? (k - 1.5) * 0.0105 : 0), chest + 0.006, hi ? 0.0068 : 0.03, 0.0095);
      for (let k = 0; k < C(7, 1); k++) patch(emb, 0.05 + (hi ? (k - 3) * 0.006 : 0), chest + 0.016, hi ? 0.0035 : 0.034, 0.0055);
    }
  }
  if (tee && emb !== shirt && !o.race && !o.emblem) { patch(emb, 0, 0.745, 0.075, 0.034, { nx: 4, ny: 2 }); patch(shirt, 0, 0.745, 0.063, 0.006, { nx: 3, off: 0.0024 }); patch(emb, 0, 0.717, 0.05, 0.008, { nx: 3 }); }
  if (o.tie) { // the girls' ribbon under the collar
    if (f) bow(M, o.tie, 0, 0.826, surfZ(0, 0.826) + 0.006, 1, 'spine', 0.026);
    else patch(o.tie, 0, 0.765, 0.022, 0.15, { taper: 1.5, ny: 4, off: 0.003 });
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
  if (o.emblem === 'bull') {
    const y = 0.732, k = '#141414';
    patch(k, 0, y - 0.008, 0.044, 0.05, { taper: 0.5, nx: 2, ny: 2 }); patch(k, 0, y - 0.036, 0.026, 0.02, { taper: 0.8 });
    for (const s of [1, -1]) { patch(k, s * 0.031, y + 0.008, 0.022, 0.01, { rz: s * -0.25 }); patch('#f4e9c8', s * 0.034, y + 0.026, 0.03, 0.008, { rz: s * 0.55 }); patch('#f4e9c8', s * 0.047, y + 0.043, 0.007, 0.02, { rz: s * 0.15 }); disc('#ffffff', s * 0.0105, y, 0.0036, { n: 6, off: 0.0026 }); }
    patch('#f4e9c8', 0, y - 0.064, 0.105, 0.01, { nx: 4 });
  }
  if (o.amulet || o.whistle) {
    const c = o.amulet ? '#d9b23a' : '#1a1a1a';
    for (const s of [1, -1]) patch(c, s * 0.0195, 0.802, 0.0042, 0.092, { rz: s * -0.42, ny: 3, off: 0.003 });
    if (o.amulet) { disc('#d9b23a', 0, 0.752, 0.0145, { n: C(10, 6), off: 0.0045 }); disc('#6b4a24', 0, 0.752, 0.009, { n: C(8, 5), off: 0.0056 }); } else M.box('#ffd21f', 0.022, 0.013, 0.013, 0, 0.754, surfZ(0, 0.754) + 0.007, 'spine');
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
  const HC = J.headC, { at } = buildHead(M, o, hi, HC);
  buildHair(M, o, hi, HC, at);
  const arc = (y0, y1, a, off, color, n = C(12, 6), rows = C(5, 3)) => M.grid(rows, n + 1, (i, j) => at((j / n * 2 - 1) * a, lerp(y0, y1, i / (rows - 1)), off * (i === 0 || i === rows - 1 ? 0.55 : 1)), { out: [0, 0, 1], color, weight: 'head', tile: TILE.tee, uv: (i, j) => [0.4 + 0.2 * j / n, 0.4 + 0.1 * i] });
  // spots, and smudges of dirt
  if (o.spots && hi) for (const [th, y, r] of [[0.62, -0.012, 1], [0.78, -0.024, 0.8], [0.5, -0.027, 0.7], [-0.6, -0.016, 1], [-0.74, -0.005, 0.7], [-0.55, -0.03, 0.8], [0.22, 0.031, 0.8], [-0.12, 0.035, 0.7], [0.12, -0.052, 0.8], [0.92, -0.01, 0.7]]) { const p = at(th, y, 0.0002), k = 0.0044 * r; M.ball(mix(o.skin, '#b03a34', 0.55), k, k, k, p[0], p[1], p[2], 'head', 6); }
  if (soil) for (const [th, y, w, h] of [[0.72, -0.018, 0.2, 0.008], [-0.66, 0.0, 0.13, 0.011], [-0.25, 0.034, 0.22, 0.006]]) M.grid(3, 6, (i, j) => at(th + (j / 5 * 2 - 1) * w, y + (i - 1) * h * Math.sqrt(Math.max(0.05, 1 - (j / 5 * 2 - 1) ** 2)), 0.0007), { out: [Math.sin(th), 0, Math.cos(th)], color: mix(o.skin, '#4a2f14', 0.4), weight: 'head', tile: TILE.plain });
  if (o.shades) { // dark glasses
    const z = HZ + 0.0515;
    for (const s of [1, -1]) { M.grid(4, 7, (i, j) => { const u = (j / 6 * 2 - 1), v = (i / 3 * 2 - 1), k = 1 - 0.12 * v * v; return [s * 0.0187 + u * 0.0158 * k, HC + 0.003 + v * 0.0115 * (1 - 0.18 * u * u), z + 0.001 - Math.abs(s * 0.0187 + u * 0.0158) * 0.12]; }, { out: [0, 0, 1], color: '#0d0e11', weight: 'head' }); M.box('#c9a24a', 0.0022, 0.004, 0.056, s * 0.0425, HC + 0.006, HZ + 0.0205, 'head', { ry: s * 0.05 }); }
    M.box('#c9a24a', 0.010, 0.003, 0.003, 0, HC + 0.006, z, 'head');
  }
  if (o.glasses) {
    const y = 0.003, z = HZ + 0.0515;
    for (const s of [1, -1]) {
      const cx = s * 0.0187, n = C(14, 8);
      M.grid(2, n + 1, (i, j) => { const t = j / n * 6.2832, k = i ? 1 : 0.84, [u, v] = section([0, 0.0145 * k, 0.0108 * k, 0.0108 * k, 3.2], t); return [cx + u, HC + y + v, z - Math.abs(cx + u) * 0.1]; }, { out: [0, 0, 1], color: '#15161a', weight: 'head' });
      M.box('#15161a', 0.0022, 0.004, 0.056, s * 0.0425, HC + y + 0.003, HZ + 0.0205, 'head', { ry: s * 0.05 });
      M.box('#15161a', 0.011, 0.004, 0.0025, s * 0.0375, HC + y + 0.003, z - 0.004, 'head', { ry: s * 0.25 });
    }
    M.box('#15161a', 0.010, 0.0022, 0.0022, 0, HC + y + 0.003, z, 'head');
  }
  if (o.mask) {
    arc(-0.0625, -0.0085, 1.12, 0.0035, o.mask); arc(-0.033, -0.031, 1.0, 0.0044, dim(o.mask, 0.85), C(10, 5), 2);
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
  if (o.beret) {
    M.grid(C(7, 5), C(19, 11), (i, j) => { const n = C(6, 4), c = C(18, 10), t = j / c * Math.PI * 2, k = i / n, r = Math.cos(k * Math.PI / 2), sag = Math.sin(t) < 0 ? 1.28 : 0.98; return [Math.sin(t) * (0.049 + 0.013 * Math.sin(k * 3)) * r * sag, HC + 0.031 + 0.047 * Math.sin(k * Math.PI / 2) - (Math.sin(t) < 0 ? -Math.sin(t) * 0.02 * Math.sin(k * 2.6) : 0), Math.cos(t) * (0.058 + 0.008 * Math.sin(k * 3)) * r + HZ - 0.004]; }, { wrap: true, color: o.beret, weight: 'head', tile: TILE.tee, uv: () => [0.5, 0.5] });
    M.loft([HC + 0.024, HC + 0.034], () => [0, 0.0505, 0.0525, 0.0635, 2.2, HZ], C(18, 10), { color: dim(o.beret, 0.55), weight: 'head' });
    M.box('#e0b84a', 0.015, 0.016, 0.004, 0.022, HC + 0.045, HZ + 0.0515, 'head', { rx: -0.25, ry: 0.35 });
  }
  if (o.cap) {
    dome((a) => 0.026 - 0.006 * ss(1, 2, a), (a, s) => lerp(0.0085, 0.0145, s), o.cap);
    M.grid(4, 11, (i, j) => { const t = (j / 10 * 2 - 1) * 0.95, p = at(t, 0.0285, 0.0085), k = Math.min(i, 2) / 2, reach = 0.05 * Math.pow(Math.cos(t * 1.35), 0.7); return [p[0] * (1 + 0.05 * k), p[1] - 0.006 * k - 0.05 * k * Math.abs(p[0]) - (i === 3 ? 0.004 : 0), p[2] + (reach || 0) * (i === 3 ? 0 : k)]; }, { out: [0, 1, 0.2], color: dim(o.cap, 0.85), weight: 'head' });
  }
  return M.done();
}
export const shoulderX = (o) => (o.female ? 0.0905 : 0.1040) * Math.pow(o.build, 0.95);
