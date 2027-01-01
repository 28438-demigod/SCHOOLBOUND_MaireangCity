-- Made from the web game's src/entities/firebugs.js by roblox/tools/build.mjs. Change that file, not this one.
--!nocheck
--!nolint
return function(R, M, W)
local E = M["entities/firebugs"]
local len, ix, T, S, add, iter, nan = R.len, R.ix, R.T, R.S, R.add, R.iter, 0 / 0
local function round(x) return math.floor(x + 0.5) end
local function trunc(x) return x < 0 and math.ceil(x) or math.floor(x) end
local function hypot(a, b) return math.sqrt(a * a + b * b) end
local random = R.random
  local THREE = M["lib/three"]
  local G = M["core/game"].G
  local armMesh = M["entities/arms"].armMesh
  local texFromCanvas = M["lib/textures"].texFromCanvas
  local damp = M["core/util"].damp
  local FAR = 55
  local DROPS = 46
  local ROUND = 9.5
  local _v = THREE.Vector3.new()
  local _e = THREE.Vector3.new()
  local STRIKE = 1.6
  local LIT = 3.6
  local DROP = 4.05
  local OUT = 5
  local function pick(_, a) return a[math.floor(random() * #a) + 1] end
  local TALKS = { { { "phomop", "ดับอีกแล้ว!! ก้านที่สี่สิบแล้วนะ" }, { "khaopan", "ก็ราดไปหมดแกลลอนแล้วเนี่ย!" }, { "junior32", "ข้าวปุ้น... แกลลอนนี้เติมมาจากไหน" }, { "khaopan", "ก๊อกหลังห้องน้ำ ทำไมอะ" } }, { { "junior32", "ทำไมมันไม่ติดซักที" }, { "phomop", "หรือว่ามีคนแอบเป่า... ใครอยู่ข้างหลัง!" } }, { { "khaopan", "ราดเพิ่มอีก เดี๋ยวก็ติด" }, { "junior32", "พื้นสะอาดกว่าตอนมาอีกนะเนี่ย" } }, { { "phomop", "รอบนี้ติดแน่..." }, { "phomop", "...ดับอีก" }, { "khaopan", "ภารโรงเดินมาขอบคุณเมื่อเช้าด้วย" } }, { { "junior32", "ปั้น ดมดูดิ ไม่เห็นมีกลิ่นเลย" }, { "khaopan", "รุ่นไร้กลิ่นไง" } } }
  local Firebugs = R.class("Firebugs")
  Firebugs.constructor = function(self, mgr)
    self.mgr = mgr
    self.list = {}
    self.k = 0
    self.round = -1
    self.talk = nil
  end
  Firebugs.init = function(self)
    self.list = R.map(R.filter(self.mgr.list, function(_, n) return n.def.burn end), function(_, n) return { n = n, can = n.def.burn ~= "match", k = 0 } end)
    self.lead = R.find(self.list, function(_, w) return not w.can end)
    local s = self.mgr.scene
    local c = W.document:createElement("canvas")
    c.height = 64
    c.width = 64
    local x = c:getContext("2d")
    local g = x:createRadialGradient(32, 32, 0, 32, 32, 32)
    g:addColorStop(0, "#ffffff")
    g:addColorStop(0.4, "rgba(255,255,255,.5)")
    g:addColorStop(1, "rgba(255,255,255,0)")
    x.fillStyle = g
    x:fillRect(0, 0, 64, 64)
    local f = W.document:createElement("canvas")
    f.width = 64
    f.height = 96
    local y = f:getContext("2d")
    for _, _t1 in { { 26, 88, "rgba(255,90,20,.55)" }, { 19, 68, "rgba(255,150,30,.8)" }, { 11, 42, "rgba(255,240,170,1)" } } do
      local w, h, col = _t1[1], _t1[2], _t1[3]
      y.fillStyle = col
      y:beginPath()
      y:moveTo(32, 94 - h)
      y:bezierCurveTo(32 + w * 0.5, 94 - h * 0.5, 32 + w * 1.15, 94 - h * 0.2, 32, 94)
      y:bezierCurveTo(32 - w * 1.15, 94 - h * 0.2, 32 - w * 0.5, 94 - h * 0.5, 32, 94 - h)
      R.fill(y)
    end
    local soft = texFromCanvas(nil, c, { ["repeat"] = false })
    local fire = texFromCanvas(nil, f, { ["repeat"] = false })
    local function sprite(_, map, color, blending)
      local q = THREE.Sprite.new(THREE.SpriteMaterial.new({ map = map, color = color, transparent = true, depthWrite = false, opacity = 0, blending = blending }))
      q.visible = false
      s:add(q)
      return q
    end
    self.flame = sprite(nil, fire, 16777215, THREE.NormalBlending)
    self.flame.material.toneMapped = false
    self.flame.center:set(0.5, 0.05)
    self.glow = sprite(nil, soft, 16751164, THREE.AdditiveBlending)
    self.smoke = R.map(({ 0, 1, 2, 3 }), function(_) return sprite(nil, soft, 13685718, THREE.NormalBlending) end)
    for _, w in iter(self.list) do
      if w.can then
        local geo = THREE.BufferGeometry.new()
        geo:setAttribute("position", THREE.Float32BufferAttribute.new(table.create(DROPS * 3, 0), 3))
        w.water = THREE.Points.new(geo, THREE.PointsMaterial.new({ color = 13624554, size = 0.024, transparent = true, opacity = 0.8, depthWrite = false }))
        w.water.frustumCulled = false
        w.water.visible = false
        s:add(w.water)
        w.p = R.A_from({ length = DROPS }, function(_, _, i) return { t = i / DROPS * 0.5, x = 0, y = -99, z = 0, vx = 0, vy = 0, vz = 0 } end)
      else
        w.box = armMesh(nil, "matchbox")
        w.box.position:set(0, 0.432 * w.n.model.H - w.n.model.J.elbow, 0.012)
        w.box.visible = false
        w.n.model.bones.foreL:add(w.box)
      end
    end
  end
  Firebugs.there = function(self, n)
    local p = n.def.post
    return n.present and n.state == "idle" and n.goalKey == "stay:post" and hypot(n.pos.x - R.index(p, 0), n.pos.z - R.index(p, 1)) < 0.4
  end
  Firebugs.update = function(self, dt)
    if not T(self.lead) then
      return
    end
    local pp = G.player.pos
    local L = self.lead
    local near = L.n.pos:distanceTo(pp) < FAR or R.some(self.list, function(_, w) return w.n.pos:distanceTo(pp) < FAR end)
    local all = R.dyn(self.list, "every", function(_, w) return self:there(w.n) end)
    for _, w in iter(self.list) do
      local n = w.n
      local m = n.model
      local there = self:there(n)
      local busy = if T(there) then not ((n.talkT or nan) > 0) else there
      if T(there) then
        m.arm = n.def.burn
      elseif m.arm == n.def.burn then
        m.arm = nil
      end
      if T(w.box) then
        w.box.visible = there
      end
      w.k = damp(nil, w.k, if T(busy) then 1 else 0, 6, dt)
      m:set(if w.can then "pour" else "match", busy)
      if w.can then
        self:pour(w, near and there, dt)
      end
    end
    local t = math.fmod(G.time, ROUND)
    local _t2 = near and self:there(L.n)
    local on = if T(_t2) then not ((L.n.talkT or nan) > 0) else _t2
    local i = math.floor(G.time / ROUND)
    L.n.model.struck = if T(on) and t < STRIKE then 1 else 0
    self:burn(on, t, dt)
    if near and pp:distanceTo(L.n.pos) < 22 and not G.cutCam then
      self:sounds(on, t)
    end
    if i ~= self.round and t > OUT + 0.4 then
      self.round = i
      if T(on) and all and not T(self.talk) and pp:distanceTo(L.n.pos) < 13 and random() < 0.7 then
        self.talk = { lines = pick(nil, R.filter(TALKS, function(_, q_) return q_ ~= self.last end)), i = 0, t = 0 }
      end
    end
    local q = self.talk
    local _t4 = (q and q ~= "")
    if _t4 then
      local _t3 = q.t - dt
      q.t = _t3
      _t4 = _t3 <= 0
    end
    if _t4 then
      local _t6 = q.lines
      local _t5 = q.i
      q.i = _t5 + 1
      local _t7 = q.i
      q.i = _t7 + 1
      local line = R.index(_t6, _t7)
      local n = if T(line) then self.mgr:get(line[1]) else line
      if not T(line) or not all or R.some(self.list, function(_, w) return w.n.heed or (w.n.talkT or nan) > 0 end) then
        self.last = q.lines
        self.talk = nil
      else
        n:say(line[2], 2.4)
        q.t = 2.5
      end
    end
  end
  Firebugs.pour = function(self, w, on, dt)
    local m = w.n.model
    local _t8 = if T(on) then not not m.prop else on
    w.water.visible = if T(_t8) then (w.k or nan) > 0.05 else _t8
    if not T(w.water.visible) then
      return
    end
    m.prop:updateWorldMatrix(true, false)
    m.prop:localToWorld(_v:set(0, 0, 0.15))
    local hx = math.sin(w.n.heading)
    local hz = math.cos(w.n.heading)
    local a = w.water.geometry.attributes.position
    local y0 = w.n.pos.y + 0.015
    R.forEach(w.p, function(_, q, i)
      q.t -= dt
      if (q.t or nan) <= 0 then
        q.t = 0.5
        if (w.k or nan) > 0.8 then
          local function r(_) return (random() - 0.5) * 0.12 end
          q.x = _v.x
          q.y = _v.y
          q.z = _v.z
          q.vx = hx * 0.75 + r(nil)
          q.vz = hz * 0.75 + r(nil)
          q.vy = r(nil)
        else
          q.y = -99
        end
      elseif q.y > -50 then
        if q.y > y0 then
          q.vy -= 9.8 * (dt or nan)
          q.x += q.vx * (dt or nan)
          q.y = math.max(y0, q.y + q.vy * (dt or nan))
          q.z += q.vz * (dt or nan)
        end
      end
      a:setXYZ(i, q.x, q.y, q.z)
    end)
    a.needsUpdate = true
  end
  Firebugs.burn = function(self, on, t, dt)
    local n = self.lead.n
    local m = n.model
    local F = self.flame
    local _t9 = if T(on) then not not m.prop else on
    local _t10 = if T(_t9) then t > STRIKE else _t9
    local lit = if T(_t10) then t < OUT else _t10
    local _t11 = lit
    self.glow.visible = _t11
    F.visible = _t11
    if T(lit) then
      local hx = math.sin(n.heading)
      local hz = math.cos(n.heading)
      _e:set(n.pos.x + hx * 0.85, n.pos.y + 0.03, n.pos.z + hz * 0.85)
      local size = 0.11
      if t < LIT then
        m.prop:updateWorldMatrix(true, false)
        m.prop:localToWorld(_v:set(0, -0.1, 0.03))
        self.from = (if T(self.from) then self.from else THREE.Vector3.new()):copy(_v)
      elseif t < DROP and T(self.from) then
        local u_ = (t - LIT) / (DROP - LIT)
        _v:lerpVectors(self.from, _e, u_)
        _v.y = self.from.y + (_e.y - self.from.y) * u_ * u_
      else
        _v:copy(_e)
        local u_ = (t - DROP) / (OUT - DROP)
        size = 0.12 + 0.3 * math.sin(math.pi * math.min(1, u_ * 1.15))
      end
      local w = 0.85 + 0.15 * math.sin(G.time * 31) + 0.1 * math.sin(G.time * 47)
      F.position:copy(_v)
      F.scale:set(size * 0.68 * (2 - w), size * w, 1)
      F.material.opacity = 1
      self.glow.position:copy(_v)
      self.glow.position.y += size * 0.4
      self.glow.scale:setScalar(size * 5)
      self.glow.material.opacity = 0.22 * w
      local _t12 = self.at
      if not T(_t12) then
        _t12 = THREE.Vector3.new()
        self.at = _t12
      end
      _t12:copy(_v)
    end
    local u = (t - OUT + 0.12) / 2.4
    local _t13 = if T(on) then self.at else on
    local _t14 = if T(_t13) then u > 0 else _t13
    local puff = if T(_t14) then u < 1 else _t14
    R.forEach(self.smoke, function(_, s, i)
      local k = u * 1.25 - i * 0.08
      local _t15 = if T(puff) then k > 0 else puff
      s.visible = if T(_t15) then k < 1 else _t15
      if not T(s.visible) then
        return
      end
      s.position:set(self.at.x + math.sin(k * 5 + i * 2) * 0.07, self.at.y + 0.08 + k * 1.1, self.at.z + math.cos(k * 4 + i) * 0.07)
      s.scale:setScalar(0.12 + k * 0.5)
      s.material.opacity = 0.42 * math.sin(math.pi * k)
    end)
  end
  Firebugs.sounds = function(self, on, t)
    local was = self.t0 or 0
    self.t0 = t
    if not T(on) or t < was then
      return
    end
    local function past(_, q) return was < q and t >= q end
    local v = math.pow(1 - self.lead.n.pos:distanceTo(G.player.pos) / 22, 1.5)
    if past(nil, 0.35) or past(nil, 0.95) or past(nil, STRIKE) then
      G.audio:noise(0.14, { vol = 0.1 * v, freq = 4200, q = 1.2 })
    end
    if past(nil, OUT - 0.1) then
      G.audio:noise(0.7, { vol = 0.13 * v, freq = 5600, q = 0.6 })
    end
  end
  E.Firebugs = Firebugs
end
