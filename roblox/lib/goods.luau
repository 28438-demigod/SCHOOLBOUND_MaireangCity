--!nocheck
-- What is for sale, to be seen before it is bought (user): a small picture of the thing itself beside its name in the shops'
-- menus (src/ui/menus.js asks by `G.goods`). Weapons are the game's own; the rest is put together here from a few plain shapes.
return function(R, M, W)
local E = M["lib/goods"]
local G, gui, THREE = M["core/game"].G, M["lib/gui"], M["lib/three"]
local X = W.P.rbx
local Instance, V3, CF, Color3, UDim2 = X.Instance, X.Vector3, X.CFrame, X.Color3, X.UDim2
local rad = math.rad

-- ------------------------------------------------------------ shapes --
local to -- the folder being filled
local function part(kind, colour, x, y, z, sx, sy, sz, rx, ry, rz, a)
  local p = M["lib/scene"].mould(kind) p.Anchored = true p.CanCollide = false p.Material = X.Enum.Material.SmoothPlastic p.Color = Color3.fromHex(colour) p.Transparency = a or 0
  local c = CF.new(x, y, z) * CF.Angles(rad(rx or 0), rad(ry or 0), rad(rz or 0)) if kind == "c" then p.Size = V3.new(sy, sx, sz) c *= CF.Angles(0, 0, math.pi / 2) else p.Size = V3.new(sx, sy, sz) end
  p.CFrame = c p.Parent = to return p
end
local function b(...) return part("b", ...) end -- a block
local function s(...) return part("s", ...) end -- something round
local function c(colour, x, y, z, r, h, rx, ry, rz, a) return part("c", colour, x, y, z, r * 2, h, r * 2, rx, ry, rz, a) end -- a cylinder, standing
local function ring(n, f) for i = 1, n do local t = i / n * math.pi * 2 f(math.cos(t), math.sin(t), i) end end
local function arm(kind, rx, ry, rz, tilt) -- one of the game's weapons, turned to be seen from its side
  local m = M["entities/arms"].armMesh(nil, kind) m.scale:set(8, 8, 8) local f = Instance.new("Folder") M["lib/render"].still(m, f)
  local turn = CF.Angles(0, 0, rad(tilt or 0)) * CF.Angles(rad(rx), rad(ry), rad(rz)) for _, p in f:GetChildren() do p.CFrame = turn * p.CFrame p.Parent = to end f:Destroy()
end
local function plate() c("#dfe5ec", 0, -0.08, 0, 1.3, 0.08) c("#fbfbf8", 0, 0, 0, 1.2, 0.1) end
local function rice(colour, x) s(colour or "#fffdf2", x or -0.35, 0.18, 0, 1.25, 0.8, 1.3) end
local function bits(colours, n, x, r, y, size) ring(n, function(u, v, i) local k = if i % 2 == 0 then r else r * 0.45 b(colours[(i - 1) % #colours + 1], x + u * k, y + (i % 3) * 0.04, v * k, size, size * 0.55, size * 0.8, i * 40, i * 70, 0) end) end
local function greens(x, z) for i = 0, 2 do c("#8cc46a", x + i * 0.16, 0.1, z, 0.17, 0.05, 70, i * 20, 0) end end
local function egg(x, y, z) c("#fffef6", x, y, z, 0.42, 0.06) s("#ffb01f", x, y + 0.06, z, 0.36, 0.22, 0.36) end
local function bowl(soup, toppings) c("#e9edf2", 0, 0.05, 0, 0.55, 0.3) c("#f7f8f6", 0, 0.38, 0, 1.0, 0.5) c("#3f7fd0", 0, 0.52, 0, 1.02, 0.07) c(soup, 0, 0.62, 0, 0.92, 0.04) for i = -2, 2 do c("#f6ecc4", i * 0.13 - 0.25, 0.67, 0.1, 0.045, 1, 90, i * 9, 0) end toppings() c("#c98a4a", 0.6, 1.0, -0.4, 0.035, 1.6, 20, 0, -50) c("#c98a4a", 0.75, 1.0, -0.3, 0.035, 1.6, 20, 0, -50) end
local function balls() for i, q in { { 0.3, 0.35 }, { 0.55, 0.05 }, { 0.2, -0.3 } } do s("#c9a07a", q[1], 0.72, q[2], 0.34, 0.34, 0.34) end end
local function glass(drink, ice, straw) c(drink, 0, 0.55, 0, 0.44, 1.1) c("#eef6fb", 0, 1.2, 0, 0.47, 0.2, 0, 0, 0, 0.35) if ice then for i, q in { { -0.15, 0.1 }, { 0.17, -0.05 }, { 0, 0.22 } } do b("#f3fbff", q[1], 1.14, q[2], 0.24, 0.24, 0.24, 20 * i, 35 * i, 0, 0.15) end end if straw then c(straw, 0.15, 1.45, 0, 0.05, 1.1, 0, 0, -12) end end
local function bottle(body, label, cap) c(body, 0, 0.7, 0, 0.36, 1.4, 0, 0, 0) c(label, 0, 0.75, 0, 0.375, 0.5) s(body, 0, 1.4, 0, 0.72, 0.6, 0.72) c(body, 0, 1.75, 0, 0.13, 0.35) c(cap, 0, 1.97, 0, 0.16, 0.14) end
local function packet(body, band, f) b(body, 0, 0.75, 0, 1.15, 1.5, 0.3, 0, 0, 0) b("#dfe3e8", 0, 1.52, 0, 1.2, 0.1, 0.14) b("#dfe3e8", 0, -0.02, 0, 1.2, 0.1, 0.14) b(band, 0, 1.15, 0.16, 1.16, 0.3, 0.02) if f then f() end end
local function sack(colour, band, f) b(colour, 0, 0.8, 0, 1.25, 1.5, 0.6) s(colour, 0, 0.8, 0, 1.45, 1.7, 0.8) c(band, 0, 1.6, 0, 0.3, 0.1) s(colour, 0, 1.78, 0, 0.8, 0.35, 0.5) b("#fffdf2", 0, 0.8, 0.39, 0.85, 0.8, 0.06) f() end
local function fruit(k, x, y, z, r)
  if k == "durian" then s("#8f9a3a", x, y, z, r * 1.8, r * 2.3, r * 1.8) for j = -1, 1 do ring(7, function(u, v) local w = 1 - math.abs(j) * 0.25 b("#a9b04a", x + u * r * 0.86 * w, y + j * r * 0.6, z + v * r * 0.86 * w, r * 0.3, r * 0.3, r * 0.3, 45, j * 25, 45) end) end c("#6b5a2a", x, y + r * 1.3, z, r * 0.14, r * 0.5)
  elseif k == "mangosteen" then s("#4a1f3c", x, y, z, r * 2, r * 1.85, r * 2) ring(4, function(u, v) s("#6f9a4a", x + u * r * 0.45, y + r * 0.86, z + v * r * 0.45, r * 0.75, r * 0.2, r * 0.75) end) c("#5a7a3a", x, y + r * 1.05, z, r * 0.12, r * 0.35)
  else s("#d23a2c", x, y, z, r * 1.8, r * 2.1, r * 1.8) for j = -1, 1 do ring(8, function(u, v, i) local w = 1 - math.abs(j) * 0.3 b(if i % 2 == 0 then "#e8693a" else "#9dbb45", x + u * r * 0.98 * w, y + j * r * 0.6, z + v * r * 0.98 * w, r * 0.09, r * 0.09, r * 0.42, j * 30, math.deg(math.atan2(u, v)), 0) end) end end
end
local function seeds(k, colour) return function() packet("#f6efd8", colour, function() fruit(k, 0, 0.58, 0.2, 0.34) end) end end
local function fruits(k) return function() fruit(k, -0.42, 0, 0, 0.55) fruit(k, 0.5, -0.08, -0.25, 0.48) fruit(k, 0.15, -0.18, 0.55, 0.42) end end
local function fish(back, belly, long, fat) return function()
  s(back, 0, 0, 0, long, fat, 0.5) s(belly, 0.06, -fat * 0.14, 0, long * 0.9, fat * 0.7, 0.52) b(back, -long * 0.53, 0.14, 0, 0.5, 0.18, 0.1, 0, 0, -35) b(back, -long * 0.53, -0.14, 0, 0.5, 0.18, 0.1, 0, 0, 35) b(back, -0.05, fat * 0.48, 0, long * 0.4, 0.22, 0.07, 0, 0, 4)
  s("#ffffff", long * 0.36, fat * 0.1, 0.2, 0.17, 0.17, 0.12) s("#101114", long * 0.37, fat * 0.1, 0.25, 0.09, 0.09, 0.08) b("#d98a6a", long * 0.2, -0.05, 0.25, 0.2, 0.1, 0.04, 0, 0, -30) end end
local function shirt(colour, dark, f) b(colour, 0, 0.6, 0, 1.1, 1.3, 0.45) b(colour, -0.72, 0.92, 0, 0.5, 0.55, 0.42, 0, 0, 28) b(colour, 0.72, 0.92, 0, 0.5, 0.55, 0.42, 0, 0, -28) b(dark, -0.16, 1.24, 0.16, 0.3, 0.12, 0.2, 0, 0, -25) b(dark, 0.16, 1.24, 0.16, 0.3, 0.12, 0.2, 0, 0, 25) if f then f() end end
local function chicken(x, y, z) b("#b5662c", x, y, z, 0.75, 0.3, 0.5, 0, 20, 8) b("#c97a38", x + 0.1, y + 0.12, z + 0.05, 0.5, 0.2, 0.4, 0, -10, 0) end
local function slices(colour, n, x) for i = 0, n - 1 do b(colour, x + 0.08, 0.28, -0.4 + i * 0.2, 0.75, 0.2, 0.14, 18, 0, 0) end end

-- -------------------------------------------------------------- goods --
-- by a word in the name; the first that fits (so the longer names come first)
local LIST = {
  { "ไม้คมแฝก", function() arm("stick", 0, 90, 0, 32) end }, { "กระสุนหนังสติ๊ก", function() for i, q in { { -0.5, 0, 0 }, { 0.5, 0, 0 }, { 0, 0, 0.8 }, { 0, 0, -0.8 }, { 0, 0.75, 0.1 } } do s("#a8623a", q[1], q[2], q[3], 0.95, 0.95, 0.95) end end },
  { "หนังสติ๊ก", function() arm("sling", -90, 0, 0) end },
  { "ลูกฉับโผง", function() for i, q in { { -0.5, 0, 0 }, { 0.5, 0, 0 }, { 0, 0, 0.8 }, { 0, 0, -0.8 }, { 0, 0.75, 0.1 } } do s("#7fae3a", q[1], q[2], q[3], 0.9, 1, 0.9) c("#4d6b22", q[1], q[2] + 0.5, q[3], 0.06, 0.12) end end },
  { "ฉับโผง", function() arm("popgun", 0, 90, 0, -55) end },
  { "ลูกปืนหักคอ", function() for i = -1, 1 do c("#c8402a", i * 0.62, 0.55, 0, 0.27, 1.1) c("#d2a63c", i * 0.62, 0.1, 0, 0.285, 0.4) c("#e3bd58", i * 0.62, -0.12, 0, 0.32, 0.07) s("#5a3a1e", i * 0.62, 1.1, 0, 0.42, 0.2, 0.42) end end },
  { "ปืนหักคอ", function() arm("breaker", 0, 90, -75) end },
  -- the market, and what comes from the farm
  { "เมล็ดทุเรียน", seeds("durian", "#5f8f2f") }, { "เมล็ดมังคุด", seeds("mangosteen", "#7a3a66") }, { "เมล็ดเงาะ", seeds("rambutan", "#d2452f") },
  { "ทุเรียน", fruits("durian") }, { "มังคุด", fruits("mangosteen") }, { "เงาะ", fruits("rambutan") },
  { "ปุ๋ย", function() sack("#e8e4d6", "#2f8f4a", function() s("#2f8f4a", -0.1, 0.85, 0.44, 0.4, 0.25, 0.05, 0, 0, 40) s("#4fb05f", 0.13, 0.95, 0.44, 0.4, 0.25, 0.05, 0, 0, -40) b("#2f8f4a", 0, 0.65, 0.44, 0.06, 0.35, 0.04) end) end },
  { "อาหารไก่", function() sack("#d9b070", "#c8402a", function() s("#f1ece0", 0, 0.8, 0.44, 0.45, 0.4, 0.06) s("#c8402a", 0.1, 1.0, 0.45, 0.15, 0.12, 0.05) b("#ffb01f", 0.26, 0.86, 0.45, 0.12, 0.08, 0.05) end) for i = 1, 7 do s("#e6b93a", -0.9 + i * 0.25, 0, 0.75 + (i % 2) * 0.15, 0.13, 0.1, 0.13) end end },
  { "แม่ไก่", function() s("#b5622d", 0, 0.7, 0, 1.5, 1.1, 0.95) s("#a05324", -0.1, 0.78, 0, 1, 0.7, 1.08) b("#8a4520", -0.78, 1.1, 0, 0.5, 0.6, 0.3, 0, 0, 35) s("#b5622d", 0.62, 1.15, 0, 0.55, 0.85, 0.5) s("#c06a32", 0.72, 1.55, 0, 0.5, 0.5, 0.46) b("#ffb01f", 1.02, 1.52, 0, 0.24, 0.12, 0.14) s("#d8262e", 0.7, 1.86, 0, 0.36, 0.26, 0.1) s("#d8262e", 0.96, 1.34, 0, 0.12, 0.22, 0.12) s("#101114", 0.85, 1.6, 0.2, 0.09, 0.09, 0.07) for _, z in { -0.2, 0.2 } do c("#ffb01f", 0.05, 0.08, z, 0.05, 0.4) b("#ffb01f", 0.14, -0.12, z, 0.32, 0.06, 0.2) end end },
  { "ไข่ต้ม", function() plate() s("#fffaf0", -0.4, 0.35, 0.1, 0.75, 0.62, 0.62) s("#fffaf0", 0.45, 0.25, 0, 0.78, 0.4, 0.62) s("#ffb01f", 0.45, 0.42, 0, 0.4, 0.12, 0.38) end }, { "ไข่ปิ้ง", function() for i = -1, 1 do s("#d8b48a", i * 0.5, 0.35, 0, 0.5, 0.64, 0.5) end c("#c98a4a", 0, 0.35, 0, 0.05, 2.4, 0, 0, 90) end },
  { "ไข่ไก่", function() for i, q in { { -0.4, 0.3 }, { 0.4, 0.3 }, { 0, -0.35 } } do s("#e0a67c", q[1], 0.42, q[2], 0.66, 0.86, 0.66) end c("#c9a05a", 0, 0.05, 0, 1.0, 0.25) c("#a87d3a", 0, 0.18, 0, 1.05, 0.08) end },
  { "เหยื่อตกปลา", function() c("#8fa3b5", 0, 0.35, 0, 0.75, 0.7) c("#5b4030", 0, 0.68, 0, 0.68, 0.06) for i = 1, 5 do c("#d9827a", -0.45 + i * 0.16, 0.78 + (i % 2) * 0.06, 0.12 * (i % 3) - 0.1, 0.06, 0.55, 90, i * 50, 20) end b("#e8c83a", 0, 0.35, 0.74, 0.7, 0.3, 0.06) end },
  { "ปลานิล", fish("#7d8a94", "#c9d0d4", 1.9, 0.95) }, { "ปลาดุก", function() fish("#4a4f4a", "#b9b8a4", 2.3, 0.6)() for _, k in { -20, 10 } do c("#2b2e2b", 1.25, -0.08, 0.15, 0.025, 0.5, 0, 0, 90 + k) end end }, { "ปลาช่อน", fish("#3f4a35", "#d8d4b8", 2.4, 0.62) }, { "ปลาสวาย", fish("#5b7285", "#eef1f2", 2.5, 0.95) },
  -- to eat
  { "มาม่าถ้วย", function() c("#f4f1e8", 0, 0.55, 0, 0.62, 1.1) c("#d8262e", 0, 0.5, 0, 0.64, 0.45) c("#e0a04a", 0, 1.08, 0, 0.56, 0.05) for i = -2, 2 do c("#f4dc92", i * 0.14, 1.13, 0, 0.05, 0.8, 90, i * 15, 0) end egg(0.1, 1.2, 0.05) end },
  { "ต้มยำ", function() bowl("#d9582f", function() balls() b("#3f8f3a", -0.3, 0.72, 0.5, 0.3, 0.05, 0.12, 0, 30, 0) s("#c8202a", 0, 0.72, 0.6, 0.3, 0.1, 0.1) end) end }, { "เกาเหลา", function() bowl("#b5803f", function() balls() bits({ "#5aa043", "#9a6a48" }, 9, 0, 0.6, 0.7, 0.2) end) end },
  { "ก๋วยเตี๋ยว", function() bowl("#c99a4f", function() balls() bits({ "#5aa043" }, 6, -0.3, 0.4, 0.7, 0.14) end) end },
  { "ข้าวมันไก่ผสม", function() plate() rice("#f8edc6") slices("#f6e9d0", 3, 0.3) chicken(0.5, 0.35, 0.45) greens(-0.3, 0.9) end }, { "ข้าวมันไก่ทอด", function() plate() rice("#f8edc6") chicken(0.45, 0.3, -0.1) chicken(0.5, 0.25, 0.45) greens(-0.3, 0.9) end },
  { "ข้าวมันไก่", function() plate() rice("#f8edc6") slices("#f6e9d0", 5, 0.25) greens(-0.3, 0.9) end }, { "ไก่สับ", function() plate() slices("#f6e9d0", 6, -0.1) greens(-0.3, 0.95) end },
  { "กะเพรา", function() plate() rice() bits({ "#8a4a26", "#a55c30", "#3f8f3a" }, 14, 0.5, 0.45, 0.16, 0.24) egg(-0.35, 0.62, 0) end }, { "ไข่เจียว", function() plate() rice() c("#f0b53a", 0.15, 0.5, 0, 0.72, 0.14, 6, 0, -12) bits({ "#d98f2a", "#a5662a" }, 8, 0.2, 0.5, 0.56, 0.18) end },
  { "หมูกระเทียม", function() plate() rice() bits({ "#a5683a", "#c98a4a", "#f3dfa4" }, 14, 0.5, 0.45, 0.18, 0.26) greens(-0.3, 0.9) end }, { "คั่วกลิ้ง", function() plate() rice() bits({ "#c98a1f", "#b5651f", "#c8202a", "#3f8f3a" }, 16, 0.5, 0.48, 0.16, 0.22) end },
  { "ข้าวผัด", function() plate() rice("#eec98a", 0) bits({ "#d98a5a", "#5aa043", "#f7d35a", "#c8402a" }, 14, 0, 0.5, 0.42, 0.18) greens(-0.3, 0.95) end }, { "ราดหน้า", function() plate() c("#a5713c", 0, 0.08, 0, 1.05, 0.1) for i = -3, 3 do b("#f6ecd0", i * 0.2, 0.18, 0, 0.14, 0.06, 1.4, 0, i * 8, 0) end bits({ "#5aa043", "#9a5a38", "#4a8f38" }, 12, 0, 0.55, 0.24, 0.3) end },
  { "ราดแกง", function() plate() rice() bits({ "#d9772f", "#b5532a" }, 8, 0.45, 0.35, 0.16, 0.28) bits({ "#5aa043", "#8cc46a" }, 7, 0.1, 0.4, 0.5, 0.22) end },
  { "ข้าวเหนียวไก่", function() c("#c9a05a", -0.4, 0.2, 0, 0.6, 0.5) s("#fffdf2", -0.4, 0.5, 0, 1.1, 0.5, 1.1) chicken(0.6, 0.15, 0.1) chicken(0.5, 0.15, -0.5) end }, { "ข้าวเหนียวหมู", function() c("#c9a05a", -0.4, 0.2, 0, 0.6, 0.5) s("#fffdf2", -0.4, 0.5, 0, 1.1, 0.5, 1.1) for i = 0, 4 do b("#9a5228", 0.6, 0.1 + (i % 2) * 0.12, -0.5 + i * 0.25, 0.65, 0.12, 0.2, 0, i * 25, 0) end end },
  { "ไก่ทอด", function() plate() chicken(-0.4, 0.25, 0.1) chicken(0.45, 0.25, -0.2) chicken(0.1, 0.5, 0.15) s("#c8402a", 0.2, 0.12, 0.8, 0.45, 0.15, 0.3) end },
  { "ลูกชิ้นปิ้ง", function() for k = -1, 1 do c("#d9b27a", k * 0.5, 0.2, 0, 0.035, 2.6) for i = 0, 3 do s(if i % 2 == 0 then "#c0702a" else "#a8571f", k * 0.5, 0.1 + i * 0.4, 0, 0.44, 0.42, 0.44) end end end },
  { "ไอติมกะทิ", function() c("#f0e3c4", 0, 0.2, 0, 0.75, 0.4) s("#fffaf0", -0.32, 0.55, 0.1, 0.72, 0.7, 0.72) s("#fffaf0", 0.34, 0.55, 0.05, 0.72, 0.7, 0.72) s("#fff4dc", 0, 0.95, 0, 0.7, 0.66, 0.7) bits({ "#a5662a" }, 7, 0, 0.35, 1.05, 0.1) end }, { "ไอติมหลอด", function() for k = -1, 1, 2 do local h = if k < 0 then "#e8404a" else "#5aa043" c(h, k * 0.4, 0.9, 0, 0.27, 1.3) s(h, k * 0.4, 1.55, 0, 0.54, 0.5, 0.54) b("#d9b27a", k * 0.4, 0, 0, 0.13, 0.7, 0.06) end end },
  { "กล้วยฉาบ", function() packet("#f7ecc0", "#e0a51f", function() for i = 1, 6 do s("#f0c44a", -0.3 + (i % 3) * 0.3, 0.3 + (i // 3) * 0.25, 0.17, 0.3, 0.26, 0.08) end end) end }, { "ขนมกรุบกรอบ", function() packet("#e8402c", "#ffd23a", function() for i, q in { { -0.25, 0.45 }, { 0.22, 0.6 }, { 0, 0.3 } } do s("#ffd88a", q[1], q[2], 0.18, 0.42, 0.28, 0.1, 0, 0, i * 35) end end) end },
  { "ขนมปังสังขยา", function() for i = 0, 1 do b("#d9964a", 0, 0.1 + i * 0.5, i * -0.1, 1.5, 0.3, 1.2, 0, i * 12, 0) b("#fff3d6", 0, 0.16 + i * 0.5, i * -0.1, 1.4, 0.26, 1.1, 0, i * 12, 0) s("#7fae3a", 0, 0.34 + i * 0.5, i * -0.1, 1.2, 0.16, 0.95) end end },
  { "กระปุก", function() c("#e8f2ea", 0, 0.55, 0, 0.6, 1.1, 0, 0, 0) c("#d8262e", 0, 1.17, 0, 0.62, 0.2) c("#5a8f3a", 0, 0.55, 0, 0.62, 0.55) bits({ "#a54a3a", "#8f3a2f" }, 7, 0, 0.4, 1.02, 0.2) s("#a54a3a", 0, 0.55, 0.58, 0.4, 0.38, 0.14) end }, { "บ๊วย", function() packet("#5a8f3a", "#d8262e", function() s("#a54a3a", -0.18, 0.6, 0.18, 0.44, 0.42, 0.14) s("#8f3a2f", 0.2, 0.45, 0.18, 0.4, 0.38, 0.14) end) end },
  -- to drink
  { "ชาเย็น", function() glass("#e08a3c", true, "#d8262e") end }, { "ชาดำเย็น", function() glass("#7a3418", true, "#d8262e") end }, { "โกโก้", function() glass("#6a3f28", true, "#3f7fd0") end },
  { "ชาร้อน", function() c("#dfe5ec", 0, 0, 0, 0.85, 0.08) c("#fbfbf8", 0, 0.4, 0, 0.5, 0.7) c("#b5651f", 0, 0.74, 0, 0.43, 0.04) b("#fbfbf8", 0.62, 0.42, 0, 0.3, 0.4, 0.1) for i = -1, 1 do s("#ffffff", i * 0.2, 1.1 + math.abs(i) * 0.1, 0, 0.09, 0.45, 0.09, 0, 0, i * 12, 0.45) end end },
  { "น้ำอัดลม", function() bottle("#4a2018", "#e8402c", "#c9ccd0") end }, { "นมกล่อง", function() b("#f4f8fb", 0, 0.7, 0, 0.9, 1.4, 0.7) b("#3f7fd0", 0, 0.45, 0, 0.92, 0.5, 0.72) s("#ffffff", 0, 0.8, 0.36, 0.4, 0.5, 0.05) c("#3f7fd0", 0.2, 1.65, 0, 0.045, 0.6, 0, 0, -15) end }, { "น้ำ", function() bottle("#8fd6ee", "#f2f6f8", "#2a62b8") end },
  -- and the rest
  { "สมุด", function() b("#3f7fd0", 0.1, 0, -0.1, 1.3, 0.14, 1.7, 0, 12, 0) b("#fffef6", 0, 0.15, 0, 1.25, 0.14, 1.65) b("#e8b93a", 0, 0.24, 0, 1.3, 0.05, 1.7) b("#fffef6", 0, 0.28, -0.2, 0.8, 0.03, 0.45) end }, { "ปากกา", function() for i, q in { "#1d55c4", "#c8202a" } do c(q, i * 0.4 - 0.6, 0.8, 0, 0.11, 1.5, 0, 0, -25) c("#e9edf2", i * 0.4 - 0.97, 0, 0, 0.08, 0.25, 0, 0, -25) b("#dfe3e8", i * 0.4 - 0.42, 1.3, 0.12, 0.05, 0.5, 0.04, 0, 0, -25) end end },
  { "สบู่", function() b("#8fd0a0", 0, 0.25, 0, 1.3, 0.35, 0.8) s("#a8e0b5", 0, 0.42, 0, 1.3, 0.22, 0.8) for i, q in { { -0.7, 0.6, 0.3 }, { 0.6, 0.75, 0.2 }, { 0.75, 0.5, 0.4 } } do s("#eafaff", q[1], q[2], 0.3, q[3], q[3], q[3], 0, 0, 0, 0.3) end end },
  { "ลูกเสือ", function() shirt("#b5925a", "#8a6c3c", function() b("#e8b93a", -0.12, 1.05, 0.25, 0.14, 0.5, 0.06, 0, 0, 22) b("#e8b93a", 0.12, 1.05, 0.25, 0.14, 0.5, 0.06, 0, 0, -22) for _, x in { -0.3, 0.3 } do b("#a07f48", x, 0.65, 0.25, 0.32, 0.34, 0.05) end b("#5a3a1e", 0, -0.05, 0, 1.13, 0.14, 0.48) end) end },
  { "คณะสี", function() for i, q in { "#d8262e", "#2a62b8", "#2f8f4a", "#f0c02a" } do local x, y = ((i - 1) % 2) * 1.5 - 0.75, (i - 1) // 2 * -1.35 b(q, x, y, 0, 0.8, 1, 0.35) b(q, x - 0.5, y + 0.24, 0, 0.35, 0.4, 0.32, 0, 0, 28) b(q, x + 0.5, y + 0.24, 0, 0.35, 0.4, 0.32, 0, 0, -28) b("#ffffff", x, y + 0.5, 0.05, 0.32, 0.08, 0.3) end end },
  { "สูท", function() b("#22262f", 0, 0.6, 0, 1.15, 1.35, 0.45) b("#22262f", -0.72, 0.62, 0, 0.36, 1.25, 0.4, 0, 0, -6) b("#22262f", 0.72, 0.62, 0, 0.36, 1.25, 0.4, 0, 0, 6) b("#ffffff", 0, 0.95, 0.22, 0.38, 0.6, 0.04) b("#a8202c", 0, 0.88, 0.25, 0.11, 0.55, 0.03) b("#343a46", -0.24, 0.9, 0.25, 0.14, 0.7, 0.04, 0, 0, 16) b("#343a46", 0.24, 0.9, 0.25, 0.14, 0.7, 0.04, 0, 0, -16) s("#d8dce2", 0, 0.4, 0.24, 0.08, 0.08, 0.05) end },
  { "ไปรเวท", function() shirt("#3f8fd0", "#2a6aa5", function() b("#ffffff", 0, 0.65, 0.23, 1.11, 0.22, 0.02) b("#2b3a55", -0.28, -0.35, 0, 0.5, 0.65, 0.42) b("#2b3a55", 0.28, -0.35, 0, 0.5, 0.65, 0.42) end) end },
  { "", function() b("#c99a5c", 0, 0.5, 0, 1.2, 1, 1.2) b("#e8d29a", 0, 0.5, 0, 0.25, 1.02, 1.22) end } -- (a parcel, for whatever is missing here)
}
E.LIST = LIST
G.goods = function(_, label) label = tostring(label) for i, q in LIST do if string.find(label, q[1], 1, true) then return i end end return #LIST end

-- ------------------------------------------------------------ picture --
-- put together once, and a copy of it for each time it is shown
local made = {}
function E.make(k)
  local q = made[k] if q then return q end
  local f = Instance.new("Folder") to = f local ok, e = pcall(LIST[k][2]) if not ok then R.report(e) end to = nil
  local lo, hi = V3.new(1e9, 1e9, 1e9), V3.new(-1e9, -1e9, -1e9)
  for _, p in f:GetChildren() do local o, z = p.CFrame, p.Size / 2 local r, u, l = o.XVector, o.YVector, o.ZVector
    local h = V3.new(math.abs(r.X) * z.X + math.abs(u.X) * z.Y + math.abs(l.X) * z.Z, math.abs(r.Y) * z.X + math.abs(u.Y) * z.Y + math.abs(l.Y) * z.Z, math.abs(r.Z) * z.X + math.abs(u.Z) * z.Y + math.abs(l.Z) * z.Z)
    lo = lo:Min(o.Position - h) hi = hi:Max(o.Position + h) end
  local m, d = (lo + hi) / 2, hi - lo local r = math.max(d.X, d.Y * 0.95 + d.Z * 0.35, d.Z * 0.9) / 2 * 1.12
  q = { f = f, at = CF.lookAt(m + V3.new(0.25, 0.5, 1).Unit * (r / math.tan(rad(10)) + d.Z / 2), m), r = r, m = m } made[k] = q return q
end
gui.special.goods = function(n, o, w, h, op, I)
  local k = tonumber(n.dataset.k) or #LIST
  if I.goods ~= k then
    if I.view then I.view:Destroy() end I.goods = k local q = E.make(k)
    local v = Instance.new("ViewportFrame") v.Name = tostring(k) v.BackgroundTransparency = 1 v.BorderSizePixel = 0 v.Size = UDim2.fromScale(1, 1) v.Ambient = Color3.fromRGB(190, 190, 195) v.LightColor = Color3.fromRGB(255, 250, 238) v.LightDirection = V3.new(-0.5, -1, -0.7)
    local cam = Instance.new("Camera") cam.FieldOfView = 20 cam.CFrame = q.at cam.Parent = v v.CurrentCamera = cam q.f:Clone().Parent = v v.ZIndex = 2 v.Parent = o I.view = v
  end
  if I.faint ~= op then I.faint = op I.view.ImageTransparency = 1 - op end
end
end
