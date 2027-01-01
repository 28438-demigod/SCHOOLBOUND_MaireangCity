-- Made from the web game's src/entities/haul.js by roblox/tools/build.mjs. Change that file, not this one.
--!nocheck
--!nolint
return function(R, M, W)
local E = M["entities/haul"]
local len, ix, T, S, add, iter, nan = R.len, R.ix, R.T, R.S, R.add, R.iter, 0 / 0
local function round(x) return math.floor(x + 0.5) end
local function trunc(x) return x < 0 and math.ceil(x) or math.floor(x) end
local function hypot(a, b) return math.sqrt(a * a + b * b) end
local random = R.random
  local THREE = M["lib/three"]
  local G = M["core/game"].G
  local clamp = M["core/util"].clamp
  local lerp = M["core/util"].lerp
  local dampAngle = M["core/util"].dampAngle
  local damp = M["core/util"].damp
  local place = M["entities/chassis"].place
  local tilt = M["entities/chassis"].tilt
  local toss = M["entities/roll"].toss
  local SEC = 1.2
  local HOLD = 0.3
  local OUT = 0.55
  local function ss(_, a, b, x)
    local t = clamp(nil, (x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)
  end
  local at = THREE.Vector3.new()
  local Hauls = R.class("Hauls")
  Hauls.constructor = function(self, all)
    self.all = all
    self.list = {}
  end
  Hauls.door = function(self, n)
    local p = G.player
    local v = p.vehicle
    if not T(v) or p.mount or v.tum or v.tip or math.abs(v.speed) > 2.5 then
      return nil
    end
    local function spot(_, side)
      local x, z = v:toWorld(R.num(side) * v.spec.stand[1], v.spec.stand[2])
      local y = G.physics:groundAt(x, z, v.pos.y + 0.6)
      if math.abs(y - v.pos.y) > 0.7 or not ((G.physics:free(x, add(y, 0.35), z, 0.26, 1.3) or 0) ~= 0) then
        return nil
      end
      local _t2 = v.spots
      if not _t2 then
        local _t1 = {}
        v.spots = _t1
        _t2 = _t1
      end
      local _t4 = _t2[ix(side)]
      if not _t4 then
        local _t3 = { round = true, side = side }
        v.spots[ix(side)] = _t3
        _t4 = _t3
      end
      local q_ = _t4
      q_.x = x
      q_.y = y
      q_.z = z
      return q_
    end
    local near = if n.pos:distanceTo(v.pos) < 2.6 and T(n.doorAt) and n.doorAt.v == v then n.doorAt.side else v:sideOf(n.pos.x, n.pos.z)
    local _t5 = spot(nil, near)
    local q = if T(_t5) then _t5 else spot(nil, -near)
    n.doorAt = if T(q) then { v = v, side = q.side } else q
    return q
  end
  Hauls.try = function(self, n, dt, d, open, words)
    local p = G.player
    local v = p.vehicle
    if p.hauled or not open or p.mount or math.abs(v.speed) > 1.5 then
      n.pullT = 0
      return false
    end
    local q = self:door(n)
    local there = if T(q) then hypot(q.x - n.pos.x, q.z - n.pos.z) < 0.6 else q
    n.pullT = if T(there) or d < (if T(v.spec.car) then 1.9 else 1.5) + (if T(q) then 0 else 0.4) then (if (n.pullT or 0) ~= 0 then n.pullT else 0) + (dt or nan) else 0
    if (n.pullT or nan) < (if T(there) then 0.3 else 0.9) then
      return false
    end
    n.pullT = 0
    self:start(n, if T(q) then q.side else v:sideOf(n.pos.x, n.pos.z), words)
    return true
  end
  Hauls.start = function(self, n, side, words)
    local p = G.player
    local v = p.vehicle
    p.hauled = { v = v, n = n, side = side, t = 0, state = n.state, h = n.heading, x = n.pos.x, z = n.pos.z }
    R.dyn(self.list, "push", p.hauled)
    n.grip = true
    n.stunT = 0
    n.swingT = 0
    n.hitPending = 0
    n.way = nil
    n.model:set("guard", false)
    n.model:set("armed", false)
    n:say(words, 2)
    if T(n.name) then
      G.hud:subtitle(n.name, words, 1.8)
    end
  end
  Hauls.drop = function(self, q)
    local i = R.indexOf(self.list, q)
    local p = G.player
    if (i or nan) < 0 then
      return
    end
    R.splice(self.list, i, 1)
    q.n.grip = false
    q.n.model.jack = nil
    if p.hauled == q then
      p.glance = nil
      p.hauled = nil
      if not q.v.flap then
        q.v:openDoor(q.side, 0)
      end
      if p.vehicle == q.v then
        p.model:set("ride", true)
        self.all:sync(q.v, 0)
      end
    end
  end
  Hauls.get_fast = function(self)
    local q = G.player.hauled
    return not not q and (q.t or nan) > SEC * HOLD
  end
  Hauls.update = function(self, dt)
    for _, q in R.arr(self.list, true) do
      self:step(q, dt)
    end
  end
  Hauls.step = function(self, q, dt)
    local p = G.player
    local v = q.v
    local n = q.n
    local side = q.side
    local S_ = v.spec
    local M_ = p.model
    local inside = p.hauled == q
    if not n.present or (n.out or 0) ~= 0 or n.state ~= q.state or (inside and (p.vehicle ~= v or p.mount or v.tum or v.tip or (p.health or nan) <= 0 or not p.control or (math.abs(v.speed) > 2 and (q.t or nan) < SEC * HOLD))) then
      self:drop(q)
      return
    end
    q.t = add(q.t, dt)
    local u = math.min(1, q.t / SEC)
    local grab = ss(nil, 0.06, 0.34, u)
    local heave = ss(nil, 0.4, 0.66, u)
    local c = math.cos(v.heading)
    local s = math.sin(v.heading)
    if inside and u > HOLD then
      v.speed = damp(nil, v.speed, 0, 12, dt)
    end
    local sx, sz = v:toWorld(R.num(side) * S_.stand[1], S_.stand[2])
    local step = R.num(side) * (-0.1 * grab + 0.32 * heave)
    local back = -0.12 * heave
    local k0 = ss(nil, 0, 0.16, u)
    n.pos.x = lerp(nil, q.x, sx + step * c + back * s, k0)
    n.pos.z = lerp(nil, q.z, sz - step * s + back * c, k0)
    G.physics:resolveCircle(n.pos, 0.22, n.pos.y + 0.45, n.pos.y + 1.5)
    n.heading = dampAngle(nil, n.heading, v.heading - R.num(side) * lerp(nil, if T(S_.car) then 1.45 else 1.3, 2.5, heave * (1 - ss(nil, 0.8, 1, u))), 15, dt)
    n.model.jack = { u = u, side = side, car = not not T(S_.car) }
    if T(S_.car) and not q.opened then
      q.opened = true
      G.audio:door(v.pos)
    end
    if T(S_.car) and inside then
      v:openDoor(side, ss(nil, 0, 0.3, u))
    end
    if not q.felt and u > 0.3 then
      q.felt = true
      G.audio:rustle()
      p.shake = math.min(1, p.shake + 0.15)
      M_.hitT = 0.3
      M_.hitSide = -side
    end
    if inside then
      local k = ss(nil, 0.32, OUT, u)
      local ry = v:seatY(M_.H)
      local x = lerp(nil, S_.seat[1], R.num(side) * (S_.stand[1] - 0.45), k)
      local y = ry + (if T(S_.car) then 0.1 else 0.06) * math.sin(math.pi * k) - k * ry * 0.3
      local z = lerp(nil, S_.seat[2], S_.stand[2] - 0.12, k)
      local m = M_.mesh
      q.free = (k or nan) > 0.45
      place(nil, v, x, y, z, m.position)
      m.rotation:set(0, v.heading + R.num(side) * 0.6 * k, 0, "YXZ")
      m.quaternion:premultiply(tilt(nil, v, 1))
      m:rotateZ(-side * 0.85 * k)
      m.visible = not T(S_.car) or u > 0.2
      p.glance = { yaw = R.num(side) * 1.35, pitch = -0.05 - 0.25 * k, k = ss(nil, 0.04, 0.26, u) }
      if u >= OUT then
        self:out(q)
      end
    end
    if u >= 1 then
      n.atkCd = 1
      self:drop(q)
    end
  end
  Hauls.out = function(self, q)
    local p = G.player
    local v = q.v
    local side = q.side
    local c = math.cos(v.heading)
    local s = math.sin(v.heading)
    local a = R.num(side) * 0.62
    local b = -0.78
    local f = p.model.mesh.position:clone()
    p.glance = nil
    p.hauled = nil
    v.speed = 0
    self.all:exit(p, true)
    if T(v.spec.car) then
      v.flap = { side = side, t = 0.14 }
    else
      v.fallen = 0.001
      v.fallSide = -side
    end
    f.x += R.num(side) * 0.18 * c
    f.z -= R.num(side) * 0.18 * s
    toss(nil, p, { from = f, vx = (c * a + s * b) * 3.7, vy = 1.9, vz = (-s * a + c * b) * 3.7, hurt = 5, why = "โดนลากลงจากรถ", v = v })
    G.audio:swing(1.1)
    G.audio:climb()
    p.shake = math.min(1, p.shake + 0.25)
  end
  E.Hauls = Hauls
end
