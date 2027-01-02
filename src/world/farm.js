// แปลงเกษตร, the school's own plot in the woods behind the gym (user). Where it lies and how one
// gets there follow Google Maps: a small concrete road leaves the main road east of the school,
// runs north behind it and bends west to a clearing; from the school the lane past the teachers'
// houses joins it. At the end of the way stands a wide roof in two parts: an open hall where they
// weld, and beside it a room whose door is shut. Vegetable beds lie on the lawn north of the way.
import * as THREE from 'three';
import { G } from '../core/game.js';
import { rng } from '../core/util.js';
import { gableRoofGeo, beamGeo, ribbonGeo } from './builder.js';
import { drapeGeo } from './terrain.js';
import { MT, signMat, fenceRun } from './props.js';

const RAW = [[152.5, 25], [153, 12], [151, 0], [147, -14], [137, -34], [127, -56], [121.4, -75], [120.2, -90], [116.4, -101.6], [106, -106.2], [90, -105.2], [72, -104.6], [60, -108], [50, -116], [38, -119.5], [25, -117.4], [5, -115.7], [-6, -117], [-14, -121.4], [-19, -123]];
const SPUR = [[69.4, -96.5], [69, -100], [67.6, -104.6]]; // from the school's lane, through the opening in the fence
const GAP = [65.4, 72.6], FENCE = -100;
const HALL = { x: -28, z: -127, w: 15.6, d: 9.2 }, BEDS = { x: 8.5, z: -126.6 };
const CLEAR = [[-40, -139, -8, -112], [-3, -135.5, 27, -116], [-14, -119, 2, -112.5]]; // x0, z0, x1, z1: no trees there

export function farmPlan(smooth) {
  const way = smooth(RAW, 6), at = (lx, lz) => [HALL.x + lx, HALL.z + lz];
  return {
    way, spur: SPUR, gap: GAP, hall: HALL, area: { x0: -50, x1: 74, z0: -146, z1: -99 }, at,
    repair: { x: -36.6, z: -117.4, r: 2.5 }, // beside the shelter, where ตูน and เก็ตปากน้ำ weld (user; game/repair.js)
    tune: { x: -14.4, z: -125.3, r: 2.5 }, // อิฐ's ring in the yard (user; game/garage.js)
    // where they weld (cast.js: the same places)
    walk: [[67.8, -104.3], [59.5, -108.3], [50, -116], [38, -119.4], [25, -117.3], [12, -116.1], [0, -115.9], [-9, -118.4], [-16.4, -122.4]],
    inside: [at(6.7, 4.7), at(2.6, 4.2), at(-1.2, 4.4), at(-1.5, 2.2), at(-5.2, 5.7)],
    out: [[151.5, 8], [151, 0], [147, -14], [137, -34], [127, -56], [121.4, -75], [120.2, -90], [116.4, -101.6], [106, -106.2], [90, -105.2]]
  };
}
export function farmPads(TR, W) {
  TR.addPad({ x: HALL.x + 1, z: HALL.z + 1, hx: 12, hz: 11.5, rot: 0, h: null, f: 8 });
  TR.addPad({ x: BEDS.x + 4.5, z: BEDS.z, hx: 14, hz: 7.6, rot: 0, h: null, f: 5 });
  TR.addPad({ x: 21.5, z: -108.4, hx: 12, hz: 5, rot: 0, h: null, f: 4 });
  TR.addLane(W.way, 2.1, 3.2); TR.addLane(W.spur, 2.2, 2.6);
}
// nothing grows on the way, in the clearing or in the beds
export function farmClear(W, x, z, m) {
  if (z > 30 || z < -142) return false;
  if (CLEAR.some(([x0, z0, x1, z1]) => x > x0 - m && x < x1 + m && z > z0 - m && z < z1 + m)) return true;
  for (const L of [W.way, W.spur]) for (let i = 1; i < L.length; i++) {
    const [ax, az] = L[i - 1], dx = L[i][0] - ax, dz = L[i][1] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    if (Math.hypot(x - ax - dx * t, z - az - dz * t) < 2.3 + m) return true;
  }
  return false;
}
export function farmTrees(veg) { // oil palms east of the plot, bananas by the huts, woods close round the roof
  for (const [x, z] of [[33, -129], [40, -127], [47, -125], [35, -137], [43, -135], [51, -133], [38, -145], [46, -143]]) veg.add('palm', x, z, 0.72);
  for (const [x, z] of [[8.5, -111.5], [7.6, -106], [36, -112.5], [34.5, -103.6]]) veg.add('banana', x, z);
  for (const [x, z] of [[-44, -138], [-45.5, -130], [-44.5, -121], [-40, -112], [-34, -108.5], [-22, -107.5], [-37, -143], [-27, -144], [-16, -143], [-7, -139.5]]) veg.add('round', x, z, 0.85);
}

export function buildFarm(B, W, { decal, mDirt, mPlaza, mDry }) {
  const R = rng(3939), TR = G.terrain, world = G.world;
  const run = (m, pts, w, y, v) => B.geo(m, drapeGeo(ribbonGeo(pts, w, v, 0), TR, y, 2), { cast: false, noDrape: true });
  B.setFrame(0, 0, 0, 0);
  // ---- the way: worn concrete as far as the bend, then two tracks of earth
  const bend = W.way.findIndex((p) => p[0] < 58);
  run(mDirt, W.way, 4.9, 0.02, 5); run(mPlaza, W.way.slice(0, bend + 1), 3.3, 0.045, 4); run(mDirt, W.spur, 4.6, 0.034, 5);
  decal([[-20, -131], [-14, -129], [-6, -121], [-4, -113], [-16, -113], [-24, -115.6], [-33, -114], [-39.4, -114.6], [-40, -119.4], [-36.5, -121], [-20, -118]], mDirt, 0.03, 5);
  world.map.lines.push({ pts: W.way, width: 3.6, color: '#b9ab90' }, { pts: W.spur, width: 3.6, color: '#b59b74' });
  // the opening in the school's fence: two posts, the gate folded back
  const [g0, g1] = W.gap;
  for (const x of W.gap) { B.box(MT.white, x, 1.1, FENCE, 0.34, 2.2, 0.34, { collide: 'wall' }); B.box(MT.bluePlain, x, 2.24, FENCE, 0.42, 0.1, 0.42); }
  fenceRun(B, g0 - 0.2, FENCE - 0.3, g0 - 1.5, FENCE - 2.3, 0, 'wire'); fenceRun(B, g1 + 0.2, FENCE - 0.1, g1 + 1.1, FENCE - 1.5, 0, 'wire');
  const board = (x, z, rot, text, sub, w = 1.7) => { // a board on two legs; read from the side it faces
    B.setFrame(x, 0, z, rot); B.chunkOverride = 'farm';
    for (const s of [-1, 1]) B.cylinder(MT.metal, s * w * 0.42, 0.85, 0, 0.03, 0.03, 1.7, 7);
    const m = signMat(text, { bg: '#1f6d3a', fg: '#ffffff', w: 512, h: 224, sub, border: '#ffd21f' });
    B.plane(m, 0, 1.42, 0.035, w, w * 0.44); B.plane(m, 0, 1.42, -0.035, w, w * 0.44, { rot: Math.PI });
  };
  board(73.9, -95.6, 0, 'แปลงเกษตร ↑', 'โรงเชื่อมเหล็ก 100 เมตร');
  board(56.2, -105.2, 0.75, '← แปลงเกษตร', 'ขับช้า ๆ มีนักเรียน');
  board(159.6, 14.9, 0.3, 'แปลงเกษตร ↑', 'โรงเรียนไม้เรียงประชาสรรค์');
  board(-3.4, -112.6, 0.5, 'แปลงเกษตร', 'โรงเรียนไม้เรียงประชาสรรค์', 2.3);

  // ---- the roof in two parts --------------------------------------------------------
  const { w, d } = HALL, P = 0.14, H = 3.5, RD = 8.4, RH = 3.0; // the hall (z from 0 to d) and the room behind it (z from -RD to 0)
  B.setFrame(HALL.x, 0, HALL.z, 0); B.chunkOverride = 'farm';
  const drop = B.fitGround(w / 2 + 0.3, 9.4);
  world.buildings.push({ id: 'farmhall', name: 'โรงเชื่อมเหล็ก', x: HALL.x, z: HALL.z + (d - RD) / 2, rot: 0, hx: w / 2, hz: (d + RD) / 2, floors: 1, color: '#8f98a3', rooms: [] });
  B.box(MT.concreteDark, 0, P / 2 - (drop + 0.3) / 2, (d - RD) / 2, w + 0.5, P + drop + 0.3, d + RD + 0.4, { cast: false }); B.collider(0, P - 0.5, (d - RD) / 2, w + 0.5, 1, d + RD + 0.4, { tag: 'floor' });
  // posts and trusses of the hall
  for (const x of [-7.6, -2.55, 2.55, 7.6]) {
    for (const z of [d - 0.2, 0.12]) { B.box(MT.metal, x, P + H / 2, z, 0.13, H, 0.13, { collide: z > 1 ? 'wall' : undefined, cast: true }); B.box(MT.concrete, x, P + 0.12, z, 0.34, 0.24, 0.34); }
    const y = P + H, m = d / 2, top = y + 1.32, bar = (a, b, t = 0.05) => B.geo(MT.metal, beamGeo([x, ...a], [x, ...b], t, t), { cast: false });
    bar([y, 0], [y, d], 0.07); bar([y, -0.1], [top, m], 0.07); bar([y, d + 0.1], [top, m], 0.07); bar([y, m], [top, m]);
    for (const s of [-1, 1]) { bar([y, m + s * 2.3], [y + 0.66, m + s * 2.3]); bar([y, m + s * 2.3], [top, m]); }
  }
  for (const s of [-1, 1]) for (const k of [0.25, 0.6, 0.95]) B.box(MT.metal, 0, P + H + 1.36 - k * 1.36, d / 2 + s * k * d / 2, w + 0.7, 0.05, 0.05, { cast: false });
  B.geo(MT.roofGray, gableRoofGeo(w + 1.1, d + 1.5, 1.45, 1.6), { lx: 0, ly: P + H + 0.04, lz: d / 2, cast: true });
  for (const x of [-5.3, 1.2]) { const g = new THREE.BoxGeometry(1.0, 0.02, 4.7); g.rotateX(Math.atan2(1.45, d / 2 + 0.75)); B.geo(MT.roofRust, g, { lx: x, ly: P + H + 0.8, lz: d / 2 + 2.6, cast: false }); }
  // a low wall on the side of the woods, the rest is open
  B.box(MT.grime, -w / 2 + 0.1, P + 0.5, d / 2, 0.14, 1.0, d - 0.5, { collide: 'wall', cast: true });

  // ---- the room beside it: its door is shut
  B.box(MT.creamPlain, 0, P + RH / 2, -0.06, w, RH, 0.14, { collide: 'wall', cast: true });
  B.box(MT.creamPlain, 0, P + RH / 2, -RD + 0.07, w, RH, 0.14, { collide: 'wall', cast: true });
  for (const s of [-1, 1]) B.box(MT.creamPlain, s * (w / 2 - 0.07), P + RH / 2, -RD / 2, 0.14, RH, RD, { collide: 'wall', cast: true });
  B.box(MT.concreteDark, 0, P + 0.16, 0.03, w, 0.32, 0.06); for (const s of [-1, 1]) B.box(MT.concreteDark, s * (w / 2 + 0.02), P + 0.16, -RD / 2, 0.05, 0.32, RD);
  for (const s of [-1, 1]) { const g = new THREE.BufferGeometry(), x = s * (w / 2 - 0.07); g.setAttribute('position', new THREE.Float32BufferAttribute([x, 0, -RD / 2, x, 0, RD / 2, x, 1.2, 0, x, 0, RD / 2, x, 0, -RD / 2, x, 1.2, 0], 3)); g.computeVertexNormals(); B.geo(MT.creamPlain, g, { ly: P + RH, lz: -RD / 2, cast: false }); }
  B.geo(MT.roofAsb, gableRoofGeo(w + 1.0, RD + 1.0, 1.35, 1.2), { lx: 0, ly: P + RH, lz: -RD / 2 - 0.2, cast: true });
  { // two steel leaves, a chain and a padlock
    const x = 0.6, z = 0.02;
    B.box(MT.darkGray, x, P + 1.14, z + 0.01, 2.16, 2.3, 0.05, { cast: false });
    for (const s of [-1, 1]) {
      B.box(MT.doorLightBlue, x + s * 0.5, P + 1.1, z + 0.045, 0.97, 2.16, 0.05, { cast: false });
      for (const y of [0.35, 1.1, 1.85]) B.box(MT.metal, x + s * 0.5, P + y, z + 0.078, 0.9, 0.045, 0.02, { cast: false });
      B.cylinder(MT.steel, x + s * 0.09, P + 1.12, z + 0.1, 0.012, 0.012, 0.22, 6, { cast: false });
    }
    for (let k = -3; k <= 3; k++) { const g = new THREE.TorusGeometry(0.022, 0.006, 5, 9); if (k % 2) g.rotateY(Math.PI / 2); B.geo(MT.steel, g, { lx: x + k * 0.03, ly: P + 1.12 - 0.05 * (1 - (k / 3) ** 2), lz: z + 0.115, cast: false }); }
    B.box(MT.gold, x, P + 1.0, z + 0.12, 0.055, 0.06, 0.025, { cast: false });
    B.plane(signMat('ห้องเก็บเครื่องมือ', { bg: '#1338a8', fg: '#ffffff', w: 512, h: 160, sub: 'ปิดล็อก — ติดต่อครูการงาน', border: '#ffd21f' }), x, P + 2.62, z + 0.03, 1.9, 0.56);
  }
  for (const x of [-5.6, 5.4]) { // louvres behind bars
    B.box(MT.darkGray, x, P + 1.95, 0.02, 1.5, 0.95, 0.04, { cast: false });
    for (let k = 0; k < 7; k++) { const g = new THREE.BoxGeometry(1.4, 0.13, 0.015); g.rotateX(-0.5); B.geo(MT.glass, g, { lx: x, ly: P + 1.57 + k * 0.127, lz: 0.055, cast: false }); }
    for (let k = -3; k <= 3; k++) B.box(MT.steel, x + k * 0.22, P + 1.95, 0.1, 0.016, 0.95, 0.016, { cast: false });
  }

  // ---- what stands in the hall
  const steel = (x0, y0, z0, x1, y1, z1, t = 0.04) => B.geo(MT.metal, beamGeo([x0, y0, z0], [x1, y1, z1], t, t), { cast: true });
  const Y = P;
  { // the welding table, a window grille on it
    const x = -3.4, z = 3.6; B.box(MT.darkGray, x, Y + 0.79, z, 2.2, 0.05, 1.05, { cast: true }); B.collider(x, Y + 0.41, z, 2.2, 0.82, 1.05, { tag: 'furn' });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.box(MT.metal, x + sx * 1.0, Y + 0.39, z + sz * 0.44, 0.07, 0.78, 0.07);
    B.box(MT.metal, x, Y + 0.22, z, 2.0, 0.04, 0.05); const y = Y + 0.84;
    for (const s of [-1, 1]) { steel(x - 0.75, y, z + s * 0.36, x + 0.75, y, z + s * 0.36, 0.035); steel(x + s * 0.75, y, z - 0.36, x + s * 0.75, y, z + 0.36, 0.035); }
    for (let k = -2; k <= 2; k++) steel(x + k * 0.25, y, z - 0.36, x + k * 0.25, y, z + 0.36, 0.02);
    B.box(MT.red, x + 0.96, y + 0.06, z + 0.3, 0.16, 0.13, 0.1); B.box(MT.wood, x - 0.95, y + 0.01, z - 0.2, 0.05, 0.03, 0.3);
  }
  { // on the floor: the frame of a gate on two pieces of rail
    const x = 1.2, z = 6.25; for (const s of [-1, 1]) B.box(MT.roofRust, x + s * 0.8, Y + 0.05, z, 0.1, 0.1, 1.2);
    const y = Y + 0.125; for (const s of [-1, 1]) { steel(x - 1.1, y, z + s * 0.5, x + 1.1, y, z + s * 0.5, 0.05); steel(x + s * 1.1, y, z - 0.5, x + s * 1.1, y, z + 0.5, 0.05); }
    for (let k = -3; k <= 3; k++) steel(x + k * 0.27, y, z - 0.5, x + k * 0.27, y, z + 0.5, 0.025);
  }
  { // the grinding bench with a vice
    const x = 5.1, z = 2.4; B.box(MT.wood, x, Y + 0.8, z, 0.72, 0.06, 1.9, { cast: true }); B.collider(x, Y + 0.42, z, 0.72, 0.84, 1.9, { tag: 'furn' });
    for (const s of [-1, 1]) { B.box(MT.woodDark, x, Y + 0.38, z + s * 0.8, 0.6, 0.76, 0.08); }
    B.box(MT.bluePlain, x - 0.1, Y + 0.9, z, 0.2, 0.14, 0.16); B.box(MT.metal, x - 0.2, Y + 0.99, z, 0.08, 0.1, 0.2); B.box(MT.metal, x - 0.02, Y + 0.99, z, 0.08, 0.1, 0.2);
    steel(x - 0.11, Y + 1.0, z - 0.42, x - 0.11, Y + 1.0, z + 0.42, 0.05);
    B.cylinder(MT.steel, x + 0.2, Y + 0.87, z - 0.6, 0.05, 0.05, 0.08, 10); B.box(MT.orange, x + 0.16, Y + 0.87, z + 0.62, 0.3, 0.09, 0.14);
  }
  { // a gate standing up in a jig
    const x = -5.2, z = 7.85, y0 = Y + 0.12, y1 = Y + 1.72, a = 0.95;
    for (const s of [-1, 1]) { steel(x + s * a, y0, z, x + s * a, y1, z, 0.05); B.box(MT.roofRust, x + s * a, Y + 0.05, z, 0.1, 0.1, 0.8); }
    for (const y of [y0, y0 + 0.8, y1]) steel(x - a, y, z, x + a, y, z, 0.05);
    for (let k = -4; k <= 4; k++) steel(x + k * 0.19, y0, z, x + k * 0.19, y1, z, 0.022);
    B.collider(x, Y + 0.9, z, 2.0, 1.7, 0.14, { walkable: false });
  }
  const cable = (pts, m = MT.black) => B.geo(m, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(([x, z, y = 0.034]) => new THREE.Vector3(x, Y + y, z))), 22, 0.014, 5), { cast: false });
  for (const [x, z, m] of [[-1.35, 0.85, MT.red], [3.0, 7.7, MT.orange]]) { // two welding sets on wheels
    B.box(m, x, Y + 0.36, z, 0.42, 0.44, 0.56, { cast: true, collide: 'wall' }); B.box(MT.black, x, Y + 0.6, z, 0.36, 0.05, 0.5); B.cylinder(MT.black, x, Y + 0.7, z, 0.02, 0.02, 0.02, 6);
    for (const s of [-1, 1]) { const g = new THREE.CylinderGeometry(0.1, 0.1, 0.05, 12); g.rotateZ(Math.PI / 2); B.geo(MT.black, g, { lx: x + s * 0.22, ly: Y + 0.1, lz: z - 0.18 }); }
    B.box(MT.steel, x, Y + 0.42, z + (z > 4 ? -0.29 : 0.29), 0.2, 0.12, 0.02, { cast: false });
  }
  cable([[-1.35, 1.2, 0.3], [-1.7, 1.7], [-2.6, 2.0], [-3.0, 2.45, 0.2], [-3.15, 2.8, 0.85]]); cable([[3.0, 7.4, 0.3], [2.6, 6.9], [2.5, 5.7], [1.9, 5.0], [1.45, 5.2, 0.12]]); cable([[-1.35, 0.5, 0.3], [-0.8, 0.3], [-0.6, 0.12, 0.3], [-0.6, 0.1, 1.2]], MT.darkGray);
  for (const [x, m, h] of [[-7.05, MT.greenDark, 1.35], [-6.72, MT.black, 1.35], [-6.4, MT.orange, 1.0]]) { B.cylinder(m, x, Y + h / 2, 0.42, 0.115, 0.115, h, 12, { cast: true }); B.cylinder(m, x, Y + h + 0.06, 0.42, 0.04, 0.09, 0.12, 10); B.cylinder(MT.gold, x, Y + h + 0.17, 0.42, 0.025, 0.025, 0.1, 6); }
  B.box(MT.steel, -6.72, Y + 0.95, 0.56, 1.0, 0.03, 0.02); B.collider(-6.72, Y + 0.7, 0.42, 1.0, 1.4, 0.3, { walkable: false });
  { // steel in lengths, on a rack against the low wall
    const x = -7.1, z = 4.6; for (const s of [-1, 1]) { B.box(MT.bluePlain, x - 0.3, Y + 0.75, z + s * 1.5, 0.07, 1.5, 0.07); for (const y of [0.3, 0.8, 1.3]) B.box(MT.bluePlain, x, Y + y, z + s * 1.5, 0.62, 0.05, 0.06); }
    [0.3, 0.8, 1.3].forEach((y, k) => { for (let i = 0; i < 7; i++) steel(x - 0.22 + i * 0.075, Y + y + 0.05, z - 2.2 + R() * 0.3, x - 0.22 + i * 0.075 + R.range(-0.02, 0.02), Y + y + 0.05, z + 2.2 - R() * 0.3, [0.05, 0.035, 0.03][k]); });
    B.collider(x, Y + 0.7, z, 0.66, 1.4, 4.4, { walkable: false });
  }
  // finished: two benches, a stand for plants; offcuts, a bucket, a stool, a fire extinguisher
  for (const [x, z] of [[6.3, 7.4], [6.3, 6.3]]) { for (const s of [-1, 1]) { steel(x + s * 0.6, Y, z - 0.16, x + s * 0.6, Y + 0.44, z - 0.16); steel(x + s * 0.6, Y, z + 0.16, x + s * 0.6, Y + 0.44, z + 0.16); } for (const k of [-1, 0, 1]) B.box(MT.wood, x, Y + 0.46, z + k * 0.13, 1.4, 0.03, 0.11, { cast: true }); B.collider(x, Y + 0.23, z, 1.4, 0.47, 0.4, { tag: 'furn' }); }
  for (let k = 0; k < 16; k++) { const g = new THREE.BoxGeometry(R.range(0.12, 0.5), 0.03, 0.03); g.rotateY(R() * 3); B.geo(k % 3 ? MT.metal : MT.roofRust, g, { lx: R.range(-6, 6), ly: Y + 0.016, lz: R.range(1.2, 8.6), cast: false }); }
  B.cylinder(MT.blue, 0.1, Y + 0.16, 8.3, 0.17, 0.13, 0.32, 12, { cast: true }); B.cylinder(MT.red, 7.3, Y + 0.95, 0.24, 0.075, 0.075, 0.42, 10); B.cylinder(MT.black, 7.3, Y + 1.2, 0.24, 0.02, 0.05, 0.08, 8);
  B.plane(signMat('ระวังแสงเชื่อม', { bg: '#ffd21f', fg: '#15161a', w: 512, h: 256, sub: 'สวมหน้ากากทุกครั้ง ห้ามมองด้วยตาเปล่า', border: '#15161a' }), -3.0, P + 2.35, 0.03, 1.5, 0.75);
  for (const x of [-3.8, 3.8]) { B.box(MT.white, x, P + H - 0.1, d / 2, 1.3, 0.05, 0.12, { cast: false }); B.box(MT.lampOn, x, P + H - 0.15, d / 2, 1.2, 0.04, 0.05, { cast: false }); }
  { const g = new THREE.CircleGeometry(1, 20); g.rotateX(-Math.PI / 2); for (const [x, z, s] of [[-3.4, 2.6, 0.8], [1.2, 6.2, 1.5], [3.9, 2.4, 0.9], [-5.2, 7.3, 1.0]]) B.geo(MT.dumpEarth, g.clone().scale(s, 1, s * 0.7), { lx: x, ly: Y + 0.006 + s * 0.001, lz: z, cast: false }); } // soot on the floor

  // ---- อิฐ's corner in the yard, east of the hall: tools, tyres, an air compressor, a board
  B.setFrame(-18.9, 0, -127, 0); B.chunkOverride = 'farm';
  B.box(MT.red, 0, 0.5, 0.55, 0.5, 0.86, 0.78, { cast: true }); B.collider(0, 0.48, 0.55, 0.52, 0.96, 0.8, { tag: 'furn' }); B.box(MT.black, 0, 0.945, 0.55, 0.54, 0.03, 0.82);
  for (let k = 0; k < 5; k++) { B.box(MT.steel, 0.256, 0.2 + k * 0.155, 0.55, 0.012, 0.022, 0.6, { cast: false }); B.box(MT.black, 0.252, 0.275 + k * 0.155, 0.55, 0.006, 0.006, 0.76, { cast: false }); }
  for (const x of [-0.18, 0.18]) for (const z of [0.25, 0.85]) B.cylinder(MT.black, x, 0.05, z, 0.05, 0.05, 0.05, 8);
  for (const [x, z, r, l] of [[-0.08, 0.36, 0.5, 0.24], [0.05, 0.5, 1.2, 0.2], [0.1, 0.72, 0.2, 0.28], [-0.1, 0.78, 1.0, 0.18]]) { B.box(MT.steel, x, 0.97, z, l, 0.016, 0.03, { rot: r, cast: false }); }
  { const g = new THREE.CylinderGeometry(0.19, 0.19, 0.85, 14); g.rotateX(Math.PI / 2); B.geo(MT.bluePlain, g, { lx: 0, ly: 0.32, lz: -0.85, cast: true }); B.box(MT.black, 0, 0.6, -0.72, 0.24, 0.22, 0.34, { cast: true }); B.cylinder(MT.metal, 0, 0.62, -1.04, 0.1, 0.1, 0.16, 10); B.collider(0, 0.36, -0.85, 0.42, 0.72, 0.95, { tag: 'furn' }); for (const z of [-1.15, -0.55]) B.box(MT.black, 0, 0.06, z, 0.3, 0.12, 0.05); }
  const tyre = (x, y, z, flat = true) => { const g = new THREE.TorusGeometry(0.235, 0.085, 8, 18); if (flat) g.rotateX(Math.PI / 2); else g.rotateY(0.9); B.geo(MT.black, g, { lx: x, ly: y, lz: z, cast: true }); };
  for (let k = 0; k < 4; k++) tyre(1.5 + (k % 2) * 0.03, 0.085 + k * 0.17, -1.75); for (let k = 0; k < 2; k++) tyre(2.3, 0.085 + k * 0.17, -1.95); tyre(0.78, 0.31, -1.95, false);
  B.collider(1.5, 0.34, -1.75, 0.6, 0.68, 0.6, { tag: 'furn' }); B.collider(2.3, 0.17, -1.95, 0.6, 0.34, 0.6, { tag: 'furn' });
  B.box(MT.red, 0.95, 0.1, 1.05, 0.22, 0.12, 0.62, { rot: 0.4, cast: true }); B.box(MT.steel, 1.12, 0.32, 0.72, 0.03, 0.03, 0.75, { rot: 0.4, cast: false }); // the jack
  B.geo(MT.black, new THREE.CircleGeometry(0.42, 14).rotateX(-Math.PI / 2), { lx: 3.6, ly: 0.045, lz: 1.2, cast: false });
  board(-14.2, -129.3, 0, 'อิฐ การช่าง 6/3', 'แต่งรถ · สี แม็ก ท่อ โหลดต่ำ ติดลาย', 2.2);

  // ---- the beds ----------------------------------------------------------------------
  B.setFrame(BEDS.x, 0, BEDS.z, 0); B.chunkOverride = 'farm';
  const leaf = (m, x, y, z, s, n = 3) => { for (let k = 0; k < n; k++) { const g = new THREE.PlaneGeometry(s, s * 0.9); g.translate(0, s * 0.42, 0); g.rotateX((k % 2 ? 1 : -1) * 0.18); g.rotateY(k * Math.PI / n + x * 3); B.geo(m, g, { lx: x, ly: y, lz: z, cast: false }); } };
  const ball = (m, x, y, z, r, k = 1) => { const g = new THREE.SphereGeometry(r, 8, 6); g.scale(1, k, 1); B.geo(m, g, { lx: x, ly: y, lz: z, cast: false }); };
  const KIND = [
    ['ผักบุ้ง', (x, z) => leaf(MT.weed, x, 0.16, z, R.range(0.36, 0.5))],
    ['คะน้า', (x, z) => { for (let k = 0; k < 5; k++) { const g = new THREE.CircleGeometry(0.13, 7); g.translate(0, 0.12, 0); g.rotateX(-0.75); g.rotateY(k * 1.257 + x); B.geo(MT.greenDark, g, { lx: x, ly: 0.18, lz: z, cast: false }); } }],
    ['พริก', (x, z) => { ball(MT.potGreen, x, 0.42, z, 0.2, 1.1); B.cylinder(MT.woodDark, x, 0.22, z, 0.012, 0.016, 0.3, 5); for (let k = 0; k < 4; k++) ball(MT.red, x + Math.cos(k * 1.7) * 0.18, 0.36 + k * 0.05, z + Math.sin(k * 1.7) * 0.18, 0.025, 2.1); }],
    ['ข้าวโพด', (x, z) => { const h = R.range(1.2, 1.6); B.cylinder(MT.potGreen, x, 0.14 + h / 2, z, 0.014, 0.024, h, 5); for (let k = 0; k < 5; k++) { const g = new THREE.PlaneGeometry(0.62, 0.075, 3, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) + 0.31; p.setXYZ(i, u, u * 0.55 - u * u * 1.5, p.getY(i)); } g.computeVertexNormals(); g.rotateY(k * 2.4 + x); B.geo(MT.potGreen, g, { lx: x, ly: 0.3 + k * h * 0.17, lz: z, cast: false }); } if (R() < 0.5) ball(MT.yellow, x + 0.05, 0.9, z, 0.045, 2.4); }],
    ['กะหล่ำ', (x, z) => { ball(MT.potGreen, x, 0.24, z, 0.15, 0.8); leaf(MT.weed, x, 0.13, z, 0.34, 2); }]
  ];
  for (let r = 0; r < 5; r++) for (const s of [-1, 1]) {
    const [name, plant] = KIND[(r + (s > 0 ? 2 : 0)) % 5], z = (r - 2) * 2.7, cx = s * 4.6, L = 7.4;
    const g = new THREE.CylinderGeometry(0.62, 0.86, 0.2, 4, 1); g.rotateY(Math.PI / 4); g.scale(L / 1.05, 1, 1.25); B.geo(MT.dumpEarth, g, { lx: cx, ly: 0.07, lz: z, cast: false }); B.collider(cx, 0.05, z, L, 0.24, 1.1, { tag: 'floor' });
    const tall = name === 'ข้าวโพด', n = tall ? 9 : 13;
    for (let i = 0; i < n; i++) for (const q of [-0.26, 0.26]) plant(cx - L / 2 + 0.35 + i * (L - 0.7) / (n - 1) + R.range(-0.05, 0.05), z + q + R.range(-0.04, 0.04));
    B.cylinder(MT.wood, cx - s * (L / 2 + 0.25), 0.3, z, 0.02, 0.02, 0.6, 5); B.plane(signMat(name, { bg: '#f4efdc', fg: '#1f5a34', w: 256, h: 112, border: '#1f5a34' }), cx - s * (L / 2 + 0.25), 0.56, z + 0.025, 0.44, 0.2);
  }
  { // a scarecrow in a straw hat
    const x = 0, z = -3.9; B.cylinder(MT.wood, x, 0.85, z, 0.025, 0.03, 1.7, 6); { const g = new THREE.CylinderGeometry(0.02, 0.02, 1.3, 6); g.rotateZ(Math.PI / 2); B.geo(MT.wood, g, { lx: x, ly: 1.25, lz: z }); }
    B.box(MT.red, x, 1.12, z, 0.44, 0.52, 0.16, { cast: true }); for (const s of [-1, 1]) B.box(MT.red, x + s * 0.4, 1.25, z, 0.4, 0.14, 0.12, { cast: true });
    ball(MT.carton, x, 1.56, z, 0.13); B.geo(MT.trashYellow, new THREE.ConeGeometry(0.3, 0.2, 14), { lx: x, ly: 1.72, lz: z, cast: true });
  }
  // the water: a blue tank on a stand, a hose, two watering cans
  B.box(MT.concrete, -8.4, 0.35, 8.1, 1.6, 0.7, 1.6, { collide: 'wall', cast: true }); B.cylinder(MT.bluePlain, -8.4, 1.55, 8.1, 0.68, 0.68, 1.7, 18, { collide: 'wall', cast: true }); B.cylinder(MT.blue, -8.4, 2.47, 8.1, 0.3, 0.62, 0.16, 16);
  B.geo(MT.greenDark, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-7.6, 0.5, 8.0], [-6.8, 0.04, 7.4], [-3, 0.04, 6.9], [-0.4, 0.04, 6.4], [0.1, 0.04, 3], [-0.2, 0.04, 0.5]].map((q) => new THREE.Vector3(...q))), 30, 0.017, 5), { cast: false });
  for (const [x, z] of [[-6.9, 8.4], [-6.4, 8.0]]) { B.cylinder(MT.trashGreen, x, 0.16, z, 0.12, 0.14, 0.3, 10, { cast: true }); const g = new THREE.CylinderGeometry(0.015, 0.025, 0.4, 6); g.rotateZ(-0.9); B.geo(MT.trashGreen, g, { lx: x + 0.24, ly: 0.24, lz: z }); }
  // ---- the shade house for seedlings, the mushroom house and the shed (all as in the picture)
  B.setFrame(22.2, 0, -126.6, 0); B.chunkOverride = 'farm';
  for (const x of [-3.6, 0, 3.6]) for (const z of [-2.4, 2.4]) B.cylinder(MT.steel, x, 1.2, z, 0.03, 0.03, 2.4, 7, { collide: 'wall' });
  { const g = gableRoofGeo(8, 5.6, 0.6, 2); B.geo(MT.tarpBlack, g, { lx: 0, ly: 2.4, lz: 0, cast: true }); }
  for (const z of [-1.3, 1.3]) { B.box(MT.wood, 0, 0.66, z, 6.4, 0.05, 1.0, { cast: true }); B.collider(0, 0.34, z, 6.4, 0.68, 1.0, { tag: 'furn' }); for (const x of [-2.9, 0, 2.9]) B.box(MT.woodDark, x, 0.32, z, 0.07, 0.64, 0.9); for (let i = 0; i < 9; i++) { B.box(MT.black, -2.8 + i * 0.7, 0.72, z, 0.6, 0.06, 0.84, { cast: false }); for (let k = 0; k < 6; k++) { const g = new THREE.ConeGeometry(0.05, 0.12, 5); B.geo(MT.potGreen, g, { lx: -3.0 + i * 0.7 + (k % 3) * 0.2, ly: 0.8, lz: z - 0.2 + (k > 2 ? 0.4 : 0), cast: false }); } } }
  const hut = (id, name, x, z, hw, hd, wall, roof, sub) => {
    B.setFrame(x, 0, z, 0); B.chunkOverride = 'farm'; const dr = B.fitGround(hw / 2, hd / 2), h = 2.5;
    B.box(MT.concreteDark, 0, 0.06 - dr / 2, 0, hw + 0.4, 0.12 + dr, hd + 0.4, { cast: false }); B.box(wall, 0, h / 2, 0, hw, h, hd, { collide: 'wall', cast: true });
    B.geo(roof, gableRoofGeo(hw + 1, hd + 1, 1.2, 1.4), { lx: 0, ly: h, lz: 0, cast: true });
    for (const s of [-1, 1]) { const g = new THREE.BufferGeometry(), u = s * hw / 2, m = hd / 2; g.setAttribute('position', new THREE.Float32BufferAttribute([u, 0, -m, u, 0, m, u, 1.05, 0, u, 0, m, u, 0, -m, u, 1.05, 0], 3)); g.computeVertexNormals(); B.geo(wall, g, { ly: h, cast: false }); }
    B.box(MT.woodDark, 0, 1.0, -hd / 2 - 0.02, 0.95, 1.95, 0.05, { cast: false }); B.box(MT.steel, 0.36, 1.0, -hd / 2 - 0.06, 0.05, 0.12, 0.03, { cast: false });
    B.plane(signMat(name, { bg: '#f4efdc', fg: '#1f5a34', w: 512, h: 160, sub, border: '#1f5a34' }), 0, 2.2, -hd / 2 - 0.04, 1.6, 0.46, { rot: Math.PI });
    world.buildings.push({ id, name, x, z, rot: 0, hx: hw / 2, hz: hd / 2, floors: 1, color: '#a79f8c', rooms: [] });
  };
  hut('farmmush', 'โรงเพาะเห็ด', 15, -108.6, 8.4, 7, MT.tarpBlack, MT.roofAsb, 'ปิดประตูเบา ๆ เห็ดหลับอยู่');
  hut('farmshed', 'โรงเก็บปุ๋ย', 28.6, -107.6, 8, 6, MT.grime, MT.roofRust, 'กุญแจอยู่ที่ครูการงาน');
  B.setFrame(0, 0, 0, 0); B.chunkOverride = null;
  const [bx0, bz0, bx1, bz1] = [BEDS.x - 9, BEDS.z - 6.6, BEDS.x + 9, BEDS.z + 6.6];
  world.map.polys.push({ pts: [[-36, -119], [-20, -131], [-14, -129], [-6, -121], [-4, -113], [-24, -115]], color: '#b59b74' });
  for (let r = 0; r < 5; r++) world.map.polys.push({ pts: [[bx0, bz0 + r * 2.7], [bx1, bz0 + r * 2.7], [bx1, bz0 + r * 2.7 + 1.5], [bx0, bz0 + r * 2.7 + 1.5]], color: '#5f8f3c' });
  world.map.labels.push({ x: 8.5, z: -137, text: 'แปลงเกษตร' }, { x: HALL.x, z: HALL.z, text: 'โรงเชื่อมเหล็ก' });
  world.spots.farm = { ...W, x: HALL.x, z: HALL.z + d / 2, y: TR.h(HALL.x, HALL.z + d / 2) + P, bz1 };
}
