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
-- Metres from which things are there: the small (1), the tiny (2), what is up to 3.5 m large (3), trees (4), what is long but thin: rails,
-- frames, wires (7), and all that is large (8; it is a kilometre to the market). The same at every level of detail: how far one sees
-- is a setting of its own (`E.sight`). `BLOCKS`: where the shapes of the map could not be fetched and it stands there as blocks,
-- at the five levels (0 the best): a phone cannot do with so many. (Over the last quarter of it they fade, in steps: see `fade`.)
-- What is thin goes sooner, by how thin it is (9: lines on the ground, 10: under 3.4 cm, 11: under 7.5 cm, 12: under 15 cm): narrower than a
-- dot of the screen it would flicker with every step (user). It fades over the whole second half of its way.
local FAR = { 200, 64, 480, 900, [7] = 900, [8] = 1000, [9] = 44, [10] = 62, [11] = 125, [12] = 250 }
local BLOCKS = { { 160, 140, 110, 90, 50 }, { 52, 46, 38, 30, 0 }, { 400, 300, 220, 165, 115 }, { 900, 640, 420, 290, 190 }, [7] = { 900, 800, 700, 560, 70 }, [8] = { 950, 880, 800, 720, 580 },
  [9] = { 40, 36, 30, 24, 0 }, [10] = { 55, 50, 40, 30, 20 }, [11] = { 110, 100, 85, 70, 40 }, [12] = { 220, 200, 170, 140, 80 } }
local SIZE, level, sight = { 48, 32, 64, 64, [7] = 128, [8] = 128, [9] = 24, [10] = 32, [11] = 48, [12] = 64 }, 0, 1 -- (the squares: as in tools/models.mjs)
E.models = false -- (true: the map is there as shapes)
local function reach(layer) return (if E.models then FAR[layer] else BLOCKS[layer][level + 1]) * (if layer > 8 then min(1, sight) else sight) end -- (however far one sees, a thin line gets no wider)
local LAND, land, plots, soil = { 180, 155, 130, 110, 75 }, {}, {}, nil
local function close() return (if E.models then 190 else LAND[level + 1]) * min(1.5, sight) end
local function plot(layer, x, z)
  local i, j = floor((x - soil[1]) / soil.land), floor((z - soil[2]) / soil.land) local k = i .. "," .. j
  local c = plots[k] if not c then
    c = { x = soil[1] + (i + 0.5) * soil.land, z = soil[2] + (j + 0.5) * soil.land, [5] = Instance.new("Folder"), [6] = Instance.new("Folder"), [9] = Instance.new("Folder"), on = 6, far = close() }
    c[5].Name = "Land " .. k c[6].Name = "Far land " .. k c[6].Parent = folder plots[k] = c table.insert(land, c)
  end
  return c[layer]
end
local function home(layer, x, z)
  if layer == 0 then return folder end
  local size = SIZE[layer] local i, j = floor(x / size), floor(z / size) local k = layer .. "," .. i .. "," .. j
  local c = cells[k] if not c then c = { folder = Instance.new("Folder"), x = (i + 0.5) * size, z = (j + 0.5) * size, layer = layer, far = reach(layer), on = false, k = 0 } c.folder.Name = k cells[k] = c table.insert(list, c) end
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
function E.level(k) level = k for _, c in list do c.far = reach(c.layer) end for _, c in land do c.far = close() end M["lib/nature"].level(k, sight) end
function E.sight(k) if k ~= sight then sight = k E.level(level) end end -- (how far one sees: 1 is the usual)
function E.count() local n = 0 for _, p in folder:GetDescendants() do if p:IsA("BasePart") then n += 1 end end return n end -- (each tree with all its parts)

-- What belongs to a shape of the map that has yet to come is asked for when it is not far from being seen, the nearest first.
local shapes, redo, asked, looked = {}, nil, 0, 0
local P_ = W.P
local function where(layer, x, z)
  if layer == 0 then return { k = 1 } elseif layer >= 5 and layer <= 6 then return { k = 1 } end
  local k = SIZE[layer] return cells[layer .. "," .. floor(x / k) .. "," .. floor(z / k)]
end
local function fetch(x, z)
  if asked > 0 or #shapes == 0 then return end
  local l = {} for i, m in shapes do local d = math.sqrt((m.x - x) ^ 2 + (m.z - z) ^ 2) if d < (if FAR[m.layer] then FAR[m.layer] * sight + 90 else 1e9) then table.insert(l, { d, m }) end end
  if #l == 0 then return end table.sort(l, function(a, b) return a[1] < b[1] end)
  local of, parts = {}, {} for i = 1, min(#l, 120) do local m = l[i][2] m.out = true of[m.part] = m table.insert(parts, m.part) end asked = #parts
  local rest = {} for _, m in shapes do if not m.out then table.insert(rest, m) end end shapes = rest
  local T = E.shapes P_.fetch(parts, function(p, ok) local m = of[p] if not m then return end of[p] = nil asked -= 1 if ok then T.good += 1 else redo(m) end end)
end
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
  text = whole("scene") local n, made = D.n, 0
  -- the piece with that number, as a block (`fixed`: it came of a shape, so it has neither picture nor rain)
  local function block(count)
    local i = (count - 1) * 30 + 1
    local kind, layer, look = string.sub(text, i, i), byte(text, i + 1) - 48, read(text, i + 2, 2) + 1
    local x, y, z = read(text, i + 4, 4) / 22000 - 900, read(text, i + 8, 3) / 3500 - 50, read(text, i + 11, 4) / 22000 - 2300
    local sx, sy, sz = read(text, i + 15, 4) / 40000, read(text, i + 19, 4) / 40000, read(text, i + 23, 4) / 40000
    if kind == "s" and abs(sx - sy) < 0.03 * sx and abs(sx - sz) < 0.03 * sx then kind = "o" sy = sx sz = sx end
    local p = mould(kind, look):Clone() p.Size = V3.new(sx * S, sy * S, sz * S) p.CFrame = CF.new(x * S, y * S, z * S) * turns[read(text, i + 27, 3) + 1]
    if layer == 5 or layer == 6 then -- (the middle of a wedge is not the middle of its box, and that may lie on the edge of a square)
      if kind == "w" then local up, look_ = p.CFrame.UpVector, p.CFrame.LookVector x -= (up.X * sy + look_.X * sz) / 6 z -= (up.Z * sy + look_.Z * sz) / 6 end
      p.Parent = plot(layer, x, z) return p
    end
    if layer == 0 and not looks[look].flat then local m = max(sx, sy, sz) if m > 1.6 then p.CastShadow = true end if m < 3.5 then layer = 3 elseif sx + sy + sz - m - min(sx, sy, sz) < 0.25 then layer = 7 end end
    if layer == 0 and max(sx, sy, sz) < 45 then layer = 8 end
    if layer == 1 or layer == 3 or layer == 7 then local w = sx + sy + sz - max(sx, sy, sz) - min(sx, sy, sz) layer = if w < 0.034 then 10 elseif w < 0.075 then 11 elseif w < 0.15 and layer ~= 1 then 12 else layer end
    if rain[at] == count - 1 then table.insert(wet, { p, rain[at + 1], sy, x, z }) at += 2 end
    local pic = shows[count] p.Parent = home(if pic then 8 else layer, x, z)
    if pic then Sign.onPart(p, signs.pics[pic], signs.pics[pic].far or math.clamp(max(sx, sy) * 45, 25, 140), if D.looks[look].c and signs.pics[pic].face then Enum.NormalId.Top else nil) end
    if looks[look].lamp then E.lamps = E.lamps or {} table.insert(E.lamps, p) end
    return p
  end
  local function several(from, k) local l = {} for i = from + 1, from + k do table.insert(l, block(i)) made += 1 if made % 1500 == 0 then step(made / n * 0.8) end end return l end
  -- The shapes (tools/models.mjs): one for everything of a kind in a square. First a few of them and the trees are fetched: if none
  -- of those come, this place has not got them, and the map is made of blocks; if only some do not, their blocks are made instead.
  local L, parts = W.JSONDecode(whole("models")), if P_.models then P_.models() else nil
  local T = { all = #L.map, good = 0, bad = 0, here = 0 } E.shapes = T
  local function named(k) return parts and parts:FindFirstChild(k) end
  local first, came = {}, {} if parts then for _, l in { L.trees, L.hills, L.rides } do for _, q in l do local p = named(q[2]) if p then table.insert(first, p) came[p] = false end end end
    for i, q in L.map do if (q[2] == 5 or q[2] == 8) and abs(q[12][1] - 66) + abs(q[12][3] - 82) < 110 then local p = named(tostring(i)) if p then table.insert(first, p) came[p] = false end end end end
  if #first > 0 then
    local left, t0 = #first, W.P.now() P_.fetch(first, function(p, ok) if came[p] == false then came[p] = ok left -= 1 end end)
    while left > 0 and W.P.now() - t0 < 25000 do step((1 - left / #first) * 0.3) end
    local good = 0 for _, ok in came do if ok then good += 1 end end E.models = good > #first * 0.5
  end
  T.on = E.models
  several(0, L.stay)
  shapes, redo = {}, function(m) -- a shape that does not come: its blocks, where it was
    local c, l = m.cell, several(m.row[9], m.row[10]) T.bad += 1
    if m.part then m.part:Destroy() end
    if c.parts then local was = {} for _, p in c.parts do if p ~= m.part then table.insert(was, p) end end for _, p in l do p.LocalTransparencyModifier = 1 - (c.k or 1) table.insert(was, p) end c.parts = was end
    if flat then for _, p in l do change(p) end end
  end
  for i, q in L.map do
    local layer = q[2] local p = if E.models then named(tostring(i)) else nil
    if q[1] == 0 and E.models then continue end -- (all of it is hidden)
    if not p or came[p] == false then several(q[9], q[10]) if E.models then T.bad += 1 end continue end
    dress(p, { m = q[5], c = q[11], t = q[6], r = q[7] }) p.CastShadow = q[8] == 1 p.Size = V3.new(q[13][1] * S, q[13][2] * S, q[13][3] * S) p.CFrame = CF.new(q[12][1] * S, q[12][2] * S, q[12][3] * S)
    local x, z if layer == 5 or layer == 6 then x, z = soil[1] + (q[3] + 0.5) * soil.land, soil[2] + (q[4] + 0.5) * soil.land p.Parent = plot(layer, x, z) else local k = SIZE[layer] or 128 x, z = (q[3] + 0.5) * k, (q[4] + 0.5) * k p.Parent = home(layer, x, z) end
    T.here += 1 local m = { row = q, part = p, x = x, z = z, layer = layer, cell = where(layer, x, z) } if came[p] then T.good += 1 else table.insert(shapes, m) end
    if i % 200 == 0 then step(0.3 + i / #L.map * 0.5) end
  end
  for _, c in list do c.far = reach(c.layer) end for _, c in land do c.far = close() end
  if #shapes > 0 then fetch(66, 82) local t0 = W.P.now() while asked > 0 and W.P.now() - t0 < 20000 do step(0.8) end end
  E.tree = function(name) local p = if E.models then named(name) else nil return if p and came[p] then p else nil end E.treeList = L
  do local n, all = 0, L.people or {} for _, q in all do if E.tree(q[3]) then n += 1 end end M["entities/body"].heads = n > 0 and n > #all * 0.8 end -- (people's faces from afar, too: lib/body.luau)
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
  if #shapes > 0 then looked += 1 if looked % 20 == 0 then fetch(x, z) end end
  local busy = gone if gone then gone.Parent = nil gone = nil end -- (first the one comes, in the next frame the other goes: never a hole)
  if #land > 0 and (all or not busy) then
    for _ = 1, if all then #land else 8 do
      lot = lot % #land + 1 local c = land[lot] local lx, lz = c.x - x, c.z - z local d = (math.sqrt(lx * lx + lz * lz) - lx * ux - lz * uz) ^ 2 local to = if d < c.far ^ 2 then 5 elseif d > 1e6 then 9 elseif d > (c.far + 14) ^ 2 then 6 else c.on
      if to ~= c.on then local old = c[c.on] c.on = to c[to].Parent = folder if all then old.Parent = nil else gone = old return end end
    end
  end
  local left, n, N = if all then 1e9 elseif level < 2 or E.models then 420 else 260, #list, STEPS[level + 1]
  for _ = 1, if all then n else min(n, 160) do
    turn = turn % n + 1 local c = list[turn] local dx, dz = c.x - x, c.z - z local d = math.sqrt(dx * dx + dz * dz) local far = c.far
    d -= dx * ux + dz * uz local part = if c.layer > 8 then 0.5 else SHARE local k = if d >= far then 0 elseif d <= far * (1 - part) then 1 else (far - d) / (far * part) local was = c.k
    if k ~= was then
      if all then k = floor(k * N + 0.5) / N
      elseif abs(k - was) < 0.6 / N and k > 0 and k < 1 then continue -- (not to and fro between two steps)
      else k = floor(math.clamp(k, was - 0.3, was + 0.3) * N + 0.5) / N end -- (never all at once)
      if k ~= was then left -= fade(c, k) if left <= 0 then break end end
    end
  end
end
end
