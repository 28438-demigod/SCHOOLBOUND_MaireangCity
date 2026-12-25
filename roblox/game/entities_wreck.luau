-- Made from the web game's src/entities/wreck.js by roblox/tools/build.mjs. Change that file, not this one.
--!nocheck
--!nolint
return function(R, M, W)
local E = M["entities/wreck"]
local len, ix, T, S, add, iter, nan = R.len, R.ix, R.T, R.S, R.add, R.iter, 0 / 0
local function round(x) return math.floor(x + 0.5) end
local function trunc(x) return x < 0 and math.ceil(x) or math.floor(x) end
local function hypot(a, b) return math.sqrt(a * a + b * b) end
local random = R.random
  local THREE = M["lib/three"]
  local G = M["core/game"].G
  local clamp = M["core/util"].clamp
  local lerp = M["core/util"].lerp
  local dent = M["entities/models"].dent
  local burn = M["entities/models"].burn
  local glowTex = M["entities/models"].glowTex
  local smokeTex = M["entities/models"].smokeTex
  local place = M["entities/chassis"].place
  local SMOKY = 45
  local BLACK = 18
  local FIRE = 9
  local PUFFS = 34
  local FUMES = 54
  local at = THREE.Vector3.new()
  local BLOW = R.ord({ punch = 1.4, kick = 2.6, stomp = 2.6, stick = 6.5, sling = 2.2, popgun = 7, round = 3 }, "punch|kick|stomp|stick|sling|popgun|round")
  local Wrecks = R.class("Wrecks")
  Wrecks.constructor = function(self, scene, all)
    self.all = all
    self.hurt = R.Set.new()
    self.lookT = 0
    self.told = -99
    self.glow = glowTex(nil)
    local _t1 = smokeTex(nil)
    self.smoke = _t1
    local map = _t1
    self.puffs = R.A_from({ length = PUFFS + FUMES }, function(_)
      local s = THREE.Sprite.new(THREE.SpriteMaterial.new({ map = map, color = 16777215, transparent = true, depthWrite = false, opacity = 0 }))
      s.visible = false
      scene:add(s)
      return { s = s, t = 0, dur = 1, vx = 0, vy = 1, vz = 0, r0 = 0.3, r1 = 1, a = 0.5 }
    end)
    self.fumes = R.splice(self.puffs, PUFFS)
  end
  Wrecks.pull = function(self, v) return if v.broken then 0 else if (v.cond or nan) < BLACK then 0.55 else if (v.cond or nan) < SMOKY then 0.8 else 1 end
  Wrecks.misses = function(self, v) return (v.cond or nan) < BLACK and math.sin(G.time * 7.3) + math.sin(G.time * 17.9) > 0.9 end
  Wrecks.harm = function(self, v, amount, px, pz, up)
    if up == nil then
      up = 0.6
    end
    if v.broken or not ((amount or nan) > 0.3) then
      return
    end
    local S_ = v.spec
    local was = v.cond
    local keep = if v.locked or (T(v.route) and (v.route.by or 0) ~= 0) then 12 else 0
    v.cond = math.max(math.min(was, keep), was - amount / clamp(nil, S_.mass / 1150, 0.75, 2.8))
    v.hurtDay = G.clock.day
    v.hurtAt = G.time
    self.hurt:add(v)
    if (amount or nan) > 2 and (G.time or nan) > (if (v.dentT or 0) ~= 0 then v.dentT else 0) then
      v.dentT = G.time + 0.22
      self:crumple(v, px, pz, up, clamp(nil, amount / 45, 0.12, 1))
    end
    if v.driver == G.player and (v.cond or nan) > 0 then
      if (was or nan) >= SMOKY and (v.cond or nan) < SMOKY then
        G.hud:notify("🔧 รถเริ่มมี<b>ควัน</b>แล้ว ขับเบา ๆ หน่อย", "bad", 3)
      elseif (was or nan) >= BLACK and (v.cond or nan) < BLACK then
        G.hud:notify("🔥 รถ<b>ใกล้พัง</b>แล้ว!", "bad", 3)
      end
    end
    if (v.cond or nan) <= 0 then
      self:wreck(v)
    end
  end
  Wrecks.crumple = function(self, v, px, pz, up, k)
    local S_ = v.spec
    local c = math.cos(v.heading)
    local s = math.sin(v.heading)
    local dx = px - v.pos.x
    local dz = pz - v.pos.z
    local x = clamp(nil, dx * c - dz * s, -S_.half, S_.half)
    local z = clamp(nil, dx * s + dz * c, -S_.nose, S_.nose)
    local side = math.abs(x / S_.half) > math.abs(z / S_.nose)
    local old = v.body.geometry
    v.body.geometry = dent(nil, old, x, up, z, if side then -math.sign(x) else 0, if side then 0 else -math.sign(z), (if T(S_.car) then 0.55 else 0.25) + k * (if T(S_.car) then 0.6 else 0.2), (if T(S_.car) then 0.05 else 0.02) + k * (if T(S_.car) then 0.3 else 0.07))
    if v.dented then
      old:dispose()
    end
    v.dented = true
  end
  Wrecks.wreck = function(self, v)
    local S_ = v.spec
    local mine = v.driver == G.player
    local old = v.body.geometry
    v.cond = 0
    v.broken = true
    v.brokeAt = G.time
    v.body.geometry = burn(nil, old)
    if v.dented then
      old:dispose()
    end
    v.dented = true
    G.audio:engineStop(v.id)
    v.heard = false
    if T(S_.engine) then
      G.audio:crash(1, not not T(S_.car), if mine then nil else v.pos)
      G.audio:play("shot", 0.7, R.nul({ rate = 0.5, at = if mine then nil else v.pos, near = 8, far = 90 }, "at"))
      self:burst(v)
    end
    G:emit("wrecked", v)
    if mine then
      G.player.shake = 1
      G.hud:notify(if T(S_.engine) then "💥 <b>รถพังแล้ว!</b> ไฟลุก รีบลงจากรถ!" else "💥 <b>จักรยานพังแล้ว!</b>", "bad", 4)
    end
    if T(v.route) then
      local _ = (if (v.route.by or 0) ~= 0 then v.route.by else G.force):halt(v)
    elseif v.ai then
      if T(v.rider) and T(v.riderModel.mesh.visible) and not T(S_.car) then
        self.all:unseat(v, math.sin(v.heading), math.cos(v.heading), 3, "ram")
      else
        v.ai = nil
        v.parked = true
        v.hitT = 0
      end
    end
  end
  Wrecks.mend = function(self, v)
    if not self.hurt:has(v) then
      return
    end
    self.hurt:delete(v)
    v.cond = 100
    v.broken = false
    if v.dented then
      v.body.geometry:dispose()
      v.body.geometry = v.shape
      v.dented = false
    end
  end
  Wrecks.struck = function(self, p, kind, reach)
    local yaw = if p.mode == "fp" then p.yaw else p.heading
    local fx = math.sin(yaw)
    local fz = math.cos(yaw)
    for _, v in self.all.list do
      local S_ = v.spec
      local dx = p.pos.x - v.pos.x
      local dz = p.pos.z - v.pos.z
      if v.tum or math.abs(dx) > 5 or math.abs(dz) > 5 or math.abs(p.pos.y - v.pos.y) > 1.2 then
        continue
      end
      local c = math.cos(v.heading)
      local s = math.sin(v.heading)
      local a = dx * c - dz * s
      local b = dx * s + dz * c
      local x = clamp(nil, a, -S_.half * 0.9, S_.half * 0.9)
      local z = clamp(nil, b, -S_.nose * 0.95, S_.nose * 0.95)
      local wx, wz = v:toWorld(x, z)
      local tx = wx - p.pos.x
      local tz = wz - p.pos.z
      local d = hypot(tx, tz)
      if d > reach - 0.35 or (d > 0.05 and (tx * fx + tz * fz) / d < 0.45) then
        continue
      end
      G.audio:chip(v.pos, true, if kind == "stick" then 1.6 else 1)
      if T(S_.car) then
        G.audio:play("kick", if kind == "stick" then 0.5 else 0.32, { rate = 0.8, at = v.pos, near = 5, far = 40, vary = 0.1 })
      end
      local _t3 = v
      local _t2 = BLOW[ix(kind)]
      self:harm(_t3, if T(_t2) then _t2 else 1.4, wx, wz, if T(S_.car) then 0.75 else 0.5)
      if not T(S_.car) and not v.driver and not v.ai and not T(v.route) and not v.tip and (kind == "kick" or kind == "stick") then
        self.all:shove(v, fx * 2.4, fz * 2.4, wx, wz)
      end
      self:minds(v)
      return true
    end
    return false
  end
  Wrecks.shot = function(self, v, kind, x, z, up)
    local _t5 = v
    local _t4 = BLOW[kind]
    self:harm(_t5, if T(_t4) then _t4 else 2, x, z, clamp(nil, up, 0.2, 1.4))
    if kind ~= "round" then
      self:minds(v)
    end
  end
  Wrecks.minds = function(self, v)
    if not T(v.keeper) or G.time - R.num(self.told) < 5 then
      return
    end
    local n = G.npcs:get(v.keeper)
    if not T(n) or not n.present or (n.out or 0) ~= 0 or not R.includes(({ "idle", "walk", "pause", "sit" }), n.state) or n.pos:distanceTo(v.pos) > 22 then
      return
    end
    self.told = G.time
    local w = ({ "เฮ้ย! รถใครทุบวะนั่น!", "หยุดนะ! เดี๋ยวรถก็พังหมด!", "โอ๊ย รถเพิ่งล้างมา!" })[math.floor(random() * 3) + 1]
    n:say(w, 3)
    G.hud:subtitle(n.name, w, 3)
  end
  Wrecks.cloud = function(self, pool, x, y, z, o, spread)
    if spread == nil then
      spread = 0.3
    end
    local q = R.find(pool, function(_, e) return not T(e.s.visible) end)
    if not T(q) then
      return
    end
    local function r(_) return random() - 0.5 end
    local c = q.s.material.color:set(o.color)
    if not o.fire then
      c:multiplyScalar(0.2 + 0.8 * G.sky.dayFactor)
    end
    q.s.position:set(x + r(nil) * spread, y + r(nil) * spread * 0.4, z + r(nil) * spread)
    q.s.material.blending = if o.fire then THREE.AdditiveBlending else THREE.NormalBlending
    q.s.material.map = if o.fire then self.glow else self.smoke
    q.s.material.rotation = if o.fire then 0 else random() * 6.28
    q.s.material.opacity = 0
    q.t = 0
    q.dur = o.dur * (0.8 + random() * 0.4)
    q.vx = r(nil) * 0.5 + 0.15
    q.vz = r(nil) * 0.5
    q.vy = o.vy * (0.8 + random() * 0.5)
    q.r0 = o.r0
    q.r1 = o.r1
    q.a = o.a
    q.s.visible = true
    q.s.scale:set(o.r0, o.r0, 1)
    if T(o.v) then
      q.vx = add(q.vx * 0.5, R.index(o.v, 0))
      q.vz = add(q.vz * 0.5, R.index(o.v, 1))
    end
  end
  Wrecks.puff = function(self, v, x, y, z, o)
    place(nil, v, x, y, z, at)
    self:cloud(self.puffs, at.x, at.y, at.z, o)
  end
  Wrecks.exhaust = function(self, v, gas, dt)
    v.fumeT = (if (v.fumeT or 0) ~= 0 then v.fumeT else 0) - (dt or nan)
    v.cold = math.max(0, (if (v.cold or 0) ~= 0 then v.cold else 0) - (dt or nan))
    if (v.fumeT or nan) > 0 or v.broken then
      return
    end
    local S_ = v.spec
    local sp = math.abs(v.speed)
    local k = clamp(nil, sp / S_.max, 0, 1)
    local thick = math.max(if (v.cold or nan) > 0 then 1 else 0, if gas then 1 - k * 0.45 else 0)
    local fx, fz = v:forward()
    local along = v.speed * 0.42 - lerp(nil, 0.7, 2.2, thick)
    v.fumeT = lerp(nil, 0.14, 0.045, math.max(thick, k))
    place(nil, v, S_.smoky[1], S_.smoky[2], S_.smoky[3], at)
    local gap = sp * math.max(v.fumeT, dt) * 0.75
    local back = random() * gap * 0.6
    self:cloud(self.fumes, at.x - fx * back, at.y, at.z - fz * back, {
      color = "#f7f9fa",
      dur = lerp(nil, 1.1, 1.75, thick),
      vy = lerp(nil, 0.35, 0.8, thick),
      r0 = math.max(0.2, gap * 1.5),
      r1 = math.max(lerp(nil, 0.8, 2.4, thick), gap * 2.6),
      a = lerp(nil, 0.5, 0.95, thick),
      v = { fx * along, fz * along }
    }, 0.05)
  end
  Wrecks.dust = function(self, x, y, z, k)
    if k == nil then
      k = 1
    end
    do
      for i = 0, 2 do
        self:cloud(self.fumes, x, y + 0.12, z, { color = "#cdbb9b", dur = 0.8, vy = 0.5, r0 = 0.25, r1 = 0.7 + 0.7 * k, a = 0.42 * k }, 0.5)
      end
    end
  end
  Wrecks.burst = function(self, v)
    local _t6 = self:engine(v)
    local x, y, z = _t6[1], _t6[2], _t6[3]
    do
      for i = 0, 8 do
        self:puff(v, x, y, z, if i < 4 then { fire = true, color = "#ff8a2a", dur = 0.5, vy = 2.4, r0 = 0.7, r1 = 2.2, a = 0.95 } else { color = "#2a2826", dur = 2.2, vy = 1.7, r0 = 0.7, r1 = 2.8, a = 0.8 })
      end
    end
  end
  Wrecks.engine = function(self, v)
    local S_ = v.spec
    return if T(S_.car) then { 0, S_.seatY + 0.55, S_.nose * (if v.kind == "van" or v.kind == "kapo" then 0.9 else 0.68) } else { 0, 0.45, 0.02 }
  end
  Wrecks.update = function(self, dt)
    local cam = G.camera.position
    for _, pool in { self.puffs, self.fumes } do
      for _, q in pool do
        if not T(q.s.visible) then
          continue
        end
        local _t7 = q.t + dt
        q.t = _t7
        local u = _t7 / q.dur
        local p_ = q.s.position
        local slow = if pool == self.fumes then 1 - u * 0.8 else 1
        if u >= 1 then
          q.s.visible = false
          continue
        end
        p_.x += q.vx * (dt or nan) * slow
        p_.y += q.vy * (dt or nan) * (1 - u * 0.4)
        p_.z += q.vz * (dt or nan) * slow
        local r = q.r0 + (q.r1 - q.r0) * (if pool == self.fumes then math.sqrt(u) else u)
        local near = clamp(nil, (p_:distanceTo(cam) - r * 0.35 - 0.3) / 1.3, 0, 1)
        q.s.scale:set(r, r, 1)
        q.s.material.opacity = q.a * math.min(1, q.t * 18) * (1 - u) * (1 - u * 0.3) * near
      end
    end
    if not ((R.size(self.hurt) or 0) ~= 0) then
      return
    end
    for _, v in iter(self.hurt) do
      local burning = if v.broken and T(v.spec.engine) then G.time - v.brokeAt else -1
      if burning > 2.5 and burning < FIRE and v.driver == G.player and not G.player.mount then
        G.player:damage(7 * (dt or nan), "รถไฟไหม้")
      end
      if not T(v.spec.engine) or (v.cond or nan) >= SMOKY or math.abs(v.pos.x - cam.x) > 80 or math.abs(v.pos.z - cam.z) > 80 then
        continue
      end
      local _t8 = (if (v.puffT or 0) ~= 0 then v.puffT else 0) - (dt or nan)
      v.puffT = _t8
      if _t8 > 0 then
        continue
      end
      local _t9 = self:engine(v)
      local x, y, z = _t9[1], _t9[2], _t9[3]
      if burning >= 0 and burning < FIRE then
        v.puffT = 0.11
        v.puffN = (if (v.puffN or 0) ~= 0 then v.puffN else 0) + 1
        self:puff(v, x, y, z, if math.fmod(v.puffN, 3) ~= 0 then { fire = true, color = if math.fmod(v.puffN, 2) ~= 0 then "#ff7a1e" else "#ffc14a", dur = 0.55, vy = 1.5, r0 = 0.55, r1 = 0.25, a = 0.9 } else { color = "#1f1d1c", dur = 2.2, vy = 1.6, r0 = 0.5, r1 = 2, a = 0.7 })
      else
        local black = v.broken or (v.cond or nan) < BLACK
        local late = burning > 60
        v.puffT = if late then 0.6 else if v.broken then 0.2 else if black then 0.17 else 0.24
        self:puff(v, x, y, z, { color = if black then "#2c2a29" else "#dfe3e6", dur = 1.9, vy = 1.15, r0 = 0.25, r1 = if late then 0.9 else 1.5, a = if black then 0.6 else 0.45 })
      end
    end
    local _t10 = self.lookT - dt
    self.lookT = _t10
    if _t10 > 0 then
      return
    end
    self.lookT = 2
    local p = G.player.pos
    for _, v in R.arr(self.hurt, true) do
      if v.driver ~= G.player and not v.tum and (v.hurtDay ~= G.clock.day or G.time - v.hurtAt > 480) and hypot(v.pos.x - p.x, v.pos.z - p.z) > 60 then
        self:mend(v)
      end
    end
  end
  Wrecks.dawn = function(self)
    for _, v in R.arr(self.hurt, true) do
      if v.hurtDay ~= G.clock.day and v.driver ~= G.player then
        self:mend(v)
      end
    end
  end
  E.Wrecks = Wrecks
end
