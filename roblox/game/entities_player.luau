-- Made from the web game's src/entities/player.js by roblox/tools/build.mjs. Change that file, not this one.
--!nocheck
--!nolint
return function(R, M, W)
local E = M["entities/player"]
local len, ix, T, S, add, iter, nan = R.len, R.ix, R.T, R.S, R.add, R.iter, 0 / 0
local function round(x) return math.floor(x + 0.5) end
local function trunc(x) return x < 0 and math.ceil(x) or math.floor(x) end
local function hypot(a, b) return math.sqrt(a * a + b * b) end
local random = R.random
  local torch = M["world/nightlights"].torch
  local THREE = M["lib/three"]
  local G = M["core/game"].G
  local clamp = M["core/util"].clamp
  local damp = M["core/util"].damp
  local dampAngle = M["core/util"].dampAngle
  local lerp = M["core/util"].lerp
  local angleDiff = M["core/util"].angleDiff
  local Humanoid = M["entities/humanoid"].Humanoid
  local outfitOf = M["entities/humanoid"].outfitOf
  local SKIN = M["entities/humanoid"].SKIN
  local stripped = M["entities/humanoid"].stripped
  local paintOwn = M["entities/body"].paintOwn
  local WEAPONS = M["entities/arms"].WEAPONS
  local isGun = M["entities/arms"].isGun
  local eatable = M["entities/arms"].eatable
  local EATS = M["entities/arms"].EATS
  local place = M["entities/chassis"].place
  local tilt = M["entities/chassis"].tilt
  local rollStep = M["entities/roll"].rollStep
  local endRoll = M["entities/roll"].endRoll
  local surfaceAt, pointInPoly
  local PLAYER_HEIGHT = 1.71
  E.PLAYER_HEIGHT = PLAYER_HEIGHT
  local EYE = 1.6
  E.EYE = EYE
  local function runSpeed(_, stage) return 6.4 + 0.25 * stage end
  E.runSpeed = runSpeed
  local function playerLookOpts(self, look)
    if look == nil then
      look = {}
    end
    local o = outfitOf(nil, look)
    local girl = look.sex == "f"
    local _t2 = girl
    local _t1 = SKIN[ix(look.skin)]
    return R.merge({
      height = PLAYER_HEIGHT,
      female = _t2,
      skin = if T(_t1) then _t1 else SKIN.tan,
      hair = "#121212",
      hairStyle = if T(look.hair) then look.hair else if girl then "bob" else "spiky"
    }, o, { build = 1, glasses = not not T(look.glasses), own = true })
  end
  E.playerLookOpts = playerLookOpts
  local UP = THREE.Vector3.new(0, 1, 0)
  local tmpV = THREE.Vector3.new()
  local DRAW = WEAPONS.sling.draw
  local function smooth01(_, x)
    local t = clamp(nil, x, 0, 1)
    return t * t * (3 - 2 * t)
  end
  local Player = R.class("Player")
  Player.constructor = function(self, scene, look)
    self.scene = scene
    self.pos = THREE.Vector3.new(66, 0, 80)
    self.vel = THREE.Vector3.new()
    self.yaw = math.pi
    self.pitch = 0
    self.heading = math.pi
    self.radius = 0.28
    self.onGround = true
    self.crouching = false
    self.sprinting = false
    self.health = 100
    self.stamina = 100
    self.staminaLock = 0
    self.mode = "tp"
    self.tpDist = 3.2
    self.vehicle = nil
    self.hauled = nil
    self.seat = nil
    self.control = true
    self.bobPhase = 0
    self.bob = 0
    self.stepAcc = 0
    self.fallStartY = 0
    self.minVy = 0
    self.lookOffset = 0
    self.recentering = false
    self.camPos = THREE.Vector3.new()
    self.shake = 0
    self:setLook(look)
  end
  Player.setLook = function(self, look)
    self.look = look
    if self.model then
      self.scene:remove(self.model.mesh)
      self.model:dispose()
    end
    paintOwn(nil, look.ink)
    local o = playerLookOpts(nil, look)
    self.model = Humanoid.new(R.merge(if T(self.bare) and not o.female then stripped(nil, o, if self.bare == true then nil else self.bare) else o, R.nul({ glove = if T(self.gloves) then self.gloves else nil }, "glove")))
    self.model.mesh.castShadow = true
    self.scene:add(self.model.mesh)
  end
  Player.spawn = function(self, x, y, z, yaw)
    if yaw == nil then
      yaw = self.yaw
    end
    endRoll(nil, self)
    if G.physics then
      y = G.physics:groundAt(x, z, add(y, 0.6))
    end
    self.pos:set(x, y, z)
    self.vel:set(0, 0, 0)
    local _t3 = yaw
    self.heading = _t3
    self.yaw = _t3
    self.pitch = 0
    self.seat = nil
    self.onGround = true
    self.minVy = 0
    self.dismount = nil
    self.model.mount = nil
    self.model:clearModes()
    self.model.mesh.visible = true
    self.down = false
  end
  Player.get_eyeHeight = function(self)
    if (self.down or 0) ~= 0 then
      return 0.45
    end
    if T(self.seat) then
      return 1.12
    end
    if (self.roll or 0) ~= 0 then
      return EYE - 1.05 * self.roll.low
    end
    if self.climb then
      local u = math.min(1, self.climb.t / self.climb.dur)
      return EYE - (if self.climb.kind == "vault" then 0.3 else 0.5) * math.sin(math.pi * u)
    end
    return if self.crouching then 1.05 else EYE
  end
  Player.get_bodyTop = function(self) return if self.crouching or T(self.seat) then 1.2 else PLAYER_HEIGHT end
  Player.sitAt = function(self, seat, onStand)
    self.seat = seat
    self.onStand = onStand or nil
    self.pos:set(seat.x, seat.y, seat.z)
    self.vel:set(0, 0, 0)
    self.heading = seat.h
    self.yaw = seat.h
    self.pitch = -0.1
    seat.taken = "player"
  end
  Player.stand = function(self)
    if not T(self.seat) then
      return
    end
    local s = self.seat
    if T(s.cab) then
      G.online.along:off()
      return
    end
    s.taken = nil
    self.seat = nil
    local P = G.physics
    local sn = math.sin(s.h)
    local cs = math.cos(s.h)
    for _, _t4 in { { -0.15, 0 }, { 0.6, 0 }, { -0.6, 0 }, { 0, 0.65 }, { 0, -0.65 }, { 0.5, 0.65 }, { 0.5, -0.65 }, { -0.6, 0.65 }, { -0.6, -0.65 }, { 0.9, 0 } } do
      local f, l = _t4[1], _t4[2]
      local x = s.x + sn * f + cs * l
      local z = s.z + cs * f - sn * l
      if not ((P:free(x, s.y + 0.35, z, 0.3, 1.3) or 0) ~= 0) or not P:lineOfSight(s.x, s.y + 1.3, s.z, x, s.y + 1.3, z) then
        continue
      end
      self.pos.x = x
      self.pos.z = z
      break
    end
    local cb = self.onStand
    self.onStand = nil
    if cb then
      cb(nil)
    end
  end
  Player.catchBreath = function(self, dt)
    self.staminaRegenDelay = (if (self.staminaRegenDelay or 0) ~= 0 then self.staminaRegenDelay else 0) - (dt or nan)
    if (self.staminaRegenDelay or nan) <= 0 then
      self.stamina = math.min(100, self.stamina + (dt or nan) * 20)
    end
  end
  Player.damage = function(self, n, why, by)
    if why == nil then
      why = ""
    end
    if by == nil then
      by = nil
    end
    if (n or nan) <= 0 or (self.health or nan) <= 0 or (T(G.bout) and T(G.bout.on)) then
      return
    end
    self.health = math.max(0, self.health - n)
    self.shake = math.min(1, self.shake + n / 40)
    G.audio:hit((self.health or nan) <= 0)
    if G.hud then
      G.hud:flashDamage()
    end
    if (self.health or nan) <= 0 and G.online then
      G.online:die(why)
    elseif (self.health or nan) <= 0 and (G.conduct or 0) ~= 0 then
      local cop = if T(by) and not by.def.pistol then by else G.conduct:arrester()
      if T(cop) and (G.conduct.stars or nan) > 0 then
        G.conduct:caught(cop)
      else
        G.conduct:faint(why)
      end
    end
  end
  Player.update = function(self, dt)
    local inp = G.input
    local phone = G.ui.modal == "phone"
    local canLook = (not T(G.ui.modal) or phone) and not G.cutCam
    if canLook then
      if T(self.vehicle) then
        local o = self.lookOffset - inp.look.x
        self.lookOffset = if self.mode == "fp" then clamp(nil, o, -2.2, 2.2) else math.atan2(math.sin(o), math.cos(o))
        if (inp.look.x or 0) ~= 0 or (inp.look.y or 0) ~= 0 then
          self.recentering = false
        end
        if T(inp:pressed("recenter")) then
          self.recentering = true
        end
      else
        self.yaw -= inp.look.x
      end
      self.pitch = clamp(nil, self.pitch - inp.look.y, -1.45, 1.45)
    end
    if T(inp:pressed("camera")) and not T(G.ui.modal) then
      self.mode = if self.mode == "fp" then "tp" else "fp"
      self.forceShowHead = false
      if T(self.vehicle) then
        self:faceAhead()
      end
      G.hud:setVisible(true)
      if G.hud then
        G.hud:notify(if self.mode == "fp" then "มุมมองบุคคลที่ 1" else "มุมมองบุคคลที่ 3")
      end
    end
    if T(inp:pressed("torch")) and self.control and (not T(G.ui.modal) or phone) then
      torch(nil)
    end
    if (inp.wheelDelta or 0) ~= 0 and self.mode == "tp" then
      self.tpDist = clamp(nil, self.tpDist + inp.wheelDelta * 0.4, 1.6, 7)
    end
    if (self.health or nan) > 0 and (self.health or nan) < 70 then
      self.health = math.min(70, self.health + (dt or nan) * 0.6)
    end
    if T(self.vehicle) or T(self.seat) then
      self.sprinting = false
      self:catchBreath(dt)
    end
    if T(self.vehicle) then
      self.model:set("ride", not self.mount and not (self.hauled and T(self.hauled.free)))
      self.model:set("sit", false)
      self.model:set("air", false)
      self:updateModel(dt, if self.mount then self.mount.sp else 0)
      return
    end
    if self.dismount then
      self:updateModel(dt, 0)
      G.vehicles:dismountStep(self, dt)
      return
    end
    self.model:set("ride", false)
    if (self.roll or 0) ~= 0 and (self.down or 0) ~= 0 then
      endRoll(nil, self)
    end
    if (self.roll or 0) ~= 0 then
      self.model:set("air", false)
      self.model:set("crouch", false)
      self:updateModel(dt, 0)
      if rollStep(nil, self, dt) then
        return
      end
    end
    self.model:set("phone", phone and not T(self.seat) and not ((self.down or 0) ~= 0))
    if T(self.seat) and T(self.seat.cab) then
      if self.control and (not T(G.ui.modal) or phone) and (T(inp:pressed("jump")) or T(inp:pressed("vehicle"))) then
        inp:consume("jump")
        inp:consume("vehicle")
        self:stand()
      else
        self.model:set("sit", false)
        self.model:set("air", false)
        self.model:set("crouch", false)
        self.model:set("ride", true)
        self:updateModel(dt, 0)
        return
      end
    end
    if T(self.seat) then
      local wantsUp = self.control and (hypot(inp.move.x, inp.move.y) > 0.5 or inp:pressed("jump"))
      if T(wantsUp) and not self.seatLocked then
        self:stand()
      else
        self.pos:set(self.seat.x, self.seat.y, self.seat.z)
        self.heading = self.seat.h
        self.model:set("sit", true)
        self:updateModel(dt, 0)
        return
      end
    end
    self.model:set("sit", false)
    if (self.pep or nan) > 0 then
      self.pep -= dt
      self.stamina = 100
      if (self.pep or nan) <= 0 then
        G.hud:notify("รสบ๊วยจอมพลังหมดแล้ว")
      end
    end
    if self.climb then
      self:updateClimb(dt)
      self:updateAttack(dt)
      self:updateModel(dt, 0)
      return
    end
    local ctrl = self.control and not T(G.ui.modal)
    local stroll = ctrl or (phone and self.control)
    local mx = if stroll then inp.move.x else 0
    local my = if stroll then inp.move.y else 0
    if T(self.autoWalk) then
      mx = self.autoWalk.x
      my = self.autoWalk.y
    end
    local mag = math.min(1, hypot(mx, my))
    if ctrl and T(inp:pressed("crouch")) then
      self.crouching = not self.crouching
    end
    local _t6 = stroll
    if _t6 then
      local _t5 = inp:held("sprint")
      _t6 = if T(_t5) then _t5 else G.touchSprint
    end
    local _t7 = if T(_t6) then mag > 0.3 else _t6
    local wantSprint = if T(_t7) then not self.crouching else _t7
    if (self.stamina or nan) <= 0 then
      self.staminaLock = 1.5
    end
    self.staminaLock -= dt
    local _t8 = if T(wantSprint) then (self.staminaLock or nan) <= 0 else wantSprint
    self.sprinting = if T(_t8) then (self.stamina or nan) > (if self.winded then 30 else 0) else _t8
    if (self.stamina or nan) <= 0 then
      self.winded = true
    elseif T(self.sprinting) or (self.stamina or nan) > 30 then
      self.winded = false
    end
    if T(self.sprinting) then
      self.stamina = math.max(0, self.stamina - (dt or nan) * 5 / (1 + 0.2 * (if (G.state.fitness or 0) ~= 0 then G.state.fitness else 0)))
      self.staminaRegenDelay = 1
      G.state.stats.sprint += dt
    else
      self:catchBreath(dt)
    end
    local speed = if self.crouching then 1.5 else if T(self.sprinting) then runSpeed(nil, if (G.state.fitness or 0) ~= 0 then G.state.fitness else 0) else if mag < 0.55 and inp.lastDevice ~= "kbm" then 1.7 else 2.6
    if T(G.input:held("walk")) then
      speed = 1.6
    end
    if self.atk and (self.atk.busy or nan) > 0 then
      speed *= 0.55
    end
    local aiming = not not (T(self.aim) and (T(self.aim.on) or (self.aim.pop or nan) > 0))
    if aiming and T(self.aim.on) then
      speed = math.min(speed, 1.9)
    end
    local cy = math.cos(self.yaw)
    local sy = math.sin(self.yaw)
    local fwdX = sy
    local fwdZ = cy
    local rgtX = -cy
    local rgtZ = sy
    local wx = fwdX * my + rgtX * mx
    local wz = fwdZ * my + rgtZ * mx
    local wl = hypot(wx, wz)
    if wl > 1 then
      wx /= wl
      wz /= wl
    end
    local tx = wx * speed
    local tz = wz * speed
    local accel = if self.onGround then 14 else 2.5
    self.vel.x = damp(nil, self.vel.x, tx, accel, dt)
    self.vel.z = damp(nil, self.vel.z, tz, accel, dt)
    if self.mode == "fp" then
      self.heading = self.yaw
    elseif aiming then
      self.heading = dampAngle(nil, self.heading, self.yaw, 16, dt)
    elseif wl > 0.1 then
      self.heading = dampAngle(nil, self.heading, math.atan2(wx, wz), 10, dt)
    end
    local dirX = if wl > 0.2 then wx / wl else math.sin(self.heading)
    local dirZ = if wl > 0.2 then wz / wl else math.cos(self.heading)
    self.jumpCool = math.max(0, (if (self.jumpCool or 0) ~= 0 then self.jumpCool else 0) - (dt or nan))
    if ctrl and T(inp:pressed("jump")) and not self.crouching then
      if self.onGround and (self.jumpCool or nan) <= 0 then
        if not self:tryClimb(true, dirX, dirZ) then
          self.vel.y = 5.3
          self.onGround = false
          self.jumpFromY = self.pos.y
          self.airT = 0
          if T(self.sprinting) then
            self.vel.x += dirX * 0.9
            self.vel.z += dirZ * 0.9
          end
          self.stamina = math.max(0, self.stamina - 4)
          G.audio:jump()
        end
      elseif not self.onGround then
        self:tryClimb(false, dirX, dirZ)
      end
      if self.climb then
        self:updateModel(dt, 0)
        return
      end
    end
    if ctrl and T(inp:pressed("jump")) and self.crouching then
      self.crouching = false
    end
    self.vel.y -= 20 * (dt or nan)
    if self.vel.y < -40 then
      self.vel.y = -40
    end
    local px0 = self.pos.x
    local pz0 = self.pos.z
    local stepH = if self.onGround then 0.45 else 0.25
    local P = G.physics
    local hitWall = P:moveCircle(self.pos, self.vel.x * (dt or nan), self.vel.z * (dt or nan), self.radius, self.pos.y + stepH, self.pos.y + self:get_bodyTop())
    local function through(_)
      if P:crosses(px0, pz0, self.pos, { self.pos.y + stepH + 0.05, self.pos.y + 0.85, self.pos.y + self:get_bodyTop() - 0.1 }) then
        self.pos.x = px0
        self.pos.z = pz0
      end
    end
    through(nil)
    if hitWall and not self.onGround and ctrl and wl > 0.3 and hitWall.x * dirX + hitWall.z * dirZ < -0.45 and self:tryClimb(false, dirX, dirZ) then
      self:updateModel(dt, 0)
      return
    end
    if G.npcs then
      G.npcs:pushPlayer(self.pos, self.radius)
    end
    if G.vehicles then
      G.vehicles:pushCircle(self.pos, self.radius, self.pos.y)
    end
    through(nil)
    local ground = P:groundAt(self.pos.x, self.pos.z, self.pos.y + stepH)
    local ny = self.pos.y + self.vel.y * (dt or nan)
    if self.vel.y > 0 then
      local ceil = P:ceilingAt(self.pos.x, self.pos.z, self.pos.y + 0.5)
      if ny + self:get_bodyTop() > (ceil or nan) then
        self.vel.y = 0
      end
    end
    if ny <= (ground or nan) then
      if not self.onGround then
        self:land(-self.vel.y, if (self.airT or 0) ~= 0 then self.airT else 0)
        self.jumpFromY = nil
      end
      self.pos.y = ground
      self.vel.y = 0
      self.onGround = true
    elseif self.onGround and self.vel.y <= 0 and self.pos.y - ground < 0.5 then
      self.pos.y = ground
      self.vel.y = 0
    else
      self.pos.y = ny
      self.onGround = false
    end
    if T(G.terrain) and self.pos.y < G.terrain:h(self.pos.x, self.pos.z) - 20 then
      self.pos.y = add(G.terrain:h(self.pos.x, self.pos.z), 2)
      self.vel.y = 0
    end
    if not self.crouching and P:ceilingAt(self.pos.x, self.pos.z, self.pos.y + 0.5) < self.pos.y + PLAYER_HEIGHT - 0.05 then
      self.crouching = true
    end
    local moved = hypot(self.pos.x - px0, self.pos.z - pz0)
    G.state.stats.distance += moved
    local hs = moved / math.max(dt, 0.0001)
    if self.onGround and hs > 0.5 then
      self.stepAcc += moved
      local stride = if T(self.sprinting) then 1.25 else if self.crouching then 0.7 else 0.85
      if (self.stepAcc or nan) > stride then
        self.stepAcc = 0
        G.audio:step(surfaceAt(nil, self.pos.x, self.pos.y, self.pos.z), if self.crouching then 0.4 else if T(self.sprinting) then 1.2 else 0.8, (G.sky.rain or nan) > 0.25 and not T(G.sky:covered(self.pos.x, self.pos.y + 1.9, self.pos.z)))
      end
      self.bobPhase += (dt or nan) * hs * 2.1
    end
    self.bob = damp(nil, self.bob, if self.onGround then clamp(nil, hs / 4, 0, 1.4) else 0, 8, dt)
    self.airT = if self.onGround then 0 else (if (self.airT or 0) ~= 0 then self.airT else 0) + (dt or nan)
    self.model:set("air", not self.onGround and (self.airT or nan) > 0.1)
    self.model.airV = self.vel.y / 5
    if ctrl and T(inp:pressed("action")) then
      G.arms:draw()
      inp:consume("action")
      if not (T(G.sports) and G.sports:tryKick(self)) then
        local k = G.arms:inHand()
        if k == "sling" then
          self:draw()
        elseif isGun(nil, k) then
          R.dyn(self, "pop", k)
        else
          self:attack()
        end
      end
    end
    if ctrl and T(inp:pressed("weapon")) and not (T(self.aim) and T(self.aim.on)) and not (self.atk and (self.atk.busy or nan) > 0) then
      inp:consume("weapon")
      G.wheel:open()
    end
    self:updateAim(dt, ctrl)
    self:updateAttack(dt)
    if ctrl and T(inp:pressed("vehicle")) then
      inp:consume("vehicle")
      if G.vehicles then
        G.vehicles:tryEnter(self)
      end
    end
    self.model:set("crouch", self.crouching)
    self:updateModel(dt, hs)
  end
  Player.land = function(self, speed, airT)
    if airT == nil then
      airT = 0
    end
    if (speed or nan) > 3 then
      G.audio:land()
    end
    if (airT or nan) > 0.12 or (speed or nan) > 3 then
      local k = clamp(nil, speed / 9, 0.3, 1)
      self.model.landDip = 1
      self.model.landAmt = k
      self.landCam = k
      self.jumpCool = 0.12
    end
    if (speed or nan) > 11.5 then
      self:damage((speed - 11.5) * 14, "ตกจากที่สูง")
    end
    if (speed or nan) > 6 then
      self.shake = math.min(1, self.shake + 0.3)
    end
  end
  Player.tryClimb = function(self, fromGround, dx, dz)
    local P = G.physics
    if T(self.vehicle) or T(self.seat) or self.climb or not P or (T(G.bout) and T(G.bout.on)) then
      return false
    end
    local r = self.radius
    local feet = self.pos.y
    local x0 = self.pos.x
    local z0 = self.pos.z
    if not fromGround and self.jumpFromY == nil and R.some(P.pits, function(_, q) return (x0 or nan) > (q.x0 or nan) and (x0 or nan) < (q.x1 or nan) and (z0 or nan) > (q.z0 or nan) and (z0 or nan) < (q.z1 or nan) end) then
      return false
    end
    local maxTop = if fromGround then feet + 2.05 else math.min((self.jumpFromY or feet) + 2.05, feet + 1.25)
    local edge = -1
    local top = -math.huge
    do
      local d = (r or nan) + 0.04
      while d <= (r or nan) + (if fromGround then 0.6 else 0.45) do
        local t = P:obstacleTop(x0 + dx * d, z0 + dz * d, feet + 0.9)
        if (t or nan) > feet + 0.3 then
          edge = d
          top = t
          break
        end
        d += 0.08
      end
    end
    if edge < 0 or top > maxTop or (fromGround and top < feet + 0.55) then
      return false
    end
    if not ((P:free(x0 + dx * (edge + 0.15), top, z0 + dz * (edge + 0.15), 0.12, 0.9) or 0) ~= 0) then
      return false
    end
    local far = -1
    do
      -- step 0.08
      for d = edge + 0.08, edge + 2, 0.08 do
        if P:obstacleTop(x0 + dx * d, z0 + dz * d, top - 0.05) < top - 0.35 then
          far = d
          break
        end
      end
    end
    local standY = P:groundAt(x0 + dx * (edge + 0.3), z0 + dz * (edge + 0.3), top + 0.05)
    local canStand = math.abs(standY - top) < 0.1 and (far < 0 or far - edge > 0.55)
    local kind
    local lx
    local lz
    local ly
    local crouch = false
    if canStand then
      kind = "climb"
      local d = edge + (r or nan) + 0.12
      lx = x0 + dx * d
      lz = z0 + dz * d
      ly = P:groundAt(lx, lz, top + 0.1)
      if (ly or nan) < top - 0.1 or not ((P:free(lx, ly, lz, (r or nan) * 0.9, 1.15) or 0) ~= 0) then
        return false
      end
      crouch = not ((P:free(lx, ly, lz, (r or nan) * 0.9, 1.75) or 0) ~= 0)
    elseif far > 0 and far - edge <= 1 then
      kind = "vault"
      local d = far + (r or nan) + 0.06
      lx = x0 + dx * d
      lz = z0 + dz * d
      ly = P:groundAt(lx, lz, top + 0.05)
      if not ((P:free(lx, math.max(ly, top - 1.2), lz, (r or nan) * 0.9, 1.6) or 0) ~= 0) then
        return false
      end
    else
      return false
    end
    do
      local d = edge + 0.1
      local to = hypot((lx or nan) - x0, (lz or nan) - z0)
      while d < to do
        if not ((P:free(x0 + dx * d, top + 0.02, z0 + dz * d, 0.05, 0.85) or 0) ~= 0) then
          return false
        end
        d += 0.1
      end
    end
    local h = top - feet
    self.climb = {
      kind = kind,
      t = 0,
      dur = if kind == "vault" then 0.46 + 0.1 * h else 0.6 + 0.3 * h,
      crouch = crouch,
      sx = x0,
      sy = feet,
      sz = z0,
      ex = lx,
      ey = ly,
      ez = lz,
      top = top,
      dx = dx,
      dz = dz,
      edge = math.max(0, edge - (r or nan) - 0.02)
    }
    self.heading = math.atan2(dx, dz)
    self.vel:set(0, 0, 0)
    self.onGround = false
    self.crouching = false
    self.model:set("air", false)
    G.audio:climb()
    return true
  end
  Player.updateClimb = function(self, dt)
    local c = self.climb
    c.t += dt
    local u = math.min(1, c.t / c.dur)
    local function ss(_, a, b, x_)
      local t = clamp(nil, (x_ - a) / (b - a), 0, 1)
      return t * t * (3 - 2 * t)
    end
    local k1 = ss(nil, 0, 0.4, u)
    local k2 = ss(nil, 0.35, 1, u)
    local ax = c.sx + c.dx * c.edge * k1
    local az = c.sz + c.dz * c.edge * k1
    local x = lerp(nil, ax, c.ex, k2)
    local z = lerp(nil, az, c.ez, k2)
    local y
    if c.kind == "vault" then
      local peak = c.top + 0.05
      local endY = math.max(c.ey, c.top - 1.2)
      y = if u < 0.55 then lerp(nil, c.sy, peak, ss(nil, 0, 0.55, u)) else lerp(nil, peak, endY, ss(nil, 0.55, 1, u))
    else
      y = lerp(nil, c.sy, c.ey, ss(nil, 0.08, 0.72, u))
    end
    self.pos:set(x, y, z)
    self.model.climbT = u
    self.model.climbKind = c.kind
    self.camFx = { pitch = -0.2 * math.sin(math.pi * u), roll = (if c.kind == "vault" then 0.07 else 0.04) * math.sin(2 * math.pi * u) }
    if u >= 1 then
      self.climb = nil
      self.model.climbT = nil
      self.camFx = nil
      if (c.ey or nan) < (y or nan) - 0.05 then
        self.onGround = false
        self.vel:set(c.dx * 1.5, 0, c.dz * 1.5)
        self.airT = 0.2
        self.jumpFromY = y
      else
        self.pos.y = c.ey
        self.onGround = true
        self.vel:set(c.dx * (if c.kind == "vault" then 2.2 else 0.8), 0, c.dz * (if c.kind == "vault" then 2.2 else 0.8))
        self.model.landDip = 1
        self.model.landAmt = 0.35
        self.landCam = 0.3
        G.audio:step(surfaceAt(nil, self.pos.x, self.pos.y, self.pos.z), 1)
      end
      if T(c.crouch) then
        self.crouching = true
      end
    end
  end
  Player.draw = function(self)
    local _t10 = self.aim
    if not T(_t10) then
      local _t9 = { on = false, t = 0, cool = 0 }
      self.aim = _t9
      _t10 = _t9
    end
    local A = _t10
    if T(A.on) or (A.cool or nan) > 0 then
      return
    end
    if not ((G.state.ammo or 0) ~= 0) then
      A.cool = 0.8
      G.audio:back()
      G.hud:notify("กระสุนหมด ไปซื้อที่ <b>พีคุง</b> กับ <b>ไข่ด้วง</b> ห้องการงานอาชีพ 1", "bad", 2.5)
      return
    end
    A.on = true
    A.t = 0
    A.full = false
    G.audio:stretch()
  end
  Player.pop = function(self, k)
    if k == nil then
      k = G.arms:inHand()
    end
    local _t12 = self.aim
    if not T(_t12) then
      local _t11 = { on = false, t = 0, cool = 0 }
      self.aim = _t11
      _t12 = _t11
    end
    local A = _t12
    if (A.cool or nan) > 0 then
      return
    end
    local W_ = WEAPONS[ix(k)]
    if not ((R.index(G.state, W_.load) or 0) ~= 0) then
      A.cool = 0.8
      G.audio:back()
      G.hud:notify(S(W_.round) .. "หมด " .. S(W_.pack) .. " นัด ฿" .. S(W_.shell) .. " ที่ <b>พีคุง</b> กับ <b>ไข่ด้วง</b> ห้องการงานอาชีพ 1", "bad", 2.5)
      return
    end
    A.cool = W_.dur
    A.pop = 1.4
    A.with = k
    if self.mode ~= "fp" then
      self.heading = self.yaw
    end
    G.arms:shoot(1, k)
    self.model.recoil = 1
  end
  Player.updateAim = function(self, dt, ctrl)
    local A = self.aim
    local m = self.model
    if not T(A) then
      return
    end
    A.cool -= dt
    local hand = G.arms:inHand()
    if (A.pop or nan) > 0 then
      A.pop = if ctrl and hand == A.with then A.pop - (dt or nan) else 0
    end
    if ctrl and (A.cool or nan) <= 0 and isGun(nil, hand) and (R.index(G.state, WEAPONS[ix(hand)].load) or 0) ~= 0 and T(G.input:held("action")) then
      R.dyn(self, "pop", hand)
    end
    if m.held == "breaker" and m.prop then
      local u = if A.with == "breaker" and (A.cool or nan) > 0 and (A.pop or nan) > 0 then 1 - A.cool / WEAPONS.breaker.dur else 0
      local k = clamp(nil, (u - 0.2) / 0.14, 0, 1) * (1 - clamp(nil, (u - 0.76) / 0.1, 0, 1))
      if k > 0 and not T(A.open) then
        A.open = true
        G.audio:hinge()
      elseif T(A.open) and k == 0 then
        A.open = false
        if u > 0 then
          G.audio:hinge(true)
        end
      end
      m.prop.userData:fold(k)
    end
    if not T(A.on) and (A.cool or nan) <= 0 and ctrl and (G.state.ammo or 0) ~= 0 and T(G.input:held("action")) and G.arms:inHand() == "sling" and not (self.atk and (self.atk.busy or nan) > 0) then
      self:draw()
    end
    if T(A.on) then
      A.t += dt
      if not ctrl or G.arms:inHand() ~= "sling" then
        A.on = false
      elseif not T(G.input:held("action")) and (A.t or nan) > 0.34 then
        A.on = false
        A.cool = 0.3
        G.arms:shoot(A.t / (DRAW or nan))
      end
      if T(A.on) and not T(A.full) and (A.t or nan) >= (DRAW or nan) then
        A.full = true
        G.audio:tone(980, 0.05, { vol = 0.09, type = "triangle" })
      end
    end
    A.k = damp(nil, if (A.k or 0) ~= 0 then A.k else 0, if T(A.on) then 1 else if (A.pop or nan) > 0 then 0.6 else 0, 10, dt)
    m:set("aim", if T(A.on) then A.on else (A.pop or nan) > 0)
    m.draw = if T(A.on) then clamp(nil, (A.t - 0.08) / ((DRAW or nan) - 0.08), 0, 1) else 0
    m.aimUp = clamp(nil, self.pitch, -0.9, 0.9)
    G.hud.cross.classList:toggle("draw", A.on)
    G.hud.cross.classList:toggle("full", if T(A.on) then not not T(A.full) else A.on)
    if T(A.on) then
      G.hud.cross.style:setProperty("--pull", R.toFixed(clamp(nil, A.t / (DRAW or nan), 0, 1), 2))
    end
  end
  Player.attack = function(self)
    local a = self.atk
    if not T(a) or T(self.vehicle) or T(self.seat) then
      return
    end
    if (a.busy or nan) > 0.1 then
      a.queued = true
      return
    end
    self:strike()
  end
  Player.strike = function(self)
    local a = self.atk
    if G.time - a.last > 0.9 then
      a.step = 0
    end
    local stick = G.arms:inHand() == "stick"
    local kind = if G.npcs and T(G.npcs:downed(self)) then "stomp" else if stick then "stick" else if a.step == 2 then "kick" else "punch"
    local side = if a.step == 1 then -1 else 1
    local dur = if kind == "stomp" then 0.62 else if kind == "stick" then WEAPONS.stick.dur else if kind == "kick" then 0.5 else 0.32
    self.model.punch = { kind = if kind == "stick" then "swipe" else kind, side = side, t = 0, dur = dur }
    a.busy = dur
    a.t = 0
    a.hitAt = (dur or nan) * (if kind == "stomp" then 0.54 else if kind == "stick" then 0.5 else if kind == "kick" then 0.38 else 0.3)
    a.kind = kind
    a.hitDone = false
    a.step = math.fmod(a.step + 1, 3)
    a.last = G.time
    a.guardT = 2.5
    self.punchCam = { t = 0, dur = dur, side = if kind == "punch" then side else 0 }
    self.stamina = math.max(0, self.stamina - (if kind == "punch" then 3 else 6))
    G.audio:swing(1, kind == "stick")
    if G.online then
      G.online:did(kind, side)
    end
  end
  Player.updateAttack = function(self, dt)
    local _t14 = self.atk
    if not _t14 then
      local _t13 = { busy = 0, step = 0, last = -9, queued = false, guardT = 0 }
      self.atk = _t13
      _t14 = _t13
    end
    local a = _t14
    a.guardT -= dt
    local _t21 = self.model
    local _t15 = (a.guardT or nan) > 0 or (if T(G.bout) then G.bout.on else G.bout)
    local _t16 = if T(_t15) then not ((self.down or 0) ~= 0) else _t15
    local _t17 = if T(_t16) then G.arms:inHand() == "fist" else _t16
    local _t18 = if T(_t17) then self.mode ~= "fp" else _t17
    local _t19 = if T(_t18) then not T(self.vehicle) else _t18
    local _t20 = if T(_t19) then not T(self.seat) else _t19
    _t21:set("guard", if T(_t20) then not self.climb else _t20)
    if self.mode == "fp" and T(G.bout.on) and not ((self.down or 0) ~= 0) then
      self.model.target.guard = 0.62
    end
    if (a.busy or nan) <= 0 then
      return
    end
    a.busy -= dt
    a.t += dt
    if not a.hitDone and (a.t or nan) >= (a.hitAt or nan) then
      a.hitDone = true
      if G.npcs and (G.npcs:meleeHit(self, a.kind) or 0) ~= 0 then
        self.shake = math.min(1, self.shake + 0.15)
      end
    end
    if (a.busy or nan) <= 0 and a.queued then
      a.queued = false
      self:strike()
    end
  end
  Player.updateModel = function(self, dt, speed)
    local m = self.model
    local arm = if G.arms then G.arms:inHand() else "fist"
    local _t22 = if T(G.torch) then not T(self.tool) else G.torch
    local _t23 = if T(_t22) then arm == "fist" else _t22
    local _t24 = if T(_t23) then not (self.atk and (self.atk.guardT or nan) > 0) else _t23
    local _t25 = if T(_t24) then not T(self.seat) else _t24
    local _t26 = if T(_t25) then not T(self.vehicle) else _t25
    local light = if T(_t26) then not (T(G.bout) and T(G.bout.on)) else _t26
    local f = if T(G.activities) then G.activities.food else G.activities
    local meal = if T(f) and not T(self.vehicle) and not ((self.down or 0) ~= 0) and not (self.atk and ((self.atk.guardT or nan) > 0 or (self.atk.busy or nan) > 0)) and not ((m.target.phone or nan) > 0.5) and not (T(G.bout) and T(G.bout.on)) and not G.arms:drawn(f) then eatable(nil, f.name) else nil
    m.arm = if T(self.tool) then self.tool else if (light and light ~= "") then "phonelight" else if (meal and meal ~= "") then if T(self.carry) then self.carry else meal else if arm == "fist" then self.carry else arm
    m.inView = self.mode == "fp"
    local _t28 = m
    local _t27 = not not T(m.arm) and not R.includes(EATS, m.arm) and not T(self.tool) and (if T(light) then light else self.mode == "fp")
    _t28:set("armed", if T(_t27) then not T(self.sprinting) else _t27)
    if not T(m.arm) then
      m:set("aim", false)
    end
    m:update(dt, speed)
    m.mesh.position:copy(self.pos)
    m.mesh.rotation:set(0, self.heading, 0)
    local fp = self.mode == "fp" and not G.cutCam and not self.forceShowHead
    m.bones.head.scale:setScalar(if fp then 0.001 else 1)
    local hideArms = fp and (if T(self.seat) then self.seat else self.vehicle)
    m.bones.armL.scale:setScalar(if T(hideArms) then 0.001 else 1)
    m.bones.armR.scale:setScalar(if T(hideArms) then 0.001 else 1)
  end
  Player.get_ridePitch = function(self) return if self.mode == "fp" and T(self.vehicle) and T(self.vehicle.spec.car) then -0.17 else -0.2 end
  Player.get_lookedAway = function(self) return not not T(self.vehicle) and not self.recentering and (math.abs(self.lookOffset) > 0.12 or math.abs(self.pitch - self:get_ridePitch()) > 0.3) end
  Player.faceAhead = function(self)
    self.lookOffset = 0
    self.pitch = self:get_ridePitch()
    self.recentering = false
  end
  Player.updateCamera = function(self, dt, cam)
    local ride = self.vehicle
    self.rush = damp(nil, if (self.rush or 0) ~= 0 then self.rush else 0, if T(ride) and not ride.tum and not G.cutCam then clamp(nil, (math.abs(ride.speed) - 20) / 22, 0, 1) * 13 else 0, 2.5, dt)
    local fov = G.settings.fov + (if (self.rush or nan) > 0.05 then self.rush else 0)
    if math.abs(cam.fov - fov) > 0.02 then
      cam.fov = fov
      cam:updateProjectionMatrix()
    end
    if G.cutCam then
      local c = G.cutCam
      cam.position:lerp(tmpV:set(c.pos[1], c.pos[2], c.pos[3]), if c.snap then 1 else 1 - math.exp(-3 * dt))
      cam:lookAt(R.index(c.look, 0), R.index(c.look, 1), R.index(c.look, 2))
      if c.shift then
        cam:setViewOffset(W.innerWidth, W.innerHeight, R.shift(c), 0, W.innerWidth, W.innerHeight)
      end
      c.snap = false
      return
    end
    self.shake = math.max(0, self.shake - dt * 2)
    local sh = self.shake * 0.05
    local v = self.vehicle
    local cab = if T(self.seat) then self.seat.cab else nil
    local mo = self.mount
    local ro = self.roll
    local off = self.dismount
    local ek = if mo then smooth01(nil, mo.t / (mo.walk + mo.dur)) else if off then 1 - smooth01(nil, off.t / off.dur) else if (ro and ro ~= 0) then if ro.toss and not T(ro.v) then 0 else 1 - smooth01(nil, ro.t / (if (ro.blend or 0) ~= 0 then ro.blend else 0.6)) else if T(v) or T(cab) then 1 else 0
    local yaw = self.yaw
    if T(v) then
      if self.recentering then
        self.lookOffset = damp(nil, self.lookOffset, 0, 12, dt)
        self.pitch = damp(nil, self.pitch, self:get_ridePitch(), 12, dt)
        if math.abs(self.lookOffset) < 0.01 and math.abs(self.pitch - self:get_ridePitch()) < 0.01 then
          self:faceAhead()
        end
      elseif not self:get_lookedAway() then
        self.lookOffset = damp(nil, self.lookOffset, 0, 3, dt)
      end
      local wild = not not (v.tum or v.tip or (v.knock and math.abs(v.knock.w) > 0.6))
      local to = v.heading - (if (v.slip or 0) ~= 0 then v.slip else 0) * 0.55
      if not wild and not self.camLag and not ((v.slip or 0) ~= 0) then
        self.camH = v.heading
      else
        self.camH = dampAngle(nil, self.camH, to, if wild then 2.5 else 8, dt)
        self.camLag = wild or not not ((v.slip or 0) ~= 0) or math.abs(angleDiff(nil, self.camH, v.heading)) > 0.01
      end
      yaw = (if self.mode == "fp" then v.heading else self.camH) + self.lookOffset
      self.yaw = yaw
    end
    self.hillCam = damp(nil, if (self.hillCam or 0) ~= 0 then self.hillCam else 0, if T(v) then clamp(nil, v.pitch, -0.5, 0.5) * 0.6 else 0, 3, dt)
    local _t29 = if T(v) then v else cab
    local _t32 = if T(_t29) then _t29 else off and off.v
    if not T(_t32) then
      local _t30 = if (ro or 0) ~= 0 then ek > 0 else ro
      local _t31 = if (_t30 or 0) ~= 0 then self.mode ~= "fp" else _t30
      _t32 = if (_t31 or 0) ~= 0 then ro.v else _t31
    end
    local on = _t32
    cam.rotation.order = "YXZ"
    if self.mode == "fp" then
      local gl = self.glance
      local ex
      local ey
      local ez
      if T(v) or T(cab) or off then
        local m = self.model
        local h = (if T(v) then v.heading else self.heading) + (if gl then gl.yaw * gl.k else 0)
        local k = if T(v) then 0.1 + (if gl then 0.12 * gl.k else 0) else 0.13
        m.mesh:updateMatrixWorld(true)
        m.bones.head:getWorldPosition(tmpV)
        local fx_ = math.sin(h)
        local fz = math.cos(h)
        ex = tmpV.x + fx_ * k
        ey = tmpV.y + 0.1
        ez = tmpV.z + fz * k
        if T(on) then
          local E_ = on.spec.view
          local q = if not T(E_) then ek else if mo then smooth01(nil, math.max(0, mo.t - mo.walk) / (mo.dur * 0.55)) else if off then 1 - smooth01(nil, off.t / (off.dur * 0.6)) else if self.hauled then 1 - smooth01(nil, self.hauled.t / 0.4) else 1
          if T(E_) then
            place(nil, on, 0, R.index(E_, 0), R.index(E_, 1), tmpV)
            ex = lerp(nil, ex, tmpV.x, q)
            ey = lerp(nil, ey, tmpV.y, q)
            ez = lerp(nil, ez, tmpV.z, q)
          else
            ey += 0.18 * q
            ex -= fx_ * 0.2 * q
            ez -= fz * 0.2 * q
          end
          if on.tum or on.tip or on.ease then
            ey = math.max(ey, add(G.physics:groundAt(ex, ez, (ey or nan) + 0.6), 0.2))
          end
        end
      else
        local fx_ = math.sin(self.heading)
        local fz = math.cos(self.heading)
        local b = if T(G.settings.headBob) then self.bob else 0
        ex = self.pos.x + fx_ * 0.13
        ez = self.pos.z + fz * 0.13
        self.landCam = math.max(0, (if (self.landCam or 0) ~= 0 then self.landCam else 0) - dt * 4)
        ey = self.pos.y + self:get_eyeHeight() + math.abs(math.sin(self.bobPhase)) * 0.04 * b - 0.02 * b - 0.12 * math.sin(math.min(1, self.landCam) * math.pi * 0.5)
        ex += math.cos(self.heading) * math.sin(self.bobPhase) * 0.02 * b
        if (ro and ro ~= 0) then
          ex += if (ro.x or 0) ~= 0 then ro.x else 0
          ey += if (ro.y or 0) ~= 0 then ro.y else 0
          ez += if (ro.z or 0) ~= 0 then ro.z else 0
        end
      end
      cam.position:set((ex or nan) + (random() - 0.5) * sh, (ey or nan) + (random() - 0.5) * sh, ez)
      local fx = self.camFx
      local pc = self.punchCam
      local pp = 0
      local pr = 0
      if pc then
        pc.t += dt
        local u = pc.t / pc.dur
        local k = math.sin(math.pi * math.min(1, u))
        pp = if T(pc.side) then -0.025 * k else -0.07 * k
        pr = -pc.side * 0.035 * k
        if u >= 1 then
          self.punchCam = nil
        end
      end
      cam.rotation:set((if gl then lerp(nil, self.pitch, gl.pitch, gl.k) else self.pitch) + (if fx then fx.pitch else 0) + pp, yaw + math.pi + (if gl then gl.yaw * gl.k else 0), (if fx then fx.roll else 0) + pr)
      if T(on) then
        cam.quaternion:premultiply(tilt(nil, on, ek, 0.5))
      end
    else
      local foot = if mo then mo.from else self.pos
      local at = if T(on) then on.pos else foot
      local tx = lerp(nil, foot.x, at.x, ek)
      local tz = lerp(nil, foot.z, at.z, ek)
      local ty = lerp(nil, foot.y + (if T(self.seat) then 1.1 else if self.crouching then 1.1 else if (ro and ro ~= 0) then 1.55 - 0.5 * ro.low else 1.55), at.y + (if T(on) and T(on.spec.car) then math.max(1.75, on.spec.seatY + on.spec.eye + 0.4) else 1.6), ek)
      local close = if T(self.aim) and (self.aim.k or nan) > 0.01 then 1 - 0.45 * self.aim.k else 1
      local dist = if T(on) then lerp(nil, self.tpDist, math.max(self.tpDist, on.camDist), ek) else self.tpDist * close
      local pitch = clamp(nil, self.pitch + self.hillCam, -1.2, 0.9)
      local cp = math.cos(pitch)
      local spch = math.sin(pitch)
      local bx = -math.sin(yaw) * cp
      local by = -spch
      local bz = -math.cos(yaw) * cp
      local sideX = -math.cos(yaw) * 0.45
      local sideZ = math.sin(yaw) * 0.45
      local ox = tx + sideX * (1 - ek)
      local oz = tz + sideZ * (1 - ek)
      local d = G.physics:raycast(ox, ty, oz, bx, by, bz, dist, false)
      d = math.max(0.3, d - 0.25)
      local cx = ox + bx * d
      local cyy = ty + by * d
      local cz = oz + bz * d
      local g = G.physics:groundAt(cx, cz, add(cyy, 0.2))
      if cyy < add(g, 0.25) then
        cyy = add(g, 0.25)
      end
      cam.position:set(cx + (random() - 0.5) * sh, cyy, cz)
      cam.rotation:set(pitch, yaw + math.pi, 0)
    end
  end
  E.Player = Player
  surfaceAt = function(self, x, y, z)
    if y - (if T(G.terrain) then G.terrain:h(x, z) else 0) > 0.12 then
      return "tile"
    end
    local polys = G.world.map.polys
    for _, p in iter(polys) do
      if p.color ~= "#c9c6bd" then
        continue
      end
      if pointInPoly(nil, x, z, p.pts) then
        return "concrete"
      end
    end
    local s = G.world.spots
    if T(s.trackOuter) and pointInPoly(nil, x, z, s.trackOuter) and not pointInPoly(nil, x, z, s.trackInner) then
      return "track"
    end
    return "grass"
  end
  E.surfaceAt = surfaceAt
  pointInPoly = function(self, x, z, pts)
    local inside = false
    do
      local i = 0
      local j = len(pts) - 1
      while i < len(pts) do
        local xi = R.index(pts[i + 1], 0)
        local zi = R.index(pts[i + 1], 1)
        local xj = R.index(pts[j + 1], 0)
        local zj = R.index(pts[j + 1], 1)
        if ((zi or nan) > z) ~= ((zj or nan) > z) and x < add((R.num(xj) - R.num(xi)) * (z - R.num(zi)) / (R.num(zj) - R.num(zi)), xi) then
          inside = not inside
        end
        local _t33 = i
        i = _t33 + 1
        j = _t33
      end
    end
    return inside
  end
  E.pointInPoly = pointInPoly
end
