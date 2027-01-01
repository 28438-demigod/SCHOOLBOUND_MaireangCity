-- Made from the web game's src/core/input.js by roblox/tools/build.mjs. Change that file, not this one.
--!nocheck
--!nolint
return function(R, M, W)
local E = M["core/input"]
local len, ix, T, S, add, iter, nan = R.len, R.ix, R.T, R.S, R.add, R.iter, 0 / 0
local function round(x) return math.floor(x + 0.5) end
local function trunc(x) return x < 0 and math.ceil(x) or math.floor(x) end
local function hypot(a, b) return math.sqrt(a * a + b * b) end
local random = R.random
  local clamp = M["core/util"].clamp
  local KEYMAP = R.ord({
    forward = { "KeyW", "ArrowUp" },
    back = { "KeyS", "ArrowDown" },
    left = { "KeyA", "ArrowLeft" },
    right = { "KeyD", "ArrowRight" },
    sprint = { "ShiftLeft", "ShiftRight" },
    jump = { "Space" },
    crouch = { "KeyC", "ControlLeft" },
    interact = { "KeyE" },
    vehicle = { "KeyF" },
    phone = { "KeyT", "Backquote" },
    map = { "KeyM", "Tab" },
    pause = { "Escape", "KeyP" },
    camera = { "KeyV" },
    recenter = { "KeyB" },
    horn = { "KeyH" },
    action = { "KeyR" },
    confirm = { "Enter", "NumpadEnter" },
    cancel = { "Backspace" },
    up = { "ArrowUp", "KeyW" },
    down = { "ArrowDown", "KeyS" },
    skip = { "KeyQ" },
    opt1 = { "Digit1", "Numpad1" },
    opt2 = { "Digit2", "Numpad2" },
    opt3 = { "Digit3", "Numpad3" },
    opt4 = { "Digit4", "Numpad4" },
    opt5 = { "Digit5", "Numpad5" },
    opt6 = { "Digit6", "Numpad6" },
    weapon = { "KeyX" },
    torch = { "KeyL" },
    navL = { "ArrowLeft" },
    navR = { "ArrowRight" }
  }, "forward|back|left|right|sprint|jump|crouch|interact|vehicle|phone|map|pause|camera|recenter|horn|action|confirm|cancel|up|down|skip|opt1|opt2|opt3|opt4|opt5|opt6|weapon|torch|navL|navR")
  local PHONE = R.ord({ forward = { "KeyW" }, back = { "KeyS" }, left = { "KeyA" }, right = { "KeyD" }, up = { "ArrowUp" }, down = { "ArrowDown" } }, "forward|back|left|right|up|down")
  local Input = R.class("Input")
  Input.constructor = function(self, dom)
    self.dom = dom
    self.keys = R.Set.new()
    self.prev = R.Set.new()
    self.now = R.Set.new()
    self.virtual = R.Map.new()
    self.fresh = R.Set.new()
    self.over = R.Set.new()
    self.quick = R.Set.new()
    self.late = R.Set.new()
    self.vMove = { x = 0, y = 0 }
    self.vLook = { x = 0, y = 0 }
    self.mouse = { x = 0, y = 0 }
    self.move = { x = 0, y = 0 }
    self.look = { x = 0, y = 0 }
    self.sensitivity = 1
    self.invertY = false
    self.locked = false
    self.enabled = true
    self.mouseButtons = R.Set.new()
    self.wheel = 0
    self.phone = false
    self.dragging = false
    self.lastDevice = "kbm"
    W.addEventListener(nil, "keydown", function(_, e)
      if (e.target or 0) ~= 0 and (e.target.tagName == "INPUT" or e.target.tagName == "TEXTAREA") then
        return
      end
      if R.includes(({ "Tab", "Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Backquote" }), e.code) then
        e:preventDefault()
      end
      if not T(self.keys:has(e.code)) then
        self.quick:add(e.code)
      end
      self.keys:add(e.code)
      self.late:delete(e.code)
      self.lastDevice = "kbm"
    end)
    W.addEventListener(nil, "keyup", function(_, e)
      if T(self.quick:has(e.code)) then
        self.late:add(e.code)
      else
        self.keys:delete(e.code)
      end
    end)
    W.addEventListener(nil, "blur", function(_)
      self.keys:clear()
      self.mouseButtons:clear()
      self.quick:clear()
      self.late:clear()
    end)
    W.addEventListener(nil, "mousemove", function(_, e)
      if self.locked or (T(self.phone) and self.dragging and e.buttons) then
        self.mouse.x += if T(e.movementX) then e.movementX else 0
        self.mouse.y += if T(e.movementY) then e.movementY else 0
      end
    end)
    W.addEventListener(nil, "mousedown", function(_, e)
      if self.locked then
        self.mouseButtons:add(e.button)
        self.quick:add(e.button)
        self.late:delete(e.button)
      end
      self.dragging = not ((e.target or 0) ~= 0 and T(e.target.closest) and T(e.target:closest(".phone")))
    end)
    W.addEventListener(nil, "mouseup", function(_, e)
      if T(self.quick:has(e.button)) then
        self.late:add(e.button)
      else
        self.mouseButtons:delete(e.button)
      end
    end)
    W.addEventListener(nil, "wheel", function(_, e) self.wheel += math.sign(e.deltaY) end, { passive = true })
    W.document:addEventListener("pointerlockchange", function(_) self.locked = W.document.pointerLockElement == self.dom end)
  end
  Input.requestLock = function(self)
    if T(self.dom) and T(self.dom.requestPointerLock) and not self.locked then
      local _t1, _t2, _t3 = pcall(function()
        local p = self.dom:requestPointerLock({ unadjustedMovement = true })
        if T(p) and T(p.catch) then
          p:catch(function(_)
            local _t4, _t5, _t6 = pcall(function()
              self.dom:requestPointerLock()
            end)
            if not _t4 then
              local _ = _t5
            end
          end)
        end
      end)
      if not _t1 then
        local _ = _t2
        local _t7, _t8, _t9 = pcall(function()
          self.dom:requestPointerLock()
        end)
        if not _t7 then
          local __ = _t8
        end
      end
    end
  end
  Input.releaseLock = function(self)
    if T(W.document.pointerLockElement) then
      W.document:exitPointerLock()
    end
  end
  Input.setVirtual = function(self, action, down)
    if down then
      self.virtual:set(action, true)
      self.fresh:add(action)
      self.over:delete(action)
      self.lastDevice = "touch"
    elseif T(self.fresh:has(action)) then
      self.over:add(action)
    else
      self.virtual:set(action, false)
    end
  end
  Input.rawHeld = function(self, action)
    if T(self.virtual:get(action)) then
      return true
    end
    if action == "action" and T(self.mouseButtons:has(0)) then
      return true
    end
    if action == "interact" and T(self.mouseButtons:has(2)) then
      return true
    end
    local _t10 = if T(self.phone) then PHONE[action] else self.phone
    local ks = if T(_t10) then _t10 else KEYMAP[action]
    if T(ks) then
      for _, k in iter(ks) do
        if T(self.keys:has(k)) then
          return true
        end
      end
    end
    if T(self.pad) and T(self.pad.held:has(action)) then
      return true
    end
    return false
  end
  Input.held = function(self, action) return self.enabled and self.now:has(action) end
  Input.pressed = function(self, action)
    local _t11 = self.enabled and self.now:has(action)
    return if T(_t11) then not T(self.prev:has(action)) else _t11
  end
  Input.menuPressed = function(self, action)
    local _t12 = self.now:has(action)
    return if T(_t12) then not T(self.prev:has(action)) else _t12
  end
  Input.consume = function(self, action) self.prev:add(action) end
  Input.pollPad = function(self)
    local pads = if T(W.navigator.getGamepads) then W.navigator:getGamepads() else {}
    local gp = if T(pads) then R.find(R.arr(pads, true), function(_, p) return if T(p) then p.connected else p end) else pads
    if not T(gp) then
      self.pad = nil
      return
    end
    local function dz(_, v) return if math.abs(v) < 0.15 then 0 else v end
    local function b(_, i) return gp.buttons[i + 1] and gp.buttons[i + 1].pressed end
    local held = R.Set.new()
    if T(b(nil, 0)) then
      held:add("jump")
    end
    if T(b(nil, 1)) then
      held:add("crouch")
    end
    if T(b(nil, 2)) then
      held:add("interact")
    end
    if T(b(nil, 3)) then
      held:add("vehicle")
    end
    if T(b(nil, 5)) or T(b(nil, 10)) then
      held:add("sprint")
    end
    if T(b(nil, 7)) then
      held:add("action")
    end
    if T(b(nil, 6)) then
      held:add("horn")
    end
    if T(b(nil, 9)) then
      held:add("pause")
    end
    if T(b(nil, 8)) then
      held:add("map")
    end
    if T(b(nil, 12)) then
      held:add("phone")
    end
    if T(b(nil, 11)) then
      held:add("camera")
    end
    if T(b(nil, 0)) then
      held:add("confirm")
    end
    if T(b(nil, 1)) then
      held:add("cancel")
    end
    if T(b(nil, 12)) then
      held:add("up")
    end
    if T(b(nil, 13)) then
      held:add("down")
    end
    if T(b(nil, 14)) then
      held:add("opt1")
      held:add("navL")
    end
    if T(b(nil, 15)) then
      held:add("opt2")
      held:add("navR")
    end
    if T(b(nil, 13)) then
      held:add("opt3")
    end
    if T(b(nil, 12)) then
      held:add("opt4")
    end
    if T(b(nil, 5)) then
      held:add("opt5")
    end
    if T(b(nil, 4)) then
      held:add("opt6")
    end
    if T(b(nil, 4)) then
      held:add("weapon")
    end
    local _t17 = held
    local _t13 = gp.axes[1]
    local _t18 = dz(nil, if T(_t13) then _t13 else 0)
    local _t14 = gp.axes[2]
    local _t19 = -dz(nil, if T(_t14) then _t14 else 0)
    local _t15 = gp.axes[3]
    local _t20 = dz(nil, if T(_t15) then _t15 else 0)
    local _t16 = gp.axes[4]
    self.pad = { held = _t17, mx = _t18, my = _t19, lx = _t20, ly = dz(nil, if T(_t16) then _t16 else 0) }
    if (R.size(held) or 0) ~= 0 or T(self.pad.mx) or (self.pad.my or 0) ~= 0 or T(self.pad.lx) or T(self.pad.ly) then
      self.lastDevice = "pad"
    end
  end
  Input.update = function(self, dt)
    self:pollPad()
    self.prev = self.now
    for _, a in iter(self.fresh) do
      self.prev:delete(a)
    end
    self.now = R.Set.new()
    for _, a in R.O_keys(KEYMAP) do
      if self:rawHeld(a) then
        self.now:add(a)
      end
    end
    if self:rawHeld("action") then
      self.now:add("action")
    end
    local mx = 0
    local my = 0
    if self:rawHeld("forward") then
      my += 1
    end
    if self:rawHeld("back") then
      my -= 1
    end
    if self:rawHeld("right") then
      mx += 1
    end
    if self:rawHeld("left") then
      mx -= 1
    end
    mx += self.vMove.x
    my += self.vMove.y
    if T(self.pad) then
      mx += self.pad.mx
      my += self.pad.my
    end
    local len_ = hypot(mx, my)
    if len_ > 1 then
      mx /= len_
      my /= len_
    end
    self.move.x = if self.enabled then mx else 0
    self.move.y = if self.enabled then my else 0
    local s = self.sensitivity
    local lx = self.mouse.x * 0.0022 * (s or nan) + self.vLook.x * 0.0052 * (s or nan)
    local ly = self.mouse.y * 0.0022 * (s or nan) + self.vLook.y * 0.0052 * (s or nan)
    if T(self.pad) then
      lx += self.pad.lx * 2.6 * (s or nan) * (dt or nan)
      ly += self.pad.ly * 2 * (s or nan) * (dt or nan)
    end
    if T(self.invertY) then
      ly = -ly
    end
    self.look.x = if self.enabled then clamp(nil, lx, -0.6, 0.6) else 0
    self.look.y = if self.enabled then clamp(nil, ly, -0.6, 0.6) else 0
    self.mouse.y = 0
    self.mouse.x = 0
    self.vLook.y = 0
    self.vLook.x = 0
    self.wheelDelta = self.wheel
    self.wheel = 0
    for _, a in iter(self.over) do
      self.virtual:set(a, false)
    end
    for _, k in iter(self.late) do
      self.keys:delete(k)
      self.mouseButtons:delete(k)
    end
    self.fresh:clear()
    self.over:clear()
    self.quick:clear()
    self.late:clear()
  end
  E.Input = Input
end
