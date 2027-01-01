-- Made from the web game's src/game/roads.js by roblox/tools/build.mjs. Change that file, not this one.
--!nocheck
--!nolint
return function(R, M, W)
local E = M["game/roads"]
local len, ix, T, S, add, iter, nan = R.len, R.ix, R.T, R.S, R.add, R.iter, 0 / 0
local function round(x) return math.floor(x + 0.5) end
local function trunc(x) return x < 0 and math.ceil(x) or math.floor(x) end
local function hypot(a, b) return math.sqrt(a * a + b * b) end
local random = R.random
  local G = M["core/game"].G
  local clamp = M["core/util"].clamp
  local roadNearest = M["world/campus"].roadNearest
  local M_ = R.ord({ x0 = -125, z0 = -98, s = 1.5, w = 286, h = 166 }, "x0|z0|s|w|h")
  E.M = M_
  local function cell(_, x, z) return clamp(nil, round(((z or nan) - M_.z0) / M_.s), 0, M_.h - 1) * M_.w + clamp(nil, round(((x or nan) - M_.x0) / M_.s), 0, M_.w - 1) end
  E.cell = cell
  local function centre(_, k) return { M_.x0 + math.fmod(k, M_.w) * M_.s, M_.z0 + math.floor(R.num(k) / M_.w) * M_.s } end
  E.centre = centre
  local function around(self, k)
    local i = math.fmod(k, M_.w)
    local j = trunc((k or nan) / M_.w)
    local o = {}
    if (i and i ~= 0) then
      table.insert(o, (k or nan) - 1)
    end
    if i < M_.w - 1 then
      table.insert(o, (k or nan) + 1)
    end
    if (j and j ~= 0) then
      table.insert(o, (k or nan) - M_.w)
    end
    if j < M_.h - 1 then
      table.insert(o, (k or nan) + M_.w)
    end
    return o
  end
  local function push(self, H, e)
    local c = #H
    table.insert(H, e)
    while (c and c ~= 0) do
      local p = bit32.arshift(c - 1, 1)
      if (H[p + 1][1] or nan) <= (e[1] or nan) then
        break
      end
      H[c + 1] = H[p + 1]
      c = p
    end
    H[c + 1] = e
  end
  local function pop(self, H)
    local top = H[1]
    local last = R.pop(H)
    if #H ~= 0 then
      local i = 0
      do
        while true do
          local c = i * 2 + 1
          if c >= #H then
            break
          end
          if c + 1 < #H and (H[c + 2][1] or nan) < (H[c + 1][1] or nan) then
            c += 1
          end
          if (H[c + 1][1] or nan) >= (last[1] or nan) then
            break
          end
          H[i + 1] = H[c + 1]
          i = c
        end
      end
      H[i + 1] = last
    end
    return top
  end
  local Roads = R.class("Roads")
  Roads.constructor = function(self, r, light)
    if light == nil then
      light = false
    end
    self.r = r
    self.light = light
    self.grid = nil
    self.making = nil
  end
  Roads.build = R.gen(function(self)
    local P = G.physics
    local T_ = G.terrain
    local n = M_.w * M_.h
    local y = table.create(n, 0)
    local ok = table.create(n, 0)
    local up = table.create(n, 0)
    local cost = table.create(n, 0)
    local c = { x = 0, z = 0 }
    do
      local j = 0
      local k = 0
      while j < (M_.h or nan) do
        do
          local i = 0
          while i < (M_.w or nan) do
            c.x = M_.x0 + i * M_.s
            c.z = M_.z0 + j * M_.s
            local t = T_:h(c.x, c.z)
            local g = P:groundAt(c.x, c.z, add(t, 0.5))
            y[k + 1] = g
            up[k + 1] = g - t
            ok[k + 1] = if P:resolveCircle(c, self.r, add(g, 0.42), add(g, 2.6), 1) == 0 then 1 else 0
            if i == M_.w - 1 and (T(self.light) or j % 2 ~= 0) then
              coroutine.yield()
            end
            i += 1
            k += 1
          end
        end
        j += 1
      end
    end
    local start = cell(nil, 66.5, 84)
    local seen = table.create(n, 0)
    local q = { start }
    local function step(_, a, b) return math.abs(y[ix(a)] - y[ix(b)]) < 0.42 and not (T(self.light) and math.abs(up[ix(a)] - up[ix(b)]) > 0.17) end
    seen[start + 1] = 1
    do
      local c_ = 1
      while #q ~= 0 do
        local k = R.pop(q)
        for _, m in around(nil, k) do
          if not ((seen[ix(m)] or 0) ~= 0) and (ok[ix(m)] or 0) ~= 0 and step(nil, m, k) then
            seen[ix(m)] = 1
            table.insert(q, m)
          end
        end
        if math.fmod(c_, 1500) == 0 then
          coroutine.yield()
        end
        c_ += 1
      end
    end
    local roof = table.create(n, 0)
    do
      for k = 0, math.ceil(n) - 1 do
        if (seen[k + 1] or 0) ~= 0 then
          local _t1 = centre(nil, k)
          local x, z = _t1[1], _t1[2]
          local road = (roadNearest(nil, x, z).dist or nan) < 4.5
          cost[k + 1] = (if road then 0.7 else 1) + R.reduce(around(nil, k), function(_, a, m) return a + (if (seen[ix(m)] or 0) ~= 0 then 0 else 0.8) end, 0)
          if T(self.light) and T(G.sky:covered(x, add(y[k + 1], 1.6), z)) then
            roof[k + 1] = 1
            cost[k + 1] += 5
          end
          if k % 400 == 399 then
            coroutine.yield()
          end
        end
      end
    end
    self.grid = { y = y, ok = seen, cost = cost, roof = roof, step = step }
  end)
  Roads.prepare = function(self)
    if not self.grid then
      local _t3 = self.making
      if not _t3 then
        local _t2 = self:build()
        self.making = _t2
        _t3 = _t2
      end
      _t3:next()
    end
    return not not self.grid
  end
  Roads.map = function(self)
    while not self:prepare() do
    end
    return self.grid
  end
  Roads.each = function(self, g, k, go)
    local i = math.fmod(k, M_.w)
    local j = trunc(R.num(k) / M_.w)
    do
      for a = -1, 1 do
        do
          for b = -1, 1 do
            if (not (a and a ~= 0) and not (b and b ~= 0)) or i + a < 0 or i + a >= (M_.w or nan) or j + b < 0 or j + b >= (M_.h or nan) then
              continue
            end
            local m = add(add(k, b * M_.w), a)
            if (R.index(g.ok, m) or 0) ~= 0 and T(g:step(m, k)) and not ((a and a ~= 0) and (b and b ~= 0) and (not ((R.index(g.ok, add(k, a)) or 0) ~= 0) or not ((R.index(g.ok, add(k, b * M_.w)) or 0) ~= 0))) then
              go(nil, m, g.cost[ix(m)] * (if (a and a ~= 0) and (b and b ~= 0) then 1.414 else 1))
            end
          end
        end
      end
    end
  end
  Roads.flood = function(self, goal)
    local g = R.dyn(self, "map")
    local n = M_.w * M_.h
    local dist = R.fill(table.create(n, 0), math.huge)
    local next_ = R.fill(table.create(n, 0), -1)
    local H = { { 0, goal } }
    dist[goal + 1] = 0
    while #H ~= 0 do
      local _t4 = pop(nil, H)
      local d, k = _t4[1], _t4[2]
      if (d or nan) > (dist[ix(k)] or nan) then
        continue
      end
      self:each(g, k, function(_, m, w)
        if add(d, w) < (dist[ix(m)] or nan) then
          dist[ix(m)] = add(d, w)
          next_[ix(m)] = k
          push(nil, H, { add(d, w), m })
        end
      end)
    end
    return { dist = dist, next = next_ }
  end
  Roads.path = function(self, from, to)
    local g = R.dyn(self, "map")
    local n = M_.w * M_.h
    local dist = R.fill(table.create(n, 0), math.huge)
    local came = R.fill(table.create(n, 0), -1)
    local tx = math.fmod(to, M_.w)
    local tz = trunc(R.num(to) / M_.w)
    local function h(_, k)
      local a = math.abs(math.fmod(k, M_.w) - tx)
      local b = math.abs(trunc(R.num(k) / M_.w) - tz)
      return 0.7 * (math.max(a, b) + 0.414 * math.min(a, b))
    end
    local H = { { h(nil, from), from } }
    local done = table.create(n, 0)
    dist[ix(from)] = 0
    while #H ~= 0 do
      local k = pop(nil, H)[2]
      if k == to then
        local o = { k }
        do
          local c = came[ix(k)]
          while (c or nan) >= 0 do
            table.insert(o, c)
            c = came[ix(c)]
          end
        end
        return R.reverse(o)
      end
      if (done[ix(k)] or 0) ~= 0 then
        continue
      end
      done[ix(k)] = 1
      self:each(g, k, function(_, m, w)
        if dist[ix(k)] + w < (dist[ix(m)] or nan) then
          dist[ix(m)] = dist[ix(k)] + w
          came[ix(m)] = k
          push(nil, H, { dist[ix(m)] + h(nil, m), m })
        end
      end)
    end
    return nil
  end
  Roads.near = function(self, x, z, most)
    if most == nil then
      most = 8
    end
    local g = R.dyn(self, "map")
    local c = cell(nil, x, z)
    local best = -1
    local bd = math.huge
    do
      for j = -most, most do
        do
          for i = -most, most do
            local k = c + j * M_.w + i
            if not ((R.index(g.ok, k) or 0) ~= 0) or math.abs(math.fmod(k, M_.w) - math.fmod(c, M_.w)) > most then
              continue
            end
            local _t5 = centre(nil, k)
            local a, b = _t5[1], _t5[2]
            local d = hypot(a - (x or nan), b - (z or nan))
            if d < bd then
              bd = d
              best = k
            end
          end
        end
      end
    end
    return best
  end
  local CARS = Roads.new(1.35)
  E.CARS = CARS
  local BIKES = Roads.new(0.8, true)
  E.BIKES = BIKES
  local function lay(self, pts)
    do
      for r = 0, 3 do
        pts = R.dyn(pts, "map", function(_, q, i)
          return if T(i) and (i or nan) < len(pts) - 1 then { (pts[i - 1 + 1][1] + q[1] * 2 + pts[i + 1 + 1][1]) / 4, (pts[i - 1 + 1][2] + q[2] * 2 + pts[i + 1 + 1][2]) / 4 } else q
        end)
      end
    end
    local at = { 0 }
    do
      for i = 1, len(pts) - 1 do
        table.insert(at, (at[i] + hypot(pts[i + 1][1] - pts[i][1], pts[i + 1][2] - pts[i][2])))
      end
    end
    return { pts = pts, at = at, total = at[#at] }
  end
  E.lay = lay
end
