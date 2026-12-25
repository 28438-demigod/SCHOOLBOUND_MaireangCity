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
  local litMat = M["lib/builder"].litMat
  local glowTex = M["entities/models"].glowTex
  local saveGame = M["game/state"].saveGame
  local FALL = 5
  local d3 = THREE.Vector3.new()
  local cast = THREE.Vector3.new()
  local Arms = R.class("Arms")
  Arms.constructor = function(self, scene)
    local geo = THREE.SphereGeometry.new(0.03, 10, 8)
    local mat = THREE.MeshStandardMaterial.new({ color = 11035194, roughness = 0.9 })
    self.clay = mat
    self.fruit = litMat(nil, { color = 7313972 }, { roughness = 0.6 })
    self.shots = R.A_from({ length = 16 }, function(_)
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
  Arms.get_owned = function(self) return R.join_(false, "fist", true, R.filter(({ "stick", "sling", "popgun" }), function(_, k) return R.includes(G.state.weapons, k) end)) end
  Arms.inHand = function(self)
    local p = G.player
    local k = G.state.arm
    return if k ~= "fist" and R.includes(G.state.weapons, k) and not T(p.vehicle) and not T(p.seat) and not ((p.down or 0) ~= 0) and not p.climb and not p.dismount and not ((p.roll or 0) ~= 0) and not (T(G.bout) and G.bout.on) and not G.cutCam then k else "fist"
  end
  Arms.use = function(self, k)
    G.state.arm = k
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
    local s = R.find(self.shots, function(_, q) return not q.on end) or self.shots[1]
    s.on = true
    s.by = by
    s.to = target
    s.t = 0
    s.dmg = dmg
    s.kind = kind
    s.head = head
    s.pull = pull
    s.missed = nil
    s.m.material = if kind == "popgun" then self.fruit else self.clay
    s.m.scale:setScalar(if kind == "popgun" then 1.5 else 1)
    s.pos:set(from[1], from[2], from[3])
    d3:set(to[1] - from[1], to[2] - from[2], to[3] - from[3])
    local _t3 = d3:length()
    local d = if (_t3 or 0) ~= 0 then _t3 else 1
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
    local near = if by then clamp(nil, 1 - by.pos:distanceTo(G.player.pos) / 25, 0.2, 1) else 1
    if kind == "popgun" then
      R.dyn(G.audio, "pop", near)
      self:puff(from[1] + d3.x * 0.35, from[2] + d3.y * 0.35, from[3] + d3.z * 0.35)
      return s
    end
    G.audio:sling(near)
    return s
  end
  Arms.shoot = function(self, draw, kind)
    if kind == nil then
      kind = "sling"
    end
    local p = G.player
    local cam = G.camera
    local k = clamp(nil, draw, 0.3, 1)
    local big = kind == "popgun"
    local _t4 = WEAPONS[kind].load
    G.state[ix(_t4)] -= 1
    cam:getWorldDirection(cast)
    local sx = -math.cos(p.yaw) * (-0.12)
    local sz = math.sin(p.yaw) * (-0.12)
    local from = { p.pos.x + math.sin(p.yaw) * 0.4 + sx, p.pos.y + (if p.crouching then 0.9 else 1.46), p.pos.z + math.cos(p.yaw) * 0.4 + sz }
    local far = math.max(4, G.physics:raycast(cam.position.x, cam.position.y, cam.position.z, cast.x, cast.y, cast.z, 70, false))
    local to = { cam.position.x + cast.x * far, cam.position.y + cast.y * far, cam.position.z + cast.z * far }
    local cone = if G.input.lastDevice == "kbm" and not G.touch then 0.045 else 0.13
    local speed = if big then 52 else 24 + 22 * k
    local target = self:near(cam.position, cast, cone)
    local ride = if (target and target ~= 0) then nil else self:nearRide(cam.position, cast, cone)
    local head = false
    if (target and target ~= 0) then
      local _t6 = hypot(target.pos.x - cam.position.x, target.pos.z - cam.position.z)
      local _t5 = hypot(cast.x, cast.z)
      local d = _t6 / (if (_t5 or 0) ~= 0 then _t5 else 1)
      head = big and cam.position.y + cast.y * d > self:headY(target)
      to = if head then { self:skull(target) } else { self:chest(target) }
    elseif ride then
      local fx, fz = ride:forward()
      local t = 0
      do
        for i = 0, 2 do
          to = { ride.pos.x + fx * ride.speed * t, ride.pos.y + 1.15, ride.pos.z + fz * ride.speed * t }
          t = R.hypot(to[1] - from[1], to[2] - from[2], to[3] - from[3]) / speed
        end
      end
    end
    self:fire(nil, from, to, if (target and target ~= 0) or ride then 0 else 0.004, { speed = speed, target = target, kind = kind, head = head, pull = clamp(nil, (k - 0.35) / 0.65, 0, 1) })
    G.state.stats.shots = (if (G.state.stats.shots or 0) ~= 0 then G.state.stats.shots else 0) + 1
    p.shake = math.min(1, p.shake + (if big then 0.22 else 0.08))
  end
  Arms.headY = function(self, n) return n.pos.y + (if n.state == "sit" then 1.08 else n.model.H * 0.855) end
  Arms.skull = function(self, n) return n.pos.x, n.pos.y + (if n.state == "sit" then 1.2 else n.model.H * 0.93), n.pos.z end
  Arms.chest = function(self, n) return n.pos.x, n.pos.y + (if n.state == "sit" then 0.95 else n.model.H * 0.72), n.pos.z end
  Arms.near = function(self, o, dir, cone)
    local best = nil
    local ba = cone
    for _, n in G.npcs.list do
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
    for _, v in G.vehicles.list do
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
    local r = R.find(self.rounds, function(_, q) return not q.on end) or self.rounds[1]
    local t = d / 95
    local _t7 = if T(v) then { v:forward() } else { 0, 0 }
    local fx, fz = _t7[1], _t7[2]
    local vx = if T(v) then fx * v.speed else p.vel.x
    local vz = if T(v) then fz * v.speed else p.vel.z
    local run = clamp(nil, hypot(vx, vz) / 5.5, 0, 1)
    r.hit = random() < R.num(spec.hit) * (1 - 0.6 * run) * (1 - 0.65 * clamp(nil, (d - 7) / 32, 0, 1)) * (if p.crouching then 0.75 else 1)
    local to = { at.x + vx * t, at.y + (if T(v) then 1 else if p.crouching then 0.7 else 1.15) + (random() - 0.5) * 0.3, at.z + vz * t }
    if not ((r.hit or 0) ~= 0) then
      local s = (if random() < 0.5 then -1 else 1) * (0.55 + random() * 1.1)
      local dx = to[1] - from[1]
      local dz = to[3] - from[3]
      local _t8 = hypot(dx, dz)
      local l = if (_t8 or 0) ~= 0 then _t8 else 1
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
    local f = R.find(self.flashes, function(_, q) return not T(q.m.visible) end) or self.flashes[1]
    f.m.position:copy(r.pos)
    f.m.scale:setScalar((if spec.big then 0.75 else 0.5) * (0.8 + random() * 0.5))
    f.m.visible = true
    f.t = 0.05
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
        local _t9 = f.t - dt
        f.t = _t9
        if _t9 <= 0 then
          f.m.visible = false
        end
      end
    end
    for _, f in self.puffs do
      if T(f.m.visible) then
        f.m.quaternion:copy(cam.quaternion)
        f.m.scale:setScalar(0.18 + (0.3 - f.t) * 1.3)
        f.m.material.opacity = f.t * 2
        local _t10 = f.t - dt
        f.t = _t10
        if _t10 <= 0 then
          f.m.visible = false
        end
      end
    end
    for _, r in self.rounds do
      if not r.on then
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
        continue
      end
      if not ((r.near or 0) ~= 0) and self:along(r, u.x, u.y, u.z, len_, p.pos.x, p.pos.y, p.pos.y + 2.2, p.pos.z, 1.5) >= 0 then
        r.near = true
        if random() < 0.5 then
          G.audio:whizz()
        end
      end
      r.pos:addScaledVector(u, len_)
      if len_ < step - 0.001 or r.pos.y < (G.terrain:h(r.pos.x, r.pos.z) or nan) or (r.t or nan) > 0.9 then
        r.m.visible = false
        r.on = false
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
    local _t11 = u.x * u.x + u.z * u.z
    local l2 = if (_t11 or 0) ~= 0 then _t11 else 0.000001
    local best = math.huge
    self.car = nil
    for _, v in G.vehicles.list do
      if not T(v.spec.car) or v == G.player.vehicle or math.abs(v.pos.x - r.pos.x) > 12 or math.abs(v.pos.z - r.pos.z) > 12 then
        continue
      end
      for _, _t12 in { G.vehicles:circles(v) } do
        local cx, cz = _t12[1], _t12[2]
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
  Arms.update = function(self, dt)
    self:flyRounds(dt)
    for _, s in iter(self.shots) do
      if not s.on then
        continue
      end
      s.t += dt
      if T(s.to) and s.to.present and s.to.state ~= "fall" then
        local _t13 = if T(s.head) then { self:skull(s.to) } else { self:chest(s.to) }
        local x, y, z = _t13[1], _t13[2], _t13[3]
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
      local hit = if (s.by or 0) ~= 0 then self:atPlayer(s, ux, uy, uz, wall) else self:atPeople(s, ux, uy, uz, wall)
      if hit then
        self:stop(s)
        continue
      end
      s.pos.x += ux * wall
      s.pos.y += uy * wall
      s.pos.z += uz * wall
      if wall < step - 0.0001 or s.pos.y < (G.terrain:h(s.pos.x, s.pos.z) or nan) or (s.t or nan) > 3 then
        if (s.t or nan) < 3 then
          G.audio:chip(s.pos, not not (metal and metal ~= ""))
        end
        if (metal and metal ~= "") then
          G.vehicles.wrecks:shot(metal, s.kind, s.pos.x, s.pos.z, s.pos.y - metal.pos.y)
        end
        self:stop(s)
      end
    end
  end
  Arms.stop = function(self, s)
    s.on = false
    s.m.visible = false
    s.to = nil
    s.by = nil
  end
  Arms.along = function(self, s, ux, uy, uz, len_, x, y0, y1, z, r)
    local _t14 = ux * ux + uz * uz
    local l2 = if (_t14 or 0) ~= 0 then _t14 else 0.000001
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
    if not (T(G.bout) and G.bout.on) then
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
    local _t15 = hypot(ux, uz)
    local l = if (_t15 or 0) ~= 0 then _t15 else 1
    for _, n in G.npcs.list do
      if not n.present or n.state == "fall" or n == s.missed or math.abs(n.pos.x - s.pos.x) > 3 or math.abs(n.pos.z - s.pos.z) > 3 then
        continue
      end
      local t = self:along(s, ux, uy, uz, len_, n.pos.x, n.pos.y, n.pos.y + (if n.state == "sit" then 1.3 else n.model.H + 0.03), n.pos.z, 0.3)
      if (t or nan) >= 0 and (t or nan) < bt then
        bt = t
        best = n
      end
    end
    if best and G.npcs:evades(best, if T(s.kind) then s.kind else "sling", ux / l, uz / l) then
      if best.def.evade == "block" then
        return true
      end
      s.missed = best
      return false
    end
    if best then
      local head = s.kind == "popgun" and (if s.to == best then s.head else s.pos.y + uy * bt > self:headY(best))
      if T(head) then
        G.hud:notify("🎯 เข้าหัว! แรง ×2", "money", 1.4)
        G.audio:tone(1250, 0.08, { vol = 0.14, type = "triangle" })
      end
      G.npcs:land(G.player, best, if T(s.kind) then s.kind else "sling", ux / l, uz / l, if T(head) then WEAPONS.popgun.head else 1, s.pull)
      return true
    end
    local v = G.vehicles:riderAt(s.pos.x - ux * 0.5, s.pos.y - 1.1, s.pos.z - uz * 0.5, ux / l, uz / l, len_ + 1.4, 0)
    if v and self:along(s, ux, uy, uz, len_, v.pos.x, v.pos.y + 0.5, v.pos.y + 1.75, v.pos.z, 0.55) >= 0 then
      local W_ = WEAPONS[if T(s.kind) then s.kind else "sling"]
      G.npcs:hitRider(v, ux / l, uz / l, 3, if T(W_.full) then lerp(nil, W_.life, W_.full.life, s.pull) else W_.life)
      return true
    end
    return false
  end
  Arms.shop = function(self, n)
    local st = G.state
    local function own(_, k) return R.includes(st.weapons, k) end
    local W_ = WEAPONS
    local function buy(_, k, price, run, line)
      return function(_)
        st.money -= price
        run(nil)
        G.audio:cash()
        saveGame(nil, st)
        n.talkT = 3
        n:say(line)
        G.hud:subtitle(n.name, line, 2.6)
        W.setTimeout(nil, function(_)
          if not T(G.ui.modal) and n.present and n.state ~= "brawl" and n.pos:distanceTo(G.player.pos) < 4 and (k == "ammo" or k == "shell") then
            self:shop(n)
          end
        end, 0)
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
    G.ui:menu({
      title = "พีคุง & ไข่ด้วง คลองไชย",
      sub = "เงินของคุณ " .. S(fmtMoney(nil, st.money)) .. " · กระสุน " .. S(st.ammo) .. " ลูก" .. (if own(nil, "popgun") then " · ลูกฉับโผง " .. S(st.shells) .. " นัด" else ""),
      name = "arms",
      items = { item(nil, "stick", S(W_.stick.icon) .. " ไม้คมแฝก", W_.stick.price, "ฟาดแรงกว่าหมัด 2 เท่า ระยะไกลกว่า", function(_)
      R.dyn(st.weapons, "push", "stick")
      st.arm = "stick"
    end, "เลือกได้ดี ไม้นี้เหลาเองกับมือ", own(nil, "stick"), if own(nil, "stick") then "มีแล้ว" else nil), item(nil, "sling", S(W_.sling.icon) .. " หนังสติ๊ก", W_.sling.price, "ยิ่งง้างนานยิ่งแรง ง้างสุดยิง 2 ทีจอด แถมกระสุน 5 ลูก · " .. (if G.touch then "กดปุ่มยิงค้างแล้วปล่อย" else "กดคลิกซ้ายค้างแล้วปล่อย"), function(_)
      R.dyn(st.weapons, "push", "sling")
      st.arm = "sling"
      st.ammo += 5
    end, "ง้างให้สุดแล้วค่อยปล่อยนะ", own(nil, "sling"), if own(nil, "sling") then "มีแล้ว" else nil), item(nil, "ammo", "🟤 กระสุนหนังสติ๊ก " .. S(AMMO.pack) .. " ลูก", AMMO.price, if own(nil, "sling") then "มีอยู่ " .. S(st.ammo) .. " ลูก" else "ต้องมีหนังสติ๊กก่อนถึงจะยิงได้", function(_) st.ammo = math.min(AMMO.max, st.ammo + R.num(AMMO.pack)) end, "ดินเผาอย่างดี ลูกกลมทุกลูก", (st.ammo or nan) >= (AMMO.max or nan)), item(nil, "popgun", S(W_.popgun.icon) .. " ฉับโผงยักษ์", W_.popgun.price, "ของเด็ดประจำร้าน สองนัดจอด เข้าหัวแรง ×2 · " .. (if G.touch then "กดปุ่มยิงได้เลย" else "คลิกซ้ายยิงได้เลย"), function(_)
      R.dyn(st.weapons, "push", "popgun")
      st.arm = "popgun"
    end, "ไผ่ลำนี้คัดมาอย่างดี เล็งให้แม่นนะ", own(nil, "popgun"), if own(nil, "popgun") then "มีแล้ว" else nil), (item(nil, "shell", "🟢 ลูกฉับโผง 1 นัด", W_.popgun.shell, if own(nil, "popgun") then "มีอยู่ " .. S(st.shells) .. " นัด" else "ต้องมีฉับโผงยักษ์ก่อนถึงจะยิงได้", function(_) st.shells = math.min(W_.popgun.max, st.shells + 1) end, "นัดละห้าสิบ ไม่มีลดนะ", (st.shells or nan) >= (W_.popgun.max or nan))) }
    })
  end
  E.Arms = Arms
end
