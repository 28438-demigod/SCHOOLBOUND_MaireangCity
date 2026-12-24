// The face: one ordinary face for boys and men and one for girls and women, in every skin,
// young, grown up and past fifty. Everybody's skull differs a little (faceShape).
import * as THREE from 'three';
import { clamp } from '../core/util.js';

export const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const gauss = (x, m, s) => Math.exp(-((x - m) / s) * ((x - m) / s));
export const mix = (a, b, t) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();

export const PALE = '#f2d2b6', FAIR = '#d9a884'; // (a few pupils only; not offered to the player)
export const SKIN = { light: '#e8b98f', tan: '#c99572', brown: '#b07a55', dark: '#8a5a3c' };

// ---------------------------------------------------------------- skull ---
// widths are factors; long: metres (of a body 1 m tall) the chin goes down (-) or up (+);
// rise: how early the nose leaves the face between the eyes (small: a high bridge)
const EVEN = { jaw: 1, chin: 1, cheek: 1, temple: 1, long: 0, nup: 0, nose: 1, noseW: 1, rise: 1, tip: 0, socket: 1, brow: 1, bone: 1, lips: 1, chinZ: 1, ears: 1, jowl: 0 };
// (girls are not boys with long hair: a small soft jaw, a short lower face with full cheeks, a
// little nose without a hard ridge; nup lifts the tip of the nose)
const SHAPE = {
  m: { jaw: 0.975, chin: 0.93, long: 0.0012 },
  f: { jaw: 0.95, chin: 0.87, cheek: 1.015, long: 0.0078, nup: 0.0018, nose: 0.6, noseW: 0.86, rise: 1.25, tip: 0.0004, socket: 0.6, brow: 0, chinZ: 0.55 }
};
// Years: 0 a pupil, 1 grown up, 2 past fifty. The lower face grows longer and heavier, the
// nose broader, the brow and the bones show more. (The painted face moves with it: chinTo.)
export const yearsOf = (o) => (!o.adult ? 0 : (o.age || 40) >= 50 ? 2 : 1);
const lower = (girl, years) => { const { long = 0, nup = 0 } = SHAPE[girl ? 'f' : 'm']; return { long: long - (girl ? 0.0012 + 0.0019 * years : 0.0008 * years) * (years > 0), nup: nup * (1 - 0.35 * years) }; };
// a round face for a round body, and nobody's quite like the next one's
export function faceShape(o) {
  const s = { ...EVEN, ...SHAPE[o.female ? 'f' : 'm'] }, k = Math.round(o.height * 1000) * 7 + (o.look || 0) * 131;
  const j = (n) => { const q = Math.sin((k + n * 17) * 12.9898) * 43758.5453; return (q - Math.floor(q)) * 2 - 1; };
  s.jaw *= 1 + 0.025 * j(1); s.chin *= 1 + 0.04 * j(2); s.cheek *= 1 + 0.012 * j(3); s.nose *= (1 + 0.07 * j(4)) * (o.bridge || 1); if (o.bridge) s.rise /= o.bridge; s.noseW *= 1 + 0.06 * j(5); s.long += 0.001 * j(6);
  const fat = clamp(Math.max((o.build - 1.04) / 0.26, (o.belly || 0) * 0.8), 0, 1), thin = clamp((0.94 - o.build) / 0.12, 0, 1);
  const y = yearsOf(o), g = !!o.female;
  Object.assign(s, { long: s.long + lower(g, y).long - (SHAPE[g ? 'f' : 'm'].long || 0), nup: lower(g, y).nup });
  s.jaw *= 1 + (g ? 0.02 : 0.012) * y; s.chin *= 1 + (g ? 0.045 : 0.02) * y; s.cheek *= 1 - 0.008 * y; s.nose *= 1 + (g ? 0.16 : 0.05) * y; s.noseW *= 1 + 0.05 * y; s.socket += 0.22 * y; s.bone += (g ? 0.3 : 0.12) * y; s.lips *= 1 - 0.12 * y; s.chinZ += (g ? 0.15 : 0) * y;
  s.jowl = [0, g ? 0.03 : 0.012, g ? 0.055 : 0.045][y];
  s.wide = 1 + 0.055 * fat - 0.035 * thin; s.jaw *= 1 + 0.075 * fat - 0.02 * thin; s.chin *= 1 + 0.12 * fat; s.cheek *= 1 + 0.02 * fat - 0.012 * thin; s.fat = fat;
  return s;
}
// the lower face, mouth and all, moves with the chin: a height on the plain skull -> on this one
export const chinTo = (y, long, nup = 0) => y + long * ss(-0.004, -0.058, y) + nup * gauss(y, -0.021, 0.012);

// ---------------------------------------------------------------- tiles ---
// Everyone in every skin; grown-ups have lines the young have not.
export const FACES = [];
for (const years of [0, 1, 2]) for (const girl of [false, true]) for (const skin of Object.values(SKIN)) FACES.push({ girl, years, skin });
FACES.push({ girl: true, years: 0, skin: PALE }, { girl: true, years: 0, skin: FAIR }, { girl: false, years: 0, skin: PALE }, { girl: true, years: 0, skin: FAIR, eyes: 'round' }); // (round: big round eyes, for one pupil)
export function faceIndex(o) {
  const find = (skin) => FACES.findIndex((f) => f.girl === !!o.female && f.years === yearsOf(o) && f.skin === skin && f.eyes === o.eyes), i = find(o.skin);
  return i < 0 ? find(SKIN.tan) : i;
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

// The tile is a flat front view: x in +-FX, y in +-FY around the middle of the head.
export const FX = 0.05, FY = 0.07;
export function paintFace(g, T, { girl, years, skin, eyes }, R) {
  const X = (x) => (x / FX * 0.5 + 0.5) * 0.95 * T + 0.025 * T, { long, nup } = lower(girl, years), adult = years > 0, old = years > 1, Y = (y) => (0.5 - chinTo(y, long, nup) / FY * 0.5) * 0.95 * T + 0.025 * T;
  const px = 0.95 * T / (2 * FX), py = 0.95 * T / (2 * FY);
  const P = { ...(girl ? F0 : M0), ...(eyes && { up: 0.0061, lo: 0.0039, iris: 0.0058, tilt: 0.0002, ew: 0.0109, by: 0.0174 }) };
  if (adult) { // the lids come down and droop outwards, the brows thin, colour leaves the lips and cheeks
    const y = years, k = (n, by) => { P[n] *= 1 - by * y; };
    k('up', girl ? 0.15 : 0.07); k('lo', 0.07); k('ew', girl ? 0.045 : 0.02); k('iris', girl ? 0.09 : 0.03); k('lash', 0.4); k('blush', girl ? 0.47 : 0.42); k('la', girl ? 0.16 : 0.1); k('ul', 0.12); k('smile', 0.25); k('ba', girl ? 0.05 : 0.08); k('foldH', 0.12);
    P.tilt -= 0.0006 * y; P.by -= (girl ? 0.0007 : 0.0003) * y; P.drop += 0.0004 * y; P.fold = Math.max(P.fold, 0.35 * y); P.bag = 0; P.side += (girl ? 0.05 : 0.02) * y; P.bone += (girl ? 0.13 : 0.06) * y; P.lip = mix(P.lip, '#8e4a42', 0.26 * y);
    if (old && !girl) P.brow = mix(P.brow, '#8b867f', 0.4);
  }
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
  // eyes
  const { ex, ey, ew, up, lo, tilt } = P;
  for (const s of [1, -1]) {
    // from the inner corner to the outer one, u = 0..1
    const cx = s * ex, at = (u, h, dy = 0) => { const v = 1 - u, b = 3 * v * v * u + 3 * v * u * u; return [cx + s * ew * (-(v * v * v) - 1.5 * v * v * u + 1.5 * v * u * u + u * u * u), ey - 0.0007 * v + tilt * u + h / 0.75 * b * (1 + 0.12 * (u - 0.4)) + dy]; };
    const run = (h, dy = 0, a = 0, b = 1, n = 16) => Array.from({ length: n + 1 }, (_, k) => at(a + (b - a) * k / n, h, dy));
    const lid = () => { g.beginPath(); [...run(up), ...run(-lo).reverse()].forEach((p, k) => (k ? g.lineTo(X(p[0]), Y(p[1])) : g.moveTo(X(p[0]), Y(p[1])))); g.closePath(); };
    g.fillStyle = girl ? '#faf6f3' : '#f3efe9'; lid(); g.fill();
    g.save(); lid(); g.clip();
    const ir = P.iris, iy = ey + (up - lo) * 0.42 + tilt * 0.5;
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
    if (adult) { // the pouch under the eye, crow's feet
      const w = girl ? 0.5 + 0.85 * years : years;
      blot(cx - s * 0.0015, ey - lo - 0.0036, 0.0082, 0.0024, dark, 0.13 * w);
      line(run(-lo, -0.0042, 0, 0.8), 1.6, dark, 0.2 + 0.09 * w); if (old) line(run(-lo, -0.0064, 0.04, 0.62), 1.4, dark, 0.26);
      const [ox, oy] = at(1, 0); for (const [a, b] of old ? [[0.0022, 0.003], [0.0004, 0.0003], [-0.0014, -0.0026]] : [[0.0012, 0.0017], [-0.0008, -0.0013]]) line([[ox + s * 0.0024, oy + a], [ox + s * 0.0046, oy + (a + b) / 2], [ox + s * (old ? 0.0078 : 0.0062), oy + b]], 1.3, dark, 0.17 * w + 0.06);
    }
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
  if (!adult) return;
  // lines from the nose to the mouth, and past its corners; the forehead; between the brows
  const w = girl ? 0.55 + 0.85 * years : years;
  for (const s of [1, -1]) {
    line([[s * 0.0112, -0.0188], [s * 0.0182, -0.0265], [s * 0.0176, -0.037]], 2.1, dark, 0.13 + 0.14 * w);
    blot(s * 0.0165, -0.0275, 0.0032, 0.0075, dark, 0.09 * w); blot(s * 0.0215, -0.0235, 0.0045, 0.006, light, 0.12 * w);
    if (old) { line([[s * (mw + 0.0012), cy - 0.002], [s * (mw + 0.0034), cy - 0.0065], [s * (mw + 0.0026), cy - 0.0125]], 1.7, dark, girl ? 0.26 : 0.34); blot(s * 0.028, -0.05, 0.008, 0.005, dark, 0.2); }
    if (old || !girl) line([[s * 0.0032, P.by - 0.003], [s * 0.0025, P.by], [s * 0.003, P.by + 0.0032]], 1.3, dark, 0.1 + 0.09 * w);
  }
  for (const [y, k] of old ? [[0.0268, 0.8], [0.0318, 1], [0.0366, 0.7]] : girl ? [[0.0295, 0.7], [0.0345, 0.7]] : [[0.0285, 0.8], [0.0338, 0.8]]) { line([[-0.019 * k, y], [0, y + 0.0016], [0.0195 * k, y + 0.0004]], 1.4, dark, 0.09 + 0.1 * w); line([[-0.017 * k, y - 0.0014], [0, y + 0.0002], [0.017 * k, y - 0.0012]], 1.6, light, 0.12 * w); }
  if (!girl) blot(0, -0.045, 0.026, 0.014, '#20242a', 0.2);
  if (old) for (let k = 0; k < 7; k++) { const q = (n) => { const v = Math.sin((k * 7 + n) * 91.7) * 9301.3; return v - Math.floor(v); }; dot((k % 2 ? 1 : -1) * (0.022 + q(1) * 0.014), 0.004 - q(2) * 0.03, 0.0007 + q(3) * 0.0007, 0.0006 + q(4) * 0.0006, '#7a4a2c', 0.22); }
}
