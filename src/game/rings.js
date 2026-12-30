// The red rings on the ground: step into one and something is offered. Flat, no
// beam (user). ไข่โอ้ต's is started by missions.js; here are the two that change how
// the player looks: clothes in the green building's toilet, hair at กอล์ฟ's table.
import * as THREE from 'three';
import { G } from '../core/game.js';
import { clamp, el, fmtMoney } from '../core/util.js';
import { HAIR_CHOICES, HAIR_GOLF, OUTFITS } from '../entities/humanoid.js';
import { saveGame } from './state.js';

const flat = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
const disc = (r0, r1, k = 1) => new THREE.RingGeometry(r0, r1, 48, k).rotateX(-Math.PI / 2);

// a red disc with a white edge and a red rim, `r` metres across the middle; `drape`: it follows a yard that slopes
export function makeRing(scene, x, y, z, r = 1.2, drape = false) {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(disc(0.001, r * 0.8, drape ? 6 : 1), flat(0xff1a1a, 0.55)), new THREE.Mesh(disc(r * 0.8, r * 0.92), flat(0xffffff, 1)), new THREE.Mesh(disc(r * 0.92, r), flat(0xff1a1a, 0.95)));
  g.children.forEach((m, i) => { m.position.y = 0.06 + i * 0.002; /* over the running track, 4.5 cm above its ground */ m.renderOrder = 5; });
  g.position.set(x, G.physics ? G.physics.groundAt(x, z, y + 0.6) : y, z);
  if (drape) for (const m of g.children) { const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, G.terrain.h(x + p.getX(i), z + p.getZ(i)) - g.position.y); }
  scene.add(g);
  return g;
}
export const pulse = (ring) => { ring.children[0].material.opacity = 0.5 + Math.sin(G.time * 3) * 0.16; };

// what can be bought, here or at the co-op: [id (or set), price, name]
export const OUTFIT_SHOP = [['scout', 350, 'ชุดลูกเสือ (ม.ต้น)'], ['house', 180, 'ชุดคณะสี (ครบ 4 สี)'], ['suit', 900, 'สูท'], ['casual', 500, 'ชุดไปรเวท']];
// these only at the wardrobe of the toilet
const STREET_SHOP = [['farm', 350, 'เสื้ออภิเชษฐ์ฟาร์ม'], ['optic', 290, 'เสื้อ KT Optic'], ['reggae', 590, 'เชกูวาร่า × บ็อบมาเล่']];

export class Rings {
  constructor(scene) {
    const W = G.world, wc = W.rooms.get('toiletM').center, b = W.spots.barber;
    this.items = [
      { id: 'wardrobe', pos: wc, r: 0.55, icon: 'shirt', color: '#ff4a4a', open: () => true, run: () => this.wardrobe() },
      { id: 'barber', pos: b.ring, r: 0.75, icon: 'scissors', color: '#ff4a4a', open: () => { const n = G.npcs.get('golf'); return n.present && n.state === 'sit' && n.goalKey === 'barber'; }, run: () => this.barber() }
    ];
    for (const it of this.items) { it.mesh = makeRing(scene, ...it.pos, it.r); it.pos = it.mesh.position.toArray(); }
  }

  // each asks once, and again after the player has stepped out
  update(blips) {
    const p = G.player;
    for (const it of this.items) {
      const open = it.open(), d = Math.hypot(p.pos.x - it.pos[0], p.pos.z - it.pos[2]), level = Math.abs(p.pos.y - it.pos[1]) < 1;
      it.mesh.visible = open && !this.trying; // (it would shine over their shoes)
      if (p.control && (d > it.r + 0.45 || !level)) it.asked = false; // (not while having their hair cut)
      if (!open) continue;
      pulse(it.mesh);
      blips.push({ x: it.pos[0], y: it.pos[1], z: it.pos[2], color: it.color, icon: it.icon });
      if (it.asked || d > it.r || !level || !p.control || p.vehicle || p.seat || p.down || p.roll || G.ui.modal || G.conduct.busy) continue; // (stars or not: clothes can be bought all the same, user)
      it.asked = true;
      it.run();
    }
  }

  // The player seen from outside while choosing; `done` puts everything back.
  // They stand in the middle of what the menu leaves free, and turn when dragged.
  pose(cam, look) {
    const p = G.player, hud = G.hud.root.classList;
    p.control = false; p.forceShowHead = true; p.seatLocked = true;
    this.turned = 0; this.trying = true;
    hud.add('trying');
    const shift = () => { const m = document.querySelector('.menu.side'), r = m && m.getBoundingClientRect(); return r ? -r.right / 2 : 0; };
    G.cutCam = { pos: cam, look, snap: true, shift };
    return () => { this.trying = false; G.cutCam = null; G.camera.clearViewOffset(); hud.remove('trying'); p.model.lookYaw = 0; p.forceShowHead = false; p.seatLocked = false; p.control = true; };
  }
  turn(by) {
    const p = G.player;
    if (p.seat) { this.turned = clamp(this.turned + by, -1.35, 1.35); p.model.lookYaw = this.turned; } // sitting: only the head
    else p.yaw = p.heading += by;
  }

  // Try each choice on as the selection moves; keep the one that is confirmed.
  // `field`: what changes in the look; [id, { label, price? }]
  tryOn({ title, sub, field, choices, ok, done, onChosen }) {
    const st = G.state, old = st.look[field];
    let kept = old, timer = 0;
    const wear = (id) => { if (G.player.look[field] !== id) { const seat = G.player.seat; G.player.setLook({ ...st.look, [field]: id }); if (field === 'hair') G.audio.scissors(); else G.audio.rustle(); if (seat) { G.player.model.set('sit', true); G.player.model.lookYaw = this.turned; } } };
    G.ui.menu({
      title, sub, ok, name: 'tryon', start: Math.max(0, choices.findIndex(([id]) => id === old)),
      onFocus: (it) => { clearTimeout(timer); timer = setTimeout(() => { if (G.ui.modal === 'tryon') wear(it.id); }, 90); },
      items: choices.map(([id, c]) => ({
        id, label: c.label, price: c.price ?? null, right: id === old ? 'ใช้อยู่' : null, desc: c.desc || '', disabled: c.price != null && st.money < c.price,
        onSelect: () => {
          if (c.price != null) { st.money -= c.price; st.outfitsOwned.push(c.owns || id); G.audio.cash(); }
          kept = id;
        }
      })),
      onClose: () => {
        clearTimeout(timer);
        st.look[field] = kept;
        wear(kept);
        done();
        if (kept !== old) { G.audio.success(); onChosen(choices.find(([id]) => id === kept)[1].label); saveGame(st); }
      }
    });
    // the rest of the screen: drag to turn round
    const pad = el('div', 'trypad', '<span>↔ ลากเพื่อหมุนดู</span>');
    let x = null;
    pad.addEventListener('pointerdown', (e) => { x = e.clientX; pad.setPointerCapture(e.pointerId); });
    pad.addEventListener('pointermove', (e) => { if (x != null) { this.turn((e.clientX - x) * 0.012); x = e.clientX; } });
    for (const k of ['pointerup', 'pointercancel']) pad.addEventListener(k, () => { x = null; });
    G.ui.layer.prepend(pad);
  }

  // `own`: the one in the player's house: only what is theirs already, nothing for sale (user)
  wardrobe(own = null) {
    const p = G.player, [x, y, z] = own ? own.pos : this.items[0].pos, door = G.world.nav.nodes[G.world.rooms.get('toiletM').nodes.corr];
    const h = own ? own.h : Math.atan2(door.x - x, door.z - z), ux = Math.sin(h), uz = Math.cos(h);
    p.spawn(x - ux * 0.25, y, z - uz * 0.25, h);
    const done = this.pose([x + ux * 1.15, y + 1.45, z + uz * 1.15], [x - ux * 0.25, y + 0.98, z - uz * 0.25]);
    if (!own) { p.stamina = 100; G.audio.splash(); }
    G.audio.zip();
    const shop = new Map([...OUTFIT_SHOP, ...STREET_SHOP]), setOf = (id) => OUTFITS[id].set || id, has = (id) => G.state.outfitsOwned.includes(setOf(id));
    this.tryOn({
      title: 'เปลี่ยนชุด', sub: own ? 'ตู้เสื้อผ้าในบ้าน · ซื้อชุดใหม่ที่ห้องน้ำอาคารเขียว' : `เงินของคุณ ${fmtMoney(G.state.money)}`, field: 'outfit', ok: 'ใส่ชุดนี้', done,
      choices: Object.keys(OUTFITS).filter((id) => !own || has(id)).map((id) => [id, has(id) ? { label: OUTFITS[id].label } : { label: '🔒 ' + OUTFITS[id].label, price: shop.get(setOf(id)), owns: setOf(id), desc: OUTFITS[id].set ? 'ซื้อครั้งเดียว ได้ครบทุกสี' : 'ซื้อครั้งเดียว ใส่ได้ตลอด' }]),
      onChosen: (label) => G.hud.notify('เปลี่ยนเป็น ' + label.replace('🔒 ', ''))
    });
  }

  // กอล์ฟ, a student, gets up from his lunch and cuts his friend's hair at the table (free of charge)
  barber() {
    const p = G.player, N = G.npcs, golf = N.get('golf'), b = G.world.spots.barber, seat = G.world.rooms.get('barber').seats[0], ring = this.items[1].pos;
    p.sitAt(seat);
    p.model.set('sit', true);
    N.goNow(golf);
    const back = this.pose([b.cam[0], seat.y + 1.42, b.cam[2]], [b.look[0], seat.y + 1.14, b.look[2]]);
    G.hud.subtitle('กอล์ฟ บาร์เบอร์', 'นั่งเลยเพื่อน วันนี้เอาทรงไหน?', 3);
    this.tryOn({
      title: 'กอล์ฟบาร์เบอร์', sub: 'ตัดฟรี · ⭐ มีที่กอล์ฟที่เดียว', field: 'hair', ok: 'ตัดทรงนี้',
      choices: [...Object.entries(HAIR_GOLF).map(([id, label]) => [id, { label: '⭐ ' + label }]), ...Object.entries(HAIR_CHOICES).map(([id, label]) => [id, { label }])],
      done: () => { p.stand(); back(); p.spawn(ring[0], ring[1], ring[2], seat.h + Math.PI); },
      onChosen: (label) => G.hud.subtitle('กอล์ฟ บาร์เบอร์', `ทรง${label.replace('⭐ ', '')} เรียบร้อย หล่อเฉย! อย่าบอกครูนะว่าใครตัด`, 3)
    });
  }
}
