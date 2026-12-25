-- Made from the web game's src/entities/body.js by roblox/tools/build.mjs. Change that file, not this one.
--!nocheck
--!nolint
return function(R, M, W)
local E = M["entities/body"]
local len, ix, T, S, add, iter, nan = R.len, R.ix, R.T, R.S, R.add, R.iter, 0 / 0
local function round(x) return math.floor(x + 0.5) end
local function trunc(x) return x < 0 and math.ceil(x) or math.floor(x) end
local function hypot(a, b) return math.sqrt(a * a + b * b) end
local random = R.random
  local BONES = { "root", "hips", "spine", "head", "armL", "foreL", "armR", "foreR", "thighL", "shinL", "footL", "thighR", "shinR", "footR", "fistL", "fistR", "lapL", "lapR" }
  E.BONES = BONES
  local JOINT = R.ord({ ankle = 0.045, knee = 0.285, hip = 0.52, waist = 0.6, chest = 0.72, shoulder = 0.805, neck = 0.852, headC = 0.925, elbow = 0.64, wrist = 0.495, knuckle = 0.444, hx = 0.048 }, "ankle|knee|hip|waist|chest|shoulder|neck|headC|elbow|wrist|knuckle|hx")
  E.JOINT = JOINT
  local function shoulderX(_, o) return (if o.female then 0.0905 else 0.104) * math.pow(o.build, 0.95) * (if (o.shoulders or 0) ~= 0 then o.shoulders else 1) end
  E.shoulderX = shoulderX
end
