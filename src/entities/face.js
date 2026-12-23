// Faces. Six kinds, each with a skull of its own (jaw, chin, cheeks, nose, eye
// sockets: SHAPE) and features of its own (eyes, brows, mouth: PAINT), for boys and
// girls, men and women. What tells people apart from a few steps away is the outline,
// the size of the eyes, the brows and the hair, so that is where the kinds differ most.
import * as THREE from 'three';
import { clamp } from '../core/util.js';

export const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const gauss = (x, m, s) => Math.exp(-((x - m) / s) * ((x - m) / s));
export const mix = (a, b, t) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();

export const SKIN = { light: '#e8b98f', tan: '#c99572', brown: '#b07a55', dark: '#8a5a3c' };
export const FAIR = '#f0c6a8'; // (ลูกครึ่ง; not among the player's choices)
const SKINS = { ...SKIN, fair: FAIR };

// tee ตี๋/หมวย · farang ฝรั่ง · plain หน้าโหล · er หน้าเอ๋อ · khom คมเข้ม/สวยคม · waan หน้าหวาน/น่ารัก
export const FACE_NAMES = { plain: 'หน้าโหล', tee: 'ตี๋', farang: 'ฝรั่ง', er: 'เอ๋อ', khom: 'คมเข้ม', waan: 'หวาน' };

// ---------------------------------------------------------------- skull ---
// widths are factors; long: metres (of a body 1 m tall) the chin goes down (-) or up (+);
// rise: how early the nose leaves the face between the eyes (small: a high bridge)
const EVEN = { jaw: 1, chin: 1, cheek: 1, temple: 1, long: 0, nup: 0, nose: 1, noseW: 1, rise: 1, tip: 0, socket: 1, brow: 1, bone: 1, lips: 1, chinZ: 1, ears: 1 };
// (girls are not boys with long hair: a small soft jaw, a short lower face with full cheeks, a
// little nose without a hard ridge; nup lifts the tip of the nose)
const SHAPE = {
  plain: { m: { jaw: 0.975, chin: 0.93, long: 0.0012 }, f: { jaw: 0.95, chin: 0.87, cheek: 1.015, long: 0.0078, nup: 0.0018, nose: 0.6, noseW: 0.86, rise: 1.25, tip: 0.0004, socket: 0.6, brow: 0, chinZ: 0.55 } },
  tee: { m: { jaw: 0.94, chin: 0.85, cheek: 1.015, long: 0.0018, nose: 0.86, noseW: 0.98, rise: 1.45, socket: 0.5, brow: 0.5 }, f: { jaw: 0.94, chin: 0.82, cheek: 1.04, long: 0.0098, nup: 0.0026, nose: 0.46, noseW: 0.86, rise: 1.9, tip: 0.0008, socket: 0.35, brow: 0, bone: 0.7, chinZ: 0.45 } },
  farang: { m: { jaw: 0.96, chin: 0.92, cheek: 0.965, temple: 0.985, long: -0.0012, nose: 1.34, noseW: 0.84, rise: 0.55, socket: 1.6, brow: 1.8, bone: 1.3, chinZ: 1.4 }, f: { jaw: 0.925, chin: 0.82, cheek: 1.0, long: 0.0068, nup: 0.0016, nose: 0.82, noseW: 0.72, rise: 0.8, tip: 0.0004, socket: 0.95, brow: 0.15, lips: 1.1, chinZ: 0.7 } },
  er: { m: { jaw: 0.95, chin: 0.84, cheek: 1.045, long: 0.003, nose: 0.84, noseW: 1.15, rise: 1.3, tip: 0.001, socket: 0.7, brow: 0.3, ears: 1.3, chinZ: 0.5 }, f: { jaw: 0.965, chin: 0.86, cheek: 1.055, long: 0.0098, nup: 0.0026, nose: 0.48, noseW: 0.92, rise: 1.7, tip: 0.0009, socket: 0.4, brow: 0, bone: 0.7, ears: 1.1, chinZ: 0.35 } },
  khom: { m: { jaw: 0.975, chin: 0.94, cheek: 0.98, long: -0.0006, nose: 1.17, noseW: 0.96, rise: 0.7, socket: 1.45, brow: 1.8, bone: 1.9, lips: 1.25, chinZ: 1.5 }, f: { jaw: 0.925, chin: 0.81, cheek: 1.005, long: 0.0068, nup: 0.0014, nose: 0.74, noseW: 0.8, rise: 0.9, tip: 0.0004, socket: 0.85, brow: 0.1, bone: 1.3, lips: 1.35, chinZ: 0.75 } },
  waan: { m: { jaw: 0.93, chin: 0.84, cheek: 1.02, long: 0.0024, nose: 0.86, noseW: 0.86, rise: 0.95, socket: 0.75, brow: 0.3, lips: 1.1, chinZ: 0.8 }, f: { jaw: 0.935, chin: 0.8, cheek: 1.045, long: 0.0098, nup: 0.0026, nose: 0.48, noseW: 0.78, rise: 1.4, tip: 0.0009, socket: 0.45, brow: 0, bone: 0.8, lips: 1.1, chinZ: 0.45 } }
};
// a round face for a round body, and nobody's quite like the next one's
export function faceShape(o) {
  const s = { ...EVEN, ...SHAPE[faceOf(o)][o.female ? 'f' : 'm'] }, k = Math.round(o.height * 1000) * 7 + (o.look || 0) * 131;
  const j = (n) => { const q = Math.sin((k + n * 17) * 12.9898) * 43758.5453; return (q - Math.floor(q)) * 2 - 1; };
  s.jaw *= 1 + 0.025 * j(1); s.chin *= 1 + 0.04 * j(2); s.cheek *= 1 + 0.012 * j(3); s.nose *= 1 + 0.07 * j(4); s.noseW *= 1 + 0.06 * j(5); s.long += 0.001 * j(6);
  const fat = clamp(Math.max((o.build - 1.04) / 0.26, (o.belly || 0) * 0.8), 0, 1), thin = clamp((0.94 - o.build) / 0.12, 0, 1);
  s.wide = 1 + 0.055 * fat - 0.035 * thin; s.jaw *= 1 + 0.075 * fat - 0.02 * thin; s.chin *= 1 + 0.12 * fat; s.cheek *= 1 + 0.02 * fat - 0.012 * thin; s.fat = fat;
  return s;
}
// the lower face, mouth and all, moves with the chin: a height on the plain skull -> on this one
export const chinTo = (y, long, nup = 0) => y + long * ss(-0.004, -0.058, y) + nup * gauss(y, -0.021, 0.012);
export const faceOf = (o) => (SHAPE[o.face] ? o.face : 'plain');

// ---------------------------------------------------------------- tiles ---
// Every kind with the skins it comes in; grown-ups have lines the young have not.
const COMES = { plain: ['light', 'tan', 'brown', 'dark'], tee: ['light', 'tan'], farang: ['fair'], er: ['light', 'tan', 'brown'], khom: ['tan', 'brown', 'dark'], waan: ['light', 'tan', 'brown'] };
const BOYS = { ...COMES, tee: COMES.plain, er: COMES.plain, khom: COMES.plain, waan: COMES.plain }; // (the player may take any skin with any face)
const GROWN = { plain: COMES.plain, tee: COMES.tee, khom: COMES.khom, waan: ['light', 'tan'] };
export const FACES = [];
for (const [adult, list] of [[false, COMES], [true, GROWN]]) for (const girl of [false, true]) for (const type in list) for (const skin of (list === COMES && !girl ? BOYS : list)[type]) FACES.push({ type, girl, adult, skin: SKINS[skin] });
const IDX = new Map(FACES.map((f, i) => [[f.type, f.girl, f.adult, f.skin].join(), i]));
export function faceIndex(o) {
  const key = (type, skin) => IDX.get([type, !!o.female, !!o.adult, skin].join());
  return key(faceOf(o), o.skin) ?? key('plain', o.skin) ?? key('plain', SKIN.tan);
}

// ---------------------------------------------------------------- paint ---
// lengths in metres of a body 1 m tall, from the middle of the head; eye: up/lo = how
// far the lids open; fold = the second lid; tilt = the outer corner above the inner one
const M0 = {
  ex: 0.0186, ey: 0.0025, ew: 0.0095, up: 0.0036, lo: 0.0025, tilt: 0.0006, iris: 0.0041, ink: ['#24120a', '#54301a'], lid: 2.4, lash: 0, fold: 0.5, foldH: 0.0021, glint: 1,
  by: 0.0142, bw: 0.0023, b0: -0.0094, bl: 0.0212, arch: 0.0026, drop: 0.0024, brow: '#17100d', ba: 0.72,
  side: 0.26, ridge: 0.42, nostril: 0.72, my: -0.0345, mw: 0.0128, ul: 0.0031, ll: 0.0047, smile: 0.0004, open: 0, lip: '#8a3f38', la: 0.42, blush: 0, bc: '#d9544f', bone: 0.42, bag: 0
};
const F0 = {
  ...M0, ex: 0.0198, ey: 0.0004, ew: 0.0107, up: 0.0051, lo: 0.0033, tilt: 0.0009, iris: 0.0052, ink: ['#26130a', '#663c20'], lid: 3, lash: 1, fold: 0.6, foldH: 0.002, glint: 2, by: 0.0166, bw: 0.0011, b0: -0.0086, bl: 0.0198, arch: 0.0024, drop: 0.002, brow: '#37241b', ba: 0.5,
  side: 0.06, ridge: 0.34, nostril: 0.34, mw: 0.0096, ul: 0.0029, ll: 0.0044, smile: 0.001, lip: '#dc465c', la: 0.62, blush: 0.28, bc: '#f0707a', bone: 0.06, bag: 0.4
};
const PAINT = {
  plain: { m: {}, f: {} },
  tee: { // one lid, long and narrow, soft straight brows
    m: { ew: 0.0099, up: 0.003, lo: 0.0018, tilt: 0.0016, iris: 0.0043, lid: 2.9, fold: 0, by: 0.0141, bw: 0.0018, arch: 0.0008, drop: 0.0006, ba: 0.66, side: 0.16, ridge: 0.3, mw: 0.0118, lip: '#b8505a', la: 0.4, blush: 0.1, bone: 0.26 },
    f: { ew: 0.0108, up: 0.0044, lo: 0.0028, tilt: 0.0021, iris: 0.0053, lid: 3.2, fold: 0, by: 0.0162, bw: 0.0013, arch: 0.0009, drop: 0.0007, brow: '#46301f', ba: 0.46, side: 0.03, ridge: 0.3, nostril: 0.26, mw: 0.0088, ul: 0.0029, ll: 0.0043, smile: 0.0015, lip: '#ea4a66', la: 0.64, blush: 0.42, bc: '#f77285', bone: 0, bag: 0.9 }
  },
  farang: { // deep-set, pale eyes under low light brows
    m: { ew: 0.0091, up: 0.0032, lo: 0.0024, tilt: 0.0001, iris: 0.0041, ink: ['#28424f', '#6fa3b8'], fold: 0.9, foldH: 0.0017, by: 0.0122, bw: 0.0022, arch: 0.0016, drop: 0.0022, brow: '#6a4526', ba: 0.66, side: 0.36, ridge: 0.6, mw: 0.0134, ul: 0.0024, ll: 0.0041, lip: '#c0585a', la: 0.4, blush: 0.22, bc: '#e0705f', freckle: 26 },
    f: { ew: 0.0111, up: 0.0054, lo: 0.0034, tilt: 0.001, iris: 0.0055, ink: ['#2c4a3f', '#86b89c'], lash: 1.3, fold: 0.85, foldH: 0.0019, by: 0.0164, arch: 0.0034, drop: 0.0024, brow: '#8a6038', ba: 0.55, side: 0.12, ridge: 0.5, mw: 0.0102, ul: 0.0031, ll: 0.005, lip: '#dc4a60', blush: 0.36, bc: '#f07c78', bone: 0.12, freckle: 22 }
  },
  er: { // wide awake and miles away: round eyes with white all round, brows up, the mouth left a little open
    m: { ex: 0.0194, ew: 0.0088, up: 0.0046, lo: 0.0039, tilt: -0.0009, iris: 0.0041, lid: 2.4, fold: 0.35, foldH: 0.0022, by: 0.0192, bw: 0.0017, b0: -0.007, bl: 0.0155, arch: 0.0036, drop: 0.0014, ba: 0.62, side: 0.16, ridge: 0.34, mw: 0.0088, ul: 0.0024, ll: 0.0034, smile: -0.0002, open: 0.0036, lip: '#b0524c', la: 0.42, blush: 0.22, bone: 0.24 },
    f: { ex: 0.0203, ew: 0.0104, up: 0.0058, lo: 0.0047, tilt: -0.0009, iris: 0.0051, lid: 2.8, lash: 0.7, fold: 0.35, foldH: 0.0022, by: 0.0202, b0: -0.007, bl: 0.0155, arch: 0.0034, drop: 0.0014, ba: 0.44, side: 0.03, nostril: 0.28, mw: 0.0076, ul: 0.0027, ll: 0.0038, smile: 0.0004, open: 0.0021, lip: '#e6566a', la: 0.56, blush: 0.4, bone: 0 }
  },
  khom: { // strong brows, dark-rimmed almond eyes, a straight nose, full lips
    m: { ew: 0.0101, up: 0.0039, lo: 0.0024, tilt: 0.0014, iris: 0.0043, ink: ['#170b06', '#40220f'], lid: 3.4, fold: 0.9, foldH: 0.0018, by: 0.0131, bw: 0.0031, b0: -0.0104, bl: 0.0232, arch: 0.0034, drop: 0.0018, brow: '#0f0a08', ba: 0.86, side: 0.4, ridge: 0.55, mw: 0.0134, ul: 0.0034, ll: 0.0053, lip: '#86382f', la: 0.45, bone: 0.7 },
    f: { ew: 0.0114, up: 0.0052, lo: 0.0029, tilt: 0.0025, iris: 0.0052, ink: ['#1c0d06', '#70421e'], lid: 4, lash: 1.8, fold: 1, foldH: 0.0021, by: 0.0163, bw: 0.0015, b0: -0.0092, bl: 0.0222, arch: 0.0043, drop: 0.0022, brow: '#1c120d', ba: 0.66, side: 0.13, ridge: 0.55, nostril: 0.36, mw: 0.0108, ul: 0.0036, ll: 0.0057, smile: 0.0008, lip: '#c42a48', la: 0.7, blush: 0.2, bc: '#d8565a', bone: 0.24, bag: 0 }
  },
  waan: { // big shining eyes, light brows, a small smiling mouth
    m: { ew: 0.0101, up: 0.0045, lo: 0.0032, tilt: 0.0002, iris: 0.0049, ink: ['#2a150b', '#6b3f22'], lid: 3, fold: 0.6, foldH: 0.0019, glint: 2, by: 0.0153, bw: 0.0017, arch: 0.0018, drop: 0.0018, brow: '#231712', ba: 0.62, side: 0.16, ridge: 0.42, mw: 0.0112, ul: 0.003, ll: 0.0046, smile: 0.0014, lip: '#c4505a', la: 0.48, blush: 0.24, bc: '#e8606a', bone: 0.2, bag: 0.5 },
    f: { ew: 0.0114, up: 0.0061, lo: 0.004, tilt: 0.0004, iris: 0.0063, ink: ['#2e170c', '#85502c'], lid: 3.3, lash: 1.4, fold: 0.65, foldH: 0.0019, by: 0.0184, bw: 0.0011, b0: -0.0084, bl: 0.0186, arch: 0.002, drop: 0.0018, brow: '#4a3325', ba: 0.46, side: 0.03, nostril: 0.24, mw: 0.0088, ul: 0.0029, ll: 0.0043, smile: 0.0018, lip: '#ee4a68', la: 0.62, blush: 0.42, bc: '#f77285', bone: 0, bag: 0.9 }
  }
};

// The tile is a flat front view: x in +-FX, y in +-FY around the middle of the head.
export const FX = 0.05, FY = 0.07;
export function paintFace(g, T, { type, girl, adult, skin }, R) {
  const X = (x) => (x / FX * 0.5 + 0.5) * 0.95 * T + 0.025 * T, { long = 0, nup = 0 } = SHAPE[type][girl ? 'f' : 'm'], Y = (y) => (0.5 - chinTo(y, long, nup) / FY * 0.5) * 0.95 * T + 0.025 * T;
  const px = 0.95 * T / (2 * FX), py = 0.95 * T / (2 * FY);
  const P = { ...(girl ? F0 : M0), ...PAINT[type][girl ? 'f' : 'm'] };
  const dark = girl ? mix(skin, '#74281a', 0.56) : mix(skin, '#2a0f06', 0.62), ink = girl ? '#22100b' : '#140a07', q = girl ? 0.55 : 1, // (shade on a girl's face is warm and faint)
    light = mix(skin, '#ffe9d2', 0.5);
  g.fillStyle = skin; g.fillRect(0, 0, T, T);
  // a soft blot: stacked ellipses instead of a blur (not every phone has canvas filters)
  const blot = (x, y, rx, ry, col, a, n = 9) => { g.fillStyle = col; for (let k = n; k > 0; k--) { g.globalAlpha = a / n; g.beginPath(); g.ellipse(X(x), Y(y), rx * px * k / n * 1.25, ry * py * k / n * 1.25, 0, 0, 7); g.fill(); } g.globalAlpha = 1; };
  const dot = (x, y, rx, ry, col, a = 1, rot = 0) => { g.fillStyle = col; g.globalAlpha = a; g.beginPath(); g.ellipse(X(x), Y(y), rx * px, ry * py, rot, 0, 7); g.fill(); g.globalAlpha = 1; };
  const line = (pts, w, col, a = 1) => { g.strokeStyle = col; g.globalAlpha = a; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(X(pts[0][0]), Y(pts[0][1])); if (pts.length === 3) g.quadraticCurveTo(X(pts[1][0]), Y(pts[1][1]), X(pts[2][0]), Y(pts[2][1])); else for (const p of pts.slice(1)) g.lineTo(X(p[0]), Y(p[1])); g.stroke(); g.globalAlpha = 1; };
  // light from above: brow, cheekbones, nose; shade at the sides and under the jaw
  blot(0, 0.032, 0.03, 0.016, light, 0.3); blot(0, -0.05, 0.012, 0.007, light, 0.25);
  for (const s of [1, -1]) {
    blot(s * 0.025, -0.0095, 0.012, 0.008, light, 0.34);
    blot(s * 0.047, -0.01, 0.011, 0.055, dark, girl ? 0.26 : 0.42);
    blot(s * 0.032, -0.03, 0.01, 0.018, dark, 0.45 * P.bone); // under the cheekbone
    blot(s * 0.0125, 0.007, 0.007, 0.008, dark, 0.1 * q + 0.6 * P.side); // the inner corner of the eye
    blot(s * P.ex, P.ey + 0.007, 0.013, 0.005, girl ? mix(skin, '#c0503c', 0.5) : dark, P.fold ? 0.3 : 0.14);
    if (P.blush) blot(s * (girl ? 0.0258 : 0.0265), girl ? -0.0115 : -0.0135, girl ? 0.0112 : 0.0105, 0.0072, P.bc, P.blush);
  }
  blot(0, -0.068, 0.05, 0.008, dark, girl ? 0.3 : 0.55);
  // nose
  blot(0, -0.004, 0.0033, 0.016, light, P.ridge);
  blot(0, -0.0165, 0.0045, 0.0035, light, 0.3);
  for (const s of [1, -1]) {
    blot(s * 0.0072, -0.007, 0.0034, 0.013, dark, P.side);
    if (girl) { line([[s * 0.0068, -0.017], [s * 0.0082, -0.0195], [s * 0.0056, -0.0215]], 1.6, dark, 0.2 + 0.6 * P.side); dot(s * 0.0036, -0.0215, 0.0015, 0.0008, '#5a1f16', P.nostril, -s * 0.25); continue; }
    line([[s * 0.0076, -0.0148], [s * 0.0106, -0.0195], [s * 0.0064, -0.022]], 2, dark, 0.28 + 0.4 * P.side);
    dot(s * 0.0043, -0.0215, 0.002, 0.0011, '#2a0f08', P.nostril, -s * 0.25);
  }
  blot(0, -0.0245, 0.0075 * (girl ? 0.7 : 1), 0.0024 * (girl ? 0.8 : 1), dark, 0.34 * (girl ? 0.7 : 1));
  if (P.freckle) for (let k = 0; k < P.freckle; k++) { const s = k % 2 ? 1 : -1, x = s * (0.004 + R() * 0.026), y = -0.004 - R() * 0.013; dot(x, y, 0.0005 + R() * 0.0005, 0.0005 + R() * 0.0005, '#a8623a', 0.42); }
  // eyes
  const { ex, ey, ew, up, lo, tilt } = P;
  for (const s of [1, -1]) {
    // from the inner corner to the outer one, u = 0..1
    const cx = s * ex, at = (u, h, dy = 0) => { const v = 1 - u, b = 3 * v * v * u + 3 * v * u * u; return [cx + s * ew * (-(v * v * v) - 1.5 * v * v * u + 1.5 * v * u * u + u * u * u), ey - 0.0007 * v + tilt * u + h / 0.75 * b * (1 + 0.12 * (u - 0.4)) + dy]; };
    const run = (h, dy = 0, a = 0, b = 1, n = 16) => Array.from({ length: n + 1 }, (_, k) => at(a + (b - a) * k / n, h, dy));
    const lid = () => { g.beginPath(); [...run(up), ...run(-lo).reverse()].forEach((p, k) => (k ? g.lineTo(X(p[0]), Y(p[1])) : g.moveTo(X(p[0]), Y(p[1])))); g.closePath(); };
    g.fillStyle = girl ? '#faf6f3' : '#f3efe9'; lid(); g.fill();
    g.save(); lid(); g.clip();
    const ir = P.iris, iy = ey + (up - lo) * 0.42 + tilt * 0.5 + (type === 'er' ? 0.0002 : 0);
    dot(cx, iy, ir, ir, P.ink[0]); dot(cx, iy - ir * 0.22, ir * 0.76, ir * 0.72, P.ink[1]); if (girl) dot(cx, iy - ir * 0.5, ir * 0.55, ir * 0.36, mix(P.ink[1], '#ffe2c0', 0.35), 0.6); dot(cx, iy, ir * 0.46, ir * 0.46, '#070404');
    g.strokeStyle = '#120806'; g.globalAlpha = 0.7; g.lineWidth = 1.4; g.beginPath(); g.ellipse(X(cx), Y(iy), ir * px, ir * py, 0, 0, 7); g.stroke(); g.globalAlpha = 1;
    line(run(up, -0.0008), 4.5, '#1c0a05', 0.34); // shadow of the lid
    g.restore();
    dot(cx + ir * 0.36, iy + ir * 0.4, ir * 0.27, ir * 0.27, '#ffffff'); if (P.glint > 1) dot(cx - ir * 0.36, iy - ir * 0.42, ir * 0.17, ir * 0.17, '#ffffff', 0.85);
    // the upper lid: thin at the nose, heavier outwards
    const edge = run(up); for (let k = 0; k < 16; k++) line([edge[k], edge[k + 1]], P.lid * (girl ? 0.42 + 0.7 * k / 15 : 0.6 + 0.55 * k / 15), ink, 0.95);
    if (girl) { const [ox, oy] = at(1, up); line([at(0.93, up), [ox + s * 0.0012 * P.lash, oy + 0.0006 * P.lash + 0.0002]], P.lid * 0.7, ink, 0.95); for (let k = 0; k < Math.round(4 * P.lash); k++) { const u = 0.56 + 0.13 * k / Math.max(1, P.lash), [x, y] = at(Math.min(0.97, u), up); line([[x, y], [x + s * (0.0002 + 0.0009 * u), y + 0.0008], [x + s * (0.0004 + 0.0016 * u), y + 0.0018]], 1.2, ink, 0.7); } }
    line(run(-lo, 0, 0.12), 1.2, dark, girl ? 0.5 : 0.6);
    if (P.fold) line(run(up, P.foldH, 0.06, 0.97), 1.5, dark, 0.2 + 0.5 * P.fold);
    if (P.bag) { line(run(-lo, -0.0026, 0.2, 0.86), 2.6, light, 0.5 * P.bag); line(run(-lo, -0.0044, 0.24, 0.82), 1.4, dark, 0.22 * P.bag); }
    if (adult) line(run(-lo, -0.0042, 0, 0.8), 1.6, dark, girl ? 0.22 : 0.3);
    // eyebrow: short strokes that follow its arch, over a soft base
    const bp = (t) => [cx + s * (P.b0 + P.bl * t), P.by + Math.sin(t * 2.2) * P.arch - t * t * P.drop]; for (let k = 0; k < 12; k++) line([bp(k / 12 + 0.02), bp((k + 1) / 12)], P.bw * py * 1.5 * (1 - 0.055 * k), P.brow, P.ba * 0.34);
    for (let k = 0; k <= 26; k++) {
      const t = k / 26, bx = cx + s * (P.b0 + P.bl * t), yy = P.by + Math.sin(t * 2.2) * P.arch - t * t * P.drop, w = P.bw * (0.75 + 0.5 * Math.sin(t * 3)) * (1 - 0.45 * t);
      line([[bx, yy - w * 0.8], [bx + s * (0.0022 + R() * 0.0012), yy + w * 0.8]], girl ? 1.5 : 1.9, P.brow, P.ba * (k < 2 ? 0.6 : 1) * (girl ? 0.8 : 1));
    }
  }
  // mouth: an upper lip with its bow, a fuller lower one, the corners up or down
  const { my, mw, ul, ll, smile, open } = P, lip = mix(skin, P.lip, girl ? P.la * 0.86 : P.la), cy = my + smile * 2, mid = my - open * 0.35;
  if (open) { g.fillStyle = '#4a1512'; g.beginPath(); g.ellipse(X(0), Y(mid), mw * 0.72 * px, open * 0.75 * py, 0, 0, 7); g.fill(); g.fillStyle = '#f6f1ea'; g.fillRect(X(-mw * 0.3), Y(mid + open * 0.62), mw * 0.6 * px, open * 0.62 * py); if (!girl) line([[0, mid + open * 0.6], [0, mid + open * 0.02]], 1, '#b9a99a', 0.8); }
  const hi = mid + open * 0.5, lw = mid - open * 0.6;
  g.fillStyle = lip; g.globalAlpha = 0.92;
  g.beginPath(); g.moveTo(X(-mw), Y(cy)); g.quadraticCurveTo(X(-mw * 0.5), Y(hi + ul * 1.35), X(-mw * 0.2), Y(hi + ul)); g.quadraticCurveTo(X(0), Y(hi + ul * 0.62), X(mw * 0.2), Y(hi + ul)); g.quadraticCurveTo(X(mw * 0.5), Y(hi + ul * 1.35), X(mw), Y(cy)); g.quadraticCurveTo(X(0), Y(hi * 2 - cy), X(-mw), Y(cy)); g.fill();
  g.fillStyle = mix(lip, '#ffc9bc', 0.24);
  g.beginPath(); g.moveTo(X(-mw * 0.95), Y(cy)); g.quadraticCurveTo(X(0), Y(lw * 2 - cy), X(mw * 0.95), Y(cy)); g.bezierCurveTo(X(mw * 0.55), Y(lw - ll * 1.25), X(-mw * 0.55), Y(lw - ll * 1.25), X(-mw * 0.95), Y(cy)); g.fill(); g.globalAlpha = 1;
  if (girl) blot(0, mid - open * 0.1, mw * 0.52, 0.0021, P.lip, open ? 0 : 0.6, 6); // (the colour deepest in the middle)
  if (!open) line([[-mw, cy], [0, mid * 2 - cy - 0.0006], [mw, cy]], girl ? 1.5 : 1.9, mix(P.lip, girl ? '#4a0c18' : '#1a0504', girl ? 0.55 : 0.72), 0.85);
  for (const s of [1, -1]) blot(s * (mw + 0.0004), cy, 0.0018, 0.0016, dark, girl ? 0.24 : 0.4);
  blot(0, lw - ll * 0.42, mw * 0.42, 0.0011, '#fff4ec', girl ? 0.5 : 0.26);
  blot(0, lw - ll - 0.0034, girl ? 0.006 : 0.008, 0.002, dark, girl ? 0.24 : 0.34);
  if (adult) for (const s of [1, -1]) line([[s * 0.0118, -0.0195], [s * 0.0185, -0.028], [s * 0.0178, -0.037]], 2.2, dark, girl ? 0.2 : 0.38); // smile lines
  if (adult && !girl) { blot(0, -0.045, 0.026, 0.014, '#20242a', 0.2); for (const y of [0.028, 0.034]) line([[-0.018, y], [0, y + 0.002], [0.018, y]], 1.3, dark, 0.2); }
}
