// Four of ม.6/3 weld steel all day in the hall at แปลงเกษตร (user; world/farm.js): three with a
// welding set and one with a grinder. In their hand is what they work with, before the face a mask;
// sparks, a blue-white light and a little smoke come from the point they work on. Asked something,
// they stop and lift the mask.
import * as THREE from 'three';
import { G } from '../core/game.js';
import { armMesh } from './arms.js';
import { texFromCanvas } from '../world/textures.js';
import { clamp, damp } from '../core/util.js';

const N = 34, FAR = 60, TIP = { torch: [0, -0.36, -0.21], grinder: [0, -0.2, -0.17] };
const _v = new THREE.Vector3();

export class Welders {
  constructor(mgr) { this.mgr = mgr; this.list = []; this.buzz = 0; this.day = -1; }

  init() {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#ffffff'); g.addColorStop(0.18, 'rgba(255,255,255,.85)'); g.addColorStop(0.45, 'rgba(255,255,255,.22)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    const map = texFromCanvas(c, { repeat: false });
    const glow = (color, blending = THREE.AdditiveBlending) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, color, transparent: true, depthWrite: false, opacity: 0, blending, toneMapped: blending === THREE.NormalBlending })); return s; };
    this.mgr.list.filter((n) => n.def.weld).forEach((n, i) => {
      const grind = n.def.weld === 'grinder', geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(N * 3), 3));
      const sparks = new THREE.Points(geo, new THREE.PointsMaterial({ color: grind ? 0xffb347 : 0xffd98a, size: grind ? 0.026 : 0.022, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending })); sparks.frustumCulled = false;
      const fx = new THREE.Group(), arc = glow(grind ? 0xffa040 : 0xcfe6ff), halo = glow(grind ? 0xff9030 : 0x8fc4ff), smoke = grind ? [] : [0, 1, 2].map(() => glow(0xb9bdc2, THREE.NormalBlending));
      fx.add(sparks, arc, halo, ...smoke); fx.visible = false; this.mgr.scene.add(fx); halo.material.depthTest = false; halo.renderOrder = 5; // (or the floor would cut it in half; so only while nothing solid is between)
      const mask = armMesh('visor'); mask.position.y = 0.073 * n.model.H; mask.visible = false; n.model.bones.head.add(mask);
      this.list.push({ n, grind, sparks, fx, arc, halo, smoke, mask, up: 0, k: 0, lit: 0, lookT: 0, seen: false, off: i * 2.7, at: new THREE.Vector3(), p: Array.from({ length: N }, () => ({ x: 0, y: -99, z: 0, vx: 0, vy: 0, vz: 0, t: Math.random() * 0.5 })) });
    });
  }

  // standing (or squatting) at their place
  there(n) { const p = n.def.post; return n.present && n.state === 'idle' && n.goalKey === 'stay:post' && n.pose === n.def.pose && Math.hypot(n.pos.x - p[0], n.pos.z - p[1]) < 0.4; }

  update(dt) {
    const pp = G.player.pos; let near = 99, how = null;
    for (const w of this.list) {
      const n = w.n, m = n.model, there = this.there(n), d = n.pos.distanceTo(pp), cyc = (G.time + w.off) % 10.5, busy = there && !(n.talkT > 0) && cyc < 8;
      if (there) m.arm = n.def.weld; else if (m.arm === n.def.weld) m.arm = null;
      if (there) { m.set('weld', !(n.talkT > 0)); m.set('grind', busy && w.grind); }
      w.k = damp(w.k, busy ? 1 : 0, 10, dt); w.up = damp(w.up, busy ? 0 : 1, 7, dt);
      w.mask.visible = there; w.mask.rotation.x = -1.25 * w.up;
      const on = there && d < FAR && m.prop && w.k > 0.05; w.fx.visible = on; if (!on) continue;
      if (d < near) { near = d; how = w; }
      m.prop.updateWorldMatrix(true, false); w.at.copy(m.prop.localToWorld(_v.set(...TIP[n.def.weld])));
      const f = 0.55 + Math.random() * 0.45, a = w.sparks.geometry.attributes.position, hx = Math.sin(n.heading), hz = Math.cos(n.heading), live = w.k > 0.5;
      const c = G.camera.position; if ((w.lookT -= dt) <= 0) { w.lookT = 0.2; w.seen = G.physics.lineOfSight(c.x, c.y, c.z, w.at.x, w.at.y + 0.35, w.at.z); }
      w.lit = damp(w.lit, w.seen ? w.k : 0, 9, dt); _v.subVectors(c, w.at).setLength(0.14);
      w.arc.position.copy(w.at).add(_v); w.arc.scale.setScalar((w.grind ? 0.2 : 0.62) * (0.7 + f * 0.4)); w.arc.material.opacity = w.k * (0.6 + 0.4 * f);
      w.halo.position.copy(w.at); w.halo.scale.setScalar((w.grind ? 0.9 : 3.4) * (0.8 + f * 0.3)); w.halo.material.opacity = (w.grind ? 0.3 : 0.42) * f * w.lit;
      w.smoke.forEach((s, i) => { const u = (G.time * 0.32 + i / 3) % 1; s.position.set(w.at.x + Math.sin(u * 4 + i) * 0.08, w.at.y + 0.1 + u * 1.3, w.at.z + Math.cos(u * 3 + i) * 0.08); s.scale.setScalar(0.22 + u * 0.55); s.material.opacity = 0.2 * Math.sin(Math.PI * u) * w.k; });
      w.p.forEach((q, i) => {
        q.t -= dt;
        if (q.t <= 0) {
          if (!live) { q.y = -99; q.t = 0.1; } else {
            q.x = w.at.x; q.y = w.at.y; q.z = w.at.z; q.t = 0.12 + Math.random() * (w.grind ? 0.34 : 0.4); const u = Math.random() * 6.28, r = w.grind ? 0.5 : 1.3 * Math.random(), v = w.grind ? 3 + Math.random() * 2.4 : 0;
            q.vx = Math.cos(u) * r + hx * v; q.vz = Math.sin(u) * r + hz * v; q.vy = (w.grind ? 0.2 : 0.7) + Math.random() * 1.3;
          }
        } else { q.vy -= 9.8 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (q.y < n.pos.y + 0.02 && q.y > -50) { q.y = n.pos.y + 0.02; q.vy = Math.abs(q.vy) * 0.35; } }
        a.setXYZ(i, q.x, q.y, q.z);
      });
      a.needsUpdate = true;
    }
    // the crackle of the arc, or the whine of the disc: the nearest one only
    if ((this.buzz -= dt) <= 0 && how && near < 26 && !G.cutCam) {
      const v = Math.pow(1 - near / 26, 1.6) * how.k;
      if (how.grind) { this.buzz = 0.16; G.audio.tone(640 + Math.random() * 60, 0.2, { type: 'sawtooth', vol: 0.02 * v }); G.audio.noise(0.2, { vol: 0.07 * v, freq: 5200, q: 0.8 }); }
      else { this.buzz = 0.05 + Math.random() * 0.07; G.audio.noise(0.05 + Math.random() * 0.05, { vol: (0.05 + Math.random() * 0.09) * v, freq: 2400 + Math.random() * 3200, q: 0.7 }); G.audio.tone(100, 0.12, { type: 'sawtooth', vol: 0.014 * v }); }
    }
    if (how && near < 8 && this.day !== G.clock.day && !G.cutCam && G.player.control) { this.day = G.clock.day; G.hud.notify('⚡ <b>ระวังแสงเชื่อม</b> อย่ามองจ้องด้วยตาเปล่านะ', '', 4); }
  }
}
