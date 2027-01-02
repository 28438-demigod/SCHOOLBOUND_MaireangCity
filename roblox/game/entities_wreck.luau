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
  local rng = M["core/util"].rng
  local dent = M["entities/models"].dent
  local burn = M["entities/models"].burn
  local glowTex = M["entities/models"].glowTex
  local smokeTex = M["entities/models"].smokeTex
  local place = M["entities/chassis"].place
  local loosen = M["entities/chassis"].loosen
  local toss = M["entities/roll"].toss
  local SMOKY = 45
  local BLACK = 18
  local FIRE = 14
  local FUSE = 3.2
  local TOUGH = 2.2
  local PUFFS = 58
  local FUMES = 54
  local at = THREE.Vector3.new()
  local BLOW = R.ord({ punch = 1.4, kick = 2.6, stomp = 2.6, stick = 6.5, sling = 2.2, popgun = 7, breaker = 1.2, round = 3 }, "punch|kick|stomp|stick|sling|popgun|breaker|round")
  local function ballTex(self)
    local c = W.document:createElement("canvas")
    c.height = 128
    c.width = 128
    local g = c:getContext("2d")
    local r = rng(nil, 77)
    for _, _t1 in { { 26, 40, 22, "120,26,6", 0.5 }, { 26, 33, 20, "255,96,14", 0.6 }, { 20, 22, 18, "255,168,40", 0.65 }, { 12, 10, 15, "255,236,160", 0.7 } } do
      local n, spread, size, col, a = _t1[1], _t1[2], _t1[3], _t1[4], _t1[5]
      do
        for i = 0, math.ceil(n) - 1 do
          local t_ = r(nil) * 6.28
          local d = math.sqrt(r(nil)) * spread
          local x = 64 + math.cos(t_) * d
          local y = 64 + math.sin(t_) * d
          local q = size * (0.7 + r(nil) * 0.5)
          local f = g:createRadialGradient(x, y, 0, x, y, q)
          f:addColorStop(0, "rgba(" .. S(col) .. "," .. S(a) .. ")")
          f:addColorStop(1, "rgba(" .. S(col) .. ",0)")
          g.fillStyle = f
          g:fillRect(x - q, y - q, q * 2, q * 2)
        end
      end
    end
    local t = THREE.CanvasTexture.new(c)
    t.colorSpace = THREE.SRGBColorSpace
    return t
  end
  local Wrecks = R.class("Wrecks")
  Wrecks.constructor = function(self, scene, all)
    self.all = all
    self.hurt = R.Set.new()
    self.lookT = 0
    self.told = -99
    self.glow = glowTex(nil)
    self.blaze = ballTex(nil)
    local _t2 = smokeTex(nil)
    self.smoke = _t2
    local map = _t2
    self.puffs = R.A_from({ length = PUFFS + FUMES }, function(_)
      local s = THREE.Sprite.new(THREE.SpriteMaterial.new({ map = map, color = 16777215, transparent = true, depthWrite = false, opacity = 0 }))
      s.visible = false
      scene:add(s)
      return { s = s, t = 0, dur = 1, vx = 0, vy = 1, vz = 0, r0 = 0.3, r1 = 1, a = 0.5 }
    end)
    self.fumes = R.splice(self.puffs, PUFFS)
  end
  Wrecks.pull = function(self, v) return if (v.broken or 0) ~= 0 then 0 else if (v.cond or nan) < BLACK then 0.55 else if (v.cond or nan) < SMOKY then 0.8 else 1 end
  Wrecks.misses = function(self, v) return (v.cond or nan) < BLACK and math.sin(G.time * 7.3) + math.sin(G.time * 17.9) > 0.9 end
  Wrecks.harm = function(self, v, amount, px, pz, up)
    if up == nil then
      up = 0.6
    end
    if (v.broken or 0) ~= 0 or not ((amount or nan) > 0.3) or (v.ghost and v.ai) then
      return
    end
    local S_ = v.spec
    local was = v.cond
    local keep = if (v.ai and T(v.rider) and v.rider.id == "nakob") or (T(v.route) and T(v.route.by)) then 12 else 0
    v.stir = true
    v.cond = math.max(math.min(was, keep), was - amount / clamp(nil, S_.mass / 1150, 0.75, 2.8) / TOUGH)
    v.hurtDay = G.clock.day
    v.hurtAt = G.time
    self.hurt:add(v)
    if v.driver == G.player then
      v.mineT = G.time
    end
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
    v.struck = { x, z, up, k }
    self:skin(v, function(_, old)
      return dent(nil, old, x, up, z, if side then -math.sign(x) else 0, if side then 0 else -math.sign(z), (if T(S_.car) then 0.55 else 0.25) + k * (if T(S_.car) then 0.6 else 0.2), (if T(S_.car) then 0.05 else 0.02) + k * (if T(S_.car) then 0.3 else 0.07))
    end)
    v.dented = true
  end
  Wrecks.wreck = function(self, v)
    local S_ = v.spec
    local mine = v.driver == G.player
    v.cond = 0
    v.broken = true
    v.brokeAt = G.time
    v.up = false
    G.audio:engineStop(v.id)
    v.heard = false
    if T(S_.engine) then
      v.fuse = if mine then FUSE else FUSE * 0.5
      G.audio:crash(0.8, not not T(S_.car), if mine then nil else v.pos)
      G.audio:noise(v.fuse, { vol = if mine then 0.12 else 0.05, freq = 700, q = 0.4, attack = v.fuse * 0.8 })
      self:burst(v)
    else
      self:char(v)
      G.audio:crash(0.6, false, if mine then nil else v.pos)
    end
    G:emit("wrecked", v)
    if mine then
      G.player.shake = 1
      G.hud:notify(if T(S_.engine) then "🔥 <b>ไฟลุกแล้ว รถจะระเบิด!</b> รีบลงจากรถ!" else "💥 <b>จักรยานพังแล้ว!</b>", "bad", 4)
    end
    if T(v.route) then
      local _ = (if T(v.route.by) then v.route.by else G.force):halt(v)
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
  Wrecks.char = function(self, v)
    self:skin(v, burn)
    v.dented = true
  end
  Wrecks.skin = function(self, v, f)
    R.forEach(v.skins, function(_, m, i)
      local old = m.geometry
      m.geometry = f(nil, old)
      if old ~= v.shapes[ix(i)] then
        old:dispose()
      end
    end)
  end
  Wrecks.explode = function(self, v)
    local S_ = v.spec
    local P = G.player
    local _t3 = self:engine(v)
    local x0, y0, z0 = _t3[1], _t3[2], _t3[3]
    local size = if T(S_.car) then 1 else 0.72
    local reach = 7.5 * size
    local inside = v.driver == P
    local blame = inside or G.time - (v.mineT or -99) < 25
    v.fuse = nil
    v.brokeAt = G.time
    self:char(v)
    place(nil, v, x0 * 0.5, y0, z0 * 0.4, at)
    local x = at.x
    local y = at.y
    local z = at.z
    G.audio:boom(if inside then nil else { x = x, y = y, z = z })
    local cam = G.camera.position
    local cd = math.max(1, R.hypot(cam.x - x, cam.y - y, cam.z - z))
    local near = if cd > 7 then 1.7 * size / cd else 0
    local fx = x + (cam.x - x) * near
    local fz = z + (cam.z - z) * near
    local function fire(_, o, spread, n)
      do
        for i = 0, math.ceil(n) - 1 do
          self:cloud(self.puffs, fx, y + 0.5, fz, R.merge({ fire = true }, o, if T(o.out) then { v = { (random() - 0.5) * R.num(o.out), (random() - 0.5) * R.num(o.out) } } else {}), spread)
        end
      end
    end
    fire(nil, { color = "#ffe2a0", dur = 0.2, vy = 0, r0 = 7 * size, r1 = 12 * size, a = 0.8 }, 0, 1)
    fire(nil, { ball = true, dur = 0.85, vy = 3.4, r0 = 1.8 * size, r1 = 5.6 * size, a = 1, out = 7 }, 1.8 * size, 9)
    fire(nil, { ball = true, dur = 1.15, vy = 5.2, r0 = 1.4 * size, r1 = 4.2 * size, a = 1, out = 3 }, 1.2 * size, 5)
    fire(nil, { color = "#ffb23d", dur = 1.3, vy = 7.5, g = 13, r0 = 0.34, r1 = 0.12, a = 1, out = 15 }, 0.6, 14)
    do
      for i = 0, 10 do
        self:cloud(self.puffs, x, y + 1.4 * size, z, {
          color = if i % 3 ~= 0 then "#1d1b1a" else "#3a3532",
          dur = 3.2,
          wait = 0.2 + i * 0.05,
          vy = 2.6 * size,
          r0 = 1.5 * size,
          r1 = 5.4 * size,
          a = 0.85,
          v = { (random() - 0.5) * 3, (random() - 0.5) * 3 }
        }, 2 * size)
      end
    end
    do
      for i = 0, 7 do
        local a = i / 8 * math.pi * 2
        self:cloud(self.fumes, x, v.pos.y + 0.3, z, { color = "#a89a82", dur = 1.3, vy = 0.4, r0 = 0.8, r1 = 3 * size, a = 0.5, v = { math.sin(a) * 6 * size, math.cos(a) * 6 * size } }, 0.4)
      end
    end
    local d = P.pos:distanceTo(v.pos)
    P.shake = math.min(1, P.shake + clamp(nil, 1.25 - d / 42, 0, 1))
    if inside then
      self.all:exit(P, true)
      toss(nil, P, { from = { x = P.pos.x, y = P.pos.y + 0.6, z = P.pos.z }, vx = (random() - 0.5) * 9, vy = 6.5, vz = (random() - 0.5) * 9, v = v })
      P:damage(80, "รถระเบิด")
    elseif (d or nan) < reach and not T(P.vehicle) then
      local k = 1 - d / reach
      local dx = (P.pos.x - v.pos.x) / (if (d or 0) ~= 0 then d else 1)
      local dz = (P.pos.z - v.pos.z) / (if (d or 0) ~= 0 then d else 1)
      P.vel:set(dx * (3 + 8 * k), 2.5 + 4.5 * k, dz * (3 + 8 * k))
      P.onGround = false
      if k > 0.2 and P.control and not T(P.seat) and not P.climb and not P.dismount then
        toss(nil, P, { from = P.pos, vx = P.vel.x, vy = P.vel.y, vz = P.vel.z })
      end
      P:damage(8 + 62 * k, "รถระเบิด")
    end
    if v.shown then
      v.shown = false
      return
    end
    v.stir = true
    G.npcs:blast(v.pos, reach, blame)
    local b = loosen(nil, v)
    local function r(_) return random() - 0.5 end
    b.v.y = math.max(b.v.y, 0) + (if T(S_.car) then 5.2 else 4.2)
    b.v.x += r(nil) * 2
    b.v.z += r(nil) * 2
    b.w.x += r(nil) * 5
    b.w.z += r(nil) * 6
    b.w.y += r(nil) * 3
    for _, o in iter(self.all.list) do
      local dx = o.pos.x - v.pos.x
      local dz = o.pos.z - v.pos.z
      local e = hypot(dx, dz)
      if o == v or e > reach or e < 0.05 or math.abs(o.pos.y - v.pos.y) > 3 then
        continue
      end
      local k = 1 - e / reach
      local px, pz = o:toWorld(0, if dx * math.sin(o.heading) + dz * math.cos(o.heading) > 0 then -o.spec.nose * 0.7 else o.spec.nose * 0.7)
      if blame then
        o.mineT = G.time
      end
      if o.ai and T(o.rider) and not T(o.spec.car) and k > 0.25 then
        local n = self.all:unseat(o, dx / e, dz / e, 3 + 4 * k, "ram")
        if T(n) and blame then
          G.npcs:resent(n)
        end
      end
      self.all:shove(o, dx / e * 7 * k * math.min(1, 1200 / o.spec.mass), dz / e * 7 * k * math.min(1, 1200 / o.spec.mass), px, pz)
      self:harm(o, 75 * k, px, pz)
    end
    G:emit("exploded", v)
  end
  Wrecks.flame = function(self, v)
    for _, s in { -1, 1 } do
      place(nil, v, s * 0.42, 0.26, -v.spec.nose - 0.1, at)
      self:cloud(self.fumes, at.x, at.y, at.z, { fire = true, color = if s > 0 then "#ff9a3a" else "#7fb0ff", dur = 0.13, vy = 0, r0 = 0.5, r1 = 0.22, a = 1 }, 0.05)
    end
  end
  Wrecks.mend = function(self, v)
    if not T(self.hurt:has(v)) then
      return
    end
    self.hurt:delete(v)
    v.cond = 100
    v.broken = false
    v.fuse = nil
    if v.dented then
      R.forEach(v.skins, function(_, m, i)
        if m.geometry ~= v.shapes[ix(i)] then
          m.geometry:dispose()
        end
        m.geometry = v.shapes[ix(i)]
      end)
      v.dented = false
    end
  end
  Wrecks.struck = function(self, p, kind, reach)
    local yaw = if p.mode == "fp" then p.yaw else p.heading
    local fx = math.sin(yaw)
    local fz = math.cos(yaw)
    for _, v in iter(self.all.list) do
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
      v.mineT = G.time
      local _t5 = v
      local _t4 = BLOW[ix(kind)]
      self:harm(_t5, if T(_t4) then _t4 else 1.4, wx, wz, if T(S_.car) then 0.75 else 0.5)
      if not T(S_.car) and not T(v.driver) and not v.ai and not T(v.route) and not v.tip and (kind == "kick" or kind == "stick") then
        self.all:shove(v, fx * 2.4, fz * 2.4, wx, wz)
      end
      self:minds(v)
      return true
    end
    return false
  end
  Wrecks.shot = function(self, v, kind, x, z, up)
    if kind ~= "round" then
      v.mineT = G.time
    end
    local _t7 = v
    local _t6 = BLOW[ix(kind)]
    self:harm(_t7, if T(_t6) then _t6 else 2, x, z, clamp(nil, up, 0.2, 1.4))
    if kind ~= "round" then
      self:minds(v)
    end
  end
  Wrecks.minds = function(self, v)
    if not T(v.keeper) or G.time - R.num(self.told) < 5 then
      return
    end
    local n = G.npcs:get(v.keeper)
    if not T(n) or not n.present or T(n.out) or not R.includes(({ "idle", "walk", "pause", "sit" }), n.state) or n.pos:distanceTo(v.pos) > 22 then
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
    if not q then
      return
    end
    local function r(_) return random() - 0.5 end
    local c = q.s.material.color:set(if o.ball then "#ffffff" else o.color)
    local glow = o.fire and not o.ball
    if o.ball then
      c:multiplyScalar(1.7)
    end
    if not o.fire then
      c:multiplyScalar(0.2 + 0.8 * G.sky.dayFactor)
    end
    q.s.position:set(x + r(nil) * spread, add(y, r(nil) * spread * 0.4), z + r(nil) * spread)
    q.s.material.blending = if glow then THREE.AdditiveBlending else THREE.NormalBlending
    q.s.material.map = if o.ball then self.blaze else if glow then self.glow else self.smoke
    q.ball = not not o.ball
    q.s.material.rotation = if glow then 0 else random() * 6.28
    q.s.material.opacity = 0
    q.t = -(if T(o.wait) then o.wait else 0)
    q.g = if T(o.g) then o.g else 0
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
    if (v.fumeT or nan) > 0 or (v.broken or 0) ~= 0 then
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
  Wrecks.tyres = function(self, v, k, dt)
    v.tyreT = (if (v.tyreT or 0) ~= 0 then v.tyreT else 0) - (dt or nan)
    if (v.tyreT or nan) > 0 then
      return
    end
    v.tyreT = 0.06
    local S_ = v.spec
    local fx, fz = v:forward()
    local b = -S_.wheelbase * 0.48
    local _t9
    if T(S_.car) then
      local _t8 = -(if (v.tyreL or 0) ~= 0 then v.tyreL else 1)
      v.tyreL = _t8
      _t9 = { _t8 }
    else
      _t9 = { 0 }
    end
    for _, s in _t9 do
      local o = s * S_.r * 0.8
      self:cloud(self.fumes, v.pos.x + fx * b + fz * o, v.pos.y + 0.16, v.pos.z + fz * b - fx * o, { color = "#e9ebee", dur = 0.95, vy = 0.55, r0 = 0.28, r1 = 1 + 0.9 * k, a = 0.5 * k, v = { fx * v.speed * 0.2, fz * v.speed * 0.2 } }, 0.05)
    end
  end
  Wrecks.dust = function(self, x, y, z, k)
    if k == nil then
      k = 1
    end
    do
      for i = 0, 2 do
        self:cloud(self.fumes, x, add(y, 0.12), z, { color = "#cdbb9b", dur = 0.8, vy = 0.5, r0 = 0.25, r1 = 0.7 + 0.7 * k, a = 0.42 * k }, 0.5)
      end
    end
  end
  Wrecks.burst = function(self, v)
    local _t10 = self:engine(v)
    local x, y, z = _t10[1], _t10[2], _t10[3]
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
        local _t11 = q.t + dt
        q.t = _t11
        if _t11 < 0 then
          continue
        end
        local u = q.t / q.dur
        local p_ = q.s.position
        local slow = if pool == self.fumes then 1 - u * 0.8 else 1
        if u >= 1 then
          q.s.visible = false
          continue
        end
        q.vy -= q.g * (dt or nan)
        p_.x += q.vx * (dt or nan) * slow
        p_.y += q.vy * (dt or nan) * (1 - u * 0.4)
        p_.z += q.vz * (dt or nan) * slow
        local r = q.r0 + (q.r1 - q.r0) * (if pool == self.fumes or q.ball then math.sqrt(u) else u)
        local near = clamp(nil, (p_:distanceTo(cam) - r * 0.35 - 0.3) / 1.3, 0, 1)
        q.s.scale:set(r, r, 1)
        q.s.material.opacity = q.a * math.min(1, q.t * (if q.ball then 40 else 18)) * (if q.ball then 1 - u ^ 3 else (1 - u) * (1 - u * 0.3)) * near
      end
    end
    if not ((R.size(self.hurt) or 0) ~= 0) then
      return
    end
    for _, v in R.arr(self.hurt, true) do
      local burning = if (v.broken or 0) ~= 0 and T(v.spec.engine) then G.time - v.brokeAt else -1
      local _t13 = v.fuse ~= nil
      if _t13 then
        local _t12 = v.fuse - dt
        v.fuse = _t12
        _t13 = _t12 <= 0
      end
      if _t13 then
        self:explode(v)
        continue
      end
      if not T(v.spec.engine) or (v.cond or nan) >= SMOKY or math.abs(v.pos.x - cam.x) > 80 or math.abs(v.pos.z - cam.z) > 80 then
        continue
      end
      local _t14 = (if (v.puffT or 0) ~= 0 then v.puffT else 0) - (dt or nan)
      v.puffT = _t14
      if _t14 > 0 then
        continue
      end
      local _t15 = self:engine(v)
      local x, y, z = _t15[1], _t15[2], _t15[3]
      if burning >= 0 and burning < FIRE then
        v.puffT = 0.11
        v.puffN = (if (v.puffN or 0) ~= 0 then v.puffN else 0) + 1
        self:puff(v, x, y, z, if math.fmod(v.puffN, 3) ~= 0 then { fire = true, color = if math.fmod(v.puffN, 2) ~= 0 then "#ff7a1e" else "#ffc14a", dur = 0.55, vy = 1.5, r0 = 0.55, r1 = 0.25, a = 0.9 } else { color = "#1f1d1c", dur = 2.2, vy = 1.6, r0 = 0.5, r1 = 2, a = 0.7 })
      else
        local black = if (v.broken or 0) ~= 0 then v.broken else (v.cond or nan) < BLACK
        local late = burning > 60
        v.puffT = if late then 0.6 else if (v.broken or 0) ~= 0 then 0.2 else if (black and black ~= 0) then 0.17 else 0.24
        self:puff(v, x, y, z, {
          color = if (black and black ~= 0) then "#2c2a29" else "#dfe3e6",
          dur = 1.9,
          vy = 1.15,
          r0 = 0.25,
          r1 = if late then 0.9 else 1.5,
          a = if (black and black ~= 0) then 0.6 else 0.45
        })
      end
    end
    local _t16 = self.lookT - dt
    self.lookT = _t16
    if _t16 > 0 then
      return
    end
    self.lookT = 2
    local p = G.player.pos
    local F = if G.online then G.online.fleet else nil
    for _, v in R.arr(self.hurt, true) do
      if v.driver ~= G.player and not v.tum and not (T(F) and (T(v.driver) or not T(F:leads(v)) or not F:lonely(v.pos.x, v.pos.z, 60))) and (v.hurtDay ~= G.clock.day or G.time - v.hurtAt > 480) and hypot(v.pos.x - p.x, v.pos.z - p.z) > 60 then
        self:mend(v)
        v.stir = true
      end
    end
  end
  Wrecks.dawn = function(self)
    for _, v in R.arr(self.hurt, true) do
      if v.hurtDay ~= G.clock.day and v.driver ~= G.player and not (G.online and (T(v.driver) or not T(G.online.fleet:leads(v)))) then
        self:mend(v)
        v.stir = true
      end
    end
  end
  E.Wrecks = Wrecks
end
