-- Made from the web game's src/game/bout.js by roblox/tools/build.mjs. Change that file, not this one.
--!nocheck
--!nolint
return function(R, M, W)
local E = M["game/bout"]
local len, ix, T, S, add, iter, nan = R.len, R.ix, R.T, R.S, R.add, R.iter, 0 / 0
local function round(x) return math.floor(x + 0.5) end
local function trunc(x) return x < 0 and math.ceil(x) or math.floor(x) end
local function hypot(a, b) return math.sqrt(a * a + b * b) end
local random = R.random
  local G = M["core/game"].G
  local clamp = M["core/util"].clamp
  local dampAngle = M["core/util"].dampAngle
  local el = M["core/util"].el
  local stripped = M["entities/humanoid"].stripped
  local PUPILS = M["entities/npc"].PUPILS
  local saveGame = M["game/state"].saveGame
  local function pick(_, a) return a[math.floor(random() * #a) + 1] end
  local TIME = 90
  local RED = "#c8202a"
  local BLUE = "#1f4fc4"
  local CHEER = { "เอาเลย ๆ!", "ซ้าย! ขวา! เตะ!", "หลบสิหู!", "โห! หมัดเมื่อกี้!", "สู้ ๆ!", "การ์ดสูงไว้!", "เข้าไป ๆ!", "หรอยจังหู คู่นี้!" }
  local function boxes(_, n) return (not T(n.def.sells) or n.def.sells == "ink") and not R.includes(({ "seller", "barber" }), n.type) end
  E.boxes = boxes
  local Bout = R.class("Bout")
  Bout.constructor = function(self, root)
    self.n = nil
    self.phase = nil
    self.on = false
    self.crowd = {}
    self.t = 0
    self.bar = el(nil, "div", "bout hidden", "<div class=\"side me\"><b></b><i><u></u></i></div><div class=\"time\"></div><div class=\"side foe\"><b></b><i><u></u></i></div>")
    root:appendChild(self.bar)
    local r = G.world.rooms:get("boxing").ring
    self.ring = r
  end
  Bout.has = function(self, n) return if T(self.on) then n == self.n else self.on end
  Bout.at = function(self, a, b)
    local r = self.ring
    return { r.x + r.ax * R.num(a) + r.bx * R.num(b), r.y, r.z + r.az * R.num(a) + r.bz * R.num(b) }
  end
  Bout.refusal = function(self, n)
    local m = G.clock.minute
    local c = n.def
    if G.missions.active then
      return "เธอมีธุระอยู่ไม่ใช่หรือ ทำให้เสร็จก่อนค่อยมา"
    end
    if (m or nan) > 970 or (m or nan) < 430 or G.clock.weekend then
      return "ห้องชกมวยปิดแล้วนิ ไว้วันหลังนะ"
    end
    if G.time - (n.noAt or -999) < 75 then
      return pick(nil, { "บอกแล้วไงว่าไม่!", "ถามอีกก็ไม่ชก", "ไม่เอา ๆ พอเลย" })
    end
    local yes = if c.temper or c.boxer then 1 else if c.pen then 0.25 else if c.squad then 0.85 else if c.look.female then 0.3 else 0.65
    if random() < yes then
      return nil
    end
    n.noAt = G.time
    return pick(nil, { "ไม่เอาหู เจ็บตัวเปล่า ๆ", "วันนี้ไม่ไหว เมื่อวานเพิ่งซ้อมมา", "แม่ให้มาเรียน ไม่ได้ให้มาชก", "ไม่ชกหรอก เดี๋ยวแว่น... เอ้ย เดี๋ยวการบ้านไม่เสร็จ", "ไปชวนคนอื่นเถอะ เราสายดูอย่างเดียว" })
  end
  Bout.dare = function(self, n)
    return if n.def.temper then "ได้! มาดิ แน่จริงป่าว!" else pick(nil, { "เอาดิ! มาดิ แน่จริงป่าว?", "กล้าท้าเราหรือ? มาดิ แน่จริงป่าว?", "ได้อยู่แล้ว! มาดิ แน่จริงป่าว?" })
  end
  Bout.ran = function(self) return pick(nil, { "โธ่ นึกว่าแน่!", "อ้าว หนีซะงั้น ฮ่า ๆ", "ปากเก่งแล้วหนีนิ ฮ่า ๆ" }) end
  Bout.accept = function(self, n)
    if not ((self.phase or 0) ~= 0) then
      self.n = n
      self:begin()
    end
  end
  Bout.cancel = function(self)
    if not ((self.phase or 0) ~= 0) then
      return
    end
    self.phase = "over"
    self:restore()
  end
  Bout.begin = function(self)
    local p = G.player
    local n = self.n
    local r = self.ring
    local d1 = G.npcs:get("d1")
    self.on = true
    self.hp = 100
    self.foe = 100
    self.t = TIME
    self.count = 3.6
    self.down = nil
    self.cheerT = 1
    self.power = (if (n.def.power or 0) ~= 0 and not n.def.pen and n.def.holds ~= "wrench" then n.def.power else 1) * (if n.def.squad then 1.1 else 1)
    self.tough = if (n.def.tough or 0) ~= 0 then n.def.tough else if n.def.temper then 1.15 else if n.def.look.female or (n.def.look.build or nan) < 0.95 then 0.85 else 1
    self.hadHealth = p.health
    G.hud.waypoint = nil
    local _t1 = R.dyn(self, "at", -1.25, -0.9)
    local ax, ay, az = _t1[1], _t1[2], _t1[3]
    local _t2 = R.dyn(self, "at", 1.25, 0.9)
    local bx, by, bz = _t2[1], _t2[2], _t2[3]
    local h = math.atan2(R.num(bx) - R.num(ax), R.num(bz) - R.num(az))
    if p.crouching then
      p.crouching = false
    end
    p:spawn(ax, ay, az, h)
    p.pitch = -0.06
    p.stamina = 100
    p.gloves = RED
    p.bare = RED
    p:setLook(p.look)
    self:take(n, bx, by, bz, h + math.pi, "box")
    n.model:wear(R.merge(if n.def.look.female or n.def.crew == "artroom" then n.def.look else stripped(nil, n.def.look, BLUE), R.nul({ cap = nil, strap = nil, packStraps = nil, glove = BLUE }, "cap|strap|packStraps")))
    n.model.arm = nil
    n.model.bare = true
    if T(d1) and not ((d1.out or 0) ~= 0) and not R.includes(({ "chase", "fall" }), d1.state) and d1 ~= G.npcs.follower then
      local _t3 = R.dyn(self, "at", 0.2, 1.7)
      local x, y, z = _t3[1], _t3[2], _t3[3]
      self:take(d1, x, y, z, math.atan2(r.x - R.num(x), r.z - R.num(z)))
    end
    self:gather()
    self.bar:querySelector(".me b").textContent = G.state.name
    self.bar:querySelector(".foe b").textContent = n.name
    self.bar.classList:remove("hidden")
    W.document.body.classList:add("boxing")
    self.phase = "count"
    G.hud:fade(false)
    G.hud:cut(0.2)
    local ref = R.find(self.crowd, function(_, c) return c.n == d1 end)
    if ref then
      d1:say("ชกกันแบบมีน้ำใจนักกีฬานะ พร้อม!", 3.4)
      G.hud:subtitle("ครูปอ", "ชกกันแบบมีน้ำใจนักกีฬานะ พร้อม!", 3.2)
    end
  end
  Bout.take = function(self, n, x, y, z, h, state)
    if state == nil then
      state = "idle"
    end
    n:releaseSeat()
    n:setPose(nil)
    n.path = nil
    n.after = nil
    n.speech = nil
    local q = R.indexOf(G.npcs.queue, n)
    if (q or nan) >= 0 then
      R.splice(G.npcs.queue, q, 1)
    end
    for _, k in { "fall", "guard", "wave", "point" } do
      n.model:set(k, false)
    end
    n:appear(x, y, z, h)
    n.scripted = true
    n.state = state
    n.targetHeading = h
    n.stunT = 0
    n.atkCd = 1.2
    n.hitPending = 0
    n.gestureT = 1000000000
    if state ~= "box" then
      R.dyn(self.crowd, "push", { n = n })
    end
    return n
  end
  Bout.gather = function(self)
    local room = G.world.rooms:get("boxing")
    local r = self.ring
    local N = G.npcs
    local function inside(_, n)
      local q = G.activities:roomAt(n.pos)
      return if T(q) then q.id == "boxing" else q
    end
    local free = R.filter(N.list, function(_, n)
      return R.includes(PUPILS, n.type) and n.present and not ((n.out or 0) ~= 0) and not n.scripted and n ~= self.n and not R.includes(({ "fall", "brawl", "flee", "chase" }), n.state) and boxes(nil, n)
    end)
    R.sort(free, function(_, a, b)
      local _t4 = R.num(inside(nil, b)) - R.num(inside(nil, a))
      return if (_t4 or 0) ~= 0 then _t4 else a.pos:distanceToSquared(r) - b.pos:distanceToSquared(r)
    end)
    local function face(_, x, z) return math.atan2(r.x - R.num(x), r.z - R.num(z)) end
    local places = R.dyn(room.seats, "map", function(_, s) return { x = s.x, y = s.y, z = s.z, h = s.h, seat = s } end)
    for _, _t5 in { { -1.5, -2.85 }, { -0.6, -2.8 }, { 0.35, -2.9 }, { 1.25, -2.8 }, { 2.75, 0.4 }, { 2.8, 1.3 }, { 2.75, 2.2 }, { 0.9, 2.75 }, { -0.4, 2.8 }, { -1.4, 2.75 } } do
      local a, b = _t5[1], _t5[2]
      local _t6 = R.dyn(self, "at", a, b)
      local x = _t6[1]
      local z = _t6[3]
      R.dyn(places, "push", { x = x, y = room.center[2], z = z, h = face(nil, x, z) })
    end
    R.forEach(R.slice(free, 0, len(places)), function(_, n, i)
      local q = places[ix(i)]
      self:take(n, q.x, q.y, q.z, q.h)
      if T(q.seat) and not T(q.seat.taken) then
        q.seat.taken = n
        n.seat = q.seat
        n.pos:set(q.x, q.y, q.z)
        n:setPose("sit")
        n.state = "sit"
      end
    end)
    R.forEach(R.filter(R.slice(free, len(places)), inside), function(_, n)
      local nd = G.world.nav.nodes[ix(room.nodes.corr)]
      n:releaseSeat()
      n:appear(nd.x + random() - 0.5, nd.y, nd.z + random() - 0.5)
      n.state = "idle"
      n.path = nil
      n.goalKey = ""
    end)
  end
  Bout.hit = function(self, kind, fx, fz)
    local n = self.n
    if self.phase ~= "fight" then
      return false
    end
    local blocked = (n.guardUp or nan) > 0 and random() < 0.75
    local w = (if kind == "kick" then 5.4 else 3.6) * (0.85 + random() * 0.3) / self.tough * (if blocked then 0.25 else 1)
    self.foe = math.max(0, self.foe - w)
    G.audio:blow(if blocked then "block" else kind)
    if not blocked then
      G.audio:ouch(n, (self.foe or nan) <= 0)
      n.model.hitT = 0.3
      n.model.hitSide = if random() < 0.5 then 1 else -1
      if not ((n.firm or nan) > 0) then
        n.stunT = if (n.def.stagger or 0) ~= 0 then n.def.stagger else if kind == "kick" then 0.45 else 0.26
        n.firm = 1.1 + random() * 0.5
        if (n.hitPending or nan) > 0 and random() < 0.5 then
          n.hitPending = 0
          n.model.punch = nil
        end
        if random() < 0.35 then
          n.guardUp = n.stunT + 0.6
        end
      end
      n.pos.x += fx * 0.14
      n.pos.z += (fz or nan) * 0.14
      if random() < 0.35 then
        self:shout()
      end
    end
    if (self.foe or nan) <= 0 then
      self:finish(true, fx, fz)
    end
    return true
  end
  Bout.hurt = function(self, w)
    if self.phase ~= "fight" then
      return
    end
    local p = G.player
    self.hp = math.max(0, self.hp - R.num(w) * (if p.crouching then 0.45 else 1))
    p.shake = math.min(1, p.shake + R.num(w) / 26)
    G.audio:hit((self.hp or nan) <= 0)
    G.hud:flashDamage()
    if random() < 0.35 then
      self:shout()
    end
    if (self.hp or nan) <= 0 then
      self:finish(false)
    end
  end
  Bout.shout = function(self)
    local c = R.filter(self.crowd, function(_, q) return q.n.def.id ~= "d1" and not T(q.n.speech) end)
    if #c ~= 0 then
      local n = pick(nil, c).n
      n:say(pick(nil, CHEER), 1.8)
      if n.state ~= "sit" then
        n.model:set("cheer", true)
        W.setTimeout(nil, function(_) return n.model:set("cheer", false) end, 1500)
      end
    end
  end
  Bout.step = function(self, n, dt)
    local p = G.player
    local m = n.model
    local dx = p.pos.x - n.pos.x
    local dz = p.pos.z - n.pos.z
    local _t7 = hypot(dx, dz)
    local d = if (_t7 or 0) ~= 0 then _t7 else 1
    local ux = dx / d
    local uz = dz / d
    m:set("guard", self.phase == "fight" or self.phase == "count")
    if self.phase == "end" then
      return 0
    end
    if self.phase ~= "fight" then
      n.heading = dampAngle(nil, n.heading, math.atan2(dx, dz), 8, dt)
      return 0
    end
    n.heading = dampAngle(nil, n.heading, math.atan2(dx, dz), 12, dt)
    n.guardUp = math.max(0, (if (n.guardUp or 0) ~= 0 then n.guardUp else 0) - R.num(dt))
    n.firm = (if (n.firm or 0) ~= 0 then n.firm else 0) - R.num(dt)
    if (n.stunT or nan) > 0 then
      n.stunT -= dt
      self:keep(n.pos)
      return 0
    end
    n.atkCd -= dt
    n.moveT = (if (n.moveT or 0) ~= 0 then n.moveT else 0) - R.num(dt)
    if (n.moveT or nan) <= 0 then
      n.moveT = 0.7 + random() * 0.9
      n.sideStep = pick(nil, { -1, 0, 1 })
      n.back = random() < 0.3
      if random() < 0.4 then
        n.guardUp = 0.8
      end
    end
    local want = if (n.hitPending or nan) > 0 or (n.atkCd or nan) < 0.25 then 0.95 else if T(n.back) then 1.9 else 1.35
    local pace = if (n.def.pace or 0) ~= 0 then n.def.pace else 1
    local go = clamp(nil, (d - want) * 3, -1.5, 2.4) * pace
    local sd = (if (n.sideStep or 0) ~= 0 then n.sideStep else 0) * 0.8 * pace
    n.pos.x += (ux * go - uz * sd) * R.num(dt)
    n.pos.z += (uz * go + ux * sd) * R.num(dt)
    self:keep(n.pos)
    if (n.atkCd or nan) <= 0 and d < 1.3 and not ((n.hitPending or nan) > 0) then
      local kick = random() < 0.18
      local combo = not kick and random() < 0.4
      n.side = -(if T(n.side) then n.side else 1)
      local haste = if (n.def.haste or 0) ~= 0 then n.def.haste else 1
      local quick = math.max(1, haste / 2)
      m.punch = if kick then { kind = "kick", side = 1, t = 0, dur = 0.62 / quick } else { kind = "punch", side = n.side, t = 0, dur = 0.44 / quick }
      n.hitPending = (if kick then 0.26 else 0.17) / quick
      n.blow = if kick then 9 else 5.5
      n.atkCd = (if combo then 0.42 else 0.95 + random() * 0.9) / haste + (if haste > 1 then math.max(-dt, n.atkCd) else 0)
      G.audio:swing(0.8)
    end
    if (n.hitPending or nan) > 0 then
      n.hitPending -= dt
      if (n.hitPending or nan) <= 0 and d < 1.38 then
        self:hurt(n.blow * self.power * (0.85 + random() * 0.4))
      end
    end
    return if math.abs(go) + math.abs(sd) > 0.4 then 1.2 else 0
  end
  Bout.keep = function(self, pos)
    local r = self.ring
    local a = (pos.x - r.x) * r.ax + (pos.z - r.z) * r.az
    local b = (pos.x - r.x) * r.bx + (pos.z - r.z) * r.bz
    local m = r.half - 0.5
    local A = clamp(nil, a, -m, m)
    local B = clamp(nil, b, -m, m)
    if A ~= a or B ~= b then
      pos.x = r.x + r.ax * A + r.bx * B
      pos.z = r.z + r.az * A + r.bz * B
    end
    pos.y = r.y
  end
  Bout.finish = function(self, won, fx, fz)
    if fx == nil then
      fx = 0
    end
    if fz == nil then
      fz = 0
    end
    if self.phase ~= "fight" then
      return
    end
    local p = G.player
    local n = self.n
    local ko = (self.foe or nan) <= 0 or (self.hp or nan) <= 0
    local st = G.state.stats
    self.phase = "end"
    self.won = won
    self.endT = if ko then 6.2 else 4.4
    self.ten = if ko then 0 else nil
    n.hitPending = 0
    n.model.punch = nil
    n.model:set("guard", false)
    if ko and T(won) then
      n.model:set("fall", true)
      n.heading = math.atan2(-fx, -fz)
      G.audio:thud()
    end
    if ko and not T(won) then
      p.control = false
      p.model:set("fall", true)
      p.down = true
      G.audio:thud()
    end
    st.bouts = (if (st.bouts or 0) ~= 0 then st.bouts else 0) + 1
    if T(won) then
      st.boutsWon = (if (st.boutsWon or 0) ~= 0 then st.boutsWon else 0) + 1
    end
    self.ko = ko
    for _, _t8 in iter(self.crowd) do
      local c = _t8.n
      if c.state ~= "sit" then
        c.model:set("cheer", true)
      end
    end
    if not ko then
      self:verdict()
    end
  end
  Bout.verdict = function(self)
    local n = self.n
    local won = self.won
    do
      for i = 0, 1 do
        G.audio:gong(i * 0.28)
      end
    end
    if T(won) then
      G.audio:cheer()
    else
      G.audio:clap()
    end
    local first = if T(won) then G.state.boutDay ~= G.clock.day else won
    if T(first) then
      G.state.boutDay = G.clock.day
      G.state.money += 40
    end
    if T(won) then
      G.audio:success()
      G.state.conduct = math.min(100, G.state.conduct + 1)
      G.hud:banner(if self.ko then "ชนะน็อก! 🥊" else "ชนะคะแนน! 🥊", "ชนะ " .. S(n.name) .. " · " .. (if T(first) then "ครูปอให้ค่าขนม ฿40" else "ค่าขนมวันนี้รับไปแล้ว พรุ่งนี้มาใหม่"), { time = 3.6 })
    else
      G.audio:fail()
      G.hud:banner(if self.ko then "แพ้น็อก" else "แพ้คะแนน", S(n.name) .. " ชนะ ไว้แก้มือใหม่นะ", { fail = true, time = 3.6 })
    end
    G.hud:subtitle(n.name, if T(won) then pick(nil, { "ยอมแล้ว ๆ หมัดหนักจัง", "เก่งนิ คราวหน้าขอแก้มือ", "โอ๊ย ไปซ้อมมาจากไหน" }) else pick(nil, { "สนุกดีนิ ไว้ชกกันใหม่", "การ์ดตกนะเรา ไปซ้อมมาใหม่", "เจ็บม้าย? ไปกินน้ำกัน" }), 3.4)
  end
  Bout.restore = function(self)
    local p = G.player
    local n = self.n
    self.on = false
    p.gloves = nil
    p.bare = nil
    p:setLook(p.look)
    p.down = false
    p.model:clearModes()
    p.control = true
    local r = self.ring
    local _t9 = R.dyn(self, "at", 2.95, -1.6)
    local x = _t9[1]
    local z = _t9[3]
    p:spawn(x, G.world.rooms:get("boxing").center[2], z, math.atan2(r.x - R.num(x), r.z - R.num(z)))
    p.stamina = 100
    n.model:set("fall", false)
    n.model:set("guard", false)
    n.model:wear(n.def.look)
    n.model.arm = if T(n.def.look.arm) then n.def.look.arm else nil
    n.model.bare = false
    local _t10 = R.dyn(self, "at", 3, 0.2)
    local bx = _t10[1]
    local bz = _t10[3]
    n:appear(bx, G.world.rooms:get("boxing").center[2], bz)
    n.noAt = G.time
    for _, c in R.join_(false, n, true, R.dyn(self.crowd, "map", function(_, q) return q.n end)) do
      c.scripted = false
      c.model:set("cheer", false)
      c.gestureT = 3
      c.goalKey = ""
      if c.state ~= "sit" then
        c.state = "idle"
      end
    end
    self.crowd = {}
    self.n = nil
    self.phase = nil
    self.bar.classList:add("hidden")
    W.document.body.classList:remove("boxing")
    saveGame(nil, G.state)
  end
  Bout.update = function(self, dt)
    if not ((self.phase or 0) ~= 0) then
      return
    end
    local p = G.player
    local n = self.n
    if not T(self.on) then
      return
    end
    self:keep(p.pos)
    if self.phase == "count" then
      local c = math.ceil(self.count - 0.6)
      self.count -= dt
      local now = math.ceil(self.count - 0.6)
      if now ~= c and now >= 0 then
        if now > 0 then
          G.audio:countdown(false)
          G.hud:banner(S(now), "", { time = 0.8 })
        else
          G.audio:gong()
          G.audio:gong(0.25)
          G.hud:banner("ชก!", if G.touch then "ปุ่มต่อย: หมัด หมัด เตะ · ย่อ = หลบให้เบาลง" else "คลิกซ้าย: หมัด หมัด เตะ · C = ย่อหลบให้เบาลง", { time = 1.6 })
          self.phase = "fight"
          p.control = true
        end
      end
      p.vel:set(0, 0, 0)
    elseif self.phase == "fight" then
      self.t -= dt
      self.cheerT -= dt
      if (self.cheerT or nan) <= 0 then
        self.cheerT = 1.6 + random() * 1.8
        self:shout()
      end
      if (self.t or nan) <= 0 then
        self:finish((self.foe or nan) <= (self.hp or nan))
      end
    elseif self.phase == "end" then
      self.endT -= dt
      if self.ten ~= nil then
        local k = math.floor(self.ten)
        self.ten += (dt or nan) * 1.15
        if math.floor(self.ten) ~= k and k < 3 then
          G.audio:countdown(false)
          G.hud:banner(S(k + 1), "", { time = 0.7 })
        end
        if (self.ten or nan) > 3.6 then
          self.ten = nil
          self:verdict()
        end
      end
      if (self.endT or nan) <= 0.45 and not self.fading then
        self.fading = true
        G.hud:fade(true)
        W.setTimeout(nil, function(_)
          self.fading = false
          if self.phase == "end" then
            self:restore()
          end
          G.hud:fade(false)
        end, 480)
      end
    end
    self.bar:querySelector(".me u").style.width = S(self.hp) .. "%"
    self.bar:querySelector(".foe u").style.width = S(self.foe) .. "%"
    self.bar:querySelector(".time").textContent = math.max(0, math.ceil(self.t))
  end
  E.Bout = Bout
end
