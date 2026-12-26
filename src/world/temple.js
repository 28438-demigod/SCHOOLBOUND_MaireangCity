// วัดไม้เรียง, seen from outside (user), beyond the lane east of โรงเรียนวัดไม้เรียง. What stands on
// the road side follows Google Street View: a long row of concrete pillars, each with a kneeling
// deva in white and gold, its palms together; the red name board on two cream columns in the
// middle of the row; behind it, up a grass bank, the hall with its old tiles, the ubosot with red
// glazed roofs in tiers and the gold spire. Where the rest stands, and the colours of the roofs,
// are from the satellite picture (docs/RESEARCH.md); the walls of the ubosot are guessed. Nobody
// goes into the ubosot or the monks' houses; one can walk into the open hall.
import * as THREE from 'three';
import { G } from '../core/game.js';
import { rng } from '../core/util.js';
import { M, gableRoofGeo, hipRoofGeo, beamGeo } from './builder.js';
import { MT } from './props.js';
import { FONT, texFromCanvas } from './textures.js';
import { sheet } from './watschool.js';

const SIGN = [392.5, 46.3], HALL = { x: 387.5, z: 64.6, w: 32, d: 16.4 }, UBOSOT = { x: 394, z: 98.6 }, SPIRE = [374.4, 98.6];
const WALL = { x0: 370.4, x1: 414, z0: 86.4, z1: 112 }, UP = -3; // the wall round the ubosot; how high the grounds lie
const ROW = [334.5, 341.7, 348.9, 356.2, 363.6, 371, 378.2, 385.5, 399.5, 406.3, 412.9, 428, 435, 441.6].map((x) => [x, 37.4 + 4.6 * Math.min(1, (x - 334) / 51)]);
const YARD = [[330.6, 24], [345, 24], [360, 19], [375, 13], [390, 5], [396, 2], [403, 3], [407, 12], [413, 28], [417, 38], [400, 39.6], [385, 39.4], [360, 36.4], [343, 34.4], [331, 32.6]];
const DRIVE = [[396, 5.6], [402.6, 4.4], [412, 23], [420.4, 40], [422, 52], [422, 80], [417, 86], [411, 80], [416.8, 74], [416.8, 53], [415.2, 42.5], [406.6, 26]];
const YARD2 = [[332, 80], [417.4, 80], [417.4, 85.6], [332, 85.6]], WALK = [[364.6, 56], [369.6, 56], [369.6, 140], [364.6, 140]], WALK2 = [[344, 113], [417, 113], [417, 117], [344, 117]];
const ROUND = Array.from({ length: 20 }, (_, i) => [421 + Math.cos(i * Math.PI / 10) * 6.4, 99.4 + Math.sin(i * Math.PI / 10) * 6.4]), APRON = [[408, 95], [416, 95], [416, 103.4], [408, 103.4]];

export function templePads(TR, slope) {
  slope('x', 423, 441, 85, 33, UP, 0.2, 9);
  slope('x', 331.6, 361, 97, 45, -4.5, UP, 4.5); // the monks' side, up from the lane
  TR.addPad({ x: 394, z: 85, hx: 33, hz: 33, rot: 0, h: UP, f: 5.5 }); // (the bank behind the pillars is its edge)
}
// no plantation in the grounds
export const templeClear = (x, z) => x > 318 && x < 446 && z > -4 && z < 146;

// ---------------------------------------------------------------- shapes --
const V = (a) => new THREE.Vector3(...a), UPWARD = new THREE.Vector3(0, 1, 0);
// a round bar from a to b, r0 thick there and r1 here
function limb(a, b, r0, r1 = r0, seg = 7) {
  const p = V(a), d = V(b).sub(p), g = new THREE.CylinderGeometry(r1, r0, d.length(), seg);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UPWARD, d.clone().normalize()));
  return g.translate(p.x + d.x / 2, p.y + d.y / 2, p.z + d.z / 2);
}
const ball = (x, y, z, rx, ry = rx, rz = rx, a = 10, b = 7) => new THREE.SphereGeometry(1, a, b).scale(rx, ry, rz).translate(x, y, z);
const lathe = (pts, seg = 12) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(Math.max(r, 0.001), y)), seg);
const slabGeo = (x, y, z, w, h, d) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);

// A deva on its knees, palms together, about three metres to the tip of the crown; it faces +z
let devaParts = null;
function deva(B, x, y, z, rot, k = 1) {
  if (!devaParts) {
    const W = MT.white, A = MT.templeGold, K = MT.black, S = [-1, 1];
    devaParts = [
      [A, slabGeo(0, 0.05, 0.02, 1.02, 0.12, 1.2)], [W, ball(0, 0.36, -0.12, 0.42, 0.27, 0.44)], [A, ball(0, 0.2, 0.05, 0.47, 0.13, 0.52)],
      ...S.map((s) => [W, limb([s * 0.17, 0.42, -0.1], [s * 0.27, 0.27, 0.42], 0.21, 0.17, 8)]), ...S.map((s) => [A, ball(s * 0.27, 0.26, 0.47, 0.175, 0.17, 0.15, 8, 6)]), ...S.map((s) => [A, ball(s * 0.2, 0.13, -0.5, 0.13, 0.09, 0.2, 8, 5)]),
      [A, slabGeo(0, 0.36, 0.42, 0.17, 0.4, 0.1)],
      [W, lathe([[0.3, 0.5], [0.25, 0.68], [0.235, 0.82], [0.29, 1.04], [0.335, 1.22], [0.3, 1.36], [0.12, 1.46], [0.095, 1.6]], 12).scale(1, 1, 0.72)],
      [A, lathe([[0.31, 0.52], [0.315, 0.6], [0.262, 0.7], [0.25, 0.7]], 12).scale(1, 1, 0.76)], [A, lathe([[0.37, 1.2], [0.345, 1.32], [0.2, 1.44], [0.12, 1.48]], 12).scale(1, 1, 0.8)],
      ...S.map((s) => [A, limb([s * 0.2, 1.38, 0.17], [-s * 0.16, 0.72, 0.19], 0.028, 0.028, 5)]),
      ...S.map((s) => [A, ball(s * 0.37, 1.33, 0, 0.13, 0.11, 0.13, 8, 6)]), ...S.map((s) => [W, limb([s * 0.37, 1.3, 0], [s * 0.47, 0.94, 0.14], 0.1, 0.082)]), ...S.map((s) => [A, limb([s * 0.415, 1.14, 0.065], [s * 0.433, 1.075, 0.09], 0.108, 0.108)]),
      ...S.map((s) => [W, limb([s * 0.47, 0.94, 0.14], [s * 0.075, 1.16, 0.42], 0.08, 0.055)]), ...S.map((s) => [A, limb([s * 0.16, 1.112, 0.36], [s * 0.095, 1.148, 0.405], 0.074, 0.068)]),
      ...S.map((s) => [W, ball(s * 0.034, 1.32, 0.44, 0.034, 0.17, 0.06, 7, 6)]),
      [W, ball(0, 1.74, 0.03, 0.165, 0.2, 0.175, 12, 9)], ...S.map((s) => [K, ball(s * 0.062, 1.765, 0.186, 0.032, 0.011, 0.02, 6, 4)]), ...S.map((s) => [K, limb([s * 0.03, 1.795, 0.195], [s * 0.105, 1.802, 0.168], 0.006, 0.006, 4)]), [MT.red, ball(0, 1.645, 0.183, 0.036, 0.012, 0.014, 6, 4)], [W, ball(0, 1.705, 0.206, 0.02, 0.034, 0.02, 6, 5)],
      ...S.map((s) => [A, limb([s * 0.17, 1.86, 0.0], [s * 0.2, 1.52, 0.02], 0.045, 0.028, 5)]),
      [A, lathe([[0.17, 1.84], [0.225, 1.86], [0.23, 1.93], [0.165, 1.97], [0.175, 2.04], [0.125, 2.08], [0.135, 2.15], [0.092, 2.2], [0.098, 2.27], [0.06, 2.33], [0.05, 2.46], [0.022, 2.66], [0.004, 2.95]], 10)]
    ];
  }
  for (const [m, g] of devaParts) B.geo(m, g, { lx: x, ly: y, lz: z, rot, scale: [k, k, k] });
}

// the red board: straight at the top but for its raised middle, an arch below
const BOARD = { x: 2.86, y0: 1.95, y1: 4.8 };
function boardShape(to) {
  const { x, y0, y1 } = BOARD, p = [[-x, y0], [-x, 4.42], [-x + 0.42, 4.42], [-x + 0.42, 4.6], [-x + 0.95, 4.6]];
  for (let i = 0; i <= 10; i++) { const t = i / 10; p.push([(-1 + 2 * t) * (x - 0.95), 4.62 + Math.sin(t * Math.PI) * (y1 - 4.62)]); }
  p.push([x - 0.95, 4.6], [x - 0.42, 4.6], [x - 0.42, 4.42], [x, 4.42], [x, y0]);
  for (let i = 0; i <= 14; i++) { const t = i / 14; p.push([x - 0.3 - t * 2 * (x - 0.3), y0 + 0.12 + Math.sin(t * Math.PI) ** 0.62 * 1.0]); }
  return p.map(to);
}
function boardTex() {
  const c = document.createElement('canvas'), W = c.width = 1024, H = c.height = 512, g = c.getContext('2d'), { x, y0, y1 } = BOARD;
  const to = ([a, b]) => [(a + x) / (2 * x) * W, (y1 - b) / (y1 - y0) * H], path = () => { g.beginPath(); boardShape(to).forEach((q, i) => (i ? g.lineTo(...q) : g.moveTo(...q))); g.closePath(); };
  g.fillStyle = '#b5202b'; g.fillRect(0, 0, W, H); g.lineJoin = 'round';
  g.strokeStyle = '#f0c23a'; g.lineWidth = 34; path(); g.stroke(); g.strokeStyle = '#b5202b'; g.lineWidth = 18; path(); g.stroke(); g.strokeStyle = '#f0c23a'; g.lineWidth = 8; path(); g.stroke();
  g.font = `bold 196px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; let fs = 196; while (g.measureText('วัดไม้เรียง').width > W * 0.78) g.font = `bold ${fs -= 4}px ${FONT}`;
  g.lineWidth = 16; g.strokeStyle = '#6d0f16'; g.strokeText('วัดไม้เรียง', W / 2, 262); g.fillStyle = '#f7cf4a'; g.fillText('วัดไม้เรียง', W / 2, 262);
  return texFromCanvas(c, { repeat: false });
}
function nameBoard(B) {
  B.setFrame(...[SIGN[0], 0, SIGN[1]], Math.PI); B.chunkOverride = 'wmt0'; const drop = B.fitGround(3.6, 0.8); // (it faces the road)
  const pts = boardShape((p) => new THREE.Vector2(...p)), s = new THREE.Shape(pts), body = new THREE.ExtrudeGeometry(s, { depth: 0.24, bevelEnabled: false }).translate(0, 0, -0.12);
  B.geo(MT.templeRed, body, { lx: 0, ly: 0, lz: 0 });
  const face = new THREE.ShapeGeometry(s), uv = face.attributes.uv, p = face.attributes.position; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + BOARD.x) / (2 * BOARD.x), (p.getY(i) - BOARD.y0) / (BOARD.y1 - BOARD.y0));
  const m = M('templeBoard', { map: boardTex(), rough: 0.55 }); for (const r of [0, Math.PI]) B.geo(m, face, { lx: 0, ly: 0, lz: r ? -0.13 : 0.13, rot: r, cast: false });
  for (const q of [-1, 1]) {
    const x = q * 3.26;
    B.box(MT.templeCream, x, 0.2 - drop / 2, 0, 2.1, 0.5 + drop, 2.1, { collide: true, cast: true }); B.box(MT.templeCream, x, 0.7, 0, 1.75, 0.55, 1.75, { cast: true }); B.box(MT.templeGold, x, 1.02, 0, 1.85, 0.1, 1.85); B.box(MT.templeCream, x, 1.28, 0, 1.25, 0.44, 1.25, { cast: true }); B.box(MT.templeGold, x, 1.54, 0, 1.12, 0.09, 1.12);
    B.cylinder(MT.templeCream, x, 3.2, 0, 0.5, 0.62, 3.3, 4, { cast: true, rot: Math.PI / 4 }); B.box(MT.templeGold, x, 4.9, 0, 0.9, 0.14, 0.9); B.box(MT.templeCream, x, 5.04, 0, 0.72, 0.16, 0.72);
    B.geo(MT.templeGold, lathe([[0.3, 5.1], [0.36, 5.28], [0.3, 5.5], [0.16, 5.7], [0.06, 5.88], [0.01, 6.1]], 10), { lx: x, ly: 0, lz: 0 }); B.collider(x, 2.6, 0, 1.3, 5.2, 1.3, { walkable: false });
  }
}

// ----------------------------------------------------------------- roofs --
// Horns: where a roof ends in a point at the top (ช่อฟ้า), and smaller at its lower corners.
// `s`: which way they lean out along x; `tip`: towards which side, for the lower ones
function horn(B, x, y, z, s, k = 1, tip = 0) {
  const p = tip ? [[0, 0, 0], [0.1, 0.02, tip * 0.4], [0.16, 0.3, tip * 0.62], [0.1, 0.72, tip * 0.6]] : [[0, -0.1, 0], [0.34, 0.34, 0], [0.12, 0.86, 0], [0.2, 1.3, 0], [0.56, 1.75, 0]];
  const r = tip ? [0.11, 0.1, 0.07, 0.01] : [0.17, 0.16, 0.1, 0.07, 0.01];
  for (let i = 1; i < p.length; i++) B.geo(MT.templeGold, limb([p[i - 1][0] * s * k, p[i - 1][1] * k, p[i - 1][2] * k], [p[i][0] * s * k, p[i][1] * k, p[i][2] * k], r[i - 1] * k, r[i] * k, 6), { lx: x, ly: y, lz: z });
}
function pedimentTex() {
  const c = document.createElement('canvas'), W = c.width = 512, H = c.height = 420, g = c.getContext('2d'); g.fillStyle = '#9c1c22'; g.fillRect(0, 0, W, H);
  const A = '#eebc3c', tri = (k) => { g.beginPath(); g.moveTo(W / 2, 26 + 70 * k); g.quadraticCurveTo(W / 2 + 60 - 20 * k, H * 0.62, W - 26 - 90 * k, H - 16 - 18 * k); g.lineTo(26 + 90 * k, H - 16 - 18 * k); g.quadraticCurveTo(W / 2 - 60 + 20 * k, H * 0.62, W / 2, 26 + 70 * k); g.closePath(); };
  g.strokeStyle = A; g.lineWidth = 15; tri(0); g.stroke(); g.lineWidth = 5; tri(0.42); g.stroke();
  // leaves curling out from a lotus in the middle
  const curl = (x, y, r, s, a = 0) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(s, 1); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(r * 0.3, -r * 0.9, r * 1.3, -r * 0.7, r * 1.1, 0); g.bezierCurveTo(r, r * 0.35, r * 0.5, r * 0.25, r * 0.62, -r * 0.12); g.stroke(); g.restore(); };
  g.lineWidth = 7; g.lineCap = 'round'; for (const s of [-1, 1]) { curl(W / 2 + s * 34, 352, 62, s); curl(W / 2 + s * 96, 366, 46, s, 0.1); curl(W / 2 + s * 22, 282, 40, s, -0.2 * s); curl(W / 2 + s * 14, 214, 26, s, -0.3 * s); }
  g.fillStyle = A; for (const k of [-2, -1, 0, 1, 2]) { g.save(); g.translate(W / 2, 372); g.rotate(k * 0.42); g.beginPath(); g.ellipse(0, -36, 11, 34, 0, 0, 7); g.fill(); g.restore(); }
  g.beginPath(); g.ellipse(W / 2, 250, 9, 48, 0, 0, 7); g.fill();
  return texFromCanvas(c, { repeat: false });
}
// One length of the tiered roof, from x0 to x1 with its ridge at R: a steep roof on top that
// bends out towards its eaves, and two lower ones under it on each side.
const TOP = [[0, 0], [1.75, -3.5], [3.4, -5.3]], LOW = [[[3.05, -5.62], [4.9, -7.3]], [[4.55, -7.62], [6.4, -8.95]]];
function tier(B, x0, x1, R, ends) {
  const L = x1 - x0, x = (x0 + x1) / 2, m = MT.templeTile, A = MT.templeGold;
  for (const s of [-1, 1]) {
    for (let i = 1; i < TOP.length; i++) sheet(B, m, x, L, s * TOP[i - 1][0], R + TOP[i - 1][1], s * TOP[i][0], R + TOP[i][1]);
    for (const [[a, b], [c, d]] of LOW) { sheet(B, m, x, L, s * a, R + b, s * c, R + d); B.box(A, x, R + d - 0.03, s * c, L + 0.05, 0.16, 0.1); B.box(MT.templeRed, x, R + b + 0.22, s * (a - 0.02), L - 0.1, 0.5, 0.06, { cast: false }); }
    B.box(A, x, R + TOP[2][1] - 0.03, s * TOP[2][0], L + 0.05, 0.16, 0.1);
  }
  B.box(A, x, R + 0.06, 0, L + 0.1, 0.26, 0.2);
  for (const [e, s] of ends) {
    // gold boards along the slopes with a row of small leaves on them, a horn at every corner
    const run = (a, b, h) => { for (const q of [-1, 1]) B.geo(A, beamGeo([0, a[1], q * a[0]], [0, b[1], q * b[0]], 0.14, h), { lx: e, ly: R, lz: 0 }); };
    run(TOP[0], TOP[1], 0.36); run(TOP[1], TOP[2], 0.34); for (const [a, b] of LOW) run(a, b, 0.28);
    for (const q of [-1, 1]) {
      for (let i = 0; i < 9; i++) { const t = (i + 0.7) / 9.4, k = t < 0.62 ? 0 : 1, u = k ? (t - 0.62) / 0.38 : t / 0.62, a = TOP[k], b = TOP[k + 1]; B.geo(A, new THREE.ConeGeometry(0.1, 0.42, 4).rotateX(q * 0.5), { lx: e, ly: R + a[1] + (b[1] - a[1]) * u + 0.28, lz: q * (a[0] + (b[0] - a[0]) * u + 0.1), cast: false }); }
      horn(B, e, R + TOP[2][1], q * TOP[2][0], s, 0.85, q); for (const [, b] of LOW) horn(B, e, R + b[1], q * b[0], s, 0.7, q);
    }
    horn(B, e, R + 0.1, 0, s, 1.05);
    // the pediment, set back a little
    const f = new THREE.ShapeGeometry(new THREE.Shape([[-3.3, -5.3], [3.3, -5.3], [1.72, -3.55], [0, -0.1], [-1.72, -3.55]].map((p) => new THREE.Vector2(...p)))), uv = f.attributes.uv, p = f.attributes.position;
    for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + 3.3) / 6.6, (p.getY(i) + 5.3) / 5.3);
    B.geo(MT.templePed, f, { lx: e - s * 0.4, ly: R, lz: 0, rot: s * Math.PI / 2, cast: true });
  }
}

function ubosot(B) {
  B.setFrame(UBOSOT.x, 0, UBOSOT.z, 0); B.chunkOverride = 'wmt3';
  const { white, templeGold: A, templeRed, corridorTile } = MT, P = 1.2, R = P + 15.7;
  G.world.buildings.push({ id: 'temple', name: 'วัดไม้เรียง', x: UBOSOT.x, z: UBOSOT.z, rot: 0, hx: 13, hz: 5.6, floors: 1, color: '#c23a2a', rooms: [] });
  // the platform, with a rail round it and steps in the east
  B.box(white, 0, P / 2 - 0.2, 0, 29, P + 0.4, 14.6, { collide: true, tag: 'floor', cast: true }); B.box(corridorTile, 0, P + 0.005, 0, 28.6, 0.01, 14.2, { cast: false }); B.box(A, 0, P - 0.12, 0, 29.1, 0.08, 14.7, { cast: false });
  for (let i = 0; i < 4; i++) B.box(white, 14.5 + 0.2 + i * 0.4, (P - (i + 1) * 0.24) / 2 - 0.2, 0, 0.42, P - (i + 1) * 0.24 + 0.4, 5, { collide: true, tag: 'floor' });
  const rail = (x, z, w, d) => { B.box(white, x, P + 0.62, z, w, 0.12, d, { cast: false }); B.box(white, x, P + 0.3, z, w, 0.1, d, { cast: false }); B.collider(x, P + 0.45, z, w, 0.9, d, { walkable: false }); };
  for (const s of [-1, 1]) { rail(0, s * 7.1, 28.4, 0.14); rail(14.25, s * 4.9, 0.14, 4.4); } rail(-14.25, 0, 0.14, 14.2);
  for (let i = 0; i <= 8; i++) for (const s of [-1, 1]) post(B, -14.25 + i * 28.5 / 8, P, s * 7.1); for (const z of [-3.55, 0, 3.55]) post(B, -14.25, P, z); for (const s of [-1, 1]) post(B, 14.25, P, s * 2.7);
  // the walls under each length of the roof, gold at the foot and at the top
  const parts = [[-5, 5, 0], [-8.6, -5, 1.2], [5, 8.6, 1.2], [-9.9, -8.6, 2.4], [8.6, 9.9, 2.4]];
  for (const [a, b, d] of parts) { const h = 15.7 - 7.3 - d; B.box(white, (a + b) / 2, P + h / 2, 0, b - a, h, 8.9, { cast: true }); }
  B.collider(0, P + 4.5, 0, 19.8, 9, 8.9, { walkable: false });
  B.box(A, 0, P + 0.3, 0, 19.9, 0.14, 9.04, { cast: false }); B.box(white, 0, P + 0.13, 0, 20.1, 0.3, 9.24, { cast: false });
  // windows and doors in gold frames under a gold point; square pillars between them
  const opening = (x, z, rot, w, h) => {
    const at = (dx, y, dz) => { const c = Math.cos(rot), s = Math.sin(rot); return [x + dx * c + dz * s, y, z - dx * s + dz * c]; }, put = (m, dx, y, dz, a, b, c) => B.box(m, ...at(dx, y, dz), a, b, c, { rot, cast: false });
    const y = w > 1.2 ? P : P + 1.35; put(A, 0, y + h / 2, 0.06, w + 0.44, h + 0.3, 0.16); put(templeRed, 0, y + h / 2, 0.13, w, h, 0.08); put(A, 0, y + h / 2, 0.18, 0.05, h, 0.03); for (const s of [-1, 1]) for (const k of [0.25, 0.7]) put(A, s * w / 4, y + h * k, 0.18, w * 0.28, h * 0.22, 0.02);
    B.geo(A, new THREE.ConeGeometry(w * 0.66, 1.15, 4).rotateY(Math.PI / 4).scale(1, 1, 0.22), { lx: at(0, 0, 0.1)[0], ly: y + h + 0.7, lz: at(0, 0, 0.1)[2], rot, cast: false }); B.geo(A, new THREE.ConeGeometry(0.09, 0.7, 6), { lx: at(0, 0, 0.1)[0], ly: y + h + 1.5, lz: at(0, 0, 0.1)[2], cast: false });
  };
  for (const s of [-1, 1]) {
    const rot = s > 0 ? 0 : Math.PI;
    for (let i = -2; i <= 2; i++) opening(i * 3.75, s * 4.45, rot, 1.05, 2.5);
    for (const x of [-9.7, -5.62, -1.87, 1.87, 5.62, 9.7]) { const h = Math.abs(x) < 5 ? 8.2 : Math.abs(x) < 8.6 ? 7 : 5.8; B.box(white, x, P + h / 2, s * 4.6, 0.52, h, 0.36, { cast: false }); B.box(A, x, P + h - 0.5, s * 4.6, 0.64, 0.42, 0.48, { cast: false }); B.box(A, x, P + 0.5, s * 4.6, 0.64, 0.22, 0.48, { cast: false }); }
    for (const z of [-1.7, 1.7]) opening(s * 9.92, z, s * Math.PI / 2, 1.35, 3);
    // the porch at each end
    for (const z of [-4.1, -1.45, 1.45, 4.1]) { B.box(white, s * 12.4, P + 2.95, z, 0.6, 5.9, 0.6, { collide: 'wall', cast: true }); B.box(A, s * 12.4, P + 5.5, z, 0.76, 0.5, 0.76, { cast: false }); B.box(templeRed, s * 12.4, P + 0.35, z, 0.72, 0.7, 0.72, { cast: false }); }
    const R2 = 13.3, f = new THREE.ShapeGeometry(new THREE.Shape([[-4.5, 5.9], [4.5, 5.9], [4.5, R2 - 7.5], [3.05, R2 - 5.8], [3.05, R2 - 5.2], [-3.05, R2 - 5.2], [-3.05, R2 - 5.8], [-4.5, R2 - 7.5]].map((p) => new THREE.Vector2(...p))));
    B.geo(templeRed, f, { lx: s * 12.42, ly: P, lz: 0, rot: s * Math.PI / 2 }); B.geo(white, f, { lx: s * 12.38, ly: P, lz: 0, rot: -s * Math.PI / 2, cast: false });
    for (const y of [5.98, R2 - 5.5]) B.box(A, s * 12.46, P + y, 0, 0.12, 0.2, y < 6.5 ? 9 : 6.1, { cast: false }); for (let i = -2; i <= 2; i++) B.geo(A, new THREE.CircleGeometry(0.26, 10), { lx: s * 12.45, ly: P + 6.95, lz: i * 1.1, rot: s * Math.PI / 2, cast: false });
  }
  // the roofs, stepping down towards both ends
  tier(B, -5.4, 5.4, R, [[-5.4, -1], [5.4, 1]]);
  for (const s of [-1, 1]) { tier(B, Math.min(s * 5, s * 9), Math.max(s * 5, s * 9), R - 1.2, [[s * 9, s]]); tier(B, Math.min(s * 8.6, s * 13.1), Math.max(s * 8.6, s * 13.1), R - 2.4, [[s * 13.1, s]]); }
  // the boundary stones, each under its own little gold point
  for (const [x, z] of [[0, 10], [0, -10], [17.4, 5], [17.4, -5], [-16.6, 9], [-16.6, -9], [15.6, 9.6], [15.6, -9.6]]) {
    B.box(white, x, 0.35, z, 0.95, 1.1, 0.95, { collide: 'wall', cast: true }); B.box(A, x, 0.94, z, 1.05, 0.1, 1.05, { cast: false }); B.box(MT.watStone, x, 1.35, z, 0.42, 0.75, 0.12, { cast: false });
    for (const a of [-1, 1]) for (const b of [-1, 1]) B.box(white, x + a * 0.38, 1.45, z + b * 0.38, 0.1, 0.95, 0.1, { cast: false }); B.geo(A, new THREE.ConeGeometry(0.74, 0.85, 4).rotateY(Math.PI / 4), { lx: x, ly: 2.32, lz: z }); B.geo(A, new THREE.ConeGeometry(0.09, 0.7, 6), { lx: x, ly: 2.95, lz: z, cast: false });
  }
}
// a short white post with a gold bud
function post(B, x, y, z, h = 0.95) { B.box(MT.white, x, y + h / 2, z, 0.3, h, 0.3, { cast: false }); B.geo(MT.templeGold, lathe([[0.1, 0], [0.14, 0.09], [0.08, 0.22], [0.004, 0.4]], 7), { lx: x, ly: y + h, lz: z, cast: false }); }

// the gold spire west of the ubosot
function spire(B) {
  B.setFrame(SPIRE[0], 0, SPIRE[1], 0); B.chunkOverride = 'wmt3'; const { white, templeGold: A } = MT;
  [[5.2, 0, 0.8], [4.5, 0.8, 0.9], [3.8, 1.7, 1], [3.2, 2.7, 1.2]].forEach(([w, y, h], i) => { B.box(white, 0, y + h / 2 - (i ? 0 : 0.2), 0, w, h + (i ? 0 : 0.4), w, { collide: 'wall', cast: true }); B.box(A, 0, y + h - 0.05, 0, w + 0.12, 0.12, w + 0.12, { cast: false }); });
  for (const s of [0, 1, 2, 3]) { const r = s * Math.PI / 2, x = Math.sin(r) * 1.62, z = Math.cos(r) * 1.62; B.box(A, x, 3.2, z, 0.9, 1, 0.12, { rot: r, cast: false }); B.box(MT.black, x * 1.04, 3.15, z * 1.04, 0.5, 0.7, 0.1, { rot: r, cast: false }); }
  B.geo(white, lathe([[1.75, 3.9], [1.75, 4.2], [1.55, 4.25], [1.55, 4.5], [1.4, 4.55]], 16), { lx: 0, ly: 0, lz: 0 });
  B.geo(A, lathe([[1.42, 4.5], [1.45, 4.8], [1.22, 5.3], [1.08, 6.1], [1.0, 7], [0.88, 7.7], [0.55, 8.15], [0.3, 8.2]], 18), { lx: 0, ly: 0, lz: 0 }); B.box(A, 0, 8.5, 0, 0.95, 0.62, 0.95);
  const pts = [[0.52, 8.8]]; for (let i = 0; i < 12; i++) { const t = i / 12, r = 0.54 * (1 - t) + 0.1 * t, y = 8.9 + t * 5.2; pts.push([r, y], [r * 1.06, y + 0.2], [r * 0.82, y + 0.36]); }
  pts.push([0.09, 14.2], [0.15, 14.6], [0.06, 15.4], [0.035, 17.2], [0.09, 17.4], [0.05, 17.7], [0.004, 18.6]); B.geo(A, lathe(pts, 10), { lx: 0, ly: 0, lz: 0 });
}

// The hall behind the name board, open between its posts over a low wall, a closed room in the
// west; an old brown tile roof in two steps.
function hall(B) {
  const { x, z, w, d } = HALL, P = 0.45, H = 3.3, c = MT.templeSand, n = 7;
  B.setFrame(x, 0, z, 0); B.chunkOverride = 'wmt1'; const drop = B.fitGround(w / 2, d / 2);
  G.world.buildings.push({ id: 'tsala', name: 'ศาลาวัดไม้เรียง', x, z, rot: 0, hx: w / 2, hz: d / 2, floors: 1, color: '#8d8478', rooms: [] });
  B.box(MT.concreteDark, 0, P / 2 - drop / 2 - 0.1, 0, w, P + drop + 0.2, d, { collide: true, tag: 'floor' }); B.box(MT.corridorTile, 0, P + 0.006, 0, w - 0.3, 0.012, d - 0.3, { cast: false });
  const room = -w / 2 + 7.4; // the closed end
  B.box(c, -w / 2 + 3.7 + 0.2, P + H / 2, 0, 7.2, H, d - 0.8, { collide: 'wall', cast: true });
  for (const s of [-1, 1]) for (const a of [-1.9, 1.7]) { B.box(MT.white, -w / 2 + 3.9 + a, P + 1.7, s * (d / 2 - 0.37), 1.9, 1.5, 0.06, { cast: false }); B.box(MT.glassDark || MT.black, -w / 2 + 3.9 + a, P + 1.7, s * (d / 2 - 0.35), 1.7, 1.3, 0.06, { cast: false }); }
  for (let i = 0; i <= n; i++) {
    const px = room + 0.4 + i * (w / 2 - 0.4 - room - 0.4) / n;
    for (const pz of [-d / 2 + 0.4, -3.4, 3.4, d / 2 - 0.4]) { const mid = Math.abs(pz) < 4, h = mid ? H + 1.2 : H; if (mid && i % 2) continue; B.box(MT.templeCream, px, P + h / 2, pz, 0.32, h, 0.32, { collide: 'wall', cast: true }); }
    if (i === n) continue; const L = (w / 2 - 0.4 - room - 0.4) / n; // the low wall, with a way in from the south
    B.box(c, px + L / 2, P + 0.5, -d / 2 + 0.4, L - 0.3, 1, 0.16, { collide: 'wall' }); if (i !== 3) B.box(c, px + L / 2, P + 0.5, d / 2 - 0.4, L - 0.3, 1, 0.16, { collide: 'wall' });
  }
  for (const s of [-1, 1]) B.box(c, w / 2 - 0.4, P + 0.5, s * (d / 4 + 0.4), 0.16, 1, d / 2 - 2, { collide: 'wall' });
  for (let i = 0; i < 2; i++) { B.box(MT.concrete, room + 0.4 + 3.5 * (w / 2 - room - 0.8) / n, P - 0.15 - (i + 1) * 0.16 - 0.3, d / 2 + 0.2 + i * 0.4, 2.6, 0.7, 0.42, { collide: true, tag: 'floor' }); B.box(MT.concrete, w / 2 + 0.2 + i * 0.4, P - 0.15 - (i + 1) * 0.16 - 0.3, 0, 0.42, 0.7, 2.6, { collide: true, tag: 'floor' }); }
  B.box(MT.wood, room + 4, P + 0.25, 0, 6, 0.5, 6.4, { collide: true, tag: 'floor', cast: false }); // where the monks sit
  B.box(MT.templeRed, room + 4, P + 0.52, 0, 5.8, 0.04, 6.2, { cast: false });
  { // หลวงพ่อ sits at its edge (user: game/oddities.js): a cushion, a pillow behind, flowers and candles
    const e = room + 7; B.box(MT.templeGold, e - 0.42, P + 0.57, 0, 0.8, 0.07, 0.8, { cast: false }); B.box(MT.templeRed, e - 1.0, P + 0.78, 0, 0.3, 0.46, 0.8, { cast: false });
    for (const s of [-1, 1]) { B.cylinder(MT.templeGold, e - 0.35, P + 0.68, s * 0.85, 0.07, 0.11, 0.28, 12, { cast: false }); for (let i = 0; i < 5; i++) B.geo(i % 2 ? MT.white : MT.pink, new THREE.SphereGeometry(0.042, 8, 6), { lx: e - 0.35 + Math.cos(i * 1.26) * 0.07, ly: P + 0.87 + (i % 2) * 0.05, lz: s * 0.85 + Math.sin(i * 1.26) * 0.07, cast: false }); B.cylinder(MT.yellow, e - 0.3, P + 0.66, s * 1.2, 0.02, 0.02, 0.24, 8, { cast: false }); }
    const at = B.toWorld(e - 0.1, P, 0); G.world.spots.monk = { x: at[0], y: at[1], z: at[2], h: Math.PI / 2, taken: null, before: B.toWorld(e + 1.35, P, 0) };
  }
  // the roof: a skirt all round, hipped at the corners, and the gable over it
  const t = MT.templeOld, e = P + H - 0.25, W2 = w / 2 + 1.3, D2 = d / 2 + 1.3, w1 = w / 2 - 3.2, d1 = 4.4, y1 = e + 1.75, ring = [[-W2, -D2], [W2, -D2], [W2, D2], [-W2, D2]], inner = [[-w1, -d1], [w1, -d1], [w1, d1], [-w1, d1]], pos = [], uvs = [];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4, a = ring[i], b = ring[j], c2 = inner[j], f = inner[i], along = i % 2 ? 1 : 0, u = (p) => p[along] / 1.2, v = (p) => Math.hypot(p[1 - along], 0) / 1.2;
    const q = (p, y) => { pos.push(p[0], y, p[1]); uvs.push(u(p), v(p)); }; for (const [p, y] of [[a, e], [f, y1], [c2, y1], [a, e], [c2, y1], [b, e]]) q(p, y);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.computeVertexNormals(); B.geo(t, g, { lx: 0, ly: 0, lz: 0, cast: true });
  for (const s of [-1, 1]) { B.box(MT.woodDark, 0, e - 0.06, s * D2, W2 * 2, 0.2, 0.08, { cast: false }); B.box(MT.woodDark, s * W2, e - 0.06, 0, 0.08, 0.2, D2 * 2, { cast: false }); B.box(c, 0, y1 + 0.25, s * (d1 - 0.05), w1 * 2, 0.6, 0.1, { cast: false }); B.box(c, s * (w1 - 0.05), y1 + 0.25, 0, 0.1, 0.6, d1 * 2, { cast: false }); }
  B.geo(t, gableRoofGeo(w1 * 2 + 1.6, d1 * 2 + 2, 3.7, 1.2), { lx: 0, ly: y1 + 0.45, lz: 0, cast: true });
  for (const s of [-1, 1]) { B.geo(c, new THREE.ShapeGeometry(new THREE.Shape([[-d1 - 0.7, 0], [d1 + 0.7, 0], [0, 3.35]].map((p) => new THREE.Vector2(...p)))), { lx: s * (w1 + 0.3), ly: y1 + 0.5, lz: 0, rot: s * Math.PI / 2 }); for (const q of [-1, 1]) B.geo(MT.woodDark, beamGeo([0, 3.72, 0], [0, 0, q * (d1 + 1)], 0.08, 0.26), { lx: s * (w1 + 0.8), ly: y1 + 0.47, lz: 0, cast: false }); }
}

// the monks' houses: maroon roofs in the west of the grounds
function house(B, o) {
  const { x, z, w, d, h = 3.1, wall = MT.creamWin, roof = MT.roofMaroon, rise = 2, along = 'x', k = 2, up = false } = o, P = 0.4;
  B.setFrame(x, 0, z, 0); B.chunkOverride = 'wmt' + k; const drop = B.fitGround(w / 2, d / 2);
  G.world.buildings.push({ id: 'kuti', name: 'กุฏิพระ', x, z, rot: 0, hx: w / 2, hz: d / 2, floors: 1, color: '#7a3a34', rooms: [] });
  B.box(MT.concreteDark, 0, P / 2 - drop / 2 - 0.1, 0, w + 0.5, P + drop + 0.2, d + 0.5, { collide: true });
  if (o.open) for (const a of [-1, 0, 1]) for (const b of [-1, 1]) B.box(MT.white, b * (w / 2 - 0.2), P + h / 2, a * (d / 2 - 0.2), 0.2, h, 0.2, { cast: true });
  else { B.box(wall, 0, P + h / 2, 0, w, h, d, { collide: 'wall', cast: true, uv: [w / Math.max(1, Math.round(w / 3.6)), 3.2] }); B.box(MT.woodDark, w / 2 + 0.02, P + 1.05, 0, 0.05, 2.1, 1.1, { cast: false }); }
  const gable = (a, b, r, y) => { const g = along === 'z' ? gableRoofGeo(b, a, r, 1.4).rotateY(Math.PI / 2) : gableRoofGeo(a, b, r, 1.4); B.geo(roof, g, { lx: 0, ly: y, lz: 0, cast: true }); };
  if (up) { B.geo(roof, hipRoofGeo(w + 2.2, d + 2.2, rise, 1.4), { lx: 0, ly: P + h, lz: 0, cast: true }); B.box(MT.watBlue, 0, P + h + rise * 0.62, 0, w * 0.4, 1.5, d * 0.36, { cast: true }); gable(w * 0.4 + 1.8, d * 0.36 + 2, 1.9, P + h + rise * 0.62 + 0.7); } else gable(w + 1.4, d + 1.4, rise, P + h);
}

// a low wall of short lengths, each on the ground under it
function lowWall(B, a, b, m, step = 3.6, h = 0.85, bud = false) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / step)), rot = Math.atan2(-(b[1] - a[1]), b[0] - a[0]);
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n; B.setFrame(a[0] + (b[0] - a[0]) * t, 0, a[1] + (b[1] - a[1]) * t, rot); const drop = B.fitGround(L / n / 2, 0.1);
    B.box(m, 0, h / 2 - drop / 2 - 0.1, 0, L / n + 0.02, h + drop + 0.2, 0.16, { collide: 'wall', cast: false });
    for (const s of i ? [1] : [-1, 1]) if (bud) post(B, s * L / n / 2, 0, 0, h + 0.2); else B.box(m, s * L / n / 2, h / 2 - drop / 2, 0, 0.28, h + 0.35 + drop, 0.28, { cast: false });
  }
}

export function temple(B, { decal, mPlaza, mRoadPlain, mStone }) {
  Object.assign(MT, {
    templeGold: M('templeGold', { color: 0xe6a91f }), templeRed: M('templeRed', { color: 0xa81f28 }), templeCream: M('templeCream', { color: 0xf1e2b6 }), templeSand: M('templeSand', { color: 0xcdbfa8 }), templePost: M('templePost', { color: 0x9a9da0 }),
    templeTile: M('templeTile', { color: 0xe0522a, map: MT.roofRed.map, tile: [1.2, 1.2], side: THREE.DoubleSide, rough: 0.5, envI: 0.45, normalMap: MT.roofRed.normalMap, normalAlways: true }), templeOld: M('templeOld', { color: 0x7d7468, map: MT.roofRed.map, tile: [1.2, 1.2], side: THREE.DoubleSide, rough: 0.85, normalMap: MT.roofRed.normalMap, normalAlways: true }), templePed: M('templePed', { map: pedimentTex(), rough: 0.5 })
  });
  const map = G.world.map, ground = [[331.4, 40], [385, 44], [424, 44], [424, 140], [331.4, 140]];
  map.polys.push({ pts: ground, color: '#86a874' }, { pts: YARD, color: '#a8a49b' });
  decal(YARD, mStone, 0.03, 2.5, 2); decal(DRIVE, mPlaza, 0.05, 4, 1.2); decal(YARD2, mRoadPlain, 0.035, 6, 2); decal(WALK, mPlaza, 0.045, 4, 2); decal(WALK2, mPlaza, 0.04, 4, 2); decal(ROUND, mPlaza, 0.055, 1.6, 2); decal(APRON, mPlaza, 0.05, 2, 2);
  for (const p of [DRIVE, WALK, WALK2, ROUND]) map.polys.push({ pts: p, color: '#d2cfc6' }); map.polys.push({ pts: YARD2, color: '#8b8b88' });
  // the row of pillars, and the two who kneel on the ground before the name board
  ROW.forEach(([x, z], i) => {
    B.setFrame(x, 0, z, 0); B.chunkOverride = 'wmt' + (x < 375 ? 'a' : 'b');
    B.box(MT.templePost, 0, 1.4, 0, 1.4, 3.8, 1.4, { collide: 'wall', cast: true }); deva(B, 0, 3.3, 0, Math.PI + (i % 3 - 1) * 0.12);
    map.lines.push({ pts: [[x, z], [x + 0.1, z]], width: 1.8, color: '#e8c24a' });
  });
  for (const x of [384.6, 400.4]) { B.setFrame(x, 0, 37.7, 0); B.chunkOverride = 'wmtb'; deva(B, 0, 0, 0, Math.PI); B.collider(0, 1.3, 0, 0.9, 2.6, 1, { walkable: false }); }
  nameBoard(B); hall(B); ubosot(B); spire(B);
  B.setFrame(0, 0, 0, 0); map.polys.push({ pts: [[372, 96.2], [376.8, 96.2], [376.8, 101], [372, 101]], color: '#e8c24a' });
  // the low white wall round the ubosot, open in the east and in the west
  B.chunkOverride = 'wmt4'; const { x0, x1, z0, z1 } = WALL, gap = 3.2, mz = UBOSOT.z;
  for (const z of [z0, z1]) lowWall(B, [x0, z], [x1, z], MT.white, 4, 0.8, true);
  for (const x of [x0, x1]) { lowWall(B, [x, z0], [x, mz - gap], MT.white, 4, 0.8, true); lowWall(B, [x, mz + gap], [x, z1], MT.white, 4, 0.8, true); }
  map.lines.push({ pts: [[x0, z0], [x1, z0], [x1, z1], [x0, z1], [x0, z0]], width: 0.7, color: '#ffffff' });
  // the monks' side, and the grey wall along the lane
  house(B, { x: 342, z: 62.5, w: 17, d: 14, wall: MT.watBlue, rise: 2.8, up: true }); house(B, { x: 356.6, z: 64.5, w: 7, d: 15, along: 'z' });
  house(B, { x: 341, z: 98.5, w: 13, d: 23, along: 'z', rise: 2.6, k: 5 }); house(B, { x: 355.5, z: 90, w: 6.6, d: 5.4, rise: 1.4, k: 5 }); house(B, { x: 355.5, z: 107, w: 6.6, d: 5.6, rise: 1.4, k: 5 }); house(B, { x: 355.5, z: 98.4, w: 6.4, d: 10.6, along: 'z', rise: 0.7, k: 5, open: true, roof: MT.roofWhite });
  house(B, { x: 337, z: 127, w: 7, d: 22, along: 'z', k: 5 }); house(B, { x: 352, z: 126, w: 9, d: 9.5, k: 5, roof: MT.roofAsb, wall: MT.whiteWin });
  B.chunkOverride = 'wmt4'; lowWall(B, [331.3, 34], [331.3, 79.4], MT.concrete, 3.6, 0.7); lowWall(B, [331.3, 86.4], [331.3, 104], MT.concrete, 3.6, 0.7); lowWall(B, [331.3, 104], [331.3, 139], MT.concrete, 5, 0.7);
  map.lines.push({ pts: [[331.3, 34], [331.3, 79.4]], width: 0.6, color: '#d5d5d0' }, { pts: [[331.3, 86.4], [331.3, 139]], width: 0.6, color: '#d5d5d0' });
  // lamps along the bank
  for (const [x, z] of [[374, 52], [404.4, 51], [423.4, 60], [423.2, 88], [362, 82]]) { B.setFrame(x, 0, z, 0); B.cylinder(MT.metal, 0, 3, 0, 0.05, 0.08, 6, 7, { cast: true }); B.box(MT.darkGray, 0, 6.02, -0.4, 0.2, 0.08, 1, { cast: false }); B.collider(0, 2, 0, 0.2, 4, 0.2, { walkable: false }); }
  B.setFrame(0, 0, 0, 0); B.chunkOverride = null;
  G.world.spots.temple = { sign: SIGN, yard: [388, 26], row: ROW, ubosot: UBOSOT, polys: [YARD, DRIVE, YARD2, WALK, WALK2, ROUND, APRON, [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]] };
}

// Trees: a dense row behind the pillars in the west, a few on the bank, the wood in the east and south
export function templeTrees(veg) {
  const R = rng(451);
  for (let x = 334; x < 384; x += 4.4) veg.add('round', x + R.range(-0.8, 0.8), 46 + R.range(-1.2, 1.6), R.range(0.85, 1.15)); for (let x = 336; x < 372; x += 6) veg.add('round', x + R.range(-1, 1), 50.5 + R.range(-0.8, 0.8), R.range(0.9, 1.1));
  for (const [x, z, k] of [[408.4, 49, 0.72], [425.5, 52, 0.9], [336, 76, 1.2], [346, 75, 0.8], [354, 76.5, 0.7], [361.6, 119.5, 0.8], [343, 143, 1.1]]) veg.add('round', x, z, k);
  for (let i = 0; i < 46; i++) { const x = R.range(427, 470), z = R.range(54, 142); veg.add(R.chance(0.5) ? 'round' : 'rubber', x, z, R.range(0.9, 1.35)); }
  for (let i = 0; i < 40; i++) { const x = R.range(334, 440), z = R.range(143, 172); veg.add(R.chance(0.6) ? 'round' : 'rubber', x, z, R.range(0.9, 1.3)); }
  for (const x of [373, 378, 383, 402, 407]) for (const z of [90, 108]) if (R.chance(0.7)) veg.add('bush', x, z, 0.8); for (const [x, z] of [[411.6, 56], [411.8, 61], [411.6, 66], [411.8, 71], [424.6, 92], [425.4, 106], [417, 108.4]]) veg.add('bush', x, z, R.range(0.8, 1.1));
}
