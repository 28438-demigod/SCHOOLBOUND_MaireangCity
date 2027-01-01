-- Made from the web game's src/game/friends.js by roblox/tools/build.mjs. Change that file, not this one.
--!nocheck
--!nolint
return function(R, M, W)
local E = M["game/friends"]
local len, ix, T, S, add, iter, nan = R.len, R.ix, R.T, R.S, R.add, R.iter, 0 / 0
local function round(x) return math.floor(x + 0.5) end
local function trunc(x) return x < 0 and math.ceil(x) or math.floor(x) end
local function hypot(a, b) return math.sqrt(a * a + b * b) end
local random = R.random
  local pic = M["ui/icons"].pic
  local G = M["core/game"].G
  local el = M["core/util"].el
  local saveGame = M["game/state"].saveGame
  local boxes = M["game/bout"].boxes
  local function letGo(self)
    local function eat(_, ev)
      ev:stopPropagation()
      ev:preventDefault()
    end
    local function done(_) return W.setTimeout(nil, function(_) return W.removeEventListener(nil, "click", eat, true) end, 60) end
    W.addEventListener(nil, "click", eat, true)
    W.addEventListener(nil, "pointerup", done, { once = true })
    W.addEventListener(nil, "pointercancel", done, { once = true })
  end
  local function pick(_, a) return a[math.floor(random() * #a) + 1] end
  local MOST = 10
  local MORE = 5
  local PRICE = 100
  local COLORS = { "#ff5f6d", "#ff9a3c", "#c86bff", "#4aa3ff", "#2bb673", "#e8478b", "#7a6cff" }
  local function hue(_, n) return COLORS[math.fmod(R.reduce(R.arr(n.id, true), function(_, s, c) return s + R.charCodeAt(c, 0) end, 0), #COLORS) + 1] end
  local function initial(_, name) return R.arr(R.replace(name, R.re("^[เแโใไ]", ""), ""), true)[1] end
  local Friends = R.class("Friends")
  Friends.constructor = function(self) self.track = nil end
  Friends.has = function(self, n) return R.includes(G.state.ig, n.id) end
  Friends.get_most = function(self) return MOST + (if (G.state.igMore or 0) ~= 0 then G.state.igMore else 0) end
  Friends.get_full = function(self) return len(self.list) >= (self.most or nan) end
  Friends.add = function(self, n)
    if T(self:has(n)) or T(self.full) then
      return
    end
    R.dyn(G.state.ig, "push", n.id)
    saveGame(nil, G.state)
    G.audio:message()
    G.hud:notify("📷 <b>" .. S(n.name) .. "</b> อยู่ในไอจีของคุณแล้ว (" .. S(len(self.list)) .. "/" .. S(self.most) .. ") <small>เปิดมือถือ → ไอจี</small>", "money", 3.5)
  end
  Friends.fav = function(self, n) return R.includes(G.state.igFav, n.id) end
  Friends.get_list = function(self)
    local s = G.state
    local top = R.filter(s.igFav, function(_, id) return R.includes(s.ig, id) end)
    return R.filter(R.map(R.join_(true, top, true, R.filter(s.ig, function(_, id) return not R.includes(top, id) end)), function(_, id) return G.npcs:get(id) end), R.Boolean)
  end
  Friends.setFav = function(self, n, on)
    G.state.igFav = R.filter(G.state.igFav, function(_, id) return id ~= n.id end)
    if on then
      R.unshift(G.state.igFav, n.id)
    end
    saveGame(nil, G.state)
  end
  Friends.remove = function(self, n)
    G.state.ig = R.filter(G.state.ig, function(_, id) return id ~= n.id end)
    self:setFav(n, false)
    if T(self.track) and self.track.n == n then
      self.track = nil
    end
  end
  Friends.sub = function(self, n)
    local t = R.split(n.title, " · ")[2]
    return if R.re("^ม\\.", ""):test(n.title) and (t and t ~= "") then t else "นักเรียน ม.ป."
  end
  Friends.riding = function(self, n) return G.joyride.n == n and not not T(G.joyride.at) end
  Friends.away = function(self, n) return not n.present or (if T(n.goal) then n.goal.type == "hide" else n.goal) end
  Friends.inLesson = function(self, n) return n.state == "sit" and G.clock:inClass() and R.startsWith((if T(n.goalKey) then n.goalKey else ""), "seat:") end
  Friends.status = function(self, n)
    if (n.out or 0) ~= 0 then
      return { "⚫", "พักรักษาตัวอยู่" }
    end
    if self:riding(n) then
      return { "🛵", "ขี่รถวนรอบโรงเรียน" }
    end
    if T(self:away(n)) then
      return { "⚪", "ไม่ได้อยู่ที่โรงเรียน" }
    end
    return if self:inLesson(n) then { "🟠", "กำลังเรียน" } else { "🟢", "ออนไลน์" }
  end
  Friends.silent = function(self, n)
    if (n.out or 0) ~= 0 or n.state == "fall" then
      return "ไม่มีใครรับสาย"
    end
    if R.includes(({ "brawl", "flee", "box" }), n.state) or G.time - n.hurtAt < 90 then
      return S(n.name) .. " ตัดสายทิ้ง น่าจะยังโกรธอยู่"
    end
    return nil
  end
  Friends.placeName = function(self, x, y, z)
    local r = G.activities:roomAt({ x = x, y = y, z = z })
    if T(r) and T(r.name) then
      return if T(r.buildingName) and r.buildingName ~= r.name then S(r.name) .. " " .. S(r.buildingName) .. (if T(r.floor) then " ชั้น " .. S(r.floor + 1) else "") else r.name
    end
    local best = ""
    local bd = 45
    local function see(_, name, bx, bz, size)
      if size == nil then
        size = 0
      end
      local d = math.max(0, hypot(bx - x, bz - z) - size)
      if T(name) and d < bd then
        bd = d
        best = name
      end
    end
    for _, l in iter(G.world.map.labels) do
      see(nil, l.text, l.x, l.z, if l.text == "สนามฟุตบอล" then 22 else 2)
    end
    for _, b in iter(G.world.buildings) do
      see(nil, b.name, b.x, b.z, math.min(b.hx, b.hz))
    end
    return if T(best) then if bd < 5 then best else "แถว" .. S(best) else "บนถนนหน้าโรงเรียน"
  end
  Friends.where = function(self, n)
    local J = G.joyride
    if self:riding(n) then
      self.track = nil
      G.hud.waypoint = { x = J.v.pos.x, z = J.v.pos.z, y = J.v.pos.y }
      G.hud.routeT = 0
      return "ขี่รถวนอยู่ ตอนนี้อยู่" .. S(self:placeName(J.v.pos.x, J.v.pos.y, J.v.pos.z)) .. " เดี๋ยวก็กลับไปที่ศาลาเก่า"
    end
    if T(self:away(n)) then
      return pick(nil, { "อยู่บ้านแล้ว ไว้เจอกันที่โรงเรียนนะ", "หลบบ้านแล้ว พรุ่งนี้ค่อยเจอกัน" })
    end
    local at = if G.npcs.skits:inDrain(n) then S(n.trip.q.place) .. " อย่าถามว่าลงมาได้ไง" else self:placeName(n.pos.x, n.pos.y, n.pos.z)
    self.track = { n = n, ["until"] = G.time + 60 }
    G.hud.waypoint = { x = n.pos.x, z = n.pos.z, y = n.pos.y }
    G.hud.routeT = 0
    return if self:inLesson(n) then "เรียนอยู่ที่" .. S(at) .. " กระซิบอยู่เนี่ย" else pick(nil, { "อยู่" .. S(at), "ตอนนี้อยู่" .. S(at), "อยู่" .. S(at) .. " มาหาได้เลย" })
  end
  Friends.cannot = function(self, n)
    local p = G.player
    if self:riding(n) then
      return "ขี่รถอยู่ รอให้จอดก่อนดิ"
    end
    if T(self:away(n)) then
      return "อยู่บ้านแล้วอะ พรุ่งนี้ค่อยว่ากัน"
    end
    if (G.conduct.stars or 0) ~= 0 then
      return "ครูไล่ตามอยู่ไม่ใช่หรือ หนีให้รอดก่อนเถอะ"
    end
    if T(p.vehicle) or p.mount or p.climb or (p.roll or 0) ~= 0 or not p.control then
      return "จอดรถให้ดีก่อน แล้วค่อยโทรมาท้า"
    end
    if n.scripted then
      return "ตอนนี้ยังไม่ว่าง เดี๋ยวค่อยโทรมาใหม่นะ"
    end
    return nil
  end
  Friends.update = function(self)
    if T(self.track) and ((G.time or nan) > (self.track["until"] or nan) or not self.track.n.present) then
      self.track = nil
    end
  end
  Friends.blips = function(self, out)
    if T(self.track) then
      local q = self.track.n.pos
      R.dyn(out, "push", { x = q.x, y = q.y, z = q.z, color = "#ff8ad1", icon = initial(nil, self.track.n.name) })
    end
  end
  Friends.avatar = function(self, n, big)
    if big == nil then
      big = false
    end
    return "<span class=\"ig-av" .. (if big then " big" else "") .. "\"><i style=\"background:" .. S(hue(nil, n)) .. "\">" .. S(initial(nil, n.name)) .. "</i></span>"
  end
  Friends.page = function(self, ui)
    local rows
    local body = ui.body
    local all = self.list
    body.innerHTML = "<div class=\"ig-head\"><b>ไอจี</b><small>" .. S(len(all)) .. "/" .. S(self.most) .. " คน" .. (if len(all) ~= 0 then " · แตะ = โทร · กดค้าง = ตัวเลือก" else "") .. "</small></div>"
    local l = el(nil, "div", "plist")
    rows = R.dyn(all, "map", function(_, n)
      local _t1 = self:status(n)
      local dot, text = _t1[1], _t1[2]
      local e = el(nil, "div", "pitem ig-row", self:avatar(n) .. "<span class=\"who\"><b>" .. (if self:fav(n) then "<i class=\"fav\">⭐</i> " else "") .. S(n.name) .. "</b><small>" .. S(self:sub(n)) .. " · " .. S(dot) .. " " .. S(text) .. "</small></span><span class=\"call\">📞</span>")
      e.more = function(_) return self:options(n, ui, e, rows) end
      local more = function(_) return self:options(n, ui, e, rows) end
      local hold = 0
      local x = 0
      local y = 0
      local was = false
      local function stop(_)
        W.clearTimeout(nil, hold)
        e.classList:remove("press")
      end
      e:addEventListener("pointerdown", function(_, ev)
        was = false
        if T(ev.button) then
          return
        end
        x = ev.clientX
        y = ev.clientY
        stop(nil)
        e.classList:add("press")
        hold = W.setTimeout(nil, function(_)
          was = true
          stop(nil)
          if T(e.isConnected) then
            letGo(nil)
            if T(W.navigator.vibrate) then
              local _t2, _t3, _t4 = pcall(function()
                W.navigator:vibrate(18)
              end)
              if not _t2 then
                local _ = _t3
              end
            end
            more(nil)
          end
        end, 430)
      end)
      e:addEventListener("pointermove", function(_, ev)
        if hypot(ev.clientX - x, ev.clientY - y) > 10 then
          stop(nil)
        end
      end)
      for _, t in { "pointerup", "pointercancel", "pointerleave" } do
        e:addEventListener(t, stop)
      end
      e:addEventListener("contextmenu", function(_, ev)
        ev:preventDefault()
        if not was then
          was = true
          stop(nil)
          if ev.pointerType == "touch" then
            letGo(nil)
          end
          more(nil)
        end
      end)
      e.onclick = function(_)
        if was then
          was = false
          return
        end
        self:call(n, ui)
      end
      l:appendChild(e)
      return e
    end)
    if not (len(rows) ~= 0) then
      l:appendChild(el(nil, "div", "pitem", "ยังไม่มีเพื่อนในไอจี<br><small>ไปคุยกับเพื่อนนักเรียน แล้วเลือก <b>ขอไอจี</b> ชื่อเขาจะมาอยู่ตรงนี้</small>"))
    end
    local add_ = el(nil, "div", "pitem ig-buy")
    local function label(_)
      add_.classList:remove("sure")
      add_.innerHTML = S(pic(nil, "plus", "in")) .. " <b>เพิ่มพื้นที่เพื่อน " .. S(MORE) .. " คน</b><span class=\"price\">฿" .. S(PRICE) .. "</span>"
    end
    label(nil)
    add_.onclick = function(_)
      local s = G.state
      if (s.money or nan) < PRICE then
        G.audio:fail()
        add_.innerHTML = "เงินไม่พอ <small>มี ฿" .. S(math.floor(s.money)) .. " ต้องใช้ ฿" .. S(PRICE) .. "</small>"
        W.setTimeout(nil, label, 1600)
        return
      end
      if not add_.classList:contains("sure") then
        G.audio:click()
        add_.classList:add("sure")
        add_.innerHTML = "กดอีกครั้งเพื่อจ่าย <b>฿" .. S(PRICE) .. "</b>"
        return
      end
      s.money -= PRICE
      s.igMore = (if (s.igMore or 0) ~= 0 then s.igMore else 0) + MORE
      saveGame(nil, s)
      G.audio:cash()
      local top = ui.body.scrollTop
      G.hud:notify("📷 เพิ่มพื้นที่เพื่อนแล้ว เป็น <b>" .. S(self.most) .. " คน</b>", "money", 3)
      self:page(ui)
      ui.body.scrollTop = top
    end
    if T(self.full) then
      l:prepend(add_)
      R.unshift(rows, add_)
    else
      l:appendChild(add_)
      R.dyn(rows, "push", add_)
    end
    body:appendChild(l)
    ui:setItems(rows, "ig")
  end
  Friends.options = function(self, n, ui, row, rows)
    G.audio:select()
    local old = ui.body:querySelector(".ig-more")
    local same = if T(old) then old.previousSibling == row else old
    if T(old) then
      old:remove()
    end
    R.forEach(ui.body:querySelectorAll(".ig-row.open"), function(_, e) return e.classList:remove("open") end)
    if T(same) then
      ui:setItems(rows, "ig", R.indexOf(rows, row))
      return
    end
    local m = el(nil, "div", "ig-more")
    local on = self:fav(n)
    local f = el(nil, "div", "pitem", if on then "☆ เอาออกจากรายการโปรด" else "⭐ รายการโปรด")
    local d = el(nil, "div", "pitem del", "🗑️ ลบเพื่อน")
    f.onclick = function(_)
      G.audio:success()
      self:setFav(n, not on)
      self:page(ui)
      if not on then
        ui.body.scrollTop = 0
      end
    end
    local sure = false
    d.onclick = function(_)
      if not sure then
        sure = true
        G.audio:click()
        d.innerHTML = "กดอีกครั้งเพื่อลบ <b>" .. S(n.name) .. "</b>"
        d.classList:add("sure")
        return
      end
      G.audio:back()
      self:remove(n)
      saveGame(nil, G.state)
      self:page(ui)
      G.hud:notify("ลบ <b>" .. S(n.name) .. "</b> ออกจากไอจีแล้ว", "", 2.5)
    end
    m:append(f, d)
    row.classList:add("open")
    row:after(m)
    m:scrollIntoView({ block = "nearest" })
    ui:setItems({ f, d }, "ig-more")
  end
  Friends.call = function(self, n, ui)
    local body = ui.body
    G.audio:ring()
    body.innerHTML = "<div class=\"ig-call\">" .. self:avatar(n, true) .. "<div><b>" .. S(n.name) .. "</b><small class=\"st\">กำลังโทร...</small></div></div><div class=\"ig-ans ans\"></div>"
    local st = body:querySelector(".st")
    local ans = body:querySelector(".ans")
    local l = el(nil, "div", "plist")
    body:appendChild(l)
    local _t5 = {}
    self.token = _t5
    local token = _t5
    local function live(_)
      local _t6 = self.token == token and body.isConnected
      return if T(_t6) then body:contains(l) else _t6
    end
    local function say(_, t)
      ans.textContent = "“" .. S(t) .. "”"
      G.audio:click()
    end
    local function rows(_, list)
      l.innerHTML = ""
      ui:setItems(R.map(list, function(_, _p7)
        local html, run = _p7[1], _p7[2]
        local e = el(nil, "div", "pitem", html)
        e.onclick = run
        l:appendChild(e)
        return e
      end), "ig-call")
    end
    local bye = { "🔴 <b>วางสาย</b>", function(_)
      self.token = nil
      G.audio:back()
      self:page(ui)
    end }
    rows(nil, { bye })
    W.setTimeout(nil, function(_)
      local map
      if not T(live(nil)) then
        return
      end
      local no = self:silent(n)
      if (no and no ~= "") then
        st.textContent = no
        G.audio:back()
        return
      end
      st.textContent = "กำลังคุยสาย"
      say(nil, pick(nil, { "ฮัลโหล ว่าไง?", "ว่าไงเพื่อน", "โทรมามีไหรหรือ?" }))
      rows(nil, R.join_(false, { "📍 <b>อยู่ไหน?</b>", function(_)
        local t = self:where(n)
        say(nil, t)
        if T(self.track) and self.track.n == n then
          map.style.display = ""
        end
      end }, false, { "🗺️ <b>ดูบนแผนที่</b>", function(_)
        ui:close()
        G.ui:openMap()
      end }, true, if boxes(nil, n) then { { "🥊 <b>ท้าชกมวย</b>", function(_)
        local _t8 = self:cannot(n)
        local no_ = if T(_t8) then _t8 else G.bout:refusal(n)
        say(nil, if T(no_) then no_ else G.bout:dare(n))
        if not T(no_) then
          rows(nil, { { "🥊 <b>ขึ้นสังเวียน</b>", function(_)
            self.token = nil
            ui:close()
            G.bout:accept(n)
          end }, { "🏃 <b>หนี</b>", function(_)
            say(nil, G.bout:ran())
            rows(nil, { bye })
          end } })
        end
      end } } else {}, false, bye))
      map = l.children[2]
      map.style.display = "none"
    end, 1300)
  end
  R.getters(Friends, { "most", "full", "list" })
  E.Friends = Friends
end
