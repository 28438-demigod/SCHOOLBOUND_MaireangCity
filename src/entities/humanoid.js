// People: a small skeleton, how they look (outfits, presets) and how they move.
// The surface itself is made in body.js. Used for the player and every NPC.
import * as THREE from 'three';
import { clamp, lerp, damp } from '../core/util.js';
import { armMesh, GUNS, EATS } from './arms.js';
import { PRINT_SHIRT } from './prints.js';
import { BONES, JOINT, SKIN, bodyMaterial, buildBody, shoulderX } from './body.js';

export { SKIN };
const PE_SHIRT = { shirt: '#86b8e8', shirtStyle: 'polo', collar: '#f2ea2a', crest: true };
// What the pupils wear, boys and girls. The boys of every year have the same
// uniform, with shorts (user). Everything one of these sets is reset by the others.
const BARE = { hoodie: null, hoodUp: null, cardi: null, open: null, varsity: null, sleeves: null, jacket: null, denim: null, sport: null, stripes: null, track: null, collar: null, crest: false, tie: null, scarf: null, beret: null, skirt: null, belt: null, sockTop: null, slim: 1, socks: '#f2f2f2', shoes: '#1a1a1a', pantsStyle: 'long', emb: '#1d2a6b', art: null, wrap: null, rasta: null, baggy: 0 };
const WHITE = { ...BARE, shirt: '#f4f5f2', shirtStyle: 'short' };
// light blue polo, yellow collar and sleeve edges, round crest on the pocket (from the player's photo)
const PE = { ...BARE, ...PE_SHIRT, pants: '#1f2f6b', shoes: '#f4f4f4', emb: '#1338a8' };
const SCARF = '#e9bf2c';
export const WEAR = {
  uniform: { boy: { ...WHITE, pants: '#22305c', pantsStyle: 'shorts', belt: '#1a1a1a' }, girl: { ...WHITE, skirt: '#1f2f6e', pants: '#1f2f6e', tie: '#1d2c6e' } },
  pe: { boy: { ...PE, belt: '#1a1a1a' }, girl: PE },
  // ลูกเสือ and เนตรนารีสามัญรุ่นใหญ่
  scout: {
    boy: { ...BARE, shirt: '#a8935c', shirtStyle: 'short', pants: '#94804c', pantsStyle: 'shorts', belt: '#5a3a1e', shoes: '#4a2e1a', socks: '#94804c', sockTop: 0.235, scarf: SCARF, beret: '#7a1f2e', emb: '#5a2030' },
    girl: { ...BARE, shirt: '#2f5a43', shirtStyle: 'short', skirt: '#2b533e', pants: '#2b533e', scarf: SCARF, beret: '#1f4632', emb: '#e9bf2c' }
  }
};
WEAR.run = { boy: { ...BARE, shirt: '#ff86b3', shirtStyle: 'tee', pants: '#15182a', pantsStyle: 'shorts', belt: null, shoes: '#f0f0f0', emb: '#ffffff' } }; WEAR.run.girl = WEAR.run.boy; // for running practice after school
// without a shirt: a boxer in the ring in shorts of his corner's `colour`, or (none) just what he has on below
export const stripped = (o, colour) => ({ ...o, ...BARE, bare: true, shirt: o.skin || SKIN.tan, emb: o.skin || SKIN.tan, shirtStyle: 'short', under: null, soil: 0, apron: null, vest: null, suit: null, cap: null, strap: null, packStraps: null, amulet: null, whistle: null, watch: null, longSleeve: null, candy: null, print: null,
  ...(colour ? { pants: colour, pantsStyle: 'shorts', belt: '#f4f4f0', shoes: colour } : { pants: o.pants, pantsStyle: o.pantsStyle, rasta: o.rasta, shoes: o.shoes, socks: o.socks, sockTop: o.sockTop, belt: o.belt || '#1a1a1a' }) });
const HANDLE = ['bag', 'boom', 'pinkbag', 'lunch']; // held by its handle, the arm hanging down
export const dressed = (look, kind) => ({ ...look, ...WEAR[kind][look.female ? 'girl' : 'boy'] });

// The player's clothes. `set`: bought together.
const house = (name, shirt) => ({ ...BARE, shirt, shirtStyle: 'polo', collar: '#ffffff', pants: '#1f2f6b', belt: '#1a1a1a', shoes: '#f4f4f4', emb: '#ffffff', set: 'house', label: 'ชุดคณะสี' + name });
export const OUTFITS = {
  white: { ...WEAR.uniform.boy, label: 'ชุดนักเรียน' },
  pe: { ...WEAR.pe.boy, label: 'ชุดพละ' },
  scout: { ...WEAR.scout.boy, label: 'ชุดลูกเสือ (ม.ต้น)' },
  houseRed: house('แดง', '#d0262c'), houseYellow: house('เหลือง', '#f2c21c'), houseGreen: house('เขียว', '#2f9e4f'), housePurple: house('ม่วง', '#7b46b8'),
  suit: { ...BARE, shirt: '#1b1d25', suit: '#23262f', shirtStyle: 'long', pants: '#1b1d25', shoes: '#0e0e10', socks: '#1b1d25', emb: '#1b1d25', tieColor: '#8c1d2f', label: 'สูท' },
  casual: { ...BARE, shirt: '#2f2f35', shirtStyle: 'tee', pants: '#3b5f8f', shoes: '#e8e8e8', emb: '#ff4d4d', label: 'ชุดไปรเวท' },
  // printed T-shirts, cut wide the way เอ็มออนิว's lot wear them (user); art: see body.js
  farm: { ...BARE, shirt: PRINT_SHIRT.farm, shirtStyle: 'tee', baggy: 0.005, art: ['farm', 0.717, 0.125, 0.705, 0.165], pants: '#33435e', pantsStyle: 'shorts', shoes: '#e8e8e8', socks: '#f2f2f2', sockTop: 0.075, label: 'เสื้ออภิเชษฐ์ฟาร์ม' },
  optic: { ...BARE, shirt: PRINT_SHIRT.optic, shirtStyle: 'tee', baggy: 0.004, art: ['optic', 0.722, 0.12, 0.71, 0.155], pants: '#1d1f25', slim: 0.94, shoes: '#f0f0f0', label: 'เสื้อ KT Optic' },
  reggae: { ...BARE, shirt: PRINT_SHIRT.che, shirtStyle: 'tee', baggy: 0.003, art: ['che', 0.728, 0.13], pants: '#ffffff', pantsStyle: 'shorts', rasta: true, wrap: true, socks: null, shoes: '#6a4526', label: 'เชกูวาร่า × บ็อบมาเล่' }
};

// the girls' (user): what differs from the boys' of the same name
const GIRL = {
  white: WEAR.uniform.girl, pe: WEAR.pe.girl, scout: WEAR.scout.girl,
  suit: { ...BARE, shirt: '#1b1d25', suit: '#23262f', shirtStyle: 'long', skirt: '#1b1d25', pants: '#1b1d25', shoes: '#0e0e10', socks: '#1b1d25', emb: '#1b1d25', tieColor: '#8c1d2f' },
  casual: { ...BARE, shirt: '#e58fb0', shirtStyle: 'tee', skirt: '#3b5f8f', long: true, pants: '#3b5f8f', shoes: '#f4f4f4', emb: '#ffffff' }
};
export const outfitOf = (look) => ({ ...(OUTFITS[look.outfit] || OUTFITS.white), ...((look.sex === 'f' && GIRL[look.outfit]) || {}) });

// what the player can choose from
export const HAIR_GIRL = { bob: 'บ๊อบ', ear: 'สั้นทัดหู', long: 'ผมยาว', wavy: 'ลอน', half: 'มัดครึ่ง', pony: 'หางม้า', low: 'มัดต่ำ', twin: 'แกละ', braids: 'เปียคู่', bun: 'มวย' };
export const HAIR_CHOICES = { short: 'สั้นเรียบ', crew: 'เกรียน', shaved: 'โกน', spiky: 'ตั้งชี้', up: 'เจลตั้ง', bowl: 'หน้าม้า', side: 'ปัดข้าง', middle: 'แสกกลาง', curly: 'หยิก', mullet: 'รากไทร', mohawk: 'โมฮอว์ก' };
// only กอล์ฟ cuts these: not offered when the player is made
export const HAIR_GOLF = { twoblock: 'ทูบล็อก', fade: 'สกินเฟด', vintage: 'วินเทจปาดเรียบ', lines: 'แกะลายสายฟ้า', samurai: 'ซามูไรมัดจุก' };

const PARENT = { hips: 'root', spine: 'hips', head: 'spine', armL: 'spine', foreL: 'armL', armR: 'spine', foreR: 'armR', thighL: 'hips', shinL: 'thighL', footL: 'shinL', thighR: 'hips', shinR: 'thighR', footR: 'shinR', fistL: 'foreL', fistR: 'foreR', lapL: 'thighL', lapR: 'thighR' };

const PROP = { phone: new THREE.BoxGeometry(0.155, 0.075, 0.009), clippers: new THREE.BoxGeometry(0.036, 0.15, 0.042), black: new THREE.MeshStandardMaterial({ color: 0x15161a, roughness: 0.45 }), screen: new THREE.MeshBasicMaterial({ color: 0x4f8fd8 }) };

const DEFAULTS = {
  height: 1.68, female: false, skin: SKIN.tan, hair: '#141414', hairStyle: 'short',
  shirt: '#f4f5f2', shirtStyle: 'short', pants: '#1f2747', pantsStyle: 'long', skirt: false,
  shoes: '#1a1a1a', socks: '#f2f2f2', emb: '#1d2a6b', build: 1, glasses: false, tie: null, belt: '#1a1a1a', cap: null, apron: null,
  hunch: 0, slim: 1, belly: 0, long: false, print: null, adult: false
};

export class Humanoid {
  constructor(o = {}, far = false) {
    this.o = o = { ...DEFAULTS, ...o };
    const H = o.height;
    this.H = H;
    const J = this.J = Object.fromEntries(Object.entries(JOINT).map(([k, v]) => [k, v * H]));
    J.sx = shoulderX(o) * H;
    const hx = J.hx * Math.min(1.12, Math.pow(o.build, 0.95)) * (o.female ? 1.02 : 1);
    const at = {
      root: [0, 0], hips: [0, J.hip], spine: [0, J.waist], head: [0, J.neck], armL: [J.sx, J.shoulder], foreL: [J.sx, J.elbow], armR: [-J.sx, J.shoulder], foreR: [-J.sx, J.elbow],
      thighL: [hx, J.hip], shinL: [hx, J.knee], footL: [hx, J.ankle], thighR: [-hx, J.hip], shinR: [-hx, J.knee], footR: [-hx, J.ankle], fistL: [J.sx, J.knuckle], fistR: [-J.sx, J.knuckle], lapL: [hx, J.hip], lapR: [-hx, J.hip]
    };
    const bones = this.bones = {};
    for (const n of BONES) { const b = new THREE.Bone(), p = at[PARENT[n]] || [0, 0]; b.name = n; b.position.set(at[n][0] - p[0], at[n][1] - p[1], 0); bones[n] = b; }
    for (const n of BONES) if (PARENT[n]) bones[PARENT[n]].add(bones[n]);
    // two surfaces, made when first needed: the full one, and a lighter one for
    // people further away (`far`: start with that one)
    this.geo = [null, null];
    this.lod = far ? 1 : 0; this.rest = [-0.55, -0.9];
    const mesh = new THREE.SkinnedMesh(this.surface(this.lod), bodyMaterial());
    mesh.add(bones.root);
    bones.root.updateMatrixWorld(true);
    mesh.bind(new THREE.Skeleton(BONES.map((n) => bones[n])));
    mesh.castShadow = true;
    mesh.frustumCulled = true;
    this.mesh = mesh;
    if (o.headScale) bones.head.scale.setScalar(o.headScale);
    this.phase = Math.random() * 6;
    this.blend = { sit: 0, ride: 0, fall: 0, wave: 0, eat: 0, play: 0, game: 0, cut: 0, cheer: 0, run: 0, crouch: 0, phone: 0, point: 0, air: 0, guard: 0, aim: 0, armed: 0, rope: 0, strum: 0, drum: 0, weld: 0, squat: 0, grind: 0, pour: 0, match: 0, carry: 0, wai: 0, pee: 0, moon: 0 };
    this.back = 1; // -1: walking backwards
    if (o.gear) { this.gear = armMesh(o.gear); bones.spine.add(this.gear); } // carried on a strap
    this.arm = o.arm || null; this.punch = null; this.climbT = null; this.landDip = 0; this.hitT = 0; this.roll = this.jack = this.dodge = this.block = null;
    this.target = { ...this.blend };
    this.speed = 0;
    this.t = Math.random() * 10;
  }

  surface(k) {
    if (!this.geo[k]) { this.geo[k] = buildBody(this.o, k === 0); if (this.o.limp) bendWrist(this.geo[k], this.J); }
    return this.geo[k];
  }
  // other clothes on the same body
  wear(o) {
    this.o = { ...DEFAULTS, ...o };
    for (const g of this.geo) if (g) g.dispose();
    this.geo = [null, null]; this.lod = 1;
    this.mesh.geometry = this.surface(1);
  }
  // Sitting down: the arms so that the wrists lie on a table `top` metres above the floor
  // (none: on the knees). Two bones and a target in front of the shoulder.
  sitAt(top) {
    const J = this.J, U = J.shoulder - J.elbow, F = J.elbow - J.wrist, y = J.shoulder - J.hip + J.knee + 0.045; // the shoulder's height, sitting
    const down = clamp(y - (top ? top + 0.03 : J.knee + 0.14), 0.05, 0.44), fwd = top ? 0.39 : 0.3, d = Math.min(Math.hypot(down, fwd), (U + F) * 0.985);
    const at = Math.atan2(fwd, down), a = Math.acos((U * U + d * d - F * F) / (2 * U * d)), e = Math.acos((U * U + F * F - d * d) / (2 * U * F));
    this.rest = [a - at, e - Math.PI];
  }

  // `mayBuild` false: keep the light surface for now if the full one is not made yet.
  // Returns true if it had to be made.
  setFar(far, mayBuild = true) {
    const k = far ? 1 : 0, fresh = !this.geo[k];
    if (k === this.lod || (fresh && !mayBuild)) return false;
    this.lod = k; this.mesh.geometry = this.surface(k);
    return fresh;
  }
  // forget the full surface of someone far away
  slim() { if (this.lod === 1 && this.geo[0]) { this.geo[0].dispose(); this.geo[0] = null; } }
  // what is in the hand (the right one; a slingshot in the left), made when first needed
  hold(what) {
    if (what === this.held) return;
    this.held = what;
    if (this.prop) { this.prop.removeFromParent(); this.prop = null; }
    if (!what) return;
    const y = 0.432 * this.H - this.J.elbow;
    if (what !== 'phone' && what !== 'clippers') {
      this.prop = armMesh(what);
      const left = what === 'sling';
      this.prop.position.set((left ? -0.005 : 0.005) * this.H, y + (what === 'pen' ? -0.012 : 0), 0.004);
      (left ? this.bones.foreL : this.bones.foreR).add(this.prop);
      return;
    }
    this.prop = what === 'phone' ? new THREE.Mesh(PROP.phone, [PROP.black, PROP.black, PROP.black, PROP.black, PROP.screen, PROP.black]) : new THREE.Mesh(PROP.clippers, PROP.black);
    if (what === 'phone') this.prop.position.set(0.062, y, 0.03); else this.prop.position.set(0.012, y - 0.025, 0.012);
    this.bones.foreR.add(this.prop);
  }
  // where the thing on the strap hangs: on the back or at the hip, or in front while it is played
  stow(strum, drum, sit) {
    const g = this.gear; if (this.bare) { g.visible = false; return; }
    const H = this.H, k = this.o.gear === 'drum' ? 0 : strum, J = this.J, y = (v) => v * H - J.waist, deep = (this.o.belly || 0) * 0.02 + (this.o.build - 1) * 0.05;
    if (this.o.gear === 'pack' || this.o.gear === 'satchel') { g.visible = this.blend.fall < 0.3; g.position.set(0, y(0.705), -(0.062 * Math.pow(this.o.build, 0.8) + 0.004) * H - 0.062); g.rotation.set(0.03, Math.PI, 0); } else if (['guitar', 'bass', 'electric'].includes(this.o.gear)) {
      g.visible = (sit < 0.5 || k > 0.5) && this.blend.fall < 0.3;
      if (k > 0.5) { g.position.set(-0.05 * H, y(0.635), (0.105 + deep) * H); g.rotation.set(-0.12, 0, -1.22); } else { g.position.set(-0.01 * H, y(0.66), -(0.1 + deep * 0.6) * H); g.rotation.set(0, Math.PI, 0.34); }
    } else if (this.o.gear === 'trumpet') { // at the mouth while it is played, otherwise hanging at the right hip
      g.visible = (sit < 0.5 || k > 0.5) && this.blend.fall < 0.3;
      if (k > 0.5) { g.position.set(0, y(0.885) - 0.026, (0.082 + 0.006) * H + 0.262); g.rotation.set(-0.04, 0, 0); } else { g.position.set(-(0.125 * Math.pow(this.o.build, 0.8) + 0.02) * H, y(0.5), 0.01 * H); g.rotation.set(1.35, 0, 0); }
    } else if (this.o.gear === 'sidebag') { g.visible = sit < 0.5 && this.blend.fall < 0.3; g.position.set(-(0.118 * Math.pow(this.o.build, 0.8) + 0.006) * H, y(0.515), -0.035 * H); g.rotation.set(0, -Math.PI / 2 - 0.12, 0.05); // (at the right hip, where the strap comes down)
    } else if (this.o.gear === 'drum') { g.visible = drum > 0.5 && sit < 0.5; g.position.set(0, y(0.585), (0.175 + deep) * H); g.rotation.set(0.14, 0, 0); } else { g.visible = sit < 0.5; g.position.set(0.112 * H, y(0.56), 0.02 * H); g.rotation.set(0, Math.PI / 2, 0); }
  }
  // how far in front, and how high, the hands are when it carries something (skits.js)
  get reach() { const J = this.J, U = J.shoulder - J.elbow, F = J.elbow - J.wrist + 0.035 * this.H; return [-U * Math.sin(CARRY[0]) - F * Math.sin(CARRY[0] + CARRY[1]), J.shoulder - U * Math.cos(CARRY[0]) - F * Math.cos(CARRY[0] + CARRY[1])]; }
  dispose() { for (const g of this.geo) if (g) g.dispose(); this.mesh.skeleton.dispose(); }

  set(mode, on = true) { this.target[mode] = on ? 1 : 0; }
  clearModes() { for (const k in this.target) this.target[k] = 0; }

  // speed in m/s along the ground
  update(dt, speed) {
    const b = this.bones, J = this.J, H = this.H;
    this.t += dt;
    for (const k in this.blend) this.blend[k] = damp(this.blend[k], this.target[k], k === 'air' ? 12 : 8, dt);
    // getting on a vehicle: straddled (or seated) further and further (vehicle.js)
    const mo = this.mount;
    if (mo) this.blend.ride = this.target.ride = ss(mo.car ? 0.36 : 0.34, 0.9, mo.u);
    this.speed = damp(this.speed, speed, 10, dt);
    const sp = this.speed;
    const moving = clamp(sp / 1.2, 0, 1);
    this.phase += this.back * dt * (sp > 4 ? 4 + (sp - 4) * 0.25 : sp) * 4.4 / (H / 1.7); // (a fast runner takes longer steps, not ever more of them)
    const ph = this.phase;
    const run = clamp((sp - 2.5) / 2.3, 0, 1);
    const air = this.blend.air;
    const amp = (0.38 + run * 0.4) * moving * (1 - air);
    const sit = this.blend.sit, ride = this.blend.ride, fall = this.blend.fall, crouch = this.blend.crouch;
    const still = 1 - Math.max(sit, ride, fall);
    const s = Math.sin(ph), c = Math.cos(ph);
    // legs
    let legL = s * amp * still, legR = -s * amp * still;
    let kneeL = Math.max(0, Math.sin(ph - 1.2)) * amp * 1.6 * still, kneeR = Math.max(0, Math.sin(ph + Math.PI - 1.2)) * amp * 1.6 * still;
    if (run > 0.01) { // a run: knees driven up in front, heels kicked up behind, never a straight leg
      const k = run * moving * still * (1 - air), heel = (a) => 0.35 + 1.25 * Math.pow(Math.max(0, Math.sin(a - 1.35)), 1.2);
      kneeL = lerp(kneeL, heel(ph), k); kneeR = lerp(kneeR, heel(ph + Math.PI), k);
      legL = lerp(legL, s * 0.68 - 0.22, k); legR = lerp(legR, -s * 0.68 - 0.22, k);
    }
    let thL = legL - sit * SIT - ride * 1.15 - crouch * 1.1, thR = legR - sit * SIT - ride * 1.15 - crouch * 1.1;
    let shL = kneeL + sit * SIT + ride * 1.25 + crouch * 2.0, shR = kneeR + sit * SIT + ride * 1.25 + crouch * 2.0;
    // hips height
    const bob = Math.abs(c) * 0.025 * moving * still * (1 + run);
    const sitDrop = sit * (J.hip - J.knee - 0.045) + crouch * 0.32 * (H / 1.7);
    let hipY = J.hip + bob - sitDrop;
    // torso
    const breathe = Math.sin(this.t * 1.8) * 0.012;
    let spX = run * 0.22 * still + breathe + ride * 0.25 + this.blend.phone * 0.12 + crouch * 0.3, spY = s * 0.07 * moving * still;
    let headX = -run * 0.12 - this.blend.phone * 0.4;
    // arms
    const armAmp = (0.35 + run * 0.6) * moving * still * (1 - air);
    let aL = -s * armAmp, aR = s * armAmp;
    let fL = -0.15 - run * 1.1 * moving, fR = -0.15 - run * 1.1 * moving;
    let zL = this.o.female ? 0.1 : 0.085, zR = -zL;
    // sitting: hands on the desk, or in the lap; riding: hands to handlebars
    const [sa, sf] = this.rest; aL = lerp(aL, sa, sit); aR = lerp(aR, sa, sit); fL = lerp(fL, sf, sit); fR = lerp(fR, sf, sit);
    aL = lerp(aL, -1.27, ride); aR = lerp(aR, -1.27, ride); fL = lerp(fL, -0.25, ride); fR = lerp(fR, -0.25, ride);
    zL = lerp(zL, 0.26, ride); zR = lerp(zR, -0.26, ride);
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
    // a game on the phone: both hands round it over the table, thumbs going, eyes down
    const game = this.blend.game;
    let inL = 0, inR = 0;
    if (game > 0.01) {
      const j = Math.sin(this.t * 0.7) > 0.8 ? Math.sin(this.t * 17) * 0.05 : 0; // (a close fight)
      aL = lerp(aL, -0.5 + j, game); aR = lerp(aR, -0.5 + j, game); fL = lerp(fL, -1.5 + Math.sin(this.t * 11) * 0.02, game); fR = lerp(fR, -1.5 + Math.sin(this.t * 13) * 0.02, game);
      zL = lerp(zL, -0.12, game); zR = lerp(zR, 0.12, game); inL = -0.36 * game; inR = 0.36 * game;
      headX = lerp(headX, 0.42, game); spX = lerp(spX, 0.14, game);
    }
    // a wai: the palms together under the chin, the head bent over them
    const wai = this.blend.wai;
    if (wai > 0.01) {
      aL = lerp(aL, -0.4, wai); aR = lerp(aR, -0.4, wai); fL = lerp(fL, -2.32, wai); fR = lerp(fR, -2.32, wai); zL = lerp(zL, -0.03, wai); zR = lerp(zR, 0.03, wai); inL = lerp(inL, -0.47, wai); inR = lerp(inR, 0.47, wai);
      spX = lerp(spX, 0.22, wai); headX = lerp(headX, 0.4, wai);
    }
    // standing at the wall, both hands in front (oddities.js)
    const pee = this.blend.pee;
    if (pee > 0.01) {
      aL = lerp(aL, -0.12, pee); aR = lerp(aR, -0.12, pee); fL = lerp(fL, -0.72, pee); fR = lerp(fR, -0.72, pee); zL = lerp(zL, 0.02, pee); zR = lerp(zR, -0.02, pee); inL = lerp(inL, -0.62, pee); inR = lerp(inR, 0.62, pee);
      spX = lerp(spX, -0.1 + Math.sin(this.t * 2.3) * 0.02, pee); headX = lerp(headX, 0.2 - 0.45 * Math.max(0, Math.sin(this.t * 0.9)), pee);
    }
    // the moonwalk: the free foot up on its toes, the other flat, one hand at the brim of the hat
    const moon = this.blend.moon;
    if (moon > 0.01) {
      thL = lerp(thL, s * 0.34 - 0.3 * Math.max(0, Math.sin(ph - 1.2)), moon); thR = lerp(thR, -s * 0.34 - 0.3 * Math.max(0, Math.sin(ph + Math.PI - 1.2)), moon);
      shL = lerp(shL, 0.95 * Math.max(0, Math.sin(ph - 1.2)), moon); shR = lerp(shR, 0.95 * Math.max(0, Math.sin(ph + Math.PI - 1.2)), moon);
      aR = lerp(aR, -1.28, moon); fR = lerp(fR, -2.26, moon); zR = lerp(zR, -0.34, moon); inR = lerp(inR, 0.29, moon); aL = lerp(aL, -s * 0.42, moon); fL = lerp(fL, -0.35, moon); zL = lerp(zL, 0.16, moon);
      spX = lerp(spX, 0.14, moon); headX = lerp(headX, 0.3, moon);
    }
    // carrying one end of something heavy: both arms out in front, a little back in the back
    const carry = this.blend.carry;
    if (carry > 0.01) {
      aL = lerp(aL, CARRY[0], carry); aR = lerp(aR, CARRY[0], carry); fL = lerp(fL, CARRY[1], carry); fR = lerp(fR, CARRY[1], carry);
      zL = lerp(zL, 0.03, carry); zR = lerp(zR, -0.03, carry); spX = lerp(spX, -0.05, carry); spY = lerp(spY, 0, carry); headX = lerp(headX, 0.12, carry);
    }
    // cutting somebody's hair: both hands at the head in front, the right one working
    const cut = this.blend.cut;
    if (cut > 0.01) {
      const w = Math.sin(this.t * 1.1);
      aL = lerp(aL, -1.12 + w * 0.05, cut); fL = lerp(fL, -0.42, cut); zL = lerp(zL, -0.2, cut);
      aR = lerp(aR, -1.08 + Math.sin(this.t * 8) * 0.035 - w * 0.09, cut); fR = lerp(fR, -0.5 + Math.sin(this.t * 8 + 1) * 0.07, cut); zR = lerp(zR, 0.16 + w * 0.12, cut);
      headX = lerp(headX, 0.24, cut); spX = lerp(spX, 0.06, cut);
    }
    // welding: bent over the work, the right hand led slowly along the seam, the left one steadying it;
    // squatting on the heels if it lies on the floor; with a grinder both hands on it, and it shakes
    const weld = this.blend.weld, squat = this.blend.squat, grind = this.blend.grind;
    if (squat > 0.01) {
      thL = lerp(thL, -1.95, squat); thR = lerp(thR, -1.95, squat); shL = lerp(shL, 2.45, squat); shR = lerp(shR, 2.45, squat);
      hipY = lerp(hipY, 0.172 * H, squat); spX = lerp(spX, 0.5, squat); headX = lerp(headX, -0.1, squat); aL = lerp(aL, -1.2, squat); aR = lerp(aR, -1.0, squat); fL = lerp(fL, -0.5, squat); fR = lerp(fR, -0.6, squat);
    }
    if (weld > 0.01) {
      const u = Math.sin(this.t * 0.55), q = grind * Math.sin(this.t * 47) * 0.012, lo = squat;
      aR = lerp(aR, lerp(-0.62 - grind * 0.3, -1.5, lo) + q, weld); fR = lerp(fR, lerp(-1.17 + grind * 0.22, -0.28, lo) - q, weld); zR = lerp(zR, 0.1 + u * 0.12, weld);
      aL = lerp(aL, lerp(-0.7 - grind * 0.25, -1.4, lo) + q, weld); fL = lerp(fL, lerp(-0.85, -0.3, lo) - q, weld); zL = lerp(zL, lerp(-0.06, 0.12, lo) - grind * 0.12, weld);
      spX = lerp(spX, lerp(0.3, 0.52, lo), weld); spY = lerp(spY, u * 0.06, weld); headX = lerp(headX, 0.2, weld);
    }
    // a can held by its handle and tipped, the other hand under it; or a match struck on its box, held up and let go (firebugs.js)
    const pour = this.blend.pour, match = this.blend.match;
    if (pour > 0.01) {
      const u = Math.sin(this.t * 1.1);
      aR = lerp(aR, -0.78 + u * 0.04, pour); fR = lerp(fR, -0.55, pour); zR = lerp(zR, 0.1 + u * 0.05, pour);
      aL = lerp(aL, -0.42, pour); fL = lerp(fL, -0.95, pour); zL = lerp(zL, -0.3, pour); inL = lerp(inL, -0.35, pour);
      spX = lerp(spX, 0.16, pour); spY = lerp(spY, u * 0.12, pour); headX = lerp(headX, 0.26, pour);
    }
    if (match > 0.01) {
      const u = (this.struck || 0) * Math.pow(Math.max(0, Math.sin(this.t * 10)), 2);
      aL = lerp(aL, -0.62, match); fL = lerp(fL, -1.15, match); zL = lerp(zL, -0.22, match); inL = lerp(inL, -0.3, match);
      aR = lerp(aR, -0.66 - u * 0.14, match); fR = lerp(fR, -1.05 - u * 0.12, match); zR = lerp(zR, 0.2 - u * 0.22, match); inR = lerp(inR, 0.25, match);
      spX = lerp(spX, 0.14, match); headX = lerp(headX, 0.3, match);
    }
    aR = lerp(aR, -0.5, phone); fR = lerp(fR, -1.75, phone); zR = lerp(zR, 0.2, phone); aL = lerp(aL, -0.35, phone); fL = lerp(fL, -1.6, phone); zL = lerp(zL, -0.2, phone);
    const bag = HANDLE.includes(this.arm); // (held out to somebody by its handle)
    aR = lerp(aR, bag ? -0.95 : -1.5, point); fR = lerp(fR, bag ? -0.35 : 0, point);
    if (cheer > 0.01) { zL = lerp(zL, 2.7, cheer); zR = lerp(zR, -2.7, cheer); fL = lerp(fL, -0.3 + Math.sin(this.t * 10) * 0.3, cheer); fR = lerp(fR, -0.3 - Math.sin(this.t * 10) * 0.3, cheer); aL = lerp(aL, 0, cheer); aR = lerp(aR, 0, cheer); }

    // playing: a guitar held across the front, or a drum on its strap (the hands in turn)
    const strum = this.blend.strum, drum = this.blend.drum;
    if (strum > 0.01 && this.o.gear === 'trumpet') { // both hands at the valves before the mouth, the elbows out
      const f = Math.sin(this.t * 10.5) * 0.02;
      aR = lerp(aR, -1.0, strum); fR = lerp(fR, -1.5 + f, strum); zR = lerp(zR, -0.12, strum); inR = lerp(inR, 0.5, strum);
      aL = lerp(aL, -1.0, strum); fL = lerp(fL, -1.5, strum); zL = lerp(zL, 0.12, strum); inL = lerp(inL, -0.5, strum); headX = lerp(headX, -0.04, strum);
    } else if (strum > 0.01) {
      const beat = Math.sin(this.t * 10.5);
      aR = lerp(aR, 0.12, strum); fR = lerp(fR, -1.5 + beat * 0.16, strum); zR = lerp(zR, -0.42, strum); inR = lerp(inR, 0.55 + beat * 0.05, strum);
      aL = lerp(aL, -0.62, strum); fL = lerp(fL, -1.45, strum); zL = lerp(zL, 0.5 + Math.sin(this.t * 1.3) * 0.05, strum); inL = lerp(inL, 0.1, strum); headX = lerp(headX, 0.16, strum);
    }
    if (drum > 0.01) {
      const hit = (p) => Math.pow(Math.max(0, Math.sin(this.t * 10.5 + p)), 2) * 0.42;
      aL = lerp(aL, -0.38, drum); aR = lerp(aR, -0.38, drum); fL = lerp(fL, -1.02 - hit(0), drum); fR = lerp(fR, -1.02 - hit(Math.PI), drum); zL = lerp(zL, 0.2, drum); zR = lerp(zR, -0.2, drum); inL = lerp(inL, -0.25, drum); inR = lerp(inR, 0.25, drum); headX = lerp(headX, 0.22, drum);
    }
    if (bag) { const k = still * (1 - air) * (1 - point); aR = lerp(aR, aR * 0.3, k); fR = lerp(fR, -0.05, k); zR = lerp(zR, -0.19, k); inR = lerp(inR, 0.1, k); } // hanging from the hand: that arm hardly swings
    if ((this.arm === 'tea' || EATS.includes(this.arm)) && this.blend.sit < 0.5) { const k = 1 - this.blend.guard, sip = Math.max(0, Math.sin(this.t * 0.55) - 0.86) / 0.14 * (1 - moving); aR = lerp(aR, -0.34 - sip * 0.55, k); fR = lerp(fR, -1.24 - sip * 0.75, k); zR = lerp(zR, 0.02, k); headX = lerp(headX, -0.05, sip * k); } // the glass held level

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
      const t = this.climbT, k1 = ss(0, 0.42, t), k2 = ss(0.38, 0.95, t), vault = this.climbKind === 'vault';
      const reach = vault ? -1.7 : -2.75;
      aL = lerp(lerp(aL, reach, k1), -0.35, k2); aR = lerp(lerp(aR, reach + 0.12, k1), -0.45, k2);
      fL = lerp(lerp(fL, -0.25, k1), -0.1, k2); fR = lerp(lerp(fR, -0.3, k1), -0.1, k2);
      zL = lerp(zL, 0.18, k1); zR = lerp(zR, -0.18, k1);
      thL = lerp(lerp(thL, vault ? -0.9 : -1.35, k1), -1.45, k2); shL = lerp(lerp(shL, 1.7, k1), vault ? 0.6 : 2.0, k2);
      thR = lerp(lerp(thR, -0.15, k1), vault ? -1.3 : -1.25, k2); shR = lerp(lerp(shR, 0.45, k1), vault ? 0.7 : 2.1, k2);
      spX = lerp(spX, 0.35 + 0.3 * k2, Math.max(k1, 1 - (1 - k2)));
      headX = lerp(headX, -0.25 + 0.4 * k2, k1);
      if (vault) spY = lerp(spY, 0.35, k2 * (1 - ss(0.85, 1, t)));
    }
    // ---- getting on: hands to the handlebar, the near leg swings back and over the
    // seat; into a car: duck, one foot in first
    let swL = 0, swR = 0;
    if (mo) {
      const w = Math.sin(Math.PI * ss(0.14, 0.86, mo.u)), a = ss(0, 0.3, mo.u) * (1 - ss(0.85, 1, mo.u));
      if (mo.car) {
        spX += 0.55 * w; headX -= 0.1 * w;
        if (mo.side > 0) { thR -= 0.7 * w; shR += 0.8 * w; aR = lerp(aR, -1.3, a * 0.8); } else { thL -= 0.7 * w; shL += 0.8 * w; aL = lerp(aL, -1.3, a * 0.8); }
      } else {
        aL = lerp(aL, -1.0, a); aR = lerp(aR, -1.0, a); fL = lerp(fL, -0.45, a); fR = lerp(fR, -0.45, a); spX += 0.3 * w;
        if (mo.side > 0) { thR += 1.0 * w; shR += 0.75 * w; swR = -1.05 * w; thL += 0.3 * w; } else { thL += 1.0 * w; shL += 0.75 * w; swL = 1.05 * w; thR += 0.3 * w; }
      }
    }
    // ---- fists up (after a punch, or while brawling)
    const guard = this.blend.guard;
    if (guard > 0.01) {
      aL = lerp(aL, -1.1, guard); aR = lerp(aR, -1.1, guard); fL = lerp(fL, -2.0, guard); fR = lerp(fR, -2.0, guard);
      zL = lerp(zL, -0.28, guard); zR = lerp(zR, 0.28, guard); spX = lerp(spX, 0.12, guard);
    }
    // ---- a weapon carried ready, for the first person view and for squaring up
    const armed = this.blend.armed * (1 - guard), aim = this.blend.aim, gun = GUNS[this.arm];
    if (this.recoil > 0) this.recoil = Math.max(0, this.recoil - dt * 9);
    if (armed > 0.01) {
      if (this.inView && this.arm === 'popgun') { aR = lerp(aR, -0.74, armed); fR = lerp(fR, -0.95, armed); zR = lerp(zR, -0.12, armed); inR = lerp(inR, 0.12, armed); aL = lerp(aL, -1.05, armed); fL = lerp(fL, -0.5, armed); zL = lerp(zL, -0.42, armed); inL = lerp(inL, -0.1, armed); }
      else if (this.inView && this.arm === 'stick') { aR = lerp(aR, -0.9, armed); fR = lerp(fR, -0.3, armed); zR = lerp(zR, -0.2, armed); inR = lerp(inR, -0.12, armed); } // low and to the side of the first person view
      else if (gun && gun.two) { aR = lerp(aR, -0.18, armed); fR = lerp(fR, -1.15, armed); zR = lerp(zR, -0.16, armed); inR = lerp(inR, 0.62, armed); aL = lerp(aL, -0.62, armed); fL = lerp(fL, -1.12, armed); zL = lerp(zL, 0.02, armed); inL = lerp(inL, -0.42, armed); } // across the chest
      else if (this.arm === 'sling') { aL = lerp(aL, this.inView ? -0.92 : -0.75, armed); fL = lerp(fL, this.inView ? -0.8 : -0.95, armed); zL = lerp(zL, -0.12, armed); aR = lerp(aR, -0.5, armed); fR = lerp(fR, -1.35, armed); zR = lerp(zR, 0.18, armed); }
      else if (this.arm === 'umbrella' || this.arm === 'cane') { aR = lerp(aR, -0.22, armed); fR = lerp(fR, -0.62, armed); zR = lerp(zR, -0.2, armed); inR = lerp(inR, -0.12, armed); } // low, off to the side
      else { aR = lerp(aR, -0.62, armed); fR = lerp(fR, -1.05, armed); zR = lerp(zR, -0.1, armed); }
    }
    // ---- drawing a slingshot: the left arm out in front, the right hand back at the cheek
    if (aim > 0.01 && gun) { // a rifle at the shoulder, both hands on it; a pistol at arm's length
      const up = this.aimUp || 0, kick = (this.recoil || 0) * 0.12;
      if (gun.two) {
        aR = lerp(aR, -0.76 - up * 0.6 + kick, aim); fR = lerp(fR, -0.81 - up * 0.4 - kick, aim); zR = lerp(zR, -0.02, aim); inR = lerp(inR, 0, aim);
        aL = lerp(aL, -1.0 - up, aim); fL = lerp(fL, -0.36, aim); zL = lerp(zL, -0.5, aim); inL = lerp(inL, -0.1, aim);
        headX = lerp(headX, 0.06 - up * 0.6, aim); spY = lerp(spY, 0, aim); spX = lerp(spX, 0.07, aim);
      } else {
        aR = lerp(aR, -1.5 - up - kick * 2, aim); fR = lerp(fR, -0.07, aim); zR = lerp(zR, 0.07, aim); inR = lerp(inR, 0, aim); spY = lerp(spY, 0.12, aim); headX = lerp(headX, -up * 0.6, aim);
      }
      thL = lerp(thL, -0.22, aim * (1 - moving)); shL = lerp(shL, 0.24, aim * (1 - moving)); thR = lerp(thR, 0.2, aim * (1 - moving)); shR = lerp(shR, 0.12, aim * (1 - moving));
    } else if (aim > 0.01) {
      aL = lerp(aL, -1.5 - (this.aimUp || 0), aim); fL = lerp(fL, -0.06, aim); zL = lerp(zL, -0.24, aim);
      aR = lerp(aR, -1.35 - (this.aimUp || 0) * 0.7, aim); fR = lerp(fR, -1.95 + 0.5 * (1 - (this.draw ?? 1)), aim); zR = lerp(zR, -0.3, aim); inR = lerp(inR, 0.5, aim);
      spY = lerp(spY, -0.22, aim); headX = lerp(headX, 0, aim);
    }
    // ---- punch / kick (side: 1 right, -1 left)
    const pu = this.punch;
    if (pu) {
      pu.t += dt;
      const u = pu.t / pu.dur;
      if (u >= 1) this.punch = null;
      else {
        const ext = u < 0.32 ? ss(0, 0.32, u) : 1 - ss(0.45, 1, u);
        if (pu.kind === 'swing') { // a stick: up over the head, then down
          const up = u < 0.5 ? ss(0, 0.34, u) : 1 - ss(0.5, 0.66, u), dn = u < 0.5 ? 0 : ss(0.5, 0.66, u) * (1 - ss(0.78, 1, u));
          aR = lerp(lerp(aR, -2.75, up), -1.15, dn); fR = lerp(lerp(fR, -1.15, up), -0.12, dn); zR = lerp(zR, 0.05, Math.max(up, dn));
          spX = lerp(lerp(spX, -0.16, up), 0.3, dn); spY = lerp(lerp(spY, -0.2, up), 0.22, dn);
        } else if (pu.kind === 'swipe') { // a stave: cocked back over the shoulder, then across
          const up = u < 0.42 ? ss(0, 0.3, u) : 1 - ss(0.42, 0.56, u), dn = u < 0.42 ? 0 : ss(0.42, 0.56, u) * (1 - ss(0.74, 1, u));
          aR = lerp(lerp(aR, -2.3, up), -1.35, dn); fR = lerp(lerp(fR, -1.5, up), -0.1, dn); zR = lerp(lerp(zR, -0.55, up), 0.42, dn);
          spY = lerp(lerp(spY, -0.45, up), 0.5, dn); spX = lerp(lerp(spX, -0.08, up), 0.24, dn); aL = lerp(aL, -0.9, Math.max(up, dn)); fL = lerp(fL, -1.1, Math.max(up, dn));
        } else if (pu.kind === 'stab') { // elbow back, then straight in
          const bk = u < 0.4 ? ss(0, 0.32, u) : 1 - ss(0.4, 0.54, u), out = u < 0.4 ? 0 : ss(0.4, 0.54, u) * (1 - ss(0.72, 1, u));
          aR = lerp(lerp(aR, 0.55, bk), -1.42, out); fR = lerp(lerp(fR, -1.9, bk), -0.08, out); zR = lerp(zR, 0.06, out);
          spY = lerp(lerp(spY, -0.32, bk), 0.34, out); spX = lerp(spX, 0.3, out); thL = lerp(thL, -0.45, out);
        } else if (pu.kind === 'stomp') { // knee up high, then the foot comes straight down
          const up = u < 0.4 ? ss(0, 0.34, u) : 1 - ss(0.4, 0.56, u), dn = u < 0.4 ? 0 : ss(0.4, 0.56, u) * (1 - ss(0.72, 1, u));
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
    // ---- sliding down a rope: both hands over the head, the feet round it
    const rope = this.blend.rope;
    if (rope > 0.01) {
      aL = lerp(aL, -2.75, rope); aR = lerp(aR, -2.5, rope); fL = lerp(fL, -0.35, rope); fR = lerp(fR, -0.6, rope); zL = lerp(zL, -0.2, rope); zR = lerp(zR, 0.2, rope);
      thL = lerp(thL, -0.75, rope); shL = lerp(shL, 1.0, rope); thR = lerp(thR, -0.4, rope); shR = lerp(shR, 0.85, rope); spX = lerp(spX, 0.05, rope); headX = lerp(headX, 0.3, rope);
    }
    // ---- taking a hit: snap back
    if (this.hitT > 0) {
      this.hitT -= dt;
      const h = Math.min(1, this.hitT / 0.3);
      spX = lerp(spX, -0.35, h); headX = lerp(headX, -0.4, h); spY = lerp(spY, (this.hitSide || 1) * 0.3, h);
      aL = lerp(aL, 0.35, h); aR = lerp(aR, 0.3, h); zL = lerp(zL, 0.55, h); zR = lerp(zR, -0.55, h);
    }

    // ---- pulling somebody off their motorbike, or out of their car: both hands on them, a heave, and past they go (vehicle.js)
    const ja = this.jack;
    if (ja) {
      const u = ja.u, g = ss(0.04, 0.3, u) * (1 - ss(0.7, 0.96, u)), h = ss(0.4, 0.6, u) * (1 - ss(0.76, 1, u)), low = ja.car ? 0.32 : 0, s = ja.side;
      aL = lerp(aL, lerp(-1.42 + low, -0.72, h), g); aR = lerp(aR, lerp(-1.5 + low, -0.8, h), g); fL = lerp(fL, lerp(-0.18, -1.25, h), g); fR = lerp(fR, lerp(-0.1, -1.15, h), g);
      zL = lerp(zL, 0.02 + 0.3 * h, g); zR = lerp(zR, -0.02 - 0.3 * h, g); inL = lerp(inL, -0.12, g); inR = lerp(inR, 0.12, g);
      spX = lerp(spX, lerp(0.3 + low * 0.9, -0.2, h), g); spY = lerp(spY, s * lerp(-0.1, 0.42, h), g); headX = lerp(headX, lerp(-0.12, 0.12, h), g);
      thL = lerp(thL, lerp(-0.42, 0.34, h), g); shL = lerp(shL, 0.42, g); thR = lerp(thR, lerp(0.22, -0.5, h), g); shR = lerp(shR, 0.36, g); hipY -= 0.05 * H * g;
    }
    // ---- a blow that does not land (npc.js evades): out from under it with the whole upper body, or both forearms up before the face
    let away = 0;
    const dg = this.dodge, bl = this.block;
    if (dg) {
      const u = (dg.t += dt) / dg.dur;
      if (u >= 1) this.dodge = null;
      else {
        const k = ss(0, 0.22, u) * (1 - ss(0.55, 1, u)); away = -dg.side * 0.62 * k;
        spX = lerp(spX, 0.3, k); headX = lerp(headX, -0.2, k); hipY -= 0.085 * H * k; spY = lerp(spY, dg.side * 0.3, k);
        thL = lerp(thL, -0.75, k); shL = lerp(shL, 1.15, k); thR = lerp(thR, -0.55, k); shR = lerp(shR, 1.0, k);
        aL = lerp(aL, -0.95, k); aR = lerp(aR, -0.95, k); fL = lerp(fL, -2.0, k); fR = lerp(fR, -2.0, k); zL = lerp(zL, 0.1, k); zR = lerp(zR, -0.1, k);
      }
    }
    if (bl) {
      const u = (bl.t += dt) / bl.dur;
      if (u >= 1) this.block = null;
      else {
        const k = ss(0, 0.1, u) * (1 - ss(0.62, 1, u)), jolt = Math.exp(-bl.t * 11);
        aL = lerp(aL, -1.62 + 0.2 * jolt, k); aR = lerp(aR, -1.62 + 0.2 * jolt, k); fL = lerp(fL, -1.5, k); fR = lerp(fR, -1.5, k); zL = lerp(zL, -0.02, k); zR = lerp(zR, 0.02, k); inL = lerp(inL, -0.38, k); inR = lerp(inR, 0.38, k);
        spX = lerp(spX, 0.24 - 0.3 * jolt, k); headX = lerp(headX, 0.34, k); spY = lerp(spY, 0, k); hipY -= 0.03 * H * k;
        thL = lerp(thL, -0.4, k); shL = lerp(shL, 0.5, k); thR = lerp(thR, 0.24, k); shR = lerp(shR, 0.3, k);
      }
    }
    // ---- out of a vehicle at speed (roll.js): a dive with the arms out for the ground, a ball going over one
    // shoulder, and up again with a hand on the ground. Whatever is lowest touches the ground.
    const ro = this.roll;
    if (ro) {
      const q = ro.tuck, e = ro.dive, up = (ro.rise || 0) * (1 - q);
      thL = lerp(lerp(thL, 0.25, e), -2.05, q); shL = lerp(lerp(shL, 0.75, e), 2.25, q); thR = lerp(lerp(thR, -0.55, e), -1.8, q); shR = lerp(lerp(shR, 1.15, e), 2.1, q);
      aL = lerp(lerp(aL, -2.3, e), -0.42, q); fL = lerp(lerp(fL, -0.4, e), -1.0, q); zL = lerp(lerp(zL, 0.35, e), 0.3, q); inL = lerp(inL, -0.5, q); // (round the knees)
      aR = lerp(lerp(aR, -2.0, e), -0.3, q); fR = lerp(lerp(fR, -0.6, e), -1.15, q); zR = lerp(lerp(zR, -0.45, e), -0.3, q); inR = lerp(inR, 0.5, q);
      if (ro.loose) { // thrown, and nobody at the controls: every limb goes its own way
        const w = ro.loose * (1 - q * 0.45), g = ro.a, f = this.t * 7;
        thL += w * 0.62 * Math.sin(g + 0.6); thR += w * 0.62 * Math.sin(g * 1.15 + 2.9); shL += w * 0.5 * (1 + Math.sin(f)); shR += w * 0.5 * (1 + Math.sin(f * 0.8 + 2));
        aL += w * 1.0 * Math.sin(f * 0.9 + 1); aR += w * 1.0 * Math.sin(f + 3.4); zL += w * (0.75 + 0.4 * Math.sin(f * 1.2)); zR -= w * (0.75 + 0.4 * Math.sin(f * 1.1 + 2)); fL -= w * 0.5; fR -= w * 0.35; spY += w * 0.35 * Math.sin(f * 0.6);
      }
      spX = lerp(lerp(spX, 0.2, e), 0.78, q) + up * 0.3; headX = lerp(lerp(headX, -0.4, e), 0.62, q) - up * 0.25; spY = lerp(spY, 0, q); zL += up * 0.3; zR -= up * 0.3;
    }

    b.thighL.rotation.set(thL, 0, ride * 0.18 + squat * 0.24 + swL);
    b.thighR.rotation.set(thR, 0, -ride * 0.18 - squat * 0.24 + swR);
    b.shinL.rotation.set(shL, 0, 0);
    b.shinR.rotation.set(shR, 0, 0);
    // feet stay level with the ground, and push off with the toes behind
    const step = moving * still * (1 - air), toe = (th, kn) => clamp(-(th + kn), -0.75, 0.75) * (1 - fall) * (1 - air * 0.6) + step * (0.55 * ss(0.08, 0.5, th) - 0.3 * ss(0.15, 0.5, -th) * (1 - ss(0.2, 0.7, kn))) + air * 0.35 + fall * 0.45;
    b.footL.rotation.set(toe(thL, shL), fall * 0.3, 0);
    b.footR.rotation.set(toe(thR, shR), -fall * 0.3, 0);
    // walking and running: the lower foot stands on the ground, the hips swing with the stride
    if (step > 0.01) {
      const reach = (th, kn) => (J.hip - J.knee) * Math.cos(th) + (J.knee - J.ankle) * Math.cos(th + kn);
      hipY = lerp(hipY, Math.max(reach(thL, shL), reach(thR, shR), J.hip - J.ankle - (0.03 + 0.012 * run) * H) + J.ankle + run * Math.abs(c) * 0.015 * H, step * (1 - crouch) * (this.landDip > 0.001 || this.climbT != null || this.punch ? 0.4 : 1));
    }
    // เก็ตทีเร็ก: the right ankle and wrist stay bent, so that leg takes a short stiff step on
    // the toes, the body goes over to the good side, and that arm is carried in front
    let footX = 0, footZ = 0, tilt = away;
    if (this.o.limp) {
      const k = (1 - fall) * (1 - Math.max(sit, ride)), w = step * k, busy = Math.max(guard, phone, wave, eat, game, aim, air, crouch, pu ? 1 : 0);
      thR = lerp(thR, thR * 0.55 - 0.36, k); shR = lerp(shR, shR * 0.45 + 0.7, k);
      footX = 0.5 * (1 - fall * 0.5); footZ = 0.32;
      tilt = w * (0.055 + 0.075 * Math.max(0, -c)); spX += 0.05 * k; hipY -= 0.006 * H * w * (1 + c);
      aR = lerp(aR, 0.12 - s * 0.1 * w, k * (1 - busy)); fR = lerp(fR, -1.35, k * (1 - busy)); zR = lerp(zR, -0.2, k * (1 - busy)); inR = lerp(inR, 0.3, k * (1 - busy));
      b.thighR.rotation.x = thR; b.shinR.rotation.x = shR;
      b.footR.rotation.set(clamp(-(thR + shR), -0.75, 0.75) * k + footX, -fall * 0.3 + footZ, footZ * 0.6);
    }
    if (this.o.sway) { const k = (1 - fall) * (1 - moving), q = this.t * 0.8; tilt += 0.045 * Math.sin(q) * k; spX += 0.05 * Math.sin(q * 0.7 + 1) * k; headX += 0.1 * Math.max(0, Math.sin(q * 0.5)) * k; } // half asleep on their feet
    if (this.o.down) headX += this.o.down * (1 - fall) * (1 - (this.lookUp || 0)) * (1 - guard * 0.7); // eyes on the ground
    if (this.o.hunch) { // a rounded back: the chest forward, the head up again, the arms hanging straight
      const k = this.o.hunch * (1 - fall) * (1 - ride);
      spX += k; headX -= k * 0.62; aL -= k * 0.85; aR -= k * 0.85;
    }
    let twist = 1;
    if (this.o.robot || this.o.upright) { // โบตั๋น: walks like a robot, everything in short stiff moves; ภานุ: a back as straight as a ruler
      const rb = this.o.robot, up = 1 - Math.max(fall, ride, crouch), k = up * (1 - run) * (1 - air) * (1 - sit), free = k * (1 - Math.max(guard, phone, wave, eat, game, aim, pu ? 1 : 0)), q = clamp((rb ? 2.4 : 1) * s, -1, 1) * moving;
      twist = rb ? 0.15 : 0.45; spY = lerp(spY, 0, 0.8 * up);
      spX = lerp(spX, rb ? 0 : -0.055, up * (1 - run)); headX = lerp(headX, rb ? 0 : 0.015, up * (1 - run) * (1 - Math.max(phone, game)));
      if (rb) {
        const lift = (a) => 0.3 * Math.max(0, Math.sin(a)) * moving;
        thL = lerp(thL, q * 0.24, k); thR = lerp(thR, -q * 0.24, k); shL = lerp(shL, lift(ph - 1.2), k); shR = lerp(shR, lift(ph + Math.PI - 1.2), k);
        b.thighL.rotation.x = thL; b.thighR.rotation.x = thR; b.shinL.rotation.x = shL; b.shinR.rotation.x = shR; b.footL.rotation.x = lerp(b.footL.rotation.x, -(thL + shL), k); b.footR.rotation.x = lerp(b.footR.rotation.x, -(thR + shR), k);
        hipY = lerp(hipY, J.hip - 0.004 * H * Math.abs(q) * moving, k); tilt += 0.035 * clamp(2 * c, -1, 1) * moving * k;
        aL = lerp(aL, -q * 0.4, free); aR = lerp(aR, q * 0.4, free); fL = lerp(fL, -1.5, free * moving); fR = lerp(fR, -1.5, free * moving); zL = lerp(zL, 0.05, free); zR = lerp(zR, -0.05, free);
      } else { aL = lerp(aL, -q * 0.24, free); aR = lerp(aR, q * 0.24, free); fL = lerp(fL, -0.06, free); fR = lerp(fR, -0.06, free); }
    }
    b.hips.rotation.set(0, -s * (0.09 + run * 0.08) * step * twist, c * 0.035 * step * twist);
    b.hips.position.x = c * 0.008 * H * step;
    b.hips.position.y = hipY;
    b.spine.rotation.set(spX, spY + s * (0.14 + run * 0.1) * step * twist, -c * 0.045 * step * twist + tilt);
    b.head.rotation.set(headX, this.lookYaw || 0, 0);
    b.armL.rotation.set(aL, 0, zL);
    b.armR.rotation.set(aR, 0, zR);
    b.foreL.rotation.set(fL, 0, inL);
    b.foreR.rotation.set(fR, 0, inR);
    this.hold(game > 0.5 || phone > 0.5 ? 'phone' : cut > 0.5 ? 'clippers' : ride > 0.3 || sit > 0.5 || rope > 0.3 || (bag && (fall > 0.3 || this.blend.guard > 0.4 || crouch > 0.5)) ? null : this.arm);
    if (bag && this.held === this.arm) this.prop.rotation.x = -(aR + fR) * point; // (hangs straight down from the hand)
    if (this.held === 'jerry' || this.held === 'jerry2') this.prop.rotation.x = -(aR + fR + spX) + 1.02 * pour;
    if (this.held === 'sling') this.prop.userData.pull(aim * 0.36 * (this.draw ?? 1));
    if (this.gear) this.stow(strum, drum, Math.max(sit, ride));
    // knocked down: lie on the back
    // hands: open and relaxed, or closed to run, hold on and hit
    const grip = Math.max(guard, pu && pu.kind !== 'stomp' ? 1 : 0, ja || bl ? 0.9 : 0, ride, rope, carry, run * 0.8 * moving, this.climbT != null ? 0.5 : 0);
    // a skirt lies flat over the lap
    const lap = 1 - 0.5 * Math.max(sit, ride, crouch); b.lapL.scale.set(lap, 1, lap); b.lapR.scale.set(lap, 1, lap);
    b.fistL.rotation.set(0, 0, -2.3 * Math.max(grip, game * 0.45, rope, this.held === 'sling' ? 1 : gun ? 0.7 * Math.max(aim, armed) : 0));
    b.fistR.rotation.set(0, 0, 2.3 * Math.max(grip, this.o.stick || (this.held && this.held !== 'phone') ? 1 : 0, aim, this.blend.phone * 0.6, eat * 0.7, game * 0.45, cut * 0.6));
    if (this.o.limp) b.fistR.rotation.z = 0.35; // (loosely curled, always)
    b.root.rotation.set(-fall * Math.PI / 2, 0, 0);
    b.root.position.set(0, fall * 0.15, -fall * 0.2);
    if (ro) this.wheel(ro, hipY, spX, headX, thL, shL, thR, shR, fall);
  }

  // The whole body turned over forwards by ro.a, a little across (d) and leaning (z), resting on its lowest
  // point, with its middle over the place where it is. [up, ahead] of each part from the ground between the feet.
  wheel(ro, hipY, spX, headX, thL, shL, thR, shR, fall) {
    const J = this.J, H = this.H, c = Math.cos(ro.a), s = Math.sin(ro.a), waist = hipY + J.waist - J.hip, sc = Math.cos(spX), sn = Math.sin(spX);
    let low = 1e9, my = 0, mz = 0;
    const at = (y, z, r, w) => { low = Math.min(low, y * c - z * s - r * H); my += y * w; mz += z * w; };
    at(hipY, 0, 0.075, 0.3); at(waist + 0.17 * H * sc, 0.17 * H * sn, 0.075, 0.4);
    at(waist + 0.245 * H * sc + 0.078 * H * Math.cos(spX + headX), 0.245 * H * sn + 0.078 * H * Math.sin(spX + headX), 0.085, 0.1);
    for (const [t, k] of [[thL, shL], [thR, shR]]) {
      const ky = hipY - (J.hip - J.knee) * Math.cos(t), kz = -(J.hip - J.knee) * Math.sin(t);
      at(ky, kz, 0.04, 0.1); at(ky - (J.knee - J.ankle) * Math.cos(t + k), kz - (J.knee - J.ankle) * Math.sin(t + k), 0.045, 0);
    }
    const R = this.bones.root, k = ro.k * (1 - fall);
    R.rotation.set(lerp(R.rotation.x, ro.a, k > 0 ? 1 : 0), ro.d * k, ro.z * k);
    R.position.set(0, lerp(R.position.y, -low, k), lerp(R.position.z, -(my * s + mz * c), k));
  }
}

// A hand bent in at the wrist for good: turned in the surface itself, about the wrist, so it
// stays so in every pose. (The right arm hangs at -x; the palm is towards the thigh.)
function bendWrist(geo, J) {
  const p = geo.attributes.position, n = geo.attributes.normal, si = geo.attributes.skinIndex, sw = geo.attributes.skinWeight, A = BONES.indexOf('foreR'), F = BONES.indexOf('fistR'), top = J.wrist + 0.02 * (J.wrist / 0.495);
  for (let i = 0; i < p.count; i++) {
    let w = 0;
    for (let k = 0; k < 4; k++) { const b = si.getComponent(i, k); if (b === A || b === F) w += sw.getComponent(i, k); }
    if (w < 0.5 || p.getY(i) > top) continue;
    const a = 1.2 * ss(0, 1, (top - p.getY(i)) / (0.04 * (J.wrist / 0.495))), c = Math.cos(a), s = Math.sin(a), x = p.getX(i) + J.sx, y = p.getY(i) - J.wrist;
    p.setXY(i, x * c - y * s - J.sx, x * s + y * c + J.wrist);
    const nx = n.getX(i), ny = n.getY(i); n.setXY(i, nx * c - ny * s, nx * s + ny * c);
  }
}

const CARRY = [-0.26, -0.98]; // the upper arms and the forearms
const SIT = 1.45; // thighs a little below level, so the soles rest on the floor
function ss(a, b, x) { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
