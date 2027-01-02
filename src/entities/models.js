// What the vehicles look like: motorbikes, cars, pickups and lorries, put together from simple shapes.
// How they drive is in vehicle.js. In a vehicle's frame x is to its left, y up and z ahead.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMat } from '../world/builder.js';
import { FONT } from '../world/textures.js';
import { rng } from '../core/util.js';

let vmatC = null;
export const vmatF = () => vmatC || (vmatC = litMat({ vertexColors: true }, { roughness: 0.38, metalness: 0.25 }));

// paint whose colour comes from the material: the player's own vehicles, which อิฐ paints over (buildOwn, below)
export const PAINT = '#fffffe';
// (corners are shared between triangles: a quarter of the memory, which a phone has little of)
export function colored(g, color) {
  if (!g.index) g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i));
  g.deleteAttribute('uv');
  const c = new THREE.Color(color);
  const n = g.attributes.position.count;
  const col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const k = 0.9 + 0.1 * (g.attributes.normal.getY(i) * 0.5 + 0.5); col[i * 3] = c.r * k; col[i * 3 + 1] = c.g * k; col[i * 3 + 2] = c.b * k; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.paint = color === PAINT;
  return g;
}
export function bx(list, color, sx, sy, sz, x, y, z, rx = 0) {
  const g = new THREE.BoxGeometry(sx, sy, sz);
  if (rx) g.rotateX(rx);
  g.translate(x, y, z);
  list.push(colored(g, color));
}
export function cyl(list, color, r, h, x, y, z, axis = 'x', seg = 10) {
  const g = new THREE.CylinderGeometry(r, r, h, seg);
  if (axis === 'x') g.rotateZ(Math.PI / 2);
  if (axis === 'z') g.rotateX(Math.PI / 2);
  g.translate(x, y, z);
  list.push(colored(g, color));
}

// A side view [z, y] drawn out to a width, for a car that is not a box.
function prof(list, color, pts, w, x = 0, bevel = 0) {
  const s = new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(z, y)));
  const g = new THREE.ExtrudeGeometry(s, { depth: w - bevel * 2, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel * 0.6, bevelOffset: -bevel * 0.6, bevelSegments: 2 });
  g.translate(0, 0, -(w - bevel * 2) / 2); g.rotateY(-Math.PI / 2); g.translate(x, 0, 0); // (the drawing's x runs along +z)
  list.push(colored(g, color));
}

// A thin round bar from one place to another (forks, pipes, springs).
function bar(list, color, r, a, b, r1 = r, seg = 8) {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = d.length(), g = new THREE.CylinderGeometry(r1, r, l, seg);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.divideScalar(l)));
  g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  list.push(colored(g, color));
}
// A rounded body: rings [along, across, half the width, half the height] one behind the other, joined up and
// closed at both ends. axis 'z': along the vehicle (across: its height), 'y': upwards (across: how far ahead).
// e: 2 an ellipse, more: squarer. A fifth number lets the sides lean in: by how much the top is narrower
function loft(list, color, rings, axis = 'z', e = 2.5, n = 18) {
  const P = [], I = [], at = (r, a) => { const c = Math.cos(a), s = Math.sin(a), q = Math.sign(s) * Math.abs(s) ** (2 / e), u = r[2] * Math.sign(c) * Math.abs(c) ** (2 / e) * (1 - (r[4] || 0) * (q + 1) / 2), w = r[1] + r[3] * q; return axis === 'z' ? [u, w, r[0]] : [u, r[0], w]; };
  for (const r of rings) for (let i = 0; i < n; i++) P.push(...at(r, i / n * Math.PI * 2));
  const flip = (rings[1][0] > rings[0][0]) === (axis === 'z'), tri = (a, b, c) => (flip ? I.push(a, b, c) : I.push(a, c, b));
  for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n; tri(a, b, a + n); tri(b, b + n, a + n); }
  for (const [j, d] of [[0, 1], [rings.length - 1, 0]]) { const r = rings[j], m = P.length / 3; P.push(...(axis === 'z' ? [0, r[1], r[0]] : [0, r[0], r[1]])); for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n; if (d) tri(m, b, a); else tri(m, a, b); } }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.setIndex(I); g.computeVertexNormals();
  list.push(colored(g, color));
}
// A small fat wheel with a cast rim, its axle along x.
function cast(r, w, color) {
  const P = [];
  cyl(P, '#17181a', r, w * 0.8, 0, 0, 0, 'x', 26); cyl(P, '#1f2023', r - 0.014, w, 0, 0, 0, 'x', 26);
  cyl(P, color, r * 0.66, w + 0.006, 0, 0, 0, 'x', 24); cyl(P, '#26282d', r * 0.55, w + 0.01, 0, 0, 0, 'x', 24); cyl(P, color, r * 0.2, w + 0.026, 0, 0, 0, 'x', 14);
  for (let i = 0; i < 5; i++) { const g = new THREE.BoxGeometry(w + 0.018, r * 0.44, 0.026); g.translate(0, r * 0.38, 0); g.rotateX(i / 5 * Math.PI * 2); P.push(colored(g, color)); }
  return mergeGeometries(P);
}
// A big thin wheel with a bright rim and wire spokes, its axle along x.
function wire(r, color) {
  const P = [], ring = (rad, tube, c, seg) => { const g = new THREE.TorusGeometry(rad, tube, seg, 30); g.rotateY(Math.PI / 2); P.push(colored(g, c)); };
  ring(r - 0.021, 0.021, '#141416', 7); ring(r - 0.047, 0.011, color, 5);
  cyl(P, color, 0.034, 0.1, 0, 0, 0, 'x', 10);
  for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2, s = i % 2 ? 1 : -1; bar(P, '#d9dde3', 0.0028, [s * 0.03, Math.cos(a) * 0.03, Math.sin(a) * 0.03], [0, Math.cos(a + s * 0.25) * (r - 0.05), Math.sin(a + s * 0.25) * (r - 0.05)], 0.0028, 4); }
  return mergeGeometries(P);
}

const K = '#15161a', SIL = '#cfd4db', GLASS = '#10161e', LAMP = '#f3f7ff', RED = '#c0181c', AMBER = '#ff9a2a', PLATE = '#f4f4f0';
// the body of a car: cross-sections [along, underside, top, half the width, how much its sides lean in], squarish and rounded at the edges
function hull(list, color, rings, e = 5) { loft(list, color, rings.map(([z, a, b, w, lean = 0]) => [z, (a + b) / 2, w, (b - a) / 2, lean]), 'z', e, 28); }
function egg(list, color, sx, sy, sz, x, y, z, rx = 0, seg = 16) { const g = new THREE.SphereGeometry(1, seg, 12); g.scale(sx, sy, sz); if (rx) g.rotateX(rx); g.translate(x, y, z); list.push(colored(g, color)); }
function line(list, color, r, pts) { for (let i = 1; i < pts.length; i++) bar(list, color, r, pts[i - 1], pts[i], r, 7); }
// A mudguard: part of a ring round a wheel, rounded across. h: how thick, w: half its width; from, turn: where it begins (0: right ahead, a quarter turn: on top) and how far it goes back
function guard(list, color, r, h, w, y, z, from = 0.62, turn = 2.42) {
  const rim = (q, a, b) => Array.from({ length: 11 }, (_, i) => { const t = (i / 10 - 0.5) * Math.PI; return new THREE.Vector2(q + Math.cos(t) * a, Math.sin(t) * b); }), out = rim(r, h, w);
  const g = new THREE.LatheGeometry([...out, ...rim(r - 0.005, h - 0.01, w - 0.008).reverse(), out[0]], 26, from, turn);
  g.rotateZ(Math.PI / 2); g.translate(0, y, z); list.push(colored(g, color));
}
// A wheel with a cast rim, its axle along x. k: how much of it is rim, n: spokes
function alloy(r, w, color, k = 0.68, n = 5, wide = 0.05, dark = '#0b0c0e') {
  const P = [];
  cyl(P, '#17181a', r, w * 0.86, 0, 0, 0, 'x', 28); cyl(P, '#1f2023', r - 0.014, w, 0, 0, 0, 'x', 28);
  cyl(P, color, r * k, w + 0.008, 0, 0, 0, 'x', 26); cyl(P, dark, r * k - 0.018, w + 0.012, 0, 0, 0, 'x', 26); cyl(P, color, r * 0.17, w + 0.026, 0, 0, 0, 'x', 12);
  for (let i = 0; i < n; i++) { const g = new THREE.BoxGeometry(w + 0.02, r * k * 0.9, wide); g.translate(0, r * k * 0.5, 0); g.rotateX(i / n * Math.PI * 2); P.push(colored(g, color)); }
  return mergeGeometries(P);
}
// A steel wheel with a bright cap.
function steel(r, w, color, cap = SIL) {
  const P = [];
  cyl(P, '#17181a', r, w * 0.86, 0, 0, 0, 'x', 26); cyl(P, '#1f2023', r - 0.014, w, 0, 0, 0, 'x', 26);
  cyl(P, color, r * 0.68, w + 0.008, 0, 0, 0, 'x', 24); cyl(P, '#2a2c30', r * 0.5, w + 0.012, 0, 0, 0, 'x', 24); cyl(P, cap, r * 0.4, w + 0.024, 0, 0, 0, 'x', 20); cyl(P, color, r * 0.15, w + 0.034, 0, 0, 0, 'x', 12);
  return mergeGeometries(P);
}

// ---- a car: hatchback or saloon. o: L half its length, w half its width; heights: nose, hood (at the windscreen), belt (under the
// windows), boot, roof; along it: A foot of the windscreen, R0 and R1 the ends of the roof, D foot of the rear window; ax axles, r wheels
function car(P, add, c, o) {
  const { L, w, nose, hood, belt, boot, roof, A, R0, R1, D, ax, r } = o, e = o.e || 5, [ta, tb, tc] = o.taper || [0.8, 0.915, 0.975], up = o.up || c, g = 0.83 * w, ln = o.lean ?? 0.14, mid = (R0 + R1) / 2, q = o.lift || 0;
  o.H = [[-L, 0.42 + q, boot - 0.2, w * ta], [-L + 0.06, 0.29 + q, boot - 0.06, w * tb], [-L + 0.2, 0.21 + q, boot - 0.005, w * tc], [D, 0.19 + q, boot + 0.01, w], [-0.2, 0.18 + q, belt, w], [A, 0.18 + q, hood, w], [ax, 0.19 + q, (hood + nose) / 2 + 0.03, w * 0.995], [L - 0.3, 0.2 + q, nose, w * tc], [L - 0.09, 0.25 + q, nose - 0.09, w * tb], [L, 0.38 + q, nose - 0.25, w * ta]]; o.E = e; hull(P, c, o.H, e);
  // the glass, the pillars and the roof
  hull(P, GLASS, [[R1 + 0.05, belt - 0.1, roof - 0.03, g, ln], [mid, belt - 0.1, roof - 0.02, g, ln], [R0, belt - 0.1, roof - 0.03, g, ln], [(A + R0) / 2, belt - 0.1, (hood + roof) / 2 + 0.03, g, ln * 0.6], [A - 0.02, belt - 0.1, hood + 0.02, g * 0.97]], 7);
  hull(P, up, [[D + 0.01, boot - 0.1, boot + 0.02, g * 0.97], [(D + R1) / 2, boot - 0.1, (boot + roof) / 2 + 0.05, g * 1.005, ln * 0.6], [R1 - 0.02, boot - 0.1, roof - 0.035, g * 1.007, ln], [R1 + 0.16, boot - 0.1, roof - 0.018, g * 1.007, ln]], 7);
  hull(P, GLASS, [[D + 0.045, boot - 0.05, boot + 0.055, g * 0.8], [(D + R1) / 2, boot - 0.05, (boot + roof) / 2 + 0.064, g * 0.8, ln * 0.6], [R1 - 0.03, boot, roof - 0.03, g * 0.78, ln]], 9);
  hull(P, up, [[R1 - 0.06, roof - 0.09, roof - 0.03, g * 0.8], [R1 + 0.12, roof - 0.09, roof, g * 0.885], [mid, roof - 0.09, roof + 0.012, g * 0.895], [R0 - 0.1, roof - 0.09, roof, g * 0.885], [R0 + 0.06, roof - 0.09, roof - 0.03, g * 0.8]], 4);
  for (const m of o.posts || [mid]) hull(P, K, [[m - 0.06, belt - 0.08, roof - 0.04, g * 1.006, ln], [m + 0.03, belt - 0.08, roof - 0.04, g * 1.006, ln]], 7);
  for (const s of [-1, 1]) {
    bar(P, up, 0.03, [s * g * 0.93, hood - 0.01, A - 0.02], [s * g * 0.85, roof - 0.05, R0 + 0.03], 0.026);
    bx(P, o.trim || K, 0.012, 0.022, A - D - 0.55, s * g * 0.995, belt + 0.012, (A + D) / 2 + 0.05);
    // mirror, handles, the edges of the doors, the sill
    egg(P, up, 0.1, 0.066, 0.06, s * (w + 0.06), hood + 0.07, A - 0.3); egg(P, '#8fa0ae', 0.08, 0.05, 0.01, s * (w + 0.06), hood + 0.07, A - 0.356);
    for (const z of [A - 0.16, mid - 0.02, D + 0.42]) if (z > -ax + r * 0.4) bx(P, K, 0.012, 0.52, 0.012, s * (w - 0.002), 0.55, z);
    for (const z of [mid + 0.16, D + 0.55]) bx(P, o.trim || K, 0.03, 0.026, 0.15, s * (w + 0.002), belt - 0.17, z);
    bx(P, K, 0.03, 0.09, 2 * ax - 2 * r - 0.1, s * (w - 0.012), 0.21 + q, 0);
    for (const z of [ax, -ax]) { cyl(P, K, r + 0.032, 0.05, s * (w - 0.02), r + 0.044, z, 'x', 28); add(alloy(r, 0.2, ...(o.rim || ['#c3c8cf'])), s * (w - 0.085), r, z); }
  }
}
// what sits on a modern car's face and tail. o as above; look: the height of its grille and so on
function face(P, o, { grille = 0.16, chrome = K, tall = false } = {}) {
  const { L, w, nose, boot } = o, u = o.lift || 0;
  for (const s of [-1, 1]) {
    egg(P, LAMP, 0.19, 0.055, 0.17, s * w * 0.69, nose - 0.135, L - 0.17, 0.25); egg(P, '#8ea5bb', 0.085, 0.032, 0.08, s * w * 0.66, nose - 0.142, L - 0.067, 0.25);
    egg(P, K, 0.11, 0.05, 0.05, s * w * 0.68, 0.37 + u, L - 0.075); egg(P, '#fff3cf', 0.035, 0.035, 0.03, s * w * 0.68, 0.37 + u, L - 0.035);
    if (tall) { egg(P, RED, 0.1, 0.13, 0.085, s * w * 0.77, boot - 0.2, -L + 0.085, -0.1); egg(P, '#ff9d8f', 0.045, 0.03, 0.04, s * w * 0.75, boot - 0.25, -L + 0.025); } else { egg(P, RED, 0.2, 0.07, 0.11, s * w * 0.66, boot - 0.19, -L + 0.08); egg(P, '#ffb0a4', 0.06, 0.028, 0.04, s * w * 0.55, boot - 0.195, -L + 0.012); }
    egg(P, RED, 0.07, 0.022, 0.03, s * w * 0.72, 0.36 + u, -L + 0.045);
  }
  bx(P, K, w * 0.92, grille, 0.1, 0, nose - 0.32, L - 0.045); bx(P, chrome, w * 0.98, 0.022, 0.09, 0, nose - 0.32 + grille / 2, L - 0.035); bx(P, chrome, w * 0.86, 0.014, 0.1, 0, nose - 0.32, L - 0.04);
  bx(P, K, w * 1.0, 0.09, 0.08, 0, 0.35 + u, L - 0.045); bx(P, PLATE, 0.42, 0.11, 0.015, 0, 0.47 + u, L + 0.006);
  bx(P, K, w * 1.2, 0.1, 0.08, 0, 0.33 + u, -L + 0.07); bx(P, PLATE, 0.42, 0.11, 0.015, 0, tall ? 0.62 + u : boot - 0.34, -L - 0.004); bx(P, chrome, 0.5, 0.02, 0.03, 0, (tall ? 0.62 + u : boot - 0.34) + 0.075, -L + 0.004);
  if (!o.bare) bar(P, SIL, 0.028, [-w * 0.62, 0.24, -L + 0.25], [-w * 0.62, 0.24, -L + 0.02], 0.028, 12);
}

// ---- a pickup. cab: where its cabin ends (the longer, the more doors); the bed follows as far as -L
function truck(P, add, c, o) {
  const { L, w, nose, hood, belt, roof, A, R0, cab, ax, r } = o, bed = cab - 0.05, len = L + bed, zb = (bed - L) / 2, g = 0.85 * w, ln = 0.13, R1 = cab + 0.14, mid = (R0 + R1) / 2, sill = 0.42;
  o.H = [[cab, sill, belt, w * 0.985], [A, sill, hood, w], [ax, sill + 0.02, (hood + nose) / 2 + 0.03, w], [L - 0.28, sill + 0.03, nose, w * 0.975], [L - 0.08, sill + 0.06, nose - 0.06, w * 0.93], [L, sill + 0.14, nose - 0.18, w * 0.85]]; o.E = o.e || 6; hull(P, c, o.H, o.E);
  hull(P, GLASS, [[cab + 0.02, belt - 0.1, roof - 0.12, g * 0.98, ln], [R1, belt - 0.1, roof - 0.03, g, ln], [R0, belt - 0.1, roof - 0.03, g, ln], [(A + R0) / 2, belt - 0.1, (hood + roof) / 2 + 0.03, g, ln * 0.6], [A - 0.02, belt - 0.1, hood + 0.02, g * 0.97]], 7);
  hull(P, c, [[cab, roof - 0.1, roof - 0.04, g * 0.83], [R1, roof - 0.1, roof, g * 0.885], [mid, roof - 0.1, roof + 0.012, g * 0.895], [R0 - 0.1, roof - 0.1, roof, g * 0.885], [R0 + 0.07, roof - 0.1, roof - 0.035, g * 0.8]], 4);
  for (const z of o.posts || [mid]) hull(P, c, [[z - 0.05, belt - 0.08, roof - 0.04, g * 1.008, ln], [z + 0.05, belt - 0.08, roof - 0.04, g * 1.008, ln]], 7);
  hull(P, c, [[cab - 0.005, belt - 0.08, belt + 0.12, g * 0.99], [cab + 0.07, belt - 0.08, roof - 0.05, g * 1.006, ln]], 7); bx(P, GLASS, g * 1.4, 0.26, 0.03, 0, belt + 0.27, cab + 0.012, 0.12);
  // the bed: a floor, its walls and the tailgate, dark inside
  const top = o.side || belt - 0.02, h = top - 0.5;
  bx(P, '#25272b', 2 * w - 0.12, 0.06, len - 0.04, 0, 0.66, zb); bx(P, c, 2 * w - 0.1, h, 0.05, 0, 0.5 + h / 2, bed - 0.025); bx(P, c, 2 * w - 0.08, h - 0.04, 0.06, 0, 0.53 + h / 2, -L + 0.03); bx(P, '#1f2125', 2 * w - 0.2, h - 0.12, 0.012, 0, 0.6 + h / 2, -L + 0.066);
  for (const s of [-1, 1]) {
    hull(P, c, [[-L, 0.5, top, 0.045], [bed, 0.5, top, 0.045]], 6); P.at(-1).translate(s * (w - 0.045), 0, 0); bx(P, '#1f2125', 0.012, h - 0.16, len - 0.08, s * (w - 0.096), 0.6 + h / 2, zb); bx(P, K, 0.075, 0.022, len, s * (w - 0.045), top + 0.004, zb);
    bar(P, c, 0.034, [s * g * 0.94, hood - 0.01, A - 0.02], [s * g * 0.85, roof - 0.05, R0 + 0.03], 0.03);
    egg(P, o.mirror || c, 0.12, 0.09, 0.06, s * (w + 0.1), hood + 0.11, A - 0.28); egg(P, '#8fa0ae', 0.095, 0.07, 0.01, s * (w + 0.1), hood + 0.11, A - 0.338);
    for (const z of [A - 0.12, ...(o.posts || [mid]).map((q) => q - 0.02)]) bx(P, K, 0.012, 0.5, 0.012, s * (w - 0.001), 0.76, z);
    for (const z of (o.posts || [mid])) bx(P, o.trim || K, 0.03, 0.03, 0.16, s * (w + 0.002), belt - 0.17, z + 0.16);
    bx(P, K, 0.16, 0.05, A - cab - 0.3, s * (w - 0.03), 0.37, (A + cab) / 2 - 0.05); // running board
    egg(P, RED, 0.05, 0.16, 0.05, s * (w - 0.06), top - 0.2, -L - 0.005); egg(P, '#ffb0a4', 0.04, 0.04, 0.05, s * (w - 0.06), top - 0.3, -L - 0.012);
    for (const z of [ax, -ax]) { cyl(P, K, r + 0.05, 0.06, s * (w - 0.022), r + 0.07, z, 'x', 28); add(o.steel ? steel(r, 0.24, o.steel) : alloy(r, 0.25, ...(o.rim || ['#c3c8cf', 0.66, 6, 0.06])), s * (w - 0.1), r, z); }
    egg(P, LAMP, 0.2, 0.09, 0.16, s * w * 0.75, nose - 0.13, L - 0.12, 0.1); egg(P, '#9fb4c8', 0.08, 0.05, 0.07, s * w * 0.72, nose - 0.13, L - 0.03); egg(P, K, 0.12, 0.07, 0.05, s * w * 0.7, 0.55, L - 0.04); egg(P, '#fff3cf', 0.045, 0.045, 0.03, s * w * 0.7, 0.55, L);
  }
  bx(P, K, w * 0.95, 0.24, 0.1, 0, nose - 0.18, L - 0.035); for (const y of [0.1, 0.18, 0.26]) bx(P, o.trim || '#8d949d', w * 0.95, 0.03, 0.11, 0, nose - y, L - 0.026);
  bx(P, K, w * 1.5, 0.13, 0.12, 0, 0.5, L - 0.03); bx(P, PLATE, 0.42, 0.12, 0.015, 0, 0.62, L + 0.02);
  bx(P, '#2a2c30', w * 1.9, 0.14, 0.16, 0, 0.5, -L - 0.06); bx(P, PLATE, 0.42, 0.12, 0.012, 0, 0.52, -L - 0.146); bx(P, K, 0.2, 0.05, 0.04, 0, top - 0.08, -L - 0.005); bx(P, '#24262a', 1.0, 0.16, 2 * L - 0.8, 0, 0.42, 0);
}
// heavy with bunches of oil palm, and a cage round them
function palms(P, w, L, bed, top) {
  const n = (i) => { const q = Math.sin(i * 127.1) * 43758.5453; return q - Math.floor(q); }, len = L + bed;
  for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) bar(P, '#50555c', 0.022, [s * (w - 0.05), top - 0.05, -L + 0.08 + i * (len - 0.16) / 3], [s * (w - 0.05), top + 0.62, -L + 0.08 + i * (len - 0.16) / 3]); for (const y of [0.3, 0.6]) bar(P, '#50555c', 0.02, [s * (w - 0.05), top + y, -L + 0.06], [s * (w - 0.05), top + y, bed - 0.06]); }
  for (const y of [0.3, 0.6]) bar(P, '#50555c', 0.02, [-w + 0.05, top + y, bed - 0.06], [w - 0.05, top + y, bed - 0.06]);
  for (let i = 0; i < 17; i++) { // each a dark spiky ball, its ripe side orange
    const k = i % 3 - 1, a = Math.floor(i / 3), x = k * 0.5 + (n(i) - 0.5) * 0.12, z = -L + 0.3 + a * (len - 0.6) / 5 + (n(i + 40) - 0.5) * 0.1, y = 0.86 + (k ? 0 : 0.2) + n(i + 80) * 0.1, t = n(i + 9) * 6;
    egg(P, i % 2 ? '#3a1812' : '#4a2016', 0.26, 0.22, 0.22, x, y, z, 0, 9);
    for (let j = 0; j < 5; j++) egg(P, j % 2 ? '#b5431a' : '#7a2413', 0.09, 0.07, 0.09, x + Math.cos(t + j * 1.26) * 0.16, y + 0.12 + (j % 2) * 0.05, z + Math.sin(t + j * 1.26) * 0.13, 0, 7);
    bar(P, '#7d8a3c', 0.035, [x, y + 0.1, z], [x + 0.06, y + 0.34, z + (n(i + 5) - 0.5) * 0.2], 0.028, 6);
  }
  bar(P, '#b9bec6', 0.018, [w - 0.16, top + 0.64, -L - 0.25], [w - 0.2, top + 0.66, bed + 1.5]); line(P, '#6d747d', 0.012, [[w - 0.2, top + 0.66, bed + 1.5], [w - 0.26, top + 0.7, bed + 1.66], [w - 0.4, top + 0.7, bed + 1.72]]); // the long pole with its hook
}

// ---- an underbone, as nearly everybody rides one. o.k: accents, o.slim: the older two-stroke, narrow and pointed
function underbone(P, F, add, c, o) {
  const m0 = o.slim ? 0.8 : 1, k2 = o.k2 || K;
  // leg shield, in two halves beside a dark middle; its inside
  loft(P, c, [[0.36, 0.36, 0.09 * m0, 0.04], [0.45, 0.4, 0.17 * m0, 0.052], [0.58, 0.43, 0.215 * m0, 0.056], [0.72, 0.442, 0.205 * m0, 0.054], [0.85, 0.43, 0.15 * m0, 0.05], [0.93, 0.415, 0.085, 0.044]], 'y', 2.4, 22);
  loft(P, k2, [[0.38, 0.33, 0.08 * m0, 0.03], [0.48, 0.362, 0.15 * m0, 0.036], [0.62, 0.388, 0.185 * m0, 0.038], [0.76, 0.395, 0.17 * m0, 0.036], [0.88, 0.385, 0.11 * m0, 0.034]], 'y', 2.4, 18);
  loft(P, k2, [[0.5, 0.455, 0.05, 0.05], [0.62, 0.468, 0.062, 0.052], [0.76, 0.468, 0.055, 0.05], [0.86, 0.45, 0.035, 0.044]], 'y', 2.4, 14);
  // round the handlebar, with the headlamp
  if (o.slim) { loft(P, c, [[0.26, 0.985, 0.05, 0.03], [0.34, 0.995, 0.1, 0.05], [0.44, 0.985, 0.118, 0.062], [0.53, 0.96, 0.1, 0.056], [0.58, 0.94, 0.06, 0.036]], 'z', 3.4, 20); bx(P, LAMP, 0.15, 0.062, 0.05, 0, 0.955, 0.553, -0.35); bx(P, '#3a4048', 0.17, 0.012, 0.1, 0, 1.012, 0.53, 0.3); }
  else { loft(P, c, [[0.27, 0.985, 0.05, 0.03], [0.34, 1.0, 0.105, 0.052], [0.44, 0.995, 0.135, 0.07], [0.53, 0.975, 0.125, 0.07], [0.59, 0.955, 0.085, 0.05]], 'z', 2.5, 22); egg(P, LAMP, 0.105, 0.052, 0.04, 0, 0.965, 0.572, -0.3); egg(P, '#9fb4c8', 0.045, 0.035, 0.03, 0, 0.965, 0.592, -0.3); }
  bx(P, K, 0.13, 0.014, 0.07, 0, 1.052, 0.36, 0.25);
  // the bone, the side covers, the tail and the seat
  loft(P, k2, [[0.4, 0.64, 0.05, 0.06], [0.24, 0.53, 0.062, 0.08], [0.06, 0.5, 0.072, 0.1], [-0.1, 0.53, 0.085, 0.13]], 'z', 2.6, 16);
  const lift = o.slim ? 0.03 : 0;
  loft(P, c, [[0.06, 0.55, 0.05, 0.05], [0.0, 0.565, 0.085, 0.085], [-0.18, 0.6, 0.115, 0.095], [-0.4, 0.645 + lift * 0.5, 0.122, 0.082], [-0.62, 0.695 + lift, 0.105, 0.062], [-0.82, 0.735 + lift * 1.6, 0.075, 0.045], [-0.93, 0.755 + lift * 2, 0.045, 0.03]], 'z', 2.5, 20);
  loft(P, K, [[0.1, 0.665, 0.06, 0.02], [0.03, 0.692, 0.1, 0.034], [-0.16, 0.71, 0.12, 0.042], [-0.32, 0.728, 0.126, 0.044], [-0.52, 0.765, 0.122, 0.042], [-0.7, 0.79, 0.1, 0.034], [-0.78, 0.798, 0.065, 0.022]], 'z', 2.7, 18);
  // engine, gearbox, step-through
  bx(P, '#4a4e55', 0.2, 0.16, 0.26, 0, 0.32, -0.02); cyl(P, '#8a9099', 0.078, 0.23, 0, 0.32, -0.04, 'x', 16); bar(P, '#8a9099', 0.056, [0, 0.34, 0.08], [0, 0.385, 0.28], 0.05, 12); for (let i = 0; i < 4; i++) bar(P, '#33363c', 0.064, [0, 0.35 + i * 0.008, 0.13 + i * 0.035], [0, 0.352 + i * 0.008, 0.138 + i * 0.035], 0.064, 12);
  bx(P, k2, 0.05, 0.09, 0.42, 0.095, 0.31, -0.36, -0.05); // chain case
  guard(P, K, 0.315, 0.028, 0.055, 0.3, -0.58, 1.1, 2.1);
  bx(P, K, 0.13, 0.2, 0.014, 0, 0.55, -0.92, 0.42); bx(P, PLATE, 0.15, 0.11, 0.008, 0, 0.545, -0.935, 0.42);
  egg(P, '#d81c1c', 0.075, 0.032, 0.026, 0, 0.745 + lift * 1.8, -0.935);
  for (const m of [-1, 1]) {
    // forks, swing arm, springs
    bar(F, SIL, 0.017, [m * 0.066, 0.6, 0.55], [m * 0.066, 0.3, 0.68]); bar(F, K, 0.026, [m * 0.066, 0.5, 0.597], [m * 0.066, 0.3, 0.68], 0.022); bar(P, K, 0.02, [m * 0.066, 0.86, 0.45], [m * 0.066, 0.58, 0.565]);
    bar(P, K, 0.017, [m * 0.075, 0.32, -0.12], [m * 0.078, 0.3, -0.58]); bar(P, SIL, 0.011, [m * 0.118, 0.62, -0.46], [m * 0.1, 0.32, -0.56]); bar(P, o.spring || K, 0.025, [m * 0.116, 0.58, -0.473], [m * 0.106, 0.42, -0.527], 0.025, 10);
    // handlebar, grips, levers, mirrors, lamps
    bar(P, K, 0.013, [m * 0.08, 0.995, 0.36], [m * 0.24, 1.01, 0.315]); bar(P, K, 0.019, [m * 0.19, 1.004, 0.33], [m * 0.315, 1.012, 0.29]); bar(P, SIL, 0.0065, [m * 0.18, 1.0, 0.385], [m * 0.3, 1.008, 0.345]);
    line(P, K, 0.0065, [[m * 0.17, 1.01, 0.34], [m * 0.21, 1.1, 0.35], [m * 0.24, 1.15, 0.35]]); egg(P, K, 0.055, 0.038, 0.016, m * 0.262, 1.175, 0.352); egg(P, '#aebfce', 0.047, 0.031, 0.006, m * 0.262, 1.175, 0.34);
    egg(P, AMBER, 0.04, 0.02, 0.022, m * 0.135 * m0, 0.795, 0.487); egg(P, AMBER, 0.03, 0.017, 0.022, m * 0.085, 0.72 + lift * 1.6, -0.885);
    bar(P, SIL, 0.011, [m * 0.09, 0.27, 0.0], [m * 0.21, 0.27, 0.02]); bar(P, K, 0.014, [m * 0.15, 0.272, 0.01], [m * 0.215, 0.272, 0.021]); bar(P, SIL, 0.009, [m * 0.1, 0.33, -0.33], [m * 0.18, 0.33, -0.33]);
    line(P, SIL, 0.009, [[m * 0.1, 0.79, -0.62], [m * 0.108, 0.83 + lift, -0.76], [m * 0.085, 0.84 + lift, -0.87], [0, 0.842 + lift, -0.895]]); // grab rail
    // stripes: along the side covers, down the shield
    line(P, o.k || SIL, 0.009, [[m * 0.108, 0.575, -0.06], [m * 0.128, 0.62, -0.28], [m * 0.123, 0.67 + lift * 0.6, -0.5], [m * 0.095, 0.715 + lift * 1.2, -0.74]]); if (o.slim) line(P, '#f2f4ee', 0.008, [[m * 0.112, 0.6, -0.08], [m * 0.131, 0.645, -0.28], [m * 0.123, 0.695, -0.5]]);
    line(P, o.k || SIL, 0.009, [[m * 0.15 * m0, 0.5, 0.462], [m * 0.175 * m0, 0.62, 0.482], [m * 0.13 * m0, 0.76, 0.492]]);
  }
  guard(F, c, 0.325, 0.03, 0.058, 0.3, 0.68, 0.75, 2.1); // front mudguard
  // the exhaust along the right side
  bar(P, '#8a9099', 0.018, [-0.05, 0.31, 0.29], [-0.11, 0.2, 0.12]); bar(P, '#8a9099', 0.018, [-0.11, 0.2, 0.12], [-0.13, 0.24, -0.18]);
  if (o.bare) { /* (pipes, below) */ } else if (o.slim) { bar(P, SIL, 0.022, [-0.13, 0.24, -0.18], [-0.145, 0.3, -0.42], 0.052, 14); bar(P, SIL, 0.052, [-0.145, 0.3, -0.42], [-0.155, 0.37, -0.68], 0.034, 14); bar(P, K, 0.03, [-0.155, 0.37, -0.68], [-0.16, 0.41, -0.86], 0.03, 12); }
  else { bar(P, K, 0.03, [-0.13, 0.24, -0.18], [-0.145, 0.29, -0.4], 0.05, 14); bar(P, K, 0.05, [-0.145, 0.29, -0.4], [-0.158, 0.375, -0.8], 0.055, 14); bar(P, SIL, 0.056, [-0.151, 0.318, -0.5], [-0.156, 0.355, -0.7], 0.059, 14); bar(P, '#0c0c0e', 0.03, [-0.158, 0.374, -0.795], [-0.1585, 0.378, -0.812], 0.03, 12); }
  for (const z of [0.68, -0.58]) { cyl(P, '#9aa1aa', 0.075, 0.09, 0, 0.3, z, 'x', 16); add(o.wire ? wire(0.3, o.rim || SIL) : alloy(0.3, 0.075, o.rim || SIL, 0.82, 5, 0.034, '#1f2126'), 0, 0.3, z); }
}

// ---- two dolls, for น้องกิต's car: a round blue cat with a bell, a white one with a red bow. (x, y, z): where they sit, looking ahead
function dolls(P, x, y, z, s = 1) {
  const B = '#2b8fe0', W = '#fbfbf7', at = (q, c, a, b, d, u, v, w) => egg(P, c, a * s, b * s, d * s, q * x + u * s, y + v * s, z + w * s, 0, 14);
  at(1, B, 0.1, 0.095, 0.085, 0, 0.09, 0); at(1, W, 0.075, 0.07, 0.05, 0, 0.09, 0.045); at(1, B, 0.125, 0.115, 0.115, 0, 0.255, 0); at(1, W, 0.1, 0.085, 0.06, 0, 0.24, 0.066);
  at(1, RED, 0.092, 0.016, 0.082, 0, 0.165, 0.004); at(1, '#f5c92a', 0.022, 0.022, 0.018, 0, 0.152, 0.09); at(1, '#e0232a', 0.018, 0.018, 0.018, 0, 0.268, 0.128); bx(P, '#22242a', 0.004 * s, 0.05 * s, 0.004 * s, x, y + 0.225 * s, z + 0.126 * s);
  for (const m of [-1, 1]) { at(1, W, 0.026, 0.034, 0.014, m * 0.028, 0.318, 0.1); at(1, K, 0.009, 0.013, 0.008, m * 0.02, 0.314, 0.114); at(1, B, 0.034, 0.055, 0.034, m * 0.105, 0.11, 0.03); at(1, W, 0.032, 0.032, 0.032, m * 0.122, 0.065, 0.055); at(1, W, 0.045, 0.03, 0.055, m * 0.058, 0.018, 0.07); }
  at(-1, '#d9343c', 0.092, 0.1, 0.08, 0, 0.09, 0); at(-1, W, 0.135, 0.105, 0.105, 0, 0.25, 0); at(-1, '#f5c92a', 0.013, 0.009, 0.009, 0, 0.232, 0.106);
  for (const m of [-1, 1]) { at(-1, W, 0.034, 0.05, 0.028, m * 0.088, 0.34, 0); at(-1, K, 0.01, 0.015, 0.008, m * 0.052, 0.25, 0.098); at(-1, '#d9343c', 0.032, 0.05, 0.032, m * 0.098, 0.11, 0.03); at(-1, W, 0.03, 0.03, 0.03, m * 0.115, 0.065, 0.055); at(-1, W, 0.042, 0.03, 0.055, m * 0.052, 0.018, 0.07); at(-1, '#e0232a', 0.034, 0.028, 0.016, -0.088 + m * 0.034, 0.35, 0.03); }
  at(-1, '#e0232a', 0.014, 0.014, 0.016, -0.088, 0.35, 0.036);
}

// All of a kind and a colour share their shapes. trim: { rim, load, dolls … }, what one has that others of its kind have not
const MODELS = new Map();
export function buildModel(kind, color, trim = {}) {
  const key = [kind, color, trim.rim || '', trim.load || '', trim.id || ''].join(' ');
  let s = MODELS.get(key);
  if (!s) MODELS.set(key, s = shapes(kind, color, trim));
  const g = new THREE.Group(), mesh = (geo) => { const m = new THREE.Mesh(geo, vmatF()); m.castShadow = true; g.add(m); return m; };
  // (the wheel is turned about the upright first and rolls about its own axle: the other way round it wobbles)
  const wheels = s.wheels.map(([geo, x, y, z]) => { const m = mesh(geo); m.position.set(x, y, z); m.rotation.order = 'YXZ'; return m; });
  // what turns with the front wheel of a motorbike: fork and mudguard
  let front = null; if (s.front) { front = mesh(s.front); front.position.copy(wheels[0].position); front.rotation.order = 'YXZ'; }
  // parked vehicles draw everything as one mesh (fewer draw calls)
  const body = mesh(s.body), full = mesh(s.full); full.visible = false;
  return { group: g, wheels, front, body, full };
}

function shapes(kind, color, trim) {
  const P = [], F = []; let O = null; // the body; what turns with the front wheel; its measures
  const wheels = [], add = (geo, x, y, z) => wheels.push([geo, x, y, z]);
  const addWheel = (x, y, z, r, w) => { const g = new THREE.CylinderGeometry(r, r, w, 18); g.rotateZ(Math.PI / 2); add(colored(g, '#1b1b1d'), x, y, z); };
  let raise = 0; // (thin tyres must not sink into the road)
  if (kind === 'bike') { // เวฟ 110i (user)
    underbone(P, F, add, color, { k: color === '#e8e8e8' ? '#c0392b' : color === '#111111' ? '#c0392b' : '#e9edf2', rim: '#c9ced6' });
  } else if (kind === 'crystal') { // ไข่โอ้ต's (user): an old two-stroke, green
    underbone(P, F, add, color, { slim: true, wire: true, rim: '#dfe3e8', k: '#ffd21f', k2: '#16301f', spring: '#ffd21f' }); raise = 0.035;
  } else if (kind === 'civic' || kind === 'civicx') { // (user) long and low, its roof runs down to the tail in one line; a bright wing across the grille from lamp to lamp, tail lamps like brackets
    const o = { L: 2.31, w: 0.9, nose: 0.83, hood: 0.94, belt: 0.95, boot: 1.02, roof: 1.42, A: 1.22, R0: 0.3, R1: -0.86, D: -1.86, ax: 1.35, r: 0.32, taper: [0.84, 0.93, 0.98], lean: 0.17, rim: trim.rim ? [trim.rim, 0.76, 5, 0.075, '#050506'] : ['#b9bec6', 0.75, 5, 0.06, '#1a1c20'] }, dark = !!trim.rim, wing = dark ? '#191b1f' : '#d7dbe1', { L, w } = o;
    O = o; if (kind === 'civicx') o.ax = 1.35, o.r = 0.33; car(P, add, color, o); { const g = 0.83 * w, z = o.R1; hull(P, GLASS, [[z - 0.62, 0.93, 1.03, g * 1.0], [z - 0.45, 0.93, 1.2, g * 1.013, 0.09], [z - 0.02, 0.9, 1.375, g * 1.018, 0.165], [z + 0.2, 0.9, 1.405, g * 1.02, 0.165]], 7); hull(P, K, [[z + 0.05, 0.9, 1.407, g * 1.023, 0.165], [z + 0.11, 0.9, 1.407, g * 1.023, 0.165]], 7); } // (a small window behind the back doors)
    o.bare = kind === 'civicx'; bx(P, K, w * 1.02, 0.12, 0.1, 0, 0.6, L - 0.05); bx(P, wing, w * 1.16, 0.05, 0.1, 0, 0.695, L - 0.035); bx(P, K, w * 1.1, 0.14, 0.09, 0, 0.36, L - 0.05); bx(P, PLATE, 0.42, 0.11, 0.015, 0, 0.45, L + 0.004); bx(P, K, w * 1.5, 0.03, 0.12, 0, 0.215, L - 0.12);
    for (const s of [-1, 1]) {
      egg(P, LAMP, 0.21, 0.046, 0.2, s * w * 0.72, 0.7, L - 0.18, 0.2); egg(P, '#8ea5bb', 0.08, 0.026, 0.09, s * w * 0.7, 0.695, L - 0.045, 0.2); bx(P, wing, 0.36, 0.016, 0.22, s * w * 0.7, 0.747, L - 0.17, 0.2);
      egg(P, K, 0.14, 0.075, 0.06, s * w * 0.76, 0.38, L - 0.1); egg(P, '#fff3cf', 0.035, 0.035, 0.03, s * w * 0.74, 0.38, L - 0.05);
      // the brackets: along the top, down the side, and in again
      bx(P, RED, 0.36, 0.045, 0.06, s * w * 0.6, 0.93, -L + 0.045); bx(P, RED, 0.05, 0.24, 0.1, s * w * 0.815, 0.82, -L + 0.07); bx(P, RED, 0.2, 0.04, 0.05, s * w * 0.72, 0.71, -L + 0.03); bx(P, '#5a0c10', 0.3, 0.13, 0.03, s * w * 0.63, 0.83, -L + 0.045);
      bx(P, K, 0.2, 0.09, 0.05, s * w * 0.68, 0.4, -L + 0.045); if (!o.bare) cyl(P, SIL, 0.035, 0.14, s * w * 0.58, 0.26, -L + 0.06, 'z', 12); bx(P, '#0f1013', 0.014, 0.02, 1.9, s * (w - 0.004), 0.72, -0.1);
    }
    bx(P, K, w * 1.3, 0.12, 0.07, 0, 0.32, -L + 0.06); bx(P, PLATE, 0.42, 0.11, 0.015, 0, 0.66, -L - 0.002); bx(P, wing, 0.52, 0.022, 0.03, 0, 0.745, -L + 0.004);
    if (dark) { bx(P, K, 1.18, 0.028, 0.2, 0, 1.135, -2.12, -0.05); for (const s of [-1, 1]) bx(P, K, 0.03, 0.09, 0.12, s * 0.46, 1.085, -2.1); } else bx(P, color, 1.1, 0.03, 0.12, 0, 1.035, -2.2, 0.12); // (a lip on the boot; the grey ones a small wing)
  } else if (kind === 'camry') {
    const o = { L: 2.42, w: 0.915, nose: 0.88, hood: 0.99, belt: 1.0, boot: 1.06, roof: 1.46, A: 1.12, R0: 0.3, R1: -1.0, D: -1.74, ax: 1.4, r: 0.33, rim: ['#b4bac3', 0.72, 10, 0.028], trim: '#c5cad1' };
    car(P, add, color, o); face(P, o, { grille: 0.2, chrome: '#d4d8de' });
  } else if (kind === 'vios') {
    const o = { L: 2.2, w: 0.86, nose: 0.86, hood: 0.98, belt: 0.99, boot: 1.06, roof: 1.47, A: 1.1, R0: 0.3, R1: -0.95, D: -1.6, ax: 1.28, r: 0.3, rim: ['#bfc4cc', 0.68, 6, 0.045] };
    car(P, add, color, o); face(P, o, { chrome: '#b9bec6' });
  } else if (kind === 'corolla') { // from the seventies and eighties: square, chrome all round, cream over brown
    const two = trim.low || '#7a5230', o = { L: 2.06, w: 0.8, nose: 0.86, hood: 0.92, belt: 0.93, boot: 0.93, roof: 1.37, A: 0.92, R0: 0.36, R1: -0.86, D: -1.28, ax: 1.2, r: 0.285, e: 9, taper: [0.95, 0.975, 0.99], lean: 0.12, up: trim.top || color, trim: SIL, rim: trim.rim ? [trim.rim, 0.76, 8, 0.03, '#26221c'] : ['#9aa0a8', 0.66, 3, 0.1, '#d5d9df'] };
    car(P, add, color, o);
    hull(P, two, [[-2.0, 0.3, 0.63, 0.795], [-1.9, 0.24, 0.63, 0.806], [1.9, 0.24, 0.63, 0.806], [2.0, 0.3, 0.63, 0.795]], 12);
    for (const s of [-1, 1]) {
      bx(P, SIL, 0.014, 0.02, 3.86, s * 0.806, 0.635, 0); cyl(P, SIL, 0.105, 0.04, s * 0.6, 0.7, 2.055, 'z', 20); cyl(P, '#fff6dc', 0.088, 0.05, s * 0.6, 0.7, 2.058, 'z', 20); cyl(P, SIL, 0.085, 0.04, s * 0.39, 0.7, 2.055, 'z', 18); cyl(P, '#fff6dc', 0.07, 0.05, s * 0.39, 0.7, 2.058, 'z', 18);
      bx(P, AMBER, 0.13, 0.05, 0.04, s * 0.66, 0.44, 2.075); bx(P, RED, 0.3, 0.11, 0.03, s * 0.55, 0.74, -2.06); bx(P, AMBER, 0.09, 0.11, 0.034, s * 0.68, 0.74, -2.06); bx(P, SIL, 0.33, 0.135, 0.02, s * 0.555, 0.74, -2.053);
      egg(P, SIL, 0.03, 0.05, 0.07, s * 0.78, 0.98, 1.32); bar(P, SIL, 0.008, [s * 0.74, 0.86, 1.32], [s * 0.78, 0.97, 1.32]); // mirrors out on the wings
    }
    bx(P, '#2a2620', 1.36, 0.19, 0.02, 0, 0.7, 2.052); for (let i = 0; i < 4; i++) bx(P, SIL, 0.6, 0.008, 0.03, 0, 0.635 + i * 0.043, 2.055);
    for (const m of [1, -1]) { bx(P, SIL, 1.58, 0.1, 0.09, 0, 0.42, m * 2.09); bx(P, K, 1.6, 0.025, 0.1, 0, 0.42, m * 2.094); bx(P, PLATE, 0.42, 0.11, 0.012, 0, m > 0 ? 0.32 : 0.62, m * (m > 0 ? 2.08 : 2.07)); }
    bar(P, SIL, 0.022, [-0.5, 0.24, -1.8], [-0.5, 0.24, -2.16], 0.022, 12);
    if (trim.dolls) { // น้องกิต's: a roof rack, a sun strip, whitewalls, and the two dolls on the bonnet and behind
      dolls(P, 0.42, 0.915, 1.12, 1.05); dolls(P, 0.3, 1.41, -0.3, 1.0);
      for (const s of [-1, 1]) { bar(P, SIL, 0.014, [s * 0.5, 1.45, 0.15], [s * 0.5, 1.45, -0.75]); for (const z of [0.1, -0.7]) bar(P, SIL, 0.012, [s * 0.5, 1.36, z], [s * 0.5, 1.45, z]); }
      for (const z of [0.15, -0.15, -0.45, -0.75]) bar(P, SIL, 0.011, [-0.5, 1.45, z], [0.5, 1.45, z]);
      for (const s of [-1, 1]) for (const z of [1.2, -1.2]) { const g = new THREE.TorusGeometry(0.235, 0.02, 6, 28); g.rotateY(Math.PI / 2); g.translate(s * 0.822, 0.285, z); P.push(colored(g, '#efe9da')); }
    }
  } else if (kind === 'kapo') { // กระป๊อ: a tiny lorry, its bed open: low flaps all round and nothing on it (user: no roof, no benches)
    const cream = '#f1ead2', w = 0.7, B0 = -1.72, B1 = 0.42, bl = B1 - B0, bm = (B0 + B1) / 2;
    hull(P, color, [[0.5, 0.36, 1.16, w], [1.3, 0.36, 1.16, w], [1.54, 0.38, 1.1, w * 0.985], [1.64, 0.46, 0.98, w * 0.93]], 8);
    hull(P, GLASS, [[0.52, 1.0, 1.72, w * 0.965, 0.07], [0.98, 1.0, 1.72, w * 0.965, 0.07], [1.3, 1.0, 1.42, w * 0.95, 0.04], [1.53, 1.0, 1.14, w * 0.94]], 8);
    hull(P, color, [[0.49, 1.62, 1.73, w * 0.88], [0.62, 1.62, 1.77, w * 0.915], [0.98, 1.62, 1.77, w * 0.91], [1.1, 1.62, 1.72, w * 0.86]], 5); hull(P, color, [[0.49, 1.0, 1.74, w * 0.97, 0.07], [0.58, 1.0, 1.74, w * 0.97, 0.07]], 8);
    bx(P, cream, 1.41, 0.1, 1.05, 0, 0.92, 1.0); bx(P, cream, 1.2, 0.1, 0.05, 0, 0.9, 1.634); bx(P, GLASS, 0.86, 0.3, 0.02, 0, 1.4, 0.482);
    bx(P, '#24262a', 0.8, 0.14, 3.1, 0, 0.42, 0); bx(P, '#4a4e54', 1.38, 0.06, bl, 0, 0.6, bm); for (let i = -3; i < 4; i++) bx(P, '#3b3f45', 0.05, 0.02, bl - 0.08, i * 0.17, 0.638, bm); // the floor and its ribs
    bx(P, color, 1.4, 0.36, 0.045, 0, 0.8, B1 - 0.02); bx(P, color, 1.4, 0.32, 0.045, 0, 0.78, B0 + 0.02); bx(P, cream, 1.43, 0.035, 0.06, 0, 0.95, B0 + 0.02); bx(P, SIL, 0.24, 0.03, 0.03, 0, 0.8, B0 - 0.01);
    bar(P, SIL, 0.018, [-0.62, 1.2, B1], [0.62, 1.2, B1]); // (what a ladder leans on, behind the cabin)
    for (const s of [-1, 1]) {
      bx(P, color, 0.045, 0.32, bl, s * 0.68, 0.78, bm); bx(P, cream, 0.06, 0.035, bl + 0.02, s * 0.68, 0.95, bm); for (const z of [B0 + 0.4, bm, B1 - 0.4]) bx(P, SIL, 0.02, 0.05, 0.11, s * 0.706, 0.66, z); for (const z of [B0 + 0.03, B1 - 0.03]) bx(P, K, 0.05, 0.36, 0.05, s * 0.69, 0.79, z);
      bar(P, SIL, 0.018, [s * 0.62, 0.96, B1], [s * 0.62, 1.2, B1]);
      bar(P, color, 0.03, [s * w * 0.9, 1.12, 1.5], [s * w * 0.86, 1.68, 1.0], 0.026); cyl(P, SIL, 0.105, 0.04, s * 0.45, 0.74, 1.625, 'z', 20); cyl(P, '#fff6dc', 0.088, 0.05, s * 0.45, 0.74, 1.63, 'z', 20); bx(P, AMBER, 0.1, 0.05, 0.05, s * 0.56, 0.58, 1.615);
      egg(P, K, 0.05, 0.09, 0.03, s * 0.82, 1.32, 1.36); bar(P, K, 0.009, [s * 0.68, 1.2, 1.4], [s * 0.8, 1.3, 1.36]); bx(P, K, 0.012, 0.6, 0.012, s * 0.7, 0.72, 0.62); bx(P, K, 0.03, 0.026, 0.13, s * 0.703, 0.84, 0.74);
      bx(P, RED, 0.14, 0.09, 0.03, s * 0.52, 0.5, B0 + 0.0); bx(P, AMBER, 0.07, 0.09, 0.032, s * 0.63, 0.5, B0 + 0.0); for (const z of [1.02, -1.0]) { cyl(P, K, 0.28, 0.05, s * 0.682, 0.31, z, 'x', 24); add(steel(0.26, 0.16, '#e8e4d6'), s * 0.625, 0.26, z); }
    }
    bx(P, '#2a2c30', 1.36, 0.1, 0.1, 0, 0.42, 1.66); bx(P, PLATE, 0.4, 0.11, 0.012, 0, 0.44, 1.715); bx(P, '#2a2c30', 1.34, 0.08, 0.05, 0, 0.5, B0 + 0.02); bx(P, PLATE, 0.36, 0.11, 0.012, 0, 0.5, B0 - 0.012);
  } else if (kind === 'pickup') { // two rows of seats
    truck(P, add, color, { L: 2.5, w: 0.93, nose: 1.04, hood: 1.14, belt: 1.16, roof: 1.78, A: 1.4, R0: 0.72, cab: -0.78, ax: 1.55, r: 0.38, posts: [0.12], rim: trim.rim ? [trim.rim, 0.66, 6, 0.07, '#060607'] : ['#c3c8cf', 0.66, 6, 0.07], trim: trim.rim ? '#26282c' : '#c3c8cf', mirror: trim.rim ? K : null });
  } else if (kind === 'wave125') { // what follows the player can buy (user; game/garage.js)
    underbone(P, F, add, color, { k: '#e9edf2', k2: '#22252b', bare: true });
  } else if (kind === 'yaris') { // a small hatchback
    const o = O = { L: 1.98, w: 0.855, nose: 0.87, hood: 1.0, belt: 1.0, boot: 1.04, roof: 1.49, A: 1.1, R0: 0.34, R1: -1.28, D: -1.74, ax: 1.27, r: 0.33, bare: true };
    car(P, add, color, o); face(P, o, { grille: 0.2, tall: true }); bx(P, color, 1.16, 0.03, 0.2, 0, 1.485, -1.42, 0.06); bx(P, K, 1.0, 0.02, 0.05, 0, 1.468, -1.5);
  } else if (kind === 'fourdoor') {
    const o = O = { L: 2.5, w: 0.93, nose: 1.05, hood: 1.15, belt: 1.17, roof: 1.79, A: 1.4, R0: 0.72, cab: -0.78, ax: 1.55, r: 0.38, posts: [0.12], trim: '#c3c8cf' };
    truck(P, add, color, o); for (const s of [-1, 1]) bar(P, '#24262a', 0.032, [s * 0.66, 1.16, -1.45], [s * 0.58, 1.66, -0.95]); bar(P, '#24262a', 0.032, [-0.58, 1.66, -0.95], [0.58, 1.66, -0.95]); // (a bar over the bed)
  } else if (kind === 'fortuner') { // tall, seven seats
    const o = O = { L: 2.4, w: 0.93, nose: 1.06, hood: 1.18, belt: 1.19, boot: 1.2, roof: 1.82, A: 1.26, R0: 0.62, R1: -1.78, D: -2.16, ax: 1.4, r: 0.38, lift: 0.17, posts: [-0.16, -1.08], trim: '#c3c8cf', lean: 0.12, bare: true };
    car(P, add, color, o); face(P, o, { grille: 0.24, chrome: '#d4d8de', tall: true });
    for (const s of [-1, 1]) { bar(P, '#c3c8cf', 0.018, [s * 0.62, 1.87, 0.3], [s * 0.62, 1.87, -1.6]); for (const z of [0.3, -0.65, -1.6]) bar(P, '#c3c8cf', 0.014, [s * 0.62, 1.79, z], [s * 0.62, 1.87, z]); bx(P, '#24262a', 0.16, 0.05, 1.7, s * 0.9, 0.36, 0); }
    bx(P, color, 1.2, 0.035, 0.24, 0, 1.83, -1.86, 0.08); bx(P, '#c3c8cf', 0.9, 0.05, 0.03, 0, 1.06, -2.41); bx(P, '#2a2c30', 1.5, 0.12, 0.1, 0, 0.5, 2.36);
  } else if (kind === 'porsche') { // low and round, its engine behind
    const o = O = { L: 2.26, w: 0.93, nose: 0.76, hood: 0.87, belt: 0.89, boot: 0.93, roof: 1.3, A: 1.02, R0: 0.22, R1: -0.5, D: -1.72, ax: 1.22, r: 0.33, taper: [0.74, 0.88, 0.97], taper2: [0.78, 0.91, 0.98], lean: 0.2, e: 4, posts: [-0.52], cw: 0.34, bare: true }, { L, w } = o;
    car(P, add, color, o);
    for (const s of [-1, 1]) {
      cyl(P, color, 0.118, 0.3, s * w * 0.68, 0.655, L - 0.2, 'z', 26); cyl(P, K, 0.104, 0.304, s * w * 0.68, 0.655, L - 0.2, 'z', 24); cyl(P, LAMP, 0.094, 0.308, s * w * 0.68, 0.655, L - 0.2, 'z', 24); cyl(P, '#8ea5bb', 0.04, 0.314, s * w * 0.68, 0.655, L - 0.2, 'z', 16);
      bx(P, K, 0.34, 0.12, 0.08, s * 0.5, 0.35, L - 0.04); bx(P, AMBER, 0.22, 0.02, 0.05, s * 0.52, 0.435, L - 0.02); bx(P, K, 0.05, 0.16, 0.3, s * (w - 0.006), 0.66, -1.62);
      for (let i = 0; i < 2; i++) cyl(P, '#0f1013', 0.03, 0.02, s * (0.3 + i * 0.09), 0.3, -L - 0.01, 'z', 12);
    }
    bx(P, K, 0.5, 0.1, 0.06, 0, 0.33, L - 0.02); bx(P, PLATE, 0.42, 0.11, 0.015, 0, 0.47, L + 0.012); bx(P, K, 1.3, 0.03, 0.1, 0, 0.24, L - 0.05);
    bx(P, '#5a0c10', 1.44, 0.075, 0.08, 0, 0.72, -L + 0.02); bx(P, RED, 1.4, 0.03, 0.09, 0, 0.73, -L + 0.018); bx(P, PLATE, 0.42, 0.11, 0.012, 0, 0.52, -L - 0.006); bx(P, K, 1.35, 0.14, 0.08, 0, 0.31, -L + 0.05);
    for (let i = 0; i < 6; i++) bx(P, K, 0.86, 0.014, 0.03, 0, 0.952 + (i < 2 ? 0.006 : 0), -1.78 - i * 0.055); // air for the engine
    bx(P, color, 1.36, 0.035, 0.24, 0, 1.0, -2.1, -0.08); for (const s of [-1, 1]) bx(P, K, 0.04, 0.08, 0.14, s * 0.5, 0.96, -2.08); // the wing
  } else if (kind === 'harley') { // long and low, two cylinders in a V
    const gry = '#8a9099', dk = '#2a2d33'; add(alloy(0.31, 0.13, SIL), 0, 0.31, 0.84); add(alloy(0.31, 0.13, SIL), 0, 0.31, -0.72);
    tank(P, color); saddle(P, color);
    guard(P, color, 0.335, 0.035, 0.095, 0.31, -0.72, 0.95, 2.0); guard(F, color, 0.325, 0.03, 0.082, 0.31, 0.84, 0.7, 2.0);
    // frame, engine, gearbox
    for (const m of [-1, 1]) { line(P, K, 0.018, [[m * 0.04, 0.86, 0.48], [m * 0.1, 0.32, 0.38], [m * 0.1, 0.24, -0.2], [m * 0.1, 0.33, -0.72]]); bar(P, K, 0.018, [m * 0.07, 0.66, -0.3], [m * 0.1, 0.32, -0.72]); bar(P, SIL, 0.024, [m * 0.115, 0.6, -0.42], [m * 0.115, 0.32, -0.66], 0.024, 10); }
    bar(P, K, 0.02, [0, 0.88, 0.46], [0, 0.72, -0.3]); cyl(P, gry, 0.14, 0.2, 0, 0.37, 0.06, 'x', 22); cyl(P, SIL, 0.1, 0.25, 0, 0.37, 0.06, 'x', 20); bx(P, dk, 0.2, 0.2, 0.26, 0, 0.35, -0.16); cyl(P, SIL, 0.075, 0.24, 0, 0.36, -0.2, 'x', 18);
    for (const [z0, z1] of [[0.1, 0.27], [0.02, -0.15]]) { bar(P, gry, 0.066, [0, 0.45, z0], [0, 0.72, z1], 0.066, 14); for (let i = 0; i < 6; i++) { const t = 0.2 + i * 0.13; bar(P, i % 2 ? SIL : K, 0.088, [0, 0.45 + 0.27 * t, z0 + (z1 - z0) * t], [0, 0.45 + 0.27 * (t + 0.05), z0 + (z1 - z0) * (t + 0.05)], 0.088, 14); } bar(P, SIL, 0.07, [0, 0.71, z1 * 1.0], [0, 0.76, z1 + (z1 - z0) * 0.2], 0.06, 14); }
    cyl(P, SIL, 0.085, 0.07, -0.13, 0.6, 0.06, 'x', 20); cyl(P, K, 0.05, 0.075, -0.13, 0.6, 0.06, 'x', 16); bx(P, K, 0.05, 0.13, 0.5, 0.13, 0.35, -0.2); bx(P, SIL, 0.056, 0.05, 0.36, 0.13, 0.35, -0.2);
    // forks, lamp, the high handlebar
    for (const m of [-1, 1]) {
      bar(F, SIL, 0.026, [m * 0.098, 0.31, 0.84], [m * 0.098, 0.62, 0.7]); bar(F, gry, 0.034, [m * 0.098, 0.3, 0.845], [m * 0.098, 0.45, 0.777], 0.034, 12); bar(P, SIL, 0.024, [m * 0.098, 0.6, 0.71], [m * 0.098, 1.0, 0.53]); bar(P, K, 0.034, [m * 0.098, 0.72, 0.656], [m * 0.098, 0.95, 0.552], 0.034, 12);
      line(P, SIL, 0.014, [[0, 0.99, 0.5], [m * 0.1, 1.03, 0.46], [m * 0.18, 1.1, 0.44], [m * 0.27, 1.07, 0.34], [m * 0.31, 1.03, 0.29]]); bar(P, K, 0.022, [m * 0.26, 1.07, 0.35], [m * 0.33, 1.02, 0.26], 0.022, 10); bar(P, SIL, 0.007, [m * 0.24, 1.08, 0.4], [m * 0.33, 1.03, 0.31]);
      bar(P, SIL, 0.007, [m * 0.19, 1.1, 0.42], [m * 0.24, 1.2, 0.4]); cyl(P, SIL, 0.05, 0.02, m * 0.25, 1.23, 0.39, 'z', 16); cyl(P, '#aebfce', 0.042, 0.022, m * 0.25, 1.23, 0.388, 'z', 16);
      cyl(P, AMBER, 0.032, 0.05, m * 0.17, 0.86, 0.6, 'z', 12); cyl(P, AMBER, 0.03, 0.05, m * 0.13, 0.66, -1.04, 'z', 12); bx(P, K, 0.13, 0.025, 0.26, m * 0.2, 0.25, 0.14); // foot boards
      cyl(P, '#aab0b8', 0.1, 0.012, m * 0.075, 0.31, 0.84, 'x', 18);
    }
    cyl(P, SIL, 0.1, 0.14, 0, 0.86, 0.63, 'z', 24); cyl(P, LAMP, 0.088, 0.146, 0, 0.86, 0.634, 'z', 22); bx(P, K, 0.16, 0.05, 0.08, 0, 0.99, 0.56); cyl(P, '#e8ecf0', 0.045, 0.02, 0, 0.965, 0.12, 'x', 4);
    bx(P, K, 0.17, 0.12, 0.012, 0, 0.58, -1.07); bx(P, PLATE, 0.15, 0.1, 0.008, 0, 0.58, -1.079); cyl(P, '#d81c1c', 0.04, 0.05, 0, 0.69, -1.05, 'z', 14);
    line(P, SIL, 0.009, [[0.12, 0.26, 0.02], [0.2, 0.04, 0.06]]);
  } else if (kind === 'tiger') { // the round older one, a cabin and a half
    truck(P, add, color, { L: 2.46, w: 0.88, nose: 0.98, hood: 1.08, belt: 1.1, roof: 1.7, A: 1.32, R0: 0.68, cab: -0.42, ax: 1.5, r: 0.35, e: 4, posts: [0.14], rim: ['#c9ced6', 0.62, 5, 0.08], trim: '#c5cad1' });
    for (const s of [-1, 1]) bx(P, '#aeb4bc', 0.014, 0.09, 1.72, s * 0.881, 0.62, 0.02);
  } else if (kind === 'onew') { // เอ็มออนิว's show pickup (after the user's pictures): yellow, black over the windows, red and blue along the doors, sweets all over
    // the bonnet, a polished intake through the grille, a cooler and blued pipes in the bed; let down until the sills nearly brush the road
    const Q = [], drop = 0.19, red = '#d3161f', blue = '#1d4fc4', dark = '#878d97', TI = ['#2f56d8', '#d9a03a', '#7a45c0'], chrome = '#dfe4ea';
    truck(Q, (g, x, y, z) => add(g, x * 1.03, y, z), color, { L: 2.5, w: 0.93, nose: 1.02, hood: 1.12, belt: 1.15, roof: 1.76, A: 1.4, R0: 0.72, cab: -0.42, ax: 1.55, r: 0.35, posts: [0.16], rim: [dark, 0.84, 12, 0.026, '#101114'], trim: '#26282c', mirror: K });
    for (const g of Q) { g.translate(0, -drop, 0); P.push(g); }
    const pipe = (r, a, b, k = 0) => { for (let i = 0; i < 6; i++) { const at = (t) => a.map((q, n) => q + (b[n] - q) * t); bar(P, TI[(i + k) % 3], r, at(i / 6), at((i + 1) / 6)); } }; // (titanium, blue and gold from the heat)
    const top = (z) => (z > 1.55 ? 1.1 - (z - 1.55) / 0.67 * 0.08 : 1.12 - (z - 1.4) / 0.15 * 0.02) - drop; // (the bonnet)
    for (const s of [-1, 1]) {
      bx(P, K, 0.05, 0.14, 1.9, s * 0.925, 0.2, -0.05); bx(P, red, 0.012, 0.035, 1.9, s * 0.952, 0.25, -0.05); // side skirts
      bx(P, K, 0.012, 0.13, 1.66, s * 0.937, 0.87, 0.42); // black under the windows
      bx(P, red, 0.012, 0.07, 1.74, s * 0.938, 0.77, 0.4); bx(P, '#f4f4f0', 0.012, 0.018, 1.74, s * 0.938, 0.727, 0.4); bx(P, blue, 0.012, 0.09, 1.66, s * 0.938, 0.67, 0.36); bx(P, K, 0.012, 0.26, 1.6, s * 0.937, 0.5, 0.33);
      for (const [c, z, y, h] of [[red, 1.3, 0.77, 0.07], [blue, 1.22, 0.67, 0.09]]) { const g = new THREE.CylinderGeometry(h / 2 * 1.41, h / 2 * 1.41, 0.012, 4); g.rotateY(Math.PI / 4); g.rotateZ(Math.PI / 2); g.scale(1, 1, 2.2); g.translate(s * 0.938, y, z - 0.03); P.push(colored(g, c)); } // (their points)
      egg(P, '#dff3ff', 0.15, 0.02, 0.04, s * 0.68, 0.76, 2.445); // (a line of light over the lamps)
      bx(P, K, 0.24, 0.13, 0.05, s * 0.72, 0.36, 2.455); bx(P, dark, 0.2, 0.02, 0.06, s * 0.72, 0.36, 2.46); // air ducts
      cyl(P, '#9aa0a8', 0.17, 0.03, s * 0.78, 0.36, 1.55, 'x', 20); bx(P, blue, 0.07, 0.17, 0.09, s * 0.8, 0.38, 1.69); // disc and blue brakes behind the front spokes
      // the bed: hoops of blued pipe from the cabin to the tailgate
      pipe(0.021, [s * 0.74, 1.24, -0.62], [s * 0.74, 1.02, -1.6], s > 0 ? 1 : 0); pipe(0.021, [s * 0.74, 1.02, -1.6], [s * 0.74, 0.8, -2.36], 2);
      pipe(0.021, [s * 0.74, 0.55, -0.62], [s * 0.74, 1.24, -0.62], 1);
      bar(P, blue, 0.035, [s * 0.52, 0.56, -1.5], [s * 0.52, 0.86, -1.5], 0.035, 12); bar(P, red, 0.036, [s * 0.52, 0.86, -1.5], [s * 0.52, 0.9, -1.5], 0.02, 12); // two gas bottles
    }
    pipe(0.021, [-0.74, 1.24, -0.62], [0.74, 1.24, -0.62]); pipe(0.021, [-0.74, 1.02, -1.6], [0.74, 1.02, -1.6], 1); pipe(0.018, [-0.74, 0.82, -2.3], [0.74, 0.82, -2.3], 2);
    // the cooler lying back in the bed, its two fans, and a blue board with the name behind it (letters: vehicle.js)
    bx(P, '#8d939b', 1.12, 0.09, 0.56, 0, 0.86, -1.16, 0.42); bx(P, '#5d626a', 1.0, 0.012, 0.44, 0, 0.907, -1.137, 0.42);
    for (const s of [-1, 1]) { const f = (c, r, h, up) => { const g = new THREE.CylinderGeometry(r, r, h, 20); g.rotateX(0.42); g.translate(s * 0.26, 0.905 + up, -1.137 + up * 0.45); P.push(colored(g, c)); }; f('#101114', 0.2, 0.03, 0); f(blue, 0.175, 0.034, 0.003); f('#101114', 0.06, 0.05, 0.004); for (let i = 0; i < 6; i++) { const g = new THREE.BoxGeometry(0.03, 0.04, 0.17); g.translate(0, 0, 0.09); g.rotateY(i / 6 * Math.PI * 2); g.rotateX(0.42); g.translate(s * 0.26, 0.909, -1.135); P.push(colored(g, '#16307c')); } }
    bx(P, blue, 1.4, 0.03, 0.4, 0, 0.9, -1.98, -0.32); bx(P, '#d9a03a', 1.24, 0.032, 0.25, 0, 0.902, -1.98, -0.32);
    // the bonnet: edged in black, a window cut in it with the engine's pipes to see, and sweets of every colour poured round it
    bx(P, K, 0.86, 0.018, 0.4, 0, top(1.72) + 0.004, 1.72, 0.1); bx(P, '#2a2d33', 0.76, 0.02, 0.31, 0, top(1.72) + 0.006, 1.72, 0.1);
    bar(P, chrome, 0.042, [-0.3, top(1.72) + 0.005, 1.72], [0.3, top(1.72) + 0.005, 1.72], 0.042, 12); bar(P, blue, 0.047, [-0.06, top(1.72) + 0.005, 1.72], [0.06, top(1.72) + 0.005, 1.72], 0.047, 12); bar(P, red, 0.026, [-0.34, top(1.61) + 0.008, 1.61], [0.34, top(1.61) + 0.008, 1.61], 0.026, 8);
    for (const s of [-1, 1]) bx(P, K, 0.018, 0.014, 0.82, s * 0.79, top(1.8) - 0.012, 1.8, 0.11);
    const R = rng(909), sweets = ['#d3161f', '#1d6fe0', '#1f9a3c', '#f07a18', '#7a3f1c', '#f8f4e8'];
    for (let i = 0; i < 60; i++) {
      let x = 0, z = 0; for (let t = 0; t < 9; t++) { x = R.range(-0.72, 0.72); z = R.range(1.47, 2.2); if (Math.abs(x) > 0.48) break; }
      if (Math.abs(x) <= 0.48) continue;
      egg(P, sweets[i % 6], 0.05, 0.02, 0.05, x, top(z) - 0.004 - (Math.abs(x) > 0.6 ? 0.012 : 0), z, 0.1, 10); egg(P, '#ffffff', 0.014, 0.006, 0.01, x - 0.014, top(z) + 0.012 - (Math.abs(x) > 0.6 ? 0.012 : 0), z - 0.012, 0.1, 6);
    }
    // the face: bars of chrome, the pipe of the turbo through them, a red plate
    for (const y of [0.63, 0.7, 0.79]) bx(P, chrome, 0.92, 0.024, 0.05, 0, y, 2.497); cyl(P, chrome, 0.075, 0.16, -0.24, 0.72, 2.5, 'z', 20); cyl(P, '#0b0b0d', 0.058, 0.165, -0.24, 0.72, 2.502, 'z', 20);
    for (const y of [0.29, 0.36]) bx(P, '#8d949d', 0.98, 0.016, 0.05, 0, y, 2.52); bx(P, '#d8262a', 0.42, 0.12, 0.012, 0, 0.43, 2.535); bx(P, '#d8262a', 0.42, 0.12, 0.012, 0, 0.33, -2.655);
    bx(P, K, 1.6, 0.05, 0.2, 0, 0.19, 2.42); bx(P, red, 1.6, 0.02, 0.012, 0, 0.19, 2.526); for (const s of [-1, 1]) bx(P, K, 0.04, 0.1, 0.24, s * 0.8, 0.21, 2.4); // the lip
    bx(P, K, 1.36, 0.02, 0.2, 0, 1.578, -0.36, -0.1); for (const s of [-1, 1]) bx(P, K, 0.02, 0.05, 0.14, s * 0.6, 1.56, -0.34); // a visor behind the roof
    bar(P, SIL, 0.06, [-0.62, 0.24, -1.9], [-0.62, 0.26, -2.62], 0.066, 18); bar(P, '#0b0b0d', 0.05, [-0.62, 0.26, -2.6], [-0.62, 0.26, -2.635], 0.05, 18);
  } else if (kind === 'palm') { // one cabin, a long bed: the one from the oil palms
    truck(P, add, color, { L: 2.5, w: 0.89, nose: 1.0, hood: 1.1, belt: 1.12, roof: 1.71, A: 1.32, R0: 0.72, cab: 0.06, ax: 1.52, r: 0.36, posts: [0.24], steel: '#9aa0a8' });
    palms(P, 0.89, 2.5, 0.01, 1.1); for (const s of [-1, 1]) for (const z of [1.0, -0.4, -1.95]) bx(P, '#7a5a3c', 0.02, 0.13, 0.5, s * 0.885, 0.52, z); // (the red earth of the plantation)
  } else if (kind === 'redbike') {
    // น้ากบ's customised red bike: low, stripes, gold wheels hubs, loud pipe
    bx(P, color, 0.3, 0.26, 0.95, 0, 0.5, -0.05);
    bx(P, '#ffffff', 0.31, 0.05, 0.7, 0, 0.55, -0.05);
    bx(P, '#111111', 0.26, 0.09, 0.7, 0, 0.67, -0.16);
    bx(P, color, 0.24, 0.16, 0.3, 0, 0.7, -0.62, 0.45);      // raised tail
    bx(P, color, 0.28, 0.52, 0.16, 0, 0.74, 0.5, -0.35);
    bx(P, '#ffd21f', 0.29, 0.05, 0.17, 0, 0.8, 0.49, -0.35);
    bx(P, '#bfe6ff', 0.14, 0.12, 0.06, 0, 0.96, 0.62);
    bx(P, '#111111', 0.6, 0.035, 0.035, 0, 1.0, 0.48);
    for (const m of [-1, 1]) { bx(P, '#e0b84a', 0.02, 0.14, 0.02, m * 0.24, 1.08, 0.46); bx(P, '#c8202a', 0.1, 0.06, 0.02, m * 0.27, 1.16, 0.46); }
    bx(P, '#e0b84a', 0.05, 0.6, 0.05, 0, 0.6, 0.6, 0.35);
    bx(P, '#d8dce0', 0.12, 0.13, 0.62, 0.17, 0.36, -0.42, 0.18);
    bx(P, '#111111', 0.09, 0.09, 0.04, 0.17, 0.42, -0.74, 0.18);
    bx(P, '#ff3030', 0.16, 0.05, 0.03, 0, 0.78, -0.74);
    for (const z of [0.68, -0.58]) cyl(P, '#e0b84a', 0.15, 0.13, 0, 0.3, z);
    addWheel(0, 0.3, 0.68, 0.3, 0.09); addWheel(0, 0.3, -0.58, 0.3, 0.12);
  } else if (kind === 'van') {
    // passenger van
    bx(P, color, 1.86, 1.0, 5.0, 0, 0.86, -0.05);            // body
    bx(P, color, 1.78, 0.76, 4.5, 0, 1.68, -0.28);           // upper body
    bx(P, color, 1.7, 0.1, 4.2, 0, 2.1, -0.35);              // roof
    bx(P, '#1b2633', 1.8, 0.5, 3.9, 0, 1.68, -0.45);         // side glass
    bx(P, '#1b2633', 1.66, 0.74, 0.05, 0, 1.66, 2.03, -0.35); // windscreen
    bx(P, '#1b2633', 1.5, 0.5, 0.04, 0, 1.7, -2.54);
    for (const z of [0.95, -0.35, -1.5]) bx(P, color, 1.82, 0.52, 0.09, 0, 1.68, z);
    bx(P, '#c8202a', 1.88, 0.09, 4.9, 0, 1.02, -0.05);       // red stripe
    bx(P, '#2a2c30', 1.88, 0.24, 0.14, 0, 0.5, 2.46); bx(P, '#2a2c30', 1.88, 0.24, 0.14, 0, 0.5, -2.56);
    bx(P, '#3a3d42', 0.9, 0.16, 0.05, 0, 0.92, 2.46);
    for (const m of [-1, 1]) { bx(P, '#ffffd8', 0.36, 0.2, 0.05, m * 0.68, 0.94, 2.46); bx(P, '#b01818', 0.16, 0.42, 0.05, m * 0.82, 1.1, -2.56); bx(P, '#2a2c30', 0.16, 0.22, 0.1, m * 1.02, 1.5, 1.85); }
    bx(P, '#f4f4f0', 0.5, 0.13, 0.03, 0, 0.62, 2.54);
    for (const m of [-1, 1]) for (const z of [1.6, -1.6]) addWheel(m * 0.84, 0.36, z, 0.36, 0.26);
  } else if (kind === 'tuner') { // a red hatchback, lowered: black bonnet, lip, skirts, a big wing, gold wheels
    const k = '#15161a', glass = '#10151c', gold = '#d9a93a', lamp = '#fff3cf';
    prof(P, color, [[-2.0, 0.22], [2.0, 0.22], [2.1, 0.36], [2.09, 0.56], [1.98, 0.68], [0.9, 0.86], [-1.5, 0.92], [-2.0, 0.9], [-2.1, 0.64], [-2.08, 0.34]], 1.7, 0, 0.06);
    prof(P, glass, [[0.98, 0.84], [0.2, 1.27], [-0.8, 1.3], [-1.72, 0.9]], 1.44, 0, 0.05);           // windows all round
    prof(P, color, [[0.3, 1.24], [0.16, 1.315], [-0.82, 1.345], [-1.0, 1.24], [-0.8, 1.285], [0.18, 1.255]], 1.42, 0, 0.02); // roof
    for (const s of [-1, 1]) {
      prof(P, color, [[1.02, 0.84], [0.24, 1.28], [0.13, 1.28], [0.9, 0.84]], 0.04, s * 0.71); prof(P, color, [[-0.28, 0.86], [-0.3, 1.3], [-0.38, 1.3], [-0.38, 0.86]], 0.04, s * 0.71); prof(P, color, [[-0.74, 1.32], [-0.98, 1.24], [-1.76, 0.88], [-1.2, 0.88]], 0.04, s * 0.71);
      bx(P, k, 0.08, 0.1, 2.0, s * 0.85, 0.2, 0); bx(P, k, 0.015, 0.018, 3.7, s * 0.852, 0.62, 0);                       // skirt, crease
      bx(P, k, 0.02, 0.03, 0.16, s * 0.856, 0.74, -0.24); bx(P, color, 0.2, 0.11, 0.13, s * 0.88, 0.95, 0.62); bx(P, k, 0.17, 0.08, 0.02, s * 0.88, 0.95, 0.55); // handle, mirror
      bx(P, lamp, 0.4, 0.1, 0.1, s * 0.58, 0.6, 2.03, 0.25); bx(P, k, 0.44, 0.025, 0.1, s * 0.58, 0.665, 2.0, 0.25); cyl(P, '#ffd86b', 0.055, 0.04, s * 0.6, 0.36, 2.1, 'z', 12); // lamps
      for (const x of [0.46, 0.68]) { cyl(P, '#e11d1d', 0.075, 0.05, s * x, 0.72, -2.08, 'z', 14); cyl(P, '#ff8a7a', 0.03, 0.06, s * x, 0.72, -2.085, 'z', 10); }
      cyl(P, '#d8dce2', 0.06, 0.26, s * 0.42, 0.26, -2.06, 'z', 14); cyl(P, '#0c0c0e', 0.047, 0.27, s * 0.42, 0.26, -2.07, 'z', 14);                              // two loud pipes
      prof(P, k, [[-1.62, 0.9], [-1.72, 1.2], [-1.84, 1.2], [-1.8, 0.9]], 0.035, s * 0.56); bx(P, color, 0.03, 0.2, 0.34, s * 0.85, 1.22, -1.8);                      // the wing's legs and ends
      for (const z of [1.28, -1.28]) { cyl(P, k, 0.37, 0.06, s * 0.836, 0.33, z, 'x', 22); cyl(P, gold, 0.215, 0.012, s * 0.906, 0.32, z, 'x', 20); cyl(P, k, 0.15, 0.014, s * 0.907, 0.32, z, 'x', 20); for (let i = 0; i < 5; i++) bx(P, gold, 0.016, 0.044, 0.4, s * 0.908, 0, 0, i * Math.PI / 5), P.at(-1).translate(0, 0.32, z); cyl(P, '#e8e8ea', 0.04, 0.02, s * 0.91, 0.32, z, 'x', 10); }
    }
    bx(P, k, 1.7, 0.03, 0.3, 0, 1.22, -1.8, 0.08);                                                      // the wing
    prof(P, k, [[1.93, 0.7], [0.96, 0.862], [0.96, 0.872], [1.93, 0.712]], 1.34); bx(P, '#2a2c32', 0.42, 0.05, 0.4, 0, 0.83, 1.35, 0.165); // bonnet, scoop
    bx(P, k, 1.0, 0.17, 0.05, 0, 0.43, 2.09); bx(P, k, 1.74, 0.035, 0.24, 0, 0.17, 2.06); bx(P, k, 1.5, 0.16, 0.06, 0, 0.3, -2.08);   // intake, lip, diffuser
    bx(P, '#f4f4f0', 0.46, 0.12, 0.02, 0, 0.56, 2.115); bx(P, '#f4f4f0', 0.46, 0.12, 0.02, 0, 0.56, -2.11);
    for (const m of [-1, 1]) for (const z of [1.28, -1.28]) addWheel(m * 0.79, 0.32, z, 0.32, 0.22);
  } else if (kind === 'chengA' || kind === 'chengB') { // ทรงเชง: an underbone stripped slim
    const red = kind === 'chengA', k = '#15161a', sil = '#cfd4db', acc = red ? '#f2f3f5' : '#d9a93a', rimC = red ? '#e3e7ec' : '#d9a93a';
    prof(P, color, [[0.3, 0.4], [0.44, 0.38], [0.5, 0.52], [0.47, 0.86], [0.4, 0.95], [0.35, 0.92], [0.37, 0.66]], 0.27, 0, 0.02);          // leg shield
    prof(P, acc, [[0.452, 0.5], [0.478, 0.5], [0.455, 0.8], [0.43, 0.8]], 0.276);                                                            // its stripe
    prof(P, color, [[0.38, 0.48], [0.38, 0.66], [0.12, 0.53], [-0.06, 0.52], [-0.06, 0.4], [0.2, 0.38]], 0.13, 0, 0.015);                    // the low middle
    prof(P, color, [[0.05, 0.48], [0.06, 0.61], [-0.4, 0.655], [-0.86, 0.775], [-0.9, 0.735], [-0.52, 0.56], [-0.2, 0.47]], 0.2, 0, 0.02);   // side covers and tail
    for (const m of [-1, 1]) prof(P, acc, [[0.0, 0.555], [0.0, 0.575], [-0.42, 0.62], [-0.8, 0.735], [-0.42, 0.595]], 0.006, m * 0.101);
    prof(P, k, [[0.08, 0.612], [0.03, 0.648], [-0.36, 0.69], [-0.78, 0.785], [-0.82, 0.765], [-0.38, 0.655]], 0.2, 0, 0.012);               // the seat, cut thin
    bx(P, '#3a3d43', 0.19, 0.17, 0.27, 0, 0.32, -0.02); cyl(P, sil, 0.075, 0.23, 0, 0.32, -0.05, 'x', 14); bar(P, sil, 0.052, [0, 0.34, 0.08], [0, 0.37, 0.27], 0.047, 12); for (let i = 0; i < 4; i++) bar(P, k, 0.06, [0, 0.348 + i * 0.006, 0.12 + i * 0.04], [0, 0.35 + i * 0.006, 0.13 + i * 0.04], 0.06, 12);
    for (const m of [-1, 1]) {
      bar(F, sil, 0.016, [m * 0.062, 0.6, 0.555], [m * 0.062, 0.3, 0.68]); bar(P, k, 0.021, [m * 0.062, 0.84, 0.455], [m * 0.062, 0.52, 0.588]);          // forks
      bar(P, k, 0.015, [m * 0.07, 0.32, -0.12], [m * 0.075, 0.3, -0.58]);                                                                                     // swing arm
      bar(P, sil, 0.011, [m * 0.108, 0.6, -0.44], [m * 0.095, 0.32, -0.55]); for (let i = 0; i < 6; i++) { const t = 0.14 + i * 0.1; bar(P, red ? '#ffd21f' : '#c81420', 0.024, [m * (0.108 - 0.013 * t), 0.6 - 0.28 * t, -0.44 - 0.11 * t], [m * (0.108 - 0.013 * (t + 0.05)), 0.6 - 0.28 * (t + 0.05), -0.44 - 0.11 * (t + 0.05)]); } // springs
      bar(P, k, 0.013, [0, 0.975, 0.38], [m * 0.24, 0.965, 0.31]); bar(P, k, 0.018, [m * 0.19, 0.967, 0.325], [m * 0.3, 0.96, 0.29]); bar(P, rimC, 0.007, [m * 0.2, 0.985, 0.37], [m * 0.29, 0.98, 0.345]); // low handlebar, grips, levers
      bar(P, k, 0.005, [m * 0.17, 0.97, 0.34], [m * 0.215, 1.07, 0.35]); { const g = new THREE.CylinderGeometry(0.034, 0.034, 0.012, 14); g.rotateX(Math.PI / 2); g.translate(m * 0.222, 1.09, 0.35); P.push(colored(g, k)); } // little round mirrors
      bar(P, sil, 0.011, [m * 0.09, 0.27, 0.0], [m * 0.21, 0.27, 0.02]);                                                                                      // foot pegs
      bx(P, '#ff9a2a', 0.05, 0.025, 0.03, m * 0.12, 0.72, -0.83);
    }
    prof(P, color, [[0.3, 0.92], [0.44, 0.9], [0.54, 0.96], [0.5, 1.02], [0.36, 1.03]], 0.2, 0, 0.02); bx(P, '#f4f8ff', 0.13, 0.055, 0.04, 0, 0.962, 0.53, -0.4); bx(P, k, 0.11, 0.02, 0.09, 0, 1.035, 0.4); // headlamp and dials
    prof(F, color, [[0.5, 0.585], [0.62, 0.628], [0.76, 0.62], [0.9, 0.55], [0.76, 0.605], [0.62, 0.612]], 0.07, 0, 0.004);                                   // front mudguard
    cyl(P, sil, 0.1, 0.006, 0.05, 0.3, 0.68, 'x', 18); cyl(P, sil, 0.085, 0.006, 0.06, 0.3, -0.58, 'x', 18);                                                  // discs
    bar(P, sil, 0.018, [-0.05, 0.31, 0.27], [-0.11, 0.21, 0.12]); bar(P, sil, 0.018, [-0.11, 0.21, 0.12], [-0.13, 0.25, -0.22]); bar(P, sil, 0.024, [-0.13, 0.25, -0.22], [-0.15, 0.42, -0.78], 0.046, 14); bar(P, k, 0.034, [-0.15, 0.42, -0.779], [-0.1503, 0.4215, -0.785], 0.034, 12); // the pipe, long and thin, open at the end
    bx(P, '#e01818', 0.11, 0.035, 0.03, 0, 0.745, -0.9); bx(P, '#f4f4f0', 0.15, 0.1, 0.008, 0, 0.62, -0.87, 0.45);
    for (const z of [0.68, -0.58]) add(wire(0.3, rimC), 0, 0.3, z);
    raise = 0.035;
  } else if (kind === 'filano' || kind === 'giorno') {
    const gi = kind === 'giorno', k = '#1b1c20', gr = gi ? '#4a4338' : '#34373d', sil = '#dfe3e8', tan = gi ? '#3b2c22' : '#7d5138';
    const ball = (c, sx, sy, sz, x, y, z, seg = 16) => { const q = new THREE.SphereGeometry(1, seg, 12); q.scale(sx, sy, sz); q.translate(x, y, z); P.push(colored(q, c)); };
    const line = (c, r, pts) => { for (let i = 1; i < pts.length; i++) bar(P, c, r, pts[i - 1], pts[i], r, 7); };
    loft(P, color, [[0.05, 0.475, 0.1, 0.17], [0.0, 0.5, 0.145, 0.2], [-0.14, 0.525, 0.18, 0.205], [-0.32, 0.555, 0.2, 0.19], [-0.5, 0.59, 0.2, 0.168], [-0.66, 0.63, 0.178, 0.135], [-0.79, 0.665, 0.14, 0.1], [-0.885, 0.69, 0.09, 0.066], [-0.92, 0.698, 0.05, 0.04]], 'z', 2.5, 22); // the round back
    loft(P, color, [[0.235, 0.345, 0.15, 0.05], [0.33, 0.405, 0.195, 0.062], [0.46, 0.452, 0.215, 0.07], [0.6, 0.462, 0.212, 0.07], [0.73, 0.447, 0.192, 0.064], [0.85, 0.42, 0.15, 0.056], [0.94, 0.392, 0.1, 0.05]], 'y', 2.3, 22); // leg shield
    loft(P, gr, [[0.25, 0.3, 0.13, 0.045], [0.36, 0.352, 0.172, 0.052], [0.5, 0.396, 0.188, 0.056], [0.66, 0.402, 0.182, 0.056], [0.8, 0.384, 0.145, 0.05], [0.88, 0.366, 0.1, 0.044]], 'y', 2.4, 18);                    // its inside
    loft(P, color, [[0.27, 1.0, 0.055, 0.032], [0.33, 1.003, 0.092, 0.05], [0.42, 1.0, 0.118, 0.066], [0.5, 0.992, 0.112, 0.066], [0.555, 0.985, 0.085, 0.054]], 'z', 2.2, 20);                                             // round the handlebar
    if (gi) { ball(sil, 0.082, 0.082, 0.03, 0, 0.99, 0.55); ball('#fffdf0', 0.068, 0.068, 0.034, 0, 0.99, 0.556); } else { ball(sil, 0.09, 0.06, 0.02, 0, 0.985, 0.553); ball('#fffdf0', 0.076, 0.047, 0.024, 0, 0.985, 0.556); }
    bx(P, k, 0.12, 0.012, 0.07, 0, 1.052, 0.36, 0.25);                                                                  // headlamp, dials
    { const rim = (r, h, w, k) => Array.from({ length: 11 }, (_, i) => { const a = (i / 10 - 0.5) * Math.PI * k; return new THREE.Vector2(r + Math.cos(a) * h, Math.sin(a) * w); }), out = rim(0.255, 0.062, 0.088, 1), q = new THREE.LatheGeometry([...out, ...rim(0.25, 0.052, 0.08, 1).reverse(), out[0]], 26, 0.62, 2.42); // the front mudguard, rounded, close over the wheel
      q.rotateZ(Math.PI / 2); q.translate(0, 0.24, 0.66); F.push(colored(q, color)); }
    bx(P, color, 0.34, 0.075, 0.4, 0, 0.215, 0.13); bx(P, k, 0.31, 0.014, 0.37, 0, 0.258, 0.13); for (const x of [-0.1, -0.05, 0, 0.05, 0.1]) bx(P, gr, 0.012, 0.006, 0.34, x, 0.267, 0.13);                              // the flat floor
    loft(P, k, [[0.03, 0.715, 0.075, 0.02], [-0.04, 0.728, 0.118, 0.034], [-0.24, 0.735, 0.15, 0.044], [-0.44, 0.748, 0.154, 0.046], [-0.6, 0.768, 0.14, 0.044], [-0.73, 0.782, 0.108, 0.036], [-0.78, 0.785, 0.07, 0.022]], 'z', 2.6, 18); // the seat, two colours
    loft(P, tan, [[0.01, 0.738, 0.066, 0.016], [-0.05, 0.755, 0.106, 0.03], [-0.24, 0.762, 0.136, 0.038], [-0.42, 0.774, 0.14, 0.04], [-0.58, 0.796, 0.127, 0.038], [-0.7, 0.81, 0.1, 0.03], [-0.755, 0.81, 0.062, 0.018]], 'z', 2.5, 18);
    bx(P, sil, 0.27, 0.004, 0.006, 0, 0.8, -0.32);
    for (const m of [-1, 1]) {
      line(sil, 0.011, [[m * 0.125, 0.78, -0.62], [m * 0.132, 0.83, -0.78], [m * 0.105, 0.845, -0.89], [0, 0.848, -0.915]]);                           // grab rail
      if (gi) { ball(color, 0.05, 0.115, 0.27, m * 0.165, 0.56, -0.46, 18); ball('#f7f1df', 0.012, 0.034, 0.17, m * 0.207, 0.55, -0.45); } // (round cheeks, a cream flash on each)
      else line(sil, 0.0065, [[m * 0.174, 0.6, -0.1], [m * 0.199, 0.63, -0.32], [m * 0.198, 0.662, -0.5], [m * 0.172, 0.7, -0.68], [m * 0.13, 0.722, -0.8]]); // trim along the side
      line(sil, 0.007, [[m * 0.2, 0.35, 0.405], [m * 0.222, 0.5, 0.455], [m * 0.218, 0.63, 0.46], [m * 0.194, 0.76, 0.44], [m * 0.13, 0.89, 0.41]]);     // and round the shield
      if (gi) { ball(sil, 0.036, 0.036, 0.014, m * 0.128, 0.72, 0.488); ball('#ff9a2a', 0.029, 0.029, 0.018, m * 0.128, 0.72, 0.492); } else ball('#ff9a2a', 0.012, 0.055, 0.016, m * 0.135, 0.735, 0.492);
      if (!gi) P.at(-1).translate(-m * 0.135, -0.735, 0).rotateZ(-m * 0.5).translate(m * 0.135, 0.735, 0);
      ball('#ff9a2a', 0.034, 0.018, 0.02, m * 0.09, 0.672, -0.885);
      bar(P, k, 0.013, [m * 0.08, 1.0, 0.35], [m * 0.25, 1.025, 0.305]); bar(P, k, 0.019, [m * 0.2, 1.017, 0.318], [m * 0.32, 1.032, 0.285]); bar(P, sil, 0.0065, [m * 0.18, 1.01, 0.375], [m * 0.3, 1.02, 0.335]);  // handlebar, grips, levers
      line(sil, 0.006, [[m * 0.17, 1.02, 0.335], [m * 0.215, 1.12, 0.345], [m * 0.245, 1.17, 0.345]]); ball(sil, 0.05, 0.04, 0.014, m * 0.265, 1.2, 0.348); ball('#aebfce', 0.043, 0.033, 0.006, m * 0.265, 1.2, 0.337); // mirrors
      bar(F, gr, 0.02, [m * 0.072, 0.5, 0.52], [m * 0.072, 0.24, 0.66]);                                                                                 // forks
      bar(P, sil, 0.026, [m * 0.125, 0.5, -0.56], [m * 0.125, 0.27, -0.6], 0.02);
    }
    if (gi) { for (const y of [0.52, 0.55, 0.58]) bx(P, k, 0.13, 0.012, 0.012, 0, y, 0.528); line(sil, 0.009, [[-0.13, 0.655, 0.5], [-0.06, 0.64, 0.526], [0, 0.636, 0.532], [0.06, 0.64, 0.526], [0.13, 0.655, 0.5]]); } // (a grille, and a chrome smile over it)
    else line(sil, 0.011, [[0, 0.4, 0.507], [0, 0.55, 0.533], [0, 0.7, 0.522], [0, 0.82, 0.488], [0, 0.93, 0.443]]);
    if (!gi) ball(sil, 0.026, 0.026, 0.01, 0, 0.635, 0.532);        // the chrome line down the front
    ball('#d81c1c', 0.075, 0.028, 0.022, 0, 0.7, -0.905); bx(P, k, 0.13, 0.2, 0.02, 0, 0.5, -0.85, 0.32); bx(P, '#f4f4f0', 0.15, 0.1, 0.008, 0, 0.5, -0.866, 0.32);    // tail lamp, number plate
    bx(P, '#80868e', 0.1, 0.14, 0.4, 0.125, 0.25, -0.4); cyl(P, '#6b7078', 0.075, 0.12, 0.13, 0.25, -0.24, 'x', 16); bx(P, k, 0.2, 0.16, 0.3, 0, 0.29, -0.16);           // the works
    bar(P, k, 0.045, [-0.15, 0.25, -0.24], [-0.165, 0.3, -0.76], 0.056, 14); bar(P, sil, 0.051, [-0.155, 0.268, -0.42], [-0.161, 0.29, -0.64], 0.056, 14); bar(P, gr, 0.03, [-0.165, 0.3, -0.75], [-0.166, 0.302, -0.785], 0.03, 12); // exhaust
    bar(P, sil, 0.006, [0.1, 0.2, 0.0], [0.19, 0.03, 0.03]);                                                                                             // the stand
    for (const z of [0.66, -0.6]) add(cast(0.24, 0.1, sil), 0, 0.24, z);
    raise = 0.018;
  } else if (kind === 'jeep') { // a boxy four by four with a canvas roof
    const dk = '#2c3122', g2 = '#3c4430';
    bx(P, color, 1.86, 0.5, 4.1, 0, 0.92, 0); bx(P, color, 1.8, 0.2, 1.35, 0, 1.24, 1.32); bx(P, dk, 1.9, 0.12, 4.2, 0, 0.66, 0);
    bx(P, g2, 1.74, 0.78, 2.5, 0, 1.56, -0.72); bx(P, '#1b2420', 1.78, 0.44, 0.92, 0, 1.56, 0.02); bx(P, '#1b2420', 1.6, 0.5, 0.05, 0, 1.52, 0.6, -0.2); bx(P, g2, 1.78, 0.07, 2.56, 0, 1.97, -0.72);
    for (const z of [-1.9, -1.2, -0.5]) bx(P, dk, 1.8, 0.035, 0.05, 0, 2.02, z);
    bx(P, dk, 1.3, 0.34, 0.05, 0, 1.0, 2.06); for (let i = 0; i < 6; i++) bx(P, color, 0.05, 0.3, 0.06, -0.45 + i * 0.18, 1.0, 2.07);
    for (const m of [-1, 1]) { cyl(P, '#fff6cf', 0.11, 0.06, m * 0.74, 1.05, 2.06, 'z', 12); bx(P, '#8a1414', 0.12, 0.16, 0.05, m * 0.8, 1.02, -2.07); bx(P, dk, 0.24, 0.1, 1.0, m * 0.92, 1.2, 1.4); bx(P, dk, 0.24, 0.1, 1.0, m * 0.92, 1.2, -1.35); bx(P, dk, 0.05, 0.16, 0.2, m * 0.98, 1.4, 0.72); }
    bx(P, dk, 1.9, 0.18, 0.16, 0, 0.62, 2.16); bx(P, dk, 1.9, 0.18, 0.12, 0, 0.62, -2.12); cyl(P, '#17181a', 0.42, 0.2, 0.3, 1.25, -2.18, 'z', 16); cyl(P, color, 0.18, 0.22, 0.3, 1.25, -2.18, 'z', 10);
    bx(P, '#1c1e18', 0.02, 1.3, 0.02, -0.8, 2.3, -1.9);
    for (const m of [-1, 1]) for (const z of [1.38, -1.34]) addWheel(m * 0.84, 0.44, z, 0.44, 0.28);
  } else if (kind === 'army') { // a lorry with a canvas cover over the back
    const dk = '#2a2f21', cv = '#59613f';
    bx(P, dk, 1.0, 0.24, 6.6, 0, 0.86, -0.1); bx(P, color, 2.08, 1.0, 1.7, 0, 1.6, 2.1); bx(P, color, 2.0, 0.66, 1.5, 0, 2.36, 2.02); bx(P, color, 1.9, 0.08, 1.5, 0, 2.72, 2.0);
    bx(P, '#1b2420', 1.8, 0.56, 0.05, 0, 2.36, 2.8, -0.06); bx(P, '#1b2420', 2.03, 0.46, 0.9, 0, 2.38, 2.05); bx(P, color, 1.7, 0.72, 0.34, 0, 1.42, 3.05); bx(P, dk, 1.3, 0.46, 0.04, 0, 1.42, 3.24); for (let i = 0; i < 7; i++) bx(P, color, 0.05, 0.42, 0.05, -0.54 + i * 0.18, 1.42, 3.25);
    bx(P, dk, 2.16, 0.24, 0.2, 0, 0.86, 3.3); for (const m of [-1, 1]) { cyl(P, '#fff6cf', 0.12, 0.05, m * 0.84, 1.3, 3.22, 'z', 12); bx(P, '#8a1414', 0.16, 0.14, 0.05, m * 0.9, 1.05, -3.44); bx(P, dk, 0.06, 0.34, 0.18, m * 1.14, 2.2, 2.75); }
    bx(P, color, 2.16, 0.5, 4.5, 0, 1.38, -1.14); bx(P, cv, 2.14, 1.16, 4.44, 0, 2.18, -1.14); bx(P, cv, 1.8, 0.16, 4.4, 0, 2.82, -1.14); for (const z of [-3.2, -2.2, -1.2, -0.2, 0.9]) bx(P, '#4b5335', 2.18, 1.2, 0.06, 0, 2.18, z); bx(P, '#14160f', 1.7, 1.1, 0.04, 0, 2.12, -3.37);
    for (const m of [-1, 1]) for (const z of [2.05, -1.55, -2.7]) addWheel(m * 0.92, 0.5, z, 0.5, 0.32);
  } else if (kind === 'bicycle') {
    bx(P, color, 0.05, 0.05, 0.85, 0, 0.62, 0.02, 0.0);
    bx(P, color, 0.05, 0.55, 0.05, 0, 0.55, -0.22, 0.25);
    bx(P, color, 0.05, 0.6, 0.05, 0, 0.6, 0.42, -0.3);
    bx(P, '#222', 0.16, 0.06, 0.26, 0, 0.88, -0.3);
    bx(P, '#333', 0.55, 0.03, 0.03, 0, 0.98, 0.5);
    bx(P, '#888', 0.36, 0.2, 0.26, 0, 0.88, 0.66);           // basket
    addWheel(0, 0.34, 0.55, 0.34, 0.05); addWheel(0, 0.34, -0.52, 0.34, 0.05);
  } else { // police
    bx(P, color, 1.8, 0.55, 4.9, 0, 0.75, 0);                // lower body
    bx(P, color, 1.72, 0.65, 1.9, 0, 1.35, 0.55);            // cabin
    bx(P, '#1d2a3a', 1.74, 0.45, 0.05, 0, 1.4, 1.48, 0.3);   // windscreen
    bx(P, '#1d2a3a', 1.74, 0.4, 1.5, 0, 1.4, 0.5);           // side windows (dark band)
    bx(P, color, 1.75, 0.08, 1.85, 0, 1.7, 0.55);            // roof
    bx(P, '#2a2a2a', 1.8, 0.45, 0.12, 0, 1.25, -2.4);        // tailgate
    bx(P, '#2a2a2a', 0.08, 0.45, 2.3, 0.88, 1.25, -1.25);
    bx(P, '#2a2a2a', 0.08, 0.45, 2.3, -0.88, 1.25, -1.25);
    bx(P, '#e8e8e8', 1.7, 0.2, 0.1, 0, 0.7, 2.47);           // bumper
    bx(P, '#ffffcc', 0.35, 0.15, 0.05, 0.6, 0.95, 2.46);
    bx(P, '#ffffcc', 0.35, 0.15, 0.05, -0.6, 0.95, 2.46);
    bx(P, '#aa1111', 0.2, 0.25, 0.05, 0.75, 1.0, -2.47);
    bx(P, '#aa1111', 0.2, 0.25, 0.05, -0.75, 1.0, -2.47);
    for (const s of [-1, 1]) for (const z of [1.55, -1.55]) addWheel(s * 0.82, 0.38, z, 0.38, 0.28);
    { // dark red along the sides, a cover on the back, the bar for the lights
      bx(P, '#6d1220', 1.83, 0.22, 4.92, 0, 0.62, 0); bx(P, '#6d1220', 1.735, 0.1, 1.3, 0, 1.055, 1.82);
      bx(P, color, 1.78, 0.62, 2.35, 0, 1.38, -1.28); bx(P, '#1d2a3a', 1.8, 0.3, 1.8, 0, 1.44, -1.3); bx(P, color, 1.74, 0.07, 2.4, 0, 1.71, -1.28);
      bx(P, '#17181b', 1.7, 0.34, 0.12, 0, 0.72, 2.55); bx(P, '#17181b', 1.36, 0.05, 0.3, 0, 1.77, 0.55); bx(P, '#17181b', 0.02, 0.9, 0.02, 0.7, 2.1, -0.4);
    }
  }
  if (color === PAINT) { // (the player's: what is painted by itself, and no shape of the whole)
    const at = wheels[0], some = (l, on) => { const q = l.filter((g) => painted(g) === on); return q.length ? mergeGeometries(q) : null; }; for (const q of F) q.translate(0, -at[2], -at[3]);
    return { O: O || { bike: kind }, wheels, body: some(P, false), paint: some(P, true), front: some(F, false), shield: some(F, true) };
  }
  const W = wheels.map(([geo, x, y, z]) => geo.clone().translate(x, y, z)), all = [...P, ...F, ...W].map((q) => q.clone());
  if (raise) { for (const q of [...P, ...all]) q.translate(0, raise, 0); for (const w of wheels) w[2] += raise; }
  const at = wheels[0]; for (const q of F) q.translate(0, raise - at[2], -at[3]); // (from the middle of the wheel)
  return { wheels, front: F.length ? mergeGeometries(F) : null, body: mergeGeometries(P), full: mergeGeometries(all) };
}

// ---- the player's own vehicles (user: อิฐ changes their colour, wheels, height, stickers and pipe; game/garage.js). Each of these is a
// shape of its own, and what is painted is white here and takes the colour of its material.
const painted = (g) => !!g.paint;
// a flat plate with any four corners, its outer side along (nx, ny, nz)
function sheet(list, color, a, b, c, d, nx, ny, nz) {
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], out = (u[1] * v[2] - u[2] * v[1]) * nx + (u[2] * v[0] - u[0] * v[2]) * ny + (u[0] * v[1] - u[1] * v[0]) * nz > 0;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...d], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(8), 2)); g.setIndex(out ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]); g.computeVertexNormals(); list.push(colored(g, color));
}
// The skin of a car's body: how far out it is at (z, y), the lines along the middle of bonnet, roof and boot [[z, y] …], and where it bends
const ring = (o, z) => { const H = o.H; let i = 0; while (i < H.length - 2 && z > H[i + 1][0]) i++; const a = H[i], b = H[i + 1], t = Math.min(1, Math.max(0, (z - a[0]) / (b[0] - a[0]))); return a.map((q, k) => q + (b[k] - q) * t); };
function skinAt(o, z, y) {
  if (z < o.H[0][0]) return o.w; const [, lo, hi, w] = ring(o, z), q = Math.min(0.97, Math.abs((y - (lo + hi) / 2) / ((hi - lo) / 2))); return w * (1 - q ** o.E) ** (1 / o.E);
}
function bends(o) {
  return o.H.map((q) => q[0]);
}
function lids(o) {
  const at = (z) => [z, ring(o, z)[2] + 0.008], r = o.roof + 0.02, R1 = o.R1 ?? o.cab + 0.14, l = [[at(o.A + 0.06), at(o.ax), at(o.L - 0.3), at(o.L - 0.1)], [[o.R0 - 0.06, r - 0.008], [(o.R0 + R1) / 2, r], [R1 + 0.14, r - 0.006]]];
  if (o.boot && o.D - 0.1 > -o.L + 0.2) l.push([at(o.D - 0.06), at(-o.L + 0.16)]); return l;
}
// the side of a motorbike where stickers go: a line [out, up, along] and how far up and down from it
function ride(kind) {
  return { wave125: [[[0.118, 0.58, -0.05], [0.137, 0.632, -0.28], [0.131, 0.68, -0.5], [0.103, 0.722, -0.74]], 0.032], harley: [[[0.092, 0.855, 0.4], [0.152, 0.855, 0.22], [0.153, 0.85, 0.06], [0.1, 0.835, -0.1]], 0.045] }[kind];
}
function tank(P, c) {
  loft(P, c, [[0.46, 0.85, 0.045, 0.045], [0.38, 0.855, 0.1, 0.085], [0.24, 0.86, 0.143, 0.105], [0.08, 0.85, 0.148, 0.098], [-0.08, 0.83, 0.1, 0.07], [-0.17, 0.815, 0.045, 0.04]], 'z', 2.3, 24);
}
function saddle(P, c) {
  loft(P, K, [[-0.06, 0.765, 0.07, 0.025], [-0.16, 0.745, 0.13, 0.045], [-0.34, 0.735, 0.17, 0.055], [-0.46, 0.765, 0.165, 0.06], [-0.52, 0.79, 0.13, 0.05], [-0.62, 0.78, 0.12, 0.045], [-0.84, 0.77, 0.1, 0.035], [-0.9, 0.765, 0.05, 0.02]], 'z', 2.5, 22);
  for (const m of [-1, 1]) { loft(P, c, [[-1.04, 0.5, 0.05, 0.1], [-0.98, 0.5, 0.07, 0.13], [-0.56, 0.5, 0.07, 0.13], [-0.5, 0.5, 0.045, 0.1]], 'z', 4, 18); P.at(-1).translate(m * 0.25, 0, 0); bx(P, K, 0.03, 0.03, 0.44, m * 0.325, 0.55, -0.77); bx(P, c, 0.05, 0.15, 0.24, m * 0.11, 0.55, -0.24); }
}
export const RIMS = 6, DECALS = 6, PIPES = 4; // (0: as it was sold)
// one sort of wheel for each size: [radius, width, as sold]
const TYRES = { wave125: [0.3, 0.075, ['#c9ced6', 0.82, 5, 0.034, '#1f2126']], harley: [0.31, 0.13, ['#dfe3e8', 0.74, 9, 0.022, '#1b1d21']], yaris: [0.33, 0.2, ['#bfc4cc', 0.7, 6, 0.045]], civicx: [0.33, 0.2, ['#bfc4cc', 0.7, 6, 0.045]], porsche: [0.33, 0.2, ['#bfc4cc', 0.7, 6, 0.045]], fourdoor: [0.38, 0.25, ['#c3c8cf', 0.66, 6, 0.06]], fortuner: [0.38, 0.25, ['#c3c8cf', 0.66, 6, 0.06]] };
const CAST = [null, ['#202227', 0.78, 5, 0.07, '#050506'], ['#d9a93a', 0.84, 12, 0.024, '#101114'], ['#e3e7ec', 0.82, 10, 0.03, '#15171b'], ['#f4f4f2', 0.78, 6, 0.05, '#2a2d33'], ['#c8202a', 0.8, 8, 0.036, '#0b0c0e']];
function rims(kind, i) { const [r, w, std] = TYRES[kind]; return alloy(r, w, ...(CAST[i] || std)); }
// stickers, white. 1 two stripes over it from end to end, 2 a stripe along the side, 3 chequers, 4 flames, 5 slashes
function decals(kind, o, style) {
  const D = [], W = PAINT, bike = ride(kind);
  let put; // (s, [[along, from, to], …]): a strip along the side; on a motorbike along 0…1 and up -1…1
  if (bike) {
    const [L, h] = bike, at = (t, u) => { const f = Math.min(L.length - 1.001, Math.max(0, t * (L.length - 1))), i = Math.floor(f), k = f - i; return [L[i][0] + (L[i + 1][0] - L[i][0]) * k + 0.006 - 0.008 * u * u, L[i][1] + (L[i + 1][1] - L[i][1]) * k + u * h, L[i][2] + (L[i + 1][2] - L[i][2]) * k]; };
    put = (s, l) => { for (let i = 1; i < l.length; i++) { const [a, b] = [l[i - 1], l[i]], n = Math.max(1, Math.round((b[0] - a[0]) * 6)), q = (k, j) => { const p = at(a[0] + (b[0] - a[0]) * k / n, a[j] + (b[j] - a[j]) * k / n); return [s * p[0], p[1], p[2]]; }; for (let k = 0; k < n; k++) sheet(D, W, q(k, 1), q(k + 1, 1), q(k + 1, 2), q(k, 2), s, 0, 0); } };
  } else {
    const lo = (o.sill || 0.38) + (o.lift || 0) * 0.8 + (o.cab ? 0.14 : 0), hi = o.cab || o.lift ? 0.9 : 0.72, a = o.ax - o.r - 0.09, y = (u) => (lo + hi) / 2 + u * (hi - lo) / 2, cut = bends(o);
    put = (s, l) => { for (let i = 1; i < l.length; i++) {
      const p = l[i - 1], q = l[i], z0 = a - 2 * a * p[0], z1 = a - 2 * a * q[0], zs = [z0, ...cut.filter((z) => z < z0 - 0.02 && z > z1 + 0.02).sort((m, n) => n - m), z1];
      const c = (z, j) => { const t = (z0 - z) / (z0 - z1), Y = y(p[j] + (q[j] - p[j]) * t); return [s * (skinAt(o, z, Y) + 0.008), Y, z]; };
      for (let k = 1; k < zs.length; k++) sheet(D, W, c(zs[k - 1], 1), c(zs[k], 1), c(zs[k], 2), c(zs[k - 1], 2), s, 0, 0);
    } };
  }
  for (const s of [-1, 1]) {
    if (style === 1) {
      if (bike) { put(s, [[0, 0.3, 0.75], [1, 0.3, 0.75]]); put(s, [[0, -0.5, -0.05], [1, -0.5, -0.05]]); }
      else for (const l of lids(o)) for (let i = 1; i < l.length; i++) { const [z0, y0] = l[i - 1], [z1, y1] = l[i]; sheet(D, W, [s * 0.05, y0, z0], [s * 0.27, y0, z0], [s * 0.27, y1, z1], [s * 0.05, y1, z1], 0, 1, 0); }
    } else if (style === 2) { put(s, [[0, 0.1, 0.16], [0.16, -0.35, 0.3], [0.8, -0.35, 0.3], [1, 0.16, 0.34]]); put(s, [[0.04, -0.62, -0.56], [0.2, -0.72, -0.5], [1, -0.66, -0.5]]); }
    else if (style === 3) { const n = bike ? 8 : 14; for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) if ((i + j) % 2) put(s, [[i / n, -0.45 + j * 0.42, -0.03 + j * 0.42], [(i + 1) / n, -0.45 + j * 0.42, -0.03 + j * 0.42]]); }
    else if (style === 4) for (const [t, u, h, k] of [[0.42, 0.66, 0.26, 0.2], [0.74, 0.22, 0.24, 0.34], [0.54, -0.22, 0.22, -0.02], [0.86, -0.6, 0.24, -0.34]]) put(s, [[0, u - h, u + h], [t * 0.35, u - h * 0.9, u + h * 0.62], [t * 0.72, u - h * 0.28 + k * 0.1, u + h * 0.5 + k * 0.1], [t, u + k * 0.4, u + k * 0.4 + 0.02]]);
    else for (let i = 0; i < 4; i++) { const t = 0.08 + i * 0.13, w = 0.085 - i * 0.016; for (let j = 0; j < 4; j++) { const u = -0.8 + j * 0.4; put(s, [[t + j * 0.045, u, u + 0.4], [t + j * 0.045 + w, u, u + 0.4]]); } }
  }
  return D.length ? mergeGeometries(D) : null;
}
// 0 as sold, 1 two bright tips (a fat silver one on a motorbike), 2 blued titanium, 3 a pair in the middle (on a motorbike cut short)
function pipes(kind, o, style) {
  const P = [], blk = '#0c0c0e', TI = ['#2f56d8', '#d9a03a', '#7a45c0'], tip = (c, r, x, y, z, l) => { bar(P, c, r, [x, y, z + l], [x, y + 0.01, z], r * 1.06, 16); bar(P, blk, r * 0.84, [x, y + 0.01, z + 0.012], [x, y + 0.01, z - 0.004], r * 0.84, 14); };
  const burnt = (r, a, b) => { for (let i = 0; i < 6; i++) { const at = (t) => a.map((q, n) => q + (b[n] - q) * t); bar(P, TI[i % 3], r, at(i / 6), at((i + 1) / 6), r, 14); } };
  if (kind === 'wave125') {
    if (style === 1) { bar(P, SIL, 0.024, [-0.13, 0.24, -0.18], [-0.15, 0.33, -0.42], 0.03, 14); bar(P, SIL, 0.06, [-0.15, 0.33, -0.42], [-0.17, 0.48, -0.84], 0.06, 16); for (const [a, b] of [[0.02, 0.12], [0.88, 1.01]]) bar(P, '#e0b84a', 0.064, [-0.15 - 0.02 * a, 0.33 + 0.15 * a, -0.42 - 0.42 * a], [-0.15 - 0.02 * b, 0.33 + 0.15 * b, -0.42 - 0.42 * b], 0.064, 16); bar(P, blk, 0.045, [-0.17, 0.48, -0.84], [-0.1705, 0.484, -0.852], 0.045, 14); }
    else if (style === 2) { burnt(0.026, [-0.13, 0.24, -0.18], [-0.15, 0.32, -0.44]); bar(P, '#9aa1aa', 0.05, [-0.15, 0.32, -0.44], [-0.172, 0.46, -0.86], 0.062, 16); burnt(0.063, [-0.171, 0.452, -0.84], [-0.175, 0.475, -0.91]); bar(P, blk, 0.05, [-0.175, 0.475, -0.9], [-0.1755, 0.479, -0.918], 0.05, 14); }
    else if (style === 3) { bar(P, K, 0.026, [-0.13, 0.24, -0.18], [-0.15, 0.27, -0.3], 0.04, 14); bar(P, K, 0.055, [-0.15, 0.27, -0.3], [-0.165, 0.33, -0.56], 0.055, 16); bar(P, '#c8202a', 0.058, [-0.163, 0.32, -0.52], [-0.165, 0.33, -0.555], 0.058, 16); bar(P, blk, 0.04, [-0.165, 0.33, -0.555], [-0.1655, 0.333, -0.57], 0.04, 12); }
    else { bar(P, K, 0.03, [-0.13, 0.24, -0.18], [-0.145, 0.29, -0.4], 0.05, 14); bar(P, K, 0.052, [-0.145, 0.29, -0.4], [-0.158, 0.375, -0.8], 0.055, 14); bar(P, SIL, 0.056, [-0.151, 0.318, -0.5], [-0.156, 0.355, -0.7], 0.059, 14); bar(P, '#0c0c0e', 0.03, [-0.158, 0.374, -0.795], [-0.1585, 0.378, -0.812], 0.03, 12); }
  } else if (kind === 'harley') {
    for (const [i, z] of [[0, 0.24], [1, -0.12]]) {
      const c = style === 3 ? K : style === 2 ? '#9aa1aa' : SIL, y = 0.25 + i * 0.1, x = -0.19 - i * 0.012, end = style === 3 ? -0.52 + i * 0.1 : style === 1 ? -1.16 : -1.02, up = style === 1 ? 0.07 : style === 3 ? 0 : 0.02;
      line(P, c, 0.027, [[-0.08, 0.68, z], [-0.17, 0.62, z + 0.07], [x, y + 0.06, z + 0.02], [x, y, z - 0.12]]); bar(P, c, 0.027, [x, y, z - 0.12], [x, y, -0.38], 0.03, 14); if (style === 2) burnt(0.031, [x, y, z - 0.14], [x, y, -0.3]);
      bar(P, c, style === 3 ? 0.032 : 0.045, [x, y, -0.36], [x, y + up, end], style === 1 ? 0.062 : style === 3 ? 0.034 : 0.047, 16); if (style === 2) burnt(0.05, [x, y + up, end + 0.14], [x, y + up, end]); bar(P, blk, style === 3 ? 0.026 : 0.036, [x, y + up, end + 0.01], [x, y + up, end - 0.006], style === 3 ? 0.026 : 0.036, 14);
    }
  } else {
    const { w, L } = o, y = 0.25 + (o.cab ? 0.1 : (o.lift || 0) * 0.5), z = -L - (o.cab ? 0.14 : 0.02), x = w * 0.62;
    if (style === 1) for (const s of [-1, 1]) { tip(SIL, 0.046, s * x, y, z - 0.03, 0.34); tip(SIL, 0.046, s * (x - 0.11), y, z - 0.03, 0.34); }
    else if (style === 2) { bar(P, '#9aa1aa', 0.07, [-x, y, z + 0.5], [-x, y + 0.03, z + 0.06], 0.078, 18); burnt(0.08, [-x, y + 0.03, z + 0.08], [-x, y + 0.045, z - 0.08]); bar(P, blk, 0.066, [-x, y + 0.045, z - 0.07], [-x, y + 0.046, z - 0.086], 0.066, 16); }
    else if (style === 3) for (const s of [-1, 1]) { tip('#2a2d33', 0.055, s * 0.075, y + 0.03, z - 0.05, 0.3); bar(P, '#c8202a', 0.0585, [s * 0.075, y + 0.03, z + 0.05], [s * 0.075, y + 0.03, z + 0.02], 0.0585, 16); }
    else { tip(SIL, 0.03, -x, y - 0.01, z, 0.24); bar(P, '#5d626a', 0.02, [-x, y - 0.01, z + 0.9], [-x, y - 0.01, z + 0.24]); bx(P, '#5d626a', 0.16, 0.1, 0.4, -x + 0.02, y - 0.01, z + 0.62); bx(P, '#5d626a', 0.03, 0.05, 0.03, -x, y + 0.04, z + 0.2); }
  }
  return mergeGeometries(P);
}
const SINK = [0, 0.035, 0.065];
export const sink = (kind, low) => SINK[low || 0] * (kind === 'fourdoor' || kind === 'fortuner' ? 1.5 : TYRES[kind][1] < 0.15 ? 0.8 : 1);
const SHAPES = new Map(), shared = (key, make) => { if (!SHAPES.has(key)) SHAPES.set(key, make()); return SHAPES.get(key); };
// dress({ color, dcol (hex), r rims, l low, d decal, p pipe }): changes what it has on
export function buildOwn(kind) {
  const s = shared(kind, () => shapes(kind, PAINT, {})), g = new THREE.Group(), coat = litMat({ vertexColors: true }, { roughness: 0.34, metalness: 0.25 }), ink = litMat({ vertexColors: true }, { roughness: 0.45, metalness: 0.2 }); coat.tint = ink.tint = true;
  const mesh = (geo, mat = vmatF()) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; g.add(m); return m; };
  const wheels = s.wheels.map(([, x, y, z]) => { const m = mesh(shared(`rim ${TYRES[kind][0]} ${TYRES[kind][1]} 0`, () => rims(kind, 0))); m.position.set(x, y, z); m.rotation.order = 'YXZ'; return m; });
  let front = null; if (s.front) { front = new THREE.Group(); g.add(front); for (const m of [mesh(s.front), mesh(s.shield, coat)]) front.add(m); front.position.copy(wheels[0].position); front.rotation.order = 'YXZ'; }
  const body = mesh(s.body), paint = mesh(s.paint, coat), decal = mesh(s.paint, ink), pipe = mesh(shared(`pipe ${kind} 0`, () => pipes(kind, s.O, 0))); decal.visible = false; decal.castShadow = false;
  const dress = (t) => {
    coat.color.set(t.color); ink.color.set(t.dcol);
    for (const w of wheels) w.geometry = shared(`rim ${TYRES[kind][0]} ${TYRES[kind][1]} ${t.r}`, () => rims(kind, t.r));
    pipe.geometry = shared(`pipe ${kind} ${t.p}`, () => pipes(kind, s.O, t.p)); decal.visible = t.d > 0; if (t.d > 0) decal.geometry = shared(`decal ${kind} ${t.d}`, () => decals(kind, s.O, t.d));
    for (const m of [body, paint, decal, pipe]) m.position.y = -sink(kind, t.l);
  };
  return { group: g, wheels, front, body, full: null, skins: [body, paint, decal], dress };
}

// A dent: what lies within `r` of (x, y, z) is pushed `d` along (dx, dz), crumpled and scratched. A new shape; the old one stays as it was
export function dent(geo, x, y, z, dx, dz, r, d) {
  const g = geo.clone(), p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color;
  for (let i = 0; i < p.count; i++) {
    const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), q = Math.hypot(X - x, (Y - y) * 0.8, Z - z) / r;
    if (q >= 1) continue;
    const w = (1 - q * q) ** 2, k = w * d * (0.65 + 0.35 * Math.sin(X * 23 + Y * 17 + Z * 29)), e = w * 0.55, a = Math.sin(X * 41 + Z * 13) * e, b = Math.sin(Y * 37 + X * 11) * e, f = Math.sin(Z * 43 + Y * 19) * e, l = Math.hypot(n.getX(i) + a, n.getY(i) + b, n.getZ(i) + f) || 1, s = 1 - w * 0.4;
    p.setXYZ(i, X + dx * k, Y - k * 0.12, Z + dz * k); n.setXYZ(i, (n.getX(i) + a) / l, (n.getY(i) + b) / l, (n.getZ(i) + f) / l); c.setXYZ(i, c.getX(i) * s, c.getY(i) * s, c.getZ(i) * s);
  }
  return g;
}
// The same, burnt out: soot over everything
export function burn(geo) {
  const g = geo.clone(), p = g.attributes.position, c = g.attributes.color;
  for (let i = 0; i < p.count; i++) { const k = 0.16 + 0.1 * Math.sin(p.getX(i) * 5 + p.getZ(i) * 3) * Math.sin(p.getY(i) * 7), s = 0.012; c.setXYZ(i, c.getX(i) * k + s, c.getY(i) * k + s, c.getZ(i) * k + s); }
  return g;
}

// Words on the doors, and the flashing lights of a police car.
let signs = {};
function sign(text, color) {
  const key = text + color;
  if (signs[key]) return signs[key];
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const x = c.getContext('2d'); x.font = `800 50px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = color; x.fillText(text, 128, 34);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return signs[key] = litMat({ map: t, transparent: true, alphaTest: 0.35 });
}
export function letter(v, text, color, spots) {
  const l = spots.map(([w, x, y, z, ry, rx = 0]) => { const g = new THREE.PlaneGeometry(w, w / 4); if (rx) g.rotateX(rx); g.rotateY(ry); g.translate(x, y, z); return g; });
  v.group.add(new THREE.Mesh(mergeGeometries(l), sign(text, color)));
}
export function lightBar(v, y, z) {
  v.beacons = ['#ff2a2a', '#2f6bff'].map((c, i) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.13, 0.22), new THREE.MeshBasicMaterial({ color: c })), glow = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), new THREE.MeshBasicMaterial({ map: glowTex(), color: c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    m.position.set((i ? -1 : 1) * 0.36, y, z); glow.position.copy(m.position); glow.position.y += 0.1; glow.visible = false;
    v.group.add(m, glow);
    return { m, glow, on: new THREE.Color(c), off: new THREE.Color(c).multiplyScalar(0.22) };
  });
}
let glowT = null;
// smoke: a heap of soft round clouds, so that a puff has edges (wreck.js)
let smokeT = null;
export function smokeTex() {
  if (smokeT) return smokeT;
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d'), R = rng(77);
  for (let i = 0; i < 34; i++) {
    const a = R.range(0, Math.PI * 2), d = 42 * Math.sqrt(R.range(0, 1)), r = R.range(18, 30) * (1.15 - d / 80), u = 64 + Math.cos(a) * d, v = 64 + Math.sin(a) * d, g = x.createRadialGradient(u, v, 0, u, v, r), k = R.range(0.3, 0.5);
    g.addColorStop(0, `rgba(255,255,255,${k})`); g.addColorStop(0.55, `rgba(255,255,255,${k * 0.7})`); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  }
  return smokeT = new THREE.CanvasTexture(c);
}
export function glowTex() {
  if (glowT) return glowT;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return glowT = new THREE.CanvasTexture(c);
}
