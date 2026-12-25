--!nocheck
-- Puts up what tools/scene.mjs wrote down of the school, the ground too: all of it is parts. (Roblox's own terrain is made
-- of cells of four studs: floors and feet sank into it.) What is small is only there when the player is near.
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
-- Metres from which things are there, at the four levels of detail (0 the best, 3 for the slowest phones): the small, the
-- tiny, what is up to 3.5 m large, and trees. The ground and all that is large are always there.
local FAR = { { 125, 105, 80, 60 }, { 42, 36, 28, 22 }, { 330, 230, 150, 100 }, { 1e6, 520, 290, 180 } }
local SIZE, level = { 32, 20, 48, 64 }, 0
local function home(layer, x, z)
  if layer == 0 then return folder end
  local size = SIZE[layer] local i, j = floor(x / size), floor(z / size) local k = layer .. "," .. i .. "," .. j
  local c = cells[k] if not c then c = { folder = Instance.new("Folder"), x = (i + 0.5) * size, z = (j + 0.5) * size, layer = layer, far = FAR[layer][level + 1], on = false } c.folder.Name = k cells[k] = c table.insert(list, c) end
  return c.folder
end
function E.level(k) level = k for _, c in list do c.far = FAR[c.layer][k + 1] end end
function E.count() local n = #folder:GetChildren() - #list for _, c in list do if c.on then n += #c.folder:GetChildren() + 1 end end return max(0, n) end

-- leaves and trunk of each kind of tree (lib/world.luau tells which is which); blocks, as everything here
local TREE = {
  { c = { 0.35, 0.67, 0.23 }, t = { 0.62, 0.55, 0.46 } }, { c = { 0.31, 0.64, 0.21 }, t = { 0.52, 0.37, 0.26 } }, { c = { 0.4, 0.75, 0.27 }, t = { 0.5, 0.36, 0.24 } }, { c = { 0.29, 0.61, 0.2 }, t = { 0.54, 0.4, 0.29 } },
  { c = { 0.44, 0.76, 0.25 }, t = { 0.65, 0.55, 0.42 } }, { c = { 0.57, 0.83, 0.28 }, t = { 0.52, 0.65, 0.34 } }, { c = { 0.24, 0.6, 0.25 }, t = { 0.5, 0.4, 0.3 } }, { c = { 0.36, 0.71, 0.24 }, t = { 0.58, 0.52, 0.45 } }
}
local function trees(text, step)
  local i, n, num = 1, #text, nil
  num = function(k) local v = 0 for _ = 1, k do v = v * N + AT[byte(text, i)] i += 1 end return v end
  local grove = folder
  local function put(kind, look, size, cf) local p = kind:Clone() p.Color = look p.Size = size * S p.CFrame = CF.new(cf.Position * S) * cf.Rotation p.Parent = grove return p end
  local function m(k, mat) local p = E.mould(k) dress(p, { m = mat, c = { 255, 255, 255 } }) return p end
  local trunk, leaf, blade = m("c", "Wood"), m("b", "SmoothPlastic"), m("b", "SmoothPlastic") trunk.CastShadow = true leaf.CastShadow = true
  local up, count = CF.Angles(0, 0, pi / 2), 0
  while i <= n do
    local T = num(1) + 1 local x, y, z, th, tr, cr, ch, rot, tint, wide = num(3) / 100 - 900, num(3) / 100 - 100, num(3) / 100 - 900, num(2) / 100, num(2) / 400, num(2) / 100, num(2) / 100, num(2) / 1000, num(1) / 60, byte(text, i) == 49 i += 1
    grove = home(4, x, z) local d = TREE[T] local c, b = Color3.new(d.c[1] * tint, d.c[2] * tint, d.c[3] * tint), Color3.new(d.t[1] * tint, d.t[2] * tint, d.t[3] * tint) local c2 = Color3.new(d.c[1] * tint * 0.86, d.c[2] * tint * 0.88, d.c[3] * tint * 0.86)
    if wide then cr *= 1.5 end
    if th > 0 then put(trunk, b, V3.new(th + 0.5, tr * 1.7, tr * 1.7), CF.new(x, y + th / 2 - 0.05, z) * up) end
    local t = y + th local function at(k, r) return x + cos(rot + k) * r, z + sin(rot + k) * r end
    local c3 = Color3.new(min(1, c.R * 1.13 + 0.02), min(1, c.G * 1.1 + 0.02), min(1, c.B * 1.13)) local function block(col, w, high, l, x1, y1, z1, a) put(leaf, col, V3.new(w, high, l), CF.new(x1, y1, z1) * CF.Angles(0, a, 0)) end
    if T == 1 or T == 2 then
      block(c2, cr * 1.85, cr * 1.05, cr * 1.6, x, t + ch * 0.12, z, rot) local ax, az = at(0, cr * 0.4) block(c, cr * 1.45, cr, cr * 1.5, ax, t + ch * 0.12 + cr * 0.62, az, rot + 0.5) if not wide then ax, az = at(3, cr * 0.35) block(c3, cr * 1.05, cr * 0.7, cr * 1.05, ax, t + ch * 0.12 + cr * 1.2, az, rot + 1.1) end
    elseif T == 3 then block(c, cr * 1.6, ch * 1.35, cr * 1.45, x, y + ch * 0.5, z, rot) local ax, az = at(1, cr * 0.45) block(c3, cr * 1.05, ch * 0.95, cr * 1.05, ax, y + ch * 0.42, az, rot + 0.7)
    elseif T == 4 then
      block(c2, cr * 1.85, ch * 0.95, cr * 1.75, x, t + ch * 0.3, z, rot) local ax, az = at(0.8, cr * 0.3) block(c, cr * 1.5, ch * 0.7, cr * 1.6, ax, t + ch * 0.72, az, rot + 0.6) ax, az = at(3.6, cr * 0.25) block(c3, cr * 1.05, ch * 0.55, cr * 1.1, ax, t + ch * 1.1, az, rot + 1.2)
    elseif T == 7 then for k = 0, 3 do local r = cr * (1.75 - k * 0.38) block(if k % 2 == 0 then c2 elseif k == 1 then c else c3, r, ch * 0.62, r, x, t + ch * (0.15 + k * 0.5), z, rot + k * 0.6) end
    elseif T == 8 then for k = 0, 2 do local r = cr * (1.85 - k * 0.5) local ax, az = at(k * 2, 0.15) block(if k == 0 then c2 elseif k == 1 then c else c3, r, ch * 0.62, r, ax, t - 0.3 + k * ch * 1.1, az, rot + k * 0.7) end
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
  for i = 1, #text, 30 do
    count += 1
    local kind, layer, look = string.sub(text, i, i), byte(text, i + 1) - 48, read(text, i + 2, 2) + 1
    local x, y, z = read(text, i + 4, 4) / 40000 - 900, read(text, i + 8, 3) / 5000 - 50, read(text, i + 11, 4) / 40000 - 900
    local sx, sy, sz = read(text, i + 15, 4) / 40000, read(text, i + 19, 4) / 40000, read(text, i + 23, 4) / 40000
    if kind == "s" and abs(sx - sy) < 0.03 * sx and abs(sx - sz) < 0.03 * sx then kind = "o" sy = sx sz = sx end
    local p = mould(kind, look):Clone() p.Size = V3.new(sx * S, sy * S, sz * S) p.CFrame = CF.new(x * S, y * S, z * S) * turns[read(text, i + 27, 3) + 1]
    if layer == 0 and not looks[look].flat then local m = max(sx, sy, sz) if m > 1.6 then p.CastShadow = true end if m < 3.5 then layer = 3 end end
    local pic = shows[count] p.Parent = home(if pic then 0 else layer, x, z)
    if pic then Sign.onPart(p, signs.pics[pic], math.clamp(max(sx, sy) * 45, 25, 140), if D.looks[look].c and signs.pics[pic].face then Enum.NormalId.Top else nil) end
    if looks[look].lamp then E.lamps = E.lamps or {} table.insert(E.lamps, p) end
    if count % 1500 == 0 then step(count / n * 0.8) end
  end
  trees(whole("trees"), function(k) step(0.8 + k * 0.2) end)
  folder.Parent = X.stage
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
