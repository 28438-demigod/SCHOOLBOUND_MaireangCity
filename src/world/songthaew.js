// The songthaew of ลุงอูด (user): a pickup with a roof over its bed and a bench along either side, standing at the
// roadside before the school. It goes nowhere by itself: whoever talks to ลุงอูด beside it is taken along, the
// picture goes dark, and they are there (game/farm.js). So the same truck stands at every place it goes to.
import * as THREE from 'three';
import { G } from '../core/game.js';
import { M, beamGeo } from './builder.js';
import { MT, signMat } from './props.js';

// one of them: nose to +z
export function songthaew(B, x, z, rot, y = 0) {
  B.setFrame(x, y, z, rot);
  const body = M('songPaint', { color: 0x6b4022, rough: 0.35, metal: 0.25, envI: 1.1 }), band = M('songBand', { color: 0xf3f1ea, rough: 0.4 }), dark = MT.black, glass = M('songGlass', { color: 0x1d2b36, rough: 0.08, metal: 0.3, envI: 1.5 });
  const b = (m, x0, y0, z0, sx, sy, sz, o = {}) => B.box(m, x0, y0, z0, sx, sy, sz, { cast: false, ...o });
  // (user: a Toyota Tiger, brown: a long low nose with a slope to it, round shoulders, flares over the wheels, a cab and a
  // half with small windows behind the doors; no maker's badge)
  const slant = (m, from, to, w, h, o = {}) => B.geo(m, beamGeo(from, to, w, h), { cast: false, ...o }), chrome = MT.steel, dim = M('songShade', { color: 0x54311a, rough: 0.5, metal: 0.2 });
  b(dark, 0, 0.42, -0.1, 1.5, 0.16, 4.7);
  b(body, 0, 0.74, 1.82, 1.66, 0.44, 1.2, { cast: true }); slant(body, [0, 1.06, 1.12], [0, 0.95, 2.36], 1.56, 0.12, { cast: true }); slant(body, [0, 1.11, 1.14], [0, 0.995, 2.3], 0.84, 0.05); b(body, 0, 0.93, 1.3, 1.64, 0.18, 0.6); // the nose, its bonnet with a raised middle
  for (const s of [-1, 1]) slant(dim, [s * 0.43, 1.125, 1.16], [s * 0.43, 1.01, 2.28], 0.015, 0.02);
  b(body, 0, 0.74, 0.44, 1.7, 0.6, 1.66, { cast: true }); b(body, 0, 1.06, 0.44, 1.64, 0.08, 1.62); b(body, 0, 1.8, 0.2, 1.42, 0.07, 1.1, { cast: true }); b(body, 0, 1.765, 0.2, 1.5, 0.05, 1.2); // the cab, its roof
  slant(glass, [0, 1.1, 1.14], [0, 1.77, 0.76], 1.4, 0.03); for (const s of [-1, 1]) slant(body, [s * 0.75, 1.08, 1.17], [s * 0.72, 1.79, 0.77], 0.07, 0.07); // the windscreen lies back
  b(glass, 0, 1.44, -0.37, 1.34, 0.46, 0.04);
  for (const s of [-1, 1]) {
    b(glass, s * 0.765, 1.42, 0.42, 0.03, 0.6, 0.72); slant(glass, [s * 0.765, 1.16, 0.92], [s * 0.765, 1.56, 0.74], 0.03, 0.16); b(glass, s * 0.765, 1.42, -0.17, 0.03, 0.5, 0.3); // the door's window, the small one behind it
    b(body, s * 0.77, 1.42, 0.02, 0.06, 0.68, 0.08); b(body, s * 0.77, 1.42, -0.36, 0.06, 0.68, 0.09); b(dark, s * 0.775, 1.115, 0.35, 0.03, 0.03, 1.4);
    for (const z of [1.0, 0.0]) b(dim, s * 0.853, 0.78, z, 0.008, 0.52, 0.014); b(chrome, s * 0.862, 0.94, 0.14, 0.025, 0.045, 0.15); b(dark, s * 0.97, 1.2, 0.9, 0.2, 0.17, 0.08); // the door, its handle, the mirror
    b(band, s * 0.856, 0.68, 0.44, 0.01, 0.045, 1.62); b(dark, s * 0.84, 0.47, 0.44, 0.06, 0.07, 1.6); // a thin line along it, the sill
    for (const k of [1.55, -1.55]) { b(body, s * 0.865, 0.8, k, 0.07, 0.09, 0.66); for (const e of [-1, 1]) slant(body, [s * 0.865, 0.82, k + e * 0.3], [s * 0.865, 0.52, k + e * 0.47], 0.07, 0.09); } // the flares
  }
  // its face: a grille in a chrome frame, wide lamps drawn round the corners, the blinkers outside them, a thick bumper
  b(chrome, 0, 0.84, 2.425, 0.74, 0.21, 0.03); b(dark, 0, 0.84, 2.435, 0.66, 0.15, 0.025); for (let i = 0; i < 2; i++) b(chrome, 0, 0.81 + i * 0.06, 2.45, 0.66, 0.014, 0.01); b(chrome, 0, 0.84, 2.452, 0.1, 0.06, 0.012);
  for (const s of [-1, 1]) { b(MT.lampOn, s * 0.555, 0.845, 2.42, 0.34, 0.18, 0.05); b(MT.orange, s * 0.775, 0.845, 2.38, 0.11, 0.17, 0.1); b(MT.lampOn, s * 0.55, 0.5, 2.535, 0.16, 0.08, 0.01); }
  b(body, 0, 0.66, 2.44, 1.7, 0.1, 0.1); b(chrome, 0, 0.53, 2.45, 1.74, 0.17, 0.16); b(dark, 0, 0.4, 2.42, 1.56, 0.1, 0.12); b(MT.white, 0, 0.53, 2.54, 0.36, 0.12, 0.01);
  // the bed: floor, low sides, the benches, the roof on its posts, a step and a rail at the back
  b(body, 0, 0.62, -1.45, 1.72, 0.08, 2.45, { cast: true }); for (const s of [-1, 1]) { b(body, s * 0.85, 0.86, -1.45, 0.05, 0.46, 2.45, { cast: true }); b(band, s * 0.88, 0.9, -1.45, 0.015, 0.12, 2.4); }
  b(body, 0, 0.9, -0.42, 1.7, 0.5, 0.05);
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
