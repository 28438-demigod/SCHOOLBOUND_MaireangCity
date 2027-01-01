-- Made from the web game's src/entities/passby.js by roblox/tools/build.mjs. Change that file, not this one.
--!nocheck
--!nolint
return function(R, M, W)
local E = M["entities/passby"]
local len, ix, T, S, add, iter, nan = R.len, R.ix, R.T, R.S, R.add, R.iter, 0 / 0
local function round(x) return math.floor(x + 0.5) end
local function trunc(x) return x < 0 and math.ceil(x) or math.floor(x) end
local function hypot(a, b) return math.sqrt(a * a + b * b) end
local random = R.random
  local G = M["core/game"].G
  local dampAngle = M["core/util"].dampAngle
  local WORDS = { "ใครมาจอดขวางทางนิ", "เดินไม่ได้เลย ถอยรถหน่อยต้า", "จอดพันนี้ใครอิผ่านได้" }
  local PUSHED = R.Set.new({ "walk", "idle", "pause", "wait", "follow", "chase", "brawl", "flee" })
  local PassBy = R.class("PassBy")
  PassBy.constructor = function(self, npcs)
    self.npcs = npcs
    self.list = {}
    self.busy = -1
    self.saidT = 0
  end
  PassBy.frame = function(self)
    R.setlen(self.list, 0)
    for _, v in iter(if G.vehicles then G.vehicles.list else {}) do
      if not v.tum and math.abs(v.speed) < 2.5 then
        R.dyn(self.list, "push", { v = v, x = v.pos.x, y = v.pos.y, z = v.pos.z, c = math.cos(v.heading), s = math.sin(v.heading), hx = v.spec.half, hz = v.spec.nose, big = (v.spec.nose or nan) > 1.2 })
      end
    end
  end
  PassBy.cross = function(self, a, b, m, most)
    if m == nil then
      m = 0.24
    end
    if most == nil then
      most = 5
    end
    local dx = b.x - a.x
    local dz = b.z - a.z
    local _t1 = hypot(dx, dz)
    local d = if (_t1 or 0) ~= 0 then _t1 else 0.000001
    local ux = dx / d
    local uz = dz / d
    local L = math.min(d, most)
    local best = nil
    for _, q in iter(self.list) do
      local ox = a.x - q.x
      local oz = a.z - q.z
      if math.abs(ox) > L + 4.2 or math.abs(oz) > L + 4.2 or math.abs(a.y - q.y) > 1.6 then
        continue
      end
      local e = if q.big then m else m * 0.7
      local px = ox * q.c - oz * q.s
      local pz = ox * q.s + oz * q.c
      local vx = ux * q.c - uz * q.s
      local vz = ux * q.s + uz * q.c
      local on = -math.huge
      local off = math.huge
      for _, _t2 in { { px, vx, q.hx + e }, { pz, vz, q.hz + e } } do
        local p, v, h = _t2[1], _t2[2], _t2[3]
        if math.abs(v) < 0.000001 then
          if math.abs(p) >= h then
            on = math.huge
            break
          end
          continue
        end
        local t0 = (-h - p) / v
        local t1 = (h - p) / v
        on = math.max(on, math.min(t0, t1))
        off = math.min(off, math.max(t0, t1))
      end
      if on >= off or off <= 0 or on >= L or (on <= 0 and off < 0.45) then
        continue
      end
      if not best or on < (best.on or nan) then
        best = { q = q, on = math.max(0, on), off = off, d = d, ux = ux, uz = uz }
      end
    end
    return best
  end
  PassBy.covers = function(self, x, y, z, m)
    if m == nil then
      m = 0.2
    end
    return R.find(self.list, function(_, q)
      local dx = x - q.x
      local dz = z - q.z
      local e = if q.big then m else m * 0.7
      return math.abs(dx * q.c - dz * q.s) < q.hx + e and math.abs(dx * q.s + dz * q.c) < q.hz + e and math.abs(y - q.y) < 1.6
    end)
  end
  PassBy.walk = function(self, n, t, speed, dt)
    local S_ = self.npcs
    local a = n.pos
    n.shut = false
    local r = n.round
    local _t3 = T(r)
    if _t3 then
      r.t -= dt
      _t3 = r.to ~= t or (r.t or nan) < 0 or R.some(r.cars, function(_, q) return math.abs(q.v.pos.x - q.x) > 0.3 or math.abs(q.v.pos.z - q.z) > 0.3 end)
    end
    if _t3 then
      n.round = nil
      r = nil
      n.segFrom = a:clone()
    end
    if T(r) then
      local q = r.pts[ix(r.i)]
      if S_:stepToward(n, q.x, q.y, q.z, speed, dt) < 0.12 then
        n.segFrom = a:clone()
        r.i += 1
        local _t4 = r.i
        if _t4 >= len(r.pts) then
          n.round = nil
        end
      end
      return math.huge
    end
    local x = if (n.ghost or nan) > (G.time or nan) then nil else self:cross(a, t)
    if not x then
      n.held = 0
      return S_:stepToward(n, t.x, t.y, t.z, speed, dt)
    end
    if (x.off or nan) >= (x.d or nan) then
      if (x.on or nan) < 0.12 then
        n.shut = true
        return 0
      end
      S_:stepToward(n, a.x + x.ux * R.num(x.on), a.y, a.z + x.uz * R.num(x.on), speed, dt)
      return math.huge
    end
    n.held = if T(n.held) then n.held else 0
    if not ((n.askT or nan) > (G.time or nan)) and self.busy ~= G.time then
      self.busy = G.time
      local R_ = S_.runner
      local was = R_.cars
      local cars = R.filter(self.list, function(_, q) return math.abs(q.x - a.x) < 14 and math.abs(q.z - a.z) < 14 end)
      local ends = {}
      R_.cars = R.map(cars, function(_, q) return { x = q.x, y = q.y, z = q.z, c = q.c, s = q.s, hx = q.hx + (if q.big then 0.32 else 0.24), hz = q.hz + (if q.big then 0.32 else 0.24) } end)
      for _, k in { 0.7, 1.5, 2.6, 4 } do
        local l = R.num(x.off) + k
        if l > (x.d or nan) then
          break
        end
        local ex = a.x + x.ux * l
        local ez = a.z + x.uz * l
        local y = G.physics:groundAt(ex, ez, a.y + 0.6)
        if (R_:open(ex, y, ez) or 0) ~= 0 then
          table.insert(ends, { x = ex, y = y, z = ez })
        end
      end
      if (x.d or nan) < 20 then
        table.insert(ends, t)
      end
      local g = if #ends ~= 0 then R_:grid({ x = a.x, y = a.y, z = a.z }, ends, 0.5, 1800) else nil
      if g and g.found then
        n.round = { to = t, pts = R_:pull(g.pts), i = 0, t = 12, cars = cars }
        if not (len(n.round.pts) ~= 0) then
          n.round = nil
        end
        n.held = 0
        n.segFrom = a:clone()
      else
        n.askT = G.time + 1.4 + random() * 0.6
        n.tries = if T(n.held) then (if (n.tries or 0) ~= 0 then n.tries else 0) + 1 else 1
      end
      R_.cars = was
      if T(n.round) then
        return math.huge
      end
      if (n.tries or nan) > 1 and n.state == "walk" and n.path then
        self:other(n, cars)
      end
      if (n.tries or nan) > 1 and a:distanceTo(G.player.pos) > 60 then
        n.ghost = G.time + 6
        n.tries = 0
      end
    end
    n.held = add(n.held, dt)
    if (x.on or nan) > 0.5 then
      S_:stepToward(n, a.x + x.ux * (R.num(x.on) - 0.4), a.y, a.z + x.uz * (R.num(x.on) - 0.4), speed, dt)
      return math.huge
    end
    n.heading = dampAngle(nil, n.heading, math.atan2(x.ux, x.uz), 6, dt)
    n.standing = true
    if (n.held or nan) > 1.5 and (G.time or nan) > (self.saidT or nan) and n.def.type ~= "dog" and a:distanceTo(G.player.pos) < 16 then
      self.saidT = G.time + 9
      n:say(WORDS[math.floor(random() * #WORDS) + 1], 2.6)
    end
    return math.huge
  end
  PassBy.other = function(self, n, cars)
    local nav = G.world.nav
    local all = self.list
    local from = if (n.pathI or nan) > 0 then n.path[n.pathI - 1 + 1] else self.npcs:nodeAt(n)
    local to = if (n.target or 0) ~= 0 then n.target.node else n.target
    if from == nil or to == nil then
      return
    end
    self.list = cars
    local p = nav:path(from, to, function(_, a, b) return not not self:cross(a, b, 0.1, 99) end)
    self.list = all
    local function long(_, l)
      return R.reduce(l, function(_, m, k, i) return m + (if T(i) then hypot(nav.nodes[ix(k)].x - nav.nodes[ix(l[i - 1 + 1])].x, nav.nodes[ix(k)].z - nav.nodes[ix(l[i - 1 + 1])].z) else 0) end, 0)
    end
    if p and len(p) > 1 and (long(nil, p) or nan) < long(nil, R.slice(n.path, math.max(0, n.pathI - 1))) + 60 then
      n.path = p
      n.pathI = 0
      n.segFrom = n.pos:clone()
      n.tries = 0
      n.held = 0
    end
  end
  PassBy.push = function(self, n, dt)
    if not T(PUSHED:has(n.state)) or T(n.grip) or n.leap or n.scripted or (n.ghost or nan) > (G.time or nan) then
      return
    end
    local own = G.player.vehicle
    local after = n.state == "chase" or n.state == "brawl"
    for _, q in iter(self.list) do
      local dx = n.pos.x - q.x
      local dz = n.pos.z - q.z
      if math.abs(dx) > 4 or math.abs(dz) > 4 or math.abs(n.pos.y - q.y) > 1.5 or (after and q.v == own) then
        continue
      end
      local e = if q.big then 0.2 else 0.1
      local lx = dx * q.c - dz * q.s
      local lz = dx * q.s + dz * q.c
      local ix_ = q.hx + e - math.abs(lx)
      local iz = q.hz + e - math.abs(lz)
      if ix_ <= 0 or iz <= 0 then
        continue
      end
      local sx = if ix_ < iz then if lx < 0 then -ix_ else ix_ else 0
      local sz = if ix_ < iz then 0 else if lz < 0 then -iz else iz
      if n.state == "idle" and not ((n.shoved or 0) ~= 0) then
        n.shoved = { x = n.pos.x, y = n.pos.y, z = n.pos.z, key = n.goalKey }
      end
      n.pos.x += sx * q.c + sz * q.s
      n.pos.z += -sx * q.s + sz * q.c
      G.physics:resolveCircle(n.pos, 0.25, n.pos.y + 0.45, n.pos.y + 1.7)
      if n.state == "walk" then
        self.npcs:settle(n, n.pos.y, dt)
      end
      if q.v == own and math.abs(q.v.speed) > 0.5 and G.time - (n.nudgeT or -99) > 5 then
        n.nudgeT = G.time
        n:sayRandom("scared")
      end
    end
  end
  PassBy.back = function(self, n, dt)
    local q = n.shoved
    if q.key ~= n.goalKey then
      n.shoved = nil
      return 0
    end
    if self:covers(q.x, q.y, q.z) then
      return 0
    end
    if not T(n.pose) and hypot(q.x - n.pos.x, q.z - n.pos.z) > 0.06 and self:walk(n, q, 1.3, dt) > 0.05 then
      return if n.standing then 0 else 1.3
    end
    n.pos:set(q.x, q.y, q.z)
    n.shoved = nil
    n.gx = q.x
    n.gz = q.z
    return 0
  end
  E.PassBy = PassBy
end
