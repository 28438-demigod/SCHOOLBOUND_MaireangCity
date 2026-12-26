import { G } from '../core/game.js';
// Waypoint graph for NPC navigation (A*). Nodes are placed by the building
// generators (corridors, doors, stairs) and by the campus layout (paths).
export class NavGraph {
  constructor() {
    this.nodes = [];   // {id, x, y, z, tag}
    this.adj = [];     // array of arrays of neighbour indices
    this.named = new Map();
  }

  // y is the height above the ground at (x, z)
  add(x, y, z, name = null, tag = '') { return this.addAt(x, y + (G.terrain ? G.terrain.h(x, z) : 0), z, name, tag); }

  // y is a world height: the level floor of a building, whatever the ground does below it
  addAt(x, y, z, name = null, tag = '') {
    const id = this.nodes.length;
    this.nodes.push({ id, x, y, z, tag, name });
    this.adj.push([]);
    if (name) this.named.set(name, id);
    return id;
  }

  link(a, b) {
    if (a == null || b == null || a === b) return;
    if (typeof a === 'string') a = this.named.get(a);
    if (typeof b === 'string') b = this.named.get(b);
    if (a == null || b == null) return;
    if (!this.adj[a].includes(b)) this.adj[a].push(b);
    if (!this.adj[b].includes(a)) this.adj[b].push(a);
  }

  chain(ids) { for (let i = 1; i < ids.length; i++) this.link(ids[i - 1], ids[i]); }

  id(name) { return this.named.get(name); }

  nearest(x, y, z, maxDy = 1.6, filter = null) {
    let best = -1, bd = Infinity;
    for (const n of this.nodes) {
      if (Math.abs(n.y - y) > maxDy) continue;
      if (filter && !filter(n)) continue;
      const d = (n.x - x) ** 2 + (n.z - z) ** 2 + (n.y - y) ** 2 * 4;
      if (d < bd) { bd = d; best = n.id; }
    }
    return best;
  }

  // Link every node with tag `tagA` to its nearest node tagged `tagB` within range.
  autoLink(filterA, filterB, maxDist = 12, maxDy = 1) {
    for (const a of this.nodes) {
      if (!filterA(a)) continue;
      let best = -1, bd = maxDist * maxDist;
      for (const b of this.nodes) {
        if (b.id === a.id || !filterB(b) || Math.abs(a.y - b.y) > maxDy) continue;
        const d = (a.x - b.x) ** 2 + (a.z - b.z) ** 2;
        if (d < bd) { bd = d; best = b.id; }
      }
      if (best >= 0) this.link(a.id, best);
    }
  }

  // shut(a, b): may not go from one to the other just now
  path(from, to, shut = null) {
    if (from < 0 || to < 0) return null;
    if (from === to) return [from];
    const N = this.nodes.length;
    const g = new Float32Array(N).fill(Infinity);
    const came = new Int32Array(N).fill(-1);
    const closed = new Uint8Array(N);
    const T = this.nodes[to];
    const h = (i) => { const n = this.nodes[i]; return Math.hypot(n.x - T.x, n.z - T.z) + Math.abs(n.y - T.y) * 2; };
    const open = [from];
    g[from] = 0;
    const f = new Float32Array(N).fill(Infinity);
    f[from] = h(from);
    let guard = 0;
    while (open.length && guard++ < 5000) {
      let bi = 0;
      for (let i = 1; i < open.length; i++) if (f[open[i]] < f[open[bi]]) bi = i;
      const cur = open.splice(bi, 1)[0];
      if (cur === to) {
        const p = [cur];
        let c = cur;
        while (came[c] >= 0) { c = came[c]; p.push(c); }
        return p.reverse();
      }
      closed[cur] = 1;
      const cn = this.nodes[cur];
      for (const nb of this.adj[cur]) {
        if (closed[nb]) continue;
        const nn = this.nodes[nb];
        if (shut && shut(cn, nn)) continue;
        const cost = g[cur] + Math.hypot(nn.x - cn.x, nn.z - cn.z) + Math.abs(nn.y - cn.y) * 1.5;
        if (cost < g[nb]) {
          g[nb] = cost; came[nb] = cur; f[nb] = cost + h(nb);
          if (!open.includes(nb)) open.push(nb);
        }
      }
    }
    return null;
  }
}
