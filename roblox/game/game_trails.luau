-- Made from the web game's src/game/trails.js by roblox/tools/build.mjs. Change that file, not this one.
--!nocheck
--!nolint
return function(R, M, W)
local E = M["game/trails"]
local len, ix, T, S, add, iter, nan = R.len, R.ix, R.T, R.S, R.add, R.iter, 0 / 0
local function round(x) return math.floor(x + 0.5) end
local function trunc(x) return x < 0 and math.ceil(x) or math.floor(x) end
local function hypot(a, b) return math.sqrt(a * a + b * b) end
local random = R.random
  local THREE = M["lib/three"]
  local G = M["core/game"].G
  local clamp = M["core/util"].clamp
  local KINDS = R.ord({
    light = { glow = true, life = 0.13, step = 2.2, w = { 0.028, 0.012 }, color = { 1, 0.86, 0.5 }, a = 0.95 },
    spark = { glow = true, life = 0.2, step = 1.1, w = { 0.03, 0.008 }, color = { 1, 0.6, 0.18 }, a = 0.9 },
    wind = { life = 0.6, step = 0.3, w = { 0.032, 0.012 }, color = { 1, 1, 1 }, a = 0.95, twist = 3 },
    smoke = { life = 1.5, step = 0.5, w = { 0.07, 0.3 }, color = { 0.27, 0.27, 0.27 }, a = 0.9, rough = true, rise = 0.22 }
  }, "light|spark|wind|smoke")
  local QUADS = 1400
  local function sheet(self)
    local c = W.document:createElement("canvas")
    c.width = 128
    c.height = 128
    local x = c:getContext("2d")
    local im = x:createImageData(128, 128)
    local R_ = {}
    do
      for i = 0, 89 do
        table.insert(R_, { 64 + random() * 64, random() * 128, 5 + random() * 11, 0.25 + random() * 0.4 })
      end
    end
    do
      for j = 0, 127 do
        do
          for i = 0, 127 do
            local k = (j * 128 + i) * 4
            local u = i % 64 / 63 * 2 - 1
            local a = math.pow(1 - u * u, 1.4)
            if i >= 64 then
              local s = 0
              for _, _t1 in R_ do
                local cx, cy, r, w = _t1[1], _t1[2], _t1[3], _t1[4]
                local dy = math.min(math.abs(j - cy), 128 - math.abs(j - cy))
                local d = hypot(i - cx, dy) / r
                if d < 1 then
                  s += (1 - d * d) * w
                end
              end
              a *= clamp(nil, 0.25 + s, 0, 1)
            end
            local _t6 = im.data
            local _t7 = k + 1
            local _t2 = im.data
            local _t3 = k + 2
            im.data[k + 3] = 255
            local _t4 = im.data
            local _t5 = k + 2
            im.data[k + 3] = 255
            _t4[_t5] = 255
            local _t12 = im.data
            local _t13 = k + 1
            local _t8 = im.data
            local _t9 = k + 2
            im.data[k + 3] = 255
            local _t10 = im.data
            local _t11 = k + 2
            im.data[k + 3] = 255
            _t10[_t11] = 255
            _t12[_t13] = 255
            im.data[k + 4] = a * 255
          end
        end
      end
    end
    x:putImageData(im, 0, 0)
    local t = THREE.CanvasTexture.new(c)
    t.wrapT = THREE.RepeatWrapping
    return t
  end
  local Trails = R.class("Trails")
  Trails.constructor = function(self, scene)
    local map = sheet(nil)
    self.list = {}
    self.layers = R.map(({ true, false }), function(_, glow)
      local g = THREE.BufferGeometry.new()
      local N = QUADS * 4
      local ix_ = table.create(QUADS * 6, 0)
      do
        for q = 0, QUADS - 1 do
          R.put(ix_, { q * 4, q * 4 + 1, q * 4 + 2, q * 4 + 2, q * 4 + 1, q * 4 + 3 }, q * 6)
        end
      end
      local function at(_, n)
        local a = THREE.BufferAttribute.new(table.create(N * n, 0), n)
        a:setUsage(THREE.DynamicDrawUsage)
        return a
      end
      g:setAttribute("position", at(nil, 3))
      g:setAttribute("uv", at(nil, 2))
      g:setAttribute("color", at(nil, 4))
      g:setIndex(THREE.BufferAttribute.new(ix_, 1))
      g:setDrawRange(0, 0)
      local m = THREE.Mesh.new(g, THREE.MeshBasicMaterial.new({
        map = map,
        vertexColors = true,
        transparent = true,
        depthWrite = false,
        side = THREE.DoubleSide,
        fog = false,
        blending = if T(glow) then THREE.AdditiveBlending else THREE.NormalBlending
      }))
      m.frustumCulled = false
      m.visible = false
      m.renderOrder = 6
      scene:add(m)
      return { glow = glow, m = m, g = g }
    end)
  end
  Trails.start = function(self, kind, x, y, z)
    local t = { K = KINDS[ix(kind)], kind = kind, pts = { x, y, z, G.time, 0 }, len = 0, done = false, turn = random() * 6 }
    R.dyn(self.list, "push", t)
    return t
  end
  Trails.to = function(self, t, x, y, z)
    local p = t.pts
    local n = len(p) - 5
    local dx = x - R.num(p[n + 1])
    local dy = y - R.num(p[n + 2])
    local dz = z - R.num(p[n + 3])
    local d = R.hypot(dx, dy, dz)
    local k = math.max(1, round(d / t.K.step))
    if d < 0.001 then
      return
    end
    do
      for i = 1, k do
        R.dyn(p, "push", add(p[n + 1], dx * i / k), add(p[n + 2], dy * i / k), add(p[n + 3], dz * i / k), G.time, t.len + d * i / k)
      end
    end
    t.len += d
  end
  Trails["end"] = function(self, t)
    if T(t) then
      t.done = true
    end
  end
  Trails.update = function(self)
    if not (len(self.list) ~= 0) then
      for _, l in iter(self.layers) do
        l.m.visible = false
      end
      return
    end
    local now = G.time
    local cam = G.camera.position
    self.list = R.filter(self.list, function(_, t)
      local p = t.pts
      local c = 0
      while c < len(p) and now - R.num(p[c + 4]) > (t.K.life or nan) do
        c += 5
      end
      if c >= len(p) and not t.done then
        c = len(p) - 5
      end
      if c > 0 then
        R.splice(p, 0, c)
      end
      return len(p) > 0 and not (t.done and len(p) <= 5 and now - R.num(p[4]) > 0.05)
    end)
    for _, l in iter(self.layers) do
      local P = l.g.attributes.position.array
      local U = l.g.attributes.uv.array
      local C_ = l.g.attributes.color.array
      local q = 0
      for _, t in iter(self.list) do
        local K = t.K
        local p = t.pts
        local n = len(p) / 5
        if not not T(K.glow) ~= l.glow or n < 2 then
          continue
        end
        do
          local s = 0
          while s < (if (K.twist or 0) ~= 0 then K.twist else 1) do
            do
              local i = 0
              local had = false
              while i < n do
                local o = i * 5
                local a = math.max(0, i - 1) * 5
                local b = math.min(n - 1, i + 1) * 5
                local age = clamp(nil, (now - R.num(p[o + 4])) / K.life, 0, 1)
                local x = p[o + 1]
                local y = p[o + 2]
                local z = p[o + 3]
                local dx = R.num(p[b + 1]) - R.num(p[a + 1])
                local dy = R.num(p[b + 2]) - R.num(p[a + 2])
                local dz = R.num(p[b + 3]) - R.num(p[a + 3])
                local _t14 = R.hypot(dx, dy, dz)
                local l3 = if (_t14 or 0) ~= 0 then _t14 else 1
                dx /= l3
                dy /= l3
                dz /= l3
                if (K.twist or 0) ~= 0 then
                  local _t15 = hypot(dx, dz)
                  local h = if (_t15 or 0) ~= 0 then _t15 else 1
                  local rx = dz / h
                  local rz = -dx / h
                  local th = R.num(p[o + 5]) * 1.5 + t.turn + s * 2.094
                  local r = (0.018 + 0.09 * age) * math.min(1, R.num(p[o + 5]) * 0.8)
                  local c = math.cos(th) * r
                  local v_ = math.sin(th) * r
                  x = add(x, rx * c - dy * dx / h * v_)
                  y = add(y, h * v_)
                  z = add(z, rz * c - dy * dz / h * v_)
                end
                if (K.rise or 0) ~= 0 then
                  local w_ = R.num(p[o + 5]) * 0.9 + t.turn
                  y = add(y, K.rise * age * age + math.sin(w_ * 1.7) * 0.05 * age)
                  x = add(x, math.sin(w_) * 0.09 * age)
                  z = add(z, math.cos(w_ * 1.3) * 0.09 * age)
                end
                local sx = dy * (cam.z - R.num(z)) - dz * (cam.y - R.num(y))
                local sy = dz * (cam.x - R.num(x)) - dx * (cam.z - R.num(z))
                local sz = dx * (cam.y - R.num(y)) - dy * (cam.x - R.num(x))
                local _t17 = K.w[1] + (K.w[2] - K.w[1]) * math.sqrt(age)
                local _t16 = R.hypot(sx, sy, sz)
                local w = _t17 / (if (_t16 or 0) ~= 0 then _t16 else 1)
                sx *= w
                sy *= w
                sz *= w
                local alpha = K.a * (if K.rough then 1 - age else (1 - age) * (1 - age)) * math.min(1, add(p[o + 5], 0.1) * 1.4)
                local v = R.num(p[o + 5]) * (if K.rough then 0.55 else 0.1) + t.turn
                for _, e in { if had and q > 0 then (q - 1) * 4 + 2 else -1, if i < n - 1 and q < QUADS then q * 4 else -1 } do
                  if e < 0 then
                    continue
                  end
                  do
                    for k = 0, 1 do
                      local m = e + k
                      local d = if (k and k ~= 0) then 1 else -1
                      P[m * 3 + 1] = add(x, sx * d)
                      P[m * 3 + 2] = add(y, sy * d)
                      P[m * 3 + 3] = add(z, sz * d)
                      U[m * 2 + 1] = if K.rough then 0.508 + k * 0.484 else 0.008 + k * 0.484
                      U[m * 2 + 2] = v
                      C_[m * 4 + 1] = R.index(K.color, 0)
                      C_[m * 4 + 2] = R.index(K.color, 1)
                      C_[m * 4 + 3] = R.index(K.color, 2)
                      C_[m * 4 + 4] = alpha
                    end
                  end
                end
                if i < n - 1 and q < QUADS then
                  q += 1
                  had = true
                else
                  had = false
                end
                i += 1
              end
            end
            s += 1
          end
        end
      end
      l.m.visible = q > 0
      l.g:setDrawRange(0, q * 6)
      if (q and q ~= 0) then
        for _, _t18 in { { "position", 3 }, { "uv", 2 }, { "color", 4 } } do
          local k, n = _t18[1], _t18[2]
          local a = l.g.attributes[ix(k)]
          a:clearUpdateRanges()
          a:addUpdateRange(0, q * 4 * n)
          a.needsUpdate = true
        end
      end
    end
  end
  E.Trails = Trails
end
