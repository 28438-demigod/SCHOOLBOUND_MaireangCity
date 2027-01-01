-- Made from the web game's src/world/loose.js by roblox/tools/build.mjs. Change that file, not this one.
--!nocheck
--!nolint
return function(R, M, W)
local E = M["world/loose"]
local len, ix, T, S, add, iter, nan = R.len, R.ix, R.T, R.S, R.add, R.iter, 0 / 0
local function round(x) return math.floor(x + 0.5) end
local function trunc(x) return x < 0 and math.ceil(x) or math.floor(x) end
local function hypot(a, b) return math.sqrt(a * a + b * b) end
local random = R.random
  local THREE = M["lib/three"]
  local mergeGeometries = M["lib/three"].mergeGeometries
  local G = M["core/game"].G
  local clamp = M["core/util"].clamp
  local Body = M["core/rigid"].Body
  local litMat = M["lib/builder"].litMat
  local UP = THREE.Vector3.new(0, 1, 0)
  local ONE = THREE.Vector3.new(1, 1, 1)
  local NONE = THREE.Vector3.new(0, 0, 0)
  local m4 = THREE.Matrix4.new()
  local q4 = THREE.Quaternion.new()
  local p4 = THREE.Vector3.new()
  local a4 = THREE.Vector3.new()
  local STUMP = 0.32
  local ARM = 8.4
  local SAG = 0.9
  local WIRE = 8
  local LINES = { { ARM, 0.6, SAG }, { ARM, -0.6, SAG }, { 6.5, 0.14, 1.15 }, { 6.2, -0.14, 1.3 } }
  local STAKE = 0.42
  local function painted(self, geo, color)
    local g = if T(geo.index) then geo:toNonIndexed() else geo
    local c = THREE.Color.new(color)
    local n = g.attributes.position.count
    local col = table.create(n * 3, 0)
    do
      for i = 0, math.ceil(n) - 1 do
        R.put(col, { c.r, c.g, c.b }, i * 3)
      end
    end
    g:deleteAttribute("uv")
    g:setAttribute("color", THREE.BufferAttribute.new(col, 3))
    return g
  end
  local function ground(_, x, z, y) return G.physics:groundAt(x, z, y + 0.4, 0.02) end
  local Loose = R.class("Loose")
  Loose.constructor = function(self)
    self.cones = {}
    self.posts = {}
    self.poles = {}
    self.stakes = {}
    self.light = {}
    self.day = 0
    self.moving = R.Set.new()
  end
  Loose.cone = function(self, x, y, z, rot, col)
    R.dyn(self.light, "push", self.cones[R.dyn(self.cones, "push", R.nul({ x = x, y = y, z = z, rot = rot, col = col, up = 0.2, body = nil }, "body")) - 1 + 1])
  end
  Loose.stake = function(self, x, y, z, rot)
    local o = R.nul({ x = x, y = y, z = z, rot = rot, up = STAKE, stake = true, body = nil }, "body")
    o.col = G.physics:add({ x = x, z = z, hx = 0.08, hz = 0.08, rot = rot, minY = y - 0.2, maxY = y + 0.9, tag = "furn", walkable = false, solid = true })
    R.dyn(self.stakes, "push", o)
    R.dyn(self.light, "push", o)
  end
  Loose.post = function(self, x, y, z, rot, h, col, lamp)
    local p = R.nul({ x = x, y = y, z = z, rot = rot, h = h, col = col, lamp = lamp, body = nil }, "body")
    col.post = p
    R.dyn(self.posts, "push", p)
  end
  Loose.pole = function(self, x, y, z, rot, col, light)
    if light == nil then
      light = 0
    end
    local p = { x = x, y = y, z = z, rot = rot, col = col, light = light, lean = { 0, 0 }, to = { 0, 0 }, v = { 0, 0 } }
    col.pole = p
    R.dyn(self.poles, "push", p)
  end
  Loose.build = function(self, scene, MT)
    local function inst(_, geo, mat, n)
      local m = THREE.InstancedMesh.new(geo, mat, math.max(1, n))
      m.count = n
      m.receiveShadow = true
      m.castShadow = true
      m.frustumCulled = false
      scene:add(m)
      return m
    end
    local function box(_, sx, sy, sz, x, y, z)
      local g = THREE.BoxGeometry.new(sx, sy, sz)
      g:translate(x, y, z)
      return g
    end
    local function tube(_, r1, r0, h_, y, n)
      local g = THREE.CylinderGeometry.new(r1, r0, h_, n)
      g:translate(0, y, 0)
      return g
    end
    local or_ = "#f26a1b"
    local C_ = { painted(nil, box(nil, 0.36, 0.035, 0.36, 0, 0.0175, 0), or_), painted(nil, tube(nil, 0.093, 0.13, 0.24, 0.155, 14), or_), painted(nil, tube(nil, 0.065, 0.093, 0.1, 0.325, 14), "#f3f3ee"), (painted(nil, tube(nil, 0.028, 0.065, 0.18, 0.465, 14), or_)) }
    local cg = mergeGeometries(nil, C_)
    cg:translate(0, -0.2, 0)
    self.coneMesh = inst(nil, cg, litMat(nil, { vertexColors = true }, { roughness = 0.6 }), len(self.cones))
    do
      local k = { painted(nil, box(nil, 0.15, 0.62, 0.15, 0, 0.23, 0), "#efefe9"), painted(nil, box(nil, 0.153, 0.17, 0.153, 0, 0.62, 0), "#1b1c1e"), painted(nil, box(nil, 0.15, 0.16, 0.15, 0, 0.785, 0), "#efefe9"), (painted(nil, tube(nil, 0.02, 0.1, 0.05, 0.885, 4):rotateY(math.pi / 4), "#efefe9")) }
      local g = mergeGeometries(nil, k)
      g:translate(0, -STAKE, 0)
      self.stakeMesh = inst(nil, g, litMat(nil, { vertexColors = true }, { roughness = 0.75 }), len(self.stakes))
    end
    local h = if len(self.posts) ~= 0 then self.posts[1].h else 6
    local post = mergeGeometries(nil, { tube(nil, 0.06, 0.09, h, 0, 6), box(nil, 0.8, 0.06, 0.06, 0.35, h / 2 - 0.05, 0), (box(nil, 0.38, 0.09, 0.18, 0.75, h / 2 - 0.15, 0)) })
    self.postMesh = inst(nil, post, MT.metal, len(self.posts))
    self.glass = inst(nil, box(nil, 0.4, 0.1, 0.2, 0.75, h / 2 - 0.15, 0), MT.lampOn, len(self.posts))
    local st = mergeGeometries(nil, { tube(nil, 0.085, 0.092, STUMP, STUMP / 2, 6), ((function(_)
      local g = THREE.ConeGeometry.new(0.07, 0.12, 5, 1, true)
      g:rotateZ(0.5)
      g:translate(0.03, STUMP + 0.03, 0)
      return g
    end)(nil)) })
    self.stumps = inst(nil, st, MT.metal, len(self.posts))
    self.poleMesh = inst(nil, mergeGeometries(nil, { tube(nil, 0.1, 0.16, 9, 4.5, 6), (box(nil, 0.12, 0.12, 1.6, 0, ARM, 0)) }), MT.concrete, len(self.poles))
    do
      local pipe = THREE.CylinderGeometry.new(0.03, 0.035, 2.35, 6)
      pipe:rotateX(math.pi / 2 - 0.22)
      pipe:translate(0, 6.95, 1.2)
      self.poleArm = inst(nil, mergeGeometries(nil, { pipe, (box(nil, 0.24, 0.1, 0.62, 0, 7.2, 2.6)) }), MT.metal, len(self.poles))
      self.poleGlass = inst(nil, box(nil, 0.19, 0.05, 0.5, 0, 7.135, 2.62), MT.lampOn, len(self.poles))
    end
    self.wire = THREE.LineSegments.new(THREE.BufferGeometry.new(), THREE.LineBasicMaterial.new({ color = 2236962 }))
    self.spans = {}
    do
      for i = 1, len(self.poles) - 1 do
        local a = self.poles[i]
        local b = self.poles[i + 1]
        if hypot(a.x - b.x, a.z - b.z) <= 60 then
          R.dyn(self.spans, "push", { a, b })
        end
      end
    end
    self.wire.geometry:setAttribute("position", THREE.BufferAttribute.new(table.create(len(self.spans) * #LINES * WIRE * 6, 0), 3))
    self.wire.frustumCulled = false
    scene:add(self.wire)
    for _, c in iter(self.light) do
      self:show(c)
    end
    for _, p in iter(self.posts) do
      self:show(p)
    end
    for _, p in self.poles do
      self:show(p)
    end
    self:hang(self.spans)
    G:on("timeSkip", function(_)
      if G.clock.day ~= self.day then
        self:restore()
      end
    end)
  end
  Loose.put = function(self, mesh, i, p, q, s)
    if s == nil then
      s = ONE
    end
    mesh:setMatrixAt(i, m4:compose(p, q, s))
    mesh.instanceMatrix.needsUpdate = true
  end
  Loose.show = function(self, o)
    local i = R.indexOf((if o.stake then self.stakes else self.cones), o)
    if (i or nan) >= 0 then
      local M_ = if o.stake then self.stakeMesh else self.coneMesh
      if T(o.body) then
        self:put(M_, i, o.body.p, o.body.q)
      else
        self:put(M_, i, p4:set(o.x, add(o.y, o.up), o.z), q4:setFromAxisAngle(UP, o.rot))
      end
      return
    end
    i = R.indexOf(self.posts, o)
    if (i or nan) >= 0 then
      local p = if T(o.body) then o.body.p else p4:set(o.x, o.y + o.h / 2, o.z)
      local q = if T(o.body) then o.body.q else q4:setFromAxisAngle(UP, o.rot)
      self:put(self.postMesh, i, p, q)
      self:put(self.glass, i, p, q, if T(o.body) then NONE else ONE)
      self:put(self.stumps, i, p4:set(o.x, o.y, o.z), q4:setFromAxisAngle(UP, o.rot), if T(o.body) then ONE else NONE)
      local S_ = G.sky and G.sky.lampSprites[ix(o.lamp)]
      if T(S_) then
        S_.visible = not T(o.body)
      end
      return
    end
    i = R.indexOf(self.poles, o)
    if (i or nan) >= 0 then
      self:put(self.poleMesh, i, p4:set(o.x, o.y, o.z), self:leaning(o, q4))
      local s = if T(o.light) then a4:set(1, 1, o.light):clone() else NONE
      self:put(self.poleArm, i, p4, self:leaning(o, q4), s)
      self:put(self.poleGlass, i, p4, q4, s)
    end
  end
  Loose.leaning = function(self, o, q)
    local _t1 = R.arr(o.lean)
    local a, b = _t1[1], _t1[2]
    local l = hypot(a, b)
    q:setFromAxisAngle(UP, o.rot)
    return if l > 0.00001 then q:premultiply(THREE.Quaternion.new():setFromAxisAngle(a4:set(b / l, 0, -a / l), l)) else q
  end
  Loose.hang = function(self, spans)
    local at = self.wire.geometry.attributes.position
    local function end_(_, o, y, z) return a4:set(0, y, z):applyQuaternion(self:leaning(o, q4)):add(p4:set(o.x, o.y, o.z)):toArray() end
    for _, S_ in spans do
      local k = R.indexOf(self.spans, S_) * #LINES * WIRE * 2
      for _, _t2 in LINES do
        local y, z, sag = _t2[1], _t2[2], _t2[3]
        local a = end_(nil, S_[1], y, z)
        local b = end_(nil, S_[2], y, z)
        local function pt(_, t)
          local _t4 = at
          local _t3 = k
          k = _t3 + 1
          return _t4:setXYZ(_t3, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t - math.sin(t * math.pi) * sag, a[3] + (b[3] - a[3]) * t)
        end
        do
          for i = 0, WIRE - 1 do
            pt(nil, i / WIRE)
            pt(nil, (i + 1) / WIRE)
          end
        end
      end
    end
    at.needsUpdate = true
  end
  Loose.touch = function(self, v, vx, vz)
    local S_ = v.spec
    local sp = hypot(vx, vz)
    local c = math.cos(v.heading)
    local s = math.sin(v.heading)
    local y = v.pos.y
    if sp < 0.8 then
      return false
    end
    local function into(_, x, z, r)
      local dx = x - v.pos.x
      local dz = z - v.pos.z
      local a = dx * c - dz * s
      local b = dx * s + dz * c
      return math.abs(a) < S_.half + r and math.abs(b) < S_.nose + r + sp * 0.02 and dx * vx + dz * vz > 0
    end
    for _, o in iter(self.light) do
      local x = if T(o.body) then o.body.p.x else o.x
      local z = if T(o.body) then o.body.p.z else o.z
      local h = if T(o.body) then o.body.p.y - R.num(o.up) else o.y
      if math.abs(x - v.pos.x) > 4.5 or math.abs(z - v.pos.z) > 4.5 or math.abs(h - y) > 1 or (T(o.body) and G.time - o.hitAt < 0.25) or not into(nil, x, z, 0.16) then
        continue
      end
      self:fling(o, vx, vz, (if T(S_.car) then 1 else 0.8) * (if o.stake then 0.6 else 1))
      v.speed *= if o.stake then if T(S_.car) then 0.93 else 0.75 else if T(S_.car) then 1 else 0.93
    end
    local broke = false
    for _, o in iter(self.posts) do
      if T(o.body) or math.abs(o.x - v.pos.x) > 4.5 or math.abs(o.z - v.pos.z) > 4.5 or math.abs(o.y - y) > 1.2 or sp < (if T(S_.car) then 4.5 else 7) or not into(nil, o.x, o.z, 0.08) then
        continue
      end
      self:snap(o, vx, vz)
      local keep = if T(S_.car) then clamp(nil, 0.6 + (S_.mass - 1200) / 9000, 0.6, 0.88) else 0.35
      v.speed *= keep
      if v.knock then
        v.knock.x *= keep
        v.knock.z *= keep
      end
      if v.tum then
        v.tum.v.x *= keep
        v.tum.v.z *= keep
      end
      if v.driver == G.player then
        G.player.shake = math.min(1, G.player.shake + 0.35 + sp * 0.03)
        if T(S_.car) and sp > 14 then
          G.player:damage((sp - 13) * 0.8, "รถชน")
        end
      end
      broke = true
    end
    return broke
  end
  Loose.fling = function(self, o, vx, vz, k)
    if k == nil then
      k = 1
    end
    local sp = hypot(vx, vz)
    local function r(_) return random() - 0.5 end
    if not T(o.body) then
      o.body = if o.stake then Body.new(R.flatMap(({ -1, 1 }), function(_, a) return R.flatMap(({ -1, 1 }), function(_, b_) return { { a * 0.075, -STAKE, b_ * 0.075 }, { a * 0.075, 0.45, b_ * 0.075 } } end) end), { 0.1, 0.44, 0.1 }, { bounce = 0.18, grip = 0.7 }) else Body.new({ { 0.18, -0.2, 0.18 }, { -0.18, -0.2, 0.18 }, { 0.18, -0.2, -0.18 }, { -0.18, -0.2, -0.18 }, { 0.09, 0.1, 0 }, { -0.09, 0.1, 0 }, { 0, 0.1, 0.09 }, { 0, 0.1, -0.09 }, { 0, 0.35, 0 } }, { 0.17, 0.26, 0.17 }, { bounce = 0.42, grip = 0.5 })
      o.body.p:set(o.x, add(o.y, o.up), o.z)
      o.body.q:setFromAxisAngle(UP, o.rot)
      o.col.solid = false
    end
    local b = o.body
    local f = k * (0.95 + random() * 0.35)
    local up = math.min(6, 1.9 + sp * 0.28) * (0.8 + random() * 0.4)
    b.v:set(vx * f + r(nil) * sp * 0.35, up, vz * f + r(nil) * sp * 0.35)
    b.w:set(vz * 0.9 + r(nil) * 6, r(nil) * 8, -vx * 0.9 + r(nil) * 6)
    if b.w:length() > 13 then
      b.w:setLength(13)
    end
    b.still = 0
    o.hitAt = G.time
    self.moving:add(o)
    G.audio:play(if o.stake then "chip" else "kick", clamp(nil, sp / 14, 0.15, 0.55), { rate = if o.stake then 0.9 else 1.25, at = b.p, near = 5, far = 45 })
  end
  Loose.snap = function(self, o, vx, vz)
    local h = o.h
    local sp = hypot(vx, vz)
    local at = { x = o.x, y = o.y, z = o.z }
    local _t5 = Body.new({ { 0.07, -h / 2, 0 }, { -0.07, -h / 2, 0 }, { 0, -h / 2, 0.07 }, { 0.75, h / 2 - 0.15, 0.1 }, { 0.75, h / 2 - 0.15, -0.1 }, { 0, h / 2, 0.06 }, { 0, h / 2, -0.06 }, { 0.06, 0, 0 }, { -0.06, 0, 0 } }, { 0.4, h / 2, 0.4 }, { bounce = 0.2, grip = 0.65 })
    o.body = _t5
    local b = _t5
    b.p:set(o.x, o.y + h / 2 + 0.05, o.z)
    b.q:setFromAxisAngle(UP, o.rot)
    local r = h / 2 - 0.55
    local j = 1.05 / (1 + r * r * 12 / (h * h))
    R.dyn(b, "push", vx * j, 0.7, vz * j, o.x, o.y + 0.55, o.z)
    b.w.y += (random() - 0.5) * 1.5
    o.col.solid = false
    o.loud = 0
    self.moving:add(o)
    self:show(o)
    G.audio:crash(clamp(nil, sp / 18, 0.3, 0.9), true, at)
    G.audio:play("ping", 0.5, { rate = 0.55, at = at, near = 6, far = 70 })
    for _, n in iter(G.npcs.list) do
      if n.present and hypot(n.pos.x - o.x, n.pos.z - o.z) < 12 and random() < 0.5 then
        n:sayRandom("scared")
      end
    end
  end
  Loose.struck = function(self, col, hard, nx, nz, mass)
    local o = if T(col) then col.pole else col
    if not T(o) or (hard or nan) < 2.5 then
      return false
    end
    local k = clamp(nil, R.num(hard) * 0.007 * math.sqrt(mass / 1700), 0.012, 0.11)
    local l0 = hypot(R.index(o.to, 0), R.index(o.to, 1))
    local room = math.max(0, 0.36 - l0)
    o.to[1] -= nx * math.min(k, room)
    o.to[2] -= nz * math.min(k, room)
    o.v[1] -= nx * k * 6
    o.v[2] -= nz * k * 6
    self.moving:add(o)
    G.audio:play("chip", 0.5, { rate = 0.6, at = { x = o.x, y = o.y + 1, z = o.z }, near = 6, far = 60 })
    return true
  end
  Loose.update = function(self, dt)
    local p = G.player
    local _t7 = G.clock.day ~= self.day
    if _t7 then
      local _t6 = (if (self.tidy or 0) ~= 0 then self.tidy else 0) - (dt or nan)
      self.tidy = _t6
      _t7 = _t6 <= 0
    end
    if _t7 then
      self.tidy = 1
      if T(self:away(p)) then
        self:restore()
      end
    end
    if p and not T(p.vehicle) and not T(p.seat) then
      for _, o in iter(self.light) do
        local b = o.body
        if T(b) and math.abs(b.p.x - p.pos.x) < 0.4 and math.abs(b.p.z - p.pos.z) < 0.4 and math.abs(b.p.y - p.pos.y) < 0.6 and hypot(p.vel.x, p.vel.z) > 1.2 and G.time - o.hitAt > 0.4 then
          b.v:set(p.vel.x * 0.9, 1.4, p.vel.z * 0.9)
          b.w:set(p.vel.z * 1.6, 0, -p.vel.x * 1.6)
          b.still = 0
          o.hitAt = G.time
          self.moving:add(o)
          G.audio:play("kick", 0.16, { rate = 1.4, at = b.p })
        end
      end
    end
    for _, o in iter(self.moving) do
      if (o.lean or 0) ~= 0 then
        self:sway(o, dt)
        continue
      end
      local b = o.body
      b:step(math.min(dt, 0.05), ground)
      local P = G.physics
      local r = if (o.h or 0) ~= 0 then 0 else 0.14
      if (r and r ~= 0) then
        local c = { x = b.p.x, z = b.p.z }
        if (P:resolveCircle(c, r, b.p.y - 0.1, b.p.y + 0.15, 1) or 0) ~= 0 then
          local n = P.lastNormal
          local vn = b.v.x * n.x + b.v.z * n.z
          b.p.x = c.x
          b.p.z = c.z
          if vn < 0 then
            b.v.x -= 1.4 * vn * n.x
            b.v.z -= 1.4 * vn * n.z
          end
        end
      end
      if (b.jolt or nan) > 1.6 then
        if (o.h or 0) ~= 0 then
          if (G.time or nan) > (o.loud or nan) then
            o.loud = G.time + 0.3
            G.audio:play("ping", clamp(nil, b.jolt / 14, 0.12, 0.5), { rate = 0.45, at = b.p, near = 6, far = 70 })
            G.audio:thud(b.p, clamp(nil, b.jolt / 6, 0.3, 1))
          end
        elseif (b.jolt or nan) > 2.4 then
          G.audio:play("kick", clamp(nil, b.jolt / 22, 0.05, 0.2), { rate = 1.5, at = b.p, near = 4, far = 30 })
        end
      end
      if (b.still or nan) > 0.4 then
        self.moving:delete(o)
      end
      self:show(o)
    end
  end
  Loose.sway = function(self, o, dt)
    local far = 0
    do
      for s = 0, 1 do
        for _, i in { 0, 1 } do
          local h = (dt or nan) / 2
          local _t8 = i
          o.v[_t8 + 1] = add(o.v[_t8 + 1], ((R.num(R.index(o.to, i)) - o.lean[i + 1]) * 70 - R.num(R.index(o.v, i)) * 2.6) * h)
          local _t9 = i
          o.lean[_t9 + 1] += R.num(R.index(o.v, i)) * h
          far = math.max(far, math.abs(R.index(o.v, i)), math.abs(R.num(R.index(o.to, i)) - o.lean[i + 1]))
        end
      end
    end
    if far < 0.0015 then
      o.lean = R.arr(o.to, true)
      o.v = { 0, 0 }
      self.moving:delete(o)
    end
    self:show(o)
    self:hang(R.filter(self.spans, function(_, S_) return R.includes(S_, o) end))
  end
  Loose.away = function(self, p)
    local at = if T(p.vehicle) then p.vehicle.pos else p.pos
    local function near(_, o) return hypot(o.x - at.x, o.z - at.z) < 70 or (if T(o.body) then hypot(o.body.p.x - at.x, o.body.p.z - at.z) < 70 else o.body) end
    return not R.some(R.join_(true, R.filter(self.light, function(_, o) return o.body end), true, R.filter(self.posts, function(_, o) return o.body end), true, R.filter(self.poles, function(_, o)
      local _t10 = R.index(o.to, 0)
      return if T(_t10) then _t10 else R.index(o.to, 1)
    end)), near)
  end
  Loose.restore = function(self)
    self.day = G.clock.day
    self.moving:clear()
    for _, o in R.join_(true, self.light, true, self.posts) do
      if T(o.body) then
        o.body = nil
        o.col.solid = true
        self:show(o)
      end
    end
    for _, o in self.poles do
      if T(R.index(o.to, 0)) or T(R.index(o.to, 1)) or T(o.lean[1]) or T(o.lean[2]) then
        o.lean = { 0, 0 }
        o.to = { 0, 0 }
        o.v = { 0, 0 }
        self:show(o)
      end
    end
    self:hang(self.spans)
  end
  E.Loose = Loose
end
