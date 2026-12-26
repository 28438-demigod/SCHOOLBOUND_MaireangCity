// The player's own house (user): small, one room and a porch, beside the teachers' houses. There is a
// bed to sleep in until the morning, a wardrobe, a desk, a corner to cook; at night the lamp is on.
import * as THREE from 'three';
import { G } from '../core/game.js';
import { MT, fridge, ceilingFan, signMat, pottedPlant, shoeRack } from './props.js';
import { gableRoofGeo, beamGeo, ribbonGeo, M } from './builder.js';
import { drapeGeo } from './terrain.js';

export const HOME = { x: 28, z: -83.5 };
const PATH = [[67.6, -78.2], [58, -78.6], [47, -78], [37, -78.4], [31.5, -78.6], [29.4, -79.6]];
export function homePads(TR) { TR.addPad({ x: HOME.x, z: HOME.z, hx: 5.4, hz: 5, rot: 0, h: null, f: 5 }); }
export function homeClear(x, z, m) {
  if (Math.abs(x - HOME.x) < 6.5 + m && z > HOME.z - 5.5 - m && z < HOME.z + 9 + m) return true;
  return PATH.some((p, i) => { if (!i) return false; const [ax, az] = PATH[i - 1], dx = p[0] - ax, dz = p[1] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - ax - dx * t, z - az - dz * t) < 0.9 + m; });
}

const W = 7, Z0 = -3, Z1 = 2, F = 0.32, H = 2.7, T = 0.14; // the room, its floor and ceiling, the walls

export function home(B, { mDirt }, smooth) {
  const TR = G.terrain;
  B.setFrame(0, 0, 0, 0); B.chunkOverride = 'home';
  B.geo(mDirt, drapeGeo(ribbonGeo(smooth(PATH, 6), 1.5, 4, 0), TR, 0.03, 1), { cast: false, noDrape: true });
  B.setFrame(HOME.x, 0, HOME.z, 0);
  const drop = B.fitGround(W / 2 + 0.3, 3.8), wall = MT.skyPlain, trim = MT.white;
  B.footing(MT.concreteDark, W / 2 + 0.3, 3.85, drop);
  G.world.buildings.push({ id: 'home', name: 'บ้านของเรา', x: HOME.x, z: HOME.z, rot: 0, hx: W / 2, hz: 3.3, floors: 1, color: '#5fb0d8', rooms: ['home'] });
  G.world.map.labels.push({ x: HOME.x, z: HOME.z - 8, text: 'บ้านของเรา' });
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
  G.world.spots.home = { at: at(-1.75, -1.35), bed: [B.toWorld(bx, F + 0.56, 0)[0], mid[1] + 0.56, HOME.z + bz + 0.78], h: 0, wardrobe: at(-0.55, -1.75), door: at(1.3, 2.9), turn: Math.PI / 2 };
  B.chunkOverride = null; B.setFrame(0, 0, 0, 0);
}
