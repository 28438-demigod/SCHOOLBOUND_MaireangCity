-- Made from the web game's src/ui/wheel.js by roblox/tools/build.mjs. Change that file, not this one.
--!nocheck
--!nolint
return function(R, M, W)
local E = M["ui/wheel"]
local len, ix, T, S, add, iter, nan = R.len, R.ix, R.T, R.S, R.add, R.iter, 0 / 0
local function round(x) return math.floor(x + 0.5) end
local function trunc(x) return x < 0 and math.ceil(x) or math.floor(x) end
local function hypot(a, b) return math.sqrt(a * a + b * b) end
local random = R.random
  local G = M["core/game"].G
  local WEAPONS = M["entities/arms"].WEAPONS
  local ICONS = M["ui/icons"].ICONS
  local R1 = 192
  local R0 = 84
  local GAP = 0.022
  local SLOW = 0.22
  local Wheel = R.class("Wheel")
  Wheel.constructor = function(self, root)
    self.on = false
    local _t1 = W.document:createElement("div")
    self.root = _t1
    local r = _t1
    r.className = "wheel hidden"
    root:appendChild(r)
    r:addEventListener("pointerdown", function(_, e)
      e:preventDefault()
      self.finger = e.pointerType ~= "mouse"
      local k = R.dyn(self, "at", e.clientX, e.clientY)
      if T(k) then
        self:hover(k)
      end
    end)
    r:addEventListener("pointermove", function(_, e)
      local k = R.dyn(self, "at", e.clientX, e.clientY)
      if T(k) then
        self:hover(k)
      end
    end)
    r:addEventListener("pointerup", function(_, e)
      local k = R.dyn(self, "at", e.clientX, e.clientY)
      if T(k) then
        self:pick(k)
      else
        self:close()
      end
    end)
    r:addEventListener("touchstart", function(_, e)
      e:preventDefault()
      e:stopPropagation()
    end, { passive = false })
  end
  Wheel.get_speed = function(self) return if T(self.on) and not G.online then SLOW else 1 end
  Wheel.get_slots = function(self) return R.O_keys(WEAPONS) end
  Wheel.open = function(self)
    if T(self.on) then
      return
    end
    self.on = true
    self.t = 0
    self.vy = 0
    self.vx = 0
    self.moved = false
    self.sel = nil
    local own = G.arms.owned
    local l = self:get_slots()
    local w = math.pi * 2 / len(l)
    local function pt(_, r, a) return R.toFixed((math.sin(a) * r), 1) .. " " .. R.toFixed((-math.cos(a) * r), 1) end
    self.root.innerHTML = "<svg viewBox=\"-200 -200 400 400\">" .. S(R.dyn(R.dyn(l, "map", function(_, k, i)
      local a0 = (i - 0.5) * w + GAP
      local a1 = (i + 0.5) * w - GAP
      local big = if w > (math.pi or nan) then 1 else 0
      local m = i * w
      local x = math.sin(m) * 137
      local y = -math.cos(m) * 137
      local has = R.includes(own, k)
      local n = if T(WEAPONS[ix(k)].load) and has then " · " .. S(R.index(G.state, WEAPONS[ix(k)].load)) else ""
      local _t3 = (if has then "" else " none")
      local _t4 = S(k)
      local _t5 = pt(nil, R1, a0)
      local _t6 = S(R1)
      local _t7 = S(R1)
      local _t8 = S(big)
      local _t9 = pt(nil, R1, a1)
      local _t10 = pt(nil, R0, a1)
      local _t11 = S(R0)
      local _t12 = S(R0)
      local _t13 = S(big)
      local _t14 = pt(nil, R0, a0)
      local _t15 = S(x - 31)
      local _t16 = S(y - 41)
      local _t2 = ICONS[ix(k)]
      return "<g class=\"seg" .. _t3 .. "\" data-k=\"" .. _t4 .. "\"><path class=\"s\" d=\"M" .. _t5 .. "A" .. _t6 .. " " .. _t7 .. " 0 " .. _t8 .. " 1 " .. _t9 .. "L" .. _t10 .. "A" .. _t11 .. " " .. _t12 .. " 0 " .. _t13 .. " 0 " .. _t14 .. "Z\"/>\n        <svg class=\"i\" x=\"" .. _t15 .. "\" y=\"" .. _t16 .. "\" width=\"62\" height=\"62\" viewBox=\"0 0 64 64\">" .. S(if T(_t2) then _t2 else "") .. "</svg><text x=\"" .. S(x) .. "\" y=\"" .. S(y + 40) .. "\">" .. (if has then S(WEAPONS[ix(k)].name) .. n else "ยังไม่มี") .. "</text></g>"
    end), "join", "")) .. "</svg><div class=\"mid\"><b></b><small></small></div>"
    self.segs = R.Map.new(R.map(R.arr(self.root:querySelectorAll(".seg"), true), function(_, e) return { e.dataset.k, e } end))
    self.root.classList:remove("hidden")
    W.document.body.classList:add("wheeling")
    self:hover(if R.includes(own, G.state.arm) then G.state.arm else "fist", true)
    G.audio:select()
  end
  Wheel.close = function(self)
    if not T(self.on) then
      return
    end
    self.on = false
    self.root.classList:add("hidden")
    W.document.body.classList:remove("wheeling")
  end
  Wheel.pick = function(self, k)
    if not R.includes(G.arms.owned, k) then
      G.audio:back()
      return
    end
    self:close()
    if k ~= G.state.arm then
      G.arms:use(k)
    else
      G.audio:click()
    end
  end
  Wheel.hover = function(self, k, quiet)
    if quiet == nil then
      quiet = false
    end
    if k == self.sel then
      return
    end
    self.sel = k
    for _, _t17 in iter(self.segs) do
      local id, e = _t17[1], _t17[2]
      e.classList:toggle("sel", id == k)
    end
    local has = R.includes(G.arms.owned, k)
    local _t18 = self.root:querySelectorAll(".mid > *")
    local b, s = _t18[1], _t18[2]
    b.textContent = WEAPONS[ix(k)].name
    s.textContent = if not has then "ซื้อได้ที่ห้องการงานอาชีพ 1" else if T(WEAPONS[ix(k)].load) then (if T(WEAPONS[ix(k)].pop) then S(WEAPONS[ix(k)].pop) .. " · " else "") .. "กระสุน " .. S(R.index(G.state, WEAPONS[ix(k)].load)) .. " " .. (if T(WEAPONS[ix(k)].pop) then "นัด" else "ลูก") else if k == "fist" then "ต่อยและเตะ" else "แรงกว่าหมัด 2 เท่า"
    if not quiet then
      G.audio:move()
    end
  end
  Wheel.toward = function(self, x, y)
    local n = len(self:get_slots())
    local a = math.atan2(x, -y)
    return self:get_slots()[math.fmod(round(a / (math.pi * 2 / n)) + n, n) + 1]
  end
  Wheel.at = function(self, cx, cy)
    local b = if T(self.root.firstChild) then self.root.firstChild:getBoundingClientRect() else self.root.firstChild
    if not T(b) then
      return nil
    end
    local x = R.num(cx) - b.left - b.width / 2
    local y = R.num(cy) - b.top - b.height / 2
    local d = hypot(x, y) / b.width * 400
    return if d > R0 * 0.75 and d < 212 then self:toward(x, y) else nil
  end
  Wheel.slide = function(self, cx, cy)
    local k = if T(self.on) then R.dyn(self, "at", cx, cy) else self.on
    if T(k) then
      self.moved = true
      self:hover(k)
    end
    return k
  end
  Wheel.update = function(self, dt)
    if not T(self.on) then
      return
    end
    local p = G.player
    local inp = G.input
    if T(G.ui.modal) or T(p.vehicle) or T(p.seat) or (p.down or 0) ~= 0 or not p.control or p.mount or p.climb or (p.roll or 0) ~= 0 or T(G.bout.on) or G.cutCam or G.mode ~= "play" then
      self:close()
      return
    end
    self.t += dt
    local lx = inp.look.x
    local ly = inp.look.y
    local own = G.arms.owned
    if T(inp:menuPressed("pause")) or T(inp:menuPressed("cancel")) then
      inp:consume("pause")
      inp:consume("cancel")
      self:close()
      return
    end
    if not G.touch and ((lx and lx ~= 0) or (ly and ly ~= 0)) then
      if T(inp.pad) and hypot(inp.pad.lx, inp.pad.ly) > 0.5 then
        self.vx = inp.pad.lx
        self.vy = inp.pad.ly
      else
        self.vx += lx * 2.2
        self.vy += ly * 2.2
      end
      local l = hypot(self.vx, self.vy)
      if l > 1 then
        self.vx /= l
        self.vy /= l
      end
      if l > 0.3 then
        local k = self:toward(self.vx, self.vy)
        if k ~= self.sel then
          self.moved = true
        end
        self:hover(k)
      end
    end
    if (inp.wheelDelta or 0) ~= 0 then
      self.moved = true
      local i = R.indexOf(own, self.sel)
      self:hover(own[math.fmod(i + inp.wheelDelta + len(own) * 9, len(own)) + 1])
    end
    do
      for i = 0, len(own) - 1 do
        if T(inp:pressed("opt" .. S(i + 1))) then
          inp:consume("opt" .. S(i + 1))
          self:pick(own[i + 1])
          return
        end
      end
    end
    local _t19 = inp:pressed("weapon")
    local again = if T(_t19) then (self.t or nan) > 0.05 else _t19
    local _t20 = inp:pressed("action")
    local _t21 = if T(_t20) then _t20 else inp:pressed("interact")
    local click = if T(_t21) then _t21 else inp:menuPressed("confirm")
    for _, a in { "weapon", "action", "interact", "confirm" } do
      inp:consume(a)
    end
    if T(again) or T(click) then
      self:pick(self.sel)
      return
    end
    if not G.touch and not T(inp:held("weapon")) and not self.let then
      self.let = true
      if (self.t or nan) > 0.28 and (self.moved or (self.t or nan) > 0.6) then
        self:pick(self.sel)
        return
      end
    end
    if T(inp:held("weapon")) then
      self.let = false
    end
    inp.look.y = 0
    inp.look.x = 0
  end
  R.getters(Wheel, { "speed" })
  E.Wheel = Wheel
end
