-- Made from the web game's src/game/missions.js by roblox/tools/build.mjs. Change that file, not this one.
--!nocheck
--!nolint
return function(R, M, W)
local E = M["game/missions"]
local len, ix, T, S, add, iter, nan = R.len, R.ix, R.T, R.S, R.add, R.iter, 0 / 0
local function round(x) return math.floor(x + 0.5) end
local function trunc(x) return x < 0 and math.ceil(x) or math.floor(x) end
local function hypot(a, b) return math.sqrt(a * a + b * b) end
local random = R.random
  local THREE = M["lib/three"]
  local litMat = M["lib/builder"].litMat
  local G = M["core/game"].G
  local fmtMoney = M["core/util"].fmtMoney
  local clamp = M["core/util"].clamp
  local rng = M["core/util"].rng
  local runQuiz = M["game/quiz"].runQuiz
  local makeRing = M["game/rings"].makeRing
  local pulse = M["game/rings"].pulse
  local Rings = M["game/rings"].Rings
  local Repairs = M["game/repair"].Repairs
  local Garage = M["game/garage"].Garage
  local inRoom = M["game/conduct"].inRoom
  local myClass = M["game/clock"].myClass
  local saveGame = M["game/state"].saveGame
  local PLAYER_CLASS = M["entities/npc"].PLAYER_CLASS
  local TRACK_ROUTE = M["entities/npc"].TRACK_ROUTE
  local isStaff = M["entities/npc"].isStaff
  local runSpeed = M["entities/player"].runSpeed
  local CP = M["world/campus"].P
  local roadNearest = M["world/campus"].roadNearest
  local Vehicle = M["entities/vehicle"].Vehicle
  local JOB_TIME, SEEN, goal, behind, BACKWC_AGENT, keeper, pickHome, carry, plumJob, riceJob, TRAIN, MAX_FITNESS, Ctx, tutorial, lunchMission, notebookMission, recycleMission, snackMission, penaltyMission, hoopsMission, raceMission, trainRun, letterMission
  plumJob = R.async(function(self, c)
    local warned = -9
    R.dyn(c, "every", function(_)
      local p = G.player
      local at = if T(p.vehicle) then p.vehicle.pos else p.pos
      for _, n in iter(G.npcs.list) do
        if not isStaff(nil, n) or not n.present or T(n.out) or n.state == "fall" or math.abs(n.pos.y - at.y) > 2 then
          continue
        end
        local dx = at.x - n.pos.x
        local dz = at.z - n.pos.z
        local d = hypot(dx, dz)
        if d > 13 or dx * math.sin(n.heading) + dz * math.cos(n.heading) <= 0 or not G.physics:lineOfSight(n.pos.x, n.pos.y + 1.5, n.pos.z, at.x, at.y + 1.2, at.z) then
          continue
        end
        if d < SEEN then
          n:say("ถืออะไรมาน่ะ เอามาให้ครูดูหน่อย!")
          c.m:fail(S(n.name) .. "เห็นถุงบ๊วย โดนยึดไปแล้ว")
          return
        end
        if G.time - warned > 4 then
          warned = G.time
          G.hud:notify("⚠️ <b>" .. S(n.name) .. "</b>หันมาทางนี้ อย่าเข้าใกล้กว่า 7.5 เมตร", "bad", 2.5)
        end
      end
    end)
    return carry(nil, c, "lunch", "ไม่มีครูคนไหนเห็น!")
  end)
  carry = R.async(function(self, c, what, thanks)
    local x, y, z = goal.at[1], goal.at[2], goal.at[3]
    local name = goal.name
    c:excuse("skip", "escape", "borrow")
    G.player.carry = what
    c:onCleanup(function(_) G.player.carry = nil end)
    c:timer(JOB_TIME)
    c:obj("เอาของไปส่งที่ <b>" .. S(name) .. "</b> <small>ใช้รถได้</small>")
    R.await(c:go(x, y, z, { r = 2.6, dy = 2.5 }))
    c:stopTimer()
    G.audio:door(G.player.pos)
    return { msg = thanks .. " ส่งถึง" .. S(name) .. "แล้ว" }
  end)
  riceJob = function(self, c) return carry(nil, c, "lunch", "ข้าวยังร้อนอยู่เลย!") end
  tutorial = R.async(function(self, c)
    local p = G.player
    local sp = G.world.spots
    local name = G.state.name
    c:excuse("late", "skip", "escape", "borrow")
    c:onCleanup(function(_)
      G.activities.flagOverride = nil
      G.hud:fade(false)
    end)
    c:control(false)
    c:cut({ 62, 22, 128 }, { 40, 2, 20 })
    R.await(c:say("", "<b>โรงเรียนไม้เรียงประชาสรรค์</b> · ต.ไม้เรียง อ.ฉวาง จ.นครศรีธรรมราช", 4.2))
    c:cut({ -58, 16, 70 }, { 0, 4, 22 })
    R.await(c:say("", "โรงเรียนเล็ก ๆ ท่ามกลางสวนยางพารา ใต้เงาเทือกเขาหลวง", 4))
    c:cut({ 44, 9, -2 }, { -28, 3, -14 })
    R.await(c:say("", "วันแรกของ <b>" .. S(name) .. "</b> นักเรียนย้ายมาใหม่ ชั้น ม.4/1", 4))
    R.await(c:say("", if G.touch then "จอยซ้าย = เดิน · ลากจอขวา = หันกล้อง · ปุ่มกลางขวา = คุย/ใช้ของ" else "คลิกที่จอเพื่อใช้เมาส์ · <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> เดิน · <kbd>Shift</kbd> วิ่ง · <kbd>E</kbd> คุย/ใช้ของ · <kbd>V</kbd> มุมกล้อง", 5))
    c:uncut()
    c:control(true)
    local guard = c:bring("guard", 69.5, 0, 63.5, math.pi)
    c:obj("เดินเข้าประตูโรงเรียนไปหา <b>ลุงยาม</b> ที่หน้าประตู")
    R.await(c:go(guard.pos.x, 0, guard.pos.z, { r = 2.8, marker = false, follow = guard }))
    c:control(false)
    c:faceEachOther(guard)
    R.await(c:talk({ { "ลุงยาม", "เดินตามเส้นสีเหลืองในแผนที่ไปเข้าแถว ม.4/1 ที่ลานหน้าเสาธงเลยหู" } }))
    c:control(true)
    local lx, lz = sp.playerLine[1], sp.playerLine[2]
    c:obj("ไปเข้าแถวที่ <b>ลานหน้าเสาธง</b> (แถว ม.4/1)")
    R.await(c:go(lx, 0.03, lz, { r = 1.8 }))
    c:control(false)
    p:spawn(lx, 0.03, lz, -math.pi / 2)
    local late = (G.clock.minute or nan) >= 500
    if not late then
      if (G.clock.minute or nan) < 465 then
        G.clock:advance(465 - G.clock.minute)
      end
      R.await(c:wait(0.3))
      G.audio:bell()
      local fx = sp.flagpole[1]
      local fz = sp.flagpole[3]
      c:cut({ lx + 12, 3.2, lz + 7 }, { fx, 2.5, fz })
      R.await(c:say("", "07:45 น. — เข้าแถวเคารพธงชาติ", 3))
      G.activities.flagY = 1.6
      G.activities.flagOverride = 12.2
      c:cut({ fx + 9, 1.8, fz + 5 }, { fx, 8, fz })
      if T(G.audio.anthem) then
        G.audio:anthem()
      end
      R.await(c:say("", "(นักเรียนร่วมร้องเพลงชาติ ขณะธงไตรรงค์ค่อย ๆ ขึ้นสู่ยอดเสา)", 8))
      G.activities.flagOverride = nil
      G.activities.flagY = 12.2
      c:cut({ fx + 14, 2.2, fz - 3 }, { fx + 3, 1.7, fz })
      R.await(c:talk({ { "ผอ.แอ๊ด", "สวัสดีนักเรียนทุกคน" }, { "ผอ.แอ๊ด", "วันนี้เรามีเพื่อนใหม่ย้ายมาอยู่ ม.4/1 ชื่อ " .. S(name) .. " ฝากทุกคนช่วยกันดูแลด้วยนะ" }, { "ผอ.แอ๊ด", "ขอให้ยึดคติพจน์ของเรา \"รักสถาบัน ยึดมั่นคุณธรรม นำวิชาการ ประสานชุมชน\"" }, { "ครูออย", "และจำไว้! ห้ามโดดเรียน ห้ามขับรถเร็วในโรงเรียน ห้ามทะเลาะวิวาท ครูเห็นมีโทษทุกราย!" } }))
      G.hud:fade(true)
      R.await(c:wait(0.8))
      if (G.clock.minute or nan) < 500 then
        G.clock:advance(500 - G.clock.minute)
      end
      c:uncut()
      G.hud:fade(false)
      G.audio:bell()
    end
    c:control(true)
    local room = G.world.rooms:get("m41")
    c:obj("ไปห้องเรียน <b>ม.4/1</b> · <b>อาคารขาว</b> ชั้น 3 ห้องกลาง · ขึ้นบันไดฝั่งซ้ายข้างโรงยิม")
    R.await(c:go(room.center[1], room.center[2], room.center[3], { r = 3.4, dy = 1.2, marker = false }))
    local seat = G.npcs:playerSeat()
    if T(seat.taken) and seat.taken ~= "player" and T(seat.taken.releaseSeat) then
      local n = seat.taken
      n:releaseSeat()
      n.state = "idle"
      n.goalKey = ""
    end
    c:obj("นั่งที่โต๊ะของคุณ (วงสีเหลือง)")
    local swap = R.dyn(c, "every", function(_)
      if T(p.seat) and p.seat ~= seat and p.room == room then
        p:stand()
        p:sitAt(seat)
      end
    end)
    R.await(c:go(seat.x, seat.y, seat.z, { r = 0.8, dy = 1 }))
    swap(nil)
    p:sitAt(seat)
    p.room = room
    p.seatLocked = true
    c:control(false)
    local t = room.teacher
    local t0 = c:bring("t0", t.x, t.y, t.z, t.h)
    R.await(c:wait(1.5))
    R.await(c:talk({ { "ครูตา", "สวัสดีค่ะนักเรียน ครูชื่อครูตา เป็นครูประจำชั้น ม.4/1 สอนเคมีจ้ะ" }, { "ครูตา", "ยินดีต้อนรับ" .. S(name) .. "นะ ลองตอบคำถามเกี่ยวกับโรงเรียนของเราดูหน่อย" } }))
    local res = R.await(c:quiz("โรงเรียน", 3))
    R.await(c:say("ครูตา", if (res.right or nan) >= 2 then "เก่งมาก! รู้จักโรงเรียนเราดีแล้วนะ" else "ไม่เป็นไรจ้ะ อยู่ไปเดี๋ยวก็รู้จักโรงเรียนเราเอง", 3))
    R.await(c:talk({ { "ครูตา", "ดูตารางเรียนกับภารกิจได้ในโทรศัพท์นะ" .. (if G.touch then " (ปุ่ม 📱)" else " (กด T)") }, { "ครูตา", "นั่งที่โต๊ะแล้วกด E ตอนคาบเรียนเพื่อเข้าเรียน ได้คะแนนเก็บด้วย" }, { "ครูตา", "พักเที่ยงไปกินข้าวที่โรงอาหารนะ ข้าวมันไก่พี่เต้ยหรอยจังหู" }, { "ครูตา", "ว่าง ๆ ก็เดินเล่นได้ตามสบาย จุดสีเหลืองบนแผนที่คือคนที่มีเรื่องให้ช่วย" } }))
    G.activities.attended:add(S(G.clock.day) .. ":" .. S(G.clock:phase().id))
    G.state.tutorialDone = true
    return { money = 100 + res.right * 10, msg = "ยินดีต้อนรับสู่ ม.ป.!" }
  end)
  lunchMission = R.async(function(self, c)
    local p = G.player
    local friend = c:bring("thee", CP.canteen.x + 8.6, -2.1, CP.canteen.z - 1.6, math.pi / 2)
    c:control(false)
    c:faceEachOther(friend)
    c:control(true)
    local function sells(_, what) return R.find(G.world.rooms:get("canteen").stalls, function(_, st) return R.some(st.items, function(_, it) return it[1] == what end) end) end
    local st0 = sells(nil, "ข้าวมันไก่")
    local st4 = sells(nil, "ชาเย็น")
    c:obj("ซื้อ <b>ข้าวมันไก่</b> ที่ร้านข้าวมันไก่พี่เต้ย")
    c:target(st0.front[1], st0.front[2], st0.front[3])
    local follow = R.dyn(c, "every", function(_)
      if friend.state == "walk" or friend.state == "wait" then
        return
      end
      if friend.pos:distanceTo(p.pos) > 3.5 then
        G.npcs:walkTo(friend, p.pos.x - math.sin(p.heading) * 1.2, p.pos.y, p.pos.z - math.cos(p.heading) * 1.2)
      end
    end)
    R.await(c:event("bought", function(_, name) return name == "ข้าวมันไก่" end))
    G.activities.food = nil
    c:obj("ซื้อ <b>ชาเย็น</b> ที่ร้านน้ำชาลุงเล็ก")
    c:target(st4.front[1], st4.front[2], st4.front[3])
    R.await(c:event("bought", function(_, name) return name == "ชาเย็น" end))
    G.activities.food = nil
    c:obj("ซื้ออาหารของตัวเองสักอย่าง แล้ว<b>นั่งกินที่โต๊ะ</b>")
    c:target(nil)
    R.await(c:event("ate", function(_, name, sitting) return sitting end))
    follow(nil)
    local canteen = G.world.rooms:get("canteen")
    local best = nil
    local bd = 9
    for _, s in iter(canteen.seats) do
      if T(s.taken) then
        continue
      end
      local d = hypot(s.x - p.pos.x, s.z - p.pos.z)
      if d < bd then
        bd = d
        best = s
      end
    end
    if T(best) then
      friend:releaseSeat()
      friend.pos:set(best.x, best.y, best.z)
      best.taken = friend
      friend.seat = best
      friend.heading = best.h
      friend:setPose("eat")
      friend.state = "sit"
    end
    R.await(c:talk({ { friend.name, "หรอยจังหู! ขอบใจมากนะเพื่อน" }, { friend.name, "ต่อไปมีไหรให้ช่วยบอกได้เลย เราเป็นเพื่อนกันแล้ว" }, { friend.name, "อ้อ ได้ยินว่ามีใบยางทองคำซ่อนอยู่ในโรงเรียนด้วยนะ ลองหาดูสิ" } }))
    return { msg = "ได้เพื่อนสนิท: " .. S(friend.name) }
  end)
  notebookMission = R.async(function(self, c)
    local r = G.world.rooms:get("academic")
    local t0 = c:bring("t0", r.center[1] + 1, r.center[2], r.center[3], nil)
    c:control(false)
    c:faceEachOther(t0)
    c:control(true)
    local function onTable(_, room, i, top)
      local r_ = G.world.rooms:get(room)
      local _t1 = r_.seats[i + 1]
      local st = if T(_t1) then _t1 else r_.seats[1]
      return st.x + math.sin(st.h) * 0.65, st.y + top, st.z + math.cos(st.h) * 0.65
    end
    local spots = { { name = "ศาลาแดง", p = { G.world.spots.sala[1], G.world.spots.sala[2] + 0.77, G.world.spots.sala[3] - 1.5 } }, { name = "ห้องสมุด", p = { onTable(nil, "library", 2, 0.79) } }, { name = "โรงอาหาร", p = { onTable(nil, "canteen", 6, 0.75) } } }
    local pick = spots[math.floor(random() * #spots) + 1]
    local nb = THREE.Mesh.new(THREE.BoxGeometry.new(0.28, 0.03, 0.2), litMat(nil, { color = 3105488, emissive = 1122884 }))
    nb.position:set(R.unpack(pick.p))
    G.activities.scene:add(nb)
    c:onCleanup(function(_) return G.activities.scene:remove(nb) end)
    c:timer(150)
    c:obj("ตามหาสมุดการบ้าน: แถว <b>ศาลาแดง</b>, <b>ห้องสมุด</b> หรือ <b>โรงอาหาร</b>")
    for _, s in spots do
      local mk = c:marker(s.p[1], s.p[2] - 0.9, s.p[3], 8313175, 1.6)
      s.mk = mk
    end
    local found = false
    local item = G.interact:add({ x = pick.p[1], y = pick.p[2] - 0.9, z = pick.p[3], r = 2, any = true, label = "หยิบสมุดการบ้าน", run = function(_) found = true end })
    c:onCleanup(function(_) return G.interact:remove(item) end)
    R.dyn(c, "every", function(_)
      for _, s in spots do
        if s.mk and s ~= pick and hypot(G.player.pos.x - s.p[1], G.player.pos.z - s.p[3]) < 3 then
          c:removeMarker(s.mk)
          s.mk = nil
          G.hud:notify("ไม่มีที่" .. S(s.name) .. "... ลองที่อื่น", "bad", 2.5)
        end
      end
    end)
    R.await(c["until"](c, function(_) return found end))
    G.activities.scene:remove(nb)
    G.audio:pickup()
    for _, s in spots do
      if s.mk then
        c:removeMarker(s.mk)
      end
    end
    c:obj("นำสมุดไปคืน <b>ครูตา</b> ที่ห้องวิชาการ")
    R.await(c:go(t0.pos.x, t0.pos.y, t0.pos.z, { r = 2.2, marker = false, follow = t0 }))
    c:stopTimer()
    c:faceEachOther(t0)
    R.await(c:say("ครูตา", "เจอที่" .. S(pick.name) .. "หรือ! ขอบใจมากนะ เป็นเด็กดีจริง ๆ", 3))
    G.state.conduct = math.min(100, G.state.conduct + 2)
    return { msg = "ครูประทับใจ +2 ความประพฤติ" }
  end)
  recycleMission = R.async(function(self, c)
    local t = c:bring("t8", CP.recycle[1] + 2, 0.12, CP.recycle[2] - 2.7, math.pi)
    c:control(false)
    c:faceEachOther(t)
    c:control(true)
    if len(G.activities.litter) < 10 then
      G.activities:spawnLitter()
    end
    local n = 0
    c:on("litter", function(_)
      n += 1
      if n < 8 then
        G.hud:objective("เก็บขยะรอบโรงเรียน <b>" .. S(n) .. "/8</b> ชิ้น")
      end
    end)
    c:obj("เก็บขยะรอบโรงเรียน <b>0/8</b> ชิ้น (ขวดน้ำ/ถุงพลาสติกบนพื้น)")
    c:timer(240)
    local blipOff = R.dyn(c, "every", function(_)
      for _, l in iter(G.activities.litter) do
        R.dyn(G.hud.blips, "push", { x = l.x, z = l.z, color = "#7fd3ff", icon = "•" })
      end
    end)
    R.await(c["until"](c, function(_) return n >= 8 end))
    blipOff(nil)
    c:obj("นำขยะไปส่งที่ <b>ธนาคารขยะ 3R</b>")
    R.await(c:go(CP.recycle[1], 0.12, CP.recycle[2], { r = 2.5 }))
    c:stopTimer()
    local k = if (G.state.inventory.litter or 0) ~= 0 then G.state.inventory.litter else 0
    G.state.inventory.litter = 0
    G.state.stats.litter += k
    G.state.money += k * 2
    G.state.conduct = math.min(100, G.state.conduct + 3)
    R.await(c:say("ครูธร", "เยี่ยมมาก! โรงเรียนเราสะอาดขึ้นเยอะเลย", 3))
    return { msg = "ส่งขยะ " .. S(k) .. " ชิ้น · +3 ความประพฤติ" }
  end)
  snackMission = R.async(function(self, c)
    local room = G.world.rooms:get("m41")
    local _t2 = R.find(G.npcs.list, function(_, n) return n.def.cls == PLAYER_CLASS and n.def.look.female end)
    local friend = if T(_t2) then _t2 else c:npc("tonkhao")
    c:bring(friend.id, room.center[1] + 1, room.center[2], room.center[3] + 1, nil)
    c:control(false)
    c:faceEachOther(friend)
    c:control(true)
    c:timer(270)
    c:excuse("skip", "escape", "borrow")
    local seenT = 0
    R.dyn(c, "every", function(_, dt)
      local pos = G.player.pos
      if inRoom(nil, room, pos) or not G.clock:isSchoolTime() then
        seenT = 0
        return
      end
      local w = G.npcs:witnesses(pos.x, pos.y, pos.z, if G.player.crouching then 14 else 22)
      if #w ~= 0 then
        seenT += dt
        if seenT > 0.6 then
          w[1]:say("นี่! ออกมาทำไหรตอนคาบเรียน!")
          c.m:fail(S(w[1].name) .. " เห็นคุณ!")
        end
      else
        seenT = math.max(0, seenT - dt)
      end
    end)
    local rs = G.world.spots.roadShop
    c:obj("แอบออกไปซื้อขนม <b>2 อย่าง</b> ที่ <b>ร้านตามสั่งป้าจิ๊บ</b> ตรงข้ามโรงเรียนวัดไม้เรียง")
    c:target(rs.counter[1], rs.counter[2], rs.counter[3])
    local bought = 0
    c:on("bought", function(_, name, title)
      if R.includes(title, "ป้าจิ๊บ") then
        bought += 1
        G.activities.food = nil
        G.hud:objective("ซื้อขนม <b>" .. S(bought) .. "/2</b> อย่าง")
      end
    end)
    R.await(c["until"](c, function(_) return bought >= 2 end))
    c:obj("กลับห้อง <b>ม.4/1</b> โดยไม่ให้ใครเห็น")
    R.await(c:go(room.center[1], room.center[2], room.center[3], { r = 3.2, dy = 1.2, marker = false }))
    c:stopTimer()
    R.await(c:say(friend.name, "สุดยอด! ไม่มีใครเห็นเลยหรือ? ขนมร้านนี้หรอยจังหู นี่ค่าขนม", 3.2))
    return {}
  end)
  penaltyMission = R.async(function(self, c)
    local sp = G.world.spots
    local sports = G.sports
    local ball = sports.football
    local g = sp.goals[1]
    local ps = sp.penalty[1]
    local rot = CP.track.rot
    local ca = math.cos(rot)
    local sa = math.sin(rot)
    local function toW(_, lx, lz) return g[1] + lx * ca + lz * sa, g[3] - lx * sa + lz * ca end
    local kx, kz = toW(nil, -0.6, 0)
    local keeper_ = c:bring("t5", kx, 0.05, kz, -math.pi / 2 - rot)
    c:control(false)
    c:faceEachOther(keeper_)
    c:control(true)
    keeper_:appear(kx, 0.05, kz, -math.pi / 2 - rot)
    keeper_.targetHeading = math.atan2(ps[1] - kx, ps[3] - kz)
    local goals = 0
    local shot = 0
    local kz0 = 0
    R.dyn(c, "every", function(_, dt)
      local dx = ball.pos.x - g[1]
      local dz = ball.pos.z - g[3]
      local lx = dx * ca - dz * sa
      local lz = dx * sa + dz * ca
      local want = clamp(nil, lz * 0.6, -2.2, 2.2)
      if hypot(ball.vel.x, ball.vel.z) > 3 and lx < -0.5 then
        local vlx = ball.vel.x * ca - ball.vel.z * sa
        local vlz = ball.vel.x * sa + ball.vel.z * ca
        if vlx > 0.5 then
          local t = -lx / vlx
          want = clamp(nil, lz + vlz * t, -2.3, 2.3) * (keeper_.guess or 0.75)
        end
      end
      kz0 += clamp(nil, want - kz0, -4.2 * dt, 4.2 * dt)
      local x, z = toW(nil, -0.6, kz0)
      keeper_.pos:set(x, G.physics:footing(x, 0, z), z)
      keeper_.model:set("cheer", hypot(ball.vel.x, ball.vel.z) > 4)
      local bx = ball.pos.x - x
      local bz = ball.pos.z - z
      if hypot(bx, bz) < 0.75 and ball.pos.y - keeper_.pos.y < 2 and ball.vel:length() > 2 then
        local vlx = ball.vel.x * ca - ball.vel.z * sa
        if vlx > 0 then
          ball.vel.x *= -0.4
          ball.vel.z *= -0.4
          ball.vel.y = 2
          G.audio:blow("block", 1.2, ball.pos)
          keeper_:say("เซฟ!")
        end
      end
    end)
    do
      shot = 0
      while shot < 5 do
        ball.pos:set(ps[1], add(G.physics:footing(ps[1], 0, ps[3]), 0.11), ps[3])
        ball.vel:set(0, 0, 0)
        keeper_.guess = 0.45 + random() * 0.6
        c:obj("ลูกที่ <b>" .. S(shot + 1) .. "/5</b> · เข้าแล้ว <b>" .. S(goals) .. "</b> ลูก (ต้องเข้า 3)")
        c:target(ps[1], 0, ps[3])
        R.await(c:event("kick"))
        local scored = false
        local off = G:on("goal", function(_, i)
          if i == 0 then
            scored = true
          end
        end)
        R.await(c:wait(2.6))
        off(nil)
        if scored then
          goals += 1
          keeper_:say(({ "โอ๊ย! แรงจริง", "ยิงดีมาก!", "ไม่ทันเลย!" })[math.fmod(goals, 3) + 1])
        else
          G.hud:notify("ไม่เข้า!", "bad", 1.5)
        end
        if goals >= 3 then
          break
        end
        if goals + (4 - shot) < 3 then
          break
        end
        shot += 1
      end
    end
    c:target(nil)
    local fc = sp.fieldCenter
    ball.pos:set(fc[1], add(G.physics:footing(fc[1], 0, fc[3]), 0.3), fc[3])
    ball.vel:set(0, 0, 0)
    if goals < 3 then
      c:fail("ยิงเข้า " .. S(goals) .. " ลูก — ครูด้วงชนะ!")
    end
    R.await(c:say("ครูด้วง", "ครูยอมแล้ว! มาลงทีมฟุตบอลโรงเรียนไหม?", 3))
    return { msg = "ยิงเข้า " .. S(goals) .. " ลูก" }
  end)
  hoopsMission = R.async(function(self, c)
    local sports = G.sports
    local b = sports.basket
    local friend = c:bring("dan", CP.hoopCourt.x - 7.5, 0.05, CP.hoopCourt.z + 2, math.pi / 2)
    c:control(false)
    c:faceEachOther(friend)
    c:control(true)
    sports:pickBasket()
    local n = 0
    c:on("hoop", function(_)
      n += 1
      G.hud:objective("ชู้ตลงห่วง <b>" .. S(n) .. "/5</b>")
    end)
    c:obj("ชู้ตลงห่วง <b>0/5</b> (ลูกเด้งกลับมาให้อัตโนมัติ)")
    c:timer(60)
    local shotT = 0
    R.dyn(c, "every", function(_, dt)
      if not T(b.held) then
        shotT += dt
        if shotT > 2.4 then
          shotT = 0
          b.held = true
          G.audio:bounce()
        end
      else
        shotT = 0
      end
    end)
    R.await(c["until"](c, function(_) return n >= 5 end))
    c:stopTimer()
    b.held = false
    R.await(c:say(friend.name, "โห! มือฉมังจริง ยอมแล้ว ๆ", 2.8))
    return {}
  end)
  raceMission = R.async(function(self, c)
    local sp = G.world.spots
    local bike = R.find(G.vehicles.list, function(_, v) return v.kind == "bicycle" and not T(v.driver) and hypot(v.pos.x - 41.5, v.pos.z - 28) < 6 end)
    if not T(bike) then
      bike = G.vehicles:add(Vehicle.new("bicycle", "#ffd21f", 41.5, 28.5, -math.pi / 2))
      bike.raceBike = true
    end
    c:obj("ขึ้น<b>จักรยาน</b>ข้าง ๆ (กด <b>F</b>)")
    c:target(bike.pos.x, 0, bike.pos.z)
    c:excuse("borrow")
    R.await(c["until"](c, function(_) return if T(G.player.vehicle) then G.player.vehicle.kind == "bicycle" else G.player.vehicle end))
    local nav = G.world.nav
    local ring = {}
    do
      -- step -2
      for i = 10, 0, -2 do
        local nd = nav.nodes[ix(nav:id("track" .. S(i)))]
        table.insert(ring, { nd.x, nd.z })
      end
    end
    local si = 0
    local bd = math.huge
    R.forEach(ring, function(_, _p3, i)
      local x, z = _p3[1], _p3[2]
      local d = hypot(x - G.player.pos.x, z - G.player.pos.z)
      if d < bd then
        bd = d
        si = i
      end
    end)
    local order = {}
    do
      for lap = 0, 1 do
        do
          for k = 1, #ring do
            table.insert(order, ring[math.fmod(si + k, #ring) + 1])
          end
        end
      end
    end
    do
      for i = 3, 1, -1 do
        G.hud:banner(S(i), "", { time = 0.8 })
        G.audio:countdown(false)
        R.await(c:wait(1))
      end
    end
    G.hud:banner("ไป!", "", { time = 0.8 })
    G.audio:countdown(true)
    c:timer(78)
    local t0 = G.time
    do
      for i = 0, #order - 1 do
        local _t4 = R.arr(order[i + 1])
        local x, z = _t4[1], _t4[2]
        c:obj("ปั่นผ่านจุดเช็คพอยต์ <b>" .. S(i + 1) .. "/" .. S(#order) .. "</b> · รอบ " .. S(if i < #ring then 1 else 2) .. "/2")
        R.await(c:go(x, 0, z, { r = 4, dy = 3 }))
        G.audio:checkpoint()
        if not T(G.player.vehicle) then
          c:fail("ลงจากจักรยาน")
        end
      end
    end
    c:stopTimer()
    local time_ = G.time - t0
    local best = G.state.missions.best.race
    if not (best and best ~= 0) or time_ < (best or nan) then
      G.state.missions.best.race = time_
    end
    return { msg = "เวลา " .. R.toFixed(time_, 1) .. " วินาที" .. (if (best and best ~= 0) and time_ < (best or nan) then " · สถิติใหม่!" else "") }
  end)
  trainRun = R.async(function(self, c)
    local coach = c:npc("eggoat")
    local nav = G.world.nav
    local _t5 = R.arr(TRAIN.pos)
    local sx, sy, sz = _t5[1], _t5[2], _t5[3]
    c:excuse("skip", "escape")
    G.npcs:script(coach, true)
    c.scripted:add(coach)
    c:control(false)
    c:faceEachOther(coach)
    R.await(c:talk({ { "ไข่โอ้ต 6/1", "ดีเลย! วิ่งตามเรามา อย่าใส่หมดตั้งแต่แรก เก็บแรงไว้ด้วย" } }))
    do
      for i = 3, 1, -1 do
        G.hud:banner(S(i), "", { time = 0.8 })
        G.audio:countdown(false)
        R.await(c:wait(1))
      end
    end
    G.hud:banner("ไป!", "", { time = 0.8 })
    G.audio:countdown(true)
    c:control(true)
    coach.goal = { key = "train", type = "patrol", route = R.join_(false, "track0", true, R.slice(TRACK_ROUTE, 0, 11)), run = true, sp = runSpeed(nil, 7), lane = 1.7 }
    coach.goalKey = "train"
    coach.patrolI = 0
    G.npcs:requestPath(coach)
    R.dyn(c, "every", function(_)
      if T(G.player.vehicle) then
        c.m:fail("ต้องวิ่งเอง ห้ามใช้รถ")
      end
    end)
    c:timer(110)
    local t0 = G.time
    local way = R.map(({ 0, 11, 9, 7, 5, 3, 1 }), function(_, i)
      local q = nav.nodes[ix(nav:id("track" .. S(i)))]
      return { q.x, q.y, q.z }
    end)
    R.dyn(way, "push", { sx, sy, sz })
    do
      for i = 0, len(way) - 1 do
        c:obj("วิ่งตามลู่ให้ครบ 1 รอบ · จุดที่ <b>" .. S(i + 1) .. "/" .. S(len(way)) .. "</b>")
        R.await(c:go(R.unpack(R.join_(true, way[i + 1], false, { r = if i == len(way) - 1 then 2.2 else 4.5, dy = 3 }))))
        G.audio:checkpoint()
      end
    end
    c:stopTimer()
    local s = G.state
    local time_ = G.time - t0
    local best = s.missions.best.train
    local up = (if (s.fitness or 0) ~= 0 then s.fitness else 0) < MAX_FITNESS
    if not T(best) or time_ < (best or nan) then
      s.missions.best.train = time_
    end
    if up then
      s.fitness = (if (s.fitness or 0) ~= 0 then s.fitness else 0) + 1
    end
    G.player.stamina = 100
    return { msg = R.toFixed(time_, 1) .. " วินาที · " .. (if up then "วิ่งเร็วและนานขึ้น! ฝีเท้า " .. S(s.fitness) .. "/" .. S(MAX_FITNESS) else "ฝีเท้าเต็มขั้นแล้ว") }
  end)
  letterMission = R.async(function(self, c)
    local r = G.world.rooms:get("office")
    c:control(false)
    c:control(true)
    local guard = c:bring("guard", 69.5, 0, 63.5, math.pi)
    c:timer(80)
    c:obj("วิ่งเอาจดหมายไปให้ <b>ลุงยาม</b> ที่ประตูโรงเรียน" .. (if G.touch then "" else " (กด <kbd>Shift</kbd> ค้าง)"))
    R.await(c:go(guard.pos.x, 0, guard.pos.z, { r = 2.6, follow = guard, marker = false }))
    c:stopTimer()
    c:faceEachOther(guard)
    R.await(c:say("ลุงยาม", "ทันพอดีเลยหู! ขอบใจมาก", 2.6))
    return {}
  end)
  local Abort = R.class("Abort", R.Error)
  Abort.constructor = function(self, reason)
    R.Error.constructor(self, reason)
    self.reason = reason
  end
  local markerGeo = THREE.CylinderGeometry.new(0.85, 0.85, 1.6, 28, 1, true)
  markerGeo:translate(0, 0.8, 0)
  local markerMat = THREE.MeshBasicMaterial.new({ color = 16765471, transparent = true, opacity = 0.38, side = THREE.DoubleSide, depthWrite = false })
  local ringGeo = THREE.RingGeometry.new(0.7, 0.95, 32)
  ringGeo:rotateX(-math.pi / 2)
  local ringMat = THREE.MeshBasicMaterial.new({ color = 16765471, transparent = true, opacity = 0.85, side = THREE.DoubleSide, depthWrite = false })
  local function makeMarker(self, scene, x, y, z, color, scale)
    if color == nil then
      color = 16765471
    end
    if scale == nil then
      scale = 1
    end
    local g = THREE.Group.new()
    local cyl = THREE.Mesh.new(markerGeo, if color == 16765471 then markerMat else THREE.MeshBasicMaterial.new({ color = color, transparent = true, opacity = 0.38, side = THREE.DoubleSide, depthWrite = false }))
    local ring = THREE.Mesh.new(ringGeo, if color == 16765471 then ringMat else THREE.MeshBasicMaterial.new({ color = color, transparent = true, opacity = 0.85, side = THREE.DoubleSide, depthWrite = false }))
    ring.position.y = 0.04
    g:add(cyl, ring)
    g.position:set(x, if G.physics then G.physics:groundAt(x, z, add(y, 0.6)) else y, z)
    g.scale:setScalar(scale)
    g.renderOrder = 5
    scene:add(g)
    return g
  end
  local function isSchoolDay(_, c) return not c.weekend end
  local function phaseIn(_, c, ...)
    local ids = { ... }
    return R.includes(ids, c:phase().id)
  end
  local DEFS = { {
    id = "first_day",
    title = "วันแรกที่ ม.ป.",
    icon = "star",
    desc = "เนื้อเรื่องเสริม: วันแรกของนักเรียนใหม่ ม.4/1 (ไม่ทำก็ได้)",
    where = "ข้างลุงยามที่ประตูโรงเรียน",
    whenText = "06:00–14:30 (วันเรียน)",
    story = true,
    pos = { 72.8, 0, 62 },
    when = function(_, c) return isSchoolDay(nil, c) and (c.minute or nan) >= 360 and (c.minute or nan) < 870 and myClass(nil) == "4/1" end,
    who = "ลุงยาม",
    ask = "เด็กใหม่หรือหู? เดี๋ยวลุงบอกทางให้ไปเข้าแถวกับเข้าห้องเรียนวันแรก เอาม้าย?",
    run = tutorial
  }, {
    id = "lunch",
    title = "ข้าวเที่ยงหรอยจังหู",
    icon = "food",
    desc = "พาเพื่อนไปกินข้าวที่โรงอาหาร",
    where = "หน้าโรงอาหาร",
    whenText = "พักเที่ยง 11:50–12:50 (วันเรียน)",
    pos = { CP.canteen.x + 9.4, -2.1, CP.canteen.z },
    when = function(_, c) return isSchoolDay(nil, c) and (c.minute or nan) >= 705 and (c.minute or nan) < 765 end,
    reward = 40,
    who = "ธีร์",
    ask = "หิวจังหู ตังค์หมดพอดี เลี้ยงข้าวมันไก่พี่เต้ยกับชาเย็นลุงเล็กเราหน่อยได้ม้าย?",
    run = lunchMission
  }, R.nul({
    id = "notebook",
    title = "สมุดการบ้านหาย",
    icon = "book",
    desc = "ช่วยครูตาตามหาสมุดการบ้าน",
    where = "ห้องวิชาการ (อาคาร 1 ชั้น 2)",
    whenText = "ช่วงพัก/ก่อนเรียน/หลังเลิกเรียน",
    pos = nil,
    room = "academic",
    when = function(_, c) return isSchoolDay(nil, c) and phaseIn(nil, c, "morning", "break", "lunch", "after") end,
    reward = 50,
    who = "ครูตา",
    ask = "สมุดการบ้านของครูหายแถวศาลาแดง ห้องสมุด หรือโรงอาหาร ช่วยหาให้ครูภายใน 150 วินาทีได้ไหม?",
    run = notebookMission
  }, "pos"), {
    id = "recycle",
    title = "3R รักษ์โลก",
    icon = "recycle",
    desc = "เก็บขยะ 8 ชิ้นไปธนาคารขยะ",
    where = "ธนาคารขยะ 3R",
    whenText = "07:00–18:00",
    pos = { CP.recycle[1], 0.12, CP.recycle[2] - 3 },
    when = function(_, c) return (c.minute or nan) >= 420 and (c.minute or nan) < 1080 end,
    reward = 60,
    who = "ครูธร",
    ask = "ช่วยครูเก็บขยะรอบโรงเรียน 8 ชิ้น มาส่งที่ธนาคารขยะภายใน 4 นาทีหน่อยได้ไหม?",
    run = recycleMission
  }, R.nul({
    id = "snack",
    title = "ภารกิจลับ: ขนมร้านป้าจิ๊บ",
    icon = "sneak",
    desc = "แอบออกไปซื้อขนมให้เพื่อนโดยไม่ให้ครูเห็น",
    where = "ห้อง ม.4/1 (อาคารขาว ชั้น 3)",
    whenText = "ระหว่างคาบเรียน 2–6",
    pos = nil,
    room = "m41",
    when = function(_, c) return isSchoolDay(nil, c) and phaseIn(nil, c, "p2", "p3", "p4", "p5", "p6") and (c.minute or nan) < c:phase()["end"] - 12 end,
    reward = 80,
    who = "เพื่อน",
    ask = "แอบไปซื้อขนมร้านป้าจิ๊บมาให้ 2 อย่าง ใน 270 วินาที อย่าให้ครูกับลุงยามเห็นนะ เอาม้าย?",
    run = snackMission
  }, "pos"), R.nul({
    id = "penalty",
    title = "ดวลจุดโทษกับครูด้วง",
    icon = "football",
    desc = "ยิงจุดโทษให้เข้า 3 ใน 5 ลูก",
    where = "สนามฟุตบอล",
    whenText = "หลังเลิกเรียน / วันหยุด",
    pos = nil,
    when = function(_, c) return (if isSchoolDay(nil, c) then (c.minute or nan) >= 920 else (c.minute or nan) >= 480) and (c.minute or nan) < 1090 end,
    reward = 70,
    who = "ครูด้วง",
    ask = "ดวลจุดโทษกับครูไหม ยิง 5 ลูก เข้า 3 ลูกครูยอมแพ้?",
    run = penaltyMission
  }, "pos"), {
    id = "hoops",
    title = "ชู้ตบาสท้าเพื่อน",
    icon = "basketball",
    desc = "ชู้ตลงห่วง 5 ลูกใน 60 วินาที",
    where = "แป้นบาส ลานคอนกรีต",
    whenText = "พัก / พักเที่ยง / หลังเลิกเรียน",
    pos = { CP.hoopCourt.x - 6.5, 0.05, CP.hoopCourt.z + 1 },
    when = function(_, c) return not c:isSchoolTime() and (c.minute or nan) > 420 and (c.minute or nan) < 1100 end,
    reward = 100,
    who = "แดน",
    ask = "มาท้ากันม้าย ชู้ตลง 5 ลูกใน 60 วินาที เดี๋ยวให้ร้อยนึงเลย?",
    run = hoopsMission
  }, {
    id = "race",
    title = "จักรยานรอบลู่",
    icon = "bicycle",
    desc = "ปั่นจักรยาน 2 รอบลู่ให้ทันเวลา",
    where = "ลู่วิ่งข้างสนาม",
    whenText = "หลังเลิกเรียน / วันหยุด",
    pos = { 40, 0.05, 27 },
    when = function(_, c) return (if isSchoolDay(nil, c) then (c.minute or nan) >= 920 else (c.minute or nan) >= 480) and (c.minute or nan) < 1100 end,
    reward = 80,
    who = "จักรยานรอบลู่",
    ask = "ปั่นจักรยานรอบลู่ 2 รอบ ให้จบใน 78 วินาที จะลองไหม?",
    run = raceMission
  }, R.nul({
    id = "letter",
    title = "จดหมายด่วนถึงลุงยาม",
    icon = "mail",
    desc = "นำจดหมายจากฝ่ายทะเบียนไปให้ลุงยามให้ทันเวลา",
    where = "ห้องพักครู (ตึกฟ้า ชั้น 2)",
    whenText = "08:00–16:00 วันเรียน",
    pos = nil,
    room = "office",
    atDoor = true,
    when = function(_, c) return isSchoolDay(nil, c) and (c.minute or nan) >= 480 and (c.minute or nan) < 960 end,
    reward = 40,
    who = "นายทะเบียนเบิ้ม",
    ask = "น้อง ช่วยเอาจดหมายด่วนไปให้ลุงยามที่ประตูโรงเรียนภายใน 80 วินาทีหน่อยได้ไหม?",
    run = letterMission
  }, "pos"), {
    id = "plumjob",
    job = true,
    title = "ส่งบ๊วยจอมพลัง",
    icon = "sneak",
    desc = "เอาบ๊วยไปส่งที่บ้านที่สุ่มมา ภายใน 150 วินาที อย่าให้ครูที่หันมาทางเราอยู่ใกล้กว่า 7.5 เมตร",
    where = "ข้างหลังเอเย่นต์นะโม 6/4 หลังห้องน้ำข้างโรงยิม",
    whenText = "ทั้งวัน",
    at = function(_) return { behind(nil, "namo", 1.25) } end,
    when = function(_) return keeper(nil, "namo", 6) end,
    reward = 200,
    who = "เอเย่นต์นะโม 6/4",
    ask = function(_)
    pickHome(nil, "namo")
    return "เอาบ๊วยไปส่งลูกค้าที่" .. S(goal.name) .. "ให้หน่อย 200 บาท ภายใน 150 วินาที อย่าเข้าใกล้ครูที่หันมาทางเราล่ะ เอาม้าย?"
  end,
    run = plumJob
  }, {
    id = "ricejob",
    job = true,
    title = "ส่งข้าวให้ป้าจิ๊บ",
    icon = "food",
    desc = "เอาข้าวกล่องไปส่งที่บ้านที่สุ่มมา ภายใน 150 วินาที",
    where = "ข้างหลังป้าจิ๊บในครัวของร้าน",
    whenText = "06:00–20:15",
    at = function(_) return { behind(nil, "shopkeeper", 1.05) } end,
    when = function(_, c) return (c.minute or nan) >= 360 and (c.minute or nan) < 1215 and not T(G.delivery.at) and keeper(nil, "shopkeeper", 4) end,
    reward = 100,
    who = "ป้าจิ๊บ",
    ask = function(_)
    pickHome(nil, "shopkeeper")
    return "เอาข้าวไปส่งที่" .. S(goal.name) .. "ให้ป้าหน่อยได้ไหมลูก ให้เที่ยวละ 100 บาท ต้องถึงภายใน 150 วินาทีนะ?"
  end,
    run = riceJob
  } }
  E.DEFS = DEFS
  local HOMES = R.ord({
    th1 = "บ้านพักครูหลังซ้าย",
    th2 = "บ้านพักครูหลังกลาง",
    th3 = "บ้านพักครูหลังขวา",
    rh1 = "บ้านริมถนนฝั่งตะวันออก",
    rh2 = "บ้านครีมริมถนน",
    rh3 = "บ้านข้างร้านป้าจิ๊บ",
    rh4 = "บ้านใต้ถุนสูงตรงข้ามโรงเรียน",
    rh6 = "บ้านขาวตรงข้ามโรงเรียน",
    h0 = "บ้านริมถนนฝั่งตะวันตก",
    h1 = "บ้านทางไปฝั่งตะวันตก",
    h2 = "บ้านหลังแรกฝั่งตะวันตก",
    h4 = "บ้านท้ายถนนฝั่งตะวันตก",
    h7 = "บ้านในสวนฝั่งตะวันตก"
  }, "th1|th2|th3|rh1|rh2|rh3|rh4|rh6|h0|h1|h2|h4|h7")
  JOB_TIME = 150
  SEEN = 7.5
  goal = nil
  local lastGoal = ""
  local function spotOf(_, id) return G.npcs:get(id) end
  behind = function(self, id, d)
    local rs = G.world.spots.roadShop
    if id == "shopkeeper" then
      return add(R.index(rs.keeper, 0), math.sin(rs.h) * d), R.index(rs.keeper, 1), add(R.index(rs.keeper, 2), math.cos(rs.h) * d)
    end
    local t = BACKWC_AGENT
    return t[1], 0, t[2] - d
  end
  BACKWC_AGENT = { -51.5, -57.75 }
  keeper = function(self, id, r)
    local n = spotOf(nil, id)
    local q = { behind(nil, id, 0) }
    return n.present and not T(n.out) and not n.scripted and R.includes(({ "idle", "pause", "sit" }), n.state) and hypot(n.pos.x - R.num(q[1]), n.pos.z - R.num(q[3])) < r
  end
  local function doorstep(self, b)
    local best = nil
    local bd = math.huge
    do
      for a = 0, 3 do
        local h = b.rot + a * math.pi / 2
        local d = (if math.fmod(a, 2) ~= 0 then b.hx else b.hz) + 1.6
        local x = b.x + math.sin(h) * d
        local z = b.z + math.cos(h) * d
        local y = G.physics:groundAt(x, z, add(G.terrain:h(x, z), 0.6))
        if not ((G.physics:free(x, add(y, 0.35), z, 0.35, 1.3) or 0) ~= 0) then
          continue
        end
        local e = roadNearest(nil, x, z).dist
        for _, q in G.world.nav.nodes do
          e = math.min(e, hypot(q.x - x, q.z - z))
        end
        if (e or nan) < bd then
          bd = e
          best = { x, y, z }
        end
      end
    end
    return best
  end
  pickHome = function(self, from)
    local q = { behind(nil, from, 0) }
    local l = R.filter(G.world.buildings, function(_, b_)
      local _t6 = HOMES[ix(b_.id)]
      local _t7 = if T(_t6) then b_.id ~= lastGoal else _t6
      local _t8 = if T(_t7) then hypot(b_.x - R.num(q[1]), b_.z - R.num(q[3])) > 60 else _t7
      return if T(_t8) then hypot(b_.x - R.num(q[1]), b_.z - R.num(q[3])) < 330 else _t8
    end)
    local b = l[math.floor(random() * #l) + 1]
    lastGoal = b.id
    goal = { id = b.id, name = HOMES[ix(b.id)], at = doorstep(nil, b) }
  end
  TRAIN = R.ord({ id = "train", title = "ซ้อมวิ่งกับไข่โอ้ต 6/1", training = true, pos = { 31, 0, 31.2 }, from = 330, to = 1200, reward = 0, run = trainRun }, "id|title|training|pos|from|to|reward|run")
  MAX_FITNESS = 8
  E.MAX_FITNESS = MAX_FITNESS
  local Missions = R.class("Missions")
  Missions.constructor = function(self, scene)
    self.scene = scene
    self.defs = DEFS
    self.active = nil
    self.waiters = {}
    self.starts = {}
    self.excuseSet = R.Set.new()
    self.timerT = nil
    self.every = {}
    self.cooldown = 0
  end
  Missions.init = function(self)
    local W_ = G.world
    for _, d in self.defs do
      if T(d.room) and not d.pos then
        local r = W_.rooms:get(d.room)
        local q = (if T(r) then d.atDoor else r) and W_.nav.nodes[ix(r.nodes.door)]
        if T(r) then
          d.pos = if q then { q.x, q.y, q.z } else R.arr(r.center, true)
        end
      end
      if d.id == "penalty" then
        local ps = W_.spots.penalty[1]
        d.pos = { ps[1] - 2, 0.05, ps[3] + 2 }
      end
      if T(d.at) then
        d.pos = R.dyn(d, "at")
      end
      if not d.pos then
        continue
      end
      d.pos[2] = G.physics:footing(d.pos[1], if d.story then 0 else d.pos[2], d.pos[3])
      local m = makeMarker(nil, self.scene, d.pos[1], d.pos[2], d.pos[3])
      R.dyn(self.starts, "push", { def = d, mesh = m })
    end
    TRAIN.pos[2] = W_.spots.coachSeat.y
    self.trainRing = makeRing(nil, R.unpack(R.join_(false, self.scene, true, TRAIN.pos, false, 1.33)))
    self.rings = Rings.new(self.scene)
    self.repairs = Repairs.new(self.scene)
    G.garage = Garage.new(self.scene)
    G.npcs:get("eggoat").onTalk = function(_)
      local _t9
      if self:canTrain() then
        self:askTrain()
        _t9 = true
      else
        _t9 = false
      end
      return _t9
    end
  end
  Missions.isDone = function(self, id) return R.includes(G.state.missions.done, id) end
  Missions.available = function(self, d)
    if d.story and self:isDone(d.id) then
      return false
    end
    return if T(d.when) then d:when(G.clock) else true
  end
  Missions.excused = function(self, type_) return self.excuseSet:has(type_) end
  Missions.phoneList = function(self)
    local train = {
      title = TRAIN.title,
      icon = "run",
      desc = "วิ่งได้เร็วและนานขึ้นทุกครั้งที่ซ้อมจบ",
      where = "วงแดงข้างไข่โอ้ต 6/1 ริมลู่วิ่ง",
      when = "05:30–20:00 ทุกวัน",
      done = false,
      pos = TRAIN.pos
    }
    return R.join_(false, train, true, R.map(R.filter(self.defs, function(_, d) return not d.story or not self:isDone(d.id) end), function(_, d)
      return {
        title = d.title,
        icon = d.icon,
        desc = S(d.desc) .. (if (d.reward or 0) ~= 0 then " · รางวัล " .. S(fmtMoney(nil, d.reward)) else ""),
        where = d.where,
        when = d.whenText,
        done = self:isDone(d.id),
        pos = d.pos
      }
    end))
  end
  Missions.canTrain = function(self)
    local n = G.npcs:get("eggoat")
    return not self.active and not ((G.conduct.stars or 0) ~= 0) and not ((G.conduct.busy or 0) ~= 0) and n.present and n.state == "idle" and n.goalKey == "warmup"
  end
  Missions.askTrain = function(self)
    self.trainAsked = true
    local lv = if (G.state.fitness or 0) ~= 0 then G.state.fitness else 0
    G.ui:panel("<p><b>ไข่โอ้ต 6/1:</b> จะซ้อมวิ่งม้าย? วิ่งตามเรารอบสนาม 1 รอบ</p><p style=\"opacity:.8\">" .. (if lv >= MAX_FITNESS then "ฝีเท้าคุณเต็มขั้นแล้ว วิ่งเล่นได้" else "ซ้อมจบแล้วจะวิ่งได้เร็วและนานขึ้น") .. " · ฝีเท้าตอนนี้ " .. S(lv) .. "/" .. S(MAX_FITNESS) .. "</p>", { title = "ซ้อมวิ่ง", name = "train", buttons = { { label = "วิ่ง!", onClick = function(_) self:start(TRAIN) end }, { label = "ไว้ก่อน" } } })
  end
  Missions.update = function(self, dt)
    self.cooldown -= dt
    local p = G.player
    local blips = {}
    for _, s in self.starts do
      local ok = not self.active and self:available(s.def)
      s.mesh.visible = ok
      if not T(ok) then
        continue
      end
      s.mesh.children[1].material.opacity = 0.3 + math.sin(G.time * 3) * 0.08
      table.insert(blips, { x = s.def.pos[1], y = s.def.pos[2], z = s.def.pos[3], color = if self:isDone(s.def.id) then "#bfa640" else "#ffd21f", icon = s.def.icon })
      local pp = if T(p.vehicle) then p.vehicle.pos else p.pos
      if (self.cooldown or nan) <= 0 and hypot(pp.x - s.def.pos[1], pp.z - s.def.pos[3]) < 1 and math.abs(pp.y - s.def.pos[2]) < 1.2 and not ((G.conduct.busy or 0) ~= 0) and G.conduct.stars == 0 and not T(p.seat) then
        if (T(p.vehicle) and s.def.id ~= "race") or s.asked or T(G.ui.modal) or not p.control then
          continue
        end
        s.asked = true
        self:offer(s.def)
      elseif s.asked and not T(G.ui.modal) and hypot(pp.x - s.def.pos[1], pp.z - s.def.pos[3]) > 1.7 then
        s.asked = false
      end
    end
    local can = self:canTrain()
    local away = hypot(p.pos.x - TRAIN.pos[1], p.pos.z - TRAIN.pos[3])
    local open = not self.active and (G.clock.minute or nan) >= (TRAIN.from or nan) and (G.clock.minute or nan) < (TRAIN.to or nan)
    self.trainRing.visible = open
    if open then
      pulse(nil, self.trainRing)
    end
    if away > 2.8 then
      self.trainAsked = false
    end
    if open then
      table.insert(blips, { x = TRAIN.pos[1], y = TRAIN.pos[2], z = TRAIN.pos[3], color = "#ff4a4a", icon = "run" })
      if not self.trainAsked and (self.cooldown or nan) <= 0 and away < 1.35 and math.abs(p.pos.y - TRAIN.pos[2]) < 1.2 and p.control and not T(p.vehicle) and not T(p.seat) and not T(G.ui.modal) then
        if can then
          self:askTrain()
        else
          self.trainAsked = true
          if (G.conduct.stars or 0) ~= 0 or (G.conduct.busy or 0) ~= 0 then
            G.hud:subtitle("ไข่โอ้ต 6/1", "ครูตามอยู่นี่! หนีให้พ้นก่อน แล้วค่อยมาซ้อมกันนะ")
          else
            G.hud:subtitle("", "รอไข่โอ้ต 6/1 กลับมาที่ลู่วิ่งก่อนนะ")
          end
        end
      end
    end
    self.rings:update(blips)
    self.repairs:update(dt, blips)
    G.garage:update(dt, blips)
    if G.online then
      G.online:blips(blips)
    end
    G.friends:blips(blips)
    G.delivery:blips(blips)
    do
      local s = G.npcs:get("peekung")
      if s.present and s.goalKey == "sell" then
        table.insert(blips, { x = s.pos.x, y = s.pos.y, z = s.pos.z, color = "#c9a06a", icon = "sling" })
      end
    end
    table.insert(blips, { x = CP.canteen.x, z = CP.canteen.z, color = "#ff8a3d", icon = "food" })
    table.insert(blips, { x = G.world.spots.roadShop.counter[1], z = G.world.spots.roadShop.counter[3], color = "#6fe07a", icon = "baht" })
    table.insert(blips, { x = 70, z = 14, color = "#3aa655", icon = "recycle" })
    for _, s in iter(G.world.spots.stops) do
      table.insert(blips, { x = s.stand[1], z = s.stand[3], color = "#7fdcff", icon = "home" })
    end
    G.hud.blips = blips
    if not self.active then
      return
    end
    for _, w in R.arr(self.waiters, true) do
      local ok = false
      local _t10, _t11, _t12 = pcall(function()
        ok = w:check()
      end)
      if not _t10 then
        local e = _t11
        W.console:error(e)
      end
      if ok then
        R.splice(self.waiters, R.indexOf(self.waiters, w), 1)
        w:res()
      end
    end
    for _, fn in self.every do
      fn(nil, dt)
    end
    if self.timerT ~= nil then
      self.timerT -= dt
      G.hud:timer(math.max(0, self.timerT), (self.timerT or nan) < 10)
      if (self.timerT or nan) <= 0 then
        self.timerT = nil
        self:fail("หมดเวลา")
      end
    end
  end
  Missions.offer = function(self, d)
    local ask = if type(d.ask) == "function" then d:ask() else d.ask
    G.audio:message()
    G.ui:panel("<p style=\"font-size:17px\"><b>" .. S(d.who) .. ":</b> " .. S(ask) .. "</p>" .. (if (d.reward or 0) ~= 0 then "<p style=\"opacity:.8\">รางวัล " .. S(fmtMoney(nil, d.reward)) .. "</p>" else ""), { title = d.title, name = "quest", buttons = { { label = "ตกลง", onClick = function(_) self:start(d) end }, { label = "ปฏิเสธ" } } })
  end
  Missions.start = function(self, def)
    if self.active then
      return
    end
    local ctx = Ctx.new(self, def)
    self.active = { def = def, ctx = ctx }
    G.hud.waypoint = nil
    G.hud.routeT = 0
    G.hud:banner(def.title, if def.story or def.training then "" else "ภารกิจ", { time = 2.4 })
    G.audio:checkpoint()
    local _t13 = def:run(ctx)
    _t13["then"](_t13, function(_, r) return self:finish(true, r) end):catch(function(_, e)
      if not R.is(e, Abort) then
        W.console:error(e)
      end
      self:finish(false, if T(e) and T(e.reason) then e.reason else "ภารกิจล้มเหลว")
    end)
  end
  Missions.fail = function(self, reason)
    if not self.active then
      return
    end
    local a = self.active
    a.ctx.dead = true
    a.ctx.deadReason = reason
    local ws = self.waiters
    self.waiters = {}
    for _, w in ws do
      w:rej(Abort.new(reason))
    end
  end
  Missions.finish = function(self, ok, r)
    local a = self.active
    if not a then
      return
    end
    a.ctx:cleanup()
    self.active = nil
    self.waiters = {}
    self.every = {}
    self.timerT = nil
    self.excuseSet:clear()
    self.cooldown = 4
    G.hud:timer(nil)
    G.hud:objective(nil)
    G.hud.objTarget = nil
    if T(ok) then
      local res = if T(r) then r else {}
      local money = res.money or a.def.reward or 0
      if (money and money ~= 0) then
        G.state.money += money
      end
      if not a.def.training and not a.def.job and not R.includes(G.state.missions.done, a.def.id) then
        R.dyn(G.state.missions.done, "push", a.def.id)
      end
      G.hud:banner(if a.def.training then "ซ้อมเสร็จ!" else if a.def.job then "ส่งของแล้ว!" else "ภารกิจสำเร็จ!", S(if T(res.msg) then res.msg else a.def.title) .. (if (money and money ~= 0) then "  +" .. S(fmtMoney(nil, money)) else ""), { time = 4 })
      G.audio:success()
      G.ui:doSave()
    else
      G.hud:banner(if a.def.training then "เลิกซ้อม" else if a.def.job then "ส่งของไม่สำเร็จ" else "ภารกิจล้มเหลว", r, { fail = true, time = 3.5 })
      G.audio:fail()
    end
  end
  E.Missions = Missions
  Ctx = R.class("Ctx")
  Ctx.constructor = function(self, mgr, def)
    self.m = mgr
    self.def = def
    self.dead = false
    self.cleanups = {}
    self.markers = {}
    self.scripted = R.Set.new()
  end
  Ctx.check = function(self)
    if self.dead then
      error(Abort.new(if T(self.deadReason) then self.deadReason else "ภารกิจล้มเหลว"), 0)
    end
  end
  Ctx.waitFor = function(self, check)
    self:check()
    return R.Promise.new(function(_, res, rej) return R.dyn(self.m.waiters, "push", { check = check, res = res, rej = rej }) end)
  end
  Ctx.wait = function(self, sec)
    local t = 0
    return self:waitFor(function(_)
      local _t14 = t + G.dtGame
      t = _t14
      return _t14 >= sec
    end)
  end
  Ctx["until"] = function(self, fn) return self:waitFor(fn) end
  Ctx.onCleanup = function(self, fn) R.dyn(self.cleanups, "push", fn) end
  Ctx.cleanup = function(self)
    for _, m in self.markers do
      self.m.scene:remove(m)
    end
    self.markers = {}
    for _, n in iter(self.scripted) do
      G.npcs:script(n, false)
    end
    self.scripted:clear()
    for _, fn in self.cleanups do
      local _t15, _t16, _t17 = pcall(function()
        fn(nil)
      end)
      if not _t15 then
        local e = _t16
        W.console:error(e)
      end
    end
    G.cutCam = nil
    G.hud.root.classList:remove("cine")
    G.player.control = true
    G.player.seatLocked = false
  end
  Ctx.fail = function(self, reason)
    self.m:fail(reason)
    error(Abort.new(reason), 0)
  end
  Ctx.obj = function(self, html)
    self:check()
    G.hud:objective(html)
  end
  Ctx.target = function(self, x, y, z)
    G.hud.objTarget = if x == nil then nil else { x = x, y = G.physics:footing(x, y, z), z = z }
    G.hud.routeT = 0
  end
  Ctx.excuse = function(self, ...)
    local types = { ... }
    for _, t in types do
      self.m.excuseSet:add(t)
    end
  end
  Ctx.control = function(self, on)
    G.player.control = on
    if not on then
      G.player.vel.z = 0
      G.player.vel.x = 0
    end
  end
  Ctx.timer = function(self, sec) self.m.timerT = sec end
  Ctx.stopTimer = function(self)
    self.m.timerT = nil
    G.hud:timer(nil)
  end
  Ctx.every = function(self, fn)
    R.dyn(self.m.every, "push", fn)
    return function(_)
      local i = R.indexOf(self.m.every, fn)
      if (i or nan) >= 0 then
        R.splice(self.m.every, i, 1)
      end
    end
  end
  Ctx.on = function(self, name, fn)
    local off = G:on(name, fn)
    R.dyn(self.cleanups, "push", off)
    return off
  end
  Ctx.event = function(self, name, filter)
    if filter == nil then
      filter = nil
    end
    local hit = false
    local off = G:on(name, function(_, ...)
      local a = { ... }
      if not filter or T(filter(nil, R.unpack(a))) then
        hit = true
      end
    end)
    R.dyn(self.cleanups, "push", off)
    return self:waitFor(function(_)
      if hit then
        off(nil)
        return true
      end
      return false
    end)
  end
  Ctx.marker = function(self, x, y, z, color, scale)
    if scale == nil then
      scale = 0.8
    end
    local mk = makeMarker(nil, self.m.scene, x, y, z, color, scale)
    R.dyn(self.markers, "push", mk)
    return mk
  end
  Ctx.removeMarker = function(self, mk)
    self.m.scene:remove(mk)
    local i = R.indexOf(self.markers, mk)
    if (i or nan) >= 0 then
      R.splice(self.markers, i, 1)
    end
  end
  Ctx.go = R.async(function(self, x, y, z, _p18)
    local _t19 = _p18
    if _t19 == nil then
      _t19 = {}
    end
    local r = _t19.r
    if r == nil then
      r = 1.4
    end
    local dy = _t19.dy
    if dy == nil then
      dy = 1.6
    end
    local marker = _t19.marker
    if marker == nil then
      marker = true
    end
    local follow = _t19.follow
    if follow == nil then
      follow = nil
    end
    self:check()
    y = G.physics:footing(x, y, z)
    local mk = if T(marker) then self:marker(x, y, z) else nil
    self:target(x, y, z)
    R.await(self:waitFor(function(_)
      local p = G.player
      local pp = if T(p.vehicle) then p.vehicle.pos else p.pos
      local tx = if T(follow) then follow.pos.x else x
      local tz = if T(follow) then follow.pos.z else z
      local ty = if T(follow) then follow.pos.y else y
      if T(follow) then
        self:target(tx, ty, tz)
      end
      return hypot(pp.x - tx, pp.z - R.num(tz)) < r and math.abs(pp.y - R.num(ty)) < (dy or nan)
    end))
    if mk then
      self:removeMarker(mk)
    end
    self:target(nil)
  end)
  Ctx.say = function(self, who, text, sec)
    if sec == nil then
      sec = 3.2
    end
    self:check()
    G.hud:subtitle(who, S(text) .. " <span class=\"skip\">" .. (if G.touch then "แตะจอ" else "Q") .. " ▸</span>", add(sec, 0.3))
    G.skipDialog = false
    local t = 0
    return self:waitFor(function(_)
      t += G.dtGame
      local _t20 = G.skipDialog or G.input:menuPressed("skip")
      local _t21 = if T(_t20) then _t20 else G.input:menuPressed("confirm")
      local skip = if T(_t21) then _t21 else t > 0.4 and G.input:menuPressed("interact")
      if T(skip) then
        G.skipDialog = false
        G.input:consume("interact")
        G.input:consume("confirm")
        G.hud:subtitle("", "", 0.01)
      end
      return t >= (sec or nan) or skip
    end)
  end
  Ctx.talk = R.async(function(self, lines)
    for _, _t22 in lines do
      local who, text, sec = _t22[1], _t22[2], _t22[3]
      R.await(self:say(who, text, if T(sec) then sec else math.max(2.6, len(text) * 0.065)))
    end
  end)
  Ctx.cut = function(self, pos, look, snap)
    if snap == nil then
      snap = true
    end
    self:check()
    G.cutCam = { pos = pos, look = look, snap = snap }
    G.hud.root.classList:add("cine")
  end
  Ctx.uncut = function(self)
    G.cutCam = nil
    G.hud.root.classList:remove("cine")
  end
  Ctx.npc = function(self, id) return G.npcs:get(id) end
  Ctx.bring = function(self, id, x, y, z, h, _p23)
    if h == nil then
      h = nil
    end
    local _t24 = _p23
    if _t24 == nil then
      _t24 = {}
    end
    local teleport = _t24.teleport
    if teleport == nil then
      teleport = false
    end
    local n = self:npc(id)
    if not T(n) then
      return nil
    end
    if T(n.out) then
      G.npcs:revive(n)
    end
    y = G.physics:footing(x, y, z)
    G.npcs:script(n, true)
    self.scripted:add(n)
    n.talkT = 0
    local far = not n.present or n.pos:distanceTo(THREE.Vector3.new(x, y, z)) > 25 or teleport
    if T(far) then
      n:releaseSeat()
      n:setPose(nil)
      n:appear(x, y, z, h or n.heading)
      n.goal = { key = "script", type = "spot", x = x, y = y, z = z, h = h }
      n.goalKey = "script"
      n.state = "idle"
      n.targetHeading = h
    else
      G.npcs:walkTo(n, x, y, z, h)
    end
    return n
  end
  Ctx.faceEachOther = function(self, n)
    local p = G.player
    n.targetHeading = math.atan2(p.pos.x - n.pos.x, p.pos.z - n.pos.z)
    local yaw = math.atan2(n.pos.x - p.pos.x, n.pos.z - p.pos.z)
    local _t25 = yaw
    p.heading = _t25
    p.yaw = _t25
    p.pitch = -0.05
  end
  Ctx.quiz = function(self, subject, count)
    self:check()
    return runQuiz(nil, { subject = subject, count = count })
  end
end
