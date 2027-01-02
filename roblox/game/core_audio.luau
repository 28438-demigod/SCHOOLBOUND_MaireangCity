-- Made from the web game's src/core/audio.js by roblox/tools/build.mjs. Change that file, not this one.
--!nocheck
--!nolint
return function(R, M, W)
local E = M["core/audio"]
local len, ix, T, S, add, iter, nan = R.len, R.ix, R.T, R.S, R.add, R.iter, 0 / 0
local function round(x) return math.floor(x + 0.5) end
local function trunc(x) return x < 0 and math.ceil(x) or math.floor(x) end
local function hypot(a, b) return math.sqrt(a * a + b * b) end
local random = R.random
  local G = M["core/game"].G
  local clamp = M["core/util"].clamp
  local lerp = M["core/util"].lerp
  local rng = M["core/util"].rng
  local BANK = M["lib/sounds"].default
  local PACKS = M["lib/sounds"].default
  local PAD = 0.12
  local MOST = 26
  local VOICES = R.ord({
    bike = { two = true, loops = { "bike_idle", "bike_lo", "bike_mid", "bike_hi" }, idle = 16, top = 78, gears = { 0.24, 0.45, 0.72, 1.1 }, vol = 0.42, start = "bike_start" },
    tuned = { two = true, loops = { "bike_idle", "bike_lo", "bike_mid", "bike_top" }, idle = 18, top = 96, gears = { 0.22, 0.42, 0.68, 1.1 }, vol = 0.58, start = "bike_start" },
    crystal = {
    two = true,
    loops = { "crystal_idle", "crystal_lo", "crystal_mid", "crystal_hi" },
    shut = "crystal_off",
    idle = 23,
    top = 142,
    gears = { 0.26, 0.47, 0.72, 1.1 },
    vol = 0.6,
    start = "crystal_start",
    wait = 1.55
  },
    filano = {
    two = true,
    loops = { "scoot_idle", "scoot_run" },
    idle = 14,
    top = 56,
    cvt = 0.55,
    vol = 0.4,
    start = "bike_start",
    eq = { { "lowpass", 1500, 0.6 }, { "peaking", 230, 1.2, 4 } }
  },
    giorno = {
    two = true,
    loops = { "scoot_idle", "scoot_run" },
    idle = 17,
    top = 72,
    cvt = 0.62,
    vol = 0.38,
    start = "bike_start",
    startRate = 1.12,
    eq = { { "highpass", 130, 0.7 }, { "peaking", 900, 1.1, 7 } }
  },
    honda = {
    loops = { "civic_idle", "civic_lo", "civic_mid", "civic_hi" },
    idle = 25,
    top = 172,
    gears = { 0.17, 0.31, 0.49, 0.72, 1.32 },
    vol = 1,
    air = { 1500, 7000 },
    start = "car_start",
    startRate = 1.06
  },
    car = {
    loops = { "car_idle", "car_lo", "car_mid", "car_hi" },
    idle = 23,
    top = 136,
    gears = { 0.19, 0.35, 0.55, 0.78, 1.36 },
    vol = 1,
    air = { 1300, 5600 },
    start = "car_start",
    startRate = 0.96
  },
    old = {
    loops = { "old_idle", "old_lo", "old_run" },
    idle = 20,
    top = 92,
    gears = { 0.24, 0.44, 0.7, 1.2 },
    vol = 0.95,
    air = { 1400, 6000 },
    start = "car_start",
    startRate = 0.82,
    wait = 1.1
  },
    diesel = { loops = { "turbo_idle", "turbo_lo", "turbo_run" }, idle = 23, top = 80, gears = { 0.16, 0.3, 0.48, 0.7, 1.25 }, vol = 1, air = { 1400, 6000 }, start = "diesel_start" },
    hammer = { loops = { "hammer_idle", "hammer_run" }, idle = 20, top = 66, gears = { 0.18, 0.36, 0.6, 0.84, 1.2 }, vol = 1, air = { 1400, 6000 }, start = "diesel_start", startRate = 0.94 },
    farm = {
    loops = { "hammer_idle", "hammer_run" },
    idle = 17,
    top = 58,
    gears = { 0.22, 0.44, 0.72, 1.1 },
    vol = 1.05,
    air = { 1700, 8000 },
    start = "diesel_start",
    startRate = 0.82,
    wait = 1,
    eq = { { "peaking", 300, 0.9, 4 } }
  },
    van = {
    loops = { "turbo_idle", "turbo_lo", "turbo_run" },
    idle = 21,
    top = 70,
    gears = { 0.18, 0.36, 0.6, 0.84, 1.2 },
    vol = 1.05,
    air = { 1000, 3200 },
    start = "diesel_start",
    startRate = 0.94,
    eq = { { "lowshelf", 170, 0.7, 2 } }
  },
    lorry = {
    loops = { "hammer_idle", "hammer_run" },
    idle = 13,
    top = 46,
    gears = { 0.14, 0.28, 0.44, 0.62, 0.82, 1.1 },
    vol = 1.15,
    air = { 1100, 3800 },
    start = "diesel_start",
    startRate = 0.7,
    eq = { { "lowshelf", 160, 0.7, 4 } }
  },
    kapo = { loops = { "kapo_idle", "kapo_lo", "kapo_run" }, idle = 16, top = 70, gears = { 0.24, 0.46, 0.74, 1.15 }, vol = 0.95, air = { 1400, 6000 }, start = "car_start", startRate = 1.2 },
    boost = {
    loops = { "turbo_idle", "turbo_lo", "turbo_run" },
    idle = 24,
    top = 118,
    gears = { 0.13, 0.25, 0.4, 0.58, 0.8, 1.12 },
    vol = 1.2,
    air = { 2200, 9500 },
    start = "diesel_start",
    startRate = 1.08,
    valve = 0.3,
    eq = { { "lowshelf", 150, 0.7, 4 }, { "peaking", 420, 0.8, 3 } }
  },
    racer = {
    loops = { "pipe_idle", "pipe_lo", "pipe_mid", "pipe_hi" },
    idle = 21,
    top = 168,
    gears = { 0.19, 0.35, 0.55, 0.78, 1.14 },
    vol = 1.15,
    air = { 1900, 9000 },
    start = "car_start",
    startRate = 0.86,
    pops = 0.55,
    valve = 0.3
  },
    harley = {
    two = true,
    loops = { "bike_idle", "bike_lo", "bike_mid" },
    idle = 9,
    top = 44,
    gears = { 0.2, 0.4, 0.66, 1.15 },
    vol = 0.66,
    start = "bike_start",
    startRate = 0.7,
    eq = { { "lowshelf", 180, 0.7, 7 }, { "lowpass", 2600, 0.6 } }
  },
    hog = {
    two = true,
    loops = { "bike_idle", "bike_lo", "bike_mid" },
    idle = 9,
    top = 46,
    gears = { 0.2, 0.4, 0.66, 1.15 },
    vol = 0.85,
    start = "bike_start",
    startRate = 0.7,
    eq = { { "lowshelf", 200, 0.7, 9 }, { "peaking", 700, 0.9, 4 } }
  },
    boxer = {
    loops = { "civic_idle", "civic_lo", "civic_mid", "civic_hi" },
    idle = 22,
    top = 158,
    gears = { 0.16, 0.29, 0.45, 0.64, 0.84, 1.2 },
    vol = 1.1,
    air = { 1800, 8500 },
    start = "car_start",
    startRate = 0.92,
    eq = { { "lowshelf", 200, 0.7, 4 }, { "peaking", 900, 0.9, 4 } }
  },
    sport = {
    loops = { "civic_idle", "civic_lo", "civic_mid", "civic_hi" },
    idle = 23,
    top = 160,
    gears = { 0.18, 0.33, 0.52, 0.75, 1.25 },
    vol = 1.1,
    air = { 1900, 8500 },
    start = "car_start",
    startRate = 0.95,
    pops = 0.25,
    valve = 0.12,
    eq = { { "lowshelf", 180, 0.7, 5 } }
  }
  }, "bike|tuned|crystal|filano|giorno|honda|car|old|diesel|hammer|farm|van|lorry|kapo|boost|racer|harley|hog|boxer|sport")
  for _, V in R.O_values(VOICES) do
    V.loops = R.filter(V.loops, function(_, n) return BANK[ix(n)] end)
  end
  local Audio = R.class("Audio")
  Audio.constructor = function(self)
    self.ctx = nil
    self.master = nil
    self.vol = { master = 0.8, sfx = 0.9, music = 0.45, ambient = 0.6 }
    self.engines = R.Map.new()
    self.music = nil
    self.ambient = nil
    self.smp = R.Map.new()
    self.raw = {}
    self.gone = R.Set.new()
    self.last = {}
    self.live = 0
    self.ear = { x = 0, y = 0, z = 0, rx = 1, rz = 0 }
    local OC = if T(W.window.OfflineAudioContext) then W.window.OfflineAudioContext else W.window.webkitOfflineAudioContext
    local _t1, _t2, _t3 = pcall(function()
      self.dec = if T(OC) then OC.new(1, 1, 44100) else nil
    end)
    if not _t1 then
      local _ = _t2
      self.dec = nil
    end
    self.loading = self:load()
  end
  Audio.get_ambVol = function(self) return self.vol.ambient * math.min(1, self.vol.sfx / 0.9) end
  Audio.get_t = function(self) return if self.ctx then self.ctx.currentTime else 0 end
  Audio.hear = function(self, x, y, z, yaw)
    local e = self.ear
    e.x = x
    e.y = y
    e.z = z
    e.rx = -math.cos(yaw)
    e.rz = math.sin(yaw)
  end
  Audio.from = function(self, at, near, far)
    if near == nil then
      near = 4
    end
    if far == nil then
      far = 45
    end
    local e = self.ear
    local dx = at.x - e.x
    local dz = at.z - e.z
    local d = R.hypot(dx, (at.y or e.y) - e.y, dz)
    return { if d >= far then 0 else if d <= near then 1 else near / d * (1 - (d - near) / (far - near)), clamp(nil, (dx * e.rx + dz * e.rz) / math.max(d, 2.5), -1, 1) * 0.8 }
  end
  Audio.step = function(self, surface, vol, wet)
    if surface == nil then
      surface = "concrete"
    end
    if vol == nil then
      vol = 1
    end
    if wet == nil then
      wet = false
    end
    local _t4 = ({ concrete = "step_concrete", grass = "step_grass", tile = "step_tile", track = "step_track" })[ix(surface)]
    local n = if T(_t4) then _t4 else "step_tile"
    if T(self:play(n, 0.2 * R.num(vol), { vary = 0.08 })) then
      if wet then
        self:play("step_wet", 0.11 * R.num(vol), { vary = 0.1 })
      end
      return
    end
    local _t5 = ({ concrete = 900, grass = 500, tile = 1400, wood = 600, metal = 2000, track = 700 })[ix(surface)]
    local f = if T(_t5) then _t5 else 900
    self:noise(0.08, { vol = 0.12 * R.num(vol), freq = f * (0.85 + random() * 0.3), q = 1.2 })
    self:tone(90 + random() * 30, 0.06, { vol = 0.08 * R.num(vol), type = "sine" })
  end
  Audio.jump = function(self)
    if not T(self:play("cloth", 0.16, { vary = 0.1 })) then
      self:noise(0.06, { vol = 0.07, freq = 500 })
    end
  end
  Audio.climb = function(self)
    if not T(self:play("cloth", 0.26, { rate = 0.85 })) then
      self:noise(0.1, { vol = 0.12, freq = 900 })
    end
  end
  Audio.land = function(self)
    if T(self:play("land", 0.4)) then
      return
    end
    self:noise(0.15, { vol = 0.25, freq = 400 })
    self:tone(70, 0.12, { vol = 0.2 })
  end
  Audio.click = function(self)
    if not T(self:play("click", 0.24, { vary = 0 })) then
      self:tone(1200, 0.05, { vol = 0.12, type = "square" })
    end
  end
  Audio.move = function(self)
    if not T(self:play("click", 0.12, { rate = 1.25, vary = 0 })) then
      self:tone(700, 0.04, { vol = 0.05, type = "triangle" })
    end
  end
  Audio.select = function(self)
    if T(self:play("select", 0.26, { vary = 0 })) then
      return
    end
    self:tone(880, 0.06, { vol = 0.1, type = "triangle" })
    self:tone(1320, 0.08, { vol = 0.08, type = "triangle", delay = 0.05 })
  end
  Audio.back = function(self)
    if T(self:play("back", 0.24, { vary = 0 })) then
      return
    end
    self:tone(660, 0.06, { vol = 0.1, type = "triangle" })
    self:tone(440, 0.08, { vol = 0.08, type = "triangle", delay = 0.05 })
  end
  Audio.cash = function(self)
    if T(self:play("coins", 0.34)) then
      return
    end
    R.forEach(({ 1568, 2093, 2637 }), function(_, f, i) return self:tone(f, 0.12, { vol = 0.12, type = "square", delay = i * 0.06 }) end)
    self:noise(0.2, { vol = 0.08, freq = 5000, delay = 0.15 })
  end
  Audio.pickup = function(self)
    if T(self:play("pickup", 0.3, { vary = 0.03 })) then
      return
    end
    R.forEach(({ 660, 990, 1320 }), function(_, f, i) return self:tone(f, 0.1, { vol = 0.12, type = "triangle", delay = i * 0.05 }) end)
  end
  Audio.success = function(self)
    if T(self:play("success", 0.42, { vary = 0 })) then
      return
    end
    local notes = { 523, 659, 784, 1047, 784, 1047, 1319 }
    R.forEach(notes, function(_, f, i) return self:tone(f, 0.22, { vol = 0.14, type = "square", delay = i * 0.09 }) end)
    R.forEach(({ 131, 196, 262 }), function(_, f, i) return self:tone(f, 0.6, { vol = 0.12, type = "triangle", delay = i * 0.18 }) end)
  end
  Audio.fail = function(self)
    if T(self:play("fail", 0.42, { vary = 0 })) then
      return
    end
    R.forEach(({ 392, 370, 349, 262 }), function(_, f, i) return self:tone(f, 0.35, { vol = 0.14, type = "sawtooth", delay = i * 0.22 }) end)
  end
  Audio.swing = function(self, vol, stick, at)
    if vol == nil then
      vol = 1
    end
    if stick == nil then
      stick = false
    end
    if at == nil then
      at = nil
    end
    if not T(self:play(if stick then "swing_stick" else "swing", (if stick then 0.3 else 0.2) * vol, { vary = 0.1, at = at, near = 3, far = 16 })) then
      self:noise(0.09, { vol = 0.09 * vol, freq = if stick then 1500 else 1800, q = 0.6 })
    end
  end
  Audio.blow = function(self, kind, vol, at)
    if kind == nil then
      kind = "punch"
    end
    if vol == nil then
      vol = 1
    end
    if at == nil then
      at = nil
    end
    local o = { vary = 0.09, at = at, near = 4, far = 30 }
    local _t6 = ({ stick = "stick", block = "block", kick = "heavy", stomp = "heavy" })[ix(kind)]
    local n = if T(_t6) then _t6 else "punch"
    if T(self:play(n, ({ punch = 0.6, heavy = 0.68, stick = 0.62, block = 0.36 })[ix(n)] * vol, o)) then
      return
    end
    local _t8 = 0.32 * vol
    local _t7 = ({ stick = 620, stomp = 260, block = 700 })[ix(kind)]
    self:noise(0.07, { vol = _t8, freq = if T(_t7) then _t7 else 380, q = 0.8 })
    self:tone(95, 0.09, { vol = 0.25 * vol, slide = -40 })
  end
  Audio.ouch = function(self, n, big)
    if n == nil then
      n = nil
    end
    if big == nil then
      big = false
    end
    local who = if T(n) then n else G.player
    local L = if T(n) then if T(n.def.look) then n.def.look else {} else { female = G.state.look.sex == "f" }
    if not T(big) and G.time - (who.criedT or -9) < 0.45 then
      return
    end
    if not ((who.pitch or 0) ~= 0) then
      local h = 7
      for _, c in iter(if T(n) then n.def.id else "me") do
        h = math.fmod(h * 31 + R.charCodeAt(c, 0), 997)
      end
      who.pitch = 0.95 + h / 997 * 0.12 + (if T(n) and (n.def.junior or (n.def.cls or nan) < 6) then 0.06 else 0) - (if L.adult then 0.07 else 0)
    end
    who.criedT = G.time
    if T(self:play((if T(big) then "yell_" else "cry_") .. (if L.female then "f" else "m"), (if T(n) then 0.52 else 0.4) * (if T(big) then 1.1 else 1), { rate = who.pitch, vary = 0.03, delay = 0.06, at = if T(n) then n.pos else n, near = 4, far = 36 })) then
      return
    end
    self:tone((if L.female then 430 else 260) * who.pitch, if T(big) then 0.45 else 0.24, { vol = 0.08, type = "sawtooth", attack = 0.02, slide = -90, delay = 0.06 })
  end
  Audio.hit = function(self, big)
    if big == nil then
      big = false
    end
    self:ouch(nil, big)
    if T(self:play("hurt", 0.62)) then
      return
    end
    self:noise(0.18, { vol = 0.4, freq = 300, q = 0.7 })
    self:tone(110, 0.15, { vol = 0.3, slide = -60 })
  end
  Audio.thud = function(self, at, vol)
    if at == nil then
      at = nil
    end
    if vol == nil then
      vol = 1
    end
    if not T(self:play("fall", 0.46 * vol, { at = at, near = 5, far = 34 })) then
      self:noise(0.12, { vol = 0.25 * vol, freq = 250 })
    end
  end
  Audio.gong = function(self, delay_)
    if delay_ == nil then
      delay_ = 0
    end
    if not T(self:play("gong", 0.42, { vary = 0, delay = delay_ })) then
      for _, _t9 in { { 620, 0.2 }, { 1240, 0.1 }, { 1870, 0.06 } } do
        local f, v = _t9[1], _t9[2]
        self:tone(f, 0.7, { vol = v, type = "sine", delay = delay_ })
      end
    end
  end
  Audio.cheer = function(self, vol)
    if vol == nil then
      vol = 1
    end
    self:play("cheer", 0.4 * vol, { vary = 0.03 })
  end
  Audio.clap = function(self, vol)
    if vol == nil then
      vol = 1
    end
    self:play("clap", 0.3 * vol, { vary = 0.03 })
  end
  Audio.kick = function(self, at)
    if at == nil then
      at = nil
    end
    if T(self:play("kick", 0.5, { at = at, near = 5, far = 50, vary = 0.08 })) then
      return
    end
    self:noise(0.08, { vol = 0.3, freq = 600 })
    self:tone(160, 0.08, { vol = 0.25, slide = -80 })
  end
  Audio.bounce = function(self, at, vol)
    if at == nil then
      at = nil
    end
    if vol == nil then
      vol = 1
    end
    if not T(self:play("bounce", 0.4 * vol, { at = at, near = 5, far = 40, vary = 0.06 })) then
      self:tone(220, 0.07, { vol = 0.18 * vol, slide = -60 })
    end
  end
  Audio.arm = function(self)
    if not T(self:play("cloth", 0.3, { rate = 1.2 })) then
      self:noise(0.08, { vol = 0.08, freq = 900 })
    end
  end
  Audio.stretch = function(self)
    if not T(self:play("cloth", 0.16, { rate = 1.3, vary = 0.1 })) then
      self:noise(0.2, { vol = 0.05, freq = 700, q = 2 })
    end
  end
  Audio.sling = function(self, k)
    if k == nil then
      k = 1
    end
    if T(self:play("sling", 0.46 * k, { vary = 0.07 })) then
      return
    end
    self:tone(320, 0.09, { vol = 0.16 * k, slide = -180 })
    self:noise(0.05, { vol = 0.14 * k, freq = 2400, q = 0.7 })
  end
  Audio.chip = function(self, at, car, vol)
    if at == nil then
      at = nil
    end
    if car == nil then
      car = false
    end
    if vol == nil then
      vol = 1
    end
    if not T(self:play(if car then "ping" else "chip", 0.24 * vol, { at = at, near = 4, far = 30, vary = 0.15 })) then
      self:noise(0.05, { vol = 0.1 * vol, freq = if car then 3200 else 1400, q = 1.5 })
    end
  end
  Audio.whizz = function(self)
    if not T(self:play("whizz", 0.3, { vary = 0.15 })) then
      self:noise(0.07, { vol = 0.12, freq = 3600, q = 5 })
    end
  end
  Audio.gunshot = function(self, k, big, at)
    if k == nil then
      k = 1
    end
    if big == nil then
      big = false
    end
    if at == nil then
      at = nil
    end
    if T(self:play("shot", (if big then 0.95 else 0.8) * k, { rate = if big then 0.82 else 1, vary = 0.05, at = at, near = 14, far = 160 })) then
      return
    end
    self:noise(if big then 0.22 else 0.13, { vol = 0.3 * k, freq = if big then 700 else 1300, q = 0.4 })
    self:noise(0.03, { vol = 0.22 * k, freq = 4200, q = 0.6 })
    self:tone(if big then 130 else 175, 0.09, { vol = 0.2 * k, type = "triangle", slide = -110 })
  end
  Audio.pop = function(self, k)
    if k == nil then
      k = 1
    end
    if T(self:play("pop", 0.75 * R.num(k), { vary = 0.06 })) then
      return
    end
    self:noise(0.05, { vol = 0.34 * R.num(k), freq = 1500, q = 0.5 })
    self:tone(420, 0.13, { vol = 0.34 * R.num(k), type = "triangle", slide = -290 })
    self:tone(150, 0.16, { vol = 0.24 * R.num(k), slide = -70 })
  end
  Audio.breaker = function(self, k)
    if k == nil then
      k = 1
    end
    self:play("pop", 0.8 * k, { rate = 0.62, vary = 0.04 })
    self:play("shot", 0.34 * k, { rate = 0.7, vary = 0.05 })
    self:noise(0.24, { vol = 0.3 * k, freq = 520, q = 0.4 })
    self:tone(120, 0.2, { vol = 0.28 * k, type = "triangle", slide = -80 })
  end
  Audio.hinge = function(self, shut)
    if shut == nil then
      shut = false
    end
    self:noise(0.03, { vol = 0.16, freq = if shut then 1500 else 2300, q = 2 })
    self:tone(if shut then 240 else 330, 0.05, { vol = 0.12, type = "square", slide = -90 })
  end
  Audio.siren = function(self, k)
    if k == nil then
      k = 1
    end
    local _t11 = T(self.wail)
    if not _t11 then
      local _t10 = self:hum("siren")
      self.wail = _t10
      _t11 = T(_t10)
    end
    if _t11 then
      self.wail:set(0.42 * k, 0.5)
      W.clearTimeout(nil, self.wailT)
      self.wailT = W.setTimeout(nil, function(_)
        self.wail:stop(0.35)
        self.wail = nil
      end, 3700)
      return
    end
    do
      for i = 0, 7 do
        self:tone(if i % 2 ~= 0 then 720 else 960, 0.42, { vol = 0.07 * k, type = "triangle", delay = i * 0.4 })
      end
    end
  end
  Audio.heliStart = function(self)
    if not self.ctx or self.heli then
      return
    end
    local h = self:hum("heli")
    if T(h) then
      self.heli = { h = h }
      return
    end
    local c = self.ctx
    local s = c:createBufferSource()
    local f = c:createBiquadFilter()
    local chop = c:createGain()
    local g = c:createGain()
    local l = c:createOscillator()
    local lg = c:createGain()
    local w = c:createOscillator()
    local wg = c:createGain()
    s.buffer = self.noiseBuf
    s.loop = true
    f.type = "lowpass"
    f.frequency.value = 420
    chop.gain.value = 0.5
    l.type = "sawtooth"
    l.frequency.value = 10.5
    lg.gain.value = 0.5
    w.type = "triangle"
    w.frequency.value = 410
    wg.gain.value = 0.018
    g.gain.value = 0
    s:connect(f)
    f:connect(chop)
    l:connect(lg)
    lg:connect(chop.gain)
    chop:connect(g)
    w:connect(wg)
    wg:connect(g)
    g:connect(self.run)
    s:start()
    l:start()
    w:start()
    self.heli = { g = g, all = { s, l, w } }
  end
  Audio.heliSet = function(self, k, side)
    if side == nil then
      side = 0
    end
    if not self.heli then
      return
    end
    if (self.heli.h or 0) ~= 0 then
      self.heli.h:set(0.8 * k * k, 0.15, 0.94 + 0.08 * k, side)
    else
      self.heli.g.gain:setTargetAtTime(0.62 * k * k, self.t, 0.15)
    end
  end
  Audio.heliStop = function(self)
    local h = self.heli
    if not h then
      return
    end
    self.heli = nil
    if (h.h or 0) ~= 0 then
      h.h:stop(0.2)
      return
    end
    h.g.gain:setTargetAtTime(0, self.t, 0.1)
    W.setTimeout(nil, function(_)
      for _, o in iter(h.all) do
        local _t12, _t13, _t14 = pcall(function()
          o:stop()
        end)
        if not _t12 then
          local _ = _t13
        end
      end
      h.g:disconnect()
    end, 700)
  end
  Audio.whistle = function(self, at)
    if at == nil then
      at = nil
    end
    if not self.ctx or T(self:play("whistle", 0.42, { vary = 0.04, at = at, near = 8, far = 70 })) then
      return
    end
    do
      for k = 0, 1 do
        local t0 = self.t + k * 0.32
        local o = self.ctx:createOscillator()
        local g = self.ctx:createGain()
        local lfo = self.ctx:createOscillator()
        local lg = self.ctx:createGain()
        o.type = "sine"
        o.frequency.value = 2900
        lfo.frequency.value = 38
        lg.gain.value = 140
        lfo:connect(lg)
        lg:connect(o.frequency)
        g.gain:setValueAtTime(0, t0)
        g.gain:linearRampToValueAtTime(0.16, t0 + 0.02)
        g.gain:setValueAtTime(0.16, t0 + 0.22)
        g.gain:exponentialRampToValueAtTime(0.001, t0 + 0.28)
        o:connect(g)
        g:connect(self.sfx)
        o:start(t0)
        lfo:start(t0)
        o:stop(t0 + 0.3)
        lfo:stop(t0 + 0.3)
      end
    end
  end
  Audio.horn = function(self, kind, at)
    if kind == nil then
      kind = "bike"
    end
    if at == nil then
      at = nil
    end
    local _t15 = ({ bell = "bicycle", car = "horn_car" })[kind]
    if T(self:play(if T(_t15) then _t15 else "horn_bike", 0.4, { vary = 0.02, at = at, near = 6, far = 60 })) then
      return
    end
    if kind == "bell" then
      R.forEach(({ 0, 0.12 }), function(_, d)
        self:tone(2350, 0.25, { vol = 0.1, type = "sine", delay = d })
        self:tone(3100, 0.2, { vol = 0.05, type = "sine", delay = d })
      end)
      return
    end
    local f = if kind == "bike" then 420 else 330
    self:tone(f, 0.35, { vol = 0.18, type = "square", release = 0.35 })
    self:tone(f * 1.26, 0.35, { vol = 0.12, type = "square", release = 0.35 })
  end
  Audio.door = function(self, at)
    if at == nil then
      at = nil
    end
    if not T(self:play("door", 0.4, { at = at, near = 5, far = 34 })) then
      self:noise(0.12, { vol = 0.25, freq = 250 })
    end
  end
  Audio.crash = function(self, k, glass, at)
    if k == nil then
      k = 1
    end
    if glass == nil then
      glass = false
    end
    if at == nil then
      at = nil
    end
    local o = { at = at, near = 6, far = 60, vary = 0.08 }
    if T(self:play("crash", 0.35 + 0.45 * k, R.merge(o, { rate = 1.12 - 0.2 * k }))) then
      if glass then
        self:play("glass", 0.3 * k, R.merge(o, { delay = 0.05 }))
      end
      return
    end
    self:noise(0.12, { vol = 0.25, freq = 250 })
    self:noise(0.16, { vol = 0.34 * k, freq = 900, q = 0.6 })
    if glass then
      self:noise(0.3, { vol = 0.2 * k, freq = 3200, q = 1.4 })
    end
  end
  Audio.boom = function(self, at)
    if at == nil then
      at = nil
    end
    if T(self:play("boom", 1.15, { at = at, near = 16, far = 260, vary = 0.05 })) then
      return
    end
    self:noise(0.9, { vol = 0.5, freq = 160, q = 0.4, type = "lowpass" })
    self:noise(0.3, { vol = 0.35, freq = 900, q = 0.5 })
    self:tone(80, 0.7, { vol = 0.4, slide = -50 })
  end
  Audio.screech = function(self, k, at, len_)
    if k == nil then
      k = 1
    end
    if at == nil then
      at = nil
    end
    if len_ == nil then
      len_ = 0.7
    end
    if not T(self:play("screech", 0.36 * k, { at = at, near = 6, far = 60, len = len_, vary = 0.08 })) then
      self:noise(0.35, { vol = 0.12 * k, freq = 1700, q = 3 })
    end
  end
  Audio.bark = function(self, at, small)
    if at == nil then
      at = nil
    end
    if small == nil then
      small = false
    end
    if not T(self:play("bark", 0.4, { at = at, near = 4, far = 40, rate = if small then 1.18 else 1, vary = 0.08 })) then
      self:tone(520, 0.07, { vol = 0.12, slide = -160 })
    end
  end
  Audio.zip = function(self) self:play("zip", 0.3) end
  Audio.rustle = function(self) self:play("cloth", 0.34, { rate = 0.9 }) end
  Audio.needle = function(self)
    do
      for i = 0, 2 do
        self:tone(118, 0.42, { vol = 0.05, type = "sawtooth", delay = i * 0.5 })
        self:tone(236, 0.42, { vol = 0.025, type = "square", delay = i * 0.5 })
      end
    end
  end
  Audio.scissors = function(self)
    if (self.t or nan) > (if (self.cutT or 0) ~= 0 then self.cutT else 0) then
      self.cutT = self.t + 0.9
      self:play("scissors", 0.4, { vary = 0.04 })
    end
  end
  Audio.page = function(self) self:play("page", 0.3) end
  Audio.bell = function(self, vol)
    if vol == nil then
      vol = 1
    end
    if T(self:play("bell", 0.75 * vol, { vary = 0 })) then
      return
    end
    local E5 = 659.3
    local C5 = 523.3
    local D5 = 587.3
    local G4 = 392
    local seq = { E5, C5, D5, G4, 0, G4, D5, E5, C5 }
    R.forEach(seq, function(_, f, i)
      if not T(f) then
        return
      end
      local d = i * 0.55
      self:tone(f, 1.6, { vol = 0.16 * vol, type = "sine", delay = d, release = 1.6 })
      self:tone(f * 2.01, 0.9, { vol = 0.05 * vol, type = "sine", delay = d, release = 0.9 })
      self:tone(f * 3, 0.4, { vol = 0.025 * vol, type = "triangle", delay = d, release = 0.4 })
    end)
  end
  Audio.anthem = function(self)
    local N = { G3 = 196, C4 = 261.6, D4 = 293.7, E4 = 329.6, F4 = 349.2, G4 = 392, A4 = 440, B4 = 493.9, C5 = 523.3 }
    local seq = { { "G3", 1 }, { "C4", 1 }, { "E4", 1.5 }, { "D4", 0.5 }, { "C4", 1 }, { "E4", 1 }, { "G4", 2 }, { "A4", 1 }, { "G4", 1 }, { "E4", 1.5 }, { "F4", 0.5 }, { "D4", 2 }, { "G4", 1 }, { "C5", 1 }, { "B4", 1 }, { "A4", 1 }, { "G4", 1.5 }, { "E4", 0.5 }, { "C4", 3 } }
    local t = 0
    local beat = 0.42
    for _, _t16 in seq do
      local n, d = _t16[1], _t16[2]
      local f = N[ix(n)]
      self:tone(f, d * beat * 1.05, { vol = 0.09, type = "triangle", delay = t, release = d * beat })
      self:tone(f / 2, d * beat * 1.05, { vol = 0.06, type = "sine", delay = t, release = d * beat })
      t += d * beat
    end
    do
      for i = 0, 11 do
        self:noise(0.12, { vol = 0.06, freq = 160, type = "lowpass", delay = i * beat * 2 })
      end
    end
  end
  Audio.phone = function(self)
    if T(self:play("phone", 0.28, { vary = 0 })) then
      return
    end
    R.forEach(({ 1318, 1568, 1318, 1568 }), function(_, f, i) return self:tone(f, 0.08, { vol = 0.08, type = "square", delay = i * 0.09 }) end)
  end
  Audio.ring = function(self)
    if not T(self:play("ring", 0.3, { vary = 0 })) then
      self:phone()
    end
  end
  Audio.message = function(self)
    if T(self:play("message", 0.34, { vary = 0 })) then
      return
    end
    self:tone(1760, 0.08, { vol = 0.1, type = "sine" })
    self:tone(2349, 0.12, { vol = 0.1, type = "sine", delay = 0.09 })
  end
  Audio.splash = function(self)
    if not T(self:play("splash", 0.42)) then
      self:noise(0.4, { vol = 0.2, freq = 1200, q = 0.5 })
    end
  end
  Audio.eat = function(self)
    if not T(self:play("eat", 0.36)) then
      do
        for i = 0, 2 do
          self:noise(0.06, { vol = 0.12, freq = 1800, delay = i * 0.18 })
        end
      end
    end
  end
  Audio.drink = function(self)
    if not T(self:play("drink", 0.36)) then
      do
        for i = 0, 2 do
          self:tone(300 + i * 40, 0.1, { vol = 0.1, delay = i * 0.2, slide = 80 })
        end
      end
    end
  end
  Audio.checkpoint = function(self)
    if T(self:play("checkpoint", 0.32, { vary = 0 })) then
      return
    end
    self:tone(1046, 0.12, { vol = 0.14, type = "square" })
    self:tone(1568, 0.18, { vol = 0.12, type = "square", delay = 0.08 })
  end
  Audio.countdown = function(self, final)
    if not T(self:play(if final then "go" else "beep", 0.3, { vary = 0 })) then
      self:tone(if final then 1046 else 523, if final then 0.5 else 0.18, { vol = 0.16, type = "square" })
    end
  end
  Audio.engineStart = function(self, id, voice, start)
    if voice == nil then
      voice = "bike"
    end
    if start == nil then
      start = false
    end
    if not self.ctx or T(self.engines:has(id)) then
      return
    end
    local _t17 = VOICES[ix(voice)]
    local V = if T(_t17) then _t17 else VOICES.bike
    if len(V.loops) ~= 0 and R.dyn(V.loops, "every", function(_, n) return self.smp:has(n) end) then
      local eq = R.dyn((V.eq or {}), "map", function(_, _p18)
        local type_ = _p18[1]
        local f_ = _p18[2]
        local q = _p18[3]
        local db = _p18[4]
        if db == nil then
          db = 0
        end
        local b = self.ctx:createBiquadFilter()
        b.type = type_
        b.frequency.value = f_
        b.Q.value = q
        b.gain.value = db
        return b
      end)
      local air = if T(V.air) then self.ctx:createBiquadFilter() else nil
      if T(air) then
        air.type = "lowpass"
        air.frequency.value = V.air[1] * 2
        air.Q.value = 0.5
        R.dyn(eq, "push", air)
      end
      R.forEach(eq, function(_, b, i)
        local _t20 = b
        local _t19 = eq[i + 1 + 1]
        return _t20:connect(if T(_t19) then _t19 else self.run)
      end)
      self.engines:set(id, R.nul({
        V = V,
        eq = eq,
        air = air,
        gear = 0,
        rev = 0,
        load = 1,
        gas = false,
        pops = 0,
        popT = 0,
        from = add(self.t, if start and T(self:play(V.start, 0.42, { vary = 0.02, rate = if (V.startRate or 0) ~= 0 then V.startRate else 1 })) then if T(V.wait) then V.wait else 0.7 else 0),
        all = R.dyn(V.loops, "map", function(_, n) return { h = self:hum(n, eq[1]), hz = BANK[ix(n)].hz } end),
        shut = if T(V.shut) and T(self.smp:has(V.shut)) then { h = self:hum(V.shut), hz = BANK[ix(V.shut)].hz } else nil
      }, "shut"))
      return
    end
    local o1 = self.ctx:createOscillator()
    local o2 = self.ctx:createOscillator()
    o1.type = "sawtooth"
    o2.type = "square"
    local f = self.ctx:createBiquadFilter()
    f.type = "lowpass"
    f.frequency.value = 900
    local g = self.ctx:createGain()
    g.gain.value = 0
    o1:connect(f)
    o2:connect(f)
    f:connect(g)
    g:connect(self.run)
    o1:start()
    o2:start()
    self.engines:set(id, { o1 = o1, o2 = o2, f = f, g = g, two = not not V.two, voice = voice })
  end
  Audio.engineSet = function(self, id, k, vol, side, dop, gas)
    if vol == nil then
      vol = 1
    end
    if side == nil then
      side = 0
    end
    if dop == nil then
      dop = 1
    end
    if gas == nil then
      gas = true
    end
    local e = self.engines:get(id)
    if not T(e) then
      return
    end
    local t = self.t
    local _t22 = not ((e.all or 0) ~= 0)
    if _t22 then
      local _t21 = VOICES[ix(e.voice)]
      _t22 = R.dyn((if T(_t21) then _t21 else VOICES.bike).loops, "every", function(_, n) return self.smp:has(n) end)
    end
    if _t22 then
      self:engineStop(id)
      self:engineStart(id, e.voice)
      e = self.engines:get(id)
    end
    if (e.all or 0) ~= 0 then
      local V = e.V
      local G_ = V.gears or { 1.1 }
      local top = #G_ - 1
      if (t or nan) < (e.from or nan) then
        return
      end
      e.from = t + 0.04
      local was = e.gear
      while (e.gear or nan) < top and k > (G_[ix(e.gear)] or nan) do
        e.gear += 1
      end
      while (e.gear or nan) > 0 and k < G_[e.gear - 1 + 1] * 0.82 do
        e.gear -= 1
      end
      if T(e.air) and (e.gear or nan) > (was or nan) and gas then
        e.cut = t + 0.13
      end
      local want = if (V.cvt or 0) ~= 0 then if k < 0.04 then 0 else clamp(nil, V.cvt * (if gas then 1 else 0.7) + (1 - V.cvt) * k, 0, 1.05) else clamp(nil, k / G_[ix(e.gear)], 0, 1.05)
      e.rev = lerp(nil, e.rev, want, 0.45)
      local hz = lerp(nil, V.idle, V.top, e.rev)
      local v0 = clamp(nil, vol, 0, 1) * V.vol * (if T(V.air) then (0.7 + 0.3 * R.num(e.load)) * (if (t or nan) < (if (e.cut or 0) ~= 0 then e.cut else 0) then 0.5 else 1) * (0.9 + 0.1 * e.rev) else 0.6 + 0.4 * e.rev)
      local L = e.all
      local S_ = e.shut
      e.load = lerp(nil, e.load, if gas then 1 else 0, if gas then 0.5 else 0.25)
      if T(e.air) then
        e.air.frequency:setTargetAtTime(lerp(nil, V.air[1], V.air[2], R.num(e.load) * (0.35 + 0.65 * e.rev)) * (0.45 + 0.55 * clamp(nil, vol, 0, 1)), t, 0.05)
      end
      local g = if (S_ and S_ ~= "") then (1 - R.num(e.load)) * clamp(nil, (e.rev - 0.12) / 0.15, 0, 1) else 0
      local v = v0 * math.sqrt(1 - g * 0.92)
      if (S_ and S_ ~= "") then
        S_.h:set(v0 * math.sqrt(g) * 0.85, 0.06, hz / S_.hz * dop, side)
      end
      do
        for i = 0, len(L) - 1 do
          local u = if (hz or nan) <= (L[i + 1].hz or nan) then if (i and i ~= 0) then math.log(hz / L[i].hz) / math.log(L[i + 1].hz / L[i].hz) else 1 else if i < len(L) - 1 then 1 - math.log(hz / L[i + 1].hz) / math.log(L[i + 2].hz / L[i + 1].hz) else 1
          L[i + 1].h:set(if u > 0 then v * math.sin(math.min(1, u) * math.pi / 2) else 0, 0.06, hz / L[i + 1].hz * dop, side)
        end
      end
      local flame = false
      if (V.pops or 0) ~= 0 then
        local shut = if T(e.gas) then not gas else e.gas
        if ((shut and shut ~= "") or (e.gear or nan) > (was or nan)) and (e.rev or nan) > 0.5 and (t or nan) > (if (e.valveT or 0) ~= 0 then e.valveT else 0) then
          e.valveT = t + 0.5
          self:play("blowoff", V.valve * vol, { pan = side, vary = 0.06 })
        end
        if (shut and shut ~= "") and (e.rev or nan) > 0.42 then
          e.pops = 2 + math.floor(random() * 4)
          e.popT = t + 0.1
        elseif gas then
          e.pops = if (e.gear or nan) > (was or nan) and random() < 0.6 then 1 else 0
        end
        if (e.pops or nan) > 0 and (t or nan) >= (e.popT or nan) then
          e.pops -= 1
          e.popT = t + 0.12 + random() * 0.36
          flame = true
          self:play("backfire", V.pops * vol * (0.7 + random() * 0.45), { pan = side, vary = 0.12 })
        end
        e.gas = gas
      end
      return flame
    end
    local fr = (if e.two then 38 else 30) + k * (if e.two then 120 else 80)
    e.o1.frequency:setTargetAtTime(fr, t, 0.05)
    e.o2.frequency:setTargetAtTime(fr * 0.5, t, 0.05)
    e.f.frequency:setTargetAtTime(500 + k * 1800, t, 0.05)
    e.g.gain:setTargetAtTime(clamp(nil, vol, 0, 1) * (0.05 + k * 0.07), t, 0.08)
  end
  Audio.roll = function(self, v, k)
    if v == nil then
      v = 0
    end
    if k == nil then
      k = 1
    end
    local h = self.tyres
    if not T(h) then
      if v < 0.5 or not self.ctx or not T(self.smp:has("road")) then
        return
      end
      local _t23 = self:hum("road")
      self.tyres = _t23
      h = _t23
    end
    if not (k and k ~= 0) then
      self.tyres = nil
      h:stop(0.15)
      return
    end
    local f = clamp(nil, v / 28, 0, 1.4)
    h:set(k * 0.5 * math.pow(f, 1.15), 0.12, 0.62 + 0.5 * f, 0)
  end
  Audio.engineStop = function(self, id)
    local e = self.engines:get(id)
    if not T(e) then
      return
    end
    self.engines:delete(id)
    if (e.all or 0) ~= 0 then
      for _, q in iter(if T(e.shut) then R.join_(true, e.all, false, e.shut) else e.all) do
        q.h:stop(0.12)
      end
      if len(e.eq) ~= 0 then
        W.setTimeout(nil, function(_) return e.eq[len(e.eq)]:disconnect() end, 1200)
      end
      return
    end
    e.g.gain:setTargetAtTime(0, self.t, 0.05)
    W.setTimeout(nil, function(_)
      local _t24, _t25, _t26 = pcall(function()
        e.o1:stop()
        e.o2:stop()
      end)
      if not _t24 then
        local _ = _t25
      end
    end, 300)
  end
  Audio.startAmbient = function(self)
    if not self.ctx or (self.ambient or 0) ~= 0 then
      return
    end
    local function mk(_, name, freq, q, k) return R.nul({ name = name, freq = freq, q = q, k = k, h = nil, g = nil }, "h|g") end
    self.ambient = {
      day = mk(nil, "day", 5200, 8, 0.2),
      night = mk(nil, "night", 3800, 8, 0.2),
      wind = mk(nil, "wind", 400, 0.5, 0.3),
      rain = mk(nil, "rain", 2500, 0.4, 0.5),
      roof = mk(nil, "roof", 1500, 0.4, 0.4),
      kids = mk(nil, "kids", 700, 0.8, 0.25),
      cafe = mk(nil, "cafe", 600, 0.7, 0.2)
    }
    self._bed = 0
    self._bird = 1
    self._boom = 8
    self._cock = 5
    self._cic = 6
  end
  Audio.updateAmbient = function(self, dt, _p27)
    local day = _p27.day
    if day == nil then
      day = 1
    end
    local rain = _p27.rain
    if rain == nil then
      rain = 0
    end
    local crowd = _p27.crowd
    if crowd == nil then
      crowd = 0
    end
    local cafe = _p27.cafe
    if cafe == nil then
      cafe = 0
    end
    local indoor = _p27.indoor
    if indoor == nil then
      indoor = 0
    end
    local minute = _p27.minute
    if minute == nil then
      minute = 720
    end
    local a = self.ambient
    if not (a and a ~= 0) then
      return
    end
    local out = 1 - indoor * 0.55
    local dry = 1 - math.min(1, rain * 1.6)
    local _t28 = self._bed - dt
    self._bed = _t28
    if _t28 <= 0 then
      self._bed = 0.2
      self:bed(a.day, 0.2 * day * out * (0.15 + 0.85 * dry), 1)
      self:bed(a.night, 0.26 * (1 - day) * out * (0.3 + 0.7 * dry), 1)
      self:bed(a.wind, (0.1 + 0.12 * rain) * out, 1)
      self:bed(a.rain, rain * (if T(indoor) then 0.2 else 0.6))
      self:bed(a.roof, rain * (if T(indoor) then 0.5 else 0.06))
      self:bed(a.kids, R.num(crowd) * 0.3 * out * (1 - cafe * 0.5), 0.8)
      self:bed(a.cafe, cafe * 0.4, 0.8)
    end
    self._bird -= dt
    if (self._bird or nan) <= 0 and day > 0.5 and rain < 0.3 then
      self._bird = 3 + random() * 8
      if not T(self:play("bird", (0.1 + random() * 0.16) * out, { vary = 0.08, at = self:round(12), near = 12, far = 99, dest = self.amb })) and not self:due("bird") then
        local base = 2200 + random() * 1800
        local n = 2 + math.floor(random() * 4)
        do
          for i = 0, n - 1 do
            self:tone(base + random() * 400, 0.08, { vol = 0.03 * out, type = "sine", delay = i * 0.11, slide = 600, dest = self.amb })
          end
        end
      end
    end
    self._cic -= dt
    if (self._cic or nan) <= 0 then
      self._cic = 12 + random() * 26
      if day > 0.8 and rain < 0.15 and minute > 540 then
        self:play("cicada", (0.05 + random() * 0.07) * out, { vary = 0.07, at = self:round(12), near = 12, far = 99, dest = self.amb })
      end
    end
    self._cock -= dt
    if (self._cock or nan) <= 0 then
      self._cock = 14 + random() * 26
      if minute > 290 and minute < 440 and rain < 0.5 then
        self:play("cock", 0.16 * out, { vary = 0.1, at = self:round(12), near = 12, far = 99, dest = self.amb })
      elseif day < 0.4 then
        self:play(if rain > 0.2 or random() < 0.5 then "frog" else "bark", 0.13 * out, { vary = 0.12, at = self:round(12), near = 12, far = 99, dest = self.amb })
      end
    end
    self._boom -= dt
    if (self._boom or nan) <= 0 then
      self._boom = 16 + random() * 30
      if rain > 0.45 then
        self:play("thunder", (0.3 + random() * 0.4) * (0.6 + 0.4 * out), { vary = 0.12, dest = self.amb })
      end
    end
  end
  Audio.round = function(self, d)
    local a = random() * math.pi * 2
    return { x = self.ear.x + math.sin(a) * R.num(d), z = self.ear.z + math.cos(a) * R.num(d) }
  end
  Audio.startMusic = function(self, seed, style)
    if seed == nil then
      seed = 3
    end
    if style == nil then
      style = "title"
    end
    if not self.ctx then
      return
    end
    self:stopMusic()
    local r = rng(nil, seed)
    local scale = { 0, 2, 4, 7, 9 }
    local root = if style == "radio" then 55 else 50
    local bpm = if style == "radio" then 118 else 96
    local beat = 60 / bpm
    local melody = {}
    do
      for i = 0, 31 do
        table.insert(melody, (if (r(nil) or nan) < 0.22 then nil else scale[ix(r:int(0, 4))] + 12 * r:int(0, 1)))
      end
    end
    local bass = { 0, 0, 7, 7, 9, 9, 7, 4 }
    local step = 0
    local next_ = { t = self.t + 0.1 }
    local function midi(_, m) return 440 * math.pow(2, (m - 69) / 12) end
    local function tick_(_)
      if not T(self.music) then
        return
      end
      while (next_.t or nan) < self.t + 0.3 do
        local s = math.fmod(step, 32)
        local m = melody[s + 1]
        local d = next_.t - self.t
        if m ~= nil then
          self:tone(midi(nil, root + 12 + (m or nan)), beat * 0.9, { vol = 0.07, type = "triangle", delay = d, dest = self.mus })
        end
        if math.fmod(s, 2) == 0 then
          self:tone(midi(nil, root - 12 + bass[trunc(s / 4) + 1]), beat * 1.6, { vol = 0.1, type = "sine", delay = d, dest = self.mus })
        end
        if math.fmod(s, 4) == 0 then
          self:noise(0.12, { vol = 0.1, freq = 120, type = "lowpass", delay = d, dest = self.mus })
        end
        if math.fmod(s, 4) == 2 then
          self:noise(0.08, { vol = 0.05, freq = 3000, delay = d, dest = self.mus })
        end
        if style == "radio" and math.fmod(s, 2) == 1 then
          self:noise(0.03, { vol = 0.03, freq = 8000, type = "highpass", delay = d, dest = self.mus })
        end
        next_.t += beat / 2
        step += 1
      end
    end
    self.music = W.setInterval(nil, tick_, 100)
    tick_(nil)
  end
  R.getters(Audio, { "t" })
  E.Audio = Audio
end
