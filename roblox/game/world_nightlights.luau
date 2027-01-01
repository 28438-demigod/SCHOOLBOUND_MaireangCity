-- Made from the web game's src/world/nightlights.js by roblox/tools/build.mjs. Change that file, not this one.
--!nocheck
--!nolint
return function(R, M, W)
local E = M["world/nightlights"]
local len, ix, T, S, add, iter, nan = R.len, R.ix, R.T, R.S, R.add, R.iter, 0 / 0
local function round(x) return math.floor(x + 0.5) end
local function trunc(x) return x < 0 and math.ceil(x) or math.floor(x) end
local function hypot(a, b) return math.sqrt(a * a + b * b) end
local random = R.random
  local G = M["core/game"].G
  local function torch(self, on)
    if on == nil then
      on = not T(G.torch)
    end
    G.torch = on
    G.audio:click()
    G.hud:notify(if on then "🔦 เปิดไฟฉาย" else "🔦 ปิดไฟฉาย", "", 1.6)
  end
  E.torch = torch
end
