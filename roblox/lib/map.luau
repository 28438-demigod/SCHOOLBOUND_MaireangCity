--!nocheck
-- What the game draws afresh again and again: the round map in the corner and the map of the whole school.
-- hud.js draws them on a canvas (canvas.luau keeps a list of what it drew); here the list is shown with frames
-- and labels that are used over and over. The school itself is built once and only moved, turned and scaled.
return function(R, M, W)
local E = M["lib/map"]
local gui, sign = M["lib/gui"], M["lib/sign"]
local X = W.P.rbx
local Instance, Color3, UDim2, UDim, Vector2, Enum = X.Instance, X.Color3, X.UDim2, X.UDim, X.Vector2, X.Enum
local max, min, abs, sqrt, deg, atan2, cos, sin, pi, huge = math.max, math.min, math.abs, math.sqrt, math.deg, math.atan2, math.cos, math.sin, math.pi, math.huge
local colour = sign.colour
local HUD = M["ui/hud"].HUD
local BOTH, HALF = Vector2.new(0.5, 0.5), UDim.new(0.5, 0)

-- ---------------------------------------------------- frames used again --
local Pool = {} Pool.__index = Pool
local function pool(to) return setmetatable({ to = to, f = {}, t = {}, nf = 0, nt = 0, z = 1 }, Pool) end
local function set(p, k, v) if p.c[k] ~= v then p.c[k] = v p.o[k] = v end end
function Pool:start() self.nf = 0 self.nt = 0 self.z = 1 end
function Pool:finish() for i = self.nf + 1, #self.f do set(self.f[i], "Visible", false) end for i = self.nt + 1, #self.t do set(self.t[i], "Visible", false) end end
-- places are kept as parts of the whole (Scale), because whole pixels would make small things jump about
function Pool:frame(x, y, w, h, col, alpha, turn, round)
  local c, a = colour(col) a *= alpha or 1
  self.nf += 1 self.z += 1 local p = self.f[self.nf]
  if not p then p = { o = Instance.new("Frame"), c = {} } p.o.BorderSizePixel = 0 p.o.AnchorPoint = BOTH p.o.Parent = self.to self.f[self.nf] = p end
  set(p, "Visible", true) set(p, "BackgroundColor3", c) set(p, "BackgroundTransparency", 1 - a) set(p, "ZIndex", self.z) set(p, "Rotation", deg(turn or 0))
  p.o.Position = UDim2.fromScale(x / self.w, y / self.h) if p.w ~= w or p.h ~= h then p.w = w p.h = h p.o.Size = UDim2.fromScale(w / self.w, h / self.h) end
  if round then if not p.r then p.r = Instance.new("UICorner") p.r.CornerRadius = HALF p.r.Parent = p.o end elseif p.r then p.r:Destroy() p.r = nil end
  if p.s then p.s.Enabled = false end
  return p
end
function Pool:line(p, col, w, alpha) local c, a = colour(col) local s = p.s if not s then s = Instance.new("UIStroke") s.ApplyStrokeMode = Enum.ApplyStrokeMode.Border s.Parent = p.o p.s = s end s.Enabled = true s.Color = c s.Transparency = 1 - a * (alpha or 1) s.Thickness = max(0.6, w) end
function Pool:bar(ax, ay, bx, by, w, col, alpha) local l = sqrt((bx - ax) ^ 2 + (by - ay) ^ 2) if l > 0.05 then self:frame((ax + bx) / 2, (ay + by) / 2, l + w * 0.7, w, col, alpha, atan2(by - ay, bx - ax)) end end
-- a shape with corners, filled row by row
function Pool:fill(P, step, col, alpha)
  local lo, hi = huge, -huge for _, l in P do for _, p in l do lo = min(lo, p[2]) hi = max(hi, p[2]) end end
  local n = math.clamp(math.ceil((hi - lo) / step), 1, 400) local h = (hi - lo) / n
  for i = 0, n - 1 do
    local y, xs = lo + (i + 0.5) * h, {}
    for _, l in P do for j = 1, #l do local a, b = l[j], l[j % #l + 1] if (a[2] > y) ~= (b[2] > y) then table.insert(xs, a[1] + (b[1] - a[1]) * (y - a[2]) / (b[2] - a[2])) end end end
    table.sort(xs) for j = 1, #xs - 1, 2 do self:frame((xs[j] + xs[j + 1]) / 2, y, xs[j + 1] - xs[j], h + step * 0.12, col, alpha) end
  end
end
-- the same with smooth edges, for what one cannot see through: rows that stay inside the shape, and a bar along every side of it
function Pool:shape(P, step, col, alpha)
  local _, a = colour(col) if a * (alpha or 1) < 0.98 then return self:fill(P, step, col, alpha) end
  local lo, hi = huge, -huge for _, l in P do for _, p in l do lo = min(lo, p[2]) hi = max(hi, p[2]) end end
  local n = math.clamp(math.ceil((hi - lo) / step), 1, 400) local h = (hi - lo) / n
  for i = 0, n - 1 do local xs = sign.inner(P, lo + i * h, lo + (i + 1) * h) for j = 1, #xs - 1, 2 do if xs[j + 1] - xs[j] > 0.2 then self:frame((xs[j] + xs[j + 1]) / 2, lo + (i + 0.5) * h, xs[j + 1] - xs[j], h + 1.2, col, alpha) end end end -- (they lie a little on one another: no line of the background shows between)
  local function inside(x, y) local k = false for _, l in P do for j = 1, #l do local p, q = l[j], l[j % #l + 1] if (p[2] > y) ~= (q[2] > y) and x < p[1] + (q[1] - p[1]) * (y - p[2]) / (q[2] - p[2]) then k = not k end end end return k end
  for _, l in P do for j = 1, #l do
    local p, q = l[j], l[j % #l + 1] local dx, dy = q[1] - p[1], q[2] - p[2] local L = sqrt(dx * dx + dy * dy)
    if L > 0.3 and abs(dx) > 0.02 * L and abs(dy) > 0.02 * L then -- (upright and level sides are straight as they are)
      local nx, ny, mx, my = -dy / L, dx / L, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2 local w = h * 1.15 if not inside(mx + nx * 0.4, my + ny * 0.4) then nx = -nx ny = -ny end
      if inside(mx + nx * w, my + ny * w) then self:frame(mx + nx * w / 2, my + ny * w / 2, L, w, col, alpha, atan2(dy, dx)) end
    end
  end end
end
function Pool:text(x, y, t, px, bold, col, alpha, around, aw)
  local c, a = colour(col)
  self.nt += 1 self.z += 1 local p = self.t[self.nt]
  if not p then p = { o = Instance.new("TextLabel"), c = {} } local o = p.o o.BackgroundTransparency = 1 o.AnchorPoint = BOTH o.TextWrapped = false o.Size = UDim2.fromOffset(200, 30) o.Parent = self.to self.t[self.nt] = p end
  set(p, "Visible", true) set(p, "Text", t) set(p, "TextColor3", c) set(p, "TextTransparency", 1 - a * alpha) set(p, "ZIndex", self.z) set(p, "TextSize", max(1, math.floor(px * sign.em + 0.5))) set(p, "FontFace", sign.font(bold))
  p.o.Position = UDim2.fromScale(x / self.w, y / self.h)
  if around then local s = p.s if not s then s = Instance.new("UIStroke") s.Parent = p.o p.s = s end s.Enabled = true local q, b = colour(around) s.Color = q s.Transparency = 1 - b s.Thickness = max(0.8, aw) elseif p.s then p.s.Enabled = false end
end

-- the corners and the round parts of a path
local function parts(path, k)
  local lists, rounds, cur = {}, {}, nil
  for _, p in path do
    if p[1] == "m" then cur = { { p[2] * k, p[3] * k } } table.insert(lists, cur)
    elseif p[1] == "l" then if not cur then cur = {} table.insert(lists, cur) end table.insert(cur, { p[2] * k, p[3] * k })
    elseif p[1] == "c" then
      if p[6] > 6.2 then table.insert(rounds, p)
      else if not cur then cur = {} table.insert(lists, cur) end local n = max(3, math.ceil(p[6] / (if p[4] * k > 60 then 0.14 else 0.35))) for i = 0, n do local t = p[7] + (p[8] - p[7]) * i / n table.insert(cur, { (p[2] + cos(t) * p[4]) * k, (p[3] + sin(t) * p[5]) * k }) end end
    end
  end
  return lists, rounds
end

-- ------------------------------------------------------------ the school --
local school -- what the map shows, once: { x, y, w, h, colour, alpha, turn }
local size
local function build(cv)
  local rec = { list = {} }
  local fake = setmetatable({ w = 1, h = 1 }, { __index = Pool })
  function fake.frame(_, x, y, w, h, col, alpha, turn) table.insert(rec.list, { x, y, w, h, col, alpha or 1, turn or 0 }) return rec end
  for _, o in cv.ops do
    local kind = o[1]
    -- (the rubber trees' dots are left out, there are thousands: `trees` below)
    if kind == "r" and not (o[4] <= 4 and o[5] <= 4) then local t = o[8] or 0 if o[4] < cv.width then fake:frame(o[2] + (o[4] * cos(t) - o[5] * sin(t)) / 2, o[3] + (o[4] * sin(t) + o[5] * cos(t)) / 2, o[4], o[5], o[6], o[7], t) else rec.back = o[6] end
    elseif kind == "f" then local l = parts(o[2], 1) if #l > 0 then local lo, hi = huge, -huge for _, q in l do for _, p in q do lo = min(lo, p[2]) hi = max(hi, p[2]) end end fake:shape(l, if hi - lo > 160 then 6 elseif hi - lo > 40 then 4 else 3, o[3], o[4]) end
    elseif kind == "s" then for _, l in (parts(o[2], 1)) do for i = 1, #l - 1 do fake:bar(l[i][1], l[i][2], l[i + 1][1], l[i + 1][2], o[5], o[3], o[4]) end end end
  end
  cv.ops = {} size = { cv.width, cv.height } school = rec
end
-- a copy of it in `to`: { o, scale, list }
local function copy(to)
  local f = Instance.new("Frame") f.Name = "school" f.BorderSizePixel = 0 f.BackgroundTransparency = 0 f.BackgroundColor3 = (colour(school.back or "#4f7a3f")) f.AnchorPoint = BOTH f.Size = UDim2.fromOffset(size[1], size[2])
  local s = Instance.new("UIScale") s.Parent = f
  local list = {}
  for i, q in school.list do
    local c, a = colour(q[5]) local p = Instance.new("Frame") p.BorderSizePixel = 0 p.AnchorPoint = BOTH p.BackgroundColor3 = c p.BackgroundTransparency = 1 - a * q[6] p.Position = UDim2.fromScale(q[1] / size[1], q[2] / size[2]) p.Size = UDim2.fromScale(q[3] / size[1], q[4] / size[2]) p.Rotation = deg(q[7]) p.ZIndex = i p.Parent = f
    list[i] = { p, q[1], q[2], sqrt(q[3] ^ 2 + q[4] ^ 2) / 2, true }
  end
  f.ZIndex = 1 f.Parent = to
  return { o = f, s = s, list = list }
end
-- the rubber trees round the school: a sheet of dots as large as what is seen, under everything else, that follows in whole steps
local function trees(m, wide, high)
  local k = if wide > 520 then 2 else 1 local nx, ny, t = math.ceil((wide + 60) / (24 * k)), math.ceil((high + 60) / (24 * k)), m.trees
  if not t or t.k ~= k or t.nx < nx or t.ny < ny then
    if t then t.o:Destroy() end
    t = { k = k, nx = nx, ny = ny, step = 24 * k } m.trees = t local w, h, c, a = nx * 24 * k, ny * 24 * k, colour("rgba(30,70,30,.35)") local d = if k == 2 then 6 else 4
    local o = Instance.new("Frame") o.BackgroundTransparency = 1 o.AnchorPoint = BOTH o.Size = UDim2.fromOffset(w, h) o.ZIndex = 0 t.o = o
    for i = 0, nx * 2 - 1 do for j = 0, ny * 2 - 1 do
      local p = Instance.new("Frame") p.BorderSizePixel = 0 p.BackgroundColor3 = c p.BackgroundTransparency = 1 - a p.Size = UDim2.fromScale(d / w, d / h) p.Position = UDim2.fromScale(i * 12 * k / w, (j * 12 + i % 2 * 6) * k / h) p.Parent = o
    end end
    o.Parent = m.o
  end
  local q = t.step t.o.Position = UDim2.fromScale(math.round(m.x / q) * q / size[1], math.round(m.y / q) * q / size[2])
end
E.count = function() return school and #school.list or 0 end

-- ------------------------------------------------------- a canvas shown --
-- puts what was drawn on `cv` on the screen
function E.show(cv)
  local I = cv.I local H = I and I.map if not H then return end
  local k = H.w / cv.width H.p.w = H.w H.p.h = H.h
  local P = H.p P:start()
  local ops = cv.ops local i, n = 1, #ops
  while i <= n do
    local o = ops[i] local kind = o[1]
    if kind == "r" then
      if o[4] >= cv.width - 1 and i == 1 then set(H, "BackgroundColor3", (colour(o[6]))) else local t = o[8] or 0 P:frame((o[2] + (o[4] * cos(t) - o[5] * sin(t)) / 2) * k, (o[3] + (o[4] * sin(t) + o[5] * cos(t)) / 2) * k, o[4] * k, o[5] * k, o[6], o[7], t) end
    elseif kind == "m" then
      if school then
        local m = H.m if not m then m = copy(H.o) H.m = m end
        local s, t = o[4] * k, o[5] local w, h = size[1] * s, size[2] * s
        m.s.Scale = s m.o.Rotation = deg(t) m.o.Position = UDim2.fromScale((o[2] * k + (w * cos(t) - h * sin(t)) / 2) / H.w, (o[3] * k + (w * sin(t) + h * cos(t)) / 2) / H.h)
        -- only what is near: where the middle of the picture lies on the map
        local dx, dy = H.w / 2 - o[2] * k, H.h / 2 - o[3] * k local mx, my = (dx * cos(t) + dy * sin(t)) / s, (dy * cos(t) - dx * sin(t)) / s local far = sqrt(H.w ^ 2 + H.h ^ 2) / 2 / s
        if not m.x or abs(m.x - mx) + abs(m.y - my) > 24 or abs(m.far - far) > 8 then m.x = mx m.y = my m.far = far if abs(sin(t)) < 0.001 then trees(m, H.w / s, H.h / s) else trees(m, far * 2, far * 2) end for _, q in m.list do local on = abs(q[2] - mx) < far + q[4] + 26 and abs(q[3] - my) < far + q[4] + 26 if on ~= q[5] then q[5] = on q[1].Visible = on end end end
        P.z = #m.list + 1
      end
    elseif kind == "t" then
      local px = (tonumber(string.match(o[5], "([%d.]+)px")) or 10) * o[10] * k
      P:text(o[2] * k, o[3] * k, o[4], px, true, o[8] or "#000000", o[12] or 1, o[13], (o[14] or 0) * k * 0.5)
    elseif kind == "f" then
      local lists, rounds = parts(o[2], k) local q = ops[i + 1]
      for _, c in rounds do local p = P:frame(c[2] * k, c[3] * k, c[4] * 2 * k, c[5] * 2 * k, o[3], o[4], 0, true) if q and q[1] == "s" and #q[2] == #o[2] then P:line(p, q[3], q[5] * k, q[4]) end end
      if #rounds > 0 and #lists == 0 and q and q[1] == "s" and #q[2] == #o[2] then i += 1 end
      if #lists > 0 and #lists[1] > 2 then P:fill(lists, if #lists[1] > 5 then 4 else 1.6, o[3], o[4]) end
    elseif kind == "s" then
      local lists, rounds = parts(o[2], k)
      for _, c in rounds do local p = P:frame(c[2] * k, c[3] * k, c[4] * 2 * k, c[5] * 2 * k, "rgba(255,255,255,0)", 1, 0, true) P:line(p, o[3], o[5] * k, o[4]) end
      for _, l in lists do for j = 1, #l - 1 do P:bar(l[j][1], l[j][2], l[j + 1][1], l[j + 1][2], max(1, o[5] * k), o[3], o[4]) end end
    end
    i += 1
  end
  P:finish()
end
-- a canvas on the page: (gui.luau, when it paints one)
gui.special.canvas = function(n, o, w, h, op, I)
  if w < 2 or h < 2 then return end
  local H = I.map
  if not H then
    local g = Instance.new("CanvasGroup") g.BorderSizePixel = 0 g.BackgroundColor3 = Color3.new(0, 0, 0) g.Size = UDim2.fromScale(1, 1) g.Parent = o -- (cuts off what is turned, too)
    if n.width == n.height then local c = Instance.new("UICorner") c.CornerRadius = HALF c.Parent = g end
    H = { o = g, c = {}, p = pool(g) } I.map = H
  end
  if H.w ~= w or H.h ~= h then H.w = w H.h = h if H.m then H.m.x = nil end if n.ops then E.show(n) end end
  set(H, "GroupTransparency", 1 - op)
end

-- --------------------------------------------------------- when it draws --
local whole = HUD.buildMapCanvas
function HUD.buildMapCanvas(self) whole(self) self.mapCanvas.isMap = true build(self.mapCanvas) end
local radar = HUD.drawRadar local turn = 0
function HUD.drawRadar(self, dt)
  local cv = self.radarCanvas turn += dt if turn < 0.03 then return end
  cv.ops = cv.ops or {} table.clear(cv.ops) radar(self, turn) turn = 0 E.show(cv)
end
local big = HUD.drawBigMap
function HUD.drawBigMap(self, cv)
  local w = self.waypoint local sig = `{self.mapFar}{self.mapWay}{w and w.x}{w and w.z}{self.objTarget and self.objTarget.x}{cv.width}` local now = W.now()
  if cv.sig == sig and now - (cv.drew or 0) < 700 then if cv.I and cv.I.map and not cv.shown then cv.shown = true E.show(cv) end return end
  cv.sig = sig cv.drew = now cv.ops = cv.ops or {} table.clear(cv.ops) big(self, cv) cv.shown = cv.I ~= nil and cv.I.map ~= nil E.show(cv)
end
end
