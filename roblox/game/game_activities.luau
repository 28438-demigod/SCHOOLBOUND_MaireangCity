-- Made from the web game's src/game/activities.js by roblox/tools/build.mjs. Change that file, not this one.
--!nocheck
--!nolint
return function(R, M, W)
local E = M["game/activities"]
local len, ix, T, S, add, iter, nan = R.len, R.ix, R.T, R.S, R.add, R.iter, 0 / 0
local function round(x) return math.floor(x + 0.5) end
local function trunc(x) return x < 0 and math.ceil(x) or math.floor(x) end
local function hypot(a, b) return math.sqrt(a * a + b * b) end
local random = R.random
  local THREE = M["lib/three"]
  local Oddities = M["game/oddities"].Oddities
  local Sorcerer = M["game/sorcerer"].Sorcerer
  local litMat = M["lib/builder"].litMat
  local G = M["core/game"].G
  local fmtMoney = M["core/util"].fmtMoney
  local rng = M["core/util"].rng
  local clamp = M["core/util"].clamp
  local runQuiz = M["game/quiz"].runQuiz
  local OUTFIT_SHOP = M["game/rings"].OUTFIT_SHOP
  local inRoom = M["game/conduct"].inRoom
  local PLAYER_CLASS = M["entities/npc"].PLAYER_CLASS
  local PLAYER_SEAT = M["entities/npc"].PLAYER_SEAT
  local T_ = M["lib/textures"].T
  local saveGame = M["game/state"].saveGame
  local SCHOOL_DAY = M["game/clock"].SCHOOL_DAY
  local roadZAt = M["world/campus"].roadZAt
  local BGU = M["lib/three"]
  local UPV, THREE_BGU
  local SIT_DOWN = 1.2
  local ROAD_SHOP = { { "ข้าวกะเพราหมูสับไข่ดาว", 45, 55 }, { "ข้าวผัดหมู", 40, 48 }, { "ราดหน้าหมู", 40, 45 }, { "คั่วกลิ้งราดข้าว", 45, 52 }, { "ขนมกรุบกรอบ", 10, 8 }, { "น้ำอัดลม", 15, 6 }, { "ไก่ทอด", 20, 22 }, { "ลูกชิ้นปิ้ง", 10, 12 }, { "ไอติมกะทิ", 10, 6 }, { "ข้าวเหนียวหมูทอด", 25, 30 } }
  E.ROAD_SHOP = ROAD_SHOP
  local GROCERY = { { "น้ำเย็นขวด", 7, 4 }, { "น้ำอัดลมขวดแก้ว", 12, 8 }, { "ไอติมหลอด", 5, 5 }, { "ขนมกรุบกรอบ", 5, 6 }, { "กล้วยฉาบ", 10, 12 }, { "ไข่ต้ม 2 ฟอง", 14, 20 }, { "มาม่าถ้วยใส่ไข่", 25, 34 }, { "ข้าวเหนียวไก่ทอด", 30, 42 }, { "สบู่ก้อน", 15, 0 } }
  local function pickLine(_, a) return a[math.floor(random() * #a) + 1] end
  local COOP = { { "น้ำเปล่า", 7, 4 }, { "นมกล่อง", 12, 10 }, { "ขนมปังสังขยา", 12, 12 }, { "บ๊วยจอมพลัง", 5, 3 }, { "สมุด", 15, 0 }, { "ปากกา", 10, 0 } }
  local PLUMS = { { "บ๊วยจอมพลัง 1 ซอง", 5, 60, "ซองเดียวรู้เรื่อง เปรี้ยวถึงใจ" }, { "บ๊วยจอมพลัง 1 กระปุก", 20, 300, "ลูกค้ารายใหญ่! กระปุกนี้วิ่งรอบโรงเรียนได้เลย" } }
  local Activities = R.class("Activities")
  Activities.constructor = function(self, scene)
    self.scene = scene
    self.food = nil
    self.more = {}
    self.attended = R.Set.new()
    self.litter = {}
    self.leaves = {}
    self.flag = nil
  end
  Activities.init = function(self)
    local I = G.interact
    local W_ = G.world
    local canteen = W_.rooms:get("canteen")
    R.forEach(canteen.stalls, function(_, st, i) I:add(R.merge({ x = st.front[1], y = st.front[2], z = st.front[3], r = 1.9 }, self:counter("v" .. S(i)))) end)
    local rs = W_.spots.roadShop
    I:add(R.merge({ x = rs.counter[1], y = rs.counter[2], z = rs.counter[3], r = 2 }, self:counter("shopkeeper")))
    local gs = W_.spots.grocery
    I:add(R.merge({ x = gs.counter[1], y = gs.counter[2], z = gs.counter[3], r = 1.9 }, self:counter("paa")))
    G:on("bought", function(_, name, title)
      if title ~= "ร้านชำลุงกับป้า" then
        return
      end
      local n = G.npcs:get("paa")
      local first = G.state.sweetDay ~= G.clock.day
      local line = if first then "อะ ลูกอมนี่ป้าแถมให้ กินแล้วมีแรงนะลูก" else pickLine(nil, { "ขอบใจนะลูก", "กินให้อร่อยนะลูก", "ค่อย ๆ เดินกลับนะ" })
      if first then
        G.state.sweetDay = G.clock.day
        self:heal(5)
        G.player.stamina = 100
        G.hud:notify("🍬 ป้าแถม<b>ลูกอม</b> แรงเต็ม เลือด +5", "money")
      end
      if T(n) then
        n.talkT = 3
        n:say(line)
        G.hud:subtitle(n.name, line, 3)
      end
    end)
    local coop = W_.rooms:get("coop")
    if T(coop) then
      I:add({
        x = coop.center[1],
        y = coop.center[2],
        z = coop.center[3],
        r = 3.2,
        dy = 1,
        label = "ซื้อของ: สหกรณ์โรงเรียน",
        when = function(_) return (G.clock.minute or nan) > 450 and (G.clock.minute or nan) < 960 and not G.clock.weekend end,
        run = function(_) return self:coopMenu() end
      })
    end
    for _, _t1 in { { -33.2, 0.25, -2 }, { 64.2, canteen.center[2], -58.6 } } do
      local x, y, z = _t1[1], _t1[2], _t1[3]
      I:add({
        x = x,
        y = y,
        z = z,
        r = 1.8,
        label = "ดื่มน้ำเย็น (ฟรี)",
        run = function(_)
        G.player.stamina = 100
        G.audio:drink()
        G.hud:notify("ชื่นใจ! แรงเต็ม 💧")
      end
      })
    end
    local wash = W_.rooms:get("toiletM")
    I:add({ x = wash.center[1], y = wash.center[2], z = wash.center[3], r = 1.3, dy = 1, label = "เปลี่ยนชุด / ล้างหน้า", run = function(_) return G.missions.rings:wardrobe() end })
    local nurse = W_.rooms:get("nurse")
    for _, b in iter(nurse.beds) do
      I:add({
        x = R.index(b.at, 0),
        y = R.index(b.at, 1),
        z = R.index(b.at, 2),
        r = 1.15,
        dy = 1,
        any = true,
        priority = 2,
        label = "นอนบนเตียง (ข้ามไป 8 ชั่วโมง)",
        when = function(_) return not T(G.player.seat) and not ((G.conduct.stars or 0) ~= 0) and not ((G.conduct.busy or 0) ~= 0) and not G.missions.active end,
        run = function(_) return self:sleep(b) end
      })
    end
    local home = W_.spots.home
    local function free(_) return not T(G.player.seat) and not ((G.conduct.stars or 0) ~= 0) and not ((G.conduct.busy or 0) ~= 0) and not G.missions.active end
    local function night(_) return not G.clock.always and ((G.clock.minute or nan) >= 1080 or (G.clock.minute or nan) < 330) end
    I:add({
      x = R.index(home.at, 0),
      y = R.index(home.at, 1),
      z = R.index(home.at, 2),
      r = 1.2,
      dy = 1,
      any = true,
      priority = 2,
      label = "นอนถึงเช้า (เซฟ)",
      when = function(_) return night(nil) and free(nil) end,
      run = function(_) return self:sleep(home, true) end
    })
    I:add({
      x = R.index(home.at, 0),
      y = R.index(home.at, 1),
      z = R.index(home.at, 2),
      r = 1.2,
      dy = 1,
      any = true,
      priority = 2,
      label = "งีบหลับ (2 ชั่วโมง)",
      when = function(_) return not night(nil) and free(nil) end,
      run = function(_) return self:sleep(home, false, 120) end
    })
    I:add({
      x = home.wardrobe[1],
      y = home.wardrobe[2],
      z = home.wardrobe[3],
      r = 0.95,
      dy = 1,
      any = true,
      priority = 2,
      label = "เปลี่ยนชุด",
      when = function(_) return not T(G.player.seat) end,
      run = function(_) return G.missions.rings:wardrobe({ pos = home.wardrobe, h = 0 }) end
    })
    for _, ph in { W_.spots.phra, W_.spots.phra2 } do
      I:add({
        x = ph.front[1],
        y = ph.front[2],
        z = ph.front[3],
        r = 1.9,
        label = "ไหว้พระ",
        when = function(_) return not ((G.conduct.stars or 0) ~= 0) and self.prayed ~= G.clock.day end,
        run = function(_)
        self.prayed = G.clock.day
        local p = G.player
        local _t2 = ph.h
        p.heading = _t2
        p.yaw = _t2
        p.stamina = 100
        G.state.conduct = math.min(100, G.state.conduct + 1)
        G.audio:success()
        G.hud:notify("🙏 ไหว้พระแล้ว ใจสงบขึ้น · ความประพฤติ +1")
      end
      })
    end
    local wc = W_.rooms:get("backwc")
    I:add({
      x = wc.center[1],
      y = wc.center[2],
      z = wc.center[3],
      r = 3.2,
      label = "ขอบ๊วยจอมพลัง",
      when = function(_) return math.abs(G.clock.minute + G.clock.day * 1440 - (self.plumAt or -1000000000)) > 30 and not not T(self:plumFriend()) end,
      run = function(_)
      local n = self:plumFriend()
      self.plumAt = G.clock.minute + G.clock.day * 1440
      G.player.stamina = 100
      G.audio:pickup()
      G.hud:subtitle(n.name, "เอาไปเม็ดนึง บ๊วยจอมพลัง เปรี้ยวจี๊ด แรงมาเลย!", 3)
      G.hud:notify("ได้<b>บ๊วยจอมพลัง</b> แรงเต็ม")
    end
    })
    I:add({
      x = 44.4,
      y = 0,
      z = -9,
      r = 2,
      label = "อ่านป้ายประกาศ",
      run = function(_)
      return G.ui:panel("\n      <div class=\"info-card\">📢 <b>เข้าแถวเคารพธงชาติ</b> ทุกวัน 07:45 น. ที่ลานหน้าเสาธง</div>\n      <div class=\"info-card\">♻️ <b>ธนาคารขยะ 3R</b> นำขวด/ถุงพลาสติกมาแลกเงินได้ ชิ้นละ 2 บาท</div>\n      <div class=\"info-card\">⚽ ชมรมฟุตบอล ซ้อมทุกเย็นหลังเลิกเรียน · 🏀 สนามบาสเปิดช่วงพัก</div>\n      <div class=\"info-card\">🍃 <b>ตามหาใบยางทองคำ</b> 20 ใบ ซ่อนอยู่ทั่วโรงเรียน!</div>\n      <div class=\"info-card\">🚫 ห้ามขับขี่รถจักรยานยนต์เร็วในบริเวณโรงเรียน · ห้ามออกนอกโรงเรียนในเวลาเรียน</div>", { title = "ป้ายประกาศ ม.ป." })
    end
    })
    I:provider(function(_, px, py, pz)
      local p = G.player
      if T(p.seat) then
        return self:seatActions()
      end
      local room = self:roomAt(p.pos)
      local out = {}
      local ph = G.clock:phase()
      local sr = G.clock:subjectRoom()
      local _t3 = if T(room) then room.id == sr else room
      local full = if T(_t3) then R.dyn(room.seats, "every", function(_, s) return s.taken end) else _t3
      if (ph.period or 0) ~= 0 and (sr == "field" or sr == "recycle" or T(full)) and not T(self.attended:has(S(G.clock.day) .. ":" .. S(ph.id))) and G.conduct:inClassPlace(p.pos) then
        table.insert(out, { x = px, y = py, z = pz, r = 5, any = true, priority = 3, label = "เรียนคาบนี้: " .. S(G.clock:subject()), run = function(_) return self:attendClass() end })
      end
      if T(room) and len(room.seats) ~= 0 then
        local best = nil
        local bd = 1.3
        for _, s in iter(room.seats) do
          if T(s.taken) then
            continue
          end
          local d = hypot(s.x - px, s.z - pz)
          if d < bd and math.abs(s.y - py) < 0.6 then
            bd = d
            best = s
          end
        end
        if T(best) then
          table.insert(out, {
            x = best.x,
            y = best.y,
            z = best.z,
            r = 1.3,
            any = true,
            label = if room.type == "canteen" and T(self.food) then "นั่งกิน " .. S(self.food.name) else "นั่ง",
            run = function(_) return self:sit(best, room) end
          })
        end
      end
      if T(self.food) and not (#out ~= 0) then
        table.insert(out, { x = px, y = py, z = pz, r = 5, any = true, priority = -5, label = "กิน " .. S(self.food.name) .. " (ยืนกิน)", run = function(_) return self:eat(false) end })
      end
      return out
    end)
    I:add({
      x = W_.spots.recycle[1],
      y = 0,
      z = W_.spots.recycle[2],
      r = 3,
      label = "ขายขยะรีไซเคิล",
      when = function(_) return (if (G.state.inventory.litter or 0) ~= 0 then G.state.inventory.litter else 0) > 0 end,
      run = function(_)
      local n = if (G.state.inventory.litter or 0) ~= 0 then G.state.inventory.litter else 0
      G.state.inventory.litter = 0
      G.state.money += n * 2
      G.state.stats.litter += n
      G.state.conduct = math.min(100, G.state.conduct + math.min(3, math.ceil(n / 3)))
      G.audio:cash()
      G.hud:notify("♻️ ขายขยะ " .. S(n) .. " ชิ้น ได้ " .. S(fmtMoney(nil, n * 2)) .. " · ความประพฤติดีขึ้น", "money")
      G:emit("recycled", n)
    end
    })
    I:add({
      x = W_.spots.dump.front[1],
      y = 0,
      z = W_.spots.dump.front[2],
      r = 2.6,
      label = "ทิ้งขยะลงกอง",
      when = function(_) return (if (G.state.inventory.litter or 0) ~= 0 then G.state.inventory.litter else 0) > 0 and not G.missions.active end,
      run = function(_)
      local n = if (G.state.inventory.litter or 0) ~= 0 then G.state.inventory.litter else 0
      G.state.inventory.litter = 0
      G.state.stats.litter += n
      G.state.conduct = math.min(100, G.state.conduct + math.min(3, math.ceil(n / 3)))
      G.audio:thud()
      G.hud:notify("🗑️ ทิ้งขยะ " .. S(n) .. " ชิ้น · ความประพฤติดีขึ้น <small>(ที่ธนาคารขยะ 3R ขายได้ชิ้นละ 2 บาท)</small>")
    end
    })
    I:add({
      x = 66.5,
      y = 0,
      z = 80,
      r = 3,
      label = "กลับบ้าน (เซฟ + ข้ามไปวันพรุ่งนี้)",
      when = function(_) return ((G.clock.minute or nan) >= 920 or (G.clock.minute or nan) < 360 or G.clock.weekend) and not G.missions.active end,
      run = function(_) return self:goHome() end
    })
    self.odd = Oddities.new(self.scene)
    self.mage = Sorcerer.new(self.scene)
    self:spawnLitter()
    self:spawnLeaves()
    self:buildFlag()
    self:buildFans()
    G:on("newDay", function(_)
      self:spawnLitter()
      self.attended:clear()
    end)
  end
  Activities.counter = function(self, id)
    return { label = "คุยกับ " .. S(G.npcs:get(id).name), when = function(_) return self:vendorHere(id) end, run = function(_) return G.npcs:talkTo(G.npcs:get(id)) end }
  end
  Activities.shopOf = function(self, n)
    local W_ = G.world
    local function near(_, at) return hypot(n.pos.x - at[1], n.pos.z - at[3]) < 5 end
    local buy = "ซื้อของ"
    if n.type == "seller" then
      return { buy, function(_) return G.arms:shop(n) end }
    end
    if n.def.sells == "ink" then
      return if G.missions.rings:inkOpen() then { "ดูลายสัก", function(_) return G.missions.rings:tattoo() end } else nil
    end
    if T(n.def.sells) then
      return { "ซื้อบ๊วยจอมพลัง", function(_) return self:plumMenu(n) end }
    end
    if T(n.def.market) then
      return { "ซื้อ / ขายของ", function(_) return G.farm:shop(n) end }
    end
    if n.def.spell then
      return if G.missions.active then nil else { self.mage:get_offer(), function(_) return self.mage:touch() end }
    end
    if n.type == "vendor" then
      local st = n.stall
      return if near(nil, st.front) then { buy, function(_)
        return self:foodMenu(st.name, R.map(R.filter(st.items, function(_, it) return (it[2] or nan) > 0 end), function(_, _p4)
          local a, p = _p4[1], _p4[2]
          return { a, p, 25 + p * 0.6 }
        end), n)
      end } else nil
    end
    if n.type == "shopkeeper" then
      return if near(nil, W_.spots.roadShop.counter) then { buy, function(_) return self:foodMenu("ตามสั่งป้าจิ๊บ", ROAD_SHOP, n) end } else nil
    end
    if T(n.def.grocer) then
      local p = G.npcs:get("paa")
      return if p.present and p.state ~= "fall" then { buy, function(_) return self:foodMenu("ร้านชำลุงกับป้า", GROCERY, n) end } else nil
    end
    return nil
  end
  Activities.vendorHere = function(self, id)
    local n = G.npcs:get(id)
    return (if T(n) then n.present else n) and n.state ~= "fall" and n.pos:distanceTo(G.player.pos) < 5
  end
  Activities.plumFriend = function(self) return R.find(G.npcs.list, function(_, n) return n.def.day == "backwc" and n.present and n.state == "sit" and n.pos:distanceTo(G.player.pos) < 5 end) end
  Activities.roomAt = function(self, pos)
    for _, r in iter(R.values(G.world.rooms)) do
      if T(r.bounds) and inRoom(nil, r, pos) then
        return r
      end
    end
    return nil
  end
  Activities.foodMenu = function(self, title, items, from)
    if from == nil then
      from = nil
    end
    G.ui:menu({
      goods = true,
      title = title,
      sub = "เงินของคุณ " .. S(fmtMoney(nil, G.state.money)) .. " · เลือด " .. S(round(G.player.health)) .. "/100",
      items = R.dyn(items, "map", function(_, _p5)
      local name, price, heal = _p5[1], _p5[2], _p5[3]
      return {
        label = name,
        price = price,
        desc = if T(heal) then "❤️ เลือด +" .. S(round(heal)) .. " <small>(นั่งกิน +" .. S(round(heal * SIT_DOWN)) .. ")</small>" else "ของใช้",
        disabled = (G.state.money or nan) < (price or nan),
        onSelect = function(_)
        G.state.money -= price
        G.audio:cash()
        G.state.stats.foodEaten += 1
        if T(heal) then
          self.food = { name = name, heal = heal }
          G.hud:notify("ได้ <b>" .. S(name) .. "</b> แล้ว — หาที่นั่งกิน หรือกด E เพื่อยืนกิน")
        else
          G.hud:notify("ซื้อ " .. S(name) .. " แล้ว")
        end
        G:emit("bought", name, title)
        if T(from) then
          W.setTimeout(nil, function(_)
            if not T(G.ui.modal) and G.player.control and from.present and from.pos:distanceTo(G.player.pos) < 4.5 then
              G.talk:offer(from)
            end
          end, 0)
        end
      end
      }
    end)
    })
  end
  Activities.plumMenu = function(self, n)
    local st = G.state
    local function item(_, _p6)
      local label, price, sec, line = _p6[1], _p6[2], _p6[3], _p6[4]
      return {
        label = label,
        price = price,
        desc = "แรงเต็ม วิ่งไม่เหนื่อย " .. S(sec / 60) .. " นาที",
        disabled = (st.money or nan) < (price or nan),
        onSelect = function(_)
        if (st.money or nan) < (price or nan) then
          return
        end
        st.money -= price
        G.audio:cash()
        G.audio:eat()
        local p = G.player
        p.pep = math.min(600, math.max(0, if (p.pep or 0) ~= 0 then p.pep else 0) + sec)
        p.stamina = 100
        n.talkT = 3
        n:say(line)
        G.hud:subtitle(n.name, line, 2.6)
        G.hud:notify("กิน<b>บ๊วยจอมพลัง</b> วิ่งไม่เหนื่อยอีก " .. S(math.ceil(p.pep / 60)) .. " นาที", "money")
        G:emit("bought", "บ๊วยจอมพลัง", n.name)
      end
      }
    end
    G.ui:menu({ goods = true, title = n.name, sub = "เงินของคุณ " .. S(fmtMoney(nil, st.money)) .. " · แผงบ๊วยหลังห้องน้ำ", items = R.map(PLUMS, item) })
  end
  Activities.coopMenu = function(self)
    local owned = G.state.outfitsOwned
    local items = R.map(COOP, function(_, _p7)
      local n, p, h = _p7[1], _p7[2], _p7[3]
      return { n, p, h }
    end)
    local m = G.ui:menu({
      goods = true,
      title = "สหกรณ์โรงเรียน",
      sub = "เงินของคุณ " .. S(fmtMoney(nil, G.state.money)),
      items = R.join_(true, R.dyn(items, "map", function(_, _p8)
      local name, price, heal = _p8[1], _p8[2], _p8[3]
      return {
        label = name,
        price = price,
        desc = if T(heal) then "❤️ เลือด +" .. S(heal) else "เครื่องเขียน",
        disabled = (G.state.money or nan) < (price or nan),
        onSelect = function(_)
        G.state.money -= price
        G.audio:cash()
        if T(heal) then
          local got = self:heal(heal)
          G.audio:drink()
          G.hud:notify("กิน" .. S(name) .. " " .. (if (got and got ~= 0) then "เลือด <b>+" .. S(got) .. "</b>" else "หรอยดี (เลือดเต็มอยู่แล้ว)"), "money")
        else
          local _t10 = G.state.inventory
          local _t11 = ix(name)
          local _t9 = G.state.inventory[ix(name)]
          local _t13 = G.state.inventory
          local _t14 = ix(name)
          local _t12 = G.state.inventory[ix(name)]
          _t13[_t14] = (if (_t12 or 0) ~= 0 then _t12 else 0) + 1
          G.hud:notify("ได้" .. S(name) .. "แล้ว")
        end
      end
      }
    end), true, R.map(OUTFIT_SHOP, function(_, _p15)
      local id, price, name = _p15[1], _p15[2], _p15[3]
      return R.nul({
        label = (if G.goods then "" else "👕 ") .. S(name),
        price = if R.includes(owned, id) then nil else price,
        right = if R.includes(owned, id) then "มีแล้ว" else nil,
        disabled = R.includes(owned, id) or (G.state.money or nan) < (price or nan),
        desc = "ปลดล็อกชุดใหม่ — เปลี่ยนชุดได้ที่ห้องน้ำอาคารเขียว",
        onSelect = function(_)
        G.state.money -= price
        R.dyn(owned, "push", id)
        G.audio:cash()
        G.hud:notify("ได้" .. S(name) .. "แล้ว")
      end
      }, "price|right")
    end))
    })
  end
  Activities.hand = function(self, f)
    if T(self.food) then
      R.dyn(self.more, "push", f)
    else
      self.food = f
    end
  end
  Activities.heal = function(self, n)
    local p = G.player
    local was = round(p.health)
    p.health = math.min(100, p.health + n)
    return round(p.health) - was
  end
  Activities.eat = function(self, sitting)
    local f = self.food
    if not (f and f ~= "") then
      return
    end
    self.food = nil
    local p = G.player
    local got = self:heal(f.heal * (if sitting then SIT_DOWN else 1))
    p.stamina = 100
    G.audio:eat()
    if sitting then
      p.model:set("eat", true)
      W.setTimeout(nil, function(_) return p.model:set("eat", false) end, 4000)
    end
    G.hud:notify((if sitting then "นั่งกิน" else "กิน") .. " <b>" .. S(f.name) .. "</b> — หรอยจังหู! 😋 " .. (if (got and got ~= 0) then "เลือด <b>+" .. S(got) .. "</b>" else "<small>เลือดเต็มอยู่แล้ว</small>"), "money")
    if len(self.more) ~= 0 and not T(self.food) then
      self.food = R.shift(self.more)
    end
    G:emit("ate", f.name, sitting)
  end
  Activities.sit = function(self, seat, room)
    local p = G.player
    p:sitAt(seat)
    p.room = room
    if room.type == "canteen" and T(self.food) then
      W.setTimeout(nil, function(_) return self:eat(true) end, 400)
    end
    G:emit("sat", seat, room)
  end
  Activities.seatActions = function(self)
    local p = G.player
    local room = p.room
    local clock = G.clock
    local ph = clock:phase()
    if not T(room) then
      return nil
    end
    local out = {}
    local key = S(clock.day) .. ":" .. S(ph.id)
    local sr = clock:subjectRoom()
    local _t16 = if (ph.period or 0) ~= 0 then sr else ph.period
    local isMyClass = if T(_t16) then room.id == sr else _t16
    if T(isMyClass) and not T(self.attended:has(key)) then
      table.insert(out, { x = p.pos.x, y = p.pos.y, z = p.pos.z, r = 3, any = true, priority = 3, label = "เรียนคาบนี้: " .. S(clock:subject()), run = function(_) return self:attendClass() end })
    end
    if room.type == "library" then
      table.insert(out, { x = p.pos.x, y = p.pos.y, z = p.pos.z, r = 3, any = true, label = "อ่านหนังสือ (พักผ่อน 20 นาที)", run = function(_) return self:readBook() end })
    end
    if room.type == "nurse" then
      table.insert(out, { x = p.pos.x, y = p.pos.y, z = p.pos.z, r = 3, any = true, label = "นอนพัก (1 ชั่วโมง)", run = function(_) return self:rest() end })
    end
    table.insert(out, { x = p.pos.x, y = p.pos.y, z = p.pos.z, r = 3, any = true, priority = -2, label = "ลุกขึ้น", run = function(_) return p:stand() end })
    return out
  end
  Activities.attendClass = R.async(function(self)
    local clock = G.clock
    local ph = clock:phase()
    local subj = clock:subject()
    self.attended:add(S(clock.day) .. ":" .. S(ph.id))
    local t = G.npcs:teacherOf(clock:subjectRoom(), subj)
    G.hud:subtitle(if T(t) then t.name else "ครู", "เอาล่ะ เปิดหนังสือวิชา" .. S(subj) .. "... ทำแบบฝึกหัดกันหน่อย", 3)
    G.player.seatLocked = true
    local res = R.await(runQuiz(nil, { subject = subj, count = 3, teacher = if T(t) then t.name else "ครู" }))
    G.player.seatLocked = false
    G.state.grades.attended += 1
    local reward = 5 + res.right * 10
    G.state.money += reward
    G.state.conduct = math.min(100, G.state.conduct + 1)
    G.hud:banner(if res.right == res.total then "เยี่ยมมาก!" else if (res.right or 0) ~= 0 then "ผ่าน" else "ต้องพยายามอีก", "ตอบถูก " .. S(res.right) .. "/" .. S(res.total) .. " · คะแนนเก็บ +" .. S(fmtMoney(nil, reward)), { time = 3 })
    if res.right == res.total then
      G.audio:success()
    else
      G.audio:checkpoint()
    end
    G.hud:fade(true)
    W.setTimeout(nil, function(_)
      if (G.clock.minute or nan) < ph["end"] - 2 then
        G.clock:advance(ph["end"] - 2 - G.clock.minute)
      end
      G.hud:fade(false)
    end, 900)
    G:emit("attended", subj, res)
  end)
  Activities.readBook = function(self)
    G.hud:fade(true)
    W.setTimeout(nil, function(_)
      G.clock:advance(20)
      G.player.stamina = 100
      G.hud:fade(false)
      G.hud:notify("อ่านหนังสือ \"ประวัติเมืองนครศรีธรรมราช\" จบไปหนึ่งบท 📖")
    end, 800)
  end
  Activities.rest = function(self)
    G.hud:fade(true)
    W.setTimeout(nil, function(_)
      self:sleepFor(60)
      G.player.health = 100
      G.player.stamina = 100
      G.hud:fade(false)
    end, 900)
  end
  Activities.sleepFor = function(self, minutes)
    local c = G.clock
    local left = math.fmod(465 - c.minute + 1440, 1440)
    local dow = math.fmod(c.day + (if (c.minute or nan) > 465 then 1 else 0), 7)
    local woken = left > 0 and left <= minutes and dow < 5
    local slept = if woken then left else minutes
    if c.always and c.minute + slept >= (SCHOOL_DAY[2] or nan) then
      c:toMorning()
      return { woken = false, slept = slept }
    end
    c:advance(slept + (if woken then 0.01 else 0))
    if woken then
      local p = G.player
      local x, z = G.world.spots.playerLine[1], G.world.spots.playerLine[2]
      if T(p.seat) then
        p:stand()
      end
      p:spawn(x, 0.03, z, -math.pi / 2)
      G.audio:bell()
      G.hud:subtitle("", "เสียงออดปลุก! 7 โมง 45 แล้ว ได้เวลาเข้าแถว", 4)
      G.hud:notify("🔔 " .. S(c:get_hhmm()) .. " น. วัน" .. S(c:get_dayName()) .. " ถูกปลุกมาเข้าแถวที่ลานหน้าเสาธง")
    end
    return { woken = woken, slept = slept }
  end
  Activities.sleep = function(self, b, till, minutes)
    if till == nil then
      till = false
    end
    if minutes == nil then
      minutes = 480
    end
    local p = G.player
    if self.asleep then
      return
    end
    self.asleep = true
    p.control = false
    p:spawn(b.bed[1], b.bed[2], b.bed[3], b.h)
    p.model:set("fall", true)
    p.down = true
    G.hud:fade(true)
    W.setTimeout(nil, function(_)
      local c = G.clock
      local day = c.day
      if T(c.net) then
        p.model:set("fall", false)
        p.down = false
        p:spawn(R.index(b.at, 0), R.index(b.at, 1), R.index(b.at, 2), b.h + (b.turn or math.pi))
        p.health = 100
        p.stamina = 100
        p.control = true
        self.asleep = false
        G.hud:fade(false)
        G.ui:doSave()
        G.hud:notify("😴 งีบไปแป๊บเดียว เลือดเต็ม แรงเต็ม <small>(เล่นออนไลน์ เวลาเดินพร้อมกันทุกคน)</small>")
        return
      end
      local _t17 = self:sleepFor(if till then math.fmod(390 - c.minute + 1440, 1440) else minutes)
      local woken = _t17.woken
      local slept = _t17.slept
      p.model:set("fall", false)
      p.down = false
      if not woken then
        p:spawn(R.index(b.at, 0), R.index(b.at, 1), R.index(b.at, 2), b.h + (b.turn or math.pi))
      end
      p.health = 100
      p.stamina = 100
      p.control = true
      self.asleep = false
      self.late = false
      G.hud:fade(false)
      if till then
        G.ui:doSave()
        self:morning()
      elseif not woken then
        G.hud:notify("😴 หลับไป " .. S(round((slept or nan) / 60)) .. " ชั่วโมง ตอนนี้ " .. S(c:get_hhmm()) .. " น." .. (if c.day ~= day then " วัน" .. S(c:get_dayName()) else "") .. " · แรงเต็ม เลือดเต็ม")
      end
    end, 1500)
  end
  Activities.morning = function(self)
    local d = G.clock
    if T(d.net) then
      return
    end
    G.hud:banner("วัน" .. S(d:get_dayName()), if d.weekend then "วันหยุด — โรงเรียนเงียบ ๆ ไปเที่ยวหรือทำภารกิจได้" else "เช้าวันใหม่ — เข้าแถว 07:45 น. ที่หน้าเสาธง")
  end
  Activities.nextMorning = function(self)
    local p = G.player
    local c = G.clock
    self.forced = true
    p.control = false
    G.hud:fade(true)
    W.setTimeout(nil, function(_)
      if T(p.seat) then
        p:stand()
      end
      c:toMorning()
      p.health = 100
      p.stamina = 100
      G.ui:doSave()
      G.hud:fade(false)
      p.control = true
      self.forced = false
      G.hud:banner("วัน" .. S(c:get_dayName()), "เช้าวันใหม่ที่ ม.ป. — เพื่อน ๆ มากันครบแล้ว")
    end, 900)
  end
  Activities.goHome = function(self)
    local p = G.player
    local b = G.world.spots.home
    local c = G.clock
    G.hud:fade(true)
    p.control = false
    W.setTimeout(nil, function(_)
      if T(p.seat) then
        p:stand()
      end
      if c.always then
        c:toMorning()
      else
        c:skipTo(if c.weekend and c:get_dow() == 5 then 420 else 410, (c.minute or nan) >= 390)
      end
      p:spawn(R.index(b.at, 0), R.index(b.at, 1), R.index(b.at, 2), b.h + b.turn)
      p.health = 100
      p.stamina = 100
      self.late = false
      G.conduct:clear(false)
      G.ui:doSave()
      G.hud:fade(false)
      p.control = true
      self:morning()
    end, 1200)
  end
  Activities.spawnLitter = function(self)
    for _, l in iter(self.litter) do
      self.scene:remove(l.mesh)
      G.interact:remove(l.item)
    end
    self.litter = {}
    local R_ = rng(nil, 1000 + G.clock.day * 13)
    local geoB = THREE.CylinderGeometry.new(0.05, 0.05, 0.22, 8)
    geoB:rotateZ(math.pi / 2)
    local mats = { litMat(nil, { color = 8377343, transparent = true, opacity = 0.8 }), litMat(nil, { color = 15158332 }), (litMat(nil, { color = 16777215 })) }
    local spots = {}
    do
      local i = 0
      while i < 40 and #spots < 14 do
        local x = R_:range(-75, 105)
        local z = R_:range(-95, 60)
        if (z or nan) > roadZAt(nil, x) - 12 then
          i += 1
          continue
        end
        local g = G.physics:groundAt(x, z, 0.5)
        if (g or nan) > 0.4 then
          i += 1
          continue
        end
        if R.some(G.world.buildings, function(_, b) return math.abs(x - b.x) < b.hx + math.abs(math.sin(b.rot)) * b.hz + 1 and math.abs(z - b.z) < b.hz + 1 + math.abs(math.sin(b.rot)) * b.hx end) then
          i += 1
          continue
        end
        table.insert(spots, { x, g, z })
        i += 1
      end
    end
    R.forEach(spots, function(_, _p18, i)
      local x, y, z = _p18[1], _p18[2], _p18[3]
      local mesh = THREE.Mesh.new(geoB, mats[math.fmod(i, 3) + 1])
      mesh.position:set(x, y + 0.05, z)
      mesh.rotation.y = R_(nil) * 6
      mesh.userData.detail = true
      self.scene:add(mesh)
      local l = { mesh = mesh, x = x, z = z }
      l.item = G.interact:add({
        x = x,
        y = y,
        z = z,
        r = 1.6,
        any = true,
        label = "เก็บขยะ",
        run = function(_)
        self.scene:remove(mesh)
        G.interact:remove(l.item)
        R.splice(self.litter, R.indexOf(self.litter, l), 1)
        G.state.inventory.litter = (if (G.state.inventory.litter or 0) ~= 0 then G.state.inventory.litter else 0) + 1
        G.audio:pickup()
        G.hud:notify("เก็บขยะแล้ว (" .. S(G.state.inventory.litter) .. " ชิ้น) — นำไปขายที่ธนาคารขยะ 3R")
        G:emit("litter", l)
      end
      })
      R.dyn(self.litter, "push", l)
    end)
  end
  Activities.spawnLeaves = function(self)
    local W_ = G.world
    local function roomPos(_, id, dx, dz)
      if dx == nil then
        dx = 0
      end
      if dz == nil then
        dz = 0
      end
      local r = W_.rooms:get(id)
      return if T(r) then { r.center[1] + dx, r.center[2] + 0.9, r.center[3] + dz } else nil
    end
    local spots = R.filter(R.join_(false, roomPos(nil, "music"), false, roomPos(nil, "library", 2, 1), false, roomPos(nil, "computer"), false, roomPos(nil, "lab", -0.6, -2.1), false, roomPos(nil, "director"), false, roomPos(nil, "art"), false, roomPos(nil, "supply"), false, roomPos(nil, "boxing"), false, roomPos(nil, "home-ec"), false, roomPos(nil, "coop"), true, R.map(({ { -51, 20, 0.5 }, { 80.8, 54.6 }, { 76, 64, 0.5 }, { 34, -17.5 }, { -36, -9, 0.5 }, { -15, -61.5, 1.6 }, { 91, 49.5 }, { 49, -86 }, { 60, 90 }, { 301.3, 59.1, 1.4 } }), function(_, _p19)
      local x = _p19[1]
      local z = _p19[2]
      local f = _p19[3]
      if f == nil then
        f = 0
      end
      return { x, add(G.physics:groundAt(x, z, add(add(G.terrain:h(x, z), f), 0.2), 0.05), 0.9), z }
    end)), R.Boolean)
    local shape = THREE.Shape.new()
    shape:moveTo(0, -0.22)
    shape:quadraticCurveTo(0.2, 0, 0, 0.26)
    shape:quadraticCurveTo(-0.2, 0, 0, -0.22)
    local geo = THREE.ExtrudeGeometry.new(shape, { depth = 0.02, bevelEnabled = false })
    local mat = litMat(nil, { color = 16765471, emissive = 9069568, emissiveIntensity = 0.8 })
    local glowMat = THREE.SpriteMaterial.new({ map = T_:glow("255,220,80"), transparent = true, depthWrite = false, blending = THREE.AdditiveBlending, opacity = 0.8 })
    R.forEach(R.slice(spots, 0, 20), function(_, p, i)
      local id = "leaf" .. S(i)
      if R.includes(G.state.collectibles, id) then
        return
      end
      local mesh = THREE.Mesh.new(geo, mat)
      mesh.position:set(p[1], p[2], p[3])
      local glow = THREE.Sprite.new(glowMat)
      glow.scale:set(1.2, 1.2, 1)
      mesh:add(glow)
      mesh.userData.detail = true
      self.scene:add(mesh)
      R.dyn(self.leaves, "push", { id = id, mesh = mesh, p = p })
    end)
  end
  Activities.flagTargetY = function(self)
    local m = G.clock.minute
    if self.flagOverride ~= nil then
      return self.flagOverride
    end
    if (m or nan) >= 475 and (m or nan) < 1080 then
      return 12.2
    end
    return 1.6
  end
  Activities.buildFans = function(self)
    local fans = G.world.fans
    local blade = THREE.BoxGeometry.new(1.1, 0.012, 0.11)
    local g2 = blade:clone()
    g2:rotateY(math.pi * 2 / 3)
    local g3 = blade:clone()
    g3:rotateY(-math.pi * 2 / 3)
    local mergeGeometries = THREE_BGU.mergeGeometries
    local geo = mergeGeometries(nil, { blade, g2, g3 })
    local mesh = THREE.InstancedMesh.new(geo, litMat(nil, { color = 15856113 }), len(fans))
    mesh.frustumCulled = false
    self.fanMesh = mesh
    self.fanAngle = 0
    self.scene:add(mesh)
    self:updateFans(0)
  end
  Activities.updateFans = function(self, dt)
    local fans = G.world.fans
    local m = self.fanMesh
    if not m then
      return
    end
    self.fanAngle += (dt or nan) * 9
    local mat = THREE.Matrix4.new()
    local q = THREE.Quaternion.new()
    local s = THREE.Vector3.new(1, 1, 1)
    local pos = THREE.Vector3.new()
    local cam = G.camera.position
    do
      for i = 0, len(fans) - 1 do
        local f = fans[i + 1]
        local near = (f[1] - cam.x) ^ 2 + (f[3] - cam.z) ^ 2 < 60 * 60
        q:setFromAxisAngle(UPV, if near then self.fanAngle + i else i)
        pos:set(f[1], f[2], f[3])
        mat:compose(pos, q, s)
        m:setMatrixAt(i, mat)
      end
    end
    m.instanceMatrix.needsUpdate = true
  end
  Activities.update = function(self, dt)
    local p = G.player
    do
      for i = len(self.leaves) - 1, 0, -1 do
        local l = self.leaves[i + 1]
        l.mesh.rotation.y += (dt or nan) * 2
        l.mesh.position.y = l.p[2] + math.sin(G.time * 2 + i) * 0.1
        local d = hypot(p.pos.x - l.p[1], p.pos.z - l.p[3])
        if d < 1.1 and math.abs(p.pos.y + 1 - l.p[2]) < 1.4 then
          self.scene:remove(l.mesh)
          R.splice(self.leaves, i, 1)
          R.dyn(G.state.collectibles, "push", l.id)
          local n = len(G.state.collectibles)
          G.state.money += 20
          G.audio:pickup()
          G.audio:cash()
          G.hud:notify("🍃 ใบยางทองคำ " .. S(n) .. "/20 · +฿20", "money")
          if n == 10 then
            R.dyn(G.state.outfitsOwned, "push", "house")
            G.hud:banner("ครึ่งทางแล้ว!", "ปลดล็อกชุดคณะสี (เปลี่ยนชุดที่ห้องน้ำ)")
          end
          if n == 20 then
            R.dyn(G.state.outfitsOwned, "push", "casual")
            G.state.money += 500
            G.hud:banner("นักล่าใบยางทองคำ!", "ครบ 20 ใบ · +฿500 · ปลดล็อกชุดไปรเวท")
          end
          saveGame(nil, G.state)
        end
      end
    end
    if self.flag then
      local ty = self:flagTargetY()
      self.flagY += clamp(nil, ty - self.flagY, -dt * 1.3, (dt or nan) * 1.3)
      self.flag.position.y = self.flagY
      local a = self.flag.geometry.attributes.position
      local b = self.flagBase
      do
        for i = 0, math.ceil(a.count) - 1 do
          local x = b[i * 3 + 1]
          a.array[i * 3 + 3] = math.sin(x * 3 - G.time * 5) * 0.08 * x
        end
      end
      a.needsUpdate = true
      self.flag.rotation.y = -0.6
    end
    self:updateFans(dt)
    self.odd:update(dt)
    self.mage:update(dt)
    if G.clock.over and not self.forced and not self.asleep and p.control and not ((p.down or 0) ~= 0) and not p.dismount and not p.climb and not ((p.roll or 0) ~= 0) and not T(G.ui.modal) and not G.missions.active and not ((G.conduct.busy or 0) ~= 0) and not ((G.conduct.stars or 0) ~= 0) and not T(G.bout.on) then
      self:nextMorning()
    end
    local m = G.clock.minute
    local was = self.lastM or m
    self.lastM = m
    if G.clock.always and (was or nan) < SCHOOL_DAY[2] - 10 and (m or nan) >= SCHOOL_DAY[2] - 10 and (m or nan) < (SCHOOL_DAY[2] or nan) and not G.clock.weekend then
      G.hud:notify("🌇 <b>ใกล้ค่ำแล้ว</b> อีก 10 นาทีจะข้ามวันถัดไป", "", 7)
    end
    if T(G.clock.net) then
      self.late = false
    elseif not G.clock.always and (m or nan) >= (was or nan) and m - was < 5 then
      if (was or nan) < 1320 and (m or nan) >= 1320 then
        G.hud:notify("🌙 สี่ทุ่มแล้ว กลับไปนอนที่บ้านได้ <small>(ให้ลุงอูดที่รถสองแถวหน้าโรงเรียนไปส่ง · ไฟฉายอยู่ในโทรศัพท์)</small>", "", 6)
      end
      if (was or nan) < 120 and (m or nan) >= 120 then
        self.late = true
      end
    elseif m ~= was then
      self.late = false
    end
    if self.late and not self.forced and not self.asleep and p.control and not T(p.vehicle) and not T(G.ui.modal) and not G.missions.active and not ((G.conduct.busy or 0) ~= 0) then
      self.forced = true
      self.late = false
      G.hud:notify("ตีสองแล้ว ง่วงจนหลับ 😴")
      self:goHome()
      W.setTimeout(nil, function(_) self.forced = false end, 5000)
    end
  end
  E.Activities = Activities
  UPV = THREE.Vector3.new(0, 1, 0)
  THREE_BGU = BGU
end
