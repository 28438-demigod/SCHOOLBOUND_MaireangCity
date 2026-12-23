// What people carry in their hands: ไม้คมแฝก, the slingshot, a policeman's baton, a
// knife, an umbrella, a walking stick. Each is one small mesh in the frame of the
// forearm: -y runs on to the fingers, +z is up when the arm is held out in front.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMat } from '../world/builder.js';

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
  fist: { name: 'มือเปล่า', icon: '👊' },
  stick: { name: 'ไม้คมแฝก', icon: '🏏', reach: 2.05, dmg: 60, life: 2, dur: 0.56, price: 150 },
  sling: { name: 'หนังสติ๊ก', icon: '🎯', dmg: 34, life: 1, dur: 0.75, price: 150 }
};
// What the soldiers shoot with (npc.js gunStep). hit: the chance of a shot at a player who
// stands still close by; it falls with distance, and with how fast the player moves.
export const GUNS = {
  rifle: { dmg: 4, burst: 3, gap: 0.12, rest: [1.3, 2.1], hit: 0.5, range: [8, 15], muzzle: [0, -0.64, 0.066], two: true, run: 4.6 },
  smg: { dmg: 3, burst: 5, gap: 0.08, rest: [1.1, 1.8], hit: 0.42, range: [4, 8.5], muzzle: [0, -0.4, 0.06], two: true, run: 5.1 },
  goldgun: { dmg: 11, burst: 1, gap: 0.2, rest: [0.8, 1.25], hit: 0.6, range: [4, 9], muzzle: [0, -0.2, 0.04], two: false, run: 4.7 }
};
export const AMMO = { pack: 15, price: 20, max: 200 };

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
  baton: () => [rod('#141518', -0.09, 0.44, 0.0165, 0.0155), rod('#2a2c31', -0.1, 0.05, 0.019), rod('#3a3d44', 0.05, 0.058, 0.026)],
  knife: () => [box('#1b1b1e', 0, 0.0, 0, 0.018, 0.1, 0.026), box('#9aa0a6', 0, -0.054, 0, 0.022, 0.008, 0.036), box('#d9dee3', 0, -0.115, 0.001, 0.0035, 0.115, 0.022), box('#eef2f5', 0, -0.176, 0.004, 0.003, 0.022, 0.013, { x: -0.3 })],
  // rolled up, with a curved handle
  umbrella: () => [rod('#15161b', 0.02, 0.6, 0.026, 0.012), rod('#d8dce2', 0.6, 0.68, 0.006, 0.003), rod('#d8dce2', 0.015, 0.03, 0.028), rod('#2b1a12', -0.1, 0.02, 0.011), box('#2b1a12', 0, 0.018, -0.105, 0.02, 0.05, 0.02)],
  // guns: the grip in the hand, the barrel running on past the fingers, the stock back over the forearm
  rifle: () => [box('#23251f', 0, -0.02, 0.062, 0.042, 0.3, 0.062), box('#1b1c1f', 0, -0.17, 0.055, 0.05, 0.02, 0.066), box('#4a4f38', 0, -0.29, 0.06, 0.05, 0.24, 0.054), box('#17181a', 0, -0.5, 0.066, 0.017, 0.22, 0.017), box('#17181a', 0, -0.61, 0.066, 0.026, 0.05, 0.026),
    box('#17181a', 0, -0.44, 0.092, 0.012, 0.014, 0.05), box('#17181a', 0, 0, 0.012, 0.034, 0.042, 0.075), box('#17181a', 0, -0.115, -0.005, 0.026, 0.056, 0.13, { x: 0.18 }), box('#23251f', 0, 0.02, 0.112, 0.02, 0.17, 0.02), box('#4a4f38', 0, 0.21, 0.05, 0.036, 0.2, 0.05), box('#4a4f38', 0, 0.31, 0.028, 0.038, 0.035, 0.11)],
  smg: () => [box('#1a1b1e', 0, -0.03, 0.058, 0.044, 0.27, 0.06), box('#26282d', 0, -0.2, 0.056, 0.046, 0.1, 0.05), box('#111214', 0, -0.31, 0.06, 0.034, 0.14, 0.034), box('#111214', 0, 0, 0.01, 0.034, 0.042, 0.072), box('#111214', 0, -0.13, -0.022, 0.026, 0.04, 0.14), box('#2f3238', 0, -0.03, 0.105, 0.036, 0.075, 0.034), box('#c8282f', 0, -0.069, 0.106, 0.02, 0.004, 0.02), box('#1a1b1e', 0, 0.19, 0.062, 0.018, 0.2, 0.02), box('#1a1b1e', 0, 0.28, 0.035, 0.03, 0.025, 0.09)],
  goldgun: () => [box('#e0b43a', 0, -0.07, 0.036, 0.028, 0.23, 0.036), box('#f2d06a', 0, -0.07, 0.056, 0.02, 0.22, 0.007), box('#1a1412', 0, 0.008, -0.004, 0.026, 0.044, 0.072), box('#b98d22', 0, -0.055, 0.004, 0.012, 0.05, 0.012), box('#17130d', 0, -0.187, 0.04, 0.012, 0.004, 0.012)],
  cane: () => [rod('#1a1412', -0.02, 0.78, 0.013, 0.011), rod('#e0b84a', 0.02, 0.05, 0.016), rod('#e0b84a', 0.76, 0.79, 0.014), (() => { const g = new THREE.SphereGeometry(0.03, 12, 9); g.translate(0, 0, -0.035); return paint(g, '#e0b84a'); })()]
};
const geos = {};
export function armMesh(kind) {
  const m = new THREE.Mesh(geos[kind] || (geos[kind] = mergeGeometries(PARTS[kind]())), material());
  m.castShadow = true;
  if (kind === 'sling') { // the rubber bands and the pouch: stretched back with `pull` (metres)
    const g = mergeGeometries([box('#d8a23a', 0.037, 0.5, 0.108, 0.005, 1, 0.007, {}), box('#d8a23a', -0.037, 0.5, 0.108, 0.005, 1, 0.007, {})]), pouch = new THREE.Mesh(mergeGeometries([box('#3a2417', 0, 0, 0.108, 0.075, 0.01, 0.028)]), material());
    const bands = new THREE.Mesh(g, material());
    m.add(bands, pouch);
    m.userData.pull = (d) => { const k = Math.max(0.05, d); bands.scale.set(1, k, 1); pouch.position.y = k; };
    m.userData.pull(0);
  }
  return m;
}
