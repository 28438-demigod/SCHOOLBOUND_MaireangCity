-- Made from the web game's src/game/farm.js by roblox/tools/build.mjs. Change that file, not this one.
--!nocheck
--!nolint
return function(R, M, W)
local E = M["game/farm"]
local len, ix, T, S, add, iter, nan = R.len, R.ix, R.T, R.S, R.add, R.iter, 0 / 0
local function round(x) return math.floor(x + 0.5) end
local function trunc(x) return x < 0 and math.ceil(x) or math.floor(x) end
local function hypot(a, b) return math.sqrt(a * a + b * b) end
local random = R.random
  local THREE = M["lib/three"]
  local G = M["core/game"].G
  local fmtMoney = M["core/util"].fmtMoney
  local clamp = M["core/util"].clamp
  local litMat = M["lib/builder"].litMat
  local rim = M["lib/builder"].rim
  local saveGame = M["game/state"].saveGame
  local TREES = { { id = "durian", name = "ทุเรียน", seed = 150, sec = 720, n = 4, pays = 30, fruit = "#8f9a3a", r = 0.2, leaf = "#2f6b34", tall = 1.15 }, { id = "mangosteen", name = "มังคุด", seed = 90, sec = 480, n = 6, pays = 12, fruit = "#4a1f3c", r = 0.11, leaf = "#2b5b2f", tall = 0.9 }, { id = "rambutan", name = "เงาะ", seed = 60, sec = 300, n = 6, pays = 8, fruit = "#d23a2c", r = 0.1, leaf = "#4a8a3c", tall = 1 } }
  E.TREES = TREES
  local FISH = { { id = "nil", name = "ปลานิล", pays = 18, heal = 30, odds = 0.45 }, { id = "duk", name = "ปลาดุก", pays = 25, heal = 38, odds = 0.3 }, { id = "chon", name = "ปลาช่อน", pays = 40, heal = 50, odds = 0.18 }, { id = "buk", name = "ปลาสวายยักษ์", pays = 90, heal = 80, odds = 0.07 } }
  E.FISH = FISH
  local BAIT = R.ord({ price = 10, n = 5 }, "price|n")
  local FERT = 25
  local HEN = 120
  local FEED = 15
  local EGG = 6
  local FULL = 3
  local LAYS = 120
  local FED = 600
  local NEST = 30
  local FEATHERS = { "#b5622d", "#f1ece0", "#3a2a22" }
  local YELLOW = "#ffd21f"
  local function pickOf(_, a) return a[math.floor(random() * #a) + 1] end
  local function clockOf(_, s) return S(math.floor(s / 60)) .. ":" .. R.padStart(S(math.floor(math.fmod(s, 60))), 2, "0") end
  local function now(_) return math.floor(W.Date:now() / 1000) end
  local ROUND = R.ord({ x0 = -600, x1 = 466, z0 = -330, z1 = 700 }, "x0|x1|z0|z1")
  local Farm = R.class("Farm")
  Farm.constructor = function(self, scene)
    self.scene = scene
    self.trees = {}
    self.pens = {}
    self.fishing = nil
    self.riding = false
    self.t = 0
    self.cook = nil
    self.stop = G.world.spots.stops[1]
    G.interact:provider(function(_, x, y, z) return self:offers(x, z) end)
  end
  Farm.get_acre = function(self)
    local _t1 = G.state.farm
    if not T(_t1) then
      _t1 = {}
      G.state.farm = _t1
    end
    local s = _t1
    for _, k in { "bait", "fert", "feed", "hens", "eggs" } do
      local _t2 = R.index(s, k)
      if not ((_t2 or 0) ~= 0) then
        _t2 = 0
        s[k] = _t2
      end
    end
    local _t3 = s.seeds
    if not ((_t3 or 0) ~= 0) then
      _t3 = {}
      s.seeds = _t3
    end
    local _t4 = s.fish
    if not _t4 then
      _t4 = {}
      s.fish = _t4
    end
    local _t5 = s.fruit
    if not T(_t5) then
      _t5 = {}
      s.fruit = _t5
    end
    local _t6 = s.beds
    if not _t6 then
      _t6 = {}
      s.beds = _t6
    end
    local _t7 = s.pens
    if not _t7 then
      _t7 = {}
      s.pens = _t7
    end
    return s
  end
  Farm.here = function(self, p, m)
    if m == nil then
      m = 6
    end
    local h = G.world.spots.home
    local q = h.plot
    local x = p.x - h.x
    local z = p.z - h.z
    return x > q.x0 - m and x < q.x1 + m and z > q.z0 - m and z < q.z1 + m
  end
  Farm.get_uncle = function(self) return G.npcs:get("ood") end
  Farm.rides = function(self, n)
    local list = R.map(R.filter(G.world.spots.stops, function(_, s) return s ~= self.stop end), function(_, s) return { s.label, function(_) return self:ride(n, s) end } end)
    return list
  end
  Farm.ride = function(self, n, to)
    local p = G.player
    local T_ = G.talk
    if (G.conduct.stars or nan) > 0 then
      T_:they("ไปก่อโหรมาลูก เขาตามอยู่ ลุงไม่เอาด้วยนะ หนีให้พ้นก่อนค่อยมา", 3.4)
      T_["then"](T_, 3, function(_) return T_:drop() end)
      return
    end
    if G.missions.active then
      T_:they("ทำงานที่รับไว้ให้เสร็จก่อนลูก ลุงรอได้", 3)
      T_["then"](T_, 2.6, function(_) return T_:drop() end)
      return
    end
    if self.riding or T(p.seat) or T(p.vehicle) then
      return
    end
    T_:drop()
    self.riding = true
    p.control = false
    p.vel:set(0, 0, 0)
    local line = pickOf(nil, if to.id == "home" then { "ขึ้นเลยลูก เดี๋ยวลุงไปส่งถึงหน้าบ้าน", "กลับบ้านน่ะหรือ ขึ้นมา ๆ" } else if to.id == "market" then { "ไปตลาดทานพอ จับราวแน่น ๆ นะ", "ตลาดยังไม่วาย ไปทันอยู่" } else { "ไปโรงเรียน นั่งดี ๆ นะลูก", "ขึ้นมา เดี๋ยวเข้าเรียนสาย" })
    n.talkT = 2.5
    n:say(line, 2.5)
    G.hud:subtitle(n.name, line, 2.5)
    W.setTimeout(nil, function(_)
      G.hud:fade(true)
      G.audio:stretch()
    end, 900)
    W.setTimeout(nil, function(_)
      self:go(to)
      local x, y, z, h = to.off[1], to.off[2], to.off[3], to.off[4]
      p:spawn(x, y, z, h)
      p.control = true
      self.riding = false
      G.ui:doSave()
      G.hud:fade(false)
      G.hud:banner(to.name, if to.id == "home" then "มีบ่อปลา แปลงปลูกต้นไม้ และคอกไก่" else if to.id == "market" then "ซื้อเหยื่อ เมล็ด ปุ๋ย ไก่ไข่ และขายของที่ได้จากบ้าน" else "ลุงอูดจอดรออยู่ตรงนี้", { time = 3.5 })
    end, 2100)
  end
  Farm.go = function(self, to)
    self.stop = to
    local n = self:get_uncle()
    if T(n) and not ((n.out or 0) ~= 0) then
      G.npcs:goNow(n)
    end
  end
  Farm.follow = function(self)
    local p = G.player.pos
    local function far(_, s) return hypot(s.x - p.x, s.z - p.z) end
    local b = self.stop
    for _, s in iter(G.world.spots.stops) do
      if far(nil, s) < far(nil, b) - 20 then
        b = s
      end
    end
    if b ~= self.stop and far(nil, self.stop) > 60 then
      self:go(b)
    end
  end
  Farm.offers = function(self, x, z)
    if not self:here(G.player.pos, 0) or T(G.player.seat) or self.cook then
      return nil
    end
    local H = G.world.spots.home
    local s = self:get_acre()
    local out = {}
    local function add_(_, at, r, label, run) return R.push(out, { x = R.index(at, 0), y = R.index(at, 1), z = R.index(at, 2), r = r, dy = 1.2, any = true, priority = 1, label = label, run = run }) end
    local f = self.fishing
    if f then
      return { { x = x, y = G.player.pos.y, z = z, r = 9, any = true, priority = 9, label = if (f.bite or nan) > 0 then "ดึงเบ็ด!" else "เก็บเบ็ด", run = function(_) return self:pull() end } }
    end
    add_(nil, H.fish, 1.5, if T(s.bait) then "ตกปลา (เหยื่อ " .. S(s.bait) .. ")" else "ตกปลา (ไม่มีเหยื่อ)", function(_) return self:cast() end)
    add_(nil, H.grill, 1.5, "ย่างของกิน", function(_) return self:grill() end)
    R.forEach(H.plots, function(_, at, i)
      if math.abs(at[1] - x) < 2.4 and math.abs(at[3] - z) < 2.4 then
        add_(nil, at, 2.3, self:bedLabel(i), function(_) return self:bed(i) end)
      end
    end)
    R.forEach(H.pens, function(_, q, i)
      if math.abs(R.index(q.at, 0) - x) < 2.6 and math.abs(R.index(q.at, 2) - z) < 2.6 then
        add_(nil, q.at, 1.9, self:penLabel(i), function(_) return self:pen(i) end)
      end
    end)
    return out
  end
  Farm.cast = function(self)
    local s = self:get_acre()
    local p = G.player
    local H = G.world.spots.home
    if not T(s.bait) then
      G.audio:fail()
      G.hud:notify("🎣 ไม่มี<b>เหยื่อตกปลา</b> <small>ซื้อได้ที่ตลาดทานพอ ให้ลุงอูดไปส่ง</small>", "", 4)
      return
    end
    s.bait -= 1
    local fx, fy, fz = H.float[1], H.float[2], H.float[3]
    local _t8 = math.atan2(fx - p.pos.x, fz - p.pos.z)
    p.yaw = _t8
    p.heading = _t8
    p.vel:set(0, 0, 0)
    p.model:set("point", true)
    if not self.rod then
      self:makeRod()
    end
    self.bob.visible = true
    self.rod.visible = true
    self.fishing = { t = 0, wait = 3 + random() * 6, bite = 0, x = p.pos.x, z = p.pos.z, fx = fx + (random() - 0.5) * 3, fy = fy, fz = fz + (random() - 0.5) * 2, tried = 0 }
    G.audio:splash()
    G.hud:notify("🎣 เหวี่ยงเบ็ดแล้ว รอปลากินเหยื่อ <small>ทุ่นจมเมื่อไหร่ รีบกด<b>ดึงเบ็ด</b></small>", "", 3.5)
  end
  Farm.pull = function(self)
    local f = self.fishing
    if not f then
      return
    end
    if (f.bite or nan) > 0 then
      local u = random()
      local k = FISH[1]
      for _, q in FISH do
        if u < (q.odds or nan) then
          k = q
          break
        end
        u -= q.odds
      end
      local s = self:get_acre()
      local _t10 = s.fish
      local _t11 = ix(k.id)
      local _t9 = s.fish[ix(k.id)]
      local _t13 = s.fish
      local _t14 = ix(k.id)
      local _t12 = s.fish[ix(k.id)]
      _t13[_t14] = (if (_t12 or 0) ~= 0 then _t12 else 0) + 1
      G.audio:splash()
      G.audio:pickup()
      G.hud:notify("🐟 ได้<b>" .. S(k.name) .. "</b>! <small>ย่างกินที่เตา หรือขายที่ตลาด (" .. S(fmtMoney(nil, k.pays)) .. ")</small>", "good", 3.5)
      G:emit("caught", k.id)
    else
      G.hud:notify("เก็บเบ็ดแล้ว")
    end
    self:reel()
  end
  Farm.reel = function(self)
    self.fishing = nil
    if self.rod then
      self.bob.visible = false
      self.rod.visible = false
    end
    G.player.model:set("point", false)
  end
  Farm.makeRod = function(self)
    local _t15 = THREE.Group.new()
    self.rod = _t15
    local r = _t15
    local stick = THREE.Mesh.new(THREE.CylinderGeometry.new(0.008, 0.02, 2.6, 6), litMat(nil, { color = 9067051 }))
    stick.position:set(0, 0.55, 1.05)
    stick.rotation.x = 1.05
    r:add(stick)
    self.line = THREE.Mesh.new(THREE.BoxGeometry.new(0.012, 0.012, 1), litMat(nil, { color = 15921902 }))
    local _t16 = THREE.Group.new()
    self.bob = _t16
    local b = _t16
    local lo = THREE.Mesh.new(THREE.SphereGeometry.new(0.07, 10, 8), litMat(nil, { color = 16777215 }))
    local hi = THREE.Mesh.new(THREE.SphereGeometry.new(0.062, 10, 8), litMat(nil, { color = 14690848 }))
    hi.position.y = 0.045
    b:add(lo, hi)
    self.scene:add(r, b)
    r:add(self.line)
  end
  Farm.fish = function(self, dt)
    local f = self.fishing
    local p = G.player
    if not f then
      return
    end
    if not p.control or (p.down or 0) ~= 0 or T(p.vehicle) or hypot(p.pos.x - f.x, p.pos.z - f.z) > 0.8 then
      if not T(G.ui.modal) then
        self:reel()
        return
      end
    end
    f.t += dt
    if (f.bite or nan) > 0 then
      f.bite -= dt
      if (f.bite or nan) <= 0 then
        f.bite = 0
        f.tried += 1
        if (f.tried or nan) > 1 then
          G.audio:fail()
          G.hud:notify("ปลากินเหยื่อหมดแล้ว หนีไปได้ <small>ดึงให้ไวกว่านี้</small>")
          self:reel()
          return
        end
        f.wait = f.t + 2 + random() * 4
      end
    elseif (f.t or nan) > (f.wait or nan) then
      f.bite = 1.6
      f.wait = 1000000000
      G.audio:splash()
      G.hud:subtitle("", "❗ ปลากินเบ็ด ดึงเลย!", 1.5)
    end
    local dip = if (f.bite or nan) > 0 then -0.1 + math.sin(f.t * 22) * 0.03 else math.sin(f.t * 2.2) * 0.015
    local r = self.rod
    self.bob.position:set(f.fx, f.fy + dip, f.fz)
    local H = if (p.model.H or 0) ~= 0 then p.model.H else 1.65
    r.position:set(p.pos.x, p.pos.y + H * 0.72, p.pos.z)
    r.rotation.y = p.heading
    local tip = { 0, 1.2, 2.2 }
    local c = math.cos(p.heading)
    local s = math.sin(p.heading)
    local dx = self.bob.position.x - r.position.x
    local dz = self.bob.position.z - r.position.z
    local to = { dx * c - dz * s, self.bob.position.y - r.position.y, dx * s + dz * c }
    local a = to[1] - tip[1]
    local b = to[2] - tip[2]
    local d = to[3] - tip[3]
    local _t17 = R.hypot(a, b, d)
    local L = if (_t17 or 0) ~= 0 then _t17 else 1
    self.line.position:set(tip[1] + a / 2, tip[2] + b / 2, tip[3] + d / 2)
    self.line.scale.z = L
    self.line.rotation.order = "YXZ"
    self.line.rotation:set(-math.asin(b / L), math.atan2(a, d), 0)
  end
  Farm.ripe = function(self, b) return now(nil) >= (b.due or nan) end
  Farm.bedLabel = function(self, i)
    local b = self:get_acre().beds["b" .. S(i)]
    if not T(b) then
      return "ปลูกต้นไม้"
    end
    local k = R.find(TREES, function(_, t) return t.id == b.k end)
    return if self:ripe(b) then "เก็บ" .. S(k.name) else if not ((b.fed or 0) ~= 0) and (self:get_acre().fert or 0) ~= 0 then "ใส่ปุ๋ย" .. S(k.name) .. " (มี " .. S(self:get_acre().fert) .. ")" else "ดูต้น" .. S(k.name)
  end
  Farm.bed = function(self, i)
    local s = self:get_acre()
    local b = s.beds["b" .. S(i)]
    if not T(b) then
      self:plant(i)
      return
    end
    local k = R.find(TREES, function(_, t) return t.id == b.k end)
    local left = b.due - now(nil)
    if left <= 0 then
      local _t19 = s.fruit
      local _t20 = ix(k.id)
      local _t18 = R.index(s.fruit, k.id)
      local _t22 = s.fruit
      local _t23 = ix(k.id)
      local _t21 = R.index(s.fruit, k.id)
      _t22[_t23] = add(if T(_t21) then _t21 else 0, k.n)
      b.at = now(nil)
      b.due = add(b.at, k.sec)
      b.fed = false
      b.crops = (if (b.crops or 0) ~= 0 then b.crops else 0) + 1
      G.audio:pickup()
      G.audio:rustle()
      G.hud:notify("🧺 เก็บ<b>" .. S(k.name) .. "</b>ได้ " .. S(k.n) .. " ลูก <small>ขายแม่ค้ารับซื้อผลไม้ที่ตลาดทานพอ ลูกละ " .. S(fmtMoney(nil, k.pays)) .. "</small>", "good", 3.5)
    elseif not ((b.fed or 0) ~= 0) and (s.fert or 0) ~= 0 then
      s.fert -= 1
      b.fed = true
      local q = math.ceil(left / 2)
      b.at -= left - q
      b.due = now(nil) + q
      G.audio:rustle()
      G.hud:notify("🌱 ใส่ปุ๋ยแล้ว โตเร็วขึ้นเท่าตัว <small>อีก " .. clockOf(nil, q) .. " นาทีออกผล</small>", "good")
    else
      G.hud:notify("🌳 ต้น" .. S(k.name) .. " อีก <b>" .. clockOf(nil, left) .. "</b> นาทีออกผล" .. (if (b.fed or 0) ~= 0 then " <small>(ใส่ปุ๋ยแล้ว)</small>" else " <small>ใส่ปุ๋ยแล้วเร็วขึ้นเท่าตัว</small>"))
    end
    self:show(i)
  end
  Farm.plant = function(self, i)
    local s = self:get_acre()
    local own = R.filter(TREES, function(_, t) return (s.seeds[ix(t.id)] or nan) > 0 end)
    if not (#own ~= 0) then
      G.audio:fail()
      G.hud:notify("🌱 ไม่มี<b>เมล็ด</b> <small>ตลาดทานพอมีเมล็ดทุเรียน เงาะ มังคุด</small>", "", 4)
      return
    end
    G.ui:menu({
      goods = true,
      title = "ปลูกต้นไม้",
      sub = "ออกผลได้เรื่อย ๆ หลังเก็บแล้ว",
      items = R.map(own, function(_, t)
      return {
        label = S(t.name) .. " (มี " .. S(s.seeds[ix(t.id)]) .. " เมล็ด)",
        desc = "ออกผลทุก " .. S(t.sec / 60) .. " นาที ครั้งละ " .. S(t.n) .. " ลูก · ใส่ปุ๋ยแล้วเร็วขึ้นเท่าตัว",
        onSelect = function(_)
        if not ((s.seeds[ix(t.id)] or nan) > 0) or s.beds["b" .. S(i)] then
          return
        end
        local _t24 = t.id
        s.seeds[ix(_t24)] -= 1
        s.beds["b" .. S(i)] = { k = t.id, at = now(nil), due = now(nil) + t.sec, fed = false, crops = 0 }
        G.audio:rustle()
        G.hud:notify("🌱 ปลูก<b>" .. S(t.name) .. "</b>แล้ว <small>อีก " .. S(t.sec / 60) .. " นาทีออกผล</small>", "good")
        self:show(i)
        saveGame(nil, G.state)
      end
      }
    end)
    })
  end
  Farm.stage = function(self, b)
    if not b then
      return ""
    end
    local k = R.find(TREES, function(_, t) return t.id == b.k end)
    return S(b.k) .. ":" .. S(if self:ripe(b) then 9 else if (b.crops or 0) ~= 0 then 5 else math.floor(clamp(nil, (now(nil) - b.at) / math.max(1, b.due - b.at), 0, 0.99) * 5))
  end
  Farm.show = function(self, i)
    local at = G.world.spots.home.plots[ix(i)]
    local b = self:get_acre().beds["b" .. S(i)]
    local key = self:stage(b)
    local old = self.trees[ix(i)]
    if old and old.key == key then
      return
    end
    if old and T(old.g) then
      self.scene:remove(old.g)
    end
    self.trees[ix(i)] = R.nul({ key = key, g = nil }, "g")
    if not b then
      return
    end
    local k = R.find(TREES, function(_, t) return t.id == b.k end)
    local n = R.num(R.split(key, ":")[2])
    local grown = if (b.crops or 0) ~= 0 then b.crops else n == 9
    local s = if (grown and grown ~= 0) then 1 else 0.16 + n * 0.17
    local g = THREE.Group.new()
    local H = 2.3 * k.tall * s
    local leaf = litMat(nil, { color = k.leaf }, { roughness = 0.85 })
    local bark = litMat(nil, { color = 7031859 })
    local yield_ = THREE.Group.new()
    local function put(_, geo, m, x, y, z, on)
      if on == nil then
        on = g
      end
      local q = THREE.Mesh.new(geo, m)
      q.position:set(x, y, z)
      q.castShadow = true
      on:add(q)
      return q
    end
    put(nil, THREE.CylinderGeometry.new(0.05 * s + 0.01, 0.1 * s + 0.015, H, 7), bark, 0, H / 2, 0)
    for _, _t25 in if k.id == "durian" then { { 0, 0.72, 0, 0.95 }, { 0, 1.02, 0, 0.72 }, { 0, 1.28, 0, 0.42 } } else { { 0, 0.95, 0, 0.92 }, { 0.45, 0.8, 0.2, 0.6 }, { -0.4, 0.85, -0.25, 0.62 }, { 0.05, 1.2, 0.05, 0.6 } } do
      local x, y, z, r = _t25[1], _t25[2], _t25[3], _t25[4]
      local q = put(nil, THREE.SphereGeometry.new(r * s, 10, 8), leaf, x * s, y * H, z * s)
      q.scale.y = 0.72
    end
    if n == 9 then
      do
        for j = 0, math.ceil(k.n) - 1 do
          local a = j / R.num(k.n) * math.pi * 2 + 0.4
          local r = if k.id == "durian" then 0.56 else 0.95
          local y = if k.id == "durian" then 0.5 + j % 2 * 0.1 else 0.72 + j % 3 * 0.13
          put(nil, THREE.SphereGeometry.new(k.r, 9, 7), litMat(nil, { color = k.fruit }, { roughness = 0.7 }), math.cos(a) * r, y * H, math.sin(a) * r, yield_).scale.y = if k.id == "durian" then 1.25 else 1
        end
      end
    end
    if n == 9 then
      g:add(yield_)
      rim(nil, yield_, true, 0.025)
    end
    g.position:set(at[1], at[2] + 0.08, at[3])
    g.rotation.y = R.num(i) * 1.3
    self.scene:add(g)
    self.trees[ix(i)].g = g
  end
  Farm.penOf = function(self, i)
    local s = self:get_acre()
    local _t26 = "p" .. S(i)
    local _t27 = s.pens[_t26]
    if not _t27 then
      _t27 = { n = 0, fed = 0, at = now(nil), eggs = 0 }
      s.pens[_t26] = _t27
    end
    local q = _t27
    local t = now(nil)
    local to = math.min(t, q.fed)
    if to > (q.at or nan) then
      q.eggs = math.min(NEST, q.eggs + R.num(q.n) * (to - q.at) / LAYS)
    end
    q.at = t
    return q
  end
  Farm.penLabel = function(self, i)
    local q = self:penOf(i)
    local s = self:get_acre()
    local e = math.floor(q.eggs)
    if (e and e ~= 0) then
      return "เก็บไข่ " .. S(e) .. " ฟอง"
    end
    if T(q.n) and (q.fed or nan) < now(nil) and (s.feed or 0) ~= 0 then
      return "ให้อาหารไก่ (มี " .. S(s.feed) .. ")"
    end
    if (s.hens or 0) ~= 0 and (q.n or nan) < FULL then
      return "ปล่อยไก่เข้าคอก (มี " .. S(s.hens) .. ")"
    end
    return "ดูคอก " .. S(i + 1)
  end
  Farm.pen = function(self, i)
    local q = self:penOf(i)
    local s = self:get_acre()
    local e = math.floor(q.eggs)
    if (e and e ~= 0) then
      q.eggs -= e
      s.eggs += e
      G.audio:pickup()
      G.hud:notify("🥚 เก็บไข่ได้ <b>" .. S(e) .. "</b> ฟอง <small>ปิ้งกิน หรือขายฟองละ " .. S(fmtMoney(nil, EGG)) .. "</small>", "good")
    elseif T(q.n) and (q.fed or nan) < now(nil) and (s.feed or 0) ~= 0 then
      s.feed -= 1
      q.fed = now(nil) + FED
      G.audio:rustle()
      G.hud:notify("🌾 ให้อาหารแล้ว ไก่ออกไข่ได้อีก " .. S(FED / 60) .. " นาที", "good")
    elseif (s.hens or 0) ~= 0 and (q.n or nan) < FULL then
      s.hens -= 1
      q.n += 1
      G.audio:rustle()
      G.hud:notify("🐔 ปล่อยแม่ไก่เข้าคอก " .. S(i + 1) .. " แล้ว (" .. S(q.n) .. "/" .. S(FULL) .. ")", "good")
    else
      G.hud:notify(if not T(q.n) then "🐔 คอกนี้ว่าง <small>ซื้อไก่ไข่ที่ตลาดทานพอ</small>" else if (q.fed or nan) > now(nil) then "🐔 ไก่ " .. S(q.n) .. " ตัว กำลังออกไข่ <small>อาหารอยู่ได้อีก " .. clockOf(nil, R.num(q.fed) - now(nil)) .. " นาที</small>" else "🐔 ไก่ " .. S(q.n) .. " ตัว หิวแล้ว <small>ซื้ออาหารไก่ที่ตลาดทานพอ</small>")
    end
  end
  Farm.makeHen = function(self, k)
    local g = THREE.Group.new()
    local c = litMat(nil, { color = FEATHERS[math.fmod(k, 3) + 1] })
    local red = litMat(nil, { color = 14166303 })
    local yel = litMat(nil, { color = 15246620 })
    local function put(_, geo, m, x, y, z, on)
      if on == nil then
        on = g
      end
      local q = THREE.Mesh.new(geo, m)
      q.position:set(x, y, z)
      q.castShadow = true
      on:add(q)
      return q
    end
    local body = put(nil, THREE.SphereGeometry.new(0.15, 10, 8), c, 0, 0.24, 0)
    body.scale:set(0.85, 0.9, 1.25)
    put(nil, THREE.BoxGeometry.new(0.05, 0.17, 0.13), c, 0, 0.36, -0.19).rotation.x = 0.5
    local head = THREE.Group.new()
    head.position:set(0, 0.4, 0.15)
    g:add(head)
    put(nil, THREE.SphereGeometry.new(0.066, 8, 7), c, 0, 0, 0, head)
    put(nil, THREE.CylinderGeometry.new(0.045, 0.075, 0.14, 7), c, 0, -0.08, -0.015, head)
    put(nil, THREE.BoxGeometry.new(0.016, 0.05, 0.08), red, 0, 0.075, 0, head)
    put(nil, THREE.BoxGeometry.new(0.02, 0.045, 0.02), red, 0, -0.055, 0.06, head)
    put(nil, THREE.BoxGeometry.new(0.025, 0.022, 0.05), yel, 0, 0, 0.08, head)
    for _, s in { -1, 1 } do
      put(nil, THREE.BoxGeometry.new(0.016, 0.13, 0.016), yel, s * 0.055, 0.065, 0)
    end
    local sign = THREE.Group.new()
    local gold = THREE.MeshBasicMaterial.new({ color = YELLOW })
    put(nil, THREE.BoxGeometry.new(0.07, 0.2, 0.07), gold, 0, 0.17, 0, sign)
    put(nil, THREE.BoxGeometry.new(0.07, 0.07, 0.07), gold, 0, 0, 0, sign)
    sign.visible = false
    self.scene:add(sign)
    self.scene:add(g)
    return {
      g = g,
      head = head,
      sign = sign,
      plain = c,
      gold = litMat(nil, { color = YELLOW }),
      coat = R.join_(false, body, true, R.slice(g.children, 1, 2), true, R.slice(head.children, 0, 2)),
      laid = false,
      x = 0,
      z = 0,
      tx = 0,
      tz = 0,
      t = random() * 3,
      h = 0,
      peck = 0
    }
  end
  Farm.hens = function(self, dt)
    R.forEach(G.world.spots.home.pens, function(_, P, i)
      local q = self:get_acre().pens["p" .. S(i)]
      local n = if q then q.n else 0
      local _t28 = "p" .. S(i)
      local _t29 = self.pens[_t28]
      if not _t29 then
        _t29 = { hens = {}, eggs = {} }
        self.pens[_t28] = _t29
      end
      local l = _t29
      while len(l.hens) < (n or nan) do
        local h = self:makeHen(i + len(l.hens))
        local _t30 = (random() - 0.5) * P.hx
        h.tx = _t30
        h.x = _t30
        local _t31 = (random() - 0.5) * P.hz
        h.tz = _t31
        h.z = _t31
        R.dyn(l.hens, "push", h)
      end
      local eggs = not not q and math.floor(self:penOf(i).eggs) > 0
      local hungry = not not q and (q.fed or nan) < now(nil)
      for _, h in iter(l.hens) do
        if h.laid ~= eggs then
          h.laid = eggs
          for _, m in iter(h.coat) do
            m.material = if eggs then h.gold else h.plain
          end
        end
        rim(nil, h.g, hungry, 0.014)
        h.sign.visible = hungry
        h.t -= dt
        local dx = h.tx - h.x
        local dz = h.tz - h.z
        local d = hypot(dx, dz)
        if d > 0.05 then
          local k = math.min(d, 0.55 * (dt or nan)) / d
          h.x += dx * k
          h.z += dz * k
          h.h = math.atan2(dx, dz)
          h.peck = 0
        elseif (h.t or nan) <= 0 then
          h.t = 2 + random() * 4
          if random() < 0.5 then
            h.peck = 1.6
          else
            h.tx = (random() * 2 - 1) * P.hx * 0.85
            h.tz = (random() * 2 - 1) * P.hz * 0.8
          end
        end
        h.peck = math.max(0, h.peck - (dt or nan))
        local dip = if (h.peck or nan) > 0 then math.max(0, math.sin(h.peck * 9)) else 0
        h.head.position:set(0, 0.4 - dip * 0.26, 0.15 + dip * 0.1)
        h.head.rotation.x = dip * 0.9
        h.g.position:set(P.mid[1] + h.x, P.mid[2] + 0.03 + (if d > 0.05 then math.abs(math.sin(G.time * 11)) * 0.015 else 0), P.mid[3] + h.z)
        h.g.rotation.y = h.h
        h.sign.position:set(h.g.position.x, P.mid[2] + 0.68 + math.sin(G.time * 4 + i) * 0.035, h.g.position.z)
        h.sign.rotation.y = h.h
      end
      local e = if q then math.min(5, math.floor(self:penOf(i).eggs)) else 0
      while len(l.eggs) < e do
        local j = len(l.eggs)
        local m = THREE.Mesh.new(THREE.SphereGeometry.new(0.045, 8, 7), litMat(nil, { color = 15321506 }))
        m.scale.y = 1.25
        m.position:set(P.nest[1] - 0.3 + j * 0.14, P.nest[2] + 0.25, P.nest[3] + j % 2 * 0.12)
        self.scene:add(m)
        R.dyn(l.eggs, "push", m)
      end
      R.forEach(l.eggs, function(_, m, j) m.visible = (j or nan) < e end)
    end)
  end
  Farm.grill = function(self)
    local s = self:get_acre()
    local a = G.activities
    local raw = R.join_(true, R.map(R.filter(FISH, function(_, k) return (s.fish[ix(k.id)] or nan) > 0 end), function(_, k)
      return {
        label = S(k.name) .. "ย่าง (มี " .. S(s.fish[ix(k.id)]) .. ")",
        heal = k.heal,
        name = S(k.name) .. "ย่าง",
        take = function(_)
        local _t32 = k.id
        s.fish[ix(_t32)] -= 1
      end
      }
    end), true, if (s.eggs or nan) > 0 then { { label = "ไข่ปิ้ง (มี " .. S(s.eggs) .. ")", heal = 12, name = "ไข่ปิ้ง", take = function(_) s.eggs -= 1 end } } else {})
    if not (#raw ~= 0) then
      G.audio:fail()
      G.hud:notify("🔥 ยังไม่มีอะไรให้ย่าง <small>ตกปลาที่บ่อข้างบ้าน หรือเก็บไข่ในคอกก่อน</small>", "", 4)
      return
    end
    G.ui:menu({
      goods = true,
      title = "เตาย่าง",
      sub = "เลือด " .. S(round(G.player.health)) .. "/100",
      items = R.map(raw, function(_, q)
      return {
        label = q.label,
        desc = "❤️ เลือด +" .. S(q.heal),
        onSelect = function(_)
        q:take()
        local p = G.player
        p.control = false
        p.vel:set(0, 0, 0)
        p.model:set("point", true)
        G.audio:rustle()
        G.hud:notify("🔥 กำลังย่าง...", "", 2.5)
        self.cook = {
          t = 2.8,
          run = function(_)
          p.model:set("point", false)
          if not ((p.down or 0) ~= 0) and not ((G.conduct.busy or 0) ~= 0) then
            p.control = true
          end
          a:hand({ name = q.name, heal = q.heal })
          G.audio:pickup()
          G.hud:notify("ได้ <b>" .. S(q.name) .. "</b> ร้อน ๆ แล้ว", "good")
        end
        }
      end
      }
    end)
    })
  end
  Farm.shop = function(self, n)
    local s = self:get_acre()
    local kind = n.def.market
    local function again(_)
      return W.setTimeout(nil, function(_)
        if not T(G.ui.modal) and G.player.control and n.pos:distanceTo(G.player.pos) < 5 then
          self:shop(n)
        end
      end, 0)
    end
    local items = {}
    local function buy(_, label, price, desc, run)
      return R.push(items, {
        label = label,
        price = price,
        desc = desc,
        disabled = (G.state.money or nan) < (price or nan),
        onSelect = function(_)
        if (G.state.money or nan) < (price or nan) then
          return
        end
        G.state.money -= price
        G.audio:cash()
        run(nil)
        G:emit("bought", label, n.name)
        again(nil)
      end
      })
    end
    local function sell(_, name, have, pays, run)
      if (have or nan) > 0 then
        R.push(items, {
          label = "ขาย" .. S(name) .. " " .. S(have) .. " " .. (if R.startsWith(name, "ไข่") then "ฟอง" else if R.startsWith(name, "ปลา") then "ตัว" else "ลูก"),
          desc = "ได้เงิน " .. S(fmtMoney(nil, have * (pays or nan))) .. " (" .. (if R.startsWith(name, "ไข่") then "ฟอง" else if R.startsWith(name, "ปลา") then "ตัว" else "ลูก") .. "ละ " .. S(fmtMoney(nil, pays)) .. ")",
          onSelect = function(_)
          run(nil)
          G.state.money += have * (pays or nan)
          G.audio:cash()
          G.hud:notify("ขาย" .. S(name) .. "แล้ว <b>+" .. S(fmtMoney(nil, have * (pays or nan))) .. "</b>", "money")
          again(nil)
        end
        })
      end
    end
    if kind == "bait" then
      for _, k in FISH do
        local _t34 = k.name
        local _t33 = s.fish[ix(k.id)]
        sell(nil, _t34, if (_t33 or 0) ~= 0 then _t33 else 0, k.pays, function(_) s.fish[ix(k.id)] = 0 end)
      end
      buy(nil, "เหยื่อตกปลา " .. S(BAIT.n) .. " ตัว", BAIT.price, "ใช้ตกปลาที่บ่อข้างบ้าน · มีอยู่ " .. S(s.bait), function(_) s.bait = add(s.bait, BAIT.n) end)
      buy(nil, "เหยื่อตกปลา " .. S(R.num(BAIT.n) * 5) .. " ตัว", BAIT.price * 4, "ซื้อเยอะถูกกว่า · มีอยู่ " .. S(s.bait), function(_) s.bait = add(s.bait, R.num(BAIT.n) * 5) end)
    elseif kind == "seed" then
      for _, t in TREES do
        local _t45 = "เมล็ด" .. S(t.name)
        local _t46 = t.seed
        local _t36 = S(t.sec / 60)
        local _t37 = S(t.n)
        local _t38 = S(fmtMoney(nil, t.pays))
        local _t35 = s.seeds[ix(t.id)]
        buy(nil, _t45, _t46, "ออกผลทุก " .. _t36 .. " นาที ครั้งละ " .. _t37 .. " ลูก ขายได้ลูกละ " .. _t38 .. " · มีอยู่ " .. S(if (_t35 or 0) ~= 0 then _t35 else 0), function(_)
          local _t40 = s.seeds
          local _t41 = ix(t.id)
          local _t39 = s.seeds[ix(t.id)]
          local _t43 = s.seeds
          local _t44 = ix(t.id)
          local _t42 = s.seeds[ix(t.id)]
          _t43[_t44] = (if (_t42 or 0) ~= 0 then _t42 else 0) + 1
        end)
      end
      buy(nil, "ปุ๋ย 1 ถุง", FERT, "ใส่แล้วออกผลเร็วขึ้นเท่าตัว (ครั้งต่อครั้ง) · มีอยู่ " .. S(s.fert), function(_) s.fert += 1 end)
    elseif kind == "fruit" then
      for _, t in TREES do
        local _t48 = t.name
        local _t47 = R.index(s.fruit, t.id)
        sell(nil, _t48, if T(_t47) then _t47 else 0, t.pays, function(_) s.fruit[ix(t.id)] = 0 end)
      end
      if not (#items ~= 0) then
        table.insert(items, {
          label = "ยังไม่มีผลไม้มาขาย",
          desc = "รับซื้อ " .. S(R.dyn(R.map(TREES, function(_, t) return S(t.name) .. "ลูกละ " .. S(fmtMoney(nil, t.pays)) end), "join", " · ")),
          onSelect = function(_)

        end
        })
      end
    else
      sell(nil, "ไข่ไก่", s.eggs, EGG, function(_) s.eggs = 0 end)
      buy(nil, "แม่ไก่ไข่ 1 ตัว", HEN, "คอกละไม่เกิน " .. S(FULL) .. " ตัว มี 4 คอก · ยังไม่ได้ปล่อย " .. S(s.hens), function(_) s.hens += 1 end)
      buy(nil, "อาหารไก่ 1 ถุง", FEED, "ให้ได้ 1 คอก อยู่ได้ " .. S(FED / 60) .. " นาที · มีอยู่ " .. S(s.feed), function(_) s.feed += 1 end)
    end
    G.ui:menu({ goods = true, title = n.name, sub = "เงินของคุณ " .. S(fmtMoney(nil, G.state.money)), items = items })
  end
  Farm.update = function(self, dt)
    self.t -= dt
    local _t50 = self.cook
    if _t50 then
      local _t49 = self.cook.t - dt
      self.cook.t = _t49
      _t50 = _t49 <= 0
    end
    if _t50 then
      local c = self.cook
      self.cook = nil
      c:run()
    end
    self:fish(dt)
    do
      local W_ = G.terrain.way
      local q = R.dyn(W_, "at", G.player.pos.x, G.player.pos.z)
      local d = if T(q) then W_.gate - q.s else 99
      if d > 0 and d < 9 and G.time - (self.toldT or -99) > 12 then
        self.toldT = G.time
        G.hud:notify("🚧 ทางไปบ้านเข้าได้เฉพาะ<b>รถสองแถวลุงอูด</b> <small>คุยกับลุงที่ตลาดทานพอหรือหน้าโรงเรียน ไปส่งฟรี</small>", "", 5)
      end
    end
    local near = self:here(G.player.pos, 30)
    if (self.t or nan) <= 0 then
      self.t = 0.5
      if not self.riding then
        self:follow()
      end
      if near then
        do
          for i = 0, len(G.world.spots.home.plots) - 1 do
            self:show(i)
          end
        end
      end
    end
    if near then
      self:hens(dt)
    end
    local H = G.world.spots.home
    local p = G.player.pos
    if near and T(self["in"]) then
      p.x = clamp(nil, p.x, H.x + H.plot.x0 + 0.5, H.x + H.plot.x1 - 0.5)
      p.z = clamp(nil, p.z, H.z + H.plot.z0 + 0.5, H.z + H.plot.z1 - 0.5)
    end
    self["in"] = self:here(G.player.pos, -0.3) or (near and self["in"])
    if not T(G.player.vehicle) then
      local q = G.terrain.way:keep(p.x, p.z, ROUND)
      if q then
        p.x = q.x
        p.z = q.z
      end
    end
  end
  E.Farm = Farm
end
