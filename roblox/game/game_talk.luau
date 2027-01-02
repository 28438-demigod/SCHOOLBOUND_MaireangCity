-- Made from the web game's src/game/talk.js by roblox/tools/build.mjs. Change that file, not this one.
--!nocheck
--!nolint
return function(R, M, W)
local E = M["game/talk"]
local len, ix, T, S, add, iter, nan = R.len, R.ix, R.T, R.S, R.add, R.iter, 0 / 0
local function round(x) return math.floor(x + 0.5) end
local function trunc(x) return x < 0 and math.ceil(x) or math.floor(x) end
local function hypot(a, b) return math.sqrt(a * a + b * b) end
local random = R.random
  local G = M["core/game"].G
  local el = M["core/util"].el
  local BANTER = M["game/banter"].BANTER
  local BANTER_ANY = M["game/banter"].BANTER_ANY
  local FED_UP = M["game/banter"].FED_UP
  local PALS = M["game/banter"].PALS
  local PALS_OWN = M["game/banter"].PALS_OWN
  local PALS_FED_UP = M["game/banter"].PALS_FED_UP
  local PALS_LAST = M["game/banter"].PALS_LAST
  local PALS_SNAP = M["game/banter"].PALS_SNAP
  local SELLERS = M["game/banter"].SELLERS
  local SELLERS_FED_UP = M["game/banter"].SELLERS_FED_UP
  local PUPILS = M["entities/npc"].PUPILS
  local boxes = M["game/bout"].boxes
  local saveGame = M["game/state"].saveGame
  local HARD = R.Set.new({ "spy", "mo", "wia", "mek", "jo", "ta", "kiki", "boss53", "thee", "kaptan23", "toekp", "tle" })
  local function hard(_, n)
    local _t1 = n.type == "athlete" or not not n.def.shooter or HARD:has(n.id)
    return if T(_t1) then _t1 else n.def.day == "petanque" and not n.def.look.female
  end
  local COURSE = 400
  local LESSON = 400
  local TIME = 9
  local function pick(_, a) return a[math.floor(random() * #a) + 1] end
  local function isTeacher(_, n) return R.re("^(ครู|ผอ\\.|รอง ผอ\\.)", ""):test(n.name) end
  E.isTeacher = isTeacher
  local function isPal(_, n) return R.includes(PUPILS, n.type) end
  local function call(_, n) return R.split(n.name, " ")[1] end
  local function self_(_, n) return if R.startsWith(n.name, "ครู") then "ครู" else if R.startsWith(n.name, "รอง") then "รอง" else "ผอ." end
  local Talk = R.class("Talk")
  Talk.constructor = function(self, root)
    self.root = el(nil, "div", "talk hidden")
    root:appendChild(self.root)
    self.n = nil
    self.t = 0
    self.opts = {}
    self.next = nil
    self.told = R.Map.new()
  end
  Talk.offer = function(self, n)
    local pal = isPal(nil, n)
    if n.def.moonwalk then
      self:drop()
      self.n = n
      n.heed = true
      self:show({ { "ขัดสีผิว (เปลี่ยนสีผิว)", function(_)
        self:drop()
        G.activities.odd:skin()
      end }, { "เต้นต่อเลย", function(_) return self:drop() end } })
      return
    end
    if n.def.ferry then
      if G.farm.riding then
        return
      end
      self:drop()
      self.n = n
      n.heed = true
      self:show(R.join_(true, G.farm:rides(n), false, { "แซวขำ ๆ", function(_) return self:teaseSeller(n) end }, false, { "ยังไม่ไป", function(_) return self:drop() end }))
      return
    end
    if T(SELLERS[ix(n.id)]) then
      local shop = G.activities:shopOf(n)
      if n.scripted or G.activities.mage.act then
        return
      end
      self:drop()
      self.n = n
      n.heed = true
      self:show(R.join_(true, if shop then { { shop[1], function(_)
        self:drop()
        shop[2](shop)
      end } } else {}, false, { "แซวขำ ๆ", function(_) return self:teaseSeller(n) end }))
      return
    end
    local hot = (G.conduct.stars or nan) > 0
    if hot and n.id == "eggoat" then
      G.hud:subtitle(n.name, "ครูตามอยู่นี่! หนีให้พ้นก่อน แล้วค่อยมาซ้อมกันนะ", 3)
      n:say("ครูตามอยู่นี่! หนีให้พ้นก่อน แล้วค่อยมาซ้อมกันนะ", 3)
      return
    end
    if (not pal and not isTeacher(nil, n)) or (n.scripted and n ~= G.npcs.follower) then
      return
    end
    self:drop()
    self.n = n
    n.heed = true
    self:show(if pal then self:toPal(n) else R.join_(true, if n.id == "d0" and G.npcs.raid.can then { { "ฟ้องว่ามีคนกินบ๊วยจอมพลัง", function(_) return self:tellOn(n) end } } else {}, true, if hot then {} else { if n == G.npcs.follower then { "ไม่ต้องตามแล้ว", function(_) return self:dismiss(n) end } else { "ตามผมมาหน่อย", function(_) return self:ask(n) end } }, false, { "ด่าครู (ขำ ๆ)", function(_) return self:tease(n) end }))
  end
  Talk.show = function(self, opts)
    self.opts = opts
    self.t = TIME
    local keys = if G.touch then nil else if G.input.lastDevice == "pad" then { "◀", "▶", "▼", "▲", "RB", "LB" } else { "1", "2", "3", "4", "5", "6" }
    self.root.innerHTML = ""
    R.forEach(self.opts, function(_, _p2, i)
      local label = _p2[1]
      local b = el(nil, "div", "t", (if keys then "<kbd>" .. S(keys[ix(i)]) .. "</kbd>" else "") .. S(label))
      b:addEventListener("pointerdown", function(_, e)
        e:preventDefault()
        e:stopPropagation()
        self:choose(i)
      end)
      self.root:appendChild(b)
    end)
    self.bar = el(nil, "div", "left")
    self.root:appendChild(self.bar)
    self.root.classList:remove("hidden")
    W.document.body.classList:add("talking")
    self.left = self.root.offsetLeft
  end
  Talk.toPal = function(self, n)
    local o = {}
    local shop = G.activities:shopOf(n)
    local hot = (G.conduct.stars or nan) > 0
    if shop then
      R.push(o, { shop[1], function(_)
        self:drop()
        shop[2](shop)
      end })
    end
    if not hot and T(G.npcs.bully:has(n)) then
      table.insert(o, { "ช่วยน้อง", function(_) return self:standUp() end })
    end
    if G.npcs.skits:inDrain(n) then
      table.insert(o, { "ช่วยดึงขึ้นมา", function(_) return self:pullUp(n) end })
    end
    table.insert(o, { "แซวขำ ๆ", function(_) return self:teasePal(n) end })
    if not T(G.friends:has(n)) then
      table.insert(o, { "ขอไอจี", function(_) return self:askIg(n) end })
    end
    if not hot and boxes(nil, n) then
      table.insert(o, { "ท้าชกมวย", function(_) return self:challenge(n) end })
    end
    if n.def.guru and not G.state.darkPsy then
      R.unshift(o, { "เรียนจิตวิทยาสายดาร์ก (" .. S(COURSE) .. " บาท)", function(_) return self:course(n) end })
    end
    if n.id == "it" then
      if not G.state.canMend then
        R.unshift(o, { "เรียนวิธีซ่อมรถ (" .. S(LESSON) .. " บาท)", function(_) return self:lesson(n) end })
      end
    elseif G.state.darkPsy and not n.def.guru and n.type ~= "barber" and n.state ~= "drain" and n.gaveDay ~= G.clock.day then
      table.insert(o, { "ไถตัง", function(_) return self:shake(n) end })
    end
    return o
  end
  Talk.hide = function(self)
    self.opts = {}
    self.left = nil
    self.root.classList:add("hidden")
    W.document.body.classList:remove("talking")
  end
  Talk.drop = function(self)
    self:hide()
    self.next = nil
    if T(self.n) then
      self.n.heed = false
      self.n = nil
    end
  end
  Talk.choose = function(self, i)
    local o = self.opts[ix(i)]
    if not T(o) or not T(self:near()) then
      return
    end
    self:hide()
    G.audio:select()
    o[2](o)
  end
  Talk.near = function(self, far)
    if far == nil then
      far = 4.5
    end
    local n = self.n
    local p = G.player
    return not not T(n) and n.present and not T(p.vehicle) and p.control and not T(G.ui.modal) and n.state ~= "fall" and n.state ~= "chase" and hypot(n.pos.x - p.pos.x, n.pos.z - p.pos.z) < (far or nan) and math.abs(n.pos.y - p.pos.y) < 1.8
  end
  Talk.me = function(self, text, sec)
    if sec == nil then
      sec = 2.4
    end
    self.n.talkT = sec + 3
    G.hud:subtitle(G.state.name, text, sec + 0.3)
  end
  Talk.they = function(self, text, sec)
    if sec == nil then
      sec = 3.2
    end
    local n = self.n
    n.talkT = sec
    n:say(text, sec)
    G.hud:subtitle(n.name, text, sec)
    if n.state == "idle" then
      n.model:set("point", true)
      W.setTimeout(nil, function(_) return n.model:set("point", false) end, 900)
    end
  end
  Talk["then"] = function(self, sec, run) self.next = { t = sec, run = run } end
  Talk.pay = function(self, k, n, poor)
    local st = G.state
    if (st.money or nan) >= k then
      st.money -= k
      G.audio:cash()
      return true
    end
    G.audio:fail()
    self:they(poor, 3)
    self["then"](self, 2.2, function(_) return self:offer(n) end)
    return false
  end
  Talk.course = function(self, n)
    self:me("ขอเรียนจิตวิทยาสายดาร์กหน่อย", 1.8)
    self["then"](self, 1.8, function(_)
      if not self:pay(COURSE, n, "สี่ร้อย ไม่มีก็ไม่สอน เห็นม้าย... นี่แหละบทที่หนึ่ง") then
        return
      end
      G.state.darkPsy = true
      saveGame(nil, G.state)
      G.audio:success()
      G.hud:notify("🧠 เรียนจบ <b>จิตวิทยาสายดาร์ก</b> แล้ว <small>ลองไปคุยกับนักเรียนดูสิ</small>", "good", 5)
      self:they("ดี... บทแรก สบตาให้นิ่ง ยืนให้ชิด แล้วเงียบ", 3.2)
      self["then"](self, 3.2, function(_)
        self:they("บทสอง พูดเบา ๆ ว่า \"ขอยืมหน่อยดิ\" แต่ในใจคือไม่คืน", 3.4)
        self["then"](self, 3.4, function(_)
          self:they("จบหลักสูตร แต่จำไว้ ครึ่งนึงเขากลัว อีกครึ่งนึงเขาต่อย", 3.4)
          self["then"](self, 2.6, function(_) return self:drop() end)
        end)
      end)
    end)
  end
  Talk.lesson = function(self, n)
    self:me("อิฐ สอนซ่อมรถหน่อยดิ", 1.8)
    self["then"](self, 1.8, function(_)
      if not self:pay(LESSON, n, "ค่าสอนสี่ร้อยนะ ไปหามาก่อน เดี๋ยวอิฐรอ") then
        return
      end
      G.state.canMend = true
      saveGame(nil, G.state)
      G.audio:success()
      G.hud:notify("🔧 <b>ซ่อมรถเป็นแล้ว!</b> จอดตรงไหนก็ซ่อมเองได้ คันละ 75 บาท", "good", 5)
      self:they("ได้! ดูมืออิฐนะ หมุนตามเข็มแน่น ทวนเข็มหลวม", 3.2)
      self["then"](self, 3.2, function(_)
        self:they("หัวเทียน สายพาน น้ำมันเครื่อง... ถ้าเคาะแล้วดังกุก ๆ แปลว่าหาย", 3.4)
        self["then"](self, 3.4, function(_)
          self:they("เป็นละ! เอาประแจตัวเล็กไปเลย ค่าอะไหล่คันละเจ็ดสิบห้า", 3.4)
          self["then"](self, 2.6, function(_) return self:drop() end)
        end)
      end)
    end)
  end
  Talk.shake = function(self, n)
    self:me(pick(nil, { "ขอยืมตังหน่อยดิ... ไม่คืนนะ", "มีตังเท่าไหร่ แบ่งมาหน่อย", "เอ้า ค่าผ่านทาง จ่ายมา", "วันนี้ได้ค่าขนมมาเท่าไหร่ ไหนดูดิ" }), 1.9)
    self["then"](self, 1.9, function(_)
      local pays = not T(hard(nil, n)) and random() < 0.7
      local at = n.pos
      if pays then
        local k = 50 + math.floor(random() * 76)
        n.gaveDay = G.clock.day
        G.state.money += k
        self:they(pick(nil, { "เอาไปเลย ๆ มีแค่" .. S(k) .. "บาทนี่แหละ", "ค่าน้ำเรานะนั่น... เอาไปเถอะ", "อะ ๆ เอาไป อย่ายืนใกล้ดิ", "เออ ๆ ให้ก็ได้ วันหลังไม่ให้แล้วนะ" }), 2.8)
        self:drop()
        G.audio:cash()
        G.hud:notify("+฿" .. S(k) .. " จาก<b>" .. S(n.name) .. "</b>", "money", 3)
        saveGame(nil, G.state)
      else
        self:drop()
        n:say(pick(nil, { "ไถใครไม่ไถ มาไถเรา!", "อยากได้ตังนัก เอาหมัดไปก่อน!", "ฝันไปเถอะ! มานี่เลย!", "มึงเอาจริงดิ? ได้!" }), 2.4)
        G.hud:subtitle(n.name, n.speech.text, 2.2)
        G.npcs:provoke(n, 0.35)
        G.npcs:rally(n)
      end
      G.conduct:report("extort", at, { victim = n })
    end)
  end
  Talk.pullUp = function(self, n)
    self:me("จับมือไว้ ฮึบ!", 1.4)
    G.npcs.skits:help(n)
    self["then"](self, 1.3, function(_)
      self:they(G.npcs.skits:thanks(n), 2.8)
      self:drop()
    end)
  end
  Talk.standUp = function(self)
    self:me(pick(nil, { "เฮ้ย! ปล่อยน้องเขาไปเดี๋ยวนี้", "แกล้งน้อง ม.1 สนุกหรือ? พอได้แล้ว" }), 1.6)
    self["then"](self, 1.6, function(_)
      self:drop()
      G.npcs.bully:rescue()
    end)
  end
  Talk.tellOn = function(self, n)
    self:me("ครูออยครับ มีคนแอบกินบ๊วยจอมพลังอยู่หลังห้องน้ำข้างโรงยิม", 2.8)
    self["then"](self, 2.8, function(_)
      self:they("ว่าไงนะ! อีกแล้วหรือ! ครูธง ครูปอ ไปด้วยกันเดี๋ยวนี้!", 2.8)
      self["then"](self, 2.2, function(_)
        self:drop()
        G.npcs.raid:start()
      end)
    end)
  end
  Talk.teasePal = function(self, n)
    if n.def.only then
      local joke_ = pick(nil, R.filter(PALS, function(_, b)
        local _t4 = b
        local _t3 = self.told:get(n.id)
        return _t4 ~= (if T(_t3) then _t3 else {})[1]
      end))
      self.told:set(n.id, { joke_ })
      self:me(R.index(joke_, 0), 2.8)
      self["then"](self, 2.8, function(_)
        n.laugh = not n.laugh
        self:they(n.def.only[(if n.laugh then 0 else 1) + 1], 2.4)
        self["then"](self, 1.6, function(_) return self:offer(n) end)
      end)
      return
    end
    if n.def.guru then
      local own_ = R.filter(PALS, function(_, b)
        local _t6 = b
        local _t5 = self.told:get(n.id)
        return _t6 ~= (if T(_t5) then _t5 else {})[1]
      end)
      local joke_ = pick(nil, own_)
      self.told:set(n.id, { joke_ })
      self:me(R.index(joke_, 0), 2.8)
      self["then"](self, 2.8, function(_)
        self:they("ขอบคุณครับ", 2.6)
        self["then"](self, 1.6, function(_) return self:offer(n) end)
      end)
      return
    end
    local _t7 = PALS_OWN[ix(n.id)]
    local _t9 = if T(_t7) then _t7 else {}
    local _t8 = PALS_OWN[ix(n.def.gang)]
    local own = R.join_(true, _t9, true, if T(_t8) then _t8 else {})
    local _t10 = self.told:get(n.id)
    local told = if T(_t10) then _t10 else {}
    local function fresh(_, l) return R.filter(l, function(_, b) return not R.includes(told, b) end) end
    local joke = pick(nil, if #fresh(nil, own) ~= 0 then fresh(nil, own) else if #own > 2 then R.filter(own, function(_, b) return b ~= told[1] end) else fresh(nil, PALS))
    local mine, theirs = joke[1], joke[2]
    self.told:set(n.id, R.slice(R.join_(false, joke, true, told), 0, 6))
    if n.def.temper then
      self:me("ถึกๆๆๆๆๆๆๆๆ", 1.6)
      self["then"](self, 0.7, function(_)
        self:drop()
        n:say(pick(nil, { "ใครถึก! มานี่เลย!", "ว่าไงนะ!! มาดิ!", "พูดอีกทีซิ!!" }), 2)
        G.npcs:provoke(n, 0.35)
      end)
      return
    end
    if G.time - (n.teaseAt or -99) > 60 then
      n.teases = 0
    end
    n.teases += 1
    n.teaseAt = G.time
    self:me(mine, 2.8)
    local touchy = n.def.touchy
    local mad = not (touchy and touchy ~= 0) and (n.teases or nan) > 3
    if (touchy and touchy ~= 0) and (n.teases or nan) >= (touchy or nan) then
      n.teases = 0
      self["then"](self, 1.5, function(_)
        self:drop()
        n:say(pick(nil, PALS_SNAP), 2.2)
        G.hud:subtitle(n.name, n.speech.text, 2)
        G.npcs:provoke(n, 0.35)
      end)
      return
    end
    n.fun = if mad then nil else G.clock.day
    self["then"](self, 2.8, function(_)
      self:they(if mad then pick(nil, PALS_FED_UP) else if n.teases == (touchy or nan) - 1 then pick(nil, PALS_LAST) else theirs, 3.2)
      if not mad then
        self["then"](self, 1.8, function(_) return self:offer(n) end)
        return
      end
      self:drop()
    end)
  end
  Talk.teaseSeller = function(self, n)
    local own = SELLERS[ix(n.id)]
    local _t11 = self.told:get(n.id)
    local told = if T(_t11) then _t11 else {}
    local fresh = R.filter(own, function(_, b) return not R.includes(told, b) end)
    local joke = pick(nil, if #fresh ~= 0 then fresh else R.filter(own, function(_, b) return b ~= told[1] end))
    self.told:set(n.id, if #fresh ~= 0 then R.join_(false, joke, true, told) else { joke })
    if G.time - (n.teaseAt or -99) > 60 then
      n.teases = 0
    end
    n.teases += 1
    n.teaseAt = G.time
    self:me(R.index(joke, 0), 2.8)
    self["then"](self, 2.8, function(_)
      self:they(if (n.teases or nan) > 4 then pick(nil, SELLERS_FED_UP) else R.index(joke, 1), 3.2)
      self["then"](self, 1.8, function(_) return self:offer(n) end)
    end)
  end
  Talk.askIg = function(self, n)
    if T(G.friends.full) then
      G.audio:back()
      G.hud:notify("📷 ไอจีเต็มแล้ว (" .. S(G.friends.most) .. " คน) <small>เปิดมือถือ → ไอจี ซื้อพื้นที่เพิ่ม หรือลบเพื่อนก่อน</small>", "bad", 4)
      self:offer(n)
      return
    end
    self:me(pick(nil, { "ขอไอจีหน่อยดิ", "เล่นไอจีม้าย? ขอหน่อย", "แลกไอจีกันม้าย" }))
    self["then"](self, 2.2, function(_)
      local again = n.igNo == G.clock.day
      local fun = n.def.look.female and n.fun == G.clock.day
      if again or (n.def.look.female and random() < (if fun then 0.2 else 0.7)) then
        n.igNo = G.clock.day
        self:they(pick(nil, if again then { "บอกแล้วไงว่าไม่ให้", "วันนี้ไม่ต้องถามแล้ว ไม่ให้" } else { "ไม่ให้อะ ยังไม่ค่อยรู้จักกันเลย", "ไม่ดีกว่า เราไม่ค่อยเล่นไอจี", "ไว้ก่อนนะ", "ไอจีเราไม่ให้ใครอะ โทษที" }))
        self["then"](self, 1.8, function(_) return self:offer(n) end)
        return
      end
      self:they(if n.def.temper then "เออ เอาไป ทักมาเรื่องดี ๆ ละกัน" else if n.def.pen then "...ได้ แต่ตอบช้านะ" else if fun then pick(nil, { "ฮ่า ๆ คุยหนุกดี อะ เอาไปเลย", "เห็นว่าตลกหรอกนะ ถึงให้", "กวนดีนิ... แอดมาเลย" }) else pick(nil, { "ได้ดิ แอดมาเลย", "เอาไปเลย อย่าลืมกดหัวใจให้ด้วยนะ", "ได้ ๆ มีไรโทรมา", "แอดแล้วอย่ามาส่องอย่างเดียวนะ" }))
      G.friends:add(n)
      self["then"](self, 1.8, function(_) return self:offer(n) end)
    end)
  end
  Talk.challenge = function(self, n)
    self:me(pick(nil, { "ท้าชกมวย ที่ห้องครูปอ กล้าม้าย?", "ไปใส่นวมชกกันสักยกม้าย?" }))
    self["then"](self, 2.3, function(_)
      local no = G.bout:refusal(n)
      self:they(if T(no) then no else G.bout:dare(n))
      if T(no) then
        self:drop()
        return
      end
      self["then"](self, 1.4, function(_)
        return self:show({ { "ขึ้นสังเวียน", function(_)
          self:drop()
          G.bout:accept(n)
        end }, { "หนี", function(_)
          self:me(pick(nil, { "เอ่อ... ลืมว่ามีธุระ ไปก่อนนะ!", "ไว้วันหลังละกัน!" }), 1.6)
          self["then"](self, 1.5, function(_)
            self:they(G.bout:ran())
            self:drop()
          end)
        end } })
      end)
    end)
  end
  Talk.ask = function(self, n)
    if T(n.def.keeps) then
      self:me(S(call(nil, n)) .. "ครับ ตามผมมาหน่อยได้ไหมครับ")
      self["then"](self, 2.2, function(_)
        self:they(pick(nil, { "ไม่ได้หรอก ครูต้องเฝ้าประตู", "ถ้าครูไป แล้วใครจะเฝ้า?", "ครูขยับไม่ได้ เดี๋ยวเด็กแอบเข้า" }))
        self:drop()
      end)
      return
    end
    local me = self_(nil, n)
    local busy = G.clock:inClass() and G.npcs:lessons(G.clock:phase().period).teacher:has(n.id)
    self:me(S(call(nil, n)) .. "ครับ ตามผมมาหน่อยได้ไหมครับ")
    self["then"](self, 2.3, function(_)
      self:they(pick(nil, if T(busy) then { "ได้ แต่แป๊บเดียวนะ " .. me .. "สอนอยู่", "เด็ก ๆ ทำแบบฝึกหัดรอไปก่อนนะ... เอ้า นำไปเลย" } else { "ได้สิ นำไปเลย", "มีอะไรหรือ? ไป ๆ เดี๋ยว" .. me .. "เดินตาม", "เอาสิ " .. me .. "ว่างพอดี", "ไปไหนล่ะ? เดินช้า ๆ หน่อยนะ" }))
      G.npcs:follow(n)
      self:drop()
    end)
  end
  Talk.dismiss = function(self, n)
    self:me("ไม่มีอะไรแล้วครับ ขอบคุณครับ", 1.8)
    self["then"](self, 1.7, function(_)
      self:they(pick(nil, { "จ้า ไปก่อนนะ", "งั้น" .. self_(nil, n) .. "ไปทำงานต่อนะ", "พาเดินซะเมื่อย! ไปละนะ" }))
      self:drop()
      G.npcs:unfollow()
    end)
  end
  Talk.tease = function(self, n)
    local _t12 = BANTER[ix(n.id)]
    local own = if T(_t12) then _t12 else {}
    local _t13 = self.told:get(n.id)
    local told = if T(_t13) then _t13 else {}
    local function fresh(_, l) return R.filter(l, function(_, b) return not R.includes(told, b) end) end
    local joke = pick(nil, if #fresh(nil, own) ~= 0 and (random() < 0.7 or not (#told ~= 0)) then fresh(nil, own) else fresh(nil, BANTER_ANY))
    local mine, theirs = joke[1], joke[2]
    self.told:set(n.id, R.slice(R.join_(false, joke, true, told), 0, 6))
    if G.time - (n.teaseAt or -99) > 60 then
      n.teases = 0
    end
    n.teases += 1
    n.teaseAt = G.time
    self:me(S(call(nil, n)) .. "ครับ " .. S(mine), 3)
    local mad = (n.teases or nan) > (if n.type == "discipline" then 2 else 3)
    self["then"](self, 3, function(_)
      self:they(R.replace((if mad then pick(nil, FED_UP) else theirs), R.re("\\{me\\}", "g"), self_(nil, n)), 3.6)
      if mad then
        G.state.conduct = math.max(0, G.state.conduct - 1)
        G.hud:notify("แซวครูเยอะไปแล้ว <span style=\"color:#ff8a8a\">−1 คะแนนความประพฤติ</span>", "bad", 3)
        G.conduct:checkPoints()
        self:drop()
      else
        self["then"](self, 2, function(_) return self:offer(n) end)
      end
    end)
  end
  Talk.update = function(self, dt)
    if not T(self.n) then
      return
    end
    if not T(self:near(if T(self.next) then 7 else 4.5)) then
      self:drop()
      return
    end
    if T(self.next) then
      self.next.t -= dt
      if (self.next.t or nan) <= 0 then
        local _t14 = self.next
        local run = _t14.run
        self.next = nil
        run(nil)
      end
      return
    end
    if not (len(self.opts) ~= 0) then
      return
    end
    self.t -= dt
    self.n.talkT = math.max(self.n.talkT, 0.3)
    self.bar.style.transform = "scaleX(" .. S(math.max(0, self.t / TIME)) .. ")"
    for _, i in { 0, 1, 2, 3, 4, 5 } do
      if T(G.input:pressed("opt" .. S(i + 1))) then
        self:choose(i)
        return
      end
    end
    if (self.t or nan) <= 0 then
      self:drop()
    end
  end
  E.Talk = Talk
end
