-- Made from the web game's src/game/folk.js by roblox/tools/build.mjs. Change that file, not this one.
--!nocheck
--!nolint
return function(R, M, W)
local E = M["game/folk"]
local len, ix, T, S, add, iter, nan = R.len, R.ix, R.T, R.S, R.add, R.iter, 0 / 0
local function round(x) return math.floor(x + 0.5) end
local function trunc(x) return x < 0 and math.ceil(x) or math.floor(x) end
local function hypot(a, b) return math.sqrt(a * a + b * b) end
local random = R.random
  local G = M["core/game"].G
  local clamp = M["core/util"].clamp
  local dampAngle = M["core/util"].dampAngle
  local GUNS = M["entities/arms"].GUNS
  local roadNearest = M["world/campus"].roadNearest
  local calm = M["entities/chassis"].calm
  local STATES = { "idle", "walk", "pause", "wait", "sit", "fall", "chase", "brawl", "flee", "follow", "box", "errand", "carry", "drain", "slide", "rope", "toBike" }
  local FLAGS = { "sit", "eat", "play", "game", "cut", "phone", "cheer", "wave", "point", "crouch", "strum", "drum", "weld", "squat", "grind", "pour", "match", "fall", "air", "guard", "aim", "armed", "rope", "carry", "wai" }
  local HERE = 25
  local OUT = 26
  local BUSY = 27
  local SHOT = 28
  local AT_WORK = { "chase", "brawl", "flee", "follow", "box", "errand", "rope", "toBike" }
  local ACTS = { "carry", "drain", "slide" }
  local PUNCH = { "punch", "kick", "stomp", "swing", "swipe" }
  local LAST = R.ord({ punch = 0.6, kick = 0.5, stomp = 0.62, swing = 0.95, swipe = 0.56 }, "punch|kick|stomp|swing|swipe")
  local MOST = 41
  local KEEP = 6
  local CARS = 1000
  local FORCE = 2000
  local HELI = 9
  local function byte(_, v) return clamp(nil, round(v), 0, 255) end
  local function turn(_, h)
    local k = h / (math.pi * 2)
    return math.fmod(math.floor((k - math.floor(k)) * 256), 256)
  end
  local function bit(_, f, i) return math.fmod(math.floor(f / 2 ^ i), 2) == 1 end
  local Folk = R.class("Folk")
  Folk.constructor = function(self, on)
    self.on = on
    self.host = 0
    self.me = on.net:me()
    self.takes = {}
    self.frees = {}
    self.calmT = 0
    self.convoy = R.Map.new()
    local arms = R.Set.new(R.join_(false, "stick", false, "sling", false, "popgun", false, "breaker", false, "pistol", false, "pen", false, "lunch", false, "wrench", false, "bag", false, "baton", true, R.O_keys(GUNS)))
    for _, n in iter(G.npcs.list) do
      local d = n.def
      for _, a in { d.look.arm, d.weld, d.burn, d.holds, d.gun } do
        if type(a) == "string" then
          arms:add(a)
        end
      end
      n.solo = not not (d.holy or d.spell or d.moonwalk or d.ferry or T(d.market)) or n == G.npcs.bully.big or n == G.npcs.bully.small
      n.owner = 0
      n.busy = false
      n.ghost = false
      n.alone = false
      n.g = nil
      n.sent = nil
    end
    self.arms = R.join_(false, "", true, R.sort(R.arr(arms, true)))
    self.cars = R.filter(G.vehicles.list, function(_, v) return v.rider end)
    self.byNum = R.Map.new()
    for _, v in iter(self.cars) do
      v.num = R.num(R.slice(v.id, 3))
      v.holder = 0
      v.ghost = false
      v.g = nil
      v.sent = nil
      self.byNum:set(v.num, v)
    end
  end
  Folk.get_hosting = function(self) return not T(self.host) or self.host == self.me end
  Folk.hostIs = function(self, id)
    self.host = id
    for _, n in iter(G.npcs.list) do
      self:grade(n)
    end
    for _, v in iter(self.cars) do
      self:gradeCar(v)
    end
  end
  Folk.owned = function(self, id, l)
    for _, i in iter(l) do
      if (i or nan) >= CARS then
        local v = self.byNum:get(i - CARS)
        if T(v) then
          v.holder = id
          if T(id) and id ~= self.me then
            self:lose(v)
          end
          self:gradeCar(v)
        end
        continue
      end
      local n = G.npcs.list[ix(i)]
      if T(n) and not n.solo then
        n.owner = id
        self:grade(n)
      end
    end
  end
  Folk.grade = function(self, n)
    local g = not not T(self.host) and not n.solo and not n.alone and (if T(n.owner) then n.owner else self.host) ~= self.me
    if g == n.ghost then
      return
    end
    if not g then
      n.ghost = false
      self:adopt(n)
      return
    end
    if n.scripted or T(n.grip) or R.includes(({ "follow", "box", "errand" }), n.state) then
      n.alone = true
      return
    end
    self:follow(n)
  end
  Folk.follow = function(self, n)
    local M_ = G.npcs
    if T(G.talk) and G.talk.n == n then
      G.talk:drop()
    end
    M_.pursuers = R.filter(M_.pursuers, function(_, q_) return q_ ~= n end)
    local q = R.indexOf(M_.queue, n)
    if (q or nan) >= 0 then
      R.splice(M_.queue, q, 1)
    end
    n:releaseSeat()
    n.after = nil
    n.slip = nil
    n.spot = nil
    n.way = nil
    n.path = nil
    n.talkT = 0
    n.heed = false
    n.goalKey = ""
    n.ghost = true
    n.canSee = false
    n.stunT = 0
    if n.state ~= "sit" and n.state ~= "fall" then
      n.state = "idle"
    end
    n.g = { state = n.state, out = n.out, here = n.present, x = n.pos.x, y = n.pos.y, z = n.pos.z, h = n.heading, vx = 0, vz = 0, speed = 0, at = G.time, punch = 0, shot = false }
  end
  Folk.adopt = function(self, n)
    local M_ = G.npcs
    n.g = nil
    n.busy = false
    n.gx = nil
    n.path = nil
    n.goalKey = ""
    n.segFrom = nil
    n.talkT = 0
    if (n.out or 0) ~= 0 then
      if n.present then
        n.state = "fall"
        n.fallT = math.huge
        n.outT = 21
        n.fly = nil
        n.knockV = if T(n.knockV) then n.knockV else n.pos:clone()
        n.knockV:set(0, 0, 0)
      end
      return
    end
    if not n.present then
      n.state = "idle"
      return
    end
    for _, k in { "fall", "guard", "aim", "armed", "rope", "air", "wave", "point" } do
      n.model:set(k, false)
    end
    if R.includes(ACTS, n.state) or R.includes(AT_WORK, n.state) or n.state == "fall" then
      n.trip = nil
      n.model.climbT = nil
      n.state = "idle"
      n.model.arm = if T(n.def.look.arm) then n.def.look.arm else nil
    end
    local g = M_:decide(n)
    local _t1
    if g and (g.type == "seat" or g.type == "spot") then
      n.goal = g
      _t1 = M_:goalTarget(n)
    else
      _t1 = nil
    end
    local t = _t1
    if t and hypot(t.x - n.pos.x, t.z - n.pos.z) < 1.2 and math.abs(t.y - n.pos.y) < 1 then
      n.goalKey = g.key
      M_:arrive(n)
      return
    end
    n:setPose(nil)
    n.state = "idle"
  end
  Folk.take = function(self, n, rough)
    if rough == nil then
      rough = true
    end
    if not n.ghost then
      return
    end
    local g = n.g
    local was = g.state
    local same = n.state == was and n.out == g.out and n.present == g.here
    local busy = n.busy
    n.ghost = false
    n.takenT = G.time
    if (busy and busy ~= 0) and not T(rough) then
      n.alone = true
    else
      n.owner = self.me
      R.dyn(self.takes, "push", R.indexOf(G.npcs.list, n))
    end
    if same and not n.scripted then
      local h = n.heed
      local t = n.talkT
      self:adopt(n)
      n.heed = h
      n.talkT = t
    else
      n.g = nil
      n.busy = false
      n.gx = nil
      n.goalKey = ""
      n.path = nil
    end
  end
  Folk.taken = function(self, n) return n.ghost and (if (n.busy or 0) ~= 0 then n.busy else R.includes(AT_WORK, n.state)) end
  Folk.fair = function(self, n)
    local w = G.conduct.wave
    if not (w and w ~= 0) then
      return not ((self:taken(n) or 0) ~= 0)
    end
    local l = R.sort(R.join_(false, self.me, true, R.map(R.filter(self.on.list, function(_, p) return p.present and p.stars + 1 == w end), function(_, p) return p.id end)), function(_, a, b) return a - b end)
    local k = if n.def.boss then 0 else math.fmod(R.indexOf(G.npcs.list, n), #l)
    return not ((self:taken(n) or 0) ~= 0) and l[k + 1] == self.me
  end
  Folk.quiet = function(self, n)
    local _t2 = G.time - (n.takenT or -99) > 4 and not n.scripted and not n.heed and not ((n.talkT or nan) > 0) and not T(n.grip) and not n.wrath and n ~= G.npcs.follower and not R.includes(G.npcs.pursuers, n) and not (T(G.talk) and G.talk.n == n) and not R.includes(AT_WORK, n.state) and (n.state ~= "fall" or (if (n.out or 0) ~= 0 then (n.outT or nan) > 3 else n.out))
    local _t3 = if (_t2 or 0) ~= 0 then not (T(G.delivery.at) and n == G.delivery.n) else _t2
    return if (_t3 or 0) ~= 0 then not R.some((G.npcs.bully.aid or {}), function(_, q) return q == n or q.n == n end) else _t3
  end
  Folk.row = function(self, i, n)
    local m = n.model
    local t = m.target
    local f = 0
    do
      for k_ = 0, #FLAGS - 1 do
        if (t[FLAGS[k_ + 1]] or nan) > 0.5 then
          f += 2 ^ k_
        end
      end
    end
    if n.present then
      f += 2 ^ HERE
    end
    if (n.out or 0) ~= 0 then
      f += 2 ^ OUT
    end
    if n.scripted or n.heed or (n.talkT or nan) > 0 then
      f += 2 ^ BUSY
    end
    if (m.recoil or nan) > 0.3 then
      f += 2 ^ SHOT
    end
    local p = m.punch
    local k = if T(p) then R.indexOf(PUNCH, p.kind) else -1
    return { i, round(n.pos.x * 50), round(n.pos.y * 50), round(n.pos.z * 50), turn(nil, n.heading), byte(nil, R.num(if T(n.goes) then n.goes else 0) * 10), math.max(0, R.indexOf(STATES, n.state)), f, math.max(0, R.indexOf(self.arms, if T(m.arm) then m.arm else "")), byte(nil, n.life / (if (n.def.life or 0) ~= 0 then n.def.life else 10) * 200), if k < 0 then 0 else k * 2 + (if (p.side or nan) < 0 then 1 else 2) }
  end
  Folk.car = function(self, v)
    local ride = not not (v.ai or T(v.route))
    local M_ = v.riderModel
    local f = 0
    if ride then
      f += 1
    end
    if (v.fallen or nan) > 0 or v.tip or v.tum then
      f += 2
    end
    if (v.speed or nan) < 0 then
      f += 4
    end
    if (M_ and M_ ~= "") and T(M_.mesh.visible) then
      f += 8
    end
    if T(v.bag) and T(v.bag.visible) then
      f += 16
    end
    return { CARS + v.num, round(v.pos.x * 50), round(v.pos.y * 50), round(v.pos.z * 50), turn(nil, v.heading), byte(nil, math.abs(v.speed) * 4), 0, f, byte(nil, v.pitch * 80 + 128), byte(nil, v.roll * 80 + 128), (byte(nil, R.num(v.steerAng) * 120 + 128)) }
  end
  Folk.due = function(self, o, row, near, hot)
    local t = G.time
    local s = o.sent
    local age = if s then t - s.at else 99
    if not s then
      return { 1000, row }
    end
    local r = s.row
    local news = R.index(r, 6) ~= R.index(row, 6) or R.index(r, 7) ~= R.index(row, 7) or R.index(r, 8) ~= R.index(row, 8) or R.index(r, 10) ~= R.index(row, 10) or ((R.index(r, 5) or nan) < 1) ~= ((R.index(row, 5) or nan) < 1) or (math.abs(R.index(r, 9) - R.num(R.index(row, 9))) > 1 and (R.index(row, 0) or nan) < CARS)
    local moved = math.abs(R.index(r, 1) - R.num(R.index(row, 1))) + math.abs(R.index(r, 2) - R.num(R.index(row, 2))) + math.abs(R.index(r, 3) - R.num(R.index(row, 3))) > 4 or math.abs(R.index(r, 4) - R.num(R.index(row, 4))) > 6
    if not news and not moved then
      return if age > KEEP + math.fmod(R.index(row, 0), 10) * 0.2 then { 0.5, row } else nil
    end
    local d = near(nil)
    local gap = if hot then 0.1 else if (d or nan) < 60 then 0.2 else if (d or nan) < 150 then 0.5 else 1.5
    return if news or age > gap - 0.02 then { if news then 50 + age else age / gap, row } else nil
  end
  Folk.tell = function(self)
    if len(self.takes) ~= 0 then
      self.on.net:act("take", self.takes)
      self.takes = {}
    end
    if len(self.frees) ~= 0 then
      self.on.net:act("free", self.frees)
      self.frees = {}
    end
    local P = R.filter(self.on.list, function(_, p) return p.present end)
    if not (#P ~= 0) or not T(self.host) then
      return
    end
    local l = {}
    local function near(_, q)
      return function(_)
        local d = 1000000000
        for _, p in P do
          d = math.min(d, hypot(p.pos.x - q.x, p.pos.z - q.z))
        end
        return d
      end
    end
    local function add_(_, o, row, pos, hot)
      local q = self:due(o, row, near(nil, pos), hot)
      if q then
        table.insert(l, { q[1], q[2], o })
      end
    end
    R.forEach(G.npcs.list, function(_, n, i)
      if not n.solo and not n.alone and not n.ghost then
        add_(nil, n, self:row(i, n), n.pos, n.present and (R.includes(AT_WORK, n.state) or n.state == "fall"))
      end
    end)
    for _, v in iter(self.cars) do
      if not v.ghost and not T(v.driver) then
        add_(nil, v, self:car(v), v.pos, false)
      end
    end
    local F = G.force
    R.forEach(F.cars, function(_, v, i)
      if T(v.driver) or (i or nan) >= HELI then
        return
      end
      if not ((v.num or 0) ~= 0) then
        v.num = -1
      end
      local row = self:car(v)
      row[1] = FORCE + i
      row[7] = R.indexOf(self.on.kinds, v.kind) + 1
      row[8] = (if v.hot and (F.star or nan) > 0 and (F.star or nan) < 5 then 1 else 0) + (if v.hot then 2 else 0)
      local s = v.told
      if not T(s) or G.time - R.num(s) > (if math.abs(v.speed) > 0.3 then 0.1 else 0.5) then
        table.insert(l, { 20, row, v })
      end
    end)
    if F.heli and T(F.heli.on) then
      local h = F.heli
      table.insert(l, { 60, { FORCE + HELI, round(h.pos.x * 50), round(h.pos.y * 50), round(h.pos.z * 50), turn(nil, h.heading), byte(nil, hypot(h.vel.x, h.vel.z) * 4), 255, if h.state == "drop" then 1 else 0, byte(nil, (if (h.nose or 0) ~= 0 then h.nose else 0) * 80 + 128), byte(nil, (if (h.bank or 0) ~= 0 then h.bank else 0) * 80 + 128), 0 }, h })
    end
    if not (#l ~= 0) then
      return
    end
    R.sort(l, function(_, a, b) return b[1] - a[1] end)
    local out = R.slice(l, 0, MOST)
    for _, _t4 in out do
      local row = _t4[2]
      local o = _t4[3]
      if (row[1] or nan) >= FORCE then
        o.told = G.time
      else
        o.sent = { at = G.time, row = row }
      end
    end
    self.on.net:folk(R.map(out, function(_, q) return q[2] end))
  end
  Folk.again = function(self)
    for _, n in iter(G.npcs.list) do
      n.sent = nil
    end
    for _, v in iter(self.cars) do
      v.sent = nil
    end
  end
  Folk.hear = function(self, id, rows)
    for _, r in iter(rows) do
      if (r[1] or nan) >= FORCE then
        self:seeForce(id, r)
        continue
      end
      if (r[1] or nan) >= CARS then
        local v = self.byNum:get(r[1] - CARS)
        if T(v) and v.ghost and not T(v.driver) and (if T(v.holder) then v.holder else self.host) == id then
          self:seeCar(v, r)
        end
        continue
      end
      local n = G.npcs.list[ix(r[1])]
      if T(n) and n.ghost and (if T(n.owner) then n.owner else self.host) == id then
        self:see(n, r)
      end
    end
  end
  Folk.see = function(self, n, r)
    local g = n.g
    local f = r[8]
    local m = n.model
    local here = bit(nil, f, HERE)
    local x = r[2] / 50
    local y = r[3] / 50
    local z = r[4] / 50
    local _t5 = STATES[ix(r[7])]
    local st = if T(_t5) then _t5 else "idle"
    n.busy = bit(nil, f, BUSY)
    local out = bit(nil, f, OUT)
    if out and not ((n.out or 0) ~= 0) then
      n.outDay = G.clock.day
      n.outT = 0
    end
    local _t6 = out
    g.out = _t6
    n.out = _t6
    if not here then
      if n.present then
        n:hide()
      end
      g.here = false
      g.state = "idle"
      n.state = "idle"
      return
    end
    g.h = r[5] / 256 * math.pi * 2
    g.speed = r[6] / 10
    local back = if st == "carry" or st == "fall" then 0 else g.speed
    g.vx = math.sin(g.h) * back
    g.vz = math.cos(g.h) * back
    if not n.present or hypot(x - n.pos.x, z - n.pos.z) > 9 then
      if not n.present then
        n:appear(x, y, z, g.h)
      end
      n.pos:set(x, y, z)
      n.heading = g.h
    end
    g.x = x
    g.y = y
    g.z = z
    g.here = true
    g.at = G.time
    do
      for k = 0, #FLAGS - 1 do
        m:set(FLAGS[k + 1], bit(nil, f, k))
      end
    end
    n.pose = nil
    for _, k in { "sit", "eat", "play", "game", "cut", "strum", "drum", "cheer" } do
      if bit(nil, f, R.indexOf(FLAGS, k)) then
        n.pose = k
      end
    end
    if st == "sit" and n.state ~= "sit" then
      local a = G.physics:groundAt(x + math.sin(g.h) * 0.5, z + math.cos(g.h) * 0.5, y + 1.05) - y
      m:sitAt(if a > 0.55 then a else 0)
    end
    local _t7 = st
    g.state = _t7
    n.state = _t7
    local _t8 = self.arms[ix(r[9])]
    m.arm = if T(_t8) then _t8 else nil
    local life = r[10] / 200 * (if (n.def.life or 0) ~= 0 then n.def.life else 10)
    if life < n.life - 0.01 then
      n.hurtAt = G.time
    end
    n.life = life
    if T(r[11]) and r[11] ~= g.punch and not T(m.punch) then
      local kind = PUNCH[math.ceil(r[11] / 2)]
      m.punch = { kind = kind, side = if math.fmod(r[11], 2) ~= 0 then -1 else 1, t = 0, dur = LAST[kind] }
      if n.pos:distanceTo(G.player.pos) < 30 then
        G.audio:swing(1, kind == "swing", n.pos)
      end
    end
    g.punch = r[11]
    local shot = bit(nil, f, SHOT)
    if shot and not g.shot and n.pos:distanceTo(G.player.pos) < 90 then
      m.recoil = 1
      local a = { n.pos.x + math.sin(g.h) * 0.75, n.pos.y + 1.33, n.pos.z + math.cos(g.h) * 0.75 }
      G.arms:ghost(n, "popgun", a, { a[1] + math.sin(g.h) * 25, a[2], a[3] + math.cos(g.h) * 25 })
    end
    g.shot = shot
  end
  Folk.check = function(self, dt)
    for _, n in iter(G.npcs.list) do
      if not n.ghost then
        continue
      end
      local g = n.g
      if n.state ~= g.state or n.scripted or n.heed or (n.talkT or nan) > 0 or n.out ~= g.out or n.present ~= g.here then
        self:take(n, n.state == "fall" or n.state == "brawl" or n.state == "flee" or n.out ~= g.out)
      end
    end
    for _, v in iter(self.cars) do
      if v.ghost and (v.driver == G.player or T(v.route) or (T(v.g) and T(v.g.ride) and not v.ai)) then
        v.ghost = false
        v.holder = self.me
        v.g = nil
        v.takenT = G.time
        R.dyn(self.takes, "push", CARS + v.num)
      end
    end
    local _t9 = self.calmT - dt
    self.calmT = _t9
    if _t9 > 0 then
      return
    end
    self.calmT = 0.5
    R.forEach(G.npcs.list, function(_, n, i)
      if not (n.alone or n.owner == self.me) or not ((self:quiet(n) or 0) ~= 0) then
        return
      end
      if n.alone then
        n.alone = false
      else
        n.owner = 0
        R.dyn(self.frees, "push", i)
        n.sent = nil
      end
      self:grade(n)
    end)
    for _, v in iter(self.cars) do
      if v.holder == self.me and not T(v.driver) and not T(v.route) and not v.getOn and not v.tum and G.time - (v.takenT or -99) > 4 and (if v.ai then not ((v.hitT or nan) > 0) else not T(v.round) and (v.restT or nan) > 5) then
        v.holder = 0
        R.dyn(self.frees, "push", CARS + v.num)
        v.sent = nil
        self:gradeCar(v)
      end
    end
    for _, _t10 in R.arr(self.convoy, true) do
      local k, c = _t10[1], _t10[2]
      if G.time - c.at > 2 then
        self:drop(c)
        self.convoy:delete(k)
      end
    end
  end
  Folk.step = function(self, n, dt)
    local g = n.g
    local late = math.min(0.5, G.time - g.at)
    local k = 1 - math.exp(-9 * R.num(dt))
    n.pos.x += (g.x + g.vx * late - n.pos.x) * k
    n.pos.z += (g.z + g.vz * late - n.pos.z) * k
    n.pos.y += (g.y - n.pos.y) * (1 - math.exp(-14 * R.num(dt)))
    n.heading = dampAngle(nil, n.heading, g.h, 10, dt)
    return g.speed
  end
  Folk.near = function(self, pos, far)
    for _, p in iter(self.on.list) do
      if p.present and hypot(p.pos.x - pos.x, p.pos.z - pos.z) < (far or nan) then
        return true
      end
    end
    return false
  end
  Folk.gradeCar = function(self, v)
    local g = not not T(self.host) and (if T(v.holder) then v.holder else self.host) ~= self.me
    if g == v.ghost then
      return
    end
    v.ghost = g
    if g then
      if T(v.route) then
        if G.joyride.v == v then
          G.joyride.at = nil
        end
        v.route = nil
      end
      v.g = { ride = not not v.ai, x = v.pos.x, y = v.pos.y, z = v.pos.z, h = v.heading, speed = 0, pitch = v.pitch, roll = v.roll, steer = 0, at = G.time, heard = false }
      return
    end
    local ride = if T(v.g) then v.g.ride else v.g
    v.g = nil
    if not T(ride) or T(v.driver) then
      return
    end
    local o = R.find(G.vehicles.outings, function(_, q) return q.id == v.rider.id end)
    if not T(v.round) and not o then
      self:home(v)
      return
    end
    local r = roadNearest(nil, v.pos.x, v.pos.z)
    local dir = if math.sin(v.heading) * r.tx + math.cos(v.heading) * r.tz < 0 then -1 else 1
    local d = if T(v.round) then v.round else { cruise = if T(o.cruise) then o.cruise else if T(v.spec.car) then 10 else 11, lane = 1.7 }
    v.ai = { s = r.s, dir = dir, cruise = d.cruise, lane = d.lane, off = (v.pos.x - r.x) * r.tz * dir - (v.pos.z - r.z) * r.tx * dir - d.lane }
    v.parked = false
    if o and not T(v.round) then
      o.away = v
    end
  end
  Folk.home = function(self, v)
    v.getOn = nil
    v.route = nil
    v.ai = nil
    if T(v.riderModel) then
      v.riderModel.mesh.visible = false
    end
    if T(v.bag) then
      v.bag.visible = false
    end
    v.parked = true
    if T(v.home) then
      v.pos:set(R.index(v.home, 0), R.index(v.home, 1), R.index(v.home, 2))
      v.heading = R.index(v.home, 3)
    end
    calm(nil, v)
    G.vehicles:sync(v, 0)
  end
  Folk.lose = function(self, v)
    for _, o in G.vehicles.outings do
      if o.away == v then
        o.away = nil
        o.lost = G.clock.day
        v.day = G.clock.day
      end
    end
    if T(v.route) and T(v.route.by) then
      v.route.by:thrown(v)
    end
    if T(v.driver) then
      return
    end
    v.getOn = nil
    v.route = nil
    v.ai = nil
    v.parked = true
    if T(v.riderModel) then
      v.riderModel.mesh.visible = false
    end
  end
  Folk.seeCar = function(self, v, r)
    local g = v.g
    local f = r[8]
    local ride = bit(nil, f, 0)
    if ride and (v.broken or 0) ~= 0 then
      G.vehicles.wrecks:mend(v)
    end
    if not ride and ((v.broken or 0) ~= 0 or T(v.goal) or v.tip) then
      g.ride = false
      g.heard = true
      return
    end
    if not ride and not T(v.holder) and not T(g.ride) and (g.heard or 0) ~= 0 then
      return
    end
    g.ride = ride
    g.heard = true
    g.x = r[2] / 50
    g.y = r[3] / 50
    g.z = r[4] / 50
    g.h = r[5] / 256 * math.pi * 2
    g.speed = r[6] / 4 * (if bit(nil, f, 2) then -1 else 1)
    g.pitch = (r[9] - 128) / 80
    g.roll = (r[10] - 128) / 80
    g.steer = (r[11] - 128) / 120
    g.at = G.time
    if ride and not v.ai then
      v.ai = { s = 0, dir = 1, cruise = 8, lane = 1.9 }
      v.parked = false
      calm(nil, v)
    elseif not ride then
      v.ai = nil
      v.parked = true
    end
    if T(v.riderModel) then
      local on = bit(nil, f, 3)
      if on and not T(v.riderModel.mesh.visible) then
        if v.rider.type == "student" then
          v.riderModel:wear(v.rider.model.o)
        end
        G.vehicles:seat(v)
      end
      v.riderModel.mesh.visible = on
    end
    if T(v.bag) then
      v.bag.visible = bit(nil, f, 4)
    end
    v.fallen = if bit(nil, f, 1) then 1 else 0
    if not ride or hypot(g.x - v.pos.x, g.z - v.pos.z) > 15 then
      v.pos:set(g.x, g.y, g.z)
      v.heading = g.h
      v.pitch = g.pitch
      v.roll = g.roll
      v.speed = 0
    end
  end
  Folk.drive = function(self, v, dt)
    local g = v.g
    if T(v.goal) or ((v.broken or 0) ~= 0 and not v.ai) or (v.tip and not v.ai) then
      return false
    end
    if not v.ghost or not T(g) or (not (T(g.ride) and v.ai) and not T(v.holder)) then
      return false
    end
    v.tip = nil
    v.tum = nil
    v.knock = nil
    v.hitT = 0
    if not T(g.ride) then
      v.speed = 0
      return true
    end
    self:glide(v, g, dt)
    local P = G.player
    local was = P.health
    if G.time - (v.grazeT or -9) > 1.5 then
      local fx, fz = v:forward()
      G.vehicles:graze(v, fx, fz)
      if (P.health or nan) < (was or nan) then
        v.grazeT = G.time
      end
    end
    return true
  end
  Folk.glide = function(self, v, g, dt)
    local late = math.min(1.5, G.time - g.at)
    local k = 1 - math.exp(-9 * (dt or nan))
    local q = v.pos
    q.x += (g.x + math.sin(g.h) * g.speed * late - q.x) * k
    q.z += (g.z + math.cos(g.h) * g.speed * late - q.z) * k
    q.y += (g.y - q.y) * k
    v.heading = dampAngle(nil, v.heading, g.h, 9, dt)
    v.speed = g.speed
    v.pitch += (g.pitch - v.pitch) * k
    v.roll += (g.roll - v.roll) * k
    v.steerAng = add(v.steerAng, (R.num(g.steer) - R.num(v.steerAng)) * k)
  end
  Folk.seeForce = function(self, id, r)
    local i = r[1] - FORCE
    local key = S(id) .. ":" .. S(i)
    local c = self.convoy:get(key)
    local kind = self.on.kinds[r[7] - 1 + 1]
    if i == HELI then
      if not c then
        c = { h = G.force:chopper(), heli = true }
        c.h.group.visible = true
        c.h.pos:set(r[2] / 50, r[3] / 50, r[4] / 50)
        self.convoy:set(key, c)
      end
    else
      if not R.includes(({ "police", "jeep", "army" }), kind) then
        return
      end
      if c and c.v.kind ~= kind then
        self:drop(c)
        c = nil
      end
      if not c then
        local v = G.force:make(kind, r[2] / 50, r[4] / 50, r[5] / 256 * math.pi * 2)
        v.pos.y = r[3] / 50
        G.scene:add(v.group)
        c = { v = v }
        self.convoy:set(key, c)
      end
    end
    c.at = G.time
    c.g = {
      x = r[2] / 50,
      y = r[3] / 50,
      z = r[4] / 50,
      h = r[5] / 256 * math.pi * 2,
      speed = r[6] / 4,
      flags = r[8],
      pitch = (r[9] - 128) / 80,
      roll = (r[10] - 128) / 80,
      steer = (r[11] - 128) / 120,
      at = G.time
    }
  end
  Folk.drop = function(self, c)
    if c.heli then
      c.h:rope(false)
      c.h.group.visible = false
      G.scene:remove(c.h.group)
    else
      G.scene:remove(c.v.group)
    end
  end
  Folk.update = function(self, dt)
    local near = math.huge
    for _, c in R.arr(R.values(self.convoy), true) do
      local g = c.g
      if c.heli then
        local h = c.h
        local k = 1 - math.exp(-6 * (dt or nan))
        local late = math.min(0.5, G.time - g.at)
        h.pos.x += (g.x + math.sin(g.h) * g.speed * late - h.pos.x) * k
        h.pos.y += (g.y - h.pos.y) * k
        h.pos.z += (g.z + math.cos(g.h) * g.speed * late - h.pos.z) * k
        h.heading = dampAngle(nil, h.heading, g.h, 5, dt)
        h.group.rotation:set(g.pitch, h.heading, g.roll, "YXZ")
        h.rotor.rotation.y += (dt or nan) * 31
        h.tail.rotation.x += (dt or nan) * 47
        local on_ = bit(nil, g.flags, 0)
        h:rope(on_, if on_ then math.max(1, h.pos.y - G.terrain:h(h.pos.x, h.pos.z)) else 0)
        continue
      end
      local v = c.v
      self:glide(v, g, dt)
      G.vehicles:sync(v, dt)
      local on = bit(nil, g.flags, 0)
      local d = v.pos:distanceTo(G.player.pos)
      G.force:lights(v, on, bit(nil, g.flags, 1), d)
      if on then
        near = math.min(near, d)
      end
    end
    local _t12 = near < 130 and not T(G.force.star)
    if _t12 then
      local _t11 = (if (self.sirenT or 0) ~= 0 then self.sirenT else 0) - (dt or nan)
      self.sirenT = _t11
      _t12 = _t11 <= 0
    end
    if _t12 then
      self.sirenT = 3.2
      G.audio:siren(clamp(nil, 0.95 - near / 140, 0.1, 0.8))
    end
  end
  Folk.blips = function(self, l)
    for _, c in R.arr(R.values(self.convoy), true) do
      local q = if c.heli then c.h.pos else c.v.pos
      R.dyn(l, "push", { x = q.x, z = q.z, color = if c.heli then "#ff8a5a" else "#8fa0c8", icon = if c.heli then "helicopter" else "police" })
    end
  end
  E.Folk = Folk
end
