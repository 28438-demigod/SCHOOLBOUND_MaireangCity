-- Made from the web game's src/entities/arms.js by roblox/tools/build.mjs. Change that file, not this one.
--!nocheck
--!nolint
return function(R, M, W)
local E = M["entities/arms"]
local len, ix, T, S, add, iter, nan = R.len, R.ix, R.T, R.S, R.add, R.iter, 0 / 0
local function round(x) return math.floor(x + 0.5) end
local function trunc(x) return x < 0 and math.ceil(x) or math.floor(x) end
local function hypot(a, b) return math.sqrt(a * a + b * b) end
local random = R.random
  local THREE = M["lib/three"]
  local mergeGeometries = M["lib/three"].mergeGeometries
  local litMat = M["lib/builder"].litMat
  local RoundedBoxGeometry = M["lib/three"].RoundedBoxGeometry
  local FONT = M["lib/textures"].FONT
  local texFromCanvas = M["lib/textures"].texFromCanvas
  local mat = nil
  local function material(_)
    local _t2 = mat
    if not T(_t2) then
      local _t1 = litMat(nil, { vertexColors = true }, { roughness = 0.6, metalness = 0.1 })
      mat = _t1
      _t2 = _t1
    end
    return _t2
  end
  local function paint(_, g, color)
    g = if T(g.index) then g:toNonIndexed() else g
    g:deleteAttribute("uv")
    local c = THREE.Color.new(color)
    local n = g.attributes.position.count
    local a = table.create(n * 3, 0)
    do
      for i = 0, math.ceil(n) - 1 do
        a[i * 3 + 1] = c.r
        a[i * 3 + 2] = c.g
        a[i * 3 + 3] = c.b
      end
    end
    g:setAttribute("color", THREE.BufferAttribute.new(a, 3))
    return g
  end
  local function box(_, color, x, y, z, w, h, d, r)
    if r == nil then
      r = {}
    end
    local g = THREE.BoxGeometry.new(w, h, d)
    if (r.z or 0) ~= 0 then
      g:rotateZ(r.z)
    end
    if (r.x or 0) ~= 0 then
      g:rotateX(r.x)
    end
    if (r.y or 0) ~= 0 then
      g:rotateY(r.y)
    end
    g:translate(x, y, z)
    return paint(nil, g, color)
  end
  local function rod(_, color, z0, z1, r0, r1, x, y, seg)
    if r1 == nil then
      r1 = r0
    end
    if x == nil then
      x = 0
    end
    if y == nil then
      y = 0
    end
    if seg == nil then
      seg = 9
    end
    local g = THREE.CylinderGeometry.new(r1, r0, z1 - z0, seg)
    g:rotateX(math.pi / 2)
    g:translate(x, y, (z0 + z1) / 2)
    return paint(nil, g, color)
  end
  local WEAPONS = R.ord({
    fist = { name = "มือเปล่า", icon = "fist" },
    stick = { name = "ไม้คมแฝก", icon = "stick", reach = 2.05, dmg = 60, life = 2, dur = 0.56, price = 150 },
    sling = { name = "หนังสติ๊ก", icon = "sling", dmg = 60, life = 2, full = { dmg = 90, life = 5 }, draw = 1.1, dur = 0.75, price = 150, load = "ammo" },
    popgun = {
    name = "ฉับโผงยักษ์",
    icon = "popgun",
    dmg = 60,
    life = 10,
    head = 2,
    dur = 0.9,
    price = 500,
    load = "shells",
    shell = 100,
    pack = 3,
    max = 99,
    pop = "นัดเดียวจอด",
    round = "ลูกฉับโผง"
  },
    breaker = {
    name = "ปืนหักคอ",
    icon = "breaker",
    dmg = 14,
    life = 1.75,
    seeds = 15,
    wide = 0.17,
    cone = 0.4,
    reach = 15,
    dur = 1.25,
    price = 1000,
    load = "slugs",
    shell = 125,
    pack = 3,
    max = 99,
    pop = "กระจายโดนหลายคน",
    round = "ลูกปืนหักคอ"
  }
  }, "fist|stick|sling|popgun|breaker")
  E.WEAPONS = WEAPONS
  local function isGun(_, k) return k == "popgun" or k == "breaker" end
  E.isGun = isGun
  local GUNS = R.ord({
    rifle = { dmg = 4, burst = 3, gap = 0.12, rest = { 1.3, 2.1 }, hit = 0.5, range = { 8, 15 }, muzzle = { 0, -0.64, 0.066 }, two = true, run = 4.6 },
    smg = { dmg = 3, burst = 5, gap = 0.08, rest = { 1.1, 1.8 }, hit = 0.42, range = { 4, 8.5 }, muzzle = { 0, -0.4, 0.06 }, two = true, run = 5.1 },
    goldgun = { dmg = 11, burst = 1, gap = 0.2, rest = { 0.8, 1.25 }, hit = 0.6, range = { 4, 9 }, muzzle = { 0, -0.2, 0.04 }, two = false, run = 4.7 },
    pistol = { dmg = 8, burst = 2, gap = 0.26, rest = { 1, 1.6 }, hit = 0.5, range = { 4, 10 }, muzzle = { 0, -0.19, 0.04 }, two = false, run = 4.4 },
    police = { dmg = 4, burst = 1, gap = 0.26, rest = { 1.1, 1.9 }, hit = 0.42, range = { 5, 11 }, muzzle = { 0, -0.19, 0.04 }, two = false, run = 4.5, arm = "pistol" },
    popgun = { muzzle = { 0, -0.56, 0.05 }, two = true },
    breaker = { muzzle = { 0, -0.3, 0.05 }, two = false }
  }, "rifle|smg|goldgun|pistol|police|popgun|breaker")
  E.GUNS = GUNS
  local AMMO = R.ord({ pack = 15, price = 20, max = 200 }, "pack|price|max")
  E.AMMO = AMMO
  local ONLINE = R.ord({
    stick = { price = 0 },
    sling = { price = 0 },
    popgun = { price = 3000, shell = 50, pack = 10, max = 10 },
    breaker = { price = 30000, shell = 75, pack = 5, max = 5 },
    ammo = { pack = 10, price = 20, max = 20 }
  }, "stick|sling|popgun|breaker|ammo")
  E.ONLINE = ONLINE
  local function can(_, color, dark, k)
    local function soft(_, c, x, y, z, w, h, d, r)
      local g_ = RoundedBoxGeometry.new(w * k, h * k, d * k, 2, r * k)
      g_:translate(x * k, y * k, z * k)
      return paint(nil, g_, c)
    end
    local p = { (soft(nil, color, 0, -0.2, 0, 0.15, 0.3, 0.24, 0.022)) }
    for _, s in { -1, 1 } do
      R.push(p, box(nil, dark, s * 0.076 * k, -0.2 * k, 0, 0.004, 0.012 * k, 0.24 * k, { x = 0.86 }), box(nil, dark, s * 0.076 * k, -0.2 * k, 0, 0.004, 0.012 * k, 0.24 * k, { x = -0.86 }), box(nil, dark, 0, -0.03 * k, s * 0.062 * k - 0.02 * k, 0.03 * k, 0.06 * k, 0.016 * k))
    end
    table.insert(p, (box(nil, dark, 0, 0, -0.02 * k, 0.03 * k, 0.018 * k, 0.15 * k)))
    local g = THREE.CylinderGeometry.new(0.014 * k, 0.022 * k, 0.12 * k, 9)
    g:rotateX(0.62)
    g:translate(0, -0.015 * k, 0.118 * k)
    table.insert(p, (paint(nil, g, "#17181b")))
    return p
  end
  local PARTS = R.ord({
    stick = function(_)
    local p = { (box(nil, "#a56a36", 0, 0, 0.36, 0.018, 0.05, 0.62)) }
    for _, s in { 1, -1 } do
      R.push(p, box(nil, "#8a5528", 0, s * 0.024, 0.37, 0.026, 0.012, 0.6), box(nil, "#bd8248", s * 0.0095, 0, 0.4, 0.002, 0.022, 0.5))
    end
    table.insert(p, (rod(nil, "#2b1d14", -0.13, 0.06, 0.0165, 0.0175)))
    for _, z in { -0.11, -0.07, -0.03, 0.01, 0.045 } do
      table.insert(p, (rod(nil, "#c9a36a", z, z + 0.012, 0.0185)))
    end
    return p
  end,
    sling = function(_)
    local p = { (rod(nil, "#7a4f28", -0.075, 0.045, 0.013, 0.012)) }
    for _, s in { 1, -1 } do
      R.push(p, box(nil, "#7a4f28", s * 0.02, 0, 0.065, 0.018, 0.02, 0.055, { y = s * 0.62 }), rod(nil, "#83562d", 0.08, 0.125, 0.0095, 0.009, s * 0.037))
      table.insert(p, (rod(nil, "#c8202a", 0.1, 0.114, 0.0125, 0.0125, s * 0.037)))
    end
    return p
  end,
    popgun = function(_)
    local function y(_, color, y0, y1, r0, r1, seg, z)
      if r1 == nil then
        r1 = r0
      end
      if seg == nil then
        seg = 14
      end
      if z == nil then
        z = 0.045
      end
      local g = THREE.CylinderGeometry.new(r1, r0, math.abs(y1 - y0), seg)
      g:translate(0, (y0 + y1) / 2, z)
      return paint(nil, g, color)
    end
    local p = { y(nil, "#8fae4e", -0.56, 0.1, 0.036), y(nil, "#17130c", -0.5615, -0.55, 0.026), y(nil, "#c9a36a", 0.1, 0.24, 0.014), y(nil, "#8a5a2c", 0.22, 0.27, 0.034, 0.03), (y(nil, "#7c5228", -0.02, 0.03, 0.017, 0.017, 10, 0)) }
    for _, v in { -0.55, -0.33, -0.1, 0.09 } do
      table.insert(p, (y(nil, "#6d8b38", v - 0.009, v + 0.009, 0.0405)))
    end
    for _, v in { -0.46, -0.2, -0.17, 0.03 } do
      table.insert(p, (y(nil, "#c8202a", v - 0.012, v + 0.012, 0.0385)))
    end
    R.push(p, box(nil, "#8a5a2c", 0, 0, 0.012, 0.03, 0.04, 0.06), box(nil, "#7c5228", 0, -0.3, 0, 0.03, 0.05, 0.03))
    return p
  end,
    breaker = function(_)
    local c = "#c6cbd2"
    local d = "#8d949d"
    local w = "#8a3420"
    local p = { box(nil, c, 0, 0, 0.024, 0.026, 0.11, 0.026), box(nil, c, 0, 0.012, 0.05, 0.04, 0.046, 0.044), box(nil, c, 0, -0.07, 0.014, 0.022, 0.07, 0.022), box(nil, d, 0, 0.046, 0.066, 0.01, 0.024, 0.026, { x = 0.5 }), box(nil, d, 0, 0.05, 0.03, 0.012, 0.03, 0.01, { x = 0.4 }), box(nil, c, 0, 0.022, -0.036, 0.024, 0.05, 0.112, { x = -0.24 }), (box(nil, d, 0, 0.034, -0.094, 0.034, 0.056, 0.008, { x = -0.24 })) }
    for _, s in { -1, 1 } do
      table.insert(p, (box(nil, w, s * 0.0145, 0.022, -0.036, 0.009, 0.044, 0.1, { x = -0.24 })))
      for _, z in { -0.004, -0.07 } do
        table.insert(p, (box(nil, "#d9dde2", s * 0.0195, 0.022 - z * 0.24 - 0.008, z, 0.002, 0.007, 0.007)))
      end
    end
    R.push(p, box(nil, c, 0, -0.052, -0.022, 0.012, 0.056, 0.005), box(nil, c, 0, -0.079, -0.006, 0.012, 0.005, 0.034), box(nil, d, 0, -0.04, -0.004, 0.007, 0.007, 0.026, { x = -0.3 }))
    return p
  end,
    baton = function(_) return { rod(nil, "#141518", -0.09, 0.44, 0.0165, 0.0155), rod(nil, "#2a2c31", -0.1, 0.05, 0.019), (rod(nil, "#3a3d44", 0.05, 0.058, 0.026)) } end,
    torch = function(_)
    local function r(_, c, y0, y1, a, b)
      if b == nil then
        b = a
      end
      local g = THREE.CylinderGeometry.new(a, b, math.abs(y1 - y0), 9)
      g:translate(0, (y0 + y1) / 2, 0)
      g:rotateX(0.526)
      return paint(nil, g, c)
    end
    return { r(nil, "#c8202a", -0.1, 0.07, 0.016), r(nil, "#17181b", 0.07, 0.12, 0.011), r(nil, "#b9862f", -0.15, -0.1, 0.012, 0.02), (r(nil, "#9aa0a6", -0.415, -0.14, 0.0045)) }
  end,
    grinder = function(_)
    local function r(_, c, y0, y1, a, b)
      if b == nil then
        b = a
      end
      local g = THREE.CylinderGeometry.new(a, b, math.abs(y1 - y0), 12)
      g:translate(0, (y0 + y1) / 2, 0)
      g:rotateX(0.526)
      return paint(nil, g, c)
    end
    local disc = THREE.CylinderGeometry.new(0.063, 0.063, 0.006, 20)
    disc:rotateX(-0.5)
    disc:translate(0, -0.175, -0.148)
    return { r(nil, "#e2761f", -0.1, 0.1, 0.031), r(nil, "#17181b", 0.1, 0.15, 0.024), r(nil, "#8d939b", -0.18, -0.1, 0.026, 0.034), box(nil, "#17181b", 0.055, -0.13, -0.075, 0.09, 0.022, 0.022), (paint(nil, disc, "#5b4a3a")) }
  end,
    visor = function(_)
    local g = THREE.CylinderGeometry.new(0.112, 0.098, 0.235, 16, 1, true, -1.42, 2.84)
    local side = g:clone():scale(-1, 1, 1)
    side:computeVertexNormals()
    for _, q in { g, side } do
      q:translate(0, -0.004, 0.018)
    end
    return R.join_(false, paint(nil, g, "#1b1e23"), false, paint(nil, side, "#101216"), false, box(nil, "#30343b", 0, 0.022, 0.128, 0.098, 0.062, 0.012), false, box(nil, "#0f3d2a", 0, 0.022, 0.1345, 0.08, 0.044, 0.004), false, box(nil, "#30343b", 0, 0.104, 0, 0.2, 0.016, 0.02), true, R.map(({ -1, 1 }), function(_, s) return box(nil, "#30343b", s * 0.105, 0.02, 0, 0.012, 0.03, 0.05) end))
  end,
    pen = function(_)
    local function y(_, c, y0, y1, r0, r1)
      if r1 == nil then
        r1 = r0
      end
      local g = THREE.CylinderGeometry.new(r1, r0, math.abs(y1 - y0), 12)
      g:translate(0, (y0 + y1) / 2, 0)
      return paint(nil, g, c)
    end
    return { y(nil, "#1d55c4", -0.11, 0.07, 0.0095), y(nil, "#e9edf2", -0.118, -0.11, 0.0098), y(nil, "#c9ced6", -0.15, -0.118, 0.0035, 0.009), y(nil, "#15161a", -0.156, -0.15, 0.0016, 0.003), y(nil, "#e9edf2", 0.07, 0.078, 0.0098), y(nil, "#1b1c20", 0.078, 0.1, 0.0055), (box(nil, "#dfe3e8", 0.0115, 0.045, 0, 0.003, 0.055, 0.006)) }
  end,
    wrench = function(_)
    local c = "#c3cad2"
    local d = "#8e969f"
    local A = {}
    R.push(A, box(nil, c, 0, 0, 0.12, 0.014, 0.034, 0.36), box(nil, d, 0.0075, 0, 0.12, 0.002, 0.016, 0.24), box(nil, d, -0.0075, 0, 0.12, 0.002, 0.016, 0.24))
    for _, s in { 1, -1 } do
      R.push(A, box(nil, c, 0, s * 0.032, 0.342, 0.018, 0.026, 0.085, { x = s * (-0.16) }), box(nil, c, 0, s * 0.026, 0.3, 0.018, 0.04, 0.04))
    end
    local g = THREE.TorusGeometry.new(0.029, 0.0125, 8, 18)
    g:rotateY(math.pi / 2)
    g:translate(0, 0, -0.085)
    table.insert(A, (paint(nil, g, c)))
    return A
  end,
    phonelight = function(_)
    return { box(nil, "#15161a", 0, -0.075, 0.03, 0.074, 0.012, 0.15), box(nil, "#2a2d34", 0, -0.082, 0.03, 0.07, 0.003, 0.146), box(nil, "#0b0b0d", 0.018, -0.085, 0.085, 0.024, 0.004, 0.026), (box(nil, "#ffffff", -0.012, -0.086, 0.09, 0.014, 0.005, 0.014)) }
  end,
    board = function(_)
    return R.join_(false, box(nil, "#7a5230", -0.012, -0.12, 0.02, 0.008, 0.3, 0.215), false, box(nil, "#f6f6f1", -0.018, -0.13, 0.02, 0.004, 0.26, 0.19), false, box(nil, "#c9ced6", -0.02, 0.012, 0.02, 0.012, 0.022, 0.08), true, R.map(({ 0, 1, 2, 3, 4, 5 }), function(_, i) return box(nil, "#8a93a6", -0.0205, -0.04 - i * 0.034, 0.02, 0.001, 0.005, 0.15) end))
  end,
    umbrella = function(_)
    return { rod(nil, "#15161b", 0.02, 0.6, 0.026, 0.012), rod(nil, "#d8dce2", 0.6, 0.68, 0.006, 0.003), rod(nil, "#d8dce2", 0.015, 0.03, 0.028), rod(nil, "#2b1a12", -0.1, 0.02, 0.011), (box(nil, "#2b1a12", 0, 0.018, -0.105, 0.02, 0.05, 0.02)) }
  end,
    rifle = function(_)
    return { box(nil, "#23251f", 0, -0.02, 0.062, 0.042, 0.3, 0.062), box(nil, "#1b1c1f", 0, -0.17, 0.055, 0.05, 0.02, 0.066), box(nil, "#4a4f38", 0, -0.29, 0.06, 0.05, 0.24, 0.054), box(nil, "#17181a", 0, -0.5, 0.066, 0.017, 0.22, 0.017), box(nil, "#17181a", 0, -0.61, 0.066, 0.026, 0.05, 0.026), box(nil, "#17181a", 0, -0.44, 0.092, 0.012, 0.014, 0.05), box(nil, "#17181a", 0, 0, 0.012, 0.034, 0.042, 0.075), box(nil, "#17181a", 0, -0.115, -0.005, 0.026, 0.056, 0.13, { x = 0.18 }), box(nil, "#23251f", 0, 0.02, 0.112, 0.02, 0.17, 0.02), box(nil, "#4a4f38", 0, 0.21, 0.05, 0.036, 0.2, 0.05), (box(nil, "#4a4f38", 0, 0.31, 0.028, 0.038, 0.035, 0.11)) }
  end,
    smg = function(_)
    return { box(nil, "#1a1b1e", 0, -0.03, 0.058, 0.044, 0.27, 0.06), box(nil, "#26282d", 0, -0.2, 0.056, 0.046, 0.1, 0.05), box(nil, "#111214", 0, -0.31, 0.06, 0.034, 0.14, 0.034), box(nil, "#111214", 0, 0, 0.01, 0.034, 0.042, 0.072), box(nil, "#111214", 0, -0.13, -0.022, 0.026, 0.04, 0.14), box(nil, "#2f3238", 0, -0.03, 0.105, 0.036, 0.075, 0.034), box(nil, "#c8282f", 0, -0.069, 0.106, 0.02, 0.004, 0.02), box(nil, "#1a1b1e", 0, 0.19, 0.062, 0.018, 0.2, 0.02), (box(nil, "#1a1b1e", 0, 0.28, 0.035, 0.03, 0.025, 0.09)) }
  end,
    goldgun = function(_)
    return { box(nil, "#e0b43a", 0, -0.07, 0.036, 0.028, 0.23, 0.036), box(nil, "#f2d06a", 0, -0.07, 0.056, 0.02, 0.22, 0.007), box(nil, "#1a1412", 0, 0.008, -0.004, 0.026, 0.044, 0.072), box(nil, "#b98d22", 0, -0.055, 0.004, 0.012, 0.05, 0.012), (box(nil, "#17130d", 0, -0.187, 0.04, 0.012, 0.004, 0.012)) }
  end,
    pistol = function(_)
    return { box(nil, "#202226", 0, -0.07, 0.036, 0.027, 0.22, 0.034), box(nil, "#33363c", 0, -0.075, 0.055, 0.02, 0.2, 0.007), box(nil, "#4a2c1a", 0, 0.008, -0.004, 0.026, 0.044, 0.072), box(nil, "#15161a", 0, -0.055, 0.004, 0.012, 0.05, 0.012), (box(nil, "#0b0b0d", 0, -0.182, 0.04, 0.012, 0.004, 0.012)) }
  end,
    cane = function(_)
    return { rod(nil, "#1a1412", -0.02, 0.78, 0.013, 0.011), rod(nil, "#e0b84a", 0.02, 0.05, 0.016), rod(nil, "#e0b84a", 0.76, 0.79, 0.014), ((function(_)
      local g = THREE.SphereGeometry.new(0.03, 12, 9)
      g:translate(0, 0, -0.035)
      return paint(nil, g, "#e0b84a")
    end)(nil)) }
  end
  }, "stick|sling|popgun|breaker|baton|torch|grinder|visor|pen|wrench|phonelight|board|umbrella|rifle|smg|goldgun|pistol|cane")
  local function turn(_, g, z, x, y, dz)
    if x == nil then
      x = 0
    end
    if y == nil then
      y = 0
    end
    if dz == nil then
      dz = 0
    end
    g:rotateZ(z)
    g:translate(x, y, dz)
    return g
  end
  local function tube(_, color, y0, y1, r0, r1, seg, open)
    if seg == nil then
      seg = 14
    end
    if open == nil then
      open = false
    end
    local g = THREE.CylinderGeometry.new(r1, r0, y1 - y0, seg, 1, open)
    g:translate(0, (y0 + y1) / 2, 0)
    return paint(nil, g, color)
  end
  local function flat(_, color, r, y, d, z, sx, x)
    if sx == nil then
      sx = 1
    end
    if x == nil then
      x = 0
    end
    local g = THREE.CylinderGeometry.new(r, r, d, 22)
    g:rotateX(math.pi / 2)
    g:scale(sx, 1, 1)
    g:translate(x, y, z)
    return paint(nil, g, color)
  end
  local function plugged(_, color, guard, long, strings)
    local p = { flat(nil, color, 0.15, -0.21, 0.045, 0, 1.05), flat(nil, color, 0.112, -0.06, 0.045, 0, 1.16), (flat(nil, guard, 0.1, -0.13, 0.004, 0.024, 0.92, -0.02)) }
    for _, s in { 1, -1 } do
      table.insert(p, (turn(nil, box(nil, color, 0, 0, 0, 0.055, 0.12, 0.044), s * 0.42, s * 0.1, 0.045 - (if s < 0 then 0.015 else 0))))
    end
    for _, y in { -0.07, -0.17 } do
      table.insert(p, (box(nil, "#101114", 0, y, 0.029, 0.085, 0.03, 0.012)))
    end
    R.push(p, box(nil, "#c9ccd0", 0, -0.255, 0.028, 0.08, 0.028, 0.012), box(nil, "#c99a5c", 0, 0.24 + long / 2, 0.012, 0.046, 0.5 + long, 0.024), box(nil, "#2a1810", 0, 0.23 + long / 2, 0.026, 0.044, 0.52 + long, 0.006), box(nil, color, 0.006, 0.55 + long, 0.01, 0.066, 0.14, 0.018))
    do
      for i = 0, math.ceil(strings) - 1 do
        local x = (i - (strings - 1) / 2) * 0.011
        R.push(p, box(nil, "#e8e4da", x, 0.12 + long / 2, 0.036, 0.0018, 0.76 + long, 0.0018), box(nil, "#c9ccd0", 0.05, 0.505 + long + i * 0.095 / strings, 0.012, 0.026, 0.011, 0.011))
      end
    end
    return p
  end
  R.O_assign(PARTS, {
    bass = function(_) return plugged(nil, "#a8202c", "#17181b", 0.13, 4) end,
    trumpet = function(_)
    local c = "#e0b03c"
    local d = "#b98a26"
    local function pipe(_, r0, r1, z0, z1, x, y, k, seg)
      if x == nil then
        x = 0
      end
      if y == nil then
        y = 0
      end
      if k == nil then
        k = c
      end
      if seg == nil then
        seg = 12
      end
      local g = THREE.CylinderGeometry.new(r1, r0, z1 - z0, seg)
      g:rotateX(math.pi / 2)
      g:translate(x, y, (z0 + z1) / 2)
      return paint(nil, g, k)
    end
    local p = { pipe(nil, 0.007, 0.007, -0.23, 0.1, 0, 0.026), pipe(nil, 0.012, 0.005, -0.262, -0.23, 0, 0.026, "#d9dce0"), pipe(nil, 0.008, 0.011, -0.1, 0.12, 0, -0.03), pipe(nil, 0.011, 0.02, 0.12, 0.17, 0, -0.03), pipe(nil, 0.02, 0.036, 0.17, 0.205, 0, -0.03, c, 16), pipe(nil, 0.036, 0.066, 0.205, 0.23, 0, -0.03, c, 18), (pipe(nil, 0.06, 0.06, 0.2305, 0.2315, 0, -0.03, d, 18)) }
    for _, z in { 0.1, -0.1 } do
      table.insert(p, (box(nil, c, 0, -0.002, z, 0.014, 0.07, 0.014)))
    end
    for _, z in { -0.032, 0, 0.032 } do
      R.push(p, tube(nil, d, -0.06, 0.04, 0.0135, 0.0135, 12):translate(0, 0, z), tube(nil, "#eceef0", 0.04, 0.062, 0.004, 0.004, 8):translate(0, 0, z), tube(nil, "#eceef0", 0.062, 0.068, 0.01, 0.01, 10):translate(0, 0, z))
    end
    return p
  end,
    electric = function(_) return plugged(nil, "#2a62b8", "#f1efe8", 0, 6) end,
    tea = function(_)
    return { rod(nil, "#e08a3c", -0.045, 0.058, 0.026, 0.034, 0, 0, 14), rod(nil, "#f3e3d0", 0.058, 0.068, 0.0345, 0.035, 0, 0, 14), rod(nil, "#ffffff", 0.068, 0.071, 0.037, 0.037, 0, 0, 14), (rod(nil, "#d8262e", 0.06, 0.15, 0.0035, 0.0035, 0.012, 0.004, 6)) }
  end,
    pinkbag = function(_)
    local y = -0.03
    local p = { box(nil, "#f07fae", -0.012, y - 0.185, 0, 0.055, 0.25, 0.34), box(nil, "#f79ec2", -0.012, y - 0.15, 0, 0.061, 0.17, 0.325), (box(nil, "#c9527f", -0.012, y - 0.312, 0, 0.06, 0.012, 0.344)) }
    for _, s in { 1, -1 } do
      R.push(p, box(nil, "#fff3f8", -0.012, y - 0.235, s * 0.1, 0.066, 0.034, 0.03), box(nil, "#c9527f", -0.012, y - 0.035, s * 0.065, 0.016, 0.07, 0.016))
    end
    table.insert(p, (box(nil, "#c9527f", -0.012, y, 0, 0.02, 0.018, 0.146)))
    return p
  end,
    bag = function(_)
    local y = -0.03
    local p = { box(nil, "#15161a", -0.012, y - 0.185, 0, 0.055, 0.25, 0.36), box(nil, "#23252b", -0.012, y - 0.15, 0, 0.061, 0.17, 0.345), (box(nil, "#0d0e10", -0.012, y - 0.312, 0, 0.06, 0.012, 0.364)) }
    for _, s in { 1, -1 } do
      R.push(p, box(nil, "#c9ccd0", -0.012, y - 0.235, s * 0.1, 0.066, 0.034, 0.03), box(nil, "#15161a", -0.012, y - 0.035, s * 0.065, 0.016, 0.07, 0.016))
    end
    table.insert(p, (box(nil, "#1c1e23", -0.012, y, 0, 0.02, 0.018, 0.146)))
    return p
  end,
    boom = function(_)
    local y = -0.03
    local x = -0.035
    local p = { box(nil, "#1a1c21", x, y - 0.2, 0, 0.15, 0.24, 0.42), box(nil, "#e0402a", x, y - 0.2, 0, 0.154, 0.022, 0.425), (box(nil, "#30343c", x, y - 0.085, 0, 0.13, 0.02, 0.38)) }
    for _, s in { 1, -1 } do
      table.insert(p, (box(nil, "#2a2d34", x, y - 0.04, s * 0.13, 0.024, 0.09, 0.024)))
      for _, sx in { 1, -1 } do
        for _, _t3 in { { "#d8dce2", 0.083, 0.004 }, { "#101114", 0.074, 0.007 }, { "#ffb02a", 0.032, 0.011 } } do
          local color, r, d = _t3[1], _t3[2], _t3[3]
          local g = THREE.CylinderGeometry.new(r, r, 0.006, 18)
          g:rotateZ(math.pi / 2)
          g:translate(x + sx * add(0.075, d), y - 0.2, s * 0.105)
          table.insert(p, (paint(nil, g, color)))
        end
      end
    end
    table.insert(p, (box(nil, "#2a2d34", x, y, 0, 0.026, 0.022, 0.284)))
    return p
  end,
    pack = function(_)
    local function soft(_, color, x, y, z, w, h, d, r)
      local g = RoundedBoxGeometry.new(w, h, d, 3, r)
      g:translate(x, y, z)
      return paint(nil, g, color)
    end
    local p = { soft(nil, "#17181c", 0, 0, 0, 0.3, 0.42, 0.13, 0.05), soft(nil, "#1f2127", 0, -0.09, 0.062, 0.25, 0.2, 0.05, 0.022), box(nil, "#c22a34", 0, 0.012, 0.085, 0.2, 0.006, 0.004), box(nil, "#e8e8e4", 0.092, 0.002, 0.088, 0.008, 0.03, 0.004), soft(nil, "#0f1013", 0, 0.215, -0.02, 0.09, 0.035, 0.014, 0.006), (box(nil, "#c22a34", 0, 0.187, 0.03, 0.17, 0.005, 0.004)) }
    R.push(p, tube(nil, "#3f8fd0", -0.17, 0, 0.031, 0.031, 12):translate(0.163, 0, 0), tube(nil, "#f2f2ee", 0, 0.032, 0.019, 0.017, 10):translate(0.163, 0, 0), box(nil, "#0f1013", 0.158, -0.14, 0, 0.05, 0.09, 0.075))
    return p
  end,
    satchel = function(_)
    local function soft(_, color, x, y, z, w, h, d, r)
      local g = RoundedBoxGeometry.new(w, h, d, 3, r)
      g:translate(x, y, z)
      return paint(nil, g, color)
    end
    return { soft(nil, "#27406b", 0, 0, 0, 0.29, 0.4, 0.14, 0.05), soft(nil, "#30507f", 0, -0.08, 0.066, 0.23, 0.19, 0.05, 0.022), box(nil, "#1b2c4a", 0, 0.02, 0.09, 0.19, 0.006, 0.004), box(nil, "#d9b04a", 0.086, 0.01, 0.092, 0.008, 0.028, 0.004), soft(nil, "#1b2c4a", 0, 0.205, -0.02, 0.09, 0.035, 0.014, 0.006), (box(nil, "#1b2c4a", 0, 0.176, 0.034, 0.16, 0.005, 0.004)) }
  end,
    sidebag = function(_)
    local function soft(_, color, x, y, z, w, h, d, r)
      local g = RoundedBoxGeometry.new(w, h, d, 3, r)
      g:translate(x, y, z)
      return paint(nil, g, color)
    end
    return R.join_(false, soft(nil, "#2c3a2e", 0, 0, 0.045, 0.34, 0.27, 0.1, 0.035), false, soft(nil, "#3a4c3c", 0, 0.045, 0.088, 0.345, 0.17, 0.028, 0.012), false, box(nil, "#1c241d", 0, -0.045, 0.1, 0.34, 0.008, 0.006), true, R.map(({ -1, 1 }), function(_, s) return box(nil, "#c9a24a", s * 0.1, -0.03, 0.106, 0.026, 0.034, 0.006) end), true, R.map(({ -1, 1 }), function(_, s) return box(nil, "#1c241d", s * 0.155, 0.13, 0.045, 0.03, 0.07, 0.02) end))
  end,
    jerry = function(_) return can(nil, "#c8202a", "#8f141c", 1) end,
    jerry2 = function(_) return can(nil, "#e0a51f", "#a87512", 0.86) end,
    match = function(_)
    local function y(_, c, y0, y1, r)
      local g = THREE.CylinderGeometry.new(r, r, math.abs(y1 - y0), 7)
      g:translate(0, (y0 + y1) / 2, 0.03)
      return paint(nil, g, c)
    end
    return { y(nil, "#e6cf9c", -0.088, 0.01, 0.0036), (y(nil, "#a8281f", -0.1, -0.086, 0.0062)) }
  end,
    matchbox = function(_)
    return { box(nil, "#d8b23a", 0, -0.03, 0.018, 0.026, 0.062, 0.042), box(nil, "#7a3b22", 0.0135, -0.03, 0.018, 0.0015, 0.058, 0.03), (box(nil, "#c8202a", -0.0135, -0.03, 0.018, 0.0015, 0.036, 0.028)) }
  end,
    lunch = function(_)
    local function soft(_, color, x, y_, z, w, h, d, r)
      local g = RoundedBoxGeometry.new(w, h, d, 3, r)
      g:translate(x, y_, z)
      return paint(nil, g, color)
    end
    local y = -0.03
    local p = { soft(nil, "#f3f5f4", -0.012, y - 0.2, 0, 0.13, 0.19, 0.21, 0.035), soft(nil, "#f6d9b8", -0.012, y - 0.225, 0, 0.134, 0.075, 0.19, 0.02), (box(nil, "#d8432f", -0.012, y - 0.225, 0, 0.1365, 0.016, 0.18)) }
    for _, s in { 1, -1 } do
      local g = box(nil, "#f3f5f4", 0, 0, 0, 0.014, 0.13, 0.03)
      g:rotateX(s * 0.32)
      g:translate(-0.012, y - 0.055, s * 0.024)
      table.insert(p, g)
    end
    return p
  end,
    boxmeal = function(_)
    return { box(nil, "#f6f5ef", 0, -0.06, 0.07, 0.25, 0.19, 0.06), box(nil, "#f2e7cf", -0.04, -0.06, 0.104, 0.14, 0.16, 0.024), box(nil, "#b5662c", 0.065, -0.04, 0.108, 0.08, 0.1, 0.03), (box(nil, "#4f9a3f", 0.065, -0.12, 0.106, 0.07, 0.04, 0.024)) }
  end,
    skewer = function(_)
    return R.join_(false, rod(nil, "#d9b27a", -0.09, 0.3, 0.005), true, R.map(({ 0.09, 0.15, 0.21, 0.27 }), function(_, z, i) return rod(nil, if math.fmod(i, 2) ~= 0 then "#a8571f" else "#c0702a", z - 0.027, z + 0.027, 0.027, 0.024, 0, 0, 10) end))
  end,
    fishmeal = function(_)
    return R.join_(false, rod(nil, "#d9b27a", -0.1, 0.42, 0.006), false, box(nil, "#8a5a2c", 0, 0, 0.2, 0.035, 0.1, 0.24), false, box(nil, "#6e4420", 0, 0, 0.345, 0.03, 0.07, 0.07), false, box(nil, "#6e4420", 0, 0, 0.055, 0.016, 0.13, 0.05), true, R.map(({ 0.14, 0.2, 0.26 }), function(_, z) return box(nil, "#3a2413", 0, 0, z, 0.038, 0.085, 0.012) end))
  end,
    bottle = function(_)
    return { rod(nil, "#7fd0ea", -0.06, 0.19, 0.042, 0.042, 0, 0, 12), rod(nil, "#f2f6f8", 0.08, 0.15, 0.044, 0.044, 0, 0, 12), rod(nil, "#7fd0ea", 0.19, 0.24, 0.042, 0.017, 0, 0, 12), (rod(nil, "#2a62b8", 0.24, 0.27, 0.02, 0.02, 0, 0, 10)) }
  end,
    snack = function(_)
    return { box(nil, "#e8402c", 0, -0.015, 0.14, 0.17, 0.055, 0.25), box(nil, "#ffd23a", 0, 0.015, 0.15, 0.13, 0.012, 0.11), box(nil, "#ffd23a", 0, -0.045, 0.15, 0.13, 0.012, 0.11), box(nil, "#c9ccd0", 0, -0.015, 0.27, 0.17, 0.026, 0.018), (box(nil, "#c9ccd0", 0, -0.015, 0.01, 0.17, 0.026, 0.018)) }
  end,
    cone = function(_)
    return { rod(nil, "#d9a45c", -0.07, 0.14, 0.008, 0.05, 0, 0, 12), rod(nil, "#fbf3df", 0.14, 0.18, 0.06, 0.056, 0, 0, 12), (rod(nil, "#fbf3df", 0.18, 0.24, 0.054, 0.022, 0, 0, 12)) }
  end,
    bowl = function(_)
    return { rod(nil, "#f4f1e8", 0.01, 0.12, 0.06, 0.115, 0, -0.06, 16), rod(nil, "#c9782c", 0.114, 0.126, 0.106, 0.106, 0, -0.06, 16), box(nil, "#e9dcb0", 0.03, -0.07, 0.13, 0.1, 0.03, 0.016), box(nil, "#5aa043", -0.04, -0.04, 0.132, 0.04, 0.04, 0.014), rod(nil, "#a5713c", 0.1, 0.28, 0.005, 0.005, 0.06, -0.1), (rod(nil, "#a5713c", 0.1, 0.28, 0.005, 0.005, 0.078, -0.09)) }
  end,
    sticks = function(_) return { rod(nil, "#d9b27a", -0.1, 0.28, 0.0065, 0.005, -0.008), (rod(nil, "#d9b27a", -0.1, 0.27, 0.0065, 0.005, 0.01, 0.006)) } end,
    guitar = function(_)
    local p = {}
    for _, _t4 in { { 0.17, -0.2, 1.08 }, { 0.128, 0.02, 1.04 }, { 0.13, -0.09, 0.98 } } do
      local r, y, sx = _t4[1], _t4[2], _t4[3]
      R.push(p, flat(nil, "#7a4420", r, y, 0.085, 0, sx), flat(nil, "#d9a45c", r * 0.97, y, 0.006, 0.044, sx))
    end
    R.push(p, flat(nil, "#1b120c", 0.046, -0.04, 0.003, 0.0485), box(nil, "#3a2114", 0, -0.23, 0.05, 0.13, 0.022, 0.01), box(nil, "#3a2114", 0, 0.3, 0.035, 0.046, 0.46, 0.024), box(nil, "#1c1410", 0, 0.23, 0.051, 0.044, 0.58, 0.006), box(nil, "#3a2114", 0, 0.585, 0.03, 0.066, 0.13, 0.018))
    for _, x in { -0.013, 0, 0.013 } do
      table.insert(p, (box(nil, "#e8e4da", x, 0.15, 0.0565, 0.0018, 0.78, 0.0018)))
    end
    for _, s in { 1, -1 } do
      for _, y in { 0.55, 0.585, 0.62 } do
        table.insert(p, (box(nil, "#c9ccd0", s * 0.042, y, 0.03, 0.02, 0.012, 0.012)))
      end
    end
    return p
  end,
    drum = function(_)
    local p = { tube(nil, "#c8202a", -0.085, 0.085, 0.17, 0.17, 20), (tube(nil, "#f4f1e8", 0.085, 0.092, 0.163, 0.163, 20)) }
    for _, y in { -0.085, 0.08 } do
      table.insert(p, (tube(nil, "#d8dce2", y - 0.008, y + 0.012, 0.176, 0.176, 20)))
    end
    do
      for k = 0, 7 do
        local a = k / 8 * math.pi * 2
        table.insert(p, (box(nil, "#d8dce2", math.sin(a) * 0.176, 0, math.cos(a) * 0.176, 0.01, 0.15, 0.01)))
      end
    end
    R.push(p, turn(nil, box(nil, "#f4f1e8", 0, 0, 0, 0.024, 0.3, 0.008), 0.5, 0.11, 0.2, -0.16), turn(nil, box(nil, "#f4f1e8", 0, 0, 0, 0.024, 0.3, 0.008), -0.5, -0.11, 0.2, -0.16))
    return p
  end,
    speaker = function(_)
    return R.join_(false, box(nil, "#20242c", 0, 0, 0, 0.2, 0.1, 0.075), false, box(nil, "#c8202a", 0, 0, 0, 0.206, 0.018, 0.08), true, R.flatMap(({ -0.055, 0.055 }), function(_, x)
      local function ring(_, color, r, z)
        local g = THREE.CylinderGeometry.new(r, r, 0.006, 16)
        g:rotateX(math.pi / 2)
        g:translate(x, 0, z)
        return paint(nil, g, color)
      end
      return { ring(nil, "#8f959e", 0.036, 0.04), (ring(nil, "#0f1013", 0.03, 0.043)) }
    end), false, box(nil, "#0f1013", 0, 0.062, 0, 0.14, 0.012, 0.02))
  end
  })
  local EATS = { "boxmeal", "skewer", "fishmeal", "bottle", "snack", "cone", "bowl" }
  E.EATS = EATS
  local function eatable(self, name)
    local function has(_, l) return R.some(l, function(_, w) return R.includes(name, w) end) end
    return if has(nil, { "ปลา" }) and R.includes(name, "ย่าง") then "fishmeal" else if has(nil, { "ไอติม" }) then "cone" else if not has(nil, { "ขนม" }) and has(nil, { "น้ำเปล่า", "น้ำเย็น", "น้ำอัดลม", "นม", "ชา", "โอเลี้ยง", "น้ำหวาน", "กาแฟ", "น้ำแดง", "โกโก้", "ปั่น" }) then "bottle" else if has(nil, { "ก๋วยเตี๋ยว", "เส้น", "เกาเหลา", "มาม่า", "ต้มยำ", "บะหมี่", "เย็นตาโฟ", "ขนมจีน" }) then "bowl" else if has(nil, { "ปิ้ง", "ลูกชิ้น", "ไก่ทอด", "ไส้กรอก" }) and not has(nil, { "ข้าว" }) then "skewer" else if has(nil, { "ขนม", "กล้วย", "บ๊วย", "ไข่ต้ม", "กรอบ" }) then "snack" else "boxmeal"
  end
  E.eatable = eatable
  local nikke = nil
  local function nikkeMark(self)
    if nikke then
      return nikke
    end
    local c = W.document:createElement("canvas")
    c.width = 256
    c.height = 160
    local x = c:getContext("2d")
    x.fillStyle = "#f4f4f0"
    x.textAlign = "center"
    x.textBaseline = "alphabetic"
    x.font = "italic 800 92px " .. S(FONT)
    x:fillText("นิกเก้", 128, 100)
    x:beginPath()
    x:moveTo(34, 122)
    x:quadraticCurveTo(48, 104, 74, 112)
    x:quadraticCurveTo(140, 128, 232, 152)
    x:quadraticCurveTo(120, 146, 72, 134)
    x:quadraticCurveTo(50, 128, 34, 122)
    R.fill(x)
    nikke = THREE.Mesh.new(THREE.PlaneGeometry.new(0.21, 0.131), litMat(nil, { map = texFromCanvas(nil, c, { ["repeat"] = false }), transparent = true, alphaTest = 0.35 }, { roughness = 0.6 }))
    return nikke
  end
  local function along(_, color, y0, y1, r, z, seg)
    if z == nil then
      z = 0.03
    end
    if seg == nil then
      seg = 14
    end
    local g = THREE.CylinderGeometry.new(r, r, math.abs(y1 - y0), seg)
    g:translate(0, (y0 + y1) / 2, z)
    return paint(nil, g, color)
  end
  local function BARREL(_)
    return { along(nil, "#b9bfc7", -0.215, 0.07, 0.0215), along(nil, "#d3d8de", -0.219, -0.2, 0.0232), along(nil, "#0b0b0d", -0.2205, -0.21, 0.017), along(nil, "#0b0b0d", 0.066, 0.0708, 0.0165), box(nil, "#d3d8de", 0, -0.075, 0.0525, 0.009, 0.28, 0.006), (box(nil, "#8d949d", 0, -0.03, 0.006, 0.018, 0.12, 0.018)) }
  end
  local function ROUND(_) return { along(nil, "#b3241f", 0, 0.056, 0.0145), along(nil, "#d2a63c", 0.05, 0.066, 0.0152), (along(nil, "#e3bd58", 0.063, 0.0665, 0.0168)) } end
  local geos = {}
  local function armMesh(self, kind)
    local _t6 = geos[ix(kind)]
    if not T(_t6) then
      local _t5 = mergeGeometries(nil, PARTS[ix(kind)](PARTS))
      geos[ix(kind)] = _t5
      _t6 = _t5
    end
    local m = THREE.Mesh.new(_t6, material(nil))
    m.castShadow = true
    if kind == "breaker" then
      local function part(_, k, f)
        local _t8 = geos[k]
        if not T(_t8) then
          local _t7 = mergeGeometries(nil, f(nil))
          geos[k] = _t7
          _t8 = _t7
        end
        local t_ = THREE.Mesh.new(_t8, material(nil))
        t_.castShadow = true
        return t_
      end
      local t = part(nil, "barrel", BARREL)
      local q = part(nil, "round", ROUND)
      t.position:set(0, -0.075, 0.018)
      t:add(q)
      m:add(t)
      m.userData.fold = function(_, k)
        t.rotation.x = 0.85 * k
        q.position.y = 0.04 * k
        q.visible = k > 0.02
      end
      m.userData:fold(0)
    end
    if kind == "pack" then
      local k = nikkeMark(nil)
      local l = THREE.Mesh.new(k.geometry, k.material)
      l.position:set(0, -0.09, 0.0885)
      m:add(l)
    end
    if kind == "sling" then
      local g = mergeGeometries(nil, { box(nil, "#d8a23a", 0.037, 0.5, 0.108, 0.005, 1, 0.007, {}), (box(nil, "#d8a23a", -0.037, 0.5, 0.108, 0.005, 1, 0.007, {})) })
      local pouch = THREE.Mesh.new(mergeGeometries(nil, { (box(nil, "#3a2417", 0, 0, 0.108, 0.075, 0.01, 0.028)) }), material(nil))
      local bands = THREE.Mesh.new(g, material(nil))
      m:add(bands, pouch)
      m.userData.pull = function(_, d)
        local k = math.max(0.05, d)
        bands.scale:set(1, k, 1)
        pouch.position.y = k
      end
      m.userData:pull(0)
    end
    return m
  end
  E.armMesh = armMesh
end
