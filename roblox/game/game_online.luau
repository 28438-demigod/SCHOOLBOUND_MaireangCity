-- Made from the web game's src/game/online.js by roblox/tools/build.mjs. Change that file, not this one.
--!nocheck
--!nolint
return function(R, M, W)
local E = M["game/online"]
local len, ix, T, S, add, iter, nan = R.len, R.ix, R.T, R.S, R.add, R.iter, 0 / 0
local function round(x) return math.floor(x + 0.5) end
local function trunc(x) return x < 0 and math.ceil(x) or math.floor(x) end
local function hypot(a, b) return math.sqrt(a * a + b * b) end
local random = R.random
  local THREE = M["lib/three"]
  local G = M["core/game"].G
  local clamp = M["core/util"].clamp
  local dampAngle = M["core/util"].dampAngle
  local Humanoid = M["entities/humanoid"].Humanoid
  local OUTFITS = M["entities/humanoid"].OUTFITS
  local SKIN = M["entities/humanoid"].SKIN
  local HAIR_CHOICES = M["entities/humanoid"].HAIR_CHOICES
  local HAIR_GIRL = M["entities/humanoid"].HAIR_GIRL
  local HAIR_GOLF = M["entities/humanoid"].HAIR_GOLF
  local playerLookOpts = M["entities/player"].playerLookOpts
  local Vehicle = M["entities/vehicle"].Vehicle
  local SPECS = M["entities/vehicle"].SPECS
  local isGun = M["entities/arms"].isGun
  local EATS = M["entities/arms"].EATS
  local DESIGNS = M["entities/tattoos"].DESIGNS
  local ZONES = M["entities/tattoos"].ZONES
  local toss = M["entities/roll"].toss
  local Folk = M["game/folk"].Folk
  local Fleet = M["game/fleet"].Fleet
  local Along = M["game/fleet"].Along
  local encode = M["game/garage"].encode
  local decode = M["game/garage"].decode
  local EVERY = 0.1
  local HANDS = R.join_(false, "", false, "stick", false, "sling", false, "popgun", false, "breaker", false, "lunch", false, "phonelight", false, "wrench", true, EATS)
  local MODES = { "crouch", "sit", "air", "fall", "guard", "aim", "armed", "phone", "squat" }
  local GONE = 6
  local function KINDS(_) return R.sort(R.O_keys(SPECS)) end
  local TAG = R.ord({ text = "", t = 1, dur = 1 }, "text|t|dur")
  local LIE = 10
  local PLACES = { { 66.5, 0, 87, math.pi }, { -8, 0, -18, math.pi / 2 }, { 32, 0, -36, 0 } }
  local WAYS = R.ord({ punch = "โดนต่อย", kick = "โดนเตะ", stomp = "โดนกระทืบ", stick = "โดนไม้คมแฝก", sling = "โดนหนังสติ๊ก", popgun = "โดนฉับโผง", breaker = "โดนปืนหักคอ", ram = "ถูกรถชน" }, "punch|kick|stomp|stick|sling|popgun|breaker|ram")
  local function plain(_, t, most) return R.slice(R.replace(S(t), R.re("[<>&]", "g"), ""), 0, most) end
  local function tidy(self, l)
    local sex = if T(l) and l.sex == "f" then "f" else "m"
    local hair = if sex == "f" then HAIR_GIRL else R.merge(HAIR_CHOICES, HAIR_GOLF)
    local ink = {}
    if T(l) and l.ink then
      for _, z in R.O_keys(ZONES) do
        if T(DESIGNS[z][ix(l.ink[z])]) and not (sex == "f" and (z == "chest" or z == "back")) then
          ink[z] = l.ink[z]
        end
      end
    end
    return {
      sex = sex,
      ink = ink,
      outfit = if T(l) and T(OUTFITS[ix(l.outfit)]) then l.outfit else "white",
      skin = if T(l) and T(SKIN[ix(l.skin)]) then l.skin else "tan",
      hair = if T(l) and T(hair[l.hair]) then l.hair else if sex == "f" then "bob" else "spiky",
      glasses = not not (T(l) and T(l.glasses))
    }
  end
  local function wears(_, look) return R.merge(playerLookOpts(nil, look), R.nul({ ink = look.ink }, "ink")) end
  local Peer = R.class("Peer")
  Peer.constructor = function(self, id, name, look)
    self.id = id
    self.name = name
    self.look = tidy(nil, look)
    self.peer = true
    self.def = { id = "player" .. S(id), look = wears(nil, self.look) }
    self.model = Humanoid.new(self.def.look)
    self.pos = THREE.Vector3.new()
    self.to = THREE.Vector3.new()
    self.vel = THREE.Vector3.new()
    self.toH = 0
    self.heading = 0
    self.present = false
    self.heard = -99
    self.state = "idle"
    self.health = 100
    self.stars = 0
    self.ramT = -99
    self.words = nil
    self.v = nil
    self.beside = nil
    self.ride = ""
    self.soon = nil
    self.ownAt = nil
    self.own = nil
    self.ownT = 0
    self.model.mesh.visible = false
    G.scene:add(self.model.mesh)
  end
  Peer.get_speech = function(self) return if T(self.words) then self.words else TAG end
  Peer.get_spared = function(self) return false end
  Peer.say = function(self, text, t)
    if t == nil then
      t = 4
    end
    self.words = { text = text, t = t, dur = t }
  end
  Peer.wear = function(self, look)
    self.look = tidy(nil, look)
    self.def.look = wears(nil, self.look)
    self.model:wear(self.def.look)
  end
  R.getters(Peer, { "speech" })
  local Online = R.class("Online")
  Online.constructor = function(self, net)
    self.net = net
    self.peers = R.Map.new()
    self.list = {}
    self.sendT = 0
    self.safe = 0
    self.by = nil
    self.kinds = KINDS(nil)
    self.own = if len(G.vehicles.list) ~= 0 then R.max(R.unpack(R.dyn(G.vehicles.list, "map", function(_, v) return R.num(R.slice(v.id, 3)) end))) else 0
    self.folk = Folk.new(self)
    self.fleet = Fleet.new(self)
    self.along = Along.new(self)
    G:on("newDay", function(_)
      if G.online == self then
        G.hud:banner("วัน" .. S(G.clock:get_dayName()), "เช้าวันใหม่ที่ ม.ป. — ทุกคนเริ่มพร้อมกัน", { time = 3 })
      end
    end)
    net:listen(function(_, kind, id, a, b, c) return self:hear(kind, id, a, b, c) end)
  end
  Online.begin = function(self)
    local s = G.state
    self.net:act("join", s.name, self:mine())
    if T(self.net:owns()) then
      self:given()
    end
  end
  Online.mine = function(self)
    local l = G.state.look
    return { sex = if T(l.sex) then l.sex else "m", outfit = l.outfit, skin = l.skin, hair = l.hair, glasses = not not T(l.glasses), ink = R.merge(l.ink or {}) }
  end
  Online.hear = function(self, kind, id, a, b, c)
    if kind == "join" then
      self:leave(id, true)
      local p_ = Peer.new(id, plain(nil, a, 20), b)
      self.peers:set(id, p_)
      self.list = R.arr(R.values(self.peers), true)
      self.folk:again()
      if T(c) then
        G.hud:notify("🟢 <b>" .. S(p_.name) .. "</b> เข้ามาแล้ว", "money", 3)
      end
      return
    end
    if kind == "folk" then
      self.folk:hear(id, a)
      return
    end
    if kind == "host" then
      self.folk:hostIs(id)
      return
    end
    if kind == "lead" then
      self.folk:owned(id, a)
      return
    end
    if kind == "rammed" then
      self:rammed(id, a, b, c)
      return
    end
    if kind == "car" then
      self.fleet:hear(a, b)
      return
    end
    if kind == "ride" then
      self.along:hear(id, a, b)
      return
    end
    if kind == "owned" then
      self:given()
      return
    end
    if kind == "killed" then
      G.hud:banner("ล้มคู่ต่อสู้ได้", if T(b) then "ป้องกันตัว ไม่ติดดาว" else "ติด 3 ดาว ตำรวจกำลังมา", { time = 3 })
      if not T(b) then
        G.conduct:murder()
      end
      return
    end
    if kind == "hurt" then
      self:hurt(id, a, b, c)
      return
    end
    local p = self.peers:get(id)
    if not T(p) then
      return
    end
    if kind == "leave" then
      self:leave(id)
    elseif kind == "look" then
      p:wear(a)
    elseif kind == "own" then
      local on = not not T(a) and not not T(p.v) and not not T(p.veh) and (p.veh[2] or nan) < 0
      p.soon = if on then a else nil
      if not on then
        self:parked(p, a)
      end
    elseif kind == "at" then
      R.dyn(self, "at", p, a)
    elseif kind == "did" then
      self:seen(p, a, b)
    elseif kind == "say" then
      p:say(plain(nil, a, 120), 5)
      G.hud:notify("💬 <b>" .. S(p.name) .. ":</b> " .. S(p.words.text), "", 5)
    elseif kind == "died" then
      p.health = 0
    end
  end
  Online.leave = function(self, id, quiet)
    if quiet == nil then
      quiet = false
    end
    local p = self.peers:get(id)
    if not T(p) then
      return
    end
    p.soon = nil
    self:parked(p, nil)
    self:alight(p)
    G.scene:remove(p.model.mesh)
    p.model:dispose()
    p.present = false
    self.peers:delete(id)
    self.list = R.arr(R.values(self.peers), true)
    if not quiet then
      G.hud:notify("⚪ <b>" .. S(p.name) .. "</b> ออกไปแล้ว", "", 3)
    end
  end
  Online.given = function(self) G.arms:given() end
  Online.tell = function(self)
    local p = G.player
    local m = p.model
    local v = if T(p.vehicle) and not p.mount then p.vehicle else nil
    local at = if T(v) then v.pos else p.pos
    local id = if T(v) then R.num(R.slice(v.id, 3)) else 0
    local bits = 0
    R.forEach(MODES, function(_, k, i)
      if (m.target[ix(k)] or nan) > 0.5 then
        bits += 2 ^ i
      end
    end)
    self.net:send({ at.x, at.y, at.z, if T(v) then v.heading else p.heading, if T(v) then v.speed else hypot(p.vel.x, p.vel.z), bits, math.max(0, R.indexOf(HANDS, if T(m.arm) then m.arm else "")), p.health, if T(v) then R.indexOf(self.kinds, v.kind) + 1 else 0, if id > (self.own or nan) then if v.has then -1 - encode(nil, v.has) else 0 else id, if T(v) then THREE.Color.new(v.color):getHex() else 0, if T(v) then 0 else p.vel.x, if T(v) then 0 else p.vel.z, if T(m.aimUp) then m.aimUp else 0, if T(v) then v.steerAng else 0, if T(v) then v.pitch else 0, if T(v) then v.roll else 0, G.conduct.stars })
  end
  Online.at = function(self, p, n)
    local first = not p.present or p.pos:distanceTo(p.to:set(R.index(n, 0), R.index(n, 1), R.index(n, 2))) > 12
    p.to:set(R.index(n, 0), R.index(n, 1), R.index(n, 2))
    p.toH = R.index(n, 3)
    p.speed = R.index(n, 4)
    p.bits = R.index(n, 5)
    local _t1 = HANDS[ix(R.index(n, 6))]
    p.hand = if T(_t1) then _t1 else nil
    p.health = R.index(n, 7)
    p.veh = R.slice(n, 8, 11)
    p.vel:set(R.index(n, 11), 0, R.index(n, 12))
    p.aimUp = R.index(n, 13)
    p.steer = R.index(n, 14)
    p.pitch = R.index(n, 15)
    p.roll = R.index(n, 16)
    p.stars = R.index(n, 17)
    if T(p.veh[1]) then
      p.vel:set(math.sin(p.toH) * p.speed, 0, math.cos(p.toH) * p.speed)
    end
    if first then
      p.pos:copy(p.to)
      p.heading = p.toH
    end
    p.heard = G.time
    p.present = true
  end
  Online.update = function(self, dt)
    self.safe -= dt
    self.sendT -= dt
    if (self.sendT or nan) <= 0 then
      self.sendT = EVERY
      self:tell()
      self.folk:tell()
      self.fleet:tell()
      self:leaves()
      local l = R.JSON_stringify(self:mine())
      if self.worn ~= nil and self.worn ~= l then
        self.net:act("look", self:mine())
      end
      self.worn = l
    end
    for _, p in iter(self.list) do
      self:stays(p)
    end
    for _, p in iter(self.list) do
      if not p.beside then
        self:move(p, dt)
      end
    end
    for _, p in iter(self.list) do
      if p.beside then
        self:move(p, dt)
      end
    end
    self.folk:update(dt)
    self.fleet:update(dt)
    self.along:update()
  end
  Online.move = function(self, p, dt)
    local m = p.model
    if p.present and G.time - R.num(p.heard) > GONE then
      p.present = false
      self:alight(p)
    end
    local _t3 = T(p.words)
    if _t3 then
      local _t2 = p.words.t - dt
      p.words.t = _t2
      _t3 = _t2 <= 0
    end
    if _t3 then
      p.words = nil
    end
    if not p.present or G.farm:here(p.to) then
      self:alight(p)
      m.mesh.visible = false
      return
    end
    local late = math.min(0.25, G.time - R.num(p.heard))
    local k = 1 - math.exp(-11 * (dt or nan))
    p.pos.x += (p.to.x + p.vel.x * late - p.pos.x) * k
    p.pos.z += (p.to.z + p.vel.z * late - p.pos.z) * k
    p.pos.y += (p.to.y - p.pos.y) * k
    p.heading = dampAngle(nil, p.heading, p.toH, 12, dt)
    R.forEach(MODES, function(_, q, i) return m:set(q, math.fmod(math.floor(R.num(p.bits) / 2 ^ i), 2) == 1) end)
    p.state = if (m.target.fall or 0) ~= 0 then "fall" else if T(m.target.sit) then "sit" else "idle"
    m.arm = p.hand
    m.aimUp = p.aimUp
    local far = G.camera.position:distanceToSquared(p.pos)
    m.mesh.visible = (far or nan) < math.max(150, G.see.far) ^ 2
    if T(p.veh[1]) then
      self:drive(p, dt)
      return
    end
    self:alight(p)
    if self.along:show(p, dt) then
      return
    end
    m:set("ride", false)
    if T(m.mesh.visible) then
      m:setFar((far or nan) > 170)
      m:update(dt, p.speed)
    end
    m.mesh.position:copy(p.pos)
    m.mesh.rotation:set(0, p.heading, 0)
  end
  Online.own1 = function(self, kind, id)
    local L = G.vehicles
    local _t5
    if (id or nan) > 0 then
      local _t4 = R.find(L.list, function(_, v)
      return v.id == "veh" .. S(id) and v.kind == kind and not T(v.driver) and not T(v.route) and not v.getOn and not ((v.broken or 0) ~= 0) and (v.ghost or (v.parked and not v.ai)) and not R.some((L.outings or {}), function(_, o) return o.away == v end)
    end)
      _t5 = if T(_t4) then _t4 else nil
    else
      _t5 = nil
    end
    return _t5
  end
  Online.like = function(self, kind, id, colour, x, z, h)
    return Vehicle.new(kind, colour, x, z, h, if (id or nan) < 0 and T(SPECS[kind].own) then { tune = decode(nil, math.min(2 ^ 24, -1 - R.num(id))), owner = "them" } else {})
  end
  Online.leaves = function(self)
    local v = G.garage.out
    local P = G.player
    local on = if T(v) and P.vehicle ~= v and not ((v.broken or 0) ~= 0) and not v.tum then { R.indexOf(self.kinds, v.kind) + 1, encode(nil, v.has), v.pos.x, v.pos.y, v.pos.z, v.heading } else nil
    local w = self.left
    if (self.leftT or nan) > (G.time or nan) or (not on and not (w and w ~= 0)) or (on and (w and w ~= 0) and on[1] == w[1] and on[2] == w[2] and math.abs(on[3] - w[3]) + math.abs(on[4] - w[4]) + math.abs(on[5] - w[5]) < 0.1 and math.abs(on[6] - w[6]) < 0.05) then
      return
    end
    self.leftT = G.time + 0.5
    self.left = on
    self.net:act("own", on)
  end
  Online.parked = function(self, p, l)
    local L = G.vehicles
    if T(p.own) then
      L.wrecks:mend(p.own)
      L:remove(p.own)
      p.own = nil
    end
    local kind = if T(l) then self.kinds[l[1] - 1 + 1] else l
    if not T(kind) or not T(SPECS[ix(kind)].own) then
      return
    end
    local _t6 = Vehicle.new(kind, "#ffffff", l[3], l[5], l[6], { tune = decode(nil, l[2]), owner = "them", y = l[4] })
    p.own = _t6
    local v = _t6
    v.lock = p.name
    L:add(v)
    v.pos:set(l[3], l[4], l[5])
    p.ownAt = l
  end
  Online.stays = function(self, p)
    local v = p.own
    local l = p.ownAt
    if not T(v) then
      return
    end
    v.cond = 100
    if (v.broken or 0) ~= 0 or v.dented then
      v.fuse = nil
      G.vehicles.wrecks:mend(v)
    end
    if math.abs(v.pos.x - l[3]) + math.abs(v.pos.z - l[5]) > 0.06 or v.tum or v.tip or (v.fallen or 0) ~= 0 then
      p.ownT += 1
      if (p.ownT or nan) > 45 then
        self:parked(p, l)
      end
    else
      p.ownT = 0
    end
  end
  Online.drive = function(self, p, dt)
    local k, id, colour = p.veh[1], p.veh[2], p.veh[3]
    local kind = self.kinds[R.num(k) - 1 + 1]
    local key = S(kind) .. ":" .. S(id) .. ":" .. S(colour)
    local m = p.model
    if not (kind and kind ~= "") then
      return
    end
    if p.ride == key and not p.lent and (p.own1T or nan) < (G.time or nan) and (id or nan) > 0 then
      p.own1T = G.time + 0.5
      if T(self:own1(kind, id)) then
        self:alight(p)
      end
    end
    if p.ride ~= key then
      self:alight(p)
      p.ride = key
      local L = G.vehicles
      local same = self:own1(kind, id)
      p.own1T = G.time + 0.3
      if (id or nan) < 0 then
        self:parked(p, nil)
      end
      local _t7 = if T(same) then same else self:like(kind, id, "#" .. R.padStart(R.toString(round(colour), 16), 6, "0"), p.pos.x, p.pos.z, p.heading)
      p.v = _t7
      local v_ = _t7
      p.lent = not not T(same)
      if T(same) then
        L:remove(v_)
      end
      G.scene:add(v_.group)
      v_.driver = p
      v_.parked = false
      v_.ai = nil
      v_.goal = nil
      v_.word = nil
      v_.keeps = if T(v_.riderModel) then v_.riderModel else nil
      v_.riderModel = m
      v_.group:add(m.mesh)
      m.mount = nil
      m:clearModes()
      m.target.ride = 1
      m.blend.ride = 1
      if T(v_.spec.engine) then
        G.audio:engineStart(v_.id, v_.spec.voice)
      end
    end
    local v = p.v
    local S_ = v.spec
    m:set("ride", true)
    m:set("sit", false)
    v.pos:copy(p.pos)
    v.heading = p.heading
    v.speed = p.speed
    v.steerAng = p.steer
    v.pitch = p.pitch
    v.roll = p.roll
    m.mesh.position:set(S_.seat[1], v:seatY(m.H), S_.seat[2])
    m.mesh.rotation:set(0, 0, 0)
    if S_.tinted then
      m.mesh.visible = false
    end
    G.vehicles:sync(v, dt)
    if T(S_.engine) then
      local _t8 = G.audio:from(v.pos, 7, 75)
      local loud, side = _t8[1], _t8[2]
      G.audio:engineSet(v.id, clamp(nil, math.abs(v.speed) / S_.max, 0, 1) + 0.12, loud, side)
    end
  end
  Online.alight = function(self, p)
    local v = p.v
    p.ride = ""
    if not T(v) then
      return
    end
    p.v = nil
    v.driver = nil
    v.riderModel = v.keeps
    if T(v.riderModel) and v.riderModel ~= p.model then
      v.riderModel.mesh.visible = false
    end
    v.speed = 0
    v.steerAng = 0
    G.audio:engineStop(v.id)
    v.group:remove(p.model.mesh)
    G.scene:add(p.model.mesh)
    p.model:set("ride", false)
    p.model.blend.ride = 0
    G.scene:remove(v.group)
    if p.lent then
      v.parked = true
      G.vehicles:add(v)
      if T(v.word) then
        self.fleet:toward(v, v.word)
      end
    end
    if T(p.soon) then
      local l = p.soon
      p.soon = nil
      self:parked(p, l)
    end
  end
  Online.get_targets = function(self) return R.filter(self.list, function(_, p) return p.present and (p.health or nan) > 0 and not G.farm:here(p.to) end) end
  Online.strike = function(self, p, kind, k)
    if k == nil then
      k = 1
    end
    if (self.safe or nan) > 0 then
      self.safe = 0
    end
    self.net:act("hit", p.id, kind, clamp(nil, k, 0, 1))
    G.audio:blow(if kind == "sling" or isGun(nil, kind) then "shot" else kind, 1, p.pos)
    G.audio:ouch(p, false)
    p.model.hitT = 0.3
    p.model.hitSide = if random() < 0.5 then 1 else -1
  end
  Online.hurt = function(self, id, n, kind, theirs)
    if theirs == nil then
      theirs = false
    end
    local q = self.peers:get(id)
    local P = G.player
    if (G.conduct.busy or 0) ~= 0 or (self.safe or nan) > 0 then
      return
    end
    self.by = { id = id, t = G.time }
    local _t10 = n
    local _t9 = WAYS[ix(kind)]
    P:damage(_t10, S(if T(_t9) then _t9 else "โดน") .. (if T(q) then " โดย " .. S(q.name) else ""), nil)
    if T(theirs) and (P.health or nan) > 0 and T(q) and not (G.time - (self.warnT or -99) < 20) then
      self.warnT = G.time
      G.hud:notify("⚔️ <b>" .. S(q.name) .. "</b> ทำร้ายคุณ สู้กลับได้ <b>ไม่ติดดาว</b>", "bad", 4)
    end
  end
  Online.ram = function(self, v, fx, fz, speed, L, S_)
    local s = if speed < 0 then -1 else 1
    local x = v.pos.x + fx * L * s
    local z = v.pos.z + fz * L * s
    local hit = false
    for _, p in self:get_targets() do
      if (T(p.veh) and T(p.veh[1])) or p.beside or G.time - p.ramT < 1.2 or math.abs(p.pos.y - v.pos.y) > 1.8 or hypot(p.pos.x - x, p.pos.z - z) > S_.r + 0.5 then
        continue
      end
      local k = math.abs(speed) * (if T(S_.car) then 1 else if v.kind == "bicycle" then 0.45 else 0.93)
      if k < 4.5 then
        continue
      end
      p.ramT = G.time
      hit = true
      if (self.safe or nan) > 0 then
        self.safe = 0
      end
      self.net:act("ram", p.id, k)
      G.audio:blow("kick", 1, p.pos)
      G.audio:ouch(p, k > 20)
      p.model.hitT = 0.3
      G.player.shake = math.min(1, G.player.shake + 0.35)
    end
    return hit
  end
  Online.rammed = function(self, id, n, d, theirs)
    local P = G.player
    if (G.conduct.busy or 0) ~= 0 or (self.safe or nan) > 0 or T(P.vehicle) or (T(P.seat) and T(P.seat.cab)) or not T(d) then
      return
    end
    if T(P.seat) then
      P:stand()
    end
    local from = P.pos:clone()
    from.y += 0.3
    if (n or nan) > 0 then
      self:hurt(id, n, "ram", theirs)
    else
      P.vel.x += d[1] * 0.5
      P.vel.z += d[2] * 0.5
      P.model.hitT = 0.3
      P.shake = math.min(1, P.shake + 0.3)
      G.audio:blow("kick", 1, P.pos)
    end
    local _t11 = hypot(d[1], d[2])
    local k = math.min(0.6, 11 / (if (_t11 or 0) ~= 0 then _t11 else 1))
    if (n or nan) > 0 and (P.health or nan) > 0 then
      toss(nil, P, { from = from, vx = d[1] * k, vy = 3.2, vz = d[2] * k, hurt = 0, why = "ถูกรถชน" })
    end
  end
  Online.did = function(self, kind, side, from, to)
    if side == nil then
      side = 1
    end
    if from == nil then
      from = nil
    end
    if to == nil then
      to = nil
    end
    self.net:act("did", kind, if from then R.join_(false, side, true, from, true, to) else { side })
  end
  Online.seen = function(self, p, kind, n)
    if not p.present or G.farm:here(p.to) or p.pos:distanceTo(G.camera.position) > 90 then
      return
    end
    if len(n) < 7 then
      local swing = kind == "stick"
      local _t12 = ({ stomp = 0.62, stick = 0.56, kick = 0.5 })[ix(kind)]
      local dur = if T(_t12) then _t12 else 0.32
      p.model.punch = { kind = if swing then "swipe" else kind, side = if (n[1] or nan) < 0 then -1 else 1, t = 0, dur = dur }
      G.audio:swing(1, swing, p.pos)
      return
    end
    G.arms:ghost(p, kind, R.slice(n, 1, 4), R.slice(n, 4, 7))
    p.model.recoil = 1
  end
  Online.die = function(self, why)
    local C_ = G.conduct
    local p = G.player
    if (C_.busy or 0) ~= 0 then
      return
    end
    C_.busy = true
    p.control = false
    if T(p.vehicle) then
      G.vehicles:exit(p, true)
    end
    if T(p.seat) then
      p:stand()
    end
    if T(G.ui.close) and T(G.ui.modal) then
      G.ui:close()
    end
    p.model:set("fall", true)
    p.down = true
    G.state.stats.fainted += 1
    G.audio:fail()
    self.net:act("dead", if T(self.by) and G.time - self.by.t < 0.5 then self.by.id else 0)
    self.by = nil
    local words = (if T(why) then S(why) .. " · " else "") .. C_:fine(false)
    if G.missions then
      G.missions:fail("เสียชีวิต")
    end
    do
      for s = 0, LIE - 1 do
        W.setTimeout(nil, function(_)
          if (C_.busy or 0) ~= 0 then
            G.hud:timer(LIE - s, true)
          end
        end, s * 1000)
      end
    end
    G.hud:banner("เสียชีวิต", words, { fail = true, time = 5 })
    W.setTimeout(nil, function(_) return G.hud:fade(true) end, LIE * 1000 - 700)
    W.setTimeout(nil, function(_)
      local at = PLACES[math.floor(random() * #PLACES) + 1]
      C_.stars = 0
      C_.unseen = 0
      C_:forget()
      p:spawn(at[1], at[2], at[3], at[4])
      p.health = 100
      p.stamina = 100
      p.control = true
      C_.busy = false
      self.safe = 3
      G.hud:timer(nil)
      G.hud:fade(false)
      self.net:act("alive")
    end, LIE * 1000)
  end
  Online.blips = function(self, l)
    self.folk:blips(l)
    for _, p in iter(self.list) do
      if p.present and not G.farm:here(p.to) then
        R.dyn(l, "push", { x = p.pos.x, y = p.pos.y, z = p.pos.z, color = "#4fa8ff", icon = if T(p.veh) and T(p.veh[1]) then "moto" else "face" })
      end
    end
  end
  E.Online = Online
end
