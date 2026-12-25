// Vehicles: motorbikes (มอไซค์), bicycles and pickups (กระบะ). Arcade driving for the player,
// simple lane-following traffic on the road (drive on the left); how they sit on the ground
// and tumble after a crash is in chassis.js.
import * as THREE from 'three';
import { litMat } from '../world/builder.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { G } from '../core/game.js';
import { clamp, damp, dampAngle, lerp, rng, angleDiff } from '../core/util.js';
import { roadAt, roadLength, roadNearest, roadZAt, BOUNDS } from '../world/campus.js';
import { Humanoid } from './humanoid.js';
import { villagerLook } from './looks.js';
import { FONT } from '../world/textures.js';
import { calm, follow, loosen, tumble, right, pose, place, tilt, settle } from './chassis.js';

let vmatC = null, wheelC = null;
export const vmatF = () => vmatC || (vmatC = litMat({ vertexColors: true }, { roughness: 0.38, metalness: 0.25 }));
// feet height that puts a rider of height H on the seat
const rideY = (spec, H) => spec.seatY + 0.06 - 0.52 * H;
const wheelF = () => wheelC || (wheelC = litMat({ color: 0x1b1b1d }, { roughness: 0.85 }));

export function colored(geo, color) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.deleteAttribute('uv');
  const c = new THREE.Color(color);
  const n = g.attributes.position.count;
  const col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const k = 0.9 + 0.1 * (g.attributes.normal.getY(i) * 0.5 + 0.5); col[i * 3] = c.r * k; col[i * 3 + 1] = c.g * k; col[i * 3 + 2] = c.b * k; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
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
// e: 2 an ellipse, more: squarer
function loft(list, color, rings, axis = 'z', e = 2.5, n = 18) {
  const P = [], I = [], at = (r, a) => { const c = Math.cos(a), s = Math.sin(a), u = r[2] * Math.sign(c) * Math.abs(c) ** (2 / e), w = r[1] + r[3] * Math.sign(s) * Math.abs(s) ** (2 / e); return axis === 'z' ? [u, w, r[0]] : [u, r[0], w]; };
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

const SPECS = {
  bike: { name: 'มอเตอร์ไซค์', max: 17, accel: 6.5, brake: 14, rev: 2.5, wheelbase: 1.25, steer: 0.6, r: 0.38, len: 0.65, seatY: 0.72, eye: 0.9, camDist: 3.6, wheelR: 0.3, engine: 'bike', lean: true },
  bicycle: { name: 'จักรยาน', max: 8.5, accel: 3.2, brake: 9, rev: 1.2, wheelbase: 1.05, steer: 0.7, r: 0.32, len: 0.55, seatY: 0.85, eye: 0.82, camDist: 3.2, wheelR: 0.34, engine: null, lean: true },
  pickup: { name: 'รถกระบะ', max: 24, accel: 5.5, brake: 12, rev: 4, wheelbase: 3.0, steer: 0.55, r: 0.95, len: 1.55, seatY: 0.75, eye: 0.62, camDist: 6.5, wheelR: 0.38, engine: 'car', voice: 'diesel', lean: false, car: true },
  van: { name: 'รถตู้', max: 23, accel: 4.8, brake: 12, rev: 4, wheelbase: 3.1, steer: 0.55, r: 1.0, len: 1.75, seatY: 1.05, eye: 0.62, camDist: 7.4, wheelR: 0.36, engine: 'car', voice: 'diesel', lean: false, car: true },
  // tuned ones (user) are a class of their own: they pull hard nearly up to their highest speed, and get there (`tuned`, Vehicles.control)
  redbike: { name: 'มอไซค์แต่งน้ากบ', tuned: true, max: 32, accel: 9.6, brake: 17, rev: 2.5, wheelbase: 1.25, steer: 0.6, r: 0.38, len: 0.65, seatY: 0.66, eye: 0.9, camDist: 3.6, wheelR: 0.3, engine: 'bike', voice: 'tuned', lean: true },
  // ครูบอล's: low, wide and loud, 150 km/h (user). Its film is so dark that nobody is seen inside
  tuner: { name: 'รถแต่งครูบอล', tuned: true, max: 41.7, accel: 11.5, brake: 20, rev: 5, wheelbase: 2.56, steer: 0.55, r: 0.88, len: 1.3, seatY: 0.42, eye: 0.68, camDist: 6, wheelR: 0.32, engine: 'car', voice: 'racer', lean: false, car: true, tinted: true },
  // two pupils' motorbikes (user), ทรงเชง: slim, thin wheels, the seat cut flat, let down a little
  chengA: { name: 'มอไซค์แต่งของตูน 6/3', tuned: true, max: 33.4, accel: 10, brake: 17, rev: 2.5, wheelbase: 1.25, steer: 0.6, r: 0.36, len: 0.65, seatY: 0.66, eye: 0.9, camDist: 3.6, wheelR: 0.3, engine: 'bike', voice: 'tuned', lean: true },
  chengB: { name: 'มอไซค์แต่งของดรีม 6/3', tuned: true, max: 33.4, accel: 10, brake: 17, rev: 2.5, wheelbase: 1.25, steer: 0.6, r: 0.36, len: 0.65, seatY: 0.66, eye: 0.9, camDist: 3.6, wheelR: 0.3, engine: 'bike', voice: 'tuned', lean: true },
  // ป้าจิ๊บ's (user): a round automatic with a flat floor and chrome trim, green, on which she brings the food (game/delivery.js)
  filano: { name: 'แกรนด์ฟิลาโน่ของป้าจิ๊บ', max: 17, accel: 6, brake: 13, rev: 2.5, wheelbase: 1.26, steer: 0.62, r: 0.38, len: 0.62, seatY: 0.77, eye: 0.9, camDist: 3.6, wheelR: 0.24, engine: 'bike', lean: true },
  // กีกี้'s (user): a rounder one, yellow, on which they ride about the school (game/joyride.js)
  giorno: { name: 'จีออโน่ของกีกี้ 5/3', max: 17.5, accel: 6.4, brake: 13, rev: 2.5, wheelbase: 1.24, steer: 0.62, r: 0.38, len: 0.62, seatY: 0.77, eye: 0.9, camDist: 3.6, wheelR: 0.24, engine: 'bike', lean: true },
  // what the police and the army come in (game/force.js)
  police: { name: 'รถตำรวจ', max: 27, accel: 7, brake: 14, rev: 5, wheelbase: 3.0, steer: 0.6, r: 0.95, len: 1.55, seatY: 0.75, eye: 0.62, camDist: 6.5, wheelR: 0.38, engine: 'car', voice: 'diesel', lean: false, car: true },
  jeep: { name: 'รถทหาร', max: 24, accel: 6.5, brake: 13, rev: 5, wheelbase: 2.7, steer: 0.6, r: 0.98, len: 1.35, seatY: 0.85, eye: 0.62, camDist: 6.5, wheelR: 0.44, engine: 'car', voice: 'diesel', lean: false, car: true },
  army: { name: 'รถบรรทุกทหาร', max: 19, accel: 4.4, brake: 11, rev: 4, wheelbase: 3.7, steer: 0.6, r: 1.1, len: 2.2, seatY: 1.35, eye: 0.7, camDist: 9, wheelR: 0.5, engine: 'car', voice: 'diesel', lean: false, car: true }
};

// The seat, and where one stands to get in or on (x: left of the vehicle, z: ahead).
// Thai cars have the wheel on the right. view: the driver's eye in first person (above the ground, ahead), in front of the windscreen.
for (const [k, o] of Object.entries({
  bike: { seat: [0, -0.15], stand: [0.62, -0.05], mountT: 0.8 }, redbike: { seat: [0, -0.15], stand: [0.62, -0.05], mountT: 0.8 }, bicycle: { seat: [0, -0.15], stand: [0.55, -0.05], mountT: 0.75 },
  pickup: { seat: [-0.4, 0.45], view: [1.72, 1.6], stand: [1.4, 0.35], mountT: 1.15, door: { x: 0.9, y: 0.5, z: 1.2, h: 1.12, w: 1.05 } },
  police: { seat: [-0.4, 0.45], view: [1.72, 1.6], stand: [1.4, 0.35], mountT: 1.15, door: { x: 0.9, y: 0.5, z: 1.2, h: 1.12, w: 1.05 } },
  jeep: { seat: [-0.42, 0.2], view: [1.85, 0.8], stand: [1.45, 0.1], mountT: 1.15, door: { x: 0.93, y: 0.62, z: 0.95, h: 1.1, w: 0.98 } },
  army: { seat: [-0.45, 2.1], view: [2.6, 2.95], stand: [1.6, 2.0], mountT: 1.3, door: { x: 1.07, y: 0.95, z: 2.65, h: 1.35, w: 1.0 } },
  tuner: { seat: [-0.38, 0.05], view: [1.42, 0.5], stand: [1.36, 0.1], mountT: 1.15, door: { x: 0.87, y: 0.26, z: 0.72, h: 0.96, w: 1.12 } },
  chengA: { seat: [0, -0.15], stand: [0.62, -0.05], mountT: 0.8 }, chengB: { seat: [0, -0.15], stand: [0.62, -0.05], mountT: 0.8 }, filano: { seat: [0, -0.15], stand: [0.64, -0.05], mountT: 0.8 }, giorno: { seat: [0, -0.15], stand: [0.64, -0.05], mountT: 0.8 },
  van: { seat: [-0.4, 1.35], view: [1.98, 2.25], stand: [1.42, 1.2], mountT: 1.15, door: { x: 0.94, y: 0.42, z: 1.85, h: 1.55, w: 1.05 } }
})) Object.assign(SPECS[k], o);
// kg, with somebody on it (collisions: Vehicles.hit)
for (const [k, mass] of Object.entries({ bicycle: 85, bike: 190, redbike: 190, pickup: 1700, van: 2000, tuner: 1200, chengA: 180, chengB: 180, filano: 165, giorno: 160, police: 1900, jeep: 1900, army: 5200 })) SPECS[k].mass = mass;
// how it stands on the ground (chassis.js): half the track, half the wheelbase, half its width, half its length, its height, its centre of mass, the roof's ends
for (const [k, [track, axle, half, nose, top, com, roof]] of Object.entries({
  bike: [0, 0.63, 0.33, 0.93, 1.05, 0.5], redbike: [0, 0.63, 0.32, 0.93, 1.1, 0.5], chengA: [0, 0.63, 0.31, 0.95, 1.1, 0.5], chengB: [0, 0.63, 0.31, 0.95, 1.1, 0.5], filano: [0, 0.63, 0.32, 0.92, 1.1, 0.48], giorno: [0, 0.63, 0.33, 0.92, 1.1, 0.48], bicycle: [0, 0.54, 0.28, 0.87, 1.0, 0.5],
  pickup: [0.82, 1.55, 0.95, 2.5, 1.74, 0.66, [-0.3, 1.4]], police: [0.82, 1.55, 0.95, 2.5, 1.77, 0.66, [-2.2, 1.4]], van: [0.84, 1.6, 0.98, 2.58, 2.15, 0.8, [-2.4, 1.7]],
  tuner: [0.79, 1.28, 0.95, 2.18, 1.35, 0.48, [-0.9, 0.5]], jeep: [0.84, 1.36, 0.95, 2.15, 2.0, 0.78, [-1.9, 0.5]], army: [0.92, 2.1, 1.1, 3.4, 2.9, 1.1, [-3.2, 2.7]]
})) Object.assign(SPECS[k], { track, axle, half, nose, top, com, roof });
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// Where a body is while getting on (u from 0, standing beside, to 1, seated), in
// the vehicle's frame. side: 1 from its left, -1 from its right.
function mountAt(spec, H, u, side) {
  const ry = rideY(spec, H), [sx, sz] = spec.seat, [tx, tz] = spec.stand;
  if (spec.car) {
    const k = ss(0.3, 0.74, u);
    return { x: lerp(side * tx, sx, k), y: lerp(0, ry, ss(0.34, 0.8, u)), z: lerp(tz, sz, k), h: lerp(-side * Math.PI / 2, 0, ss(0.36, 0.86, u)), door: ss(0, 0.26, u) * (1 - ss(0.8, 1, u)) };
  }
  const k = ss(0.3, 0.8, u);
  return { x: lerp(side * tx, sx, k), y: lerp(0, ry, ss(0.4, 0.88, u)) + 0.09 * Math.sin(Math.PI * ss(0.25, 0.85, u)), z: lerp(tz, sz, k), h: -side * 0.45 * (1 - ss(0, 0.42, u)), door: 0 };
}

function buildModel(kind, color) {
  const P = [];
  const g = new THREE.Group();
  const wheels = [];
  const W = [];
  const addWheel = (x, y, z, r, w) => {
    const wg = new THREE.CylinderGeometry(r, r, w, 14);
    wg.rotateZ(Math.PI / 2);
    const m = new THREE.Mesh(wg, wheelF());
    m.position.set(x, y, z);
    m.castShadow = true;
    g.add(m); wheels.push(m);
    // copy for the merged "parked" model
    const wc = wg.clone(); wc.translate(x, y, z); W.push(colored(wc, '#1b1b1d'));
  };
  if (kind === 'bike') {
    bx(P, color, 0.34, 0.28, 0.9, 0, 0.52, -0.05);           // body
    bx(P, '#1a1a1a', 0.3, 0.12, 0.62, 0, 0.72, -0.12);       // seat
    bx(P, color, 0.3, 0.5, 0.18, 0, 0.75, 0.5, -0.35);       // front shield
    bx(P, '#dddddd', 0.12, 0.14, 0.06, 0, 0.98, 0.62);       // headlight
    bx(P, '#333', 0.7, 0.04, 0.04, 0, 1.02, 0.5);            // handlebar
    bx(P, '#666', 0.05, 0.6, 0.05, 0, 0.62, 0.6, 0.35);      // fork
    bx(P, '#aa1111', 0.14, 0.06, 0.04, 0, 0.66, -0.55);      // tail light
    bx(P, '#555', 0.1, 0.1, 0.5, 0.15, 0.3, -0.35);          // exhaust
    bx(P, '#222', 0.22, 0.06, 0.3, 0, 0.32, 0.12);           // footboard
    addWheel(0, 0.3, 0.68, 0.3, 0.1); addWheel(0, 0.3, -0.58, 0.3, 0.12);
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
      bar(P, sil, 0.016, [m * 0.062, 0.6, 0.555], [m * 0.062, 0.3, 0.68]); bar(P, k, 0.021, [m * 0.062, 0.84, 0.455], [m * 0.062, 0.52, 0.588]);          // forks
      bar(P, k, 0.015, [m * 0.07, 0.32, -0.12], [m * 0.075, 0.3, -0.58]);                                                                                     // swing arm
      bar(P, sil, 0.011, [m * 0.108, 0.6, -0.44], [m * 0.095, 0.32, -0.55]); for (let i = 0; i < 6; i++) { const t = 0.14 + i * 0.1; bar(P, red ? '#ffd21f' : '#c81420', 0.024, [m * (0.108 - 0.013 * t), 0.6 - 0.28 * t, -0.44 - 0.11 * t], [m * (0.108 - 0.013 * (t + 0.05)), 0.6 - 0.28 * (t + 0.05), -0.44 - 0.11 * (t + 0.05)]); } // springs
      bar(P, k, 0.013, [0, 0.975, 0.38], [m * 0.24, 0.965, 0.31]); bar(P, k, 0.018, [m * 0.19, 0.967, 0.325], [m * 0.3, 0.96, 0.29]); bar(P, rimC, 0.007, [m * 0.2, 0.985, 0.37], [m * 0.29, 0.98, 0.345]); // low handlebar, grips, levers
      bar(P, k, 0.005, [m * 0.17, 0.97, 0.34], [m * 0.215, 1.07, 0.35]); { const g = new THREE.CylinderGeometry(0.034, 0.034, 0.012, 14); g.rotateX(Math.PI / 2); g.translate(m * 0.222, 1.09, 0.35); P.push(colored(g, k)); } // little round mirrors
      bar(P, sil, 0.011, [m * 0.09, 0.27, 0.0], [m * 0.21, 0.27, 0.02]);                                                                                      // foot pegs
      bx(P, '#ff9a2a', 0.05, 0.025, 0.03, m * 0.12, 0.72, -0.83);
    }
    prof(P, color, [[0.3, 0.92], [0.44, 0.9], [0.54, 0.96], [0.5, 1.02], [0.36, 1.03]], 0.2, 0, 0.02); bx(P, '#f4f8ff', 0.13, 0.055, 0.04, 0, 0.962, 0.53, -0.4); bx(P, k, 0.11, 0.02, 0.09, 0, 1.035, 0.4); // headlamp and dials
    prof(P, color, [[0.5, 0.585], [0.62, 0.628], [0.76, 0.62], [0.9, 0.55], [0.76, 0.605], [0.62, 0.612]], 0.07, 0, 0.004);                                   // front mudguard
    cyl(P, sil, 0.1, 0.006, 0.05, 0.3, 0.68, 'x', 18); cyl(P, sil, 0.085, 0.006, 0.06, 0.3, -0.58, 'x', 18);                                                  // discs
    bar(P, sil, 0.018, [-0.05, 0.31, 0.27], [-0.11, 0.21, 0.12]); bar(P, sil, 0.018, [-0.11, 0.21, 0.12], [-0.13, 0.25, -0.22]); bar(P, sil, 0.024, [-0.13, 0.25, -0.22], [-0.15, 0.42, -0.78], 0.046, 14); bar(P, k, 0.034, [-0.15, 0.42, -0.779], [-0.1503, 0.4215, -0.785], 0.034, 12); // the pipe, long and thin, open at the end
    bx(P, '#e01818', 0.11, 0.035, 0.03, 0, 0.745, -0.9); bx(P, '#f4f4f0', 0.15, 0.1, 0.008, 0, 0.62, -0.87, 0.45);
    for (const z of [0.68, -0.58]) { const wg = wire(0.3, rimC), m = new THREE.Mesh(wg, vmatF()); m.position.set(0, 0.3, z); m.castShadow = true; g.add(m); wheels.push(m); W.push(wg.clone().translate(0, 0.3, z)); }
    for (const q of [...P, ...W]) q.translate(0, 0.035, 0); for (const w of wheels) w.position.y += 0.035; // (tyres this thin must not sink into the road)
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
      q.rotateZ(Math.PI / 2); q.translate(0, 0.24, 0.66); P.push(colored(q, color)); }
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
      bar(P, gr, 0.02, [m * 0.072, 0.5, 0.52], [m * 0.072, 0.24, 0.66]);                                                                                 // forks
      bar(P, sil, 0.026, [m * 0.125, 0.5, -0.56], [m * 0.125, 0.27, -0.6], 0.02);
    }
    if (gi) { for (const y of [0.52, 0.55, 0.58]) bx(P, k, 0.13, 0.012, 0.012, 0, y, 0.528); line(sil, 0.009, [[-0.13, 0.655, 0.5], [-0.06, 0.64, 0.526], [0, 0.636, 0.532], [0.06, 0.64, 0.526], [0.13, 0.655, 0.5]]); } // (a grille, and a chrome smile over it)
    else line(sil, 0.011, [[0, 0.4, 0.507], [0, 0.55, 0.533], [0, 0.7, 0.522], [0, 0.82, 0.488], [0, 0.93, 0.443]]);
    if (!gi) ball(sil, 0.026, 0.026, 0.01, 0, 0.635, 0.532);        // the chrome line down the front
    ball('#d81c1c', 0.075, 0.028, 0.022, 0, 0.7, -0.905); bx(P, k, 0.13, 0.2, 0.02, 0, 0.5, -0.85, 0.32); bx(P, '#f4f4f0', 0.15, 0.1, 0.008, 0, 0.5, -0.866, 0.32);    // tail lamp, number plate
    bx(P, '#80868e', 0.1, 0.14, 0.4, 0.125, 0.25, -0.4); cyl(P, '#6b7078', 0.075, 0.12, 0.13, 0.25, -0.24, 'x', 16); bx(P, k, 0.2, 0.16, 0.3, 0, 0.29, -0.16);           // the works
    bar(P, k, 0.045, [-0.15, 0.25, -0.24], [-0.165, 0.3, -0.76], 0.056, 14); bar(P, sil, 0.051, [-0.155, 0.268, -0.42], [-0.161, 0.29, -0.64], 0.056, 14); bar(P, gr, 0.03, [-0.165, 0.3, -0.75], [-0.166, 0.302, -0.785], 0.03, 12); // exhaust
    bar(P, sil, 0.006, [0.1, 0.2, 0.0], [0.19, 0.03, 0.03]);                                                                                             // the stand
    for (const z of [0.66, -0.6]) { const wg = cast(0.24, 0.1, sil), m = new THREE.Mesh(wg, vmatF()); m.position.set(0, 0.24, z); m.castShadow = true; g.add(m); wheels.push(m); W.push(wg.clone().translate(0, 0.24, z)); }
    for (const q of [...P, ...W]) q.translate(0, 0.018, 0); for (const w of wheels) w.position.y += 0.018;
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
  } else {
    // pickup truck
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
    if (kind === 'police') { // dark red along the sides, a cover on the back, the bar for the lights
      bx(P, '#6d1220', 1.83, 0.22, 4.92, 0, 0.62, 0); bx(P, '#6d1220', 1.735, 0.1, 1.3, 0, 1.055, 1.82);
      bx(P, color, 1.78, 0.62, 2.35, 0, 1.38, -1.28); bx(P, '#1d2a3a', 1.8, 0.3, 1.8, 0, 1.44, -1.3); bx(P, color, 1.74, 0.07, 2.4, 0, 1.71, -1.28);
      bx(P, '#17181b', 1.7, 0.34, 0.12, 0, 0.72, 2.55); bx(P, '#17181b', 1.36, 0.05, 0.3, 0, 1.77, 0.55); bx(P, '#17181b', 0.02, 0.9, 0.02, 0.7, 2.1, -0.4);
    }
  }
  const body = new THREE.Mesh(mergeGeometries(P), vmatF());
  body.castShadow = true;
  g.add(body);
  // parked vehicles draw body + wheels as one mesh (fewer draw calls)
  const full = new THREE.Mesh(mergeGeometries([...P.map((x) => x.clone()), ...W]), vmatF());
  full.castShadow = true;
  full.visible = false;
  g.add(full);
  return { group: g, wheels, body, full };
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
export function glowTex() {
  if (glowT) return glowT;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return glowT = new THREE.CanvasTexture(c);
}

export class Vehicle {
  constructor(kind, color, x, z, heading, opts = {}) {
    this.kind = kind; this.color = color;
    this.spec = SPECS[kind];
    this.fallen = 0; // lying on its side
    const m = buildModel(kind, color);
    this.group = m.group; this.group.rotation.order = 'YXZ'; this.wheels = m.wheels; this.body = m.body; this.full = m.full;
    this.pos = new THREE.Vector3(x, (opts.y || 0) + (G.terrain ? G.terrain.h(x, z) : 0), z);
    this.heading = heading;
    this.speed = 0;
    this.knock = null; // { x, z, w }: thrown sideways and round by a collision
    this.steerAng = 0;
    this.lean = 0;
    this.vy = 0;
    this.pitch = this.roll = this.air = this.gap = this.turnP = 0; // (up in front, up on the left; chassis.js)
    this.sway = this.rollOut = this.dip = this.lastSp = this.takeP = 0;
    this.tum = this.tip = this.ease = null; // tumbling, lying on its side or its roof, being set right
    this.driver = null;
    this.ai = opts.ai || null;
    this.parked = !this.ai;
    this.owner = opts.owner || null;
    this.id = 'veh' + (Vehicle.nextId = (Vehicle.nextId || 0) + 1);
    this.camDist = this.spec.camDist;
    this.eyeOffset = this.spec.eye;
    this.kick = 0; // bike kickstand lean when parked
    this.wheelRot = 0;
    this.hornT = 0;
  }
  seatWorld() { const [x, z] = this.spec.seat, w = this.toWorld(x, z); return { x: w[0], y: this.pos.y + this.spec.seatY, z: w[1] }; }
  toWorld(x, z) { const c = Math.cos(this.heading), s = Math.sin(this.heading); return [this.pos.x + x * c + z * s, this.pos.z - x * s + z * c]; }
  // which side of the vehicle a place is on: 1 left, -1 right
  sideOf(x, z) { return (x - this.pos.x) * Math.cos(this.heading) - (z - this.pos.z) * Math.sin(this.heading) < 0 ? -1 : 1; }
  // a door that only shows while somebody gets in or out
  openDoor(side, k) {
    const D = this.spec.door;
    if (!D) return;
    if (!this.door) {
      const g = new THREE.Group(), P = [], glass = D.h * 0.36;
      bx(P, this.color, 0.05, D.h - glass, D.w, 0, (D.h - glass) / 2, -D.w / 2); bx(P, '#1d2a3a', 0.04, glass, D.w * 0.92, 0, D.h - glass / 2, -D.w / 2);
      g.add(new THREE.Mesh(mergeGeometries(P), vmatF()));
      const hole = new THREE.Mesh(new THREE.BoxGeometry(0.02, D.h * 0.94, D.w * 0.94), litMat({ color: 0x0c0d10 }));
      this.door = { g, hole }; this.group.add(g, hole);
    }
    const { g, hole } = this.door;
    g.visible = hole.visible = k > 0.01;
    g.position.set(side * D.x, D.y, D.z); g.rotation.y = -side * k * 1.15;
    hole.position.set(side * (D.x + 0.008), D.y + D.h / 2, D.z - D.w / 2);
  }
  forward() { return [Math.sin(this.heading), Math.cos(this.heading)]; }
}

export class Vehicles {
  constructor(scene) {
    this.scene = scene;
    this.list = [];
    this.R = rng(99);
  }
  add(v) { this.list.push(v); this.scene.add(v.group); settle(v); this.sync(v, 0); return v; }
  remove(v) { const i = this.list.indexOf(v); if (i >= 0) { this.list.splice(i, 1); this.scene.remove(v.group); } }

  spawnAll() {
    const R = this.R;
    // parked student motorbikes + bicycles in the garage behind อาคารการงาน
    const colors = ['#c0392b', '#1d3fa8', '#111111', '#e8e8e8', '#27ae60', '#8e44ad', '#f39c12'];
    for (let i = 0; i < 9; i++) this.add(new Vehicle('bike', R.pick(colors), 89.9, -29.6 + i * 2.1 + Math.floor(i / 3) * 1.1, Math.PI / 2 + R.range(-0.1, 0.1)));
    for (let i = 0; i < 5; i++) this.add(new Vehicle('bicycle', R.pick(['#2c7be5', '#e74c3c', '#7ed957', '#ffd21f']), 89.9, -5.4 + i * 1.25, Math.PI / 2));
    // teacher cars near the admin building / houses
    this.add(new Vehicle('pickup', '#e8e8e8', 45, -61.4, Math.PI / 2));
    this.add(new Vehicle('pickup', '#7f8c8d', 48.5, -67, -Math.PI / 2));
    this.add(new Vehicle('bike', '#111', 89.6, 44.6, -Math.PI / 2)); // guard's bike, by the deputy's room
    this.add(new Vehicle('bicycle', '#ffd21f', 74.4, 16.2, 0));    // near 3R station, clear of the way in
    // traffic on the road (keeps left)
    const L = roadLength();
    this.roadMin = this.roadS(BOUNDS.x0 + 20); this.roadMax = this.roadS(BOUNDS.x1 - 20);
    for (let i = 0; i < 7; i++) {
      const kind = i % 3 === 2 ? 'pickup' : 'bike';
      const dir = i % 2 ? 1 : -1;
      const s = lerp(this.roadMin, this.roadMax, (i + 0.5) / 7);
      const p = roadAt(s);
      const v = this.add(new Vehicle(kind, R.pick(kind === 'pickup' ? ['#e8e8e8', '#2c3e50', '#c0392b', '#7f8c8d'] : colors), p.x, p.z, 0, { ai: { s, dir, cruise: kind === 'pickup' ? R.range(9, 12) : R.range(8, 11), lane: kind === 'pickup' ? 1.9 : 2.6 } }));
      v.riderModel = new Humanoid(villagerLook(R), true);
      v.group.add(v.riderModel.mesh);
      v.riderModel.set('ride', true);
      if (kind === 'pickup') v.riderModel.mesh.visible = false;
      else v.riderModel.mesh.position.set(0, rideY(v.spec, v.riderModel.H), -0.15);
      v.round = { cruise: v.ai.cruise, lane: v.ai.lane };
      // the same person on foot, for when they come off it
      const o = v.riderModel.o;
      v.rider = G.npcs.add({ id: 'rider' + i, name: 'ชาวบ้าน', type: 'villager', title: 'ชาวบ้านไม้เรียง', look: o, rides: v, say: ['ขับรถดี ๆ กันนะ', 'รีบไปตลาดหู', 'ถนนเส้นนี้รถเร็วนะ ระวังกันด้วย'] }, rng(700 + i));
    }
    G.on('timeSkip', () => { for (const v of this.list) if (v.round && !v.ai && !v.driver) this.backToTraffic(v); });
    this.spawnNakob();
    // ตูน's red bike in the deputy's yard, ดรีม's black one behind the closed toilets (user)
    this.toonBike = this.add(new Vehicle('chengA', '#cf1420', 97.0, 44.5, -1.95));
    letter(this.toonBike, 'ตูน 6/3', '#ffffff', [[0.22, 0.105, 0.565, -0.2, Math.PI / 2], [0.22, -0.105, 0.565, -0.2, -Math.PI / 2]]);
    this.dreamBike = this.add(new Vehicle('chengB', '#17181c', -70.3, -3.4, 0.35));
    letter(this.dreamBike, 'DREAM', '#e0b84a', [[0.22, 0.105, 0.565, -0.2, Math.PI / 2], [0.22, -0.105, 0.565, -0.2, -Math.PI / 2]]);
    { const n = G.npcs.get('toonb'), v = this.toonBike; v.crew = new Humanoid(n.def.look, true); v.crew.set('ride', true); v.crew.mesh.visible = false; v.crew.mesh.position.set(0, rideY(v.spec, v.crew.H), -0.15); v.group.add(v.crew.mesh); }
    // ครูบอล's car, in front of the pavilions by the pétanque courts (user)
    this.tuner = this.add(new Vehicle('tuner', '#d3161f', -37.6, 9.3, Math.PI / 2 + 0.13));
    letter(this.tuner, 'ครูบอล', '#ffffff', [[1.15, 0.862, 0.47, 0.12, Math.PI / 2], [1.15, -0.862, 0.47, 0.12, -Math.PI / 2]]);
    // (keeper: who has something to say when the player gets into it)
    Object.assign(this.tuner, { keeper: 'tb', words: 'นั่นรถครู! ขับดี ๆ อย่าให้มีรอยนะลูก!' }); Object.assign(this.toonBike, { keeper: 'toonb', words: 'เฮ้ย รถกู! บิดเบา ๆ นะ เพิ่งแต่งมา!', mate: 'toe', mateWords: 'เฮ้ย นั่นรถตูนนะ! บิดเบา ๆ ตูนเพิ่งแต่งมา!' }); Object.assign(this.dreamBike, { keeper: 'dream', words: 'เพื่อน~.... นั่น...รถ...เรา....' });
    this.prized = [this.tuner, this.toonBike, this.dreamBike];
    for (const v of this.prized) { v.home = [v.pos.x, v.pos.y, v.pos.z, v.heading]; v.day = G.clock.day; }
    G.on('timeSkip', () => { for (const v of this.prized) this.carHome(v, true); });
    // ตูน drives round at noon and after school
    this.outings.push({ id: 'toonb', away: null, when: (m) => (m >= 716 && m < 764) || (m >= 934 && m < 1000) ? this.toonBike : null });
    this.outing(this.outings[1], true);
    G.interact.provider((px, py, pz) => {
      const v = this.nearest(px, pz, 2.6);
      if (!v || v.ai || v.route || v.getOn || this.ridden(v)) return null;
      return [{ x: v.pos.x, y: v.pos.y, z: v.pos.z, r: 2.6, any: true, label: 'ขึ้น' + v.spec.name, run: () => this.enter(G.player, v) }];
    });
  }

  // ---- น้ากบ: drives the van before and after school, the red bike at noon,
  // and waits beside them the rest of the day
  get nakobAway() { return this.outings[0].away; }
  isOut(id) { return (!!this.outings && this.outings.some((o) => o.id === id && o.away)) || (!!G.joyride && G.joyride.at && id === G.joyride.n.id); }
  spawnNakob() {
    const n = G.npcs.get('nakob');
    this.van = this.add(new Vehicle('van', '#eceef0', -26.3, 15.8, Math.PI / 2 + 0.26));
    this.redbike = this.add(new Vehicle('redbike', '#c8202a', -22.8, 12.2, Math.PI * 0.8));
    for (const v of [this.van, this.redbike]) {
      v.home = [v.pos.x, v.pos.y, v.pos.z, v.heading];
      v.crew = new Humanoid(n.def.look, true);
      v.crew.set('ride', true);
      v.crew.mesh.visible = false;
      v.crew.mesh.position.set(v.spec.seat[0], rideY(v.spec, v.crew.H), v.spec.car ? 1.2 : -0.15);
      v.group.add(v.crew.mesh);
    }
    this.outings = [{ id: 'nakob', away: null, when: (m) => (m >= 425 && m < 480) || (m >= 930 && m < 1000) ? this.van : m >= 712 && m < 768 ? this.redbike : null }];
    G.on('timeSkip', () => { for (const o of this.outings) this.outing(o, true); });
    this.outing(this.outings[0], true);
  }
  // Somebody with a car of their own takes it on the road at certain hours. o: { id, when(minute) -> car, away: the car they are in }
  outing(o, force = false) {
    const c = G.clock, p = G.player ? G.player.pos : null, n = G.npcs.get(o.id);
    let want = c.weekend && !(c.always && o.id !== 'nakob') ? null : o.when(c.minute);
    if (want && !o.away && (n.out || ['brawl', 'flee', 'box', 'fall', 'chase'].includes(n.state) || n.def.type === 'student' && !n.present && !force)) want = null; // (not today, or busy just now)
    if (want === o.away) return;
    // (they stand by the yard, where the player often is: what is behind the player's back is not seen)
    const yaw = p ? (G.player.vehicle || !['fp', 'tp'].includes(G.player.mode) ? null : G.player.yaw) : 0;
    const sees = (x, z) => { if (!p) return false; const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz); return d < 70 && (d < 14 || yaw == null || dx * Math.sin(yaw) + dz * Math.cos(yaw) > -0.2 * d); }, seen = (v) => sees(v.pos.x, v.pos.z);
    const from = o.away || want;
    // never change over in front of the player, or while the player has the vehicle
    if (from.driver || (want && want.driver)) return;
    if (!force && (seen(from) || (n.present && seen(n)) || (o.away && sees(from.home[0], from.home[2])))) return;
    if (o.away) { // park where it belongs
      const v = o.away;
      v.ai = null; v.locked = false; v.parked = true; if (v.crew) v.crew.mesh.visible = false;
      v.pos.set(v.home[0], v.home[1], v.home[2]); v.heading = v.home[3]; calm(v);
      o.away = null;
      const g = G.npcs.decide(n); // back beside the van at once (nobody is looking)
      n.goal = g; n.goalKey = g.key;
      const t = g.type === 'hide' ? null : G.npcs.goalTarget(n);
      if (t) { n.appear(t.x, t.y, t.z); G.npcs.arrive(n); } else n.hide();
    }
    o.away = want;
    if (want) {
      const s = lerp(this.roadMin, this.roadMax, o.id === 'nakob' ? 0.25 : 0.7), r = roadAt(s);
      want.ai = { s, dir: 1, cruise: want.spec.car ? 10 : 11, lane: 1.7 }; want.locked = true; want.parked = false;
      want.pos.set(r.x, G.terrain.h(r.x, r.z), r.z); want.heading = Math.atan2(r.tx, r.tz);
      calm(want); if (want.crew) { if (n.type === 'student') want.crew.wear(n.model.o); want.crew.mesh.visible = true; } // (in what they have on today)
      n.hide(); n.goal = { key: 'drive', type: 'hide', node: 'houses' }; n.goalKey = 'drive';
    }
  }

  // Left somewhere: the next day it stands in its place again (put there out of the player's sight).
  carHome(v, force = false) {
    const p = G.player && G.player.pos;
    if (v.day === G.clock.day || v.driver || v.ai || v.route || v.getOn) return;
    if (!force && p && Math.min(v.pos.distanceTo(p), Math.hypot(v.home[0] - p.x, v.home[2] - p.z)) < 60) return;
    v.day = G.clock.day; v.parked = true;
    v.pos.set(v.home[0], v.home[1], v.home[2]); v.heading = v.home[3]; calm(v); this.sync(v, 0);
  }

  roadS(x) { return roadNearest(x, roadZAt(x)).s; }

  nearest(x, z, maxD) {
    let best = null, bd = maxD;
    for (const v of this.list) {
      const d = Math.hypot(v.pos.x - x, v.pos.z - z);
      if (d < bd && !v.driver && !v.tum) { bd = d; best = v; }
    }
    return best;
  }

  // somebody still sits on it who is not in the traffic
  ridden(v) { return !v.ai && !!v.riderModel && v.riderModel.mesh.visible; }
  tryEnter(player) {
    const v = this.nearest(player.pos.x, player.pos.z, 2.8);
    if (v && (v.route || v.getOn || this.ridden(v))) { if (v.route && v.wait) G.hud.subtitle(v.rider.name, v.wait, 3); return; } // (still driving up, or somebody is getting off it)
    if (v && !v.ai) this.enter(player, v);
    else if (v && v.locked && Math.abs(v.speed) < 1) G.hud.subtitle(...(v === this.toonBike ? ['ตูน 6/3', 'รอจอดก่อนดิ เดี๋ยวให้ลองขับ'] : ['น้ากบรถตู้', 'รอน้าจอดก่อนนะหู เดี๋ยวให้ลองขับ']), 3);
    else if (v && v.ai && Math.abs(v.speed) < 1) this.enter(player, v, true);
  }

  enter(player, v, jacked = false) {
    if (player.vehicle) return;
    const side = v.sideOf(player.pos.x, player.pos.z);
    if (jacked) {
      // pull the villager off (GTA style): they land on the far side
      const c = Math.cos(v.heading), s = Math.sin(v.heading);
      const n = this.unseat(v, -side * c, side * s, 2.4, 'jack', side);
      G.conduct.report('steal', v.pos, { victim: n });
      G.hud.subtitle('ชาวบ้าน', 'เฮ้ย! รถพี่นะนั่น!', 2.5);
    }
    if (!v.borrowed && !v.force && (v.owner === 'student' || (!v.owner && v.parked)) && G.conduct.report('borrow', v.pos, { vehicle: v })) v.borrowed = true;
    // walk up to it, then on or in: the view follows the body (mountStep)
    const [x, z] = v.toWorld(side * v.spec.stand[0], v.spec.stand[1]), far = Math.hypot(x - player.pos.x, z - player.pos.z), walk = far < 0.15 ? 0 : Math.min(0.75, far / 3);
    player.mount = { v, side, t: 0, walk, dur: v.spec.mountT, sp: walk ? far / walk : 0, x, z, from: player.pos.clone(), h0: player.heading };
    player.dismount = null;
    player.vehicle = v;
    v.driver = player;
    if (v.tip) { G.audio.play('cloth', 0.3); right(v, 0.7); }
    v.parked = false; v.ai = null; v.speed = 0;
    player.seat = null;
    player.crouching = false;
    player.vel.set(0, 0, 0);
    player.lookOffset = angleDiff(v.heading, player.yaw); player.recentering = true;
    G.audio.click();
    G.hud.notify(`ขึ้น${v.spec.name}${G.touch ? '' : ' — <kbd>F</kbd> ลงจากรถ'}`, '', 3);
    if (v.keeper) for (const [id, words] of [[v.keeper, v.words], [v.mate, v.mateWords]]) { const t = id && G.npcs.get(id); if (t && t.present && !t.out && ['idle', 'walk', 'pause', 'sit'].includes(t.state) && t.pos.distanceTo(v.pos) < 22) { t.say(words, 3.5); G.hud.subtitle(t.name, t.speech.text, 3); break; } } // (the owner, or the friend who minds it)
    G.emit('enterVehicle', v);
  }

  // Getting on: the body walks up, swings a leg over (or opens the door and sits
  // down), and only then does the engine start.
  mountStep(player, v, dt) {
    const m = player.mount, M = player.model, mesh = M.mesh;
    m.t += dt;
    if (m.t < m.walk) {
      const k = m.t / m.walk, dx = m.x - m.from.x, dz = m.z - m.from.z;
      mesh.position.set(m.from.x + dx * k, lerp(m.from.y, v.pos.y, k), m.from.z + dz * k);
      const to = k < 0.7 ? Math.atan2(dx, dz) : v.heading;
      m.h0 = dampAngle(m.h0, to, 14, dt);
      mesh.rotation.set(0, m.h0, 0, 'YXZ');
      return;
    }
    m.sp = 0;
    const u = Math.min(1, (m.t - m.walk) / m.dur), q = mountAt(v.spec, M.H, u, m.side);
    M.mount = { u, side: m.side, car: !!v.spec.car };
    const k = ss(0.35, 0.95, u); place(v, q.x, q.y, q.z, mesh.position, k);
    m.h0 = dampAngle(m.h0, v.heading + q.h, u < 0.3 ? 14 : 30, dt);
    mesh.rotation.set(0, u < 0.5 ? m.h0 : v.heading + q.h, 0, 'YXZ'); mesh.quaternion.premultiply(tilt(v, k));
    v.openDoor(m.side, q.door);
    v.fallen *= 1 - ss(0, 0.5, u);
    if (u >= 1) this.mounted(player, v);
  }
  mounted(player, v) {
    player.mount = null; player.model.mount = null; v.fallen = 0;
    v.openDoor(1, 0);
    if (v.spec.car) G.audio.door();
    G.audio.engineStop(v.id); if (v.spec.engine) G.audio.engineStart(v.id, v.spec.voice || v.spec.engine, true);
  }

  // where there is room to stand next to it, rather on the side `pref`
  beside(v, pref) {
    const y = v.pos.y, near = this.list.filter((o) => o !== v && o.spec.car && Math.hypot(o.pos.x - v.pos.x, o.pos.z - v.pos.z) < 6);
    const inCar = (x, z) => near.some((o) => { const dx = x - o.pos.x, dz = z - o.pos.z, c = Math.cos(o.heading), s = Math.sin(o.heading); return Math.abs(dx * c - dz * s) < o.spec.half + 0.32 && Math.abs(dx * s + dz * c) < o.spec.nose + 0.32; });
    for (const [out, along] of [[0.15, 0], [0.15, 0.55], [0.15, -0.55], [0.4, 0]]) for (const side of [pref, -pref]) {
      const [x, z] = v.toWorld(side * (v.spec.stand[0] + out), v.spec.stand[1] + along), g = G.physics.groundAt(x, z, y + 0.6);
      if (Math.abs(g - y) < 0.7 && G.physics.free(x, g + 0.35, z, 0.28, 1.35) && !inCar(x, z) && G.physics.lineOfSight(v.pos.x, y + 1, v.pos.z, x, y + 1, z)) return { side, at: [x, z] };
    }
    return { side: pref, at: v.toWorld(pref * (v.spec.car ? 1.5 : 0.8), 0) };
  }
  // `quick`: thrown off, arrested or fainted — no climbing down
  exit(player, quick = false) {
    const v = player.vehicle;
    if (!v) return;
    const bail = Math.abs(v.speed) > 6, u0 = player.mount ? clamp((player.mount.t - player.mount.walk) / player.mount.dur, 0, 1) : 1, side0 = player.mount ? player.mount.side : 0;
    if (bail) player.damage(Math.abs(v.speed) * 2, 'กระโดดลงจากรถ'); // bail out at speed: tumble
    player.vehicle = null; player.mount = null; player.model.mount = null; v.openDoor(1, 0);
    v.driver = null;
    v.parked = true;
    if (v.spec.engine) G.audio.engineStop(v.id);
    // the kickstand side of a bike, the driver's door of a car; the other side when there is no room
    const y = v.pos.y, { side, at } = this.beside(v, side0 || (v.spec.car ? -1 : 1));
    player.pos.set(at[0], y + 0.05, at[1]);
    G.physics.resolveCircle(player.pos, 0.3, player.pos.y + 0.45, player.pos.y + 1.7);
    player.yaw = player.heading = v.heading;
    player.lookOffset = 0; player.recentering = false;
    player.model.set('ride', false);
    player.model.mesh.visible = true; // (inside a car it is not drawn: sync)
    if (v.home) v.day = G.clock.day; // (stays where it was left, today)
    if (quick || bail || Math.abs(v.speed) > 3 || player.health <= 0 || u0 < 0.3) player.vel.set(v.speed * Math.sin(v.heading) * 0.5, 0, v.speed * Math.cos(v.heading) * 0.5);
    else { v.speed = 0; v.steerAng = 0; player.vel.set(0, 0, 0); player.dismount = { v, side, t: (1 - u0) * v.spec.mountT * 0.85, dur: v.spec.mountT * 0.85 }; }
    G.emit('exitVehicle', v);
  }
  // Getting off: the same way back, ending where player.pos already is. False when done.
  dismountStep(player, dt) {
    const m = player.dismount, v = m.v, M = player.model, mesh = M.mesh;
    m.t += dt;
    const u = Math.max(0, 1 - m.t / m.dur), q = mountAt(v.spec, M.H, u, m.side), k = 1 - ss(0.1, 0.8, u);
    const [sx, sz] = v.toWorld(m.side * v.spec.stand[0], v.spec.stand[1]);
    M.mount = { u, side: m.side, car: !!v.spec.car };
    const t = ss(0.35, 0.95, u), at = place(v, q.x, q.y, q.z, mesh.position, t);
    at.set(at.x + (player.pos.x - sx) * k, lerp(at.y, player.pos.y, 1 - ss(0, 0.5, u)), at.z + (player.pos.z - sz) * k);
    mesh.rotation.set(0, v.heading + q.h * ss(0, 0.3, u), 0, 'YXZ'); mesh.quaternion.premultiply(tilt(v, t));
    v.openDoor(m.side, q.door);
    if (u > 0) return true;
    M.mount = null; player.dismount = null; v.openDoor(1, 0); mesh.rotation.set(0, player.heading, 0);
    if (v.spec.car) G.audio.door();
    return false;
  }

  // ---- villagers coming off their bikes: rammed, hit, or pulled off
  // The rider flies along (dx, dz) and the bike goes down. Returns the person.
  unseat(v, dx, dz, force, cause, side = 0) {
    const n = v.rider;
    if (!n || !v.riderModel || !v.riderModel.mesh || n.present) return null;
    const car = v.spec.car, [x, z] = car ? v.toWorld((side ? -side : 1) * 1.5, 0.3) : [v.pos.x, v.pos.z], sp = v.speed, [fx, fz] = v.forward();
    const by = v.route && v.route.by;
    v.ai = v.route = null; v.getOn = null; v.parked = false; v.riderModel.mesh.visible = false; if (by) by.thrown(v);
    n.life = n.life > 0 ? n.life : 10; n.out = false;
    n.appear(x, v.pos.y, z, v.heading);
    n.goalKey = ''; n.after = null;
    G.npcs.knock(n, dx, dz, force, 'thrown');
    n.knockV.x += fx * sp * 0.5; n.knockV.z += fz * sp * 0.5;
    n.fallT = 3.2;
    if (!car) {
      n.pos.y += Math.max(0, rideY(v.spec, n.model.H)); n.fly = cause === 'jack' ? 1.6 : clamp(1.6 + force * 0.35, 2.2, 5); n.spin = (Math.random() < 0.5 ? -1 : 1) * (cause === 'jack' ? 1 : 4.5);
      v.fallen = 0.001; v.speed = sp * 0.75; v.fallSide = Math.random() < 0.5 ? -1 : 1;
      if (cause !== 'jack' && Math.abs(sp) > 2) { const b = loosen(v); b.w.x += fx * v.fallSide * 2.4; b.w.z += fz * v.fallSide * 2.4; } // (goes down on its side and slides on)
      n.model.blend.ride = 1; n.model.blend.fall = 0;
    }
    n.say(['โอ๊ยยย!', 'เฮ้ย ๆ ๆ!', 'ว้ากกก!'][Math.floor(Math.random() * 3)], 2);
    return n;
  }
  // a rider within reach of the player's arm (npc.js meleeHit) or in the way of a shot
  riderAt(x, y, z, fx, fz, reach, cone = 0.45) {
    let best = null, bd = reach;
    for (const v of this.list) {
      if (!(v.ai || v.route) || !v.rider || v.spec.car || !v.riderModel.mesh.visible) continue;
      const dx = v.pos.x - x, dz = v.pos.z - z, d = Math.hypot(dx, dz);
      if (d < bd && Math.abs(v.pos.y - y) < 1.6 && (dx * fx + dz * fz) / (d || 1) > cone) { bd = d; best = v; }
    }
    return best;
  }
  // back on their feet: pick the bike up and ride on, unless somebody has taken it
  toBike(n, dt) {
    const v = n.def.rides;
    if (v.driver || v.ai || n.pos.distanceTo(v.pos) > 45) { n.state = 'idle'; n.goalKey = ''; return 0; }
    const side = v.sideOf(n.pos.x, n.pos.z), [x, z] = v.toWorld(side * v.spec.stand[0], v.spec.stand[1]), d = Math.hypot(x - n.pos.x, z - n.pos.z);
    n.backT = (n.backT || 0) + dt;
    if (d > 0.2 && n.backT < 25) { const g = G.physics.groundAt(x, z, v.pos.y + 0.6); G.npcs.stepToward(n, x, g, z, 1.9, dt); return 1.9; }
    n.backT = 0;
    this.backToTraffic(v, side);
    return 0;
  }
  backToTraffic(v, side = 0) {
    const n = v.rider, m = v.riderModel;
    if (n.present) n.hide();
    n.out = false; n.life = 10; n.hp = 100; n.goalKey = ''; n.fly = null; n.model.set('fall', false);
    if (!side) { // out of sight: somewhere on the road, away from the player
      const p = G.player.pos;
      let s = 0;
      for (let i = 0; i < 12; i++) { s = lerp(this.roadMin, this.roadMax, Math.random()); const r = roadAt(s); if (Math.hypot(r.x - p.x, r.z - p.z) > 80) break; }
      const r = roadAt(s); v.pos.set(r.x, G.terrain.h(r.x, r.z), r.z);
      v.heading = Math.atan2(r.tx, r.tz);
    }
    const r = roadNearest(v.pos.x, v.pos.z), dir = Math.sin(v.heading) * r.tx + Math.cos(v.heading) * r.tz < 0 ? -1 : 1;
    v.ai = { s: r.s, dir, ...v.round, off: side ? (v.pos.x - r.x) * r.tz * dir - (v.pos.z - r.z) * r.tx * dir - v.round.lane : 0 };
    calm(v); v.parked = false; v.borrowed = false; v.goneT = 0;
    m.mesh.visible = !v.spec.car;
    v.getOn = side && !v.spec.car ? { side, t: 0 } : null;
  }

  pushCircle(pos, r, y) {
    for (const v of this.list) {
      if (v.driver === G.player) continue;
      if (Math.abs(v.pos.x - pos.x) > 4 || Math.abs(v.pos.z - pos.z) > 4 || Math.abs(v.pos.y - y) > 1.5) continue;
      for (const [cx, cz] of this.circles(v)) {
        const dx = pos.x - cx, dz = pos.z - cz, d = Math.hypot(dx, dz), m = r + v.spec.r * (v.spec.car ? 1 : 0.7);
        if (d < m && d > 1e-4) { pos.x += dx / d * (m - d); pos.z += dz / d * (m - d); }
      }
    }
  }
  circles(v) {
    const [fx, fz] = v.forward(), L = v.spec.len;
    return [[v.pos.x + fx * L, v.pos.z + fz * L], [v.pos.x - fx * L, v.pos.z - fz * L], [v.pos.x, v.pos.z]];
  }

  update(dt) {
    const player = G.player;
    this.nakobT = (this.nakobT || 0) - dt;
    if (this.nakobT <= 0) { this.nakobT = 2; for (const o of this.outings) this.outing(o); for (const v of this.prized) this.carHome(v); }
    for (const v of this.list) {
      if (v.tum) this.tumbling(v, dt);
      else if (v.tip && (v.driver || v.ai || v.pos.distanceTo(player.pos) > 90)) { // on its side or its roof: somebody inside gets it up again
        v.tip.t += dt; if (v.driver === player) this.carry(v);
        if (v.driver === player && player.control && !G.ui.modal && G.input.pressed('vehicle')) { G.input.consume('vehicle'); this.exit(player, true); }
        else if (v.tip.t > (v.driver ? 1.1 : 2.2)) { right(v); if (v.ai) v.hitT = 1.1; }
      } else if (v.driver === player) this.drive(v, dt);
      else if (v.ai) this.traffic(v, dt);
      else if (v.route) (v.route.by || G.force).steer(v, dt);
      else {
        v.speed = damp(v.speed, 0, 3, dt); if (Math.abs(v.speed) > 0.05 || v.knock || v.air > 0) this.move(v, dt, false);
        // taken and left somewhere: back on the road once the player has gone away
        if (v.round && !v.rider.present) { v.goneT = v.pos.distanceTo(player.pos) > 90 ? (v.goneT || 0) + dt : 0; if (v.goneT > 25) this.backToTraffic(v); }
      }
      if (v.fallen > 0 && !v.driver) v.fallen = Math.min(1, v.fallen + dt * 2.6);
      this.sync(v, dt);
    }
    this.passing(dt);
  }
  // the engines of those who ride past: the three nearest
  passing(dt) {
    if ((this.passT = (this.passT || 0) - dt) > 0) return;
    this.passT = 0.06;
    const A = G.audio, near = [], hush = (v) => { if (v.heard) { v.heard = false; if (!v.driver && !v.route) A.engineStop(v.id); } };
    for (const v of this.list) {
      const [k, side] = v.ai && v.spec.engine ? A.from(v.pos, 5, 65) : [0];
      if (k > 0.004) near.push([k, side, v]); else hush(v);
    }
    near.sort((a, b) => b[0] - a[0]).forEach(([k, side, v], i) => {
      if (i > 2) { hush(v); return; }
      const [fx, fz] = v.forward(), dx = A.ear.x - v.pos.x, dz = A.ear.z - v.pos.z, to = (fx * dx + fz * dz) / Math.max(1, Math.hypot(dx, dz)) * v.speed;
      v.heard = true;
      A.engineStart(v.id, v.spec.voice || (+v.id.slice(3) % 2 ? 'moped' : 'bike'));
      A.engineSet(v.id, Math.abs(v.speed) / v.spec.max, k, side, 1 + clamp(to / 340, -0.06, 0.06)); // (higher as it comes, lower as it goes)
    });
  }

  drive(v, dt) {
    const inp = G.input, S = v.spec;
    const ctrl = G.player.control && !G.ui.modal && !G.player.mount && !(v.ease && v.ease.hop);
    if (ctrl && inp.pressed('vehicle')) { inp.consume('vehicle'); this.exit(G.player); return; }
    // keys and buttons are either down or up: steering is full even with the throttle on
    const axis = (plus, minus, v) => { const k = (inp.held(plus) ? 1 : 0) - (inp.held(minus) ? 1 : 0); return k || v; };
    const throttle = ctrl && v.air < 0.15 ? axis('forward', 'back', inp.move.y) : 0; // (nothing to push against in the air)
    const steerIn = ctrl ? -axis('right', 'left', inp.move.x) : 0;
    const boost = ctrl && inp.held('sprint') ? 1.15 : 1;
    if (throttle > 0.05) {
      if (v.speed < -0.3) v.speed += S.brake * dt;
      else if (S.tuned) v.speed += S.accel * boost * throttle * dt * (1 - Math.pow(Math.max(0, v.speed) / S.max, 3));
      else v.speed += S.accel * throttle * dt * (1 - Math.max(0, v.speed) / (S.max * boost));
    } else if (throttle < -0.05) {
      if (v.speed > 0.3) v.speed -= S.brake * dt * -throttle;
      else v.speed = Math.max(-S.rev, v.speed - S.accel * 0.6 * dt);
    } else v.speed = damp(v.speed, 0, v.air > 0.1 ? 0.05 : Math.abs(v.speed) < 0.7 ? 5 : 0.6, dt);
    // uphill it labours, downhill it runs
    if (v.air < 0.1 && (Math.abs(throttle) > 0.05 || Math.abs(v.speed) > 0.7)) v.speed -= Math.sin(v.pitch) * (S.engine ? 6.5 : 2) * dt;
    if (ctrl && inp.held('jump')) v.speed = damp(v.speed, 0, 3.5, dt); // handbrake
    let maxSteer = S.steer * (1 - clamp(Math.abs(v.speed) / (S.max * 1.4), 0, 0.65));
    if (S.tuned) maxSteer = Math.min(maxSteer, Math.atan(45 * S.wheelbase / Math.max(1, v.speed * v.speed))); // (as much as the tyres hold: at 150 a touch must not spin it round)
    // a tap only nudges the wheel; held, it turns further and further, to the full
    // lock after about two thirds of a second
    if (Math.abs(steerIn) < 0.05) v.steerT = 0;
    else { if (Math.sign(steerIn) !== v.steerDir) v.steerT = 0; v.steerDir = Math.sign(steerIn); v.steerT = (v.steerT || 0) + dt; }
    const turn = clamp((v.steerT || 0) / 0.65, 0, 1), ease = 0.14 + 0.86 * turn * turn * (3 - 2 * turn);
    v.steerAng = damp(v.steerAng, steerIn * maxSteer * ease, 8, dt);
    if (ctrl && inp.pressed('horn')) { G.audio.horn(v.spec.car ? 'car' : v.kind === 'bicycle' ? 'bell' : 'bike'); this.honked(v); }
    this.move(v, dt, true);
    // engine sound
    if (S.engine) G.audio.engineSet(v.id, clamp(Math.abs(v.speed) / S.max, 0, 1) * 0.9 + (throttle > 0 ? 0.1 : 0), 1);
    G.state.stats.bikeDist += Math.abs(v.speed) * dt;
    // offences: fast driving inside campus
    const c = G.world.campus;
    if (v.kind !== 'bicycle' && Math.abs(v.speed) > 7 && v.pos.x > c.x0 && v.pos.x < c.x1 && v.pos.z > c.z0 && v.pos.z < c.zAt(v.pos.x)) {
      v.speedT = (v.speedT || 0) + dt;
      // the first time a teacher only shouts; keep going like that and it counts
      if (v.speedT > 1.5) {
        const warned = G.time - (this.speedWarn ?? -1e9) < 90;
        v.speedT = warned ? -6 : -5;
        if (warned) G.conduct.report('speeding', v.pos, {});
        else { const w = G.npcs.witnesses(v.pos.x, v.pos.y, v.pos.z); if (w.length) { this.speedWarn = G.time; w[0].say('ขับช้า ๆ หน่อย! ในโรงเรียนนะ!'); G.hud.subtitle(w[0].name, 'ขับช้า ๆ หน่อย! ในโรงเรียนนะ!', 3); } }
      }
    }
    if (v.driver === G.player) this.carry(v);
  }
  // keep the player attached
  carry(v) { const s = v.seatWorld(); G.player.pos.set(s.x, v.pos.y, s.z); G.player.heading = v.heading; }

  // in steps of half a metre: at 150 km/h one frame would carry it right through a wall
  move(v, dt, isPlayer) {
    const n = Math.min(6, Math.max(1, Math.ceil(Math.abs(v.speed) * dt / 0.55))), who = v.driver;
    for (let i = 0; i < n && !(i && (v.tum || v.driver !== who)); i++) this.advance(v, dt / n, isPlayer);
  }
  advance(v, dt, isPlayer) {
    const S = v.spec, P = G.physics, L = S.len, V0 = this.velOf(v);
    if (v.air < 0.15) v.heading += (v.speed / S.wheelbase) * Math.tan(v.steerAng) * dt;
    const fx = Math.sin(v.heading), fz = Math.cos(v.heading), flat = Math.cos(v.pitch); // (up a slope it covers less ground)
    v.pos.x += fx * v.speed * flat * dt;
    v.pos.z += fz * v.speed * flat * dt;
    const K = v.knock;
    if (K) { // sliding on after a collision, until the tyres hold again
      v.pos.x += K.x * dt; v.pos.z += K.z * dt; v.heading += K.w * dt;
      const l = Math.hypot(K.x, K.z), left = l > 0 ? Math.max(0, l - (v.air > 0.1 ? 0 : v.fallen ? 5.5 : 4.6) * dt) / l * Math.exp(-0.5 * dt) : 0;
      K.x *= left; K.z *= left; K.w *= Math.exp(-2.4 * dt);
      if (l < 0.2 && Math.abs(K.w) < 0.12) v.knock = null;
    }
    // cones and lamp posts give way (loose.js), everything else does not: front, back and centre circles
    const [vx, vz] = this.velOf(v);
    G.loose.touch(v, vx, vz);
    let hit = 0;
    for (const k of [1, -1, 0]) {
      const cx = v.pos.x + fx * L * k, cz = v.pos.z + fz * L * k, c = { x: cx, z: cz }, y = v.pos.y + Math.tan(v.pitch) * L * k;
      if (!P.resolveCircle(c, S.r, y + 0.35, y + 1.3, 2)) continue;
      v.pos.x += c.x - cx; v.pos.z += c.z - cz; hit++;
      const n = P.lastNormal, V = this.velOf(v), hard = -(V[0] * n.x + V[1] * n.z);
      if (hard > 0.2) this.wall(v, n, hard, c.x - n.x * S.r, c.z - n.z * S.r, isPlayer, V0);
      if (v.tum || (isPlayer && v.driver !== G.player)) return; // (turned over, or thrown off)
    }
    if (hit) v.speed *= Math.pow(0.3, dt);
    if (this.bump(v, isPlayer)) return;
    // people
    if (G.npcs && !v.route && Math.abs(v.speed) > 2.5) {
      const e = v.speed < 0 ? -L : L, hits = G.npcs.hitAt(v.pos.x + fx * e, v.pos.z + fz * e, S.r + 0.2, fx * v.speed, fz * v.speed, Math.abs(v.speed), isPlayer, S.car ? 1 : v.kind === 'bicycle' ? 0.45 : 0.93, v.pos.y);
      if (hits) { v.speed *= Math.pow(S.car ? 0.6 : v.kind === 'bicycle' ? 0.35 : 0.45, hits); G.player.shake = Math.min(1, G.player.shake + 0.35); } // each one takes a good part of the speed
    }
    // the ground under the wheels
    const land = follow(v, dt);
    if (land > 2.5) {
      v.dip = Math.min(0.16, land * 0.016);
      if (isPlayer) { G.audio.thud(null, clamp(land / 9, 0.3, 1)); G.player.shake = Math.min(1, G.player.shake + land / 16); if (land > 8.5) G.player.damage((land - 6.5) * 2, 'รถตก'); }
      if (!S.car && isPlayer && (land > 10.5 || Math.abs(v.pitch - v.takeP) > 1.05)) { this.spill(v, land); return; }
    }
    if (v.air < 0.1) v.takeP = v.pitch;
    // a car that falls, or tips over on a bank, is on its own
    if (S.car && ((v.gap > 0.5 && v.air > 0.14) || Math.abs(v.roll) > 0.74 || Math.abs(v.pitch) > 1.12)) loosen(v);
    this.bounds(v);
  }
  bounds(v) {
    const x = clamp(v.pos.x, BOUNDS.x0 - 60, BOUNDS.x1 + 60), z = clamp(v.pos.z, BOUNDS.z0 - 60, BOUNDS.z1 + 60);
    if (x !== v.pos.x || z !== v.pos.z) this.nudge(v, x - v.pos.x, z - v.pos.z);
  }
  nudge(v, dx, dz) { v.pos.x += dx; v.pos.z += dz; if (v.tum) { v.tum.p.x += dx; v.tum.p.z += dz; } }

  // off its wheels, turning over: chassis.js does the moving
  tumbling(v, dt) {
    const mine = v.driver === G.player, P = G.player, b = v.tum;
    let wall = 0, col = null, wx = 0, wz = 0;
    const [vx, vz] = this.velOf(v);
    G.loose.touch(v, vx, vz);
    let done = false; // (in short steps as well, or it is through the wall)
    for (let i = 0, n = Math.min(6, Math.max(1, Math.ceil(Math.hypot(vx, vz) * dt / 0.45))); i < n && !done; i++) done = tumble(v, dt / n, (nx, nz, hard, c) => { if (hard > wall) { wall = hard; col = c; wx = nx; wz = nz; } });
    const near = clamp(1 - P.pos.distanceTo(v.pos) / 45, 0, 1);
    if (wall > 2 || b.jolt > 2) { // against a wall, against the ground
      const k = Math.max(wall, b.jolt * 0.8);
      if (wall > 2.5) G.loose.struck(col, wall, wx, wz, v.spec.mass);
      if (near > 0 && G.time > (v.loudT || 0)) { v.loudT = G.time + 0.14; if (v.spec.car && k > 3) G.audio.crash(clamp(k / 15, 0.12, 1), k > 8, mine ? null : v.pos); else G.audio.thud(mine ? null : v.pos, clamp(k / 6, 0.3, 1)); }
      if (mine) { P.shake = Math.min(1, P.shake + k / 12); if (k > 7) { const d = Math.min((k - 6) * 1.5, Math.max(0, 38 - (v.hurt || 0))); v.hurt = (v.hurt || 0) + d; P.damage(d, 'รถพลิกคว่ำ'); } }
    }
    if (mine && v.driver === P) {
      this.carry(v);
      if (v.spec.engine) G.audio.engineSet(v.id, 0.25, 1);
      if (P.control && !G.ui.modal && G.input.pressed('vehicle')) { G.input.consume('vehicle'); this.exit(P); }
    }
    if (done) { v.hurt = 0; v.takeP = v.pitch; if (v.ai && !v.tip) v.hitT = Math.max(v.hitT || 0, 0.9); if (v.route) (v.route.by || G.force).halt(v); return; }
    if (this.bump(v, mine)) return;
    const [ux, uz] = this.velOf(v), sp = Math.hypot(ux, uz);
    if (sp > 3 && v.gap < 2) G.npcs.hitAt(v.pos.x, v.pos.z, v.spec.len * 0.7 + v.spec.r * 0.6, ux, uz, sp, mine, v.spec.car ? 1 : 0.8, v.pos.y);
    this.bounds(v);
  }

  // Against other vehicles. True when that was the end of the ride (thrown off, turned over).
  bump(v, isPlayer) {
    const S = v.spec, was = v.tum;
    for (const o of this.list) {
      if (o === v || Math.abs(o.pos.x - v.pos.x) > 6 || Math.abs(o.pos.z - v.pos.z) > 6 || Math.abs(o.pos.y - v.pos.y) > Math.max(S.top, o.spec.top)) continue;
      for (const [ax, az] of this.circles(v)) for (const [bx2, bz2] of this.circles(o)) {
        const dx = ax - bx2, dz = az - bz2, d = Math.hypot(dx, dz), m = S.r + o.spec.r;
        if (d < m && d > 1e-4) {
          const push = (m - d) * 0.5;
          this.nudge(v, dx / d * push, dz / d * push);
          if ((v.route && v.route.by && o.driver !== G.player) || (o.route && o.route.by && !isPlayer)) continue; // (ป้าจิ๊บ squeezes past)
          if (!o.driver && !o.route && !o.tip && (!o.ai || o.hitT > 0)) this.nudge(o, -dx / d * push, -dz / d * push);
          // into somebody's motorbike: they come off it
          if (isPlayer && (o.ai || o.route) && o.rider && !o.spec.car) {
            const [ox2, oz2] = this.velOf(o), [mx, mz] = this.velOf(v), rx = mx - ox2, rz = mz - oz2, hitV = -(rx * dx + rz * dz) / d;
            if (hitV > 3.5 && Math.hypot(mx, mz) > 3) {
              const f = Math.hypot(rx, rz) || 1, n = this.unseat(o, rx / f, rz / f, Math.min(9, f * 0.7), 'ram');
              if (n) { G.conduct.report('hit', o.pos, { victim: n }); G.player.shake = Math.min(1, G.player.shake + 0.5); if (Math.random() < 0.6) n.after = 'brawl'; }
            }
          }
          this.hit(v, o, dx / d, dz / d, (ax + bx2) / 2, (az + bz2) / 2, isPlayer);
          if ((isPlayer && v.driver !== G.player) || (v.tum && !was)) return true;
        }
      }
    }
    return false;
  }

  // Into something that does not give: thrown back from it by how squarely it was hit, turned by how far off
  // the middle. n points away from the wall, `hard` metres a second into it, (px, pz) the place.
  wall(v, n, hard, px, pz, isPlayer, V0) {
    const S = v.spec, rx = px - v.pos.x, rz = pz - v.pos.z, rn = rz * n.x - rx * n.z, j = (hard > 3 ? 1.2 : 1) * hard / (1 + rn * rn / (S.len * S.len + 0.8));
    if (hard > 2.5) {
      G.loose.struck(n.collider, hard, n.x, n.z, S.mass);
      const near = isPlayer ? 1 : clamp(1 - G.player.pos.distanceTo(v.pos) / 45, 0, 1);
      if (near > 0 && G.time > (v.loudT || 0)) { v.loudT = G.time + 0.2; G.audio.crash(clamp(hard / 16, 0.15, 1), hard > 11 && !!S.car, isPlayer ? null : v.pos); }
      if (isPlayer) G.player.shake = Math.min(1, G.player.shake + 0.2 + hard / 18);
    }
    if (S.car && hard > 9.5) { const b = loosen(v); b.push(n.x * j, j * 0.05, n.z * j, px, b.p.y - 0.36, pz); if (isPlayer) G.player.damage((hard - 8.5) * 1.6, 'รถชน'); return; } // (the back comes up)
    this.shove(v, n.x * j, n.z * j, px, pz);
    if (!S.car && isPlayer && hard > 7.5) { this.spill(v, hard, V0); if (v.tum) v.tum.push(-n.x * hard * 0.3, 1.2, -n.z * hard * 0.3, v.pos.x, v.tum.p.y + 0.45, v.pos.z); }
  }
  // the player comes off a motorbike or a bicycle, which goes down; V: how fast they were going
  spill(v, sp, V = this.velOf(v)) {
    v.fallSide = v.lean > 0 ? 1 : v.lean < 0 ? -1 : Math.random() < 0.5 ? -1 : 1;
    const [fx, fz] = v.forward(), at = v.speed;
    v.speed = 0; this.exit(G.player, true); v.speed = at;
    const b = loosen(v); b.w.x += fx * v.fallSide * 2.2; b.w.z += fz * v.fallSide * 2.2; b.v.y = Math.max(b.v.y, 0.8);
    G.player.vel.set(V[0] * 0.5, 4, V[1] * 0.5);
    G.player.damage(Math.min(26, sp * 1.8), 'รถล้ม');
    G.hud.notify('รถล้ม! ระวังหน่อยนะ', 'bad');
  }

  // Two vehicles meet. (nx, nz) points from `o` to `v`, (px, pz) is where they touch. Each is
  // thrown back by how heavy the other one is and how fast they came together.
  velOf(q) { if (q.tum) return [q.tum.v.x, q.tum.v.z]; const [fx, fz] = q.forward(), K = q.knock; return [fx * q.speed + (K ? K.x : 0), fz * q.speed + (K ? K.z : 0)]; }
  hit(v, o, nx, nz, px, pz, isPlayer) {
    const [ax, az] = this.velOf(v), [bx2, bz2] = this.velOf(o), rel = (ax - bx2) * nx + (az - bz2) * nz;
    if (rel > -0.4) return 0;
    // (off the middle it turns them rather than throwing them back)
    const arm = (q) => { const r = (pz - q.pos.z) * nx - (px - q.pos.x) * nz; return 1 + r * r / (q.spec.len * q.spec.len + 1.6); };
    const a = v.spec.mass, b = o.spec.mass, j = -1.55 * rel / (arm(v) / a + arm(o) / b), da = j / a, db = j / b;
    this.shove(v, nx * da, nz * da, px, pz); this.shove(o, -nx * db, -nz * db, px, pz);
    const hard = -rel, near = clamp(1 - G.player.pos.distanceTo(v.pos) / 45, 0, 1);
    if (hard > 2 && near > 0) G.audio.crash(Math.min(1, hard / 12), hard > 7, isPlayer || o.driver === G.player ? null : v.pos);
    if (isPlayer || o.driver === G.player) {
      const mine = isPlayer ? da : db, my = isPlayer ? v : o;
      if (hard > 2) G.player.shake = Math.min(1, G.player.shake + hard / 14);
      if (!my.spec.car && mine > 6.5) this.spill(my, mine);
      else if (my.spec.car && mine > 7) G.player.damage((mine - 6) * 1.6, 'รถชน');
      if (hard > 4 && o.ai && (o.spec.car || o === this.toonBike) && !(G.time - (this.crossT ?? -99) < 6)) { this.crossT = G.time; G.audio.horn(o.spec.car ? 'car' : 'bike', o.pos); G.hud.subtitle(o === this.van ? 'น้ากบรถตู้' : o === this.toonBike ? 'ตูน 6/3' : 'ชาวบ้าน', ['เฮ้ย! ขับรถประสาไหรนิ!', 'รถพี่! ดูทางมั่งดิน้อง!', 'โอ๊ย กันชนใหม่ของพี่!'][Math.floor(Math.random() * 3)], 2.6); }
    }
    return hard;
  }
  // a push of (dx, dz) metres a second at (px, pz): along its wheels a driven one keeps it as
  // speed, everything else slides and turns. Parked bikes fall over.
  shove(q, dx, dz, px, pz) {
    const [fx, fz] = q.forward(), S = q.spec, dv = Math.hypot(dx, dz), steered = (q.driver && !G.player.mount) || q.route;
    if (q.tum) { q.tum.push(dx, dv * 0.08, dz, px, q.tum.p.y + 0.1, pz); return; }
    const side = Math.abs(dx * fz - dz * fx) / (dv || 1);
    // hard enough, it leaves its wheels: a car hit from the side rolls over, a motorbike goes flying
    if (S.car ? dv > 10 - 4 * side : !q.driver && !q.ai && !q.route && dv > 2) {
      const b = loosen(q), up = S.car ? 0.1 + 0.08 * side : 0.28;
      b.push(dx, dv * up, dz, px, b.p.y + (S.car ? S.top * 0.2 : 0.05), pz, S.car ? 1 : 0.6);
      if (q.ai) q.hitT = 2.2;
      return;
    }
    if (q.tip) { const b = loosen(q); b.push(dx, dv * 0.1, dz, px, b.p.y, pz); return; }
    const K = q.knock || (q.knock = { x: 0, z: 0, w: 0 }), rx = px - q.pos.x, rz = pz - q.pos.z;
    K.w = clamp(K.w + (rz * dx - rx * dz) / (S.len * S.len + 0.8) * (steered ? clamp(0.25 + dv * 0.09, 0.3, 0.9) : 0.9), -3.6, 3.6);
    if (steered) { const along = dx * fx + dz * fz; q.speed += along; dx -= along * fx; dz -= along * fz; }
    else if (q.ai && dv > 1.2) { K.x += fx * q.speed * 0.6; K.z += fz * q.speed * 0.6; q.speed = 0; q.hitT = 2.2; }
    K.x += dx; K.z += dz;
    if (dv > 4 && !steered) { q.pos.y += 0.06; q.vy = Math.min(2.8, dv * 0.32); q.air = 0.01; } // (off the ground for a moment)
  }
  // on the road again after being knocked off it
  rejoin(v) {
    const r = roadNearest(v.pos.x, v.pos.z), ai = v.ai;
    ai.s = clamp(r.s, this.roadMin, this.roadMax);
    ai.off = (v.pos.x - r.x) * r.tz * ai.dir - (v.pos.z - r.z) * r.tx * ai.dir - ai.lane;
    v.speed = 0; v.knock = null; v.hitT = 0; v.fallen = 0;
  }

  honked(v) {
    // NPCs in front step aside / complain
    const [fx, fz] = v.forward();
    for (const n of G.npcs.list) {
      if (!n.present) continue;
      const dx = n.pos.x - v.pos.x, dz = n.pos.z - v.pos.z, d = Math.hypot(dx, dz);
      if (d < 10 && (dx * fx + dz * fz) / (d || 1) > 0.5 && Math.random() < 0.5) n.sayRandom('scared');
    }
  }

  // Its rider picks the bike up and swings a leg over it (`off`: the other way round), from where they stand (`at`). True while it lasts.
  climbing(v, dt) {
    const g = v.getOn;
    if (!g) return false;
    const M = v.riderModel, k = Math.min(1, (g.t += dt) / 1.1), u = g.off ? 1 - k : k, q = mountAt(v.spec, M.H, u, g.side);
    if (g.at) { const [sx, sz] = v.toWorld(g.side * v.spec.stand[0], v.spec.stand[1]), dx = g.at[0] - sx, dz = g.at[1] - sz, c = Math.cos(v.heading), s = Math.sin(v.heading), e = 1 - ss(0.1, 0.8, u); q.x += (dx * c - dz * s) * e; q.z += (dx * s + dz * c) * e; }
    M.mount = { u, side: g.side, car: false }; M.mesh.position.set(q.x, q.y, q.z); M.mesh.rotation.y = q.h; v.speed = 0;
    if (k < 1) return true;
    v.getOn = null; M.mount = null;
    return false;
  }
  // its rider in the saddle at once
  seat(v) { const M = v.riderModel, q = mountAt(v.spec, M.H, 1, 1); M.mount = null; M.blend.ride = M.target.ride = 1; M.mesh.position.set(q.x, q.y, q.z); M.mesh.rotation.y = 0; }
  traffic(v, dt) {
    const ai = v.ai;
    if (v.hitT > 0) { v.hitT -= dt; v.speed = damp(v.speed, 0, 3, dt); v.steerAng = 0; this.move(v, dt, false); if (v.ai && v.hitT <= 0) this.rejoin(v); return; } // (run into: gathering their wits)
    if (this.climbing(v, dt)) return;
    // obstacle check ahead
    const [fx, fz] = v.forward();
    let want = ai.cruise;
    const player = G.player;
    const checkObs = (x, z, rad) => {
      const dx = x - v.pos.x, dz = z - v.pos.z, ahead = dx * fx + dz * fz;
      const lat = Math.abs(-dx * fz + dz * fx);
      if (ahead > 0 && ahead < 14 && lat < rad) want = Math.min(want, Math.max(0, (ahead - 4) * 1.2));
    };
    const pp = player.vehicle ? player.vehicle.pos : player.pos;
    checkObs(pp.x, pp.z, 1.8);
    for (const o of this.list) if (o !== v && (o.ai || o.driver || o.route)) { checkObs(o.pos.x, o.pos.z, 1.6); if (o.route) checkObs(o.pos.x + Math.sin(o.heading) * o.speed * 0.9, o.pos.z + Math.cos(o.heading) * o.speed * 0.9, 1.8); } // (and whoever is about to cross)
    for (const n of G.npcs.list) if (n.present && Math.abs(n.pos.x - v.pos.x) < 15 && Math.abs(n.pos.z - v.pos.z) < 15) checkObs(n.pos.x, n.pos.z, 1.4);
    if (want < 1 && ai.cruise > 0) { ai.waitT = (ai.waitT || 0) + dt; if (ai.waitT > 1.5) { ai.waitT = -4; G.audio.horn(v.spec.car ? 'car' : 'bike', v.pos); } }
    v.speed = damp(v.speed, want, want < v.speed ? 3 : 1.2, dt);
    ai.s += v.speed * dt * ai.dir;
    if (ai.s > this.roadMax || ai.s < this.roadMin) {
      // turn around off-screen-ish at the closed ends
      ai.dir *= -1;
      ai.s = clamp(ai.s, this.roadMin, this.roadMax);
    }
    const p = roadAt(ai.s);
    const tx = p.tx * ai.dir, tz = p.tz * ai.dir;
    // left-hand traffic: lane on the left of the travel direction
    const lx = tz, lz = -tx;
    if (ai.off) { ai.off = Math.abs(ai.off) < 0.05 ? 0 : damp(ai.off, 0, 0.7 * clamp(v.speed / 4, 0, 1), dt); }
    const lane = ai.lane + (ai.off || 0), x = p.x + lx * lane, z = p.z + lz * lane;
    v.pos.x = damp(v.pos.x, x, 6, dt); v.pos.z = damp(v.pos.z, z, 6, dt);
    v.heading = dampAngle(v.heading, Math.atan2(tx, tz), 5, dt);
    v.pos.y = G.terrain.h(v.pos.x, v.pos.z) + 0.05;
    { const A = v.spec.axle, sx = Math.sin(v.heading) * A, sz = Math.cos(v.heading) * A, T = G.terrain; v.pitch = damp(v.pitch, Math.atan((T.h(v.pos.x + sx, v.pos.z + sz) - T.h(v.pos.x - sx, v.pos.z - sz)) / (2 * A)), 10, dt); v.roll = 0; v.vy = 0; v.air = 0; }
    v.steerAng = 0;
    if (G.npcs && v.speed > 3) G.npcs.hitAt(v.pos.x + fx * v.spec.len, v.pos.z + fz * v.spec.len, v.spec.r, fx * v.speed, fz * v.speed, v.speed, false, 1, v.pos.y);
    // hitting the player on foot
    if (!player.vehicle && v.speed > 4) {
      const d = Math.hypot(player.pos.x - (v.pos.x + fx * v.spec.len), player.pos.z - (v.pos.z + fz * v.spec.len));
      if (d < v.spec.r + 0.35 && player.pos.y < 1) {
        player.damage(v.speed * 2.2, 'ถูกรถชน');
        player.vel.x += fx * v.speed * 0.8; player.vel.z += fz * v.speed * 0.8; player.vel.y = 3;
        player.onGround = false;
        v.speed = 0;
      }
    }
  }

  sync(v, dt) {
    const S = v.spec;
    if (S.lean) {
      const target = v.driver || v.ai || (v.route && !v.getOn) ? clamp(-v.steerAng * v.speed * 0.12, -0.55, 0.55) : 0.12;
      v.lean = damp(v.lean, target, 6, dt || 1);
      if (v.fallen > 0) v.lean = lerp(v.lean, (v.fallSide || 1) * 1.36, v.fallen * v.fallen);
    } else v.lean = 0;
    pose(v, dt);
    v.wheelRot += v.speed * (dt || 0) / S.wheelR;
    const still = !v.driver && !v.ai && !v.route && !v.getOn && Math.abs(v.speed) < 0.05 && !v.knock && !v.tum;
    if (v.full && v.full.visible !== still) {
      v.full.visible = still; v.body.visible = !still;
      for (const w of v.wheels) w.visible = !still;
    }
    if (still) return;
    v.wheels.forEach((w, i) => {
      w.rotation.x = v.wheelRot;
      if (!v.spec.car && i === 0) w.rotation.y = v.steerAng * 0.6;
      if (v.spec.car && w.position.z > 0) w.rotation.y = v.steerAng;
    });
    const rider = v.crew && v.crew.mesh.visible ? v.crew : v.riderModel;
    if (rider && rider.mesh.visible) { rider.setFar(G.camera.position.distanceToSquared(v.pos) > 170); rider.update(dt || 0, 0); }
    // player model rides along
    if (v.driver === G.player && G.player.mount) { this.mountStep(G.player, v, dt || 0); G.player.model.mesh.visible = true; } else if (v.driver === G.player) {
      const m = G.player.model.mesh;
      place(v, S.seat[0], rideY(S, G.player.model.H), S.seat[1], m.position); m.rotation.order = 'YXZ'; m.quaternion.copy(v.group.quaternion);
      m.visible = !v.spec.car || (G.player.mode === 'tp' && !v.spec.tinted);
    }
  }
}
