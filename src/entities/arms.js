// What people carry in their hands: ไม้คมแฝก, the slingshot, a policeman's baton, a
// ballpoint pen, an umbrella, a walking stick. Each is one small mesh in the frame of the
// forearm: -y runs on to the fingers, +z is up when the arm is held out in front.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMat } from '../world/builder.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { FONT, texFromCanvas } from '../world/textures.js';

let mat = null;
const material = () => mat || (mat = litMat({ vertexColors: true }, { roughness: 0.6, metalness: 0.1 }));
const paint = (g, color) => {
  g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv');
  const c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
};
const box = (color, x, y, z, w, h, d, r = {}) => { const g = new THREE.BoxGeometry(w, h, d); if (r.z) g.rotateZ(r.z); if (r.x) g.rotateX(r.x); if (r.y) g.rotateY(r.y); g.translate(x, y, z); return paint(g, color); };
// a round stick along z, from z0 to z1
const rod = (color, z0, z1, r0, r1 = r0, x = 0, y = 0, seg = 9) => { const g = new THREE.CylinderGeometry(r1, r0, z1 - z0, seg); g.rotateX(Math.PI / 2); g.translate(x, y, (z0 + z1) / 2); return paint(g, color); };

// weapons the player can own. `life`: how many ordinary blows one hit counts for
export const WEAPONS = {
  fist: { name: 'มือเปล่า', icon: 'fist' },
  stick: { name: 'ไม้คมแฝก', icon: 'stick', reach: 2.05, dmg: 60, life: 2, dur: 0.56, price: 150 },
  // the further it is drawn, the harder: `full` after `draw` seconds, and two of those are enough for anybody ordinary (user)
  sling: { name: 'หนังสติ๊ก', icon: 'sling', dmg: 60, life: 2, full: { dmg: 90, life: 5 }, draw: 1.1, dur: 0.75, price: 150, load: 'ammo' },
  // a home-made bamboo popgun, the size of an arm: shoots hard green fruit, one of which is just enough for anybody ordinary (user)
  popgun: { name: 'ฉับโผงยักษ์', icon: 'popgun', dmg: 60, life: 10, head: 2, dur: 0.9, price: 500, load: 'shells', shell: 100, pack: 3, max: 99, pop: 'นัดเดียวจอด', round: 'ลูกฉับโผง' },
  // short, silver, with a wooden grip; broken open at the hinge to be filled with a handful of hard seeds, which fly apart
  // and find everybody who stands together (user). dmg, life: each seed; all on one: a little more than the popgun
  breaker: { name: 'ปืนหักคอ', icon: 'breaker', dmg: 14, life: 1.75, seeds: 15, wide: 0.17, cone: 0.4, reach: 15, dur: 1.25, price: 1000, load: 'slugs', shell: 125, pack: 3, max: 99, pop: 'กระจายโดนหลายคน', round: 'ลูกปืนหักคอ' }
};
export const isGun = (k) => k === 'popgun' || k === 'breaker'; // (pressed, and it is off; nothing to draw)
// What the soldiers shoot with (npc.js gunStep). hit: the chance of a shot at a player who
// stands still close by; it falls with distance, and with how fast the player moves.
export const GUNS = {
  rifle: { dmg: 4, burst: 3, gap: 0.12, rest: [1.3, 2.1], hit: 0.5, range: [8, 15], muzzle: [0, -0.64, 0.066], two: true, run: 4.6 },
  smg: { dmg: 3, burst: 5, gap: 0.08, rest: [1.1, 1.8], hit: 0.42, range: [4, 8.5], muzzle: [0, -0.4, 0.06], two: true, run: 5.1 },
  goldgun: { dmg: 11, burst: 1, gap: 0.2, rest: [0.8, 1.25], hit: 0.6, range: [4, 9], muzzle: [0, -0.2, 0.04], two: false, run: 4.7 },
  // เอ็มออนิว's: every shot twice a soldier's (user)
  pistol: { dmg: 8, burst: 2, gap: 0.26, rest: [1.0, 1.6], hit: 0.5, range: [4, 10], muzzle: [0, -0.19, 0.04], two: false, run: 4.4 },
  police: { dmg: 4, burst: 1, gap: 0.26, rest: [1.1, 1.9], hit: 0.42, range: [5, 11], muzzle: [0, -0.19, 0.04], two: false, run: 4.5, arm: 'pistol' },
  popgun: { muzzle: [0, -0.56, 0.05], two: true }, breaker: { muzzle: [0, -0.3, 0.05], two: false }
};
export const AMMO = { pack: 15, price: 20, max: 200 };
// among other players (online.js, user): dearer, and little can be carried. The stick and the slingshot everybody has.
export const ONLINE = { stick: { price: 0 }, sling: { price: 0 }, popgun: { price: 3000, shell: 50, pack: 10, max: 10 }, breaker: { price: 30000, shell: 75, pack: 5, max: 5 }, ammo: { pack: 10, price: 20, max: 20 } };

const can = (color, dark, k) => {
  const soft = (c, x, y, z, w, h, d, r) => { const g = new RoundedBoxGeometry(w * k, h * k, d * k, 2, r * k); g.translate(x * k, y * k, z * k); return paint(g, c); }, p = [soft(color, 0, -0.2, 0, 0.15, 0.3, 0.24, 0.022)];
  for (const s of [-1, 1]) { p.push(box(dark, s * 0.076 * k, -0.2 * k, 0, 0.004, 0.012 * k, 0.24 * k, { x: 0.86 }), box(dark, s * 0.076 * k, -0.2 * k, 0, 0.004, 0.012 * k, 0.24 * k, { x: -0.86 }), box(dark, 0, -0.03 * k, s * 0.062 * k - 0.02 * k, 0.03 * k, 0.06 * k, 0.016 * k)); }
  p.push(box(dark, 0, 0, -0.02 * k, 0.03 * k, 0.018 * k, 0.15 * k));
  const g = new THREE.CylinderGeometry(0.014 * k, 0.022 * k, 0.12 * k, 9); g.rotateX(0.62); g.translate(0, -0.015 * k, 0.118 * k); p.push(paint(g, '#17181b'));
  return p;
};
const PARTS = {
  // a flat hardwood stave with thick edges, cord round the grip
  stick: () => {
    const p = [box('#a56a36', 0, 0, 0.36, 0.018, 0.05, 0.62)];
    for (const s of [1, -1]) p.push(box('#8a5528', 0, s * 0.024, 0.37, 0.026, 0.012, 0.6), box('#bd8248', s * 0.0095, 0, 0.4, 0.002, 0.022, 0.5));
    p.push(rod('#2b1d14', -0.13, 0.06, 0.0165, 0.0175)); for (const z of [-0.11, -0.07, -0.03, 0.01, 0.045]) p.push(rod('#c9a36a', z, z + 0.012, 0.0185));
    return p;
  },
  sling: () => {
    const p = [rod('#7a4f28', -0.075, 0.045, 0.013, 0.012)];
    for (const s of [1, -1]) { p.push(box('#7a4f28', s * 0.02, 0, 0.065, 0.018, 0.02, 0.055, { y: s * 0.62 }), rod('#83562d', 0.08, 0.125, 0.0095, 0.009, s * 0.037)); p.push(rod('#c8202a', 0.1, 0.114, 0.0125, 0.0125, s * 0.037)); }
    return p;
  },
  // ฉับโผง: a bamboo tube with its joints and bands of red cord, and the plunger that is pushed in from behind
  popgun: () => {
    const y = (color, y0, y1, r0, r1 = r0, seg = 14, z = 0.045) => { const g = new THREE.CylinderGeometry(r1, r0, Math.abs(y1 - y0), seg); g.translate(0, (y0 + y1) / 2, z); return paint(g, color); };
    const p = [y('#8fae4e', -0.56, 0.1, 0.036), y('#17130c', -0.5615, -0.55, 0.026), y('#c9a36a', 0.1, 0.24, 0.014), y('#8a5a2c', 0.22, 0.27, 0.034, 0.03), y('#7c5228', -0.02, 0.03, 0.017, 0.017, 10, 0.0)];
    for (const v of [-0.55, -0.33, -0.1, 0.09]) p.push(y('#6d8b38', v - 0.009, v + 0.009, 0.0405));
    for (const v of [-0.46, -0.2, -0.17, 0.03]) p.push(y('#c8202a', v - 0.012, v + 0.012, 0.0385));
    p.push(box('#8a5a2c', 0, 0, 0.012, 0.03, 0.04, 0.06), box('#7c5228', 0, -0.3, 0.0, 0.03, 0.05, 0.03));
    return p;
  },
  // ปืนหักคอ (after the user's picture): the silver frame with its hammer, trigger and grip of red wood here; the one
  // thick barrel and the round in it fold down (BARREL, ROUND: armMesh)
  breaker: () => {
    const c = '#c6cbd2', d = '#8d949d', w = '#8a3420', p = [box(c, 0, 0.0, 0.024, 0.026, 0.11, 0.026), box(c, 0, 0.012, 0.05, 0.04, 0.046, 0.044), box(c, 0, -0.07, 0.014, 0.022, 0.07, 0.022), box(d, 0, 0.046, 0.066, 0.01, 0.024, 0.026, { x: 0.5 }), box(d, 0, 0.05, 0.03, 0.012, 0.03, 0.01, { x: 0.4 }),
      box(c, 0, 0.022, -0.036, 0.024, 0.05, 0.112, { x: -0.24 }), box(d, 0, 0.034, -0.094, 0.034, 0.056, 0.008, { x: -0.24 })];
    for (const s of [-1, 1]) { p.push(box(w, s * 0.0145, 0.022, -0.036, 0.009, 0.044, 0.1, { x: -0.24 })); for (const z of [-0.004, -0.07]) p.push(box('#d9dde2', s * 0.0195, 0.022 - z * 0.24 - 0.008, z, 0.002, 0.007, 0.007)); }
    p.push(box(c, 0, -0.052, -0.022, 0.012, 0.056, 0.005), box(c, 0, -0.079, -0.006, 0.012, 0.005, 0.034), box(d, 0, -0.04, -0.004, 0.007, 0.007, 0.026, { x: -0.3 }));
    return p;
  },
  baton: () => [rod('#141518', -0.09, 0.44, 0.0165, 0.0155), rod('#2a2c31', -0.1, 0.05, 0.019), rod('#3a3d44', 0.05, 0.058, 0.026)],
  // ชูมิวสิค's pen: blue, with its clip and button, held like a dagger; rather larger than life, to be seen
  // an electrode holder with its rod, a hand grinder, and the mask for both (welders.js): along the slant of a hand at work
  torch: () => { const r = (c, y0, y1, a, b = a) => { const g = new THREE.CylinderGeometry(a, b, Math.abs(y1 - y0), 9); g.translate(0, (y0 + y1) / 2, 0); g.rotateX(0.526); return paint(g, c); }; return [r('#c8202a', -0.1, 0.07, 0.016), r('#17181b', 0.07, 0.12, 0.011), r('#b9862f', -0.15, -0.1, 0.012, 0.02), r('#9aa0a6', -0.415, -0.14, 0.0045)]; },
  grinder: () => { const r = (c, y0, y1, a, b = a) => { const g = new THREE.CylinderGeometry(a, b, Math.abs(y1 - y0), 12); g.translate(0, (y0 + y1) / 2, 0); g.rotateX(0.526); return paint(g, c); }, disc = new THREE.CylinderGeometry(0.063, 0.063, 0.006, 20); disc.rotateX(-0.5); disc.translate(0, -0.175, -0.148);
    return [r('#e2761f', -0.1, 0.1, 0.031), r('#17181b', 0.1, 0.15, 0.024), r('#8d939b', -0.18, -0.1, 0.026, 0.034), box('#17181b', 0.055, -0.13, -0.075, 0.09, 0.022, 0.022), paint(disc, '#5b4a3a')]; },
  visor: () => { const g = new THREE.CylinderGeometry(0.112, 0.098, 0.235, 16, 1, true, -1.42, 2.84), side = g.clone().scale(-1, 1, 1); side.computeVertexNormals(); /* (its inside: the same, mirrored) */ for (const q of [g, side]) q.translate(0, -0.004, 0.018);
    return [paint(g, '#1b1e23'), paint(side, '#101216'), box('#30343b', 0, 0.022, 0.128, 0.098, 0.062, 0.012), box('#0f3d2a', 0, 0.022, 0.1345, 0.08, 0.044, 0.004), box('#30343b', 0, 0.104, 0.0, 0.2, 0.016, 0.02), ...[-1, 1].map((s) => box('#30343b', s * 0.105, 0.02, 0.0, 0.012, 0.03, 0.05))]; },
  pen: () => { const y = (c, y0, y1, r0, r1 = r0) => { const g = new THREE.CylinderGeometry(r1, r0, Math.abs(y1 - y0), 12); g.translate(0, (y0 + y1) / 2, 0); return paint(g, c); };
    return [y('#1d55c4', -0.11, 0.07, 0.0095), y('#e9edf2', -0.118, -0.11, 0.0098), y('#c9ced6', -0.15, -0.118, 0.0035, 0.009), y('#15161a', -0.156, -0.15, 0.0016, 0.003), y('#e9edf2', 0.07, 0.078, 0.0098), y('#1b1c20', 0.078, 0.1, 0.0055), box('#dfe3e8', 0.0115, 0.045, 0, 0.003, 0.055, 0.006)]; },
  // อิฐ's big spanner: an open jaw at one end and a ring at the other, chrome
  wrench: () => { const c = '#c3cad2', d = '#8e969f', A = [];
    A.push(box(c, 0, 0, 0.12, 0.014, 0.034, 0.36), box(d, 0.0075, 0, 0.12, 0.002, 0.016, 0.24), box(d, -0.0075, 0, 0.12, 0.002, 0.016, 0.24));
    for (const s of [1, -1]) A.push(box(c, 0, s * 0.032, 0.342, 0.018, 0.026, 0.085, { x: s * -0.16 }), box(c, 0, s * 0.026, 0.3, 0.018, 0.04, 0.04));
    const g = new THREE.TorusGeometry(0.029, 0.0125, 8, 18); g.rotateY(Math.PI / 2); g.translate(0, 0, -0.085); A.push(paint(g, c)); return A; },
  // the phone held out as a torch: its back to the front, the little lamp at the corner
  phonelight: () => [box('#15161a', 0, -0.075, 0.03, 0.074, 0.012, 0.15), box('#2a2d34', 0, -0.082, 0.03, 0.07, 0.003, 0.146), box('#0b0b0d', 0.018, -0.085, 0.085, 0.024, 0.004, 0.026), box('#ffffff', -0.012, -0.086, 0.09, 0.014, 0.005, 0.014)],
  // a clipboard with the business of the pupils' council
  board: () => [box('#7a5230', -0.012, -0.12, 0.02, 0.008, 0.3, 0.215), box('#f6f6f1', -0.018, -0.13, 0.02, 0.004, 0.26, 0.19), box('#c9ced6', -0.02, 0.012, 0.02, 0.012, 0.022, 0.08), ...[0, 1, 2, 3, 4, 5].map((i) => box('#8a93a6', -0.0205, -0.04 - i * 0.034, 0.02, 0.001, 0.005, 0.15))],
  // rolled up, with a curved handle
  umbrella: () => [rod('#15161b', 0.02, 0.6, 0.026, 0.012), rod('#d8dce2', 0.6, 0.68, 0.006, 0.003), rod('#d8dce2', 0.015, 0.03, 0.028), rod('#2b1a12', -0.1, 0.02, 0.011), box('#2b1a12', 0, 0.018, -0.105, 0.02, 0.05, 0.02)],
  // guns: the grip in the hand, the barrel running on past the fingers, the stock back over the forearm
  rifle: () => [box('#23251f', 0, -0.02, 0.062, 0.042, 0.3, 0.062), box('#1b1c1f', 0, -0.17, 0.055, 0.05, 0.02, 0.066), box('#4a4f38', 0, -0.29, 0.06, 0.05, 0.24, 0.054), box('#17181a', 0, -0.5, 0.066, 0.017, 0.22, 0.017), box('#17181a', 0, -0.61, 0.066, 0.026, 0.05, 0.026),
    box('#17181a', 0, -0.44, 0.092, 0.012, 0.014, 0.05), box('#17181a', 0, 0, 0.012, 0.034, 0.042, 0.075), box('#17181a', 0, -0.115, -0.005, 0.026, 0.056, 0.13, { x: 0.18 }), box('#23251f', 0, 0.02, 0.112, 0.02, 0.17, 0.02), box('#4a4f38', 0, 0.21, 0.05, 0.036, 0.2, 0.05), box('#4a4f38', 0, 0.31, 0.028, 0.038, 0.035, 0.11)],
  smg: () => [box('#1a1b1e', 0, -0.03, 0.058, 0.044, 0.27, 0.06), box('#26282d', 0, -0.2, 0.056, 0.046, 0.1, 0.05), box('#111214', 0, -0.31, 0.06, 0.034, 0.14, 0.034), box('#111214', 0, 0, 0.01, 0.034, 0.042, 0.072), box('#111214', 0, -0.13, -0.022, 0.026, 0.04, 0.14), box('#2f3238', 0, -0.03, 0.105, 0.036, 0.075, 0.034), box('#c8282f', 0, -0.069, 0.106, 0.02, 0.004, 0.02), box('#1a1b1e', 0, 0.19, 0.062, 0.018, 0.2, 0.02), box('#1a1b1e', 0, 0.28, 0.035, 0.03, 0.025, 0.09)],
  goldgun: () => [box('#e0b43a', 0, -0.07, 0.036, 0.028, 0.23, 0.036), box('#f2d06a', 0, -0.07, 0.056, 0.02, 0.22, 0.007), box('#1a1412', 0, 0.008, -0.004, 0.026, 0.044, 0.072), box('#b98d22', 0, -0.055, 0.004, 0.012, 0.05, 0.012), box('#17130d', 0, -0.187, 0.04, 0.012, 0.004, 0.012)],
  pistol: () => [box('#202226', 0, -0.07, 0.036, 0.027, 0.22, 0.034), box('#33363c', 0, -0.075, 0.055, 0.02, 0.2, 0.007), box('#4a2c1a', 0, 0.008, -0.004, 0.026, 0.044, 0.072), box('#15161a', 0, -0.055, 0.004, 0.012, 0.05, 0.012), box('#0b0b0d', 0, -0.182, 0.04, 0.012, 0.004, 0.012)],
  cane: () => [rod('#1a1412', -0.02, 0.78, 0.013, 0.011), rod('#e0b84a', 0.02, 0.05, 0.016), rod('#e0b84a', 0.76, 0.79, 0.014), (() => { const g = new THREE.SphereGeometry(0.03, 12, 9); g.translate(0, 0, -0.035); return paint(g, '#e0b84a'); })()]
};
// Not weapons: what some pupils carry about. In the hand: a plastic glass of ชาเย็น, a pair
// of drumsticks. On a strap (origin: the middle of the thing, +z away from the body): a
// guitar, its neck up along +y (or an electric one, or a bass); a marching drum; a small speaker.
const turn = (g, z, x = 0, y = 0, dz = 0) => { g.rotateZ(z); g.translate(x, y, dz); return g; };
const tube = (color, y0, y1, r0, r1, seg = 14, open = false) => { const g = new THREE.CylinderGeometry(r1, r0, y1 - y0, seg, 1, open); g.translate(0, (y0 + y1) / 2, 0); return paint(g, color); };
const flat = (color, r, y, d, z, sx = 1, x = 0) => { const g = new THREE.CylinderGeometry(r, r, d, 22); g.rotateX(Math.PI / 2); g.scale(sx, 1, 1); g.translate(x, y, z); return paint(g, color); };
// an electric one: a thin body with two horns; `long`: how much longer the neck is
const plugged = (color, guard, long, strings) => {
  const p = [flat(color, 0.15, -0.21, 0.045, 0, 1.05), flat(color, 0.112, -0.06, 0.045, 0, 1.16), flat(guard, 0.1, -0.13, 0.004, 0.024, 0.92, -0.02)];
  for (const s of [1, -1]) p.push(turn(box(color, 0, 0, 0, 0.055, 0.12, 0.044), s * 0.42, s * 0.1, 0.045 - (s < 0 ? 0.015 : 0)));
  for (const y of [-0.07, -0.17]) p.push(box('#101114', 0, y, 0.029, 0.085, 0.03, 0.012));
  p.push(box('#c9ccd0', 0, -0.255, 0.028, 0.08, 0.028, 0.012), box('#c99a5c', 0, 0.24 + long / 2, 0.012, 0.046, 0.5 + long, 0.024), box('#2a1810', 0, 0.23 + long / 2, 0.026, 0.044, 0.52 + long, 0.006), box(color, 0.006, 0.55 + long, 0.01, 0.066, 0.14, 0.018));
  for (let i = 0; i < strings; i++) { const x = (i - (strings - 1) / 2) * 0.011; p.push(box('#e8e4da', x, 0.12 + long / 2, 0.036, 0.0018, 0.76 + long, 0.0018), box('#c9ccd0', 0.05, 0.505 + long + i * 0.095 / strings, 0.012, 0.026, 0.011, 0.011)); }
  return p;
};
Object.assign(PARTS, {
  bass: () => plugged('#a8202c', '#17181b', 0.13, 4),
  // a trumpet: the bell at +z, the mouthpiece at -z; the long loop of its tube, three valves standing up
  trumpet: () => {
    const c = '#e0b03c', d = '#b98a26', pipe = (r0, r1, z0, z1, x = 0, y = 0, k = c, seg = 12) => { const g = new THREE.CylinderGeometry(r1, r0, z1 - z0, seg); g.rotateX(Math.PI / 2); g.translate(x, y, (z0 + z1) / 2); return paint(g, k); };
    const p = [pipe(0.007, 0.007, -0.23, 0.1, 0, 0.026), pipe(0.012, 0.005, -0.262, -0.23, 0, 0.026, '#d9dce0'), pipe(0.008, 0.011, -0.1, 0.12, 0, -0.03), pipe(0.011, 0.02, 0.12, 0.17, 0, -0.03), pipe(0.02, 0.036, 0.17, 0.205, 0, -0.03, c, 16), pipe(0.036, 0.066, 0.205, 0.23, 0, -0.03, c, 18), pipe(0.06, 0.06, 0.2305, 0.2315, 0, -0.03, d, 18)];
    for (const z of [0.1, -0.1]) p.push(box(c, 0, -0.002, z, 0.014, 0.07, 0.014));
    for (const z of [-0.032, 0, 0.032]) p.push(tube(d, -0.06, 0.04, 0.0135, 0.0135, 12).translate(0, 0, z), tube('#eceef0', 0.04, 0.062, 0.004, 0.004, 8).translate(0, 0, z), tube('#eceef0', 0.062, 0.068, 0.01, 0.01, 10).translate(0, 0, z));
    return p;
  },
  electric: () => plugged('#2a62b8', '#f1efe8', 0, 6),
  tea: () => [rod('#e08a3c', -0.045, 0.058, 0.026, 0.034, 0, 0, 14), rod('#f3e3d0', 0.058, 0.068, 0.0345, 0.035, 0, 0, 14), rod('#ffffff', 0.068, 0.071, 0.037, 0.037, 0, 0, 14), rod('#d8262e', 0.06, 0.15, 0.0035, 0.0035, 0.012, 0.004, 6)],
  // hanging from the fingers (-y: down): a thin black school bag, and a portable loudspeaker
  pinkbag: () => {
    const y = -0.03, p = [box('#f07fae', -0.012, y - 0.185, 0, 0.055, 0.25, 0.34), box('#f79ec2', -0.012, y - 0.15, 0, 0.061, 0.17, 0.325), box('#c9527f', -0.012, y - 0.312, 0, 0.06, 0.012, 0.344)];
    for (const s of [1, -1]) p.push(box('#fff3f8', -0.012, y - 0.235, s * 0.1, 0.066, 0.034, 0.03), box('#c9527f', -0.012, y - 0.035, s * 0.065, 0.016, 0.07, 0.016));
    p.push(box('#c9527f', -0.012, y, 0, 0.02, 0.018, 0.146));
    return p;
  },
  bag: () => {
    const y = -0.03, p = [box('#15161a', -0.012, y - 0.185, 0, 0.055, 0.25, 0.36), box('#23252b', -0.012, y - 0.15, 0, 0.061, 0.17, 0.345), box('#0d0e10', -0.012, y - 0.312, 0, 0.06, 0.012, 0.364)];
    for (const s of [1, -1]) p.push(box('#c9ccd0', -0.012, y - 0.235, s * 0.1, 0.066, 0.034, 0.03), box('#15161a', -0.012, y - 0.035, s * 0.065, 0.016, 0.07, 0.016));
    p.push(box('#1c1e23', -0.012, y, 0, 0.02, 0.018, 0.146));
    return p;
  },
  boom: () => {
    const y = -0.03, x = -0.035, p = [box('#1a1c21', x, y - 0.2, 0, 0.15, 0.24, 0.42), box('#e0402a', x, y - 0.2, 0, 0.154, 0.022, 0.425), box('#30343c', x, y - 0.085, 0, 0.13, 0.02, 0.38)];
    for (const s of [1, -1]) {
      p.push(box('#2a2d34', x, y - 0.04, s * 0.13, 0.024, 0.09, 0.024));
      for (const sx of [1, -1]) for (const [color, r, d] of [['#d8dce2', 0.083, 0.004], ['#101114', 0.074, 0.007], ['#ffb02a', 0.032, 0.011]]) { const g = new THREE.CylinderGeometry(r, r, 0.006, 18); g.rotateZ(Math.PI / 2); g.translate(x + sx * (0.075 + d), y - 0.2, s * 0.105); p.push(paint(g, color)); }
    }
    p.push(box('#2a2d34', x, y, 0, 0.026, 0.022, 0.284));
    return p;
  },
  // on the back: a black bag (the mark on it: see armMesh)
  pack: () => {
    const soft = (color, x, y, z, w, h, d, r) => { const g = new RoundedBoxGeometry(w, h, d, 3, r); g.translate(x, y, z); return paint(g, color); };
    const p = [soft('#17181c', 0, 0, 0, 0.3, 0.42, 0.13, 0.05), soft('#1f2127', 0, -0.09, 0.062, 0.25, 0.2, 0.05, 0.022), box('#c22a34', 0, 0.012, 0.085, 0.2, 0.006, 0.004), box('#e8e8e4', 0.092, 0.002, 0.088, 0.008, 0.03, 0.004), soft('#0f1013', 0, 0.215, -0.02, 0.09, 0.035, 0.014, 0.006), box('#c22a34', 0, 0.187, 0.03, 0.17, 0.005, 0.004)];
    p.push(tube('#3f8fd0', -0.17, 0.0, 0.031, 0.031, 12).translate(0.163, 0, 0.0), tube('#f2f2ee', 0.0, 0.032, 0.019, 0.017, 10).translate(0.163, 0, 0.0), box('#0f1013', 0.158, -0.14, 0, 0.05, 0.09, 0.075)); // a bottle in the side pocket
    return p;
  },
  satchel: () => { // a plain school bag for the back
    const soft = (color, x, y, z, w, h, d, r) => { const g = new RoundedBoxGeometry(w, h, d, 3, r); g.translate(x, y, z); return paint(g, color); };
    return [soft('#27406b', 0, 0, 0, 0.29, 0.4, 0.14, 0.05), soft('#30507f', 0, -0.08, 0.066, 0.23, 0.19, 0.05, 0.022), box('#1b2c4a', 0, 0.02, 0.09, 0.19, 0.006, 0.004), box('#d9b04a', 0.086, 0.01, 0.092, 0.008, 0.028, 0.004), soft('#1b2c4a', 0, 0.205, -0.02, 0.09, 0.035, 0.014, 0.006), box('#1b2c4a', 0, 0.176, 0.034, 0.16, 0.005, 0.004)];
  },
  sidebag: () => { // a school bag worn across, at the hip
    const soft = (color, x, y, z, w, h, d, r) => { const g = new RoundedBoxGeometry(w, h, d, 3, r); g.translate(x, y, z); return paint(g, color); };
    return [soft('#2c3a2e', 0, 0, 0.045, 0.34, 0.27, 0.1, 0.035), soft('#3a4c3c', 0, 0.045, 0.088, 0.345, 0.17, 0.028, 0.012), box('#1c241d', 0, -0.045, 0.1, 0.34, 0.008, 0.006), ...[-1, 1].map((s) => box('#c9a24a', s * 0.1, -0.03, 0.106, 0.026, 0.034, 0.006)), ...[-1, 1].map((s) => box('#1c241d', s * 0.155, 0.13, 0.045, 0.03, 0.07, 0.02))];
  },
  // a can for petrol, held by the handle on top, the spout to the front; the smaller yellow one of จูเนียร์; a match and its box (firebugs.js)
  jerry: () => can('#c8202a', '#8f141c', 1), jerry2: () => can('#e0a51f', '#a87512', 0.86),
  match: () => { const y = (c, y0, y1, r) => { const g = new THREE.CylinderGeometry(r, r, Math.abs(y1 - y0), 7); g.translate(0, (y0 + y1) / 2, 0.03); return paint(g, c); }; return [y('#e6cf9c', -0.088, 0.01, 0.0036), y('#a8281f', -0.1, -0.086, 0.0062)]; },
  matchbox: () => [box('#d8b23a', 0, -0.03, 0.018, 0.026, 0.062, 0.042), box('#7a3b22', 0.0135, -0.03, 0.018, 0.0015, 0.058, 0.03), box('#c8202a', -0.0135, -0.03, 0.018, 0.0015, 0.036, 0.028)],
  lunch: () => { // food to take away: a white bag held by its ears, the box inside showing through
    const soft = (color, x, y, z, w, h, d, r) => { const g = new RoundedBoxGeometry(w, h, d, 3, r); g.translate(x, y, z); return paint(g, color); }, y = -0.03, p = [soft('#f3f5f4', -0.012, y - 0.2, 0, 0.13, 0.19, 0.21, 0.035), soft('#f6d9b8', -0.012, y - 0.225, 0, 0.134, 0.075, 0.19, 0.02), box('#d8432f', -0.012, y - 0.225, 0, 0.1365, 0.016, 0.18)];
    for (const s of [1, -1]) { const g = box('#f3f5f4', 0, 0, 0, 0.014, 0.13, 0.03); g.rotateX(s * 0.32); g.translate(-0.012, y - 0.055, s * 0.024); p.push(g); }
    return p;
  },
  // what somebody is about to eat, upright in the hand (+z: up): a box of rice, something on a stick, a bottle, a packet, a cone
  boxmeal: () => [box('#f6f5ef', 0, -0.06, 0.07, 0.25, 0.19, 0.06), box('#f2e7cf', -0.04, -0.06, 0.104, 0.14, 0.16, 0.024), box('#b5662c', 0.065, -0.04, 0.108, 0.08, 0.1, 0.03), box('#4f9a3f', 0.065, -0.12, 0.106, 0.07, 0.04, 0.024)],
  skewer: () => [rod('#d9b27a', -0.09, 0.3, 0.005), ...[0.09, 0.15, 0.21, 0.27].map((z, i) => rod(i % 2 ? '#a8571f' : '#c0702a', z - 0.027, z + 0.027, 0.027, 0.024, 0, 0, 10))],
  fishmeal: () => [rod('#d9b27a', -0.1, 0.42, 0.006), box('#8a5a2c', 0, 0, 0.2, 0.035, 0.1, 0.24), box('#6e4420', 0, 0, 0.345, 0.03, 0.07, 0.07), box('#6e4420', 0, 0, 0.055, 0.016, 0.13, 0.05), ...[0.14, 0.2, 0.26].map((z) => box('#3a2413', 0, 0, z, 0.038, 0.085, 0.012))],
  bottle: () => [rod('#7fd0ea', -0.06, 0.19, 0.042, 0.042, 0, 0, 12), rod('#f2f6f8', 0.08, 0.15, 0.044, 0.044, 0, 0, 12), rod('#7fd0ea', 0.19, 0.24, 0.042, 0.017, 0, 0, 12), rod('#2a62b8', 0.24, 0.27, 0.02, 0.02, 0, 0, 10)],
  snack: () => [box('#e8402c', 0, -0.015, 0.14, 0.17, 0.055, 0.25), box('#ffd23a', 0, 0.015, 0.15, 0.13, 0.012, 0.11), box('#ffd23a', 0, -0.045, 0.15, 0.13, 0.012, 0.11), box('#c9ccd0', 0, -0.015, 0.27, 0.17, 0.026, 0.018), box('#c9ccd0', 0, -0.015, 0.01, 0.17, 0.026, 0.018)],
  cone: () => [rod('#d9a45c', -0.07, 0.14, 0.008, 0.05, 0, 0, 12), rod('#fbf3df', 0.14, 0.18, 0.06, 0.056, 0, 0, 12), rod('#fbf3df', 0.18, 0.24, 0.054, 0.022, 0, 0, 12)],
  bowl: () => [rod('#f4f1e8', 0.01, 0.12, 0.06, 0.115, 0, -0.06, 16), rod('#c9782c', 0.114, 0.126, 0.106, 0.106, 0, -0.06, 16), box('#e9dcb0', 0.03, -0.07, 0.13, 0.1, 0.03, 0.016), box('#5aa043', -0.04, -0.04, 0.132, 0.04, 0.04, 0.014), rod('#a5713c', 0.1, 0.28, 0.005, 0.005, 0.06, -0.1), rod('#a5713c', 0.1, 0.28, 0.005, 0.005, 0.078, -0.09)],
  sticks: () => [rod('#d9b27a', -0.1, 0.28, 0.0065, 0.005, -0.008), rod('#d9b27a', -0.1, 0.27, 0.0065, 0.005, 0.01, 0.006)],
  guitar: () => {
    const p = [];
    for (const [r, y, sx] of [[0.17, -0.2, 1.08], [0.128, 0.02, 1.04], [0.13, -0.09, 0.98]]) p.push(flat('#7a4420', r, y, 0.085, 0, sx), flat('#d9a45c', r * 0.97, y, 0.006, 0.044, sx));
    p.push(flat('#1b120c', 0.046, -0.04, 0.003, 0.0485), box('#3a2114', 0, -0.23, 0.05, 0.13, 0.022, 0.01), box('#3a2114', 0, 0.3, 0.035, 0.046, 0.46, 0.024), box('#1c1410', 0, 0.23, 0.051, 0.044, 0.58, 0.006), box('#3a2114', 0, 0.585, 0.03, 0.066, 0.13, 0.018));
    for (const x of [-0.013, 0, 0.013]) p.push(box('#e8e4da', x, 0.15, 0.0565, 0.0018, 0.78, 0.0018));
    for (const s of [1, -1]) for (const y of [0.55, 0.585, 0.62]) p.push(box('#c9ccd0', s * 0.042, y, 0.03, 0.02, 0.012, 0.012));
    return p;
  },
  drum: () => {
    const p = [tube('#c8202a', -0.085, 0.085, 0.17, 0.17, 20), tube('#f4f1e8', 0.085, 0.092, 0.163, 0.163, 20)];
    for (const y of [-0.085, 0.08]) p.push(tube('#d8dce2', y - 0.008, y + 0.012, 0.176, 0.176, 20));
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; p.push(box('#d8dce2', Math.sin(a) * 0.176, 0, Math.cos(a) * 0.176, 0.01, 0.15, 0.01)); }
    p.push(turn(box('#f4f1e8', 0, 0, 0, 0.024, 0.3, 0.008), 0.5, 0.11, 0.2, -0.16), turn(box('#f4f1e8', 0, 0, 0, 0.024, 0.3, 0.008), -0.5, -0.11, 0.2, -0.16));
    return p;
  },
  speaker: () => [box('#20242c', 0, 0, 0, 0.2, 0.1, 0.075), box('#c8202a', 0, 0, 0, 0.206, 0.018, 0.08), ...[-0.055, 0.055].flatMap((x) => { const ring = (color, r, z) => { const g = new THREE.CylinderGeometry(r, r, 0.006, 16); g.rotateX(Math.PI / 2); g.translate(x, 0, z); return paint(g, color); }; return [ring('#8f959e', 0.036, 0.04), ring('#0f1013', 0.03, 0.043)]; }), box('#0f1013', 0, 0.062, 0, 0.14, 0.012, 0.02)]
});
// which of those it is, by its name; and all of them (what others are told is in somebody's hand: online.js)
export const EATS = ['boxmeal', 'skewer', 'fishmeal', 'bottle', 'snack', 'cone', 'bowl'];
export function eatable(name) {
  const has = (l) => l.some((w) => name.includes(w));
  return has(['ปลา']) && name.includes('ย่าง') ? 'fishmeal' : has(['ไอติม']) ? 'cone' : !has(['ขนม']) && has(['น้ำเปล่า', 'น้ำเย็น', 'น้ำอัดลม', 'นม', 'ชา', 'โอเลี้ยง', 'น้ำหวาน', 'กาแฟ', 'น้ำแดง', 'โกโก้', 'ปั่น']) ? 'bottle' : has(['ก๋วยเตี๋ยว', 'เส้น', 'เกาเหลา', 'มาม่า', 'ต้มยำ', 'บะหมี่', 'เย็นตาโฟ', 'ขนมจีน']) ? 'bowl' : has(['ปิ้ง', 'ลูกชิ้น', 'ไก่ทอด', 'ไส้กรอก']) && !has(['ข้าว']) ? 'skewer' : has(['ขนม', 'กล้วย', 'บ๊วย', 'ไข่ต้ม', 'กรอบ']) ? 'snack' : 'boxmeal';
}
// นิกเก้, which is not that other make: the name, and a tick the wrong way up
let nikke = null;
function nikkeMark() {
  if (nikke) return nikke;
  const c = document.createElement('canvas'); c.width = 256; c.height = 160;
  const x = c.getContext('2d'); x.fillStyle = '#f4f4f0'; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
  x.font = `italic 800 92px ${FONT}`; x.fillText('นิกเก้', 128, 100);
  x.beginPath(); x.moveTo(34, 122); x.quadraticCurveTo(48, 104, 74, 112); x.quadraticCurveTo(140, 128, 232, 152); x.quadraticCurveTo(120, 146, 72, 134); x.quadraticCurveTo(50, 128, 34, 122); x.fill();
  nikke = new THREE.Mesh(new THREE.PlaneGeometry(0.21, 0.131), litMat({ map: texFromCanvas(c, { repeat: false }), transparent: true, alphaTest: 0.35 }, { roughness: 0.6 }));
  return nikke;
}
// the barrel of ปืนหักคอ, from the hinge on (and a little behind it), and the round that comes out of it
const along = (color, y0, y1, r, z = 0.03, seg = 14) => { const g = new THREE.CylinderGeometry(r, r, Math.abs(y1 - y0), seg); g.translate(0, (y0 + y1) / 2, z); return paint(g, color); };
const BARREL = () => [along('#b9bfc7', -0.215, 0.07, 0.0215), along('#d3d8de', -0.219, -0.2, 0.0232), along('#0b0b0d', -0.2205, -0.21, 0.017), along('#0b0b0d', 0.066, 0.0708, 0.0165), box('#d3d8de', 0, -0.075, 0.0525, 0.009, 0.28, 0.006), box('#8d949d', 0, -0.03, 0.006, 0.018, 0.12, 0.018)];
const ROUND = () => [along('#b3241f', 0, 0.056, 0.0145), along('#d2a63c', 0.05, 0.066, 0.0152), along('#e3bd58', 0.063, 0.0665, 0.0168)];
const geos = {};
export function armMesh(kind) {
  const m = new THREE.Mesh(geos[kind] || (geos[kind] = mergeGeometries(PARTS[kind]())), material());
  m.castShadow = true;
  if (kind === 'breaker') { // `fold`: 0 shut, 1 broken open
    const part = (k, f) => { const t = new THREE.Mesh(geos[k] || (geos[k] = mergeGeometries(f())), material()); t.castShadow = true; return t; }, t = part('barrel', BARREL), q = part('round', ROUND); t.position.set(0, -0.075, 0.018); t.add(q); m.add(t);
    m.userData.fold = (k) => { t.rotation.x = 0.85 * k; q.position.y = 0.04 * k; q.visible = k > 0.02; };
    m.userData.fold(0);
  }
  if (kind === 'pack') { const k = nikkeMark(), l = new THREE.Mesh(k.geometry, k.material); l.position.set(0, -0.09, 0.0885); m.add(l); }
  if (kind === 'sling') { // the rubber bands and the pouch: stretched back with `pull` (metres)
    const g = mergeGeometries([box('#d8a23a', 0.037, 0.5, 0.108, 0.005, 1, 0.007, {}), box('#d8a23a', -0.037, 0.5, 0.108, 0.005, 1, 0.007, {})]), pouch = new THREE.Mesh(mergeGeometries([box('#3a2417', 0, 0, 0.108, 0.075, 0.01, 0.028)]), material());
    const bands = new THREE.Mesh(g, material());
    m.add(bands, pouch);
    m.userData.pull = (d) => { const k = Math.max(0.05, d); bands.scale.set(1, k, 1); pouch.position.y = k; };
    m.userData.pull(0);
  }
  return m;
}
