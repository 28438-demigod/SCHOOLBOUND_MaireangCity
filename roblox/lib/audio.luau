--!nocheck
-- Sound for Roblox: the part of src/core/audio.js that speaks to the loudspeaker. The rest of that file (what is
-- heard when, how an engine changes gear, birds and rain) is the web game's own.
-- A sound is a SoundId of your own from sounds.luau (the web game's recordings, once they are uploaded), or one
-- of those that come with Roblox.
return function(R, M, W)
local E = M["core/audio"]
local G = M["core/game"].G
local A = E.Audio
local S = M["lib/sounds"]
local BANK = S.default
local Instance, exp = W.P.Instance, math.exp
local clamp = math.clamp

local function has(name) return #S.ids(name) > 0 end
local function group(name, vol) local g = Instance.new("SoundGroup") g.Name = name g.Volume = vol g.Parent = W.P.soundHome return g end
-- (one that glides to where it is set, like the web's gains do)
local glides = {}
local function glide(set, v) local q = { v = v, to = v, k = 10, set = set } set(v) table.insert(glides, q) return q end

function A:load() for name in BANK do if has(name) then self.smp:set(name, S.ids(name)) else self.gone:add(name) end end end
function A:due() return false end
function A:unpack() end
function A:init()
  if self.ctx then return end
  self.ctx = setmetatable({ state = "running" }, { __index = function(_, k) if k == "currentTime" then return W.now() / 1000 end return nil end })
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

-- a loudspeaker of its own for each thing heard at once; used again when it is done
local MOST = 26
local function speaker(self)
  for _, q in self.pool do if not q.busy then return q end end
  if #self.pool >= MOST then return nil end
  local s = Instance.new("Sound") s.Parent = W.P.soundHome
  local pan = Instance.new("EqualizerSoundEffect") pan.Enabled = false pan.Parent = s -- (duller from behind a wall of distance)
  local q = { s = s, eq = pan, busy = false } table.insert(self.pool, q)
  return q
end
local function start(self, id, vol, speed, dest, delay, len)
  local q = speaker(self) if not q then return end
  q.busy = true q.at = W.now() / 1000 + (delay or 0) q.waits = true
  local s = q.s s.SoundId = id s.Volume = vol s.PlaybackSpeed = speed s.SoundGroup = dest or self.sfx s.Looped = false
  q.stop = if len and len > 0 then q.at + len + 0.1 else q.at + 9 q.fade = if len and len > 0 then vol else nil
  if not delay or delay <= 0 then q.waits = false s.TimePosition = 0 s:Play() end
end
function A:play(name, vol, o)
  o = o or {} vol = vol or 1
  local l = self.smp:get(name) if not self.ctx or not l then return false end
  local k = 1 if o.at then local f = self:from(o.at, o.near or 4, o.far or 45) k = if type(f) == "table" then f[1] else f end
  local v = vol * k * (BANK[name].gain or 1) if v < 0.004 then return true end
  local i = math.random(#l) if i == self.last[name] then i = i % #l + 1 end self.last[name] = i
  local e = l[i] local rate = (o.rate or 1) * (1 + (math.random() * 2 - 1) * (o.vary or 0.05))
  start(self, e.id, v * (e.vol or 1) * 1.6, clamp(rate * (e.speed or 1), 0.05, 8), o.dest, o.delay, if o.len and o.len > 0 then o.len else e.len)
  return true
end
function A:hum(name, dest)
  local l = self.smp:get(name) if not self.ctx or not l then return nil end
  local e, K = l[1], (BANK[name].gain or 1) * (l[1].vol or 1) * 1.6
  local s = Instance.new("Sound") s.SoundId = e.id s.Looped = true s.Volume = 0 s.PlaybackSpeed = e.speed or 1 s.SoundGroup = dest or self.run s.Parent = W.P.soundHome
  local on = false
  local v = glide(function(q) if q > 0.002 then s.Volume = q if not on then on = true s:Play() end elseif on then on = false s:Stop() end end, 0)
  local r = glide(function(q) s.PlaybackSpeed = clamp(q * (e.speed or 1), 0.05, 8) end, 1)
  return {
    set = function(_, to, tc, rate) v.to = to * K v.k = 1 / (tc or 0.08) if rate then r.to = rate r.k = 25 end end,
    stop = function(_, tc) v.to = 0 v.k = 1 / (tc or 0.08) v.dead = function() r.gone = true s:Destroy() end end
  }
end
-- notes: a short ping, higher or lower
function A:tone(freq, dur, o) o = o or {} if not self.ctx then return end local p = S.PING start(self, p.id, (o.vol or 0.3) * p.vol, clamp(freq / p.hz, 0.05, 8), o.dest, o.delay, dur) end
function A:noise(dur, o) o = o or {} if not self.ctx then return end local p = S.PUFF start(self, p.id, (o.vol or 0.3) * p.vol, clamp(((o.freq or 1000) / 1000) ^ 0.5, 0.3, 3), o.dest, o.delay, dur) end
function A:bed(a, v, tc) if a.h == nil then if v < 0.002 then return end a.h = self:hum(a.name, self.amb) or false end if a.h then a.h:set(v, tc or 0.5) end end
function A:stopMusic()
  if not self.music then return end
  W.clearInterval(nil, self.music) self.music = nil
  for _, q in self.pool do if q.busy and q.s.SoundGroup == self.mus then q.s:Stop() q.busy = false end end
end
-- every frame
function E.tick(dt)
  local self = G.audio if not self or not self.ctx then return end
  local t = W.now() / 1000
  for _, q in self.pool do
    if q.busy then
      if q.waits then if t >= q.at then q.waits = false q.s.TimePosition = 0 q.s:Play() end
      elseif t >= q.stop then q.s:Stop() q.busy = false
      elseif q.fade and t > q.stop - 0.1 then q.s.Volume = q.fade * (q.stop - t) / 0.1
      elseif t > q.at + 0.25 and not q.s.IsPlaying and q.s.IsLoaded then q.busy = false end
    end
  end
  for i = #glides, 1, -1 do
    local g = glides[i]
    if g.gone then table.remove(glides, i)
    elseif g.v ~= g.to then
      g.v += (g.to - g.v) * (1 - exp(-dt * g.k)) if math.abs(g.v - g.to) < 0.002 then g.v = g.to end g.set(g.v)
    elseif g.dead then g.dead() table.remove(glides, i) end
  end
end
end
