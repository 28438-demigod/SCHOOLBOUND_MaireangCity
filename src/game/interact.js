// Context interactions ("กด E เพื่อ...") — static spots + dynamic providers.
import { G } from '../core/game.js';

export class Interactions {
  constructor() {
    this.items = [];      // {x,y,z,r,label,when?,run,icon?}
    this.providers = [];  // fn(px,py,pz,fx,fz) -> array of candidates
    this.current = null;
    this.cooldown = 0;
  }
  add(item) {
    // reachable from where the player can actually stand
    if (item.y != null && G.physics) { const g = G.physics.footing(item.x, item.y, item.z); if (Math.abs(item.y - g) > 1) item.y = g; }
    this.items.push(Object.assign({ r: 1.8, dy: 1.6 }, item));
    return item;
  }
  remove(item) { const i = this.items.indexOf(item); if (i >= 0) this.items.splice(i, 1); }
  provider(fn) { this.providers.push(fn); }

  update(dt) {
    this.cooldown -= dt;
    const p = G.player;
    if (p && p.vehicle && p.control && this.riding && (!G.ui.modal || G.ui.modal === 'phone')) { this.current = this.riding(); this.use(this.current); return; } // (in a vehicle: อิฐ's repairs, repair.js)
    if (!p || p.vehicle || (p.seat && p.seat.cab) || p.roll || !p.control || G.ui.modal || (G.bout && G.bout.on)) { this.current = null; return; }
    const px = p.pos.x, py = p.pos.y, pz = p.pos.z;
    const fx = Math.sin(p.heading), fz = Math.cos(p.heading);
    let best = null, bestScore = Infinity;
    const consider = (c) => {
      if (c.when && !c.when()) return;
      const dx = c.x - px, dz = c.z - pz;
      const d = Math.hypot(dx, dz);
      if (d > (c.r ?? 1.8) || Math.abs((c.y ?? py) - py) > (c.dy ?? 1.6)) return;
      const facing = d > 0.4 ? (dx * fx + dz * fz) / d : 1;
      if (facing < -0.2 && !c.any) return;
      const score = d * (1.6 - facing) - (c.priority || 0);
      if (score < bestScore) { bestScore = score; best = c; }
    };
    for (const it of this.items) consider(it);
    for (const fn of this.providers) { const arr = fn(px, py, pz, fx, fz); if (arr) for (const c of arr) consider(c); }
    this.current = best; this.use(best);
  }
  use(best) {
    if (!best || this.cooldown > 0 || !G.input.pressed('interact')) return;
    G.input.consume('interact');
    this.cooldown = 0.3;
    best.run();
  }
}
