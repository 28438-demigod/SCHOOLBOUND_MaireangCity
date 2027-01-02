--!nocheck
-- Starts the game: what src/main.js does on the web, with Roblox's screen and sky in place of the browser's.
return function(R, M, W)
local E = M["lib/boot"]
local G = M["core/game"].G
local THREE = M["lib/three"]
local P = W.P
-- D: { text(name), Render } ; step(): called now and then while it loads, so that the picture stays alive
function E.boot(D, step)
  step = step or function() end
  local doc = W.document local uiRoot = doc:getElementById("ui")
  G.touch = P.touch
  doc.body.classList:toggle("touch", G.touch)
  G.settings = M["game/state"].loadSettings(nil)
  local screen = M["ui/screens"].showLoading(nil, uiRoot)
  local loading = { set = function(_, k, text) screen:set(k, text) if P.loading then P.loading(k, text) end end, done = function() screen:done() end } step()
  G.tiers = { "auto", "lowest", "low", "medium", "high" } G.sights = { "near", "normal", "far", "most" }
  G.materialTier = "medium" G.quality = "medium"
  G.renderer = { setSize = function() end, getPixelRatio = function() return 0.5 end, setPixelRatio = function() end, shadowMap = { enabled = true }, domElement = doc:createElement("canvas") }
  G.best = { ratio = 0.5, shadows = true } -- (render.luau finds the right level of detail by itself)
  local scene = THREE.Scene.new() G.scene = scene
  local camera = THREE.PerspectiveCamera.new(G.settings.fov, W.innerWidth / W.innerHeight, 0.05, 1500) G.camera = camera scene:add(camera)
  G.physics = M["core/physics"].Physics.new(8)
  G.input = M["core/input"].Input.new(G.renderer.domElement)
  G.audio = M["core/audio"].Audio.new()
  G.interact = M["game/interact"].Interactions.new()
  G.state = M["game/state"].newState(nil)
  G.clock = M["game/clock"].Clock.new({ minute = 990, day = 0 })
  G.ui = M["ui/menus"].UI.new(uiRoot)
  loading:set(0.08, "กำลังสร้างโรงเรียนไม้เรียงประชาสรรค์...") step()
  M["lib/world"].load(D.text, scene)
  loading:set(0.3, "กำลังปลูกต้นยางพารา...") step()
  G.render = D.Render(scene, camera, function(k) loading:set(0.3 + k * 0.4) step() end)
  G.sky = M["lib/sky"].Sky.new()
  G.loose:build(scene, M["lib/builder"].MT)
  G.player = M["entities/player"].Player.new(scene, G.state.look)
  G.player:spawn(66.5, 0, 82, math.pi)
  loading:set(0.72, "นักเรียนกำลังเดินทางมาโรงเรียน...") step()
  G.npcs = M["entities/npc"].NPCs.new(scene) G.npcs:spawnAll() step()
  G.vehicles = M["entities/vehicle"].Vehicles.new(scene) G.vehicles:spawnAll() step()
  G.dogs = M["entities/dogs"].Dogs.new(scene) G.dogs:spawnAll(G.world.spots.dogs)
  G.conduct = M["game/conduct"].Conduct.new()
  G.missions = M["game/missions"].Missions.new(scene) G.missions:init()
  G.sports = M["game/sports"].Sports.new(scene)
  G.activities = M["game/activities"].Activities.new(scene)
  G.hud = M["ui/hud"].HUD.new(uiRoot)
  G.talk = M["game/talk"].Talk.new(uiRoot)
  G.arms = M["game/weapons"].Arms.new(scene)
  G.drops = M["game/drops"].Drops.new(scene)
  G.force = M["game/force"].Force.new(scene)
  G.friends = M["game/friends"].Friends.new()
  G.delivery = M["game/delivery"].Delivery.new()
  G.farm = M["game/farm"].Farm.new(G.scene)
  G.joyride = M["game/joyride"].Joyride.new()
  G.bout = M["game/bout"].Bout.new(uiRoot)
  G.wheel = M["ui/wheel"].Wheel.new(uiRoot)
  if M["lib/mild"].finish then M["lib/mild"].finish(G) end
  G.hud:setVisible(false)
  loading:set(0.9, "กำลังเตรียมกราฟิก...") step()
  G.applySettings = function()
    local s = G.settings
    G.input.sensitivity = s.sensitivity G.input.invertY = s.invertY camera.fov = s.fov
    G.audio:setVolumes({ master = s.volume, music = s.music, sfx = s.sfx })
    G.clock.scale = s.timeScale G.clock.always = R.T(s.alwaysDay) or R.T(G.clock.net) G.sky.net = G.clock.net G.sky:setAlwaysDay(G.clock.always)
    if G.render.setQuality then G.render:setQuality(s.quality) end if G.render.setSight then G.render:setSight(s.sight) end
  end
  G.applySettings()
  G.enterFullscreen = function() end
  loading:set(1) step() loading:done()
  G:on("bell", function() local p = G.player.pos G.audio:bell(if G.conduct:inCampus(p.x, p.z) then 1 else 0.35) end)
  G:on("phase", function(_, ph)
    if not G.running then return end
    local subj = G.clock:subject(ph.period)
    if ph.id == "assembly" then G.hud:notify("🔔 07:45 เข้าแถวเคารพธงชาติที่ลานหน้าเสาธง")
    elseif ph.id == "lunch" then G.hud:notify("🔔 พักกลางวัน — ไปกินข้าวที่โรงอาหารกัน! 🍛")
    elseif ph.id == "after" then G.hud:notify("🔔 เลิกเรียนแล้ว! เล่นกีฬา ทำภารกิจ หรือกลับบ้านที่ประตูโรงเรียน")
    elseif R.T(ph.period) and R.T(subj) then G.hud:notify(`🔔 {ph.name}: {subj}`) end
  end)
  G.net = M["lib/net"].start(P.net)
  M["main"].title(nil) if M["lib/report"].sign then M["lib/report"].sign() end
  W.requestAnimationFrame(nil, M["main"].loop)
end
-- once a frame
function E.frame(dt)
  W.tick()
  local f = W.frame W.frame = nil
  if f then f(nil, W.now()) end
  R.flush()
  M["core/audio"].tick(dt)
end
end
