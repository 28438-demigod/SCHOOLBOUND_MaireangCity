-- Made from the web game's src/entities/roll.js by roblox/tools/build.mjs. Change that file, not this one.
--!nocheck
--!nolint
return function(R, M, W)
local E = M["entities/roll"]
local len, ix, T, S, add, iter, nan = R.len, R.ix, R.T, R.S, R.add, R.iter, 0 / 0
local function round(x) return math.floor(x + 0.5) end
local function trunc(x) return x < 0 and math.ceil(x) or math.floor(x) end
local function hypot(a, b) return math.sqrt(a * a + b * b) end
local random = R.random
  local THREE = M["lib/three"]
  local G = M["core/game"].G
  local clamp = M["core/util"].clamp
  local damp = M["core/util"].damp
  local dampAngle = M["core/util"].dampAngle
  local angleDiff = M["core/util"].angleDiff
  local place = M["entities/chassis"].place
  local tossStep, lerpTo, endRoll
  local TURN = math.pi * 2
  local RISE = 0.5
  local DOWN = 1.05
  local at = THREE.Vector3.new()
  local function ss(_, a, b, x)
    local t = clamp(nil, (x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)
  end
  local function leap(self, p, v, side, speed, seat, hurt)
    local way = if speed < 0 then -1 else 1
    local sp = math.min(24, math.abs(speed) * 0.8)
    local s = math.sin(v.heading)
    local c = math.cos(v.heading)
    local out = R.num(side) * (if T(v.spec.car) then 2.5 else 2.1)
    p.vel:set(s * way * sp + c * out, 0, c * way * sp - s * out)
    p.heading = math.atan2(p.vel.x, p.vel.z)
    p.onGround = false
    p.crouching = false
    p.sprinting = false
    p.minVy = 0
    p.roll = {
      v = v,
      t = 0,
      air = if T(v.spec.car) then 0.42 else 0.36,
      up = 0,
      a = 0,
      turns = 0,
      side = way * R.num(side),
      ox = seat.x - p.pos.x,
      oy = math.max(0, seat.y - p.pos.y),
      oz = seat.z - p.pos.z,
      down = false,
      fall = 0,
      low = 0,
      h = v.heading + (if way < 0 then math.pi else 0),
      hurt = hurt
    }
    p.model.roll = { a = 0, tuck = 0, dive = 0, k = 0, d = 0, z = 0 }
    p.model.landDip = 0
    G.audio:swing(0.8)
    G.audio:climb()
  end
  E.leap = leap
  local function bumpInto(self, p, n)
    local hard = -(p.vel.x * n.x + p.vel.z * n.z)
    if hard <= 0 then
      return
    end
    p.vel.x += n.x * hard * 1.25
    p.vel.z += n.z * hard * 1.25
    p.vel.x *= 0.7
    p.vel.z *= 0.7
    if hard > 2.5 then
      G.audio:thud(nil, clamp(nil, hard / 9, 0.4, 1))
      p.shake = math.min(1, p.shake + hard / 14)
      if (p.health or nan) > 0 then
        p:damage((hard - 2.5) * 1.6, "กลิ้งไปชนเข้าอย่างจัง")
      end
    end
  end
  local function rollStep(self, p, dt)
    local r = p.roll
    local M_ = p.model.roll
    local P = G.physics
    r.t += dt
    if r.toss then
      return tossStep(nil, p, r, M_, P, dt)
    end
    local air = (r.t or nan) < (r.air or nan)
    local u = clamp(nil, r.t / R.num(r.air), 0, 1)
    do
      local left = hypot(p.vel.x, p.vel.z) * (dt or nan)
      local n = math.max(1, math.ceil(left / 0.24))
      local i = 0
      while i < n do
        p.pos.x += p.vel.x * (dt or nan) / n
        p.pos.z += p.vel.z * (dt or nan) / n
        if P:resolveCircle(p.pos, 0.3, p.pos.y + 0.45, p.pos.y + 1.05) > 0 then
          bumpInto(nil, p, P.lastNormal)
        end
        i += 1
      end
    end
    if (r.t or nan) > 0.5 then
      local x = p.pos.x
      local z = p.pos.z
      G.vehicles:pushCircle(p.pos, 0.32, p.pos.y)
      if hypot(p.pos.x - x, p.pos.z - z) > 0.01 then
        p.vel.x *= 0.5
        p.vel.z *= 0.5
      end
    end
    local g = P:groundAt(p.pos.x, p.pos.z, p.pos.y + 0.5)
    local speed = hypot(p.vel.x, p.vel.z)
    if air then
      p.pos.y = math.max(g, damp(nil, p.pos.y, g, 10, dt))
    else
      if p.pos.y - g > 0.12 or (r.fall or nan) < 0 then
        r.fall -= 20 * (dt or nan)
        p.pos.y += r.fall * (dt or nan)
        if p.pos.y <= (g or nan) then
          p.pos.y = g
          if (r.fall or nan) < -4 then
            G.audio:thud(nil, clamp(nil, -r.fall / 10, 0.4, 1))
            G.vehicles.wrecks:dust(p.pos.x, g, p.pos.z, 0.8)
          end
          if (r.fall or nan) < -11.5 then
            p:damage((-r.fall - 11.5) * 14, "ตกจากที่สูง")
          end
          r.fall = 0
        end
      else
        p.pos.y = math.max(g - 0.08, damp(nil, p.pos.y, g, 26, dt))
      end
      if not ((r.down or 0) ~= 0) then
        r.down = true
        G.audio:thud(nil, clamp(nil, 0.35 + speed / 22, 0.4, 1))
        p.shake = math.min(1, p.shake + 0.25 + speed / 40)
        G.vehicles.wrecks:dust(p.pos.x, p.pos.y, p.pos.z, clamp(nil, speed / 12, 0.3, 1))
        p:damage(math.min(r.hurt / 2, p.health - 1), "กระโดดลงจากรถ")
      end
      local drag = (if (r.fall or 0) ~= 0 then 0 else (if T(r.up) then 5 else 1) * speed + 3) * (dt or nan)
      local k = if speed > drag then 1 - drag / speed else 0
      p.vel.x *= k
      p.vel.z *= k
      speed *= k
    end
    if air then
      r.a = DOWN * math.pow(u, 1.35)
      M_.dive = ss(nil, 0, 0.45, u)
      M_.tuck = 0
      M_.k = ss(nil, 0.05, 0.8, u)
    elseif not T(r.up) then
      local was = r.a
      local end_ = TURN * (r.turns + 1)
      local spin = clamp(nil, speed / 0.42, 6.2, 11.5)
      r.a += spin * (dt or nan)
      M_.dive = damp(nil, M_.dive, 0, 14, dt)
      M_.tuck = damp(nil, M_.tuck, 1 - 0.3 * math.max(0, -math.cos(r.a)), 13, dt)
      M_.k = 1
      local back = TURN * r.turns + 2.2
      if (was or nan) < back and (r.a or nan) >= back then
        G.audio:thud(nil, clamp(nil, speed / 16, 0.14, 0.6))
        G.audio:rustle()
        if speed > 3 then
          G.vehicles.wrecks:dust(p.pos.x, p.pos.y, p.pos.z, clamp(nil, speed / 14, 0.25, 0.8))
        end
      end
      if (r.a or nan) >= end_ then
        r.turns += 1
        if (speed < 4 or (r.turns or nan) > 3) and not ((r.fall or 0) ~= 0) then
          r.a = end_
          r.up = 0.0001
          p:damage(r.hurt / 2, "กระโดดลงจากรถ")
        end
      end
    else
      r.up = add(r.up, dt)
      local w = clamp(nil, R.num(r.up) / RISE, 0, 1)
      M_.dive = 0
      M_.tuck = 1 - ss(nil, 0.12, 0.95, w)
      M_.k = 1 - ss(nil, 0.75, 1, w)
      M_.rise = math.sin(math.pi * clamp(nil, w * 1.05, 0, 1))
      if (w or nan) >= 1 then
        endRoll(nil, p)
        return false
      end
    end
    local lean = if air then math.sin(math.pi * u) * 0.5 else if T(r.up) then 0 else 0.16 * math.sin(r.a)
    local over = if air then ss(nil, 0.2, 1, u) else if T(r.up) then 1 - ss(nil, 0, 0.5, R.num(r.up) / RISE) else 1
    M_.a = math.fmod(r.a, TURN)
    if T(r.up) then
      M_.a = 0
    end
    M_.d = R.num(r.side) * 0.46 * over
    M_.z = -r.side * lean
    r.low = damp(nil, r.low, if T(r.up) then 0 else 1, if T(r.up) then 9 else 7, dt)
    p.crouching = false
    local to = math.atan2(p.vel.x, p.vel.z)
    if speed > 0.8 and math.abs(angleDiff(nil, p.heading, to)) < 1.2 then
      p.heading = dampAngle(nil, p.heading, to, 8, dt)
    end
    local e = 1 - ss(nil, 0, 1, u)
    local m = p.model.mesh
    r.x = r.ox * e
    r.z = r.oz * e
    r.y = r.oy * (1 - u * u) + (if air then 0.34 * math.sin(math.pi * math.min(1, u * 1.15)) else 0)
    m.position:set(p.pos.x + r.x, p.pos.y + r.y, p.pos.z + r.z)
    m.rotation:set(0, r.h + angleDiff(nil, r.h, p.heading) * ss(nil, 0.1, 0.9, u), 0)
    m.visible = p.mode ~= "fp" or not not G.cutCam
    p.camFx = { pitch = -0.42 * (1 - math.cos(r.a)) * r.low, roll = R.num(r.side) * 0.42 * math.sin(r.a) * r.low }
    return true
  end
  E.rollStep = rollStep
  local function toss(self, p, _p1)
    local from = _p1.from
    local vx = _p1.vx
    local vy = _p1.vy
    local vz = _p1.vz
    local hurt = _p1.hurt
    if hurt == nil then
      hurt = 0
    end
    local why = _p1.why
    if why == nil then
      why = ""
    end
    local v = _p1.v
    if v == nil then
      v = nil
    end
    if (p.health or nan) <= 0 or (p.down or 0) ~= 0 then
      return
    end
    local l = hypot(vx, vz)
    local h = if l > 0.5 then math.atan2(vx, vz) else p.heading
    p.pos:set(from.x, from.y, from.z)
    p.vel:set(vx, 0, vz)
    p.heading = h
    p.onGround = false
    p.sprinting = false
    p.crouching = false
    p.minVy = 0
    p.dismount = nil
    p.roll = {
      toss = true,
      v = v,
      t = 0,
      vy = vy,
      a = 0,
      w = clamp(nil, l * 0.55, 3.4, 9),
      dir = 1,
      hits = 0,
      wild = random() * 9,
      side = if random() < 0.5 then -1 else 1,
      lie = 0,
      up = 0,
      low = 0,
      hurt = hurt,
      why = why,
      x = 0,
      y = 0,
      z = 0,
      blend = 0.28
    }
    p.model.roll = { a = 0, tuck = 0, dive = 0, k = 0, d = 0, z = 0, loose = 0 }
    p.model.landDip = 0
    p.model:set("air", false)
    G.audio:swing(1.1)
  end
  E.toss = toss
  local FLAT = math.pi / 2
  local STAY = 0.42
  local PUSH = 0.85
  tossStep = function(self, p, r, M_, P, dt)
    local y0 = p.pos.y
    local V = p.vel
    local speed = hypot(V.x, V.z)
    do
      local n = math.max(1, math.ceil(speed * (dt or nan) / 0.24))
      local i = 0
      while i < n do
        p.pos.x += V.x * (dt or nan) / n
        p.pos.z += V.z * (dt or nan) / n
        if P:resolveCircle(p.pos, 0.3, p.pos.y + 0.4, p.pos.y + 0.95) > 0 then
          local q = P.lastNormal
          local hard = -(V.x * q.x + V.z * q.z)
          if hard > 0 then
            V.x = (V.x + q.x * hard * 1.42) * 0.72
            V.z = (V.z + q.z * hard * 1.42) * 0.72
            if hard > 2.5 then
              G.audio:thud(nil, clamp(nil, hard / 9, 0.4, 1))
              p.shake = math.min(1, p.shake + hard / 16)
              G.vehicles.wrecks:dust(p.pos.x, p.pos.y + 0.4, p.pos.z, 0.5)
              r.hurt += math.min(9, (hard - 2.5) * 0.7)
              r.w *= 0.75
            end
          end
        end
        i += 1
      end
    end
    local g = P:groundAt(p.pos.x, p.pos.z, p.pos.y + 0.5)
    if p.pos.y - g < 0.4 and (r.t or nan) > 0.12 then
      local x = p.pos.x
      local z = p.pos.z
      G.vehicles:pushCircle(p.pos, 0.3, p.pos.y)
      local dx = p.pos.x - x
      local dz = p.pos.z - z
      local l = hypot(dx, dz)
      if l > 0.001 then
        local k = math.min(0, (V.x * dx + V.z * dz) / l)
        V.x -= dx / l * k * 1.2
        V.z -= dz / l * k * 1.2
        P:resolveCircle(p.pos, 0.3, p.pos.y + 0.45, p.pos.y + 1.05)
      end
    end
    r.vy -= 17 * (dt or nan)
    p.pos.y += r.vy * (dt or nan)
    local down = false
    if (r.vy or nan) > 0 then
      p.pos.y = math.max(p.pos.y, g)
    elseif p.pos.y <= (g or nan) then
      local fall = -r.vy
      p.pos.y = math.max(g - 0.05, math.min(g, y0 + 6 * (dt or nan)))
      down = true
      if (fall > 2.2 or not ((r.hits or 0) ~= 0)) and not ((r.lie or 0) ~= 0) then
        G.audio:thud(nil, clamp(nil, 0.3 + fall / 10, 0.4, 1))
        p.shake = math.min(1, p.shake + 0.12 + fall / 26)
        G.vehicles.wrecks:dust(p.pos.x, g, p.pos.z, clamp(nil, 0.35 + speed / 16, 0.4, 1))
        if not ((r.hits or 0) ~= 0) then
          V.x *= 0.8
          V.z *= 0.8
          if (r.hurt or nan) > 0 then
            p:damage(math.min(r.hurt / 2, p.health - 1), r.why)
          end
        end
        if fall > 11.5 then
          p:damage((fall - 11.5) * 14, "ตกจากที่สูง")
        end
        r.hits += 1
      end
      r.vy = if fall > 3.4 and (r.hits or nan) < 4 and not ((r.lie or 0) ~= 0) then fall * 0.32 else 0
      speed = hypot(V.x, V.z)
      local drag = (3.2 + (if (r.lie or 0) ~= 0 then 4 else 0.75) * speed) * (dt or nan)
      local k = if speed > drag then 1 - drag / speed else 0
      V.x *= k
      V.z *= k
      speed *= k
    end
    local h = p.heading
    local along = V.x * math.sin(h) + V.z * math.cos(h)
    if not ((r.lie or 0) ~= 0) then
      if math.abs(along) > 1 then
        r.dir = if along < 0 then -1 else 1
      end
      if down then
        r.w = damp(nil, r.w, clamp(nil, speed / 0.5, 3.6, 10.5), 6, dt)
      end
      local was = r.a
      r.a += r.dir * r.w * (dt or nan)
      local full = round((r.a - r.dir * FLAT) / TURN) * TURN + r.dir * FLAT
      if (r.hits or 0) ~= 0 and down and ((was or nan) - full) * r.dir < 0 and (r.a - full) * r.dir >= 0 then
        if speed < 3.4 or (r.t or nan) > 4.5 then
          r.a = full
          r.lie = 0.0001
          r["end"] = full - r.dir * FLAT
          G.audio:thud(nil, 0.35)
          G.audio:rustle()
        elseif speed > 2 then
          G.audio:thud(nil, clamp(nil, speed / 18, 0.14, 0.5))
          G.vehicles.wrecks:dust(p.pos.x, p.pos.y, p.pos.z, clamp(nil, speed / 16, 0.25, 0.7))
        end
      end
      local l = clamp(nil, 0.35 + speed / 9, 0.4, 1)
      M_.loose = damp(nil, M_.loose, l, 10, dt)
      M_.dive = damp(nil, M_.dive, if down then 0.35 else 0.7, 7, dt)
      M_.tuck = damp(nil, M_.tuck, if down then 0.42 else 0.16, 7, dt)
      M_.k = math.min(1, M_.k + (dt or nan) / 0.16)
      M_.d = damp(nil, M_.d, R.num(r.side) * 0.5 * math.sin(r.t * 5 + r.wild), 6, dt)
      M_.z = damp(nil, M_.z, R.num(r.side) * 0.42 * math.sin(r.t * 3.4 + r.wild * 2), 6, dt)
    elseif (r.lie or nan) < STAY or not down then
      if down then
        r.lie += dt
      end
      M_.loose = damp(nil, M_.loose, 0, 9, dt)
      M_.tuck = damp(nil, M_.tuck, 0.06, 9, dt)
      M_.dive = damp(nil, M_.dive, 0.3, 8, dt)
      M_.d = damp(nil, M_.d, 0, 8, dt)
      M_.z = damp(nil, M_.z, 0, 8, dt)
      if (r.lie or nan) >= STAY then
        p:damage(if (r.hits or 0) ~= 0 then r.hurt / 2 else r.hurt, r.why)
        if (p.health or nan) <= 0 then
          return true
        end
      end
    else
      r.up = add(r.up, dt)
      local w = clamp(nil, R.num(r.up) / PUSH, 0, 1)
      local k = ss(nil, 0.05, 0.72, w)
      r.a = lerpTo(nil, r["end"] + r.dir * FLAT, r["end"], k)
      M_.z = 0
      M_.d = 0
      M_.loose = 0
      M_.dive = 0.3 * (1 - ss(nil, 0, 0.35, w))
      M_.tuck = math.max(0.06 * (1 - w), 0.92 * ss(nil, 0.05, 0.5, w) * (1 - ss(nil, 0.56, 0.98, w)))
      M_.rise = math.sin(math.pi * w)
      M_.k = 1 - ss(nil, 0.86, 1, w)
      if (w or nan) >= 1 then
        endRoll(nil, p)
        return false
      end
    end
    M_.a = math.fmod(r.a, TURN)
    r.low = damp(nil, r.low, if (r.up or nan) > 0.35 then 0 else 1, if T(r.up) then 5 else 8, dt)
    if p.mode == "tp" and (r.t or nan) < 0.9 and (p.pitch or nan) > -0.24 then
      p.pitch = damp(nil, p.pitch, -0.24, 7, dt)
    end
    local m = p.model.mesh
    m.position:copy(p.pos)
    m.rotation:set(0, h, 0)
    m.visible = p.mode ~= "fp" or not not G.cutCam
    local c = if (r.lie or 0) ~= 0 then 1 else math.cos(r.a)
    p.camFx = { pitch = -0.4 * (1 - c) * r.low * (if T(r.up) then 0 else 1), roll = R.num(r.side) * (if (r.lie or 0) ~= 0 then 0.5 * r.low else 0.45 * math.sin(r.a) * r.low) }
    return true
  end
  lerpTo = function(_, a, b, k) return a + (b - a) * k end
  endRoll = function(self, p)
    if not ((p.roll or 0) ~= 0) then
      return
    end
    p.roll = nil
    p.model.roll = nil
    p.camFx = nil
    p.model.mesh.visible = true
    p.onGround = true
    p.fallStartY = p.pos.y
    p.minVy = 0
    p.jumpCool = 0.1
    p.bob = 0
  end
  E.endRoll = endRoll
  local function seatOf(self, v, H, ride) return place(nil, v, v.spec.seat[1], ride, v.spec.seat[2], at) end
  E.seatOf = seatOf
end
