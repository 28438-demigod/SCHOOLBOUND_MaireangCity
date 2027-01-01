-- Made from the web game's src/game/force.js by roblox/tools/build.mjs. Change that file, not this one.
--!nocheck
--!nolint
return function(R, M, W)
local E = M["game/force"]
local len, ix, T, S, add, iter, nan = R.len, R.ix, R.T, R.S, R.add, R.iter, 0 / 0
local function round(x) return math.floor(x + 0.5) end
local function trunc(x) return x < 0 and math.ceil(x) or math.floor(x) end
local function hypot(a, b) return math.sqrt(a * a + b * b) end
local random = R.random
  local THREE = M["lib/three"]
  local mergeGeometries = M["lib/three"].mergeGeometries
  local G = M["core/game"].G
  local clamp = M["core/util"].clamp
  local damp = M["core/util"].damp
  local dampAngle = M["core/util"].dampAngle
  local angleDiff = M["core/util"].angleDiff
  local roadNearest = M["world/campus"].roadNearest
  local Vehicle = M["entities/vehicle"].Vehicle
  local bx = M["entities/models"].bx
  local cyl = M["entities/models"].cyl
  local colored = M["entities/models"].colored
  local vmatF = M["entities/models"].vmatF
  local letter = M["entities/models"].letter
  local lightBar = M["entities/models"].lightBar
  local glowTex = M["entities/models"].glowTex
  local calm = M["entities/chassis"].calm
  local CARS = M["game/roads"].CARS
  local M_ = M["game/roads"].M
  local cell = M["game/roads"].cell
  local centre = M["game/roads"].centre
  local lay = M["game/roads"].lay
  local function pick(_, a) return a[math.floor(random() * len(a)) + 1] end
  local DOORS = { { 1.55, 0.4 }, { -1.55, 0.4 }, { 1.5, -0.8 }, { -1.5, -0.8 }, { 0.55, -3.3 }, { -0.55, -3.3 }, { 1.7, -2 }, { -1.7, -2 } }
  local Heli = R.class("Heli")
  Heli.constructor = function(self, scene)
    local _t1 = THREE.Group.new()
    self.group = _t1
    local g = _t1
    local P = {}
    local c = "#5a6645"
    local dk = "#343a28"
    local gl = "#16211f"
    local function ball(_, color, sx, sy, sz, x, y, z, seg)
      if seg == nil then
        seg = 18
      end
      local q = THREE.SphereGeometry.new(1, seg, 12)
      q:scale(sx, sy, sz)
      q:translate(x, y, z)
      table.insert(P, (colored(nil, q, color)))
    end
    ball(nil, c, 1.16, 1.12, 2.3, 0, 0, 0.9)
    ball(nil, gl, 1.02, 0.78, 1.5, 0, 0.3, 1.86)
    bx(nil, P, c, 0.09, 1.3, 1.5, 0, 0.45, 2.5, -0.5)
    bx(nil, P, c, 2.1, 1.5, 2.5, 0, 0.06, -0.4)
    bx(nil, P, dk, 2.14, 1.14, 1.5, 0, 0, -0.25)
    bx(nil, P, c, 1.4, 0.75, 2.6, 0, 1.05, -0.5)
    cyl(nil, P, dk, 0.26, 0.7, 0.42, 1.2, -1.9, "z", 10)
    cyl(nil, P, dk, 0.26, 0.7, -0.42, 1.2, -1.9, "z", 10)
    cyl(nil, P, dk, 0.13, 0.7, 0, 1.65, -0.1, "y", 8)
    do
      local q = THREE.CylinderGeometry.new(0.17, 0.62, 5.6, 12)
      q:rotateX(-math.pi / 2)
      q:translate(0, 0.42, -4.3)
      table.insert(P, (colored(nil, q, c)))
    end
    bx(nil, P, c, 0.13, 1.7, 0.85, 0, 1.2, -7.1, 0.42)
    bx(nil, P, c, 2.7, 0.08, 0.62, 0, 0.5, -5.9)
    bx(nil, P, "#e8c23a", 0.14, 0.12, 0.7, 0, 1.94, -7.4, 0.42)
    for _, s in { 1, -1 } do
      cyl(nil, P, dk, 0.06, 3.7, s * 1.12, -1.55, 0.3, "z", 8)
      bx(nil, P, dk, 0.07, 0.62, 0.07, s * 1, -1.22, 1.2)
      bx(nil, P, dk, 0.07, 0.62, 0.07, s * 1, -1.22, -0.7)
      cyl(nil, P, "#17181a", 0.045, 1, s * 1.45, -0.1, 0.35, "x", 8)
    end
    local body = THREE.Mesh.new(mergeGeometries(nil, P), vmatF(nil))
    body.castShadow = true
    g:add(body)
    local blade = {}
    bx(nil, blade, "#17181a", 0.34, 0.035, 12.4, 0, 0, 0)
    bx(nil, blade, "#17181a", 12.4, 0.035, 0.34, 0, 0.02, 0)
    bx(nil, blade, "#4a4d52", 0.5, 0.2, 0.5, 0, -0.03, 0)
    self.rotor = THREE.Mesh.new(mergeGeometries(nil, blade), vmatF(nil))
    self.rotor.position:set(0, 2.04, -0.1)
    g:add(self.rotor)
    local blur = THREE.Mesh.new(THREE.CircleGeometry.new(6.2, 32), THREE.MeshBasicMaterial.new({ color = "#20242a", transparent = true, opacity = 0.17, side = THREE.DoubleSide, depthWrite = false }))
    blur.rotation.x = -math.pi / 2
    blur.position:copy(self.rotor.position)
    g:add(blur)
    local tb = {}
    bx(nil, tb, "#17181a", 0.03, 1.7, 0.13, 0, 0, 0)
    bx(nil, tb, "#17181a", 0.03, 0.13, 1.7, 0, 0, 0)
    self.tail = THREE.Mesh.new(mergeGeometries(nil, tb), vmatF(nil))
    self.tail.position:set(0.14, 1.75, -7.35)
    g:add(self.tail)
    letter(nil, { group = g }, "ทหาร", "#e9ecd8", { { 1.5, 0.52, 0.5, -3.5, math.pi / 2 + 0.09 }, { 1.5, -0.52, 0.5, -3.5, -math.pi / 2 - 0.09 } })
    local rg = THREE.CylinderGeometry.new(0.022, 0.022, 1, 6)
    rg:translate(0, -0.5, 0)
    local rm = THREE.MeshBasicMaterial.new({ color = "#1c1d18" })
    self.ropes = R.map(({ 1, -1 }), function(_, s)
      local m = THREE.Mesh.new(rg, rm)
      m.visible = false
      m.userData.s = s
      scene:add(m)
      return m
    end)
    local function add_(_, o)
      return THREE.MeshBasicMaterial.new(R.merge({ color = "#dfeaff", transparent = true, depthWrite = false, blending = THREE.AdditiveBlending, side = THREE.DoubleSide, fog = false }, o))
    end
    local cg = THREE.ConeGeometry.new(1, 1, 24, 1, true)
    cg:translate(0, -0.5, 0)
    self.beam = THREE.Mesh.new(cg, add_(nil, { opacity = 0.1, side = THREE.FrontSide }))
    self.pool = THREE.Mesh.new(THREE.PlaneGeometry.new(1, 1), add_(nil, { map = glowTex(nil), opacity = 0.5 }))
    self.pool.rotation.x = -math.pi / 2
    for _, m in { self.beam, self.pool } do
      m.visible = false
      m.frustumCulled = false
      scene:add(m)
    end
    g.visible = false
    scene:add(g)
    self.pos = g.position
    self.vel = THREE.Vector3.new()
    self.heading = 0
    self.state = "gone"
    self.spot = THREE.Vector3.new()
  end
  Heli.get_on = function(self) return self.state ~= "gone" end
  Heli.come = function(self, at, from)
    self.state = "come"
    self.t = 0
    self.at = at
    self.pos:set(from[1], from[2], from[3])
    self.vel:set(0, 0, 0)
    self.heading = math.atan2(at.x - from[1], at.z - from[3])
    self.group.visible = true
    self.spot:set(at.x, at.y, at.z)
    G.audio:heliStart()
  end
  Heli.leave = function(self)
    if T(self.on) and self.state ~= "leave" then
      self.state = "leave"
      self.t = 0
      local a = self.heading
      self.out = { math.sin(a) * 300, 60, math.cos(a) * 300 }
    end
    self:rope(false)
  end
  Heli.gone = function(self)
    self.state = "gone"
    G.sky.search = nil
    self.pool.visible = false
    self.beam.visible = false
    self.group.visible = false
    self:rope(false)
    G.audio:heliStop()
  end
  Heli.rope = function(self, on, len_)
    if len_ == nil then
      len_ = 0
    end
    for _, r in iter(self.ropes) do
      r.visible = on
      if on then
        r.position:copy(self:ropeTop(r.userData.s))
        r.scale:set(1, len_, 1)
      end
    end
  end
  Heli.ropeTop = function(self, s)
    local c = math.cos(self.heading)
    local n = math.sin(self.heading)
    return THREE.Vector3.new(self.pos.x + s * 1.35 * c - 0.2 * n, self.pos.y + 0.5, self.pos.z - s * 1.35 * n - 0.2 * c)
  end
  Heli.goTo = function(self, x, y, z, max, dt, k)
    if k == nil then
      k = 0.9
    end
    local dx = x - self.pos.x
    local dy = y - self.pos.y
    local dz = z - self.pos.z
    local _t2 = R.hypot(dx, dy, dz)
    local d = if (_t2 or 0) ~= 0 then _t2 else 1
    local v = math.min(max, d * k)
    self.vel.x = damp(nil, self.vel.x, dx / d * v, 1.6, dt)
    self.vel.y = damp(nil, self.vel.y, dy / d * v, 2.2, dt)
    self.vel.z = damp(nil, self.vel.z, dz / d * v, 1.6, dt)
    self.pos:addScaledVector(self.vel, dt)
    return d
  end
  Heli.update = function(self, dt, centre_, eye)
    self.t += dt
    local T_ = G.terrain
    local function roof(_, x, z) return math.max(T_:h(x, z), G.sky:topAt(x, z)) end
    local face = nil
    if self.state == "come" or self.state == "drop" then
      local d = self:goTo(self.at.x, self.at.hover, self.at.z, 26, dt)
      if self.state == "come" and ((d or nan) < 1.2 or (self.t or nan) > 25) then
        self.state = "drop"
        self.t = 0
      end
      if self.state == "drop" or (d or nan) < 14 then
        face = self.heading
      end
    elseif self.state == "orbit" then
      self.turn = (self.turn or math.atan2(self.pos.x - centre_.x, self.pos.z - centre_.z)) + (dt or nan) * 0.3
      local x = centre_.x + math.sin(self.turn) * 23
      local z = centre_.z + math.cos(self.turn) * 23
      local up = math.max(centre_.y + 17, roof(nil, self.pos.x, self.pos.z) + 9, roof(nil, x, z) + 9)
      self:goTo(x, up, z, 15, dt, 1.4)
    elseif self.state == "leave" then
      if self:goTo(self.out[1] + centre_.x, centre_.y + 70, self.out[3] + centre_.z, 30, dt) < 20 or (self.t or nan) > 14 then
        self:gone()
        return
      end
    end
    local sp = hypot(self.vel.x, self.vel.z)
    local h0 = self.heading
    if face == nil and sp > 2 then
      self.heading = dampAngle(nil, self.heading, math.atan2(self.vel.x, self.vel.z), 1.8, dt)
    end
    local c = math.cos(self.heading)
    local s = math.sin(self.heading)
    local ahead = self.vel.x * s + self.vel.z * c
    self.bank = damp(nil, if (self.bank or 0) ~= 0 then self.bank else 0, clamp(nil, angleDiff(nil, h0, self.heading) / math.max(dt, 0.001) * (-0.45), -0.35, 0.35), 2, dt)
    self.nose = damp(nil, if (self.nose or 0) ~= 0 then self.nose else 0, clamp(nil, ahead * 0.012, -0.1, 0.24), 2, dt)
    self.group.rotation:set(self.nose, self.heading, self.bank + math.sin(G.time * 1.3) * 0.012, "YXZ")
    self.rotor.rotation.y += (dt or nan) * 31
    self.tail.rotation.x += (dt or nan) * 47
    G.audio:heliSet(clamp(nil, 1 - self.pos:distanceTo(G.camera.position) / 130, 0, 1), G.audio:from(self.pos)[2])
    local night = eye and (G.sky.dayFactor or nan) < 0.55
    local _t3 = not not night
    self.pool.visible = _t3
    self.beam.visible = _t3
    if not night then
      G.sky.search = nil
    end
    if night then
      self.spot:lerp(eye, 1 - math.exp(-2.5 * (dt or nan)))
      local g = G.physics:groundAt(self.spot.x, self.spot.z, self.spot.y + 1)
      local dx = self.spot.x - self.pos.x
      local dy = g - self.pos.y + 1
      local dz = self.spot.z - self.pos.z
      local L = R.hypot(dx, dy, dz)
      self.beam.position:set(self.pos.x, self.pos.y - 1, self.pos.z)
      self.beam.scale:set(2.6, L, 2.6)
      self.beam.quaternion:setFromUnitVectors(THREE.Vector3.new(0, -1, 0), THREE.Vector3.new(dx / L, dy / L, dz / L))
      self.pool.position:set(self.spot.x, add(g, 0.07), self.spot.z)
      self.pool.scale:setScalar(9)
      G.sky.search = { x = self.spot.x, y = g, z = self.spot.z }
    end
  end
  R.getters(Heli, { "on" })
  local Force = R.class("Force")
  Force.constructor = function(self, scene)
    self.scene = scene
    self.star = 0
    self.cars = {}
    self.crew = R.Map.new()
    self.sees = false
    G:on("timeSkip", function(_) return self:reset() end)
  end
  Force.who = function(self)
    local p = G.player
    return if T(p.vehicle) then p.vehicle.pos else p.pos
  end
  Force.send = function(self, star)
    local law = star < 4
    if G.online then
      for _, n in iter(G.npcs.list) do
        if T(n.def.star) and (n.out or 0) ~= 0 and not n.present and G.online.folk:fair(n) then
          G.npcs:take(n)
          G.npcs:revive(n)
        end
      end
    end
    self.star = star
    self.crew:clear()
    self.t = 0
    self.sirenT = 0
    self.sees = false
    local list = R.filter(G.npcs.list, function(_, n)
      return n.def.star == (if law then 4 else star) and not ((n.out or 0) ~= 0) and not (G.online and not G.online.folk:fair(n)) and not (law and (n.type ~= "police" or (n.def.ride or nan) >= star or n.present))
    end)
    self:dropCars(false)
    local kinds = if star < 5 then { "police", "police", "police" } else { "jeep", "jeep", "army" }
    local used = R.filter(R.dyn(R.map(kinds, function(_, _, i) return R.filter(list, function(_, n) return n.def.ride == i end) end), "map", function(_, l, i) return { l = l, kind = kinds[ix(i)] } end), function(_, c) return len(c.l) end)
    local way = self:route()
    R.forEach(used, function(_, c, i)
      local v = way and self:car(c.kind, way, i)
      for _, _t4 in iter(R.entries(c.l)) do
        local k, n = _t4[1], _t4[2]
        self.crew:set(n.id, if T(v) then { v = v, k = k } else { foot = true })
      end
    end)
    local up = R.filter(list, function(_, n) return n.def.rope ~= nil end)
    if star == 5 then
      local at = self:landing()
      local p = self:who()
      if at then
        if not self.heli then
          self.heli = Heli.new(self.scene)
        end
        local a = random() * math.pi * 2
        self.heli.turn = nil
        self.heli:come(at, { p.x + math.sin(a) * 150, at.hover + 30, p.z + math.cos(a) * 150 })
        R.forEach(R.sort(up, function(_, x, y) return R.num(x.def.rope) - R.num(y.def.rope) end), function(_, n, k) return self.crew:set(n.id, { rope = true, k = k }) end)
      else
        R.forEach(up, function(_, n) return self.crew:set(n.id, { foot = true }) end)
      end
    end
  end
  Force.onFoot = function(self)
    local nav = G.world.nav
    local p = self:who()
    local N = nav.nodes
    local far = R.fill(table.create(len(N), 0), math.huge)
    local a = nav:nearest(p.x, p.y, p.z, 3)
    local q = { a }
    if (a or nan) < 0 then
      return far
    end
    far[ix(a)] = hypot(N[ix(a)].x - p.x, N[ix(a)].z - p.z)
    while #q ~= 0 do
      local c = R.shift(q)
      for _, m in iter(nav.adj[ix(c)]) do
        local d = far[ix(c)] + hypot(N[ix(c)].x - N[ix(m)].x, N[ix(c)].z - N[ix(m)].z) + math.abs(N[ix(c)].y - N[ix(m)].y)
        if d < far[ix(m)] - 0.000001 then
          far[ix(m)] = d
          table.insert(q, m)
        end
      end
    end
    return far
  end
  Force.route = function(self)
    local g = R.dyn(CARS, "map")
    local p = self:who()
    local foot = self:onFoot()
    local goal = -1
    local best = math.huge
    for _, q in G.world.nav.nodes do
      if not ((foot[ix(q.id)] or nan) < 160) or (foot[ix(q.id)] or nan) > best + 9 then
        continue
      end
      local c = cell(nil, q.x, q.z)
      do
        for j = -2, 2 do
          do
            for i = -2, 2 do
              local k = c + j * M_.w + i
              if not ((R.index(g.ok, k) or 0) ~= 0) or math.abs(g.y[k + 1] - q.y) > 0.7 then
                continue
              end
              local _t5 = centre(nil, k)
              local x, z = _t5[1], _t5[2]
              local d = hypot(x - p.x, z - p.z)
              local e = math.abs(foot[ix(q.id)] + hypot(x - q.x, z - q.z) - 9) + (if d < 7 then 30 else 0)
              if e < best then
                best = e
                goal = k
              end
            end
          end
        end
      end
    end
    if goal < 0 then
      return nil
    end
    local _t6 = CARS:flood(goal)
    local dist = _t6.dist
    local next_ = _t6.next
    local ends = R.filter(R.map(({ { 176, 0 }, { -100, 0 } }), function(_, _p7)
      local x = _p7[1]
      local b = -1
      local bd = math.huge
      do
        for j = 0, math.ceil(M_.h) - 1 do
          local k = j * M_.w + clamp(nil, round((x - M_.x0) / M_.s), 0, M_.w - 1)
          local _t8 = centre(nil, k)
          local cx, cz = _t8[1], _t8[2]
          local d = roadNearest(nil, cx, cz).dist
          if (R.index(g.ok, k) or 0) ~= 0 and (d or nan) < bd then
            bd = d
            b = k
          end
        end
      end
      return b
    end), function(_, k) return (k or nan) >= 0 and (dist[ix(k)] or nan) < math.huge end)
    if not (#ends ~= 0) then
      return nil
    end
    local function far(_, k)
      local _t9 = centre(nil, k)
      local x, z = _t9[1], _t9[2]
      return hypot(x - p.x, z - p.z)
    end
    R.sort(ends, function(_, a, b)
      local _t10 = R.num(far(nil, a) < 70) - R.num(far(nil, b) < 70)
      return if (_t10 or 0) ~= 0 then _t10 else dist[ix(a)] - dist[ix(b)]
    end)
    local line = {}
    do
      local k = ends[1]
      while (k or nan) >= 0 do
        table.insert(line, (centre(nil, k)))
        k = next_[ix(k)]
      end
    end
    local _t11 = lay(nil, line)
    local pts = _t11.pts
    local at = _t11.at
    local total = _t11.total
    local yaw = G.player.yaw
    local function hidden(_, _p12)
      local x, z = _p12[1], _p12[2]
      local dx = R.num(x) - p.x
      local dz = R.num(z) - p.z
      local d = hypot(dx, dz)
      return d > 95 or (d > 26 and ((dx * math.sin(yaw) + dz * math.cos(yaw)) / d < 0.2 or not G.physics:lineOfSight(p.x, p.y + 1.6, p.z, x, add(G.terrain:h(x, z), 1.4), z)))
    end
    local start = 0
    do
      for i = len(pts) - 1, 1, -1 do
        local left = total - R.index(at, i)
        if left > 62 and hidden(nil, pts[i + 1]) then
          start = i
          break
        end
        if left > 130 then
          break
        end
      end
    end
    return { pts = pts, at = at, total = total, start = start }
  end
  Force.car = function(self, kind, way, i)
    local v = self.pool and R.find(self.pool, function(_, q) return q.kind == kind and not T(q.driver) and not R.includes(G.vehicles.list, q) end)
    local back = R.index(way.at, way.start) - i * 9.5
    local k = way.start
    while (k or nan) > 0 and (R.index(way.at, k) or nan) > back do
      k -= 1
    end
    local _t13 = way.pts[ix(k)]
    local x, z = _t13[1], _t13[2]
    local n = way.pts[math.min(len(way.pts) - 1, add(k, 2)) + 1]
    local h = math.atan2(R.num(R.index(n, 0)) - R.num(x), R.num(R.index(n, 1)) - R.num(z))
    if not T(v) then
      v = self:make(kind, x, z, h)
      local _t15 = self.pool
      if not _t15 then
        local _t14 = {}
        self.pool = _t14
        _t15 = _t14
      end
      R.dyn(_t15, "push", v)
    end
    v.pos:set(x, G.physics:groundAt(x, z, add(G.terrain:h(x, z), 0.5)), z)
    v.heading = h
    calm(nil, v)
    v.parked = false
    G.vehicles.wrecks:mend(v)
    v.route = { way = way, i = k, stop = way.total - i * 6.5, t = 0, still = 0, turn = if math.fmod(i, 2) ~= 0 then 1 else -1 }
    v.speed = if (k or nan) > 0 then 8 else 0
    v.out = 0
    v.hot = true
    G.vehicles:add(v)
    R.dyn(self.cars, "push", v)
    return v
  end
  Force.make = function(self, kind, x, z, h)
    local v = Vehicle.new(kind, if kind == "police" then "#f1f2f0" else "#66714a", x, z, h)
    v.force = true
    if kind == "police" then
      letter(nil, v, "ตำรวจ", "#ffffff", { { 0.8, 0.915, 0.62, 0.35, math.pi / 2 }, { 0.8, -0.915, 0.62, 0.35, -math.pi / 2 } })
      letter(nil, v, "ตำรวจ", "#6d1220", { { 1, 0, 1.08, -2.47, math.pi }, { 1.15, 0.915, 0.89, -1.35, math.pi / 2 }, { 1.15, -0.915, 0.89, -1.35, -math.pi / 2 } })
      lightBar(nil, v, 1.84, 0.55)
    else
      letter(nil, v, "ทหาร", "#e9ecd8", if kind == "jeep" then { { 0.8, 0.945, 0.95, 0.35, math.pi / 2 }, { 0.8, -0.945, 0.95, 0.35, -math.pi / 2 } } else { { 1, 1.055, 1.6, 2.05, math.pi / 2 }, { 1, -1.055, 1.6, 2.05, -math.pi / 2 } })
    end
    do
      local lamp = ({ police = { 0.66, 0.86, 2.6 }, jeep = { 0.74, 1.05, 2.16 }, army = { 0.84, 1.3, 3.32 } })[ix(kind)]
      local m = THREE.MeshBasicMaterial.new({ map = glowTex(nil), color = "#fff2c8", transparent = true, opacity = 0.85, depthWrite = false, blending = THREE.AdditiveBlending, fog = false })
      local g = {}
      for _, s in { 1, -1 } do
        local q = THREE.PlaneGeometry.new(1.3, 1.3)
        q:translate(s * lamp[1], lamp[2], lamp[3])
        table.insert(g, q)
      end
      local road = THREE.PlaneGeometry.new(5, 11)
      road:rotateX(-math.pi / 2)
      road:translate(0, 0.09, lamp[3] + 5)
      table.insert(g, road)
      v.heads = THREE.Mesh.new(mergeGeometries(nil, g), m)
      v.heads.visible = false
      v.group:add(v.heads)
    end
    return v
  end
  Force.chopper = function(self) return Heli.new(self.scene) end
  Force.lights = function(self, v, on, lit, d)
    if v.heads then
      v.heads.visible = (G.sky.dayFactor or nan) < 0.5 and not not T(lit)
    end
    if v.beacons then
      R.forEach(v.beacons, function(_, b, i)
        local k = (on and math.fmod(math.floor(G.time * 7), 4) == i * 2) or (on and math.fmod(math.floor(G.time * 7), 4) == i * 2 + 1 and math.fmod(math.floor(G.time * 28), 2))
        b.m.material.color:copy(if (k and k ~= 0) then b.on else b.off)
        b.glow.visible = not not (k and k ~= 0) and d < 120
        if (k and k ~= 0) then
          b.glow.rotation.y = math.atan2(G.camera.position.x - v.pos.x, G.camera.position.z - v.pos.z) - v.heading
          b.glow.material.opacity = 0.35 + 0.55 * (1 - G.sky.dayFactor)
        end
      end)
    end
  end
  Force.landing = function(self)
    local p = self:who()
    local nav = G.world.nav
    local S_ = G.sky
    local T_ = G.terrain
    local foot = self:onFoot()
    local function open(_, q_)
      do
        for a = 0, 7 do
          if T(S_:covered(q_.x + math.cos(a * 0.785) * 2, q_.y + 2.4, q_.z + math.sin(a * 0.785) * 2)) then
            return false
          end
        end
      end
      return not T(S_:covered(q_.x, q_.y + 1.5, q_.z))
    end
    local l = R.filter(nav.nodes, function(_, q_)
      local d = hypot(q_.x - p.x, q_.z - p.z)
      return d > 9 and d < 60 and (foot[ix(q_.id)] or nan) < 150 and math.abs(q_.y - T_:h(q_.x, q_.z)) < 0.4 and open(nil, q_)
    end)
    local q = R.sort(l, function(_, a, b) return math.abs(foot[ix(a.id)] - 14) - math.abs(foot[ix(b.id)] - 14) end)[1]
    if not q then
      return nil
    end
    local top = q.y
    do
      -- step 2
      for x = -8, 8, 2 do
        do
          -- step 2
          for z = -8, 8, 2 do
            top = math.max(top, S_:topAt(q.x + x, q.z + z))
          end
        end
      end
    end
    return { x = q.x, y = q.y, z = q.z, hover = math.max(q.y + 13, top + 5) }
  end
  Force.deliver = function(self, n, star)
    if star > 5 then
      star = 5
    end
    if self.star ~= star then
      if star < 4 and not CARS:prepare() then
        return false
      end
      self:send(star)
    end
    local c = self.crew:get(n.id)
    if not T(c) or c.foot then
      G.npcs:arriveForce(n)
      return true
    end
    if T(c.v) then
      local v = c.v
      if T(v.route) and (self.t or nan) < 40 then
        return false
      end
      if not ((v.out or 0) ~= 0) then
        v.out = G.time
      end
      if G.time - R.num(v.out) < 0.25 + c.k * 0.35 then
        return false
      end
      c.foot = true
      local spots = R.map(DOORS, function(_, _p16)
        local x, z = _p16[1], _p16[2]
        return R.join_(true, { v:toWorld(x * (v.spec.r / 0.95), z * (v.spec.len / 1.55)) }, false, x, false, z)
      end)
      local y = v.pos.y
      local P = G.physics
      local order = R.join_(true, R.slice(spots, c.k), true, R.slice(spots, 0, c.k))
      local at = R.find(order, function(_, _p17)
        local x, z = _p17[1], _p17[2]
        local g = P:groundAt(x, z, y + 0.6)
        local _t18 = math.abs(g - y) < 0.7 and P:free(x, add(g, 0.35), z, 0.28, 1.3)
        local _t19 = if (_t18 or 0) ~= 0 then P:lineOfSight(v.pos.x, y + 1.2, v.pos.z, x, y + 1.2, z) else _t18
        return if (_t19 or 0) ~= 0 then not R.some(G.npcs.list, function(_, q) return q.present and hypot(q.pos.x - x, q.pos.z - z) < 0.5 end) else _t19
      end)
      if not T(at) then
        G.npcs:arriveForce(n)
        return true
      end
      n:appear(at[1], y, at[2], v.heading + (if (at[3] or nan) > 0 then 1 else -1) * math.pi / 2)
      G.audio:door(v.pos)
      self:fresh(n)
      return true
    end
    local h = self.heli
    if not h or not T(h.on) or h.state == "leave" then
      c.foot = true
      G.npcs:arriveForce(n)
      return true
    end
    if h.state ~= "drop" or (h.t or nan) < 0.8 + bit32.arshift(c.k, 1) * 1.7 + math.fmod(c.k, 2) * 0.35 then
      if h.state == "orbit" then
        c.foot = true
        G.npcs:arriveForce(n)
        return true
      end
      return false
    end
    c.foot = true
    local top = h:ropeTop(if math.fmod(c.k, 2) ~= 0 then -1 else 1)
    n:appear(top.x, G.terrain:h(top.x, top.z), top.z, h.heading + (if math.fmod(c.k, 2) ~= 0 then -1 else 1) * math.pi / 2)
    n.pos.y = top.y - 2.2
    n.state = "rope"
    n.model.blend.rope = 1
    n.model:set("rope", true)
    n.canSee = false
    self:fresh(n)
    return true
  end
  Force.fresh = function(self, n)
    n.hp = 100
    if G.time - n.hurtAt > 60 then
      n.life = n.def.life
    end
  end
  Force.ropeStep = function(self, n, dt)
    local g = G.physics:groundAt(n.pos.x, n.pos.z, n.pos.y + 0.3)
    n.pos.y -= math.min(6.5, 2 + (n.pos.y - g) * 2.2) * (dt or nan)
    if n.pos.y <= add(g, 0.05) then
      n.pos.y = g
      n.model:set("rope", false)
      n.model.landDip = 1
      n.model.landAmt = 0.8
      n.state = "idle"
      n.goalKey = ""
      if n.pos:distanceTo(G.player.pos) < 25 then
        G.audio:land()
      end
    end
    return 0
  end
  Force.steer = function(self, v, dt)
    local r = v.route
    local W_ = r.way
    local S_ = v.spec
    local last = len(W_.pts) - 1
    local reach = 3.4 + math.abs(v.speed) * 0.3
    r.t += dt
    while (r.i or nan) < last and hypot(R.num(R.index(W_.pts[ix(r.i)], 0)) - v.pos.x, R.num(R.index(W_.pts[ix(r.i)], 1)) - v.pos.z) < reach do
      r.i += 1
    end
    local _t20 = W_.pts[ix(r.i)]
    local tx, tz = _t20[1], _t20[2]
    local ang = angleDiff(nil, v.heading, math.atan2(R.num(tx) - v.pos.x, R.num(tz) - v.pos.z))
    local left = r.stop - (R.index(W_.at, r.i) - hypot(R.num(tx) - v.pos.x, R.num(tz) - v.pos.z))
    local p = self:who()
    local pd = hypot(p.x - v.pos.x, p.z - v.pos.z)
    local fx, fz = v:forward()
    local want = math.min(if (roadNearest(nil, v.pos.x, v.pos.z).dist or nan) < 5 then 15 else 11.5, math.sqrt(math.max(0, left) * 9)) * (1 - math.min(0.62, math.abs(ang) * 0.9))
    local function block(_, x, z, wide, gap)
      local dx = x - v.pos.x
      local dz = z - v.pos.z
      local a = dx * fx + dz * fz
      if a > 0 and a < 16 and math.abs(dx * fz - dz * fx) < wide then
        want = math.min(want, math.max(0, (a - gap) * 1.3))
      end
    end
    block(nil, p.x, p.z, 1.9, 5.5)
    for _, o in iter(G.vehicles.list) do
      if o ~= v and math.abs(o.pos.x - v.pos.x) < 18 and math.abs(o.pos.z - v.pos.z) < 18 then
        block(nil, o.pos.x, o.pos.z, 1.9, v.spec.len + o.spec.len + 2.4)
      end
    end
    for _, n in iter(G.npcs.list) do
      if n.present and n.state ~= "fall" and math.abs(n.pos.x - v.pos.x) < 9 and math.abs(n.pos.z - v.pos.z) < 9 and (n.pos.x - v.pos.x) * fx + (n.pos.z - v.pos.z) * fz > 0 then
        want = math.min(want, 5)
      end
    end
    v.speed = damp(nil, v.speed, want, if want < (v.speed or nan) then 4 else 1.6, dt)
    v.steerAng = damp(nil, v.steerAng, if left < 4 then r.turn * 0.5 else clamp(nil, ang * 1.5, -S_.steer, S_.steer), 9, dt)
    local x0 = v.pos.x
    local z0 = v.pos.z
    G.vehicles:move(v, dt, false)
    G.npcs:hitAt(v.pos.x + fx * S_.len, v.pos.z + fz * S_.len, S_.r + 0.25, fx * v.speed, fz * v.speed, math.min(4.4, math.abs(v.speed)), true, 1, v.pos.y)
    r.still = if hypot(v.pos.x - x0, v.pos.z - z0) < 1 * (dt or nan) then r.still + (dt or nan) else math.max(0, r.still - (dt or nan))
    local near = pd < 13 and math.abs(p.y - v.pos.y) < 3 and G.physics:lineOfSight(v.pos.x, v.pos.y + 1.2, v.pos.z, p.x, p.y + 1.2, p.z)
    if left < 0.6 or (r.still or nan) > 1.6 or (r.t or nan) > 32 or (near and (r.t or nan) > 2) then
      self:halt(v)
      return
    end
    G.audio:engineStart(v.id, S_.voice)
    local _t21 = G.audio:from(v.pos, 7, 75)
    local loud, side = _t21[1], _t21[2]
    G.audio:engineSet(v.id, clamp(nil, math.abs(v.speed) / S_.max, 0, 1) + 0.15, loud, side)
  end
  Force.halt = function(self, v)
    local fast = math.abs(v.speed)
    v.route = nil
    v.parked = true
    v.speed *= 0.4
    G.audio:engineStop(v.id)
    G.audio:screech(clamp(nil, fast / 8, 0.3, 1), v.pos)
  end
  Force.dropCars = function(self, hard)
    local p = self:who()
    local yaw = G.player.yaw
    self.cars = R.filter(self.cars, function(_, v)
      v.hot = false
      if T(v.route) then
        self:halt(v)
      end
      if T(v.driver) then
        return true
      end
      local dx = v.pos.x - p.x
      local dz = v.pos.z - p.z
      local d = hypot(dx, dz)
      if not hard and (d < 14 or (d < 90 and (dx * math.sin(yaw) + dz * math.cos(yaw)) / d > 0.2 and G.physics:lineOfSight(p.x, p.y + 1.6, p.z, v.pos.x, v.pos.y + 1.3, v.pos.z))) then
        return true
      end
      G.vehicles:remove(v)
      return false
    end)
  end
  Force.reset = function(self)
    self.star = 0
    self.crew:clear()
    self.sees = false
    self:dropCars(true)
    if self.heli and T(self.heli.on) then
      self.heli:gone()
    end
  end
  Force.update = function(self, dt)
    local _t22 = math.min(5, G.conduct.wave)
    local stars = if (_t22 or 0) ~= 0 then _t22 else G.conduct.stars
    local h = self.heli
    if stars > 2 or G.conduct.law then
      CARS:prepare()
    end
    if T(self.star) and stars ~= self.star and not (stars == 5 and self.star == 4) then
      self.star = 0
      self.crew:clear()
      self.sees = false
      if h then
        h:leave()
      end
      for _, v in iter(self.cars) do
        v.hot = false
      end
    end
    if T(self.star) then
      self.t += dt
    end
    local p = self:who()
    local P = G.player
    if len(self.cars) ~= 0 then
      local near = math.huge
      for _, v in iter(self.cars) do
        local on = v.hot and (self.star or nan) > 0 and (self.star or nan) < 5
        local d = v.pos:distanceTo(P.pos)
        if on and (T(v.route) or G.time - R.num(v.out) < 8) then
          near = math.min(near, d)
        end
        self:lights(v, on, v.hot or v.driver, d)
      end
      self.sirenT -= dt
      if near < 160 and (self.sirenT or nan) <= 0 then
        self.sirenT = 3.2
        G.audio:siren(clamp(nil, 1.15 - near / 130, 0.15, 1))
      end
      self.tidyT = (if (self.tidyT or 0) ~= 0 then self.tidyT else 0) - (dt or nan)
      if not T(self.star) and (self.tidyT or nan) <= 0 then
        self.tidyT = 1
        self:dropCars(false)
      end
    end
    if not h or not T(h.on) then
      return
    end
    if h.state == "drop" then
      local ends = R.filter(R.arr(R.values(self.crew), true), function(_, c_) return c_.rope end)
      local left = R.some(ends, function(_, c_) return not c_.foot end)
      h:rope(true, math.max(1, h.pos.y + 0.5 - h.at.y))
      if (not left and not R.some(G.npcs.list, function(_, n) return n.state == "rope" end)) or (h.t or nan) > 14 then
        h.state = "orbit"
        h:rope(false)
      end
    end
    self.lookT = (if (self.lookT or 0) ~= 0 then self.lookT else 0) - (dt or nan)
    if (self.lookT or nan) <= 0 then
      self.lookT = 0.25
      local d = h.pos:distanceTo(P.pos)
      self.sees = h.state ~= "leave" and (d or nan) < 48 and not T(G.sky:covered(p.x, p.y + 2, p.z)) and G.physics:lineOfSight(h.pos.x, h.pos.y - 1.4, h.pos.z, p.x, p.y + 1.2, p.z)
    end
    local c = G.npcs.lastSeen or p
    h:update(dt, c, if h.state == "leave" then nil else if self.sees then p else c)
    if not T(h.on) then
      self.sees = false
      return
    end
    if h.state == "orbit" and self.sees and P.control and (P.health or nan) > 0 and not G.cutCam and not ((G.conduct.busy or 0) ~= 0) then
      h.gunT = (h.gunT or 3) - (dt or nan)
      if (h.gunT or nan) <= 0 then
        h.left = (if (h.left or 0) ~= 0 then h.left else 5) - 1
        h.gunT = if (h.left or 0) ~= 0 then 0.1 else 2.8 + random() * 1.6
        G.arms:gun(R.find(G.npcs.pursuers, function(_, n) return n.def.boss end) or G.npcs.pursuers[1] or nil, { h.pos.x, h.pos.y - 0.2, h.pos.z }, { dmg = 4, hit = 0.24 }, h.pos:distanceTo(P.pos))
      end
    else
      h.left = 0
    end
  end
  Force.blips = function(self)
    local o = {}
    for _, v in iter(self.cars) do
      if T(v.route) or (v.hot and T(self.star)) then
        table.insert(o, { x = v.pos.x, z = v.pos.z, color = if v.kind == "police" then if math.fmod(math.floor(G.time * 4), 2) ~= 0 then "#ff5a5a" else "#6b8bff" else "#8fa05c", icon = "police" })
      end
    end
    if self.heli and T(self.heli.on) then
      table.insert(o, { x = self.heli.pos.x, z = self.heli.pos.z, color = "#ff8a5a", icon = "helicopter" })
    end
    return o
  end
  E.Force = Force
end
