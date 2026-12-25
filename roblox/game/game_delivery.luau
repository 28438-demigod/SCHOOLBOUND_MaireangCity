-- Made from the web game's src/game/delivery.js by roblox/tools/build.mjs. Change that file, not this one.
--!nocheck
--!nolint
return function(R, M, W)
local E = M["game/delivery"]
local len, ix, T, S, add, iter, nan = R.len, R.ix, R.T, R.S, R.add, R.iter, 0 / 0
local function round(x) return math.floor(x + 0.5) end
local function trunc(x) return x < 0 and math.ceil(x) or math.floor(x) end
local function hypot(a, b) return math.sqrt(a * a + b * b) end
local random = R.random
  local G = M["core/game"].G
  local clamp = M["core/util"].clamp
  local damp = M["core/util"].damp
  local dampAngle = M["core/util"].dampAngle
  local angleDiff = M["core/util"].angleDiff
  local el = M["core/util"].el
  local fmtMoney = M["core/util"].fmtMoney
  local Vehicle = M["entities/vehicle"].Vehicle
  local letter = M["entities/vehicle"].letter
  local calm = M["entities/chassis"].calm
  local right = M["entities/chassis"].right
  local Humanoid = M["entities/humanoid"].Humanoid
  local armMesh = M["entities/arms"].armMesh
  local roadNearest = M["world/campus"].roadNearest
  local BIKES = M["game/roads"].BIKES
  local M_ = M["game/roads"].M
  local cell = M["game/roads"].cell
  local centre = M["game/roads"].centre
  local lay = M["game/roads"].lay
  local ROAD_SHOP = M["game/activities"].ROAD_SHOP
  local saveGame = M["game/state"].saveGame
  local function pick(_, a) return a[math.floor(random() * #a) + 1] end
  local OPEN = 360
  local CLOSE = 1215
  local COOK = 9
  local function flat(_, a, b) return hypot(a.x - b.x, a.z - b.z) end
  local Delivery = R.class("Delivery")
  Delivery.constructor = function(self)
    local _t1 = G.npcs:get("shopkeeper")
    self.n = _t1
    local n = _t1
    local rs = G.world.spots.roadShop
    self.door = { x = 0, y = 0, z = 0, round = true }
    self.roads = BIKES
    self.at = nil
    self.t = 0
    self.order = nil
    self.load = false
    local _t2 = G.vehicles:add(Vehicle.new("filano", "#3f9d6a", rs.park[1], rs.park[3], rs.h - math.pi / 2))
    self.v = _t2
    local v = _t2
    letter(nil, v, "ป้าจิ๊บ", "#f4f6f2", { { 0.26, 0.212, 0.575, -0.36, math.pi / 2 }, { 0.26, -0.212, 0.575, -0.36, -math.pi / 2 } })
    R.O_assign(v, { home = { v.pos.x, v.pos.y, v.pos.z, v.heading }, day = G.clock.day, keeper = n.id, words = "เอ้า นั่นรถป้า! ยืมแล้วเอามาคืนด้วยนะลูก!", rider = n })
    R.dyn(G.vehicles.prized, "push", v)
    local _t3 = Humanoid.new(R.merge(n.def.look, { helmet = "#f2ead6" }), true)
    v.riderModel = _t3
    local m = _t3
    m:set("ride", true)
    m.mesh.visible = false
    v.group:add(m.mesh)
    local _t4 = armMesh(nil, "lunch")
    v.bag = _t4
    local bag = _t4
    bag.position:set(0, 0.79, 0.27)
    bag.rotation.y = math.pi / 2
    bag.visible = false
    v.group:add(bag)
    G:on("timeSkip", function(_) return self:skip() end)
  end
  Delivery.begin = function(self)
    if T(self.at) then
      self:settle()
    end
    self.at = nil
    local o = G.state.order
    self.order = nil
    self.load = false
    if (o and o ~= "") then
      G.state.money += o.price
      G.state.order = nil
    end
  end
  Delivery.who = function(self)
    local p = G.player
    return if T(p.vehicle) then p.vehicle.pos else p.pos
  end
  Delivery.get_riding = function(self) return self.at == "ride" or self.at == "home" end
  Delivery.get_place = function(self) return if T(self.v.riderModel.mesh.visible) then self.v.pos else self.n.pos end
  Delivery.far = function(self, pos, d) return flat(nil, pos, self:who()) > d end
  Delivery.go = function(self, at)
    self.at = at
    self.t = 0
    self.goal = nil
    self.n.way = nil
  end
  Delivery.closed = function(self)
    local c = G.clock
    local n = self.n
    if (n.out or 0) ~= 0 or n.state == "fall" then
      return { "ไม่มีใครรับสาย" }
    end
    if ((c.minute or nan) < OPEN or (c.minute or nan) > CLOSE) and not T(self.at) then
      return { "ไม่มีใครรับสาย ร้านเปิด 06:00–20:15" }
    end
    if G.time - n.hurtAt < 90 or R.includes(({ "brawl", "flee" }), n.state) then
      return { "ป้าจิ๊บตัดสายทิ้ง น่าจะยังโกรธอยู่" }
    end
    return nil
  end
  Delivery.refuse = function(self)
    local v = self.v
    if T(self.order) then
      return "ป้าทำให้อยู่จานหนึ่งแล้ว เอาจานนี้ให้ถึงมือก่อนนะลูก"
    end
    if v.driver == G.player then
      return "เอารถป้ามาคืนก่อน แล้วค่อยสั่ง!"
    end
    if not T(self.at) and (v.tip or flat(nil, v.pos, { x = v.home[1], z = v.home[3] }) > 3) then
      return "รถป้าหายไปไหนก็ไม่รู้ วันนี้ไปส่งให้ไม่ได้ลูก เดินมาเอาที่ร้านนะ"
    end
    if (G.conduct.stars or nan) > 3 then
      return "โอ๊ย ตำรวจเต็มโรงเรียน ป้าไม่กล้าเข้าไปหรอกลูก!"
    end
    return nil
  end
  Delivery.buy = function(self, _p5)
    local name, price, heal = _p5[1], _p5[2], _p5[3]
    local s = G.state
    s.money -= price
    s.stats.foodEaten += 1
    local _t6 = { name = name, price = price, heal = heal }
    s.order = _t6
    self.order = _t6
    G.audio:cash()
    saveGame(nil, s)
    if not T(self.at) then
      self:go("cook")
    end
    G.hud:notify("ป้าจิ๊บกำลังทำ <b>" .. S(name) .. "</b> เดี๋ยวขี่รถมาส่งให้ <small>ดู 🛵 ในแผนที่</small>", "money", 4.5)
  end
  Delivery.drop = function(self, back, text)
    local o = self.order
    G.state.order = nil
    self.order = nil
    self.v.bag.visible = false
    self.load = false
    self.n.model.arm = if T(self.n.def.look.arm) then self.n.def.look.arm else nil
    if (o and o ~= "") and back then
      G.state.money += o.price
    end
    if (o and o ~= "") and (text and text ~= "") then
      G.hud:notify(S(text) .. (if back then " <small>ได้เงินคืน " .. S(fmtMoney(nil, o.price)) .. "</small>" else ""), if back then "" else "bad", 4)
    end
  end
  Delivery.hand = function(self)
    local o = self.order
    if not (o and o ~= "") then
      return
    end
    self:drop(false)
    G.activities:hand({ name = o.name, heal = o.heal })
    G.hud:notify("ได้ <b>" .. S(o.name) .. "</b> จากป้าจิ๊บแล้ว <small>หาที่นั่งกิน หรือกด E เพื่อยืนกิน</small>", "money", 4)
    G.audio:message()
    G:emit("bought", o.name, "โทรสั่ง")
  end
  Delivery.spot = function(self)
    local g = R.dyn(BIKES, "map")
    local p = self:who()
    local foot = G.force:onFoot()
    local P = G.physics
    local best = -1
    local be = math.huge
    local cars = R.map(R.filter(G.vehicles.list, function(_, o) return o ~= self.v and math.abs(o.pos.x - p.x) < 60 and math.abs(o.pos.z - p.z) < 60 end), function(_, o) return { o.pos.x, o.pos.z, o.spec.nose + 0.9 } end)
    local function see(_, k, f)
      if f >= be then
        return
      end
      local x, z = centre(nil, k)
      if R.some(cars, function(_, o) return hypot(o[1] - x, o[2] - z) < (o[3] or nan) end) or not ((P:free(x, g.y[k + 1] + 0.35, z, 0.95, 1.3) or 0) ~= 0) then
        return
      end
      be = f
      best = k
    end
    local c = cell(nil, p.x, p.z)
    do
      for j = -6, 6 do
        do
          for i = -6, 6 do
            local k = c + j * M_.w + i
            local x, z = centre(nil, k)
            local d = hypot(x - p.x, z - p.z)
            if (R.index(g.ok, k) or 0) ~= 0 and not ((g.roof[k + 1] or 0) ~= 0) and d > 2.4 and d < be and math.abs(g.y[k + 1] - p.y) < 0.8 and P:lineOfSight(p.x, p.y + 1.2, p.z, x, g.y[k + 1] + 1.2, z) then
              see(nil, k, d)
            end
          end
        end
      end
    end
    for _, q in G.world.nav.nodes do
      local f = foot[ix(q.id)]
      if not ((f or nan) < be) then
        continue
      end
      local a = cell(nil, q.x, q.z)
      do
        for j = -2, 2 do
          do
            for i = -2, 2 do
              local k = a + j * M_.w + i
              if not ((R.index(g.ok, k) or 0) ~= 0) or (g.roof[k + 1] or 0) ~= 0 or math.abs(g.y[k + 1] - q.y) > 0.8 then
                continue
              end
              local x, z = centre(nil, k)
              if hypot(x - p.x, z - p.z) > 2.4 then
                see(nil, k, f + hypot(x - q.x, z - q.z))
              end
            end
          end
        end
      end
    end
    return if best >= 0 then best else BIKES:near(p.x, p.z, 40)
  end
  Delivery.drive = function(self, to)
    local v = self.v
    local from = BIKES:near(v.pos.x, v.pos.z, 5)
    local path = (from or nan) >= 0 and (to or nan) >= 0 and BIKES:path(from, to)
    if not path then
      return false
    end
    local way = lay(nil, R.dyn(path, "map", centre))
    local p = self:who()
    local P = G.physics
    local old = v.route
    for _, q in iter(way.pts) do
      local c = { x = q[1], z = q[2] }
      local y = P:groundAt(c.x, c.z, G.terrain:h(c.x, c.z) + 0.5)
      P:resolveCircle(c, 0.85, y + 0.42, y + 2.2, 3)
      q[1] = c.x
      q[2] = c.z
    end
    self.aim = { x = p.x, z = p.z }
    v.route = { by = self, way = way, i = math.min(1, len(way.pts) - 1), t = 0, still = 0, held = if T(old) then old.held else 0 }
    v.parked = false
    return true
  end
  Delivery.mount = function(self, side)
    local n = self.n
    local v = self.v
    local m = v.riderModel
    local at = { n.pos.x, n.pos.z }
    if n.present then
      n:hide()
    end
    n.scripted = true
    n.goalKey = "errand"
    if v.tip then
      right(nil, v, 0.4)
    end
    m.mesh.visible = true
    v.bag.visible = self.load
    v.getOn = if T(side) then { side = side, at = at, t = 0 } else nil
    if not T(side) then
      G.vehicles:seat(v)
    end
    self:go(if T(self.load) then "ride" else "home")
    if not self:drive(if T(self.load) then self:spot() else BIKES:near(v.home[1], v.home[3], 4)) then
      self:giveUp()
    end
  end
  Delivery.giveUp = function(self)
    if self.at == "ride" and not self:far(self.v.pos, 120) then
      self:halt(self.v)
      return
    end
    if T(self.load) then
      self:drop(true, "ป้าจิ๊บหาทางเข้าไปหาไม่ได้")
    end
    self:settle()
  end
  Delivery.steer = function(self, v, dt)
    if G.vehicles:climbing(v, dt) then
      return
    end
    local r = v.route
    local W_ = r.way
    local S_ = v.spec
    local last = len(W_.pts) - 1
    local reach = 1.7 + math.abs(v.speed) * 0.24
    r.t += dt
    while (r.i or nan) < last and hypot(W_.pts[ix(r.i)][1] - v.pos.x, W_.pts[ix(r.i)][2] - v.pos.z) < reach do
      r.i += 1
    end
    local _t7 = W_.pts[ix(r.i)]
    local tx, tz = _t7[1], _t7[2]
    local ang = angleDiff(nil, v.heading, math.atan2(tx - v.pos.x, tz - v.pos.z))
    local left = W_.total - R.index(W_.at, r.i) + hypot(tx - v.pos.x, tz - v.pos.z)
    local p = self:who()
    local pd = flat(nil, p, v.pos)
    local fx, fz = v:forward()
    local want = math.min(if (roadNearest(nil, v.pos.x, v.pos.z).dist or nan) < 5 then 14.5 else 8, math.sqrt(math.max(0, left) * 5) + 0.5) * (1 - math.min(0.72, math.abs(ang) * 0.85))
    local turn = clamp(nil, ang * 1.7, -S_.steer, S_.steer)
    local ahead = 1.8 + math.abs(v.speed) * 0.5
    local y = v.pos.y + 0.7
    if not G.physics:lineOfSight(v.pos.x, y, v.pos.z, v.pos.x + fx * ahead, y + math.sin(if (v.pitch or 0) ~= 0 then v.pitch else 0) * ahead, v.pos.z + fz * ahead) then
      want = math.min(want, 2.6)
    end
    local function block(_, x, z, wide, gap)
      local dx = x - v.pos.x
      local dz = z - v.pos.z
      local a = dx * fx + dz * fz
      if a > 0 and a < 12 and math.abs(dx * fz - dz * fx) < wide then
        want = math.min(want, math.max(0, (a - gap) * 1.4))
      end
    end
    block(nil, p.x, p.z, 0.9, 1.6)
    if not ((r.push or nan) > (G.time or nan)) then
      for _, o in G.vehicles.list do
        local rx = o.pos.x - v.pos.x
        local rz = o.pos.z - v.pos.z
        if o == v or o.driver == G.player or math.abs(rx) > 26 or math.abs(rz) > 26 then
          continue
        end
        if math.abs(rx) < 14 and math.abs(rz) < 14 then
          block(nil, o.pos.x, o.pos.z, if T(o.spec.car) then 1.7 else 0.9, S_.len + o.spec.len + 1.1)
        end
        if math.abs(o.speed) < 2 or rx * fx + rz * fz < 0 then
          continue
        end
        local ox, oz = G.vehicles:velOf(o)
        local wx = ox - fx * v.speed
        local wz = oz - fz * v.speed
        local t = clamp(nil, -(rx * wx + rz * wz) / (wx * wx + wz * wz + 0.01), 0, 2.2)
        if (t or nan) > 0 and hypot(rx + wx * t, rz + wz * t) < 2.6 then
          want = math.min(want, 0.6)
        end
      end
    end
    local folk = false
    for _, n in G.npcs.list do
      if n.present and n.state ~= "fall" and math.abs(n.pos.x - v.pos.x) < 7 and math.abs(n.pos.z - v.pos.z) < 7 and math.abs(n.pos.y - v.pos.y) < 1.5 then
        local dx = n.pos.x - v.pos.x
        local dz = n.pos.z - v.pos.z
        local a = dx * fx + dz * fz
        if a > 0 and a < 6 and math.abs(dx * fz - dz * fx) < 1 then
          folk = true
        end
      end
    end
    if folk then
      want = math.min(want, 3.4)
      if not ((r.hornT or nan) > (G.time or nan)) then
        r.hornT = G.time + 4
        G.audio:horn("bike", v.pos)
      end
    end
    if (r.back or nan) > (G.time or nan) then
      want = -1.7
      turn = -turn
    end
    v.speed = damp(nil, v.speed, want, if want < (v.speed or nan) then 4 else 1.7, dt)
    v.steerAng = damp(nil, v.steerAng, turn, 9, dt)
    local x0 = v.pos.x
    local z0 = v.pos.z
    G.vehicles:move(v, dt, false)
    if v.route ~= r then
      return
    end
    G.npcs:hitAt(v.pos.x + fx * S_.len, v.pos.z + fz * S_.len, S_.r + 0.2, fx * v.speed, fz * v.speed, math.min(4.4, math.abs(v.speed)), true, 1, v.pos.y)
    r.still = if hypot(v.pos.x - x0, v.pos.z - z0) < 0.7 * (dt or nan) then r.still + (dt or nan) else math.max(0, r.still - (dt or nan))
    if (r.still or nan) > 1.1 then
      r.still = 0
      G.audio:horn("bike", v.pos)
      local _t8 = r.held
      r.held = _t8 + 1
      if math.fmod(_t8, 2) ~= 0 then
        r.push = G.time + 3
      else
        r.back = G.time + 1.2
      end
    end
    local near = self.at == "ride" and (pd or nan) < 4.6 and math.abs(p.y - v.pos.y) < 1 and G.physics:lineOfSight(v.pos.x, v.pos.y + 1.2, v.pos.z, p.x, p.y + 1.2, p.z)
    if left < 0.9 or near or (r.held or nan) > 5 or (T(r.held) and left < 9 and self.at == "ride") then
      self:halt(v)
      return
    end
    G.audio:engineStart(v.id, "bike")
    local _t9 = G.audio:from(v.pos, 5, 65)
    local loud, side = _t9[1], _t9[2]
    G.audio:engineSet(v.id, clamp(nil, math.abs(v.speed) / S_.max, 0, 1) + 0.1, loud * 0.8, side)
  end
  Delivery.halt = function(self, v)
    v.route = nil
    v.speed *= 0.3
    v.steerAng = 0
    G.audio:engineStop(v.id)
    if self.at == "home" and self:far(v.pos, 45) then
      self:settle()
      return
    end
    if self.at == "home" and flat(nil, v.pos, { x = v.home[1], z = v.home[3] }) < 6 then
      self:go("in")
      return
    end
    if T(self.load) and not self:far(v.pos, 60) then
      G.audio:horn("bike", v.pos)
      W.setTimeout(nil, function(_) return G.audio:horn("bike", v.pos) end, 260)
    end
    self:go("off")
    self:down()
  end
  Delivery.down = function(self)
    local v = self.v
    local _t10 = G.vehicles:beside(v, 1)
    self.stand = _t10
    local b = _t10
    v.speed = 0
    v.getOn = R.merge(b, { t = 0, off = true })
  end
  Delivery.foot = function(self)
    local n = self.n
    local v = self.v
    local _t11 = self.stand
    local side = _t11.side
    local at = _t11.at
    v.riderModel.mesh.visible = false
    v.bag.visible = false
    v.parked = true
    v.getOn = nil
    v.speed = 0
    n.scripted = true
    n.goalKey = "errand"
    n.fallT = 0
    n.stunT = 0
    n:appear(R.index(at, 0), G.physics:groundAt(R.index(at, 0), R.index(at, 1), v.pos.y + 0.6), R.index(at, 1), v.heading - side * math.pi / 2)
    n:setPose(nil)
    n.state = "errand"
    n.model.arm = if T(self.load) then "lunch" else if T(n.def.look.arm) then n.def.look.arm else nil
  end
  Delivery.step = function(self, n, dt)
    local p = G.player
    local R_ = G.npcs.runner
    local v = self.v
    if (n.stunT or nan) > 0 then
      n.stunT -= dt
      return 0
    end
    if self.at == "bring" or self.at == "give" then
      local q = p.vehicle
      local to = self:who()
      local d_ = flat(nil, to, n.pos)
      local dy = math.abs(to.y - n.pos.y)
      if T(q) then
        local b = G.vehicles:beside(q, q:sideOf(n.pos.x, n.pos.z))
        R.O_assign(self.door, { x = R.index(b.at, 0), y = q.pos.y, z = R.index(b.at, 1) })
      end
      local here = not G.bout.on and (if T(q) then flat(nil, self.door, n.pos) < 0.7 and math.abs(q.speed) < 1.5 else (d_ or nan) < 1.75) and dy < 1.3 and (p.health or nan) > 0
      if self.at == "give" then
        n.heading = dampAngle(nil, n.heading, math.atan2(to.x - n.pos.x, to.z - n.pos.z), 9, dt)
        n.model:set("point", (self.t or nan) < 1)
        if T(self.order) and (self.t or nan) > 0.55 then
          if not here or not p.control then
            n.model:set("point", false)
            self:go("bring")
            return 0
          end
          self:hand()
          n:say(pick(nil, { "นี่ลูก ร้อน ๆ เลย กินให้หรอยนะ", "ได้แล้วลูก ระวังร้อนนะ", "กินให้หมดจานนะลูก อย่าไปซ่าให้ครูไล่" }), 3)
          G.hud:subtitle(n.name, n.speech.text, 3)
        end
        if (self.t or nan) > 2.1 then
          n.model:set("point", false)
          self:go("back")
        end
        return 0
      end
      if here and p.control and not G.cutCam and not p.mount and G.physics:lineOfSight(n.pos.x, n.pos.y + 1.2, n.pos.z, to.x, to.y + 1, to.z) then
        self:go("give")
        return 0
      end
      self.lostT = if (d_ or nan) > 25 and flat(nil, to, self.aim) > 30 then add(if T(self.lostT) then self.lostT else 0, dt) else 0
      if (self.lostT or nan) > 1.5 and T(self.free) and flat(nil, n.pos, v.pos) < (d_ or nan) then
        self.lostT = 0
        n:say("อ้าว ไปไหนแล้วลูก!", 2.5)
        self:go("out")
        return 0
      end
      return if T(q) then R_:go(n, self.door, if (d_ or nan) > 12 then 3.4 else 2.3, dt, { hold = 0.1, near = 0.4 }) else R_:go(n, to, if (d_ or nan) > 12 then 3.4 else 2.3, dt, { hold = 1.2, near = 1.1 })
    end
    if not T(self.goal) or flat(nil, v.pos, self.goal.v) > 0.6 then
      local b = G.vehicles:beside(v, v:sideOf(n.pos.x, n.pos.z))
      self.goal = { x = R.index(b.at, 0), y = v.pos.y, z = R.index(b.at, 1), side = b.side, v = { x = v.pos.x, z = v.pos.z } }
      n.way = nil
    end
    local g = self.goal
    local d = flat(nil, g, n.pos)
    if (d or nan) < 0.35 or ((self.t or nan) > 25 and (d or nan) < 3) then
      self:mount(g.side)
      return 0
    end
    return R_:go(n, g, if (d or nan) > 14 then 3.2 else 1.9, dt, { hold = 0.05, near = 0.4 })
  end
  Delivery.get_free = function(self)
    local v = self.v
    return not v.driver and not T(v.ai)
  end
  Delivery.struck = function(self)
    if not T(self.at) then
      return
    end
    local had = self.order
    local on = self.at ~= "cook"
    self:drop(false, "ป้าจิ๊บโกรธแล้ว! ไม่ส่ง <b>" .. S(if (had and had ~= "") then had.name else "") .. "</b> ให้ และไม่คืนเงินด้วย")
    if on then
      self:release()
    end
    self.at = nil
  end
  Delivery.thrown = function(self, v)
    v.bag.visible = false
    self:struck()
  end
  Delivery.release = function(self)
    local n = self.n
    local v = self.v
    v.route = nil
    v.getOn = nil
    v.riderModel.mesh.visible = false
    v.bag.visible = false
    G.audio:engineStop(v.id)
    n.scripted = false
    n.goalKey = ""
    n.model.arm = if T(n.def.look.arm) then n.def.look.arm else nil
    n.model:set("point", false)
    if n.state == "errand" then
      n.state = "idle"
    end
    if not v.driver then
      v.parked = true
      v.day = -1
    end
    self.at = nil
  end
  Delivery.settle = function(self)
    local n = self.n
    local v = self.v
    self:release()
    if not v.driver then
      v.pos:set(v.home[1], v.home[2], v.home[3])
      v.heading = v.home[4]
      calm(nil, v)
      v.day = G.clock.day
      G.vehicles:sync(v, 0)
    end
    if (n.out or 0) ~= 0 then
      return
    end
    n.goal = G.npcs:decide(n)
    n.goalKey = if T(n.goal) then n.goal.key else ""
    local t = if T(n.goal) and n.goal.type ~= "hide" then G.npcs:goalTarget(n) else nil
    if t then
      n:appear(t.x, t.y, t.z)
      G.npcs:arrive(n)
    else
      n:hide()
    end
    if T(self.order) then
      self:go("cook")
    end
  end
  Delivery.skip = function(self)
    if T(self.at) then
      self:settle()
    end
    self.at = nil
    self:hand()
  end
  Delivery.update = function(self, dt)
    if not T(self.at) then
      return
    end
    local n = self.n
    local v = self.v
    self.t += dt
    BIKES:prepare()
    if self.at == "cook" then
      if (n.out or 0) ~= 0 then
        self:struck()
        return
      end
      local ready = n.state == "idle" and n.goalKey == "shop"
      if not ready and n.present and not self:far(n.pos, 60) then
        self.t = math.min(self.t, COOK - 1)
      end
      if (self.t or nan) < COOK or not BIKES.grid then
        return
      end
      if not T(self.free) then
        self:drop(true, "รถป้าจิ๊บไม่อยู่ เลยมาส่งไม่ได้")
        self.at = nil
        return
      end
      G.hud:notify("🛵 ป้าจิ๊บออกจากร้านแล้ว", "", 3)
      self.load = true
      if not n.present or self:far(n.pos, 60) then
        self:mount(0)
      else
        n:releaseSeat()
        n:setPose(nil)
        n.scripted = true
        n.goalKey = "errand"
        n.state = "errand"
        n.path = nil
        n.model.arm = "lunch"
        self:go("out")
      end
      return
    end
    if T(v.riderModel.mesh.visible) and v.tum then
      G.vehicles:unseat(v, random() - 0.5, random() - 0.5, 3, "ram")
      return
    end
    if self:get_riding() then
      if not T(v.route) then
        return
      end
      local p = self:who()
      if self.at == "home" then
        if (self.t or nan) > 2 and self:far(v.pos, 80) then
          self:settle()
        end
        return
      end
      self.lookT = (if (self.lookT or 0) ~= 0 then self.lookT else 0) - (dt or nan)
      if (self.lookT or nan) <= 0 and not v.getOn and flat(nil, p, self.aim) > 7 then
        self.lookT = 1.6
        if not self:drive(self:spot()) then
          self:giveUp()
        end
      end
      if (self.t or nan) > 150 then
        self:giveUp()
      end
    elseif self.at == "off" then
      if not G.vehicles:climbing(v, dt) then
        self:foot()
        if not T(self.load) then
          self:release()
          if T(self.order) then
            self:go("cook")
          end
          return
        end
        n:say(pick(nil, { "ข้าวมาแล้วลูก!", "มาส่งข้าวจ้า!", "ใครสั่งข้าวลูก!" }), 2.5)
        self:go("bring")
      end
    elseif self.at == "in" then
      if not v.getOn and (self.t or nan) < 0.9 then
        v.pos.x = damp(nil, v.pos.x, v.home[1], 5, dt)
        v.pos.z = damp(nil, v.pos.z, v.home[3], 5, dt)
        v.heading = dampAngle(nil, v.heading, v.home[4], 5, dt)
        v.speed = 0
        v.pos.y = G.physics:groundAt(v.pos.x, v.pos.z, v.pos.y + 0.4)
        return
      end
      if not v.getOn then
        v.pos:set(v.home[1], v.home[2], v.home[3])
        v.heading = v.home[4]
        calm(nil, v)
        self:down()
      end
      if not G.vehicles:climbing(v, dt) then
        self:foot()
        self:release()
        v.day = G.clock.day
        if T(self.order) then
          self:go("cook")
        end
      end
    else
      if n.state == "idle" or n.state == "pause" then
        n.state = "errand"
        n.way = nil
      end
      if (n.out or 0) ~= 0 then
        self:struck()
        return
      end
      if (self.at == "back" or self.at == "out") and not T(self.free) and n.state == "errand" then
        n:say("เอ้า! รถป้าหายไปไหนแล้ว!", 3)
        G.hud:subtitle(n.name, n.speech.text, 3)
        if T(self.load) then
          self:go("bring")
        else
          self:drop(true, "รถป้าจิ๊บหาย เลยมาส่งไม่ได้")
          self:release()
        end
      elseif self.at == "back" and self:far(n.pos, 85) then
        self:settle()
      elseif (self.at == "back" or self.at == "out") and (self.t or nan) > 70 then
        self:drop(true, "ป้าจิ๊บไปเอารถไม่ได้")
        self:release()
      elseif T(self.load) and (self.t or nan) > 110 then
        self:drop(true, "ป้าจิ๊บหาไม่เจอ เลยกลับร้านไปแล้ว")
        self:go("back")
      end
    end
  end
  Delivery.blips = function(self, out)
    if T(self.at) and self.at ~= "cook" then
      local q = self.place
      R.dyn(out, "push", { x = q.x, y = q.y, z = q.z, color = "#4fce86", icon = "🛵" })
    end
  end
  Delivery.page = function(self, ui)
    local n = self.n
    local body = ui.body
    local shut = self:closed()
    local l = el(nil, "div", "plist")
    body.innerHTML = "<div class=\"phone-title\">โทรศัพท์</div>"
    local e = el(nil, "div", "pitem ig-row", G.friends:avatar(n) .. "<span class=\"who\"><b>" .. S(n.name) .. "</b><small>สั่งข้าว ส่งถึงที่ · " .. (if shut then "⚪ ร้านปิด" else if T(self.order) then "🛵 กำลังมาส่ง" else "🟢 ร้านเปิด") .. "</small></span><span class=\"call\">📞</span>")
    e.onclick = function(_) return self(ui) end
    l:appendChild(e)
    body:appendChild(l)
    ui:setItems({ e }, "dial")
  end
  Delivery.call = function(self, ui)
    local food, track
    local body = ui.body
    local n = self.n
    G.audio:ring()
    body.innerHTML = "<div class=\"ig-call\">" .. G.friends:avatar(n, true) .. "<div><b>" .. S(n.name) .. "</b><small class=\"st\">กำลังโทร...</small></div></div><div class=\"ig-ans ans\"></div>"
    local st = body:querySelector(".st")
    local ans = body:querySelector(".ans")
    local l = el(nil, "div", "plist")
    body:appendChild(l)
    local function live(_) return if T(body.isConnected) then body:contains(l) else body.isConnected end
    local function say(_, t)
      ans.textContent = "“" .. S(t) .. "”"
      G.audio:click()
    end
    local function rows(_, list)
      l.innerHTML = ""
      ui:setItems(R.map(list, function(_, _p12)
        local html, run, off = _p12[1], _p12[2], _p12[3]
        local e = el(nil, "div", "pitem" .. (if T(off) then " done" else ""), html)
        e.onclick = run
        l:appendChild(e)
        return e
      end), "dial-call")
      body.scrollTop = 0
    end
    local bye = { "🔴 <b>วางสาย</b>", function(_)
      G.audio:back()
      self:page(ui)
    end }
    local order = { "🍛 <b>สั่งข้าว</b>", function(_)
      local no = self:refuse()
      if (no and no ~= "") then
        say(nil, no)
        return
      end
      say(nil, "วันนี้เอาไหรดีลูก?")
      food(nil)
    end }
    food = function(_)
      return rows(nil, R.join_(true, R.map(ROAD_SHOP, function(_, it)
        return { "<b>" .. S(it[1]) .. "</b> " .. S(fmtMoney(nil, it[2])) .. "<br><small>❤️ เลือด +" .. S(round(it[3])) .. "</small>", function(_)
          if (G.state.money or nan) < (it[2] or nan) then
            say(nil, "เงินไม่พอลูก จานนี้ " .. S(it[2]) .. " บาท")
            return
          end
          local no = self:refuse()
          if (no and no ~= "") then
            say(nil, no)
            return
          end
          self:buy(it)
          say(nil, pick(nil, { S(it[1]) .. " หนึ่งที่ ได้เลยลูก เดี๋ยวป้าขี่รถไปส่ง!", "รับทราบจ้า " .. S(it[1]) .. " ร้อน ๆ รอแป๊บนะลูก" }))
          rows(nil, { track, bye })
        end, (G.state.money or nan) < (it[2] or nan) }
      end), false, bye))
    end
    track = { "🛵 <b>ถึงไหนแล้ว?</b>", function(_) return say(nil, self:whereabouts()) end }
    rows(nil, { bye })
    W.setTimeout(nil, function(_)
      if not T(live(nil)) then
        return
      end
      local no = self:closed()
      if no then
        st.textContent = no[1]
        G.audio:back()
        return
      end
      st.textContent = "กำลังคุยสาย"
      say(nil, if T(self.order) then pick(nil, { "ว่าไงลูก ใจเย็น ๆ นะ", "จ้า ๆ ใกล้แล้วลูก" }) else pick(nil, { "ฮัลโหล ร้านป้าจิ๊บจ้า", "จ้า ร้านป้าจิ๊บ รับไหรดีลูก?", "ว่าไงลูก หิวแล้วหรือ?" }))
      rows(nil, if T(self.order) then { track, bye } else { order, bye })
    end, 1300)
  end
  Delivery.whereabouts = function(self)
    local d = round(flat(nil, self.place, self:who()) / 10) * 10
    if not T(self.order) then
      return "ส่งแล้วไม่ใช่หรือลูก?"
    end
    if self.at == "cook" then
      return pick(nil, { "กำลังผัดอยู่ลูก หอมเลย!", "ใกล้เสร็จแล้ว ไข่ดาวกำลังกรอบ" })
    end
    if self.at == "out" then
      return "กำลังจะขึ้นรถแล้วลูก"
    end
    if not T(self.load) then
      return "เดี๋ยวป้ากลับถึงร้านแล้วทำให้เลย"
    end
    if self.at == "ride" then
      return if d > 15 then "ป้าอยู่บนรถแล้ว อีกสัก " .. S(d) .. " เมตรถึง" else "ถึงแล้วลูก มองหาป้าเลย!"
    end
    return "ป้าถือข้าวเดินไปหาอยู่ อยู่" .. S(G.friends:placeName(self.n.pos.x, self.n.pos.y, self.n.pos.z)) .. "แล้ว"
  end
  R.getters(Delivery, { "place", "free" })
  E.Delivery = Delivery
end
