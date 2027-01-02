-- Made from the web game's src/game/fleet.js by roblox/tools/build.mjs. Change that file, not this one.
--!nocheck
--!nolint
return function(R, M, W)
local E = M["game/fleet"]
local len, ix, T, S, add, iter, nan = R.len, R.ix, R.T, R.S, R.add, R.iter, 0 / 0
local function round(x) return math.floor(x + 0.5) end
local function trunc(x) return x < 0 and math.ceil(x) or math.floor(x) end
local function hypot(a, b) return math.sqrt(a * a + b * b) end
local random = R.random
  local THREE = M["lib/three"]
  local G = M["core/game"].G
  local angleDiff = M["core/util"].angleDiff
  local dampAngle = M["core/util"].dampAngle
  local calm = M["entities/chassis"].calm
  local settle = M["entities/chassis"].settle
  local place = M["entities/chassis"].place
  local leap = M["entities/roll"].leap
  local EVERY = 0.15
  local DENTS = 0.3
  local HOLD = 1.5
  local UP = THREE.Vector3.new(0, 1, 0)
  local v1 = THREE.Vector3.new()
  local INSIDE = -1
  local WHEELS = 0
  local TIPPED = 1
  local LEFT = 2
  local RIGHT = 3
  local ROOM = R.ord({ jeep = 3, army = 3, fourdoor = 3, fortuner = 6 }, "jeep|army|fourdoor|fortuner")
  local BACK = R.ord({
    jeep = { { 0.42, 0.2 }, { 0.42, -0.7 }, { -0.42, -0.7 } },
    army = { { 0.45, 2.1 }, { 0.6, -0.4 }, { -0.6, -0.4 } },
    fourdoor = { { 0.4, 0.4 }, { 0.4, -0.42 }, { -0.4, -0.42 } },
    fortuner = { { 0.4, 0.3 }, { 0.45, -0.55 }, { -0.45, -0.55 }, { 0, -0.55 }, { 0.36, -1.3 }, { -0.36, -1.3 } }
  }, "jeep|army|fourdoor|fortuner")
  local function room(_, v)
    local _t2
    if T(v.spec.car) then
      local _t1 = ROOM[ix(v.kind)]
      _t2 = if T(_t1) then _t1 else 1
    else
      _t2 = 0
    end
    return _t2
  end
  E.room = room
  local Fleet = R.class("Fleet")
  Fleet.constructor = function(self, on)
    self.on = on
    self.list = R.filter(G.vehicles.list, function(_, v) return R.num(R.slice(v.id, 3)) <= (on.own or nan) end)
    self.byId = R.Map.new()
    for _, v in iter(self.list) do
      self.byId:set(R.num(R.slice(v.id, 3)), v)
      v.stir = false
      v.saidT = -99
      v.goal = nil
      v.word = nil
    end
  end
  Fleet.leads = function(self, v)
    local f = self.on.folk
    return if T(v.rider) then not v.ghost else f:get_hosting()
  end
  Fleet.lonely = function(self, x, z, far)
    local p = G.player.pos
    return hypot(p.x - (x or nan), p.z - (z or nan)) > far and not T(self.on.folk:near({ x = x, z = z }, far))
  end
  Fleet.word = function(self, v, lay, going)
    local T_ = v.tum or v.tip
    local q = if T_ then T_.q else v.group.quaternion
    local c = v1:copy(UP):applyQuaternion(q):multiplyScalar(v.spec.com)
    local at = if T_ then T_.p else v.group.position
    local d = if (v.struck or 0) ~= 0 then v.struck else { 0, 0, 0, 0 }
    local k = if T_ then 0 else 1
    v.struck = nil
    return { v.pos.x, v.pos.y, v.pos.z, v.heading, q.x, q.y, q.z, q.w, at.x + c.x * k, at.y + c.y * k, at.z + c.z * k, lay, v.cond, if (v.broken or 0) ~= 0 then 1 else 0, if v.fuse == nil then -1 else math.max(0, v.fuse), if going then 1 else 0, d[1], d[2], d[3], d[4] }
  end
  Fleet.tell = function(self)
    for _, v in iter(self.list) do
      if not v.stir then
        continue
      end
      if T(v.goal) then
        v.stir = false
        continue
      end
      local ridden = not not T(v.driver) or not not v.ai or not not T(v.route)
      local going = not ridden and (not not v.tum or not not v.knock or not not v.ease or math.abs(v.speed) > 0.05 or (v.air or nan) > 0.05 or v.fuse ~= nil or ((v.fallen or nan) > 0 and (v.fallen or nan) < 1))
      local age = G.time - v.saidT
      if age < (if ridden then DENTS else EVERY) and not ((v.broken or 0) ~= 0 and not ((v.brokeTold or 0) ~= 0)) then
        continue
      end
      v.saidT = G.time
      v.brokeTold = v.broken
      v.stir = going
      local lay = if ridden then INSIDE else if v.tum or v.tip then TIPPED else if (v.fallen or nan) > 0 then if (v.fallSide or nan) < 0 then RIGHT else LEFT else WHEELS
      self.on.net:act("car", R.num(R.slice(v.id, 3)), self:word(v, lay, going))
    end
  end
  Fleet.hear = function(self, id, l)
    local v = self.byId:get(id)
    if not T(v) then
      return
    end
    local W_ = G.vehicles.wrecks
    local was = v.cond
    if T(l[14]) and not ((v.broken or 0) ~= 0) then
      v.cond = 0
      v.brokeTold = true
      v.broken = true
      v.brokeAt = G.time
      v.up = false
      W_.hurt:add(v)
      v.hurtDay = G.clock.day
      v.hurtAt = G.time
      if (l[15] or nan) >= 0 and T(v.spec.engine) then
        v.fuse = l[15]
        v.shown = true
        W_:burst(v)
      else
        W_:char(v)
      end
      if v.ai then
        v.ai = nil
        v.parked = true
        if T(v.riderModel) and v.riderModel ~= self:by(v) then
          v.riderModel.mesh.visible = false
        end
      end
    elseif T(l[14]) then
      if (l[15] or nan) < 0 and v.fuse ~= nil and v.shown then
        W_:explode(v)
      end
    elseif (l[13] or nan) >= 100 then
      if (v.broken or 0) ~= 0 or v.dented or (was or nan) < 100 then
        W_:mend(v)
      end
      v.cond = 100
    elseif not ((v.broken or 0) ~= 0) and l[13] ~= was then
      v.cond = l[13]
      W_.hurt:add(v)
      v.hurtDay = G.clock.day
      v.hurtAt = G.time
    end
    if not ((v.broken or 0) ~= 0) and (l[20] or nan) > 0 and (v.saidT or nan) < G.time - 2 then
      local x, z = v:toWorld(l[17], l[18])
      W_:crumple(v, x, z, l[19], l[20])
    end
    if l[12] == INSIDE then
      return
    end
    v.word = l
    if T(v.driver) or v.ai or T(v.route) or v.stir then
      return
    end
    self:toward(v, l)
  end
  Fleet.by = function(self, v)
    local p = R.find(self.on.list, function(_, q) return q.v == v end)
    return if T(p) then p.model else nil
  end
  Fleet.toward = function(self, v, l)
    local lay = if v.tip then TIPPED else if (v.fallen or nan) > 0 then if (v.fallSide or nan) < 0 then RIGHT else LEFT else WHEELS
    v.day = G.clock.day
    if not T(v.goal) and not v.tum and not T(l[16]) and lay == l[12] and math.abs(v.pos.x - l[1]) + math.abs(v.pos.y - l[2]) + math.abs(v.pos.z - l[3]) < 0.05 and math.abs(angleDiff(nil, v.heading, l[4])) < 0.02 then
      return
    end
    v.parked = true
    if v.pos:distanceTo(G.camera.position) > 150 or hypot(v.pos.x - l[1], v.pos.z - l[3]) > 25 then
      self:rest(v, l)
      return
    end
    if not T(v.goal) then
      local q = v.tum or v.tip
      if not q then
        local t = { q = v.group.quaternion:clone(), p = v.group.position:clone(), t = 0 }
        t.p:add(v1:copy(UP):applyQuaternion(t.q):multiplyScalar(v.spec.com))
        calm(nil, v)
        v.tip = t
      else
        local t = { q = q.q:clone(), p = q.p:clone(), t = 0 }
        calm(nil, v)
        v.tip = t
      end
    end
    v.goal = { l = l, at = G.time, q = THREE.Quaternion.new(l[5], l[6], l[7], l[8]), p = THREE.Vector3.new(l[9], l[10], l[11]) }
  end
  Fleet.rest = function(self, v, l)
    v.goal = nil
    v.heading = l[4]
    v.pos:set(l[1], l[2], l[3])
    calm(nil, v)
    v.pos:set(l[1], l[2], l[3])
    v.parked = true
    if l[12] == TIPPED then
      v.tip = { q = THREE.Quaternion.new(l[5], l[6], l[7], l[8]), p = THREE.Vector3.new(l[9], l[10], l[11]), t = 0 }
    elseif (l[12] or nan) >= LEFT then
      v.fallen = 1
      v.fallSide = if l[12] == LEFT then 1 else -1
      v.lean = R.num(v.fallSide) * 1.36
      settle(nil, v)
    end
    G.vehicles:sync(v, 0)
  end
  Fleet.update = function(self, dt)
    for _, v in iter(self.list) do
      local g = v.goal
      if not T(g) then
        continue
      end
      if T(v.driver) or v.ai or T(v.route) or not v.tip then
        v.goal = nil
        continue
      end
      local k = 1 - math.exp(-14 * (dt or nan))
      local T_ = v.tip
      local l = g.l
      local age = G.time - g.at
      T_.t = 0
      T_.q:slerp(g.q, k)
      T_.p:lerp(g.p, k)
      v.pos.x += (l[1] - v.pos.x) * k
      v.pos.y += (l[2] - v.pos.y) * k
      v.pos.z += (l[3] - v.pos.z) * k
      v.heading = dampAngle(nil, v.heading, l[4], 14, dt)
      if if T(l[16]) then age > HOLD else age > 0.3 then
        self:rest(v, l)
      end
    end
  end
  E.Fleet = Fleet
  local Along = R.class("Along")
  Along.constructor = function(self, on)
    self.on = on
    self.aboard = false
    self.askT = -99
    G.interact:provider(function(_, px, py, pz) return if G.online == on then self:near(px, py, pz) else nil end)
  end
  Along.taken = function(self, id) return #R.filter(self.on.list, function(_, p) return p.beside and p.beside.id == id end) end
  Along.near = function(self, px, py, pz)
    local P = G.player
    if T(P.vehicle) or T(P.seat) or (P.health or nan) <= 0 then
      return nil
    end
    local best = nil
    local bd = 2.2
    local spot = nil
    for _, p_ in iter(self.on.list) do
      local v = p_.v
      if not p_.present or not T(v) or not T(room(nil, v)) or (v.broken or 0) ~= 0 or math.abs(v.speed) > 3 or math.abs(v.pos.y - py) > 2 then
        continue
      end
      local s = G.vehicles:side(v, px, pz)
      local d = hypot(R.index(s, 0) - px, R.index(s, 1) - pz)
      if d < bd then
        bd = d
        best = p_
        spot = s
      end
    end
    if not T(best) then
      return nil
    end
    local full = (self:taken(best.id) or nan) >= (room(nil, best.v) or nan)
    local p = best
    return { {
      x = R.index(spot, 0),
      y = py,
      z = R.index(spot, 1),
      r = 2.6,
      any = true,
      priority = 0.7,
      icon = "car",
      label = if full then "ที่นั่งเต็มแล้ว" else "ซ้อนรถ " .. S(p.name),
      run = function(_)
      if not full and G.time - self.askT > 0.6 then
        self.askT = G.time
        self.on.net:act("ride", p.id, room(nil, p.v))
      end
    end
    } }
  end
  Along.where = function(self, v, n)
    local l = BACK[ix(v.kind)]
    return if T(l) then l[math.min(n, len(l))] else { -v.spec.seat[1], v.spec.seat[2] }
  end
  Along.hear = function(self, id, host, n)
    if id == self.on.net:me() then
      if T(host) then
        self:sit(host, n)
      elseif G.time - self.askT < 3 and not self.aboard then
        G.hud:notify("ที่นั่งเต็มแล้ว หรือรถออกไปก่อน", "bad", 2)
      end
      return
    end
    local p = self.on.peers:get(id)
    if not T(p) then
      return
    end
    p.beside = if T(host) then { id = host, n = n } else nil
    if host == self.on.net:me() then
      G.hud:notify("🚗 <b>" .. S(p.name) .. "</b> ซ้อนรถคุณแล้ว", "good", 3)
      G.audio:door()
    end
  end
  Along.sit = function(self, host, n)
    local p = self.on.peers:get(host)
    local P = G.player
    if not T(p) or not T(p.v) or T(P.vehicle) or T(P.seat) or (P.roll or 0) ~= 0 or P.climb or not P.control or (P.health or nan) <= 0 then
      self.on.net:act("off")
      return
    end
    local yaw = P.yaw
    P:sitAt({ x = P.pos.x, y = P.pos.y, z = P.pos.z, h = p.v.heading, cab = p.v, from = p, n = n })
    P.yaw = yaw
    P.crouching = false
    self.aboard = true
    G.audio:door()
    G.hud:notify("ซ้อนรถ <b>" .. S(p.name) .. "</b> แล้ว" .. (if G.touch then " กดปุ่ม <b>ลงรถ</b> เมื่อจะลง" else " — <kbd>F</kbd> ลงจากรถ"), "good", 4)
  end
  Along.off = function(self)
    local P = G.player
    local s = P.seat
    if not T(s) or not T(s.cab) then
      return
    end
    local v = s.cab
    local x = self:where(v, s.n)
    local sp = v.speed
    P.seat = nil
    s.taken = nil
    self.aboard = false
    self.on.net:act("off")
    local _t3 = G.vehicles:beside(v, if (R.index(x, 0) or nan) < 0 then -1 else 1)
    local side = _t3.side
    local at = _t3.at
    local y = v.pos.y
    local from = P.model.mesh.position:clone()
    P.pos:set(R.index(at, 0), y + 0.05, R.index(at, 1))
    G.physics:resolveCircle(P.pos, 0.3, P.pos.y + 0.45, P.pos.y + 1.7)
    P.heading = v.heading
    P.model:set("ride", false)
    P.model.mesh.visible = true
    P.vel:set(0, 0, 0)
    G.audio:door()
    if math.abs(sp) > 4.5 and (P.health or nan) > 0 then
      leap(nil, P, v, side, sp, from, math.max(2, (math.abs(sp) - 4) * 1.5))
    end
  end
  Along.car = function(self, id)
    if id == self.on.net:me() then
      return if T(G.player.vehicle) and not G.player.mount then G.player.vehicle else nil
    end
    local p = self.on.peers:get(id)
    return if T(p) and p.present then p.v else nil
  end
  Along.put = function(self, m, v, n)
    local x = self:where(v, n)
    place(nil, v, R.index(x, 0), v:seatY(m.H), R.index(x, 1), m.mesh.position)
    m.mesh.rotation.order = "YXZ"
    m.mesh.quaternion:copy(v.group.quaternion)
  end
  Along.show = function(self, p, dt)
    local v = if p.beside then self:car(p.beside.id) else nil
    if not T(v) or not T(room(nil, v)) then
      return false
    end
    local m = p.model
    p.pos:copy(v.pos)
    p.heading = v.heading
    m:set("sit", false)
    m:set("air", false)
    m:set("ride", true)
    m:setFar(G.camera.position:distanceToSquared(v.pos) > 170)
    if T(m.mesh.visible) then
      m:update(dt, 0)
    end
    self:put(m, v, p.beside.n)
    if v.spec.tinted then
      m.mesh.visible = false
    end
    return true
  end
  Along.update = function(self)
    local P = G.player
    local s = P.seat
    if not T(s) or not T(s.cab) then
      if self.aboard then
        self.aboard = false
        self.on.net:act("off")
        P.model:set("ride", false)
        P.model.mesh.visible = true
      end
      return
    end
    local v = s.from.v
    if not T(v) or not s.from.present or not T(room(nil, v)) or self.on.peers:get(s.from.id) ~= s.from then
      self:off()
      return
    end
    s.cab = v
    P.yaw += angleDiff(nil, s.h, v.heading)
    local _t4 = v.heading
    P.heading = _t4
    s.h = _t4
    local x, z = v:toWorld(R.unpack(self:where(v, s.n)))
    s.x = x
    s.y = v.pos.y
    s.z = z
    P.pos:set(x, v.pos.y, z)
    self:put(P.model, v, s.n)
    P.model.mesh.visible = P.mode == "tp" and not v.spec.tinted
  end
  E.Along = Along
end
