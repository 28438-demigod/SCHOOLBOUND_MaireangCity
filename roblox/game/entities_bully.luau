-- Made from the web game's src/entities/bully.js by roblox/tools/build.mjs. Change that file, not this one.
--!nocheck
--!nolint
return function(R, M, W)
local E = M["entities/bully"]
local len, ix, T, S, add, iter, nan = R.len, R.ix, R.T, R.S, R.add, R.iter, 0 / 0
local function round(x) return math.floor(x + 0.5) end
local function trunc(x) return x < 0 and math.ceil(x) or math.floor(x) end
local function hypot(a, b) return math.sqrt(a * a + b * b) end
local random = R.random
  local G = M["core/game"].G
  local saveGame = M["game/state"].saveGame
  local POINTS = 5
  local HELPERS = 2
  local STAMPS = 5
  local function pick(_, a) return a[math.floor(random() * #a) + 1] end
  local SCENE = { { { "big", "เอาการบ้านมาให้พี่ลอกดิ" }, { "small", "พี่... ผมอยู่ ม.1 นะครับ" } }, { { "big", "ไหนเรียกพี่ว่าไหรนะ?" }, { "small", "พี่ต้าเรดด็อกสุดหล่อครับ..." } }, { { "big", "ยืนตรงนี้ก่อน ยังไม่ให้ไป" }, { "small", "เข้าเรียนสายแล้วครับพี่" } }, { { "big", "บีบนวดให้พี่หน่อย เมื่อยไหล่" }, { "small", "ผมสูงไม่ถึงครับ" } }, { { "big", "ร้องเพลงชาติถอยหลังให้ฟังที" }, { "small", "มะ... ไม่เป็นครับพี่" } } }
  local PLEA = { "พี่ครับ ช่วยผมด้วย!", "พี่ ๆ ช่วยหน่อยครับ!" }
  local GRUDGE = { "วันนี้ฝากไว้ก่อนนะ", "น้องมันมีคนช่วยได้ไง", "อย่าไปฟ้องครูนะ" }
  local FREE = { "พี่คนเมื่อกี้โคตรเท่เลย", "ขอบคุณที่ช่วยผมนะครับพี่", "ต่อไปผมจะไม่เดินคนเดียวแล้ว" }
  local SEEN = { "ต้าเรดด็อก! หยุดเดี๋ยวนี้!", "นั่น! รังแกเพื่อนอีกแล้วนะ!", "หยุด! ครูเห็นหมดแล้ว!" }
  local WHILE = { "รังแกน้องใช่มั้ย!", "นี่แน่ะ! นี่แน่ะ!", "จำไว้นะ!" }
  local SORRY = { "โอ๊ย! ยอมแล้วครับครู!", "ไม่ทำแล้วครับ!", "โอ๊ย ๆ ครู พอแล้ว!" }
  local WELL = { "ดีมากที่ช่วยน้อง ไปเรียนต่อได้", "ช่วยน้องแบบนี้สิ ครูภูมิใจ", "ไม่เจ็บตรงไหนนะ? เดี๋ยวครูจัดการต่อเอง" }
  local Bully = R.class("Bully")
  Bully.constructor = function(self, mgr)
    self.mgr = mgr
    self.aid = {}
    self.sayT = 5
    self.eyeT = 0
  end
  Bully.init = function(self)
    self.big = self.mgr:get("tareddog")
    self.small = self.mgr:get("dek12")
    self.lines = R.map(({ self.big, self.small }), function(_, n) return n.def.say end)
  end
  Bully.get_freed = function(self) return G.state.helped == G.clock.day end
  Bully.off = function(self, n) return (n == self.big or n == self.small) and self:get_freed() end
  Bully.there = function(self, n)
    local p = n.def.post
    return n.present and n.state == "idle" and not ((n.out or 0) ~= 0) and n.goalKey == "stay:post" and hypot(n.pos.x - R.index(p, 0), n.pos.z - R.index(p, 1)) < 0.6
  end
  Bully.get_on = function(self)
    local _t1 = not self:get_freed() and self:there(self.big)
    return if T(_t1) then self:there(self.small) else _t1
  end
  Bully.has = function(self, n) return (n == self.big or n == self.small) and self.on end
  Bully.rescue = function(self)
    if not T(self.on) then
      return
    end
    local big = self.big
    local small = self.small
    local st = G.state
    local got = math.min(100, st.conduct + POINTS) - st.conduct
    st.helped = G.clock.day
    st.conduct += got
    saveGame(nil, st)
    G.audio:success()
    G.hud:notify("🤝 ช่วยน้อง ม.1/2 ไว้ได้ <span style=\"color:#8dffa0\">" .. (if (got and got ~= 0) then "+" .. S(got) .. " คะแนนความประพฤติ" else "คะแนนความประพฤติเต็มร้อยอยู่แล้ว") .. "</span>", "good", 4.5)
    small:say("ขอบคุณครับพี่!!", 2.6)
    small.runT = G.time + 14
    local words = pick(nil, { "ยุ่งไหรด้วย! มานี่เลย!", "อยากเป็นฮีโร่หรือ? ได้!", "งั้นมาแทนน้องมันเลย!" })
    big:say(words, 2.4)
    G.hud:subtitle(big.name, words, 2.2)
    big.gone = 0
    big.model:set("point", false)
    self.mgr:provoke(big, 0.7)
    big.pack = true
    big.fightT = 60
    self.seenT = 1.4
    self.fight = true
  end
  Bully.update = function(self, dt)
    local big = self.big
    local small = self.small
    if not big then
      return
    end
    local f = self:get_freed()
    if f ~= self.was then
      self.was = f
      R.forEach(({ big, small }), function(_, n, i) n.def.say = if T(f) then ({ GRUDGE, FREE })[ix(i)] else R.index(self.lines, i) end)
    end
    local d = big.pos:distanceTo(G.player.pos)
    if T(self.on) and (d or nan) < 40 then
      local busy = (big.talkT or nan) > 0 or (small.talkT or nan) > 0
      if not busy then
        small.model.lookUp = 1
        local c = math.fmod(G.time, 5.2)
        big.model:set("point", c < 1.5)
        if c > 0.35 and c < 0.45 and not ((small.model.hitT or nan) > 0) then
          small.model.hitT = 0.12
        end
      end
      local _t2 = self.sayT - dt
      self.sayT = _t2
      if _t2 <= 0 and (d or nan) < 16 and not busy and not G.cutCam then
        if T(self.next) then
          local k, s = self.next[1], self.next[2]
          self[ix(k)]:say(s, 2.6)
          self.next = nil
          self.sayT = 6 + random() * 5
        elseif (d or nan) < 9 and random() < 0.35 then
          small:say(pick(nil, PLEA), 2.6)
          self.sayT = 7
        else
          local _t3 = pick(nil, SCENE)
          local a, b = _t3[1], _t3[2]
          self[a[1]]:say(a[2], 2.6)
          self.next = b
          self.sayT = 2.7
        end
      end
    else
      self.next = nil
    end
    if self.fight then
      self:watch(dt)
    end
  end
  Bully.get_fighting = function(self) return self.big.began and self.big.present and not ((self.big.out or 0) ~= 0) and R.includes(({ "brawl", "fall" }), self.big.state) end
  Bully.watch = function(self, dt)
    local big = self.big
    local mgr = self.mgr
    for _, n_ in R.arr(self.aid, true) do
      if n_.state ~= "errand" then
        self:leave(n_)
      end
    end
    if not T(self:get_fighting()) and not (len(self.aid) ~= 0) then
      self.fight = false
      return
    end
    local _t5 = (G.conduct.stars or 0) ~= 0 or not T(self:get_fighting()) or len(self.aid) >= HELPERS
    if not _t5 then
      local _t4 = self.seenT - dt
      self.seenT = _t4
      _t5 = _t4 > 0
    end
    if _t5 then
      return
    end
    self.seenT = 0.35
    local function free(_, n_) return not n_.scripted and not T(n_.def.keeps) and not n_.def.holy and not R.includes(({ "errand", "chase", "fall", "box" }), n_.state) end
    local n = R.sort(R.filter(mgr:witnesses(big.pos.x, big.pos.y, big.pos.z, 40, true), free), function(_, a, b) return a.pos:distanceToSquared(big.pos) - b.pos:distanceToSquared(big.pos) end)[1]
    if T(n) then
      R.dyn(self, "join", n)
    end
  end
  Bully.join = function(self, n)
    if n == self.mgr.follower then
      self.mgr:unfollow()
    end
    if G.talk.n == n then
      G.talk:drop()
    end
    n:releaseSeat()
    n:setPose(nil)
    n.way = nil
    n.path = nil
    n.scripted = true
    n.errand = self
    n.state = "errand"
    n.goalKey = "aid"
    n.aidT = 0
    n.aidCd = 0
    n.aidHit = 0
    n.aidEnd = 0
    R.dyn(self.aid, "push", n)
    if len(self.aid) == 1 then
      self.k = 0
      local s = pick(nil, SEEN)
      n:say(s, 2.6)
      G.hud:subtitle(n.name, s, 2.4)
      G.audio:whistle(n.pos)
      G.hud:notify("<b>" .. S(n.name) .. "</b> เห็นแล้ว วิ่งมาช่วย!", "good", 3.5)
    end
  end
  Bully.leave = function(self, n)
    self.aid = R.filter(self.aid, function(_, q) return q ~= n end)
    n.errand = nil
    n.scripted = false
    n.goalKey = ""
    n.way = nil
    n.aidHit = 0
    if n.state == "errand" then
      n.state = "idle"
    end
  end
  Bully.reset = function(self)
    for _, n in R.arr(self.aid, true) do
      self:leave(n)
    end
    self.fight = false
    self.next = nil
    if self.big and self.big.state == "brawl" then
      self.mgr:calm(self.big)
    end
  end
  Bully.step = function(self, n, dt)
    local r = self.big
    local R_ = self.mgr.runner
    local function face(_, x, z)
      n.heading += math.atan2(math.sin(math.atan2(x - n.pos.x, z - n.pos.z) - n.heading), math.cos(math.atan2(x - n.pos.x, z - n.pos.z) - n.heading)) * math.min(1, R.num(dt) * 11)
    end
    n.aidT = add(n.aidT, dt)
    n.aidCd -= dt
    if (r.out or 0) ~= 0 or not r.present then
      if not ((n.aidEnd or 0) ~= 0) then
        n.aidEnd = 3.4
        if self.aid[1] == n then
          local s = pick(nil, WELL)
          n:say(s, 3.2)
          G.hud:subtitle(n.name, s, 3)
        end
      end
      face(nil, G.player.pos.x, G.player.pos.z)
      local _t6 = n.aidEnd - dt
      n.aidEnd = _t6
      if _t6 <= 0 then
        self:leave(n)
      end
      return 0
    end
    if (G.conduct.stars or 0) ~= 0 or not T(self:get_fighting()) or (n.aidT or nan) > 30 then
      self:leave(n)
      return 0
    end
    if r.state == "fall" then
      local bx = -math.sin(r.heading)
      local bz = -math.cos(r.heading)
      local s = if (R.indexOf(self.aid, n) or 0) ~= 0 then -1 else 1
      local mx = r.pos.x + bx * 0.75
      local mz = r.pos.z + bz * 0.75
      local _t7 = n.aidAt
      if not _t7 then
        _t7 = { x = 0, y = 0, z = 0 }
        n.aidAt = _t7
      end
      local at = _t7
      at.x = mx + bz * s * 0.62
      at.z = mz - bx * s * 0.62
      at.y = r.pos.y
      r.fallT = math.max(r.fallT, 1.6)
      local far = hypot(at.x - n.pos.x, at.z - n.pos.z)
      local _t9 = (n.aidHit or nan) > 0
      if _t9 then
        local _t8 = n.aidHit - dt
        n.aidHit = _t8
        _t9 = _t8 <= 0
      end
      if _t9 then
        self:stamp(n)
      end
      if far > 0.4 and (n.aidT or nan) < 24 then
        return R_:go(n, at, 4.6, dt, { hold = 0.15 })
      end
      face(nil, mx, mz)
      if (n.aidCd or nan) <= 0 then
        n.aidCd = 0.78
        n.model.punch = { kind = "stomp", side = 1, t = 0, dur = 0.62 }
        n.aidHit = 0.33
      end
      return 0
    end
    local d = n.pos:distanceTo(r.pos)
    if (n.aidHit or nan) > 0 then
      face(nil, r.pos.x, r.pos.z)
      local _t10 = n.aidHit - dt
      n.aidHit = _t10
      if _t10 <= 0 and (d or nan) < 1.9 then
        local x = r.pos.x - n.pos.x
        local z = r.pos.z - n.pos.z
        local _t11 = hypot(x, z)
        local l = if (_t11 or 0) ~= 0 then _t11 else 1
        G.audio:blow("kick", 1, r.pos)
        G.audio:ouch(r)
        self.mgr:knock(r, x / l, z / l, 2.4, "fight")
        r.fallT = 5
        n:say(pick(nil, WHILE), 2)
      end
      return 0
    end
    if (d or nan) < 1.35 and (n.aidCd or nan) <= 0 then
      n.aidCd = 0.9
      n.aidHit = 0.19
      n.model.punch = { kind = "kick", side = 1, t = 0, dur = 0.5 }
      return 0
    end
    return R_:go(n, r.pos, 5.4, dt, { hold = 1 })
  end
  Bully.stamp = function(self, n)
    local r = self.big
    if (r.out or 0) ~= 0 or r.state ~= "fall" then
      return
    end
    G.audio:blow("stomp", 1, r.pos)
    r.model.hitT = 0.3
    r.model.hitSide = if random() < 0.5 then 1 else -1
    self.k += 1
    local _t12 = self.k
    if _t12 >= STAMPS then
      G.audio:ouch(r, true)
      self.mgr:finish(r)
      return
    end
    if math.fmod(self.k, 2) ~= 0 then
      G.audio:ouch(r)
      r:say(pick(nil, SORRY), 1.8)
    else
      n:say(pick(nil, WHILE), 1.6)
    end
  end
  R.getters(Bully, { "on" })
  E.Bully = Bully
end
