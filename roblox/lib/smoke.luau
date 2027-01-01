--!nocheck
-- Smoke, dust and flames. On the web they are soft pictures that turn to the eye, moved one by one; here Roblox's own
-- particles do it: they cost next to nothing, and the light of the place falls on them.
return function(R, M, W)
local E = M["lib/smoke"]
local G = M["core/game"].G
local Wrecks = M["entities/wreck"].Wrecks
local X, S = W.P.rbx, W.P.studs
local Instance, Enum, V3, CF = X.Instance, X.Enum, X.Vector3, X.CFrame
local Num, Key, Range = X.NumberSequence, X.NumberSequenceKeypoint, X.NumberRange
local max, min, floor, sqrt, pi, random = math.max, math.min, math.floor, math.sqrt, math.pi, math.random
local SMOKE, FIRE = "rbxasset://textures/particles/smoke_main.dds", "rbxasset://textures/particles/fire_main.dds"
local MOST = 60 -- emitters; each throws one cloud a frame, from wherever it is put
local base, all = nil, {}
E.all = all
local Colour = M["lib/three"].Color

local function key(o, r0, r1, a) return (o.color or "ball") .. (o.g or 0) .. (if o.fire then "f" else "s") .. floor(r0 * 5 + 0.5) .. "," .. floor(r1 * 3 + 0.5) .. "," .. floor(a * 6 + 0.5) end
local function dress(q, k, o, r0, r1, a)
  local e, c = q.e, Colour.new(o.color or "#ff8a2a") q.k = k
  e.Texture = if o.fire then FIRE else SMOKE e.LightEmission = if o.fire then 0.9 else 0 e.LightInfluence = if o.fire then 0 elseif o.white then 0.6 else 0.85
  if o.ball then -- a ball of fire: bright, then red, then soot
    local function at(t, h) return X.ColorSequenceKeypoint.new(t, X.Color3.fromHex(h)) end
    e.Color = X.ColorSequence.new({ at(0, "fff0b8"), at(0.22, "ffb03a"), at(0.55, "d9481c"), at(1, "2a211d") })
  else e.Color = X.ColorSequence.new(X.Color3.new(min(1, c.r), min(1, c.g), min(1, c.b))) end
  local function r(u) return (r0 + (r1 - r0) * sqrt(u)) * S end
  e.Acceleration = V3.new(0, -(o.g or 0) * S, 0)
  e.Size = Num.new({ Key.new(0, r(0)), Key.new(0.15, r(0.15)), Key.new(0.45, r(0.45)), Key.new(1, r(1)) })
  local function t(u) return 1 - a * (1 - u) * (1 - u * 0.3) end
  e.Transparency = Num.new({ Key.new(0, 0.95), Key.new(0.07, t(0.07)), Key.new(0.35, t(0.35)), Key.new(0.7, t(0.7)), Key.new(1, 1) })
  e.Drag = if o.fire then 0.6 elseif o.white then 0 else 1.1
end
local function made()
  if not base then base = Instance.new("Part") base.Name = "Smoke" base.Anchored = true base.CanCollide = false base.CanTouch = false base.CanQuery = false base.Transparency = 1 base.Size = V3.new(0.1, 0.1, 0.1) base.CFrame = CF.new() base.Parent = X.stage end
  local at, e = Instance.new("Attachment"), Instance.new("ParticleEmitter")
  e.Enabled = false e.Rate = 0 e.Rotation = Range.new(0, 360) e.RotSpeed = Range.new(-30, 30) e.SpreadAngle = X.Vector2.new(0, 0) e.EmissionDirection = Enum.NormalId.Top e.LockedToPart = false
  e.Parent = at at.Parent = base
  local q = { at = at, e = e, last = -99, ends = -99 } table.insert(all, q) return q
end
-- one that looks as it should and has thrown nothing yet in this frame; or one whose clouds are all gone, dressed anew
local function one(k)
  local spare
  for _, q in all do if q.last < G.time then if q.k == k then return q elseif not spare and q.ends < G.time then spare = q end end end
  if spare then return spare end
  if #all < MOST then return made() end
  return nil
end
E.thrown = 0
-- a two-stroke's white smoke (wreck.js exhaust), far more of it than on the web (user): three clouds at a time, one behind it and one
-- rolling off to either side. They go along with it for a while: left where they were thrown, they would meet the camera at once.
local WHITE, cloud, rides = "#f7f9fa", nil, nil
local exhaust = Wrecks.exhaust
function Wrecks:exhaust(v, gas, dt) rides = v exhaust(self, v, gas, dt) rides = nil end
function Wrecks:cloud(pool, x, y, z, o, spread)
  if not rides or o.color ~= WHITE then return cloud(self, pool, x, y, z, o, spread) end
  local sp, fx, fz = rides.speed, math.sin(rides.heading), math.cos(rides.heading) local thin = o.a < 0.7 -- (it only ticks over)
  local along = sp * 0.97 - (if thin then 0.25 else 0.9)
  for i = -1, 1, if thin then 2 else 1 do local k = i * (1.2 + random() * 1.1)
    cloud(self, pool, x - fz * i * 0.12, y, z + fx * i * 0.12, { color = WHITE, white = true, dur = o.dur * (if i == 0 then 1.1 else 1.35), vy = if thin then 0.75 else 1.15, r0 = min(0.5, o.r0 * 1.2), r1 = if thin then 1.1 else min(2.3, o.r1 * (if i == 0 then 0.8 else 1)), a = if thin then 0.6 else 0.85, v = { fx * along - fz * k, fz * along + fx * k } }, spread)
  end
end
function cloud(_, _, x, y, z, o, spread)
  spread = spread or 0.3
  local cam = G.camera.position if (x - cam.x) ^ 2 + (z - cam.z) ^ 2 > 130 * 130 then return end
  local function r() return random() - 0.5 end
  local k = key(o, o.r0, o.r1, o.a) local q = one(k) if not q then return end
  if q.k ~= k then dress(q, k, o, o.r0, o.r1, o.a) end
  x += r() * spread y += r() * spread * 0.4 z += r() * spread
  local dur, vx, vy, vz = o.dur * (0.8 + random() * 0.4), r() * 0.5 + 0.15, o.vy * (0.8 + random() * 0.5), r() * 0.5
  if o.v then vx = vx * 0.5 + o.v[1] vz = vz * 0.5 + o.v[2] end
  -- (never a white wall before the eyes: gone before the camera drives through it)
  local v = G.player.vehicle local cx, cz = vx, vz if v and v.speed then local fx, fz = math.sin(v.heading), math.cos(v.heading) local sp = v.speed + (if o.white then 1.2 + v.speed * 0.08 else 0) cx -= fx * sp cz -= fz * sp end
  local dx, dy, dz, w = cam.x - x, cam.y - y, cam.z - z, cx * cx + cz * cz
  if w > 1 then
    local t = (dx * cx + dz * cz) / w local ox, oz = dx - cx * t, dz - cz * t
    if t > 0 and ox * ox + oz * oz + dy * dy < (if o.white then o.r1 * 0.5 + 1 else o.r1 * 0.8 + 0.5) ^ 2 then dur = min(dur, max(0, t * 0.85 - 0.12)) if dur < 0.12 then return end end
  end
  local speed = sqrt(vx * vx + vy * vy + vz * vz) local p = V3.new(x * S, y * S, z * S)
  q.at.CFrame = CF.lookAt(p, p + V3.new(vx, vy, vz + 1e-4)) * CF.Angles(-pi / 2, 0, 0) -- (they leave upwards from it)
  q.e.Speed = Range.new(speed * S, speed * S) q.e.Lifetime = Range.new(dur, dur) q.e:Emit(1)
  q.last = G.time q.ends = max(q.ends, G.time + dur + 0.1) E.thrown += 1
end
end
