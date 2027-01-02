-- Made from the web game's src/entities/models.js by roblox/tools/build.mjs. Change that file, not this one.
--!nocheck
--!nolint
return function(R, M, W)
local E = M["entities/models"]
local len, ix, T, S, add, iter, nan = R.len, R.ix, R.T, R.S, R.add, R.iter, 0 / 0
local function round(x) return math.floor(x + 0.5) end
local function trunc(x) return x < 0 and math.ceil(x) or math.floor(x) end
local function hypot(a, b) return math.sqrt(a * a + b * b) end
local random = R.random
  local THREE = M["lib/three"]
  local mergeGeometries = M["lib/three"].mergeGeometries
  local litMat = M["lib/builder"].litMat
  local FONT = M["lib/textures"].FONT
  local rng = M["core/util"].rng
  local loft = M["lib/shapes"].loft
  local hull = M["lib/shapes"].hull
  local guard = M["lib/shapes"].guard
  local skin = M["lib/shapes"].skin
  local patch = M["lib/shapes"].patch
  local quad = M["lib/shapes"].quad
  local dent = M["lib/shapes"].dent
  local burn = M["lib/shapes"].burn
  local shapes, painted, tank, saddle, glowTex
  local vmatC = nil
  local function vmatF(_)
    local _t2 = vmatC
    if not T(_t2) then
      local _t1 = litMat(nil, { vertexColors = true }, { roughness = 0.38, metalness = 0.25 })
      vmatC = _t1
      _t2 = _t1
    end
    return _t2
  end
  E.vmatF = vmatF
  local PAINT = "#fffffe"
  E.PAINT = PAINT
  local function colored(self, g, color)
    if not T(g.index) then
      g:setIndex(R.A_from({ length = g.attributes.position.count }, function(_, _, i) return i end))
    end
    g:deleteAttribute("uv")
    local c = THREE.Color.new(color)
    local n = g.attributes.position.count
    local col = table.create(n * 3, 0)
    do
      for i = 0, math.ceil(n) - 1 do
        local k = 0.9 + 0.1 * (g.attributes.normal:getY(i) * 0.5 + 0.5)
        col[i * 3 + 1] = c.r * k
        col[i * 3 + 2] = c.g * k
        col[i * 3 + 3] = R.num(c.b) * k
      end
    end
    g:setAttribute("color", THREE.BufferAttribute.new(col, 3))
    g.paint = color == PAINT
    return g
  end
  E.colored = colored
  local function bx(self, list, color, sx, sy, sz, x, y, z, rx)
    if rx == nil then
      rx = 0
    end
    local g = THREE.BoxGeometry.new(sx, sy, sz)
    if (rx and rx ~= 0) then
      g:rotateX(rx)
    end
    g:translate(x, y, z)
    table.insert(list, (colored(nil, g, color)))
  end
  E.bx = bx
  local function cyl(self, list, color, r, h, x, y, z, axis, seg)
    if axis == nil then
      axis = "x"
    end
    if seg == nil then
      seg = 10
    end
    local g = THREE.CylinderGeometry.new(r, r, h, seg)
    if axis == "x" then
      g:rotateZ(math.pi / 2)
    end
    if axis == "z" then
      g:rotateX(math.pi / 2)
    end
    g:translate(x, y, z)
    table.insert(list, (colored(nil, g, color)))
  end
  E.cyl = cyl
  local function prof(self, list, color, pts, w, x, bevel)
    if x == nil then
      x = 0
    end
    if bevel == nil then
      bevel = 0
    end
    local s = THREE.Shape.new(R.map(pts, function(_, _p3)
      local z, y = _p3[1], _p3[2]
      return THREE.Vector2.new(z, y)
    end))
    local g = THREE.ExtrudeGeometry.new(s, { depth = w - bevel * 2, bevelEnabled = bevel > 0, bevelThickness = bevel, bevelSize = bevel * 0.6, bevelOffset = -bevel * 0.6, bevelSegments = 2 })
    g:translate(0, 0, -(w - bevel * 2) / 2)
    g:rotateY(-math.pi / 2)
    g:translate(x, 0, 0)
    table.insert(list, (colored(nil, g, color)))
  end
  local function bar(self, list, color, r, a, b, r1, seg)
    if r1 == nil then
      r1 = r
    end
    if seg == nil then
      seg = 8
    end
    local d = THREE.Vector3.new(b[1] - a[1], b[2] - a[2], b[3] - a[3])
    local l = d:length()
    local g = THREE.CylinderGeometry.new(r1, r, l, seg)
    g:applyQuaternion(THREE.Quaternion.new():setFromUnitVectors(THREE.Vector3.new(0, 1, 0), d:divideScalar(l)))
    g:translate(add(a[1], b[1]) / 2, add(a[2], b[2]) / 2, add(a[3], b[3]) / 2)
    table.insert(list, (colored(nil, g, color)))
  end
  local function cast(self, r, w, color)
    local P = {}
    cyl(nil, P, "#17181a", r, w * 0.8, 0, 0, 0, "x", 26)
    cyl(nil, P, "#1f2023", r - 0.014, w, 0, 0, 0, "x", 26)
    cyl(nil, P, color, r * 0.66, w + 0.006, 0, 0, 0, "x", 24)
    cyl(nil, P, "#26282d", r * 0.55, w + 0.01, 0, 0, 0, "x", 24)
    cyl(nil, P, color, r * 0.2, w + 0.026, 0, 0, 0, "x", 14)
    do
      for i = 0, 4 do
        local g = THREE.BoxGeometry.new(w + 0.018, r * 0.44, 0.026)
        g:translate(0, r * 0.38, 0)
        g:rotateX(i / 5 * math.pi * 2)
        table.insert(P, (colored(nil, g, color)))
      end
    end
    return mergeGeometries(nil, P)
  end
  local function wire(self, r, color)
    local P = {}
    local function ring_(_, rad, tube, c, seg)
      local g = THREE.TorusGeometry.new(rad, tube, seg, 30)
      g:rotateY(math.pi / 2)
      table.insert(P, (colored(nil, g, c)))
    end
    ring_(nil, r - 0.021, 0.021, "#141416", 7)
    ring_(nil, r - 0.047, 0.011, color, 5)
    cyl(nil, P, color, 0.034, 0.1, 0, 0, 0, "x", 10)
    do
      for i = 0, 13 do
        local a = i / 14 * math.pi * 2
        local s = if i % 2 ~= 0 then 1 else -1
        bar(nil, P, "#d9dde3", 0.0028, { s * 0.03, math.cos(a) * 0.03, math.sin(a) * 0.03 }, { 0, math.cos(a + s * 0.25) * (r - 0.05), math.sin(a + s * 0.25) * (r - 0.05) }, 0.0028, 4)
      end
    end
    return mergeGeometries(nil, P)
  end
  local K = "#15161a"
  local SIL = "#cfd4db"
  local GLASS = "#10161e"
  local LAMP = "#f3f7ff"
  local RED = "#c0181c"
  local AMBER = "#ff9a2a"
  local PLATE = "#f4f4f0"
  local function egg(self, list, color, sx, sy, sz, x, y, z, rx, seg)
    if rx == nil then
      rx = 0
    end
    if seg == nil then
      seg = 16
    end
    local g = THREE.SphereGeometry.new(1, seg, 12)
    g:scale(sx, sy, sz)
    if (rx and rx ~= 0) then
      g:rotateX(rx)
    end
    g:translate(x, y, z)
    table.insert(list, (colored(nil, g, color)))
  end
  local function line(self, list, color, r, pts)
    do
      for i = 1, #pts - 1 do
        bar(nil, list, color, r, pts[i], pts[i + 1], r, 7)
      end
    end
  end
  local function alloy(self, r, w, color, k, n, wide, dark)
    if k == nil then
      k = 0.68
    end
    if n == nil then
      n = 5
    end
    if wide == nil then
      wide = 0.05
    end
    if dark == nil then
      dark = "#0b0c0e"
    end
    local P = {}
    cyl(nil, P, "#17181a", r, w * 0.86, 0, 0, 0, "x", 28)
    cyl(nil, P, "#1f2023", r - 0.014, w, 0, 0, 0, "x", 28)
    cyl(nil, P, color, r * k, w + 0.008, 0, 0, 0, "x", 26)
    cyl(nil, P, dark, r * k - 0.018, w + 0.012, 0, 0, 0, "x", 26)
    cyl(nil, P, color, r * 0.17, w + 0.026, 0, 0, 0, "x", 12)
    do
      for i = 0, math.ceil(n) - 1 do
        local g = THREE.BoxGeometry.new(w + 0.02, r * k * 0.9, wide)
        g:translate(0, r * k * 0.5, 0)
        g:rotateX(i / n * math.pi * 2)
        table.insert(P, (colored(nil, g, color)))
      end
    end
    return mergeGeometries(nil, P)
  end
  local function steel(self, r, w, color, cap)
    if cap == nil then
      cap = SIL
    end
    local P = {}
    cyl(nil, P, "#17181a", r, w * 0.86, 0, 0, 0, "x", 26)
    cyl(nil, P, "#1f2023", r - 0.014, w, 0, 0, 0, "x", 26)
    cyl(nil, P, color, r * 0.68, w + 0.008, 0, 0, 0, "x", 24)
    cyl(nil, P, "#2a2c30", r * 0.5, w + 0.012, 0, 0, 0, "x", 24)
    cyl(nil, P, cap, r * 0.4, w + 0.024, 0, 0, 0, "x", 20)
    cyl(nil, P, color, r * 0.15, w + 0.034, 0, 0, 0, "x", 12)
    return mergeGeometries(nil, P)
  end
  local function lump(self, list, color, sx, sy, sz, x, y, z, rx)
    if rx == nil then
      rx = 0
    end
    bx(nil, list, color, sx, sy * 0.62, sz, x, y, z, rx)
    bx(nil, list, color, sx * 0.8, sy, sz * 0.97, x, y, z, rx)
  end
  local function arch(self, P, c, x, y, z, r, wide, thick, n, a0, a1)
    if n == nil then
      n = 7
    end
    if a0 == nil then
      a0 = -0.1
    end
    if a1 == nil then
      a1 = math.pi + 0.1
    end
    local da = (a1 - a0) / n
    local l = 2 * (r + thick) * math.tan(da / 2) + 0.004
    do
      for i = 0, math.ceil(n) - 1 do
        local a = a0 + (i + 0.5) * da
        bx(nil, P, c, wide, thick, l, x, y + math.sin(a) * (r + thick / 2), z + math.cos(a) * (r + thick / 2), math.pi / 2 - a)
      end
    end
  end
  local function flank(_, z, lo, hi, x, e)
    if e == nil then
      e = 1
    end
    return z, { { x - 0.05 * e, lo }, { x - 0.016 * e, lo + 0.13 }, { x, hi - 0.2 }, { x - 0.036 * e, hi - 0.055 * e }, { x - 0.13 * e, hi } }
  end
  local function cabin(self, P, c, o, gb, gt, yA, yD)
    local A = o.A
    local D = o.D
    local R0 = o.R0
    local R1 = o.R1
    local roof = o.roof
    local b0 = math.min(yA, yD) - 0.03
    local rt = roof - 0.045
    local hi = roof - 0.012
    local sl = (gb - gt) / (rt - b0)
    local function X(_, y) return gb - (y - b0) * sl end
    quad(nil, P, GLASS, { -gb + 0.09, yA - 0.02, A + 0.06 }, { gb - 0.09, yA - 0.02, A + 0.06 }, { gt - 0.07, hi, R0 + 0.05 }, { -gt + 0.07, hi, R0 + 0.05 }, 0, 1, 1)
    quad(nil, P, K, { -gb + 0.1, add(yA, 0.012), A + 0.045 }, { gb - 0.1, add(yA, 0.012), A + 0.045 }, { gb - 0.1, yA - 0.01, A + 0.1 }, { -gb + 0.1, yA - 0.01, A + 0.1 }, 0, 1, 1)
    quad(nil, P, c, { -gb + 0.09, yD - 0.02, D - 0.02 }, { gb - 0.09, yD - 0.02, D - 0.02 }, { gt - 0.07, hi, R1 - 0.05 }, { -gt + 0.07, hi, R1 - 0.05 }, 0, 1, -1)
    do
      local function f(_, t, k) return gb - 0.09 - (gb - gt - 0.02) * t - k, yD - 0.02 + (hi - yD + 0.02) * t, D - 0.02 + (R1 - 0.05 - D + 0.02) * t end
      local l = hypot(hi - yD, R1 - D)
      local ny = (R1 - D) / l * 0.012
      local nz = (hi - yD) / l * 0.012
      local function up(_, _p4)
        local x, y, z = _p4[1], _p4[2], _p4[3]
        return x, y + ny, z - nz
      end
      local function m(_, _p5)
        local x, y, z = _p5[1], _p5[2], _p5[3]
        return -x, y, z
      end
      local p = { up(nil, { f(nil, 0.09, 0.05) }) }
      local q = { up(nil, { f(nil, 0.93, 0.045) }) }
      quad(nil, P, GLASS, { m(nil, p) }, p, q, { m(nil, q) }, 0, 1, -1)
    end
    skin(nil, P, c, { { R1 - 0.05, { { gt - 0.062, hi - 0.006 }, { gt - 0.07, hi } } }, { add(R1, 0.16), { { gt, rt + 0.004 }, { gt - 0.085, roof + 0.01 } } }, { R0 - 0.2, { { gt, rt + 0.004 }, { gt - 0.085, roof + 0.012 } } }, { R0 + 0.05, { { gt - 0.062, hi - 0.006 }, { gt - 0.07, hi } } } }, "z", 0)
    for _, s in { -1, 1 } do
      local function S_(_, z, y, k)
        if k == nil then
          k = 0
        end
        return s * (X(nil, y) + k), y, z
      end
      local function zf(_, y) return A - 0.07 + (R0 - 0.05 - A + 0.07) * (y - b0) / (rt - b0) end
      local function zr(_, y) return D + 0.14 + (add(R1, 0.06) - D - 0.14) * (y - b0) / (rt - b0) end
      local function side(_, col, y0, y1, a0, a1, d0, d1, k) return quad(nil, P, col, { S_(nil, a0, y0, k) }, { S_(nil, a1, y1, k) }, { S_(nil, d1, y1, k) }, { S_(nil, d0, y0, k) }, s, 0.2, 0) end
      side(nil, GLASS, b0, rt, zf(nil, b0), zf(nil, rt), zr(nil, b0), zr(nil, rt), 0)
      quad(nil, P, c, { s * (gb - 0.09), yA - 0.02, A + 0.06 }, { S_(nil, zf(nil, b0), b0) }, { S_(nil, zf(nil, rt), rt) }, { s * (gt - 0.07), hi, R0 + 0.05 }, s, 0.5, 1)
      quad(nil, P, c, { s * (gb - 0.09), yD - 0.02, D - 0.02 }, { S_(nil, zr(nil, b0), b0) }, { S_(nil, zr(nil, rt), rt) }, { s * (gt - 0.07), hi, R1 - 0.05 }, s, 0.5, -1)
      local cw = if (o.cw or 0) ~= 0 then o.cw else 0.2
      side(nil, c, b0, rt, zr(nil, b0) + cw * 1.5, zr(nil, rt) + cw * 0.5, zr(nil, b0) - 0.01, zr(nil, rt) - 0.01, 0.007)
      for _, m in iter(if T(o.posts) then o.posts else { add(R0, R1) / 2 }) do
        side(nil, if T(o.post) then o.post else K, b0, rt, m + 0.045, m + 0.03, m - 0.045, m - 0.04, 0.006)
      end
      side(nil, c, rt - 0.028, rt, zf(nil, rt - 0.028), zf(nil, rt), zr(nil, rt - 0.028), zr(nil, rt), 0.008)
    end
  end
  local function front(self, P, c, z, pts, dir, both)
    if dir == nil then
      dir = 1
    end
    if both == nil then
      both = true
    end
    for _, s in if both then { -1, 1 } else { 1 } do
      quad(nil, R.unpack(R.join_(false, P, false, c, true, R.map(pts, function(_, _p6)
        local x = _p6[1]
        local y = _p6[2]
        local q = _p6[3]
        if q == nil then
          q = 0
        end
        return { s * x, y, (z or nan) + dir * 0.006 - dir * q }
      end), false, 0, false, 0, false, dir, false, 0.02)))
    end
  end
  local function car(self, P, add_, c, o)
    local L = o.L
    local w = o.w
    local nose = o.nose
    local hood = o.hood
    local belt = o.belt
    local boot = o.boot
    local A = o.A
    local R0 = o.R0
    local R1 = o.R1
    local D = o.D
    local ax = o.ax
    local r = o.r
    local q = if (o.lift or 0) ~= 0 then o.lift else 0
    local old = (o.e or nan) > 7
    local up = if T(o.up) then o.up else c
    local mid = add(R0, R1) / 2
    local e = if old then 0.6 else 1
    local _t7 = if old then { 0.96, 0.98, 0.995 } else o.taper2 or { 0.85, 0.94, 0.985 }
    local ta, tb, tc = _t7[1], _t7[2], _t7[3]
    local B = { { flank(nil, -L, (if old then 0.34 else 0.36) + q, boot - (if old then 0.03 else 0.07), w * ta, e) }, { flank(nil, -L + 0.12, 0.25 + q, boot - 0.008, w * tb, e) }, { flank(nil, -L + 0.44, 0.2 + q, boot, w * tc, e) }, { flank(nil, D, 0.19 + q, boot + 0.004, w, e) }, { flank(nil, A, 0.19 + q, hood, w, e) }, { flank(nil, ax, 0.19 + q, add(hood, nose) / 2 + 0.03, w, e) }, { flank(nil, (L or nan) - 0.42, 0.2 + q, (nose or nan) + (if old then 0 else 0.01), w * tc, e) }, { flank(nil, (L or nan) - 0.12, 0.24 + q, (nose or nan) - (if old then 0.01 else 0.05), w * tb, e) }, ({ flank(nil, L, 0.3 + q, (nose or nan) - (if old then 0.04 else 0.17), w * ta, e) }) }
    o.B = B
    o.paint = c
    if T(o.low) then
      skin(nil, P, o.low, B, "z", 3, 1, 2)
      skin(nil, P, c, B, "z", 3, 3, 5)
    else
      skin(nil, P, c, B)
    end
    bx(nil, P, "#22252a", 2 * w - 0.24, 0.3, 2 * (L or nan) - 0.4, 0, 0.36 + q, 0)
    cabin(nil, P, up, o, w - 0.085, w * 0.715, hood, boot)
    do
      local z0 = A + 0.12
      local z1 = (L or nan) - 0.44
      local h0 = add(hood, (add(hood, nose) / 2 + 0.03 - hood) * (z0 - A) / (ax - A))
      local h1 = (nose or nan) + (if old then 0 else 0.01)
      local hm = add(hood, nose) / 2 + 0.03
      local x0 = w * 0.62
      local x1 = w * 0.54
      if z1 > (ax or nan) then
        quad(nil, P, c, { -x0, add(h0, 0.012), z0 }, { x0, add(h0, 0.012), z0 }, { x0 * 0.97, hm + 0.014, ax }, { -x0 * 0.97, hm + 0.014, ax }, 0, 1, 0)
        quad(nil, P, c, { -x0 * 0.97, hm + 0.014, ax }, { x0 * 0.97, hm + 0.014, ax }, { x1, h1 + 0.01, z1 }, { -x1, h1 + 0.01, z1 }, 0, 1, 0)
      end
    end
    for _, s in { -1, 1 } do
      bx(nil, P, if T(o.trim) then o.trim else K, 0.014, 0.022, A - D - 0.28, s * (w - 0.083), add(belt, 0.014), (A + D) / 2)
      bx(nil, P, up, 0.1, 0.03, 0.05, s * (w - 0.03), add(hood, 0.03), A - 0.3)
      lump(nil, P, up, 0.19, 0.125, 0.1, s * (w + 0.075), add(hood, 0.085), A - 0.29)
      bx(nil, P, "#8fa0ae", 0.145, 0.085, 0.01, s * (w + 0.075), add(hood, 0.085), A - 0.345)
      for _, z in { A - 0.16, mid - 0.02, D + 0.42 } do
        if z > -ax + r * 0.9 then
          bx(nil, P, K, 0.014, boot - 0.55, 0.011, s * (w - 0.007), boot / 2 + 0.06, z)
        end
      end
      for _, z in { mid + 0.16, D + 0.58 } do
        bx(nil, P, if T(o.trim) then o.trim else K, 0.03, 0.028, 0.16, s * (w + 0.002), belt - 0.2, z)
      end
      bx(nil, P, K, 0.05, 0.075, 2 * ax - 2 * r - 0.14, s * (w - 0.035), 0.2 + q, 0)
      for _, z in { ax, -ax } do
        cyl(nil, P, K, r + 0.035, 0.05, s * (w - 0.024), r + 0.04, z, "x", 28)
        arch(nil, P, if T(o.low) then o.low else c, s * (w - 0.014), r + 0.035, z, r + 0.03, 0.06, 0.034)
        add_(nil, alloy(nil, r, 0.2, R.unpack(if T(o.rim) then o.rim else { "#c3c8cf" })), s * (w - 0.085), r, z)
      end
    end
  end
  local function face(self, P, o, _p8)
    local _t9 = _p8
    if _t9 == nil then
      _t9 = {}
    end
    local grille = _t9.grille
    if grille == nil then
      grille = 0.16
    end
    local chrome = _t9.chrome
    if chrome == nil then
      chrome = K
    end
    local tall = _t9.tall
    if tall == nil then
      tall = false
    end
    local L = o.L
    local w = o.w
    local nose = o.nose
    local boot = o.boot
    local B = o.B
    local xe = w * 0.85
    local f = L
    local b = -L
    local u = if (o.lift or 0) ~= 0 then o.lift else 0
    for _, _t10 in { { 2.9, 3.95, K, 0.004 }, { 3.1, 3.8, LAMP, 0.009 } } do
      local u0, u1, c, k = _t10[1], _t10[2], _t10[3], _t10[4]
      patch(nil, P, c, B, u0, u1, (L or nan) - 0.38, (L or nan) - 0.002, k)
    end
    front(nil, P, K, f, { { w * 0.42, (nose or nan) - 0.3 }, { xe - 0.036, (nose or nan) - 0.3 }, { xe - 0.05, (nose or nan) - 0.205 }, { w * 0.36, (nose or nan) - 0.23 } })
    front(nil, P, LAMP, (f or nan) + 0.006, { { w * 0.47, (nose or nan) - 0.288 }, { xe - 0.045, (nose or nan) - 0.288 }, { xe - 0.052, (nose or nan) - 0.222 }, { w * 0.4, (nose or nan) - 0.242 } })
    for _, s in { -1, 1 } do
      cyl(nil, P, "#7f95aa", 0.03, 0.02, s * w * 0.6, (nose or nan) - 0.258, (L or nan) + 0.008, "z", 14)
    end
    front(nil, P, chrome, f, { { 0, (nose or nan) - 0.215 }, { w * 0.38, (nose or nan) - 0.222 }, { w * 0.31, (nose or nan) - 0.25 - grille }, { 0, (nose or nan) - 0.25 - grille } })
    front(nil, P, K, (f or nan) + 0.007, { { 0, (nose or nan) - 0.235 }, { w * 0.355, (nose or nan) - 0.24 }, { w * 0.295, (nose or nan) - 0.235 - grille }, { 0, (nose or nan) - 0.235 - grille } })
    do
      for i = 1, 3 do
        bx(nil, P, if chrome == K then "#3a3e45" else chrome, w * (0.7 - i * 0.03), 0.012, 0.012, 0, (nose or nan) - 0.235 - grille * i / 4, (L or nan) + 0.018)
      end
    end
    front(nil, P, K, f, { { 0, 0.44 + u }, { w * 0.5, 0.44 + u }, { w * 0.58, 0.325 + u }, { 0, 0.325 + u } })
    front(nil, P, K, f, { { w * 0.64, 0.47 + u }, { w * 0.8, 0.47 + u }, { w * 0.77, 0.345 + u }, { w * 0.66, 0.345 + u } })
    for _, s in { -1, 1 } do
      cyl(nil, P, "#fff3cf", 0.034, 0.02, s * w * 0.72, 0.41 + u, (L or nan) + 0.01, "z", 12)
    end
    bx(nil, P, K, w * 1.5, 0.035, 0.1, 0, 0.29 + u, (L or nan) - 0.03)
    bx(nil, P, PLATE, 0.42, 0.11, 0.012, 0, 0.47 + u, (L or nan) + 0.018)
    local t0 = if T(tall) then 2.35 else 2.75
    patch(nil, P, "#7c0d12", B, t0, 3.95, -L + 0.002, -L + 0.3, 0.004)
    patch(nil, P, RED, B, t0 + 0.12, 3.75, -L + 0.002, -L + 0.27, 0.009)
    local y1 = boot - 0.13
    local y0 = y1 - (if T(tall) then 0.27 else 0.15)
    local x0 = if T(tall) then w * 0.64 else w * 0.42
    front(nil, P, "#7c0d12", b, { { x0, y0 }, { xe - 0.02, y0 }, { xe - 0.045, y1 }, { x0 - 0.03, y1 } }, -1)
    front(nil, P, RED, b - 0.006, { { x0 + 0.03, y0 + 0.018 }, { xe - 0.03, y0 + 0.018 }, { xe - 0.05, y1 - 0.016 }, { x0 + 0.006, y1 - 0.016 } }, -1)
    front(nil, P, "#fff1ea", b - 0.012, { { x0 + 0.04, y0 + 0.035 }, { x0 + 0.13, y0 + 0.035 }, { x0 + 0.13, y0 + 0.07 }, { x0 + 0.032, y0 + 0.07 } }, -1)
    local py = if T(tall) then 0.63 + u else boot - 0.25
    if not T(tall) then
      bx(nil, P, "#2a2c30", 0.54, 0.15, 0.012, 0, py, -L - 0.004)
    end
    bx(nil, P, PLATE, 0.42, 0.11, 0.012, 0, py, -L - 0.012)
    bx(nil, P, chrome, 0.58, 0.022, 0.03, 0, py + 0.085, -L - 0.004)
    bx(nil, P, o.paint, w * 1.5, 0.024, 0.1, 0, boot + 0.008, -L + 0.1, 0.1)
    front(nil, P, K, b, { { 0, 0.43 + u }, { w * 0.62, 0.43 + u }, { w * 0.7, 0.345 + u }, { 0, 0.345 + u } }, -1)
    for _, s in { -1, 1 } do
      bx(nil, P, RED, 0.16, 0.035, 0.014, s * w * 0.68, 0.475 + u, -L - 0.006)
    end
    bx(nil, P, K, w * 1.52, 0.1, 0.1, 0, 0.3 + u, -L + 0.06)
    if T(o.bare) then
      return
    end
    bar(nil, P, SIL, 0.03, { -w * 0.55, 0.26, -L + 0.25 }, { -w * 0.55, 0.26, -L - 0.01 }, 0.03, 12)
    cyl(nil, P, "#0c0c0e", 0.022, 0.02, -w * 0.55, 0.26, -L - 0.012, "z", 10)
  end
  local function truck(self, P, add_, c, o)
    local L = o.L
    local w = o.w
    local nose = o.nose
    local hood = o.hood
    local belt = o.belt
    local roof = o.roof
    local A = o.A
    local R0 = o.R0
    local cab = o.cab
    local ax = o.ax
    local r = o.r
    local bed = R.num(cab) - 0.05
    local len_ = (L or nan) + bed
    local zb = (bed - (L or nan)) / 2
    local sill = 0.42
    local round_ = o.e == 4
    local hm = add(hood, nose) / 2 + 0.03
    local tr = if T(o.trim) then o.trim else "#8d949d"
    local R1 = add(cab, 0.1)
    local k = if round_ then 1.25 else 0.85
    local B = { { flank(nil, cab, sill, belt, w, k) }, { flank(nil, A, sill, hood, w, k) }, { flank(nil, ax, sill + 0.02, hm, w, k) }, { flank(nil, (L or nan) - 0.34, sill + 0.03, (nose or nan) + 0.005, w * 0.985, k) }, { flank(nil, (L or nan) - 0.1, sill + 0.05, (nose or nan) - 0.03, w * (if round_ then 0.93 else 0.955), k) }, ({ flank(nil, L, sill + 0.1, (nose or nan) - 0.11, w * (if round_ then 0.84 else 0.885), k) }) }
    o.B = B
    skin(nil, P, c, B)
    bx(nil, P, "#22252a", 2 * w - 0.24, 0.34, (L or nan) - R.num(cab) - 0.2, 0, 0.62, add(L, cab) / 2 - 0.05)
    cabin(nil, P, c, { A = A, D = R.num(cab) - 0.06, R0 = R0, R1 = R1, roof = roof, posts = o.posts, post = c, cw = 0.1 }, w - 0.085, w * 0.745, hood, belt)
    do
      local z0 = A + 0.14
      local z1 = (L or nan) - 0.36
      local h0 = add(hood, (hm - hood) * (z0 - A) / (ax - A))
      local x0 = w * 0.6
      local x1 = w * 0.56
      if z0 < (ax or nan) then
        quad(nil, P, c, { -x0, add(h0, 0.02), z0 }, { x0, add(h0, 0.02), z0 }, { x0, hm + 0.024, ax }, { -x0, hm + 0.024, ax }, 0, 1, 0)
      end
      quad(nil, P, c, { -x0, hm + 0.024, (math.max(ax, z0)) }, { x0, hm + 0.024, (math.max(ax, z0)) }, { x1, (nose or nan) + 0.018, z1 }, { -x1, (nose or nan) + 0.018, z1 }, 0, 1, 0)
    end
    local top = if T(o.side) then o.side else belt - 0.02
    local h = R.num(top) - 0.5
    bx(nil, P, "#25272b", 2 * w - 0.12, 0.06, len_ - 0.04, 0, 0.66, zb)
    do
      for i = -2, 2 do
        bx(nil, P, "#33363b", 0.09, 0.016, len_ - 0.12, i * 0.27, 0.697, zb)
      end
    end
    bx(nil, P, c, 2 * w - 0.1, h, 0.05, 0, 0.5 + h / 2, bed - 0.025)
    bx(nil, P, c, 2 * w - 0.12, h - 0.03, 0.06, 0, 0.515 + h / 2, -L + 0.03)
    bx(nil, P, "#1f2125", 2 * w - 0.2, h - 0.12, 0.012, 0, 0.6 + h / 2, -L + 0.066)
    do
      local y0 = 0.6
      local y1 = R.num(top) - 0.13
      for _, y in { y0, y1 } do
        bx(nil, P, c, 1.34 * w, 0.03, 0.02, 0, y, -L - 0.005)
      end
      for _, s in { -1, 1 } do
        bx(nil, P, c, 0.03, y1 - y0 + 0.03, 0.02, s * 0.67 * w, (y0 + y1) / 2, -L - 0.005)
      end
    end
    for _, s in { -1, 1 } do
      quad(nil, P, c, { s * (w - 0.03), 0.5, -L }, { s * (w - 0.03), 0.5, bed }, { s * w, 0.66, bed }, { s * w, 0.66, -L }, s, 0, 0, 0.05)
      quad(nil, P, c, { s * w, 0.66, -L }, { s * w, 0.66, bed }, { s * w, R.num(top) - 0.16, bed }, { s * w, R.num(top) - 0.16, -L }, s, 0, 0, 0.06)
      quad(nil, P, c, { s * w, R.num(top) - 0.16, -L }, { s * w, R.num(top) - 0.16, bed }, { s * (w - 0.03), top, bed }, { s * (w - 0.03), top, -L }, s, 0, 0, 0.06)
      bx(nil, P, "#1f2125", 0.012, h - 0.16, len_ - 0.08, s * (w - 0.1), 0.6 + h / 2, zb)
      bx(nil, P, K, 0.09, 0.026, len_, s * (w - 0.065), add(top, 0.006), zb)
      bx(nil, P, K, 0.012, h - 0.05, 0.014, s * (w - 0.006), 0.53 + h / 2, bed + 0.02)
      bx(nil, P, "#2a2c30", 0.16, 0.24, 0.9, s * (w - 0.17), 0.8, -ax)
      bx(nil, P, if T(o.mirror) then o.mirror else c, 0.1, 0.035, 0.05, s * (w - 0.01), add(hood, 0.06), A - 0.27)
      lump(nil, P, if T(o.mirror) then o.mirror else c, 0.2, 0.18, 0.11, s * (w + 0.11), add(hood, 0.13), A - 0.27)
      bx(nil, P, "#8fa0ae", 0.15, 0.135, 0.01, s * (w + 0.11), add(hood, 0.13), A - 0.33)
      for _, z in R.join_(false, A - 0.12, true, R.dyn((if T(o.posts) then o.posts else { add(R0, R1) / 2 }), "map", function(_, q) return q - 0.02 end)) do
        bx(nil, P, K, 0.014, belt - 0.58, 0.012, s * (w - 0.006), belt / 2 + 0.2, z)
      end
      for _, z in iter(if T(o.posts) then o.posts else { add(R0, R1) / 2 }) do
        bx(nil, P, if T(o.trim) then o.trim else K, 0.03, 0.034, 0.17, s * (w + 0.002), belt - 0.19, z + 0.17)
      end
      bx(nil, P, "#2a2c30", 0.17, 0.045, A - R.num(cab) - 0.35, s * (w + 0), 0.385, add(A, cab) / 2 - 0.05)
      bx(nil, P, tr, 0.02, 0.016, A - R.num(cab) - 0.4, s * (w + 0.08), 0.4, add(A, cab) / 2 - 0.05)
      bx(nil, P, "#7c0d12", 0.13, 0.36, 0.035, s * (w - 0.08), R.num(top) - 0.24, -L - 0.008)
      bx(nil, P, RED, 0.1, 0.15, 0.02, s * (w - 0.08), R.num(top) - 0.155, -L - 0.022)
      bx(nil, P, "#fff1ea", 0.1, 0.07, 0.02, s * (w - 0.08), R.num(top) - 0.275, -L - 0.022)
      bx(nil, P, AMBER, 0.1, 0.07, 0.02, s * (w - 0.08), R.num(top) - 0.36, -L - 0.022)
      bx(nil, P, RED, 0.016, 0.3, 0.1, s * (w - 0.006), R.num(top) - 0.24, -L + 0.04)
      for _, z in { ax, -ax } do
        cyl(nil, P, K, r + 0.055, 0.06, s * (w - 0.028), r + 0.06, z, "x", 28)
        arch(nil, P, if T(o.flare) then o.flare else c, s * (w - 0.002), r + 0.055, z, r + 0.05, 0.1, 0.05)
        add_(nil, if T(o.steel) then steel(nil, r, 0.24, o.steel) else alloy(nil, r, 0.25, R.unpack(if T(o.rim) then o.rim else { "#c3c8cf", 0.66, 6, 0.06 })), s * (w - 0.1), r, z)
        bx(nil, P, K, 0.2, 0.2, 0.02, s * (w - 0.12), 0.34, z - r - 0.1)
      end
      bar(nil, P, K, 0.011, { s * 0.1, add(hood, 0.03), A + 0.06 }, { s * 0.1 + 0.32, add(hood, 0.14), A - 0.05 })
    end
    local xe = w * (if round_ then 0.84 else 0.885)
    local ly1 = (nose or nan) - 0.13
    local ly0 = (nose or nan) - 0.33
    patch(nil, P, K, B, 2.55, 3.9, (L or nan) - 0.3, (L or nan) - 0.002, 0.005)
    patch(nil, P, LAMP, B, 2.75, 3.75, (L or nan) - 0.27, (L or nan) - 0.002, 0.011)
    patch(nil, P, AMBER, B, 2.75, 3.75, (L or nan) - 0.28, (L or nan) - 0.215, 0.013)
    front(nil, P, K, L, { { w * 0.5, ly0 - 0.02 }, { xe - 0.005, ly0 - 0.02 }, { xe - 0.04, ly1 + 0.015 }, { w * 0.47, ly1 + 0.015 } })
    front(nil, P, LAMP, (L or nan) + 0.006, { { w * 0.53, ly0 }, { xe - 0.02, ly0 }, { xe - 0.05, ly1 }, { w * 0.5, ly1 } })
    for _, s in { -1, 1 } do
      cyl(nil, P, "#8ea5bb", 0.055, 0.02, s * w * 0.66, (ly0 + ly1) / 2, (L or nan) + 0.006, "z", 16)
    end
    front(nil, P, tr, L, { { 0, (nose or nan) - 0.115 }, { w * 0.47, (nose or nan) - 0.115 }, { w * 0.43, (nose or nan) - 0.37 }, { 0, (nose or nan) - 0.37 } })
    front(nil, P, K, (L or nan) + 0.007, { { 0, (nose or nan) - 0.14 }, { w * 0.44, (nose or nan) - 0.14 }, { w * 0.405, (nose or nan) - 0.35 }, { 0, (nose or nan) - 0.35 } })
    do
      for i = 1, 3 do
        bx(nil, P, tr, w * 0.84, 0.02, 0.014, 0, (nose or nan) - 0.14 - i * 0.053, (L or nan) + 0.018)
      end
    end
    bx(nil, P, K, w * 1.72, 0.15, 0.14, 0, 0.53, (L or nan) - 0.01)
    bx(nil, P, "#2a2c30", w * 1.5, 0.05, 0.16, 0, 0.44, (L or nan) - 0.01)
    for _, s in { -1, 1 } do
      cyl(nil, P, "#fff3cf", 0.045, 0.02, s * w * 0.7, 0.53, (L or nan) + 0.064, "z", 14)
      quad(nil, P, K, { s * w * 0.86, 0.455, (L or nan) + 0.06 }, { s * w * 0.86, 0.605, (L or nan) + 0.06 }, { s * w * 0.99, 0.605, (L or nan) - 0.16 }, { s * w * 0.99, 0.455, (L or nan) - 0.16 }, s, 0, 1, 0.04)
    end
    bx(nil, P, PLATE, 0.42, 0.12, 0.015, 0, 0.55, (L or nan) + 0.064)
    bx(nil, P, "#2a2c30", w * 1.9, 0.13, 0.17, 0, 0.5, -L - 0.065)
    bx(nil, P, "#5b6068", w * 1.2, 0.012, 0.13, 0, 0.57, -L - 0.07)
    bx(nil, P, PLATE, 0.42, 0.12, 0.012, 0, 0.5, -L - 0.155)
    bx(nil, P, K, 0.24, 0.06, 0.03, 0, R.num(top) - 0.09, -L - 0.008)
    bx(nil, P, "#24262a", 1, 0.16, 2 * (L or nan) - 0.8, 0, 0.42, 0)
  end
  local function palms(self, P, w, L, bed, top)
    local function n(_, i)
      local q = math.sin(i * 127.1) * 43758.5453
      return q - math.floor(q)
    end
    local len_ = L + bed
    for _, s in { -1, 1 } do
      do
        for i = 0, 3 do
          bar(nil, P, "#50555c", 0.022, { s * (w - 0.05), top - 0.05, -L + 0.08 + i * (len_ - 0.16) / 3 }, { s * (w - 0.05), top + 0.62, -L + 0.08 + i * (len_ - 0.16) / 3 })
        end
      end
      for _, y in { 0.3, 0.6 } do
        bar(nil, P, "#50555c", 0.02, { s * (w - 0.05), top + y, -L + 0.06 }, { s * (w - 0.05), top + y, bed - 0.06 })
      end
    end
    for _, y in { 0.3, 0.6 } do
      bar(nil, P, "#50555c", 0.02, { -w + 0.05, top + y, bed - 0.06 }, { w - 0.05, top + y, bed - 0.06 })
    end
    do
      for i = 0, 16 do
        local k = i % 3 - 1
        local a = math.floor(i / 3)
        local x = k * 0.5 + (n(nil, i) - 0.5) * 0.12
        local z = -L + 0.3 + a * (len_ - 0.6) / 5 + (n(nil, i + 40) - 0.5) * 0.1
        local y = 0.86 + (if (k and k ~= 0) then 0 else 0.2) + n(nil, i + 80) * 0.1
        local t = n(nil, i + 9) * 6
        egg(nil, P, if i % 2 ~= 0 then "#3a1812" else "#4a2016", 0.26, 0.22, 0.22, x, y, z, 0, 9)
        do
          for j = 0, 4 do
            egg(nil, P, if j % 2 ~= 0 then "#b5431a" else "#7a2413", 0.09, 0.07, 0.09, x + math.cos(t + j * 1.26) * 0.16, y + 0.12 + j % 2 * 0.05, z + math.sin(t + j * 1.26) * 0.13, 0, 7)
          end
        end
        bar(nil, P, "#7d8a3c", 0.035, { x, y + 0.1, z }, { x + 0.06, y + 0.34, z + (n(nil, i + 5) - 0.5) * 0.2 }, 0.028, 6)
      end
    end
    bar(nil, P, "#b9bec6", 0.018, { w - 0.16, top + 0.64, -L - 0.25 }, { w - 0.2, top + 0.66, bed + 1.5 })
    line(nil, P, "#6d747d", 0.012, { { w - 0.2, top + 0.66, bed + 1.5 }, { w - 0.26, top + 0.7, bed + 1.66 }, { w - 0.4, top + 0.7, bed + 1.72 } })
  end
  local function underbone(self, P, F, add_, c, o)
    local m0 = if (o.slim or 0) ~= 0 then 0.8 else 1
    local k2 = if T(o.k2) then o.k2 else K
    local k = if (o.k or 0) ~= 0 then o.k else SIL
    local up = if (o.slim or 0) ~= 0 then 0.02 else 0
    local S_ = R.map(({ { 0.33, 0.07, 0.345, 0.37, 0.395 }, { 0.46, 0.155, 0.385, 0.415, 0.45 }, { 0.62, 0.205, 0.41, 0.45, 0.49 }, { 0.78, 0.185, 0.415, 0.455, 0.497 }, { 0.92, 0.115, 0.4, 0.435, 0.475 }, { 0.975, 0.075, 0.385, 0.42, 0.45 } }), function(_, _p11)
      local y, x, a, b, d = _p11[1], _p11[2], _p11[3], _p11[4], _p11[5]
      return { y, { { x * m0, a }, { x * m0 - 0.012, b }, { 0.045, d } } }
    end)
    skin(nil, P, c, S_, "y", 0, 1, 3)
    skin(nil, P, k2, R.dyn(S_, "map", function(_, _p12)
      local y, q = _p12[1], _p12[2]
      return { y, { { q[1][1] - 0.004, q[1][2] - 0.002 }, { q[1][1], q[1][2] }, { q[3][1], q[3][2] } } }
    end), "y", 0, 0, 0)
    patch(nil, P, k2, S_, 3 - 0.34, 3, 0.36, 0.9, 0.006, 0, "y")
    for _, q in { 0.52, 0.56, 0.6 } do
      bx(nil, P, K, 0.09, 0.012, 0.012, 0, q, 0.487)
    end
    patch(nil, P, k, S_, 2.12, 2.24, 0.48, 0.74, 0.006, 0, "y")
    patch(nil, P, k, S_, 2.34, 2.4, 0.52, 0.7, 0.006, 0, "y")
    local H = { { 0.24, { { 0.04, 0.965 }, { 0.055, 0.985 }, { 0.035, 1.005 } } }, { 0.35, { { 0.07, 0.94 }, { 0.12 * m0, 0.985 }, { 0.06, 1.038 } } }, { 0.48, { { 0.075, 0.915 }, { 0.15 * m0, 0.97 }, { 0.075 * m0, 1.03 } } }, { 0.585, { { 0.055, 0.9 }, { 0.105 * m0, 0.935 }, { 0.065 * m0, 0.985 } } } }
    skin(nil, P, c, H, "z", 2, 1, 3)
    patch(nil, P, "#9fb4c8", H, 1.25, 2.55, 0.5, 0.583, 0.005)
    patch(nil, P, LAMP, H, 1.4, 2.4, 0.515, 0.583, 0.01)
    front(nil, P, "#9fb4c8", 0.585, { { 0, 0.912 }, { 0.065 * m0, 0.912 }, { 0.096 * m0, 0.936 }, { 0.064 * m0, 0.976 } })
    front(nil, P, LAMP, 0.591, { { 0, 0.92 }, { 0.06 * m0, 0.92 }, { 0.086 * m0, 0.937 }, { 0.058 * m0, 0.968 } })
    front(nil, P, LAMP, 0.591, { { 0, 0.92 }, { 0.02, 0.92 }, { 0.058 * m0, 0.968 }, { 0, 0.968 } })
    bx(nil, P, K, 0.13 * m0, 0.016, 0.1, 0, 1.046, 0.385, 0.18)
    bx(nil, P, "#9fd0e8", 0.085 * m0, 0.006, 0.055, 0, 1.056, 0.38, 0.18)
    quad(nil, P, "#3a4048", { -0.06 * m0, 1.03, 0.47 }, { 0.06 * m0, 1.03, 0.47 }, { 0.05 * m0, 1.085, 0.43 }, { -0.05 * m0, 1.085, 0.43 }, 0, 1, 1, 0.01)
    skin(nil, P, k2, { { 0.42, { { 0.035, 0.6 }, { 0.05, 0.66 }, { 0.035, 0.73 } } }, { 0.24, { { 0.045, 0.45 }, { 0.065, 0.52 }, { 0.045, 0.6 } } }, { 0.05, { { 0.06, 0.4 }, { 0.08, 0.49 }, { 0.05, 0.585 } } }, { -0.12, { { 0.07, 0.4 }, { 0.088, 0.5 }, { 0.07, 0.6 } } } }, "z", 0, 0, 3)
    local T_ = { { 0.07, { { 0.045, 0.49 }, { 0.058, 0.53 }, { 0.056, 0.6 }, { 0.035, 0.63 } } }, { -0.08, { { 0.07, 0.465 }, { 0.112, 0.525 }, { 0.112, 0.635 }, { 0.07, 0.675 } } }, { -0.38, { { 0.07, 0.535 + up }, { 0.13, 0.595 + up }, { 0.124, 0.695 + up }, { 0.08, 0.73 + up } } }, { -0.68, { { 0.05, 0.64 + up }, { 0.104, 0.688 + up }, { 0.1, 0.762 + up }, { 0.065, 0.79 + up } } }, { -0.94, { { 0.018, 0.735 + up * 2 }, { 0.045, 0.757 + up * 2 }, { 0.043, 0.79 + up * 2 }, { 0.028, 0.806 + up * 2 } } } }
    skin(nil, P, c, T_, "z", 2, 1, 4)
    patch(nil, P, k2, T_, 1, 1.55, -0.3, 0.05, 0.005)
    patch(nil, P, k, T_, 2.42, 2.66, -0.36, -0.02, 0.006)
    patch(nil, P, k, T_, 2.3, 2.66, -0.68, -0.36, 0.006)
    patch(nil, P, k, T_, 2.3, 2.5, -0.88, -0.68, 0.006)
    patch(nil, P, K, T_, 2.14, 2.22, -0.6, -0.1, 0.006)
    if (o.slim or 0) ~= 0 then
      patch(nil, P, "#f2f4ee", T_, 2.72, 2.8, -0.64, -0.06, 0.006)
    end
    local Z = { { 0.09, { { 0.04, 0.652 }, { 0.05, 0.668 }, { 0.035, 0.684 } } }, { -0.02, { { 0.09, 0.668 }, { 0.108, 0.7 }, { 0.075, 0.728 } } }, { -0.3, { { 0.118, 0.694 + up }, { 0.134, 0.732 + up }, { 0.095, 0.764 + up } } }, { -0.37, { { 0.118, 0.7 + up }, { 0.134, 0.75 + up }, { 0.095, 0.797 + up } } }, { -0.7, { { 0.09, 0.765 + up }, { 0.106, 0.806 + up }, { 0.075, 0.838 + up } } }, { -0.8, { { 0.05, 0.788 + up }, { 0.06, 0.806 + up }, { 0.045, 0.822 + up } } } }
    skin(nil, P, K, Z, "z", 3, 1, 3)
    patch(nil, P, "#3b3e45", Z, 2, 2.16, -0.72, 0, 0.004)
    bx(nil, P, "#4a4e55", 0.2, 0.15, 0.25, 0, 0.32, -0.02)
    bx(nil, P, "#5d626a", 0.215, 0.09, 0.16, 0, 0.33, -0.05)
    cyl(nil, P, "#9aa1aa", 0.07, 0.235, 0, 0.32, -0.04, "x", 16)
    cyl(nil, P, "#5d626a", 0.04, 0.242, 0, 0.32, -0.04, "x", 12)
    do
      for i = 0, 4 do
        bx(nil, P, if i % 2 ~= 0 then "#33363c" else "#8a9099", 0.118 - i * 0.004, 0.118 - i * 0.004, 0.034, 0, 0.345 + i * 0.008, 0.12 + i * 0.036, -0.2)
      end
    end
    bx(nil, P, k2, 0.05, 0.085, 0.42, 0.095, 0.31, -0.36, -0.05)
    bx(nil, P, "#2c2f35", 0.052, 0.03, 0.3, 0.095, 0.315, -0.36, -0.05)
    guard(nil, P, K, 0.315, 0.02, 0.055, 0.3, -0.58, 1.1, 2.1)
    bx(nil, P, K, 0.13, 0.2, 0.014, 0, 0.55, -0.92, 0.42)
    bx(nil, P, PLATE, 0.15, 0.11, 0.008, 0, 0.545, -0.935, 0.42)
    local tz = -0.94
    local ty = 0.77 + up * 2
    patch(nil, P, "#d81c1c", T_, 2.05, 3, -0.938, -0.84, 0.006)
    quad(nil, P, "#d81c1c", { -0.04, ty - 0.02, tz - 0.008 }, { 0.04, ty - 0.02, tz - 0.008 }, { 0.036, ty + 0.03, tz - 0.008 }, { -0.036, ty + 0.03, tz - 0.008 }, 0, 0, -1, 0.016)
    for _, m in { -1, 1 } do
      bar(nil, F, SIL, 0.017, { m * 0.066, 0.6, 0.55 }, { m * 0.066, 0.3, 0.68 })
      bar(nil, F, K, 0.026, { m * 0.066, 0.5, 0.597 }, { m * 0.066, 0.3, 0.68 }, 0.022)
      bar(nil, P, K, 0.02, { m * 0.066, 0.86, 0.45 }, { m * 0.066, 0.58, 0.565 })
      bar(nil, P, K, 0.017, { m * 0.075, 0.32, -0.12 }, { m * 0.078, 0.3, -0.58 })
      bar(nil, P, SIL, 0.011, { m * 0.118, 0.62, -0.46 }, { m * 0.1, 0.32, -0.56 })
      do
        for i = 0, 4 do
          local t = 0.12 + i * 0.13
          bar(nil, P, if T(o.spring) then o.spring else K, 0.025, { m * (0.118 - 0.018 * t), 0.62 - 0.3 * t, -0.46 - 0.1 * t }, { m * (0.118 - 0.018 * (t + 0.07)), 0.62 - 0.3 * (t + 0.07), -0.46 - 0.1 * (t + 0.07) }, 0.025, 10)
        end
      end
      bar(nil, P, K, 0.013, { m * 0.08, 0.995, 0.36 }, { m * 0.24, 1.01, 0.315 })
      bar(nil, P, K, 0.02, { m * 0.2, 1.005, 0.327 }, { m * 0.315, 1.012, 0.29 })
      bar(nil, P, SIL, 0.022, { m * 0.315, 1.012, 0.29 }, { m * 0.325, 1.0125, 0.287 })
      bar(nil, P, SIL, 0.0065, { m * 0.18, 1, 0.385 }, { m * 0.3, 1.008, 0.345 })
      bar(nil, P, K, 0.0065, { m * 0.17, 1.01, 0.34 }, { m * 0.235, 1.15, 0.35 })
      lump(nil, P, K, 0.11, 0.07, 0.022, m * 0.262, 1.172, 0.352)
      bx(nil, P, "#aebfce", 0.088, 0.05, 0.006, m * 0.262, 1.172, 0.338)
      quad(nil, P, AMBER, { m * 0.095 * m0, 0.79, 0.49 }, { m * 0.17 * m0, 0.81, 0.462 }, { m * 0.15 * m0, 0.85, 0.455 }, { m * 0.09 * m0, 0.825, 0.485 }, m * 0.3, 0, 1, 0.014)
      bx(nil, P, AMBER, 0.05, 0.026, 0.035, m * 0.085, 0.72 + up, -0.885)
      bar(nil, P, SIL, 0.011, { m * 0.09, 0.27, 0 }, { m * 0.21, 0.27, 0.02 })
      bar(nil, P, K, 0.014, { m * 0.15, 0.272, 0.01 }, { m * 0.215, 0.272, 0.021 })
      bar(nil, P, SIL, 0.009, { m * 0.1, 0.33, -0.33 }, { m * 0.18, 0.33, -0.33 })
      line(nil, P, SIL, 0.01, { { m * 0.108, 0.79 + up, -0.6 }, { m * 0.108, 0.85 + up, -0.76 }, { m * 0.07, 0.868 + up, -0.89 }, { 0, 0.872 + up, -0.9 } })
    end
    guard(nil, F, c, 0.325, 0.026, 0.06, 0.3, 0.68, 0.7, 2.2)
    bar(nil, P, "#8a9099", 0.018, { -0.05, 0.31, 0.29 }, { -0.11, 0.2, 0.12 })
    bar(nil, P, "#8a9099", 0.018, { -0.11, 0.2, 0.12 }, { -0.13, 0.24, -0.18 })
    if T(o.bare) then
    elseif T(o.loud) then
      bar(nil, P, o.loud, 0.024, { -0.13, 0.24, -0.18 }, { -0.15, 0.33, -0.42 }, 0.03, 14)
      bar(nil, P, SIL, 0.062, { -0.15, 0.33, -0.42 }, { -0.172, 0.5, -0.86 }, 0.062, 16)
      bar(nil, P, o.loud, 0.066, { -0.1505, 0.334, -0.43 }, { -0.153, 0.353, -0.48 }, 0.066, 16)
      bar(nil, P, o.loud, 0.066, { -0.1695, 0.48, -0.81 }, { -0.172, 0.5, -0.862 }, 0.066, 16)
      bar(nil, P, "#0c0c0e", 0.045, { -0.172, 0.5, -0.85 }, { -0.1725, 0.504, -0.872 }, 0.045, 14)
    elseif (o.slim or 0) ~= 0 then
      bar(nil, P, SIL, 0.022, { -0.13, 0.24, -0.18 }, { -0.145, 0.3, -0.42 }, 0.052, 14)
      bar(nil, P, SIL, 0.052, { -0.145, 0.3, -0.42 }, { -0.155, 0.37, -0.68 }, 0.034, 14)
      bar(nil, P, K, 0.03, { -0.155, 0.37, -0.68 }, { -0.16, 0.41, -0.86 }, 0.03, 12)
    else
      bar(nil, P, K, 0.03, { -0.13, 0.24, -0.18 }, { -0.145, 0.29, -0.4 }, 0.05, 14)
      bar(nil, P, K, 0.052, { -0.145, 0.29, -0.4 }, { -0.158, 0.375, -0.8 }, 0.052, 14)
      bar(nil, P, SIL, 0.056, { -0.15, 0.315, -0.5 }, { -0.156, 0.355, -0.7 }, 0.056, 14)
      bar(nil, P, "#0c0c0e", 0.03, { -0.158, 0.374, -0.795 }, { -0.1585, 0.378, -0.812 }, 0.03, 12)
    end
    for _, z in { 0.68, -0.58 } do
      cyl(nil, P, "#9aa1aa", 0.075, 0.09, 0, 0.3, z, "x", 16)
      add_(nil, if o.wire then wire(nil, 0.3, if T(o.rim) then o.rim else SIL) else alloy(nil, 0.3, 0.075, if T(o.rim) then o.rim else SIL, 0.82, 5, 0.034, "#1f2126"), 0, 0.3, z)
    end
  end
  local function dolls(self, P, x, y, z, s)
    if s == nil then
      s = 1
    end
    local B = "#2b8fe0"
    local W_ = "#fbfbf7"
    local function at(_, q, c, a, b, d, u, v, w) return egg(nil, P, c, a * s, b * s, d * s, q * x + u * s, y + v * s, z + w * s, 0, 14) end
    at(nil, 1, B, 0.1, 0.095, 0.085, 0, 0.09, 0)
    at(nil, 1, W_, 0.075, 0.07, 0.05, 0, 0.09, 0.045)
    at(nil, 1, B, 0.125, 0.115, 0.115, 0, 0.255, 0)
    at(nil, 1, W_, 0.1, 0.085, 0.06, 0, 0.24, 0.066)
    at(nil, 1, RED, 0.092, 0.016, 0.082, 0, 0.165, 0.004)
    at(nil, 1, "#f5c92a", 0.022, 0.022, 0.018, 0, 0.152, 0.09)
    at(nil, 1, "#e0232a", 0.018, 0.018, 0.018, 0, 0.268, 0.128)
    bx(nil, P, "#22242a", 0.004 * s, 0.05 * s, 0.004 * s, x, y + 0.225 * s, z + 0.126 * s)
    for _, m in { -1, 1 } do
      at(nil, 1, W_, 0.026, 0.034, 0.014, m * 0.028, 0.318, 0.1)
      at(nil, 1, K, 0.009, 0.013, 0.008, m * 0.02, 0.314, 0.114)
      at(nil, 1, B, 0.034, 0.055, 0.034, m * 0.105, 0.11, 0.03)
      at(nil, 1, W_, 0.032, 0.032, 0.032, m * 0.122, 0.065, 0.055)
      at(nil, 1, W_, 0.045, 0.03, 0.055, m * 0.058, 0.018, 0.07)
    end
    at(nil, -1, "#d9343c", 0.092, 0.1, 0.08, 0, 0.09, 0)
    at(nil, -1, W_, 0.135, 0.105, 0.105, 0, 0.25, 0)
    at(nil, -1, "#f5c92a", 0.013, 0.009, 0.009, 0, 0.232, 0.106)
    for _, m in { -1, 1 } do
      at(nil, -1, W_, 0.034, 0.05, 0.028, m * 0.088, 0.34, 0)
      at(nil, -1, K, 0.01, 0.015, 0.008, m * 0.052, 0.25, 0.098)
      at(nil, -1, "#d9343c", 0.032, 0.05, 0.032, m * 0.098, 0.11, 0.03)
      at(nil, -1, W_, 0.03, 0.03, 0.03, m * 0.115, 0.065, 0.055)
      at(nil, -1, W_, 0.042, 0.03, 0.055, m * 0.052, 0.018, 0.07)
      at(nil, -1, "#e0232a", 0.034, 0.028, 0.016, -0.088 + m * 0.034, 0.35, 0.03)
    end
    at(nil, -1, "#e0232a", 0.014, 0.014, 0.016, -0.088, 0.35, 0.036)
  end
  local MODELS = R.Map.new()
  local function buildModel(self, kind, color, trim)
    if trim == nil then
      trim = {}
    end
    local key = R.join(({ kind, color, if T(trim.rim) then trim.rim else "", if T(trim.load) then trim.load else "", if T(trim.id) then trim.id else "" }), " ")
    local s = MODELS:get(key)
    if not s then
      local _t14 = key
      local _t13 = shapes(nil, kind, color, trim)
      s = _t13
      MODELS:set(_t14, _t13)
    end
    local g = THREE.Group.new()
    local function mesh(_, geo)
      local m = THREE.Mesh.new(geo, vmatF(nil))
      m.castShadow = true
      g:add(m)
      return m
    end
    local wheels = R.dyn(s.wheels, "map", function(_, _p15)
      local geo, x, y, z = _p15[1], _p15[2], _p15[3], _p15[4]
      local m = mesh(nil, geo)
      m.position:set(x, y, z)
      m.rotation.order = "YXZ"
      return m
    end)
    local front_ = nil
    if T(s.front) then
      front_ = mesh(nil, s.front)
      front_.position:copy(wheels[1].position)
      front_.rotation.order = "YXZ"
    end
    local body = mesh(nil, s.body)
    local full = mesh(nil, s.full)
    full.visible = false
    return { group = g, wheels = wheels, front = front_, body = body, full = full }
  end
  E.buildModel = buildModel
  shapes = function(self, kind, color, trim)
    local P = {}
    local F = {}
    local O = nil
    local wheels = {}
    local function add_(_, geo, x, y, z) return R.push(wheels, { geo, x, y, z }) end
    local function addWheel(_, x, y, z, r, w)
      local g = THREE.CylinderGeometry.new(r, r, w, 18)
      g:rotateZ(math.pi / 2)
      add_(nil, colored(nil, g, "#1b1b1d"), x, y, z)
    end
    local raise = 0
    if kind == "bike" then
      underbone(nil, P, F, add_, color, { k = if color == "#e8e8e8" then "#c0392b" else if color == "#111111" then "#c0392b" else "#e9edf2", rim = "#c9ced6" })
    elseif kind == "crystal" then
      underbone(nil, P, F, add_, color, { slim = true, wire = true, rim = "#dfe3e8", k = "#ffd21f", k2 = "#16301f", spring = "#ffd21f" })
      raise = 0.035
    elseif kind == "civic" or kind == "civicx" then
      local o = {
        L = 2.31,
        w = 0.9,
        nose = 0.83,
        hood = 0.94,
        belt = 0.95,
        boot = 1.02,
        roof = 1.42,
        A = 1.22,
        R0 = 0.3,
        R1 = -0.86,
        D = -1.86,
        ax = 1.35,
        r = 0.32,
        cw = 0.17,
        rim = if T(trim.rim) then { trim.rim, 0.76, 5, 0.075, "#050506" } else { "#b9bec6", 0.75, 5, 0.06, "#1a1c20" }
      }
      local dark = not not T(trim.rim)
      local wing = if dark then "#191b1f" else "#d7dbe1"
      local L = o.L
      local w = o.w
      O = o
      if kind == "civicx" then
        o.r = 0.33
        o.bare = true
      end
      car(nil, P, add_, color, o)
      local B = o.B
      local xe = w * 0.85
      patch(nil, P, K, B, 2.75, 3.95, (L or nan) - 0.4, (L or nan) - 0.002, 0.004)
      patch(nil, P, LAMP, B, 2.95, 3.5, (L or nan) - 0.36, (L or nan) - 0.002, 0.009)
      patch(nil, P, wing, B, 3.55, 3.85, (L or nan) - 0.4, (L or nan) - 0.002, 0.01)
      front(nil, P, K, L, R.concat(R.slice(({ { 0, 0.5 }, { w * 0.62, 0.5 }, { xe - 0.03, 0.56 }, { xe - 0.05, 0.632 }, { 0, 0.632 } }), 0, 2), { { xe - 0.05, 0.632 }, { 0, 0.632 } }))
      front(nil, P, LAMP, (L or nan) + 0.007, { { w * 0.5, 0.57 }, { xe - 0.045, 0.575 }, { xe - 0.055, 0.61 }, { w * 0.46, 0.605 } })
      front(nil, P, wing, (L or nan) + 0.009, { { 0, 0.605 }, { xe - 0.05, 0.612 }, { xe - 0.06, 0.642 }, { 0, 0.642 } })
      for _, y in { 0.53, 0.565 } do
        bx(nil, P, "#2b2e34", w * 0.86, 0.01, 0.012, 0, y, (L or nan) + 0.012)
      end
      for _, s in { -1, 1 } do
        cyl(nil, P, "#8ea5bb", 0.022, 0.02, s * w * 0.6, 0.588, (L or nan) + 0.012, "z", 12)
      end
      front(nil, P, K, L, { { 0, 0.44 }, { w * 0.5, 0.44 }, { w * 0.6, 0.31 }, { 0, 0.31 } })
      front(nil, P, K, L, { { w * 0.64, 0.48 }, { w * 0.8, 0.45 }, { w * 0.77, 0.33 }, { w * 0.7, 0.33 } })
      for _, s in { -1, 1 } do
        cyl(nil, P, "#fff3cf", 0.03, 0.02, s * w * 0.73, 0.4, (L or nan) + 0.01, "z", 12)
      end
      bx(nil, P, PLATE, 0.42, 0.11, 0.012, 0, 0.45, (L or nan) + 0.016)
      bx(nil, P, K, w * 1.56, 0.03, 0.16, 0, 0.27, (L or nan) - 0.03)
      for _, s in { -1, 1 } do
        quad(nil, P, K, { s * w * 0.78, 0.255, (L or nan) + 0.05 }, { s * w * 0.78, 0.285, (L or nan) + 0.05 }, { s * w * 0.99, 0.285, (L or nan) - 0.3 }, { s * w * 0.99, 0.255, (L or nan) - 0.3 }, 0, 1, 0, 0.03)
      end
      patch(nil, P, "#5a0c10", B, 2.45, 3.9, -L + 0.002, -L + 0.26, 0.004)
      patch(nil, P, RED, B, 3.45, 3.85, -L + 0.002, -L + 0.24, 0.009)
      patch(nil, P, RED, B, 2.5, 2.75, -L + 0.002, -L + 0.16, 0.009)
      front(nil, P, "#5a0c10", -L, { { w * 0.36, 0.72 }, { xe - 0.01, 0.72 }, { xe - 0.045, 0.895 }, { w * 0.3, 0.895 } }, -1)
      for _, s in { -1, 1 } do
        bx(nil, P, RED, 0.4, 0.036, 0.016, s * w * 0.585, 0.872, -L - 0.012)
        bx(nil, P, RED, 0.042, 0.15, 0.016, s * (xe - 0.055), 0.81, -L - 0.012)
        bx(nil, P, RED, 0.2, 0.032, 0.016, s * w * 0.7, 0.742, -L - 0.012)
        if not T(o.bare) then
          cyl(nil, P, SIL, 0.04, 0.14, s * w * 0.55, 0.28, -L + 0.045, "z", 14)
          cyl(nil, P, "#0c0c0e", 0.031, 0.142, s * w * 0.55, 0.28, -L + 0.042, "z", 14)
        end
        bx(nil, P, RED, 0.15, 0.035, 0.014, s * w * 0.68, 0.47, -L - 0.006)
      end
      front(nil, P, K, -L, { { 0, 0.44 }, { w * 0.64, 0.44 }, { w * 0.72, 0.345 }, { 0, 0.345 } }, -1)
      bx(nil, P, K, w * 1.52, 0.1, 0.1, 0, 0.3, -L + 0.07)
      do
        for i = -2, 2 do
          bx(nil, P, "#2b2e34", 0.014, 0.1, 0.03, i * 0.16, 0.32, -L - 0.004)
        end
      end
      bx(nil, P, "#2a2c30", 0.52, 0.14, 0.012, 0, 0.62, -L - 0.004)
      bx(nil, P, PLATE, 0.42, 0.11, 0.012, 0, 0.62, -L - 0.012)
      bx(nil, P, wing, 0.56, 0.022, 0.03, 0, 0.705, -L - 0.004)
      if dark then
        bx(nil, P, K, 1.3, 0.026, 0.22, 0, 1.15, -2.16, -0.05)
        for _, s in { -1, 1 } do
          bx(nil, P, K, 0.03, 0.12, 0.13, s * 0.46, 1.09, -2.12, -0.2)
          bx(nil, P, K, 0.02, 0.1, 0.24, s * 0.655, 1.14, -2.16)
        end
      else
        bx(nil, P, color, 1.36, 0.026, 0.14, 0, 1.035, -2.2, 0.16)
      end
    elseif kind == "camry" then
      local o = {
        L = 2.42,
        w = 0.915,
        nose = 0.88,
        hood = 0.99,
        belt = 1,
        boot = 1.06,
        roof = 1.46,
        A = 1.12,
        R0 = 0.3,
        R1 = -1,
        D = -1.74,
        ax = 1.4,
        r = 0.33,
        rim = { "#b4bac3", 0.72, 10, 0.028 },
        trim = "#c5cad1"
      }
      car(nil, P, add_, color, o)
      face(nil, P, o, { grille = 0.2, chrome = "#d4d8de" })
    elseif kind == "vios" then
      local o = {
        L = 2.2,
        w = 0.86,
        nose = 0.86,
        hood = 0.98,
        belt = 0.99,
        boot = 1.06,
        roof = 1.47,
        A = 1.1,
        R0 = 0.3,
        R1 = -0.95,
        D = -1.6,
        ax = 1.28,
        r = 0.3,
        rim = { "#bfc4cc", 0.68, 6, 0.045 }
      }
      car(nil, P, add_, color, o)
      face(nil, P, o, { chrome = "#b9bec6" })
    elseif kind == "corolla" then
      local two = if T(trim.low) then trim.low else "#7a5230"
      local o = {
        L = 2.06,
        w = 0.8,
        nose = 0.86,
        hood = 0.92,
        belt = 0.93,
        boot = 0.93,
        roof = 1.37,
        A = 0.92,
        R0 = 0.36,
        R1 = -0.86,
        D = -1.28,
        ax = 1.2,
        r = 0.285,
        e = 9,
        up = if (trim.top or 0) ~= 0 then trim.top else color,
        low = two,
        cw = 0.24,
        trim = SIL,
        post = if (trim.top or 0) ~= 0 then trim.top else color,
        rim = if T(trim.rim) then { trim.rim, 0.76, 8, 0.03, "#26221c" } else { "#9aa0a8", 0.66, 3, 0.1, "#d5d9df" }
      }
      car(nil, P, add_, color, o)
      for _, s in { -1, 1 } do
        bx(nil, P, SIL, 0.016, 0.022, 3.2, s * 0.802, 0.71, 0)
        bx(nil, P, SIL, 0.014, 0.03, 1.7, s * 0.782, 0.27, 0)
        for _, _t16 in { { 0.6, 0.105 }, { 0.375, 0.095 } } do
          local x, q = _t16[1], _t16[2]
          cyl(nil, P, SIL, q, 0.04, s * x, 0.68, 2.065, "z", 24)
          cyl(nil, P, "#fff6dc", q - 0.017, 0.05, s * x, 0.68, 2.068, "z", 24)
          cyl(nil, P, "#d6d2c2", q * 0.35, 0.054, s * x, 0.68, 2.069, "z", 12)
        end
        bx(nil, P, AMBER, 0.17, 0.055, 0.03, s * 0.6, 0.5, 2.068)
        bx(nil, P, SIL, 0.46, 0.17, 0.02, s * 0.49, 0.7, -2.064)
        bx(nil, P, RED, 0.27, 0.14, 0.03, s * 0.42, 0.7, -2.066)
        bx(nil, P, AMBER, 0.13, 0.14, 0.03, s * 0.625, 0.7, -2.066)
        bx(nil, P, "#fff1ea", 0.09, 0.05, 0.034, s * 0.33, 0.655, -2.066)
        bar(nil, P, SIL, 0.009, { s * 0.72, 0.86, 1.32 }, { s * 0.76, 0.97, 1.32 })
        cyl(nil, P, SIL, 0.052, 0.07, s * 0.765, 0.98, 1.33, "z", 16)
        cyl(nil, P, "#8fa0ae", 0.042, 0.006, s * 0.765, 0.98, 1.292, "z", 16)
        for _, m in { 1, -1 } do
          bx(nil, P, SIL, 0.1, 0.1, 0.05, s * 0.76, 0.42, m * 2.09)
          bx(nil, P, SIL, 0.05, 0.1, 0.3, s * 0.8, 0.42, m * 1.96)
        end
      end
      bx(nil, P, SIL, 1.5, 0.25, 0.016, 0, 0.68, 2.056)
      bx(nil, P, "#2a2620", 1.46, 0.21, 0.02, 0, 0.68, 2.057)
      do
        for i = 0, 4 do
          bx(nil, P, SIL, 0.56, 0.01, 0.03, 0, 0.6 + i * 0.04, 2.06)
        end
      end
      bx(nil, P, SIL, 0.012, 0.2, 0.034, 0, 0.68, 2.06)
      for _, m in { 1, -1 } do
        bx(nil, P, SIL, 1.5, 0.1, 0.08, 0, 0.42, m * 2.1)
        bx(nil, P, K, 1.6, 0.028, 0.09, 0, 0.42, m * 2.103)
        bx(nil, P, PLATE, 0.42, 0.11, 0.012, 0, if m > 0 then 0.32 else 0.56, m * (if m > 0 then 2.08 else 2.07))
        for _, s in { -1, 1 } do
          bx(nil, P, SIL, 0.05, 0.14, 0.05, s * 0.34, 0.42, m * 2.135)
        end
      end
      bx(nil, P, SIL, 1.2, 0.014, 0.03, 0, 0.945, 1.95)
      bar(nil, P, SIL, 0.022, { -0.5, 0.24, -1.8 }, { -0.5, 0.24, -2.16 }, 0.022, 12)
      if trim.dolls then
        dolls(nil, P, 0.42, 0.915, 1.12, 1.05)
        dolls(nil, P, 0.3, 1.41, -0.3, 1)
        for _, s in { -1, 1 } do
          bar(nil, P, SIL, 0.014, { s * 0.5, 1.45, 0.15 }, { s * 0.5, 1.45, -0.75 })
          for _, z in { 0.1, -0.7 } do
            bar(nil, P, SIL, 0.012, { s * 0.5, 1.36, z }, { s * 0.5, 1.45, z })
          end
        end
        for _, z in { 0.15, -0.15, -0.45, -0.75 } do
          bar(nil, P, SIL, 0.011, { -0.5, 1.45, z }, { 0.5, 1.45, z })
        end
        for _, s in { -1, 1 } do
          for _, z in { 1.2, -1.2 } do
            local g = THREE.TorusGeometry.new(0.235, 0.02, 6, 28)
            g:rotateY(math.pi / 2)
            g:translate(s * 0.822, 0.285, z)
            table.insert(P, (colored(nil, g, "#efe9da")))
          end
        end
      end
    elseif kind == "kapo" then
      local cream = "#f1ead2"
      local w = 0.7
      local B0 = -1.72
      local B1 = 0.42
      local bl = B1 - B0
      local bm = (B0 + B1) / 2
      hull(nil, P, color, { { 0.5, 0.36, 1.16, w }, { 1.3, 0.36, 1.16, w }, { 1.54, 0.38, 1.1, w * 0.985 }, { 1.64, 0.46, 0.98, w * 0.93 } }, 8)
      hull(nil, P, GLASS, { { 0.52, 1, 1.72, w * 0.965, 0.07 }, { 0.98, 1, 1.72, w * 0.965, 0.07 }, { 1.3, 1, 1.42, w * 0.95, 0.04 }, { 1.53, 1, 1.14, w * 0.94 } }, 8)
      hull(nil, P, color, { { 0.49, 1.62, 1.73, w * 0.88 }, { 0.62, 1.62, 1.77, w * 0.915 }, { 0.98, 1.62, 1.77, w * 0.91 }, { 1.1, 1.62, 1.72, w * 0.86 } }, 5)
      hull(nil, P, color, { { 0.49, 1, 1.74, w * 0.97, 0.07 }, { 0.58, 1, 1.74, w * 0.97, 0.07 } }, 8)
      bx(nil, P, cream, 1.41, 0.1, 1.05, 0, 0.92, 1)
      bx(nil, P, cream, 1.2, 0.1, 0.05, 0, 0.9, 1.634)
      bx(nil, P, GLASS, 0.86, 0.3, 0.02, 0, 1.4, 0.482)
      bx(nil, P, "#24262a", 0.8, 0.14, 3.1, 0, 0.42, 0)
      bx(nil, P, "#4a4e54", 1.38, 0.06, bl, 0, 0.6, bm)
      do
        for i = -3, 3 do
          bx(nil, P, "#3b3f45", 0.05, 0.02, bl - 0.08, i * 0.17, 0.638, bm)
        end
      end
      bx(nil, P, color, 1.4, 0.36, 0.045, 0, 0.8, B1 - 0.02)
      bx(nil, P, color, 1.4, 0.32, 0.045, 0, 0.78, B0 + 0.02)
      bx(nil, P, cream, 1.43, 0.035, 0.06, 0, 0.95, B0 + 0.02)
      bx(nil, P, SIL, 0.24, 0.03, 0.03, 0, 0.8, B0 - 0.01)
      bar(nil, P, SIL, 0.018, { -0.62, 1.2, B1 }, { 0.62, 1.2, B1 })
      for _, s in { -1, 1 } do
        bx(nil, P, color, 0.045, 0.32, bl, s * 0.68, 0.78, bm)
        bx(nil, P, cream, 0.06, 0.035, bl + 0.02, s * 0.68, 0.95, bm)
        for _, z in { B0 + 0.4, bm, B1 - 0.4 } do
          bx(nil, P, SIL, 0.02, 0.05, 0.11, s * 0.706, 0.66, z)
        end
        for _, z in { B0 + 0.03, B1 - 0.03 } do
          bx(nil, P, K, 0.05, 0.36, 0.05, s * 0.69, 0.79, z)
        end
        bar(nil, P, SIL, 0.018, { s * 0.62, 0.96, B1 }, { s * 0.62, 1.2, B1 })
        bar(nil, P, color, 0.03, { s * w * 0.9, 1.12, 1.5 }, { s * w * 0.86, 1.68, 1 }, 0.026)
        cyl(nil, P, SIL, 0.105, 0.04, s * 0.45, 0.74, 1.625, "z", 20)
        cyl(nil, P, "#fff6dc", 0.088, 0.05, s * 0.45, 0.74, 1.63, "z", 20)
        bx(nil, P, AMBER, 0.1, 0.05, 0.05, s * 0.56, 0.58, 1.615)
        lump(nil, P, K, 0.11, 0.19, 0.05, s * 0.82, 1.32, 1.36)
        bx(nil, P, "#8fa0ae", 0.084, 0.14, 0.008, s * 0.82, 1.32, 1.333)
        arch(nil, P, color, s * 0.69, 0.3, 1.02, 0.285, 0.06, 0.034)
        for _, z in { -1 } do
          bx(nil, P, K, 0.16, 0.2, 0.016, s * 0.6, 0.34, z - 0.36)
        end
        bar(nil, P, K, 0.009, { s * 0.68, 1.2, 1.4 }, { s * 0.8, 1.3, 1.36 })
        bx(nil, P, K, 0.012, 0.6, 0.012, s * 0.7, 0.72, 0.62)
        bx(nil, P, K, 0.03, 0.026, 0.13, s * 0.703, 0.84, 0.74)
        bx(nil, P, RED, 0.14, 0.09, 0.03, s * 0.52, 0.5, B0 + 0)
        bx(nil, P, AMBER, 0.07, 0.09, 0.032, s * 0.63, 0.5, B0 + 0)
        for _, z in { 1.02, -1 } do
          cyl(nil, P, K, 0.28, 0.05, s * 0.682, 0.31, z, "x", 24)
          add_(nil, steel(nil, 0.26, 0.16, "#e8e4d6"), s * 0.625, 0.26, z)
        end
      end
      bx(nil, P, "#2a2c30", 1.36, 0.1, 0.1, 0, 0.42, 1.66)
      bx(nil, P, PLATE, 0.4, 0.11, 0.012, 0, 0.44, 1.715)
      bx(nil, P, "#2a2c30", 1.34, 0.08, 0.05, 0, 0.5, B0 + 0.02)
      bx(nil, P, PLATE, 0.36, 0.11, 0.012, 0, 0.5, B0 - 0.012)
    elseif kind == "pickup" then
      truck(nil, P, add_, color, R.nul({
        L = 2.5,
        w = 0.93,
        nose = 1.04,
        hood = 1.14,
        belt = 1.16,
        roof = 1.78,
        A = 1.4,
        R0 = 0.72,
        cab = -0.78,
        ax = 1.55,
        r = 0.38,
        posts = { 0.12 },
        rim = if T(trim.rim) then { trim.rim, 0.66, 6, 0.07, "#060607" } else { "#c3c8cf", 0.66, 6, 0.07 },
        trim = if T(trim.rim) then "#26282c" else "#c3c8cf",
        mirror = if T(trim.rim) then K else nil
      }, "mirror"))
    elseif kind == "wave125" then
      underbone(nil, P, F, add_, color, { k = "#e9edf2", k2 = "#22252b", bare = true })
    elseif kind == "yaris" then
      local _t17 = { L = 1.98, w = 0.855, nose = 0.87, hood = 1, belt = 1, boot = 1.04, roof = 1.49, A = 1.1, R0 = 0.34, R1 = -1.28, D = -1.74, ax = 1.27, r = 0.33, bare = true }
      O = _t17
      local o = _t17
      car(nil, P, add_, color, o)
      face(nil, P, o, { grille = 0.2, tall = true })
      bx(nil, P, color, 1.16, 0.03, 0.2, 0, 1.485, -1.42, 0.06)
      bx(nil, P, K, 1, 0.02, 0.05, 0, 1.468, -1.5)
    elseif kind == "fourdoor" then
      local _t18 = { L = 2.5, w = 0.93, nose = 1.05, hood = 1.15, belt = 1.17, roof = 1.79, A = 1.4, R0 = 0.72, cab = -0.78, ax = 1.55, r = 0.38, posts = { 0.12 }, trim = "#c3c8cf" }
      O = _t18
      local o = _t18
      truck(nil, P, add_, color, o)
      for _, s in { -1, 1 } do
        bar(nil, P, "#24262a", 0.032, { s * 0.66, 1.16, -1.45 }, { s * 0.58, 1.66, -0.95 })
      end
      bar(nil, P, "#24262a", 0.032, { -0.58, 1.66, -0.95 }, { 0.58, 1.66, -0.95 })
    elseif kind == "fortuner" then
      local _t19 = {
        L = 2.4,
        w = 0.93,
        nose = 1.06,
        hood = 1.18,
        belt = 1.19,
        boot = 1.2,
        roof = 1.82,
        A = 1.26,
        R0 = 0.62,
        R1 = -1.78,
        D = -2.16,
        ax = 1.4,
        r = 0.38,
        lift = 0.17,
        posts = { -0.16, -1.08 },
        trim = "#c3c8cf",
        lean = 0.12,
        bare = true
      }
      O = _t19
      local o = _t19
      car(nil, P, add_, color, o)
      face(nil, P, o, { grille = 0.24, chrome = "#d4d8de", tall = true })
      for _, s in { -1, 1 } do
        bar(nil, P, "#c3c8cf", 0.018, { s * 0.62, 1.87, 0.3 }, { s * 0.62, 1.87, -1.6 })
        for _, z in { 0.3, -0.65, -1.6 } do
          bar(nil, P, "#c3c8cf", 0.014, { s * 0.62, 1.79, z }, { s * 0.62, 1.87, z })
        end
        bx(nil, P, "#24262a", 0.16, 0.05, 1.7, s * 0.9, 0.36, 0)
      end
      bx(nil, P, color, 1.2, 0.035, 0.24, 0, 1.83, -1.86, 0.08)
      bx(nil, P, "#c3c8cf", 0.9, 0.05, 0.03, 0, 1.06, -2.41)
      bx(nil, P, "#2a2c30", 1.5, 0.12, 0.1, 0, 0.5, 2.36)
    elseif kind == "porsche" then
      local _t20 = {
        L = 2.26,
        w = 0.93,
        nose = 0.76,
        hood = 0.87,
        belt = 0.89,
        boot = 0.93,
        roof = 1.3,
        A = 1.02,
        R0 = 0.22,
        R1 = -0.5,
        D = -1.72,
        ax = 1.22,
        r = 0.33,
        taper = { 0.74, 0.88, 0.97 },
        taper2 = { 0.78, 0.91, 0.98 },
        lean = 0.2,
        e = 4,
        posts = { -0.52 },
        cw = 0.34,
        bare = true
      }
      O = _t20
      local o = _t20
      local L = o.L
      local w = o.w
      car(nil, P, add_, color, o)
      for _, s in { -1, 1 } do
        cyl(nil, P, color, 0.118, 0.3, s * w * 0.68, 0.655, (L or nan) - 0.2, "z", 26)
        cyl(nil, P, K, 0.104, 0.304, s * w * 0.68, 0.655, (L or nan) - 0.2, "z", 24)
        cyl(nil, P, LAMP, 0.094, 0.308, s * w * 0.68, 0.655, (L or nan) - 0.2, "z", 24)
        cyl(nil, P, "#8ea5bb", 0.04, 0.314, s * w * 0.68, 0.655, (L or nan) - 0.2, "z", 16)
        bx(nil, P, K, 0.34, 0.12, 0.08, s * 0.5, 0.35, (L or nan) - 0.04)
        bx(nil, P, AMBER, 0.22, 0.02, 0.05, s * 0.52, 0.435, (L or nan) - 0.02)
        bx(nil, P, K, 0.05, 0.16, 0.3, s * (w - 0.006), 0.66, -1.62)
        do
          for i = 0, 1 do
            cyl(nil, P, "#0f1013", 0.03, 0.02, s * (0.3 + i * 0.09), 0.3, -L - 0.01, "z", 12)
          end
        end
      end
      bx(nil, P, K, 0.5, 0.1, 0.06, 0, 0.33, (L or nan) - 0.02)
      bx(nil, P, PLATE, 0.42, 0.11, 0.015, 0, 0.47, (L or nan) + 0.012)
      bx(nil, P, K, 1.3, 0.03, 0.1, 0, 0.24, (L or nan) - 0.05)
      bx(nil, P, "#5a0c10", 1.44, 0.075, 0.08, 0, 0.72, -L + 0.02)
      bx(nil, P, RED, 1.4, 0.03, 0.09, 0, 0.73, -L + 0.018)
      bx(nil, P, PLATE, 0.42, 0.11, 0.012, 0, 0.52, -L - 0.006)
      bx(nil, P, K, 1.35, 0.14, 0.08, 0, 0.31, -L + 0.05)
      do
        for i = 0, 5 do
          bx(nil, P, K, 0.86, 0.014, 0.03, 0, 0.952 + (if i < 2 then 0.006 else 0), -1.78 - i * 0.055)
        end
      end
      bx(nil, P, color, 1.36, 0.035, 0.24, 0, 1, -2.1, -0.08)
      for _, s in { -1, 1 } do
        bx(nil, P, K, 0.04, 0.08, 0.14, s * 0.5, 0.96, -2.08)
      end
    elseif kind == "harley" then
      local gry = "#8a9099"
      local dk = "#2a2d33"
      add_(nil, alloy(nil, 0.31, 0.13, SIL), 0, 0.31, 0.84)
      add_(nil, alloy(nil, 0.31, 0.13, SIL), 0, 0.31, -0.72)
      tank(nil, P, color)
      saddle(nil, P, color)
      guard(nil, P, color, 0.335, 0.035, 0.095, 0.31, -0.72, 0.95, 2)
      guard(nil, F, color, 0.325, 0.03, 0.082, 0.31, 0.84, 0.7, 2)
      for _, m in { -1, 1 } do
        line(nil, P, K, 0.018, { { m * 0.04, 0.86, 0.48 }, { m * 0.1, 0.32, 0.38 }, { m * 0.1, 0.24, -0.2 }, { m * 0.1, 0.33, -0.72 } })
        bar(nil, P, K, 0.018, { m * 0.07, 0.66, -0.3 }, { m * 0.1, 0.32, -0.72 })
        bar(nil, P, SIL, 0.024, { m * 0.115, 0.6, -0.42 }, { m * 0.115, 0.32, -0.66 }, 0.024, 10)
      end
      bar(nil, P, K, 0.02, { 0, 0.88, 0.46 }, { 0, 0.72, -0.3 })
      cyl(nil, P, gry, 0.14, 0.2, 0, 0.37, 0.06, "x", 22)
      cyl(nil, P, SIL, 0.1, 0.25, 0, 0.37, 0.06, "x", 20)
      bx(nil, P, dk, 0.2, 0.2, 0.26, 0, 0.35, -0.16)
      cyl(nil, P, SIL, 0.075, 0.24, 0, 0.36, -0.2, "x", 18)
      for _, _t21 in { { 0.1, 0.27 }, { 0.02, -0.15 } } do
        local z0, z1 = _t21[1], _t21[2]
        bar(nil, P, gry, 0.066, { 0, 0.45, z0 }, { 0, 0.72, z1 }, 0.066, 14)
        do
          for i = 0, 5 do
            local t = 0.2 + i * 0.13
            bar(nil, P, if i % 2 ~= 0 then SIL else K, 0.088, { 0, 0.45 + 0.27 * t, z0 + (z1 - z0) * t }, { 0, 0.45 + 0.27 * (t + 0.05), z0 + (z1 - z0) * (t + 0.05) }, 0.088, 14)
          end
        end
        bar(nil, P, SIL, 0.07, { 0, 0.71, z1 * 1 }, { 0, 0.76, z1 + (z1 - z0) * 0.2 }, 0.06, 14)
      end
      cyl(nil, P, SIL, 0.085, 0.07, -0.13, 0.6, 0.06, "x", 20)
      cyl(nil, P, K, 0.05, 0.075, -0.13, 0.6, 0.06, "x", 16)
      bx(nil, P, K, 0.05, 0.13, 0.5, 0.13, 0.35, -0.2)
      bx(nil, P, SIL, 0.056, 0.05, 0.36, 0.13, 0.35, -0.2)
      for _, m in { -1, 1 } do
        bar(nil, F, SIL, 0.026, { m * 0.098, 0.31, 0.84 }, { m * 0.098, 0.62, 0.7 })
        bar(nil, F, gry, 0.034, { m * 0.098, 0.3, 0.845 }, { m * 0.098, 0.45, 0.777 }, 0.034, 12)
        bar(nil, P, SIL, 0.024, { m * 0.098, 0.6, 0.71 }, { m * 0.098, 1, 0.53 })
        bar(nil, P, K, 0.034, { m * 0.098, 0.72, 0.656 }, { m * 0.098, 0.95, 0.552 }, 0.034, 12)
        line(nil, P, SIL, 0.014, { { 0, 0.99, 0.5 }, { m * 0.1, 1.03, 0.46 }, { m * 0.18, 1.1, 0.44 }, { m * 0.27, 1.07, 0.34 }, { m * 0.31, 1.03, 0.29 } })
        bar(nil, P, K, 0.022, { m * 0.26, 1.07, 0.35 }, { m * 0.33, 1.02, 0.26 }, 0.022, 10)
        bar(nil, P, SIL, 0.007, { m * 0.24, 1.08, 0.4 }, { m * 0.33, 1.03, 0.31 })
        bar(nil, P, SIL, 0.007, { m * 0.19, 1.1, 0.42 }, { m * 0.24, 1.2, 0.4 })
        cyl(nil, P, SIL, 0.05, 0.02, m * 0.25, 1.23, 0.39, "z", 16)
        cyl(nil, P, "#aebfce", 0.042, 0.022, m * 0.25, 1.23, 0.388, "z", 16)
        cyl(nil, P, AMBER, 0.032, 0.05, m * 0.17, 0.86, 0.6, "z", 12)
        cyl(nil, P, AMBER, 0.03, 0.05, m * 0.13, 0.66, -1.04, "z", 12)
        bx(nil, P, K, 0.13, 0.025, 0.26, m * 0.2, 0.25, 0.14)
        cyl(nil, P, "#aab0b8", 0.1, 0.012, m * 0.075, 0.31, 0.84, "x", 18)
      end
      cyl(nil, P, SIL, 0.1, 0.14, 0, 0.86, 0.63, "z", 24)
      cyl(nil, P, LAMP, 0.088, 0.146, 0, 0.86, 0.634, "z", 22)
      bx(nil, P, K, 0.16, 0.05, 0.08, 0, 0.99, 0.56)
      cyl(nil, P, "#e8ecf0", 0.045, 0.02, 0, 0.965, 0.12, "x", 4)
      bx(nil, P, K, 0.17, 0.12, 0.012, 0, 0.58, -1.07)
      bx(nil, P, PLATE, 0.15, 0.1, 0.008, 0, 0.58, -1.079)
      cyl(nil, P, "#d81c1c", 0.04, 0.05, 0, 0.69, -1.05, "z", 14)
      line(nil, P, SIL, 0.009, { { 0.12, 0.26, 0.02 }, { 0.2, 0.04, 0.06 } })
    elseif kind == "tiger" then
      truck(nil, P, add_, color, {
        L = 2.46,
        w = 0.88,
        nose = 0.98,
        hood = 1.08,
        belt = 1.1,
        roof = 1.7,
        A = 1.32,
        R0 = 0.68,
        cab = -0.42,
        ax = 1.5,
        r = 0.35,
        e = 4,
        posts = { 0.14 },
        rim = { "#c9ced6", 0.62, 5, 0.08 },
        trim = "#c5cad1"
      })
      for _, s in { -1, 1 } do
        bx(nil, P, "#aeb4bc", 0.014, 0.09, 1.72, s * 0.881, 0.62, 0.02)
      end
    elseif kind == "onew" then
      local Q = {}
      local drop = 0.19
      local red = "#d3161f"
      local blue = "#1d4fc4"
      local dark = "#878d97"
      local TI = { "#2f56d8", "#d9a03a", "#7a45c0" }
      local chrome = "#dfe4ea"
      truck(nil, Q, function(_, g, x, y, z) return add_(nil, g, x * 1.03, y, z) end, color, {
        L = 2.5,
        w = 0.93,
        nose = 1.02,
        hood = 1.12,
        belt = 1.15,
        roof = 1.76,
        A = 1.4,
        R0 = 0.72,
        cab = -0.42,
        ax = 1.55,
        r = 0.35,
        posts = { 0.16 },
        rim = { dark, 0.84, 12, 0.026, "#101114" },
        trim = "#26282c",
        mirror = K
      })
      for _, g in Q do
        g:translate(0, -drop, 0)
        table.insert(P, g)
      end
      local function pipe(_, r, a, b, k)
        if k == nil then
          k = 0
        end
        do
          for i = 0, 5 do
            local function at_(_, t) return R.map(a, function(_, q, n) return q + (b[ix(n)] - q) * t end) end
            bar(nil, P, TI[math.fmod(i + k, 3) + 1], r, at_(nil, i / 6), at_(nil, (i + 1) / 6))
          end
        end
      end
      local function top(_, z) return (if (z or nan) > 1.55 then 1.1 - (z - 1.55) / 0.67 * 0.08 else 1.12 - (z - 1.4) / 0.15 * 0.02) - drop end
      for _, s in { -1, 1 } do
        bx(nil, P, K, 0.05, 0.14, 1.9, s * 0.925, 0.2, -0.05)
        bx(nil, P, red, 0.012, 0.035, 1.9, s * 0.952, 0.25, -0.05)
        bx(nil, P, K, 0.012, 0.13, 1.66, s * 0.937, 0.87, 0.42)
        bx(nil, P, red, 0.012, 0.07, 1.74, s * 0.938, 0.77, 0.4)
        bx(nil, P, "#f4f4f0", 0.012, 0.018, 1.74, s * 0.938, 0.727, 0.4)
        bx(nil, P, blue, 0.012, 0.09, 1.66, s * 0.938, 0.67, 0.36)
        bx(nil, P, K, 0.012, 0.26, 1.6, s * 0.937, 0.5, 0.33)
        for _, _t22 in { { red, 1.3, 0.77, 0.07 }, { blue, 1.22, 0.67, 0.09 } } do
          local c, z, y, h = _t22[1], _t22[2], _t22[3], _t22[4]
          local g = THREE.CylinderGeometry.new(h / 2 * 1.41, h / 2 * 1.41, 0.012, 4)
          g:rotateY(math.pi / 4)
          g:rotateZ(math.pi / 2)
          g:scale(1, 1, 2.2)
          g:translate(s * 0.938, y, z - 0.03)
          table.insert(P, (colored(nil, g, c)))
        end
        egg(nil, P, "#dff3ff", 0.15, 0.02, 0.04, s * 0.68, 0.76, 2.445)
        bx(nil, P, K, 0.24, 0.13, 0.05, s * 0.72, 0.36, 2.455)
        bx(nil, P, dark, 0.2, 0.02, 0.06, s * 0.72, 0.36, 2.46)
        cyl(nil, P, "#9aa0a8", 0.17, 0.03, s * 0.78, 0.36, 1.55, "x", 20)
        bx(nil, P, blue, 0.07, 0.17, 0.09, s * 0.8, 0.38, 1.69)
        pipe(nil, 0.021, { s * 0.74, 1.24, -0.62 }, { s * 0.74, 1.02, -1.6 }, if s > 0 then 1 else 0)
        pipe(nil, 0.021, { s * 0.74, 1.02, -1.6 }, { s * 0.74, 0.8, -2.36 }, 2)
        pipe(nil, 0.021, { s * 0.74, 0.55, -0.62 }, { s * 0.74, 1.24, -0.62 }, 1)
        bar(nil, P, blue, 0.035, { s * 0.52, 0.56, -1.5 }, { s * 0.52, 0.86, -1.5 }, 0.035, 12)
        bar(nil, P, red, 0.036, { s * 0.52, 0.86, -1.5 }, { s * 0.52, 0.9, -1.5 }, 0.02, 12)
      end
      pipe(nil, 0.021, { -0.74, 1.24, -0.62 }, { 0.74, 1.24, -0.62 })
      pipe(nil, 0.021, { -0.74, 1.02, -1.6 }, { 0.74, 1.02, -1.6 }, 1)
      pipe(nil, 0.018, { -0.74, 0.82, -2.3 }, { 0.74, 0.82, -2.3 }, 2)
      bx(nil, P, "#8d939b", 1.12, 0.09, 0.56, 0, 0.86, -1.16, 0.42)
      bx(nil, P, "#5d626a", 1, 0.012, 0.44, 0, 0.907, -1.137, 0.42)
      for _, s in { -1, 1 } do
        local function f(_, c, r, h, up)
          local g = THREE.CylinderGeometry.new(r, r, h, 20)
          g:rotateX(0.42)
          g:translate(s * 0.26, 0.905 + up, -1.137 + up * 0.45)
          table.insert(P, (colored(nil, g, c)))
        end
        f(nil, "#101114", 0.2, 0.03, 0)
        f(nil, blue, 0.175, 0.034, 0.003)
        f(nil, "#101114", 0.06, 0.05, 0.004)
        do
          for i = 0, 5 do
            local g = THREE.BoxGeometry.new(0.03, 0.04, 0.17)
            g:translate(0, 0, 0.09)
            g:rotateY(i / 6 * math.pi * 2)
            g:rotateX(0.42)
            g:translate(s * 0.26, 0.909, -1.135)
            table.insert(P, (colored(nil, g, "#16307c")))
          end
        end
      end
      bx(nil, P, blue, 1.4, 0.03, 0.4, 0, 0.9, -1.98, -0.32)
      bx(nil, P, "#d9a03a", 1.24, 0.032, 0.25, 0, 0.902, -1.98, -0.32)
      bx(nil, P, K, 0.86, 0.018, 0.4, 0, top(nil, 1.72) + 0.004, 1.72, 0.1)
      bx(nil, P, "#2a2d33", 0.76, 0.02, 0.31, 0, top(nil, 1.72) + 0.006, 1.72, 0.1)
      bar(nil, P, chrome, 0.042, { -0.3, top(nil, 1.72) + 0.005, 1.72 }, { 0.3, top(nil, 1.72) + 0.005, 1.72 }, 0.042, 12)
      bar(nil, P, blue, 0.047, { -0.06, top(nil, 1.72) + 0.005, 1.72 }, { 0.06, top(nil, 1.72) + 0.005, 1.72 }, 0.047, 12)
      bar(nil, P, red, 0.026, { -0.34, top(nil, 1.61) + 0.008, 1.61 }, { 0.34, top(nil, 1.61) + 0.008, 1.61 }, 0.026, 8)
      for _, s in { -1, 1 } do
        bx(nil, P, K, 0.018, 0.014, 0.82, s * 0.79, top(nil, 1.8) - 0.012, 1.8, 0.11)
      end
      local R_ = rng(nil, 909)
      local sweets = { "#d3161f", "#1d6fe0", "#1f9a3c", "#f07a18", "#7a3f1c", "#f8f4e8" }
      do
        for i = 0, 59 do
          local x = 0
          local z = 0
          do
            for t = 0, 8 do
              x = R_:range(-0.72, 0.72)
              z = R_:range(1.47, 2.2)
              if math.abs(x) > 0.48 then
                break
              end
            end
          end
          if math.abs(x) <= 0.48 then
            continue
          end
          egg(nil, P, sweets[i % 6 + 1], 0.05, 0.02, 0.05, x, top(nil, z) - 0.004 - (if math.abs(x) > 0.6 then 0.012 else 0), z, 0.1, 10)
          egg(nil, P, "#ffffff", 0.014, 0.006, 0.01, x - 0.014, top(nil, z) + 0.012 - (if math.abs(x) > 0.6 then 0.012 else 0), z - 0.012, 0.1, 6)
        end
      end
      for _, y in { 0.63, 0.7, 0.79 } do
        bx(nil, P, chrome, 0.92, 0.024, 0.05, 0, y, 2.497)
      end
      cyl(nil, P, chrome, 0.075, 0.16, -0.24, 0.72, 2.5, "z", 20)
      cyl(nil, P, "#0b0b0d", 0.058, 0.165, -0.24, 0.72, 2.502, "z", 20)
      for _, y in { 0.29, 0.36 } do
        bx(nil, P, "#8d949d", 0.98, 0.016, 0.05, 0, y, 2.52)
      end
      bx(nil, P, "#d8262a", 0.42, 0.12, 0.012, 0, 0.43, 2.535)
      bx(nil, P, "#d8262a", 0.42, 0.12, 0.012, 0, 0.33, -2.655)
      bx(nil, P, K, 1.6, 0.05, 0.2, 0, 0.19, 2.42)
      bx(nil, P, red, 1.6, 0.02, 0.012, 0, 0.19, 2.526)
      for _, s in { -1, 1 } do
        bx(nil, P, K, 0.04, 0.1, 0.24, s * 0.8, 0.21, 2.4)
      end
      bx(nil, P, K, 1.36, 0.02, 0.2, 0, 1.578, -0.36, -0.1)
      for _, s in { -1, 1 } do
        bx(nil, P, K, 0.02, 0.05, 0.14, s * 0.6, 1.56, -0.34)
      end
      bar(nil, P, SIL, 0.06, { -0.62, 0.24, -1.9 }, { -0.62, 0.26, -2.62 }, 0.066, 18)
      bar(nil, P, "#0b0b0d", 0.05, { -0.62, 0.26, -2.6 }, { -0.62, 0.26, -2.635 }, 0.05, 18)
    elseif kind == "palm" then
      truck(nil, P, add_, color, { L = 2.5, w = 0.89, nose = 1, hood = 1.1, belt = 1.12, roof = 1.71, A = 1.32, R0 = 0.72, cab = 0.06, ax = 1.52, r = 0.36, posts = { 0.24 }, steel = "#9aa0a8" })
      palms(nil, P, 0.89, 2.5, 0.01, 1.1)
      for _, s in { -1, 1 } do
        for _, z in { 1, -0.4, -1.95 } do
          bx(nil, P, "#7a5a3c", 0.02, 0.13, 0.5, s * 0.885, 0.52, z)
        end
      end
    elseif kind == "redbike" then
      underbone(nil, P, F, add_, color, { k = "#ffffff", rim = "#e0b84a", spring = "#ffd21f", loud = "#e0b84a" })
      for _, m in { -1, 1 } do
        bx(nil, P, "#ffd21f", 0.008, 0.02, 0.36, m * 0.131, 0.585, -0.32, 0.1)
        cyl(nil, P, "#c9ced6", 0.11, 0.006, m * 0.05, 0.3, 0.68, "x", 18)
      end
      quad(nil, P, "#26384a", { -0.085, 1.035, 0.5 }, { 0.085, 1.035, 0.5 }, { 0.06, 1.16, 0.41 }, { -0.06, 1.16, 0.41 }, 0, 1, 1, 0.01)
      bx(nil, P, color, 0.16, 0.02, 0.12, 0, 0.885, -0.9, -0.5)
    elseif kind == "van" then
      local L = 2.5
      local w = 0.93
      local V = { { flank(nil, -L, 0.4, 1.12, w * 0.965, 0.7) }, { flank(nil, -L + 0.1, 0.34, 1.15, w, 0.7) }, { flank(nil, 1.9, 0.34, 1.15, w, 0.7) }, { flank(nil, 2.24, 0.34, 1.1, w * 0.98, 0.9) }, { flank(nil, 2.43, 0.36, 1, w * 0.93, 1) }, ({ flank(nil, L, 0.42, 0.86, w * 0.85, 1) }) }
      skin(nil, P, color, V)
      bx(nil, P, "#22252a", 2 * w - 0.24, 0.3, 4.6, 0, 0.55, 0)
      cabin(nil, P, color, { A = 2.14, D = -L + 0.07, R0 = 1.42, R1 = -L + 0.2, roof = 2.13, posts = { 0.98, -0.3, -1.45 }, post = color, cw = 0.16 }, w - 0.045, w * 0.86, 1.13, 1.12)
      patch(nil, P, "#c8202a", V, 2.5, 2.95, -L + 0.01, 2.43, 0.006)
      patch(nil, P, "#ffffff", V, 2.36, 2.44, -L + 0.01, 2.43, 0.006)
      front(nil, P, K, L, { { 0, 0.79 }, { w * 0.5, 0.79 }, { w * 0.46, 0.66 }, { 0, 0.66 } })
      do
        for i = 0, 2 do
          bx(nil, P, SIL, w * 0.9, 0.014, 0.014, 0, 0.69 + i * 0.036, L + 0.01)
        end
      end
      front(nil, P, K, L, { { w * 0.53, 0.64 }, { w * 0.83, 0.64 }, { w * 0.79, 0.81 }, { w * 0.52, 0.81 } })
      front(nil, P, LAMP, L + 0.007, { { w * 0.55, 0.66 }, { w * 0.81, 0.66 }, { w * 0.78, 0.795 }, { w * 0.54, 0.795 } })
      patch(nil, P, LAMP, V, 2, 2.8, L - 0.16, L - 0.002, 0.007)
      patch(nil, P, AMBER, V, 1.7, 2, L - 0.16, L - 0.002, 0.008)
      bx(nil, P, "#2a2c30", 1.7, 0.2, 0.14, 0, 0.47, L - 0.02)
      bx(nil, P, "#2a2c30", 1.84, 0.2, 0.14, 0, 0.47, -L - 0.01)
      bx(nil, P, PLATE, 0.44, 0.12, 0.012, 0, 0.5, L + 0.056)
      bx(nil, P, PLATE, 0.44, 0.12, 0.012, 0, 0.72, -L - 0.012)
      bx(nil, P, K, 0.012, 0.66, 0.012, 0, 0.9, -L - 0.004)
      bx(nil, P, K, 0.16, 0.035, 0.03, 0.14, 0.98, -L - 0.01)
      for _, s in { -1, 1 } do
        bx(nil, P, "#7c0d12", 0.13, 0.44, 0.04, s * w * 0.87, 0.96, -L - 0.005)
        bx(nil, P, RED, 0.1, 0.18, 0.02, s * w * 0.87, 1.06, -L - 0.024)
        bx(nil, P, AMBER, 0.1, 0.08, 0.02, s * w * 0.87, 0.91, -L - 0.024)
        bx(nil, P, "#fff1ea", 0.1, 0.08, 0.02, s * w * 0.87, 0.81, -L - 0.024)
        bx(nil, P, K, 0.1, 0.03, 0.05, s * (w + 0.02), 1.2, 1.9)
        lump(nil, P, K, 0.16, 0.27, 0.1, s * (w + 0.11), 1.32, 1.92)
        bx(nil, P, "#8fa0ae", 0.12, 0.2, 0.01, s * (w + 0.11), 1.32, 1.865)
        for _, z in { 1.86, 0.96, -0.28 } do
          bx(nil, P, K, 0.014, 0.62, 0.012, s * (w - 0.004), 0.74, z)
        end
        bx(nil, P, K, 0.02, 0.03, 1.5, s * (w - 0.006), 1, -1.05)
        for _, z in { 1.1, -0.14 } do
          bx(nil, P, K, 0.03, 0.035, 0.18, s * (w + 0.002), 0.93, z)
        end
        bx(nil, P, K, 0.06, 0.08, 2.3, s * (w - 0.04), 0.35, 0)
        for _, z in { 1.6, -1.6 } do
          cyl(nil, P, K, 0.4, 0.05, s * (w - 0.025), 0.4, z, "x", 28)
          arch(nil, P, color, s * (w - 0.014), 0.4, z, 0.39, 0.06, 0.036)
          add_(nil, steel(nil, 0.36, 0.24, "#c9ced6"), s * (w - 0.1), 0.36, z)
        end
        bar(nil, P, K, 0.012, { s * 0.08, 1.16, 2.18 }, { s * 0.08 + 0.42, 1.2, 2.13 })
      end
      for _, z in { -1.9, -1.2, -0.5, 0.2, 0.9 } do
        bx(nil, P, "#dfe2e5", 1.3, 0.016, 0.06, 0, 2.15, z)
      end
      bx(nil, P, "#e9ebee", 0.7, 0.07, 0.6, 0, 2.17, -0.85)
    elseif kind == "tuner" then
      local k = "#15161a"
      local gold = "#d9a93a"
      local o = {
        L = 2.06,
        w = 0.86,
        nose = 0.72,
        hood = 0.86,
        belt = 0.88,
        boot = 0.92,
        roof = 1.33,
        A = 1,
        R0 = 0.2,
        R1 = -0.95,
        D = -1.74,
        ax = 1.28,
        r = 0.32,
        cw = 0.22,
        taper2 = { 0.88, 0.95, 0.99 },
        rim = { gold, 0.76, 5, 0.06, "#1a1512" }
      }
      local L = o.L
      local w = o.w
      car(nil, P, add_, color, o)
      local B = o.B
      local xe = w * 0.88
      do
        local hm = add(o.hood, o.nose) / 2 + 0.03
        quad(nil, P, k, { -0.5, add(o.hood, 0.012), 1.1 }, { 0.5, add(o.hood, 0.012), 1.1 }, { 0.5, hm + 0.02, o.ax }, { -0.5, hm + 0.02, o.ax }, 0, 1, 0)
        quad(nil, P, k, { -0.5, hm + 0.02, o.ax }, { 0.5, hm + 0.02, o.ax }, { 0.45, o.nose + 0.022, (L or nan) - 0.42 }, { -0.45, o.nose + 0.022, (L or nan) - 0.42 }, 0, 1, 0)
        bx(nil, P, "#2a2c32", 0.42, 0.05, 0.3, 0, hm + 0.03, 1.3, 0.13)
        bx(nil, P, "#050506", 0.34, 0.034, 0.02, 0, hm + 0.036, 1.45, 0.13)
      end
      patch(nil, P, k, B, 2.6, 3.95, (L or nan) - 0.4, (L or nan) - 0.002, 0.004)
      patch(nil, P, "#fff3cf", B, 2.85, 3.5, (L or nan) - 0.34, (L or nan) - 0.002, 0.009)
      front(nil, P, k, L, { { w * 0.46, 0.43 }, { xe - 0.02, 0.43 }, { xe - 0.05, 0.525 }, { w * 0.4, 0.525 } })
      front(nil, P, "#fff3cf", (L or nan) + 0.007, { { w * 0.52, 0.445 }, { xe - 0.035, 0.45 }, { xe - 0.05, 0.5 }, { w * 0.46, 0.495 } })
      front(nil, P, k, L, { { 0, 0.5 }, { w * 0.38, 0.5 }, { w * 0.5, 0.27 }, { 0, 0.27 } })
      for _, y in { 0.33, 0.39, 0.45 } do
        bx(nil, P, "#33363c", w * 0.84, 0.012, 0.012, 0, y, (L or nan) + 0.01)
      end
      front(nil, P, k, L, { { w * 0.6, 0.38 }, { w * 0.82, 0.38 }, { w * 0.78, 0.27 }, { w * 0.64, 0.27 } })
      for _, s in { -1, 1 } do
        cyl(nil, P, "#ffd86b", 0.04, 0.02, s * w * 0.72, 0.325, (L or nan) + 0.012, "z", 14)
      end
      bx(nil, P, k, w * 1.8, 0.025, 0.24, 0, 0.215, (L or nan) - 0.03)
      bx(nil, P, color, w * 1.8, 0.012, 0.012, 0, 0.215, (L or nan) + 0.092)
      bx(nil, P, "#f4f4f0", 0.42, 0.11, 0.012, 0, 0.42, (L or nan) + 0.02)
      patch(nil, P, "#5a0c10", B, 2.5, 3.9, -L + 0.002, -L + 0.22, 0.004)
      front(nil, P, "#15161a", -L, { { w * 0.42, 0.62 }, { xe - 0.01, 0.62 }, { xe - 0.04, 0.8 }, { w * 0.38, 0.8 } }, -1)
      front(nil, P, k, -L, { { 0, 0.42 }, { w * 0.7, 0.42 }, { w * 0.78, 0.33 }, { 0, 0.33 } }, -1)
      bx(nil, P, k, w * 1.5, 0.12, 0.12, 0, 0.27, -L + 0.03)
      do
        for i = -2, 2 do
          bx(nil, P, "#33363c", 0.016, 0.13, 0.1, i * 0.15, 0.27, -L - 0.03)
        end
      end
      bx(nil, P, "#f4f4f0", 0.42, 0.11, 0.012, 0, 0.55, -L - 0.01)
      for _, s in { -1, 1 } do
        for _, x in { 0.46, 0.66 } do
          cyl(nil, P, "#e11d1d", 0.068, 0.03, s * x, 0.71, -L - 0.006, "z", 20)
          cyl(nil, P, "#ff8a7a", 0.028, 0.036, s * x, 0.71, -L - 0.006, "z", 14)
        end
        cyl(nil, P, "#d8dce2", 0.06, 0.2, s * 0.5, 0.27, -L - 0.02, "z", 18)
        cyl(nil, P, "#0c0c0e", 0.047, 0.21, s * 0.5, 0.27, -L - 0.022, "z", 16)
        bx(nil, P, k, 0.1, 0.045, 1.86, s * (w - 0.015), 0.17, 0)
        bx(nil, P, k, 0.02, 0.1, 0.14, s * (w + 0.02), 0.21, -0.9)
        bx(nil, P, k, 0.03, 0.3, 0.1, s * 0.5, 1.04, -1.86, -0.25)
        quad(nil, P, color, { s * 0.86, 1.1, -1.66 }, { s * 0.86, 1.28, -1.72 }, { s * 0.86, 1.3, -2.1 }, { s * 0.86, 1.12, -2.1 }, s, 0, 0, 0.025)
        for _, z in { 1.28, -1.28 } do
          cyl(nil, P, "#9aa0a8", 0.15, 0.02, s * 0.76, 0.32, z, "x", 18)
        end
      end
      bx(nil, P, k, 1.7, 0.028, 0.3, 0, 1.2, -1.9, 0.1)
      bx(nil, P, k, 1.7, 0.04, 0.02, 0, 1.23, -2.05)
      bx(nil, P, k, 1.1, 0.025, 0.2, 0, 1.335, -1.02, 0.12)
    elseif kind == "chengA" or kind == "chengB" then
      local red = kind == "chengA"
      local k = "#15161a"
      local sil = "#cfd4db"
      local acc = if red then "#f2f3f5" else "#d9a93a"
      local rimC = if red then "#e3e7ec" else "#d9a93a"
      prof(nil, P, color, { { 0.3, 0.4 }, { 0.44, 0.38 }, { 0.5, 0.52 }, { 0.47, 0.86 }, { 0.4, 0.95 }, { 0.35, 0.92 }, { 0.37, 0.66 } }, 0.27, 0, 0.02)
      prof(nil, P, acc, { { 0.452, 0.5 }, { 0.478, 0.5 }, { 0.455, 0.8 }, { 0.43, 0.8 } }, 0.276)
      prof(nil, P, color, { { 0.38, 0.48 }, { 0.38, 0.66 }, { 0.12, 0.53 }, { -0.06, 0.52 }, { -0.06, 0.4 }, { 0.2, 0.38 } }, 0.13, 0, 0.015)
      prof(nil, P, color, { { 0.05, 0.48 }, { 0.06, 0.61 }, { -0.4, 0.655 }, { -0.86, 0.775 }, { -0.9, 0.735 }, { -0.52, 0.56 }, { -0.2, 0.47 } }, 0.2, 0, 0.02)
      for _, m in { -1, 1 } do
        prof(nil, P, acc, { { 0, 0.555 }, { 0, 0.575 }, { -0.42, 0.62 }, { -0.8, 0.735 }, { -0.42, 0.595 } }, 0.006, m * 0.101)
      end
      prof(nil, P, k, { { 0.08, 0.612 }, { 0.03, 0.648 }, { -0.36, 0.69 }, { -0.78, 0.785 }, { -0.82, 0.765 }, { -0.38, 0.655 } }, 0.2, 0, 0.012)
      bx(nil, P, "#3a3d43", 0.19, 0.17, 0.27, 0, 0.32, -0.02)
      cyl(nil, P, sil, 0.075, 0.23, 0, 0.32, -0.05, "x", 14)
      bar(nil, P, sil, 0.052, { 0, 0.34, 0.08 }, { 0, 0.37, 0.27 }, 0.047, 12)
      do
        for i = 0, 3 do
          bar(nil, P, k, 0.06, { 0, 0.348 + i * 0.006, 0.12 + i * 0.04 }, { 0, 0.35 + i * 0.006, 0.13 + i * 0.04 }, 0.06, 12)
        end
      end
      for _, m in { -1, 1 } do
        bar(nil, F, sil, 0.016, { m * 0.062, 0.6, 0.555 }, { m * 0.062, 0.3, 0.68 })
        bar(nil, P, k, 0.021, { m * 0.062, 0.84, 0.455 }, { m * 0.062, 0.52, 0.588 })
        bar(nil, P, k, 0.015, { m * 0.07, 0.32, -0.12 }, { m * 0.075, 0.3, -0.58 })
        bar(nil, P, sil, 0.011, { m * 0.108, 0.6, -0.44 }, { m * 0.095, 0.32, -0.55 })
        do
          for i = 0, 5 do
            local t = 0.14 + i * 0.1
            bar(nil, P, if red then "#ffd21f" else "#c81420", 0.024, { m * (0.108 - 0.013 * t), 0.6 - 0.28 * t, -0.44 - 0.11 * t }, { m * (0.108 - 0.013 * (t + 0.05)), 0.6 - 0.28 * (t + 0.05), -0.44 - 0.11 * (t + 0.05) })
          end
        end
        bar(nil, P, k, 0.013, { 0, 0.975, 0.38 }, { m * 0.24, 0.965, 0.31 })
        bar(nil, P, k, 0.018, { m * 0.19, 0.967, 0.325 }, { m * 0.3, 0.96, 0.29 })
        bar(nil, P, rimC, 0.007, { m * 0.2, 0.985, 0.37 }, { m * 0.29, 0.98, 0.345 })
        bar(nil, P, k, 0.005, { m * 0.17, 0.97, 0.34 }, { m * 0.215, 1.07, 0.35 })
        do
          local g = THREE.CylinderGeometry.new(0.034, 0.034, 0.012, 14)
          g:rotateX(math.pi / 2)
          g:translate(m * 0.222, 1.09, 0.35)
          table.insert(P, (colored(nil, g, k)))
        end
        bar(nil, P, sil, 0.011, { m * 0.09, 0.27, 0 }, { m * 0.21, 0.27, 0.02 })
        bx(nil, P, "#ff9a2a", 0.05, 0.025, 0.03, m * 0.12, 0.72, -0.83)
      end
      prof(nil, P, color, { { 0.3, 0.92 }, { 0.44, 0.9 }, { 0.54, 0.96 }, { 0.5, 1.02 }, { 0.36, 1.03 } }, 0.2, 0, 0.02)
      bx(nil, P, "#f4f8ff", 0.13, 0.055, 0.04, 0, 0.962, 0.53, -0.4)
      bx(nil, P, k, 0.11, 0.02, 0.09, 0, 1.035, 0.4)
      prof(nil, F, color, { { 0.5, 0.585 }, { 0.62, 0.628 }, { 0.76, 0.62 }, { 0.9, 0.55 }, { 0.76, 0.605 }, { 0.62, 0.612 } }, 0.07, 0, 0.004)
      cyl(nil, P, sil, 0.1, 0.006, 0.05, 0.3, 0.68, "x", 18)
      cyl(nil, P, sil, 0.085, 0.006, 0.06, 0.3, -0.58, "x", 18)
      bar(nil, P, sil, 0.018, { -0.05, 0.31, 0.27 }, { -0.11, 0.21, 0.12 })
      bar(nil, P, sil, 0.018, { -0.11, 0.21, 0.12 }, { -0.13, 0.25, -0.22 })
      bar(nil, P, sil, 0.024, { -0.13, 0.25, -0.22 }, { -0.15, 0.42, -0.78 }, 0.046, 14)
      bar(nil, P, k, 0.034, { -0.15, 0.42, -0.779 }, { -0.1503, 0.4215, -0.785 }, 0.034, 12)
      bx(nil, P, "#e01818", 0.11, 0.035, 0.03, 0, 0.745, -0.9)
      bx(nil, P, "#f4f4f0", 0.15, 0.1, 0.008, 0, 0.62, -0.87, 0.45)
      for _, z in { 0.68, -0.58 } do
        add_(nil, wire(nil, 0.3, rimC), 0, 0.3, z)
      end
      raise = 0.035
    elseif kind == "filano" or kind == "giorno" then
      local gi = kind == "giorno"
      local k = "#1b1c20"
      local gr = if gi then "#4a4338" else "#34373d"
      local sil = "#dfe3e8"
      local tan = if gi then "#3b2c22" else "#7d5138"
      local T_ = R.map((if gi then { { 0.05, 0.1, 0.14, 0.33, 0.46, 0.6, 0.67 }, { -0.1, 0.15, 0.192, 0.33, 0.47, 0.63, 0.71 }, { -0.42, 0.14, 0.212, 0.4, 0.53, 0.68, 0.75 }, { -0.68, 0.1, 0.165, 0.5, 0.6, 0.71, 0.775 }, { -0.9, 0.04, 0.075, 0.62, 0.67, 0.735, 0.765 } } else { { 0.05, 0.09, 0.125, 0.33, 0.48, 0.61, 0.67 }, { -0.1, 0.13, 0.178, 0.34, 0.5, 0.64, 0.71 }, { -0.42, 0.12, 0.204, 0.43, 0.555, 0.69, 0.75 }, { -0.7, 0.085, 0.15, 0.54, 0.64, 0.73, 0.78 }, { -0.94, 0.03, 0.06, 0.665, 0.7, 0.755, 0.78 } }), function(_, _p23)
        local z, a, b, y0, y1, y2, y3 = _p23[1], _p23[2], _p23[3], _p23[4], _p23[5], _p23[6], _p23[7]
        return { z, { { a, y0 }, { b, y1 }, { b - 0.008, y2 }, { a * 0.8, y3 } } }
      end)
      skin(nil, P, color, T_, "z", 3, 1, 4)
      if gi then
        patch(nil, P, "#f7f1df", T_, 2.3, 2.62, -0.62, -0.2, 0.006)
        patch(nil, P, "#f7f1df", T_, 2.12, 2.18, -0.66, -0.06, 0.006)
      else
        patch(nil, P, sil, T_, 2.72, 2.82, -0.86, 0.02, 0.006)
        patch(nil, P, sil, T_, 1.96, 2.04, -0.7, -0.1, 0.006)
      end
      do
        for i = 0, 3 do
          patch(nil, P, k, T_, 1.25 + i * 0.14, 1.31 + i * 0.14, -0.34, -0.16, 0.006)
        end
      end
      local S_ = R.map(({ { 0.24, 0.15, 0.315, 0.36, 0.395 }, { 0.36, 0.195, 0.36, 0.415, 0.465 }, { 0.5, 0.222, 0.395, 0.46, 0.522 }, { 0.66, 0.215, 0.4, 0.465, 0.53 }, { 0.8, 0.175, 0.385, 0.45, 0.503 }, { 0.93, 0.1, 0.365, 0.41, 0.45 } }), function(_, _p24)
        local y, x, a, b, d = _p24[1], _p24[2], _p24[3], _p24[4], _p24[5]
        return { y, { { x, a }, { x - 0.018, b }, { 0.06, d } } }
      end)
      skin(nil, P, color, S_, "y", 1, 1, 3)
      skin(nil, P, gr, R.dyn(S_, "map", function(_, _p25)
        local y, q = _p25[1], _p25[2]
        return { y, { { q[1][1] - 0.004, q[1][2] - 0.002 }, { q[1][1], q[1][2] }, { q[3][1], q[3][2] } } }
      end), "y", 0, 0, 0)
      bx(nil, P, k, 0.2, 0.16, 0.03, 0, 0.72, 0.385, 0.06)
      bx(nil, P, "#5d626a", 0.06, 0.02, 0.05, 0, 0.84, 0.36)
      patch(nil, P, sil, S_, 1.92, 2.04, 0.3, 0.92, 0.006, 0, "y")
      local H = { { 0.24, { { 0.045, 0.975 }, { 0.06, 1 }, { 0.04, 1.02 } } }, { 0.36, { { 0.08, 0.95 }, { 0.125, 1 }, { 0.065, 1.055 } } }, { 0.48, { { 0.08, 0.925 }, { 0.135, 0.985 }, { 0.075, 1.055 } } }, { 0.56, { { 0.06, 0.92 }, { 0.105, 0.98 }, { 0.06, 1.035 } } } }
      skin(nil, P, color, H, "z", 2, 1, 3)
      if gi then
        cyl(nil, P, sil, 0.084, 0.04, 0, 0.985, 0.558, "z", 24)
        cyl(nil, P, "#fffdf0", 0.07, 0.046, 0, 0.985, 0.56, "z", 24)
        cyl(nil, P, "#d8e4ee", 0.03, 0.05, 0, 0.985, 0.561, "z", 16)
      else
        front(nil, P, sil, 0.56, { { 0, 0.925 }, { 0.07, 0.925 }, { 0.112, 0.98 }, { 0.07, 1.035 } })
        front(nil, P, sil, 0.56, { { 0, 0.925 }, { 0.03, 0.925 }, { 0.07, 1.035 }, { 0, 1.035 } })
        front(nil, P, "#fffdf0", 0.567, { { 0, 0.938 }, { 0.064, 0.938 }, { 0.098, 0.98 }, { 0.062, 1.022 } })
        front(nil, P, "#fffdf0", 0.567, { { 0, 0.938 }, { 0.03, 0.938 }, { 0.062, 1.022 }, { 0, 1.022 } })
      end
      bx(nil, P, k, 0.13, 0.014, 0.09, 0, 1.062, 0.39, 0.15)
      bx(nil, P, "#9fd0e8", 0.09, 0.006, 0.055, 0, 1.071, 0.388, 0.15)
      guard(nil, F, color, 0.25, 0.03, 0.085, 0.24, 0.66, 0.35, 2.7)
      bx(nil, F, sil, 0.03, 0.012, 0.16, 0, 0.528, 0.66)
      bx(nil, P, color, 0.36, 0.07, 0.4, 0, 0.213, 0.13)
      for _, s in { -1, 1 } do
        quad(nil, P, color, { s * 0.18, 0.248, -0.07 }, { s * 0.18, 0.248, 0.33 }, { s * 0.15, 0.3, 0.35 }, { s * 0.15, 0.33, -0.1 }, s, 1, 0, 0.02)
      end
      bx(nil, P, k, 0.3, 0.014, 0.37, 0, 0.255, 0.13)
      for _, x in { -0.1, -0.05, 0, 0.05, 0.1 } do
        bx(nil, P, gr, 0.014, 0.008, 0.34, x, 0.264, 0.13)
      end
      local Z = { { 0.05, { { 0.07, 0.69 }, { 0.08, 0.71 }, { 0.055, 0.728 } } }, { -0.04, { { 0.125, 0.702 }, { 0.142, 0.742 }, { 0.1, 0.772 } } }, { -0.34, { { 0.14, 0.734 }, { 0.156, 0.772 }, { 0.11, 0.8 } } }, { -0.4, { { 0.14, 0.742 }, { 0.156, 0.788 }, { 0.11, 0.823 } } }, { -0.68, { { 0.11, 0.772 }, { 0.126, 0.81 }, { 0.088, 0.84 } } }, { -0.77, { { 0.06, 0.78 }, { 0.07, 0.8 }, { 0.05, 0.818 } } } }
      skin(nil, P, k, Z, "z", 3, 1, 1)
      skin(nil, P, tan, Z, "z", 0, 2, 3)
      patch(nil, P, "#e9dcc4", Z, 2, 2.1, -0.72, 0, 0.004)
      for _, m in { -1, 1 } do
        line(nil, P, sil, 0.012, { { m * 0.12, 0.78, -0.62 }, { m * 0.13, 0.855, -0.76 }, { m * 0.09, 0.875, -0.9 }, { 0, 0.878, -0.92 } })
        if gi then
          cyl(nil, P, sil, 0.036, 0.02, m * 0.135, 0.735, 0.487, "z", 16)
          cyl(nil, P, "#ff9a2a", 0.028, 0.026, m * 0.135, 0.735, 0.489, "z", 14)
        else
          quad(nil, P, "#ff9a2a", { m * 0.115, 0.68, 0.512 }, { m * 0.15, 0.7, 0.494 }, { m * 0.14, 0.79, 0.478 }, { m * 0.105, 0.78, 0.49 }, m * 0.4, 0, 1, 0.014)
        end
        bx(nil, P, "#ff9a2a", 0.06, 0.03, 0.035, m * 0.095, 0.66, -0.875)
        bar(nil, P, k, 0.013, { m * 0.08, 1, 0.35 }, { m * 0.25, 1.025, 0.305 })
        bar(nil, P, k, 0.02, { m * 0.2, 1.017, 0.318 }, { m * 0.32, 1.032, 0.285 })
        bar(nil, P, sil, 0.022, { m * 0.32, 1.032, 0.285 }, { m * 0.33, 1.033, 0.282 })
        bar(nil, P, sil, 0.0065, { m * 0.18, 1.01, 0.375 }, { m * 0.3, 1.02, 0.335 })
        bar(nil, P, sil, 0.006, { m * 0.17, 1.02, 0.335 }, { m * 0.24, 1.17, 0.345 })
        if gi then
          cyl(nil, P, sil, 0.05, 0.02, m * 0.265, 1.2, 0.348, "z", 20)
          cyl(nil, P, "#aebfce", 0.042, 0.006, m * 0.265, 1.2, 0.335, "z", 18)
        else
          lump(nil, P, sil, 0.105, 0.075, 0.02, m * 0.265, 1.195, 0.348)
          bx(nil, P, "#aebfce", 0.084, 0.054, 0.006, m * 0.265, 1.195, 0.336)
        end
        bar(nil, F, gr, 0.02, { m * 0.072, 0.5, 0.52 }, { m * 0.072, 0.24, 0.66 })
        bar(nil, P, sil, 0.015, { m * 0.125, 0.5, -0.56 }, { m * 0.125, 0.27, -0.6 }, 0.015)
        do
          for i = 0, 3 do
            bar(nil, P, sil, 0.028, { m * 0.125, 0.47 - i * 0.045, -0.565 - i * 0.008 }, { m * 0.125, 0.448 - i * 0.045, -0.569 - i * 0.008 }, 0.028, 10)
          end
        end
      end
      if gi then
        for _, y in { 0.52, 0.55, 0.58 } do
          bx(nil, P, k, 0.11, 0.012, 0.012, 0, y, 0.53)
        end
        line(nil, P, sil, 0.009, { { -0.13, 0.66, 0.497 }, { -0.055, 0.64, 0.535 }, { 0.055, 0.64, 0.535 }, { 0.13, 0.66, 0.497 } })
      else
        line(nil, P, sil, 0.011, { { 0, 0.3, 0.435 }, { 0, 0.5, 0.53 }, { 0, 0.66, 0.537 }, { 0, 0.8, 0.51 }, { 0, 0.93, 0.456 } })
        bx(nil, P, sil, 0.06, 0.06, 0.012, 0, 0.62, 0.542)
        bx(nil, P, color, 0.04, 0.04, 0.014, 0, 0.62, 0.544)
      end
      patch(nil, P, "#d81c1c", T_, 2, 3, if gi then -0.898 else -0.938, if gi then -0.8 else -0.84, 0.006)
      bx(nil, P, "#d81c1c", if gi then 0.13 else 0.1, 0.05, 0.016, 0, if gi then 0.7 else 0.727, if gi then -0.905 else -0.945)
      bx(nil, P, k, 0.13, 0.2, 0.02, 0, 0.5, -0.85, 0.32)
      bx(nil, P, "#f4f4f0", 0.15, 0.1, 0.008, 0, 0.5, -0.866, 0.32)
      bx(nil, P, "#80868e", 0.1, 0.13, 0.4, 0.125, 0.25, -0.4)
      bx(nil, P, "#5d626a", 0.108, 0.05, 0.34, 0.125, 0.25, -0.4)
      cyl(nil, P, "#9aa1aa", 0.07, 0.124, 0.13, 0.25, -0.24, "x", 16)
      bx(nil, P, k, 0.2, 0.16, 0.3, 0, 0.29, -0.16)
      bar(nil, P, k, 0.045, { -0.15, 0.25, -0.24 }, { -0.165, 0.3, -0.76 }, 0.056, 14)
      bar(nil, P, sil, 0.056, { -0.155, 0.268, -0.42 }, { -0.161, 0.29, -0.64 }, 0.056, 14)
      bar(nil, P, gr, 0.03, { -0.165, 0.3, -0.75 }, { -0.166, 0.302, -0.785 }, 0.03, 12)
      bar(nil, P, sil, 0.006, { 0.1, 0.2, 0 }, { 0.19, 0.03, 0.03 })
      for _, z in { 0.66, -0.6 } do
        add_(nil, cast(nil, 0.24, 0.1, sil), 0, 0.24, z)
      end
      raise = 0.018
    elseif kind == "jeep" then
      local dk = "#2c3122"
      local g2 = "#3c4430"
      local w = 0.93
      local L = 2.06
      local B = { { flank(nil, -L, 0.66, 1.16, w * 0.98, 0.5) }, { flank(nil, 0.66, 0.66, 1.18, w, 0.5) }, { flank(nil, 0.68, 0.66, 1.34, w * 0.97, 0.5) }, { flank(nil, 1.9, 0.68, 1.3, w * 0.93, 0.5) }, ({ flank(nil, L, 0.7, 1.24, w * 0.9, 0.5) }) }
      skin(nil, P, color, B)
      bx(nil, P, dk, 1.5, 0.22, 4, 0, 0.62, 0)
      bx(nil, P, g2, 1.1, 0.016, 1, 0, 1.345, 1.35)
      cabin(nil, P, g2, { A = 0.72, D = -L + 0.04, R0 = 0.46, R1 = -L + 0.12, roof = 2, posts = { -0.5, -1.2 }, post = g2, cw = 0.25 }, w - 0.04, w * 0.88, 1.3, 1.14)
      for _, z in { -1.9, -1.2, -0.5, 0.2 } do
        bx(nil, P, dk, 1.56, 0.035, 0.05, 0, 2.02, z)
      end
      bx(nil, P, dk, 1.2, 0.36, 0.03, 0, 1, L + 0.006)
      do
        for i = 0, 6 do
          bx(nil, P, color, 0.06, 0.34, 0.03, -0.48 + i * 0.16, 1, L + 0.018)
        end
      end
      for _, m in { -1, 1 } do
        cyl(nil, P, dk, 0.125, 0.04, m * 0.72, 1.04, L + 0.01, "z", 20)
        cyl(nil, P, "#fff6cf", 0.105, 0.05, m * 0.72, 1.04, L + 0.014, "z", 20)
        bx(nil, P, AMBER, 0.12, 0.05, 0.03, m * 0.72, 0.86, L + 0.01)
        bx(nil, P, "#8a1414", 0.12, 0.16, 0.05, m * 0.82, 1, -L - 0.01)
        bx(nil, P, AMBER, 0.12, 0.05, 0.05, m * 0.82, 0.88, -L - 0.01)
        bx(nil, P, dk, 0.06, 0.03, 0.05, m * 0.95, 1.36, 0.6)
        lump(nil, P, dk, 0.15, 0.2, 0.08, m * 1.02, 1.44, 0.6)
        bx(nil, P, K, 0.014, 0.44, 0.012, m * (w - 0.002), 0.92, -0.42)
        bx(nil, P, K, 0.014, 0.44, 0.012, m * (w - 0.002), 0.92, 0.56)
        bx(nil, P, K, 0.03, 0.03, 0.14, m * (w + 0.004), 1.05, -0.3)
        bx(nil, P, dk, 0.16, 0.05, 1.3, m * 0.94, 0.56, 0.02)
        for _, z in { 1.38, -1.34 } do
          cyl(nil, P, K, 0.5, 0.06, m * (w - 0.03), 0.5, z, "x", 28)
          arch(nil, P, dk, m * (w + 0.02), 0.5, z, 0.49, 0.16, 0.05, 7, 0.05, math.pi - 0.05)
          add_(nil, steel(nil, 0.44, 0.28, color, "#22251b"), m * 0.84, 0.44, z)
        end
        bx(nil, P, "#8b1a1a", 0.09, 0.07, 0.05, m * 0.55, 0.62, L + 0.2)
      end
      bx(nil, P, dk, 1.84, 0.18, 0.12, 0, 0.62, 2.13)
      bx(nil, P, dk, 1.84, 0.18, 0.1, 0, 0.62, -2.1)
      cyl(nil, P, "#17181a", 0.42, 0.2, 0.3, 1.25, -2.18, "z", 24)
      cyl(nil, P, color, 0.24, 0.22, 0.3, 1.25, -2.18, "z", 20)
      cyl(nil, P, dk, 0.09, 0.24, 0.3, 1.25, -2.18, "z", 14)
      bx(nil, P, "#1c1e18", 0.02, 1.3, 0.02, -0.8, 2.3, -1.9)
      bx(nil, P, dk, 0.24, 0.34, 0.12, -0.6, 1, -2.13)
    elseif kind == "army" then
      local dk = "#2a2f21"
      local cv = "#59613f"
      bx(nil, P, dk, 1, 0.24, 6.6, 0, 0.86, -0.1)
      bx(nil, P, color, 2.08, 1, 1.7, 0, 1.6, 2.1)
      bx(nil, P, color, 2, 0.66, 1.5, 0, 2.36, 2.02)
      bx(nil, P, color, 1.9, 0.08, 1.5, 0, 2.72, 2)
      bx(nil, P, "#1b2420", 1.8, 0.56, 0.05, 0, 2.36, 2.8, -0.06)
      bx(nil, P, "#1b2420", 2.03, 0.46, 0.9, 0, 2.38, 2.05)
      bx(nil, P, color, 1.7, 0.72, 0.34, 0, 1.42, 3.05)
      bx(nil, P, dk, 1.3, 0.46, 0.04, 0, 1.42, 3.24)
      do
        for i = 0, 6 do
          bx(nil, P, color, 0.05, 0.42, 0.05, -0.54 + i * 0.18, 1.42, 3.25)
        end
      end
      bx(nil, P, dk, 2.16, 0.24, 0.2, 0, 0.86, 3.3)
      for _, m in { -1, 1 } do
        cyl(nil, P, "#fff6cf", 0.12, 0.05, m * 0.84, 1.3, 3.22, "z", 12)
        bx(nil, P, "#8a1414", 0.16, 0.14, 0.05, m * 0.9, 1.05, -3.44)
        bx(nil, P, dk, 0.06, 0.34, 0.18, m * 1.14, 2.2, 2.75)
      end
      bx(nil, P, color, 2.16, 0.5, 4.5, 0, 1.38, -1.14)
      bx(nil, P, cv, 2.14, 1.16, 4.44, 0, 2.18, -1.14)
      bx(nil, P, cv, 1.8, 0.16, 4.4, 0, 2.82, -1.14)
      for _, z in { -3.2, -2.2, -1.2, -0.2, 0.9 } do
        bx(nil, P, "#4b5335", 2.18, 1.2, 0.06, 0, 2.18, z)
      end
      bx(nil, P, "#14160f", 1.7, 1.1, 0.04, 0, 2.12, -3.37)
      for _, m in { -1, 1 } do
        arch(nil, P, dk, m * 0.98, 0.52, 2.05, 0.56, 0.24, 0.05, 7, 0.1, math.pi - 0.1)
        bx(nil, P, dk, 0.3, 0.05, 2.1, m * 0.95, 1.12, -2.12)
        bx(nil, P, K, 0.3, 0.34, 0.03, m * 0.95, 0.75, -3.32)
        bx(nil, P, dk, 0.3, 0.4, 0.9, m * 0.85, 0.72, 0.35)
        bx(nil, P, K, 0.02, 0.9, 0.02, m * 1.045, 1.6, 1.3)
        bx(nil, P, K, 0.03, 0.04, 0.16, m * 1.05, 1.75, 1.42)
        for _, z in { 2.05, -1.55, -2.7 } do
          add_(nil, steel(nil, 0.5, 0.32, color, dk), m * 0.92, 0.5, z)
        end
      end
    elseif kind == "bicycle" then
      local k = "#1b1c20"
      for _, _t26 in { { { 0, 0.33, -0.1 }, { 0, 0.82, -0.27 }, 0.016 }, { { 0, 0.33, -0.1 }, { 0, 0.72, 0.36 }, 0.018 }, { { 0, 0.62, -0.2 }, { 0, 0.82, 0.33 }, 0.016 }, { { 0, 0.64, 0.385 }, { 0, 0.98, 0.3 }, 0.018 } } do
        local a, b, r = _t26[1], _t26[2], _t26[3]
        bar(nil, P, color, r, a, b)
      end
      for _, m in { -1, 1 } do
        bar(nil, P, color, 0.011, { m * 0.05, 0.33, -0.12 }, { m * 0.055, 0.34, -0.52 })
        bar(nil, P, color, 0.009, { m * 0.02, 0.76, -0.25 }, { m * 0.055, 0.34, -0.52 })
        bar(nil, F, color, 0.012, { m * 0.05, 0.68, 0.38 }, { m * 0.05, 0.34, 0.55 })
        bar(nil, P, SIL, 0.01, { 0, 0.99, 0.3 }, { m * 0.22, 1.02, 0.26 })
        bar(nil, P, k, 0.016, { m * 0.22, 1.02, 0.26 }, { m * 0.28, 1, 0.14 })
        bar(nil, P, SIL, 0.012, { m * 0.07, 0.33, -0.1 }, { m * 0.075, 0.33 + m * 0.16, -0.06 })
        bx(nil, P, k, 0.09, 0.025, 0.07, m * 0.12, 0.33 + m * 0.16, -0.06)
        bar(nil, P, SIL, 0.007, { m * 0.09, 0.72, -0.72 }, { m * 0.055, 0.36, -0.53 })
      end
      cyl(nil, P, SIL, 0.085, 0.012, 0.06, 0.33, -0.1, "x", 20)
      bx(nil, P, k, 0.012, 0.014, 0.42, 0.06, 0.41, -0.31)
      bx(nil, P, k, 0.012, 0.014, 0.42, 0.06, 0.26, -0.31)
      guard(nil, P, color, 0.345, 0.02, 0.035, 0.34, -0.52, 1.2, 2)
      guard(nil, F, color, 0.345, 0.02, 0.035, 0.34, 0.55, 0.9, 1.5)
      skin(nil, P, k, { { -0.42, { { 0.07, 0.845 }, { 0.085, 0.865 }, { 0.07, 0.885 } } }, { -0.3, { { 0.06, 0.845 }, { 0.075, 0.865 }, { 0.05, 0.89 } } }, { -0.16, { { 0.02, 0.85 }, { 0.03, 0.865 }, { 0.02, 0.88 } } } }, "z", 3, 1, 3)
      bx(nil, P, k, 0.14, 0.015, 0.34, 0, 0.74, -0.56)
      for _, y in { 0.76, 0.84, 0.92 } do
        for _, s in { -1, 1 } do
          bx(nil, P, "#9aa0a8", 0.008, 0.008, 0.25, s * 0.16, y, 0.56)
        end
        for _, z in { 0.44, 0.68 } do
          bx(nil, P, "#9aa0a8", 0.32, 0.008, 0.008, 0, y, z)
        end
      end
      for _, x in { -0.16, -0.08, 0, 0.08, 0.16 } do
        for _, z in { 0.44, 0.68 } do
          bx(nil, P, "#9aa0a8", 0.006, 0.17, 0.006, x, 0.84, z)
        end
      end
      bx(nil, P, "#7d838b", 0.32, 0.008, 0.24, 0, 0.755, 0.56)
      bx(nil, P, "#d81c1c", 0.05, 0.05, 0.02, 0, 0.6, -0.86)
      for _, z in { 0.55, -0.52 } do
        add_(nil, wire(nil, 0.34, SIL), 0, 0.34, z)
      end
    else
      local red = "#6d1220"
      local blk = "#17181b"
      truck(nil, P, add_, color, { L = 2.46, w = 0.9, nose = 1, hood = 1.1, belt = 1.11, roof = 1.74, A = 1.5, R0 = 0.94, cab = -0.3, ax = 1.55, r = 0.38, posts = { 0.3 }, trim = "#8d949d", mirror = blk })
      bx(nil, P, red, 1.806, 0.25, 2.1, 0, 0.62, 0)
      bx(nil, P, red, 1.806, 0.25, 0.46, 0, 0.62, -2.22)
      bx(nil, P, "#e0b84a", 1.81, 0.02, 2.1, 0, 0.755, 0)
      bx(nil, P, "#e0b84a", 1.81, 0.02, 0.46, 0, 0.755, -2.22)
      local C_ = { { -2.455, { { 0.87, 1.08 }, { 0.84, 1.6 }, { 0.72, 1.71 } } }, { -0.36, { { 0.87, 1.08 }, { 0.84, 1.62 }, { 0.72, 1.735 } } } }
      skin(nil, P, color, C_)
      patch(nil, P, "#10161e", C_, 1.38, 1.9, -2.2, -1.46, 0.006)
      patch(nil, P, "#10161e", C_, 1.38, 1.9, -1.36, -0.55, 0.006)
      bx(nil, P, "#10161e", 1.3, 0.28, 0.016, 0, 1.43, -2.458)
      bx(nil, P, blk, 1.36, 0.05, 0.3, 0, 1.77, 0.55)
      for _, s in { -1, 1 } do
        bx(nil, P, blk, 0.06, 0.5, 0.06, s * 0.42, 0.78, 2.56)
        bar(nil, P, blk, 0.03, { s * 0.42, 1, 2.56 }, { s * 0.74, 0.9, 2.52 })
      end
      for _, y in { 0.7, 1 } do
        bar(nil, P, blk, 0.03, { -0.42, y, 2.56 }, { 0.42, y, 2.56 })
      end
      bar(nil, P, blk, 0.008, { 0.7, 1.7, -0.4 }, { 0.72, 2.55, -0.5 })
      bx(nil, P, red, 1.1, 0.014, 0.3, 0, 1.092, 1.75, 0.1)
    end
    if color == PAINT then
      local at_ = wheels[1]
      local function some(_, l, on)
        local q = R.filter(l, function(_, g) return painted(nil, g) == on end)
        return if #q ~= 0 then mergeGeometries(nil, q) else nil
      end
      for _, q in F do
        q:translate(0, -at_[3], -at_[4])
      end
      return { O = O or { bike = kind }, wheels = wheels, body = some(nil, P, false), paint = some(nil, P, true), front = some(nil, F, false), shield = some(nil, F, true) }
    end
    local W_ = R.map(wheels, function(_, _p27)
      local geo, x, y, z = _p27[1], _p27[2], _p27[3], _p27[4]
      return geo:clone():translate(x, y, z)
    end)
    local all = R.map(R.join_(true, P, true, F, true, W_), function(_, q) return q:clone() end)
    if (raise and raise ~= 0) then
      for _, q in R.join_(true, P, true, all) do
        q:translate(0, raise, 0)
      end
      for _, w in wheels do
        w[3] += raise
      end
    end
    local at = wheels[1]
    for _, q in F do
      q:translate(0, raise - at[3], -at[4])
    end
    return R.nul({ wheels = wheels, front = if #F ~= 0 then mergeGeometries(nil, F) else nil, body = mergeGeometries(nil, P), full = mergeGeometries(nil, all) }, "front")
  end
  painted = function(_, g) return not not T(g.paint) end
  local function sheet(self, list, color, a, b, c, d, nx, ny, nz) quad(nil, list, color, a, b, c, d, nx, ny, nz, 0.012) end
  local function ring(_, o, z)
    local H = o.H
    local i = 0
    while i < len(H) - 2 and (z or nan) > (H[i + 2][1] or nan) do
      i += 1
    end
    local a = H[i + 1]
    local b = H[i + 2]
    local t = math.min(1, math.max(0, (z - a[1]) / (b[1] - a[1])))
    return R.dyn(a, "map", function(_, q, k) return q + (b[ix(k)] - q) * t end)
  end
  local function skinAt(self, o, z, y)
    local B = o.B
    local i = 0
    while i < len(B) - 2 and (z or nan) > (B[i + 2][1] or nan) do
      i += 1
    end
    local a = B[i + 1]
    local b = B[i + 2]
    local t = math.min(1, math.max(0, (z - R.num(a[1])) / (R.num(b[1]) - R.num(a[1]))))
    local p = R.dyn(a[2], "map", function(_, q, k_) return { q[1] + (R.index(R.index(b[2], k_), 0) - q[1]) * t, q[2] + (R.index(R.index(b[2], k_), 1) - q[2]) * t } end)
    local k = 0
    while k < len(p) - 2 and y > (p[k + 2][2] or nan) do
      k += 1
    end
    return p[k + 1][1] + (p[k + 2][1] - p[k + 1][1]) * math.min(1, math.max(0, (y - p[k + 1][2]) / (p[k + 2][2] - p[k + 1][2]))) + 0.005
  end
  local function bends(self, o) return R.dyn(o.B, "map", function(_, q) return q[1] end) end
  local function lids(self, o)
    local L = o.L
    local A = o.A
    local ax = o.ax
    local hood = o.hood
    local nose = o.nose
    local R0 = o.R0
    local roof = o.roof
    local hm = add(hood, nose) / 2 + 0.03
    local z0 = A + 0.14
    local t = (z0 - A) / ((ax or nan) - A)
    local R1 = o.R1 or add(o.cab, 0.1)
    local up = if T(o.cab) then 0.032 else 0.022
    local l = { { { z0, add(add(hood, (hm - hood) * t), up) }, { ax, hm + up }, { (L or nan) - 0.46, (nose or nan) + 0.01 + up - 0.002 } }, { { R0 - 0.2, roof + 0.02 }, { add(R1, 0.16), roof + 0.018 } } }
    if (o.boot or 0) ~= 0 and o.D - 0.1 > -L + 0.5 then
      table.insert(l, { { o.D - 0.1, o.boot + 0.012 }, { -L + 0.46, o.boot + 0.009 } })
    end
    return l
  end
  local function ride(self, kind)
    return ({
      wave125 = { { { 0.122, 0.585, -0.1 }, { 0.137, 0.645, -0.38 }, { 0.112, 0.725, -0.66 } }, 0.03 },
      harley = { { { 0.1, 0.86, 0.38 }, { 0.15, 0.858, 0.24 }, { 0.15, 0.85, 0.06 }, { 0.11, 0.835, -0.06 } }, 0.036 }
    })[ix(kind)]
  end
  tank = function(self, P, c)
    skin(nil, P, c, { { -0.17, { { 0.03, 0.79 }, { 0.045, 0.815 }, { 0.03, 0.845 } } }, { -0.06, { { 0.07, 0.775 }, { 0.105, 0.835 }, { 0.045, 0.9 } } }, { 0.06, { { 0.09, 0.765 }, { 0.145, 0.85 }, { 0.06, 0.945 } } }, { 0.24, { { 0.095, 0.765 }, { 0.145, 0.858 }, { 0.062, 0.962 } } }, { 0.38, { { 0.065, 0.785 }, { 0.097, 0.86 }, { 0.045, 0.935 } } }, { 0.46, { { 0.03, 0.82 }, { 0.045, 0.85 }, { 0.03, 0.89 } } } }, "z", 3, 0, 3)
  end
  saddle = function(self, P, c)
    skin(nil, P, K, { { -0.9, { { 0.04, 0.75 }, { 0.05, 0.765 }, { 0.035, 0.785 } } }, { -0.84, { { 0.085, 0.74 }, { 0.1, 0.77 }, { 0.07, 0.805 } } }, { -0.62, { { 0.105, 0.74 }, { 0.12, 0.78 }, { 0.085, 0.825 } } }, { -0.52, { { 0.115, 0.74 }, { 0.135, 0.79 }, { 0.09, 0.84 } } }, { -0.45, { { 0.14, 0.715 }, { 0.165, 0.765 }, { 0.12, 0.82 } } }, { -0.34, { { 0.145, 0.69 }, { 0.17, 0.735 }, { 0.125, 0.785 } } }, { -0.16, { { 0.11, 0.705 }, { 0.13, 0.745 }, { 0.095, 0.785 } } }, { -0.06, { { 0.055, 0.745 }, { 0.07, 0.765 }, { 0.05, 0.79 } } } }, "z", 3, 0, 3)
    for _, m in { -1, 1 } do
      for _, _t28 in { { 0.18, 0.318, 0.38, 0.62, -1, -0.54 } } do
        local x0, x1, y0, y1, z0, z1 = _t28[1], _t28[2], _t28[3], _t28[4], _t28[5], _t28[6]
        local X = m * x1
        local x = m * (x1 - 0.03)
        local i = m * x0
        quad(nil, P, c, { X, y0 + 0.03, z0 + 0.03 }, { X, y1 - 0.03, z0 + 0.03 }, { X, y1 - 0.03, z1 - 0.03 }, { X, y0 + 0.03, z1 - 0.03 }, m, 0, 0)
        quad(nil, P, c, { x, y1, z0 + 0.03 }, { i, y1, z0 + 0.03 }, { i, y1, z1 - 0.03 }, { x, y1, z1 - 0.03 }, 0, 1, 0)
        quad(nil, P, c, { x, y0, z0 + 0.03 }, { i, y0, z0 + 0.03 }, { i, y0, z1 - 0.03 }, { x, y0, z1 - 0.03 }, 0, -1, 0)
        quad(nil, P, c, { X, y1 - 0.03, z0 + 0.03 }, { x, y1, z0 + 0.03 }, { x, y1, z1 - 0.03 }, { X, y1 - 0.03, z1 - 0.03 }, m, 1, 0)
        quad(nil, P, c, { X, y0 + 0.03, z0 + 0.03 }, { x, y0, z0 + 0.03 }, { x, y0, z1 - 0.03 }, { X, y0 + 0.03, z1 - 0.03 }, m, -1, 0)
        for _, _t29 in { { z0, z0 + 0.03, -1 }, { z1, z1 - 0.03, 1 } } do
          local q, w, d = _t29[1], _t29[2], _t29[3]
          quad(nil, P, c, { x, y0 + 0.02, q }, { i, y0 + 0.02, q }, { i, y1 - 0.02, q }, { x, y1 - 0.02, q }, 0, 0, d)
          quad(nil, P, c, { X, y0 + 0.03, w }, { x, y0 + 0.02, q }, { x, y1 - 0.02, q }, { X, y1 - 0.03, w }, m, 0, d)
          quad(nil, P, c, { x, y1, w }, { i, y1, w }, { i, y1 - 0.02, q }, { x, y1 - 0.02, q }, 0, 1, d)
        end
      end
      bx(nil, P, K, 0.014, 0.02, 0.43, m * 0.317, 0.545, -0.77)
      bx(nil, P, SIL, 0.016, 0.06, 0.04, m * 0.318, 0.53, -0.77)
      bx(nil, P, c, 0.05, 0.15, 0.24, m * 0.11, 0.55, -0.24)
    end
  end
  local RIMS = 6
  E.RIMS = RIMS
  local DECALS = 6
  E.DECALS = DECALS
  local PIPES = 4
  E.PIPES = PIPES
  local TYRES = R.ord({
    wave125 = { 0.3, 0.075, { "#c9ced6", 0.82, 5, 0.034, "#1f2126" } },
    harley = { 0.31, 0.13, { "#dfe3e8", 0.74, 9, 0.022, "#1b1d21" } },
    yaris = { 0.33, 0.2, { "#bfc4cc", 0.7, 6, 0.045 } },
    civicx = { 0.33, 0.2, { "#bfc4cc", 0.7, 6, 0.045 } },
    porsche = { 0.33, 0.2, { "#bfc4cc", 0.7, 6, 0.045 } },
    fourdoor = { 0.38, 0.25, { "#c3c8cf", 0.66, 6, 0.06 } },
    fortuner = { 0.38, 0.25, { "#c3c8cf", 0.66, 6, 0.06 } }
  }, "wave125|harley|yaris|civicx|porsche|fourdoor|fortuner")
  local CAST = { false, { "#202227", 0.78, 5, 0.07, "#050506" }, { "#d9a93a", 0.84, 12, 0.024, "#101114" }, { "#e3e7ec", 0.82, 10, 0.03, "#15171b" }, { "#f4f4f2", 0.78, 6, 0.05, "#2a2d33" }, { "#c8202a", 0.8, 8, 0.036, "#0b0c0e" } }
  local function rims(self, kind, i)
    local _t30 = TYRES[ix(kind)]
    local r, w, std = _t30[1], _t30[2], _t30[3]
    return alloy(nil, r, w, R.unpack(CAST[i + 1] or std))
  end
  local function decals(self, kind, o, style)
    local D = {}
    local W_ = PAINT
    local bike = ride(nil, kind)
    local put
    if T(bike) then
      local L, h = bike[1], bike[2]
      local function at(_, t, u)
        local f = math.min(len(L) - 1.001, math.max(0, t * (len(L) - 1)))
        local i = math.floor(f)
        local k = f - i
        return L[i + 1][1] + (L[i + 2][1] - L[i + 1][1]) * k + 0.006 - 0.008 * u * u, L[i + 1][2] + (L[i + 2][2] - L[i + 1][2]) * k + u * h, L[i + 1][3] + (L[i + 2][3] - L[i + 1][3]) * k
      end
      put = function(_, s, l)
        do
          for i = 1, len(l) - 1 do
            local a, b = l[i], l[i + 1]
            local n = math.max(1, round((b[1] - a[1]) * 6))
            local function q(_, k, j)
              local p = { at(nil, a[1] + (b[1] - a[1]) * k / n, a[j + 1] + (b[j + 1] - a[j + 1]) * k / n) }
              return s * p[1], p[2], p[3]
            end
            do
              for k = 0, math.ceil(n) - 1 do
                sheet(nil, D, W_, { q(nil, k, 1) }, { q(nil, k + 1, 1) }, { q(nil, k + 1, 2) }, { q(nil, k, 2) }, s, 0, 0)
              end
            end
          end
        end
      end
    else
      local lo = (if T(o.sill) then o.sill else 0.38) + (if (o.lift or 0) ~= 0 then o.lift else 0) * 0.8 + (if T(o.cab) then 0.14 else 0)
      local hi = if T(o.cab) or (o.lift or 0) ~= 0 then 0.9 else 0.72
      local a = o.ax - o.r - 0.09
      local function y(_, u) return (lo + hi) / 2 + u * (hi - lo) / 2 end
      local cut = bends(nil, o)
      put = function(_, s, l)
        do
          for i = 1, len(l) - 1 do
            local p = l[i]
            local q = l[i + 1]
            local z0 = a - 2 * a * p[1]
            local z1 = a - 2 * a * q[1]
            local zs = R.join_(false, z0, true, R.sort(R.filter(cut, function(_, z) return (z or nan) < z0 - 0.02 and (z or nan) > z1 + 0.02 end), function(_, m, n) return n - m end), false, z1)
            local function c(_, z, j)
              local t = (z0 - z) / (z0 - z1)
              local Y = y(nil, p[j + 1] + (q[j + 1] - p[j + 1]) * t)
              return s * (skinAt(nil, o, z, Y) + 0.008), Y, z
            end
            do
              for k = 1, #zs - 1 do
                sheet(nil, D, W_, { c(nil, zs[k], 1) }, { c(nil, zs[k + 1], 1) }, { c(nil, zs[k + 1], 2) }, { c(nil, zs[k], 2) }, s, 0, 0)
              end
            end
          end
        end
      end
    end
    for _, s in { -1, 1 } do
      if style == 1 then
        if T(bike) then
          put(nil, s, { { 0, 0.3, 0.75 }, { 1, 0.3, 0.75 } })
          put(nil, s, { { 0, -0.5, -0.05 }, { 1, -0.5, -0.05 } })
        else
          for _, l in lids(nil, o) do
            do
              for i = 1, #l - 1 do
                local _t31 = l[i]
                local z0, y0 = _t31[1], _t31[2]
                local _t32 = l[i + 1]
                local z1, y1 = _t32[1], _t32[2]
                sheet(nil, D, W_, { s * 0.05, y0, z0 }, { s * 0.27, y0, z0 }, { s * 0.27, y1, z1 }, { s * 0.05, y1, z1 }, 0, 1, 0)
              end
            end
          end
        end
      elseif style == 2 then
        put(nil, s, { { 0, 0.1, 0.16 }, { 0.16, -0.35, 0.3 }, { 0.8, -0.35, 0.3 }, { 1, 0.16, 0.34 } })
        put(nil, s, { { 0.04, -0.62, -0.56 }, { 0.2, -0.72, -0.5 }, { 1, -0.66, -0.5 } })
      elseif style == 3 then
        local n = if T(bike) then 8 else 14
        do
          for i = 0, math.ceil(n) - 1 do
            do
              for j = 0, 1 do
                if (i + j) % 2 ~= 0 then
                  put(nil, s, { { i / n, -0.45 + j * 0.42, -0.03 + j * 0.42 }, { (i + 1) / n, -0.45 + j * 0.42, -0.03 + j * 0.42 } })
                end
              end
            end
          end
        end
      elseif style == 4 then
        for _, _t33 in { { 0.42, 0.66, 0.26, 0.2 }, { 0.74, 0.22, 0.24, 0.34 }, { 0.54, -0.22, 0.22, -0.02 }, { 0.86, -0.6, 0.24, -0.34 } } do
          local t, u, h, k = _t33[1], _t33[2], _t33[3], _t33[4]
          put(nil, s, { { 0, u - h, u + h }, { t * 0.35, u - h * 0.9, u + h * 0.62 }, { t * 0.72, u - h * 0.28 + k * 0.1, u + h * 0.5 + k * 0.1 }, { t, u + k * 0.4, u + k * 0.4 + 0.02 } })
        end
      else
        do
          for i = 0, 3 do
            local t = 0.08 + i * 0.13
            local w = 0.085 - i * 0.016
            do
              for j = 0, 3 do
                local u = -0.8 + j * 0.4
                put(nil, s, { { t + j * 0.045, u, u + 0.4 }, { t + j * 0.045 + w, u, u + 0.4 } })
              end
            end
          end
        end
      end
    end
    return if #D ~= 0 then mergeGeometries(nil, D) else nil
  end
  local function pipes(self, kind, o, style)
    local P = {}
    local blk = "#0c0c0e"
    local TI = { "#2f56d8", "#d9a03a", "#7a45c0" }
    local function tip(_, c, r, x, y, z, l)
      bar(nil, P, c, r, { x, y, z + l }, { x, y + 0.01, z }, r * 1.06, 16)
      bar(nil, P, blk, r * 0.84, { x, y + 0.01, z + 0.012 }, { x, y + 0.01, z - 0.004 }, r * 0.84, 14)
    end
    local function burnt(_, r, a, b)
      do
        for i = 0, 5 do
          local function at(_, t) return R.map(a, function(_, q, n) return q + (b[ix(n)] - q) * t end) end
          bar(nil, P, TI[i % 3 + 1], r, at(nil, i / 6), at(nil, (i + 1) / 6), r, 14)
        end
      end
    end
    if kind == "wave125" then
      if style == 1 then
        bar(nil, P, SIL, 0.024, { -0.13, 0.24, -0.18 }, { -0.15, 0.33, -0.42 }, 0.03, 14)
        bar(nil, P, SIL, 0.06, { -0.15, 0.33, -0.42 }, { -0.17, 0.48, -0.84 }, 0.06, 16)
        for _, _t34 in { { 0.02, 0.12 }, { 0.88, 1.01 } } do
          local a, b = _t34[1], _t34[2]
          bar(nil, P, "#e0b84a", 0.064, { -0.15 - 0.02 * a, 0.33 + 0.15 * a, -0.42 - 0.42 * a }, { -0.15 - 0.02 * b, 0.33 + 0.15 * b, -0.42 - 0.42 * b }, 0.064, 16)
        end
        bar(nil, P, blk, 0.045, { -0.17, 0.48, -0.84 }, { -0.1705, 0.484, -0.852 }, 0.045, 14)
      elseif style == 2 then
        burnt(nil, 0.026, { -0.13, 0.24, -0.18 }, { -0.15, 0.32, -0.44 })
        bar(nil, P, "#9aa1aa", 0.05, { -0.15, 0.32, -0.44 }, { -0.172, 0.46, -0.86 }, 0.062, 16)
        burnt(nil, 0.063, { -0.171, 0.452, -0.84 }, { -0.175, 0.475, -0.91 })
        bar(nil, P, blk, 0.05, { -0.175, 0.475, -0.9 }, { -0.1755, 0.479, -0.918 }, 0.05, 14)
      elseif style == 3 then
        bar(nil, P, K, 0.026, { -0.13, 0.24, -0.18 }, { -0.15, 0.27, -0.3 }, 0.04, 14)
        bar(nil, P, K, 0.055, { -0.15, 0.27, -0.3 }, { -0.165, 0.33, -0.56 }, 0.055, 16)
        bar(nil, P, "#c8202a", 0.058, { -0.163, 0.32, -0.52 }, { -0.165, 0.33, -0.555 }, 0.058, 16)
        bar(nil, P, blk, 0.04, { -0.165, 0.33, -0.555 }, { -0.1655, 0.333, -0.57 }, 0.04, 12)
      else
        bar(nil, P, K, 0.03, { -0.13, 0.24, -0.18 }, { -0.145, 0.29, -0.4 }, 0.05, 14)
        bar(nil, P, K, 0.052, { -0.145, 0.29, -0.4 }, { -0.158, 0.375, -0.8 }, 0.055, 14)
        bar(nil, P, SIL, 0.056, { -0.151, 0.318, -0.5 }, { -0.156, 0.355, -0.7 }, 0.059, 14)
        bar(nil, P, "#0c0c0e", 0.03, { -0.158, 0.374, -0.795 }, { -0.1585, 0.378, -0.812 }, 0.03, 12)
      end
    elseif kind == "harley" then
      for _, _t35 in { { 0, 0.24 }, { 1, -0.12 } } do
        local i, z = _t35[1], _t35[2]
        local c = if style == 3 then K else if style == 2 then "#9aa1aa" else SIL
        local y = 0.25 + i * 0.1
        local x = -0.19 - i * 0.012
        local end_ = if style == 3 then -0.52 + i * 0.1 else if style == 1 then -1.16 else -1.02
        local up = if style == 1 then 0.07 else if style == 3 then 0 else 0.02
        line(nil, P, c, 0.027, { { -0.08, 0.68, z }, { -0.17, 0.62, z + 0.07 }, { x, y + 0.06, z + 0.02 }, { x, y, z - 0.12 } })
        bar(nil, P, c, 0.027, { x, y, z - 0.12 }, { x, y, -0.38 }, 0.03, 14)
        if style == 2 then
          burnt(nil, 0.031, { x, y, z - 0.14 }, { x, y, -0.3 })
        end
        bar(nil, P, c, if style == 3 then 0.032 else 0.045, { x, y, -0.36 }, { x, y + up, end_ }, if style == 1 then 0.062 else if style == 3 then 0.034 else 0.047, 16)
        if style == 2 then
          burnt(nil, 0.05, { x, y + up, end_ + 0.14 }, { x, y + up, end_ })
        end
        bar(nil, P, blk, if style == 3 then 0.026 else 0.036, { x, y + up, end_ + 0.01 }, { x, y + up, end_ - 0.006 }, if style == 3 then 0.026 else 0.036, 14)
      end
    else
      local w = o.w
      local L = o.L
      local y = 0.25 + (if T(o.cab) then 0.1 else (if (o.lift or 0) ~= 0 then o.lift else 0) * 0.5)
      local z = -L - (if T(o.cab) then 0.14 else 0.02)
      local x = w * 0.62
      if style == 1 then
        for _, s in { -1, 1 } do
          tip(nil, SIL, 0.046, s * x, y, z - 0.03, 0.34)
          tip(nil, SIL, 0.046, s * (x - 0.11), y, z - 0.03, 0.34)
        end
      elseif style == 2 then
        bar(nil, P, "#9aa1aa", 0.07, { -x, y, z + 0.5 }, { -x, y + 0.03, z + 0.06 }, 0.078, 18)
        burnt(nil, 0.08, { -x, y + 0.03, z + 0.08 }, { -x, y + 0.045, z - 0.08 })
        bar(nil, P, blk, 0.066, { -x, y + 0.045, z - 0.07 }, { -x, y + 0.046, z - 0.086 }, 0.066, 16)
      elseif style == 3 then
        for _, s in { -1, 1 } do
          tip(nil, "#2a2d33", 0.055, s * 0.075, y + 0.03, z - 0.05, 0.3)
          bar(nil, P, "#c8202a", 0.0585, { s * 0.075, y + 0.03, z + 0.05 }, { s * 0.075, y + 0.03, z + 0.02 }, 0.0585, 16)
        end
      else
        tip(nil, SIL, 0.03, -x, y - 0.01, z, 0.24)
        bar(nil, P, "#5d626a", 0.02, { -x, y - 0.01, z + 0.9 }, { -x, y - 0.01, z + 0.24 })
        bx(nil, P, "#5d626a", 0.16, 0.1, 0.4, -x + 0.02, y - 0.01, z + 0.62)
        bx(nil, P, "#5d626a", 0.03, 0.05, 0.03, -x, y + 0.04, z + 0.2)
      end
    end
    return mergeGeometries(nil, P)
  end
  local SINK = { 0, 0.035, 0.065 }
  local function sink(_, kind, low)
    return SINK[ix(if T(low) then low else 0)] * (if kind == "fourdoor" or kind == "fortuner" then 1.5 else if (TYRES[ix(kind)][2] or nan) < 0.15 then 0.8 else 1)
  end
  E.sink = sink
  local SHAPES = R.Map.new()
  local function shared(_, key, make)
    if not T(SHAPES:has(key)) then
      SHAPES:set(key, make(nil))
    end
    return SHAPES:get(key)
  end
  local function buildOwn(self, kind)
    local s = shared(nil, kind, function(_) return shapes(nil, kind, PAINT, {}) end)
    local g = THREE.Group.new()
    local coat = litMat(nil, { vertexColors = true }, { roughness = 0.34, metalness = 0.25 })
    local ink = litMat(nil, { vertexColors = true }, { roughness = 0.45, metalness = 0.2 })
    ink.tint = true
    coat.tint = true
    local function mesh(_, geo, mat)
      if mat == nil then
        mat = vmatF(nil)
      end
      local m = THREE.Mesh.new(geo, mat)
      m.castShadow = true
      g:add(m)
      return m
    end
    local wheels = R.dyn(s.wheels, "map", function(_, _p36)
      local x = _p36[2]
      local y = _p36[3]
      local z = _p36[4]
      local m = mesh(nil, shared(nil, "rim " .. S(TYRES[ix(kind)][1]) .. " " .. S(TYRES[ix(kind)][2]) .. " 0", function(_) return rims(nil, kind, 0) end))
      m.position:set(x, y, z)
      m.rotation.order = "YXZ"
      return m
    end)
    local front_ = nil
    if T(s.front) then
      front_ = THREE.Group.new()
      g:add(front_)
      for _, m in { mesh(nil, s.front), (mesh(nil, s.shield, coat)) } do
        front_:add(m)
      end
      front_.position:copy(wheels[1].position)
      front_.rotation.order = "YXZ"
    end
    local body = mesh(nil, s.body)
    local paint = mesh(nil, s.paint, coat)
    local decal = mesh(nil, s.paint, ink)
    local pipe = mesh(nil, shared(nil, "pipe " .. S(kind) .. " 0", function(_) return pipes(nil, kind, s.O, 0) end))
    decal.visible = false
    decal.castShadow = false
    local function dress(_, t)
      coat.color:set(t.color)
      ink.color:set(t.dcol)
      for _, w in iter(wheels) do
        w.geometry = shared(nil, "rim " .. S(TYRES[ix(kind)][1]) .. " " .. S(TYRES[ix(kind)][2]) .. " " .. S(t.r), function(_) return rims(nil, kind, t.r) end)
      end
      pipe.geometry = shared(nil, "pipe " .. S(kind) .. " " .. S(t.p), function(_) return pipes(nil, kind, s.O, t.p) end)
      decal.visible = (t.d or nan) > 0
      if (t.d or nan) > 0 then
        decal.geometry = shared(nil, "decal " .. S(kind) .. " " .. S(t.d), function(_) return decals(nil, kind, s.O, t.d) end)
      end
      for _, m in { body, paint, decal, pipe } do
        m.position.y = -sink(nil, kind, t.l)
      end
    end
    return R.nul({ group = g, wheels = wheels, front = front_, body = body, full = nil, skins = { body, paint, decal }, dress = dress }, "full")
  end
  E.buildOwn = buildOwn
  E.dent = dent
  E.burn = burn
  local signs = {}
  local function sign(self, text, color)
    local key = text .. color
    if T(signs[key]) then
      return signs[key]
    end
    local c = W.document:createElement("canvas")
    c.width = 256
    c.height = 64
    local x = c:getContext("2d")
    x.font = "800 50px " .. S(FONT)
    x.textAlign = "center"
    x.textBaseline = "middle"
    x.fillStyle = color
    x:fillText(text, 128, 34)
    local t = THREE.CanvasTexture.new(c)
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = 4
    local _t37 = litMat(nil, { map = t, transparent = true, alphaTest = 0.35 })
    signs[key] = _t37
    return _t37
  end
  local function letter(self, v, text, color, spots)
    local l = R.map(spots, function(_, _p38)
      local w = _p38[1]
      local x = _p38[2]
      local y = _p38[3]
      local z = _p38[4]
      local ry = _p38[5]
      local rx = _p38[6]
      if rx == nil then
        rx = 0
      end
      local g = THREE.PlaneGeometry.new(w, w / 4)
      if T(rx) then
        g:rotateX(rx)
      end
      g:rotateY(ry)
      g:translate(x, y, z)
      return g
    end)
    v.group:add(THREE.Mesh.new(mergeGeometries(nil, l), sign(nil, text, color)))
  end
  E.letter = letter
  local function lightBar(self, v, y, z)
    v.beacons = R.map(({ "#ff2a2a", "#2f6bff" }), function(_, c, i)
      local m = THREE.Mesh.new(THREE.BoxGeometry.new(0.56, 0.13, 0.22), THREE.MeshBasicMaterial.new({ color = c }))
      local glow = THREE.Mesh.new(THREE.PlaneGeometry.new(2.6, 2.6), THREE.MeshBasicMaterial.new({ map = glowTex(nil), color = c, transparent = true, depthWrite = false, blending = THREE.AdditiveBlending, fog = false }))
      m.position:set((if T(i) then -1 else 1) * 0.36, y, z)
      glow.position:copy(m.position)
      glow.position.y += 0.1
      glow.visible = false
      v.group:add(m, glow)
      return { m = m, glow = glow, on = THREE.Color.new(c), off = THREE.Color.new(c):multiplyScalar(0.22) }
    end)
  end
  E.lightBar = lightBar
  local glowT = nil
  local smokeT = nil
  local function smokeTex(self)
    if smokeT then
      return smokeT
    end
    local c = W.document:createElement("canvas")
    c.height = 128
    c.width = 128
    local x = c:getContext("2d")
    local R_ = rng(nil, 77)
    do
      for i = 0, 33 do
        local a = R_:range(0, math.pi * 2)
        local d = 42 * math.sqrt(R_:range(0, 1))
        local r = R_:range(18, 30) * (1.15 - d / 80)
        local u = 64 + math.cos(a) * d
        local v = 64 + math.sin(a) * d
        local g = x:createRadialGradient(u, v, 0, u, v, r)
        local k = R_:range(0.3, 0.5)
        g:addColorStop(0, "rgba(255,255,255," .. S(k) .. ")")
        g:addColorStop(0.55, "rgba(255,255,255," .. S(k * 0.7) .. ")")
        g:addColorStop(1, "rgba(255,255,255,0)")
        x.fillStyle = g
        x:fillRect(0, 0, 128, 128)
      end
    end
    local _t39 = THREE.CanvasTexture.new(c)
    smokeT = _t39
    return _t39
  end
  E.smokeTex = smokeTex
  glowTex = function(self)
    if glowT then
      return glowT
    end
    local c = W.document:createElement("canvas")
    c.height = 64
    c.width = 64
    local x = c:getContext("2d")
    local g = x:createRadialGradient(32, 32, 0, 32, 32, 32)
    g:addColorStop(0, "rgba(255,255,255,1)")
    g:addColorStop(0.25, "rgba(255,255,255,.55)")
    g:addColorStop(1, "rgba(255,255,255,0)")
    x.fillStyle = g
    x:fillRect(0, 0, 64, 64)
    local _t40 = THREE.CanvasTexture.new(c)
    glowT = _t40
    return _t40
  end
  E.glowTex = glowTex
end
