-- Made from the web game's src/entities/dogs.js by roblox/tools/build.mjs. Change that file, not this one.
--!nocheck
--!nolint
return function(R, M, W)
local E = M["entities/dogs"]
local len, ix, T, S, add, iter, nan = R.len, R.ix, R.T, R.S, R.add, R.iter, 0 / 0
local function round(x) return math.floor(x + 0.5) end
local function trunc(x) return x < 0 and math.ceil(x) or math.floor(x) end
local function hypot(a, b) return math.sqrt(a * a + b * b) end
local random = R.random
  local THREE = M["lib/three"]
  local litMat = M["lib/builder"].litMat
  local mergeGeometries = M["lib/three"].mergeGeometries
  local G = M["core/game"].G
  local damp = M["core/util"].damp
  local dampAngle = M["core/util"].dampAngle
  local rng = M["core/util"].rng
  local mat = nil
  local function dogMat(_)
    local _t2 = mat
    if not T(_t2) then
      local _t1 = litMat(nil, { vertexColors = true }, { roughness = 0.85 })
      mat = _t1
      _t2 = _t1
    end
    return _t2
  end
  local function box(self, list, color, sx, sy, sz, x, y, z, rx, ball)
    if rx == nil then
      rx = 0
    end
    if ball == nil then
      ball = false
    end
    local g = if ball then THREE.SphereGeometry.new(0.5, 8, 6) else THREE.BoxGeometry.new(1, 1, 1)
    g = g:toNonIndexed()
    g:deleteAttribute("uv")
    g:scale(sx, sy, sz)
    if (rx and rx ~= 0) then
      g:rotateX(rx)
    end
    g:translate(x, y, z)
    local c = THREE.Color.new(color)
    local n = g.attributes.position.count
    local col = table.create(n * 3, 0)
    do
      for i = 0, math.ceil(n) - 1 do
        local k = 0.88 + 0.12 * (g.attributes.normal:getY(i) * 0.5 + 0.5)
        col[i * 3 + 1] = c.r * k
        col[i * 3 + 2] = c.g * k
        col[i * 3 + 3] = R.num(c.b) * k
      end
    end
    g:setAttribute("color", THREE.BufferAttribute.new(col, 3))
    table.insert(list, g)
  end
  local function merged(_, P)
    local g = mergeGeometries(nil, P)
    for _, p in P do
      p:dispose()
    end
    return THREE.Mesh.new(g, dogMat(nil))
  end
  local function buildDog(self, coat, light)
    local g = THREE.Group.new()
    local P = {}
    box(nil, P, coat, 0.21, 0.23, 0.5, 0, 0.42, 0, 0, true)
    box(nil, P, coat, 0.19, 0.2, 0.4, 0, 0.42, 0)
    box(nil, P, light, 0.15, 0.12, 0.3, 0, 0.34, 0.05)
    box(nil, P, coat, 0.12, 0.2, 0.13, 0, 0.53, 0.22, 0.5)
    local body = merged(nil, P)
    g:add(body)
    local H = {}
    box(nil, H, coat, 0.17, 0.16, 0.18, 0, 0, 0, 0, true)
    box(nil, H, light, 0.08, 0.075, 0.14, 0, -0.03, 0.11)
    box(nil, H, "#16110d", 0.035, 0.03, 0.02, 0, -0.005, 0.185)
    for _, s in { 1, -1 } do
      box(nil, H, coat, 0.045, 0.09, 0.03, s * 0.055, 0.09, -0.02)
      box(nil, H, "#16110d", 0.02, 0.02, 0.012, s * 0.04, 0.02, 0.078)
    end
    local head = merged(nil, H)
    head.position:set(0, 0.63, 0.3)
    g:add(head)
    local T_ = {}
    box(nil, T_, coat, 0.04, 0.24, 0.04, 0, 0.11, 0)
    local tail = merged(nil, T_)
    tail.position:set(0, 0.48, -0.23)
    tail.rotation.x = -0.6
    g:add(tail)
    local legs = {}
    for _, _t3 in { { 0.07, 0.16 }, { -0.07, 0.16 }, { 0.07, -0.16 }, { -0.07, -0.16 } } do
      local x, z = _t3[1], _t3[2]
      local L = {}
      box(nil, L, coat, 0.05, 0.26, 0.055, 0, -0.13, 0)
      box(nil, L, light, 0.055, 0.08, 0.07, 0, -0.28, 0.01)
      local m = merged(nil, L)
      m.position:set(x, 0.32, z)
      g:add(m)
      table.insert(legs, m)
    end
    return { group = g, head = head, tail = tail, legs = legs }
  end
  local DOGS = { { name = "เจ้าน้ำตาล", coat = "#8a5a32", light = "#d9b98c" }, { name = "เจ้าดำ", coat = "#26211d", light = "#7a6552" }, { name = "เจ้าขาว", coat = "#ddd2bd", light = "#f6f1e6" } }
  local Dogs = R.class("Dogs")
  Dogs.constructor = function(self, scene)
    self.scene = scene
    self.list = {}
    self.R = rng(nil, 41)
  end
  Dogs.spawnAll = function(self, _p4)
    local x = _p4.x
    local y = _p4.y
    local z = _p4.z
    self.home = { x, z }
    local P = {}
    do
      for i = 0, 2 do
        box(nil, P, "#b8c0c8", 0.24, 0.07, 0.24, (i - 1) * 0.55, 0.035, 0.75 + (if i == 1 then 0.2 else 0), 0, false)
        box(nil, P, "#8a5a2e", 0.19, 0.03, 0.19, (i - 1) * 0.55, 0.07, 0.75 + (if i == 1 then 0.2 else 0))
      end
    end
    local bowls = merged(nil, P)
    bowls.position:set(x, y, z)
    self.scene:add(bowls)
    R.forEach(DOGS, function(_, d, i)
      local m = buildDog(nil, d.coat, d.light)
      self.scene:add(m.group)
      local bx = x + (i - 1) * 0.55
      local bz = z + 1.35 + (if i == 1 then 0.2 else 0)
      R.dyn(self.list, "push", R.merge(d, m, R.nul({ i = i, bowl = { bx, bz }, pos = THREE.Vector3.new(bx, G.physics:groundAt(bx, bz, y + 0.5), bz), h = math.pi, state = "eat", t = 4 + i * 5, sp = 0, ph = i, happy = 0 }, "i|ph")))
    end)
    G.interact:provider(function(_, px, py, pz)
      local best = nil
      local bd = 1.5
      for _, d in iter(self.list) do
        local q = hypot(d.pos.x - px, d.pos.z - pz)
        if q < bd and math.abs(d.pos.y - py) < 1 then
          bd = q
          best = d
        end
      end
      return if T(best) then { { x = best.pos.x, y = best.pos.y, z = best.pos.z, r = 1.5, label = "ลูบหัว " .. S(best.name), run = function(_) return self:pet(best) end } } else nil
    end)
  end
  Dogs.pet = function(self, d)
    d.happy = 4
    d.state = "sit"
    d.t = 4
    d.sp = 0
    G.audio:bark(d.pos)
    G.hud:subtitle(d.name, self.R:pick({ "โฮ่ง! (หางกระดิกใหญ่เลย)", "หงิง ๆ (ชอบให้ลูบหัว)", "โฮ่ง ๆ!" }), 2.5)
  end
  Dogs.update = function(self, dt)
    local p = G.player.pos
    for _, d in iter(self.list) do
      local far = hypot(d.pos.x - p.x, d.pos.z - p.z)
      d.group.visible = far < 90
      if far > 90 then
        continue
      end
      d.t -= dt
      d.happy = math.max(0, d.happy - (dt or nan))
      if (d.t or nan) <= 0 then
        if d.state == "walk" or d.state == "sit" then
          d.state = if (self:R() or nan) < 0.6 then "back" else "walk"
        else
          d.state = "walk"
        end
        if d.state == "walk" then
          local a = self:R() * math.pi * 2
          local r = self.R:range(1.6, 3.4)
          d.to = { R.index(self.home, 0) + math.cos(a) * r, R.index(self.home, 1) + math.sin(a) * r }
        else
          d.to = d.bowl
        end
        d.t = 9
      end
      local sp = 0
      if d.state == "walk" or d.state == "back" then
        local dx = R.num(R.index(d.to, 0)) - d.pos.x
        local dz = R.num(R.index(d.to, 1)) - d.pos.z
        local q = hypot(dx, dz)
        if q < 0.12 then
          local back = d.state == "back"
          d.state = if back then "eat" else "sit"
          d.t = if back then self.R:range(8, 16) else self.R:range(3, 7)
          if back then
            d.want = math.pi
          end
        else
          sp = 1.3
          d.want = math.atan2(dx, dz)
          d.pos.x += dx / q * math.min(q, sp * (dt or nan))
          d.pos.z += dz / q * math.min(q, sp * (dt or nan))
          G.physics:resolveCircle(d.pos, 0.2, d.pos.y + 0.3, d.pos.y + 0.7)
        end
      end
      if d.want ~= nil then
        d.h = dampAngle(nil, d.h, d.want, 7, dt)
      end
      d.pos.y = damp(nil, d.pos.y, G.physics:groundAt(d.pos.x, d.pos.z, d.pos.y + 0.4), 15, dt)
      d.sp = damp(nil, d.sp, sp, 8, dt)
      d.ph += (dt or nan) * (2 + d.sp * 7)
      local eat = if d.state == "eat" then 1 else 0
      local sit = if d.state == "sit" then 1 else 0
      local sw = math.sin(d.ph) * 0.5 * math.min(1, d.sp)
      R.forEach(d.legs, function(_, l, k) l.rotation.x = (if k == 0 or k == 3 then sw else -sw) - (if (k or nan) > 1 then sit * 1.1 else 0) end)
      d.head.position.y = damp(nil, d.head.position.y, if (eat and eat ~= 0) then 0.27 + math.sin(d.ph * 3) * 0.015 else 0.63, 6, dt)
      d.head.position.z = damp(nil, d.head.position.z, if (eat and eat ~= 0) then 0.4 else 0.3, 6, dt)
      d.head.rotation.x = damp(nil, d.head.rotation.x, if (eat and eat ~= 0) then 0.7 else 0, 6, dt)
      d.tail.rotation.z = math.sin(add(G.time * (if (d.happy or 0) ~= 0 then 22 else 9), d.i)) * (if (d.happy or 0) ~= 0 then 0.8 else 0.35)
      d.group.position:copy(d.pos)
      d.group.rotation:set(-sit * 0.32, d.h, 0, "YXZ")
      d.group.position.y -= sit * 0.04
    end
  end
  E.Dogs = Dogs
end
