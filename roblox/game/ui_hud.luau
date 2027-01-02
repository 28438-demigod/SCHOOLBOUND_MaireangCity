-- Made from the web game's src/ui/hud.js by roblox/tools/build.mjs. Change that file, not this one.
--!nocheck
--!nolint
return function(R, M, W)
local E = M["ui/hud"]
local len, ix, T, S, add, iter, nan = R.len, R.ix, R.T, R.S, R.add, R.iter, 0 / 0
local function round(x) return math.floor(x + 0.5) end
local function trunc(x) return x < 0 and math.ceil(x) or math.floor(x) end
local function hypot(a, b) return math.sqrt(a * a + b * b) end
local random = R.random
  local THREE = M["lib/three"]
  local G = M["core/game"].G
  local el = M["core/util"].el
  local fmtMoney = M["core/util"].fmtMoney
  local clamp = M["core/util"].clamp
  local drawl = M["core/util"].drawl
  local lisp = M["core/util"].lisp
  local BOUNDS = M["world/campus"].MAP
  local DAYS = M["game/clock"].DAYS
  local DAY_COLORS = M["game/clock"].DAY_COLORS
  local FONT = M["lib/textures"].FONT
  local WEAPONS = M["entities/arms"].WEAPONS
  local ICONS = M["ui/icons"].ICONS
  local pic = M["ui/icons"].pic
  local paint = M["ui/icons"].paint
  local art = M["ui/icons"].art
  local MAP_SCALE = 2
  local WAY_VIEW = R.ord({ x0 = -150, x1 = 1420, z0 = -1400, z1 = 190 }, "x0|x1|z0|z1")
  local SCHOOL_VIEW = R.ord({ x0 = -112, x1 = 112, z0 = -142, z1 = 100 }, "x0|x1|z0|z1")
  local proj = THREE.Vector3.new()
  local LISP = R.Set.new({ "ครูพิณ", "ครูแต๋น" })
  local function slowly(_, sp)
    local l = R.dyn(sp.text, "match", R.re(".[\\u0e31\\u0e34-\\u0e3a\\u0e47-\\u0e4e]*", "gu")) or {}
    return R.join(R.slice(l, 0, math.ceil((sp.dur - sp.t) * 9) + 7), "")
  end
  local HUD = R.class("HUD")
  HUD.constructor = function(self, root)
    self.root = el(nil, "div", "", "")
    self.root.id = "hud"
    root:appendChild(self.root)
    local h = self.root
    self.stinkEl = el(nil, "div", "stink")
    h:appendChild(self.stinkEl)
    self.radarWrap = el(nil, "div", "radar-wrap")
    self.radar = el(nil, "div", "radar")
    self.radarCanvas = W.document:createElement("canvas")
    self.radarCanvas.height = 256
    self.radarCanvas.width = 256
    self.radar:appendChild(self.radarCanvas)
    self.radarWrap:appendChild(self.radar)
    local bars = el(nil, "div", "bars")
    self.hpBar = el(nil, "div", "bar hp", "<i></i>")
    self.stBar = el(nil, "div", "bar st", "<i></i>")
    bars:append(self.hpBar, self.stBar)
    self.radarWrap.classList:add("interactive")
    self.radarWrap:addEventListener("click", function(_) return G.ui:openMap() end)
    h:appendChild(self.radarWrap)
    self.tr = el(nil, "div", "topright")
    self.clockEl = el(nil, "div", "clock")
    self.dayEl = el(nil, "div", "dayline thin-outline")
    self.periodEl = el(nil, "div", "periodline thin-outline")
    self.moneyEl = el(nil, "div", "money")
    self.starsEl = el(nil, "div", "stars")
    do
      for i = 0, 4 do
        self.starsEl:appendChild(el(nil, "span", "s", "★"))
      end
    end
    self.conductEl = el(nil, "div", "conduct thin-outline")
    self.armEl = el(nil, "div", "armline")
    self.tr:append(self.clockEl, self.moneyEl, bars, self.starsEl, self.dayEl, self.periodEl, self.conductEl, self.armEl)
    h:appendChild(self.tr)
    self.objEl = el(nil, "div", "objective outline hidden")
    self.subEl = el(nil, "div", "subtitle outline hidden")
    self.promptEl = el(nil, "div", "prompt hidden")
    self.cross = el(nil, "div", "crosshair")
    self.notifyEl = el(nil, "div", "notify-stack")
    self.timerEl = el(nil, "div", "timer outline hidden")
    self.speedo = el(nil, "div", "speedo outline hidden")
    self.bannerEl = el(nil, "div", "banner hidden")
    self.bubbles = el(nil, "div", "bubbles")
    self.dmg = el(nil, "div", "dmgflash")
    self.fadeEl = el(nil, "div", "fade")
    h:append(self.bubbles, self.objEl, self.subEl, self.promptEl, self.cross, self.notifyEl, self.timerEl, self.speedo, self.bannerEl, self.dmg)
    root:appendChild(self.fadeEl)
    self.bubblePool = {}
    self.subT = 0
    self.bannerT = 0
    self.lastMoney = nil
    self.mapCanvas = nil
    self.blips = {}
    self.waypoint = nil
    self.route = nil
    self.routeT = 0
    self.visible = true
  end
  HUD.notify = function(self, html, kind, time_)
    if kind == nil then
      kind = ""
    end
    if time_ == nil then
      time_ = 3.5
    end
    local n = el(nil, "div", "notify " .. kind, html)
    self.notifyEl:appendChild(n)
    while len(self.notifyEl.children) > 4 do
      self.notifyEl:removeChild(self.notifyEl.firstChild)
    end
    W.setTimeout(nil, function(_)
      n.style.transition = "opacity .4s"
      n.style.opacity = "0"
      W.setTimeout(nil, function(_) return n:remove() end, 450)
    end, time_ * 1000)
  end
  HUD.objective = function(self, html)
    if not (html and html ~= "") then
      self.objEl.classList:add("hidden")
      self.objText = ""
      return
    end
    self.objText = html
    self.objEl.innerHTML = art(nil, html)
    self.objEl.classList:remove("hidden")
  end
  HUD.subtitle = function(self, who, text, time_)
    if time_ == nil then
      time_ = 3.5
    end
    self.subEl.innerHTML = (if T(who) then "<span class=\"who\">" .. S(who) .. ":</span> " else "") .. S(art(nil, text))
    self.subEl.classList:remove("hidden")
    self.subT = time_
    local words = R.replace(text, R.re("\\s*<span class=\"skip\">.*$", ""), "")
    local v = self.voice
    local n = if T(who) and T(words) and G.npcs and who ~= G.state.name then G.npcs:speaker(who) else nil
    if T(n) and n.name ~= who then
      who = n.name
      self.subEl:querySelector(".who").textContent = S(who) .. ":"
    end
    local dull = who ~= G.state.name and (if T(n) then n.def.lisp else LISP:has(who))
    if T(dull) then
      local t = lisp(nil, words)
      self.subEl.innerHTML = "<span class=\"who\">" .. S(who) .. ":</span> " .. S(art(nil, R.replace(text, words, function(_) return t end)))
      words = t
    end
    if T(n) and (n.def.slow or 0) ~= 0 then
      local t = drawl(nil, words)
      self.subEl.innerHTML = "<span class=\"who\">" .. S(who) .. ":</span> " .. R.replace(text, words, t)
      words = t
      local _t1 = math.max(time_, len(t) * 0.13 + 1.5)
      time_ = _t1
      self.subT = _t1
    end
    if T(v) and v.n.speech == v.speech and not (v.n == n and v.speech.text == words) then
      v.n.speech = nil
    end
    if T(n) and not (T(n.speech) and n.speech.text == words) then
      n:say(words, time_)
    end
    self.voice = if T(n) then { n = n, speech = n.speech } else nil
    if T(n) then
      local map = self.radarWrap:getBoundingClientRect()
      local row = G.touchUI and G.touchUI.btns and G.touchUI.btns.pause
      local r = if T(row) then row:getBoundingClientRect() else row
      self.room = R.nul({ left = if (map.width or 0) ~= 0 and (map.top or nan) < W.innerHeight * 0.3 then map.right else 0, row = if T(r) and (r.width or 0) ~= 0 then r else nil }, "row")
    end
  end
  HUD.banner = function(self, big, small, _p2)
    if small == nil then
      small = ""
    end
    local _t3 = _p2
    if _t3 == nil then
      _t3 = {}
    end
    local fail = _t3.fail
    if fail == nil then
      fail = false
    end
    local time_ = _t3.time
    if time_ == nil then
      time_ = 3
    end
    self.bannerEl.innerHTML = "<div class=\"big" .. (if T(fail) then " fail" else "") .. "\">" .. S(art(nil, big)) .. "</div>" .. (if T(small) then "<div class=\"small outline\">" .. S(art(nil, small)) .. "</div>" else "")
    self.bannerEl.classList:remove("hidden")
    self.bannerEl.style.animation = "none"
    self.bannerEl.style.animation = ""
    self.bannerT = time_
  end
  HUD.timer = function(self, sec, warn_)
    if warn_ == nil then
      warn_ = false
    end
    if sec == nil then
      self.timerEl.classList:add("hidden")
      return
    end
    local m = math.floor((sec or nan) / 60)
    local s = math.floor(math.fmod(sec, 60))
    self.timerEl.textContent = S(m) .. ":" .. R.padStart(S(s), 2, "0")
    self.timerEl.classList:toggle("warn", warn_)
    self.timerEl.classList:remove("hidden")
  end
  HUD.fade = function(self, on) self.fadeEl.classList:toggle("on", on) end
  HUD.cut = function(self, sec)
    if sec == nil then
      sec = 0.2
    end
    local e = self.fadeEl
    local up = 0.14
    if T(e.animate) then
      self.cutting = e:animate({ { opacity = 1 }, { opacity = 1, offset = sec / (sec + up) }, { opacity = 0 } }, (sec + up) * 1000)
    end
  end
  HUD.flashDamage = function(self)
    self.dmg.classList:remove("on")
    self.dmg.classList:add("on")
  end
  HUD.flashStars = function(self)
    self.starsEl.classList:remove("pop")
    self.starsEl.classList:add("pop")
  end
  HUD.setVisible = function(self, v)
    self.visible = v
    self.root.style.display = if v then "" else "none"
  end
  HUD.update = function(self, dt)
    local p = G.player
    local st = G.state
    local clock = G.clock
    if not p then
      return
    end
    self.clockEl.textContent = clock:get_hhmm()
    local ph = clock:phase()
    self.dayEl.innerHTML = "<span style=\"color:" .. S(DAY_COLORS[ix(clock:get_dow())]) .. "\">●</span> วัน" .. S(DAYS[ix(clock:get_dow())]) .. (if T(clock.net) then "" else " · วันที่ " .. S(clock.day + 1))
    local subj = clock:subject()
    self.periodEl.textContent = S(ph.name) .. (if (subj and subj ~= "") then " · " .. S(subj) else if (clock:free() or 0) ~= 0 then " · ว่าง" else "")
    if st.money ~= self.lastMoney then
      if self.lastMoney ~= nil then
        local d = st.money - self.lastMoney
        self:notify((if d > 0 then "+" else "−") .. S(fmtMoney(nil, math.abs(d))), if d > 0 then "money" else "bad", 2)
      end
      self.lastMoney = st.money
      self.moneyEl.textContent = fmtMoney(nil, st.money)
    end
    local c = G.conduct
    R.forEach(R.arr(self.starsEl.children, true), function(_, s, i) return s.classList:toggle("on", (i or nan) < (c.stars or nan)) end)
    self.starsEl.classList:toggle("flash", (c.stars or nan) > 0 and not T(c.seen))
    self.starsEl.style.display = if (c.stars or nan) > 0 then "" else "none"
    self.conductEl.textContent = "ความประพฤติ " .. S(st.conduct) .. "/100"
    local arm = G.arms:inHand()
    local load = WEAPONS[ix(arm)].load
    local armHtml = S(pic(nil, WEAPONS[ix(arm)].icon)) .. (if T(load) then "<span><b" .. (if (R.index(st, load) or 0) ~= 0 then "" else " class=\"no\"") .. ">" .. S(R.index(st, load)) .. "</b></span>" else "")
    if armHtml ~= self._arm then
      self._arm = armHtml
      self.armEl.innerHTML = armHtml
    end
    self.hpBar.firstChild.style.width = S(p.health) .. "%"
    self.hpBar.classList:toggle("low", (p.health or nan) < 25)
    self.stBar.firstChild.style.width = S(p.stamina) .. "%"
    self.stBar.classList:toggle("pep", (p.pep or nan) > 0)
    if (self.subT or nan) > 0 then
      self.subT -= dt
      if (self.subT or nan) <= 0 then
        self.subEl.classList:add("hidden")
      end
    end
    if (self.bannerT or nan) > 0 then
      self.bannerT -= dt
      if (self.bannerT or nan) <= 0 then
        self.bannerEl.classList:add("hidden")
      end
    end
    local cur = G.interact.current
    local ball = if T(G.sports) and not T(p.vehicle) then G.sports:canUse(p) else nil
    if (T(cur) or (ball and ball ~= "")) and not G.touch then
      self.promptEl.innerHTML = if ball == "shoot" or not T(cur) then "<kbd>คลิกซ้าย</kbd> " .. S(({ shoot = "ชู้ตบาส", kick = "เตะบอล", bump = "ตีวอลเลย์", spike = "ตบวอลเลย์" })[ball]) else "<kbd>E</kbd> " .. (if T(cur.icon) then S(pic(nil, cur.icon, "in")) .. " " else "") .. S(cur.label)
      self.promptEl.classList:remove("hidden")
    elseif p:get_lookedAway() and not G.touch then
      self.promptEl.innerHTML = "<kbd>B</kbd> มองไปข้างหน้า"
      self.promptEl.classList:remove("hidden")
    else
      self.promptEl.classList:add("hidden")
    end
    self.cross.style.display = if (p.mode == "fp" or T(load)) and not T(p.vehicle) and not G.cutCam then "" else "none"
    self.cross.classList:toggle("aim", not not T(load))
    if T(p.vehicle) then
      self.speedo.innerHTML = S(round(math.abs(p.vehicle.speed) * 3.6)) .. "<small>กม./ชม. · " .. S(if (p.vehicle.broken or 0) ~= 0 then S(pic(nil, "spanner", "in")) .. " พังแล้ว" else if (p.vehicle.cond or nan) < 99 then S(pic(nil, "spanner", "in")) .. " สภาพ " .. S(math.ceil(p.vehicle.cond)) .. "%" else p.vehicle.name) .. "</small>"
      self.speedo.classList:remove("hidden")
    else
      self.speedo.classList:add("hidden")
    end
    self:updateBubbles()
    self:drawRadar(dt)
  end
  HUD.updateBubbles = function(self)
    local cam = G.camera
    local list = if G.npcs then G.npcs:speechList() else {}
    local v = self.voice
    local lead = if T(v) and v.n.speech == v.speech then v.n else nil
    if T(lead) then
      R.sort(list, function(_, a, b) return R.num(b == lead) - R.num(a == lead) end)
    end
    local W_ = W.innerWidth
    local H = W.innerHeight
    local menu = if T(lead) and T(G.talk) and G.talk.left ~= nil then G.talk.left else W_
    local used = 0
    for _, n in list do
      if used >= 4 then
        break
      end
      local d = n.pos:distanceTo(cam.position)
      if (d or nan) > (if T(n.def.loud) then 32 else 20) then
        continue
      end
      proj:set(n.pos.x, n.pos.y + n.model.H + 0.35, n.pos.z):project(cam)
      if proj.z > 1 or math.abs(proj.x) > 1.1 or (math.abs(proj.y) > 1.1 and n ~= lead) then
        continue
      end
      local b = self.bubblePool[used + 1]
      if not T(b) then
        b = el(nil, "div", "bubble")
        self.bubbles:appendChild(b)
        R.dyn(self.bubblePool, "push", b)
      end
      local html = "<b>" .. S(n.name) .. "</b>" .. S(if (n.def.slow or 0) ~= 0 then slowly(nil, n.speech) else n.speech.text)
      local s = clamp(nil, 8 / d, 0.65, 1.1) * (if T(n.def.loud) then 1.25 else 1)
      local at = (proj.x * 0.5 + 0.5) * W_
      local x = at
      local y = (-proj.y * 0.5 + 0.5) * H
      local right = menu
      local wide = 220
      local top = 6
      if n == lead then
        local _t4 = self.room
        local left = _t4.left
        local row = _t4.row
        if self.root.classList:contains("cine") then
          top += H * 0.09
        end
        if T(row) and (left and left ~= 0) and row.left - (left or nan) > 200 then
          right = math.min(right, row.left)
        elseif T(row) then
          top = math.max(top, add(row.bottom, 4))
        end
        wide = math.min(wide, math.floor((right - (left or nan) - 12) / s))
      end
      b.style.display = ""
      if b._h ~= html or b._m ~= wide then
        b.innerHTML = html
        b._h = html
        b._m = wide
        b.style.maxWidth = S(wide) .. "px"
        b._w = b.offsetWidth
        b._t = b.offsetHeight
      end
      if n == lead then
        local half = b._w * s / 2 + 6
        x = math.max(self.room.left + half, math.min(x, right - half))
        y = clamp(nil, y, b._t * s + top, math.max(b._t * s + top, H * 0.6))
      end
      b.style:setProperty("--tail", S(clamp(nil, (at - x) / s, 14 - b._w / 2, b._w / 2 - 14)) .. "px")
      b.style.transform = "translate(" .. S(x) .. "px, " .. S(y) .. "px) translate(-50%, -100%) scale(" .. S(s) .. ")"
      used += 1
    end
    do
      local i = used
      while i < len(self.bubblePool) do
        self.bubblePool[i + 1].style.display = "none"
        i += 1
      end
    end
  end
  HUD.buildMapCanvas = function(self)
    local W_ = (BOUNDS.x1 - BOUNDS.x0) * MAP_SCALE
    local H = (BOUNDS.z1 - BOUNDS.z0) * MAP_SCALE
    local c = W.document:createElement("canvas")
    c.width = W_
    c.height = H
    local g = c:getContext("2d")
    local function tx(_, x) return (R.num(x) - BOUNDS.x0) * MAP_SCALE end
    local function tz(_, z) return (R.num(z) - BOUNDS.z0) * MAP_SCALE end
    g.fillStyle = "#4f7a3f"
    g:fillRect(0, 0, W_, H)
    g.fillStyle = "rgba(30,70,30,.35)"
    do
      -- step 12
      for x = 0, math.ceil(W_) - 1, 12 do
        do
          local y = if math.fmod(x / 12, 2) ~= 0 then 6 else 0
          while y < H do
            g:fillRect(x, y, 4, 4)
            y += 12
          end
        end
      end
    end
    local world = G.world
    local cam = world.campus
    g.fillStyle = "#7fa860"
    g:beginPath()
    g:moveTo(tx(nil, cam.x0), tz(nil, cam.z0))
    g:lineTo(tx(nil, cam.x1), tz(nil, cam.z0))
    do
      -- step -4
      for x = cam.x1, cam.x0, -4 do
        g:lineTo(tx(nil, x), tz(nil, cam:zAt(x)))
      end
    end
    g:closePath()
    R.fill(g)
    for _, p in iter(world.map.polys) do
      g.fillStyle = p.color
      g:beginPath()
      R.forEach(p.pts, function(_, _p5, i)
        local x, z = _p5[1], _p5[2]
        return if T(i) then g:lineTo(tx(nil, x), tz(nil, z)) else g:moveTo(tx(nil, x), tz(nil, z))
      end)
      g:closePath()
      R.fill(g)
    end
    for _, l in iter(world.map.lines) do
      g.strokeStyle = l.color
      g.lineWidth = l.width * MAP_SCALE
      g.lineJoin = "round"
      g.lineCap = "round"
      g:beginPath()
      R.forEach(l.pts, function(_, _p6, i)
        local x, z = _p6[1], _p6[2]
        return if T(i) then g:lineTo(tx(nil, x), tz(nil, z)) else g:moveTo(tx(nil, x), tz(nil, z))
      end)
      g:stroke()
    end
    for _, b in iter(world.buildings) do
      g:save()
      g:translate(tx(nil, b.x), tz(nil, b.z))
      g:rotate(-b.rot)
      g.fillStyle = "rgba(0,0,0,.35)"
      g:fillRect(-b.hx * MAP_SCALE + 2, -b.hz * MAP_SCALE + 2, b.hx * 2 * MAP_SCALE, b.hz * 2 * MAP_SCALE)
      g.fillStyle = b.color
      g:fillRect(-b.hx * MAP_SCALE, -b.hz * MAP_SCALE, b.hx * 2 * MAP_SCALE, b.hz * 2 * MAP_SCALE)
      g.strokeStyle = "rgba(0,0,0,.5)"
      g.lineWidth = 1.5
      g:strokeRect(-b.hx * MAP_SCALE, -b.hz * MAP_SCALE, b.hx * 2 * MAP_SCALE, b.hz * 2 * MAP_SCALE)
      g:restore()
    end
    self.mapCanvas = c
    self.mapTx = tx
    self.mapTz = tz
  end
  HUD.drawWay = function(self, g, to, k, by)
    if by == nil then
      by = nil
    end
    local P = G.terrain.way.pts
    local function near(_, x, z, d) return not by or (math.abs(R.num(x) - by.x) < d and math.abs(R.num(z) - by.z) < d) end
    local function bar(_, x0, z0, x1, z1)
      local _t7 = to(nil, x0, z0)
      local a, b = _t7[1], _t7[2]
      local _t8 = to(nil, x1, z1)
      local c, d = _t8[1], _t8[2]
      g:beginPath()
      g:moveTo(a, b)
      g:lineTo(c, d)
      g:stroke()
    end
    if by and by.x < 250 then
      return
    end
    g.lineJoin = "round"
    g.lineCap = "round"
    g.strokeStyle = "#5a5a60"
    g.lineWidth = math.max(8 * k, 3)
    do
      -- step 3
      for i = 0, (len(P) - 1) - 1, 3 do
        local a = P[i + 1]
        local b = P[math.min(len(P) - 1, i + 3) + 1]
        if near(nil, R.index(a, 0), R.index(a, 1), 190) then
          bar(nil, R.index(a, 0), R.index(a, 1), R.index(b, 0), R.index(b, 1))
        end
      end
    end
    g.lineCap = "butt"
    for _, q in iter(G.world.map.blocks) do
      if near(nil, q.x, q.z, 150) then
        g.strokeStyle = q.color
        g.lineWidth = q.d * k
        bar(nil, q.x - q.hx * q.c, q.z + q.hx * q.s, q.x + q.hx * q.c, q.z - q.hx * q.s)
      end
    end
  end
  HUD.drawRadar = function(self, dt)
    if not T(self.mapCanvas) then
      self:buildMapCanvas()
    end
    local cv = self.radarCanvas
    local g = cv:getContext("2d")
    local S_ = cv.width
    local R_ = S_ / 2
    local p = G.player
    local pos = if T(p.vehicle) then p.vehicle.pos else p.pos
    local zoom = if T(p.vehicle) then 1 else 1.5
    local yaw = if G.cutCam then 0 else p.yaw
    g.fillStyle = "#3d5f33"
    g:fillRect(0, 0, S_, S_)
    g:save()
    g:translate(R_, R_)
    g:rotate(math.pi + yaw)
    g:scale(zoom, zoom)
    g:drawImage(self.mapCanvas, -self:mapTx(pos.x), -self:mapTz(pos.z))
    self:drawWay(g, function(_, x, z) return { (x - pos.x) * MAP_SCALE, (z - pos.z) * MAP_SCALE } end, MAP_SCALE, pos)
    g:restore()
    local function toR(_, x, z)
      local dx = (x - pos.x) * MAP_SCALE * zoom
      local dz = (z - pos.z) * MAP_SCALE * zoom
      local a = math.pi + yaw
      local c = math.cos(a)
      local s = math.sin(a)
      return R_ + dx * c - dz * s, R_ + dx * s + dz * c
    end
    self.routeT -= dt
    if self.waypoint and hypot(self.waypoint.x - pos.x, self.waypoint.z - pos.z) < 5 and math.abs((if (self.waypoint.y or 0) ~= 0 then self.waypoint.y else pos.y) - pos.y) < 4 then
      self.waypoint = nil
      self.routeT = 0
    end
    local target = self.waypoint or self.objTarget
    if target and (self.routeT or nan) <= 0 then
      local W_ = G.terrain.way
      local function past(_, q)
        local _t9 = W_
        _t9 = R.dyn(_t9, "at", q.x, q.z)
        if _t9 ~= nil then
          _t9 = _t9.s
        end
        return ((if _t9 ~= nil then _t9 else 0) or nan) > (W_.gate or nan)
      end
      if past(nil, target) ~= past(nil, pos) then
        local s = G.farm.stop.stand
        target = { x = s[1], y = s[2], z = s[3] }
      end
    end
    if target and (self.routeT or nan) <= 0 then
      self.routeT = 1
      local nav = G.world.nav
      local W_ = G.terrain.way
      local function far(_, q)
        local k = R.dyn(W_, "at", q.x, q.z)
        return if T(k) and (k.s or nan) > 30 then k.s else 0
      end
      local from = far(nil, pos)
      local to = far(nil, target)
      local A = if T(from) and not T(to) then { x = R.index(W_.pts[1], 0), y = 0, z = R.index(W_.pts[1], 1) } else pos
      local Z = if T(to) and not T(from) then { x = R.index(W_.pts[1], 0), y = 0, z = R.index(W_.pts[1], 1) } else target
      local way = {}
      if T(from) or T(to) then
        local d = if (from or nan) < (to or nan) then 1 else -1
        do
          local s = from
          while (to - s) * d > 0 do
            local q = W_:point(s)
            table.insert(way, { q.x, q.z })
            s += d * 16
          end
        end
      end
      if T(from) and T(to) then
        self.route = R.join_(true, way, false, { target.x, target.z })
      else
        local function close(_, q, dy)
          local i = nav:nearest(q.x, q.y or 0, q.z, dy)
          return if (i or nan) < 0 then nav:nearest(q.x, q.y or 0, q.z, 60) else i
        end
        local a = close(nil, A, 2.5)
        local b = close(nil, Z, 3)
        local path = nav:path(a, b)
        if not path and (b or nan) >= 0 then
          local met = R.Set.new({ b })
          local l = { b }
          do
            local i = 0
            while i < #l do
              for _, j in iter(nav.adj[ix(l[i + 1])]) do
                if not T(met:has(j)) then
                  met:add(j)
                  table.insert(l, j)
                end
              end
              i += 1
            end
          end
          local c = nav:nearest(A.x, A.y, A.z, 60, function(_, n) return met:has(n.id) end)
          path = nav:path(c, b)
        end
        self.route = if path then R.join_(true, if T(from) then way else {}, true, R.dyn(path, "map", function(_, i) return { nav.nodes[ix(i)].x, nav.nodes[ix(i)].z } end), true, if T(to) then way else {}, false, { target.x, target.z }) else nil
      end
    end
    if not target then
      self.route = nil
    end
    if T(self.route) then
      g.strokeStyle = if self.waypoint then "#c86bff" else "#ffd21f"
      g.lineWidth = 5
      g.lineJoin = "round"
      g.lineCap = "round"
      g:beginPath()
      g:moveTo(R_, R_)
      for _, _t10 in iter(self.route) do
        local x, z = _t10[1], _t10[2]
        local rx, ry = toR(nil, x, z)
        g:lineTo(rx, ry)
      end
      g:stroke()
    end
    local area = G.npcs and G.npcs:searching()
    local scale = MAP_SCALE * zoom
    local sneak = if (G.conduct or 0) ~= 0 then G.conduct.stars == 1 or G.conduct.stars == 2 else G.conduct
    if area then
      local rx, ry = toR(nil, area.x, area.z)
      g.fillStyle = "rgba(255,50,50,.16)"
      g.strokeStyle = "rgba(255,90,90," .. R.toFixed((0.55 + 0.3 * math.sin(G.time * 5)), 2) .. ")"
      g.lineWidth = 3
      g:beginPath()
      g:arc(rx, ry, area.r * scale, 0, math.pi * 2)
      R.fill(g)
      g:stroke()
    end
    if (sneak and sneak ~= 0) then
      for _, n in iter(G.npcs.list) do
        if not n.present or not G.npcs:looksOut(n) or math.abs(n.pos.x - pos.x) + math.abs(n.pos.z - pos.z) > 75 then
          continue
        end
        local rx, ry = toR(nil, n.pos.x, n.pos.z)
        local a = math.pi / 2 + math.pi + yaw - n.heading
        local wide = if n.type == "guard" then 1.2 else 1.55
        g.fillStyle = if n.state == "chase" then "rgba(255,70,70,.2)" else "rgba(110,170,255,.2)"
        g:beginPath()
        g:moveTo(rx, ry)
        g:arc(rx, ry, 15 * scale, a - wide, a + wide)
        g:closePath()
        R.fill(g)
      end
    end
    if G.npcs then
      for _, n in iter(G.npcs.list) do
        if not n.present then
          continue
        end
        local pursuer = n.state == "chase"
        local staff = n.type == "teacher" or n.type == "discipline" or n.type == "director" or n.type == "office"
        if not pursuer and not staff then
          continue
        end
        local rx, ry = toR(nil, n.pos.x, n.pos.z)
        if (rx - R_) ^ 2 + (ry - R_) ^ 2 > (R_ - 6) ^ 2 then
          continue
        end
        g.fillStyle = if pursuer then if math.fmod(math.floor(G.time * 4), 2) ~= 0 then "#ff3b3b" else "#3b6bff" else "rgba(90,150,255,.9)"
        g:beginPath()
        g:arc(rx, ry, if pursuer then 6 else 4, 0, math.pi * 2)
        R.fill(g)
        g.strokeStyle = "#000"
        g.lineWidth = 1
        g:stroke()
      end
    end
    local all = R.join_(true, self.blips, true, G.force:blips())
    if self.objTarget then
      table.insert(all, (R.merge(self.objTarget, { color = "#ffd21f", icon = "●", big = true })))
    end
    if self.waypoint then
      table.insert(all, (R.merge(self.waypoint, { color = "#c86bff", icon = "▼", big = true })))
    end
    for _, b in all do
      local rx, ry = toR(nil, b.x, b.z)
      local dx = rx - R_
      local dy = ry - R_
      local d = hypot(dx, dy)
      local edge = R_ - 12
      if d > edge then
        rx = R_ + dx / d * edge
        ry = R_ + dy / d * edge
      end
      self:drawBlip(g, rx, ry, b, if b.y ~= nil and b.y - pos.y > 2 then "▲" else if b.y ~= nil and pos.y - b.y > 2 then "▼" else "")
    end
    g:save()
    g:translate(R_, R_)
    g:rotate(if T(p.vehicle) then -(p.vehicle.heading - yaw) else -(p.heading - yaw))
    g.fillStyle = "#fff"
    g.strokeStyle = "#000"
    g.lineWidth = 2
    g:beginPath()
    g:moveTo(0, -11)
    g:lineTo(8, 9)
    g:lineTo(0, 4)
    g:lineTo(-8, 9)
    g:closePath()
    R.fill(g)
    g:stroke()
    g:restore()
    local na = math.pi + yaw
    local nx = R_ + math.sin(-na) * 0 + (0 * math.cos(na) - (-1 * math.sin(na))) * (R_ - 14)
    local ny = R_ + (0 * math.sin(na) + (-1 * math.cos(na))) * (R_ - 14)
    g.fillStyle = "#fff"
    g.font = "bold 18px " .. S(FONT)
    g.textAlign = "center"
    g.textBaseline = "middle"
    g.strokeStyle = "#000"
    g.lineWidth = 4
    g:strokeText("N", nx, ny)
    g:fillText("N", nx, ny)
    local above = pos.y - (if T(G.terrain) then G.terrain:h(pos.x, pos.z) else 0)
    if above > 1.5 then
      local fl = math.floor((above + 0.5) / 3.4) + 1
      g.font = "bold 20px " .. S(FONT)
      g:strokeText("ชั้น " .. S(fl), R_, S_ - 26)
      g:fillText("ชั้น " .. S(fl), R_, S_ - 26)
    end
  end
  HUD.drawBlip = function(self, g, x, y, b, arrow)
    if arrow == nil then
      arrow = ""
    end
    g:save()
    g:translate(x, y)
    if b.icon == "home" then
      local function box(_, c, d)
        g.fillStyle = c
        local q = W.Path2D.new(d)
        R.fill(g, q)
        g:stroke(q)
      end
      g.strokeStyle = "#000"
      g.lineWidth = 2
      g.lineJoin = "round"
      box(nil, "#fff6df", "M-9 -1H9V11H-9z")
      box(nil, "#e2382f", "M0 -13L14 1H-14z")
      g.lineWidth = 1.2
      box(nil, "#7a4a22", "M-6 3H-1V11H-6z")
      box(nil, "#7fdcff", "M2 3H7V7H2z")
      if arrow ~= "" then
        g.fillStyle = "#fff"
        g.font = "bold 12px " .. S(FONT)
        g.textAlign = "center"
        g:fillText(arrow, 17, -9)
      end
      g:restore()
      return
    end
    local drawn = not not T(ICONS[b.icon])
    local r = if drawn then 11 else if b.big then 10 else 9
    g.fillStyle = if T(b.color) then b.color else "#ffd21f"
    g.strokeStyle = "#000"
    g.lineWidth = 2
    g:beginPath()
    g:arc(0, 0, r, 0, math.pi * 2)
    R.fill(g)
    g:stroke()
    g.fillStyle = "#000"
    g.font = "bold " .. S(if T(b.icon) and len(b.icon) > 1 then 11 else 14) .. "px " .. S(FONT)
    g.textAlign = "center"
    g.textBaseline = "middle"
    if drawn then
      paint(nil, g, b.icon, 0, 0, 16, "#0b1024", if T(b.color) then b.color else "#ffd21f")
    else
      g:fillText(if T(b.icon) then b.icon else "", 0, 1)
    end
    if arrow ~= "" then
      g.fillStyle = "#fff"
      g.font = "bold 12px " .. S(FONT)
      g:fillText(arrow, r + 4, -r + 2)
    end
    g:restore()
  end
  HUD.stink = function(self, k)
    k = if (k or nan) < 0.01 then 0 else round(k * 50) / 50
    if k ~= self._stink then
      self._stink = k
      self.stinkEl.style.opacity = k
    end
  end
  HUD.drawBigMap = function(self, cv)
    if not T(self.mapCanvas) then
      self:buildMapCanvas()
    end
    local W_ = cv.width
    local H = cv.height
    local g = cv:getContext("2d")
    local mc = self.mapCanvas
    local near = not self.mapFar
    local all = not not self.mapWay
    local V = if all then WAY_VIEW else if near then SCHOOL_VIEW else BOUNDS
    local sc = math.min(W_ / (V.x1 - V.x0), H / (V.z1 - V.z0)) / MAP_SCALE
    local function mid(_, a, b, c, full)
      local o = c / 2 - (a + b) / 2 * MAP_SCALE * sc
      return if all then o else if full * sc <= c then (c - full * sc) / 2 else clamp(nil, o, c - full * sc, 0)
    end
    local ox = mid(nil, V.x0 - BOUNDS.x0, V.x1 - BOUNDS.x0, W_, mc.width)
    local oy = mid(nil, V.z0 - BOUNDS.z0, V.z1 - BOUNDS.z0, H, mc.height)
    g.fillStyle = if all then "#3d5f33" else "#1d2a1d"
    g:fillRect(0, 0, W_, H)
    g:drawImage(mc, ox, oy, mc.width * sc, mc.height * sc)
    local function toS(_, x, z) return { ox + self:mapTx(x) * sc, oy + self:mapTz(z) * sc } end
    if all then
      self:drawWay(g, toS, MAP_SCALE * sc)
    end
    self.bigMapXf = { ox = ox, oy = oy, sc = sc }
    g.textAlign = "center"
    g.textBaseline = "middle"
    local labels = if all then G.world.map.far else R.arr(G.world.map.labels, true)
    if not all then
      for _, b in iter(G.world.buildings) do
        if T(b.name) and T(b.rooms) and (len(b.rooms) ~= 0 or R.includes(({ "canteen", "dome", "garage", "roadshop", "temple", "futsal", "sala" }), b.id)) then
          R.dyn(labels, "push", { x = b.x, z = b.z, text = b.name })
        end
      end
    end
    local seen = R.Set.new()
    local fs = clamp(nil, 7 * sc, 11 * cv.width / (if T(cv.clientWidth) then cv.clientWidth else cv.width), 13 * cv.width / (if T(cv.clientWidth) then cv.clientWidth else cv.width))
    local h = fs * 1.25
    local taken = {}
    for _, b in R.filter(R.join_(true, self.blips, false, self.objTarget), function(_, q) return if T(q) then if T(q.icon) then q.icon else q == self.objTarget else q end) do
      local _t11 = toS(nil, b.x, b.z)
      local x, y = _t11[1], _t11[2]
      table.insert(taken, { x - 10, y - 10, x + 10, y + 10 })
    end
    local function over(_, a)
      local s = 0
      for _, b in taken do
        local w = math.min(a[3], b[3]) - math.max(a[1], b[1])
        local v = math.min(a[4], b[4]) - math.max(a[2], b[2])
        if w > 0 and v > 0 then
          s += w * v
        end
      end
      return s
    end
    g.font = "bold " .. S(fs) .. "px " .. S(FONT)
    local put = {}
    for _, l in iter(labels) do
      if T(seen:has(add(l.text, round(l.x / 30)))) then
        continue
      end
      seen:add(add(l.text, round(l.x / 30)))
      local _t12 = toS(nil, l.x, l.z)
      local x, y = _t12[1], _t12[2]
      if x < 0 or y < 0 or x > (W_ or nan) or y > (H or nan) then
        continue
      end
      local hw = g:measureText(l.text).width / 2 + 2
      local best = nil
      do
        for k = 0, 7 do
          for _, s in if (k and k ~= 0) then { -1, 1 } else { 1 } do
            for _, u in { 0, -0.5, 0.5, -1, 1, -1.5, 1.5 } do
              local cx = x + u * (hw + 8)
              local cy = y + s * k * h * 0.5
              local box = { cx - hw, cy - h / 2, cx + hw, cy + h / 2 }
              local cost = over(nil, box) * 4 + hypot(cx - x, (cy - y) * 1.2) + (if (box[1] or nan) < 0 or (box[3] or nan) > (W_ or nan) or (box[2] or nan) < 0 or (box[4] or nan) > (H or nan) then 10000 else 0)
              if not best or cost < (best.cost or nan) then
                best = { cost = cost, cx = cx, cy = cy, box = box }
              end
            end
          end
        end
      end
      table.insert(taken, best.box)
      table.insert(put, (R.merge({ l = l, x = x, y = y }, best)))
    end
    g.lineWidth = 1.5
    g.strokeStyle = "rgba(255,255,255,.75)"
    for _, q in put do
      if q.x < (R.index(q.box, 0) or nan) or q.x > (R.index(q.box, 2) or nan) or q.y < R.index(q.box, 1) - 3 or q.y > R.index(q.box, 3) + 3 then
        g:beginPath()
        g:moveTo(q.x, q.y)
        g:lineTo(clamp(nil, q.x, R.index(q.box, 0), R.index(q.box, 2)), clamp(nil, q.y, R.index(q.box, 1), R.index(q.box, 3)))
        g:stroke()
      end
    end
    g.lineWidth = 4
    g.strokeStyle = "rgba(0,0,0,.85)"
    for _, q in put do
      g:strokeText(q.l.text, q.cx, q.cy)
      g.fillStyle = "#fff"
      g:fillText(q.l.text, q.cx, q.cy)
    end
    for _, b in self.blips do
      local _t13 = toS(nil, b.x, b.z)
      local x, y = _t13[1], _t13[2]
      self:drawBlip(g, x, y, b)
    end
    if self.objTarget then
      local _t14 = toS(nil, self.objTarget.x, self.objTarget.z)
      local x, y = _t14[1], _t14[2]
      self:drawBlip(g, x, y, { color = "#ffd21f", icon = "●", big = true })
    end
    if self.waypoint then
      local _t15 = toS(nil, self.waypoint.x, self.waypoint.z)
      local x, y = _t15[1], _t15[2]
      self:drawBlip(g, x, y, { color = "#c86bff", icon = "▼", big = true })
    end
    local p = G.player
    local pos = if T(p.vehicle) then p.vehicle.pos else p.pos
    local _t16 = toS(nil, pos.x, pos.z)
    local px, py = _t16[1], _t16[2]
    g:save()
    g:translate(px, py)
    g:rotate(math.pi - (if T(p.vehicle) then p.vehicle.heading else p.heading))
    g.fillStyle = "#fff"
    g.strokeStyle = "#000"
    g.lineWidth = 2
    g:beginPath()
    g:moveTo(0, -13)
    g:lineTo(9, 10)
    g:lineTo(0, 5)
    g:lineTo(-9, 10)
    g:closePath()
    R.fill(g)
    g:stroke()
    g:restore()
  end
  HUD.bigMapToWorld = function(self, sx, sy)
    local _t17 = self.bigMapXf
    local ox = _t17.ox
    local oy = _t17.oy
    local sc = _t17.sc
    return { x = (sx - (ox or nan)) / (sc or nan) / MAP_SCALE + BOUNDS.x0, z = (sy - (oy or nan)) / (sc or nan) / MAP_SCALE + BOUNDS.z0 }
  end
  E.HUD = HUD
end
