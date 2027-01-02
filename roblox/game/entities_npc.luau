-- Made from the web game's src/entities/npc.js by roblox/tools/build.mjs. Change that file, not this one.
--!nocheck
--!nolint
return function(R, M, W)
local E = M["entities/npc"]
local len, ix, T, S, add, iter, nan = R.len, R.ix, R.T, R.S, R.add, R.iter, 0 / 0
local function round(x) return math.floor(x + 0.5) end
local function trunc(x) return x < 0 and math.ceil(x) or math.floor(x) end
local function hypot(a, b) return math.sqrt(a * a + b * b) end
local random = R.random
  local THREE = M["lib/three"]
  local G = M["core/game"].G
  local clamp = M["core/util"].clamp
  local damp = M["core/util"].damp
  local dampAngle = M["core/util"].dampAngle
  local rng = M["core/util"].rng
  local angleDiff = M["core/util"].angleDiff
  local lerp = M["core/util"].lerp
  local drawl = M["core/util"].drawl
  local lisp = M["core/util"].lisp
  local Humanoid = M["entities/humanoid"].Humanoid
  local dressed = M["entities/humanoid"].dressed
  local SKIN = M["entities/humanoid"].SKIN
  local WEAPONS = M["entities/arms"].WEAPONS
  local GUNS = M["entities/arms"].GUNS
  local isGun = M["entities/arms"].isGun
  local CAST = M["entities/cast"].CAST
  local ATHLETES = M["entities/cast"].ATHLETES
  local VENDORS = M["entities/cast"].VENDORS
  local ROAMERS = M["entities/cast"].ROAMERS
  local SELLERS = M["entities/cast"].SELLERS
  local FORCES = M["entities/cast"].FORCES
  local CLASSMATES = M["entities/cast"].CLASSMATES
  local VILLAGERS = M["entities/cast"].VILLAGERS
  local GATE = M["entities/cast"].GATE
  local fullName = M["entities/cast"].fullName
  local BUMPED = M["game/banter"].BUMPED
  local DEALS = M["game/banter"].DEALS
  local myClass = M["game/clock"].myClass
  local myLine = M["game/clock"].myLine
  local Skits = M["entities/skits"].Skits
  local Welders = M["entities/welders"].Welders
  local Firebugs = M["entities/firebugs"].Firebugs
  local Bully = M["entities/bully"].Bully
  local Raid = M["entities/raid"].Raid
  local Runner = M["entities/runner"].Runner
  local PassBy = M["entities/passby"].PassBy
  local EVADE, DODGED, BLOCKED, RAMMED, CLOSE, RALLY, PATROL_A, ROAM, PATROL_COURT, TRACK_ROUTE
  local LINES = R.ord({
    student = { "ไปไหนมาหู", "กินข้าวแล้วม้าย?", "วันนี้ร้อนจังหู", "แหลงไหรหู ไม่เข้าใจ", "ข้าวแกงป้าวันนี้หรอยจังหู", "ทำไหรอยู่นิ?", "พรือมั่งช่วงนี้?", "ยังไม่ได้ทำการบ้านเลยหู", "คาบหน้าสอบนะ อ่านหรือยัง?", "เย็นนี้ไปเตะบอลกันม้าย", "เย็นนี้ไปร้านป้าจิ๊บกัน", "ฝนตั้งเค้าแล้วหู", "ง่วงจังหู เมื่อคืนนอนดึก", "ครูฝ่ายปกครองอยู่ไหนหู?", "เสื้อเปียกเหงื่อหมดแล้ว", "แลนี่ ๆ คลิปนี้ตลกจัง", "ไม่หอนนิ ไม่เชื่อ", "พรุ่งนี้มีกิจกรรมที่อาคารอเนกประสงค์นะ", "ไปห้องสมุดกันม้าย แอร์ไม่มีแต่พัดลมเย็น", "อย่าลืมเอาขยะไปธนาคารขยะนะ", "หรอยจังหู ไก่ทอดป้า", "จะหลบบ้านแล้ว", "เด็กใหม่หรือ? ยินดีต้อนรับสู่ ม.ป. นะ", "อยู่ ม.{cls} ใช่ม้าย?", "สนามบอลใหม่สวยจังหู" },
    angry = { "โอ๊ย! ทำไหรหู้!", "ต่อยทำไมนิ!", "เดี๋ยวฟ้องครูเลย!", "อย่ามาเล่นแรงนิ!", "เจ็บนะหู!", "บ้าหรือไง!" },
    scared = { "ว้าย!", "ระวังหน่อยนิ!", "ขับรถพรือนิ!", "ช่วยด้วย!" },
    teacher = { "ไปเข้าห้องเรียนได้แล้วจ้ะ", "แต่งกายให้เรียบร้อยนะ", "อย่าวิ่งในอาคารนะ", "ตั้งใจเรียนนะลูก", "การบ้านส่งครบหรือยัง?", "อย่าลืมสวัสดีครูนะ" },
    lost = { "หายไปไหนแล้วเนี่ย", "วิ่งเร็วจริง ๆ เด็กคนนี้", "เมื่อกี้ยังเห็นอยู่เลย", "คราวหน้าเจอแน่!" },
    search = { "ช่วยกันหาหน่อยค่ะ!", "แยกกันหา!", "ทางนี้ไม่มี ไปดูอีกฝั่ง", "บอกครูทุกคนแล้ว อยู่แถวนี้แหละ", "เห็นวิ่งไปทางโน้น!" },
    chase = { "หยุดนะ! อย่าหนี!", "มานี่เดี๋ยวนี้!", "จะหนีไปไหน!", "ครูเห็นนะ!", "ปรี๊ดดด! หยุด!" },
    vendor = { "เอาไหรดีหู?", "วันนี้แกงไตปลาหรอยนะ", "ซื้อไปกินหน่อยลูก", "มาแล้วหู เลือกเลย" },
    guard = { "สวัสดีลูก มาแต่เช้าเลย", "ขับรถเข้าโรงเรียนช้า ๆ นะ", "ประตูปิดหกโมงเย็นนะ", "อย่าหนีเรียนนะ ลุงเห็นหมด" },
    staff = { "สวัสดีจ้ะ", "วันนี้ร้อนจังหู", "ช่วยกันรักษาความสะอาดนะ", "มีอะไรให้ช่วยม้าย?", "เดินดี ๆ นะหู" },
    staffHit = { "โอ๊ย! ทำอะไรของเธอ!", "หยุดเดี๋ยวนี้นะ!", "ไปห้องปกครองเดี๋ยวนี้เลย!", "ทำร้ายครูได้ยังไง!" },
    thanks = { "ขอบใจหู", "ขอบคุณนะ", "ใจดีจังหู" }
  }, "student|angry|scared|teacher|lost|search|chase|vendor|guard|staff|staffHit|thanks")
  E.LINES = LINES
  local REACT = { "chase", "lost", "search", "angry", "scared", "thanks", "staffHit" }
  local TEACHERS = R.sort(R.filter(CAST, function(_, o) return o.type == "teacher" end), function(_, a, b) return if (a.id or nan) < (b.id or nan) then -1 else 1 end)
  local STAFF = { "teacher", "discipline", "director", "office" }
  local PUPILS = { "student", "athlete", "barber", "roamer", "seller" }
  E.PUPILS = PUPILS
  local function gunOf(_, n) return if T(n.def.gun) then n.def.gun else if G.online and n.type == "police" and (G.conduct.wave or 0) ~= 0 then "police" else nil end
  E.gunOf = gunOf
  local function isStaff(_, n) return R.includes(STAFF, n.type) end
  E.isStaff = isStaff
  local function VITAL(_, type_, def)
    return R.includes(({ "vendor", "shopkeeper", "seller", "barber" }), type_) or not not T(def.sells) or not not T(def.grocer) or not not def.ferry or not not T(def.market) or R.includes(({ "t0", "t5", "t8", "boem", "guard", "dan", "eggoat", "it", "waen", "lung", "paa" }), def.id)
  end
  local function HUNTERS(_, n) return (R.includes(STAFF, n.type) or n.type == "guard") and n.type ~= "director" end
  local TRACKS = { { "math1", "physics" }, { "math2", "art" }, { "math3", "science" }, { "thai1", "thai2" }, { "social2", "thai3" }, { "eng4", "health" }, { "eng1", "lab" }, { "biolab", "eng2" }, { "eng3", "computer" }, { "dance", "music" }, { "home-ec", "career1" }, { "library", "career2" } }
  local LINE = R.map(R.filter(CAST, function(_, o)
    local _t4 = o.type == "discipline" or (o.type == "teacher" and not ((o.stay or 0) ~= 0))
    if not _t4 then
      local _t3 = not T(o.type)
      if _t3 then
        local _t1 = o.lunch or o.route
        local _t2 = if T(_t1) then _t1 else o.slides
        _t3 = if T(_t2) then _t2 else o.breaks
      end
      _t4 = _t3
    end
    return _t4
  end), function(_, o) return o.id end)
  local CLASSES = { "ม.1/1", "ม.1/2", "ม.2/1", "ม.2/2", "ม.3/1", "ม.3/2", "ม.4/1", "ม.4/2", "ม.5/1", "ม.5/2", "ม.6/1", "ม.6/2" }
  E.CLASSES = CLASSES
  local LIFE = 10
  local PLAYER_CLASS = 6
  E.PLAYER_CLASS = PLAYER_CLASS
  local BAND = { "kan", "kit", "gan", "bat", "mos", "alek" }
  local PLAYER_SEAT = 7
  E.PLAYER_SEAT = PLAYER_SEAT
  local tmp = THREE.Vector3.new()
  local function pickOne(_, a) return a[math.floor(random() * len(a)) + 1] end
  local function rest(self, mesh)
    local world = mesh.updateMatrixWorld
    local sk = mesh.skeleton
    local bones = sk.update
    local done = false
    mesh.userData.still = false
    mesh.updateMatrixWorld = function(self, force)
      if T(self.visible) and not ((self.userData.still or 0) ~= 0) then
        world(self, force)
        done = false
      end
    end
    sk.update = function(self)
      if not done then
        done = true
        bones(self)
      end
    end
  end
  local NPC = R.class("NPC")
  NPC.constructor = function(self, mgr, def, R_)
    self.mgr = mgr
    self.def = def
    self.id = def.id
    self.name = fullName(nil, def)
    self.nick = def.name
    self.type = def.type
    self.title = if T(def.title) then def.title else ""
    self.model = Humanoid.new(def.look, true)
    self.model.mesh.castShadow = false
    self.mesh = self.model.mesh
    self.mesh.visible = false
    self.lag = 0
    rest(nil, self.mesh)
    mgr.scene:add(self.mesh)
    self.pos = THREE.Vector3.new(0, -50, 0)
    self.heading = 0
    self.speed = 0
    self.walk = if T(def.walk) then def.walk else R_:range(1.2, 1.55)
    self.present = false
    self.goal = nil
    self.goalKey = ""
    self.path = nil
    self.pathI = 0
    self.seg = nil
    self.state = "idle"
    self.waitT = 0
    self.fallT = 0
    self.seat = nil
    self.pose = nil
    self.gestureT = R_:range(2, 8)
    self.r = R_
    self.shoved = 0
    self.pals = {}
    self.vital = VITAL(nil, self.type, def)
    self.hp = 100
    self.fightT = 0
    self.atkCd = 0
    self.after = nil
    self.lastSay = -99
    self.patrolI = 0
    self.life = if (def.life or 0) ~= 0 then def.life else LIFE
    self.hurtAt = -99
    self.out = false
  end
  NPC.get_spared = function(self) return not not self.def.holy or (self.vital and not not G.online and not self.quarry) end
  NPC.setPose = function(self, p)
    local m = self.model
    for _, k in { "sit", "eat", "play", "game", "cut", "phone", "cheer", "wave", "point", "crouch", "strum", "drum", "weld", "squat", "grind", "pour", "match" } do
      m:set(k, false)
    end
    if (p and p ~= "") then
      m:set(p, true)
    end
    if p == "weldlow" then
      m:set("squat", true)
    end
    if p == "eat" or p == "play" or p == "game" then
      m:set("sit", true)
    end
    self.pose = p
  end
  NPC.appear = function(self, x, y, z, h)
    if h == nil then
      h = self.heading
    end
    if T(self.wears) then
      self.mgr:dress(self)
    end
    self.present = true
    if G.physics then
      y = G.physics:groundAt(x, z, add(y, 0.6))
    end
    self.pos:set(x, y, z)
    self.heading = h
    self.mesh.visible = true
    self.mesh.userData.still = false
    self.fresh = true
  end
  NPC.hide = function(self)
    self.present = false
    self.mesh.visible = false
    self.model:setFar(true)
    self.model:slim()
    self:releaseSeat()
    self.path = nil
    self.state = "idle"
  end
  NPC.releaseSeat = function(self)
    if T(self.seat) and self.seat.taken == self then
      self.seat.taken = nil
    end
    self.seat = nil
  end
  NPC.say = function(self, text, dur)
    if dur == nil then
      dur = 3.2
    end
    if self.def.lisp then
      text = lisp(nil, text)
    end
    if (self.def.slow or 0) ~= 0 then
      text = drawl(nil, text)
      dur = math.max(dur, len(text) * 0.13 + 1.5)
    end
    self.speech = { text = text, t = dur, dur = dur }
    self.lastSay = G.time
  end
  NPC.shout = function(self)
    if T(self.def.star) and not self.def.boss then
      if G.time - (self.mgr.shoutT or -9) < 2.2 then
        return
      end
      self.mgr.shoutT = G.time
    end
    self:say(pickOne(nil, if T(self.def.star) then self.def.say else LINES.chase))
  end
  NPC.sayRandom = function(self, kind)
    if T(self.def.star) and kind ~= "thanks" then
      self:shout()
      return
    end
    local d = self.def
    local own = not R.includes(REACT, kind)
    local arr = if kind == "angry" and d.angry then d.angry else if d.coach and own and self.goalKey == "coach" then d.coach else if T(d.say) and own then d.say else LINES[kind]
    if T(arr) then
      self:say(R.replace(pickOne(nil, arr), "{cls}", myClass(nil)))
    end
  end
  local NPCs = R.class("NPCs")
  NPCs.constructor = function(self, scene)
    self.scene = scene
    self.list = {}
    self.byId = R.Map.new()
    self.queue = {}
    self.chatterT = 4
    self.decideT = 0
    self.pursuers = {}
    self.by = PassBy.new(self)
    self.runner = Runner.new(self)
    self.fistT = 0
    self.crowd = false
    self.R = rng(nil, 777)
  end
  NPCs.spawnAll = function(self)
    local R_ = self.R
    local world = G.world
    local lineEnd = R.map(CLASSES, function(_) return 0 end)
    local function rm(_, id) return world.rooms:get(id) end
    local canteen = rm(nil, "canteen")
    local nst = len(canteen.stalls)
    local eaters = 0
    R.forEach(CAST, function(_, o, i)
      local npc = self:add(R.merge({ type = "office", walk = 1.2 }, o), R_)
      npc.castK = i
      if o.type == "teacher" then
        npc.arrive = 370 + R_(nil) * 40
        npc.leave = 990 + R_(nil) * 60
        if o.coach then
          npc.leave = 1050
        end
      end
    end)
    for _, o in iter(ATHLETES) do
      self:add(o, R_)
    end
    for _, o in GATE do
      self:add(o, R_)
    end
    R.forEach(canteen.stalls, function(_, st, i) self:add(R.merge({ id = "v" .. S(i), type = "vendor", title = "ร้าน" .. S(st.name), stall = i }, VENDORS[ix(i)]), R_).stall = st end)
    local R2 = rng(nil, 4242)
    for _, o in R.join_(true, ROAMERS, true, SELLERS, true, FORCES) do
      self:add(o, R2)
    end
    local gangs = R.Map.new()
    R.forEach(CLASSMATES, function(_, o, i)
      local n = self:add(o, R2)
      local sit = not not T(o.at) and type(R.index(o.at, 0)) == "string"
      if T(o.gang) and not T(gangs:has(o.gang)) then
        gangs:set(o.gang, i)
      end
      local w = math.fmod(if T(o.gang) then gangs:get(o.gang) else i, 19) * 2
      n.seatIdx = o.k * 7 + o.cls * 3
      n.stays = not T(o.home)
      n.leave = if T(o.home) then 931 else 1002 + w
      n.arrive = if math.fmod(i, 12) == 5 and not T(o.gang) and not T(o.post) and not ((o.day or 0) ~= 0) and not T(o.sells) and not T(o.carry) and not T(o.route) and not T(o.trips) then 420 + w else 366 + w
      n.hang = if sit or not T(o.at) then { -33, -20 } else o.at
      n.hangA = i
      n.hangI = i
      local _t7
      if T(o.band) or (o.day or 0) ~= 0 then
        _t7 = 0
      else
        local _t5 = o.cls
        lineEnd[ix(_t5)] += 1
        local _t6 = lineEnd[ix(_t5)]
        _t7 = _t6
      end
      n.lineK = _t7
      if o.eats then
        n.lunchStay = true
        n.lunchSeat = if eaters < 4 then canteen.staffSeats + eaters else 7 + eaters * 5
        n.stallK = math.fmod(eaters, nst)
        local _t8 = eaters
        eaters = _t8 + 1
        n.stallI = math.floor(_t8 / nst)
      end
      if sit then
        n.table = { rm(nil, R.index(o.at, 0)), R.index(o.at, 1) }
      end
      if o.cls == PLAYER_CLASS then
        n.lounge = true
        n.ownSeat = self:seatIndexFor(rm(nil, "m41"), o.cls, o.k)
      end
    end)
    for _, o in VILLAGERS do
      self:add(o, R2)
    end
    local function of(_, n) return R.yes(n.def.squad and "squad", n.def.gang == "girls52" and "girls52", n.def.shooter and "shooters") end
    for _, n in iter(self.list) do
      local g = of(nil, n)
      n.pals = R.filter(self.list, function(_, q) return q ~= n and R.some(of(nil, q), function(_, k) return R.includes(g, k) end) end)
    end
    self.skits = Skits.new(self)
    self.skits:init()
    self.welders = Welders.new(self)
    self.welders:init()
    self.firebugs = Firebugs.new(self)
    self.firebugs:init()
    self.bully = Bully.new(self)
    self.bully:init()
    self.raid = Raid.new(self)
    self.raid:init()
    G.interact:provider(function(_, px, py, pz, fx, fz)
      local best = nil
      local bd = 2.2
      for _, n_ in iter(self.list) do
        if not n_.present or n_.state == "fall" or n_.state == "chase" then
          continue
        end
        local d = hypot(n_.pos.x - px, n_.pos.z - pz)
        if d < bd and math.abs(n_.pos.y - py) < 1.2 then
          bd = d
          best = n_
        end
      end
      if not T(best) then
        return nil
      end
      local n = best
      return { {
        x = n.pos.x,
        y = n.pos.y,
        z = n.pos.z,
        r = 2.2,
        label = S(if T(n.def.talkLabel) then n.def.talkLabel else "คุยกับ") .. " " .. S(n.name),
        priority = if n == self.follower then -3 else if T(n.questMark) then 2 else 0,
        run = function(_) return self:talkTo(n) end
      } }
    end)
    for _, n in iter(self.list) do
      if T(n.def.room) and n.def.seat ~= nil then
        local _t9 = G
        _t9 = _t9.world
        _t9 = _t9.rooms
        _t9 = _t9:get(n.def.room)
        if _t9 ~= nil then
          _t9 = _t9.seats
          _t9 = _t9[ix(n.def.seat)]
        end
        local s = _t9
        if T(s) then
          s.own = n
        end
      end
    end
    G:on("timeSkip", function(_) return self:placeAll() end)
    self:placeAll()
  end
  NPCs.wearOf = function(self, def)
    local c = G.clock
    return if T(def.wear) then def.wear else if c:get_dow() == 3 and ((def.cls or nan) < 6 or def.junior) then "scout" else if math.fmod(def.dressK + c.day, 2) ~= 0 then "pe" else "uniform"
  end
  NPCs.wearing = function(self, def, k)
    return R.merge(dressed(nil, def.look, k), if k == "scout" or k == "run" then {} else def.over, if T(def.holds) then R.nul({ arm = if k == "run" then nil else def.holds }, "arm") else def.holds)
  end
  NPCs.dress = function(self, n)
    local k = if (n.def.trains or 0) ~= 0 and n.goalKey == "laps" then "run" else self:wearOf(n.def)
    if k == n.wears then
      return
    end
    n.wears = k
    n.def.look = self:wearing(n.def, k)
    n.model:wear(n.def.look)
    if T(n.def.holds) then
      n.model.arm = n.def.look.arm
    end
  end
  NPCs.behind = function(self, n)
    local c = G.camera.matrixWorld.elements
    return (n.pos.x - c[13]) * c[9] + (n.pos.z - c[15]) * c[11] > 0.5
  end
  NPCs.add = function(self, def, R_)
    local wears = if def.dressK ~= nil then self:wearOf(def) else nil
    if (wears and wears ~= "") then
      def = R.merge(def)
      def.look = self:wearing(def, wears)
    end
    local n = NPC.new(self, def, R_)
    n.wears = wears
    R.dyn(self.list, "push", n)
    self.byId:set(def.id, n)
    return n
  end
  NPCs.get = function(self, id) return self.byId:get(id) end
  NPCs.seatIndexFor = function(self, room, ci, k)
    local n = len(room.seats)
    local order = {}
    do
      for i = 0, n - 1 do
        table.insert(order, (math.fmod(i * 7 + ci * 3, n)))
      end
    end
    return R.filter(order, function(_, i) return i ~= PLAYER_SEAT end)[ix(k)]
  end
  NPCs.keptSeat = function(self, r, period)
    local _t11
    if T(period) and r.id ~= "m41" and self:lessons(period).cls:get(myLine(nil)) == r.id then
      local _t10 = r.kept
      if not _t10 then
        _t10 = R.pop(R.filter(r.seats, function(_, q) return not T(q.own) end)) or nil
        r.kept = _t10
      end
      _t11 = _t10
    else
      _t11 = nil
    end
    return _t11
  end
  NPCs.playerSeat = function(self) return G.world.rooms:get("m41").seats[PLAYER_SEAT + 1] end
  NPCs.lessons = function(self, period)
    local clock = G.clock
    local day = clock.day
    local first = not not (G.missions and G.missions.active and G.missions.active.def.id == "first_day")
    local my = myClass(nil)
    local me = myLine(nil)
    local key = S(day) .. ":" .. S(period) .. S(first) .. S(my)
    if self._lk == key then
      return self._lessons
    end
    local L = { teacher = R.Map.new(), cls = R.Map.new() }
    local dow = clock:get_dow()
    local function room(_, rid) return G.world.rooms:get(rid) end
    local set = { { PLAYER_CLASS, if first then "m41" else clock:subjectRoom(period, "4/1"), if first then "โฮมรูม" else clock:subject(period, "4/1") } }
    if my ~= "4/1" then
      table.insert(set, { me, clock:subjectRoom(period), (clock:subject(period)) })
    end
    for _, q in set do
      local _t13 = q
      local _t12 = q[2]
      table.insert(_t13, if T(_t12) then self:teacherOf(q[2], q[3]) else _t12)
    end
    local health = R.some(set, function(_, q) return q[2] == "health" end)
    local function theirs(_, ci) return R.some(set, function(_, q) return q[1] == ci end) end
    local odd = math.fmod(period + dow, 2)
    local block = bit32.arshift(period - 1, 1)
    local draw = math.fmod(day * 7 + period * 3, 5)
    local visit = if health then nil else if draw == 0 then "health" else if draw == 1 then "social1" else if draw == 2 then "boxing" else nil
    local function roomAt(_, ci)
      local rid = TRACKS[math.fmod(ci * 5 + block * 7 + dow * 3, 12) + 1][(if (odd and odd ~= 0) then 0 else 1) + 1]
      if rid == "health" and (visit == "social1" or health or (visit ~= "health" and math.fmod(period, 4) < 2)) then
        return "social1"
      end
      return if rid == "career1" and visit == "boxing" then "boxing" else rid
    end
    local pe = self:peClass(period)
    local taken = R.Set.new(R.flatMap(set, function(_, _p14)
      local rid = _p14[2]
      local who = _p14[4]
      return R.join_(false, rid, true, if T(who) then who.def.teach else {})
    end))
    for _, _t15 in set do
      local ci = _t15[1]
      local rid = _t15[2]
      local who = _t15[4]
      if T(rid) then
        L.cls:set(ci, rid)
        if T(who) then
          L.teacher:set(who.id, rid)
        end
      end
    end
    do
      for ci = 0, 11 do
        if theirs(nil, ci) or not T(self:learns(ci)) or T(self:off(ci, period)) then
          continue
        end
        local rid = if ci == pe then "field" else roomAt(nil, ci)
        if rid ~= "field" and T(taken:has(rid)) then
          rid = roomAt(nil, PLAYER_CLASS)
          if set[2] and (T(taken:has(rid)) or R.includes(R.arr(R.values(L.cls), true), rid)) then
            local used = R.arr(R.values(L.cls), true)
            local _t16 = R.find(R.join_(false, roomAt(nil, me), true, R.flat(TRACKS)), function(_, q)
              return not T(taken:has(q)) and not R.includes(used, q) and not R.some(({ 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11 }), function(_, c) return (c or nan) > ci and not theirs(nil, c) and roomAt(nil, c) == q end)
            end)
            rid = if T(_t16) then _t16 else rid
          end
        end
        if rid ~= "field" and not T(room(nil, rid)) then
          continue
        end
        L.cls:set(ci, rid)
        local t = R.find(self.list, function(_, n) return n.def.teach and R.includes(n.def.teach, rid) end)
        if T(t) and not T(L.teacher:has(t.id)) and (not t.def.rare or rid == visit) then
          L.teacher:set(t.id, rid)
        end
      end
    end
    self._lk = key
    self._lessons = L
    return L
  end
  NPCs.teacherOf = function(self, rid, subj)
    local _t17 = R.find(self.list, function(_, n)
      return n.def.subj and R.includes(n.def.subj, subj) and (rid == "m41" or not n.def.teach or not (len(n.def.teach) ~= 0) or R.includes(n.def.teach, rid) or not T(G.world.rooms:get(rid)))
    end)
    local _t18 = if T(_t17) then _t17 else R.find(self.list, function(_, n) return n.def.teach and R.includes(n.def.teach, rid) end)
    return if T(_t18) then _t18 else nil
  end
  NPCs.subjectTeacher = function(self, subj)
    local _t19 = R.find(self.list, function(_, n) return n.def.subj and R.includes(n.def.subj, subj) end)
    return if T(_t19) then _t19 else nil
  end
  NPCs.stayOut = function(self, n, period)
    return if n.def.idles then math.fmod(period + G.clock.day, 2) == 0 else if n.def.often then self:off(n.def.cls, period) else (n.lounge or n.def.cls == myLine(nil)) and not T(self:lessons(period).cls:has(n.def.cls))
  end
  NPCs.off = function(self, ci, period)
    return if ci == myLine(nil) then G.clock:free(period) else math.fmod(period + G.clock.day, 2) == 0 and R.some(self.list, function(_, n) return n.def.often and n.def.cls == ci end)
  end
  NPCs.learns = function(self, ci)
    local _t20 = self._learns
    if not _t20 then
      _t20 = R.map(CLASSES, function(_, _, c)
        return c == PLAYER_CLASS or R.some(self.list, function(_, n) return n.type == "student" and n.def.cls == c and not R.some(({ "day", "post", "route", "carry" }), function(_, k) return R.index(n.def, k) end) end)
      end)
      self._learns = _t20
    end
    return _t20[ci + 1]
  end
  NPCs.peClass = function(self, period)
    local clock = G.clock
    if clock:subjectRoom(period, "4/1") == "field" then
      return PLAYER_CLASS
    end
    if clock:subjectRoom(period) == "field" then
      return myLine(nil)
    end
    local c = math.fmod(period * 5 + clock:get_dow() * 3, 12)
    while c == PLAYER_CLASS or c == myLine(nil) or not T(self:learns(c)) or T(self:off(c, period)) do
      c = math.fmod(c + 1, 12)
    end
    return c
  end
  NPCs.decide = function(self, n)
    local spot, t
    local clock = G.clock
    local min = clock.minute
    local ph = clock:phase()
    local id = ph.id
    local world = G.world
    local sp = world.spots
    local weekend = clock.weekend
    local function room(_, rid) return world.rooms:get(rid) end
    local function seatGoal(_, r, idx, pose)
      if pose == nil then
        pose = "sit"
      end
      if not T(r) or not (len(r.seats) ~= 0) then
        return nil
      end
      local f = if T(r.first) then r.first else 0
      local len_ = len(r.seats) - f
      local s = r.seats[f + math.fmod(math.fmod(idx, len_) + len_, len_) + 1]
      local kept = t == "student" and self:keptSeat(r, ph.period)
      if (T(s.taken) and s.taken ~= n) or (T(s.own) and s.own ~= n) or s == kept then
        local mine = R.indexOf(r.seats, n.seat)
        local _t22
        if (mine or nan) >= (f or nan) then
          _t22 = n.seat
        else
          local _t21 = R.find(r.seats, function(_, q, i) return (i or nan) >= (f or nan) and not T(q.taken) and not T(q.own) and q ~= kept end)
          _t22 = if T(_t21) then _t21 else nil
        end
        s = _t22
      end
      if not T(s) then
        local at = self:standAt(r, n)
        return R.nul({ key = "in:" .. S(r.id), type = "spot", x = at[1], y = r.center[2], z = at[2], h = at[3], node = r.nodes.center, pose = nil }, "pose")
      end
      return { key = "seat:" .. S(r.id) .. ":" .. S(R.indexOf(r.seats, s)), type = "seat", seat = s, node = if s.node ~= nil then s.node else r.nodes.center, pose = pose }
    end
    local function deskGoal(_, rid, pose)
      if pose == nil then
        pose = "play"
      end
      return { key = "seat:" .. S(rid) .. ":desk", type = "seat", seat = room(nil, rid).desk, node = room(nil, rid).nodes.center, pose = pose }
    end
    local function place(_)
      if n.def.desk then
        return deskGoal(nil, n.def.room, "sit")
      end
      local r = room(nil, n.def.room)
      local s = r.seats[ix(n.def.seat)]
      return { key = "seat:" .. S(r.id) .. ":" .. S(n.def.seat), type = "seat", seat = s, node = r.nodes.center, pose = "sit" }
    end
    local function teaching(_)
      local rid = self:lessons(ph.period).teacher:get(n.id)
      local r = if T(rid) then room(nil, rid) else rid
      if not T(rid) then
        return nil
      end
      if rid == "field" then
        return spot(nil, "pe", sp.fieldCenter[1], 0.05, sp.fieldCenter[3], 0)
      end
      if rid == "recycle" then
        return spot(nil, "recycle", sp.recycle[1] + 2, 0, sp.recycle[2] - 3, math.pi)
      end
      if n.def.plays or (n.def.stay or 0) ~= 0 then
        return deskGoal(nil, rid, if n.def.plays then "play" else "sit")
      end
      local q = r.teacher
      local node = r.nodes.center
      return R.merge(if T(q) then spot(nil, "teach:" .. S(rid), q.x, q.y, q.z, q.h) else spot(nil, "teach:" .. S(rid), r.center[1], r.center[2], r.center[3], 0), R.nul({ node = node }, "node"))
    end
    spot = function(_, key, x, y, z, h, pose)
      if pose == nil then
        pose = nil
      end
      return { key = key, type = "spot", x = x, y = y, z = z, h = h, pose = pose }
    end
    local lineZ = -25.6 + R.indexOf(LINE, n.id) * 1.25
    local function hideGoal(_, key, node) return { key = "hide:" .. S(key), type = "hide", node = node } end
    t = n.type
    if (ph.period or 0) ~= 0 and n.def.teach and not weekend then
      local g = teaching(nil)
      if g then
        return g
      end
    end
    if t == "student" then
      if T(n.def.carry) and not T(n.def.route) and T(self.skits.up) then
        return self.skits:goal(n)
      end
      if not clock.always and (weekend or (min or nan) < (n.arrive or nan) or (min or nan) >= (n.leave or nan) or id == "night" or id == "dawn" or id == "late" or id == "evening") then
        return hideGoal(nil, if T(n.leaveNode) then n.leaveNode else "roadW", if T(n.leaveNode) then n.leaveNode else "roadW")
      end
      local ci = n.def.cls
      if n.def.day == "petanque" then
        return { key = "petanque", type = "wander", area = "petanque" }
      end
      local day = not T(self.raid:off(n))
      if day and T(n.def.sells) then
        local q = room(nil, n.def.day).stand
        return R.merge(spot(nil, "stay:" .. S(n.def.day), q.x, q.y, q.z, q.h), R.nul({ node = q.node }, "node"))
      end
      if day and n.def.pals then
        return { key = "stay:" .. S(n.def.day), type = "seat", seat = room(nil, n.def.day).pals[ix(n.def.place)], node = room(nil, n.def.day).nodes.center, pose = n.def.pose }
      end
      if day and (n.def.day or 0) ~= 0 then
        return R.merge(seatGoal(nil, room(nil, n.def.day), n.def.place, n.def.pose), { key = "stay:" .. S(n.def.day) })
      end
      if G.vehicles and T(G.vehicles:isOut(n.id)) then
        return { key = "drive", type = "hide", node = "houses" }
      end
      if T(n.def.post) and not T(self.bully:off(n)) then
        return spot(nil, "stay:post", R.index(n.def.post, 0), G.terrain:h(R.index(n.def.post, 0), R.index(n.def.post, 1)), R.index(n.def.post, 1), R.index(n.def.post, 2), if T(n.def.pose) then n.def.pose else nil)
      end
      if T(n.def.carry) then
        return self.skits:goal(n)
      end
      if T(n.def.route) then
        return { key = "patrol", type = "patrol", route = n.def.route }
      end
      if T(n.def.band) and (id == "assembly" or id == "after") then
        return self:bandSpot(n, id == "after")
      end
      if id == "after" and T(n.def.fan) then
        return seatGoal(nil, room(nil, "music"), n.def.fan)
      end
      if id == "morning" then
        return self:hangGoal(n)
      end
      if id == "assembly" then
        local row = world.lineup[ix(ci)].row
        local p = R.index(row, math.min(len(row) - 1, n.lineK))
        return spot(nil, "line", p[1], 0.03, p[2], -math.pi / 2)
      end
      if (ph.period or 0) ~= 0 then
        if T(self:stayOut(n, ph.period)) then
          return self:hangGoal(n)
        end
        local rid = self:lessons(ph.period).cls:get(ci)
        local r = room(nil, rid)
        if rid == "recycle" then
          return spot(nil, "recycle", sp.recycle[1] + math.cos(n.hangA) * 2.4, 0, sp.recycle[2] - 0.6 + math.sin(n.hangA) * 1.2, 0, "crouch")
        end
        return if T(r) then seatGoal(nil, r, if rid == "m41" then n.ownSeat else n.seatIdx) else self:peGoal(n, ph.period)
      end
      if id == "break" then
        return self:hangGoal(n)
      end
      if id == "lunch" then
        local c = room(nil, "canteen")
        if not n.lunchStay then
          return self:hangGoal(n, true)
        end
        if n.def.often and (min or nan) >= 736 then
          return self:hangGoal(n)
        end
        if (min or nan) < 716 + math.fmod(n.def.k, 5) * 2 and (n.stallI or nan) < 10 then
          local st = c.stalls[ix(n.stallK)]
          local side = (math.fmod(n.stallI, 5) - 2) * 0.7
          local back = math.floor(n.stallI / 5) * 0.75
          local s = math.sin(st.h)
          local q = math.cos(st.h)
          return spot(nil, "stall", st.front[1] + s * back + q * side, st.front[2], st.front[3] + q * back - s * side, st.h + math.pi)
        end
        return seatGoal(nil, c, n.lunchSeat, "eat")
      end
      if id == "after" then
        if (n.def.trains or 0) ~= 0 then
          return self:laps(n, n.def.trains)
        end
        if n.stays then
          return if n.def.kicks then self:footballGoal(n) else self:hangGoal(n)
        end
        return if clock.always then self:hangGoal(n) else hideGoal(nil, "home", if T(n.leaveNode) then n.leaveNode else "roadW")
      end
      return self:hangGoal(n)
    end
    if t == "athlete" then
      if if n.id == "eggoat" then (min or nan) < 330 or (min or nan) >= 1200 else (min or nan) < 400 or (min or nan) > 1090 then
        return hideGoal(nil, "home", "roadW")
      end
      if n.def.jog ~= nil then
        return self:laps(n, n.def.jog)
      end
      local x, z = n.def.post[1], n.def.post[2]
      return spot(nil, "warmup", x, G.terrain:h(x, z), z, n.def.face or math.atan2(22.6 - x, 42.7 - z))
    end
    if t == "teacher" then
      if weekend or (min or nan) < (n.arrive or nan) or ((min or nan) >= (n.leave or nan) and not clock.always) or (not R.includes(({ "morning", "assembly", "break", "lunch", "after" }), id) and not ((ph.period or 0) ~= 0)) then
        return hideGoal(nil, "home", "houses")
      end
      local hi = R.findIndex(TEACHERS, function(_, x) return x.id == n.id end)
      if (n.def.stay or 0) ~= 0 then
        return place(nil)
      end
      if n.def.coach and id == "after" then
        return { key = "coach", type = "wander", area = "petanque" }
      end
      if id == "assembly" then
        return spot(nil, "line", -24, 0.03, lineZ, math.pi / 2)
      end
      if n.id == "t5" then
        return { key = "chair", type = "seat", seat = sp.coachSeat, node = world.nav:nearest(sp.coachSeat.x, sp.coachSeat.y, sp.coachSeat.z, 2.5), pose = "sit" }
      end
      if n.def.feeds and not ((ph.period or 0) ~= 0) then
        local d = sp.dogs
        return spot(nil, "feed", d.x, d.y, d.z, 0, "crouch")
      end
      if id == "lunch" then
        return seatGoal(nil, room(nil, "canteen"), math.fmod(200 + hi * 4, room(nil, "canteen").staffSeats), "eat")
      end
      if n.def.plays then
        return deskGoal(nil, n.def.room)
      end
      return place(nil)
    end
    if t == "discipline" then
      if weekend or (min or nan) < 380 or (min or nan) > 1000 then
        return hideGoal(nil, "home", "houses")
      end
      if id == "assembly" then
        return spot(nil, "line", -24, 0.03, lineZ, math.pi / 2)
      end
      if (ph.period or 0) ~= 0 and math.fmod(bit32.arshift(ph.period + clock:get_dow(), 1), 2) ~= 0 then
        return place(nil)
      end
      return { key = "patrol", type = "patrol", route = if n.id == "d0" then PATROL_A else self:patrolB() }
    end
    if t == "director" then
      if weekend or (min or nan) < 420 or (min or nan) > 1000 then
        return hideGoal(nil, "home", "houses")
      end
      if id == "assembly" then
        return spot(nil, "flag", sp.flagpole[1] + 3.2, 0.9, sp.flagpole[3], math.pi / 2)
      end
      return seatGoal(nil, room(nil, "director"), 0)
    end
    if t == "office" then
      if weekend or (min or nan) < 385 or (min or nan) > 1000 then
        return hideGoal(nil, "home", "houses")
      end
      if id == "assembly" and R.includes(LINE, n.id) then
        return spot(nil, "line", -24, 0.03, lineZ, math.pi / 2)
      end
      if id == "lunch" and n.def.lunch then
        return seatGoal(nil, room(nil, "canteen"), math.fmod(220 + n.castK * 3, room(nil, "canteen").staffSeats), "eat")
      end
      if n.def.slides then
        return { key = "slide", type = "slide" }
      end
      if n.def.breaks and not ((ph.period or 0) ~= 0) then
        return { key = "wander", type = "wander", area = "plaza" }
      end
      if T(n.def.route) and not (T(n.def.room) and (ph.period or 0) ~= 0 and math.fmod(ph.period + clock:get_dow(), 2) == 0) then
        return { key = "patrol", type = "patrol", route = PATROL_COURT }
      end
      return place(nil)
    end
    if t == "driver" then
      if G.vehicles and T(G.vehicles:get_nakobAway()) then
        return { key = "drive", type = "hide", node = "houses" }
      end
      if weekend or (min or nan) < 380 or (min or nan) > 1080 then
        return hideGoal(nil, "home", "houses")
      end
      local x, z, h = n.def.post[1], n.def.post[2], n.def.post[3]
      return spot(nil, "post", x, G.terrain:h(x, z), z, h)
    end
    if t == "barber" then
      if (min or nan) < 420 or (min or nan) > 1080 then
        return hideGoal(nil, "home", "roadE")
      end
      local r = room(nil, "barber")
      local b = sp.barber.golf
      local s = r.seats[ix(n.def.seat)]
      if T(r.seats[1].taken) then
        return spot(nil, "barber:cut", b[1], b[2], b[3], b[4], "cut")
      end
      return { key = "barber", type = "seat", seat = s, node = s.node, pose = n.def.pose }
    end
    if t == "guard" then
      if (min or nan) > 400 and (min or nan) < 1080 then
        return spot(nil, "gate", 69.5, 0, 63.5, math.pi)
      end
      return seatGoal(nil, room(nil, "deputy"), 1)
    end
    if t == "warden" then
      if (min or nan) < 330 or (min or nan) > 1260 then
        return hideGoal(nil, "home", "watE")
      end
      local x, z, h = sp.wat.post[1], sp.wat.post[2], sp.wat.post[3]
      return spot(nil, "watgate", x, G.terrain:h(x, z), z, h)
    end
    if t == "janitor" then
      if weekend or (min or nan) < 380 or (min or nan) > 1020 then
        return hideGoal(nil, "home", "houses")
      end
      if n.id == "janitor2" and (((min or nan) >= 604 and (min or nan) < 626) or ((min or nan) >= 936 and (min or nan) < 966)) then
        return spot(nil, "dump", R.index(sp.dump.at, 0), G.terrain:h(R.unpack(sp.dump.at)), R.index(sp.dump.at, 1), sp.dump.h)
      end
      return { key = "wander", type = "wander", area = "plaza" }
    end
    if t == "vendor" then
      if weekend or (min or nan) < 390 or (min or nan) > 870 then
        return hideGoal(nil, "home", "roadE")
      end
      local st = n.stall
      return spot(nil, "stall", st.vendor[1], st.vendor[2], st.vendor[3], st.h, nil)
    end
    if t == "shopkeeper" then
      local rs = sp.roadShop
      if (min or nan) < 360 or (min or nan) > 1230 then
        return hideGoal(nil, "home", "roadshopIn")
      end
      return spot(nil, "shop", R.index(rs.keeper, 0), R.index(rs.keeper, 1), R.index(rs.keeper, 2), rs.h + math.pi)
    end
    if n.def.ferry then
      local s = if T(G.farm) then G.farm.stop else sp.stops[1]
      local q = s.stand
      return spot(nil, "stay:" .. S(s.id), q[1], q[2], q[3], q[4])
    end
    if T(n.def.market) then
      local q = if T(sp.market) then R.index(sp.market, n.def.market) else sp.market
      if not (q and q ~= "") then
        return hideGoal(nil, "home", "roadW")
      end
      return spot(nil, "stay:market", R.index(q, 0), R.index(q, 1), R.index(q, 2), R.index(q, 3))
    end
    if n.def.holy then
      return R.nul({ key = "monk", type = "seat", seat = G.world.spots.monk, node = nil }, "node")
    end
    if n.def.spell then
      return spot(nil, "stay:post", R.index(n.def.post, 0), G.terrain:h(R.index(n.def.post, 0), R.index(n.def.post, 1)), R.index(n.def.post, 1), R.index(n.def.post, 2))
    end
    if T(n.def.grocer) then
      local s = sp.grocery
      if (min or nan) < 350 or (min or nan) > 1250 then
        return hideGoal(nil, "home", "groIn")
      end
      return if n.def.grocer == "chair" then { key = "grocer", type = "seat", seat = s.chair, node = s.chair.node } else spot(nil, "shop", R.index(s.keeper, 0), R.index(s.keeper, 1), R.index(s.keeper, 2), 0)
    end
    if T(n.def.star) then
      return hideGoal(nil, "gone", "roadE")
    end
    if n.def.guru then
      return if (min or nan) < 360 or (min or nan) > 1140 then hideGoal(nil, "home", n.def.from) else spot(nil, "stay:post", R.index(n.def.post, 0), G.terrain:h(R.index(n.def.post, 0), R.index(n.def.post, 1)), R.index(n.def.post, 1), R.index(n.def.post, 2))
    end
    if t == "roamer" then
      if weekend or (min or nan) < 380 or (min or nan) > 1015 then
        return hideGoal(nil, "home", "roadW")
      end
      return { key = "roam", type = "patrol", route = if T(n.def.route) then n.def.route else ROAM[ix(n.def.loop)] }
    end
    if t == "seller" then
      if (min or nan) < 360 or (min or nan) > 1110 then
        return hideGoal(nil, "home", "roadW")
      end
      local q = room(nil, "career1").sellers[ix(n.def.stand)]
      return R.merge(spot(nil, "sell", q.x, q.y, q.z, q.h), R.nul({ node = room(nil, "career1").nodes.center }, "node"))
    end
    if T(n.def.rides) then
      local v = n.def.rides
      return if n.present and not T(v.driver) and not v.ai and n.pos:distanceTo(v.pos) < 45 then { key = "bike", type = "bike" } else hideGoal(nil, "home", "roadE")
    end
    if t == "villager" then
      if (min or nan) < 360 or (min or nan) > 1200 then
        return hideGoal(nil, "home", "roadW")
      end
      if n.def.drives and G.vehicles and T(G.vehicles:isOut(n.id)) then
        return { key = "drive", type = "hide", node = "vroad7" }
      end
      if T(n.def.post) then
        return spot(nil, "stay:post", R.index(n.def.post, 0), G.terrain:h(R.index(n.def.post, 0), R.index(n.def.post, 1)), R.index(n.def.post, 1), R.index(n.def.post, 2))
      end
      return { key = "road", type = "patrol", route = n.def.route }
    end
    return nil
  end
  NPCs.patrolB = function(self)
    if not self._patrolB then
      local nav = G.world.nav
      local ids = R.map(R.filter(nav.nodes, function(_, nd) return nd.tag == "corr" and math.abs(nd.x + 4) < 40 and math.abs(nd.z - 24) < 14 end), function(_, nd) return nd.id end)
      local pick = {}
      do
        -- step 5
        for i = 0, len(ids) - 1, 5 do
          table.insert(pick, ids[i + 1])
        end
      end
      self._patrolB = if #pick ~= 0 then pick else PATROL_A
    end
    return self._patrolB
  end
  NPCs.bandSpot = function(self, n, practice)
    local i = R.indexOf(BAND, n.id)
    if not practice then
      return { key = "band", type = "spot", x = -17 + i * 1.7, y = 0.03, z = 1.7, h = -math.pi / 2, pose = n.def.band }
    end
    local r = G.world.rooms:get("music")
    local h = r.desk.h - math.pi
    local _t23 = ({ { -0.25, -0.2 }, { -1.6, 0 }, { -2.95, -0.1 }, { 1.1, -1.05 }, { 2.95, -0.25 }, { -4.1, -0.5 } })[i + 1]
    local a, b = _t23[1], _t23[2]
    return {
      key = "practice",
      type = "spot",
      x = r.center[1] + a * math.cos(h) + b * math.sin(h),
      y = r.center[2],
      z = r.center[3] - a * math.sin(h) + b * math.cos(h),
      h = r.desk.h,
      node = r.nodes.center,
      pose = n.def.band
    }
  end
  NPCs.bandPlays = function(self, dt)
    local far = 40
    local on = {}
    for _, id in BAND do
      local n = self:get(id)
      if not T(n) or not n.present or n.state ~= "idle" or n.pose ~= n.def.band then
        continue
      end
      on[ix(n.def.look.gear)] = true
      far = math.min(far, n.pos:distanceTo(G.player.pos))
    end
    if far >= 40 or (G.missions and G.missions.active and G.clock:phase().id == "assembly") then
      return
    end
    self.beatT = (if (self.beatT or 0) ~= 0 then self.beatT else 0) - (dt or nan)
    if (self.beatT or nan) > 0 then
      return
    end
    self.beatT = math.max(0.05, self.beatT + 0.3)
    local _t24 = math.fmod((if (self.beatK or 0) ~= 0 then self.beatK else 0) + 1, 32)
    self.beatK = _t24
    local k = _t24
    local v = math.pow(1 - far / 40, 2)
    local A = G.audio
    if on.guitar and (({ 1, 0, 1, 1, 0, 1, 1, 0 })[math.fmod(k, 8) + 1] or 0) ~= 0 then
      R.forEach(({ { 220, 262, 330 }, { 175, 220, 262 }, { 196, 262, 330 }, { 196, 247, 294 } })[bit32.arshift(k, 3) + 1], function(_, f, i) return A:tone(f, 0.42, { vol = 0.075 * v, type = "triangle", delay = i * 0.014 }) end)
    end
    if on.bass and (({ 1, 0, 0, 1, 0, 0, 1, 1 })[math.fmod(k, 8) + 1] or 0) ~= 0 then
      A:tone(({ 110, 87.3, 130.8, 98 })[bit32.arshift(k, 3) + 1] * (if math.fmod(k, 8) == 7 then 1.5 else 1), 0.3, { vol = 0.2 * v, type = "triangle" })
    end
    if on.electric then
      local f = ({ { 0, 0, 659, 0, 523, 587, 0, 440 }, { 0, 0, 523, 0, 440, 523, 0, 349 }, { 0, 0, 659, 0, 784, 659, 0, 523 }, { 587, 0, 494, 0, 440, 0, 392, 0 } })[bit32.arshift(k, 3) + 1][math.fmod(k, 8) + 1]
      if (f and f ~= 0) then
        A:tone(f, 0.3, { vol = 0.035 * v, type = "sawtooth" })
      end
    end
    if on.trumpet then
      local f = ({ { 440, 0, 523, 659, 0, 659, 587, 523 }, { 523, 0, 440, 349, 0, 440, 523, 0 }, { 659, 0, 784, 0, 659, 523, 392, 0 }, { 587, 587, 0, 494, 587, 0, 784, 0 } })[bit32.arshift(k, 3) + 1][math.fmod(k, 8) + 1]
      if (f and f ~= 0) then
        for _, _t25 in { { 1, 0.05 }, { 2, 0.022 }, { 3, 0.012 } } do
          local m, q = _t25[1], _t25[2]
          A:tone((f or nan) * m, 0.26, { vol = q * v, type = "sawtooth" })
        end
      end
    end
    if (on.drum or 0) ~= 0 then
      if math.fmod(k, 4) == 0 then
        A:tone(92, 0.14, { vol = 0.24 * v, slide = -38 })
      end
      if math.fmod(k, 4) == 2 or k == 31 then
        A:noise(0.11, { vol = 0.17 * v, freq = 1900, q = 0.5 })
      end
      if math.fmod(k, 2) ~= 0 then
        A:noise(0.035, { vol = 0.05 * v, freq = 6500, q = 1.2 })
      end
    end
  end
  NPCs.boomPlays = function(self, dt)
    local n = self:get("khaitit")
    local far = 55
    if not T(n) or not n.present or (n.out or 0) ~= 0 or n.state == "fall" then
      return
    end
    local d = n.pos:distanceTo(G.player.pos)
    if (d or nan) >= far or G.clock:phase().id == "assembly" then
      return
    end
    self.boomT = (if (self.boomT or 0) ~= 0 then self.boomT else 0) - (dt or nan)
    if (self.boomT or nan) > 0 then
      return
    end
    self.boomT = math.max(0.05, self.boomT + 0.155)
    local _t26 = math.fmod((if (self.boomK or 0) ~= 0 then self.boomK else 0) + 1, 64)
    self.boomK = _t26
    local k = _t26
    local v = math.pow(1 - d / far, 2)
    local A = G.audio
    local s = math.fmod(k, 16)
    local bar = bit32.arshift(k, 4)
    local root = ({ 110, 87.3, 98, 82.4 })[bar + 1]
    if math.fmod(s, 4) == 0 then
      A:tone(66, 0.13, { vol = 0.34 * v, slide = -26 })
    end
    if s == 4 or s == 12 then
      A:noise(0.09, { vol = 0.22 * v, freq = 1700, q = 0.5 })
    end
    if math.fmod(s, 2) ~= 0 then
      A:noise(0.028, { vol = 0.075 * v, freq = 7200, q = 1.3 })
    end
    if R.includes(({ 0, 3, 6, 8, 11, 14 }), s) then
      A:tone(root, 0.14, { vol = 0.24 * v, type = "sawtooth" })
    end
    if R.includes(({ 0, 3, 6, 10, 12 }), s) then
      A:tone((root or nan) * ({ 4, 5, 6, 5, 4.5 })[R.indexOf(({ 0, 3, 6, 10, 12 }), s) + 1] * (if bar == 3 and s > 6 then 1.2 else 1), 0.16, { vol = 0.085 * v, type = "square" })
    end
  end
  NPCs.standAt = function(self, r, n)
    if not r.stands then
      local b = r.bounds
      local c = math.cos(b.rot)
      local s = math.sin(b.rot)
      local function at(_, u, v) return b.x + u * c + v * s, b.z - u * s + v * c end
      local y = r.center[2]
      local out = {}
      do
        -- step 0.85
        for v = -b.hz + 0.8, b.hz - 0.7, 0.85 do
          do
            -- step 0.85
            for u = -b.hx + 0.8, b.hx - 0.7, 0.85 do
              local x, z = at(nil, u, v)
              local t = r.teacher
              if not ((G.physics:free(x, y + 0.35, z, 0.3, 1.3) or 0) ~= 0) or math.abs(G.physics:groundAt(x, z, y + 0.6) - y) > 0.15 or R.some(r.seats, function(_, q) return hypot(q.x - x, q.z - z) < 0.62 end) or (T(t) and hypot(t.x - x, t.z - z) < 1.1) then
                continue
              end
              table.insert(out, { x, z, if T(t) then math.atan2(t.x - x, t.z - z) else math.atan2(r.center[1] - x, r.center[3] - z) })
            end
          end
        end
      end
      local from = if T(r.teacher) then { r.teacher.x, r.teacher.z } else { r.center[1], r.center[3] }
      r.stands = if #out ~= 0 then R.sort(out, function(_, p, q) return hypot(q[1] - from[1], q[2] - from[2]) - hypot(p[1] - from[1], p[2] - from[2]) end) else { { r.center[1], r.center[3], n.heading } }
    end
    return r.stands[math.fmod(if (n.def.k or 0) ~= 0 then n.def.k else 0, len(r.stands)) + 1]
  end
  NPCs.laps = function(self, n, from)
    local _t28 = n.laps
    if not _t28 then
      local _t27 = R.dyn(TRACK_ROUTE, "map", function(_, _, i) return TRACK_ROUTE[math.fmod(i + (from or nan), 12) + 1] end)
      n.laps = _t27
      _t28 = _t27
    end
    return { key = "laps", type = "patrol", route = _t28, run = true }
  end
  NPCs.hangGoal = function(self, n, lunch)
    if lunch == nil then
      lunch = false
    end
    if n.def.cheers and not ((G.clock:phase().period or 0) ~= 0) and not (lunch and (G.clock.minute or nan) < 735) then
      local x_, z_, h = n.def.cheers.at[1], n.def.cheers.at[2], n.def.cheers.at[3]
      return R.nul({ key = "cheers", type = "spot", x = x_, y = G.terrain:h(x_, z_), z = z_, h = h, pose = nil }, "pose")
    end
    if n.def.stroll then
      return { key = "stroll", type = "patrol", route = n.def.stroll }
    end
    if n.def.dogs then
      local d = G.world.spots.dogs
      return { key = "dogs", type = "spot", x = R.index(n.hang, 0), y = d.y, z = R.index(n.hang, 1), h = math.atan2(d.x - R.index(n.hang, 0), d.z - R.index(n.hang, 1)), pose = "crouch" }
    end
    if n.table then
      local r_, i_ = n.table[1], n.table[2]
      local q = r_.seats[ix(i_)]
      if not T(q.taken) or q.taken == n then
        return {
          key = "table" .. S(r_.id) .. S(i_),
          type = "seat",
          seat = q,
          node = if q.node ~= nil then q.node else r_.nodes.center,
          pose = if lunch and (T(n.def.at) or n.lounge) then "eat" else if n.lounge and math.fmod(n.def.k, 4) == 1 then "game" else "sit"
        }
      end
    end
    local cx, cz = n.hang[1], n.hang[2]
    local i = n.hangI
    local ring = 1
    while (i or nan) >= ring * 6 do
      i -= ring * 6
      ring += 1
    end
    local a = add(cx, i / (ring * 6) * math.pi * 2)
    local r = 0.25 + ring * 0.85
    local x = add(cx, math.cos(a) * r)
    local z = add(cz, math.sin(a) * r)
    local pose = if math.fmod(n.def.k, 4) == 0 then "phone" else nil
    return { key = "hang" .. S(cx) .. "," .. S(cz), type = "spot", x = x, y = 0.03, z = z, h = math.atan2(cx - x, cz - z), pose = pose }
  end
  NPCs.peGoal = function(self, n, period)
    local fc = G.world.spots.fieldCenter
    if math.fmod(n.def.k, 2) == 0 then
      return { key = "jog", type = "patrol", route = TRACK_ROUTE, run = true }
    end
    local a = n.def.k / 6 * math.pi * 2
    local far = 6 + math.floor(n.def.k / 6) * 1.4
    local x = fc[1] + math.cos(a) * far
    local z = fc[3] + math.sin(a) * far
    return R.nul({ key = "pe", type = "spot", x = x, y = 0.05, z = z, h = math.atan2(fc[1] - x, fc[3] - z), pose = nil }, "pose")
  end
  NPCs.footballGoal = function(self, n)
    local fc = G.world.spots.fieldCenter
    return { key = "football", type = "wander", area = "field", center = fc, run = true }
  end
  NPCs.assign = function(self, n, goal)
    n.goal = goal
    n.goalKey = if T(goal) then goal.key else ""
    if not T(goal) then
      return
    end
    if goal.type == "bike" then
      n.state = "toBike"
      n.path = nil
      n.backT = 0
      n.segFrom = nil
      return
    end
    n:releaseSeat()
    if R.includes(({ "sit", "eat", "play", "game", "cut" }), n.pose) then
      n:setPose(nil)
    end
    n.patrolI = 0
    if goal.type == "carry" then
      R.dyn(self.skits, "join", n)
      return
    end
    if not n.present then
      if goal.type == "hide" then
        return
      end
      local ways = { "roadW", "roadMW", "roadE", "gateOut" }
      local startName = if T(n.def.from) then n.def.from else if T(n.def.gang) then ways[math.fmod(R.reduce(R.arr(n.def.gang, true), function(_, q, c) return q + R.charCodeAt(c, 0) end, 0), 4) + 1] else if n.type == "student" then self.R:pick(ways) else if R.includes(STAFF, n.type) or n.type == "driver" then self.R:pick({ "houses", "deputyYard" }) else "roadE"
      local sid = G.world.nav:id(startName)
      local s = G.world.nav.nodes[ix(sid)]
      n.leaveNode = if n.type == "student" then startName else nil
      n:appear(s.x + self.R:range(-1, 1), s.y, s.z + self.R:range(-1, 1))
      self:requestPath(n, sid)
      return
    end
    self:requestPath(n)
  end
  NPCs.requestPath = function(self, n, fromNode)
    if fromNode == nil then
      fromNode = nil
    end
    n.state = "wait"
    n.path = nil
    if not R.includes(self.queue, n) then
      R.dyn(self.queue, "push", n)
    end
    n.fromNode = fromNode
  end
  NPCs.hurry = function(self, n, player)
    if (n.runT or nan) > (G.time or nan) then
      return 2.5
    end
    if not T(n.goal) or (n.goal.type ~= "seat" and n.goal.type ~= "spot") or not G.clock:inClass() then
      return 1
    end
    local dx = n.pos.x - player.pos.x
    local dz = n.pos.z - player.pos.z
    local d = hypot(dx, dz)
    local a = if player.mode == "fp" or player.mode == "tp" then player.yaw else 0
    if G.online and T(G.online.folk:near(n.pos, 50)) then
      return 1.45
    end
    return if d > 55 or (d > 12 and dx * math.sin(a) + dz * math.cos(a) < 0) then 3 else 1.45
  end
  NPCs.goalTarget = function(self, n)
    local g = n.goal
    local nav = G.world.nav
    if not T(g) then
      return nil
    end
    if g.type == "seat" then
      return { node = g.node, x = g.seat.x, y = g.seat.y, z = g.seat.z }
    end
    if g.type == "spot" then
      g.y = G.physics:footing(g.x, g.y, g.z)
      if g.node == nil then
        g.node = nav:nearest(g.x, g.y, g.z, 1.6)
      end
      return { node = g.node, x = g.x, y = g.y, z = g.z }
    end
    if g.type == "slide" then
      local s = G.world.spots.slide.top
      return { node = nav:nearest(s[1], s[2], s[3], 2.5), x = s[1], y = s[2], z = s[3] }
    end
    if g.type == "hide" then
      local id = if type(g.node) == "number" then g.node else nav:id(g.node)
      local nd = nav.nodes[ix(id)]
      if not nd then
        self:missingNode(g.node, n)
        return nil
      end
      return { node = id, x = nd.x, y = nd.y, z = nd.z }
    end
    if g.type == "patrol" then
      local route = g.route
      local name = R.index(route, math.fmod(if (n.patrolI or 0) ~= 0 then n.patrolI else 0, len(route)))
      local id = if type(name) == "number" then name else nav:id(name)
      local nd = nav.nodes[ix(id)]
      if not nd then
        self:missingNode(name, n)
        return nil
      end
      return { node = id, x = nd.x, y = nd.y, z = nd.z }
    end
    if g.type == "wander" then
      local x
      local z
      local y = 0
      if g.area == "petanque" then
        local all = G.world.spots.petanque.courts
        local busy = if n.def.bowls then R.map(R.filter(self.list, function(_, o) return o ~= n and o.def.bowls and o.present end), function(_, o) return o.court end) else {}
        local _t29 = self.R:pick(R.filter(all, function(_, c) return not R.includes(busy, c) end))
        n.court = _t29
        local q = _t29
        local a = if n.def.bowls then 0 else self.R:pick({ -1.15, 1.15 })
        local b = if n.def.bowls then 0 else -0.5
        x = q.x + math.cos(q.h) * (a or nan) + math.sin(q.h) * b
        z = q.z - math.sin(q.h) * (a or nan) + math.cos(q.h) * b
        g.face = q.h - math.sign(a) * 0.35
      elseif g.area == "field" then
        local c = g.center
        x = c[1] + self.R:range(-22, 22)
        z = c[3] + self.R:range(-10, 10)
        y = 0.05
      else
        x = self.R:range(-28, 40)
        z = self.R:range(-30, 4)
        y = 0.03
      end
      y = G.physics:footing(x, y, z)
      return { node = nav:nearest(x, y, z, 1.6), x = x, y = y, z = z }
    end
    return nil
  end
  NPCs.missingNode = function(self, name, n)
    self._missing = if T(self._missing) then self._missing else R.Set.new()
    if not T(self._missing:has(name)) then
      self._missing:add(name)
      W.console:warn("nav node missing:", name, "for", n.id)
    end
  end
  NPCs.nodeAt = function(self, n)
    local nav = G.world.nav
    local i = nav:nearest(n.pos.x, n.pos.y, n.pos.z, 1.2)
    return if (i or nan) >= 0 then i else nav:nearest(n.pos.x, n.pos.y, n.pos.z, 1.8)
  end
  NPCs.computePath = function(self, n)
    local nav = G.world.nav
    local tgt = self:goalTarget(n)
    n.target = tgt
    if not tgt then
      n.state = "idle"
      return
    end
    local from = if n.fromNode ~= nil then n.fromNode else self:nodeAt(n)
    n.fromNode = nil
    local p = nav:path(from, tgt.node)
    if not p then
      p = {}
    end
    n.path = p
    n.pathI = 0
    n.state = "walk"
    n.segFrom = n.pos:clone()
  end
  NPCs.placeAll = function(self)
    self:unfollow()
    if T(G.bout) then
      G.bout:cancel()
    end
    self.skits:reset()
    self.bully:reset()
    self.raid:reset()
    for _, n in iter(self.list) do
      n:releaseSeat()
    end
    for _, n in iter(self.list) do
      if n.ghost then
        continue
      end
      if (n.out or 0) ~= 0 then
        if n.outDay == G.clock.day then
          n:hide()
          continue
        end
        self:revive(n)
      end
      n.model:set("fall", false)
      self.skits:untrip(n)
      local g = self:decide(n)
      n.goal = g
      n.goalKey = if g then g.key else ""
      n:releaseSeat()
      n:setPose(nil)
      n.state = "idle"
      n.path = nil
      n.fallT = 0
      if not g or g.type == "hide" then
        n:hide()
        continue
      end
      if g.type == "carry" then
        R.dyn(self.skits, "join", n)
        continue
      end
      local t = self:goalTarget(n)
      if not t then
        n:hide()
        continue
      end
      n:appear(t.x, t.y, t.z)
      self:arrive(n)
      if g.type == "wander" or g.type == "patrol" then
        n.waitT = self.R:range(0, 6)
      end
    end
  end
  NPCs.goNow = function(self, n)
    n:releaseSeat()
    n:setPose(nil)
    n.path = nil
    n.goal = self:decide(n)
    n.goalKey = n.goal.key
    self:goalTarget(n)
    self:arrive(n)
    if n.goal.h ~= nil then
      n.heading = n.goal.h
    end
  end
  NPCs.arrive = function(self, n)
    local g = n.goal
    n.path = nil
    n.state = "idle"
    if not T(g) then
      return
    end
    if g.type == "hide" then
      n:hide()
      return
    end
    if g.type == "slide" then
      n.state = "slide"
      n.slideT = 0
      n.slidK = 0
      return
    end
    if g.type == "seat" then
      local s = g.seat
      if T(s.taken) and s.taken ~= n then
        n.state = "idle"
        n.heading = s.h
        return
      end
      s.taken = n
      n.seat = s
      n.pos:set(s.x, s.y, s.z)
      n.heading = s.h
      n.targetHeading = nil
      local ahead = G.physics:groundAt(s.x + math.sin(s.h) * 0.5, s.z + math.cos(s.h) * 0.5, s.y + 1.05) - s.y
      n.model:sitAt(if ahead > 0.55 then ahead else 0)
      n:setPose(if T(g.pose) then g.pose else "sit")
      n.state = "sit"
      return
    end
    if g.type == "spot" then
      n.pos:set(g.x, g.y, g.z)
      n.targetHeading = g.h or nil
      n:setPose(if T(g.pose) then g.pose else nil)
      return
    end
    if g.type == "patrol" and T(n.def.trips) and R.index(g.route, math.fmod(n.patrolI, len(g.route))) == S(n.def.trips) .. "A" then
      self.skits:trip(n)
      return
    end
    if g.type == "patrol" then
      n.patrolI += 1
      n.waitT = if T(g.run) or n.def.nonstop then 0 else self.R:range(1, 5)
      n.state = "pause"
      return
    end
    if g.type == "wander" then
      n.waitT = if T(g.run) then self.R:range(0.5, 3) else if g.face ~= nil then self.R:range(8, 22) else self.R:range(3, 10)
      n.state = "pause"
      return
    end
  end
  NPCs.settle = function(self, n, y, dt)
    local x = n.pos.x
    local z = n.pos.z
    local t = G.terrain:h(x, z)
    local g = G.physics:groundAt(x, z, math.max(y, t) + 0.45, 0.05)
    if y - t > 2.2 and y - g > 0.8 then
      g = y
    end
    n.pos.y = if math.abs(n.pos.y - g) > 1.2 then g else clamp(nil, damp(nil, n.pos.y, g, 16, dt), g - 0.1, add(g, 0.25))
    n.gx = x
    n.gz = z
  end
  NPCs.stepToward = function(self, n, tx, ty, tz, speed, dt)
    local dx = tx - n.pos.x
    local dz = tz - n.pos.z
    local d = hypot(dx, dz)
    if d < 0.001 then
      return 0
    end
    local st = math.min(d, R.num(speed) * R.num(dt))
    n.pos.x += dx / d * st
    n.pos.z += dz / d * st
    n.heading = dampAngle(nil, n.heading, math.atan2(dx, dz), 10, dt)
    local sf = n.segFrom
    if T(sf) then
      local _t30 = hypot(tx - sf.x, tz - sf.z)
      local total = if (_t30 or 0) ~= 0 then _t30 else 1
      local left = hypot(tx - n.pos.x, tz - n.pos.z)
      ty = lerp(nil, ty, sf.y, clamp(nil, left / total, 0, 1))
    end
    self:settle(n, ty, dt)
    return d - st
  end
  NPCs.update = function(self, dt)
    local player = G.player
    local clock = G.clock
    local folk = if G.online then G.online.folk else nil
    if T(folk) then
      folk:check(dt)
    end
    self.decideT -= dt
    if (self.decideT or nan) <= 0 then
      self.decideT = 0.5
      for _, n in iter(self.list) do
        if n.ghost then
          if not ((n.out or 0) ~= 0) then
            n.goal = self:decide(n)
            n.goalKey = if T(n.goal) then n.goal.key else ""
          end
          continue
        end
        if (n.out or 0) ~= 0 then
          if n.outDay == clock.day then
            continue
          end
          self:revive(n)
        end
        if n.state == "chase" or n.state == "fall" or n.state == "brawl" or n.state == "flee" or n.state == "toBike" or n.state == "rope" or n.state == "carry" or n.state == "drain" or n.scripted then
          continue
        end
        if n.state == "slide" and n.slidK ~= 0 then
          continue
        end
        local g = self:decide(n)
        local key = if g then g.key else ""
        if key ~= n.goalKey then
          local away = n.present and n.pos:distanceTo(player.pos) > 140 and not (T(folk) and T(folk:near(n.pos, 140)))
          if g and g.type ~= "hide" and away then
            n.goal = g
            n.goalKey = key
            n:releaseSeat()
            local t = self:goalTarget(n)
            if t then
              n:setPose(nil)
              n.targetHeading = nil
              n.pos:set(t.x, t.y, t.z)
              self:arrive(n)
              continue
            end
          end
          if g and g.type == "hide" and away then
            n.goal = g
            n.goalKey = key
            n:hide()
            continue
          end
          self:assign(n, g)
        end
      end
    end
    self:bandPlays(dt)
    self:boomPlays(dt)
    self.skits:update(dt)
    self.welders:update(dt)
    self.firebugs:update(dt)
    self.bully:update(dt)
    self.raid:update(dt)
    local budget = 5
    while true do
      local _t32 = budget
      budget = _t32 - 1
      if not (_t32 > 0 and len(self.queue) ~= 0) then break end
      local n = R.shift(self.queue)
      if n.state == "wait" then
        self:computePath(n)
      end
    end
    self:updatePursuit(dt)
    self:updatePack(dt)
    self.by:frame()
    local cam = G.camera.position
    self.makeT = (if (self.makeT or 0) ~= 0 then self.makeT else 0) - (dt or nan)
    self.tick = (if (self.tick or 0) ~= 0 then self.tick else 0) + 1
    local nth = 0
    local _t35 = G.see.near
    if _t35 == nil then
      local _t34
      if T(G.plain) then
        _t34 = 0
      else
        local _t33 = ({ low = 7, medium = 11 })[ix(G.quality)]
        _t34 = if T(_t33) then _t33 else 15
      end
      _t35 = _t34
    end
    local near = _t35
    for _, n in iter(self.list) do
      if not n.present then
        continue
      end
      if T(n.speech) then
        n.speech.t -= dt
        if (n.speech.t or nan) <= 0 then
          n.speech = nil
        end
      end
      if (n.slip or 0) ~= 0 then
        local q = n.slip
        local k = math.min(dt, q.t)
        n.pos.x += q.x * k
        n.pos.z += q.z * k
        G.physics:resolveCircle(n.pos, 0.28, n.pos.y + 0.45, n.pos.y + 1.7)
        local _t36 = q.t - dt
        q.t = _t36
        if _t36 <= 0 then
          n.slip = nil
        end
      end
      local speed = 0
      if n.ghost then
        speed = folk:step(n, dt)
      elseif n.state == "fall" then
        n.fallT -= dt
        n.pos.x += n.knockV.x * (dt or nan)
        n.pos.z += n.knockV.z * (dt or nan)
        if n.fly ~= nil then
          n.fly -= 15 * (dt or nan)
          n.pos.y += n.fly * (dt or nan)
          n.heading += n.spin * (dt or nan)
          local g = G.physics:groundAt(n.pos.x, n.pos.z, n.pos.y + 0.5)
          if (n.fly or nan) < 0 and n.pos.y <= (g or nan) then
            n.pos.y = g
            n.knockV:multiplyScalar(0.65)
            n.spin *= 0.3
            if n.pos:distanceTo(player.pos) < 30 then
              G.audio:thud(n.pos)
            end
            n.fly = if (n.fly or nan) < -3 then -n.fly * 0.28 else nil
          end
        else
          n.knockV:multiplyScalar(math.max(0, 1 - (dt or nan) * 4))
        end
        G.physics:resolveCircle(n.pos, 0.28, n.pos.y + 0.45, n.pos.y + 1.7)
        if (n.out or 0) ~= 0 then
          n.outT += dt
          if (n.outT or nan) > 60 or ((n.outT or nan) > 20 and n.pos:distanceTo(player.pos) > 25) then
            n:hide()
            continue
          end
        elseif (n.fallT or nan) <= 0 and n.fly == nil then
          n.model:set("fall", false)
          n.state = "idle"
          n.goalKey = ""
          if T(n.def.up) then
            n.model.blend.fall = 0
            n.model.hitT = if (n.def.stagger or 0) ~= 0 then n.def.stagger else 0.3
          end
          if T(n.after) and not n.scripted then
            self:square(n, n.after)
          end
          if n.wrath then
            self:getEven(n)
          end
          n.after = nil
        end
      elseif n.state == "slide" then
        speed = if n.heed and n.slidK ~= 1 and n.slidK ~= 2 then 0 else self:slideStep(n, dt)
      elseif n.state == "brawl" or n.state == "flee" then
        speed = self:fightStep(n, dt)
      elseif n.state == "chase" then
        speed = self:chaseStep(n, dt)
      elseif n.state == "follow" then
        speed = self:followStep(n, dt)
      elseif n.state == "rope" then
        speed = G.force:ropeStep(n, dt)
      elseif n.state == "box" then
        speed = G.bout:step(n, dt)
      elseif n.state == "toBike" then
        speed = G.vehicles:toBike(n, dt)
        if not n.present then
          continue
        end
      elseif n.state == "errand" then
        speed = (n.errand or G.delivery):step(n, dt)
        if not n.present then
          continue
        end
      elseif n.state == "carry" then
        speed = self.skits:trail(n, dt)
      elseif n.state == "drain" then
        speed = self.skits:tripStep(n, dt)
      elseif n.state == "walk" and n.path and (n.heed or T(self.skits:listening(n))) then
      elseif n.state == "walk" and n.path then
        local run = if T(n.goal) then n.goal.run else n.goal
        local sp = if T(run) then if (n.goal.sp or 0) ~= 0 then n.goal.sp else 3.2 else n.walk * self:hurry(n, player)
        local tx
        local ty
        local tz
        local nav = G.world.nav
        if (n.pathI or nan) < len(n.path) then
          local nd = nav.nodes[ix(n.path[ix(n.pathI)])]
          tx = nd.x
          ty = nd.y
          tz = nd.z
        else
          tx = n.target.x
          ty = n.target.y
          tz = n.target.z
        end
        if T(run) and (n.goal.lane or 0) ~= 0 then
          local _t37 = G.world.spots:trackOut(tx, tz)
          local ox, oz = _t37[1], _t37[2]
          tx += ox * n.goal.lane
          tz += oz * n.goal.lane
        end
        local _t39
        if T(n.aim) and n.aim.x == tx and n.aim.z == tz then
          _t39 = n.aim
        else
          local _t38 = { x = tx, y = ty, z = tz }
          n.aim = _t38
          _t39 = _t38
        end
        local at = _t39
        n.standing = false
        local left = self.by:walk(n, at, sp, dt)
        speed = if n.standing then 0 else sp
        if (left or nan) < 0.25 then
          n.segFrom = n.pos:clone()
          if (n.pathI or nan) < len(n.path) then
            n.pathI += 1
          else
            local x = n.pos.x
            local z = n.pos.z
            self:arrive(n)
            if T(n.shut) and n.state == "idle" and n.present then
              n.aside = { x = n.pos.x, y = n.pos.y, z = n.pos.z, key = n.goalKey }
              n.pos.x = x
              n.pos.z = z
            end
            if (T(run) or (n.def.nonstop and n.state == "pause")) and n.goal.type == "patrol" then
              self:computePath(n)
              n.pathI = 1
            end
          end
        end
      elseif n.state == "pause" then
        if not n.heed then
          n.waitT -= dt
        end
        if T(n.goal) and n.goal.face ~= nil then
          n.heading = dampAngle(nil, n.heading, n.goal.face, 4, dt)
        end
        if (n.waitT or nan) <= 0 then
          self:requestPath(n)
        end
      elseif n.state == "idle" and T(n.aside) and not n.scripted and not ((n.talkT or nan) > 0) and not n.heed then
        n.standing = false
        speed = self.by:back(n, dt)
      elseif n.state == "idle" or n.state == "sit" then
        if n.type == "guard" and T(n.goal) and n.goal.key == "gate" and not n.scripted then
          local cyc = math.fmod(G.time + 7, 26)
          n.targetHeading = if cyc < 13 then math.pi + math.sin(G.time * 0.6) * 0.7 else math.sin(G.time * 0.5) * 0.8
          n.lookingRoad = cyc >= 13
        end
        if n.targetHeading ~= nil then
          n.heading = dampAngle(nil, n.heading, n.targetHeading, if n.type == "guard" then 1.6 else 4, dt)
        end
        n.gestureT -= dt
        if (n.gestureT or nan) <= 0 and n.state == "idle" and not T(n.pose) then
          n.gestureT = self.R:range(4, 12)
          local gst = self.R:pick({ "wave", "point", false, false })
          if gst then
            n.model:set(gst, true)
            W.setTimeout(nil, function(_) return n.model:set(gst, false) end, 1200)
          end
        end
      end
      n.goes = speed
      if (n.talkT or nan) > 0 then
        n.talkT -= dt
        n.heading = dampAngle(nil, n.heading, math.atan2(player.pos.x - n.pos.x, player.pos.z - n.pos.z), 6, dt)
      end
      if T(n.def.carry) and T(self.skits:holds(n)) then
        self.skits:hold(n, dt)
      end
      if n.leap and G.time - n.leap.at > 0.05 then
        self.runner:land(n)
      end
      if not n.ghost then
        R.dyn(self.by, "push", n, dt)
      end
      if not n.ghost and not n.leap and n.state ~= "sit" and n.state ~= "walk" and n.state ~= "rope" and n.state ~= "drain" and not (n.state == "fall" and n.fly ~= nil) and (math.abs(n.pos.x - (n.gx or 1000000000)) > 0.005 or math.abs(n.pos.z - n.gz) > 0.005) then
        self:settle(n, n.pos.y, dt)
      end
      local d2 = (n.pos.x - cam.x) ^ 2 + (n.pos.z - cam.z) ^ 2
      local see = G.see
      local vis = d2 < see.far * see.far
      local _t40 = d2 > see.step * see.step and n.mesh.visible
      local _t42 = if T(_t40) then not n.fresh else _t40
      if T(_t42) then
        local _t41 = self.tick
        nth += 1
        _t42 = math.fmod(_t41 + nth, see.one) > 0
      end
      local off = _t42
      if not vis and T(n.mesh.visible) then
        n.model:setFar(true)
        n.model:slim()
      end
      n.mesh.visible = vis
      n.mesh.userData.still = off
      if vis then
        if n.model:setFar(d2 > (if (n.model.lod or 0) ~= 0 then near else add(near, 2)) ^ 2, (self.makeT or nan) <= 0) then
          self.makeT = 0.08
        end
        if d2 > 3600 then
          n.model:slim()
        end
        n.model.lookUp = damp(nil, if (n.model.lookUp or 0) ~= 0 then n.model.lookUp else 0, if (n.talkT or nan) > 0 or n.state == "brawl" then 1 else 0, 6, dt)
        if n.def.nervous then
          self.skits:nervous(n, dt)
        end
        if n.def.moonwalk and T(G.activities) and G.activities.odd then
          local _t43 = G.activities.odd:dance(n, dt)
          speed = if (_t43 or 0) ~= 0 then _t43 else speed
        end
        if (n.def.trains or 0) ~= 0 and (n.goalKey == "laps") ~= (n.wears == "run") and (d2 > 900 or self:behind(n)) then
          self:dress(n)
        end
        if d2 < see.limbs * see.limbs or math.abs(n.model.target.sit - n.model.blend.sit) > 0.05 then
          n.lag += dt
          if not T(off) then
            n.model:update(n.lag, speed)
            n.lag = 0
            n.fresh = false
          end
        else
          n.fresh = false
        end
        n.mesh.position:copy(n.pos)
        n.mesh.rotation.y = n.heading
        if n.def.slides then
          local lean = 0
          if n.state == "slide" and (n.slidK == 1 or n.slidK == 2) then
            local bx = n.pos.x - math.sin(n.heading)
            local bz = n.pos.z - math.cos(n.heading)
            lean = clamp(nil, math.atan(G.physics:groundAt(bx, bz, n.pos.y + 1.6) - n.pos.y), 0, 0.9) * n.model.blend.fall
          end
          n.lean = damp(nil, if (n.lean or 0) ~= 0 then n.lean else 0, lean, 12, dt)
          n.mesh.rotation.order = "YXZ"
          n.mesh.rotation.x = n.lean
        end
        n.mesh.castShadow = d2 < 35 * 35 and G.quality ~= "low"
      end
    end
    self.loudT = (if T(self.loudT) then self.loudT else 0) - (dt or nan)
    if (self.loudT or nan) <= 0 then
      self.loudT = self.R:range(9, 16)
      local n = R.find(self.list, function(_, q)
        local _t44 = if T(q.def.loud) then q.present else q.def.loud
        local _t45 = if T(_t44) then q.state == "sit" or q.state == "idle" else _t44
        local _t46 = if T(_t45) then not q.heed else _t45
        return if T(_t46) then q.pos:distanceTo(player.pos) < 28 else _t46
      end)
      if T(n) then
        n:sayRandom("student")
      end
    end
    local _t47 = (if self.dealT ~= nil then self.dealT else 4) - (dt or nan)
    self.dealT = _t47
    if _t47 <= 0 then
      local a = self:get("spy")
      local b = self:get("namo")
      local function here(_, n)
        return (if T(n) then n.present else n) and not n.heed and R.includes(({ "sit", "idle" }), n.state) and R.re("backwc", ""):test(n.goalKey) and n.pos:distanceTo(player.pos) < 14
      end
      self.dealT = self.R:range(14, 24)
      if T(self.deal) then
        local line = self.deal
        self.deal = nil
        if here(nil, b) then
          b:say(line, 2.6)
        end
      elseif here(nil, a) and here(nil, b) then
        local _t48 = pickOne(nil, DEALS)
        local ask, reply = _t48[1], _t48[2]
        a:say(ask, 2.4)
        self.deal = reply
        self.dealT = 2.5
      end
    end
    self.chatterT -= dt
    if (self.chatterT or nan) <= 0 then
      self.chatterT = self.R:range(5, 11)
      local near_ = R.filter(self.list, function(_, n) return n.present and n.state ~= "chase" and n.state ~= "fall" and n.pos:distanceTo(player.pos) < 14 and G.time - n.lastSay > 15 end)
      if #near_ ~= 0 then
        local n = self.R:pick(near_)
        n:sayRandom(if n.type == "student" then "student" else if n.type == "vendor" or n.type == "shopkeeper" then "vendor" else if n.type == "guard" or n.type == "warden" then "guard" else if n.type == "teacher" then "teacher" else "student")
      end
    end
  end
  NPCs.updatePursuit = function(self, dt)
    local stars = if (G.conduct or 0) ~= 0 then G.conduct.stars else 0
    local wave = if (G.conduct or 0) ~= 0 then G.conduct.wave else 0
    local p = G.player
    local pp = p.pos
    local at = if T(p.vehicle) then p.vehicle.pos else pp
    local want = {}
    local function up(_, id)
      local n = self.byId:get(id)
      return if T(n) then not ((n.out or 0) ~= 0) else n
    end
    local folk = if G.online then G.online.folk else nil
    if (wave and wave ~= 0) then
      for _, n in iter(self.list) do
        if (n.def.star == wave or (wave == 6 and (n.def.star == 5 or n.type == "police"))) and not ((n.out or 0) ~= 0) and not (T(folk) and not folk:fair(n)) then
          R.dyn(want, "push", n.id)
        end
      end
    elseif stars == 3 then
      local _t50 = want
      local _t49 = R.find(({ "d1", "thong", "t5", "guard", "t1", "t8" }), up)
      R.dyn(_t50, "push", if T(_t49) then _t49 else "d0", "thong", "d0", "guard", "t5")
      local size = 5
      local on = R.filter(R.arr(R.Set.new(want), true), up)
      local function can(_, n) return n.present and not ((n.out or 0) ~= 0) and not n.scripted and not R.includes(on, n.id) and R.includes(STAFF, n.type) and HUNTERS(nil, n) end
      if #on < size then
        local more = R.sort(R.filter(self.list, can), function(_, a, b)
          local _t51 = R.num(b.state == "chase") - R.num(a.state == "chase")
          return if (_t51 or 0) ~= 0 then _t51 else a.pos:distanceToSquared(pp) - b.pos:distanceToSquared(pp)
        end)
        for _, n in R.slice(more, 0, size - #on) do
          table.insert(on, n.id)
        end
      end
      want = on
    elseif (stars and stars ~= 0) then
      want = self:hunters(stars, at, dt)
    end
    if (G.conduct or 0) ~= 0 and G.conduct.law and stars > 0 and not (wave and wave ~= 0) then
      for _, n in iter(self.list) do
        if n.type == "police" and (n.def.ride or nan) < stars and not ((n.out or 0) ~= 0) then
          R.dyn(want, "push", n.id)
        end
      end
    end
    if T(folk) then
      want = R.filter(want, function(_, id)
        local n = self.byId:get(id)
        return not T(n) or (not n:get_spared() and not ((folk:taken(n) or 0) ~= 0))
      end)
    end
    for _, n in self.pursuers do
      if not R.includes(want, n.id) then
        if n.state == "chase" then
          n.state = "idle"
          if (stars and stars ~= 0) and stars < 4 and G.time - n.lastSay > 2 and not ((n.out or 0) ~= 0) then
            n:sayRandom("lost")
          end
        end
        n.goalKey = ""
        n.scripted = false
        n.spot = nil
        n.way = nil
        n.model:set("guard", false)
        n.model:set("armed", false)
        n.model:set("aim", false)
        n.hitPending = 0
        n.shooter = false
        n.striker = false
        n.canSee = false
        if n.state == "rope" then
          n.model:set("rope", false)
          n.state = "idle"
        end
      end
    end
    self.pursuers = {}
    for _, id in iter(want) do
      local n = self.byId:get(id)
      if not T(n) or (n.out or 0) ~= 0 or R.includes(self.pursuers, n) then
        continue
      end
      if n.ghost then
        self:take(n)
      end
      if n.state ~= "chase" then
        if n.state == "fall" then
          continue
        end
        n:releaseSeat()
        n:setPose(nil)
        n.model:set("guard", false)
        n.after = nil
        if n.state == "rope" then
          R.dyn(self.pursuers, "push", n)
          n.canSee = false
          continue
        end
        if not n.present and T(n.def.star) then
          if not G.force:deliver(n, if (wave or 0) ~= 0 then wave else stars) then
            continue
          end
          if n.state == "rope" then
            R.dyn(self.pursuers, "push", n)
            continue
          end
        elseif not n.present then
          local nav = G.world.nav
          local s = nav.nodes[ix(nav:nearest(32, 0, -40, 2))]
          n:appear(s.x, s.y, s.z)
        end
        n.state = "chase"
        n.spot = nil
        n.way = nil
        n.path = nil
        n.whistleT = 0
        n.atkCd = 0.9
        n.hitPending = 0
        n.swingT = 0
        n.pullT = 0
        n:shout()
      end
      R.dyn(self.pursuers, "push", n)
    end
    local near = R.filter(self.pursuers, function(_, n) return n.canSee and not ((n.stunT or nan) > 0) end)
    R.sort(near, function(_, a, b) return a.pos:distanceToSquared(pp) - (if a.striker then 1.5 else 0) - b.pos:distanceToSquared(pp) + (if b.striker then 1.5 else 0) end)
    for _, n in self.pursuers do
      n.striker = false
    end
    R.forEach(R.slice(near, 0, 3), function(_, n) n.striker = true end)
    if (wave and wave ~= 0) then
      local _t52 = #near
      local _t53 = if (_t52 or 0) ~= 0 then _t52 else G.force.sees
      local _t54 = if (_t53 or 0) ~= 0 then _t53 else not self.lastSeen
      local known = if (_t54 or 0) ~= 0 then _t54 else not G.conduct.arrived
      if T(known) or G.time - self.lastSeen.t < 2 then
        self:sighted(at, if T(known) then G.time else self.lastSeen.t)
      end
      local guns = R.filter(near, gunOf)
      local now = R.filter(guns, function(_, n) return n.shooter and not n.def.boss end)
      self.turnT = (if (self.turnT or 0) ~= 0 then self.turnT else 0) - (dt or nan)
      if (self.turnT or nan) <= 0 or #now < math.min(3, #R.filter(guns, function(_, n) return not n.def.boss end)) then
        if (self.turnT or nan) <= 0 then
          self.turnT = 3
          R.setlen(now, 0)
        end
        for _, n in R.sort(R.filter(guns, function(_, q) return not q.def.boss and not R.includes(now, q) end), function(_) return random() - 0.5 end) do
          if #now < 3 then
            table.insert(now, n)
          end
        end
      end
      for _, n in self.pursuers do
        n.shooter = not not T(gunOf(nil, n)) and (if n.def.boss then R.includes(guns, n) else R.includes(now, n))
      end
    elseif stars == 1 or stars == 2 then
      if #near ~= 0 or not self.lastSeen then
        self:sighted(at)
      end
    else
      self.lastSeen = nil
    end
    self:spread(R.slice(self.pursuers), pp, dt)
  end
  NPCs.sighted = function(self, at, t)
    if t == nil then
      t = G.time
    end
    local v = G.player.vehicle
    local h = if T(v) then v.heading else 0
    local _t55 = { x = at.x, y = at.y, z = at.z, t = t, vx = if T(v) then math.sin(h) * v.speed else G.player.vel.x, vz = if T(v) then math.cos(h) * v.speed else G.player.vel.z }
    self.lastSeen = _t55
    local L = _t55
    return L
  end
  NPCs.hunters = function(self, stars, at, dt)
    local _t56 = (if (self.eyeT or 0) ~= 0 then self.eyeT else 0) - (dt or nan)
    self.eyeT = _t56
    if _t56 <= 0 then
      self.eyeT = 0.3
      local l_ = self:witnesses(at.x, at.y, at.z, if G.player.crouching then 12 else 28)
      if #l_ ~= 0 then
        self:sighted(at)
      end
      for _, n in l_ do
        n.sawT = G.time
      end
    end
    local L = self.lastSeen or self:sighted(at)
    local size = if stars == 1 then 3 else math.min(6, 3 + math.floor((G.time - G.conduct.sentAt) / 5))
    local function knows(_, n) return G.time - (n.sawT or -99) < (if stars == 1 then 8 else 30) end
    local function off(_, n) return hypot(n.pos.x - L.x, n.pos.z - L.z) + math.abs(n.pos.y - L.y) * 3 end
    local l = R.filter(self.list, function(_, n)
      return n.present and not ((n.out or 0) ~= 0) and not n.scripted and not n:get_spared() and HUNTERS(nil, n) and not (n.ghost and (G.online.folk:taken(n) or 0) ~= 0) and (knows(nil, n) or (stars > 1 and (n.state == "chase" or off(nil, n) < 110)))
    end)
    R.sort(l, function(_, a, b)
      local _t57 = R.num(b.state == "chase") - R.num(a.state == "chase")
      local _t58 = if (_t57 or 0) ~= 0 then _t57 else R.num(knows(nil, b)) - R.num(knows(nil, a))
      return if (_t58 or 0) ~= 0 then _t58 else off(nil, a) - off(nil, b)
    end)
    return R.map(R.slice(l, 0, size), function(_, n) return n.id end)
  end
  NPCs.searching = function(self)
    local L = self.lastSeen
    local s = G.conduct.stars
    if not L or not (s and s ~= 0) or s == 3 or G.time - L.t < 1.5 then
      return nil
    end
    return { x = L.x, z = L.z, r = if s == 1 then 9 else if s == 2 then math.min(46, 12 + (G.time - L.t) * 2.4) else 24 }
  end
  NPCs.arriveForce = function(self, n)
    local nav = G.world.nav
    local p = if T(G.player.vehicle) then G.player.vehicle.pos else G.player.pos
    if not self.forceAt or G.time - self.forceAt.t > 4 then
      local function hidden(_, q)
        local dx = q.x - p.x
        local dz = q.z - p.z
        local d = hypot(dx, dz)
        return (dx * math.sin(G.player.yaw) + dz * math.cos(G.player.yaw)) / d < 0.3 or not G.physics:lineOfSight(p.x, p.y + 1.6, p.z, q.x, q.y + 1.2, q.z)
      end
      local function fit(_, q)
        local d = hypot(q.x - p.x, q.z - p.z)
        return d > 34 and d < 72
      end
      local gate = nav.nodes[ix(nav:id("gateIn"))] or nav.nodes[ix(nav:id("gateOut"))]
      local at_ = if gate and fit(nil, gate) then gate else nil
      if not at_ then
        local from = nav:nearest(p.x, p.y, p.z, 3)
        local far = R.filter(nav.nodes, function(_, q) return fit(nil, q) and q.y - G.terrain:h(q.x, q.z) < 0.6 end)
        R.sort(far, function(_, a, b) return hypot(a.x - p.x, a.z - p.z) - hypot(b.x - p.x, b.z - p.z) end)
        at_ = R.find(far, function(_, q) return hidden(nil, q) and nav:path(q.id, from) end) or far[1] or nav.nodes[ix(nav:id("gateOut"))]
      end
      self.forceAt = { t = G.time, at = at_ }
    end
    local at = self.forceAt.at
    local i = R.indexOf(R.filter(self.list, function(_, q) return q.def.star == n.def.star end), n)
    local pos = { x = at.x + (if math.fmod(i, 2) ~= 0 then 1 else -1) * (0.4 + bit32.arshift(i, 1) * 0.8), z = at.z + bit32.arshift(i, 1) * 0.8 }
    G.physics:resolveCircle(pos, 0.3, at.y + 0.45, at.y + 1.7)
    n:appear(pos.x, at.y, pos.z, math.atan2(p.x - at.x, p.z - at.z))
    n.hp = 100
    if G.time - n.hurtAt > 60 then
      n.life = n.def.life
    end
  end
  NPCs.notices = function(self, n, dx, dz, d)
    local s = if (G.conduct.wave or 0) ~= 0 then G.conduct.wave else G.conduct.stars
    if s == 3 or not self.lastSeen or G.time - self.lastSeen.t < (if s > 3 then 3 else 1) or d < (if s > 3 then 4 else 2.5) then
      return true
    end
    return d < (if G.player.crouching then 13 else 26) and dx * math.sin(n.heading) + dz * math.cos(n.heading) > d * (if s > 3 then 0.3 else 0)
  end
  NPCs.hunted = function(self, n, tgt)
    local L = self.lastSeen
    local s = if (G.conduct.wave or 0) ~= 0 then G.conduct.wave else G.conduct.stars
    if s == 3 or not L or G.time - L.t < (if s > 3 then 3 else if s == 2 then 2 else 1.1) then
      n.spot = nil
      return tgt
    end
    local here = n.spot and hypot(n.spot.x - n.pos.x, n.spot.z - n.pos.z) < 1.2
    if not n.spot or n.spotFor ~= L then
      local _t59 = hypot(L.vx, L.vz)
      local k = math.min(1, 7 / (if (_t59 or 0) ~= 0 then _t59 else 1)) * 0.9
      local q = R.nul({ x = L.x + L.vx * k, y = nil, z = L.z + L.vz * k }, "y")
      local on = self.runner:clear(L, q)
      n.spotFor = L
      n.spotT = G.time + 9
      n.restT = 0
      n.spot = if on then { x = q.x, y = G.physics:groundAt(q.x, q.z, L.y + 0.6), z = q.z } else { x = L.x, y = L.y, z = L.z }
      return n.spot
    end
    if (n.restT or nan) > (G.time or nan) then
      return nil
    end
    if here or (G.time or nan) > (n.spotT or nan) then
      n.restT = G.time + (if s > 3 then 0.7 else 1.1) + random() * 0.8
      n.lookH = n.heading
      if s == 1 then
        n.restT = G.time + 9
        return nil
      end
      if s == 2 and random() < 0.35 and G.time - n.lastSay > 4 then
        n:sayRandom("search")
      end
      local r = self:searching().r
      local l = R.filter(G.world.nav.nodes, function(_, q) return hypot(q.x - L.x, q.z - L.z) < (r or nan) and math.abs(q.y - L.y) < 4 end)
      local best = nil
      local bs = -math.huge
      do
        local i = 0
        while i < 6 and #l ~= 0 do
          local q = l[math.floor(random() * #l) + 1]
          local k = math.min(18, hypot(q.x - n.pos.x, q.z - n.pos.z)) * 0.3
          for _, o in self.pursuers do
            if o ~= n and o.spot then
              k += math.min(14, hypot(q.x - o.spot.x, q.z - o.spot.z)) / len(self.pursuers)
            end
          end
          if k > bs then
            bs = k
            best = q
          end
          i += 1
        end
      end
      n.spot = best or L
      n.spotT = G.time + 11
      return nil
    end
    return n.spot
  end
  NPCs.peer = function(self, n, dt)
    n.model:set("guard", false)
    n.heading = dampAngle(nil, n.heading, (n.lookH or n.heading) + math.sin((n.restT - G.time) * 2.6) * 1.5, 5, dt)
    return 0
  end
  NPCs.gunStep = function(self, n, dt)
    local p = G.player
    local gun = gunOf(nil, n)
    local g = GUNS[gun]
    local m = n.model
    local tgt = if T(p.vehicle) then p.vehicle.pos else p.pos
    local dx = tgt.x - n.pos.x
    local dy = tgt.y - n.pos.y
    local dz = tgt.z - n.pos.z
    local _t60 = hypot(dx, dz)
    local d = if (_t60 or 0) ~= 0 then _t60 else 1
    local open = p.control and (p.health or nan) > 0 and not G.cutCam and not ((G.conduct.busy or 0) ~= 0)
    local ph = if T(p.vehicle) then 1.1 else if p.crouching then 0.75 else 1.3
    n.canSee = d < 40 and math.abs(dy) < 14 and self:notices(n, dx, dz, d) and G.physics:sees(n.pos.x, n.pos.y + 1.45, n.pos.z, tgt.x, tgt.y + ph, tgt.z)
    m.arm = if T(g.arm) then g.arm else gun
    m:set("guard", false)
    n.swingT = 0
    n.hitPending = 0
    n.whistleT -= dt
    if (n.whistleT or nan) <= 0 and d < 40 then
      n.whistleT = 5 + random() * 5
      if random() < 0.4 then
        n:shout()
      end
    end
    if not n.canSee then
      m:set("aim", false)
      m:set("armed", g.two)
      n.seenT = 0
      n.burst = 0
      local to = self:hunted(n, tgt)
      return if to then self:navTo(n, to, g.run, dt) else self:peer(n, dt)
    end
    n.seenT = (if (n.seenT or 0) ~= 0 then n.seenT else 0) + (dt or nan)
    local lo, hi = g.range[1], g.range[2]
    local sp = 0
    local ux = dx / d
    local uz = dz / d
    if d > hi then
      if open then
        sp = self:navTo(n, tgt, if (n.burst or nan) > 0 then 1.1 else if d > hi + 7 then g.run else 2.6, dt)
      end
    elseif d < lo and not n.def.boss then
      sp = 1.9
      ux = -ux
      uz = -uz
    else
      n.sideT = (if (n.sideT or 0) ~= 0 then n.sideT else 0) - (dt or nan)
      if (n.sideT or nan) <= 0 then
        n.sideT = 1.2 + random() * 2
        n.side = if (n.burst or 0) ~= 0 or random() < 0.45 then 0 else if random() < 0.5 then 1 else -1
      end
      if T(n.side) then
        sp = 1.3
        local x = ux
        ux = uz * R.num(n.side)
        uz = -x * R.num(n.side)
      end
    end
    if (n.burst or nan) > 0 then
      sp = math.min(sp, 1.1)
    end
    if d > hi then
      n.side = 0
    elseif T(sp) and open then
      local a = { x = n.pos.x + ux * R.num(sp) * (dt or nan), z = n.pos.z + uz * R.num(sp) * (dt or nan) }
      G.physics:resolveCircle(a, 0.28, n.pos.y + 0.45, n.pos.y + 1.7)
      if math.abs(G.physics:groundAt(a.x, a.z, n.pos.y + 0.5) - n.pos.y) < 0.6 then
        n.pos.x = a.x
        n.pos.z = a.z
        self:settle(n, n.pos.y, dt)
      else
        n.side = 0
      end
    else
      sp = 0
    end
    local running = (sp or nan) > 3
    n.heading = dampAngle(nil, n.heading, math.atan2(dx, dz), 9, dt)
    m:set("aim", not running)
    m:set("armed", running and g.two)
    m.aimUp = damp(nil, if T(m.aimUp) then m.aimUp else 0, math.atan2(dy + ph - 1.35, d), 10, dt)
    if not open or not n.shooter or running or (n.seenT or nan) < 0.9 then
      n.burst = 0
      return sp
    end
    if (n.burst or nan) > 0 then
      n.gapT -= dt
      if (n.gapT or nan) <= 0 then
        n.gapT = g.gap
        n.burst -= 1
        m.recoil = 1
        if not ((n.burst or 0) ~= 0) then
          n.atkCd = g.rest[1] + random() * (g.rest[2] - g.rest[1])
        end
        G.arms:gun(n, self:muzzle(n, g, dx / d, dz / d), g, d)
        self:scatter(n)
      end
    else
      local _t62 = n.atkCd - dt
      n.atkCd = _t62
      if _t62 <= 0 then
        if self:clearLine(n, tgt, d) then
          n.burst = g.burst
          n.gapT = 0
        else
          n.atkCd = 0.25
        end
      end
    end
    return sp
  end
  NPCs.muzzle = function(self, n, g, ux, uz)
    local at = { n.pos.x + ux * 0.75, n.pos.y + 1.33, n.pos.z + uz * 0.75 }
    local pr = n.model.prop
    local _t65 = pr
    if _t65 then
      local _t64 = n.model.held
      local _t63 = if T(g.arm) then g.arm else n.def.gun
      _t65 = _t64 == (if T(_t63) then _t63 else "pistol")
    end
    if _t65 and T(n.mesh.visible) and n.pos:distanceTo(G.camera.position) < 40 then
      local v = THREE.Vector3.new(R.unpack(g.muzzle))
      pr:updateWorldMatrix(true, false)
      pr:localToWorld(v)
      if hypot(v.x - n.pos.x, v.z - n.pos.z) < 1.3 and math.abs(v.y - n.pos.y - 1.3) < 0.8 then
        at[1] = v.x
        at[2] = v.y
        at[3] = v.z
      end
    end
    return at
  end
  NPCs.clearLine = function(self, n, t, d)
    local ux = (t.x - n.pos.x) / d
    local uz = (t.z - n.pos.z) / d
    return not R.some(self.list, function(_, q)
      if q == n or not q.present or q.state == "fall" or math.abs(q.pos.y - n.pos.y) > 2 then
        return false
      end
      local x = q.pos.x - n.pos.x
      local z = q.pos.z - n.pos.z
      local a = x * ux + z * uz
      return a > 0.3 and a < d - 0.3 and math.abs(x * uz - z * ux) < 0.42
    end)
  end
  NPCs.scatter = function(self, n)
    if G.time - (self.scatterT or -9) < 1.5 then
      return
    end
    self.scatterT = G.time
    local p = G.player.pos
    local shouts = 2
    for _, q in iter(self.list) do
      if not q.present or q.ghost or q.scripted or T(q.def.star) or (q.out or 0) ~= 0 or not R.includes(({ "walk", "idle", "pause" }), q.state) or (q.talkT or nan) > 0 or math.abs(q.pos.y - p.y) > 3 then
        continue
      end
      if q.pos:distanceTo(p) > 20 and q.pos:distanceTo(n.pos) > 14 then
        continue
      end
      self:square(q, "flee", 7)
      local _t66 = shouts
      shouts = _t66 - 1
      if _t66 > 0 then
        q:sayRandom("scared")
      end
    end
  end
  NPCs.chaseStep = function(self, n, dt)
    if T(n.grip) then
      return 0
    end
    if (n.stunT or nan) > 0 then
      n.stunT -= dt
      return 0
    end
    local p = G.player
    local tgt = if T(p.vehicle) then p.vehicle.pos else p.pos
    local stars = G.conduct.stars
    if T(gunOf(nil, n)) then
      local near = hypot(tgt.x - n.pos.x, tgt.z - n.pos.z)
      local reach = not T(p.vehicle) and math.abs(tgt.y - n.pos.y) < 1.1 and near < (if T(n.close) then 2.4 else 1.6)
      n.close = reach and (n.def.boss or n.striker or n.close)
      if not T(n.close) then
        return self:gunStep(n, dt)
      end
      n.model.arm = n.def.look.arm
      n.model:set("aim", false)
      n.burst = 0
    end
    local speed = if T(n.def.run) then n.def.run else ({ 3.4, 3.4, 3.8, 4.2, 4.5, 4.8 })[stars + 1] + (if n.def.boss then 0.35 else 0)
    local dx = tgt.x - n.pos.x
    local dz = tgt.z - n.pos.z
    local dy = tgt.y - n.pos.y
    local d = hypot(dx, dz)
    n.whistleT -= dt
    if (n.whistleT or nan) <= 0 and d < 40 then
      n.whistleT = 4 + random() * 3
      if n.type == "discipline" or n.type == "teacher" then
        G.audio:whistle(n.pos)
        if random() < 0.5 then
          n:sayRandom("chase")
        end
      elseif T(n.def.star) and random() < 0.6 then
        n:shout()
      end
    end
    local los = d < 30 and math.abs(dy) < 2.2 and self:notices(n, dx, dz, d) and G.physics:sees(n.pos.x, n.pos.y + 1.5, n.pos.z, tgt.x, tgt.y + (if p.crouching then 0.75 else 1.3), tgt.z)
    n.canSee = los
    local hold = if T(p.vehicle) then 1.5 else CLOSE + (if (n.ring or 0) ~= 0 then n.ring else 0) * 0.6
    local open = p.control and (p.health or nan) > 0 and not G.cutCam and not ((G.conduct.busy or 0) ~= 0)
    local door = if T(p.vehicle) and los and not p.hauled then G.vehicles.hauls:door(n) else nil
    local swinging = (n.swingT or nan) > 0
    local to = if T(door) then door else if los then tgt else self:hunted(n, tgt)
    if swinging then
      n.swingT -= dt
    end
    local pace = 0
    if not T(to) then
      return self:peer(n, dt)
    end
    if open or not los then
      pace = self.runner:go(n, to, R.num(speed) * (if swinging then 0.5 else 1), dt, R.nul({ hold = if to == tgt then hold else if T(door) then 0.12 else 0.3, lead = if los and not swinging and not T(door) then self:pace(p) else nil }, "lead"))
    end
    if los then
      if d < 3 then
        n.heading = dampAngle(nil, n.heading, math.atan2(dx, dz), if swinging then 3 else 12, dt)
      end
      local armed = not not (T(n.def.look.stick) or T(n.def.look.arm))
      n.model:set("guard", not armed and d < 4)
      n.model:set("armed", not not T(n.def.look.arm) and d < 8)
      if T(p.vehicle) then
        G.vehicles.hauls:try(n, dt, d, open, pickOne(nil, { "ลงมาจากรถเดี๋ยวนี้!", "ลงมา! ดับเครื่อง!" }))
        return pace
      end
      n.atkCd = math.max(n.atkCd - (dt or nan), if (p.roll or 0) ~= 0 and p.roll.toss then 0.4 else -9)
      local inReach = d < 1.45 and math.abs(dy) < 1.1
      if open and not swinging and (n.atkCd or nan) <= 0 and d < 1.25 and math.abs(dy) < 1.1 and (self.fistT or nan) <= 0 then
        local stick = armed
        self.fistT = ({ 2.2, 2.2, 2.2, 1, 0.63, 0.58 })[stars + 1]
        n.atkCd = ({ 2, 2.1, 1.9, 1.7, 1.55, 1.4 })[stars + 1] + random() * 0.7
        n.model.punch = if stick then { kind = "swing", side = 1, t = 0, dur = 0.95 } else { kind = "punch", side = if random() < 0.5 then 1 else -1, t = 0, dur = 0.6 }
        n.hitPending = if stick then 0.57 else 0.18
        n.swingT = n.model.punch.dur
        G.audio:swing(1, stick, n.pos)
      end
      if (n.hitPending or nan) > 0 then
        n.hitPending -= dt
        if (n.hitPending or nan) <= 0 and inReach and open then
          if T(p.seat) then
            p:stand()
          end
          p:damage(if (n.def.blow or 0) ~= 0 then n.def.blow else (({ 6, 6, 7, 8, 8, 9 })[stars + 1] + random() * 3 + (if armed then 1.5 else 0)) * (if (n.def.power or 0) ~= 0 then n.def.power else 1), "โดนจับได้", n)
          p.pos.x += dx / (if (d or 0) ~= 0 then d else 1) * 0.18
          p.pos.z += dz / (if (d or 0) ~= 0 then d else 1) * 0.18
          if random() < 0.3 then
            n:sayRandom("chase")
          end
        end
      end
    end
    return pace
  end
  NPCs.pace = function(self, p)
    local v = p.vehicle
    return if T(v) then { x = math.sin(v.heading) * v.speed, z = math.cos(v.heading) * v.speed } else p.vel
  end
  NPCs.navTo = function(self, n, tgt, speed, dt) return self.runner:go(n, tgt, speed, dt) end
  NPCs.take = function(self, n, rough)
    if rough == nil then
      rough = true
    end
    if T(n) and n.ghost then
      G.online.folk:take(n, rough)
    end
  end
  NPCs.talkTo = function(self, n)
    self:take(n, false)
    n.talkT = 3
    if n.onTalk and n:onTalk(n) ~= false then
      return
    end
    if n.state == "sit" or n.state == "idle" then
      n.targetHeading = nil
    end
    local kind = "student"
    if n.type == "teacher" then
      kind = "teacher"
    elseif n.type == "vendor" or n.type == "shopkeeper" then
      kind = "vendor"
    elseif n.type == "guard" or n.type == "warden" then
      kind = "guard"
    elseif n.type == "discipline" then
      kind = "teacher"
    end
    n:sayRandom(kind)
    G.hud:subtitle(n.name, n.speech.text, 3)
    G.audio:select()
    if T(G.talk) then
      G.talk:offer(n)
    end
  end
  NPCs.meleeHit = function(self, player, kind)
    if kind == nil then
      kind = "punch"
    end
    local ring = if T(G.bout) and T(G.bout.on) then G.bout.n else nil
    if kind == "stomp" then
      return self:stomp(player)
    end
    local yaw = if player.mode == "fp" then player.yaw else player.heading
    local fx = math.sin(yaw)
    local fz = math.cos(yaw)
    local reach = if kind == "stick" then WEAPONS.stick.reach else if kind == "kick" then 1.7 else 1.5
    local best = nil
    local bs = -math.huge
    for _, n in iter(self:get_around()) do
      if not n.present or n.state == "fall" or (T(ring) and n ~= ring) or n:get_spared() then
        continue
      end
      local dx = n.pos.x - player.pos.x
      local dz = n.pos.z - player.pos.z
      local d = hypot(dx, dz)
      if d > (reach or nan) or math.abs(n.pos.y - player.pos.y) > 1 then
        continue
      end
      local cs = (dx * fx + dz * fz) / (if (d or 0) ~= 0 then d else 1)
      if cs < 0.5 then
        continue
      end
      local sc = cs - d * 0.35
      if sc > bs then
        bs = sc
        best = n
      end
    end
    local rv = not T(ring) and G.vehicles and G.vehicles:riderAt(player.pos.x, player.pos.y, player.pos.z, fx, fz, (reach or nan) + 0.6)
    if T(rv) and not (T(best) and best.pos:distanceTo(player.pos) < rv.pos:distanceTo(player.pos)) then
      return self:hitRider(rv, fx, fz, if kind == "kick" or kind == "stick" then 5.5 else 4, if kind == "stick" then WEAPONS.stick.life else 1)
    end
    if T(best) and best.def.spell then
      return G.activities.mage:cast()
    end
    if not T(best) then
      return not T(ring) and not not G.vehicles and G.vehicles.wrecks:struck(player, kind, reach)
    end
    if T(ring) then
      return G.bout:hit(kind, fx, fz)
    end
    if self:evades(best, kind, fx, fz) then
      return best.def.evade == "block"
    end
    self:land(player, best, kind, fx, fz)
    return true
  end
  NPCs.evades = function(self, n, kind, fx, fz)
    local how = n.def.evade
    local m = n.model
    if not (how and how ~= "") or n.scripted or (n.out or 0) ~= 0 or n.state == "sit" or T(n.seat) or random() >= EVADE then
      return false
    end
    n:releaseSeat()
    n:setPose(nil)
    if how == "dodge" then
      local free = R.map(({ 1, -1 }), function(_, s_)
        local c = { x = n.pos.x + fz * s_ * 0.6, z = n.pos.z - fx * s_ * 0.6 }
        return G.physics:resolveCircle(c, 0.3, n.pos.y + 0.45, n.pos.y + 1.7) == 0
      end)
      local s = if free[1] == free[2] then if random() < 0.5 then 1 else -1 else if T(free[1]) then 1 else -1
      n.slip = { t = 0.2, x = (fz * s * 0.52 - fx * (-0.12)) / 0.2, z = (-fx * s * 0.52 - fz * (-0.12)) / 0.2 }
      m.dodge = { t = 0, dur = 0.46, side = -s }
      G.audio:swing(1.2, false, n.pos)
    else
      m.block = { t = 0, dur = 0.6 }
      n.slip = { t = 0.12, x = fx, z = fz }
      G.audio:blow("block", 1.25, n.pos)
    end
    m.punch = nil
    m.hitT = 0
    n.stunT = 0
    n.hitPending = 0
    n.heading = math.atan2(-fx, -fz)
    self:blame(n, n.state == "chase")
    if n.state ~= "chase" then
      if n.state ~= "brawl" then
        self:square(n)
      end
      n.fightT = math.max(n.fightT, 8)
      n.atkCd = math.min(n.atkCd, if how == "dodge" then 0.16 else 0.42)
    end
    self:rally(n)
    if G.time - (n.wittyT or -9) > 1.2 then
      n.wittyT = G.time
      n:say(pickOne(nil, if how == "dodge" then DODGED else BLOCKED), 1.5)
    end
    return true
  end
  NPCs.resent = function(self, n)
    if not T(n) or n.scripted or (n.out or 0) ~= 0 or R.includes(STAFF, n.type) or T(n.def.star) or n.downChase then
      return
    end
    n.wrath = true
    n.after = if n.def.meek then nil else "brawl"
  end
  NPCs.getEven = function(self, n)
    n.wrath = false
    if n.scripted then
      return
    end
    local words = pickOne(nil, RAMMED)
    local near = n.pos:distanceTo(G.player.pos) < 40
    n:say(words, 3)
    if near then
      G.hud:subtitle(n.name, words, 2.8)
    end
    if n.state == "brawl" then
      n.pack = true
      n.fightT = 30
      n.atkCd = 0.3
    else
      n.state = "pause"
      n.waitT = 2.5
      n.path = nil
      n.heading = math.atan2(G.player.pos.x - n.pos.x, G.player.pos.z - n.pos.z)
    end
  end
  NPCs.land = function(self, player, n, kind, fx, fz, k, pull)
    if k == nil then
      k = 1
    end
    if pull == nil then
      pull = 0
    end
    if n.peer then
      G.online:strike(n, kind, if kind == "sling" then pull else if kind == "breaker" then R.num(k) / 6 else k)
      return
    end
    if n:get_spared() then
      return
    end
    self:take(n)
    local W_ = WEAPONS[ix(kind)]
    local shot = kind == "sling" or isGun(nil, kind)
    local function of(_, q) return if T(W_.full) then lerp(nil, W_[q], W_.full[q], pull) else W_[q] end
    local dmg = (if T(W_) then of(nil, "dmg") else if kind == "kick" then 45 else 24) * (if T(player.sprinting) and not shot then 1.3 else 1) * R.num(k)
    n.hp -= dmg * (if n.def.boss then 0.4 else 1) / (if (n.def.tough or 0) ~= 0 then n.def.tough else 1)
    G.audio:blow(if shot then "shot" else kind, 1, n.pos)
    G.state.stats.shoves += 1
    local staff = R.includes(STAFF, n.type)
    local chasing = n.state == "chase"
    if n == G.delivery.n then
      G.delivery:struck()
    end
    self:blame(n, chasing)
    local beaten = self:hurt(n, (if T(W_) then of(nil, "life") else 1) * R.num(k))
    G.audio:ouch(n, beaten)
    if not staff and not chasing and not n.scripted and n.state ~= "brawl" and n.state ~= "flee" then
      local tough = if R.includes(PUPILS, n.type) then if T(n.def.look) and n.def.look.female then 0.25 else 0.55 else if n.type == "guard" or n.type == "warden" then 0.9 else 0.3
      n.after = if n.def.meek then "flee" else if n.def.squad or (n.def.power or 0) ~= 0 or n.def.shooter or n.def.pistol or random() < tough then "brawl" else "flee"
    end
    if (n.state == "brawl" or n.state == "flee") and not n.scripted then
      n.after = n.state
      n.fightT = math.max(n.fightT, 6)
    end
    self:rally(n)
    if beaten or (n.hp or nan) <= 0 or (kind == "kick" and (n.hp or nan) < 60 and not chasing) then
      self:knock(n, fx, fz, if kind ~= "punch" then 3.2 else 2.2, "fight")
      n.hp = 100
      if beaten then
        self:finish(n)
      end
    else
      n.model.hitT = if (n.def.stagger or 0) ~= 0 then n.def.stagger else 0.3
      n.model.hitSide = if random() < 0.5 then 1 else -1
      n.stunT = if (n.def.stagger or 0) ~= 0 then n.def.stagger * 2 else if n.def.boss then 0.45 else if shot then 0.8 else 1.4
      n.hitPending = 0
      n.swingT = 0
      if chasing then
        n.model.punch = nil
      end
      n:releaseSeat()
      n:setPose(nil)
      n.pos.x += fx * (if shot then 0.12 else 0.3)
      n.pos.z += fz * (if shot then 0.12 else 0.3)
      G.physics:resolveCircle(n.pos, 0.28, n.pos.y + 0.45, n.pos.y + 1.7)
      n.heading = math.atan2(-fx, -fz)
      n:sayRandom(if staff then "staffHit" else "angry")
      if T(n.after) and not chasing and n.state ~= n.after then
        self:square(n, n.after)
      elseif T(n.after) then
        n.after = nil
      elseif not chasing and n.state ~= "slide" and not n.scripted then
        n.state = "pause"
        n.waitT = 1.2
        n.path = nil
      end
    end
  end
  NPCs.square = function(self, n, how, sec)
    if how == nil then
      how = "brawl"
    end
    if sec == nil then
      sec = if how == "brawl" then if n.def.shooter or n.def.pistol then 30 else 10 else 5
    end
    if n:get_spared() then
      return
    end
    n:releaseSeat()
    n:setPose(nil)
    n.state = how
    n.fightT = sec
    n.atkCd = if (n.def.stagger or 0) ~= 0 then 0.25 else 0.7
    n.seeT = 0
    n.sees = false
    n.awayTo = nil
    n.way = nil
    n.path = nil
    n.after = nil
    if how == "brawl" and n.def.pistol then
      n.burst = 0
      n.atkCd = 1.1
      n.model.punch = nil
      if G.time - (n.warnT or -99) > 20 then
        n.warnT = G.time
        G.hud:notify("<b>" .. S(n.name) .. "</b> ชักปืนออกมา! หาที่หลบเร็ว", "bad", 3)
      end
    end
    if how == "brawl" and n.def.pen then
      n.model.arm = "pen"
      if G.time - (n.warnT or -99) > 20 then
        n.warnT = G.time
        G.hud:notify("<b>" .. S(n.name) .. "</b> ชักปากกาออกมา! ถอยเร็ว", "bad", 3)
      end
    end
  end
  NPCs.provoke = function(self, n, soon)
    if soon == nil then
      soon = 0
    end
    if n:get_spared() then
      return
    end
    self:take(n)
    if n.scripted or (n.out or 0) ~= 0 or not n.present or R.includes(({ "fall", "chase", "brawl" }), n.state) then
      return
    end
    n.began = true
    self:square(n, "brawl", if (soon and soon ~= 0) then 24 else 14)
    if n.def.shooter then
      self:rally(n)
    end
    if (soon and soon ~= 0) then
      n.atkCd = soon
    else
      n:sayRandom("angry")
    end
  end
  NPCs.hitRider = function(self, v, fx, fz, force, life)
    if life == nil then
      life = 1
    end
    if T(v.rider) and v.rider:get_spared() then
      return false
    end
    local n = G.vehicles:unseat(v, fx, fz, force, "fight")
    if not T(n) then
      return false
    end
    G.audio:blow("punch", 1, n.pos)
    G.audio:ouch(n)
    G.state.stats.shoves += 1
    self:blame(n, false)
    if self:hurt(n, life + clamp(nil, math.abs(v.speed) * 0.12, 0, 1.2)) then
      self:finish(n)
      return true
    end
    n.after = if random() < 0.5 then "brawl" else "flee"
    return true
  end
  NPCs.blame = function(self, n, chasing)
    if n == self.follower then
      self:unfollow()
    end
    if n.began or (T(G.bout) and T(G.bout:has(n))) then
      return
    end
    local staff = R.includes(STAFF, n.type) or n.type == "warden"
    local adult = not staff and not R.includes(PUPILS, n.type)
    if (G.conduct or 0) ~= 0 then
      G.conduct:report(if staff or chasing then if chasing then "resist" else "hitTeacher" else if adult then "hitAdult" else "fight", n.pos, if staff or chasing then { seen = n } else { victim = n })
    end
  end
  NPCs.hurt = function(self, n, k)
    if k == nil then
      k = 1
    end
    if n:get_spared() or n.def.spell or n.def.ever then
      return false
    end
    if G.time - n.hurtAt > 60 then
      n.life = if (n.def.life or 0) ~= 0 then n.def.life else LIFE
    end
    n.hurtAt = G.time
    n.life -= k
    if n.scripted and not n.quarry then
      n.life = math.max(1, n.life)
    end
    return (n.life or nan) <= 0
  end
  NPCs.finish = function(self, n)
    n.out = true
    n.outT = 0
    n.outDay = G.clock.day
    n.fallT = math.huge
    n.after = nil
    n.speech = nil
    if (G.conduct or 0) ~= 0 then
      G.conduct:beaten(n)
    end
    local s = if (G.conduct or 0) ~= 0 and (isStaff(nil, n) or n.type == "guard") then G.conduct:staffOut() else nil
    if G.hud then
      G.hud:notify("<b>" .. S(n.name) .. "</b> หมดสภาพ ลุกไม่ขึ้นแล้ว" .. (if s and T(s.next) then " <small>ครูหมดสภาพ " .. S(if (s.next[2] or nan) < 4 then s.now else s.out) .. " คน (ครบ " .. S(s.next[1]) .. " คน = " .. S(s.next[2]) .. " ดาว)</small>" else ""), "bad", 3)
    end
    if G.drops then
      G.drops:from(n)
    end
  end
  NPCs.revive = function(self, n)
    if n.state == "fall" then
      n.state = "idle"
    end
    n.out = false
    n.life = if (n.def.life or 0) ~= 0 then n.def.life else LIFE
    n.hp = 100
    n.began = false
    n.fallT = 0
    n.goalKey = ""
    n.model:set("fall", false)
  end
  NPCs.downed = function(self, player)
    if T(G.bout) and T(G.bout.on) then
      return nil
    end
    local yaw = if player.mode == "fp" then player.yaw else player.heading
    local fx = math.sin(yaw)
    local fz = math.cos(yaw)
    local P = player.pos
    local best = nil
    local bd = 1.15
    for _, n in iter(self.list) do
      if not n.present or (n.out or 0) ~= 0 or math.abs(n.pos.y - P.y) > 1 then
        continue
      end
      local dx = n.pos.x - P.x
      local dz = n.pos.z - P.z
      if n.state ~= "fall" then
        local d_ = hypot(dx, dz)
        if d_ < 1.5 and (dx * fx + dz * fz) / (if (d_ or 0) ~= 0 then d_ else 1) > 0.5 then
          return nil
        end
        continue
      end
      local bx = -math.sin(n.heading)
      local bz = -math.cos(n.heading)
      local t = clamp(nil, -(dx * bx + dz * bz), 0, 1.6)
      local qx = dx + bx * t
      local qz = dz + bz * t
      local d = hypot(qx, qz)
      if d < bd and (d < 0.55 or (qx * fx + qz * fz) / d > 0.2) then
        bd = d
        best = n
      end
    end
    return best
  end
  NPCs.stomp = function(self, player)
    local n = self:downed(player)
    if not T(n) then
      return false
    end
    self:take(n)
    G.audio:blow("stomp", 1, n.pos)
    G.state.stats.shoves += 1
    n.model.hitT = 0.3
    n.model.hitSide = if random() < 0.5 then 1 else -1
    n.fallT = math.max(n.fallT, if n.def.up ~= nil then n.def.up else 1.6)
    self:blame(n, not not n.downChase)
    self:rally(n)
    local beaten = self:hurt(n)
    G.audio:ouch(n, beaten)
    if beaten then
      self:finish(n)
    elseif random() < 0.4 then
      n:sayRandom(if R.includes(STAFF, n.type) then "staffHit" else "angry")
    end
    return true
  end
  NPCs.rally = function(self, victim)
    if victim.def.squad and G.missions and G.missions.active and G.missions.active.def.training then
      G.missions:fail("มีเรื่องกับเพื่อนนักกีฬา")
    end
    local words = 2
    for _, n in iter(victim.pals) do
      if not n.present or (n.ghost and (G.online.folk:taken(n) or 0) ~= 0) or n.scripted or (n.out or 0) ~= 0 or n.def.meek or R.includes(({ "chase", "box", "drain", "toBike" }), n.state) then
        continue
      end
      if n.state == "fall" then
        n.after = "brawl"
        n.pack = true
        continue
      end
      if n.pos:distanceTo(G.player.pos) > (if n.def.squad then 130 else 75) then
        continue
      end
      if n.state ~= "brawl" then
        self:square(n)
        n.stunT = 0
        n.atkCd = 0.3 + random() * 0.5
        n.gestureT = 9
        for _, k in { "wave", "point" } do
          n.model:set(k, false)
        end
        local _t67 = words
        words = _t67 - 1
        if _t67 > 0 then
          n:say(pickOne(nil, if n.def.shooter then { "ยิงมันเลย!", "ฉับโผงเราไม่ได้มีไว้โชว์นะ!", "สองกระบอกเลย เอาม้าย!" } else RALLY))
        end
      end
      n.pack = true
      n.fightT = 45
    end
  end
  NPCs.updatePack = function(self, dt)
    local pp = G.player.pos
    local g = R.filter(self.list, function(_, n) return n.state == "brawl" and not n.ghost and n.present and not n.def.shooter and not n.def.pistol end)
    self.fistT -= dt
    self.crowd = #g > 2
    self:spread(g, pp, dt)
  end
  NPCs.spread = function(self, g, pp, dt)
    R.sort(g, function(_, a, b) return a.pos:distanceTo(pp) + (if (a.ring or 0) ~= 0 then a.ring else 0) * 0.3 - b.pos:distanceTo(pp) - (if (b.ring or 0) ~= 0 then b.ring else 0) * 0.3 end)
    R.forEach(g, function(_, n, i)
      n.ring = if (i or nan) < 6 then 0 else if (i or nan) < 14 then 1 else 2
      local dx = n.pos.x - pp.x
      local dz = n.pos.z - pp.z
      local d = hypot(dx, dz)
      if d < 0.62 and d > 0.001 and not T(G.player.vehicle) and math.abs(n.pos.y - pp.y) < 1 then
        local m = (0.62 - d) * math.min(1, (dt or nan) * 14) / d
        n.pos.x += dx * m
        n.pos.z += dz * m
      end
    end)
    do
      for i = 0, #g - 1 do
        do
          for j = 0, math.ceil(i) - 1 do
            local a = g[i + 1]
            local b = g[j + 1]
            if a.state == "rope" or b.state == "rope" then
              continue
            end
            local dx = a.pos.x - b.pos.x
            local dz = a.pos.z - b.pos.z
            local d = hypot(dx, dz)
            if d < 0.62 and math.abs(a.pos.y - b.pos.y) < 1 then
              local m = (0.62 - d) * math.min(1, (dt or nan) * 9) * 0.5
              local ux = if d > 0.001 then dx / d else 1
              local uz = if d > 0.001 then dz / d else 0
              a.pos.x += ux * m
              a.pos.z += uz * m
              b.pos.x -= ux * m
              b.pos.z -= uz * m
            end
          end
        end
      end
    end
  end
  NPCs.tryShove = function(self, player) return self:meleeHit(player, "punch") end
  NPCs.slideStep = function(self, n, dt)
    local S_ = G.world.spots.slide
    local m = n.model
    n.slideT += dt
    local function go(_, p_, sp)
      n.segFrom = nil
      local d = hypot(p_[1] - n.pos.x, p_[3] - n.pos.z)
      self:stepToward(n, p_[1], n.pos.y, p_[3], sp, dt)
      return d < 0.12
    end
    local function next_(_, k)
      n.slidK = k
      n.slideT = 0
    end
    local out = math.atan2(S_.top[1] - R.index(S_.bottom, 0), S_.top[3] - R.index(S_.bottom, 2))
    if n.slidK == 0 then
      n.heading = dampAngle(nil, n.heading, out + math.pi, 5, dt)
      m:set("wave", (n.slideT or nan) < 1.6)
      if (n.slideT or nan) > 2.4 then
        next_(nil, 1)
        m:set("fall", true)
        if G.player.pos:distanceTo(n.pos) < 25 then
          G.audio:thud(n.pos, 0.7)
          n:say(n.def.say[1])
        end
      end
      return 0
    end
    if n.slidK == 1 then
      local u = clamp(nil, (n.slideT - 0.25) / 1.3, 0, 1)
      local k = u * u * (3 - 2 * u)
      n.pos.x = lerp(nil, S_.top[1], R.index(S_.bottom, 0), k)
      n.pos.z = lerp(nil, S_.top[3], R.index(S_.bottom, 2), k)
      n.pos.y = G.physics:groundAt(n.pos.x, n.pos.z, n.pos.y + 0.6)
      n.heading = out + math.pi
      if (n.slideT or nan) > 3 then
        next_(nil, 2)
        m:set("fall", false)
        if G.player.pos:distanceTo(n.pos) < 25 then
          n:say(n.def.say[2])
        end
      end
      return 0
    end
    if n.slidK == 2 then
      if (n.slideT or nan) > 1.2 then
        next_(nil, 3)
      end
      return 0
    end
    local way = { S_.stairFoot, S_.stairTop, S_.top }
    local p = way[n.slidK - 3 + 1]
    if go(nil, p, 1.25) then
      next_(nil, if n.slidK == 5 then 0 else n.slidK + 1)
    elseif (n.slideT or nan) > 14 then
      n.pos:set(R.unpack(S_.top))
      next_(nil, 0)
    end
    return 1.25
  end
  NPCs.follow = function(self, n)
    if T(self.follower) then
      self:unfollow()
    end
    n:releaseSeat()
    n:setPose(nil)
    n.path = nil
    n.after = nil
    n.targetHeading = nil
    for _, k in { "fall", "wave", "guard" } do
      n.model:set(k, false)
    end
    local q = R.indexOf(self.queue, n)
    if (q or nan) >= 0 then
      R.splice(self.queue, q, 1)
    end
    n.scripted = true
    n.state = "follow"
    n.goal = { key = "follow", type = "follow" }
    n.goalKey = "follow"
    n.segFrom = n.pos:clone()
    R.O_assign(n, {
      trail = { (G.player.pos:clone()) },
      off = false,
      still = false,
      followT = 0,
      stillT = 0,
      came = 0,
      lookT = 0,
      sp = 0,
      rideT = 0,
      called = false,
      inSchool = G.conduct:inCampus(n.pos.x, n.pos.z)
    })
    self.follower = n
  end
  NPCs.unfollow = function(self, text)
    if text == nil then
      text = ""
    end
    local n = self.follower
    if not T(n) then
      return
    end
    self.follower = nil
    n.trail = nil
    n.scripted = false
    n.goalKey = ""
    n.path = nil
    if n.state == "follow" then
      n.state = "idle"
    end
    if text ~= "" then
      n:say(text)
      if n.pos:distanceTo(G.player.pos) < 25 then
        G.hud:subtitle(n.name, text, 3)
      end
    end
  end
  NPCs.openWay = function(self, a, b)
    local dx = b.x - a.x
    local dz = b.z - a.z
    local d = hypot(dx, dz)
    local ox = -dz / d * 0.3
    local oz = dx / d * 0.3
    local P = G.physics
    for _, s in { -1, 1 } do
      if not P:lineOfSight(a.x + ox * s, a.y + 0.5, a.z + oz * s, b.x + ox * s, b.y + 0.5, b.z + oz * s) then
        return false
      end
    end
    local y = a.y
    do
      local m = math.ceil(d / 0.6)
      for i = 1, m do
        local g = P:groundAt(a.x + dx * i / m, a.z + dz * i / m, add(y, 0.5))
        if math.abs(g - y) > 0.35 then
          return false
        end
        y = g
      end
    end
    return true
  end
  NPCs.followStep = function(self, n, dt)
    local p = G.player
    local T_ = n.trail
    local end_ = if len(T_) ~= 0 then T_[len(T_)] else n.pos
    local dx = p.pos.x - n.pos.x
    local dz = p.pos.z - n.pos.z
    local d = hypot(dx, dz)
    local dy = math.abs(p.pos.y - n.pos.y)
    local step = hypot(p.pos.x - end_.x, p.pos.z - end_.z)
    n.followT += dt
    if (p.down or 0) ~= 0 or (p.health or nan) <= 0 or (G.conduct.busy or 0) ~= 0 or (step > 9 and not T(p.vehicle) and len(T_) ~= 0) then
      self:unfollow()
      return 0
    end
    if (G.conduct.stars or 0) ~= 0 then
      self:unfollow("ไปก่อเรื่องอะไรมาอีก!")
      return 0
    end
    if n.inSchool and not G.conduct:inCampus(p.pos.x, p.pos.z) then
      self:unfollow("ส่งแค่ในโรงเรียนนะ ข้างนอกไปเองดี ๆ ล่ะ")
      return 0
    end
    if (n.followT or nan) > 200 then
      self:unfollow("ต้องไปแล้วนะ ไว้เจอกัน")
      return 0
    end
    local function toward(_) n.heading = dampAngle(nil, n.heading, math.atan2(dx, dz), 5, dt) end
    if T(p.vehicle) then
      if not ((n.rideT or 0) ~= 0) then
        n:say("ขับดี ๆ นะ ยืนรออยู่ตรงนี้แหละ")
      end
      n.rideT += dt
      if (n.rideT or nan) > 20 or d > 30 then
        self:unfollow("งั้นไปก่อนนะ ขับช้า ๆ ล่ะ")
      end
      toward(nil)
      return 0
    end
    if (n.rideT or 0) ~= 0 then
      n.rideT = 0
      n.off = true
      R.setlen(T_, 0)
    end
    if not T(n.off) and p.onGround and step > 0.45 then
      if math.abs(p.pos.y - end_.y) > 1 or not G.physics:lineOfSight(end_.x, end_.y + 0.6, end_.z, p.pos.x, p.pos.y + 0.6, p.pos.z) then
        n.off = true
        R.setlen(T_, 0)
      else
        R.dyn(T_, "push", p.pos:clone())
      end
    end
    n.lookT -= dt
    if (n.lookT or nan) <= 0 then
      n.lookT = 0.3
      if d > 0.5 and d < 9 and dy < 1 and p.onGround and (T(n.off) or len(T_) > 1) and self:openWay(n.pos, p.pos) then
        n.off = false
        R.setlen(T_, 0)
        R.dyn(T_, "push", p.pos:clone())
        n.segFrom = n.pos:clone()
        n.path = nil
      end
    end
    local togo = if T(n.off) then d else d + len(T_) * 0.2
    if togo > 45 then
      self:unfollow("ไปเร็วขนาดนี้ ตามไม่ไหวแล้ว!")
      return 0
    end
    if togo > 14 and not n.called then
      n.called = true
      n:say("รอด้วย ๆ!")
    elseif togo < 5 then
      n.called = false
    end
    n.still = dy < 0.8 and d < (if (n.still or 0) ~= 0 then 2.4 else 1.5)
    if (n.still or 0) ~= 0 then
      n.sp = 0
      n.stillT += dt
      toward(nil)
      if (n.stillT or nan) > 6 and (n.came or nan) > 15 then
        n.came = 0
        local r = G.activities:roomAt(p.pos)
        n:say(if T(r) and T(r.name) and random() < 0.6 then "อ๋อ พามา" .. (if R.re("^(ม\\.|อาคาร)", ""):test(r.name) then "ที่" else "") .. S(r.name) .. "นี่เอง" else self.R:pick({ "มีอะไรให้ดูหรือ?", "พามาถึงนี่ มีอะไรหรือเปล่า?", "เดินไกลเหมือนกันนะเนี่ย", "ถึงแล้วหรือ?" }))
      end
      return 0
    end
    n.stillT = 0
    n.sp = damp(nil, n.sp, if togo > 18 then 5.6 else if togo > 9 then 4.8 else if togo > 5 then 3.6 else if togo > 3 then 2.7 else 1.7, 5, dt)
    n.came += n.sp * (dt or nan)
    if T(n.off) then
      return self:navTo(n, p.pos, n.sp, dt)
    end
    if not (len(T_) ~= 0) then
      R.dyn(T_, "push", p.pos:clone())
    end
    if self:stepToward(n, T_[1].x, T_[1].y, T_[1].z, n.sp, dt) < 0.12 then
      R.shift(T_)
      n.segFrom = n.pos:clone()
    end
    return n.sp
  end
  NPCs.fightStep = function(self, n, dt)
    local p = G.player
    local pen = n.def.pen
    local iron = n.model.arm == "wrench"
    local v = p.vehicle
    local tgt = if T(v) then v.pos else p.pos
    if T(n.grip) then
      n.fightT = math.max(n.fightT, 6)
      return 0
    end
    n.fightT -= dt
    local dx = tgt.x - n.pos.x
    local dz = tgt.z - n.pos.z
    local _t68 = hypot(dx, dz)
    local d = if (_t68 or 0) ~= 0 then _t68 else 1
    if (n.fightT or nan) <= 0 or (T(v) and not (((n.pack or 0) ~= 0 or n.def.pistol) and n.state == "brawl")) or d > (if n.def.squad then 130 else if (n.pack or 0) ~= 0 then 85 else if n.def.shooter or n.def.pistol then 45 else if pen or (n.def.touchy or 0) ~= 0 then 40 else 25) or (p.health or nan) <= 0 or ((G.conduct or 0) ~= 0 and (G.conduct.busy or 0) ~= 0) then
      self:calm(n)
      return 0
    end
    if n.def.shooter and n.state == "brawl" and not T(v) then
      return self:shootStep(n, dt, dx, dz, d)
    end
    if n.def.pistol and n.state == "brawl" then
      return self:pistolStep(n, dt, tgt, d)
    end
    if (n.stunT or nan) > 0 then
      n.stunT -= (dt or nan) * 2
      if (n.def.power or 0) ~= 0 then
        return 0
      end
    end
    local sp = 0
    local ux = 0
    local uz = 0
    local pace = 0
    if n.state == "flee" then
      sp = 3.7
      local _t69 = self.runner:away(n, tgt, dt)
      ux = _t69[1]
      uz = _t69[2]
    else
      n.model:set("guard", not pen and not iron)
      n.model:set("armed", not not pen or iron)
      local run = (if n.def.squad then 4.9 else if pen then 5.7 else if (n.def.touchy or 0) ~= 0 then 4.4 else if (n.def.power or 0) ~= 0 and not ((n.def.pace or 0) ~= 0) then 4.2 else if (n.pack or 0) ~= 0 then 4.6 else 3.4) * (if (n.def.pace or 0) ~= 0 then n.def.pace else 1)
      local hold = if T(v) then 1.5 else CLOSE + (if (n.ring or 0) ~= 0 then n.ring else 0) * 0.6
      local door = if T(v) and n.sees and not p.hauled then G.vehicles.hauls:door(n) else nil
      pace = self.runner:go(n, if T(door) then door else tgt, run, dt, R.nul({ hold = if T(door) then 0.12 else hold, lead = if T(door) then nil else self:pace(p) }, "lead"))
      if d < 3 then
        n.heading = dampAngle(nil, n.heading, math.atan2(dx, dz), 12, dt)
      end
      n.seeT = (if (n.seeT or 0) ~= 0 then n.seeT else 0) - (dt or nan)
      if (n.seeT or nan) <= 0 then
        n.seeT = 0.2
        n.sees = d < 4 and math.abs(tgt.y - n.pos.y) < 1.2 and G.physics:lineOfSight(n.pos.x, n.pos.y + 1.1, n.pos.z, tgt.x, tgt.y + 1, tgt.z)
      end
      n.atkCd = math.max(n.atkCd - (dt or nan), if (p.roll or 0) ~= 0 and p.roll.toss then 0.4 else -9)
      if not n.sees then
        n.hitPending = 0
        return pace
      end
      if T(v) then
        G.vehicles.hauls:try(n, dt, d, p.control and (p.health or nan) > 0, pickOne(nil, { "ลงมานี่เลย!", "มึงลงมาเลย!", "ลงมาเคลียร์กันก่อน!" }))
      elseif not T(v) and d < (if pen then 1.9 else if iron then 1.45 else 1.3) and (n.atkCd or nan) <= 0 and math.abs(p.pos.y - n.pos.y) < 1 and (not ((self.crowd or 0) ~= 0) or (self.fistT or nan) <= 0) then
        self.fistT = 0.62
        local haste = if (n.def.haste or 0) ~= 0 then n.def.haste else 1
        local quick = math.max(1, haste / 2)
        n.atkCd = ((if n.def.squad then 1.2 else 0.9) + random() * 0.7) / haste + (if haste > 1 then math.max(-dt, n.atkCd) else 0)
        local _t73
        if pen then
          _t73 = { kind = "stab", side = 1, t = 0, dur = 0.8 }
        else
          local _t72
          if iron then
            _t72 = { kind = "swing", side = 1, t = 0, dur = 0.62 }
          else
            local _t71
            if haste > 1 then
              local _t70 = -(if T(n.side) then n.side else 1)
              n.side = _t70
              _t71 = _t70
            else
              _t71 = if random() < 0.5 then 1 else -1
            end
            _t72 = { kind = "punch", side = _t71, t = 0, dur = 0.34 / quick }
          end
          _t73 = _t72
        end
        n.model.punch = _t73
        n.hitPending = if pen then 0.4 else if iron then 0.36 else 0.12 / quick
        if pen then
          n.atkCd = 1.7 + random() * 0.6
        elseif iron then
          n.atkCd += 0.35
          G.audio:swing(0.7, true)
        end
      end
      if (n.hitPending or nan) > 0 then
        n.hitPending -= dt
        if (n.hitPending or nan) <= 0 and d < (if iron then 1.6 else 1.45) and not T(v) then
          p:damage((5 + random() * 4) * (if (n.def.power or 0) ~= 0 then n.def.power else 1), if pen then "โดนปากกาจิ้ม" else if iron then "โดนประแจฟาด" else "โดนต่อย")
          if iron then
            G.audio:blow("stick", 0.8, p.pos)
          end
          if (n.def.hit or 0) ~= 0 and random() < 0.5 then
            n:say(pickOne(nil, n.def.hit))
          end
        end
      end
    end
    if not (sp and sp ~= 0) then
      return pace
    end
    n.pos.x += ux * sp * (dt or nan)
    n.pos.z += uz * sp * (dt or nan)
    G.physics:resolveCircle(n.pos, 0.28, n.pos.y + 0.45, n.pos.y + 1.7)
    self:settle(n, n.pos.y, dt)
    n.heading = dampAngle(nil, n.heading, math.atan2(ux, uz), 10, dt)
    return sp
  end
  NPCs.shootStep = function(self, n, dt, dx, dz, d)
    local p = G.player
    local m = n.model
    local eye = 1.45
    local los = math.abs(p.pos.y - n.pos.y) < 3 and G.physics:sees(n.pos.x, n.pos.y + eye, n.pos.z, p.pos.x, p.pos.y + 1.2, p.pos.z)
    local _t74 = d < (if (n.wide or 0) ~= 0 then 10 else 8.5)
    n.wide = _t74
    local wide = _t74
    m.arm = if wide then "breaker" else "popgun"
    if m.held == "breaker" and m.prop then
      local u = (G.time - (n.shotT or -9)) / 1.3
      m.prop.userData:fold(clamp(nil, (u - 0.25) / 0.15, 0, 1) * (1 - clamp(nil, (u - 0.8) / 0.12, 0, 1)))
    end
    if (n.stunT or nan) > 0 then
      n.stunT -= dt
      m:set("aim", false)
      n.drawT = 0
      return 0
    end
    if not los or d > 20 then
      m:set("aim", false)
      n.drawT = 0
      return self:navTo(n, p.pos, 4.2, dt)
    end
    n.heading = dampAngle(nil, n.heading, math.atan2(dx, dz), 10, dt)
    m:set("aim", true)
    m.aimUp = math.atan2(p.pos.y - n.pos.y, d)
    n.atkCd -= dt
    if (n.atkCd or nan) <= 0 then
      n.drawT = (if (n.drawT or 0) ~= 0 then n.drawT else 0) + (dt or nan)
      if (n.drawT or nan) > 0.6 then
        n.drawT = 0
        n.atkCd = 1.2 + random() * 0.9
        if p.control and not G.cutCam and wide then
          n.atkCd += 0.5
          n.shotT = G.time
          m.recoil = 1
          G.arms:burst({ n.pos.x + dx / d * 0.6, n.pos.y + eye, n.pos.z + dz / d * 0.6 }, { p.pos.x + p.vel.x * d / 46 + (random() - 0.5) * 0.05 * d, p.pos.y + 0.7 * p:get_bodyTop(), p.pos.z + p.vel.z * d / 46 + (random() - 0.5) * 0.05 * d }, 46, n, 4)
        elseif p.control and not G.cutCam then
          G.arms:fire(n, { n.pos.x + dx / d * 0.6, n.pos.y + eye, n.pos.z + dz / d * 0.6 }, { p.pos.x + p.vel.x * d / 46, p.pos.y + (if random() < 0.15 then 0.93 else 0.7) * p:get_bodyTop(), p.pos.z + p.vel.z * d / 46 }, 0.045, { speed = 46, dmg = 22, kind = "popgun" })
          m.recoil = 1
        end
      end
    end
    if d > 4.5 then
      return 0
    end
    local a = { x = n.pos.x - dx / d * 2.2 * (dt or nan), z = n.pos.z - dz / d * 2.2 * (dt or nan) }
    G.physics:resolveCircle(a, 0.28, n.pos.y + 0.45, n.pos.y + 1.7)
    n.pos.x = a.x
    n.pos.z = a.z
    self:settle(n, n.pos.y, dt)
    return 1.6
  end
  NPCs.pistolStep = function(self, n, dt, tgt, d)
    local p = G.player
    local g = GUNS.pistol
    local m = n.model
    local v = p.vehicle
    local dx = tgt.x - n.pos.x
    local dy = tgt.y - n.pos.y
    local dz = tgt.z - n.pos.z
    local ph = if T(v) then 1.1 else if p.crouching then 0.75 else 1.3
    m.arm = "pistol"
    m:set("guard", false)
    if (n.stunT or nan) > 0 then
      n.stunT -= dt
      m:set("aim", false)
      n.burst = 0
      return 0
    end
    local sees = d < 32 and math.abs(dy) < 6 and G.physics:sees(n.pos.x, n.pos.y + 1.45, n.pos.z, tgt.x, tgt.y + ph, tgt.z)
    local lo, hi = g.range[1], g.range[2]
    if not sees or d > hi + 8 then
      m:set("aim", false)
      n.burst = 0
      return self:navTo(n, tgt, g.run, dt)
    end
    n.heading = dampAngle(nil, n.heading, math.atan2(dx, dz), 10, dt)
    m:set("aim", true)
    m.aimUp = damp(nil, if T(m.aimUp) then m.aimUp else 0, math.atan2(dy + ph - 1.35, d), 10, dt)
    if p.control and (p.health or nan) > 0 and not G.cutCam and not ((G.conduct.busy or 0) ~= 0) then
      if (n.burst or nan) > 0 then
        local _t75 = n.gapT - dt
        n.gapT = _t75
        if _t75 <= 0 then
          n.gapT = g.gap
          m.recoil = 1
          n.fightT = math.max(n.fightT, 9)
          n.burst -= 1
          local _t76 = n.burst
          if not (_t76 ~= 0) then
            n.atkCd = g.rest[1] + random() * (g.rest[2] - g.rest[1])
          end
          G.arms:gun(n, self:muzzle(n, g, dx / d, dz / d), g, d)
          self:scatter(n)
        end
      else
        local _t78 = n.atkCd - dt
        n.atkCd = _t78
        if _t78 <= 0 then
          if self:clearLine(n, tgt, d) then
            n.burst = g.burst
            n.gapT = 0
          else
            n.atkCd = 0.25
          end
        end
      end
    end
    local sp = if d > hi then 2.4 else if d < lo then -2 else 0
    if not (sp and sp ~= 0) then
      return 0
    end
    if sp > 0 then
      return self:navTo(n, tgt, sp, dt)
    end
    local a = { x = n.pos.x + dx / d * sp * (dt or nan), z = n.pos.z + dz / d * sp * (dt or nan) }
    G.physics:resolveCircle(a, 0.28, n.pos.y + 0.45, n.pos.y + 1.7)
    n.pos.x = a.x
    n.pos.z = a.z
    self:settle(n, n.pos.y, dt)
    return 1.6
  end
  NPCs.calm = function(self, n)
    n.pack = false
    n.began = false
    n.way = nil
    n.ring = 0
    n.model.arm = if T(n.def.look.arm) then n.def.look.arm else nil
    for _, k in { "aim", "armed" } do
      n.model:set(k, false)
    end
    n.state = "idle"
    n.goalKey = ""
    n.path = nil
    n.model:set("guard", false)
    n.hitPending = 0
  end
  NPCs.knock = function(self, n, dx, dz, force, cause)
    if n:get_spared() or n.def.spell then
      return
    end
    if n == self.follower then
      self:unfollow()
    end
    n:releaseSeat()
    n:setPose(nil)
    self.skits:untrip(n)
    local chasing = n.state == "chase"
    n.downChase = chasing
    for _, k in { "guard", "armed", "aim" } do
      n.model:set(k, false)
    end
    n.model.arm = if T(n.def.look.arm) then n.def.look.arm else nil
    n.hitPending = 0
    n.swingT = 0
    n.model.punch = nil
    n.model:set("rope", false)
    n.burst = 0
    n.state = "fall"
    n.fallT = if n.def.up ~= nil then n.def.up else if n.def.boss then 2.6 else if chasing then 7 else if cause == "vehicle" then 4 else 2.4
    n.knockV = THREE.Vector3.new(dx * force, 0, dz * force)
    n.model:set("fall", true)
    n.heading = math.atan2(-dx, -dz)
    n.path = nil
    if cause == "vehicle" then
      G.audio:blow("kick", 1, n.pos)
      G.audio:ouch(n, true)
    end
    G.audio:thud(n.pos)
    local isStaff_ = R.includes(STAFF, n.type)
    n:sayRandom(if isStaff_ then "staffHit" else if cause == "vehicle" then "scared" else "angry")
    n.shoved += 1
    if cause == "vehicle" then
      if (G.conduct or 0) ~= 0 then
        G.conduct:report("hit", n.pos, if isStaff_ then { seen = n } else { victim = n })
      end
    end
  end
  NPCs.blast = function(self, at, reach, mine)
    local cries = 3
    for _, n in iter(self.list) do
      if not n.present or (n.out or 0) ~= 0 or math.abs(n.pos.y - at.y) > 3 then
        continue
      end
      local dx = n.pos.x - at.x
      local dz = n.pos.z - at.z
      local _t79 = hypot(dx, dz)
      local d = if (_t79 or 0) ~= 0 then _t79 else 0.01
      local k = 1 - d / reach
      if k <= 0 then
        local _t81 = d < 26
        if _t81 then
          local _t80 = cries
          cries = _t80 - 1
          _t81 = _t80 > 0
        end
        if _t81 and R.includes(({ "idle", "walk", "pause" }), n.state) then
          n:say(pickOne(nil, { "ระเบิด!!", "ว้ากกก! รถระเบิด!", "หนีเร็ว!" }), 2.2)
        end
        continue
      end
      if n.def.spell then
        if mine then
          G.activities.mage:cast()
        end
        continue
      end
      if n == G.delivery.n then
        G.delivery:struck()
      end
      if n.state ~= "fall" then
        self:knock(n, dx / d, dz / d, 4 + 6 * k, if mine then "vehicle" else "blast")
      end
      n.fly = 2.4 + 3.4 * k
      n.spin = (if random() < 0.5 then -1 else 1) * 4 * k
      if self:hurt(n, k * 1.5 * math.max(LIFE, if (n.def.life or 0) ~= 0 then n.def.life else LIFE)) then
        self:finish(n)
      elseif mine then
        self:resent(n)
      end
    end
  end
  NPCs.hitAt = function(self, x, z, r, vx, vz, speed, byPlayer, weight, y)
    if weight == nil then
      weight = 1
    end
    if y == nil then
      y = G.player.pos.y
    end
    if speed < 2.5 then
      return 0
    end
    local hits = 0
    for _, n in iter(self.list) do
      if not n.present or n.state == "fall" or n:get_spared() then
        continue
      end
      local d = hypot(n.pos.x - x, n.pos.z - z)
      if d < r + 0.3 and math.abs(n.pos.y - y) < 2 then
        if n.def.spell then
          if byPlayer then
            G.activities.mage:cast()
            return hits
          end
          continue
        end
        if n.ghost and not byPlayer then
          continue
        end
        local _t82 = hypot(vx, vz)
        local l = if (_t82 or 0) ~= 0 then _t82 else 1
        if byPlayer and speed < 4.5 then
          local sx = -vz / l
          local sz = vx / l
          local sg = if (n.pos.x - x) * sx + (n.pos.z - z) * sz < 0 then -1 else 1
          local m = r + 0.35 - d
          n.pos.x += sx * sg * m
          n.pos.z += sz * sg * m
          if G.time - (n.nudgeT or -99) > 5 then
            n.nudgeT = G.time
            n:sayRandom("scared")
          end
          continue
        end
        if byPlayer then
          hits += 1
          if n == G.delivery.n then
            G.delivery:struck()
          end
          self:rally(n)
          local share = math.pow(clamp(nil, (speed * weight - 2.5) / 10.5, 0, 1.2), 1.4)
          self:knock(n, vx / l, vz / l, math.min(11, speed * 0.62), "vehicle")
          if speed > 7 then
            n.fly = clamp(nil, speed * 0.26, 2, 5.5)
            n.spin = (if random() < 0.5 then -1 else 1) * math.min(6, speed * 0.3)
          end
          if self:hurt(n, share * (if n.def.boss then 10 else math.max(LIFE, if (n.def.life or 0) ~= 0 then n.def.life else LIFE))) then
            self:finish(n)
          else
            self:resent(n)
          end
        else
          n.state = "fall"
          n.fallT = if n.def.up ~= nil then n.def.up else 2
          n.knockV = THREE.Vector3.new(vx / l * 3, 0, vz / l * 3)
          n.model:set("fall", true)
          G.audio:blow("kick", 1, n.pos)
          G.audio:ouch(n, true)
        end
      end
    end
    return hits
  end
  NPCs.pushPlayer = function(self, pos, r)
    for _, n in iter(self.list) do
      if not n.present or n.state == "fall" then
        continue
      end
      local dx = pos.x - n.pos.x
      local dz = pos.z - n.pos.z
      if math.abs(dx) > 1 or math.abs(dz) > 1 or math.abs(n.pos.y - G.player.pos.y) > 1.2 then
        continue
      end
      local d = hypot(dx, dz)
      local min = (r or nan) + 0.26
      if d < min and d > 0.0001 then
        local push = min - d
        if n.def.bumps and R.includes(({ "walk", "idle", "pause" }), n.state) and not ((G.conduct.stars or 0) ~= 0) then
          self:bump(n, -(G.player.vel.x * dx + G.player.vel.z * dz) / d)
        end
        if n.state == "follow" then
          n.pos.x -= (dx + dz * 0.6) / d * push
          n.pos.z -= (dz - dx * 0.6) / d * push
          G.physics:resolveCircle(n.pos, 0.25, n.pos.y + 0.45, n.pos.y + 1.7)
          continue
        end
        if n.state == "walk" or n.state == "idle" or n.state == "pause" then
          pos.x += dx / d * push * 0.6
          pos.z += dz / d * push * 0.6
          n.pos.x -= dx / d * push * 0.4
          n.pos.z -= dz / d * push * 0.4
        elseif n.state == "brawl" or n.state == "chase" then
          local x = n.pos.x
          local z = n.pos.z
          n.pos.x -= dx / d * push * 0.55
          n.pos.z -= dz / d * push * 0.55
          G.physics:resolveCircle(n.pos, 0.25, n.pos.y + 0.45, n.pos.y + 1.7)
          local left = math.max(0, push - hypot(n.pos.x - x, n.pos.z - z))
          pos.x += dx / d * left
          pos.z += dz / d * left
        else
          pos.x += dx / d * push
          pos.z += dz / d * push
        end
      end
    end
  end
  NPCs.bump = function(self, n, speed)
    local t = G.time
    local apart = t - (n.touchT or -99)
    n.touchT = t
    if (speed or nan) < 0.5 or (apart < 0.5 and t - (n.bumpT or -99) < 1.8) or t - (n.bumpT or -99) < 0.7 then
      return
    end
    if n.moodDay ~= G.clock.day then
      n.moodDay = G.clock.day
      n.mood = n.def.bumps[1] + math.floor(random() * (n.def.bumps[2] - n.def.bumps[1] + 1))
      n.bumped = 0
    end
    if t - (n.bumpT or -99) > 90 then
      n.bumped = 0
    end
    n.bumpT = t
    n.bumped += 1
    local words = BUMPED[ix(n.id)]
    local last = (n.bumped or nan) >= (n.mood or nan)
    local text = pickOne(nil, if last then words[len(words)] else words[math.min(n.bumped - 1, len(words) - 2) + 1])
    n:say(text, 2.2)
    G.hud:subtitle(n.name, text, 2.2)
    if last then
      n.bumped = 0
      if G.talk.n == n then
        G.talk:drop()
      end
      self:provoke(n, 0.35)
    elseif n.state ~= "pause" then
      n.state = "pause"
      n.waitT = 1
      n.path = nil
      n.heading = math.atan2(G.player.pos.x - n.pos.x, G.player.pos.z - n.pos.z)
    end
  end
  NPCs.looksOut = function(self, n) return n.state ~= "fall" and not ((n.out or 0) ~= 0) and R.includes(({ "teacher", "discipline", "guard" }), n.type) end
  NPCs.townsfolk = function(self, x, y, z, but, far)
    if far == nil then
      far = 30
    end
    return R.sort(R.filter(self.list, function(_, n)
      if n == but or (n.out or 0) ~= 0 or not R.includes(({ "villager", "shopkeeper", "vendor", "warden" }), n.type) then
        return false
      end
      local v = if T(n.def.rides) and not n.present then n.def.rides else nil
      local q = if T(v) then v.pos else n.pos
      if if T(v) then not (v.rider == n and v.ai and T(v.riderModel) and T(v.riderModel.mesh.visible) and T(v.group.visible)) else not n.present or n.state == "fall" then
        return false
      end
      return hypot(q.x - x, q.z - z) < far and math.abs(q.y - y) < 4 and G.physics:lineOfSight(q.x, q.y + 1.5, q.z, x, y + 1.2, z)
    end), function(_, a, b)
      local _t83 = R.num(b.present) - R.num(a.present)
      return if (_t83 or 0) ~= 0 then _t83 else a.pos:distanceToSquared(G.player.pos) - b.pos:distanceToSquared(G.player.pos)
    end)
  end
  NPCs.witnesses = function(self, x, y, z, maxDist, loud)
    if maxDist == nil then
      maxDist = 26
    end
    if loud == nil then
      loud = false
    end
    local out = {}
    for _, n in iter(self.list) do
      if not n.present or not self:looksOut(n) then
        continue
      end
      local dx = x - n.pos.x
      local dz = z - n.pos.z
      local d = hypot(dx, dz)
      if d > maxDist or math.abs(y - n.pos.y) > 3 then
        continue
      end
      if d > 3 and not loud then
        local fx = math.sin(n.heading)
        local fz = math.cos(n.heading)
        if (dx * fx + dz * fz) / d < (if n.type == "guard" then 0.34 else -0.17) then
          continue
        end
      end
      if not G.physics:lineOfSight(n.pos.x, n.pos.y + 1.55, n.pos.z, x, y + 1.2, z) then
        continue
      end
      table.insert(out, n)
    end
    return out
  end
  NPCs.script = function(self, n, on)
    self:take(n, false)
    if n == self.follower then
      self:unfollow()
    end
    n.scripted = on
    if on then
      n.state = "idle"
      n.path = nil
    else
      n.goalKey = ""
    end
  end
  NPCs.walkTo = function(self, n, x, y, z, h, run)
    if h == nil then
      h = nil
    end
    if run == nil then
      run = false
    end
    self:take(n, false)
    n.scripted = true
    n.goal = { key = "script" .. S(random()), type = "spot", x = x, y = y, z = z, h = h, run = run }
    n.goalKey = n.goal.key
    n:releaseSeat()
    n:setPose(nil)
    if not n.present then
      n:appear(x, y, z)
    end
    self:requestPath(n)
  end
  NPCs.speechList = function(self) return R.filter(self:get_around(), function(_, n) return n.present and n.speech end) end
  NPCs.get_around = function(self) return if G.online and len(G.online.list) ~= 0 then R.join_(true, self.list, true, G.online:get_targets()) else self.list end
  NPCs.speaker = function(self, name)
    local best = nil
    local bd = 16
    for _, n in iter(self.list) do
      if (n.name == name or n.nick == name) and n.present then
        local d = n.pos:distanceTo(G.player.pos)
        if (d or nan) < bd then
          bd = d
          best = n
        end
      end
    end
    return best
  end
  E.NPCs = NPCs
  EVADE = 0.3
  DODGED = { "ช้าไป!", "วืด!", "หลบทัน!", "มองออกหมดแล้ว!" }
  BLOCKED = { "กันได้!", "แค่นี้หรือ!", "หมัดเบาจังหู!", "ไม่เข้าหรอก!" }
  RAMMED = { "ขับรถประสาไหร! ลงมานี่!", "ชนแล้วจะหนีหรือ!", "เจ็บนะหู! มาเคลียร์กันก่อน!", "ลงจากรถมาเลย!", "ไม่เห็นคนเดินอยู่หรือ!", "วันนี้ไม่จบแน่!" }
  CLOSE = 0.7
  RALLY = { "เฮ้ย! ทำเพื่อนเราทำไม!", "มาช่วยกันเร็ว!", "รุมมันเลย!", "แตะเพื่อนเรา ก็เท่ากับแตะเรา!", "อย่ามายุ่งกับพวกเรา!" }
  PATROL_A = { "gateIn", "drive32", "drive0", "court", "pz30,-16", "pz2,-28", "flag", "pz-26,6", "westwalk", "pz2,6", "pz30,6", "drive-16", "drive-32", "lane1", "drive-32", "pz42,-28", "pz16,-16" }
  ROAM = { { "pz2,-28", "pz30,-16", "court", "pz30,6", "flag", "pz-26,6", "pz2,6", "drive0", "drive32", "drive0", "pz16,-16", "westwalk" }, { "pz-26,6", "westwalk", "flag", "pz2,-28", "pz16,-16", "drive-16", "drive-32", "lane1", "drive-32", "court", "pz2,6" } }
  PATROL_COURT = { "pz30,6", "court", "pz30,-16", "pz16,-16", "pz2,6" }
  TRACK_ROUTE = R.map(({ 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0 }), function(_, i) return "track" .. S(i) end)
  E.TRACK_ROUTE = TRACK_ROUTE
end
