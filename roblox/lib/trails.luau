--!nocheck
-- What a shot leaves behind it in the air (src/game/trails.js): there a ribbon of triangles, here thin glowing bars
-- for a bullet's light, white ones for the wind of a pellet and soft grey balls for smoke, out of one small store.
return function(R, M, W)
local G = M["core/game"].G
local T = M["game/trails"].Trails
local X = W.P.rbx
local CF, V3, Color3, Enum, Instance = X.CFrame, X.Vector3, X.Color3, X.Enum, X.Instance
local S, MOST, AWAY = W.P.studs, 70, CF.new(0, -4000, 0)
local KIND = { light = { 0.045, Color3.fromRGB(255, 222, 130), 0.1 }, spark = { 0.04, Color3.fromRGB(255, 160, 50), 0.1 }, wind = { 0.035, Color3.fromRGB(250, 252, 255), 0.35 }, smoke = { 0.2, Color3.fromRGB(86, 86, 88), 0.45 } }

T.constructor = function(self) self.list = {} self.bars = {} self.used = 0 end
local function bar(self, i)
  local p = self.bars[i]
  if not p then
    p = Instance.new("Part") p.Anchored = true p.CanCollide = false p.CanQuery = false p.CanTouch = false p.CastShadow = false p.Massless = true p.TopSurface = Enum.SurfaceType.Smooth p.BottomSurface = Enum.SurfaceType.Smooth
    p.Parent = M["lib/render"].home self.bars[i] = p
  end
  return p
end
function T:update()
  if #self.list == 0 and self.used == 0 then return end
  local now, n, keep = G.time, 0, {}
  for _, t in self.list do
    local K, p = t.K, t.pts local life, c = K.life, 1
    while c <= #p and now - p[c + 3] > life do c += 5 end
    if c > #p and not t.done then c = #p - 4 end
    if c > 1 then local m = #p - c + 1 table.move(p, c, #p, 1) for i = #p, m + 1, -1 do p[i] = nil end end
    if #p > 0 and not (t.done and #p <= 5 and now - p[4] > 0.05) then table.insert(keep, t) end
    local look, smoke = KIND[t.kind], t.kind == "smoke"
    -- a bullet's whole way is a few long bars: the more places it has been, the more of them go together
    local count = #p / 5 local step = math.max(1, math.ceil(count / 16))
    for i = 1, count - 1, step do
      if n >= MOST then break end
      local j = math.min(count, i + step) local a, b = (i - 1) * 5, (j - 1) * 5
      local age = math.clamp((now - p[b + 4]) / life, 0, 1) local q, r = V3.new(p[a + 1], p[a + 2], p[a + 3]), V3.new(p[b + 1], p[b + 2], p[b + 3]) local d = (r - q).Magnitude
      if d > 1e-3 then
        n += 1 local o = bar(self, n) local w = look[1]
        if smoke then local s = (w + 0.42 * math.sqrt(age)) * S o.Shape = Enum.PartType.Ball o.Material = Enum.Material.SmoothPlastic o.Size = V3.new(s, s, s) o.CFrame = CF.new((q + r) / 2 * S + V3.new(0, K.rise * age * age * S, 0))
        else w *= (1 - 0.6 * age) * S o.Shape = Enum.PartType.Block o.Material = Enum.Material.Neon o.Size = V3.new(w, w, d * S) o.CFrame = CF.lookAt((q + r) / 2 * S, r * S) end
        o.Color = look[2] o.Transparency = look[3] + (1 - look[3]) * age
      end
    end
  end
  self.list = keep
  for i = n + 1, self.used do self.bars[i].CFrame = AWAY end self.used = n
end
end
