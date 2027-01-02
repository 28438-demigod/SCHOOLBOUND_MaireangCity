// Life out at the player's own house and the market (user): ลุงอูด with the songthaew takes the player there and
// back; behind the house there is a pond to fish in, nine beds to plant durian, rambutan and mangosteen on, four
// pens for hens, and beside the house a grill. Bait, seeds, fertilizer, hens and their feed come from the market,
// and what the place yields is sold there. Things grow by the real clock, whether anybody is playing or not.
import * as THREE from 'three';
import { G } from '../core/game.js';
import { fmtMoney, clamp } from '../core/util.js';
import { litMat, rim } from '../world/builder.js';
import { saveGame } from './state.js';

// what it costs, how long until it bears (seconds), how many fruits, what one of them brings; its colours
export const TREES = [
  { id: 'durian', name: 'ทุเรียน', seed: 150, sec: 720, n: 4, pays: 30, fruit: '#8f9a3a', r: 0.2, leaf: '#2f6b34', tall: 1.15 },
  { id: 'mangosteen', name: 'มังคุด', seed: 90, sec: 480, n: 6, pays: 12, fruit: '#4a1f3c', r: 0.11, leaf: '#2b5b2f', tall: 0.9 },
  { id: 'rambutan', name: 'เงาะ', seed: 60, sec: 300, n: 6, pays: 8, fruit: '#d23a2c', r: 0.1, leaf: '#4a8a3c', tall: 1 }
];
export const FISH = [
  { id: 'nil', name: 'ปลานิล', pays: 18, heal: 30, odds: 0.45 }, { id: 'duk', name: 'ปลาดุก', pays: 25, heal: 38, odds: 0.3 },
  { id: 'chon', name: 'ปลาช่อน', pays: 40, heal: 50, odds: 0.18 }, { id: 'buk', name: 'ปลาสวายยักษ์', pays: 90, heal: 80, odds: 0.07 }
];
const BAIT = { price: 10, n: 5 }, FERT = 25, HEN = 120, FEED = 15, EGG = 6, FULL = 3; // (hens in a pen)
const LAYS = 120, FED = 600, NEST = 30; // seconds for an egg, for how long a pen is fed, how many eggs lie there at most
const FEATHERS = ['#b5622d', '#f1ece0', '#3a2a22'], YELLOW = '#ffd21f'; // (user: yellow is what can be fetched; a yellow line round what is hungry or ripe)
const pickOf = (a) => a[Math.floor(Math.random() * a.length)];
const clockOf = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const now = () => Math.floor(Date.now() / 1000);

const ROUND = { x0: -600, x1: 466, z0: -330, z1: 700 }; // (on foot, round the school)
export class Farm {
  constructor(scene) {
    this.scene = scene; this.trees = []; this.pens = []; this.fishing = null; this.riding = false; this.t = 0; this.cook = null;
    this.stop = G.world.spots.stops[0];
    G.interact.provider((x, y, z) => this.offers(x, z));
  }
  // what the player has of all this (older saves have none of it)
  get acre() {
    const s = G.state.farm ||= {};
    for (const k of ['bait', 'fert', 'feed', 'hens', 'eggs']) s[k] ||= 0;
    s.seeds ||= {}; s.fish ||= {}; s.fruit ||= {}; s.beds ||= {}; s.pens ||= {};
    return s;
  }
  // out at the house: nobody else is there, online either, for everybody has one of their own
  here(p, m = 6) { const h = G.world.spots.home, q = h.plot, x = p.x - h.x, z = p.z - h.z; return x > q.x0 - m && x < q.x1 + m && z > q.z0 - m && z < q.z1 + m; }

  // ------------------------------------------------- ลุงอูด and the truck --
  get uncle() { return G.npcs.get('ood'); }
  rides(n) {
    const list = G.world.spots.stops.filter((s) => s !== this.stop).map((s) => [s.label, () => this.ride(n, s)]);
    return list;
  }
  ride(n, to) {
    const p = G.player, T = G.talk;
    if (G.conduct.stars > 0) { T.they('ไปก่อโหรมาลูก เขาตามอยู่ ลุงไม่เอาด้วยนะ หนีให้พ้นก่อนค่อยมา', 3.4); T.then(3, () => T.drop()); return; }
    if (G.missions.active) { T.they('ทำงานที่รับไว้ให้เสร็จก่อนลูก ลุงรอได้', 3); T.then(2.6, () => T.drop()); return; }
    if (this.riding || p.seat || p.vehicle) return;
    T.drop(); this.riding = true; p.control = false; p.vel.set(0, 0, 0);
    const line = pickOf(to.id === 'home' ? ['ขึ้นเลยลูก เดี๋ยวลุงไปส่งถึงหน้าบ้าน', 'กลับบ้านน่ะหรือ ขึ้นมา ๆ'] : to.id === 'market' ? ['ไปตลาดทานพอ จับราวแน่น ๆ นะ', 'ตลาดยังไม่วาย ไปทันอยู่'] : ['ไปโรงเรียน นั่งดี ๆ นะลูก', 'ขึ้นมา เดี๋ยวเข้าเรียนสาย']);
    n.talkT = 2.5; n.say(line, 2.5); G.hud.subtitle(n.name, line, 2.5);
    setTimeout(() => { G.hud.fade(true); G.audio.stretch(); }, 900);
    setTimeout(() => {
      this.go(to);
      const [x, y, z, h] = to.off; p.spawn(x, y, z, h);
      p.control = true; this.riding = false;
      G.ui.doSave(); G.hud.fade(false);
      G.hud.banner(to.name, to.id === 'home' ? 'มีบ่อปลา แปลงปลูกต้นไม้ และคอกไก่' : to.id === 'market' ? 'ซื้อเหยื่อ เมล็ด ปุ๋ย ไก่ไข่ และขายของที่ได้จากบ้าน' : 'ลุงอูดจอดรออยู่ตรงนี้', { time: 3.5 });
    }, 2100);
  }
  go(to) { this.stop = to; const n = this.uncle; if (n && !n.out) G.npcs.goNow(n); }
  // ลุงอูด is wherever the player is nearest to, once neither place can be seen
  follow() {
    const p = G.player.pos, far = (s) => Math.hypot(s.x - p.x, s.z - p.z); let b = this.stop;
    for (const s of G.world.spots.stops) if (far(s) < far(b) - 20) b = s;
    if (b !== this.stop && far(this.stop) > 60) this.go(b);
  }

  // ------------------------------------------------------ what can be done --
  offers(x, z) {
    if (!this.here(G.player.pos, 0) || G.player.seat || this.cook) return null;
    const H = G.world.spots.home, s = this.acre, out = [], add = (at, r, label, run) => out.push({ x: at[0], y: at[1], z: at[2], r, dy: 1.2, any: true, priority: 1, label, run });
    const f = this.fishing;
    if (f) return [{ x, y: G.player.pos.y, z, r: 9, any: true, priority: 9, label: f.bite > 0 ? 'ดึงเบ็ด!' : 'เก็บเบ็ด', run: () => this.pull() }];
    add(H.fish, 1.5, s.bait ? `ตกปลา (เหยื่อ ${s.bait})` : 'ตกปลา (ไม่มีเหยื่อ)', () => this.cast());
    add(H.grill, 1.5, 'ย่างของกิน', () => this.grill());
    H.plots.forEach((at, i) => { if (Math.abs(at[0] - x) < 2.4 && Math.abs(at[2] - z) < 2.4) add(at, 2.3, this.bedLabel(i), () => this.bed(i)); });
    H.pens.forEach((q, i) => { if (Math.abs(q.at[0] - x) < 2.6 && Math.abs(q.at[2] - z) < 2.6) add(q.at, 1.9, this.penLabel(i), () => this.pen(i)); });
    return out;
  }

  // ---- the pond
  cast() {
    const s = this.acre, p = G.player, H = G.world.spots.home;
    if (!s.bait) { G.audio.fail(); G.hud.notify('🎣 ไม่มี<b>เหยื่อตกปลา</b> <small>ซื้อได้ที่ตลาดทานพอ ให้ลุงอูดไปส่ง</small>', '', 4); return; }
    s.bait--; const [fx, fy, fz] = H.float;
    p.heading = p.yaw = Math.atan2(fx - p.pos.x, fz - p.pos.z); p.vel.set(0, 0, 0); p.model.set('point', true);
    if (!this.rod) this.makeRod();
    this.rod.visible = this.bob.visible = true;
    this.fishing = { t: 0, wait: 3 + Math.random() * 6, bite: 0, x: p.pos.x, z: p.pos.z, fx: fx + (Math.random() - 0.5) * 3, fy, fz: fz + (Math.random() - 0.5) * 2, tried: 0 };
    G.audio.splash(); G.hud.notify('🎣 เหวี่ยงเบ็ดแล้ว รอปลากินเหยื่อ <small>ทุ่นจมเมื่อไหร่ รีบกด<b>ดึงเบ็ด</b></small>', '', 3.5);
  }
  pull() {
    const f = this.fishing; if (!f) return;
    if (f.bite > 0) {
      let u = Math.random(), k = FISH[0]; for (const q of FISH) { if (u < q.odds) { k = q; break; } u -= q.odds; }
      const s = this.acre; s.fish[k.id] = (s.fish[k.id] || 0) + 1;
      G.audio.splash(); G.audio.pickup(); G.hud.notify(`🐟 ได้<b>${k.name}</b>! <small>ย่างกินที่เตา หรือขายที่ตลาด (${fmtMoney(k.pays)})</small>`, 'good', 3.5); G.emit('caught', k.id);
    } else G.hud.notify('เก็บเบ็ดแล้ว');
    this.reel();
  }
  reel() { this.fishing = null; if (this.rod) this.rod.visible = this.bob.visible = false; G.player.model.set('point', false); }
  makeRod() {
    const r = this.rod = new THREE.Group(), stick = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.02, 2.6, 6), litMat({ color: 0x8a5a2b }));
    stick.position.set(0, 0.55, 1.05); stick.rotation.x = 1.05; r.add(stick);
    this.line = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.012, 1), litMat({ color: 0xf2f2ee }));
    const b = this.bob = new THREE.Group(); const lo = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), litMat({ color: 0xffffff })), hi = new THREE.Mesh(new THREE.SphereGeometry(0.062, 10, 8), litMat({ color: 0xe02a20 })); hi.position.y = 0.045; b.add(lo, hi);
    this.scene.add(r, b); r.add(this.line);
  }
  fish(dt) {
    const f = this.fishing, p = G.player; if (!f) return;
    if (!p.control || p.down || p.vehicle || Math.hypot(p.pos.x - f.x, p.pos.z - f.z) > 0.8) { if (!G.ui.modal) { this.reel(); return; } }
    f.t += dt;
    if (f.bite > 0) { f.bite -= dt; if (f.bite <= 0) { f.bite = 0; f.tried++; if (f.tried > 1) { G.audio.fail(); G.hud.notify('ปลากินเหยื่อหมดแล้ว หนีไปได้ <small>ดึงให้ไวกว่านี้</small>'); this.reel(); return; } f.wait = f.t + 2 + Math.random() * 4; } }
    else if (f.t > f.wait) { f.bite = 1.6; f.wait = 1e9; G.audio.splash(); G.hud.subtitle('', '❗ ปลากินเบ็ด ดึงเลย!', 1.5); }
    const dip = f.bite > 0 ? -0.1 + Math.sin(f.t * 22) * 0.03 : Math.sin(f.t * 2.2) * 0.015, r = this.rod;
    this.bob.position.set(f.fx, f.fy + dip, f.fz);
    const H = p.model.H || 1.65; r.position.set(p.pos.x, p.pos.y + H * 0.72, p.pos.z); r.rotation.y = p.heading;
    // the line, from the tip of the rod to the float
    const tip = [0, 1.2, 2.2], c = Math.cos(p.heading), s = Math.sin(p.heading), dx = this.bob.position.x - r.position.x, dz = this.bob.position.z - r.position.z, to = [dx * c - dz * s, this.bob.position.y - r.position.y, dx * s + dz * c];
    const a = to[0] - tip[0], b = to[1] - tip[1], d = to[2] - tip[2], L = Math.hypot(a, b, d) || 1;
    this.line.position.set(tip[0] + a / 2, tip[1] + b / 2, tip[2] + d / 2); this.line.scale.z = L; this.line.rotation.order = 'YXZ'; this.line.rotation.set(-Math.asin(b / L), Math.atan2(a, d), 0);
  }

  // ---- the beds: a seed, fertilizer once for every crop (half the time), and what hangs there is picked
  ripe(b) { return now() >= b.due; }
  bedLabel(i) {
    const b = this.acre.beds['b' + i]; if (!b) return 'ปลูกต้นไม้';
    const k = TREES.find((t) => t.id === b.k);
    return this.ripe(b) ? `เก็บ${k.name}` : !b.fed && this.acre.fert ? `ใส่ปุ๋ย${k.name} (มี ${this.acre.fert})` : `ดูต้น${k.name}`;
  }
  bed(i) {
    const s = this.acre, b = s.beds['b' + i];
    if (!b) { this.plant(i); return; }
    const k = TREES.find((t) => t.id === b.k), left = b.due - now();
    if (left <= 0) {
      s.fruit[k.id] = (s.fruit[k.id] || 0) + k.n; b.at = now(); b.due = b.at + k.sec; b.fed = false; b.crops = (b.crops || 0) + 1;
      G.audio.pickup(); G.audio.rustle(); G.hud.notify(`🧺 เก็บ<b>${k.name}</b>ได้ ${k.n} ลูก <small>ขายแม่ค้ารับซื้อผลไม้ที่ตลาดทานพอ ลูกละ ${fmtMoney(k.pays)}</small>`, 'good', 3.5);
    } else if (!b.fed && s.fert) {
      s.fert--; b.fed = true; const q = Math.ceil(left / 2); b.at -= left - q; b.due = now() + q; // (as far on as if it had grown that long)
      G.audio.rustle(); G.hud.notify(`🌱 ใส่ปุ๋ยแล้ว โตเร็วขึ้นเท่าตัว <small>อีก ${clockOf(q)} นาทีออกผล</small>`, 'good');
    } else G.hud.notify(`🌳 ต้น${k.name} อีก <b>${clockOf(left)}</b> นาทีออกผล${b.fed ? ' <small>(ใส่ปุ๋ยแล้ว)</small>' : ' <small>ใส่ปุ๋ยแล้วเร็วขึ้นเท่าตัว</small>'}`);
    this.show(i);
  }
  plant(i) {
    const s = this.acre, own = TREES.filter((t) => s.seeds[t.id] > 0);
    if (!own.length) { G.audio.fail(); G.hud.notify('🌱 ไม่มี<b>เมล็ด</b> <small>ตลาดทานพอมีเมล็ดทุเรียน เงาะ มังคุด</small>', '', 4); return; }
    G.ui.menu({ goods: true, title: 'ปลูกต้นไม้', sub: 'ออกผลได้เรื่อย ๆ หลังเก็บแล้ว', items: own.map((t) => ({ label: `${t.name} (มี ${s.seeds[t.id]} เมล็ด)`, desc: `ออกผลทุก ${t.sec / 60} นาที ครั้งละ ${t.n} ลูก · ใส่ปุ๋ยแล้วเร็วขึ้นเท่าตัว`, onSelect: () => {
      if (!(s.seeds[t.id] > 0) || s.beds['b' + i]) return;
      s.seeds[t.id]--; s.beds['b' + i] = { k: t.id, at: now(), due: now() + t.sec, fed: false, crops: 0 };
      G.audio.rustle(); G.hud.notify(`🌱 ปลูก<b>${t.name}</b>แล้ว <small>อีก ${t.sec / 60} นาทีออกผล</small>`, 'good'); this.show(i); saveGame(G.state);
    } })) });
  }
  // what stands on a bed: its size by how long it has grown, and the fruit once there is any
  stage(b) { if (!b) return ''; const k = TREES.find((t) => t.id === b.k); return b.k + ':' + (this.ripe(b) ? 9 : b.crops ? 5 : Math.floor(clamp((now() - b.at) / Math.max(1, b.due - b.at), 0, 0.99) * 5)); }
  show(i) {
    const at = G.world.spots.home.plots[i], b = this.acre.beds['b' + i], key = this.stage(b), old = this.trees[i];
    if (old && old.key === key) return;
    if (old && old.g) this.scene.remove(old.g);
    this.trees[i] = { key, g: null }; if (!b) return;
    const k = TREES.find((t) => t.id === b.k), n = +key.split(':')[1], grown = b.crops || n === 9, s = grown ? 1 : 0.16 + n * 0.17, g = new THREE.Group(), H = 2.3 * k.tall * s, leaf = litMat({ color: k.leaf }, { roughness: 0.85 }), bark = litMat({ color: 0x6b4c33 }), yield_ = new THREE.Group();
    const put = (geo, m, x, y, z, on = g) => { const q = new THREE.Mesh(geo, m); q.position.set(x, y, z); q.castShadow = true; on.add(q); return q; };
    put(new THREE.CylinderGeometry(0.05 * s + 0.01, 0.1 * s + 0.015, H, 7), bark, 0, H / 2, 0);
    for (const [x, y, z, r] of k.id === 'durian' ? [[0, 0.72, 0, 0.95], [0, 1.02, 0, 0.72], [0, 1.28, 0, 0.42]] : [[0, 0.95, 0, 0.92], [0.45, 0.8, 0.2, 0.6], [-0.4, 0.85, -0.25, 0.62], [0.05, 1.2, 0.05, 0.6]]) { const q = put(new THREE.SphereGeometry(r * s, 10, 8), leaf, x * s, y * H, z * s); q.scale.y = 0.72; }
    if (n === 9) for (let j = 0; j < k.n; j++) { const a = j / k.n * Math.PI * 2 + 0.4, r = k.id === 'durian' ? 0.56 : 0.95, y = k.id === 'durian' ? 0.5 + (j % 2) * 0.1 : 0.72 + (j % 3) * 0.13; put(new THREE.SphereGeometry(k.r, 9, 7), litMat({ color: k.fruit }, { roughness: 0.7 }), Math.cos(a) * r, y * H, Math.sin(a) * r, yield_).scale.y = k.id === 'durian' ? 1.25 : 1; }
    if (n === 9) { g.add(yield_); rim(yield_, true, 0.025); }
    g.position.set(at[0], at[1] + 0.08, at[2]); g.rotation.y = i * 1.3; this.scene.add(g); this.trees[i].g = g;
  }

  // ---- the pens. Hens that have been fed lay, seen or not.
  penOf(i) {
    const s = this.acre, q = s.pens['p' + i] ||= { n: 0, fed: 0, at: now(), eggs: 0 }, t = now(), to = Math.min(t, q.fed);
    if (to > q.at) q.eggs = Math.min(NEST, q.eggs + q.n * (to - q.at) / LAYS);
    q.at = t; return q;
  }
  penLabel(i) {
    const q = this.penOf(i), s = this.acre, e = Math.floor(q.eggs);
    if (e) return `เก็บไข่ ${e} ฟอง`; if (q.n && q.fed < now() && s.feed) return `ให้อาหารไก่ (มี ${s.feed})`; if (s.hens && q.n < FULL) return `ปล่อยไก่เข้าคอก (มี ${s.hens})`;
    return `ดูคอก ${i + 1}`;
  }
  pen(i) {
    const q = this.penOf(i), s = this.acre, e = Math.floor(q.eggs);
    if (e) { q.eggs -= e; s.eggs += e; G.audio.pickup(); G.hud.notify(`🥚 เก็บไข่ได้ <b>${e}</b> ฟอง <small>ปิ้งกิน หรือขายฟองละ ${fmtMoney(EGG)}</small>`, 'good'); } else if (q.n && q.fed < now() && s.feed) { s.feed--; q.fed = now() + FED; G.audio.rustle(); G.hud.notify(`🌾 ให้อาหารแล้ว ไก่ออกไข่ได้อีก ${FED / 60} นาที`, 'good'); } else if (s.hens && q.n < FULL) { s.hens--; q.n++; G.audio.rustle(); G.hud.notify(`🐔 ปล่อยแม่ไก่เข้าคอก ${i + 1} แล้ว (${q.n}/${FULL})`, 'good'); } else G.hud.notify(!q.n ? '🐔 คอกนี้ว่าง <small>ซื้อไก่ไข่ที่ตลาดทานพอ</small>' : q.fed > now() ? `🐔 ไก่ ${q.n} ตัว กำลังออกไข่ <small>อาหารอยู่ได้อีก ${clockOf(q.fed - now())} นาที</small>` : `🐔 ไก่ ${q.n} ตัว หิวแล้ว <small>ซื้ออาหารไก่ที่ตลาดทานพอ</small>`);
  }
  makeHen(k) {
    const g = new THREE.Group(), c = litMat({ color: FEATHERS[k % 3] }), red = litMat({ color: 0xd8291f }), yel = litMat({ color: 0xe8a51c }), put = (geo, m, x, y, z, on = g) => { const q = new THREE.Mesh(geo, m); q.position.set(x, y, z); q.castShadow = true; on.add(q); return q; };
    const body = put(new THREE.SphereGeometry(0.15, 10, 8), c, 0, 0.24, 0); body.scale.set(0.85, 0.9, 1.25);
    put(new THREE.BoxGeometry(0.05, 0.17, 0.13), c, 0, 0.36, -0.19).rotation.x = 0.5;
    const head = new THREE.Group(); head.position.set(0, 0.4, 0.15); g.add(head); put(new THREE.SphereGeometry(0.066, 8, 7), c, 0, 0, 0, head); put(new THREE.CylinderGeometry(0.045, 0.075, 0.14, 7), c, 0, -0.08, -0.015, head);
    put(new THREE.BoxGeometry(0.016, 0.05, 0.08), red, 0, 0.075, 0, head); put(new THREE.BoxGeometry(0.02, 0.045, 0.02), red, 0, -0.055, 0.06, head); put(new THREE.BoxGeometry(0.025, 0.022, 0.05), yel, 0, 0, 0.08, head);
    for (const s of [-1, 1]) put(new THREE.BoxGeometry(0.016, 0.13, 0.016), yel, s * 0.055, 0.065, 0);
    const sign = new THREE.Group(), gold = new THREE.MeshBasicMaterial({ color: YELLOW }); put(new THREE.BoxGeometry(0.07, 0.2, 0.07), gold, 0, 0.17, 0, sign); put(new THREE.BoxGeometry(0.07, 0.07, 0.07), gold, 0, 0, 0, sign); sign.visible = false; this.scene.add(sign); // (an exclamation mark over a hungry one)
    this.scene.add(g); return { g, head, sign, plain: c, gold: litMat({ color: YELLOW }), coat: [body, ...g.children.slice(1, 2), ...head.children.slice(0, 2)], laid: false, x: 0, z: 0, tx: 0, tz: 0, t: Math.random() * 3, h: 0, peck: 0 };
  }
  hens(dt) {
    G.world.spots.home.pens.forEach((P, i) => {
      const q = this.acre.pens['p' + i], n = q ? q.n : 0, l = this.pens['p' + i] ||= { hens: [], eggs: [] };
      while (l.hens.length < n) { const h = this.makeHen(i + l.hens.length); h.x = h.tx = (Math.random() - 0.5) * P.hx; h.z = h.tz = (Math.random() - 0.5) * P.hz; l.hens.push(h); }
      const eggs = !!q && Math.floor(this.penOf(i).eggs) > 0, hungry = !!q && q.fed < now();
      for (const h of l.hens) {
        if (h.laid !== eggs) { h.laid = eggs; for (const m of h.coat) m.material = eggs ? h.gold : h.plain; }
        rim(h.g, hungry, 0.014); h.sign.visible = hungry;
        h.t -= dt; const dx = h.tx - h.x, dz = h.tz - h.z, d = Math.hypot(dx, dz);
        if (d > 0.05) { const k = Math.min(d, 0.55 * dt) / d; h.x += dx * k; h.z += dz * k; h.h = Math.atan2(dx, dz); h.peck = 0; } else if (h.t <= 0) { h.t = 2 + Math.random() * 4; if (Math.random() < 0.5) h.peck = 1.6; else { h.tx = (Math.random() * 2 - 1) * P.hx * 0.85; h.tz = (Math.random() * 2 - 1) * P.hz * 0.8; } }
        h.peck = Math.max(0, h.peck - dt);
        const dip = h.peck > 0 ? Math.max(0, Math.sin(h.peck * 9)) : 0; h.head.position.set(0, 0.4 - dip * 0.26, 0.15 + dip * 0.1); h.head.rotation.x = dip * 0.9;
        h.g.position.set(P.mid[0] + h.x, P.mid[1] + 0.03 + (d > 0.05 ? Math.abs(Math.sin(G.time * 11)) * 0.015 : 0), P.mid[2] + h.z); h.g.rotation.y = h.h;
        h.sign.position.set(h.g.position.x, P.mid[1] + 0.68 + Math.sin(G.time * 4 + i) * 0.035, h.g.position.z); h.sign.rotation.y = h.h;
      }
      const e = q ? Math.min(5, Math.floor(this.penOf(i).eggs)) : 0;
      while (l.eggs.length < e) { const j = l.eggs.length, m = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 7), litMat({ color: 0xe9c9a2 })); m.scale.y = 1.25; m.position.set(P.nest[0] - 0.3 + j * 0.14, P.nest[1] + 0.25, P.nest[2] + (j % 2) * 0.12); this.scene.add(m); l.eggs.push(m); }
      l.eggs.forEach((m, j) => { m.visible = j < e; });
    });
  }

  // ---- the grill: what was caught or laid, to eat on the spot
  grill() {
    const s = this.acre, a = G.activities, raw = [...FISH.filter((k) => s.fish[k.id] > 0).map((k) => ({ label: `${k.name}ย่าง (มี ${s.fish[k.id]})`, heal: k.heal, name: k.name + 'ย่าง', take: () => { s.fish[k.id]--; } })), ...(s.eggs > 0 ? [{ label: `ไข่ปิ้ง (มี ${s.eggs})`, heal: 12, name: 'ไข่ปิ้ง', take: () => { s.eggs--; } }] : [])];
    if (!raw.length) { G.audio.fail(); G.hud.notify('🔥 ยังไม่มีอะไรให้ย่าง <small>ตกปลาที่บ่อข้างบ้าน หรือเก็บไข่ในคอกก่อน</small>', '', 4); return; }
    G.ui.menu({ goods: true, title: 'เตาย่าง', sub: `เลือด ${Math.round(G.player.health)}/100`, items: raw.map((q) => ({ label: q.label, desc: `❤️ เลือด +${q.heal}`, onSelect: () => {
      q.take(); const p = G.player; p.control = false; p.vel.set(0, 0, 0); p.model.set('point', true); G.audio.rustle(); G.hud.notify('🔥 กำลังย่าง...', '', 2.5);
      this.cook = { t: 2.8, run: () => { p.model.set('point', false); if (!p.down && !G.conduct.busy) p.control = true; a.hand({ name: q.name, heal: q.heal }); G.audio.pickup(); G.hud.notify(`ได้ <b>${q.name}</b> ร้อน ๆ แล้ว`, 'good'); } };
    } })) });
  }

  // ------------------------------------------------------ the market --
  shop(n) {
    const s = this.acre, kind = n.def.market, again = () => setTimeout(() => { if (!G.ui.modal && G.player.control && n.pos.distanceTo(G.player.pos) < 5) this.shop(n); }, 0), items = [];
    const buy = (label, price, desc, run) => items.push({ label, price, desc, disabled: G.state.money < price, onSelect: () => { if (G.state.money < price) return; G.state.money -= price; G.audio.cash(); run(); G.emit('bought', label, n.name); again(); } });
    const sell = (name, have, pays, run) => { if (have > 0) items.push({ label: `ขาย${name} ${have} ${name.startsWith('ไข่') ? 'ฟอง' : name.startsWith('ปลา') ? 'ตัว' : 'ลูก'}`, desc: `ได้เงิน ${fmtMoney(have * pays)} (${name.startsWith('ไข่') ? 'ฟอง' : name.startsWith('ปลา') ? 'ตัว' : 'ลูก'}ละ ${fmtMoney(pays)})`, onSelect: () => { run(); G.state.money += have * pays; G.audio.cash(); G.hud.notify(`ขาย${name}แล้ว <b>+${fmtMoney(have * pays)}</b>`, 'money'); again(); } }); };
    if (kind === 'bait') {
      for (const k of FISH) sell(k.name, s.fish[k.id] || 0, k.pays, () => { s.fish[k.id] = 0; });
      buy(`เหยื่อตกปลา ${BAIT.n} ตัว`, BAIT.price, `ใช้ตกปลาที่บ่อข้างบ้าน · มีอยู่ ${s.bait}`, () => { s.bait += BAIT.n; });
      buy(`เหยื่อตกปลา ${BAIT.n * 5} ตัว`, BAIT.price * 4, `ซื้อเยอะถูกกว่า · มีอยู่ ${s.bait}`, () => { s.bait += BAIT.n * 5; });
    } else if (kind === 'seed') {
      for (const t of TREES) buy(`เมล็ด${t.name}`, t.seed, `ออกผลทุก ${t.sec / 60} นาที ครั้งละ ${t.n} ลูก ขายได้ลูกละ ${fmtMoney(t.pays)} · มีอยู่ ${s.seeds[t.id] || 0}`, () => { s.seeds[t.id] = (s.seeds[t.id] || 0) + 1; });
      buy('ปุ๋ย 1 ถุง', FERT, `ใส่แล้วออกผลเร็วขึ้นเท่าตัว (ครั้งต่อครั้ง) · มีอยู่ ${s.fert}`, () => { s.fert++; });
    } else if (kind === 'fruit') { // (user: somebody who buys the fruit, at a modest price)
      for (const t of TREES) sell(t.name, s.fruit[t.id] || 0, t.pays, () => { s.fruit[t.id] = 0; });
      if (!items.length) items.push({ label: 'ยังไม่มีผลไม้มาขาย', desc: `รับซื้อ ${TREES.map((t) => `${t.name}ลูกละ ${fmtMoney(t.pays)}`).join(' · ')}`, onSelect: () => {} });
    } else {
      sell('ไข่ไก่', s.eggs, EGG, () => { s.eggs = 0; });
      buy('แม่ไก่ไข่ 1 ตัว', HEN, `คอกละไม่เกิน ${FULL} ตัว มี 4 คอก · ยังไม่ได้ปล่อย ${s.hens}`, () => { s.hens++; });
      buy('อาหารไก่ 1 ถุง', FEED, `ให้ได้ 1 คอก อยู่ได้ ${FED / 60} นาที · มีอยู่ ${s.feed}`, () => { s.feed++; });
    }
    G.ui.menu({ goods: true, title: n.name, sub: `เงินของคุณ ${fmtMoney(G.state.money)}`, items });
  }

  update(dt) {
    this.t -= dt;
    if (this.cook && (this.cook.t -= dt) <= 0) { const c = this.cook; this.cook = null; c.run(); }
    this.fish(dt);
    // at the shut road: who goes on from there (user: nobody drives to the house)
    { const W = G.terrain.way, q = W.at(G.player.pos.x, G.player.pos.z), d = q ? W.gate - q.s : 99; if (d > 0 && d < 9 && G.time - (this.toldT ?? -99) > 12) { this.toldT = G.time; G.hud.notify('🚧 ทางไปบ้านเข้าได้เฉพาะ<b>รถสองแถวลุงอูด</b> <small>คุยกับลุงที่ตลาดทานพอหรือหน้าโรงเรียน ไปส่งฟรี</small>', '', 5); } }
    const near = this.here(G.player.pos, 30);
    if (this.t <= 0) { this.t = 0.5; if (!this.riding) this.follow(); if (near) for (let i = 0; i < G.world.spots.home.plots.length; i++) this.show(i); }
    if (near) this.hens(dt);
    // (nobody gets over the fence, whatever they try)
    const H = G.world.spots.home, p = G.player.pos;
    if (near && this.in) { p.x = clamp(p.x, H.x + H.plot.x0 + 0.5, H.x + H.plot.x1 - 0.5); p.z = clamp(p.z, H.z + H.plot.z0 + 0.5, H.z + H.plot.z1 - 0.5); }
    this.in = this.here(G.player.pos, -0.3) || (near && this.in);
    if (!G.player.vehicle) { const q = G.terrain.way.keep(p.x, p.z, ROUND); if (q) { p.x = q.x; p.z = q.z; } } // (nor off the edge of the land)
  }
}
