--!nocheck
-- Fingers, mouse, keys and pads -> the events of a web page (dom.luau), as the game's menus and controls await them.
-- E.connect(…) listens to Roblox; the functions before it can be called by a test as well.
return function(R, M, W)
local E = M["lib/input"]
local dom, gui = M["lib/dom"], M["lib/gui"]
local G = M["core/game"].G
local abs, sqrt = math.abs, math.sqrt
local doc = W.document
local stage -- the picture of the game itself, behind the menus: G.renderer.domElement
local function under(x, y) local n = gui.at(x, y) return if n == nil or n == dom.root or n == dom.body then (if G.renderer then G.renderer.domElement else dom.root) else n end

-- ------------------------------------------------------------ pointers --
local down = {} -- id -> { target, x, y, … } for each finger (and the mouse)
local hover -- what the mouse is over
local function common(a, b) local s = {} local n = a while n do s[n] = true n = n.parentNode end n = b while n do if s[n] then return n end n = n.parentNode end return nil end
local function touches(p, t) return { { identifier = p.id, clientX = p.x, clientY = p.y, target = t } } end
local function pointer(p, kind, t, extra) local e = { clientX = p.x, clientY = p.y, pointerId = p.id, pointerType = p.kind, button = p.button or 0, buttons = if p.down then 1 else 0, movementX = 0, movementY = 0 } if extra then for k, v in extra do e[k] = v end end return dom.fire(t, kind, e) end
local function scroller(n) while n do if n.s and n.s.scroll and n.L and n.L.full and n.L.full > n.L.h + 1 then return n end n = n.parentNode end return nil end
local slide -- a slider being moved
local function sliding(n, x)
  local b = n:getBoundingClientRect() if b.width < 1 then return end
  local lo, hi, step = tonumber(n.attrs.min) or 0, tonumber(n.attrs.max) or 100, tonumber(n.attrs.step) or 1
  local v = lo + math.clamp((x - b.left - 9) / (b.width - 18), 0, 1) * (hi - lo) v = lo + math.round((v - lo) / step) * step v = math.round(v * 1000) / 1000
  if tonumber(n.value) ~= v then n.value = v dom.fire(n, "input", {}) end
end
local function click(t, p)
  -- what a browser does by itself with a click
  local q = t while q do
    if q.tag == "input" and q.attrs.type == "checkbox" then q.checked = not q.checked dom.fire(q, "input", {}) dom.fire(q, "change", {}) break end
    if q.tag == "label" then local c = q:querySelector("input") if c and c ~= t and c.attrs.type == "checkbox" then c.checked = not c.checked dom.fire(c, "input", {}) dom.fire(c, "change", {}) end break end
    if q.tag == "summary" and q.parentNode and q.parentNode.tag == "details" then q.parentNode.open = not q.parentNode.open break end
    if q.tag == "button" and q.disabled then return end
    q = q.parentNode
  end
  -- something to write in: its name above it and what is beside it open the keyboard as well
  q = t while q do if q.classList and q.classList.s.field then local c = q:querySelector("input[type=text]") if c and W.P.write then W.P.write(c) end break end q = q.parentNode end
  dom.fire(t, "click", { clientX = p.x, clientY = p.y, button = 0, pointerType = p.kind })
  if (G.renderer and t == G.renderer.domElement) then G.audio:init() if G.running and not G.ui.modal and not G.touch then G.input:requestLock() end end
end
function E.begin(id, x, y, kind, button)
  local t = under(x, y) local p = { id = id, x = x, y = y, x0 = x, y0 = y, kind = kind, button = button, down = true, t = t, at = W.now() }
  if kind == "mouse" and doc.pointerLockElement then dom.fire(doc.pointerLockElement, "mousedown", { button = button, clientX = x, clientY = y }) p.locked = true down[id] = p return end
  down[id] = p dom.pressed = t dom.dirty(t)
  local e1 = pointer(p, "pointerdown", t)
  if kind == "touch" then local e = dom.fire(t, "touchstart", { changedTouches = touches(p, t), touches = touches(p, t) }) p.still = e.defaultPrevented else dom.fire(t, "mousedown", { button = button, clientX = x, clientY = y }) end
  if t.tag == "input" and t.attrs.type == "range" then slide = { t, id } sliding(t, x) end
  if dom.focused and dom.focused ~= t and dom.focused.tag == "input" then dom.focused:blur() end
  p.scroll = scroller(t)
end
function E.move(id, x, y, kind)
  local p = down[id]
  if slide and slide[2] == id then sliding(slide[1], x) end
  if not p then -- the mouse, with nothing pressed
    if kind ~= "mouse" or doc.pointerLockElement then return end
    local t = under(x, y) p = { id = id, x = x, y = y, kind = kind }
    if t ~= hover then
      local old, new = {}, {} local n = hover while n do old[n] = true n = n.parentNode end n = t while n do new[n] = true n = n.parentNode end
      -- (enter and leave do not go up: each one gets its own)
      for n in old do if not new[n] then local f = n._onpointerleave if f then R.try(f, nil, { clientX = x, clientY = y, pointerType = kind }) end for _, f in n.on.pointerleave or {} do R.try(f, nil, { clientX = x, clientY = y, pointerType = kind }) end end end
      for n in new do if not old[n] then local f = n._onpointerenter if f then R.try(f, nil, { clientX = x, clientY = y, pointerType = kind }) end for _, f in n.on.pointerenter or {} do R.try(f, nil, { clientX = x, clientY = y, pointerType = kind }) end end end
      if hover then dom.dirty(hover) end hover = t dom.hovered = t dom.dirty(t)
    end
    pointer(p, "pointermove", t) return
  end
  if p.locked then return end
  local dx, dy = x - p.x, y - p.y p.x = x p.y = y
  if not p.gone and p.scroll and abs(y - p.y0) > 10 and dom.capture[id] == nil then p.gone = true pointer(p, "pointercancel", p.t) if kind == "touch" then dom.fire(p.t, "touchcancel", { changedTouches = touches(p, p.t) }) end end
  if p.gone then return end
  local cap = dom.capture[id] local t = cap or p.t if kind == "mouse" and not cap then t = under(x, y) end
  pointer(p, "pointermove", t, { movementX = dx, movementY = dy })
  if kind == "touch" then dom.fire(p.t, "touchmove", { changedTouches = touches(p, p.t), touches = touches(p, p.t) }) else dom.fire(t, "mousemove", { movementX = dx, movementY = dy, buttons = 1, clientX = x, clientY = y }) end
end
function E.finish(id, x, y, kind, off)
  local p = down[id] down[id] = nil if not p then return end
  if p.locked then dom.fire(G.renderer.domElement, "mouseup", { button = p.button, clientX = x, clientY = y }) return end
  p.x = x p.y = y p.down = false
  if dom.pressed then local q = dom.pressed dom.pressed = nil dom.dirty(q) end
  if slide and slide[2] == id then local s = slide[1] slide = nil dom.fire(s, "change", {}) end
  local cap = dom.capture[id] dom.capture[id] = nil
  if p.gone then return end
  if off then pointer(p, "pointercancel", cap or p.t) if kind == "touch" then dom.fire(p.t, "touchcancel", { changedTouches = touches(p, p.t) }) end return end
  local t = under(x, y)
  pointer(p, "pointerup", cap or (if kind == "touch" then p.t else t))
  local still = p.still
  if kind == "touch" then local e = dom.fire(p.t, "touchend", { changedTouches = touches(p, p.t), touches = {} }) still = still or e.defaultPrevented else dom.fire(t, "mouseup", { button = p.button, clientX = x, clientY = y }) end
  if still then return end
  if p.button == 1 or p.button == 2 then if p.button == 2 then dom.fire(t, "contextmenu", { clientX = x, clientY = y, pointerType = kind }) end return end
  if kind == "touch" and sqrt((x - p.x0) ^ 2 + (y - p.y0) ^ 2) > 18 then return end
  local c = common(p.t, t) if c and p.t.isConnected or (c and c == (G.renderer and G.renderer.domElement)) then click(c, p) end
end
-- a finger held on something for half a second: what a phone's browser calls `contextmenu`
function E.frame()
  local now = W.now()
  for _, p in down do if p.kind == "touch" and not p.long and not p.gone and not p.still and now - p.at > 520 and abs(p.x - p.x0) + abs(p.y - p.y0) < 12 then p.long = true dom.fire(p.t, "contextmenu", { clientX = p.x, clientY = p.y, pointerType = "touch" }) end end
  -- (a finger that is gone although Roblox never told so: else what it pressed would stay pressed)
  local gone for _, p in down do local s = p.o and p.o.UserInputState if s and (s == Enum.UserInputState.End or s == Enum.UserInputState.Cancel) then gone = gone or {} table.insert(gone, p) end end
  if gone then for _, p in gone do E.finish(p.id, p.x, p.y, p.kind, p.o.UserInputState == Enum.UserInputState.Cancel) end end
end
-- the mouse while it is held in the middle of the screen
function E.look(dx, dy) if doc.pointerLockElement then dom.fire(nil, "mousemove", { movementX = dx, movementY = dy, buttons = 0 }) end end
function E.wheel(up) dom.fire(under(E.mx or 0, E.my or 0), "wheel", { deltaY = if up > 0 then -1 else 1 }) end

-- ---------------------------------------------------------------- keys --
local CODE = { Up = "ArrowUp", Down = "ArrowDown", Left = "ArrowLeft", Right = "ArrowRight", Return = "Enter", KeypadEnter = "NumpadEnter", LeftShift = "ShiftLeft", RightShift = "ShiftRight", LeftControl = "ControlLeft", RightControl = "ControlRight", Backquote = "Backquote", Escape = "Escape", Tab = "Tab", Space = "Space", Backspace = "Backspace", Delete = "Delete" }
for i, n in { "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine" } do CODE[n] = "Digit" .. i CODE["Keypad" .. n] = "Numpad" .. i end CODE.Zero = "Digit0"
for c = 65, 90 do CODE[string.char(c)] = "Key" .. string.char(c) end
local KEY = { ArrowUp = "ArrowUp", ArrowDown = "ArrowDown", ArrowLeft = "ArrowLeft", ArrowRight = "ArrowRight", Enter = "Enter", NumpadEnter = "Enter", Space = " ", Escape = "Escape", Tab = "Tab", Backspace = "Backspace" }
function E.key(name, on)
  local code = CODE[name] if not code then return end
  local t = dom.focused or dom.body local key = KEY[code] or string.lower(string.sub(code, -1))
  local e = dom.fire(t, if on then "keydown" else "keyup", { code = code, key = key })
  -- a button that is chosen answers to Enter and to the space bar
  if on and not e.defaultPrevented and (code == "Enter" or code == "Space") and dom.focused and dom.focused.tag == "button" then click(dom.focused, { x = 0, y = 0, kind = "mouse" }) end
end
function E.leave() for id, p in table.clone(down) do E.finish(id, p.x, p.y, p.kind, true) end dom.fire(nil, "blur", {}) end

-- ------------------------------------------------------- pointer lock ----
dom.FN.requestPointerLock = function(self) if W.P.touch then return nil end rawset(doc, "pointerLockElement", self) if W.P.lock then W.P.lock(true) end for _, p in table.clone(down) do down[p.id] = nil end dom.fire(nil, "pointerlockchange", {}) return nil end
rawset(doc, "exitPointerLock", function() if doc.pointerLockElement then rawset(doc, "pointerLockElement", nil) if W.P.lock then W.P.lock(false) end dom.fire(nil, "pointerlockchange", {}) end end)

-- ----------------------------------------------------------------- pad --
local BUTTONS = { ButtonA = 0, ButtonB = 1, ButtonX = 2, ButtonY = 3, ButtonL1 = 4, ButtonR1 = 5, ButtonL2 = 6, ButtonR2 = 7, ButtonSelect = 8, ButtonStart = 9, ButtonL3 = 10, ButtonR3 = 11, DPadUp = 12, DPadDown = 13, DPadLeft = 14, DPadRight = 15 }
local pad
W.navigator.getGamepads = function() return if pad then { pad } else {} end
function E.pad(name, on, x, y)
  if not pad then pad = { connected = true, buttons = {}, axes = { 0, 0, 0, 0 } } for i = 1, 16 do pad.buttons[i] = { pressed = false } end end
  if name == "Thumbstick1" then pad.axes[1] = x pad.axes[2] = -y elseif name == "Thumbstick2" then pad.axes[3] = x pad.axes[4] = -y
  elseif BUTTONS[name] then pad.buttons[BUTTONS[name] + 1].pressed = on end
end
function E.noPad() pad = nil end

-- -------------------------------------------------------------- Roblox --
-- `all`: a frame as large as the whole screen. Roblox counts a finger's place from where its own bar and the notch end,
-- and the game reaches out beyond them: the frame's AbsolutePosition says how far (and that changes when the phone is turned).
E.taps = {} -- the last few of them, for the page that tells what is wrong (lib/report.luau)
-- To be sure of that the screen also lies in strips, and Roblox itself tells on which of them a finger came down (`strip`: from
-- `a` to `b` of the width or the height). Each finger leaves less room for a mistake. As long as none is possible nothing is
-- changed; else the difference is made good from then on. (What does not go with the fingers before is only believed when the
-- next one says the same.)
local off = { X = { -1e9, 1e9, 0 }, Y = { -1e9, 1e9, 0 } } E.off = off
local slid = setmetatable({}, { __mode = "k" }) -- fingers that have moved: what they come upon then tells nothing
function E.strip(o, all, axis, a, b)
  local t = o.UserInputType if t ~= Enum.UserInputType.Touch and t ~= Enum.UserInputType.MouseButton1 or o.UserInputState == Enum.UserInputState.Change or slid[o] then return end
  local q, size, at = off[axis], all.AbsoluteSize[axis], o.Position[axis] - all.AbsolutePosition[axis] if size < 50 then return end
  local lo, hi = a * size - at, b * size - at -- (what has to be added, at least and at most)
  if lo > q[2] + 1 or hi < q[1] - 1 then
    local w = q[4] if not w or lo > w[2] + 1 or hi < w[1] - 1 then q[4] = { lo, hi } return end
    q[1], q[2] = w[1], w[2]
  end
  q[1], q[2], q[4] = math.max(q[1], lo), math.min(q[2], hi), nil q[3] = if q[1] > 2 or q[2] < -2 then (q[1] + q[2]) / 2 else 0
end
function E.anew() for _, q in off do q[1], q[2], q[3], q[4] = -1e9, 1e9, 0, nil end end -- (the phone was turned)
function E.connect(UIS, all, menu, bar) -- menu(): is Roblox's own open? bar(x): is a Roblox button at x, in the bar at the top?
  local I, S = Enum.UserInputType, Enum.UserInputState local function at(p) local s, o = W.scale, all.AbsolutePosition return (p.X - o.X + off.X[3]) / s, (p.Y - o.Y + off.Y[3]) / s end
  local ids, n = {}, 1
  local function cut(s) local e = utf8.offset(s, 17) return if utf8.len(s) and e then string.sub(s, 1, e - 1) else s end
  local function told(x, y, t) local s = if t then (if t.id and t.id ~= "" then "#" .. t.id elseif t.className and t.className ~= "" then "." .. string.match(t.className, "%S+") else t.tag or "?") .. " " .. cut(tostring(t.textContent or "")) else "?" table.insert(E.taps, 1, { x, y, s }) E.taps[7] = nil end
  local MOUSE = { [I.MouseButton1] = 0, [I.MouseButton2] = 2, [I.MouseButton3] = 1 }
  -- What Roblox has made use of itself (`taken`) is only not meant for the game when it was its own menu, or one of its
  -- buttons in the bar at the top (above 0). Anything else is ours, whatever Roblox thinks of it.
  local function theirs(o, taken) if not taken then return false end if menu and menu() then return true end if W.P.net and W.P.net.over(o.Position) then return true end return o.Position.Y < 0 and (bar == nil or bar(o.Position.X - all.AbsolutePosition.X + off.X[3])) end
  UIS.InputBegan:Connect(function(o, taken)
    local t = o.UserInputType
    if (t == I.Touch or MOUSE[t]) and theirs(o, taken) then local x, y = at(o.Position) told(x, y, { tag = "(Roblox)" }) return end
    if t == I.Touch then if not G.touch then W.P.touch = true M["main"].useTouch(nil) end n += 1 ids[o] = n local x, y = at(o.Position) E.begin(n, x, y, "touch", 0) told(x, y, down[n] and down[n].t) if down[n] then down[n].o = o end
    elseif MOUSE[t] then local x, y = at(o.Position) E.begin("m" .. MOUSE[t], x, y, "mouse", MOUSE[t])
    elseif t == I.Keyboard then if UIS:GetFocusedTextBox() == nil and not (taken and G.online) then E.key(o.KeyCode.Name, true) end -- (taken: written into Roblox's chat)
    elseif string.sub(t.Name, 1, 7) == "Gamepad" then E.pad(o.KeyCode.Name, true, o.Position.X, o.Position.Y) end
  end)
  UIS.InputChanged:Connect(function(o)
    local t = o.UserInputType
    if t == I.Touch then slid[o] = true if ids[o] then local x, y = at(o.Position) E.move(ids[o], x, y, "touch") end
    elseif t == I.MouseMovement then
      if doc.pointerLockElement then E.look(o.Delta.X / W.scale, o.Delta.Y / W.scale)
      else local x, y = at(o.Position) E.mx = x E.my = y if down.m0 then E.move("m0", x, y, "mouse") else E.move("m", x, y, "mouse") end end
    elseif t == I.MouseWheel then E.wheel(o.Position.Z)
    elseif string.sub(t.Name, 1, 7) == "Gamepad" then E.pad(o.KeyCode.Name, nil, o.Position.X, o.Position.Y) end
  end)
  UIS.InputEnded:Connect(function(o)
    local t = o.UserInputType
    if t == I.Touch then local id = ids[o] ids[o] = nil if id then local x, y = at(o.Position) E.finish(id, x, y, "touch", o.UserInputState == S.Cancel) end
    elseif MOUSE[t] then if down["m" .. MOUSE[t]] then local x, y = at(o.Position) E.finish("m" .. MOUSE[t], x, y, "mouse") end
    elseif t == I.Keyboard then E.key(o.KeyCode.Name, false)
    elseif string.sub(t.Name, 1, 7) == "Gamepad" then E.pad(o.KeyCode.Name, false, 0, 0) end
  end)
  UIS.WindowFocusReleased:Connect(E.leave)
  UIS.GamepadDisconnected:Connect(E.noPad)
end
end
