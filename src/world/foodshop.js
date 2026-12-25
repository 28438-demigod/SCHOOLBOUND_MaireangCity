// ร้านตามสั่งป้าจิ๊บ, across the road from โรงเรียนวัดไม้เรียง (user). The shape follows Google
// Street View: an old house under a long dark roof whose left half sits a step higher, the
// kitchen open to the road under its eaves, a red cloth awning over the snack counter on the left,
// blue vinyl banners for a roof over the table in the middle, a drinks booth under a black
// sheet on the right with a blue umbrella and pots of flowers beside it, a slab over the ditch
// and a stony way up from the road. The words on the boards are the game's own.
// Local frame: -z looks at the road, +x is to the left as one comes from it.
import * as THREE from 'three';
import { G } from '../core/game.js';
import { rng } from '../core/util.js';
import { beamGeo } from './builder.js';
import { MT, signMat, texMat, fridge, productShelf, pottedPlant } from './props.js';
import { texFromCanvas } from './textures.js';
import { sheet } from './watschool.js';

export const BACK = 16.4; // from the middle of the road to the middle of the house

// Where it stands: on the slope that is always walkable, 0.85 m above the road
export function shopPlan({ roadNearest, roadZAt }) {
  const s = roadNearest(277, roadZAt(277)), n = [s.tz, -s.tx], rot = Math.atan2(n[0], n[1]), c = Math.cos(rot), q = Math.sin(rot);
  const x = s.x + n[0] * BACK, z = s.z + n[1] * BACK;
  return { x, z, rot, road: s, at: (lx, lz) => [x + lx * c + lz * q, z - lx * q + lz * c] };
}
export function shopPads(TR, W) {
  const y = TR.roadH(W.road.s) + 0.85, rot = W.rot, pad = (lx, lz, hx, hz, h, f, h1) => { const [x, z] = W.at(lx, lz); TR.addPad({ x, z, hx, hz, rot, h, h1, f }); };
  pad(-1.2, 1.2, 17, 6.6, y, 8);            // the yard (the hill is cut away behind it)
  pad(-1.2, -8, 17, 2.7, y - 0.82, 2.2, y); // and the way down to the road
}

const canvas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return texFromCanvas(c, { repeat: false }); };
// the long banner on the snack counter: pictures of food on black, a striped corner
const snackBanner = () => texMat('snackBanner', canvas(1024, 256, (x, w, h) => {
  const R = rng(381); x.fillStyle = '#1d1a19'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 9; i++) { const a = 40 + i * 74 + R.range(-14, 14), b = i % 2 ? 58 : 196, r = R.range(34, 48); x.fillStyle = ['#e2b04a', '#c9552f', '#d8c38a'][i % 3]; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); for (let k = 0; k < 12; k++) { x.fillStyle = ['#7fb24a', '#c0392b', '#f4e3b0'][k % 3]; x.beginPath(); x.arc(a + R.range(-r, r) * 0.65, b + R.range(-r, r) * 0.65, R.range(4, 9), 0, 7); x.fill(); } }
  for (let i = 0; i < 12; i++) { x.fillStyle = i % 2 ? '#fff' : '#e86aa0'; x.fillRect(690 + i * 28, 0, 28, 74); }
  x.fillStyle = '#fdeaf2'; x.fillRect(690, 74, 334, 182); x.textAlign = 'center'; x.lineJoin = 'round';
  x.font = 'bold 118px Sarabun, "Noto Sans Thai", sans-serif'; x.strokeStyle = '#fff'; x.lineWidth = 16; x.strokeText('ของว่าง', 340, 168); x.fillStyle = '#c9252c'; x.fillText('ของว่าง', 340, 168);
  x.font = 'bold 84px Sarabun, "Noto Sans Thai", sans-serif'; x.fillStyle = '#3f58b5'; x.fillText('เครปร้อน', 857, 190);
}));
// old advertising vinyl, laid with the print upwards: blocks of writing nobody can read any more
const vinyl = () => texMat('vinylRoof', canvas(512, 256, (x, w, h) => {
  const R = rng(382); x.fillStyle = '#3a52b4'; x.fillRect(0, 0, w, h);
  for (const [a, b, c, d] of [[0, 0, 190, 70], [200, 150, 160, 106], [380, 20, 132, 90]]) { x.fillStyle = '#e8edf6'; x.fillRect(a, b, c, d); }
  for (let i = 0; i < 26; i++) { x.fillStyle = R.pick(['#f4f6fb', '#8fa3dd', '#22388f', '#c9cfe2']); x.fillRect(R.range(0, 470), R.range(0, 240), R.range(16, 90), R.range(5, 16)); }
  x.fillStyle = '#c9302c'; x.fillRect(214, 168, 60, 18);
}), { side: THREE.DoubleSide });
const drinkBoard = () => texMat('drinkBoard', canvas(512, 224, (x, w, h) => {
  x.fillStyle = '#1d3f33'; x.fillRect(0, 0, w, h); x.strokeStyle = '#7da08c'; x.lineWidth = 5; x.strokeRect(6, 6, w - 12, h - 12); x.fillStyle = '#f0f3ea'; x.textAlign = 'center';
  [['ชา', ['ชาเย็น', 'ชาเขียว', 'ชามะนาว', 'ชาดำเย็น']], ['กาแฟ', ['โอเลี้ยง', 'กาแฟเย็น', 'กาแฟร้อน', 'โกโก้']], ['น้ำปั่น', ['สตรอว์เบอร์รี', 'มะม่วง', 'แตงโม', 'กีวี']]].forEach(([t, l], i) => {
    x.font = 'bold 34px Sarabun, "Noto Sans Thai", sans-serif'; x.fillText(t, 92 + i * 164, 48); x.font = '25px Sarabun, "Noto Sans Thai", sans-serif'; l.forEach((q, k) => x.fillText(q, 92 + i * 164, 88 + k * 34));
  });
}));

export function foodShop(B, W, { decal, mGravel, mDirt }) {
  const R = rng(383), w = 9.4, zf = -3.0, zb = 3.6, F = 0.14, map = G.world.map;
  const frame = (lx = 0, lz = 0, r = 0) => { const [x, z] = W.at(lx, lz); B.setFrame(x, 0, z, W.rot + r); };
  const poly = (p) => p.map((q) => W.at(...q));
  const yard = poly([[8.4, -5], [8.4, 1], [-15, 1], [-15, -5], [-11.5, -6.2], [2, -6.2]]), up = poly([[1.2, -5.6], [-3.6, -5.6], [-6.8, -7.6], [-8.2, -10.8], [3.2, -10.8], [2, -8]]);
  decal(yard, mDirt, 0.03, 5, 2); decal(up, mGravel, 0.04, 5, 2);
  map.polys.push({ pts: yard, color: '#c2a27a' }, { pts: up, color: '#b9ad9a' });
  frame(); B.chunkOverride = 'b:roadshop';
  G.world.buildings.push({ id: 'roadshop', name: 'ตามสั่งป้าจิ๊บ', x: W.x, z: W.z, rot: W.rot, hx: w / 2, hz: (zb - zf) / 2, floors: 1, color: '#6b5a50', rooms: [] });
  B.footing(MT.concreteDark, w / 2 + 0.1, 3.7, B.fitGround(w / 2, 3.4));
  // ---- the house: the kitchen in front, shut rooms behind it
  B.box(MT.concreteDark, 0, F / 2, (zf + zb) / 2 - 0.05, w + 0.2, F, zb - zf + 0.3, { collide: true, tag: 'floor' });
  const H = 2.72, wall = (x, z, a, b) => B.box(MT.creamPlain, x, F + H / 2, z, a, H, b, { collide: 'wall', cast: true });
  wall(0, zb - 0.08, w, 0.16); wall(-w / 2 + 0.08, 0.3, 0.16, 6.6); wall(w / 2 - 0.08, 0.3, 0.16, 6.6); wall(0, 0.9, w, 0.12);
  B.box(MT.woodDark, -3.2, F + 1.0, 0.82, 0.9, 2.0, 0.05); B.box(MT.wood, 0.9, F + 1.75, 0.82, 1.5, 0.75, 0.05);
  for (const x of [-w / 2 + 0.1, -1.55, 1.55, w / 2 - 0.1]) B.box(MT.woodDark, x, F + 1.32, zf + 0.05, 0.16, 2.64, 0.16, { cast: true, collide: 'wall' });
  // the roof: ridge along the road, the left two thirds a step higher
  const ry = 5.0, rz = 0.45, ez = -3.65, ey = 2.52, bz = 4.4, slab = (x, wd, up, z0, z1) => { const y = (z) => ry - (z < rz ? (rz - z) / (rz - ez) : (z - rz) / (bz - rz)) * (ry - ey) + up; sheet(B, MT.roofOld, x, wd, rz, ry + up, z0, y(z0)); sheet(B, MT.roofOld, x, wd, rz, ry + up, z1, y(z1)); return y; };
  const y0 = slab(0, w + 1.1, 0, ez, bz); slab(1.75, 7.1, 0.44, -1.55, 2.5);
  for (const [x, up, z0, z1] of [[-w / 2 - 0.55, 0, ez, bz], [w / 2 + 0.55, 0, ez, bz], [-1.8, 0.44, -1.55, 2.5], [5.3, 0.44, -1.55, 2.5]]) for (const z of [z0, z1]) B.geo(MT.woodDark, beamGeo([x, ry + up - 0.1, rz], [x, y0(z) + up - 0.1, z], 0.06, 0.2), { lx: 0, ly: 0, lz: 0, cast: false });
  for (const z of [-1.5, 2.45]) B.box(MT.wood, 1.75, y0(z) + 0.24, z, 7.0, 0.4, 0.05, { cast: false });
  for (const s of [-1, 1]) { // the gable walls
    const g = new THREE.BufferGeometry(), x = s * (w / 2 - 0.04), a = [x, F + H, -3], b = [x, F + H, 3.6], c = [x, ry - 0.06, rz], p = s > 0 ? [a, c, b] : [a, b, c];
    g.setAttribute('position', new THREE.Float32BufferAttribute(p.flat(), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(p.flatMap((v) => [v[2] / 2, v[1] / 2]), 2)); g.computeVertexNormals();
    B.geo(MT.creamPlain, g, { lx: 0, ly: 0, lz: 0, cast: false });
  }
  // ---- the kitchen: the counter with its green cover, the stove and pans, fridges, shelves
  B.box(MT.darkGray, -1.7, F + 0.42, -2.55, 3.0, 0.84, 0.55, { collide: true }); B.box(MT.potGreen, -1.7, F + 0.87, -2.55, 3.1, 0.06, 0.66, { cast: false });
  for (let i = 0; i < 5; i++) B.cylinder(i % 2 ? MT.white : MT.red, -2.9 + i * 0.42, F + 0.96, -2.62, 0.075, 0.05, 0.12, 12, { cast: false });
  B.box(MT.glass, -0.75, F + 1.1, -2.55, 0.8, 0.4, 0.4, { cast: false }); for (let i = 0; i < 3; i++) B.box([MT.orange, MT.trashGreen, MT.creamPlain][i], -1.0 + i * 0.25, F + 0.95, -2.55, 0.2, 0.09, 0.28, { cast: false });
  B.box(MT.steel, -1.5, F + 0.4, 0.45, 2.0, 0.8, 0.6, { collide: true });
  for (const x of [-2.05, -1.0]) { const g = new THREE.SphereGeometry(0.27, 14, 7, 0, 7, Math.PI / 2, Math.PI / 2); g.scale(1, 0.55, 1); B.geo(MT.black, g, { lx: x, ly: F + 0.98, lz: 0.42, cast: false }); B.box(MT.wood, x + 0.36, F + 0.98, 0.42, 0.26, 0.03, 0.04, { cast: false }); }
  B.cylinder(MT.steel, -2.8, F + 0.42, 0.4, 0.17, 0.17, 0.84, 14, { cast: false }); // (gas)
  fridge(B, -4.2, F, -0.4, Math.PI / 2 + Math.PI); productShelf(B, 3.5, F, 0.62, Math.PI, 1.8); fridge(B, 2.0, F, 0.45, Math.PI);
  B.box(MT.red, 0.95, F + 0.34, -2.1, 1.0, 0.62, 0.6, { collide: true }); B.box(MT.white, 0.95, F + 0.68, -2.1, 1.02, 0.08, 0.62, { cast: false }); // the ice box
  // ---- on the left: the red cloth awning and the snack counter
  sheet(B, MT.awningRed, 3.75, 4.1, -2.75, 2.72, -4.95, 2.3);
  for (let i = 0; i < 16; i++) { const g = new THREE.CircleGeometry(0.13, 8, Math.PI, Math.PI); g.scale(1, 1.5, 1); B.geo(MT.awningRed, g, { lx: 1.83 + i * 0.256, ly: 2.27, lz: -4.98, rot: Math.PI, cast: false }); }
  for (const x of [1.78, 5.72]) B.box(MT.metal, x, 1.15, -4.9, 0.045, 2.3, 0.045, { cast: true });
  B.box(MT.white, 3.75, 0.44, -4.35, 3.3, 0.88, 0.7, { collide: true, cast: true }); B.plane(snackBanner(), 3.75, 0.48, -4.71, 3.26, 0.8, { rot: Math.PI });
  B.box(MT.wood, 3.75, 0.9, -4.35, 3.5, 0.05, 0.84, { cast: false });
  for (let i = 0; i < 7; i++) { B.box(MT.steel, 2.5 + i * 0.42, 0.95, -4.4, 0.36, 0.05, 0.5, { cast: false }); for (let k = 0; k < 4; k++) B.cylinder([MT.orange, MT.bronze, MT.red, MT.creamPlain][(i + k) % 4], 2.41 + i * 0.42 + (k % 2) * 0.17, 1.0, -4.52 + (k >> 1) * 0.22, 0.06, 0.06, 0.06, 8, { cast: false }); }
  B.box(MT.glass, 4.95, 1.2, -4.1, 0.7, 0.5, 0.4, { cast: false }); B.box(MT.yellow, 4.95, 1.0, -4.1, 0.5, 0.08, 0.3, { cast: false });
  for (const [x, m] of [[2.3, MT.red], [2.42, MT.yellow], [2.54, MT.red]]) B.cylinder(m, x, 1.02, -4.12, 0.035, 0.045, 0.2, 8, { cast: false }); // sauces
  // ---- in the middle: the vinyl roof, the round concrete table and its benches
  sheet(B, vinyl(), -0.55, 2.35, -2.8, 2.58, -5.05, 2.12); sheet(B, vinyl(), -2.8, 2.35, -2.8, 2.6, -5.1, 2.1);
  B.box(MT.wood, -1.7, 2.1, -5.06, 4.75, 0.05, 0.05, { cast: false }); for (const x of [0.62, -4.0]) B.box(MT.wood, x, 1.06, -5.05, 0.06, 2.12, 0.06, { cast: true, collide: 'wall' });
  B.plane(signMat('ตามสั่งป้าจิ๊บ', { bg: '#ffd21f', fg: '#c0392b', w: 1024, h: 150, border: '#c0392b' }), -1.0, 1.9, -5.1, 3.1, 0.46, { rot: Math.PI });
  B.plane(signMat('อาหารตามสั่ง', { bg: '#c9302c', fg: '#fff', w: 512, h: 330, sub: 'กะเพรา • ข้าวผัด • ราดหน้า', border: '#fff' }), -3.35, 1.66, -5.12, 1.2, 0.8, { rot: Math.PI });
  B.cylinder(MT.concrete, 0.35, 0.36, -3.95, 0.16, 0.24, 0.72, 12, { cast: true }); B.cylinder(MT.concrete, 0.35, 0.75, -3.95, 0.5, 0.48, 0.07, 18, { cast: true }); B.collider(0.35, 0.4, -3.95, 0.8, 0.8, 0.8, { tag: 'furn' });
  for (const s of [-1, 1]) { B.box(MT.concrete, 0.35 + s * 0.82, 0.42, -3.95, 0.34, 0.08, 1.0, { cast: true }); B.box(MT.concrete, 0.35 + s * 0.82, 0.2, -3.95, 0.24, 0.38, 0.5, { cast: false }); B.collider(0.35 + s * 0.82, 0.23, -3.95, 0.34, 0.46, 1.0, { tag: 'furn' }); }
  // ---- on the right: the drinks booth under a black sheet, the umbrella, flowers
  const bx = -5.55, bzz = -4.05;
  B.box(MT.greenDark, bx, 0.5, bzz, 2.3, 1.0, 1.15, { collide: true, cast: true }); B.plane(drinkBoard(), bx, 0.52, bzz - 0.585, 2.2, 0.9, { rot: Math.PI });
  B.box(MT.roofWhite, bx, 1.62, bzz + 0.1, 2.3, 1.0, 0.95, { cast: true, collide: 'wall' }); B.box(MT.trashGreen, bx, 1.6, bzz - 0.39, 1.6, 0.04, 0.03, { cast: false }); B.box(MT.roofWhite, bx, 2.15, bzz, 2.5, 0.05, 1.4, { cast: false });
  sheet(B, MT.tarpBlack, bx + 0.1, 3.1, -2.5, 2.7, -4.9, 2.28); { const g = new THREE.CircleGeometry(0.5, 3); g.scale(1.5, 0.9, 1); B.geo(MT.tarpBlack, g, { lx: bx + 0.9, ly: 2.05, lz: -4.92, rot: Math.PI, cast: false }); }
  for (const x of [bx - 1.4, bx + 1.6]) B.box(MT.wood, x, 1.12, -4.86, 0.06, 2.24, 0.06, { cast: false });
  { const g = new THREE.ConeGeometry(1.2, 0.42, 8, 1, true); B.geo(MT.umbrella, g, { lx: -7.7, ly: 2.12, lz: -4.3, cast: true }); B.cylinder(MT.wood, -7.7, 1.05, -4.3, 0.025, 0.025, 2.1, 6, { cast: false }); B.cylinder(MT.concrete, -7.7, 0.12, -4.3, 0.22, 0.26, 0.24, 12, { collide: true, cast: false }); }
  for (let i = 0; i < 5; i++) { const x = -7.0 + i * 0.3 - (i > 2 ? 0.9 : 0), z = -5.0 - (i % 2) * 0.28; B.cylinder(MT.woodDark, x, 0.13, z, 0.13, 0.09, 0.26, 9, { cast: false }); const g = new THREE.IcosahedronGeometry(0.2, 0); g.scale(1, 0.85, 1); B.geo([MT.potGreen, MT.pink, MT.potGreen, MT.orange, MT.red][i], g, { lx: x, ly: 0.38, lz: z, cast: false }); }
  // ---- by the road: the slab over the ditch, the green flag for tea and coffee
  const down = (z) => { const [x, y] = W.at(0, z); return G.terrain.h(x, y) - B.frameGround(); };
  B.geo(MT.concrete, beamGeo([3.9, down(-6) + 0.02, -5.7], [3.9, down(-10) + 0.02, -10.2], 1.1, 0.1), { lx: 0, ly: 0, lz: 0, cast: true });
  { const [x, z] = W.at(-4.7, -8.9), y = G.terrain.h(x, z) - B.frameGround(); B.cylinder(MT.metal, -5.02, y + 0.95, -8.9, 0.02, 0.02, 1.9, 6, { cast: false }); B.plane(signMat('ชา กาแฟ', { bg: '#1f6d3a', fg: '#fff', w: 256, h: 640, sub: 'เครื่องดื่มเย็น' }), -4.72, y + 1.12, -8.9, 0.56, 1.4, { rot: Math.PI }); B.plane(signMat('ชา กาแฟ', { bg: '#1f6d3a', fg: '#fff', w: 256, h: 640, sub: 'เครื่องดื่มเย็น' }), -4.72, y + 1.12, -8.88, 0.56, 1.4);
    for (let i = 0; i < 4; i++) { const g = new THREE.IcosahedronGeometry(0.2, 0); B.geo([MT.red, MT.potGreen, MT.pink, MT.potGreen][i], g, { lx: -4.1 - i * 0.36, ly: y + 0.22, lz: -8.7 + (i % 2) * 0.24, cast: false }); } }
  // ---- next door: a flat white roof over a garage on the left; on the right a cream house
  // with a green roof behind its fence
  frame(9.6, 1.6); B.chunkOverride = 'b:nextdoor';
  G.world.buildings.push({ id: 'nb1', name: null, x: W.at(9.6, 1.6)[0], z: W.at(9.6, 1.6)[1], rot: W.rot, hx: 3, hz: 3, floors: 1, color: '#c9c7c0', rooms: [] });
  B.footing(MT.concreteDark, 3.1, 3.1, B.fitGround(3, 3)); B.box(MT.concrete, 0, 1.55, 0, 6, 3.1, 6, { collide: 'wall', cast: true }); sheet(B, MT.roofWhite, 0, 7.2, 3.6, 3.2, -4.0, 3.85);
  B.box(MT.white, 0, 3.72, -3.98, 7.3, 0.24, 0.08, { cast: false }); B.box(MT.steel, -0.4, 1.25, -3.02, 3.4, 2.4, 0.06, { cast: false }); sheet(B, MT.roofMaroon, 0, 5.6, -3.0, 2.9, -5.0, 2.55); for (const x of [-2.6, 2.6]) B.box(MT.white, x, 1.28, -4.9, 0.14, 2.56, 0.14, { cast: true });
  frame(-13.2, 1.8);
  G.world.buildings.push({ id: 'nb2', name: null, x: W.at(-13.2, 1.8)[0], z: W.at(-13.2, 1.8)[1], rot: W.rot, hx: 3.2, hz: 3, floors: 1, color: '#5fa89a', rooms: [] });
  B.footing(MT.concreteDark, 3.3, 3.1, B.fitGround(3.2, 3)); B.box(MT.creamWin, 0, 1.6, 0, 6.4, 3.2, 6, { collide: 'wall', cast: true, uv: [3.2, 3.2] }); B.box(MT.woodDark, 1.2, 1.1, -3.02, 0.95, 2.1, 0.05, { cast: false });
  for (const s of [-1, 1]) B.geo(MT.greenDark, beamGeo([0, 5.0, -4], [s * 4.1, 2.9, -4], 0.06, 0.2), { lx: 0, ly: 0, lz: 0, cast: false });
  frame(-13.2, 1.8, Math.PI / 2); for (const s of [-1, 1]) sheet(B, MT.roofTeal, 0, 8, 0, 5.05, s * 4.15, 2.92); // (its ridge runs away from the road)
  frame(-13.2, 1.8);
  { const g = new THREE.BufferGeometry(), p = [[-3.2, 3.2, -3], [0, 4.86, -3], [3.2, 3.2, -3]]; g.setAttribute('position', new THREE.Float32BufferAttribute(p.flat(), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(p.flatMap((v) => [v[0] / 2, v[1] / 2]), 2)); g.computeVertexNormals(); B.geo(MT.creamPlain, g, { lx: 0, ly: 0, lz: 0, cast: false }); }
  frame(-13.2, -3.4); for (let i = 0; i <= 9; i++) B.box(MT.white, -3.4 + i * 0.75, 0.55, 0, 0.09, 1.1, 0.09, { cast: false }); for (const y of [0.35, 0.8]) B.box(MT.metal, 0, y, 0, 6.8, 0.04, 0.04, { cast: false }); B.collider(0, 0.55, 0, 6.8, 1.1, 0.16, { walkable: false });
  frame();
  const counter = B.toWorld(-1.9, 0, -3.55), keeper = B.toWorld(-1.9, F, -1.55), park = B.toWorld(-9.0, 0, -5.6);
  B.chunkOverride = null; B.setFrame(0, 0, 0, 0);
  return { counter, keeper, park, h: W.rot, behind: W.at(-1.9, -1.2) };
}

// Palms beside it, thick green on the bank left of the way up, big trees behind
export function shopTrees(veg, W) {
  const R = rng(384), add = (k, lx, lz, s) => veg.add(k, ...W.at(lx, lz), s);
  for (const [x, z] of [[-9.4, -1.9], [-11.2, -4.6], [-15.6, -4.4]]) add('palm', x, z, 0.72);
  add('banana', -8.2, 1.6, 1.1); add('banana', -7.4, 3.2, 1); add('palm', 13.6, -5.4, 0.55);
  for (const [x, z, s] of [[-4.5, 9.5, 1.15], [2.5, 10, 1.25], [9, 9.5, 1.1], [14.5, 7, 1.05], [-11, 9.4, 1]]) add('round', x, z, s);
  for (const [x, z] of [[7.6, -7.4], [6.3, -8.2], [5.5, -7.1], [2.7, -7.3], [2.3, -8.6], [9, -8], [10.6, -7.2], [12.4, -8], [-7.6, -7.6], [-9.2, -8.2], [-10.8, -7.8]]) add('bush', x + R.range(-0.3, 0.3), z + R.range(-0.2, 0.2), R.range(0.75, 1.15));
}
