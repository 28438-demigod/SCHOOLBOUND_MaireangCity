-- Made from the web game's src/game/joyride.js by roblox/tools/build.mjs. Change that file, not this one.
--!nocheck
--!nolint
return function(R, M, W)
local E = M["game/joyride"]
local len, ix, T, S, add, iter, nan = R.len, R.ix, R.T, R.S, R.add, R.iter, 0 / 0
local function round(x) return math.floor(x + 0.5) end
local function trunc(x) return x < 0 and math.ceil(x) or math.floor(x) end
local function hypot(a, b) return math.sqrt(a * a + b * b) end
local random = R.random
  local G = M["core/game"].G
  local damp = M["core/util"].damp
  local Vehicle = M["entities/vehicle"].Vehicle
  local letter = M["entities/models"].letter
  local calm = M["entities/chassis"].calm
  local Humanoid = M["entities/humanoid"].Humanoid
  local BIKES = M["game/roads"].BIKES
  local Rider = M["game/rider"].Rider
  local flat = M["game/rider"].flat
  local HOME = { 89.9, -5.7, math.pi / 2 + 0.04 }
  local STOPS = { { 69.6, 46 }, { 91.5, 40 }, { 90.5, -34 }, { 69.4, -58 }, { 69.2, -76 }, { 48, -25 }, { 14, -9 }, { -24, -8 }, { 66.5, 80 } }
  local Joyride = R.class("Joyride", Rider)
  Joyride.constructor = function(self)
    Rider.constructor(self, G.npcs:get("kiki"))
    local n = self.n
    local _t1 = G.vehicles:add(Vehicle.new("giorno", "#f4c21b", R.unpack(HOME)))
    self.v = _t1
    local v = _t1
    letter(nil, v, "กีกี้ 5/3", "#2a2118", { { 0.27, 0.219, 0.575, -0.45, math.pi / 2 }, { 0.27, -0.219, 0.575, -0.45, -math.pi / 2 } })
    R.O_assign(v, {
      home = { v.pos.x, v.pos.y, v.pos.z, v.heading },
      day = G.clock.day,
      keeper = n.id,
      words = "เอาไปลองได้ แต่ห้ามล้มนะ สีเพิ่งเคลือบ!",
      wait = "แป๊บนะ ขอวนให้ครบรอบก่อน เดี๋ยวให้ยืม",
      rider = n
    })
    R.dyn(G.vehicles.prized, "push", v)
    local _t2 = Humanoid.new(n.def.look, true)
    v.riderModel = _t2
    local m = _t2
    m:set("ride", true)
    m.mesh.visible = false
    v.group:add(m.mesh)
    self.rest = 60
    self.legs = {}
    self.pause = 0
    self.hi = -99
    self.gone = 0
    G:on("timeSkip", function(_)
      if T(self.at) then
        self:settle()
      end
    end)
  end
  Joyride.begin = function(self)
    if T(self.at) then
      self:settle()
    end
    self.t = 0
    self.rest = 60
  end
  Joyride.go = function(self, at)
    self.at = at
    self.t = 0
  end
  Joyride.get_ready = function(self)
    local n = self.n
    local v = self.v
    local id = G.clock:phase().id
    local _t3 = n.present and not ((n.out or 0) ~= 0) and n.state == "idle" and n.goalKey == "stay:post" and not n.scripted and id ~= "assembly" and (G.conduct.stars or nan) < 4 and G.talk.n ~= n and self.free
    local _t4 = if T(_t3) then not v.tip else _t3
    local _t5 = if T(_t4) then not v.tum else _t4
    local _t6 = if T(_t5) then not v.getOn else _t5
    local _t7 = if T(_t6) then flat(nil, v.pos, { x = R.index(v.home, 0), z = R.index(v.home, 2) }) < 1.2 else _t6
    local _t8 = if T(_t7) then flat(nil, n.pos, v.pos) < 2.5 else _t7
    return if T(_t8) then not not BIKES.grid else _t8
  end
  Joyride.get_enough = function(self)
    local n = self.n
    local c = G.clock
    return (G.conduct.stars or nan) > 3 or (not c.always and ((c.minute or nan) < (n.arrive or nan) or (c.minute or nan) >= (n.leave or nan)))
  end
  Joyride.start = function(self)
    local n = self.n
    local v = self.v
    local m = v.riderModel
    local at = { n.pos.x, n.pos.z }
    local s = R.arr(STOPS, true)
    self.legs = {}
    do
      local k = 3 + (if random() < 0.5 then 1 else 0)
      while true do
        local _t10 = k
        k = _t10 - 1
        if not (_t10 ~= 0) then break end
        R.dyn(self.legs, "push", R.splice(s, math.floor(random() * #s), 1)[1])
      end
    end
    self:go("round")
    self.pause = 0
    if not self:next() then
      self.at = nil
      self.rest = 60
      return
    end
    n:say("ไปวนรอบนึง เดี๋ยวมา!", 2)
    n:hide()
    n.goal = { key = "drive", type = "hide", node = "houses" }
    n.goalKey = "drive"
    m:wear(n.model.o)
    m.mesh.visible = true
    v.getOn = { side = 1, at = at, t = 0 }
  end
  Joyride.next = function(self)
    local v = self.v
    local last = not (len(self.legs) ~= 0) or self:get_enough()
    local q = if T(last) then { R.index(v.home, 0), R.index(v.home, 2) } else R.shift(self.legs)
    if T(last) then
      self:go("home")
    end
    if not self:drive(BIKES:near(q[1], q[2], 4)) then
      return false
    end
    v.route.held = 0
    return true
  end
  Joyride.steer = function(self, v, dt)
    if (self.pause or nan) > 0 then
      self.pause -= dt
      v.steerAng = damp(nil, v.steerAng, 0, 4, dt)
      v.speed = damp(nil, v.speed, 0, 5, dt)
      G.vehicles:move(v, dt, false)
      local _t11 = G.audio:from(v.pos, 5, 65)
      local loud, side = _t11[1], _t11[2]
      G.audio:engineStart(v.id, v.spec.voice)
      G.audio:engineSet(v.id, 0.08, loud * 0.6, side)
      return
    end
    Rider.steer(self, v, dt)
    local p = G.player
    if T(v.route) and not v.getOn and not T(p.vehicle) and G.time - self.hi > 45 and math.abs(v.speed) > 3 and flat(nil, v.pos, p.pos) < 7 then
      self.hi = G.time
      G.audio:horn("bike", v.pos)
      G.hud:subtitle(self.n.name, ({ "ปี๊น ๆ ไปก่อนนะ!", "ลมเย็นจังหู!", "วนรอบที่สามแล้ววันนี้!" })[math.floor(random() * 3) + 1], 2.4)
    end
  end
  Joyride.halt = function(self, v)
    v.steerAng = 0
    if self.at == "round" then
      self.pause = 1.5 + random() * 3
      if not self:next() then
        self:settle()
      end
      return
    end
    v.route = nil
    v.speed *= 0.3
    G.audio:engineStop(v.id)
    if flat(nil, v.pos, { x = R.index(v.home, 0), z = R.index(v.home, 2) }) < 6 then
      self:go("in")
    else
      self:settle()
    end
  end
  Joyride.foot = function(self)
    local n = self.n
    local v = self.v
    local _t12 = self.stand
    local side = _t12.side
    local at = _t12.at
    v.riderModel.mesh.visible = false
    v.parked = true
    v.getOn = nil
    v.speed = 0
    v.day = G.clock.day
    self.at = nil
    self.t = 0
    self.rest = 170 + random() * 90
    n.fallT = 0
    n.stunT = 0
    n:appear(R.index(at, 0), G.physics:groundAt(R.index(at, 0), R.index(at, 1), v.pos.y + 0.6), R.index(at, 1), v.heading - R.num(side) * math.pi / 2)
    n:setPose(nil)
    n.state = "idle"
    n.goalKey = ""
    if flat(nil, n.pos, { x = R.index(n.def.post, 0), z = R.index(n.def.post, 1) }) < 0.8 and G.npcs:decide(n).key == "stay:post" then
      self:stay()
    end
  end
  Joyride.thrown = function(self, v)
    self.spilt = true
    G.audio:engineStop(v.id)
    v.getOn = nil
    self.at = nil
    self.pause = 0
    self.t = 0
    self.rest = 60
  end
  Joyride.settle = function(self)
    local n = self.n
    local v = self.v
    v.route = nil
    v.getOn = nil
    v.riderModel.mesh.visible = false
    G.audio:engineStop(v.id)
    self.at = nil
    self.pause = 0
    self.t = 0
    self.rest = 150
    if not T(v.driver) then
      v.parked = true
      v.pos:set(R.index(v.home, 0), R.index(v.home, 1), R.index(v.home, 2))
      v.heading = R.index(v.home, 3)
      calm(nil, v)
      v.day = G.clock.day
      G.vehicles:sync(v, 0)
    end
    if (n.out or 0) ~= 0 then
      return
    end
    self:stay()
  end
  Joyride.stay = function(self)
    local n = self.n
    n.goal = G.npcs:decide(n)
    n.goalKey = if T(n.goal) then n.goal.key else ""
    local t = if T(n.goal) and n.goal.type ~= "hide" then G.npcs:goalTarget(n) else nil
    if t then
      n:appear(t.x, t.y, t.z)
      G.npcs:arrive(n)
    else
      n:hide()
    end
  end
  Joyride.update = function(self, dt)
    local n = self.n
    local v = self.v
    if (v.ghost or 0) ~= 0 or (G.online and not G.online.folk:get_hosting()) then
      self.at = nil
      self.t = 0
      return
    end
    self.t += dt
    if not T(self.at) then
      if not BIKES.grid and math.fmod(G.time, 0.12) < (dt or nan) and (self.t or nan) > 3 then
        BIKES:prepare()
      end
      self.gone = if T(self.free) and not v.getOn and flat(nil, v.pos, { x = R.index(v.home, 0), z = R.index(v.home, 2) }) > 1.2 then R.num(self.gone) + (dt or nan) else 0
      if G.player.vehicle == v then
        self.spilt = false
      end
      if (self.gone or nan) > (if self.spilt then 40 else 600) then
        self.gone = 0
        self.spilt = false
        v.day = -1
      end
      if (self.t or nan) > (self.rest or nan) then
        if T(self:get_ready()) then
          self:start()
        else
          self.t = self.rest - 3
        end
      end
      return
    end
    if T(v.riderModel.mesh.visible) and v.tum then
      G.vehicles:unseat(v, random() - 0.5, random() - 0.5, 3, "ram")
      return
    end
    if self.at == "in" then
      if self:park(dt) then
        self:foot()
      end
      return
    end
    if not T(v.route) or (self.t or nan) > 200 then
      self:settle()
    end
  end
  E.Joyride = Joyride
end
