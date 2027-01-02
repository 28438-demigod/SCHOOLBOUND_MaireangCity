// roblox/build/world.json -> what the school looks like (roblox/world/scene*, looks, signs*, trees*, soil*), read by
// lib/scene.luau. Everything becomes blocks, cylinders, balls and wedges; hard ground becomes thin plates that follow
// the ground, soft ground (grass, earth, gravel) one sheet of triangles (`sheet` below).
import { treesToKeep } from './world.mjs';
const CH = []; for (let c = 33; c < 127; c++) if (c !== 92 && c !== 93) CH.push(String.fromCharCode(c));
const N = CH.length; // (keep in step with lib/world.luau)
const big = (v, n) => { let s = ''; v = Math.max(0, Math.round(v)); for (let i = 0; i < n; i++) { s = CH[v % N] + s; v = Math.floor(v / N); } if (v) throw new Error('scene: a number too large'); return s; };
import { Way, GOOD } from '../../src/world/way.js';
export const VOX = 1, SOIL = { x0: -262, z0: -292, nx: 726, nz: 586 }; // the part of the ground that is made closely, in square metres
const BARE = 40.5; // from here on (of 0-99, smoothed) the ground is bare earth: a narrow bank keeps its width

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = (a) => Math.hypot(a[0], a[1], a[2]), unit = (a) => { const l = len(a) || 1; return mul(a, 1 / l); };
function quat(x, y, z) { // the turn whose axes are x, y, z
  const [a, b, c] = x, [d, e, f] = y, [g, h, i] = z, t = a + e + i; let q;
  if (t > 0) { const s = Math.sqrt(t + 1) * 2; q = [(f - h) / s, (g - c) / s, (b - d) / s, s / 4]; } else if (a > e && a > i) { const s = Math.sqrt(1 + a - e - i) * 2; q = [s / 4, (d + b) / s, (g + c) / s, (f - h) / s]; } else if (e > i) { const s = Math.sqrt(1 + e - a - i) * 2; q = [(d + b) / s, s / 4, (h + f) / s, (g - c) / s]; } else { const s = Math.sqrt(1 + i - a - e) * 2; q = [(g + c) / s, (h + f) / s, s / 4, (b - d) / s]; }
  if (q[3] < 0 || (q[3] === 0 && (q[0] < 0 || (q[0] === 0 && (q[1] < 0 || (q[1] === 0 && q[2] < 0)))))) q = q.map((v) => -v); return q;
}
export function heights(d) {
  const T = d.terrain, H = T.h; return (x, z) => { const fx = Math.min(T.nx - 1.001, Math.max(0, (x - T.x0) / T.step)), fz = Math.min(T.nz - 1.001, Math.max(0, (z - T.z0) / T.step)), i = Math.floor(fx), j = Math.floor(fz), tx = fx - i, tz = fz - j, k = j * T.nx + i, a = H[k], b = H[k + 1], c = H[k + T.nx], e = H[k + T.nx + 1]; return (tx + tz <= 1 ? a + tx * (b - a) + tz * (c - a) : e + (1 - tx) * (c - e) + (1 - tz) * (b - e)) / 1000; };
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

// The soft ground as one sheet: right-angled triangles, halved again and again until they follow the ground as closely as
// it matters there, so nothing stands out at their seams. Their corners are corners of the height data (every two metres).
// `soil`: what each square metre of SOIL is made of (0-3), `wide`: 1 at the edge of something hard, 2 well under it (nothing
// is made there), `cap`: how high the ground may stand under a floor, against the ground of the data; `fine`: things stand there.
// `ground(i, j, y)` tells how high the sheet ends up in the open, so that people walk on what one sees. `rough`: large pieces,
// for squares of LAND metres that are far away (scene.luau); every piece lies in one such square.
export const LAND = 64;
const NEAR = globalThis.NEARTOL ?? [[-0.7, 0.7], [-0.25, 0.25], [-0.13, 0.13]], FINE = [-0.025, 0.025], ROUGH = globalThis.ROUGHTOL ?? [-0.55, 0.35], LEAST = globalThis.ROUGHLEAST ?? 4;
function sheet(d, soil, wide, cap, fine, ground, rough) {
  const { nx, nz, x0, z0 } = SOIL, T = d.terrain, st = T.step, K = 9, D = 1 << K, S = D + 1, near = new Uint8Array(nx * nz), Y = new Float32Array(S * S), LO = new Float32Array(S * S), HI = new Float32Array(S * S), open = new Uint8Array(S * S), FACE = new Float32Array(S * S), NX = nx / st, NZ = nz / st, CELL = LAND / st, i0 = (x0 - T.x0) / st, j0 = (z0 - T.z0) / st;
  const mark = (x, z, r, v) => { for (let j = Math.max(0, Math.floor(z - r - z0)); j <= Math.min(nz - 1, Math.floor(z + r - z0)); j++) for (let i = Math.max(0, Math.floor(x - r - x0)); i <= Math.min(nx - 1, Math.floor(x + r - x0)); i++) if (near[j * nx + i] < v) near[j * nx + i] = v; };
  for (const [r, v] of [[45, 1], [14, 2]]) { for (const n of d.nodes) mark(n[0], n[1], r, v); for (const p of d.roadPts) mark(p[0], p[1], r - 2, v); }
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const k = j * S + i, g = T.h[Math.min(T.nz - 1, j + j0) * T.nx + Math.min(T.nx - 1, i + i0)] / 1000; let some = 0, all = 1, mid = 0, c = 0, n = 0, f = 0, in_ = 0;
    for (let b = -2; b < 2; b++) for (let a = -2; a < 2; a++) { const u = i * st + a, v = j * st + b; if (u < 0 || v < 0 || u >= nx || v >= nz) { all = 0; continue; } const q = v * nx + u; in_ = 1; if (wide[q]) { some = 1; if (a > -2 && b > -2 && a < 1 && b < 1) mid = 1; c = Math.min(c, cap[q]); } if (wide[q] !== 2) all = 0; n = Math.max(n, near[q]); f |= fine[q]; }
    let y, lo, hi;
    if (!in_) { y = -0.02; lo = -3; hi = 3; } else if (all) { y = Math.min(-0.06, c - 0.03); lo = -9; hi = Math.min(-0.02, c); } else if (some) { hi = Math.min(-0.003, c); y = Math.min(mid ? -0.03 : -0.012, hi - 0.005); lo = Math.min(-0.1, y - 0.05); if (rough) { y = hi - 0.25; lo = y - 0.5; } }
    else { open[k] = 1; y = 0; [lo, hi] = rough ? ROUGH : f ? FINE : NEAR[n]; }
    Y[k] = g + y; LO[k] = g + lo; HI[k] = g + hi;
  }
  // the kind of ground in the triangle a, b, c: -1 none (all of it well under something hard), -2 several
  const kindOf = (ax, ay, bx, by, cx, cy) => { let r = -1; const l = Math.min(ax, bx, cx) * st, t = Math.min(ay, by, cy) * st, e = Math.min(nx, Math.max(ax, bx, cx) * st), f = Math.min(nz, Math.max(ay, by, cy) * st), s = Math.sign((bx - ax) * (cy - ay) - (by - ay) * (cx - ax));
    for (let y = t; y < f; y++) for (let x = l; x < e; x++) { const px = (x + 0.5) / st, py = (y + 0.5) / st; if (((bx - ax) * (py - ay) - (by - ay) * (px - ax)) * s < 0 || ((cx - bx) * (py - by) - (cy - by) * (px - bx)) * s < 0 || ((ax - cx) * (py - cy) - (ay - cy) * (px - cx)) * s < 0) continue; const k = y * nx + x; if (wide[k] === 2) continue; if (r === -1) r = soil[k]; else if (r !== soil[k]) return -2; }
    return r; };
  const bareAt = (x, y) => T.earth[Math.min(T.nz - 1, y + j0) * T.nx + Math.min(T.nx - 1, x + i0)] - BARE;
  const dry = (ax, ay, bx, by, cx, cy) => { for (let y = Math.min(ay, by, cy) * st; y < Math.min(nz, Math.max(ay, by, cy) * st); y++) for (let x = Math.min(ax, bx, cx) * st; x < Math.min(nx, Math.max(ax, bx, cx) * st); x++) if (soil[y * nx + x] > 1) return true; return false; };
  const bad = (ax, ay, bx, by, cx, cy) => { // does the plane through a, b, c leave what the ground allows somewhere?
    const leg = Math.max(Math.abs(ax - cx), Math.abs(ay - cy)), l = Math.min(ax, bx, cx), t = Math.min(ay, by, cy), e = Math.max(ax, bx, cx), f = Math.max(ay, by, cy); if (l >= NX || t >= NZ) return false; if ((e > NX || f > NZ) && leg > 16 || Math.max(e - l, f - t) > CELL) return true; if (rough && leg <= LEAST && (leg < 2 || l % CELL && t % CELL && e % CELL && f % CELL)) return false; // (closer at the edge of its square: there it meets the fine one)
   
    const ya = Y[ay * S + ax], yb = Y[by * S + bx], yc = Y[cy * S + cx], q = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
    for (let y = t; y <= f; y++) for (let x = l; x <= e; x++) { const wc = ((bx - ax) * (y - ay) - (by - ay) * (x - ax)) / q, wa = ((cx - bx) * (y - by) - (cy - by) * (x - bx)) / q, wb = 1 - wa - wc; if (wa < 0 || wb < 0 || wc < 0) continue; const k = y * S + x, p = ya * wa + yb * wb + yc * wc; if (p < LO[k] - 1e-4 || p > HI[k] + 1e-4) return true; }
    // (in the middle of a square of the data the ground the game reckons with lies half way between two of its corners)
    for (let y = t; y < f; y++) for (let x = l; x < e; x++) { const X = x + 0.5, Z = y + 0.5, wc = ((bx - ax) * (Z - ay) - (by - ay) * (X - ax)) / q, wa = ((cx - bx) * (Z - by) - (cy - by) * (X - bx)) / q, wb = 1 - wa - wc; if (wa < -1e-9 || wb < -1e-9 || wc < -1e-9) continue; const k = y * S + x; if (Math.abs(ya * wa + yb * wb + yc * wc - (Y[k + 1] + Y[k + S]) / 2) > Math.min(1, HI[k] - LO[k]) / 2 + 0.06) return true; }
    return (!rough || leg > 8) && kindOf(ax, ay, bx, by, cx, cy) === -2; };
  const split = new Uint8Array(S * S);
  for (let i = D * D * 4 - 3; i >= 0; i--) { // the finest first: whoever halves a triangle halves its neighbour over the long side too
    let id = i + 2, ax = 0, ay = 0, bx = 0, by = 0, cx = 0, cy = 0; if (id & 1) bx = by = cx = D; else ax = ay = cy = D;
    while ((id >>= 1) > 1) { const mx = (ax + bx) >> 1, my = (ay + by) >> 1; if (id & 1) { bx = ax; by = ay; ax = cx; ay = cy; } else { ax = bx; ay = by; bx = cx; by = cy; } cx = mx; cy = my; }
    if ((ax + bx) & 1 || (ay + by) & 1) continue; const m = ((ay + by) >> 1) * S + ((ax + bx) >> 1); if (split[m] || bad(ax, ay, bx, by, cx, cy)) { split[m] = 1; split[cy * S + cx] = 1; }
  }
  const leaves = new Map(), out = [], at = (x, y) => [x0 + x * st, Y[y * S + x], z0 + y * st];
  const go = (ax, ay, bx, by, cx, cy) => { const mx = (ax + bx) / 2, my = (ay + by) / 2; if (Number.isInteger(mx) && Number.isInteger(my) && split[my * S + mx]) { go(cx, cy, ax, ay, mx, my); go(bx, by, cx, cy, mx, my); return; } if (Math.min(ax, bx, cx) >= NX || Math.min(ay, by, cy) >= NZ) return;
    { const l = Math.min(ax, bx, cx), t = Math.min(ay, by, cy), e = Math.max(ax, bx, cx), f = Math.max(ay, by, cy), q = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax); for (let y = t; y <= f; y++) for (let x = l; x <= e; x++) { const wc = ((bx - ax) * (y - ay) - (by - ay) * (x - ax)) / q, wa = ((cx - bx) * (y - by) - (cy - by) * (x - bx)) / q, wb = 1 - wa - wc; if (wa < -1e-9 || wb < -1e-9 || wc < -1e-9) continue; const v = FACE[y * S + x] = Y[ay * S + ax] * wa + Y[by * S + bx] * wb + Y[cy * S + cx] * wc; if (open[y * S + x]) ground(x + i0, y + j0, v); } }
    let kind = kindOf(ax, ay, bx, by, cx, cy); if (kind === -1) return;
    const small = !rough && Math.abs(ax - bx) + Math.abs(ay - by) <= 2 && kind !== 2 && !dry(ax, ay, bx, by, cx, cy);
    if (small) { const k = [bareAt(ax, ay), bareAt(bx, by), bareAt(cx, cy)].map((v) => v > 0); kind = k[0] === k[1] && k[1] === k[2] ? +k[0] : 0.5;
    } else if (kind === -2) { const x = Math.min(nx - 1, Math.floor((ax + bx + cx) * st / 3)), y = Math.min(nz - 1, Math.floor((ay + by + cy) * st / 3)); kind = soil[y * nx + x]; }
    const key = mx + ' ' + my, o = leaves.get(key), A = at(ax, ay), B = at(bx, by), C = at(cx, cy); if (o && o.kind === kind && kind !== 0.5 && Math.abs(o.C[1] + C[1] - A[1] - B[1]) < (rough ? 0.3 : 0.03) && !(ax === bx && ax % CELL === 0 || ay === by && ay % CELL === 0)) { o.E = C; return; }
    // the smallest squares are cut the way the ground the game reckons with is cut
    if (o && !o.E && Math.abs(ax - bx) === 1 && Math.abs(ay - by) === 1 && (ax - bx) * (ay - by) > 0) { const E = o.C, k = o.kind; o.A = C; o.B = E; o.C = A; const t = { kind: k === kind ? kind : k, A: E, B: C, C: B, small: small && o.small }; o.small = t.small; if (!t.small) { if (t.kind === 0.5) t.kind = 0; if (o.kind === 0.5) o.kind = 0; } out.push(t); return; }
    const t = { kind, A, B, C, small }; leaves.set(key, t); out.push(t); };
  go(0, 0, D, D, D, 0); go(D, D, 0, 0, 0, D);
  // where grass meets bare earth the edge runs across the triangle, as straight as on the web: the lone corner is laid on the rest
  for (const t of [...out]) if (t.small && !t.E) {
    const p = [t.A, t.B, t.C], F = p.map((q) => bareAt(Math.round((q[0] - x0) / st), Math.round((q[2] - z0) / st))), k = F.map((v) => v > 0), L = k[0] === k[1] ? (k[2] === k[0] ? -1 : 2) : k[2] === k[0] ? 1 : 0;
    if (L < 0) { t.kind = +k[0]; continue; } const to = (n) => add(p[L], mul(sub(p[n], p[L]), F[L] / (F[L] - F[n]))), P = to((L + 1) % 3), Q = to((L + 2) % 3);
    t.kind = k[L] ? 0 : 1; if (len(cross(sub(P, p[L]), sub(Q, p[L]))) > 0.16) out.push({ kind: 1 - t.kind, A: p[L], B: P, C: Q, over: true });
  }
  // `ridge`: how much steeper the ground falls away beyond one of its sides
  const face = (x, z) => { const u = Math.min(D - 1.001, Math.max(0, (x - x0) / st)), v = Math.min(D - 1.001, Math.max(0, (z - z0) / st)), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * S + i; return (FACE[k] * (1 - a) + FACE[k + 1] * a) * (1 - b) + (FACE[k + S] * (1 - a) + FACE[k + S + 1] * a) * b; };
  for (const t of out) { if (t.over) continue; const { A, B, C } = t, n = cross(sub(A, C), sub(B, C)), P = t.E ? [A, C, B, t.E] : [A, B, C], m = mul(P.reduce(add), 1 / P.length); t.ridge = 0; P.forEach((p, i) => { const q = P[(i + 1) % P.length], e = mul(add(p, q), 0.5), f = unit([e[0] - m[0], 0, e[2] - m[2]]), x = e[0] + f[0] * 0.9, z = e[2] + f[2] * 0.9; if (x < x0 || z < z0 || x > x0 + nx || z > z0 + nz) return; t.ridge = Math.max(t.ridge, (e[1] - ((x - e[0]) * n[0] + (z - e[2]) * n[2]) / n[1] - face(x, z)) / 0.9); }); }
  if (globalThis.STAT) globalThis.STAT({ out, near, wide, nx, nz, x0, z0 }); return out;
}

// what a material of the web game is in Roblox
const STUFF = [
  [/^(concrete|grime|doorOld|plazaDecal|volleyDecal|gravelDecal|roofAsb|roofOld|drainWet)/, 'Concrete'], [/^(wood|carton)/, 'Wood'], [/^roofRust/, 'CorrodedMetal'], [/^roof(MaroonTile|Red|Orange)/, 'ClayRoofTiles'], [/^(roof|clad)/, 'Plastic'],
  [/Tile$|^hallFloor/, 'CeramicTiles'], [/(Plain|Win|Vent)$|^(white|green|ceiling|turquoise|watGold|watSky|watWall|watRust|watBlue|watBay)$/, 'Plaster'], [/^(marble|watStone)/, 'Marble'], [/^(road|oldAsphalt|asphalt$)/, 'Asphalt'], [/^(potGreen|creeper)/, 'LeafyGrass'], [/^(fieldDecal|weed)/, 'Grass'],
  [/^trackDecal/, 'Sand'], [/^brick/, 'Brick'], [/^stoneWall/, 'Cobblestone'], [/^(temple(Old|Sand|Red|Post)|lilac|lilacDark|blue|cream|sky|lime|yellow|pink)$/, 'Plaster'], [/^(metal|steel)$/, 'Metal'],
  [/^(oldStone|hillStone)/, 'Rock'], [/^(court|templeDecal)$/, 'Concrete'], [/^(home(Ceil|Cream)|temple(Cream|Ped))$/, 'Plaster'], [/^(home(Cloth|Rug)|kioskCloth)$/, 'Fabric'], [/^(red|teal|orange|darkGray|kioskGreen|shutterSage|door(LightBlue|Yellow))$/, 'Plastic'],
  [/^dumpEarth|^trashHeap/, 'Ground'], [/^gravel/, 'Pebble'], [/^(fabric|curtain|awning|umbrella|tarp)/, 'Fabric'], [/^(glass|puddle)/, 'Glass'],
]; // (what is not in here is smooth)
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
// Greens and earth as they are in the sun, not as a marker draws them (user: bright is right, glaring is not): a third of the colour goes.
const calm = ([r, g, b], k = 0.66, v = 0.93) => { const l = 0.3 * r + 0.59 * g + 0.11 * b; return [r, g, b].map((q) => Math.round(Math.min(255, (l + (q - l) * k) * v))); };
// Clearer and lighter than on the web: Roblox's materials take light away. Grey stays grey, and what is meant to be black, black.
function vivid([r, g, b], little = 1) {
  const v = Math.max(r, g, b) / 255, s = v ? 1 - Math.min(r, g, b) / 255 / v : 0; if (v < 0.22) return [r, g, b];
  const up = v + (1 - v) * (s < 0.12 ? 0.2 : 0.12) * little - (v > 0.9 ? (v - 0.9) * 0.5 : 0), S = s < 0.06 ? s : Math.min(0.8, s * (g > r && g > b ? 0.72 : 0.88));
  return [r, g, b].map((q) => Math.round(255 * up * (1 - S * (s ? (1 - q / 255 / v) / s : 0))));
}
function lookOf(m) {
  let c = hex(m.color); const face = /(Win|Vent)$/.test(m.key), sign = /^(sign:|tex:|board|whiteboard|emblem|flagTex|mural)/.test(m.key); if (m.tex && !face && m.tex.alpha > 0.01) c = c.map((v, i) => Math.round(v * m.tex.avg[i] / 255)); if (face) c = c.map((v) => Math.round(v * 0.97));
  let s = 'SmoothPlastic'; if (!sign) for (const [r, n] of STUFF) if (r.test(m.key)) { s = n; break; }
  if (!sign) c = vivid(c, s === 'Asphalt' ? 0.4 : 1);
  if (m.key === 'plazaDecal') c = [205, 206, 201]; if (m.key === 'roadDecal') c = [106, 106, 110];
  const o = { c, m: s }; if (s === 'Plaster' && m.key !== 'ceiling' || /^(concrete|concreteDark|brick|grime)$/.test(m.key) || face) o.wall = 1; // (gets streaks of rain and a damp foot)
  if (/Decal$/.test(m.key)) o.flat = 1; // (lies on the ground: casts no shadow)
  if (m.key === 'gold') o.r = 0.12; else if (m.key === 'steel') o.r = 0.08; if (m.opacity < 1) o.t = s === 'Glass' && m.key === 'glass' ? 0.55 : Math.round((1 - m.opacity) * 100) / 100; if (m.key === 'netMesh') { o.t = 0.72; o.c = [240, 240, 240]; } if (m.key === 'creeper') o.t = 0.25; if (m.key === 'mirror') { o.t = 0; o.r = 0.35; } if (m.key === 'marble') o.r = 0.05;
  if (m.emissive) { if (m.key === 'lampOn') { o.m = 'Neon'; o.lamp = 1; } else if (m.key === 'screen') { o.c = [38, 70, 120]; o.m = 'Neon'; } }
  return o;
}

// Which faces of walls stand in the rain: nothing right in front of them, and two metres out (the eaves end before that) the open sky. [number of the part, faces: 1 right 2 left 4 back 8 front]
function rained(walls, over) {
  const grid = new Map(), cell = (x, z) => Math.floor(x / 4) + ',' + Math.floor(z / 4); for (const o of over) for (let i = Math.floor(o[0] / 4); i <= Math.floor(o[1] / 4); i++) for (let j = Math.floor(o[4] / 4); j <= Math.floor(o[5] / 4); j++) { const k = i + ',' + j; let l = grid.get(k); if (!l) grid.set(k, l = []); l.push(o); }
  const list = []; for (const [n, c, x, z, sx, sy, sz] of walls) { let f = 0, area = 0;
    for (const [bit, a, s, D, W] of [[1, x, 1, sx, sz], [2, x, -1, sx, sz], [4, z, 1, sz, sx], [8, z, -1, sz, sx]]) { if (W < 0.28) continue; const t = a === x ? z : x; let free = 0;
      const foot = c[1] - sy / 2, hit = (q, low, high, area) => (grid.get(cell(q[0], q[2])) || []).some((o) => o[6] !== n && q[0] > o[0] && q[0] < o[1] && q[2] > o[4] && q[2] < o[5] && o[3] > low && o[2] < high && (o[1] - o[0]) * (o[5] - o[4]) > area), to = (u, far) => add(add(c, mul(a, s * (D / 2 + far))), mul(t, u * W));
      for (const u of [-0.3, 0, 0.3]) if (!hit(to(u, 0.12), foot + 0.5, foot + sy - 0.5, 0) && !hit(to(u, 2), foot + 1.2, 1e9, 0.4)) free++; // (right behind something; in a room)
      if (free >= 2) { f |= bit; area += W * sy; } }
    if (f) list.push([n, f, area]); }
  return list;
}
export function writeScene(d, put) {
  const school = heights(d), far = new Way(null, null, d.way), h = (x, z) => { const y = x > 700 ? far.h(x, z) : null; return y == null ? school(x, z) : y + 0.03; }, M = d.mats, keys = M.map((m) => m.key), looks = M.map(lookOf), find = (k) => keys.indexOf(k);
  const extra = (o) => { looks.push(o); return looks.length - 1; };
  const paneDark = extra({ c: [58, 86, 106], m: 'Glass', r: 0.12 }), paneBar = extra({ c: [201, 214, 220], m: 'SmoothPlastic' }), hole = extra({ c: [96, 100, 98], m: 'SmoothPlastic' }), paint = extra({ c: [236, 236, 228], m: 'SmoothPlastic' }), blade = extra({ c: calm([118, 172, 58]), m: 'SmoothPlastic' }), farGreen = extra({ c: calm([92, 158, 62]), m: 'Grass' });
  const turns = new Map(), turnList = []; const turn = (x, y, z) => { const s = quat(x, y, z).map((v) => big((v + 1) * 389000, 3)).join(''); let i = turns.get(s); if (i === undefined) { i = turnList.length; turns.set(s, i); turnList.push(s); } return i; };
  const out = [], count = {}, walls = [], over = [];
  // k: b box, c cylinder (along x), s ball, w wedge; layer 0: always there, 1: seen from 130 m, 2: from 45 m
  const part = (k, mi, c, x, y, z, sx, sy, sz, layer, why = 'part') => {
    if (dot(cross(x, y), z) < 0) z = mul(z, -1); const size = [sx, sy, sz].map((v) => Math.max(0.015, v));
    if (layer < 5 || layer > 8) { const r = [0, 1, 2].map((i) => (Math.abs(x[i]) * sx + Math.abs(y[i]) * sy + Math.abs(z[i]) * sz) / 2); over.push([c[0] - r[0], c[0] + r[0], c[1] - r[1], c[1] + r[1], c[2] - r[2], c[2] + r[2], out.length]); if (k === 'b' && looks[mi].wall && y[1] > 0.995 && sy > 0.8) walls.push([out.length, c, x, z, sx, sy, sz]); }
    out.push(k + String.fromCharCode(48 + layer) + big(mi, 2) + c.map((v, i) => (i === 1 ? big((v + 50) * 3500, 3) : big((v + (i ? 2300 : 900)) * 22000, 4))).join('') + size.map((v) => big(v * 40000, 4)).join('') + big(turn(x, y, z), 3)); count[why] = (count[why] || 0) + 1;
  };
  const layerOf = (m, detail) => (m < 0.34 ? 2 : m < 1.3 || detail ? 1 : 0);
  const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1];
  // a triangle `t` thick, its face in the plane of the points and its body below it: two wedges back to back
  const tri = (a, b, c, t, mi, layer, why) => {
    const q = [[a, b, c], [b, c, a], [c, a, b]].map((p) => [len(sub(p[2], p[1])), p]).sort((p, r) => r[0] - p[0])[0][1]; [a, b, c] = q; // b-c is the longest side, a stands over it
    let n = unit(cross(sub(b, a), sub(c, a))); if (n[1] < 0) { [b, c] = [c, b]; n = mul(n, -1); }
    const bc = unit(sub(c, b)), foot = add(b, mul(bc, dot(sub(a, b), bc))), up = sub(a, foot), H = len(up); if (H < 0.01) return; const u = mul(up, 1 / H), down = mul(n, -t / 2);
    for (const [e, s] of [[b, 1], [c, -1]]) { const L = Math.abs(dot(sub(foot, e), bc)); if (L < 0.02) continue; // (Roblox's wedge: low at -z, high at +z)
      const z = mul(bc, s), x = cross(u, z), more = Math.min(0.003, 0.02 * L / H), m = add(add(mul(add(a, e), 0.5), down), add(mul(z, more / 2), mul(u, more * H / L / 2))); part('w', mi, m, x, u, z, t, H * (1 + more / L), L + more, layer, why); } // (they overlap by a few millimetres)
  };

  // the same triangle with `m` metres more on every side: pieces of one surface overlap a little, so no dark cracks show between them
  const grow = (a, b, c, m) => { const A = len(sub(b, c)), B = len(sub(c, a)), C = len(sub(a, b)), P = A + B + C, r = len(cross(sub(b, a), sub(c, a))) / P, i = mul(add(add(mul(a, A), mul(b, B)), mul(c, C)), 1 / P), f = Math.min(1.25, 1 + m / Math.max(1e-6, r)); return [a, b, c].map((v) => add(i, mul(sub(v, i), f))); };

  // ------------------------------------------------- what the web game paints, as thin bars --
  const joint = extra({ c: [183, 184, 179], m: 'SmoothPlastic' }), split = extra({ c: [176, 176, 170], m: 'SmoothPlastic' }),
    // What is narrower than a dot of the screen flickers as one moves (user): lines on the ground are wide and near the colour of what
    // they lie on, and each goes before it gets that narrow. HAIR: joints and cracks; LINE: the lines of a road (lib/scene.luau: FAR).
    HAIR = 9, FOLD = 11, LINE = 12, lineWhite = extra({ c: [204, 204, 196], m: 'SmoothPlastic' }), turf = extra({ c: calm([104, 182, 60]), m: 'Grass', flat: 1 }), turf2 = extra({ c: calm([90, 166, 52]), m: 'Grass', flat: 1 });
  const cut = (pts, k, v) => { const q = []; pts.forEach((a, i) => { const b = pts[(i + 1) % pts.length], u = a[k] - v, w = b[k] - v; if (Math.abs(u) < 1e-9) q.push(a); else if (u * w < 0) q.push(a.map((e, n) => e + (b[n] - e) * u / (u - w))); }); return q.length === 2 && len(sub(q[0], q[1])) > 0.12 ? q : null; }; // where the plane `coordinate k = v` cuts a flat piece
  // the joints between slabs of concrete, 4 m each way, on a piece of a yard
  const joints = (pts, n) => { for (const k of [0, 2]) { const v = pts.map((q) => q[k]); for (let i = Math.ceil((Math.min(...v) + 0.02) / 4); i * 4 < Math.max(...v) - 0.02; i++) { const q = cut(pts, k, i * 4); if (!q) continue; const f = unit(sub(q[1], q[0])), side = unit(cross(n, f)); part('b', joint, add(mul(add(q[0], q[1]), 0.5), mul(n, -0.006)), f, n, side, len(sub(q[1], q[0])) + 0.01, 0.022, 0.05, HAIR, 'joints'); } } };
  // the folds of a roof of metal sheets: bars down the slope through the sheet, so they show from below too
  const folds = (mi, pts, th, gap = 0.8) => { let n = unit(cross(sub(pts[1], pts[0]), sub(pts[2], pts[0]))); if (n[1] < 0) n = mul(n, -1); if (n[1] > 0.9995 || n[1] < 0.3) return; const g = unit(sub([0, -1, 0], mul(n, -n[1]))), a = cross(n, g), at = pts.map((q) => dot(q, a));
    for (let i = Math.ceil((Math.min(...at) + 0.05) / gap); i * gap < Math.max(...at) - 0.05; i++) { const q = cut(pts.map((e, j) => [at[j], e[0], e[1], e[2]]), 0, i * gap); if (!q) continue; const A = q[0].slice(1), B = q[1].slice(1); part('b', mi, add(mul(add(A, B), 0.5), mul(n, -th / 2)), unit(sub(B, A)), n, cross(unit(sub(B, A)), n), len(sub(B, A)), th + 0.07, 0.1, FOLD, 'folds'); } };

  // ---------------------------------------------------------------- the ground --
  const cover = new Uint16Array(SOIL.nx * SOIL.nz), soil = new Uint8Array(SOIL.nx * SOIL.nz), cap = new Float32Array(SOIL.nx * SOIL.nz).fill(-0.03); // cover: which of nine points of a square metre are under something hard; cap: how high the ground may stand there
  const cx = (i) => SOIL.x0 + (i + 0.5) * VOX, cz = (j) => SOIL.z0 + (j + 0.5) * VOX;
  const cells = (x0, x1, z0, z1, f) => { for (let j = Math.max(0, Math.floor((z0 - SOIL.z0) / VOX)); j <= Math.min(SOIL.nz - 1, Math.floor((z1 - SOIL.z0) / VOX)); j++) for (let i = Math.max(0, Math.floor((x0 - SOIL.x0) / VOX)); i <= Math.min(SOIL.nx - 1, Math.floor((x1 - SOIL.x0) / VOX)); i++) f(j * SOIL.nx + i, cx(i), cz(j)); };
  // (without its small patches: the web lets grass and earth run into each other, here there is an edge between them)
  { const T = d.terrain, w = T.nx, n = T.nz; let a = Float32Array.from(T.earth); for (let k = 0; k < 3; k++) for (const [u, v] of [[1, 0], [0, 1]]) { const b = new Float32Array(a.length); for (let j = 0; j < n; j++) for (let i = 0; i < w; i++) b[j * w + i] = (a[Math.max(0, j - v) * w + Math.max(0, i - u)] + 2 * a[j * w + i] + a[Math.min(n - 1, j + v) * w + Math.min(w - 1, i + u)]) / 4; a = b; } d.terrain.earth = a; }
  { const T = d.terrain, E = (a, b) => T.earth[Math.min(T.nz - 1, b) * T.nx + Math.min(T.nx - 1, a)]; for (let j = 0; j < SOIL.nz; j++) for (let i = 0; i < SOIL.nx; i++) { const u = (cx(i) - T.x0) / T.step, v = (cz(j) - T.z0) / T.step, a = Math.floor(u), b = Math.floor(v), f = u - a, g = v - b; if ((E(a, b) * (1 - f) + E(a + 1, b) * f) * (1 - g) + (E(a, b + 1) * (1 - f) + E(a + 1, b + 1) * f) * g >= BARE) soil[j * SOIL.nx + i] = 1; } }
  const SOFT = { dirtDecal: 1, shoulderDecal: 1, dryDecal: 2, gravelDecal: 3, stonyDecal: 3 }, kinds = [[116, 196, 66, 'Grass'], [211, 173, 124, 'Ground'], [172, 204, 82, 'Grass'], [212, 196, 166, 'Ground']].map(([r, g, b, m], i) => [...calm([r, g, b], i % 2 ? 0.74 : 0.64), m]).map(([r, g, b, m]) => [-2, -1, 0, 1, 2].map((k) => extra({ c: [r, g, b].map((v, i) => Math.min(255, Math.round(v * (1 + k * (i === 1 ? 0.022 : 0.034))))), m, flat: 1 })));
  // each kind of soft ground has five tones, in patches as large as a yard with smaller ones in them
  const rough = (x, z, s) => { const r = (i, j) => { const v = Math.sin(i * 127.1 + j * 311.7 + s) * 43758.5453; return v - Math.floor(v); }, u = x / s, v = z / s, i = Math.floor(u), j = Math.floor(v), a = (u - i) ** 2 * (3 - 2 * (u - i)), b = (v - j) ** 2 * (3 - 2 * (v - j)); return (r(i, j) * (1 - a) + r(i + 1, j) * a) * (1 - b) + (r(i, j + 1) * (1 - a) + r(i + 1, j + 1) * a) * b; };
  const tone = (kind, x, z) => kinds[kind][Math.max(0, Math.min(4, Math.round(((rough(x, z, 34) * 0.62 + rough(x, z, 9) * 0.38) - 0.5) * 7 + 2)))];
  const point = (i, x, z) => [x + (i % 3 - 1) * 0.4, z + (Math.floor(i / 3) - 1) * 0.4], hide = (k, x, z, test) => { for (let i = 0; i < 9; i++) if (test(...point(i, x, z))) cover[k] |= 1 << i; };
  const along = (pts, w) => { for (let i = 1; i < pts.length; i++) { const [ax, az] = pts[i - 1], [bx, bz] = pts[i], L = Math.hypot(bx - ax, bz - az) || 1; cells(Math.min(ax, bx) - w, Math.max(ax, bx) + w, Math.min(az, bz) - w, Math.max(az, bz) + w, (k, x, z) => { const t = Math.min(1, Math.max(0, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / L / L)); if (Math.hypot(x - ax - (bx - ax) * t, z - az - (bz - az) * t) <= w / 2 + 0.8) hide(k, x, z, (X, Z) => { const u = Math.min(1, Math.max(0, ((X - ax) * (bx - ax) + (Z - az) * (bz - az)) / L / L)); return Math.hypot(X - ax - (bx - ax) * u, Z - az - (bz - az) * u) < w / 2; }); }); } };
  const wider = ([a, b, c, e]) => [a - VOX, b + VOX, c - VOX, e + VOX];
  const box2 = (p) => [Math.min(...p.map((q) => q[0])), Math.max(...p.map((q) => q[0])), Math.min(...p.map((q) => q[1])), Math.max(...p.map((q) => q[1]))];
  // How high what is laid on the ground lies over it. (On the web these are pictures on the ground, up to 9 cm over it, and nobody
  // sees that shoes sink in them; here they are slabs: people stand on `h`, so they lie as low as they can and still hide each other
  // in the right order.) `level`: a plate comes nowhere lower than that, soft ones nowhere higher.
  const lay = (key, l) => (SOFT[key] ? Math.min(0.012, Math.max(0, (l - 0.03) * 0.8)) : 0.014 + Math.min(0.026, Math.max(0, (l - 0.03) * 0.5)) + (key === 'volleyDecal' ? 0.006 : 0)), FRAME = 0.028;
  const spread = (P, n, lift, pts) => { let lo = 1e9, hi = -1e9; for (const [x, z] of pts) { const e = P[1] - ((x - P[0]) * n[0] + (z - P[2]) * n[2]) / n[1] - h(x, z) - lift; lo = Math.min(lo, e); hi = Math.max(hi, e); } return [lo, hi]; };
  const level = ([lo, hi], soft) => (soft ? Math.min(0, 0.012 - hi) : Math.max(0, -0.004 - lo));
  // where the ground bows, a plate of earth (through P, upright n) lies lower than it in places: no grass comes through there
  const under = (P, n, box, test) => cells(...box, (k, x, z) => { for (let i = 0; i < 9; i++) { const [X, Z] = point(i, x, z); if (test(X, Z)) cap[k] = Math.min(cap[k], P[1] - ((X - P[0]) * n[0] + (Z - P[2]) * n[2]) / n[1] - h(X, Z) - 0.03); } });
  // ------------------------------------------------- what years of traffic leave on a road --
  // thin pieces a few millimetres over the plate they lie on (C: a point of it, f along, up, side). t: how far over it
  const worn = (o) => { let i; return () => (i ??= extra(o)); }, TAR = worn({ c: [60, 60, 62], m: 'SmoothPlastic', flat: 1 }), PATCH = worn({ c: [70, 71, 75], m: 'Asphalt', flat: 1 }), PALE = worn({ c: [136, 134, 130], m: 'Asphalt', flat: 1 }), TRACK = worn({ c: [84, 84, 88], m: 'Asphalt', flat: 1 }), OIL = worn({ c: [60, 59, 60], m: 'SmoothPlastic', flat: 1 }), SKID = worn({ c: [58, 58, 60], m: 'Asphalt', flat: 1 }), IRON = worn({ c: [104, 106, 108], m: 'DiamondPlate', flat: 1 }), SAND = worn({ c: calm([202, 178, 142], 0.7), m: 'Sand', flat: 1 }), ZEBRA = worn({ c: [232, 232, 226], m: 'SmoothPlastic', flat: 1 }), RUMBLE = worn({ c: [226, 190, 78], m: 'SmoothPlastic', flat: 1 }), STUD = worn({ c: [244, 236, 200], m: 'SmoothPlastic', r: 0.2 }), DUST = worn({ c: [176, 174, 166], m: 'Concrete', flat: 1 }), DAMP = worn({ c: [150, 149, 143], m: 'Concrete', flat: 1 }), MOSS = worn({ c: [122, 134, 104], m: 'Concrete', flat: 1 });
  let seed = 7; const rnd = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (seed % 100000) / 100000 * (b - a); };
  const onto = (C, f, up, side) => { const at = (u, v, t) => add(add(add(C, mul(f, u)), mul(side, v)), mul(up, t)), dir = (a) => add(mul(f, Math.cos(a)), mul(side, Math.sin(a)));
    const flat = (m, u, v, a, l, w, t, layer) => { const x = dir(a); part('b', m, at(u, v, t - 0.0075), x, up, cross(x, up), l, 0.015, w, layer, 'wear'); };
    const disc = (m, u, v, r, t, layer) => part('c', m, at(u, v, t - 0.0075), up, f, cross(up, f), 0.015, r * 2, r * 2, layer, 'wear');
    const crack = (m, u, v, a, n, l, w, t, in_) => { for (let i = 0; i < n; i++) { const b = a + rnd(-0.75, 0.75), L = l * rnd(0.6, 1.3), U = u + Math.cos(b) * L, V = v + Math.sin(b) * L; if (in_ && !(in_(u, v) && in_(U, V))) break; flat(m, (u + U) / 2, (v + V) / 2, b, L + w * 0.7, w * rnd(0.7, 1.2), t, HAIR); if (i && rnd() < 0.35) { const q = b + (rnd() < 0.5 ? -1 : 1) * rnd(0.7, 1.2), k = L * rnd(0.5, 0.9), e = [U + Math.cos(q) * k, V + Math.sin(q) * k]; if (!in_ || in_(...e)) flat(m, (U + e[0]) / 2, (V + e[1]) / 2, q, k, w * 0.7, t, HAIR); } u = U; v = V; } };
    return { flat, disc, crack }; };
  // the road past the school: two lanes with their wheel tracks, mended places, cracks sealed with tar, sand along the edges, covers, studs
  const traffic = (C, f, up, side, L, w, run) => {
    const { flat, disc, crack } = onto(C, f, up, side), T0 = 0.0035, T1 = 0.006, T2 = 0.0085, T3 = 0.011, lane = w / 4, here = (u, v) => Math.abs(u) < L / 2 - 0.05 && Math.abs(v) < w / 2 - 0.35;
    for (const s of [-1, 1]) for (const o of [-0.78, 0.78]) flat(TRACK(), 0, s * lane + o, 0, L + 0.06, 0.52, T0, 1); // where the wheels run
    for (const s of [-1, 1]) for (let k = 0, n = Math.max(1, Math.round(L / 2.4)); k < n; k++) { const l = L / n, u = -L / 2 + (k + rnd(0.3, 0.7)) * l; if (rnd() < 0.75) for (let i = 0; i < 2; i++) { const e = s * (w / 2 + 0.05), q = rnd(0.25, 0.7), b = l * rnd(0.3, 0.75), c = u + rnd(-0.9, 0.9), at = (a, v) => add(add(add(C, mul(f, a)), mul(side, v)), mul(up, T3 + 0.004 + i * 0.0015)); const P = [at(c - b, e), at(c + b, e), at(c + rnd(-0.6, 0.6) * b, e - s * q)]; if (![c - b, c, c + b].some((a) => { const o = at(a, e + s * 0.5); return paved.some((t) => inside(t, o[0], o[2])); })) tri(...P, 0.015, SAND(), 1, 'wear'); } for (let i = 0; i < 4; i++) if (rnd() < 0.55) { const g = rnd(0.05, 0.13); flat(rnd() < 0.5 ? PALE() : SAND(), u + rnd(-0.9, 0.9), s * (w / 2 - rnd(0.3, 0.95)), rnd(0, 3), g, g * 0.8, T3 + 0.01, 2); } } // sand and small stones
    if (rnd() < 0.4) { const l = Math.min(L - 0.3, rnd(1.3, 3.4)), b = rnd(0.9, 1.9), s = rnd() < 0.5 ? -1 : 1, u = rnd(-1, 1) * (L - l) / 2 * 0.9, v = s * (lane + rnd(-0.5, 0.35)); flat(PATCH(), u, v, 0, l, b, T1, 1); for (const e of [-1, 1]) { flat(TAR(), u, v + e * b / 2, 0, l + 0.07, 0.07, T2, HAIR); flat(TAR(), u + e * l / 2, v, Math.PI / 2, b + 0.07, 0.07, T2, HAIR); } } // mended, its edges sealed
    for (let i = 0; i < 2; i++) if (rnd() < 0.6) crack(TAR(), rnd(-L / 2, 0), rnd(-w / 2 + 0.6, w / 2 - 0.6), rnd(-0.5, 0.5), 5, 0.62, 0.045, T2, here);
    if (rnd() < 0.34) crack(TAR(), rnd(-L / 3, L / 3), -w / 2 + 0.45, Math.PI / 2, 9, 0.72, 0.045, T2, here); // right across
    if (rnd() < 0.4) { const r = rnd(0.07, 0.16), u = rnd(-L / 3, L / 3), v = (rnd() < 0.5 ? -1 : 1) * lane + rnd(-0.2, 0.2); for (let i = 0; i < 5; i++) disc(OIL(), u + rnd(-0.9, 0.9), v + rnd(-0.16, 0.16), r * rnd(0.4, 1), T1 + i * 0.0004, 2); }
    if (rnd() < 0.1 && L > 3) { const s = rnd() < 0.5 ? -1 : 1, a = rnd(-0.05, 0.05), l = Math.min(L - 0.4, rnd(2.4, 5)); for (const o of [-0.72, 0.72]) flat(SKID(), 0, s * lane + o, a, l, 0.17, T1, 2); }
    if (Math.floor(run / 52) !== Math.floor((run - L) / 52)) { const v = lane * (Math.floor(run / 52) % 2 ? 1 : -1); disc(TAR(), 0, v, 0.46, T1, 2); disc(IRON(), 0, v, 0.38, T3, 1); for (const e of [-0.14, 0, 0.14]) flat(TAR(), e, v, Math.PI / 2, 0.44, 0.03, T3 + 0.002, 2); }
    // by the school's gate: a crossing, and yellow bars across the lanes before it on both sides
    const u0 = gateRun - (run - L / 2); for (let k = 0, n = Math.floor((w - 0.9) / 0.9); k < n; k++) { const a = Math.max(-L / 2, u0 - 1.6), b = Math.min(L / 2, u0 + 1.6); if (b - a > 0.05) flat(ZEBRA(), (a + b) / 2, -w / 2 + 0.45 + (k + 0.5) * (w - 0.9) / n, 0, b - a + 0.004, 0.46, T3 + 0.004, 0); }
    for (const e of [-1, 1]) { for (const far of [20, 32]) for (let k = 0; k < 5; k++) { const u = u0 + e * (far + k * 0.55); if (Math.abs(u) < L / 2) flat(RUMBLE(), u, 0, Math.PI / 2, w - 0.9, 0.18, T3 + 0.005, 1); } const u = u0 + e * 3.1; if (Math.abs(u) < L / 2) flat(ZEBRA(), u, e * -lane, Math.PI / 2, w / 2 - 0.55, 0.3, T3 + 0.004, 1); }
    for (const e of [-1, 1]) if (Math.floor(run / 6) % 2) flat(STUD(), e * L / 4, 0, 0, 0.11, 0.12, 0.022, 2); // studs between the yellow dashes
  };
  // a yard of concrete or old asphalt: damp and dusty places, cracks, tyre marks, a little moss. P: its triangle, n upright
  const yardWear = (P, n, old) => {
    const A = len(cross(sub(P[1], P[0]), sub(P[2], P[0]))) / 2; if (A < 1.5) return; const f = unit(sub(P[1], P[0])), side = cross(f, n), { flat, disc, crack } = onto(P[0], f, n, side), q = P.map((v) => [dot(sub(v, P[0]), f), dot(sub(v, P[0]), side)]), in_ = (u, v) => inside(q, u, v) && !onRoad(...[0, 2].map((k) => P[0][k] + f[k] * u + side[k] * v));
    for (let k = A / 15; k > 0 && (k >= 1 || rnd() < k); k--) {
      let a = rnd(), b = rnd(); if (a + b > 1) { a = 1 - a; b = 1 - b; } const u = q[1][0] * a + q[2][0] * b, v = q[1][1] * a + q[2][1] * b, r = rnd(), fits = (R) => [0, 1, 2, 3, 4, 5].every((i) => in_(u + Math.cos(i * 1.05) * R, v + Math.sin(i * 1.05) * R)); if (!in_(u, v)) continue;
      if (r < 0.42) crack(old ? TAR() : split, u, v, rnd(0, 6.28), 5, 0.55, 0.04, 0.0035, in_);
      else if (r < 0.6) { const l = rnd(0.7, 1.7), w = l * rnd(0.4, 0.8), t = rnd(0, 3); if (fits(l * 0.62)) { flat(old ? PATCH() : DUST(), u, v, t, l, w, 0.0025, 2); flat(old ? PATCH() : DUST(), u, v, t, l * 0.72, w * 1.35, 0.0025, 2); } }
      else if (r < 0.76) { const l = rnd(0.5, 1.2), t = rnd(0, 3); if (fits(l * 0.66)) { flat(old ? PALE() : DAMP(), u, v, t, l, l * 0.6, 0.002, 2); flat(old ? PALE() : DAMP(), u, v, t, l * 0.7, l * 0.85, 0.002, 2); } }
      else if (r < 0.86) { const l = rnd(1.4, 2.8), t = rnd(0, 3); if (fits(l * 0.66)) for (const o of [-0.68, 0.68]) flat(old ? SKID() : DAMP(), u - Math.sin(t) * o, v + Math.cos(t) * o, t, l, 0.15, 0.003, 2); }
      else if (r < 0.93) { const R = rnd(0.1, 0.24); if (fits(R * 2)) { for (let i = 0; i < 4; i++) disc(old ? OIL() : DAMP(), u + rnd(-R, R), v + rnd(-R, R), R * rnd(0.3, 0.7), 0.003 + i * 0.0004, 2); } }
      else { const l = rnd(0.3, 0.8); if (fits(l)) flat(MOSS(), u, v, rnd(0, 3), l, l * 0.5, 0.003, 2); }
    }
  };
  const road = d.decals.find((q) => keys[q.m] === 'roadDecal').poly, onRoad = (x, z) => road.pts.some(([bx, bz], i) => { if (!i) return false; const [ax, az] = road.pts[i - 1], L = (bx - ax) ** 2 + (bz - az) ** 2 || 1, t = Math.min(1, Math.max(0, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / L)); return Math.hypot(x - ax - (bx - ax) * t, z - az - (bz - az) * t) < road.width / 2 - 0.05; });
  const paved = d.decals.filter((q) => keys[q.m] === 'roadPlainDecal' && q.poly && q.poly.kind === 'poly').map((q) => q.poly.pts); // (no earth washed onto the road where a lane lies beside it)
  let gateRun = 0; { let r = 0, best = 1e9; road.pts.forEach(([bx, bz], i) => { if (!i) return; const [ax, az] = road.pts[i - 1], L = Math.hypot(bx - ax, bz - az) || 1, t = Math.min(1, Math.max(0, ((76 - ax) * (bx - ax) + (70 - az) * (bz - az)) / L / L)), e = Math.hypot(76 - ax - (bx - ax) * t, 70 - az - (bz - az) * t); if (e < best) { best = e; gateRun = r + L * t; } r += L; }); }
  const soft_ = {};
  for (const q of d.decals) {
    const key = keys[q.m], p = q.poly; if (key === 'dryDecal') { cells(...box2(p.pts), (k, x, z) => { if (inside(p.pts, x, z)) soil[k] = 2; }); continue; } const soft = SOFT[key], lift = lay(key, q.lift || 0), look = soft ? kinds[soft][2] : q.m;
    if (!q.frame && p && p.kind === 'line') { // a road: a plate for every piece of the way
      const P = p.pts, w = p.width; along(P, w);
      const at = (x, z) => h(x, z) + lift; let run = 0;
      for (let i = 1; i < P.length; i++) {
        const [ax, az] = P[i - 1], [bx, bz] = P[i], L = Math.hypot(bx - ax, bz - az); if (L < 0.05) continue; const dx = (bx - ax) / L, dz = (bz - az) / L;
        const bend = (j) => { if (!P[j - 1] || !P[j + 1]) return 0; const a = Math.atan2(P[j][1] - P[j - 1][1], P[j][0] - P[j - 1][0]), b = Math.atan2(P[j + 1][1] - P[j][1], P[j + 1][0] - P[j][0]); let t = Math.abs(b - a); if (t > Math.PI) t = 2 * Math.PI - t; return Math.min(w * 0.6, Math.tan(Math.min(1.2, t) / 2) * w / 2); };
        const plate = (s, n) => {
          const e0 = s === 0 ? bend(i - 1) : 0.02, e1 = s === n - 1 ? bend(i) : 0.02, u = L * s / n, v = L * (s + 1) / n, A = [ax + dx * u, 0, az + dz * u], B = [ax + dx * v, 0, az + dz * v]; A[1] = at(A[0], A[2]); B[1] = at(B[0], B[2]);
          const f = unit(sub(B, A)), mx = (A[0] + B[0]) / 2, mz = (A[2] + B[2]) / 2, l = at(mx - dz * w * 0.45, mz + dx * w * 0.45), r = at(mx + dz * w * 0.45, mz - dx * w * 0.45); let side = unit([-dz * w * 0.9, l - r, dx * w * 0.9]); const up = unit(cross(side, f)); side = cross(f, up);
          const M = mul(add(A, B), 0.5), pts = []; for (let a = 0; a <= 6; a++) for (let b = -3; b <= 3; b++) pts.push([A[0] + (B[0] - A[0]) * a / 6 - dz * w * b / 6.2, A[2] + (B[2] - A[2]) * a / 6 + dx * w * b / 6.2]);
          const e = spread(M, up, lift, pts); M[1] += level(e, soft); return { e0, e1, f, up, side, M, Lb: len(sub(B, A)), range: e[1] - e[0] };
        };
        let n = Math.max(1, Math.round(L / 6)), row; const most = Math.max(n, Math.ceil(L / 2)); for (; ; n++) { row = Array.from({ length: n }, (_, s) => plate(s, n)); if (n >= most || row.every((q) => q.range < 0.035)) break; }
        for (const { e0, e1, f, up, side, M, Lb } of row) {
          if (soft) { const r = Math.hypot(Lb / 2 + Math.max(e0, e1), w / 2); under(M, up, [M[0] - r, M[0] + r, M[2] - r, M[2] + r], (X, Z) => { const v = [X - M[0], 0, Z - M[2]]; return Math.abs(dot(v, f)) < Lb / 2 + Math.max(e0, e1) && Math.abs(dot(v, side)) < w / 2; }); }
          const top = add(add(M, mul(f, (e1 - e0) / 2)), mul(up, -0.11)); part('b', soft ? tone(soft, M[0], M[2]) : look, top, f, up, side, Lb + e0 + e1, 0.22, w, 0, 'road');
          if (key === 'roadDecal') { traffic(M, f, up, side, Lb, w, run + L / n); for (const o of [-1, 1]) part('b', lineWhite, add(add(M, mul(side, o * (w / 2 - 0.24))), mul(up, 0.006)), f, up, side, Lb + 0.1, 0.015, 0.18, LINE, 'road'); if (Math.floor(run / 6) % 2 === 0) part('b', extraYellow(), add(M, mul(up, 0.006)), f, up, side, Math.min(Lb, 3.4), 0.015, 0.17, LINE, 'road'); }
          if (key === 'plazaDecal') for (let k = Math.ceil((run + 0.01) / 2) * 2; k < run + L / n; k += 2) part('b', joint, add(add(M, mul(f, (k - run) - L / n / 2)), mul(up, -0.006)), side, up, mul(f, -1), w, 0.022, 0.05, HAIR, 'joints');
          run += L / n;
        }
      }
      continue;
    }
    if (!q.frame && p && p.kind === 'poly') { // a yard: triangles, smaller where the ground bends
      cells(...wider(box2(p.pts)), (k, x, z) => hide(k, x, z, (X, Z) => inside(p.pts, X, Z)));
      const [X0, X1, Z0, Z1] = box2(p.pts), sag = (X1 - X0) * (Z1 - Z0) > 1500 && X0 > 120 ? 0.06 : 0.03, at = (a) => [a[0], h(a[0], a[1]) + lift, a[1]], go = (a, b, c, depth) => {
        const A = at(a), B = at(b), C = at(c), n = unit(cross(sub(B, A), sub(C, A))), l = [[a, b, c], [b, c, a], [c, a, b]].map((e) => [Math.hypot(e[0][0] - e[1][0], e[0][1] - e[1][1]), e]).sort((e, f) => f[0] - e[0])[0]; const pts = [];
        for (let i = 0; i <= 6; i++) for (let j = 0; j <= 6 - i; j++) { const s = i / 6, t = j / 6; pts.push([a[0] + (b[0] - a[0]) * s + (c[0] - a[0]) * t, a[1] + (b[1] - a[1]) * s + (c[1] - a[1]) * t]); }
        const under = soft ? 0 : pts.filter(([x, z]) => onRoad(x, z)).length; if (under === pts.length) return; // (the main road hides it)
        const off = spread(A, n, lift, pts);
        if ((off[1] - off[0] > sag && l[0] > 2 || under && l[0] > 1.2) && depth < 14) { const [e, f, g] = l[1], m = [(e[0] + f[0]) / 2, (e[1] + f[1]) / 2]; go(e, m, g, depth + 1); go(m, f, g, depth + 1); return; }
        const up = level(off, soft) - (under ? 0.03 : 0), id = (v) => Math.round(v[0] * 200) + ' ' + Math.round(v[1] * 200);
        const own = [a, b, c].map((v) => { const k = id(v); let o = corner.get(k); if (!o) corner.set(k, o = { v, y: h(v[0], v[1]) + lift, up }); o.up = under ? Math.min(o.up, up) : Math.max(o.up, up); return o; });
        pieces.push(own); own.forEach((o, i) => { const q = own[(i + 1) % 3]; sides.push([Math.hypot(o.v[0] - q.v[0], o.v[1] - q.v[1]), o, q, id([(o.v[0] + q.v[0]) / 2, (o.v[1] + q.v[1]) / 2])]); });
      }, corner = new Map(), pieces = [], sides = [];
      for (const [a, b, c] of ears(p.pts)) go(a, b, c, 0);
      for (const o of corner.values()) o.y += o.up;
      for (const [, a, b, m] of sides.sort((e, f) => f[0] - e[0])) { const o = corner.get(m); if (o) o.y = (a.y + b.y) / 2; } // (a corner on the side of a larger piece lies on that side)
      for (const own of pieces) {
        const P = own.map((o) => [o.v[0], o.y, o.v[1]]); tri(...grow(...P, 0.002), 0.2, soft ? tone(soft, (P[0][0] + P[1][0] + P[2][0]) / 3, (P[0][2] + P[1][2] + P[2][2]) / 3) : look, 0, 'yard');
        if (key === 'plazaDecal') { let n = unit(cross(sub(P[1], P[0]), sub(P[2], P[0]))); if (n[1] < 0) n = mul(n, -1); joints(P, n); yardWear(P, n, false); } else if (key === 'oldAsphaltDecal') { let n = unit(cross(sub(P[1], P[0]), sub(P[2], P[0]))); if (n[1] < 0) n = mul(n, -1); yardWear(P, n, true); }
        if (soft) { const n = unit(cross(sub(P[1], P[0]), sub(P[2], P[0]))), Q = P.map((v) => [v[0], v[2]]); if (Math.abs(n[1]) > 0.1) under(P[0], n, box2(Q), (X, Z) => inside(Q, X, Z)); }
      }
      continue;
    }
    // lines and fields that lie level: pairs of triangles become a plate
    const T = []; for (let i = 0; i < q.P.length; i += 9) { const t = [0, 3, 6].map((k) => q.P.slice(i + k, i + k + 3)); const n = cross(sub(t[1], t[0]), sub(t[2], t[0])); if (len(n) > 1e-6 && Math.abs(unit(n)[1]) > 0.7) T.push(t); }
    const top = Math.max(...T.flat().map((v) => v[1])), F = T.filter((t) => t.every((v) => v[1] > top - 0.02)), used = new Set(), same = (a, b) => len(sub(a, b)) < 2e-3, line = key === 'lineDecal', drawn = line ? (soft_[q.m] ??= extra({ ...looks[q.m], c: looks[q.m].c.map((v) => Math.round(v * 0.86 + 12)) })) : q.m, thick = line ? 0.03 : 0.12;
    if (!line) for (const t of F) { const xs = t.map((v) => v[0]), zs = t.map((v) => v[2]); const pts = t.map((v) => [v[0], v[2]]); cells(...wider([Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)]), (k, x, z) => hide(k, x, z, (X, Z) => inside(pts, X, Z))); }
    if (key === 'fieldDecal' && p) { // mown in stripes across
      const { x: fx, z: fz, rot } = q.frame, cs = Math.cos(rot), sn = Math.sin(rot), U = [cs, 0, -sn], V = [sn, 0, cs], y = top - FRAME, w = ([a, b]) => [fx + a * cs + b * sn, y, fz - a * sn + b * cs];
      const [X0, X1] = box2(p.pts), N = 18, W = (X1 - X0) / N, clip = (P, v, s) => P.flatMap((a, j) => { const b = P[(j + 1) % P.length], u = (a[0] - v) * s, w = (b[0] - v) * s, r = u >= 0 ? [a] : []; if (u * w < 0) r.push([v, a[1] + (b[1] - a[1]) * u / (u - w)]); return r; });
      for (let i = 0; i < N; i++) { const x0 = X0 + i * W, P = clip(clip(p.pts, x0, 1), x0 + W, -1), look = i % 2 ? turf : turf2; if (P.length < 3) continue; const z = P.map((v) => v[1]), lo = Math.min(...z), hi = Math.max(...z); if (P.every((v) => Math.abs(v[1] - lo) < 0.02 || Math.abs(v[1] - hi) < 0.02)) { const c = w([x0 + W / 2, (lo + hi) / 2]); part('b', look, [c[0], y - thick / 2, c[2]], U, Y, V, W + 0.004, thick, hi - lo, 0, 'lines'); } else for (const t of ears(P)) tri(...t.map(w), thick, look, 0, 'lines'); }
      continue;
    }
    F.forEach((a, i) => { if (used.has(i)) return; for (let j = i + 1; j < Math.min(F.length, i + 6); j++) { if (used.has(j)) continue; const b = F[j], own = a.filter((v) => !b.some((w) => same(v, w))), its = b.filter((v) => !a.some((w) => same(v, w))); if (own.length !== 1 || its.length !== 1) continue; const [e, f] = a.filter((v) => v !== own[0]), x = sub(e, own[0]), z = sub(f, own[0]); if (Math.abs(dot(x, z)) > (line ? 0.3 : 0.02) * len(x) * len(z) || len(sub(add(add(own[0], x), z), its[0])) > (line ? 0.12 : 0.02)) continue; used.add(i); used.add(j); const c = mul(add(own[0], its[0]), 0.5), ux = unit(x), up = unit(cross(z, x)), s = up[1] < 0 ? -1 : 1, uy = mul(up, s); part('b', drawn, add(c, mul(uy, -thick / 2 - FRAME + (line ? 0.008 : 0))), ux, uy, cross(ux, uy), len(x) + (line ? 0.03 : 0), thick, len(z), 0, 'lines'); return; } used.add(i); const [A, B, C] = a.map((v) => [v[0], v[1] - FRAME + (line ? 0.008 : 0), v[2]]); tri(A, B, C, thick, drawn, 0, 'lines'); });
  }
  function extraYellow() { return (extraYellow.i ??= extra({ c: [214, 184, 84], m: 'SmoothPlastic' })); }

  // -------------------------------------------------------- buildings and things --
  const signs = [], heap = find('trashHeap'), texts = new Map(); let weeds = 0;
  const sizeOf = (c) => Math.max(c[0], c[1], c[2]), SHEET = /^roof(Gray|White|Blue|Teal|Maroon|Rust|Asb|Old)$/;
  const shades = {}, shade = (mi, k) => (shades[mi + ' ' + k] ??= extra({ ...looks[mi], c: looks[mi].c.map((v) => Math.round(v * k)) }));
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
        for (let k = 0; k < 3; k++) put(shade(mi, 0.74), X0 + 0.47, X0 + 3.53, Y0 + 2.75 + k * 0.13, Y0 + 2.805 + k * 0.13, 0, 0.014, 2); // (the slits for air over it)
      }
      if (kind !== 'wat') for (let j = 0; j * H < sy - 0.3; j++) put(shade(mi, 0.86), 0, w, j * H, j * H + 0.21, 0, 0.012, 1); // (and the darker foot of the wall)
    }
  };
  // (one building has bays of its own: the largest pieces of its picture)
  const watRects = []; { const i = find('watBay'); if (i >= 0) { const t = M[i].tex, seen = []; for (const o of t.ops) if (o[0] === 'r' && o[5] && o[6] > 0.5 && !/rgba|@/.test(o[5]) && o[3] * o[4] > t.w * t.h * 0.004) seen.push(o); seen.slice(0, 40).forEach((o, k) => { const c = /^#/.test(o[5]) ? hex(o[5].length === 4 ? '#' + [...o[5].slice(1)].map((v) => v + v).join('') : o[5]) : o[5].match(/\d+/g).slice(0, 3).map(Number); watRects.push({ m: extra({ c, m: 'SmoothPlastic' }), x0: o[1] / t.w, x1: (o[1] + o[3]) / t.w, y0: 1 - (o[2] + o[4]) / t.h, y1: 1 - o[2] / t.h, k }); }); } }
  // Small turned things (the golden points and tails of the temple, jars) come as hundreds of tiny triangles, two wedges
  // each: what goes round an axis is a few drums instead.
  const drums = new Set(); {
    const sets = new Map(), up = [], root = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
    d.parts.forEach((p, i) => { up[i] = i; if (p[0] !== 't' || p[1] === heap || Math.max(len(sub(p[2], p[3])), len(sub(p[3], p[4])), len(sub(p[2], p[4]))) > 0.75) return; for (const v of [p[2], p[3], p[4]]) { const k = p[1] + ':' + v.map((q) => Math.round(q * 500)).join(); const j = sets.get(k); if (j === undefined) sets.set(k, i); else up[root(i)] = root(j); } });
    const groups = new Map(); d.parts.forEach((p, i) => { if (p[0] !== 't') return; const r = root(i); let g = groups.get(r); if (!g) groups.set(r, g = []); g.push(i); });
    for (const g of groups.values()) {
      if (g.length < 8) continue; const mi = d.parts[g[0]][1], V = [...new Map(g.flatMap((i) => d.parts[i].slice(2, 5)).map((v) => [v.map((q) => Math.round(q * 500)).join(), v])).values()], mid = mul(V.reduce(add), 1 / V.length);
      let ax = unit(V.reduce((m, v) => (len(sub(v, mid)) > len(m) ? sub(v, mid) : m), [0, 1e-6, 0])); for (let k = 0; k < 20; k++) ax = unit(V.reduce((m, v) => { const q = sub(v, mid); return add(m, mul(q, dot(q, ax))); }, [0, 0, 0]));
      let best = null; // (the axis round which the points lie in the cleanest rings)
      for (const n of [Y, ax]) {
        const at = V.map((v) => [dot(sub(v, mid), n), v]).sort((p, q) => p[0] - q[0]), rings = []; for (const [t, v] of at) { const l = rings[rings.length - 1]; if (l && t - l.t < 0.012) { l.v.push(v); l.t = (l.t * (l.v.length - 1) + t) / l.v.length; } else rings.push({ t, v: [v] }); }
        if (rings.length < 2) continue; let off = 0; for (const r of rings) { r.c = mul(r.v.reduce(add), 1 / r.v.length); const l = r.v.map((v) => len(sub(v, r.c))); r.r = l.reduce((p, q) => p + q) / l.length; off += l.reduce((p, q) => p + Math.abs(q - r.r), 0) / V.length; }
        if (!best || off < best.off) best = { n, rings, off };
      }
      if (!best || best.rings.length > 14 || best.off > 0.012 || best.rings.length - 1 > g.length * 1.2) continue;
      const R = best.rings; for (let i = 1; i < R.length; i++) { const p = R[i - 1], q = R[i], w = sub(q.c, p.c), H = len(w), D = p.r + q.r; if (H < 0.008 || D < 0.012) continue; const x = unit(w), y = unit(Math.abs(x[1]) > 0.9 ? cross(x, Z) : cross(x, Y)); part('c', mi, mul(add(p.c, q.c), 0.5), x, y, cross(x, y), H + 0.004, D, D, layerOf(Math.max(H, D), false), 'drums'); }
      for (const i of g) drums.add(i);
    }
  }
  const bald = new Set(), flat = []; // squares where nothing grows; what lies on the ground like a floor
  let nth = -1; for (const [k, mi, c, a, b, e, s, o] of d.parts) {
    nth++; if (drums.has(nth)) continue; const key = keys[mi], det = o && o.detail;
    if (k === 'b') {
      const m = sizeOf(s), mid = [...s].sort((p, q) => p - q)[1]; if (m < 0.045 || mid < 0.012 && m < 0.3) continue;
      if (key === 'books') { let i = texts.get(mi); if (i === undefined) { i = texts.size; texts.set(mi, i); } signs.push([i, out.length, null]); }
      const x = unit(a), y = unit(b), z = unit(e); part('b', mi, c, x, y, z, s[0], s[1], s[2], layerOf(m, det));
      if (SHEET.test(key) && Math.max(s[0], s[2]) > 1.5 && s[1] < 0.5 && Math.min(s[0], s[2]) > 0.6) { const q = [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([u, v]) => add(add(add(c, mul(y, s[1] / 2)), mul(x, u * s[0] / 2)), mul(z, v * s[2] / 2))); if (y[1] > 0.3) folds(mi, q, s[1]); }
      if (key === 'cladBlue') { const [n, u, w, t] = s[0] > s[2] ? [z, x, s[0], s[2]] : [x, z, s[2], s[0]]; for (let k = 0.2; k < w; k += 0.4) part('b', mi, add(c, mul(u, k - w / 2)), u, y, n, 0.07, s[1], t + 0.05, FOLD, 'folds'); }
      if (/(Win|Vent|watBay)$/.test(key) && y[1] > 0.99) bays(mi, c, x, y, z, s[0], s[1], s[2]);
      if (y[1] > 0.995 && s[0] * s[2] > 1.4) flat.push([c, x, z, s]);
    } else if (k === 'c' || k === 'd') {
      if (k === 'd') { const n = unit(a), r = Math.max(s[1], s[2]); if (r < 0.05) continue; const u = unit(b);
        if (key === 'dumpEarth') { const R = r / 2 + 0.3; cells(c[0] - R, c[0] + R, c[2] - R, c[2] + R, (j, x, z) => { const v = [x - c[0], 0, z - c[2]]; if ((dot(v, u) / s[1] * 2) ** 2 + (dot(v, unit(e)) / s[2] * 2) ** 2 < 1.15) bald.add(j); }); } // (nothing grows in the black earth)
        if (r > 0.6 && Math.min(s[1], s[2]) < r * 0.9) { const N = r > 4 ? 18 : 12, at = (i) => add(c, add(mul(b, Math.cos(i / N * 6.28319)), mul(e, Math.sin(i / N * 6.28319)))); for (let i = 0; i < N; i++) tri(c, at(i), at(i + 1), 0.02, mi, 0, 'triangles'); continue; } part('c', mi, c, n, u, cross(n, u), 0.015, r, r, layerOf(r, det)); continue; }
      const H = s[0], D = Math.max(s[1], s[2]), m = Math.max(H, D); if (m < 0.045) continue; const x = unit(a), y = unit(sub(b, mul(x, dot(b, x)))), z = cross(x, y), r1 = o.r1 * 2, r0 = o.r0 * 2, small = Math.min(r1, r0) < D * 0.45 && D > 0.12;
      if (small) for (const [t, r] of [[-0.25, (r0 * 3 + r1) / 4], [0.25, (r0 + r1 * 3) / 4]]) part('c', mi, add(c, mul(x, t * H)), x, y, z, H / 2, r, r, layerOf(m, det)); else part('c', mi, c, x, y, z, H, (r1 + r0) / 2, (r1 + r0) / 2, layerOf(m, det));
    } else if (k === 's') { const m = sizeOf(s); if (m < 0.05) continue; part('s', mi, c, X, Y, Z, s[0], s[1], s[2], layerOf(m, det)); }
    else if (k === 'p' || k === 'q') {
      const x = unit(a), y = unit(b), z = cross(x, y), m = Math.max(s[0], s[1]); if (m < 0.05) continue;
      if (key === 'weed') { if (weeds++ % 2) continue; for (let i = 0; i < 3; i++) { const t = (i - 1) * 0.3 + (weeds % 5) * 0.03, w = unit(add(y, mul(x, (i - 1) * 0.28))); part('b', blade, add(add(c, mul(x, t * s[0])), mul(y, -s[1] * 0.1)), unit(sub(x, mul(w, dot(x, w)))), w, cross(unit(sub(x, mul(w, dot(x, w)))), w), 0.05, s[1] * (0.62 + (weeds + i) % 3 * 0.12), 0.02, 2, 'weeds'); } continue; }
      const t = M[mi].tex, pic = t && t.ops && t.ops.length && /^(sign:|tex:|board|whiteboard|emblem|flagTex|mural|court)/.test(key);
      if (pic) { let i = texts.get(mi); if (i === undefined) { i = texts.size; texts.set(mi, i); } signs.push([i, out.length, o && o.uv]); }
      part('b', key === 'emblem' ? extraClear() : mi, c, x, y, z, s[0], s[1], 0.015, layerOf(m, det), 'plates');
      if (SHEET.test(key)) folds(mi, [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([u, v]) => add(add(c, mul(x, u * s[0] / 2)), mul(y, v * s[1] / 2))), 0.015);
    } else if (k === 't') { if (mi === heap) litter(c, a, b); tri(...(mi === heap ? grow(c, a, b, 0.02) : [c, a, b]), mi === heap ? 0.1 : /^roof/.test(key) ? 0.05 : 0.03, mi, 0, mi === heap ? 'heap' : 'triangles'); if (SHEET.test(key)) folds(mi, [c, a, b], 0.05); }
  }
  function dice(v) { return () => { v = v * 16807 % 2147483647; return v / 2147483647; }; }
  // the rubbish heap is covered with bags, paper, wrappers and leaves (on the web a picture on it)
  function litter(a, b, c) {
    const L = (litter.L ??= [[240, 238, 228], [222, 214, 196], [34, 34, 40], [48, 48, 54], [122, 148, 74], [168, 142, 80], [212, 194, 154], [70, 128, 208], [226, 84, 66], [244, 200, 60], [140, 204, 224], [168, 106, 62], [104, 82, 58], [240, 160, 190], [66, 154, 92]].map((q) => extra({ c: q, m: 'SmoothPlastic', flat: 1 }))), R = (litter.R ??= dice(77)), n0 = cross(sub(b, a), sub(c, a)), n = unit(n0[1] < 0 ? mul(n0, -1) : n0);
    for (let i = len(n0) / 2 * 20; i > 0; i--) {
      if (i < 1 && R() > i) break; let u = R(), v = R(); if (u + v > 1) { u = 1 - u; v = 1 - v; } const large = R() < 0.3, s = large ? 0.3 + R() * 0.2 : 0.13 + R() * 0.15, at = add(add(a, add(mul(sub(b, a), u), mul(sub(c, a), v))), mul(n, 0.012 + R() * 0.025));
      const y = unit(add(n, [R() * 0.7 - 0.35, 0, R() * 0.7 - 0.35])), t = R() * 6.28, x = unit(cross(y, [Math.cos(t), 0, Math.sin(t)])); part('b', L[Math.floor(R() * L.length)], at, x, y, cross(x, y), s, 0.02 + R() * 0.05, s * (0.45 + R() * 0.45), large ? 1 : 2, 'litter');
    }
  }
  function extraClear() { return (extraClear.i ??= extra({ c: [255, 255, 255], m: 'SmoothPlastic', t: 1 })); }
  // the terrain keeps clear of floors
  const tops = new Map(); // nine points of a square metre -> the highest floor on them
  for (const [c, x, z, s] of flat) { const rx = Math.abs(x[0]) * s[0] / 2 + Math.abs(z[0]) * s[2] / 2, rz = Math.abs(x[2]) * s[0] / 2 + Math.abs(z[2]) * s[2] / 2, top = c[1] + s[1] / 2; cells(c[0] - rx, c[0] + rx, c[2] - rz, c[2] + rz, (k, px, pz) => { for (let i = 0; i < 9; i++) { const [X, Z] = point(i, px, pz), v = [X - c[0], 0, Z - c[2]]; if (Math.abs(dot(v, x)) > s[0] / 2 || Math.abs(dot(v, z)) > s[2] / 2) continue; const g = h(X, Z); if (top <= g - 0.25 || c[1] - s[1] / 2 >= g + 0.12) continue; let t = tops.get(k); if (!t) tops.set(k, t = new Float32Array(9).fill(-99)); t[i] = Math.max(t[i], top - g); cover[k] |= 1 << i; } }); }
  for (const [k, t] of tops) for (const v of t) if (v > -90) cap[k] = Math.min(cap[k], v - 0.03);
  // far ground: large pieces, a little lower than what they meet
  { const F = (i, j) => d.far[j * 81 + i], x1 = SOIL.x0 + SOIL.nx * VOX, z1 = SOIL.z0 + SOIL.nz * VOX, st = 5; const pt = (i, j) => { i = Math.min(80, i); j = Math.min(81, j); const x = -710 + i * 20, z = -810 + j * 20; return [x, F(i, j) - (x > SOIL.x0 - 5 && x < x1 + 5 && z > SOIL.z0 - 5 && z < z1 + 5 ? 5 : 0.15), z]; }; 
    // (squares of 100 m; where the road runs over them, of 20 m, and those never above it)
    const road = d.under.filter(([x, z]) => x < SOIL.x0 + 1 || x > x1 - 1 || z < SOIL.z0 + 1 || z > z1 - 1);
    const H = new Map(), at = (i, j) => { const p = pt(i, j), k = i * 100 + j; return [p[0], H.has(k) ? Math.min(H.get(k), p[1]) : p[1], p[2]]; };
    for (const [x, z, y] of road) { const u = (x + 710) / 20, v = (z + 810) / 20, i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j; if (i < 0 || j < 0 || i > 79 || j > 80) continue; const K = f + g < 1 ? [[i, j], [i + 1, j], [i, j + 1]] : [[i + 1, j + 1], [i + 1, j], [i, j + 1]], [a, b, c] = K.map((k) => at(k[0], k[1])[1]), h = f + g < 1 ? a + (b - a) * f + (c - a) * g : a + (c - a) * (1 - f) + (b - a) * (1 - g), over = h - (y - 0.3); if (over > 0) for (const k of K) H.set(k[0] * 100 + k[1], at(k[0], k[1])[1] - over); }
    for (let J = 0; J < 81; J += st) for (let I = 0; I < 80; I += st) { const X = -710 + I * 20, Z = -810 + J * 20, sm = road.some((r) => r[0] > X - 1 && r[0] < X + 101 && r[1] > Z - 1 && r[1] < Z + 101) ? 1 : st;
      for (let j = J; j < Math.min(81, J + st); j += sm) for (let i = I; i < I + st; i += sm) { const a = at(i, j), b = at(i + sm, j), c = at(i, j + sm), e = at(i + sm, j + sm); if (a[2] === c[2]) continue; if (a[0] > SOIL.x0 && b[0] < x1 && a[2] > SOIL.z0 && c[2] < z1) continue; if (a[0] >= 190 && c[2] <= -210) continue; // (there: `wide`)
        tri(a, c, b, 2, farGreen, 0, 'far'); tri(b, c, e, 2, farGreen, 0, 'far'); } } }

  // the land round the road to ทานพอ, thick, so that nothing shows between large squares and small ones
  const SX = SOIL.x0 + SOIL.nx * VOX + 5, deep = (x, z) => (x < SX && z > SOIL.z0 - 5 ? 4.4 : 0);
  for (const [x, z, t, ya, yb, yc, ye] of d.wide) { const a = [x, ya - deep(x, z), z], b = [x + t, yb - deep(x + t, z), z], c = [x, yc - deep(x, z + t), z + t], e = [x + t, ye - deep(x + t, z + t), z + t], k = t > 60 ? 0 : 8; tri(a, c, b, 5, farGreen, k, 'wide'); tri(b, c, e, 5, farGreen, k, 'wide'); }
  // that road itself: the strip it lies on, its plates, its lines
  { const w = new Way(null, null, d.way), G0 = (i, j) => { const [x, z] = w.corner(i, w.off[j]); return [x, w.hs[i * w.off.length + j], z]; }, TW = 1.2;
    for (let i = 0; i < w.n - 1; i++) for (let j = 0; j < w.off.length - 1; j++) {
      const a = G0(i, j), b = G0(i, j + 1), c = G0(i + 1, j), e = G0(i + 1, j + 1), m = mul(add(add(a, b), add(c, e)), 0.25), look = tone(0, m[0], m[2]), u = sub(b, a), v = sub(c, a), gap = len(sub(sub(add(b, c), a), e));
      if (gap < 0.03 && Math.abs(dot(unit(u), unit(v))) < 0.01) { const X = unit(u), V = unit(sub(v, mul(X, dot(v, X)))); let n = cross(V, X); if (n[1] < 0) n = mul(n, -1); part('b', look, add(m, mul(n, -TW / 2)), X, n, cross(X, n), len(u) + 0.02, TW, len(v) + 0.02, 8, 'strip'); continue; }
      tri(...grow(a, c, b, 0.01), TW, look, 8, 'strip'); tri(...grow(b, c, e, 0.01), TW, look, 8, 'strip');
    }
    const mat = (k) => keys.indexOf(k), tar = mat('roadDecal') < 0 ? paint : mat('roadDecal'), old = mat('asphalt') < 0 ? tar : mat('asphalt'), yellow = extra({ c: [212, 170, 76], m: 'SmoothPlastic' }), L = 8;
    for (let s = 0; s < w.len - L / 2; s += L) { const p = w.point(s), q = w.point(s + L), ya = w.h(p.x, p.z) ?? w.mid[0], yb = w.h(q.x, q.z) ?? ya, a = [p.x, ya + 0.045, p.z], b = [q.x, yb + 0.045, q.z], f = unit(sub(b, a)), side = unit(cross([0, 1, 0], f)), up = cross(f, side), M = mul(add(a, b), 0.5), l = len(sub(b, a)), turn = Math.hypot(p.tx - q.tx, p.tz - q.tz), good = s < GOOD;
      part('b', good ? tar : old, add(M, mul(up, -0.15)), f, up, side, l + turn * 5 + 0.4, 0.3, 8.2, 8, 'way');
      if (good) { part('b', yellow, add(M, mul(up, 0.004)), f, up, side, l + 0.2, 0.012, 0.22, LINE, 'way'); for (const o of [-1, 1]) part('b', lineWhite, add(add(M, mul(side, o * 3.75)), mul(up, 0.004)), f, up, side, l + turn * 4.6 + 0.3, 0.012, 0.18, LINE, 'way'); } }
  }

  // the soft ground
  const fine = new Uint8Array(cover.length), low = d.terrain.h.slice(); // (what people walk on, in the open, becomes the sheet itself)
  for (const [k, mi, c, a, b, e, s] of d.parts) { // things whose foot is just on the ground
    if (k !== 'b' && k !== 'c' && k !== 's' || keys[mi] === 'weed') continue; const hy = k === 'b' ? (Math.abs(a[1]) * s[0] + Math.abs(b[1]) * s[1] + Math.abs(e[1]) * s[2]) / 2 : k === 'c' ? (Math.abs(a[1]) * s[0] + Math.sqrt(1 - Math.min(1, a[1] * a[1])) * Math.max(s[1], s[2])) / 2 : s[1] / 2, foot = c[1] - hy - h(c[0], c[2]);
    if (foot < -0.1 || foot > 0.12) continue; const r = Math.min(6, sizeOf(s) / 2) + 0.4; cells(c[0] - r, c[0] + r, c[2] - r, c[2] + r, (q) => { fine[q] = 1; });
  }
  const wide = new Uint8Array(cover.length).map((_, k) => { if (!cover[k]) return 0; const i = k % SOIL.nx, j = (k - i) / SOIL.nx; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const x = i + a, y = j + b; if (x < 0 || y < 0 || x >= SOIL.nx || y >= SOIL.nz || cover[y * SOIL.nx + x] !== 511) return 1; } return 2; });
  const SINK = [0, 0.006, 0.003, 0.009], TH = 0.6; // (every piece a little larger than its place, so there are no cracks; where two kinds overlap, grass is what one sees)
  const near = sheet(d, soil, wide, cap, fine, (i, j, y) => { low[j * d.terrain.nx + i] = Math.round(y * 1000 + 10); }), away = sheet(d, soil, wide, cap, fine, () => {}, true);
  // nothing of it inside a drain: what lies over one is cut along its sides
  const side = (pts, k, v, s) => { const q = []; pts.forEach((a, i) => { const b = pts[(i + 1) % pts.length], u = (a[k] - v) * s, w = (b[k] - v) * s; if (u >= 0) q.push(a); if (u * w < 0) q.push(add(a, mul(sub(b, a), u / (u - w)))); }); return q; };
  const open = (pieces) => pieces.flatMap((t) => {
    const P = t.E ? [t.A, t.B, t.C, t.E] : [t.A, t.B, t.C], lo = (k) => Math.min(...P.map((q) => q[k])), hi = (k) => Math.max(...P.map((q) => q[k])), D = d.pits.find((r) => lo(0) < r[1] && hi(0) > r[0] && lo(2) < r[3] && hi(2) > r[2]); if (!D) return [t];
    const out = []; for (const T of t.E ? [[t.A, t.B, t.C], [t.B, t.A, t.E]] : [[t.A, t.B, t.C]]) { let rest = T; for (const [k, v, s] of [[0, D[0], 1], [0, D[1], -1], [2, D[2], 1], [2, D[3], -1]]) { const q = side(rest, k, v, -s); for (let i = 2; i < q.length; i++) if (len(cross(sub(q[i - 1], q[0]), sub(q[i], q[0]))) > 1e-3) out.push({ ...t, A: q[0], B: q[i - 1], C: q[i], E: null, cut: true }); rest = side(rest, k, v, s); if (rest.length < 3) break; } } return out;
  });
  for (const r of d.pits) cells(r[0] - 0.2, r[1] + 0.2, r[2] - 0.2, r[3] + 0.2, (k) => bald.add(k)); // (and no grass grows over its edge)
  for (const [pieces, layer, far] of [[open(near), 5, ''], [open(away), 6, ' far']]) for (const { kind, A, B, C, E, ridge, over: edge, cut: clipped } of pieces) {
    let u = sub(A, C), v = sub(B, C); if (E) { u = mul(add(u, sub(E, B)), 0.5); v = mul(add(v, sub(E, A)), 0.5); } const U = unit(u), over = Math.abs(dot(U, v)), V = unit(sub(v, mul(U, dot(U, v)))), p = len(u), q = len(sub(v, mul(U, dot(U, v)))); let n = cross(V, U); if (n[1] < 0) n = mul(n, -1);
    const m = 0.002 + over * 0.6, down = mul(n, -TH / 2 - SINK[kind]), look = tone(kind, (A[0] + B[0] + C[0]) / 3, (A[2] + B[2] + C[2]) / 3);
    if (edge) { const g = unit(cross(sub(B, A), sub(C, A))), lift = mul(g, 0.008 * Math.sign(g[1])); tri(add(A, lift), add(B, lift), add(C, lift), 0.03, look, 1, 'edges'); continue; }
    if (!clipped && over < (ridge > 0.12 ? 0.02 : 0.05)) {
      if (E) { const mid = mul(add(add(A, B), add(C, E)), 0.25); part('b', look, add(mid, down), U, n, cross(U, n), p + 2 * m, TH, q + 2 * m, layer, 'ground' + far); continue; }
      const f = 1 + (m * 2) / (p + q - Math.hypot(p, q)), corner = sub(C, mul(add(U, V), m)), mid = add(corner, mul(add(mul(U, p * f), mul(V, q * f)), 0.5)), z = mul(V, -1); part('w', look, add(mid, down), cross(U, z), U, z, TH, p * f, q * f, layer, 'wedge' + far); continue;
    }
    for (const [a, b, c] of E ? [[A, B, C], [B, A, E]] : [[A, B, C]]) { tri(...grow(a, b, c, 0.002).map((t) => add(t, mul(n, -SINK[kind]))), TH, look, layer, 'steep' + far); }
  }
  const was = school; d.terrain.h = low; const now = heights(d);
  { const at = (k) => (cover[k] || bald.has(k) ? 4 : soil[k]); let r = ''; for (let i = 0; i < cover.length;) { const v = at(i); let n = 1; while (i + n < cover.length && n < 1655 && at(i + n) === v) n++; r += CH[v * 18 + Math.floor(n / N)] + CH[n % N]; i += n; } put('soil', r); } // (two letters a run)
  put('scene', out.join('')); put('turns', turnList.join(''));
  const trees = treesToKeep(d), TY = ['rubber', 'orchard', 'bush', 'round', 'palm', 'banana', 'ashoka', 'alstonia', 'areca'];
  put('trees', trees.map((v) => CH[TY.indexOf(v.type)] + big((v.x + 900) * 100, 3) + big((v.y + now(v.x, v.z) - was(v.x, v.z) + 100) * 100, 3) + big((v.z + 2300) * 100, 3) + [v.th * 100, v.tr * 400, v.cr * 100, v.ch * 100, v.rot * 1000].map((q) => big(q, 2)).join('') + big(v.tint * 60, 1) + (v.wide ? '1' : '0')).join(''));
  // pictures: what is drawn on them, in whole pixels
  const col = (c) => (c == null ? null : c), num = (v) => Math.round(v * 10) / 10;
  const pics = [...texts.keys()].map((mi) => { const t = M[mi].tex; let ops = t.ops.map((o) => { if (o[0] === 'r') return ['r', ...o.slice(1, 5).map(num), col(o[5]), num(o[6]), o[7] ? Math.round(o[7] * 1000) / 1000 : 0]; if (o[0] === 'o') return ['o', ...o.slice(1, 5).map(num), col(o[5]), num(o[6]), num(o[7])]; if (o[0] === 't') return ['t', num(o[1]), num(o[2]), o[3], o[4].replace(/"[^"]*"|,.*$/g, '').trim(), o[5], o[6], col(o[7]), num(o[8]), num(o[9]), Math.round(o[10] * 1000) / 1000, num(o[11])]; return [o[0], o[1].map((p) => [p[0], ...p.slice(1).map(num)]), col(o[2]), num(o[3]), num(o[4] || 0)]; });
    // (the athletes' posters: whose picture it is, over the coloured ground of it; render.luau puts the figure there)
    if (ops.some((o) => o[3] === 'นักกีฬาเหรียญรางวัล')) { const i = ops.findIndex((o) => o[0] === 'r' && /^@c/.test(o[5])), who = ops.find((o) => o[0] === 't' && o[2] > 460 && o[2] < 500); if (i < 0 || !who) throw new Error('poster'); ops.splice(i + 1, 0, ['p', ...ops[i].slice(1, 5), who[3]]); }
    if (ops.length > 420) { const area = (o) => (o[0] === 'r' ? o[3] * o[4] : 1e9); const keep = new Set([...ops].sort((a, b) => area(b) - area(a)).slice(0, 420)); ops = ops.filter((o) => keep.has(o)); }
    const books = keys[mi] === 'books'; if (books) ops = ops.filter((o) => !/^rgba/.test(o[5]));
    return { w: t.w, h: t.h, bg: t.avg, c: M[mi].color, ops, ...(books ? { far: 16 } : {}) }; });
  const wet = rained(walls, over).sort((a, b) => b[2] - a[2]); console.log('walls', walls.length, 'in the rain', wet.length, 'faces', wet.reduce((a, w) => a + [1, 2, 4, 8].filter((b) => w[1] & b).length, 0), 'areas', [0, 100, 200, 400, 800].map((i) => wet[i] && Math.round(wet[i][2] * 10) / 10).join());
  put('wet', JSON.stringify(wet.slice(0, 500).sort((a, b) => a[0] - b[0]).flatMap((w) => w.slice(0, 2))));
  put('looks', JSON.stringify({ looks, n: out.length, soil: [SOIL.x0, SOIL.z0, SOIL.nx, SOIL.nz], land: LAND })); put('signs', JSON.stringify({ pics, at: signs }));
  return { parts: out.length, count, turns: turnList.length, signs: signs.length, pics: pics.length, trees: trees.length };
}
