// What stands along the main road between โรงเรียนไม้เรียงประชาสรรค์ and โรงเรียนวัดไม้เรียง (user: "ดู
// google street view … แล้วทำตาม"). Going east from the school's gate: a green kiosk before the pink
// building of the deputy director, over the road a white house on columns, a wayside shelter and a
// house on stilts under big trees; then green overgrown ground, the
// mouth of the small road to แปลงเกษตร with its turning lane, the long lilac hall of the old people's
// school with a roof over exercise machines, a telephone mast in the woods behind it, a track of
// earth going up under big trees, an old house with an open front, a cream house, a blue roof with
// a shutter, goods on tables under an umbrella; and then ป้าจิ๊บ's (foodshop.js). The places come
// from the pictures and the satellite image (docs/RESEARCH.md); the words on the boards are short
// ones of the game, and nobody's own things are copied.
import * as THREE from 'three';
import { G } from '../core/game.js';
import { rng } from '../core/util.js';
import { beamGeo, hipRoofGeo, ribbonGeo } from './builder.js';
import { drapeGeo } from './terrain.js';
import { MT, signMat, texMat, fenceRun } from './props.js';
import { texFromCanvas } from './textures.js';
import { sheet } from './watschool.js';

const HALL = { x: 167.2, z: 2.4, rot: 0.345, w: 21, d: 7.6, y: -6.15 }; // the middle of its front; +z looks at the road
const GYM = { x0: 10.7, x1: 20.6, z0: -4.6, z1: -0.1, y: -5.5 };       // the roof beside it, in the same frame
const MAST = [155, -83];
const YARD = [207, 261, -27, 5];                                      // the houses stand level, a little above the road
// south of the road: middle, half its size, height, how the front turns
const SOUTH = { white: [75.4, 99, 6.4, 5.6, -7.15, 2.62], shelter: [98.4, 71.4, 2.6, 1.9, -7.55, 2.62], stilt: [106.6, 88.4, 5.4, 6.4, -7.35, 3.02] };
const TRACK = [[190.2, 13], [190.4, 6], [192.4, -1], [196.6, -9], [201, -19], [206, -29], [214, -38.5], [225, -45.5], [234, -53], [239, -63]];

export function roadsidePlan({ roadNearest, roadZAt }) {
  // d metres to the north of the middle of the road (to the south when negative)
  const s = (x) => roadNearest(x, roadZAt(x)), off = (x, d) => { const q = s(x); return [q.x + q.tz * d, q.z - q.tx * d]; };
  const rot = (x) => { const q = s(x); return Math.atan2(-q.tz, q.tx); };
  const c = Math.cos(HALL.rot), q = Math.sin(HALL.rot), hall = (lx, lz) => [HALL.x + lx * c + lz * q, HALL.z - lx * q + lz * c];
  const lane = (a, b, d) => { const out = []; for (let x = a; x <= b + 0.01; x += 3) out.push(off(x, typeof d === 'function' ? d(x) : d)); return out; };
  // the turning lane widens before the small road and closes again behind it
  const wide = (x) => 3.5 + 2.5 * Math.max(0, Math.min(1, (x - 137) / 6)) * Math.max(0, Math.min(1, (189 - x) / 17));
  return {
    off, rot, hall, lane, wide, track: TRACK,
    polys: {
      apron: [...lane(159, 189, 6.1), ...[[20.5, 3.2], [15, 4.4], [10, 5.4], [0, 6.6], [-6, 7.2], [-9.6, 7.6]].map((p) => hall(...p))],
      yardW: [off(66, -5), off(84, -5), off(84.6, -7), off(84.2, -10), off(82.6, -13), [85, 93], [84.4, 97], [82, 101], [77, 104.4], [71, 104.4], [67.6, 101.5], [66.4, 97], [64.6, 92], [63.2, 87.6]],
      drive: [...lane(88, 108, 5), ...lane(88, 108, 8.1).reverse()],
      yard1: [off(208.6, 5), off(215, 5), [214.6, 4], [222, -4], [223.6, -10.6], [209.4, -10.6], [208, -2]],
      yard2: [off(226, 5), off(234, 5), [235, 2.4], [243.5, 0.4], [243, -4.6], [228.6, -4.6], [226.6, 2]],
      yard3: [off(244, 5), off(262, 5), [261.6, -3], [248.6, -3], [246, 2]]
    }
  };
}

export function roadsidePads(TR, W) {
  const pad = (lx, lz, hx, hz, h, f) => { const [x, z] = W.hall(lx, lz); TR.addPad({ x, z, hx, hz, rot: HALL.rot, h, f }); };
  pad(0.2, -3.4, 11, 5, HALL.y, 4.5); pad((GYM.x0 + GYM.x1) / 2 + 0.6, -2.2, 5.4, 3, GYM.y, 4);
  const [x0, x1, z0, z1] = YARD;
  TR.addPad({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, hx: (z1 - z0) / 2, hz: (x1 - x0) / 2, rot: Math.PI / 2, h: -2.75, h1: -2.05, f: 8 });
  for (const [x, z, hx, hz, h, rot] of Object.values(SOUTH)) TR.addPad({ x, z, hx: hx + 0.8, hz: hz + 0.8, rot, h, f: 6 });
  TR.addPad({ x: MAST[0], z: MAST[1], hx: 4.4, hz: 4.4, rot: 0, h: null, f: 4 });
  TR.addLane(W.track, 1.7, 3);
}

// Nothing grows on the track, before the houses, round the mast
export function roadsideClear(W, x, z, m = 0) {
  if (Math.hypot(x - MAST[0], z - MAST[1]) < 7 + m) return true;
  for (const [a, b, hx, hz] of Object.values(SOUTH)) if (Math.hypot(x - a, z - b) < Math.max(hx, hz) + 2.4 + m) return true;
  if (x > YARD[0] - 2 && x < YARD[1] && z > YARD[2] - 2 - m && z < 16) return true;
  const [ax, az] = [x - HALL.x, z - HALL.z], c = Math.cos(HALL.rot), s = Math.sin(HALL.rot), lx = ax * c - az * s, lz = ax * s + az * c;
  if (lx > -13 - m && lx < 22 + m && lz > -9 - m && lz < 16) return true;
  return onTrack(x, z, m);
}
export function onTrack(x, z, m) {
  for (let i = 1; i < TRACK.length; i++) {
    const [a, b] = TRACK[i - 1], dx = TRACK[i][0] - a, dz = TRACK[i][1] - b, t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz)));
    if (Math.hypot(x - a - dx * t, z - b - dz * t) < 1.9 + m) return true;
  }
  return false;
}

const canvas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return texFromCanvas(c, { repeat: false }); };
const shutter = () => texMat('rollShutter', canvas(128, 256, (x, w, h) => {
  x.fillStyle = '#6b7177'; x.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 8) { x.fillStyle = '#4c5156'; x.fillRect(0, y, w, 2); x.fillStyle = '#868d93'; x.fillRect(0, y + 3, w, 2); }
  const R = rng(471); for (let i = 0; i < 60; i++) { x.fillStyle = `rgba(40,34,28,${R.range(0.03, 0.12)})`; x.fillRect(R.range(0, w), R.range(0, h), R.range(3, 26), R.range(2, 30)); }
  x.fillStyle = '#3c4044'; x.fillRect(0, h - 9, w, 9);
}));
const bars = () => texMat('barWindow', canvas(256, 192, (x, w, h) => {
  x.fillStyle = '#2c3a42'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 4; i++) { const g = x.createLinearGradient(i * 64, 0, i * 64 + 64, h); g.addColorStop(0, '#56707e'); g.addColorStop(1, '#28343b'); x.fillStyle = g; x.fillRect(i * 64 + 5, 6, 54, h - 12); }
  x.fillStyle = '#d9d3e2'; for (let i = 0; i <= 4; i++) x.fillRect(i * 64 - 3, 0, 6, h); x.fillRect(0, 0, w, 6); x.fillRect(0, h - 6, w, 6); x.fillRect(0, h * 0.3, w, 5);
  x.strokeStyle = '#8f8aa0'; x.lineWidth = 2; for (let i = 0; i < 17; i++) { x.beginPath(); x.moveTo(i * 16, 0); x.lineTo(i * 16, h); x.stroke(); }
}));
const blackYellow = () => texMat('gymPost', canvas(32, 256, (x, w, h) => { for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#23231f' : '#f2b41c'; x.fillRect(0, i * 32, w, 32); } }));
const blackWhite = () => texMat('umbrellaYW', canvas(256, 32, (x, w, h) => { for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#e9e6da' : '#c9b13c'; x.fillRect(i * 32, 0, 32, h); } }), { side: THREE.DoubleSide });

// an umbrella on a pole; the cloth in panels
function umbrella(B, m, x, y, z, r = 1.1, h = 2.05) {
  B.geo(m, new THREE.ConeGeometry(r, r * 0.36, 8, 1, true), { lx: x, ly: y + h, lz: z, cast: true }); B.cylinder(MT.metal, x, y + h / 2, z, 0.02, 0.025, h, 6, { cast: false });
}
// crotons, ixora and the like, in a clump
function shrub(B, R, x, y, z, mats, n = 5, r = 0.34) {
  for (let i = 0; i < n; i++) { const g = new THREE.IcosahedronGeometry(r * R.range(0.7, 1.15), 0); g.scale(1, 1.15, 1); g.rotateY(R() * 3); B.geo(mats[i % mats.length], g, { lx: x + R.range(-0.4, 0.4), ly: y + r * R.range(0.7, 2.1), lz: z + R.range(-0.4, 0.4), cast: i < 2 }); }
}
// a big glazed water jar with its lid
function jar(B, x, z, k = 1) {
  const p = [[0.42, 0], [0.66, 0.22], [0.78, 0.6], [0.72, 1.0], [0.5, 1.26], [0.46, 1.34]].map(([r, y]) => new THREE.Vector2(r * k, y * k));
  B.geo(MT.jarClay, new THREE.LatheGeometry(p, 18), { lx: x, ly: 0, lz: z, cast: true }); B.cylinder(MT.roofGray, x, 1.36 * k, z, 0.5 * k, 0.54 * k, 0.05, 18, { cast: false });
  B.collider(x, 0.68 * k, z, 1.3 * k, 1.36 * k, 1.3 * k, { walkable: false });
}
// the triangle between the top of a wall and a roof whose ridge runs along x (at) or z (along)
function gable(B, m, pts, flip) {
  const g = new THREE.BufferGeometry(), p = flip ? [pts[0], pts[2], pts[1]] : pts;
  g.setAttribute('position', new THREE.Float32BufferAttribute(p.flat(), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(p.flatMap((v) => [(v[0] + v[2]) / 2, v[1] / 2]), 2)); g.computeVertexNormals();
  B.geo(m, g, { lx: 0, ly: 0, lz: 0, cast: false });
}
// a roof with its ridge along local x: two slopes with boards at the ends. zr: the ridge; e0/e1: the eaves [z, y]
function roofX(B, m, x0, x1, zr, yr, e0, e1, edge = MT.woodDark) {
  const mid = (x0 + x1) / 2, w = x1 - x0;
  for (const [z, y] of [e0, e1]) { sheet(B, m, mid, w, zr, yr, z, y); for (const x of [x0, x1]) B.geo(edge, beamGeo([x, yr - 0.08, zr], [x, y - 0.08, z], 0.05, 0.2), { lx: 0, ly: 0, lz: 0, cast: false }); }
}
// ...and one whose ridge runs along local z (over x), from z0 to z1: hw to each side, ye at the eaves
function roofZ(B, m, x, z0, z1, hw, yr, ye) {
  const f = B.frame; B.frame = { ...f, rot: f.rot + Math.PI / 2 }; // (its x is now -z, its z is x)
  for (const s of [-1, 1]) sheet(B, m, -(z0 + z1) / 2, z1 - z0, x, yr, x + s * hw, ye);
  B.frame = f;
}
const mark = (id, o) => G.world.buildings.push({ id, name: null, rot: 0, floors: 1, color: '#c9b79a', rooms: [], ...o });

// ---- the old people's school: a long low hall, shut, with shutters between barred windows
function hall(B, W) {
  const { w, d } = HALL, F = 0.32, H = 2.95, [cx, cz] = W.hall(0, -d / 2), zf = d / 2; // (now from its middle)
  B.setFrame(cx, 0, cz, HALL.rot); B.chunkOverride = 'b:oldhall';
  mark('oldhall', { name: 'โรงเรียนผู้สูงอายุ', x: cx, z: cz, rot: HALL.rot, hx: w / 2, hz: d / 2, color: '#c9b3e3' });
  B.footing(MT.concreteDark, w / 2 + 0.25, d / 2 + 0.5, B.fitGround(w / 2, d / 2));
  B.box(MT.concrete, 0, F / 2, 0.25, w + 0.5, F, d + 0.9, { collide: true });
  B.box(MT.lilac, 0, F + H / 2, 0, w, H, d, { collide: 'wall', cast: true }); B.box(MT.lilacDark, 0, F + 0.31, 0, w + 0.04, 0.62, d + 0.04, { cast: false });
  // the front, from the left: a window, a shutter, the board over a window, a shutter, a window
  const z = zf + 0.03;
  for (const x of [-4.7, 5.3]) {
    B.plane(shutter(), x, F + 1.24, z, 2.7, 2.48); B.box(MT.darkGray, x, F + 2.55, z, 2.9, 0.16, 0.12, { cast: false }); for (const s of [-1, 1]) B.box(MT.darkGray, x + s * 1.4, F + 1.24, z, 0.09, 2.5, 0.08, { cast: false });
    for (let i = 0; i < 2; i++) B.box(MT.concrete, x, F / 2 - i * 0.14 - 0.02, zf + 0.95 + i * 0.3, 3, F - i * 0.14, 0.3, { collide: true, cast: false });
  }
  for (const [x, ww, y, h] of [[-8.4, 2.5, 1.62, 1.5], [0.3, 3.3, 1.28, 1.15], [8.3, 2.7, 1.52, 1.3]]) { B.plane(bars(), x, F + y, z, ww, h); for (const s of [-1, 1]) B.box(MT.white, x, F + y + s * h / 2, z, ww + 0.1, 0.06, 0.06, { cast: false }); }
  B.box(MT.woodDark, 0.3, F + 2.28, z + 0.02, 3.6, 0.74, 0.07, { cast: false }); B.plane(signMat('โรงเรียนผู้สูงอายุ', { bg: '#23110f', fg: '#e9c15a', w: 768, h: 150, sub: 'องค์การบริหารส่วนตำบล', border: '#8f2f28' }), 0.3, F + 2.28, z + 0.07, 3.5, 0.68);
  B.plane(signMat('ศูนย์ดูแลผู้สูงอายุ', { bg: '#1b3f78', fg: '#ffffff', w: 768, h: 150, border: '#ffffff' }), 8.3, F + 2.42, z + 0.05, 3.1, 0.55);
  for (const x of [-6.7, -2.6, 2.7, 7.0]) { B.box(MT.red, x, F + 1.35, z + 0.07, 0.42, 0.72, 0.2, { cast: false }); B.box(MT.white, x, F + 1.35, z + 0.18, 0.3, 0.56, 0.01, { cast: false }); B.cylinder(MT.red, x, F + 1.3, z + 0.19, 0.07, 0.07, 0.36, 8, { cast: false }); } // (fire extinguishers)
  B.box(MT.bluePlain, -8.6, F + 0.98, z + 0.05, 1.3, 0.26, 0.02, { cast: false });
  // the roof: dark old sheets, a grey awning along the front, blue where it goes round the corner
  const top = F + H, yr = top + 1.35, ez = d / 2 + 0.75;
  roofX(B, MT.roofSoot, -w / 2 - 0.7, w / 2 + 0.6, 0, yr, [ez, top - 0.02], [-ez, top - 0.02]);
  for (const s of [-1, 1]) gable(B, MT.lilac, [[s * (w / 2 - 0.02), top - 0.1, -d / 2], [s * (w / 2 - 0.02), top - 0.1, d / 2], [s * (w / 2 - 0.02), yr - 0.1, 0]], s > 0);
  sheet(B, MT.roofAsb, 1.1, w - 1.6, zf + 0.02, top - 0.12, zf + 1.75, top - 0.62); sheet(B, MT.awningBlue, -w / 2 + 0.4, 3.4, zf + 0.02, top - 0.1, zf + 1.85, top - 0.6);
  for (let i = 0; i <= 7; i++) B.geo(MT.metal, beamGeo([-w / 2 + 0.6 + i * 2.8, top - 0.95, zf + 0.03], [-w / 2 + 0.6 + i * 2.8, top - 0.6, zf + 1.5], 0.035, 0.035), { lx: 0, ly: 0, lz: 0, cast: false });
  { const g = new THREE.SphereGeometry(0.42, 14, 6, 0, 7, 0, 1.0); g.rotateX(1.15); B.geo(MT.orange, g, { lx: w / 2 - 0.6, ly: yr - 0.15, lz: 1.4, rot: 0.6, cast: false }); B.cylinder(MT.metal, w / 2 - 0.6, yr - 0.3, 1.3, 0.025, 0.025, 0.8, 6, { cast: false }); }
  const R = rng(472); for (const x of [-10.2, -9.4, -2.5, -1.7, -0.8, 2.4, 7.4, 8.6, 9.8]) shrub(B, R, x, -0.1, zf + 1.1, [MT.potGreen, MT.greenDark, MT.potGreen], 4, 0.3);
  // ---- the flag before it
  const [fx, fz] = [2.9, zf + 6.4]; B.setFrame(...((p) => [p[0], 0, p[1]])(W.hall(fx, fz - d / 2)), HALL.rot); B.chunkOverride = 'b:oldhall';
  B.box(MT.concrete, 0, 0.1, 0, 1, 0.36, 1, { collide: true, cast: false }); B.cylinder(MT.steel, 0, 3.7, 0, 0.035, 0.06, 7.2, 8, { cast: true, collide: 'wall' }); B.plane(MT.flagTex, 0.62, 6.75, 0, 1.15, 0.76);
  // ---- the roof over the exercise machines
  const [gx, gz] = W.hall((GYM.x0 + GYM.x1) / 2, (GYM.z0 + GYM.z1) / 2), gw = GYM.x1 - GYM.x0, gd = GYM.z1 - GYM.z0;
  B.setFrame(gx, 0, gz, HALL.rot); B.chunkOverride = 'b:oldhall'; mark('oldgym', { x: gx, z: gz, rot: HALL.rot, hx: gw / 2, hz: gd / 2, color: '#a7adb2' });
  B.footing(MT.concreteDark, gw / 2, gd / 2, B.fitGround(gw / 2, gd / 2)); B.box(MT.concrete, 0, 0.05, 0, gw, 0.14, gd, { collide: true, cast: false });
  for (let i = 0; i <= 3; i++) for (const s of [-1, 1]) B.box(blackYellow(), -gw / 2 + 0.2 + i * (gw - 0.4) / 3, 1.2, s * (gd / 2 - 0.2), 0.11, 2.4, 0.11, { cast: true, collide: 'wall', uv: [0.11, 2.4] });
  sheet(B, MT.roofAsb, 0, gw + 0.7, gd / 2 + 0.7, 2.32, -gd / 2 - 0.5, 2.72); for (const s of [-1, 1]) B.box(MT.metal, 0, s > 0 ? 2.32 : 2.62, s * (gd / 2 - 0.2), gw, 0.08, 0.06, { cast: false });
  const C = [MT.trashGreen, MT.red, MT.yellow, MT.trashBlue, MT.orange];
  for (let i = 0; i < 5; i++) machine(B, i, -gw / 2 + 1.3 + i * 1.85, i % 2 ? 0.7 : -0.5, C[i], C[(i + 1) % 5]);
}
// Exercise machines as they stand in every district: a bicycle, a walker, turning discs, a seat to push
function machine(B, k, x, z, a, b) {
  const y = 0.12, tube = (m, p, q, r = 0.05) => B.geo(m, beamGeo(p, q, r, r), { lx: x, ly: y, lz: z, cast: false });
  B.box(MT.darkGray, x, y + 0.02, z, 0.9, 0.05, 0.7, { cast: false });
  if (k % 4 === 0) { tube(a, [0, 0, 0], [0, 0.85, 0], 0.09); B.box(b, x, y + 0.9, z - 0.05, 0.3, 0.07, 0.34, { cast: false }); tube(a, [0, 0.4, 0], [0, 1.25, 0.5], 0.07); tube(a, [-0.28, 1.25, 0.5], [0.28, 1.25, 0.5]); B.geo(b, new THREE.TorusGeometry(0.2, 0.035, 6, 14).rotateY(Math.PI / 2), { lx: x, ly: y + 0.42, lz: z + 0.3, cast: false }); }
  else if (k % 4 === 1) { for (const s of [-1, 1]) { tube(a, [s * 0.4, 0, 0], [s * 0.4, 1.4, 0], 0.07); tube(b, [s * 0.17, 1.15, 0], [s * 0.17, 0.2, s * 0.22], 0.05); B.box(b, x + s * 0.17, y + 0.18, z + s * 0.24, 0.16, 0.05, 0.36, { cast: false }); } tube(a, [-0.4, 1.38, 0], [0.4, 1.38, 0], 0.07); tube(a, [-0.4, 1.15, 0], [0.4, 1.15, 0]); }
  else if (k % 4 === 2) { tube(a, [0, 0, 0], [0, 1.35, 0], 0.1); B.geo(a, new THREE.TorusGeometry(0.32, 0.03, 6, 18).rotateX(Math.PI / 2), { lx: x, ly: y + 1.32, lz: z, cast: false }); for (const s of [-1, 1]) B.cylinder(b, x + s * 0.36, y + 0.16, z, 0.2, 0.2, 0.08, 14, { cast: false }); }
  else { tube(a, [0, 0, 0.35], [0, 1.5, 0.35], 0.09); B.box(b, x, y + 0.45, z - 0.2, 0.42, 0.06, 0.4, { cast: false }); B.box(b, x, y + 0.85, z - 0.42, 0.42, 0.62, 0.06, { cast: false }); tube(a, [0, 0, -0.2], [0, 0.45, -0.2], 0.08); tube(a, [-0.3, 1.45, 0.35], [-0.3, 0.8, 0]); tube(a, [0.3, 1.45, 0.35], [0.3, 0.8, 0]); tube(a, [-0.3, 1.45, 0.35], [0.3, 1.45, 0.35]); }
  B.collider(x, 0.7, z, 0.8, 1.3, 0.7, { walkable: false, tag: 'furn' });
}

// ---- the telephone mast in the woods: seen over the trees from far off
function mast(B) {
  B.setFrame(MAST[0], 0, MAST[1], 0.3); B.chunkOverride = 'b:mast';
  const N = 15, TOP = 46, half = (y) => 1.9 - 1.45 * (y / TOP), P = (i, k) => { const y = i / N * TOP, h = half(y); return [[-h, y, -h], [h, y, -h], [h, y, h], [-h, y, h]][k % 4]; };
  for (let i = 0; i < N; i++) for (let k = 0; k < 4; k++) {
    B.geo(MT.steel, beamGeo(P(i, k), P(i + 1, k), 0.15, 0.15), { lx: 0, ly: 0, lz: 0, cast: k === 0 });
    B.geo(MT.steel, beamGeo(P(i, k), P(i + 1, k + 1), 0.06, 0.06), { lx: 0, ly: 0, lz: 0, cast: false }); B.geo(MT.steel, beamGeo(P(i + 1, k), P(i, k + 1), 0.06, 0.06), { lx: 0, ly: 0, lz: 0, cast: false });
    B.geo(MT.steel, beamGeo(P(i + 1, k), P(i + 1, k + 1), 0.07, 0.07), { lx: 0, ly: 0, lz: 0, cast: false });
  }
  for (const [y, n, r] of [[44, 3, 1.25], [40, 3, 1.35], [35.5, 2, 1.3]]) { B.box(MT.steel, 0, y - 1.3, 0, 2.3, 0.06, 2.3, { cast: false }); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + y; B.box(MT.white, Math.cos(a) * r, y, Math.sin(a) * r, 0.34, 2.3, 0.18, { rot: -a + Math.PI / 2, cast: false }); } }
  for (const [y, a] of [[31, 0.6], [27.5, 2.7]]) B.geo(MT.white, new THREE.CylinderGeometry(0.62, 0.62, 0.36, 18).rotateX(Math.PI / 2), { lx: Math.sin(a) * 1.35, ly: y, lz: Math.cos(a) * 1.35, rot: a, cast: false });
  B.geo(MT.beacon, new THREE.SphereGeometry(0.16, 8, 6), { lx: 0, ly: TOP + 0.9, lz: 0, cast: false }); B.cylinder(MT.steel, 0, TOP + 0.4, 0, 0.03, 0.03, 0.9, 5, { cast: false });
  B.box(MT.concrete, 0, 0.1, 0, 4.8, 0.4, 4.8, { collide: true, cast: false }); B.collider(0, 6, 0, 3.7, 12, 3.7, { walkable: false });
  B.box(MT.white, 3.2, 1.05, 3.1, 1.5, 2.1, 1.1, { collide: 'wall', cast: true }); B.box(MT.darkGray, 3.2, 1.05, 3.66, 1.2, 1.7, 0.02, { cast: false });
  B.setFrame(0, 0, 0, 0); B.chunkOverride = 'b:mast'; const [x, z] = MAST, q = 5.4;
  for (const [a, b, c, d] of [[-q, -q, q, -q], [q, -q, q, q], [q, q, -q, q], [-q, q, -q, -q]]) fenceRun(B, x + a, z + b, x + c, z + d, 0, 'wire');
}

// ---- the old house: a dark wooden storey behind, in front a low wide roof on posts, open to the yard
function oldHouse(B, R) {
  const X = 216.4, Z = -13.4; B.setFrame(X, 0, Z, 0); B.chunkOverride = 'b:rh1';
  mark('rh1', { x: X, z: Z - 3, hx: 5.4, hz: 6.5, color: '#7d6f62' });
  B.footing(MT.concreteDark, 7, 7, B.fitGround(6.6, 6.6)); B.box(MT.concrete, 0, 0.04, -1.6, 13.2, 0.14, 11.4, { collide: true, cast: false });
  B.box(MT.grime, -0.4, 1.35, -5.2, 9.4, 2.5, 6.2, { collide: 'wall', cast: true, uv: [4, 2.6] }); B.box(MT.woodOld, -0.4, 3.85, -5.2, 9.8, 2.5, 6.6, { cast: true });
  for (const x of [-3.4, -0.4, 2.6]) { B.box(MT.woodDark, x, 3.95, -1.87, 1.5, 1.15, 0.06, { cast: false }); for (const s of [-0.38, 0.38]) B.box(MT.darkHole, x + s, 3.95, -1.83, 0.62, 0.98, 0.03, { cast: false }); }
  roofX(B, MT.roofSoot, -6.0, 5.2, -5.2, 6.7, [-1.1, 4.95], [-9.3, 4.95]);
  for (const s of [-1, 1]) gable(B, MT.woodOld, [[-0.4 + s * 4.88, 5.0, -8.5], [-0.4 + s * 4.88, 5.0, -1.9], [-0.4 + s * 4.88, 6.6, -5.2]], s > 0);
  // the low roof in front, and the one for the car on the right
  sheet(B, MT.roofRust, -1.4, 10.6, -2.0, 3.15, 4.2, 2.28); sheet(B, MT.roofAsb, 5.6, 3.8, -4.6, 2.75, 2.6, 2.4);
  for (const x of [-6.4, -2.9, 0.7, 3.6]) B.box(MT.concreteDark, x, 1.17, 3.8, 0.17, 2.34, 0.17, { collide: 'wall', cast: true }); for (const z of [-4.2, 2.3]) B.box(MT.concreteDark, 7.2, 1.2, z, 0.15, 2.4, 0.15, { collide: 'wall', cast: true });
  B.box(MT.woodDark, -1.4, 2.3, 3.8, 10.4, 0.12, 0.1, { cast: false });
  // under it: a door, a bench to lie on, a table, sacks, a rack of tools
  B.box(MT.doorOld, 0.9, 1.1, -2.07, 0.95, 2.05, 0.05, { cast: false });
  B.box(MT.wood, -4.2, 0.5, 0.4, 2.2, 0.08, 1.5, { collide: true, cast: true }); for (const a of [-1, 1]) for (const b of [-1, 1]) B.box(MT.woodDark, -4.2 + a * 0.95, 0.28, 0.4 + b * 0.6, 0.09, 0.42, 0.09, { cast: false });
  B.box(MT.wood, -0.2, 0.8, 1.2, 1.5, 0.06, 0.8, { collide: true, cast: true }); for (const a of [-1, 1]) for (const b of [-1, 1]) B.box(MT.metal, -0.2 + a * 0.68, 0.44, 1.2 + b * 0.33, 0.05, 0.7, 0.05, { cast: false });
  for (let i = 0; i < 5; i++) B.box(i % 2 ? MT.bagWhite : MT.carton, 2.1 + (i % 3) * 0.55, 0.28 + (i > 2 ? 0.34 : 0), -1.4 + (i > 2 ? 0.1 : 0), 0.5, 0.34, 0.7, { rot: R.range(-0.15, 0.15), cast: false }); B.collider(2.65, 0.5, -1.4, 1.6, 0.9, 0.8, { tag: 'furn' });
  for (let i = 0; i < 6; i++) B.cylinder(i % 2 ? MT.wood : MT.metal, -5.9 + i * 0.16, 1.0, -1.95, 0.018, 0.018, 1.7, 5, { cast: false });
  jar(B, 5.5, 3.5, 0.95); jar(B, 7.0, 4.3, 0.8);
  // the garden: crotons, a tree stump, the umbrella on its stand by the way in
  for (const [x, z] of [[-3.5, 6.4], [-2.6, 7.1], [-4.2, 7.4], [3.4, 6.6]]) shrub(B, R, x, 0, z, [MT.croton, MT.orange, MT.potGreen, MT.croton, MT.yellow], 6, 0.3);
  const uz = 15.4; for (const s of [-1, 1]) { B.box(MT.white, -2.5 + s * 0.55, 0.45, uz, 0.05, 0.9, 0.05, { cast: false }); } B.box(MT.wood, -2.5, 0.72, uz, 1.25, 0.04, 0.55, { collide: true, cast: true }); B.box(MT.white, -2.5, 0.9, uz, 1.15, 0.04, 0.04, { cast: false });
  umbrella(B, blackWhite(), -2.5, 0, uz, 0.95, 1.9); B.box(MT.bagWhite, -2.1, 0.52, uz + 0.25, 0.22, 0.34, 0.18, { cast: false });
}

// ---- the cream house: a porch with its own gable, a paved way in, benches and tables of concrete
function creamHouse(B, R) {
  const X = 235.6, Z = -13.2; B.setFrame(X, 0, Z, 0); B.chunkOverride = 'b:rh2';
  const w = 13.4, d = 9, F = 0.36, H = 2.95, zf = d / 2, top = F + H; mark('rh2', { x: X, z: Z, hx: w / 2, hz: d / 2, color: '#e6d9bd' });
  B.footing(MT.concreteDark, w / 2 + 0.2, d / 2 + 0.2, B.fitGround(w / 2, d / 2)); B.box(MT.concrete, 0, F / 2, 0, w + 0.4, F, d + 0.4, { collide: true });
  B.box(MT.creamPlain, 0, F + H / 2, 0, w, H, d, { collide: 'wall', cast: true }); B.box(MT.roofMaroonTile, 0, F + 0.22, 0, w + 0.03, 0.44, d + 0.03, { cast: false });
  roofX(B, MT.roofSoot, -w / 2 - 0.8, w / 2 + 0.8, 0, top + 1.9, [zf + 0.9, top - 0.12], [-zf - 0.9, top - 0.12]);
  for (const s of [-1, 1]) gable(B, MT.creamPlain, [[s * (w / 2 - 0.02), top, -zf], [s * (w / 2 - 0.02), top, zf], [s * (w / 2 - 0.02), top + 1.65, 0]], s > 0);
  // the porch: ridge towards the road
  const px = -0.6, pw = 5, pz = zf + 3.3; B.box(MT.floorTile, px, F / 2 - 0.04, zf + 1.7, pw, F - 0.02, 3.4, { collide: true, cast: false }); B.box(MT.concrete, px, F / 4, pz + 0.35, 2.4, F / 2, 0.4, { collide: true, cast: false });
  for (const s of [-1, 1]) { B.box(MT.white, px + s * (pw / 2 - 0.2), F + 1.35, pz - 0.2, 0.26, 2.7, 0.26, { collide: 'wall', cast: true }); const L = pw / 2 + 0.5; B.geo(MT.white, beamGeo([0, top + 0.98, 0], [s * L, top - 0.27, 0], 0.05, 0.2), { lx: px, ly: 0, lz: pz + 0.73, cast: false }); }
  roofZ(B, MT.roofSoot, px, zf - 1.6, pz + 0.75, pw / 2 + 0.5, top + 1.05, top - 0.2);
  gable(B, MT.creamPlain, [[px - pw / 2, top - 0.12, pz - 0.1], [px + pw / 2, top - 0.12, pz - 0.1], [px, top + 0.95, pz - 0.1]], false); B.box(MT.white, px, top - 0.2, pz - 0.2, pw, 0.24, 0.2, { cast: false });
  B.box(MT.woodDark, px + 0.6, F + 1.05, zf + 0.02, 1.7, 2.1, 0.05, { cast: false }); B.plane(MT.glassDoor, px + 0.6, F + 1.05, zf + 0.06, 1.5, 1.9);
  for (const x of [-5.1, 3.6, 5.6]) { B.plane(bars(), x, F + 1.55, zf + 0.03, 1.6, 1.25); B.box(MT.white, x, F + 0.9, zf + 0.06, 1.75, 0.07, 0.14, { cast: false }); }
  for (let i = 0; i < 6; i++) { const x = px - 2.1 + i * 0.84 + (i > 2 ? 0.2 : 0); if (Math.abs(x - px) < 1.1) continue; B.cylinder(MT.concrete, x, 0.2, pz + 0.75, 0.2, 0.15, 0.4, 10, { cast: false }); shrub(B, R, x, 0.35, pz + 0.75, [MT.potGreen, MT.pink, MT.potGreen], 3, 0.2); }
  // tables and benches of concrete near the road
  B.setFrame(241.6, 0, 3.4, 0.12); B.chunkOverride = 'b:rh2';
  for (const x of [-1.6, 1.6]) { B.box(MT.concrete, x, 0.72, 0, 1.5, 0.09, 0.75, { cast: true }); B.box(MT.concrete, x, 0.35, 0, 0.3, 0.7, 0.45, { cast: false }); B.collider(x, 0.4, 0, 1.5, 0.8, 0.75, { tag: 'furn' }); for (const s of [-1, 1]) { B.box(MT.concrete, x, 0.42, s * 0.75, 1.4, 0.08, 0.32, { cast: false }); B.box(MT.concrete, x, 0.2, s * 0.75, 0.9, 0.4, 0.2, { cast: false }); B.collider(x, 0.23, s * 0.75, 1.4, 0.46, 0.32, { tag: 'furn' }); } }
}

// ---- the blue roof with its shutter and porch; before it goods on tables under an umbrella
function blueHouse(B, R) {
  const X = 254.4, Z = -10.2, w = 9.6, d = 14, zf = d / 2, F = 0.2, H = 2.9, top = F + H; B.setFrame(X, 0, Z, 0); B.chunkOverride = 'b:rh3';
  mark('rh3', { x: X, z: Z, hx: w / 2, hz: d / 2, color: '#4a63c4' });
  B.footing(MT.concreteDark, w / 2 + 0.2, d / 2 + 0.2, B.fitGround(w / 2, d / 2)); B.box(MT.concrete, 0, F / 2, 0, w + 0.4, F, d + 0.4, { collide: true });
  B.box(MT.stoneWall, 0, F + H / 2, 0, w, H, d, { collide: 'wall', cast: true });
  roofZ(B, MT.roofBlue, 0, -zf - 0.8, zf + 0.8, w / 2 + 0.7, top + 1.45, top - 0.2);
  for (const s of [-1, 1]) for (const e of [-1, 1]) B.geo(MT.woodDark, beamGeo([0, top + 1.38, 0], [s * (w / 2 + 0.7), top - 0.27, 0], 0.05, 0.2), { lx: 0, ly: 0, lz: e * (zf + 0.8), cast: false });
  gable(B, MT.stoneWall, [[-w / 2, top - 0.05, zf - 0.02], [w / 2, top - 0.05, zf - 0.02], [0, top + 1.4, zf - 0.02]], false);
  const z = zf + 0.03;
  B.plane(shutter(), 0.7, F + 1.3, z, 2.8, 2.6); B.box(MT.darkGray, 0.7, F + 2.68, z, 3, 0.16, 0.12, { cast: false }); B.box(MT.wood, 3.4, F + 1.55, z, 1.25, 0.9, 0.05, { cast: false }); for (const s of [-1, 1]) B.box(MT.woodDark, 3.4 + s * 0.31, F + 1.55, z + 0.04, 0.5, 0.74, 0.02, { cast: false });
  B.box(MT.woodDark, -3.1, F + 1.05, z, 0.95, 2.1, 0.05, { cast: false });
  sheet(B, MT.roofBlue, -2.9, 4.6, zf, top - 0.1, zf + 3.4, top - 0.7); for (const x of [-4.9, -0.95]) B.box(MT.white, x, 1.25, zf + 3.1, 0.14, 2.5, 0.14, { cast: true, collide: 'wall' });
  B.box(MT.concrete, -2.9, 0.05, zf + 1.7, 4.4, 0.12, 3.4, { collide: true, cast: false }); B.box(MT.wood, -4.1, 0.5, zf + 1.4, 0.6, 0.06, 1.8, { collide: true, cast: false });
  for (let i = 0; i < 5; i++) { const x = 2.1 + i * 0.62; B.cylinder(i % 2 ? MT.woodDark : MT.concrete, x, 0.2, zf + 0.55, 0.19, 0.14, 0.4, 9, { cast: false }); shrub(B, R, x, 0.34, zf + 0.55, [MT.potGreen, i % 2 ? MT.red : MT.greenDark, MT.potGreen], 3, 0.2); }
  // ---- by the road: what they have to sell, on two tables; a tyre, a sleeping dog's mat
  B.setFrame(248.4, 0, 6.6, 0.08); B.chunkOverride = 'b:rh3';
  for (const x of [-1.15, 1.15]) { B.box(MT.wood, x, 0.72, 0, 1.9, 0.05, 0.9, { cast: true }); for (const a of [-1, 1]) for (const b of [-1, 1]) B.box(MT.metal, x + a * 0.85, 0.36, b * 0.38, 0.05, 0.72, 0.05, { cast: false }); B.collider(x, 0.4, 0, 1.9, 0.8, 0.9, { tag: 'furn' }); }
  for (let i = 0; i < 9; i++) { const x = -1.9 + i * 0.47, z1 = i % 2 ? 0.18 : -0.18; B.box(MT.carton, x, 0.8, z1, 0.4, 0.1, 0.34, { cast: false }); for (let k = 0; k < 3; k++) B.geo([MT.trashGreen, MT.yellow, MT.orange, MT.rind][(i + k) % 4], new THREE.IcosahedronGeometry(0.075, 1), { lx: x - 0.11 + k * 0.11, ly: 0.89, lz: z1 + (k % 2) * 0.08, cast: false }); }
  umbrella(B, MT.umbrella, -0.9, 0, 0, 1.35, 2.3); umbrella(B, MT.umbrellaRed, 1.35, 0, 0.1, 1.15, 2.2);
  B.geo(MT.black, new THREE.TorusGeometry(0.26, 0.1, 8, 18), { lx: 3.2, ly: 0.33, lz: -0.6, rot: 0.5, cast: true }); B.plane(signMat('ผลไม้หน้าสวน', { bg: '#fdf6d8', fg: '#1f6d3a', w: 512, h: 200, border: '#1f6d3a' }), 0, 0.42, 0.47, 1.7, 0.52);
}

// ---- a white house on columns, with a dark hipped roof
function whiteHouse(B, R) {
  const [X, Z, , , , rot] = SOUTH.white; B.setFrame(X, 0, Z, rot); B.chunkOverride = 'b:rh6'; mark('rh6', { x: X, z: Z, rot, hx: 5.4, hz: 4.8, color: '#eeece4' });
  const w = 10.4, d = 9, P = 2.5, H = 2.9, zf = d / 2, top = P + H;
  B.footing(MT.concreteDark, 5.6, 5, B.fitGround(5.4, 4.8)); B.box(MT.concrete, 0, 0.05, 0, w + 0.6, 0.14, d + 0.6, { collide: true, cast: false });
  for (const x of [-w / 2 + 0.2, -w / 6, w / 6, w / 2 - 0.2]) for (const z of [-zf + 0.2, 0, zf - 0.2]) B.box(MT.white, x, P / 2, z, 0.3, P, 0.3, { collide: 'wall', cast: true });
  B.box(MT.white, 2.4, P / 2, -1.6, 5, P, 5, { collide: 'wall', cast: true }); B.box(MT.white, 0, P + 0.12, 0, w + 0.1, 0.3, d + 0.1, { cast: true }); B.box(MT.white, 0, P + H / 2, 0, w, H, d, { collide: 'wall', cast: true });
  for (const x of [-3.5, 0.2, 3.6]) { B.plane(bars(), x, P + 1.65, zf + 0.03, 1.5, 1.3); B.box(MT.darkGray, x, P + 0.95, zf + 0.06, 1.7, 0.07, 0.14, { cast: false }); } for (const s of [-1, 1]) for (const z of [-2, 1.8]) if (s > 0 || z > 0) B.plane(bars(), s * (w / 2 + 0.03), P + 1.65, z, 1.4, 1.3, { rot: s * Math.PI / 2 });
  B.box(MT.woodDark, -w / 2 - 0.02, P + 1.05, -2.4, 0.05, 2.1, 0.95, { cast: false }); // (the door at the head of the stairs)
  B.geo(MT.roofSlate, hipRoofGeo(w + 1.8, d + 1.8, 2.1, 1.2), { lx: 0, ly: top - 0.05, lz: 0, cast: true }); B.box(MT.white, 0, top - 0.08, 0, w + 1.7, 0.12, d + 1.7, { cast: false });
  for (let i = 0; i < 9; i++) B.box(MT.concrete, -w / 2 - 0.75, 0.14 + i * 0.29, 3.4 - i * 0.62, 1.2, 0.3, 0.64, { collide: true, cast: false }); // the stairs up its side
  B.box(MT.white, -w / 2 - 0.75, P / 2, -2.4, 1.3, P + 0.2, 1.4, { collide: true, cast: true });
  B.box(MT.wood, -2.6, 0.72, 2, 1.8, 0.06, 0.8, { cast: false }); for (const a of [-1, 1]) B.box(MT.metal, -2.6 + a * 0.8, 0.4, 2, 0.06, 0.66, 0.6, { cast: false }); B.collider(-2.6, 0.4, 2, 1.8, 0.8, 0.8, { tag: 'furn' });
  for (const [x, z] of [[4.8, 5.6], [3.6, 5.7], [-5.4, 5.6]]) shrub(B, R, x, 0, z, [MT.potGreen, MT.greenDark, MT.pink], 5, 0.32);
}
// ---- the shelter by the way: an old roof on posts over benches
function shelter(B) {
  const [X, Z, , , , rot] = SOUTH.shelter; B.setFrame(X, 0, Z, rot); B.chunkOverride = 'b:rh5'; mark('rh5', { x: X, z: Z, rot, hx: 2.4, hz: 1.5, color: '#8d8a84' });
  B.footing(MT.concreteDark, 2.3, 1.5, B.fitGround(2.2, 1.4)); B.box(MT.concrete, 0, 0.12, 0, 4.6, 0.3, 3, { collide: true, cast: true });
  for (const x of [-2.1, 0, 2.1]) for (const z of [-1.3, 1.3]) B.box(MT.woodOld, x, 1.35, z, 0.14, 2.2, 0.14, { collide: 'wall', cast: true });
  roofX(B, MT.roofSoot, -2.9, 2.9, 0, 3.35, [2.1, 2.35], [-2.1, 2.35]); for (const s of [-1, 1]) { B.box(MT.woodDark, 0, 2.42, s * 1.3, 4.5, 0.12, 0.1, { cast: false }); gable(B, MT.woodOld, [[s * 2.1, 2.4, -1.4], [s * 2.1, 2.4, 1.4], [s * 2.1, 3.25, 0]], s > 0); }
  B.box(MT.woodOld, 0, 0.72, -1.08, 4, 0.06, 0.42, { cast: true }); B.collider(0, 0.5, -1.08, 4, 0.46, 0.42, { tag: 'furn' }); for (const x of [-1.8, 0, 1.8]) B.box(MT.woodOld, x, 0.48, -1.08, 0.1, 0.44, 0.36, { cast: false });
  for (const y of [1.0, 1.25]) B.box(MT.woodOld, 0, y, -1.32, 4.1, 0.09, 0.04, { cast: false }); // (its back)
  for (const s of [-1, 1]) { B.box(MT.woodOld, s * 1.98, 0.72, 0.1, 0.4, 0.06, 1.7, { cast: false }); B.collider(s * 1.98, 0.5, 0.1, 0.4, 0.46, 1.7, { tag: 'furn' }); B.box(MT.woodOld, s * 1.98, 0.48, 0.1, 0.3, 0.44, 0.1, { cast: false }); }
}
// ---- the house on stilts: its gable and verandah to the road, stairs in the middle
function stiltHouse(B, R) {
  const [X, Z, , , , rot] = SOUTH.stilt; B.setFrame(X, 0, Z, rot); B.chunkOverride = 'b:rh4'; mark('rh4', { x: X, z: Z, rot, hx: 4.4, hz: 5.4, color: '#dcd8cc' });
  const w = 8.4, d = 8.6, P = 1.55, H = 2.7, zf = d / 2 - 0.9, zb = zf - d, top = P + H, v = zf + 1.9;
  B.fitGround(4.4, 5.6); const y0 = -0.5;
  for (const x of [-w / 2 + 0.2, 0, w / 2 - 0.2]) for (const z of [zb + 0.2, (zf + zb) / 2, zf - 0.1, v - 0.15]) if (x || z < zf) B.box(MT.concrete, x, (P + y0) / 2, z, 0.26, P - y0, 0.26, { collide: 'wall', cast: false });
  B.box(MT.concreteDark, 0, P - 0.1, (v + zb) / 2, w + 0.1, 0.2, v - zb, { collide: true, cast: true }); B.box(MT.creamPlain, 0, P + H / 2, (zf + zb) / 2, w, H, d, { collide: 'wall', cast: true });
  // the front: a door between two barred windows
  B.box(MT.woodDark, 0, P + 1.05, zf + 0.02, 0.95, 2.1, 0.05, { cast: false }); for (const x of [-2.5, 2.5]) { B.plane(bars(), x, P + 1.5, zf + 0.03, 1.5, 1.25); B.box(MT.woodDark, x, P + 0.85, zf + 0.05, 1.65, 0.07, 0.12, { cast: false }); } for (const s of [-1, 1]) for (const z of [-3.4, -0.4]) B.plane(bars(), s * (w / 2 + 0.03), P + 1.5, z, 1.4, 1.2, { rot: s * Math.PI / 2 });
  // the verandah: posts, a row of balusters, the stairs
  for (const x of [-w / 2 + 0.15, -1.35, 1.35, w / 2 - 0.15]) B.box(MT.white, x, P + H / 2 - 0.1, v - 0.15, 0.18, H, 0.18, { collide: 'wall', cast: true });
  for (const s of [-1, 1]) { B.box(MT.white, s * 2.72, P + 0.86, v - 0.15, 2.7, 0.1, 0.2, { cast: true }); for (let i = 0; i < 9; i++) B.cylinder(MT.white, s * (1.6 + i * 0.29), P + 0.42, v - 0.15, 0.045, 0.075, 0.78, 7, { cast: false }); B.collider(s * 2.72, P + 0.45, v - 0.15, 2.7, 0.9, 0.2, { tag: 'furn' }); }
  for (let i = 0; i < 7; i++) { const t = P - (i + 1) * P / 8; B.box(MT.concrete, 0, (t + y0) / 2, v + 0.15 + i * 0.3, 1.9, t - y0, 0.31, { collide: true, cast: false }); }
  // the roof: ridge towards the road, a second lower one over the verandah
  roofZ(B, MT.roofSoot, 0, zb - 0.8, zf + 0.6, w / 2 + 0.9, top + 2.15, top - 0.35); roofZ(B, MT.roofSoot, 0, zf + 0.3, v + 0.7, w / 2 + 0.5, top + 1.75, top - 0.45);
  for (const [z, dy] of [[zf + 0.02, 0], [zb - 0.02, 0]]) gable(B, MT.stoneWall, z > 0 ? [[-w / 2, top - 0.05, z], [w / 2, top - 0.05, z], [0, top + 2.0 + dy, z]] : [[w / 2, top - 0.05, z], [-w / 2, top - 0.05, z], [0, top + 2.0, z]], false);
  for (const s of [-1, 1]) for (const [z, a, b, e] of [[v + 0.7, top + 1.68, top - 0.52, w / 2 + 0.5], [zf + 0.62, top + 2.08, top - 0.42, w / 2 + 0.9]]) B.geo(MT.woodDark, beamGeo([0, a, 0], [s * e, b, 0], 0.05, 0.22), { lx: 0, ly: 0, lz: z, cast: false });
  gable(B, MT.stoneWall, [[-w / 2, top - 0.25, v - 0.1], [w / 2, top - 0.25, v - 0.1], [0, top + 1.62, v - 0.1]], false); B.box(MT.white, 0, top - 0.3, v - 0.12, w, 0.16, 0.16, { cast: false }); for (const x of [-0.5, 0.5]) B.box(MT.darkHole, x, top + 0.45, v - 0.08, 0.6, 0.34, 0.03, { cast: false });
  B.cylinder(MT.steel, -3.6, top + 3.2, zb + 1, 0.025, 0.035, 8.4, 6, { cast: false }); for (const y of [5.6, 6.3, 7]) B.box(MT.steel, -3.6, top + y, zb + 1, 1.4 - (y - 5.6) * 0.4, 0.02, 0.02, { cast: false }); // (aerial)
  jar(B, 5.3, 1.6, 0.9); jar(B, 5.6, -0.2, 0.75); for (const [x, z] of [[-3.2, v + 1], [3.2, v + 1], [2.4, v + 1.7], [-2.3, v + 1.9]]) shrub(B, R, x, y0 + 0.4, z, [MT.potGreen, MT.croton, MT.greenDark], 5, 0.3);
}
// ---- the pink building beside the road: white lines over its blank walls, a brown foot
function pinkLines(B, b) {
  const { P, H, x0, x1, zf, zBack } = b.geom, h = H - 0.2, m = (zf + zBack) / 2, D = zBack - zf; B.setFrame(b.x, 0, b.z, b.rot); B.chunkOverride = 'b:' + b.id;
  for (const x of [x0 - 0.02, x1 + 0.02]) {
    for (let i = 0; i <= 3; i++) B.box(MT.white, x, P + h / 2, zf + 0.09 + i * (D - 0.18) / 3, 0.07, h, 0.18, { cast: false });
    for (const y of [h * 0.52, h - 0.09]) B.box(MT.white, x, P + y, m, 0.07, 0.18, D, { cast: false }); B.box(MT.roofMaroonTile, x, P + 0.12, m, 0.06, 0.24, D, { cast: false });
  }
  for (let i = 0; i <= 3; i++) B.box(MT.white, x0 + 0.09 + i * (x1 - x0 - 0.18) / 3, P + h / 2, zBack + 0.02, 0.18, h, 0.07, { cast: false }); B.box(MT.roofMaroonTile, (x0 + x1) / 2, P + 0.12, zBack + 0.02, x1 - x0, 0.24, 0.06, { cast: false });
}
// ---- before the wall of the school: a green kiosk, a board for crêpes, the yellow sign for drivers
function kiosk(B, W, R) {
  const [x, z] = W.off(96, 6.95), rot = W.rot(96); B.setFrame(x, 0, z, rot); B.chunkOverride = 'b:kiosk'; mark('kiosk', { x, z, rot, hx: 1.2, hz: 0.8, color: '#3f9a57' });
  const y = -B.fitGround(1.2, 0.8); B.box(MT.concrete, 0, (y - 0.1) / 2 + 0.08, 0, 2.6, 0.26 - y, 1.75, { collide: true, cast: false });
  B.box(MT.kioskGreen, 0, 1.32, -0.05, 2.3, 2.3, 1.4, { collide: 'wall', cast: true }); B.box(MT.trashGreen, 0, 0.75, 0.68, 2.2, 0.06, 0.34, { cast: false }); for (const s of [-1, 1]) B.box(MT.yellow, s * 1.12, 1.32, 0.66, 0.08, 2.3, 0.06, { cast: false }); B.box(MT.yellow, 0, 2.43, 0.66, 2.3, 0.08, 0.06, { cast: false });
  B.box(MT.darkHole, 0, 1.62, 0.66, 2.1, 0.95, 0.03, { cast: false }); for (let i = 0; i < 8; i++) B.cylinder([MT.red, MT.orange, MT.yellow, MT.potGreen][i % 4], -0.85 + i * 0.24, 0.9, 0.72, 0.045, 0.045, 0.24, 8, { cast: false });
  B.plane(signMat('น้ำปั่น • ลูกชิ้นทอด', { bg: '#1c1d1b', fg: '#ffd21f', w: 512, h: 150, sub: 'แก้วละ 15 ไม้ละ 5', border: '#e9e6da' }), 0, 0.42, 0.69, 2.1, 0.6);
  B.box(MT.roofGray, 0, 2.52, 0.1, 2.7, 0.06, 2.1, { cast: true }); sheet(B, MT.kioskCloth, 0, 2.7, 0.7, 2.46, 1.45, 2.2); shrub(B, R, 1.75, 0, 0.2, [MT.potGreen, MT.potGreen, MT.greenDark], 5, 0.3);
  { const [a, b] = W.off(90.5, 6.3); B.setFrame(a, 0, b, W.rot(90.5) - 0.35); for (const s of [-1, 1]) B.box(MT.wood, s * 0.34, 0.5, -0.04, 0.05, 1.1, 0.05, { cast: false }); B.plane(signMat('เครป', { bg: '#f7c531', fg: '#c0201a', w: 256, h: 340, sub: 'ร้อน ๆ', border: '#c0201a' }), 0, 0.68, 0, 0.72, 0.95); }
  { // (children on the road: a yellow diamond)
    const [a, b] = W.off(101.5, 6.2); B.setFrame(a, 0, b, W.rot(101.5) + Math.PI / 2); B.cylinder(MT.metal, 0, 1.2, 0, 0.035, 0.035, 2.6, 7, { cast: true, collide: 'wall' }); const m = diamond(); B.plane(m, 0, 2.25, 0.05, 1.0, 1.0); B.plane(MT.steel, 0, 2.25, 0.035, 0.6, 0.6, { rot: Math.PI }); }
}
const diamond = () => texMat('childrenSign', canvas(128, 128, (x) => {
  x.clearRect(0, 0, 128, 128); const q = (r, c) => { x.fillStyle = c; x.beginPath(); x.moveTo(64, 64 - r); x.lineTo(64 + r, 64); x.lineTo(64, 64 + r); x.lineTo(64 - r, 64); x.fill(); }; q(63, '#f6b71c'); q(58, '#191a1c'); q(54, '#f6b71c');
  x.strokeStyle = x.fillStyle = '#191a1c'; x.lineCap = 'round'; x.lineWidth = 6; for (const [a, k] of [[50, 1], [78, 0.82]]) { const y = 88 - 50 * k; x.beginPath(); x.arc(a, y, 5.5 * k, 0, 7); x.fill(); x.beginPath(); x.moveTo(a, y + 10 * k); x.lineTo(a - 2, y + 28 * k); x.lineTo(a - 10 * k, y + 46 * k); x.moveTo(a - 2, y + 28 * k); x.lineTo(a + 9 * k, y + 45 * k); x.moveTo(a, y + 13 * k); x.lineTo(a - 11 * k, y + 22 * k); x.moveTo(a, y + 13 * k); x.lineTo(a + 11 * k, y + 20 * k); x.stroke(); }
}), { transparent: true, alphaTest: 0.4 });

// One can sit in the shelter and at the concrete tables. near: a place people walk by
function seats(B, near) {
  const out = [], add = (x, z, rot, L) => { B.setFrame(x, 0, z, rot); if (rot === SOUTH.shelter[5]) B.fitGround(2.2, 1.4); for (const [lx, ly, lz, h] of L) { const [a, b, c] = B.toWorld(lx, ly, lz); out.push({ x: a, y: b, z: c, h: h + rot, taken: null }); } };
  add(SOUTH.shelter[0], SOUTH.shelter[1], SOUTH.shelter[5], [-1.35, -0.45, 0.45, 1.35].map((x) => [x, 0.27, -1.0, 0]));
  add(241.6, 3.4, 0.12, [-1.6, 1.6].flatMap((x) => [-1, 1].flatMap((s) => [-0.36, 0.36].map((k) => [x + k, 0, s * 0.72, s > 0 ? Math.PI : 0]))));
  const [X, Z, , , , r1] = SOUTH.shelter;
  for (const [id, name, L, x, z, rot, hx, hz] of [['roadsit', 'ศาลาริมทาง', out.slice(0, 4), X, Z, r1, 2.6, 2.4], ['roadsit2', 'โต๊ะหินริมถนน', out.slice(4), 241.6, 3.4, 0.12, 3.2, 1.8]]) { const c = L[0]; G.world.rooms.set(id, { id, name, label: name, type: 'yard', building: 'road', buildingName: 'ริมถนน', floor: 0, teacher: null, nodes: { corr: near, door: near, center: near }, center: [c.x, c.y, c.z], bounds: { x, z, hx, hz, rot, y0: c.y - 0.8, y1: c.y + 2.4 }, seats: L }); }
}

export function roadside(B, W, { decal, mDirt, mPlaza, mRoadPlain, mWhite, mGravel, near, pink }) {
  const R = rng(4747), map = G.world.map, { off, lane, wide } = W, run = (m, pts, w, y, v) => B.geo(m, drapeGeo(ribbonGeo(pts, w, v, 0), G.terrain, y, 2), { cast: false, noDrape: true });
  B.setFrame(0, 0, 0, 0);
  // ---- the turning lane into the small road: its own edge line, dashes across the mouth, and the
  // striped wedge where it closes
  const north = lane(137, 191, wide), south = lane(137, 191, 3.05).reverse();
  decal([...north, ...south], mRoadPlain, 0.095, 6, 2);
  const edge = (a, b) => run(mWhite, lane(a, b, (x) => wide(x) - 0.12), 0.13, 0.125, 1); edge(137, 146); edge(158, 191);
  decal([off(143.5, 5.4), off(147.6, 8), [148.6, 13.5], [156.2, 14], off(156.8, 7.6), off(160.4, 5.4)], mRoadPlain, 0.06, 6, 2);
  for (let x = 141; x < 171; x += 3.4) run(mWhite, [off(x, 3.36), off(x + 1.7, 3.36)], 0.14, 0.125, 1);
  for (let x = 172.6; x < 187; x += 1.75) { const w1 = wide(x + 1.2) - 0.25; if (w1 > 3.75) run(mWhite, [off(x, 3.4), off(x + (w1 - 3.4) * 0.75, w1)], 0.17, 0.125, 1); }
  run(mWhite, lane(171.4, 188.4, 3.36), 0.14, 0.12, 1);
  // ---- the ground before the houses
  decal(W.polys.apron, mPlaza, 0.035, 4, 2); map.polys.push({ pts: W.polys.apron, color: '#c9c6bd' });
  for (const k of ['yardW', 'drive', 'yard1', 'yard2', 'yard3']) { decal(W.polys[k], k === 'yard2' || k === 'drive' ? mGravel : mDirt, 0.03, 5, 2); map.polys.push({ pts: W.polys[k], color: k === 'yard2' ? '#b9ad9a' : '#c2a27a' }); }
  run(mDirt, W.track, 3.2, 0.03, 5); map.lines.push({ pts: W.track, width: 3, color: '#b59b74' });
  hall(B, W); mast(B); oldHouse(B, R); creamHouse(B, R); blueHouse(B, R); whiteHouse(B, R); shelter(B, R); stiltHouse(B, R); kiosk(B, W, R); pinkLines(B, pink); seats(B, near);
  // ---- the kilometre stone across the road, white on two steps
  const [kx, kz] = off(184.6, -6.5); B.setFrame(kx, 0, kz, W.rot(184.6)); B.chunkOverride = null;
  { const y = -B.fitGround(0.7, 0.7); B.box(MT.white, 0, y / 2 + 0.12, 0, 1.35, 0.24 - y, 1.1, { collide: true, cast: true }); B.box(MT.white, 0, 0.32, 0, 0.95, 0.18, 0.74, { cast: true }); B.box(MT.white, 0, 0.78, 0, 0.44, 0.8, 0.3, { collide: 'wall', cast: true }); B.geo(MT.white, new THREE.CylinderGeometry(0.22, 0.22, 0.3, 14, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2), { lx: 0, ly: 1.18, lz: 0, cast: true }); }
  B.plane(signMat('กม.', { bg: '#f3f3ee', fg: '#17181b', w: 160, h: 220, sub: 'ไม้เรียง', border: null }), 0, 0.86, -0.16, 0.38, 0.56, { rot: Math.PI });
  // ---- black and white posts along the edge; they fly when hit (loose.js)
  B.setFrame(0, 0, 0, 0);
  for (const x of [116, 126, 136, 164.5, 172, 179.5, 194, 205, 219, 236.5]) G.loose.stake(...B.toWorld(...((p) => [p[0], 0, p[1]])(off(x, wide(x) > 3.6 ? wide(x) + 0.55 : 5.9))), W.rot(x));
  B.chunkOverride = null; B.setFrame(0, 0, 0, 0);
  map.labels.push({ x: 171, z: -9, text: 'โรงเรียนผู้สูงอายุ' }, { x: MAST[0], z: MAST[1] - 9, text: 'เสาสัญญาณ' });
}

// Overgrown ground west of the small road; slim areca palms and dark woods behind the hall; the
// big trees by the track; shade before the houses
export function roadsideTrees(veg, W) {
  const R = rng(4748), add = (k, x, z, s) => veg.add(k, x, z, s);
  for (let i = 0; i < 190; i++) {
    const x = R.range(115, 148), d = 7.6 + 30 * R() ** 1.3, [px, pz] = W.off(x, d); if (px < 114.4) continue;
    add('bush', px, pz, R.range(1.2, 2.3) * (d < 11 ? 0.75 : 1));
    if (i % 13 === 5) add('orchard', px, pz - 3, R.range(0.7, 1.05)); if (i % 21 === 9) add('banana', px, pz, 1.1);
  }
  // over the road: big trees round the house on stilts, bananas, high grass and creepers to the west gate
  for (const [u, d, s] of [[110, 15, 1.15], [114.5, 19, 1.3], [118, 13.5, 1.05], [113, 27, 1.2], [106, 31, 1.1], [104, 39, 1.2], [96, 39, 1.1], [86, 34, 1.05], [84.5, 25, 0.8], [77, 40, 1.15], [68, 38, 1.1]]) add('round', ...W.off(u, -d), s);
  for (const [u, d] of [[101.5, 12], [103, 13.6], [108, 12.4], [116, 11.4], [88.5, 13]]) add('banana', ...W.off(u, -d), 1.1); add('palm', ...W.off(94, -37), 0.9);
  for (let i = 0; i < 46; i++) { const u = R.range(100, 122), d = 7.4 + 13 * R() ** 1.3; if (u > 119 && d < 12) continue; add('bush', ...W.off(u, -d), R.range(0.85, 1.7)); }
  for (const [u, d] of [[86.5, 12], [87.5, 15], [89, 11], [86, 18], [84.8, 12.5]]) add('bush', ...W.off(u, -d), R.range(1.1, 1.6));
  for (let i = 0; i < 26; i++) { const [x, z] = W.hall(R.range(-9, 21), -11 - R.range(0, 11)); add('areca', x, z, R.range(0.85, 1.12)); }
  for (const [u, v, s] of [[-7, -17, 1], [1, -21, 1.15], [8, -15, 1.05], [14, -13.5, 1.15], [19, -16, 1.2], [23, -11, 1.1], [27, -6, 1]]) add('round', ...W.hall(u, v), s);
  for (const [x, z, s] of [[198.4, 4.4, 1.05], [203.6, 5.6, 0.95], [202.2, -1.4, 1.2], [205.4, -7, 1.1], [207, 0.4, 0.9], [204.4, -13.6, 1.15], [188.6, -13.4, 1.1], [193, -19, 1.2], [211.5, -30, 1.1], [222, -33, 1.15], [231, -35, 1.1], [241, -33.5, 1.2], [250, -31, 1.05], [259, -30, 1.1]]) add('round', x, z, s);
  for (const [x, z, s] of [[219.4, 4.2, 0.72], [224.8, 4.8, 0.7], [244.6, 0.6, 0.78], [238.6, 5.4, 0.62]]) add('round', x, z, s);
  add('palm', 226, -3.4, 0.5); add('palm', 260.6, 2.4, 0.62); add('banana', 262.4, 5.2, 0.95); add('banana', 208.4, -6, 1.1); add('banana', 207.6, -9.4, 1);
  for (const [x, z] of [[216.4, 7.2], [221.6, 6.4], [223, 7.6], [235.6, 7], [251.6, 8.4], [253.8, 8], [256, 8.6], [258.6, 8]]) add('bush', x, z, R.range(0.6, 0.95));
}
