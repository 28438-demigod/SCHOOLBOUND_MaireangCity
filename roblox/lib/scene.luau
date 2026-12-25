--!nocheck
-- Puts up what tools/scene.mjs wrote down of the school: the ground as terrain, everything else as parts. What is
-- small is only there when the player is near.
return function(R, M, W)
local E = M["lib/scene"]
local X, S = W.P.rbx, W.P.studs
local Instance, Enum, Color3, V3, CF, UDim2 = X.Instance, X.Enum, X.Color3, X.Vector3, X.CFrame, X.UDim2
local Sign = M["lib/sign"]
local AT, N = nil, 92
local byte, floor, max, min, abs, cos, sin, pi = string.byte, math.floor, math.max, math.min, math.abs, math.cos, math.sin, math.pi

-- templates: a part of each kind for each look, copied for every piece
local looks, moulds = nil, {}
local Mat = Enum.Material
local function dress(p, l)
  p.Anchored = true p.CanCollide = false p.CanTouch = false p.CanQuery = false p.Massless = true
  p.Material = Mat[l.m] p.Color = Color3.fromRGB(l.c[1], l.c[2], l.c[3]) p.Transparency = l.t or 0 p.Reflectance = l.r or 0 p.CastShadow = false
end
function E.mould(kind) -- "b" block, "c" cylinder (along x), "s" round, "w" wedge
  local p = Instance.new(if kind == "w" then "WedgePart" else "Part")
  if kind ~= "w" then p.TopSurface = Enum.SurfaceType.Smooth p.BottomSurface = Enum.SurfaceType.Smooth end
  if kind == "c" then p.Shape = Enum.PartType.Cylinder elseif kind == "o" then p.Shape = Enum.PartType.Ball elseif kind == "s" then local m = Instance.new("SpecialMesh") m.MeshType = Enum.MeshType.Sphere m.Parent = p end
  return p
end
local function mould(kind, look)
  local row = moulds[kind] if not row then row = {} moulds[kind] = row end
  local p = row[look] if not p then p = E.mould(kind) dress(p, looks[look]) row[look] = p end
  return p
end

local folder, cells, list = nil, {}, {}
local FAR = { [1] = 125, [2] = 42 } -- metres from which the small and the tiny are there
local function home(layer, x, z)
  if layer == 0 then return folder end
  local size = if layer == 1 then 32 else 20 local i, j = floor(x / size), floor(z / size) local k = layer .. "," .. i .. "," .. j
  local c = cells[k] if not c then c = { folder = Instance.new("Folder"), x = (i + 0.5) * size, z = (j + 0.5) * size, far = FAR[layer], on = false } c.folder.Name = k cells[k] = c table.insert(list, c) end
  return c.folder
end

local TREE = {
  { m = Mat.LeafyGrass, c = { 0.25, 0.47, 0.2 }, t = { 0.55, 0.52, 0.47 } }, { c = { 0.23, 0.45, 0.18 }, t = { 0.4, 0.3, 0.22 } }, { c = { 0.28, 0.55, 0.22 }, t = { 0.4, 0.3, 0.2 } }, { c = { 0.28, 0.53, 0.2 }, t = { 0.42, 0.32, 0.24 } },
  { c = { 0.35, 0.58, 0.22 }, t = { 0.55, 0.48, 0.38 } }, { c = { 0.47, 0.67, 0.26 }, t = { 0.45, 0.55, 0.3 } }, { c = { 0.23, 0.47, 0.19 }, t = { 0.4, 0.33, 0.26 } }, { c = { 0.27, 0.55, 0.22 }, t = { 0.5, 0.46, 0.4 } }
}
-- the ground: columns of terrain, 32 × 32 at a time
local function ground(text, D, h, step)
  local x0, z0, nx, nz, vox = table.unpack(D) local soil = buffer.create(nx * nz)
  do local i, k, n = 1, 0, #text while i <= n do local v, r = AT[byte(text, i)], AT[byte(text, i + 1)] i += 2 if r == 0 then r = AT[byte(text, i)] * N + AT[byte(text, i + 1)] i += 2 end buffer.fill(soil, k, v, r) k += r end end
  local KIND = { [0] = Mat.Grass, Mat.Ground, Mat.LeafyGrass, Mat.Sand } local AIR = Mat.Air
  local B, OY = 32, 4 / S
  for cz = 0, nz - 1, B do
    for cx = 0, nx - 1, B do
      local wx, wz = min(B, nx - cx), min(B, nz - cz) local top, lo, hi = {}, math.huge, -math.huge
      for i = 1, wx do local row = table.create(wz) for j = 1, wz do local s = buffer.readu8(soil, (cz + j - 1) * nx + cx + i - 1) local y = h(x0 + (cx + i - 0.5) * vox, z0 + (cz + j - 0.5) * vox) - (if s >= 8 then 0.36 elseif s >= 4 then 0.1 else 0) y /= OY row[j] = y if y < lo then lo = y end if y > hi then hi = y end end top[i] = row end
      local y0, y1 = floor(lo) - 2, floor(hi) + 1 local ny = y1 - y0 + 1 local mats, occ = table.create(wx), table.create(wx)
      for i = 1, wx do
        local m, o = table.create(ny), table.create(ny) for y = 1, ny do m[y] = table.create(wz, AIR) o[y] = table.create(wz, 0) end mats[i], occ[i] = m, o
        for j = 1, wz do
          local t, kind = top[i][j] - y0, KIND[buffer.readu8(soil, (cz + j - 1) * nx + cx + i - 1) % 4] local full = floor(t)
          for y = 1, full do m[y][j] = kind o[y][j] = 1 end
          local f = t - full if f > 0.02 then m[full + 1][j] = kind o[full + 1][j] = f end
        end
      end
      X.writeVoxels(V3.new((x0 / vox + cx) * 4, y0 * 4, (z0 / vox + cz) * 4), V3.new(wx * 4, ny * 4, wz * 4), mats, occ)
    end
    step(cz / nz)
  end
  X.soilColours({ [Mat.Grass] = Color3.fromRGB(98, 132, 62), [Mat.Ground] = Color3.fromRGB(158, 128, 90), [Mat.LeafyGrass] = Color3.fromRGB(140, 146, 80), [Mat.Sand] = Color3.fromRGB(176, 164, 140) })
end

local function trees(text, step)
  local i, n, num = 1, #text, nil
  num = function(k) local v = 0 for _ = 1, k do v = v * N + AT[byte(text, i)] i += 1 end return v end
  local bark, leaf = {}, {}
  local function put(kind, look, size, cf) local p = kind:Clone() p.Color = look p.Size = size * S p.CFrame = CF.new(cf.Position * S) * cf.Rotation p.Parent = folder return p end
  local function m(k, mat) local p = E.mould(k) dress(p, { m = mat, c = { 255, 255, 255 } }) return p end
  local trunk, ball, egg, blade = m("c", "Wood"), m("o", "LeafyGrass"), m("s", "LeafyGrass"), m("b", "Grass") trunk.CastShadow = true ball.CastShadow = true egg.CastShadow = true
  local up, count = CF.Angles(0, 0, pi / 2), 0
  while i <= n do
    local T = num(1) + 1 local x, y, z, th, tr, cr, ch, rot, tint, wide = num(3) / 100 - 900, num(3) / 100 - 100, num(3) / 100 - 900, num(2) / 100, num(2) / 400, num(2) / 100, num(2) / 100, num(2) / 1000, num(1) / 60, byte(text, i) == 49 i += 1
    local d = TREE[T] local c, b = Color3.new(d.c[1] * tint, d.c[2] * tint, d.c[3] * tint), Color3.new(d.t[1] * tint, d.t[2] * tint, d.t[3] * tint) local c2 = Color3.new(d.c[1] * tint * 0.86, d.c[2] * tint * 0.88, d.c[3] * tint * 0.86)
    if wide then cr *= 1.5 end
    if th > 0 then put(trunk, b, V3.new(th + 0.5, tr * 1.7, tr * 1.7), CF.new(x, y + th / 2 - 0.05, z) * up) end
    local t = y + th local function at(k, r) return x + cos(rot + k) * r, z + sin(rot + k) * r end
    if T == 1 or T == 2 then
      put(ball, c2, V3.one * cr * 1.75, CF.new(x, t + ch * 0.12, z)) local ax, az = at(0, cr * 0.42) put(ball, c, V3.one * cr * 1.5, CF.new(ax, t + ch * 0.75, az)) if not wide then ax, az = at(3, cr * 0.45) put(ball, c, V3.one * cr * 1.25, CF.new(ax, t + ch * 0.5, az)) end
    elseif T == 3 then put(egg, c, V3.new(cr * 2, ch * 1.7, cr * 1.8), CF.new(x, y + ch * 0.45, z) * CF.Angles(0, rot, 0))
    elseif T == 4 then
      put(egg, c2, V3.new(cr * 2, ch * 1.5, cr * 1.9), CF.new(x, t + ch * 0.45, z)) for k = 0, 3 do local ax, az = at(k * 1.57, cr * 0.55) put(ball, if k % 2 == 0 then c else c2, V3.one * cr * (0.95 + k % 3 * 0.1), CF.new(ax, t + ch * (0.35 + k % 2 * 0.35), az)) end
    elseif T == 7 then for k = 0, 4 do local r = cr * (1.95 - k * 0.32) put(ball, if k % 2 == 0 then c2 else c, V3.one * r, CF.new(x, t + ch * (0.1 + k * 0.42), z)) end
    elseif T == 8 then for k = 0, 3 do local r = cr * (2 - k * 0.45) local ax, az = at(k * 2, 0.15) put(egg, if k % 2 == 0 then c2 else c, V3.new(r, ch * 0.75, r), CF.new(ax, t - 0.3 + k * ch * 0.95, az)) end
    else -- palms and bananas: leaves that arch over
      local f, l, w = if T == 5 then 9 else 6, (if T == 5 then 3.2 else 2.6) * cr, if T == 5 then 0.5 else 0.62
      for k = 0, f - 1 do
        local a, el = rot + k / f * 2 * pi, if T == 5 then 0.35 - k % 2 * 0.25 else 0.8 - k % 3 * 0.25 local c0 = CF.new(x, t, z) * CF.Angles(0, a, 0)
        local p = c0 * CF.Angles(-el, 0, 0) put(blade, c, V3.new(w, 0.04, l * 0.55), p * CF.new(0, 0, l * 0.27)) p *= CF.new(0, 0, l * 0.53) * CF.Angles(el + 0.55, 0, 0) put(blade, c2, V3.new(w * 0.75, 0.04, l * 0.55), p * CF.new(0, 0, l * 0.26))
      end
    end
    count += 1 if count % 300 == 0 then step(count / 1700) end
  end
end

function E.build(whole, step) -- whole(name): a file of roblox/world in one piece
  AT = M["lib/world"].AT
  local D = W.JSONDecode(whole("looks")) looks = D.looks
  folder = Instance.new("Folder") folder.Name = "School"
  local turns, text = {}, whole("turns")
  local function read(s, i, k) local v = 0 for j = i, i + k - 1 do v = v * N + AT[byte(s, j)] end return v end
  for i = 1, #text, 12 do table.insert(turns, CF.new(0, 0, 0, read(text, i, 3) / 389000 - 1, read(text, i + 3, 3) / 389000 - 1, read(text, i + 6, 3) / 389000 - 1, read(text, i + 9, 3) / 389000 - 1)) end
  local signs = W.JSONDecode(whole("signs")) local shows = {} for _, s in signs.at do shows[s[2] + 1] = s[1] + 1 end
  text = whole("scene") local n, count = D.n, 0
  for i = 1, #text, 25 do
    count += 1
    local kind, layer, look = string.sub(text, i, i), byte(text, i + 1) - 48, read(text, i + 2, 2) + 1
    local x, y, z = read(text, i + 4, 3) / 400 - 900, read(text, i + 7, 3) / 400 - 900, read(text, i + 10, 3) / 400 - 900
    local sx, sy, sz = read(text, i + 13, 3) / 400, read(text, i + 16, 3) / 400, read(text, i + 19, 3) / 400
    if kind == "s" and abs(sx - sy) < 0.03 * sx and abs(sx - sz) < 0.03 * sx then kind = "o" sy = sx sz = sx end
    local p = mould(kind, look):Clone() p.Size = V3.new(sx * S, sy * S, sz * S) p.CFrame = CF.new(x * S, y * S, z * S) * turns[read(text, i + 22, 3) + 1]
    if layer == 0 and max(sx, sy, sz) > 1.6 then p.CastShadow = true end
    local pic = shows[count] p.Parent = home(if pic then 0 else layer, x, z)
    if pic then Sign.onPart(p, signs.pics[pic], math.clamp(max(sx, sy) * 45, 25, 140), if D.looks[look].c and signs.pics[pic].face then Enum.NormalId.Top else nil) end
    if looks[look].lamp then E.lamps = E.lamps or {} table.insert(E.lamps, p) end
    if count % 1500 == 0 then step(count / n * 0.5) end
  end
  trees(whole("trees"), function(k) step(0.5 + k * 0.15) end)
  folder.Parent = X.stage
  ground(whole("soil"), D.soil, M["core/game"].G.terrain.height, function(k) step(0.65 + k * 0.35) end)
end

-- what is small comes and goes with the player; a few cells looked at a frame, few of them moved
local turn = 0
function E.update(x, z, all)
  local moved, n = 0, #list
  for _ = 1, if all then n else min(n, 24) do
    turn = turn % n + 1 local c = list[turn] local dx, dz = c.x - x, c.z - z local d = dx * dx + dz * dz
    if c.on then if d > (c.far + 12) ^ 2 then c.on = false c.folder.Parent = nil moved += 1 end elseif d < c.far ^ 2 then c.on = true c.folder.Parent = folder moved += 1 end
    if moved >= 3 and not all then break end
  end
end
end
