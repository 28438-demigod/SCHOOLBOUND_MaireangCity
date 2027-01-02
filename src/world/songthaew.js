// The songthaew of ลุงอูด (user): a pickup with a roof over its bed and a bench along either side, standing at the
// roadside before the school. It goes nowhere by itself: whoever talks to ลุงอูด beside it is taken along, the
// picture goes dark, and they are there (game/farm.js). So the same truck stands at every place it goes to.
import * as THREE from 'three';
import { G } from '../core/game.js';
import { M } from './builder.js';
import { MT, signMat } from './props.js';

// one of them: nose to +z
export function songthaew(B, x, z, rot, y = 0) {
  B.setFrame(x, y, z, rot);
  const body = M('songPaint', { color: 0x6b4022, rough: 0.35, metal: 0.25, envI: 1.1 }), band = M('songBand', { color: 0xf3f1ea, rough: 0.4 }), dark = MT.black, glass = M('songGlass', { color: 0x1d2b36, rough: 0.08, metal: 0.3, envI: 1.5 });
  const b = (m, x0, y0, z0, sx, sy, sz, o = {}) => B.box(m, x0, y0, z0, sx, sy, sz, { cast: false, ...o });
  // the frame, the cab and the bonnet
  b(dark, 0, 0.42, -0.1, 1.5, 0.16, 4.7);
  b(body, 0, 0.78, 1.75, 1.66, 0.6, 1.25, { cast: true }); b(body, 0, 1.1, 1.7, 1.5, 0.06, 1.1);
  b(body, 0, 0.78, 0.52, 1.7, 0.66, 1.3, { cast: true }); b(body, 0, 1.78, 0.45, 1.56, 0.08, 1.16, { cast: true });
  for (const s of [-1, 1]) { b(body, s * 0.79, 1.43, 1.06, 0.06, 0.66, 0.08); b(body, s * 0.79, 1.43, 0.42, 0.06, 0.66, 0.07); b(body, s * 0.79, 1.43, -0.1, 0.06, 0.66, 0.1); b(glass, s * 0.785, 1.43, 0.74, 0.03, 0.6, 0.56); b(glass, s * 0.785, 1.43, 0.16, 0.03, 0.6, 0.44); b(band, s * 0.86, 0.72, 0.5, 0.02, 0.1, 1.2); b(dark, s * 0.87, 1.0, 0.16, 0.03, 0.04, 0.16); b(dark, s * 0.98, 1.22, 1.0, 0.18, 0.2, 0.07); }
  b(glass, 0, 1.43, 1.08, 1.46, 0.6, 0.04); b(glass, 0, 1.43, -0.12, 1.4, 0.5, 0.04);
  // its face: lamps, grille, bumper, a plain number plate
  b(dark, 0, 0.84, 2.385, 0.86, 0.22, 0.03); for (let i = 0; i < 3; i++) b(MT.steel, 0, 0.77 + i * 0.07, 2.405, 0.84, 0.015, 0.01);
  for (const s of [-1, 1]) { b(MT.lampOn, s * 0.62, 0.86, 2.39, 0.3, 0.2, 0.04); b(MT.orange, s * 0.62, 0.71, 2.385, 0.28, 0.07, 0.04); }
  b(MT.steel, 0, 0.5, 2.42, 1.7, 0.18, 0.14); b(MT.white, 0, 0.5, 2.5, 0.36, 0.13, 0.01);
  // the bed: floor, low sides, the benches, the roof on its posts, a step and a rail at the back
  b(body, 0, 0.62, -1.45, 1.72, 0.08, 2.45, { cast: true }); for (const s of [-1, 1]) { b(body, s * 0.85, 0.86, -1.45, 0.05, 0.46, 2.45, { cast: true }); b(band, s * 0.88, 0.9, -1.45, 0.015, 0.12, 2.4); }
  b(body, 0, 0.9, -0.24, 1.7, 0.5, 0.05);
  for (const s of [-1, 1]) { b(MT.red, s * 0.6, 1.03, -1.45, 0.38, 0.08, 2.36); b(MT.metal, s * 0.6, 0.83, -1.45, 0.3, 0.34, 0.06); b(MT.red, s * 0.81, 1.34, -1.45, 0.05, 0.22, 2.36); }
  for (const s of [-1, 1]) for (const k of [-2.6, -1.45, -0.3]) b(MT.steel, s * 0.82, 1.55, k, 0.05, 1.3, 0.05);
  b(band, 0, 2.22, -1.3, 1.86, 0.06, 2.95, { cast: true }); b(body, 0, 2.17, -1.3, 1.9, 0.07, 3.0); for (const s of [-1, 1]) b(MT.steel, s * 0.34, 2.06, -1.45, 0.03, 0.03, 2.3);
  b(MT.steel, 0, 0.36, -2.86, 1.2, 0.05, 0.34); for (const s of [-1, 1]) { b(MT.steel, s * 0.62, 1.25, -2.72, 0.04, 1.8, 0.04); b(MT.red, s * 0.74, 0.74, -2.69, 0.16, 0.2, 0.03); }
  B.plane(signMat('ไม้เรียง – ทานพอ', { bg: '#f3f1ea', fg: '#5a3218', w: 512, h: 96 }), 0, 2.4, 0.2, 1.5, 0.28); b(band, 0, 2.4, 0.18, 1.56, 0.32, 0.03);
  for (const s of [-1, 1]) B.plane(signMat('สองแถวลุงอูด', { bg: '#6b4022', fg: '#ffffff', w: 512, h: 96 }), s * 0.886, 0.72, -1.45, 1.5, 0.24, { rot: s * Math.PI / 2 });
  // wheels
  for (const s of [-1, 1]) for (const k of [1.55, -1.55]) { const g = new THREE.CylinderGeometry(0.34, 0.34, 0.22, 18); g.rotateZ(Math.PI / 2); B.geo(dark, g, { lx: s * 0.74, ly: 0.34, lz: k, cast: false }); const h = new THREE.CylinderGeometry(0.18, 0.18, 0.03, 12); h.rotateZ(Math.PI / 2); B.geo(MT.steel, h, { lx: s * 0.86, ly: 0.34, lz: k, cast: false }); b(dark, s * 0.84, 0.7, k, 0.06, 0.1, 0.84); }
  B.collider(0, 1.1, -0.15, 1.76, 2.2, 5.1, { walkable: false });
  // where ลุงอูด stands beside it (on its left), and where one gets off
  const q = (lx, lz) => B.toWorld(lx, 0, lz), stand = q(1.75, 0.5), off = q(2.6, -1.9);
  B.setFrame(0, 0, 0, 0);
  return { x, z, rot, stand: [...stand, rot + Math.PI / 2], off: [...off, rot + Math.PI / 2] };
}
export function stop(B, id, name, label, x, z, rot) { const s = songthaew(B, x, z, rot); (G.world.spots.stops ||= []).push({ id, name, label, ...s }); return s; }
