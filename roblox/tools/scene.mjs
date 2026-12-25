// roblox/build/world.json -> what the school looks like (roblox/world/scene*, looks, signs*, trees*, soil*), read by
// lib/scene.luau. Everything becomes blocks, cylinders, balls and wedges; hard ground becomes thin plates that follow
// the ground, soft ground (grass, earth, gravel) becomes the material of the terrain.
import { treesToKeep } from './world.mjs';
const CH = []; for (let c = 33; c < 127; c++) if (c !== 92 && c !== 93) CH.push(String.fromCharCode(c));
const N = CH.length; // (keep in step with lib/world.luau)
const big = (v, n) => { let s = ''; v = Math.max(0, Math.round(v)); for (let i = 0; i < n; i++) { s = CH[v % N] + s; v = Math.floor(v / N); } if (v) throw new Error('scene: a number too large'); return s; };
export const VOX = 1.12; // four studs
export const SOIL = { x0: -262.08, z0: -252, nx: 648, nz: 488 }; // the part of the ground made of terrain, in cells of VOX

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = (a) => Math.hypot(a[0], a[1], a[2]), unit = (a) => { const l = len(a) || 1; return mul(a, 1 / l); };
function quat(x, y, z) { // the turn whose axes are x, y, z
  const [a, b, c] = x, [d, e, f] = y, [g, h, i] = z, t = a + e + i; let q;
  if (t > 0) { const s = Math.sqrt(t + 1) * 2; q = [(f - h) / s, (g - c) / s, (b - d) / s, s / 4]; } else if (a > e && a > i) { const s = Math.sqrt(1 + a - e - i) * 2; q = [s / 4, (d + b) / s, (g + c) / s, (f - h) / s]; } else if (e > i) { const s = Math.sqrt(1 + e - a - i) * 2; q = [(d + b) / s, s / 4, (h + f) / s, (g - c) / s]; } else { const s = Math.sqrt(1 + i - a - e) * 2; q = [(g + c) / s, (h + f) / s, s / 4, (b - d) / s]; }
  if (q[3] < 0 || (q[3] === 0 && (q[0] < 0 || (q[0] === 0 && (q[1] < 0 || (q[1] === 0 && q[2] < 0)))))) q = q.map((v) => -v); return q;
}
export function heights(d) {
  const T = d.terrain; return (x, z) => { const fx = Math.min(T.nx - 1.001, Math.max(0, (x - T.x0) / T.step)), fz = Math.min(T.nz - 1.001, Math.max(0, (z - T.z0) / T.step)), i = Math.floor(fx), j = Math.floor(fz), tx = fx - i, tz = fz - j, k = j * T.nx + i, a = T.h[k], b = T.h[k + 1], c = T.h[k + T.nx], e = T.h[k + T.nx + 1]; return (tx + tz <= 1 ? a + tx * (b - a) + tz * (c - a) : e + (1 - tx) * (c - e) + (1 - tz) * (b - e)) / 1000; };
}
const inside = (p, x, z) => { let r = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < ((p[j][0] - p[i][0]) * (z - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) r = !r; return r; };
function ears(pts) { // a polygon cut in triangles
  let p = pts.filter((q, i) => { const n = pts[(i + 1) % pts.length]; return Math.abs(q[0] - n[0]) + Math.abs(q[1] - n[1]) > 1e-6; }); const A = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  let s = 0; p.forEach((q, i) => { const n = p[(i + 1) % p.length]; s += q[0] * n[1] - n[0] * q[1]; }); if (s < 0) p.reverse(); const out = [];
  while (p.length > 3) {
    let cut = -1, best = -1; for (let i = 0; i < p.length; i++) { const a = p[(i + p.length - 1) % p.length], b = p[i], c = p[(i + 1) % p.length], ar = A(a, b, c); if (ar <= 1e-9) { if (ar > -1e-9) { cut = i; best = 0; break; } continue; } if (p.some((q) => q !== a && q !== b && q !== c && A(a, b, q) >= 0 && A(b, c, q) >= 0 && A(c, a, q) >= 0)) continue; const q = ar / (Math.hypot(a[0] - c[0], a[1] - c[1]) ** 2 + 1); if (q > best) { cut = i; best = q; } }
    if (cut < 0) break; if (best > 0) out.push([p[(cut + p.length - 1) % p.length], p[cut], p[(cut + 1) % p.length]]); p.splice(cut, 1);
  }
  if (p.length === 3) out.push(p); return out;
}

// what a material of the web game is in Roblox
const STUFF = [[/^(concrete|grime|doorOld|plazaDecal|gravelDecal)/, 'Concrete'], [/^(wood|carton)/, 'Wood'], [/^(steel|metal|bronze|gold$)/, 'Metal'], [/^roofRust/, 'CorrodedMetal'], [/^roof(Maroon|Red|Orange)/, 'ClayRoofTiles'], [/^(roof|clad)/, 'Metal'], [/Tile$|^hallFloor/, 'CeramicTiles'], [/^marble/, 'Marble'], [/^(fabric|curtain|tarp|umbrella|awning)/, 'Fabric'], [/^(road|oldAsphalt)/, 'Asphalt'], [/^(potGreen|creeper|weed)/, 'Grass'], [/^dumpEarth|^trashHeap/, 'Ground'], [/^gravel/, 'Pebble'], [/^(glass|puddle)/, 'Glass'], [/^trackDecal/, 'Rubber'], [/(Plain|Win|Vent|^white|^green)$|^wat(Gold|Blue|Bay|Sky|Win|Wall)/, 'Plaster']];
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
function lookOf(m) {
  let c = hex(m.color); const face = /(Win|Vent)$/.test(m.key), sign = /^(sign:|tex:|board|whiteboard|emblem|flagTex|mural)/.test(m.key); if (m.tex && !face && m.tex.alpha > 0.01) c = c.map((v, i) => Math.round(v * m.tex.avg[i] / 255)); if (face) c = c.map((v) => Math.round(v * 0.97));
  let s = 'SmoothPlastic'; if (!sign) for (const [r, n] of STUFF) if (r.test(m.key)) { s = n; break; }
  const o = { c, m: s }; if (m.opacity < 1) o.t = s === 'Glass' && m.key === 'glass' ? 0.55 : Math.round((1 - m.opacity) * 100) / 100; if (m.key === 'netMesh') { o.t = 0.72; o.c = [240, 240, 240]; } if (m.key === 'creeper') o.t = 0.25; if (m.key === 'mirror') { o.t = 0; o.r = 0.35; } if (m.key === 'marble') o.r = 0.05;
  if (m.emissive) { if (m.key === 'lampOn') { o.m = 'Neon'; o.lamp = 1; } else if (m.key === 'screen') { o.c = [38, 70, 120]; o.m = 'Neon'; } }
  return o;
}

export function writeScene(d, put) {
  const h = heights(d), M = d.mats, keys = M.map((m) => m.key), looks = M.map(lookOf), find = (k) => keys.indexOf(k);
  const extra = (o) => { looks.push(o); return looks.length - 1; };
  const paneDark = extra({ c: [58, 86, 106], m: 'Glass', r: 0.12 }), paneBar = extra({ c: [201, 214, 220], m: 'SmoothPlastic' }), hole = extra({ c: [96, 100, 98], m: 'SmoothPlastic' }), paint = extra({ c: [236, 236, 228], m: 'SmoothPlastic' }), blade = extra({ c: [96, 128, 52], m: 'Grass' }), farGreen = extra({ c: [70, 104, 50], m: 'Grass' });
  const turns = new Map(), turnList = []; const turn = (x, y, z) => { const s = quat(x, y, z).map((v) => big((v + 1) * 389000, 3)).join(''); let i = turns.get(s); if (i === undefined) { i = turnList.length; turns.set(s, i); turnList.push(s); } return i; };
  const out = [], count = {};
  // k: b box, c cylinder (along x), s ball, w wedge; layer 0: always there, 1: seen from 130 m, 2: from 45 m
  const part = (k, mi, c, x, y, z, sx, sy, sz, layer, why = 'part') => {
    if (dot(cross(x, y), z) < 0) z = mul(z, -1); const size = [sx, sy, sz].map((v) => Math.max(0.015, v));
    out.push(k + layer + big(mi, 2) + c.map((v) => big((v + 900) * 400, 3)).join('') + size.map((v) => big(v * 400, 3)).join('') + big(turn(x, y, z), 3)); count[why] = (count[why] || 0) + 1;
  };
  const layerOf = (m, detail) => (m < 0.34 ? 2 : m < 1.3 || detail ? 1 : 0);
  const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1];
  // a triangle `t` thick, its face in the plane of the points and its body below it: two wedges back to back
  const tri = (a, b, c, t, mi, layer, why) => {
    const q = [[a, b, c], [b, c, a], [c, a, b]].map((p) => [len(sub(p[2], p[1])), p]).sort((p, r) => r[0] - p[0])[0][1]; [a, b, c] = q; // b-c is the longest side, a stands over it
    let n = unit(cross(sub(b, a), sub(c, a))); if (n[1] < 0) { [b, c] = [c, b]; n = mul(n, -1); }
    const bc = unit(sub(c, b)), foot = add(b, mul(bc, dot(sub(a, b), bc))), up = sub(a, foot), H = len(up); if (H < 0.01) return; const u = mul(up, 1 / H), down = mul(n, -t / 2);
    for (const [e, s] of [[b, 1], [c, -1]]) { const L = Math.abs(dot(sub(foot, e), bc)); if (L < 0.02) continue; // (Roblox's wedge: low at -z, high at +z)
      const z = mul(bc, s), x = cross(u, z), m = add(mul(add(a, e), 0.5), down); part('w', mi, m, x, u, z, t, H, L, layer, why); }
  };

  // ---------------------------------------------------------------- the ground --
  const cover = new Uint8Array(SOIL.nx * SOIL.nz), soil = new Uint8Array(SOIL.nx * SOIL.nz); // cover: under something hard
  const cx = (i) => SOIL.x0 + (i + 0.5) * VOX, cz = (j) => SOIL.z0 + (j + 0.5) * VOX;
  const cells = (x0, x1, z0, z1, f) => { for (let j = Math.max(0, Math.floor((z0 - SOIL.z0) / VOX)); j <= Math.min(SOIL.nz - 1, Math.floor((z1 - SOIL.z0) / VOX)); j++) for (let i = Math.max(0, Math.floor((x0 - SOIL.x0) / VOX)); i <= Math.min(SOIL.nx - 1, Math.floor((x1 - SOIL.x0) / VOX)); i++) f(j * SOIL.nx + i, cx(i), cz(j)); };
  { const T = d.terrain, bx = Math.ceil(T.nx / 2); for (let j = 0; j < SOIL.nz; j++) for (let i = 0; i < SOIL.nx; i++) { const a = Math.round((cx(i) - T.x0) / 4), b = Math.round((cz(j) - T.z0) / 4), v = +T.bare[b * bx + a] || 0; if (v >= 5) soil[j * SOIL.nx + i] = 1; } }
  const SOFT = { dirtDecal: 1, shoulderDecal: 1, dryDecal: 2, gravelDecal: 3, stonyDecal: 3 };
  const along = (pts, w, f) => { for (let i = 1; i < pts.length; i++) { const [ax, az] = pts[i - 1], [bx, bz] = pts[i], L = Math.hypot(bx - ax, bz - az) || 1; cells(Math.min(ax, bx) - w, Math.max(ax, bx) + w, Math.min(az, bz) - w, Math.max(az, bz) + w, (k, x, z) => { const t = Math.min(1, Math.max(0, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / L / L)); if (Math.hypot(x - ax - (bx - ax) * t, z - az - (bz - az) * t) <= w / 2) f(k); }); } };
  const box2 = (p) => [Math.min(...p.map((q) => q[0])), Math.max(...p.map((q) => q[0])), Math.min(...p.map((q) => q[1])), Math.max(...p.map((q) => q[1]))];
  for (const q of d.decals) {
    const key = keys[q.m], p = q.poly, lift = q.lift || 0, soft = SOFT[key];
    if (soft) { if (p.kind === 'line') along(p.pts, p.width, (k) => { soil[k] = soft; }); else cells(...box2(p.pts), (k, x, z) => { if (inside(p.pts, x, z)) soil[k] = soft; }); continue; }
    if (!q.frame && p && p.kind === 'line') { // a road: a plate for every piece of the way
      const P = p.pts, w = p.width; along(P, w, (k) => { cover[k] = 1; });
      const at = (x, z) => h(x, z) + lift; let run = 0;
      for (let i = 1; i < P.length; i++) {
        const [ax, az] = P[i - 1], [bx, bz] = P[i], L = Math.hypot(bx - ax, bz - az); if (L < 0.05) continue; const dx = (bx - ax) / L, dz = (bz - az) / L, n = Math.max(1, Math.round(L / 6));
        const bend = (j) => { if (!P[j - 1] || !P[j + 1]) return 0; const a = Math.atan2(P[j][1] - P[j - 1][1], P[j][0] - P[j - 1][0]), b = Math.atan2(P[j + 1][1] - P[j][1], P[j + 1][0] - P[j][0]); let t = Math.abs(b - a); if (t > Math.PI) t = 2 * Math.PI - t; return Math.min(w * 0.6, Math.tan(Math.min(1.2, t) / 2) * w / 2); };
        for (let s = 0; s < n; s++) {
          const e0 = s === 0 ? bend(i - 1) : 0.02, e1 = s === n - 1 ? bend(i) : 0.02, u = L * s / n, v = L * (s + 1) / n, A = [ax + dx * u, 0, az + dz * u], B = [ax + dx * v, 0, az + dz * v]; A[1] = at(A[0], A[2]); B[1] = at(B[0], B[2]);
          const f = unit(sub(B, A)), mx = (A[0] + B[0]) / 2, mz = (A[2] + B[2]) / 2, l = at(mx - dz * w * 0.45, mz + dx * w * 0.45), r = at(mx + dz * w * 0.45, mz - dx * w * 0.45); let side = unit([-dz * w * 0.9, l - r, dx * w * 0.9]); const up = unit(cross(side, f)); side = cross(f, up);
          const c = add(mul(add(A, B), 0.5), mul(f, (e1 - e0) / 2)), Lb = len(sub(B, A)), top = add(c, mul(up, -0.11)); part('b', q.m, top, f, up, side, Lb + e0 + e1, 0.22, w, 0, 'road');
          if (key === 'roadDecal') { for (const o of [-1, 1]) part('b', paint, add(add(mul(add(A, B), 0.5), mul(side, o * (w / 2 - 0.24))), mul(up, 0.004)), f, up, side, Lb + 0.1, 0.015, 0.14, 0, 'road'); if (Math.floor(run / 6) % 2 === 0) part('b', extraYellow(), add(mul(add(A, B), 0.5), mul(up, 0.004)), f, up, side, Math.min(Lb, 3.4), 0.015, 0.13, 0, 'road'); }
          run += L / n;
        }
      }
      continue;
    }
    if (!q.frame && p && p.kind === 'poly') { // a yard: triangles, smaller where the ground bends
      cells(...box2(p.pts), (k, x, z) => { if (inside(p.pts, x, z)) cover[k] = 1; });
      const at = (a) => [a[0], h(a[0], a[1]) + lift, a[1]], go = (a, b, c, depth) => {
        const A = at(a), B = at(b), C = at(c), n = unit(cross(sub(B, A), sub(C, A))), l = [[a, b, c], [b, c, a], [c, a, b]].map((e) => [Math.hypot(e[0][0] - e[1][0], e[0][1] - e[1][1]), e]).sort((e, f) => f[0] - e[0])[0]; let off = 0;
        for (let i = 0; i <= 6; i++) for (let j = 0; j <= 6 - i; j++) { const s = i / 6, t = j / 6, x = a[0] + (b[0] - a[0]) * s + (c[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * s + (c[1] - a[1]) * t; off = Math.max(off, Math.abs(dot(sub([x, h(x, z) + lift, z], A), n))); }
        if (off > 0.045 && l[0] > 3.4 && depth < 12) { const [e, f, g] = l[1], m = [(e[0] + f[0]) / 2, (e[1] + f[1]) / 2]; go(e, m, g, depth + 1); go(m, f, g, depth + 1); return; }
        tri(A, B, C, 0.2, q.m, 0, 'yard');
      };
      for (const [a, b, c] of ears(p.pts)) go(a, b, c, 0); continue;
    }
    // lines and fields that lie level: pairs of triangles become a plate
    const T = []; for (let i = 0; i < q.P.length; i += 9) { const t = [0, 3, 6].map((k) => q.P.slice(i + k, i + k + 3)); const n = cross(sub(t[1], t[0]), sub(t[2], t[0])); if (len(n) > 1e-6 && Math.abs(unit(n)[1]) > 0.7) T.push(t); }
    const top = Math.max(...T.flat().map((v) => v[1])), F = T.filter((t) => t.every((v) => v[1] > top - 0.02)), used = new Set(), same = (a, b) => len(sub(a, b)) < 2e-3, line = key === 'lineDecal', thick = line ? 0.03 : 0.12;
    if (!line) for (const t of F) { const xs = t.map((v) => v[0]), zs = t.map((v) => v[2]); cells(Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs), (k, x, z) => { if (inside(t.map((v) => [v[0], v[2]]), x, z)) cover[k] = 1; }); }
    F.forEach((a, i) => { if (used.has(i)) return; for (let j = i + 1; j < Math.min(F.length, i + 6); j++) { if (used.has(j)) continue; const b = F[j], own = a.filter((v) => !b.some((w) => same(v, w))), its = b.filter((v) => !a.some((w) => same(v, w))); if (own.length !== 1 || its.length !== 1) continue; const [e, f] = a.filter((v) => v !== own[0]), x = sub(e, own[0]), z = sub(f, own[0]); if (Math.abs(dot(x, z)) > (line ? 0.3 : 0.02) * len(x) * len(z) || len(sub(add(add(own[0], x), z), its[0])) > (line ? 0.12 : 0.02)) continue; used.add(i); used.add(j); const c = mul(add(own[0], its[0]), 0.5), ux = unit(x), up = unit(cross(z, x)), s = up[1] < 0 ? -1 : 1, uy = mul(up, s); part('b', q.m, add(c, mul(uy, -thick / 2 + (line ? 0.004 : 0))), ux, uy, cross(ux, uy), len(x) + (line ? 0.03 : 0), thick, len(z), 0, 'lines'); return; } used.add(i); tri(a[0], a[1], a[2], thick, q.m, 0, 'lines'); });
  }
  function extraYellow() { return (extraYellow.i ??= extra({ c: [232, 198, 84], m: 'SmoothPlastic' })); }

  // -------------------------------------------------------- buildings and things --
  const signs = [], heap = find('trashHeap'), texts = new Map(); let weeds = 0;
  const sizeOf = (c) => Math.max(c[0], c[1], c[2]);
  const bays = (mi, c, x, y, z, sx, sy, sz) => { // the windows of a wall, bay for bay (4 by 3.4 m), as textures.js draws them
    const kind = /Vent$/.test(keys[mi]) ? 'vent' : keys[mi] === 'watBay' ? 'wat' : 'window', W = kind === 'wat' ? M[mi].tile[0] : 4, H = kind === 'wat' ? M[mi].tile[1] : 3.4;
    for (const [n, u, w, off] of [[x, mul(z, -1), sz, sx / 2], [mul(x, -1), z, sz, sx / 2], [z, x, sx, sz / 2], [mul(z, -1), mul(x, -1), sx, sz / 2]]) {
      if (w < 1.2 || sy < 1.2) continue; const o = add(add(add(c, mul(n, off)), mul(u, -w / 2)), mul(y, -sy / 2));
      const put = (m, a0, a1, b0, b1, out_, th, layer) => { a0 = Math.max(0, a0); a1 = Math.min(w, a1); b0 = Math.max(0, b0); b1 = Math.min(sy, b1); if (a1 - a0 < 0.05 || b1 - b0 < 0.03) return; part('b', m, add(add(add(o, mul(u, (a0 + a1) / 2)), mul(y, (b0 + b1) / 2)), mul(n, out_)), u, y, n, a1 - a0, b1 - b0, th, layer, 'windows'); };
      for (let j = 0; j * H < sy - 0.3; j++) for (let i = 0; i * W < w - 0.3; i++) {
        const X0 = i * W, Y0 = j * H;
        if (kind === 'vent') { put(hole, X0 + 0.3, X0 + 3.6, Y0 + 0.72, Y0 + 2.5, 0, 0.012, 0); for (let k = 0; k < 7; k++) put(mi, X0 + 0.3 + k * 0.55 - 0.07, X0 + 0.3 + k * 0.55 + 0.07, Y0 + 0.72, Y0 + 2.5, 0.004, 0.04, 1); for (let k = 1; k < 4; k++) put(mi, X0 + 0.3, X0 + 3.6, Y0 + 0.72 + k * 0.445 - 0.06, Y0 + 0.72 + k * 0.445 + 0.06, 0.004, 0.04, 1); continue; }
        if (kind === 'wat') { for (const r of watRects) put(r.m, X0 + r.x0 * W, X0 + r.x1 * W, Y0 + r.y0 * H, Y0 + r.y1 * H, 0.002 + r.k * 0.001, 0.02 + r.k * 0.002, 0); continue; }
        put(paneBar, X0 + 0.37, X0 + 3.63, Y0 + 0.71, Y0 + 2.53, 0, 0.03, 0); for (let k = 0; k < 4; k++) { const a = X0 + 0.47 + k * 0.766; put(paneDark, a + (k ? 0.035 : 0), a + 0.766 - (k < 3 ? 0.035 : 0), Y0 + 0.81, Y0 + 2.43, 0.004, 0.036, 0); }
        put(paneBar, X0 + 0.47, X0 + 3.53, Y0 + 1.4, Y0 + 1.46, 0.008, 0.04, 1);
      }
    }
  };
  // (one building has bays of its own: the largest pieces of its picture)
  const watRects = []; { const i = find('watBay'); if (i >= 0) { const t = M[i].tex, seen = []; for (const o of t.ops) if (o[0] === 'r' && o[5] && o[6] > 0.5 && !/rgba/.test(o[5]) && o[3] * o[4] > t.w * t.h * 0.004) seen.push(o); seen.slice(0, 40).forEach((o, k) => { const c = /^#/.test(o[5]) ? hex(o[5].length === 4 ? '#' + [...o[5].slice(1)].map((v) => v + v).join('') : o[5]) : o[5].match(/\d+/g).slice(0, 3).map(Number); watRects.push({ m: extra({ c, m: 'SmoothPlastic' }), x0: o[1] / t.w, x1: (o[1] + o[3]) / t.w, y0: 1 - (o[2] + o[4]) / t.h, y1: 1 - o[2] / t.h, k }); }); } }
  const flat = []; // what lies on the ground like a floor
  for (const [k, mi, c, a, b, e, s, o] of d.parts) {
    const key = keys[mi], det = o && o.detail;
    if (k === 'b') {
      const m = sizeOf(s), mid = [...s].sort((p, q) => p - q)[1]; if (m < 0.045 || mid < 0.012 && m < 0.3) continue;
      const x = unit(a), y = unit(b), z = unit(e); part('b', mi, c, x, y, z, s[0], s[1], s[2], layerOf(m, det));
      if (/(Win|Vent|watBay)$/.test(key) && y[1] > 0.99) bays(mi, c, x, y, z, s[0], s[1], s[2]);
      if (y[1] > 0.995 && s[0] * s[2] > 1.4) flat.push([c, x, z, s]);
    } else if (k === 'c' || k === 'd') {
      if (k === 'd') { const n = unit(a), r = Math.max(s[1], s[2]); if (r < 0.05) continue; const u = unit(b); part('c', mi, c, n, u, cross(n, u), 0.015, r, r, layerOf(r, det)); continue; }
      const H = s[0], D = Math.max(s[1], s[2]), m = Math.max(H, D); if (m < 0.045) continue; const x = unit(a), y = unit(sub(b, mul(x, dot(b, x)))), z = cross(x, y), r1 = o.r1 * 2, r0 = o.r0 * 2, small = Math.min(r1, r0) < D * 0.45 && D > 0.12;
      if (small) for (const [t, r] of [[-0.25, (r0 * 3 + r1) / 4], [0.25, (r0 + r1 * 3) / 4]]) part('c', mi, add(c, mul(x, t * H)), x, y, z, H / 2, r, r, layerOf(m, det)); else part('c', mi, c, x, y, z, H, (r1 + r0) / 2, (r1 + r0) / 2, layerOf(m, det));
    } else if (k === 's') { const m = sizeOf(s); if (m < 0.05) continue; part('s', mi, c, X, Y, Z, s[0], s[1], s[2], layerOf(m, det)); }
    else if (k === 'p' || k === 'q') {
      const x = unit(a), y = unit(b), z = cross(x, y), m = Math.max(s[0], s[1]); if (m < 0.05) continue;
      if (key === 'weed') { if (weeds++ % 2) continue; for (let i = 0; i < 3; i++) { const t = (i - 1) * 0.3 + (weeds % 5) * 0.03, w = unit(add(y, mul(x, (i - 1) * 0.28))); part('b', blade, add(add(c, mul(x, t * s[0])), mul(y, -s[1] * 0.1)), unit(sub(x, mul(w, dot(x, w)))), w, cross(unit(sub(x, mul(w, dot(x, w)))), w), 0.05, s[1] * (0.62 + (weeds + i) % 3 * 0.12), 0.02, 2, 'weeds'); } continue; }
      const t = M[mi].tex, pic = t && t.ops && t.ops.length && /^(sign:|tex:|board|whiteboard|emblem|flagTex|mural|court)/.test(key);
      if (pic) { let i = texts.get(mi); if (i === undefined) { i = texts.size; texts.set(mi, i); } signs.push([i, out.length, o && o.uv]); }
      part('b', key === 'emblem' ? extraClear() : mi, c, x, y, z, s[0], s[1], 0.015, layerOf(m, det), 'plates');
    } else if (k === 't') tri(c, a, b, mi === heap ? 0.5 : /^roof/.test(key) ? 0.05 : 0.03, mi, 0, mi === heap ? 'heap' : 'triangles');
  }
  function extraClear() { return (extraClear.i ??= extra({ c: [255, 255, 255], m: 'SmoothPlastic', t: 1 })); }
  // the terrain keeps clear of floors
  for (const [c, x, z, s] of flat) { const rx = Math.abs(x[0]) * s[0] / 2 + Math.abs(z[0]) * s[2] / 2, rz = Math.abs(x[2]) * s[0] / 2 + Math.abs(z[2]) * s[2] / 2, top = c[1] + s[1] / 2; cells(c[0] - rx, c[0] + rx, c[2] - rz, c[2] + rz, (k, px, pz) => { const v = [px - c[0], 0, pz - c[2]]; if (Math.abs(dot(v, x)) > s[0] / 2 || Math.abs(dot(v, z)) > s[2] / 2) return; const g = h(px, pz); if (top > g - 0.25 && c[1] - s[1] / 2 < g + 0.12) cover[k] = 1; }); }
  // far ground: large pieces, a little lower than what they meet
  { const F = (i, j) => d.far[j * 81 + i], x1 = SOIL.x0 + SOIL.nx * VOX, z1 = SOIL.z0 + SOIL.nz * VOX, st = 5; const pt = (i, j) => { i = Math.min(80, i); j = Math.min(81, j); const x = -710 + i * 20, z = -810 + j * 20; return [x, F(i, j) - (x > SOIL.x0 - 5 && x < x1 + 5 && z > SOIL.z0 - 5 && z < z1 + 5 ? 5 : 0.6), z]; }; for (let j = 0; j < 81; j += st) for (let i = 0; i < 80; i += st) { const a = pt(i, j), b = pt(i + st, j), c = pt(i, j + st), e = pt(i + st, j + st); if (a[0] > SOIL.x0 && b[0] < x1 && a[2] > SOIL.z0 && c[2] < z1) continue; tri(a, c, b, 2, farGreen, 0, 'far'); tri(b, c, e, 2, farGreen, 0, 'far'); } }

  // what lies under a cell: 0-3 the soil; + 4 at the edge of something hard, + 8 well under it. Runs of the same.
  let s = ''; { const v = soil.map((q, k) => { if (!cover[k]) return q; const i = k % SOIL.nx, j = (k - i) / SOIL.nx; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) { const x = i + a, y = j + b; if (x < 0 || y < 0 || x >= SOIL.nx || y >= SOIL.nz || !cover[y * SOIL.nx + x]) return q + 4; } return q + 8; }); for (let i = 0; i < v.length;) { let n = 1; while (i + n < v.length && v[i + n] === v[i] && n < N * N - 1) n++; s += CH[v[i]] + (n < N - 1 ? CH[n] : CH[0] + big(n, 2)); i += n; } }
  put('soil', s);
  put('scene', out.join('')); put('turns', turnList.join(''));
  const trees = treesToKeep(d), TY = ['rubber', 'orchard', 'bush', 'round', 'palm', 'banana', 'ashoka', 'alstonia'];
  put('trees', trees.map((v) => CH[TY.indexOf(v.type)] + big((v.x + 900) * 100, 3) + big((v.y + 100) * 100, 3) + big((v.z + 900) * 100, 3) + [v.th * 100, v.tr * 400, v.cr * 100, v.ch * 100, v.rot * 1000].map((q) => big(q, 2)).join('') + big(v.tint * 60, 1) + (v.wide ? '1' : '0')).join(''));
  // pictures: what is drawn on them, in whole pixels
  const col = (c) => (c == null ? null : c), num = (v) => Math.round(v * 10) / 10;
  const pics = [...texts.keys()].map((mi) => { const t = M[mi].tex; let ops = t.ops.map((o) => { if (o[0] === 'r') return ['r', ...o.slice(1, 5).map(num), col(o[5]), num(o[6]), o[7] ? Math.round(o[7] * 1000) / 1000 : 0]; if (o[0] === 'o') return ['o', ...o.slice(1, 5).map(num), col(o[5]), num(o[6]), num(o[7])]; if (o[0] === 't') return ['t', num(o[1]), num(o[2]), o[3], o[4].replace(/"[^"]*"|,.*$/g, '').trim(), o[5], o[6], col(o[7]), num(o[8]), num(o[9]), Math.round(o[10] * 1000) / 1000, num(o[11])]; return [o[0], o[1].map((p) => [p[0], ...p.slice(1).map(num)]), col(o[2]), num(o[3]), num(o[4] || 0)]; });
    if (ops.length > 420) { const area = (o) => (o[0] === 'r' ? o[3] * o[4] : 1e9); const keep = new Set([...ops].sort((a, b) => area(b) - area(a)).slice(0, 420)); ops = ops.filter((o) => keep.has(o)); }
    return { w: t.w, h: t.h, bg: t.avg, c: M[mi].color, ops }; });
  put('looks', JSON.stringify({ looks, soil: [SOIL.x0, SOIL.z0, SOIL.nx, SOIL.nz, VOX], n: out.length })); put('signs', JSON.stringify({ pics, at: signs }));
  return { parts: out.length, count, turns: turnList.length, signs: signs.length, pics: pics.length, trees: trees.length };
}
