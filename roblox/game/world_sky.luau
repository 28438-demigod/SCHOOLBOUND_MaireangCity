-- Made from the web game's src/world/sky.js by roblox/tools/build.mjs. Change that file, not this one.
--!nocheck
--!nolint
return function(R, M, W)
local E = M["world/sky"]
local len, ix, T, S, add, iter, nan = R.len, R.ix, R.T, R.S, R.add, R.iter, 0 / 0
local function round(x) return math.floor(x + 0.5) end
local function trunc(x) return x < 0 and math.ceil(x) or math.floor(x) end
local function hypot(a, b) return math.sqrt(a * a + b * b) end
local random = R.random
  local smooth = M["core/util"].smooth
  local KEYS = { { 0, 793152, 2241634, 3359846, 0, 0.46, 1845836 }, { 300, 859204, 2504810, 4478327, 0, 0.46, 2109012 }, { 345, 3428478, 15769712, 16751192, 0.7, 0.42, 12884616 }, { 420, 4159688, 13163246, 16771276, 2, 0.75, 12176866 }, { 720, 3108040, 13623796, 16774890, 2.6, 0.9, 12900332 }, { 990, 3830982, 14082796, 16772822, 2.4, 0.85, 13293798 }, { 1080, 3889802, 15900768, 16749128, 1.3, 0.6, 13801594 }, { 1125, 1779024, 6965352, 8930406, 0.12, 0.42, 3813456 }, { 1200, 793152, 2241634, 3359846, 0, 0.44, 1845836 }, { 1440, 793152, 2241634, 3359846, 0, 0.46, 1845836 } }
  E.KEYS = KEYS
  local DAY = { 480, 960 }
  local function dayLight(_, m)
    return if (m or nan) >= (DAY[1] or nan) and (m or nan) <= (DAY[2] or nan) then m else DAY[2] - (DAY[2] - DAY[1]) * smooth(nil, math.fmod(m - DAY[2] + 1440, 1440) / (1440 - DAY[2] + DAY[1]))
  end
  E.dayLight = dayLight
end
