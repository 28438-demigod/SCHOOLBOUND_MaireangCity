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
  local R1 = 192
  local R0 = 84
  local GAP = 0.022
  local SLOW = 0.22
  local ICON = R.ord({
    fist = "<path d=\"M14 31c0-3 2-5 5-5h1v-6c0-3 2-5 5-5 2 0 3 1 4 2 1-2 3-3 5-3s4 1 5 3c1-1 2-1 4-1 3 0 5 2 5 5v2c4 0 6 2 6 6v9c0 6-3 10-7 13v5H22v-6c-5-4-8-9-8-15z\"/><path class=\"cut\" d=\"M29 18v10M39 18v10M48 22v7M20 27c6-1 15 0 17 3 1 4-3 6-8 6\"/>",
    stick = "<g transform=\"rotate(45 32 32)\"><rect x=\"26.5\" y=\"1\" width=\"11\" height=\"42\" rx=\"2\"/><rect x=\"28\" y=\"44\" width=\"8\" height=\"18\" rx=\"2\"/><path class=\"cut\" d=\"M32 5v33M27 48h10M27 52.5h10M27 57h10\"/></g>",
    sling = "<path d=\"M29 62V42L15 22l1-12h6l0 11 10 13 10-13 0-11h6l1 12-14 20v20z\"/><path class=\"line\" d=\"M19 14C20 4 44 4 45 14\"/><rect x=\"26\" y=\"4\" width=\"12\" height=\"6\" rx=\"3\"/>",
    popgun = "<g transform=\"rotate(45 32 32)\"><rect x=\"25\" y=\"-2\" width=\"14\" height=\"46\" rx=\"3\"/><rect x=\"29.5\" y=\"44\" width=\"5\" height=\"13\"/><rect x=\"25\" y=\"57\" width=\"14\" height=\"7\" rx=\"3\"/><path class=\"cut\" d=\"M25 5h14M25 19h14M25 35h14M32 23v8\"/></g>"
  }, "fist|stick|sling|popgun")
  local function svg(_, k)
    local _t1 = ICON[ix(k)]
    return if T(_t1) then _t1 else ""
  end
  local Wheel = R.class("Wheel")
  Wheel.constructor = function(self, root)
    self.on = false
    local _t2 = W.document:createElement("div")
    self.root = _t2
    local r = _t2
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
  Wheel.get_speed = function(self) return if self.on then SLOW else 1 end
  Wheel.get_slots = function(self) return R.O_keys(WEAPONS) end
  Wheel.open = function(self)
    if self.on then
      return
    end
    self.on = true
    self.t = 0
    self.vy = 0
    self.vx = 0
    self.moved = false
    self.sel = nil
    local own = G.arms:get_owned()
    local l = self:get_slots()
    local w = math.pi * 2 / len(l)
    local function pt(_, r, a) return R.toFixed((math.sin(a) * r), 1) .. " " .. R.toFixed((-math.cos(a) * r), 1) end
    self.root.innerHTML = "<svg viewBox=\"-200 -200 400 400\">" .. S(R.dyn(R.dyn(l, "map", function(_, k, i)
      local a0 = (i - 0.5) * w + GAP
      local a1 = (i + 0.5) * w - GAP
      local big = if w > math.pi then 1 else 0
      local m = i * w
      local x = math.sin(m) * 137
      local y = -math.cos(m) * 137
      local has = R.includes(own, k)
      local n = if T(WEAPONS[ix(k)].load) and has then " · " .. S(R.index(G.state, WEAPONS[ix(k)].load)) else ""
      return "<g class=\"seg" .. (if has then "" else " none") .. "\" data-k=\"" .. S(k) .. "\"><path class=\"s\" d=\"M" .. pt(nil, R1, a0) .. "A" .. S(R1) .. " " .. S(R1) .. " 0 " .. S(big) .. " 1 " .. pt(nil, R1, a1) .. "L" .. pt(nil, R0, a1) .. "A" .. S(R0) .. " " .. S(R0) .. " 0 " .. S(big) .. " 0 " .. pt(nil, R0, a0) .. "Z\"/>\n        <svg class=\"i\" x=\"" .. S(x - 31) .. "\" y=\"" .. S(y - 41) .. "\" width=\"62\" height=\"62\" viewBox=\"0 0 64 64\">" .. S(svg(nil, k)) .. "</svg><text x=\"" .. S(x) .. "\" y=\"" .. S(y + 40) .. "\">" .. (if has then S(WEAPONS[ix(k)].name) .. n else "ยังไม่มี") .. "</text></g>"
    end), "join", "")) .. "</svg><div class=\"mid\"><b></b><small></small></div>"
    self.segs = R.Map.new(R.map(R.arr(self.root:querySelectorAll(".seg"), true), function(_, e) return { e.dataset.k, e } end))
    self.root.classList:remove("hidden")
    W.document.body.classList:add("wheeling")
    self:hover(if R.includes(own, G.state.arm) then G.state.arm else "fist", true)
    G.audio:select()
  end
  Wheel.close = function(self)
    if not self.on then
      return
    end
    self.on = false
    self.root.classList:add("hidden")
    W.document.body.classList:remove("wheeling")
  end
  Wheel.pick = function(self, k)
    if not R.includes(G.arms:get_owned(), k) then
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
    for _, _t3 in iter(self.segs) do
      local id, e = _t3[1], _t3[2]
      e.classList:toggle("sel", id == k)
    end
    local has = R.includes(G.arms:get_owned(), k)
    local _t4 = self.root:querySelectorAll(".mid > *")
    local b, s = _t4[1], _t4[2]
    b.textContent = WEAPONS[ix(k)].name
    s.textContent = if not has then "ซื้อได้ที่ห้องการงานอาชีพ 1" else if T(WEAPONS[ix(k)].load) then (if k == "popgun" then "สองนัดจอด · " else "") .. "กระสุน " .. S(R.index(G.state, WEAPONS[ix(k)].load)) .. " " .. (if k == "popgun" then "นัด" else "ลูก") else if k == "fist" then "ต่อยและเตะ" else "แรงกว่าหมัด 2 เท่า"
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
    local x = cx - b.left - b.width / 2
    local y = cy - b.top - b.height / 2
    local d = hypot(x, y) / b.width * 400
    return if d > R0 * 0.75 and d < 212 then self:toward(x, y) else nil
  end
  Wheel.slide = function(self, cx, cy)
    local k = self.on and R.dyn(self, "at", cx, cy)
    if T(k) then
      self.moved = true
      self:hover(k)
    end
    return k
  end
  Wheel.update = function(self, dt)
    if not self.on then
      return
    end
    local p = G.player
    local inp = G.input
    if T(G.ui.modal) or (p.vehicle or 0) ~= 0 or T(p.seat) or (p.down or 0) ~= 0 or not p.control or p.mount or p.climb or G.bout.on or G.cutCam or G.mode ~= "play" then
      self:close()
      return
    end
    self.t += dt
    local lx = inp.look.x
    local ly = inp.look.y
    local own = G.arms:get_owned()
    if T(inp:menuPressed("pause")) or T(inp:menuPressed("cancel")) then
      inp:consume("pause")
      inp:consume("cancel")
      self:close()
      return
    end
    if not G.touch and (lx ~= 0 or ly ~= 0) then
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
    if T(inp.wheelDelta) then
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
    local _t5 = inp:pressed("weapon")
    local again = if T(_t5) then self.t > 0.05 else _t5
    local _t6 = inp:pressed("action")
    local _t7 = if T(_t6) then _t6 else inp:pressed("interact")
    local click = if T(_t7) then _t7 else inp:menuPressed("confirm")
    for _, a in { "weapon", "action", "interact", "confirm" } do
      inp:consume(a)
    end
    if T(again) or T(click) then
      self:pick(self.sel)
      return
    end
    if not G.touch and not T(inp:held("weapon")) and not self.let then
      self.let = true
      if self.t > 0.28 and (self.moved or self.t > 0.6) then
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
  E.Wheel = Wheel
end
