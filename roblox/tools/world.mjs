// roblox/build/world.json -> what the game knows of the school (roblox/world/*.luau, read by lib/world.luau).
import { writeScene } from './scene.mjs';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
const root = new URL('../..', import.meta.url).pathname;

const CH = []; for (let c = 33; c < 127; c++) if (c !== 92 && c !== 93) CH.push(String.fromCharCode(c)); // 92 letters that need no care inside [=[ ]=]
const N = CH.length; // (keep in step with lib/world.luau)
const big = (v, n) => { let s = ''; for (let i = 0; i < n; i++) { s = CH[v % N] + s; v = Math.floor(v / N); } return s; };
// numbers that change little from one to the next: one letter, or five for the few that do
const small = (d) => { const z = d >= 0 ? d * 2 : -d * 2 - 1; return z < N - 1 ? CH[z] : CH[N - 1] + big(z, 4); };

export function treesToKeep(d) { // the plantations far from every way are thinned out
  const nodes = d.nodes, road = d.roadPts, R = [], W = d.way.pts, on = (x, z) => x > 300 && z < -205 && W.some((p) => Math.abs(p[0] - x) < 70 && Math.abs(p[1] - z) < 70);
  const near = (x, z) => { for (const n of nodes) if (Math.abs(n[0] - x) < 42 && Math.abs(n[1] - z) < 42) return true; for (const p of road) if (Math.abs(p[0] - x) < 30 && Math.abs(p[1] - z) < 30) return true; return false; };
  let k = 0;
  for (const v of d.veg) { const plant = v.type === 'rubber' || v.type === 'orchard'; if (!plant || near(v.x, v.z)) { R.push(v); continue; } if (on(v.x, v.z)) { if (k++ % 3) R.push(v); continue; } if (v.x < -215 || v.x > 440 || v.z < -205 || v.z > 245) continue; if (k++ % 3 === 0) R.push({ ...v, wide: 1 }); }
  return R;
}
export function prepare(d) {
  const at = (r) => d.world.list[+r.slice(1)], prop = (o, k) => o[2 + d.world.keys[o[1]].indexOf(k)];
  const W = at(d.world.roots.world), nav = at(prop(W, 'nav')), nodes = at(prop(nav, 'nodes')).slice(1).map((r) => { const o = at(r); return [prop(o, 'x'), prop(o, 'z')]; });
  const lines = at(prop(at(prop(W, 'map')), 'lines')).slice(1).map(at), roadL = lines.find((l) => prop(l, 'width') === 8), pts = at(prop(roadL, 'pts')).slice(1).map((r) => at(r).slice(1)), roadPts = [];
  for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let s = 0; s < L; s += 10) roadPts.push([a[0] + (b[0] - a[0]) * s / L, a[1] + (b[1] - a[1]) * s / L]); }
  // the drains with a cover gone: where the ground is left out, over the whole length of the covers
  d.pits = at(d.world.roots.pits).slice(1).map((r) => { const o = at(r), q = (k) => (d.world.keys[o[1]].includes(k) ? prop(o, k) : null), run = at(q('run')).slice(1), E = 0.05; return q('along') === 'z' ? [q('x0') - E, q('x1') + E, run[0] - E, run[1] + E] : [run[0] - E, run[1] + E, q('z0') - E, q('z1') + E]; });
  d.nodes = nodes; d.roadPts = roadPts; d.road.pts = pts; return d;
}
export function writeData(d, out) {
  prepare(d); rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
  const files = [], put = (name, text) => { for (let i = 0, k = 0; i < text.length || k === 0; i += 180000, k++) { const f = `${name}${k || ''}`; writeFileSync(`${out}/${f}.luau`, `return [=[${text.slice(i, i + 180000)}]=]\n`); files.push(f); } };
  const scene = writeScene(d, put); // (first: it settles how high the ground lies in the open)
  // the ground: every height against what its neighbours make of it (steps of 5 mm)
  const T = d.terrain, q = T.h.map((v) => Math.round(v / 5)); let s = '';
  for (let j = 0; j < T.nz; j++) for (let i = 0; i < T.nx; i++) { const k = j * T.nx + i, a = i ? q[k - 1] : 0, b = j ? q[k - T.nx] : 0, c = i && j ? q[k - T.nx - 1] : 0; s += small(q[k] - (i && j ? a + b - c : i ? a : b)); }
  put('ground', s);
  put('far', d.far.map((v) => small(Math.round(v * 20))).join(''));
  put('earth', d.terrain.bare);
  // the roofs seen from above: runs of the same height
  { const C = d.cover.top; let r = '', last = 0; for (let i = 0; i < C.length;) { let n = 1; while (i + n < C.length && C[i + n] === C[i]) n++; r += small(C[i] - last) + small(n); last = C[i]; i += n; } put('cover', r); }
  // colliders without those of the trees that are left out
  const keep = treesToKeep(d), kept = new Set(keep.map((v) => v.x + ',' + v.z)), num = new Map(), cols = [], tags = [];
  d.cols.forEach((c, i) => { if (c.tag === 'tree' && !kept.has(c.x + ',' + c.z)) return; num.set(i, cols.length); let t = tags.indexOf(c.tag); if (t < 0) t = tags.push(c.tag) - 1; cols.push([c.x, c.z, c.hx, c.hz, c.rot, c.minY, c.maxY].map((v) => Math.round(v * 1e4) / 1e4).concat(t * 4 + (c.walkable ? 1 : 0) + (c.solid ? 2 : 0))); });
  const loose = Object.fromEntries(Object.entries(d.loose).map(([k, l]) => [k, l.map((o) => ({ ...o, col: num.get(o.col) }))]));
  put('things', JSON.stringify({ tags, loose, road: d.road, cover: [d.cover.w, d.cover.h], ground: [T.x0, T.z0, T.step, T.nx, T.nz], roots: d.world.roots, keys: d.world.keys }));
  put('tanpho', JSON.stringify(d.way));
  put('objects', JSON.stringify(d.world.list)); put('colliders', JSON.stringify(cols));
  writeFileSync(`${out}/files.json`, JSON.stringify(files));
  return { files, keep, cols: cols.length, scene };
}
if (process.argv[1].endsWith('world.mjs')) { const d = JSON.parse(readFileSync(root + 'roblox/build/world.json', 'utf8')), r = writeData(d, root + 'roblox/world'); console.log(JSON.stringify(r.scene)); console.log(r.files.join(' '), 'trees', r.keep.length, 'of', d.veg.length, 'colliders', r.cols); }
