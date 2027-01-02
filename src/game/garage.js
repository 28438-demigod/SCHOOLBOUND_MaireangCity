// The player's own vehicles (user): bought in the app "รถ" on the telephone, and called up there to wherever the player is. อิฐ การช่าง
// at แปลงเกษตร changes them (user): colour, engine, wheels, height, stickers, pipe. What is owned, and how it looks, is in the save: state.cars.
import { G } from '../core/game.js';
import { clamp, fmtMoney } from '../core/util.js';
import { pic } from '../ui/icons.js';
import { Vehicle, SPECS, COATS, INKS } from '../entities/vehicle.js';
import { settle } from '../entities/chassis.js';
import { makeRing, pulse } from './rings.js';
import { room } from './fleet.js';
import { saveGame } from './state.js';

// what is for sale, and the colour it comes in
export const CARS = [['wave125', 3000, 5], ['yaris', 10000, 6], ['fourdoor', 20000, 2], ['harley', 50000, 1], ['civicx', 40000, 0], ['fortuner', 40000, 0], ['porsche', 100000, 7]];
// [what, its name, [[choice, baht] …]]; the first choice is as it was sold (and putting that back costs nothing), but for the paints
const STOCK = 'แบบเดิม';
const PARTS = [
  ['c', 'สีรถ', COATS.map((q) => [q[1], 500])],
  ['e', 'แต่งเครื่อง', [[STOCK, 0], ['ขั้น 1 · เร็วขึ้น 5%', 2000], ['ขั้น 2 · เร็วขึ้น 10%', 5000], ['ขั้น 3 · เร็วขึ้น 15%', 9000]]],
  ['r', 'แม็ก', [[STOCK, 0], ['ดำห้าก้าน', 1200], ['ทองลายซี่', 2500], ['เงินสิบก้าน', 1800], ['ขาวหกก้าน', 1500], ['แดงแปดก้าน', 2000]]],
  ['l', 'โหลดต่ำ', [[STOCK, 0], ['เตี้ยนิด ๆ', 800], ['เตี้ยติดดิน', 1500]]],
  ['d', 'ลายรถ', [['ไม่มีลาย', 0], ['คาดคู่', 700], ['คาดข้าง', 700], ['ตาหมากรุก', 700], ['เปลวไฟ', 900], ['กรงเล็บ', 900]]],
  ['dc', 'สีของลาย', INKS.map((q) => [q[1], 200])],
  ['p', 'ท่อ', [[STOCK, 0], ['ท่อสปอร์ต', 900], ['ไทเทเนียมปลายรุ้ง', 1800], ['ท่อซิ่ง', 1400]]]
];
// how it looks as one number, for the other players (online.js): less than 2^24
const MIX = PARTS.map((q) => [q[0], q[2].length]);
export const encode = (t) => MIX.reduce((n, [k, m]) => n * m + (t[k] || 0), 0);
export function decode(n) { const t = {}; for (let i = MIX.length - 1; i >= 0; i--) { const [k, m] = MIX[i]; t[k] = n % m; n = Math.floor(n / m); } return t; }
// (whatever a save or another device says: only what there is)
const tidy = (t) => { const o = {}; for (const [k, m] of MIX) { const v = t ? Math.floor(t[k] || 0) : 0; o[k] = v >= 0 && v < m ? v : 0; } return o; };
const el = (tag, cls = '', html = '') => { const e = document.createElement(tag); if (cls) e.className = cls; e.innerHTML = html; return e; };
const pick = (a) => a[Math.floor(Math.random() * a.length)];

export class Garage {
  constructor(scene) {
    const q = this.at = G.world.spots.farm.tune; this.n = G.npcs.get('it');
    this.ring = makeRing(scene, q.x, G.terrain.h(q.x, q.z), q.z, q.r, true);
    this.v = null; this.st = G.state; this.told = null; this.cur = null; this.busy = false;
    const repairs = G.interact.riding; G.interact.riding = () => this.offer() || repairs();
  }
  owned(kind) { return !!(G.state.cars && G.state.cars[kind]); }
  // the one that is out just now
  get out() { return this.v && G.vehicles.list.indexOf(this.v) >= 0 ? this.v : null; }

  // ---- buying, and having it come
  buy(kind) {
    const c = CARS.find((q) => q[0] === kind), s = G.state; if (!c || this.owned(kind) || s.money < c[1]) return false;
    s.money -= c[1]; s.cars = { ...(s.cars || {}), [kind]: tidy({ c: c[2] }) }; saveGame(s); G.audio.cash(); return true;
  }
  away() { // off the map
    const v = this.out; this.v = null; if (!v) return;
    if (v.driver === G.player) G.vehicles.exit(G.player, true);
    G.audio.engineStop(v.id); G.vehicles.wrecks.mend(v); G.vehicles.remove(v);
  }
  // why it cannot come just now
  cannot() {
    const p = G.player;
    if (p.vehicle || p.mount) return 'ลงจากรถก่อน แล้วค่อยเรียกรถ';
    if (p.roll || p.climb || p.down || !p.control || (p.seat && p.seat.cab) || G.conduct.busy || (G.bout && G.bout.on) || this.busy) return 'ตอนนี้ยังเรียกรถไม่ได้';
    if (G.farm.here(p.pos)) return 'รถเข้ามาถึงบ้านไม่ได้ ต้องเรียกในเมือง';
    return null;
  }
  // open ground beside the player that is long enough for it: [x, z, heading]
  place(kind) {
    const S = SPECS[kind], p = G.player, P = G.physics, y = p.pos.y, yaw = p.heading, half = S.half + 0.25;
    const good = (x, z, h, first) => {
      const fx = Math.sin(h), fz = Math.cos(h); if (G.vehicles.beyond(x, z)) return false;
      for (const k of [0, 1, -1, 0.5, -0.5]) {
        const X = x + fx * k * (S.nose - 0.3), Z = z + fz * k * (S.nose - 0.3), g = P.groundAt(X, Z, y + 0.9);
        if (Math.abs(g - y) > 1.1 || !P.free(X, g + 0.15, Z, half, 1.5) || P.ceilingAt(X, Z, g + 1.2) < g + 12) return false;
      }
      for (const v of G.vehicles.list) if (Math.hypot(v.pos.x - x, v.pos.z - z) < v.spec.nose * 0.75 + S.nose * 0.75 + 0.5 && Math.abs(v.pos.y - y) < 3) return false;
      if (first) for (const n of G.npcs.list) if (n.present && Math.abs(n.pos.x - x) < 4 && Math.abs(n.pos.z - z) < 4) { const a = (n.pos.x - x) * fz - (n.pos.z - z) * fx, b = (n.pos.x - x) * fx + (n.pos.z - z) * fz; if (Math.abs(a) < S.half + 0.4 && Math.abs(b) < S.nose + 0.5) return false; } // (nobody stands there)
      return P.lineOfSight(p.pos.x, y + 1.4, p.pos.z, x, y + 1.4, z); // (not behind a wall)
    };
    for (const first of [true, false]) for (const d of [S.half + 1.3, 3.5, 5, 7, 9.5, 12.5]) for (const a of [-1.57, 1.57, -0.8, 0.8, 0, -2.3, 2.3, 3.14]) {
      const x = p.pos.x + Math.sin(yaw + a) * d, z = p.pos.z + Math.cos(yaw + a) * d;
      for (const t of [0, 1.57, 0.8, -0.8]) { const h = yaw + t, near = Math.abs((p.pos.x - x) * Math.cos(h) - (p.pos.z - z) * Math.sin(h)) < S.half + 0.45 && Math.abs((p.pos.x - x) * Math.sin(h) + (p.pos.z - z) * Math.cos(h)) < S.nose + 0.45; if (!near && good(x, z, h, first)) return [x, z, h]; }
    }
    return null;
  }
  call(kind) {
    const why = this.cannot(); if (why) { G.audio.fail(); G.hud.notify(why, 'bad', 3); return false; }
    const old = this.out, was = old ? [old.pos.x, old.pos.z] : null; if (old) { old.pos.x += 5000; } // (its own place counts as free)
    const at = this.place(kind); if (old) old.pos.x = was[0];
    if (!at) { G.audio.fail(); G.hud.notify('ตรงนี้ไม่มีที่ให้รถจอด ออกไปที่โล่งก่อน', 'bad', 3); return false; }
    this.away();
    const v = this.v = new Vehicle(kind, '#ffffff', at[0], at[1], at[2], { tune: tidy(G.state.cars[kind]), owner: 'me', y: G.physics.groundAt(at[0], at[1], G.player.pos.y + 0.9) });
    G.vehicles.add(v); G.audio.horn(v.spec.car ? 'car' : 'bike'); G.audio.door(); G.hud.notify(`🚗 <b>${v.name}</b> มาจอดข้าง ๆ แล้ว`, 'good', 3);
    return true;
  }

  // ---- the app (menus.js). ui: { body, setItems(list), close }
  page(ui) {
    const { body } = ui, s = G.state;
    body.innerHTML = `<div class="ig-head"><b>รถ</b><small>เงินของคุณ ${fmtMoney(s.money)}</small></div>`;
    const l = el('div', 'plist');
    const rows = CARS.map(([kind, price]) => {
      const S = SPECS[kind], has = this.owned(kind), e = el('div', 'pitem ig-row car-row'), seats = room({ kind, spec: S });
      const show = (right, sure = false) => {
        const t = has ? tidy(s.cars[kind]) : null, max = Math.round(S.max * 3.6 * (1 + 0.05 * (t ? t.e : 0)));
        e.innerHTML = `<span class="ig-av"><i style="background:${has ? '#2fae62' : '#5b6470'}">${pic(S.car ? 'car' : 'moto')}</i></span><span class="who"><b>${S.name}</b><small>${max} กม./ชม.<br>${seats ? `ซ้อนได้ ${seats} คน` : 'ซ้อนไม่ได้'}</small></span><span class="price">${right}</span>`; e.classList.toggle('sure', sure);
      };
      const calm = () => show(has ? 'เรียกรถ' : fmtMoney(price)); calm();
      e.onclick = () => {
        if (has) { if (this.call(kind)) ui.close(); return; }
        if (s.money < price) { G.audio.fail(); show('เงินไม่พอ'); setTimeout(calm, 1600); return; }
        if (!e.classList.contains('sure')) { G.audio.click(); show('กดอีกครั้งเพื่อซื้อ', true); setTimeout(() => { if (e.classList.contains('sure')) calm(); }, 4000); return; }
        if (this.buy(kind)) { G.hud.notify(`🚗 ซื้อ <b>${S.name}</b> แล้ว กด <b>เรียกรถ</b> ได้เลย`, 'money', 4); const top = body.scrollTop; this.page(ui); body.scrollTop = top; }
      };
      l.appendChild(e); return e;
    });
    body.appendChild(l); ui.setItems(rows);
  }

  // ---- อิฐ
  get open() { const n = this.n, p = n.def.post; return n.present && !n.out && ['idle', 'walk', 'pause'].includes(n.state) && n.goalKey === 'stay:post' && !n.scripted && Math.hypot(n.pos.x - p[0], n.pos.z - p[1]) < 7; }
  say(t) { this.n.say(t, 3); G.hud.subtitle(this.n.name, t, 3); }
  offer() {
    const v = G.player.vehicle;
    if (!v || this.busy || Math.hypot(v.pos.x - this.at.x, v.pos.z - this.at.z) > this.at.r + 0.3 || !this.open) { this.told = null; return null; }
    if (G.player.mount || v.tum || v.tip || v.broken || Math.abs(v.speed) > 3 || G.conduct.stars > 3) return null;
    if (v !== this.out) { if (this.told !== v) { this.told = v; this.say(pick(['คันนี้ไม่ใช่รถตัวเองนิ อิฐแต่งให้เฉพาะเจ้าของรถ', 'ซื้อรถในแอปก่อน แล้วค่อยขับมาให้อิฐแต่ง'])); } return null; }
    if (this.told !== v) { this.told = v; this.say(pick(['มาแล้ว! คันนี้จะแต่งไหร ว่ามาเลย', 'จอดในวงเลย เดี๋ยวอิฐจัดให้เท่ ๆ', 'สี แม็ก ท่อ โหลดเตี้ย อิฐทำได้หมด'])); }
    if (!this.cur || this.cur.v !== v) this.cur = { v, label: 'แต่งรถ', icon: 'spanner', run: () => this.start(v) };
    return this.cur;
  }
  start(v) {
    const P = G.player, rings = G.missions.rings; this.busy = true; v.speed = 0; v.hold = true;
    this.turn = v.heading + 0.75; this.done = rings.pose([0, 0, 0], [0, 0, 0]); this.look(v); if (P.vehicle === v) P.model.mesh.visible = false;
    this.shop(v);
  }
  // from all sides: the rest of the screen is there to drag
  look(v) { const S = v.spec, d = S.nose * 1.2 + 1.9, y = v.pos.y, a = this.turn; Object.assign(G.cutCam, { pos: [v.pos.x + Math.sin(a) * d, y + 1.35 + S.nose * 0.16, v.pos.z + Math.cos(a) * d], look: [v.pos.x, y + S.top * 0.42, v.pos.z] }); }
  pad(v) {
    const pad = el('div', 'trypad', '<span>↔ ลากเพื่อหมุนดู</span>'); let x = null;
    pad.addEventListener('pointerdown', (e) => { x = e.clientX; pad.setPointerCapture(e.pointerId); });
    pad.addEventListener('pointermove', (e) => { if (x != null && G.cutCam) { this.turn -= (e.clientX - x) * 0.01; x = e.clientX; this.look(v); } });
    for (const k of ['pointerup', 'pointercancel']) pad.addEventListener(k, () => { x = null; });
    G.ui.layer.prepend(pad);
  }
  shop(v, at = 0) {
    let next = -1; const t = v.has;
    G.ui.menu({
      title: 'อิฐ การช่าง', sub: `${v.name} · เงินของคุณ ${fmtMoney(G.state.money)}`, ok: 'เลือก', name: 'tunes', start: at,
      items: PARTS.map(([k, label, l], i) => ({ label, right: l[t[k]][0].split(' · ')[0], onSelect: () => { next = i; } })),
      onClose: () => { if (next >= 0 && this.out === v && G.player.vehicle === v) this.part(v, next); else this.end(v); }
    });
    this.pad(v);
  }
  part(v, i) {
    const [k, label, l] = PARTS[i], st = G.state, old = { ...v.has }, now = old[k]; let kept = now, timer = 0;
    const voice = v.spec.voice, put = (n) => { const was = v.spec.voice; v.tune({ ...v.has, [k]: n, ...(k === 'dc' && !old.d ? { d: 2 } : {}) }); settle(v); G.vehicles.sync(v, 0); if (v.spec.voice !== was && v.driver === G.player) { G.audio.engineStop(v.id); G.audio.engineStart(v.id, v.spec.voice, true); } this.look(v); };
    if (k === 'dc' && !old.d) put(now); // (the colours are seen on a sticker)
    if (k === 'p' || k === 'd') { const side = k === 'p' ? 2.5 : 1.2; this.turn = v.heading + side * (k === 'p' ? -1 : 1); this.look(v); }
    G.ui.menu({
      title: label, sub: `เงินของคุณ ${fmtMoney(st.money)}`, ok: 'ใช้แบบนี้', name: 'tune', start: now,
      onFocus: (it) => { clearTimeout(timer); timer = setTimeout(() => { if (G.ui.modal === 'tune') put(it.id); }, 90); },
      items: l.map(([name, price], id) => ({ id, label: name, price: id === now ? null : price, right: id === now ? 'ใช้อยู่' : null, disabled: id !== now && st.money < price, onSelect: () => { kept = id; } })),
      onClose: () => {
        clearTimeout(timer);
        if (kept !== now) { st.money -= l[kept][1]; if (l[kept][1]) G.audio.cash(); v.tune({ ...old, [k]: kept }); } else v.tune(old);
        settle(v); G.vehicles.sync(v, 0);
        if (v.spec.voice !== voice && v.driver === G.player) { G.audio.engineStop(v.id); G.audio.engineStart(v.id, v.spec.voice, true); }
        if (kept !== now) { st.cars = { ...(st.cars || {}), [v.kind]: { ...v.has } }; G.audio.chip(v.pos, true, 1); G.audio.success(); saveGame(st); this.say(pick(['เสร็จแล้ว! เท่กว่าเดิมอีก', 'เรียบร้อย ไปอวดเพื่อนได้เลย', 'โหย คันนี้สวยจัด', 'งานละเอียด ดูดิ'])); }
        if (this.out === v && G.player.vehicle === v) this.shop(v, i); else this.end(v);
      }
    });
    this.pad(v);
  }
  end(v) { if (!this.busy) return; this.busy = false; v.hold = false; this.told = v; if (this.done) this.done(); this.done = null; }

  update(dt, blips) {
    if (this.st !== G.state) { this.away(); this.st = G.state; }
    const open = this.open; this.ring.visible = open && !this.busy;
    if (open) { pulse(this.ring); blips.push({ x: this.at.x, y: this.ring.position.y, z: this.at.z, color: '#ff9a2e', icon: 'spanner' }); }
    const v = this.out; if (v && G.player.vehicle !== v) blips.push({ x: v.pos.x, y: v.pos.y, z: v.pos.z, color: '#43d17a', icon: v.spec.car ? 'car' : 'moto' });
  }
}
