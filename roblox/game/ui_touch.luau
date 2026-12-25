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
  local Touch = R.class("Touch")
  Touch.constructor = function(self, root)
    local _t1 = el(nil, "div", "")
    self.root = _t1
    local t = _t1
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
      local b = el(nil, "div", "tc-btn " .. cls, label)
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
        if mode == "wheel" then
          if G.wheel.on then
            G.wheel:close()
          else
            G.input:setVirtual(action, true)
          end
          b._t = W.performance:now()
          return
        end
        G.input:setVirtual(action, true)
        b._t = W.performance:now()
      end
      local function up(_, e)
        e:preventDefault()
        e:stopPropagation()
        if mode == "toggle" then
          return
        end
        b.classList:remove("active")
        local held = W.performance:now() - b._t
        if mode == "wheel" and G.wheel.on and e.type == "touchend" then
          local q = e.changedTouches[1]
          local k = G.wheel:slide(q.clientX, q.clientY)
          if T(k) then
            G.wheel:pick(k)
          end
        end
        W.setTimeout(nil, function(_) return G.input:setVirtual(action, false) end, if held < 60 then 70 else 0)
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
    btn(nil, "jump", "กระโดด", "jump", 24, 30, "big")
    btn(nil, "action", "👊<br>ต่อย", "action", 112, 22)
    btn(nil, "sprint", "วิ่ง", "sprint", 28, 122, "", "toggle")
    btn(nil, "interact", "E", "interact", 112, 106, "ctx big")
    btn(nil, "vehicle", "ขึ้นรถ", "vehicle", 196, 158, "sm")
    btn(nil, "crouch", "ย่อ", "crouch", 196, 96, "sm")
    btn(nil, "weapon", "👊<br>อาวุธ", "weapon", 216, 24, "arms", "wheel")
    btn(nil, "left", "◀", "left", 22, 34, "drive", "hold", "left")
    btn(nil, "right", "▶", "right", 124, 34, "drive", "hold", "left")
    btn(nil, "gas", "เร่ง", "forward", 22, 30, "drive gas")
    btn(nil, "brake", "เบรก", "back", 124, 24, "drive brake")
    btn(nil, "getoff", "ลงรถ", "vehicle", 30, 134)
    btn(nil, "horn", "📢<br>แตร", "horn", 128, 126)
    btn(nil, "recenter", "🎥<br>มองหน้า", "recenter", 226, 40, "ctx")
    btn(nil, "camera", "👁", "camera", 196, -8, "sm")
    btn(nil, "map", "🗺", "map", 246, -8, "sm")
    btn(nil, "phone", "📱", "phone", 296, -8, "sm")
    btn(nil, "pause", "⏸", "pause", 346, -8, "sm")
    self:setDriving(false)
  end
  Touch.setSprint = function(self, on)
    local _t2 = on
    G.touchSprint = _t2
    self.sprintToggle = _t2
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
    W.document.body.classList:toggle("driving", on)
    self.btns.recenter.classList:add("hidden")
    self.btns.recenter.classList:remove("active")
    for _, id in { "jump", "action", "sprint", "crouch", "vehicle", "weapon" } do
      self.btns[id].classList:toggle("hidden", on)
      self.btns[id].classList:remove("active")
    end
    self:setSprint(not not self.sprintToggle)
  end
  Touch.beside = function(self, on)
    self.aside = on
    for _, _t3 in { { "gas", 22, 30, 336, 24 }, { "brake", 124, 24, 336, 122 } } do
      local id, x, y, bx, by = _t3[1], _t3[2], _t3[3], _t3[4], _t3[5]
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
    local cur = if self.driving then nil else G.interact.current
    local ib = self.btns.interact
    if T(cur) then
      ib.classList:remove("hidden")
      local lab = R.replace(cur.label, R.re("\\s*\\(F\\)", ""), "")
      if ib._l ~= lab then
        ib.innerHTML = if len(lab) > 14 then R.slice(lab, 0, 13) .. "…" else lab
        ib._l = lab
      end
    else
      ib.classList:add("hidden")
    end
    if self.driving then
      self.btns.recenter.classList:toggle("hidden", not p:get_lookedAway())
      return
    end
    self.btns.vehicle.classList:toggle("hidden", not (G.vehicles and T(G.vehicles:nearest(p.pos.x, p.pos.z, 2.8))))
    self.btns.jump.innerHTML = if T(p.seat) then "ลุก" else "กระโดด"
    local _t4 = ({ shoot = "🏀<br>ชู้ต", kick = "⚽<br>เตะ", bump = "🏐<br>ตี", spike = "🏐<br>ตบ" })[ix(if T(G.sports) then G.sports:canUse(p) else G.sports)]
    local _t5 = if T(_t4) then _t4 else ({ stick = "🏏<br>ฟาด", sling = "🎯<br>ยิง", popgun = "🎋<br>ยิง" })[ix(G.arms:inHand())]
    local act = if T(_t5) then _t5 else "👊<br>ต่อย"
    local arm = G.arms:inHand()
    local load = WEAPONS[ix(arm)].load
    local wl = S(WEAPONS[ix(arm)].icon) .. "<br>" .. (if (load and load ~= "") then "<b" .. (if (R.index(G.state, load) or 0) ~= 0 then "" else " class=\"no\"") .. ">" .. S(R.index(G.state, load)) .. "</b>" else "อาวุธ")
    self.btns.weapon.classList:toggle("hidden", G.bout.on or not not T(p.seat))
    if self.btns.weapon._l ~= wl then
      self.btns.weapon.innerHTML = wl
      self.btns.weapon._l = wl
    end
    if self.btns.action._l ~= act then
      self.btns.action.innerHTML = act
      self.btns.action._l = act
    end
  end
  Touch.setVisible = function(self, v) self.root.style.display = if v then "" else "none" end
  E.Touch = Touch
end
