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

local folder, cells, list, wet, stains, nextStain = nil, {}, {}, {}, {}, 0
-- metres at which the streaks on a wall are gone, at the four levels of detail; over the last 16 m before that they fade
local STAIN = { 85, 60, 38, 0, 0 }
-- Metres from which things are there, at the five levels of detail (0 the best, 4: blocks only, for the slowest phones): the small, the
-- tiny, what is up to 3.5 m large, and trees. The ground and all that is large are always there.
-- (Over the last quarter of it they fade, in steps: see `fade`.)
local FAR = { { 160, 140, 110, 90, 50 }, { 52, 46, 38, 30, 0 }, { 400, 300, 220, 165, 115 }, { 900, 640, 420, 290, 190 }, [7] = { 900, 800, 700, 560, 70 }, [8] = { 950, 880, 800, 720, 580 } } -- (7: what is long but thin: rails, frames, wires)
local SIZE, level = { 32, 20, 48, 64, [7] = 64, [8] = 128 }, 0 -- (8: all that is large; it is a kilometre to the market)
-- The ground is there twice, in squares: closely made where the player is, in large pieces further away than this.
local LAND, land, plots, soil = { 180, 155, 130, 110, 75 }, {}, {}, nil
local function plot(layer, x, z)
  local i, j = floor((x - soil[1]) / soil.land), floor((z - soil[2]) / soil.land) local k = i .. "," .. j
  local c = plots[k] if not c then
    c = { x = soil[1] + (i + 0.5) * soil.land, z = soil[2] + (j + 0.5) * soil.land, [5] = Instance.new("Folder"), [6] = Instance.new("Folder"), [9] = Instance.new("Folder"), on = 6, far = LAND[level + 1] }
    c[5].Name = "Land " .. k c[6].Name = "Far land " .. k c[6].Parent = folder plots[k] = c table.insert(land, c)
  end
  return c[layer]
end
local function home(layer, x, z)
  if layer == 0 then return folder end
  local size = SIZE[layer] local i, j = floor(x / size), floor(z / size) local k = layer .. "," .. i .. "," .. j
  local c = cells[k] if not c then c = { folder = Instance.new("Folder"), x = (i + 0.5) * size, z = (j + 0.5) * size, layer = layer, far = FAR[layer][level + 1], on = false, k = 0 } c.folder.Name = k cells[k] = c table.insert(list, c) end
  return c.folder
end
-- at the lowest level nothing has a surface: all is smooth, in its colour (`was`: what it is made of otherwise), some parts a frame
local was, flat, all, next_ = {}, false, nil, 0
local function everything() local l = { X.stage } for _, c in list do table.insert(l, c.folder) end for _, c in land do table.insert(l, c[5]) table.insert(l, c[6]) end local t = {} for _, f in l do if f.Name ~= "Things" then for _, p in f:GetDescendants() do if p:IsA("BasePart") then table.insert(t, p) end end end end return t end
local function change(p)
  if flat then local m = p.Material if m ~= Mat.SmoothPlastic and m ~= Mat.Neon and not was[p] then p.Material = Mat.SmoothPlastic was[p] = m end
  else local m = was[p] if m then was[p] = nil p.Material = m end end
end
local function smooth(n)
  if not all then if flat == (level == 4) or not E.ready then return end flat = level == 4 all = {} local seen = {} for _, f in X.stage:GetChildren() do if f.Name == "Things" then for _, p in f:GetDescendants() do seen[p] = true end end end for _, p in everything() do if not seen[p] then seen[p] = true table.insert(all, p) end end next_ = 0 end
  for _ = 1, n do next_ += 1 local p = all[next_] if not p then all = nil return end
    pcall(change, p) -- (one may have gone by now)
  end
end
function E.level(k) level = k for _, c in list do c.far = FAR[c.layer][k + 1] end for _, c in land do c.far = LAND[k + 1] end M["lib/nature"].level(k) end
function E.count() local n = #folder:GetChildren() for _, c in list do if c.on then n += #c.folder:GetChildren() - 1 end end for _, c in land do n += #c[c.on]:GetChildren() - 1 end return n end

-- where a tree that stands there belongs
local function grove(x, z) return home(4, x, z) end

function E.build(whole, step) -- whole(name): a file of roblox/world in one piece
  AT = M["lib/world"].AT
  local D = W.JSONDecode(whole("looks")) looks = D.looks soil = D.soil soil.land = D.land
  folder = Instance.new("Folder") folder.Name = "School"
  local turns, text = {}, whole("turns")
  local function read(s, i, k) local v = 0 for j = i, i + k - 1 do v = v * N + AT[byte(s, j)] end return v end
  for i = 1, #text, 12 do table.insert(turns, CF.new(0, 0, 0, read(text, i, 3) / 389000 - 1, read(text, i + 3, 3) / 389000 - 1, read(text, i + 6, 3) / 389000 - 1, read(text, i + 9, 3) / 389000 - 1)) end
  local signs = W.JSONDecode(whole("signs")) local shows = {} for _, s in signs.at do shows[s[2] + 1] = s[1] + 1 end
  local rain, at = W.JSONDecode(whole("wet")), 1 -- (which pieces have walls in the rain, and which of their faces)
  text = whole("scene") local n, count = D.n, 0
  for i = 1, #text, 30 do
    count += 1
    local kind, layer, look = string.sub(text, i, i), byte(text, i + 1) - 48, read(text, i + 2, 2) + 1
    local x, y, z = read(text, i + 4, 4) / 22000 - 900, read(text, i + 8, 3) / 3500 - 50, read(text, i + 11, 4) / 22000 - 2300
    local sx, sy, sz = read(text, i + 15, 4) / 40000, read(text, i + 19, 4) / 40000, read(text, i + 23, 4) / 40000
    if kind == "s" and abs(sx - sy) < 0.03 * sx and abs(sx - sz) < 0.03 * sx then kind = "o" sy = sx sz = sx end
    local p = mould(kind, look):Clone() p.Size = V3.new(sx * S, sy * S, sz * S) p.CFrame = CF.new(x * S, y * S, z * S) * turns[read(text, i + 27, 3) + 1]
    if layer == 5 or layer == 6 then -- (the middle of a wedge is not the middle of its box, and that may lie on the edge of a square)
      if kind == "w" then local up, look_ = p.CFrame.UpVector, p.CFrame.LookVector x -= (up.X * sy + look_.X * sz) / 6 z -= (up.Z * sy + look_.Z * sz) / 6 end
      p.Parent = plot(layer, x, z) if count % 1500 == 0 then step(count / n * 0.8) end
      continue
    end
    if layer == 0 and not looks[look].flat then local m = max(sx, sy, sz) if m > 1.6 then p.CastShadow = true end if m < 3.5 then layer = 3 elseif sx + sy + sz - m - min(sx, sy, sz) < 0.25 then layer = 7 end end
    if layer == 0 and max(sx, sy, sz) < 45 then layer = 8 end
    if rain[at] == count - 1 then table.insert(wet, { p, rain[at + 1], sy, x, z }) at += 2 end
    local pic = shows[count] p.Parent = home(if pic then 8 else layer, x, z)
    if pic then Sign.onPart(p, signs.pics[pic], signs.pics[pic].far or math.clamp(max(sx, sy) * 45, 25, 140), if D.looks[look].c and signs.pics[pic].face then Enum.NormalId.Top else nil) end
    if looks[look].lamp then E.lamps = E.lamps or {} table.insert(E.lamps, p) end
    if count % 1500 == 0 then step(count / n * 0.8) end
  end
  local Nature = M["lib/nature"] Nature.hills(folder) Nature.soil(whole("soil"), AT, table.unpack(D.soil)) Nature.trees(whole("trees"), AT, grove, function(k) step(0.8 + k * 0.2) end) Nature.start(folder)
  for i, c in list do c.parts = {} for _, p in c.folder:GetDescendants() do if p:IsA("BasePart") then table.insert(c.parts, p) end end if i % 60 == 0 then step(1) end end -- (now, while each tree is still in its square)
  folder.Parent = X.stage E.ready = true
end

-- Streaks of rain and a green foot on the walls out of doors (a picture that is clear elsewhere), and how dark they are
-- on a wall: a white one shows more of it.
function E.dirt(id, step)
  for i, q in wet do
    local p, faces, h, mine = q[1], q[2], q[3], {} local c = p.Color local pale = min(c.R, c.G, c.B)
    for bit, name in { [1] = "Right", [2] = "Left", [4] = "Back", [8] = "Front" } do if floor(faces / bit) % 2 == 1 then
      local t = Instance.new("Texture") t.Name = "Dirt" t.Texture = id t.Face = Enum.NormalId[name] t.StudsPerTileV = h * S t.StudsPerTileU = max(1.6, min(h, 3.4)) * 2 * S t.OffsetStudsU = (i * 7.3) % 20 t.Transparency = 1 table.insert(mine, t)
    end end
    table.insert(stains, { part = p, x = q[4], z = q[5], all = mine, clear = if pale > 0.6 then 0.42 else 0.55, k = 0 })
    if i % 40 == 0 then step() end
  end
end
-- one of the game's own surfaces for everything of a material, piece by piece (where Roblox does not take it for all at once)
function E.cover(mat, name, step)
  for _, row in moulds do for _, p in row do if p.Material == mat then p.MaterialVariant = name end end end
  while not E.ready do step() end
  local function put(p) if p:IsA("BasePart") and (was[p] or p.Material) == mat and p.MaterialVariant ~= name then p.MaterialVariant = name end end -- (one may have gone by now)
  local all, n = { X.stage }, 0 for _, c in list do table.insert(all, c.folder) end for _, c in land do table.insert(all, c[5]) table.insert(all, c[6]) end
  for _, f in all do for _, p in f:GetDescendants() do if pcall(put, p) then n += 1 if n % 1500 == 0 then step() end end end end
end

-- the streaks show more and more as one comes nearer; out of sight they are not there at all
local function stain(x, z, all)
  local far = STAIN[level + 1]
  for _ = 1, if all then #stains else min(#stains, 20) do
    nextStain = nextStain % #stains + 1 local q = stains[nextStain] local dx, dz = q.x - x, q.z - z
    local k = if far > 0 then math.clamp((far - math.sqrt(dx * dx + dz * dz)) / 16, 0, 1) else 0
    if k ~= q.k and (abs(k - q.k) > 0.04 or k == 0 or k == 1) then
      for _, t in q.all do t.Transparency = 1 - (1 - q.clear) * k if k == 0 then t.Parent = nil elseif q.k == 0 then t.Parent = q.part end end q.k = k
    end
  end
end
-- what is small comes and goes with the player; some cells looked at a frame, few of them moved
local turn, lot, gone = 0, 0, nil
-- Whoever drives meets things quickly: what lies ahead is there from up to 1.7 times as far away, what lies behind from less
-- far. (`ux`, `uz`: which way one goes, as long as the share of the distance that is taken off; 0 on foot.)
local px, pz, pt, vx, vz, ux, uz = nil, 0, 0, 0, 0, 0, 0
local function going(x, z, all)
  local t = W.P.now() / 1000 local dt = t - pt
  if all or not px or dt > 0.7 then vx, vz = 0, 0 elseif dt > 0.001 then local k = min(1, dt * 2.5) vx += ((x - px) / dt - vx) * k vz += ((z - pz) / dt - vz) * k end
  if dt > 0.001 or not px then px, pz, pt = x, z, t end
  local v = math.sqrt(vx * vx + vz * vz) local k = if v > 5 then min(1, (v - 5) / 12) * 0.4 / v else 0 ux, uz = vx * k, vz * k
end
-- how clear a square is, from 0 (not there) to 1, by how far away it is; in as many steps as the device can take
local STEPS, SHARE = { 8, 8, 6, 5, 3 }, 0.25
local function fade(c, k)
  local was = c.k c.k = k
  if was == k then return 0 end
  local v = 1 - k for _, p in c.parts do p.LocalTransparencyModifier = v end
  if k > 0 and not c.on then c.on = true c.folder.Parent = folder elseif k == 0 and c.on then c.on = false c.folder.Parent = nil end
  return #c.parts
end
function E.update(x, z, all, y)
  M["lib/nature"].update(x, z, all, y) M["lib/nature"].horizon(x, z) stain(x, z, all) smooth(if all then 1e6 else 1500)
  going(x, z, all)
  local busy = gone if gone then gone.Parent = nil gone = nil end -- (first the one comes, in the next frame the other goes: never a hole)
  if #land > 0 and (all or not busy) then
    for _ = 1, if all then #land else 8 do
      lot = lot % #land + 1 local c = land[lot] local lx, lz = c.x - x, c.z - z local d = (math.sqrt(lx * lx + lz * lz) - lx * ux - lz * uz) ^ 2 local to = if d < c.far ^ 2 then 5 elseif d > 1e6 then 9 elseif d > (c.far + 14) ^ 2 then 6 else c.on
      if to ~= c.on then local old = c[c.on] c.on = to c[to].Parent = folder if all then old.Parent = nil else gone = old return end end
    end
  end
  local left, n, N = if all then 1e9 elseif level < 2 then 420 else 260, #list, STEPS[level + 1]
  for _ = 1, if all then n else min(n, 160) do
    turn = turn % n + 1 local c = list[turn] local dx, dz = c.x - x, c.z - z local d = math.sqrt(dx * dx + dz * dz) local far = c.far
    d -= dx * ux + dz * uz local k = if d >= far then 0 elseif d <= far * (1 - SHARE) then 1 else (far - d) / (far * SHARE) local was = c.k
    if k ~= was then
      if all then k = floor(k * N + 0.5) / N
      elseif abs(k - was) < 0.6 / N and k > 0 and k < 1 then continue -- (not to and fro between two steps)
      else k = floor(math.clamp(k, was - 0.3, was + 0.3) * N + 0.5) / N end -- (never all at once)
      if k ~= was then left -= fade(c, k) if left <= 0 then break end end
    end
  end
end
end
