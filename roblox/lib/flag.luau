--!nocheck
-- The flag on the school's pole: strips one behind the other that swing like the web game's cloth.
return function(R, M, W)
local THREE = M["lib/three"]
local G = M["core/game"].G
local A = M["game/activities"].Activities
local CF = W.CFrame
local BANDS = { { 0xa51931, 0.2 }, { 0xf4f5f8, 0.2 }, { 0x2d2a4a, 0.4 }, { 0xf4f5f8, 0.2 }, { 0xa51931, 0.2 } }
local N, WIDE, HIGH = 6, 1.8, 1.2
function A:buildFlag()
  local sp = G.world.spots.flagpole
  local g = THREE.Group.new() g.position:set(sp[1] + 0.1, 12, sp[3])
  self.strips = {}
  for i = 1, N do
    local y, prims = HIGH / 2, {}
    for _, b in BANDS do table.insert(prims, THREE.prim("box", WIDE / N + 0.01, b[2], 0.02, CF.new(0, y - b[2] / 2, 0), THREE.Color.new(b[1]))) y -= b[2] end
    local m = THREE.Mesh.new(THREE.geo(prims), M["lib/builder"].litMat(nil, {})) g:add(m) self.strips[i] = m
  end
  -- what the web game moves: the corners of a sheet, nine across and two down; `z` of each is the swing
  local strips = self.strips
  g.geometry = { attributes = { position = { array = {}, count = 0 } } }
  self.scene:add(g) self.flag = g self.flagBase = {} self.flagY = 12
  local place = g.place
  function g:place() -- (every time it is drawn)
    local x0, z0 = 0.05, 0
    for i, m in strips do
      local x1 = 0.05 + WIDE * i / N local z1 = math.sin(x1 * 3 - G.time * 5) * 0.08 * x1
      m.position:set((x0 + x1) / 2, 0, (z0 + z1) / 2) m.rotation.y = -math.atan2(z1 - z0, x1 - x0) x0, z0 = x1, z1
    end
    return place(self)
  end
end
end
