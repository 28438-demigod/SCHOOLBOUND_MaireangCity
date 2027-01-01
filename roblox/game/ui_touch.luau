-- Made from the web game's src/ui/touch.js by roblox/tools/build.mjs. Change that file, not this one.
--!nocheck
--!nolint
return function(R, M, W)
local E = M["ui/touch"]
local len, ix, T, S, add, iter, nan = R.len, R.ix, R.T, R.S, R.add, R.iter, 0 / 0
local function round(x) return math.floor(x + 0.5) end
local function trunc(x) return x < 0 and math.ceil(x) or math.floor(x) end
local function hypot(a, b) return math.sqrt(a * a + b * b) end
local random = R.random
  local G = M["core/game"].G
  local el = M["core/util"].el
  local WEAPONS = M["entities/arms"].WEAPONS
  local pic = M["ui/icons"].pic
  local function face(_, icon, word)
    if word == nil then
      word = ""
    end
    return S(pic(nil, icon)) .. (if word == "" then "" else "<span>" .. S(word) .. "</span>")
  end
  local KINDS = { { R.re("^(คุย|ทัก|ถาม|เรียก|สั่ง)", ""), "talk" }, { R.re("^นั่งกิน|^กิน", ""), "food" }, { R.re("^(นั่ง|นอน)", ""), "sit" }, { R.re("^(ลุก|เลิกเรียน)", ""), "up" }, { R.re("เรียนคาบ|อ่าน|หนังสือ", ""), "book" }, { R.re("^(ซื้อ|ขาย|จ่าย)", ""), "baht" }, { R.re("ขยะ", ""), "recycle" }, { R.re("กลับบ้าน|เข้า|ออก|ประตู", ""), "getoff" } }
  local function ride(_, v) return if T(v.spec.car) then "car" else if T(v.spec.engine) then "moto" else "bicycle" end
  local function kind(_, c)
    local _t2 = if T(c.icon) then c.icon else if R.re("^(ขึ้น|ขับ|ขี่|ปั่น)", ""):test(c.label) and T(G.vehicles:nearest(G.player.pos.x, G.player.pos.z, 3.5)) then ride(nil, G.vehicles:nearest(G.player.pos.x, G.player.pos.z, 3.5)) else ""
    return if _t2 ~= "" then _t2 else (R.find(KINDS, function(_, _p1)
      local re = _p1[1]
      return re:test(c.label)
    end) or { false, "hand" })[2]
  end
  local Touch = R.class("Touch")
  Touch.constructor = function(self, root)
    local _t3 = el(nil, "div", "")
    self.root = _t3
    local t = _t3
    t.id = "touch"
    root:appendChild(t)
    local left = el(nil, "div", "tc-zone left")
    local right = el(nil, "div", "tc-zone right")
    t:append(left, right)
    self.joy = el(nil, "div", "tc-joy hidden")
    self.knob = el(nil, "div", "tc-knob")
    self.joy:appendChild(self.knob)
    t:appendChild(self.joy)
    self.joyId = nil
    self.lookId = nil
    local R_ = 55
    left:addEventListener("touchstart", function(_, e)
      e:preventDefault()
      local tt = e.changedTouches[1]
      local m = G.hud.radarWrap:getBoundingClientRect()
      if (m.width or 0) ~= 0 and (tt.clientX or nan) < m.right + 6 and (tt.clientY or nan) < add(m.bottom, 6) and not G.cutCam then
        self.mapId = tt.identifier
        return
      end
      if self.joyId ~= nil or self.driving then
        return
      end
      self.joyId = tt.identifier
      self.ox = tt.clientX
      self.oy = tt.clientY
      self.joy.style.left = S(self.ox) .. "px"
      self.joy.style.top = S(self.oy) .. "px"
      self.joy.classList:remove("hidden")
      self.knob.style.transform = ""
      G.input.lastDevice = "touch"
    end, { passive = false })
    local function moveJoy(_, e)
      for _, tt in iter(e.changedTouches) do
        if tt.identifier == self.joyId then
          local dx = tt.clientX - self.ox
          local dy = tt.clientY - self.oy
          local d = hypot(dx, dy)
          if d > R_ then
            dx *= R_ / d
            dy *= R_ / d
          end
          self.knob.style.transform = "translate(" .. S(dx) .. "px, " .. S(dy) .. "px)"
          G.input.vMove.x = dx / R_
          G.input.vMove.y = -dy / R_
        elseif tt.identifier == self.lookId then
          G.input.vLook.x += tt.clientX - self.lx
          G.input.vLook.y += tt.clientY - self.ly
          self.lx = tt.clientX
          self.ly = tt.clientY
        end
      end
    end
    local taps = R.Map.new()
    W.addEventListener(nil, "touchstart", function(_, e)
      for _, tt in iter(e.changedTouches) do
        taps:set(tt.identifier, { tt.clientX, tt.clientY, (W.performance:now()) })
      end
    end, { passive = true })
    W.addEventListener(nil, "touchend", function(_, e)
      for _, tt in iter(e.changedTouches) do
        local s0 = taps:get(tt.identifier)
        taps:delete(tt.identifier)
        if T(s0) and tt.identifier ~= self.mapId and W.performance:now() - s0[3] < 280 and hypot(tt.clientX - s0[1], tt.clientY - s0[2]) < 14 and not T(e.target:closest(".tc-btn,.talk,.wheel,.modal-layer *")) then
          G.skipDialog = true
        end
      end
    end, { passive = true })
    local function endJoy(_, e)
      for _, tt in iter(e.changedTouches) do
        if tt.identifier == self.joyId then
          self:dropJoy()
        end
        if tt.identifier == self.lookId then
          self.lookId = nil
        end
        if tt.identifier == self.mapId then
          self.mapId = nil
          if e.type == "touchend" and not T(G.ui.modal) then
            G.audio:click()
            G.ui:openMap()
          end
        end
      end
    end
    right:addEventListener("touchstart", function(_, e)
      e:preventDefault()
      local tt = e.changedTouches[1]
      if self.lookId ~= nil then
        return
      end
      self.lookId = tt.identifier
      self.lx = tt.clientX
      self.ly = tt.clientY
    end, { passive = false })
    W.addEventListener(nil, "touchmove", function(_, e)
      if self.joyId ~= nil or self.lookId ~= nil then
        moveJoy(nil, e)
      end
    end, { passive = false })
    W.addEventListener(nil, "touchend", endJoy)
    W.addEventListener(nil, "touchcancel", endJoy)
    local extra = R.Map.new()
    local function scroller(_, q)
      do
        while T(q) and q ~= W.document.body do
          if (q.scrollHeight or nan) > q.clientHeight + 2 and R.re("auto|scroll", ""):test(W.getComputedStyle(nil, q).overflowY) then
            return q
          end
          q = q.parentElement
        end
      end
      return nil
    end
    W.addEventListener(nil, "touchstart", function(_, e)
      if len(e.touches) < 2 then
        return
      end
      for _, tt in iter(e.changedTouches) do
        local q = tt.target
        if not T(q.closest) or not T(q:closest(".modal-layer")) then
          continue
        end
        local box = scroller(nil, q)
        extra:set(tt.identifier, { q = q, x = tt.clientX, y = tt.clientY, box = box, top = if T(box) then box.scrollTop else 0, moved = false })
      end
    end, { passive = true, capture = true })
    W.addEventListener(nil, "touchmove", function(_, e)
      for _, tt in iter(e.changedTouches) do
        local s = extra:get(tt.identifier)
        if not T(s) then
          continue
        end
        local dy = tt.clientY - s.y
        if not s.moved and hypot(tt.clientX - s.x, dy) > 9 then
          s.moved = true
        end
        if s.moved and T(s.box) then
          s.box.scrollTop = s.top - dy
        end
      end
    end, { passive = true, capture = true })
    W.addEventListener(nil, "touchend", function(_, e)
      for _, tt in iter(e.changedTouches) do
        local s = extra:get(tt.identifier)
        if not T(s) then
          continue
        end
        extra:delete(tt.identifier)
        if e.cancelable then
          e:preventDefault()
        end
        if not s.moved and T(s.q.isConnected) then
          if R.re("^(INPUT|TEXTAREA|SELECT)$", ""):test(s.q.tagName) then
            s.q:focus()
          end
          s.q:dispatchEvent(W.MouseEvent.new("click", { bubbles = true, cancelable = true, view = W.window, clientX = tt.clientX, clientY = tt.clientY }))
        end
      end
    end, { passive = false, capture = true })
    W.addEventListener(nil, "touchcancel", function(_, e)
      for _, tt in iter(e.changedTouches) do
        extra:delete(tt.identifier)
      end
    end, { capture = true })
    self.btns = {}
    local function btn(_, id, label, action, x, y, cls, mode, side)
      if cls == nil then
        cls = ""
      end
      if mode == nil then
        mode = "hold"
      end
      if side == nil then
        side = "right"
      end
      local b = el(nil, "div", "tc-btn " .. cls, face(nil, R.unpack(label)))
      b.style[side] = "calc(" .. S(x) .. "px + var(--safe-" .. R.index(side, 0) .. "))"
      if y < 0 then
        b.style.top = "calc(" .. S(-y) .. "px + var(--safe-t))"
      else
        b.style.bottom = "calc(" .. S(y) .. "px + var(--safe-b))"
      end
      t:appendChild(b)
      local function down(_, e)
        e:preventDefault()
        e:stopPropagation()
        b.classList:add("active")
        if mode == "toggle" then
          self:setSprint(not self.sprintToggle)
          return
        end
        if mode == "wheel" and T(G.wheel.on) then
          G.wheel:close()
        else
          G.input:setVirtual(action, true)
        end
      end
      local function up(_, e)
        e:preventDefault()
        e:stopPropagation()
        if mode == "toggle" then
          return
        end
        b.classList:remove("active")
        if mode == "wheel" and T(G.wheel.on) and e.type == "touchend" then
          local q = e.changedTouches[1]
          local k = G.wheel:slide(q.clientX, q.clientY)
          if T(k) then
            G.wheel:pick(k)
          end
        end
        G.input:setVirtual(action, false)
      end
      b:addEventListener("touchstart", down, { passive = false })
      if mode == "wheel" then
        b:addEventListener("touchmove", function(_, e)
          e:preventDefault()
          G.wheel:slide(e.changedTouches[1].clientX, e.changedTouches[1].clientY)
        end, { passive = false })
      end
      b:addEventListener("touchend", up, { passive = false })
      b:addEventListener("touchcancel", up, { passive = false })
      self.btns[id] = b
      return b
    end
    btn(nil, "jump", { "jump", "กระโดด" }, "jump", 24, 30, "big")
    btn(nil, "action", { "fist", "ต่อย" }, "action", 112, 22, "hit")
    btn(nil, "sprint", { "run", "วิ่ง" }, "sprint", 28, 122, "", "toggle")
    btn(nil, "interact", { "hand", "E" }, "interact", 112, 106, "ctx big")
    btn(nil, "vehicle", { "car", "ขึ้นรถ" }, "vehicle", 196, 158, "sm")
    btn(nil, "crouch", { "crouch", "ย่อ" }, "crouch", 196, 96, "sm")
    btn(nil, "weapon", { "fist" }, "weapon", 16, -10, "arms", "wheel")
    btn(nil, "left", { "left" }, "left", 22, 34, "drive", "hold", "left")
    btn(nil, "right", { "right" }, "right", 124, 34, "drive", "hold", "left")
    btn(nil, "gas", { "gas", "เร่ง" }, "forward", 22, 30, "drive gas")
    btn(nil, "brake", { "brake", "เบรก" }, "back", 124, 24, "drive brake")
    btn(nil, "getoff", { "getoff", "ลงรถ" }, "vehicle", 30, 134)
    btn(nil, "horn", { "horn", "แตร" }, "horn", 128, 126)
    btn(nil, "recenter", { "recenter", "มองหน้า" }, "recenter", 226, 40, "ctx")
    btn(nil, "camera", { "view" }, "camera", 238, -8, "sm top")
    btn(nil, "map", { "map" }, "map", 284, -8, "sm top")
    btn(nil, "phone", { "phone" }, "phone", 330, -8, "sm top")
    btn(nil, "pause", { "pause" }, "pause", 376, -8, "sm top")
    self:setDriving(false)
  end
  Touch.setSprint = function(self, on)
    local _t4 = on
    G.touchSprint = _t4
    self.sprintToggle = _t4
    self.btns.sprint.classList:toggle("active", on)
  end
  Touch.dropJoy = function(self)
    self.joyId = nil
    G.input.vMove.y = 0
    G.input.vMove.x = 0
    self.joy.classList:add("hidden")
  end
  Touch.setDriving = function(self, on)
    self.driving = on
    self:dropJoy()
    for _, a in { "forward", "back", "left", "right", "horn", "recenter", "jump", "action" } do
      G.input:setVirtual(a, false)
    end
    for _, id in { "left", "right", "gas", "brake", "getoff", "horn" } do
      self.btns[id].classList:toggle("hidden", not on)
      self.btns[id].classList:remove("active")
    end
    do
      local s = self.btns.interact.style
      s.right = "calc(" .. S(if on then 238 else 112) .. "px + var(--safe-r))"
      s.bottom = "calc(" .. S(if on then 118 else 106) .. "px + var(--safe-b))"
    end
    W.document.body.classList:toggle("driving", on)
    self.btns.recenter.classList:add("hidden")
    self.btns.recenter.classList:remove("active")
    for _, id in { "jump", "action", "sprint", "crouch", "vehicle" } do
      self.btns[id].classList:toggle("hidden", on)
      self.btns[id].classList:remove("active")
    end
    self:setSprint(not not self.sprintToggle)
  end
  Touch.beside = function(self, on)
    self.aside = on
    for _, _t5 in { { "gas", 22, 30, 336, 24 }, { "brake", 124, 24, 336, 122 } } do
      local id, x, y, bx, by = _t5[1], _t5[2], _t5[3], _t5[4], _t5[5]
      local s = self.btns[ix(id)].style
      s.right = "calc(" .. S(if T(on) then bx else x) .. "px + var(--safe-r))"
      s.bottom = "calc(" .. S(if T(on) then by else y) .. "px + var(--safe-b))"
    end
  end
  Touch.update = function(self)
    local p = G.player
    if not p then
      return
    end
    if not not T(p.vehicle) ~= self.driving then
      self:setDriving(not not T(p.vehicle))
    end
    if self.driving and G.input.phone ~= not not T(self.aside) then
      self:beside(G.input.phone)
    end
    local cur = G.interact.current
    local ib = self.btns.interact
    if T(cur) then
      ib.classList:remove("hidden")
      local lab = R.replace(cur.label, R.re("\\s*\\(F\\)", ""), "")
      self:put("interact", kind(nil, cur), if len(lab) <= 22 then lab else R.slice(lab, 0, 21) .. "…")
    else
      ib.classList:add("hidden")
    end
    self.btns.weapon.classList:toggle("off", self.driving)
    if self.driving then
      self.btns.recenter.classList:toggle("hidden", not p:get_lookedAway())
      return
    end
    local near = G.vehicles and G.vehicles:nearest(p.pos.x, p.pos.z, 2.8)
    self.btns.vehicle.classList:toggle("hidden", not T(near))
    if T(near) then
      self:put("vehicle", ride(nil, near), "ขึ้นรถ")
    end
    self:put("jump", R.unpack(if T(p.seat) then { "up", "ลุก" } else { "jump", "กระโดด" }))
    local arm = G.arms:inHand()
    local load = WEAPONS[ix(arm)].load
    local _t6 = ({ shoot = { "basketball", "ชู้ต" }, kick = { "football", "เตะ" }, bump = { "volleyball", "ตี" }, spike = { "volleyball", "ตบ" } })[ix(if T(G.sports) then G.sports:canUse(p) else G.sports)]
    local _t7 = if T(_t6) then _t6 else ({ stick = { "stick", "ฟาด" }, sling = { "aim", "ยิง" }, popgun = { "aim", "ยิง" }, breaker = { "aim", "ยิง" } })[ix(arm)]
    self:put("action", R.unpack(if T(_t7) then _t7 else { "fist", "ต่อย" }))
    self:put("weapon", WEAPONS[ix(arm)].icon, if T(load) then "<b" .. (if (R.index(G.state, load) or 0) ~= 0 then "" else " class=\"no\"") .. ">" .. S(R.index(G.state, load)) .. "</b>" else "")
    self.btns.weapon.classList:toggle("off", if T(G.bout.on) then G.bout.on else not not T(p.seat))
  end
  Touch.put = function(self, id, icon, word)
    local b = self.btns[ix(id)]
    local l = S(icon) .. "|" .. S(word)
    if b._l ~= l then
      b._l = l
      b.innerHTML = face(nil, icon, word)
    end
  end
  Touch.setVisible = function(self, v) self.root.style.display = if v then "" else "none" end
  E.Touch = Touch
end
