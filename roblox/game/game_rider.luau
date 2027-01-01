-- Made from the web game's src/game/rider.js by roblox/tools/build.mjs. Change that file, not this one.
--!nocheck
--!nolint
return function(R, M, W)
local E = M["game/rider"]
local len, ix, T, S, add, iter, nan = R.len, R.ix, R.T, R.S, R.add, R.iter, 0 / 0
local function round(x) return math.floor(x + 0.5) end
local function trunc(x) return x < 0 and math.ceil(x) or math.floor(x) end
local function hypot(a, b) return math.sqrt(a * a + b * b) end
local random = R.random
  local G = M["core/game"].G
  local clamp = M["core/util"].clamp
  local damp = M["core/util"].damp
  local dampAngle = M["core/util"].dampAngle
  local angleDiff = M["core/util"].angleDiff
  local calm = M["entities/chassis"].calm
  local roadNearest = M["world/campus"].roadNearest
  local BIKES = M["game/roads"].BIKES
  local centre = M["game/roads"].centre
  local lay = M["game/roads"].lay
  local function flat(_, a, b) return hypot(a.x - b.x, a.z - b.z) end
  E.flat = flat
  local Rider = R.class("Rider")
  Rider.constructor = function(self, n)
    self.n = n
    self.v = nil
    self.at = nil
    self.t = 0
  end
  Rider.who = function(self)
    local p = G.player
    return if T(p.vehicle) then p.vehicle.pos else p.pos
  end
  Rider.far = function(self, pos, d) return flat(nil, pos, self:who()) > d end
  Rider.get_free = function(self)
    local v = self.v
    return not T(v.driver) and not v.ai
  end
  Rider.drive = function(self, to)
    local v = self.v
    local from = BIKES:near(v.pos.x, v.pos.z, 5)
    local path = (from or nan) >= 0 and (to or nan) >= 0 and BIKES:path(from, to)
    if not path then
      return false
    end
    local way = lay(nil, R.dyn(path, "map", centre))
    local p = self:who()
    local P = G.physics
    local old = v.route
    for _, q in iter(way.pts) do
      local c = { x = R.index(q, 0), z = R.index(q, 1) }
      local y = P:groundAt(c.x, c.z, add(G.terrain:h(c.x, c.z), 0.5))
      P:resolveCircle(c, 0.85, add(y, 0.42), add(y, 2.2), 3)
      q[1] = c.x
      q[2] = c.z
    end
    self.aim = { x = p.x, z = p.z }
    v.route = R.nul({ by = self, way = way, i = math.min(1, len(way.pts) - 1), t = 0, still = 0, held = if T(old) then old.held else 0, heldAt = if T(old) then old.heldAt else nil }, "heldAt")
    v.parked = false
    return true
  end
  Rider.steer = function(self, v, dt)
    if G.vehicles:climbing(v, dt) then
      return
    end
    local r = v.route
    local W_ = r.way
    local S_ = v.spec
    local last = len(W_.pts) - 1
    local reach = 1.7 + math.abs(v.speed) * 0.24
    r.t += dt
    while (r.i or nan) < last and hypot(R.num(R.index(W_.pts[ix(r.i)], 0)) - v.pos.x, R.num(R.index(W_.pts[ix(r.i)], 1)) - v.pos.z) < reach do
      r.i += 1
    end
    local _t1 = W_.pts[ix(r.i)]
    local tx, tz = _t1[1], _t1[2]
    local ang = angleDiff(nil, v.heading, math.atan2(R.num(tx) - v.pos.x, R.num(tz) - v.pos.z))
    local left = W_.total - R.index(W_.at, r.i) + hypot(R.num(tx) - v.pos.x, R.num(tz) - v.pos.z)
    local p = self:who()
    local pd = flat(nil, p, v.pos)
    local fx, fz = v:forward()
    local want = math.min(if (roadNearest(nil, v.pos.x, v.pos.z).dist or nan) < 5 then 14.5 else 8, math.sqrt(math.max(0, left) * 5) + 0.5) * (1 - math.min(0.72, math.abs(ang) * 0.85))
    local turn = clamp(nil, ang * 1.7, -S_.steer, S_.steer)
    local ahead = 1.8 + math.abs(v.speed) * 0.5
    local y = v.pos.y + 0.7
    if not G.physics:lineOfSight(v.pos.x, y, v.pos.z, v.pos.x + fx * ahead, y + math.sin(if (v.pitch or 0) ~= 0 then v.pitch else 0) * ahead, v.pos.z + fz * ahead) then
      want = math.min(want, 2.6)
    end
    local function block(_, x, z, wide, gap)
      local dx = x - v.pos.x
      local dz = z - v.pos.z
      local a = dx * fx + dz * fz
      if a > 0 and a < 12 and math.abs(dx * fz - dz * fx) < wide then
        want = math.min(want, math.max(0, (a - gap) * 1.4))
      end
    end
    block(nil, p.x, p.z, 0.9, 1.6)
    if not ((r.push or nan) > (G.time or nan)) then
      for _, o in iter(G.vehicles.list) do
        local rx = o.pos.x - v.pos.x
        local rz = o.pos.z - v.pos.z
        if o == v or o.driver == G.player or math.abs(rx) > 26 or math.abs(rz) > 26 then
          continue
        end
        local w0 = want
        if math.abs(rx) < 14 and math.abs(rz) < 14 then
          block(nil, o.pos.x, o.pos.z, if T(o.spec.car) then 1.7 else 0.9, S_.len + o.spec.len + 1.1)
        end
        if want < w0 and want < 0.6 then
          r.jam = G.time
        end
        if math.abs(o.speed) < 2 or rx * fx + rz * fz < 0 then
          continue
        end
        local ox, oz = G.vehicles:velOf(o)
        local wx = ox - fx * v.speed
        local wz = oz - fz * v.speed
        local t = clamp(nil, -(rx * wx + rz * wz) / (wx * wx + wz * wz + 0.01), 0, 2.2)
        if (t or nan) > 0 and hypot(rx + wx * t, rz + wz * t) < 2.6 then
          want = math.min(want, 0.6)
        end
      end
    end
    local folk = false
    for _, n in iter(G.npcs.list) do
      if n.present and n.state ~= "fall" and math.abs(n.pos.x - v.pos.x) < 7 and math.abs(n.pos.z - v.pos.z) < 7 and math.abs(n.pos.y - v.pos.y) < 1.5 then
        local dx = n.pos.x - v.pos.x
        local dz = n.pos.z - v.pos.z
        local a = dx * fx + dz * fz
        if a > 0 and a < 6 and math.abs(dx * fz - dz * fx) < 1 then
          folk = true
        end
      end
    end
    if folk then
      want = math.min(want, 3.4)
      if not ((r.hornT or nan) > (G.time or nan)) then
        r.hornT = G.time + 4
        G.audio:horn("bike", v.pos)
      end
    end
    if (r.back or nan) > (G.time or nan) then
      want = -1.7
      turn = -turn
    end
    v.speed = damp(nil, v.speed, want, if want < (v.speed or nan) then 4 else 1.7, dt)
    v.steerAng = damp(nil, v.steerAng, turn, 9, dt)
    local x0 = v.pos.x
    local z0 = v.pos.z
    G.vehicles:move(v, dt, false)
    if v.route ~= r then
      return
    end
    G.npcs:hitAt(v.pos.x + fx * S_.len, v.pos.z + fz * S_.len, S_.r + 0.2, fx * v.speed, fz * v.speed, math.min(4.4, math.abs(v.speed)), true, 1, v.pos.y)
    r.still = if hypot(v.pos.x - x0, v.pos.z - z0) < 0.7 * (dt or nan) then r.still + (dt or nan) else math.max(0, r.still - (dt or nan))
    if (r.still or nan) > 1.1 then
      r.still = 0
      G.audio:horn("bike", v.pos)
      if r.jam == G.time or math.fmod(r.held, 2) ~= 0 then
        r.push = G.time + 3
      else
        r.back = G.time + 1.2
      end
      r.held += 1
      r.heldAt = v.pos:clone()
    elseif T(r.heldAt) and flat(nil, v.pos, r.heldAt) > 10 then
      r.held = 0
      r.heldAt = nil
    end
    local near = self.at == "ride" and (pd or nan) < 4.6 and math.abs(p.y - v.pos.y) < 1 and G.physics:lineOfSight(v.pos.x, v.pos.y + 1.2, v.pos.z, p.x, p.y + 1.2, p.z)
    if left < 0.9 or near or (r.held or nan) > 5 or (T(r.held) and left < 9 and self.at == "ride") then
      self:halt(v)
      return
    end
    G.audio:engineStart(v.id, v.spec.voice)
    local _t2 = G.audio:from(v.pos, 5, 65)
    local loud, side = _t2[1], _t2[2]
    G.audio:engineSet(v.id, clamp(nil, math.abs(v.speed) / S_.max, 0, 1) + 0.1, loud * 0.8, side)
  end
  Rider.park = function(self, dt)
    local v = self.v
    if not v.getOn and (self.t or nan) < 0.9 then
      v.pos.x = damp(nil, v.pos.x, R.index(v.home, 0), 5, dt)
      v.pos.z = damp(nil, v.pos.z, R.index(v.home, 2), 5, dt)
      v.heading = dampAngle(nil, v.heading, R.index(v.home, 3), 5, dt)
      v.speed = 0
      v.pos.y = G.physics:groundAt(v.pos.x, v.pos.z, v.pos.y + 0.4)
      return false
    end
    if not v.getOn then
      v.pos:set(R.index(v.home, 0), R.index(v.home, 1), R.index(v.home, 2))
      v.heading = R.index(v.home, 3)
      calm(nil, v)
      self:down()
    end
    return not G.vehicles:climbing(v, dt)
  end
  Rider.down = function(self)
    local v = self.v
    local _t3 = G.vehicles:beside(v, 1)
    self.stand = _t3
    local b = _t3
    v.speed = 0
    v.getOn = R.merge(b, { t = 0, off = true })
  end
  R.getters(Rider, { "free" })
  E.Rider = Rider
end
