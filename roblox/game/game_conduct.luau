-- Made from the web game's src/game/conduct.js by roblox/tools/build.mjs. Change that file, not this one.
--!nocheck
--!nolint
return function(R, M, W)
local E = M["game/conduct"]
local len, ix, T, S, add, iter, nan = R.len, R.ix, R.T, R.S, R.add, R.iter, 0 / 0
local function round(x) return math.floor(x + 0.5) end
local function trunc(x) return x < 0 and math.ceil(x) or math.floor(x) end
local function hypot(a, b) return math.sqrt(a * a + b * b) end
local random = R.random
  local G = M["core/game"].G
  local clamp = M["core/util"].clamp
  local pointInPoly = M["entities/player"].pointInPoly
  local isStaff = M["entities/npc"].isStaff
  local inRoom
  local OFFENCES = R.ord({
    pee = { stars = 1, points = 8, label = "ฉี่ใส่คอมแอร์ท่านรอง" },
    fight = { label = "ชกต่อยเพื่อน", stars = 1, points = 4 },
    extort = { label = "ไถตังเพื่อน", stars = 1, points = 6 },
    hitTeacher = { label = "ทำร้ายครู", stars = 1, points = 12 },
    resist = { label = "สู้กับครู", stars = 1, points = 3 },
    hitAdult = { label = "ทำร้ายผู้อื่น", stars = 1, points = 8 },
    hit = { label = "ขับรถชนคน", stars = 1, points = 10 },
    speeding = { label = "ขับรถเร็วในโรงเรียน", stars = 1, points = 3 },
    borrow = { label = "เอารถคนอื่นไปขี่", stars = 0, points = 1 },
    steal = { label = "แย่งรถชาวบ้าน", stars = 1, points = 8 }
  }, "pee|fight|extort|hitTeacher|resist|hitAdult|hit|speeding|borrow|steal")
  E.OFFENCES = OFFENCES
  local SCHOOL_MAX = 3
  local OUT = { 0, 0, 2, 5 }
  local OUT_ONLINE = 4
  local COPS = 5
  local ARMY = 4
  local FINE = 100
  local CALL = { "ฮัลโหล ตำรวจไหม! มีคนทำร้ายกัน!", "แจ้งตำรวจเดี๋ยวนี้เลย!", "ช่วยด้วย! ใครก็ได้โทรเรียกตำรวจที!" }
  local function isTown(_, n) return n.type == "villager" or n.type == "shopkeeper" end
  local POLICE_AT = 0.7
  local Conduct = R.class("Conduct")
  Conduct.constructor = function(self)
    self.stars = 0
    self:forget()
    self.sentAt = 0
    self.unseen = 0
    self.seen = false
    self.cool = {}
    self.checkT = 0
    self.skipWarned = -1
    self.skipGrace = 0
    self.busy = false
    self.lineChecked = -1
    self.wasInside = nil
  end
  Conduct.forget = function(self)
    self.who = R.Set.new()
    self.down = R.Set.new()
    self.law = false
  end
  Conduct.get_wave = function(self) return if G.online then if (self.stars or nan) >= 3 then self.stars + 1 else 0 else if (self.stars or nan) >= 4 then self.stars else 0 end
  Conduct.need = function(self, k)
    return if not G.online then OUT[k + 1] else if k == 2 then OUT_ONLINE else math.ceil(#R.filter(G.npcs.list, function(_, n) return isStaff(nil, n) or n.type == "guard" end) / 2)
  end
  Conduct.count = function(self, type_, who)
    local o = OFFENCES[type_]
    local id = if T(who) then who.id else ""
    local fresh = not T(id) or not T(self.who:has(id))
    if (type_ == "hitTeacher" or type_ == "resist") and not isStaff(nil, who) and who.type ~= "guard" and who.type ~= "warden" then
      return { fresh = false, level = 0 }
    end
    if T(id) then
      self.who:add(id)
    end
    return { fresh = fresh, level = if (o.stars or 0) ~= 0 then self:level() else o.stars }
  end
  Conduct.level = function(self)
    local s = self:staffOut().now
    local t = if self.law then self:townOut() else 0
    return if (s or nan) >= (self:need(3) or nan) or t >= (OUT[4] or nan) then 3 else if (s or nan) >= (self:need(2) or nan) or t >= (OUT[3] or nan) then 2 else 1
  end
  Conduct.setStars = function(self, k)
    local before = self.stars
    if k > (before or nan) and k <= 3 and self.merit == G.clock.day then
      self.merit = nil
      k -= 1
      G.hud:notify("🙏 บุญที่ไหว้หลวงพ่อไว้ช่วยแล้ว ดาวครูหายไป 1 ดวง", "good", 4)
      if k <= (before or nan) then
        if not (k and k ~= 0) then
          self:forget()
        end
        return
      end
    end
    self.stars = clamp(nil, k, 0, 5)
    if (self.stars or nan) <= (before or nan) then
      return
    end
    self.unseen = 0
    G.audio:whistle()
    G.hud:flashStars()
    self.arrived = false
    self.sentAt = G.time
    if self.stars == 1 and not T(self.told) then
      self.told = true
      G.hud:notify("ครูที่<b>เห็นเรา</b>จะวิ่งมาจับ หนีให้พ้นสายตา", "bad", 4)
    end
    if self.stars == 2 then
      G.hud:notify("<b>ครูบอกต่อกันแล้ว!</b> ออกตามหากันเป็นวงกว้างขึ้นเรื่อย ๆ", "bad", 4)
    end
    if G.online and (self.stars or nan) > 2 then
      local _t1 = ({ { "ตำรวจมาแล้ว!", "ซ้อน้ำมาด้วย คราวนี้ตำรวจถือปืน" }, { "ทหารมาแล้ว!", "เสี่ยหนูพาทหาร หน่วยจู่โจม และเฮลิคอปเตอร์มาเอง" }, { "ท่านเปรมกับท่านปลื้มมาแล้ว!", "วิ่งไว ล้มไม่ลง โดน 3 หมัดจอด หนีอย่างเดียว!" } })[self.stars - 2]
      local big, small = _t1[1], _t1[2]
      G.audio:siren()
      G.hud:banner(big, small, { fail = true, time = 4 })
      G.audio:fail()
      return
    end
    if self.stars == 3 then
      G.hud:notify("<b>ครูรู้ที่อยู่ของเราตลอดแล้ว!</b> วิ่งให้ไว", "bad", 4)
    end
    if self.stars == 4 then
      G.audio:siren()
      G.hud:banner("ตำรวจมาแล้ว!", "ครูหมดสภาพเกือบทั้งโรงเรียน ซ้อน้ำยกตำรวจมาทั้งโรงพัก", { fail = true, time = 4 })
      G.audio:fail()
    end
    if self.stars == 5 then
      G.hud:banner("ทหารมาแล้ว!", "ซ้อน้ำหมดสภาพ เสี่ยหนูพาทหาร หน่วยจู่โจม และเฮลิคอปเตอร์มาเอง", { fail = true, time = 4 })
      G.audio:fail()
    end
  end
  Conduct.mercy = function(self)
    if (self.stars or nan) > 1 then
      self.stars -= 1
      self.unseen = 0
    else
      self:clear(false)
    end
    G.hud:notify("🙏 ดาวครูลดลง 1 ดวง" .. (if (self.stars or 0) ~= 0 then "" else " ครูเลิกตามแล้ว"), "good", 4)
  end
  Conduct.beaten = function(self, n)
    if (self.busy or 0) ~= 0 or (T(G.bout) and T(G.bout:has(n))) then
      return
    end
    if (self.stars or nan) > 0 then
      self.down:add(n)
    end
    if (self.stars or nan) > 0 and (self.stars or nan) < SCHOOL_MAX then
      self:setStars(math.max(self.stars, self:level()))
    end
    self:escalate()
  end
  Conduct.murder = function(self)
    self.merit = nil
    if not ((self.busy or 0) ~= 0) and (self.stars or nan) < 3 then
      self:setStars(3)
    end
  end
  Conduct.townOut = function(self)
    return #R.filter(G.npcs.list, function(_, n)
      local _t2 = isTown(nil, n) and n.out
      return if (_t2 or 0) ~= 0 then self.down:has(n) else _t2
    end)
  end
  Conduct.staffOut = function(self)
    local all = R.filter(G.npcs.list, function(_, n) return isStaff(nil, n) or n.type == "guard" end)
    local out = #R.filter(all, function(_, n) return if (n.out or 0) ~= 0 then n.outDay == G.clock.day else n.out end)
    local need = math.ceil(#all * POLICE_AT)
    local now = #R.filter(all, function(_, n) return if (n.out or 0) ~= 0 then self.down:has(n) else n.out end)
    return R.nul({
      out = out,
      now = now,
      need = need,
      all = #all,
      next = if (now or nan) < (self:need(2) or nan) then { self:need(2), 2 } else if (now or nan) < (self:need(3) or nan) then { self:need(3), 3 } else if (out or nan) < need and not G.online then { need, 4 } else nil
    }, "next")
  end
  Conduct.escalate = function(self)
    if G.online then
      local function fell(_, t) return #R.filter(R.arr(self.down, true), function(_, n) return n.type == t or n.id == t end) end
      if self.stars == 3 and ((fell(nil, "sonam") or 0) ~= 0 or fell(nil, "police") >= COPS) then
        self:setStars(4)
      elseif self.stars == 4 and ((fell(nil, "sia") or 0) ~= 0 or fell(nil, "soldier") >= ARMY) then
        self:setStars(5)
      end
      return
    end
    local day = G.clock.day
    local function out(_, id)
      local n = G.npcs:get(id)
      local _t3 = if T(n) then n.out else n
      return if (_t3 or 0) ~= 0 then n.outDay == day else _t3
    end
    if self.stars == 3 and not ((out(nil, "sia") or 0) ~= 0) then
      local s = self:staffOut()
      if (s.out or nan) >= (s.need or nan) then
        self:setStars(4)
      end
    end
    if self.stars == 4 and (out(nil, "sonam") or 0) ~= 0 then
      self:setStars(5)
    end
    if self.stars == 5 and (out(nil, "sia") or 0) ~= 0 then
      self:clear(false)
      G.hud:banner("เสี่ยหนูหมดสภาพ!", "ทหารถอยหมดแล้ว ไม่มีใครเอาอยู่", { time = 4.5 })
    end
  end
  Conduct.get_points = function(self) return G.state.conduct end
  Conduct.inCampus = function(self, x, z)
    local c = G.world.campus
    local f = c.farm
    if (f and f ~= "") and x > (f.x0 or nan) and x < (f.x1 or nan) and z > (f.z0 or nan) and z < (f.z1 or nan) then
      return true
    end
    return x > (c.x0 or nan) and x < (c.x1 or nan) and z > (c.z0 or nan) and z < (c:zAt(x) or nan)
  end
  Conduct.report = function(self, type_, pos, opts)
    if opts == nil then
      opts = {}
    end
    local o = OFFENCES[type_]
    if not T(o) or (self.busy or 0) ~= 0 then
      return false
    end
    if G.missions and T(G.missions.excused) and T(G.missions:excused(type_)) then
      return false
    end
    local now = G.time
    if (self.cool[type_] or 0) ~= 0 and now - self.cool[type_] < 2.5 then
      return false
    end
    local w = if T(opts.seen) then { opts.seen } else G.npcs:witnesses(pos.x, pos.y, pos.z)
    if T(opts.victim) then
      w = R.filter(w, function(_, n) return n ~= opts.victim end)
    end
    local town = if type_ == "hitAdult" and T(opts.victim) and isTown(nil, opts.victim) then G.npcs:townsfolk(pos.x, pos.y, pos.z, opts.victim) else {}
    if not (#w ~= 0) and not (#town ~= 0) then
      if T(opts.victim) and opts.victim.type == "student" and random() < 0.3 then
        opts.victim:say("เดี๋ยวฟ้องครูฝ่ายปกครองเลย!")
      end
      return false
    end
    if #town ~= 0 and not self.law and (self.stars or nan) <= SCHOOL_MAX then
      self.law = true
      self.arrived = false
      self.sentAt = now
      G.audio:siren(0.5)
      local words = CALL[math.floor(random() * #CALL) + 1]
      if town[1].present then
        town[1]:say(words, 3)
      end
      G.hud:notify("🚓 <b>" .. S(town[1].name) .. "</b> เห็น! โทรแจ้ง<b>ตำรวจ</b>แล้ว", "bad", 4.5)
    end
    local _t4 = self:count(type_, if T(opts.victim) then opts.victim else opts.seen)
    local fresh = _t4.fresh
    local level = _t4.level
    if (o.stars or 0) ~= 0 then
      self.unseen = 0
    end
    if not fresh and (self.cool[type_] or 0) ~= 0 and now - self.cool[type_] < 15 then
      return true
    end
    self.cool[type_] = now
    if (self.stars or nan) < SCHOOL_MAX then
      self:setStars(math.max(self.stars, math.min(level, SCHOOL_MAX)))
    end
    self:escalate()
    if not (level and level ~= 0) and (o.stars or 0) ~= 0 then
      return true
    end
    if not (#w ~= 0) then
      return true
    end
    G.state.conduct = math.max(0, G.state.conduct - o.points)
    local t = w[1]
    if (o.stars or 0) ~= 0 then
      t:sayRandom("chase")
    elseif o == OFFENCES.borrow then
      t:say("รถใครน่ะ? ใช้เสร็จแล้วเอามาคืนที่เดิมด้วยนะ")
    end
    G.hud:notify("<b>" .. S(t.name) .. "</b> เห็น! " .. S(o.label) .. " <span style=\"color:#ff8a8a\">−" .. S(o.points) .. " คะแนนความประพฤติ</span>", "bad", 4)
    self:checkPoints()
    return true
  end
  Conduct.checkPoints = function(self)
    if (G.state.conduct or nan) <= 0 then
      G.state.conduct = 50
      G.hud:banner("เชิญผู้ปกครอง!", "คะแนนความประพฤติหมด — ทำความดีชดเชยนะ", { fail = true, time = 4 })
    end
  end
  Conduct.clear = function(self, msg)
    if msg == nil then
      msg = true
    end
    if (self.stars or 0) ~= 0 and T(msg) then
      G.hud:notify(if (self.stars or nan) > 3 then "รอดตัวไป! พวกนั้นถอยกลับแล้ว" else "รอดตัวไป! ครูเลิกตามแล้ว", "money")
    end
    self.stars = 0
    self.unseen = 0
    self:forget()
  end
  Conduct.update = function(self, dt)
    local p = G.player
    if not p or (self.busy or 0) ~= 0 then
      return
    end
    self.checkT -= dt
    local pos = if T(p.vehicle) then p.vehicle.pos else p.pos
    if (self.stars or nan) > 0 then
      local seen = R.some(G.npcs.pursuers, function(_, n) return n.canSee end) or ((self.wave or nan) > 4 and G.force.sees) or ((self.checkT or nan) <= 0 and #G.npcs:witnesses(pos.x, pos.y, pos.z, 18) > 0)
      if seen then
        self.unseen = 0
      else
        self.unseen += dt
      end
      self.seen = seen
      if ((self.wave or 0) ~= 0 or self.law) and not self.arrived then
        self.unseen = 0
        self.arrived = R.some(G.npcs.pursuers, function(_, n) return if T(n.def.star) then n.canSee else n.def.star end) or G.time - self.sentAt > (if (self.wave or 0) ~= 0 then 45 else 28)
      end
      local need = ({ 0, 11, 18, 19, 20, 20 })[self.stars + 1]
      if (self.unseen or nan) > (need or nan) then
        self:clear()
      end
    end
    if (self.checkT or nan) > 0 then
      return
    end
    self.checkT = 0.6
    local clock = G.clock
    local min = clock.minute
    local inside = self:inCampus(pos.x, pos.z)
    local function excused(_, k) return not not (G.missions and T(G.missions.excused) and T(G.missions:excused(k))) or (k == "skip" and not not T(G.npcs.follower)) end
    if not inside and self.wasInside and clock:isSchoolTime() and not clock.weekend and not excused(nil, "escape") then
      local w = G.npcs:witnesses(pos.x, pos.y, pos.z)
      if #w ~= 0 then
        w[1]:say("ยังไม่เลิกเรียนนะ กลับเข้ามาก่อน!")
      end
    end
    self.wasInside = inside
    local ph = clock:phase()
    if self.outOf ~= add(clock.day, ph.id) then
      self.outOf = add(clock.day, ph.id)
      self.outAt = G.time
    end
    if (ph.period or 0) ~= 0 and not clock.weekend and (min or nan) > add(ph.start, 20) and G.time - self.outAt > 30 and not ((self.stars or 0) ~= 0) and not T(G.npcs.raid.on) and not excused(nil, "skip") and not self:inClassPlace(pos) then
      local key = add(clock.day, ph.id)
      if self.skipWarned ~= key or ((self.skipGrace or 0) ~= 0 and (G.time or nan) > (self.skipGrace or nan)) then
        local w = G.npcs:witnesses(pos.x, pos.y, pos.z, 22)
        if #w ~= 0 and self.skipWarned ~= key then
          self.skipWarned = key
          self.skipGrace = G.time + 40
          w[1]:say("คาบเรียนแล้ว ไป" .. self:classPlaceName(true) .. "ได้แล้วนะ")
        elseif #w ~= 0 then
          self.skipGrace = 0
          G.state.conduct = math.max(0, G.state.conduct - 2)
          w[1]:say("ยังไม่เข้าเรียนอีกหรือ ครูจดชื่อไว้แล้วนะ")
          G.hud:notify("ไม่เข้าเรียนคาบนี้ <span style=\"color:#ff8a8a\">−2 คะแนนความประพฤติ</span>", "bad", 3)
          self:checkPoints()
        end
      end
    end
    local lx, lz = G.world.spots.playerLine[1], G.world.spots.playerLine[2]
    if not clock.weekend and (min or nan) >= 480 and (min or nan) < 500 and self.lineChecked ~= clock.day and ((min or nan) >= 495 or hypot(pos.x - lx, pos.z - lz) <= 8) then
      self.lineChecked = clock.day
      if hypot(pos.x - lx, pos.z - lz) > 8 and not (G.missions and T(G.missions:excused("late"))) then
        G.state.conduct = math.max(0, G.state.conduct - 2)
        G.hud:notify("ไม่มาเข้าแถวเคารพธงชาติ −2 คะแนนความประพฤติ", "bad", 4)
      elseif hypot(pos.x - lx, pos.z - lz) <= 8 then
        G.state.conduct = math.min(100, G.state.conduct + 1)
        G.hud:notify("เข้าแถวตรงเวลา +1 คะแนนความประพฤติ", "money", 3)
      end
    end
  end
  Conduct.classPlaceName = function(self, short)
    if short == nil then
      short = false
    end
    local sr = G.clock:subjectRoom()
    if sr == "field" then
      return "สนามฟุตบอล (วิชาพละ)"
    end
    if sr == "recycle" then
      return "ธนาคารขยะ 3R"
    end
    local r = G.world.rooms:get(sr)
    return if not T(r) then "ห้องเรียน" else if short then R.replace(r.name, R.re("^ม\\.", ""), "ห้อง ม.") else S(r.name) .. " (" .. S(r.buildingName) .. " ชั้น " .. S(r.floor + 1) .. ")"
  end
  Conduct.inClassPlace = function(self, pos)
    local sr = G.clock:subjectRoom()
    if not T(sr) then
      return true
    end
    if sr == "field" then
      local s = G.world.spots
      return pointInPoly(nil, pos.x, pos.z, s.trackOuter)
    end
    if sr == "recycle" then
      return hypot(pos.x - G.world.spots.recycle[1], pos.z - G.world.spots.recycle[2]) < 10
    end
    local r = G.world.rooms:get(sr)
    return if T(r) then inRoom(nil, r, pos) else true
  end
  Conduct.arrester = function(self)
    local p = G.player
    return if (self.stars or nan) > 0 then R.find(G.npcs.pursuers, function(_, n) return n.canSee and n.state == "chase" and n.pos:distanceTo(p.pos) < 9 end) or nil else nil
  end
  Conduct.fine = function(self, caught)
    local st = G.state
    local day = G.clock.day
    if not st.fine or st.fine.day ~= day then
      st.fine = { day = day, n = 0 }
    end
    local _t6
    if caught then
      st.fine.n += 1
      local _t5 = st.fine.n
      _t6 = FINE * _t5
    else
      _t6 = FINE
    end
    local cost = _t6
    local paid = math.min(cost, math.max(0, st.money))
    st.money -= paid
    return (if paid < cost then if (paid and paid ~= 0) then "เสีย ฿" .. S(paid) .. " (มีแค่นี้)" else "ไม่มีเงินให้เสียสักบาท" else "เสีย ฿" .. S(cost)) .. (if caught and (st.fine.n or nan) > 1 then " · โดนจับครั้งที่ " .. S(st.fine.n) .. " ของวัน" else "")
  end
  Conduct.caught = function(self, by)
    if (self.busy or 0) ~= 0 or self.stars == 0 then
      return
    end
    self.busy = true
    local p = G.player
    p.control = false
    if T(p.vehicle) then
      G.vehicles:exit(p, true)
    end
    if T(p.seat) then
      p:stand()
    end
    p.model:set("fall", true)
    p.down = true
    G.state.stats.busted += 1
    local extra = 3 + self.stars * 2
    local lost = self:fine(true)
    G.state.conduct = math.max(0, G.state.conduct - extra)
    G.audio:fail()
    G.hud:banner("โดนจับ!", if T(by) and T(by.def.star) then S(by.name) .. "ส่งตัวให้ครูออยที่ห้องพักครู  −" .. S(extra) .. " คะแนน · " .. lost else S(if T(by) then by.name else "ครู") .. " พาไปพบครูออยที่ห้องพักครู  −" .. S(extra) .. " คะแนน · " .. lost, { fail = true, time = 3.2 })
    if G.missions then
      G.missions:fail("โดนจับได้")
    end
    W.setTimeout(nil, function(_) return G.hud:fade(true) end, 2200)
    W.setTimeout(nil, function(_)
      self.stars = 0
      self.unseen = 0
      self:forget()
      local r = G.world.rooms:get("staff4")
      local n = G.world.nav.nodes[ix(r.nodes.corr)]
      p:spawn(n.x, n.y, n.z, math.pi)
      p.health = 100
      p.stamina = 100
      G.clock:advance(40)
      local d0 = G.npcs:get("d0")
      if T(d0) then
        d0.state = "idle"
        d0.goalKey = ""
      end
      G.hud:fade(false)
      p.control = true
      self.busy = false
      G.hud:subtitle("ครูออย", "คราวหน้าอย่าทำอีกนะ! เขียนทัณฑ์บนไว้แล้ว ไปได้", 4)
      self:checkPoints()
    end, 3300)
  end
  Conduct.faint = function(self, why)
    if why == nil then
      why = ""
    end
    if G.online then
      G.online:die(why)
      return
    end
    if (self.busy or 0) ~= 0 then
      return
    end
    self.busy = true
    local p = G.player
    p.control = false
    if T(p.vehicle) then
      G.vehicles:exit(p, true)
    end
    if T(p.seat) then
      p:stand()
    end
    p.model:set("fall", true)
    p.down = true
    G.state.stats.fainted += 1
    G.audio:fail()
    G.hud:banner("หมดสติ!", (if T(why) then "สาเหตุ: " .. S(why) else "ตื่นมาอีกทีที่ห้องพยาบาล") .. " · " .. self:fine(false), { fail = true, time = 3.2 })
    if G.missions then
      G.missions:fail("หมดสติ")
    end
    W.setTimeout(nil, function(_) return G.hud:fade(true) end, 2000)
    W.setTimeout(nil, function(_)
      self.stars = 0
      self.unseen = 0
      self:forget()
      local r = G.world.rooms:get("nurse")
      p:spawn(r.center[1], r.center[2], r.center[3], 0)
      if T(r.seats[1]) then
        p:sitAt(r.seats[1])
      end
      p.health = 70
      p.stamina = 100
      G.clock:advance(60)
      G.hud:fade(false)
      p.control = true
      self.busy = false
      G.hud:subtitle("", "ฟื้นแล้ว... อยู่ในห้องพยาบาล ไม่มีใครอยู่เลย พักให้หายมึนก่อนค่อยลุก", 4.5)
    end, 3200)
  end
  R.getters(Conduct, { "wave", "points" })
  E.Conduct = Conduct
  inRoom = function(self, r, pos)
    local b = r.bounds
    if pos.y < b.y0 - 0.5 or pos.y > (b.y1 or nan) then
      return false
    end
    local dx = pos.x - b.x
    local dz = pos.z - b.z
    local c = math.cos(b.rot)
    local s = math.sin(b.rot)
    local lx = dx * c - dz * s
    local lz = dx * s + dz * c
    return math.abs(lx) <= b.hx + 0.3 and math.abs(lz) <= b.hz + 0.3
  end
  E.inRoom = inRoom
end
