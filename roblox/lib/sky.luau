--!nocheck
-- The time of day, the weather and what stands over one's head (src/world/sky.js). render.luau turns `now` into
-- Roblox's own sky, sun and fog.
return function(R, M, W)
local E = M["lib/sky"]
local G = M["core/game"].G
local THREE = M["lib/three"]
local KEYS, dayLight = M["world/sky"].KEYS, M["world/sky"].dayLight
local rng = M["core/util"].rng
local clamp = math.clamp
local C = THREE.Color
local grey, c1, c2 = C.new(0x8a939c), C.new(), C.new()
local World = M["lib/world"]

local Sky = R.class("Sky") E.Sky = Sky
Sky.constructor = function(self)
  self.r = rng(nil, 5) self.time = 0 self.rain = 0 self.rainTarget = 0 self.weatherTimer = 600 self.cover = 0.45
  self.dayFactor = 1 self.alwaysDay = false self.lampSprites = {} self.now = { top = C.new(), horizon = C.new(), sun = C.new(), fog = C.new(), sunI = 2, amb = 0.8, night = 0, minute = 720, lamp = 0 }
  for i, l in G.world.lamps do self.lampSprites[i] = { x = l[1], y = l[2], z = l[3], k = l[4] or 0, visible = true } end
end
function Sky:topAt(x, z)
  local h = G.world.spots.home local r = h and h.roof if r and x > r[1] and x < r[2] and z > r[3] and z < r[4] then return r[5] end -- (our house lies beyond the picture of the roofs)
  return World.topAt(x, z)
end
function Sky:covered(x, y, z) return self:topAt(x, z) > y end
function Sky:setShadows(on) self.shadows = on end
function Sky:setAlwaysDay(on) self.alwaysDay = R.T(on) end
function Sky:update(dt, minute)
  self.time += dt
  if self.alwaysDay then minute = dayLight(nil, minute) end
  local a, b = KEYS[1], KEYS[2]
  for i = 1, #KEYS - 1 do if minute >= KEYS[i][1] and minute <= KEYS[i + 1][1] then a, b = KEYS[i], KEYS[i + 1] break end end
  local d = b[1] - a[1] local t = clamp((minute - a[1]) / (if d == 0 then 1 else d), 0, 1) t = t * t * (3 - 2 * t)
  local n, rain = self.now, self.rain
  local function col(k, out) return out:setHex(a[k]):lerp(c2:setHex(b[k]), t) end
  col(2, n.top):lerp(grey, rain * 0.6) col(3, n.horizon):lerp(grey, rain * 0.5) col(4, n.sun) col(7, n.fog):lerp(grey, rain * 0.5)
  n.sunI = (a[5] + (b[5] - a[5]) * t) * (1 - rain * 0.7) n.amb = (a[6] + (b[6] - a[6]) * t) * (1 - rain * 0.25)
  n.fogFar = 620 + (230 - 620) * rain n.minute = minute n.rain = rain
  n.night = 1 - clamp((n.sunI - 0.05) / 0.6, 0, 1) self.dayFactor = 1 - n.night
  -- occasional southern-Thai showers
  if R.T(self.net) then -- (several players: a new weather every seven minutes by the clock they share, the same for all of them)
    local k = self.net(nil) // 420
    if k ~= self.spell then
      local r, first = rng(nil, k % 100000 * 7 + 5), self.spell == nil r() self.spell = k
      self.rainTarget = if r() < 0.28 then 0.6 + r() * 0.4 else 0 if self.forceWeather then self.rainTarget = self.forceWeather end self.coverTarget = 0.3 + r() * 0.35
      if first then self.rain = self.rainTarget self.cover = self.coverTarget end
    end
    self.weatherTimer = 240
  else self.weatherTimer -= dt end
  if self.weatherTimer <= 0 then
    self.weatherTimer = 240 + self.r() * 420
    self.rainTarget = if self.r() < 0.28 then 0.6 + self.r() * 0.4 else 0
    if self.forceWeather then self.rainTarget = self.forceWeather end
    self.coverTarget = 0.3 + self.r() * 0.35
  end
  if self.coverTarget then self.cover += (self.coverTarget - self.cover) * math.min(1, dt * 0.02) end
  self.rain += (self.rainTarget - self.rain) * math.min(1, dt * 0.15)
  n.lamp = if n.night > 0.5 or rain > 0.7 then 1 else 0
end
end
