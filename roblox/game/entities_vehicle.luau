-- Made from the web game's src/entities/vehicle.js by roblox/tools/build.mjs. Change that file, not this one.
--!nocheck
--!nolint
return function(R, M, W)
local E = M["entities/vehicle"]
local len, ix, T, S, add, iter, nan = R.len, R.ix, R.T, R.S, R.add, R.iter, 0 / 0
local function round(x) return math.floor(x + 0.5) end
local function trunc(x) return x < 0 and math.ceil(x) or math.floor(x) end
local function hypot(a, b) return math.sqrt(a * a + b * b) end
local random = R.random
  local THREE = M["lib/three"]
  local litMat = M["lib/builder"].litMat
  local mergeGeometries = M["lib/three"].mergeGeometries
  local G = M["core/game"].G
  local clamp = M["core/util"].clamp
  local damp = M["core/util"].damp
  local dampAngle = M["core/util"].dampAngle
  local lerp = M["core/util"].lerp
  local rng = M["core/util"].rng
  local angleDiff = M["core/util"].angleDiff
  local roadAt = M["world/campus"].roadAt
  local roadLength = M["world/campus"].roadLength
  local roadNearest = M["world/campus"].roadNearest
  local roadZAt = M["world/campus"].roadZAt
  local BOUNDS = M["world/campus"].BOUNDS
  local Humanoid = M["entities/humanoid"].Humanoid
  local villagerLook = M["entities/looks"].villagerLook
  local FONT = M["lib/textures"].FONT
  local calm = M["entities/chassis"].calm
  local follow = M["entities/chassis"].follow
  local loosen = M["entities/chassis"].loosen
  local tumble = M["entities/chassis"].tumble
  local right = M["entities/chassis"].right
  local pose = M["entities/chassis"].pose
  local place = M["entities/chassis"].place
  local tilt = M["entities/chassis"].tilt
  local settle = M["entities/chassis"].settle
  local loft = M["lib/shapes"].loft
  local glowTex
  local vmatC = nil
  local wheelC = nil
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
  local function rideY(_, spec, H) return spec.seatY + 0.06 - 0.52 * (H or nan) end
  local function wheelF(_)
    local _t4 = wheelC
    if not T(_t4) then
      local _t3 = litMat(nil, { color = 1776413 }, { roughness = 0.85 })
      wheelC = _t3
      _t4 = _t3
    end
    return _t4
  end
  local function colored(self, geo, color)
    local g = if T(geo.index) then geo:toNonIndexed() else geo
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
    local s = THREE.Shape.new(R.map(pts, function(_, _p5)
      local z, y = _p5[1], _p5[2]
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
  local SPECS = R.ord({
    bike = {
    name = "มอเตอร์ไซค์",
    max = 17,
    accel = 6.5,
    brake = 14,
    rev = 2.5,
    wheelbase = 1.25,
    steer = 0.6,
    r = 0.38,
    len = 0.65,
    seatY = 0.72,
    eye = 0.9,
    camDist = 3.6,
    wheelR = 0.3,
    engine = "bike",
    lean = true
  },
    bicycle = R.nul({
    name = "จักรยาน",
    max = 8.5,
    accel = 3.2,
    brake = 9,
    rev = 1.2,
    wheelbase = 1.05,
    steer = 0.7,
    r = 0.32,
    len = 0.55,
    seatY = 0.85,
    eye = 0.82,
    camDist = 3.2,
    wheelR = 0.34,
    engine = nil,
    lean = true
  }, "engine"),
    pickup = {
    name = "รถกระบะ",
    max = 24,
    accel = 5.5,
    brake = 12,
    rev = 4,
    wheelbase = 3,
    steer = 0.55,
    r = 0.95,
    len = 1.55,
    seatY = 0.75,
    eye = 0.62,
    camDist = 6.5,
    wheelR = 0.38,
    engine = "car",
    voice = "diesel",
    lean = false,
    car = true
  },
    van = {
    name = "รถตู้",
    max = 23,
    accel = 4.8,
    brake = 12,
    rev = 4,
    wheelbase = 3.1,
    steer = 0.55,
    r = 1,
    len = 1.75,
    seatY = 1.05,
    eye = 0.62,
    camDist = 7.4,
    wheelR = 0.36,
    engine = "car",
    voice = "diesel",
    lean = false,
    car = true
  },
    redbike = {
    name = "มอไซค์แต่งน้ากบ",
    tuned = true,
    max = 32,
    accel = 9.6,
    brake = 17,
    rev = 2.5,
    wheelbase = 1.25,
    steer = 0.6,
    r = 0.38,
    len = 0.65,
    seatY = 0.66,
    eye = 0.9,
    camDist = 3.6,
    wheelR = 0.3,
    engine = "bike",
    voice = "tuned",
    lean = true
  },
    tuner = {
    name = "รถแต่งครูบอล",
    tuned = true,
    max = 41.7,
    accel = 11.5,
    brake = 20,
    rev = 5,
    wheelbase = 2.56,
    steer = 0.55,
    r = 0.88,
    len = 1.3,
    seatY = 0.42,
    eye = 0.68,
    camDist = 6,
    wheelR = 0.32,
    engine = "car",
    voice = "racer",
    lean = false,
    car = true,
    tinted = true
  },
    chengA = {
    name = "มอไซค์แต่งของตูน 6/3",
    tuned = true,
    max = 33.4,
    accel = 10,
    brake = 17,
    rev = 2.5,
    wheelbase = 1.25,
    steer = 0.6,
    r = 0.36,
    len = 0.65,
    seatY = 0.66,
    eye = 0.9,
    camDist = 3.6,
    wheelR = 0.3,
    engine = "bike",
    voice = "tuned",
    lean = true
  },
    chengB = {
    name = "มอไซค์แต่งของดรีม 6/3",
    tuned = true,
    max = 33.4,
    accel = 10,
    brake = 17,
    rev = 2.5,
    wheelbase = 1.25,
    steer = 0.6,
    r = 0.36,
    len = 0.65,
    seatY = 0.66,
    eye = 0.9,
    camDist = 3.6,
    wheelR = 0.3,
    engine = "bike",
    voice = "tuned",
    lean = true
  },
    filano = {
    name = "แกรนด์ฟิลาโน่ของป้าจิ๊บ",
    max = 17,
    accel = 6,
    brake = 13,
    rev = 2.5,
    wheelbase = 1.26,
    steer = 0.62,
    r = 0.38,
    len = 0.62,
    seatY = 0.77,
    eye = 0.9,
    camDist = 3.6,
    wheelR = 0.24,
    engine = "bike",
    lean = true
  },
    giorno = {
    name = "จีออโน่ของกีกี้ 5/3",
    max = 17.5,
    accel = 6.4,
    brake = 13,
    rev = 2.5,
    wheelbase = 1.24,
    steer = 0.62,
    r = 0.38,
    len = 0.62,
    seatY = 0.77,
    eye = 0.9,
    camDist = 3.6,
    wheelR = 0.24,
    engine = "bike",
    lean = true
  },
    police = {
    name = "รถตำรวจ",
    max = 27,
    accel = 7,
    brake = 14,
    rev = 5,
    wheelbase = 3,
    steer = 0.6,
    r = 0.95,
    len = 1.55,
    seatY = 0.75,
    eye = 0.62,
    camDist = 6.5,
    wheelR = 0.38,
    engine = "car",
    voice = "diesel",
    lean = false,
    car = true
  },
    jeep = {
    name = "รถทหาร",
    max = 24,
    accel = 6.5,
    brake = 13,
    rev = 5,
    wheelbase = 2.7,
    steer = 0.6,
    r = 0.98,
    len = 1.35,
    seatY = 0.85,
    eye = 0.62,
    camDist = 6.5,
    wheelR = 0.44,
    engine = "car",
    voice = "diesel",
    lean = false,
    car = true
  },
    army = {
    name = "รถบรรทุกทหาร",
    max = 19,
    accel = 4.4,
    brake = 11,
    rev = 4,
    wheelbase = 3.7,
    steer = 0.6,
    r = 1.1,
    len = 2.2,
    seatY = 1.35,
    eye = 0.7,
    camDist = 9,
    wheelR = 0.5,
    engine = "car",
    voice = "diesel",
    lean = false,
    car = true
  }
  }, "bike|bicycle|pickup|van|redbike|tuner|chengA|chengB|filano|giorno|police|jeep|army")
  for _, _t6 in R.O_entries({
    bike = { seat = { 0, -0.15 }, stand = { 0.62, -0.05 }, mountT = 0.8 },
    redbike = { seat = { 0, -0.15 }, stand = { 0.62, -0.05 }, mountT = 0.8 },
    bicycle = { seat = { 0, -0.15 }, stand = { 0.55, -0.05 }, mountT = 0.75 },
    pickup = { seat = { -0.4, 0.45 }, view = { 1.72, 1.6 }, stand = { 1.4, 0.35 }, mountT = 1.15, door = { x = 0.9, y = 0.5, z = 1.2, h = 1.12, w = 1.05 } },
    police = { seat = { -0.4, 0.45 }, view = { 1.72, 1.6 }, stand = { 1.4, 0.35 }, mountT = 1.15, door = { x = 0.9, y = 0.5, z = 1.2, h = 1.12, w = 1.05 } },
    jeep = { seat = { -0.42, 0.2 }, view = { 1.85, 0.8 }, stand = { 1.45, 0.1 }, mountT = 1.15, door = { x = 0.93, y = 0.62, z = 0.95, h = 1.1, w = 0.98 } },
    army = { seat = { -0.45, 2.1 }, view = { 2.6, 2.95 }, stand = { 1.6, 2 }, mountT = 1.3, door = { x = 1.07, y = 0.95, z = 2.65, h = 1.35, w = 1 } },
    tuner = { seat = { -0.38, 0.05 }, view = { 1.42, 0.5 }, stand = { 1.36, 0.1 }, mountT = 1.15, door = { x = 0.87, y = 0.26, z = 0.72, h = 0.96, w = 1.12 } },
    chengA = { seat = { 0, -0.15 }, stand = { 0.62, -0.05 }, mountT = 0.8 },
    chengB = { seat = { 0, -0.15 }, stand = { 0.62, -0.05 }, mountT = 0.8 },
    filano = { seat = { 0, -0.15 }, stand = { 0.64, -0.05 }, mountT = 0.8 },
    giorno = { seat = { 0, -0.15 }, stand = { 0.64, -0.05 }, mountT = 0.8 },
    van = { seat = { -0.4, 1.35 }, view = { 1.98, 2.25 }, stand = { 1.42, 1.2 }, mountT = 1.15, door = { x = 0.94, y = 0.42, z = 1.85, h = 1.55, w = 1.05 } }
  }) do
    local k, o = _t6[1], _t6[2]
    R.O_assign(SPECS[ix(k)], o)
  end
  for _, _t7 in R.O_entries({
    bicycle = 85,
    bike = 190,
    redbike = 190,
    pickup = 1700,
    van = 2000,
    tuner = 1200,
    chengA = 180,
    chengB = 180,
    filano = 165,
    giorno = 160,
    police = 1900,
    jeep = 1900,
    army = 5200
  }) do
    local k, mass = _t7[1], _t7[2]
    SPECS[ix(k)].mass = mass
  end
  for _, _t8 in R.O_entries({
    bike = { 0, 0.63, 0.33, 0.93, 1.05, 0.5 },
    redbike = { 0, 0.63, 0.32, 0.93, 1.1, 0.5 },
    chengA = { 0, 0.63, 0.31, 0.95, 1.1, 0.5 },
    chengB = { 0, 0.63, 0.31, 0.95, 1.1, 0.5 },
    filano = { 0, 0.63, 0.32, 0.92, 1.1, 0.48 },
    giorno = { 0, 0.63, 0.33, 0.92, 1.1, 0.48 },
    bicycle = { 0, 0.54, 0.28, 0.87, 1, 0.5 },
    pickup = { 0.82, 1.55, 0.95, 2.5, 1.74, 0.66, { -0.3, 1.4 } },
    police = { 0.82, 1.55, 0.95, 2.5, 1.77, 0.66, { -2.2, 1.4 } },
    van = { 0.84, 1.6, 0.98, 2.58, 2.15, 0.8, { -2.4, 1.7 } },
    tuner = { 0.79, 1.28, 0.95, 2.18, 1.35, 0.48, { -0.9, 0.5 } },
    jeep = { 0.84, 1.36, 0.95, 2.15, 2, 0.78, { -1.9, 0.5 } },
    army = { 0.92, 2.1, 1.1, 3.4, 2.9, 1.1, { -3.2, 2.7 } }
  }) do
    local k = _t8[1]
    local _t9 = _t8[2]
    local track, axle, half, nose, top, com, roof = _t9[1], _t9[2], _t9[3], _t9[4], _t9[5], _t9[6], _t9[7]
    R.O_assign(SPECS[ix(k)], { track = track, axle = axle, half = half, nose = nose, top = top, com = com, roof = roof })
  end
  local function ss(_, a, b, x)
    local t = clamp(nil, (x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)
  end
  local function mountAt(self, spec, H, u, side)
    local ry = rideY(nil, spec, H)
    local sx, sz = spec.seat[1], spec.seat[2]
    local tx, tz = spec.stand[1], spec.stand[2]
    if T(spec.car) then
      local k_ = ss(nil, 0.3, 0.74, u)
      return {
        x = lerp(nil, R.num(side) * tx, sx, k_),
        y = lerp(nil, 0, ry, ss(nil, 0.34, 0.8, u)),
        z = lerp(nil, tz, sz, k_),
        h = lerp(nil, -side * math.pi / 2, 0, ss(nil, 0.36, 0.86, u)),
        door = ss(nil, 0, 0.26, u) * (1 - ss(nil, 0.8, 1, u))
      }
    end
    local k = ss(nil, 0.3, 0.8, u)
    return {
      x = lerp(nil, R.num(side) * tx, sx, k),
      y = lerp(nil, 0, ry, ss(nil, 0.4, 0.88, u)) + 0.09 * math.sin(math.pi * ss(nil, 0.25, 0.85, u)),
      z = lerp(nil, tz, sz, k),
      h = -side * 0.45 * (1 - ss(nil, 0, 0.42, u)),
      door = 0
    }
  end
  local function buildModel(self, kind, color)
    local P = {}
    local g = THREE.Group.new()
    local wheels = {}
    local W_ = {}
    local function addWheel(_, x, y, z, r, w)
      local wg = THREE.CylinderGeometry.new(r, r, w, 14)
      wg:rotateZ(math.pi / 2)
      local m = THREE.Mesh.new(wg, wheelF(nil))
      m.position:set(x, y, z)
      m.castShadow = true
      g:add(m)
      table.insert(wheels, m)
      local wc = wg:clone()
      wc:translate(x, y, z)
      table.insert(W_, (colored(nil, wc, "#1b1b1d")))
    end
    if kind == "bike" then
      bx(nil, P, color, 0.34, 0.28, 0.9, 0, 0.52, -0.05)
      bx(nil, P, "#1a1a1a", 0.3, 0.12, 0.62, 0, 0.72, -0.12)
      bx(nil, P, color, 0.3, 0.5, 0.18, 0, 0.75, 0.5, -0.35)
      bx(nil, P, "#dddddd", 0.12, 0.14, 0.06, 0, 0.98, 0.62)
      bx(nil, P, "#333", 0.7, 0.04, 0.04, 0, 1.02, 0.5)
      bx(nil, P, "#666", 0.05, 0.6, 0.05, 0, 0.62, 0.6, 0.35)
      bx(nil, P, "#aa1111", 0.14, 0.06, 0.04, 0, 0.66, -0.55)
      bx(nil, P, "#555", 0.1, 0.1, 0.5, 0.15, 0.3, -0.35)
      bx(nil, P, "#222", 0.22, 0.06, 0.3, 0, 0.32, 0.12)
      addWheel(nil, 0, 0.3, 0.68, 0.3, 0.1)
      addWheel(nil, 0, 0.3, -0.58, 0.3, 0.12)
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
        bar(nil, P, sil, 0.016, { m * 0.062, 0.6, 0.555 }, { m * 0.062, 0.3, 0.68 })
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
          local g_ = THREE.CylinderGeometry.new(0.034, 0.034, 0.012, 14)
          g_:rotateX(math.pi / 2)
          g_:translate(m * 0.222, 1.09, 0.35)
          table.insert(P, (colored(nil, g_, k)))
        end
        bar(nil, P, sil, 0.011, { m * 0.09, 0.27, 0 }, { m * 0.21, 0.27, 0.02 })
        bx(nil, P, "#ff9a2a", 0.05, 0.025, 0.03, m * 0.12, 0.72, -0.83)
      end
      prof(nil, P, color, { { 0.3, 0.92 }, { 0.44, 0.9 }, { 0.54, 0.96 }, { 0.5, 1.02 }, { 0.36, 1.03 } }, 0.2, 0, 0.02)
      bx(nil, P, "#f4f8ff", 0.13, 0.055, 0.04, 0, 0.962, 0.53, -0.4)
      bx(nil, P, k, 0.11, 0.02, 0.09, 0, 1.035, 0.4)
      prof(nil, P, color, { { 0.5, 0.585 }, { 0.62, 0.628 }, { 0.76, 0.62 }, { 0.9, 0.55 }, { 0.76, 0.605 }, { 0.62, 0.612 } }, 0.07, 0, 0.004)
      cyl(nil, P, sil, 0.1, 0.006, 0.05, 0.3, 0.68, "x", 18)
      cyl(nil, P, sil, 0.085, 0.006, 0.06, 0.3, -0.58, "x", 18)
      bar(nil, P, sil, 0.018, { -0.05, 0.31, 0.27 }, { -0.11, 0.21, 0.12 })
      bar(nil, P, sil, 0.018, { -0.11, 0.21, 0.12 }, { -0.13, 0.25, -0.22 })
      bar(nil, P, sil, 0.024, { -0.13, 0.25, -0.22 }, { -0.15, 0.42, -0.78 }, 0.046, 14)
      bar(nil, P, k, 0.034, { -0.15, 0.42, -0.779 }, { -0.1503, 0.4215, -0.785 }, 0.034, 12)
      bx(nil, P, "#e01818", 0.11, 0.035, 0.03, 0, 0.745, -0.9)
      bx(nil, P, "#f4f4f0", 0.15, 0.1, 0.008, 0, 0.62, -0.87, 0.45)
      for _, z in { 0.68, -0.58 } do
        local wg = wire(nil, 0.3, rimC)
        local m = THREE.Mesh.new(wg, vmatF(nil))
        m.position:set(0, 0.3, z)
        m.castShadow = true
        g:add(m)
        table.insert(wheels, m)
        table.insert(W_, (wg:clone():translate(0, 0.3, z)))
      end
      for _, q in R.join_(true, P, true, W_) do
        q:translate(0, 0.035, 0)
      end
      for _, w in wheels do
        w.position.y += 0.035
      end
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
      local function line(_, c, r, pts)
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
        table.insert(P, (colored(nil, q, color)))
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
        line(nil, sil, 0.011, { { m * 0.125, 0.78, -0.62 }, { m * 0.132, 0.83, -0.78 }, { m * 0.105, 0.845, -0.89 }, { 0, 0.848, -0.915 } })
        if gi then
          ball(nil, color, 0.05, 0.115, 0.27, m * 0.165, 0.56, -0.46, 18)
          ball(nil, "#f7f1df", 0.012, 0.034, 0.17, m * 0.207, 0.55, -0.45)
        else
          line(nil, sil, 0.0065, { { m * 0.174, 0.6, -0.1 }, { m * 0.199, 0.63, -0.32 }, { m * 0.198, 0.662, -0.5 }, { m * 0.172, 0.7, -0.68 }, { m * 0.13, 0.722, -0.8 } })
        end
        line(nil, sil, 0.007, { { m * 0.2, 0.35, 0.405 }, { m * 0.222, 0.5, 0.455 }, { m * 0.218, 0.63, 0.46 }, { m * 0.194, 0.76, 0.44 }, { m * 0.13, 0.89, 0.41 } })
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
        line(nil, sil, 0.006, { { m * 0.17, 1.02, 0.335 }, { m * 0.215, 1.12, 0.345 }, { m * 0.245, 1.17, 0.345 } })
        ball(nil, sil, 0.05, 0.04, 0.014, m * 0.265, 1.2, 0.348)
        ball(nil, "#aebfce", 0.043, 0.033, 0.006, m * 0.265, 1.2, 0.337)
        bar(nil, P, gr, 0.02, { m * 0.072, 0.5, 0.52 }, { m * 0.072, 0.24, 0.66 })
        bar(nil, P, sil, 0.026, { m * 0.125, 0.5, -0.56 }, { m * 0.125, 0.27, -0.6 }, 0.02)
      end
      if gi then
        for _, y in { 0.52, 0.55, 0.58 } do
          bx(nil, P, k, 0.13, 0.012, 0.012, 0, y, 0.528)
        end
        line(nil, sil, 0.009, { { -0.13, 0.655, 0.5 }, { -0.06, 0.64, 0.526 }, { 0, 0.636, 0.532 }, { 0.06, 0.64, 0.526 }, { 0.13, 0.655, 0.5 } })
      else
        line(nil, sil, 0.011, { { 0, 0.4, 0.507 }, { 0, 0.55, 0.533 }, { 0, 0.7, 0.522 }, { 0, 0.82, 0.488 }, { 0, 0.93, 0.443 } })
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
        local wg = cast(nil, 0.24, 0.1, sil)
        local m = THREE.Mesh.new(wg, vmatF(nil))
        m.position:set(0, 0.24, z)
        m.castShadow = true
        g:add(m)
        table.insert(wheels, m)
        table.insert(W_, (wg:clone():translate(0, 0.24, z)))
      end
      for _, q in R.join_(true, P, true, W_) do
        q:translate(0, 0.018, 0)
      end
      for _, w in wheels do
        w.position.y += 0.018
      end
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
      if kind == "police" then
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
    local body = THREE.Mesh.new(mergeGeometries(nil, P), vmatF(nil))
    body.castShadow = true
    g:add(body)
    local full = THREE.Mesh.new(mergeGeometries(nil, R.join_(true, R.map(P, function(_, x) return x:clone() end), true, W_)), vmatF(nil))
    full.castShadow = true
    full.visible = false
    g:add(full)
    return { group = g, wheels = wheels, body = body, full = full }
  end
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
    local _t10 = litMat(nil, { map = t, transparent = true, alphaTest = 0.35 })
    signs[key] = _t10
    return _t10
  end
  local function letter(self, v, text, color, spots)
    local l = R.map(spots, function(_, _p11)
      local w = _p11[1]
      local x = _p11[2]
      local y = _p11[3]
      local z = _p11[4]
      local ry = _p11[5]
      local rx = _p11[6]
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
    local _t12 = THREE.CanvasTexture.new(c)
    glowT = _t12
    return _t12
  end
  E.glowTex = glowTex
  local Vehicle = R.class("Vehicle")
  Vehicle.constructor = function(self, kind, color, x, z, heading, opts)
    if opts == nil then
      opts = {}
    end
    self.kind = kind
    self.color = color
    self.spec = SPECS[kind]
    self.fallen = 0
    local m = buildModel(nil, kind, color)
    self.group = m.group
    self.group.rotation.order = "YXZ"
    self.wheels = m.wheels
    self.body = m.body
    self.full = m.full
    self.pos = THREE.Vector3.new(x, (if (opts.y or 0) ~= 0 then opts.y else 0) + (if T(G.terrain) then G.terrain:h(x, z) else 0), z)
    self.heading = heading
    self.speed = 0
    self.knock = nil
    self.steerAng = 0
    self.lean = 0
    self.vy = 0
    self.turnP = 0
    self.gap = 0
    self.air = 0
    self.roll = 0
    self.pitch = 0
    self.takeP = 0
    self.lastSp = 0
    self.dip = 0
    self.rollOut = 0
    self.sway = 0
    self.ease = nil
    self.tip = nil
    self.tum = nil
    self.driver = nil
    self.ai = if T(opts.ai) then opts.ai else nil
    self.parked = not T(self.ai)
    self.owner = if T(opts.owner) then opts.owner else nil
    local _t13 = (if (Vehicle.nextId or 0) ~= 0 then Vehicle.nextId else 0) + 1
    Vehicle.nextId = _t13
    self.id = "veh" .. S(_t13)
    self.camDist = self.spec.camDist
    self.eyeOffset = self.spec.eye
    self.kick = 0
    self.wheelRot = 0
    self.hornT = 0
  end
  Vehicle.seatWorld = function(self)
    local x, z = self.spec.seat[1], self.spec.seat[2]
    local w = { self:toWorld(x, z) }
    return { x = w[1], y = self.pos.y + self.spec.seatY, z = w[2] }
  end
  Vehicle.toWorld = function(self, x, z)
    local c = math.cos(self.heading)
    local s = math.sin(self.heading)
    return self.pos.x + x * c + (z or nan) * s, self.pos.z - x * s + (z or nan) * c
  end
  Vehicle.sideOf = function(self, x, z) return if (x - self.pos.x) * math.cos(self.heading) - (z - self.pos.z) * math.sin(self.heading) < 0 then -1 else 1 end
  Vehicle.openDoor = function(self, side, k)
    local D = self.spec.door
    if not (D and D ~= 0) then
      return
    end
    if not ((self.door or 0) ~= 0) then
      local g_ = THREE.Group.new()
      local P = {}
      local glass = D.h * 0.36
      bx(nil, P, self.color, 0.05, D.h - glass, D.w, 0, (D.h - glass) / 2, -D.w / 2)
      bx(nil, P, "#1d2a3a", 0.04, glass, D.w * 0.92, 0, D.h - glass / 2, -D.w / 2)
      g_:add(THREE.Mesh.new(mergeGeometries(nil, P), vmatF(nil)))
      local hole_ = THREE.Mesh.new(THREE.BoxGeometry.new(0.02, D.h * 0.94, D.w * 0.94), litMat(nil, { color = 789776 }))
      self.door = { g = g_, hole = hole_ }
      self.group:add(g_, hole_)
    end
    local _t14 = self.door
    local g = _t14.g
    local hole = _t14.hole
    local _t15 = (k or nan) > 0.01
    hole.visible = _t15
    g.visible = _t15
    g.position:set(R.num(side) * D.x, D.y, D.z)
    g.rotation.y = -side * (k or nan) * 1.15
    hole.position:set(R.num(side) * (D.x + 0.008), D.y + D.h / 2, D.z - D.w / 2)
  end
  Vehicle.forward = function(self) return math.sin(self.heading), math.cos(self.heading) end
  E.Vehicle = Vehicle
  local Vehicles = R.class("Vehicles")
  Vehicles.constructor = function(self, scene)
    self.scene = scene
    self.list = {}
    self.R = rng(nil, 99)
  end
  Vehicles.add = function(self, v)
    R.dyn(self.list, "push", v)
    self.scene:add(v.group)
    settle(nil, v)
    self:sync(v, 0)
    return v
  end
  Vehicles.remove = function(self, v)
    local i = R.indexOf(self.list, v)
    if (i or nan) >= 0 then
      R.splice(self.list, i, 1)
      self.scene:remove(v.group)
    end
  end
  Vehicles.spawnAll = function(self)
    local R_ = self.R
    local colors = { "#c0392b", "#1d3fa8", "#111111", "#e8e8e8", "#27ae60", "#8e44ad", "#f39c12" }
    do
      for i = 0, 8 do
        self:add(Vehicle.new("bike", R_:pick(colors), 89.9, -29.6 + i * 2.1 + math.floor(i / 3) * 1.1, math.pi / 2 + R_:range(-0.1, 0.1)))
      end
    end
    do
      for i = 0, 4 do
        self:add(Vehicle.new("bicycle", R_:pick({ "#2c7be5", "#e74c3c", "#7ed957", "#ffd21f" }), 89.9, -5.4 + i * 1.25, math.pi / 2))
      end
    end
    self:add(Vehicle.new("pickup", "#e8e8e8", 45, -61.4, math.pi / 2))
    self:add(Vehicle.new("pickup", "#7f8c8d", 48.5, -67, -math.pi / 2))
    self:add(Vehicle.new("bike", "#111", 89.6, 44.6, -math.pi / 2))
    self:add(Vehicle.new("bicycle", "#ffd21f", 74.4, 16.2, 0))
    local L = roadLength(nil)
    self.roadMin = self:roadS(BOUNDS.x0 + 20)
    self.roadMax = self:roadS(BOUNDS.x1 - 20)
    do
      for i = 0, 6 do
        local kind = if i % 3 == 2 then "pickup" else "bike"
        local dir = if i % 2 ~= 0 then 1 else -1
        local s = lerp(nil, self.roadMin, self.roadMax, (i + 0.5) / 7)
        local p = roadAt(nil, s)
        local v = self:add(Vehicle.new(kind, R_:pick(if kind == "pickup" then { "#e8e8e8", "#2c3e50", "#c0392b", "#7f8c8d" } else colors), p.x, p.z, 0, { ai = { s = s, dir = dir, cruise = if kind == "pickup" then R_:range(9, 12) else R_:range(8, 11), lane = if kind == "pickup" then 1.9 else 2.6 } }))
        v.riderModel = Humanoid.new(villagerLook(nil, R_), true)
        v.group:add(v.riderModel.mesh)
        v.riderModel:set("ride", true)
        if kind == "pickup" then
          v.riderModel.mesh.visible = false
        else
          v.riderModel.mesh.position:set(0, rideY(nil, v.spec, v.riderModel.H), -0.15)
        end
        v.round = { cruise = v.ai.cruise, lane = v.ai.lane }
        local o = v.riderModel.o
        v.rider = G.npcs:add({
          id = "rider" .. S(i),
          name = "ชาวบ้าน",
          type = "villager",
          title = "ชาวบ้านไม้เรียง",
          look = o,
          rides = v,
          say = { "ขับรถดี ๆ กันนะ", "รีบไปตลาดหู", "ถนนเส้นนี้รถเร็วนะ ระวังกันด้วย" }
        }, rng(nil, 700 + i))
      end
    end
    G:on("timeSkip", function(_)
      for _, v in self.list do
        if v.round and not T(v.ai) and not v.driver then
          self:backToTraffic(v)
        end
      end
    end)
    self:spawnNakob()
    self.toonBike = self:add(Vehicle.new("chengA", "#cf1420", 97, 44.5, -1.95))
    letter(nil, self.toonBike, "ตูน 6/3", "#ffffff", { { 0.22, 0.105, 0.565, -0.2, math.pi / 2 }, { 0.22, -0.105, 0.565, -0.2, -math.pi / 2 } })
    self.dreamBike = self:add(Vehicle.new("chengB", "#17181c", -70.3, -3.4, 0.35))
    letter(nil, self.dreamBike, "DREAM", "#e0b84a", { { 0.22, 0.105, 0.565, -0.2, math.pi / 2 }, { 0.22, -0.105, 0.565, -0.2, -math.pi / 2 } })
    do
      local n = G.npcs:get("toonb")
      local v = self.toonBike
      v.crew = Humanoid.new(n.def.look, true)
      v.crew:set("ride", true)
      v.crew.mesh.visible = false
      v.crew.mesh.position:set(0, rideY(nil, v.spec, v.crew.H), -0.15)
      v.group:add(v.crew.mesh)
    end
    self.tuner = self:add(Vehicle.new("tuner", "#d3161f", -37.6, 9.3, math.pi / 2 + 0.13))
    letter(nil, self.tuner, "ครูบอล", "#ffffff", { { 1.15, 0.862, 0.47, 0.12, math.pi / 2 }, { 1.15, -0.862, 0.47, 0.12, -math.pi / 2 } })
    R.O_assign(self.tuner, { keeper = "tb", words = "นั่นรถครู! ขับดี ๆ อย่าให้มีรอยนะลูก!" })
    R.O_assign(self.toonBike, { keeper = "toonb", words = "เฮ้ย รถกู! บิดเบา ๆ นะ เพิ่งแต่งมา!", mate = "toe", mateWords = "เฮ้ย นั่นรถตูนนะ! บิดเบา ๆ ตูนเพิ่งแต่งมา!" })
    R.O_assign(self.dreamBike, { keeper = "dream", words = "เพื่อน~.... นั่น...รถ...เรา...." })
    self.prized = { self.tuner, self.toonBike, self.dreamBike }
    for _, v in self.prized do
      v.home = { v.pos.x, v.pos.y, v.pos.z, v.heading }
      v.day = G.clock.day
    end
    G:on("timeSkip", function(_)
      for _, v in self.prized do
        self:carHome(v, true)
      end
    end)
    R.dyn(self.outings, "push", R.nul({ id = "toonb", away = nil, when = function(_, m) return if ((m or nan) >= 716 and (m or nan) < 764) or ((m or nan) >= 934 and (m or nan) < 1000) then self.toonBike else nil end }, "away"))
    self:outing(self.outings[2], true)
    G.interact:provider(function(_, px, py, pz)
      local v = self:nearest(px, pz, 2.6)
      if not T(v) or T(v.ai) or T(v.route) or v.getOn or T(self:ridden(v)) then
        return nil
      end
      return { { x = v.pos.x, y = v.pos.y, z = v.pos.z, r = 2.6, any = true, label = "ขึ้น" .. S(v.spec.name), run = function(_) return self:enter(G.player, v) end } }
    end)
  end
  Vehicles.get_nakobAway = function(self) return self.outings[1].away end
  Vehicles.isOut = function(self, id)
    local _t17 = not not self.outings and R.some(self.outings, function(_, o) return o.id == id and o.away end)
    if not _t17 then
      local _t16 = not not T(G.joyride) and G.joyride.at
      _t17 = if T(_t16) then id == G.joyride.n.id else _t16
    end
    return _t17
  end
  Vehicles.spawnNakob = function(self)
    local n = G.npcs:get("nakob")
    self.van = self:add(Vehicle.new("van", "#eceef0", -26.3, 15.8, math.pi / 2 + 0.26))
    self.redbike = self:add(Vehicle.new("redbike", "#c8202a", -22.8, 12.2, math.pi * 0.8))
    for _, v in { self.van, self.redbike } do
      v.home = { v.pos.x, v.pos.y, v.pos.z, v.heading }
      v.crew = Humanoid.new(n.def.look, true)
      v.crew:set("ride", true)
      v.crew.mesh.visible = false
      v.crew.mesh.position:set(v.spec.seat[1], rideY(nil, v.spec, v.crew.H), if T(v.spec.car) then 1.2 else -0.15)
      v.group:add(v.crew.mesh)
    end
    self.outings = { R.nul({
      id = "nakob",
      away = nil,
      when = function(_, m)
      return if ((m or nan) >= 425 and (m or nan) < 480) or ((m or nan) >= 930 and (m or nan) < 1000) then self.van else if (m or nan) >= 712 and (m or nan) < 768 then self.redbike else nil
    end
    }, "away") }
    G:on("timeSkip", function(_)
      for _, o in self.outings do
        self:outing(o, true)
      end
    end)
    self:outing(self.outings[1], true)
  end
  Vehicles.outing = function(self, o, force)
    if force == nil then
      force = false
    end
    local c = G.clock
    local p = if G.player then G.player.pos else nil
    local n = G.npcs:get(o.id)
    local want = if c:get_weekend() and not (c.always and o.id ~= "nakob") then nil else o:when(c.minute)
    if T(want) and not T(o.away) and ((n.out or 0) ~= 0 or R.includes(({ "brawl", "flee", "box", "fall", "chase" }), n.state) or (n.def.type == "student" and not n.present and not force)) then
      want = nil
    end
    if want == o.away then
      return
    end
    local yaw = if p then if T(G.player.vehicle) or not R.includes(({ "fp", "tp" }), G.player.mode) then nil else G.player.yaw else 0
    local function sees(_, x, z)
      if not p then
        return false
      end
      local dx = (x or nan) - p.x
      local dz = (z or nan) - p.z
      local d = hypot(dx, dz)
      return d < 70 and (d < 14 or yaw == nil or dx * math.sin(yaw) + dz * math.cos(yaw) > -0.2 * d)
    end
    local function seen(_, v) return sees(nil, v.pos.x, v.pos.z) end
    local from = if T(o.away) then o.away else want
    if from.driver or (T(want) and want.driver) then
      return
    end
    if not force and (seen(nil, from) or (n.present and seen(nil, n)) or (T(o.away) and sees(nil, from.home[1], from.home[3]))) then
      return
    end
    if T(o.away) then
      local v = o.away
      v.ai = nil
      v.locked = false
      v.parked = true
      if T(v.crew) then
        v.crew.mesh.visible = false
      end
      v.pos:set(v.home[1], v.home[2], v.home[3])
      v.heading = v.home[4]
      calm(nil, v)
      o.away = nil
      local g = G.npcs:decide(n)
      n.goal = g
      n.goalKey = g.key
      local t = if g.type == "hide" then nil else G.npcs:goalTarget(n)
      if t then
        n:appear(t.x, t.y, t.z)
        G.npcs:arrive(n)
      else
        n:hide()
      end
    end
    o.away = want
    if T(want) then
      local s = lerp(nil, self.roadMin, self.roadMax, if o.id == "nakob" then 0.25 else 0.7)
      local r = roadAt(nil, s)
      want.ai = { s = s, dir = 1, cruise = if T(want.spec.car) then 10 else 11, lane = 1.7 }
      want.locked = true
      want.parked = false
      want.pos:set(r.x, G.terrain:h(r.x, r.z), r.z)
      want.heading = math.atan2(r.tx, r.tz)
      calm(nil, want)
      if T(want.crew) then
        if n.type == "student" then
          want.crew:wear(n.model.o)
        end
        want.crew.mesh.visible = true
      end
      n:hide()
      n.goal = { key = "drive", type = "hide", node = "houses" }
      n.goalKey = "drive"
    end
  end
  Vehicles.carHome = function(self, v, force)
    if force == nil then
      force = false
    end
    local p = G.player and G.player.pos
    if v.day == G.clock.day or v.driver or T(v.ai) or T(v.route) or v.getOn then
      return
    end
    if not force and p and math.min(v.pos:distanceTo(p), hypot(v.home[1] - p.x, v.home[3] - p.z)) < 60 then
      return
    end
    v.day = G.clock.day
    v.parked = true
    v.pos:set(v.home[1], v.home[2], v.home[3])
    v.heading = v.home[4]
    calm(nil, v)
    self:sync(v, 0)
  end
  Vehicles.roadS = function(self, x) return roadNearest(nil, x, roadZAt(nil, x)).s end
  Vehicles.nearest = function(self, x, z, maxD)
    local best = nil
    local bd = maxD
    for _, v in self.list do
      local d = hypot(v.pos.x - x, v.pos.z - z)
      if d < (bd or nan) and not v.driver and not v.tum then
        bd = d
        best = v
      end
    end
    return best
  end
  Vehicles.ridden = function(self, v) return not T(v.ai) and not not v.riderModel and v.riderModel.mesh.visible end
  Vehicles.tryEnter = function(self, player)
    local v = self:nearest(player.pos.x, player.pos.z, 2.8)
    if T(v) and (T(v.route) or v.getOn or T(self:ridden(v))) then
      if T(v.route) and T(v.wait) then
        G.hud:subtitle(v.rider.name, v.wait, 3)
      end
      return
    end
    if T(v) and not T(v.ai) then
      self:enter(player, v)
    elseif T(v) and v.locked and math.abs(v.speed) < 1 then
      G.hud:subtitle(R.unpack(R.join_(true, if v == self.toonBike then { "ตูน 6/3", "รอจอดก่อนดิ เดี๋ยวให้ลองขับ" } else { "น้ากบรถตู้", "รอน้าจอดก่อนนะหู เดี๋ยวให้ลองขับ" }, false, 3)))
    elseif T(v) and T(v.ai) and math.abs(v.speed) < 1 then
      self:enter(player, v, true)
    end
  end
  Vehicles.enter = function(self, player, v, jacked)
    if jacked == nil then
      jacked = false
    end
    if T(player.vehicle) then
      return
    end
    local side = v:sideOf(player.pos.x, player.pos.z)
    if jacked then
      local c = math.cos(v.heading)
      local s = math.sin(v.heading)
      local n = self:unseat(v, -side * c, side * s, 2.4, "jack", side)
      G.conduct:report("steal", v.pos, { victim = n })
      G.hud:subtitle("ชาวบ้าน", "เฮ้ย! รถพี่นะนั่น!", 2.5)
    end
    if not v.borrowed and not v.force and (v.owner == "student" or (not T(v.owner) and v.parked)) and G.conduct:report("borrow", v.pos, { vehicle = v }) then
      v.borrowed = true
    end
    local x, z = v:toWorld(side * v.spec.stand[1], v.spec.stand[2])
    local far = hypot(x - player.pos.x, z - player.pos.z)
    local walk = if far < 0.15 then 0 else math.min(0.75, far / 3)
    player.mount = { v = v, side = side, t = 0, walk = walk, dur = v.spec.mountT, sp = if (walk and walk ~= 0) then far / walk else 0, x = x, z = z, from = player.pos:clone(), h0 = player.heading }
    player.dismount = nil
    player.vehicle = v
    v.driver = player
    if v.tip then
      G.audio:play("cloth", 0.3)
      right(nil, v, 0.7)
    end
    v.parked = false
    v.ai = nil
    v.speed = 0
    player.seat = nil
    player.crouching = false
    player.vel:set(0, 0, 0)
    player.lookOffset = angleDiff(nil, v.heading, player.yaw)
    player.recentering = true
    G.audio:click()
    G.hud:notify("ขึ้น" .. S(v.spec.name) .. (if G.touch then "" else " — <kbd>F</kbd> ลงจากรถ"), "", 3)
    if T(v.keeper) then
      for _, _t18 in { { v.keeper, v.words }, { v.mate, v.mateWords } } do
        local id, words = _t18[1], _t18[2]
        local t = if T(id) then G.npcs:get(id) else id
        if T(t) and t.present and not ((t.out or 0) ~= 0) and R.includes(({ "idle", "walk", "pause", "sit" }), t.state) and t.pos:distanceTo(v.pos) < 22 then
          t:say(words, 3.5)
          G.hud:subtitle(t.name, t.speech.text, 3)
          break
        end
      end
    end
    G:emit("enterVehicle", v)
  end
  Vehicles.mountStep = function(self, player, v, dt)
    local m = player.mount
    local M_ = player.model
    local mesh = M_.mesh
    m.t += dt
    if (m.t or nan) < (m.walk or nan) then
      local k_ = m.t / m.walk
      local dx = m.x - m.from.x
      local dz = m.z - m.from.z
      mesh.position:set(m.from.x + dx * k_, lerp(nil, m.from.y, v.pos.y, k_), m.from.z + dz * k_)
      local to = if k_ < 0.7 then math.atan2(dx, dz) else v.heading
      m.h0 = dampAngle(nil, m.h0, to, 14, dt)
      mesh.rotation:set(0, m.h0, 0, "YXZ")
      return
    end
    m.sp = 0
    local u = math.min(1, (m.t - m.walk) / m.dur)
    local q = mountAt(nil, v.spec, M_.H, u, m.side)
    M_.mount = { u = u, side = m.side, car = not not T(v.spec.car) }
    local k = ss(nil, 0.35, 0.95, u)
    place(nil, v, q.x, q.y, q.z, mesh.position, k)
    m.h0 = dampAngle(nil, m.h0, v.heading + q.h, if u < 0.3 then 14 else 30, dt)
    mesh.rotation:set(0, if u < 0.5 then m.h0 else v.heading + q.h, 0, "YXZ")
    mesh.quaternion:premultiply(tilt(nil, v, k))
    v:openDoor(m.side, q.door)
    v.fallen *= 1 - ss(nil, 0, 0.5, u)
    if u >= 1 then
      self:mounted(player, v)
    end
  end
  Vehicles.mounted = function(self, player, v)
    player.mount = nil
    player.model.mount = nil
    v.fallen = 0
    v:openDoor(1, 0)
    if T(v.spec.car) then
      G.audio:door()
    end
    G.audio:engineStop(v.id)
    if T(v.spec.engine) then
      G.audio:engineStart(v.id, if T(v.spec.voice) then v.spec.voice else v.spec.engine, true)
    end
  end
  Vehicles.beside = function(self, v, pref)
    local y = v.pos.y
    local near = R.filter(self.list, function(_, o)
      local _t19 = o ~= v and o.spec.car
      return if T(_t19) then hypot(o.pos.x - v.pos.x, o.pos.z - v.pos.z) < 6 else _t19
    end)
    local function inCar(_, x, z)
      return R.some(near, function(_, o)
        local dx = x - o.pos.x
        local dz = z - o.pos.z
        local c = math.cos(o.heading)
        local s = math.sin(o.heading)
        return math.abs(dx * c - dz * s) < o.spec.half + 0.32 and math.abs(dx * s + dz * c) < o.spec.nose + 0.32
      end)
    end
    for _, _t20 in { { 0.15, 0 }, { 0.15, 0.55 }, { 0.15, -0.55 }, { 0.4, 0 } } do
      local out, along = _t20[1], _t20[2]
      for _, side in { pref, -pref } do
        local x, z = v:toWorld(R.num(side) * (v.spec.stand[1] + out), v.spec.stand[2] + along)
        local g = G.physics:groundAt(x, z, y + 0.6)
        if math.abs(g - y) < 0.7 and (G.physics:free(x, g + 0.35, z, 0.28, 1.35) or 0) ~= 0 and not inCar(nil, x, z) and G.physics:lineOfSight(v.pos.x, y + 1, v.pos.z, x, y + 1, z) then
          return { side = side, at = { x, z } }
        end
      end
    end
    return { side = pref, at = { v:toWorld(R.num(pref) * (if T(v.spec.car) then 1.5 else 0.8), 0) } }
  end
  Vehicles.exit = function(self, player, quick)
    if quick == nil then
      quick = false
    end
    local v = player.vehicle
    if not T(v) then
      return
    end
    local bail = math.abs(v.speed) > 6
    local u0 = if player.mount then clamp(nil, (player.mount.t - player.mount.walk) / player.mount.dur, 0, 1) else 1
    local side0 = if player.mount then player.mount.side else 0
    if bail then
      player:damage(math.abs(v.speed) * 2, "กระโดดลงจากรถ")
    end
    player.vehicle = nil
    player.mount = nil
    player.model.mount = nil
    v:openDoor(1, 0)
    v.driver = nil
    v.parked = true
    if T(v.spec.engine) then
      G.audio:engineStop(v.id)
    end
    local y = v.pos.y
    local _t21 = self:beside(v, if T(side0) then side0 else if T(v.spec.car) then -1 else 1)
    local side = _t21.side
    local at = _t21.at
    player.pos:set(R.index(at, 0), y + 0.05, R.index(at, 1))
    G.physics:resolveCircle(player.pos, 0.3, player.pos.y + 0.45, player.pos.y + 1.7)
    local _t22 = v.heading
    player.heading = _t22
    player.yaw = _t22
    player.lookOffset = 0
    player.recentering = false
    player.model:set("ride", false)
    player.model.mesh.visible = true
    if T(v.home) then
      v.day = G.clock.day
    end
    if quick or bail or math.abs(v.speed) > 3 or (player.health or nan) <= 0 or u0 < 0.3 then
      player.vel:set(v.speed * math.sin(v.heading) * 0.5, 0, v.speed * math.cos(v.heading) * 0.5)
    else
      v.speed = 0
      v.steerAng = 0
      player.vel:set(0, 0, 0)
      player.dismount = { v = v, side = side, t = (1 - u0) * v.spec.mountT * 0.85, dur = v.spec.mountT * 0.85 }
    end
    G:emit("exitVehicle", v)
  end
  Vehicles.dismountStep = function(self, player, dt)
    local m = player.dismount
    local v = m.v
    local M_ = player.model
    local mesh = M_.mesh
    m.t += dt
    local u = math.max(0, 1 - m.t / m.dur)
    local q = mountAt(nil, v.spec, M_.H, u, m.side)
    local k = 1 - ss(nil, 0.1, 0.8, u)
    local sx, sz = v:toWorld(R.num(m.side) * v.spec.stand[1], v.spec.stand[2])
    M_.mount = { u = u, side = m.side, car = not not T(v.spec.car) }
    local t = ss(nil, 0.35, 0.95, u)
    local at = place(nil, v, q.x, q.y, q.z, mesh.position, t)
    at:set(at.x + (player.pos.x - sx) * k, lerp(nil, at.y, player.pos.y, 1 - ss(nil, 0, 0.5, u)), at.z + (player.pos.z - sz) * k)
    mesh.rotation:set(0, v.heading + q.h * ss(nil, 0, 0.3, u), 0, "YXZ")
    mesh.quaternion:premultiply(tilt(nil, v, t))
    v:openDoor(m.side, q.door)
    if u > 0 then
      return true
    end
    M_.mount = nil
    player.dismount = nil
    v:openDoor(1, 0)
    mesh.rotation:set(0, player.heading, 0)
    if T(v.spec.car) then
      G.audio:door()
    end
    return false
  end
  Vehicles.unseat = function(self, v, dx, dz, force, cause, side)
    if side == nil then
      side = 0
    end
    local n = v.rider
    if not T(n) or not v.riderModel or not v.riderModel.mesh or n.present then
      return nil
    end
    local car = v.spec.car
    local _t23 = if (car and car ~= "") then { v:toWorld((if (side and side ~= 0) then -side else 1) * 1.5, 0.3) } else { v.pos.x, v.pos.z }
    local x, z = _t23[1], _t23[2]
    local sp = v.speed
    local fx, fz = v:forward()
    local by = if T(v.route) then v.route.by else v.route
    v.route = nil
    v.ai = nil
    v.getOn = nil
    v.parked = false
    v.riderModel.mesh.visible = false
    if T(by) then
      by:thrown(v)
    end
    n.life = if (n.life or nan) > 0 then n.life else 10
    n.out = false
    n:appear(x, v.pos.y, z, v.heading)
    n.goalKey = ""
    n.after = nil
    G.npcs:knock(n, dx, dz, force, "thrown")
    n.knockV.x += fx * sp * 0.5
    n.knockV.z += fz * sp * 0.5
    n.fallT = 3.2
    if not (car and car ~= "") then
      n.pos.y += math.max(0, rideY(nil, v.spec, n.model.H))
      n.fly = if cause == "jack" then 1.6 else clamp(nil, 1.6 + force * 0.35, 2.2, 5)
      n.spin = (if random() < 0.5 then -1 else 1) * (if cause == "jack" then 1 else 4.5)
      v.fallen = 0.001
      v.speed = sp * 0.75
      v.fallSide = if random() < 0.5 then -1 else 1
      if cause ~= "jack" and math.abs(sp) > 2 then
        local b = loosen(nil, v)
        b.w.x += fx * v.fallSide * 2.4
        b.w.z += fz * v.fallSide * 2.4
      end
      n.model.blend.ride = 1
      n.model.blend.fall = 0
    end
    n:say(({ "โอ๊ยยย!", "เฮ้ย ๆ ๆ!", "ว้ากกก!" })[math.floor(random() * 3) + 1], 2)
    return n
  end
  Vehicles.riderAt = function(self, x, y, z, fx, fz, reach, cone)
    if cone == nil then
      cone = 0.45
    end
    local best = nil
    local bd = reach
    for _, v in self.list do
      if not (T(v.ai) or T(v.route)) or not T(v.rider) or T(v.spec.car) or not T(v.riderModel.mesh.visible) then
        continue
      end
      local dx = v.pos.x - x
      local dz = v.pos.z - z
      local d = hypot(dx, dz)
      if d < bd and math.abs(v.pos.y - y) < 1.6 and (dx * fx + dz * fz) / (if (d or 0) ~= 0 then d else 1) > cone then
        bd = d
        best = v
      end
    end
    return best
  end
  Vehicles.toBike = function(self, n, dt)
    local v = n.def.rides
    if v.driver or T(v.ai) or n.pos:distanceTo(v.pos) > 45 then
      n.state = "idle"
      n.goalKey = ""
      return 0
    end
    local side = v:sideOf(n.pos.x, n.pos.z)
    local x, z = v:toWorld(side * v.spec.stand[1], v.spec.stand[2])
    local d = hypot(x - n.pos.x, z - n.pos.z)
    n.backT = (if (n.backT or 0) ~= 0 then n.backT else 0) + (dt or nan)
    if d > 0.2 and (n.backT or nan) < 25 then
      local g = G.physics:groundAt(x, z, v.pos.y + 0.6)
      G.npcs:stepToward(n, x, g, z, 1.9, dt)
      return 1.9
    end
    n.backT = 0
    self:backToTraffic(v, side)
    return 0
  end
  Vehicles.backToTraffic = function(self, v, side)
    if side == nil then
      side = 0
    end
    local n = v.rider
    local m = v.riderModel
    if n.present then
      n:hide()
    end
    n.out = false
    n.life = 10
    n.hp = 100
    n.goalKey = ""
    n.fly = nil
    n.model:set("fall", false)
    if not (side and side ~= 0) then
      local p = G.player.pos
      local s = 0
      do
        for i = 0, 11 do
          s = lerp(nil, self.roadMin, self.roadMax, random())
          local r__ = roadAt(nil, s)
          if hypot(r__.x - p.x, r__.z - p.z) > 80 then
            break
          end
        end
      end
      local r_ = roadAt(nil, s)
      v.pos:set(r_.x, G.terrain:h(r_.x, r_.z), r_.z)
      v.heading = math.atan2(r_.tx, r_.tz)
    end
    local r = roadNearest(nil, v.pos.x, v.pos.z)
    local dir = if math.sin(v.heading) * r.tx + math.cos(v.heading) * r.tz < 0 then -1 else 1
    v.ai = R.merge({ s = r.s, dir = dir }, v.round, { off = if (side and side ~= 0) then (v.pos.x - r.x) * r.tz * dir - (v.pos.z - r.z) * r.tx * dir - v.round.lane else 0 })
    calm(nil, v)
    v.parked = false
    v.borrowed = false
    v.goneT = 0
    m.mesh.visible = not T(v.spec.car)
    v.getOn = if (side and side ~= 0) and not T(v.spec.car) then { side = side, t = 0 } else nil
  end
  Vehicles.pushCircle = function(self, pos, r, y)
    for _, v in self.list do
      if v.driver == G.player then
        continue
      end
      if math.abs(v.pos.x - pos.x) > 4 or math.abs(v.pos.z - pos.z) > 4 or math.abs(v.pos.y - y) > 1.5 then
        continue
      end
      for _, _t24 in { self:circles(v) } do
        local cx, cz = _t24[1], _t24[2]
        local dx = pos.x - cx
        local dz = pos.z - cz
        local d = hypot(dx, dz)
        local m = (r or nan) + v.spec.r * (if T(v.spec.car) then 1 else 0.7)
        if d < m and d > 0.0001 then
          pos.x += dx / d * (m - d)
          pos.z += dz / d * (m - d)
        end
      end
    end
  end
  Vehicles.circles = function(self, v)
    local fx, fz = v:forward()
    local L = v.spec.len
    return { v.pos.x + fx * L, v.pos.z + fz * L }, { v.pos.x - fx * L, v.pos.z - fz * L }, { v.pos.x, v.pos.z }
  end
  Vehicles.update = function(self, dt)
    local player = G.player
    self.nakobT = (if (self.nakobT or 0) ~= 0 then self.nakobT else 0) - (dt or nan)
    if (self.nakobT or nan) <= 0 then
      self.nakobT = 2
      for _, o in self.outings do
        self:outing(o)
      end
      for _, v in self.prized do
        self:carHome(v)
      end
    end
    for _, v in self.list do
      if v.tum then
        self:tumbling(v, dt)
      elseif v.tip and (v.driver or T(v.ai) or v.pos:distanceTo(player.pos) > 90) then
        v.tip.t += dt
        if v.driver == player then
          self:carry(v)
        end
        if v.driver == player and player.control and not T(G.ui.modal) and G.input:pressed("vehicle") then
          G.input:consume("vehicle")
          self:exit(player, true)
        elseif (v.tip.t or nan) > (if v.driver then 1.1 else 2.2) then
          right(nil, v)
          if T(v.ai) then
            v.hitT = 1.1
          end
        end
      elseif v.driver == player then
        self:drive(v, dt)
      elseif T(v.ai) then
        self:traffic(v, dt)
      elseif T(v.route) then
        local _ = (if (v.route.by or 0) ~= 0 then v.route.by else G.force):steer(v, dt)
      else
        v.speed = damp(nil, v.speed, 0, 3, dt)
        if math.abs(v.speed) > 0.05 or v.knock or (v.air or nan) > 0 then
          self:move(v, dt, false)
        end
        if v.round and not v.rider.present then
          v.goneT = if v.pos:distanceTo(player.pos) > 90 then (if (v.goneT or 0) ~= 0 then v.goneT else 0) + (dt or nan) else 0
          if (v.goneT or nan) > 25 then
            self:backToTraffic(v)
          end
        end
      end
      if (v.fallen or nan) > 0 and not v.driver then
        v.fallen = math.min(1, v.fallen + (dt or nan) * 2.6)
      end
      self:sync(v, dt)
    end
    self:passing(dt)
  end
  Vehicles.passing = function(self, dt)
    local _t25 = (if (self.passT or 0) ~= 0 then self.passT else 0) - (dt or nan)
    self.passT = _t25
    if _t25 > 0 then
      return
    end
    self.passT = 0.06
    local A = G.audio
    local near = {}
    local function hush(_, v)
      if v.heard then
        v.heard = false
        if not v.driver and not T(v.route) then
          A:engineStop(v.id)
        end
      end
    end
    for _, v in self.list do
      local _t26 = if T(v.ai) and T(v.spec.engine) then A:from(v.pos, 5, 65) else { 0 }
      local k, side = _t26[1], _t26[2]
      if k > 0.004 then
        table.insert(near, { k, side, v })
      else
        hush(nil, v)
      end
    end
    R.forEach(R.sort(near, function(_, a, b) return b[1] - a[1] end), function(_, _p27, i)
      local k, side, v = _p27[1], _p27[2], _p27[3]
      if (i or nan) > 2 then
        hush(nil, v)
        return
      end
      local fx, fz = v:forward()
      local dx = A.ear.x - v.pos.x
      local dz = A.ear.z - v.pos.z
      local to = (fx * dx + fz * dz) / math.max(1, hypot(dx, dz)) * v.speed
      v.heard = true
      A:engineStart(v.id, if T(v.spec.voice) then v.spec.voice else if math.fmod(R.num(R.slice(v.id, 3)), 2) ~= 0 then "moped" else "bike")
      A:engineSet(v.id, math.abs(v.speed) / v.spec.max, k, side, 1 + clamp(nil, to / 340, -0.06, 0.06))
    end)
  end
  Vehicles.drive = function(self, v, dt)
    local inp = G.input
    local S_ = v.spec
    local ctrl = G.player.control and not T(G.ui.modal) and not G.player.mount and not (v.ease and (v.ease.hop or 0) ~= 0)
    if T(ctrl) and inp:pressed("vehicle") then
      inp:consume("vehicle")
      self:exit(G.player)
      return
    end
    local function axis(_, plus, minus, v_)
      local k = (if inp:held(plus) then 1 else 0) - (if inp:held(minus) then 1 else 0)
      return if (k or 0) ~= 0 then k else v_
    end
    local throttle = if T(ctrl) and (v.air or nan) < 0.15 then axis(nil, "forward", "back", inp.move.y) else 0
    local steerIn = if T(ctrl) then -axis(nil, "right", "left", inp.move.x) else 0
    local boost = if T(ctrl) and inp:held("sprint") then 1.15 else 1
    if throttle > 0.05 then
      if (v.speed or nan) < -0.3 then
        v.speed += S_.brake * (dt or nan)
      elseif S_.tuned then
        v.speed += S_.accel * boost * throttle * (dt or nan) * (1 - math.pow(math.max(0, v.speed) / S_.max, 3))
      else
        v.speed += S_.accel * throttle * (dt or nan) * (1 - math.max(0, v.speed) / (S_.max * boost))
      end
    elseif throttle < -0.05 then
      if (v.speed or nan) > 0.3 then
        v.speed -= S_.brake * (dt or nan) * (-throttle)
      else
        v.speed = math.max(-S_.rev, v.speed - S_.accel * 0.6 * (dt or nan))
      end
    else
      v.speed = damp(nil, v.speed, 0, if (v.air or nan) > 0.1 then 0.05 else if math.abs(v.speed) < 0.7 then 5 else 0.6, dt)
    end
    if (v.air or nan) < 0.1 and (math.abs(throttle) > 0.05 or math.abs(v.speed) > 0.7) then
      v.speed -= math.sin(v.pitch) * (if T(S_.engine) then 6.5 else 2) * (dt or nan)
    end
    if T(ctrl) and inp:held("jump") then
      v.speed = damp(nil, v.speed, 0, 3.5, dt)
    end
    local maxSteer = S_.steer * (1 - clamp(nil, math.abs(v.speed) / (S_.max * 1.4), 0, 0.65))
    if S_.tuned then
      maxSteer = math.min(maxSteer, math.atan(45 * S_.wheelbase / math.max(1, v.speed * v.speed)))
    end
    if math.abs(steerIn) < 0.05 then
      v.steerT = 0
    else
      if math.sign(steerIn) ~= v.steerDir then
        v.steerT = 0
      end
      v.steerDir = math.sign(steerIn)
      v.steerT = (if (v.steerT or 0) ~= 0 then v.steerT else 0) + (dt or nan)
    end
    local turn = clamp(nil, (if (v.steerT or 0) ~= 0 then v.steerT else 0) / 0.65, 0, 1)
    local ease = 0.14 + 0.86 * turn * turn * (3 - 2 * turn)
    v.steerAng = damp(nil, v.steerAng, steerIn * maxSteer * ease, 8, dt)
    if T(ctrl) and inp:pressed("horn") then
      G.audio:horn(if T(v.spec.car) then "car" else if v.kind == "bicycle" then "bell" else "bike")
      self:honked(v)
    end
    self:move(v, dt, true)
    if T(S_.engine) then
      G.audio:engineSet(v.id, clamp(nil, math.abs(v.speed) / S_.max, 0, 1) * 0.9 + (if throttle > 0 then 0.1 else 0), 1)
    end
    G.state.stats.bikeDist += math.abs(v.speed) * (dt or nan)
    local c = G.world.campus
    if v.kind ~= "bicycle" and math.abs(v.speed) > 7 and v.pos.x > (c.x0 or nan) and v.pos.x < (c.x1 or nan) and v.pos.z > (c.z0 or nan) and v.pos.z < (c:zAt(v.pos.x) or nan) then
      v.speedT = (if (v.speedT or 0) ~= 0 then v.speedT else 0) + (dt or nan)
      if (v.speedT or nan) > 1.5 then
        local warned = G.time - (self.speedWarn or -1000000000) < 90
        v.speedT = if warned then -6 else -5
        if warned then
          G.conduct:report("speeding", v.pos, {})
        else
          local w = G.npcs:witnesses(v.pos.x, v.pos.y, v.pos.z)
          if #w ~= 0 then
            self.speedWarn = G.time
            w[1]:say("ขับช้า ๆ หน่อย! ในโรงเรียนนะ!")
            G.hud:subtitle(w[1].name, "ขับช้า ๆ หน่อย! ในโรงเรียนนะ!", 3)
          end
        end
      end
    end
    if v.driver == G.player then
      self:carry(v)
    end
  end
  Vehicles.carry = function(self, v)
    local s = v:seatWorld()
    G.player.pos:set(s.x, v.pos.y, s.z)
    G.player.heading = v.heading
  end
  Vehicles.move = function(self, v, dt, isPlayer)
    local n = math.min(6, math.max(1, math.ceil(math.abs(v.speed) * (dt or nan) / 0.55)))
    local who = v.driver
    do
      local i = 0
      while i < n and not ((i and i ~= 0) and (v.tum or v.driver ~= who)) do
        self:advance(v, (dt or nan) / n, isPlayer)
        i += 1
      end
    end
  end
  Vehicles.advance = function(self, v, dt, isPlayer)
    local S_ = v.spec
    local P = G.physics
    local L = S_.len
    local V0 = { self:velOf(v) }
    if (v.air or nan) < 0.15 then
      v.heading += v.speed / S_.wheelbase * math.tan(v.steerAng) * (dt or nan)
    end
    local fx = math.sin(v.heading)
    local fz = math.cos(v.heading)
    local flat = math.cos(v.pitch)
    v.pos.x += fx * v.speed * flat * (dt or nan)
    v.pos.z += fz * v.speed * flat * (dt or nan)
    local K = v.knock
    if K then
      v.pos.x += K.x * (dt or nan)
      v.pos.z += K.z * (dt or nan)
      v.heading += K.w * (dt or nan)
      local l = hypot(K.x, K.z)
      local left = if l > 0 then math.max(0, l - (if (v.air or nan) > 0.1 then 0 else if (v.fallen or 0) ~= 0 then 5.5 else 4.6) * (dt or nan)) / l * math.exp(-0.5 * (dt or nan)) else 0
      K.x *= left
      K.z *= left
      K.w *= math.exp(-2.4 * (dt or nan))
      if l < 0.2 and math.abs(K.w) < 0.12 then
        v.knock = nil
      end
    end
    local vx, vz = self:velOf(v)
    G.loose:touch(v, vx, vz)
    local hit = 0
    for _, k in { 1, -1, 0 } do
      local cx = v.pos.x + fx * L * k
      local cz = v.pos.z + fz * L * k
      local c = { x = cx, z = cz }
      local y = v.pos.y + math.tan(v.pitch) * L * k
      if not ((P:resolveCircle(c, S_.r, y + 0.35, y + 1.3, 2) or 0) ~= 0) then
        continue
      end
      v.pos.x += c.x - cx
      v.pos.z += c.z - cz
      hit += 1
      local n = P.lastNormal
      local V = { self:velOf(v) }
      local hard = -(V[1] * n.x + V[2] * n.z)
      if hard > 0.2 then
        self:wall(v, n, hard, c.x - n.x * S_.r, c.z - n.z * S_.r, isPlayer, V0)
      end
      if v.tum or (isPlayer and v.driver ~= G.player) then
        return
      end
    end
    if (hit and hit ~= 0) then
      v.speed *= math.pow(0.3, dt)
    end
    if self:bump(v, isPlayer) then
      return
    end
    if G.npcs and not T(v.route) and math.abs(v.speed) > 2.5 then
      local e = if (v.speed or nan) < 0 then -L else L
      local hits = G.npcs:hitAt(v.pos.x + fx * e, v.pos.z + fz * e, S_.r + 0.2, fx * v.speed, fz * v.speed, math.abs(v.speed), isPlayer, if T(S_.car) then 1 else if v.kind == "bicycle" then 0.45 else 0.93, v.pos.y)
      if (hits and hits ~= 0) then
        v.speed *= math.pow(if T(S_.car) then 0.6 else if v.kind == "bicycle" then 0.35 else 0.45, hits)
        G.player.shake = math.min(1, G.player.shake + 0.35)
      end
    end
    local land = follow(nil, v, dt)
    if (land or nan) > 2.5 then
      v.dip = math.min(0.16, land * 0.016)
      if isPlayer then
        G.audio:thud(nil, clamp(nil, land / 9, 0.3, 1))
        G.player.shake = math.min(1, G.player.shake + land / 16)
        if (land or nan) > 8.5 then
          G.player:damage((land - 6.5) * 2, "รถตก")
        end
      end
      if not T(S_.car) and isPlayer and ((land or nan) > 10.5 or math.abs(v.pitch - v.takeP) > 1.05) then
        self:spill(v, land)
        return
      end
    end
    if (v.air or nan) < 0.1 then
      v.takeP = v.pitch
    end
    if T(S_.car) and (((v.gap or nan) > 0.5 and (v.air or nan) > 0.14) or math.abs(v.roll) > 0.74 or math.abs(v.pitch) > 1.12) then
      loosen(nil, v)
    end
    self:bounds(v)
  end
  Vehicles.bounds = function(self, v)
    local x = clamp(nil, v.pos.x, BOUNDS.x0 - 60, BOUNDS.x1 + 60)
    local z = clamp(nil, v.pos.z, BOUNDS.z0 - 60, BOUNDS.z1 + 60)
    if x ~= v.pos.x or z ~= v.pos.z then
      self:nudge(v, x - v.pos.x, z - v.pos.z)
    end
  end
  Vehicles.nudge = function(self, v, dx, dz)
    v.pos.x += dx
    v.pos.z += dz
    if v.tum then
      v.tum.p.x += dx
      v.tum.p.z += dz
    end
  end
  Vehicles.tumbling = function(self, v, dt)
    local mine = v.driver == G.player
    local P = G.player
    local b = v.tum
    local wall = 0
    local col = nil
    local wx = 0
    local wz = 0
    local vx, vz = self:velOf(v)
    G.loose:touch(v, vx, vz)
    local done = false
    do
      local i = 0
      local n = math.min(6, math.max(1, math.ceil(hypot(vx, vz) * (dt or nan) / 0.45)))
      while i < n and not done do
        done = tumble(nil, v, (dt or nan) / n, function(_, nx, nz, hard, c)
          if (hard or nan) > (wall or nan) then
            wall = hard
            col = c
            wx = nx
            wz = nz
          end
        end)
        i += 1
      end
    end
    local near = clamp(nil, 1 - P.pos:distanceTo(v.pos) / 45, 0, 1)
    if (wall or nan) > 2 or (b.jolt or nan) > 2 then
      local k = math.max(wall, b.jolt * 0.8)
      if (wall or nan) > 2.5 then
        G.loose:struck(col, wall, wx, wz, v.spec.mass)
      end
      if (near or nan) > 0 and (G.time or nan) > ((if T(v.loudT) then v.loudT else 0) or nan) then
        v.loudT = G.time + 0.14
        if T(v.spec.car) and k > 3 then
          G.audio:crash(clamp(nil, k / 15, 0.12, 1), k > 8, if mine then nil else v.pos)
        else
          G.audio:thud(if mine then nil else v.pos, clamp(nil, k / 6, 0.3, 1))
        end
      end
      if mine then
        P.shake = math.min(1, P.shake + k / 12)
        if k > 7 then
          local d = math.min((k - 6) * 1.5, math.max(0, 38 - (if (v.hurt or 0) ~= 0 then v.hurt else 0)))
          v.hurt = (if (v.hurt or 0) ~= 0 then v.hurt else 0) + d
          P:damage(d, "รถพลิกคว่ำ")
        end
      end
    end
    if mine and v.driver == P then
      self:carry(v)
      if T(v.spec.engine) then
        G.audio:engineSet(v.id, 0.25, 1)
      end
      if P.control and not T(G.ui.modal) and G.input:pressed("vehicle") then
        G.input:consume("vehicle")
        self:exit(P)
      end
    end
    if done then
      v.hurt = 0
      v.takeP = v.pitch
      if T(v.ai) and not v.tip then
        v.hitT = math.max(if (v.hitT or 0) ~= 0 then v.hitT else 0, 0.9)
      end
      if T(v.route) then
        local _ = (if (v.route.by or 0) ~= 0 then v.route.by else G.force):halt(v)
      end
      return
    end
    if self:bump(v, mine) then
      return
    end
    local ux, uz = self:velOf(v)
    local sp = hypot(ux, uz)
    if sp > 3 and (v.gap or nan) < 2 then
      G.npcs:hitAt(v.pos.x, v.pos.z, v.spec.len * 0.7 + v.spec.r * 0.6, ux, uz, sp, mine, if T(v.spec.car) then 1 else 0.8, v.pos.y)
    end
    self:bounds(v)
  end
  Vehicles.bump = function(self, v, isPlayer)
    local S_ = v.spec
    local was = v.tum
    for _, o in self.list do
      if o == v or math.abs(o.pos.x - v.pos.x) > 6 or math.abs(o.pos.z - v.pos.z) > 6 or math.abs(o.pos.y - v.pos.y) > math.max(S_.top, o.spec.top) then
        continue
      end
      for _, _t28 in { self:circles(v) } do
        local ax, az = _t28[1], _t28[2]
        for _, _t29 in { self:circles(o) } do
          local bx2, bz2 = _t29[1], _t29[2]
          local dx = ax - bx2
          local dz = az - bz2
          local d = hypot(dx, dz)
          local m = S_.r + o.spec.r
          if d < m and d > 0.0001 then
            local push = (m - d) * 0.5
            self:nudge(v, dx / d * push, dz / d * push)
            if (T(v.route) and (v.route.by or 0) ~= 0 and o.driver ~= G.player) or (T(o.route) and (o.route.by or 0) ~= 0 and not (isPlayer and isPlayer ~= 0)) then
              continue
            end
            if not o.driver and not T(o.route) and not o.tip and (not T(o.ai) or (o.hitT or nan) > 0) then
              self:nudge(o, -dx / d * push, -dz / d * push)
            end
            if (isPlayer and isPlayer ~= 0) and (T(o.ai) or T(o.route)) and T(o.rider) and not T(o.spec.car) then
              local ox2, oz2 = self:velOf(o)
              local mx, mz = self:velOf(v)
              local rx = mx - ox2
              local rz = mz - oz2
              local hitV = -(rx * dx + rz * dz) / d
              if hitV > 3.5 and hypot(mx, mz) > 3 then
                local _t30 = hypot(rx, rz)
                local f = if (_t30 or 0) ~= 0 then _t30 else 1
                local n = self:unseat(o, rx / f, rz / f, math.min(9, f * 0.7), "ram")
                if T(n) then
                  G.conduct:report("hit", o.pos, { victim = n })
                  G.player.shake = math.min(1, G.player.shake + 0.5)
                  if random() < 0.6 then
                    n.after = "brawl"
                  end
                end
              end
            end
            self:hit(v, o, dx / d, dz / d, (ax + bx2) / 2, (az + bz2) / 2, isPlayer)
            if ((isPlayer and isPlayer ~= 0) and v.driver ~= G.player) or (v.tum and not was) then
              return true
            end
          end
        end
      end
    end
    return false
  end
  Vehicles.wall = function(self, v, n, hard, px, pz, isPlayer, V0)
    local S_ = v.spec
    local rx = px - v.pos.x
    local rz = pz - v.pos.z
    local rn = rz * n.x - rx * n.z
    local j = (if hard > 3 then 1.2 else 1) * hard / (1 + rn * rn / (S_.len * S_.len + 0.8))
    if hard > 2.5 then
      G.loose:struck(n.collider, hard, n.x, n.z, S_.mass)
      local near = if isPlayer then 1 else clamp(nil, 1 - G.player.pos:distanceTo(v.pos) / 45, 0, 1)
      if near > 0 and (G.time or nan) > ((if T(v.loudT) then v.loudT else 0) or nan) then
        v.loudT = G.time + 0.2
        G.audio:crash(clamp(nil, hard / 16, 0.15, 1), hard > 11 and not not T(S_.car), if isPlayer then nil else v.pos)
      end
      if isPlayer then
        G.player.shake = math.min(1, G.player.shake + 0.2 + hard / 18)
      end
    end
    if T(S_.car) and hard > 9.5 then
      local b = loosen(nil, v)
      R.dyn(b, "push", n.x * j, j * 0.05, n.z * j, px, b.p.y - 0.36, pz)
      if isPlayer then
        G.player:damage((hard - 8.5) * 1.6, "รถชน")
      end
      return
    end
    self:shove(v, n.x * j, n.z * j, px, pz)
    if not T(S_.car) and isPlayer and hard > 7.5 then
      self:spill(v, hard, V0)
      if v.tum then
        R.dyn(v.tum, "push", -n.x * hard * 0.3, 1.2, -n.z * hard * 0.3, v.pos.x, v.tum.p.y + 0.45, v.pos.z)
      end
    end
  end
  Vehicles.spill = function(self, v, sp, V)
    if V == nil then
      V = { self:velOf(v) }
    end
    v.fallSide = if (v.lean or nan) > 0 then 1 else if (v.lean or nan) < 0 then -1 else if random() < 0.5 then -1 else 1
    local fx, fz = v:forward()
    local at = v.speed
    v.speed = 0
    self:exit(G.player, true)
    v.speed = at
    local b = loosen(nil, v)
    b.w.x += fx * v.fallSide * 2.2
    b.w.z += fz * v.fallSide * 2.2
    b.v.y = math.max(b.v.y, 0.8)
    G.player.vel:set(V[1] * 0.5, 4, V[2] * 0.5)
    G.player:damage(math.min(26, sp * 1.8), "รถล้ม")
    G.hud:notify("รถล้ม! ระวังหน่อยนะ", "bad")
  end
  Vehicles.velOf = function(self, q)
    if q.tum then
      return q.tum.v.x, q.tum.v.z
    end
    local fx, fz = q:forward()
    local K = q.knock
    return fx * q.speed + (if K then K.x else 0), fz * q.speed + (if K then K.z else 0)
  end
  Vehicles.hit = function(self, v, o, nx, nz, px, pz, isPlayer)
    local ax, az = self:velOf(v)
    local bx2, bz2 = self:velOf(o)
    local rel = (ax - bx2) * (nx or nan) + (az - bz2) * (nz or nan)
    if rel > -0.4 then
      return 0
    end
    local function arm(_, q)
      local r = ((pz or nan) - q.pos.z) * (nx or nan) - ((px or nan) - q.pos.x) * (nz or nan)
      return 1 + r * r / (q.spec.len * q.spec.len + 1.6)
    end
    local a = v.spec.mass
    local b = o.spec.mass
    local j = -1.55 * rel / (arm(nil, v) / a + arm(nil, o) / b)
    local da = j / a
    local db = j / b
    self:shove(v, (nx or nan) * da, (nz or nan) * da, px, pz)
    self:shove(o, -nx * db, -nz * db, px, pz)
    local hard = -rel
    local near = clamp(nil, 1 - G.player.pos:distanceTo(v.pos) / 45, 0, 1)
    if hard > 2 and (near or nan) > 0 then
      G.audio:crash(math.min(1, hard / 12), hard > 7, if (isPlayer and isPlayer ~= 0) or o.driver == G.player then nil else v.pos)
    end
    if (isPlayer and isPlayer ~= 0) or o.driver == G.player then
      local mine = if (isPlayer and isPlayer ~= 0) then da else db
      local my = if (isPlayer and isPlayer ~= 0) then v else o
      if hard > 2 then
        G.player.shake = math.min(1, G.player.shake + hard / 14)
      end
      if not T(my.spec.car) and mine > 6.5 then
        self:spill(my, mine)
      elseif T(my.spec.car) and mine > 7 then
        G.player:damage((mine - 6) * 1.6, "รถชน")
      end
      if hard > 4 and T(o.ai) and (T(o.spec.car) or o == self.toonBike) and not (G.time - (self.crossT or -99) < 6) then
        self.crossT = G.time
        G.audio:horn(if T(o.spec.car) then "car" else "bike", o.pos)
        G.hud:subtitle(if o == self.van then "น้ากบรถตู้" else if o == self.toonBike then "ตูน 6/3" else "ชาวบ้าน", ({ "เฮ้ย! ขับรถประสาไหรนิ!", "รถพี่! ดูทางมั่งดิน้อง!", "โอ๊ย กันชนใหม่ของพี่!" })[math.floor(random() * 3) + 1], 2.6)
      end
    end
    return hard
  end
  Vehicles.shove = function(self, q, dx, dz, px, pz)
    local fx, fz = q:forward()
    local S_ = q.spec
    local dv = hypot(dx, dz)
    local steered = (q.driver and not G.player.mount) or q.route
    if q.tum then
      R.dyn(q.tum, "push", dx, dv * 0.08, dz, px, q.tum.p.y + 0.1, pz)
      return
    end
    local side = math.abs(dx * fz - dz * fx) / (if (dv or 0) ~= 0 then dv else 1)
    if if T(S_.car) then dv > 10 - 4 * side else not q.driver and not T(q.ai) and not T(q.route) and dv > 2 then
      local b = loosen(nil, q)
      local up = if T(S_.car) then 0.1 + 0.08 * side else 0.28
      R.dyn(b, "push", dx, dv * up, dz, px, b.p.y + (if T(S_.car) then S_.top * 0.2 else 0.05), pz, if T(S_.car) then 1 else 0.6)
      if T(q.ai) then
        q.hitT = 2.2
      end
      return
    end
    if q.tip then
      local b = loosen(nil, q)
      R.dyn(b, "push", dx, dv * 0.1, dz, px, b.p.y, pz)
      return
    end
    local _t32 = q.knock
    if not _t32 then
      local _t31 = { x = 0, z = 0, w = 0 }
      q.knock = _t31
      _t32 = _t31
    end
    local K = _t32
    local rx = (px or nan) - q.pos.x
    local rz = (pz or nan) - q.pos.z
    K.w = clamp(nil, K.w + (rz * dx - rx * dz) / (S_.len * S_.len + 0.8) * (if T(steered) then clamp(nil, 0.25 + dv * 0.09, 0.3, 0.9) else 0.9), -3.6, 3.6)
    if T(steered) then
      local along = dx * fx + dz * fz
      q.speed += along
      dx -= along * fx
      dz -= along * fz
    elseif T(q.ai) and dv > 1.2 then
      K.x += fx * q.speed * 0.6
      K.z += fz * q.speed * 0.6
      q.speed = 0
      q.hitT = 2.2
    end
    K.x += dx
    K.z += dz
    if dv > 4 and not T(steered) then
      q.pos.y += 0.06
      q.vy = math.min(2.8, dv * 0.32)
      q.air = 0.01
    end
  end
  Vehicles.rejoin = function(self, v)
    local r = roadNearest(nil, v.pos.x, v.pos.z)
    local ai = v.ai
    ai.s = clamp(nil, r.s, self.roadMin, self.roadMax)
    ai.off = (v.pos.x - r.x) * r.tz * ai.dir - (v.pos.z - r.z) * r.tx * ai.dir - ai.lane
    v.speed = 0
    v.knock = nil
    v.hitT = 0
    v.fallen = 0
  end
  Vehicles.honked = function(self, v)
    local fx, fz = v:forward()
    for _, n in G.npcs.list do
      if not n.present then
        continue
      end
      local dx = n.pos.x - v.pos.x
      local dz = n.pos.z - v.pos.z
      local d = hypot(dx, dz)
      if d < 10 and (dx * fx + dz * fz) / (if (d or 0) ~= 0 then d else 1) > 0.5 and random() < 0.5 then
        n:sayRandom("scared")
      end
    end
  end
  Vehicles.climbing = function(self, v, dt)
    local g = v.getOn
    if not g then
      return false
    end
    local M_ = v.riderModel
    local _t33 = g.t + dt
    g.t = _t33
    local k = math.min(1, _t33 / 1.1)
    local u = if T(g.off) then 1 - k else k
    local q = mountAt(nil, v.spec, M_.H, u, g.side)
    if T(g.at) then
      local sx, sz = v:toWorld(R.num(g.side) * v.spec.stand[1], v.spec.stand[2])
      local dx = R.index(g.at, 0) - sx
      local dz = R.index(g.at, 1) - sz
      local c = math.cos(v.heading)
      local s = math.sin(v.heading)
      local e = 1 - ss(nil, 0.1, 0.8, u)
      q.x += (dx * c - dz * s) * e
      q.z += (dx * s + dz * c) * e
    end
    M_.mount = { u = u, side = g.side, car = false }
    M_.mesh.position:set(q.x, q.y, q.z)
    M_.mesh.rotation.y = q.h
    v.speed = 0
    if k < 1 then
      return true
    end
    v.getOn = nil
    M_.mount = nil
    return false
  end
  Vehicles.seat = function(self, v)
    local M_ = v.riderModel
    local q = mountAt(nil, v.spec, M_.H, 1, 1)
    M_.mount = nil
    M_.target.ride = 1
    M_.blend.ride = 1
    M_.mesh.position:set(q.x, q.y, q.z)
    M_.mesh.rotation.y = 0
  end
  Vehicles.traffic = function(self, v, dt)
    local ai = v.ai
    if (v.hitT or nan) > 0 then
      v.hitT -= dt
      v.speed = damp(nil, v.speed, 0, 3, dt)
      v.steerAng = 0
      self:move(v, dt, false)
      if T(v.ai) and (v.hitT or nan) <= 0 then
        self:rejoin(v)
      end
      return
    end
    if self:climbing(v, dt) then
      return
    end
    local fx, fz = v:forward()
    local want = ai.cruise
    local player = G.player
    local function checkObs(_, x_, z_, rad)
      local dx = x_ - v.pos.x
      local dz = z_ - v.pos.z
      local ahead = dx * fx + dz * fz
      local lat = math.abs(-dx * fz + dz * fx)
      if ahead > 0 and ahead < 14 and lat < rad then
        want = math.min(want, math.max(0, (ahead - 4) * 1.2))
      end
    end
    local pp = if T(player.vehicle) then player.vehicle.pos else player.pos
    checkObs(nil, pp.x, pp.z, 1.8)
    for _, o in self.list do
      if o ~= v and (T(o.ai) or o.driver or T(o.route)) then
        checkObs(nil, o.pos.x, o.pos.z, 1.6)
        if T(o.route) then
          checkObs(nil, o.pos.x + math.sin(o.heading) * o.speed * 0.9, o.pos.z + math.cos(o.heading) * o.speed * 0.9, 1.8)
        end
      end
    end
    for _, n in G.npcs.list do
      if n.present and math.abs(n.pos.x - v.pos.x) < 15 and math.abs(n.pos.z - v.pos.z) < 15 then
        checkObs(nil, n.pos.x, n.pos.z, 1.4)
      end
    end
    if (want or nan) < 1 and (ai.cruise or nan) > 0 then
      ai.waitT = (if T(ai.waitT) then ai.waitT else 0) + (dt or nan)
      if (ai.waitT or nan) > 1.5 then
        ai.waitT = -4
        G.audio:horn(if T(v.spec.car) then "car" else "bike", v.pos)
      end
    end
    v.speed = damp(nil, v.speed, want, if (want or nan) < (v.speed or nan) then 3 else 1.2, dt)
    ai.s += v.speed * (dt or nan) * ai.dir
    if (ai.s or nan) > (self.roadMax or nan) or (ai.s or nan) < (self.roadMin or nan) then
      ai.dir *= -1
      ai.s = clamp(nil, ai.s, self.roadMin, self.roadMax)
    end
    local p = roadAt(nil, ai.s)
    local tx = p.tx * ai.dir
    local tz = p.tz * ai.dir
    local lx = tz
    local lz = -tx
    if T(ai.off) then
      ai.off = if math.abs(ai.off) < 0.05 then 0 else damp(nil, ai.off, 0, 0.7 * clamp(nil, v.speed / 4, 0, 1), dt)
    end
    local lane = ai.lane + R.num(if T(ai.off) then ai.off else 0)
    local x = p.x + lx * lane
    local z = p.z + lz * lane
    v.pos.x = damp(nil, v.pos.x, x, 6, dt)
    v.pos.z = damp(nil, v.pos.z, z, 6, dt)
    v.heading = dampAngle(nil, v.heading, math.atan2(tx, tz), 5, dt)
    v.pos.y = G.terrain:h(v.pos.x, v.pos.z) + 0.05
    do
      local A = v.spec.axle
      local sx = math.sin(v.heading) * A
      local sz = math.cos(v.heading) * A
      local T_ = G.terrain
      v.pitch = damp(nil, v.pitch, math.atan((T_:h(v.pos.x + sx, v.pos.z + sz) - T_:h(v.pos.x - sx, v.pos.z - sz)) / (2 * A)), 10, dt)
      v.roll = 0
      v.vy = 0
      v.air = 0
    end
    v.steerAng = 0
    if G.npcs and (v.speed or nan) > 3 then
      G.npcs:hitAt(v.pos.x + fx * v.spec.len, v.pos.z + fz * v.spec.len, v.spec.r, fx * v.speed, fz * v.speed, v.speed, false, 1, v.pos.y)
    end
    if not T(player.vehicle) and (v.speed or nan) > 4 then
      local d = hypot(player.pos.x - (v.pos.x + fx * v.spec.len), player.pos.z - (v.pos.z + fz * v.spec.len))
      if d < v.spec.r + 0.35 and player.pos.y < 1 then
        player:damage(v.speed * 2.2, "ถูกรถชน")
        player.vel.x += fx * v.speed * 0.8
        player.vel.z += fz * v.speed * 0.8
        player.vel.y = 3
        player.onGround = false
        v.speed = 0
      end
    end
  end
  Vehicles.sync = function(self, v, dt)
    local S_ = v.spec
    if (S_.lean or 0) ~= 0 then
      local target = if v.driver or T(v.ai) or (T(v.route) and not v.getOn) then clamp(nil, -v.steerAng * v.speed * 0.12, -0.55, 0.55) else 0.12
      v.lean = damp(nil, v.lean, target, 6, if (dt or 0) ~= 0 then dt else 1)
      if (v.fallen or nan) > 0 then
        v.lean = lerp(nil, v.lean, (if (v.fallSide or 0) ~= 0 then v.fallSide else 1) * 1.36, v.fallen * v.fallen)
      end
    else
      v.lean = 0
    end
    pose(nil, v, dt)
    v.wheelRot += v.speed * (if (dt or 0) ~= 0 then dt else 0) / S_.wheelR
    local still = not v.driver and not T(v.ai) and not T(v.route) and not v.getOn and math.abs(v.speed) < 0.05 and not v.knock and not v.tum
    if v.full and v.full.visible ~= still then
      v.full.visible = still
      v.body.visible = not still
      for _, w in iter(v.wheels) do
        w.visible = not still
      end
    end
    if still then
      return
    end
    R.forEach(v.wheels, function(_, w, i)
      w.rotation.x = v.wheelRot
      if not T(v.spec.car) and i == 0 then
        w.rotation.y = v.steerAng * 0.6
      end
      if T(v.spec.car) and w.position.z > 0 then
        w.rotation.y = v.steerAng
      end
    end)
    local rider = if T(v.crew) and T(v.crew.mesh.visible) then v.crew else v.riderModel
    if (rider and rider ~= "") and T(rider.mesh.visible) then
      rider:setFar(G.camera.position:distanceToSquared(v.pos) > 170)
      rider:update(if (dt or 0) ~= 0 then dt else 0, 0)
    end
    if v.driver == G.player and G.player.mount then
      self:mountStep(G.player, v, if (dt or 0) ~= 0 then dt else 0)
      G.player.model.mesh.visible = true
    elseif v.driver == G.player then
      local m = G.player.model.mesh
      place(nil, v, S_.seat[1], rideY(nil, S_, G.player.model.H), S_.seat[2], m.position)
      m.rotation.order = "YXZ"
      m.quaternion:copy(v.group.quaternion)
      m.visible = not T(v.spec.car) or (G.player.mode == "tp" and not v.spec.tinted)
    end
  end
  E.Vehicles = Vehicles
end
