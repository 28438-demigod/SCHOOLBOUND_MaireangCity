-- Made from the web game's src/game/interact.js by roblox/tools/build.mjs. Change that file, not this one.
--!nocheck
--!nolint
return function(R, M, W)
local E = M["game/interact"]
local len, ix, T, S, add, iter, nan = R.len, R.ix, R.T, R.S, R.add, R.iter, 0 / 0
local function round(x) return math.floor(x + 0.5) end
local function trunc(x) return x < 0 and math.ceil(x) or math.floor(x) end
local function hypot(a, b) return math.sqrt(a * a + b * b) end
local random = R.random
  local G = M["core/game"].G
  local Interactions = R.class("Interactions")
  Interactions.constructor = function(self)
    self.items = {}
    self.providers = {}
    self.current = nil
    self.cooldown = 0
  end
  Interactions.add = function(self, item)
    if item.y ~= nil and G.physics then
      local g = G.physics:footing(item.x, item.y, item.z)
      if math.abs(item.y - g) > 1 then
        item.y = g
      end
    end
    R.dyn(self.items, "push", R.O_assign({ r = 1.8, dy = 1.6 }, item))
    return item
  end
  Interactions.remove = function(self, item)
    local i = R.indexOf(self.items, item)
    if (i or nan) >= 0 then
      R.splice(self.items, i, 1)
    end
  end
  Interactions.provider = function(self, fn) R.dyn(self.providers, "push", fn) end
  Interactions.update = function(self, dt)
    self.cooldown -= dt
    local p = G.player
    if p and T(p.vehicle) and p.control and self.riding and (not T(G.ui.modal) or G.ui.modal == "phone") then
      self.current = self:riding()
      self:use(self.current)
      return
    end
    if not p or T(p.vehicle) or (T(p.seat) and T(p.seat.cab)) or (p.roll or 0) ~= 0 or not p.control or T(G.ui.modal) or (T(G.bout) and T(G.bout.on)) then
      self.current = nil
      return
    end
    local px = p.pos.x
    local py = p.pos.y
    local pz = p.pos.z
    local fx = math.sin(p.heading)
    local fz = math.cos(p.heading)
    local best = nil
    local bestScore = math.huge
    local function consider(_, c)
      if T(c.when) and not T(c:when()) then
        return
      end
      local dx = c.x - px
      local dz = c.z - pz
      local d = hypot(dx, dz)
      if d > (c.r or 1.8) or math.abs((c.y or py) - py) > (c.dy or 1.6) then
        return
      end
      local facing = if d > 0.4 then (dx * fx + dz * fz) / d else 1
      if facing < -0.2 and not c.any then
        return
      end
      local score = d * (1.6 - facing) - (if (c.priority or 0) ~= 0 then c.priority else 0)
      if score < bestScore then
        bestScore = score
        best = c
      end
    end
    for _, it in iter(self.items) do
      consider(nil, it)
    end
    for _, fn in self.providers do
      local arr = fn(nil, px, py, pz, fx, fz)
      if T(arr) then
        for _, c in iter(arr) do
          consider(nil, c)
        end
      end
    end
    self.current = best
    self:use(best)
  end
  Interactions.use = function(self, best)
    if not T(best) or (self.cooldown or nan) > 0 or not T(G.input:pressed("interact")) then
      return
    end
    G.input:consume("interact")
    self.cooldown = 0.3
    best:run()
  end
  E.Interactions = Interactions
end
