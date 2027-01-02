--!nocheck
-- Shows the game's scene (lib/three.luau) with Roblox's parts: every shape of every thing that can be seen is one
-- part, all of them moved in one go each frame. What is far away or behind the player is moved less often.
return function(R, M, W)
local E = M["lib/render"]
local G = M["core/game"].G
local THREE, Scene, Sign, Merge = M["lib/three"], M["lib/scene"], M["lib/sign"], M["lib/merge"]
local X, S = W.P.rbx, W.P.studs
local Instance, Enum, Color3, V3, CF, UDim2 = X.Instance, X.Enum, X.Color3, X.Vector3, X.CFrame, X.UDim2
local max, min, abs, sqrt, floor, clamp, sin, cos, pi = math.max, math.min, math.abs, math.sqrt, math.floor, math.clamp, math.sin, math.cos, math.pi
local Mat, NONE = Enum.Material, CF.new(0, -4000, 0)
local LONG = S - 1

-- everything that moves this frame
local parts, places, n = {}, {}, 0
local function move(p, cf) n += 1 parts[n] = p places[n] = cf end
local function flush() for i = #parts, n + 1, -1 do parts[i] = nil places[i] = nil end if n > 0 then X.bulk(parts, places) end E.moved = n n = 0 end

-- ------------------------------------------------- how much is shown --
-- Five levels: 0 everything, 3 for slow phones, 4 blocks and nothing else, for those that cannot do with the others. From how many
-- metres people, dogs and vehicles are drawn only every second, third and fourth picture, and how seldom behind one's back.
-- From where on they are not there at all is the same at every level (user): a setting of its own, `View:setSight`.
local LEVELS = { [0] = { 45, 110, 200, 8 }, { 26, 60, 130, 10 }, { 20, 46, 100, 12 }, { 14, 32, 75, 16 }, { 10, 24, 60, 20 } }
local PEOPLE, CARS, sight = 1000, 1000, 1 -- (metres; user: as in the web game, where nobody is missed at speed)
-- From so many metres on a person is four blocks and no more (`figure`): all of them together are seen as far as vehicles are (user).
local FIGURE = { [0] = 110, 85, 65, 48, 30 }
-- and up to so many metres from one's eyes (the camera stands behind the player) every button on a shirt is there (user: three metres are near)
local NEAR = { [0] = 20, 17, 14, 12, 9 }
local near2, mid2, far2, back, gone2, cars2, dot2 = 0, 0, 0, 8, 1e9, 1e9, 1e9
local frame, ex, ez = 0, 0, 0 -- (which picture this is, and from where it is seen)
local function range(k) local l = LEVELS[k] near2, mid2, far2, back, gone2, cars2, dot2 = l[1] ^ 2, l[2] ^ 2, l[3] ^ 2, l[4], min(1000, PEOPLE * sight) ^ 2, min(1000, CARS * sight) ^ 2, FIGURE[k] ^ 2 G.see = { far = min(1000, PEOPLE * sight) + 4, step = 110, one = 2, limbs = 150, near = NEAR[k] } end range(0)
-- what is smaller than that (in metres) is left out of a thing drawn now: of those far away one sees no more than the large pieces
local fine = 0

-- ------------------------------------------------------------- pieces --
local moulds = {}
local function piece(kind)
  local m = moulds[kind]
  if not m then m = Scene.mould(kind) m.Anchored = true m.CanCollide = false m.CanTouch = false m.CanQuery = false m.Massless = true m.CastShadow = false m.Material = Mat.SmoothPlastic moulds[kind] = m end
  return m:Clone()
end
-- what people, clothes and vehicles are made of: the game's own surfaces (MaterialService; client.client.luau says when their
-- pictures have come), and on large blocks a shade towards the edges. Until then, and at the lowest level: plain.
local STUFF = { cloth = "Fabric", knit = "Fabric", leopard = "Fabric", skin = "Fabric", hair = "Fabric", paint = "Metal" }
local have, worn, detail = {}, setmetatable({}, { __mode = "k" }), 0
local function dress(p, w)
  local on = have[w.stuff] and detail < 4 local m = if on then Mat[STUFF[w.stuff]] else Mat.SmoothPlastic
  if p.Material ~= m then p.Material = m if on then p.MaterialVariant = "Schoolbound " .. w.stuff end end
  local dark = w.sides and have.shade and detail < 2
  if dark and not w.dark then w.dark = {} for i = 1, #w.sides do local k = string.sub(w.sides, i, i) local d = Instance.new("Decal") d.Name = "Shade" d.Face = Enum.NormalId[if k == "F" then "Front" elseif k == "B" then "Back" elseif k == "L" then "Left" else "Right"] d.Texture = have.shade d.Parent = p table.insert(w.dark, d) end
  elseif not dark and w.dark then for _, d in w.dark do d:Destroy() end w.dark = nil end
end
local function wear(p, stuff, sides) local w = { stuff = stuff, sides = sides } worn[p] = w dress(p, w) end
function E.have(name, id) have[name] = id or true for p, w in worn do pcall(dress, p, w) end end
local function rgb(c) return Color3.new(clamp(c.r, 0, 1), clamp(c.g, 0, 1), clamp(c.b, 0, 1)) end
-- a shape of the scene, `sx…` times as large: its mould, its size and where it is
local function fit(q, sx, sy, sz)
  local k, x, y, z = q.k, q.sx * sx, q.sy * sy, q.sz * sz local c = q.c
  if sx ~= sy or sy ~= sz then -- (each of its sides takes the scale of the axis it lies along)
    local r, u, b = c.XVector, c.YVector, c.ZVector
    x = q.sx * sqrt((r.X * sx) ^ 2 + (r.Y * sy) ^ 2 + (r.Z * sz) ^ 2) y = q.sy * sqrt((u.X * sx) ^ 2 + (u.Y * sy) ^ 2 + (u.Z * sz) ^ 2) z = q.sz * sqrt((b.X * sx) ^ 2 + (b.Y * sy) ^ 2 + (b.Z * sz) ^ 2)
  end
  local kind = "b"
  if k == "ball" then kind = if abs(x - y) < 0.04 * x and abs(x - z) < 0.04 * x then "o" else "s" if kind == "o" then y = x z = x end
  elseif k == "cyl" then if abs(y - z) < 0.35 * max(y, z) then kind = "c" y = (y + z) / 2 z = y elseif x > 0.03 then kind = "s" x *= 1.15 end
  elseif k == "wedge" then kind = "w" end
  local o = c.Position
  return kind, V3.new(max(x * S, 0.05), max(y * S, 0.05), max(z * S, 0.05)), CF.new(o.X * sx * S, o.Y * sy * S, o.Z * sz * S) * c.Rotation
end
local function make(q, m, sx, sy, sz, home)
  local kind, size, at = fit(q, sx, sy, sz)
  local p = piece(kind) p.Size = size if q.col then p.Color = rgb(q.col) end
  p.CFrame = NONE p.Parent = home
  return p, at
end
-- what the shapes of a vehicle are made of, told by their colour: tyres, panes, chrome and cast rims, paint
local TYRE, PANE = { ["17181a"] = true, ["1f2023"] = true, ["1b1b1d"] = true, ["141416"] = true }, { ["10161e"] = true, ["10151c"] = true }
local function finish(p, c, y)
  local k = c:getHexString() local hi, lo = max(c.r, c.g, c.b), min(c.r, c.g, c.b)
  if TYRE[k] then p.Material = Mat.Rubber elseif PANE[k] then p.Reflectance = 0.14
  elseif hi > 0.62 and hi < 0.935 and hi - lo < 0.1 then p.Reflectance = 0.1 local k = 0.8 + 0.2 * clamp(y / 0.6, 0, 1) p.Color = Color3.new(c.r * k, c.g * k, c.b * k)
  else -- (paint takes the sun like a wall does, and no picture of the sky on it; less light reaches what is low)
    local k = (if lo > 0.9 then 0.96 else 1) * (0.7 + 0.3 * clamp((y - 0.15) / 0.6, 0, 1)) p.Color = Color3.new(c.r * k, c.g * k, c.b * k)
    if hi > 0.22 and max(p.Size.X, p.Size.Y, p.Size.Z) > 0.5 then wear(p, "paint") end
  end
end
-- how a material looks: colour, how clear it is, whether it shines
local function paint(p, m, q)
  local e = m.emissive
  if m.basic or (e and (m.emissiveIntensity or 1) * (e.r + e.g + e.b) > 0.55) then p.Material = Mat.Neon if e and not m.basic then local c = e:clone():lerp(m.color, 0.35) p.Color = rgb(c) return end elseif (m.metalness or 0) >= 0.5 then p.Reflectance = 0.08 elseif m.transparent and (m.opacity or 1) < 0.7 and not m.basic then p.Material = Mat.Glass end
  if not q.col then p.Color = rgb(m.color) elseif (m.metalness or 0) >= 0.2 and (m.metalness or 0) < 0.5 then finish(p, q.col, q.c.Position.Y) end
end

-- ------------------------------------------------------------- things --
local GLOW, SMOKE = "rbxasset://textures/particles/sparkles_main.dds", "rbxasset://textures/particles/smoke_main.dds"
-- the picture of Roblox's own for a glow or a puff that the web game paints
local function soft(map) if not map then return nil end if map.kind == "glow" then return GLOW end local n = map.image and map.image.soft return if n then if n > 3 then SMOKE else GLOW else nil end
local function puff(pic, to) local i = Instance.new("ImageLabel") i.BackgroundTransparency = 1 i.Size = UDim2.fromScale(1, 1) i.Image = pic i.Parent = to return i end
local function tint(rec, m) -- colour or clearness changed since it was last drawn
  local c, a = m.color, if m.transparent then m.opacity else 1
  if m.tint then -- (the players' own vehicles: what is painted or stuck on is white, and takes the colour of its material)
    if not rec.tone then rec.tone = {} for i, p in rec.parts do rec.tone[i] = p.Color end elseif rec.r == c.r and rec.g == c.g and rec.b == c.b then return end
    rec.r, rec.g, rec.b = c.r, c.g, c.b for i, p in rec.parts do local t = rec.tone[i] p.Color = Color3.new(t.R * c.r, t.G * c.g, t.B * c.b) end return
  end
  if rec.img then if rec.a ~= a or rec.r ~= c.r or rec.g ~= c.g then rec.a, rec.r, rec.g = a, c.r, c.g rec.img.ImageColor3 = rgb(c) rec.img.ImageTransparency = 1 - clamp(a, 0, 1) end return end
  if rec.r ~= c.r or rec.g ~= c.g or rec.b ~= c.b then rec.r, rec.g, rec.b = c.r, c.g, c.b if not rec.fixed then local k = rgb(c) for _, p in rec.parts do p.Color = k end end end
  if rec.a ~= a then rec.a = a for _, p in rec.parts do p.Transparency = 1 - clamp(a, 0, 1) end end
end
local function material(o) local m = o.material if m == nil then return THREE.plain end return if m.color then m else m[1] end
-- The shapes of vehicles (roblox/vehicles.json, tools/models.mjs): a whole motorbike in a few pieces, not in 460. Which of them this is,
-- is told by how many blocks it has, their colours and where they are; one that is dented or burnt is none of them, and is made of blocks.
local marks = setmetatable({}, { __mode = "k" })
local function mark(g)
  local m = marks[g] if m and m[4] == g.prims then return m end
  local h, sum = 7, 0 for _, q in g.prims do local p, c = q.c.Position, q.col if c then h = (h * 31 + floor(c.r * 255 + 0.5) * 65536 + floor(c.g * 255 + 0.5) * 256 + floor(c.b * 255 + 0.5)) % 1000003 end sum += p.X * p.X * 3 + p.Y * p.Y * 2 + p.Z * p.Z + q.sx + q.sy * 2 + q.sz * 3 end
  m = { #g.prims, h, sum, g.prims } marks[g] = m return m
end
E.mark, E.fit = mark, fit
local function whole(o, m, home)
  local g = o.geometry if not Scene.tree or not Scene.treeList.vehicles or not g.prims or #g.prims < 4 or m.map or m.basic or m.transparent or (m.emissive and m.emissive.r + m.emissive.g + m.emissive.b > 0) or abs(o._sx - 1) + abs(o._sy - 1) + abs(o._sz - 1) > 0.01 then return nil end
  local k = mark(g) for _, v in Scene.treeList.vehicles do
    if v[1] == k[1] and v[2] == k[2] and abs(v[3] - k[3]) < 0.01 then
      for _, q in v[4] do if not Scene.tree(q[2]) then return nil end end
      local ps, ls = {}, {} for i, q in v[4] do
        local p = Scene.tree(q[2]):Clone() p.Size = V3.new(q[4][1] * S, q[4][2] * S, q[4][3] * S) p.Color = Color3.fromRGB(q[5][1], q[5][2], q[5][3]) p.Material = Mat[q[6]] p.Reflectance = q[7] p.Transparency = q[8] p.CastShadow = q[10] == 1
        if q[9] == 1 then wear(p, "paint") end p.CFrame = NONE p.Parent = home ps[i], ls[i] = p, CF.new(q[3][1] * S, q[3][2] * S, q[3][3] * S)
      end
      return ps, ls
    end
  end
  return nil
end
local function meshRec(o, home)
  local g, m = o.geometry, material(o) local rec = { geo = g, parts = {}, loc = {}, sx = o._sx, sy = o._sy, sz = o._sz, home = home, a = 1 }
  local ps, ls = whole(o, m, home) if ps then rec.parts, rec.loc, rec.fixed, rec.whole = ps, ls, true, true if m.tint then tint(rec, m) return rec end rec.r, rec.g, rec.b = m.color.r, m.color.g, m.color.b return rec end
  local prims = g.prims or {} local list = o.material if list and not list.color and #prims == 1 then -- (a box with a look for each side)
    prims = { prims[1] } local q = prims[1] local sides = { { 0.5, 0, 0 }, { -0.5, 0, 0 }, { 0, 0.5, 0 }, { 0, -0.5, 0 }, { 0, 0, 0.5 }, { 0, 0, -0.5 } }
    for i, d in sides do local l = list[i] if l and l ~= m then local t = 0.004 local p = THREE.prim("box", if d[1] ~= 0 then t else q.sx, if d[2] ~= 0 then t else q.sy, if d[3] ~= 0 then t else q.sz, q.c * CF.new(d[1] * q.sx, d[2] * q.sy, d[3] * q.sz)) p.look = l table.insert(prims, p) end end
  end
  for i, q in prims do local p, at = make(q, m, rec.sx, rec.sy, rec.sz, home) local l = q.look or m paint(p, l, q) if o.castShadow and p.Transparency < 0.3 then local z = p.Size if z.X * z.Y * z.Z / min(z.X, z.Y, z.Z) > 1.2 then p.CastShadow = true end end if q.col or q.look or l.emissive then rec.fixed = true end rec.parts[i], rec.loc[i] = p, at end
  local map = m.map if soft(map) and prims[1] and prims[1].k == "plane" then -- a glow on a flat piece
    local p = rec.parts[1] p.Transparency = 1 p.CastShadow = false
    local g = Instance.new("SurfaceGui") g.Face = Enum.NormalId.Back g.SizingMode = Enum.SurfaceGuiSizingMode.FixedSize g.CanvasSize = X.Vector2.new(64, 64) g.LightInfluence = if m.blending == THREE.AdditiveBlending then 0 else 1 g.MaxDistance = 120 * S
    rec.img = puff(soft(map), g) g.Parent = p rec.a = nil tint(rec, m) return rec
  elseif map and map.image and map.image.ops and prims[1] and prims[1].k == "plane" and #map.image.ops > 0 then
    rec.pic = Sign.onPart(rec.parts[1], { w = map.image.width or 256, h = map.image.height or 256, ops = map.image.ops }, 60, nil) rec.parts[1].Transparency = 1 rec.a = nil rec.fixed = true rec.clear = true
  end
  rec.r, rec.g, rec.b = m.color.r, m.color.g, m.color.b if not rec.clear then rec.a = 1 tint(rec, m) end
  return rec
end
E.rec, E.worn = meshRec, worn
local function drop(rec) for _, p in rec.parts do worn[p] = nil end if rec.folder then rec.folder:Destroy() end for _, p in rec.parts do p:Destroy() end rec.parts = {} end
-- a person: every bone carries its shapes. The game shrinks a bone to nothing to hide what is on it (the head, seen
-- through one's own eyes) and lets it grow again: the parts have to follow (`size`: the scale they have now; 0: hidden)
local GONE = 0.02
-- a picture of rectangles (lib/pictures) on a side of a block: { name, side, x, y, wide, high [, where its middle is, its size] }
local kept, many = {}, 0 -- (made once, then copied: a copy costs far less than some thousand new rectangles)
local function drawing(part, l)
  local d = M["lib/pictures"].PICS[l[1]] if not d then return end
  local key = table.concat(l, "|") .. (if l[9] then "|" .. floor(part.Size.X * 50) .. "|" .. floor(part.Size.Y * 50) else "") if kept[key] then kept[key]:Clone().Parent = part return end
  local x0, y0, w, h = l[3], l[4], l[5], l[6] local g = Instance.new("SurfaceGui") g.Face = Enum.NormalId[l[2]] g.LightInfluence = 1 g.ClipsDescendants = true g.MaxDistance = 26 * S
  g.SizingMode = Enum.SurfaceGuiSizingMode.FixedSize g.CanvasSize = X.Vector2.new(floor(w * 5 + 0.5), floor(h * 5 + 0.5)) local home = g
  if l[9] then -- (smaller than the side it is on)
    local wide, high = part.Size.X, part.Size.Y local size = l[9] * S g.CanvasSize = X.Vector2.new(320, max(8, floor(320 * high / wide))) home = Instance.new("Frame") home.BackgroundTransparency = 1 home.BorderSizePixel = 0 home.AnchorPoint = X.Vector2.new(0.5, 0.5) home.Position = UDim2.fromScale(l[7], l[8]) home.Size = UDim2.fromScale(size / wide, size / high) home.Parent = g
  end
  local across = math.ceil(d[1] / 86)
  for i, s in d[4] do
    local c, tile = (i - 1) % #d[3] + 1, (i - 1) // #d[3] local colour, thin, left, low = Color3.fromHex(d[3][c]), if d[5] then d[5][c] else 0, tile % across * 86, tile // across * 86
    for turn = 0, if x0 + w > d[1] + 0.01 and not l[7] then 1 else 0 do -- (round the arm: what runs over the edge goes on at the other)
    if turn == 1 then left += d[1] end if left >= x0 + w or left + 86 <= x0 or low >= y0 + h or low + 86 <= y0 then continue end
    for k = 1, #s, 4 do
      local a, b, p, q = string.byte(s, k, k + 3) a = a - (if a > 92 then 36 else 35) b = b - (if b > 92 then 36 else 35) p = p - (if p > 92 then 36 else 35) q = q - (if q > 92 then 36 else 35)
      local ax, ay, bx, by = max(a + left, x0), max(b + low, y0), min(a + left + p, x0 + w), min(b + low + q, y0 + h)
      if bx - ax > 0.3 and by - ay > 0.3 then local f = Instance.new("Frame") f.BorderSizePixel = 0 f.BackgroundColor3 = colour f.BackgroundTransparency = thin f.Position = UDim2.fromScale((ax - x0) / w, (ay - y0) / h) f.Size = UDim2.fromScale((bx - ax) / w, (by - ay) / h) f.Parent = home end
    end
    end
  end
  if many >= 48 then for _, q in kept do q:Destroy() end table.clear(kept) many = 0 end kept[key] = g many += 1
  g:Clone().Parent = part
end
local function bodyRec(o)
  local g, f = o.geometry, Instance.new("Folder") local rec = { geo = g, folder = f, parts = {}, bones = {}, a = 1 }
  local by = {} for _, b in o.skeleton.bones do by[b.name] = b end
  for name, prims in g.bones or {} do
    local b = by[name]
    if b then
      local s = if b._sx < GONE then 1 else b._sx local l = { bone = b, size = s, parts = {}, at = {}, prims = {} }
      local alone, lots = nil, {} if Scene.tree and Scene.treeList.people then alone, lots = Merge.shapes(prims, name, Scene.treeList.people, Scene.tree) end
      local function one(q)
        local r = { k = q.k, sx = q.sx, sy = q.sy, sz = q.sz, col = q.col, c = CF.new(-b.rest) * q.c } local p, at = make(r, nil, s, s, s, f)
        if q.col == nil then p.Color = Color3.new(1, 1, 1) end if max(q.sx, q.sy, q.sz) > (if g.full then 0.1 else 0.3) then p.CastShadow = true end if q.stuff then wear(p, q.stuff, if q.pics then nil else q.shade) end
        if q.pics then for _, d in q.pics do drawing(p, d) end end
        table.insert(l.parts, p) table.insert(l.at, at) table.insert(l.prims, r) table.insert(rec.parts, p)
      end
      if alone then for _, i in alone do one(prims[i]) end else for _, q in prims do one(q) end end
      for _, q in lots do -- (several of them in one shape: lib/merge.luau)
        local p = Scene.tree(q.name):Clone() local r = { whole = V3.new(q.sx, q.sy, q.sz) * S, at = (V3.new(q.x, q.y, q.z) - b.rest) * S }
        p.Anchored = true p.CanCollide = false p.CanTouch = false p.CanQuery = false p.Massless = true p.Material = Mat.SmoothPlastic p.Color = Color3.new(q.col[1], q.col[2], q.col[3]) p.CastShadow = max(q.sx, q.sy, q.sz) > (if g.full then 0.1 else 0.3)
        p.Size = r.whole * s p.CFrame = NONE p.Parent = f if q.stuff then wear(p, q.stuff) end
        table.insert(l.parts, p) table.insert(l.at, CF.new(r.at * s)) table.insert(l.prims, r) table.insert(rec.parts, p)
      end
      table.insert(rec.bones, l)
    end
  end
  return rec
end
local function resize(l, s)
  l.cf = nil if s < GONE then if l.size ~= 0 then l.size = 0 for _, p in l.parts do move(p, NONE) end end return end
  l.size = s for i, q in l.prims do if q.whole then l.parts[i].Size = q.whole * s l.at[i] = CF.new(q.at * s) continue end local _, size, at = fit(q, s, s, s) l.parts[i].Size = size l.at[i] = at end
end

local function hide(o) -- it and all on it
  if o._on then
    o._on = nil
    local rec = o._rec
    if o._dot then for _, p in o._dot.parts do move(p, NONE) end end
    if rec then if rec.folder then rec.folder.Parent = nil else for _, p in rec.parts do move(p, NONE) end end rec.cf = nil if rec.gui then rec.gui.Enabled = false end if rec.at then table.clear(rec.at) end end
  end
  for _, c in o.children do hide(c) end
end
-- the pieces of it that are large enough; the others go away
local function large(ps) local l = {} for i, p in ps do local z = p.Size if max(z.X, z.Y, z.Z) >= fine * S then table.insert(l, i) else move(p, NONE) end end return l end
local function put(rec, c)
  if rec.cf == c and rec.fine == fine then return end rec.cf = c
  local w = c + c.Position * LONG local ps, ls = rec.parts, rec.loc
  if #ps > 3 then if rec.fine ~= fine then rec.fine = fine rec.big = if fine > 0 then large(ps) else nil end
    if rec.big then for _, i in rec.big do n += 1 parts[n] = ps[i] places[n] = w * ls[i] end return end else rec.fine = fine end
  for i = 1, #ps do n += 1 parts[n] = ps[i] places[n] = w * ls[i] end
end

-- a wavy line that fades at its ends (what smells): bars, in shares of its little screen
local function wave(op, w, h, to)
  local l, g, bars = {}, op[6], {} for _, p in op[2] do table.insert(l, p) end local top, low = l[1][3], l[#l][3]
  local function seen(y) -- how opaque the line is there
    local t = (y - 0) / h for i = 2, #g do if t <= g.at[i] then local _, a = Sign.colour(g[i - 1]) local _, b = Sign.colour(g[i]) return a + (b - a) * clamp((t - g.at[i - 1]) / max(1e-6, g.at[i] - g.at[i - 1]), 0, 1) end end return 0
  end
  local step = max(1, #l // 16) for i = 1, #l - step, step do
    local p, q = l[i], l[i + step] local dx, dy = q[2] - p[2], q[3] - p[3] local f = Instance.new("Frame") f.BorderSizePixel = 0 f.AnchorPoint = X.Vector2.new(0.5, 0.5)
    f.Position = UDim2.fromScale((p[2] + q[2]) / 2 / w, (p[3] + q[3]) / 2 / h) f.Size = UDim2.fromScale((math.sqrt(dx * dx + dy * dy) + op[5] * 0.5) / w, op[5] / h) f.Rotation = math.deg(math.atan2(dy, dx)) f.BackgroundTransparency = 1 f.Parent = to
    table.insert(bars, { f, seen((p[3] + q[3]) / 2) })
  end
  return bars
end
local function sprite(o)
  local rec, m = o._rec, o.material
  if not rec then
    local p = piece("b") p.Size = V3.new(0.05, 0.05, 0.05) p.Transparency = 1 p.CFrame = NONE
    local g = Instance.new("BillboardGui") g.LightInfluence = if m.blending == THREE.AdditiveBlending then 0 else 1 g.AlwaysOnTop = m.depthTest == false g.MaxDistance = 120 * S local mid = o.center if mid and (mid.x ~= 0.5 or mid.y ~= 0.5) then g.SizeOffset = X.Vector2.new(0.5 - mid.x, 0.5 - mid.y) end
    local map = m.map local pic = soft(map)
    local ops = map and map.image and map.image.ops local bars if not pic and ops and ops[1] and ops[1][1] == "s" and ops[1][6] and #ops[1][2] > 8 then bars = wave(ops[1], map.image.width, map.image.height, g) elseif not pic and ops then Sign.draw(g, ops, 1, 1) else puff(pic or (if m.blending == THREE.AdditiveBlending then GLOW else SMOKE), g) end
    g.Parent = p p.Parent = E.home rec = { parts = { p }, loc = { CF.new() }, gui = g, img = g:FindFirstChildOfClass("ImageLabel"), bars = bars } o._rec = rec
  end
  local a = clamp(m.opacity or 1, 0, 1)
  if a < 0.02 then if rec.on ~= false then rec.on = false rec.gui.Enabled = false end return end
  if not rec.on then rec.on = true rec.gui.Enabled = true end
  if rec.w ~= o._sx or rec.h ~= o._sy then rec.w, rec.h = o._sx, o._sy rec.gui.Size = UDim2.fromScale(o._sx * S, o._sy * S) end
  if rec.img and (rec.a ~= a or rec.r ~= m.color.r) then rec.a = a rec.r = m.color.r rec.img.ImageTransparency = 1 - a local c, own = rgb(m.color), m.map and m.map.tint rec.img.ImageColor3 = if own then Color3.new(c.R * own[1], c.G * own[2], c.B * own[3]) else c end
  if rec.bars and (abs((rec.a or 9) - a) > 0.03 or rec.r ~= m.color.r) then if rec.r ~= m.color.r then local c = rgb(m.color) for _, b in rec.bars do b[1].BackgroundColor3 = c end end rec.a = a rec.r = m.color.r for _, b in rec.bars do b[1].BackgroundTransparency = 1 - a * b[2] end end
  local t = m.rotation or 0 if rec.img and rec.t ~= t then rec.t = t rec.img.Rotation = -math.deg(t) end
  put(rec, o._cf)
end
local function points(o) -- sparks and flies: specks
  local rec, a = o._rec, o.geometry.raw or o.geometry.attributes.position local m = o.material
  if not rec then rec = { parts = {}, loc = {} } o._rec = rec for i = 1, min(a.count, 40) do local p = piece("b") local s = max(0.05, (m.size or 0.03) * S * 0.8) p.Size = V3.new(s, s, s) p.Color = rgb(m.color) if m.blending == THREE.AdditiveBlending then p.Material = Mat.Neon end p.CFrame = NONE p.Parent = E.home rec.parts[i] = p end end
  local c, l = o._cf, a.array for i, p in rec.parts do local q = c * V3.new(l[i * 3 - 2], l[i * 3 - 1], l[i * 3]) move(p, CF.new(q * S)) end
end
-- The wires from pole to pole: one shape for what hangs between two of them (tools/models.mjs), bars only where a pole has been run
-- into. They fade well before they are narrower than a dot of the screen.
local WIRES = 190
local function wires(o)
  local list, rec = Scene.treeList and Scene.treeList.wires, o._rec local a = o.geometry.raw
  if not rec then
    if not Scene.tree or not list or not a or #list == 0 or #a.array % #list ~= 0 then return false end for _, q in list do if not Scene.tree(q[2]) then return false end end
    rec = { parts = {}, loc = {}, spans = {} } for i, q in list do local p = Scene.tree(q[2]):Clone() p.Anchored = true p.CanCollide = false p.CanTouch = false p.CanQuery = false p.CastShadow = false p.Material = Mat.SmoothPlastic
      p.Size = V3.new(q[4][1] * S, q[4][2] * S, q[4][3] * S) p.Color = Color3.fromRGB(q[5][1], q[5][2], q[5][3]) p.CFrame = CF.new(q[3][1] * S, q[3][2] * S, q[3][3] * S) p.Parent = E.home rec.parts[i] = p rec.spans[i] = { p = p, at = q[3], ends = q[6], bars = {} } end
    o._rec = rec
  end
  if not rec.spans then return false end
  local per = #a.array / #rec.spans
  if rec.raw ~= a or a.needsUpdate then rec.raw = a a.needsUpdate = false local l = a.array
    for i, s in rec.spans do local b, far, k = (i - 1) * per, 0, 0 for j = 1, 3 do far = max(far, abs(l[b + j] - s.ends[j]), abs(l[b + per - 3 + j] - s.ends[j + 3])) end
      local bent = far > 0.03 s.bent = bent s.k = nil
      if bent then for n_ = b + 1, b + per - 5, 6 do local p, q = V3.new(l[n_], l[n_ + 1], l[n_ + 2]), V3.new(l[n_ + 3], l[n_ + 4], l[n_ + 5]) local d = (q - p).Magnitude
        if d > 0.01 then k += 1 local t = s.bars[k] if not t then t = piece("b") t.Color = s.p.Color t.Parent = E.home s.bars[k] = t table.insert(rec.parts, t) end t.Size = V3.new(0.09, 0.09, d * S) move(t, CF.lookAt((p + q) / 2 * S, q * S)) end end end
      for j = k + 1, #s.bars do move(s.bars[j], NONE) end
    end
  end
  if frame % 6 ~= 0 and rec.seen then return true end rec.seen = true
  local far = WIRES * min(1, sight) for _, s in rec.spans do
    local d = sqrt((s.at[1] - ex) ^ 2 + (s.at[3] - ez) ^ 2) local k = if s.bent then 0 else floor(clamp((far - d) / (far * 0.5), 0, 1) * 8 + 0.5) / 8
    if k ~= s.k then s.k = k s.p.LocalTransparencyModifier = 1 - k s.p.Parent = if k > 0 then E.home else nil end
  end
  return true
end
local function lines(o) -- thin bars from point to point
  if o == (G.loose and G.loose.wire) and wires(o) then return end
  local a = o.geometry.raw if not a then return end local rec = o._rec
  if rec and rec.raw == a and not a.needsUpdate then return end
  if not rec then rec = { parts = {}, loc = {} } o._rec = rec end rec.raw = a a.needsUpdate = false
  local l, c, k = a.array, o._cf, 0
  for i = 1, #l - 5, 6 do
    local p, q = c * V3.new(l[i], l[i + 1], l[i + 2]), c * V3.new(l[i + 3], l[i + 4], l[i + 5]) local d = (q - p).Magnitude
    if d > 0.01 then k += 1 local b = rec.parts[k] if not b then b = piece("b") b.Color = rgb(o.material.color) b.Parent = E.home rec.parts[k] = b end b.Size = V3.new(0.07, 0.07, d * S) move(b, CF.lookAt((p + q) / 2 * S, q * S)) end
  end
  for i = k + 1, #rec.parts do move(rec.parts[i], NONE) end
end
local function many(o) -- the same thing in many places
  local rec, g = o._rec, o.geometry local m = material(o)
  if not rec then rec = { geo = g, parts = {}, sets = {}, at = {} } o._rec = rec end
  for i in o.changed do
    local q = o.at[i] local set = rec.sets[i] local p = q.cf.Position
    if set and q.sx >= 0.01 and (frame + i) % 8 ~= 0 and (p.X - ex) ^ 2 + (p.Z - ez) ^ 2 > near2 then continue end -- (far off, a fan on a ceiling: now and then will do)
    o.changed[i] = nil
    if q.sx < 0.01 then if set then for _, p in set.parts do move(p, NONE) end rec.at[i] = nil end
    else
      if not set then set = { parts = {}, loc = {} } rec.sets[i] = set for j, pr in g.prims do local p, at = make(pr, m, q.sx, q.sy, q.sz, E.home) paint(p, m, pr) set.parts[j], set.loc[j] = p, at table.insert(rec.parts, p) end end
      if rec.at[i] ~= q.cf then rec.at[i] = q.cf set.cf = nil put(set, q.cf) end
    end
  end
end

local draw
local function body(o)
  local rec = o._rec
  if not rec or rec.geo ~= o.geometry then -- another surface: the one for far away, for close by, or other clothes
    local spare = o._other if spare and spare.geo ~= o.geometry then drop(spare) spare = nil end
    if rec then rec.folder.Parent = nil if rec.geo.dead then drop(rec) rec = nil end end
    o._other = rec rec = spare or bodyRec(o) o._rec = rec
  end
  local spare = o._other if spare and spare.geo.dead then drop(spare) o._other = nil end
  if rec.folder.Parent == nil then rec.folder.Parent = E.home end
  for _, l in rec.bones do
    local b = l.bone local s, k = b._sx, l.size
    if abs(s - k) > 0.02 * k then resize(l, s) end
    if l.size > 0 then
      local c, ps, at = b._cf, l.parts, l.at
      if l.cf == c and l.fine == fine then continue end l.cf = c c += c.Position * LONG
      if l.fine ~= fine then l.fine = fine l.big = if fine > 0 then large(ps) else nil end
      if l.big then for _, i in l.big do n += 1 parts[n] = ps[i] places[n] = c * at[i] end
      else for i = 1, #ps do n += 1 parts[n] = ps[i] places[n] = c * at[i] end end
    end
  end
end
-- Somebody far away: a block for the head, one for the trunk with its arms, two for the legs, in the colours of what is worn most there.
-- How they stand or sit is looked at now and then; in between the four of them move as one.
local GROUPS = { { "head" }, { "hips", "spine", "armL", "armR" }, { "thighL", "thighR" }, { "shinL", "shinR", "footL", "footR" } }
local function figure(o)
  local g, f = o.geometry, o._dot
  if f and (f.geo ~= g or g.dead) then drop(f) f = nil end
  if not f then
    local by = {} for _, b in o.skeleton.bones do by[b.name] = b end
    f = { geo = g, parts = {}, at = {}, size = {}, k = 1, set = {}, bones = by, turn = 0 } o._dot = f
    for _, names in GROUPS do
      local lo, hi, first, most, col = V3.new(1e9, 1e9, 1e9), V3.new(-1e9, -1e9, -1e9), nil, 0, nil
      for _, name in names do local b = by[name] for _, q in (b and g.bones and g.bones[name]) or {} do
        first = first or b local c, size = q.c, V3.new(q.sx, q.sy, q.sz) local r, u, l = c.XVector, c.YVector, c.ZVector
        local e = V3.new(abs(r.X) * size.X + abs(u.X) * size.Y + abs(l.X) * size.Z, abs(r.Y) * size.X + abs(u.Y) * size.Y + abs(l.Y) * size.Z, abs(r.Z) * size.X + abs(u.Z) * size.Y + abs(l.Z) * size.Z) / 2
        local v = size.X * size.Y + size.Y * size.Z + size.X * size.Z if max(e.X, e.Y, e.Z) < 0.04 then continue end -- (buttons and badges)
        lo = lo:Min(c.Position - e) hi = hi:Max(c.Position + e) if q.col and v > most then most = v col = q.col end
      end end
      if first then
        local p = piece("b") p.Size = (hi - lo) * S p.Color = if col then rgb(col) else Color3.new(1, 1, 1) p.CFrame = NONE p.Parent = E.home
        table.insert(f.parts, p) table.insert(f.size, p.Size) table.insert(f.set, { first, CF.new((hi + lo) / 2 - first.rest) })
      end
    end
  end
  -- (and a little larger the farther away, or on a phone there is nothing left of them to see)
  local k = 1 + math.floor(clamp((math.sqrt((o.position.x - ex) ^ 2 + (o.position.z - ez) ^ 2) - 110) / 290, 0, 1) * 5) / 10
  if k ~= f.k then f.k = k f.turn = 0 for i, p in f.parts do p.Size = f.size[i] * k end end
  f.turn -= 1
  if f.turn <= 0 then -- (the pose as it is now)
    f.turn = 24 o:updateMatrixWorld() local back_ = o._cf:Inverse()
    for i, q in f.set do local c = back_ * q[1]._cf * q[2] f.at[i] = c + c.Position * (S * k - 1) end
  end
  local c = o._cf c += c.Position * LONG for i, p in f.parts do n += 1 parts[n] = p places[n] = c * f.at[i] end
end
local dots = false -- (whether the person drawn now is that far away)
local outline
draw = function(o)
  if o.isSkinned and o.visible then
    if dots then
      if o._rec and o._rec.folder.Parent then hide(o) o._rec.folder.Parent = nil end
      o:place() figure(o) o._on = true o._under = true return
    elseif o._dot then drop(o._dot) o._dot = nil end
  end
  if not o.visible then if o._on or o._under then hide(o) o._under = nil end return end
  o:place()
  local ch = o.children
  if #ch > 0 then o._under = true for i = 1, #ch do draw(ch[i]) end end
  if o.isMesh then
    o._on = true o._under = true
    if o.isSkinned then body(o) elseif o.isLines then lines(o) elseif o.isPoints then points(o) elseif o.isInstanced then many(o)
    else
      local rec = o._rec
      if rec and (rec.geo ~= o.geometry or abs(rec.sx - o._sx) > 0.01 * abs(rec.sx) or abs(rec.sy - o._sy) > 0.01 * abs(rec.sy) or abs(rec.sz - o._sz) > 0.01 * abs(rec.sz)) then
        if rec.geo == o.geometry and #rec.parts <= 40 and not rec.whole then for i, p in rec.parts do local q = (o.geometry.prims or {})[i] if q then local _, size, at = fit(q, o._sx, o._sy, o._sz) p.Size = size rec.loc[i] = at end end rec.sx, rec.sy, rec.sz, rec.cf = o._sx, o._sy, o._sz, nil else drop(rec) rec = nil end
      end
      if not rec then rec = meshRec(o, E.home) o._rec = rec end
      if not rec.clear then tint(rec, material(o)) end
      put(rec, o._cf)
    end
  elseif o.isSprite then o._on = true o._under = true sprite(o) end
  if o.rim ~= nil and (not o._rim or o._rim.on ~= o.rim) then outline(o) end
end
-- how clear all of a thing is (from 0 to 1): at the edge of sight it comes and goes bit by bit
local function veil(t, k)
  t._veil = k local v = 1 - k
  t:traverse(function(_, c) for _, r in { c._rec or false, c._other or false, c._dot or false } do if r then for _, p in r.parts do p.LocalTransparencyModifier = v end end end end)
end
-- a line round all that is in it (E.rim in builder.luau)
outline = function(o)
  local r = o._rim
  if not r then if not o.rim then return end local m, h = Instance.new("Model"), Instance.new("Highlight") r = { m = m, h = h, on = false } o._rim = r h.FillTransparency = 1 h.OutlineColor = Color3.fromRGB(255, 210, 31) h.OutlineTransparency = 0 h.DepthMode = Enum.HighlightDepthMode.Occluded h.Adornee = m h.Parent = m m.Name = "Rim" m.Parent = E.home end
  r.on = o.rim r.h.Enabled = r.on if r.on then o:traverse(function(_, c) if c._rec then for _, p in c._rec.parts do p.Parent = r.m end end end) end
end
THREE.gone = function(o) -- taken out of the scene
  o:traverse(function(_, c) if c._rec then drop(c._rec) c._rec = nil end if c._other then drop(c._other) c._other = nil end if c._dot then drop(c._dot) c._dot = nil end if c._rim then c._rim.m:Destroy() c._rim = nil end c._on = nil c._under = nil end)
end
THREE.plain = THREE.MeshStandardMaterial.new({ color = 0xcccccc })

-- ------------------------------------------------- sky, lamps and rain --
local lamps, drops, torch = {}, {}, nil
-- Roblox's sun: up quickly in the morning and down as quickly, high enough in between for the light to reach every yard
local function sun(h) if h < 5.2 then return h elseif h < 6.6 then return 5.4 + (h - 5.2) / 1.4 * 3 elseif h < 17.2 then return 8.4 + (h - 6.6) / 10.6 * 7 elseif h < 18.8 then return 15.4 + (h - 17.2) / 1.6 * 3.2 end return 18.6 + (h - 18.8) / 5.2 * 5.4 end
local function sky(dt, eye)
  local now, L = G.sky.now, X.Lighting local rain = now.rain or 0
  L.ClockTime = clamp(sun(now.minute / 60), 0, 23.99) local a = clamp(now.amb or 0.8, 0, 1.2)
  local h, f = now.horizon, now.fog local day = clamp(now.sunI / 2.2, 0, 1) ^ 0.7
  L.Brightness = 0.3 + 1.45 * day L.ExposureCompensation = -0.2 * day - 0.05 * rain -- (user: it glared; measured against the web game, whose concrete is a fifth darker at noon)
  L.Ambient = Color3.new(clamp(0.1 + 0.42 * a, 0, 1), clamp(0.1 + 0.43 * a, 0, 1), clamp(0.14 + 0.43 * a, 0, 1))
  L.OutdoorAmbient = Color3.new(clamp(0.13 + 0.48 * a * (0.55 + 0.45 * h.r), 0, 1), clamp(0.13 + 0.49 * a * (0.55 + 0.45 * h.g), 0, 1), clamp(0.17 + 0.49 * a * (0.55 + 0.45 * h.b), 0, 1))
  L.ColorShift_Top = Color3.new(now.sun.r * 0.1, now.sun.g * 0.08, now.sun.b * 0.04)
  -- clear air: a little blue far away; only rain makes it grey and thick
  local A = X.atmosphere if A then A.Color = rgb(f) A.Decay = rgb(h) A.Density = 0.15 + 0.03 * (1 - day) + 0.25 * rain A.Haze = 0.9 * day * (1 - rain) + 1.8 * rain A.Offset = 0.15 end
  local C = X.clouds if C then C.Cover = clamp((G.sky.cover or 0.45) + rain * 0.35, 0, 1) C.Density = 0.35 + rain * 0.5 C.Color = Color3.new(1 - rain * 0.4, 1 - rain * 0.4, 1 - rain * 0.36) end
  local K = X.colour if K then K.Saturation = -0.14 * day - 0.06 * rain K.Contrast = 0.07 K.Brightness = 0 K.TintColor = Color3.new(1, 1 - 0.01 * day, 1 - 0.035 * day) end
  -- the lamps near the player
  local list = if now.lamp > 0 then {} else nil
  if list then for _, s in G.sky.lampSprites do if s.visible then local d = (s.x - eye.X) ^ 2 + (s.z - eye.Z) ^ 2 if d < 8100 then table.insert(list, { d, s }) end end end table.sort(list, function(p, q) return p[1] < q[1] end) end
  for i = 1, 8 do
    local q, l = list and list[i], lamps[i]
    if q and not l then l = piece("o") l.Size = V3.new(1.1, 1.1, 1.1) l.Material = Mat.Neon l.Color = Color3.fromRGB(255, 240, 200) local p = Instance.new("PointLight") p.Range = 46 p.Brightness = 1.3 p.Color = Color3.fromRGB(255, 226, 170) p.Parent = l l.Parent = E.home lamps[i] = l end
    if l then
      local k = if q then q[2].k else nil -- (1: a strong one over the road, 2: the lamp of a room)
      if k and l.Name ~= "k" .. k then l.Name = "k" .. k local p = l:FindFirstChildOfClass("PointLight") p.Range = if k == 2 then 26 elseif k == 1 then 58 else 46 p.Brightness = if k == 2 then 0.9 elseif k == 1 then 1.8 else 1.3 local z = if k == 2 then 0.5 else 1.1 l.Size = V3.new(z, z, z) end
      move(l, if q then CF.new(q[2].x * S, q[2].y * S, q[2].z * S) else NONE)
    end
  end
  -- a cone of light: the torch of the phone, or at night the headlight of what the player drives (src/world/nightlights.js); and the helicopter's
  local p = G.player local v = p and p.vehicle
  local own, drive = p and not v and R.T(G.torch) and not R.T(p.down) and p.health > 0, v and R.T(v.spec.engine) and not R.T(v.broken) and now.lamp > 0
  if (own or drive) and not torch then
    torch = piece("b") torch.Size = V3.new(0.05, 0.05, 0.05) torch.Transparency = 1 local l = Instance.new("SpotLight") l.Face = Enum.NormalId.Front l.Color = Color3.fromRGB(255, 243, 218) l.Shadows = false l.Parent = torch torch.Parent = E.home
  end
  if torch then
    local l = torch:FindFirstChildOfClass("SpotLight") local on = R.T(own or drive) if l.Enabled ~= on then l.Enabled = on end
    if on then
      local x, y, z, h, tilt = p.pos.x, p.pos.y, p.pos.z, p.heading, -0.16
      if v then h, tilt = v.heading, -0.09 - (v.pitch or 0) local nose = (v.spec.nose or 1) + 0.05 x, y, z = v.pos.x + sin(h) * nose, v.pos.y + 0.95 + sin(v.pitch or 0) * nose, v.pos.z + cos(h) * nose l.Range = 60 l.Angle = 70 l.Brightness = 3
      else
        if p.mode == "fp" then h, tilt = p.yaw, clamp(p.pitch, -1.2, 1.2) end y += if R.T(p.crouching) then 0.85 else 1.2 x += sin(h) * 0.42 - cos(h) * 0.2 z += cos(h) * 0.42 + sin(h) * 0.2 l.Range = 56 l.Angle = 58 l.Brightness = 2.2
      end
      local at, q = V3.new(x, y, z) * S, cos(tilt) move(torch, CF.lookAt(at, at + V3.new(sin(h) * q, sin(tilt), cos(h) * q)))
    end
  end
  local s = R.T(G.sky.search) and G.sky.search or nil
  if s and not E.search then local o = piece("b") o.Size = V3.new(0.05, 0.05, 0.05) o.Transparency = 1 local l = Instance.new("PointLight") l.Color = Color3.fromRGB(228, 237, 255) l.Range = 46 l.Brightness = 2.5 l.Parent = o o.Parent = E.home E.search = o end
  if E.search then move(E.search, if s then CF.new(s.x * S, (s.y + 4) * S, s.z * S) else NONE) end
end
local wet = 0
local function rainfall(dt, eye)
  local rain = G.sky.rain or 0 if rain < 0.06 then if wet > 0 then for _, d in drops do move(d.p, NONE) end wet = 0 end return end
  local k = floor(24 + 66 * rain) wet = k
  for i = 1, k do
    local d = drops[i]
    if not d then d = { x = 0, y = -99, z = 0 } d.p = piece("b") d.p.Size = V3.new(0.05, 2.4, 0.05) d.p.Color = Color3.fromRGB(200, 214, 226) d.p.Transparency = 0.45 d.p.Parent = E.home drops[i] = d end
    d.y -= 17 * dt
    if d.y < eye.Y - 3 or abs(d.x - eye.X) > 11 or abs(d.z - eye.Z) > 11 then d.x, d.y, d.z = eye.X + (math.random() - 0.5) * 20, eye.Y + 3 + math.random() * 7, eye.Z + (math.random() - 0.5) * 20 end
    move(d.p, if G.sky:covered(d.x, d.y, d.z) then NONE else CF.new(d.x * S, d.y * S, d.z * S))
  end
  for i = k + 1, #drops do move(drops[i].p, NONE) end
end

-- --------------------------------------------------------- every frame --
local skyT, stood = 0, nil
-- The dark on the ground under people and vehicles: without it they seem to float, and where Roblox makes no shadows it is all there is.
local blobs, laid, wheels = {}, 0, {}
local function blob(c, w, l)
  laid += 1 local p = blobs[laid]
  if not p then p = piece("b") p.Name = "Under" p.Transparency = 1 local d = Instance.new("Decal") d.Name = "Blob" d.Face = Enum.NormalId.Top d.Texture = have.blob d.Parent = p p.Parent = E.home blobs[laid] = p end
  if abs(p.Size.X - w * S) > 0.05 or abs(p.Size.Z - l * S) > 0.05 then p.Size = V3.new(w * S, 0.05, l * S) end
  move(p, c + c.Position * LONG)
end
local function under(t, d) -- a person or a vehicle that is drawn
  if t.isSkinned then
    if d > 2000 or t.parent ~= G.scene then return end local p = t.position local y = p.y
    if G.player and t == G.player.mesh then if G.player.vehicle then return end y = G.physics:groundAt(p.x, p.z, p.y + 0.3) end
    if p.y - y > 2.5 then return end local k = (1 - (p.y - y) * 0.25) * (if t._cf.YVector.Y < 0.6 then 1.5 else 1)
    blob(CF.new(p.x, y + 0.06, p.z) * CF.Angles(0, t.rotation.y, 0), 0.86 * k, 0.72 * k)
  else
    local v = wheels[t] if not v or d > 8100 then return end local c = t._cf if c.YVector.Y < 0.6 then return end
    local f = v.foot if not f then f = { 0.3, 0.5, 0 } local lo, hi = 0, 0 for _, q in (v.shape and v.shape.prims) or {} do local o, r, u, b = q.c.Position, q.c.XVector, q.c.YVector, q.c.ZVector
      f[1] = max(f[1], abs(o.X) + (abs(r.X) * q.sx + abs(u.X) * q.sy + abs(b.X) * q.sz) / 2) local z = (abs(r.Z) * q.sx + abs(u.Z) * q.sy + abs(b.Z) * q.sz) / 2 lo = min(lo, o.Z - z) hi = max(hi, o.Z + z) end f[2] = (hi - lo) / 2 f[3] = (hi + lo) / 2 v.foot = f end
    blob(c * CF.new(0, 0.09, f[3]), f[1] * 2.5, f[2] * 2.3)
  end
end
-- (the limbs of those who are drawn less often are worked out less often too, just before they are drawn)
local Humanoid = M["entities/humanoid"].Humanoid
local limbs = Humanoid.update
function Humanoid:update(dt, speed)
  local m = self.mesh local every = m._every or 1
  if every > 1 then self.owed = (self.owed or 0) + dt if (frame + 1 + m.id) % every ~= 0 then return end dt = min(self.owed, 0.2) end
  self.owed = 0 return limbs(self, dt, speed)
end
-- (what is small would be lost in hands as big as these: it is made larger, and held further out)
local LARGER = { sling = { 1.45, -0.03, 0.095 }, tea = { 1.6, -0.12, 0.02 }, goldgun = { 1.45, -0.07, 0.02 }, bag = { 1.3, -0.08, 0 } }
local take = Humanoid.hold
function Humanoid:hold(what)
  if what == self.held then return end
  take(self, what) local l, p = LARGER[what or ""], self.prop if not l or not p then return end
  p.scale:setScalar(l[1]) p.position.y += l[2] p.position.z += l[3]
  local pull = p.userData and p.userData.pull if pull then p.userData.pull = function(o, d) return pull(o, d / l[1]) end end
end
local View = {} View.__index = View
function View:setSize() end
View.level = 0
function View:setLevel(k)
  k = clamp(k, 0, 4) self.level = k range(k) Scene.level(k) if detail ~= k then detail = k for p, w in worn do pcall(dress, p, w) end end G.plain = k == 4
  for _, e in X.Lighting:GetChildren() do if e:IsA("PostEffect") and e ~= X.colour then e.Enabled = k < 4 end end if X.clouds then X.clouds.Enabled = k < 4 end
  X.Lighting.GlobalShadows = k < 3 pcall(function() X.Lighting.PrioritizeLightingQuality = k < 2 end) -- (sharp shadows, or none but soft ones)
  G.quality = if k >= 2 then "low" elseif k == 1 then "medium" else "high" -- (the game goes by it when it says who is close enough for all details)
end
-- the setting: one level, or (auto) the game finds the right one while it is played
function View:setQuality(q) local s = G.settings and G.settings.quality self.auto = s == nil or s == "auto" if not self.auto then self:setLevel(if s == "lowest" then 4 elseif s == "low" then 3 elseif s == "medium" then 1 else 0) elseif not self.found then self.found = true self:setLevel(if G.touch then 1 else 0) else self:setLevel(self.level) end end
local SIGHT = { near = 0.6, normal = 1, far = 1.4, most = 1.9 }
function View:setSight(k) sight = SIGHT[k or "normal"] or 1 range(self.level) Scene.seen = sight Scene.sight(sight) end
local A = { t = 0, n = 0, slow = 0, quick = 0, rest = 6, bad = {}, times = {} } -- `bad`: until when not to try that level again; longer each time it was too much
local function adapt(view)
  local now = W.P.now() local d = now - (A.at or now) A.at = now if d <= 0 or d > 700 then return end -- (something was being made)
  if A.rest > 0 then A.rest -= d / 1000 return end
  A.t += d A.n += 1 if A.t < 2000 then return end local fps = A.n * 1000 / A.t A.t, A.n = 0, 0
  if fps < 27 then
    A.slow += if fps < 18 then 2 else 1 A.quick = 0
    if A.slow >= 2 and (view.level < 3 or view.level == 3 and fps < 20) then local k = (A.times[view.level] or 0) + 1 A.times[view.level] = k A.bad[view.level] = now + min(600, 30 * 2 ^ k) * 1000 view:setLevel(view.level + 1) A.slow = 0 A.rest = 3 end
  elseif fps > 52 then
    A.quick += 1 A.slow = 0
    if A.quick >= 6 and view.level > 0 and now > (A.bad[view.level - 1] or 0) then view:setLevel(view.level - 1) A.quick = 0 A.rest = 3 end
  else A.slow, A.quick = 0, 0 end
end
function View:counts() -- for the page that checks the device (report.luau)
  local things, near = 0, 0
  for _, t in self.scene.children do if t.visible then t:traverse(function(_, c) local r = c._rec if r and c._on then things += #r.parts if r.geo and r.geo.full and c.isSkinned then near += 1 end end end) end end
  return { still = Scene.count(), things = things, moved = E.moved or 0, near = near }
end
function View:render(dt)
  frame += 1 n = 0 if self.auto then adapt(self) end
  local cam, scene = self.camera, self.scene
  cam:view() local c = cam._cf local eye, look = c.Position, c.LookVector ex, ez = eye.X, eye.Z
  local o = cam.offset
  if o and o[1] ~= 0 then local w, h = W.P.size() local half = math.tan(math.rad(cam.fov) / 2) * w / h c *= CF.Angles(0, -math.atan(o[1] * 2 * half), 0) end
  local C = X.camera C.CFrame = c + c.Position * LONG C.FieldOfView = clamp(cam.fov, 5, 118) C.Focus = CF.new(eye * S)
  laid = 0 local ground = have.blob and detail < 4 if ground and frame % 30 == 1 then table.clear(wheels) if G.vehicles then for _, v in G.vehicles.list do wheels[v.group] = v end end end
  for _, t in scene.children do
    if t == cam then for _, q in t.children do draw(q) end
    elseif t.visible then
      -- who is far off or behind one's back moves less often (a car is quicker than a person: it counts as a fifth as far)
      local p = t.position local dx, dz = p.x - eye.X, p.z - eye.Z local d = dx * dx + dz * dz
      local every, live, q = 1, t.isSkinned or #t.children > 0, if t.isSkinned then d else d / 25
      if d > 100 and live then if dx * look.X + (p.y - eye.Y) * look.Y + dz * look.Z < -3 then every = back elseif q > far2 then every = if q > 90000 then 8 else 4 elseif q > mid2 then every = 3 elseif q > near2 then every = 2 end end
      t._every = every
      local lim = if t.isSkinned then gone2 else cars2
      if live and d > lim then if t._on or t._under then hide(t) t._under = nil end
      elseif every == 1 or (frame + t.id) % every == 0 or not t._under then
        local new = not t._under or t._dot ~= nil and d <= dot2 dots = t.isSkinned and d > dot2 and t._rim == nil if dots and not t._dot then new = true end fine = if not live then 0 elseif t.isSkinned then (if d > 22500 then 0.3 elseif d > 4900 then 0.2 else 0) elseif d > 62500 then 0.5 elseif d > 10000 then 0.26 else 0 draw(t) fine = 0 dots = false
        if live then local k = if d < lim * 0.8 then 1 else math.ceil(clamp((1 - math.sqrt(d / lim)) / 0.1, 0.01, 1) * 7) / 7 if k ~= (t._veil or 1) or new and k < 1 then veil(t, k) end end
      end
      if ground and live and t._under and (d < 30 or dx * look.X + (p.y - eye.Y) * look.Y + dz * look.Z > 0) then under(t, d) end
    elseif t._on or t._under then hide(t) t._under = nil end
  end
  for i = laid + 1, #blobs do local p = blobs[i] if p.CFrame ~= NONE then move(p, NONE) end end
  skyT -= dt if skyT <= 0 then skyT = 0.25 sky(dt, eye) if #Sign.portraits > 0 then E.portraits(eye) end end
  rainfall(dt, eye)
  flush()
  local far = not stood or (eye.X - stood.X) ^ 2 + (eye.Z - stood.Z) ^ 2 > 900 stood = eye -- (a game loaded, carried to the nurse: everything there is there at once)
  Scene.update(eye.X, eye.Z, far, eye.Y)
end
-- ---------------------------------------------------- pictures of people --
-- a thing as it stands, once and for all, in parts of its own (a folder)
local function still(o, to)
  if not o.visible then return end o:place() for _, c in o.children do still(c, to) end
  if not o.isMesh or o.isLines or o.isPoints or o.isInstanced then return end
  if o.isSkinned then local rec = bodyRec(o) for _, l in rec.bones do resize(l, l.bone._sx) if l.size > 0 then local c = l.bone._cf c += c.Position * LONG for i, p in l.parts do p.CFrame = c * l.at[i] end end end rec.folder.Parent = to
  else local rec = meshRec(o, to) local c = o._cf c += c.Position * LONG for i, p in rec.parts do p.CFrame = c * rec.loc[i] end end
end
-- The athletes' posters: the web game photographs its own figure of each (posters.js); here the figure stands in the
-- picture, made once somebody comes near. One at a time, so that nobody notices.
function E.portraits(eye)
  for i, q in Sign.portraits do
    local at = q[3].CFrame.Position / S if (at.X - eye.X) ^ 2 + (at.Y - eye.Y) ^ 2 + (at.Z - eye.Z) ^ 2 > 400 then continue end
    table.remove(Sign.portraits, i) local cast, who = M["entities/cast"], nil for _, l in { cast.ATHLETES, cast.HONOURS } do for _, o in l do if o.name == q[2] then who = o end end end if not who then return end
    local m = Humanoid.new(who.look, false) local h = who.look.height or 1.7 m:set("cheer", true) for _ = 1, 30 do m:update(0.05, 0) end m.mesh.rotation.y = 0.18
    local cam = Instance.new("Camera") cam.FieldOfView = 20 cam.CFrame = CF.lookAt(V3.new(0, h * 0.82, 3.6) * S, V3.new(0, h * 0.8, 0) * S) cam.Parent = q[1] q[1].CurrentCamera = cam
    q[1].Ambient = Color3.fromRGB(196, 190, 184) q[1].LightColor = Color3.fromRGB(255, 244, 226) q[1].LightDirection = V3.new(0.4, -0.6, -0.8)
    local f = Instance.new("Folder") still(m.mesh, f) f.Parent = q[1] m:dispose() return
  end
end
E.still = still
function E.start(whole) -- gives what boot.luau asks for
  return function(scene, camera, step)
    E.home = Instance.new("Folder") E.home.Name = "Things" E.home.Parent = X.stage
    Scene.build(whole, step) Scene.update(66, 82, true)
    return setmetatable({ scene = scene, camera = camera }, View)
  end
end
end
