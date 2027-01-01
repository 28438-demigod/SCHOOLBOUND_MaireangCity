-- Made from the web game's src/world/campus.js by roblox/tools/build.mjs. Change that file, not this one.
--!nocheck
--!nolint
return function(R, M, W)
local E = M["world/campus"]
local len, ix, T, S, add, iter, nan = R.len, R.ix, R.T, R.S, R.add, R.iter, 0 / 0
local function round(x) return math.floor(x + 0.5) end
local function trunc(x) return x < 0 and math.ceil(x) or math.floor(x) end
local function hypot(a, b) return math.sqrt(a * a + b * b) end
local random = R.random
  local BOUNDS = R.ord({ x0 = -150, x1 = 376, z0 = -160, z1 = 175 }, "x0|x1|z0|z1")
  E.BOUNDS = BOUNDS
  local MAP = R.merge(BOUNDS, { x1 = 452 })
  E.MAP = MAP
  local ROAD_RAW = { { -384, 198 }, { -313, 130 }, { -248, 118 }, { -189, 130 }, { -118, 148 }, { -53, 142 }, { 0, 112 }, { 44, 92 }, { 65, 77 }, { 118, 47 }, { 165, 21 }, { 236, 15 }, { 313, 12 }, { 360, -6 }, { 390, -41 }, { 402, -100 }, { 405, -159 }, { 416, -219 } }
  local function catmull(self, points, segs)
    if segs == nil then
      segs = 6
    end
    local out = {}
    do
      for i = 0, (#points - 1) - 1 do
        local p0 = points[math.max(0, i - 1) + 1]
        local p1 = points[i + 1]
        local p2 = points[i + 2]
        local p3 = points[math.min(#points - 1, i + 2) + 1]
        do
          for s = 0, math.ceil(segs) - 1 do
            local t = s / segs
            local t2 = t * t
            local t3 = t2 * t
            local function f(_, a, b, c, d) return 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3) end
            table.insert(out, { f(nil, p0[1], p1[1], p2[1], p3[1]), (f(nil, p0[2], p1[2], p2[2], p3[2])) })
          end
        end
      end
    end
    table.insert(out, points[#points])
    return out
  end
  local ROAD = catmull(nil, ROAD_RAW, 8)
  E.ROAD = ROAD
  local function roadZAt(self, x)
    do
      for i = 0, (#ROAD - 1) - 1 do
        local a = ROAD[i + 1]
        local b = ROAD[i + 2]
        if (x >= (a[1] or nan) and x <= (b[1] or nan)) or (x <= (a[1] or nan) and x >= (b[1] or nan)) then
          local _t2 = x - a[1]
          local _t1 = b[1] - a[1]
          local t = _t2 / (if (_t1 or 0) ~= 0 then _t1 else 1)
          return a[2] + (b[2] - a[2]) * t
        end
      end
    end
    return 999
  end
  E.roadZAt = roadZAt
  local function bow(_, a, b, x)
    local t = math.max(0, math.min(1, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)
  end
  local function wallZAt(_, x) return roadZAt(nil, x) - 9.5 + 1.5 * bow(nil, 14, 36, x) * (1 - bow(nil, 52, 58, x)) end
  E.wallZAt = wallZAt
  local function roadNearest(self, x, z)
    local best = { dist = math.huge }
    local acc = 0
    do
      for i = 0, (#ROAD - 1) - 1 do
        local a = ROAD[i + 1]
        local b = ROAD[i + 2]
        local dx = b[1] - a[1]
        local dz = b[2] - a[2]
        local L = hypot(dx, dz)
        local t = ((x - a[1]) * dx + (z - a[2]) * dz) / (L * L)
        t = math.max(0, math.min(1, t))
        local px = a[1] + dx * t
        local pz = a[2] + dz * t
        local d = hypot(x - px, z - pz)
        if d < (best.dist or nan) then
          best = { x = px, z = pz, dist = d, tx = dx / L, tz = dz / L, s = acc + L * t }
        end
        acc += L
      end
    end
    return best
  end
  E.roadNearest = roadNearest
  local function roadLength(self)
    local acc = 0
    do
      for i = 0, (#ROAD - 1) - 1 do
        acc += hypot(ROAD[i + 2][1] - ROAD[i + 1][1], ROAD[i + 2][2] - ROAD[i + 1][2])
      end
    end
    return acc
  end
  E.roadLength = roadLength
  local function roadAt(self, s)
    local acc = 0
    do
      for i = 0, (#ROAD - 1) - 1 do
        local a_ = ROAD[i + 1]
        local b_ = ROAD[i + 2]
        local L_ = hypot(b_[1] - a_[1], b_[2] - a_[2])
        if acc + L_ >= s then
          local t = (s - acc) / L_
          return { x = a_[1] + (b_[1] - a_[1]) * t, z = a_[2] + (b_[2] - a_[2]) * t, tx = (b_[1] - a_[1]) / L_, tz = (b_[2] - a_[2]) / L_ }
        end
        acc += L_
      end
    end
    local a = ROAD[#ROAD - 1]
    local b = ROAD[#ROAD]
    local L = hypot(b[1] - a[1], b[2] - a[2])
    return { x = b[1], z = b[2], tx = (b[1] - a[1]) / L, tz = (b[2] - a[2]) / L }
  end
  E.roadAt = roadAt
  local P = R.ord(R.nul({
    plaza = { 0, -10 },
    flagpole = { -30, -12 },
    gateOut = { 66.5, 84 },
    gateIn = { 66, 62 },
    track = { x = 8, z = 62, rot = 0.26, L = 46, r0 = 22, r1 = 30 },
    mainBld = { x = -4, z = 21.9, rot = 0.26 + math.pi },
    admin = { x = 32, z = -51, rot = math.pi },
    dome = { x = -17, z = -50 },
    srt = { x = -45, z = -10, rot = -math.pi / 2 + 0.15 },
    oldWc = { x = -61.5, z = -9.5, rot = -math.pi / 2 + 0.15 },
    backWc = { x = -51.5, z = -50.5, rot = 0 },
    phra = { x = 35.6, z = 12.9, rot = math.pi / 2 },
    petanque = { x = -51, z = 20, rot = 0.2 },
    petSalas = { id = "petsalas", name = "ศาลาข้างลานเปตอง", rot = 0.26, long = true, at = { { 15.75, -1, -39.15 }, { 14.68, -1, -35.13 } } },
    workshop = { x = 80, z = -5, rot = math.pi / 2 },
    canteen = { x = 60, z = -45.6, rot = 0 },
    garage = { x = 90, z = -14.5, rot = -math.pi / 2 },
    sala = { x = 40, z = -3.5, rot = math.pi / 2 },
    redSalas = { id = "redsalas", name = "ศาลาเล็กข้างศาลาแดง", x = 40, rot = math.pi / 2, red = true, at = { { -13.75, -1 }, { -18.25, -1 } } },
    court = { x = 57.6, z = -6 },
    hoopCourt = { x = 30.6, z = -21 },
    volley = { x = 15.6, z = -21.5 },
    dump = { x = -62.9, z = -33, rot = math.pi / 2 },
    deputy = { x = 99, z = 36, rot = math.pi / 2 },
    phra2 = { x = 88.5, z = 32.6, rot = -math.pi / 2 },
    salas = { x = 58, z = 13.7 },
    smallSalas = { x = 10, at = { { -58.4, 1 }, { -54.2, 1 }, { -45.8, -1 }, { -41.6, -1 } } },
    recycle = { 63.4, 19.6 },
    roadShop = nil,
    home = { 66.5, 90 }
  }, "roadShop"), "plaza|flagpole|gateOut|gateIn|track|mainBld|admin|dome|srt|oldWc|backWc|phra|petanque|petSalas|workshop|canteen|garage|sala|redSalas|court|hoopCourt|volley|dump|deputy|phra2|salas|smallSalas|recycle|roadShop|home")
  E.P = P
end
