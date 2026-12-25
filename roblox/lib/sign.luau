--!nocheck
-- Shows with frames and labels what the web game paints on a canvas. A picture is a list of what was drawn:
-- { "r", x, y, w, h, colour, alpha, turn } filled, { "o", … } outlined, { "t", x, y, text, font, align, baseline,
-- colour, width, scale, turn, alpha } text, { "f" | "s", path, colour, alpha, line } a path filled or drawn,
-- { "p", x, y, w, h, name } somebody's picture. A colour may be a gradient (tools/export-entry.js).
return function(R, M, W)
local E = M["lib/sign"]
local X = W.P.rbx
local Instance, Color3, UDim2, UDim, Vector2, Enum = X.Instance, X.Color3, X.UDim2, X.UDim, X.Vector2, X.Enum
local max, min, abs, floor, sqrt, atan2, deg, cos, sin = math.max, math.min, math.abs, math.floor, math.sqrt, math.atan2, math.deg, math.cos, math.sin
-- Prompt, one of Roblox's own fonts: made by the same hands as the Kanit of the web game. (If it does not come:
-- client.client.luau takes the next of the list.)
E.FONTS = { "rbxassetid://12187607287", "rbxasset://fonts/families/BuilderSans.json", "rbxasset://fonts/families/SourceSansPro.json" }
E.KANIT = E.FONTS[1]
E.SARABUN = E.KANIT
local faces = {}
function E.font(bold, body, italic)
  local k = (if body then "s" else "k") .. (if bold then "b" else "n") .. (if italic then "i" else "")
  local f = faces[k] if not f then f = X.Font.new(if body then E.SARABUN else E.KANIT, if bold then Enum.FontWeight.Bold else Enum.FontWeight.Medium, if italic then Enum.FontStyle.Italic else Enum.FontStyle.Normal) faces[k] = f end
  return f
end
E.em = 1.32 -- a letter's height on the web, in Roblox's TextSize (measured once the game runs, see gui.luau)
local known, NAMED = {}, { white = "#ffffff", black = "#000000", transparent = "rgba(0,0,0,0)", red = "#ff0000" }
-- "#fff", "rgba(…)" -> Color3, how opaque
function E.colour(s)
  local k = known[s] if k then return k[1], k[2] end
  local q, c, a = NAMED[s] or s or "#000000", nil, 1
  if string.sub(q, 1, 1) == "@" then local t = {} for v in string.gmatch(q, "|[%d.]+:([^|]+)") do table.insert(t, v) end c, a = E.colour(t[(#t + 1) // 2] or "#888888") known[s] = { c, a } return c, a end -- (a gradient, where only one colour can be: its middle)
  local h = string.match(q, "^#(%x+)$")
  if h then
    if #h <= 4 then h = string.gsub(h, ".", "%0%0") end
    c = Color3.fromRGB(tonumber(string.sub(h, 1, 2), 16), tonumber(string.sub(h, 3, 4), 16), tonumber(string.sub(h, 5, 6), 16)) if #h == 8 then a = tonumber(string.sub(h, 7, 8), 16) / 255 end
  else
    local r, g, b, t = string.match(q, "^rgba?%(%s*([%d.]+)[%s,]+([%d.]+)[%s,]+([%d.]+)[%s,/]*([%d.]*)") if r then c = Color3.fromRGB(floor(tonumber(r) + 0.5), floor(tonumber(g) + 0.5), floor(tonumber(b) + 0.5)) a = tonumber(t) or 1 end
    if not c then local hh, ss, ll = string.match(q, "^hsla?%(%s*([%d.]+)[%s,]+([%d.]+)%%[%s,]+([%d.]+)%%") if hh then local s2, l2 = tonumber(ss) / 100, tonumber(ll) / 100 local v = l2 + s2 * min(l2, 1 - l2) c = Color3.fromHSV(tonumber(hh) % 360 / 360, if v == 0 then 0 else 2 * (1 - l2 / v), v) end end
  end
  known[s] = { c or Color3.new(1, 1, 1), if c then a else 0 } return known[s][1], known[s][2]
end
local colour = E.colour
local BOTH = Vector2.new(0.5, 0.5)
local function frame(to, x, y, w, h, col, alpha, turn, z)
  local c, a = colour(col) a *= alpha or 1 if a < 0.02 or w <= 0 or h <= 0 then return nil end
  local f = Instance.new("Frame") f.BorderSizePixel = 0 f.BackgroundColor3 = c f.BackgroundTransparency = 1 - a
  if turn and abs(turn) > 0.001 then f.AnchorPoint = BOTH f.Position = UDim2.fromOffset(x + (w * cos(turn) - h * sin(turn)) / 2, y + (w * sin(turn) + h * cos(turn)) / 2) f.Rotation = deg(turn) else f.Position = UDim2.fromOffset(x, y) end
  f.Size = UDim2.fromOffset(w, h) f.ZIndex = z f.Parent = to
  return f
end
local function round(f, r) local c = Instance.new("UICorner") c.CornerRadius = r c.Parent = f return f end
local HALF = UDim.new(0.5, 0)
local function outline(f, col, w, a) local s = Instance.new("UIStroke") local c, q = colour(col) s.Color = c s.Transparency = 1 - q * (a or 1) s.Thickness = w s.ApplyStrokeMode = Enum.ApplyStrokeMode.Border s.Parent = f return f end
local function bar(to, ax, ay, bx, by, w, col, alpha, z) -- a line from a to b
  local l = sqrt((bx - ax) ^ 2 + (by - ay) ^ 2) if l < 0.01 then return end
  local f = frame(to, 0, 0, l + w * 0.4, max(1, w), col, alpha, nil, z) if not f then return end
  f.AnchorPoint = BOTH f.Position = UDim2.fromOffset((ax + bx) / 2, (ay + by) / 2) f.Rotation = deg(atan2(by - ay, bx - ax))
end
-- A line from corner to corner (pixels of a box W_ wide and H_ high): one smooth path where Roblox has them, else bar after bar.
-- (An offset is a whole number in Roblox, a share of the box is not: the places are shares.)
local Point, most = X.Path2DControlPoint, nil
local function path(to, l, shut, W_, H_, w, col, alpha, z, turned)
  local c, a = colour(col) a *= alpha or 1 if a < 0.02 or #l < 2 then return end
  if Point and a > 0.96 and not turned then
    local ok = pcall(function()
      local n, i = #l + (if shut then 1 else 0), 1
      while i < n do
        local p = Instance.new("Path2D") if not most then local ok, m = pcall(function() return p:GetMaxControlPoints() end) most = if ok and type(m) == "number" and m > 3 then m else 50 end
        local k, q = min(n - i, most - 1), {} for j = i, i + k do local v = l[(j - 1) % #l + 1] table.insert(q, Point.new(UDim2.fromScale(v[1] / W_, v[2] / H_))) end
        p.Color3 = c p.Thickness = max(1, w) p.ZIndex = z p:SetControlPoints(q) p.Parent = to i += k
      end
    end)
    if ok then return end
  end
  for i = 1, #l - (if shut then 0 else 1) do local p, q = l[i], l[i % #l + 1] local d = sqrt((q[1] - p[1]) ^ 2 + (q[2] - p[2]) ^ 2) if d > 0.01 then local f = frame(to, 0, 0, d + w * 0.4, max(1, w), col, alpha, nil, z) if f then f.AnchorPoint = BOTH f.Position = UDim2.fromScale((p[1] + q[1]) / 2 / W_, (p[2] + q[2]) / 2 / H_) f.Rotation = deg(atan2(q[2] - p[2], q[1] - p[1])) end end end
end
E.bar, E.frame, E.round, E.path = bar, frame, round, path

-- ------------------------------------------------------------ gradients --
-- "@l x0 y0 x1 y1|how far:colour|…" from side to side, "@c x y r|…" from the middle outwards
local grads = {}
local function gradient(s)
  if type(s) ~= "string" or string.sub(s, 1, 1) ~= "@" then return nil end
  local g = grads[s] if g then return g end
  g = { round = string.sub(s, 2, 2) == "c", at = {}, stops = {} }
  for v in string.gmatch(string.match(s, "^@%a([^|]*)") or "", "[%-%d.]+") do table.insert(g.at, tonumber(v)) end
  for t, c in string.gmatch(s, "|([%d.]+):([^|]+)") do local k, a = colour(c) table.insert(g.stops, { tonumber(t), k, a }) end
  grads[s] = g return g
end
local function along(g, t) -- the colour there, and how opaque
  local q = g.stops if t <= q[1][1] then return q[1][2], q[1][3] end
  for i = 2, #q do local a, b = q[i - 1], q[i] if t <= b[1] then local u = (t - a[1]) / max(1e-6, b[1] - a[1]) return a[2]:Lerp(b[2], u), a[3] + (b[3] - a[3]) * u end end
  return q[#q][2], q[#q][3]
end
-- a rectangle filled with one; k: how much smaller than on the web
local function shade(to, g, x, y, w, h, alpha, k, z)
  local at = g.at
  if g.round then -- circles, one on the other, cut off at the edge of the rectangle
    local c, a = along(g, 1) local f = frame(to, x, y, w, h, "#000000", a * alpha, nil, z) if not f then return end f.BackgroundColor3 = c f.ClipsDescendants = true
    for i = 14, 1, -1 do local t = if i < 9 then i * 0.045 else 0.36 + (i - 8) * 0.1 local r = at[3] * k * t c, a = along(g, t - (if i < 9 then 0.022 else 0.05)) local q = frame(f, at[1] * k - x - r, at[2] * k - y - r, r * 2, r * 2, "#000000", a * alpha, nil, 15 - i) if q then q.BackgroundColor3 = c round(q, HALF) end end
    return
  end
  local f = frame(to, x, y, w, h, "#ffffff", 1, nil, z) if not f then return end
  local dx, dy = at[3] - at[1], at[4] - at[2] local up = abs(dy) >= abs(dx)
  local s0 = if up then (y / k - at[2]) / dy else (x / k - at[1]) / dx local s1 = if up then ((y + h) / k - at[2]) / dy else ((x + w) / k - at[1]) / dx
  local us = { 0, 1 } for _, q in g.stops do local u = (q[1] - s0) / (s1 - s0) if u > 0.01 and u < 0.99 then table.insert(us, u) end end table.sort(us)
  local cs, ts, clear = {}, {}, false for i, u in us do if i == 1 or u - us[i - 1] > 0.002 then local c, a = along(g, s0 + (s1 - s0) * u) table.insert(cs, X.ColorSequenceKeypoint.new(u, c)) table.insert(ts, X.NumberSequenceKeypoint.new(u, 1 - a * alpha)) if a * alpha < 0.99 then clear = true end end end
  local q = Instance.new("UIGradient") q.Color = X.ColorSequence.new(cs) if clear then q.Transparency = X.NumberSequence.new(ts) end q.Rotation = if up then 90 else 0 q.Parent = f
end

function E.text(to, x, y, text, px, bold, align, base, col, width, turn, alpha, z)
  local c, a = colour(col) a *= alpha or 1 if a < 0.02 then return nil end
  local l = Instance.new("TextLabel") l.BackgroundTransparency = 1 l.TextColor3 = c l.TextTransparency = 1 - a l.FontFace = E.font(bold) l.Text = text l.TextWrapped = false
  local size, w = min(100, px * E.em), max(width * 1.3, px * 2) l.TextSize = size
  local ax = if align == "center" then 0.5 elseif align == "right" or align == "end" then 1 else 0
  l.TextXAlignment = if ax == 0.5 then Enum.TextXAlignment.Center elseif ax == 1 then Enum.TextXAlignment.Right else Enum.TextXAlignment.Left
  -- (the baseline lies a third of a letter below its middle)
  local up = if base == "middle" then 0 elseif base == "top" or base == "hanging" then px * 0.5 elseif base == "bottom" then -px * 0.5 else -px * 0.34
  local t = turn or 0
  l.AnchorPoint = BOTH l.Size = UDim2.fromOffset(w, px * 1.7) l.Position = UDim2.fromOffset(x + (0.5 - ax) * w * cos(t) - up * sin(t), y + (0.5 - ax) * w * sin(t) + up * cos(t)) l.Rotation = deg(t) l.ZIndex = z
  l.Parent = to return l
end

-- where a row from y0 to y1 lies inside a shape (lists of corners) with all its height: from, to, from, to …
local function inner(P, y0, y1)
  local out
  for _, y in { y0 + (y1 - y0) * 0.01, (y0 + y1) / 2, y1 - (y1 - y0) * 0.01 } do
    local xs = {} for _, l in P do for j, p in l do local q = l[j % #l + 1] if (p[2] > y) ~= (q[2] > y) then table.insert(xs, p[1] + (q[1] - p[1]) * (y - p[2]) / (q[2] - p[2])) end end end table.sort(xs)
    if not out then out = xs
    else local r, i, j = {}, 1, 1 while i < #out and j < #xs do local a, b = max(out[i], xs[j]), min(out[i + 1], xs[j + 1]) if b > a then table.insert(r, a) table.insert(r, b) end if out[i + 1] < xs[j + 1] then i += 2 else j += 2 end end out = r end
  end
  return out
end
E.inner = inner
-- a shape with corners, filled: rows from side to side that stay inside it, and a line along its edge as thick as they are high
local function rows(to, pts, col, alpha, z, W_, H_, k)
  local lo, hi = math.huge, -math.huge for _, p in pts do lo = min(lo, p[2]) hi = max(hi, p[2]) end
  local level = #pts <= 5 for i, p in pts do local q = pts[i % #pts + 1] if abs(p[1] - q[1]) > 0.5 and abs(p[2] - q[2]) > 0.5 then level = false end end
  local g = gradient(col) local _, a = colour(col) local fine = Point and W_ and a * (alpha or 1) > 0.96 and not level and not g and hi - lo > 5
  local n = if level then 1 elseif fine then math.clamp(math.ceil((hi - lo) / 4), 1, 45) else math.clamp(math.ceil((hi - lo) / (if g then 4 else 7)), 1, if g then 30 else 12) local h = (hi - lo) / n
  local function cuts(y) local xs = {} for j, p in pts do local q = pts[j % #pts + 1] if (p[2] > y) ~= (q[2] > y) then table.insert(xs, p[1] + (q[1] - p[1]) * (y - p[2]) / (q[2] - p[2])) end end table.sort(xs) return xs end
  if level and g then local x0, x1 = math.huge, -math.huge for _, p in pts do x0 = min(x0, p[1]) x1 = max(x1, p[1]) end shade(to, g, x0, lo, x1 - x0, hi - lo, alpha or 1, k or 1, z) return end
  for i = 0, n - 1 do
    local y = lo + (i + 0.5) * h local xs = if fine then inner({ pts }, lo + i * h, lo + (i + 1) * h) else cuts(y)
    local c = col if g then local t = if abs(g.at[4] - g.at[2]) > 0.01 then (y / (k or 1) - g.at[2]) / (g.at[4] - g.at[2]) else 0.5 local q, b = along(g, if g.round then 0.5 else t) c = string.format("rgba(%d,%d,%d,%.3f)", q.R * 255, q.G * 255, q.B * 255, b) end
    for j = 1, #xs - 1, 2 do
      local x0, x1 = xs[j], xs[j + 1]
      if x1 - x0 > 0.3 then frame(to, x0, lo + i * h, x1 - x0, h + (if fine then 1 else 0.6), c, alpha, nil, z) end
    end
  end
  if fine then -- (its middle runs a little inside the edge)
    local area = 0 for i, p in pts do local q = pts[i % #pts + 1] area += p[1] * q[2] - q[1] * p[2] end local d, l, m = (if area > 0 then 1 else -1) * min(h, 4) * 0.42, {}, #pts
    for i, p in pts do
      local a, b = pts[(i - 2) % m + 1], pts[i % m + 1] local x1, y1, x2, y2 = p[1] - a[1], p[2] - a[2], b[1] - p[1], b[2] - p[2] local u, v = sqrt(x1 * x1 + y1 * y1), sqrt(x2 * x2 + y2 * y2)
      if u > 0.01 and v > 0.01 then local nx, ny = -(y1 / u + y2 / v), x1 / u + x2 / v local q = nx * nx + ny * ny if q > 0.35 then local s = 2 * d / q table.insert(l, { p[1] + nx * s, p[2] + ny * s }) else table.insert(l, { p[1], p[2] }) end end
    end
    if #l > 2 then path(to, l, true, W_, H_, min(h, 4) * 0.95, col, alpha, z) end
  end
end
E.portraits = {} -- the places for pictures of people: { frame, name, part }
-- draws `ops` (made for w × h pixels) into `to`, which is W_ × H_ large; k: how much smaller. Returns how many pieces it took.
function E.draw(to, ops, k, z, W_, H_)
  k = k or 1 z = z or 1 local n0 = #to:GetChildren()
  for _, o in ops do
    local kind = o[1]
    if kind == "r" then local g = gradient(o[6]) if g then shade(to, g, o[2] * k, o[3] * k, o[4] * k, o[5] * k, o[7] or 1, k, z) else frame(to, o[2] * k, o[3] * k, o[4] * k, o[5] * k, o[6] or "#888888", o[7], o[8], z) end
    elseif kind == "o" then local w = max(1, o[7] * k) local f = frame(to, o[2] * k + w / 2, o[3] * k + w / 2, max(1, o[4] * k - w), max(1, o[5] * k - w), "#ffffff", 1, nil, z) if f then f.BackgroundTransparency = 1 outline(f, o[6], w, o[8]) end
    elseif kind == "t" then local px = tonumber(string.match(o[5], "([%d.]+)px")) or 10 E.text(to, o[2] * k, o[3] * k, o[4], px * o[10] * k, string.find(o[5], "bold") ~= nil or (tonumber(string.match(o[5], "^%D*(%d00)")) or 0) >= 600, o[6], o[7], o[8] or "#000000", o[9] * k, o[11], o[12], z)
    elseif kind == "p" then local f = Instance.new("ViewportFrame") f.BorderSizePixel = 0 f.BackgroundTransparency = 1 f.Position = UDim2.fromOffset(o[2] * k, o[3] * k) f.Size = UDim2.fromOffset(o[4] * k, o[5] * k) f.ZIndex = z f.Parent = to table.insert(E.portraits, { f, o[6] })
    else
      local pts, col, alpha, lw = {}, o[3], o[4], max(1, (o[5] or 1) * k)
      local function done() if #pts > 1 and col then if kind == "f" then if #pts > 2 then rows(to, pts, col, alpha, z, W_, H_, k) end elseif W_ then local shut = #pts > 3 and abs(pts[1][1] - pts[#pts][1]) + abs(pts[1][2] - pts[#pts][2]) < 0.01 if shut then table.remove(pts) end path(to, pts, shut, W_, H_, lw, col, alpha, z) else local s = max(1, floor(#pts / 24)) for i = 1, #pts - 1, s do local q = pts[min(#pts, i + s)] bar(to, pts[i][1], pts[i][2], q[1], q[2], lw, col, alpha, z) end end end pts = {} end
      for _, p in o[2] do
        if p[1] == "m" then done() pts = { { p[2] * k, p[3] * k } } elseif p[1] == "l" then table.insert(pts, { p[2] * k, p[3] * k })
        elseif p[1] == "c" then
          if p[6] < 6.2 and p[8] then -- (part of a circle)
            local n = max(3, math.ceil(p[6] / 0.22)) for i = 0, n do local t = p[7] + (p[8] - p[7]) * i / n table.insert(pts, { (p[2] + cos(t) * p[4]) * k, (p[3] + sin(t) * p[5]) * k }) end
          elseif col and (p[6] >= 3) then local f = frame(to, (p[2] - p[4]) * k, (p[3] - p[5]) * k, p[4] * 2 * k, p[5] * 2 * k, if kind == "f" then col else "#ffffff", if kind == "f" then alpha else 1, nil, z) if f then if p[9] and abs(p[9]) > 0.01 then f.AnchorPoint = BOTH f.Position = UDim2.fromOffset(p[2] * k, p[3] * k) f.Rotation = deg(p[9]) end round(f, HALF) if kind == "s" then f.BackgroundTransparency = 1 outline(f, col, lw, alpha) end end end
        elseif p[1] == "q" and col then
          local f = frame(to, p[2] * k, p[3] * k, p[4] * k, p[5] * k, if kind == "f" then col else "#ffffff", if kind == "f" then alpha else 1, nil, z) if f then round(f, UDim.new(0, p[6] * k)) if kind == "s" then f.BackgroundTransparency = 1 outline(f, col, lw, alpha) end end
        end
      end
      done()
    end
  end
  return #to:GetChildren() - n0
end
-- a picture on the front (+z) of a part `far` metres away or nearer
function E.onPart(part, pic, far, face)
  local g = Instance.new("SurfaceGui") g.Face = face or Enum.NormalId.Back g.SizingMode = Enum.SurfaceGuiSizingMode.FixedSize
  local k = min(1, 640 / max(pic.w, pic.h)) g.CanvasSize = Vector2.new(floor(pic.w * k), floor(pic.h * k)) g.LightInfluence = 1 g.ClipsDescendants = true g.MaxDistance = far * W.P.studs
  local n = #E.portraits E.draw(g, pic.ops, k, 1, g.CanvasSize.X, g.CanvasSize.Y) for i = n + 1, #E.portraits do E.portraits[i][3] = part end g.Parent = part return g
end
end
