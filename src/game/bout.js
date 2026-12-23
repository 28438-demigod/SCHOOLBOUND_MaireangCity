// A boxing match with a pupil who said yes (talk.js), in ครูปอ's ring in อาคารการงาน.
// They walk there; once the player comes too, both put gloves on, ครูปอ stands by as the
// referee and pupils gather round. Down for the count, or ahead when the time is up, wins.
// Nothing that happens in the ring is an offence, and nobody carries a weapon there.
import { G } from '../core/game.js';
import { clamp, dampAngle, el } from '../core/util.js';
import { PUPILS } from '../entities/npc.js';
import { saveGame } from './state.js';

const pick = (a) => a[Math.floor(Math.random() * a.length)];
const COME = 300, TIME = 90; // seconds to get there; seconds in the ring
const RED = '#c8202a', BLUE = '#1f4fc4';
const CHEER = ['เอาเลย ๆ!', 'ซ้าย! ขวา! เตะ!', 'หลบสิหู!', 'โห! หมัดเมื่อกี้!', 'สู้ ๆ!', 'การ์ดสูงไว้!', 'เข้าไป ๆ!', 'หรอยจังหู คู่นี้!'];

export class Bout {
  constructor(root) {
    this.n = null; this.phase = null; this.on = false; this.crowd = []; this.t = 0;
    this.bar = el('div', 'bout hidden', '<div class="side me"><b></b><i><u></u></i></div><div class="time"></div><div class="side foe"><b></b><i><u></u></i></div>');
    root.appendChild(this.bar);
    const r = G.world.rooms.get('boxing').ring;
    this.ring = r;
    G.interact.add({ x: r.x, y: r.y, z: r.z, r: 5.5, dy: 2, any: true, priority: 6, label: 'ขึ้นสังเวียน', when: () => this.phase === 'going' && !G.conduct.stars && this.inRoom(), run: () => this.begin() });
  }
  has(n) { return this.on && n === this.n; }
  inRoom() { const r = G.activities.roomAt(G.player.pos); return !!r && r.id === 'boxing'; }
  // a point of the ring: a to the right, b away from the door, in metres from the middle
  at(a, b) { const r = this.ring; return [r.x + r.ax * a + r.bx * b, r.y, r.z + r.az * a + r.bz * b]; }

  // ---- asking
  refusal(n) {
    const m = G.clock.minute, c = n.def;
    if (this.phase) return this.n === n ? 'ไปรอที่ห้องชกมวยเลย เดี๋ยวเจอกัน!' : 'เธอนัดคนอื่นไว้แล้วนิ ชกให้จบก่อน';
    if (G.missions.active) return 'เธอมีธุระอยู่ไม่ใช่หรือ ทำให้เสร็จก่อนค่อยมา';
    if (m > 970 || m < 430 || G.clock.weekend) return 'ห้องชกมวยปิดแล้วนิ ไว้วันหลังนะ';
    if (G.time - (n.noAt ?? -999) < 75) return pick(['บอกแล้วไงว่าไม่!', 'ถามอีกก็ไม่ชก', 'ไม่เอา ๆ พอเลย']);
    const yes = c.temper ? 1 : c.knife ? 0.25 : c.squad ? 0.85 : c.look.female ? 0.3 : 0.65;
    if (Math.random() < yes) return null;
    n.noAt = G.time;
    return pick(['ไม่เอาหู เจ็บตัวเปล่า ๆ', 'วันนี้ไม่ไหว เมื่อวานเพิ่งซ้อมมา', 'แม่ให้มาเรียน ไม่ได้ให้มาชก', 'ไม่ชกหรอก เดี๋ยวแว่น... เอ้ย เดี๋ยวการบ้านไม่เสร็จ', 'ไปชวนคนอื่นเถอะ เราสายดูอย่างเดียว']);
  }
  accept(n) {
    this.n = n; this.phase = 'going'; this.t = COME;
    const r = G.world.rooms.get('boxing'), nav = G.world.nav, q = nav.nodes[r.nodes.center], [x, , z] = this.at(3.1, -1.7);
    n.meet = { x, y: q.y, z, node: r.nodes.center, h: Math.PI, bout: true, until: Infinity };
    G.hud.waypoint = { x: q.x, y: q.y, z: q.z }; G.hud.routeT = 0;
    G.hud.notify(`🥊 นัดชกกับ <b>${n.name}</b> ที่ <b>ห้องชกมวย ครูปอ</b> ปักหมุดให้แล้ว`, 'money', 4);
  }
  // it is off: nobody came, trouble with the teachers, the day has moved on
  cancel(text = '') {
    if (!this.phase) return;
    const n = this.n, was = this.on;
    if (was) { this.phase = 'over'; this.restore(); return; }
    this.phase = null; this.n = null; this.bar.classList.add('hidden');
    n.meet = null; n.goalKey = '';
    if (text) G.hud.notify(`💬 <b>${n.name}</b>: ${text}`, 'bad', 3.5);
  }

  // ---- into the ring
  begin() {
    const p = G.player, n = this.n;
    this.phase = 'set';
    p.control = false;
    G.hud.fade(true);
    setTimeout(() => {
      if (this.phase !== 'set') return;
      const r = this.ring, d1 = G.npcs.get('d1');
      this.on = true; this.hp = 100; this.foe = 100; this.t = TIME; this.count = 3.6; this.down = null; this.cheerT = 1;
      this.power = (n.def.power && !n.def.knife ? n.def.power : 1) * (n.def.squad ? 1.1 : 1);
      this.tough = n.def.temper ? 1.15 : n.def.look.female || n.def.look.build < 0.95 ? 0.85 : 1; // how much it takes
      this.hadHealth = p.health;
      G.hud.waypoint = null;
      // the player in the red corner, the other in the blue one, face to face
      const [ax, ay, az] = this.at(-1.25, -0.9), [bx, by, bz] = this.at(1.25, 0.9), h = Math.atan2(bx - ax, bz - az);
      if (p.crouching) p.crouching = false;
      p.spawn(ax, ay, az, h); p.pitch = -0.06; p.stamina = 100;
      p.gloves = RED; p.setLook(p.look);
      this.take(n, bx, by, bz, h + Math.PI, 'box');
      n.model.wear({ ...n.def.look, cap: null, glove: BLUE });
      n.model.arm = null;
      if (d1 && !d1.out && !['chase', 'fall'].includes(d1.state) && d1 !== G.npcs.follower) { const [x, y, z] = this.at(0.2, 1.7); this.take(d1, x, y, z, Math.atan2(r.x - x, r.z - z)); }
      this.gather();
      this.bar.querySelector('.me b').textContent = G.state.name; this.bar.querySelector('.foe b').textContent = n.name;
      this.bar.classList.remove('hidden');
      this.phase = 'count';
      G.hud.fade(false);
      const ref = this.crowd.find((c) => c.n === d1);
      if (ref) { d1.say('ชกกันแบบมีน้ำใจนักกีฬานะ พร้อม!', 3.4); G.hud.subtitle('ครูปอ', 'ชกกันแบบมีน้ำใจนักกีฬานะ พร้อม!', 3.2); }
    }, 480);
  }
  // somebody is lent to the match, and goes back to their day afterwards
  take(n, x, y, z, h, state = 'idle') {
    n.releaseSeat(); n.setPose(null); n.path = null; n.meet = null; n.after = null; n.speech = null;
    const q = G.npcs.queue.indexOf(n); if (q >= 0) G.npcs.queue.splice(q, 1);
    for (const k of ['fall', 'guard', 'wave', 'point']) n.model.set(k, false);
    n.appear(x, y, z, h);
    n.scripted = true; n.state = state; n.targetHeading = h; n.stunT = 0; n.atkCd = 1.2; n.hitPending = 0; n.gestureT = 1e9;
    if (state !== 'box') this.crowd.push({ n });
    return n;
  }
  gather() {
    const room = G.world.rooms.get('boxing'), r = this.ring, N = G.npcs;
    const inside = (n) => { const q = G.activities.roomAt(n.pos); return q && q.id === 'boxing'; };
    const free = N.list.filter((n) => PUPILS.includes(n.type) && n.present && !n.out && !n.scripted && !n.meet && n !== this.n && !['fall', 'brawl', 'flee', 'chase'].includes(n.state) && !['seller', 'barber', 'barberpal'].includes(n.type));
    free.sort((a, b) => inside(b) - inside(a) || a.pos.distanceToSquared(r) - b.pos.distanceToSquared(r));
    const face = (x, z) => Math.atan2(r.x - x, r.z - z);
    // on the bench, then standing along the front and beside the ring
    const places = room.seats.map((s) => ({ x: s.x, y: s.y, z: s.z, h: s.h, seat: s }));
    for (const [a, b] of [[-1.5, -2.85], [-0.6, -2.8], [0.35, -2.9], [1.25, -2.8], [2.75, 0.4], [2.8, 1.3], [2.75, 2.2], [0.9, 2.75], [-0.4, 2.8], [-1.4, 2.75]]) { const [x, , z] = this.at(a, b); places.push({ x, y: room.center[1], z, h: face(x, z) }); }
    free.slice(0, places.length).forEach((n, i) => {
      const q = places[i];
      this.take(n, q.x, q.y, q.z, q.h);
      if (q.seat && !q.seat.taken) { q.seat.taken = n; n.seat = q.seat; n.pos.set(q.x, q.y, q.z); n.setPose('sit'); n.state = 'sit'; }
    });
    free.slice(places.length).filter(inside).forEach((n) => { const nd = G.world.nav.nodes[room.nodes.corr]; n.releaseSeat(); n.appear(nd.x + Math.random() - 0.5, nd.y, nd.z + Math.random() - 0.5); n.state = 'idle'; n.path = null; n.goalKey = ''; }); // (no room for more)
  }

  // ---- blows
  hit(kind, fx, fz) {
    const n = this.n;
    if (this.phase !== 'fight') return false;
    const blocked = n.guardUp > 0 && Math.random() < 0.75, w = (kind === 'kick' ? 5.4 : 3.6) * (0.85 + Math.random() * 0.3) / this.tough * (blocked ? 0.25 : 1);
    this.foe = Math.max(0, this.foe - w);
    G.audio.noise(0.07, { vol: blocked ? 0.18 : 0.34, freq: blocked ? 700 : 340, q: 0.8 }); G.audio.tone(95, 0.09, { vol: blocked ? 0.1 : 0.25, slide: -40 });
    if (!blocked) {
      n.model.hitT = 0.3; n.model.hitSide = Math.random() < 0.5 ? 1 : -1;
      if (!(n.firm > 0)) { // rocked, but not by every blow: they get their own in between, or cover up
        n.stunT = kind === 'kick' ? 0.45 : 0.26; n.firm = 1.1 + Math.random() * 0.5;
        if (n.hitPending > 0 && Math.random() < 0.5) { n.hitPending = 0; n.model.punch = null; }
        if (Math.random() < 0.35) n.guardUp = n.stunT + 0.6;
      }
      n.pos.x += fx * 0.14; n.pos.z += fz * 0.14;
      if (Math.random() < 0.35) this.shout();
    }
    if (this.foe <= 0) this.finish(true, fx, fz);
    return true;
  }
  hurt(w) {
    if (this.phase !== 'fight') return;
    const p = G.player;
    this.hp = Math.max(0, this.hp - w * (p.crouching ? 0.45 : 1));
    p.shake = Math.min(1, p.shake + w / 26);
    G.audio.hit(); G.hud.flashDamage();
    if (Math.random() < 0.35) this.shout();
    if (this.hp <= 0) this.finish(false);
  }
  shout() { const c = this.crowd.filter((q) => q.n.def.id !== 'd1' && !q.n.speech); if (c.length) { const n = pick(c).n; n.say(pick(CHEER), 1.8); if (n.state !== 'sit') { n.model.set('cheer', true); setTimeout(() => n.model.set('cheer', false), 1500); } } }

  // the other boxer: in and out, a jab or a combination, the guard up now and then
  step(n, dt) {
    const p = G.player, m = n.model, dx = p.pos.x - n.pos.x, dz = p.pos.z - n.pos.z, d = Math.hypot(dx, dz) || 1, ux = dx / d, uz = dz / d;
    m.set('guard', this.phase === 'fight' || this.phase === 'count');
    if (this.phase === 'end') return 0;
    if (this.phase !== 'fight') { n.heading = dampAngle(n.heading, Math.atan2(dx, dz), 8, dt); return 0; }
    n.heading = dampAngle(n.heading, Math.atan2(dx, dz), 12, dt);
    n.guardUp = Math.max(0, (n.guardUp || 0) - dt); n.firm = (n.firm || 0) - dt;
    if (n.stunT > 0) { n.stunT -= dt; this.keep(n.pos); return 0; }
    n.atkCd -= dt;
    n.moveT = (n.moveT || 0) - dt;
    if (n.moveT <= 0) { n.moveT = 0.7 + Math.random() * 0.9; n.sideStep = pick([-1, 0, 1]); n.back = Math.random() < 0.3; if (Math.random() < 0.4) n.guardUp = 0.8; }
    const want = n.hitPending > 0 || n.atkCd < 0.25 ? 0.95 : n.back ? 1.9 : 1.35, go = clamp((d - want) * 3, -1.5, 2.4), sd = (n.sideStep || 0) * 0.8;
    n.pos.x += (ux * go - uz * sd) * dt; n.pos.z += (uz * go + ux * sd) * dt;
    this.keep(n.pos);
    if (n.atkCd <= 0 && d < 1.3 && !(n.hitPending > 0)) {
      const kick = Math.random() < 0.18, combo = !kick && Math.random() < 0.4;
      n.side = -(n.side || 1);
      m.punch = kick ? { kind: 'kick', side: 1, t: 0, dur: 0.62 } : { kind: 'punch', side: n.side, t: 0, dur: 0.44 };
      n.hitPending = kick ? 0.26 : 0.17; n.blow = kick ? 9 : 5.5;
      n.atkCd = combo ? 0.42 : 0.95 + Math.random() * 0.9;
      G.audio.noise(0.08, { vol: 0.07, freq: 1700, q: 0.6 });
    }
    if (n.hitPending > 0) {
      n.hitPending -= dt;
      if (n.hitPending <= 0 && d < 1.38) this.hurt(n.blow * this.power * (0.85 + Math.random() * 0.4));
    }
    return Math.abs(go) + Math.abs(sd) > 0.4 ? 1.2 : 0;
  }
  // inside the ropes
  keep(pos) {
    const r = this.ring, a = (pos.x - r.x) * r.ax + (pos.z - r.z) * r.az, b = (pos.x - r.x) * r.bx + (pos.z - r.z) * r.bz, m = r.half - 0.5, A = clamp(a, -m, m), B = clamp(b, -m, m);
    if (A !== a || B !== b) { pos.x = r.x + r.ax * A + r.bx * B; pos.z = r.z + r.az * A + r.bz * B; }
    pos.y = r.y;
  }

  finish(won, fx = 0, fz = 0) {
    if (this.phase !== 'fight') return;
    const p = G.player, n = this.n, ko = this.foe <= 0 || this.hp <= 0, st = G.state.stats;
    this.phase = 'end'; this.won = won; this.endT = ko ? 6.2 : 4.4; this.ten = ko ? 0 : null;
    n.hitPending = 0; n.model.punch = null; n.model.set('guard', false);
    if (ko && won) { n.model.set('fall', true); n.heading = Math.atan2(-fx, -fz); G.audio.thud(); }
    if (ko && !won) { p.control = false; p.model.set('fall', true); p.down = true; G.audio.thud(); }
    st.bouts = (st.bouts || 0) + 1;
    if (won) st.boutsWon = (st.boutsWon || 0) + 1;
    this.ko = ko;
    for (const { n: c } of this.crowd) if (c.state !== 'sit') { c.model.set('cheer', true); }
    if (!ko) this.verdict();
  }
  verdict() {
    const n = this.n, won = this.won;
    for (let i = 0; i < 2; i++) this.gong(i * 0.28);
    if (won) { G.audio.success(); G.state.money += 40; G.state.conduct = Math.min(100, G.state.conduct + 1); G.hud.banner(this.ko ? 'ชนะน็อก! 🥊' : 'ชนะคะแนน! 🥊', `ชนะ ${n.name} · ครูปอให้ค่าขนม ฿40`, { time: 3.6 }); }
    else { G.audio.fail(); G.hud.banner(this.ko ? 'แพ้น็อก' : 'แพ้คะแนน', `${n.name} ชนะ ไว้แก้มือใหม่นะ`, { fail: true, time: 3.6 }); }
    G.hud.subtitle(n.name, won ? pick(['ยอมแล้ว ๆ หมัดหนักจัง', 'เก่งนิ คราวหน้าขอแก้มือ', 'โอ๊ย ไปซ้อมมาจากไหน']) : pick(['สนุกดีนิ ไว้ชกกันใหม่', 'การ์ดตกนะเรา ไปซ้อมมาใหม่', 'เจ็บม้าย? ไปกินน้ำกัน']), 3.4);
  }
  gong(delay = 0) { for (const [f, v] of [[620, 0.2], [1240, 0.1], [1870, 0.06]]) G.audio.tone(f, 0.7, { vol: v, type: 'sine', delay }); }

  // ---- back to an ordinary day
  restore() {
    const p = G.player, n = this.n;
    this.on = false;
    p.gloves = null; p.setLook(p.look); p.down = false; p.model.clearModes(); p.control = true;
    const r = this.ring, [x, , z] = this.at(2.95, -1.6);
    p.spawn(x, G.world.rooms.get('boxing').center[1], z, Math.atan2(r.x - x, r.z - z)); p.stamina = 100;
    n.model.set('fall', false); n.model.set('guard', false); n.model.wear(n.def.look); n.model.arm = n.def.look.arm || null;
    const [bx, , bz] = this.at(3.0, 0.2);
    n.appear(bx, G.world.rooms.get('boxing').center[1], bz); n.noAt = G.time;
    for (const c of [n, ...this.crowd.map((q) => q.n)]) { c.scripted = false; c.model.set('cheer', false); c.gestureT = 3; c.goalKey = ''; if (c.state !== 'sit') c.state = 'idle'; }
    this.crowd = []; this.n = null; this.phase = null;
    this.bar.classList.add('hidden');
    saveGame(G.state);
  }

  update(dt) {
    if (!this.phase) return;
    const p = G.player, n = this.n;
    if (this.phase === 'going') {
      this.t -= dt;
      if (n.out || !n.present || ['brawl', 'flee'].includes(n.state)) { this.cancel(n.out ? '' : 'ไม่ชกแล้ว!'); return; }
      if (G.missions.active) this.cancel('เห็นยุ่งอยู่ ไว้วันหลังก็ได้');
      else if (this.t <= 0) this.cancel('รอตั้งนานไม่มา ถือว่าชนะนะ!');
      return;
    }
    if (!this.on) return;
    this.keep(p.pos);
    if (this.phase === 'count') {
      const c = Math.ceil(this.count - 0.6);
      this.count -= dt;
      const now = Math.ceil(this.count - 0.6);
      if (now !== c && now >= 0) { if (now > 0) { G.audio.countdown(false); G.hud.banner(String(now), '', { time: 0.8 }); } else { this.gong(); this.gong(0.25); G.hud.banner('ชก!', G.touch ? 'ปุ่มต่อย: หมัด หมัด เตะ · ย่อ = หลบให้เบาลง' : 'คลิกซ้าย: หมัด หมัด เตะ · C = ย่อหลบให้เบาลง', { time: 1.6 }); this.phase = 'fight'; p.control = true; } }
      p.vel.set(0, 0, 0);
    } else if (this.phase === 'fight') {
      this.t -= dt; this.cheerT -= dt;
      if (this.cheerT <= 0) { this.cheerT = 1.6 + Math.random() * 1.8; this.shout(); }
      if (this.t <= 0) this.finish(this.foe <= this.hp);
    } else if (this.phase === 'end') {
      this.endT -= dt;
      if (this.ten != null) { // the count over whoever is lying there
        const k = Math.floor(this.ten); this.ten += dt * 1.15;
        if (Math.floor(this.ten) !== k && k < 3) { G.audio.countdown(false); G.hud.banner(String(k + 1), '', { time: 0.7 }); }
        if (this.ten > 3.6) { this.ten = null; this.verdict(); }
      }
      if (this.endT <= 0.45 && !this.fading) { this.fading = true; G.hud.fade(true); setTimeout(() => { this.fading = false; if (this.phase === 'end') this.restore(); G.hud.fade(false); }, 480); }
    }
    this.bar.querySelector('.me u').style.width = this.hp + '%'; this.bar.querySelector('.foe u').style.width = this.foe + '%';
    this.bar.querySelector('.time').textContent = Math.max(0, Math.ceil(this.t));
  }
}
