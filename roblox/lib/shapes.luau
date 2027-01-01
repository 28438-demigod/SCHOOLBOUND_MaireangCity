--!nocheck
-- Rounded bodies of the vehicles: on the web a skin over rings, here a row of drums and balls.
return function(R, M, W)
local E = M["lib/shapes"]
local THREE = M["lib/three"]
local prim, CF, V3, pi = THREE.prim, W.CFrame, W.Vector3, math.pi
local C = THREE.Color
-- rings [along, across, half the width, half the height]; axis "z": along the vehicle, "y": upwards
function E.loft(_, list, color, rings, axis)
  axis = axis or "z" local out, c = {}, C.new(color)
  local function at(l, a, len, hw, hh, kind)
    if axis == "z" then table.insert(out, prim(kind, len, hh * 2, hw * 2, CF.new(0, a, l) * CF.Angles(0, pi / 2, 0), c)) -- (its x along z)
    else table.insert(out, prim(kind, len, hh * 2, hw * 2, CF.new(0, l, a) * CF.Angles(0, pi / 2, 0) * CF.Angles(0, 0, pi / 2), c)) end
  end
  for i = 1, #rings - 1 do
    local p, q = rings[i], rings[i + 1] local l = math.abs(q[1] - p[1])
    if l > 0.002 then
      local dy = q[2] - p[2] local g = prim("cyl", l * 1.02 + math.abs(dy) * 0.3, p[4] + q[4], p[3] + q[3], nil, c)
      local tilt = math.atan2(dy, q[1] - p[1])
      if axis == "z" then g.c = CF.new(0, (p[2] + q[2]) / 2, (p[1] + q[1]) / 2) * CF.Angles(-tilt, 0, 0) * CF.Angles(0, pi / 2, 0)
      else g.c = CF.new(0, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2) * CF.Angles(pi / 2 + tilt, 0, 0) * CF.Angles(0, pi / 2, 0) * CF.Angles(pi, 0, 0) end
      table.insert(out, g)
    end
  end
  for _, k in { 1, #rings } do local r = rings[k] at(r[1], r[2], math.min(r[3], r[4]) * 0.9, r[3], r[4], "ball") end
  table.insert(list, THREE.geo(out))
end
-- The body of a car: rings [along, underside, top, half the width, how much its sides lean in]. A box for each stretch,
-- wedges above and below it where it rises or falls, and one along each side where the sides lean in.
local function wedge(out, c, w, y0, z0, h, z1) -- a right angle at (z0, y0); its other corners at height y0 + h above it and at z1
  local d = z1 - z0 if math.abs(d) < 0.004 or math.abs(h) < 0.006 then return end
  local up, back = V3.new(0, if h > 0 then 1 else -1, 0), V3.new(0, 0, if d > 0 then -1 else 1) -- (a wedge is highest at its back)
  table.insert(out, prim("wedge", w, math.abs(h), math.abs(d), CF.fromMatrix(V3.new(0, y0 + h / 2, z0 + d / 2), up:Cross(back), up, back), c))
end
function E.hull(_, list, color, rings)
  local out, c = {}, C.new(color)
  for i = 1, #rings - 1 do
    local p, q = rings[i], rings[i + 1] if p[1] > q[1] then p, q = q, p end
    local z0, z1, w = p[1], q[1], p[4] + q[4] local l, z = z1 - z0, (z0 + z1) / 2
    if l > 0.002 then
      local lean = ((p[5] or 0) + (q[5] or 0)) / 2 local lo, hi = math.max(p[2], q[2]), math.min(p[3], q[3]) local g = w * (1 - lean) -- (its width at the top)
      if hi > lo then
        if lean > 0.02 then
          table.insert(out, prim("box", g, hi - lo, l, CF.new(0, (lo + hi) / 2, z), c))
          for _, s in { -1, 1 } do -- (upright inside, down to nothing at the top)
            local e = (w - g) / 2 local up, back = V3.yAxis, V3.new(-s, 0, 0)
            table.insert(out, prim("wedge", l, hi - lo, e, CF.fromMatrix(V3.new(s * (g + e) / 2, (lo + hi) / 2, z), up:Cross(back), up, back), c))
          end
        else table.insert(out, prim("box", w, hi - lo, l, CF.new(0, (lo + hi) / 2, z), c)) end
      end
      if p[3] > q[3] then wedge(out, c, g, q[3], z0, p[3] - q[3], z1) else wedge(out, c, g, p[3], z1, q[3] - p[3], z0) end
      if p[2] < q[2] then wedge(out, c, w, q[2], z0, p[2] - q[2], z1) else wedge(out, c, w, p[2], z1, q[2] - p[2], z0) end
    end
  end
  table.insert(list, THREE.geo(out))
end
-- ---- a skin of flat plates with sharp edges (the vehicles: tools/vehicles.js). No balls and drums: every plate has its true corners
local slack -- (how far from its true corners a plate may end)
local function plate(out, p, q, r, s, n, th, c) -- p q and s r run the same way; n: outwards
  local u = q - p local l = u.Magnitude if l < 0.002 then return end u /= l
  local v = n:Cross(u) if v:Dot(s - p) < 0 then v = -v end
  local h, a, b = (s - p):Dot(v), (s - p):Dot(u), (r - p):Dot(u) if h < 0.002 then return end
  local function put(x0, x1, y0, y1, kind, up, back) -- (a wedge: its right angle where `up` starts and `back` ends)
    local m = p + u * ((x0 + x1) / 2) + v * ((y0 + y1) / 2) - n * (th / 2)
    if kind then table.insert(out, prim("wedge", th, math.abs(y1 - y0), math.abs(x1 - x0), CF.fromMatrix(m, up:Cross(back), up, back), c))
    else table.insert(out, prim("box", x1 - x0, y1 - y0, th, CF.fromMatrix(m, u, v, u:Cross(v)), c)) end
  end
  local lo, hi = math.max(0, a), math.min(l, b)
  if hi - lo < 0.003 then local o = -n * (th / 2) THREE.wedges(p + o, q + o, r + o, th, c, out) THREE.wedges(p + o, r + o, s + o, th, c, out) return end
  local e = slack or if h + l < 0.45 then 0.016 else math.clamp(0.07 * (hi - lo), 0.004, 0.012) -- (what nobody sees gets no wedge of its own)
  if h < 0.02 then e = 1 end if math.abs(a) < e then lo = a / 2 end if math.abs(b - l) < e then hi = (b + l) / 2 end
  put(lo - 0.002, hi + 0.002, -0.002, h + 0.002)
  if a >= e then put(0, a, 0, h, true, v, u) elseif a <= -e then put(a, 0, 0, h, true, -v, u) end
  if b <= l - e then put(b, l, 0, h, true, v, -u) elseif b >= l + e then put(l, b, 0, h, true, -v, -u) end
end
local function quad(out, a, b, c, d, away, th, col) -- corners in a row round it; away: where "outside" is
  local n = (c - a):Cross(d - b) if n.Magnitude < 1e-6 then return end n = n.Unit if n:Dot(away) < 0 then n = -n end
  local long = math.max((c - a).Magnitude, (d - b).Magnitude)
  if math.abs((b - a):Dot(n)) + math.abs((c - b):Dot(n)) < (if slack == 0.2 or long < 0.35 then 0.05 elseif long < 0.5 then 0.035 else 0.02) then
    local ab, dc, bc, ad = b - a, c - d, c - b, d - a
    local function par(x, y) if x.Magnitude < 0.004 or y.Magnitude < 0.004 then return 0 end return x.Unit:Cross(y.Unit).Magnitude end
    local k1, k2 = par(ab, dc), par(bc, ad)
    local most = if slack == 0.2 then 1 elseif long < 0.35 then 0.35 elseif long < 0.5 then 0.2 else 0.05
    if k1 < most and k1 <= k2 + 1e-4 then return plate(out, a, b, c, d, n, th, col) elseif k2 < most then return plate(out, b, c, d, a, n, th, col) end
  end
  local function tri(p, q, r) local m = (q - p):Cross(r - p) if m.Magnitude < 1e-6 then return end m = m.Unit if m:Dot(away) < 0 then m = -m end local o = m * (-th / 2) THREE.wedges(p + o, q + o, r + o, th, col, out) end
  if (c - a).Magnitude < (d - b).Magnitude then tri(a, b, c) tri(a, c, d) else tri(a, b, d) tri(b, c, d) end
end
local function spot(axis, side, x, y, l) return if axis == "y" then V3.new(side * x, l, y) else V3.new(side * x, y, l) end
-- rings { along, { { out to the side, up } … } }: one half of the outline at each place, from underneath to the top; the other half is its mirror image.
-- from, to: which strips of it (0 closes it underneath, as many as there are points: on top). ends: 1 shut at the first ring, 2 at the last, 3 both
function E.skin(_, list, color, rings, axis, ends, from, to, th)
  local out, c = {}, C.new(color) axis, ends, th = axis or "z", ends or 3, th or 0.02
  for i = 1, #rings - 1 do
    local l0, p, l1, q = rings[i][1], rings[i][2], rings[i + 1][1], rings[i + 1][2] local n, my = #p, 0
    for k = 1, n do my += (p[k][2] + q[k][2]) / (2 * n) end
    for k = from or 1, to or n do
      if k == 0 or k == n then local j = math.max(k, 1) quad(out, spot(axis, -1, p[j][1], p[j][2], l0), spot(axis, 1, p[j][1], p[j][2], l0), spot(axis, 1, q[j][1], q[j][2], l1), spot(axis, -1, q[j][1], q[j][2], l1), spot(axis, 0, 0, if k == 0 then -1 else 1, 0), th, c)
      else for _, s in { -1, 1 } do
        local a, b, d, e = p[k], p[k + 1], q[k + 1], q[k] local mx, m = (a[1] + b[1] + d[1] + e[1]) / 4, (a[2] + b[2] + d[2] + e[2]) / 4
        quad(out, spot(axis, s, a[1], a[2], l0), spot(axis, s, b[1], b[2], l0), spot(axis, s, d[1], d[2], l1), spot(axis, s, e[1], e[2], l1), spot(axis, s, mx, m - my, 0), th, c)
      end end
    end
  end
  for j, i in { 1, #rings } do if bit32.band(ends, j) ~= 0 then
    local l, p = rings[i][1], rings[i][2] local way = (if j == 1 then -1 else 1) * (if rings[#rings][1] > rings[1][1] then 1 else -1)
    for k = math.max(1, from or 1), math.min(#p - 1, to or #p) do quad(out, spot(axis, -1, p[k][1], p[k][2], l), spot(axis, 1, p[k][1], p[k][2], l), spot(axis, 1, p[k + 1][1], p[k + 1][2], l), spot(axis, -1, p[k + 1][1], p[k + 1][2], l), spot(axis, 0, 0, 0, way), th, c) end
  end end
  table.insert(list, THREE.geo(out))
end
-- a patch on that skin: from place l0 to l1, from u0 to u1 up its outline (2.5: halfway up the second strip), `off` proud of it; side 0: both
function E.patch(_, list, color, rings, u0, u1, l0, l1, off, side, axis)
  local out, c = {}, C.new(color) axis, off = axis or "z", off or 0.005
  for i = 1, #rings - 1 do
    local a, b = rings[i], rings[i + 1] if a[1] > b[1] then a, b = b, a end
    local z0, z1 = math.max(l0, a[1]), math.min(l1, b[1])
    if z1 - z0 > 0.002 then
      local my, n = 0, #a[2] for k = 1, n do my += (a[2][k][2] + b[2][k][2]) / (2 * n) end
      for k = math.floor(u0), math.ceil(u1) - 1 do
        local function at(u, z, s) local t, f = (z - a[1]) / (b[1] - a[1]), u - k local p, q, r, w = a[2][k], a[2][k + 1], b[2][k], b[2][k + 1]
          local function mix(j) local m, o = p[j] + (q[j] - p[j]) * f, r[j] + (w[j] - r[j]) * f return m + (o - m) * t end return spot(axis, s, mix(1), mix(2), z) end
        local v0, v1 = math.max(u0, k), math.min(u1, k + 1)
        for _, s in { -1, 1 } do if not side or side == 0 or side == s then
          local p, q, r, w = at(v0, z0, s), at(v1, z0, s), at(v1, z1, s), at(v0, z1, s) local m = (p + q + r + w) / 4
          local way = if axis == "y" then V3.new(m.X, 0, m.Z - my) else V3.new(m.X, m.Y - my, 0) local nn = (r - p):Cross(w - q).Unit if nn:Dot(way) < 0 then nn = -nn end
          local o = nn * off
          local e, g = (p + q) / 2, (w + r) / 2 local wide = ((q - p).Magnitude + (r - w).Magnitude) / 2
          if v1 - v0 < 0.4 and (g - e).Magnitude > wide then -- (a stripe: one straight piece from ring to ring)
            local d, th = (g - e).Unit, math.max(0.012, off + 0.006) table.insert(out, prim("box", (g - e).Magnitude + 0.003, wide, th, CF.fromMatrix((e + g) / 2 + o - nn * (th / 2), d, nn:Cross(d), d:Cross(nn:Cross(d))), c)) continue
          end
          slack = if v1 - v0 < 0.4 then 0.2 else 0.012 quad(out, p + o, q + o, r + o, w + o, way, math.max(0.012, off + 0.006), c) slack = nil
        end end
      end
    end
  end
  table.insert(list, THREE.geo(out))
end
-- one flat plate with any four corners [x, y, z]; its outer side looks along (nx, ny, nz)
function E.quad(_, list, color, a, b, c, d, nx, ny, nz, th)
  local out = {} local function v(p) return V3.new(p[1], p[2], p[3]) end
  quad(out, v(a), v(b), v(c), v(d), V3.new(nx, ny, nz), th or 0.016, C.new(color)) table.insert(list, THREE.geo(out))
end
-- a mudguard: flat on top, its sides sloping down over the tyre. from, turn: as in models.js
function E.guard(_, list, color, r, h, w, y, z, from, turn)
  from, turn = from or 0.62, turn or 2.42
  local out, c, k = {}, C.new(color), math.max(3, math.round(turn / 0.4)) local r1, half = r + h, w * 0.62
  for i = 0, k - 1 do
    local t = from + (i + 0.5) / k * turn local l = 2 * r1 * math.tan(turn / k / 2) local up = V3.new(0, math.sin(t), math.cos(t)) local at = V3.new(0, y, z)
    local along = V3.new(0, up.Z, -up.Y)
    table.insert(out, prim("box", half * 2, 0.014, l, CF.fromMatrix(at + up * r1, V3.xAxis, up, V3.xAxis:Cross(up)), c))
    for _, s in { -1, 1 } do
      local a, b = at + up * r1 + V3.new(s * half, 0, 0), at + up * (r1 - 0.045) + V3.new(s * w, 0, 0) local d = (b - a).Unit
      table.insert(out, prim("box", (b - a).Magnitude, 0.012, l, CF.fromMatrix((a + b) / 2, d, along:Cross(d) * s, d:Cross(along:Cross(d) * s)), c))
    end
  end
  table.insert(list, THREE.geo(out))
end
-- A dent: the shapes within `r` of (x, y, z) go `d` along (dx, dz), askew and scratched. New shapes; the old ones stay as they were
function E.dent(_, geo, x, y, z, dx, dz, r, d)
  local g = geo:clone() local at = V3.new(x, y, z)
  for _, p in g.prims do
    local l = p.c:Inverse() * at local hx, hy, hz = p.sx / 2, p.sy / 2, p.sz / 2
    local near = V3.new(math.clamp(l.X, -hx, hx), math.clamp(l.Y, -hy, hy), math.clamp(l.Z, -hz, hz)) local q = (l - near).Magnitude / r
    if q < 1 then
      local big = math.max(p.sx, p.sy, p.sz) local w = (1 - q * q) ^ 2 * math.min(1, r * 1.1 / big) local c = p.c.Position
      local k, a = w * d * (0.65 + 0.35 * math.sin(c.X * 23 + c.Y * 17 + c.Z * 29)), w * d * 0.55 / math.max(big, 0.3)
      p.c = CF.new(c.X + dx * k, c.Y - k * 0.12, c.Z + dz * k) * CF.Angles(math.sin(c.X * 41 + c.Z * 13) * a, math.sin(c.Y * 37 + c.X * 11) * a, math.sin(c.Z * 43 + c.Y * 19) * a) * p.c.Rotation
      if p.col then p.col = C.new(p.col):multiplyScalar(1 - w * 0.4) end
    end
  end
  return g
end
-- The same, burnt out
function E.burn(_, geo)
  local g = geo:clone()
  for _, p in g.prims do if p.col then local c, q = C.new(p.col), p.c.Position local k = 0.16 + 0.1 * math.sin(q.X * 5 + q.Z * 3) * math.sin(q.Y * 7) p.col = C.new(c.r * k + 0.03, c.g * k + 0.03, c.b * k + 0.03) end end
  return g
end
-- the right hand hanging from its wrist
function E.bendWrist(_, geo, J)
  local at = CF.new(-J.sx, J.wrist, 0) local turn = at * CF.Angles(0, 0, 1.2) * at:Inverse()
  for _, p in geo.bones and geo.bones.fistR or {} do p.c = turn * p.c end
end
-- money on the ground (drops.js): notes and coins
local NOTE = { { 100, "#c9474d", "#f3c9c0" }, { 50, "#4f7fc4", "#cfe0f4" }, { 20, "#5aa765", "#d3ecd2" } }
local heaps = {}
function E.moneyMat() return THREE.MeshStandardMaterial.new({ roughness = 0.7 }) end
function E.heap(_, k)
  if heaps[k] then return heaps[k] end
  local l, left, i, CF, col = {}, k, 0, W.CFrame, THREE.Color.new
  local function put(i, up, f) local r = if i > 0 then 0.13 else 0 f(CF.new(math.sin(i * 2.3) * r, 0.05 + up, math.cos(i * 2.3) * r) * CF.Angles(0, i * 1.9 + 0.4, 0)) end
  for _, v in NOTE do while left >= v[1] and i < 5 do put(i, i * 0.012, function(c) table.insert(l, THREE.prim("box", 0.28, 0.01, 0.14, c, col(v[2]))) table.insert(l, THREE.prim("box", 0.09, 0.013, 0.09, c * CF.Angles(0, math.pi / 4, 0), col(v[3]))) end) left -= v[1] i += 1 end end
  for _, v in { 10, 5, 1 } do while left >= v and i < 9 do put(i + 1, 0.02 + i * 0.004, function(c) table.insert(l, THREE.prim("cyl", 0.014, 0.085, 0.085, c * CF.Angles(0, 0, math.pi / 2), col(if v == 10 then "#e0b43a" else "#c9ced6"))) end) left -= v i += 1 end end
  heaps[k] = THREE.geo(l) return heaps[k]
end
end
