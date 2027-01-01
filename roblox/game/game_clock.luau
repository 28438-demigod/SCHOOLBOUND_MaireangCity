-- Made from the web game's src/game/clock.js by roblox/tools/build.mjs. Change that file, not this one.
--!nocheck
--!nolint
return function(R, M, W)
local E = M["game/clock"]
local len, ix, T, S, add, iter, nan = R.len, R.ix, R.T, R.S, R.add, R.iter, 0 / 0
local function round(x) return math.floor(x + 0.5) end
local function trunc(x) return x < 0 and math.ceil(x) or math.floor(x) end
local function hypot(a, b) return math.sqrt(a * a + b * b) end
local random = R.random
  local G = M["core/game"].G
  local fmtTime = M["core/util"].fmtTime
  local DAYS = { "จันทร์", "อังคาร", "พุธ", "พฤหัสบดี", "ศุกร์", "เสาร์", "อาทิตย์" }
  E.DAYS = DAYS
  local DAY_COLORS = { "#ffd21f", "#ff7eb6", "#3cba54", "#ff8c1a", "#4aa3ff", "#9b59b6", "#e74c3c" }
  E.DAY_COLORS = DAY_COLORS
  local SCHEDULE = R.filter(({ { id = "night", name = "กลางคืน", start = 0, ["end"] = 360 }, { id = "dawn", name = "เช้ามืด", start = 360, ["end"] = 420 }, { id = "morning", name = "ก่อนเข้าแถว", start = 420, ["end"] = 465 }, { id = "assembly", name = "เข้าแถวเคารพธงชาติ", start = 465, ["end"] = 500 }, { id = "homeroom", name = "โฮมรูม", start = 500, ["end"] = 500 }, { id = "p1", name = "คาบ 1", start = 500, ["end"] = 550, period = 1 }, { id = "p2", name = "คาบ 2", start = 550, ["end"] = 600, period = 2 }, { id = "break", name = "พัก 10 นาที", start = 600, ["end"] = 610 }, { id = "p3", name = "คาบ 3", start = 610, ["end"] = 660, period = 3 }, { id = "p4", name = "คาบ 4", start = 660, ["end"] = 710, period = 4 }, { id = "lunch", name = "พักกลางวัน", start = 710, ["end"] = 770 }, { id = "p5", name = "คาบ 5", start = 770, ["end"] = 820, period = 5 }, { id = "p6", name = "คาบ 6", start = 820, ["end"] = 870, period = 6 }, { id = "p7", name = "คาบ 7", start = 870, ["end"] = 920, period = 7 }, { id = "after", name = "หลังเลิกเรียน", start = 920, ["end"] = 1050 }, { id = "evening", name = "ตอนเย็น", start = 1050, ["end"] = 1200 }, { id = "late", name = "กลางคืน", start = 1200, ["end"] = 1440 } }), function(_, p) return (p["end"] or nan) > (p.start or nan) end)
  E.SCHEDULE = SCHEDULE
  local TIMETABLE = { { "คณิตศาสตร์", "ภาษาไทย", "เคมี", false, "สังคมศึกษา", "พลศึกษา", false }, { "ภาษาอังกฤษ", false, "ประวัติศาสตร์", "ชีววิทยา", "คอมพิวเตอร์", false, "แนะแนว" }, { "เคมี", "ฟิสิกส์", "ภาษาไทย", false, "การงานอาชีพ", false, "ลูกเสือ/รด." }, { "ภาษาไทย", false, "คณิตศาสตร์", "สุขศึกษา", "ดนตรี", false, "กิจกรรม 3R" }, { "คณิตศาสตร์", false, "ภาษาอังกฤษ", "ศิลปะ", false, "พลศึกษา", "พัฒนาผู้เรียน" } }
  E.TIMETABLE = TIMETABLE
  local SUBJECT_ROOM = R.ord({
    ["เคมี"] = "lab",
    ["ชีววิทยา"] = "biolab",
    ["ฟิสิกส์"] = "physics",
    ["ภาษาอังกฤษ"] = "eng1",
    ["คอมพิวเตอร์"] = "computer",
    ["ดนตรี"] = "music",
    ["พลศึกษา"] = "field",
    ["ลูกเสือ/รด."] = "field",
    ["การงานอาชีพ"] = "home-ec",
    ["กิจกรรม 3R"] = "recycle",
    ["คณิตศาสตร์"] = "math3",
    ["ภาษาไทย"] = "thai1",
    ["สังคมศึกษา"] = "social2",
    ["ประวัติศาสตร์"] = "social2",
    ["ศิลปะ"] = "art",
    ["สุขศึกษา"] = "health"
  }, "เคมี|ชีววิทยา|ฟิสิกส์|ภาษาอังกฤษ|คอมพิวเตอร์|ดนตรี|พลศึกษา|ลูกเสือ/รด.|การงานอาชีพ|กิจกรรม 3R|คณิตศาสตร์|ภาษาไทย|สังคมศึกษา|ประวัติศาสตร์|ศิลปะ|สุขศึกษา")
  E.SUBJECT_ROOM = SUBJECT_ROOM
  local UPPER = R.ord({
    ["4/1"] = { line = 6 },
    ["4/2"] = { line = 7, day = 2, turn = 0 },
    ["4/3"] = { line = 7, day = 3, turn = 0 },
    ["5/1"] = { line = 8, day = 1, turn = 2 },
    ["5/2"] = { line = 9, day = 2, turn = 4 },
    ["5/3"] = { line = 8, day = 3, turn = 4 },
    ["6/1"] = { line = 10, day = 4, turn = 1 },
    ["6/2"] = { line = 11, day = 1, turn = 4 },
    ["6/3"] = { line = 11, day = 4, turn = 5 }
  }, "4/1|4/2|4/3|5/1|5/2|5/3|6/1|6/2|6/3")
  local UPPER_ROOMS = R.O_keys(UPPER)
  E.UPPER_ROOMS = UPPER_ROOMS
  local YEAR_ROOM = R.ord({
    [5] = { ["คณิตศาสตร์"] = "math1", ["ภาษาไทย"] = "thai2", ["ภาษาอังกฤษ"] = "eng4" },
    [6] = { ["คณิตศาสตร์"] = "math2", ["ภาษาไทย"] = "thai3", ["ภาษาอังกฤษ"] = "eng3" },
    [7] = { ["คณิตศาสตร์"] = "math1", ["ภาษาไทย"] = "thai3", ["ภาษาอังกฤษ"] = "eng4" }
  }, "4|5|6")
  local function myClass(_) return if T(G.state) and T(UPPER[ix(G.state.cls)]) then G.state.cls else "4/1" end
  E.myClass = myClass
  local function myLine(_) return UPPER[ix(myClass(nil))].line end
  E.myLine = myLine
  local function subjectOf(self, cls, dow, period)
    local u = UPPER[ix(cls)]
    return TIMETABLE[math.fmod(dow + (if (u.day or 0) ~= 0 then u.day else 0), 5) + 1][math.fmod(period - 1 + (if (u.turn or 0) ~= 0 then u.turn else 0), 7) + 1]
  end
  E.subjectOf = subjectOf
  local function roomOf(self, cls, subj)
    local _t5
    if not (subj and subj ~= "") then
      _t5 = nil
    else
      local _t4
      if cls == "4/1" then
        local _t1 = SUBJECT_ROOM[subj]
        _t4 = if T(_t1) then _t1 else "m41"
      else
        local _t2 = YEAR_ROOM[R.num(R.index(cls, 0)) + 1][subj]
        local _t3 = if T(_t2) then _t2 else SUBJECT_ROOM[subj]
        _t4 = if T(_t3) then _t3 else "library"
      end
      _t5 = _t4
    end
    return _t5
  end
  E.roomOf = roomOf
  local SCHOOL_DAY = { 450, 1000 }
  E.SCHOOL_DAY = SCHOOL_DAY
  local PACE = 0.25
  local SINCE = 1798761600
  local function shared(self, t)
    local s = math.max(0, t - SINCE)
    local long = (SCHOOL_DAY[2] - SCHOOL_DAY[1]) / PACE
    local k = math.floor(s / long)
    return math.floor(k / 5) * 7 + math.fmod(k, 5), SCHOOL_DAY[1] + (s - k * long) * PACE
  end
  E.shared = shared
  local Clock = R.class("Clock")
  Clock.constructor = function(self, state)
    self.net = nil
    self.always = false
    self.minute = state.minute or 435
    self.day = state.day or 0
    self.scale = 0.5
    self.frozen = false
    self.last = self:phase()
    self.lastMinute = math.floor(self.minute)
  end
  Clock.get_dow = function(self) return self.day % 7 end
  Clock.get_weekend = function(self) return (self:get_dow() or nan) >= 5 end
  Clock.get_dayName = function(self) return DAYS[ix(self:get_dow())] end
  Clock.get_hhmm = function(self) return fmtTime(nil, self.minute) end
  Clock.phase = function(self, min)
    if min == nil then
      min = self.minute
    end
    local m = math.fmod(math.fmod(min, 1440) + 1440, 1440)
    if self.weekend and m >= 420 and m < 1050 then
      return { id = "weekend", name = "วันหยุด", start = 420, ["end"] = 1050 }
    end
    return R.find(SCHEDULE, function(_, p) return m >= (p.start or nan) and m < (p["end"] or nan) end) or SCHEDULE[1]
  end
  Clock.isSchoolTime = function(self)
    local p = self:phase()
    return not not ((p.period or 0) ~= 0) or p.id == "assembly" or p.id == "homeroom"
  end
  Clock.inClass = function(self) return not not ((self:phase().period or 0) ~= 0) end
  Clock.subject = function(self, period, cls)
    if period == nil then
      period = self:phase().period
    end
    if cls == nil then
      cls = myClass(nil)
    end
    if not T(period) or self.weekend then
      return nil
    end
    return subjectOf(nil, cls, self:get_dow(), period)
  end
  Clock.free = function(self, period)
    if period == nil then
      period = self:phase().period
    end
    return not not T(period) and not self.weekend and not T(self:subject(period))
  end
  Clock.subjectRoom = function(self, period, cls)
    if period == nil then
      period = self:phase().period
    end
    if cls == nil then
      cls = myClass(nil)
    end
    return roomOf(nil, cls, self:subject(period, cls))
  end
  Clock.get_over = function(self) return self.always and (self.weekend or (self.minute or nan) < (SCHOOL_DAY[1] or nan) or (self.minute or nan) >= (SCHOOL_DAY[2] or nan)) end
  Clock.toMorning = function(self)
    if T(self.net) then
      return
    end
    local before = self.minute
    local day0 = self.day
    if (self.minute or nan) >= (SCHOOL_DAY[1] or nan) then
      self.day += 1
    end
    while self.weekend do
      self.day += 1
    end
    self.minute = SCHOOL_DAY[1]
    self.last = self:phase()
    self.lastMinute = self.minute
    G:emit("timeSkip", before, self.minute)
    if self.day ~= day0 then
      G:emit("newDay", self.day)
    end
  end
  Clock.skipTo = function(self, min, nextDay)
    if nextDay == nil then
      nextDay = false
    end
    if T(self.net) then
      return
    end
    local before = self.minute
    local day0 = self.day
    if nextDay or min <= (self.minute or nan) then
      self.day += 1
    end
    self.minute = min
    self.last = self:phase()
    self.lastMinute = math.floor(min)
    G:emit("timeSkip", before, min)
    if self.day ~= day0 then
      G:emit("newDay", self.day)
    end
  end
  Clock.advance = function(self, minutes)
    if T(self.net) then
      return
    end
    local m = self.minute + R.num(minutes)
    local day0 = self.day
    while m >= 1440 do
      m -= 1440
      self.day += 1
    end
    self.minute = m
    self.last = self:phase()
    self.lastMinute = math.floor(m)
    G:emit("timeSkip")
    if self.day ~= day0 then
      G:emit("newDay", self.day)
    end
  end
  Clock.follow = function(self, net)
    self.net = net
    self.always = true
    self.day, self.minute = shared(nil, net(nil))
    self.last = self:phase()
    self.lastMinute = math.floor(self.minute)
  end
  Clock.update = function(self, dt)
    if self.frozen then
      return
    end
    if T(self.net) then
      local day, min = shared(nil, self:net())
      local was = self.day
      local gone = min - self.minute
      self.day = day
      self.minute = min
      if day ~= was or gone > 15 or gone < -15 then
        self.last = self:phase()
        self.lastMinute = math.floor(min)
        G:emit("timeSkip")
        if day ~= was then
          G:emit("newDay", day)
        end
        return
      end
    else
      if self.over then
        return
      end
      self.minute += (dt or nan) * self.scale
      if (self.minute or nan) >= 1440 then
        self.minute -= 1440
        self.day += 1
        G:emit("newDay", self.day)
      end
    end
    local mi = math.floor(self.minute)
    if mi ~= self.lastMinute then
      self.lastMinute = mi
      G:emit("minute", mi)
    end
    local p = self:phase()
    if p.id ~= self.last.id then
      local prev = self.last
      self.last = p
      G:emit("phase", p, prev)
      if not self.weekend and R.includes(({ "assembly", "p1", "p2", "break", "p3", "p4", "lunch", "p5", "p6", "p7", "after" }), p.id) then
        G:emit("bell", p)
      end
    end
  end
  R.getters(Clock, { "weekend", "over" })
  E.Clock = Clock
end
