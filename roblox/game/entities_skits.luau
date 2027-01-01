-- Made from the web game's src/entities/skits.js by roblox/tools/build.mjs. Change that file, not this one.
--!nocheck
--!nolint
return function(R, M, W)
local E = M["entities/skits"]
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
  local lerp = M["core/util"].lerp
  local litMat = M["lib/builder"].litMat
  local texFromCanvas = M["lib/textures"].texFromCanvas
  local pointInPoly = M["entities/player"].pointInPoly
  local function pick(_, a) return a[math.floor(random() * len(a)) + 1] end
  local function ss(_, a, b, x)
    local t = clamp(nil, ((x or nan) - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)
  end
  local LEN = 0.8
  local WIDE = 0.29
  local HIGH = 0.27
  local GAP = 1.36
  local FREE = { "walk", "wait", "pause", "idle" }
  local PUT = { "วาง ๆ ๆ เดี๋ยวปลาตกใจ!", "ปลาก่อน! วางตู้ก่อน!" }
  local LIFT = { "นับสามนะ หนึ่ง สอง ฮึบ!", "เอ้า ยก! เบา ๆ นะ" }
  local FALLS = R.ord({
    tonor = { { "โอ๊ย!! ท่ออีกแล้ว!", "เฮ้ย! ฝาท่อไปไหน!", "อ้าว... ตุ้บ!" }, { "ทำเรื่องขอฝาท่อไปสามรอบแล้วนะ", "ประธานสบายดี ไม่ต้องถ่ายรูป", "วาระแรกของสภานักเรียน: ฝาท่อ", "ในนี้เย็นดีนะ จริง ๆ" }, { "ไม่มีใครเห็นใช่ม้าย...", "โอเค ไปต่อ งานสภารออยู่", "พรุ่งนี้จะเดินอีกฝั่ง... มั้ง" }, { "ขอบใจนะ! เรื่องนี้เก็บเป็นความลับด้วย", "ขอบคุณมาก! สมัยหน้าเลือกเราอีกนะ" } },
    snap = { { "เฮ้ย!! ใครผลัก!", "ว่าแล้ว! มันวางกับดักไว้!", "อ๊าก! ท่อมันรออยู่!" }, { "ใครอยู่ข้างบน! ตอบมา!", "ท่อนี้มันตามเรามาแน่ ๆ", "เมื่อวานรูมันอยู่ตรงโน้น... ขยับมาเองชัวร์", "อย่าเพิ่งขึ้น... เผื่อมันยังอยู่" }, { "ปลอดภัย... หรือเปล่า?", "มีคนมองอยู่ รู้สึกได้เลย", "รอบหน้าจะไม่หันหลัง... แต่ก็ต้องหันอยู่ดี" }, { "ขอบใจ... เดี๋ยว นายมาช่วยทันได้ไง?!", "ขอบใจนะ แต่ถอยไปสามก้าวก่อน" } }
  }, "tonor|snap")
  local REEK = { "เหม็นเน่า!!", "กลั้นหายใจ เดินเร็ว ๆ!", "แหวะ... ข้าวกล่องใครเนี่ย", "แมลงวันมาทั้งหมู่บ้านเลย", "โอ้โห กลิ่นขึ้นสมอง" }
  local EMPTY = { "ขยะทั้งโรงเรียนมาจบตรงนี้แหละ", "อึ๊บ! ถุงนี้หนักจัง", "แยกขยะกันมั่งก็ดีนะ" }
  local SHUT = { "ปรี๊ด!! ห้ามเข้า! ประตูปิดอยู่!", "ปรี๊ด! ถอยออกมาจากรั้วเลย!", "ปรี๊ด! ปีนไม่ได้นะ ครูเห็นอยู่!" }
  local SLOW = { "ปรี๊ด!! ขับช้า ๆ! หน้าโรงเรียน!", "ปรี๊ด! เบา ๆ หน่อย เด็กข้ามถนน!" }
  local SCARE = { "ใครอะ!!", "เดินตามเรามาใช่ม้าย!", "เมื่อกี้ได้ยินเสียงม้าย?", "อย่าเข้ามาเงียบ ๆ แบบนี้ดิ!" }
  local function fishGeo(self, body, fin)
    local P = {}
    local function add_(_, g, c)
      g = if T(g.index) then g:toNonIndexed() else g
      g:deleteAttribute("uv")
      local q = THREE.Color.new(c)
      local n = g.attributes.position.count
      local a = table.create(n * 3, 0)
      do
        for i = 0, math.ceil(n) - 1 do
          q:toArray(a, i * 3)
        end
      end
      g:setAttribute("color", THREE.BufferAttribute.new(a, 3))
      table.insert(P, g)
    end
    local function fan(_, cx, cy, r, a0, a1, c, w)
      if w == nil then
        w = 0.12
      end
      local v = {}
      local n = 12
      local function at(_, i)
        local a = a0 + (a1 - a0) * i / n
        local q = r * (1 + (if math.fmod(i, 2) ~= 0 then w else -w))
        return 0.004 * (if math.fmod(i, 2) ~= 0 then 1 else -1), cy + math.sin(a) * q, cx + math.cos(a) * q
      end
      do
        for i = 0, n - 1 do
          local a = { 0, cy, cx }
          local b = { at(nil, i) }
          local d = { at(nil, i + 1) }
          R.push(v, R.unpack(R.join_(true, a, true, b, true, d, true, a, true, d, true, b)))
        end
      end
      local g = THREE.BufferGeometry.new()
      g:setAttribute("position", THREE.Float32BufferAttribute.new(v, 3))
      g:computeVertexNormals()
      add_(nil, g, c)
    end
    do
      local g = THREE.SphereGeometry.new(1, 10, 7)
      g:scale(0.0095, 0.0125, 0.034)
      add_(nil, g, body)
    end
    fan(nil, -0.026, 0, 0.056, math.pi * 0.62, math.pi * 1.38, fin)
    fan(nil, -0.004, 0.006, 0.04, math.pi * 0.42, math.pi * 0.8, fin)
    fan(nil, 0, -0.006, 0.046, math.pi * 1.15, math.pi * 1.66, fin)
    for _, s in { 1, -1 } do
      local g = THREE.SphereGeometry.new(0.0028, 6, 5)
      g:translate(s * 0.0072, 0.003, 0.024)
      add_(nil, g, "#0c0c0e")
    end
    return mergeGeometries(nil, P)
  end
  local function tank(self)
    local g = THREE.Group.new()
    local P = {}
    local function box(_, c, x, y, z, w, h, d)
      local b = THREE.BoxGeometry.new(w, h, d):toNonIndexed()
      b:deleteAttribute("uv")
      b:translate(x, y, z)
      local q = THREE.Color.new(c)
      local n = b.attributes.position.count
      local a = table.create(n * 3, 0)
      do
        for i = 0, math.ceil(n) - 1 do
          q:toArray(a, i * 3)
        end
      end
      b:setAttribute("color", THREE.BufferAttribute.new(a, 3))
      table.insert(P, b)
    end
    box(nil, "#8a6238", 0, 0.011, 0, WIDE + 0.03, 0.022, LEN + 0.03)
    box(nil, "#d8c79a", 0, 0.031, 0, WIDE - 0.012, 0.018, LEN - 0.012)
    for _, y in { 0.026, HIGH + 0.018 } do
      for _, s in { 1, -1 } do
        box(nil, "#15161a", s * WIDE / 2, y, 0, 0.012, 0.012, LEN + 0.012)
        box(nil, "#15161a", 0, y, s * LEN / 2, WIDE + 0.012, 0.012, 0.012)
      end
    end
    for _, x in { 1, -1 } do
      for _, z in { 1, -1 } do
        box(nil, "#15161a", x * WIDE / 2, HIGH / 2 + 0.02, z * LEN / 2, 0.01, HIGH, 0.01)
      end
    end
    for _, k in { -1, 0, 1 } do
      box(nil, "#2c3a44", 0, 0.02 + (HIGH - 0.03) / 2, k * LEN / 4, WIDE - 0.01, HIGH - 0.03, 0.005)
    end
    for _, _t1 in { { -0.34, "#3f8a3a", 0.12 }, { -0.13, "#58a344", 0.09 }, { 0.06, "#3f8a3a", 0.13 }, { 0.33, "#6bb24c", 0.1 } } do
      local z, c, h = _t1[1], _t1[2], _t1[3]
      for _, d in { -0.012, 0, 0.012 } do
        box(nil, c, -0.09 + d * 2, 0.04 + h / 2, add(z, d), 0.008, h * (1 - math.abs(d) * 18), 0.004)
      end
    end
    local solid = THREE.Mesh.new(mergeGeometries(nil, P), litMat(nil, { vertexColors = true }, { roughness = 0.6 }))
    solid.castShadow = true
    local water = THREE.Mesh.new(THREE.BoxGeometry.new(WIDE - 0.008, HIGH - 0.075, LEN - 0.008), THREE.MeshBasicMaterial.new({ color = 8376550, transparent = true, opacity = 0.2, depthWrite = false }))
    water.position.y = 0.04 + (HIGH - 0.075) / 2
    local glass = THREE.Mesh.new(THREE.BoxGeometry.new(WIDE, HIGH, LEN), THREE.MeshBasicMaterial.new({ color = 14677247, transparent = true, opacity = 0.13, depthWrite = false }))
    glass.position.y = 0.022 + HIGH / 2
    glass.renderOrder = 2
    g:add(solid, water, glass)
    local mat = litMat(nil, { vertexColors = true, side = THREE.DoubleSide }, { roughness = 0.45 })
    g.userData.fish = R.map(({ { "#b3121c", "#e8323a" }, { "#17318f", "#3a78e8" }, { "#e9e4da", "#f29ab8" }, { "#0f6a62", "#29c0a6" } }), function(_, _p2, i)
      local a, b = _p2[1], _p2[2]
      local m = THREE.Mesh.new(fishGeo(nil, a, b), mat)
      m.scale:setScalar(1.25)
      m.userData.z = (i - 1.5) * LEN / 4
      m.position:set(0, 0.14, m.userData.z)
      g:add(m)
      return m
    end)
    return g
  end
  local Skits = R.class("Skits")
  Skits.constructor = function(self, mgr)
    self.mgr = mgr
    self.up = true
    self.k = 1
    self.box = nil
    self.from = THREE.Vector3.new()
    self.airs = {}
  end
  Skits.init = function(self)
    self.a = self.mgr:get("sriphut")
    self.b = self.mgr:get("khaomi")
    self.box = tank(nil)
    self.box.visible = false
    self.mgr.scene:add(self.box)
    local c = W.document:createElement("canvas")
    c.width = 32
    c.height = 128
    local x = c:getContext("2d")
    local fade = x:createLinearGradient(0, 0, 0, 128)
    fade:addColorStop(0, "rgba(255,255,255,0)")
    fade:addColorStop(0.3, "#fff")
    fade:addColorStop(0.75, "#fff")
    fade:addColorStop(1, "rgba(255,255,255,0)")
    x.strokeStyle = fade
    x.lineWidth = 6
    x.lineCap = "round"
    x:beginPath()
    do
      for i = 0, 40 do
        x:lineTo(16 + math.sin(i / 40 * math.pi * 4) * 8, 6 + i * 2.9)
      end
    end
    x:stroke()
    local map = texFromCanvas(nil, c, { ["repeat"] = false })
    self:stink(map)
    for _, n in iter(self.mgr.list) do
      if T(n.def.smell) then
        local g = THREE.Group.new()
        g.visible = false
        self.mgr.scene:add(g)
        do
          for i = 0, 2 do
            local s = THREE.Sprite.new(THREE.SpriteMaterial.new({ map = map, color = 12174442, transparent = true, depthWrite = false, opacity = 0 }))
            s.scale:set(0.1, 0.38, 1)
            g:add(s)
          end
        end
        R.dyn(self.airs, "push", { n = n, g = g })
      end
    end
  end
  Skits.stink = function(self, map)
    local d = G.world.spots.dump
    local N = 70
    local g = THREE.BufferGeometry.new()
    if not d then
      return
    end
    g:setAttribute("position", THREE.Float32BufferAttribute.new(table.create(N * 3, 0), 3))
    local flies = THREE.Points.new(g, THREE.PointsMaterial.new({ color = 789516, size = 0.035, transparent = true, opacity = 0.9, depthWrite = false }))
    local fume = THREE.Group.new()
    flies.frustumCulled = false
    fume.visible = false
    flies.visible = false
    do
      for i = 0, 8 do
        local s = THREE.Sprite.new(THREE.SpriteMaterial.new({ map = map, color = 11124046, transparent = true, depthWrite = false, opacity = 0 }))
        s.scale:set(0.34, 1.5, 1)
        fume:add(s)
      end
    end
    self.mgr.scene:add(flies, fume)
    fume.position:set(d.x, d.y, d.z)
    self.heap = R.merge(d, {
      flies = flies,
      fume = fume,
      seeds = R.A_from({ length = N }, function(_) return { random() * 6.28, 0.6 + random() * 3.6, 0.5 + random() * 1.5, 0.7 + random() * 1.6, random() * 6.28 } end),
      hum = 0,
      say = 0,
      day = -1
    })
  end
  Skits.reeks = function(self, dt)
    local h = self.heap
    local p = G.player
    if not h then
      return
    end
    local d = hypot(p.pos.x - h.x, p.pos.z - h.z)
    local on = d < 34 and math.abs(p.pos.y - h.y) < 9
    local _t3 = on
    h.fume.visible = _t3
    h.flies.visible = _t3
    local near = if on and not G.cutCam then clamp(nil, (9 - d) / 5, 0, 1) else 0
    h.k = damp(nil, if (h.k or 0) ~= 0 then h.k else 0, near, 3, dt)
    G.hud:stink(h.k)
    if not on then
      return
    end
    local t = G.time
    local a = h.flies.geometry.attributes.position
    R.forEach(h.seeds, function(_, _p4, i)
      local o, r, y, w, q = _p4[1], _p4[2], _p4[3], _p4[4], _p4[5]
      local u = o + t * w
      local e = math.sin(t * 5.3 * w + q)
      a:setXYZ(i, h.x + math.cos(u) * r * 0.62 + e * 0.16, h.y + y + math.sin(t * 3.1 * w + q) * 0.3, h.z + math.sin(u * 1.13 + q) * r + math.cos(t * 6.1 * w + o) * 0.14)
    end)
    a.needsUpdate = true
    R.forEach(h.fume.children, function(_, s, i)
      local k = math.fmod(t * 0.16 + i / 9, 1)
      local b = i * 2.4
      s.position:set(math.cos(b) * (0.5 + math.fmod(i, 3) * 0.5), 0.9 + k * 2.6, math.sin(b) * (0.6 + math.fmod(i, 4) * 0.75))
      s.material.opacity = 0.5 * math.sin(math.pi * k) * clamp(nil, (34 - d) / 10, 0, 1)
    end)
    local _t5 = h.hum - dt
    h.hum = _t5
    if _t5 <= 0 and d < 11 then
      h.hum = 0.22 + random() * 0.4
      local f = 170 + random() * 90
      G.audio:tone(f, 0.34, { type = "sawtooth", vol = 0.016 * math.pow(1 - d / 11, 1.5), slide = (random() - 0.5) * 50 })
    end
    if d < 6 and h.day ~= G.clock.day and not G.cutCam and p.control then
      h.day = G.clock.day
      G.hud:notify("🤢 <b>กองขยะ</b> เหม็นเน่ามาก! ขยะทั้งโรงเรียนมาทิ้งที่นี่", "bad", 4)
    end
    local _t6 = h.say - dt
    h.say = _t6
    if _t6 <= 0 then
      h.say = 0.5
      for _, n in iter(self.mgr.list) do
        if not n.present or not R.includes(FREE, n.state) or (n.talkT or nan) > 0 or (t or nan) < (n.reekT or 0) or T(n.def.smell) then
          continue
        end
        local dx = n.pos.x - h.x
        local dz = n.pos.z - h.z
        if dx * dx + dz * dz > 100 or n.pos:distanceTo(p.pos) > 26 then
          continue
        end
        n.reekT = t + 70
        h.say = 5
        n:say(pick(nil, if n.type == "janitor" then EMPTY else REEK), 2.4)
        break
      end
    end
  end
  Skits.keepOut = function(self)
    local W_ = G.world.spots.wat
    local p = G.player
    local _t7 = p.pos
    local x = _t7.x
    local z = _t7.z
    if x < 134 or x > 322 or z < 20 or z > 105 or G.cutCam then
      return
    end
    for _, _t8 in { { 0.7, 0 }, { -0.7, 0 }, { 0, 0.7 }, { 0, -0.7 } } do
      local a, b = _t8[1], _t8[2]
      if not pointInPoly(nil, x + a, z + b, W_.poly) then
        return
      end
    end
    if T(p.vehicle) then
      G.vehicles:exit(p, true)
    end
    p.climb = nil
    p:spawn(R.index(W_.apron, 0), G.terrain:h(R.unpack(W_.apron)) + 0.1, R.index(W_.apron, 1), math.pi)
    G.hud:notify("โรงเรียนวัดไม้เรียง<b>ยังไม่เปิดให้เข้า</b> ออกมารอหน้าประตูก่อนนะ", "", 4)
  end
  Skits.watch = function(self, dt)
    local n = self.mgr:get("mee")
    local W_ = G.world.spots.wat
    local p = G.player
    if not T(n) or not n.present or (n.out or 0) ~= 0 or not R.includes(FREE, n.state) or n.goalKey ~= "watgate" or (n.talkT or nan) > 0 or G.cutCam then
      return
    end
    local d = n.pos:distanceTo(p.pos)
    local v = p.vehicle
    if (d or nan) > 30 then
      return
    end
    if n.state == "idle" and not self.met and (d or nan) < 9 and not T(v) then
      self.met = true
      n:say("หยุดก่อน โรงเรียนยังไม่เปิดนะ", 3)
      return
    end
    local dx = p.pos.x - W_.gate[1]
    local dz = p.pos.z - W_.gate[2]
    local c = math.cos(W_.rot)
    local s = math.sin(W_.rot)
    local u = dx * c - dz * s
    local w = dx * s + dz * c
    local why = if T(v) then if math.abs(if (v.speed or 0) ~= 0 then v.speed else 0) > 15 and (d or nan) < 22 then SLOW else nil else if (math.abs(u) < 3.6 and w > -0.95) or ((d or nan) < 22 and p.climb) then SHUT else nil
    if not why or (G.time or nan) < (self.blowT or 0) then
      return
    end
    self.blowT = G.time + 7
    G.audio:whistle(n.pos)
    n:say(pick(nil, why), 2.6)
    n.model:set("point", true)
    W.setTimeout(nil, function(_) return n.model:set("point", false) end, 1300)
    n.heading = math.atan2(p.pos.x - n.pos.x, p.pos.z - n.pos.z)
  end
  Skits.goal = function(self, n)
    if T(self.up) then
      return if n == self.b then { key = "carry", type = "carry" } else { key = "patrol", type = "patrol", route = n.def.route }
    end
    local h = self.box.rotation.y
    local s = if n == self.b then 1 else -1
    local p = self.box.position
    local x = p.x + math.sin(h) * s * GAP / 2
    local z = p.z + math.cos(h) * s * GAP / 2
    return R.nul({ key = "totank", type = "spot", x = x, y = p.y, z = z, h = h + (if s > 0 then math.pi else 0), pose = nil }, "pose")
  end
  Skits.reset = function(self)
    self.up = not ((self.a or 0) ~= 0 and R.some(({ self.a, self.b }), function(_, n) return if (n.out or 0) ~= 0 then n.outDay == G.clock.day else n.out end))
    self.k = 1
    if not T(self.up) and not T(self.box.visible) then
      local w = G.world.nav.nodes[ix(G.world.nav:id(R.index(self.a.def.route, 0)))]
      self.box.position:set(w.x, w.y, w.z)
      self.box.visible = true
    end
  end
  Skits.join = function(self, n)
    n.state = "carry"
    n.path = nil
    n.targetHeading = nil
    if not self.a.present then
      n:hide()
      return
    end
    n:appear(self.a.pos.x - math.sin(self.a.heading) * GAP, self.a.pos.y, self.a.pos.z - math.cos(self.a.heading) * GAP, self.a.heading)
  end
  Skits.holds = function(self, n)
    local _t9 = if T(self.up) then self.a.present else self.up
    local _t10 = if T(_t9) then self.b.present else _t9
    return if T(_t10) then n == self.a or n == self.b else _t10
  end
  Skits.listening = function(self, n)
    local _t11 = if T(self.up) then n == self.a or n == self.b else self.up
    return if T(_t11) then self.a.heed or self.b.heed else _t11
  end
  Skits.trail = function(self, n, dt)
    local a = self.a
    local px = n.pos.x
    local pz = n.pos.z
    local dx = px - a.pos.x
    local dz = pz - a.pos.z
    local d = hypot(dx, dz)
    if d < 0.05 then
      dx = -math.sin(a.heading)
      dz = -math.cos(a.heading)
      d = 1
    end
    n.pos.x = a.pos.x + dx / d * GAP
    n.pos.z = a.pos.z + dz / d * GAP
    self.mgr:settle(n, a.pos.y, dt)
    return math.min(3, hypot(n.pos.x - px, n.pos.z - pz) / math.max(dt, 0.001))
  end
  Skits.hold = function(self, n, dt)
    local o = if n == self.a then self.b else self.a
    local m = n.model
    local dx = o.pos.x - n.pos.x
    local dz = o.pos.z - n.pos.z
    local h = math.atan2(dx, dz)
    local p = G.player.pos
    n.heading = h
    n.targetHeading = nil
    m:set("carry", true)
    local mx = n.pos.x - (n.hx or n.pos.x)
    local mz = n.pos.z - (n.hz or n.pos.z)
    n.hx = n.pos.x
    n.hz = n.pos.z
    if math.abs(mx) + math.abs(mz) > 0.0001 then
      m.back = if mx * dx + mz * dz < 0 then -1 else 1
    end
    local look = 0
    if (n.talkT or nan) > 0 then
      look = math.atan2(p.x - n.pos.x, p.z - n.pos.z) - h
      look = clamp(nil, math.atan2(math.sin(look), math.cos(look)), -1.15, 1.15)
    end
    m.lookYaw = damp(nil, if (m.lookYaw or 0) ~= 0 then m.lookYaw else 0, look, 6, dt)
  end
  Skits.letGo = function(self, n)
    local m = n.model
    m:set("carry", false)
    m.back = 1
    m.lookYaw = 0
  end
  Skits.put = function(self)
    local a = self.a
    local b = self.b
    local q = self.box
    self.up = false
    self.still = 0
    if b.present or a.present then
      local P = G.physics
      local x = q.position.x
      local z = q.position.z
      q.position.y = P:groundAt(x, z, q.position.y, 0) + 0.035
      q.rotation.x = 0
      q.rotation.z = 0
      G.audio:thud(q.position, 0.3)
    end
    for _, n in { a, b } do
      self:letGo(n)
      if n.state == "carry" then
        n.state = "idle"
      end
      if R.includes(FREE, n.state) then
        n.goalKey = ""
        if n.present and not ((n.out or 0) ~= 0) then
          n:say(pick(nil, PUT), 2.2)
        end
      end
    end
  end
  Skits.carry = function(self, dt)
    local a = self.a
    local b = self.b
    local q = self.box
    if not (a and a ~= 0) then
      return
    end
    if T(self.up) then
      if not a.present and not b.present then
        q.visible = false
        return
      end
      if a.present and not b.present and not ((b.out or 0) ~= 0) then
        R.dyn(self, "join", b)
      end
      if not a.present and b.present and b.state == "carry" then
        b:hide()
        return
      end
      if a.scripted or b.scripted or (a.out or 0) ~= 0 or (b.out or 0) ~= 0 or not R.includes(FREE, a.state) or b.state ~= "carry" then
        if b.present and b.state ~= "carry" and b.goalKey == "carry" and R.includes(FREE, b.state) and not ((b.out or 0) ~= 0) then
          R.dyn(self, "join", b)
        else
          self:put()
          return
        end
      end
      q.visible = true
      self.k = math.min(1, self.k + R.num(dt) / 0.5)
      local A = a.model.reach
      local B = b.model.reach
      local ya = a.pos.y + A[2]
      local yb = b.pos.y + B[2]
      local k = ss(nil, 0, 1, self.k)
      local sway = math.sin(G.time * 5.2) * 0.012 * clamp(nil, a.model.speed, 0, 1)
      local x = (a.pos.x + b.pos.x) / 2
      local y = (ya + yb) / 2 - 0.02
      local z = (a.pos.z + b.pos.z) / 2
      q.position:set(lerp(nil, self.from.x, x, if (self.k or nan) < 1 then k else 1), lerp(nil, self.from.y, y, if (self.k or nan) < 1 then k else 1), lerp(nil, self.from.z, z, if (self.k or nan) < 1 then k else 1))
      q.rotation.order = "YXZ"
      q.rotation.y = math.atan2(b.pos.x - a.pos.x, b.pos.z - a.pos.z)
      q.rotation.x = math.atan2(ya - yb, GAP) * k
      q.rotation.z = sway
    else
      if not a.present and not b.present then
        if not ((a.out or 0) ~= 0) and not ((b.out or 0) ~= 0) then
          self.up = true
        end
        return
      end
      local function at(_, n)
        local _t12 = n.present and not ((n.out or 0) ~= 0) and not n.scripted and n.state == "idle" and n.goalKey == "totank" and n.goal
        return if T(_t12) then hypot(n.pos.x - n.goal.x, n.pos.z - n.goal.z) < 0.3 else _t12
      end
      self.still = if T(at(nil, a)) and T(at(nil, b)) then (if (self.still or 0) ~= 0 then self.still else 0) + R.num(dt) else 0
      if (self.still or nan) > 0.9 then
        self.up = true
        self.k = 0
        self.from:copy(q.position)
        a.goalKey = ""
        b.goal = { key = "carry", type = "carry" }
        b.goalKey = "carry"
        b.state = "carry"
        a:say(pick(nil, LIFT), 2.2)
      end
    end
    if q.position:distanceToSquared(G.camera.position) < 900 then
      R.forEach(q.userData.fish, function(_, f, i)
        local t = G.time * (0.5 + i * 0.09) + i * 2.1
        local u = math.sin(t)
        local turn = math.cos(t)
        f.position:set(u * 0.085, 0.13 + math.sin(t * 1.7 + i) * 0.025, f.userData.z + math.sin(t * 0.6) * 0.03)
        f.rotation:set(0, math.atan2(clamp(nil, turn * 4, -1, 1), 0.25) + math.sin(G.time * 9 + i) * 0.12, 0)
      end)
    end
  end
  Skits.trip = function(self, n)
    n.state = "drain"
    n.path = nil
    n.trip = { s = 0, t = 0, v = 0, said = 0, q = G.world.spots.drains[n.def.trips] }
  end
  Skits.inDrain = function(self, n) return n.state == "drain" and n.trip.s == 2 end
  Skits.help = function(self, n)
    if self:inDrain(n) then
      n.trip.helped = true
      n.trip.t = 99
    end
  end
  Skits.thanks = function(self, n) return pick(nil, FALLS[ix(n.id)][4]) end
  Skits.tripStep = function(self, n, dt)
    local D = n.trip
    local q = D.q
    local m = n.model
    local cx = (q.x0 + q.x1) / 2
    local cz = (q.z0 + q.z1) / 2
    local dx, dz = q.dir[1], q.dir[2]
    local half = (if T(dx) then q.x1 - q.x0 else q.z1 - q.z0) / 2
    local near = n.pos:distanceTo(G.player.pos) < 22
    local _t13 = FALLS[ix(n.id)]
    local fall, down, out = _t13[1], _t13[2], _t13[3]
    local px = n.pos.x - cx
    local pz = n.pos.z - cz
    local u = px * dx + pz * dz
    local v = px * dz - pz * dx
    local function go(_, a, b)
      if b == nil then
        b = 0
      end
      n.pos.x = cx + dx * a + dz * b
      n.pos.z = cz + dz * a - dx * b
    end
    D.t += dt
    if D.s == 0 then
      if n.heed then
        return 0
      end
      n.heading = math.atan2(dx, dz)
      go(nil, u + 1.25 * (dt or nan), damp(nil, v, 0, 6, dt))
      n.pos.y = q.y
      if u > 0.1 - half then
        D.s = 1
        D.t = 0
        m:set("air", true)
        m.airV = -1
        n:say(pick(nil, fall), 2.6)
      end
      return 1.25
    end
    if D.s == 1 then
      go(nil, math.min(0, u + 1.3 * (dt or nan)), v)
      D.v -= 13 * (dt or nan)
      n.pos.y += R.num(D.v) * (dt or nan)
      if n.pos.y <= (q.floor or nan) then
        n.pos.y = q.floor
        D.s = 2
        D.t = 0
        D.stay = 4.5 + random() * 2
        m:set("air", false)
        m.landDip = 1
        m.landAmt = 1
        if near then
          G.audio:thud(n.pos)
        end
      end
      return 0
    end
    if D.s == 2 then
      go(nil, damp(nil, u, 0, 8, dt))
      n.pos.y = q.floor
      if n.heed and not ((D.helped or 0) ~= 0) then
        D.t = math.min(D.t, R.num(D.stay) - 1)
        return 0
      end
      if (D.t or nan) > 2.7 and not ((D.said or 0) ~= 0) then
        D.said = 1
        n:say(pick(nil, down), 3)
        if near then
          m:set("wave", true)
          W.setTimeout(nil, function(_) return m:set("wave", false) end, 1500)
        end
      end
      if (D.t or nan) > (D.stay or nan) then
        D.s = 3
        D.t = 0
        D.u = u
        m.climbKind = "climb"
        n.heading = math.atan2(dx, dz)
        m:set("wave", false)
      end
      return 0
    end
    if D.s == 3 then
      local k = math.min(1, D.t / (if (D.helped or 0) ~= 0 then 0.75 else 1.2))
      m.climbT = k
      n.pos.y = lerp(nil, q.floor, q.y, ss(nil, 0.1, 0.72, k))
      go(nil, lerp(nil, D.u, half + 0.42, ss(nil, 0.45, 1, k)))
      if k >= 1 then
        m.climbT = nil
        m.landDip = 0.6
        m.landAmt = 0.4
        D.s = 4
        D.t = 0
        if not ((D.helped or 0) ~= 0) then
          n:say(pick(nil, out), 2.8)
        end
      end
      return 0
    end
    if (D.t or nan) < 1.4 or n.heed then
      return 0
    end
    n.trip = nil
    n.patrolI += 1
    self.mgr:requestPath(n, G.world.nav:id(S(q.id) .. "B"))
    return 0
  end
  Skits.nervous = function(self, n, dt)
    local p = G.player.pos
    local m = n.model
    local calm = (n.talkT or nan) > 0 or (not R.includes(FREE, n.state) and n.state ~= "drain")
    local _t14 = (n.lookT or 0) - (dt or nan)
    n.lookT = _t14
    if _t14 <= 0 then
      n.lookT = 0.35 + random() * 1.1
      local a = random()
      n.lookTo = if a < 0.2 then 0 else (if a < 0.6 then 1 else -1) * (0.6 + random() * 0.75)
    end
    m.lookYaw = damp(nil, if (m.lookYaw or 0) ~= 0 then m.lookYaw else 0, if calm then 0 else n.lookTo, 11, dt)
    if n.present and not calm and not n.heed and not n.trip and (G.time or nan) > (n.scareT or 0) and n.pos:distanceTo(p) < 4.2 and not T(G.player.vehicle) then
      n.scareT = G.time + 16
      n.lookTo = 0
      m.landDip = 0.8
      m.landAmt = 0.35
      n:say(pick(nil, SCARE), 2.4)
    end
  end
  Skits.untrip = function(self, n)
    if not n.trip then
      return
    end
    n.trip = nil
    n.model.climbT = nil
    n.model:set("air", false)
    n.model:set("wave", false)
  end
  Skits.cheer = function(self, dt)
    local _t15 = self.fan
    if not ((_t15 or 0) ~= 0) then
      _t15 = R.find(self.mgr.list, function(_, n) return n.def.cheers end)
      self.fan = _t15
    end
    local b = _t15
    local a = if (b or 0) ~= 0 then self.mgr:get(b.def.cheers.who) else b
    local _t17 = not (a and a ~= 0)
    if not _t17 then
      local _t16 = (if (self.cheerT or 0) ~= 0 then self.cheerT else 0) - (dt or nan)
      self.cheerT = _t16
      _t17 = _t16 > 0
    end
    if _t17 then
      return
    end
    if self.reply then
      self.reply = false
      self.cheerT = 14
      if a.present and a.state ~= "fall" then
        a:say(pick(nil, { "ขอบใจ! อีกรอบเดียว!", "เห็นแล้ว ๆ!", "เก็บน้ำไว้ให้ด้วย!" }), 2.4)
      end
      return
    end
    if b.goalKey ~= "cheers" or b.state ~= "idle" or b.heed or not a.present or a.state == "fall" or a.pos:distanceTo(b.pos) > 8 then
      return
    end
    b.targetHeading = math.atan2(a.pos.x - b.pos.x, a.pos.z - b.pos.z)
    b.model:set("wave", true)
    W.setTimeout(nil, function(_) return b.model:set("wave", false) end, 1700)
    b:say(pick(nil, { "แดน สู้ ๆ!", "แดน! อีกรอบเดียว!", "ไวกว่าเมื่อวานอีก!", "น้ำอยู่นี่นะ!" }), 2.4)
    self.reply = true
    self.cheerT = 1.6
  end
  Skits.update = function(self, dt)
    self:carry(dt)
    self:reeks(dt)
    self:cheer(dt)
    self:keepOut()
    self:watch(dt)
    local p = G.player
    local q = R.find(R.O_values(G.world.spots.drains), function(_, d) return p.pos.x > d.x0 - 0.1 and p.pos.x < d.x1 + 0.1 and p.pos.z > d.z0 - 0.1 and p.pos.z < d.z1 + 0.1 end)
    if T(q) and not T(p.vehicle) and p.onGround and p.pos.y < q.y - 0.5 and p.pos.x > q.x0 - 0.1 and p.pos.x < q.x1 + 0.1 and p.pos.z > q.z0 - 0.1 and p.pos.z < q.z1 + 0.1 then
      if not self.fell then
        self.fell = true
        G.audio:thud()
        G.hud:notify("ตกท่อ! <b>กดกระโดด</b>เพื่อปีนขึ้น", "", 3.5)
      end
    elseif p.onGround then
      self.fell = false
    end
    for _, _t18 in self.airs do
      local n = _t18.n
      local g = _t18.g
      local d = if n.present and n.state ~= "fall" and not ((n.out or 0) ~= 0) then n.pos:distanceTo(p.pos) else 99
      local on = d < 13
      g.visible = on
      if not on then
        continue
      end
      local low = if (n.model.blend.sit or nan) > 0.5 or (n.model.blend.crouch or nan) > 0.5 then 0.45 else 0
      local H = n.model.H - low
      g.position:copy(n.pos)
      R.forEach(g.children, function(_, s, i)
        local t = math.fmod(G.time * 0.42 + i / 3, 1)
        s.position:set(math.sin(i * 2.1 + 0.6) * 0.24, H * 0.72 + t * 0.62, math.cos(i * 2.1 + 0.6) * 0.24)
        s.material.opacity = 0.62 * math.sin(math.pi * t) * clamp(nil, (13 - d) / 4, 0, 1)
      end)
      if d < 2 and n.smeltDay ~= G.clock.day and not G.cutCam and p.control then
        n.smeltDay = G.clock.day
        G.hud:notify("💨 กลิ่นโคลนกับเหงื่อจาก <b>" .. S(n.name) .. "</b> " .. S(n.def.smell), "", 3.5)
      end
    end
  end
  E.Skits = Skits
end
