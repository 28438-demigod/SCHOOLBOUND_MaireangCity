-- Made from the web game's src/main.js by roblox/tools/build.mjs. Change that file, not this one.
--!nocheck
--!nolint
return function(R, M, W)
local E = M["main"]
local len, ix, T, S, add, iter, nan = R.len, R.ix, R.T, R.S, R.add, R.iter, 0 / 0
local function round(x) return math.floor(x + 0.5) end
local function trunc(x) return x < 0 and math.ceil(x) or math.floor(x) end
local function hypot(a, b) return math.sqrt(a * a + b * b) end
local random = R.random
  local THREE = M["lib/three"]
  local G = M["core/game"].G
  local lerp = M["core/util"].lerp
  local damp = M["core/util"].damp
  local dampAngle = M["core/util"].dampAngle
  local wind = M["lib/builder"].wind
  local Online = M["game/online"].Online
  local useSave = M["game/state"].useSave
  local newState = M["game/state"].newState
  local loadGame = M["game/state"].loadGame
  local hasSave = M["game/state"].hasSave
  local deleteSave = M["game/state"].deleteSave
  local saveGame = M["game/state"].saveGame
  local Touch = M["ui/touch"].Touch
  local showTitle = M["ui/screens"].showTitle
  local showCreator = M["ui/screens"].showCreator
  local creator, startGame, showTouch, requestFullscreenLandscape
  local uiRoot = W.document:getElementById("ui")
  local function resize(self)
    local w = W.innerWidth
    local h = W.innerHeight
    G.renderer:setSize(w, h, false)
    G.camera.aspect = w / h
    G.camera:updateProjectionMatrix()
    if T(G.render) then
      G.render:setSize()
    end
  end
  local function title(self, chosen)
    if chosen == nil then
      chosen = false
    end
    G.mode = "title"
    G.clock.minute = 1000
    G.clock.frozen = true
    G.npcs:placeAll()
    if T(G.net) and not chosen then
      showTitle(nil, uiRoot, {
        onMode = function(_, on)
        useSave(nil, on)
        G.net.mode = on
        title(nil, true)
      end
      })
      return
    end
    showTitle(nil, uiRoot, R.nul({
      onBack = if T(G.net) then function(_) return title(nil) end else nil,
      online = not not (T(G.net) and T(G.net.mode)),
      hasSave = hasSave(nil) and not not loadGame(nil),
      onNew = function(_) return creator(nil) end,
      onContinue = function(_) return startGame(nil, loadGame(nil), false) end
    }, "onBack"))
  end
  E.title = title
  creator = function(self)
    G.mode = "creator"
    if G.touch and G.settings.fullscreen ~= false then
      requestFullscreenLandscape(nil)
    end
    G.creatorSpin = true
    G.creatorClose = 0
    G.creatorHead = false
    G.player:spawn(-8, 0, -18, math.pi / 2)
    G.player.mode = "tp"
    G.clock.minute = 540
    G.npcs:placeAll()
    showCreator(nil, uiRoot, function(_, look)
      deleteSave(nil)
      local st = newState(nil, look)
      st.minute = 428
      st.day = 0
      startGame(nil, st, true)
    end)
  end
  E.creator = creator
  startGame = function(self, state, isNew)
    G.audio:init()
    G.audio:startAmbient()
    G.state = state
    G.delivery:begin()
    G.joyride:begin()
    G.clock.minute = state.minute
    G.clock.day = state.day
    G.clock.frozen = false
    if T(G.net) and T(G.net.mode) then
      G.clock:follow(function(_) return G.net:time() end)
      G:applySettings()
    end
    G.clock.last = G.clock:phase()
    G.clock.scale = G.settings.timeScale
    local p = G.player
    p:setLook(state.look)
    p.mode = "tp"
    p.forceShowHead = false
    p.health = state.health or 100
    if not isNew and state.pos then
      p:spawn(state.pos[1], state.pos[2], state.pos[3], state.pos[4])
    else
      p:spawn(66.5, 0, 87, math.pi)
    end
    if G.clock.over then
      G.clock:toMorning()
    end
    G.conduct.lineChecked = G.clock.day
    G.activities:init()
    G.npcs:placeAll()
    G.hud:setVisible(true)
    G.hud.lastMoney = nil
    if G.touch then
      showTouch(nil)
    end
    G.camera.fov = G.settings.fov
    G.camera:clearViewOffset()
    G.camera:updateProjectionMatrix()
    G.mode = "play"
    G.running = true
    if not G.touch then
      G.input:requestLock()
    else
      requestFullscreenLandscape(nil)
    end
    if T(G.net) and T(G.net.mode) then
      G.online = Online.new(G.net)
      G.online:begin()
    end
    if isNew then
      saveGame(nil, G.state)
      G.hud:banner("ยินดีต้อนรับสู่ ม.ป.", "วัน" .. S(G.clock:get_dayName()) .. " " .. S(G.clock:get_hhmm()) .. " · ไปไหนก็ได้ตามใจ", { time = 4 })
      G.hud:subtitle("", "🏃 วงแดงบนแผนที่ = ซ้อมวิ่งกับไข่โอ้ต 6/1 · ★ ข้างลุงยาม = เนื้อเรื่องวันแรก (ไม่ทำก็ได้)", 9)
    else
      G.hud:banner("วัน" .. S(G.clock:get_dayName()) .. " " .. S(G.clock:get_hhmm()), "ยินดีต้อนรับกลับ " .. S(G.state.name), { time = 3 })
    end
  end
  E.startGame = startGame
  showTouch = function(self)
    if not G.touchUI then
      G.touchUI = Touch.new(uiRoot)
      uiRoot:insertBefore(G.touchUI.root, G.ui.layer)
    end
  end
  local function useTouch(self)
    if G.touch then
      return
    end
    G.touch = true
    W.document.body.classList:add("touch")
    G.input:releaseLock()
    if G.running then
      showTouch(nil)
    end
  end
  E.useTouch = useTouch
  local function isFullscreen(self) return not not (T(W.document.fullscreenElement) or T(W.document.webkitFullscreenElement)) end
  requestFullscreenLandscape = function(self)
    local el = W.document.documentElement
    if isFullscreen(nil) then
      local _t1, _t2, _t3 = pcall(function()
        W.screen.orientation:lock("landscape"):catch(function(_)

        end)
      end)
      if not _t1 then
        local _ = _t2
      end
      return
    end
    local _t4, _t5, _t6 = pcall(function()
      local p = if T(el.requestFullscreen) then el:requestFullscreen({ navigationUI = "hide" }) else if T(el.webkitRequestFullscreen) then el:webkitRequestFullscreen() else el.webkitRequestFullscreen
      if T(p) and T(p["then"]) then
        p["then"](p, function(_)
          local _t7, _t8, _t9 = pcall(function()
            W.screen.orientation:lock("landscape"):catch(function(_)

            end)
          end)
          if not _t7 then
            local _ = _t8
          end
        end):catch(function(_)

        end)
      end
    end)
    if not _t4 then
      local _ = _t5
    end
  end
  local last = W.performance:now()
  local orbitA = 0
  local autoQ = R.ord({ t = 0, frames = 0, slow = 0 }, "t|frames|slow")
  local rise = R.ord({ calm = 0, wait = 12, since = 99 }, "calm|wait|since")
  local function useShadows(self, on)
    G.renderer.shadowMap.enabled = on
    G.sky:setShadows(on, if G.quality == "high" then 4096 else 2048)
    G.scene:traverse(function(_, o)
      if T(o.material) and o.material.needsUpdate ~= nil then
        o.material.needsUpdate = true
      end
    end)
  end
  local detail = R.ord(R.nul({ list = nil, t = 0 }, "list"), "list|t")
  local function cullDetail(self, dt, cam)
    detail.rebuild = (if (detail.rebuild or 0) ~= 0 then detail.rebuild else 0) - dt
    if not detail.list or (detail.rebuild or nan) <= 0 then
      detail.list = {}
      detail.rebuild = 3
      for _, o in iter(G.scene.children) do
        if T(o.isMesh) and o.userData.detail then
          R.dyn(detail.list, "push", o)
        end
      end
    end
    detail.t -= dt
    if (detail.t or nan) > 0 then
      return
    end
    detail.t = 0.25
    local far = if G.cutCam then 140 else 70
    for _, m in iter(detail.list) do
      if T(m.matrixAutoUpdate) then
        m.visible = cam.position:distanceTo(m.position) < far * 0.8
        continue
      end
      if not T(m.geometry.boundingSphere) then
        m.geometry:computeBoundingSphere()
      end
      local bs = m.geometry.boundingSphere
      m.visible = cam.position:distanceTo(bs.center) - bs.radius < far
    end
  end
  local tmpV = THREE.Vector3.new()
  local due = 0
  local function loop(self, now)
    W.requestAnimationFrame(nil, loop)
    if (now or nan) < due - 2 then
      return
    end
    due = math.max(due + 1000 / 60, now - 1000 / 60)
    local real = math.min(0.05, math.max(0, (now - last) / 1000))
    last = now
    G.input:update(real)
    G.wheel:update(real)
    G.ui:update(real)
    local dt = real * G.wheel.speed
    G.time += dt
    wind.value = G.time
    local cam = G.camera
    if G.mode == "title" then
      orbitA += dt * 0.04
      cam.position:set(14 + math.cos(orbitA) * 105, 38 + math.sin(orbitA * 0.7) * 8, 18 + math.sin(orbitA) * 105)
      cam:lookAt(8, 2, 12)
      G.dtGame = dt
      G.audio:still(true)
      G.npcs:update(dt)
      G.vehicles:update(dt)
      G.dogs:update(dt)
      G.sky:update(dt, G.clock.minute, cam.position)
      G.render:render(dt, G.time)
      return
    end
    if G.mode == "creator" then
      local p = G.player
      local _t10 = damp(nil, G.creatorClose, if G.creatorHead then 1 else 0, 6, dt)
      G.creatorClose = _t10
      local near = _t10
      if G.creatorSpin and G.creatorHead then
        p.heading = dampAngle(nil, p.heading, math.pi / 2 + math.sin(G.time * 0.9) * 0.55, 5, dt)
      elseif G.creatorSpin then
        p.heading += dt * 0.5
      end
      p.model:update(dt, 0)
      p.model.mesh.position:copy(p.pos)
      p.model.mesh.rotation.y = p.heading
      p.model.bones.head.scale:setScalar(1)
      local pv = W.document:querySelector(".creator-preview")
      local r = if T(pv) then pv:getBoundingClientRect() else pv
      cam.fov = 28
      cam.position:set(p.pos.x + lerp(nil, 4.3, 1.5, near), p.pos.y + lerp(nil, 1, 1.55, near), p.pos.z)
      cam:lookAt(p.pos.x, p.pos.y + lerp(nil, 0.9, 1.52, near), p.pos.z)
      cam:setViewOffset(W.innerWidth, W.innerHeight, if T(r) then W.innerWidth / 2 - (r.left + r.width / 2) else 0, 0, W.innerWidth, W.innerHeight)
      G.sky:update(dt, G.clock.minute, cam.position)
      G.render:render(dt, G.time)
      return
    end
    local paused = G.paused and not G.online
    G.dtGame = if paused then 0 else dt
    G.audio:still(paused)
    if not paused then
      G.clock:update(dt)
      G.player:update(dt)
      G.vehicles:update(dt)
      G.loose:update(dt)
      G.dogs:update(dt)
      G.npcs:update(dt)
      G.force:update(dt)
      G.delivery:update(dt)
      G.farm:update(dt)
      G.joyride:update(dt)
      G.arms:update(dt)
      if G.online then
        G.online:update(dt)
      end
      G.drops:update(dt)
      G.bout:update(dt)
      G.friends:update()
      G.sports:update(dt)
      G.conduct:update(dt)
      G.interact:update(dt)
      G.talk:update(dt)
      G.missions:update(dt)
      G.activities:update(dt)
      G.state.stats.playSeconds += dt
      local p = G.player.pos
      local crowd = 0
      local eating = 0
      local hall = G.world.rooms:get("canteen").center
      local off = hypot(math.max(0, math.abs(p.x - hall[1]) - 6), math.max(0, math.abs(p.z - hall[3]) - 15))
      for _, n in iter(G.npcs.list) do
        if not n.present or math.abs(n.pos.x - p.x) > 45 or math.abs(n.pos.z - p.z) > 45 then
          continue
        end
        if math.abs(n.pos.x - p.x) < 25 and math.abs(n.pos.z - p.z) < 25 then
          crowd += 1
        end
        if off < 24 and math.abs(n.pos.x - hall[1]) < 6 and math.abs(n.pos.z - hall[3]) < 15 then
          eating += 1
        end
      end
      local M_ = G.clock.minute
      local lesson = ((M_ or nan) > 500 and (M_ or nan) < 710) or ((M_ or nan) > 770 and (M_ or nan) < 920)
      G.audio:updateAmbient(dt, {
        day = G.sky.dayFactor,
        rain = G.sky.rain,
        crowd = math.min(1, crowd / 25) * (if lesson then 0.45 else 1),
        cafe = math.min(1, eating / 14) * math.max(0, 1 - off / 24) ^ 2,
        indoor = if T(G.sky:covered(p.x, p.y + 1.9, p.z)) then 1 else 0,
        minute = M_
      })
    end
    G.player:updateCamera(dt, cam)
    do
      local d = cam:getWorldDirection(tmpV)
      local p = if G.cutCam then cam.position else G.player.pos
      G.audio:hear(p.x, p.y + (if G.cutCam then 0 else 1.5), p.z, math.atan2(d.x, d.z))
    end
    cullDetail(nil, dt, cam)
    if T(G.hills) then
      local h = G.hills.position
      local c = cam.position
      h.x = math.max(0, c.x - 480) + math.min(0, c.x + 200)
      h.z = math.min(0, c.z + 300) + math.max(0, c.z - 300)
    end
    G.sky:update(if paused then 0 else dt, G.clock.minute, cam.position)
    G.hud:update(dt)
    if G.touchUI then
      G.touchUI:update()
      G.touchUI:setVisible(not T(G.ui.modal) or G.ui.modal == "phone")
    end
    G.render:render(dt, G.time)
    if G.settings.quality == "auto" and not paused then
      autoQ.t += real
      autoQ.frames += 1
      if (autoQ.t or nan) > 4 then
        local fps = autoQ.frames / autoQ.t
        local ratio = G.renderer:getPixelRatio()
        rise.calm = if fps > 45 then rise.calm + autoQ.t else 0
        rise.since += autoQ.t
        if fps < 28 and (ratio or nan) > 0.75 then
          if (rise.since or nan) < 16 then
            rise.wait = math.min(240, rise.wait * 2)
          end
          rise.since = 99
          G.renderer:setPixelRatio(math.max(0.75, ratio - 0.25))
          resize(nil)
          if fps < 22 and G.renderer.shadowMap.enabled then
            useShadows(nil, false)
          end
        elseif (rise.calm or nan) > (rise.wait or nan) and ((ratio or nan) < (G.best.ratio or nan) or G.best.shadows ~= G.renderer.shadowMap.enabled) then
          rise.since = 0
          rise.calm = 0
          if (ratio or nan) < (G.best.ratio or nan) then
            G.renderer:setPixelRatio(math.min(G.best.ratio, ratio + 0.25))
            resize(nil)
          else
            useShadows(nil, true)
          end
        end
        autoQ.t = 0
        autoQ.frames = 0
      end
    end
  end
  E.loop = loop
end
