-- Made from the web game's src/core/util.js by roblox/tools/build.mjs. Change that file, not this one.
--!nocheck
--!nolint
return function(R, M, W)
local E = M["core/util"]
local len, ix, T, S, add, iter, nan = R.len, R.ix, R.T, R.S, R.add, R.iter, 0 / 0
local function round(x) return math.floor(x + 0.5) end
local function trunc(x) return x < 0 and math.ceil(x) or math.floor(x) end
local function hypot(a, b) return math.sqrt(a * a + b * b) end
local random = R.random
  local function clamp(_, v, a, b) return if v < a then a else if v > b then b else v end
  E.clamp = clamp
  local function lerp(_, a, b, t) return a + (b - a) * t end
  E.lerp = lerp
  local function smooth(_, t) return t * t * (3 - 2 * t) end
  E.smooth = smooth
  local function damp(_, a, b, lambda, dt) return lerp(nil, a, b, 1 - math.exp(-lambda * dt)) end
  E.damp = damp
  local TAU = math.pi * 2
  E.TAU = TAU
  local DEG = math.pi / 180
  E.DEG = DEG
  local function angleDiff(self, a, b)
    local d = math.fmod(b - a, TAU)
    if d > math.pi then
      d -= TAU
    end
    if d < -math.pi then
      d += TAU
    end
    return d
  end
  E.angleDiff = angleDiff
  local function dampAngle(self, a, b, lambda, dt) return a + angleDiff(nil, a, b) * (1 - math.exp(-lambda * dt)) end
  E.dampAngle = dampAngle
  local function rng(self, seed)
    if seed == nil then
      seed = 1
    end
    local s = bit32.rshift(seed, 0)
    local function f(_)
      s = bit32.rshift(s + 1831565813, 0)
      local t = s
      t = R.imul(R.i32(bit32.bxor(t, bit32.rshift(t, 15))), R.i32(bit32.bor(t, 1)))
      t = R.i32(bit32.bxor(t, t + R.imul(R.i32(bit32.bxor(t, bit32.rshift(t, 7))), R.i32(bit32.bor(t, 61)))))
      return bit32.rshift(R.i32(bit32.bxor(t, bit32.rshift(t, 14))), 0) / 4294967296
    end
    f.range = function(_, a, b) return a + (b - a) * f(nil) end
    f.int = function(_, a, b) return math.floor(a + (b - a + 1) * f(nil)) end
    f.pick = function(_, arr) return R.index(arr, math.floor(f(nil) * len(arr))) end
    f.chance = function(_, p) return f(nil) < p end
    return f
  end
  E.rng = rng
  local R_ = rng(nil, 20260101)
  E.R = R_
  local function dist2(self, ax, az, bx, bz)
    local dx = ax - bx
    local dz = az - bz
    return dx * dx + dz * dz
  end
  E.dist2 = dist2
  local function localToWorld(self, ox, oz, rot, lx, lz)
    local c = math.cos(rot)
    local s = math.sin(rot)
    return ox + lx * c + lz * s, oz - lx * s + lz * c
  end
  E.localToWorld = localToWorld
  local function fmtMoney(self, n) return "฿" .. S(R.toLocaleString(round(n), "th-TH")) end
  E.fmtMoney = fmtMoney
  local function fmtTime(self, min)
    local m = math.fmod(math.fmod(math.floor(min), 1440) + 1440, 1440)
    local h = math.floor(m / 60)
    local mm = math.fmod(m, 60)
    return R.padStart(S(h), 2, "0") .. ":" .. R.padStart(S(mm), 2, "0")
  end
  E.fmtTime = fmtTime
  local function el(self, tag, cls, html)
    local e = W.document:createElement(tag)
    if cls ~= "" then
      e.className = cls
    end
    if html ~= nil then
      e.innerHTML = html
    end
    return e
  end
  E.el = el
  local function isTouch(_)
    local _t1 = type(W.window) ~= "nil" and (W.window["ontouchstart"] ~= nil or (W.navigator.maxTouchPoints or nan) > 0) and W.window.matchMedia
    return if T(_t1) then W.window:matchMedia("(pointer: coarse)").matches else _t1
  end
  E.isTouch = isTouch
  local function makeNoise(self, seed)
    if seed == nil then
      seed = 7
    end
    local r = rng(nil, seed)
    local P = table.create(512, 0)
    local perm = R.arr(R.keys(R.Array(nil, 256)), true)
    do
      for i = 255, 1, -1 do
        local j = math.floor(r(nil) * (i + 1))
        perm[i + 1], perm[j + 1] = perm[j + 1], perm[i + 1]
      end
    end
    do
      for i = 0, 511 do
        P[i + 1] = perm[bit32.band(i, 255) + 1]
      end
    end
    local V = R.map(table.create(256, 0), function(_) return r(nil) end)
    local function h(_, x, y) return V[ix(P[bit32.band(P[bit32.band(x, 255) + 1] + y, 511) + 1])] end
    local function n(_, x, y)
      local xi = math.floor(x)
      local yi = math.floor(y)
      local xf = x - xi
      local yf = y - yi
      local u = smooth(nil, xf)
      local v = smooth(nil, yf)
      return lerp(nil, lerp(nil, h(nil, xi, yi), h(nil, xi + 1, yi), u), lerp(nil, h(nil, xi, yi + 1), h(nil, xi + 1, yi + 1), u), v)
    end
    n.fbm = function(_, x, y, oct)
      if oct == nil then
        oct = 4
      end
      local a = 0
      local amp = 0.5
      local f = 1
      local norm = 0
      do
        for i = 0, math.ceil(oct) - 1 do
          a += amp * n(nil, x * f, y * f)
          norm += amp
          amp *= 0.5
          f *= 2
        end
      end
      return a / norm
    end
    return n
  end
  E.makeNoise = makeNoise
  local function drawl(_, t) return if R.startsWith(t, "เพื่อน~") then t else "เพื่อน~.... " .. R.replace(t, R.re(" +(?![^<]*>)", "g"), "...") end
  E.drawl = drawl
end
