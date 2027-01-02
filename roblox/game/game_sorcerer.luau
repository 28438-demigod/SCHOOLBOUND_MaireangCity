-- Made from the web game's src/game/sorcerer.js by roblox/tools/build.mjs. Change that file, not this one.
--!nocheck
--!nolint
return function(R, M, W)
local E = M["game/sorcerer"]
local len, ix, T, S, add, iter, nan = R.len, R.ix, R.T, R.S, R.add, R.iter, 0 / 0
local function round(x) return math.floor(x + 0.5) end
local function trunc(x) return x < 0 and math.ceil(x) or math.floor(x) end
local function hypot(a, b) return math.sqrt(a * a + b * b) end
local random = R.random
  local THREE = M["lib/three"]
  local G = M["core/game"].G
  local clamp = M["core/util"].clamp
  local cleanName = M["core/util"].cleanName
  local fmtMoney = M["core/util"].fmtMoney
  local UPPER_ROOMS = M["game/clock"].UPPER_ROOMS
  local myClass = M["game/clock"].myClass
  local saveGame = M["game/state"].saveGame
  local lerp3
  local PRICE = 50
  local SPARKS = 170
  local T_ = R.ord({ fly = 0.75, hit = 1.05, split = 1.45, faint = 2.5 }, "fly|hit|split|faint")
  local function pick(_, a) return a[math.floor(random() * #a) + 1] end
  local function ss(_, a, b, x)
    local t = clamp(nil, (x - R.num(a)) / (R.num(b) - R.num(a)), 0, 1)
    return t * t * (3 - 2 * t)
  end
  local PIECE = R.ord({
    head = 0,
    spine = 1,
    root = 2,
    hips = 2,
    lapL = 2,
    lapR = 2,
    armL = 3,
    foreL = 4,
    fistL = 4,
    armR = 5,
    foreR = 6,
    fistR = 6,
    thighL = 7,
    shinL = 8,
    footL = 8,
    thighR = 9,
    shinR = 10,
    footR = 10
  }, "head|spine|root|hips|lapL|lapR|armL|foreL|fistL|armR|foreR|fistR|thighL|shinL|footL|thighR|shinR|footR")
  local DRIFT = { { 0.05, 0.62, 0, 0.25 }, { 0, 0.34, 0, 0.12 }, { 0, 0.1, 0.02, -0.12 }, { 0.3, 0.4, 0.04, -0.5 }, { 0.52, 0.16, 0.12, 0.6 }, { -0.3, 0.42, 0.04, 0.5 }, { -0.54, 0.2, 0.12, -0.6 }, { 0.2, 0.06, 0.05, -0.2 }, { 0.34, 0.02, 0.14, 0.35 }, { -0.2, 0.05, -0.02, 0.22 }, { -0.36, 0.03, 0.1, -0.3 } }
  local CUTS = { { "head", 0, 1, 0.036, 1 }, { "spine", 1, 2, 0.083, 1 }, { "armL", 3, 1, 0.04, 0 }, { "foreL", 4, 3, 0.027, 1 }, { "armR", 5, 1, 0.04, 0 }, { "foreR", 6, 5, 0.027, 1 }, { "thighL", 7, 2, 0.052, 1 }, { "shinL", 8, 7, 0.034, 1 }, { "thighR", 9, 2, 0.052, 1 }, { "shinR", 10, 9, 0.034, 1 } }
  local Sorcerer = R.class("Sorcerer")
  Sorcerer.constructor = function(self, scene)
    self.scene = scene
    self.n = G.npcs:get("plaek")
    self.act = nil
    self.glow = 0
    local function glow(_, color, opacity)
      return THREE.MeshBasicMaterial.new({ color = color, transparent = true, opacity = opacity, blending = THREE.AdditiveBlending, depthWrite = false, side = THREE.DoubleSide })
    end
    self.ring = THREE.Group.new()
    self.ring.visible = false
    self.ring:add(THREE.Mesh.new(THREE.TorusGeometry.new(1, 0.028, 6, 64), glow(nil, 16757575, 1)), THREE.Mesh.new(THREE.TorusGeometry.new(1, 0.075, 6, 64), glow(nil, 16738816, 0.45)), THREE.Mesh.new(THREE.TorusGeometry.new(0.8, 0.014, 5, 56), glow(nil, 16747039, 0.85)))
    do
      for i = 0, 8 do
        local a = i / 9 * math.pi * 2
        local m = THREE.Mesh.new(THREE.PlaneGeometry.new(0.02, 0.2), glow(nil, 16752957, 0.9))
        m.position:set(math.cos(a) * 0.9, math.sin(a) * 0.9, 0)
        m.rotation.z = a - math.pi / 2 + 0.6
        self.ring:add(m)
      end
    end
    self.pos = table.create(SPARKS * 3, 0)
    local g = THREE.BufferGeometry.new()
    g:setAttribute("position", THREE.BufferAttribute.new(self.pos, 3))
    self.sparks = THREE.Points.new(g, THREE.PointsMaterial.new({ color = 16754483, size = 0.05, transparent = true, opacity = 0.95, blending = THREE.AdditiveBlending, depthWrite = false }))
    self.sparks.frustumCulled = false
    self.sparks.visible = false
    self.disc = glow(nil, 16745504, 0.95)
    self.discG = THREE.CircleGeometry.new(1, 20)
    scene:add(self.ring, self.sparks)
    local s = G.world.spots.grocery
    local c = s.top
    self.rune = THREE.Group.new()
    self.runeM = glow(nil, 16747050, 0.5)
    self.rune:add(THREE.Mesh.new(THREE.RingGeometry.new(0.15, 0.17, 28), self.runeM), THREE.Mesh.new(THREE.RingGeometry.new(0.095, 0.107, 6), self.runeM))
    do
      for i = 0, 5 do
        local a = i / 6 * math.pi * 2
        local m = THREE.Mesh.new(THREE.PlaneGeometry.new(0.014, 0.05), self.runeM)
        m.position:set(math.cos(a) * 0.205, math.sin(a) * 0.205, 0)
        m.rotation.z = a - math.pi / 2
        self.rune:add(m)
      end
    end
    self.rune.position:set(c[1] + 0.01, c[2] + 0.2, c[3] + 0.262)
    self.rune.rotation.x = -0.09
    scene:add(self.rune)
    G.interact:add({
      x = R.index(s.before, 0),
      y = R.index(s.before, 1),
      z = R.index(s.before, 2),
      r = 1.7,
      dy = 1.2,
      any = true,
      priority = 3,
      label = "คุยกับ หมอแปลก",
      run = function(_) return G.npcs:talkTo(self.n) end,
      when = function(_)
      local p = G.player
      return not self.act and not not T(self.n) and self.n.present and not T(p.seat) and not T(p.vehicle) and not ((p.down or 0) ~= 0) and not ((G.conduct.busy or 0) ~= 0)
    end
    })
  end
  Sorcerer.get_offer = function(self) return "แตะศิลาเปลี่ยนชื่อ/ห้อง (" .. S(PRICE) .. " บาท)" end
  Sorcerer.tell = function(self, line, sec)
    if sec == nil then
      sec = 3.4
    end
    local n = self.n
    n.talkT = math.max(if (n.talkT or 0) ~= 0 then n.talkT else 0, sec)
    n:say(line, sec)
    G.hud:subtitle(n.name, line, sec)
  end
  Sorcerer.touch = function(self)
    local p, input, room
    local st = G.state
    if (st.money or nan) < PRICE then
      G.audio:fail()
      self:tell("ศิลาไม่รับเงินเชื่อ ห้าสิบบาทนะหนู", 3)
      return
    end
    G.audio:tone(330, 0.9, { vol = 0.1, type = "triangle", slide = 160 })
    self.glow = 1
    local function say(_, t)
      p:querySelector(".st-why").textContent = t
      input:focus()
    end
    p = G.ui:panel("<div class=\"field\"><label>ชื่อเดิม: <b class=\"st-old\"></b></label><input type=\"text\" class=\"st-name\" maxlength=\"16\" placeholder=\"ชื่อใหม่ (ไม่เปลี่ยนก็เว้นไว้)\" autocomplete=\"off\"></div><div class=\"field\"><label>ห้องเดิม: <b>ม." .. S(myClass(nil)) .. "</b></label><div class=\"choices st-rooms\">" .. S(R.dyn(R.map(UPPER_ROOMS, function(_, c) return "<button type=\"button\" data-c=\"" .. S(c) .. "\" class=\"choice" .. (if c == myClass(nil) then " on" else "") .. "\">ม." .. S(c) .. "</button>" end), "join", "")) .. "</div></div><p class=\"st-why\" style=\"font-size:13px;min-height:1.3em;color:#ffcf8a\"></p>", {
      title = "ศิลาเปลี่ยนชื่อและห้อง",
      name = "stone",
      buttons = { {
      label = "เปลี่ยน " .. S(fmtMoney(nil, PRICE)),
      onClick = function(_)
      local wrote = cleanName(nil, input.value)
      local name = if wrote ~= "" and wrote ~= st.name then wrote else ""
      local cls = if room ~= myClass(nil) then room else ""
      if not (name ~= "") and not T(cls) then
        say(nil, if wrote ~= "" then "ชื่อนี้ก็ชื่อเดิม ลองชื่ออื่น หรือเลือกห้องใหม่" else "เขียนชื่อใหม่ หรือเลือกห้องใหม่ก่อน")
        return true
      end
      st.money -= PRICE
      if name ~= "" then
        st.name = name
      end
      if T(cls) then
        st.cls = cls
        local c = G.conduct
        c.skipWarned = nil
        c.outOf = nil
        c.skipGrace = 0
      end
      saveGame(nil, st)
      G.audio:cash()
      G.audio:success()
      self.glow = 2.5
      W.setTimeout(nil, function(_)
        G.hud:notify("🪨 " .. S(R.join(R.yes(if name ~= "" then "ชื่อใหม่: <b>" .. name .. "</b>" else name, if T(cls) then "ห้องใหม่: <b>ม." .. S(cls) .. "</b> · ดูตารางเรียนในโทรศัพท์" else cls), "<br>")), "good", 5)
        self:tell("ศิลารับไว้แล้ว... ตั้งแต่นี้ไป เธอ" .. S(R.join(R.yes(if name ~= "" then "ชื่อ " .. name else name, if T(cls) then "อยู่ ม." .. S(cls) else cls), " ")))
      end, 60)
      return false
    end
    }, { label = "ไม่เปลี่ยน" } }
    })
    p:querySelector(".st-old").textContent = st.name
    input = p:querySelector(".st-name")
    room = myClass(nil)
    local rooms = R.arr(p:querySelectorAll(".st-rooms button"), true)
    for _, b in rooms do
      b.onclick = function(_)
        room = b.dataset.c
        G.audio:select()
        for _, q in rooms do
          q.classList:toggle("on", q == b)
        end
      end
    end
    input:addEventListener("keydown", function(_, e)
      if e.key == "Enter" then
        e:preventDefault()
        p:querySelector(".btn"):click()
      elseif e.key == "Escape" then
        e:preventDefault()
        G.ui:close()
      end
    end)
    if not G.touch then
      W.setTimeout(nil, function(_) return input:focus() end, 60)
    end
  end
  Sorcerer.cast = function(self)
    local p = G.player
    local n = self.n
    if self.act or (G.conduct.busy or 0) ~= 0 or (p.down or 0) ~= 0 or (p.health or nan) <= 0 then
      return true
    end
    if T(p.vehicle) then
      local v = p.vehicle
      G.vehicles:exit(p, true)
      v.speed = 0
    end
    if T(p.seat) then
      p:stand()
    end
    if T(G.talk) and T(G.talk.drop) then
      G.talk:drop()
    end
    local a = math.atan2(p.pos.x - n.pos.x, p.pos.z - n.pos.z)
    self.act = R.nul({ t = 0, mode = p.mode, a = a, parts = nil, said = false }, "parts")
    n.heading = a
    n.path = nil
    n.talkT = 5
    n.model:set("point", true)
    p.control = false
    p.vel:set(0, 0, 0)
    p.heading = a + math.pi
    p.mode = "tp"
    p.yaw = a + math.pi + 0.55
    p.pitch = -0.1
    p.model:set("guard", false)
    self:tell(pick(nil, { "ใจร้อนจังนะ... แยกก่อนละกัน", "มือไวไปหน่อยนะหนู", "อย่าเลย เดี๋ยวจะประกอบไม่ครบ" }), 2.6)
    G.audio:noise(1.5, { vol = 0.2, freq = 3400, q = 0.8, attack = 0.25 })
    G.audio:tone(140, 1.3, { vol = 0.16, type = "sawtooth", slide = 260, attack = 0.2 })
    return true
  end
  Sorcerer.pieces = function(self)
    local p = G.player
    local me = p.model.mesh
    local geo = p.model:surface(0)
    local H = p.model.H
    local bones = me.skeleton.bones
    local at = geo.attributes
    local N = at.position.count
    me:updateWorldMatrix(true, true)
    me.skeleton:update()
    local old = me.geometry
    me.geometry = geo
    local P = table.create(N * 3, 0)
    local Q = table.create(N * 3, 0)
    local of = R.typed(N)
    local v = THREE.Vector3.new()
    local w = THREE.Vector3.new()
    do
      for i = 0, math.ceil(N) - 1 do
        me:applyBoneTransform(i, v:fromBufferAttribute(at.position, i))
        v:applyMatrix4(me.matrixWorld)
        me:applyBoneTransform(i, w:fromBufferAttribute(at.position, i):addScaledVector(THREE.Vector3.new():fromBufferAttribute(at.normal, i), 0.01))
        R.normalize(w:applyMatrix4(me.matrixWorld):sub(v))
        v:toArray(P, i * 3)
        w:toArray(Q, i * 3)
        local sum = table.create(11, 0)
        do
          for k = 0, 3 do
            local _t1 = PIECE[ix(bones[at.skinIndex:getComponent(i, k) + 1].name)]
            local _t2 = if _t1 ~= nil then _t1 else 1
            sum[ix(_t2)] += at.skinWeight:getComponent(i, k)
          end
        end
        of[i + 1] = R.indexOf(sum, R.max(R.unpack(sum)))
      end
    end
    me.geometry = old
    local ix_ = R.A_from({ length = 11 }, function(_) return {} end)
    local I = geo.index
    do
      -- step 3
      for t = 0, math.ceil(I.count) - 1, 3 do
        local a = I:getX(t)
        local b = I:getX(t + 1)
        local c = I:getX(t + 2)
        local k = if of[a + 1] == of[b + 1] or of[a + 1] == of[c + 1] then of[a + 1] else of[b + 1]
        R.dyn(ix_[ix(k)], "push", a, b, c)
      end
    end
    local joint = {}
    for _, b in iter(bones) do
      joint[ix(b.name)] = b:getWorldPosition(THREE.Vector3.new())
    end
    local root = THREE.Group.new()
    local h = p.heading
    local right = { math.cos(h), -math.sin(h) }
    local front = { math.sin(h), (math.cos(h)) }
    local list = R.map(ix_, function(_, list_, k)
      local g = THREE.BufferGeometry.new()
      local piv = THREE.Group.new()
      local box = THREE.Box3.new()
      local map = R.Map.new()
      local idx = {}
      for _, i in iter(list_) do
        if not T(map:has(i)) then
          map:set(i, R.size(map))
          box:expandByPoint(v:fromArray(P, i * 3))
        end
        table.insert(idx, (map:get(i)))
      end
      local c = if T(box:isEmpty()) then v:set(0, 0, 0):clone() else box:getCenter(THREE.Vector3.new())
      local n = R.size(map)
      local function A(_, src, s) return table.create((n or nan) * s, 0) end
      local pos = A(nil, 0, 3)
      local nor = A(nil, 0, 3)
      local uv = A(nil, 0, 2)
      local col = A(nil, 0, 3)
      for _, _t3 in iter(map) do
        local i, j = _t3[1], _t3[2]
        do
          for q = 0, 2 do
            pos[j * 3 + q + 1] = P[i * 3 + q + 1] - c:getComponent(q)
            nor[j * 3 + q + 1] = Q[i * 3 + q + 1]
            col[j * 3 + q + 1] = at.color:getComponent(i, q)
          end
        end
        uv[j * 2 + 1] = at.uv:getX(i)
        uv[j * 2 + 2] = at.uv:getY(i)
      end
      g:setAttribute("position", THREE.BufferAttribute.new(pos, 3))
      g:setAttribute("normal", THREE.BufferAttribute.new(nor, 3))
      g:setAttribute("uv", THREE.BufferAttribute.new(uv, 2))
      g:setAttribute("color", THREE.BufferAttribute.new(col, 3))
      g:setIndex(idx)
      local m = THREE.Mesh.new(g, me.material)
      m.castShadow = true
      piv:add(m)
      piv.position:copy(c)
      root:add(piv)
      local _t4 = DRIFT[ix(k)]
      local x, y, z, r = _t4[1], _t4[2], _t4[3], _t4[4]
      return { piv = piv, g = g, c = c, to = THREE.Vector3.new(right[1] * x + front[1] * z, y, right[2] * x + front[2] * z), r = r }
    end)
    for _, _t5 in CUTS do
      local bone, a, b, r, level = _t5[1], _t5[2], _t5[3], _t5[4], _t5[5]
      for _, k in { a, b } do
        local d = THREE.Mesh.new(self.discG, self.disc)
        d.scale:setScalar(r * (H or nan))
        if T(level) then
          d.rotation.x = -math.pi / 2
        else
          d.rotation.y = h + math.pi / 2
        end
        d.position:copy(joint[ix(bone)]):sub(list[ix(k)].c)
        list[ix(k)].piv:add(d)
      end
    end
    self.scene:add(root)
    return { root = root, list = list }
  end
  Sorcerer.clear = function(self)
    local A = self.act
    if not A then
      return
    end
    if A.parts then
      A.parts.root:removeFromParent()
      for _, q in iter(A.parts.list) do
        q.g:dispose()
      end
    end
    self.sparks.visible = false
    self.ring.visible = false
    self.n.model:set("point", false)
    G.player.mode = A.mode
    G.player.model.mesh.visible = true
    self.act = nil
  end
  Sorcerer.update = function(self, dt)
    self.glow = math.max(0, R.num(self.glow) - (dt or nan))
    self.runeM.opacity = 0.34 + 0.14 * math.sin(G.time * 1.7) + math.min(1, self.glow) * 0.5
    local _t6 = self.rune.children[2].rotation
    _t6.z += (dt or nan) * (0.3 + R.num(self.glow) * 3)
    local A = self.act
    if not A then
      return
    end
    local p = G.player
    local n = self.n
    local _t7 = A.t + dt
    A.t = _t7
    local t = _t7
    local a = A.a
    local fx = math.sin(a)
    local fz = math.cos(a)
    if not ((A.faint or 0) ~= 0) then
      if (p.down or 0) ~= 0 or (G.conduct.busy or 0) ~= 0 then
        self:clear()
        return
      end
      p.vel:set(0, 0, 0)
      p.control = false
    elseif not ((G.conduct.busy or 0) ~= 0) then
      self:clear()
      return
    end
    n.heading = a
    if t > 2.2 then
      n.model:set("point", false)
    end
    local R_ = self.ring
    local fly = ss(nil, T_.fly, T_.hit, t)
    local lie = ss(nil, R.num(T_.hit) - 0.12, R.num(T_.hit) + 0.12, t)
    local up = ss(nil, T_.hit, T_.split + 0.1, t)
    local s = lerp3(nil, ss(nil, 0, 0.5, t) * 0.62, 0.72, fly) * (1 + ss(nil, T_.split, T_.split + 0.5, t) * 1.3)
    local dim = 1 - ss(nil, T_.split + 0.05, T_.split + 0.6, t)
    local x0 = n.pos.x + fx * 0.75
    local z0 = n.pos.z + fz * 0.75
    local _t8 = dim > 0.01
    self.sparks.visible = _t8
    R_.visible = _t8
    R_.position:set(x0 + (p.pos.x - x0) * fly, n.pos.y + 1.3 + (p.pos.y - n.pos.y) * fly - lie * 1.15 + up * 1.5, z0 + (p.pos.z - z0) * fly)
    R_.rotation:set(-lie * math.pi / 2, a, t * 7, "YXZ")
    R_.scale:setScalar(math.max(0.01, s))
    for _, m in iter(R_.children) do
      local _t11 = math.min(m.material.opacity, 1)
      if T(_t11) then
        local _t10 = dim
        local _t9 = m.userData.o
        if _t9 == nil then
          _t9 = m.material.opacity
          m.userData.o = _t9
        end
        _t11 = _t10 * _t9
      end
      m.material.opacity = _t11
    end
    R_:updateMatrixWorld()
    local v = THREE.Vector3.new()
    do
      for i = 0, SPARKS - 1 do
        local life = 0.32 + i % 7 * 0.05
        local q = math.fmod(t + i * 0.137, life) / life
        local b = i * 2.399 + math.floor((t + i * 0.137) / life) * 1.7
        local r = 1 + q * 0.55
        v:set(math.cos(b - q * 0.7) * r, math.sin(b - q * 0.7) * r, math.sin(i * 5.1) * 0.12 * q):applyMatrix4(R_.matrixWorld)
        v.y -= q * q * 0.28
        v:toArray(self.pos, i * 3)
      end
    end
    self.sparks.geometry.attributes.position.needsUpdate = true
    self.sparks.material.opacity = 0.95 * dim
    if t >= (T_.split or nan) and not A.parts then
      A.parts = self:pieces()
      p.model.mesh.visible = false
      G.audio:noise(0.35, { vol = 0.24, freq = 1500, q = 0.7 })
      G.audio:tone(720, 0.5, { vol = 0.14, type = "triangle", slide = -420 })
    end
    if A.parts then
      p.model.mesh.visible = false
      local k = ss(nil, T_.split, T_.split + 0.8, t)
      R.forEach(A.parts.list, function(_, q, i)
        q.piv.position:copy(q.c):addScaledVector(q.to, k)
        q.piv.position.y += math.sin(t * 2.3 + i * 1.3) * 0.03 * k
        q.piv.rotation:set(math.sin(t * 1.4 + i) * 0.1 * k, q.r * k * 1.2, q.r * k * 0.5 + math.sin(t * 1.1 + i * 2) * 0.05 * k)
      end)
      self.disc.opacity = 0.8 + 0.15 * math.sin(t * 11)
    end
    if t >= (T_.faint or nan) and not ((A.faint or 0) ~= 0) then
      A.faint = true
      G.conduct:faint("กลแยกส่วนของหมอแปลก (ประกอบคืนให้ครบแล้ว)")
    end
  end
  E.Sorcerer = Sorcerer
  lerp3 = function(_, a, b, k) return a + (b - a) * k end
end
