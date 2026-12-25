-- Made from the web game's src/game/sports.js by roblox/tools/build.mjs. Change that file, not this one.
--!nocheck
--!nolint
return function(R, M, W)
local E = M["game/sports"]
local len, ix, T, S, add, iter, nan = R.len, R.ix, R.T, R.S, R.add, R.iter, 0 / 0
local function round(x) return math.floor(x + 0.5) end
local function trunc(x) return x < 0 and math.ceil(x) or math.floor(x) end
local function hypot(a, b) return math.sqrt(a * a + b * b) end
local random = R.random
  local THREE = M["lib/three"]
  local litMat = M["lib/builder"].litMat
  local G = M["core/game"].G
  local clamp = M["core/util"].clamp
  local CP = M["world/campus"].P
  local function ballTexture(self, kind)
    local c = W.document:createElement("canvas")
    c.width = 128
    c.height = 64
    local g = c:getContext("2d")
    if kind == "foot" then
      g.fillStyle = "#fff"
      g:fillRect(0, 0, 128, 64)
      g.fillStyle = "#111"
      do
        for i = 0, 5 do
          do
            for j = 0, 2 do
              local x = i * 22 + j % 2 * 11
              local y = 10 + j * 22
              g:beginPath()
              do
                for k = 0, 4 do
                  local a = k / 5 * math.pi * 2
                  g:lineTo(x + math.cos(a) * 6, y + math.sin(a) * 6)
                end
              end
              R.fill(g)
            end
          end
        end
      end
    elseif kind == "volley" then
      g.fillStyle = "#f4f1e6"
      g:fillRect(0, 0, 128, 64)
      do
        for i = 0, 3 do
          g.fillStyle = if i % 2 ~= 0 then "#1f55b8" else "#f2c21e"
          g:beginPath()
          g:moveTo(i * 32, 0)
          g:quadraticCurveTo(i * 32 + 14, 32, i * 32, 64)
          g:lineTo(i * 32 + 15, 64)
          g:quadraticCurveTo(i * 32 + 29, 32, i * 32 + 15, 0)
          R.fill(g)
        end
      end
      g.strokeStyle = "rgba(20,30,50,.5)"
      g.lineWidth = 1
      do
        for i = 0, 7 do
          g:beginPath()
          g:moveTo(i * 16, 0)
          g:quadraticCurveTo(i * 16 + 14, 32, i * 16, 64)
          g:stroke()
        end
      end
    else
      g.fillStyle = "#e8742a"
      g:fillRect(0, 0, 128, 64)
      g.strokeStyle = "#2a1408"
      g.lineWidth = 2
      g:beginPath()
      g:moveTo(0, 32)
      g:lineTo(128, 32)
      g:moveTo(32, 0)
      g:lineTo(32, 64)
      g:moveTo(96, 0)
      g:lineTo(96, 64)
      g:stroke()
    end
    local t = THREE.CanvasTexture.new(c)
    t.colorSpace = THREE.SRGBColorSpace
    return t
  end
  local Ball = R.class("Ball")
  Ball.constructor = function(self, scene, kind, x, y, z)
    self.kind = kind
    self.r = if kind == "foot" then 0.11 else if kind == "volley" then 0.105 else 0.12
    self.mesh = THREE.Mesh.new(THREE.SphereGeometry.new(self.r, 16, 10), litMat(nil, { map = ballTexture(nil, kind) }))
    self.mesh.castShadow = true
    scene:add(self.mesh)
    self.pos = THREE.Vector3.new(x, y, z)
    self.home = self.pos:clone()
    self.vel = THREE.Vector3.new()
    self.held = false
    self.lastTouch = nil
  end
  Ball.reset = function(self)
    self.pos:copy(self.home)
    self.vel:set(0, 0, 0)
    self.held = false
  end
  local Sports = R.class("Sports")
  Sports.constructor = function(self, scene)
    self.scene = scene
    local fc = G.world.spots.fieldCenter
    self.football = Ball.new(scene, "foot", fc[1], 0.11, fc[3])
    self.basket = Ball.new(scene, "basket", CP.hoopCourt.x + 2, 0.12, CP.hoopCourt.z)
    local _t1 = G.world.spots.volley
    self.court = _t1
    local vc = _t1
    self.volley = Ball.new(scene, "volley", vc.x - 1.2, 0.14, vc.z + 5)
    self.balls = { self.football, self.basket, self.volley }
    self.goals = G.world.spots.goals
    self.hoops = G.world.spots.hoops
    self.lastGoalT = -10
    self.trackRot = CP.track.rot
    G.interact:provider(function(_, px, py, pz)
      local b = self.basket
      if T(b.held) or T(G.player.vehicle) then
        return nil
      end
      if hypot(b.pos.x - px, b.pos.z - pz) < 1.6 and math.abs(b.pos.y - py) < 1.5 then
        return { { x = b.pos.x, y = b.pos.y, z = b.pos.z, r = 1.6, any = true, label = "หยิบลูกบาส", run = function(_) return self:pickBasket() end } }
      end
      return nil
    end)
  end
  Sports.pickBasket = function(self)
    self.basket.held = true
    G.audio:bounce()
  end
  Sports.canUse = function(self, player)
    if T(self.basket.held) then
      return "shoot"
    end
    if self:reaches(player) then
      return if not player.onGround and self.volley.pos.y > player.pos.y + 1.45 then "spike" else "bump"
    end
    local b = self.football
    return if hypot(b.pos.x - player.pos.x, b.pos.z - player.pos.z) < 1.5 and math.abs(b.pos.y - player.pos.y) < 1 then "kick" else nil
  end
  Sports.tryKick = function(self, player)
    if T(self.basket.held) then
      self:shoot(player)
      return true
    end
    if self:reaches(player) then
      self:hitVolley(player)
      return true
    end
    local b = self.football
    local d = hypot(b.pos.x - player.pos.x, b.pos.z - player.pos.z)
    if d > 1.5 or math.abs(b.pos.y - player.pos.y) > 1 then
      return false
    end
    local yaw = if player.mode == "fp" then player.yaw else player.heading
    local pitch = if player.mode == "fp" then clamp(nil, player.pitch + 0.25, 0.05, 0.9) else 0.3
    local power = if T(player.sprinting) then 17 else 13
    b.vel:set(math.sin(yaw) * math.cos(pitch) * power, math.sin(pitch) * power, math.cos(yaw) * math.cos(pitch) * power)
    b.lastTouch = "player"
    G.audio:kick()
    G:emit("kick", b)
    return true
  end
  Sports.reaches = function(self, player)
    local b = self.volley
    local dy = b.pos.y - player.pos.y
    return not T(player.vehicle) and not T(player.seat) and hypot(b.pos.x - player.pos.x, b.pos.z - player.pos.z) < 1.55 and dy > -0.4 and dy < 2.75
  end
  Sports.lob = function(self, b, yaw, far, up)
    local vy = math.sqrt(2 * 9.8 * up)
    local t = (vy + math.sqrt(vy * vy + 2 * 9.8 * math.max(0.1, b.pos.y - 1))) / 9.8
    b.vel:set(math.sin(yaw) * far / t, vy, math.cos(yaw) * far / t)
  end
  Sports.hitVolley = function(self, player)
    local b = self.volley
    local fp = player.mode == "fp"
    local yaw = if fp then player.yaw else player.heading
    local up = if fp then clamp(nil, player.pitch, -0.3, 1.2) else 0.1
    local m = player.model
    local low = b.pos.y - G.physics:groundAt(b.pos.x, b.pos.z, b.pos.y + 0.2) < 0.4 and math.abs(b.vel.y) < 1.5
    if not player.onGround and b.pos.y > player.pos.y + 1.45 then
      local v = 15.5
      b.vel:set(math.sin(yaw) * v, -2.2 + up * 5, math.cos(yaw) * v)
      b.pos.y = math.max(b.pos.y, player.pos.y + 1.95)
      m.punch = { kind = "swing", side = 1, t = 0, dur = 0.42 }
      if not (T(G.audio:play("kick", 0.6, { rate = 1.35, at = b.pos }))) then
        G.audio:kick(b.pos)
      end
    else
      self:lob(b, yaw, if low then 0.9 else clamp(nil, 6.6 - math.max(0, up - 0.2) * 7.5, 0.5, 6.6), if low then 2.6 else 3)
      m.punch = { kind = "punch", side = 1, t = 0, dur = 0.3 }
      G.audio:bounce(b.pos, 0.8)
    end
    local c = self.court
    local _t2 = math.sign(player.pos.z - c.z)
    b.side = if (_t2 or 0) ~= 0 then _t2 else 1
    b.keep = if b.lastTouch == "player" and (b.air or 0) ~= 0 then (if (b.keep or 0) ~= 0 then b.keep else 1) + 1 else 1
    b.air = not low
    b.over = false
    b.lastTouch = "player"
    if (b.keep or nan) > 2 then
      G.hud:notify("🏐 เดาะต่อกัน <b>" .. S(b.keep) .. "</b> ครั้ง", "", 1.2)
    end
    G:emit("volley", b.keep)
  end
  Sports.landed = function(self, b)
    if not ((b.air or 0) ~= 0) then
      return
    end
    b.air = false
    local c = self.court
    local dx = b.pos.x - c.x
    local dz = b.pos.z - c.z
    if b.lastTouch ~= "player" or not T(b.over) or math.sign(dz) == b.side then
      return
    end
    if math.abs(dx) < c.hw + 0.1 and math.abs(dz) < c.hl + 0.1 then
      G.state.stats.volleys = (if (G.state.stats.volleys or 0) ~= 0 then G.state.stats.volleys else 0) + 1
      G.audio:success()
      G.audio:clap(0.5)
      G.hud:notify("🏐 ลงในเส้น! ได้แต้ม", "money", 2)
      G:emit("volleyPoint", b)
    elseif math.abs(dx) < 14 and math.abs(dz) < 18 then
      G.hud:notify("🏐 ออก!", "", 1.6)
    end
  end
  Sports.shoot = function(self, player)
    local b = self.basket
    b.held = false
    local h = self.hoops[1]
    if hypot(self.hoops[2][1] - player.pos.x, self.hoops[2][3] - player.pos.z) < hypot(h[1] - player.pos.x, h[3] - player.pos.z) then
      h = self.hoops[2]
    end
    local sx = b.pos.x
    local sy = b.pos.y
    local sz = b.pos.z
    local dx = h[1] - sx
    local dz = h[3] - sz
    local dist = hypot(dx, dz)
    local yaw = if player.mode == "fp" then player.yaw else player.heading
    local facing = (math.sin(yaw) * dx + math.cos(yaw) * dz) / (if (dist or 0) ~= 0 then dist else 1)
    local skill = 0.06 + dist * 0.025 + (1 - math.max(0, facing)) * 0.6
    local function err(_) return (random() - 0.5) * 2 * skill end
    local tF = 0.7 + dist * 0.06
    local tx = h[1] + err(nil)
    local tz = h[3] + err(nil)
    local ty = h[2] + 0.05 + err(nil) * 0.4
    b.vel:set((tx - sx) / tF, (ty - sy + 0.5 * 9.8 * tF * tF) / tF, (tz - sz) / tF)
    b.lastTouch = "player"
    b.shotFrom = dist
    G.audio:bounce()
    G:emit("shoot", b)
  end
  Sports.update = function(self, dt)
    local p = G.player
    for _, b in self.balls do
      if T(b.held) then
        local yaw = if p.mode == "fp" then p.yaw else p.heading
        b.pos:set(p.pos.x + math.sin(yaw) * 0.45, p.pos.y + 1.05 + math.sin(G.time * 8) * 0.03, p.pos.z + math.cos(yaw) * 0.45)
        b.vel:set(0, 0, 0)
        if T(p.vehicle) or hypot(b.pos.x - CP.hoopCourt.x, b.pos.z - CP.hoopCourt.z) > 40 then
          b.held = false
        end
      else
        self:simulate(b, dt)
      end
      b.mesh.position:copy(b.pos)
      b.mesh.rotation.x += b.vel.z * (dt or nan) / b.r
      b.mesh.rotation.z -= b.vel.x * (dt or nan) / b.r
    end
  end
  Sports.simulate = function(self, b, dt)
    local steps = math.max(2, math.ceil((dt or nan) * 120))
    local h = (dt or nan) / steps
    do
      for s = 0, math.ceil(steps) - 1 do
        local prevY = b.pos.y
        b.vel.y -= 9.8 * h
        b.pos:addScaledVector(b.vel, h)
        local g = G.physics:groundAt(b.pos.x, b.pos.z, b.pos.y + 0.2) + b.r
        if b.pos.y < g then
          b.pos.y = g
          if b.kind == "volley" then
            self:landed(b)
          end
          if b.vel.y < -1.2 then
            b.vel.y = -b.vel.y * (if b.kind == "basket" then 0.72 else if b.kind == "volley" then 0.62 else 0.5)
            G.audio:bounce(b.pos, if b.kind == "basket" then 1 else 0.45)
          else
            b.vel.y = 0
          end
          local f = math.pow(if b.kind == "basket" then 0.4 else 0.55, h)
          b.vel.x *= f
          b.vel.z *= f
        end
        local before = { x = b.pos.x, z = b.pos.z }
        local n = G.physics:resolveCircle(b.pos, b.r, b.pos.y - b.r, b.pos.y + b.r, 1)
        if (n and n ~= 0) and G.physics.lastNormal then
          local nx = G.physics.lastNormal.x
          local nz = G.physics.lastNormal.z
          local vn = b.vel.x * nx + b.vel.z * nz
          local k = if G.physics.lastNormal.collider.tag == "net" then 1.12 else 1.6
          if vn < 0 then
            b.vel.x -= k * vn * nx
            b.vel.z -= k * vn * nz
          end
        end
        if b.kind == "volley" and (b.air or 0) ~= 0 then
          local c = self.court
          if math.sign(b.pos.z - c.z) ~= b.side and math.abs(b.pos.x - c.x) < c.hw + 1.2 and not T(b.over) then
            b.over = math.abs(b.pos.z - c.z) > 0.12 and b.pos.y > 0.2
          end
        end
        if b.kind == "basket" then
          for _, h_ in iter(self.hoops) do
            if (prevY or nan) >= (h_[2] or nan) and b.pos.y < (h_[2] or nan) and hypot(b.pos.x - h_[1], b.pos.z - h_[3]) < 0.24 and b.vel.y < 0 then
              G:emit("hoop", if (b.shotFrom or 0) ~= 0 then b.shotFrom else 0)
              G.state.stats.hoops += 1
              G.audio:success()
              G.audio:clap(0.7)
              G.hud:notify(if (b.shotFrom or nan) > 6.75 then "🏀 3 คะแนน!" else "🏀 ลงห่วง!", "money", 2)
              b.vel.x *= 0.2
              b.vel.z *= 0.2
            elseif math.abs(b.pos.y - h_[2]) < 0.08 then
              local d = hypot(b.pos.x - h_[1], b.pos.z - h_[3])
              if d > 0.2 and d < 0.3 then
                b.vel.x = -b.vel.x * 0.5 + (random() - 0.5)
                b.vel.z = -b.vel.z * 0.5 + (random() - 0.5)
                b.vel.y = math.abs(b.vel.y) * 0.4
                G.audio:bounce(b.pos, 0.7)
              end
            end
          end
        end
      end
    end
    local p = G.player
    if not T(p.vehicle) and b.pos.y < p.pos.y + 0.6 then
      local dx = b.pos.x - p.pos.x
      local dz = b.pos.z - p.pos.z
      local d = hypot(dx, dz)
      if d < 0.42 and d > 0.001 then
        local pv = hypot(p.vel.x, p.vel.z)
        b.pos.x = p.pos.x + dx / d * 0.42
        b.pos.z = p.pos.z + dz / d * 0.42
        b.vel.x = dx / d * (pv + 0.8) * 1.15
        b.vel.z = dz / d * (pv + 0.8) * 1.15
        b.lastTouch = "player"
      end
    end
    if b.kind == "foot" and G.npcs then
      for _, n in G.npcs.list do
        if not n.present or n.state == "fall" or n.state == "sit" then
          continue
        end
        local dx = b.pos.x - n.pos.x
        local dz = b.pos.z - n.pos.z
        if math.abs(dx) < 0.6 and math.abs(dz) < 0.6 and b.pos.y - n.pos.y < 0.6 and hypot(b.vel.x, b.vel.z) < 6 then
          local g = self.goals[(if random() < 0.5 then 0 else 1) + 1]
          local ax = g[1] - b.pos.x
          local az = g[3] - b.pos.z
          local _t3 = hypot(ax, az)
          local L = if (_t3 or 0) ~= 0 then _t3 else 1
          local sp = 7 + random() * 6
          b.vel:set(ax / L * sp + (random() - 0.5) * 4, random() * 3, az / L * sp + (random() - 0.5) * 4)
          b.lastTouch = n
          G.audio:kick(b.pos)
          if n.pos:distanceTo(p.pos) < 25 and random() < 0.3 then
            n:say(if random() < 0.5 then "ส่งมา ๆ!" else "ยิงเลยหู!")
          end
        end
      end
    end
    if b.kind == "volley" and b.vel.y < 0 and b.pos.y < 3 and G.npcs then
      for _, n in G.npcs.list do
        if not n.present or not R.includes(({ "idle", "pause", "walk" }), n.state) or n.scripted then
          continue
        end
        local dx = b.pos.x - n.pos.x
        local dz = b.pos.z - n.pos.z
        local dy = b.pos.y - n.pos.y
        if math.abs(dx) > 1.1 or math.abs(dz) > 1.1 or dy < 0.7 or dy > 2.1 then
          continue
        end
        local back = hypot(p.pos.x - n.pos.x, p.pos.z - n.pos.z)
        local to = if back < 16 and not T(p.vehicle) then { p.pos.x, p.pos.z } else { self.court.x, self.court.z - math.sign(n.pos.z - self.court.z) * 5 }
        local yaw = math.atan2(to[1] - b.pos.x, to[2] - b.pos.z) + (random() - 0.5) * 0.12
        self:lob(b, yaw, math.max(1, hypot(to[1] - b.pos.x, to[2] - b.pos.z) - 0.4), 3)
        n.heading = yaw
        n.model.punch = { kind = "punch", side = 1, t = 0, dur = 0.3 }
        b.lastTouch = n
        b.air = false
        b.keep = 0
        G.audio:bounce(b.pos, 0.8)
        if back < 16 and random() < 0.4 then
          n:say(({ "รับนะ!", "เอ้า สวน!", "ลูกนี้ของเธอ!" })[math.floor(random() * 3) + 1])
        end
        break
      end
    end
    if b.kind == "foot" and G.time - self.lastGoalT > 3 then
      do
        for i = 0, 1 do
          local g = self.goals[i + 1]
          local c = math.cos(self.trackRot)
          local s = math.sin(self.trackRot)
          local dx = b.pos.x - g[1]
          local dz = b.pos.z - g[3]
          local lx = dx * c - dz * s
          local lz = dx * s + dz * c
          local inward = if i == 0 then lx else -lx
          if inward > 0.05 and inward < 1.3 and math.abs(lz) < 2.45 and b.pos.y - G.terrain:h(b.pos.x, b.pos.z) < 2.1 then
            self.lastGoalT = G.time
            b.vel:multiplyScalar(0.2)
            G:emit("goal", i, b.lastTouch)
            if b.lastTouch == "player" then
              G.state.stats.goals += 1
              G.hud:banner("โกล!!!", "ยิงประตูได้!", { time = 2 })
              G.audio:success()
              G.audio:cheer()
            end
            W.setTimeout(nil, function(_)
              if not G.missions.active or G.missions.active.def.id ~= "penalty" then
                local fc = G.world.spots.fieldCenter
                b.pos:set(fc[1], G.physics:footing(fc[1], 0, fc[3]) + 0.3, fc[3])
                b.vel:set(0, 0, 0)
              end
            end, 2500)
          end
        end
      end
    end
    if b.pos.y < G.terrain:h(b.pos.x, b.pos.z) - 3 or b.pos:distanceTo(b.home) > (if b.kind == "volley" then 45 else 120) then
      b:reset()
    end
  end
  E.Sports = Sports
end
