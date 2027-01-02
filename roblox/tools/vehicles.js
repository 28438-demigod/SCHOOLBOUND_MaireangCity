// The vehicles as Roblox shows them (tools/transpile.mjs puts these in place of the same names in src/entities/models.js; the web game keeps its own).
// Roblox has no free shapes, only blocks, wedges, drums and balls: these bodies are skins of flat plates with true corners
// (lib/shapes.luau), so that they have edges, shoulders and creases, and no rows of drums and balls.
// "= new": added before the cars · "= function f": instead of that function · "= kind k": instead of what is drawn for that kind
//= new
function skin() {}
function patch() {}
function quad() {}
// a small block with its corners cut off (mirrors, lamps)
function lump(list, color, sx, sy, sz, x, y, z, rx = 0) { bx(list, color, sx, sy * 0.62, sz, x, y, z, rx); bx(list, color, sx * 0.8, sy, sz * 0.97, x, y, z, rx); }
// the lip of a wheel arch, standing out from the side: flat pieces round the wheel
function arch(P, c, x, y, z, r, wide, thick, n = 7, a0 = -0.1, a1 = Math.PI + 0.1) {
  const da = (a1 - a0) / n, l = 2 * (r + thick) * Math.tan(da / 2) + 0.004;
  for (let i = 0; i < n; i++) { const a = a0 + (i + 0.5) * da; bx(P, c, wide, thick, l, x, y + Math.sin(a) * (r + thick / 2), z + Math.cos(a) * (r + thick / 2), Math.PI / 2 - a); }
}
// half the outline of a car's body at one place: sill, flank, the crease under the windows, shoulder, top
const flank = (z, lo, hi, x, e = 1) => [z, [[x - 0.05 * e, lo], [x - 0.016 * e, lo + 0.13], [x, hi - 0.2], [x - 0.036 * e, hi - 0.055 * e], [x - 0.13 * e, hi]]];
// windows, pillars and roof. A, D: feet of the windscreen and the rear window, R0, R1: the ends of the roof; gb, gt: half its width below and above
function cabin(P, c, o, gb, gt, yA, yD) {
  const { A, D, R0, R1, roof } = o, b0 = Math.min(yA, yD) - 0.03, rt = roof - 0.045, hi = roof - 0.012, sl = (gb - gt) / (rt - b0), X = (y) => gb - (y - b0) * sl;
  quad(P, GLASS, [-gb + 0.09, yA - 0.02, A + 0.06], [gb - 0.09, yA - 0.02, A + 0.06], [gt - 0.07, hi, R0 + 0.05], [-gt + 0.07, hi, R0 + 0.05], 0, 1, 1);
  quad(P, K, [-gb + 0.1, yA + 0.012, A + 0.045], [gb - 0.1, yA + 0.012, A + 0.045], [gb - 0.1, yA - 0.01, A + 0.1], [-gb + 0.1, yA - 0.01, A + 0.1], 0, 1, 1); // (the wipers' dark hollow)
  quad(P, c, [-gb + 0.09, yD - 0.02, D - 0.02], [gb - 0.09, yD - 0.02, D - 0.02], [gt - 0.07, hi, R1 - 0.05], [-gt + 0.07, hi, R1 - 0.05], 0, 1, -1);
  { const f = (t, k) => [gb - 0.09 - (gb - gt - 0.02) * t - k, yD - 0.02 + (hi - yD + 0.02) * t, D - 0.02 + (R1 - 0.05 - D + 0.02) * t], l = Math.hypot(hi - yD, R1 - D), ny = (R1 - D) / l * 0.012, nz = (hi - yD) / l * 0.012, up = ([x, y, z]) => [x, y + ny, z - nz], m = ([x, y, z]) => [-x, y, z], p = up(f(0.09, 0.05)), q = up(f(0.93, 0.045)); quad(P, GLASS, m(p), p, q, m(q), 0, 1, -1); }
  // the roof: a flat middle, its edges sloping down all round
  skin(P, c, [[R1 - 0.05, [[gt - 0.062, hi - 0.006], [gt - 0.07, hi]]], [R1 + 0.16, [[gt, rt + 0.004], [gt - 0.085, roof + 0.01]]], [R0 - 0.2, [[gt, rt + 0.004], [gt - 0.085, roof + 0.012]]], [R0 + 0.05, [[gt - 0.062, hi - 0.006], [gt - 0.07, hi]]]], 'z', 0);
  for (const s of [-1, 1]) {
    const S = (z, y, k = 0) => [s * (X(y) + k), y, z], zf = (y) => A - 0.07 + (R0 - 0.05 - A + 0.07) * (y - b0) / (rt - b0), zr = (y) => D + 0.14 + (R1 + 0.06 - D - 0.14) * (y - b0) / (rt - b0), side = (col, y0, y1, a0, a1, d0, d1, k) => quad(P, col, S(a0, y0, k), S(a1, y1, k), S(d1, y1, k), S(d0, y0, k), s, 0.2, 0);
    side(GLASS, b0, rt, zf(b0), zf(rt), zr(b0), zr(rt), 0);
    quad(P, c, [s * (gb - 0.09), yA - 0.02, A + 0.06], S(zf(b0), b0), S(zf(rt), rt), [s * (gt - 0.07), hi, R0 + 0.05], s, 0.5, 1); // pillar in front
    quad(P, c, [s * (gb - 0.09), yD - 0.02, D - 0.02], S(zr(b0), b0), S(zr(rt), rt), [s * (gt - 0.07), hi, R1 - 0.05], s, 0.5, -1); // and behind
    const cw = o.cw || 0.2; side(c, b0, rt, zr(b0) + cw * 1.5, zr(rt) + cw * 0.5, zr(b0) - 0.01, zr(rt) - 0.01, 0.007); // the broad one behind the back doors
    for (const m of o.posts || [(R0 + R1) / 2]) side(o.post || K, b0, rt, m + 0.045, m + 0.03, m - 0.045, m - 0.04, 0.006);
    side(c, rt - 0.028, rt, zf(rt - 0.028), zf(rt), zr(rt - 0.028), zr(rt), 0.008); // over the doors
  }
}
// seen from ahead (dir 1) or behind (-1): a lamp or a grille with four true corners on the nose, both sides alike. pts: [x, y] × 4
function front(P, c, z, pts, dir = 1, both = true) { for (const s of both ? [-1, 1] : [1]) quad(P, c, ...pts.map(([x, y, q = 0]) => [s * x, y, z + dir * 0.006 - dir * q]), 0, 0, dir, 0.02); }
//= function car
function car(P, add, c, o) {
  const { L, w, nose, hood, belt, boot, A, R0, R1, D, ax, r } = o, q = o.lift || 0, old = o.e > 7, up = o.up || c, mid = (R0 + R1) / 2, e = old ? 0.6 : 1, [ta, tb, tc] = old ? [0.96, 0.98, 0.995] : o.taper2 || [0.85, 0.94, 0.985];
  const B = [flank(-L, (old ? 0.34 : 0.36) + q, boot - (old ? 0.03 : 0.07), w * ta, e), flank(-L + 0.12, 0.25 + q, boot - 0.008, w * tb, e), flank(-L + 0.44, 0.2 + q, boot, w * tc, e), flank(D, 0.19 + q, boot + 0.004, w, e), flank(A, 0.19 + q, hood, w, e), flank(ax, 0.19 + q, (hood + nose) / 2 + 0.03, w, e), flank(L - 0.42, 0.2 + q, nose + (old ? 0 : 0.01), w * tc, e), flank(L - 0.12, 0.24 + q, nose - (old ? 0.01 : 0.05), w * tb, e), flank(L, 0.3 + q, nose - (old ? 0.04 : 0.17), w * ta, e)];
  o.B = B; o.paint = c;
  if (o.low) { skin(P, o.low, B, 'z', 3, 1, 2); skin(P, c, B, 'z', 3, 3, 5); } else skin(P, c, B);
  bx(P, '#22252a', 2 * w - 0.24, 0.3, 2 * L - 0.4, 0, 0.36 + q, 0); // (what is behind it when it is dented)
  cabin(P, up, o, w - 0.085, w * 0.715, hood, boot);
  // a raised bonnet with a fold down each side, and the gap round it
  { const z0 = A + 0.12, z1 = L - 0.44, h0 = hood + ((hood + nose) / 2 + 0.03 - hood) * (z0 - A) / (ax - A), h1 = nose + (old ? 0 : 0.01), hm = (hood + nose) / 2 + 0.03, x0 = w * 0.62, x1 = w * 0.54; if (z1 > ax) { quad(P, c, [-x0, h0 + 0.012, z0], [x0, h0 + 0.012, z0], [x0 * 0.97, hm + 0.014, ax], [-x0 * 0.97, hm + 0.014, ax], 0, 1, 0); quad(P, c, [-x0 * 0.97, hm + 0.014, ax], [x0 * 0.97, hm + 0.014, ax], [x1, h1 + 0.01, z1], [-x1, h1 + 0.01, z1], 0, 1, 0); } }
  for (const s of [-1, 1]) {
    bx(P, o.trim || K, 0.014, 0.022, A - D - 0.28, s * (w - 0.083), belt + 0.014, (A + D) / 2); // along the foot of the windows
    bx(P, up, 0.1, 0.03, 0.05, s * (w - 0.03), hood + 0.03, A - 0.3); lump(P, up, 0.19, 0.125, 0.1, s * (w + 0.075), hood + 0.085, A - 0.29); bx(P, '#8fa0ae', 0.145, 0.085, 0.01, s * (w + 0.075), hood + 0.085, A - 0.345);
    for (const z of [A - 0.16, mid - 0.02, D + 0.42]) if (z > -ax + r * 0.9) { bx(P, K, 0.014, boot - 0.55, 0.011, s * (w - 0.007), boot / 2 + 0.06, z); }
    for (const z of [mid + 0.16, D + 0.58]) bx(P, o.trim || K, 0.03, 0.028, 0.16, s * (w + 0.002), belt - 0.2, z);
    bx(P, K, 0.05, 0.075, 2 * ax - 2 * r - 0.14, s * (w - 0.035), 0.2 + q, 0);
    for (const z of [ax, -ax]) { cyl(P, K, r + 0.035, 0.05, s * (w - 0.024), r + 0.04, z, 'x', 28); arch(P, o.low || c, s * (w - 0.014), r + 0.035, z, r + 0.03, 0.06, 0.034); add(alloy(r, 0.2, ...(o.rim || ['#c3c8cf'])), s * (w - 0.085), r, z); }
  }
}
//= function face
function face(P, o, { grille = 0.16, chrome = K, tall = false } = {}) {
  const { L, w, nose, boot, B } = o, xe = w * 0.85, f = L, b = -L, u = o.lift || 0;
  // headlamps drawn back along the sides, a bright line over a dark one, and a round eye in each
  for (const [u0, u1, c, k] of [[2.9, 3.95, K, 0.004], [3.1, 3.8, LAMP, 0.009]]) patch(P, c, B, u0, u1, L - 0.38, L - 0.002, k);
  front(P, K, f, [[w * 0.42, nose - 0.3], [xe - 0.036, nose - 0.3], [xe - 0.05, nose - 0.205], [w * 0.36, nose - 0.23]]); front(P, LAMP, f + 0.006, [[w * 0.47, nose - 0.288], [xe - 0.045, nose - 0.288], [xe - 0.052, nose - 0.222], [w * 0.4, nose - 0.242]]);
  for (const s of [-1, 1]) cyl(P, '#7f95aa', 0.03, 0.02, s * w * 0.6, nose - 0.258, L + 0.008, 'z', 14);
  // the grille between them, the wide mouth below, fog lamps in their corners
  front(P, chrome, f, [[0, nose - 0.215], [w * 0.38, nose - 0.222], [w * 0.31, nose - 0.25 - grille], [0, nose - 0.25 - grille]]); front(P, K, f + 0.007, [[0, nose - 0.235], [w * 0.355, nose - 0.24], [w * 0.295, nose - 0.235 - grille], [0, nose - 0.235 - grille]]);
  for (let i = 1; i < 4; i++) bx(P, chrome === K ? '#3a3e45' : chrome, w * (0.7 - i * 0.03), 0.012, 0.012, 0, nose - 0.235 - grille * i / 4, L + 0.018);
  front(P, K, f, [[0, 0.44 + u], [w * 0.5, 0.44 + u], [w * 0.58, 0.325 + u], [0, 0.325 + u]]); front(P, K, f, [[w * 0.64, 0.47 + u], [w * 0.8, 0.47 + u], [w * 0.77, 0.345 + u], [w * 0.66, 0.345 + u]]); for (const s of [-1, 1]) cyl(P, '#fff3cf', 0.034, 0.02, s * w * 0.72, 0.41 + u, L + 0.01, 'z', 12);
  bx(P, K, w * 1.5, 0.035, 0.1, 0, 0.29 + u, L - 0.03); bx(P, PLATE, 0.42, 0.11, 0.012, 0, 0.47 + u, L + 0.018);
  // behind: lamps round the corners, the number plate in its hollow, a dark lower lip
  const t0 = tall ? 2.35 : 2.75; patch(P, '#7c0d12', B, t0, 3.95, -L + 0.002, -L + 0.3, 0.004); patch(P, RED, B, t0 + 0.12, 3.75, -L + 0.002, -L + 0.27, 0.009);
  const y1 = boot - 0.13, y0 = y1 - (tall ? 0.27 : 0.15), x0 = tall ? w * 0.64 : w * 0.42;
  front(P, '#7c0d12', b, [[x0, y0], [xe - 0.02, y0], [xe - 0.045, y1], [x0 - 0.03, y1]], -1); front(P, RED, b - 0.006, [[x0 + 0.03, y0 + 0.018], [xe - 0.03, y0 + 0.018], [xe - 0.05, y1 - 0.016], [x0 + 0.006, y1 - 0.016]], -1); front(P, '#fff1ea', b - 0.012, [[x0 + 0.04, y0 + 0.035], [x0 + 0.13, y0 + 0.035], [x0 + 0.13, y0 + 0.07], [x0 + 0.032, y0 + 0.07]], -1);
  const py = tall ? 0.63 + u : boot - 0.25; if (!tall) { bx(P, '#2a2c30', 0.54, 0.15, 0.012, 0, py, -L - 0.004); } bx(P, PLATE, 0.42, 0.11, 0.012, 0, py, -L - 0.012); bx(P, chrome, 0.58, 0.022, 0.03, 0, py + 0.085, -L - 0.004);
  bx(P, o.paint, w * 1.5, 0.024, 0.1, 0, boot + 0.008, -L + 0.1, 0.1); front(P, K, b, [[0, 0.43 + u], [w * 0.62, 0.43 + u], [w * 0.7, 0.345 + u], [0, 0.345 + u]], -1); for (const s of [-1, 1]) bx(P, RED, 0.16, 0.035, 0.014, s * w * 0.68, 0.475 + u, -L - 0.006);
  bx(P, K, w * 1.52, 0.1, 0.1, 0, 0.3 + u, -L + 0.06); if (o.bare) return; bar(P, SIL, 0.03, [-w * 0.55, 0.26, -L + 0.25], [-w * 0.55, 0.26, -L - 0.01], 0.03, 12); cyl(P, '#0c0c0e', 0.022, 0.02, -w * 0.55, 0.26, -L - 0.012, 'z', 10);
}
//= function truck
function truck(P, add, c, o) {
  const { L, w, nose, hood, belt, roof, A, R0, cab, ax, r } = o, bed = cab - 0.05, len = L + bed, zb = (bed - L) / 2, sill = 0.42, round = o.e === 4, hm = (hood + nose) / 2 + 0.03, tr = o.trim || '#8d949d', R1 = cab + 0.1, k = round ? 1.25 : 0.85;
  const B = [flank(cab, sill, belt, w, k), flank(A, sill, hood, w, k), flank(ax, sill + 0.02, hm, w, k), flank(L - 0.34, sill + 0.03, nose + 0.005, w * 0.985, k), flank(L - 0.1, sill + 0.05, nose - 0.03, w * (round ? 0.93 : 0.955), k), flank(L, sill + 0.1, nose - 0.11, w * (round ? 0.84 : 0.885), k)];
  o.B = B; skin(P, c, B); bx(P, '#22252a', 2 * w - 0.24, 0.34, L - cab - 0.2, 0, 0.62, (L + cab) / 2 - 0.05);
  cabin(P, c, { A, D: cab - 0.06, R0, R1, roof, posts: o.posts, post: c, cw: 0.1 }, w - 0.085, w * 0.745, hood, belt);
  { const z0 = A + 0.14, z1 = L - 0.36, h0 = hood + (hm - hood) * (z0 - A) / (ax - A), x0 = w * 0.6, x1 = w * 0.56; if (z0 < ax) quad(P, c, [-x0, h0 + 0.02, z0], [x0, h0 + 0.02, z0], [x0, hm + 0.024, ax], [-x0, hm + 0.024, ax], 0, 1, 0); quad(P, c, [-x0, hm + 0.024, Math.max(ax, z0)], [x0, hm + 0.024, Math.max(ax, z0)], [x1, nose + 0.018, z1], [-x1, nose + 0.018, z1], 0, 1, 0); }
  // the bed: a floor with ribs, walls with a folded rim, a tailgate with a hollow pressed in it
  const top = o.side || belt - 0.02, h = top - 0.5;
  bx(P, '#25272b', 2 * w - 0.12, 0.06, len - 0.04, 0, 0.66, zb); for (let i = -2; i < 3; i++) bx(P, '#33363b', 0.09, 0.016, len - 0.12, i * 0.27, 0.697, zb);
  bx(P, c, 2 * w - 0.1, h, 0.05, 0, 0.5 + h / 2, bed - 0.025); bx(P, c, 2 * w - 0.12, h - 0.03, 0.06, 0, 0.515 + h / 2, -L + 0.03); bx(P, '#1f2125', 2 * w - 0.2, h - 0.12, 0.012, 0, 0.6 + h / 2, -L + 0.066);
  { const y0 = 0.6, y1 = top - 0.13; for (const y of [y0, y1]) bx(P, c, 1.34 * w, 0.03, 0.02, 0, y, -L - 0.005); for (const s of [-1, 1]) bx(P, c, 0.03, y1 - y0 + 0.03, 0.02, s * 0.67 * w, (y0 + y1) / 2, -L - 0.005); }
  for (const s of [-1, 1]) {
    quad(P, c, [s * (w - 0.03), 0.5, -L], [s * (w - 0.03), 0.5, bed], [s * w, 0.66, bed], [s * w, 0.66, -L], s, 0, 0, 0.05); quad(P, c, [s * w, 0.66, -L], [s * w, 0.66, bed], [s * w, top - 0.16, bed], [s * w, top - 0.16, -L], s, 0, 0, 0.06); quad(P, c, [s * w, top - 0.16, -L], [s * w, top - 0.16, bed], [s * (w - 0.03), top, bed], [s * (w - 0.03), top, -L], s, 0, 0, 0.06);
    bx(P, '#1f2125', 0.012, h - 0.16, len - 0.08, s * (w - 0.1), 0.6 + h / 2, zb); bx(P, K, 0.09, 0.026, len, s * (w - 0.065), top + 0.006, zb); bx(P, K, 0.012, h - 0.05, 0.014, s * (w - 0.006), 0.53 + h / 2, bed + 0.02);
    bx(P, '#2a2c30', 0.16, 0.24, 0.9, s * (w - 0.17), 0.8, -ax); // the wheel's box in the bed
    bx(P, o.mirror || c, 0.1, 0.035, 0.05, s * (w - 0.01), hood + 0.06, A - 0.27); lump(P, o.mirror || c, 0.2, 0.18, 0.11, s * (w + 0.11), hood + 0.13, A - 0.27); bx(P, '#8fa0ae', 0.15, 0.135, 0.01, s * (w + 0.11), hood + 0.13, A - 0.33);
    for (const z of [A - 0.12, ...(o.posts || [(R0 + R1) / 2]).map((q) => q - 0.02)]) bx(P, K, 0.014, belt - 0.58, 0.012, s * (w - 0.006), belt / 2 + 0.2, z);
    for (const z of (o.posts || [(R0 + R1) / 2])) bx(P, o.trim || K, 0.03, 0.034, 0.17, s * (w + 0.002), belt - 0.19, z + 0.17);
    bx(P, '#2a2c30', 0.17, 0.045, A - cab - 0.35, s * (w + 0.0), 0.385, (A + cab) / 2 - 0.05); bx(P, tr, 0.02, 0.016, A - cab - 0.4, s * (w + 0.08), 0.4, (A + cab) / 2 - 0.05); // running board
    bx(P, '#7c0d12', 0.13, 0.36, 0.035, s * (w - 0.08), top - 0.24, -L - 0.008); bx(P, RED, 0.1, 0.15, 0.02, s * (w - 0.08), top - 0.155, -L - 0.022); bx(P, '#fff1ea', 0.1, 0.07, 0.02, s * (w - 0.08), top - 0.275, -L - 0.022); bx(P, AMBER, 0.1, 0.07, 0.02, s * (w - 0.08), top - 0.36, -L - 0.022); bx(P, RED, 0.016, 0.3, 0.1, s * (w - 0.006), top - 0.24, -L + 0.04);
    for (const z of [ax, -ax]) { cyl(P, K, r + 0.055, 0.06, s * (w - 0.028), r + 0.06, z, 'x', 28); arch(P, o.flare || c, s * (w - 0.002), r + 0.055, z, r + 0.05, 0.1, 0.05); add(o.steel ? steel(r, 0.24, o.steel) : alloy(r, 0.25, ...(o.rim || ['#c3c8cf', 0.66, 6, 0.06])), s * (w - 0.1), r, z); bx(P, K, 0.2, 0.2, 0.02, s * (w - 0.12), 0.34, z - r - 0.1); }
    bar(P, K, 0.011, [s * 0.1, hood + 0.03, A + 0.06], [s * 0.1 + 0.32, hood + 0.14, A - 0.05]); // wipers
  }
  // the face: big square lamps round the corners, a grille in a frame, a bumper with fog lamps
  const xe = w * (round ? 0.84 : 0.885), ly1 = nose - 0.13, ly0 = nose - 0.33;
  patch(P, K, B, 2.55, 3.9, L - 0.3, L - 0.002, 0.005); patch(P, LAMP, B, 2.75, 3.75, L - 0.27, L - 0.002, 0.011); patch(P, AMBER, B, 2.75, 3.75, L - 0.28, L - 0.215, 0.013);
  front(P, K, L, [[w * 0.5, ly0 - 0.02], [xe - 0.005, ly0 - 0.02], [xe - 0.04, ly1 + 0.015], [w * 0.47, ly1 + 0.015]]); front(P, LAMP, L + 0.006, [[w * 0.53, ly0], [xe - 0.02, ly0], [xe - 0.05, ly1], [w * 0.5, ly1]]); for (const s of [-1, 1]) cyl(P, '#8ea5bb', 0.055, 0.02, s * w * 0.66, (ly0 + ly1) / 2, L + 0.006, 'z', 16);
  front(P, tr, L, [[0, nose - 0.115], [w * 0.47, nose - 0.115], [w * 0.43, nose - 0.37], [0, nose - 0.37]]); front(P, K, L + 0.007, [[0, nose - 0.14], [w * 0.44, nose - 0.14], [w * 0.405, nose - 0.35], [0, nose - 0.35]]); for (let i = 1; i < 4; i++) bx(P, tr, w * 0.84, 0.02, 0.014, 0, nose - 0.14 - i * 0.053, L + 0.018);
  bx(P, K, w * 1.72, 0.15, 0.14, 0, 0.53, L - 0.01); bx(P, '#2a2c30', w * 1.5, 0.05, 0.16, 0, 0.44, L - 0.01); for (const s of [-1, 1]) { cyl(P, '#fff3cf', 0.045, 0.02, s * w * 0.7, 0.53, L + 0.064, 'z', 14); quad(P, K, [s * w * 0.86, 0.455, L + 0.06], [s * w * 0.86, 0.605, L + 0.06], [s * w * 0.99, 0.605, L - 0.16], [s * w * 0.99, 0.455, L - 0.16], s, 0, 1, 0.04); }
  bx(P, PLATE, 0.42, 0.12, 0.015, 0, 0.55, L + 0.064);
  bx(P, '#2a2c30', w * 1.9, 0.13, 0.17, 0, 0.5, -L - 0.065); bx(P, '#5b6068', w * 1.2, 0.012, 0.13, 0, 0.57, -L - 0.07); bx(P, PLATE, 0.42, 0.12, 0.012, 0, 0.5, -L - 0.155); bx(P, K, 0.24, 0.06, 0.03, 0, top - 0.09, -L - 0.008); bx(P, '#24262a', 1.0, 0.16, 2 * L - 0.8, 0, 0.42, 0);
}
//= function underbone
function underbone(P, F, add, c, o) {
  const m0 = o.slim ? 0.8 : 1, k2 = o.k2 || K, k = o.k || SIL, up = o.slim ? 0.02 : 0;
  // the leg shields: folded plates, a sharp nose down the middle, dark inside
  const S = [[0.33, 0.07, 0.345, 0.37, 0.395], [0.46, 0.155, 0.385, 0.415, 0.45], [0.62, 0.205, 0.41, 0.45, 0.49], [0.78, 0.185, 0.415, 0.455, 0.497], [0.92, 0.115, 0.4, 0.435, 0.475], [0.975, 0.075, 0.385, 0.42, 0.45]].map(([y, x, a, b, d]) => [y, [[x * m0, a], [x * m0 - 0.012, b], [0.045, d]]]);
  skin(P, c, S, 'y', 0, 1, 3); skin(P, k2, S.map(([y, q]) => [y, [[q[0][0] - 0.004, q[0][1] - 0.002], [q[0][0], q[0][1]], [q[2][0], q[2][1]]]]), 'y', 0, 0, 0);
  patch(P, k2, S, 3.0 - 0.34, 3, 0.36, 0.9, 0.006, 0, 'y'); // the dark fork cover in the middle
  for (const q of [0.52, 0.56, 0.6]) bx(P, K, 0.09, 0.012, 0.012, 0, q, 0.487);
  patch(P, k, S, 2.12, 2.24, 0.48, 0.74, 0.006, 0, 'y'); patch(P, k, S, 2.34, 2.4, 0.52, 0.7, 0.006, 0, 'y'); // stripes on the shields
  // round the handlebar: a wedge-shaped cowl, the lamp let into its front, the dials behind
  const H = [[0.24, [[0.04, 0.965], [0.055, 0.985], [0.035, 1.005]]], [0.35, [[0.07, 0.94], [0.12 * m0, 0.985], [0.06, 1.038]]], [0.48, [[0.075, 0.915], [0.15 * m0, 0.97], [0.075 * m0, 1.03]]], [0.585, [[0.055, 0.9], [0.105 * m0, 0.935], [0.065 * m0, 0.985]]]];
  skin(P, c, H, 'z', 2, 1, 3); patch(P, '#9fb4c8', H, 1.25, 2.55, 0.5, 0.583, 0.005); patch(P, LAMP, H, 1.4, 2.4, 0.515, 0.583, 0.01);
  front(P, '#9fb4c8', 0.585, [[0, 0.912], [0.065 * m0, 0.912], [0.096 * m0, 0.936], [0.064 * m0, 0.976]]); front(P, LAMP, 0.591, [[0, 0.92], [0.06 * m0, 0.92], [0.086 * m0, 0.937], [0.058 * m0, 0.968]]); front(P, LAMP, 0.591, [[0, 0.92], [0.02, 0.92], [0.058 * m0, 0.968], [0, 0.968]]);
  bx(P, K, 0.13 * m0, 0.016, 0.1, 0, 1.046, 0.385, 0.18); bx(P, '#9fd0e8', 0.085 * m0, 0.006, 0.055, 0, 1.056, 0.38, 0.18); quad(P, '#3a4048', [-0.06 * m0, 1.03, 0.47], [0.06 * m0, 1.03, 0.47], [0.05 * m0, 1.085, 0.43], [-0.05 * m0, 1.085, 0.43], 0, 1, 1, 0.01); // dials and a little screen
  // the bone, the side covers running up into the tail, the seat in two steps
  skin(P, k2, [[0.42, [[0.035, 0.6], [0.05, 0.66], [0.035, 0.73]]], [0.24, [[0.045, 0.45], [0.065, 0.52], [0.045, 0.6]]], [0.05, [[0.06, 0.4], [0.08, 0.49], [0.05, 0.585]]], [-0.12, [[0.07, 0.4], [0.088, 0.5], [0.07, 0.6]]]], 'z', 0, 0, 3);
  const T = [[0.07, [[0.045, 0.49], [0.058, 0.53], [0.056, 0.6], [0.035, 0.63]]], [-0.08, [[0.07, 0.465], [0.112, 0.525], [0.112, 0.635], [0.07, 0.675]]], [-0.38, [[0.07, 0.535 + up], [0.13, 0.595 + up], [0.124, 0.695 + up], [0.08, 0.73 + up]]], [-0.68, [[0.05, 0.64 + up], [0.104, 0.688 + up], [0.1, 0.762 + up], [0.065, 0.79 + up]]], [-0.94, [[0.018, 0.735 + up * 2], [0.045, 0.757 + up * 2], [0.043, 0.79 + up * 2], [0.028, 0.806 + up * 2]]]];
  skin(P, c, T, 'z', 2, 1, 4); patch(P, k2, T, 1.0, 1.55, -0.3, 0.05, 0.005); // dark below, a stripe that widens along the side
  patch(P, k, T, 2.42, 2.66, -0.36, -0.02, 0.006); patch(P, k, T, 2.3, 2.66, -0.68, -0.36, 0.006); patch(P, k, T, 2.3, 2.5, -0.88, -0.68, 0.006); patch(P, K, T, 2.14, 2.22, -0.6, -0.1, 0.006); if (o.slim) patch(P, '#f2f4ee', T, 2.72, 2.8, -0.64, -0.06, 0.006);
  const Z = [[0.09, [[0.04, 0.652], [0.05, 0.668], [0.035, 0.684]]], [-0.02, [[0.09, 0.668], [0.108, 0.7], [0.075, 0.728]]], [-0.3, [[0.118, 0.694 + up], [0.134, 0.732 + up], [0.095, 0.764 + up]]], [-0.37, [[0.118, 0.7 + up], [0.134, 0.75 + up], [0.095, 0.797 + up]]], [-0.7, [[0.09, 0.765 + up], [0.106, 0.806 + up], [0.075, 0.838 + up]]], [-0.8, [[0.05, 0.788 + up], [0.06, 0.806 + up], [0.045, 0.822 + up]]]];
  skin(P, K, Z, 'z', 3, 1, 3); patch(P, '#3b3e45', Z, 2.0, 2.16, -0.72, 0.0, 0.004); // a seam along the seat
  // engine, its fins, gearbox, step-through
  bx(P, '#4a4e55', 0.2, 0.15, 0.25, 0, 0.32, -0.02); bx(P, '#5d626a', 0.215, 0.09, 0.16, 0, 0.33, -0.05); cyl(P, '#9aa1aa', 0.07, 0.235, 0, 0.32, -0.04, 'x', 16); cyl(P, '#5d626a', 0.04, 0.242, 0, 0.32, -0.04, 'x', 12);
  for (let i = 0; i < 5; i++) bx(P, i % 2 ? '#33363c' : '#8a9099', 0.118 - i * 0.004, 0.118 - i * 0.004, 0.034, 0, 0.345 + i * 0.008, 0.12 + i * 0.036, -0.2);
  bx(P, k2, 0.05, 0.085, 0.42, 0.095, 0.31, -0.36, -0.05); bx(P, '#2c2f35', 0.052, 0.03, 0.3, 0.095, 0.315, -0.36, -0.05); // chain case
  guard(P, K, 0.315, 0.02, 0.055, 0.3, -0.58, 1.1, 2.1);
  bx(P, K, 0.13, 0.2, 0.014, 0, 0.55, -0.92, 0.42); bx(P, PLATE, 0.15, 0.11, 0.008, 0, 0.545, -0.935, 0.42);
  const tz = -0.94, ty = 0.77 + up * 2; patch(P, '#d81c1c', T, 2.05, 3.0, -0.938, -0.84, 0.006); quad(P, '#d81c1c', [-0.04, ty - 0.02, tz - 0.008], [0.04, ty - 0.02, tz - 0.008], [0.036, ty + 0.03, tz - 0.008], [-0.036, ty + 0.03, tz - 0.008], 0, 0, -1, 0.016);
  for (const m of [-1, 1]) {
    bar(F, SIL, 0.017, [m * 0.066, 0.6, 0.55], [m * 0.066, 0.3, 0.68]); bar(F, K, 0.026, [m * 0.066, 0.5, 0.597], [m * 0.066, 0.3, 0.68], 0.022); bar(P, K, 0.02, [m * 0.066, 0.86, 0.45], [m * 0.066, 0.58, 0.565]);
    bar(P, K, 0.017, [m * 0.075, 0.32, -0.12], [m * 0.078, 0.3, -0.58]); bar(P, SIL, 0.011, [m * 0.118, 0.62, -0.46], [m * 0.1, 0.32, -0.56]);
    for (let i = 0; i < 5; i++) { const t = 0.12 + i * 0.13; bar(P, o.spring || K, 0.025, [m * (0.118 - 0.018 * t), 0.62 - 0.3 * t, -0.46 - 0.1 * t], [m * (0.118 - 0.018 * (t + 0.07)), 0.62 - 0.3 * (t + 0.07), -0.46 - 0.1 * (t + 0.07)], 0.025, 10); } // springs, turn by turn
    bar(P, K, 0.013, [m * 0.08, 0.995, 0.36], [m * 0.24, 1.01, 0.315]); bar(P, K, 0.02, [m * 0.2, 1.005, 0.327], [m * 0.315, 1.012, 0.29]); bar(P, SIL, 0.022, [m * 0.315, 1.012, 0.29], [m * 0.325, 1.0125, 0.287]); bar(P, SIL, 0.0065, [m * 0.18, 1.0, 0.385], [m * 0.3, 1.008, 0.345]);
    bar(P, K, 0.0065, [m * 0.17, 1.01, 0.34], [m * 0.235, 1.15, 0.35]); lump(P, K, 0.11, 0.07, 0.022, m * 0.262, 1.172, 0.352); bx(P, '#aebfce', 0.088, 0.05, 0.006, m * 0.262, 1.172, 0.338); // square mirrors
    quad(P, AMBER, [m * 0.095 * m0, 0.79, 0.49], [m * 0.17 * m0, 0.81, 0.462], [m * 0.15 * m0, 0.85, 0.455], [m * 0.09 * m0, 0.825, 0.485], m * 0.3, 0, 1, 0.014); bx(P, AMBER, 0.05, 0.026, 0.035, m * 0.085, 0.72 + up, -0.885);
    bar(P, SIL, 0.011, [m * 0.09, 0.27, 0.0], [m * 0.21, 0.27, 0.02]); bar(P, K, 0.014, [m * 0.15, 0.272, 0.01], [m * 0.215, 0.272, 0.021]); bar(P, SIL, 0.009, [m * 0.1, 0.33, -0.33], [m * 0.18, 0.33, -0.33]);
    line(P, SIL, 0.01, [[m * 0.108, 0.79 + up, -0.6], [m * 0.108, 0.85 + up, -0.76], [m * 0.07, 0.868 + up, -0.89], [0, 0.872 + up, -0.9]]); // grab rail
  }
  guard(F, c, 0.325, 0.026, 0.06, 0.3, 0.68, 0.7, 2.2); // front mudguard
  bar(P, '#8a9099', 0.018, [-0.05, 0.31, 0.29], [-0.11, 0.2, 0.12]); bar(P, '#8a9099', 0.018, [-0.11, 0.2, 0.12], [-0.13, 0.24, -0.18]);
  if (o.bare) { /* (pipes: models.js) */ } else if (o.loud) { bar(P, o.loud, 0.024, [-0.13, 0.24, -0.18], [-0.15, 0.33, -0.42], 0.03, 14); bar(P, SIL, 0.062, [-0.15, 0.33, -0.42], [-0.172, 0.5, -0.86], 0.062, 16); bar(P, o.loud, 0.066, [-0.1505, 0.334, -0.43], [-0.153, 0.353, -0.48], 0.066, 16); bar(P, o.loud, 0.066, [-0.1695, 0.48, -0.81], [-0.172, 0.5, -0.862], 0.066, 16); bar(P, '#0c0c0e', 0.045, [-0.172, 0.5, -0.85], [-0.1725, 0.504, -0.872], 0.045, 14); }
  else if (o.slim) { bar(P, SIL, 0.022, [-0.13, 0.24, -0.18], [-0.145, 0.3, -0.42], 0.052, 14); bar(P, SIL, 0.052, [-0.145, 0.3, -0.42], [-0.155, 0.37, -0.68], 0.034, 14); bar(P, K, 0.03, [-0.155, 0.37, -0.68], [-0.16, 0.41, -0.86], 0.03, 12); }
  else { bar(P, K, 0.03, [-0.13, 0.24, -0.18], [-0.145, 0.29, -0.4], 0.05, 14); bar(P, K, 0.052, [-0.145, 0.29, -0.4], [-0.158, 0.375, -0.8], 0.052, 14); bar(P, SIL, 0.056, [-0.15, 0.315, -0.5], [-0.156, 0.355, -0.7], 0.056, 14); bar(P, '#0c0c0e', 0.03, [-0.158, 0.374, -0.795], [-0.1585, 0.378, -0.812], 0.03, 12); }
  for (const z of [0.68, -0.58]) { cyl(P, '#9aa1aa', 0.075, 0.09, 0, 0.3, z, 'x', 16); add(o.wire ? wire(0.3, o.rim || SIL) : alloy(0.3, 0.075, o.rim || SIL, 0.82, 5, 0.034, '#1f2126'), 0, 0.3, z); }
}
//= function sheet
function sheet(list, color, a, b, c, d, nx, ny, nz) {
  quad(list, color, a, b, c, d, nx, ny, nz, 0.012);
}
//= function skinAt
function skinAt(o, z, y) {
  const B = o.B; let i = 0; while (i < B.length - 2 && z > B[i + 1][0]) i++;
  const a = B[i], b = B[i + 1], t = Math.min(1, Math.max(0, (z - a[0]) / (b[0] - a[0]))), p = a[1].map((q, k) => [q[0] + (b[1][k][0] - q[0]) * t, q[1] + (b[1][k][1] - q[1]) * t]);
  let k = 0; while (k < p.length - 2 && y > p[k + 1][1]) k++;
  return p[k][0] + (p[k + 1][0] - p[k][0]) * Math.min(1, Math.max(0, (y - p[k][1]) / (p[k + 1][1] - p[k][1]))) + 0.005;
}
//= function bends
function bends(o) {
  return o.B.map((q) => q[0]);
}
//= function lids
function lids(o) {
  const { L, A, ax, hood, nose, R0, roof } = o, hm = (hood + nose) / 2 + 0.03, z0 = A + 0.14, t = (z0 - A) / (ax - A), R1 = o.R1 ?? o.cab + 0.1, up = o.cab ? 0.032 : 0.022;
  const l = [[[z0, hood + (hm - hood) * t + up], [ax, hm + up], [L - 0.46, nose + 0.01 + up - 0.002]], [[R0 - 0.2, roof + 0.02], [R1 + 0.16, roof + 0.018]]];
  if (o.boot && o.D - 0.1 > -L + 0.5) l.push([[o.D - 0.1, o.boot + 0.012], [-L + 0.46, o.boot + 0.009]]);
  return l;
}
//= function ride
function ride(kind) {
  return { wave125: [[[0.122, 0.585, -0.1], [0.137, 0.645, -0.38], [0.112, 0.725, -0.66]], 0.03], harley: [[[0.1, 0.86, 0.38], [0.15, 0.858, 0.24], [0.15, 0.85, 0.06], [0.11, 0.835, -0.06]], 0.036] }[kind];
}
//= function tank
function tank(P, c) {
  skin(P, c, [[-0.17, [[0.03, 0.79], [0.045, 0.815], [0.03, 0.845]]], [-0.06, [[0.07, 0.775], [0.105, 0.835], [0.045, 0.9]]], [0.06, [[0.09, 0.765], [0.145, 0.85], [0.06, 0.945]]], [0.24, [[0.095, 0.765], [0.145, 0.858], [0.062, 0.962]]], [0.38, [[0.065, 0.785], [0.097, 0.86], [0.045, 0.935]]], [0.46, [[0.03, 0.82], [0.045, 0.85], [0.03, 0.89]]]], 'z', 3, 0, 3);
}
//= function saddle
function saddle(P, c) {
  skin(P, K, [[-0.9, [[0.04, 0.75], [0.05, 0.765], [0.035, 0.785]]], [-0.84, [[0.085, 0.74], [0.1, 0.77], [0.07, 0.805]]], [-0.62, [[0.105, 0.74], [0.12, 0.78], [0.085, 0.825]]], [-0.52, [[0.115, 0.74], [0.135, 0.79], [0.09, 0.84]]], [-0.45, [[0.14, 0.715], [0.165, 0.765], [0.12, 0.82]]], [-0.34, [[0.145, 0.69], [0.17, 0.735], [0.125, 0.785]]], [-0.16, [[0.11, 0.705], [0.13, 0.745], [0.095, 0.785]]], [-0.06, [[0.055, 0.745], [0.07, 0.765], [0.05, 0.79]]]], 'z', 3, 0, 3);
  for (const m of [-1, 1]) {
    for (const [x0, x1, y0, y1, z0, z1] of [[0.18, 0.318, 0.38, 0.62, -1.0, -0.54]]) { // a box with its edges cut off, and its lid
      const X = m * x1, x = m * (x1 - 0.03), i = m * x0; quad(P, c, [X, y0 + 0.03, z0 + 0.03], [X, y1 - 0.03, z0 + 0.03], [X, y1 - 0.03, z1 - 0.03], [X, y0 + 0.03, z1 - 0.03], m, 0, 0); quad(P, c, [x, y1, z0 + 0.03], [i, y1, z0 + 0.03], [i, y1, z1 - 0.03], [x, y1, z1 - 0.03], 0, 1, 0); quad(P, c, [x, y0, z0 + 0.03], [i, y0, z0 + 0.03], [i, y0, z1 - 0.03], [x, y0, z1 - 0.03], 0, -1, 0);
      quad(P, c, [X, y1 - 0.03, z0 + 0.03], [x, y1, z0 + 0.03], [x, y1, z1 - 0.03], [X, y1 - 0.03, z1 - 0.03], m, 1, 0); quad(P, c, [X, y0 + 0.03, z0 + 0.03], [x, y0, z0 + 0.03], [x, y0, z1 - 0.03], [X, y0 + 0.03, z1 - 0.03], m, -1, 0);
      for (const [q, w, d] of [[z0, z0 + 0.03, -1], [z1, z1 - 0.03, 1]]) { quad(P, c, [x, y0 + 0.02, q], [i, y0 + 0.02, q], [i, y1 - 0.02, q], [x, y1 - 0.02, q], 0, 0, d); quad(P, c, [X, y0 + 0.03, w], [x, y0 + 0.02, q], [x, y1 - 0.02, q], [X, y1 - 0.03, w], m, 0, d); quad(P, c, [x, y1, w], [i, y1, w], [i, y1 - 0.02, q], [x, y1 - 0.02, q], 0, 1, d); }
    }
    bx(P, K, 0.014, 0.02, 0.43, m * 0.317, 0.545, -0.77); bx(P, SIL, 0.016, 0.06, 0.04, m * 0.318, 0.53, -0.77); bx(P, c, 0.05, 0.15, 0.24, m * 0.11, 0.55, -0.24);
  }
}
//= kind redbike
    // น้ากบ's: white and yellow on red, gold wheels and springs, a fat silver pipe with gold rings, a small screen
    underbone(P, F, add, color, { k: '#ffffff', rim: '#e0b84a', spring: '#ffd21f', loud: '#e0b84a' });
    for (const m of [-1, 1]) { bx(P, '#ffd21f', 0.008, 0.02, 0.36, m * 0.131, 0.585, -0.32, 0.1); cyl(P, '#c9ced6', 0.11, 0.006, m * 0.05, 0.3, 0.68, 'x', 18); }
    quad(P, '#26384a', [-0.085, 1.035, 0.5], [0.085, 1.035, 0.5], [0.06, 1.16, 0.41], [-0.06, 1.16, 0.41], 0, 1, 1, 0.01); bx(P, color, 0.16, 0.02, 0.12, 0, 0.885, -0.9, -0.5);
//= kind filano
    const gi = kind === 'giorno', k = '#1b1c20', gr = gi ? '#4a4338' : '#34373d', sil = '#dfe3e8', tan = gi ? '#3b2c22' : '#7d5138';
    // the back: full at the sides, drawn in to the tail, with a fold all along
    const T = (gi ? [[0.05, 0.1, 0.14, 0.33, 0.46, 0.6, 0.67], [-0.1, 0.15, 0.192, 0.33, 0.47, 0.63, 0.71], [-0.42, 0.14, 0.212, 0.4, 0.53, 0.68, 0.75], [-0.68, 0.1, 0.165, 0.5, 0.6, 0.71, 0.775], [-0.9, 0.04, 0.075, 0.62, 0.67, 0.735, 0.765]] : [[0.05, 0.09, 0.125, 0.33, 0.48, 0.61, 0.67], [-0.1, 0.13, 0.178, 0.34, 0.5, 0.64, 0.71], [-0.42, 0.12, 0.204, 0.43, 0.555, 0.69, 0.75], [-0.7, 0.085, 0.15, 0.54, 0.64, 0.73, 0.78], [-0.94, 0.03, 0.06, 0.665, 0.7, 0.755, 0.78]]).map(([z, a, b, y0, y1, y2, y3]) => [z, [[a, y0], [b, y1], [b - 0.008, y2], [a * 0.8, y3]]]);
    skin(P, color, T, 'z', 3, 1, 4);
    if (gi) { patch(P, '#f7f1df', T, 2.3, 2.62, -0.62, -0.2, 0.006); patch(P, '#f7f1df', T, 2.12, 2.18, -0.66, -0.06, 0.006); } else { patch(P, sil, T, 2.72, 2.82, -0.86, 0.02, 0.006); patch(P, sil, T, 1.96, 2.04, -0.7, -0.1, 0.006); }
    for (let i = 0; i < 4; i++) patch(P, k, T, 1.25 + i * 0.14, 1.31 + i * 0.14, -0.34, -0.16, 0.006); // air for the engine
    // the shield: folded plates round a nose, grey inside
    const S = [[0.24, 0.15, 0.315, 0.36, 0.395], [0.36, 0.195, 0.36, 0.415, 0.465], [0.5, 0.222, 0.395, 0.46, 0.522], [0.66, 0.215, 0.4, 0.465, 0.53], [0.8, 0.175, 0.385, 0.45, 0.503], [0.93, 0.1, 0.365, 0.41, 0.45]].map(([y, x, a, b, d]) => [y, [[x, a], [x - 0.018, b], [0.06, d]]]);
    skin(P, color, S, 'y', 1, 1, 3); skin(P, gr, S.map(([y, q]) => [y, [[q[0][0] - 0.004, q[0][1] - 0.002], [q[0][0], q[0][1]], [q[2][0], q[2][1]]]]), 'y', 0, 0, 0); bx(P, k, 0.2, 0.16, 0.03, 0, 0.72, 0.385, 0.06); bx(P, '#5d626a', 0.06, 0.02, 0.05, 0, 0.84, 0.36); // (a pocket, a hook for bags)
    patch(P, sil, S, 1.92, 2.04, 0.3, 0.92, 0.006, 0, 'y'); // bright round its edge
    // the cowl round the handlebar, the lamp in a chrome frame
    const H = [[0.24, [[0.045, 0.975], [0.06, 1.0], [0.04, 1.02]]], [0.36, [[0.08, 0.95], [0.125, 1.0], [0.065, 1.055]]], [0.48, [[0.08, 0.925], [0.135, 0.985], [0.075, 1.055]]], [0.56, [[0.06, 0.92], [0.105, 0.98], [0.06, 1.035]]]];
    skin(P, color, H, 'z', 2, 1, 3);
    if (gi) { cyl(P, sil, 0.084, 0.04, 0, 0.985, 0.558, 'z', 24); cyl(P, '#fffdf0', 0.07, 0.046, 0, 0.985, 0.56, 'z', 24); cyl(P, '#d8e4ee', 0.03, 0.05, 0, 0.985, 0.561, 'z', 16); } else { front(P, sil, 0.56, [[0, 0.925], [0.07, 0.925], [0.112, 0.98], [0.07, 1.035]]); front(P, sil, 0.56, [[0, 0.925], [0.03, 0.925], [0.07, 1.035], [0, 1.035]]); front(P, '#fffdf0', 0.567, [[0, 0.938], [0.064, 0.938], [0.098, 0.98], [0.062, 1.022]]); front(P, '#fffdf0', 0.567, [[0, 0.938], [0.03, 0.938], [0.062, 1.022], [0, 1.022]]); }
    bx(P, k, 0.13, 0.014, 0.09, 0, 1.062, 0.39, 0.15); bx(P, '#9fd0e8', 0.09, 0.006, 0.055, 0, 1.071, 0.388, 0.15);
    guard(F, color, 0.25, 0.03, 0.085, 0.24, 0.66, 0.35, 2.7); bx(F, sil, 0.03, 0.012, 0.16, 0, 0.528, 0.66); // a full mudguard with a bright crest
    // the flat floor with its rubber ribs, in one line with the sills
    bx(P, color, 0.36, 0.07, 0.4, 0, 0.213, 0.13); for (const s of [-1, 1]) quad(P, color, [s * 0.18, 0.248, -0.07], [s * 0.18, 0.248, 0.33], [s * 0.15, 0.3, 0.35], [s * 0.15, 0.33, -0.1], s, 1, 0, 0.02); bx(P, k, 0.3, 0.014, 0.37, 0, 0.255, 0.13); for (const x of [-0.1, -0.05, 0, 0.05, 0.1]) bx(P, gr, 0.014, 0.008, 0.34, x, 0.264, 0.13);
    // the seat: dark below, brown on top, a seam between
    const Z = [[0.05, [[0.07, 0.69], [0.08, 0.71], [0.055, 0.728]]], [-0.04, [[0.125, 0.702], [0.142, 0.742], [0.1, 0.772]]], [-0.34, [[0.14, 0.734], [0.156, 0.772], [0.11, 0.8]]], [-0.4, [[0.14, 0.742], [0.156, 0.788], [0.11, 0.823]]], [-0.68, [[0.11, 0.772], [0.126, 0.81], [0.088, 0.84]]], [-0.77, [[0.06, 0.78], [0.07, 0.8], [0.05, 0.818]]]];
    skin(P, k, Z, 'z', 3, 1, 1); skin(P, tan, Z, 'z', 0, 2, 3); patch(P, '#e9dcc4', Z, 2.0, 2.1, -0.72, 0.0, 0.004);
    for (const m of [-1, 1]) {
      line(P, sil, 0.012, [[m * 0.12, 0.78, -0.62], [m * 0.13, 0.855, -0.76], [m * 0.09, 0.875, -0.9], [0, 0.878, -0.92]]);
      if (gi) { cyl(P, sil, 0.036, 0.02, m * 0.135, 0.735, 0.487, 'z', 16); cyl(P, '#ff9a2a', 0.028, 0.026, m * 0.135, 0.735, 0.489, 'z', 14); } else quad(P, '#ff9a2a', [m * 0.115, 0.68, 0.512], [m * 0.15, 0.7, 0.494], [m * 0.14, 0.79, 0.478], [m * 0.105, 0.78, 0.49], m * 0.4, 0, 1, 0.014);
      bx(P, '#ff9a2a', 0.06, 0.03, 0.035, m * 0.095, 0.66, -0.875);
      bar(P, k, 0.013, [m * 0.08, 1.0, 0.35], [m * 0.25, 1.025, 0.305]); bar(P, k, 0.02, [m * 0.2, 1.017, 0.318], [m * 0.32, 1.032, 0.285]); bar(P, sil, 0.022, [m * 0.32, 1.032, 0.285], [m * 0.33, 1.033, 0.282]); bar(P, sil, 0.0065, [m * 0.18, 1.01, 0.375], [m * 0.3, 1.02, 0.335]);
      bar(P, sil, 0.006, [m * 0.17, 1.02, 0.335], [m * 0.24, 1.17, 0.345]); if (gi) { cyl(P, sil, 0.05, 0.02, m * 0.265, 1.2, 0.348, 'z', 20); cyl(P, '#aebfce', 0.042, 0.006, m * 0.265, 1.2, 0.335, 'z', 18); } else { lump(P, sil, 0.105, 0.075, 0.02, m * 0.265, 1.195, 0.348); bx(P, '#aebfce', 0.084, 0.054, 0.006, m * 0.265, 1.195, 0.336); }
      bar(F, gr, 0.02, [m * 0.072, 0.5, 0.52], [m * 0.072, 0.24, 0.66]); bar(P, sil, 0.015, [m * 0.125, 0.5, -0.56], [m * 0.125, 0.27, -0.6], 0.015); for (let i = 0; i < 4; i++) bar(P, sil, 0.028, [m * 0.125, 0.47 - i * 0.045, -0.565 - i * 0.008], [m * 0.125, 0.448 - i * 0.045, -0.569 - i * 0.008], 0.028, 10);
    }
    if (gi) { for (const y of [0.52, 0.55, 0.58]) bx(P, k, 0.11, 0.012, 0.012, 0, y, 0.53); line(P, sil, 0.009, [[-0.13, 0.66, 0.497], [-0.055, 0.64, 0.535], [0.055, 0.64, 0.535], [0.13, 0.66, 0.497]]); }
    else { line(P, sil, 0.011, [[0, 0.3, 0.435], [0, 0.5, 0.53], [0, 0.66, 0.537], [0, 0.8, 0.51], [0, 0.93, 0.456]]); bx(P, sil, 0.06, 0.06, 0.012, 0, 0.62, 0.542); bx(P, color, 0.04, 0.04, 0.014, 0, 0.62, 0.544); }
    patch(P, '#d81c1c', T, 2.0, 3.0, gi ? -0.898 : -0.938, gi ? -0.8 : -0.84, 0.006); bx(P, '#d81c1c', gi ? 0.13 : 0.1, 0.05, 0.016, 0, gi ? 0.7 : 0.727, gi ? -0.905 : -0.945); bx(P, k, 0.13, 0.2, 0.02, 0, 0.5, -0.85, 0.32); bx(P, '#f4f4f0', 0.15, 0.1, 0.008, 0, 0.5, -0.866, 0.32);
    bx(P, '#80868e', 0.1, 0.13, 0.4, 0.125, 0.25, -0.4); bx(P, '#5d626a', 0.108, 0.05, 0.34, 0.125, 0.25, -0.4); cyl(P, '#9aa1aa', 0.07, 0.124, 0.13, 0.25, -0.24, 'x', 16); bx(P, k, 0.2, 0.16, 0.3, 0, 0.29, -0.16);
    bar(P, k, 0.045, [-0.15, 0.25, -0.24], [-0.165, 0.3, -0.76], 0.056, 14); bar(P, sil, 0.056, [-0.155, 0.268, -0.42], [-0.161, 0.29, -0.64], 0.056, 14); bar(P, gr, 0.03, [-0.165, 0.3, -0.75], [-0.166, 0.302, -0.785], 0.03, 12);
    bar(P, sil, 0.006, [0.1, 0.2, 0.0], [0.19, 0.03, 0.03]);
    for (const z of [0.66, -0.6]) add(cast(0.24, 0.1, sil), 0, 0.24, z);
    raise = 0.018;
//= kind civic
    // long and low, its roof runs down to the tail in one line; a bright wing across the grille from lamp to lamp, tail lamps like brackets
    const o = { L: 2.31, w: 0.9, nose: 0.83, hood: 0.94, belt: 0.95, boot: 1.02, roof: 1.42, A: 1.22, R0: 0.3, R1: -0.86, D: -1.86, ax: 1.35, r: 0.32, cw: 0.17, rim: trim.rim ? [trim.rim, 0.76, 5, 0.075, '#050506'] : ['#b9bec6', 0.75, 5, 0.06, '#1a1c20'] }, dark = !!trim.rim, wing = dark ? '#191b1f' : '#d7dbe1', { L, w } = o;
    O = o; if (kind === 'civicx') { o.r = 0.33; o.bare = true; } car(P, add, color, o); const B = o.B, xe = w * 0.85;
    patch(P, K, B, 2.75, 3.95, L - 0.4, L - 0.002, 0.004); patch(P, LAMP, B, 2.95, 3.5, L - 0.36, L - 0.002, 0.009); patch(P, wing, B, 3.55, 3.85, L - 0.4, L - 0.002, 0.01);
    front(P, K, L, [[0, 0.5], [w * 0.62, 0.5], [xe - 0.03, 0.56], [xe - 0.05, 0.632], [0, 0.632]].slice(0, 2).concat([[xe - 0.05, 0.632], [0, 0.632]])); front(P, LAMP, L + 0.007, [[w * 0.5, 0.57], [xe - 0.045, 0.575], [xe - 0.055, 0.61], [w * 0.46, 0.605]]); front(P, wing, L + 0.009, [[0, 0.605], [xe - 0.05, 0.612], [xe - 0.06, 0.642], [0, 0.642]]);
    for (const y of [0.53, 0.565]) bx(P, '#2b2e34', w * 0.86, 0.01, 0.012, 0, y, L + 0.012); for (const s of [-1, 1]) cyl(P, '#8ea5bb', 0.022, 0.02, s * w * 0.6, 0.588, L + 0.012, 'z', 12);
    front(P, K, L, [[0, 0.44], [w * 0.5, 0.44], [w * 0.6, 0.31], [0, 0.31]]); front(P, K, L, [[w * 0.64, 0.48], [w * 0.8, 0.45], [w * 0.77, 0.33], [w * 0.7, 0.33]]); for (const s of [-1, 1]) cyl(P, '#fff3cf', 0.03, 0.02, s * w * 0.73, 0.4, L + 0.01, 'z', 12);
    bx(P, PLATE, 0.42, 0.11, 0.012, 0, 0.45, L + 0.016); bx(P, K, w * 1.56, 0.03, 0.16, 0, 0.27, L - 0.03); for (const s of [-1, 1]) quad(P, K, [s * w * 0.78, 0.255, L + 0.05], [s * w * 0.78, 0.285, L + 0.05], [s * w * 0.99, 0.285, L - 0.3], [s * w * 0.99, 0.255, L - 0.3], 0, 1, 0, 0.03);
    // behind: lamps like brackets, along the top, down the side and in again, and round the corner
    patch(P, '#5a0c10', B, 2.45, 3.9, -L + 0.002, -L + 0.26, 0.004); patch(P, RED, B, 3.45, 3.85, -L + 0.002, -L + 0.24, 0.009); patch(P, RED, B, 2.5, 2.75, -L + 0.002, -L + 0.16, 0.009);
    front(P, '#5a0c10', -L, [[w * 0.36, 0.72], [xe - 0.01, 0.72], [xe - 0.045, 0.895], [w * 0.3, 0.895]], -1); for (const s of [-1, 1]) { bx(P, RED, 0.4, 0.036, 0.016, s * w * 0.585, 0.872, -L - 0.012); bx(P, RED, 0.042, 0.15, 0.016, s * (xe - 0.055), 0.81, -L - 0.012); bx(P, RED, 0.2, 0.032, 0.016, s * w * 0.7, 0.742, -L - 0.012); if (!o.bare) { cyl(P, SIL, 0.04, 0.14, s * w * 0.55, 0.28, -L + 0.045, 'z', 14); cyl(P, '#0c0c0e', 0.031, 0.142, s * w * 0.55, 0.28, -L + 0.042, 'z', 14); } bx(P, RED, 0.15, 0.035, 0.014, s * w * 0.68, 0.47, -L - 0.006); }
    front(P, K, -L, [[0, 0.44], [w * 0.64, 0.44], [w * 0.72, 0.345], [0, 0.345]], -1); bx(P, K, w * 1.52, 0.1, 0.1, 0, 0.3, -L + 0.07); for (let i = -2; i < 3; i++) bx(P, '#2b2e34', 0.014, 0.1, 0.03, i * 0.16, 0.32, -L - 0.004);
    bx(P, '#2a2c30', 0.52, 0.14, 0.012, 0, 0.62, -L - 0.004); bx(P, PLATE, 0.42, 0.11, 0.012, 0, 0.62, -L - 0.012); bx(P, wing, 0.56, 0.022, 0.03, 0, 0.705, -L - 0.004);
    if (dark) { bx(P, K, 1.3, 0.026, 0.22, 0, 1.15, -2.16, -0.05); for (const s of [-1, 1]) { bx(P, K, 0.03, 0.12, 0.13, s * 0.46, 1.09, -2.12, -0.2); bx(P, K, 0.02, 0.1, 0.24, s * 0.655, 1.14, -2.16); } } else bx(P, color, 1.36, 0.026, 0.14, 0, 1.035, -2.2, 0.16);
//= kind corolla
    // from the seventies and eighties: square, chrome all round, cream over brown
    const two = trim.low || '#7a5230', o = { L: 2.06, w: 0.8, nose: 0.86, hood: 0.92, belt: 0.93, boot: 0.93, roof: 1.37, A: 0.92, R0: 0.36, R1: -0.86, D: -1.28, ax: 1.2, r: 0.285, e: 9, up: trim.top || color, low: two, cw: 0.24, trim: SIL, post: trim.top || color, rim: trim.rim ? [trim.rim, 0.76, 8, 0.03, '#26221c'] : ['#9aa0a8', 0.66, 3, 0.1, '#d5d9df'] };
    car(P, add, color, o);
    for (const s of [-1, 1]) {
      bx(P, SIL, 0.016, 0.022, 3.2, s * 0.802, 0.71, 0); bx(P, SIL, 0.014, 0.03, 1.7, s * 0.782, 0.27, 0);
      for (const [x, q] of [[0.6, 0.105], [0.375, 0.095]]) { cyl(P, SIL, q, 0.04, s * x, 0.68, 2.065, 'z', 24); cyl(P, '#fff6dc', q - 0.017, 0.05, s * x, 0.68, 2.068, 'z', 24); cyl(P, '#d6d2c2', q * 0.35, 0.054, s * x, 0.68, 2.069, 'z', 12); }
      bx(P, AMBER, 0.17, 0.055, 0.03, s * 0.6, 0.5, 2.068); bx(P, SIL, 0.46, 0.17, 0.02, s * 0.49, 0.7, -2.064); bx(P, RED, 0.27, 0.14, 0.03, s * 0.42, 0.7, -2.066); bx(P, AMBER, 0.13, 0.14, 0.03, s * 0.625, 0.7, -2.066); bx(P, '#fff1ea', 0.09, 0.05, 0.034, s * 0.33, 0.655, -2.066);
      bar(P, SIL, 0.009, [s * 0.72, 0.86, 1.32], [s * 0.76, 0.97, 1.32]); cyl(P, SIL, 0.052, 0.07, s * 0.765, 0.98, 1.33, 'z', 16); cyl(P, '#8fa0ae', 0.042, 0.006, s * 0.765, 0.98, 1.292, 'z', 16); // mirrors out on the wings
      for (const m of [1, -1]) { bx(P, SIL, 0.1, 0.1, 0.05, s * 0.76, 0.42, m * 2.09); bx(P, SIL, 0.05, 0.1, 0.3, s * 0.8, 0.42, m * 1.96); }
    }
    bx(P, SIL, 1.5, 0.25, 0.016, 0, 0.68, 2.056); bx(P, '#2a2620', 1.46, 0.21, 0.02, 0, 0.68, 2.057); for (let i = 0; i < 5; i++) bx(P, SIL, 0.56, 0.01, 0.03, 0, 0.6 + i * 0.04, 2.06); bx(P, SIL, 0.012, 0.2, 0.034, 0, 0.68, 2.06);
    for (const m of [1, -1]) { bx(P, SIL, 1.5, 0.1, 0.08, 0, 0.42, m * 2.1); bx(P, K, 1.6, 0.028, 0.09, 0, 0.42, m * 2.103); bx(P, PLATE, 0.42, 0.11, 0.012, 0, m > 0 ? 0.32 : 0.56, m * (m > 0 ? 2.08 : 2.07)); for (const s of [-1, 1]) bx(P, SIL, 0.05, 0.14, 0.05, s * 0.34, 0.42, m * 2.135); }
    bx(P, SIL, 1.2, 0.014, 0.03, 0, 0.945, 1.95); bar(P, SIL, 0.022, [-0.5, 0.24, -1.8], [-0.5, 0.24, -2.16], 0.022, 12);
    if (trim.dolls) { // น้องกิต's: a roof rack, whitewalls, and the two dolls on the bonnet and behind
      dolls(P, 0.42, 0.915, 1.12, 1.05); dolls(P, 0.3, 1.41, -0.3, 1.0);
      for (const s of [-1, 1]) { bar(P, SIL, 0.014, [s * 0.5, 1.45, 0.15], [s * 0.5, 1.45, -0.75]); for (const z of [0.1, -0.7]) bar(P, SIL, 0.012, [s * 0.5, 1.36, z], [s * 0.5, 1.45, z]); }
      for (const z of [0.15, -0.15, -0.45, -0.75]) bar(P, SIL, 0.011, [-0.5, 1.45, z], [0.5, 1.45, z]);
      for (const s of [-1, 1]) for (const z of [1.2, -1.2]) { const g = new THREE.TorusGeometry(0.235, 0.02, 6, 28); g.rotateY(Math.PI / 2); g.translate(s * 0.822, 0.285, z); P.push(colored(g, '#efe9da')); }
    }
//= kind van
    // a passenger van: a short nose, long windows, a red band
    const L = 2.5, w = 0.93, V = [flank(-L, 0.4, 1.12, w * 0.965, 0.7), flank(-L + 0.1, 0.34, 1.15, w, 0.7), flank(1.9, 0.34, 1.15, w, 0.7), flank(2.24, 0.34, 1.1, w * 0.98, 0.9), flank(2.43, 0.36, 1.0, w * 0.93, 1), flank(L, 0.42, 0.86, w * 0.85, 1)];
    skin(P, color, V); bx(P, '#22252a', 2 * w - 0.24, 0.3, 4.6, 0, 0.55, 0);
    cabin(P, color, { A: 2.14, D: -L + 0.07, R0: 1.42, R1: -L + 0.2, roof: 2.13, posts: [0.98, -0.3, -1.45], post: color, cw: 0.16 }, w - 0.045, w * 0.86, 1.13, 1.12);
    patch(P, '#c8202a', V, 2.5, 2.95, -L + 0.01, 2.43, 0.006); patch(P, '#ffffff', V, 2.36, 2.44, -L + 0.01, 2.43, 0.006);
    front(P, K, L, [[0, 0.79], [w * 0.5, 0.79], [w * 0.46, 0.66], [0, 0.66]]); for (let i = 0; i < 3; i++) bx(P, SIL, w * 0.9, 0.014, 0.014, 0, 0.69 + i * 0.036, L + 0.01);
    front(P, K, L, [[w * 0.53, 0.64], [w * 0.83, 0.64], [w * 0.79, 0.81], [w * 0.52, 0.81]]); front(P, LAMP, L + 0.007, [[w * 0.55, 0.66], [w * 0.81, 0.66], [w * 0.78, 0.795], [w * 0.54, 0.795]]); patch(P, LAMP, V, 2.0, 2.8, L - 0.16, L - 0.002, 0.007); patch(P, AMBER, V, 1.7, 2.0, L - 0.16, L - 0.002, 0.008);
    bx(P, '#2a2c30', 1.7, 0.2, 0.14, 0, 0.47, L - 0.02); bx(P, '#2a2c30', 1.84, 0.2, 0.14, 0, 0.47, -L - 0.01); bx(P, PLATE, 0.44, 0.12, 0.012, 0, 0.5, L + 0.056); bx(P, PLATE, 0.44, 0.12, 0.012, 0, 0.72, -L - 0.012); bx(P, K, 0.012, 0.66, 0.012, 0, 0.9, -L - 0.004); bx(P, K, 0.16, 0.035, 0.03, 0.14, 0.98, -L - 0.01);
    for (const s of [-1, 1]) {
      bx(P, '#7c0d12', 0.13, 0.44, 0.04, s * w * 0.87, 0.96, -L - 0.005); bx(P, RED, 0.1, 0.18, 0.02, s * w * 0.87, 1.06, -L - 0.024); bx(P, AMBER, 0.1, 0.08, 0.02, s * w * 0.87, 0.91, -L - 0.024); bx(P, '#fff1ea', 0.1, 0.08, 0.02, s * w * 0.87, 0.81, -L - 0.024);
      bx(P, K, 0.1, 0.03, 0.05, s * (w + 0.02), 1.2, 1.9); lump(P, K, 0.16, 0.27, 0.1, s * (w + 0.11), 1.32, 1.92); bx(P, '#8fa0ae', 0.12, 0.2, 0.01, s * (w + 0.11), 1.32, 1.865);
      for (const z of [1.86, 0.96, -0.28]) bx(P, K, 0.014, 0.62, 0.012, s * (w - 0.004), 0.74, z); bx(P, K, 0.02, 0.03, 1.5, s * (w - 0.006), 1.0, -1.05); for (const z of [1.1, -0.14]) bx(P, K, 0.03, 0.035, 0.18, s * (w + 0.002), 0.93, z); bx(P, K, 0.06, 0.08, 2.3, s * (w - 0.04), 0.35, 0);
      for (const z of [1.6, -1.6]) { cyl(P, K, 0.4, 0.05, s * (w - 0.025), 0.4, z, 'x', 28); arch(P, color, s * (w - 0.014), 0.4, z, 0.39, 0.06, 0.036); add(steel(0.36, 0.24, '#c9ced6'), s * (w - 0.1), 0.36, z); }
      bar(P, K, 0.012, [s * 0.08, 1.16, 2.18], [s * 0.08 + 0.42, 1.2, 2.13]);
    }
    for (const z of [-1.9, -1.2, -0.5, 0.2, 0.9]) bx(P, '#dfe2e5', 1.3, 0.016, 0.06, 0, 2.15, z); bx(P, '#e9ebee', 0.7, 0.07, 0.6, 0, 2.17, -0.85); // ribs on the roof, the air conditioner
//= kind tuner
    // a red hatchback, lowered: black bonnet, splitter, skirts, a big wing, gold wheels
    const k = '#15161a', gold = '#d9a93a', o = { L: 2.06, w: 0.86, nose: 0.72, hood: 0.86, belt: 0.88, boot: 0.92, roof: 1.33, A: 1.0, R0: 0.2, R1: -0.95, D: -1.74, ax: 1.28, r: 0.32, cw: 0.22, taper2: [0.88, 0.95, 0.99], rim: [gold, 0.76, 5, 0.06, '#1a1512'] }, { L, w } = o;
    car(P, add, color, o); const B = o.B, xe = w * 0.88;
    { const hm = (o.hood + o.nose) / 2 + 0.03; quad(P, k, [-0.5, o.hood + 0.012, 1.1], [0.5, o.hood + 0.012, 1.1], [0.5, hm + 0.02, o.ax], [-0.5, hm + 0.02, o.ax], 0, 1, 0); quad(P, k, [-0.5, hm + 0.02, o.ax], [0.5, hm + 0.02, o.ax], [0.45, o.nose + 0.022, L - 0.42], [-0.45, o.nose + 0.022, L - 0.42], 0, 1, 0); bx(P, '#2a2c32', 0.42, 0.05, 0.3, 0, hm + 0.03, 1.3, 0.13); bx(P, '#050506', 0.34, 0.034, 0.02, 0, hm + 0.036, 1.45, 0.13); }
    patch(P, k, B, 2.6, 3.95, L - 0.4, L - 0.002, 0.004); patch(P, '#fff3cf', B, 2.85, 3.5, L - 0.34, L - 0.002, 0.009);
    front(P, k, L, [[w * 0.46, 0.43], [xe - 0.02, 0.43], [xe - 0.05, 0.525], [w * 0.4, 0.525]]); front(P, '#fff3cf', L + 0.007, [[w * 0.52, 0.445], [xe - 0.035, 0.45], [xe - 0.05, 0.5], [w * 0.46, 0.495]]);
    front(P, k, L, [[0, 0.5], [w * 0.38, 0.5], [w * 0.5, 0.27], [0, 0.27]]); for (const y of [0.33, 0.39, 0.45]) bx(P, '#33363c', w * 0.84, 0.012, 0.012, 0, y, L + 0.01); front(P, k, L, [[w * 0.6, 0.38], [w * 0.82, 0.38], [w * 0.78, 0.27], [w * 0.64, 0.27]]); for (const s of [-1, 1]) cyl(P, '#ffd86b', 0.04, 0.02, s * w * 0.72, 0.325, L + 0.012, 'z', 14);
    bx(P, k, w * 1.8, 0.025, 0.24, 0, 0.215, L - 0.03); bx(P, color, w * 1.8, 0.012, 0.012, 0, 0.215, L + 0.092); bx(P, '#f4f4f0', 0.42, 0.11, 0.012, 0, 0.42, L + 0.02);
    patch(P, '#5a0c10', B, 2.5, 3.9, -L + 0.002, -L + 0.22, 0.004); front(P, '#15161a', -L, [[w * 0.42, 0.62], [xe - 0.01, 0.62], [xe - 0.04, 0.8], [w * 0.38, 0.8]], -1);
    front(P, k, -L, [[0, 0.42], [w * 0.7, 0.42], [w * 0.78, 0.33], [0, 0.33]], -1); bx(P, k, w * 1.5, 0.12, 0.12, 0, 0.27, -L + 0.03); for (let i = -2; i < 3; i++) bx(P, '#33363c', 0.016, 0.13, 0.1, i * 0.15, 0.27, -L - 0.03); bx(P, '#f4f4f0', 0.42, 0.11, 0.012, 0, 0.55, -L - 0.01);
    for (const s of [-1, 1]) {
      for (const x of [0.46, 0.66]) { cyl(P, '#e11d1d', 0.068, 0.03, s * x, 0.71, -L - 0.006, 'z', 20); cyl(P, '#ff8a7a', 0.028, 0.036, s * x, 0.71, -L - 0.006, 'z', 14); }
      cyl(P, '#d8dce2', 0.06, 0.2, s * 0.5, 0.27, -L - 0.02, 'z', 18); cyl(P, '#0c0c0e', 0.047, 0.21, s * 0.5, 0.27, -L - 0.022, 'z', 16);
      bx(P, k, 0.1, 0.045, 1.86, s * (w - 0.015), 0.17, 0); bx(P, k, 0.02, 0.1, 0.14, s * (w + 0.02), 0.21, -0.9);
      bx(P, k, 0.03, 0.3, 0.1, s * 0.5, 1.04, -1.86, -0.25); quad(P, color, [s * 0.86, 1.1, -1.66], [s * 0.86, 1.28, -1.72], [s * 0.86, 1.3, -2.1], [s * 0.86, 1.12, -2.1], s, 0, 0, 0.025);
      for (const z of [1.28, -1.28]) { cyl(P, '#9aa0a8', 0.15, 0.02, s * 0.76, 0.32, z, 'x', 18); }
    }
    bx(P, k, 1.7, 0.028, 0.3, 0, 1.2, -1.9, 0.1); bx(P, k, 1.7, 0.04, 0.02, 0, 1.23, -2.05); bx(P, k, 1.1, 0.025, 0.2, 0, 1.335, -1.02, 0.12);
//= kind jeep
    // a boxy four by four with a canvas roof
    const dk = '#2c3122', g2 = '#3c4430', w = 0.93, L = 2.06;
    const B = [flank(-L, 0.66, 1.16, w * 0.98, 0.5), flank(0.66, 0.66, 1.18, w, 0.5), flank(0.68, 0.66, 1.34, w * 0.97, 0.5), flank(1.9, 0.68, 1.3, w * 0.93, 0.5), flank(L, 0.7, 1.24, w * 0.9, 0.5)];
    skin(P, color, B); bx(P, dk, 1.5, 0.22, 4.0, 0, 0.62, 0); bx(P, g2, 1.1, 0.016, 1.0, 0, 1.345, 1.35);
    cabin(P, g2, { A: 0.72, D: -L + 0.04, R0: 0.46, R1: -L + 0.12, roof: 2.0, posts: [-0.5, -1.2], post: g2, cw: 0.25 }, w - 0.04, w * 0.88, 1.3, 1.14);
    for (const z of [-1.9, -1.2, -0.5, 0.2]) bx(P, dk, 1.56, 0.035, 0.05, 0, 2.02, z);
    bx(P, dk, 1.2, 0.36, 0.03, 0, 1.0, L + 0.006); for (let i = 0; i < 7; i++) bx(P, color, 0.06, 0.34, 0.03, -0.48 + i * 0.16, 1.0, L + 0.018);
    for (const m of [-1, 1]) {
      cyl(P, dk, 0.125, 0.04, m * 0.72, 1.04, L + 0.01, 'z', 20); cyl(P, '#fff6cf', 0.105, 0.05, m * 0.72, 1.04, L + 0.014, 'z', 20); bx(P, AMBER, 0.12, 0.05, 0.03, m * 0.72, 0.86, L + 0.01); bx(P, '#8a1414', 0.12, 0.16, 0.05, m * 0.82, 1.0, -L - 0.01); bx(P, AMBER, 0.12, 0.05, 0.05, m * 0.82, 0.88, -L - 0.01);
      bx(P, dk, 0.06, 0.03, 0.05, m * 0.95, 1.36, 0.6); lump(P, dk, 0.15, 0.2, 0.08, m * 1.02, 1.44, 0.6); bx(P, K, 0.014, 0.44, 0.012, m * (w - 0.002), 0.92, -0.42); bx(P, K, 0.014, 0.44, 0.012, m * (w - 0.002), 0.92, 0.56); bx(P, K, 0.03, 0.03, 0.14, m * (w + 0.004), 1.05, -0.3); bx(P, dk, 0.16, 0.05, 1.3, m * 0.94, 0.56, 0.02);
      for (const z of [1.38, -1.34]) { cyl(P, K, 0.5, 0.06, m * (w - 0.03), 0.5, z, 'x', 28); arch(P, dk, m * (w + 0.02), 0.5, z, 0.49, 0.16, 0.05, 7, 0.05, Math.PI - 0.05); add(steel(0.44, 0.28, color, '#22251b'), m * 0.84, 0.44, z); }
      bx(P, '#8b1a1a', 0.09, 0.07, 0.05, m * 0.55, 0.62, L + 0.2);
    }
    bx(P, dk, 1.84, 0.18, 0.12, 0, 0.62, 2.13); bx(P, dk, 1.84, 0.18, 0.1, 0, 0.62, -2.1); cyl(P, '#17181a', 0.42, 0.2, 0.3, 1.25, -2.18, 'z', 24); cyl(P, color, 0.24, 0.22, 0.3, 1.25, -2.18, 'z', 20); cyl(P, dk, 0.09, 0.24, 0.3, 1.25, -2.18, 'z', 14);
    bx(P, '#1c1e18', 0.02, 1.3, 0.02, -0.8, 2.3, -1.9); bx(P, dk, 0.24, 0.34, 0.12, -0.6, 1.0, -2.13);
//= kind bicycle
    // a city bicycle: a real frame, mudguards, a wire basket
    const k = '#1b1c20';
    for (const [a, b, r] of [[[0, 0.33, -0.1], [0, 0.82, -0.27], 0.016], [[0, 0.33, -0.1], [0, 0.72, 0.36], 0.018], [[0, 0.62, -0.2], [0, 0.82, 0.33], 0.016], [[0, 0.64, 0.385], [0, 0.98, 0.3], 0.018]]) bar(P, color, r, a, b);
    for (const m of [-1, 1]) { bar(P, color, 0.011, [m * 0.05, 0.33, -0.12], [m * 0.055, 0.34, -0.52]); bar(P, color, 0.009, [m * 0.02, 0.76, -0.25], [m * 0.055, 0.34, -0.52]); bar(F, color, 0.012, [m * 0.05, 0.68, 0.38], [m * 0.05, 0.34, 0.55]); bar(P, SIL, 0.01, [0, 0.99, 0.3], [m * 0.22, 1.02, 0.26]); bar(P, k, 0.016, [m * 0.22, 1.02, 0.26], [m * 0.28, 1.0, 0.14]); bar(P, SIL, 0.012, [m * 0.07, 0.33, -0.1], [m * 0.075, 0.33 + m * 0.16, -0.06]); bx(P, k, 0.09, 0.025, 0.07, m * 0.12, 0.33 + m * 0.16, -0.06); bar(P, SIL, 0.007, [m * 0.09, 0.72, -0.72], [m * 0.055, 0.36, -0.53]); }
    cyl(P, SIL, 0.085, 0.012, 0.06, 0.33, -0.1, 'x', 20); bx(P, k, 0.012, 0.014, 0.42, 0.06, 0.41, -0.31); bx(P, k, 0.012, 0.014, 0.42, 0.06, 0.26, -0.31); guard(P, color, 0.345, 0.02, 0.035, 0.34, -0.52, 1.2, 2.0); guard(F, color, 0.345, 0.02, 0.035, 0.34, 0.55, 0.9, 1.5);
    skin(P, k, [[-0.42, [[0.07, 0.845], [0.085, 0.865], [0.07, 0.885]]], [-0.3, [[0.06, 0.845], [0.075, 0.865], [0.05, 0.89]]], [-0.16, [[0.02, 0.85], [0.03, 0.865], [0.02, 0.88]]]], 'z', 3, 1, 3); bx(P, k, 0.14, 0.015, 0.34, 0, 0.74, -0.56);
    for (const y of [0.76, 0.84, 0.92]) { for (const s of [-1, 1]) bx(P, '#9aa0a8', 0.008, 0.008, 0.25, s * 0.16, y, 0.56); for (const z of [0.44, 0.68]) bx(P, '#9aa0a8', 0.32, 0.008, 0.008, 0, y, z); } for (const x of [-0.16, -0.08, 0, 0.08, 0.16]) for (const z of [0.44, 0.68]) bx(P, '#9aa0a8', 0.006, 0.17, 0.006, x, 0.84, z); bx(P, '#7d838b', 0.32, 0.008, 0.24, 0, 0.755, 0.56);
    bx(P, '#d81c1c', 0.05, 0.05, 0.02, 0, 0.6, -0.86); for (const z of [0.55, -0.52]) add(wire(0.34, SIL), 0, 0.34, z);
//= last
    // a pickup of four doors: dark red along the sides, a cover on the back, the bar for the lights
    const red = '#6d1220', blk = '#17181b';
    truck(P, add, color, { L: 2.46, w: 0.9, nose: 1.0, hood: 1.1, belt: 1.11, roof: 1.74, A: 1.5, R0: 0.94, cab: -0.3, ax: 1.55, r: 0.38, posts: [0.3], trim: '#8d949d', mirror: blk });
    bx(P, red, 1.806, 0.25, 2.1, 0, 0.62, 0); bx(P, red, 1.806, 0.25, 0.46, 0, 0.62, -2.22); bx(P, '#e0b84a', 1.81, 0.02, 2.1, 0, 0.755, 0); bx(P, '#e0b84a', 1.81, 0.02, 0.46, 0, 0.755, -2.22);
    const C = [[-2.455, [[0.87, 1.08], [0.84, 1.6], [0.72, 1.71]]], [-0.36, [[0.87, 1.08], [0.84, 1.62], [0.72, 1.735]]]]; skin(P, color, C); patch(P, '#10161e', C, 1.38, 1.9, -2.2, -1.46, 0.006); patch(P, '#10161e', C, 1.38, 1.9, -1.36, -0.55, 0.006); bx(P, '#10161e', 1.3, 0.28, 0.016, 0, 1.43, -2.458);
    bx(P, blk, 1.36, 0.05, 0.3, 0, 1.77, 0.55); for (const s of [-1, 1]) { bx(P, blk, 0.06, 0.5, 0.06, s * 0.42, 0.78, 2.56); bar(P, blk, 0.03, [s * 0.42, 1.0, 2.56], [s * 0.74, 0.9, 2.52]); } for (const y of [0.7, 1.0]) bar(P, blk, 0.03, [-0.42, y, 2.56], [0.42, y, 2.56]);
    bar(P, blk, 0.008, [0.7, 1.7, -0.4], [0.72, 2.55, -0.5]); bx(P, red, 1.1, 0.014, 0.3, 0, 1.092, 1.75, 0.1);
