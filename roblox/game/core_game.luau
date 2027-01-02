-- Made from the web game's src/core/game.js by roblox/tools/build.mjs. Change that file, not this one.
--!nocheck
--!nolint
return function(R, M, W)
local E = M["core/game"]
local len, ix, T, S, add, iter, nan = R.len, R.ix, R.T, R.S, R.add, R.iter, 0 / 0
local function round(x) return math.floor(x + 0.5) end
local function trunc(x) return x < 0 and math.ceil(x) or math.floor(x) end
local function hypot(a, b) return math.sqrt(a * a + b * b) end
local random = R.random
  local G = R.ord(R.nul({
    scene = nil,
    camera = nil,
    renderer = nil,
    physics = nil,
    input = nil,
    audio = nil,
    world = nil,
    sky = nil,
    player = nil,
    npcs = nil,
    vehicles = nil,
    clock = nil,
    conduct = nil,
    missions = nil,
    state = nil,
    hud = nil,
    ui = nil,
    time = 0,
    paused = false,
    running = false,
    touch = false,
    quality = "medium",
    see = { far = 170, step = 45, one = 3, limbs = 90 },
    events = R.Map.new(),
    on = function(self, name, fn)
    if not T(self.events:has(name)) then
      self.events:set(name, R.Set.new())
    end
    self.events:get(name):add(fn)
    return function(_) return self.events:get(name):delete(fn) end
  end,
    emit = function(self, name, ...)
    local args = { ... }
    local s = self.events:get(name)
    if T(s) then
      for _, fn in R.arr(s, true) do
        fn(nil, R.unpack(args))
      end
    end
  end
  }, "scene|camera|renderer|physics|input|audio|world|sky|player|npcs|vehicles|clock|conduct|missions|state|hud|ui"), "scene|camera|renderer|physics|input|audio|world|sky|player|npcs|vehicles|clock|conduct|missions|state|hud|ui|time|paused|running|touch|quality|see|events|on|emit")
  E.G = G
end
