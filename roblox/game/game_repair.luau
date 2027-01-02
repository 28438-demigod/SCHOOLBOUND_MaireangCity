-- Made from the web game's src/game/repair.js by roblox/tools/build.mjs. Change that file, not this one.
--!nocheck
--!nolint
return function(R, M, W)
local E = M["game/repair"]
local len, ix, T, S, add, iter, nan = R.len, R.ix, R.T, R.S, R.add, R.iter, 0 / 0
local function round(x) return math.floor(x + 0.5) end
local function trunc(x) return x < 0 and math.ceil(x) or math.floor(x) end
local function hypot(a, b) return math.sqrt(a * a + b * b) end
local random = R.random
  local G = M["core/game"].G
  local clamp = M["core/util"].clamp
  local dampAngle = M["core/util"].dampAngle
  local makeRing = M["game/rings"].makeRing
  local pulse = M["game/rings"].pulse
  local saveGame = M["game/state"].saveGame
  local PRICE = 50
  E.PRICE = PRICE
  local OWN = 75
  E.OWN = OWN
  local WORK = 3.6
  local function pick(_, a) return a[math.floor(random() * #a) + 1] end
  local Repairs = R.class("Repairs")
  Repairs.constructor = function(self, scene)
    local _t1 = G.world.spots.farm.repair
    self.at = _t1
    local q = _t1
    self.n = G.npcs:get("getpak")
    self.n.errand = self
    self.ring = makeRing(nil, scene, q.x, G.terrain:h(q.x, q.z), q.z, q.r, true)
    self.job = nil
    self.told = nil
    self.cur = nil
    G.interact.riding = function(_) return self:offer() end
    G:on("timeSkip", function(_)
      self:stop()
      self:give()
    end)
    self.mine = nil
  end
  Repairs.get_open = function(self)
    local n = self.n
    local p = n.def.post
    return not not self.job or (n.present and not T(n.out) and R.includes(({ "idle", "walk", "pause" }), n.state) and n.goalKey == "stay:post" and not n.scripted and hypot(n.pos.x - R.index(p, 0), n.pos.z - R.index(p, 1)) < 7)
  end
  Repairs.inside = function(self, v) return hypot(v.pos.x - self.at.x, v.pos.z - self.at.z) < self.at.r + 0.3 and math.abs(v.pos.y - self.ring.position.y) < 1.5 end
  Repairs.offer = function(self)
    local v = G.player.vehicle
    if not T(v) or not self:inside(v) or not T(self.open) then
      self.told = nil
      return self:self(v)
    end
    if (self.job and not T(self.job.home)) or not T(self.open) or G.player.mount or v.tum or v.tip or math.abs(v.speed) > 3 or (G.conduct.stars or nan) > 3 then
      return nil
    end
    if (v.broken or 0) ~= 0 then
      return self:self(v)
    end
    if (v.cond or nan) > 99.5 and not v.dented then
      if self.told ~= v then
        self.told = v
        self:say(pick(nil, { "คันนี้ยังดีอยู่เลย ไม่ต้องซ่อม เก็บเงินไว้กินหนมเถอะ", "ฟังเสียงก็รู้ เครื่องยังดี ไปขี่ให้พังก่อนค่อยมา" }))
      end
      return nil
    end
    if self.told ~= v then
      self.told = v
      self:say(pick(nil, { "โห ไปโดนไหรมา จอดเลย ห้าสิบบาทเหมือนใหม่", "จอดตรงวงเลย เดี๋ยวจัดให้ ห้าสิบบาท" }))
    end
    if not self.cur or self.cur.v ~= v then
      self.cur = { v = v, label = "ซ่อมรถ " .. S(PRICE) .. " บาท", icon = "spanner", run = function(_) return self:start(v) end }
    end
    return self.cur
  end
  Repairs.say = function(self, t)
    self.n:say(t, 3)
    G.hud:subtitle(self.n.name, t, 3)
  end
  Repairs.self = function(self, v)
    local p = G.player
    if not G.state.canMend or not T(v) or self.mine or p.mount or v.tum or v.tip or (v.hold or 0) ~= 0 or math.abs(v.speed) > 1.5 or not ((v.cond or nan) < 99.5 or v.dented or (v.broken or 0) ~= 0) then
      return nil
    end
    if not self.cur or self.cur.v ~= v or not T(self.cur.own) then
      self.cur = { v = v, own = true, label = "ซ่อมเอง " .. S(OWN) .. " บาท", icon = "spanner", run = function(_) return self:begin(v) end }
    end
    return self.cur
  end
  Repairs.begin = function(self, v)
    local p = G.player
    if self.mine then
      return
    end
    if (G.state.money or nan) < OWN then
      G.audio:fail()
      G.hud:notify("🔧 ค่าอะไหล่ <b>" .. S(OWN) .. " บาท</b> เงินไม่พอ", "bad", 3)
      return
    end
    if T(p.vehicle) then
      G.vehicles:exit(p, true)
    end
    local q = self:spot(v, p)
    p.vel:set(0, 0, 0)
    p.pos.x = q.x
    p.pos.z = q.z
    G.physics:resolveCircle(p.pos, 0.3, p.pos.y + 0.45, p.pos.y + 1.7)
    p.crouching = false
    p.sprinting = false
    p.heading = q.face
    p.control = false
    p.tool = "wrench"
    p.model:set("squat", true)
    p.model:set("weld", true)
    v.speed = 0
    v.hold = true
    self.mine = { v = v, t = 0, next = 0.3, health = p.health }
    G.audio:arm()
  end
  Repairs.work = function(self, dt)
    local m = self.mine
    local p = G.player
    local v = m.v
    m.t += dt
    if (p.health or nan) < m.health - 0.5 or (G.conduct.busy or 0) ~= 0 or T(p.vehicle) or (p.down or 0) ~= 0 or R.indexOf(G.vehicles.list, v) < 0 or hypot(v.pos.x - p.pos.x, v.pos.z - p.pos.z) > v.spec.nose + 1.4 then
      self:give()
      G.hud:notify("ซ่อมไม่เสร็จ ยังไม่เสียเงิน", "bad", 2.5)
      return
    end
    local _t2 = m.next - dt
    m.next = _t2
    if _t2 <= 0 then
      m.next = 0.16 + random() * 0.3
      m.n = add(if T(m.n) then m.n else 0, 1)
      G.audio:chip(p.pos, true, 0.7 + random() * 0.5)
    end
    if (m.t or nan) < WORK then
      return
    end
    G.state.money -= OWN
    self:give()
    G.vehicles.wrecks:mend(v)
    v.cond = 100
    v.stir = true
    G.audio:success()
    G.hud:notify("🔧 ซ่อม<b>" .. S(v.name) .. "</b>เสร็จแล้ว <small>−฿" .. S(OWN) .. "</small>", "good", 3)
    saveGame(nil, G.state)
  end
  Repairs.give = function(self)
    local m = self.mine
    local p = G.player
    if not m then
      return
    end
    self.mine = nil
    m.v.hold = false
    p.tool = nil
    p.model:set("squat", false)
    p.model:set("weld", false)
    if not ((G.conduct.busy or 0) ~= 0) then
      p.control = true
    end
  end
  Repairs.start = function(self, v)
    local st = G.state
    local n = self.n
    if (st.money or nan) < PRICE then
      G.audio:fail()
      self:say("เงินไม่พอนิ ห้าสิบบาทเอง ไปหามาก่อนนะ")
      return
    end
    st.money -= PRICE
    G.audio:cash()
    n:releaseSeat()
    n:setPose(nil)
    n.path = nil
    n.model:set("weld", false)
    n.model.arm = "wrench"
    n.scripted = true
    n.state = "errand"
    n.goalKey = "repair"
    self.job = { v = v, t = 0, on = 0, next = 0, home = false }
    v.hold = true
    self:say(pick(nil, { "ดับเครื่องแป๊บนึง", "รอแป๊บ เดี๋ยวจัดให้", "น็อตหลวมทั้งคันเลยนิ" }))
  end
  Repairs.spot = function(self, v, n)
    if n == nil then
      n = self.n
    end
    local S_ = v.spec
    local c = math.cos(v.heading)
    local s = math.sin(v.heading)
    local dx = n.pos.x - v.pos.x
    local dz = n.pos.z - v.pos.z
    local a = dx * c - dz * s
    local b = dx * s + dz * c
    local m = 0.42
    local x = clamp(nil, a, -S_.half, S_.half)
    local z = clamp(nil, b, -S_.nose, S_.nose)
    if S_.half - math.abs(a) > S_.nose - math.abs(b) or math.abs(b) > (S_.nose or nan) then
      z = (if b < 0 then -1 else 1) * (S_.nose + m)
    else
      x = (if a < 0 then -1 else 1) * (S_.half + m)
    end
    local w = { v:toWorld(x, z) }
    local e = { v:toWorld(clamp(nil, x, -S_.half * 0.6, S_.half * 0.6), clamp(nil, z, -S_.nose * 0.6, S_.nose * 0.6)) }
    return { x = w[1], z = w[2], face = math.atan2(e[1] - w[1], e[2] - w[2]) }
  end
  Repairs.step = function(self, n, dt)
    local j = self.job
    local p = n.def.post
    if (n.stunT or nan) > 0 then
      n.stunT -= dt
      return 0
    end
    if not j then
      n.state = "idle"
      return 0
    end
    if T(j.home) then
      local d_ = hypot(R.index(p, 0) - n.pos.x, R.index(p, 1) - n.pos.z)
      if d_ < 0.15 or (j.t or nan) > 12 then
        self.job = nil
        n.scripted = false
        n.state = "idle"
        n.goalKey = ""
        n.model.arm = nil
        return 0
      end
      G.npcs:stepToward(n, R.index(p, 0), n.pos.y, R.index(p, 1), 1.6, dt)
      return 1.6
    end
    local _t4 = j.q
    if not T(_t4) then
      local _t3 = self:spot(j.v)
      j.q = _t3
      _t4 = _t3
    end
    local q = _t4
    local d = hypot(q.x - n.pos.x, q.z - n.pos.z)
    if not T(j.on) and d > 0.18 and (j.t or nan) < 5 then
      G.npcs:stepToward(n, q.x, n.pos.y, q.z, 2.4, dt)
      return 2.4
    end
    n.heading = dampAngle(nil, n.heading, q.face, 12, dt)
    if not T(j.on) then
      j.on = 0.000001
      if n.pose ~= "weldlow" then
        n:setPose("weldlow")
      end
    end
    j.on = add(j.on, dt)
    return 0
  end
  Repairs.update = function(self, dt, blips)
    local n = self.n
    local j = self.job
    local open = self.open
    self.ring.visible = open
    if (open and open ~= "") then
      pulse(nil, self.ring)
      R.dyn(blips, "push", { x = self.at.x, y = self.ring.position.y, z = self.at.z, color = "#ff4a4a", icon = "spanner" })
    end
    if self.mine then
      self:work(dt)
    end
    if not j then
      return
    end
    j.t += dt
    if T(j.home) then
      if n.state ~= "errand" then
        self:stop()
      end
      return
    end
    local v = j.v
    if n.state ~= "errand" or not n.present or T(n.out) or hypot(v.pos.x - self.at.x, v.pos.z - self.at.z) > self.at.r + 3 then
      self:undo()
      return
    end
    local _t6 = (j.on or nan) > 0
    if _t6 then
      local _t5 = j.next - dt
      j.next = _t5
      _t6 = _t5 <= 0
    end
    if _t6 then
      j.next = 0.16 + random() * 0.3
      j.n = add(if T(j.n) then j.n else 0, 1)
      G.audio:chip(n.pos, true, 0.7 + random() * 0.5)
      if math.fmod(j.n, 4) == 0 then
        G.audio:tone(90, 0.22, { type = "sawtooth", vol = 0.03 })
      end
    end
    if (j.on or nan) >= WORK then
      self:done(v)
    end
  end
  Repairs.done = function(self, v)
    local n = self.n
    v.hold = false
    G.vehicles.wrecks:mend(v)
    v.cond = 100
    v.stir = true
    if v.driver == G.player and T(v.spec.engine) then
      G.audio:engineStop(v.id)
      G.audio:engineStart(v.id, v.spec.voice, true)
    end
    G.audio:success()
    G.hud:notify("🔧 <b>" .. S(v.name) .. "</b> ซ่อมเสร็จ เหมือนใหม่!", "good", 3)
    n:setPose(nil)
    self:say(pick(nil, { "เสร็จแล้ว! เบามือหน่อยนะ", "เรียบร้อย น็อตเหลือตัวนึง ช่างมัน", "เหมือนใหม่แล้ว เอาไปซิ่งได้" }))
    self.job.home = true
    self.job.t = 0
    saveGame(nil, G.state)
  end
  Repairs.undo = function(self)
    G.state.money += PRICE
    G.hud:notify("ซ่อมไม่เสร็จ ได้<b>เงินคืน</b>แล้ว", "bad", 3)
    self:stop()
  end
  Repairs.stop = function(self)
    local n = self.n
    local j = self.job
    if not j then
      return
    end
    j.v.hold = false
    self.job = nil
    n.scripted = false
    n.goalKey = ""
    if n.state == "errand" then
      n.state = "idle"
      n:setPose(nil)
      n.model.arm = nil
    end
  end
  R.getters(Repairs, { "open" })
  E.Repairs = Repairs
end
