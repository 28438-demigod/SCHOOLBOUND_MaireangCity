-- Made from the web game's src/game/rings.js by roblox/tools/build.mjs. Change that file, not this one.
--!nocheck
--!nolint
return function(R, M, W)
local E = M["game/rings"]
local len, ix, T, S, add, iter, nan = R.len, R.ix, R.T, R.S, R.add, R.iter, 0 / 0
local function round(x) return math.floor(x + 0.5) end
local function trunc(x) return x < 0 and math.ceil(x) or math.floor(x) end
local function hypot(a, b) return math.sqrt(a * a + b * b) end
local random = R.random
  local THREE = M["lib/three"]
  local G = M["core/game"].G
  local clamp = M["core/util"].clamp
  local el = M["core/util"].el
  local fmtMoney = M["core/util"].fmtMoney
  local HAIR_CHOICES = M["entities/humanoid"].HAIR_CHOICES
  local HAIR_GOLF = M["entities/humanoid"].HAIR_GOLF
  local OUTFITS = M["entities/humanoid"].OUTFITS
  local saveGame = M["game/state"].saveGame
  local function flat(_, color, opacity)
    return THREE.MeshBasicMaterial.new({
      color = color,
      transparent = true,
      opacity = opacity,
      side = THREE.DoubleSide,
      depthWrite = false,
      fog = false,
      polygonOffset = true,
      polygonOffsetFactor = -2,
      polygonOffsetUnits = -4
    })
  end
  local function disc(_, r0, r1) return THREE.RingGeometry.new(r0, r1, 48):rotateX(-math.pi / 2) end
  local function makeRing(self, scene, x, y, z, r)
    if r == nil then
      r = 1.2
    end
    local g = THREE.Group.new()
    g:add(THREE.Mesh.new(disc(nil, 0.001, r * 0.8), flat(nil, 16718362, 0.55)), THREE.Mesh.new(disc(nil, r * 0.8, r * 0.92), flat(nil, 16777215, 1)), THREE.Mesh.new(disc(nil, r * 0.92, r), flat(nil, 16718362, 0.95)))
    R.forEach(g.children, function(_, m, i)
      m.position.y = 0.06 + i * 0.002
      m.renderOrder = 5
    end)
    g.position:set(x, if G.physics then G.physics:groundAt(x, z, y + 0.6) else y, z)
    scene:add(g)
    return g
  end
  E.makeRing = makeRing
  local function pulse(_, ring) ring.children[1].material.opacity = 0.5 + math.sin(G.time * 3) * 0.16 end
  E.pulse = pulse
  local OUTFIT_SHOP = { { "scout", 350, "ชุดลูกเสือ (ม.ต้น)" }, { "house", 180, "ชุดคณะสี (ครบ 4 สี)" }, { "suit", 900, "สูท" }, { "casual", 500, "ชุดไปรเวท" } }
  E.OUTFIT_SHOP = OUTFIT_SHOP
  local Rings = R.class("Rings")
  Rings.constructor = function(self, scene)
    local W_ = G.world
    local wc = W_.rooms:get("toiletM").center
    local b = W_.spots.barber
    self.items = { { id = "wardrobe", pos = wc, r = 0.55, icon = "👕", color = "#ff4a4a", open = function(_) return true end, run = function(_) return self:wardrobe() end }, {
      id = "barber",
      pos = b.ring,
      r = 0.75,
      icon = "💈",
      color = "#ff4a4a",
      open = function(_)
      local n = G.npcs:get("golf")
      return n.present and n.state == "sit" and n.goalKey == "barber"
    end,
      run = function(_) return self:barber() end
    } }
    for _, it in iter(self.items) do
      it.mesh = makeRing(nil, R.unpack(R.join_(false, scene, true, it.pos, false, it.r)))
      it.pos = it.mesh.position:toArray()
    end
  end
  Rings.update = function(self, blips)
    local p = G.player
    for _, it in iter(self.items) do
      local open = it:open()
      local d = hypot(p.pos.x - it.pos[1], p.pos.z - it.pos[3])
      local level = math.abs(p.pos.y - it.pos[2]) < 1
      it.mesh.visible = if (open or 0) ~= 0 then not self.trying else open
      if p.control and (d > it.r + 0.45 or not level) then
        it.asked = false
      end
      if not (open and open ~= 0) then
        continue
      end
      pulse(nil, it.mesh)
      R.dyn(blips, "push", { x = it.pos[1], y = it.pos[2], z = it.pos[3], color = it.color, icon = it.icon })
      if it.asked or d > (it.r or nan) or not level or not p.control or T(p.vehicle) or T(p.seat) or (p.down or 0) ~= 0 or (p.roll or 0) ~= 0 or T(G.ui.modal) or (G.conduct.busy or 0) ~= 0 or (G.conduct.stars or 0) ~= 0 then
        continue
      end
      it.asked = true
      it:run()
    end
  end
  Rings.pose = function(self, cam, look)
    local p = G.player
    local hud = G.hud.root.classList
    p.control = false
    p.forceShowHead = true
    p.seatLocked = true
    self.turned = 0
    self.trying = true
    hud:add("trying")
    local function shift(_)
      local m = W.document:querySelector(".menu.side")
      local r = if T(m) then m:getBoundingClientRect() else m
      return if T(r) then -r.right / 2 else 0
    end
    G.cutCam = { pos = cam, look = look, snap = true, shift = shift }
    return function(_)
      self.trying = false
      G.cutCam = nil
      G.camera:clearViewOffset()
      hud:remove("trying")
      p.model.lookYaw = 0
      p.forceShowHead = false
      p.seatLocked = false
      p.control = true
    end
  end
  Rings.turn = function(self, by)
    local p = G.player
    if T(p.seat) then
      self.turned = clamp(nil, self.turned + by, -1.35, 1.35)
      p.model.lookYaw = self.turned
    else
      local _t1 = p.heading + by
      p.heading = _t1
      p.yaw = _t1
    end
  end
  Rings.tryOn = function(self, _p2)
    local title = _p2.title
    local sub = _p2.sub
    local field = _p2.field
    local choices = _p2.choices
    local ok = _p2.ok
    local done = _p2.done
    local onChosen = _p2.onChosen
    local st = G.state
    local old = st.look[ix(field)]
    local kept = old
    local timer = 0
    local function wear(_, id)
      if G.player.look[ix(field)] ~= id then
        local seat = G.player.seat
        G.player:setLook(R.merge(st.look, { [ix(field)] = id }))
        if field == "hair" then
          G.audio:scissors()
        else
          G.audio:rustle()
        end
        if T(seat) then
          G.player.model:set("sit", true)
          G.player.model.lookYaw = self.turned
        end
      end
    end
    G.ui:menu({
      title = title,
      sub = sub,
      ok = ok,
      name = "tryon",
      start = math.max(0, R.findIndex(choices, function(_, _p3)
      local id = _p3[1]
      return id == old
    end)),
      onFocus = function(_, it)
      W.clearTimeout(nil, timer)
      timer = W.setTimeout(nil, function(_)
        if G.ui.modal == "tryon" then
          wear(nil, it.id)
        end
      end, 90)
    end,
      items = R.dyn(choices, "map", function(_, _p4)
      local id, c = _p4[1], _p4[2]
      return R.nul({
        id = id,
        label = c.label,
        price = c.price or nil,
        right = if id == old then "ใช้อยู่" else nil,
        desc = if T(c.desc) then c.desc else "",
        disabled = c.price ~= nil and (st.money or nan) < (c.price or nan),
        onSelect = function(_)
        if c.price ~= nil then
          st.money -= c.price
          R.dyn(st.outfitsOwned, "push", if T(c.owns) then c.owns else id)
          G.audio:cash()
        end
        kept = id
      end
      }, "right")
    end),
      onClose = function(_)
      W.clearTimeout(nil, timer)
      st.look[ix(field)] = kept
      wear(nil, kept)
      done(nil)
      if kept ~= old then
        G.audio:success()
        onChosen(nil, R.find(choices, function(_, _p5)
          local id = _p5[1]
          return id == kept
        end)[2].label)
        saveGame(nil, st)
      end
    end
    })
    local pad = el(nil, "div", "trypad", "<span>↔ ลากเพื่อหมุนดู</span>")
    local x = nil
    pad:addEventListener("pointerdown", function(_, e)
      x = e.clientX
      pad:setPointerCapture(e.pointerId)
    end)
    pad:addEventListener("pointermove", function(_, e)
      if x ~= nil then
        self:turn((e.clientX - x) * 0.012)
        x = e.clientX
      end
    end)
    for _, k in { "pointerup", "pointercancel" } do
      pad:addEventListener(k, function(_) x = nil end)
    end
    G.ui.layer:prepend(pad)
  end
  Rings.wardrobe = function(self)
    local p = G.player
    local _t6 = R.arr(self.items[1].pos)
    local x, y, z = _t6[1], _t6[2], _t6[3]
    local door = G.world.nav.nodes[ix(G.world.rooms:get("toiletM").nodes.corr)]
    local h = math.atan2(door.x - x, door.z - z)
    local ux = math.sin(h)
    local uz = math.cos(h)
    p:spawn(x - ux * 0.25, y, z - uz * 0.25, h)
    local done = self:pose({ x + ux * 1.15, y + 1.45, z + uz * 1.15 }, { x - ux * 0.25, y + 0.98, z - uz * 0.25 })
    p.stamina = 100
    G.audio:splash()
    G.audio:zip()
    local shop = R.Map.new(OUTFIT_SHOP)
    local function setOf(_, id)
      local _t7 = OUTFITS[ix(id)].set
      return if T(_t7) then _t7 else id
    end
    local function has(_, id) return R.includes(G.state.outfitsOwned, setOf(nil, id)) end
    self:tryOn({
      title = "เปลี่ยนชุด",
      sub = "เงินของคุณ " .. S(fmtMoney(nil, G.state.money)),
      field = "outfit",
      ok = "ใส่ชุดนี้",
      done = done,
      choices = R.map(R.O_keys(OUTFITS), function(_, id)
      return { id, if has(nil, id) then { label = OUTFITS[ix(id)].label } else {
        label = "🔒 " .. S(OUTFITS[ix(id)].label),
        price = shop:get(setOf(nil, id)),
        owns = setOf(nil, id),
        desc = if T(OUTFITS[ix(id)].set) then "ซื้อครั้งเดียว ได้ครบทุกสี" else "ซื้อครั้งเดียว ใส่ได้ตลอด"
      } }
    end),
      onChosen = function(_, label) return G.hud:notify("เปลี่ยนเป็น " .. R.replace(label, "🔒 ", "")) end
    })
  end
  Rings.barber = function(self)
    local p = G.player
    local N = G.npcs
    local golf = N:get("golf")
    local b = G.world.spots.barber
    local seat = G.world.rooms:get("barber").seats[1]
    local ring = self.items[2].pos
    p:sitAt(seat)
    p.model:set("sit", true)
    N:goNow(golf)
    local back = self:pose({ b.cam[1], seat.y + 1.42, b.cam[3] }, { b.look[1], seat.y + 1.14, b.look[3] })
    G.hud:subtitle("กอล์ฟ บาร์เบอร์", "นั่งเลยเพื่อน วันนี้เอาทรงไหน?", 3)
    self:tryOn({
      title = "กอล์ฟบาร์เบอร์",
      sub = "ตัดฟรี · ⭐ มีที่กอล์ฟที่เดียว",
      field = "hair",
      ok = "ตัดทรงนี้",
      choices = R.join_(true, R.map(R.O_entries(HAIR_GOLF), function(_, _p8)
      local id, label = _p8[1], _p8[2]
      return { id, { label = "⭐ " .. S(label) } }
    end), true, R.map(R.O_entries(HAIR_CHOICES), function(_, _p9)
      local id, label = _p9[1], _p9[2]
      return { id, { label = label } }
    end)),
      done = function(_)
      p:stand()
      back(nil)
      p:spawn(ring[1], ring[2], ring[3], seat.h + math.pi)
    end,
      onChosen = function(_, label) return G.hud:subtitle("กอล์ฟ บาร์เบอร์", "ทรง" .. R.replace(label, "⭐ ", "") .. " เรียบร้อย หล่อเฉย! อย่าบอกครูนะว่าใครตัด", 3) end
    })
  end
  E.Rings = Rings
end
