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
