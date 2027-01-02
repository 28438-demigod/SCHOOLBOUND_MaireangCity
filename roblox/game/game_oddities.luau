-- Made from the web game's src/game/oddities.js by roblox/tools/build.mjs. Change that file, not this one.
--!nocheck
--!nolint
return function(R, M, W)
local E = M["game/oddities"]
local len, ix, T, S, add, iter, nan = R.len, R.ix, R.T, R.S, R.add, R.iter, 0 / 0
local function round(x) return math.floor(x + 0.5) end
local function trunc(x) return x < 0 and math.ceil(x) or math.floor(x) end
local function hypot(a, b) return math.sqrt(a * a + b * b) end
local random = R.random
  local THREE = M["lib/three"]
  local G = M["core/game"].G
  local clamp = M["core/util"].clamp
  local litMat = M["lib/builder"].litMat
  local smokeTex = M["entities/models"].smokeTex
  local SKIN = M["lib/face"].SKIN
  local TONES = R.ord({ light = "โทนอ่อน", tan = "โทนกลาง", brown = "โทนเข้ม", dark = "โทนเข้มที่สุด" }, "light|tan|brown|dark")
  local BLESS = { "เจริญพร โยม ตั้งใจเรียนเข้านะ", "ใจเย็นไว้นะโยม โกรธเมื่อไหร่ นับหนึ่งถึงสิบก่อน", "ทำดีได้ดี โยม ครูบาอาจารย์เขาหวังดีทั้งนั้น", "มีสติทุกก้าวนะโยม โดยเฉพาะตอนขี่มอเตอร์ไซค์" }
  local LEN = 8
  local SPEED = 0.95
  local DROPS = 26
  local WET = 3.4
  local Oddities = R.class("Oddities")
  Oddities.constructor = function(self, scene)
    self.monk = G.npcs:get("luangpor")
    self.dancer = G.npcs:get("moon")
    self.moonU = 0
    self.dir = 1
    self.spin = 0
    self.still = 0
    local _t1 = G.world.spots.comp
    self.comp = _t1
    local c = _t1
    self.fan = THREE.Group.new()
    local blade = litMat(nil, { color = 3817285 }, { roughness = 0.6 })
    do
      for i = 0, 2 do
        local m_ = THREE.Mesh.new(THREE.BoxGeometry.new(0.3, 0.07, 0.012), blade)
        m_.rotation.z = i * math.pi / 3
        self.fan:add(m_)
      end
    end
    self.fan.position:set(R.unpack(c.fan))
    self.fan.rotation.order = "YXZ"
    self.fan.rotation.y = c.h + math.pi
    scene:add(self.fan)
    self.fanV = 14
    self.broken = -1
    self.drops = THREE.InstancedMesh.new(THREE.SphereGeometry.new(0.016, 6, 5), THREE.MeshBasicMaterial.new({ color = 15917690, transparent = true, opacity = 0.85 }), DROPS)
    self.drops.frustumCulled = false
    self.drops.visible = false
    scene:add(self.drops)
    local map = smokeTex(nil)
    self.steam = R.A_from({ length = 7 }, function(_)
      local s = THREE.Sprite.new(THREE.SpriteMaterial.new({ map = map, color = 16777215, transparent = true, depthWrite = false, opacity = 0 }))
      s.visible = false
      scene:add(s)
      return s
    end)
    self.act = nil
    self.wai = nil
    local I = G.interact
    local function free(_)
      local p = G.player
      return not self.act and not ((self.wai or 0) ~= 0) and not T(p.seat) and not T(p.vehicle) and not ((p.down or 0) ~= 0) and not ((G.conduct.busy or 0) ~= 0) and not G.missions.active
    end
    I:add({
      x = R.index(c.at, 0),
      y = R.index(c.at, 1),
      z = R.index(c.at, 2),
      r = 1.3,
      dy = 1,
      any = true,
      priority = 2,
      label = "ฉี่ใส่คอมแอร์",
      when = function(_) return free(nil) and not ((G.conduct.stars or 0) ~= 0) and self.broken ~= G.clock.day end,
      run = function(_) return self:pee() end
    })
    local m = G.world.spots.monk
    I:add({
      x = R.index(m.before, 0),
      y = R.index(m.before, 1),
      z = R.index(m.before, 2),
      r = 1.9,
      dy = 1.2,
      any = true,
      priority = 3,
      label = "ไหว้หลวงพ่อ",
      when = function(_) return free(nil) and not not T(self.monk) and self.monk.present end,
      run = function(_) return self:bow() end
    })
  end
  Oddities.bow = function(self)
    local p = G.player
    local n = self.monk
    local C_ = G.conduct
    local day = G.clock.day
    local _t2 = math.atan2(n.pos.x - p.pos.x, n.pos.z - p.pos.z)
    p.yaw = _t2
    p.heading = _t2
    p.control = false
    p.vel:set(0, 0, 0)
    p.model:set("wai", true)
    self.wai = {
      t = 0,
      done = false,
      health = p.health,
      run = function(_)
      local line = BLESS[math.floor(random() * #BLESS) + 1]
      n:say(line, 3.5)
      G.hud:subtitle(n.name, line, 3.5)
      if G.state.monkDay == day then
        return
      end
      G.state.monkDay = day
      G.audio:success()
      if (C_.stars or nan) > 0 and (C_.stars or nan) <= 3 then
        C_:mercy()
      else
        C_.merit = day
      end
    end
    }
  end
  Oddities.stopped = function(self, a)
    local p = G.player
    local _t3 = (p.health or nan) < a.health - 0.5 or p.down
    return if (_t3 or 0) ~= 0 then _t3 else G.conduct.busy
  end
  Oddities.give = function(self, mode)
    local p = G.player
    p.model:set(mode, false)
    if not ((G.conduct.busy or 0) ~= 0) then
      p.control = true
    end
  end
  Oddities.dance = function(self, n, dt)
    if n.state ~= "idle" or n.goalKey ~= "stay:post" or not n.present then
      n.model:set("moon", false)
      self.on = false
      return 0
    end
    if n.heed or (n.talkT or nan) > 0 then
      n.model:set("moon", false)
      return 0
    end
    local x, z, h = n.def.post[1], n.def.post[2], n.def.post[3]
    local sx = math.sin(h)
    local sz = math.cos(h)
    if not T(self.on) then
      self.on = true
      self.spin = 0
      self.moonU = clamp(nil, (n.pos.x - x) * sx + (n.pos.z - z) * sz, -LEN / 2, LEN / 2)
    end
    n.targetHeading = nil
    if (self.spin or nan) > 0 then
      self.spin = math.max(0, self.spin - (dt or nan))
      n.model:set("moon", false)
      local u = 1 - self.spin / 1.1
      n.heading = add(self.from, clamp(nil, u / 0.7, 0, 1) * math.pi * 5)
      if not ((self.spin or 0) ~= 0) then
        n.heading = add(self.from, math.pi)
        self.dir *= -1
      end
    else
      n.model:set("moon", true)
      self.moonU += self.dir * SPEED * (dt or nan)
      n.heading = if (self.dir or nan) > 0 then h + math.pi else h
      if math.abs(self.moonU) > LEN / 2 then
        self.moonU = self.dir * LEN / 2
        self.spin = 1.1
        self.from = n.heading
      end
    end
    n.pos.x = x + sx * self.moonU
    n.pos.z = z + sz * self.moonU
    return if (self.spin or 0) ~= 0 then 0 else SPEED
  end
  Oddities.skin = function(self)
    local p = G.player
    local n = self.dancer
    local R_ = G.missions.rings
    local h = math.atan2(n.pos.x - p.pos.x, n.pos.z - p.pos.z) + math.pi
    local x = p.pos.x
    local y = p.pos.y
    local z = p.pos.z
    local ux = math.sin(h)
    local uz = math.cos(h)
    local _t4 = h
    p.yaw = _t4
    p.heading = _t4
    local back = R_:pose({ x + ux * 1.7, y + 1.5, z + uz * 1.7 }, { x, y + 1.18, z })
    R_:tryOn({
      title = "ขัดสีผิว",
      sub = "ฟรี · เปลี่ยนกลับเมื่อไหร่ก็ได้",
      field = "skin",
      ok = "เอาสีนี้",
      choices = R.map(R.O_entries(SKIN), function(_, _p5)
      local k, c = _p5[1], _p5[2]
      local _t8 = k
      local _t7 = S(c)
      local _t6 = TONES[ix(k)]
      return { _t8, { label = "<i class=\"tone\" style=\"background:" .. _t7 .. "\"></i>" .. S(if T(_t6) then _t6 else k) } }
    end),
      done = back,
      onChosen = function(_) return G.hud:subtitle(n.name, "ฮี่ฮี่! เรียบร้อย มั่นใจในตัวเองไว้นะ", 3) end
    })
  end
  Oddities.pee = function(self)
    local p = G.player
    local c = self.comp
    self.act = { t = 0, mode = p.mode, coughed = false, health = p.health }
    p:spawn(c.stand[1], c.stand[2], c.stand[3], c.h)
    p.mode = "tp"
    p.yaw = c.h + 0.35
    p.pitch = -0.12
    p.control = false
    p.vel:set(0, 0, 0)
    p.model:set("pee", true)
    G.audio:zip()
  end
  Oddities.peeing = function(self, dt)
    local a = self.act
    local p = G.player
    local c = self.comp
    local _t9 = a.t + dt
    a.t = _t9
    local t = _t9
    local _t11 = a.m
    if not T(_t11) then
      local _t10 = THREE.Matrix4.new()
      a.m = _t10
      _t11 = _t10
    end
    local m4 = _t11
    local on = t > 0.7 and t < 0.7 + WET
    local H = p.model.H
    local fx = math.sin(c.h)
    local fz = math.cos(c.h)
    local y0 = p.pos.y + 0.5 * (H or nan)
    local dx = c.fan[1] - p.pos.x
    local dz = c.fan[3] - p.pos.z
    local far = math.abs(dx * fx + dz * fz) - 0.1
    self.drops.visible = t > 0.7 and t < 0.7 + WET + 0.5
    do
      for i = 0, DROPS - 1 do
        local life = 0.42
        local q = math.fmod(t * 1 + i / DROPS * life, life) / life
        local born = t - q * life
        local s = if born > 0.7 and born < 0.7 + WET then 1 else 0
        local w = math.sin(born * 5) * 0.012
        m4:makeScale(s, s * 1.6, s)
        m4:setPosition(p.pos.x + fx * (0.13 + (far - 0.13) * q) + fz * w, y0 + (0.35 * q - (y0 - c.fan[2] + 0.35) * q * q), p.pos.z + fz * (0.13 + (far - 0.13) * q) - fx * w)
        self.drops:setMatrixAt(i, m4)
      end
    end
    self.drops.instanceMatrix.needsUpdate = true
    if (self:stopped(a) or 0) ~= 0 then
      self.act = nil
      self.drops.visible = false
      p.mode = a.mode
      self:give("pee")
      return
    end
    local _t13 = on
    if _t13 then
      local _t12 = (if (a.snd or 0) ~= 0 then a.snd else 0) - (dt or nan)
      a.snd = _t12
      _t13 = _t12 <= 0
    end
    if _t13 then
      a.snd = 0.11
      G.audio:noise(0.13, { vol = 0.05 + random() * 0.03, freq = 2600 + random() * 900, q = 1.2 })
    end
    if t > 2.2 and not a.coughed then
      a.coughed = true
      self.broken = G.clock.day
      self.steamT = 0
      G.audio:play("ping", 0.5, { rate = 0.6, at = { x = c.fan[1], y = c.fan[2], z = c.fan[3] }, near = 5, far = 40 })
      G.audio:noise(1.2, { vol = 0.2, freq = 3200, q = 0.6, attack = 0.05 })
      G.hud:notify("💨 แอร์ท่านรองดังกึก ๆ แล้วเงียบไปเลย")
    end
    if t < 0.7 + WET + 0.7 then
      return
    end
    self:give("pee")
    p.mode = a.mode
    self.act = nil
    self.drops.visible = false
    G.audio:zip()
    local d = G.npcs:get("dep")
    if not G.conduct:report("pee", p.pos) and T(d) and d.present and d.pos:distanceTo(p.pos) < 16 then
      local s = "เอ๊ะ แอร์ทำไมลมร้อน... แล้วกลิ่นอะไรเนี่ย"
      d:say(s, 3.5)
      G.hud:subtitle(d.name, s, 3.5)
    end
  end
  Oddities.update = function(self, dt)
    local p = G.player
    local c = self.comp
    if (self.wai or 0) ~= 0 then
      local w = self.wai
      w.t += dt
      if (w.t or nan) > 1.3 and not w.done then
        w.done = true
        w:run()
      end
      if (w.t or nan) > 2.3 or (self:stopped(w) or 0) ~= 0 then
        self:give("wai")
        self.wai = nil
      end
    end
    if self.act then
      self:peeing(dt)
    end
    local ok = self.broken ~= G.clock.day
    self.fanV += ((if ok then 14 else 0) - self.fanV) * math.min(1, (dt or nan) * 0.9)
    self.fan.rotation.z += self.fanV * (dt or nan)
    if self.steamT ~= nil then
      self.steamT += dt
      local any = false
      R.forEach(self.steam, function(_, s, i)
        local u = (self.steamT - i * 0.22) / 2.1
        s.visible = u > 0 and u < 1
        if not T(s.visible) then
          if u <= 0 then
            any = true
          end
          return
        end
        any = true
        local k = 0.25 + u * 1.1
        s.scale:set(k, k, 1)
        s.position:set(c.fan[1] - math.sin(c.h) * (0.1 + u * 0.5) + math.sin(i * 2.1) * 0.2 * u, c.fan[2] + 0.15 + u * 1.5, c.fan[3] - math.cos(c.h) * (0.1 + u * 0.5) + math.cos(i * 1.7) * 0.2 * u)
        s.material.opacity = 0.5 * (1 - u) * math.min(1, u * 6)
      end)
      if not any then
        self.steamT = nil
      end
    end
  end
  E.Oddities = Oddities
end
