-- Made from the web game's src/entities/welders.js by roblox/tools/build.mjs. Change that file, not this one.
--!nocheck
--!nolint
return function(R, M, W)
local E = M["entities/welders"]
local len, ix, T, S, add, iter, nan = R.len, R.ix, R.T, R.S, R.add, R.iter, 0 / 0
local function round(x) return math.floor(x + 0.5) end
local function trunc(x) return x < 0 and math.ceil(x) or math.floor(x) end
local function hypot(a, b) return math.sqrt(a * a + b * b) end
local random = R.random
  local THREE = M["lib/three"]
  local G = M["core/game"].G
  local armMesh = M["entities/arms"].armMesh
  local texFromCanvas = M["lib/textures"].texFromCanvas
  local clamp = M["core/util"].clamp
  local damp = M["core/util"].damp
  local N = 34
  local FAR = 60
  local TIP = R.ord({ torch = { 0, -0.36, -0.21 }, grinder = { 0, -0.2, -0.17 } }, "torch|grinder")
  local _v = THREE.Vector3.new()
  local Welders = R.class("Welders")
  Welders.constructor = function(self, mgr)
    self.mgr = mgr
    self.list = {}
    self.buzz = 0
    self.day = -1
  end
  Welders.init = function(self)
    local c = W.document:createElement("canvas")
    c.height = 64
    c.width = 64
    local x = c:getContext("2d")
    local g = x:createRadialGradient(32, 32, 0, 32, 32, 32)
    g:addColorStop(0, "#ffffff")
    g:addColorStop(0.18, "rgba(255,255,255,.85)")
    g:addColorStop(0.45, "rgba(255,255,255,.22)")
    g:addColorStop(1, "rgba(255,255,255,0)")
    x.fillStyle = g
    x:fillRect(0, 0, 64, 64)
    local map = texFromCanvas(nil, c, { ["repeat"] = false })
    local function glow(_, color, blending)
      if blending == nil then
        blending = THREE.AdditiveBlending
      end
      local s = THREE.Sprite.new(THREE.SpriteMaterial.new({ map = map, color = color, transparent = true, depthWrite = false, opacity = 0, blending = blending, toneMapped = blending == THREE.NormalBlending }))
      return s
    end
    R.forEach(R.filter(self.mgr.list, function(_, n) return n.def.weld end), function(_, n, i)
      local grind = n.def.weld == "grinder"
      local geo = THREE.BufferGeometry.new()
      geo:setAttribute("position", THREE.Float32BufferAttribute.new(table.create(N * 3, 0), 3))
      local sparks = THREE.Points.new(geo, THREE.PointsMaterial.new({ color = if grind then 16757575 else 16767370, size = if grind then 0.026 else 0.022, transparent = true, opacity = 0.95, depthWrite = false, blending = THREE.AdditiveBlending }))
      sparks.frustumCulled = false
      local fx = THREE.Group.new()
      local arc = glow(nil, if grind then 16752704 else 13625087)
      local halo = glow(nil, if grind then 16748592 else 9422079)
      local smoke = if grind then {} else R.map(({ 0, 1, 2 }), function(_) return glow(nil, 12172738, THREE.NormalBlending) end)
      fx:add(sparks, arc, halo, R.unpack(smoke))
      fx.visible = false
      self.mgr.scene:add(fx)
      halo.material.depthTest = false
      halo.renderOrder = 5
      local mask = armMesh(nil, "visor")
      mask.position.y = 0.073 * n.model.H
      mask.visible = false
      n.model.bones.head:add(mask)
      R.dyn(self.list, "push", {
        n = n,
        grind = grind,
        sparks = sparks,
        fx = fx,
        arc = arc,
        halo = halo,
        smoke = smoke,
        mask = mask,
        up = 0,
        k = 0,
        lit = 0,
        lookT = 0,
        seen = false,
        off = i * 2.7,
        at = THREE.Vector3.new(),
        p = R.A_from({ length = N }, function(_) return { x = 0, y = -99, z = 0, vx = 0, vy = 0, vz = 0, t = random() * 0.5 } end)
      })
    end)
  end
  Welders.there = function(self, n)
    local p = n.def.post
    return n.present and n.state == "idle" and n.goalKey == "stay:post" and n.pose == n.def.pose and hypot(n.pos.x - R.index(p, 0), n.pos.z - R.index(p, 1)) < 0.4
  end
  Welders.update = function(self, dt)
    local pp = G.player.pos
    local near = 99
    local how = nil
    for _, w in iter(self.list) do
      local n = w.n
      local m = n.model
      local there = self:there(n)
      local d = n.pos:distanceTo(pp)
      local cyc = math.fmod(G.time + R.num(w.off), 10.5)
      local _t1 = if T(there) then not ((n.talkT or nan) > 0) else there
      local busy = if T(_t1) then cyc < 8 else _t1
      if T(there) then
        m.arm = n.def.weld
      elseif m.arm == n.def.weld then
        m.arm = nil
      end
      if T(there) then
        m:set("weld", not ((n.talkT or nan) > 0))
        m:set("grind", if T(busy) then w.grind else busy)
      end
      w.k = damp(nil, w.k, if T(busy) then 1 else 0, 10, dt)
      w.up = damp(nil, w.up, if T(busy) then 0 else 1, 7, dt)
      w.mask.visible = there
      w.mask.rotation.x = -1.25 * R.num(w.up)
      local _t2 = if T(there) then (d or nan) < FAR else there
      local _t3 = if T(_t2) then m.prop else _t2
      local on = if T(_t3) then (w.k or nan) > 0.05 else _t3
      w.fx.visible = on
      if not T(on) then
        continue
      end
      if (d or nan) < near then
        near = d
        how = w
      end
      m.prop:updateWorldMatrix(true, false)
      w.at:copy(m.prop:localToWorld(_v:set(R.unpack(TIP[ix(n.def.weld)]))))
      local f = 0.55 + random() * 0.45
      local a = w.sparks.geometry.attributes.position
      local hx = math.sin(n.heading)
      local hz = math.cos(n.heading)
      local live = (w.k or nan) > 0.5
      local c = G.camera.position
      local _t4 = w.lookT - dt
      w.lookT = _t4
      if _t4 <= 0 then
        w.lookT = 0.2
        w.seen = G.physics:lineOfSight(c.x, c.y, c.z, w.at.x, w.at.y + 0.35, w.at.z)
      end
      w.lit = damp(nil, w.lit, if T(w.seen) then w.k else 0, 9, dt)
      _v:subVectors(c, w.at):setLength(0.14)
      w.arc.position:copy(w.at):add(_v)
      w.arc.scale:setScalar((if (w.grind or 0) ~= 0 then 0.2 else 0.62) * (0.7 + f * 0.4))
      w.arc.material.opacity = w.k * (0.6 + 0.4 * f)
      w.halo.position:copy(w.at)
      w.halo.scale:setScalar((if (w.grind or 0) ~= 0 then 0.9 else 3.4) * (0.8 + f * 0.3))
      w.halo.material.opacity = (if (w.grind or 0) ~= 0 then 0.3 else 0.42) * f * w.lit
      R.forEach(w.smoke, function(_, s, i)
        local u = math.fmod(G.time * 0.32 + i / 3, 1)
        s.position:set(w.at.x + math.sin(u * 4 + i) * 0.08, w.at.y + 0.1 + u * 1.3, w.at.z + math.cos(u * 3 + i) * 0.08)
        s.scale:setScalar(0.22 + u * 0.55)
        s.material.opacity = 0.2 * math.sin(math.pi * u) * w.k
      end)
      R.forEach(w.p, function(_, q, i)
        q.t -= dt
        if (q.t or nan) <= 0 then
          if not live then
            q.y = -99
            q.t = 0.1
          else
            q.x = w.at.x
            q.y = w.at.y
            q.z = w.at.z
            q.t = 0.12 + random() * (if (w.grind or 0) ~= 0 then 0.34 else 0.4)
            local u = random() * 6.28
            local r = if (w.grind or 0) ~= 0 then 0.5 else 1.3 * random()
            local v = if (w.grind or 0) ~= 0 then 3 + random() * 2.4 else 0
            q.vx = math.cos(u) * r + hx * v
            q.vz = math.sin(u) * r + hz * v
            q.vy = (if (w.grind or 0) ~= 0 then 0.2 else 0.7) + random() * 1.3
          end
        else
          q.vy -= 9.8 * (dt or nan)
          q.x += q.vx * (dt or nan)
          q.y += q.vy * (dt or nan)
          q.z += q.vz * (dt or nan)
          if q.y < n.pos.y + 0.02 and q.y > -50 then
            q.y = n.pos.y + 0.02
            q.vy = math.abs(q.vy) * 0.35
          end
        end
        a:setXYZ(i, q.x, q.y, q.z)
      end)
      a.needsUpdate = true
    end
    local _t5 = self.buzz - dt
    self.buzz = _t5
    if _t5 <= 0 and T(how) and near < 26 and not G.cutCam then
      local v = math.pow(1 - near / 26, 1.6) * how.k
      if (how.grind or 0) ~= 0 then
        self.buzz = 0.16
        G.audio:tone(640 + random() * 60, 0.2, { type = "sawtooth", vol = 0.02 * v })
        G.audio:noise(0.2, { vol = 0.07 * v, freq = 5200, q = 0.8 })
      else
        self.buzz = 0.05 + random() * 0.07
        G.audio:noise(0.05 + random() * 0.05, { vol = (0.05 + random() * 0.09) * v, freq = 2400 + random() * 3200, q = 0.7 })
        G.audio:tone(100, 0.12, { type = "sawtooth", vol = 0.014 * v })
      end
    end
    if T(how) and near < 8 and self.day ~= G.clock.day and not G.cutCam and G.player.control then
      self.day = G.clock.day
      G.hud:notify("⚡ <b>ระวังแสงเชื่อม</b> อย่ามองจ้องด้วยตาเปล่านะ", "", 4)
    end
  end
  E.Welders = Welders
end
