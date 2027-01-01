--!nocheck
-- Sound for Roblox: the part of src/core/audio.js that speaks to the loudspeaker. The rest of that file (what is
-- heard when, how an engine changes gear, birds and rain) is the web game's own.
-- What is played: a piece of the one file with the web game's recordings, once it is uploaded, or one of the sounds
-- that come with Roblox (both: sounds.luau).
return function(R, M, W)
local E = M["core/audio"]
local G = M["core/game"].G
local A = E.Audio
local S = M["lib/sounds"]
local BANK = S.default
local Instance, exp = W.P.Instance, math.exp
local clamp, max = math.clamp, math.max
local Range = W.P.rbx.NumberRange

local function group(name, vol) local g = Instance.new("SoundGroup") g.Name = name g.Volume = vol g.Parent = W.P.soundHome return g end
-- (one that glides to where it is set, like the web's gains do)
local glides = {}
local function glide(set, v) local q = { v = v, to = v, k = 10, set = set } set(v) table.insert(glides, q) return q end

function A:load() for name in BANK do self.smp:set(name, S.ids(name)) end end
function A:due() return false end
function A:unpack() end
function A:init()
  if self.ctx then return end
  self.ctx = setmetatable({ state = "running" }, { __index = function(_, k) if k == "currentTime" then return W.now() / 1000 elseif k == "createBiquadFilter" then return E.filter end return nil end })
  self.master = group("Master", self.vol.master)
  local function sub(name, v) local g = group(name, v) g.Parent = self.master return g end
  self.sfx = sub("Sfx", self.vol.sfx) self.run = sub("Run", self.vol.sfx) self.mus = sub("Music", self.vol.music) self.amb = sub("Around", self:get_ambVol())
  self.pool = {}
end
function A:sleep(on) if self.master then self.master.Volume = if on then 0 else self.vol.master end end
function A:setVolumes(v)
  for k, q in v do self.vol[k] = q end
  if not self.ctx then return end
  self.master.Volume = self.vol.master self.sfx.Volume = self.vol.sfx self.mus.Volume = self.vol.music
  self.run.Volume = if self.stopped then 0 else self.vol.sfx self.amb.Volume = self:get_ambVol() * (if self.stopped then 0.35 else 1)
end
function A:still(on) on = R.T(on) if not self.ctx or on == (self.stopped == true) then return end self.stopped = on self:setVolumes({}) end

-- The web's filters over an engine: Roblox has an equalizer for each sound. `air` (a lowpass that opens with the
-- throttle) turns the treble up and down, the others turn up the bass or the middle.
local Filter = {} Filter.__index = Filter
function E.filter()
  local f = setmetatable({ isFilter = true, type = "lowpass", Q = { value = 1 }, gain = { value = 0 }, fx = {} }, Filter)
  f.frequency = { value = 1000, setTargetAtTime = function(q, v) q.value = v if #f.fx > 0 then local k = f:treble() for _, x in f.fx do if math.abs(x.HighGain - k) > 0.4 then x.HighGain = k end end end end }
  return f
end
function Filter:treble() return clamp((math.log(max(self.frequency.value, 200)) - math.log(7000)) * 9, -28, 0) end
function Filter:connect(to) self.to = to end
function Filter:disconnect() self.to = nil end
local function equal(s, f) -- the chain of filters from `f` on, over the sound `s`
  local x = Instance.new("EqualizerSoundEffect") local low, mid, high = 0, 0, 0
  while type(f) == "table" and f.isFilter do
    local hz, db = f.frequency.value, f.gain.value
    if f.type == "lowpass" then high = f:treble() table.insert(f.fx, x) elseif f.type == "lowshelf" or f.type == "peaking" and hz < 400 then low += db elseif f.type == "peaking" then mid += db elseif f.type == "highpass" then low -= 6 end f = f.to
  end
  x.LowGain = clamp(low, -20, 8) x.MidGain = clamp(mid, -20, 8) x.HighGain = high x.Parent = s
  return f
end

-- a loudspeaker of its own for each thing heard at once; used again when it is done
local MOST = 16
local function speaker(self)
  for _, q in self.pool do if not q.busy then return q end end
  if #self.pool >= MOST then return nil end
  local s = Instance.new("Sound") s.Parent = W.P.soundHome
  local q = { s = s, busy = false } table.insert(self.pool, q)
  return q
end
-- (a piece of a longer file: `from`, `len` in seconds. The clock in E.tick keeps to it as well, should Roblox not)
local function piece(s, e, round)
  if e.from == nil then if s.PlaybackRegionsEnabled then s.PlaybackRegionsEnabled = false end return end
  s.PlaybackRegionsEnabled = true s.PlaybackRegion = Range.new(e.from, e.from + e.len) if round then s.LoopRegion = Range.new(e.from, e.from + e.len) end
end
local function start(self, e, vol, speed, dest, delay, len)
  local q = speaker(self) if not q then return end
  q.busy = true q.at = W.now() / 1000 + (delay or 0) q.waits = true q.from = e.from or 0
  local s = q.s if q.id ~= e.id then q.id = e.id s.SoundId = e.id end s.Volume = vol s.PlaybackSpeed = speed s.SoundGroup = dest or self.sfx s.Looped = false piece(s, e)
  local whole = if e.from then e.len / speed else 9 if len and (len <= 0 or len >= whole) then len = nil end
  q.stop = q.at + (len or whole) + (if len then 0.1 else 0.02) q.fade = if len then vol else nil
  if not delay or delay <= 0 then q.waits = false s.TimePosition = q.from s:Play() end
end
local recent = {}
function A:play(name, vol, o)
  o = o or {} vol = vol or 1
  local l = self.smp:get(name) if not self.ctx then return false end
  if not l or #l == 0 then return not S.NOTES[name] end -- (nothing fitting: silence, or the web game's notes)
  local k = 1 if o.at then local f = self:from(o.at, o.near or 4, o.far or 45) k = if type(f) == "table" then f[1] else f end
  local v = vol * k * (BANK[name].gain or 1) if v < 0.004 then return true end
  local t = W.now() / 1000 + (o.delay or 0) if recent[name] and math.abs(t - recent[name]) < 0.035 then return true end recent[name] = t -- (a crowd at once is one sound)
  local i = math.random(#l) if i == self.last[name] then i = i % #l + 1 end self.last[name] = i
  local e = l[i] local rate = (o.rate or 1) * (1 + (math.random() * 2 - 1) * (o.vary or 0.05))
  start(self, e, v * (e.vol or 1), clamp(rate * (e.speed or 1), 0.05, 8), o.dest, o.delay, if o.len and o.len > 0 then o.len elseif e.from then nil else e.len)
  return true
end
local rounds = {} -- loops that are a piece of the long file
local NOTHING = { set = function() end, stop = function() end }
function A:hum(name, dest)
  if not self.ctx then return nil end
  local l = self.smp:get(name) if not l or #l == 0 then return if S.NOTES[name] then nil else NOTHING end
  local e, K = l[1], (BANK[name].gain or 1) * (l[1].vol or 1)
  local s = Instance.new("Sound") s.SoundId = e.id s.Looped = true s.Volume = 0 s.PlaybackSpeed = e.speed or 1 if type(dest) == "table" and dest.isFilter then equal(s, dest) dest = nil end s.SoundGroup = dest or self.run piece(s, e, true) s.Parent = W.P.soundHome
  local on, r2 = false, nil if e.from then r2 = { s = s, a = e.from, b = e.from + e.len } table.insert(rounds, r2) end
  local v = glide(function(q) if q > 0.002 then s.Volume = q if not on then on = true if e.from then s.TimePosition = e.from + math.random() * e.len end s:Play() end elseif on then on = false s:Stop() end end, 0)
  local r = glide(function(q) s.PlaybackSpeed = clamp(q * (e.speed or 1), 0.05, 8) end, 1)
  return {
    set = function(_, to, tc, rate) v.to = to * K v.k = 1 / (tc or 0.08) if rate then r.to = rate r.k = 25 end end,
    stop = function(_, tc) v.to = 0 v.k = 1 / (tc or 0.08) v.dead = function() r.gone = true if r2 then local i = table.find(rounds, r2) if i then table.remove(rounds, i) end end s:Destroy() end end
  }
end
-- notes: a short ping, higher or lower
function A:tone(freq, dur, o) o = o or {} if not self.ctx then return end local p = S.PING start(self, p, (o.vol or 0.3) * p.vol, clamp(freq / p.hz, 0.05, 8), o.dest, o.delay, dur) end
-- a noise: a thump when it is a low one, a tick when it is high, else a rush of air
function A:noise(dur, o)
  o = o or {} if not self.ctx then return end
  local f = o.freq or 1000 local e = if f <= 500 then S.DRUM elseif f >= 2400 then S.TICK else S.PUFF
  start(self, e, (o.vol or 0.3) * e.vol, clamp(if f <= 500 then (f / 200) ^ 0.4 elseif f >= 2400 then 1.5 else (f / 1000) ^ 0.4, 0.5, 2.2), o.dest, o.delay, max(dur, 0.12))
end
function A:bed(a, v, tc) if a.h == nil then if v < 0.002 then return end a.h = self:hum(a.name, self.amb) or false end if a.h then a.h:set(v, tc or 0.5) end end
function A:stopMusic()
  if not self.music then return end
  W.clearInterval(nil, self.music) self.music = nil
  for _, q in self.pool do if q.busy and q.s.SoundGroup == self.mus then q.s:Stop() q.busy = false end end
end
-- other sounds than before (the owner gave the number of the file, or some of Roblox's are not there): engines and
-- the like that run begin anew with them
function E.again()
  local self = G.audio if not self then return end
  self:load() if not self.ctx then return end
  if self.ambient then for _, a in self.ambient do if type(a) == "table" and a.h then a.h:stop(0.1) a.h = nil end end end
  for _, id in { table.unpack(R.keys(self.engines)) } do self:engineStop(id) end
end
-- every frame
function E.tick(dt)
  local self = G.audio if not self or not self.ctx then return end
  local t = W.now() / 1000
  if S.file and not S.long then for _, q in self.pool do if q.s.SoundId == S.file and q.s.IsLoaded and (q.s.TimeLength or 0) > 1 then if S.ends(q.s.TimeLength) > 0 then E.again() end break end end end -- (the file is there now: how long is it?)
  for _, q in self.pool do
    if q.busy then
      if q.waits then if t >= q.at then q.waits = false q.s.TimePosition = q.from q.s:Play() end
      elseif t >= q.stop then q.s:Stop() q.busy = false
      elseif q.fade and t > q.stop - 0.1 then q.s.Volume = q.fade * (q.stop - t) / 0.1
      elseif t > q.at + 0.25 and not q.s.IsPlaying and q.s.IsLoaded then q.busy = false end
    end
  end
  for _, l in rounds do if l.s.IsPlaying then local p = l.s.TimePosition if p > l.b + 0.08 or p < l.a - 0.2 then l.s.TimePosition = l.a + max(0, p - l.b) % (l.b - l.a) end end end
  for i = #glides, 1, -1 do
    local g = glides[i]
    if g.gone then table.remove(glides, i)
    elseif g.v ~= g.to then
      g.v += (g.to - g.v) * (1 - exp(-dt * g.k)) if math.abs(g.v - g.to) < 0.002 then g.v = g.to end g.set(g.v)
    elseif g.dead then g.dead() table.remove(glides, i) end
  end
end
end
