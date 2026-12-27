// Lightweight static-world physics: oriented boxes (yaw only) in a spatial
// hash. Characters are vertical cylinders, vehicles are pairs of circles.
// Rotation convention matches three.js rotation.y:
//   world = (lx*cos + lz*sin, -lx*sin + lz*cos)
import { clamp } from './util.js';
import { G } from './game.js';

let stampCounter = 1;

export class Physics {
  constructor(cellSize = 8) {
    this.cell = cellSize;
    this.grid = new Map();
    this.colliders = [];
    this.pits = []; // {x0, x1, z0, z1, floor}
    this._out = [];
  }

  key(ix, iz) { return ix * 100003 + iz; }

  // Box: centre (x, z), half sizes (hx, hz), yaw rot, vertical span minY..maxY.
  add(b) {
    const c = Math.cos(b.rot || 0), s = Math.sin(b.rot || 0);
    const col = {
      x: b.x, z: b.z, hx: b.hx, hz: b.hz, rot: b.rot || 0, c, s,
      minY: b.minY, maxY: b.maxY, tag: b.tag || '', walkable: b.walkable !== false,
      solid: b.solid !== false, stamp: 0, id: this.colliders.length
    };
    // world AABB
    const ex = Math.abs(c) * b.hx + Math.abs(s) * b.hz;
    const ez = Math.abs(s) * b.hx + Math.abs(c) * b.hz;
    col.ax0 = b.x - ex; col.ax1 = b.x + ex; col.az0 = b.z - ez; col.az1 = b.z + ez;
    const i0 = Math.floor(col.ax0 / this.cell), i1 = Math.floor(col.ax1 / this.cell);
    const j0 = Math.floor(col.az0 / this.cell), j1 = Math.floor(col.az1 / this.cell);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
      const k = this.key(i, j);
      let arr = this.grid.get(k);
      if (!arr) { arr = []; this.grid.set(k, arr); }
      arr.push(col);
    }
    this.colliders.push(col);
    return col;
  }

  query(x0, z0, x1, z1) {
    const out = this._out; out.length = 0;
    const st = ++stampCounter;
    const i0 = Math.floor(x0 / this.cell), i1 = Math.floor(x1 / this.cell);
    const j0 = Math.floor(z0 / this.cell), j1 = Math.floor(z1 / this.cell);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
      const arr = this.grid.get(this.key(i, j));
      if (!arr) continue;
      for (const c of arr) {
        if (c.stamp === st) continue;
        c.stamp = st;
        if (c.ax1 < x0 || c.ax0 > x1 || c.az1 < z0 || c.az0 > z1) continue;
        out.push(c);
      }
    }
    return out;
  }

  toLocal(c, x, z) {
    const dx = x - c.x, dz = z - c.z;
    return [dx * c.c - dz * c.s, dx * c.s + dz * c.c];
  }

  contains(c, x, z, margin = 0) {
    const [lx, lz] = this.toLocal(c, x, z);
    return Math.abs(lx) <= c.hx + margin && Math.abs(lz) <= c.hz + margin;
  }

  // Highest walkable surface under (x,z) that is not above `maxY`.
  // `pits`: openings in the ground for people to fall into (wheels roll over them).
  groundAt(x, z, maxY, margin = 0.12, pits = true) {
    let g = G.terrain ? G.terrain.h(x, z) : 0;
    if (pits) for (const q of this.pits) if (x > q.x0 && x < q.x1 && z > q.z0 && z < q.z1) g = Math.min(g, q.floor);
    const list = this.query(x - 0.5, z - 0.5, x + 0.5, z + 0.5);
    for (const c of list) {
      if (!c.walkable || c.maxY > maxY || c.maxY <= g) continue;
      if (this.contains(c, x, z, margin)) g = c.maxY;
    }
    return g;
  }

  // Floor under a point given at roughly the right height: indoors the storey it
  // names, outdoors the terrain. Places are written with y = 0 for "outside",
  // but the campus is on a hill, so everything put down goes through this.
  footing(x, y, z) { return this.groundAt(x, z, (y || 0) + 0.6); }

  // Top of whatever obstacle stands at (x, z) and starts below `lowY` (a wall,
  // fence or ledge; beams and roofs that start higher are ignored).
  obstacleTop(x, z, lowY, r = 0.06) {
    let top = -Infinity;
    const list = this.query(x - r - 0.2, z - r - 0.2, x + r + 0.2, z + r + 0.2);
    for (const c of list) {
      if (!c.solid || c.minY > lowY || c.maxY <= top) continue;
      if (this.contains(c, x, z, r)) top = c.maxY;
    }
    return top;
  }

  // Room for a standing body of radius r and height h with its feet at y?
  free(x, y, z, r, h) {
    const list = this.query(x - r - 0.2, z - r - 0.2, x + r + 0.2, z + r + 0.2);
    for (const c of list) {
      if (!c.solid || c.maxY <= y + 0.03 || c.minY >= y + h) continue;
      if (this.contains(c, x, z, r)) return false;
    }
    return true;
  }

  // Lowest ceiling above `fromY` at (x,z).
  ceilingAt(x, z, fromY) {
    let cy = Infinity;
    const list = this.query(x - 0.3, z - 0.3, x + 0.3, z + 0.3);
    for (const c of list) {
      if (!c.solid || c.minY < fromY || c.minY >= cy) continue;
      if (this.contains(c, x, z, -0.05)) cy = c.minY;
    }
    return cy;
  }

  // Push a circle out of all boxes that overlap the vertical span (lowY..highY).
  // Returns number of contacts; pos is {x, z} and is modified in place.
  resolveCircle(pos, r, lowY, highY, iterations = 3) {
    let contacts = 0;
    this.lastNormal = null;
    for (let it = 0; it < iterations; it++) {
      let moved = false;
      const list = this.query(pos.x - r - 0.1, pos.z - r - 0.1, pos.x + r + 0.1, pos.z + r + 0.1);
      for (const c of list) {
        if (!c.solid || c.maxY <= lowY || c.minY >= highY) continue;
        const [lx, lz] = this.toLocal(c, pos.x, pos.z);
        const qx = clamp(lx, -c.hx, c.hx), qz = clamp(lz, -c.hz, c.hz);
        let dx = lx - qx, dz = lz - qz;
        const d2 = dx * dx + dz * dz;
        if (d2 >= r * r) continue;
        let px, pz;
        if (d2 > 1e-8) {
          const d = Math.sqrt(d2);
          const push = r - d;
          px = (dx / d) * push; pz = (dz / d) * push;
        } else {
          // centre inside the box: push out along the shallowest axis
          const ox = c.hx - Math.abs(lx) + r, oz = c.hz - Math.abs(lz) + r;
          if (ox < oz) { px = Math.sign(lx || 1) * ox; pz = 0; }
          else { px = 0; pz = Math.sign(lz || 1) * oz; }
        }
        // local -> world (inverse of toLocal)
        const wx = px * c.c + pz * c.s;
        const wz = -px * c.s + pz * c.c;
        pos.x += wx; pos.z += wz;
        const n = Math.hypot(wx, wz) || 1;
        this.lastNormal = { x: wx / n, z: wz / n, collider: c };
        contacts++; moved = true;
      }
      if (!moved) break;
    }
    return contacts;
  }

  // Move a circle by (dx, dz) in steps shorter than its radius: whoever runs at a thin wall on a slow machine
  // covers more than half a metre between two pictures and would come out on the other side of it.
  // Returns the last contact as resolveCircle leaves it (`lastNormal`), or null.
  moveCircle(pos, dx, dz, r, lowY, highY) {
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / (r * 0.4))); let hit = null;
    for (let i = 0; i < n; i++) { pos.x += dx / n; pos.z += dz / n; if (this.resolveCircle(pos, r, lowY, highY) > 0) hit = this.lastNormal; }
    return hit;
  }
  // Does the way from (x0, z0) to `pos` lead through something solid at one of these heights?
  // (Not when it begins inside: whoever is stuck may come out.)
  crosses(x0, z0, pos, heights) {
    const dx = pos.x - x0, dz = pos.z - z0, d = Math.hypot(dx, dz);
    if (d < 1e-5) return false;
    for (const y of heights) { const t = this.raycast(x0, y, z0, dx / d, 0, dz / d, d); if (t > 1e-6 && t < d - 1e-6) return true; }
    return false;
  }

  // Ray (3D) against boxes. Returns distance or Infinity.
  raycast(ox, oy, oz, dx, dy, dz, maxDist, wires = true) {
    const ex = ox + dx * maxDist, ez = oz + dz * maxDist;
    const list = this.query(Math.min(ox, ex), Math.min(oz, ez), Math.max(ox, ex), Math.max(oz, ez));
    let best = maxDist;
    for (const c of list) {
      if (!c.solid || (!wires && c.tag === 'wire')) continue;
      // transform ray to local
      const rx = ox - c.x, rz = oz - c.z;
      const lox = rx * c.c - rz * c.s, loz = rx * c.s + rz * c.c;
      const ldx = dx * c.c - dz * c.s, ldz = dx * c.s + dz * c.c;
      let tmin = 0, tmax = best;
      const slab = (o, d, lo, hi) => {
        if (Math.abs(d) < 1e-9) return o >= lo && o <= hi;
        let t1 = (lo - o) / d, t2 = (hi - o) / d;
        if (t1 > t2) { const t = t1; t1 = t2; t2 = t; }
        if (t1 > tmin) tmin = t1;
        if (t2 < tmax) tmax = t2;
        return tmin <= tmax;
      };
      if (!slab(lox, ldx, -c.hx, c.hx)) continue;
      if (!slab(loz, ldz, -c.hz, c.hz)) continue;
      if (!slab(oy, dy, c.minY, c.maxY)) continue;
      if (tmin < best) best = tmin;
    }
    return best;
  }

  // Nothing in between. A fence of wires is in the way of whoever goes there; one sees and shoots through it (sees)
  sees(ax, ay, az, bx, by, bz) { return this.lineOfSight(ax, ay, az, bx, by, bz, false); }
  lineOfSight(ax, ay, az, bx, by, bz, wires = true) {
    const dx = bx - ax, dy = by - ay, dz = bz - az;
    const d = Math.hypot(dx, dy, dz);
    if (d < 0.01) return true;
    return this.raycast(ax, ay, az, dx / d, dy / d, dz / d, d, wires) >= d - 0.05;
  }
}
