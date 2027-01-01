-- Made from the web game's src/game/drops.js by roblox/tools/build.mjs. Change that file, not this one.
--!nocheck
--!nolint
return function(R, M, W)
local E = M["game/drops"]
local len, ix, T, S, add, iter, nan = R.len, R.ix, R.T, R.S, R.add, R.iter, 0 / 0
local function round(x) return math.floor(x + 0.5) end
local function trunc(x) return x < 0 and math.ceil(x) or math.floor(x) end
local function hypot(a, b) return math.sqrt(a * a + b * b) end
local random = R.random
  local THREE = M["lib/three"]
  local mergeGeometries = M["lib/three"].mergeGeometries
  local G = M["core/game"].G
  local PUPILS = M["entities/npc"].PUPILS
  local glowTex = M["entities/models"].glowTex
  local litMat = M["lib/builder"].litMat
  local FONT = M["lib/textures"].FONT
  local saveGame = M["game/state"].saveGame
  local moneyMat = M["lib/shapes"].moneyMat
  local heap = M["lib/shapes"].heap
  local SURE = R.ord({ ta = 75, paipk = 100, mek = 10, tareddog = 50, emonew = 200, khaitit = 1 }, "ta|paipk|mek|tareddog|emonew|khaitit")
  local NONE = 0.1
  local STAY = 120
  local MOST = 24
  local function between(_, a, b) return a + math.floor(random() * (b - a + 1)) end
  local function year(_, n)
    local m = R.re("^ม\\.(\\d)", ""):exec(if T(n.title) then n.title else "")
    return if T(m) then R.num(m[2]) else if n.def.junior or (n.def.cls or nan) < 6 then 1 else 6
  end
  local function purse(self, n)
    if SURE[ix(n.id)] ~= nil then
      return SURE[ix(n.id)]
    end
    if R.includes(PUPILS, n.type) then
      return if random() < NONE then 0 else if year(nil, n) < 4 then between(nil, 10, 20) else between(nil, 15, 30)
    end
    return if R.includes(({ "villager", "shopkeeper", "vendor" }), n.type) then between(nil, 20, 50) else nil
  end
  E.purse = purse
  local CELL = R.ord({ [101] = { 0, 0 }, [51] = { 1, 0 }, [21] = { 0, 1 } }, "100|50|20")
  local mat = nil
  local glow = nil
  local function cut(_, g, f)
    local u = g.attributes.uv
    do
      for i = 0, math.ceil(u.count) - 1 do
        u:setXY(i, R.unpack(f(nil, u:getX(i), u:getY(i))))
      end
    end
    return g
  end
  local geos = {}
  local tags = {}
  local function tagMat(self, k)
    if tags[ix(k)] then
      return tags[ix(k)]
    end
    local c = W.document:createElement("canvas")
    c.width = 128
    c.height = 64
    local x = c:getContext("2d")
    x.font = "900 44px " .. S(FONT)
    x.textAlign = "center"
    x.textBaseline = "middle"
    x.lineWidth = 9
    x.lineJoin = "round"
    x.strokeStyle = "#0c2412"
    x:strokeText("฿" .. S(k), 64, 34)
    x.fillStyle = "#9dffae"
    x:fillText("฿" .. S(k), 64, 34)
    local t = THREE.CanvasTexture.new(c)
    t.colorSpace = THREE.SRGBColorSpace
    local _t1 = THREE.SpriteMaterial.new({ map = t, transparent = true, depthWrite = false, fog = false })
    tags[ix(k)] = _t1
    return _t1
  end
  local Drops = R.class("Drops")
  Drops.constructor = function(self, scene)
    self.scene = scene
    self.list = {}
    self.wait = {}
    G:on("newDay", function(_) return self:clear() end)
  end
  Drops.clear = function(self)
    for _, d in iter(self.list) do
      self:away(d)
    end
    self.list = {}
    self.wait = {}
  end
  Drops.away = function(self, d) self.scene:remove(d.g) end
  Drops.from = function(self, n)
    local k = purse(nil, n)
    if k == nil then
      return
    end
    if not T(k) then
      G.hud:notify("<b class=\"beggar\">ยาจก" .. S(n.name) .. "</b> ไม่มีตังติดตัวสักบาท", "broke", 3.5)
      return
    end
    R.dyn(self.wait, "push", { n = n, k = k, t = 0.7 })
  end
  Drops.lay = function(self, n, k)
    local p = G.player.pos
    local a = math.atan2(p.x - n.pos.x, p.z - n.pos.z)
    local at = { x = n.pos.x + math.sin(a) * 0.45, z = n.pos.z + math.cos(a) * 0.45 }
    G.physics:resolveCircle(at, 0.25, n.pos.y + 0.3, n.pos.y + 1.2)
    local y = G.physics:groundAt(at.x, at.z, n.pos.y + 0.5)
    local g = THREE.Group.new()
    local _t4 = heap(nil, k)
    local _t3 = mat
    if not T(_t3) then
      local _t2 = moneyMat(nil)
      mat = _t2
      _t3 = _t2
    end
    local money = THREE.Mesh.new(_t4, _t3)
    glow = glow or THREE.SpriteMaterial.new({ map = glowTex(nil), color = "#8dffa0", transparent = true, opacity = 0.5, depthWrite = false, blending = THREE.AdditiveBlending, fog = false })
    local shine = THREE.Sprite.new(glow)
    local tag = THREE.Sprite.new(tagMat(nil, k))
    shine.scale:setScalar(0.9)
    shine.position.y = 0.12
    tag.scale:set(0.5, 0.25, 1)
    tag.position.y = 0.5
    g:add(money, shine, tag)
    g.position:set(at.x, y, at.z)
    self.scene:add(g)
    R.dyn(self.list, "push", { g = g, k = k, t = 0, tag = tag, name = n.name })
    if len(self.list) > MOST then
      self:away(R.shift(self.list))
    end
  end
  Drops.update = function(self, dt)
    for _, w in R.arr(self.wait, true) do
      local _t5 = w.t - dt
      w.t = _t5
      if _t5 <= 0 and (w.n.fly == nil or (w.t or nan) < -3) then
        R.splice(self.wait, R.indexOf(self.wait, w), 1)
        self:lay(w.n, w.k)
      end
    end
    local p = G.player
    if glow then
      glow.opacity = 0.4 + math.sin(G.time * 4) * 0.15
    end
    for _, d in R.arr(self.list, true) do
      d.t += dt
      local q = d.g.position
      local far = hypot(q.x - p.pos.x, q.z - p.pos.z)
      d.tag.visible = far < 14
      d.tag.position.y = 0.5 + math.sin(G.time * 3) * 0.04
      d.g.visible = far < 45 and (STAY - d.t > 10 or math.sin(d.t * 9) > -0.3)
      local got = (d.t or nan) > 0.25 and far < 1.05 and math.abs(q.y - p.pos.y) < 1.2 and p.control and not T(p.vehicle) and not ((p.down or 0) ~= 0) and (p.health or nan) > 0
      if not got and (d.t or nan) < STAY then
        continue
      end
      R.splice(self.list, R.indexOf(self.list, d), 1)
      self:away(d)
      if got then
        G.state.money += d.k
        G.audio:cash()
        saveGame(nil, G.state)
      end
    end
  end
  E.Drops = Drops
end
