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
  local dent = M["lib/shapes"].dent
  local burn = M["lib/shapes"].burn
  local shapes, glowTex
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
    g:translate((a[1] + b[1]) / 2, (a[2] + b[2]) / 2, (a[3] + b[3]) / 2)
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
    local function ring(_, rad, tube, c, seg)
      local g = THREE.TorusGeometry.new(rad, tube, seg, 30)
      g:rotateY(math.pi / 2)
      table.insert(P, (colored(nil, g, c)))
    end
    ring(nil, r - 0.021, 0.021, "#141416", 7)
    ring(nil, r - 0.047, 0.011, color, 5)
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
  local function guard(self, list, color, r, h, w, y, z, from, turn)
    if from == nil then
      from = 0.62
    end
    if turn == nil then
      turn = 2.42
    end
    local function rim(_, q, a, b)
      return R.A_from({ length = 11 }, function(_, _, i)
        local t = (i / 10 - 0.5) * math.pi
        return THREE.Vector2.new(q + math.cos(t) * a, math.sin(t) * b)
      end)
    end
    local out = rim(nil, r, h, w)
    local g = THREE.LatheGeometry.new(R.join_(true, out, true, R.reverse(rim(nil, r - 0.005, h - 0.01, w - 0.008)), false, out[1]), 26, from, turn)
    g:rotateZ(math.pi / 2)
    g:translate(0, y, z)
    table.insert(list, (colored(nil, g, color)))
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
  local function car(self, P, add_, c, o)
    local L = o.L
    local w = o.w
    local nose = o.nose
    local hood = o.hood
    local belt = o.belt
    local boot = o.boot
    local roof = o.roof
    local A = o.A
    local R0 = o.R0
    local R1 = o.R1
    local D = o.D
    local ax = o.ax
    local r = o.r
    local e = if (o.e or 0) ~= 0 then o.e else 5
    local _t4 = o.taper or { 0.8, 0.915, 0.975 }
    local ta, tb, tc = _t4[1], _t4[2], _t4[3]
    local up = if T(o.up) then o.up else c
    local g = 0.83 * w
    local ln = o.lean or 0.14
    local mid = (R0 + R1) / 2
    hull(nil, P, c, { { -L, 0.42, boot - 0.2, w * ta }, { -L + 0.06, 0.29, boot - 0.06, w * tb }, { -L + 0.2, 0.21, boot - 0.005, w * tc }, { D, 0.19, boot + 0.01, w }, { -0.2, 0.18, belt, w }, { A, 0.18, hood, w }, { ax, 0.19, add(hood, nose) / 2 + 0.03, w * 0.995 }, { (L or nan) - 0.3, 0.2, nose, w * tc }, { (L or nan) - 0.09, 0.25, (nose or nan) - 0.09, w * tb }, { L, 0.38, (nose or nan) - 0.25, w * ta } }, e)
    hull(nil, P, GLASS, { { R1 + 0.05, belt - 0.1, roof - 0.03, g, ln }, { mid, belt - 0.1, roof - 0.02, g, ln }, { R0, belt - 0.1, roof - 0.03, g, ln }, { (A + R0) / 2, belt - 0.1, add(hood, roof) / 2 + 0.03, g, ln * 0.6 }, { A - 0.02, belt - 0.1, add(hood, 0.02), g * 0.97 } }, 7)
    hull(nil, P, up, { { D + 0.01, boot - 0.1, boot + 0.02, g * 0.97 }, { (D + R1) / 2, boot - 0.1, (boot + roof) / 2 + 0.05, g * 1.005, ln * 0.6 }, { R1 - 0.02, boot - 0.1, roof - 0.035, g * 1.007, ln }, { R1 + 0.16, boot - 0.1, roof - 0.018, g * 1.007, ln } }, 7)
    hull(nil, P, GLASS, { { D + 0.045, boot - 0.05, boot + 0.055, g * 0.8 }, { (D + R1) / 2, boot - 0.05, (boot + roof) / 2 + 0.064, g * 0.8, ln * 0.6 }, { R1 - 0.03, boot, roof - 0.03, g * 0.78, ln } }, 9)
    hull(nil, P, up, { { R1 - 0.06, roof - 0.09, roof - 0.03, g * 0.8 }, { R1 + 0.12, roof - 0.09, roof, g * 0.885 }, { mid, roof - 0.09, roof + 0.012, g * 0.895 }, { R0 - 0.1, roof - 0.09, roof, g * 0.885 }, { R0 + 0.06, roof - 0.09, roof - 0.03, g * 0.8 } }, 4)
    hull(nil, P, K, { { mid - 0.06, belt - 0.08, roof - 0.04, g * 1.006, ln }, { mid + 0.03, belt - 0.08, roof - 0.04, g * 1.006, ln } }, 7)
    for _, s in { -1, 1 } do
      bar(nil, P, up, 0.03, { s * g * 0.93, hood - 0.01, A - 0.02 }, { s * g * 0.85, roof - 0.05, R0 + 0.03 }, 0.026)
      bx(nil, P, if T(o.trim) then o.trim else K, 0.012, 0.022, A - D - 0.55, s * g * 0.995, add(belt, 0.012), (A + D) / 2 + 0.05)
      egg(nil, P, up, 0.1, 0.066, 0.06, s * (w + 0.06), add(hood, 0.07), A - 0.3)
      egg(nil, P, "#8fa0ae", 0.08, 0.05, 0.01, s * (w + 0.06), add(hood, 0.07), A - 0.356)
      for _, z in { A - 0.16, mid - 0.02, D + 0.42 } do
        if z > -ax + r * 0.4 then
          bx(nil, P, K, 0.012, 0.52, 0.012, s * (w - 0.002), 0.55, z)
        end
      end
      for _, z in { mid + 0.16, D + 0.55 } do
        bx(nil, P, if T(o.trim) then o.trim else K, 0.03, 0.026, 0.15, s * (w + 0.002), belt - 0.17, z)
      end
      bx(nil, P, K, 0.03, 0.09, 2 * ax - 2 * r - 0.1, s * (w - 0.012), 0.21, 0)
      for _, z in { ax, -ax } do
        cyl(nil, P, K, r + 0.032, 0.05, s * (w - 0.02), r + 0.044, z, "x", 28)
        add_(nil, alloy(nil, r, 0.2, R.unpack(if T(o.rim) then o.rim else { "#c3c8cf" })), s * (w - 0.085), r, z)
      end
    end
  end
  local function face(self, P, o, _p5)
    local _t6 = _p5
    if _t6 == nil then
      _t6 = {}
    end
    local grille = _t6.grille
    if grille == nil then
      grille = 0.16
    end
    local chrome = _t6.chrome
    if chrome == nil then
      chrome = K
    end
    local tall = _t6.tall
    if tall == nil then
      tall = false
    end
    local L = o.L
    local w = o.w
    local nose = o.nose
    local boot = o.boot
    for _, s in { -1, 1 } do
      egg(nil, P, LAMP, 0.19, 0.055, 0.17, s * w * 0.69, (nose or nan) - 0.135, (L or nan) - 0.17, 0.25)
      egg(nil, P, "#8ea5bb", 0.085, 0.032, 0.08, s * w * 0.66, (nose or nan) - 0.142, (L or nan) - 0.067, 0.25)
      egg(nil, P, K, 0.11, 0.05, 0.05, s * w * 0.68, 0.37, (L or nan) - 0.075)
      egg(nil, P, "#fff3cf", 0.035, 0.035, 0.03, s * w * 0.68, 0.37, (L or nan) - 0.035)
      if T(tall) then
        egg(nil, P, RED, 0.1, 0.13, 0.085, s * w * 0.77, boot - 0.2, -L + 0.085, -0.1)
        egg(nil, P, "#ff9d8f", 0.045, 0.03, 0.04, s * w * 0.75, boot - 0.25, -L + 0.025)
      else
        egg(nil, P, RED, 0.2, 0.07, 0.11, s * w * 0.66, boot - 0.19, -L + 0.08)
        egg(nil, P, "#ffb0a4", 0.06, 0.028, 0.04, s * w * 0.55, boot - 0.195, -L + 0.012)
      end
      egg(nil, P, RED, 0.07, 0.022, 0.03, s * w * 0.72, 0.36, -L + 0.045)
    end
    bx(nil, P, K, w * 0.92, grille, 0.1, 0, (nose or nan) - 0.32, (L or nan) - 0.045)
    bx(nil, P, chrome, w * 0.98, 0.022, 0.09, 0, (nose or nan) - 0.32 + grille / 2, (L or nan) - 0.035)
    bx(nil, P, chrome, w * 0.86, 0.014, 0.1, 0, (nose or nan) - 0.32, (L or nan) - 0.04)
    bx(nil, P, K, w * 1, 0.09, 0.08, 0, 0.35, (L or nan) - 0.045)
    bx(nil, P, PLATE, 0.42, 0.11, 0.015, 0, 0.47, (L or nan) + 0.006)
    bx(nil, P, K, w * 1.2, 0.1, 0.08, 0, 0.33, -L + 0.07)
    bx(nil, P, PLATE, 0.42, 0.11, 0.015, 0, if T(tall) then 0.62 else boot - 0.34, -L - 0.004)
    bx(nil, P, chrome, 0.5, 0.02, 0.03, 0, (if T(tall) then 0.62 else boot - 0.34) + 0.075, -L + 0.004)
    bar(nil, P, SIL, 0.028, { -w * 0.62, 0.24, -L + 0.25 }, { -w * 0.62, 0.24, -L + 0.02 }, 0.028, 12)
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
    local bed = cab - 0.05
    local len_ = (L or nan) + bed
    local zb = (bed - (L or nan)) / 2
    local g = 0.85 * w
    local ln = 0.13
    local R1 = cab + 0.14
    local mid = (R0 + R1) / 2
    local sill = 0.42
    hull(nil, P, c, { { cab, sill, belt, w * 0.985 }, { A, sill, hood, w }, { ax, sill + 0.02, add(hood, nose) / 2 + 0.03, w }, { (L or nan) - 0.28, sill + 0.03, nose, w * 0.975 }, { (L or nan) - 0.08, sill + 0.06, (nose or nan) - 0.06, w * 0.93 }, { L, sill + 0.14, (nose or nan) - 0.18, w * 0.85 } }, if (o.e or 0) ~= 0 then o.e else 6)
    hull(nil, P, GLASS, { { cab + 0.02, belt - 0.1, roof - 0.12, g * 0.98, ln }, { R1, belt - 0.1, roof - 0.03, g, ln }, { R0, belt - 0.1, roof - 0.03, g, ln }, { (A + R0) / 2, belt - 0.1, add(hood, roof) / 2 + 0.03, g, ln * 0.6 }, { A - 0.02, belt - 0.1, add(hood, 0.02), g * 0.97 } }, 7)
    hull(nil, P, c, { { cab, roof - 0.1, roof - 0.04, g * 0.83 }, { R1, roof - 0.1, roof, g * 0.885 }, { mid, roof - 0.1, roof + 0.012, g * 0.895 }, { R0 - 0.1, roof - 0.1, roof, g * 0.885 }, { R0 + 0.07, roof - 0.1, roof - 0.035, g * 0.8 } }, 4)
    for _, z in o.posts or { mid } do
      hull(nil, P, c, { { z - 0.05, belt - 0.08, roof - 0.04, g * 1.008, ln }, { z + 0.05, belt - 0.08, roof - 0.04, g * 1.008, ln } }, 7)
    end
    hull(nil, P, c, { { cab - 0.005, belt - 0.08, add(belt, 0.12), g * 0.99 }, { cab + 0.07, belt - 0.08, roof - 0.05, g * 1.006, ln } }, 7)
    bx(nil, P, GLASS, g * 1.4, 0.26, 0.03, 0, add(belt, 0.27), cab + 0.012, 0.12)
    local top = if T(o.side) then o.side else belt - 0.02
    local h = R.num(top) - 0.5
    bx(nil, P, "#25272b", 2 * w - 0.12, 0.06, len_ - 0.04, 0, 0.66, zb)
    bx(nil, P, c, 2 * w - 0.1, h, 0.05, 0, 0.5 + h / 2, bed - 0.025)
    bx(nil, P, c, 2 * w - 0.08, h - 0.04, 0.06, 0, 0.53 + h / 2, -L + 0.03)
    bx(nil, P, "#1f2125", 2 * w - 0.2, h - 0.12, 0.012, 0, 0.6 + h / 2, -L + 0.066)
    for _, s in { -1, 1 } do
      hull(nil, P, c, { { -L, 0.5, top, 0.045 }, { bed, 0.5, top, 0.045 } }, 6)
      R.at(P, -1):translate(s * (w - 0.045), 0, 0)
      bx(nil, P, "#1f2125", 0.012, h - 0.16, len_ - 0.08, s * (w - 0.096), 0.6 + h / 2, zb)
      bx(nil, P, K, 0.075, 0.022, len_, s * (w - 0.045), add(top, 0.004), zb)
      bar(nil, P, c, 0.034, { s * g * 0.94, hood - 0.01, A - 0.02 }, { s * g * 0.85, roof - 0.05, R0 + 0.03 }, 0.03)
      egg(nil, P, if T(o.mirror) then o.mirror else c, 0.12, 0.09, 0.06, s * (w + 0.1), add(hood, 0.11), A - 0.28)
      egg(nil, P, "#8fa0ae", 0.095, 0.07, 0.01, s * (w + 0.1), add(hood, 0.11), A - 0.338)
      for _, z in R.join_(false, A - 0.12, true, R.map((o.posts or { mid }), function(_, q) return q - 0.02 end)) do
        bx(nil, P, K, 0.012, 0.5, 0.012, s * (w - 0.001), 0.76, z)
      end
      for _, z in o.posts or { mid } do
        bx(nil, P, if T(o.trim) then o.trim else K, 0.03, 0.03, 0.16, s * (w + 0.002), belt - 0.17, z + 0.16)
      end
      bx(nil, P, K, 0.16, 0.05, A - cab - 0.3, s * (w - 0.03), 0.37, (A + cab) / 2 - 0.05)
      egg(nil, P, RED, 0.05, 0.16, 0.05, s * (w - 0.06), R.num(top) - 0.2, -L - 0.005)
      egg(nil, P, "#ffb0a4", 0.04, 0.04, 0.05, s * (w - 0.06), R.num(top) - 0.3, -L - 0.012)
      for _, z in { ax, -ax } do
        cyl(nil, P, K, r + 0.05, 0.06, s * (w - 0.022), r + 0.07, z, "x", 28)
        add_(nil, if T(o.steel) then steel(nil, r, 0.24, o.steel) else alloy(nil, r, 0.25, R.unpack(if T(o.rim) then o.rim else { "#c3c8cf", 0.66, 6, 0.06 })), s * (w - 0.1), r, z)
      end
      egg(nil, P, LAMP, 0.2, 0.09, 0.16, s * w * 0.75, (nose or nan) - 0.13, (L or nan) - 0.12, 0.1)
      egg(nil, P, "#9fb4c8", 0.08, 0.05, 0.07, s * w * 0.72, (nose or nan) - 0.13, (L or nan) - 0.03)
      egg(nil, P, K, 0.12, 0.07, 0.05, s * w * 0.7, 0.55, (L or nan) - 0.04)
      egg(nil, P, "#fff3cf", 0.045, 0.045, 0.03, s * w * 0.7, 0.55, L)
    end
    bx(nil, P, K, w * 0.95, 0.24, 0.1, 0, (nose or nan) - 0.18, (L or nan) - 0.035)
    for _, y in { 0.1, 0.18, 0.26 } do
      bx(nil, P, if T(o.trim) then o.trim else "#8d949d", w * 0.95, 0.03, 0.11, 0, (nose or nan) - y, (L or nan) - 0.026)
    end
    bx(nil, P, K, w * 1.5, 0.13, 0.12, 0, 0.5, (L or nan) - 0.03)
    bx(nil, P, PLATE, 0.42, 0.12, 0.015, 0, 0.62, (L or nan) + 0.02)
    bx(nil, P, "#2a2c30", w * 1.9, 0.14, 0.16, 0, 0.5, -L - 0.06)
    bx(nil, P, PLATE, 0.42, 0.12, 0.012, 0, 0.52, -L - 0.146)
    bx(nil, P, K, 0.2, 0.05, 0.04, 0, R.num(top) - 0.08, -L - 0.005)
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
    loft(nil, P, c, { { 0.36, 0.36, 0.09 * m0, 0.04 }, { 0.45, 0.4, 0.17 * m0, 0.052 }, { 0.58, 0.43, 0.215 * m0, 0.056 }, { 0.72, 0.442, 0.205 * m0, 0.054 }, { 0.85, 0.43, 0.15 * m0, 0.05 }, { 0.93, 0.415, 0.085, 0.044 } }, "y", 2.4, 22)
    loft(nil, P, k2, { { 0.38, 0.33, 0.08 * m0, 0.03 }, { 0.48, 0.362, 0.15 * m0, 0.036 }, { 0.62, 0.388, 0.185 * m0, 0.038 }, { 0.76, 0.395, 0.17 * m0, 0.036 }, { 0.88, 0.385, 0.11 * m0, 0.034 } }, "y", 2.4, 18)
    loft(nil, P, k2, { { 0.5, 0.455, 0.05, 0.05 }, { 0.62, 0.468, 0.062, 0.052 }, { 0.76, 0.468, 0.055, 0.05 }, { 0.86, 0.45, 0.035, 0.044 } }, "y", 2.4, 14)
    if (o.slim or 0) ~= 0 then
      loft(nil, P, c, { { 0.26, 0.985, 0.05, 0.03 }, { 0.34, 0.995, 0.1, 0.05 }, { 0.44, 0.985, 0.118, 0.062 }, { 0.53, 0.96, 0.1, 0.056 }, { 0.58, 0.94, 0.06, 0.036 } }, "z", 3.4, 20)
      bx(nil, P, LAMP, 0.15, 0.062, 0.05, 0, 0.955, 0.553, -0.35)
      bx(nil, P, "#3a4048", 0.17, 0.012, 0.1, 0, 1.012, 0.53, 0.3)
    else
      loft(nil, P, c, { { 0.27, 0.985, 0.05, 0.03 }, { 0.34, 1, 0.105, 0.052 }, { 0.44, 0.995, 0.135, 0.07 }, { 0.53, 0.975, 0.125, 0.07 }, { 0.59, 0.955, 0.085, 0.05 } }, "z", 2.5, 22)
      egg(nil, P, LAMP, 0.105, 0.052, 0.04, 0, 0.965, 0.572, -0.3)
      egg(nil, P, "#9fb4c8", 0.045, 0.035, 0.03, 0, 0.965, 0.592, -0.3)
    end
    bx(nil, P, K, 0.13, 0.014, 0.07, 0, 1.052, 0.36, 0.25)
    loft(nil, P, k2, { { 0.4, 0.64, 0.05, 0.06 }, { 0.24, 0.53, 0.062, 0.08 }, { 0.06, 0.5, 0.072, 0.1 }, { -0.1, 0.53, 0.085, 0.13 } }, "z", 2.6, 16)
    local lift = if (o.slim or 0) ~= 0 then 0.03 else 0
    loft(nil, P, c, { { 0.06, 0.55, 0.05, 0.05 }, { 0, 0.565, 0.085, 0.085 }, { -0.18, 0.6, 0.115, 0.095 }, { -0.4, 0.645 + lift * 0.5, 0.122, 0.082 }, { -0.62, 0.695 + lift, 0.105, 0.062 }, { -0.82, 0.735 + lift * 1.6, 0.075, 0.045 }, { -0.93, 0.755 + lift * 2, 0.045, 0.03 } }, "z", 2.5, 20)
    loft(nil, P, K, { { 0.1, 0.665, 0.06, 0.02 }, { 0.03, 0.692, 0.1, 0.034 }, { -0.16, 0.71, 0.12, 0.042 }, { -0.32, 0.728, 0.126, 0.044 }, { -0.52, 0.765, 0.122, 0.042 }, { -0.7, 0.79, 0.1, 0.034 }, { -0.78, 0.798, 0.065, 0.022 } }, "z", 2.7, 18)
    bx(nil, P, "#4a4e55", 0.2, 0.16, 0.26, 0, 0.32, -0.02)
    cyl(nil, P, "#8a9099", 0.078, 0.23, 0, 0.32, -0.04, "x", 16)
    bar(nil, P, "#8a9099", 0.056, { 0, 0.34, 0.08 }, { 0, 0.385, 0.28 }, 0.05, 12)
    do
      for i = 0, 3 do
        bar(nil, P, "#33363c", 0.064, { 0, 0.35 + i * 0.008, 0.13 + i * 0.035 }, { 0, 0.352 + i * 0.008, 0.138 + i * 0.035 }, 0.064, 12)
      end
    end
    bx(nil, P, k2, 0.05, 0.09, 0.42, 0.095, 0.31, -0.36, -0.05)
    guard(nil, P, K, 0.315, 0.028, 0.055, 0.3, -0.58, 1.1, 2.1)
    bx(nil, P, K, 0.13, 0.2, 0.014, 0, 0.55, -0.92, 0.42)
    bx(nil, P, PLATE, 0.15, 0.11, 0.008, 0, 0.545, -0.935, 0.42)
    egg(nil, P, "#d81c1c", 0.075, 0.032, 0.026, 0, 0.745 + lift * 1.8, -0.935)
    for _, m in { -1, 1 } do
      bar(nil, F, SIL, 0.017, { m * 0.066, 0.6, 0.55 }, { m * 0.066, 0.3, 0.68 })
      bar(nil, F, K, 0.026, { m * 0.066, 0.5, 0.597 }, { m * 0.066, 0.3, 0.68 }, 0.022)
      bar(nil, P, K, 0.02, { m * 0.066, 0.86, 0.45 }, { m * 0.066, 0.58, 0.565 })
      bar(nil, P, K, 0.017, { m * 0.075, 0.32, -0.12 }, { m * 0.078, 0.3, -0.58 })
      bar(nil, P, SIL, 0.011, { m * 0.118, 0.62, -0.46 }, { m * 0.1, 0.32, -0.56 })
      bar(nil, P, if T(o.spring) then o.spring else K, 0.025, { m * 0.116, 0.58, -0.473 }, { m * 0.106, 0.42, -0.527 }, 0.025, 10)
      bar(nil, P, K, 0.013, { m * 0.08, 0.995, 0.36 }, { m * 0.24, 1.01, 0.315 })
      bar(nil, P, K, 0.019, { m * 0.19, 1.004, 0.33 }, { m * 0.315, 1.012, 0.29 })
      bar(nil, P, SIL, 0.0065, { m * 0.18, 1, 0.385 }, { m * 0.3, 1.008, 0.345 })
      line(nil, P, K, 0.0065, { { m * 0.17, 1.01, 0.34 }, { m * 0.21, 1.1, 0.35 }, { m * 0.24, 1.15, 0.35 } })
      egg(nil, P, K, 0.055, 0.038, 0.016, m * 0.262, 1.175, 0.352)
      egg(nil, P, "#aebfce", 0.047, 0.031, 0.006, m * 0.262, 1.175, 0.34)
      egg(nil, P, AMBER, 0.04, 0.02, 0.022, m * 0.135 * m0, 0.795, 0.487)
      egg(nil, P, AMBER, 0.03, 0.017, 0.022, m * 0.085, 0.72 + lift * 1.6, -0.885)
      bar(nil, P, SIL, 0.011, { m * 0.09, 0.27, 0 }, { m * 0.21, 0.27, 0.02 })
      bar(nil, P, K, 0.014, { m * 0.15, 0.272, 0.01 }, { m * 0.215, 0.272, 0.021 })
      bar(nil, P, SIL, 0.009, { m * 0.1, 0.33, -0.33 }, { m * 0.18, 0.33, -0.33 })
      line(nil, P, SIL, 0.009, { { m * 0.1, 0.79, -0.62 }, { m * 0.108, 0.83 + lift, -0.76 }, { m * 0.085, 0.84 + lift, -0.87 }, { 0, 0.842 + lift, -0.895 } })
      line(nil, P, if (o.k or 0) ~= 0 then o.k else SIL, 0.009, { { m * 0.108, 0.575, -0.06 }, { m * 0.128, 0.62, -0.28 }, { m * 0.123, 0.67 + lift * 0.6, -0.5 }, { m * 0.095, 0.715 + lift * 1.2, -0.74 } })
      if (o.slim or 0) ~= 0 then
        line(nil, P, "#f2f4ee", 0.008, { { m * 0.112, 0.6, -0.08 }, { m * 0.131, 0.645, -0.28 }, { m * 0.123, 0.695, -0.5 } })
      end
      line(nil, P, if (o.k or 0) ~= 0 then o.k else SIL, 0.009, { { m * 0.15 * m0, 0.5, 0.462 }, { m * 0.175 * m0, 0.62, 0.482 }, { m * 0.13 * m0, 0.76, 0.492 } })
    end
    guard(nil, F, c, 0.325, 0.03, 0.058, 0.3, 0.68, 0.75, 2.1)
    bar(nil, P, "#8a9099", 0.018, { -0.05, 0.31, 0.29 }, { -0.11, 0.2, 0.12 })
    bar(nil, P, "#8a9099", 0.018, { -0.11, 0.2, 0.12 }, { -0.13, 0.24, -0.18 })
    if (o.slim or 0) ~= 0 then
      bar(nil, P, SIL, 0.022, { -0.13, 0.24, -0.18 }, { -0.145, 0.3, -0.42 }, 0.052, 14)
      bar(nil, P, SIL, 0.052, { -0.145, 0.3, -0.42 }, { -0.155, 0.37, -0.68 }, 0.034, 14)
      bar(nil, P, K, 0.03, { -0.155, 0.37, -0.68 }, { -0.16, 0.41, -0.86 }, 0.03, 12)
    else
      bar(nil, P, K, 0.03, { -0.13, 0.24, -0.18 }, { -0.145, 0.29, -0.4 }, 0.05, 14)
      bar(nil, P, K, 0.05, { -0.145, 0.29, -0.4 }, { -0.158, 0.375, -0.8 }, 0.055, 14)
      bar(nil, P, SIL, 0.056, { -0.151, 0.318, -0.5 }, { -0.156, 0.355, -0.7 }, 0.059, 14)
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
      local _t8 = key
      local _t7 = shapes(nil, kind, color, trim)
      s = _t7
      MODELS:set(_t8, _t7)
    end
    local g = THREE.Group.new()
    local function mesh(_, geo)
      local m = THREE.Mesh.new(geo, vmatF(nil))
      m.castShadow = true
      g:add(m)
      return m
    end
    local wheels = R.dyn(s.wheels, "map", function(_, _p9)
      local geo, x, y, z = _p9[1], _p9[2], _p9[3], _p9[4]
      local m = mesh(nil, geo)
      m.position:set(x, y, z)
      m.rotation.order = "YXZ"
      return m
    end)
    local front = nil
    if T(s.front) then
      front = mesh(nil, s.front)
      front.position:copy(wheels[1].position)
      front.rotation.order = "YXZ"
    end
    local body = mesh(nil, s.body)
    local full = mesh(nil, s.full)
    full.visible = false
    return { group = g, wheels = wheels, front = front, body = body, full = full }
  end
  E.buildModel = buildModel
  shapes = function(self, kind, color, trim)
    local P = {}
    local F = {}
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
    elseif kind == "civic" then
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
        taper = { 0.84, 0.93, 0.98 },
        lean = 0.17,
        rim = if T(trim.rim) then { trim.rim, 0.76, 5, 0.075, "#050506" } else { "#b9bec6", 0.75, 5, 0.06, "#1a1c20" }
      }
      local dark = not not T(trim.rim)
      local wing = if dark then "#191b1f" else "#d7dbe1"
      local L = o.L
      local w = o.w
      car(nil, P, add_, color, o)
      do
        local g = 0.83 * w
        local z = o.R1
        hull(nil, P, GLASS, { { (z or nan) - 0.62, 0.93, 1.03, g * 1 }, { (z or nan) - 0.45, 0.93, 1.2, g * 1.013, 0.09 }, { (z or nan) - 0.02, 0.9, 1.375, g * 1.018, 0.165 }, { (z or nan) + 0.2, 0.9, 1.405, g * 1.02, 0.165 } }, 7)
        hull(nil, P, K, { { (z or nan) + 0.05, 0.9, 1.407, g * 1.023, 0.165 }, { (z or nan) + 0.11, 0.9, 1.407, g * 1.023, 0.165 } }, 7)
      end
      bx(nil, P, K, w * 1.02, 0.12, 0.1, 0, 0.6, (L or nan) - 0.05)
      bx(nil, P, wing, w * 1.16, 0.05, 0.1, 0, 0.695, (L or nan) - 0.035)
      bx(nil, P, K, w * 1.1, 0.14, 0.09, 0, 0.36, (L or nan) - 0.05)
      bx(nil, P, PLATE, 0.42, 0.11, 0.015, 0, 0.45, (L or nan) + 0.004)
      bx(nil, P, K, w * 1.5, 0.03, 0.12, 0, 0.215, (L or nan) - 0.12)
      for _, s in { -1, 1 } do
        egg(nil, P, LAMP, 0.21, 0.046, 0.2, s * w * 0.72, 0.7, (L or nan) - 0.18, 0.2)
        egg(nil, P, "#8ea5bb", 0.08, 0.026, 0.09, s * w * 0.7, 0.695, (L or nan) - 0.045, 0.2)
        bx(nil, P, wing, 0.36, 0.016, 0.22, s * w * 0.7, 0.747, (L or nan) - 0.17, 0.2)
        egg(nil, P, K, 0.14, 0.075, 0.06, s * w * 0.76, 0.38, (L or nan) - 0.1)
        egg(nil, P, "#fff3cf", 0.035, 0.035, 0.03, s * w * 0.74, 0.38, (L or nan) - 0.05)
        bx(nil, P, RED, 0.36, 0.045, 0.06, s * w * 0.6, 0.93, -L + 0.045)
        bx(nil, P, RED, 0.05, 0.24, 0.1, s * w * 0.815, 0.82, -L + 0.07)
        bx(nil, P, RED, 0.2, 0.04, 0.05, s * w * 0.72, 0.71, -L + 0.03)
        bx(nil, P, "#5a0c10", 0.3, 0.13, 0.03, s * w * 0.63, 0.83, -L + 0.045)
        bx(nil, P, K, 0.2, 0.09, 0.05, s * w * 0.68, 0.4, -L + 0.045)
        cyl(nil, P, SIL, 0.035, 0.14, s * w * 0.58, 0.26, -L + 0.06, "z", 12)
        bx(nil, P, "#0f1013", 0.014, 0.02, 1.9, s * (w - 0.004), 0.72, -0.1)
      end
      bx(nil, P, K, w * 1.3, 0.12, 0.07, 0, 0.32, -L + 0.06)
      bx(nil, P, PLATE, 0.42, 0.11, 0.015, 0, 0.66, -L - 0.002)
      bx(nil, P, wing, 0.52, 0.022, 0.03, 0, 0.745, -L + 0.004)
      if dark then
        bx(nil, P, K, 1.18, 0.028, 0.2, 0, 1.135, -2.12, -0.05)
        for _, s in { -1, 1 } do
          bx(nil, P, K, 0.03, 0.09, 0.12, s * 0.46, 1.085, -2.1)
        end
      else
        bx(nil, P, color, 1.1, 0.03, 0.12, 0, 1.035, -2.2, 0.12)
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
        taper = { 0.95, 0.975, 0.99 },
        lean = 0.12,
        up = if (trim.top or 0) ~= 0 then trim.top else color,
        trim = SIL,
        rim = if T(trim.rim) then { trim.rim, 0.76, 8, 0.03, "#26221c" } else { "#9aa0a8", 0.66, 3, 0.1, "#d5d9df" }
      }
      car(nil, P, add_, color, o)
      hull(nil, P, two, { { -2, 0.3, 0.63, 0.795 }, { -1.9, 0.24, 0.63, 0.806 }, { 1.9, 0.24, 0.63, 0.806 }, { 2, 0.3, 0.63, 0.795 } }, 12)
      for _, s in { -1, 1 } do
        bx(nil, P, SIL, 0.014, 0.02, 3.86, s * 0.806, 0.635, 0)
        cyl(nil, P, SIL, 0.105, 0.04, s * 0.6, 0.7, 2.055, "z", 20)
        cyl(nil, P, "#fff6dc", 0.088, 0.05, s * 0.6, 0.7, 2.058, "z", 20)
        cyl(nil, P, SIL, 0.085, 0.04, s * 0.39, 0.7, 2.055, "z", 18)
        cyl(nil, P, "#fff6dc", 0.07, 0.05, s * 0.39, 0.7, 2.058, "z", 18)
        bx(nil, P, AMBER, 0.13, 0.05, 0.04, s * 0.66, 0.44, 2.075)
        bx(nil, P, RED, 0.3, 0.11, 0.03, s * 0.55, 0.74, -2.06)
        bx(nil, P, AMBER, 0.09, 0.11, 0.034, s * 0.68, 0.74, -2.06)
        bx(nil, P, SIL, 0.33, 0.135, 0.02, s * 0.555, 0.74, -2.053)
        egg(nil, P, SIL, 0.03, 0.05, 0.07, s * 0.78, 0.98, 1.32)
        bar(nil, P, SIL, 0.008, { s * 0.74, 0.86, 1.32 }, { s * 0.78, 0.97, 1.32 })
      end
      bx(nil, P, "#2a2620", 1.36, 0.19, 0.02, 0, 0.7, 2.052)
      do
        for i = 0, 3 do
          bx(nil, P, SIL, 0.6, 0.008, 0.03, 0, 0.635 + i * 0.043, 2.055)
        end
      end
      for _, m in { 1, -1 } do
        bx(nil, P, SIL, 1.58, 0.1, 0.09, 0, 0.42, m * 2.09)
        bx(nil, P, K, 1.6, 0.025, 0.1, 0, 0.42, m * 2.094)
        bx(nil, P, PLATE, 0.42, 0.11, 0.012, 0, if m > 0 then 0.32 else 0.62, m * (if m > 0 then 2.08 else 2.07))
      end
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
        egg(nil, P, K, 0.05, 0.09, 0.03, s * 0.82, 1.32, 1.36)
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
        for _, _t10 in { { red, 1.3, 0.77, 0.07 }, { blue, 1.22, 0.67, 0.09 } } do
          local c, z, y, h = _t10[1], _t10[2], _t10[3], _t10[4]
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
      bx(nil, P, color, 0.3, 0.26, 0.95, 0, 0.5, -0.05)
      bx(nil, P, "#ffffff", 0.31, 0.05, 0.7, 0, 0.55, -0.05)
      bx(nil, P, "#111111", 0.26, 0.09, 0.7, 0, 0.67, -0.16)
      bx(nil, P, color, 0.24, 0.16, 0.3, 0, 0.7, -0.62, 0.45)
      bx(nil, P, color, 0.28, 0.52, 0.16, 0, 0.74, 0.5, -0.35)
      bx(nil, P, "#ffd21f", 0.29, 0.05, 0.17, 0, 0.8, 0.49, -0.35)
      bx(nil, P, "#bfe6ff", 0.14, 0.12, 0.06, 0, 0.96, 0.62)
      bx(nil, P, "#111111", 0.6, 0.035, 0.035, 0, 1, 0.48)
      for _, m in { -1, 1 } do
        bx(nil, P, "#e0b84a", 0.02, 0.14, 0.02, m * 0.24, 1.08, 0.46)
        bx(nil, P, "#c8202a", 0.1, 0.06, 0.02, m * 0.27, 1.16, 0.46)
      end
      bx(nil, P, "#e0b84a", 0.05, 0.6, 0.05, 0, 0.6, 0.6, 0.35)
      bx(nil, P, "#d8dce0", 0.12, 0.13, 0.62, 0.17, 0.36, -0.42, 0.18)
      bx(nil, P, "#111111", 0.09, 0.09, 0.04, 0.17, 0.42, -0.74, 0.18)
      bx(nil, P, "#ff3030", 0.16, 0.05, 0.03, 0, 0.78, -0.74)
      for _, z in { 0.68, -0.58 } do
        cyl(nil, P, "#e0b84a", 0.15, 0.13, 0, 0.3, z)
      end
      addWheel(nil, 0, 0.3, 0.68, 0.3, 0.09)
      addWheel(nil, 0, 0.3, -0.58, 0.3, 0.12)
    elseif kind == "van" then
      bx(nil, P, color, 1.86, 1, 5, 0, 0.86, -0.05)
      bx(nil, P, color, 1.78, 0.76, 4.5, 0, 1.68, -0.28)
      bx(nil, P, color, 1.7, 0.1, 4.2, 0, 2.1, -0.35)
      bx(nil, P, "#1b2633", 1.8, 0.5, 3.9, 0, 1.68, -0.45)
      bx(nil, P, "#1b2633", 1.66, 0.74, 0.05, 0, 1.66, 2.03, -0.35)
      bx(nil, P, "#1b2633", 1.5, 0.5, 0.04, 0, 1.7, -2.54)
      for _, z in { 0.95, -0.35, -1.5 } do
        bx(nil, P, color, 1.82, 0.52, 0.09, 0, 1.68, z)
      end
      bx(nil, P, "#c8202a", 1.88, 0.09, 4.9, 0, 1.02, -0.05)
      bx(nil, P, "#2a2c30", 1.88, 0.24, 0.14, 0, 0.5, 2.46)
      bx(nil, P, "#2a2c30", 1.88, 0.24, 0.14, 0, 0.5, -2.56)
      bx(nil, P, "#3a3d42", 0.9, 0.16, 0.05, 0, 0.92, 2.46)
      for _, m in { -1, 1 } do
        bx(nil, P, "#ffffd8", 0.36, 0.2, 0.05, m * 0.68, 0.94, 2.46)
        bx(nil, P, "#b01818", 0.16, 0.42, 0.05, m * 0.82, 1.1, -2.56)
        bx(nil, P, "#2a2c30", 0.16, 0.22, 0.1, m * 1.02, 1.5, 1.85)
      end
      bx(nil, P, "#f4f4f0", 0.5, 0.13, 0.03, 0, 0.62, 2.54)
      for _, m in { -1, 1 } do
        for _, z in { 1.6, -1.6 } do
          addWheel(nil, m * 0.84, 0.36, z, 0.36, 0.26)
        end
      end
    elseif kind == "tuner" then
      local k = "#15161a"
      local glass = "#10151c"
      local gold = "#d9a93a"
      local lamp = "#fff3cf"
      prof(nil, P, color, { { -2, 0.22 }, { 2, 0.22 }, { 2.1, 0.36 }, { 2.09, 0.56 }, { 1.98, 0.68 }, { 0.9, 0.86 }, { -1.5, 0.92 }, { -2, 0.9 }, { -2.1, 0.64 }, { -2.08, 0.34 } }, 1.7, 0, 0.06)
      prof(nil, P, glass, { { 0.98, 0.84 }, { 0.2, 1.27 }, { -0.8, 1.3 }, { -1.72, 0.9 } }, 1.44, 0, 0.05)
      prof(nil, P, color, { { 0.3, 1.24 }, { 0.16, 1.315 }, { -0.82, 1.345 }, { -1, 1.24 }, { -0.8, 1.285 }, { 0.18, 1.255 } }, 1.42, 0, 0.02)
      for _, s in { -1, 1 } do
        prof(nil, P, color, { { 1.02, 0.84 }, { 0.24, 1.28 }, { 0.13, 1.28 }, { 0.9, 0.84 } }, 0.04, s * 0.71)
        prof(nil, P, color, { { -0.28, 0.86 }, { -0.3, 1.3 }, { -0.38, 1.3 }, { -0.38, 0.86 } }, 0.04, s * 0.71)
        prof(nil, P, color, { { -0.74, 1.32 }, { -0.98, 1.24 }, { -1.76, 0.88 }, { -1.2, 0.88 } }, 0.04, s * 0.71)
        bx(nil, P, k, 0.08, 0.1, 2, s * 0.85, 0.2, 0)
        bx(nil, P, k, 0.015, 0.018, 3.7, s * 0.852, 0.62, 0)
        bx(nil, P, k, 0.02, 0.03, 0.16, s * 0.856, 0.74, -0.24)
        bx(nil, P, color, 0.2, 0.11, 0.13, s * 0.88, 0.95, 0.62)
        bx(nil, P, k, 0.17, 0.08, 0.02, s * 0.88, 0.95, 0.55)
        bx(nil, P, lamp, 0.4, 0.1, 0.1, s * 0.58, 0.6, 2.03, 0.25)
        bx(nil, P, k, 0.44, 0.025, 0.1, s * 0.58, 0.665, 2, 0.25)
        cyl(nil, P, "#ffd86b", 0.055, 0.04, s * 0.6, 0.36, 2.1, "z", 12)
        for _, x in { 0.46, 0.68 } do
          cyl(nil, P, "#e11d1d", 0.075, 0.05, s * x, 0.72, -2.08, "z", 14)
          cyl(nil, P, "#ff8a7a", 0.03, 0.06, s * x, 0.72, -2.085, "z", 10)
        end
        cyl(nil, P, "#d8dce2", 0.06, 0.26, s * 0.42, 0.26, -2.06, "z", 14)
        cyl(nil, P, "#0c0c0e", 0.047, 0.27, s * 0.42, 0.26, -2.07, "z", 14)
        prof(nil, P, k, { { -1.62, 0.9 }, { -1.72, 1.2 }, { -1.84, 1.2 }, { -1.8, 0.9 } }, 0.035, s * 0.56)
        bx(nil, P, color, 0.03, 0.2, 0.34, s * 0.85, 1.22, -1.8)
        for _, z in { 1.28, -1.28 } do
          cyl(nil, P, k, 0.37, 0.06, s * 0.836, 0.33, z, "x", 22)
          cyl(nil, P, gold, 0.215, 0.012, s * 0.906, 0.32, z, "x", 20)
          cyl(nil, P, k, 0.15, 0.014, s * 0.907, 0.32, z, "x", 20)
          do
            for i = 0, 4 do
              bx(nil, P, gold, 0.016, 0.044, 0.4, s * 0.908, 0, 0, i * math.pi / 5)
              R.at(P, -1):translate(0, 0.32, z)
            end
          end
          cyl(nil, P, "#e8e8ea", 0.04, 0.02, s * 0.91, 0.32, z, "x", 10)
        end
      end
      bx(nil, P, k, 1.7, 0.03, 0.3, 0, 1.22, -1.8, 0.08)
      prof(nil, P, k, { { 1.93, 0.7 }, { 0.96, 0.862 }, { 0.96, 0.872 }, { 1.93, 0.712 } }, 1.34)
      bx(nil, P, "#2a2c32", 0.42, 0.05, 0.4, 0, 0.83, 1.35, 0.165)
      bx(nil, P, k, 1, 0.17, 0.05, 0, 0.43, 2.09)
      bx(nil, P, k, 1.74, 0.035, 0.24, 0, 0.17, 2.06)
      bx(nil, P, k, 1.5, 0.16, 0.06, 0, 0.3, -2.08)
      bx(nil, P, "#f4f4f0", 0.46, 0.12, 0.02, 0, 0.56, 2.115)
      bx(nil, P, "#f4f4f0", 0.46, 0.12, 0.02, 0, 0.56, -2.11)
      for _, m in { -1, 1 } do
        for _, z in { 1.28, -1.28 } do
          addWheel(nil, m * 0.79, 0.32, z, 0.32, 0.22)
        end
      end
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
      local function ball(_, c, sx, sy, sz, x, y, z, seg)
        if seg == nil then
          seg = 16
        end
        local q = THREE.SphereGeometry.new(1, seg, 12)
        q:scale(sx, sy, sz)
        q:translate(x, y, z)
        table.insert(P, (colored(nil, q, c)))
      end
      local function line_(_, c, r, pts)
        do
          for i = 1, #pts - 1 do
            bar(nil, P, c, r, pts[i], pts[i + 1], r, 7)
          end
        end
      end
      loft(nil, P, color, { { 0.05, 0.475, 0.1, 0.17 }, { 0, 0.5, 0.145, 0.2 }, { -0.14, 0.525, 0.18, 0.205 }, { -0.32, 0.555, 0.2, 0.19 }, { -0.5, 0.59, 0.2, 0.168 }, { -0.66, 0.63, 0.178, 0.135 }, { -0.79, 0.665, 0.14, 0.1 }, { -0.885, 0.69, 0.09, 0.066 }, { -0.92, 0.698, 0.05, 0.04 } }, "z", 2.5, 22)
      loft(nil, P, color, { { 0.235, 0.345, 0.15, 0.05 }, { 0.33, 0.405, 0.195, 0.062 }, { 0.46, 0.452, 0.215, 0.07 }, { 0.6, 0.462, 0.212, 0.07 }, { 0.73, 0.447, 0.192, 0.064 }, { 0.85, 0.42, 0.15, 0.056 }, { 0.94, 0.392, 0.1, 0.05 } }, "y", 2.3, 22)
      loft(nil, P, gr, { { 0.25, 0.3, 0.13, 0.045 }, { 0.36, 0.352, 0.172, 0.052 }, { 0.5, 0.396, 0.188, 0.056 }, { 0.66, 0.402, 0.182, 0.056 }, { 0.8, 0.384, 0.145, 0.05 }, { 0.88, 0.366, 0.1, 0.044 } }, "y", 2.4, 18)
      loft(nil, P, color, { { 0.27, 1, 0.055, 0.032 }, { 0.33, 1.003, 0.092, 0.05 }, { 0.42, 1, 0.118, 0.066 }, { 0.5, 0.992, 0.112, 0.066 }, { 0.555, 0.985, 0.085, 0.054 } }, "z", 2.2, 20)
      if gi then
        ball(nil, sil, 0.082, 0.082, 0.03, 0, 0.99, 0.55)
        ball(nil, "#fffdf0", 0.068, 0.068, 0.034, 0, 0.99, 0.556)
      else
        ball(nil, sil, 0.09, 0.06, 0.02, 0, 0.985, 0.553)
        ball(nil, "#fffdf0", 0.076, 0.047, 0.024, 0, 0.985, 0.556)
      end
      bx(nil, P, k, 0.12, 0.012, 0.07, 0, 1.052, 0.36, 0.25)
      do
        local function rim(_, r, h, w, k_)
          return R.A_from({ length = 11 }, function(_, _, i)
            local a = (i / 10 - 0.5) * math.pi * k_
            return THREE.Vector2.new(r + math.cos(a) * h, math.sin(a) * w)
          end)
        end
        local out = rim(nil, 0.255, 0.062, 0.088, 1)
        local q = THREE.LatheGeometry.new(R.join_(true, out, true, R.reverse(rim(nil, 0.25, 0.052, 0.08, 1)), false, out[1]), 26, 0.62, 2.42)
        q:rotateZ(math.pi / 2)
        q:translate(0, 0.24, 0.66)
        table.insert(F, (colored(nil, q, color)))
      end
      bx(nil, P, color, 0.34, 0.075, 0.4, 0, 0.215, 0.13)
      bx(nil, P, k, 0.31, 0.014, 0.37, 0, 0.258, 0.13)
      for _, x in { -0.1, -0.05, 0, 0.05, 0.1 } do
        bx(nil, P, gr, 0.012, 0.006, 0.34, x, 0.267, 0.13)
      end
      loft(nil, P, k, { { 0.03, 0.715, 0.075, 0.02 }, { -0.04, 0.728, 0.118, 0.034 }, { -0.24, 0.735, 0.15, 0.044 }, { -0.44, 0.748, 0.154, 0.046 }, { -0.6, 0.768, 0.14, 0.044 }, { -0.73, 0.782, 0.108, 0.036 }, { -0.78, 0.785, 0.07, 0.022 } }, "z", 2.6, 18)
      loft(nil, P, tan, { { 0.01, 0.738, 0.066, 0.016 }, { -0.05, 0.755, 0.106, 0.03 }, { -0.24, 0.762, 0.136, 0.038 }, { -0.42, 0.774, 0.14, 0.04 }, { -0.58, 0.796, 0.127, 0.038 }, { -0.7, 0.81, 0.1, 0.03 }, { -0.755, 0.81, 0.062, 0.018 } }, "z", 2.5, 18)
      bx(nil, P, sil, 0.27, 0.004, 0.006, 0, 0.8, -0.32)
      for _, m in { -1, 1 } do
        line_(nil, sil, 0.011, { { m * 0.125, 0.78, -0.62 }, { m * 0.132, 0.83, -0.78 }, { m * 0.105, 0.845, -0.89 }, { 0, 0.848, -0.915 } })
        if gi then
          ball(nil, color, 0.05, 0.115, 0.27, m * 0.165, 0.56, -0.46, 18)
          ball(nil, "#f7f1df", 0.012, 0.034, 0.17, m * 0.207, 0.55, -0.45)
        else
          line_(nil, sil, 0.0065, { { m * 0.174, 0.6, -0.1 }, { m * 0.199, 0.63, -0.32 }, { m * 0.198, 0.662, -0.5 }, { m * 0.172, 0.7, -0.68 }, { m * 0.13, 0.722, -0.8 } })
        end
        line_(nil, sil, 0.007, { { m * 0.2, 0.35, 0.405 }, { m * 0.222, 0.5, 0.455 }, { m * 0.218, 0.63, 0.46 }, { m * 0.194, 0.76, 0.44 }, { m * 0.13, 0.89, 0.41 } })
        if gi then
          ball(nil, sil, 0.036, 0.036, 0.014, m * 0.128, 0.72, 0.488)
          ball(nil, "#ff9a2a", 0.029, 0.029, 0.018, m * 0.128, 0.72, 0.492)
        else
          ball(nil, "#ff9a2a", 0.012, 0.055, 0.016, m * 0.135, 0.735, 0.492)
        end
        if not gi then
          R.at(P, -1):translate(-m * 0.135, -0.735, 0):rotateZ(-m * 0.5):translate(m * 0.135, 0.735, 0)
        end
        ball(nil, "#ff9a2a", 0.034, 0.018, 0.02, m * 0.09, 0.672, -0.885)
        bar(nil, P, k, 0.013, { m * 0.08, 1, 0.35 }, { m * 0.25, 1.025, 0.305 })
        bar(nil, P, k, 0.019, { m * 0.2, 1.017, 0.318 }, { m * 0.32, 1.032, 0.285 })
        bar(nil, P, sil, 0.0065, { m * 0.18, 1.01, 0.375 }, { m * 0.3, 1.02, 0.335 })
        line_(nil, sil, 0.006, { { m * 0.17, 1.02, 0.335 }, { m * 0.215, 1.12, 0.345 }, { m * 0.245, 1.17, 0.345 } })
        ball(nil, sil, 0.05, 0.04, 0.014, m * 0.265, 1.2, 0.348)
        ball(nil, "#aebfce", 0.043, 0.033, 0.006, m * 0.265, 1.2, 0.337)
        bar(nil, F, gr, 0.02, { m * 0.072, 0.5, 0.52 }, { m * 0.072, 0.24, 0.66 })
        bar(nil, P, sil, 0.026, { m * 0.125, 0.5, -0.56 }, { m * 0.125, 0.27, -0.6 }, 0.02)
      end
      if gi then
        for _, y in { 0.52, 0.55, 0.58 } do
          bx(nil, P, k, 0.13, 0.012, 0.012, 0, y, 0.528)
        end
        line_(nil, sil, 0.009, { { -0.13, 0.655, 0.5 }, { -0.06, 0.64, 0.526 }, { 0, 0.636, 0.532 }, { 0.06, 0.64, 0.526 }, { 0.13, 0.655, 0.5 } })
      else
        line_(nil, sil, 0.011, { { 0, 0.4, 0.507 }, { 0, 0.55, 0.533 }, { 0, 0.7, 0.522 }, { 0, 0.82, 0.488 }, { 0, 0.93, 0.443 } })
      end
      if not gi then
        ball(nil, sil, 0.026, 0.026, 0.01, 0, 0.635, 0.532)
      end
      ball(nil, "#d81c1c", 0.075, 0.028, 0.022, 0, 0.7, -0.905)
      bx(nil, P, k, 0.13, 0.2, 0.02, 0, 0.5, -0.85, 0.32)
      bx(nil, P, "#f4f4f0", 0.15, 0.1, 0.008, 0, 0.5, -0.866, 0.32)
      bx(nil, P, "#80868e", 0.1, 0.14, 0.4, 0.125, 0.25, -0.4)
      cyl(nil, P, "#6b7078", 0.075, 0.12, 0.13, 0.25, -0.24, "x", 16)
      bx(nil, P, k, 0.2, 0.16, 0.3, 0, 0.29, -0.16)
      bar(nil, P, k, 0.045, { -0.15, 0.25, -0.24 }, { -0.165, 0.3, -0.76 }, 0.056, 14)
      bar(nil, P, sil, 0.051, { -0.155, 0.268, -0.42 }, { -0.161, 0.29, -0.64 }, 0.056, 14)
      bar(nil, P, gr, 0.03, { -0.165, 0.3, -0.75 }, { -0.166, 0.302, -0.785 }, 0.03, 12)
      bar(nil, P, sil, 0.006, { 0.1, 0.2, 0 }, { 0.19, 0.03, 0.03 })
      for _, z in { 0.66, -0.6 } do
        add_(nil, cast(nil, 0.24, 0.1, sil), 0, 0.24, z)
      end
      raise = 0.018
    elseif kind == "jeep" then
      local dk = "#2c3122"
      local g2 = "#3c4430"
      bx(nil, P, color, 1.86, 0.5, 4.1, 0, 0.92, 0)
      bx(nil, P, color, 1.8, 0.2, 1.35, 0, 1.24, 1.32)
      bx(nil, P, dk, 1.9, 0.12, 4.2, 0, 0.66, 0)
      bx(nil, P, g2, 1.74, 0.78, 2.5, 0, 1.56, -0.72)
      bx(nil, P, "#1b2420", 1.78, 0.44, 0.92, 0, 1.56, 0.02)
      bx(nil, P, "#1b2420", 1.6, 0.5, 0.05, 0, 1.52, 0.6, -0.2)
      bx(nil, P, g2, 1.78, 0.07, 2.56, 0, 1.97, -0.72)
      for _, z in { -1.9, -1.2, -0.5 } do
        bx(nil, P, dk, 1.8, 0.035, 0.05, 0, 2.02, z)
      end
      bx(nil, P, dk, 1.3, 0.34, 0.05, 0, 1, 2.06)
      do
        for i = 0, 5 do
          bx(nil, P, color, 0.05, 0.3, 0.06, -0.45 + i * 0.18, 1, 2.07)
        end
      end
      for _, m in { -1, 1 } do
        cyl(nil, P, "#fff6cf", 0.11, 0.06, m * 0.74, 1.05, 2.06, "z", 12)
        bx(nil, P, "#8a1414", 0.12, 0.16, 0.05, m * 0.8, 1.02, -2.07)
        bx(nil, P, dk, 0.24, 0.1, 1, m * 0.92, 1.2, 1.4)
        bx(nil, P, dk, 0.24, 0.1, 1, m * 0.92, 1.2, -1.35)
        bx(nil, P, dk, 0.05, 0.16, 0.2, m * 0.98, 1.4, 0.72)
      end
      bx(nil, P, dk, 1.9, 0.18, 0.16, 0, 0.62, 2.16)
      bx(nil, P, dk, 1.9, 0.18, 0.12, 0, 0.62, -2.12)
      cyl(nil, P, "#17181a", 0.42, 0.2, 0.3, 1.25, -2.18, "z", 16)
      cyl(nil, P, color, 0.18, 0.22, 0.3, 1.25, -2.18, "z", 10)
      bx(nil, P, "#1c1e18", 0.02, 1.3, 0.02, -0.8, 2.3, -1.9)
      for _, m in { -1, 1 } do
        for _, z in { 1.38, -1.34 } do
          addWheel(nil, m * 0.84, 0.44, z, 0.44, 0.28)
        end
      end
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
        for _, z in { 2.05, -1.55, -2.7 } do
          addWheel(nil, m * 0.92, 0.5, z, 0.5, 0.32)
        end
      end
    elseif kind == "bicycle" then
      bx(nil, P, color, 0.05, 0.05, 0.85, 0, 0.62, 0.02, 0)
      bx(nil, P, color, 0.05, 0.55, 0.05, 0, 0.55, -0.22, 0.25)
      bx(nil, P, color, 0.05, 0.6, 0.05, 0, 0.6, 0.42, -0.3)
      bx(nil, P, "#222", 0.16, 0.06, 0.26, 0, 0.88, -0.3)
      bx(nil, P, "#333", 0.55, 0.03, 0.03, 0, 0.98, 0.5)
      bx(nil, P, "#888", 0.36, 0.2, 0.26, 0, 0.88, 0.66)
      addWheel(nil, 0, 0.34, 0.55, 0.34, 0.05)
      addWheel(nil, 0, 0.34, -0.52, 0.34, 0.05)
    else
      bx(nil, P, color, 1.8, 0.55, 4.9, 0, 0.75, 0)
      bx(nil, P, color, 1.72, 0.65, 1.9, 0, 1.35, 0.55)
      bx(nil, P, "#1d2a3a", 1.74, 0.45, 0.05, 0, 1.4, 1.48, 0.3)
      bx(nil, P, "#1d2a3a", 1.74, 0.4, 1.5, 0, 1.4, 0.5)
      bx(nil, P, color, 1.75, 0.08, 1.85, 0, 1.7, 0.55)
      bx(nil, P, "#2a2a2a", 1.8, 0.45, 0.12, 0, 1.25, -2.4)
      bx(nil, P, "#2a2a2a", 0.08, 0.45, 2.3, 0.88, 1.25, -1.25)
      bx(nil, P, "#2a2a2a", 0.08, 0.45, 2.3, -0.88, 1.25, -1.25)
      bx(nil, P, "#e8e8e8", 1.7, 0.2, 0.1, 0, 0.7, 2.47)
      bx(nil, P, "#ffffcc", 0.35, 0.15, 0.05, 0.6, 0.95, 2.46)
      bx(nil, P, "#ffffcc", 0.35, 0.15, 0.05, -0.6, 0.95, 2.46)
      bx(nil, P, "#aa1111", 0.2, 0.25, 0.05, 0.75, 1, -2.47)
      bx(nil, P, "#aa1111", 0.2, 0.25, 0.05, -0.75, 1, -2.47)
      for _, s in { -1, 1 } do
        for _, z in { 1.55, -1.55 } do
          addWheel(nil, s * 0.82, 0.38, z, 0.38, 0.28)
        end
      end
      do
        bx(nil, P, "#6d1220", 1.83, 0.22, 4.92, 0, 0.62, 0)
        bx(nil, P, "#6d1220", 1.735, 0.1, 1.3, 0, 1.055, 1.82)
        bx(nil, P, color, 1.78, 0.62, 2.35, 0, 1.38, -1.28)
        bx(nil, P, "#1d2a3a", 1.8, 0.3, 1.8, 0, 1.44, -1.3)
        bx(nil, P, color, 1.74, 0.07, 2.4, 0, 1.71, -1.28)
        bx(nil, P, "#17181b", 1.7, 0.34, 0.12, 0, 0.72, 2.55)
        bx(nil, P, "#17181b", 1.36, 0.05, 0.3, 0, 1.77, 0.55)
        bx(nil, P, "#17181b", 0.02, 0.9, 0.02, 0.7, 2.1, -0.4)
      end
    end
    local W_ = R.map(wheels, function(_, _p11)
      local geo, x, y, z = _p11[1], _p11[2], _p11[3], _p11[4]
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
    local _t12 = litMat(nil, { map = t, transparent = true, alphaTest = 0.35 })
    signs[key] = _t12
    return _t12
  end
  local function letter(self, v, text, color, spots)
    local l = R.map(spots, function(_, _p13)
      local w = _p13[1]
      local x = _p13[2]
      local y = _p13[3]
      local z = _p13[4]
      local ry = _p13[5]
      local rx = _p13[6]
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
    local _t14 = THREE.CanvasTexture.new(c)
    smokeT = _t14
    return _t14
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
    local _t15 = THREE.CanvasTexture.new(c)
    glowT = _t15
    return _t15
  end
  E.glowTex = glowTex
end
