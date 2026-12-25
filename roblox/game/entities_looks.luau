-- Made from the web game's src/entities/looks.js by roblox/tools/build.mjs. Change that file, not this one.
--!nocheck
--!nolint
return function(R, M, W)
local E = M["entities/looks"]
local len, ix, T, S, add, iter, nan = R.len, R.ix, R.T, R.S, R.add, R.iter, 0 / 0
local function round(x) return math.floor(x + 0.5) end
local function trunc(x) return x < 0 and math.ceil(x) or math.floor(x) end
local function hypot(a, b) return math.sqrt(a * a + b * b) end
local random = R.random
  local SKIN = M["entities/humanoid"].SKIN
  local WOMEN = { { bust = 1.25, waist = 0.9, hips = 1.04 }, { bust = 0.9, waist = 0.93 }, { bust = 1.1, waist = 0.97, hips = 1.03 }, { bust = 1.3, waist = 0.93, hips = 1.05 } }
  local function villagerLook(self, R_)
    local female = (R_(nil) or nan) < 0.5
    local o = R.nul({
      female = female,
      adult = true,
      skin = R_:pick({ SKIN.light, SKIN.tan, SKIN.tan, SKIN.brown, SKIN.brown, SKIN.dark }),
      hair = R_:pick({ "#111", "#1a1410", "#20160f", "#2a1d12" }),
      build = R_:range(0.92, 1.1),
      height = R_:range(1.55, 1.75),
      hairStyle = if female then "bob" else "short",
      shirt = R_:pick({ "#c0392b", "#2980b9", "#27ae60", "#7f8c8d", "#d35400" }),
      shirtStyle = "tee",
      pants = R_:pick({ "#333", "#4a3b2a", "#2c3e50" }),
      pantsStyle = "long",
      emb = "#fff",
      cap = if T(R_:chance(0.3)) then "#c0392b" else nil
    }, "cap")
    return if female then R.merge(o, WOMEN[math.fmod(round(o.height * 1000), #WOMEN) + 1]) else o
  end
  E.villagerLook = villagerLook
end
