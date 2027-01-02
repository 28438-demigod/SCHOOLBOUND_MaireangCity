// The player's own house (user): small, one room and a porch, on a plot of its own out among the fields, with a
// fence all round, past the market at the end of the road (way.js): ลุงอูด brings the player there and back (farm.js,
// songthaew.js), and nobody else: the road is shut behind the market; the gate stands open. In the house a bed, a wardrobe, a desk, a corner to cook; beside it a grill; behind it a pond to
// fish in, open ground to plant trees on, and four pens.
import * as THREE from 'three';
import { G } from '../core/game.js';
import { MT, fridge, ceilingFan, signMat, pottedPlant, shoeRack, fenceRun } from './props.js';
import { gableRoofGeo, beamGeo, M } from './builder.js';

import { HOME } from './way.js';
export { HOME };
// the plot, from the house: the front with its gate is +z
export const PLOT = { x0: -21, x1: 21, z0: -37, z1: 12 };
const POND = { x: 0, z: -28.7, hx: 18.4, hz: 5.7 }, DOCK = 1.4, GATE = [2.4, 8.6], ROADZ = 17;
export function homeClear(x, z, m) { const a = x - HOME.x, b = z - HOME.z; return a > PLOT.x0 - 2 - m && a < PLOT.x1 + 2 + m && b > PLOT.z0 - 2 - m && b < ROADZ + 4 + m; }
// the trees round about: behind the fence on three sides, and across the road
export function homeTrees(veg, R) {
  const put = (k, x, z, s) => { if (!homeClear(HOME.x + x, HOME.z + z, 1)) veg.add(k, HOME.x + x, HOME.z + z, s); };
  for (let t = -84; t <= 84; t += 6.5) { put('rubber', t + R.range(-1, 1), PLOT.z0 - 4, R.range(0.9, 1.15)); for (const d of [13, 20, 27, 34]) put('rubber', t + R.range(-1, 1), ROADZ + d, R.range(0.9, 1.15)); }
  for (const d of [5, 12, 19, 26, 33]) for (let t = PLOT.z0 + 2; t < ROADZ - 9; t += 6.5) for (const x of [PLOT.x0 - d, PLOT.x1 + d]) put(d < 10 ? 'round' : 'rubber', x + R.range(-1, 1), t + R.range(-1, 1), R.range(0.9, 1.15));
  for (const s of [-1, 1]) for (const d of [3, 7]) put('banana', s * (PLOT.x1 + 2.6), 8 - d, 1);
  // where the house used to stand: rubber again
  for (let x = 262; x <= 372; x += 8) for (let z = -290; z <= -206; z += 7) veg.add('rubber', x + R.range(-1, 1), z + R.range(-1, 1), R.range(0.9, 1.15));
}

const W = 7, Z0 = -3, Z1 = 2, F = 0.32, H = 2.7, T = 0.14; // the room, its floor and ceiling, the walls

export function home(B, { mDirt, decal }) {
  const TR = G.terrain;
  B.setFrame(0, 0, 0, 0); B.chunkOverride = 'home';
  const flat = (p) => p.map(([x, z]) => [HOME.x + x, HOME.z + z]);
  decal(flat([[GATE[0], 13.6], [GATE[1], 13.6], [GATE[1], 3.9], [-16.5, 3.6], [-17, 9.4], [GATE[0], 9.4]]), mDirt, 0.03, 5, 3); // where the truck stands
  B.setFrame(HOME.x, 0, HOME.z, 0);
  yard(B);
  const drop = B.fitGround(W / 2 + 0.3, 3.8), wall = MT.skyPlain, trim = MT.white;
  B.footing(MT.concreteDark, W / 2 + 0.3, 3.85, drop);
  G.world.buildings.push({ id: 'home', name: 'บ้านของเรา', x: HOME.x, z: HOME.z, rot: 0, hx: W / 2, hz: 3.3, floors: 1, color: '#5fb0d8', rooms: ['home'] });
  B.box(MT.concreteDark, 0, F / 2 - 0.02, 0.2, W + 0.5, F - 0.03, 7.3, { collide: true, tag: 'floor' });
  B.box(MT.floorTile, 0, F - 0.02, (Z0 + Z1) / 2, W, 0.04, Z1 - Z0, { cast: false }); B.box(MT.concrete, 0, F - 0.02, 2.95, W + 0.5, 0.04, 1.8, { cast: false });
  B.box(MT.concrete, 1.3, 0.08, 4.1, 1.7, 0.16, 0.5, { collide: true, tag: 'floor' });
  // a wall with holes in it: along x or along z, each hole [from, to, sill, head, kind]
  const run = (alongX, at, a, b, holes = []) => {
    const put = (u0, u1, y0, y1) => { if (u1 - u0 < 0.01 || y1 - y0 < 0.01) return; const m = (u0 + u1) / 2, y = F + (y0 + y1) / 2; if (alongX) B.box(wall, m, y, at, u1 - u0, y1 - y0, T, { collide: 'wall' }); else B.box(wall, at, y, m, T, y1 - y0, u1 - u0, { collide: 'wall' }); };
    let u = a;
    for (const [h0, h1, s, e] of holes) { put(u, h0, 0, H); put(h0, h1, 0, s); put(h0, h1, e, H); u = h1; if (s > 0) pane(alongX, at, h0, h1, s, e); }
    put(u, b, 0, H);
  };
  const pane = (alongX, at, a, b, s, e) => { // a window: frame, bars, glass
    const bar = (u, y, w, h, d = 0.06, m = trim) => alongX ? B.box(m, u, F + y, at, w, h, d, { cast: false }) : B.box(m, at, F + y, u, d, h, w, { cast: false }), c = (a + b) / 2, m = (s + e) / 2;
    bar(c, s, b - a + 0.12, 0.07, 0.24); bar(c, e, b - a + 0.1, 0.06, 0.2); for (const u of [a, b]) bar(u, m, 0.06, e - s, 0.2); bar(c, m, 0.05, e - s); bar(c, m, b - a, 0.04);
    bar(c, m, b - a, e - s, 0.012, MT.glass);
    if (alongX) B.collider(c, F + m, at, b - a, e - s, 0.1, { walkable: false }); else B.collider(at, F + m, c, 0.1, e - s, b - a, { walkable: false });
  };
  run(true, Z1, -W / 2, W / 2, [[-2.5, -0.7, 0.95, 2.05], [0.8, 1.8, 0, 2.08]]);
  run(true, Z0, -W / 2, W / 2, [[0.6, 1.8, 1.25, 2.05]]);
  run(false, -W / 2, Z0, Z1, [[-0.5, 1.1, 0.95, 2.05]]); run(false, W / 2, Z0, Z1, [[-1.6, 0, 0.95, 2.05]]);
  for (const x of [0.77, 1.83]) B.box(MT.woodDark, x, F + 1.04, Z1, 0.07, 2.12, 0.2, { cast: false }); B.box(MT.woodDark, 1.3, F + 2.11, Z1, 1.13, 0.07, 0.2, { cast: false });
  B.box(MT.wood, 2.34, F + 1.02, Z1 + 0.12, 0.98, 2.02, 0.045); B.box(MT.steel, 2.72, F + 1.0, Z1 + 0.17, 0.12, 0.04, 0.06, { cast: false }); // (the door stands open, against the wall)
  // the ceiling and the roof, over the porch as well
  B.box(M('homeCeil', { color: 0xf6f3ea, emissive: 0xb9c2cc, emissiveIntensity: 0.16, rough: 0.9, keep: true }), 0, F + H + 0.03, (Z0 + Z1) / 2, W + T, 0.06, Z1 - Z0 + T, { collide: 'wall', cast: false });
  B.geo(MT.roofTeal, gableRoofGeo(W + 1.1, 7.7, 1.75, 1.6), { lx: 0, ly: F + H + 0.04, lz: 0.3, cast: true });
  for (const x of [-W / 2 + 0.1, -0.3, W / 2 - 0.1]) B.box(trim, x, F + H / 2, 3.65, 0.13, H, 0.13, { collide: 'wall' }); B.box(trim, 0, F + H - 0.06, 3.65, W, 0.14, 0.12, { cast: false });
  for (const [a, b] of [[-W / 2 + 0.1, -0.3]]) { for (const y of [0.35, 0.72]) B.box(MT.woodDark, (a + b) / 2, F + y, 3.65, b - a, 0.06, 0.05, { cast: false }); for (let x = a + 0.35; x < b - 0.1; x += 0.35) B.box(MT.woodDark, x, F + 0.37, 3.65, 0.04, 0.72, 0.04, { cast: false }); B.collider((a + b) / 2, F + 0.4, 3.65, b - a, 0.8, 0.08); }
  B.plane(signMat('บ้านของเรา', { bg: '#7a4a24', fg: '#ffe9b0', w: 512, h: 128, border: '#ffe9b0' }), -1.6, F + 2.36, Z1 + 0.09, 1.3, 0.32);
  // ---- inside. The bed in the corner: a wooden frame, a mattress, a pillow, the blanket
  const cloth = M('homeCloth', { color: 0xe08a2e, rough: 0.95 }), rug = M('homeRug', { color: 0xb8453f, rough: 1 }), cream = M('homeCream', { color: 0xf4ecd8, rough: 0.95 });
  const bx = -2.85, bz = -1.9;
  B.box(MT.wood, bx, F + 0.17, bz, 1.12, 0.34, 2.06, { collide: true, tag: 'furn' }); B.box(MT.wood, bx, F + 0.55, Z0 + 0.13, 1.16, 0.9, 0.07, { cast: false });
  B.box(cream, bx, F + 0.42, bz, 1.04, 0.18, 1.96, { cast: false }); B.box(cloth, bx, F + 0.52, bz + 0.34, 1.09, 0.07, 1.3, { cast: false }); B.box(MT.white, bx, F + 0.56, bz - 0.72, 0.66, 0.12, 0.36, { cast: false }); B.box(cream, bx, F + 0.53, bz - 0.36, 1.09, 0.085, 0.16, { cast: false });
  B.box(MT.wood, -1.95, F + 0.24, Z0 + 0.33, 0.42, 0.48, 0.4, { collide: true, tag: 'furn' }); B.cylinder(MT.woodDark, -1.95, F + 0.56, Z0 + 0.33, 0.04, 0.07, 0.16, 10, { cast: false }); B.cylinder(MT.lampOn, -1.95, F + 0.73, Z0 + 0.33, 0.08, 0.14, 0.2, 14, { cast: false });
  // the desk under the window: books, a school bag beside it, a chair
  B.box(MT.wood, -3.1, F + 0.74, 0.55, 0.62, 0.05, 1.3, { cast: false }); for (const z of [-0.05, 1.15]) B.box(MT.woodDark, -3.1, F + 0.36, z, 0.58, 0.72, 0.05, { cast: false }); B.collider(-3.1, F + 0.38, 0.55, 0.62, 0.76, 1.3, { tag: 'furn' });
  for (const [i, m] of [MT.red, MT.bluePlain, MT.yellow, MT.trashGreen].entries()) B.box(m, -3.24, F + 0.88, 0.08 + i * 0.055, 0.2, 0.23 - (i % 2) * 0.03, 0.045, { cast: false });
  B.box(MT.white, -3.02, F + 0.775, 0.62, 0.21, 0.012, 0.3, { cast: false }); B.box(MT.red, -2.35, F + 0.44, 0.6, 0.4, 0.045, 0.4, { cast: false }); for (const a of [-1, 1]) for (const b of [-1, 1]) B.box(MT.metal, -2.35 + a * 0.17, F + 0.21, 0.6 + b * 0.17, 0.035, 0.42, 0.035, { cast: false }); B.box(MT.red, -2.16, F + 0.74, 0.6, 0.04, 0.34, 0.38, { cast: false }); B.collider(-2.35, F + 0.23, 0.6, 0.4, 0.46, 0.4, { tag: 'furn' });
  B.box(MT.black, -3.12, F + 0.16, 1.55, 0.2, 0.34, 0.3, { cast: false });
  // the wardrobe, its mirror; the rug and a low table; the corner to cook
  B.box(MT.woodDark, -0.55, F + 0.98, Z0 + 0.37, 1.2, 1.96, 0.56, { collide: 'wall' }); B.box(MT.wood, -0.86, F + 0.98, Z0 + 0.66, 0.56, 1.84, 0.025, { cast: false }); B.box(MT.glass, -0.25, F + 1.02, Z0 + 0.665, 0.5, 1.6, 0.02, { cast: false }); for (const x of [-0.62, -0.5]) B.box(MT.steel, x, F + 0.95, Z0 + 0.69, 0.02, 0.18, 0.02, { cast: false });
  B.box(rug, 0.25, F + 0.012, -0.3, 1.9, 0.02, 1.35, { cast: false }); B.box(MT.wood, 0.25, F + 0.28, -0.3, 0.85, 0.05, 0.55, { cast: false }); for (const a of [-1, 1]) for (const b of [-1, 1]) B.box(MT.woodDark, 0.25 + a * 0.36, F + 0.13, -0.3 + b * 0.21, 0.05, 0.26, 0.05, { cast: false }); B.collider(0.25, F + 0.15, -0.3, 0.85, 0.3, 0.55, { tag: 'furn' });
  B.cylinder(MT.white, 0.1, F + 0.35, -0.35, 0.05, 0.035, 0.09, 12, { cast: false });
  fridge(B, 3.05, F, Z0 + 0.45, 0);
  B.box(MT.white, 3.14, F + 0.42, -0.75, 0.56, 0.84, 1.7, { collide: true, tag: 'furn' }); B.box(MT.darkGray, 3.12, F + 0.86, -0.75, 0.6, 0.04, 1.76, { cast: false }); B.box(MT.black, 3.12, F + 0.92, -0.35, 0.42, 0.07, 0.5, { cast: false }); { const g = new THREE.CylinderGeometry(0.17, 0.12, 0.09, 18, 1, true); B.geo(MT.steel, g, { lx: 3.12, ly: F + 1.0, lz: -0.35, cast: false }); } B.cylinder(MT.steel, 3.12, F + 0.955, -0.35, 0.12, 0.12, 0.01, 18, { cast: false });
  B.cylinder(MT.red, 3.1, F + 0.97, -1.2, 0.13, 0.11, 0.2, 16, { cast: false }); B.cylinder(MT.white, 3.1, F + 1.085, -1.2, 0.135, 0.135, 0.03, 16, { cast: false }); // (the rice cooker)
  // the television on its stand
  B.box(MT.woodDark, 3.13, F + 0.25, 1.15, 0.44, 0.5, 1.2, { collide: true, tag: 'furn' }); B.box(MT.black, 3.2, F + 0.88, 1.15, 0.06, 0.62, 1.04, { cast: false }); B.box(MT.black, 3.2, F + 0.53, 1.15, 0.16, 0.05, 0.4, { cast: false });
  ceilingFan(B, 0.2, F + H - 0.05, -0.5);
  B.cylinder(MT.lampOn, 0.2, F + H - 0.05, 1.0, 0.16, 0.16, 0.07, 18, { cast: false });
  G.world.lamps.push([...B.toWorld(0.2, F + H - 0.22, 1.0), 2], [...B.toWorld(1.3, F + H - 0.3, 3.0), 2]); // (2: a lamp of a room) in the room, on the porch
  B.cylinder(MT.lampOn, 1.3, F + H - 0.1, 3.0, 0.1, 0.12, 0.1, 14, { cast: false });
  // the porch: slippers, plants, a bench to sit on; the washing at the side of the house
  shoeRack(B, 3.05, F, 2.4, Math.PI); pottedPlant(B, -3.2, F, 3.2); pottedPlant(B, 0.35, F, 3.3);
  for (const z of [-0.1, 0.1]) B.box(MT.wood, -1.7, F + 0.42, 2.42 + z, 1.7, 0.04, 0.17, { cast: false }); for (const x of [-2.4, -1.0]) B.box(MT.woodDark, x, F + 0.2, 2.42, 0.06, 0.4, 0.34, { cast: false }); B.collider(-1.7, F + 0.22, 2.42, 1.7, 0.44, 0.38, { tag: 'furn' });
  const gy = B.frameGround(), line = (x, z) => TR.h(HOME.x + x, HOME.z + z) - gy;
  for (const z of [-2, 1.6]) { const y = line(5, z); B.cylinder(MT.metal, 5, y + 0.95, z, 0.025, 0.025, 1.9, 6, { collide: true }); B.box(MT.metal, 5, y + 1.85, z, 0.7, 0.03, 0.03, { cast: false }); }
  for (const x of [-0.3, 0.3]) B.geo(MT.white, beamGeo([5 + x, line(5, -2) + 1.86, -2], [5 + x, line(5, 1.6) + 1.86, 1.6], 0.012, 0.012), { cast: false });
  [[MT.white, -1.3, 0.5], [cloth, -0.6, 0.5], [MT.pink, 0.15, 0.55], [MT.darkGray, 0.85, 0.45]].forEach(([m, z, w], i) => { const y = (line(5, -2) + line(5, 1.6)) / 2; B.box(m, 5 + (i % 2 ? 0.3 : -0.3), y + 1.54, z, 0.02, 0.6, w, { cast: true }); });
  // what the rest of the game needs to know
  const at = (x, z) => B.toWorld(x, F, z), nav = G.world.nav, mid = at(1.3, 1.0), step = at(1.3, 4.6);
  const corr = nav.add(step[0], 0, step[2], 'homeDoor', 'path'), door = nav.addAt(at(1.3, 2.6)[0], mid[1], at(1.3, 2.6)[2], null, 'door'), center = nav.addAt(mid[0], mid[1], mid[2], null, 'room');
  nav.link(corr, door); nav.link(door, center);
  const seats = [-0.4, 0.4].map((x) => { const p = at(-1.7 + x, 2.5); return { x: p[0], y: p[1], z: p[2], h: 0, taken: null }; });
  G.world.rooms.set('home', {
    id: 'home', name: 'บ้านของเรา', label: 'บ้านของเรา', type: 'home', building: 'home', buildingName: '', floor: 0, teacher: null, center: mid, seats, nodes: { corr, door, center },
    bounds: { x: HOME.x, z: HOME.z + (Z0 + 3.65) / 2, hx: W / 2, hz: (3.65 - Z0) / 2, rot: 0, y0: mid[1], y1: mid[1] + 2.6 }
  });
  G.world.spots.home = { at: at(-1.75, -1.35), bed: [B.toWorld(bx, F + 0.56, 0)[0], mid[1] + 0.56, HOME.z + bz + 0.78], h: 0, wardrobe: at(-0.55, -1.75), door: at(1.3, 2.9), turn: Math.PI / 2,
    roof: [HOME.x - W / 2 - 0.5, HOME.x + W / 2 + 0.5, HOME.z + Z0 - 0.4, HOME.z + 4, mid[1] + H] }; // (too far out for the picture of the roofs, sky.js)
  Object.assign(G.world.spots.home, yardSpots((x, z, y = 0) => B.toWorld(x, y, z)));
  B.chunkOverride = null; B.setFrame(0, 0, 0, 0);
}

// ---- outside. Everything on level ground, heights from there.
const PLOTS = [], PENS = [];
for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) PLOTS.push([5 + i * 5.2, -9.5 - j * 5]);
for (let i = 0; i < 4; i++) PENS.push([-17.5 + i * 5, -12]);
const PEN = { hx: 2.35, hz: 3.6 }, GRILL = [6.6, 0.4];

function yard(B) {
  const P = PLOT, soil = M('homeSoil', { color: 0x6b4a30, rough: 1 });
  // the fence: posts and wire at the sides and behind, low wall and bars with a shut gate at the front
  fenceRun(B, P.x0, P.z1, P.x0, P.z0); fenceRun(B, P.x0, P.z0, P.x1, P.z0); fenceRun(B, P.x1, P.z0, P.x1, P.z1);
  fenceRun(B, P.x0, P.z1, GATE[0], P.z1, 0, 'wall'); fenceRun(B, GATE[1], P.z1, P.x1, P.z1, 0, 'wall');
  const gw = GATE[1] - GATE[0], gx = GATE[1] + gw / 2;
  for (const y of [0.25, 1.0, 1.65]) B.box(MT.steel, gx, y, P.z1 - 0.34, gw - 0.5, 0.06, 0.05, { cast: false }); // (slid open, behind the wall)
  for (let i = 0; i <= 14; i++) B.box(MT.steel, gx - (gw - 0.5) / 2 + (gw - 0.5) * i / 14, 0.95, P.z1 - 0.34, 0.035, 1.42, 0.035, { cast: false });
  B.collider(gx, 1, P.z1 - 0.34, gw - 0.4, 2, 0.1, { walkable: false });
  // the pond: a bank of earth and concrete round the water, a small wooden stage to fish from
  const q = POND, water = M('pondWater', { color: 0x3b7f86, rough: 0.08, metal: 0.1, transparent: true, opacity: 0.9, envI: 1.3 });
  B.box(soil, q.x, 0.03, q.z, q.hx * 2, 0.06, q.hz * 2, { cast: false }); B.box(water, q.x, 0.27, q.z, q.hx * 2, 0.02, q.hz * 2, { cast: false });
  for (const s of [-1, 1]) { B.box(MT.concreteDark, q.x, 0.2, q.z + s * (q.hz + 0.2), q.hx * 2 + 0.8, 0.44, 0.4, { collide: 'wall' }); B.box(MT.concreteDark, q.x + s * (q.hx + 0.2), 0.2, q.z, 0.4, 0.44, q.hz * 2, { collide: 'wall' }); }
  B.collider(q.x, 1, q.z, q.hx * 2, 2, q.hz * 2, { walkable: false, tag: 'net' });
  for (const [x, z, r] of [[-16.2, -3.7, 0.5], [-15.2, -4.3, 0.34], [-6.4, -4.1, 0.45], [-7.3, -3.5, 0.3], [5.6, -4.4, 0.4], [15.6, -3.2, 0.5], [16.6, -2.5, 0.34], [16.4, 3.4, 0.36], [-16.9, 2.4, 0.4]]) { B.cylinder(MT.potGreen, q.x + x, 0.29, q.z + z, r, r, 0.015, 14, { cast: false }); }
  B.cylinder(MT.pink, q.x - 16.15, 0.33, q.z - 3.6, 0.1, 0.04, 0.08, 8, { cast: false }); B.cylinder(MT.pink, q.x + 15.65, 0.33, q.z - 3.1, 0.1, 0.04, 0.08, 8, { cast: false });
  const sz = q.z + q.hz + 1.2; // (the stage, on the side of the house)
  B.box(MT.wood, DOCK, 0.18, sz, 3.2, 0.08, 1.6, { collide: true, tag: 'floor' }); for (const a of [-1, 1]) for (const b of [-1, 1]) B.box(MT.woodDark, DOCK + a * 1.45, 0.1, sz + b * 0.65, 0.12, 0.22, 0.12, { cast: false });
  B.cylinder(MT.red, DOCK + 1.25, 0.37, sz + 0.4, 0.17, 0.14, 0.3, 14, { cast: false }); // (a bucket)
  // where trees can be planted: nine beds
  for (const [x, z] of PLOTS) { B.box(soil, x, 0.05, z, 2.5, 0.1, 2.5, { cast: false }); for (const s of [-1, 1]) { B.box(MT.woodDark, x, 0.08, z + s * 1.28, 2.66, 0.16, 0.08, { cast: false }); B.box(MT.woodDark, x + s * 1.28, 0.08, z, 0.08, 0.16, 2.5, { cast: false }); } }
  // four pens: rails, a roof at the back, a trough, a nest of straw
  const straw = M('homeStraw', { color: 0xd9b863, rough: 1 });
  for (const [x, z] of PENS) {
    const { hx, hz } = PEN;
    B.box(soil, x, 0.02, z, hx * 2, 0.03, hz * 2, { cast: false });
    for (const a of [-1, 1]) for (const b of [-1, 0, 1]) B.box(MT.woodDark, x + a * hx, 0.6, z + b * hz, 0.12, 1.2, 0.12, { cast: false });
    for (const y of [0.25, 0.6, 1.0]) { for (const b of [-1, 1]) B.box(MT.wood, x, y, z + b * hz, hx * 2, 0.09, 0.05, { cast: false }); for (const a of [-1, 1]) B.box(MT.wood, x + a * hx, y, z, 0.05, 0.09, hz * 2, { cast: false }); }
    for (const b of [-1, 1]) B.collider(x, 1, z + b * hz, hx * 2, 2, 0.12, { walkable: false }); for (const a of [-1, 1]) B.collider(x + a * hx, 1, z, 0.12, 2, hz * 2, { walkable: false });
    for (const a of [-1, 1]) for (const [b, h] of [[-hz + 0.1, 1.75], [-hz + 2.3, 2.1]]) B.box(MT.woodDark, x + a * (hx - 0.1), h / 2, z + b, 0.09, h, 0.09, { cast: false });
    B.geo(MT.roofTeal, beamGeo([x, 1.76, z - hz - 0.25], [x, 2.16, z - hz + 2.65], hx * 2 + 0.2, 0.05), {});
    B.box(straw, x - 1.2, 0.12, z - hz + 0.9, 1.5, 0.2, 1.1, { cast: false }); B.box(MT.wood, x - 1.2, 0.14, z - hz + 1.48, 1.6, 0.26, 0.06, { cast: false });
    B.box(MT.metal, x + 0.5, 0.12, z + hz - 0.55, 1.9, 0.2, 0.36, { cast: false });
  }
  PENS.forEach(([x, z], i) => B.plane(signMat('คอก ' + (i + 1), { bg: '#7a4a24', fg: '#ffe9b0', w: 256, h: 128, border: '#ffe9b0' }), x + 1.5, 0.95, z + PEN.hz + 0.06, 0.7, 0.35));
  // the grill beside the house, under a small roof: half a drum on legs, charcoal, a grate; a stool and a sack
  const [gx0, gz0] = GRILL, ember = M('homeEmber', { color: 0xff6a22, emissive: 0xff4a10, emissiveIntensity: 0.9, keep: true });
  B.box(MT.concrete, gx0, 0.04, gz0, 3.4, 0.08, 3, { collide: true, tag: 'floor' });
  for (const a of [-1, 1]) for (const b of [-1, 1]) B.box(MT.woodDark, gx0 + a * 1.5, 1.2, gz0 + b * 1.3, 0.1, 2.4, 0.1, { collide: 'wall' });
  B.geo(MT.roofRust, gableRoofGeo(3.8, 3.4, 0.7, 1.4), { lx: gx0, ly: 2.4, lz: gz0 });
  B.box(MT.black, gx0, 0.72, gz0 - 0.5, 1.5, 0.3, 0.62, { collide: 'wall' }); B.box(ember, gx0, 0.875, gz0 - 0.5, 1.36, 0.02, 0.48, { cast: false });
  for (let i = 0; i < 12; i++) B.box(MT.steel, gx0 - 0.66 + i * 0.12, 0.93, gz0 - 0.5, 0.02, 0.02, 0.6, { cast: false }); for (const s of [-1, 1]) B.box(MT.steel, gx0, 0.93, gz0 - 0.5 + s * 0.29, 1.44, 0.03, 0.03, { cast: false });
  for (const a of [-1, 1]) for (const b of [-1, 1]) B.box(MT.metal, gx0 + a * 0.62, 0.3, gz0 - 0.5 + b * 0.22, 0.05, 0.6, 0.05, { cast: false });
  B.cylinder(MT.blue, gx0 + 1.1, 0.3, gz0 + 0.7, 0.2, 0.24, 0.44, 12, { collide: true }); B.box(MT.black, gx0 - 1.1, 0.33, gz0 + 0.75, 0.5, 0.5, 0.34, { collide: 'wall' });
}
function yardSpots(at) {
  return {
    plot: PLOT, x: HOME.x, z: HOME.z, grill: at(GRILL[0], GRILL[1] + 0.35), fish: at(DOCK, POND.z + POND.hz + 1.1), float: at(DOCK, POND.z + 1.7, 0.3), pond: POND,
    plots: PLOTS.map(([x, z]) => at(x, z)), pens: PENS.map(([x, z]) => ({ at: at(x + 0.6, z + PEN.hz + 0.7), mid: at(x, z), hx: PEN.hx - 0.35, hz: PEN.hz - 0.5, nest: at(x - 1.2, z - PEN.hz + 0.9) }))
  };
}
