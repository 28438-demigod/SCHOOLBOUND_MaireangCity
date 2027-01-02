-- People in few pieces (user: they look and move as before). What sits on the same bone and never moves against the rest of it
-- becomes one shape: the eyes, the mouth and the light in them; the hair with all its locks and the brows; nose and ears; what is
-- sewn on a shirt. The shapes are made beforehand (tools/models.mjs, from roblox/people.json) and are shared: one that has the same
-- parts at the same places, only wider or taller, is the same shape stretched, and the colour of a piece is that of whoever wears it
-- (its points only know how much darker they are). Where none fits it stays the blocks it was.
return function(R, M, W)
local E = M["lib/merge"]
local abs, max, min, sqrt = math.abs, math.max, math.min, math.sqrt
-- colours that are everybody's: the eyes, the light in them, lips, frames of glasses
local FACE = { ["#15110f"] = true, ["#ffffff"] = true, ["#b8434c"] = true, ["#4a1f1a"] = true, ["#22242a"] = true, ["#0d0e11"] = true }
E.FACE = FACE
local OFF, TINT = 0.0045, 0.09 -- (how far a part may be from its place in the shape, in metres, and a colour from its shade)

-- which shapes of a bone go together: { { number, … }, … }, and those that stay by themselves
function E.lots(name, prims)
  local by, order, alone = {}, {}, {}
  for i, q in prims do
    if q.pics or q.shade or not q.fam then table.insert(alone, i) continue end
    local k = if name == "head" and FACE[q.fam] then "face" else q.fam
    local l = by[k] if not l then l = { k = k } by[k] = l table.insert(order, l) end table.insert(l, i)
  end
  local lots, rest = {}, { k = "rest" }
  for _, l in order do if #l > 1 or l.k == "face" then table.insert(lots, l) else table.insert(if name ~= "head" and max(prims[l[1]].sx, prims[l[1]].sy, prims[l[1]].sz) < 0.42 then rest else alone, l[1]) end end
  if #rest > 1 then table.insert(lots, rest) elseif rest[1] then table.insert(alone, rest[1]) end
  return lots, alone
end
-- how large a lot is and where its parts are in it
local function reach(q, a) -- half of its breadth along an axis of the body
  local r, u, b = q.c.XVector, q.c.YVector, q.c.ZVector local x, y, z = q.sx / 2, q.sy / 2, q.sz / 2
  if q.k == "cyl" then return abs(r[a]) * x + sqrt((u[a] * y) ^ 2 + (b[a] * z) ^ 2) elseif q.k == "ball" then return sqrt((r[a] * x) ^ 2 + (u[a] * y) ^ 2 + (b[a] * z) ^ 2) end
  return abs(r[a]) * x + abs(u[a]) * y + abs(b[a]) * z
end
function E.sign(prims, lot)
  local lx, ly, lz, hx, hy, hz, cr, cg, cb = 1e9, 1e9, 1e9, -1e9, -1e9, -1e9, 0.004, 0.004, 0.004 local kinds = ""
  for _, i in ipairs(lot) do local q = prims[i] local p = q.c.Position local a, b, c = reach(q, "X"), reach(q, "Y"), reach(q, "Z")
    lx = min(lx, p.X - a) hx = max(hx, p.X + a) ly = min(ly, p.Y - b) hy = max(hy, p.Y + b) lz = min(lz, p.Z - c) hz = max(hz, p.Z + c)
    cr = max(cr, q.col.r) cg = max(cg, q.col.g) cb = max(cb, q.col.b) kinds ..= string.sub(q.k, 1, 1)
  end
  if lot.k == "face" or lot.k == "rest" then cr, cg, cb = 1, 1, 1 end
  local sx, sy, sz = hx - lx, hy - ly, hz - lz local mx, my, mz = (lx + hx) / 2, (ly + hy) / 2, (lz + hz) / 2 local v = {}
  for _, i in ipairs(lot) do local q = prims[i] local p = q.c.Position local r, u, b = q.c.XVector, q.c.YVector, q.c.ZVector
    local a, c, d = q.sx / 2, q.sy / 2, q.sz / 2
    for _, n in { (p.X - mx) / sx, (p.Y - my) / sy, (p.Z - mz) / sz, r.X * a / sx, r.Y * a / sy, r.Z * a / sz, u.X * c / sx, u.Y * c / sy, u.Z * c / sz, b.X * d / sx, b.Y * d / sy, b.Z * d / sz, q.col.r / cr, q.col.g / cg, q.col.b / cb } do table.insert(v, n) end
  end
  if lot.k == "face" or lot.k == "rest" then kinds ..= "*" end
  return { kinds = kinds, v = v, size = { sx, sy, sz }, mid = { mx, my, mz }, col = { cr, cg, cb } }
end
-- whether `a` is the shape of `v` (the numbers of `E.sign`) at the size it has in `a`; how far off it is at most
function E.same(a, v)
  local w, s = a.v, a.size local X, Y, Z = s[1], s[2], s[3] if #w ~= #v then return nil end local worst = 0
  for i = 1, #w, 15 do
    for j = 0, 9, 3 do
      local x, y, z = abs(w[i + j] - v[i + j]) * X, abs(w[i + j + 1] - v[i + j + 1]) * Y, abs(w[i + j + 2] - v[i + j + 2]) * Z
      if x > OFF or y > OFF or z > OFF then return nil end worst = max(worst, x, y, z)
    end
    for j = 12, 14 do if abs(w[i + j] - v[i + j]) > TINT then return nil end end
  end
  return worst
end

-- What is there to draw on a bone: blocks as they are (numbers), and whole shapes: { name, where, size, colour, lot }.
-- `list`: roblox/world/models' `people`; `there`: whether a shape has come.
local found = setmetatable({}, { __mode = "k" }) local index, from
function E.shapes(prims, name, list, there)
  local was = found[prims] if was then return was[1], was[2] end
  if from ~= list then from, index = list, {} for _, t in list do local k = index[t[1]] if not k then k = {} index[t[1]] = k end table.insert(k, t) end end
  local lots, alone = E.lots(name, prims) local out = {}
  for _, l in lots do
    local s, best, off = E.sign(prims, l), nil, 1e9
    for _, t in index[s.kinds] or {} do local d = E.same(s, t[2]) if d and d < off and there(t[3]) then best, off = t, d if d < 0.0008 then break end end end
    if best then
      local a, b, m, z = s.size, best[7], best[4], best[5] local k = { a[1] / b[1], a[2] / b[2], a[3] / b[3] } local big = prims[l[1]]
      for _, i in ipairs(l) do local q = prims[i] if q.stuff and (not big.stuff or q.sx * q.sy * q.sz > big.sx * big.sy * big.sz) then big = q end end
      table.insert(out, { name = best[3], x = s.mid[1] + m[1] * k[1], y = s.mid[2] + m[2] * k[2], z = s.mid[3] + m[3] * k[3], sx = z[1] * k[1], sy = z[2] * k[2], sz = z[3] * k[3], col = s.col, stuff = big.stuff, lot = l })
    else for _, i in ipairs(l) do table.insert(alone, i) end end
  end
  found[prims] = { alone, out } return alone, out
end
end
