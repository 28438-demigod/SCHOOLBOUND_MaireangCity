--!nocheck
-- For a place that strangers of every age may visit: the soldiers carry bright water guns, not rifles.
-- (E.on = false: as in the web game. Which one fits Roblox's rules best is for the owner to decide.)
return function(R, M, W)
local E = M["lib/mild"]
E.on = true
if not E.on then return end
local THREE = M["lib/three"]
local arms = M["entities/arms"]
local GUN, BRIGHT = { rifle = true, smg = true, goldgun = true }, { "#2fa8ff", "#ff8a1f", "#ffe14d", "#2fa8ff", "#37c871", "#ff8a1f" }
local make = arms.armMesh
arms.armMesh = function(self, kind)
  local m = make(self, kind)
  if GUN[kind] and not m.geometry.mild then m.geometry.mild = true for i, p in m.geometry.prims do p.col = THREE.Color.new(BRIGHT[(i - 1) % #BRIGHT + 1]) end end
  return m
end
-- once everything is there (boot.luau)
function E.finish(G)
  local A = M["core/audio"].Audio
  A.gunshot = function(self, k, big, at) if not R.T(self:play("splash", 0.4 * (k or 1), { at = at, near = 10, far = 60, vary = 0.1 })) then self:noise(0.12, { vol = 0.12 * (k or 1), freq = 2600, q = 0.7 }) end end
  A.whizz = function() end
  local P = M["entities/player"].Player local hurt = P.damage
  P.damage = function(self, n, why, by) return hurt(self, n, if why == "โดนยิง" then "โดนฉีดน้ำ" else why, by) end
  for _, n in G.npcs.list do if n.def.gun then for _, k in { "say", "angry" } do local l = n.def[k] if type(l) == "table" then for i, t in l do if type(t) == "string" then l[i] = string.gsub(t, "ยิง", "ฉีด") end end end end end end
  for _, r in G.arms.rounds do r.m.material.color:set("#7fd4ff") end
  for _, f in G.arms.flashes do f.m.material.color:set("#bfeaff") end
end
end
