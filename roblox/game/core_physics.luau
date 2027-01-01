-- Made from the web game's src/core/physics.js by roblox/tools/build.mjs. Change that file, not this one.
--!nocheck
--!nolint
return function(R, M, W)
local E = M["core/physics"]
local len, ix, T, S, add, iter, nan = R.len, R.ix, R.T, R.S, R.add, R.iter, 0 / 0
local function round(x) return math.floor(x + 0.5) end
local function trunc(x) return x < 0 and math.ceil(x) or math.floor(x) end
local function hypot(a, b) return math.sqrt(a * a + b * b) end
local random = R.random
  local clamp = M["core/util"].clamp
  local G = M["core/game"].G
  local stampCounter = 1
  local Physics = R.class("Physics")
  Physics.constructor = function(self, cellSize)
    if cellSize == nil then
      cellSize = 8
    end
    self.cell = cellSize
    self.grid = R.Map.new()
    self.colliders = {}
    self.pits = {}
    self._out = {}
  end
  Physics.key = function(self, ix_, iz) return ix_ * 100003 + iz end
  Physics.add = function(self, b)
    local c = math.cos(if (b.rot or 0) ~= 0 then b.rot else 0)
    local s = math.sin(if (b.rot or 0) ~= 0 then b.rot else 0)
    local col = {
      x = b.x,
      z = b.z,
      hx = b.hx,
      hz = b.hz,
      rot = if (b.rot or 0) ~= 0 then b.rot else 0,
      c = c,
      s = s,
      minY = b.minY,
      maxY = b.maxY,
      tag = if T(b.tag) then b.tag else "",
      walkable = b.walkable ~= false,
      solid = b.solid ~= false,
      stamp = 0,
      id = len(self.colliders)
    }
    local ex = math.abs(c) * b.hx + math.abs(s) * b.hz
    local ez = math.abs(s) * b.hx + math.abs(c) * b.hz
    col.ax0 = b.x - ex
    col.ax1 = b.x + ex
    col.az0 = b.z - ez
    col.az1 = b.z + ez
    local i0 = math.floor(col.ax0 / self.cell)
    local i1 = math.floor(col.ax1 / self.cell)
    local j0 = math.floor(col.az0 / self.cell)
    local j1 = math.floor(col.az1 / self.cell)
    do
      for i = i0, i1 do
        do
          for j = j0, j1 do
            local k = self:key(i, j)
            local arr = self.grid:get(k)
            if not arr then
              arr = {}
              self.grid:set(k, arr)
            end
            table.insert(arr, col)
          end
        end
      end
    end
    R.dyn(self.colliders, "push", col)
    return col
  end
  Physics.query = function(self, x0, z0, x1, z1)
    local out = self._out
    R.setlen(out, 0)
    stampCounter += 1
    local st = stampCounter
    local i0 = math.floor(x0 / self.cell)
    local i1 = math.floor(x1 / self.cell)
    local j0 = math.floor(z0 / self.cell)
    local j1 = math.floor(z1 / self.cell)
    do
      for i = i0, i1 do
        do
          for j = j0, j1 do
            local arr = self.grid:get(self:key(i, j))
            if not T(arr) then
              continue
            end
            for _, c in iter(arr) do
              if c.stamp == st then
                continue
              end
              c.stamp = st
              if (c.ax1 or nan) < x0 or (c.ax0 or nan) > x1 or (c.az1 or nan) < z0 or (c.az0 or nan) > z1 then
                continue
              end
              R.dyn(out, "push", c)
            end
          end
        end
      end
    end
    return out
  end
  Physics.toLocal = function(self, c, x, z)
    local dx = (x or nan) - c.x
    local dz = (z or nan) - c.z
    return dx * c.c - dz * c.s, dx * c.s + dz * c.c
  end
  Physics.contains = function(self, c, x, z, margin)
    if margin == nil then
      margin = 0
    end
    local lx, lz = self:toLocal(c, x, z)
    return math.abs(lx) <= c.hx + margin and math.abs(lz) <= c.hz + margin
  end
  Physics.groundAt = function(self, x, z, maxY, margin, pits)
    if margin == nil then
      margin = 0.12
    end
    if pits == nil then
      pits = true
    end
    local g = if T(G.terrain) then G.terrain:h(x, z) else 0
    if (pits and pits ~= 0) then
      for _, q in self.pits do
        if x > (q.x0 or nan) and x < (q.x1 or nan) and z > (q.z0 or nan) and z < (q.z1 or nan) then
          g = math.min(g, q.floor)
        end
      end
    end
    local list = self:query(x - 0.5, z - 0.5, x + 0.5, z + 0.5)
    for _, c in list do
      if not c.walkable or (c.maxY or nan) > maxY or (c.maxY or nan) <= (g or nan) then
        continue
      end
      if self:contains(c, x, z, margin) then
        g = c.maxY
      end
    end
    return g
  end
  Physics.footing = function(self, x, y, z) return self:groundAt(x, z, (if (y or 0) ~= 0 then y else 0) + 0.6) end
  Physics.obstacleTop = function(self, x, z, lowY, r)
    if r == nil then
      r = 0.06
    end
    local top = -math.huge
    local list = self:query(x - r - 0.2, z - r - 0.2, x + r + 0.2, z + r + 0.2)
    for _, c in list do
      if not c.solid or (c.minY or nan) > lowY or (c.maxY or nan) <= top then
        continue
      end
      if self:contains(c, x, z, r) then
        top = c.maxY
      end
    end
    return top
  end
  Physics.free = function(self, x, y, z, r, h)
    local list = self:query(x - r - 0.2, z - r - 0.2, x + r + 0.2, z + r + 0.2)
    for _, c in list do
      if not c.solid or (c.maxY or nan) <= y + 0.03 or (c.minY or nan) >= y + h then
        continue
      end
      if self:contains(c, x, z, r) then
        return false
      end
    end
    return true
  end
  Physics.ceilingAt = function(self, x, z, fromY)
    local cy = math.huge
    local list = self:query(x - 0.3, z - 0.3, x + 0.3, z + 0.3)
    for _, c in list do
      if not c.solid or (c.minY or nan) < fromY or (c.minY or nan) >= cy then
        continue
      end
      if self:contains(c, x, z, -0.05) then
        cy = c.minY
      end
    end
    return cy
  end
  Physics.resolveCircle = function(self, pos, r, lowY, highY, iterations)
    if iterations == nil then
      iterations = 3
    end
    local contacts = 0
    self.lastNormal = nil
    do
      for it = 0, math.ceil(iterations) - 1 do
        local moved = false
        local list = self:query(pos.x - (r or nan) - 0.1, pos.z - (r or nan) - 0.1, pos.x + (r or nan) + 0.1, pos.z + (r or nan) + 0.1)
        for _, c in list do
          if not c.solid or (c.maxY or nan) <= lowY or (c.minY or nan) >= highY then
            continue
          end
          local lx, lz = self:toLocal(c, pos.x, pos.z)
          local qx = clamp(nil, lx, -c.hx, c.hx)
          local qz = clamp(nil, lz, -c.hz, c.hz)
          local dx = lx - qx
          local dz = lz - qz
          local d2 = dx * dx + dz * dz
          if d2 >= (r or nan) * (r or nan) then
            continue
          end
          local px
          local pz
          if d2 > 1e-8 then
            local d = math.sqrt(d2)
            local push = (r or nan) - d
            px = dx / d * push
            pz = dz / d * push
          else
            local ox = c.hx - math.abs(lx) + (r or nan)
            local oz = c.hz - math.abs(lz) + (r or nan)
            if ox < oz then
              px = math.sign(if T(lx) then lx else 1) * ox
              pz = 0
            else
              px = 0
              pz = math.sign(if T(lz) then lz else 1) * oz
            end
          end
          local wx = (px or nan) * c.c + (pz or nan) * c.s
          local wz = -px * c.s + (pz or nan) * c.c
          pos.x += wx
          pos.z += wz
          local _t1 = hypot(wx, wz)
          local n = if (_t1 or 0) ~= 0 then _t1 else 1
          self.lastNormal = { x = wx / n, z = wz / n, collider = c }
          contacts += 1
          moved = true
        end
        if not moved then
          break
        end
      end
    end
    return contacts
  end
  Physics.moveCircle = function(self, pos, dx, dz, r, lowY, highY)
    local n = math.max(1, math.ceil(hypot(dx, dz) / ((r or nan) * 0.4)))
    local hit = nil
    do
      for i = 0, math.ceil(n) - 1 do
        pos.x += dx / n
        pos.z += dz / n
        if self:resolveCircle(pos, r, lowY, highY) > 0 then
          hit = self.lastNormal
        end
      end
    end
    return hit
  end
  Physics.crosses = function(self, x0, z0, pos, heights)
    local dx = pos.x - x0
    local dz = pos.z - z0
    local d = hypot(dx, dz)
    if d < 0.00001 then
      return false
    end
    for _, y in heights do
      local t = self:raycast(x0, y, z0, dx / d, 0, dz / d, d)
      if (t or nan) > 0.000001 and (t or nan) < d - 0.000001 then
        return true
      end
    end
    return false
  end
  Physics.raycast = function(self, ox, oy, oz, dx, dy, dz, maxDist, wires)
    if wires == nil then
      wires = true
    end
    local ex = ox + dx * maxDist
    local ez = oz + dz * maxDist
    local list = self:query(math.min(ox, ex), math.min(oz, ez), math.max(ox, ex), math.max(oz, ez))
    local best = maxDist
    for _, c in list do
      if not c.solid or (not (wires and wires ~= 0) and c.tag == "wire") then
        continue
      end
      local rx = ox - c.x
      local rz = oz - c.z
      local lox = rx * c.c - rz * c.s
      local loz = rx * c.s + rz * c.c
      local ldx = dx * c.c - dz * c.s
      local ldz = dx * c.s + dz * c.c
      local tmin = 0
      local tmax = best
      local function slab(_, o, d, lo, hi)
        if math.abs(d) < 1e-9 then
          return o >= lo and o <= hi
        end
        local t1 = (lo - o) / d
        local t2 = (hi - o) / d
        if t1 > t2 then
          local t = t1
          t1 = t2
          t2 = t
        end
        if t1 > tmin then
          tmin = t1
        end
        if t2 < tmax then
          tmax = t2
        end
        return tmin <= tmax
      end
      if not slab(nil, lox, ldx, -c.hx, c.hx) then
        continue
      end
      if not slab(nil, loz, ldz, -c.hz, c.hz) then
        continue
      end
      if not slab(nil, oy, dy, c.minY, c.maxY) then
        continue
      end
      if tmin < best then
        best = tmin
      end
    end
    return best
  end
  Physics.sees = function(self, ax, ay, az, bx, by, bz) return self:lineOfSight(ax, ay, az, bx, by, bz, false) end
  Physics.lineOfSight = function(self, ax, ay, az, bx, by, bz, wires)
    if wires == nil then
      wires = true
    end
    local dx = bx - ax
    local dy = by - ay
    local dz = bz - az
    local d = R.hypot(dx, dy, dz)
    if d < 0.01 then
      return true
    end
    return self:raycast(ax, ay, az, dx / d, dy / d, dz / d, d, wires) >= d - 0.05
  end
  E.Physics = Physics
end
