// โรงเรียนวัดไม้เรียง, the primary school across the road (user). Nobody can go in yet: both
// gates are shut, ครูหมี stands in front of the main one, and the fence goes all the way round.
// What is seen from the road follows Google Street View: a low blue wall with yellow posts and
// steel rails on top of a green bank, the long blue building with its open ground floor, the
// row of slim ashoka trees, and in the east the black name board with its gold letters between
// blue pillars. The rest, behind, is from the satellite image (docs/RESEARCH.md).
import * as THREE from 'three';
import { G } from '../core/game.js';
import { rng } from '../core/util.js';
import { gableRoofGeo, beamGeo } from './builder.js';
import { MT, signMat, texMat, fenceRun, goal } from './props.js';
import { texFromCanvas } from './textures.js';

const OFF = 10.6; // from the middle of the road to the wall on top of the bank
const EAST = 321.5, SOUTH = 104;
const GATE = [303.2, 22.4], OPEN = 2.8; // the main gate, and half its width

// Where everything is, once the road is known. `at(u, v)`: u metres to the right of the west
// gate's middle as you leave the school (along the road, eastwards), v metres into the school.
export function watPlan(road) {
  const { roadAt, roadNearest, roadZAt } = road, s0 = roadNearest(127, roadZAt(127)).s, p = roadAt(s0), n = [-p.tz, p.tx], FAR = 14;
  const g = [p.x + n[0] * FAR, p.z + n[1] * FAR], at = (u, v) => [g[0] + p.tx * u + n[0] * v, g[1] + p.tz * u + n[1] * v];
  const along = (s, off = OFF) => { const q = roadAt(s); return [q.x - q.tz * off, q.z + q.tx * off]; }, sAt = (x) => roadNearest(x, roadZAt(x)).s;
  const front = [at(3.3, 0), at(6.4, -1.1)];
  for (let s = s0 + 11; ; s += 3) { const q = along(s); if (q[0] > 287) break; front.push(q); }
  front.push([288.9, 23.6], [291.4, 27.6]); // (the name board stands back from the road)
  return {
    rot: 0, gate: GATE, back: { gate: g, rot: Math.atan2(-p.tz, p.tx) }, at, front,
    west: [at(-3.3, 0), at(-6.4, 0.4), [138.5, 70], [146, 84], [147, SOUTH]], south: [[147, SOUTH], [EAST, SOUTH]],
    corner: [[GATE[0] + OPEN + 0.45, GATE[1]], [312, 22.6], [EAST, 23]], east: [[EAST, 23], [EAST, 47], [EAST, SOUTH]],
    poly: [...front, [298.8, 27.6], [300, 22.4], [EAST, 23], [EAST, SOUTH], [147, SOUTH], [146, 84], [138.5, 70], at(-6.4, 0.4)],
    post: [GATE[0] + 1.5, GATE[1] - 1.9, Math.PI], apron: [GATE[0], GATE[1] - 2.6], home: [326.5, 27],
    path: [168, 198, 228, 256, 282].map((x) => along(sAt(x), 6.4)), cross: sAt(294),
    verge: [284, 291, 298, 305, 312, 319, 325, 331].map((x) => along(sAt(x), 6))
  };
}

// The grounds in terraces: from the west gate up to the hall, up again to the long blue
// building, and down to the court and the main gate, which are nearly level with the road.
export function watPads(TR, slope, { roadZAt }) {
  const FRONT = [[142, 166, -7.4, -3.5], [166, 191, -3.5, -3.5], [191, 199, -3.5, -0.9], [199, 259, -0.9, -0.9], [259, 265, -0.9, -3.0], [265, 322, -3.0, -3.1]];
  const BACK = [[148, 160, -5.6, -5.6], [160, 173, -5.6, -0.9], [173, 259, -0.9, -0.9], [259, 265, -0.9, -3], [265, 322, -3, -3.1]];
  const strips = (L, z0, z1, f) => { for (const [a, b, h, h1] of L) slope('x', a, b, (z0 + z1) / 2, (z1 - z0) / 2, h, h1, f); };
  strips(BACK, 58, 104, 11); strips(FRONT, 40, 50, 9); strips(BACK, 58, 104, 2.5);
  for (const [a, b, h, h1] of FRONT) { // right up to the wall, whose line bends with the road
    const n = Math.ceil((b - a) / 8), q = (i) => a + (b - a) * i / n, y = (i) => h + (h1 - h) * i / n;
    for (let i = 0; i < n; i++) { const z = Math.min(26, Math.max(roadZAt(q(i)), roadZAt(q(i + 1))) + (a >= 265 ? 8.6 : 9.7)); slope('x', q(i), q(i + 1), (z + 50) / 2, (50 - z) / 2, y(i), y(i + 1), 3.6); }
  }
  slope('z', 23, 104, 327.4, 2.6, -4, -4.9, 3); // the lane to the temple
  TR.green = (x, z) => x > 136 && x < 326 && z < 118; // (grass on its banks, however steep)
}

// One building: a plinth, painted walls with windows, a walk with posts along one side and a
// long gable roof. `open`: only posts, `half`: with a low wall between them. `lean`: a lower
// roof in front, over the walk, with clear sheets let into it.
function block(B, o) {
  const { w, d, wall = MT.watWin, band = MT.watGold, roof = MT.roofBlue, rise = 1.5, side = 1, walk = 0, lean = null, bay = 4 } = o, H = 3.1, P = 0.3, top = P + H;
  B.setFrame(o.x, 0, o.z, o.rot || 0);
  B.chunkOverride = 'wmr' + (o.k ?? '');
  const drop = B.fitGround(w / 2 + 0.3, d / 2 + walk);
  G.world.buildings.push({ id: 'wmr', name: 'โรงเรียนวัดไม้เรียง', x: o.x, z: o.z, rot: o.rot || 0, hx: w / 2, hz: d / 2, floors: 1, color: o.color || '#5f7fd6', rooms: [] });
  B.footing(MT.concreteDark, w / 2 + 0.3, d / 2 + walk + 0.1, drop);
  B.box(MT.concreteDark, 0, P / 2, side * walk / 2, w + 0.5, P, d + walk + 0.3, { collide: true });
  if (o.open) {
    const n = Math.max(1, Math.round(w / 4));
    for (let i = 0; i <= n; i++) for (const s of [-1, 1]) B.box(MT.watGold, -w / 2 + 0.12 + (i / n) * (w - 0.24), P + H / 2, s * (d / 2 - 0.12), 0.2, H, 0.2, { cast: true });
    if (o.half) for (const s of [-1, 1]) { B.box(MT.watSky, 0, P + 0.45, s * (d / 2 - 0.12), w - 0.3, 0.9, 0.12, { cast: false }); B.box(MT.watSky, s * (w / 2 - 0.12), P + 0.45, 0, 0.12, 0.9, d - 0.3, { cast: false }); }
  } else {
    const n = Math.max(1, Math.round(w / bay)), f = side * (d / 2 + 0.025);
    B.box(wall, 0, P + H / 2, 0, w, H, d, { collide: 'wall', cast: true, uv: [w / n, H] });
    B.box(band, 0, P + 0.22, 0, w + 0.03, 0.44, d + 0.03, { cast: false });
    if (walk) for (let i = 0; i < n; i += 2) B.box(MT.white, -w / 2 + (i + 0.5) * (w / n) - w / n * 0.42, P + 1.03, f, 0.86, 2.06, 0.05, { cast: false });
    if (walk) for (let i = 0; i <= n; i++) B.box(MT.watGold, -w / 2 + 0.12 + (i / n) * (w - 0.24), P + (lean ? 2.5 : H) / 2, side * (d / 2 + walk - 0.15), 0.22, lean ? 2.5 : H, 0.22, { cast: true });
  }
  const over = lean ? 0 : walk;
  B.geo(roof, gableRoofGeo(w + 1.0, d + over + 1.2, rise, 1.6), { lx: 0, ly: top, lz: side * over / 2, cast: true });
  for (const s of [-1, 1]) B.box(MT.white, s * (w / 2 + 0.42), top + 0.02, side * over / 2, 0.06, 0.16, d + over + 1.1);
  if (lean) {
    const y0 = P + H - 0.35, y1 = P + 2.55, L = walk + 0.6;
    sheet(B, lean, 0, w + 0.6, side * (d / 2), y0, side * (d / 2 + L), y1);
    for (let x = -w / 2 + 3; x < w / 2; x += 5.6) sheet(B, MT.roofWhite, x, 1.1, side * (d / 2), y0 + 0.03, side * (d / 2 + L), y1 + 0.03);
    B.box(MT.white, 0, y1 - 0.1, side * (d / 2 + walk), w, 0.14, 0.12);
  }
  B.chunkOverride = null;
}

// A sheet of corrugated roof, wd wide in x, from (z0, y0) down to (z1, y1)
export function sheet(B, m, x, wd, z0, y0, z1, y1) {
  const g = beamGeo([0, y0, z0], [0, y1, z1], wd, 0.05), uv = g.attributes.uv, L = Math.abs(z1 - z0);
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * wd / 1.6, uv.getY(i) * L / 1.6);
  B.geo(m, g, { lx: x, ly: 0, lz: 0, cast: true });
}

// The long blue building beside the road: classrooms upstairs behind rows of louvres, the
// ground floor open on yellow posts, an orange-edged roof over the side to the road.
function frontBuilding(B) {
  const w = 38, d = 8.6, A = 2.9, H = 3.2, P = 0.2, n = 8, f = -d / 2;
  B.setFrame(218, 0, 40.4, 0.05); B.chunkOverride = 'wmrF';
  const drop = B.fitGround(w / 2 + 0.4, d / 2 + 2.8);
  G.world.buildings.push({ id: 'wmr', name: 'โรงเรียนวัดไม้เรียง', x: 218, z: 40.4, rot: 0.05, hx: w / 2, hz: d / 2 + 1, floors: 2, color: '#2f86dc', rooms: [] });
  B.footing(MT.concreteDark, w / 2 + 0.3, d / 2 + 0.2, drop);
  B.box(MT.concrete, 0, P / 2, 0, w + 0.6, P, d + 0.4, { collide: true });
  for (let i = 0; i <= n; i++) {
    const x = -w / 2 + 0.2 + i * (w - 0.4) / n;
    for (const z of [f + 0.18, 0.6, -f - 0.18]) B.box(MT.watGold, x, P + A / 2, z, 0.36, A, 0.36, { cast: true });
    if (i < n) B.cylinder(MT.metal, x + 2.3, P + 1.18, f - 2.4, 0.045, 0.045, 2.4, 7, { cast: true });
  }
  B.box(MT.watGold, w / 2 - 2.4, P + A / 2, 0.4, 4.6, A, d - 1.2, { cast: true }); // the store at the east end
  B.box(MT.watGold, -w / 2 + 3.6, P + 0.5, 1.4, 6, 1, 0.14, { cast: false });
  for (let i = 1; i < 6; i++) { B.box(MT.wood, -w / 2 + 3 + i * 4.75, P + 0.72, 1.2, 2.2, 0.05, 0.8, { cast: false }); for (const s of [-1, 1]) B.box(MT.wood, -w / 2 + 3 + i * 4.75, P + 0.44, 1.2 + s * 0.75, 2.2, 0.05, 0.3, { cast: false }); }
  const y = P + A;
  B.box(MT.watBlue, 0, y + 0.12, 0, w + 0.02, 0.26, d + 0.02, { cast: true });
  B.box(MT.watBay, 0, y + 0.25 + H / 2, 0, w, H, d, { cast: true, uv: [w / n, H] });
  for (const s of [-1, 1]) { // the ends: pale, with a panel of yellow vent blocks
    B.box(MT.watSky, s * (w / 2 + 0.02), y + 0.25 + H / 2, 0, 0.06, H, d + 0.03, { cast: false });
    B.plane(MT.watVent, s * (w / 2 + 0.06), y + 1.75, 1.9, 2.1, 2.1, { rot: s * Math.PI / 2 });
  }
  // the roofs
  const top = y + 0.25 + H;
  B.geo(MT.roofAsb, gableRoofGeo(w + 2.2, d + 2.2, 1.55, 1.6), { lx: 0, ly: top - 0.05, lz: 0, cast: true });
  for (const s of [-1, 1]) for (const q of [-1, 1]) B.geo(MT.woodDark, beamGeo([s * (w / 2 + 1.1), top + 1.52, 0], [s * (w / 2 + 1.1), top - 0.06, q * (d / 2 + 1.12)], 0.06, 0.2), { lx: 0, ly: 0, lz: 0, cast: false });
  sheet(B, MT.roofAsb, -1.5, w + 4.6, f - 0.02, y + 0.06, f - 2.85, y - 0.62);
  B.box(MT.watRust, -1.5, y - 0.66, f - 2.86, w + 4.7, 0.2, 0.07, { cast: false });
  B.collider(0, P + 3.4, 0, w, 6.8, d, { walkable: false });
  B.chunkOverride = null;
}

// Too high to climb, whatever one stands on, and nothing to see of it
function bar(B, a, b) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / 6)), rot = Math.atan2(-(b[1] - a[1]), b[0] - a[0]);
  B.setFrame(0, 0, 0, 0);
  for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; B.collider(a[0] + (b[0] - a[0]) * t, 4, a[1] + (b[1] - a[1]) * t, L / n + 0.1, 14, 0.26, { rot, walkable: false, tag: 'bar' }); }
}

// One panel of the wall: a yellow foot, blue plaster, three steel rails, a yellow post with a
// cap at the end (and at the start of the first). It stands on the ground and goes down into it.
function panel(B, a, b, first) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]), rot = Math.atan2(-(b[1] - a[1]), b[0] - a[0]), T = G.terrain;
  B.setFrame((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2, rot);
  const g = B.frameGround(), ya = T.h(...a) - g, yb = T.h(...b) - g, lo = Math.min(ya, yb, 0) - 0.4, up = Math.max(ya, yb, 0);
  B.box(MT.watGold, 0, (lo + up + 0.26) / 2, 0, len + 0.02, up + 0.26 - lo, 0.2, { collide: 'wall', cast: false });
  B.box(MT.watWall, 0, up + 0.52, 0, len + 0.02, 0.52, 0.16, { collide: 'wall', cast: true });
  for (const y of [0.98, 1.2, 1.42]) B.box(MT.metal, 0, up + y, 0, len, 0.045, 0.045, { cast: false });
  for (const x of first ? [-len / 2, len / 2] : [len / 2]) {
    B.box(MT.watGold, x, (lo + up + 1.62) / 2, 0, 0.26, up + 1.62 - lo, 0.26, { cast: true });
    B.box(MT.watGold, x, up + 1.5, 0, 0.36, 0.1, 0.36, { cast: false }); B.box(MT.watGold, x, up + 1.66, 0, 0.34, 0.08, 0.34, { cast: false });
  }
}
const line = (p, step) => { const out = [p[0]]; for (let i = 1; i < p.length; i++) { const [a, b] = [p[i - 1], p[i]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)); for (let k = 1; k <= n; k++) out.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); } return out; };

// A gate pillar: blue on a yellow foot, with a stepped yellow cap (and a ball on it)
function pillar(B, x, z, w, h, ball) {
  B.box(MT.watWall, x, h / 2 - 0.3, z, w, h + 0.6, w, { collide: 'wall', cast: true });
  B.box(MT.watGold, x, 0.1, z, w + 0.06, 0.5, w + 0.06, { cast: false });
  B.box(MT.watGold, x, h + 0.06, z, w + 0.2, 0.16, w + 0.2, { cast: true }); B.box(MT.watGold, x, h + 0.2, z, w + 0.04, 0.14, w + 0.04, { cast: false }); B.box(MT.watGold, x, h + 0.31, z, w - 0.14, 0.1, w - 0.14, { cast: false });
  if (ball) { const g = new THREE.SphereGeometry(w * 0.27, 14, 10); B.geo(MT.gold, g, { lx: x, ly: h + 0.34 + w * 0.24, lz: z, cast: true }); }
}
// A steel gate on wheels, shut, with a chain and a padlock and a board on it. hw: half its length
function slidingGate(B, hw, z) {
  for (const y of [0.16, 0.95, 1.72]) B.box(MT.white, 0, y, z, hw * 2, 0.07, 0.06, { cast: true });
  for (let x = -hw + 0.1; x <= hw; x += 0.155) B.box(MT.white, x, 0.95, z, 0.028, 1.6, 0.028, { cast: false });
  for (const x of [-hw + 0.04, 0, hw - 0.04]) B.box(MT.white, x, 0.95, z, 0.08, 1.66, 0.08, { cast: false });
  B.box(MT.darkGray, 0, 0.03, z, hw * 2, 0.05, 0.1, { cast: false }); // its rail
  for (let k = 0; k < 7; k++) { const g = new THREE.TorusGeometry(0.045, 0.012, 5, 10); g.rotateY(k % 2 ? 0.3 : 1.5); B.geo(MT.steel, g, { lx: hw - 0.02 - Math.abs(k - 3) * 0.012, ly: 1.12 - k * 0.055, lz: z - 0.08, cast: false }); }
  B.box(MT.gold, hw - 0.06, 0.7, z - 0.09, 0.09, 0.1, 0.05, { cast: false });
  B.plane(signMat('ห้ามเข้า', { bg: '#fff', fg: '#c0201a', w: 384, h: 192, sub: 'ก่อนได้รับอนุญาต', border: '#c0201a' }), -hw * 0.45, 1.22, z - 0.05, 1.05, 0.52, { rot: Math.PI });
  B.collider(0, 1, z, hw * 2 + 0.3, 2.2, 0.2, { walkable: false }); B.collider(0, 4, z, hw * 2 + 0.9, 14, 0.26, { walkable: false, tag: 'bar' });
}

function walkSign() { // the blue sign before the crossing
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  x.fillStyle = '#1558b8'; x.fillRect(0, 0, 128, 128); x.strokeStyle = '#fff'; x.lineWidth = 5; x.strokeRect(5, 5, 118, 118);
  x.fillStyle = '#fff'; x.beginPath(); x.moveTo(64, 16); x.lineTo(114, 106); x.lineTo(14, 106); x.fill();
  x.strokeStyle = x.fillStyle = '#111'; x.lineCap = 'round'; x.lineWidth = 7; x.beginPath(); x.arc(66, 46, 6, 0, 7); x.fill();
  x.beginPath(); x.moveTo(64, 58); x.lineTo(63, 76); x.lineTo(52, 97); x.moveTo(63, 76); x.lineTo(76, 96); x.moveTo(64, 60); x.lineTo(52, 72); x.moveTo(64, 60); x.lineTo(77, 70); x.stroke();
  return texMat('walkSign', texFromCanvas(c, { repeat: false }), { side: THREE.DoubleSide });
}

export function watSchool(B, W, { decal, mPlaza, mDirt, mRoadPlain, roadAt }) {
  const { gate, at, front, west, south, east, corner, back } = W, map = G.world.map;
  map.polys.push({ pts: W.poly, color: '#86a874' });
  // ---- the ground: both ways in, the yards of concrete, the court; gravel before the wall
  const gx = gate[0], gz = gate[1], drive = [[gx - 4.4, gz - 4.6], [gx + 4.4, gz - 4.6], [gx + 2.8, gz], [gx + 2.8, 67], [gx - 2.8, 67], [gx - 2.8, gz]];
  const way = [at(-4.4, -8.8), at(4.8, -8.8), at(2.9, 0), at(4, 7), [151, 63], [150, 70], at(-3, 7), at(-2.9, 0)];
  const yard = [[176, 51], [236, 47.4], [300, 62], [300, 67], [172, 70], [160, 66]], court = [[266, 29.4], [292, 29.4], [292, 60], [266, 60]], lane = [[325, 24], [330, 24], [330, 104], [325, 104]];
  decal([...W.verge, [330.4, 27], [325, 27], [EAST, 22.8], [gx + 3, 22.2], [gx - 3, 22.2], [299, 23.4], [291, 23.4]], mDirt, 0.03, 5, 2);
  decal(way, mRoadPlain, 0.04, 6, 1.5); decal(drive, mPlaza, 0.05, 4, 1.5); decal(yard, mPlaza, 0.03, 4); decal(court, mPlaza, 0.04, 4); decal(lane, mRoadPlain, 0.04, 6, 2);
  for (const p of [way, drive, yard, court]) map.polys.push({ pts: p, color: '#c9c6bd' });
  map.polys.push({ pts: lane, color: '#8b8b88' });
  // ---- the buildings, from the road southwards
  frontBuilding(B);
  block(B, { k: 1, x: 175, z: 45, w: 21, d: 8, rot: 0.06, roof: MT.roofGray, rise: 1.9, wall: MT.watSky, bay: 3, band: MT.watSky, color: '#cfe0ea' });
  B.setFrame(175, 0, 45, 0.06); // (its gable end: brown shutters, a row of vents)
  { B.fitGround(10.8, 4); B.box(MT.woodDark, -10.53, 1.75, -0.6, 0.05, 1.3, 2.4, { cast: false }); for (let i = 0; i < 9; i++) B.box(MT.darkGray, -10.52, 3.05, -3 + i * 0.7, 0.04, 0.16, 0.42, { cast: false }); }
  block(B, { k: 1, x: 187.2, z: 38.6, w: 5.6, d: 4.6, rot: 0.06, roof: MT.roofWhite, rise: 0.5, wall: MT.whiteWin, band: MT.white, bay: 2.8, color: '#e6e8ea' });
  block(B, { k: 1, x: 187.5, z: 62.5, w: 14.5, d: 6.4, roof: MT.roofWhite, rise: 0.9, open: true, color: '#efe6cf' });
  block(B, { k: 1, x: 154.6, z: 75, w: 15, d: 7, rot: Math.PI / 2 - 0.02, roof: MT.roofBlue, rise: 1.7, open: true, half: true });
  block(B, { k: 2, x: 240, z: 55.4, w: 3, d: 22, roof: MT.roofBlue, rise: 0.5, open: true });
  block(B, { k: 3, x: 203, z: 79.2, w: 55, d: 9, side: -1, walk: 2.8, lean: MT.roofMaroon, roof: MT.roofBlue, rise: 2 });
  block(B, { k: 3, x: 222.5, z: 96.8, w: 8.4, d: 5.4, roof: MT.roofBlue, rise: 0.9 });
  block(B, { k: 4, x: 246, z: 78, w: 25, d: 9, side: -1, walk: 2.4, roof: MT.roofAsb, rise: 1.7, color: '#a7adb2' });
  block(B, { k: 4, x: 244, z: 95.6, w: 28, d: 8.6, side: -1, walk: 2, roof: MT.roofBlue, rise: 1.8 });
  block(B, { k: 5, x: 290, z: 82, w: 20, d: 11, side: -1, walk: 2, roof: MT.roofAsb, rise: 1.9, color: '#a7a29a' });
  block(B, { k: 5, x: 312, z: 86, w: 20, d: 11, rot: Math.PI / 2, roof: MT.roofAsb, rise: 1.9, color: '#a7a29a' });
  block(B, { k: 5, x: 312.4, z: 43.5, w: 32, d: 7.4, rot: -Math.PI / 2, walk: 2.2, roof: MT.roofAsb, rise: 1.6, color: '#8f8c86' }); // beside the way in
  // ---- three blue water tanks by the hall
  B.setFrame(172.6, 0, 36.6, 0); B.chunkOverride = 'wmr1';
  B.box(MT.concrete, 0, 0.1, 0, 5.6, 0.5, 2, { cast: false });
  for (const x of [-1.8, 0, 1.8]) { B.cylinder(MT.blue, x, 1.45, 0, 0.8, 0.8, 2.2, 16, { cast: true }); B.cylinder(MT.blue, x, 2.65, 0, 0.3, 0.8, 0.22, 16, { cast: false }); for (let k = 0; k < 4; k++) B.cylinder(MT.bluePlain, x, 0.75 + k * 0.45, 0, 0.83, 0.83, 0.07, 16, { cast: false }); }
  // ---- flagpole in the yard; the court, the orange steps up from it, a goal at each end and
  // the tall net that keeps the balls off the road
  B.setFrame(209, 0, 60, 0); B.chunkOverride = 'wmr2';
  for (let i = 0; i < 2; i++) B.box(MT.concrete, 0, 0.14 + i * 0.28, 0, 3 - i * 1.1, 0.28, 3 - i * 1.1, { collide: true });
  B.cylinder(MT.white, 0, 5.4, 0, 0.05, 0.08, 10, 8, { cast: true }); B.plane(MT.flagTex, 0.85, 9.7, 0, 1.6, 1.05);
  B.setFrame(279, 0, 44.7, 0); B.chunkOverride = 'wmr5';
  for (const s of [-1, 1]) { B.box(MT.white, s * 9, 0.06, 0, 0.08, 0.02, 27, { cast: false }); B.box(MT.white, 0, 0.06, s * 13.5, 18, 0.02, 0.08, { cast: false }); goal(B, 0, 0.05, s * 13.4, 0, 3, 2); }
  B.box(MT.white, 0, 0.06, 0, 18, 0.02, 0.08, { cast: false });
  const c0 = B.frameGround(); // (the steps lie on the slope between the two terraces)
  for (let i = 0; i < 4; i++) { B.box(MT.watRust, -14 - i * 1.25, (-3 + i * 0.52) - c0 - 0.6, 0, 1.3, 1.9, 26, { cast: false }); B.box(MT.watGold, -13.4 - i * 1.25, (-3 + i * 0.52) - c0 + 0.32, 0, 0.1, 0.1, 26, { cast: false }); }
  B.setFrame(272, 0, 27.2, 0.03);
  for (let i = 0; i <= 4; i++) B.cylinder(MT.white, -4 + i * 2, 2.35, 0, 0.045, 0.045, 5, 7, { cast: true });
  for (const y of [0.3, 2.5, 4.8]) B.box(MT.white, 0, y, 0, 8, 0.06, 0.06, { cast: false });
  { const g = new THREE.PlaneGeometry(8, 4.5), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 10, uv.getY(i) * 5.6); B.geo(MT.netMesh, g, { lx: 0, ly: 2.55, lz: 0, cast: false }); }
  // ---- the back gate in the west: two stout pillars and a white gate, shut
  B.setFrame(back.gate[0], 0, back.gate[1], back.rot); B.chunkOverride = 'wmr0';
  for (const s of [-1, 1]) pillar(B, s * 3.3, 0, 0.8, 1.9);
  slidingGate(B, 2.9, -0.1);
  // ---- the main gate, and to its right the name of the school: gold on black stone between
  // blue pillars, flags behind it, a small pond and flowers before it
  B.setFrame(gx, 0, gz, 0); B.chunkOverride = 'wmr6';
  for (const s of [-1, 1]) pillar(B, s * (OPEN + 0.3), 0, 0.62, 1.95, true);
  slidingGate(B, OPEN, 0);
  B.setFrame(295.1, 0, 27.6, 0); { const y = -B.fitGround(4, 0.5); B.box(MT.watGold, 0, y / 2 - 0.1, 0, 7.6, 0.5 - y, 0.4, { cast: false }); }
  B.box(MT.watWall, 0, 0.42, 0, 7.4, 0.62, 0.34, { collide: 'wall', cast: true }); B.box(MT.watGold, 0, 0.75, 0, 7.5, 0.08, 0.42, { cast: false });
  for (const s of [-1, 1]) { pillar(B, s * 3.6, 0, 0.6, 2.0); pillar(B, s * 2.62, 0, 0.42, 1.72); }
  B.box(MT.watStone, 0, 1.5, 0, 4.7, 1.42, 0.18, { cast: true }); B.box(MT.watStone, 0, 2.28, 0, 2.4, 0.16, 0.18, { cast: false });
  B.plane(signMat('โรงเรียนวัดไม้เรียง', { bg: '#15171c', fg: '#ecc45c', w: 1024, h: 300, sub: 'สำนักงานเขตพื้นที่การศึกษาประถมศึกษานครศรีธรรมราช เขต 2', border: '#ecc45c' }), 0, 1.5, -0.1, 4.6, 1.34, { rot: Math.PI });
  { // the wheel of the law above it
    const y = 2.72; B.geo(MT.watStone, new THREE.CylinderGeometry(0.44, 0.44, 0.16, 24).rotateX(Math.PI / 2), { lx: 0, ly: y, lz: 0, cast: true });
    B.geo(MT.gold, new THREE.TorusGeometry(0.33, 0.035, 8, 28), { lx: 0, ly: y, lz: -0.1, cast: false }); B.geo(MT.gold, new THREE.SphereGeometry(0.08, 10, 8), { lx: 0, ly: y, lz: -0.1, cast: false });
    for (let k = 0; k < 4; k++) B.geo(MT.gold, new THREE.BoxGeometry(0.03, 0.64, 0.03).rotateZ(k * Math.PI / 4), { lx: 0, ly: y, lz: -0.1, cast: false });
  }
  for (let k = 0; k < 7; k++) { const x = -3.3 + k * 1.1; B.cylinder(MT.white, x, 1.9, 0.9, 0.018, 0.024, 3.8, 6, { cast: false }); B.plane(k % 2 ? MT.watFlag : MT.flagTex, x + 0.36, 3.4 - (k % 3) * 0.12, 0.9, 0.7, 0.46, { rot: 0.25 }); }
  B.setFrame(295.1, 0, 24.7, 0); // the pond
  for (const s of [-1, 1]) { B.box(MT.watSky, 0, 0.14, s * 1.15, 6.6, 0.42, 0.22, { collide: true, cast: true }); B.box(MT.watSky, s * 3.3, 0.14, 0, 0.22, 0.42, 2.5, { collide: true, cast: true }); }
  B.box(MT.puddle, 0, 0.2, 0, 6.4, 0.03, 2.1, { cast: false });
  { const R = rng(377); for (let k = 0; k < 11; k++) { const g = new THREE.CircleGeometry(R.range(0.13, 0.24), 10, 0.3, 5.7); g.rotateX(-Math.PI / 2); B.geo(MT.potGreen, g, { lx: R.range(-2.9, 2.9), ly: 0.225 + k * 0.001, lz: R.range(-0.85, 0.85), rot: k, cast: false }); } for (const [x, z] of [[-1.8, 0.3], [0.6, -0.4], [2.2, 0.5]]) { const g = new THREE.ConeGeometry(0.09, 0.16, 7, 1, true); g.rotateX(Math.PI); B.geo(MT.pink, g, { lx: x, ly: 0.32, lz: z, cast: false }); } }
  // pots of flowers between the pond and the board, and the white rail on its other side
  { const R = rng(378); B.setFrame(295.1, 0, 26.4, 0); for (let k = 0; k < 16; k++) { const x = -3.7 + k * 0.5, g = new THREE.SphereGeometry(R.range(0.16, 0.3), 7, 5); g.scale(1, 0.8, 1); B.geo([MT.potGreen, MT.orange, MT.potGreen, MT.yellow][k % 4], g, { lx: x, ly: 0.18, lz: R.range(-0.2, 0.3), cast: false }); } }
  B.setFrame(0, 0, 0, 0); B.chunkOverride = null;
  // ---- the wall along the road, and round the other sides; nobody gets over it
  const last = front.length - 1;
  front.forEach((p, i) => { if (!i) return; const a = front[i - 1]; if (i < last - 1) panel(B, a, p, i === 1); bar(B, a, p); });
  for (const [a, b] of [[front[last - 2], front[last - 1]], [front[last - 1], front[last]], [[298.8, 27.6], [gx - OPEN - 0.3, gz]]]) for (const [i, p] of line([a, b], 1.6).entries()) if (i) lowRail(B, line([a, b], 1.6)[i - 1], p);
  bar(B, front[last], [298.9, 27.6]); bar(B, [298.9, 27.6], [gx - OPEN - 0.2, gz]);
  const side = line(corner, 2.9); side.forEach((p, i) => { if (i) panel(B, side[i - 1], p, false); }); bar(B, corner[0], corner[1]); bar(B, corner[1], corner[2]);
  const lane1 = line(east.slice(0, 2), 3); lane1.forEach((p, i) => { if (i) panel(B, lane1[i - 1], p, false); });
  panel(B, west[1], west[0], true);
  for (const pts of [west, south, east]) for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1], pts[i]]; bar(B, a, b);
    if ((pts === west || pts === east) && i === 1) continue;
    const q = line([a, b], 7.5); for (let k = 1; k < q.length; k++) fenceRun(B, ...q[k - 1], ...q[k], 0, 'wire');
  }
  map.lines.push({ pts: [west[1], west[0]], width: 0.8, color: '#ffd21f' }, { pts: [...front, [298.8, 27.6], [gx - 3, gz]], width: 0.8, color: '#ffd21f' }, { pts: corner, width: 0.8, color: '#ffd21f' }, { pts: [...west.slice(1), south[1], east[0]], width: 0.6, color: '#ffffff' });
  // ---- banners on the rails, white posts at the edge of the road, the crossing and its signs
  const hang = (i, text, o) => { const [a, b] = [front[i], front[i + 1]], rot = Math.atan2(-(b[1] - a[1]), b[0] - a[0]); B.setFrame((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2, rot); B.plane(signMat(text, { w: 512, h: 230, ...o }), 0, 1.15, -0.16, 2.6, 1.15, { rot: Math.PI }); };
  const near = (x) => front.findIndex((p) => p[0] > x);
  hang(near(277), 'เขตโรงเรียน', { bg: '#c9252c', fg: '#fff', sub: 'โปรดลดความเร็ว', border: '#fff' });
  hang(near(282), 'ยินดีต้อนรับ', { bg: '#1b4fa8', fg: '#fff', sub: 'โรงเรียนวัดไม้เรียง', border: '#ffd21f' });
  const z = roadAt(W.cross), zr = Math.atan2(-z.tz, z.tx), sign = walkSign(); B.setFrame(z.x, 0, z.z, zr);
  for (let k = -4; k <= 4; k++) B.box(MT.white, 0, 0.055, k * 0.92, 3.2, 0.01, 0.46, { cast: false });
  for (const s of [-1, 1]) { B.cylinder(MT.metal, s * -3.4, 1.35, s * 6.1, 0.035, 0.035, 2.7, 7, { cast: true }); B.plane(sign, s * -3.4, 2.35, s * 6.1, 0.72, 0.72, { rot: Math.PI / 2 }); }
  for (const x of [166, 190, 214, 238, 262]) { const p = W.path[0] && roadAt(W.cross - (294 - x) * 1.02); B.setFrame(p.x - p.tz * 6, 0, p.z + p.tx * 6, 0); B.box(MT.white, 0, 0.35, 0, 0.15, 0.8, 0.15, { cast: false }); B.box(MT.black, 0, 0.6, 0, 0.16, 0.12, 0.16, { cast: false }); }
  B.setFrame(0, 0, 0, 0);
  map.lines.push({ pts: [[z.x, z.z - 4.4], [z.x, z.z + 4.4]], width: 2.6, color: '#ffffff' });
  map.labels.push({ x: 226, z: 60, text: 'โรงเรียนวัดไม้เรียง' });
  G.world.spots.wat = W;
}
// the low white rail beside the name board
function lowRail(B, a, b) {
  B.setFrame((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2, Math.atan2(-(b[1] - a[1]), b[0] - a[0])); const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  B.box(MT.watGold, 0, 0, 0, L + 0.04, 0.5, 0.2, { cast: false }); B.box(MT.white, 0, 0.85, 0, L, 0.08, 0.1, { cast: false }); B.box(MT.white, 0, 0.34, 0, L + 0.04, 0.2, 0.16, { collide: 'wall', cast: false });
  for (let k = 0; k < 4; k++) B.box(MT.white, -L / 2 + (k + 0.5) * L / 4, 0.6, 0, 0.09, 0.45, 0.09, { cast: false });
  B.box(MT.watGold, L / 2, 0.55, 0, 0.2, 1.1, 0.2, { cast: true });
}

// Trees in the grounds and along the wall: the slim ashokas in the west, the big ones beside
// the court and behind the name board, shrubs on both sides of the wall
export function watTrees(veg, W) {
  const R = rng(372), f = W.front, inside = (i, k) => { const a = f[i - 1], b = f[i], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); return [b[0] - dz / l * k, b[1] + dx / l * k]; };
  for (let i = 3; i < f.length - 3; i++) {
    const [x, z] = inside(i, 2.6); if (x > 146 && x < 171) veg.add('ashoka', x, z, R.range(0.85, 1.1));
    if (R.chance(0.75)) veg.add('bush', ...inside(i, -0.95), R.range(0.95, 1.4)); if (R.chance(0.6)) veg.add('bush', ...inside(i, 1.1), R.range(1, 1.6));
  }
  for (const [x, z, k] of [[243.5, 31, 0.95], [248, 34.5, 1.15], [252.5, 31, 1], [256, 35.5, 1.1], [259, 31.5, 0.9], [296.5, 35, 1.2], [296.5, 52, 1.1], [318.6, 36, 1], [318.6, 50, 1], [262, 70, 0.9], [276, 70, 0.8], [168.5, 58, 1.35], [160, 92, 0.9], [153, 96, 1], [233, 88, 0.6], [131.5, 64, 1.2], [135, 72, 1.1]]) veg.add('round', x, z, k);
  for (const [x, z] of [[165.6, 37.5], [166.4, 38.6]]) veg.add('banana', x, z, 1.1);
  for (const [u, v] of [[-5, -1], [-6.2, 0.2], [5, -2.2], [6.4, -2.6], [-4.8, 1.2]]) veg.add('bush', ...W.at(u, v), 0.95);
}
