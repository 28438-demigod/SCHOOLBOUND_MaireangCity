-- Made from the web game's src/entities/prints.js by roblox/tools/build.mjs. Change that file, not this one.
--!nocheck
--!nolint
return function(R, M, W)
local E = M["entities/prints"]
local len, ix, T, S, add, iter, nan = R.len, R.ix, R.T, R.S, R.add, R.iter, 0 / 0
local function round(x) return math.floor(x + 0.5) end
local function trunc(x) return x < 0 and math.ceil(x) or math.floor(x) end
local function hypot(a, b) return math.sqrt(a * a + b * b) end
local random = R.random
  local PRINT_SHIRT = R.ord({ farm = "#17181c", optic = "#18305f", che = "#b5161f" }, "farm|optic|che")
  E.PRINT_SHIRT = PRINT_SHIRT
end
