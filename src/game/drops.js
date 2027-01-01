// Whoever is out cold drops the money they had on them (user): it lies on the ground beside them,
// and walking over it picks it up; two minutes later it is gone (user). Younger pupils have less than older ones, villagers most; one
// pupil in ten has nothing at all. A few always have the same.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { G } from '../core/game.js';
import { PUPILS } from '../entities/npc.js';
import { glowTex } from '../entities/models.js';
import { litMat } from '../world/builder.js';
import { saveGame } from './state.js';

const SURE = { ta: 75, paipk: 100, mek: 10, tareddog: 50, emonew: 200, khaitit: 1 };
const NONE = 0.1, STAY = 120, MOST = 24;
const between = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const year = (n) => { const m = /^ม\.(\d)/.exec(n.title || ''); return m ? +m[1] : n.def.junior || n.def.cls < 6 ? 1 : 6; };

// how much this one has: 0 nothing today, null: nobody who drops anything (staff, police, soldiers)
export function purse(n) {
  if (SURE[n.id] != null) return SURE[n.id];
  if (PUPILS.includes(n.type)) return Math.random() < NONE ? 0 : year(n) < 4 ? between(10, 20) : between(15, 30);
  return ['villager', 'shopkeeper', 'vendor'].includes(n.type) ? between(20, 50) : null;
}

// Notes of this game's own: a colour, a frame and an emblem, no number anywhere and no coins (user: it could not be read;
// the notes alone will do; a few baht are one green note). They hover and turn slowly. Made once and shared: a crowd out cold costs a phone little.
const CELL = { 100: [0, 0], 50: [1, 0], 20: [0, 1] };
let mat = null, glow = null;
function moneyMat() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d');
  for (const [k, bg, fg] of [[100, '#c9474d', '#5e1519'], [50, '#4f7fc4', '#16305c'], [20, '#5aa765', '#174a22']]) {
    x.save(); x.translate(CELL[k][0] * 128, CELL[k][1] * 64);
    x.fillStyle = bg; x.fillRect(0, 0, 128, 64); x.strokeStyle = '#f5efdc'; x.lineWidth = 4; x.strokeRect(5, 5, 118, 54); x.fillStyle = 'rgba(255,255,255,.35)'; x.beginPath(); x.ellipse(64, 32, 25, 20, 0, 0, 7); x.fill();
    x.fillStyle = fg; x.translate(64, 32); x.rotate(Math.PI / 4); x.fillRect(-9, -9, 18, 18); x.restore();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return litMat({ map: t, side: THREE.DoubleSide }, { roughness: 0.7 });
}
const cut = (g, f) => { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, ...f(u.getX(i), u.getY(i))); return g; };
const geos = {};
function heap(k) {
  if (geos[k]) return geos[k];
  const parts = [], put = (g, i, up) => { const r = i ? 0.11 : 0; parts.push(g.rotateY(i * 1.9 + 0.4).translate(Math.sin(i * 2.3) * r, 0.05 + up, Math.cos(i * 2.3) * r)); };
  let left = k, i = 0;
  for (const v of [100, 50, 20]) while ((left >= v || (v === 20 && !i)) && i < 5) { const [a, b] = CELL[v]; put(cut(new THREE.PlaneGeometry(0.2, 0.1).rotateX(-Math.PI / 2), (x, y) => [(a + x) / 2, 1 - (b + 1 - y) / 2]), i, i * 0.006); left -= v; i++; }
  return (geos[k] = mergeGeometries(parts));
}

export class Drops {
  constructor(scene) { this.scene = scene; this.list = []; this.wait = []; G.on('newDay', () => this.clear()); }
  clear() { for (const d of this.list) this.away(d); this.list = []; this.wait = []; }
  away(d) { this.scene.remove(d.g); }

  // (npc.js finish)
  from(n) {
    const k = purse(n); if (k == null) return;
    if (!k) { G.hud.notify(`<b class="beggar">ยาจก${n.name}</b> ไม่มีตังติดตัวสักบาท`, 'broke', 3.5); return; }
    this.wait.push({ n, k, t: 0.7 });
  }
  lay(n, k) {
    const p = G.player.pos, a = Math.atan2(p.x - n.pos.x, p.z - n.pos.z), at = { x: n.pos.x + Math.sin(a) * 0.45, z: n.pos.z + Math.cos(a) * 0.45 };
    G.physics.resolveCircle(at, 0.25, n.pos.y + 0.3, n.pos.y + 1.2);
    const y = G.physics.groundAt(at.x, at.z, n.pos.y + 0.5), g = new THREE.Group(), money = new THREE.Mesh(heap(k), mat || (mat = moneyMat()));
    glow = glow || new THREE.SpriteMaterial({ map: glowTex(), color: '#8dffa0', transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    const shine = new THREE.Sprite(glow); shine.scale.setScalar(0.56); shine.position.y = 0.3; money.scale.setScalar(1.8); money.rotation.order = 'YXZ'; money.rotation.x = 0.5;
    g.add(money, shine); g.position.set(at.x, y, at.z); this.scene.add(g);
    this.list.push({ g, k, t: 0, money, name: n.name });
    if (this.list.length > MOST) this.away(this.list.shift());
  }
  update(dt) {
    for (const w of [...this.wait]) if ((w.t -= dt) <= 0 && (w.n.fly == null || w.t < -3)) { this.wait.splice(this.wait.indexOf(w), 1); this.lay(w.n, w.k); }
    const p = G.player; if (glow) glow.opacity = 0.4 + Math.sin(G.time * 4) * 0.15;
    for (const d of [...this.list]) {
      d.t += dt; const q = d.g.position, far = Math.hypot(q.x - p.pos.x, q.z - p.pos.z);
      d.money.position.y = 0.22 + Math.sin(G.time * 3) * 0.04; d.money.rotation.y = G.time * 1.2;
      d.g.visible = far < 45 && (STAY - d.t > 10 || Math.sin(d.t * 9) > -0.3); // (it blinks before it goes)
      const got = d.t > 0.25 && far < 1.05 && Math.abs(q.y - p.pos.y) < 1.2 && p.control && !p.vehicle && !p.down && p.health > 0;
      if (!got && d.t < STAY) continue;
      this.list.splice(this.list.indexOf(d), 1); this.away(d);
      if (got) { G.state.money += d.k; G.audio.cash(); saveGame(G.state); } // (the hud shows how much)
    }
  }
}
