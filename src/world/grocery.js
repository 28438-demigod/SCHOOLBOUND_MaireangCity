// ร้านชำลุงกับป้า, on the north side of the road, east of ป้าจิ๊บ's (user, after a Street View picture): a long
// low house under a dark blue roof with four little gables, a grey and a blue awning before its open
// half, the other half behind shutters, a stony yard to the road, an old tiled lean-to on the left.
// What cannot be seen from the road is made up: the shop inside, and the yard behind the house with a
// standing stone in it, where หมอแปลก is (game/sorcerer.js). Local frame: +z looks at the road, +x is east.
import * as THREE from 'three';
import { G } from '../core/game.js';
import { rng } from '../core/util.js';
import { M, beamGeo } from './builder.js';
import { MT, signMat, fridge, productShelf, pottedPlant } from './props.js';
import { T } from './textures.js';
import { sheet } from './watschool.js';

const X = 311, Z = -5, Y = -2.95, STONE = -10.4, POST = -12.3; // (the stone and หมอแปลก: local z)
const FRONT = 5, BACK = -6, HW = 8.5, F = 0.16, H = 2.85, TOP = F + H, RZ = -0.5, RY = TOP + 2.3, EZ = 5.95, EY = TOP - 0.1;

const HEDGE = [[-10.9, 9.1], [-10, 9.7], [-9.1, 10.4], [9.4, 10.6], [10.5, 9.9], [11.5, 9.2]];
export function groceryPads(TR) { TR.addPad({ x: X + 0.3, z: -9.25, hx: 11.8, hz: 13.75, rot: 0, h: Y, f: 4 }); }
export const groceryClear = (x, z, m = 0) => Math.abs(x - X - 0.3) < 12.3 + m && z > -23.5 - m && z < 9;

const wool = (name, color, o = {}) => M(name, { color, rough: 0.92, side: THREE.DoubleSide, ...o });
function tri(B, m, a, b, c) {
  const g = new THREE.BufferGeometry(), p = [a, b, c];
  g.setAttribute('position', new THREE.Float32BufferAttribute(p.flat(), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(p.flatMap((v) => [(v[0] + v[2]) / 1.2, v[1] / 1.2]), 2)); g.computeVertexNormals();
  B.geo(m, g, { lx: 0, ly: 0, lz: 0, cast: false });
}

export function grocery(B, { decal, mGravel, mDirt }) {
  const W = G.world, R = rng(531), map = W.map, at = (p) => p.map(([x, z]) => [X + x, Z + z]);
  const yard = at([[-11.4, 5], [-11.6, 9], [-9, 12.6], [10.5, 12.9], [12, 9], [12.2, 5]]), back = at([[10, 5], [12.4, 5], [12.2, -9], [9, -15.6], [2, -17], [-7, -16], [-9.4, -11], [-8, -6.4], [9.6, -6.4]]);
  decal(yard, mGravel, 0.035, 4, 2); decal(back, mDirt, 0.03, 5, 2);
  map.polys.push({ pts: yard, color: '#b9b4a9' }, { pts: back, color: '#c2a27a' });
  B.setFrame(X, 0, Z, 0); B.chunkOverride = 'b:grocery';
  const gy = B.frameGround(), cream = MT.creamPlain, navy = M('roofNavy', { color: 0x2b3a6e, map: T.tileRoof(), tile: [1.2, 1.2], side: THREE.DoubleSide, rough: 0.7 }), slats = M('shutterSage', { color: 0x9aa79c, map: T.roof(), tile: [0.5, 0.5], rough: 0.6, metal: 0.2 });
  W.buildings.push({ id: 'grocery', name: 'ร้านชำลุงกับป้า', x: X, z: Z - 0.5, rot: 0, hx: HW, hz: 5.5, floors: 1, color: '#3a4c8c', rooms: ['grocery'] });
  map.labels.push({ x: X, z: Z - 9, text: 'ร้านชำลุงกับป้า' });
  B.footing(MT.concreteDark, HW + 0.2, 5.8, B.fitGround(HW, 5.5));
  B.box(MT.concrete, 0, F / 2, -0.4, HW * 2 + 0.3, F, 11.5, { collide: true, tag: 'floor' });
  // ---- the shut half and the rooms behind; the shop in the open half
  const wall = (x0, x1, z0, z1, y0 = F, y1 = TOP) => B.box(cream, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, { collide: 'wall', cast: true });
  wall(-0.1, HW, BACK, FRONT); wall(-HW, -0.1, BACK, 1); wall(-HW, -HW + 0.14, 1, FRONT); wall(-HW, -0.1, FRONT - 0.16, FRONT, TOP - 0.42, TOP);
  B.box(cream, -4.3, TOP - 0.03, 3, 8.4, 0.06, 4, { cast: false }); B.box(MT.floorTile, -4.3, F + 0.005, 3, 8.2, 0.01, 4, { cast: false });
  B.box(MT.white, -4.25, F + H / 2, FRONT - 0.1, 0.2, H, 0.2, { collide: 'wall', cast: true });
  for (const x of [2.15, 6.35]) {
    B.box(slats, x, F + 1.24, FRONT + 0.02, 3.8, 2.48, 0.05, { cast: false }); B.box(MT.darkGray, x, F + 2.56, FRONT + 0.05, 3.96, 0.18, 0.14, { cast: false });
    for (let i = 1; i < 10; i++) B.box(MT.concreteDark, x, F + i * 0.248, FRONT + 0.05, 3.78, 0.02, 0.012, { cast: false });
  }
  for (const x of [0, 4.25, 8.42]) B.box(MT.white, x, F + H / 2, FRONT + 0.03, 0.22, H, 0.1, { cast: false });
  for (const x of [-6.6, -2.4, 2.4, 6.4]) { B.box(MT.white, x, F + 1.75, BACK - 0.02, 1.5, 1.05, 0.06, { cast: false }); B.box(MT.glass, x, F + 1.75, BACK - 0.06, 1.36, 0.92, 0.02, { cast: false }); B.box(MT.white, x, F + 1.75, BACK - 0.08, 0.05, 0.92, 0.02, { cast: false }); }
  B.box(MT.woodDark, 0, F + 1.02, BACK - 0.03, 0.95, 2.04, 0.06, { cast: false }); B.box(MT.concrete, 0, 0.07, BACK - 0.7, 1.5, 0.14, 0.6, { collide: true, tag: 'floor', cast: false });
  // ---- the long roof with its ridge along the road, and the four little gables in it
  const w = HW * 2 + 1.1, bz = -6.9, by = RY - (RZ - bz) * ((RY - EY) / (EZ - RZ)), slope = (z) => RY - (z - RZ) * ((RY - EY) / (EZ - RZ));
  sheet(B, navy, 0, w, RZ, RY, EZ, EY); sheet(B, navy, 0, w, RZ, RY, bz, by); B.box(navy, 0, RY + 0.03, RZ, w, 0.14, 0.3, { cast: false });
  for (const s of [-1, 1]) {
    for (const [z, y] of [[EZ, EY], [bz, by]]) B.geo(MT.white, beamGeo([s * w / 2, RY - 0.08, RZ], [s * w / 2, y - 0.08, z], 0.05, 0.2), { lx: 0, ly: 0, lz: 0, cast: false });
    const x = s * (HW - 0.02), p = [[x, TOP - 0.02, FRONT], [x, RY - 0.05, RZ], [x, TOP - 0.02, BACK]]; if (s > 0) tri(B, cream, p[0], p[2], p[1]); else tri(B, cream, ...p);
  }
  B.box(MT.white, 0, EY - 0.05, EZ, w, 0.16, 0.05, { cast: false });
  for (const x of [-6.4, -2.15, 2.15, 6.4]) {
    const zf = 3.5, y0 = slope(zf), a = 1.05, y1 = y0 + 0.86, zb = RZ + (RY - y1) * ((EZ - RZ) / (RY - EY));
    tri(B, cream, [x - 0.92, y0 - 0.02, zf - 0.08], [x + 0.92, y0 - 0.02, zf - 0.08], [x, y1 - 0.09, zf - 0.08]);
    for (const s of [-1, 1]) { tri(B, navy, [x + s * a, y0 - 0.02, zf], [x, y1, zf], [x, y1, zb]); B.geo(MT.white, beamGeo([x + s * a, y0 - 0.02, zf], [x, y1, zf], 0.05, 0.1), { lx: 0, ly: 0, lz: 0, cast: false }); }
    for (let i = 0; i < 3; i++) B.box(MT.concreteDark, x, y0 + 0.14 + i * 0.13, zf - 0.06, 0.9 - i * 0.24, 0.035, 0.02, { cast: false });
  }
  // ---- before the open half: the grey awning and the blue one on their posts, the board
  const grey = wool('awningGrey', 0x9c9c92), blue = wool('awningBlue', 0x2f62b8);
  sheet(B, grey, -6.35, 4.15, FRONT + 0.05, TOP - 0.16, 8.5, 2.32); sheet(B, blue, -2.15, 4.15, FRONT + 0.05, TOP - 0.16, 8.5, 2.32);
  for (const x of [-8.35, -4.25, -0.1]) B.box(MT.metal, x, 1.14, 8.42, 0.055, 2.3, 0.055, { cast: true, collide: 'wall' }); B.box(MT.metal, -4.25, 2.28, 8.42, 8.3, 0.05, 0.05, { cast: false });
  B.plane(signMat('ร้านชำลุงกับป้า', { bg: '#fff6d6', fg: '#1f4a9c', w: 1024, h: 150, border: '#1f4a9c' }), -4.25, 2.06, 8.47, 3.4, 0.5);
  // on the right: an iron frame with a sheet over it
  sheet(B, MT.roofOld, 10.2, 3.0, FRONT - 1, 2.8, 8.2, 2.45); for (const x of [8.95, 11.5]) for (const z of [4.3, 8]) B.box(MT.black, x, 1.3, z, 0.05, 2.6, 0.05, { cast: true, collide: 'wall' }); for (const y of [0.5, 1.0]) B.box(MT.black, 11.5, y, 6.15, 0.03, 0.03, 3.7, { cast: false });
  // on the left: the old lean-to, blue and white tiles on its counter
  sheet(B, MT.roofOld, -10.35, 3.5, 3.6, 2.75, 7.7, 2.25); for (const x of [-11.9, -8.95]) for (const z of [4, 7.3]) B.box(MT.white, x, 1.15, z, 0.18, 2.3, 0.18, { cast: true, collide: 'wall' });
  B.box(MT.white, -10.4, 0.45, 7.1, 2.4, 0.9, 0.5, { collide: true, cast: true }); for (let i = 0; i < 18; i++) if ((i + Math.floor(i / 9)) % 2) B.box(MT.bluePlain, -11.47 + (i % 9) * 0.267, 0.25 + Math.floor(i / 9) * 0.27, 7.36, 0.26, 0.26, 0.012, { cast: false });
  B.box(MT.wood, -10.4, 0.92, 7.1, 2.55, 0.06, 0.6, { cast: false }); for (const [x, m] of [[-11.2, MT.orange], [-10.7, MT.trashGreen], [-10.2, MT.yellow]]) B.cylinder(m, x, 1.05, 7.1, 0.11, 0.09, 0.2, 12, { cast: false });
  // ---- inside: the counter with sweets in jars, shelves, two fridges, strips of snacks from the beam
  B.box(MT.wood, -6.35, F + 0.44, 4.1, 2.7, 0.88, 0.55, { collide: true, tag: 'furn' }); B.box(MT.white, -6.35, F + 0.9, 4.1, 2.8, 0.05, 0.64, { cast: false });
  const sweets = [MT.red, MT.yellow, MT.trashGreen, MT.orange, MT.pink];
  for (let i = 0; i < 5; i++) { const x = -7.45 + i * 0.3; B.cylinder(sweets[i], x, F + 1.03, 4.15, 0.085, 0.085, 0.2, 12, { cast: false }); B.cylinder(MT.glass, x, F + 1.06, 4.15, 0.1, 0.1, 0.27, 12, { cast: false }); B.cylinder(MT.red, x, F + 1.21, 4.15, 0.09, 0.09, 0.04, 12, { cast: false }); }
  B.box(MT.steel, -5.5, F + 1.0, 4.1, 0.34, 0.14, 0.34, { cast: false }); B.box(MT.white, -5.5, F + 1.1, 4.02, 0.3, 0.07, 0.24, { cast: false }); // (the scales)
  for (const x of [-7.3, -5.3, -2.9]) productShelf(B, x, F, 1.26, 0, 1.8); fridge(B, -1.35, F, 1.38, 0); fridge(B, -0.5, F, 2.6, -Math.PI / 2);
  for (let i = 0; i < 9; i++) for (let k = 0; k < 4; k++) B.box(sweets[(i + k) % 5], -7.7 + i * 0.36, TOP - 0.55 - k * 0.17, FRONT - 0.24, 0.13, 0.15, 0.03, { cast: false });
  B.cylinder(MT.lampOn, -4.3, TOP - 0.09, 3, 0.16, 0.16, 0.06, 16, { cast: false }); W.lamps.push([...B.toWorld(-4.3, TOP - 0.25, 3), 2]);
  // ---- under the blue awning: sacks of rice, crates, gas, the ice box; a bench, a table, a chair for ลุง
  for (const [x, z, m, h] of [[-0.75, 5.5, MT.white, 0.62], [-1.2, 5.65, MT.creamPlain, 0.55], [-0.8, 6.1, MT.white, 0.42]]) { const g = new THREE.SphereGeometry(0.27, 10, 8); g.scale(1, h / 0.5, 0.8); B.geo(m, g, { lx: x, ly: h / 2 + 0.05, lz: z, cast: true }); B.box(m, x, h + 0.08, z, 0.2, 0.09, 0.07, { cast: false }); } B.collider(-0.95, 0.35, 5.75, 0.9, 0.7, 0.8, { tag: 'furn' });
  for (let i = 0; i < 4; i++) { const x = -7.9 + (i % 2) * 0.55, y = 0.16 + Math.floor(i / 2) * 0.31; B.box(i % 3 ? MT.red : MT.yellow, x, y, 6.2, 0.5, 0.29, 0.36, { cast: true }); for (let k = 0; k < 6; k++) B.cylinder(MT.potGreen, x - 0.16 + (k % 3) * 0.16, y + 0.2, 6.12 + Math.floor(k / 3) * 0.17, 0.035, 0.05, 0.12, 6, { cast: false }); } B.collider(-7.62, 0.33, 6.2, 1.1, 0.66, 0.4, { tag: 'furn' });
  for (const x of [0.5, 0.95]) { B.cylinder(MT.trashGreen, x, 0.42, 5.5, 0.18, 0.18, 0.72, 14, { cast: true }); B.cylinder(MT.metal, x, 0.83, 5.5, 0.08, 0.1, 0.1, 10, { cast: false }); } B.collider(0.72, 0.42, 5.5, 0.8, 0.84, 0.4, { tag: 'furn' });
  B.box(MT.bluePlain, 0.75, 0.3, 6.6, 0.95, 0.58, 0.6, { collide: true, tag: 'furn', cast: true }); B.box(MT.white, 0.75, 0.62, 6.6, 0.98, 0.07, 0.63, { cast: false });
  const seats = [], sit = (x, z, h) => { const [a, b, c] = B.toWorld(x, 0, z); seats.push({ x: a, y: b, z: c, h, taken: null, node: null }); };
  B.box(MT.red, -4.95, 0.44, 7.0, 0.42, 0.05, 0.42, { cast: false }); B.box(MT.red, -4.95, 0.74, 6.8, 0.42, 0.5, 0.05, { cast: false }); for (const a of [-1, 1]) for (const b of [-1, 1]) B.box(MT.red, -4.95 + a * 0.18, 0.21, 7 + b * 0.18, 0.04, 0.42, 0.04, { cast: false }); sit(-4.95, 7.0, 0);
  B.box(MT.wood, -2.3, 0.72, 7.25, 1.5, 0.05, 0.7, { cast: true }); for (const a of [-1, 1]) B.box(MT.woodDark, -2.3 + a * 0.62, 0.35, 7.25, 0.06, 0.7, 0.55, { cast: false }); B.collider(-2.3, 0.37, 7.25, 1.5, 0.74, 0.7, { tag: 'furn' });
  for (const s of [-1, 1]) { const z = 7.25 + s * 0.68; B.box(MT.wood, -2.3, 0.43, z, 1.5, 0.05, 0.32, { cast: false }); for (const a of [-1, 1]) B.box(MT.woodDark, -2.3 + a * 0.6, 0.2, z, 0.06, 0.4, 0.26, { cast: false }); B.collider(-2.3, 0.23, z, 1.5, 0.46, 0.32, { tag: 'furn' }); for (const k of [-0.4, 0.4]) sit(-2.3 + k, z, s > 0 ? Math.PI : 0); }
  pottedPlant(B, 4.25, F * 0, 5.7); pottedPlant(B, 8.2, 0, 5.75);
  // red flowers in the hedge at the corners of the yard (the bushes: groceryTrees)
  for (const [x, z] of HEDGE) for (let i = 0; i < 6; i++) { const a = R() * 6.28, lx = x + Math.cos(a) * 0.52, lz = z + Math.sin(a) * 0.52; B.geo(MT.red, new THREE.IcosahedronGeometry(0.055, 1), { lx, ly: G.terrain.h(X + lx, Z + lz) - gy + R.range(0.45, 0.85), lz, cast: false }); }
  // ---- behind the house: a ring of small stones, and in the middle of it the standing stone
  const rock = M('oldStone', { color: 0x77787d, map: T.concrete(), tile: [1.4, 1.4], rough: 0.95 }), moss = M('oldStoneMoss', { color: 0x5f6d52, map: T.concrete(), tile: [1.2, 1.2], rough: 1 });
  B.cylinder(rock, 0, 0.09, STONE, 1.0, 1.15, 0.18, 10, { cast: true }); B.cylinder(moss, 0, 0.23, STONE, 0.66, 0.78, 0.12, 9, { cast: false });
  { const g = new THREE.CylinderGeometry(0.27, 0.44, 1.35, 7, 4), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = 1 + 0.1 * Math.sin(y * 7 + p.getX(i) * 9); p.setX(i, p.getX(i) * k + y * 0.05); p.setZ(i, p.getZ(i) * k * 0.62); } g.computeVertexNormals(); B.geo(rock, g, { lx: 0, ly: 0.94, lz: STONE, cast: true }); B.collider(0, 0.8, STONE, 0.95, 1.6, 0.7, { tag: 'furn', walkable: false }); }
  for (let i = 0; i < 13; i++) { const a = i / 13 * Math.PI * 2 + 0.2; if (Math.abs(Math.sin(a) - 1) < 0.06) continue; const g = new THREE.DodecahedronGeometry(R.range(0.13, 0.24), 0); g.scale(1, 0.75, 1); g.rotateY(R() * 3); B.geo(i % 4 ? rock : moss, g, { lx: Math.cos(a) * 3.3, ly: 0.1, lz: (STONE + POST) / 2 + Math.sin(a) * 3.3, cast: true }); }
  for (const x of [-2.6, 2.6]) { B.cylinder(MT.woodDark, x, 0.6, POST - 0.9, 0.05, 0.06, 1.2, 7, { cast: true }); B.cylinder(MT.lampOn, x, 1.29, POST - 0.9, 0.09, 0.12, 0.2, 8, { cast: false }); W.lamps.push([...B.toWorld(x, 1.45, POST - 0.9), 2]); }
  // ---- what the rest of the game needs to know
  const nav = W.nav, node = (x, z, name = null, y = 0) => { const p = B.toWorld(x, y, z); return nav.addAt(p[0], p[1], p[2], name, 'path'); };
  const front = node(-3.6, 9.4, 'groFront'), step = node(-3.6, 5.6), shop = node(-3.6, 2.9, 'groIn', F), till = node(-6.35, 2.9, null, F), east = node(10.2, 10, 'groEast'), side = node(10.2, 3), corner = node(10.2, -8), stone = node(2.2, -9, 'groStone');
  nav.chain([front, step, shop, till]); nav.chain([front, east, side, corner, stone]); for (const s of seats) s.node = front;
  const mid = B.toWorld(-4.25, 0, 5);
  W.rooms.set('grocery', { id: 'grocery', name: 'ร้านชำลุงกับป้า', label: 'ร้านชำลุงกับป้า', type: 'yard', building: 'grocery', buildingName: 'ร้านชำลุงกับป้า', floor: 0, teacher: null, center: mid, seats: seats.slice(1), nodes: { corr: front, door: step, center: shop }, bounds: { x: mid[0], z: mid[2], hx: 4.3, hz: 4, rot: 0, y0: gy, y1: gy + 2.8 } });
  const P = (x, y, z) => B.toWorld(x, y, z);
  W.spots.grocery = { keeper: P(-6.35, F, 3.35), counter: P(-6.35, F, 5.0), chair: seats[0], post: [X, Z + POST, 0], stone: P(0, 0, STONE), top: P(0, 0.94, STONE), before: P(0, 0, STONE + 1.5) };
  B.chunkOverride = null; B.setFrame(0, 0, 0, 0);
}

export function groceryTrees(veg) {
  const R = rng(532);
  for (const [x, z, s] of [[-10, -9, 1], [-11, -15, 1.15], [-5.5, -19.4, 1.2], [2, -20.5, 1.25], [9.6, -19, 1.15], [13.4, -12, 1.05], [13.8, -3, 0.95]]) veg.add('round', X + x, Z + z, s);
  veg.add('palm', X - 13, Z + 6.4, 0.62); veg.add('banana', X - 8.6, Z - 14.4, 1.05); veg.add('banana', X + 11.8, Z - 14.6, 1);
  for (const [x, z] of HEDGE) veg.add('bush', X + x, Z + z, R.range(0.85, 1.05));
  for (let i = 0; i < 12; i++) { const a = Math.PI * (1.05 + 0.9 * i / 11); veg.add('bush', X + 1 + Math.cos(a) * 11, Z - 9 + Math.sin(a) * 9, R.range(0.7, 1.15)); }
}
