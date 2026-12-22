// Procedural low-poly humans with a tiny rigid skeleton (one draw call each).
// Used for the player (third-person / mirror views) and every NPC.
import * as THREE from 'three';
import { litMat } from '../world/builder.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { clamp, lerp, damp } from '../core/util.js';

export const SKIN = { light: '#e9c3a0', tan: '#c99572', brown: '#b07a55', dark: '#8a5a3c' };
const PE_SHIRT = { shirt: '#86b8e8', shirtStyle: 'polo', collar: '#f2ea2a', crest: true };
export const OUTFITS = {
  white: { shirt: '#f4f5f2', shirtStyle: 'short', pants: '#1f2747', pantsStyle: 'long', shoes: '#1a1a1a', socks: '#f2f2f2', emb: '#1d2a6b', label: 'ชุดนักเรียน (เสื้อขาว)' },
  whiteShorts: { shirt: '#f4f5f2', shirtStyle: 'short', pants: '#22305c', pantsStyle: 'shorts', shoes: '#1a1a1a', socks: '#f2f2f2', emb: '#1d2a6b', label: 'ชุดนักเรียน ม.ต้น (ขาสั้น)' },
  // light blue polo, yellow collar and sleeve edges, round crest on the pocket (from the player's photo)
  pe: { ...PE_SHIRT, pants: '#1f2f6b', pantsStyle: 'long', shoes: '#f4f4f4', socks: '#f2f2f2', emb: '#1338a8', label: 'ชุดพละ (ฟ้า-เหลือง)' },
  activity: { shirt: '#5fd06a', shirtStyle: 'polo', pants: '#1f2747', pantsStyle: 'long', shoes: '#1a1a1a', socks: '#f2f2f2', emb: '#ffffff', label: 'เสื้อกิจกรรม (เขียว)' },
  scout: { shirt: '#8a7a4a', shirtStyle: 'short', pants: '#6d5f38', pantsStyle: 'shorts', shoes: '#3a2a1a', socks: '#6d5f38', emb: '#ffd21f', label: 'ชุดลูกเสือ' },
  casual: { shirt: '#2f2f35', shirtStyle: 'tee', pants: '#3b5f8f', pantsStyle: 'long', shoes: '#e8e8e8', socks: '#f2f2f2', emb: '#ff4d4d', label: 'ชุดไปรเวท' }
};

const MORE_HAIR = ['bowl', 'side', 'middle', 'twoblock', 'curly', 'mullet', 'mohawk', 'shaved'];
// what the player can choose from
export const HAIR_CHOICES = { short: 'สั้นเรียบ', crew: 'เกรียน', shaved: 'โกน', spiky: 'ตั้งชี้', up: 'เจลตั้ง', bowl: 'หน้าม้า', side: 'ปัดข้าง', middle: 'แสกกลาง', twoblock: 'ทูบล็อก', curly: 'หยิก', mullet: 'รากไทร', mohawk: 'โมฮอว์ก' };

const BONES = ['root', 'hips', 'spine', 'head', 'armL', 'foreL', 'armR', 'foreR', 'thighL', 'shinL', 'thighR', 'shinR'];
const BI = Object.fromEntries(BONES.map((b, i) => [b, i]));
const PARENT = { hips: 'root', spine: 'hips', head: 'spine', armL: 'spine', foreL: 'armL', armR: 'spine', foreR: 'armR', thighL: 'hips', shinL: 'thighL', thighR: 'hips', shinR: 'thighR' };

let sharedMat = null;
const skinMat = () => sharedMat || (sharedMat = litMat({ vertexColors: true }, { roughness: 0.72 }));

function part(list, bone, color, sx, sy, sz, cx, cy, cz, opts = {}) {
  let g;
  if (opts.dome) g = new THREE.SphereGeometry(0.5, 12, 5, 0, Math.PI * 2, 0, Math.PI / 2);
  else if (opts.sphere) g = new THREE.SphereGeometry(0.5, 10, 8);
  else if (opts.cyl) g = new THREE.CylinderGeometry(0.5 * (opts.top ?? 1), 0.5, 1, opts.seg || 8, opts.rows || 1);
  else g = new THREE.BoxGeometry(1, 1, 1);
  g = g.index ? g.toNonIndexed() : g;
  g.deleteAttribute('uv');
  g.scale(sx, sy, sz);
  if (opts.rx) g.rotateX(opts.rx);
  if (opts.rz) g.rotateZ(opts.rz);
  if (opts.ry) g.rotateY(opts.ry);
  // torso and head parts are authored relative to the waist (spine origin)
  g.translate(cx, cy + ((bone === 'spine' || bone === 'head') ? (list.waist || 0) : 0), cz);
  const n = g.attributes.position.count;
  const c = new THREE.Color(color);
  const col = new Float32Array(n * 3), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    // subtle vertical shading for a less flat look
    const k = opts.flat ? 1 : 0.92 + 0.08 * (g.attributes.normal.getY(i) * 0.5 + 0.5);
    col[i * 3] = c.r * k; col[i * 3 + 1] = c.g * k; col[i * 3 + 2] = c.b * k;
    si[i * 4] = BI[bone]; sw[i * 4] = 1;
    if (opts.drape) {
      // skirts hang from the hips but follow the thighs (and shins, if long),
      // so they fold over the lap when sitting and swing when walking
      const d = opts.drape, y = g.attributes.position.getY(i), x = g.attributes.position.getX(i);
      const leg = clamp((d.top - y) / (d.top - d.knee), 0, 1), low = clamp((d.knee - y) / 0.12, 0, 1);
      const left = clamp(0.5 + x / d.w, 0, 1);
      const w = [1 - leg, leg * left, leg * (1 - left)];
      si.set([BI.hips, BI[low > 0.5 ? 'shinL' : 'thighL'], BI[low > 0.5 ? 'shinR' : 'thighR'], 0], i * 4);
      sw.set([w[0], w[1], w[2], 0], i * 4);
    }
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
  list.push(g);
}

export class Humanoid {
  constructor(o = {}) {
    this.o = o = Object.assign({
      height: 1.68, female: false, skin: SKIN.tan, hair: '#141414', hairStyle: 'short',
      shirt: '#f4f5f2', shirtStyle: 'short', pants: '#1f2747', pantsStyle: 'long', skirt: false,
      shoes: '#1a1a1a', socks: '#f2f2f2', emb: '#1d2a6b', build: 1, glasses: false, tie: null, belt: '#1a1a1a', cap: null, apron: null,
      slim: 1, belly: 0, long: false, print: null
    }, o);
    const H = o.height, f = o.female;
    this.H = H;
    const J = this.J = {
      ankle: 0.045 * H, knee: 0.285 * H, hip: 0.52 * H, waist: 0.6 * H, chest: 0.72 * H, shoulder: 0.815 * H,
      neck: 0.845 * H, headC: 0.925 * H, sx: (f ? 0.1 : 0.115) * H * o.build, hx: 0.055 * H,
      elbow: 0.815 * H - 0.175 * H, wrist: 0.815 * H - 0.32 * H
    };
    // bones
    const bones = {};
    const pos = {
      root: [0, 0, 0], hips: [0, J.hip, 0], spine: [0, J.waist - J.hip, 0], head: [0, J.neck - J.waist, 0],
      armL: [J.sx, J.shoulder - J.waist, 0], foreL: [0, J.elbow - J.shoulder, 0],
      armR: [-J.sx, J.shoulder - J.waist, 0], foreR: [0, J.elbow - J.shoulder, 0],
      thighL: [J.hx, 0, 0], shinL: [0, J.knee - J.hip, 0], thighR: [-J.hx, 0, 0], shinR: [0, J.knee - J.hip, 0]
    };
    for (const n of BONES) { const b = new THREE.Bone(); b.name = n; b.position.set(...pos[n]); bones[n] = b; }
    for (const n of BONES) if (PARENT[n]) bones[PARENT[n]].add(bones[n]);
    this.bones = bones;

    const P = [];
    P.waist = J.waist;
    const W = o.build;
    const shirtDark = new THREE.Color(o.shirt).multiplyScalar(0.85).getStyle();
    // --- legs
    for (const side of [1, -1]) {
      const th = side > 0 ? 'thighL' : 'thighR', sh = side > 0 ? 'shinL' : 'shinR';
      const x = side * J.hx;
      const legW = 0.075 * H * W * o.slim, legD = 0.08 * H * W * o.slim;
      const shortsLen = (J.hip - J.knee) * 0.55;
      if (o.skirt) {
        part(P, th, o.skirt, legW * 0.85, J.hip - J.knee, legD * 0.85, x, (J.hip + J.knee) / 2, 0); // under the skirt: cloth-coloured, so it never pokes through
      } else if (o.pantsStyle === 'shorts') {
        part(P, th, o.pants, legW * 1.1, shortsLen, legD * 1.1, x, J.hip - shortsLen / 2, 0);
        part(P, th, o.skin, legW * 0.8, J.hip - J.knee - shortsLen, legD * 0.8, x, J.knee + (J.hip - J.knee - shortsLen) / 2, 0);
      } else {
        part(P, th, o.pants, legW, J.hip - J.knee + 0.02, legD, x, (J.hip + J.knee) / 2, 0);
      }
      const sockH = o.pantsStyle === 'shorts' || o.skirt ? (J.knee - J.ankle) * 0.45 : 0;
      if (o.pantsStyle === 'long' && !o.skirt) {
        part(P, sh, o.pants, legW * 0.92, J.knee - J.ankle + 0.02, legD * 0.9, x, (J.knee + J.ankle) / 2, 0);
      } else {
        part(P, sh, o.skin, legW * 0.72, J.knee - J.ankle - sockH, legD * 0.72, x, J.ankle + sockH + (J.knee - J.ankle - sockH) / 2, 0);
        part(P, sh, o.socks, legW * 0.76, sockH, legD * 0.76, x, J.ankle + sockH / 2, 0);
      }
      // shoe
      part(P, sh, o.shoes, legW * 0.95, J.ankle + 0.02, 0.155 * H, x, (J.ankle + 0.02) / 2, 0.025 * H);
    }
    // --- pelvis + skirt
    const hipW = (f ? 0.2 : 0.19) * H * W, bodyD = 0.115 * H * W;
    part(P, 'hips', o.skirt ? o.skirt : o.pants, hipW * (o.skirt ? 0.8 : 1), J.waist - J.hip + 0.04 * H, bodyD * (o.skirt ? 0.8 : 1), 0, (J.hip + J.waist) / 2 - 0.02 * H, 0);
if (o.skirt) {
      const top = J.waist + 0.01 * H, hem = o.long ? J.ankle + 0.05 * H : J.knee - 0.01 * H, len = top - hem;
      const sw = hipW * (o.long ? 1.16 : 1.25), sd = bodyD * 1.45, topK = o.long ? 0.82 : 0.72;
      const drape = { top: J.hip + 0.01 * H, knee: J.knee, w: hipW * 0.7 };
      part(P, 'hips', o.skirt, sw, len, sd, 0, (top + hem) / 2, 0, { cyl: true, top: topK, seg: 12, rows: 5, drape });
      // small motifs lying on the cloth: t = 0 at the waist, 1 at the hem
      const motif = (color, a, t, w, h) => {
        const r = 0.5 * (topK + (1 - topK) * t) * 1.02;
        part(P, 'hips', color, w, h, 0.006, Math.sin(a) * r * sw, top - t * len, Math.cos(a) * r * sd, { ry: Math.atan2(Math.sin(a) / sd, Math.cos(a) / sw), flat: true, drape });
      };
      if (o.print) for (let k = 0; k < 26; k++) motif(o.print[k % o.print.length], k * 2.4, 0.08 + ((k * 0.37) % 0.84), 0.021 * H, 0.018 * H);
      if (o.hem) for (const [t, h] of [[0.96, 0.03], [0.86, 0.008]]) for (let k = 0; k < 12; k++) motif(o.hem, (k + 0.5) / 12 * Math.PI * 2, t, sw * 0.27, h * H);
    }
    if (o.belt && !o.skirt && o.shirtStyle !== 'tee') part(P, 'hips', o.belt, hipW * 1.02, 0.022 * H, bodyD * 1.02, 0, J.waist - 0.01 * H, 0);
    // --- torso
    const chestW = (f ? 0.2 : 0.235) * H * W;
    part(P, 'spine', o.shirt, hipW * 0.98, J.chest - J.waist + 0.02, bodyD * 0.98, 0, (J.waist + J.chest) / 2 - J.waist, 0);
    part(P, 'spine', o.shirt, chestW, J.shoulder - J.chest + 0.035 * H, bodyD * 1.05, 0, (J.chest + J.shoulder) / 2 - J.waist + 0.012 * H, 0);
    if (f) part(P, 'spine', o.shirt, chestW * 0.75, 0.05 * H, 0.03 * H, 0, J.chest - J.waist + 0.02 * H, bodyD * 0.5);
    const bf = bodyD * (o.belly ? 0.5 * (1.1 + 0.2 * o.belly) * 0.96 + 0.015 : 0.53);
    // shirt details: placket buttons, collar, pocket + embroidery
    if (o.shirtStyle !== 'tee') {
      if (o.collar) part(P, 'spine', o.collar, 0.022 * H, 0.085 * H, 0.006, 0, J.shoulder - J.waist - 0.03 * H, bf, { flat: true }); // short placket of a polo
      else part(P, 'spine', shirtDark, 0.012 * H, J.shoulder - J.waist - 0.02 * H, 0.004, 0, (J.shoulder - J.waist) / 2, bf, { flat: true });
      for (const s of [1, -1]) part(P, 'spine', o.collar || o.shirt, 0.06 * H, 0.025 * H, 0.05 * H, s * 0.03 * H, J.shoulder - J.waist + 0.025 * H, bodyD * 0.38, { rz: s * 0.5, ry: s * 0.35 });
    }
    if (o.shirtStyle === 'short' || o.shirtStyle === 'polo') {
      // pocket on wearer's left (+x), initials on wearer's right (-x)
      part(P, 'spine', shirtDark, 0.055 * H, 0.06 * H, 0.004, 0.06 * H, J.chest - J.waist + 0.02 * H, bf, { flat: true });
      if (o.crest) {
        const y = J.chest - J.waist + 0.022 * H, z = bf + bodyD * 0.008;
        for (const [c, q, dz] of [['#eef1f4', 0.036, 0], ['#5d7486', 0.028, 0.002], ['#dfe6ea', 0.014, 0.004]]) part(P, 'spine', c, q * H, 0.004, q * H, 0.06 * H, y, z + dz, { cyl: true, seg: 14, rx: Math.PI / 2, flat: true });
      } else {
        part(P, 'spine', o.emb, 0.05 * H, 0.012 * H, 0.004, -0.06 * H, J.chest - J.waist + 0.05 * H, (bf + bodyD * 0.005), { flat: true });
        part(P, 'spine', o.emb, 0.04 * H, 0.008 * H, 0.004, 0.06 * H, J.chest - J.waist + 0.065 * H, (bf + bodyD * 0.005), { flat: true });
      }
    }
    if (o.shirtStyle === 'tee') part(P, 'spine', o.emb, 0.09 * H, 0.06 * H, 0.004, 0, J.chest - J.waist + 0.01 * H, (bf + bodyD * 0.010), { flat: true });
    if (o.tie) part(P, 'spine', o.tie, 0.045 * H, 0.04 * H, 0.02 * H, 0, J.shoulder - J.waist - 0.01 * H, (bf + bodyD * 0.030));
    if (o.apron) part(P, 'spine', o.apron, hipW * 1.02, J.shoulder - J.hip, 0.01, 0, (J.hip + J.shoulder) / 2 - J.waist - 0.05 * H, bodyD * 0.56);
    // fuller figures: a rounded torso instead of the flat box
    if (o.belly) part(P, 'spine', o.shirt, hipW * (1.04 + 0.06 * o.belly), J.shoulder - J.waist - 0.02 * H, bodyD * (1.1 + 0.2 * o.belly), 0, (J.shoulder - J.waist) / 2 - 0.012 * H, 0.004 * H, { cyl: true, top: 0.86, seg: 16 });
    const front = bodyD * (o.belly ? 0.5 * (1.1 + 0.2 * o.belly) * 0.96 + 0.02 : 0.535), chestY = J.chest - J.waist;
    const spine = (color, w, h, x, y, z = front, opt = {}) => part(P, 'spine', color, w * H, h * H, 0.005, x * H, y, z, { flat: true, ...opt });
    if (o.print) for (let k = 0; k < 16; k++) {
      const back = k % 2 ? 1 : -1;
      spine(o.print[k % o.print.length], 0.02, 0.017, ((k * 0.61) % 1 - 0.5) * 0.15 * W, (0.12 + (k * 0.29) % 0.8) * (J.shoulder - J.waist), back > 0 ? front : -front);
    }
    if (o.camo) {
      // army print: blotches on the shirt, sleeves and trousers
      const r = (k, m) => ((k * 0.618 + m * 0.37) % 1);
      for (let k = 0; k < 18; k++) spine(o.camo[k % o.camo.length], 0.03 + r(k, 1) * 0.03, 0.02 + r(k, 2) * 0.02, (r(k, 3) - 0.5) * 0.17 * W, r(k, 4) * (J.shoulder - J.waist) * 0.95, (k % 2 ? 1 : -1) * front);
      for (const side of [1, -1]) for (let k = 0; k < 8; k++) {
        const up = k < 4, y = up ? J.knee + r(k, 1) * (J.hip - J.knee) : J.ankle + 0.04 * H + r(k, 1) * (J.knee - J.ankle - 0.05 * H);
        part(P, (up ? 'thigh' : 'shin') + (side > 0 ? 'L' : 'R'), o.camo[k % o.camo.length], 0.032 * H, 0.03 * H, 0.004, side * J.hx + (r(k, 2) - 0.5) * 0.03 * H, y, (k % 2 ? 1 : -1) * 0.041 * H * W, { flat: true });
        if (k < 6) part(P, (k < 3 ? 'arm' : 'fore') + (side > 0 ? 'L' : 'R'), o.camo[(k + 1) % o.camo.length], 0.004, 0.028 * H, 0.03 * H, side * (J.sx + 0.012 * H + 0.0375 * H * W), (k < 3 ? J.shoulder - 0.03 * H - k * 0.045 * H : J.elbow - 0.03 * H - (k - 3) * 0.04 * H), (r(k, 3) - 0.5) * 0.03 * H, { flat: true });
      }
    }
    if (o.suit) {
      // open jacket: white shirt in the V, lapels
      spine('#f7f7f4', 0.06, 0.13, 0, J.shoulder - J.waist - 0.055 * H, front * 1.0);
      for (const sd of [1, -1]) part(P, 'spine', o.suit, 0.03 * H, 0.14 * H, 0.012, sd * 0.034 * H, J.shoulder - J.waist - 0.06 * H, (front + bodyD * 0.015), { rz: sd * -0.22, flat: true });
      part(P, 'spine', o.tieColor || '#8c1d2f', 0.018 * H, 0.12 * H, 0.008, 0, J.shoulder - J.waist - 0.06 * H, (front + bodyD * 0.020), { flat: true });
    }
    if (o.race) {
      // racing shirt: side stripes and a chequered band
      for (const sd of [1, -1]) { spine(o.race[0], 0.018, 0.2, sd * 0.085 * W, chestY - 0.01 * H, (front + bodyD * 0.010)); spine(o.race[0], 0.018, 0.2, sd * 0.085 * W, chestY - 0.01 * H, -(front + bodyD * 0.010)); }
      for (let c = 0; c < 8; c++) for (let q = 0; q < 2; q++) spine((c + q) % 2 ? '#111111' : '#f4f4f4', 0.017, 0.017, (c - 3.5) * 0.017, chestY + 0.035 * H + q * 0.017 * H, (front + bodyD * 0.015));
      spine(o.race[1], 0.09, 0.022, 0, chestY + 0.006 * H, (front + bodyD * 0.015));
    }
    if (o.amulet) {
      for (const sd of [1, -1]) part(P, 'spine', '#d9b23a', 0.006 * H, 0.1 * H, 0.006, sd * 0.022 * H, J.shoulder - J.waist - 0.03 * H, (front + bodyD * 0.015), { rz: sd * -0.42, flat: true });
      part(P, 'spine', '#d9b23a', 0.026 * H, 0.034 * H, 0.012, 0, chestY + 0.028 * H, (front + bodyD * 0.025), { flat: true });
      part(P, 'spine', '#6b4a24', 0.016 * H, 0.022 * H, 0.014, 0, chestY + 0.028 * H, (front + bodyD * 0.030), { flat: true });
    }
    if (o.sash) {
      // Thai dress: sabai across the chest, gold belt
      for (const z of [1, -1]) part(P, 'spine', o.sash, 0.075 * H, 0.27 * H, 0.01, 0.01 * H, (J.shoulder - J.waist) * 0.52, z * (front + bodyD * 0.010), { rz: z * -0.62 * z, flat: true });
      for (const z of [1, -1]) part(P, 'spine', '#e0b84a', 0.01 * H, 0.27 * H, 0.012, 0.045 * H, (J.shoulder - J.waist) * 0.5, z * (front + bodyD * 0.013), { rz: -0.62, flat: true });
      part(P, 'spine', '#e0b84a', hipW * 1.06, 0.026 * H, bodyD * 1.1, 0, 0.005 * H, 0);
    }
    if (o.emblem === 'bull') {
      // bull-fighting shirt: a bull's head on the chest
      const y = chestY + 0.012 * H, z = (front + bodyD * 0.010);
      spine('#141414', 0.045, 0.05, 0, y, z); spine('#141414', 0.03, 0.03, 0, y - 0.034 * H, z);
      for (const sd of [1, -1]) { spine('#141414', 0.03, 0.012, sd * 0.034, y + 0.016 * H, z); part(P, 'spine', '#f4e9c8', 0.01 * H, 0.04 * H, 0.006, sd * 0.045 * H, y + 0.04 * H, z, { rz: sd * 0.35, flat: true }); spine('#ffffff', 0.007, 0.007, sd * 0.012, y + 0.008 * H, z + 0.002); }
      spine('#f4e9c8', 0.13, 0.012, 0, chestY - 0.055 * H, z);
    }
    if (o.catSuit) {
      // blue cat costume: round white tummy, red collar, yellow bell
      part(P, 'spine', o.catSuit === true ? '#f7f7f4' : o.catSuit, hipW * 0.72, 0.14 * H, 0.09, 0, chestY * 0.72, front - 0.008, { sphere: true });
      part(P, 'spine', '#9fb0bc', hipW * 0.42, 0.005 * H, 0.006, 0, chestY * 0.8, front + 0.037, { flat: true });
      part(P, 'spine', '#d8262e', 0.1 * H, 0.018 * H, 0.1 * H, 0, J.shoulder - J.waist + 0.03 * H, 0, { cyl: true, seg: 12 });
      part(P, 'spine', '#ffd21f', 0.03 * H, 0.03 * H, 0.03 * H, 0, J.shoulder - J.waist + 0.016 * H, 0.056 * H, { sphere: true });
    }
    if (o.whistle) {
      for (const sd of [1, -1]) part(P, 'spine', '#1a1a1a', 0.005 * H, 0.1 * H, 0.005, sd * 0.02 * H, J.shoulder - J.waist - 0.03 * H, (front + bodyD * 0.010), { rz: sd * -0.38, flat: true });
      part(P, 'spine', '#ffd21f', 0.024 * H, 0.014 * H, 0.014 * H, 0, chestY + 0.03 * H, (front + bodyD * 0.025));
    }
    if (o.trimmer) {
      // brush cutter slung on the back: engine, tank, long shaft, guard
      const z = -bodyD * 0.5 - 0.075 * H;
      part(P, 'spine', '#e2561f', 0.12 * H, 0.1 * H, 0.09 * H, 0, chestY + 0.03 * H, z);
      part(P, 'spine', '#f2f2ee', 0.1 * H, 0.05 * H, 0.08 * H, 0, chestY - 0.05 * H, z);
      part(P, 'spine', '#2a2a2a', 0.05 * H, 0.05 * H, 0.03 * H, 0.03 * H, chestY + 0.03 * H, z - 0.055 * H);
      part(P, 'spine', '#c9ccd0', 0.016 * H, 0.86 * H, 0.016 * H, -0.05 * H, chestY + 0.02 * H, z - 0.01 * H, { rz: 0.72, cyl: true, seg: 6 });
      part(P, 'spine', '#e2561f', 0.11 * H, 0.02 * H, 0.1 * H, 0.235 * H, chestY - 0.31 * H, z - 0.01 * H, { rz: 0.5 });
      for (const sd of [1, -1]) part(P, 'spine', '#e2561f', 0.018 * H, J.shoulder - J.waist + 0.01 * H, 0.006, sd * 0.055 * H, (J.shoulder - J.waist) / 2, (front + bodyD * 0.015), { flat: true });
    }
    // --- arms
    for (const side of [1, -1]) {
      const a = side > 0 ? 'armL' : 'armR', fo = side > 0 ? 'foreL' : 'foreR';
      const x = side * (J.sx + 0.012 * H);
      const armW = 0.058 * H * W;
      const up = J.shoulder - J.elbow;
      const longArm = o.shirtStyle === 'long' || o.longSleeve;
      const sleeve = longArm ? up + 0.01 : up * 0.55;
      part(P, a, o.shirt, armW * 1.25, sleeve + 0.02 * H, armW * 1.25, x, J.shoulder - sleeve / 2 + 0.01 * H, 0);
      if (o.collar && !longArm) part(P, a, o.collar, armW * 1.28, 0.012 * H, armW * 1.28, x, J.shoulder - sleeve + 0.012 * H, 0);
      if (sleeve < up) part(P, a, o.skin, armW, up - sleeve, armW, x, J.elbow + (up - sleeve) / 2, 0);
      const low = J.elbow - J.wrist;
      if (longArm) {
        part(P, fo, o.shirt, armW * 1.05, low, armW * 1.05, x, J.elbow - low / 2, 0);
      } else part(P, fo, o.skin, armW * 0.9, low, armW * 0.9, x, J.elbow - low / 2, 0);
      part(P, fo, o.glove || o.skin, armW * (o.glove ? 1.15 : 0.85), 0.065 * H, armW * (o.glove ? 1.15 : 0.55), x, J.wrist - 0.03 * H, 0.005 * H, { sphere: !!o.glove });
      if (o.stick && side < 0) part(P, fo, '#a9783f', 0.014 * H, 0.014 * H, 0.42 * H, x, J.wrist - 0.035 * H, 0.15 * H, { cyl: false });
    }
    // --- neck + head
    const hb = J.neck - J.waist; // head bone local origin is at neck
    part(P, 'head', o.skin, 0.05 * H, 0.05 * H, 0.05 * H, 0, hb + 0.012 * H, 0, { cyl: true, seg: 8 });
    const hw = 0.092 * H, hh = 0.12 * H, hd = 0.108 * H;
    const hc = hb + (J.headC - J.neck);
    part(P, 'head', o.skin, hw, hh, hd, 0, hc, 0.004 * H, { sphere: true });
    part(P, 'head', o.skin, hw * 0.92, hh * 0.55, hd * 0.85, 0, hc - hh * 0.2, 0.008 * H);
    // ears
    for (const s of [1, -1]) part(P, 'head', o.skin, 0.012 * H, 0.03 * H, 0.02 * H, s * hw * 0.5, hc, 0);
    // face
    const fz = hd * 0.5 + 0.004 * H;
    for (const s of [1, -1]) {
      part(P, 'head', '#f8f8f4', 0.017 * H, 0.009 * H, 0.004, s * 0.021 * H, hc + 0.008 * H, fz - 0.006 * H, { flat: true });
      part(P, 'head', '#2a1a10', 0.008 * H, 0.009 * H, 0.004, s * 0.021 * H, hc + 0.008 * H, fz - 0.004 * H, { flat: true });
      part(P, 'head', o.hair, 0.022 * H, 0.0045 * H, 0.006, s * 0.021 * H, hc + 0.02 * H, fz - 0.007 * H, { flat: true, rz: -s * 0.1 });
    }
    part(P, 'head', new THREE.Color(o.skin).multiplyScalar(0.92).getStyle(), 0.014 * H, 0.022 * H, 0.012 * H, 0, hc - 0.006 * H, fz - 0.002 * H);
    part(P, 'head', f ? '#b8505a' : '#8a4a40', 0.022 * H, 0.004 * H, 0.004, 0, hc - 0.03 * H, fz - 0.009 * H, { flat: true });
    if (o.glasses) {
      for (const s of [1, -1]) part(P, 'head', '#111', 0.026 * H, 0.016 * H, 0.004, s * 0.022 * H, hc + 0.008 * H, fz + 0.002 * H, { flat: true });
    }
    if (o.mask) {
      part(P, 'head', o.mask, hw * 0.86, hh * 0.4, 0.022 * H, 0, hc - hh * 0.27, fz - 0.004 * H);
      for (const s of [1, -1]) part(P, 'head', o.mask, 0.004 * H, 0.006 * H, hd * 0.5, s * hw * 0.5, hc - hh * 0.12, hd * 0.24, { flat: true });
    }
    // hair styles
    const hairTop = hc + hh * 0.5;
    if (o.helmet || o.hood) {
      if (o.helmet && o.female) { // hair showing below the helmet
        part(P, 'head', o.hair, hw * 1.12, hh * 0.62, hd * 0.5, 0, hc - hh * 0.12, -hd * 0.28);
        for (const s of [1, -1]) part(P, 'head', o.hair, 0.012 * H, hh * 0.55, hd * 0.5, s * hw * 0.55, hc - hh * 0.1, -0.012 * H);
      }
    } else if (o.hairStyle === 'short' || o.hairStyle === 'spiky' || o.hairStyle === 'crew') {
      const vol = o.hairStyle === 'spiky' ? 0.03 * H : o.hairStyle === 'crew' ? 0.012 * H : 0.02 * H;
      part(P, 'head', o.hair, hw * 1.06, vol + 0.03 * H, hd * 1.04, 0, hairTop - 0.01 * H + vol / 2, 0, { sphere: false });
      part(P, 'head', o.hair, hw * 1.08, hh * 0.45, hd * 0.5, 0, hc + hh * 0.12, -hd * 0.3);
      for (const s of [1, -1]) part(P, 'head', o.hair, 0.01 * H, hh * 0.35, hd * 0.7, s * hw * 0.52, hc + hh * 0.18, -0.01 * H);
      // fringe
      part(P, 'head', o.hair, hw * 0.98, 0.022 * H, 0.02 * H, 0, hc + hh * 0.36, hd * 0.44);
      if (o.hairStyle === 'spiky') for (let i = 0; i < 7; i++) {
        const ax = (i - 3) * 0.013 * H;
        part(P, 'head', o.hair, 0.016 * H, 0.03 * H, 0.016 * H, ax, hairTop + 0.018 * H, (i % 2 ? 0.01 : -0.012) * H, { rx: (i % 2 ? 0.4 : -0.3), rz: (i - 3) * 0.12 });
      }
    } else if (o.hairStyle === 'bob' || o.hairStyle === 'long' || o.hairStyle === 'pony') {
      part(P, 'head', o.hair, hw * 1.1, 0.04 * H, hd * 1.08, 0, hairTop, 0);
      const len = o.hairStyle === 'long' ? hh * 1.2 : hh * 0.75;
      part(P, 'head', o.hair, hw * 1.14, len, hd * 0.55, 0, hc + hh * 0.35 - len / 2, -hd * 0.3);
      for (const s of [1, -1]) part(P, 'head', o.hair, 0.014 * H, len * 0.9, hd * 0.65, s * hw * 0.55, hc + hh * 0.35 - len * 0.45, -0.005 * H);
      part(P, 'head', o.hair, hw * 1.0, 0.03 * H, 0.022 * H, 0, hc + hh * 0.34, hd * 0.45);
      if (o.hairStyle === 'pony') part(P, 'head', o.hair, 0.035 * H, 0.12 * H, 0.035 * H, 0, hc - 0.02 * H, -hd * 0.65, { rx: 0.3 });
      if (o.bow) part(P, 'head', o.bow, 0.06 * H, 0.025 * H, 0.02 * H, 0, hc + hh * 0.1, -hd * 0.62);
    } else if (o.hairStyle === 'ear') {
      // cut straight at the ear lobes
      const len = hh * 0.56;
      part(P, 'head', o.hair, hw * 1.12, 0.042 * H, hd * 1.08, 0, hairTop, 0);
      part(P, 'head', o.hair, hw * 1.16, len, hd * 0.58, 0, hc + hh * 0.38 - len / 2, -hd * 0.28);
      for (const s of [1, -1]) part(P, 'head', o.hair, 0.018 * H, len, hd * 0.8, s * hw * 0.56, hc + hh * 0.38 - len / 2, 0.004 * H);
      part(P, 'head', o.hair, hw * 1.02, 0.03 * H, 0.022 * H, 0, hc + hh * 0.33, hd * 0.45);
    } else if (o.hairStyle === 'bun') {
      // swept back into a bun
      part(P, 'head', o.hair, hw * 1.08, 0.036 * H, hd * 1.04, 0, hairTop, -0.004 * H);
      part(P, 'head', o.hair, hw * 1.1, hh * 0.62, hd * 0.55, 0, hc + hh * 0.1, -hd * 0.29);
      for (const s of [1, -1]) part(P, 'head', o.hair, 0.012 * H, hh * 0.4, hd * 0.6, s * hw * 0.53, hc + hh * 0.2, -0.012 * H);
      part(P, 'head', o.hair, 0.062 * H, 0.062 * H, 0.055 * H, 0, hc + hh * 0.34, -hd * 0.66, { sphere: true });
      if (o.sash) part(P, 'head', '#e0b84a', 0.07 * H, 0.012 * H, 0.012 * H, 0, hc + hh * 0.48, -hd * 0.62);
    } else if (o.hairStyle === 'up') {
      // gelled straight up
      part(P, 'head', o.hair, hw * 1.05, 0.03 * H, hd * 1.02, 0, hairTop - 0.004 * H, 0);
      part(P, 'head', o.hair, hw * 1.08, hh * 0.5, hd * 0.5, 0, hc + hh * 0.12, -hd * 0.3);
      for (const s of [1, -1]) part(P, 'head', o.hair, 0.01 * H, hh * 0.35, hd * 0.7, s * hw * 0.52, hc + hh * 0.18, -0.01 * H);
      for (let r = 0; r < 3; r++) for (let i = 0; i < 5; i++) part(P, 'head', o.hair, 0.02 * H, (0.07 + ((i * 3 + r * 2) % 4) * 0.008) * H, 0.022 * H, (i - 2) * 0.018 * H, hairTop + 0.035 * H, (1 - r) * 0.03 * H, { cyl: true, top: 0.15, seg: 5, rz: (2 - i) * 0.13, rx: (1 - r) * 0.16 });
    } else if (o.hairStyle === 'thin') {
      // short back and sides, thinner on top
      part(P, 'head', o.hair, hw * 1.06, hh * 0.42, hd * 0.45, 0, hc + hh * 0.12, -hd * 0.3);
      for (const s of [1, -1]) part(P, 'head', o.hair, 0.008 * H, hh * 0.3, hd * 0.62, s * hw * 0.51, hc + hh * 0.16, -0.012 * H);
      for (let i = 0; i < 5; i++) part(P, 'head', o.hair, 0.007 * H, 0.012 * H, hd * 0.8, (i - 2) * 0.015 * H, hairTop - 0.003 * H - Math.abs(i - 2) * 0.004 * H, -0.006 * H);
    } else if (MORE_HAIR.includes(o.hairStyle)) {
      const st = o.hairStyle, h = (...a) => part(P, 'head', o.hair, ...a);
      const cap = (vol, side, back) => { // hair on top, down the sides and the back
        h(hw * 1.07, vol + 0.03 * H, hd * 1.05, 0, hairTop - 0.01 * H + vol / 2, 0);
        h(hw * 1.09, hh * back, hd * 0.5, 0, hc + hh * (0.36 - back / 2), -hd * 0.3);
        for (const s of [1, -1]) h(0.012 * H, hh * side, hd * 0.72, s * hw * 0.53, hc + hh * (0.38 - side / 2), -0.008 * H);
      };
      const lock = (w, len, x, y, rz = 0, z = hd * 0.47, rx = -0.12) => h(w * H, len * H, 0.02 * H, x * H, y, z, { rz, rx });
      const brow = hc + hh * 0.36;
      if (st === 'bowl') { // straight fringe all round
        cap(0.022 * H, 0.52, 0.62);
        for (let i = 0; i < 5; i++) lock(0.022, 0.042, (i - 2) * 0.0185, brow - 0.004 * H);
      } else if (st === 'side') { // parted, swept to one side
        cap(0.026 * H, 0.34, 0.45);
        h(hw * 1.0, 0.024 * H, hd * 0.9, 0.004 * H, hairTop + 0.026 * H, 0.004 * H, { rz: 0.13 });
        for (let i = 0; i < 4; i++) lock(0.026, 0.034 + i * 0.004, (i - 1.2) * 0.02, brow + (0.012 - i * 0.005) * H, 0.55);
      } else if (st === 'middle') { // parted in the middle, a curtain each side
        cap(0.024 * H, 0.5, 0.55);
        for (const s of [1, -1]) { lock(0.03, 0.03, s * 0.014, brow + 0.012 * H, s * 0.75); lock(0.022, 0.05, s * 0.037, brow - 0.006 * H, s * 0.25); }
      } else if (st === 'twoblock') { // full on top with a fringe, shaved close at the sides
        h(hw * 1.14, 0.058 * H, hd * 1.12, 0, hairTop + 0.004 * H, 0.002 * H);
        h(hw * 1.03, hh * 0.4, hd * 0.44, 0, hc + hh * 0.12, -hd * 0.3);
        for (const s of [1, -1]) h(0.005 * H, hh * 0.3, hd * 0.62, s * hw * 0.5, hc + hh * 0.18, -0.01 * H);
        for (let i = 0; i < 5; i++) lock(0.024, 0.036 + (i % 2) * 0.008, (i - 2) * 0.019, brow + 0.002 * H, (i - 1) * 0.09);
      } else if (st === 'curly') {
        cap(0.012 * H, 0.36, 0.5);
        for (let i = 0; i < 26; i++) { const a = i * 2.4, q = Math.sqrt((i + 0.5) / 26); h(0.034 * H, 0.032 * H, 0.034 * H, Math.cos(a) * q * hw * 0.55, hairTop + (0.03 - q * q * 0.03) * H, Math.sin(a) * q * hd * 0.55, { sphere: true }); }
        for (let i = 0; i < 5; i++) h(0.026 * H, 0.026 * H, 0.024 * H, (i - 2) * 0.019 * H, brow + 0.006 * H, hd * 0.45, { sphere: true });
      } else if (st === 'mullet') { // short in front, long at the neck
        cap(0.022 * H, 0.32, 0.6);
        h(hw * 0.95, hh * 0.75, 0.022 * H, 0, hc - hh * 0.35, -hd * 0.5, { rx: 0.12 });
        for (let i = 0; i < 4; i++) lock(0.022, 0.026, (i - 1.5) * 0.02, brow + 0.012 * H, (i - 1.5) * 0.15);
      } else if (st === 'mohawk') {
        for (const s of [1, -1]) h(0.005 * H, hh * 0.32, hd * 0.66, s * hw * 0.5, hc + hh * 0.2, -0.01 * H);
        h(hw * 1.01, hh * 0.4, hd * 0.42, 0, hc + hh * 0.14, -hd * 0.3); h(hw * 1.0, 0.014 * H, hd * 0.96, 0, hairTop - 0.008 * H, 0);
        for (let i = 0; i < 6; i++) h(0.024 * H, (0.056 - Math.abs(i - 2) * 0.006) * H, 0.024 * H, 0, hairTop + 0.02 * H, (0.042 - i * 0.02) * H, { rx: 0.15 - i * 0.12 });
      } else { // shaved: a shadow of hair
        h(hw * 1.0, hh * 0.62, hd * 0.99, 0, hc + hh * 0.215, -0.004 * H, { dome: true });
      }
    } else if (o.hairStyle === 'bald') {
      part(P, 'head', o.hair, hw * 1.02, 0.01 * H, hd * 1.0, 0, hairTop - 0.012 * H, -0.01 * H);
    }
    if (o.helmet) {
      part(P, 'head', o.helmet, hw * 1.46, hh * 1.05, hd * 1.42, 0, hc + hh * 0.18, -0.004 * H, { dome: true });
      part(P, 'head', o.helmet, hw * 1.36, hh * 0.34, hd * 0.72, 0, hc + hh * 0.06, -hd * 0.33);
      part(P, 'head', '#20242a', hw * 1.05, 0.01 * H, 0.05 * H, 0, hc + hh * 0.22, hd * 0.72, { flat: true });
      for (const s of [1, -1]) part(P, 'head', '#20242a', 0.006 * H, hh * 0.6, 0.01 * H, s * hw * 0.52, hc - hh * 0.22, 0.012 * H, { flat: true });
    }
    if (o.hood) {
      part(P, 'head', o.hood, hw * 1.36, hh * 1.0, hd * 1.36, 0, hc + hh * 0.22, -0.006 * H, { dome: true });
      part(P, 'head', o.hood, hw * 1.3, hh * 0.62, hd * 0.75, 0, hc - hh * 0.04, -hd * 0.3);
      for (const s of [1, -1]) {
        part(P, 'head', '#f7f7f4', 0.03 * H, 0.036 * H, 0.012 * H, s * 0.016 * H, hc + hh * 0.46, hd * 0.6, { sphere: true });
        part(P, 'head', '#111111', 0.009 * H, 0.012 * H, 0.006 * H, s * 0.009 * H, hc + hh * 0.45, hd * 0.665, { sphere: true });
      }
    }
    if (o.beret) {
      part(P, 'head', o.beret, hw * 1.14, 0.016 * H, hd * 1.1, 0, hairTop - 0.012 * H, 0);
      part(P, 'head', o.beret, hw * 1.42, 0.05 * H, hd * 1.24, -0.012 * H, hairTop - 0.006 * H, -0.004 * H, { dome: true, rz: 0.16 });
      part(P, 'head', '#e0b84a', 0.018 * H, 0.018 * H, 0.004, 0.026 * H, hairTop + 0.004 * H, hd * 0.58, { flat: true });
    }
    if (o.cap) {
      part(P, 'head', o.cap, hw * 1.15, 0.035 * H, hd * 1.12, 0, hairTop + 0.008 * H, 0);
      part(P, 'head', o.cap, hw * 1.0, 0.008 * H, 0.06 * H, 0, hairTop - 0.008 * H, hd * 0.68);
    }

    const geo = mergeGeometries(P, false);
    for (const g of P) g.dispose();
    geo.computeBoundingSphere();
    geo.boundingSphere.radius = H;
    const mesh = new THREE.SkinnedMesh(geo, skinMat());
    mesh.add(bones.root);
    bones.root.updateMatrixWorld(true);
    const skeleton = new THREE.Skeleton(BONES.map((n) => bones[n]));
    mesh.bind(skeleton);
    mesh.castShadow = true;
    mesh.frustumCulled = true;
    this.mesh = mesh;
    this.phase = Math.random() * 6;
    this.blend = { sit: 0, ride: 0, fall: 0, wave: 0, eat: 0, play: 0, cheer: 0, run: 0, crouch: 0, phone: 0, point: 0, air: 0, guard: 0 };
    this.punch = null; this.climbT = null; this.landDip = 0; this.hitT = 0;
    this.target = { ...this.blend };
    this.speed = 0;
    this.t = Math.random() * 10;
  }

  set(mode, on = true) { this.target[mode] = on ? 1 : 0; }
  clearModes() { for (const k in this.target) this.target[k] = 0; }

  // speed in m/s along the ground
  update(dt, speed) {
    const b = this.bones, J = this.J, H = this.H;
    this.t += dt;
    for (const k in this.blend) this.blend[k] = damp(this.blend[k], this.target[k], k === 'air' ? 12 : 8, dt);
    this.speed = damp(this.speed, speed, 10, dt);
    const sp = this.speed;
    const moving = clamp(sp / 1.2, 0, 1);
    this.phase += dt * sp * 4.4 / (H / 1.7);
    const ph = this.phase;
    const run = clamp((sp - 2.5) / 2.3, 0, 1);
    const air = this.blend.air;
    const amp = (0.38 + run * 0.4) * moving * (1 - air);
    const sit = this.blend.sit, ride = this.blend.ride, fall = this.blend.fall, crouch = this.blend.crouch;
    const still = 1 - Math.max(sit, ride, fall);
    const s = Math.sin(ph), c = Math.cos(ph);
    // legs
    const legL = s * amp * still, legR = -s * amp * still;
    let thL = legL - sit * 1.55 - ride * 1.15 - crouch * 1.1, thR = legR - sit * 1.55 - ride * 1.15 - crouch * 1.1;
    const kneeL = Math.max(0, Math.sin(ph - 1.2)) * amp * 1.6 * still;
    const kneeR = Math.max(0, Math.sin(ph + Math.PI - 1.2)) * amp * 1.6 * still;
    let shL = kneeL + sit * 1.55 + ride * 1.25 + crouch * 2.0, shR = kneeR + sit * 1.55 + ride * 1.25 + crouch * 2.0;
    // hips height
    const bob = Math.abs(c) * 0.025 * moving * still * (1 + run);
    const sitDrop = sit * (J.hip - 0.47 * (H / 1.7)) + crouch * 0.32 * (H / 1.7);
    let hipY = J.hip + bob - sitDrop;
    // torso
    const breathe = Math.sin(this.t * 1.8) * 0.012;
    let spX = run * 0.22 * still + breathe + ride * 0.25 + this.blend.phone * 0.12 + crouch * 0.3, spY = s * 0.07 * moving * still;
    let headX = -run * 0.12 - this.blend.phone * 0.4;
    // arms
    const armAmp = (0.35 + run * 0.6) * moving * still * (1 - air);
    let aL = -s * armAmp, aR = s * armAmp;
    let fL = -0.15 - run * 1.1 * moving, fR = -0.15 - run * 1.1 * moving;
    let zL = 0.07, zR = -0.07;
    // sitting: hands forward on desk; riding: hands to handlebars
    aL = lerp(aL, -0.55, sit); aR = lerp(aR, -0.55, sit); fL = lerp(fL, -0.9, sit); fR = lerp(fR, -0.9, sit);
    aL = lerp(aL, -1.05, ride); aR = lerp(aR, -1.05, ride); fL = lerp(fL, -0.25, ride); fR = lerp(fR, -0.25, ride);
    zL = lerp(zL, 0.2, ride); zR = lerp(zR, -0.2, ride);
    // gestures on the right arm
    const wave = this.blend.wave, eat = this.blend.eat, cheer = this.blend.cheer, phone = this.blend.phone, point = this.blend.point;
    aR = lerp(aR, 0, wave); zR = lerp(zR, -2.6 + Math.sin(this.t * 9) * 0.25 * wave, wave); fR = lerp(fR, -0.3, wave);
    aR = lerp(aR, -0.9, eat); fR = lerp(fR, -1.9 + Math.sin(this.t * 6) * 0.25, eat);
    // playing the keyboard: both hands on the keys, fingers moving
    const play = this.blend.play;
    if (play > 0.01) {
      aL = lerp(aL, -0.62, play); aR = lerp(aR, -0.62, play);
      fL = lerp(fL, -0.95 + Math.sin(this.t * 7) * 0.09, play); fR = lerp(fR, -0.95 + Math.sin(this.t * 9 + 1) * 0.09, play);
      zL = lerp(zL, 0.12 + Math.sin(this.t * 1.3) * 0.1, play); zR = lerp(zR, -0.12 + Math.sin(this.t * 1.7) * 0.1, play);
    }
    aR = lerp(aR, -0.7, phone); fR = lerp(fR, -1.3, phone); aL = lerp(aL, -0.5, phone); fL = lerp(fL, -1.2, phone);
    aR = lerp(aR, -1.5, point); fR = lerp(fR, 0, point);
    if (cheer > 0.01) { zL = lerp(zL, 2.7, cheer); zR = lerp(zR, -2.7, cheer); fL = lerp(fL, -0.3 + Math.sin(this.t * 10) * 0.3, cheer); fR = lerp(fR, -0.3 - Math.sin(this.t * 10) * 0.3, cheer); aL = lerp(aL, 0, cheer); aR = lerp(aR, 0, cheer); }

    // ---- jumping: knees tuck on the way up, legs reach down before landing
    if (air > 0.01) {
      const v = clamp(this.airV || 0, -1, 1), up = Math.max(0, v), down = Math.max(0, -v);
      thL = lerp(thL, -0.95 - up * 0.35 + down * 0.45, air); thR = lerp(thR, -0.2 - up * 0.2 + down * 0.1, air);
      shL = lerp(shL, 1.35 + up * 0.4 - down * 0.7, air); shR = lerp(shR, 0.75 + up * 0.3 - down * 0.4, air);
      aL = lerp(aL, -0.55 - up * 0.5, air); aR = lerp(aR, -0.3 - up * 0.6, air);
      zL = lerp(zL, 0.5 + down * 0.3, air); zR = lerp(zR, -0.5 - down * 0.3, air);
      fL = lerp(fL, -0.7, air); fR = lerp(fR, -0.7, air);
      spX = lerp(spX, 0.1 + down * 0.08, air);
    }
    // ---- landing: a quick knee bend that springs back
    if (this.landDip > 0.001) {
      const ld = this.landDip;
      this.landDip = Math.max(0, ld - dt * 3.2);
      const k = Math.sin(Math.min(1, ld) * Math.PI * 0.5) * (this.landAmt || 0.5);
      hipY -= 0.17 * (H / 1.7) * k; thL -= 0.75 * k; thR -= 0.75 * k; shL += 1.45 * k; shR += 1.45 * k;
      spX += 0.35 * k; aL -= 0.35 * k; aR -= 0.35 * k; zL += 0.25 * k; zR -= 0.25 * k;
    }
    // ---- climbing over a wall / ledge: reach up, pull, swing the legs over
    if (this.climbT != null) {
      const t = this.climbT, k1 = sstep(0, 0.42, t), k2 = sstep(0.38, 0.95, t), vault = this.climbKind === 'vault';
      const reach = vault ? -1.7 : -2.75;
      aL = lerp(lerp(aL, reach, k1), -0.35, k2); aR = lerp(lerp(aR, reach + 0.12, k1), -0.45, k2);
      fL = lerp(lerp(fL, -0.25, k1), -0.1, k2); fR = lerp(lerp(fR, -0.3, k1), -0.1, k2);
      zL = lerp(zL, 0.18, k1); zR = lerp(zR, -0.18, k1);
      thL = lerp(lerp(thL, vault ? -0.9 : -1.35, k1), -1.45, k2); shL = lerp(lerp(shL, 1.7, k1), vault ? 0.6 : 2.0, k2);
      thR = lerp(lerp(thR, -0.15, k1), vault ? -1.3 : -1.25, k2); shR = lerp(lerp(shR, 0.45, k1), vault ? 0.7 : 2.1, k2);
      spX = lerp(spX, 0.35 + 0.3 * k2, Math.max(k1, 1 - (1 - k2)));
      headX = lerp(headX, -0.25 + 0.4 * k2, k1);
      if (vault) spY = lerp(spY, 0.35, k2 * (1 - sstep(0.85, 1, t)));
    }
    // ---- fists up (after a punch, or while brawling)
    const guard = this.blend.guard;
    if (guard > 0.01) {
      aL = lerp(aL, -1.1, guard); aR = lerp(aR, -1.1, guard); fL = lerp(fL, -2.0, guard); fR = lerp(fR, -2.0, guard);
      zL = lerp(zL, -0.28, guard); zR = lerp(zR, 0.28, guard); spX = lerp(spX, 0.12, guard);
    }
    // ---- punch / kick (side: 1 right, -1 left)
    const pu = this.punch;
    if (pu) {
      pu.t += dt;
      const u = pu.t / pu.dur;
      if (u >= 1) this.punch = null;
      else {
        const ext = u < 0.32 ? sstep(0, 0.32, u) : 1 - sstep(0.45, 1, u);
        if (pu.kind === 'swing') { // a stick: up over the head, then down
          const up = u < 0.5 ? sstep(0, 0.34, u) : 1 - sstep(0.5, 0.66, u), dn = u < 0.5 ? 0 : sstep(0.5, 0.66, u) * (1 - sstep(0.78, 1, u));
          aR = lerp(lerp(aR, -2.75, up), -1.15, dn); fR = lerp(lerp(fR, -1.15, up), -0.12, dn); zR = lerp(zR, 0.05, Math.max(up, dn));
          spX = lerp(lerp(spX, -0.16, up), 0.3, dn); spY = lerp(lerp(spY, -0.2, up), 0.22, dn);
        } else if (pu.kind === 'stomp') { // knee up high, then the foot comes straight down
          const up = u < 0.4 ? sstep(0, 0.34, u) : 1 - sstep(0.4, 0.56, u), dn = u < 0.4 ? 0 : sstep(0.4, 0.56, u) * (1 - sstep(0.72, 1, u));
          thR = lerp(lerp(thR, -1.65, up), -0.62, dn); shR = lerp(lerp(shR, 1.7, up), 0.3, dn); thL = lerp(thL, -0.12, dn); shL = lerp(shL, 0.25, dn);
          spX = lerp(lerp(spX, -0.1, up), 0.32, dn); zL = lerp(zL, 0.7, up); zR = lerp(zR, -0.7, up);
        } else if (pu.kind === 'kick') {
          thR = lerp(thR, -1.55, ext); shR = lerp(shR, 0.12, ext); thL = lerp(thL, 0.15, ext);
          spX = lerp(spX, -0.28, ext); aL = lerp(aL, -0.9, ext); aR = lerp(aR, 0.2, ext); zR = lerp(zR, -0.6, ext);
        } else {
          if (pu.side > 0) { aR = lerp(aR, -1.6, ext); fR = lerp(fR, -0.06, ext); zR = lerp(zR, 0.02, ext); }
          else { aL = lerp(aL, -1.6, ext); fL = lerp(fL, -0.06, ext); zL = lerp(zL, -0.02, ext); }
          spY = lerp(spY, pu.side * 0.26, ext); spX = lerp(spX, 0.15, ext);
          if (pu.side > 0) thL = lerp(thL, -0.25, ext); else thR = lerp(thR, -0.25, ext);
        }
      }
    }
    // ---- taking a hit: snap back
    if (this.hitT > 0) {
      this.hitT -= dt;
      const h = Math.min(1, this.hitT / 0.3);
      spX = lerp(spX, -0.35, h); headX = lerp(headX, -0.4, h); spY = lerp(spY, (this.hitSide || 1) * 0.3, h);
      aL = lerp(aL, 0.35, h); aR = lerp(aR, 0.3, h); zL = lerp(zL, 0.55, h); zR = lerp(zR, -0.55, h);
    }

    b.thighL.rotation.set(thL, 0, ride * 0.18);
    b.thighR.rotation.set(thR, 0, -ride * 0.18);
    b.shinL.rotation.set(shL, 0, 0);
    b.shinR.rotation.set(shR, 0, 0);
    b.hips.position.y = hipY;
    b.spine.rotation.set(spX, spY, 0);
    b.head.rotation.set(headX, this.lookYaw || 0, 0);
    b.armL.rotation.set(aL, 0, zL);
    b.armR.rotation.set(aR, 0, zR);
    b.foreL.rotation.set(fL, 0, 0);
    b.foreR.rotation.set(fR, 0, 0);
    // knocked down: lie on the back
    b.root.rotation.set(-fall * Math.PI / 2, 0, 0);
    b.root.position.set(0, fall * 0.15, -fall * 0.2);
  }
}

function sstep(a, b, x) { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }

// Randomised NPC appearance presets
export function npcLook(kind, R, dayOfWeek = 0) {
  const skins = [SKIN.light, SKIN.tan, SKIN.tan, SKIN.brown, SKIN.brown, SKIN.dark];
  const female = kind.female ?? R() < 0.5;
  const base = { female, skin: R.pick(skins), hair: R.pick(['#111', '#1a1410', '#20160f', '#2a1d12']), build: R.range(0.92, 1.1) };
  const t = kind.type;
  if (t === 'student') {
    const junior = kind.junior ?? R() < 0.5;
    const shirtWhite = '#f4f5f2';
    const pe = kind.pe;
    if (female) {
      return {
        ...base, height: R.range(1.5, 1.66), hairStyle: R.pick(['bob', 'bob', 'pony', 'long']), ...(pe ? PE_SHIRT : {}), shirt: pe ? PE_SHIRT.shirt : shirtWhite,
        shirtStyle: pe ? 'polo' : 'short', skirt: pe ? null : (junior ? '#1d2c6e' : '#24346e'), pants: pe ? '#1f2f6b' : '#24346e', pantsStyle: 'long',
        tie: pe ? null : '#1d2c6e', shoes: pe ? '#f4f4f4' : '#1a1a1a', socks: '#f2f2f2', belt: null, bow: R.chance(0.3) ? '#1338a8' : null, glasses: R.chance(0.15)
      };
    }
    return {
      ...base, height: R.range(1.55, 1.78), hairStyle: R.pick(['short', 'crew', 'spiky', 'short']),
      ...(pe ? PE_SHIRT : {}), shirt: pe ? PE_SHIRT.shirt : shirtWhite, shirtStyle: pe ? 'polo' : 'short',
      pants: pe ? '#1f2f6b' : (junior ? '#22305c' : '#1f2747'), pantsStyle: pe ? 'long' : (junior ? 'shorts' : 'long'),
      shoes: pe ? '#f4f4f4' : '#1a1a1a', glasses: R.chance(0.12)
    };
  }
  if (t === 'teacher') {
    const khaki = dayOfWeek === 0;
    const colors = ['#7ed957', '#ffd21f', '#4aa3ff', '#e85d75', '#f39c12', '#9b59b6'];
    const shirt = khaki ? '#b9a57a' : R.pick(colors);
    return {
      ...base, height: female ? R.range(1.52, 1.66) : R.range(1.62, 1.78), hairStyle: female ? R.pick(['bob', 'pony', 'long']) : R.pick(['short', 'crew', 'bald']),
      shirt, shirtStyle: khaki ? 'long' : R.pick(['short', 'polo']), pants: khaki ? '#a8956a' : R.pick(['#222', '#2b2f3a', '#3a3328']),
      pantsStyle: 'long', skirt: female && R.chance(0.6) ? (khaki ? '#a8956a' : '#222') : null, shoes: '#1a1a1a', glasses: R.chance(0.35), emb: '#333'
    };
  }
  if (t === 'discipline') {
    return { ...base, female: false, height: 1.76, build: 1.15, hairStyle: 'crew', shirt: '#3b4a6b', shirtStyle: 'short', pants: '#1a1a1a', pantsStyle: 'long', glasses: true, emb: '#ffd21f' };
  }
  if (t === 'janitor') return { ...base, female: false, height: 1.65, hairStyle: 'short', hair: '#555', shirt: '#4a7bb7', shirtStyle: 'long', pants: '#2b3a55', pantsStyle: 'long', cap: '#2b3a55' };
  if (t === 'guard') return { ...base, female: false, height: 1.7, hairStyle: 'crew', shirt: '#1d2a4a', shirtStyle: 'short', pants: '#1d2a4a', pantsStyle: 'long', cap: '#1d2a4a', emb: '#ffd21f' };
  if (t === 'vendor') return { ...base, female: kind.female ?? true, height: R.range(1.5, 1.65), hairStyle: 'pony', shirt: R.pick(['#e74c3c', '#f1c40f', '#9b59b6', '#16a085']), shirtStyle: 'short', pants: '#333', pantsStyle: 'long', apron: '#f4f4f4' };
  if (t === 'villager') return { ...base, height: R.range(1.55, 1.75), hairStyle: female ? 'bob' : 'short', shirt: R.pick(['#c0392b', '#2980b9', '#27ae60', '#7f8c8d', '#d35400']), shirtStyle: 'tee', pants: R.pick(['#333', '#4a3b2a', '#2c3e50']), pantsStyle: 'long', emb: '#fff', cap: R.chance(0.3) ? '#c0392b' : null };
  return base;
}
