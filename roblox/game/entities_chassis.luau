-- Made from the web game's src/entities/chassis.js by roblox/tools/build.mjs. Change that file, not this one.
--!nocheck
--!nolint
return function(R, M, W)
local E = M["entities/chassis"]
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
  local Body = M["core/rigid"].Body
  local GRAVITY = M["core/rigid"].GRAVITY
  local settle, support, ease
  local e1 = THREE.Euler.new(0, 0, 0, "YXZ")
  local q1 = THREE.Quaternion.new()
  local q2 = THREE.Quaternion.new()
  local v1 = THREE.Vector3.new()
  local v2 = THREE.Vector3.new()
  local UP = THREE.Vector3.new(0, 1, 0)
  local function smooth(_, t)
    t = clamp(nil, t, 0, 1)
    return t * t * (3 - 2 * t)
  end
  local BELLY = 0.2
  local LIP = 0.42
  local function calm(self, v)
    v.speed = 0
    v.steerAng = 0
    v.knock = nil
    v.hitT = 0
    v.fallen = 0
    v.vy = 0
    v.air = 0
    v.ease = nil
    v.tip = nil
    v.tum = nil
    v.rearing = 0
    v.up = false
    v.sway = 0
    v.rollOut = 0
    v.dip = 0
    v.lastSp = 0
    settle(nil, v)
  end
  E.calm = calm
  settle = function(self, v)
    v.roll = 0
    v.pitch = 0
    do
      for i = 0, 2 do
        local _t1, _t2, _t3 = support(nil, v)
        local k = _t2
        local j = _t3
        v.pitch = clamp(nil, math.atan(k), -0.9, 0.9)
        v.roll = if T(v.spec.car) then clamp(nil, math.atan(j), -0.7, 0.7) else 0
      end
    end
  end
  E.settle = settle
  local function rest(self, l, m, r, a, k)
    local y = add(l, r) / 2
    return if m <= y then { y, (r - l) / (2 * a) } else { m, (clamp(nil, k, (r - m) / a, (m - l) / a)) }
  end
  support = function(self, v)
    local S_ = v.spec
    local P = G.physics
    local s = math.sin(v.heading)
    local c = math.cos(v.heading)
    local tp = math.tan(v.pitch)
    local tr = math.tan(v.roll)
    local A = S_.axle
    local W_ = S_.track
    local N = S_.nose
    local function at(_, a, b_, up)
      if up == nil then
        up = LIP
      end
      return P:groundAt(v.pos.x + s * a + c * b_, v.pos.z + c * a - s * b_, v.pos.y + a * tp + b_ * tr + up, 0.05, false)
    end
    local m = at(nil, 0, 0) - (if T(S_.car) then BELLY else 0.12)
    local f
    local b
    local side = { m, 0 }
    if T(W_) then
      local fl = at(nil, A, W_)
      local fr = at(nil, A, -W_)
      local bl = at(nil, -A, W_)
      local br = at(nil, -A, -W_)
      f = add(fl, fr) / 2
      b = add(bl, br) / 2
      side = rest(nil, add(fr, br) / 2, m, add(fl, bl) / 2, W_, tr)
    else
      f = at(nil, A, 0)
      b = at(nil, -A, 0)
    end
    f = math.max(f, add(b, (at(nil, N, 0, LIP * 2) - LIP - b) * 2 * A / ((N or nan) + A)))
    b = math.max(b, add(f, (at(nil, -N, 0, LIP * 2) - LIP - f) * 2 * A / ((N or nan) + A)))
    local long = rest(nil, b, m, f, A, tp)
    return math.max(long[1], side[1]), long[2], side[2]
  end
  E.support = support
  local function follow(self, v, dt)
    local y, k, j = support(nil, v)
    local S_ = v.spec
    local sp = v.speed
    local was = v.pitch
    local vy = v.vy - GRAVITY * (dt or nan)
    local yf = v.pos.y + vy * (dt or nan)
    local gap = yf - (y or nan)
    local ap = math.atan(k)
    local ar = if T(S_.car) then math.atan(j) else 0
    local land = 0
    if gap <= 0 then
      if (v.air or nan) > 0.1 then
        land = math.max(0, sp * math.sin(ap) - vy)
      end
      local up = v.pos.y + math.max(0, sp * math.sin(was)) * (dt or nan)
      v.pos.y = if (v.air or nan) > 0.1 or (y or nan) < up then y else damp(nil, up, y, 24, dt)
      v.air = 0
      v.pitch = damp(nil, v.pitch, ap, 18, dt)
      v.roll = damp(nil, v.roll, ar, 16, dt)
      v.vy = clamp(nil, sp * math.sin(v.pitch), -12, 9)
    else
      v.pos.y = yf
      v.vy = vy
      v.air += dt
      if gap < 0.22 then
        v.pitch = damp(nil, v.pitch, ap, 7, dt)
        v.roll = damp(nil, v.roll, ar, 7, dt)
      elseif math.abs(sp) > 1.5 then
        v.pitch = damp(nil, v.pitch, clamp(nil, math.atan2(vy, math.abs(sp)) * 0.75, -0.8, 0.8) * (if (sp or nan) < 0 then -1 else 1), 2, dt)
      end
    end
    v.gap = math.max(0, gap)
    v.turnP = v.turnP * 0.7 + (v.pitch - was) / math.max(dt, 0.001) * 0.3
    return land
  end
  E.follow = follow
  local function shape(self, S_)
    local c = S_.com
    local a = S_.axle
    local w = S_.track
    local t = S_.top - c
    if not T(S_.car) then
      return { { 0, -c, a }, { 0, -c, -a }, { 0.33, 1 - c, 0.42 }, { -0.33, 1 - c, 0.42 }, { 0.13, 0.78 - c, -0.6 }, { -0.13, 0.78 - c, -0.6 }, { 0.27, 0.3 - c, 0 }, { -0.27, 0.3 - c, 0 }, { 0, 0.95 - c, 0.55 } }
    end
    local h = S_.half * 0.96
    local n = S_.nose * 0.97
    local l = 0.55 - c
    local r = h * 0.8
    local r0, r1 = S_.roof[1], S_.roof[2]
    return { { w, -c, a }, { -w, -c, a }, { w, -c, -a }, { -w, -c, -a }, { h, l, n }, { -h, l, n }, { h, l, -n }, { -h, l, -n }, { r, t, r1 }, { -r, t, r1 }, { r, t, r0 }, { -r, t, r0 } }
  end
  local function facing(_, v, q)
    if q == nil then
      q = q1
    end
    return q:setFromEuler(e1:set(-v.pitch - v.rearing, v.heading, v.roll + v.lean))
  end
  local function loosen(self, v)
    if v.tum then
      return v.tum
    end
    local S_ = v.spec
    local b = Body.new(shape(nil, S_), { S_.half, S_.top / 2, S_.nose }, if T(S_.car) then { bounce = 0.22, grip = 0.62, free = 4 } else { bounce = 0.22, grip = 0.5, free = 0 })
    local K = v.knock
    local s = math.sin(v.heading)
    local c = math.cos(v.heading)
    if v.tip then
      b.q:copy(v.tip.q)
      b.p:copy(v.tip.p)
    else
      facing(nil, v, b.q)
      b.p:copy(v.pos):addScaledVector(v1:set(0, 1, 0):applyQuaternion(b.q), S_.com)
    end
    b.v:set(s * v.speed + (if K then K.x else 0), v.vy, c * v.speed + (if K then K.z else 0))
    b.w:set(-v.turnP, 0, 0):applyQuaternion(b.q)
    b.w.y += v.speed / S_.wheelbase * math.tan(v.steerAng) + (if K then K.w else 0)
    v.tum = b
    v.tumT = 0
    v.knock = nil
    v.ease = nil
    v.tip = nil
    v.air = 0
    v.rearing = 0
    v.up = false
    if not T(S_.car) and not ((v.fallen or nan) > 0) then
      v.fallen = 0.001
    end
    return b
  end
  E.loosen = loosen
  local function tumble(self, v, dt, hit)
    local b = v.tum
    local S_ = v.spec
    local P = G.physics
    v.tumT += dt
    b:step(dt, function(_, x, z, y) return P:groundAt(x, z, y + 0.45, 0.02, false) end)
    b:axis(0, 0, 1, v1)
    for _, k in { 1, -1, 0 } do
      local R_ = S_.r * 0.92
      local cx = b.p.x + v1.x * S_.len * k
      local cy = b.p.y + v1.y * S_.len * k
      local cz = b.p.z + v1.z * S_.len * k
      local c = { x = cx, z = cz }
      if not ((P:resolveCircle(c, R_, cy - 0.25, cy + 0.35, 2) or 0) ~= 0) then
        continue
      end
      b.p.x += c.x - cx
      b.p.z += c.z - cz
      local n = P.lastNormal
      local px = c.x - n.x * R_
      local pz = c.z - n.z * R_
      local rx = px - b.p.x
      local ry = cy - b.p.y
      local rz = pz - b.p.z
      local vx = b.v.x + b.w.y * rz - b.w.z * ry
      local vz = b.v.z + b.w.x * ry - b.w.y * rx
      local vn = vx * n.x + vz * n.z
      if vn >= -0.05 then
        continue
      end
      local t = v2:set(rx, ry, rz):cross(THREE.Vector3.new(n.x, 0, n.z))
      local kk = 1 + b:spin(t:clone()):cross(THREE.Vector3.new(rx, ry, rz)):dot(THREE.Vector3.new(n.x, 0, n.z))
      local j = -(if vn < -2 then 1.22 else 1) * vn / math.max(1, kk)
      R.dyn(b, "push", n.x * j, 0, n.z * j, px, cy, pz)
      if hit then
        hit(nil, n.x, n.z, -vn, n.collider)
      end
    end
    local g = P:groundAt(b.p.x, b.p.z, b.p.y + 0.3, 0.02, false)
    local l = hypot(v1.x, v1.z)
    local up = b.upright
    v.pos.x = b.p.x
    v.pos.z = b.p.z
    v.pos.y = damp(nil, v.pos.y, if (b.touching or 0) ~= 0 then g else math.max(g, b.p.y - S_.com), 18, dt)
    if l > 0.5 and ((up or nan) > 0.2 or not T(S_.car)) then
      v.heading = dampAngle(nil, v.heading, math.atan2(v1.x, v1.z), 14, dt)
    end
    v.speed = hypot(b.v.x, b.v.z)
    if T(S_.car) and (v.tumT or nan) > 0.12 and (b.wheels or nan) > 2 and math.abs(v1.y) < 0.85 then
      local left = b:axis(1, 0, 0, v2).y
      local w = b.w
      local yaw = w.y
      if (up or nan) > 0.62 and math.abs(left) < 0.6 and hypot(w.x, w.z) < 1.5 and math.abs(b.jolt) < 5 then
        local h = math.atan2(v1.x, v1.z)
        local s = math.sin(h)
        local c = math.cos(h)
        local along = b.v.x * s + b.v.z * c
        local K = { x = b.v.x - along * s, z = b.v.z - along * c, w = clamp(nil, yaw, -3, 3) }
        ease(nil, v, 0.12)
        v.heading = h
        v.pitch = math.asin(clamp(nil, v1.y, -1, 1))
        v.roll = math.asin(clamp(nil, left / math.max(0.3, math.cos(v.pitch)), -1, 1))
        v.speed = along
        v.vy = b.v.y
        v.air = 0
        v.pos.y = b.p.y - S_.com * R.num(up)
        v.knock = if hypot(K.x, K.z) > 0.25 or math.abs(K.w) > 0.15 then K else nil
        v.tum = nil
        return true
      end
    end
    if (b.still or nan) < 0.3 and (v.tumT or nan) < 9 then
      return false
    end
    v.speed = 0
    v.knock = nil
    v.vy = 0
    v.pos.y = g
    v.steerAng = 0
    if T(S_.car) and (up or nan) < 0.8 then
      v.tip = { q = b.q:clone(), p = b.p:clone(), t = 0 }
      v.tum = nil
      return true
    end
    ease(nil, v, 0.3)
    if not T(S_.car) then
      local left = b:axis(1, 0, 0, v2).y
      v.fallSide = if (left or nan) < 0 then -1 else 1
      v.fallen = 1
      v.lean = R.num(v.fallSide) * 1.36
    end
    if l > 0.2 then
      v.heading = math.atan2(v1.x, v1.z)
    end
    v.tum = nil
    settle(nil, v)
    return true
  end
  E.tumble = tumble
  ease = function(self, v, dur, hop)
    if hop == nil then
      hop = 0
    end
    v.ease = { q = v.group.quaternion:clone(), p = v.group.position:clone(), t = 0, dur = dur, hop = hop }
  end
  local function right(self, v, dur)
    if dur == nil then
      dur = 0.85
    end
    local T_ = v.tip or v.tum
    if not T_ then
      return
    end
    v1:set(0, 0, 1):applyQuaternion(T_.q)
    if hypot(v1.x, v1.z) > 0.25 then
      v.heading = math.atan2(v1.x, v1.z)
    end
    local h = v.heading
    calm(nil, v)
    v.heading = h
    v.pos.y = G.physics:groundAt(v.pos.x, v.pos.z, v.pos.y + 0.5, 0.05, false)
    settle(nil, v)
    if (dur and dur ~= 0) then
      ease(nil, v, dur, 0.55)
    end
  end
  E.right = right
  local function pose(self, v, dt)
    local g = v.group
    local S_ = v.spec
    local T_ = v.tum or v.tip
    if T_ then
      g.quaternion:copy(T_.q)
      g.position:copy(T_.p):addScaledVector(v1:copy(UP):applyQuaternion(T_.q), -S_.com)
    else
      if T(S_.car) and (dt and dt ~= 0) then
        local a = clamp(nil, (v.speed - v.lastSp) / (dt or nan), -16, 10)
        v.lastSp = v.speed
        v.sway = damp(nil, v.sway, if (v.air or nan) > 0.1 then 0 else a * (-0.0045), 6, dt)
        v.rollOut = damp(nil, v.rollOut, if (v.air or nan) > 0.1 then 0 else clamp(nil, v.speed * v.speed / S_.wheelbase * math.tan(v.steerAng) * 0.0045, -0.055, 0.055), 6, dt)
      end
      v.dip = if (v.dip or 0) ~= 0 then damp(nil, v.dip, 0, 7, if (dt or 0) ~= 0 then dt else 0) else 0
      if (v.rearing or 0) ~= 0 and v.driver ~= G.player then
        v.rearing = damp(nil, v.rearing, 0, 7.5, if (dt or 0) ~= 0 then dt else 0)
      end
      g.quaternion:setFromEuler(e1:set(-v.pitch + R.num(v.sway) - v.rearing, v.heading, v.roll + v.lean + v.rollOut))
      g.position:copy(v.pos)
      g.position.y += 0.12 * v.fallen - v.dip
      if (v.rearing or 0) ~= 0 then
        local s = math.sin(v.rearing)
        local c = 1 - math.cos(v.rearing)
        local back = S_.wheelR * s - S_.axle * c
        g.position.y += S_.axle * s + S_.wheelR * c
        g.position.x += math.sin(v.heading) * back
        g.position.z += math.cos(v.heading) * back
      end
    end
    local E_ = v.ease
    if E_ then
      E_.t += if (dt or 0) ~= 0 then dt else 0
      local k = smooth(nil, E_.t / E_.dur)
      if (E_.t or nan) >= (E_.dur or nan) then
        v.ease = nil
      else
        g.quaternion:copy(q2:copy(E_.q):slerp(g.quaternion, k))
        g.position:copy(v1:copy(E_.p):lerp(g.position, k))
        g.position.y += E_.hop * math.sin(math.pi * k)
      end
    end
  end
  E.pose = pose
  local function place(self, v, x, y, z, out, k)
    if k == nil then
      k = 1
    end
    local g = v.group
    local c = math.cos(v.heading)
    local s = math.sin(v.heading)
    out:set(x, y, z):applyQuaternion(g.quaternion):add(g.position)
    if k < 1 then
      out:lerp(v1:set(v.pos.x + x * c + z * s, add(v.pos.y, y), v.pos.z - x * s + z * c), 1 - k)
    end
    return out
  end
  E.place = place
  local function tilt(self, v, k, lean)
    if k == nil then
      k = 1
    end
    if lean == nil then
      lean = 1
    end
    if v.tum or v.tip or v.ease then
      q1:copy(v.group.quaternion)
    else
      q1:setFromEuler(e1:set(-v.pitch + R.num(v.sway) * lean, v.heading, v.roll + (v.lean + v.rollOut) * lean))
    end
    q1:multiply(q2:setFromAxisAngle(UP, -v.heading))
    return if k < 1 then q1:slerp(q2:identity(), 1 - k) else q1
  end
  E.tilt = tilt
end
