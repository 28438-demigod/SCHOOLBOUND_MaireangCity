--!nocheck
-- Shows with frames and labels what the web game paints on a canvas. A picture is a list of what was drawn:
-- { "r", x, y, w, h, colour, alpha, turn } filled, { "o", … } outlined, { "t", x, y, text, font, align, baseline,
-- colour, width, scale, turn, alpha } text, { "f" | "s", path, colour, alpha, line } a path filled or drawn.
return function(R, M, W)
local E = M["lib/sign"]
local X = W.P.rbx
local Instance, Color3, UDim2, UDim, Vector2, Enum = X.Instance, X.Color3, X.UDim2, X.UDim, X.Vector2, X.Enum
local max, min, abs, floor, sqrt, atan2, deg, cos, sin = math.max, math.min, math.abs, math.floor, math.sqrt, math.atan2, math.deg, math.cos, math.sin
-- Roblox's own letters (Thai ones come with every font there). To use others, upload a font and write its number: "rbxassetid://…"
E.KANIT = "rbxasset://fonts/families/BuilderSans.json"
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
E.bar, E.frame, E.round = bar, frame, round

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

-- a shape with corners, filled: rows of bars from side to side
local function rows(to, pts, col, alpha, z)
  local lo, hi = math.huge, -math.huge for _, p in pts do lo = min(lo, p[2]) hi = max(hi, p[2]) end
  local n = math.clamp(math.ceil((hi - lo) / 7), 1, 12) local h = (hi - lo) / n
  if #pts == 4 or #pts == 5 then local level = true for i, p in pts do local q = pts[i % #pts + 1] if abs(p[1] - q[1]) > 0.5 and abs(p[2] - q[2]) > 0.5 then level = false end end if level then n = 1 h = hi - lo end end
  for i = 0, n - 1 do
    local y, xs = lo + (i + 0.5) * h, {}
    for j, p in pts do local q = pts[j % #pts + 1] if (p[2] > y) ~= (q[2] > y) then table.insert(xs, p[1] + (q[1] - p[1]) * (y - p[2]) / (q[2] - p[2])) end end
    table.sort(xs) for j = 1, #xs - 1, 2 do frame(to, xs[j], lo + i * h, xs[j + 1] - xs[j], h + 0.6, col, alpha, nil, z) end
  end
end
-- draws `ops` (made for w × h pixels) into `to`; k: how much smaller. Returns how many pieces it took.
function E.draw(to, ops, k, z)
  k = k or 1 z = z or 1 local n0 = #to:GetChildren()
  for _, o in ops do
    local kind = o[1]
    if kind == "r" then frame(to, o[2] * k, o[3] * k, o[4] * k, o[5] * k, o[6] or "#888888", o[7], o[8], z)
    elseif kind == "o" then local w = max(1, o[7] * k) local f = frame(to, o[2] * k + w / 2, o[3] * k + w / 2, max(1, o[4] * k - w), max(1, o[5] * k - w), "#ffffff", 1, nil, z) if f then f.BackgroundTransparency = 1 outline(f, o[6], w, o[8]) end
    elseif kind == "t" then local px = tonumber(string.match(o[5], "([%d.]+)px")) or 10 E.text(to, o[2] * k, o[3] * k, o[4], px * o[10] * k, string.find(o[5], "bold") ~= nil or (tonumber(string.match(o[5], "^%D*(%d00)")) or 0) >= 600, o[6], o[7], o[8] or "#000000", o[9] * k, o[11], o[12], z)
    else
      local pts, col, alpha, lw = {}, o[3], o[4], max(1, (o[5] or 1) * k)
      local function done() if #pts > 1 and col then if kind == "f" then if #pts > 2 then rows(to, pts, col, alpha, z) end else local s = max(1, floor(#pts / 24)) for i = 1, #pts - 1, s do local q = pts[min(#pts, i + s)] bar(to, pts[i][1], pts[i][2], q[1], q[2], lw, col, alpha, z) end end end pts = {} end
      for _, p in o[2] do
        if p[1] == "m" then done() pts = { { p[2] * k, p[3] * k } } elseif p[1] == "l" then table.insert(pts, { p[2] * k, p[3] * k })
        elseif p[1] == "c" then
          if col and (p[6] >= 3) then local f = frame(to, (p[2] - p[4]) * k, (p[3] - p[5]) * k, p[4] * 2 * k, p[5] * 2 * k, if kind == "f" then col else "#ffffff", if kind == "f" then alpha else 1, nil, z) if f then round(f, HALF) if kind == "s" then f.BackgroundTransparency = 1 outline(f, col, lw, alpha) end end end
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
  E.draw(g, pic.ops, k, 1) g.Parent = part return g
end
end
