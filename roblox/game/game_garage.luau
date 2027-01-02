-- Made from the web game's src/game/garage.js by roblox/tools/build.mjs. Change that file, not this one.
--!nocheck
--!nolint
return function(R, M, W)
local E = M["game/garage"]
local len, ix, T, S, add, iter, nan = R.len, R.ix, R.T, R.S, R.add, R.iter, 0 / 0
local function round(x) return math.floor(x + 0.5) end
local function trunc(x) return x < 0 and math.ceil(x) or math.floor(x) end
local function hypot(a, b) return math.sqrt(a * a + b * b) end
local random = R.random
  local G = M["core/game"].G
  local clamp = M["core/util"].clamp
  local fmtMoney = M["core/util"].fmtMoney
  local pic = M["ui/icons"].pic
  local Vehicle = M["entities/vehicle"].Vehicle
  local SPECS = M["entities/vehicle"].SPECS
  local COATS = M["entities/vehicle"].COATS
  local INKS = M["entities/vehicle"].INKS
  local settle = M["entities/chassis"].settle
  local makeRing = M["game/rings"].makeRing
  local pulse = M["game/rings"].pulse
  local room = M["game/fleet"].room
  local saveGame = M["game/state"].saveGame
  local CARS = { { "wave125", 3000, 5 }, { "yaris", 10000, 6 }, { "fourdoor", 20000, 2 }, { "harley", 50000, 1 }, { "civicx", 40000, 0 }, { "fortuner", 40000, 0 }, { "porsche", 100000, 7 } }
  E.CARS = CARS
  local STOCK = "แบบเดิม"
  local PARTS = { { "c", "สีรถ", (R.map(COATS, function(_, q) return { q[2], 500 } end)) }, { "e", "แต่งเครื่อง", { { STOCK, 0 }, { "ขั้น 1 · เร็วขึ้น 5%", 2000 }, { "ขั้น 2 · เร็วขึ้น 10%", 5000 }, { "ขั้น 3 · เร็วขึ้น 15%", 9000 } } }, { "r", "แม็ก", { { STOCK, 0 }, { "ดำห้าก้าน", 1200 }, { "ทองลายซี่", 2500 }, { "เงินสิบก้าน", 1800 }, { "ขาวหกก้าน", 1500 }, { "แดงแปดก้าน", 2000 } } }, { "l", "โหลดต่ำ", { { STOCK, 0 }, { "เตี้ยนิด ๆ", 800 }, { "เตี้ยติดดิน", 1500 } } }, { "d", "ลายรถ", { { "ไม่มีลาย", 0 }, { "คาดคู่", 700 }, { "คาดข้าง", 700 }, { "ตาหมากรุก", 700 }, { "เปลวไฟ", 900 }, { "กรงเล็บ", 900 } } }, { "dc", "สีของลาย", (R.map(INKS, function(_, q) return { q[2], 200 } end)) }, { "p", "ท่อ", { { STOCK, 0 }, { "ท่อสปอร์ต", 900 }, { "ไทเทเนียมปลายรุ้ง", 1800 }, { "ท่อซิ่ง", 1400 } } } }
  local MIX = R.map(PARTS, function(_, q) return { q[1], len(q[3]) } end)
  local function encode(_, t)
    return R.reduce(MIX, function(_, n, _p1)
      local k, m = _p1[1], _p1[2]
      local _t3 = n * m
      local _t2 = t[ix(k)]
      return _t3 + (if T(_t2) then _t2 else 0)
    end, 0)
  end
  E.encode = encode
  local function decode(self, n)
    local t = {}
    do
      for i = len(MIX) - 1, 0, -1 do
        local _t4 = MIX[i + 1]
        local k, m = _t4[1], _t4[2]
        t[ix(k)] = math.fmod(n, m)
        n = math.floor(n / m)
      end
    end
    return t
  end
  E.decode = decode
  local function tidy(_, t)
    local o = {}
    for _, _t5 in iter(MIX) do
      local k, m = _t5[1], _t5[2]
      local _t7
      if T(t) then
        local _t6 = t[ix(k)]
        _t7 = math.floor(if T(_t6) then _t6 else 0)
      else
        _t7 = 0
      end
      local v = _t7
      o[ix(k)] = if v >= 0 and v < (m or nan) then v else 0
    end
    return o
  end
  local function el(_, tag, cls, html)
    if cls == nil then
      cls = ""
    end
    if html == nil then
      html = ""
    end
    local e = W.document:createElement(tag)
    if cls ~= "" then
      e.className = cls
    end
    e.innerHTML = html
    return e
  end
  local function pick(_, a) return a[math.floor(random() * #a) + 1] end
  local Garage = R.class("Garage")
  Garage.constructor = function(self, scene)
    local _t8 = G.world.spots.farm.tune
    self.at = _t8
    local q = _t8
    self.n = G.npcs:get("it")
    self.ring = makeRing(nil, scene, q.x, G.terrain:h(q.x, q.z), q.z, q.r, true)
    self.v = nil
    self.st = G.state
    self.told = nil
    self.cur = nil
    self.busy = false
    local repairs = G.interact.riding
    G.interact.riding = function(_) return self:offer() or repairs(nil) end
  end
  Garage.owned = function(self, kind) return not not (T(G.state.cars) and T(G.state.cars[ix(kind)])) end
  Garage.get_out = function(self) return if T(self.v) and R.indexOf(G.vehicles.list, self.v) >= 0 then self.v else nil end
  Garage.buy = function(self, kind)
    local c = R.find(CARS, function(_, q) return q[1] == kind end)
    local s = G.state
    if not c or self:owned(kind) or (s.money or nan) < (c[2] or nan) then
      return false
    end
    s.money -= c[2]
    s.cars = R.merge(if T(s.cars) then s.cars else {}, { [ix(kind)] = tidy(nil, { c = c[3] }) })
    saveGame(nil, s)
    G.audio:cash()
    return true
  end
  Garage.away = function(self)
    local v = self.out
    self.v = nil
    if not T(v) then
      return
    end
    if v.driver == G.player then
      G.vehicles:exit(G.player, true)
    end
    G.audio:engineStop(v.id)
    G.vehicles.wrecks:mend(v)
    G.vehicles:remove(v)
  end
  Garage.cannot = function(self)
    local p = G.player
    if T(p.vehicle) or p.mount then
      return "ลงจากรถก่อน แล้วค่อยเรียกรถ"
    end
    if (p.roll or 0) ~= 0 or p.climb or (p.down or 0) ~= 0 or not p.control or (T(p.seat) and T(p.seat.cab)) or (G.conduct.busy or 0) ~= 0 or (T(G.bout) and T(G.bout.on)) or (self.busy or 0) ~= 0 then
      return "ตอนนี้ยังเรียกรถไม่ได้"
    end
    if G.farm:here(p.pos) then
      return "รถเข้ามาถึงบ้านไม่ได้ ต้องเรียกในเมือง"
    end
    return nil
  end
  Garage.place = function(self, kind)
    local S_ = SPECS[ix(kind)]
    local p = G.player
    local P = G.physics
    local y = p.pos.y
    local yaw = p.heading
    local half = S_.half + 0.25
    local function good(_, x, z, h, first)
      local fx = math.sin(h)
      local fz = math.cos(h)
      if G.vehicles:beyond(x, z) then
        return false
      end
      for _, k in { 0, 1, -1, 0.5, -0.5 } do
        local X = x + fx * k * (S_.nose - 0.3)
        local Z = z + fz * k * (S_.nose - 0.3)
        local g = P:groundAt(X, Z, y + 0.9)
        if math.abs(g - y) > 1.1 or not ((P:free(X, add(g, 0.15), Z, half, 1.5) or 0) ~= 0) or P:ceilingAt(X, Z, add(g, 1.2)) < add(g, 12) then
          return false
        end
      end
      for _, v in iter(G.vehicles.list) do
        if hypot(v.pos.x - x, v.pos.z - z) < v.spec.nose * 0.75 + S_.nose * 0.75 + 0.5 and math.abs(v.pos.y - y) < 3 then
          return false
        end
      end
      if first then
        for _, n in iter(G.npcs.list) do
          if n.present and math.abs(n.pos.x - x) < 4 and math.abs(n.pos.z - z) < 4 then
            local a = (n.pos.x - x) * fz - (n.pos.z - z) * fx
            local b = (n.pos.x - x) * fx + (n.pos.z - z) * fz
            if math.abs(a) < S_.half + 0.4 and math.abs(b) < S_.nose + 0.5 then
              return false
            end
          end
        end
      end
      return P:lineOfSight(p.pos.x, y + 1.4, p.pos.z, x, y + 1.4, z)
    end
    for _, first in { true, false } do
      for _, d in { S_.half + 1.3, 3.5, 5, 7, 9.5, 12.5 } do
        for _, a in { -1.57, 1.57, -0.8, 0.8, 0, -2.3, 2.3, 3.14 } do
          local x = p.pos.x + math.sin(yaw + a) * d
          local z = p.pos.z + math.cos(yaw + a) * d
          for _, t in { 0, 1.57, 0.8, -0.8 } do
            local h = yaw + t
            local near = math.abs((p.pos.x - x) * math.cos(h) - (p.pos.z - z) * math.sin(h)) < S_.half + 0.45 and math.abs((p.pos.x - x) * math.sin(h) + (p.pos.z - z) * math.cos(h)) < S_.nose + 0.45
            if not near and good(nil, x, z, h, first) then
              return { x, z, h }
            end
          end
        end
      end
    end
    return nil
  end
  Garage.call = function(self, kind)
    local why = self:cannot()
    if (why and why ~= "") then
      G.audio:fail()
      G.hud:notify(why, "bad", 3)
      return false
    end
    local old = self.out
    local was = if T(old) then { old.pos.x, old.pos.z } else nil
    if T(old) then
      old.pos.x += 5000
    end
    local at = self:place(kind)
    if T(old) then
      old.pos.x = was[1]
    end
    if not at then
      G.audio:fail()
      G.hud:notify("ตรงนี้ไม่มีที่ให้รถจอด ออกไปที่โล่งก่อน", "bad", 3)
      return false
    end
    self:away()
    local _t9 = Vehicle.new(kind, "#ffffff", at[1], at[2], at[3], { tune = tidy(nil, G.state.cars[ix(kind)]), owner = "me", y = G.physics:groundAt(at[1], at[2], G.player.pos.y + 0.9) })
    self.v = _t9
    local v = _t9
    G.vehicles:add(v)
    G.audio:horn(if T(v.spec.car) then "car" else "bike")
    G.audio:door()
    G.hud:notify("🚗 <b>" .. S(v.name) .. "</b> มาจอดข้าง ๆ แล้ว", "good", 3)
    return true
  end
  Garage.page = function(self, ui)
    local body = ui.body
    local s = G.state
    body.innerHTML = "<div class=\"ig-head\"><b>รถ</b><small>เงินของคุณ " .. S(fmtMoney(nil, s.money)) .. "</small></div>"
    local l = el(nil, "div", "plist")
    local rows = R.map(CARS, function(_, _p10)
      local kind, price = _p10[1], _p10[2]
      local S_ = SPECS[ix(kind)]
      local has = self:owned(kind)
      local e = el(nil, "div", "pitem ig-row car-row")
      local seats = room(nil, { kind = kind, spec = S_ })
      local function show(_, right, sure)
        if sure == nil then
          sure = false
        end
        local t = if has then tidy(nil, s.cars[ix(kind)]) else nil
        local max = round(S_.max * 3.6 * (1 + 0.05 * (if t then t.e else 0)))
        e.innerHTML = "<span class=\"ig-av\"><i style=\"background:" .. (if has then "#2fae62" else "#5b6470") .. "\">" .. S(pic(nil, if T(S_.car) then "car" else "moto")) .. "</i></span><span class=\"who\"><b>" .. S(S_.name) .. "</b><small>" .. S(max) .. " กม./ชม.<br>" .. (if T(seats) then "ซ้อนได้ " .. S(seats) .. " คน" else "ซ้อนไม่ได้") .. "</small></span><span class=\"price\">" .. right .. "</span>"
        e.classList:toggle("sure", sure)
      end
      local function calm(_) return show(nil, if has then "เรียกรถ" else fmtMoney(nil, price)) end
      calm(nil)
      e.onclick = function(_)
        if has then
          if self:call(kind) then
            ui:close()
          end
          return
        end
        if (s.money or nan) < (price or nan) then
          G.audio:fail()
          show(nil, "เงินไม่พอ")
          W.setTimeout(nil, calm, 1600)
          return
        end
        if not e.classList:contains("sure") then
          G.audio:click()
          show(nil, "กดอีกครั้งเพื่อซื้อ", true)
          W.setTimeout(nil, function(_)
            if e.classList:contains("sure") then
              calm(nil)
            end
          end, 4000)
          return
        end
        if self:buy(kind) then
          G.hud:notify("🚗 ซื้อ <b>" .. S(S_.name) .. "</b> แล้ว กด <b>เรียกรถ</b> ได้เลย", "money", 4)
          local top = body.scrollTop
          self:page(ui)
          body.scrollTop = top
        end
      end
      l:appendChild(e)
      return e
    end)
    body:appendChild(l)
    ui:setItems(rows)
  end
  Garage.get_open = function(self)
    local n = self.n
    local p = n.def.post
    return n.present and not T(n.out) and R.includes(({ "idle", "walk", "pause" }), n.state) and n.goalKey == "stay:post" and not n.scripted and hypot(n.pos.x - R.index(p, 0), n.pos.z - R.index(p, 1)) < 7
  end
  Garage.say = function(self, t)
    self.n:say(t, 3)
    G.hud:subtitle(self.n.name, t, 3)
  end
  Garage.offer = function(self)
    local v = G.player.vehicle
    if not T(v) or (self.busy or 0) ~= 0 or hypot(v.pos.x - self.at.x, v.pos.z - self.at.z) > self.at.r + 0.3 or not T(self.open) then
      self.told = nil
      return nil
    end
    if G.player.mount or v.tum or v.tip or (v.broken or 0) ~= 0 or math.abs(v.speed) > 3 or (G.conduct.stars or nan) > 3 then
      return nil
    end
    if v ~= self.out then
      if self.told ~= v then
        self.told = v
        self:say(pick(nil, { "คันนี้ไม่ใช่รถตัวเองนิ อิฐแต่งให้เฉพาะเจ้าของรถ", "ซื้อรถในแอปก่อน แล้วค่อยขับมาให้อิฐแต่ง" }))
      end
      return nil
    end
    if self.told ~= v then
      self.told = v
      self:say(pick(nil, { "มาแล้ว! คันนี้จะแต่งไหร ว่ามาเลย", "จอดในวงเลย เดี๋ยวอิฐจัดให้เท่ ๆ", "สี แม็ก ท่อ โหลดเตี้ย อิฐทำได้หมด" }))
    end
    if not self.cur or self.cur.v ~= v then
      self.cur = { v = v, label = "แต่งรถ", icon = "spanner", run = function(_) return self:start(v) end }
    end
    return self.cur
  end
  Garage.start = function(self, v)
    local P = G.player
    local rings = G.missions.rings
    self.busy = true
    v.speed = 0
    v.hold = true
    self.turn = v.heading + 0.75
    self.done = rings:pose({ 0, 0, 0 }, { 0, 0, 0 })
    self:look(v)
    if P.vehicle == v then
      P.model.mesh.visible = false
    end
    self:shop(v)
  end
  Garage.look = function(self, v)
    local S_ = v.spec
    local d = S_.nose * 1.2 + 1.9
    local y = v.pos.y
    local a = self.turn
    R.O_assign(G.cutCam, { pos = { v.pos.x + math.sin(a) * d, y + 1.35 + S_.nose * 0.16, v.pos.z + math.cos(a) * d }, look = { v.pos.x, y + S_.top * 0.42, v.pos.z } })
  end
  Garage.pad = function(self, v)
    local pad = el(nil, "div", "trypad", "<span>↔ ลากเพื่อหมุนดู</span>")
    local x = nil
    pad:addEventListener("pointerdown", function(_, e)
      x = e.clientX
      pad:setPointerCapture(e.pointerId)
    end)
    pad:addEventListener("pointermove", function(_, e)
      if x ~= nil and G.cutCam then
        self.turn -= (e.clientX - x) * 0.01
        x = e.clientX
        self:look(v)
      end
    end)
    for _, k in { "pointerup", "pointercancel" } do
      pad:addEventListener(k, function(_) x = nil end)
    end
    G.ui.layer:prepend(pad)
  end
  Garage.shop = function(self, v, at)
    if at == nil then
      at = 0
    end
    local next_ = -1
    local t = v.has
    G.ui:menu({
      title = "อิฐ การช่าง",
      sub = S(v.name) .. " · เงินของคุณ " .. S(fmtMoney(nil, G.state.money)),
      ok = "เลือก",
      name = "tunes",
      start = at,
      items = R.map(PARTS, function(_, _p11, i)
      local k, label, l = _p11[1], _p11[2], _p11[3]
      return { label = label, right = R.split(l[ix(t[ix(k)])][1], " · ")[1], onSelect = function(_) next_ = i end }
    end),
      onClose = function(_)
      if (next_ or nan) >= 0 and self.out == v and G.player.vehicle == v then
        self:part(v, next_)
      else
        self["end"](self, v)
      end
    end
    })
    self:pad(v)
  end
  Garage.part = function(self, v, i)
    local _t12 = PARTS[ix(i)]
    local k, label, l = _t12[1], _t12[2], _t12[3]
    local st = G.state
    local old = R.merge(v.has)
    local now = old[ix(k)]
    local kept = now
    local timer = 0
    local voice = v.spec.voice
    local function put(_, n)
      local was = v.spec.voice
      v:tune(R.merge(v.has, { [ix(k)] = n }, if k == "dc" and not ((old.d or 0) ~= 0) then { d = 2 } else {}))
      settle(nil, v)
      G.vehicles:sync(v, 0)
      if v.spec.voice ~= was and v.driver == G.player then
        G.audio:engineStop(v.id)
        G.audio:engineStart(v.id, v.spec.voice, true)
      end
      self:look(v)
    end
    if k == "dc" and not ((old.d or 0) ~= 0) then
      put(nil, now)
    end
    if k == "p" or k == "d" then
      local side = if k == "p" then 2.5 else 1.2
      self.turn = v.heading + side * (if k == "p" then -1 else 1)
      self:look(v)
    end
    G.ui:menu({
      title = label,
      sub = "เงินของคุณ " .. S(fmtMoney(nil, st.money)),
      ok = "ใช้แบบนี้",
      name = "tune",
      start = now,
      onFocus = function(_, it)
      W.clearTimeout(nil, timer)
      timer = W.setTimeout(nil, function(_)
        if G.ui.modal == "tune" then
          put(nil, it.id)
        end
      end, 90)
    end,
      items = R.dyn(l, "map", function(_, _p13, id)
      local name, price = _p13[1], _p13[2]
      return R.nul({
        id = id,
        label = name,
        price = if id == now then nil else price,
        right = if id == now then "ใช้อยู่" else nil,
        disabled = id ~= now and (st.money or nan) < (price or nan),
        onSelect = function(_) kept = id end
      }, "price|right")
    end),
      onClose = function(_)
      W.clearTimeout(nil, timer)
      if kept ~= now then
        st.money -= R.index(l, kept)[2]
        if T(R.index(l, kept)[2]) then
          G.audio:cash()
        end
        v:tune(R.merge(old, { [ix(k)] = kept }))
      else
        v:tune(old)
      end
      settle(nil, v)
      G.vehicles:sync(v, 0)
      if v.spec.voice ~= voice and v.driver == G.player then
        G.audio:engineStop(v.id)
        G.audio:engineStart(v.id, v.spec.voice, true)
      end
      if kept ~= now then
        st.cars = R.merge(if T(st.cars) then st.cars else {}, { [ix(v.kind)] = R.merge(v.has) })
        G.audio:chip(v.pos, true, 1)
        G.audio:success()
        saveGame(nil, st)
        self:say(pick(nil, { "เสร็จแล้ว! เท่กว่าเดิมอีก", "เรียบร้อย ไปอวดเพื่อนได้เลย", "โหย คันนี้สวยจัด", "งานละเอียด ดูดิ" }))
      end
      if self.out == v and G.player.vehicle == v then
        self:shop(v, i)
      else
        self["end"](self, v)
      end
    end
    })
    self:pad(v)
  end
  Garage["end"] = function(self, v)
    if not ((self.busy or 0) ~= 0) then
      return
    end
    self.busy = false
    v.hold = false
    self.told = v
    if self.done then
      self:done()
    end
    self.done = nil
  end
  Garage.update = function(self, dt, blips)
    if self.st ~= G.state then
      self:away()
      self.st = G.state
    end
    local open = self.open
    self.ring.visible = if T(open) then not ((self.busy or 0) ~= 0) else open
    if (open and open ~= "") then
      pulse(nil, self.ring)
      R.dyn(blips, "push", { x = self.at.x, y = self.ring.position.y, z = self.at.z, color = "#ff9a2e", icon = "spanner" })
    end
    local v = self.out
    if T(v) and G.player.vehicle ~= v then
      R.dyn(blips, "push", { x = v.pos.x, y = v.pos.y, z = v.pos.z, color = "#43d17a", icon = if T(v.spec.car) then "car" else "moto" })
    end
  end
  R.getters(Garage, { "out", "open" })
  E.Garage = Garage
end
