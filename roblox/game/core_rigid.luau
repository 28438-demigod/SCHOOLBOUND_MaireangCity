-- Made from the web game's src/core/rigid.js by roblox/tools/build.mjs. Change that file, not this one.
--!nocheck
--!nolint
return function(R, M, W)
local E = M["core/rigid"]
local len, ix, T, S, add, iter, nan = R.len, R.ix, R.T, R.S, R.add, R.iter, 0 / 0
local function round(x) return math.floor(x + 0.5) end
local function trunc(x) return x < 0 and math.ceil(x) or math.floor(x) end
local function hypot(a, b) return math.sqrt(a * a + b * b) end
local random = R.random
  local THREE = M["lib/three"]
  local GRAVITY = 14
  E.GRAVITY = GRAVITY
  local UP = THREE.Vector3.new(0, 1, 0)
  local r1 = THREE.Vector3.new()
  local r2 = THREE.Vector3.new()
  local n1 = THREE.Vector3.new()
  local f1 = THREE.Vector3.new()
  local vr = THREE.Vector3.new()
  local tq = THREE.Vector3.new()
  local dq = THREE.Quaternion.new()
  local iq = THREE.Quaternion.new()
  local Body = R.class("Body")
  Body.constructor = function(self, pts, half, _p1)
    local _t2 = _p1
    if _t2 == nil then
      _t2 = {}
    end
    local bounce = _t2.bounce
    if bounce == nil then
      bounce = 0.25
    end
    local grip = _t2.grip
    if grip == nil then
      grip = 0.55
    end
    local free = _t2.free
    if free == nil then
      free = 0
    end
    self.p = THREE.Vector3.new()
    self.q = THREE.Quaternion.new()
    self.v = THREE.Vector3.new()
    self.w = THREE.Vector3.new()
    self.pts = R.dyn(pts, "map", function(_, a) return THREE.Vector3.new(R.unpack(a)) end)
    local x, y, z = half[1], half[2], half[3]
    self.inv = THREE.Vector3.new(3 / (y * y + z * z), 3 / (x * x + z * z), 3 / (x * x + y * y))
    self.bounce = bounce
    self.grip = grip
    self.free = free
    self.touching = 0
    self.wheels = 0
    self.still = 0
    self.jolt = 0
  end
  Body.spin = function(self, t) return t:applyQuaternion(iq:copy(self.q):conjugate()):multiply(self.inv):applyQuaternion(self.q) end
  Body.push = function(self, dx, dy, dz, px, py, pz, turn)
    if px == nil then
      px = self.p.x
    end
    if py == nil then
      py = self.p.y
    end
    if pz == nil then
      pz = self.p.z
    end
    if turn == nil then
      turn = 1
    end
    self.v.x += dx
    self.v.y += dy
    self.v.z += dz
    self.still = 0
    self.w:addScaledVector(self:spin(tq:set(px - self.p.x, py - self.p.y, pz - self.p.z):cross(vr:set(dx, dy, dz))), turn)
    local l = self.w:length()
    if (l or nan) > 14 then
      self.w:multiplyScalar(14 / l)
    end
  end
  Body.axis = function(self, x, y, z, out)
    if out == nil then
      out = THREE.Vector3.new()
    end
    return out:set(x, y, z):applyQuaternion(self.q)
  end
  Body.step = function(self, dt, ground)
    local N = math.max(1, math.ceil(dt * 120))
    local h = dt / N
    self.jolt = 0
    do
      for s = 0, math.ceil(N) - 1 do
        self.v.y -= GRAVITY * h
        self.p:addScaledVector(self.v, h)
        local w = self.w
        local q = self.q
        dq:set(w.x * h * 0.5, w.y * h * 0.5, w.z * h * 0.5, 0):multiply(q)
        R.normalize(q:set(q.x + dq.x, q.y + dq.y, q.z + dq.z, q.w + dq.w))
        w:multiplyScalar(math.exp(-0.35 * h))
        local deep = 0
        local touch = 0
        local wheels = 0
        local rolls = (self.free or nan) > 0 and (self.upright or nan) > 0.4
        do
          for i = 0, len(self.pts) - 1 do
            local a = self.pts[i + 1]
            r1:copy(a):applyQuaternion(q)
            local x = self.p.x + r1.x
            local y = self.p.y + r1.y
            local z = self.p.z + r1.z
            local g = ground(nil, x, z, y)
            local pen = g - y
            if pen < -0.01 then
              continue
            end
            touch += 1
            if i < (self.free or nan) then
              wheels += 1
            end
            if pen > deep then
              deep = pen
            end
            local gx = ground(nil, x + 0.25, z, y) - ground(nil, x - 0.25, z, y)
            local gz = ground(nil, x, z + 0.25, y) - ground(nil, x, z - 0.25, y)
            R.normalize(n1:set(if math.abs(gx) < 0.6 then -gx * 2 else 0, 1, if math.abs(gz) < 0.6 then -gz * 2 else 0))
            vr:copy(w):cross(r1):add(self.v)
            local vn = vr:dot(n1)
            if (vn or nan) >= 0 then
              continue
            end
            r2:copy(r1)
            local k = 1 + self:spin(tq:copy(r2):cross(n1)):cross(r2):dot(n1)
            local jn = -(1 + (if (vn or nan) < -1.6 then self.bounce else 0)) * vn / k
            if -vn > (self.jolt or nan) then
              self.jolt = -vn
            end
            self:add(n1, jn, r2)
            vr:copy(w):cross(r2):add(self.v):addScaledVector(n1, -vr:dot(n1))
            if rolls and i < (self.free or nan) then
              f1:set(0, 0, 1):applyQuaternion(q)
              vr:addScaledVector(f1, -0.97 * vr:dot(f1))
            end
            local vt = vr:length()
            if (vt or nan) > 0.0001 then
              vr:divideScalar(vt)
              local kt = 1 + self:spin(tq:copy(r2):cross(vr)):cross(r2):dot(vr)
              self:add(vr, -math.min(R.num(self.grip) * jn, vt / kt), r2)
            end
          end
        end
        if deep > 0.004 then
          self.p.y += math.min(0.12, deep * 0.45)
        end
        if touch > 2 then
          w:multiplyScalar(math.exp(-1.6 * h))
          if not rolls then
            self.v:multiplyScalar(math.exp(-0.5 * h))
          end
          if self.v:lengthSq() < 0.05 then
            w:multiplyScalar(math.exp(-5 * h))
          end
        end
        self.touching = touch
        self.wheels = wheels
      end
    end
    self.still = if (self.touching or 0) ~= 0 and self.v:lengthSq() < 0.12 and self.w:lengthSq() < 0.16 then add(self.still, dt) else 0
  end
  Body.add = function(self, dir, j, at)
    self.v:addScaledVector(dir, j)
    self.w:add(self:spin(tq:copy(at):cross(dir):multiplyScalar(j)))
  end
  Body.get_upright = function(self) return f1:copy(UP):applyQuaternion(self.q).y end
  R.getters(Body, { "upright" })
  E.Body = Body
end
