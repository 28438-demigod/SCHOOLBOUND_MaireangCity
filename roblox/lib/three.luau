--!nocheck
-- The part of three.js that the game uses. Both have x to the right, y up and look along -z, so places and
-- turns need no conversion, only a scale (render.luau). A geometry here is a list of simple shapes, which
-- become Parts: { k = "box" | "cyl" | "ball" | "wedge", s = size in metres, c = CFrame in metres, col = colour }.
-- A cylinder's length runs along its x, as a Roblox cylinder's does; a wedge is Roblox's wedge.
return function(R, M, W)
local E = M["lib/three"]
local CFrame, V3 = W.CFrame, W.Vector3
local sqrt, sin, cos, atan2, abs, max, min, pi = math.sqrt, math.sin, math.cos, math.atan2, math.abs, math.max, math.min, math.pi
E.DoubleSide, E.FrontSide, E.BackSide, E.AdditiveBlending, E.NormalBlending, E.SRGBColorSpace, E.PCFShadowMap = 2, 0, 1, 2, 1, "srgb", 1

-- ------------------------------------------------------------ vectors --
local V = R.class("Vector3") E.Vector3 = V
V.isVector3 = true
V.new = function(x, y, z) return setmetatable({ x = x or 0, y = y or 0, z = z or 0 }, V) end
function V:set(x, y, z) self.x, self.y, self.z = x, y, z return self end
function V:setScalar(s) self.x, self.y, self.z = s, s, s return self end
function V:copy(v) self.x, self.y, self.z = v.x, v.y, v.z return self end
function V:clone() return V.new(self.x, self.y, self.z) end
function V:add(v) self.x += v.x self.y += v.y self.z += v.z return self end
function V:sub(v) self.x -= v.x self.y -= v.y self.z -= v.z return self end
function V:addVectors(a, b) self.x, self.y, self.z = a.x + b.x, a.y + b.y, a.z + b.z return self end
function V:subVectors(a, b) self.x, self.y, self.z = a.x - b.x, a.y - b.y, a.z - b.z return self end
function V:addScaledVector(v, s) self.x += v.x * s self.y += v.y * s self.z += v.z * s return self end
function V:multiplyScalar(s) self.x *= s self.y *= s self.z *= s return self end
function V:divideScalar(s) return self:multiplyScalar(1 / s) end
function V:multiply(v) self.x *= v.x self.y *= v.y self.z *= v.z return self end
function V:dot(v) return self.x * v.x + self.y * v.y + self.z * v.z end
function V:cross(v) return self:crossVectors(self, v) end
function V:crossVectors(a, b) local ax, ay, az, bx, by, bz = a.x, a.y, a.z, b.x, b.y, b.z self.x, self.y, self.z = ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx return self end
function V:lengthSq() return self.x * self.x + self.y * self.y + self.z * self.z end
function V:length() return sqrt(self.x * self.x + self.y * self.y + self.z * self.z) end
function V:normalize() local l = self:length() return self:multiplyScalar(1 / (if l == 0 then 1 else l)) end
function V:setLength(l) return self:normalize():multiplyScalar(l) end
function V:negate() return self:multiplyScalar(-1) end
function V:distanceToSquared(v) local x, y, z = self.x - v.x, self.y - v.y, self.z - v.z return x * x + y * y + z * z end
function V:distanceTo(v) local x, y, z = self.x - v.x, self.y - v.y, self.z - v.z return sqrt(x * x + y * y + z * z) end
function V:lerp(v, t) self.x += (v.x - self.x) * t self.y += (v.y - self.y) * t self.z += (v.z - self.z) * t return self end
function V:lerpVectors(a, b, t) self.x, self.y, self.z = a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, a.z + (b.z - a.z) * t return self end
function V:toArray(a, o) if a then o = o or 0 a[o + 1], a[o + 2], a[o + 3] = self.x, self.y, self.z return a end return { self.x, self.y, self.z } end
function V:fromArray(a, o) o = o or 0 self.x, self.y, self.z = a[o + 1], a[o + 2], a[o + 3] return self end
function V:applyQuaternion(q)
  if q.obj then q:sync() end
  local vx, vy, vz, qx, qy, qz, qw = self.x, self.y, self.z, q.x, q.y, q.z, q.w
  local tx, ty, tz = 2 * (qy * vz - qz * vy), 2 * (qz * vx - qx * vz), 2 * (qx * vy - qy * vx)
  self.x, self.y, self.z = vx + qw * tx + qy * tz - qz * ty, vy + qw * ty + qz * tx - qx * tz, vz + qw * tz + qx * ty - qy * tx
  return self
end
function V:applyMatrix4(m) local p = m.cf * V3.new(self.x, self.y, self.z) self.x, self.y, self.z = p.X, p.Y, p.Z return self end
function V:setFromMatrixPosition(m) local p = m.cf.Position self.x, self.y, self.z = p.X, p.Y, p.Z return self end
-- where it is on the screen: -1 … 1 across and up, z > 1 behind the camera
function V:project(cam) cam:view() local p = cam._cf:Inverse() * V3.new(self.x, self.y, self.z) local d = -p.Z if d <= 0.001 then self.x, self.y, self.z = 0, 0, 2 return self end local f = 1 / math.tan(math.rad(cam.fov) / 2) self.x, self.y, self.z = p.X * f / cam.aspect / d, p.Y * f / d, 0.5 return self end
local V2 = R.class("Vector2") E.Vector2 = V2
V2.new = function(x, y) return setmetatable({ x = x or 0, y = y or 0 }, V2) end
function V2:set(x, y) self.x, self.y = x, y return self end
function V2:clone() return V2.new(self.x, self.y) end

-- --------------------------------------------------------- quaternions --
local Q = R.class("Quaternion") E.Quaternion = Q
Q.new = function(x, y, z, w) return setmetatable({ x = x or 0, y = y or 0, z = z or 0, w = w or 1 }, Q) end
local function eulerQ(q, x, y, z, order)
  local c1, c2, c3, s1, s2, s3 = cos(x / 2), cos(y / 2), cos(z / 2), sin(x / 2), sin(y / 2), sin(z / 2)
  if order == "YXZ" then q.x, q.y, q.z, q.w = s1 * c2 * c3 + c1 * s2 * s3, c1 * s2 * c3 - s1 * c2 * s3, c1 * c2 * s3 - s1 * s2 * c3, c1 * c2 * c3 + s1 * s2 * s3
  else q.x, q.y, q.z, q.w = s1 * c2 * c3 + c1 * s2 * s3, c1 * s2 * c3 - s1 * c2 * s3, c1 * c2 * s3 + s1 * s2 * c3, c1 * c2 * c3 - s1 * s2 * s3 end
  return q
end
-- An object's own quaternion and its Euler angles are two ways to the same thing: whichever was written last holds.
function Q:sync() local r = self.obj.rotation if self.ex ~= r.x or self.ey ~= r.y or self.ez ~= r.z then eulerQ(self, r.x, r.y, r.z, r.order) self.ex, self.ey, self.ez = r.x, r.y, r.z self.own = false end return self end
local function wrote(q) if q.obj then local r = q.obj.rotation q.ex, q.ey, q.ez, q.own = r.x, r.y, r.z, true end return q end
function Q:set(x, y, z, w) self.x, self.y, self.z, self.w = x, y, z, w return wrote(self) end
function Q:copy(q) if q.obj then q:sync() end self.x, self.y, self.z, self.w = q.x, q.y, q.z, q.w return wrote(self) end
function Q:clone() if self.obj then self:sync() end return Q.new(self.x, self.y, self.z, self.w) end
function Q:identity() return self:set(0, 0, 0, 1) end
function Q:setFromAxisAngle(a, t) local s = sin(t / 2) return self:set(a.x * s, a.y * s, a.z * s, cos(t / 2)) end
function Q:setFromEuler(e) return wrote(eulerQ(self, e.x, e.y, e.z, e.order)) end
function Q:setFromUnitVectors(a, b) local r = a:dot(b) + 1 if r < 1e-8 then if abs(a.x) > abs(a.z) then self:set(-a.y, a.x, 0, 0) else self:set(0, -a.z, a.y, 0) end else self:set(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x, r) end return self:normalize() end
function Q:normalize() local l = sqrt(self.x ^ 2 + self.y ^ 2 + self.z ^ 2 + self.w ^ 2) if l == 0 then return self:set(0, 0, 0, 1) end return self:set(self.x / l, self.y / l, self.z / l, self.w / l) end
function Q:conjugate() if self.obj then self:sync() end return self:set(-self.x, -self.y, -self.z, self.w) end
Q.invert = Q.conjugate
local function mul(o, a, b) local ax, ay, az, aw, bx, by, bz, bw = a.x, a.y, a.z, a.w, b.x, b.y, b.z, b.w return o:set(ax * bw + aw * bx + ay * bz - az * by, ay * bw + aw * by + az * bx - ax * bz, az * bw + aw * bz + ax * by - ay * bx, aw * bw - ax * bx - ay * by - az * bz) end
function Q:multiplyQuaternions(a, b) return mul(self, a, b) end
function Q:multiply(q) if self.obj then self:sync() end if q.obj then q:sync() end return mul(self, self, q) end
function Q:premultiply(q) if self.obj then self:sync() end if q.obj then q:sync() end return mul(self, q, self) end
function Q:slerp(q, t)
  if self.obj then self:sync() end if q.obj then q:sync() end
  if t <= 0 then return self elseif t >= 1 then return self:copy(q) end
  local x, y, z, w = q.x, q.y, q.z, q.w local d = self.x * x + self.y * y + self.z * z + self.w * w if d < 0 then x, y, z, w, d = -x, -y, -z, -w, -d end
  local a, b if d > 0.9995 then a, b = 1 - t, t else local th = math.acos(d) local s = sin(th) a, b = sin((1 - t) * th) / s, sin(t * th) / s end
  self:set(self.x * a + x * b, self.y * a + y * b, self.z * a + z * b, self.w * a + w * b) return self:normalize()
end
local Eu = R.class("Euler") E.Euler = Eu
Eu.new = function(x, y, z, o) return setmetatable({ x = x or 0, y = y or 0, z = z or 0, order = o or "XYZ" }, Eu) end
-- (written again with the same angles, it still counts as written: `quat`, the object's quaternion, starts afresh from it)
function Eu:set(x, y, z, o) self.x, self.y, self.z = x, y, z if o then self.order = o end local q = self.quat if q then q.ex = nil end return self end
function Eu:copy(e) return self:set(e.x, e.y, e.z, e.order) end
function Eu:clone() return Eu.new(self.x, self.y, self.z, self.order) end
local function quatCF(x, y, z, q) return CFrame.new(x, y, z, q.x, q.y, q.z, q.w) end
E.quatCF = quatCF

-- (a matrix: place and turn as a CFrame, and the scale by itself)
local M4 = R.class("Matrix4") E.Matrix4 = M4
M4.new = function() return setmetatable({ cf = CFrame.new(), sx = 1, sy = 1, sz = 1 }, M4) end
function M4:compose(p, q, s) if q.obj then q:sync() end self.cf = quatCF(p.x, p.y, p.z, q) self.sx, self.sy, self.sz = s.x, s.y, s.z return self end
function M4:copy(m) self.cf, self.sx, self.sy, self.sz = m.cf, m.sx, m.sy, m.sz return self end
function M4:clone() return M4.new():copy(self) end

-- -------------------------------------------------------------- colour --
local Col = R.class("Color") E.Color = Col
local NAMES = { white = 0xffffff, black = 0, red = 0xff0000 }
Col.new = function(c, g, b) return setmetatable({ r = 1, g = 1, b = 1 }, Col):set(c, g, b) end
function Col:setHex(h) self.r, self.g, self.b = (h // 65536) % 256 / 255, (h // 256) % 256 / 255, h % 256 / 255 return self end
function Col:set(c, g, b)
  if g then self.r, self.g, self.b = c, g, b elseif type(c) == "number" then self:setHex(c) elseif type(c) == "table" then self.r, self.g, self.b = c.r, c.g, c.b
  elseif type(c) == "string" then
    local h = string.match(c, "^#(%x+)$")
    if h then if #h == 3 then h = string.gsub(h, ".", "%0%0") end self:setHex(tonumber(string.sub(h, 1, 6), 16)) else local r, gg, bb = string.match(c, "^rgba?%(%s*([%d.]+)%s*,%s*([%d.]+)%s*,%s*([%d.]+)") if r then self.r, self.g, self.b = tonumber(r) / 255, tonumber(gg) / 255, tonumber(bb) / 255 else self:setHex(NAMES[c] or 0xffffff) end end
  end
  return self
end
function Col:copy(c) self.r, self.g, self.b = c.r, c.g, c.b return self end
function Col:clone() return Col.new(self) end
function Col:lerp(c, t) self.r += (c.r - self.r) * t self.g += (c.g - self.g) * t self.b += (c.b - self.b) * t return self end
function Col:multiplyScalar(s) self.r *= s self.g *= s self.b *= s return self end
function Col:getHSL(o) local r, g, b = self.r, self.g, self.b local hi, lo = max(r, g, b), min(r, g, b) local l, d = (hi + lo) / 2, hi - lo o.l = l o.s = if d == 0 then 0 else d / (1 - abs(2 * l - 1)) o.h = if d == 0 then 0 elseif hi == r then ((g - b) / d % 6) / 6 elseif hi == g then ((b - r) / d + 2) / 6 else ((r - g) / d + 4) / 6 return o end
function Col:toArray(a, o) a, o = a or {}, o or 0 a[o + 1], a[o + 2], a[o + 3] = self.r, self.g, self.b return a end
function Col:getHex() return math.round(self.r * 255) * 65536 + math.round(self.g * 255) * 256 + math.round(self.b * 255) end
function Col:getHexString() return string.format("%02x%02x%02x", math.round(self.r * 255), math.round(self.g * 255), math.round(self.b * 255)) end

-- ---------------------------------------------------------- geometries --
local BA = R.class("BufferAttribute") E.BufferAttribute = BA E.Float32BufferAttribute = BA
BA.new = function(a, n) return setmetatable({ array = if type(a) == "number" then table.create(a, 0) else a, itemSize = n, count = (if type(a) == "number" then a else #a) / n }, BA) end
function BA:getX(i) return self.array[i * self.itemSize + 1] end
function BA:getY(i) return self.array[i * self.itemSize + 2] end
function BA:getZ(i) return self.array[i * self.itemSize + 3] end
function BA:setXYZ(i, x, y, z) local a, k = self.array, i * self.itemSize a[k + 1], a[k + 2], a[k + 3] = x, y, z return self end
function BA:setXY(i, x, y) local a, k = self.array, i * self.itemSize a[k + 1], a[k + 2] = x, y return self end
function BA:getComponent(i, c) return self.array[i * self.itemSize + c + 1] end
-- (the shapes have no corners of their own: one stands for all, looking up)
local UPWARD = { count = 1, getX = function() return 0 end, getY = function() return 1 end, getZ = function() return 0 end }
local ONE = { count = 1, getX = function() return 0 end, getY = function() return 0 end, getZ = function() return 0 end, setX = function() end, setY = function() end, setZ = function() end }

local Geo = R.class("BufferGeometry") E.BufferGeometry = Geo
local prim
local function geo(prims) return setmetatable({ prims = prims, attributes = { position = ONE, normal = UPWARD } }, Geo) end
Geo.new = function() return geo({}) end
E.geo = geo
prim = function(k, sx, sy, sz, c, col) return { k = k, sx = sx, sy = sy, sz = sz, c = c or CFrame.new(), col = col } end
E.prim = prim
function Geo:toNonIndexed() return self end
function Geo:deleteAttribute() return self end
function Geo:clone() local p = {} for i, q in self.prims do p[i] = table.clone(q) end return geo(p) end
function Geo:dispose() self.dead = true end
function Geo:computeVertexNormals() -- (a loose sheet of triangles: one thin round plate as large as it is)
  local a = self.raw and self.raw.array if not a or #self.prims > 0 or #a < 9 then return end
  local lo, hi = { a[1], a[2], a[3] }, { a[1], a[2], a[3] } for i = 1, #a do local k = (i - 1) % 3 + 1 lo[k] = min(lo[k], a[i]) hi[k] = max(hi[k], a[i]) end
  self.prims = { prim("ball", max(hi[1] - lo[1], 0.004), max(hi[2] - lo[2], 0.004), max(hi[3] - lo[3], 0.004), CFrame.new((lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2, (lo[3] + hi[3]) / 2)) }
end
function Geo:computeBoundingSphere()
  local n, x, y, z, r = #self.prims, 0, 0, 0, 0 for _, p in self.prims do local q = p.c.Position x += q.X / n y += q.Y / n z += q.Z / n end
  for _, p in self.prims do local q = p.c.Position r = max(r, sqrt((q.X - x) ^ 2 + (q.Y - y) ^ 2 + (q.Z - z) ^ 2) + max(p.sx, p.sy, p.sz) / 2) end
  self.boundingSphere = { center = V.new(x, y, z), radius = r }
end
function Geo:computeBoundingBox() end
function Geo:setIndex(i) self.idx = i return self end
function Geo:setAttribute(name, a)
  self.attributes[name] = a
  if name == "color" then local c = Col.new(a.array[1], a.array[2], a.array[3]) for _, p in self.prims do p.col = c end
  elseif name == "position" then self.raw = a end
  return self
end
function Geo:move(cf) for _, p in self.prims do p.c = cf * p.c end return self end
function Geo:translate(x, y, z) return self:move(CFrame.new(x, y, z)) end
function Geo:rotateX(a) return self:move(CFrame.Angles(a, 0, 0)) end
function Geo:rotateY(a) return self:move(CFrame.Angles(0, a, 0)) end
function Geo:rotateZ(a) return self:move(CFrame.Angles(0, 0, a)) end
function Geo:applyQuaternion(q) return self:move(quatCF(0, 0, 0, q)) end
function Geo:applyMatrix4(m) self:scale(m.sx, m.sy, m.sz) return self:move(m.cf) end
-- (each shape's own axes take the scale of the axis they lie nearest to)
function Geo:scale(x, y, z)
  for _, p in self.prims do
    local c = p.c local r, u, b = c.XVector, c.YVector, c.ZVector
    p.sx *= sqrt((r.X * x) ^ 2 + (r.Y * y) ^ 2 + (r.Z * z) ^ 2) p.sy *= sqrt((u.X * x) ^ 2 + (u.Y * y) ^ 2 + (u.Z * z) ^ 2) p.sz *= sqrt((b.X * x) ^ 2 + (b.Y * y) ^ 2 + (b.Z * z) ^ 2)
    local q = c.Position p.c = CFrame.new(q.X * x, q.Y * y, q.Z * z) * c.Rotation
  end
  return self
end
local along = CFrame.Angles(0, 0, pi / 2) -- (a cylinder standing up)
local function shape(name, f) local C = R.class(name, Geo) C.new = function(...) return geo(f(...)) end E[name] = C end
shape("BoxGeometry", function(x, y, z) return { prim("box", x or 1, y or 1, z or 1) } end)
shape("RoundedBoxGeometry", function(x, y, z) return { prim("box", x or 1, y or 1, z or 1) } end)
shape("CylinderGeometry", function(r1, r0, h, n, _, open, t0, tl) if open and tl and tl < 6 then local o, k, r = {}, 7, (r1 + r0) / 2 for i = 0, k - 1 do local t = t0 + (i + 0.5) / k * tl table.insert(o, prim("box", 2 * r * math.tan(tl / k / 2) + 0.004, h, 0.006, CFrame.Angles(0, t, 0) * CFrame.new(0, 0, r))) end return o end local r = max(r1, r0) if min(r1, r0) < r * 0.45 and h > r * 0.5 then local a, b = (r0 * 3 + r1) / 4, (r0 + r1 * 3) / 4 return { prim("cyl", h / 2, a * 2, a * 2, CFrame.new(0, -h / 4, 0) * along), prim("cyl", h / 2, b * 2, b * 2, CFrame.new(0, h / 4, 0) * along) } end r = (r1 + r0) / 2 return { prim("cyl", h, r * 2, r * 2, along) } end)
shape("ConeGeometry", function(r, h) return { prim("cyl", h / 2, r * 1.5, r * 1.5, CFrame.new(0, -h / 4, 0) * along), prim("cyl", h / 2, r * 0.5, r * 0.5, CFrame.new(0, h / 4, 0) * along) } end)
shape("SphereGeometry", function(r) return { prim("ball", r * 2, r * 2, r * 2) } end)
shape("IcosahedronGeometry", function(r) return { prim("ball", r * 2, r * 2, r * 2) } end)
shape("PlaneGeometry", function(w, h) return { prim("plane", w, h, 0.012) } end)
shape("CircleGeometry", function(r) return { prim("cyl", 0.012, r * 2, r * 2, CFrame.Angles(0, pi / 2, 0)) } end)
shape("TorusGeometry", function(r, t, _, n) -- (short bars round a circle)
  n = if t < 0.02 then 12 else 14 local o, l = {}, 2 * r * math.tan(pi / n) + t * 0.5
  for i = 0, n - 1 do local a = i / n * 2 * pi table.insert(o, prim("box", l, t * 2, t * 2, CFrame.Angles(0, 0, a) * CFrame.new(0, r, 0))) end return o
end)
shape("RingGeometry", function(r0, r1) local o, n, r = {}, 18, (r0 + r1) / 2 local l = 2 * r1 * math.tan(pi / n) for i = 0, n - 1 do local a = i / n * 2 * pi table.insert(o, prim("box", l, r1 - r0, 0.014, CFrame.Angles(0, 0, a) * CFrame.new(0, r, 0))) end return o end)
shape("LatheGeometry", function(pts, _, t0, tl)
  if tl and tl < 6 then -- (part of a ring, such as a mudguard: flat pieces round it)
    local r, y0, y1 = 0, 1e9, -1e9 for _, q in pts do r = max(r, q.x) y0 = min(y0, q.y) y1 = max(y1, q.y) end
    local o, k = {}, max(3, math.ceil(tl / 0.35)) for i = 0, k - 1 do table.insert(o, prim("box", 2 * r * math.tan(tl / k / 2) + 0.004, y1 - y0, 0.012, CFrame.Angles(0, t0 + (i + 0.5) / k * tl, 0) * CFrame.new(0, (y0 + y1) / 2, r - 0.006))) end return o
  end
  local o = {} for i = 1, #pts - 1 do local a, b = pts[i], pts[i + 1] local h, r = abs(b.y - a.y), (a.x + b.x) / 2 if h > 0.004 and r > 0.004 then table.insert(o, prim("cyl", h, r * 2, r * 2, CFrame.new(0, (a.y + b.y) / 2, 0) * along)) end end return o end)

-- A flat shape drawn out: cut in triangles, each of them two wedges back to back.
local Shape = R.class("Shape") E.Shape = Shape
Shape.new = function(pts) local s = setmetatable({ pts = {} }, Shape) if pts then for _, p in pts do table.insert(s.pts, { p.x, p.y }) end end return s end
function Shape:moveTo(x, y) self.pts = { { x, y } } return self end
function Shape:lineTo(x, y) table.insert(self.pts, { x, y }) return self end
function Shape:quadraticCurveTo(cx, cy, x, y) local a = self.pts[#self.pts] for i = 1, 4 do local t = i / 4 table.insert(self.pts, { (1 - t) ^ 2 * a[1] + 2 * t * (1 - t) * cx + t * t * x, (1 - t) ^ 2 * a[2] + 2 * t * (1 - t) * cy + t * t * y }) end return self end
function Shape:closePath() return self end
local function area2(a, b, c) return (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]) end
local function triangles(pts)
  local p, out, s = {}, {}, 0
  for i, q in pts do local n = pts[i % #pts + 1] if abs(q[1] - n[1]) + abs(q[2] - n[2]) > 1e-6 then table.insert(p, q) end end
  for i, q in p do local n = p[i % #p + 1] s += q[1] * n[2] - n[1] * q[2] end if s < 0 then R.reverse(p) end
  local guard = 0
  while #p > 3 and guard < 400 do
    guard += 1 local cut, bestA = nil, -1
    for i = 1, #p do
      local a, b, c = p[(i - 2) % #p + 1], p[i], p[i % #p + 1] local ar = area2(a, b, c)
      if ar > 1e-9 then local ok = true for _, q in p do if q ~= a and q ~= b and q ~= c and area2(a, b, q) >= 0 and area2(b, c, q) >= 0 and area2(c, a, q) >= 0 then ok = false break end end if ok and ar > bestA then cut, bestA = i, ar end elseif abs(ar) <= 1e-9 then cut = i bestA = -2 break end
    end
    if not cut then break end
    if bestA ~= -2 then table.insert(out, { p[(cut - 2) % #p + 1], p[cut], p[cut % #p + 1] }) end table.remove(p, cut)
  end
  if #p == 3 then table.insert(out, p) end
  return out
end
E.triangles = triangles
-- the triangle a b c, `d` thick, its middle in the plane of the three points
local function wedges(a, b, c, d, col, out)
  local ab, ac, bc = b - a, c - a, c - b local abd, acd, bcd = ab:Dot(ab), ac:Dot(ac), bc:Dot(bc)
  if abd > acd and abd > bcd then c, a = a, c elseif acd > bcd and acd > abd then a, b = b, a end
  ab, ac, bc = b - a, c - a, c - b
  local right = ac:Cross(ab) if right.Magnitude < 1e-7 then return end right = right.Unit
  local up, back = bc:Cross(right).Unit, bc.Unit
  local h = abs(ab:Dot(up)) local l1, l2 = abs(ab:Dot(back)), abs(ac:Dot(back))
  if l1 > 1e-4 then local m = (a + b) / 2 table.insert(out, prim("wedge", d, h, l1, CFrame.fromMatrix(m, right, up, back), col)) end
  if l2 > 1e-4 then local m = (a + c) / 2 table.insert(out, prim("wedge", d, h, l2, CFrame.fromMatrix(m, -right, up, -back), col)) end
end
E.wedges = wedges
shape("ExtrudeGeometry", function(s, o) local d, out = (o and o.depth or 0.1), {} if o and o.bevelEnabled then d += (o.bevelThickness or 0) * 2 end for _, t in triangles(s.pts) do wedges(V3.new(t[1][1], t[1][2], d / 2), V3.new(t[2][1], t[2][2], d / 2), V3.new(t[3][1], t[3][2], d / 2), d, nil, out) end if o and o.bevelEnabled then local b = o.bevelThickness or 0 for _, p in out do p.c = CFrame.new(0, 0, -b) * p.c end end return out end)
shape("ShapeGeometry", function(s) local out = {} for _, t in triangles(s.pts) do wedges(V3.new(t[1][1], t[1][2], 0), V3.new(t[2][1], t[2][2], 0), V3.new(t[3][1], t[3][2], 0), 0.012, nil, out) end return out end)
E.mergeGeometries = function(_, list) local p = {} for _, g in list do for _, q in g.prims do table.insert(p, q) end end return geo(p) end

-- ------------------------------------------------------------- objects --
local O = R.class("Object3D") E.Object3D = O
local id = 0
function O:constructor()
  id += 1
  self.id = id self.children = {} self.userData = {} self.name = "" self.visible = true -- (its own: written with nil it is false, as on the web)
  self.position = V.new() self.scale = V.new(1, 1, 1) self.rotation = Eu.new()
  local q = Q.new() q.obj = self q.ex, q.ey, q.ez = 0, 0, 0 self.quaternion = q self.rotation.quat = q
  self._cf = CFrame.new() self._sx, self._sy, self._sz = 1, 1, 1
end
function O:add(...) for i = 1, select("#", ...) do local c = select(i, ...) if c.parent then c.parent:remove(c) end c.parent = self table.insert(self.children, c) end return self end
function O:remove(...) for i = 1, select("#", ...) do local c = select(i, ...) local k = table.find(self.children, c) if k then table.remove(self.children, k) c.parent = nil if E.gone then E.gone(c) end end end return self end
function O:removeFromParent() if self.parent then self.parent:remove(self) end return self end
function O:clear() for i = #self.children, 1, -1 do self:remove(self.children[i]) end return self end
function O:traverse(f) f(nil, self) for _, c in self.children do c:traverse(f) end end
local Angles, new = CFrame.Angles, CFrame.new
-- its own place and turn, within its parent
function O:localCF()
  local p, r, q = self.position, self.rotation, self.quaternion
  if q.own then if q.ex == r.x and q.ey == r.y and q.ez == r.z then return new(p.x, p.y, p.z, q.x, q.y, q.z, q.w) end q.own = false end
  if r.x == 0 and r.z == 0 then return if r.y == 0 then new(p.x, p.y, p.z) else new(p.x, p.y, p.z) * Angles(0, r.y, 0) end
  return new(p.x, p.y, p.z) * (if r.order == "YXZ" then Angles(0, r.y, 0) * Angles(r.x, 0, 0) * Angles(0, 0, r.z) else Angles(r.x, r.y, r.z))
end
function O:place() -- in the world, from the parent's
  local l, s, u = self:localCF(), self.scale, self.parent
  if u then
    local px, py, pz = u._sx, u._sy, u._sz
    if px ~= 1 or py ~= 1 or pz ~= 1 then local p = l.Position l = new(p.X * px, p.Y * py, p.Z * pz) * l.Rotation end
    self._cf = u._cf * l self._sx, self._sy, self._sz = s.x * px, s.y * py, s.z * pz
  else self._cf = l self._sx, self._sy, self._sz = s.x, s.y, s.z end
end
function O:updateMatrixWorld() self:place() for _, c in self.children do c:updateMatrixWorld() end end
function O:updateWorldMatrix(up, down) if up and self.parent then self.parent:updateWorldMatrix(true, false) end self:place() if down then for _, c in self.children do c:updateMatrixWorld() end end end
function O:updateMatrix() end
function O:getWorldPosition(v) self:updateWorldMatrix(true, false) local p = self._cf.Position return v:set(p.X, p.Y, p.Z) end
function O:localToWorld(v) local p = self._cf * V3.new(v.x * self._sx, v.y * self._sy, v.z * self._sz) return v:set(p.X, p.Y, p.Z) end
function O:getWorldDirection(v) self:updateWorldMatrix(true, false) local d = self._cf.ZVector local s = if self.isCamera then -1 else 1 return v:set(d.X * s, d.Y * s, d.Z * s) end
function O:lookAt(x, y, z)
  if type(x) == "table" then x, y, z = x.x, x.y, x.z end
  local p = self.position local dx, dy, dz = x - p.x, y - p.y, z - p.z if self.isCamera then dx, dy, dz = -dx, -dy, -dz end
  local h = sqrt(dx * dx + dz * dz) eulerQ(self.quaternion, -atan2(dy, h), if h < 1e-9 then 0 else atan2(dx, dz), 0, "YXZ") wrote(self.quaternion)
end
function O:rotateX(a) self.rotation.x += a return self end
function O:rotateY(a) self.rotation.y += a return self end
function O:rotateZ(a) self.rotation.z += a return self end
E.Group = R.class("Group", O) E.Scene = R.class("Scene", O) E.Bone = R.class("Bone", O) E.Bone.isBone = true
local Mesh = R.class("Mesh", O) E.Mesh = Mesh
Mesh.isMesh = true Mesh.constructor = function(self, g, m) O.constructor(self) self.geometry = g self.material = m end
local Skinned = R.class("SkinnedMesh", Mesh) E.SkinnedMesh = Skinned
Skinned.isSkinned = true function Skinned:bind(s) self.skeleton = s end
local Sk = R.class("Skeleton") E.Skeleton = Sk Sk.constructor = function(self, b) self.bones = b local function rest(q) if q.rest then return q.rest end local p, u = q.position, q.parent q.rest = V3.new(p.x, p.y, p.z) + (if u and u.isBone then rest(u) else V3.zero) return q.rest end for _, q in b do rest(q) end end function Sk:dispose() end
local Inst = R.class("InstancedMesh", Mesh) E.InstancedMesh = Inst
Inst.isInstanced = true
Inst.constructor = function(self, g, m, n) Mesh.constructor(self, g, m) self.count = n self.at = {} self.instanceMatrix = { needsUpdate = false } self.changed = {} end
function Inst:setMatrixAt(i, m) self.at[i + 1] = m:clone() self.changed[i + 1] = true end
local Lines = R.class("LineSegments", Mesh) E.LineSegments = Lines Lines.isLines = true
local Points = R.class("Points", Mesh) E.Points = Points Points.isPoints = true
local Sprite = R.class("Sprite", O) E.Sprite = Sprite Sprite.isSprite = true Sprite.constructor = function(self, m) O.constructor(self) self.material = m self.center = { x = 0.5, y = 0.5, set = function(c, x, y) c.x, c.y = x, y return c end } end -- (`center`: the point of the picture that is at its place)
local Cam = R.class("PerspectiveCamera", O) E.PerspectiveCamera = Cam
Cam.isCamera = true
Cam.constructor = function(self, fov, aspect, near, far) O.constructor(self) self.fov, self.aspect, self.near, self.far = fov, aspect, near, far self.matrixWorld = setmetatable({}, { __index = function(_, k) if k ~= "elements" then return nil end local c = self._cf local r, u, b, p = c.XVector, c.YVector, c.ZVector, c.Position return { r.X, r.Y, r.Z, 0, u.X, u.Y, u.Z, 0, b.X, b.Y, b.Z, 0, p.X, p.Y, p.Z, 1 } end }) end
function Cam:view() self:updateWorldMatrix(true, false) end
function Cam:updateProjectionMatrix() end
function Cam:setViewOffset(w, h, x, y, vw, vh) self.offset = { x / w, y / h, vw / w, vh / h } end
function Cam:clearViewOffset() self.offset = nil end

-- ----------------------------------------------------------- materials --
local mid = 0
local function material(name, basic)
  local C = R.class(name) E[name] = C
  C.basic = basic
  C.new = function(o)
    mid += 1
    local m = setmetatable({ id = mid, opacity = 1, userData = {}, transparent = false, visible = true }, C)
    if o then for k, v in o do m[k] = v end end
    m.color = Col.new(if m.color == nil then 0xffffff else m.color)
    if m.emissive ~= nil then m.emissive = Col.new(m.emissive) end
    return m
  end
  function C:clone() local m = C.new(self) m.color = self.color:clone() return m end
  function C:dispose() end
end
material("MeshBasicMaterial", true) material("MeshStandardMaterial") material("MeshLambertMaterial") material("SpriteMaterial", true) material("PointsMaterial", true) material("LineBasicMaterial", true)
local Tex = R.class("Texture") E.Texture = Tex E.CanvasTexture = Tex
Tex.constructor = function(self, c) self.image = c self.needsUpdate = true self.offset = V2.new() self["repeat"] = V2.new(1, 1) end
function Tex:dispose() end
E.WebGLRenderer = nil
end
