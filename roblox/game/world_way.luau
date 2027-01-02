-- Made from the web game's src/world/way.js by roblox/tools/build.mjs. Change that file, not this one.
--!nocheck
--!nolint
return function(R, M, W)
local E = M["world/way"]
local len, ix, T, S, add, iter, nan = R.len, R.ix, R.T, R.S, R.add, R.iter, 0 / 0
local function round(x) return math.floor(x + 0.5) end
local function trunc(x) return x < 0 and math.ceil(x) or math.floor(x) end
local function hypot(a, b) return math.sqrt(a * a + b * b) end
local random = R.random
  local THREE = M["lib/three"]
  local RAW = { { 405, -159 }, { 416, -219 }, { 429, -290 }, { 418, -360 }, { 412, -425 }, { 448, -478 }, { 515, -492 }, { 585, -470 }, { 655, -452 }, { 725, -470 }, { 775, -520 }, { 805, -585 }, { 815, -650 }, { 822, -720 }, { 832, -790 }, { 842, -870 }, { 850, -940 }, { 858, -1005 }, { 880, -1075 }, { 922, -1140 }, { 980, -1195 }, { 1040, -1236 }, { 1105, -1266 }, { 1165, -1285 }, { 1215, -1290 }, { 1265, -1290 }, { 1315, -1290 }, { 1365, -1290 } }
  local CROSS = { 836, -822 }
  E.CROSS = CROSS
  local HOME = R.ord({ x = 1265, z = -1307 }, "x|z")
  E.HOME = HOME
  local BROOK = 152
  local GOOD = 320
  E.GOOD = GOOD
  local SHUT = 118
  local STEP = 8
  local OFF = { -62, -46, -28, -16, -9, -5.5, 5.5, 9, 16, 28, 46, 62 }
  local HALF = 62
  local B = 64
  local function sstep(_, a, b, x)
    local t = math.min(1, math.max(0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)
  end
  local function mix(_, a, b, t) return add(a, (R.num(b) - R.num(a)) * t) end
  local function line(self)
    local line_ = {}
    local P = {}
    do
      for i = 1, (#RAW - 1) - 1 do
        local p = { RAW[i], RAW[i + 1], RAW[i + 2], RAW[math.min(#RAW - 1, i + 2) + 1] }
        do
          for k = 0, 23 do
            local t = k / 24
            local function f(_, c)
              return 0.5 * (2 * p[2][c + 1] + (p[3][c + 1] - p[1][c + 1]) * t + (2 * p[1][c + 1] - 5 * p[2][c + 1] + 4 * p[3][c + 1] - p[4][c + 1]) * t * t + (3 * p[2][c + 1] - p[1][c + 1] - 3 * p[3][c + 1] + p[4][c + 1]) * t * t * t)
            end
            table.insert(line_, { f(nil, 0), (f(nil, 1)) })
          end
        end
      end
    end
    table.insert(line_, RAW[#RAW])
    local need = 0
    local run = 0
    do
      for i = 1, #line_ - 1 do
        local a = line_[i]
        local b = line_[i + 1]
        local L = hypot(b[1] - a[1], b[2] - a[2])
        while need <= run + L do
          local t = (need - run) / L
          table.insert(P, { mix(nil, a[1], b[1], t), (mix(nil, a[2], b[2], t)) })
          need += STEP
        end
        run += L
      end
    end
    return P
  end
  local Way = R.class("Way")
  Way.constructor = function(self, height, nat, d)
    if d == nil then
      d = nil
    end
    local _t1 = if T(d) then d.pts else line(nil)
    self.pts = _t1
    local P = _t1
    self.step = if T(d) then d.step else STEP
    self.off = if T(d) then d.off else OFF
    self.n = len(P)
    self.len = (len(P) - 1) * self.step
    self.dirs = R.dyn(P, "map", function(_, _, i)
      local a = P[math.max(0, i - 1) + 1]
      local b = P[math.min(len(P) - 1, i + 1) + 1]
      local L = hypot(R.num(R.index(b, 0)) - R.num(R.index(a, 0)), R.num(R.index(b, 1)) - R.num(R.index(a, 1)))
      return { (R.num(R.index(b, 0)) - R.num(R.index(a, 0))) / L, (R.num(R.index(b, 1)) - R.num(R.index(a, 1))) / L }
    end)
    self.cells = R.Map.new()
    do
      for i = 0, (len(P) - 1) - 1 do
        local x0 = math.min(R.index(P[i + 1], 0), R.index(P[i + 2], 0)) - HALF
        local x1 = math.max(R.index(P[i + 1], 0), R.index(P[i + 2], 0)) + HALF
        local z0 = math.min(R.index(P[i + 1], 1), R.index(P[i + 2], 1)) - HALF
        local z1 = math.max(R.index(P[i + 1], 1), R.index(P[i + 2], 1)) + HALF
        do
          for a = math.floor(x0 / B), math.floor(x1 / B) do
            do
              for b = math.floor(z0 / B), math.floor(z1 / B) do
                local k = a * 1000 + b
                if not T(self.cells:has(k)) then
                  self.cells:set(k, {})
                end
                R.dyn(self.cells:get(k), "push", i)
              end
            end
          end
        end
      end
    end
    self.cross = R.dyn(self, "at", CROSS[1], CROSS[2]).s
    self.gate = self.cross + SHUT
    self.home = R.dyn(self, "at", HOME.x, HOME.z).s
    self.brook = round((self.cross + BROOK) / 16) * 16
    if T(d) then
      self.mid = d.mid
      self.hs = d.hs
      return
    end
    local y = R.dyn(P, "map", function(_, _p2)
      local x, z = _p2[1], _p2[2]
      return nat(nil, x, z)
    end)
    do
      for k = 0, 2 do
        y = R.dyn(y, "map", function(_, _, i)
          local s = 0
          local c = 0
          do
            for j = math.max(0, i - 7), math.min(len(P) - 1, i + 7) do
              s += y[j + 1]
              c += 1
            end
          end
          return s / c
        end)
      end
    end
    local first = height(nil, R.index(P[1], 0), R.index(P[1], 1))
    y = R.dyn(y, "map", function(_, v, i) return mix(nil, first, v, sstep(nil, 0, 110, i * STEP)) end)
    local at = self.cross / STEP
    local l = y[round(at) + 1]
    local e = y[round(R.num(self.home) / STEP) + 1]
    self.mid = R.dyn(y, "map", function(_, v, i)
      return mix(nil, mix(nil, v, l, sstep(nil, -170, -75, (i - at) * STEP) * (1 - sstep(nil, 105, 210, (i - at) * STEP))), e, sstep(nil, 150, 62, math.abs(i * STEP - R.num(self.home))))
    end)
    local N = #OFF
    local _t3 = table.create(len(P) * N, 0)
    self.hs = _t3
    local H = _t3
    R.forEach(P, function(_, _p4, i)
      local x, z = _p4[1], _p4[2]
      return R.forEach(OFF, function(_, o, j)
        local q = self.dirs[ix(i)]
        local X = R.num(x) - q[2] * o
        local Z = add(z, q[1] * o)
        local a = math.abs(o)
        local s = i * STEP
        local v = mix(nil, self.mid[ix(i)], mix(nil, height(nil, X, Z), nat(nil, X, Z), sstep(nil, 0, 60, s)), sstep(nil, 4, 34, a) * (1 - self:level(s)))
        if a == HALF then
          v -= 2.5 * sstep(nil, 10, 60, s)
        end
        if s == self.brook and a > 6 then
          v = math.min(v, self.mid[ix(i)] - 0.2) - 1.6
        end
        H[i * N + j + 1] = v
      end)
    end)
  end
  Way.town = function(self, s) return sstep(nil, -120, -70, R.num(s) - self.cross) * (1 - sstep(nil, 100, 150, R.num(s) - self.cross)) end
  Way.level = function(self, s) return math.max(self:town(s), sstep(nil, 110, 55, math.abs(R.num(s) - R.num(self.home)))) end
  Way.trodden = function(self, x, z)
    local q = R.dyn(self, "at", x, z)
    return not not T(q) and (math.abs(q.o) < 5 or self:town(q.s) > 0.5 or (math.abs(x - HOME.x) < 9 and z - HOME.z > -6 and z - HOME.z < 12))
  end
  Way.at = function(self, x, z)
    local l = self.cells:get(math.floor(R.num(x) / B) * 1000 + math.floor(R.num(z) / B))
    if not T(l) then
      return nil
    end
    local s = 0
    local o = 0
    local best = 1000000000
    local P = self.pts
    for _, i in iter(l) do
      local a = P[ix(i)]
      local dx = R.num(R.index(P[i + 1 + 1], 0)) - R.num(R.index(a, 0))
      local dz = R.num(R.index(P[i + 1 + 1], 1)) - R.num(R.index(a, 1))
      local t = math.min(1, math.max(0, ((R.num(x) - R.num(R.index(a, 0))) * dx + (R.num(z) - R.num(R.index(a, 1))) * dz) / (self.step * self.step)))
      local ex = R.num(x) - R.num(R.index(a, 0)) - dx * t
      local ez = R.num(z) - R.num(R.index(a, 1)) - dz * t
      local d = ex * ex + ez * ez
      if d < best then
        best = d
        s = (i + t) * self.step
        o = (if dx * ez - dz * ex < 0 then -1 else 1) * math.sqrt(d)
      end
    end
    return if best > HALF * HALF then nil else { s = s, o = o }
  end
  Way.h = function(self, x, z)
    if (x or nan) < 300 or (z or nan) > -205 then
      return nil
    end
    local q = R.dyn(self, "at", x, z)
    if not T(q) or (q.s or nan) <= 0 or (q.s or nan) >= (self.len or nan) then
      return nil
    end
    local f = math.min(R.num(self.n) - 1.001, q.s / self.step)
    local i = math.floor(f)
    local t = f - i
    local o = q.o
    local O = self.off
    local N = len(O)
    local j = 0
    while j < N - 2 and (O[j + 2] or nan) < (o or nan) do
      j += 1
    end
    local u = (o - O[j + 1]) / (O[j + 2] - O[j + 1])
    local H = self.hs
    local a = i * N + j
    return mix(nil, mix(nil, H[a + 1], H[a + 2], u), mix(nil, H[a + N + 1], H[a + N + 2], u), t)
  end
  Way.point = function(self, s, o)
    if o == nil then
      o = 0
    end
    local f = math.min(R.num(self.n) - 1.001, math.max(0, s / self.step))
    local i = math.floor(f)
    local t = f - i
    local a = self.pts[i + 1]
    local b = self.pts[i + 2]
    local d = self.dirs[i + 1]
    local e = self.dirs[i + 2]
    local tx = mix(nil, d[1], e[1], t)
    local tz = mix(nil, d[2], e[2], t)
    local L = hypot(tx, tz)
    return { x = mix(nil, R.index(a, 0), R.index(b, 0), t) - tz / L * o, z = add(mix(nil, R.index(a, 1), R.index(b, 1), t), tx / L * o), tx = tx / L, tz = tz / L }
  end
  Way.side = function(self, s) return mix(nil, 43, 57, self:level(s)) end
  Way.sink = function(self, x, z)
    local q = if (x or nan) < 300 or (z or nan) > -205 then nil else R.dyn(self, "at", x, z)
    return if T(q) then 3.5 * sstep(nil, 5, 60, q.s) * (1 - sstep(nil, 50, 62, math.abs(q.o))) else 0
  end
  Way.hold = function(self, x, z, m)
    if m == nil then
      m = 0
    end
    local q = R.dyn(self, "at", x, z)
    local s
    local o
    if T(q) then
      local k = self:side(q.s) - m
      s = math.min(self.len - 8 - m, q.s)
      o = math.max(-k, math.min(k, q.o))
      if s == q.s and o == q.o then
        return nil
      end
    else
      local b = 1000000000000
      s = 0
      o = 0
      do
        for i = 0, math.ceil(self.n) - 1 do
          local p = self.pts[i + 1]
          local d = (R.num(R.index(p, 0)) - R.num(x)) ^ 2 + (R.num(R.index(p, 1)) - (z or nan)) ^ 2
          if d < b then
            b = d
            s = i * self.step
          end
        end
      end
    end
    return self:point(s, o)
  end
  Way.keep = function(self, x, z, box, m, wheels)
    if m == nil then
      m = 0
    end
    if wheels == nil then
      wheels = false
    end
    local q = R.dyn(self, "at", x, z)
    local ins = x > (box.x0 or nan) and x < (box.x1 or nan) and (z or nan) > (box.z0 or nan) and (z or nan) < (box.z1 or nan)
    if T(q) and (if wheels then (q.s or nan) > self.gate - 1.6 - m else math.abs(q.s - self.gate) < 1.6 + m) then
      local k = self:side(q.s) - m
      return self:point(self.gate + (if wheels or (q.s or nan) < (self.gate or nan) then -1 else 1) * (1.6 + m), math.max(-k, math.min(k, q.o)))
    end
    if T(q) and (q.s or nan) > 40 then
      local k = self:side(q.s) - m
      local a = math.abs(q.o)
      if a <= k and (q.s or nan) < self.len - 8 - m then
        return nil
      end
      if ins and a > (k + HALF) / 2 then
        local p_ = self:point(q.s, math.sign(q.o) * (HALF + 0.3))
        return { x = x + p_.x - self:point(q.s, q.o).x, z = (z or nan) + p_.z - self:point(q.s, q.o).z }
      end
      return self:hold(x, z, m)
    end
    if ins or T(q) then
      return nil
    end
    local cx = math.min(box.x1, math.max(box.x0, x))
    local cz = math.min(box.z1, math.max(box.z0, z))
    local p = self:hold(x, z, m)
    return if not p or hypot(cx - x, cz - (z or nan)) < hypot(p.x - x, p.z - (z or nan)) then { x = cx, z = cz } else p
  end
  Way.corner = function(self, i, o)
    local p = self.pts[ix(i)]
    local d = self.dirs[ix(i)]
    do
      local k = o
      while true do
        local x = R.num(R.index(p, 0)) - d[2] * k
        local z = add(R.index(p, 1), d[1] * k)
        if math.abs(k) < 8 then
          return { x, z }
        end
        local q = R.dyn(self, "at", x, z)
        if not T(q) or math.abs(q.o) > math.abs(k) - 0.8 then
          return { x, z }
        end
        k *= 0.9
      end
    end
  end
  Way.data = function(self)
    local function r(_, v) return round(v * 1000) / 1000 end
    local off = { -62, -43, -20, -9, -5.5, 5.5, 9, 20, 43, 62 }
    local N = #OFF
    local I = {}
    do
      -- step 2
      for i = 0, math.ceil(self.n) - 1, 2 do
        table.insert(I, i)
      end
    end
    local function across(_, i, o)
      local j = 0
      while j < N - 2 and (OFF[j + 2] or nan) < (o or nan) do
        j += 1
      end
      return mix(nil, self.hs[i * N + j + 1], self.hs[i * N + j + 2], (o - OFF[j + 1]) / (OFF[j + 2] - OFF[j + 1]))
    end
    return {
      step = STEP * 2,
      off = off,
      pts = R.map(I, function(_, i) return R.dyn(self.pts[ix(i)], "map", r) end),
      mid = R.map(I, function(_, i) return r(nil, self.mid[ix(i)]) end),
      hs = R.flatMap(I, function(_, i) return R.map(off, function(_, o) return r(nil, across(nil, i, o)) end) end)
    }
  end
  E.Way = Way
end
