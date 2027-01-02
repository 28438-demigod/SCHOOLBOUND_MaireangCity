-- Made from the web game's src/game/weapons.js by roblox/tools/build.mjs. Change that file, not this one.
--!nocheck
--!nolint
return function(R, M, W)
local E = M["game/weapons"]
local len, ix, T, S, add, iter, nan = R.len, R.ix, R.T, R.S, R.add, R.iter, 0 / 0
local function round(x) return math.floor(x + 0.5) end
local function trunc(x) return x < 0 and math.ceil(x) or math.floor(x) end
local function hypot(a, b) return math.sqrt(a * a + b * b) end
local random = R.random
  local THREE = M["lib/three"]
  local G = M["core/game"].G
  local clamp = M["core/util"].clamp
  local lerp = M["core/util"].lerp
  local fmtMoney = M["core/util"].fmtMoney
  local WEAPONS = M["entities/arms"].WEAPONS
  local AMMO = M["entities/arms"].AMMO
  local ONLINE = M["entities/arms"].ONLINE
  local isGun = M["entities/arms"].isGun
  local litMat = M["lib/builder"].litMat
  local glowTex = M["entities/models"].glowTex
  local saveGame = M["game/state"].saveGame
  local pic = M["ui/icons"].pic
  local Trails = M["game/trails"].Trails
  local FALL = 5
  local d3 = THREE.Vector3.new()
  local cast = THREE.Vector3.new()
  local Arms = R.class("Arms")
  Arms.constructor = function(self, scene)
    local geo = THREE.SphereGeometry.new(0.03, 10, 8)
    local mat = THREE.MeshStandardMaterial.new({ color = 11035194, roughness = 0.9 })
    self.clay = mat
    self.fruit = litMat(nil, { color = 7313972 }, { roughness = 0.6 })
    self.seed = litMat(nil, { color = 5913118 }, { roughness = 0.6 })
    self.trails = Trails.new(scene)
    self.shots = R.A_from({ length = 60 }, function(_)
      local m = THREE.Mesh.new(geo, mat)
      m.visible = false
      m.frustumCulled = false
      scene:add(m)
      return R.nul({ m = m, on = false, pos = m.position, vel = THREE.Vector3.new(), t = 0, by = nil, to = nil, dmg = 0 }, "by|to")
    end)
    local function add_(_, o) return THREE.MeshBasicMaterial.new(R.merge({ transparent = true, depthWrite = false, blending = THREE.AdditiveBlending, fog = false }, o)) end
    local tg = THREE.BoxGeometry.new(0.022, 0.022, 1.5)
    local tm = add_(nil, { color = "#ffdf8a", opacity = 0.9 })
    local pg = THREE.PlaneGeometry.new(1, 1)
    local function pool(_, n, geo_, mat_)
      return R.A_from({ length = n }, function(_)
        local m = THREE.Mesh.new(geo_, mat_(nil))
        m.visible = false
        scene:add(m)
        return { m = m, t = 0 }
      end)
    end
    self.rounds = R.A_from({ length = 28 }, function(_)
      local m = THREE.Mesh.new(tg, tm)
      m.visible = false
      scene:add(m)
      return R.nul({ m = m, on = false, pos = m.position, dir = THREE.Vector3.new(), t = 0, hit = false, dmg = 0, by = nil, near = false }, "by")
    end)
    self.flashes = pool(nil, 6, pg, function(_) return add_(nil, { map = glowTex(nil), color = "#ffcf6a" }) end)
    self.puffs = pool(nil, 10, pg, function(_) return THREE.MeshBasicMaterial.new({ map = glowTex(nil), color = "#b9ad97", transparent = true, depthWrite = false, opacity = 0.6 }) end)
  end
  Arms.get_owned = function(self) return R.join_(false, "fist", true, R.filter(({ "stick", "sling", "popgun", "breaker" }), function(_, k) return R.includes(G.state.weapons, k) end)) end
  Arms.inHand = function(self)
    local p = G.player
    local k = G.state.arm
    return if k ~= "fist" and R.includes(G.state.weapons, k) and not T(p.vehicle) and not T(p.seat) and not ((p.down or 0) ~= 0) and not p.climb and not p.dismount and not ((p.roll or 0) ~= 0) and not (T(G.bout) and T(G.bout.on)) and not G.cutCam then k else "fist"
  end
  Arms.drawn = function(self, f) return self.before == f and self:inHand() ~= "fist" end
  Arms.draw = function(self) self.before = if T(G.activities) then G.activities.food else nil end
  Arms.use = function(self, k)
    G.state.arm = k
    self:draw()
    G.audio:arm()
  end
  Arms.fire = function(self, by, from, to, spread, _p1)
    if spread == nil then
      spread = 0
    end
    local _t2 = _p1
    if _t2 == nil then
      _t2 = {}
    end
    local speed = _t2.speed
    if speed == nil then
      speed = 30
    end
    local target = _t2.target
    if target == nil then
      target = nil
    end
    local dmg = _t2.dmg
    if dmg == nil then
      dmg = 7
    end
    local kind = _t2.kind
    if kind == nil then
      kind = "sling"
    end
    local head = _t2.head
    if head == nil then
      head = false
    end
    local pull = _t2.pull
    if pull == nil then
      pull = 0
    end
    local load = _t2.load
    if load == nil then
      load = nil
    end
    local s = R.find(self.shots, function(_, q) return not T(q.on) end) or self.shots[1]
    if T(s.on) then
      self:stop(s)
    end
    s.on = true
    s.load = load
    s.by = by
    s.to = target
    s.t = 0
    s.dmg = dmg
    s.kind = kind
    s.ghost = false
    s.head = head
    s.pull = pull
    s.missed = nil
    s.m.material = if kind == "popgun" then self.fruit else if T(load) then self.seed else self.clay
    s.m.scale:setScalar(if kind == "popgun" then 1.5 else if T(load) then 0.6 else 1)
    s.pos:set(R.index(from, 0), R.index(from, 1), R.index(from, 2))
    local _t4 = self.trails
    local _t3 = ({ popgun = "smoke", breaker = "spark" })[ix(kind)]
    s.trail = _t4:start(if T(_t3) then _t3 else "wind", R.index(from, 0), R.index(from, 1), R.index(from, 2))
    d3:set(to[1] - R.num(R.index(from, 0)), to[2] - R.num(R.index(from, 1)), to[3] - R.num(R.index(from, 2)))
    local _t5 = d3:length()
    local d = if (_t5 or 0) ~= 0 then _t5 else 1
    d3.y += FALL * 0.5 * (d / speed) ^ 2
    R.normalize(d3)
    if (spread and spread ~= 0) then
      d3.x += (random() - 0.5) * 2 * spread
      d3.y += (random() - 0.5) * spread
      d3.z += (random() - 0.5) * 2 * spread
      R.normalize(d3)
    end
    s.vel:copy(d3):multiplyScalar(speed)
    s.m.visible = true
    if T(load) then
      return s
    end
    local near = if T(by) then clamp(nil, 1 - by.pos:distanceTo(G.player.pos) / 25, 0.2, 1) else 1
    if kind == "popgun" then
      R.dyn(G.audio, "pop", near)
      self:puff(add(R.index(from, 0), d3.x * 0.35), add(R.index(from, 1), d3.y * 0.35), add(R.index(from, 2), d3.z * 0.35))
      return s
    end
    G.audio:sling(near)
    return s
  end
  Arms.burst = function(self, from, to, speed, by, dmg)
    if by == nil then
      by = nil
    end
    if dmg == nil then
      dmg = 0
    end
    local W_ = WEAPONS.breaker
    local seeds = if T(by) then 9 else W_.seeds
    local load = { n = seeds, hits = R.Map.new(), t = 0, by = by, dmg = dmg }
    d3:set(to[1] - R.num(R.index(from, 0)), to[2] - R.num(R.index(from, 1)), to[3] - R.num(R.index(from, 2)))
    local _t6 = d3:length()
    local d = if (_t6 or 0) ~= 0 then _t6 else 1
    local ux = d3.x / d
    local uy = d3.y / d
    local uz = d3.z / d
    local _t7 = hypot(ux, uz)
    local h = if (_t7 or 0) ~= 0 then _t7 else 1
    local near = if T(by) then clamp(nil, 1 - by.pos:distanceTo(G.player.pos) / 25, 0.2, 1) else 1
    local aims = if T(by) then { to, to } else R.dyn(self:group(from, ux / h, uz / h, uy), "map", function(_, n) return { self:chest(n) } end)
    local k = len(aims)
    do
      for i = 0, math.ceil(seeds) - 1 do
        local at = if T(by) then if i < 6 then to else nil else if k == 1 then if i < 9 then aims[1] else nil else if (k and k ~= 0) then aims[(if i < 6 then 0 else 1 + math.fmod(i, k - 1)) + 1] else nil
        local q = if T(at) then at else to
        local l = R.hypot(q[1] - R.num(R.index(from, 0)), q[2] - R.num(R.index(from, 1)), q[3] - R.num(R.index(from, 2)))
        local a = i * 2.4 + random() * 0.5
        local r = R.num(if T(at) then 0.03 else W_.wide) * l * math.sqrt((i + 0.6) / (seeds or nan)) * (0.85 + random() * 0.3)
        local x = math.cos(a) * r
        local y = math.sin(a) * r * 0.7
        self:fire(by, from, { q[1] + uz / h * x - ux * uy / h * y, q[2] + h * y, q[3] - ux / h * x - uz * uy / h * y }, 0, { speed = (speed or nan) * (0.93 + random() * 0.12), kind = "breaker", load = load, dmg = dmg })
      end
    end
    G.audio:breaker(near)
    for _, k_ in { 0.45, 0.62, 0.8 } do
      self:puff(add(R.index(from, 0), ux * k_), add(R.index(from, 1), uy * k_), add(R.index(from, 2), uz * k_))
    end
    self:flash(add(R.index(from, 0), ux * 0.5), add(R.index(from, 1), uy * 0.5), add(R.index(from, 2), uz * 0.5), 0.55)
  end
  Arms.ghost = function(self, by, kind, from, to)
    if kind == "breaker" then
      self:burst(from, to, 52, by, 0)
    else
      self:fire(by, from, to, 0, { speed = if kind == "popgun" then 52 else 40, kind = kind })
    end
    for _, s in iter(self.shots) do
      if T(s.on) and s.by == by then
        s.ghost = true
      end
    end
  end
  Arms.group = function(self, from, ux, uz, up)
    local W_ = WEAPONS.breaker
    local all = {}
    for _, n in iter(G.npcs:get_around()) do
      if not n.present or (n.out or 0) ~= 0 or n.state == "fall" or n:get_spared() or n.def.spell or n == G.npcs.follower then
        continue
      end
      local x, y, z = self:chest(n)
      local dx = x - R.num(R.index(from, 0))
      local dz = z - R.num(R.index(from, 2))
      local d = hypot(dx, dz)
      if d > (W_.reach or nan) or d < 0.2 or math.abs(y - R.num(R.index(from, 1)) - up * d) > 1.2 + d * 0.12 then
        continue
      end
      local a = math.acos(clamp(nil, (dx * ux + dz * uz) / d, -1, 1)) - 0.25 / math.max(d, 0.6)
      if a < (W_.cone or nan) and G.physics:lineOfSight(R.index(from, 0), R.index(from, 1), R.index(from, 2), x, y, z) then
        table.insert(all, { a + d * 0.01, n })
      end
    end
    return R.map(R.slice(R.sort(all, function(_, p, q) return p[1] - q[1] end), 0, 4), function(_, q) return q[2] end)
  end
  Arms.flash = function(self, x, y, z, k)
    local f = R.find(self.flashes, function(_, q) return not T(q.m.visible) end) or self.flashes[1]
    f.m.position:set(x, y, z)
    f.m.scale:setScalar(k * (0.8 + random() * 0.5))
    f.m.visible = true
    f.t = 0.05
  end
  Arms.settle = function(self, load)
    local hits = R.arr(load.hits, true)
    load.hits:clear()
    for _, _t8 in hits do
      local who = _t8[1]
      local _t9 = _t8[2]
      local k, x, z = _t9[1], _t9[2], _t9[3]
      if who == G.player then
        who:damage(load.dmg * k, "โดนปืนหักคอ", nil)
        continue
      end
      if T(who.def) then
        if who.present and who.state ~= "fall" and not G.npcs:evades(who, "breaker", x, z) then
          G.npcs:land(G.player, who, "breaker", x, z, k)
        end
      else
        G.npcs:hitRider(who, x, z, 3.5, WEAPONS.breaker.life * k)
      end
    end
  end
  Arms.shoot = function(self, draw, kind)
    if kind == nil then
      kind = "sling"
    end
    local p = G.player
    local cam = G.camera
    local k = clamp(nil, draw, 0.3, 1)
    local big = isGun(nil, kind)
    local wide = kind == "breaker"
    local _t10 = WEAPONS[ix(kind)].load
    G.state[ix(_t10)] -= 1
    cam:getWorldDirection(cast)
    local sx = -math.cos(p.yaw) * (-0.12)
    local sz = math.sin(p.yaw) * (-0.12)
    local from = { p.pos.x + math.sin(p.yaw) * 0.4 + sx, p.pos.y + (if p.crouching then 0.9 else 1.46), p.pos.z + math.cos(p.yaw) * 0.4 + sz }
    local far = math.max(4, G.physics:raycast(cam.position.x, cam.position.y, cam.position.z, cast.x, cast.y, cast.z, 70, false))
    local to = { cam.position.x + cast.x * far, cam.position.y + cast.y * far, cam.position.z + cast.z * far }
    local cone = if G.input.lastDevice == "kbm" and not G.touch then 0.045 else 0.13
    local speed = if big then 52 else 24 + 22 * k
    local target = self:near(cam.position, cast, cone)
    local ride = if T(target) then nil else self:nearRide(cam.position, cast, cone)
    local head = false
    if T(target) then
      local _t12 = hypot(target.pos.x - cam.position.x, target.pos.z - cam.position.z)
      local _t11 = hypot(cast.x, cast.z)
      local d = _t12 / (if (_t11 or 0) ~= 0 then _t11 else 1)
      head = big and not wide and cam.position.y + cast.y * d > self:headY(target)
      to = if head then { self:skull(target) } else { self:chest(target) }
    elseif T(ride) then
      local fx, fz = ride:forward()
      local t = 0
      do
        for i = 0, 2 do
          to = { ride.pos.x + fx * ride.speed * t, ride.pos.y + 1.15, ride.pos.z + fz * ride.speed * t }
          t = R.hypot(to[1] - from[1], to[2] - from[2], to[3] - from[3]) / speed
        end
      end
    end
    if G.online then
      G.online:did(kind, 1, from, to)
    end
    if wide then
      self:burst(from, to, speed)
    else
      self:fire(nil, from, to, if T(target) or T(ride) then 0 else 0.004, { speed = speed, target = target, kind = kind, head = head, pull = clamp(nil, (k - 0.35) / 0.65, 0, 1) })
    end
    G.state.stats.shots = (if (G.state.stats.shots or 0) ~= 0 then G.state.stats.shots else 0) + 1
    p.shake = math.min(1, p.shake + (if wide then 0.4 else if big then 0.22 else 0.08))
  end
  Arms.headY = function(self, n) return n.pos.y + (if n.state == "sit" then 1.08 else n.model.H * 0.855) end
  Arms.skull = function(self, n) return n.pos.x, n.pos.y + (if n.state == "sit" then 1.2 else n.model.H * 0.93), n.pos.z end
  Arms.chest = function(self, n) return n.pos.x, n.pos.y + (if n.state == "sit" then 0.95 else n.model.H * 0.72), n.pos.z end
  Arms.near = function(self, o, dir, cone)
    local best = nil
    local ba = cone
    for _, n in iter(G.npcs:get_around()) do
      if not n.present or n.state == "fall" or n == G.npcs.follower then
        continue
      end
      local x, y, z = self:chest(n)
      local dx = x - o.x
      local dy = y - o.y
      local dz = z - o.z
      local d = R.hypot(dx, dy, dz)
      if d < 0.6 or d > 45 then
        continue
      end
      local a = math.acos(clamp(nil, (dx * dir.x + dy * dir.y + dz * dir.z) / d, -1, 1)) - 0.25 / d
      if a < (ba or nan) and G.physics:lineOfSight(o.x, o.y, o.z, x, y, z) then
        ba = a
        best = n
      end
    end
    return best
  end
  Arms.nearRide = function(self, o, dir, cone)
    local best = nil
    local ba = cone
    for _, v in iter(G.vehicles.list) do
      if not v.ai or not T(v.rider) or T(v.spec.car) or not T(v.riderModel.mesh.visible) then
        continue
      end
      local dx = v.pos.x - o.x
      local dy = v.pos.y + 1.15 - o.y
      local dz = v.pos.z - o.z
      local d = R.hypot(dx, dy, dz)
      if d < 0.6 or d > 45 then
        continue
      end
      local a = math.acos(clamp(nil, (dx * dir.x + dy * dir.y + dz * dir.z) / d, -1, 1)) - 0.4 / d
      if a < ba and G.physics:lineOfSight(o.x, o.y, o.z, v.pos.x, v.pos.y + 1.4, v.pos.z) then
        ba = a
        best = v
      end
    end
    return best
  end
  Arms.gun = function(self, by, from, spec, d)
    local p = G.player
    local v = p.vehicle
    local at = if T(v) then v.pos else p.pos
    local r = R.find(self.rounds, function(_, q) return not T(q.on) end) or self.rounds[1]
    local t = d / 95
    local _t13 = if T(v) then { v:forward() } else { 0, 0 }
    local fx, fz = _t13[1], _t13[2]
    local vx = if T(v) then fx * v.speed else p.vel.x
    local vz = if T(v) then fz * v.speed else p.vel.z
    local run = clamp(nil, hypot(vx, vz) / 5.5, 0, 1)
    r.hit = random() < R.num(spec.hit) * (1 - 0.6 * run) * (1 - 0.65 * clamp(nil, (d - 7) / 32, 0, 1)) * (if p.crouching then 0.75 else 1)
    local to = { at.x + vx * t, at.y + (if T(v) then 1 else if p.crouching then 0.7 else 1.15) + (random() - 0.5) * 0.3, at.z + vz * t }
    if not ((r.hit or 0) ~= 0) then
      local s = (if random() < 0.5 then -1 else 1) * (0.55 + random() * 1.1)
      local dx = to[1] - from[1]
      local dz = to[3] - from[3]
      local _t14 = hypot(dx, dz)
      local l = if (_t14 or 0) ~= 0 then _t14 else 1
      to[1] += dz / l * s
      to[3] -= dx / l * s
      to[2] += (random() - 0.35) * 0.9
    end
    r.on = true
    r.t = 0
    r.dmg = spec.dmg
    r.by = by
    r.near = false
    r.pos:set(from[1], from[2], from[3])
    R.normalize(r.dir:set(to[1] - from[1], to[2] - from[2], to[3] - from[3]))
    r.m.visible = true
    d3:copy(r.pos):add(r.dir)
    r.m:lookAt(d3)
    self.trails["end"](self.trails, r.trail)
    r.trail = self.trails:start("light", from[1], from[2], from[3])
    self:flash(r.pos.x, r.pos.y, r.pos.z, if spec.big then 0.75 else 0.5)
    G.audio:gunshot(1, spec.big, by.pos)
  end
  Arms.puff = function(self, x, y, z)
    local f = R.find(self.puffs, function(_, q) return not T(q.m.visible) end) or self.puffs[1]
    f.m.position:set(x, y, z)
    f.m.visible = true
    f.t = 0.3
  end
  Arms.flyRounds = function(self, dt)
    local p = G.player
    local cam = G.camera
    for _, f in self.flashes do
      if T(f.m.visible) then
        f.m.quaternion:copy(cam.quaternion)
        local _t15 = f.t - dt
        f.t = _t15
        if _t15 <= 0 then
          f.m.visible = false
        end
      end
    end
    for _, f in self.puffs do
      if T(f.m.visible) then
        f.m.quaternion:copy(cam.quaternion)
        f.m.scale:setScalar(0.18 + (0.3 - f.t) * 1.3)
        f.m.material.opacity = f.t * 2
        local _t16 = f.t - dt
        f.t = _t16
        if _t16 <= 0 then
          f.m.visible = false
        end
      end
    end
    for _, r in self.rounds do
      if not T(r.on) then
        continue
      end
      r.t += dt
      local step = 95 * (dt or nan)
      local u = r.dir
      local wall = G.physics:raycast(r.pos.x, r.pos.y, r.pos.z, u.x, u.y, u.z, step, false)
      local car = self:atCar(r, wall)
      local len_ = math.min(wall, car)
      if (r.hit or 0) ~= 0 and self:atPlayer(r, u.x, u.y, u.z, len_) then
        r.m.visible = false
        r.on = false
        self.trails:to(r.trail, r.pos.x + u.x * len_, r.pos.y + u.y * len_, r.pos.z + u.z * len_)
        self.trails["end"](self.trails, r.trail)
        continue
      end
      if not T(r.near) and self:along(r, u.x, u.y, u.z, len_, p.pos.x, p.pos.y, p.pos.y + 2.2, p.pos.z, 1.5) >= 0 then
        r.near = true
        if random() < 0.5 then
          G.audio:whizz()
        end
      end
      r.pos:addScaledVector(u, len_)
      self.trails:to(r.trail, r.pos.x, r.pos.y, r.pos.z)
      if len_ < step - 0.001 or r.pos.y < (G.terrain:h(r.pos.x, r.pos.z) or nan) or (r.t or nan) > 0.9 then
        r.m.visible = false
        r.on = false
        self.trails["end"](self.trails, r.trail)
        if (car or nan) < (wall or nan) then
          G.vehicles.wrecks:shot(self.car, "round", r.pos.x, r.pos.z, r.pos.y - self.car.pos.y)
        end
        if (r.t or nan) <= 0.9 then
          self:puff(r.pos.x - u.x * 0.1, r.pos.y - u.y * 0.1, r.pos.z - u.z * 0.1)
          G.audio:chip(r.pos, (car or nan) < (wall or nan))
        end
      end
    end
  end
  Arms.atCar = function(self, r, len_, u)
    if u == nil then
      u = r.dir
    end
    local _t17 = u.x * u.x + u.z * u.z
    local l2 = if (_t17 or 0) ~= 0 then _t17 else 0.000001
    local best = math.huge
    self.car = nil
    for _, v in iter(G.vehicles.list) do
      if not T(v.spec.car) or v == G.player.vehicle or math.abs(v.pos.x - r.pos.x) > 12 or math.abs(v.pos.z - r.pos.z) > 12 then
        continue
      end
      for _, _t18 in { G.vehicles:circles(v) } do
        local cx, cz = _t18[1], _t18[2]
        local t = ((cx - r.pos.x) * u.x + (cz - r.pos.z) * u.z) / l2
        local off = hypot(r.pos.x + u.x * t - cx, r.pos.z + u.z * t - cz)
        local R_ = v.spec.r * 0.92
        if off > R_ then
          continue
        end
        local e = math.max(0, t - math.sqrt(math.max(0, R_ * R_ - off * off) / l2))
        local y = r.pos.y + u.y * e - v.pos.y
        if t > 0 and e < len_ and e < best and y > 0.15 and y < v.spec.seatY + 0.85 then
          best = e
          self.car = v
        end
      end
    end
    return best
  end
  Arms.given = function(self)
    local st = G.state
    if R.includes(st.weapons, "breaker") then
      return
    end
    R.dyn(st.weapons, "push", "breaker")
    st.slugs = math.min(if G.online then 5 else WEAPONS.breaker.max, st.slugs + 5)
    G.hud:notify("ได้ <b>ปืนหักคอ</b> แล้ว แถมลูก 5 นัด", "money", 4)
    G.audio:cash()
    saveGame(nil, st)
  end
  Arms.update = function(self, dt)
    local _t20 = T(G.net)
    if _t20 then
      local _t19 = (if (self.askT or 0) ~= 0 then self.askT else 0) - (dt or nan)
      self.askT = _t19
      _t20 = _t19 <= 0
    end
    if _t20 then
      self.askT = 1
      if T(G.net:owns()) then
        self:given()
      end
    end
    self:flyRounds(dt)
    local loads = R.Set.new()
    for _, s in iter(self.shots) do
      if not T(s.on) then
        continue
      end
      s.t += dt
      if T(s.load) then
        loads:add(s.load)
      end
      if T(s.to) and s.to.present and s.to.state ~= "fall" then
        local _t21 = if T(s.head) then { self:skull(s.to) } else { self:chest(s.to) }
        local x, y, z = _t21[1], _t21[2], _t21[3]
        local v = s.vel:length()
        R.normalize(d3:set(x - s.pos.x, y - s.pos.y, z - s.pos.z)):multiplyScalar(v)
        s.vel:lerp(d3, 1 - math.exp(-12 * (dt or nan))):setLength(v)
      else
        s.vel.y -= FALL * (dt or nan)
      end
      local step = s.vel:length() * (dt or nan)
      local ux = s.vel.x * (dt or nan) / step
      local uy = s.vel.y * (dt or nan) / step
      local uz = s.vel.z * (dt or nan) / step
      local stop = G.physics:raycast(s.pos.x, s.pos.y, s.pos.z, ux, uy, uz, step, false)
      local car = self:atCar(s, stop, d3:set(ux, uy, uz))
      local metal = if (car or nan) < (stop or nan) then self.car else nil
      local wall = math.min(stop, car)
      local hit = if s.ghost then false else if T(s.by) then self:atPlayer(s, ux, uy, uz, wall) else self:atPeople(s, ux, uy, uz, wall)
      if hit then
        self.trails:to(s.trail, s.pos.x + ux * wall * 0.5, s.pos.y + uy * wall * 0.5, s.pos.z + uz * wall * 0.5)
        self:stop(s)
        continue
      end
      s.pos.x += ux * wall
      s.pos.y += uy * wall
      s.pos.z += uz * wall
      self.trails:to(s.trail, s.pos.x, s.pos.y, s.pos.z)
      if wall < step - 0.0001 or s.pos.y < (G.terrain:h(s.pos.x, s.pos.z) or nan) or (s.t or nan) > 3 then
        if (s.t or nan) < 3 and (not T(s.load) or not (G.time - (s.load.chipT or -9) < 0.06)) then
          G.audio:chip(s.pos, not not T(metal))
          if T(s.load) then
            s.load.chipT = G.time
          end
        end
        if T(metal) then
          G.vehicles.wrecks:shot(metal, s.kind, s.pos.x, s.pos.z, s.pos.y - metal.pos.y)
        end
        self:stop(s)
      end
    end
    for _, l in iter(loads) do
      local _t23 = (R.size(l.hits) or 0) ~= 0
      if _t23 then
        local _t22 = l.t + dt
        l.t = _t22
        _t23 = _t22 > 0.05 or not T(l.n)
      end
      if _t23 then
        self:settle(l)
      end
    end
    self.trails:update()
  end
  Arms.stop = function(self, s)
    s.on = false
    s.m.visible = false
    s.to = nil
    s.by = nil
    self.trails["end"](self.trails, s.trail)
    if T(s.load) then
      s.load.n -= 1
    end
  end
  Arms.along = function(self, s, ux, uy, uz, len_, x, y0, y1, z, r)
    local _t24 = ux * ux + uz * uz
    local l2 = if (_t24 or 0) ~= 0 then _t24 else 0.000001
    local t = clamp(nil, ((x - s.pos.x) * ux + (z - s.pos.z) * uz) / l2, 0, len_)
    if hypot(s.pos.x + ux * t - x, s.pos.z + uz * t - z) > r then
      return -1
    end
    local y = s.pos.y + uy * t
    return if y > y0 and y < y1 then t else -1
  end
  Arms.atPlayer = function(self, s, ux, uy, uz, len_)
    local p = G.player
    local shot = not not ((s.dir or 0) ~= 0)
    if shot and T(p.vehicle) and not ((p.down or 0) ~= 0) and (p.health or nan) > 0 and self:along(s, ux, uy, uz, len_, p.pos.x, p.pos.y, p.pos.y + 1.9, p.pos.z, 0.8) >= 0 then
      p:damage(s.dmg * (if T(p.vehicle.spec.car) then 0.35 else 1), "โดนยิง", s.by)
      return true
    end
    if T(p.vehicle) or (p.down or 0) ~= 0 or (p.health or nan) <= 0 or self:along(s, ux, uy, uz, len_, p.pos.x, p.pos.y, p.pos.y + p:get_bodyTop() + 0.03, p.pos.z, 0.32) < 0 then
      return false
    end
    if T(s.load) then
      local _t25 = s.load.hits:get(p)
      local q = if T(_t25) then _t25 else { 0, 0, 0 }
      q[1] += 1
      if not (T(G.bout) and T(G.bout.on)) then
        s.load.hits:set(p, q)
      end
      return true
    end
    if not (T(G.bout) and T(G.bout.on)) then
      if shot then
        p:damage(s.dmg, "โดนยิง", s.by)
      elseif s.kind == "popgun" then
        local t = self:along(s, ux, uy, uz, len_, p.pos.x, p.pos.y, p.pos.y + p:get_bodyTop() + 0.03, p.pos.z, 0.32)
        local head = s.pos.y + uy * t > p.pos.y + p:get_bodyTop() * 0.86
        p:damage(s.dmg * (if head then 2 else 1), if head then "โดนฉับโผงเข้าหัว" else "โดนฉับโผง", nil)
      else
        p:damage(s.dmg + random() * 3, "โดนหนังสติ๊ก", if s.by.state == "chase" then s.by else nil)
      end
    end
    return true
  end
  Arms.atPeople = function(self, s, ux, uy, uz, len_)
    local best = nil
    local bt = math.huge
    local _t26 = hypot(ux, uz)
    local l = if (_t26 or 0) ~= 0 then _t26 else 1
    for _, n in iter(G.npcs:get_around()) do
      if not n.present or n.state == "fall" or n:get_spared() or n == s.missed or math.abs(n.pos.x - s.pos.x) > 3 or math.abs(n.pos.z - s.pos.z) > 3 then
        continue
      end
      local t = self:along(s, ux, uy, uz, len_, n.pos.x, n.pos.y, n.pos.y + (if n.state == "sit" then 1.3 else n.model.H + 0.03), n.pos.z, 0.3)
      if (t or nan) >= 0 and (t or nan) < bt then
        bt = t
        best = n
      end
    end
    if T(best) and T(s.load) and not best.def.spell then
      local _t27 = s.load.hits:get(best)
      local q = if T(_t27) then _t27 else { 0, ux / l, uz / l }
      q[1] += 1
      s.load.hits:set(best, q)
      return true
    end
    if T(best) and best.def.spell then
      G.activities.mage:cast()
      return true
    end
    if T(best) and G.npcs:evades(best, if T(s.kind) then s.kind else "sling", ux / l, uz / l) then
      if best.def.evade == "block" then
        return true
      end
      s.missed = best
      return false
    end
    if T(best) then
      local head = s.kind == "popgun" and (if s.to == best then s.head else s.pos.y + uy * bt > self:headY(best))
      if T(head) then
        G.hud:notify("🎯 เข้าหัว! แรง ×2", "money", 1.4)
        G.audio:tone(1250, 0.08, { vol = 0.14, type = "triangle" })
      end
      G.npcs:land(G.player, best, if T(s.kind) then s.kind else "sling", ux / l, uz / l, if T(head) then WEAPONS.popgun.head else 1, s.pull)
      return true
    end
    local v = G.vehicles:riderAt(s.pos.x - ux * 0.5, s.pos.y - 1.1, s.pos.z - uz * 0.5, ux / l, uz / l, len_ + 1.4, 0)
    if T(v) and self:along(s, ux, uy, uz, len_, v.pos.x, v.pos.y + 0.5, v.pos.y + 1.75, v.pos.z, 0.55) >= 0 then
      if T(s.load) then
        local _t28 = s.load.hits:get(v)
        local q = if T(_t28) then _t28 else { 0, ux / l, uz / l }
        q[1] += 1
        s.load.hits:set(v, q)
        return true
      end
      local W_ = WEAPONS[ix(if T(s.kind) then s.kind else "sling")]
      G.npcs:hitRider(v, ux / l, uz / l, 3, if T(W_.full) then lerp(nil, W_.life, W_.full.life, s.pull) else W_.life)
      return true
    end
    return false
  end
  Arms.shop = function(self, n, at)
    if at == nil then
      at = 0
    end
    local st = G.state
    local function own(_, k) return R.includes(st.weapons, k) end
    local on = not not G.online
    local W_ = if on then R.merge(WEAPONS, R.O_fromEntries(R.map(({ "stick", "sling", "popgun", "breaker" }), function(_, k) return { k, R.merge(WEAPONS[ix(k)], ONLINE[ix(k)]) } end))) else WEAPONS
    local AM = if on then ONLINE.ammo else AMMO
    local ROWS = { "stick", "sling", "ammo", "popgun", "shell", "breaker", "slug" }
    local NEXT = { sling = "ammo", popgun = "shell", breaker = "slug" }
    local function buy(_, k, price, run, line)
      return function(_)
        st.money -= price
        run(nil)
        G.audio:cash()
        saveGame(nil, st)
        n.talkT = 3
        n:say(line)
        G.hud:subtitle(n.name, line, 2.6)
        local list = W.document:querySelector(".menu .mlist")
        local top = if T(list) then list.scrollTop else 0
        G.ui:close(true)
        local _t30 = n
        local _t29 = NEXT[k]
        self:shop(_t30, R.indexOf(ROWS, if T(_t29) then _t29 else k))
        local now = W.document:querySelector(".menu .mlist")
        if T(now) and not T(NEXT[k]) then
          now.scrollTop = top
        end
        return true
      end
    end
    local function item(_, k, label, price, desc, run, line, no, right)
      if no == nil then
        no = false
      end
      if right == nil then
        right = nil
      end
      return R.nul({
        label = label,
        price = if (right and right ~= "") then nil else price,
        right = right,
        desc = desc,
        disabled = no or (st.money or nan) < (price or nan),
        onSelect = buy(nil, k, price, run, line)
      }, "price")
    end
    local function ic(_, k) return if G.goods then "" else S(pic(nil, W_[k].icon, "in")) .. " " end
    local BREAKER = "ลำสั้นสีเงิน ด้ามไม้ หักลำใส่ลูก ยิงทีกระจายโดนหลายคนที่ยืนใกล้กัน ยิ่งใกล้ยิ่งแรง · " .. (if G.touch then "กดปุ่มยิงได้เลย" else "คลิกซ้ายยิงได้เลย")
    G.ui:menu({
      goods = true,
      title = "พีคุง & ไข่ด้วง คลองไชย",
      sub = "เงินของคุณ " .. S(fmtMoney(nil, st.money)) .. " · กระสุน " .. S(st.ammo) .. " ลูก" .. (if own(nil, "popgun") then " · ลูกฉับโผง " .. S(st.shells) .. " นัด" else "") .. (if own(nil, "breaker") then " · ลูกปืนหักคอ " .. S(st.slugs) .. " นัด" else ""),
      name = "arms",
      start = at,
      items = { item(nil, "stick", ic(nil, "stick") .. "ไม้คมแฝก", W_.stick.price, "ฟาดแรงกว่าหมัด 2 เท่า ระยะไกลกว่า", function(_)
      R.dyn(st.weapons, "push", "stick")
      st.arm = "stick"
    end, "เลือกได้ดี ไม้นี้เหลาเองกับมือ", own(nil, "stick"), if own(nil, "stick") then "มีแล้ว" else nil), item(nil, "sling", ic(nil, "sling") .. "หนังสติ๊ก", W_.sling.price, "ยิ่งง้างนานยิ่งแรง ง้างสุดยิง 2 ทีจอด แถมกระสุน 5 ลูก · " .. (if G.touch then "กดปุ่มยิงค้างแล้วปล่อย" else "กดคลิกซ้ายค้างแล้วปล่อย"), function(_)
      R.dyn(st.weapons, "push", "sling")
      st.arm = "sling"
      st.ammo += 5
    end, "ง้างให้สุดแล้วค่อยปล่อยนะ", own(nil, "sling"), if own(nil, "sling") then "มีแล้ว" else nil), item(nil, "ammo", (if G.goods then "" else "🟤 ") .. "กระสุนหนังสติ๊ก " .. S(AM.pack) .. " ลูก", AM.price, if own(nil, "sling") then "มีอยู่ " .. S(st.ammo) .. " ลูก" else "ต้องมีหนังสติ๊กก่อนถึงจะยิงได้", function(_) st.ammo = math.min(AM.max, st.ammo + R.num(AM.pack)) end, "ดินเผาอย่างดี ลูกกลมทุกลูก", (st.ammo or nan) >= (AM.max or nan)), item(nil, "popgun", ic(nil, "popgun") .. "ฉับโผงยักษ์", W_.popgun.price, "ของเด็ดประจำร้าน นัดเดียวจอด เข้าหัวแรง ×2 · " .. (if G.touch then "กดปุ่มยิงได้เลย" else "คลิกซ้ายยิงได้เลย"), function(_)
      R.dyn(st.weapons, "push", "popgun")
      st.arm = "popgun"
    end, "ไผ่ลำนี้คัดมาอย่างดี เล็งให้แม่นนะ", own(nil, "popgun"), if own(nil, "popgun") then "มีแล้ว" else nil), item(nil, "shell", (if G.goods then "" else "🟢 ") .. "ลูกฉับโผง " .. S(W_.popgun.pack) .. " นัด", W_.popgun.shell, if own(nil, "popgun") then "มีอยู่ " .. S(st.shells) .. " นัด" else "ต้องมีฉับโผงยักษ์ก่อนถึงจะยิงได้", function(_) st.shells = math.min(W_.popgun.max, st.shells + R.num(W_.popgun.pack)) end, if on then "ห้าสิบบาทสิบนัด พกได้แค่นี้แหละ" else "ร้อยนึงสามนัด ไม่มีลดกว่านี้แล้วนะ", (st.shells or nan) >= (W_.popgun.max or nan)), if T(G.net) then R.merge(item(nil, "breaker", ic(nil, "breaker") .. "ปืนหักคอ", 0, BREAKER .. " · ซื้อด้วย Robux เท่านั้น ซื้อครั้งเดียวอยู่ตลอด", function(_)

    end, "", own(nil, "breaker"), if own(nil, "breaker") then "มีแล้ว" else if T(G.net:robux()) then S(G.net:robux()) .. " R$" else "Robux"), {
      onSelect = function(_)
      G.net:buy()
      return true
    end
    }) else item(nil, "breaker", ic(nil, "breaker") .. "ปืนหักคอ", W_.breaker.price, BREAKER, function(_)
      R.dyn(st.weapons, "push", "breaker")
      st.arm = "breaker"
    end, "หักคอ ใส่ลูก สับกลับ แล้วยิงเลย", own(nil, "breaker"), if own(nil, "breaker") then "มีแล้ว" else nil), (item(nil, "slug", (if G.goods then "" else "🟠 ") .. "ลูกปืนหักคอ " .. S(W_.breaker.pack) .. " นัด", W_.breaker.shell, if own(nil, "breaker") then "มีอยู่ " .. S(st.slugs) .. " นัด · นัดนึงมี " .. S(W_.breaker.seeds) .. " เม็ด" else "ต้องมีปืนหักคอก่อนถึงจะยิงได้", function(_) st.slugs = math.min(W_.breaker.max, st.slugs + R.num(W_.breaker.pack)) end, if on then "เจ็ดสิบห้าบาทห้านัด เม็ดมะค่าคัดพิเศษนะ" else "ร้อยยี่สิบห้าได้สามนัด เม็ดมะค่าคัดพิเศษนะ", (st.slugs or nan) >= (W_.breaker.max or nan))) }
    })
  end
  R.getters(Arms, { "owned" })
  E.Arms = Arms
end
