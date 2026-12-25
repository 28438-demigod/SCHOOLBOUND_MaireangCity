--!nocheck
-- Rounded bodies of the vehicles: on the web a skin over rings, here a row of drums and balls.
return function(R, M, W)
local E = M["lib/shapes"]
local THREE = M["lib/three"]
local prim, CF, pi = THREE.prim, W.CFrame, math.pi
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
-- the right hand hanging from its wrist
function E.bendWrist(_, geo, J)
  local at = CF.new(-J.sx, J.wrist, 0) local turn = at * CF.Angles(0, 0, 1.2) * at:Inverse()
  for _, p in geo.bones and geo.bones.fistR or {} do p.c = turn * p.c end
end
end
