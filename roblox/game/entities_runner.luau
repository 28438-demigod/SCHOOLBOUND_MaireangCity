-- Made from the web game's src/entities/runner.js by roblox/tools/build.mjs. Change that file, not this one.
--!nocheck
--!nolint
return function(R, M, W)
local E = M["entities/runner"]
local len, ix, T, S, add, iter, nan = R.len, R.ix, R.T, R.S, R.add, R.iter, 0 / 0
local function round(x) return math.floor(x + 0.5) end
local function trunc(x) return x < 0 and math.ceil(x) or math.floor(x) end
local function hypot(a, b) return math.sqrt(a * a + b * b) end
local random = R.random
  local G = M["core/game"].G
  local dampAngle = M["core/util"].dampAngle
  local clamp = M["core/util"].clamp
  local CELL = 0.35
  local N = 150
  local HALF = bit32.arshift(N, 1)
  local R_ = 0.27
  local KNEE = 0.45
  local TALL = 1.25
  local UP = 0.46
  local DOWN = 0.95
  local seen = table.create(N * N, 0)
  local lev = table.create(N * N, 0)
  local cost = table.create(N * N, 0)
  local from = table.create(N * N, 0)
  local done = table.create(N * N, 0)
  local DIRS = { { 1, 0 }, { -1, 0 }, { 0, 1 }, { 0, -1 }, { 1, 1 }, { 1, -1 }, { -1, 1 }, { -1, -1 } }
  local stamp = 0
  local H = {}
  local F = {}
  local function push(self, c, f)
    local i = #H
    table.insert(H, c)
    table.insert(F, f)
    while (i and i ~= 0) do
      local p = bit32.arshift(i - 1, 1)
      if (F[p + 1] or nan) <= f then
        break
      end
      H[i + 1] = H[p + 1]
      F[i + 1] = F[p + 1]
      i = p
    end
    H[i + 1] = c
    F[i + 1] = f
  end
  local function pop(self)
    local top = H[1]
    local c = R.pop(H)
    local f = R.pop(F)
    local n = #H
    if not (n and n ~= 0) then
      return top
    end
    local i = 0
    do
      while true do
        local k = 2 * i + 1
        if k >= (n or nan) then
          break
        end
        if k + 1 < (n or nan) and (F[k + 2] or nan) < (F[k + 1] or nan) then
          k += 1
        end
        if (F[k + 1] or nan) >= (f or nan) then
          break
        end
        H[i + 1] = H[k + 1]
        F[i + 1] = F[k + 1]
        i = k
      end
    end
    H[i + 1] = c
    F[i + 1] = f
    return top
  end
  local Runner = R.class("Runner")
  Runner.constructor = function(self, npcs)
    self.npcs = npcs
    self.cars = {}
    self.busyAt = -1
  end
  Runner.around = function(self, a, b)
    local x0 = math.min(a.x, b.x) - 8
    local x1 = math.max(a.x, b.x) + 8
    local z0 = math.min(a.z, b.z) - 8
    local z1 = math.max(a.z, b.z) + 8
    local own = if T(b.round) then nil else G.player.vehicle
    self.cars = if G.vehicles then R.map(R.filter(G.vehicles.list, function(_, v) return v ~= own and math.abs(v.speed) < 2 and v.pos.x > x0 and v.pos.x < x1 and v.pos.z > z0 and v.pos.z < z1 end), function(_, v)
      return {
        x = v.pos.x,
        y = v.pos.y,
        z = v.pos.z,
        c = math.cos(v.heading),
        s = math.sin(v.heading),
        hx = v.spec.half + (if (v.spec.nose or nan) > 1.2 then 0.3 else 0.16),
        hz = v.spec.nose + (if (v.spec.nose or nan) > 1.2 then 0.3 else 0.16)
      }
    end) else {}
  end
  Runner.open = function(self, x, y, z)
    for _, c in iter(self.cars) do
      local dx = x - c.x
      local dz = (z or nan) - c.z
      if math.abs(dx * c.c - dz * c.s) < (c.hx or nan) and math.abs(dx * c.s + dz * c.c) < (c.hz or nan) and math.abs(y - c.y) < 1.8 then
        return false
      end
    end
    return G.physics:free(x, add(y, KNEE) - 0.03, z, R_ - 0.02, TALL)
  end
  Runner.reach = function(self, a, b, up)
    if up == nil then
      up = 0.36
    end
    local P = G.physics
    local dx = b.x - a.x
    local dz = b.z - a.z
    local d = hypot(dx, dz)
    local m = math.max(1, math.ceil(d / 0.4))
    local y = a.y
    do
      for i = 1, m do
        local x = a.x + dx * i / m
        local z = a.z + dz * i / m
        local g = P:groundAt(x, z, add(y, 0.5), 0.05)
        if g - y > up or y - g > DOWN or not ((self:open(x, g, z) or 0) ~= 0) then
          return d * (i - 1) / m
        end
        y = g
      end
    end
    return if b.y ~= nil and math.abs(y - b.y) > 1.1 then d * 0.99 else math.huge
  end
  Runner.clear = function(self, a, b) return self:reach(a, b) == math.huge end
  Runner.grid = function(self, a, ends, near, cap)
    if near == nil then
      near = 0.7
    end
    if cap == nil then
      cap = 2400
    end
    local P = G.physics
    local nr = R.num(near) / CELL
    local E_ = {}
    for _, e in iter(ends) do
      local x = (e.x - a.x) / CELL
      local z = (e.z - a.z) / CELL
      if math.max(math.abs(x), math.abs(z)) <= HALF - 3 then
        table.insert(E_, { x, z, e })
      end
    end
    if not (#E_ ~= 0) then
      return nil
    end
    local function far(_, i, j)
      local h = math.huge
      for _, e in E_ do
        h = math.min(h, hypot(i - e[1], j - e[2]))
      end
      return h
    end
    stamp += 1
    R.setlen(F, 0)
    R.setlen(H, 0)
    local s = HALF * N + HALF
    seen[s + 1] = stamp
    done[s + 1] = 0
    lev[s + 1] = a.y
    cost[s + 1] = 0
    from[s + 1] = -1
    push(nil, s, 0)
    local best = s
    local bestH = math.huge
    local found = nil
    local n = 0
    do
      while #H ~= 0 and n < cap do
        local c = pop(nil)
        if (done[ix(c)] or 0) ~= 0 then
          n += 1
          continue
        end
        done[ix(c)] = 1
        local i = math.fmod(c, N) - HALF
        local j = trunc((c or nan) / N) - HALF
        local y = lev[ix(c)]
        for _, _t1 in E_ do
          local x, z, e = _t1[1], _t1[2], _t1[3]
          local h = hypot(i - x, j - z)
          local off = math.abs(y - e.y)
          if h + off * 4 < bestH then
            bestH = h + off * 4
            best = c
          end
          if h < nr and off < 1.1 then
            found = e
            best = c
            break
          end
        end
        if T(found) then
          break
        end
        do
          for q = 0, 7 do
            local ni = i + DIRS[q + 1][1]
            local nj = j + DIRS[q + 1][2]
            if ni <= -HALF or ni >= HALF or nj <= -HALF or nj >= HALF then
              continue
            end
            local k = (nj + HALF) * N + ni + HALF
            local rise
            if seen[k + 1] ~= stamp then
              local x = a.x + ni * CELL
              local z = a.z + nj * CELL
              local g = P:groundAt(x, z, add(y, 0.5), 0.05)
              rise = g - y
              if (rise or nan) > UP or (rise or nan) < -DOWN then
                continue
              end
              seen[k + 1] = stamp
              lev[k + 1] = g
              cost[k + 1] = math.huge
              if not ((self:open(x, g, z) or 0) ~= 0) then
                done[k + 1] = 1
                continue
              end
              done[k + 1] = 0
            else
              if (done[k + 1] or 0) ~= 0 then
                continue
              end
              rise = lev[k + 1] - y
              if (rise or nan) > UP or (rise or nan) < -DOWN then
                continue
              end
            end
            local w = cost[ix(c)] + (if q < 4 then 1 else 1.414) + math.max(0, math.abs(rise) - 0.14) * 9
            if w < cost[k + 1] - 0.0001 then
              cost[k + 1] = w
              from[k + 1] = c
              push(nil, k, w + 1.12 * far(nil, ni, nj))
            end
          end
        end
        n += 1
      end
    end
    local pts = {}
    do
      local c = best
      while (c or nan) >= 0 do
        table.insert(pts, { x = a.x + (math.fmod(c, N) - HALF) * CELL, y = lev[ix(c)], z = a.z + (trunc((c or nan) / N) - HALF) * CELL })
        c = from[ix(c)]
      end
    end
    return { found = not not T(found), ["end"] = found, pts = R.reverse(pts), big = n >= cap }
  end
  Runner.hop = function(self, s, b, near, most)
    local P = G.physics
    local l = {}
    local o = s
    local function got(_, x, z)
      local c = (round((z - o.z) / CELL) + HALF) * N + round((x - o.x) / CELL) + HALF
      return seen[c + 1] == stamp and (cost[c + 1] or nan) < math.huge
    end
    for _, r in { 0.9, 1.35, 1.8 } do
      do
        for k = 0, 11 do
          local x = s.x + math.sin(k * math.pi / 6) * r
          local z = s.z + math.cos(k * math.pi / 6) * r
          local y = P:groundAt(x, z, s.y + 0.5, 0.05)
          if math.abs(y - s.y) < 0.5 and not got(nil, x, z) and (self:open(x, y, z) or 0) ~= 0 and P:lineOfSight(s.x, s.y + 1.4, s.z, x, s.y + 1.4, z) then
            table.insert(l, { x = x, y = y, z = z, d = r + hypot(b.x - x, b.z - z), path = true })
          end
        end
      end
    end
    R.sort(l, function(_, p, q) return p.d - q.d end)
    local left = 2
    local best = nil
    for _, q in l do
      if o ~= s and got(nil, q.x, q.z) then
        continue
      end
      local _t2 = q
      o = _t2
      local g = self:grid(_t2, { b }, near, 1200)
      if not g then
        break
      end
      local e = g.pts[len(g.pts)]
      local r = hypot(e.x - b.x, e.z - b.z)
      if g.found or r < most then
        best = { q, g.pts }
        most = r
      end
      local _t3 = g.found
      if not _t3 then
        left -= 1
        _t3 = not (left ~= 0)
      end
      if _t3 then
        break
      end
    end
    return best and R.join_(false, best[1], true, self:pull(best[2]))
  end
  Runner.pull = function(self, pts)
    local out = {}
    do
      local i = 0
      while i < len(pts) - 1 do
        local j = math.min(len(pts) - 1, i + 64)
        while j > i + 1 and not self:clear(pts[i + 1], pts[j + 1]) do
          j = i + math.max(1, bit32.arshift(j - i, 1))
        end
        table.insert(out, pts[j + 1])
        i = j
      end
    end
    return out
  end
  Runner.get_net = function(self)
    if self._net then
      return self._net
    end
    local nav = G.world.nav
    local part = R.fill(table.create(len(nav.nodes), 0), -1)
    local size = {}
    for _, n in nav.nodes do
      if (part[ix(n.id)] or nan) >= 0 then
        continue
      end
      local k = #size
      local todo = { n.id }
      part[ix(n.id)] = k
      table.insert(size, 0)
      while #todo ~= 0 do
        local i = R.pop(todo)
        size[k + 1] += 1
        for _, j in iter(nav.adj[ix(i)]) do
          if (part[ix(j)] or nan) < 0 then
            part[ix(j)] = k
            table.insert(todo, j)
          end
        end
      end
    end
    local main = R.indexOf(size, R.max(R.unpack(size)))
    local cars = self.cars
    self._net = R.filter(nav.nodes, function(_, n) return part[ix(n.id)] == main end)
    self.cars = {}
    for _, n in self._net do
      n.shut = not ((self:open(n.x, G.physics:groundAt(n.x, n.z, n.y + 0.5, 0.05), n.z) or 0) ~= 0)
    end
    self.cars = cars
    return self._net
  end
  Runner.doors = function(self, a, k)
    if k == nil then
      k = 7
    end
    local l = {}
    for _, n in iter(self.net) do
      local dy = math.abs(n.y - a.y)
      if dy > 1.8 or T(n.shut) then
        continue
      end
      local d = (n.x - a.x) ^ 2 + (n.z - a.z) ^ 2 + dy * dy * 4
      if #l == k and d >= (l[k].d or nan) then
        continue
      end
      local i = if #l < k then #l else k - 1
      while (i and i ~= 0) and (l[i].d or nan) > d do
        l[i + 1] = l[i]
        i -= 1
      end
      l[i + 1] = { d = d, n = n }
    end
    local ok = R.find(l, function(_, q) return self:clear(a, q.n) end)
    return { node = (ok or l[1] or R.nul({ n = nil }, "n")).n, ok = not not ok, all = R.map(l, function(_, q) return q.n end) }
  end
  Runner.inSight = function(self, a)
    local best = nil
    local bd = 12
    for _, n in iter(self.net) do
      local d = hypot(n.x - a.x, n.z - a.z)
      if d < bd and math.abs(n.y - a.y) < 1 and G.physics:lineOfSight(a.x, a.y + 1.6, a.z, n.x, n.y + 1.6, n.z) then
        bd = d
        best = n
      end
    end
    return best
  end
  Runner.plan = function(self, n, b, near)
    local a = n.pos
    local d = hypot(b.x - a.x, b.z - a.z)
    local dy = math.abs(b.y - a.y)
    local P = G.physics
    local way = { pts = {}, i = 0, straight = false, t = 0.9 + random() * 0.4, bx = b.x, by = b.y, bz = b.z, on = false }
    local s = { x = a.x, y = a.y, z = a.z }
    if (P:resolveCircle(s, R_ + 0.02, a.y + KNEE, a.y + KNEE + TALL, 5) or 0) ~= 0 then
      s.y = P:groundAt(s.x, s.z, a.y + 0.5, 0.05)
    end
    local part = if T(n.part) and n.part.b == b and G.time - n.part.t < 0.5 then n.part.g else nil
    n.part = nil
    local no = self.none
    local wedged = (n.wedge or nan) > 1
    if not T(part) and d < 24 and dy < 2.4 and not wedged and (G.time or nan) > (if (n.wayGrid or 0) ~= 0 then n.wayGrid else 0) and not (T(no) and G.time - no.t < 2.5 and hypot(no.ax - s.x, no.az - s.z) < 5 and hypot(no.bx - b.x, no.bz - b.z) < 2.5) then
      local g = self:grid(s, { b }, near)
      if g and g.found then
        way.pts = self:pull(g.pts)
        way.sure = true
        return way
      end
      local close = d < 3 and dy < 0.6 and self:beside(n, b)
      if close then
        way.pts = { R.merge(close, { path = true }) }
        way.over = true
        return way
      end
      local e = g and g.pts[len(g.pts)]
      local left = if T(e) then hypot(e.x - b.x, e.z - b.z) else math.huge
      if g and not g.big then
        local hop = self:hop(s, b, near, left - 0.5)
        if hop then
          way.pts = hop
          way.over = true
          return way
        end
        if d < 4 and dy < 0.6 and P:lineOfSight(a.x, a.y + 1.4, a.z, b.x, b.y + 1.4, b.z) then
          way.pts = self:pull(g.pts)
          return way
        end
      end
      if left < 1.2 and math.abs(e.y - b.y) < 0.6 then
        way.pts = self:pull(g.pts)
        way.sure = true
        return way
      end
      part = g
      n.wayGrid = G.time + 2.5
      if g and g.big then
        self.none = { t = G.time, ax = s.x, az = s.z, bx = b.x, bz = b.z }
        n.part = { g = g, b = b, t = G.time }
        return nil
      end
    end
    local nav = G.world.nav
    local A = self:doors(s)
    local B = self:doors({ x = b.x, y = P:groundAt(b.x, b.z, b.y + 0.5), z = b.z })
    local lead = nil
    if not T(A.ok) or wedged then
      local g = if wedged then nil else self:grid(s, A.all, 0.6, 1500)
      if g and g.found then
        lead = self:pull(g.pts)
        A.node = g["end"]
      else
        local q = self:inSight(s)
        if T(q) then
          A.node = q
          way.over = true
          n.segFrom = a:clone()
        end
      end
    end
    local _t4 = if T(A.node) then B.node else A.node
    local ids = if T(_t4) then nav:path(A.node.id, B.node.id) else _t4
    if not T(ids) then
      way.over = false
      way.pts = if T(part) then self:pull(part.pts) else {}
      return way
    end
    local pts = R.dyn(ids, "map", function(_, i)
      local q = nav.nodes[ix(i)]
      return { x = q.x, y = q.y, z = q.z, path = true }
    end)
    if (lead and lead ~= 0) then
      R.unshift(pts, R.unpack(lead))
    elseif not way.over then
      local k = math.min(len(pts) - 1, 8)
      while k >= 0 and not self:clear(s, pts[k + 1]) do
        k -= 1
      end
      if k > 0 then
        R.splice(pts, 0, k)
      end
    end
    if T(B.ok) then
      R.dyn(pts, "push", { x = b.x, y = b.y, z = b.z })
    end
    way.pts = pts
    if not T(B.ok) and T(part) and len(ids) < 3 then
      way.pts = self:pull(part.pts)
      way.over = false
    end
    return way
  end
  Runner.go = function(self, n, tgt, speed, dt, _p5)
    local _t6 = _p5
    if _t6 == nil then
      _t6 = {}
    end
    local hold = _t6.hold
    if hold == nil then
      hold = 0
    end
    local near = _t6.near
    if near == nil then
      near = 0.7
    end
    local lead = _t6.lead
    if lead == nil then
      lead = nil
    end
    if n.leap then
      return self:leap(n, dt)
    end
    local a = n.pos
    local dx = tgt.x - a.x
    local dz = tgt.z - a.z
    local d = hypot(dx, dz)
    local w = n.way
    n.wayT = (if (n.wayT or 0) ~= 0 then n.wayT else 0) - R.num(dt)
    if not T(w) or w.owner ~= tgt then
      w = nil
      n.way = nil
      n.wayT = 0
    end
    if (n.wayT or nan) <= 0 then
      n.wayT = 0.18 + random() * 0.1
      local aim = nil
      if d < 45 and not ((n.wayJam or nan) > (G.time or nan)) then
        self:around(a, tgt)
        local k = if T(lead) and d > 2.5 and hypot(lead.x, lead.z) > 1 then clamp(nil, d / add(speed, 2), 0, 0.9) * 0.75 else 0
        if (k and k ~= 0) and self:clear(a, R.nul({ x = tgt.x + lead.x * k, y = nil, z = tgt.z + lead.z * k }, "y")) then
          aim = { lead.x * k, lead.z * k }
        elseif self:clear(a, tgt) then
          aim = { 0, 0 }
        end
      end
      if aim then
        local _t7 = { straight = true, ox = aim[1], oz = aim[2], owner = tgt }
        w = _t7
        n.way = _t7
      elseif T(w) and w.straight then
        w = nil
        n.way = nil
      end
    end
    if T(w) and w.straight then
      if d <= (hold or nan) then
        n.heading = dampAngle(nil, n.heading, math.atan2(dx, dz), 12, dt)
        n.wayStuck = 0
        return 0
      end
      local ux = dx + w.ox
      local uz = dz + w.oz
      local _t8 = hypot(ux, uz)
      local l_ = if (_t8 or 0) ~= 0 then _t8 else 1
      return self:free(n, ux / l_, uz / l_, math.min(R.num(speed) * R.num(dt), if T(hold) then d - R.num(hold) else l_), speed, dt)
    end
    if T(w) and not (w.over and not T(w.i)) then
      local m = hypot(tgt.x - w.bx, tgt.z - w.bz)
      w.t -= dt
      if ((w.t or nan) <= 0 and not (w.sure and m < 0.5 and (w.t or nan) > -8 and T(w.pts[ix(w.i)]))) or m > 1.6 + d * 0.12 or math.abs(tgt.y - w.by) > 1.5 then
        w.old = true
      end
    end
    if (not T(w) or w.old) and self.busyAt ~= G.time then
      self.busyAt = G.time
      self:around(a, tgt)
      local q_ = self:plan(n, tgt, near)
      if q_ then
        local _t9 = q_
        w = _t9
        n.way = _t9
        w.owner = tgt
      end
    end
    if not T(w) then
      return self:free(n, dx / (if (d or 0) ~= 0 then d else 1), dz / (if (d or 0) ~= 0 then d else 1), math.min(R.num(speed) * 0.5 * R.num(dt), d), R.num(speed) * 0.5, dt, true)
    end
    local q = w.pts[ix(w.i)]
    if not T(q) then
      if d < 3 and d > R.num(hold) + 0.35 and math.abs(tgt.y - a.y) < 0.6 and not ((n.leapT or nan) > (G.time or nan)) then
        n.leapT = G.time + 0.6 + random() * 0.5
        local to = self:beside(n, tgt)
        if to then
          return self:leap(n, dt, to)
        end
      end
      n.heading = dampAngle(nil, n.heading, math.atan2(dx, dz), 8, dt)
      return 0
    end
    local prev = w.pts[w.i - 1 + 1]
    if w.over and not T(w.i) and hypot(q.x - a.x, q.z - a.z) < 2.2 then
      w.i += 1
      w.on = not not (T(w.pts[2]) and w.pts[2].path)
      return self:leap(n, dt, q)
    end
    if q.path and ((T(prev) and prev.path and T(w.on)) or (w.over and not T(w.i))) then
      n.standing = false
      local left = self.npcs.by:walk(n, q, speed, dt)
      if n.standing then
        return 0
      end
      if (left or nan) < 0.3 then
        n.segFrom = a:clone()
        w.i += 1
        w.on = true
        n.wedge = 0
        self:skip(n, w)
      end
      return speed
    end
    local ex = q.x - a.x
    local ez = q.z - a.z
    local l = hypot(ex, ez)
    if l < 0.32 then
      w.i += 1
      w.on = not not q.path
      n.segFrom = a:clone()
      if q.path then
        self:skip(n, w)
      end
      return speed
    end
    return self:free(n, ex / l, ez / l, math.min(R.num(speed) * R.num(dt), l), speed, dt)
  end
  Runner.beside = function(self, n, b)
    local a = n.pos
    local P = G.physics
    local best = nil
    local bd = 2.8
    for _, r in { 0.7, 0.95 } do
      do
        for k = 0, 11 do
          local x = b.x + math.sin(k * math.pi / 6) * r
          local z = b.z + math.cos(k * math.pi / 6) * r
          local y = P:groundAt(x, z, b.y + 0.5, 0.05)
          local d = hypot(x - a.x, z - a.z) + r
          if d >= bd or math.abs(y - b.y) > 0.5 or not ((self:open(x, y, z) or 0) ~= 0) or not P:lineOfSight(a.x, a.y + 1.4, a.z, x, a.y + 1.4, z) then
            continue
          end
          if R.some(self.npcs.list, function(_, o) return o ~= n and o.present and o.state ~= "fall" and math.abs(o.pos.x - x) < 0.45 and math.abs(o.pos.z - z) < 0.45 and math.abs(o.pos.y - y) < 1 end) then
            continue
          end
          bd = d
          best = { x = x, y = y, z = z }
        end
      end
    end
    return best
  end
  Runner.leap = function(self, n, dt, to)
    if to == nil then
      to = nil
    end
    if T(to) then
      local d = hypot(to.x - n.pos.x, to.z - n.pos.z)
      n.leap = { x = n.pos.x, y = n.pos.y, z = n.pos.z, to = to, d = d, u = 0, sec = clamp(nil, d / 3.4, 0.34, 0.62) }
      n.model:set("air", true)
    end
    local l = n.leap
    local q = l.to
    l.u = math.min(1, l.u + R.num(dt) / l.sec)
    l.at = G.time
    n.pos:set(l.x + (q.x - l.x) * l.u, l.y + (q.y - l.y) * l.u + 2.4 * l.u * (1 - l.u), l.z + (q.z - l.z) * l.u)
    n.heading = dampAngle(nil, n.heading, math.atan2(q.x - l.x, q.z - l.z), 14, dt)
    n.model.airV = 1 - 2 * l.u
    if (l.u or nan) >= 1 then
      self:land(n)
    end
    return l.d / l.sec
  end
  Runner.land = function(self, n)
    local l = n.leap
    n.leap = nil
    n.model:set("air", false)
    if (l.u or nan) >= 1 then
      n.model.landDip = 1
      n.model.landAmt = 0.6
    end
    n.segFrom = n.pos:clone()
    n.gx = nil
    n.wayT = 0
  end
  Runner.skip = function(self, n, w)
    do
      local k = math.min(len(w.pts) - 1, add(w.i, 4))
      while k > (w.i or nan) do
        if self:clear(n.pos, w.pts[k + 1]) then
          w.i = k
          w.on = false
          return
        end
        k -= 1
      end
    end
  end
  Runner.free = function(self, n, ux, uz, st, speed, dt, wait_)
    if wait_ == nil then
      wait_ = false
    end
    local x0 = n.pos.x
    local z0 = n.pos.z
    n.pos.x += ux * (st or nan)
    n.pos.z += uz * (st or nan)
    G.physics:resolveCircle(n.pos, 0.28, n.pos.y + KNEE, n.pos.y + KNEE + TALL)
    self.npcs:settle(n, n.pos.y, dt)
    n.heading = dampAngle(nil, n.heading, math.atan2(ux, uz), 12, dt)
    local got = hypot(n.pos.x - x0, n.pos.z - z0)
    n.wayStuck = if not wait_ and (st or nan) > R.num(speed) * R.num(dt) * 0.6 and got < (st or nan) * 0.4 then add(if T(n.wayStuck) then n.wayStuck else 0, dt) else 0
    if (n.wayStuck or nan) > 0.25 then
      n.wayStuck = 0
      n.wayJam = G.time + 1.2
      n.way = nil
      n.wayGrid = 0
      self.none = nil
      local j = n.jamAt
      n.wedge = if T(j) and G.time - j.t < 2.5 and hypot(j.x - n.pos.x, j.z - n.pos.z) < 0.4 then (if (n.wedge or 0) ~= 0 then n.wedge else 0) + 1 else 0
      n.jamAt = { t = G.time, x = n.pos.x, z = n.pos.z }
    end
    return if (st or nan) > 0.0001 then (st or nan) / R.num(dt) else 0
  end
  Runner.away = function(self, n, p, dt)
    n.awayT = (if (n.awayT or 0) ~= 0 then n.awayT else 0) - R.num(dt)
    if (n.awayT or nan) <= 0 or not n.awayTo then
      n.awayT = 0.35 + random() * 0.2
      self:around(n.pos, n.pos)
      local base = math.atan2(n.pos.x - p.x, n.pos.z - p.z)
      local old = n.awayTo
      local best = -math.huge
      for _, k in { 0, 0.5, -0.5, 1, -1, 1.5, -1.5, 2.1, -2.1 } do
        local ux = math.sin(base + k)
        local uz = math.cos(base + k)
        local r = math.min(5, self:reach(n.pos, R.nul({ x = n.pos.x + ux * 5, y = nil, z = n.pos.z + uz * 5 }, "y"), 0.46))
        local s = r / 5 + math.cos(k) * 0.55 + (if T(old) then (ux * old[1] + uz * old[2]) * 0.2 else 0)
        if s > best then
          best = s
          n.awayTo = { ux, uz }
        end
      end
    end
    return n.awayTo
  end
  R.getters(Runner, { "net" })
  E.Runner = Runner
end
