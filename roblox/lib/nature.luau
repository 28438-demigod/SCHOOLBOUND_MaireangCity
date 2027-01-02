--!nocheck
-- What grows, and the hills on the horizon. A tree near the player has boughs and many tufts of leaves, one further off
-- is a few blocks. Grass, weeds, flowers, stones and fallen leaves stand round the player's feet: a fixed number of
-- parts, always put where the player is now.
return function(R, M, W)
local E = M["lib/nature"]
local G = M["core/game"].G
local X, S = W.P.rbx, W.P.studs
local Instance, Enum, Color3, V3, CF = X.Instance, X.Enum, X.Color3, X.Vector3, X.CFrame
local byte, floor, max, min, abs, cos, sin, sqrt, pi = string.byte, math.floor, math.max, math.min, math.abs, math.cos, math.sin, math.sqrt, math.pi
local N = 92
local Mat, NONE = Enum.Material, CF.new(0, -4000, 0)
local Scene = M["lib/scene"]

local function dice(seed) local v = floor(abs(seed)) % 2147483645 + 1 for _ = 1, 3 do v = v * 16807 % 2147483647 end return function(a, b) v = v * 16807 % 2147483647 local q = v / 2147483647 if a then return a + (b - a) * q end return q end end
local function mould(kind, mat, shadow)
  local p = Scene.mould(kind) p.Anchored = true p.CanCollide = false p.CanTouch = false p.CanQuery = false p.Massless = true p.Material = Mat[mat] p.CastShadow = shadow == true
  return p
end
local LEAF, WOOD, BLADE, SMOOTH, HILL, ROOT
local function ready()
  if LEAF then return end
  LEAF, WOOD, BLADE, SMOOTH, HILL, ROOT = mould("b", "LeafyGrass", true), mould("c", "Wood", true), mould("b", "Grass", true), mould("b", "SmoothPlastic"), mould("w", "Grass"), mould("w", "Wood") E.ball, E.blade, E.bit = mould("o", "SmoothPlastic"), mould("w", "Grass"), mould("b", "SmoothPlastic")
end
-- bright, not glaring (user): a third of the colour goes, as for the ground (tools/scene.mjs)
local function calm(r, g, b) local l = 0.3 * r + 0.59 * g + 0.11 * b local function f(q) return max(0, min(1, (l + (q - l) * 0.68) * 0.93)) end return f(r), f(g), f(b) end
local UP = CF.Angles(0, 0, pi / 2) -- (a cylinder lies along x)
local home -- where the parts made now belong
local function put(kind, r, g, b, sx, sy, sz, cf) -- in metres
  r, g, b = calm(r, g, b) local p = kind:Clone() p.Color = Color3.new(r, g, b) p.Size = V3.new(sx * S, sy * S, sz * S) p.CFrame = CF.new(cf.Position * S) * cf.Rotation p.Parent = home return p
end
local function beam(r, g, b, ax, ay, az, bx, by, bz, d) -- a round bar from a to b
  local A, B = V3.new(ax, ay, az), V3.new(bx, by, bz) local l = (B - A).Magnitude if l < 0.02 then return end
  put(WOOD, r, g, b, l, d, d, CF.lookAt((A + B) / 2, B) * CF.Angles(0, pi / 2, 0))
end

-- --------------------------------------------------------------- the trees --
-- leaves and trunk of each kind (lib/world.luau tells which is which)
local TREE = {
  { c = { 0.35, 0.67, 0.23 }, t = { 0.62, 0.55, 0.46 } }, { c = { 0.31, 0.64, 0.21 }, t = { 0.52, 0.37, 0.26 } }, { c = { 0.4, 0.75, 0.27 }, t = { 0.5, 0.36, 0.24 } }, { c = { 0.29, 0.61, 0.2 }, t = { 0.54, 0.4, 0.29 } },
  { c = { 0.44, 0.76, 0.25 }, t = { 0.65, 0.55, 0.42 } }, { c = { 0.57, 0.83, 0.28 }, t = { 0.52, 0.65, 0.34 } }, { c = { 0.24, 0.6, 0.25 }, t = { 0.5, 0.4, 0.3 } }, { c = { 0.36, 0.71, 0.24 }, t = { 0.58, 0.52, 0.45 } },
  { c = { 0.3, 0.64, 0.22 }, t = { 0.74, 0.72, 0.63 } }
}
local RUBBER, ORCHARD, BUSH, ROUND, PALM, BANANA, ASHOKA, TIERS, ARECA = 1, 2, 3, 4, 5, 6, 7, 8, 9

-- A tree out of its two shapes (tools/plants.mjs made them in the usual size of their kind): leaves and wood, as high, broad and
-- bent as this one. `v`: which of the shapes, "n0" and "n1" for close by, "f0" for far away. Without them: false.
local about = nil
local function shaped(t, v)
  if not Scene.tree then return false end
  if not about then about = {} for _, q in Scene.treeList.trees do about[q[2]] = q end end
  local name = "t" .. t.T .. v local A, B = Scene.tree(name .. "l"), Scene.tree(name .. "w") if not A or (about[name .. "w"] and not B) then return false end
  local d, k, g = TREE[t.T], t.tint, CF.new(t.x * S, t.y * S, t.z * S) * CF.Angles(0, t.rot, 0) local wide = if t.wide then 1.35 else 1
  for i, p in { A, B } do local q = about[name .. (if i == 1 then "l" else "w")] local m, s, u = q[3], q[4], q[5] p = p:Clone()
    local w, h = t.cr / u[3] * wide, if i == 1 then t.ch / u[4] else (if u[1] > 0 then (t.th + t.ch * 0.4) / (u[1] + u[4] * 0.4) else 1)
    local y = if i == 1 then t.th + (m[2] - u[1]) * h else m[2] * h
    p.Size = V3.new(s[1] * w * S, s[2] * h * S, s[3] * w * S) p.CFrame = g * CF.new(m[1] * w * S, y * S, m[3] * w * S)
    local c, b = if i == 1 then d.c else d.t, if i == 1 then 1.22 else 1.12 p.Color = Color3.new(calm(c[1] * k * b, c[2] * k * b, c[3] * k * b)) p.Material = if i == 1 then LEAF.Material else Mat.Wood if i == 1 then pcall(function() p.MaterialVariant = LEAF.MaterialVariant end) end
    p.Transparency = 0 p.Reflectance = 0 p.CastShadow = true p.Parent = home
  end
  return true
end

-- the tree from far away
local function plain(t)
  if shaped(t, "f0") then return end
  local d = TREE[t.T] local k, x, y, z, th, cr, ch, rot = t.tint, t.x, t.y, t.z, t.th, t.cr, t.ch, t.rot
  local r, g, b, br, bg, bb = d.c[1] * k, d.c[2] * k, d.c[3] * k, d.t[1] * k, d.t[2] * k, d.t[3] * k
  if t.wide then cr *= 1.5 end
  if th > 0 then put(WOOD, br, bg, bb, th + 0.5, t.tr * 1.7, t.tr * 1.7, CF.new(x, y + th / 2 - 0.05, z) * UP) end
  local top, T = y + th, t.T local function at(a, q) return x + cos(rot + a) * q, z + sin(rot + a) * q end
  local function block(k2, w, high, l, x1, y1, z1, a, tip) put(LEAF, r * k2, g * k2, b * k2, w, high, l, CF.new(x1, y1, z1) * CF.Angles(tip or 0, a, (tip or 0) * 0.7)) end
  if T == RUBBER or T == ORCHARD then
    block(0.84, cr * 1.85, cr * 1.05, cr * 1.6, x, top + ch * 0.12, z, rot, 0.08) local ax, az = at(0, cr * 0.4) block(1, cr * 1.45, cr, cr * 1.5, ax, top + ch * 0.12 + cr * 0.62, az, rot + 0.5, -0.16) if not t.wide then ax, az = at(3, cr * 0.35) block(1.14, cr * 1.05, cr * 0.7, cr * 1.05, ax, top + ch * 0.12 + cr * 1.2, az, rot + 1.1, 0.2) end
  elseif T == BUSH then cr *= 0.8 ch *= 0.86 block(1, cr * 1.6, ch * 1.35, cr * 1.45, x, y + ch * 0.5, z, rot) local ax, az = at(1, cr * 0.45) block(1.12, cr * 1.05, ch * 0.95, cr * 1.05, ax, y + ch * 0.42, az, rot + 0.7, 0.15)
  elseif T == ROUND then
    block(0.82, cr * 1.7, ch * 0.85, cr * 1.6, x, top + ch * 0.28, z, rot, 0.06) for i = 0, 3 do local ax, az = at(i * 1.57 + 0.4, cr * 0.62) block(0.92 + i % 2 * 0.1, cr * 0.95, ch * 0.62, cr * 0.95, ax, top + ch * (0.42 + i % 2 * 0.16), az, rot + i, 0.18) end local ax, az = at(3.6, cr * 0.15) block(1.14, cr * 1.15, ch * 0.55, cr * 1.15, ax, top + ch * 1.02, az, rot + 1.2, -0.12)
  elseif T == ASHOKA then for i = 0, 4 do local q = cr * (1.75 - i * 0.32) block(0.86 + i * 0.07, q, ch * 0.52, q, x, top + ch * (0.12 + i * 0.4), z, rot + i * 0.6) end
  elseif T == TIERS then for i = 0, 2 do local q = cr * (1.85 - i * 0.5) local ax, az = at(i * 2, 0.15) block(0.86 + i * 0.13, q, ch * 0.62, q, ax, top - 0.3 + i * ch * 1.1, az, rot + i * 0.7) end
  else -- palms and bananas: leaves that arch over
    local f, l, w = if (T == PALM or T == ARECA) then 9 else 6, (if (T == PALM or T == ARECA) then 3.2 else 2.6) * cr, if (T == PALM or T == ARECA) then 0.5 else 0.62
    for i = 0, f - 1 do
      local a, el = rot + i / f * 2 * pi, if (T == PALM or T == ARECA) then 0.35 - i % 2 * 0.25 else 0.8 - i % 3 * 0.25 local c0 = CF.new(x, top, z) * CF.Angles(0, a, 0)
      local p = c0 * CF.Angles(-el, 0, 0) put(BLADE, r, g, b, w, 0.04, l * 0.55, p * CF.new(0, 0, l * 0.27)) p *= CF.new(0, 0, l * 0.53) * CF.Angles(el + 0.55, 0, 0) put(BLADE, r * 0.86, g * 0.88, b * 0.86, w * 0.75, 0.04, l * 0.55, p * CF.new(0, 0, l * 0.26))
    end
  end
end

-- the tree close by
local function full(t)
  if shaped(t, if t.tint * 60 % 2 < 1 then "n0" else "n1") then
    if t.T == RUBBER then -- (tapped: the cut in the bark, and the cup under it)
      local a, tr, k, d = t.rot + 1, t.tr, t.tint, TREE[1].t local c = CF.new(t.x + sin(a) * tr * 1.05, t.y + 1.25, t.z + cos(a) * tr * 1.05) * CF.Angles(0, a, 0)
      put(SMOOTH, d[1] * k * 0.55, d[2] * k * 0.5, d[3] * k * 0.45, tr * 1.6, 0.05, 0.05, c * CF.Angles(0, 0, 0.5)) put(SMOOTH, 0.96, 0.95, 0.9, 0.014, 0.26, 0.05, c * CF.new(-tr * 0.6, -0.24, 0)) put(WOOD, 0.2, 0.19, 0.19, 0.09, 0.13, 0.13, c * CF.new(-tr * 0.6, -0.42, 0.07) * UP)
    end
    return
  end
  local d, rnd = TREE[t.T], dice(t.x * 131 + t.z * 977 + 5) local k, x, y, z, th, tr, cr, ch, rot, T = t.tint, t.x, t.y, t.z, t.th, t.tr, t.cr, t.ch, t.rot, t.T
  local r, g, b, br, bg, bb = d.c[1] * k, d.c[2] * k, d.c[3] * k, d.t[1] * k, d.t[2] * k, d.t[3] * k
  local top = y + th
  local function leaf(q, sx, sy, sz, cx, cy, cz, tip) q *= rnd(0.95, 1.06) put(LEAF, r * q * rnd(0.96, 1.06), g * q, b * q, sx, sy, sz, CF.new(cx, cy, cz) * CF.Angles(rnd(-tip, tip), rnd(0, 6.28), rnd(-tip, tip))) end
  -- a crown round (cx, cy, cz): dark inside, tufts all over it, and small ones that stand out
  local function crown(cx, cy, cz, rx, ry, n, m, fine) -- (`fine`: smaller tufts, more of them)
    fine = fine or 1 leaf(0.62, rx * 1.05, ry * 1.05, rx * 1.05, cx, cy, cz, 0.1)
    for i = 0, n - 1 do
      local v = 0.94 - (i + 0.5) / n * 1.8 local a, q, f, s = i * 2.39996 + rot, sqrt(1 - v * v), rnd(0.6, 0.74) + (1 - fine) * 0.35, rx * rnd(0.56, 0.8) * fine
      leaf(if v > 0.3 then 1.13 elseif v < -0.3 then 0.78 else 0.97, s, s * rnd(0.6, 0.8), s, cx + cos(a) * q * rx * f, cy + v * ry * f, cz + sin(a) * q * rx * f, 0.45)
    end
    for i = 1, m do
      local v = rnd(-0.55, 0.95) local a, q, f, s = i * 2.39996 * 1.7 + rot, sqrt(1 - v * v), rnd(0.88, 1.04), rx * rnd(0.24, 0.4) * fine
      leaf(if v > 0.2 then 1.22 else 0.92, s, s * rnd(0.5, 0.8), s, cx + cos(a) * q * rx * f, cy + v * ry * f, cz + sin(a) * q * rx * f, 0.7)
    end
  end
  -- a trunk in three pieces that leans a little, thicker at its foot
  local lx, lz = rnd(-0.05, 0.05) * th, rnd(-0.05, 0.05) * th
  local function trunk(D, thin)
    local px, py, pz, q = x, y - 0.25, z, D
    for i, s in { 0.3, 0.66, 1.04 } do local nx, ny, nz = x + lx * s + rnd(-0.03, 0.03) * th * (if i < 3 then 1 else 0), y + th * s, z + lz * s + rnd(-0.03, 0.03) * th * (if i < 3 then 1 else 0) local c = rnd(0.94, 1.06) beam(br * c, bg * c, bb * c, px, py, pz, nx, ny, nz, q) px, py, pz = nx, ny - 0.02, nz q *= thin end
    for i = 0, 3 do local a = rot + i * 1.57 + rnd(-0.3, 0.3) put(ROOT, br * 0.9, bg * 0.9, bb * 0.9, D * 0.42, D * rnd(0.9, 1.5), D * 0.95, CF.new(x + sin(a) * D * 0.62, y + D * 0.38, z + cos(a) * D * 0.62) * CF.Angles(0, a + pi, 0)) end
  end
  local function boughs(n, cy, rx, up) for i = 1, n do local a = rot + i / n * 6.28 + rnd(-0.4, 0.4) beam(br * 0.92, bg * 0.92, bb * 0.92, x + lx * 0.9, top - th * up, z + lz * 0.9, x + lx + cos(a) * rx * rnd(0.5, 0.7), cy + rnd(-0.2, 0.3) * ch, z + lz + sin(a) * rx * rnd(0.5, 0.7), tr * rnd(0.55, 0.8)) end end
  if T == RUBBER then
    trunk(tr * 2.1, 0.84) boughs(4, top + ch * 0.3, cr, 0.16) crown(x + lx, top + ch * 0.42, z + lz, cr, ch, 8, 7)
    local a = rot + 1 local c = CF.new(x + sin(a) * tr * 1.02 + lx * 0.18, y + 1.25, z + cos(a) * tr * 1.02 + lz * 0.18) * CF.Angles(0, a, 0) -- (tapped: the cut in the bark, and the cup under it)
    put(SMOOTH, br * 0.55, bg * 0.5, bb * 0.45, tr * 1.9, 0.05, 0.03, c * CF.Angles(0, 0, 0.5)) put(SMOOTH, 0.96, 0.95, 0.9, 0.014, 0.26, 0.03, c * CF.new(-tr * 0.7, -0.24, 0)) put(WOOD, 0.2, 0.19, 0.19, 0.09, 0.13, 0.13, c * CF.new(-tr * 0.7, -0.42, 0.07) * UP)
  elseif T == ORCHARD then trunk(tr * 2.2, 0.82) boughs(4, top + ch * 0.25, cr, 0.3) crown(x + lx, top + ch * 0.4, z + lz, cr, ch * 0.95, 17, 15, 0.8)
  elseif T == ROUND then
    trunk(tr * 2.3, 0.86) boughs(5, top + ch * 0.2, cr, 0.25) crown(x + lx, top + ch * 0.46, z + lz, cr, ch * 0.92, 20, 16, 0.78)
    crown(x + lx + cos(rot) * cr * 0.62, top + ch * 0.18, z + lz + sin(rot) * cr * 0.62, cr * 0.6, ch * 0.55, 6, 4)
  elseif T == BUSH then cr *= 0.8 ch *= 0.86 crown(x, y + ch * 0.42, z, cr, ch * 0.9, 8, 10)
  elseif T == ASHOKA then trunk(tr * 2, 0.9) for i = 0, 11 do local q = cr * (1.5 - i * 0.105) local a = rot + i * 2.4 leaf(0.8 + i * 0.035, q, ch * 0.27, q, x + cos(a) * cr * 0.16, top - 0.2 + i * ch * 0.165, z + sin(a) * cr * 0.16, 0.16) end
  elseif T == TIERS then
    trunk(tr * 2, 0.8) for i = 0, 2 do local q, h = cr * (1 - i * 0.26), top - 0.3 + i * ch * 1.1 beam(br, bg, bb, x + lx, h - ch * 0.8, z + lz, x + lx, h + 0.2, z + lz, tr * (1.3 - i * 0.25)) for j = 0, 6 - i do local a = rot + i * 0.5 + j / (7 - i) * 6.28 local w = q * rnd(0.62, 0.82) leaf(if j % 2 == 0 then 0.96 else 1.1, w, ch * rnd(0.26, 0.36), w, x + lx + cos(a) * q * 0.6, h + rnd(-0.12, 0.12), z + lz + sin(a) * q * 0.6, 0.14) end leaf(0.8, q * 0.9, ch * 0.3, q * 0.9, x + lx, h - 0.05, z + lz, 0.05) end
  else
    local palm = (T == PALM or T == ARECA)
    if palm then local n = 6 local px, py, pz = x, y - 0.25, z for i = 1, n do local s = i / n local bend = sin(s * 1.6) * 0.09 * th local nx, ny, nz = x + cos(rot) * bend, y + th * s, z + sin(rot) * bend local c = if i % 2 == 0 then 0.92 else 1.04 beam(br * c, bg * c, bb * c, px, py, pz, nx, ny, nz, tr * (2.2 - s * 0.8)) beam(br * 0.75, bg * 0.75, bb * 0.75, nx, ny - 0.035, nz, nx, ny + 0.035, nz, tr * (2.35 - s * 0.8)) px, py, pz = nx, ny, nz end x, z = px, pz for i = 0, 4 do local a = rot + i * 1.26 put(E.ball, 0.45, 0.6, 0.22, 0.24, 0.24, 0.24, CF.new(x + cos(a) * 0.24, top - 0.16 - i % 2 * 0.1, z + sin(a) * 0.24)) end
    else beam(br, bg, bb, x, y - 0.2, z, x, y + th * 0.6, z, tr * 2.2) beam(br * 1.1, bg * 1.1, bb * 1.1, x, y + th * 0.55, z, x, top + 0.1, z, tr * 1.7) end
    local f, l, w = if palm then 11 else 8, (if palm then 3.2 else 2.5) * cr, if palm then 0.52 else 0.5
    for i = 0, f - 1 do
      local a, el = rot + i / f * 6.28 + rnd(-0.15, 0.15), if palm then 0.62 - i % 3 * 0.34 else 1.05 - i % 3 * 0.3 local p = CF.new(x, top, z) * CF.Angles(0, a, 0) * CF.Angles(-el, 0, 0) local q = rnd(0.9, 1.1)
      for j = 0, 2 do -- (each piece of a leaf: its two halves, hanging down a little from the rib)
        local L = l * (if j == 0 then 0.3 elseif j == 1 then 0.36 else 0.36) local wide = w * (if j == 0 then 0.7 elseif j == 1 then 1 else 0.62) local c = q * (1.06 - j * 0.1)
        for _, s in { 1, -1 } do put(BLADE, r * c, g * c, b * c, wide, 0.03, L * 1.04, p * CF.Angles(0, 0, -s * 0.42) * CF.new(s * wide * 0.48, 0, L / 2)) end
        put(SMOOTH, r * 1.3, g * 1.08, b * 0.9, 0.04, 0.05, L * 1.02, p * CF.new(0, 0.012, L / 2)) p *= CF.new(0, 0, L) * CF.Angles((el + 0.5) * (if palm then 0.46 else 0.4), 0, 0)
      end
    end
  end
end

-- From how many metres trees show their boughs, and how far the grass reaches, at the four levels of detail
local BOUGHS, SHAPED, REACH, level, sight = { 76, 52, 36, 0, 0 }, { 120, 95, 75, 55, 40 }, { 19, 13, 9, 0, 0 }, 0, 1 -- (SHAPED: where the trees are two shapes each)
local wood, made, close = {}, 0, {} -- the trees near the ways; how many of them are there in full; those one could look through
function E.trees(text, AT, near, step)
  ready()
  local i, n, count = 1, #text, 0
  local function num(k) local v = 0 for _ = 1, k do v = v * N + AT[byte(text, i)] i += 1 end return v end
  while i <= n do
    local t = { T = num(1) + 1, x = num(3) / 100 - 900, y = num(3) / 100 - 100, z = num(3) / 100 - 2300, th = num(2) / 100, tr = num(2) / 400, cr = num(2) / 100, ch = num(2) / 100, rot = num(2) / 1000, tint = num(1) / 60, wide = byte(text, i) == 49 } i += 1
    home = near(t.x, t.z) if not t.wide then t.grove = home t.low = Instance.new("Folder") t.low.Name = "Tree" home = t.low table.insert(wood, t) end
    plain(t) if t.low then t.low.Parent = t.grove end
    count += 1 if count % 300 == 0 then step(count / 1700) end
  end
end
-- leaves before the eyes, or between them and the player, let one see through
local function clear(t, on) t.faded = on for _, f in { t.full, t.low } do if f then for _, p in f:GetChildren() do if t.T == BANANA or p.Material ~= Mat.Wood then p.Transparency = if on then 0.85 else 0 end end end end end
local function between(t, x, y, z)
  local palm = (t.T == PALM or t.T == ARECA) or t.T == BANANA local rx, ry = t.cr * (if palm then 2.3 else 1.1), if palm then t.cr * 1.1 else t.ch * 0.85 local cy = t.y + t.th + (if palm then 0 else t.ch * 0.42)
  local p = G.player.pos local ax, ay, az = (x - t.x) / rx, (y - cy) / ry, (z - t.z) / rx local bx, by, bz = (p.x - t.x) / rx - ax, (p.y + 1.3 - cy) / ry - ay, (p.z - t.z) / rx - az
  local l = bx * bx + by * by + bz * bz local k = if l > 1e-6 then min(1, max(0, -(ax * bx + ay * by + az * bz) / l)) else 0
  return (ax + bx * k) ^ 2 + (ay + by * k) ^ 2 + (az + bz * k) ^ 2 < (if t.faded then 1.1 else 0.95)
end
-- (from one shape to the other bit by bit: first the one comes, then the other goes)
local between_ = {}
local function veil(f, v) for _, p in f:GetChildren() do p.LocalTransparencyModifier = v end end
local function settle(t) t.u = nil veil(t.low, 0) if t.full then veil(t.full, 0) end if t.on then t.low.Parent = nil else t.low.Parent = t.grove if t.full then t.full.Parent = nil end end end
local function blend()
  local now = W.P.now()
  for i = #between_, 1, -1 do local t = between_[i]
    local u = if t.u and t.full then min(1, (now - t.u) / 700) else 1 local k = floor(u * 10)
    if u >= 1 then if t.u then settle(t) end between_[i] = between_[#between_] between_[#between_] = nil
    elseif k ~= t.uk then t.uk = k u = k / 10 local a, b = max(0, 1 - u * 2), max(0, u * 2 - 1) veil(t.full, if t.on then a else b) veil(t.low, if t.on then b else a) end
  end
end
local function show(t, on, all)
  if on == (t.on == true) then return end t.on = on
  if on then if not t.full then local f = Instance.new("Folder") f.Name = "Tree" t.full = f home = f full(t) made += 1 if t.faded then clear(t, true) end end t.full.Parent = E.home t.low.Parent = t.grove
  else t.low.Parent = t.grove end
  if all or #between_ > 14 then settle(t) return end
  if not t.u then table.insert(between_, t) end t.u = W.P.now() t.uk = 0 veil(t.full, if on then 1 else 0) veil(t.low, if on then 0 else 1)
end
local turn = 0
local function grow(x, z, all)
  local most = if Scene.models then 400 else 130 local lim, best, bd = if Scene.models then SHAPED[level + 1] * min(1.3, sight) else BOUGHS[level + 1], nil, nil
  for _ = 1, if all then #wood else min(#wood, 36) do
    turn = turn % #wood + 1 local t = wood[turn] local d = (t.x - x) ^ 2 + (t.z - z) ^ 2
    if d < 144 then close[t] = true elseif close[t] then close[t] = nil if t.faded then clear(t, false) end end
    if t.on then if d > (lim + 8) ^ 2 then show(t, false, all or made > most) if made > most then t.full:Destroy() t.full = nil made -= 1 end end
    elseif d < lim * lim then if all or t.full then show(t, true, all) elseif not bd or d < bd then best, bd = t, d end end
  end
  if #between_ > 0 then blend() end
  if best then show(best, true) end -- (one new tree a frame)
end

-- --------------------------------------------------------------- the hills --
local function triangle(a, b, c, th, r, g, bl) -- two wedges back to back, as in tools/scene.mjs
  local l1, l2, l3 = (c - b).Magnitude, (a - c).Magnitude, (b - a).Magnitude if l2 >= l1 and l2 >= l3 then a, b, c = b, c, a elseif l3 >= l1 and l3 >= l2 then a, b, c = c, a, b end
  local n = (b - a):Cross(c - a).Unit if n.Y < 0 then b, c = c, b n = -n end
  local along = (c - b).Unit local foot = b + along * (a - b):Dot(along) local up = a - foot local h = up.Magnitude local u = up.Unit
  for _, q in { { b, 1 }, { c, -1 } } do
    local L = abs((foot - q[1]):Dot(along)) if L > 0.05 then local zz = along * q[2] local xx = u:Cross(zz) local m = (a + q[1]) / 2 - n * (th / 2)
      local p = HILL:Clone() p.Color = Color3.new(calm(r, g, bl)) p.Size = V3.new(th * S, h * S, L * S) p.CFrame = CF.fromMatrix(m * S, xx, u, zz) p.Parent = home end
  end
end
local ring, rest, ringX, ringZ = nil, nil, 0, 0
-- they are never reached: on the way to ทานพอ they go along with the player
function E.horizon(x, z)
  local a, b = max(0, x - 480) + min(0, x + 200), min(0, z + 300) + max(0, z - 300)
  if not ring or abs(a - ringX) + abs(b - ringZ) < (if a == 0 and b == 0 then 0.01 else 30) then return end ringX = a ringZ = b
  if not rest then rest = {} for _, p in ring:GetChildren() do rest[p] = p.CFrame end end
  local by = V3.new(a * S, 0, b * S) for p, c in rest do p.CFrame = c + by end
end
function E.hills(folder)
  ready() home = Instance.new("Folder") home.Name = "Hills" home.Parent = folder ring = home local rnd = dice(11)
  if Scene.tree and Scene.treeList.hills[1] then local good = true for _, q in Scene.treeList.hills do if not Scene.tree(q[2]) then good = false end end
    if good then for _, q in Scene.treeList.hills do local p, m, z, c = Scene.tree(q[2]), q[3], q[4], q[5] p.Size = V3.new(z[1] * S, z[2] * S, z[3] * S) p.CFrame = CF.new(m[1] * S, m[2] * S, m[3] * S) p.Color = Color3.fromRGB(c[1], c[2], c[3]) p.Material = HILL.Material p.CastShadow = false p.Parent = home end return end end
  -- two rows, the further one paler; the Khao Luang range stands in the west
  for _, q in { { 730, 880, 60, 26, 44, 70, 0.42, 0.63, 0.4 }, { 880, 1080, 54, 60, 70, 230, 0.52, 0.68, 0.67 } } do
    local n, hs = q[3], {} for i = 0, n - 1 do local a = i / n * 2 * pi hs[i] = q[4] + rnd() * q[5] + max(0, -cos(a)) * q[6] * (0.6 + 0.4 * sin(a * 7)) + sin(a * 5) * 16 end
    local function at(i, r, h) local a = i / n * 2 * pi return V3.new(cos(a) * r + 90, h, sin(a) * r) end
    for i = 0, n - 1 do local A, B, C, D = at(i, q[1], -14), at(i + 1, q[1], -14), at(i + 1, q[2], hs[(i + 1) % n]), at(i, q[2], hs[i]) local k = rnd(0.95, 1.05) triangle(A, C, B, 6, q[7] * k, q[8] * k, q[9] * k) triangle(A, D, C, 6, q[7] * k * 1.06, q[8] * k * 1.05, q[9] * k * 1.06) end
  end
end

-- ----------------------------------------- what stands round the player's feet --
local soil, sx0, sz0, snx, snz = nil, 0, 0, 0, 0
function E.soil(text, AT, x0, z0, nx, nz) -- 0 grass, 1 earth, 2 dry grass, 3 gravel, 4 something hard
  sx0, sz0, snx, snz = x0, z0, nx, nz local b, at = buffer.create(nx * nz), 0
  for i = 1, #text, 2 do local a = AT[byte(text, i)] local n = a % 18 * N + AT[byte(text, i + 1)] buffer.fill(b, at, a // 18, n) at += n end soil = b
end
local function kind(x, z) if x > 300 and z < -205 then local w = G.terrain.way local q = w:at(x, z) if q and (math.abs(q.o) < 5 or w:town(q.s) > 0.5) then return 4 end end local i, j = floor(x - sx0), floor(z - sz0) if i < 0 or j < 0 or i >= snx or j >= snz then return 0 end return buffer.readu8(soil, j * snx + i) end
E.kind = kind
local CELL = 1.5
local ring = {} for i = -14, 14 do for j = -14, 14 do local d = sqrt(i * i + j * j) * CELL if d < 20 then table.insert(ring, { i, j, d }) end end end table.sort(ring, function(a, b) return a[3] < b[3] end)
local free, live, order, total = { w = {}, b = {} }, {}, {}, { w = 0, b = 0 } -- (w: blades, b: blocks)
local MOST = { { 2100, 300 }, { 1050, 170 }, { 420, 80 }, { 0, 0 }, { 0, 0 } }
local shade = {} -- which squares of 6 m have a tree over them: there leaves lie on the ground
local bed, moved, places, k = nil, {}, {}, 0
local function part(what, cell)
  local l = free[what] local p = table.remove(l)
  if not p then if total[what] >= MOST[level + 1][if what == "w" then 1 else 2] then return nil end total[what] += 1 p = (if what == "w" then E.blade else E.bit):Clone() p.CFrame = NONE p.Parent = bed end
  table.insert(cell, { what, p }) return p
end
local function lay(cell, what, r, g, b, sx, sy, sz, cf) local p = part(what, cell) if not p then return end p.Color = Color3.new(calm(r, g, b)) p.Size = V3.new(max(0.05, sx * S), max(0.05, sy * S), max(0.05, sz * S)) p.LocalTransparencyModifier = 1 k += 1 moved[k] = p places[k] = CF.new(cf.Position * S) * cf.Rotation end
local FLOWER = { { 0.98, 0.98, 0.95 }, { 1, 0.86, 0.2 }, { 0.98, 0.98, 0.95 }, { 0.95, 0.55, 0.75 }, { 0.72, 0.6, 0.95 } }
local FALLEN = { { 0.72, 0.5, 0.2 }, { 0.82, 0.66, 0.25 }, { 0.55, 0.36, 0.18 }, { 0.5, 0.6, 0.2 } }
local function sow(i, j) -- one square: always the same things on it
  local cell, rnd = {}, dice(i * 7919 + j * 104729 + 3) local x, z = (i + rnd(0.1, 0.9)) * CELL, (j + rnd(0.1, 0.9)) * CELL local q = kind(x, z)
  local function tuft(n, low, high, r, g, b, x1, z1)
    local y = G.terrain:h(x1, z1) - 0.03
    for a = 1, n do local h, t, v = rnd(low, high), rnd(0, 6.28), rnd(0.86, 1.16) lay(cell, "w", r * v, g * v, b * v, 0.016, h + 0.03, rnd(0.05, 0.09), CF.new(x1 + cos(t) * rnd(0.01, 0.12), y + h / 2, z1 + sin(t) * rnd(0.01, 0.12)) * CF.Angles(0, t, 0) * CF.Angles(rnd(-0.32, 0.32), 0, rnd(-0.4, 0.4))) end
  end
  local r = rnd()
  if q == 0 or q == 2 then
    local edge = kind(x + 1.2, z) == 4 or kind(x - 1.2, z) == 4 or kind(x, z + 1.2) == 4 or kind(x, z - 1.2) == 4 -- (long along what is paved, where no mower comes)
    if q == 2 then if r < 0.75 then tuft(4, 0.16, 0.42, 0.84, 0.92, 0.4, x, z) end
    elseif edge then tuft(5, 0.16, 0.36, 0.52, 0.88, 0.3, x, z) if r < 0.6 then tuft(4, 0.12, 0.26, 0.6, 0.95, 0.34, x + rnd(-0.5, 0.5), z + rnd(-0.5, 0.5)) end
    elseif r < 0.62 then tuft(4, 0.1, 0.24, 0.56, 0.93, 0.32, x, z) if r < 0.42 then tuft(4, 0.08, 0.2, 0.62, 0.98, 0.35, (i + rnd()) * CELL, (j + rnd()) * CELL) end
    elseif r < 0.67 then tuft(5, 0.3, 0.55, 0.62, 0.9, 0.33, x, z) end
    if r > 0.93 then local f = FLOWER[floor(rnd(1, 5.99))] local y = G.terrain:h(x, z) for a = 1, 3 do local fx, fz, h = x + rnd(-0.3, 0.3), z + rnd(-0.3, 0.3), rnd(0.1, 0.2) lay(cell, "w", 0.5, 0.8, 0.28, 0.014, h, 0.04, CF.new(fx, y + h / 2, fz)) lay(cell, "b", f[1], f[2], f[3], 0.07, 0.035, 0.07, CF.new(fx, y + h, fz) * CF.Angles(rnd(-0.4, 0.4), rnd(0, 3), 0)) end end
  elseif q == 1 or q == 3 then
    if r < (if q == 3 then 0.5 else 0.2) then local y = G.terrain:h(x, z) for a = 1, if q == 3 then 3 else 2 do local s, v = rnd(0.04, 0.12), rnd(0.56, 0.78) lay(cell, "b", v, v * 0.94, v * 0.85, s, s * 0.6, s * rnd(0.7, 1.2), CF.new(x + rnd(-0.6, 0.6), y + s * 0.12, z + rnd(-0.6, 0.6)) * CF.Angles(rnd(-0.4, 0.4), rnd(0, 3), rnd(-0.4, 0.4))) end
    elseif r < 0.3 then tuft(4, 0.1, 0.24, 0.7, 0.88, 0.34, x, z) end
  end
  if r > 0.45 and shade[floor(x / 6) .. "," .. floor(z / 6)] and (q == 4 or q == 1 or r > 0.8) then
    local g = G.terrain:h(x, z) local y = G.physics:groundAt(x, z, g + 0.6) if y < g + 0.5 and M["lib/world"].topAt(x, z) < y + 1.2 then for a = 1, 2 do local f = FALLEN[floor(rnd(1, 4.99))] lay(cell, "b", f[1], f[2], f[3], rnd(0.05, 0.08), 0.012, rnd(0.09, 0.15), CF.new(x + rnd(-0.7, 0.7), y + 0.012, z + rnd(-0.7, 0.7)) * CF.Angles(rnd(-0.12, 0.12), rnd(0, 6), rnd(-0.12, 0.12))) end end
  end
  return cell
end
local head, back = 0, 0
local function away(c) for _, q in c.l do table.insert(free[q[1]], q[2]) end end
local function ground(x, z, all)
  local reach = REACH[level + 1] if reach == 0 then return end
  local ci, cj = floor(x / CELL), floor(z / CELL)
  -- squares left behind give their parts back (they stay where they are until they are needed)
  for _ = 1, if all then #order else min(#order, 64) do
    if #order == 0 then break end back = back % #order + 1 local c = order[back] local d = sqrt((c.i - ci) ^ 2 + (c.j - cj) ^ 2) * CELL
    local u = floor(min(1, max(0, (reach + 0.5 - d) / (reach * 0.4))) * 6 + 0.5) / 6 if u ~= c.u then c.u = u for _, q in c.l do q[2].LocalTransparencyModifier = 1 - u end end -- (they come out of the ground's own colour bit by bit)
    if d > reach + 2 then live[c.k] = nil away(c) order[back] = order[#order] order[#order] = nil end
  end
  local left = if all then 1e9 else 9
  for _ = 1, if all then #ring else 90 do
    head = head % #ring + 1 local q = ring[head] if q[3] > reach then head = 0 if not all then break end continue end
    local i, j = ci + q[1], cj + q[2] local key = i * 8192 + j
    if not live[key] then local c = { k = key, i = i, j = j } live[key] = c c.l = sow(i, j) table.insert(order, c) left -= 1 if left <= 0 then break end end
  end
end
function E.start(folder)
  E.home = folder bed = Instance.new("Folder") bed.Name = "Plants" bed.Parent = folder
  for _, t in wood do if t.T ~= BUSH then for a = -1, 1 do for b = -1, 1 do local x, z = t.x + a * t.cr * 0.9, t.z + b * t.cr * 0.9 shade[floor(x / 6) .. "," .. floor(z / 6)] = true end end end end
end
function E.level(q, far) level = q sight = far or 1
  if REACH[q + 1] == 0 and bed then for _, c in order do for _, p in c.l do p[2]:Destroy() end end for _, l in free do for _, p in l do p:Destroy() end end free, live, order, total = { w = {}, b = {} }, {}, {}, { w = 0, b = 0 } end
end
function E.count() return made, total.w + total.b end
function E.update(x, z, all, y)
  if not bed then return end
  if y then for t in close do local b = between(t, x, y, z) if b ~= (t.faded == true) then clear(t, b) end end end
  grow(x, z, all) k = 0 ground(x, z, all) if k > 0 then for i = #moved, k + 1, -1 do moved[i] = nil places[i] = nil end X.bulk(moved, places) end
end
end
