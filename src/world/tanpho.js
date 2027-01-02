// What stands along the road to ทานพอ and round the crossroads of its market (user: after Google Street View, no
// shop's or person's name): fields and rubber at first, a bend with signs, oil palms, houses, the railway, then the
// two- and three-storey houses with shops below, the long market row with its awnings, lights across the street.
import * as THREE from 'three';
import { G } from '../core/game.js';
import { rng } from '../core/util.js';
import { MT, signMat, pottedPlant, fridge, productShelf } from './props.js';
import { M, beamGeo, gableRoofGeo } from './builder.js';
import { house } from './buildings.js';
import { stop } from './songthaew.js';
import { CROSS } from './way.js';

// how far along the road what stands there is, and how far to its side (to the left: -)
const RAIL = 808, ROW = 690, GARAGE = 700, STALLS = [402, 772];
const HOMES = [[440, 17, 7, 6, 1], [470, -24, 11, 7, 2], [502, 18, 8, 6, 0], [538, 19, 9, 6, 3], [562, -19, 9, 7, 0], [574, 17, 7, 6, 1], [614, 20, 8, 6, 2], [638, -18, 8, 6, 1], [654, 18, 8, 6, 3], [736, -18, 8, 6, 3], [740, 18, 7, 6, 0], [850, 17, 9, 6, 2], [890, 20, 8, 6, 1]];
// a place beside the road: its front (local +z) to the road; o > 0 on the right of somebody going to the market
const beside = (s, o) => { const q = G.terrain.way.point(s, o), k = Math.sign(o) || 1; return { x: q.x, z: q.z, rot: Math.atan2(k * q.tz, -k * q.tx), along: Math.atan2(q.tx, q.tz) }; };
const sign = (B, x, y, z, w, h, text, o, rot = 0) => B.plane(signMat(text, { w: 512, h: Math.round(512 * h / w), ...o }), x, y, z, w, h, { rot });

export function tanpho(B) {
  const R = rng(77), way = G.terrain.way;
  const put = (s, o) => { const q = beside(s, o); B.setFrame(q.x, 0, q.z, q.rot); return q; };
  B.chunkOverride = null;
  // ---- white posts at the bends, a rail of steel and the signs where the road turns off to ทานพอ
  for (let s = 20; s < 385; s += 24) for (const o of [-4.7, 4.7]) { const q = way.point(s, o); B.setFrame(q.x, 0, q.z, 0); B.box(MT.white, 0, 0.4, 0, 0.14, 0.8, 0.14, { cast: false }); B.box(MT.black, 0, 0.62, 0, 0.15, 0.16, 0.15, { cast: false }); }
  { const s0 = 275, s1 = 365; let p = null; for (let s = s0; s <= s1; s += 4) { const q = way.point(s, -5.1), y = way.h(q.x, q.z), c = [q.x, y + 0.62, q.z]; B.setFrame(q.x, 0, q.z, 0); B.box(MT.black, 0, 0.35, 0, 0.12, 0.7, 0.12, { cast: false }); if (p) { B.beamWorld(MT.steel, p, c, 0.05, 0.3); const m = [(p[0] + c[0]) / 2, 0, (p[2] + c[2]) / 2]; G.physics.add({ x: m[0], z: m[2], hx: 2.1, hz: 0.12, rot: Math.atan2(-(c[2] - p[2]), c[0] - p[0]), minY: y - 0.3, maxY: y + 0.85, walkable: false, tag: 'wire' }); } p = c; } }
  for (const [s, o, t] of [[235, -7, 'ทานพอ  →'], [385, 7.5, 'ทานพอ  600 ม.'], [RAIL - 78, -7.5, 'ทางรถไฟ ลดความเร็ว'], [way.cross - 100, -8, 'ตลาดทานพอ']]) { const q = way.point(s, o); B.setFrame(q.x, 0, q.z, Math.atan2(-q.tx, -q.tz)); for (const a of [-1, 1]) B.box(MT.steel, a * 0.95, 1.2, 0, 0.08, 2.4, 0.08, { cast: false }); B.box(MT.white, 0, 2.3, 0, 2.7, 0.86, 0.05); sign(B, 0, 2.3, 0.035, 2.6, 0.78, t, { bg: '#f4f4f0', fg: '#15181c', border: '#15181c' }); B.collider(0, 1.2, 0, 2.2, 2.4, 0.2, { walkable: false }); }
  // ---- poles and their wires, on the right from the junction on
  { let p = null; for (let s = 395; s < way.cross - 20; s += 44) { const q = way.point(s, 7.2), rot = Math.atan2(q.tx, q.tz); B.setFrame(q.x, 0, q.z, rot); B.box(MT.concrete, 0, 4.3, 0, 0.24, 8.6, 0.24, { collide: 'wall' }); B.box(MT.concreteDark, 0, 8.1, 0, 2.0, 0.12, 0.12, { cast: false }); const now = [-0.9, 0, 0.9].map((x) => B.toWorld(x, 8.25, 0)); for (const x of [-0.9, 0, 0.9]) B.box(MT.white, x, 8.2, 0, 0.08, 0.14, 0.08, { cast: false }); if (p) now.forEach((a, i) => { const m = [(a[0] + p[i][0]) / 2, (a[1] + p[i][1]) / 2 - 0.55, (a[2] + p[i][2]) / 2]; B.beamWorld(MT.black, p[i], m, 0.03); B.beamWorld(MT.black, m, a, 0.03); }); p = now; } }
  // ---- houses and sheds on the way, each set on the level of its own ground
  const walls = [MT.creamWin, MT.whiteWin, MT.blueWin, MT.pinkWin], roofs = [MT.roofRed, MT.roofBlue, MT.roofGray, MT.roofMaroon];
  const homes = HOMES;
  homes.forEach(([s, o, w, d, k], i) => { const q = beside(s, o); house(B, { id: 'tp' + i, map: false, x: q.x, z: q.z, rot: q.rot + Math.PI, w, d, stilts: i % 5 === 2, wallMat: walls[k], roofMat: roofs[(i + k) % 4], chunk: 'tp' + Math.floor(i / 3) }); });
  // a long low house with red roofs on the left, and a garage with an orange front on the right, where the village begins
  put(ROW, -17); B.chunkOverride = 'tpshops';
  B.box(MT.concreteDark, 0, 0.1, 0, 22, 0.3, 9, { collide: true }); B.box(M('tpGrey', { color: 0x8fa3b5, rough: 0.9 }), 0, 1.7, -0.6, 21, 3, 7.2, { collide: 'wall' }); B.geo(MT.roofRed, gableRoofGeo(22.4, 10, 1.9, 1.6), { lx: 0, ly: 3.2, lz: 0 });
  for (let i = 0; i < 6; i++) { B.box(i % 2 ? MT.metal : MT.wood, -8.7 + i * 3.5, 1.45, 3.03, 2.6, 2.4, 0.06, { cast: false }); B.box(MT.white, -10.4 + i * 3.5 + 0.0, 1.65, 4.3, 0.14, 3, 0.14, { cast: false }); }
  put(GARAGE, 21);
  B.box(MT.concrete, 0, 0.03, 2, 20, 0.1, 17, { collide: true, tag: 'floor', cast: false }); const org = M('tpOrange', { color: 0xd9601f, rough: 0.6 });
  B.box(org, 0, 5.1, 3.4, 15.4, 1.1, 0.3); B.box(MT.roofWhite, 0, 5.3, -1, 15.4, 0.12, 9); B.box(MT.white, 0, 2.4, -5.3, 15, 4.8, 0.2, { collide: 'wall' }); for (const a of [-1, 1]) { B.box(org, a * 7.5, 2.4, -1, 0.3, 4.8, 9, { collide: 'wall' }); B.box(org, a * 2.5, 2.4, 3.3, 0.3, 4.8, 0.3, { collide: 'wall' }); }
  for (let i = 0; i < 4; i++) B.cylinder(MT.black, -6 + (i % 2) * 0.1, 0.2 + i * 0.24, -4.4, 0.36, 0.36, 0.22, 14, { cast: false }); B.box(MT.red, 5.4, 0.55, -4.6, 1.4, 1, 0.6, { collide: true }); sign(B, 0, 5.1, 3.56, 7, 0.8, 'ซ่อมรถ ปะยาง เปลี่ยนถ่ายน้ำมันเครื่อง', { bg: '#d9601f', fg: '#ffffff' });
  // a stall with a blue roof at the junction, and one before the railway
  for (const s of STALLS) { put(s, 13); for (const a of [-1, 1]) for (const b of [-1, 1]) B.box(MT.woodDark, a * 2.2, 1.2, b * 1.5, 0.12, 2.4, 0.12, { collide: 'wall' }); B.geo(MT.awningBlue, beamGeo([0, 2.55, -2], [0, 2.2, 2.2], 5.2, 0.06), {}); B.box(MT.wood, 0, 0.8, 0.9, 3.6, 0.08, 0.9, { collide: true }); for (let i = 0; i < 5; i++) B.box([MT.yellow, MT.red, MT.greenDark, MT.orange, MT.pink][i], -1.4 + i * 0.7, 0.95, 0.9, 0.5, 0.22, 0.6, { cast: false }); }
  // ---- the railway, over the road at a slant
  B.chunkOverride = 'tprail'; { const s = RAIL, q = way.point(s), a = Math.atan2(q.tx, q.tz) + 0.62, dx = Math.sin(a), dz = Math.cos(a), stone = MT.gravel; let p = null;
    for (let k = -48; k <= 48; k += 6) { const x = q.x + dx * k, z = q.z + dz * k, y = way.h(x, z) ?? G.terrain.h(x, z), c = [x, y, z]; if (p) { const road = Math.abs(way.at((x + p[0]) / 2, (z + p[2]) / 2)?.o ?? 99) < 5.5; if (!road) B.beamWorld(stone, [p[0], p[1] + 0.04, p[2]], [x, y + 0.04, z], 3.2, 0.16); for (const e of [-0.53, 0.53]) B.beamWorld(MT.steel, [p[0] + dz * e, p[1] + (road ? 0.06 : 0.24), p[2] - dx * e], [x + dz * e, y + (road ? 0.06 : 0.24), z - dx * e], 0.07, 0.12); if (!road) for (let i = 0; i < 6; i++) { const t = (i + 0.5) / 6; B.setFrame(p[0] + dx * 6 * t, 0, p[2] + dz * 6 * t, a); B.box(MT.concreteDark, 0, 0.15, 0, 2.1, 0.09, 0.24, { cast: false }); } } p = c; }
    for (const e of [-1, 1]) { const w = way.point(s + e * 11, e * -6.2); B.setFrame(w.x, 0, w.z, Math.atan2(w.tx * e, w.tz * e)); B.box(MT.white, 0, 1.6, 0, 0.12, 3.2, 0.12, { collide: 'wall' }); for (const t of [0.7, -0.7]) { const g = new THREE.BoxGeometry(1.5, 0.2, 0.04); g.rotateZ(t); B.geo(MT.red, g, { lx: 0, ly: 2.9, lz: 0.08, cast: false }); } B.box(MT.black, 0, 2.1, 0.08, 0.8, 0.3, 0.06, { cast: false }); for (const t of [-0.24, 0.24]) B.box(MT.beacon, t, 2.1, 0.12, 0.16, 0.16, 0.03, { cast: false }); } }
  B.chunkOverride = null;
  market(B, R);
  out(B, way, put, walls, roofs);
  B.setFrame(0, 0, 0, 0);
}

// ---- past the market, out to the player's house: groves and fields at the foot of the hills, a brook under the road
const OUT = [[196, 19, 8, 6, 1], [242, -20, 9, 6, 0], [392, 21, 8, 6, 3], [470, -15, 8, 6, 2], [512, 19, 7, 6, 0]]; // (so far behind the crossroads, and to the side)
function out(B, way, put, walls, roofs) {
  OUT.forEach(([s, o, w, d, k], i) => { const q = beside(way.cross + s, o); house(B, { id: 'ot' + i, map: false, x: q.x, z: q.z, rot: q.rot + Math.PI, w, d, stilts: i % 2 === 0, wallMat: walls[k], roofMat: roofs[(i + k) % 4], chunk: 'ot' + (i >> 1) }); });
  // the brook: water on both sides, a bridge with white rails
  B.chunkOverride = 'otbrook'; const s = way.brook, water = M('brookWater', { color: 0x4f8f8c, rough: 0.1, metal: 0.1, envI: 1.2 });
  for (const e of [-1, 1]) {
    let p = null; for (let o = 8.5; o < 62; o += 6.5) { const a = way.point(s, e * o), c = [a.x, way.h(a.x, a.z) + 0.72, a.z]; if (p) B.beamWorld(water, p, c, 6.2, 0.05); p = c; } // (it runs downhill with the land)
    B.setFrame(way.point(s, e * 5).x, 0, way.point(s, e * 5).z, Math.atan2(way.point(s).tx, way.point(s).tz)); const y = way.mid[Math.round(s / way.step)] - B.frameGround();
    for (const h of [0.45, 0.85]) B.box(MT.white, 0, y + h, 0, 0.14, 0.14, 15, { cast: false }); for (let k = 0; k <= 6; k++) B.box(MT.concrete, 0, y + 0.3, -7.5 + k * 2.5, 0.24, 1.5, 0.24, { cast: false }); B.box(MT.concreteDark, 0.0, y - 0.9, 0, 0.5, 1.9, 12, { cast: false }); B.collider(0, y + 0.5, 0, 0.2, 1, 15.2, { walkable: false });
  }
  // a wooden shelter to wait in, and the white posts of the bends
  put(way.cross + 560, -9); B.chunkOverride = 'otbits'; for (const a of [-1, 1]) for (const b of [-1, 1]) B.box(MT.woodDark, a * 1.5, 1.15, b * 0.9, 0.12, 2.3, 0.12, { collide: 'wall' }); B.geo(MT.roofRust, gableRoofGeo(3.8, 2.9, 0.8, 1.4), { lx: 0, ly: 2.3, lz: 0 }); B.box(MT.wood, 0, 0.45, -0.6, 2.8, 0.07, 0.5, { collide: true });
  for (let k = way.cross + 130; k < way.home - 60; k += 26) { if (Math.abs(k - s) < 14) continue; for (const o of [-4.8, 4.8]) { const q = way.point(k, o); B.setFrame(q.x, 0, q.z, 0); B.box(MT.white, 0, 0.4, 0, 0.14, 0.8, 0.14, { cast: false }); B.box(MT.black, 0, 0.62, 0, 0.15, 0.16, 0.15, { cast: false }); } }
  // and here it ends
  // the road to the player's house is shut to all but the songthaew (user)
  { const g = way.point(way.gate), a = Math.atan2(-g.tx, -g.tz), no = { bg: '#c8281e', fg: '#ffffff' }; B.chunkOverride = 'otgate'; B.setFrame(g.x, 0, g.z, a);
    for (let i = -4; i <= 4; i++) { B.box(i % 2 ? MT.red : MT.white, i * 1.1, 1.02, 0, 1.1, 0.2, 0.12); if (i % 2 === 0) B.box(i % 4 ? MT.white : MT.red, i * 1.1, 0.5, 0, 2.2, 0.16, 0.1); }
    for (const s of [-1, 1]) { B.box(MT.concrete, s * 5.1, 0.7, 0, 0.36, 1.4, 0.36); B.box(MT.concrete, s * 7, 0.45, 0, 3.4, 0.9, 0.5); B.box(MT.red, s * 7, 0.7, 0, 3.42, 0.16, 0.52, { cast: false }); }
    for (const s of [-1, 1]) sign(B, 0, 1.55, s * 0.08, 3.4, 0.72, 'เฉพาะรถสองแถว', no, s > 0 ? 0 : Math.PI); for (const s of [-1, 1]) B.box(MT.metal, s * 1.5, 1.3, 0, 0.08, 1.2, 0.08, { cast: false });
    B.collider(0, 1.2, 0, 17.5, 2.4, 0.7, { walkable: false }); }
  B.chunkOverride = 'otend'; const q = way.point(way.len - 14); B.setFrame(q.x, 0, q.z, Math.atan2(q.tx, q.tz)); for (let i = -2; i <= 2; i++) { B.box(i % 2 ? MT.red : MT.white, i * 1.6, 0.75, 0, 1.5, 0.25, 0.15); B.box(MT.metal, i * 1.6, 0.35, 0, 0.1, 0.7, 0.5, { cast: false }); } B.collider(0, 1, 0, 8, 2, 1, { walkable: false });
  B.chunkOverride = null; B.setFrame(0, 0, 0, 0);
}

// ------------------------------------------------------------------ the market --
// its own directions: -z on along the road, +x to the right; the streets 9 m wide with room to park at their sides
function market(B, R) {
  const way = G.terrain.way, q = way.point(way.cross), rot = Math.atan2(-q.tx, -q.tz), [CX, CZ] = [q.x, q.z], lay = (x, z, r = 0) => { B.setFrame(CX, 0, CZ, rot); const p = B.toWorld(x, 0, z); B.setFrame(p[0], 0, p[2], rot + r); };
  const pave = MT.concrete, kerb = [MT.red, MT.white];
  B.chunkOverride = 'mk0'; lay(0, 0);
  B.box(MT.asphalt, 0, 0.018, 0, 114, 0.05, 14.2, { cast: false }); B.box(MT.asphalt, 0, 0, -12, 14.9, 0.05, 166, { cast: false }); // the street across, and where one parks
  for (const a of [-1, 1]) for (let x = 12; x < 56; x += 5) B.box(MT.white, a * x, 0.045, 0, 2.2, 0.012, 0.12, { cast: false });
  for (const a of [-1, 1]) for (let i = 0; i < 7; i++) { B.box(MT.white, -3.6 + i * 1.2, 0.05, a * 7.4, 0.6, 0.012, 2.6, { cast: false }); B.box(MT.white, a * 7.4, 0.05, -3.6 + i * 1.2, 2.6, 0.012, 0.6, { cast: false }); }
  for (const a of [-1, 1]) for (const b of [-1, 1]) { // the four blocks: paved, raised at their edges, red and white along the corner
    const far = b < 0 ? 92 : 68, zc = b * (7 + far) / 2, zl = far - 7;
    B.box(pave, a * 32.2, 0.07, zc, 49.6, 0.14, zl, { collide: true, tag: 'floor', cast: false });
    for (let i = 0; i < 9; i++) { B.box(kerb[i % 2], a * 7.38, 0.08, b * (7.6 + i * 1.2), 0.16, 0.17, 1.2, { cast: false }); B.box(kerb[i % 2], a * (7.9 + i * 1.2), 0.08, b * 6.98, 1.2, 0.17, 0.16, { cast: false }); }
  }
  // ---- a house with a shop below (w wide, 10 deep, n storeys), its front (local +z) at 0
  let chunk = 0;
  const shop = (x, z, r, w, n, wall, trim, o = {}) => {
    B.chunkOverride = 'mk' + (1 + (chunk++ >> 2)); lay(x, z, r);
    { const c = B.toWorld(0, 0, -(o.deep || 10) / 2), a = B.frame.rot; G.world.map.blocks.push({ x: c[0], z: c[2], hx: w / 2 - 0.2, d: o.deep || 10, c: Math.cos(a), s: Math.sin(a), color: n > 2 ? '#c7b299' : '#d8c8a8' }); }
    const H = 3.25, h = n * H + 0.35, y0 = 0.14, D = o.deep || 10; B.box(wall, 0, y0 + h / 2, -D / 2, w - 0.06, h, D, { collide: 'wall' });
    B.box(trim, 0, y0 + h + 0.06, -D / 2, w + 0.1, 0.16, D + 0.3, { cast: false });
    // below: folding doors of steel, shut or open upon the goods
    const open = o.open, door = o.door || MT.metal; B.box(MT.darkHole, 0, y0 + 1.35, 0.02, w - 0.7, 2.6, 0.04, { cast: false });
    if (!open) { B.box(door, 0, y0 + 1.35, 0.06, w - 0.8, 2.55, 0.05, { cast: false }); for (let i = 1; i < (w - 0.8) / 0.55; i++) B.box(MT.darkGray, -(w - 0.8) / 2 + i * 0.55, y0 + 1.35, 0.09, 0.03, 2.5, 0.02, { cast: false }); } else { for (const a of [-1, 1]) B.box(door, a * (w / 2 - 0.75), y0 + 1.35, 0.08, 0.7, 2.55, 0.07, { cast: false }); productShelf(B, -0.6, y0, 0.3, 0, 1.6); B.box(MT.wood, 1.0, y0 + 0.45, 0.45, 1.1, 0.9, 0.6, { collide: true }); }
    // an awning on rods, its board over it
    B.geo(o.awning || MT.awningBlue, beamGeo([0, y0 + 3.05, 0], [0, y0 + 2.62, 1.9], w - 0.2, 0.05), {}); if (o.name) { const e = n > 1 ? 1.06 : 0.12; B.box(MT.white, 0, y0 + 3.42, e, w - 0.8, 0.62, 0.06, { cast: false }); sign(B, 0, y0 + 3.42, e + 0.04, w - 0.9, 0.56, o.name, o.ink || { bg: '#f6f4ec', fg: '#1b4fa0' }); }
    for (let f = 1; f < n; f++) { // above: a balcony with its rail, windows behind
      const y = y0 + f * H + 0.35; B.box(trim, 0, y - 0.06, 0.45, w - 0.06, 0.14, 1.1);
      if (o.arch) { for (const a of [-1, 0, 1]) { const u = a * (w / 2 - 0.3); B.box(MT.white, u, y + 1.35, 0.9, 0.2, 2.6, 0.2, { cast: false }); if (a < 1) { const m = u + (w / 2 - 0.3) / 2; for (const [e, g] of [[0.38, 2.55], [0.26, 2.42], [0.12, 2.25]]) for (const k of [-1, 1]) B.box(MT.white, m + k * (w / 4 - 0.15 - e * 0.5 + 0.02), y + g, 0.9, e, 0.15, 0.12, { cast: false }); } } B.box(MT.white, 0, y + 2.75, 0.9, w - 0.1, 0.28, 0.2, { cast: false }); }
      for (let i = 0; i <= Math.round(w / 0.42); i++) B.cylinder(o.rail || MT.white, -w / 2 + 0.16 + i * (w - 0.32) / Math.round(w / 0.42), y + 0.4, 0.92, 0.05, 0.07, 0.72, 6, { cast: false }); B.box(trim, 0, y + 0.8, 0.92, w - 0.1, 0.09, 0.16, { cast: false });
      for (const a of w > 5 ? [-0.27, 0.27] : [0]) { B.box(MT.white, a * w, y + 1.45, 0.03, 1.5, 1.5, 0.05, { cast: false }); B.box(MT.glassDoor, a * w, y + 1.45, 0.06, 1.34, 1.34, 0.03, { cast: false }); B.box(MT.white, a * w, y + 1.45, 0.08, 0.05, 1.36, 0.02, { cast: false }); }
    }
    if (o.stain) for (let i = 0; i < 5; i++) B.box(MT.concreteDark, R.range(-w / 2 + 0.3, w / 2 - 0.3), y0 + h - R.range(0.5, 1.3), 0.012, R.range(0.1, 0.4), R.range(0.8, 2), 0.02, { cast: false });
  };
  const sky = M('mkSky', { color: 0x7fb6e6, rough: 0.9 }), cream = M('mkCream', { color: 0xf3e3bd, rough: 0.9 }), mint = M('mkMint', { color: 0x8fcfb4, rough: 0.9 }), peach = M('mkPeach', { color: 0xf0a36a, rough: 0.9 }), lilac = M('mkLilac', { color: 0xcaa6d8, rough: 0.9 }), old = M('mkOld', { map: undefined, color: 0xb3ada0, rough: 0.95 }), navy = M('mkNavy', { color: 0x2c4f9e, rough: 0.7 });
  const rust = MT.roofRust, E = Math.PI;
  // along the street across, to the right: both sides
  [[sky, 2, 'ร้านขายของชำ', { open: true, rail: navy }], [cream, 2, 'ผ้าม่าน มุ้งลวด', { arch: true, rail: navy }], [mint, 2, 'เสริมสวย', {}], [peach, 3, 'อุปกรณ์การเรียน', { open: true }], [old, 3, null, { stain: true }], [cream, 2, 'ร้านยา', { open: true }], [sky, 2, null, {}], [lilac, 2, 'ตัดผม', {}]].forEach(([m, n, name, o], i) => shop(12.2 + i * 5.6, -9.3, 0, 5.5, n, m, i % 2 ? MT.white : cream, { name, awning: [MT.awningBlue, rust, MT.awningRed][i % 3], ...o }));
  [[MT.white, 1, 'ร้านสะดวกซื้อ', { open: true, w: 9, ink: { bg: '#1f8f6a', fg: '#ffffff' }, awning: MT.roofWhite }], [old, 4, null, { stain: true, arch: false }], [old, 4, 'หอพักรายเดือน', { stain: true }], [peach, 2, 'ร้านทอง', { ink: { bg: '#c0281f', fg: '#ffe26a' } }], [mint, 2, null, {}], [cream, 3, 'เครื่องใช้ไฟฟ้า', { open: true }], [sky, 2, null, {}]].reduce((x, [m, n, name, o], i) => { const w = o.w || 5.5; shop(x + w / 2, 9.3, E, w, n, m, MT.white, { name, awning: [rust, MT.awningBlue, MT.awningRed][i % 3], ...o }); return x + w + 0.1; }, 9.5);
  // the corner opposite, three storeys in blue and pink with the flag, and the open sheds beyond it
  shop(-13.4, 9.3, E, 7.6, 3, sky, lilac, { name: 'ร้านกาแฟโบราณ', open: true, rail: MT.white }); shop(-19.9, 9.3, E, 5.2, 3, lilac, cream, { rail: navy });
  B.box(MT.steel, 2.9, 4.2, 1.6, 0.05, 2.2, 0.05, { cast: false }); B.plane(MT.flagTex, 3.5, 4.85, 1.6, 1.15, 0.76);
  B.chunkOverride = 'mkshed'; for (const x of [-29, -37, -45]) { lay(x, 13.5, E); for (const a of [-1, 1]) for (const b of [-1, 1]) B.box(MT.woodDark, a * 3.5, 1.5, b * 2.6, 0.16, 3, 0.16, { collide: 'wall' }); B.geo(rust, gableRoofGeo(8, 6.6, 1.1, 1.5), { lx: 0, ly: 3, lz: 0 }); for (const b of [-1, 1]) { B.box(MT.wood, 0, 0.9, b * 1.2, 5.6, 0.08, 1, { collide: true }); for (let i = 0; i < 6; i++) B.box([MT.greenDark, MT.red, MT.yellow, MT.orange, MT.potGreen, MT.pink][(i + (b > 0 ? 2 : 0)) % 6], -2.3 + i * 0.92, 1.04, b * 1.2, 0.66, 0.2, 0.7, { cast: false }); } }
  // to the left along that street: three more
  [[mint, 2, 'ร้านข้าวต้ม', { open: true }], [cream, 2, null, { arch: true }], [old, 2, 'รับซื้อยางพารา', { stain: true }], [peach, 2, null, {}], [sky, 2, 'โทรศัพท์มือถือ', {}]].forEach(([m, n, name, o], i) => shop(-27.5 - i * 5.6, -9.3, 0, 5.5, n, m, MT.white, { name, awning: [MT.awningRed, MT.awningBlue, rust][i % 3], ...o }));
  // back along the road by which one comes
  [[cream, 2, 'วัสดุก่อสร้าง', { open: true }], [sky, 2, null, {}], [old, 2, 'ร้านถ่ายรูป', { stain: true }], [mint, 2, null, { arch: true }]].forEach(([m, n, name, o], i) => { shop(9.3, 27 + i * 5.6, -E / 2, 5.5, n, m, MT.white, { name, awning: i % 2 ? rust : MT.awningBlue, ...o }); if (i) shop(-9.3, 24 + i * 5.6, E / 2, 5.5, n === 2 ? 1 : 2, [peach, old, sky, cream][i], MT.white, { awning: MT.awningRed, name: i === 2 ? 'ก๋วยเตี๋ยว' : null }); });
  // on past the crossroads, to the right: a low row behind a red awning
  for (let i = 0; i < 6; i++) shop(9.3, -25 - i * 5.6, -E / 2, 5.5, 1, i % 2 ? old : cream, MT.roofGray, { awning: i < 3 ? MT.awningRed : rust, name: i === 1 ? 'ร้านตัดเย็บเสื้อผ้า' : i === 4 ? 'เครื่องเขียน' : null, deep: 8 });
  // ---- and to the left the market row: one roof, four stalls that are open (farm.js), the others shut
  B.chunkOverride = 'mkrow'; const n = 8, w = 5.2, len = n * w;
  const X = (i) => -len / 2 + w / 2 + i * w; lay(-9.3, -9.8 - len / 2, E / 2); // local: front +z
  B.box(MT.concreteDark, 0, 0.09, -4, len, 0.2, 8, { collide: true, tag: 'floor', cast: false }); B.box(old, 0, 1.7, -8, len, 3.2, 0.2, { collide: 'wall' });
  for (let i = 0; i <= n; i++) B.box(i % 2 ? cream : old, len / 2 - i * w, 1.7, -4, 0.2, 3.2, 8, { collide: 'wall' });
  B.geo(rust, beamGeo([0, 4.2, -8.6], [0, 3.35, 0.4], len + 0.8, 0.1), {});
  const facing = rot + E / 2, sells = G.world.spots.market = {};
  for (let i = 0; i < n; i++) { const x = X(i); B.geo([MT.awningBlue, MT.awningRed, MT.awningBlue, rust][i % 4], beamGeo([x, 3.15, 0], [x, 2.66, 2.1], w - 0.15, 0.05), {});
    if (i > 3) { B.box(MT.metal, x, 1.5, -0.1, w - 0.3, 2.7, 0.06, { collide: 'wall' }); for (let k = 1; k < 9; k++) B.box(MT.darkGray, x - w / 2 + 0.2 + k * 0.53, 1.5, -0.06, 0.03, 2.6, 0.02, { cast: false }); continue; }
    const kind = ['bait', 'seed', 'hen', 'fruit'][i]; // a table across the front with a way in beside it, the goods on and behind it
    B.box(MT.white, x, 2.98, 2.1, w - 1, 0.56, 0.05, { cast: false }); sign(B, x, 2.98, 2.14, w - 1.1, 0.5, ['เหยื่อตกปลา', 'เมล็ดพันธุ์ ปุ๋ย', 'ไก่ไข่ อาหารไก่', 'รับซื้อ ทุเรียน เงาะ มังคุด'][i], { bg: ['#14506e', '#2f6b34', '#b4541c', '#7a1f4a'][i], fg: '#ffffff' });
    B.box(MT.wood, x - 0.3, 0.95, -0.6, 3.6, 0.08, 0.95, { collide: true }); B.box(MT.fabricGreen, x - 0.3, 0.6, -0.14, 3.6, 0.66, 0.03, { cast: false }); for (const a of [-1, 1]) B.box(MT.woodDark, x - 0.3 + a * 1.7, 0.55, -0.9, 0.1, 0.75, 0.1, { cast: false });
    if (kind === 'bait') { for (let k = 0; k < 5; k++) { B.cylinder([MT.red, MT.blue, MT.greenDark][k % 3], x - 1.7 + k * 0.7, 1.13, -0.6, 0.22, 0.17, 0.28, 12, { cast: false }); B.cylinder(MT.woodDark, x - 1.7 + k * 0.7, 1.26, -0.6, 0.19, 0.19, 0.03, 12, { cast: false }); } for (let k = 0; k < 6; k++) B.geo(MT.wood, beamGeo([x - 1.9 + k * 0.5, 0.2, -7.6], [x - 1.8 + k * 0.5, 2.9, -7.85], 0.035, 0.035), { cast: false }); fridge(B, x + 1.9, 0.19, -7.2, 0); }
    if (kind === 'seed') { const c = [0x9aa83a, 0xd8352a, 0x4b1d3f].map((v, k) => M('mkFruit' + k, { color: v, rough: 0.7 })); for (let k = 0; k < 3; k++) { B.box(MT.wood, x - 1.5 + k * 1.2, 1.1, -0.6, 0.95, 0.2, 0.75, { cast: false }); for (let j = 0; j < 6; j++) B.cylinder(c[k], x - 1.8 + k * 1.2 + (j % 3) * 0.3, 1.27, -0.77 + (j > 2 ? 0.34 : 0), 0.12, 0.12, 0.2, 8, { cast: false }); } for (let k = 0; k < 6; k++) B.box(k % 2 ? MT.white : MT.yellow, x - 1.6 + (k % 3) * 0.95, 0.4 + Math.floor(k / 3) * 0.34, -7.2, 0.85, 0.32, 0.6, { collide: k < 3 }); }
    if (kind === 'hen') { const c = [0xb5622d, 0xf1ece0, 0xb5622d].map((v, k) => M('mkHen' + (k % 2), { color: v, rough: 0.9 })); for (let k = 0; k < 3; k++) { const u = x - 1.5 + k * 1.2; B.box(MT.wood, u, 1.02, -0.6, 1.05, 0.05, 0.8, { cast: false }); for (let j = 0; j < 7; j++) for (const b of [-0.38, 0.38]) B.box(MT.wood, u - 0.48 + j * 0.16, 1.3, -0.6 + b, 0.025, 0.55, 0.025, { cast: false }); B.box(MT.wood, u, 1.58, -0.6, 1.05, 0.04, 0.8, { cast: false }); B.box(c[k], u, 1.2, -0.6, 0.26, 0.24, 0.4, { cast: false }); B.box(c[k], u, 1.38, -0.44, 0.13, 0.17, 0.13, { cast: false }); B.box(MT.red, u, 1.49, -0.44, 0.03, 0.06, 0.1, { cast: false }); } for (let k = 0; k < 4; k++) B.box(MT.orange, x - 1.4 + k * 0.9, 0.42, -7.2, 0.8, 0.42, 0.6, { collide: true }); }
    if (kind === 'fruit') { // heaps of them on the table and in baskets on the floor, and the scales
      const c = [0x8f9a3a, 0xd23a2c, 0x4a1f3c].map((v, q) => M('mkHeap' + q, { color: v, rough: 0.75 }));
      for (let q = 0; q < 3; q++) { const u = x - 1.55 + q * 0.95, r = [0.15, 0.06, 0.065][q], g = q ? 4 : 2; for (let y = 0; y < (q ? 3 : 2); y++) for (let a = 0; a < g - y; a++) for (let b = 0; b < g - y; b++) { const o = (g - 1 - y) / 2; B.cylinder(c[q], u + (a - o) * r * 2.05, 0.99 + r + y * r * 1.7, -0.6 + (b - o) * r * 2.05, r * 0.75, r * 0.75, r * 1.9, 8, { cast: false }); } }
      B.box(MT.steel, x + 1.25, 1.06, -0.6, 0.42, 0.14, 0.4, { cast: false }); B.cylinder(MT.metal, x + 1.25, 1.2, -0.6, 0.24, 0.17, 0.06, 16, { cast: false }); B.cylinder(MT.white, x + 1.25, 1.08, -0.38, 0.1, 0.1, 0.03, 16, { cast: false });
      for (let q = 0; q < 4; q++) { const u = x - 1.9 + q * 1.1; B.cylinder(MT.wood, u, 0.36, -7.2, 0.4, 0.3, 0.42, 14, { cast: false }); B.cylinder(c[q % 3], u, 0.6, -7.2, 0.3, 0.36, 0.12, 12, { cast: false }); }
    }
    sells[kind] = [...B.toWorld(x - 0.3, 0.19, -1.7), facing];
  }
  // ---- carts and tables on the pavement, people's pots, the trucks at the kerb
  B.chunkOverride = 'mkbits';
  for (const [x, z, r, m] of [[8.3, -22, -E / 2, MT.red], [-8.4, 30, E / 2, MT.blue], [30, -8.1, 0, MT.greenDark], [-24, -8.2, 0, MT.red]]) { lay(x, z, r); B.box(MT.steel, 0, 0.95, 0, 1.7, 0.5, 0.7, { collide: true }); B.box(MT.glass, 0, 1.5, 0, 1.6, 0.6, 0.6, { cast: false }); for (const a of [-1, 1]) for (const b of [-1, 1]) B.box(MT.steel, a * 0.8, 1.5, b * 0.3, 0.04, 1.2, 0.04, { cast: false }); B.box(m, 0, 2.14, 0, 2.1, 0.07, 1.3); for (const a of [-1, 1]) { const g = new THREE.CylinderGeometry(0.3, 0.3, 0.06, 14); g.rotateX(E / 2); B.geo(MT.black, g, { lx: a * 0.55, ly: 0.44, lz: 0.38, cast: false }); } }
  for (const [x, z] of [[9.0, -46], [20, 8.4], [-10, 41], [40, -8.2], [-34, -8.3]]) { lay(x, z); pottedPlant(B, 0, 0.14, 0); }
  // ---- lights: four posts with signals, strings of bulbs across the street, the lamps
  B.chunkOverride = 'mklights';
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { lay(a * 8.1, b * 8, [E / 2, 0, -E / 2, E][0]); B.box(MT.darkGray, 0, 2.2, 0, 0.12, 4.4, 0.12, { collide: 'wall' }); lay(a * 8.1, b * 8, b > 0 ? 0 : E); B.box(MT.black, 0, 3.9, 0.12, 0.34, 1.0, 0.22, { cast: false }); [M('mkR', { color: 0x5a1512 }), M('mkY', { color: 0x5c4a12 }), M('mkG', { color: 0x25d366, emissive: 0x25d366, emissiveIntensity: 0.8, keep: true })].forEach((m, i) => B.box(m, 0, 4.2 - i * 0.3, 0.24, 0.2, 0.2, 0.03, { cast: false })); }
  for (const z of [-16, -28, -40, -52]) { lay(0, z); for (const a of [-1, 1]) { B.box(MT.metal, a * 7.5, 2.7, 0, 0.08, 5.4, 0.08, { collide: 'wall' }); B.geo(MT.black, beamGeo([a * 7.5, 5.3, 0], [0, 4.6, 0], 0.025, 0.025), { cast: false }); for (let i = 0; i < 5; i++) B.box(MT.lampOn, a * (1 + i * 1.5), 4.6 + (1 + i * 1.5) / 7.5 * 0.7 - 0.09, 0, 0.1, 0.13, 0.1, { cast: false }); } }
  for (const [x, z] of [[-8.3, -22], [8.3, -34], [-8.3, 20], [8.3, 46], [34, 8.4], [-34, 8.4]]) { lay(x, z); B.box(MT.concrete, 0, 3.6, 0, 0.2, 7.2, 0.2, { collide: 'wall' }); const inX = Math.abs(x) < 9, d = inX ? -Math.sign(x) : 0, e = inX ? 0 : -Math.sign(z); B.box(MT.metal, d * 0.9, 7.1, e * 0.9, inX ? 1.9 : 0.07, 0.07, inX ? 0.07 : 1.9, { cast: false }); B.box(MT.lampOn, d * 1.8, 7.04, e * 1.8, 0.44, 0.08, 0.44, { cast: false }); G.world.lamps.push([...B.toWorld(d * 1.8, 6.9, e * 1.8), 1]); }
  // ---- barriers: this is as far as it goes
  B.chunkOverride = 'mkend'; for (const [x, z, r] of [[56, 0, E / 2], [-56, 0, E / 2]]) { lay(x, z, r); for (let i = -4; i <= 4; i++) { B.box(i % 2 ? MT.red : MT.white, i * 1.6, 0.6, 0, 1.5, 0.25, 0.15); B.box(MT.metal, i * 1.6, 0.3, 0, 0.1, 0.6, 0.5, { cast: false }); } B.collider(0, 1, 0, 15, 2, 1, { walkable: false }); }
  B.chunkOverride = null;
  // ---- ลุงอูด's truck at the kerb before the stalls
  B.setFrame(CX, 0, CZ, rot); const t = B.toWorld(-5.8, 0, -31); stop(B, 'market', 'ตลาดทานพอ', 'ไปตลาดทานพอ', t[0], t[2], rot + E);
  B.setFrame(0, 0, 0, 0);
}

// ---- what grows along it
export function tanphoTrees(veg) {
  const R = rng(91), way = G.terrain.way, solid = [];
  const put = (k, s, o, c = 1) => { const q = way.point(s, o); if (Math.abs(way.at(q.x, q.z)?.o ?? 0) > 10.5) veg.add(k, q.x, q.z, c * R.range(0.85, 1.15)); };
  const rows = (k, s0, s1, os, step, c = 1, skip = []) => { for (let s = s0; s < s1; s += step) for (const o of os) if (!skip.some(([a, b, side]) => s > a && s < b && (!side || side === Math.sign(o)))) put(k, s + R.range(-1, 1), o + R.range(-1, 1), c); };
  const gaps = [...HOMES.map(([s, o]) => [s - 15, s + 15, Math.sign(o)]), ...STALLS.map((s) => [s - 12, s + 12, 1]), [ROW - 18, ROW + 18, -1], [GARAGE - 18, GARAGE + 18, 1], [RAIL - 26, RAIL + 26]], end = way.cross - 84;
  rows('rubber', 60, 270, [22, 29, 36], 8, 1); for (const s of [40, 120, 210]) put('palm', s, -26 - (s % 7)); rows('bush', 30, 270, [-11, 11], 19, 0.7);
  rows('rubber', 270, 385, [-15, -22, 16, 23], 8, 1); rows('banana', 385, 455, [-13, -17], 7, 1, gaps); rows('round', 385, 520, [17, 26], 11, 1, gaps);
  rows('rubber', 455, 600, [-14, -21, -28], 7.5, 1, gaps); rows('bush', 455, 660, [12, 18], 12, 0.8, gaps); rows('rubber', 470, 660, [32], 9);
  rows('palm', 600, 730, [-15, -24, -33], 10, 0.8, gaps); rows('round', 600, 790, [14, 25], 13, 0.8, gaps); rows('bush', 600, 790, [-10.8, 11.5], 21, 0.8, gaps);
  rows('round', 720, end, [-16, -25, 17, 26], 12, 1, gaps); rows('palm', 720, end, [-33, 34], 21, 1, gaps); rows('bush', 780, end, [-11, 12], 15, 0.8, gaps);
  // ... and past the market
  const c = way.cross, far = [...OUT.map(([s, o]) => [c + s - 15, c + s + 15, Math.sign(o)]), [way.brook - 12, way.brook + 12], [c + 548, c + 572, -1]], last = way.home - 92;
  rows('round', c + 128, c + 290, [-14, -23, 15, 24], 11, 1, far); rows('banana', c + 150, c + 290, [-11, 33], 9, 1, far);
  rows('palm', c + 312, c + 420, [-15, -25, -35, 16, 26], 10.5, 0.85, far); rows('bush', c + 130, last, [-11, 11.5], 17, 0.75, far);
  rows('rubber', c + 420, last, [-15, -22, -29, 16, 23, 30], 7.5, 1, far); rows('rubber', c + 128, last, [-44, 44], 9, 1, far); rows('round', way.home + 66, way.len - 6, [-11, 12], 10, 1);
  return solid;
}
