-- Made from the web game's src/ui/menus.js by roblox/tools/build.mjs. Change that file, not this one.
--!nocheck
--!nolint
return function(R, M, W)
local E = M["ui/menus"]
local len, ix, T, S, add, iter, nan = R.len, R.ix, R.T, R.S, R.add, R.iter, 0 / 0
local function round(x) return math.floor(x + 0.5) end
local function trunc(x) return x < 0 and math.ceil(x) or math.floor(x) end
local function hypot(a, b) return math.sqrt(a * a + b * b) end
local random = R.random
  local torch = M["world/nightlights"].torch
  local G = M["core/game"].G
  local el = M["core/util"].el
  local fmtMoney = M["core/util"].fmtMoney
  local fmtTime = M["core/util"].fmtTime
  local DAYS = M["game/clock"].DAYS
  local SCHEDULE = M["game/clock"].SCHEDULE
  local myClass = M["game/clock"].myClass
  local roomOf = M["game/clock"].roomOf
  local subjectOf = M["game/clock"].subjectOf
  local saveGame = M["game/state"].saveGame
  local saveSettings = M["game/state"].saveSettings
  local TREES = M["game/farm"].TREES
  local FISH = M["game/farm"].FISH
  local WEAPONS = M["entities/arms"].WEAPONS
  local CREDITS = M["core/credits"].default
  local pic = M["ui/icons"].pic
  local art = M["ui/icons"].art
  local LICENCES = R.ord({
    ["CC BY 3.0"] = "https://creativecommons.org/licenses/by/3.0/",
    ["CC BY 4.0"] = "https://creativecommons.org/licenses/by/4.0/",
    ["CC0 1.0"] = "https://creativecommons.org/publicdomain/zero/1.0/"
  }, "CC BY 3.0|CC BY 4.0|CC0 1.0")
  local function plain(_, s) return R.replace(R.replace(s, R.re("&", "g"), "&amp;"), R.re("<", "g"), "&lt;") end
  local function link(_, url, s) return "<a href=\"" .. S(url) .. "\" target=\"_blank\" rel=\"noopener\">" .. plain(nil, s) .. "</a>" end
  local UI = R.class("UI")
  UI.constructor = function(self, root)
    self.root = root
    self.modal = nil
    self.layer = el(nil, "div", "modal-layer")
    root:appendChild(self.layer)
    self.onKey = nil
  end
  UI.open = function(self, name, node, onKey, _p1)
    local _t2 = _p1
    if _t2 == nil then
      _t2 = {}
    end
    local pause = _t2.pause
    if pause == nil then
      pause = false
    end
    local lock = _t2.lock
    if lock == nil then
      lock = false
    end
    self:close(true)
    self.modal = name
    self:setPhone(name == "phone")
    self.node = node
    self.onKey = onKey
    self.layer:appendChild(node)
    self.pausedByModal = pause
    if T(pause) then
      G.paused = true
    end
    if not T(lock) then
      G.input:releaseLock()
    end
  end
  UI.close = function(self, silent)
    if silent == nil then
      silent = false
    end
    if not T(self.modal) then
      return
    end
    if self.modal == "phone" then
      self:leaveRadio()
    end
    local cb = self.onClose
    self.onClose = nil
    self.layer.innerHTML = ""
    if T(self.pausedByModal) then
      G.paused = false
    end
    self.modal = nil
    self.node = nil
    self.onKey = nil
    self:setPhone(false)
    if not silent and cb then
      cb(nil)
    end
    if not silent and not G.touch and G.running then
      G.input:requestLock()
    end
    if not silent and G.touch and G.running and G.settings.fullscreen ~= false and T(G.enterFullscreen) then
      G:enterFullscreen()
    end
  end
  UI.setPhone = function(self, on)
    G.input.phone = on
    W.document.body.classList:toggle("phoning", on)
  end
  UI.update = function(self, dt)
    local inp = G.input
    if T(self.modal) and (self.onKey or 0) ~= 0 then
      for _, a in { "up", "down", "confirm", "cancel", "pause", "phone", "map", "interact", "left", "right" } do
        local _t4
        if T(inp.phone) then
          local _t3 = ({ left = "navL", right = "navR" })[a]
          _t4 = if T(_t3) then _t3 else a
        else
          _t4 = a
        end
        local k = _t4
        if T(inp:menuPressed(k)) then
          inp:consume(k)
          self:onKey(a)
          break
        end
      end
      if self.modal == "map" then
        self:drawMap()
      end
      return
    end
    if not G.running or T(G.ui.blockHotkeys) then
      return
    end
    if T(inp:menuPressed("pause")) then
      inp:consume("pause")
      self:openPause()
    elseif T(inp:menuPressed("phone")) then
      inp:consume("phone")
      self:openPhone()
    elseif T(inp:menuPressed("map")) then
      inp:consume("map")
      self:openMap()
    end
  end
  UI.menu = function(self, _p5)
    local title = _p5.title
    local sub = _p5.sub
    if sub == nil then
      sub = ""
    end
    local items = _p5.items
    local onClose = _p5.onClose
    local footer = _p5.footer
    if footer == nil then
      footer = ""
    end
    local name = _p5.name
    if name == nil then
      name = "menu"
    end
    local start = _p5.start
    if start == nil then
      start = 0
    end
    local onFocus = _p5.onFocus
    if onFocus == nil then
      onFocus = nil
    end
    local ok = _p5.ok
    if ok == nil then
      ok = ""
    end
    local goods = _p5.goods
    if goods == nil then
      goods = false
    end
    local render, activate
    local node = el(nil, "div", "menu" .. (if (ok and ok ~= "") then " side" else "") .. (if T(goods) and G.goods then " wares" else ""))
    node:appendChild(el(nil, "div", "mhead", title))
    if sub ~= "" then
      node:appendChild(el(nil, "div", "msub", sub))
    end
    local list = el(nil, "div", "mlist")
    local desc = el(nil, "div", "mdesc")
    node:append(list, desc)
    node:appendChild(el(nil, "div", "mfoot", if T(footer) then footer else if G.touch then "แตะเพื่อเลือก · แตะซ้ำเพื่อยืนยัน" else "<kbd>↑</kbd><kbd>↓</kbd> เลือก · <kbd>Enter</kbd> ยืนยัน · <kbd>Backspace</kbd> ออก"))
    local closeBtn = el(nil, "button", "btn small", "ปิด")
    local okBtn = nil
    if (ok and ok ~= "") then
      okBtn = el(nil, "button", "btn small primary", ok)
      okBtn.onclick = function(_) return activate(nil) end
    else
      closeBtn.style.margin = "6px 16px 12px"
    end
    closeBtn.onclick = function(_)
      G.audio:back()
      self:close()
    end
    if (ok and ok ~= "") then
      local row = el(nil, "div", "mbtns")
      row:append(okBtn, closeBtn)
      node:appendChild(row)
    else
      node:appendChild(closeBtn)
    end
    local sel = start
    local seen = start
    local rows = R.dyn(items, "map", function(_, it, i)
      local r = el(nil, "div", "mitem" .. (if it.disabled then " dis" else ""), (if T(goods) and G.goods then "<goods data-k=\"" .. S(G:goods(it.label)) .. "\"></goods>" else "") .. "<span>" .. S(it.label) .. "</span>" .. (if it.price ~= nil then "<span class=\"price\">" .. (if it.price == 0 then "ฟรี" else fmtMoney(nil, it.price)) .. "</span>" else if (it.right or 0) ~= 0 then "<span class=\"price\">" .. S(it.right) .. "</span>" else ""))
      r.onclick = function(_)
        if sel == i then
          activate(nil)
        else
          sel = i
          render(nil)
          G.audio:click()
        end
      end
      list:appendChild(r)
      return r
    end)
    render = function(_)
      R.forEach(rows, function(_, r, i) return r.classList:toggle("sel", i == sel) end)
      local it = items[ix(sel)]
      desc.innerHTML = if T(it) then art(nil, if T(it.desc) then it.desc else "") else ""
      if T(okBtn) and T(it) then
        okBtn.textContent = if it.disabled then "เงินไม่พอ" else if (it.price or 0) ~= 0 then "ซื้อ " .. S(fmtMoney(nil, it.price)) else ok
        okBtn.classList:toggle("dim", not not it.disabled)
      end
      if T(rows[ix(sel)]) then
        rows[ix(sel)]:scrollIntoView({ block = "nearest" })
      end
      if T(onFocus) and sel ~= seen then
        onFocus(nil, items[ix(sel)])
      end
      seen = sel
    end
    activate = function(_)
      local it = items[ix(sel)]
      if not T(it) or it.disabled then
        G.audio:back()
        return
      end
      G.audio:select()
      local keep = it.onSelect and it:onSelect(it)
      if keep == "refresh" then
        render(nil)
      elseif not keep then
        self:close()
      end
    end
    self.onClose = onClose
    self:open(name, node, function(_, a)
      if a == "up" then
        sel = math.fmod(sel - 1 + len(items), len(items))
        render(nil)
        G.audio:click()
      elseif a == "down" then
        sel = math.fmod(add(sel, 1), len(items))
        render(nil)
        G.audio:click()
      elseif a == "confirm" or a == "interact" then
        activate(nil)
      elseif a == "cancel" or a == "pause" then
        G.audio:back()
        self:close()
      end
    end)
    self.onClose = onClose
    render(nil)
    return { refresh = render, items = items, rows = rows }
  end
  UI.panel = function(self, html, _p6)
    local _t7 = _p6
    if _t7 == nil then
      _t7 = {}
    end
    local title = _t7.title
    if title == nil then
      title = ""
    end
    local buttons = _t7.buttons
    if buttons == nil then
      buttons = { { label = "ตกลง" } }
    end
    local name = _t7.name
    if name == nil then
      name = "panel"
    end
    local pause = _t7.pause
    if pause == nil then
      pause = true
    end
    local onClose = _t7.onClose
    local wrap = el(nil, "div", "screen")
    wrap.style.background = "rgba(0,0,0,.45)"
    local p = el(nil, "div", "panel", (if T(title) then "<h2>" .. S(title) .. "</h2>" else "") .. html)
    local row = el(nil, "div", "row")
    row.style.marginTop = "14px"
    local focus = 0
    local btns = R.dyn(buttons, "map", function(_, b, i)
      local e = el(nil, "button", "btn" .. (if i == 0 then " primary" else ""), b.label)
      e.onclick = function(_)
        G.audio:select()
        local keep = b.onClick and b:onClick()
        if not keep then
          self:close()
        end
      end
      row:appendChild(e)
      return e
    end)
    p:appendChild(row)
    wrap:appendChild(p)
    self.onClose = onClose
    self:open(name, wrap, function(_, a)
      if a == "confirm" or a == "interact" then
        if T(btns[focus + 1]) then
          btns[focus + 1]:click()
        end
      elseif a == "cancel" or a == "pause" then
        self:close()
      elseif a == "right" or a == "down" then
        focus = math.fmod(focus + 1, len(btns))
        btns[focus + 1]:focus()
      elseif a == "left" or a == "up" then
        focus = math.fmod(focus - 1 + len(btns), len(btns))
        btns[focus + 1]:focus()
      end
    end, { pause = pause })
    self.onClose = onClose
    return p
  end
  UI.openPause = function(self)
    local wrap = el(nil, "div", "screen")
    wrap.style.background = "rgba(3,8,24,.78)"
    local p = el(nil, "div", "panel")
    p.innerHTML = "<h2>หยุดเกมชั่วคราว</h2><p style=\"opacity:.8\">" .. S(G.state.name) .. " · " .. S(DAYS[ix(G.clock:get_dow())]) .. " " .. S(G.clock:get_hhmm()) .. " · " .. S(fmtMoney(nil, G.state.money)) .. "</p>"
    local grid = el(nil, "div", "pause-grid")
    local items = R.join_(false, { S(pic(nil, "play", "in")) .. " เล่นต่อ", function(_) return self:close() end }, true, if G.missions.active then { { if G.missions.active.def.training then "✖ เลิกซ้อม" else "✖ ยกเลิกภารกิจ", function(_)
      self:close()
      G.missions:fail("ยกเลิกแล้ว เริ่มใหม่ได้ทุกเมื่อ")
    end } } else {}, false, { "⚙ ตั้งค่า", function(_) return self:openSettings(function(_) return self:openPause() end) end }, false, { "🎮 วิธีเล่น", function(_) return self:openHelp(function(_) return self:openPause() end) end }, false, { "💾 เซฟเกม", function(_) self:doSave() end }, false, { "🏫 เกี่ยวกับโรงเรียน", function(_) return self:openAbout(function(_) return self:openPause() end) end }, true, if G.more then G:more(function(_) return self:openPause() end) else {}, false, { "🏠 กลับหน้าหลัก", function(_)
      self:doSave()
      W.location:reload()
    end })
    local btns = R.map(items, function(_, _p8, i)
      local label, fn = _p8[1], _p8[2]
      local b = el(nil, "button", "btn" .. (if i == 0 then " primary" else ""), label)
      b.onclick = function(_)
        G.audio:select()
        fn(nil)
      end
      grid:appendChild(b)
      return b
    end)
    p:appendChild(grid)
    wrap:appendChild(p)
    local f = 0
    self:open("pause", wrap, function(_, a)
      if a == "pause" or a == "cancel" then
        self:close()
      elseif a == "down" or a == "right" then
        f = math.fmod(f + 1, len(btns))
        btns[f + 1]:focus()
      elseif a == "up" or a == "left" then
        f = math.fmod(f - 1 + len(btns), len(btns))
        btns[f + 1]:focus()
      elseif a == "confirm" then
        btns[f + 1]:click()
      end
    end, { pause = true })
    W.setTimeout(nil, function(_) return btns[1]:focus() end, 30)
  end
  UI.doSave = function(self)
    local p = G.player
    if not T(p.vehicle) and p.onGround and not G.missions.active then
      G.state.pos = { p.pos.x, p.pos.y, p.pos.z, p.yaw }
    end
    G.state.minute = G.clock.minute
    G.state.day = G.clock.day
    G.state.health = p.health
    local ok = saveGame(nil, G.state)
    G.hud:notify(if ok then "💾 เซฟเกมแล้ว" else "เซฟไม่สำเร็จ (พื้นที่เบราว์เซอร์เต็ม?)", if ok then "money" else "bad")
  end
  UI.openSettings = function(self, back)
    local apply
    local s = G.settings
    local net = not not (T(G.clock) and T(G.clock.net))
    local html = "\n      <div class=\"slider-row\">ความไวเมาส์/การหมุน <input type=\"range\" min=\"0.3\" max=\"2.5\" step=\"0.05\" id=\"st-sens\" value=\"" .. S(s.sensitivity) .. "\"></div>\n      <div class=\"slider-row\">มุมกล้องกว้าง (FOV) <input type=\"range\" min=\"60\" max=\"95\" step=\"1\" id=\"st-fov\" value=\"" .. S(s.fov) .. "\"></div>\n      <div class=\"slider-row\">เสียงรวม <input type=\"range\" min=\"0\" max=\"1\" step=\"0.05\" id=\"st-vol\" value=\"" .. S(s.volume) .. "\"></div>\n      <div class=\"slider-row\">เพลง <input type=\"range\" min=\"0\" max=\"1\" step=\"0.05\" id=\"st-mus\" value=\"" .. S(s.music) .. "\"></div>\n      " .. (if net then "<div class=\"field\"><label>🌐 ออนไลน์ทุกคนใช้เวลาและอากาศเดียวกัน ปรับความเร็วเวลาหรือกลางวันตลอดไม่ได้</label></div>" else "<div class=\"slider-row\">ความเร็วเวลา <input type=\"range\" min=\"0.25\" max=\"2\" step=\"0.25\" id=\"st-time\" value=\"" .. S(s.timeScale) .. "\"> <span id=\"st-time-l\"></span></div>") .. "\n      <div class=\"field\"><label>คุณภาพกราฟิก</label><div class=\"choices\" id=\"st-q\">\n        " .. S(R.dyn(R.dyn((if T(G.tiers) then G.tiers else { "auto", "low", "medium", "high" }), "map", function(_, q)
      return "<button class=\"choice" .. (if s.quality == q then " on" else "") .. "\" data-q=\"" .. S(q) .. "\">" .. S(({ auto = "อัตโนมัติ", lowest = "ต่ำมาก (ลื่นสุด)", low = "ต่ำ (ลื่น)", medium = "กลาง", high = "สูง" })[ix(q)]) .. "</button>"
    end), "join", "")) .. "\n      </div></div>\n      " .. (if T(G.sights) then "<div class=\"field\"><label>ระยะมองเห็น (ตึก ต้นไม้ รถ คน เท่ากันทุกระดับกราฟิก)</label><div class=\"choices\" id=\"st-far\">" .. S(R.dyn(R.dyn(G.sights, "map", function(_, q)
      return "<button class=\"choice" .. (if (if T(s.sight) then s.sight else "normal") == q then " on" else "") .. "\" data-q=\"" .. S(q) .. "\">" .. S(({ near = "ใกล้ (ลื่นสุด)", normal = "ปกติ", far = "ไกล", most = "ไกลสุด" })[ix(q)]) .. "</button>"
    end), "join", "")) .. "</div></div>" else "") .. "\n      <div class=\"row\">" .. (if net then "" else "<label><input type=\"checkbox\" id=\"st-day\" " .. (if T(s.alwaysDay) then "checked" else "") .. "> กลางวันตลอด (Always Day)</label>") .. "\n      <label><input type=\"checkbox\" id=\"st-inv\" " .. (if T(s.invertY) then "checked" else "") .. "> กลับแกน Y</label>\n      <label><input type=\"checkbox\" id=\"st-bob\" " .. (if T(s.headBob) then "checked" else "") .. "> กล้องโยกตอนเดิน</label>\n      </div>"
    local p = self:panel(html, {
      title = "ตั้งค่า",
      name = "settings",
      buttons = { {
      label = "บันทึก",
      onClick = function(_)
      apply(nil)
      saveSettings(nil, s)
      if back then
        back(nil)
        return true
      end
    end
    } }
    })
    local function _36_(_, id) return p:querySelector("#" .. id) end
    local tl = _36_(nil, "st-time-l")
    local function upd(_) tl.textContent = "1 นาทีในเกม = " .. R.toFixed((1 / R.num(_36_(nil, "st-time").value)), 1) .. " วินาที" end
    if not net then
      _36_(nil, "st-time").oninput = upd
      upd(nil)
    end
    for _, g in { "#st-q", "#st-far" } do
      R.forEach(p:querySelectorAll(g .. " .choice"), function(_, b)
        b.onclick = function(_)
          R.forEach(p:querySelectorAll(g .. " .choice"), function(_, x) return x.classList:remove("on") end)
          b.classList:add("on")
        end
      end)
    end
    apply = function(_)
      s.sensitivity = R.num(_36_(nil, "st-sens").value)
      s.fov = R.num(_36_(nil, "st-fov").value)
      s.volume = R.num(_36_(nil, "st-vol").value)
      s.music = R.num(_36_(nil, "st-mus").value)
      if not net then
        s.timeScale = R.num(_36_(nil, "st-time").value)
        if T(_36_(nil, "st-day").checked) and not T(s.alwaysDay) and G.running then
          G.hud:notify("☀️ กลางวันตลอด: มีเพื่อน ๆ อยู่เต็มโรงเรียนทั้งวันทุกวัน")
        end
        s.alwaysDay = _36_(nil, "st-day").checked
      end
      s.invertY = _36_(nil, "st-inv").checked
      s.headBob = _36_(nil, "st-bob").checked
      if T(_36_(nil, "st-fs")) then
        s.fullscreen = _36_(nil, "st-fs").checked
      end
      local q = p:querySelector("#st-q .choice.on")
      if T(q) then
        s.quality = q.dataset.q
      end
      local w = p:querySelector("#st-far .choice.on")
      if T(w) then
        s.sight = w.dataset.q
      end
      G:applySettings()
    end
  end
  UI.openHelp = function(self, back)
    local touch = G.touch
    local html = if touch then "\n      <div class=\"keys-table\">\n      🕹️ <b>จอยซ้าย</b> เดิน · <b>ลากจอขวา</b> หันกล้อง<br>\n      <b>วิ่ง</b> กดครั้งเดียววิ่งตลอด ปล่อยจอยก็ยังอยู่โหมดวิ่ง กดซ้ำเพื่อเดิน (หยุดยืน นั่ง หรือขี่รถ แรงจะฟื้น) · <b>กระโดด</b> (กดใส่กำแพง/รั้วเพื่อปีนข้าม) · <b>ย่อ</b><br>\n      <b>E</b> ปุ่มกลางขวา = คุย/ซื้อ/นั่ง/ใช้ของ (ขึ้นตามสถานการณ์)<br>\n      <b>รถ</b> ขึ้น/ลงรถ (ขับด้วยปุ่ม ◀ ▶ ซ้าย, <b>เร่ง</b> <b>เบรก</b> ขวา เบรกค้าง = ถอย <b>เบรกมือ</b> ติดกับเบรก กดค้างตอนเลี้ยว = ดริฟต์ หันกล้องไปทางอื่นแล้วกด 🎥 เพื่อมองข้างหน้า) · <b>👊 ต่อย</b> กดต่อเนื่อง = ต่อย-ต่อย-เตะ (คนล้มอยู่ = กระทืบ, ใกล้บอล = เตะบอล) · <b>👁</b> สลับมุมกล้อง<br>\n      <b>" .. S(pic(nil, "fist", "in")) .. " อาวุธ</b> มุมขวาบน เปิดวงล้อ แตะเลือกหมัดหรืออาวุธที่มี (หนังสติ๊ก: กด <b>ยิง</b> ค้างแล้วปล่อย ค้างนานยิ่งแรง · ฉับโผงกับปืนหักคอ: กดทีเดียว)<br>\n      <b>" .. S(pic(nil, "phone", "in")) .. "</b> โทรศัพท์ · <b>" .. S(pic(nil, "map", "in")) .. "</b> หรือแตะมินิแมป = แผนที่ · <b>" .. S(pic(nil, "pause", "in")) .. "</b> หยุดเกม</div>" else "\n      <div class=\"keys-table\">\n      <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> เดิน · <kbd>Shift</kbd> วิ่งเร็ว · <kbd>Space</kbd> กระโดด / ปีนข้าม / เบรกมือ (กดค้างตอนเลี้ยว = ดริฟต์) · <kbd>C</kbd> ย่อตัว<br>\n      <kbd>เมาส์</kbd> หันกล้อง · <kbd>คลิกซ้าย</kbd>/<kbd>R</kbd> ต่อย (ต่อย-ต่อย-เตะ คนล้มอยู่ = กระทืบ) / เตะบอล · <kbd>E</kbd> คุย/ซื้อ/นั่ง/ใช้ของ<br>\n      <kbd>F</kbd> ขึ้น/ลงรถ · <kbd>H</kbd> บีบแตร · <kbd>V</kbd> สลับบุคคลที่ 1/3 · <kbd>B</kbd> มองข้างหน้าตอนขับรถ · <kbd>ล้อเมาส์</kbd> ระยะกล้อง<br>\n      <kbd>T</kbd> โทรศัพท์ · <kbd>M</kbd> แผนที่ · <kbd>L</kbd> ไฟฉาย · <kbd>Esc</kbd> หยุดเกม · <kbd>Q</kbd> ข้ามบทพูด · <kbd>1</kbd>–<kbd>4</kbd> เลือกคำพูด · <kbd>X</kbd> ค้าง = วงล้ออาวุธ (หนังสติ๊ก: กดโจมตีค้างแล้วปล่อย ค้างนานยิ่งแรง · ฉับโผงกับปืนหักคอ: กดทีเดียว)<br>\n      รองรับจอยเกม (Gamepad) ด้วย</div>"
    self:panel(html .. "\n      <h3>เป้าหมาย</h3>\n      <p>ใช้ชีวิตเป็นนักเรียน ม.4/1 ที่ <b>โรงเรียนไม้เรียงประชาสรรค์</b> — เข้าแถว เข้าเรียน กินข้าว ทำภารกิจ หาเงิน และสะสม <b>ใบยางทองคำ</b> 20 ใบ</p>\n      <p>⭐ <b>ระดับความผิด</b>: ได้ดาวเมื่อครูเห็นคุณ<b>ทำร้ายคน ขับรถชนคน แย่งรถ หรือขับเร็วทั้งที่โดนเตือนแล้ว</b> (โดดเรียนโดนดุอย่างเดียว ไม่มีดาว)<br>ครูจะไล่ตามมาตีจนเลือดหมดถึงจะโดนจับ — สู้กลับ หลบไม้ หรือวิ่งหนีให้พ้นสายตาจนดาวหาย<br><b>1 ดาว</b>: ครูไม่รู้ว่าเราอยู่ไหน แต่ใครเห็นเราจะวิ่งมาจับ (บนแผนที่เล็กเห็นว่าครูมองไปทางไหน) · <b>2 ดาว</b>: ครูหมดสภาพ 2 คนขึ้นไป ครูบอกต่อกัน ออกตามหาเป็นวงกว้างขึ้นเรื่อย ๆ และมากันหลายคน · <b>3 ดาว</b>: ครูหมดสภาพ 5 คนขึ้นไป ครูรู้ที่อยู่เราตลอด<br>ครูหมดสภาพ 70% ขึ้นไปในวันเดียว = 4 ดาว ซ้อน้ำยกตำรวจมา · ล้มซ้อน้ำได้ = 5 ดาว เสี่ยหนูพาทหารถือปืน หน่วยจู่โจม และเฮลิคอปเตอร์มา (หลบหลังกำแพง หรือขับรถหนี)<br>ต่อยชาวบ้านให้ชาวบ้านคนอื่นเห็น ตำรวจจะมาตั้งแต่ดาวแรก · ระหว่างติดดาวยังคุยและซื้อของได้ แต่รับภารกิจไม่ได้</p>\n      <p>💸 <b>ค่าปรับ</b>: โดนจับครั้งแรกของวันเสีย 100 บาท ครั้งต่อไปเพิ่มทีละ 100 ขึ้นวันใหม่เริ่มนับใหม่ · หมดสติเพราะเรื่องอื่นเสีย 100 บาท<br>💵 <b>เงินตก</b>: คนที่หมดสภาพเพราะเราทำเงินตกไว้ เดินไปเก็บได้</p>\n      <p>📷 <b>ไอจี</b>: มีเพื่อนได้ 10 คน โทรถามได้ว่าอยู่ไหน หรือท้าชกมวย · กดค้างที่ชื่อเพื่อตั้งเป็นรายการโปรด หรือลบเพื่อน</p>\n      <p>🍛 <b>เลือด</b>: ค่อย ๆ ฟื้นเองถึง 70 ที่เหลือต้องกินอาหาร (โรงอาหาร สหกรณ์ ร้านป้าจิ๊บ) นั่งกินได้เลือดเยอะกว่ายืนกิน<br>📞 ไม่อยากเดินไปซื้อก็โทรสั่ง: โทรศัพท์ → <b>โทร</b> → ป้าจิ๊บ แล้วรอรับข้าวที่ไหนก็ได้</p>\n      <p>😏 <b>แซว</b>: บางคนใจเย็น บางคนทนได้ไม่กี่ครั้ง ถ้าเขาเตือนแล้วยังแซวต่อ ระวังโดนวิ่งไล่</p>\n      <p>🚗 <b>รถของตัวเอง</b>: ซื้อในแอป <b>รถ</b> บนโทรศัพท์ แล้วกดเรียกให้มาจอดข้าง ๆ ได้ทุกที่ที่มีที่จอด</p>\n      <p>🔧 <b>แต่งรถ</b>: ขับรถของตัวเองไปหาอิฐ การช่าง 6/3 ที่แปลงเกษตร เปลี่ยนสี แต่งเครื่อง เปลี่ยนแม็ก โหลดต่ำ ติดลาย แต่งท่อได้ · จ่าย 400 บาทให้อิฐสอนซ่อม แล้วซ่อมรถเองที่ไหนก็ได้ ครั้งละ 75 บาท (ลงมายืนข้างรถ)</p>\n      <p>🏠 <b>บ้านของเรา</b>: อยู่ไกลออกไปกลางสวน เลยตลาดทานพอไปตามถนน ขับรถไปเองไม่ได้ ต้องให้<b>ลุงอูด</b>ไปส่ง คุยกับลุงข้างรถสองแถวหน้าโรงเรียนหรือที่ตลาดทานพอ ไปส่งฟรี ตอนกลางคืนนอนบนเตียงถึงเช้าได้ เซฟเกมให้ด้วย ดูรูปบ้านในแผนที่ ในบ้านเปลี่ยนได้เฉพาะชุดที่มีแล้ว ชุดใหม่ซื้อที่ห้องน้ำอาคารเขียว ถ้าไม่นอน ตีสองก็หลับเอง<br>🔦 กลางคืนมืดตรงไหน เปิด <b>ไฟฉาย</b> ในโทรศัพท์</p>\n      <p>🎣 <b>ที่บ้าน</b>: มีบ่อตกปลาใหญ่ข้างแปลงปลูก ปลูกทุเรียน มังคุด เงาะได้ 9 แปลง เลี้ยงไก่ไข่ได้ 4 คอกหลังบ้าน ข้างบ้านมีเตาย่าง ต้นไม้กับไก่โตต่อแม้ไม่ได้เล่น · <b>ไก่มีกรอบเหลืองกับเครื่องหมาย !</b> = หิว · <b>ไก่ตัวเหลือง</b> = เก็บไข่ได้ · <b>ผลไม้มีกรอบเหลือง</b> = สุกแล้ว<br>🛒 <b>ตลาดทานพอ</b>: ซื้อเหยื่อ เมล็ด ปุ๋ย ไก่ไข่ อาหารไก่ และขายปลา ไข่ ทุเรียน เงาะ มังคุด ไปกับลุงอูดก็ได้ หรือขับรถไปเองตามถนน 1 กม. (ดูแผนที่ กดซูมออก)<br>🎒 ของที่มีทั้งหมดดูได้ในโทรศัพท์ → <b>กระเป๋า</b></p>\n      <p>🕐 เวลาในเกมเดินตลอด: 07:45 เข้าแถว · 08:20 เริ่มคาบ 1 · 11:50 พักเที่ยง · 15:20 เลิกเรียน</p>", {
      title = "วิธีเล่น",
      name = "help",
      buttons = { {
      label = "เข้าใจแล้ว",
      onClick = function(_)
      if back then
        back(nil)
        return true
      end
    end
    } }
    })
  end
  UI.openAbout = function(self, back)
    self:panel("\n      <div class=\"info-card\"><b>โรงเรียนไม้เรียงประชาสรรค์</b> (ม.ป.) ต.ไม้เรียง อ.ฉวาง จ.นครศรีธรรมราช<br>\n      สังกัดองค์การบริหารส่วนจังหวัดนครศรีธรรมราช · ก่อตั้ง พ.ศ. 2537 (สาขา ร.ร.ฉวางรัชดาภิเษก) ตั้งเป็นโรงเรียน 14 ม.ค. 2542<br>\n      สีประจำโรงเรียน <b style=\"color:#4a7bff\">น้ำเงิน</b>–<b style=\"color:#ffd21f\">เหลือง</b> · ต้นไม้ประจำโรงเรียน พญาสัตบรรณ<br>\n      คติพจน์ \"รักสถาบัน ยึดมั่นคุณธรรม นำวิชาการ ประสานชุมชน\"</div>\n      <p style=\"font-size:13px;opacity:.8\">ผังโรงเรียนในเกมจำลองจากภาพถ่ายดาวเทียมและภาพกิจกรรมบนเว็บไซต์โรงเรียน บางอาคาร/ห้องเป็นการอนุมาน\n      ตัวละครทุกคนในเกมเป็นตัวละครสมมติ ไม่ได้อ้างอิงบุคคลจริง</p>\n      <p style=\"font-size:13px;opacity:.8\">SCHOOLBOUND: MAIREANG CITY — เวอร์ชันเบต้า 0.1 · สร้างด้วย Three.js · ภาพและเพลงสร้างขึ้นด้วยโค้ดทั้งหมด ส่วนเสียงเอฟเฟกต์มาจากเสียงที่เจ้าของแจกให้ใช้ฟรีบนอินเตอร์เน็ต</p>\n      <details class=\"credits\"><summary>ที่มาของเสียงเอฟเฟกต์</summary>\n      <p>ทุกเสียงผ่านการตัด ปรับความดัง ซ้อนกัน หรือทำให้เล่นวน จึงไม่เหมือนต้นฉบับ รายละเอียดของแต่ละไฟล์อยู่ใน assets/sounds/CREDITS.txt</p>\n      <ul>" .. S(R.dyn(R.dyn(CREDITS, "map", function(_, _p9)
      local t, lic, url = _p9[1], _p9[2], _p9[3]
      return "<li>" .. link(nil, url, t) .. " · " .. S(if T(LICENCES[ix(lic)]) then link(nil, LICENCES[ix(lic)], lic) else lic) .. "</li>"
    end), "join", "")) .. "</ul></details>", {
      title = "เกี่ยวกับ",
      name = "about",
      buttons = { {
      label = "ปิด",
      onClick = function(_)
      if back then
        back(nil)
        return true
      end
    end
    } }
    })
  end
  UI.openMap = function(self)
    local wrap = el(nil, "div", "bigmap")
    local cv = W.document:createElement("canvas")
    local dpr = math.min(2, if T(W.devicePixelRatio) then W.devicePixelRatio else 1)
    cv.width = math.floor(W.innerWidth * 0.96 * dpr)
    cv.height = math.floor(W.innerHeight * 0.92 * dpr)
    cv.style.width = S(math.floor(W.innerWidth * 0.96)) .. "px"
    wrap:appendChild(cv)
    local legend = el(nil, "div", "legend", "<b>แผนที่ ม.ป.</b><br><span style=\"color:#ffd21f\">●</span> เป้าหมายภารกิจ · <span style=\"color:#c86bff\">▼</span> จุดหมาย<br>\n      <span style=\"color:#5a96ff\">●</span> ครู · <span style=\"color:#ff3b3b\">●</span> ครูที่ตามจับ<br>" .. (if G.touch then "แตะ" else "คลิก") .. "บนแผนที่เพื่อปักหมุดจุดหมาย")
    local close = el(nil, "button", "btn small close", "ปิด ✕")
    close.onclick = function(_) return self:close() end
    local at = R.yes(if T(G.player.vehicle) then G.player.vehicle.pos else G.player.pos, G.hud.objTarget, G.hud.waypoint)
    G.hud.mapFar = R.some(at, function(_, q) return math.abs(q.x) > 110 or math.abs(q.z) > 98 end)
    G.hud.mapWay = R.some(at, function(_, q) return q.x > 452 or q.z < -290 end)
    local zoom = el(nil, "button", "btn small zoom")
    local function zl(_) zoom.innerHTML = art(nil, if G.hud.mapWay then "🔍 ในโรงเรียน" else if G.hud.mapFar then "🔍 ทั้งหมด" else "🔍 ดูรอบ ๆ") end
    zoom.onclick = function(_)
      local H = G.hud
      if H.mapWay then
        H.mapWay = false
        H.mapFar = false
      elseif H.mapFar then
        H.mapWay = true
      else
        H.mapFar = true
      end
      zl(nil)
      G.audio:click()
    end
    zl(nil)
    wrap:append(legend, zoom, close)
    cv:addEventListener("click", function(_, e)
      local r = cv:getBoundingClientRect()
      local sx = (e.clientX - r.left) * cv.width / r.width
      local sy = (e.clientY - r.top) * cv.height / r.height
      local w = G.hud:bigMapToWorld(sx, sy)
      local wp = G.hud.waypoint
      if wp and hypot(wp.x - w.x, wp.z - w.z) < 12 then
        G.hud.waypoint = nil
        G.audio:back()
      else
        G.hud.waypoint = { x = w.x, z = w.z, y = 0 }
        G.audio:select()
      end
      G.hud.routeT = 0
    end)
    self.mapCv = cv
    self:open("map", wrap, function(_, a)
      if a == "map" or a == "cancel" or a == "pause" then
        self:close()
      end
    end)
  end
  UI.drawMap = function(self)
    if T(self.mapCv) then
      G.hud:drawBigMap(self.mapCv)
    end
  end
  UI.bagRows = function(self, again)
    local s = G.state
    local a = G.farm:get_acre()
    local A = G.activities
    local rows = {}
    local function row(_, ico, name, n, unit, use)
      if (n or nan) > 0 then
        table.insert(rows, { html = ico .. " <b>" .. S(name) .. "</b> × " .. S(n) .. " " .. unit .. "<br><small>" .. use .. "</small>" })
      end
    end
    for _, f in R.join_(false, A.food, true, A.more) do
      if (f and f ~= "") then
        R.push(rows, R.nul({
          html = "🍱 <b>" .. S(f.name) .. "</b><br><small>" .. (if f == A.food then "อยู่ในมือ · กดตรงนี้เพื่อกิน" else "กินได้เมื่อหมดอันที่ถือ") .. " · เลือด +" .. S(f.heal) .. "</small>",
          onClick = if f == A.food then function(_)
          A:eat(false)
          again(nil)
        end else nil
        }, "onClick"))
      end
    end
    row(nil, "🪱", "เหยื่อตกปลา", a.bait, "ตัว", "ใช้ตกปลาที่บ่อข้างบ้าน")
    row(nil, "🧪", "ปุ๋ย", a.fert, "ถุง", "ใส่ต้นไม้ที่บ้าน ออกผลเร็วขึ้นเท่าตัว")
    row(nil, "🐔", "แม่ไก่ไข่", a.hens, "ตัว", "ยังไม่ได้ปล่อย เอาไปใส่คอกที่บ้าน")
    row(nil, "🌾", "อาหารไก่", a.feed, "ถุง", "ให้ไก่ในคอก แล้วไก่จะออกไข่")
    for _, t in TREES do
      local _t11 = "เมล็ด" .. S(t.name)
      local _t10 = a.seeds[ix(t.id)]
      row(nil, "🌱", _t11, if (_t10 or 0) ~= 0 then _t10 else 0, "เมล็ด", "ปลูกที่แปลงข้างบ้าน")
    end
    for _, t in TREES do
      local _t13 = t.name
      local _t12 = R.index(a.fruit, t.id)
      row(nil, "🧺", _t13, if T(_t12) then _t12 else 0, "ลูก", "ขายร้านรับซื้อผลไม้ที่ตลาดทานพอ ลูกละ " .. S(fmtMoney(nil, t.pays)))
    end
    for _, f in FISH do
      local _t15 = f.name
      local _t14 = a.fish[ix(f.id)]
      row(nil, "🐟", _t15, if (_t14 or 0) ~= 0 then _t14 else 0, "ตัว", "ย่างกินที่บ้าน หรือขายที่ตลาดทานพอ ตัวละ " .. S(fmtMoney(nil, f.pays)))
    end
    row(nil, "🥚", "ไข่ไก่", a.eggs, "ฟอง", "ปิ้งกินที่บ้าน หรือขายที่ตลาดทานพอ")
    for _, k in s.weapons do
      local w = WEAPONS[k]
      if T(w) then
        table.insert(rows, {
          html = S(pic(nil, w.icon, "in")) .. " <b>" .. S(w.name) .. "</b>" .. (if T(w.load) then " · ลูก " .. S(R.index(s, w.load)) .. " นัด" else "") .. "<br><small>อาวุธ เลือกใช้จากวงล้ออาวุธ</small>"
        })
      end
    end
    for _, k in R.O_keys(s.inventory) do
      if k == "litter" then
        row(nil, "♻️", "ขยะรีไซเคิล", s.inventory[k], "ชิ้น", "ขายที่ธนาคารขยะ 3R")
      else
        row(nil, "✏️", k, s.inventory[k], "ชิ้น", "ของใช้")
      end
    end
    if not (#rows ~= 0) then
      table.insert(rows, { html = "กระเป๋ายังว่าง<br><small>ซื้อเหยื่อ เมล็ด ปุ๋ย และไก่ได้ที่ตลาดทานพอ ให้ลุงอูดไปส่ง</small>" })
    end
    R.unshift(rows, { html = "💰 เงิน <b>" .. S(fmtMoney(nil, s.money)) .. "</b>" })
    return rows
  end
  UI.openPhone = function(self, app)
    if app == nil then
      app = nil
    end
    local render, openApp
    local node = el(nil, "div", "phone")
    local screen = el(nil, "div", "phone-screen")
    local status = el(nil, "div", "phone-status", "<span>" .. S(G.clock:get_hhmm()) .. "</span><span>ม.ป. 4G " .. S(pic(nil, "signal", "in")) .. " " .. S(pic(nil, "battery", "in")) .. "</span>")
    local body = el(nil, "div", "phone-body")
    local nav = el(nil, "div", "phone-nav")
    local bBack = el(nil, "button", "", "◀ กลับ")
    local bHome = el(nil, "button", "", pic(nil, "homekey", "in"))
    local bClose = el(nil, "button", "", S(pic(nil, "close", "in")) .. " ปิด")
    nav:append(bBack, bHome, bClose)
    screen:append(status, body, nav)
    node:appendChild(screen)
    local sel = 0
    local cur = nil
    local items = {}
    local APPS = { { id = "missions", ico = "tasks", name = "ภารกิจ", bg = "#ffd21f" }, { id = "bag", ico = "bag", name = "กระเป๋า", bg = "#b0622b" }, { id = "map", ico = "map", name = "แผนที่", bg = "#3cba54" }, { id = "timetable", ico = "calendar", name = "ตารางเรียน", bg = "#4aa3ff" }, { id = "ig", ico = "camera", name = "ไอจี", bg = "linear-gradient(45deg,#ffb13d,#f0376b 50%,#8a3cf0)" }, { id = "stats", ico = "chart", name = "สถิติ", bg = "#e85d75" }, { id = "dial", ico = "call", name = "โทร", bg = "#2fae62" }, { id = "music", ico = "music", name = "วิทยุ", bg = "#9b59b6" }, { id = "collect", ico = "leaf", name = "ใบยางทองคำ", bg = "#e8b630" }, { id = "torch", ico = "torch", name = "ไฟฉาย", bg = "#f5b400" }, { id = "save", ico = "save", name = "เซฟเกม", bg = "#34495e" }, { id = "settings", ico = "gear", name = "ตั้งค่า", bg = "#7f8c8d" }, { id = "cars", ico = "car", name = "รถ", bg = "#e0482e" } }
    local function home(_)
      if cur == "music" then
        self:leaveRadio()
      end
      cur = nil
      sel = math.min(sel, #APPS - 1)
      body.innerHTML = "<div class=\"phone-title\">สวัสดี " .. S(G.state.name) .. "</div>" .. (if G.touch then "" else "<div class=\"phone-hint\">เล่นไปเดินไปขับรถไปได้: WASD เดิน/ขับ · ลูกศรเลือก · ลากเมาส์หันมอง</div>")
      local grid = el(nil, "div", "apps")
      items = R.map(APPS, function(_, a, i)
        local e = el(nil, "div", "app" .. (if i == sel then " sel" else ""), "<div class=\"ico\" style=\"background:" .. S(a.bg) .. "\">" .. S(pic(nil, a.ico)) .. "</div>" .. S(a.name) .. (if a.id == "torch" and T(G.torch) then " <b>เปิด</b>" else ""))
        e.onclick = function(_)
          sel = i
          openApp(nil, a.id)
        end
        grid:appendChild(e)
        return e
      end)
      body:appendChild(grid)
    end
    local function list(_, title, rows)
      body.innerHTML = "<div class=\"phone-title\">" .. title .. "</div>"
      local l = el(nil, "div", "plist")
      items = R.dyn(rows, "map", function(_, r, i)
        local e = el(nil, "div", "pitem" .. (if r.done then " done" else ""), r.html)
        e.onclick = function(_)
          sel = i
          render(nil)
          if r.onClick then
            r:onClick()
          end
        end
        l:appendChild(e)
        return e
      end)
      body:appendChild(l)
      sel = 0
      render(nil)
    end
    render = function(_) return R.forEach(items, function(_, e, i) return e.classList:toggle("sel", i == sel) end) end
    local function radio(_, on)
      G.radioOn = on
      if on then
        G.audio:startMusic(math.floor(random() * 99), "radio")
      else
        G.audio:stopMusic()
      end
    end
    self.leaveRadio = function(_)
      if G.radioOn and not G.radioKeep then
        radio(nil, false)
      end
    end
    openApp = function(_, id)
      if id == "torch" then
        torch(nil)
        home(nil)
        return
      end
      G.audio:click()
      cur = id
      if id == "map" then
        self:close(true)
        self:openMap()
        return
      end
      if id == "missions" then
        list(nil, "ภารกิจ", R.map(G.missions:phoneList(), function(_, m)
          return {
            done = m.done,
            html = (if T(m.icon) then S(pic(nil, m.icon, "in")) .. " " else "") .. "<b>" .. S(m.title) .. "</b>" .. (if m.done then " ✔" else "") .. "<br>" .. S(m.desc) .. "<br><small>📍 " .. S(m.where) .. " · 🕐 " .. S(m.when) .. "</small>",
            onClick = function(_)
            if m.pos then
              G.hud.waypoint = { x = m.pos[1], z = m.pos[3], y = m.pos[2] }
              G.hud.routeT = 0
              G.hud:notify("ปักหมุดไปที่ " .. S(m.title))
            end
          end
          }
        end))
      elseif id == "timetable" then
        local c = G.clock
        local d = c:get_dow()
        local rows = {}
        if (d or nan) >= 5 then
          table.insert(rows, { html = "วันนี้วันหยุด 🎉 ไปเที่ยว/ทำภารกิจได้เต็มที่" })
        else
          R.forEach(R.filter(SCHEDULE, function(_, p) return p.period end), function(_, p)
            local cls = myClass(nil)
            local subj = subjectOf(nil, cls, d, p.period)
            if not (subj and subj ~= "") then
              R.push(rows, {
                html = (if c:phase().id == p.id then "▶ " else "") .. "<b>คาบ " .. S(p.period) .. "</b> " .. fmtTime(nil, p.start) .. "–" .. fmtTime(nil, p["end"]) .. "<br>ว่าง · " .. (if cls == "4/1" then "นั่งเล่นใต้อาคารขาว" else "พักได้ตามสบาย"),
                onClick = function(_)
                local s = G.world.rooms:get("b2-under1").seats[1]
                G.hud.waypoint = { x = s.x, z = s.z, y = s.y }
                G.hud.routeT = 0
              end
              })
              return
            end
            local room = roomOf(nil, cls, subj)
            local _t18
            if room == "field" then
              _t18 = "สนามฟุตบอล"
            else
              local _t17
              if room == "recycle" then
                _t17 = "ธนาคารขยะ 3R"
              else
                local _t16 = G
                _t16 = _t16.world
                _t16 = _t16.rooms
                _t16 = _t16:get(room)
                if _t16 ~= nil then
                  _t16 = _t16.name
                end
                _t17 = if T(_t16) then _t16 else "ม.4/1"
              end
              _t18 = _t17
            end
            local rn = _t18
            local now = c:phase().id == p.id
            R.push(rows, {
              html = (if now then "▶ " else "") .. "<b>คาบ " .. S(p.period) .. "</b> " .. fmtTime(nil, p.start) .. "–" .. fmtTime(nil, p["end"]) .. "<br>" .. S(subj) .. " · " .. S(rn),
              onClick = function(_)
              local r = G.world.rooms:get(room)
              if T(r) then
                G.hud.waypoint = { x = r.center[1], z = r.center[3], y = r.center[2] }
                G.hud.routeT = 0
              end
            end
            })
          end)
        end
        R.unshift(rows, {
          html = "<b>วัน" .. S(DAYS[ix(d)]) .. "</b> · ห้อง ม." .. S(myClass(nil)) .. (if myClass(nil) == "4/1" then " (อาคารขาว ชั้น 3)" else "") .. "<br>07:45 เข้าแถว · 11:50 พักเที่ยง · 15:20 เลิกเรียน"
        })
        list(nil, "ตารางเรียน", rows)
      elseif id == "bag" then
        list(nil, "กระเป๋า", self:bagRows(function(_) return openApp(nil, "bag") end))
      elseif id == "stats" then
        local s = G.state
        local st = s.stats
        local gr = s.grades
        list(nil, "สถิติ", { { html = "👤 <b>" .. S(s.name) .. "</b> · ม." .. S(myClass(nil)) .. " · สูง 171 ซม." }, { html = "💰 เงิน <b>" .. S(fmtMoney(nil, s.money)) .. "</b> · ⭐ ความประพฤติ <b>" .. S(s.conduct) .. "</b>/100" }, { html = "📚 เข้าเรียน " .. S(gr.attended) .. " คาบ · ตอบถูก " .. S(gr.quizRight) .. "/" .. S(gr.quizTotal) }, {
          html = "🚶 เดิน " .. R.toFixed((st.distance / 1000), 2) .. " กม. · 🏍️ ขี่รถ " .. R.toFixed((st.bikeDist / 1000), 2) .. " กม. · 🏃 ฝีเท้า " .. S(if (s.fitness or 0) ~= 0 then s.fitness else 0) .. "/8"
        }, { html = "🍛 กินอาหาร " .. S(st.foodEaten) .. " ครั้ง · ♻️ เก็บขยะ " .. S(st.litter) .. " ชิ้น" }, { html = "⚽ ยิงประตู " .. S(st.goals) .. " · 🏀 ชู้ตลง " .. S(st.hoops) .. " · 🏐 วอลเลย์ " .. S(if (st.volleys or 0) ~= 0 then st.volleys else 0) .. " แต้ม" }, { html = "🚨 โดนจับ " .. S(st.busted) .. " · 😵 หมดสติ " .. S(st.fainted) .. " · ต่อยคน " .. S(st.shoves) }, { html = "✅ ภารกิจสำเร็จ " .. S(len(s.missions.done)) .. "/" .. S(len(G.missions.defs)) } })
      elseif id == "collect" then
        local n = len(G.state.collectibles)
        list(nil, "ใบยางทองคำ", { { html = "เก็บแล้ว <b>" .. S(n) .. "/20</b> ใบ<br>ใบยางทองคำซ่อนอยู่ทั่วโรงเรียน: บนชั้นสูง ใต้บันได หลังอาคาร ข้างสนาม... ครบ 20 ใบรับรางวัลพิเศษ!" }, { html = "รางวัล: ใบละ ฿20 · ครบ 10 ใบ = ชุดคณะสี · ครบ 20 ใบ = ชุดไปรเวท" } })
      elseif id == "music" then
        local page
        page = function(_)
          return list(nil, "วิทยุ", { {
            html = if G.radioOn then "⏹️ <b>หยุดเพลง</b>" else "▶️ <b>เล่นเพลง</b>",
            onClick = function(_)
            radio(nil, not G.radioOn)
            page(nil)
          end
          }, {
            html = (if G.radioKeep then "✅" else "⬜") .. " เล่นต่อหลังปิดโทรศัพท์",
            onClick = function(_)
            G.radioKeep = not G.radioKeep
            page(nil)
          end
          }, { html = if G.radioOn then "📻 กำลังเล่น: <b>ไม้เรียง FM 98.5</b><br>เพลงลูกทุ่งใต้ (ดนตรีสังเคราะห์)" else "📻 วิทยุปิดอยู่" } })
        end
        if not G.radioOn then
          radio(nil, true)
        end
        page(nil)
      elseif id == "ig" or id == "dial" or id == "cars" then
        local _ = (if id == "ig" then G.friends else if id == "cars" then G.garage else G.delivery):page({
          body = body,
          close = function(_) return self:close(true) end,
          setItems = function(_, l, page, at)
          if at == nil then
            at = 0
          end
          R.forEach(items, function(_, e) return e.classList:remove("sel") end)
          items = l
          cur = page
          sel = at
          render(nil)
        end
        })
      elseif id == "save" then
        self:doSave()
        list(nil, "เซฟเกม", { { html = "บันทึกความคืบหน้าแล้ว ✔<br><small>เกมจะเซฟอัตโนมัติเมื่อจบภารกิจและตอนกลับบ้าน</small>" } })
      elseif id == "settings" then
        self:close(true)
        self:openSettings()
      end
    end
    local function back(_)
      if cur == "ig-call" or cur == "ig-more" then
        openApp(nil, "ig")
      elseif cur == "dial-call" then
        openApp(nil, "dial")
      elseif T(cur) then
        home(nil)
      else
        self:close()
      end
    end
    bBack.onclick = function(_)
      G.audio:back()
      back(nil)
    end
    bHome.onclick = function(_)
      G.audio:back()
      home(nil)
    end
    bClose.onclick = function(_) return self:close() end
    home(nil)
    G.audio:phone()
    self:open("phone", node, function(_, a)
      if a == "phone" or a == "pause" then
        self:close()
        return
      end
      if a == "cancel" then
        back(nil)
        return
      end
      local cols = if T(cur) then 1 else 3
      if a == "right" and cur == "ig" and T(items[ix(sel)]) and items[ix(sel)].more then
        items[ix(sel)]:more()
        return
      end
      if a == "down" then
        sel = math.min(len(items) - 1, sel + cols)
      elseif a == "up" then
        sel = math.max(0, sel - cols)
      elseif a == "right" and not T(cur) then
        sel = math.min(len(items) - 1, sel + 1)
      elseif a == "left" and not T(cur) then
        sel = math.max(0, sel - 1)
      elseif a == "confirm" or a == "interact" then
        if not T(cur) then
          openApp(nil, APPS[ix(sel)].id)
        else
          if T(items[ix(sel)]) then
            items[ix(sel)]:click()
          end
        end
        return
      end
      if not T(cur) then
        R.forEach(items, function(_, e, i) return e.classList:toggle("sel", i == sel) end)
      else
        render(nil)
      end
      G.audio:click()
    end)
    if app then
      openApp(nil, app)
    end
  end
  E.UI = UI
end
