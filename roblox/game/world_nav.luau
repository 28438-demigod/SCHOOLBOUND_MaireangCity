-- Made from the web game's src/world/nav.js by roblox/tools/build.mjs. Change that file, not this one.
--!nocheck
--!nolint
return function(R, M, W)
local E = M["world/nav"]
local len, ix, T, S, add, iter, nan = R.len, R.ix, R.T, R.S, R.add, R.iter, 0 / 0
local function round(x) return math.floor(x + 0.5) end
local function trunc(x) return x < 0 and math.ceil(x) or math.floor(x) end
local function hypot(a, b) return math.sqrt(a * a + b * b) end
local random = R.random
  local G = M["core/game"].G
  local NavGraph = R.class("NavGraph")
  NavGraph.constructor = function(self)
    self.nodes = {}
    self.adj = {}
    self.named = R.Map.new()
  end
  NavGraph.add = function(self, x, y, z, name, tag)
    if name == nil then
      name = nil
    end
    if tag == nil then
      tag = ""
    end
    return self:addAt(x, add(y, if T(G.terrain) then G.terrain:h(x, z) else 0), z, name, tag)
  end
  NavGraph.addAt = function(self, x, y, z, name, tag)
    if name == nil then
      name = nil
    end
    if tag == nil then
      tag = ""
    end
    local id = len(self.nodes)
    R.dyn(self.nodes, "push", { id = id, x = x, y = y, z = z, tag = tag, name = name })
    R.dyn(self.adj, "push", {})
    if T(name) then
      self.named:set(name, id)
    end
    return id
  end
  NavGraph.link = function(self, a, b)
    if a == nil or b == nil or a == b then
      return
    end
    if type(a) == "string" then
      a = self.named:get(a)
    end
    if type(b) == "string" then
      b = self.named:get(b)
    end
    if a == nil or b == nil then
      return
    end
    if not R.includes(self.adj[ix(a)], b) then
      R.dyn(self.adj[ix(a)], "push", b)
    end
    if not R.includes(self.adj[ix(b)], a) then
      R.dyn(self.adj[ix(b)], "push", a)
    end
  end
  NavGraph.chain = function(self, ids)
    do
      for i = 1, len(ids) - 1 do
        self:link(ids[i], ids[i + 1])
      end
    end
  end
  NavGraph.id = function(self, name) return self.named:get(name) end
  NavGraph.nearest = function(self, x, y, z, maxDy, filter)
    if maxDy == nil then
      maxDy = 1.6
    end
    if filter == nil then
      filter = nil
    end
    local best = -1
    local bd = math.huge
    for _, n in self.nodes do
      if math.abs(n.y - y) > maxDy then
        continue
      end
      if filter and not T(filter(nil, n)) then
        continue
      end
      local d = (n.x - x) ^ 2 + (n.z - z) ^ 2 + (n.y - y) ^ 2 * 4
      if d < bd then
        bd = d
        best = n.id
      end
    end
    return best
  end
  NavGraph.autoLink = function(self, filterA, filterB, maxDist, maxDy)
    if maxDist == nil then
      maxDist = 12
    end
    if maxDy == nil then
      maxDy = 1
    end
    for _, a in self.nodes do
      if not T(filterA(nil, a)) then
        continue
      end
      local best = -1
      local bd = maxDist * maxDist
      for _, b in self.nodes do
        if b.id == a.id or not T(filterB(nil, b)) or math.abs(a.y - b.y) > (maxDy or nan) then
          continue
        end
        local d = (a.x - b.x) ^ 2 + (a.z - b.z) ^ 2
        if d < bd then
          bd = d
          best = b.id
        end
      end
      if (best or nan) >= 0 then
        self:link(a.id, best)
      end
    end
  end
  NavGraph.path = function(self, from, to, shut)
    if shut == nil then
      shut = nil
    end
    if (from or nan) < 0 or (to or nan) < 0 then
      return nil
    end
    if from == to then
      return { from }
    end
    local N = len(self.nodes)
    local g = R.fill(table.create(N, 0), math.huge)
    local came = R.fill(table.create(N, 0), -1)
    local closed = table.create(N, 0)
    local T_ = self.nodes[ix(to)]
    local function h(_, i)
      local n = self.nodes[ix(i)]
      return hypot(n.x - T_.x, n.z - T_.z) + math.abs(n.y - T_.y) * 2
    end
    local open = { from }
    g[ix(from)] = 0
    local f = R.fill(table.create(N, 0), math.huge)
    f[ix(from)] = h(nil, from)
    local guard = 0
    while true do
      local _t4 = #open ~= 0
      if _t4 then
        local _t3 = guard
        guard = _t3 + 1
        _t4 = _t3 < 5000
      end
      if not (_t4) then break end
      local bi = 0
      do
        for i = 1, #open - 1 do
          if (f[ix(open[i + 1])] or nan) < (f[ix(open[bi + 1])] or nan) then
            bi = i
          end
        end
      end
      local cur = R.splice(open, bi, 1)[1]
      if cur == to then
        local p = { cur }
        local c = cur
        while (came[ix(c)] or nan) >= 0 do
          c = came[ix(c)]
          table.insert(p, c)
        end
        return R.reverse(p)
      end
      closed[ix(cur)] = 1
      local cn = self.nodes[ix(cur)]
      for _, nb in iter(self.adj[ix(cur)]) do
        if (closed[ix(nb)] or 0) ~= 0 then
          continue
        end
        local nn = self.nodes[ix(nb)]
        if shut and T(shut(nil, cn, nn)) then
          continue
        end
        local cost = g[ix(cur)] + hypot(nn.x - cn.x, nn.z - cn.z) + math.abs(nn.y - cn.y) * 1.5
        if cost < (g[ix(nb)] or nan) then
          g[ix(nb)] = cost
          came[ix(nb)] = cur
          f[ix(nb)] = cost + h(nil, nb)
          if not R.includes(open, nb) then
            table.insert(open, nb)
          end
        end
      end
    end
    return nil
  end
  E.NavGraph = NavGraph
end
