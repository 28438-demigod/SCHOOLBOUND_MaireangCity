// หมอแปลก behind the shop of ลุงกับป้า (user). He never strikes and cannot be struck: whoever raises a hand
// against him is caught in a ring of orange sparks and comes apart, like the sawn-through assistant of a
// conjurer: every piece whole, a glowing disc at each cut, nothing worse. They wake up in one piece
// at the nurse's. The stone before him gives the player another name, another class of ม.ปลาย (rooms 1
// to 3), or both at once, for 50 baht.
import * as THREE from 'three';
import { G } from '../core/game.js';
import { clamp, cleanName, fmtMoney } from '../core/util.js';
import { UPPER_ROOMS, myClass } from './clock.js';
import { saveGame } from './state.js';

const PRICE = 50, SPARKS = 170, T = { fly: 0.75, hit: 1.05, split: 1.45, faint: 2.5 };
const pick = (a) => a[Math.floor(Math.random() * a.length)], ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
// which piece a bone belongs to, and where the pieces drift: to the right, up, forwards (as the player stands), and how they turn
const PIECE = { head: 0, spine: 1, root: 2, hips: 2, lapL: 2, lapR: 2, armL: 3, foreL: 4, fistL: 4, armR: 5, foreR: 6, fistR: 6, thighL: 7, shinL: 8, footL: 8, thighR: 9, shinR: 10, footR: 10 };
const DRIFT = [[0.05, 0.62, 0, 0.25], [0, 0.34, 0, 0.12], [0, 0.1, 0.02, -0.12], [0.3, 0.4, 0.04, -0.5], [0.52, 0.16, 0.12, 0.6], [-0.3, 0.42, 0.04, 0.5], [-0.54, 0.2, 0.12, -0.6], [0.2, 0.06, 0.05, -0.2], [0.34, 0.02, 0.14, 0.35], [-0.2, 0.05, -0.02, 0.22], [-0.36, 0.03, 0.1, -0.3]];
// the cuts: the bone at whose root it is, the two pieces, the radius (of the height), across which way: 1 level, 0 upright
const CUTS = [['head', 0, 1, 0.036, 1], ['spine', 1, 2, 0.083, 1], ['armL', 3, 1, 0.04, 0], ['foreL', 4, 3, 0.027, 1], ['armR', 5, 1, 0.04, 0], ['foreR', 6, 5, 0.027, 1], ['thighL', 7, 2, 0.052, 1], ['shinL', 8, 7, 0.034, 1], ['thighR', 9, 2, 0.052, 1], ['shinR', 10, 9, 0.034, 1]];

export class Sorcerer {
  constructor(scene) {
    this.scene = scene; this.n = G.npcs.get('plaek'); this.act = null; this.glow = 0;
    const glow = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    this.ring = new THREE.Group(); this.ring.visible = false;
    this.ring.add(new THREE.Mesh(new THREE.TorusGeometry(1, 0.028, 6, 64), glow(0xffb347, 1)), new THREE.Mesh(new THREE.TorusGeometry(1, 0.075, 6, 64), glow(0xff6a00, 0.45)), new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.014, 5, 56), glow(0xff8a1f, 0.85)));
    for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2, m = new THREE.Mesh(new THREE.PlaneGeometry(0.02, 0.2), glow(0xffa13d, 0.9)); m.position.set(Math.cos(a) * 0.9, Math.sin(a) * 0.9, 0); m.rotation.z = a - Math.PI / 2 + 0.6; this.ring.add(m); }
    this.pos = new Float32Array(SPARKS * 3); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    this.sparks = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffa733, size: 0.05, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false })); this.sparks.frustumCulled = false; this.sparks.visible = false;
    this.disc = glow(0xff8420, 0.95); this.discG = new THREE.CircleGeometry(1, 20);
    scene.add(this.ring, this.sparks);
    const s = G.world.spots.grocery, c = s.top;
    this.rune = new THREE.Group(); this.runeM = glow(0xff8a2a, 0.5); // the signs on the stone: two rings and a few strokes
    this.rune.add(new THREE.Mesh(new THREE.RingGeometry(0.15, 0.17, 28), this.runeM), new THREE.Mesh(new THREE.RingGeometry(0.095, 0.107, 6), this.runeM));
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, m = new THREE.Mesh(new THREE.PlaneGeometry(0.014, 0.05), this.runeM); m.position.set(Math.cos(a) * 0.205, Math.sin(a) * 0.205, 0); m.rotation.z = a - Math.PI / 2; this.rune.add(m); }
    this.rune.position.set(c[0] + 0.01, c[1] + 0.2, c[2] + 0.262); this.rune.rotation.x = -0.09; scene.add(this.rune);
    G.interact.add({ x: s.before[0], y: s.before[1], z: s.before[2], r: 1.7, dy: 1.2, any: true, priority: 3, label: 'คุยกับ หมอแปลก', run: () => G.npcs.talkTo(this.n), // (the stone is one of the choices: talk.js)
      when: () => { const p = G.player; return !this.act && !!this.n && this.n.present && !p.seat && !p.vehicle && !p.down && !G.conduct.busy && !G.conduct.stars; } });
  }
  get offer() { return `แตะศิลาเปลี่ยนชื่อ/ห้อง (${PRICE} บาท)`; }
  tell(line, sec = 3.4) { const n = this.n; n.talkT = Math.max(n.talkT || 0, sec); n.say(line, sec); G.hud.subtitle(n.name, line, sec); }

  // ---- the stone
  touch() {
    const st = G.state;
    if (st.money < PRICE) { G.audio.fail(); this.tell('ศิลาไม่รับเงินเชื่อ ห้าสิบบาทนะหนู', 3); return; }
    G.audio.tone(330, 0.9, { vol: 0.1, type: 'triangle', slide: 160 }); this.glow = 1;
    const say = (t) => { p.querySelector('.st-why').textContent = t; input.focus(); };
    const p = G.ui.panel(`<div class="field"><label>ชื่อเดิม: <b class="st-old"></b></label><input type="text" class="st-name" maxlength="16" placeholder="ชื่อใหม่ (ไม่เปลี่ยนก็เว้นไว้)" autocomplete="off"></div><div class="field"><label>ห้องเดิม: <b>ม.${myClass()}</b></label><div class="choices st-rooms">${UPPER_ROOMS.map((c) => `<button type="button" data-c="${c}" class="choice${c === myClass() ? ' on' : ''}">ม.${c}</button>`).join('')}</div></div><p class="st-why" style="font-size:13px;min-height:1.3em;color:#ffcf8a"></p>`, {
      title: 'ศิลาเปลี่ยนชื่อและห้อง', name: 'stone', buttons: [
        { label: `เปลี่ยน ${fmtMoney(PRICE)}`, onClick: () => {
          const wrote = cleanName(input.value), name = wrote && wrote !== st.name ? wrote : '', cls = room !== myClass() ? room : '';
          if (!name && !cls) { say(wrote ? 'ชื่อนี้ก็ชื่อเดิม ลองชื่ออื่น หรือเลือกห้องใหม่' : 'เขียนชื่อใหม่ หรือเลือกห้องใหม่ก่อน'); return true; }
          st.money -= PRICE; if (name) st.name = name;
          if (cls) { st.cls = cls; const c = G.conduct; c.outOf = c.skipWarned = null; c.skipGrace = 0; } // (time to find the new room)
          saveGame(st); G.audio.cash(); G.audio.success(); this.glow = 2.5;
          setTimeout(() => { G.hud.notify(`🪨 ${[name && `ชื่อใหม่: <b>${name}</b>`, cls && `ห้องใหม่: <b>ม.${cls}</b> · ดูตารางเรียนในโทรศัพท์`].filter(Boolean).join('<br>')}`, 'good', 5); this.tell(`ศิลารับไว้แล้ว... ตั้งแต่นี้ไป เธอ${[name && `ชื่อ ${name}`, cls && `อยู่ ม.${cls}`].filter(Boolean).join(' ')}`); }, 60);
          return false;
        } },
        { label: 'ไม่เปลี่ยน' }] });
    p.querySelector('.st-old').textContent = st.name;
    const input = p.querySelector('.st-name');
    let room = myClass(); const rooms = [...p.querySelectorAll('.st-rooms button')];
    for (const b of rooms) b.onclick = () => { room = b.dataset.c; G.audio.select(); for (const q of rooms) q.classList.toggle('on', q === b); };
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); p.querySelector('.btn').click(); } else if (e.key === 'Escape') { e.preventDefault(); G.ui.close(); } });
    if (!G.touch) setTimeout(() => input.focus(), 60);
  }

  // ---- the spell. True: it was meant for him, and the matter is settled (npc.js, weapons.js)
  cast() {
    const p = G.player, n = this.n;
    if (this.act || G.conduct.busy || p.down || p.health <= 0) return true;
    if (p.vehicle) { const v = p.vehicle; G.vehicles.exit(p, true); v.speed = 0; }
    if (p.seat) p.stand();
    G.talk && G.talk.drop && G.talk.drop();
    const a = Math.atan2(p.pos.x - n.pos.x, p.pos.z - n.pos.z);
    this.act = { t: 0, mode: p.mode, a, parts: null, said: false };
    n.heading = a; n.path = null; n.talkT = 5; n.model.set('point', true);
    p.control = false; p.vel.set(0, 0, 0); p.heading = a + Math.PI; p.mode = 'tp'; p.yaw = a + Math.PI + 0.55; p.pitch = -0.1; p.model.set('guard', false);
    this.tell(pick(['ใจร้อนจังนะ... แยกก่อนละกัน', 'มือไวไปหน่อยนะหนู', 'อย่าเลย เดี๋ยวจะประกอบไม่ครบ']), 2.6);
    G.audio.noise(1.5, { vol: 0.2, freq: 3400, q: 0.8, attack: 0.25 }); G.audio.tone(140, 1.3, { vol: 0.16, type: 'sawtooth', slide: 260, attack: 0.2 });
    return true;
  }
  // the player's surface cut up by the bones it hangs on, each piece where it is at this moment
  pieces() {
    const p = G.player, me = p.model.mesh, geo = p.model.surface(0), H = p.model.H, bones = me.skeleton.bones, at = geo.attributes, N = at.position.count;
    me.updateWorldMatrix(true, true); me.skeleton.update();
    const old = me.geometry; me.geometry = geo; // (applyBoneTransform reads the mesh's own)
    const P = new Float32Array(N * 3), Q = new Float32Array(N * 3), of = new Uint8Array(N), v = new THREE.Vector3(), w = new THREE.Vector3();
    for (let i = 0; i < N; i++) {
      me.applyBoneTransform(i, v.fromBufferAttribute(at.position, i)); v.applyMatrix4(me.matrixWorld);
      me.applyBoneTransform(i, w.fromBufferAttribute(at.position, i).addScaledVector(new THREE.Vector3().fromBufferAttribute(at.normal, i), 0.01)); w.applyMatrix4(me.matrixWorld).sub(v).normalize();
      v.toArray(P, i * 3); w.toArray(Q, i * 3);
      const sum = new Float32Array(11); for (let k = 0; k < 4; k++) sum[PIECE[bones[at.skinIndex.getComponent(i, k)].name] ?? 1] += at.skinWeight.getComponent(i, k);
      of[i] = sum.indexOf(Math.max(...sum));
    }
    me.geometry = old;
    const ix = Array.from({ length: 11 }, () => []), I = geo.index;
    for (let t = 0; t < I.count; t += 3) { const a = I.getX(t), b = I.getX(t + 1), c = I.getX(t + 2), k = of[a] === of[b] || of[a] === of[c] ? of[a] : of[b]; ix[k].push(a, b, c); }
    const joint = {}; for (const b of bones) joint[b.name] = b.getWorldPosition(new THREE.Vector3());
    const root = new THREE.Group(), h = p.heading, right = [Math.cos(h), -Math.sin(h)], front = [Math.sin(h), Math.cos(h)];
    const list = ix.map((list, k) => {
      const g = new THREE.BufferGeometry(), piv = new THREE.Group(), box = new THREE.Box3(), map = new Map(), idx = [];
      for (const i of list) { if (!map.has(i)) { map.set(i, map.size); box.expandByPoint(v.fromArray(P, i * 3)); } idx.push(map.get(i)); }
      const c = box.isEmpty() ? v.set(0, 0, 0).clone() : box.getCenter(new THREE.Vector3()), n = map.size, A = (src, s) => new Float32Array(n * s);
      const pos = A(0, 3), nor = A(0, 3), uv = A(0, 2), col = A(0, 3);
      for (const [i, j] of map) { for (let q = 0; q < 3; q++) { pos[j * 3 + q] = P[i * 3 + q] - c.getComponent(q); nor[j * 3 + q] = Q[i * 3 + q]; col[j * 3 + q] = at.color.getComponent(i, q); } uv[j * 2] = at.uv.getX(i); uv[j * 2 + 1] = at.uv.getY(i); }
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(idx);
      const m = new THREE.Mesh(g, me.material); m.castShadow = true; piv.add(m); piv.position.copy(c); root.add(piv);
      const [x, y, z, r] = DRIFT[k];
      return { piv, g, c, to: new THREE.Vector3(right[0] * x + front[0] * z, y, right[1] * x + front[1] * z), r };
    });
    for (const [bone, a, b, r, level] of CUTS) for (const k of [a, b]) { const d = new THREE.Mesh(this.discG, this.disc); d.scale.setScalar(r * H); if (level) d.rotation.x = -Math.PI / 2; else d.rotation.y = h + Math.PI / 2; d.position.copy(joint[bone]).sub(list[k].c); list[k].piv.add(d); }
    this.scene.add(root);
    return { root, list };
  }
  clear() {
    const A = this.act; if (!A) return;
    if (A.parts) { A.parts.root.removeFromParent(); for (const q of A.parts.list) q.g.dispose(); }
    this.ring.visible = this.sparks.visible = false; this.n.model.set('point', false); G.player.mode = A.mode; G.player.model.mesh.visible = true; this.act = null;
  }

  update(dt) {
    this.glow = Math.max(0, this.glow - dt); this.runeM.opacity = 0.34 + 0.14 * Math.sin(G.time * 1.7) + Math.min(1, this.glow) * 0.5; this.rune.children[1].rotation.z += dt * (0.3 + this.glow * 3);
    const A = this.act; if (!A) return;
    const p = G.player, n = this.n, t = A.t += dt, a = A.a, fx = Math.sin(a), fz = Math.cos(a);
    if (!A.faint) { if (p.down || G.conduct.busy) { this.clear(); return; } p.vel.set(0, 0, 0); p.control = false; } // (something else got them first)
    else if (!G.conduct.busy) { this.clear(); return; } // (whole again, at the nurse's)
    n.heading = a; if (t > 2.2) n.model.set('point', false);
    // the ring: it opens before his hand, flies across, lies down round the player and rises over them
    const R = this.ring, fly = ss(T.fly, T.hit, t), lie = ss(T.hit - 0.12, T.hit + 0.12, t), up = ss(T.hit, T.split + 0.1, t), s = lerp3(ss(0, 0.5, t) * 0.62, 0.72, fly) * (1 + ss(T.split, T.split + 0.5, t) * 1.3), dim = 1 - ss(T.split + 0.05, T.split + 0.6, t);
    const x0 = n.pos.x + fx * 0.75, z0 = n.pos.z + fz * 0.75;
    R.visible = this.sparks.visible = dim > 0.01;
    R.position.set(x0 + (p.pos.x - x0) * fly, n.pos.y + 1.3 + (p.pos.y - n.pos.y) * fly - lie * 1.15 + up * 1.5, z0 + (p.pos.z - z0) * fly);
    R.rotation.set(-lie * Math.PI / 2, a, t * 7, 'YXZ'); R.scale.setScalar(Math.max(0.01, s)); for (const m of R.children) m.material.opacity = Math.min(m.material.opacity, 1) && dim * (m.userData.o ??= m.material.opacity);
    R.updateMatrixWorld(); const v = new THREE.Vector3();
    for (let i = 0; i < SPARKS; i++) { // each leaves the rim along its edge, outwards, and falls a little
      const life = 0.32 + (i % 7) * 0.05, q = ((t + i * 0.137) % life) / life, b = i * 2.399 + Math.floor((t + i * 0.137) / life) * 1.7, r = 1 + q * 0.55;
      v.set(Math.cos(b - q * 0.7) * r, Math.sin(b - q * 0.7) * r, Math.sin(i * 5.1) * 0.12 * q).applyMatrix4(R.matrixWorld); v.y -= q * q * 0.28; v.toArray(this.pos, i * 3);
    }
    this.sparks.geometry.attributes.position.needsUpdate = true; this.sparks.material.opacity = 0.95 * dim;
    if (t >= T.split && !A.parts) {
      A.parts = this.pieces(); p.model.mesh.visible = false;
      G.audio.noise(0.35, { vol: 0.24, freq: 1500, q: 0.7 }); G.audio.tone(720, 0.5, { vol: 0.14, type: 'triangle', slide: -420 });
    }
    if (A.parts) {
      p.model.mesh.visible = false;
      const k = ss(T.split, T.split + 0.8, t);
      A.parts.list.forEach((q, i) => { q.piv.position.copy(q.c).addScaledVector(q.to, k); q.piv.position.y += Math.sin(t * 2.3 + i * 1.3) * 0.03 * k; q.piv.rotation.set(Math.sin(t * 1.4 + i) * 0.1 * k, q.r * k * 1.2, q.r * k * 0.5 + Math.sin(t * 1.1 + i * 2) * 0.05 * k); });
      this.disc.opacity = 0.8 + 0.15 * Math.sin(t * 11);
    }
    if (t >= T.faint && !A.faint) { A.faint = true; G.conduct.faint('กลแยกส่วนของหมอแปลก (ประกอบคืนให้ครบแล้ว)'); }
  }
}
const lerp3 = (a, b, k) => a + (b - a) * k;
