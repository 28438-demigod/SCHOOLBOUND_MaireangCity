// Small places the player described from memory: the Buddha pavilion, the
// pétanque ground, the students' toilet beside the gym and the old toilet
// block that has been closed for years.
import * as THREE from 'three';
import { G } from '../core/game.js';
import { gableRoofGeo, hipRoofGeo } from './builder.js';
import { MT, signMat, bench } from './props.js';
import { rng } from '../core/util.js';

const seatAt = (B, lx, ly, lz, lh) => { const [x, y, z] = B.toWorld(lx, ly, lz); return { x, y, z, h: lh + B.frame.rot, taken: null }; };

// ศาลาพระ: four posts, a steep orange roof with gold gables, and a seated
// Buddha image on a tiered base. Open towards local +z.
export function shrineSala(B, spec) {
  B.setFrame(spec.x, 0, spec.z, spec.rot || 0);
  B.chunkOverride = 'b:' + spec.id;
  const w = spec.w ?? 4.4, d = spec.d ?? 3.2, y0 = 0.3;
  G.world.buildings.push({ id: spec.id, name: spec.name, x: spec.x, z: spec.z, rot: spec.rot || 0, hx: w / 2, hz: d / 2, floors: 1, color: '#d65a2a', rooms: [] });
  B.box(MT.white, 0, y0 / 2, 0, w + 0.4, y0, d + 0.4, { collide: true, tag: 'floor' });
  B.box(MT.white, 0, 0.075, d / 2 + 0.4, 2, 0.15, 0.4, { collide: true, tag: 'floor' });
  B.box(MT.floorTile, 0, y0 + 0.005, 0, w, 0.01, d);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    B.box(MT.white, sx * (w / 2 - 0.15), y0 + 1.4, sz * (d / 2 - 0.15), 0.22, 2.8, 0.22, { collide: 'wall', cast: true });
    B.box(MT.gold, sx * (w / 2 - 0.15), y0 + 0.12, sz * (d / 2 - 0.15), 0.28, 0.24, 0.28);
    B.box(MT.gold, sx * (w / 2 - 0.15), y0 + 2.7, sz * (d / 2 - 0.15), 0.28, 0.12, 0.28);
  }
  for (const sz of [-1, 1]) B.box(MT.red, 0, y0 + 2.85, sz * (d / 2 - 0.15), w, 0.16, 0.16);
  for (const sx of [-1, 1]) B.box(MT.red, sx * (w / 2 - 0.15), y0 + 2.85, 0, 0.16, 0.16, d);
  const ry = y0 + 2.9;
  B.geo(MT.roofOrange, gableRoofGeo(w + 1.2, d + 1.4, 2.3, 1.0), { lx: 0, ly: ry, lz: 0, cast: true });
  const slope = Math.atan2(2.3, (d + 1.4) / 2), len = Math.hypot(2.3, (d + 1.4) / 2);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) { // gold barge boards along the gable
      const g = new THREE.BoxGeometry(0.09, 0.14, len + 0.1); g.rotateX(sz * slope);
      B.geo(MT.gold, g, { lx: sx * (w / 2 + 0.6), ly: ry + 1.17, lz: sz * (d + 1.4) / 4 });
    }
    B.geo(MT.gold, new THREE.ConeGeometry(0.1, 0.75, 6), { lx: sx * (w / 2 + 0.6), ly: ry + 2.6, lz: 0 });
  }
  // back screen, tiered base and the image
  const bz = -d / 2 + 0.75;
  B.box(MT.red, 0, y0 + 1.25, -d / 2 + 0.16, w - 0.5, 2.5, 0.06, { collide: 'wall' });
  B.box(MT.white, 0, y0 + 0.35, bz, 2.4, 0.7, 1.0, { collide: 'wall', cast: true });
  B.box(MT.gold, 0, y0 + 0.72, bz, 2.46, 0.06, 1.06);
  B.box(MT.red, 0, y0 + 0.86, bz - 0.05, 1.3, 0.22, 0.76);
  B.box(MT.gold, 0, y0 + 0.99, bz - 0.05, 1.36, 0.05, 0.82);
  buddha(B, 0, y0 + 1.01, bz - 0.05);
  // flowers, candles and the incense bowl in front of it
  for (const s of [-1, 1]) {
    B.cylinder(MT.white, s * 0.95, y0 + 0.87, bz + 0.2, 0.07, 0.05, 0.24, 10);
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; B.geo(i % 2 ? MT.yellow : MT.white, new THREE.SphereGeometry(0.045, 8, 6), { lx: s * 0.95 + Math.cos(a) * 0.06, ly: y0 + 1.04 + (i % 2) * 0.04, lz: bz + 0.2 + Math.sin(a) * 0.06 }); }
    B.cylinder(MT.gold, s * 0.72, y0 + 0.83, bz + 0.36, 0.03, 0.05, 0.16, 8);
    B.cylinder(MT.yellow, s * 0.72, y0 + 0.98, bz + 0.36, 0.014, 0.014, 0.14, 6);
  }
  B.cylinder(MT.gold, 0, y0 + 0.81, bz + 0.38, 0.1, 0.07, 0.12, 12);
  for (const dx of [-0.03, 0, 0.03]) B.cylinder(MT.red, dx, y0 + 0.96, bz + 0.38, 0.004, 0.004, 0.2, 4);
  B.box(MT.roofRed, 0, y0 + 0.012, 0.55, 2.6, 0.012, 1.0); // mat to kneel on
  B.plane(signMat('ศาลาพระ', { bg: '#7a1f1f', fg: '#ffd21f', w: 384, h: 96, border: '#ffd21f' }), 0, y0 + 2.86, d / 2 - 0.05, 1.5, 0.34);
  const front = B.toWorld(0, y0, 0.55);
  G.world.spots[spec.id] = { front, h: (spec.rot || 0) + Math.PI };
  G.world.map.labels.push({ x: spec.x, z: spec.z, text: spec.name });
  B.chunkOverride = null;
}

function buddha(B, x, y, z) {
  const ball = (r, sx, sy, sz, dx, dy, dz) => { const g = new THREE.SphereGeometry(r, 16, 12); g.scale(sx, sy, sz); B.geo(MT.gold, g, { lx: x + dx, ly: y + dy, lz: z + dz, cast: true }); };
  B.cylinder(MT.gold, x, y + 0.05, z, 0.42, 0.36, 0.1, 18);
  B.cylinder(MT.gold, x, y + 0.13, z, 0.36, 0.42, 0.06, 18);
  ball(0.2, 2.0, 0.55, 1.25, 0, 0.25, 0.03);               // folded legs
  for (const s of [-1, 1]) ball(0.11, 1.25, 0.75, 1.0, s * 0.3, 0.24, 0.1);
  B.cylinder(MT.gold, x, y + 0.5, z - 0.03, 0.18, 0.15, 0.42, 14, { cast: true }); // torso
  ball(0.19, 1.15, 0.5, 0.8, 0, 0.69, -0.03);              // shoulders
  for (const s of [-1, 1]) {
    const arm = new THREE.CylinderGeometry(0.045, 0.05, 0.36, 8); arm.rotateZ(s * 0.22);
    B.geo(MT.gold, arm, { lx: x + s * 0.24, ly: y + 0.52, lz: z });
    const fore = new THREE.CylinderGeometry(0.035, 0.042, 0.3, 8); fore.rotateZ(Math.PI / 2 - s * 0.25); fore.rotateY(s * 0.75);
    B.geo(MT.gold, fore, { lx: x + s * 0.17, ly: y + 0.34, lz: z + 0.14 });
  }
  B.cylinder(MT.gold, x, y + 0.78, z - 0.03, 0.055, 0.07, 0.1, 10);
  ball(0.115, 0.92, 1.15, 0.98, 0, 0.92, -0.02);           // head
  for (const s of [-1, 1]) ball(0.03, 0.5, 1.7, 0.7, s * 0.11, 0.9, -0.03);
  ball(0.06, 1, 0.8, 1, 0, 1.06, -0.03);
  B.geo(MT.gold, new THREE.ConeGeometry(0.03, 0.17, 8), { lx: x, ly: y + 1.18, lz: z - 0.03 });
}

// ลานเปตอง: six courts of fine gravel between low timber boards, three either
// side of a narrow white roof with benches (it shows in the satellite image).
export function petanqueGround(B, spec) {
  const L = 12, W = 3, gap = 2.6, rot = spec.rot || 0;
  B.setFrame(spec.x, 0, spec.z, rot);
  B.chunkOverride = 'petanque';
  const R = rng(66), courts = [];
  const xs = [-2.5, -1.5, -0.5, 0.5, 1.5, 2.5].map((k) => k * W + Math.sign(k) * gap / 2);
  const board = (x, z, sx, sz) => B.box(MT.woodDark, x, 0.05, z, sx, 0.14, sz, { collide: true, tag: 'floor' });
  xs.forEach((x, i) => {
    B.plane(MT.gravel, x, 0.045, 0, W, L, { flat: true, uvRepeat: [W / 2.5, L / 2.5] });
    // each court has its own boards on the left and at both ends
    board(x - W / 2, 0, 0.08, L);
    if (i === 2 || i === 5) board(x + W / 2, 0, 0.08, L);
    for (const s of [-1, 1]) board(x, s * L / 2, W, 0.08);
    B.box(MT.metal, x - W / 2, 0.45, -L / 2, 0.05, 0.9, 0.05);
    B.plane(signMat(String(i + 1), { bg: '#1338a8', fg: '#ffd21f', w: 128, h: 128, border: '#ffd21f' }), x - W / 2, 0.95, -L / 2 + 0.03, 0.34, 0.34);
    // throwing circle, the wooden jack and a few steel balls round it
    const s = i % 2 ? 1 : -1, cz = s * (L / 2 - 1.6);
    const ring = new THREE.TorusGeometry(0.25, 0.012, 6, 28); ring.rotateX(Math.PI / 2);
    B.geo(MT.red, ring, { lx: x, ly: 0.06, lz: cz });
    const jx = x + R.range(-0.7, 0.7), jz = -s * R.range(1.2, 3.2);
    const ball = (m, r, bx, bz) => B.geo(m, new THREE.SphereGeometry(r, 12, 8), { lx: bx, ly: 0.045 + r, lz: bz });
    ball(MT.orange, 0.022, jx, jz);
    for (let k = 0; k < 5; k++) { const a = R() * 6.28, q = R.range(0.12, 0.95); ball(k % 2 ? MT.steel : MT.metal, 0.042, jx + Math.cos(a) * q * 0.8, jz + Math.sin(a) * q); }
    const [wx, , wz] = B.toWorld(x, 0, cz);
    courts.push({ x: wx, z: wz, h: rot + (s > 0 ? Math.PI : 0) });
  });
  // the roof strip and its benches
  // (bigger, and the benches longer and deeper: user)
  const rl = 14, ph = 2.6, rw = 2.05;
  for (const z of [-rl / 2 + 0.5, -1.72, 1.72, rl / 2 - 0.5]) B.box(MT.white, 0, ph / 2, z, 0.14, ph, 0.14, { collide: 'wall', cast: true });
  for (const s of [-1, 1]) { const g = new THREE.BoxGeometry(rw, 0.04, rl); g.rotateZ(-s * 0.16); B.geo(MT.roofWhite, g, { lx: s * (rw / 2 - 0.03), ly: ph + 0.06, lz: 0, cast: true }); }
  B.box(MT.white, 0, ph + 0.12, 0, 0.1, 0.1, rl - 0.4);
  for (const z of [-rl / 2 + 0.5, -1.72, 1.72, rl / 2 - 0.5]) B.box(MT.white, 0, ph - 0.06, z, rw * 1.7, 0.08, 0.1);
  for (const z of [-4.7, 0, 4.7]) {
    B.box(MT.wood, 0, 0.45, z, 0.62, 0.07, 3.1, { cast: true });
    for (const t of [-1.25, 0, 1.25]) B.box(MT.metal, 0, 0.22, z + t, 0.52, 0.44, 0.07);
    B.collider(0, 0.24, z, 0.64, 0.48, 3.1, { tag: 'furn' });
  }
  // name board facing the way in from the plaza
  B.box(MT.metal, 9.2, 0.9, -L / 2 - 0.75, 0.07, 1.8, 0.07, { collide: 'wall' });
  B.box(MT.metal, 6.4, 0.9, -L / 2 - 0.75, 0.07, 1.8, 0.07, { collide: 'wall' });
  for (const s of [-1, 1]) B.plane(signMat('ลานเปตอง', { bg: '#1338a8', fg: '#ffd21f', w: 512, h: 128, border: '#ffd21f' }), 7.8, 1.55, -L / 2 - 0.75 + s * 0.045, 2.8, 0.7, { rot: s > 0 ? 0 : Math.PI });
  const hw = 3 * W + gap / 2, corner = (sx, sz) => { const [x, , z] = B.toWorld(sx * (hw + 0.6), 0, sz * (L / 2 + 0.6)); return [x, z]; };
  const poly = [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)];
  G.world.map.polys.push({ pts: poly, color: '#d8c49a' });
  for (const x of [-hw, -2 * W - gap / 2, -W - gap / 2, -gap / 2, gap / 2, W + gap / 2, 2 * W + gap / 2, hw]) { const a = B.toWorld(x, 0, -L / 2), b = B.toWorld(x, 0, L / 2); G.world.map.lines.push({ pts: [[a[0], a[2]], [b[0], b[2]]], width: 0.35, color: '#8a6a3c' }); }
  G.world.map.labels.push({ x: spec.x, z: spec.z, text: 'ลานเปตอง' });
  G.world.spots.petanque = { courts, poly };
  B.chunkOverride = null;
}

// squat pan with a step, a bucket and a dipper
function squat(B, x, y, z) {
  B.box(MT.white, x, y + 0.09, z, 0.62, 0.18, 0.72, { collide: true, tag: 'floor' });
  B.box(MT.darkGray, x, y + 0.185, z, 0.17, 0.01, 0.42);
  B.cylinder(MT.blue, x + 0.4, y + 0.16, z - 0.45, 0.14, 0.11, 0.32, 10);
}

// ห้องน้ำข้างโรงยิม: open, used and dirty. Doors face local +z; behind it the
// students sit and eat บ๊วยจอมพลัง (user).
export function dirtyToilet(B, spec) {
  const w = spec.w ?? 14, d = spec.d ?? 5.4, n = 10, h = 2.7, P = 0.15;
  B.setFrame(spec.x, 0, spec.z, spec.rot || 0);
  B.chunkOverride = 'b:' + spec.id;
  const R = rng(17), world = G.world;
  world.buildings.push({ id: spec.id, name: spec.name, x: spec.x, z: spec.z, rot: spec.rot || 0, hx: w / 2, hz: d / 2, floors: 1, color: '#a9b0a4', rooms: [] });
  B.box(MT.concreteDark, 0, P / 2, 0.9, w + 0.4, P, d + 2.2, { collide: true, tag: 'floor' });
  const zb = -d / 2, zf = d / 2 - 1.6, sw = w / n; // stalls from zb to zf, a covered walk in front
  B.box(MT.grime, 0, P + h / 2, zb + 0.07, w, h, 0.14, { collide: 'wall', cast: true });
  for (let i = 0; i <= n; i++) B.box(MT.grime, -w / 2 + i * sw, P + h / 2, (zb + zf) / 2, 0.12, h, zf - zb, { collide: 'wall', cast: i === 0 || i === n });
  for (let i = 0; i < n; i++) {
    const cx = -w / 2 + (i + 0.5) * sw, dw = 0.78, side = (sw - dw) / 2;
    for (const s of [-1, 1]) B.box(MT.grime, cx + s * (dw + side) / 2, P + h / 2, zf, side, h, 0.12, { collide: 'wall' });
    B.box(MT.grime, cx, P + 2.0 + (h - 2.0) / 2, zf, dw, h - 2.0, 0.12);
    squat(B, cx, P, zb + 0.75);
    // some doors are shut, some hang open, one is gone
    const open = [1.9, 0, 0.35, null, 0, 1.25, 0, null, 0.2, 1.6][i];
    if (open != null) {
      const g = new THREE.BoxGeometry(dw - 0.04, 1.75, 0.035); g.translate((dw - 0.04) / 2, 0, 0); g.rotateY(-open);
      B.geo(MT.doorOld, g, { lx: cx - dw / 2, ly: P + 1.0, lz: zf + 0.03, cast: true });
      if (open < 0.6) B.collider(cx, P + 1, zf + 0.03, dw, 2, 0.1, { walkable: false });
    }
  }
  // roof: old asbestos sheets, lower at the back
  const g = new THREE.BoxGeometry(w + 0.7, 0.05, d + 1.0), up = g.attributes.uv; g.rotateX(-0.09);
  for (let i = 0; i < up.count; i++) up.setXY(i, up.getX(i) * w / 1.4, up.getY(i) * d / 1.4);
  B.geo(MT.roofAsb, g, { lx: 0, ly: P + h + 0.24, lz: 0.1, cast: true });
  for (let i = 0; i <= 4; i++) B.box(MT.metal, (i / 4 - 0.5) * (w - 0.2), P + 1.3, d / 2 + 0.1, 0.07, 2.6, 0.07, { collide: 'wall' });
  // a tiled water trough with one dripping tap at the end of the walk
  B.box(MT.grime, w / 2 - 0.45, P + 0.4, zf + 0.85, 0.7, 0.8, 1.3, { collide: true });
  B.box(MT.puddle, w / 2 - 0.45, P + 0.805, zf + 0.85, 0.54, 0.01, 1.14);
  B.box(MT.steel, w / 2 - 0.12, P + 1.05, zf + 0.85, 0.16, 0.04, 0.04);
  // wet floor, leaves and rubbish
  for (const [x, z, r] of [[-2.6, zf + 0.7, 0.55], [0.4, zf + 1.0, 0.75], [2.2, zf + 0.5, 0.45], [-1.0, d / 2 + 0.9, 0.6], [-5.4, zf + 0.9, 0.7], [4.6, zf + 0.8, 0.65]]) { const p = new THREE.CircleGeometry(r, 18); p.scale(1, 0.6, 1); p.rotateX(-Math.PI / 2); B.geo(MT.puddle, p, { lx: x, ly: P + 0.008, lz: z }); }
  const bits = [MT.white, MT.red, MT.yellow, MT.blue];
  for (let i = 0; i < 34; i++) B.box(bits[i % 4], R.range(-w / 2, w / 2), P + 0.015, R.range(zf + 0.2, d / 2 + 1.8), R.range(0.05, 0.12), 0.02, R.range(0.05, 0.1), { rot: R() * 3 });
  B.cylinder(MT.trashGreen, -w / 2 - 0.55, 0.42, d / 2 + 1.0, 0.28, 0.24, 0.84, 12, { collide: true });
  for (let i = 0; i < 7; i++) B.box(bits[(i * 3) % 4], -w / 2 - 0.55 + R.range(-0.6, 0.5), i < 3 ? 0.87 : 0.03, d / 2 + 1.0 + R.range(-0.3, 0.7), 0.1, 0.05, 0.08, { rot: R() * 3 });
  B.plane(signMat('ห้องน้ำ', { bg: '#c9c6b4', fg: '#4a4a3c', w: 256, h: 96, border: '#8a8672' }), 0, P + 2.3, zf + 0.075, 0.95, 0.35);
  // the back wall: vents, stains and weeds, and the students' place
  for (let x = -w / 2 + 0.7; x < w / 2; x += 1.4) B.plane(MT.darkHole, x, P + h - 0.5, zb - 0.012, 0.6, 0.3, { rot: Math.PI });
  for (const x of [-5.2, 5.6]) B.plane(MT.creeper, x, P + 1.3, zb - 0.02, 2.4, 2.4, { rot: Math.PI });
  for (let k = 0; k < 26; k++) { const g = new THREE.PlaneGeometry(0.8, 0.6).translate(0, 0.3, 0).rotateY(R() * 3); B.geo(MT.weed, g, k < 16 ? { lx: (k % 2 ? 1 : -1) * (w / 2 + R.range(0.3, 0.7)), ly: 0, lz: R.range(-d / 2, d / 2) } : { lx: (k % 2 ? 1 : -1) * R.range(5.2, w / 2), ly: 0, lz: -d / 2 - R.range(0.3, 0.6) }); }
  hideout(B, spec, w, d, R);
  world.map.labels.push({ x: spec.x, z: spec.z, text: 'ห้องน้ำข้างโรงยิม' });
  B.chunkOverride = null;
}

// ห้องน้ำร้าง: the long block behind อาคารศรีธรรมโศก, shut for years. Nothing
// opens: boarded doors, tin sheets, stains, weeds. Doors face local -z.
export function oldToilet(B, spec) {
  const { w, d } = spec, h = 2.9, P = 0.25, walk = 1.7;
  B.setFrame(spec.x, 0, spec.z, spec.rot || 0);
  B.chunkOverride = 'b:' + spec.id;
  const R = rng(31), world = G.world;
  world.buildings.push({ id: spec.id, name: spec.name, x: spec.x, z: spec.z, rot: spec.rot || 0, hx: w / 2, hz: d / 2, floors: 1, color: '#8d8f86', rooms: [] });
  const zf = -d / 2 + walk, zb = d / 2 - 0.3;
  B.box(MT.concreteDark, 0, P / 2, 0, w + 0.4, P, d + 0.2, { collide: true, tag: 'floor' });
  B.box(MT.grime, 0, P + h / 2, (zf + zb) / 2, w, h, zb - zf, { collide: 'wall', cast: true, uv: [4, 3.2] });
  for (let i = 0; i <= 8; i++) B.box(MT.grime, -w / 2 + 0.15 + i * (w - 0.3) / 8, P + h / 2, -d / 2 + 0.15, 0.24, h, 0.24, { collide: 'wall', cast: true });
  B.box(MT.grime, 0, P + h - 0.12, -d / 2 + 0.15, w, 0.24, 0.2);
  // broken vent openings along the top, both sides
  for (let x = -w / 2 + 1.2; x < w / 2 - 0.8; x += 1.55) for (const [z, r] of [[zf - 0.012, Math.PI], [zb + 0.012, 0]]) B.plane(MT.darkHole, x, P + h - 0.55, z, 0.95, 0.34, { rot: r });
  // doors: shut, or gone and covered with planks and tin
  const plank = (x, y, len, a) => { const g = new THREE.BoxGeometry(len, 0.13, 0.03); g.rotateZ(a); B.geo(MT.wood, g, { lx: x, ly: y, lz: zf - 0.07 }); };
  let i = 0;
  for (let x = -w / 2 + 1.5; x < w / 2 - 1; x += 1.55, i++) {
    if (Math.abs(x) < 1.6) continue; // the way in, in the middle
    if (i % 4 === 2) {
      B.plane(MT.darkHole, x, P + 1.0, zf - 0.012, 0.8, 2.0, { rot: Math.PI });
      plank(x, P + 0.7, 1.15, 0.12); plank(x, P + 1.25, 1.2, -0.16); plank(x, P + 1.7, 1.1, 0.05);
    } else {
      B.box(MT.doorOld, x, P + 0.98, zf - 0.02, 0.8, 1.95, 0.04, { rot: i % 5 === 1 ? 0.03 : 0 });
      if (i % 3 === 0) { plank(x, P + 1.1, 1.25, 0.62); plank(x, P + 1.1, 1.25, -0.62); }
    }
  }
  // the main way in, closed with rusty tin sheets and a chain
  B.box(MT.roofRust, 0, P + 1.05, zf - 0.05, 2.5, 2.1, 0.05);
  plank(0, P + 0.5, 2.7, 0.03); plank(0, P + 1.6, 2.7, -0.04);
  B.plane(signMat('ปิดใช้งาน', { bg: '#c9c2a8', fg: '#a8201a', w: 512, h: 200, sub: 'ห้องน้ำชำรุด ห้ามเข้า', border: '#a8201a' }), 0, P + 1.12, zf - 0.11, 1.5, 0.6, { rot: Math.PI });
  for (const s of [-1, 1]) B.plane(signMat(s < 0 ? 'ชาย' : 'หญิง', { bg: '#8f8c7c', fg: '#4f4c40', w: 192, h: 96, border: '#6f6c5e' }), s * 4.2, P + 2.12, zf - 0.03, 0.6, 0.3, { rot: Math.PI });
  // roof: dark old sheets, two of them slipped
  B.geo(MT.roofRust, gableRoofGeo(w + 1.0, d + 1.2, 1.6, 1.5), { lx: 0, ly: P + h, lz: 0, cast: true });
  for (const [x, a] of [[-w / 2 + 5, 0.09], [w / 2 - 8, -0.07]]) { const g = new THREE.BoxGeometry(0.9, 0.03, 2.4); g.rotateX(-Math.atan2(1.6, d / 2 + 0.6)); g.rotateY(a); B.geo(MT.roofAsb, g, { lx: x, ly: P + h + 0.52, lz: -d / 4 - 0.7 }); }
  // what is left lying on the walk and round the walls
  for (let k = 0; k < 10; k++) { const g = new THREE.BoxGeometry(R.range(0.5, 1.5), 0.05, 0.14); g.rotateY(R() * 3); B.geo(MT.wood, g, { lx: R.range(-w / 2 + 1, w / 2 - 1), ly: P + 0.03 + (k % 3) * 0.03, lz: -d / 2 + R.range(0.5, 1.3) }); }
  for (const x of [-9.5, 6.4]) { B.cylinder(MT.white, x, P + 0.2, -d / 2 + 1.0, 0.2, 0.13, 0.4, 12); B.box(MT.white, x, P + 0.34, -d / 2 + 1.3, 0.4, 0.62, 0.17); }
  for (let k = 0; k < 14; k++) B.box(MT.concreteDark, R.range(-w / 2, w / 2), 0.08, (k % 2 ? 1 : -1) * (d / 2 + R.range(0.3, 0.9)), R.range(0.15, 0.4), 0.16, R.range(0.12, 0.3), { rot: R() * 3 });
  // weeds and creepers up the walls
  const tuft = (x, y, z, s) => { for (const a of [0, 1.05, 2.1]) { const g = new THREE.PlaneGeometry(0.9 * s, 0.7 * s); g.translate(0, 0.35 * s, 0); g.rotateY(a + x); B.geo(MT.weed, g, { lx: x, ly: y, lz: z }); } };
  for (let k = 0; k < 46; k++) tuft(R.range(-w / 2, w / 2), 0, (k % 3 ? 1 : -1) * (d / 2 + R.range(0.2, 0.8)), R.range(0.6, 1.5));
  for (let k = 0; k < 12; k++) tuft((k % 2 ? 1 : -1) * (w / 2 + R.range(0.3, 0.9)), 0, R.range(-d / 2, d / 2), R.range(0.7, 1.4));
  for (let k = 0; k < 7; k++) tuft(R.range(-w / 2 + 1, w / 2 - 1), P, -d / 2 + R.range(0.2, 0.5), R.range(0.4, 0.7));
  for (const [x, z, r] of [[-w / 2 + 2.6, zf - 0.02, Math.PI], [w / 2 - 4.5, zf - 0.02, Math.PI], [-6, zb + 0.02, 0], [7, zb + 0.02, 0]]) B.plane(MT.creeper, x, P + 1.45, z, 2.6, 2.9, { rot: r });
  for (const s of [-1, 1]) B.plane(MT.creeper, s * (w / 2 + 0.02), P + 1.45, 1.4, 3.2, 2.9, { rot: s * Math.PI / 2 });
  world.map.labels.push({ x: spec.x, z: spec.z, text: 'ห้องน้ำร้าง' });
  B.chunkOverride = null;
}

// The rubbish heap: everything the school throws away lies here and rots (user). It faces
// local +z, towards the alley. The flies and the smell are in entities/skits.js.
export function rubbishHeap(B, spec) {
  B.setFrame(spec.x, 0, spec.z, spec.rot || 0);
  B.chunkOverride = 'dump';
  const R = rng(909), turn = (g, m, x, y, z, o = {}) => { if (o.tilt) g.rotateX(o.tilt); if (o.roll) g.rotateZ(o.roll); B.geo(m, g, { lx: x, ly: y, lz: z, rot: o.rot ?? R() * 6.28, cast: o.cast !== false }); };
  // how high the heap is at (x, z): three humps run together
  const humps = [[0, -0.5, 2.9, 2.3, 1.5], [-1.9, 0.5, 2.0, 1.7, 0.85], [2.0, 0.35, 1.9, 1.7, 0.95]];
  const lie = (x, z) => { let h = 0; for (const [cx, cz, rx, rz, t] of humps) { const q = ((x - cx) / rx) ** 2 + ((z - cz) / rz) ** 2; if (q < 1) h = Math.max(h, t * (1 - q) ** 0.75); } return h; };
  { // the heap itself, uneven
    const nx = 44, nz = 34, w = 9.6, d = 6.6, g = new THREE.PlaneGeometry(w, d, nx, nz); g.rotateX(-Math.PI / 2);
    const p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), h = lie(x, z); p.setY(i, h > 0.02 ? h + (Math.sin(x * 7.3 + z * 3.1) + Math.sin(z * 8.7 - x * 2.3)) * 0.045 : -0.06); uv.setXY(i, x / 1.6, z / 1.6); }
    const at = g.index.array, keep = []; for (let i = 0; i < at.length; i += 3) if ([0, 1, 2].some((k) => p.getY(at[i + k]) > 0)) keep.push(at[i], at[i + 1], at[i + 2]);
    g.setIndex(keep); g.computeVertexNormals(); B.geo(MT.trashHeap, g, { lx: 0, ly: 0.01, lz: 0, cast: true });
  }
  // black earth round it, and what runs out of it
  for (const [x, z, r, k] of [[0, 0.2, 4.6, 0.72], [-2.6, 1.7, 1.7, 0.8], [2.7, 1.6, 1.9, 0.7]]) { const g = new THREE.CircleGeometry(r, 26); g.scale(1, k, 1); g.rotateX(-Math.PI / 2); B.geo(MT.dumpEarth, g, { lx: x, ly: 0.012 + r * 0.002, lz: z, cast: false }); }
  for (const [x, z, r, k] of [[-1.5, 2.75, 0.62, 0.5], [1.4, 2.95, 0.85, 0.42], [3.5, 2.0, 0.5, 0.6]]) { const g = new THREE.CircleGeometry(r, 18); g.scale(1, k, 1); g.rotateX(-Math.PI / 2); B.geo(MT.puddle, g, { lx: x, ly: 0.03, lz: z, cast: false }); }
  // bin bags with their ears tied, thrown on and round it
  const bag = (m, x, z, r, sink = 0.35) => {
    const g = new THREE.SphereGeometry(r, 11, 8), p = g.attributes.position, a = R() * 9, b = R.range(0.62, 0.86);
    for (let i = 0; i < p.count; i++) { const u = p.getX(i) / r, v = p.getY(i) / r, w = p.getZ(i) / r, k = 1 + 0.09 * Math.sin(u * 5 + a) * Math.sin(w * 6 - a) + 0.05 * Math.sin(v * 9 + u * 7 + a); p.setXYZ(i, u * r * k, v * r * k * b, w * r * k); }
    g.computeVertexNormals(); const y = lie(x, z) + r * b * (1 - sink); turn(g, m, x, y, z);
    for (const s of [-1, 1]) { const e = new THREE.ConeGeometry(r * 0.17, r * 0.46, 5); e.translate(0, r * 0.23, 0); e.rotateZ(s * 0.65); B.geo(m, e, { lx: x, ly: y + r * b * 0.92, lz: z, rot: a, cast: false }); }
  };
  const bags = [MT.bagBlack, MT.bagBlack, MT.bagBlack, MT.bagWhite, MT.bagBlack, MT.bagBlue, MT.bagBlack, MT.bagWhite, MT.bagGreen, MT.bagBlack, MT.bagPink];
  for (let i = 0; i < 46; i++) { const a = R() * 6.28, q = Math.sqrt(R()) * 1.02, x = Math.cos(a) * q * 3.7, z = -0.1 + Math.sin(a) * q * 2.35; bag(bags[i % bags.length], x, z, R.range(0.2, 0.42)); }
  // boxes gone soft, foam trays, bottles, cans, peel, paper
  for (let i = 0; i < 9; i++) { const x = R.range(-3.3, 3.3), z = R.range(-1.6, 2.0), s = R.range(0.3, 0.55); turn(new THREE.BoxGeometry(s, s * 0.7, s * 0.85), MT.carton, x, lie(x, z) + s * 0.22, z, { tilt: R.range(-0.5, 0.5), roll: R.range(-0.5, 0.5) }); }
  for (let i = 0; i < 26; i++) { const x = R.range(-3.9, 3.9), z = R.range(-1.9, 2.7); turn(new THREE.BoxGeometry(0.2, 0.05, 0.15), MT.white, x, lie(x, z) + 0.05, z, { tilt: R.range(-0.4, 0.4), roll: R.range(-0.4, 0.4), cast: false }); }
  for (let i = 0; i < 42; i++) { const x = R.range(-4.3, 4.3), z = R.range(-2.1, 3.1), can = i % 4 === 0; const g = new THREE.CylinderGeometry(can ? 0.033 : 0.04, can ? 0.033 : 0.045, can ? 0.12 : 0.24, 7); g.rotateZ(Math.PI / 2 + R.range(-0.4, 0.4)); turn(g, can ? [MT.red, MT.steel, MT.greenDark][i % 3] : MT.bottle, x, lie(x, z) + 0.05, z, { cast: false }); }
  for (let i = 0; i < 30; i++) { const x = R.range(-3.6, 3.6), z = R.range(-1.8, 2.4), g = new THREE.SphereGeometry(R.range(0.05, 0.12), 7, 4, 0, 6.28, 0, 1.6); turn(g, [MT.rind, MT.yellow, MT.rot, MT.orange][i % 4], x, lie(x, z) + 0.03, z, { tilt: R.range(0, 3), cast: false }); }
  for (let i = 0; i < 30; i++) { const x = R.range(-4.6, 4.6), z = R.range(-2.2, 3.4), g = new THREE.PlaneGeometry(0.21, 0.29); g.rotateX(-Math.PI / 2 + R.range(-0.3, 0.3)); turn(g, MT.paper, x, lie(x, z) + 0.06, z, { cast: false }); }
  // a tyre, a chair with three legs, a table top, a burst drum and a bin nobody can empty any more
  { const g = new THREE.TorusGeometry(0.27, 0.1, 8, 18); g.rotateX(1.1); turn(g, MT.black, -3.5, 0.3, 1.6, { rot: 0.6 }); }
  { const f = [2.95, lie(2.95, 1.5) + 0.42, 1.5]; turn(new THREE.BoxGeometry(0.42, 0.04, 0.4), MT.wood, f[0], f[1], f[2], { roll: 0.7, rot: 0.4 }); turn(new THREE.BoxGeometry(0.42, 0.42, 0.03), MT.wood, f[0] + 0.12, f[1] + 0.22, f[2] - 0.24, { roll: 0.7, rot: 0.4 }); for (const s of [-1, 1]) turn(new THREE.CylinderGeometry(0.014, 0.014, 0.5, 5), MT.metal, f[0] + s * 0.17, f[1] - 0.08, f[2] + 0.1, { roll: 0.5 * s, rot: 0.4 }); }
  turn(new THREE.BoxGeometry(1.3, 0.04, 0.7), MT.woodDark, -0.9, 1.22, -1.4, { tilt: 0.75, rot: 0.2 });
  { const g = new THREE.CylinderGeometry(0.29, 0.29, 0.86, 16); g.rotateZ(Math.PI / 2 - 0.12); turn(g, MT.roofRust, -4.3, 0.31, -0.2, { rot: 1.1 }); }
  B.cylinder(MT.trashGreen, 4.55, 0.45, 1.5, 0.3, 0.25, 0.9, 12, { collide: true, cast: true });
  bag(MT.bagBlack, 4.5, 1.45, 0.3, -2.4); bag(MT.bagWhite, 4.95, 2.0, 0.26); bag(MT.bagBlack, 4.2, 2.15, 0.33);
  // what it is, on a board that leans
  for (const s of [-1, 1]) turn(new THREE.CylinderGeometry(0.03, 0.03, 1.5, 7), MT.metal, -3.9 + s * 0.52, 0.72, 2.55, { rot: 0, roll: 0.06 });
  { const sg = signMat('จุดทิ้งขยะ', { bg: '#e9e3c8', fg: '#1f5a34', w: 512, h: 224, sub: 'ขยะทั้งโรงเรียนอยู่ตรงนี้', border: '#1f5a34' }); for (const s of [0, 1]) { const g = new THREE.PlaneGeometry(1.25, 0.55); g.rotateZ(s ? -0.06 : 0.06); B.geo(sg, g, { lx: -3.93, ly: 1.24, lz: 2.55 + (s ? -0.035 : 0.035), rot: s * Math.PI, cast: false }); } B.collider(-3.9, 0.75, 2.55, 1.2, 1.5, 0.1, { walkable: false }); }
  for (let k = 0; k < 22; k++) { const g = new THREE.PlaneGeometry(0.8, 0.6).translate(0, 0.3, 0).rotateY(R() * 3), a = -0.35 - R() * 2.5; B.geo(MT.weed, g, { lx: Math.cos(a) * R.range(4.2, 5.2), ly: 0, lz: Math.sin(a) * R.range(2.7, 3.3), cast: false }); }
  // one can climb on it, if one must
  for (const [x, z, sx, h, sz, r] of [[0, -0.4, 5.6, 0.45, 3.0, 0], [0, -0.5, 3.6, 0.95, 2.2, 0], [0, -0.5, 2.0, 1.35, 1.3, 0], [-2.1, 0.5, 2.4, 0.5, 2.0, 0.3], [2.2, 0.4, 2.3, 0.55, 2.0, -0.3]]) B.collider(x, h / 2, z, sx, h, sz, { rot: r, tag: 'floor' });
  const c = (u, v) => { const [x, , z] = B.toWorld(u, 0, v); return [x, z]; }, poly = [c(-5.2, -3), c(5.2, -3), c(5.4, 3.4), c(-5.2, 3.4)];
  const top = B.toWorld(0, 0, -0.2);
  G.world.map.polys.push({ pts: [c(-4.6, -1.6), c(-2.2, -3), c(2.2, -3), c(4.6, -1.4), c(4.4, 2), c(1.6, 3.2), c(-2.4, 3.1), c(-4.5, 1.8)], color: '#6b5a3c' });
  G.world.map.labels.push({ x: spec.x, z: spec.z, text: 'กองขยะ' });
  G.world.spots.dump = { x: top[0], y: top[1], z: top[2], at: c(0.4, 4.3), front: c(0.4, 3.0), poly, h: (spec.rot || 0) + Math.PI };
  B.chunkOverride = null;
}

// The place behind the toilet beside the gym where students hide all day to eat
// บ๊วยจอมพลัง (user): planks on concrete blocks in two rows facing each other,
// trodden earth, wrappers. The first row stands along the back wall (local -z).
function hideout(B, spec, w, d, R) {
  const world = G.world, z1 = -d / 2 - 1.15, z2 = -d / 2 - 4.0, zm = (z1 + z2) / 2;
  const corner = (x, z) => { const [a, , b] = B.toWorld(x, 0, z); return [a, b]; };
  const ground = new THREE.CircleGeometry(1, 28); ground.scale(6.6, 2.7, 1); ground.rotateX(-Math.PI / 2);
  B.geo(MT.gravel, ground, { lx: 0, ly: 0.03, lz: zm, cast: false });
  const rec = {
    id: 'backwc', name: 'หลังห้องน้ำข้างโรงยิม', label: 'หลังห้องน้ำข้างโรงยิม', type: 'yard', building: spec.id, buildingName: spec.name, floor: 0, seats: [], teacher: null, nodes: {},
    bounds: { x: 0, z: 0, hx: 6, hz: 2.4, rot: spec.rot || 0, y0: B.frameGround(), y1: B.frameGround() + 2.4 }
  };
  for (const [z, face] of [[z1, Math.PI], [z2, 0]]) for (const x of [-2.7, 2.7]) {
    for (const s of [-1.6, 0, 1.6]) B.box(MT.concrete, x + s, 0.2, z, 0.34, 0.4, 0.3, { rot: s * 0.1 });
    B.box(MT.wood, x, 0.425, z, 4.2, 0.05, 0.34, { rot: R.range(-0.02, 0.02), cast: true });
    B.collider(x, 0.225, z, 4.2, 0.45, 0.36, { tag: 'furn' });
    for (const s of [-1.45, 0, 1.45]) rec.seats.push(seatAt(B, x + s, 0, z + (face ? -0.02 : 0.02), face));
  }
  // packets on the planks and on the ground, a crate for a table
  for (let i = 0; i < 12; i++) B.box(i % 4 ? MT.plumPack : MT.yellow, R.range(-4.4, 4.4), 0.46, (i % 2 ? z1 : z2) + R.range(-0.1, 0.1), 0.09, 0.018, 0.13, { rot: R() * 3 });
  for (let i = 0; i < 18; i++) B.box(i % 5 ? MT.plumPack : MT.white, R.range(-4.6, 4.6), 0.045, R.range(z2 + 0.35, z1 - 0.35), 0.09, 0.02, 0.13, { rot: R() * 3 });
  // (the crate stands between the planks, out of the way of anyone walking in)
  B.box(MT.wood, 0, 0.2, z1, 0.6, 0.4, 0.45, { rot: 0.3, collide: true, tag: 'furn', cast: true });
  for (let i = 0; i < 3; i++) B.box(MT.plumPack, -0.15 + i * 0.15, 0.42, z1 + (i - 1) * 0.08, 0.09, 0.03, 0.13, { rot: i });
  // เอเย่นต์นะโม's little stall in the gap of the outer row, facing the wall (user)
  const zt = z2 + 0.1;
  B.box(MT.wood, 0, 0.7, zt, 1.04, 0.04, 0.5, { cast: true });
  for (const s of [-1, 1]) B.box(MT.woodDark, s * 0.36, 0.34, zt, 0.26, 0.68, 0.42, { cast: true });
  B.collider(0, 0.36, zt, 1.04, 0.72, 0.5, { tag: 'furn' });
  for (let i = 0; i < 12; i++) B.box(MT.plumPack, -0.42 + (i % 4) * 0.12, 0.735 + Math.floor(i / 8) * 0.03, zt + (Math.floor(i / 4) % 2 ? -0.09 : 0.1), 0.1, 0.028, 0.15, { rot: (i % 3 - 1) * 0.12 });
  for (const [x, z] of [[0.2, 0.06], [0.38, -0.08]]) { B.cylinder(MT.plumPack, x, 0.8, zt + z, 0.062, 0.062, 0.15, 12); B.cylinder(MT.yellow, x, 0.89, zt + z, 0.07, 0.07, 0.03, 12); }
  B.plane(signMat('เอเย่นต์นะโม', { bg: '#8e1f4f', fg: '#ffe9a8', w: 384, h: 96 }), 0, 0.56, zt + 0.262, 0.84, 0.21);
  B.plane(signMat('บ๊วยจอมพลัง ซองละ 5 บาท', { bg: '#f6e27a', fg: '#8e1f4f', w: 512, h: 128 }), 0, 0.31, zt + 0.262, 0.9, 0.225);
  // the best customer's jars on the plank next to it, and what is left of the day's packets
  for (const x of [-0.84, -0.69]) { B.cylinder(MT.plumPack, x, 0.525, z2 + 0.02, 0.062, 0.062, 0.15, 12); B.cylinder(MT.yellow, x, 0.615, z2 + 0.02, 0.07, 0.07, 0.03, 12); }
  for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 0.05 + 0.085 * Math.sqrt(i); B.box(i % 5 ? MT.plumPack : MT.white, -1.62 + Math.cos(a) * r, 0.045 + (i < 6 ? 0.025 : 0), z2 + 0.5 + Math.sin(a) * r * 0.7, 0.09, 0.02, 0.13, { rot: a * 1.7 }); }
  [rec.bounds.x, , rec.bounds.z] = B.toWorld(0, 0, zm);
  rec.center = B.toWorld(0, 0, zm);
  const nav = world.nav, [nx, , nz] = B.toWorld(1.2, 0, zm), c = nav.add(nx, 0, nz, 'room:backwc', 'path');
  rec.nodes = { corr: c, door: c, center: c };
  // behind the stall, and round the outer row to it from either end
  const at = (x, z) => { const [a, , b] = B.toWorld(x, 0, z); return nav.add(a, 0, b, null, 'path'); };
  rec.stand = Object.assign(seatAt(B, 0, 0, z2 - 0.55, 0), { node: at(0, z2 - 0.9), round: [at(5.7, z2 - 0.9), at(-5.7, z2 - 0.9)] });
  for (const i of rec.stand.round) nav.link(i, rec.stand.node);
  world.rooms.set(rec.id, rec);
  world.spots.backwc = { poly: [corner(-w / 2 - 3, d / 2 + 3), corner(w / 2 + 3, d / 2 + 3), corner(w / 2 + 3, -d / 2 - 5.4), corner(-w / 2 - 3, -d / 2 - 5.4)] };
}

// Five old pavilions in a row along the walk south of the futsal court (user):
// bare concrete floor, thin posts, rusty roofs, plank benches on three sides.
// The open side faces the walk (-z).
export function oldSalas(B, spec) {
  const w = 2.7, d = 2.6, y0 = 0.16, eave = 2.25, n = 5, gap = 3.8, world = G.world;
  const rec = {
    id: 'salas', name: 'ศาลาเก่าข้างสนามบอล', label: 'ศาลาเก่าข้างสนามบอล', type: 'yard', building: 'salas', buildingName: 'ศาลาเก่าข้างสนามบอล', floor: 0, seats: [], teacher: null, nodes: {},
    bounds: { x: spec.x, z: spec.z, hx: gap * 2 + w / 2 + 0.3, hz: d / 2 + 0.3, rot: 0, y0: 0, y1: 0 }
  };
  B.chunkOverride = 'b:salas';
  for (let i = 0; i < n; i++) {
    const x = spec.x + (i - 2) * gap, R = rng(60 + i);
    B.setFrame(x, 0, spec.z, 0);
    world.buildings.push({ id: 'salas' + i, name: 'ศาลาเก่า', x, z: spec.z, rot: 0, hx: w / 2, hz: d / 2, floors: 1, color: '#9a6b4a', rooms: [] });
    B.box(MT.concreteDark, 0, y0 / 2 - 0.1, 0, w, y0 + 0.2, d, { collide: true, tag: 'floor' });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      B.box(MT.grime, sx * (w / 2 - 0.12), y0 + eave / 2, sz * (d / 2 - 0.12), 0.15, eave, 0.15, { collide: 'wall', cast: true });
    }
    for (const s of [-1, 1]) { B.box(MT.wood, 0, y0 + eave, s * (d / 2 - 0.12), w, 0.12, 0.1); B.box(MT.wood, s * (w / 2 - 0.12), y0 + eave, 0, 0.1, 0.12, d); }
    B.geo(i === 3 ? MT.roofAsb : MT.roofRust, hipRoofGeo(w + 0.75, d + 0.75, 0.95, 1.4), { lx: 0, ly: y0 + eave + 0.05, lz: 0, cast: true });
    // planks on posts; the odd one has lost a board from its back
    const seat = (cx, cz, len, rot, face) => {
      const c = Math.cos(rot), s = Math.sin(rot);
      B.box(MT.wood, cx, y0 + 0.43, cz, len, 0.05, 0.36, { rot: rot + R.range(-0.015, 0.015), cast: true });
      for (const t of [-1, 1]) B.box(MT.concrete, cx + t * (len / 2 - 0.2) * c, y0 + 0.2, cz - t * (len / 2 - 0.2) * s, 0.14, 0.4, 0.28, { rot });
      B.collider(cx, y0 + 0.225, cz, len, 0.45, 0.36, { rot, tag: 'furn' });
      rec.seats.push(seatAt(B, cx, y0, cz, face));
    };
    seat(0, d / 2 - 0.35, w - 0.6, 0, Math.PI);
    if (i !== 2) seat(-w / 2 + 0.35, -0.2, 1.5, Math.PI / 2, Math.PI / 2);
    if (i !== 4) seat(w / 2 - 0.35, -0.2, 1.5, Math.PI / 2, -Math.PI / 2);
    if (i === 2) { const g = new THREE.BoxGeometry(1.5, 0.05, 0.3); g.rotateY(0.5); B.geo(MT.wood, g, { lx: -0.7, ly: y0 + 0.03, lz: -0.2 }); }
    for (let k = 0; k < 9; k++) B.geo(MT.weed, new THREE.PlaneGeometry(0.5, 0.4).translate(0, 0.2, 0).rotateY(R() * 3), { lx: (k % 2 ? 1 : -1) * (w / 2 + R.range(0.02, 0.3)), ly: 0, lz: R.range(-d / 2, d / 2 + 0.3) });
  }
  const gy = B.frameGround();
  rec.bounds.y0 = gy; rec.bounds.y1 = gy + 2.4;
  rec.center = [spec.x, gy + y0, spec.z];
  const c = world.nav.add(spec.x, 0, spec.z - 0.4, 'room:salas', 'path');
  rec.nodes = { corr: c, door: c, center: c };
  world.rooms.set(rec.id, rec);
  world.map.labels.push({ x: spec.x, z: spec.z, text: 'ศาลาเก่า 5 หลัง' });
  B.chunkOverride = null;
}

// Four little salas in the gap between the gym and the white building (user): a
// step, four posts, a low hip roof, benches on three sides round a small table. The
// two on either side of the gym's door open towards it. `spec.at`: [z, side open, x].
// `long`: the two beside the pétanque courts: no table, a long, deep bench down either side for
// five, open in front and behind; bigger than the others (user). `red`: red roofs only.
export function smallSalas(B, spec) {
  const { id = 'smallsalas', name = 'ศาลาข้างโรงยิม', rot: turned = 0, long = false, red = false } = spec, [w, d] = long ? [3.45, 4.7] : [2.7, 2.7], y0 = 0.14, eave = long ? 2.4 : 2.2, world = G.world, out = [];
  const at = spec.at.map(([z, open, x = spec.x]) => [x, z, open]), n = at.length, ct = Math.cos(turned), st = Math.sin(turned);
  // the middle of them all, and how far they reach from it along their own axes
  const mid = [0, 1].map((k) => (Math.min(...at.map((q) => q[k])) + Math.max(...at.map((q) => q[k]))) / 2), far = [(x, z) => x * ct - z * st, (x, z) => x * st + z * ct].map((f) => Math.max(...at.map(([x, z]) => Math.abs(f(x - mid[0], z - mid[1])))));
  const rec = {
    id, name, label: name, type: 'yard', building: id, buildingName: name, floor: 0, seats: [], teacher: null, nodes: {},
    bounds: { x: mid[0], z: mid[1], hx: far[0] + w / 2 + 0.2, hz: far[1] + d / 2 + 0.2, rot: turned, y0: 0, y1: 0 }
  };
  B.chunkOverride = 'b:' + id;
  at.forEach(([x, z, open], i) => {
    B.setFrame(x, 0, z, turned);
    world.buildings.push({ id: id.slice(0, -1) + i, name: 'ศาลา', x, z, rot: turned, hx: w / 2, hz: d / 2, floors: 1, color: '#c96a4a', rooms: [] });
    B.box(MT.concrete, 0, y0 / 2 - 0.1, 0, w, y0 + 0.2, d, { collide: true, tag: 'floor' });
    B.box(MT.corridorTile, 0, y0 + 0.004, 0, w - 0.1, 0.01, d - 0.1, { cast: false });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.box(MT.white, sx * (w / 2 - 0.13), y0 + eave / 2, sz * (d / 2 - 0.13), 0.16, eave, 0.16, { collide: 'wall', cast: true });
    for (const s of [-1, 1]) { B.box(MT.white, 0, y0 + eave, s * (d / 2 - 0.13), w, 0.14, 0.12); B.box(MT.white, s * (w / 2 - 0.13), y0 + eave, 0, 0.12, 0.14, d); }
    B.geo(i % 2 && !red ? MT.roofBlue : MT.roofRed, long ? gableRoofGeo(d + 0.5, w + 0.5, 0.62, 1.4) : hipRoofGeo(w + 0.6, d + 0.6, 0.85, 1.4), { lx: 0, ly: y0 + eave + 0.06, lz: 0, rot: long ? Math.PI / 2 : 0, cast: true });
    const seat = (cx, cz, len, rot, face, at, deep = 0.36) => {
      B.box(MT.wood, cx, y0 + 0.43, cz, len, 0.06, deep, { rot, cast: true });
      const c = Math.cos(rot), s = Math.sin(rot);
      for (const t of long ? [-1, 0, 1] : [-1, 1]) B.box(MT.white, cx + t * (len / 2 - 0.18) * c, y0 + 0.2, cz - t * (len / 2 - 0.18) * s, 0.12, 0.4, deep - 0.08, { rot });
      B.collider(cx, y0 + 0.23, cz, len, 0.46, deep, { rot, tag: 'furn' });
      for (const q of at) rec.seats.push(seatAt(B, cx + q * c, y0, cz - q * s, face));
    };
    if (long) for (const s of [-1, 1]) seat(s * (w / 2 - 0.52), 0, d - 0.64, Math.PI / 2, -s * Math.PI / 2, [-1.62, -0.81, 0, 0.81, 1.62], 0.52);
    else {
      seat(0, -open * (d / 2 - 0.36), w - 0.62, 0, open > 0 ? 0 : Math.PI, [-0.45, 0.45]);
      for (const s of [-1, 1]) seat(s * (w / 2 - 0.36), open * 0.12, 1.3, Math.PI / 2, -s * Math.PI / 2, [0]);
      B.cylinder(MT.marble, 0, y0 + 0.62, 0, 0.36, 0.35, 0.06, 16, { cast: true });
      B.cylinder(MT.marble, 0, y0 + 0.3, 0, 0.1, 0.16, 0.6, 10);
      B.collider(0, y0 + 0.33, 0, 0.6, 0.66, 0.6, { tag: 'furn' });
    }
    const gy = B.frameGround(), front = z + open * (d / 2 + 0.6), [nx, , nz] = B.toWorld(long ? 0 : 0.6, 0, open * (long ? 0.3 : 0.75)), [ox, , oz] = B.toWorld(0, 0, open * (d / 2 + 0.6)), node = world.nav.add(nx, 0, nz, i ? null : 'room:' + id, 'path');
    for (const q of rec.seats) if (q.node == null) q.node = node;
    out.push({ front, out: [ox, oz], node });
    if (!i) { rec.nodes = { corr: node, door: node, center: node }; rec.bounds.y0 = gy; rec.bounds.y1 = gy + 2.4; rec.center = [x, gy + y0, z]; }
  });
  world.rooms.set(rec.id, rec);
  world.map.labels.push({ x: mid[0], z: mid[1], text: `ศาลา ${n} หลัง` });
  B.chunkOverride = null;
  return out;
}

// ครูด้วง's folding chair on the grass beside the track: crossed steel legs,
// canvas seat and back. Faces local +z.
export function foldingChair(B, x, z, rot) {
  const y = G.terrain.h(x, z);
  B.setFrame(x, 0, z, rot); // the frame adds the ground height itself
  for (const s of [-1, 1]) for (const k of [-1, 1]) { const g = new THREE.BoxGeometry(0.03, 0.64, 0.03); g.rotateX(k * 0.75); B.geo(MT.steel, g, { lx: s * 0.25, ly: 0.23, lz: 0, cast: true }); }
  for (const s of [-1, 1]) B.box(MT.steel, s * 0.25, 0.66, -0.23, 0.03, 0.5, 0.03, { cast: true });
  B.box(MT.fabricBlue, 0, 0.45, 0, 0.5, 0.03, 0.46, { cast: true });
  B.box(MT.fabricBlue, 0, 0.78, -0.23, 0.5, 0.26, 0.03, { cast: true });
  G.world.spots.coachSeat = { x, y, z, h: rot, taken: null };
}
