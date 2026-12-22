// Vehicles: motorbikes (มอไซค์), bicycles and pickups (กระบะ). Arcade physics
// for the player, simple lane-following traffic on the road (drive on the left).
import * as THREE from 'three';
import { litMat } from '../world/builder.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { G } from '../core/game.js';
import { clamp, damp, dampAngle, lerp, rng, angleDiff } from '../core/util.js';
import { roadAt, roadLength, roadNearest, roadZAt, BOUNDS } from '../world/campus.js';
import { Humanoid, npcLook } from './humanoid.js';

let vmatC = null, wheelC = null;
const vmatF = () => vmatC || (vmatC = litMat({ vertexColors: true }, { roughness: 0.38, metalness: 0.25 }));
// feet height that puts a rider of height H on the seat
const rideY = (spec, H) => spec.seatY + 0.06 - 0.52 * H;
const wheelF = () => wheelC || (wheelC = litMat({ color: 0x1b1b1d }, { roughness: 0.85 }));

function colored(geo, color) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.deleteAttribute('uv');
  const c = new THREE.Color(color);
  const n = g.attributes.position.count;
  const col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const k = 0.9 + 0.1 * (g.attributes.normal.getY(i) * 0.5 + 0.5); col[i * 3] = c.r * k; col[i * 3 + 1] = c.g * k; col[i * 3 + 2] = c.b * k; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}
function bx(list, color, sx, sy, sz, x, y, z, rx = 0) {
  const g = new THREE.BoxGeometry(sx, sy, sz);
  if (rx) g.rotateX(rx);
  g.translate(x, y, z);
  list.push(colored(g, color));
}
function cyl(list, color, r, h, x, y, z, axis = 'x', seg = 10) {
  const g = new THREE.CylinderGeometry(r, r, h, seg);
  if (axis === 'x') g.rotateZ(Math.PI / 2);
  if (axis === 'z') g.rotateX(Math.PI / 2);
  g.translate(x, y, z);
  list.push(colored(g, color));
}

const SPECS = {
  bike: { name: 'มอเตอร์ไซค์', max: 17, accel: 6.5, brake: 14, rev: 2.5, wheelbase: 1.25, steer: 0.6, r: 0.38, len: 0.65, seatY: 0.72, eye: 0.9, camDist: 3.6, wheelR: 0.3, engine: 'bike', lean: true },
  bicycle: { name: 'จักรยาน', max: 8.5, accel: 3.2, brake: 9, rev: 1.2, wheelbase: 1.05, steer: 0.7, r: 0.32, len: 0.55, seatY: 0.85, eye: 0.82, camDist: 3.2, wheelR: 0.34, engine: null, lean: true },
  pickup: { name: 'รถกระบะ', max: 24, accel: 5.5, brake: 12, rev: 4, wheelbase: 3.0, steer: 0.55, r: 0.95, len: 1.55, seatY: 0.75, eye: 0.62, camDist: 6.5, wheelR: 0.38, engine: 'car', lean: false, car: true },
  van: { name: 'รถตู้', max: 23, accel: 4.8, brake: 12, rev: 4, wheelbase: 3.1, steer: 0.55, r: 1.0, len: 1.75, seatY: 1.05, eye: 0.62, camDist: 7.4, wheelR: 0.36, engine: 'car', lean: false, car: true },
  redbike: { name: 'มอไซค์แต่งน้ากบ', max: 19, accel: 7.4, brake: 14, rev: 2.5, wheelbase: 1.25, steer: 0.6, r: 0.38, len: 0.65, seatY: 0.66, eye: 0.9, camDist: 3.6, wheelR: 0.3, engine: 'bike', lean: true }
};

function buildModel(kind, color) {
  const P = [];
  const g = new THREE.Group();
  const wheels = [];
  const W = [];
  const addWheel = (x, y, z, r, w) => {
    const wg = new THREE.CylinderGeometry(r, r, w, 14);
    wg.rotateZ(Math.PI / 2);
    const m = new THREE.Mesh(wg, wheelF());
    m.position.set(x, y, z);
    m.castShadow = true;
    g.add(m); wheels.push(m);
    // copy for the merged "parked" model
    const wc = wg.clone(); wc.translate(x, y, z); W.push(colored(wc, '#1b1b1d'));
  };
  if (kind === 'bike') {
    bx(P, color, 0.34, 0.28, 0.9, 0, 0.52, -0.05);           // body
    bx(P, '#1a1a1a', 0.3, 0.12, 0.62, 0, 0.72, -0.12);       // seat
    bx(P, color, 0.3, 0.5, 0.18, 0, 0.75, 0.5, -0.35);       // front shield
    bx(P, '#dddddd', 0.12, 0.14, 0.06, 0, 0.98, 0.62);       // headlight
    bx(P, '#333', 0.7, 0.04, 0.04, 0, 1.02, 0.5);            // handlebar
    bx(P, '#666', 0.05, 0.6, 0.05, 0, 0.62, 0.6, 0.35);      // fork
    bx(P, '#aa1111', 0.14, 0.06, 0.04, 0, 0.66, -0.55);      // tail light
    bx(P, '#555', 0.1, 0.1, 0.5, 0.15, 0.3, -0.35);          // exhaust
    bx(P, '#222', 0.22, 0.06, 0.3, 0, 0.32, 0.12);           // footboard
    addWheel(0, 0.3, 0.68, 0.3, 0.1); addWheel(0, 0.3, -0.58, 0.3, 0.12);
  } else if (kind === 'redbike') {
    // น้ากบ's customised red bike: low, stripes, gold wheels hubs, loud pipe
    bx(P, color, 0.3, 0.26, 0.95, 0, 0.5, -0.05);
    bx(P, '#ffffff', 0.31, 0.05, 0.7, 0, 0.55, -0.05);
    bx(P, '#111111', 0.26, 0.09, 0.7, 0, 0.67, -0.16);
    bx(P, color, 0.24, 0.16, 0.3, 0, 0.7, -0.62, 0.45);      // raised tail
    bx(P, color, 0.28, 0.52, 0.16, 0, 0.74, 0.5, -0.35);
    bx(P, '#ffd21f', 0.29, 0.05, 0.17, 0, 0.8, 0.49, -0.35);
    bx(P, '#bfe6ff', 0.14, 0.12, 0.06, 0, 0.96, 0.62);
    bx(P, '#111111', 0.6, 0.035, 0.035, 0, 1.0, 0.48);
    for (const m of [-1, 1]) { bx(P, '#e0b84a', 0.02, 0.14, 0.02, m * 0.24, 1.08, 0.46); bx(P, '#c8202a', 0.1, 0.06, 0.02, m * 0.27, 1.16, 0.46); }
    bx(P, '#e0b84a', 0.05, 0.6, 0.05, 0, 0.6, 0.6, 0.35);
    bx(P, '#d8dce0', 0.12, 0.13, 0.62, 0.17, 0.36, -0.42, 0.18);
    bx(P, '#111111', 0.09, 0.09, 0.04, 0.17, 0.42, -0.74, 0.18);
    bx(P, '#ff3030', 0.16, 0.05, 0.03, 0, 0.78, -0.74);
    for (const z of [0.68, -0.58]) cyl(P, '#e0b84a', 0.15, 0.13, 0, 0.3, z);
    addWheel(0, 0.3, 0.68, 0.3, 0.09); addWheel(0, 0.3, -0.58, 0.3, 0.12);
  } else if (kind === 'van') {
    // passenger van
    bx(P, color, 1.86, 1.0, 5.0, 0, 0.86, -0.05);            // body
    bx(P, color, 1.78, 0.76, 4.5, 0, 1.68, -0.28);           // upper body
    bx(P, color, 1.7, 0.1, 4.2, 0, 2.1, -0.35);              // roof
    bx(P, '#1b2633', 1.8, 0.5, 3.9, 0, 1.68, -0.45);         // side glass
    bx(P, '#1b2633', 1.66, 0.74, 0.05, 0, 1.66, 2.03, -0.35); // windscreen
    bx(P, '#1b2633', 1.5, 0.5, 0.04, 0, 1.7, -2.54);
    for (const z of [0.95, -0.35, -1.5]) bx(P, color, 1.82, 0.52, 0.09, 0, 1.68, z);
    bx(P, '#c8202a', 1.88, 0.09, 4.9, 0, 1.02, -0.05);       // red stripe
    bx(P, '#2a2c30', 1.88, 0.24, 0.14, 0, 0.5, 2.46); bx(P, '#2a2c30', 1.88, 0.24, 0.14, 0, 0.5, -2.56);
    bx(P, '#3a3d42', 0.9, 0.16, 0.05, 0, 0.92, 2.46);
    for (const m of [-1, 1]) { bx(P, '#ffffd8', 0.36, 0.2, 0.05, m * 0.68, 0.94, 2.46); bx(P, '#b01818', 0.16, 0.42, 0.05, m * 0.82, 1.1, -2.56); bx(P, '#2a2c30', 0.16, 0.22, 0.1, m * 1.02, 1.5, 1.85); }
    bx(P, '#f4f4f0', 0.5, 0.13, 0.03, 0, 0.62, 2.54);
    for (const m of [-1, 1]) for (const z of [1.6, -1.6]) addWheel(m * 0.84, 0.36, z, 0.36, 0.26);
  } else if (kind === 'bicycle') {
    bx(P, color, 0.05, 0.05, 0.85, 0, 0.62, 0.02, 0.0);
    bx(P, color, 0.05, 0.55, 0.05, 0, 0.55, -0.22, 0.25);
    bx(P, color, 0.05, 0.6, 0.05, 0, 0.6, 0.42, -0.3);
    bx(P, '#222', 0.16, 0.06, 0.26, 0, 0.88, -0.3);
    bx(P, '#333', 0.55, 0.03, 0.03, 0, 0.98, 0.5);
    bx(P, '#888', 0.36, 0.2, 0.26, 0, 0.88, 0.66);           // basket
    addWheel(0, 0.34, 0.55, 0.34, 0.05); addWheel(0, 0.34, -0.52, 0.34, 0.05);
  } else {
    // pickup truck
    bx(P, color, 1.8, 0.55, 4.9, 0, 0.75, 0);                // lower body
    bx(P, color, 1.72, 0.65, 1.9, 0, 1.35, 0.55);            // cabin
    bx(P, '#1d2a3a', 1.74, 0.45, 0.05, 0, 1.4, 1.48, 0.3);   // windscreen
    bx(P, '#1d2a3a', 1.74, 0.4, 1.5, 0, 1.4, 0.5);           // side windows (dark band)
    bx(P, color, 1.75, 0.08, 1.85, 0, 1.7, 0.55);            // roof
    bx(P, '#2a2a2a', 1.8, 0.45, 0.12, 0, 1.25, -2.4);        // tailgate
    bx(P, '#2a2a2a', 0.08, 0.45, 2.3, 0.88, 1.25, -1.25);
    bx(P, '#2a2a2a', 0.08, 0.45, 2.3, -0.88, 1.25, -1.25);
    bx(P, '#e8e8e8', 1.7, 0.2, 0.1, 0, 0.7, 2.47);           // bumper
    bx(P, '#ffffcc', 0.35, 0.15, 0.05, 0.6, 0.95, 2.46);
    bx(P, '#ffffcc', 0.35, 0.15, 0.05, -0.6, 0.95, 2.46);
    bx(P, '#aa1111', 0.2, 0.25, 0.05, 0.75, 1.0, -2.47);
    bx(P, '#aa1111', 0.2, 0.25, 0.05, -0.75, 1.0, -2.47);
    for (const s of [-1, 1]) for (const z of [1.55, -1.55]) addWheel(s * 0.82, 0.38, z, 0.38, 0.28);
  }
  const body = new THREE.Mesh(mergeGeometries(P), vmatF());
  body.castShadow = true;
  g.add(body);
  // parked vehicles draw body + wheels as one mesh (fewer draw calls)
  const full = new THREE.Mesh(mergeGeometries([...P.map((x) => x.clone()), ...W]), vmatF());
  full.castShadow = true;
  full.visible = false;
  g.add(full);
  return { group: g, wheels, body, full };
}

export class Vehicle {
  constructor(kind, color, x, z, heading, opts = {}) {
    this.kind = kind;
    this.spec = SPECS[kind];
    const m = buildModel(kind, color);
    this.group = m.group; this.wheels = m.wheels; this.body = m.body; this.full = m.full;
    this.pos = new THREE.Vector3(x, (opts.y || 0) + (G.terrain ? G.terrain.h(x, z) : 0), z);
    this.heading = heading;
    this.speed = 0;
    this.steerAng = 0;
    this.lean = 0;
    this.vy = 0;
    this.driver = null;
    this.ai = opts.ai || null;
    this.parked = !this.ai;
    this.owner = opts.owner || null;
    this.id = 'veh' + (Vehicle.nextId = (Vehicle.nextId || 0) + 1);
    this.camDist = this.spec.camDist;
    this.eyeOffset = this.spec.eye;
    this.kick = 0; // bike kickstand lean when parked
    this.wheelRot = 0;
    this.hornT = 0;
  }
  seatWorld() {
    const s = this.spec;
    const back = this.kind === 'van' ? 1.35 : s.car ? 0.45 : -0.15;
    const side = s.car ? 0.4 : 0; // right-hand drive (Thailand)
    const c = Math.cos(this.heading), sn = Math.sin(this.heading);
    // local (side, back) -> world
    return { x: this.pos.x + side * c + back * sn, y: this.pos.y + s.seatY, z: this.pos.z - side * sn + back * c };
  }
  forward() { return [Math.sin(this.heading), Math.cos(this.heading)]; }
}

export class Vehicles {
  constructor(scene) {
    this.scene = scene;
    this.list = [];
    this.R = rng(99);
  }
  add(v) { this.list.push(v); this.scene.add(v.group); this.sync(v, 0); return v; }

  spawnAll() {
    const R = this.R;
    // parked student motorbikes + bicycles in the garage behind อาคารการงาน
    const colors = ['#c0392b', '#1d3fa8', '#111111', '#e8e8e8', '#27ae60', '#8e44ad', '#f39c12'];
    for (let i = 0; i < 9; i++) this.add(new Vehicle('bike', R.pick(colors), 89.9, -29.6 + i * 2.1 + Math.floor(i / 3) * 1.1, Math.PI / 2 + R.range(-0.1, 0.1)));
    for (let i = 0; i < 5; i++) this.add(new Vehicle('bicycle', R.pick(['#2c7be5', '#e74c3c', '#7ed957', '#ffd21f']), 89.9, -5.4 + i * 1.25, Math.PI / 2));
    // teacher cars near the admin building / houses
    this.add(new Vehicle('pickup', '#e8e8e8', 45, -61.4, Math.PI / 2));
    this.add(new Vehicle('pickup', '#7f8c8d', 46, -72, -Math.PI / 2));
    this.add(new Vehicle('bike', '#111', 89.6, 44.6, -Math.PI / 2)); // guard's bike, by the deputy's room
    this.add(new Vehicle('bicycle', '#ffd21f', 74.4, 16.2, 0));    // near 3R station, clear of the way in
    // traffic on the road (keeps left)
    const L = roadLength();
    this.roadMin = this.roadS(BOUNDS.x0 + 20); this.roadMax = this.roadS(BOUNDS.x1 - 20);
    for (let i = 0; i < 7; i++) {
      const kind = i % 3 === 2 ? 'pickup' : 'bike';
      const dir = i % 2 ? 1 : -1;
      const s = lerp(this.roadMin, this.roadMax, (i + 0.5) / 7);
      const p = roadAt(s);
      const v = this.add(new Vehicle(kind, R.pick(kind === 'pickup' ? ['#e8e8e8', '#2c3e50', '#c0392b', '#7f8c8d'] : colors), p.x, p.z, 0, { ai: { s, dir, cruise: kind === 'pickup' ? R.range(9, 12) : R.range(8, 11), lane: kind === 'pickup' ? 1.9 : 2.6 } }));
      v.riderModel = new Humanoid(npcLook({ type: 'villager' }, R), true);
      v.group.add(v.riderModel.mesh);
      v.riderModel.set('ride', true);
      if (kind === 'pickup') v.riderModel.mesh.visible = false;
      else v.riderModel.mesh.position.set(0, rideY(v.spec, v.riderModel.H), -0.15);
    }
    this.spawnNakob();
    G.interact.provider((px, py, pz) => {
      const v = this.nearest(px, pz, 2.6);
      if (!v || v.ai) return null;
      return [{ x: v.pos.x, y: v.pos.y, z: v.pos.z, r: 2.6, any: true, label: 'ขึ้น' + v.spec.name, run: () => this.enter(G.player, v) }];
    });
  }

  // ---- น้ากบ: drives the van before and after school, the red bike at noon,
  // and waits beside them the rest of the day
  spawnNakob() {
    const n = G.npcs.get('nakob');
    this.van = this.add(new Vehicle('van', '#eceef0', 47.4, -68.4, Math.PI / 2));
    this.redbike = this.add(new Vehicle('redbike', '#c8202a', 43.6, -65, Math.PI * 0.8));
    for (const v of [this.van, this.redbike]) {
      v.home = [v.pos.x, v.pos.y, v.pos.z, v.heading];
      v.crew = new Humanoid(n.def.look, true);
      v.crew.set('ride', true);
      v.crew.mesh.visible = false;
      v.crew.mesh.position.set(v.spec.car ? 0.4 : 0, rideY(v.spec, v.crew.H), v.spec.car ? 1.2 : -0.15);
      v.group.add(v.crew.mesh);
    }
    this.nakobAway = null;
    G.on('timeSkip', () => this.nakob(true));
    this.nakob(true);
  }
  nakob(force = false) {
    const c = G.clock, m = c.minute;
    const want = c.weekend ? null : (m >= 425 && m < 480) || (m >= 930 && m < 1000) ? this.van : m >= 712 && m < 768 ? this.redbike : null;
    if (want === this.nakobAway) return;
    const p = G.player ? G.player.pos : null, n = G.npcs.get('nakob');
    const seen = (v) => p && Math.hypot(v.pos.x - p.x, v.pos.z - p.z) < 70;
    const from = this.nakobAway || want;
    // never change over in front of the player, or while the player has the vehicle
    if (from.driver || (want && want.driver)) return;
    if (!force && (seen(from) || (n.present && seen(n)))) return;
    if (this.nakobAway) { // park where it belongs
      const v = this.nakobAway;
      v.ai = null; v.locked = false; v.parked = true; v.speed = 0; v.crew.mesh.visible = false;
      v.pos.set(v.home[0], v.home[1], v.home[2]); v.heading = v.home[3];
      this.nakobAway = null;
      const g = G.npcs.decide(n); // back beside the van at once (nobody is looking)
      n.goal = g; n.goalKey = g.key;
      const t = g.type === 'hide' ? null : G.npcs.goalTarget(n);
      if (t) { n.appear(t.x, t.y, t.z); G.npcs.arrive(n); } else n.hide();
    }
    this.nakobAway = want;
    if (want) {
      const s = lerp(this.roadMin, this.roadMax, 0.25), r = roadAt(s);
      want.ai = { s, dir: 1, cruise: want.spec.car ? 10 : 11, lane: 1.7 }; want.locked = true; want.parked = false;
      want.pos.set(r.x, G.terrain.h(r.x, r.z), r.z); want.heading = Math.atan2(r.tx, r.tz);
      want.crew.mesh.visible = true;
      n.hide(); n.goal = { key: 'drive', type: 'hide', node: 'houses' }; n.goalKey = 'drive';
    }
  }

  roadS(x) { return roadNearest(x, roadZAt(x)).s; }

  nearest(x, z, maxD) {
    let best = null, bd = maxD;
    for (const v of this.list) {
      const d = Math.hypot(v.pos.x - x, v.pos.z - z);
      if (d < bd && !v.driver) { bd = d; best = v; }
    }
    return best;
  }

  tryEnter(player) {
    const v = this.nearest(player.pos.x, player.pos.z, 2.8);
    if (v && !v.ai) this.enter(player, v);
    else if (v && v.locked && Math.abs(v.speed) < 1) G.hud.subtitle('น้ากบรถตู้', 'รอน้าจอดก่อนนะหู เดี๋ยวให้ลองขับ', 3);
    else if (v && v.ai && Math.abs(v.speed) < 1) this.enter(player, v, true);
  }

  enter(player, v, jacked = false) {
    if (player.vehicle) return;
    if (jacked) {
      // pull the villager off their bike (GTA style)
      v.ai = null;
      if (v.riderModel) { v.group.remove(v.riderModel.mesh); v.riderModel = null; }
      G.conduct.report('steal', v.pos, {});
      G.hud.subtitle('ชาวบ้าน', 'เฮ้ย! รถพี่นะนั่น!', 2.5);
    }
    if (!v.borrowed && (v.owner === 'student' || (!v.owner && v.parked)) && G.conduct.report('borrow', v.pos, { vehicle: v })) v.borrowed = true;
    player.vehicle = v;
    v.driver = player;
    v.parked = false;
    player.seat = null;
    player.crouching = false;
    player.faceAhead();
    G.audio.click();
    if (v.spec.engine) G.audio.engineStart(v.id, v.spec.engine);
    G.hud.notify(`ขึ้น${v.spec.name}${G.touch ? '' : ' — <kbd>F</kbd> ลงจากรถ'}`, '', 3);
    G.emit('enterVehicle', v);
  }

  exit(player) {
    const v = player.vehicle;
    if (!v) return;
    if (Math.abs(v.speed) > 6) {
      // bail out at speed: tumble
      player.damage(Math.abs(v.speed) * 2, 'กระโดดลงจากรถ');
    }
    player.vehicle = null;
    v.driver = null;
    v.parked = true;
    if (v.spec.engine) G.audio.engineStop(v.id);
    // put player on the left side of the vehicle
    const c = Math.cos(v.heading), s = Math.sin(v.heading);
    const side = v.spec.car ? 1.5 : 0.8;
    let x = v.pos.x + side * c, z = v.pos.z - side * s;
    player.pos.set(x, v.pos.y + 0.05, z);
    G.physics.resolveCircle(player.pos, 0.3, player.pos.y + 0.45, player.pos.y + 1.7);
    player.vel.set(v.speed * Math.sin(v.heading) * 0.5, 0, v.speed * Math.cos(v.heading) * 0.5);
    player.yaw = player.heading = v.heading;
    player.lookOffset = 0; player.recentering = false;
    player.model.set('ride', false);
    G.emit('exitVehicle', v);
  }

  pushCircle(pos, r, y) {
    for (const v of this.list) {
      if (v.driver === G.player) continue;
      if (Math.abs(v.pos.x - pos.x) > 4 || Math.abs(v.pos.z - pos.z) > 4 || Math.abs(v.pos.y - y) > 1.5) continue;
      for (const [cx, cz] of this.circles(v)) {
        const dx = pos.x - cx, dz = pos.z - cz, d = Math.hypot(dx, dz), m = r + v.spec.r * (v.spec.car ? 1 : 0.7);
        if (d < m && d > 1e-4) { pos.x += dx / d * (m - d); pos.z += dz / d * (m - d); }
      }
    }
  }
  circles(v) {
    const [fx, fz] = v.forward(), L = v.spec.len;
    return [[v.pos.x + fx * L, v.pos.z + fz * L], [v.pos.x - fx * L, v.pos.z - fz * L], [v.pos.x, v.pos.z]];
  }

  update(dt) {
    const player = G.player;
    this.nakobT = (this.nakobT || 0) - dt;
    if (this.nakobT <= 0) { this.nakobT = 2; this.nakob(); }
    for (const v of this.list) {
      if (v.driver === player) this.drive(v, dt);
      else if (v.ai) this.traffic(v, dt);
      else { v.speed = damp(v.speed, 0, 3, dt); if (Math.abs(v.speed) > 0.05) this.move(v, dt, false); }
      this.sync(v, dt);
    }
  }

  drive(v, dt) {
    const inp = G.input, S = v.spec;
    const ctrl = G.player.control && !G.ui.modal;
    if (ctrl && inp.pressed('vehicle')) { inp.consume('vehicle'); this.exit(G.player); return; }
    // keys and buttons are either down or up: steering is full even with the throttle on
    const axis = (plus, minus, v) => { const k = (inp.held(plus) ? 1 : 0) - (inp.held(minus) ? 1 : 0); return k || v; };
    const throttle = ctrl ? axis('forward', 'back', inp.move.y) : 0;
    const steerIn = ctrl ? -axis('right', 'left', inp.move.x) : 0;
    const boost = ctrl && inp.held('sprint') ? 1.15 : 1;
    if (throttle > 0.05) {
      if (v.speed < -0.3) v.speed += S.brake * dt;
      else v.speed += S.accel * throttle * dt * (1 - Math.max(0, v.speed) / (S.max * boost));
    } else if (throttle < -0.05) {
      if (v.speed > 0.3) v.speed -= S.brake * dt * -throttle;
      else v.speed = Math.max(-S.rev, v.speed - S.accel * 0.6 * dt);
    } else v.speed = damp(v.speed, 0, 0.6, dt);
    if (ctrl && inp.held('jump')) v.speed = damp(v.speed, 0, 3.5, dt); // handbrake
    const maxSteer = S.steer * (1 - clamp(Math.abs(v.speed) / (S.max * 1.4), 0, 0.65));
    v.steerAng = damp(v.steerAng, steerIn * maxSteer, 8, dt);
    if (ctrl && inp.pressed('horn')) { G.audio.horn(v.spec.car ? 'car' : v.kind === 'bicycle' ? 'bell' : 'bike'); this.honked(v); }
    this.move(v, dt, true);
    // engine sound
    if (S.engine) G.audio.engineSet(v.id, clamp(Math.abs(v.speed) / S.max, 0, 1) * 0.9 + (throttle > 0 ? 0.1 : 0), 1);
    G.state.stats.bikeDist += Math.abs(v.speed) * dt;
    // offences: fast driving inside campus
    const c = G.world.campus;
    if (v.kind !== 'bicycle' && Math.abs(v.speed) > 7 && v.pos.x > c.x0 && v.pos.x < c.x1 && v.pos.z > c.z0 && v.pos.z < c.zAt(v.pos.x)) {
      v.speedT = (v.speedT || 0) + dt;
      // the first time a teacher only shouts; keep going like that and it counts
      if (v.speedT > 1.5) {
        const warned = G.time - (this.speedWarn ?? -1e9) < 90;
        v.speedT = warned ? -6 : -5;
        if (warned) G.conduct.report('speeding', v.pos, {});
        else { const w = G.npcs.witnesses(v.pos.x, v.pos.y, v.pos.z); if (w.length) { this.speedWarn = G.time; w[0].say('ขับช้า ๆ หน่อย! ในโรงเรียนนะ!'); G.hud.subtitle(w[0].name, 'ขับช้า ๆ หน่อย! ในโรงเรียนนะ!', 3); } }
      }
    }
    // keep the player attached
    const s = v.seatWorld();
    G.player.pos.set(s.x, v.pos.y, s.z);
    G.player.heading = v.heading;
  }

  move(v, dt, isPlayer) {
    const S = v.spec;
    v.heading += (v.speed / S.wheelbase) * Math.tan(v.steerAng) * dt;
    const fx = Math.sin(v.heading), fz = Math.cos(v.heading);
    const ox = v.pos.x, oz = v.pos.z;
    v.pos.x += fx * v.speed * dt;
    v.pos.z += fz * v.speed * dt;
    // collisions (front, back, centre circles)
    const P = G.physics;
    let hit = 0;
    const L = S.len;
    for (const k of [1, -1, 0]) {
      const c = { x: v.pos.x + fx * L * k, z: v.pos.z + fz * L * k };
      const n = P.resolveCircle(c, S.r, v.pos.y + 0.35, v.pos.y + 1.3, 2);
      if (n) {
        v.pos.x += c.x - (v.pos.x + fx * L * k);
        v.pos.z += c.z - (v.pos.z + fz * L * k);
        hit++;
        if (P.lastNormal) {
          const dot = fx * P.lastNormal.x + fz * P.lastNormal.z;
          if (dot < -0.6 && Math.abs(v.speed) > 4 && isPlayer) this.crash(v);
        }
      }
    }
    if (hit) v.speed *= Math.pow(0.2, dt);
    // other vehicles
    for (const o of this.list) {
      if (o === v || Math.abs(o.pos.x - v.pos.x) > 6 || Math.abs(o.pos.z - v.pos.z) > 6) continue;
      for (const [ax, az] of this.circles(v)) for (const [bx2, bz2] of this.circles(o)) {
        const dx = ax - bx2, dz = az - bz2, d = Math.hypot(dx, dz), m = S.r + o.spec.r;
        if (d < m && d > 1e-4) {
          const push = (m - d) * 0.5;
          v.pos.x += dx / d * push; v.pos.z += dz / d * push;
          if (!o.driver && !o.ai) { o.pos.x -= dx / d * push; o.pos.z -= dz / d * push; o.speed = v.speed * 0.3; o.heading += (Math.random() - 0.5) * 0.2; }
          if (isPlayer && Math.abs(v.speed) > 5) { G.audio.thud(); v.speed *= 0.5; }
        }
      }
    }
    // people
    if (G.npcs && Math.abs(v.speed) > 2.5) G.npcs.hitAt(v.pos.x + fx * L, v.pos.z + fz * L, S.r + 0.2, fx * v.speed, fz * v.speed, Math.abs(v.speed), isPlayer);
    // ground following
    const g = P.groundAt(v.pos.x, v.pos.z, v.pos.y + 0.4);
    if (g >= v.pos.y - 0.05) { v.pos.y = damp(v.pos.y, g, 25, dt); v.vy = 0; }
    else { v.vy -= 18 * dt; v.pos.y = Math.max(g, v.pos.y + v.vy * dt); if (v.pos.y <= g) { if (v.vy < -8 && isPlayer) G.player.damage(-v.vy * 1.5, 'รถตก'); v.vy = 0; } }
    // world bounds
    v.pos.x = clamp(v.pos.x, BOUNDS.x0 - 60, BOUNDS.x1 + 60);
    v.pos.z = clamp(v.pos.z, BOUNDS.z0 - 60, BOUNDS.z1 + 60);
  }

  crash(v) {
    G.audio.hit();
    const sp = Math.abs(v.speed);
    v.speed *= -0.25;
    if (!v.spec.car && sp > 9) {
      this.exit(G.player);
      G.player.vel.y = 4;
      G.player.damage(sp * 1.8, 'รถล้ม');
      G.hud.notify('รถล้ม! ระวังหน่อยนะ', 'bad');
    } else G.player.shake = 0.6;
  }

  honked(v) {
    // NPCs in front step aside / complain
    const [fx, fz] = v.forward();
    for (const n of G.npcs.list) {
      if (!n.present) continue;
      const dx = n.pos.x - v.pos.x, dz = n.pos.z - v.pos.z, d = Math.hypot(dx, dz);
      if (d < 10 && (dx * fx + dz * fz) / (d || 1) > 0.5 && Math.random() < 0.5) n.sayRandom('scared');
    }
  }

  traffic(v, dt) {
    const ai = v.ai;
    // obstacle check ahead
    const [fx, fz] = v.forward();
    let want = ai.cruise;
    const player = G.player;
    const checkObs = (x, z, rad) => {
      const dx = x - v.pos.x, dz = z - v.pos.z, ahead = dx * fx + dz * fz;
      const lat = Math.abs(-dx * fz + dz * fx);
      if (ahead > 0 && ahead < 14 && lat < rad) want = Math.min(want, Math.max(0, (ahead - 4) * 1.2));
    };
    const pp = player.vehicle ? player.vehicle.pos : player.pos;
    checkObs(pp.x, pp.z, 1.8);
    for (const o of this.list) if (o !== v && (o.ai || o.driver)) checkObs(o.pos.x, o.pos.z, 1.6);
    for (const n of G.npcs.list) if (n.present && Math.abs(n.pos.x - v.pos.x) < 15 && Math.abs(n.pos.z - v.pos.z) < 15) checkObs(n.pos.x, n.pos.z, 1.4);
    if (want < 1 && ai.cruise > 0) { ai.waitT = (ai.waitT || 0) + dt; if (ai.waitT > 1.5) { ai.waitT = -4; G.audio.horn(v.spec.car ? 'car' : 'bike'); } }
    v.speed = damp(v.speed, want, want < v.speed ? 3 : 1.2, dt);
    ai.s += v.speed * dt * ai.dir;
    if (ai.s > this.roadMax || ai.s < this.roadMin) {
      // turn around off-screen-ish at the closed ends
      ai.dir *= -1;
      ai.s = clamp(ai.s, this.roadMin, this.roadMax);
    }
    const p = roadAt(ai.s);
    const tx = p.tx * ai.dir, tz = p.tz * ai.dir;
    // left-hand traffic: lane on the left of the travel direction
    const lx = tz, lz = -tx;
    const x = p.x + lx * ai.lane, z = p.z + lz * ai.lane;
    v.pos.x = damp(v.pos.x, x, 6, dt); v.pos.z = damp(v.pos.z, z, 6, dt);
    v.heading = dampAngle(v.heading, Math.atan2(tx, tz), 5, dt);
    v.pos.y = G.terrain.h(v.pos.x, v.pos.z) + 0.05;
    v.steerAng = 0;
    if (G.npcs && v.speed > 3) G.npcs.hitAt(v.pos.x + fx * v.spec.len, v.pos.z + fz * v.spec.len, v.spec.r, fx * v.speed, fz * v.speed, v.speed, false);
    // hitting the player on foot
    if (!player.vehicle && v.speed > 4) {
      const d = Math.hypot(player.pos.x - (v.pos.x + fx * v.spec.len), player.pos.z - (v.pos.z + fz * v.spec.len));
      if (d < v.spec.r + 0.35 && player.pos.y < 1) {
        player.damage(v.speed * 2.2, 'ถูกรถชน');
        player.vel.x += fx * v.speed * 0.8; player.vel.z += fz * v.speed * 0.8; player.vel.y = 3;
        player.onGround = false;
        v.speed = 0;
      }
    }
  }

  sync(v, dt) {
    const S = v.spec;
    if (S.lean) {
      const target = v.driver || v.ai ? clamp(-v.steerAng * v.speed * 0.12, -0.55, 0.55) : 0.12;
      v.lean = damp(v.lean, target, 6, dt || 1);
    } else v.lean = 0;
    v.group.position.copy(v.pos);
    v.group.rotation.set(0, v.heading, 0, 'YXZ');
    v.group.rotation.z = v.lean;
    v.wheelRot += v.speed * (dt || 0) / S.wheelR;
    const still = !v.driver && !v.ai && Math.abs(v.speed) < 0.05;
    if (v.full && v.full.visible !== still) {
      v.full.visible = still; v.body.visible = !still;
      for (const w of v.wheels) w.visible = !still;
    }
    if (still) return;
    v.wheels.forEach((w, i) => {
      w.rotation.x = v.wheelRot;
      if (!v.spec.car && i === 0) w.rotation.y = v.steerAng * 0.6;
      if (v.spec.car && w.position.z > 0) w.rotation.y = v.steerAng;
    });
    const rider = v.crew && v.crew.mesh.visible ? v.crew : v.riderModel;
    if (rider) { rider.setFar(G.camera.position.distanceToSquared(v.pos) > 170); rider.update(dt || 0, 0); }
    // player model rides along
    if (v.driver === G.player) {
      const m = G.player.model.mesh;
      const s = v.seatWorld();
      m.position.set(s.x, s.y - S.seatY + rideY(S, G.player.model.H), s.z);
      m.rotation.set(0, v.heading, 0, 'YXZ');
      m.rotation.z = v.lean;
      m.visible = !v.spec.car || G.player.mode === 'tp';
    }
  }
}
