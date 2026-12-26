// The top of the hill beside the school (user: น้องแว่น stands up there): a level place on the edge
// with the whole school below it, a few boulders and a bench of bamboo, and a trodden path that comes
// up the gentle side from behind the closed toilets.
import * as THREE from 'three';
import { rng } from '../core/util.js';
import { G } from '../core/game.js';
import { litMat, ribbonGeo } from './builder.js';
import { drapeGeo } from './terrain.js';

export const TOP = [-99, -10];
export const PATH = [[-73.5, -57], [-80, -61], [-88, -59.5], [-95, -52], [-98.5, -42], [-99, -30], [-98.6, -20], [-98.8, -12], [-99.6, -8.6]];
export function lookoutPads(TR) { TR.addPad({ x: TOP[0], z: TOP[1], hx: 2.6, hz: 3.4, rot: 0, h: null, f: 4.5 }); }
export function lookoutClear(x, z) {
  if (Math.hypot(x - TOP[0], z - TOP[1]) < 7 || (x > -99 && x < -84 && z > -22 && z < 4)) return true; // (and the view)
  return PATH.some((p, i) => { if (!i) return false; const [ax, az] = PATH[i - 1], dx = p[0] - ax, dz = p[1] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - ax - dx * t, z - az - dz * t) < 1.8; });
}
export function lookout(B, { mDirt }, smooth) {
  const TR = G.terrain, R = rng(4949), [X, Z] = TOP;
  B.setFrame(0, 0, 0, 0); B.chunkOverride = 'lookout';
  B.geo(mDirt, drapeGeo(ribbonGeo(smooth(PATH, 6), 1.5, 4, 0), TR, 0.03, 1), { cast: false, noDrape: true });
  const stone = litMat({ color: 0x9a8a74 }, { roughness: 0.95 }), bamboo = litMat({ color: 0xc2a25a }, { roughness: 0.7 });
  const rock = (x, z, a, b, c, rot) => { // a sunken boulder, uneven all round
    const g = new THREE.SphereGeometry(1, 16, 11), q = g.attributes.position, k = R.range(0, 9);
    for (let i = 0; i < q.count; i++) { const px = q.getX(i), py = q.getY(i), pz = q.getZ(i), w = 1 + 0.12 * Math.sin(px * 3.1 + k) * Math.cos(pz * 2.7 - k) + 0.08 * Math.sin(py * 5 + k * 2); q.setXYZ(i, px * w * a, py * w * b, pz * w * c); }
    g.computeVertexNormals(); g.rotateY(rot); g.translate(x, TR.h(x, z) + b * 0.24, z);
    B.geo(stone, g, { noDrape: true });
    B.collider(x, b * 0.2, z, a * 1.6, b * 1.9, c * 1.6);
  };
  rock(X - 1.6, Z + 4.6, 0.95, 0.75, 0.8, 0.4); rock(X - 0.1, Z + 5.2, 0.55, 0.42, 0.6, 1.2); rock(X + 1.3, Z - 4.4, 0.7, 0.5, 0.6, 2.1); rock(X - 2.9, Z - 3.6, 0.5, 0.4, 0.45, 0.2);
  // the bench: two trestles and five canes, facing the school
  B.setFrame(X - 2.1, 0, Z + 0.4, Math.PI / 2);
  for (const s of [-1, 1]) { for (const d of [-0.16, 0.16]) B.cylinder(bamboo, s * 0.72, 0.21, d, 0.03, 0.035, 0.42, 7); B.box(bamboo, s * 0.72, 0.4, 0, 0.045, 0.045, 0.44); }
  for (let i = 0; i < 5; i++) B.geo(bamboo, new THREE.CylinderGeometry(0.034, 0.034, 1.75, 8).rotateZ(Math.PI / 2), { ly: 0.445, lz: -0.18 + i * 0.09 });
  B.collider(0, 0.24, 0, 1.8, 0.48, 0.46);
  const y = TR.h(X, Z), seats = [-0.45, 0.45].map((lx) => { const [x, , z] = B.toWorld(lx, 0, 0.06); return { x, y, z, h: B.frame.rot, taken: null }; });
  G.world.rooms.set('lookout', { id: 'lookout', name: 'จุดชมวิวบนเขา', label: 'จุดชมวิวบนเขา', type: 'yard', building: null, buildingName: '', floor: 0, teacher: null, center: [X, y, Z], seats, nodes: {}, bounds: { x: X, z: Z, hx: 3.6, hz: 3.8, rot: 0, y0: y - 0.6, y1: y + 2.6 } });
  B.chunkOverride = null; B.setFrame(0, 0, 0, 0);
}
