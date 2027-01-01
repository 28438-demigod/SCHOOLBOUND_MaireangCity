-- Made from the web game's src/entities/raid.js by roblox/tools/build.mjs. Change that file, not this one.
--!nocheck
--!nolint
return function(R, M, W)
local E = M["entities/raid"]
local len, ix, T, S, add, iter, nan = R.len, R.ix, R.T, R.S, R.add, R.iter, 0 / 0
local function round(x) return math.floor(x + 0.5) end
local function trunc(x) return x < 0 and math.ceil(x) or math.floor(x) end
local function hypot(a, b) return math.sqrt(a * a + b * b) end
local random = R.random
  local G = M["core/game"].G
  local dampAngle = M["core/util"].dampAngle
  local saveGame = M["game/state"].saveGame
  local POINTS = 10
  local STAMPS = 4
  local TIME = 55
  local function pick(_, a) return a[math.floor(random() * #a) + 1] end
  local COME = { "หยุดอยู่ตรงนั้นทุกคน!", "วางบ๊วยลงเดี๋ยวนี้!", "จับได้คาซองเลยนะ!" }
  local RUN = { "ครูมา!! หนีเร็ว!", "ใครฟ้องเนี่ย!", "ทิ้งบ๊วยก่อน! ไป ๆ!", "แยกกันหนี!", "เฮ้ย! ตัวใครตัวมัน!" }
  local WHILE = { "นี่แน่ะ! บ๊วยอร่อยนักใช่มั้ย!", "บอกกี่รอบแล้ว!", "หนีครูพ้นเหรอ!", "เวลาเรียนไม่ใช่เวลากินบ๊วย!" }
  local SORRY = { "โอ๊ย! ไม่กินแล้วครับ!", "ยอมแล้วครับครู!", "ซองเดียวเองครับ! โอ๊ย!", "เข็ดแล้วครับ!" }
  local Raid = R.class("Raid")
  Raid.constructor = function(self, mgr)
    self.mgr = mgr
    self.on = false
    self.squad = {}
    self.prey = {}
  end
  Raid.init = function(self) self.gang = R.filter(self.mgr.list, function(_, n) return n.def.day == "backwc" end) end
  Raid.get_over = function(self) return G.state.raidDay == G.clock.day end
  Raid.off = function(self, n) return self.over and not (T(self.on) and (self.t or nan) < 0) and n.def.day == "backwc" end
  Raid.there = function(self, n) return n.present and not ((n.out or 0) ~= 0) and not n.scripted and R.includes(({ "sit", "idle" }), n.state) and R.re("backwc", ""):test(n.goalKey) end
  Raid.get_can = function(self)
    return not T(self.on) and not self.over and not ((G.conduct.stars or 0) ~= 0) and not ((G.conduct.busy or 0) ~= 0) and not G.missions.active and not T(G.bout.on) and #R.filter(self.gang, function(_, n) return self:there(n) end) > 1
  end
  Raid.start = function(self)
    if not self.can then
      return
    end
    local p = G.player
    self.on = true
    self.t = -1
    G.state.raidDay = G.clock.day
    p.control = false
    p.vel:set(0, 0, 0)
    G.hud:fade(true)
    self.timer = W.setTimeout(nil, function(_)
      self.timer = 0
      self:arrive()
    end, 900)
  end
  Raid.take = function(self, n)
    local M_ = self.mgr
    if n == M_.follower then
      M_:unfollow()
    end
    if G.talk.n == n then
      G.talk:drop()
    end
    local q = R.indexOf(M_.queue, n)
    if (q or nan) >= 0 then
      R.splice(M_.queue, q, 1)
    end
    n:releaseSeat()
    n:setPose(nil)
    n.after = nil
    n.awayTo = nil
    n.way = nil
    n.path = nil
    n.model:set("fall", false)
    n.scripted = true
    n.errand = self
    n.state = "errand"
    n.goalKey = "raid"
    n.stunT = 0
  end
  Raid.arrive = function(self)
    local p = G.player
    local M_ = self.mgr
    local c = G.world.rooms:get("backwc").center
    local function put(_, n, dx, dz)
      local at = { x = c[1] + dx, z = c[3] + (dz or nan) }
      G.physics:resolveCircle(at, 0.3, c[2] + 0.45, c[2] + 1.7)
      n:appear(at.x, c[2], at.z, -math.pi / 2)
    end
    self.prey = R.filter(self.gang, function(_, n) return self:there(n) end)
    R.forEach(self.prey, function(_, n, i)
      self:take(n)
      n.began = true
      n.quarry = true
      n.stamped = 0
      n.runAt = 0.5 + i * 0.16 + random() * 0.4
    end)
    self.squad = R.filter(R.map(({ "d0", "d1", "thong" }), function(_, id) return M_:get(id) end), function(_, n) return if T(n) then not ((n.out or 0) ~= 0) else n end)
    R.forEach(self.squad, function(_, n, i)
      self:take(n)
      n.hits = 0
      n.cd = 0
      n.mark = nil
      put(nil, n, 6.1 + i * 0.25, ({ 0.2, -1.1, 1.4 })[ix(i)])
    end)
    p:spawn(c[1] + 7.6, c[2], c[3] + 0.3, -math.pi / 2)
    self.t = 0
    local st = G.state
    local got = math.min(100, st.conduct + POINTS) - st.conduct
    st.conduct += got
    saveGame(nil, st)
    G.hud:fade(false)
    p.control = true
    G.audio:whistle()
    if self.squad[1] then
      local s = pick(nil, COME)
      self.squad[1]:say(s, 2.6)
      G.hud:subtitle(self.squad[1].name, s, 2.4)
    end
    G.hud:notify("📣 ฟ้องครูออยแล้ว <span style=\"color:#8dffa0\">" .. (if (got and got ~= 0) then "+" .. S(got) .. " คะแนนความประพฤติ" else "คะแนนความประพฤติเต็มร้อยอยู่แล้ว") .. "</span>", "good", 4.5)
    G.hud:objective("ช่วยครูไล่จับแก๊งบ๊วยจอมพลัง! <small>ตอนนี้กระทืบพวกนี้ได้ ไม่ติดดาว</small>")
  end
  Raid.leave = function(self, n)
    n.errand = nil
    n.quarry = false
    n.scripted = false
    n.goalKey = ""
    n.mark = nil
    n.path = nil
    n.way = nil
    n.hits = 0
    if not ((n.out or 0) ~= 0) then
      n.began = false
    end
    if n.state == "errand" then
      n.state = "idle"
    end
  end
  Raid["end"] = function(self, word)
    if word and self.squad[1] and self.squad[1].state == "errand" then
      local s = if R.some(self.prey, function(_, n) return n.out end) then "ขอบใจมากที่มาบอกครู ที่เหลือครูจัดการเอง" else "หนีไปได้หมดเลย... แต่ขอบใจมากนะที่มาบอก"
      local d0 = self.squad[1]
      d0:say(s, 3.4)
      G.hud:subtitle(d0.name, s, 3.4)
    end
    for _, n in R.join_(true, self.prey, true, self.squad) do
      self:leave(n)
    end
    self.prey = {}
    self.squad = {}
    self.on = false
    G.hud:objective("")
  end
  Raid.reset = function(self)
    if T(self.timer) then
      W.clearTimeout(nil, self.timer)
      self.timer = 0
      G.hud:fade(false)
      G.player.control = true
    end
    if T(self.on) then
      self["end"](self)
    end
  end
  Raid.get_left = function(self) return R.filter(self.prey, function(_, n) return n.quarry and not ((n.out or 0) ~= 0) and n.present end) end
  Raid.update = function(self, dt)
    if not T(self.on) or (self.t or nan) < 0 then
      return
    end
    self.t += dt
    for _, n in self.prey do
      if n.quarry and not ((n.out or 0) ~= 0) and (n.state == "idle" or n.state == "pause") then
        n.state = "errand"
      end
    end
    for _, n in R.arr(self.squad, true) do
      if n.state ~= "errand" then
        self:leave(n)
        self.squad = R.filter(self.squad, function(_, q) return q ~= n end)
      end
    end
    if (G.conduct.stars or 0) ~= 0 or (G.conduct.busy or 0) ~= 0 then
      self["end"](self)
      return
    end
    if not (len(self.left) ~= 0) or (self.t or nan) > TIME or not (len(self.squad) ~= 0) then
      self["end"](self, true)
    end
  end
  Raid.step = function(self, n, dt) return if n.quarry then self:flee(n, dt) else self:hunt(n, dt) end
  Raid.flee = function(self, n, dt)
    local M_ = self.mgr
    local near = R.sort(R.join_(true, R.dyn(self.squad, "map", function(_, q) return q.pos end), false, G.player.pos), function(_, a, b) return a:distanceToSquared(n.pos) - b:distanceToSquared(n.pos) end)[1]
    if (self.t or nan) < (n.runAt or nan) then
      n.heading = dampAngle(nil, n.heading, math.atan2(near.x - n.pos.x, near.z - n.pos.z), 10, dt)
      return 0
    end
    if (n.runAt or 0) ~= 0 then
      if random() < 0.6 then
        n:say(pick(nil, RUN), 2.2)
      end
      n.runAt = 0
    end
    if (n.stunT or nan) > 0 then
      n.stunT -= R.num(dt) * 1.6
      return 0
    end
    if near:distanceTo(n.pos) > 42 then
      self:leave(n)
      n:say("รอดแล้ว...", 2)
      return 0
    end
    local _t1 = M_.runner:away(n, near, dt)
    local ux, uz = _t1[1], _t1[2]
    local sp = math.max(3.1, 4.3 - self.t * 0.035)
    n.pos.x += ux * sp * R.num(dt)
    n.pos.z += uz * sp * R.num(dt)
    G.physics:resolveCircle(n.pos, 0.28, n.pos.y + 0.45, n.pos.y + 1.7)
    M_:settle(n, n.pos.y, dt)
    n.heading = dampAngle(nil, n.heading, math.atan2(ux, uz), 10, dt)
    return sp
  end
  Raid.hunt = function(self, n, dt)
    local M_ = self.mgr
    local R_ = M_.runner
    local function face(_, x, z) n.heading = dampAngle(nil, n.heading, math.atan2(x - n.pos.x, z - n.pos.z), 11, dt) end
    n.cd -= dt
    local r = n.mark
    if not T(r) or (r.out or 0) ~= 0 or not r.quarry or not r.present then
      local l = self.left
      local open = R.filter(l, function(_, q) return not R.some(self.squad, function(_, o) return o ~= n and o.mark == q end) end)
      local _t2 = R.sort((if #open ~= 0 then open else l), function(_, a, b) return a.pos:distanceToSquared(n.pos) - b.pos:distanceToSquared(n.pos) end)[1]
      local _t3 = if T(_t2) then _t2 else nil
      n.mark = _t3
      r = _t3
      n.hits = 0
      if not T(r) then
        return 0
      end
    end
    if r.state == "fall" then
      local bx = -math.sin(r.heading)
      local bz = -math.cos(r.heading)
      local s = if math.fmod(R.indexOf(self.squad, n), 2) ~= 0 then -1 else 1
      local mx = r.pos.x + bx * 0.75
      local mz = r.pos.z + bz * 0.75
      local _t4 = n.aidAt
      if not _t4 then
        _t4 = { x = 0, y = 0, z = 0 }
        n.aidAt = _t4
      end
      local at = _t4
      at.x = mx + bz * s * 0.62
      at.z = mz - bx * s * 0.62
      at.y = r.pos.y
      r.fallT = math.max(r.fallT, 1.2)
      local _t6 = (n.hits or nan) > 0
      if _t6 then
        local _t5 = n.hits - dt
        n.hits = _t5
        _t6 = _t5 <= 0
      end
      if _t6 then
        self:stamp(n, r)
      end
      if hypot(at.x - n.pos.x, at.z - n.pos.z) > 0.45 and n.pos:distanceTo(r.pos) > 0.9 then
        return R_:go(n, at, 5, dt, { hold = 0.15 })
      end
      face(nil, mx, mz)
      if (n.cd or nan) <= 0 then
        n.cd = 0.74
        n.model.punch = { kind = "stomp", side = 1, t = 0, dur = 0.6 }
        n.hits = 0.32
      end
      return 0
    end
    local d = n.pos:distanceTo(r.pos)
    if (n.hits or nan) > 0 then
      face(nil, r.pos.x, r.pos.z)
      local _t7 = n.hits - dt
      n.hits = _t7
      if _t7 <= 0 and (d or nan) < 2.1 then
        local x = r.pos.x - n.pos.x
        local z = r.pos.z - n.pos.z
        local _t8 = hypot(x, z)
        local l = if (_t8 or 0) ~= 0 then _t8 else 1
        G.audio:blow("kick", 1, r.pos)
        G.audio:ouch(r)
        M_:knock(r, x / l, z / l, 2.4, "fight")
        r.fallT = 4.5
        if random() < 0.6 then
          n:say(pick(nil, WHILE), 2)
        end
      end
      return 0
    end
    if (d or nan) < 1.4 and (n.cd or nan) <= 0 then
      n.cd = 0.85
      n.hits = 0.17
      n.model.punch = { kind = "kick", side = 1, t = 0, dur = 0.46 }
      return 0
    end
    return R_:go(n, r.pos, 5.5, dt, { hold = 1 })
  end
  Raid.stamp = function(self, n, r)
    if (r.out or 0) ~= 0 or r.state ~= "fall" then
      return
    end
    G.audio:blow("stomp", 1, r.pos)
    r.model.hitT = 0.3
    r.model.hitSide = if random() < 0.5 then 1 else -1
    r.stamped += 1
    local _t9 = r.stamped
    if _t9 >= STAMPS then
      G.audio:ouch(r, true)
      self.mgr:finish(r)
      return
    end
    if math.fmod(r.stamped, 2) ~= 0 then
      G.audio:ouch(r)
      r:say(pick(nil, SORRY), 1.8)
    else
      n:say(pick(nil, WHILE), 1.6)
    end
  end
  R.getters(Raid, { "over", "can", "left" })
  E.Raid = Raid
end
