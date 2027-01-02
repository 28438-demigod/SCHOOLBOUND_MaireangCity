-- Made from the web game's src/entities/humanoid.js by roblox/tools/build.mjs. Change that file, not this one.
--!nocheck
--!nolint
return function(R, M, W)
local E = M["entities/humanoid"]
local len, ix, T, S, add, iter, nan = R.len, R.ix, R.T, R.S, R.add, R.iter, 0 / 0
local function round(x) return math.floor(x + 0.5) end
local function trunc(x) return x < 0 and math.ceil(x) or math.floor(x) end
local function hypot(a, b) return math.sqrt(a * a + b * b) end
local random = R.random
  local THREE = M["lib/three"]
  local clamp = M["core/util"].clamp
  local lerp = M["core/util"].lerp
  local damp = M["core/util"].damp
  local armMesh = M["entities/arms"].armMesh
  local GUNS = M["entities/arms"].GUNS
  local EATS = M["entities/arms"].EATS
  local PRINT_SHIRT = M["entities/prints"].PRINT_SHIRT
  local BONES = M["entities/body"].BONES
  local JOINT = M["entities/body"].JOINT
  local SKIN = M["entities/body"].SKIN
  local bodyMaterial = M["entities/body"].bodyMaterial
  local buildBody = M["entities/body"].buildBody
  local shoulderX = M["entities/body"].shoulderX
  local bendWrist = M["lib/shapes"].bendWrist
  local CARRY, SIT, ss
  E.SKIN = SKIN
  local PE_SHIRT = R.ord({ shirt = "#86b8e8", shirtStyle = "polo", collar = "#f2ea2a", crest = true }, "shirt|shirtStyle|collar|crest")
  local BARE = R.ord(R.nul({
    hoodie = nil,
    hoodUp = nil,
    cardi = nil,
    open = nil,
    varsity = nil,
    sleeves = nil,
    jacket = nil,
    denim = nil,
    sport = nil,
    stripes = nil,
    track = nil,
    collar = nil,
    crest = false,
    tie = nil,
    scarf = nil,
    beret = nil,
    skirt = nil,
    belt = nil,
    sockTop = nil,
    slim = 1,
    socks = "#f2f2f2",
    shoes = "#1a1a1a",
    pantsStyle = "long",
    emb = "#1d2a6b",
    art = nil,
    wrap = nil,
    rasta = nil,
    baggy = 0
  }, "hoodie|hoodUp|cardi|open|varsity|sleeves|jacket|denim|sport|stripes|track|collar|tie|scarf|beret|skirt|belt|sockTop|art|wrap|rasta"), "hoodie|hoodUp|cardi|open|varsity|sleeves|jacket|denim|sport|stripes|track|collar|crest|tie|scarf|beret|skirt|belt|sockTop|slim|socks|shoes|pantsStyle|emb|art|wrap|rasta|baggy")
  local WHITE = R.merge(BARE, { shirt = "#f4f5f2", shirtStyle = "short" })
  local PE = R.merge(BARE, PE_SHIRT, { pants = "#1f2f6b", shoes = "#f4f4f4", emb = "#1338a8" })
  local SCARF = "#e9bf2c"
  local WEAR = R.ord({
    uniform = { boy = R.merge(WHITE, { pants = "#22305c", pantsStyle = "shorts", belt = "#1a1a1a" }), girl = R.merge(WHITE, { skirt = "#1f2f6e", pants = "#1f2f6e", tie = "#1d2c6e" }) },
    pe = { boy = R.merge(PE, { belt = "#1a1a1a" }), girl = PE },
    scout = {
    boy = R.merge(BARE, {
    shirt = "#a8935c",
    shirtStyle = "short",
    pants = "#94804c",
    pantsStyle = "shorts",
    belt = "#5a3a1e",
    shoes = "#4a2e1a",
    socks = "#94804c",
    sockTop = 0.235,
    scarf = SCARF,
    beret = "#7a1f2e",
    emb = "#5a2030"
  }),
    girl = R.merge(BARE, { shirt = "#2f5a43", shirtStyle = "short", skirt = "#2b533e", pants = "#2b533e", scarf = SCARF, beret = "#1f4632", emb = "#e9bf2c" })
  }
  }, "uniform|pe|scout")
  E.WEAR = WEAR
  WEAR.run = { boy = R.merge(BARE, R.nul({ shirt = "#ff86b3", shirtStyle = "tee", pants = "#15182a", pantsStyle = "shorts", belt = nil, shoes = "#f0f0f0", emb = "#ffffff" }, "belt")) }
  WEAR.run.girl = WEAR.run.boy
  local function stripped(_, o, colour)
    return R.merge(o, BARE, R.nul({
      bare = true,
      shirt = if T(o.skin) then o.skin else SKIN.tan,
      emb = if T(o.skin) then o.skin else SKIN.tan,
      shirtStyle = "short",
      under = nil,
      soil = 0,
      apron = nil,
      vest = nil,
      suit = nil,
      cap = nil,
      strap = nil,
      packStraps = nil,
      amulet = nil,
      whistle = nil,
      watch = nil,
      longSleeve = nil,
      candy = nil,
      print = nil
    }, "shirt|emb|under|apron|vest|suit|cap|strap|packStraps|amulet|whistle|watch|longSleeve|candy|print"), if (colour and colour ~= "") then { pants = colour, pantsStyle = "shorts", belt = "#f4f4f0", shoes = colour } else { pants = o.pants, pantsStyle = o.pantsStyle, rasta = o.rasta, shoes = o.shoes, socks = o.socks, sockTop = o.sockTop, belt = if T(o.belt) then o.belt else "#1a1a1a" })
  end
  E.stripped = stripped
  local HANDLE = { "bag", "boom", "pinkbag", "lunch" }
  local function dressed(_, look, kind) return R.merge(look, WEAR[kind][if look.female then "girl" else "boy"]) end
  E.dressed = dressed
  local function house(_, name, shirt)
    return R.merge(BARE, { shirt = shirt, shirtStyle = "polo", collar = "#ffffff", pants = "#1f2f6b", belt = "#1a1a1a", shoes = "#f4f4f4", emb = "#ffffff", set = "house", label = "ชุดคณะสี" .. name })
  end
  local OUTFITS = R.ord({
    white = R.merge(WEAR.uniform.boy, { label = "ชุดนักเรียน" }),
    pe = R.merge(WEAR.pe.boy, { label = "ชุดพละ" }),
    scout = R.merge(WEAR.scout.boy, { label = "ชุดลูกเสือ (ม.ต้น)" }),
    houseRed = house(nil, "แดง", "#d0262c"),
    houseYellow = house(nil, "เหลือง", "#f2c21c"),
    houseGreen = house(nil, "เขียว", "#2f9e4f"),
    housePurple = house(nil, "ม่วง", "#7b46b8"),
    suit = R.merge(BARE, { shirt = "#1b1d25", suit = "#23262f", shirtStyle = "long", pants = "#1b1d25", shoes = "#0e0e10", socks = "#1b1d25", emb = "#1b1d25", tieColor = "#8c1d2f", label = "สูท" }),
    casual = R.merge(BARE, { shirt = "#2f2f35", shirtStyle = "tee", pants = "#3b5f8f", shoes = "#e8e8e8", emb = "#ff4d4d", label = "ชุดไปรเวท" }),
    farm = R.merge(BARE, R.nul({
    shirt = PRINT_SHIRT.farm,
    shirtStyle = "tee",
    baggy = 0.005,
    art = { "farm", 0.717, 0.125, 0.705, 0.165 },
    pants = "#33435e",
    pantsStyle = "shorts",
    shoes = "#e8e8e8",
    socks = "#f2f2f2",
    sockTop = 0.075,
    label = "เสื้ออภิเชษฐ์ฟาร์ม"
  }, "shirt")),
    optic = R.merge(BARE, R.nul({
    shirt = PRINT_SHIRT.optic,
    shirtStyle = "tee",
    baggy = 0.004,
    art = { "optic", 0.722, 0.12, 0.71, 0.155 },
    pants = "#1d1f25",
    slim = 0.94,
    shoes = "#f0f0f0",
    label = "เสื้อ KT Optic"
  }, "shirt")),
    reggae = R.merge(BARE, R.nul({
    shirt = PRINT_SHIRT.che,
    shirtStyle = "tee",
    baggy = 0.003,
    art = { "che", 0.728, 0.13 },
    pants = "#ffffff",
    pantsStyle = "shorts",
    rasta = true,
    wrap = true,
    socks = nil,
    shoes = "#6a4526",
    label = "เชกูวาร่า × บ็อบมาเล่"
  }, "shirt|socks"))
  }, "white|pe|scout|houseRed|houseYellow|houseGreen|housePurple|suit|casual|farm|optic|reggae")
  E.OUTFITS = OUTFITS
  local GIRL = R.ord({
    white = WEAR.uniform.girl,
    pe = WEAR.pe.girl,
    scout = WEAR.scout.girl,
    suit = R.merge(BARE, { shirt = "#1b1d25", suit = "#23262f", shirtStyle = "long", skirt = "#1b1d25", pants = "#1b1d25", shoes = "#0e0e10", socks = "#1b1d25", emb = "#1b1d25", tieColor = "#8c1d2f" }),
    casual = R.merge(BARE, { shirt = "#e58fb0", shirtStyle = "tee", skirt = "#3b5f8f", long = true, pants = "#3b5f8f", shoes = "#f4f4f4", emb = "#ffffff" })
  }, "white|pe|scout|suit|casual")
  local function outfitOf(_, look)
    local _t1 = OUTFITS[ix(look.outfit)]
    local _t3 = if T(_t1) then _t1 else OUTFITS.white
    local _t2 = look.sex == "f" and GIRL[ix(look.outfit)]
    return R.merge(_t3, if T(_t2) then _t2 else {})
  end
  E.outfitOf = outfitOf
  local HAIR_GIRL = R.ord({ bob = "บ๊อบ", ear = "สั้นทัดหู", long = "ผมยาว", wavy = "ลอน", half = "มัดครึ่ง", pony = "หางม้า", low = "มัดต่ำ", twin = "แกละ", braids = "เปียคู่", bun = "มวย" }, "bob|ear|long|wavy|half|pony|low|twin|braids|bun")
  E.HAIR_GIRL = HAIR_GIRL
  local HAIR_CHOICES = R.ord({
    short = "สั้นเรียบ",
    crew = "เกรียน",
    shaved = "โกน",
    spiky = "ตั้งชี้",
    up = "เจลตั้ง",
    bowl = "หน้าม้า",
    side = "ปัดข้าง",
    middle = "แสกกลาง",
    curly = "หยิก",
    mullet = "รากไทร",
    mohawk = "โมฮอว์ก"
  }, "short|crew|shaved|spiky|up|bowl|side|middle|curly|mullet|mohawk")
  E.HAIR_CHOICES = HAIR_CHOICES
  local HAIR_GOLF = R.ord({ twoblock = "ทูบล็อก", fade = "สกินเฟด", vintage = "วินเทจปาดเรียบ", lines = "แกะลายสายฟ้า", samurai = "ซามูไรมัดจุก" }, "twoblock|fade|vintage|lines|samurai")
  E.HAIR_GOLF = HAIR_GOLF
  local PARENT = R.ord({
    hips = "root",
    spine = "hips",
    head = "spine",
    armL = "spine",
    foreL = "armL",
    armR = "spine",
    foreR = "armR",
    thighL = "hips",
    shinL = "thighL",
    footL = "shinL",
    thighR = "hips",
    shinR = "thighR",
    footR = "shinR",
    fistL = "foreL",
    fistR = "foreR",
    lapL = "thighL",
    lapR = "thighR"
  }, "hips|spine|head|armL|foreL|armR|foreR|thighL|shinL|footL|thighR|shinR|footR|fistL|fistR|lapL|lapR")
  local PROP = R.ord({
    phone = THREE.BoxGeometry.new(0.155, 0.075, 0.009),
    clippers = THREE.BoxGeometry.new(0.036, 0.15, 0.042),
    black = THREE.MeshStandardMaterial.new({ color = 1381914, roughness = 0.45 }),
    screen = THREE.MeshBasicMaterial.new({ color = 5214168 })
  }, "phone|clippers|black|screen")
  local DEFAULTS = R.ord(R.nul({
    height = 1.68,
    female = false,
    skin = SKIN.tan,
    hair = "#141414",
    hairStyle = "short",
    shirt = "#f4f5f2",
    shirtStyle = "short",
    pants = "#1f2747",
    pantsStyle = "long",
    skirt = false,
    shoes = "#1a1a1a",
    socks = "#f2f2f2",
    emb = "#1d2a6b",
    build = 1,
    glasses = false,
    tie = nil,
    belt = "#1a1a1a",
    cap = nil,
    apron = nil,
    hunch = 0,
    slim = 1,
    belly = 0,
    long = false,
    print = nil,
    adult = false
  }, "tie|cap|apron|print"), "height|female|skin|hair|hairStyle|shirt|shirtStyle|pants|pantsStyle|skirt|shoes|socks|emb|build|glasses|tie|belt|cap|apron|hunch|slim|belly|long|print|adult")
  local Humanoid = R.class("Humanoid")
  Humanoid.constructor = function(self, o, far)
    if o == nil then
      o = {}
    end
    if far == nil then
      far = false
    end
    local _t4 = R.merge(DEFAULTS, o)
    o = _t4
    self.o = _t4
    local H = o.height
    self.H = H
    local _t6 = R.O_fromEntries(R.map(R.O_entries(JOINT), function(_, _p5)
      local k, v = _p5[1], _p5[2]
      return { k, v * H }
    end))
    self.J = _t6
    local J = _t6
    J.sx = shoulderX(nil, o) * H
    local hx = J.hx * math.min(1.12, math.pow(o.build, 0.95)) * (if o.female then 1.02 else 1)
    local at = {
      root = { 0, 0 },
      hips = { 0, J.hip },
      spine = { 0, J.waist },
      head = { 0, J.neck },
      armL = { J.sx, J.shoulder },
      foreL = { J.sx, J.elbow },
      armR = { -J.sx, J.shoulder },
      foreR = { -J.sx, J.elbow },
      thighL = { hx, J.hip },
      shinL = { hx, J.knee },
      footL = { hx, J.ankle },
      thighR = { -hx, J.hip },
      shinR = { -hx, J.knee },
      footR = { -hx, J.ankle },
      fistL = { J.sx, J.knuckle },
      fistR = { -J.sx, J.knuckle },
      lapL = { hx, J.hip },
      lapR = { -hx, J.hip }
    }
    local _t7 = {}
    self.bones = _t7
    local bones = _t7
    for _, n in BONES do
      local b = THREE.Bone.new()
      local _t8 = at[ix(PARENT[n])]
      local p = if T(_t8) then _t8 else { 0, 0 }
      b.name = n
      b.position:set(at[n][1] - p[1], at[n][2] - p[2], 0)
      bones[n] = b
    end
    for _, n in BONES do
      if T(PARENT[n]) then
        bones[ix(PARENT[n])]:add(bones[n])
      end
    end
    self.geo = { false, false }
    self.lod = if far then 1 else 0
    self.rest = { -0.55, -0.9 }
    local mesh = THREE.SkinnedMesh.new(self:surface(self.lod), bodyMaterial(nil))
    mesh:add(bones.root)
    bones.root:updateMatrixWorld(true)
    R.bind(mesh, THREE.Skeleton.new(R.map(BONES, function(_, n) return bones[ix(n)] end)))
    mesh.castShadow = true
    mesh.frustumCulled = true
    self.mesh = mesh
    if (o.headScale or 0) ~= 0 then
      bones.head.scale:setScalar(o.headScale)
    end
    self.phase = random() * 6
    self.blend = {
      sit = 0,
      ride = 0,
      fall = 0,
      wave = 0,
      eat = 0,
      play = 0,
      game = 0,
      cut = 0,
      cheer = 0,
      run = 0,
      crouch = 0,
      phone = 0,
      point = 0,
      air = 0,
      guard = 0,
      aim = 0,
      armed = 0,
      rope = 0,
      strum = 0,
      drum = 0,
      weld = 0,
      squat = 0,
      grind = 0,
      pour = 0,
      match = 0,
      carry = 0,
      wai = 0,
      pee = 0,
      moon = 0
    }
    self.back = 1
    if T(o.gear) then
      self.gear = armMesh(nil, o.gear)
      bones.spine:add(self.gear)
    end
    self.arm = if T(o.arm) then o.arm else nil
    self.punch = nil
    self.climbT = nil
    self.landDip = 0
    self.hitT = 0
    self.block = nil
    self.dodge = nil
    self.jack = nil
    self.roll = nil
    self.target = R.merge(self.blend)
    self.speed = 0
    self.t = random() * 10
  end
  Humanoid.surface = function(self, k)
    if not T(self.geo[ix(k)]) then
      self.geo[ix(k)] = buildBody(nil, self.o, k == 0)
      if self.o.limp then
        bendWrist(nil, self.geo[ix(k)], self.J)
      end
    end
    return self.geo[ix(k)]
  end
  Humanoid.wear = function(self, o)
    self.o = R.merge(DEFAULTS, o)
    for _, g in self.geo do
      if T(g) then
        g:dispose()
      end
    end
    self.geo = { false, false }
    self.lod = 1
    self.mesh.geometry = self:surface(1)
  end
  Humanoid.sitAt = function(self, top)
    local J = self.J
    local U = J.shoulder - J.elbow
    local F = J.elbow - J.wrist
    local y = J.shoulder - J.hip + J.knee + 0.045
    local down = clamp(nil, y - (if T(top) then top + 0.03 else J.knee + 0.14), 0.05, 0.44)
    local fwd = if T(top) then 0.39 else 0.3
    local d = math.min(hypot(down, fwd), (U + F) * 0.985)
    local at = math.atan2(fwd, down)
    local a = math.acos((U * U + d * d - F * F) / (2 * U * d))
    local e = math.acos((U * U + F * F - d * d) / (2 * U * F))
    self.rest = { a - at, e - math.pi }
  end
  Humanoid.setFar = function(self, far, mayBuild)
    if mayBuild == nil then
      mayBuild = true
    end
    local k = if far then 1 else 0
    local fresh = not T(self.geo[k + 1])
    if k == self.lod or (fresh and not mayBuild) then
      return false
    end
    self.lod = k
    self.mesh.geometry = self:surface(k)
    return fresh
  end
  Humanoid.slim = function(self)
    if self.lod == 1 and T(self.geo[1]) then
      self.geo[1]:dispose()
      self.geo[1] = nil
    end
  end
  Humanoid.hold = function(self, what)
    if what == self.held then
      return
    end
    self.held = what
    if self.prop then
      self.prop:removeFromParent()
      self.prop = nil
    end
    if not T(what) then
      return
    end
    local y = 0.432 * self.H - self.J.elbow
    if what ~= "phone" and what ~= "clippers" then
      self.prop = armMesh(nil, what)
      local left = what == "sling"
      self.prop.position:set((if left then -0.005 else 0.005) * self.H, y + (if what == "pen" then -0.012 else 0), 0.004)
      local _ = (if left then self.bones.foreL else self.bones.foreR):add(self.prop)
      return
    end
    self.prop = if what == "phone" then THREE.Mesh.new(PROP.phone, { PROP.black, PROP.black, PROP.black, PROP.black, PROP.screen, PROP.black }) else THREE.Mesh.new(PROP.clippers, PROP.black)
    if what == "phone" then
      self.prop.position:set(0.062, y, 0.03)
    else
      self.prop.position:set(0.012, y - 0.025, 0.012)
    end
    self.bones.foreR:add(self.prop)
  end
  Humanoid.stow = function(self, strum, drum, sit)
    local g = self.gear
    if T(self.bare) then
      g.visible = false
      return
    end
    local H = self.H
    local k = if self.o.gear == "drum" then 0 else strum
    local J = self.J
    local function y(_, v) return v * (H or nan) - J.waist end
    local deep = (if (self.o.belly or 0) ~= 0 then self.o.belly else 0) * 0.02 + (self.o.build - 1) * 0.05
    if self.o.gear == "pack" or self.o.gear == "satchel" then
      g.visible = (self.blend.fall or nan) < 0.3
      g.position:set(0, y(nil, 0.705), -(0.062 * math.pow(self.o.build, 0.8) + 0.004) * (H or nan) - 0.062)
      g.rotation:set(0.03, math.pi, 0)
    elseif R.includes(({ "guitar", "bass", "electric" }), self.o.gear) then
      g.visible = (sit < 0.5 or (k or nan) > 0.5) and (self.blend.fall or nan) < 0.3
      if (k or nan) > 0.5 then
        g.position:set(-0.05 * (H or nan), y(nil, 0.635), (0.105 + deep) * (H or nan))
        g.rotation:set(-0.12, 0, -1.22)
      else
        g.position:set(-0.01 * (H or nan), y(nil, 0.66), -(0.1 + deep * 0.6) * (H or nan))
        g.rotation:set(0, math.pi, 0.34)
      end
    elseif self.o.gear == "trumpet" then
      g.visible = (sit < 0.5 or (k or nan) > 0.5) and (self.blend.fall or nan) < 0.3
      if (k or nan) > 0.5 then
        g.position:set(0, y(nil, 0.885) - 0.026, (0.082 + 0.006) * (H or nan) + 0.262)
        g.rotation:set(-0.04, 0, 0)
      else
        g.position:set(-(0.125 * math.pow(self.o.build, 0.8) + 0.02) * (H or nan), y(nil, 0.5), 0.01 * (H or nan))
        g.rotation:set(1.35, 0, 0)
      end
    elseif self.o.gear == "sidebag" then
      g.visible = sit < 0.5 and (self.blend.fall or nan) < 0.3
      g.position:set(-(0.118 * math.pow(self.o.build, 0.8) + 0.006) * (H or nan), y(nil, 0.515), -0.035 * (H or nan))
      g.rotation:set(0, -math.pi / 2 - 0.12, 0.05)
    elseif self.o.gear == "drum" then
      g.visible = (drum or nan) > 0.5 and sit < 0.5
      g.position:set(0, y(nil, 0.585), (0.175 + deep) * (H or nan))
      g.rotation:set(0.14, 0, 0)
    else
      g.visible = sit < 0.5
      g.position:set(0.112 * (H or nan), y(nil, 0.56), 0.02 * (H or nan))
      g.rotation:set(0, math.pi / 2, 0)
    end
  end
  Humanoid.get_reach = function(self)
    local J = self.J
    local U = J.shoulder - J.elbow
    local F = J.elbow - J.wrist + 0.035 * self.H
    return { -U * math.sin(CARRY[1]) - F * math.sin(CARRY[1] + CARRY[2]), J.shoulder - U * math.cos(CARRY[1]) - F * math.cos(CARRY[1] + CARRY[2]) }
  end
  Humanoid.dispose = function(self)
    for _, g in self.geo do
      if T(g) then
        g:dispose()
      end
    end
    self.mesh.skeleton:dispose()
  end
  Humanoid.set = function(self, mode, on)
    if on == nil then
      on = true
    end
    self.target[ix(mode)] = if T(on) then 1 else 0
  end
  Humanoid.clearModes = function(self)
    for k in self.target do
      self.target[k] = 0
    end
  end
  Humanoid.update = function(self, dt, speed)
    local b = self.bones
    local J = self.J
    local H = self.H
    self.t += dt
    for k in self.blend do
      self.blend[k] = damp(nil, self.blend[k], self.target[k], if k == "air" then 12 else 8, dt)
    end
    local mo = self.mount
    if T(mo) then
      local _t9 = ss(nil, if T(mo.car) then 0.36 else 0.34, 0.9, mo.u)
      self.target.ride = _t9
      self.blend.ride = _t9
    end
    self.speed = damp(nil, self.speed, speed, 10, dt)
    local sp = self.speed
    local moving = clamp(nil, sp / 1.2, 0, 1)
    self.phase += R.num(self.back) * (dt or nan) * (if (sp or nan) > 4 then 4 + (sp - 4) * 0.25 else sp) * 4.4 / ((H or nan) / 1.7)
    local ph = self.phase
    local run = clamp(nil, (sp - 2.5) / 2.3, 0, 1)
    local air = self.blend.air
    local amp = (0.38 + run * 0.4) * moving * (1 - R.num(air))
    local sit = self.blend.sit
    local ride = self.blend.ride
    local fall = self.blend.fall
    local crouch = self.blend.crouch
    local still = 1 - math.max(sit, ride, fall)
    local s = math.sin(ph)
    local c = math.cos(ph)
    local legL = s * amp * still
    local legR = -s * amp * still
    local kneeL = math.max(0, math.sin((ph or nan) - 1.2)) * amp * 1.6 * still
    local kneeR = math.max(0, math.sin((ph or nan) + math.pi - 1.2)) * amp * 1.6 * still
    if (run or nan) > 0.01 then
      local k = run * moving * still * (1 - R.num(air))
      local function heel(_, a) return 0.35 + 1.25 * math.pow(math.max(0, math.sin((a or nan) - 1.35)), 1.2) end
      kneeL = lerp(nil, kneeL, heel(nil, ph), k)
      kneeR = lerp(nil, kneeR, heel(nil, (ph or nan) + math.pi), k)
      legL = lerp(nil, legL, s * 0.68 - 0.22, k)
      legR = lerp(nil, legR, -s * 0.68 - 0.22, k)
    end
    local thL = legL - sit * SIT - R.num(ride) * 1.15 - R.num(crouch) * 1.1
    local thR = legR - sit * SIT - R.num(ride) * 1.15 - R.num(crouch) * 1.1
    local shL = kneeL + sit * SIT + R.num(ride) * 1.25 + R.num(crouch) * 2
    local shR = kneeR + sit * SIT + R.num(ride) * 1.25 + R.num(crouch) * 2
    local bob = math.abs(c) * 0.025 * moving * still * (1 + run)
    local sitDrop = sit * (J.hip - J.knee - 0.045) + R.num(crouch) * 0.32 * ((H or nan) / 1.7)
    local hipY = J.hip + bob - sitDrop
    local breathe = math.sin(self.t * 1.8) * 0.012
    local spX = run * 0.22 * still + breathe + R.num(ride) * 0.25 + R.num(self.blend.phone) * 0.12 + R.num(crouch) * 0.3
    local spY = s * 0.07 * moving * still
    local headX = -run * 0.12 - R.num(self.blend.phone) * 0.4
    local armAmp = (0.35 + run * 0.6) * moving * still * (1 - R.num(air))
    local aL = -s * armAmp
    local aR = s * armAmp
    local fL = -0.15 - run * 1.1 * moving
    local fR = -0.15 - run * 1.1 * moving
    local zL = if self.o.female then 0.1 else 0.085
    local zR = -zL
    local sa, sf = self.rest[1], self.rest[2]
    aL = lerp(nil, aL, sa, sit)
    aR = lerp(nil, aR, sa, sit)
    fL = lerp(nil, fL, sf, sit)
    fR = lerp(nil, fR, sf, sit)
    aL = lerp(nil, aL, -1.27, ride)
    aR = lerp(nil, aR, -1.27, ride)
    fL = lerp(nil, fL, -0.25, ride)
    fR = lerp(nil, fR, -0.25, ride)
    zL = lerp(nil, zL, 0.26, ride)
    zR = lerp(nil, zR, -0.26, ride)
    local wave = self.blend.wave
    local eat = self.blend.eat
    local cheer = self.blend.cheer
    local phone = self.blend.phone
    local point = self.blend.point
    aR = lerp(nil, aR, 0, wave)
    zR = lerp(nil, zR, -2.6 + math.sin(self.t * 9) * 0.25 * (wave or nan), wave)
    fR = lerp(nil, fR, -0.3, wave)
    aR = lerp(nil, aR, -0.9, eat)
    fR = lerp(nil, fR, -1.9 + math.sin(self.t * 6) * 0.25, eat)
    local play = self.blend.play
    if (play or nan) > 0.01 then
      aL = lerp(nil, aL, -0.62, play)
      aR = lerp(nil, aR, -0.62, play)
      fL = lerp(nil, fL, -0.95 + math.sin(self.t * 7) * 0.09, play)
      fR = lerp(nil, fR, -0.95 + math.sin(self.t * 9 + 1) * 0.09, play)
      zL = lerp(nil, zL, 0.12 + math.sin(self.t * 1.3) * 0.1, play)
      zR = lerp(nil, zR, -0.12 + math.sin(self.t * 1.7) * 0.1, play)
    end
    local game_ = self.blend.game
    local inL = 0
    local inR = 0
    if (game_ or nan) > 0.01 then
      local j = if math.sin(self.t * 0.7) > 0.8 then math.sin(self.t * 17) * 0.05 else 0
      aL = lerp(nil, aL, -0.5 + j, game_)
      aR = lerp(nil, aR, -0.5 + j, game_)
      fL = lerp(nil, fL, -1.5 + math.sin(self.t * 11) * 0.02, game_)
      fR = lerp(nil, fR, -1.5 + math.sin(self.t * 13) * 0.02, game_)
      zL = lerp(nil, zL, -0.12, game_)
      zR = lerp(nil, zR, 0.12, game_)
      inL = -0.36 * (game_ or nan)
      inR = 0.36 * (game_ or nan)
      headX = lerp(nil, headX, 0.42, game_)
      spX = lerp(nil, spX, 0.14, game_)
    end
    local wai = self.blend.wai
    if (wai or nan) > 0.01 then
      aL = lerp(nil, aL, -0.4, wai)
      aR = lerp(nil, aR, -0.4, wai)
      fL = lerp(nil, fL, -2.32, wai)
      fR = lerp(nil, fR, -2.32, wai)
      zL = lerp(nil, zL, -0.03, wai)
      zR = lerp(nil, zR, 0.03, wai)
      inL = lerp(nil, inL, -0.47, wai)
      inR = lerp(nil, inR, 0.47, wai)
      spX = lerp(nil, spX, 0.22, wai)
      headX = lerp(nil, headX, 0.4, wai)
    end
    local pee = self.blend.pee
    if (pee or nan) > 0.01 then
      aL = lerp(nil, aL, -0.12, pee)
      aR = lerp(nil, aR, -0.12, pee)
      fL = lerp(nil, fL, -0.72, pee)
      fR = lerp(nil, fR, -0.72, pee)
      zL = lerp(nil, zL, 0.02, pee)
      zR = lerp(nil, zR, -0.02, pee)
      inL = lerp(nil, inL, -0.62, pee)
      inR = lerp(nil, inR, 0.62, pee)
      spX = lerp(nil, spX, -0.1 + math.sin(self.t * 2.3) * 0.02, pee)
      headX = lerp(nil, headX, 0.2 - 0.45 * math.max(0, math.sin(self.t * 0.9)), pee)
    end
    local moon = self.blend.moon
    if (moon or nan) > 0.01 then
      thL = lerp(nil, thL, s * 0.34 - 0.3 * math.max(0, math.sin((ph or nan) - 1.2)), moon)
      thR = lerp(nil, thR, -s * 0.34 - 0.3 * math.max(0, math.sin((ph or nan) + math.pi - 1.2)), moon)
      shL = lerp(nil, shL, 0.95 * math.max(0, math.sin((ph or nan) - 1.2)), moon)
      shR = lerp(nil, shR, 0.95 * math.max(0, math.sin((ph or nan) + math.pi - 1.2)), moon)
      aR = lerp(nil, aR, -1.28, moon)
      fR = lerp(nil, fR, -2.26, moon)
      zR = lerp(nil, zR, -0.34, moon)
      inR = lerp(nil, inR, 0.29, moon)
      aL = lerp(nil, aL, -s * 0.42, moon)
      fL = lerp(nil, fL, -0.35, moon)
      zL = lerp(nil, zL, 0.16, moon)
      spX = lerp(nil, spX, 0.14, moon)
      headX = lerp(nil, headX, 0.3, moon)
    end
    local carry = self.blend.carry
    if (carry or nan) > 0.01 then
      aL = lerp(nil, aL, CARRY[1], carry)
      aR = lerp(nil, aR, CARRY[1], carry)
      fL = lerp(nil, fL, CARRY[2], carry)
      fR = lerp(nil, fR, CARRY[2], carry)
      zL = lerp(nil, zL, 0.03, carry)
      zR = lerp(nil, zR, -0.03, carry)
      spX = lerp(nil, spX, -0.05, carry)
      spY = lerp(nil, spY, 0, carry)
      headX = lerp(nil, headX, 0.12, carry)
    end
    local cut = self.blend.cut
    if (cut or nan) > 0.01 then
      local w = math.sin(self.t * 1.1)
      aL = lerp(nil, aL, -1.12 + w * 0.05, cut)
      fL = lerp(nil, fL, -0.42, cut)
      zL = lerp(nil, zL, -0.2, cut)
      aR = lerp(nil, aR, -1.08 + math.sin(self.t * 8) * 0.035 - w * 0.09, cut)
      fR = lerp(nil, fR, -0.5 + math.sin(self.t * 8 + 1) * 0.07, cut)
      zR = lerp(nil, zR, 0.16 + w * 0.12, cut)
      headX = lerp(nil, headX, 0.24, cut)
      spX = lerp(nil, spX, 0.06, cut)
    end
    local weld = self.blend.weld
    local squat = self.blend.squat
    local grind = self.blend.grind
    if (squat or nan) > 0.01 then
      thL = lerp(nil, thL, -1.95, squat)
      thR = lerp(nil, thR, -1.95, squat)
      shL = lerp(nil, shL, 2.45, squat)
      shR = lerp(nil, shR, 2.45, squat)
      hipY = lerp(nil, hipY, 0.172 * (H or nan), squat)
      spX = lerp(nil, spX, 0.5, squat)
      headX = lerp(nil, headX, -0.1, squat)
      aL = lerp(nil, aL, -1.2, squat)
      aR = lerp(nil, aR, -1, squat)
      fL = lerp(nil, fL, -0.5, squat)
      fR = lerp(nil, fR, -0.6, squat)
    end
    if (weld or nan) > 0.01 then
      local u = math.sin(self.t * 0.55)
      local q = R.num(grind) * math.sin(self.t * 47) * 0.012
      local lo = squat
      aR = lerp(nil, aR, lerp(nil, -0.62 - R.num(grind) * 0.3, -1.5, lo) + q, weld)
      fR = lerp(nil, fR, lerp(nil, -1.17 + R.num(grind) * 0.22, -0.28, lo) - q, weld)
      zR = lerp(nil, zR, 0.1 + u * 0.12, weld)
      aL = lerp(nil, aL, lerp(nil, -0.7 - R.num(grind) * 0.25, -1.4, lo) + q, weld)
      fL = lerp(nil, fL, lerp(nil, -0.85, -0.3, lo) - q, weld)
      zL = lerp(nil, zL, lerp(nil, -0.06, 0.12, lo) - R.num(grind) * 0.12, weld)
      spX = lerp(nil, spX, lerp(nil, 0.3, 0.52, lo), weld)
      spY = lerp(nil, spY, u * 0.06, weld)
      headX = lerp(nil, headX, 0.2, weld)
    end
    local pour = self.blend.pour
    local match = self.blend.match
    if (pour or nan) > 0.01 then
      local u = math.sin(self.t * 1.1)
      aR = lerp(nil, aR, -0.78 + u * 0.04, pour)
      fR = lerp(nil, fR, -0.55, pour)
      zR = lerp(nil, zR, 0.1 + u * 0.05, pour)
      aL = lerp(nil, aL, -0.42, pour)
      fL = lerp(nil, fL, -0.95, pour)
      zL = lerp(nil, zL, -0.3, pour)
      inL = lerp(nil, inL, -0.35, pour)
      spX = lerp(nil, spX, 0.16, pour)
      spY = lerp(nil, spY, u * 0.12, pour)
      headX = lerp(nil, headX, 0.26, pour)
    end
    if (match or nan) > 0.01 then
      local u = (if (self.struck or 0) ~= 0 then self.struck else 0) * math.pow(math.max(0, math.sin(self.t * 10)), 2)
      aL = lerp(nil, aL, -0.62, match)
      fL = lerp(nil, fL, -1.15, match)
      zL = lerp(nil, zL, -0.22, match)
      inL = lerp(nil, inL, -0.3, match)
      aR = lerp(nil, aR, -0.66 - u * 0.14, match)
      fR = lerp(nil, fR, -1.05 - u * 0.12, match)
      zR = lerp(nil, zR, 0.2 - u * 0.22, match)
      inR = lerp(nil, inR, 0.25, match)
      spX = lerp(nil, spX, 0.14, match)
      headX = lerp(nil, headX, 0.3, match)
    end
    aR = lerp(nil, aR, -0.5, phone)
    fR = lerp(nil, fR, -1.75, phone)
    zR = lerp(nil, zR, 0.2, phone)
    aL = lerp(nil, aL, -0.35, phone)
    fL = lerp(nil, fL, -1.6, phone)
    zL = lerp(nil, zL, -0.2, phone)
    local bag = R.includes(HANDLE, self.arm)
    aR = lerp(nil, aR, if bag then -0.95 else -1.5, point)
    fR = lerp(nil, fR, if bag then -0.35 else 0, point)
    if (cheer or nan) > 0.01 then
      zL = lerp(nil, zL, 2.7, cheer)
      zR = lerp(nil, zR, -2.7, cheer)
      fL = lerp(nil, fL, -0.3 + math.sin(self.t * 10) * 0.3, cheer)
      fR = lerp(nil, fR, -0.3 - math.sin(self.t * 10) * 0.3, cheer)
      aL = lerp(nil, aL, 0, cheer)
      aR = lerp(nil, aR, 0, cheer)
    end
    local strum = self.blend.strum
    local drum = self.blend.drum
    if (strum or nan) > 0.01 and self.o.gear == "trumpet" then
      local f = math.sin(self.t * 10.5) * 0.02
      aR = lerp(nil, aR, -1, strum)
      fR = lerp(nil, fR, -1.5 + f, strum)
      zR = lerp(nil, zR, -0.12, strum)
      inR = lerp(nil, inR, 0.5, strum)
      aL = lerp(nil, aL, -1, strum)
      fL = lerp(nil, fL, -1.5, strum)
      zL = lerp(nil, zL, 0.12, strum)
      inL = lerp(nil, inL, -0.5, strum)
      headX = lerp(nil, headX, -0.04, strum)
    elseif (strum or nan) > 0.01 then
      local beat = math.sin(self.t * 10.5)
      aR = lerp(nil, aR, 0.12, strum)
      fR = lerp(nil, fR, -1.5 + beat * 0.16, strum)
      zR = lerp(nil, zR, -0.42, strum)
      inR = lerp(nil, inR, 0.55 + beat * 0.05, strum)
      aL = lerp(nil, aL, -0.62, strum)
      fL = lerp(nil, fL, -1.45, strum)
      zL = lerp(nil, zL, 0.5 + math.sin(self.t * 1.3) * 0.05, strum)
      inL = lerp(nil, inL, 0.1, strum)
      headX = lerp(nil, headX, 0.16, strum)
    end
    if (drum or nan) > 0.01 then
      local function hit(_, p) return math.pow(math.max(0, math.sin(self.t * 10.5 + p)), 2) * 0.42 end
      aL = lerp(nil, aL, -0.38, drum)
      aR = lerp(nil, aR, -0.38, drum)
      fL = lerp(nil, fL, -1.02 - hit(nil, 0), drum)
      fR = lerp(nil, fR, -1.02 - hit(nil, math.pi), drum)
      zL = lerp(nil, zL, 0.2, drum)
      zR = lerp(nil, zR, -0.2, drum)
      inL = lerp(nil, inL, -0.25, drum)
      inR = lerp(nil, inR, 0.25, drum)
      headX = lerp(nil, headX, 0.22, drum)
    end
    if bag then
      local k = still * (1 - R.num(air)) * (1 - (point or nan))
      aR = lerp(nil, aR, aR * 0.3, k)
      fR = lerp(nil, fR, -0.05, k)
      zR = lerp(nil, zR, -0.19, k)
      inR = lerp(nil, inR, 0.1, k)
    end
    if (self.arm == "tea" or R.includes(EATS, self.arm)) and (self.blend.sit or nan) < 0.5 then
      local k = 1 - self.blend.guard
      local sip = math.max(0, math.sin(self.t * 0.55) - 0.86) / 0.14 * (1 - moving)
      aR = lerp(nil, aR, -0.34 - sip * 0.55, k)
      fR = lerp(nil, fR, -1.24 - sip * 0.75, k)
      zR = lerp(nil, zR, 0.02, k)
      headX = lerp(nil, headX, -0.05, sip * k)
    end
    if (air or nan) > 0.01 then
      local v = clamp(nil, if (self.airV or 0) ~= 0 then self.airV else 0, -1, 1)
      local up = math.max(0, v)
      local down = math.max(0, -v)
      thL = lerp(nil, thL, -0.95 - up * 0.35 + down * 0.45, air)
      thR = lerp(nil, thR, -0.2 - up * 0.2 + down * 0.1, air)
      shL = lerp(nil, shL, 1.35 + up * 0.4 - down * 0.7, air)
      shR = lerp(nil, shR, 0.75 + up * 0.3 - down * 0.4, air)
      aL = lerp(nil, aL, -0.55 - up * 0.5, air)
      aR = lerp(nil, aR, -0.3 - up * 0.6, air)
      zL = lerp(nil, zL, 0.5 + down * 0.3, air)
      zR = lerp(nil, zR, -0.5 - down * 0.3, air)
      fL = lerp(nil, fL, -0.7, air)
      fR = lerp(nil, fR, -0.7, air)
      spX = lerp(nil, spX, 0.1 + down * 0.08, air)
    end
    if (self.landDip or nan) > 0.001 then
      local ld = self.landDip
      self.landDip = math.max(0, (ld or nan) - (dt or nan) * 3.2)
      local k = math.sin(math.min(1, ld) * math.pi * 0.5) * (if (self.landAmt or 0) ~= 0 then self.landAmt else 0.5)
      hipY -= 0.17 * ((H or nan) / 1.7) * k
      thL -= 0.75 * k
      thR -= 0.75 * k
      shL += 1.45 * k
      shR += 1.45 * k
      spX += 0.35 * k
      aL -= 0.35 * k
      aR -= 0.35 * k
      zL += 0.25 * k
      zR -= 0.25 * k
    end
    if self.climbT ~= nil then
      local t = self.climbT
      local k1 = ss(nil, 0, 0.42, t)
      local k2 = ss(nil, 0.38, 0.95, t)
      local vault = self.climbKind == "vault"
      local reach = if vault then -1.7 else -2.75
      aL = lerp(nil, lerp(nil, aL, reach, k1), -0.35, k2)
      aR = lerp(nil, lerp(nil, aR, reach + 0.12, k1), -0.45, k2)
      fL = lerp(nil, lerp(nil, fL, -0.25, k1), -0.1, k2)
      fR = lerp(nil, lerp(nil, fR, -0.3, k1), -0.1, k2)
      zL = lerp(nil, zL, 0.18, k1)
      zR = lerp(nil, zR, -0.18, k1)
      thL = lerp(nil, lerp(nil, thL, if vault then -0.9 else -1.35, k1), -1.45, k2)
      shL = lerp(nil, lerp(nil, shL, 1.7, k1), if vault then 0.6 else 2, k2)
      thR = lerp(nil, lerp(nil, thR, -0.15, k1), if vault then -1.3 else -1.25, k2)
      shR = lerp(nil, lerp(nil, shR, 0.45, k1), if vault then 0.7 else 2.1, k2)
      spX = lerp(nil, spX, 0.35 + 0.3 * k2, math.max(k1, 1 - (1 - k2)))
      headX = lerp(nil, headX, -0.25 + 0.4 * k2, k1)
      if vault then
        spY = lerp(nil, spY, 0.35, k2 * (1 - ss(nil, 0.85, 1, t)))
      end
    end
    local swL = 0
    local swR = 0
    if T(mo) then
      local w = math.sin(math.pi * ss(nil, 0.14, 0.86, mo.u))
      local a = ss(nil, 0, 0.3, mo.u) * (1 - ss(nil, 0.85, 1, mo.u))
      if T(mo.car) then
        spX += 0.55 * w
        headX -= 0.1 * w
        if (mo.side or nan) > 0 then
          thR -= 0.7 * w
          shR += 0.8 * w
          aR = lerp(nil, aR, -1.3, a * 0.8)
        else
          thL -= 0.7 * w
          shL += 0.8 * w
          aL = lerp(nil, aL, -1.3, a * 0.8)
        end
      else
        aL = lerp(nil, aL, -1, a)
        aR = lerp(nil, aR, -1, a)
        fL = lerp(nil, fL, -0.45, a)
        fR = lerp(nil, fR, -0.45, a)
        spX += 0.3 * w
        if (mo.side or nan) > 0 then
          thR += 1 * w
          shR += 0.75 * w
          swR = -1.05 * w
          thL += 0.3 * w
        else
          thL += 1 * w
          shL += 0.75 * w
          swL = 1.05 * w
          thR += 0.3 * w
        end
      end
    end
    local guard = self.blend.guard
    if (guard or nan) > 0.01 then
      aL = lerp(nil, aL, -1.1, guard)
      aR = lerp(nil, aR, -1.1, guard)
      fL = lerp(nil, fL, -2, guard)
      fR = lerp(nil, fR, -2, guard)
      zL = lerp(nil, zL, -0.28, guard)
      zR = lerp(nil, zR, 0.28, guard)
      spX = lerp(nil, spX, 0.12, guard)
    end
    local armed = self.blend.armed * (1 - (guard or nan))
    local aim = self.blend.aim
    local gun = GUNS[ix(self.arm)]
    if (self.recoil or nan) > 0 then
      self.recoil = math.max(0, self.recoil - (dt or nan) * 9)
    end
    if armed > 0.01 then
      if self.inView and self.arm == "popgun" then
        aR = lerp(nil, aR, -0.74, armed)
        fR = lerp(nil, fR, -0.95, armed)
        zR = lerp(nil, zR, -0.12, armed)
        inR = lerp(nil, inR, 0.12, armed)
        aL = lerp(nil, aL, -1.05, armed)
        fL = lerp(nil, fL, -0.5, armed)
        zL = lerp(nil, zL, -0.42, armed)
        inL = lerp(nil, inL, -0.1, armed)
      elseif self.inView and self.arm == "stick" then
        aR = lerp(nil, aR, -0.9, armed)
        fR = lerp(nil, fR, -0.3, armed)
        zR = lerp(nil, zR, -0.2, armed)
        inR = lerp(nil, inR, -0.12, armed)
      elseif T(gun) and gun.two then
        aR = lerp(nil, aR, -0.18, armed)
        fR = lerp(nil, fR, -1.15, armed)
        zR = lerp(nil, zR, -0.16, armed)
        inR = lerp(nil, inR, 0.62, armed)
        aL = lerp(nil, aL, -0.62, armed)
        fL = lerp(nil, fL, -1.12, armed)
        zL = lerp(nil, zL, 0.02, armed)
        inL = lerp(nil, inL, -0.42, armed)
      elseif self.arm == "sling" then
        aL = lerp(nil, aL, if self.inView then -0.92 else -0.75, armed)
        fL = lerp(nil, fL, if self.inView then -0.8 else -0.95, armed)
        zL = lerp(nil, zL, -0.12, armed)
        aR = lerp(nil, aR, -0.5, armed)
        fR = lerp(nil, fR, -1.35, armed)
        zR = lerp(nil, zR, 0.18, armed)
      elseif self.arm == "umbrella" or self.arm == "cane" then
        aR = lerp(nil, aR, -0.22, armed)
        fR = lerp(nil, fR, -0.62, armed)
        zR = lerp(nil, zR, -0.2, armed)
        inR = lerp(nil, inR, -0.12, armed)
      else
        aR = lerp(nil, aR, -0.62, armed)
        fR = lerp(nil, fR, -1.05, armed)
        zR = lerp(nil, zR, -0.1, armed)
      end
    end
    if (aim or nan) > 0.01 and T(gun) then
      local up = if T(self.aimUp) then self.aimUp else 0
      local kick = (if (self.recoil or 0) ~= 0 then self.recoil else 0) * 0.12
      if gun.two then
        aR = lerp(nil, aR, -0.76 - R.num(up) * 0.6 + kick, aim)
        fR = lerp(nil, fR, -0.81 - R.num(up) * 0.4 - kick, aim)
        zR = lerp(nil, zR, -0.02, aim)
        inR = lerp(nil, inR, 0, aim)
        aL = lerp(nil, aL, -1 - R.num(up), aim)
        fL = lerp(nil, fL, -0.36, aim)
        zL = lerp(nil, zL, -0.5, aim)
        inL = lerp(nil, inL, -0.1, aim)
        headX = lerp(nil, headX, 0.06 - R.num(up) * 0.6, aim)
        spY = lerp(nil, spY, 0, aim)
        spX = lerp(nil, spX, 0.07, aim)
      else
        aR = lerp(nil, aR, -1.5 - R.num(up) - kick * 2, aim)
        fR = lerp(nil, fR, -0.07, aim)
        zR = lerp(nil, zR, 0.07, aim)
        inR = lerp(nil, inR, 0, aim)
        spY = lerp(nil, spY, 0.12, aim)
        headX = lerp(nil, headX, -up * 0.6, aim)
      end
      thL = lerp(nil, thL, -0.22, aim * (1 - moving))
      shL = lerp(nil, shL, 0.24, aim * (1 - moving))
      thR = lerp(nil, thR, 0.2, aim * (1 - moving))
      shR = lerp(nil, shR, 0.12, aim * (1 - moving))
    elseif (aim or nan) > 0.01 then
      aL = lerp(nil, aL, -1.5 - R.num(if T(self.aimUp) then self.aimUp else 0), aim)
      fL = lerp(nil, fL, -0.06, aim)
      zL = lerp(nil, zL, -0.24, aim)
      aR = lerp(nil, aR, -1.35 - R.num(if T(self.aimUp) then self.aimUp else 0) * 0.7, aim)
      fR = lerp(nil, fR, -1.95 + 0.5 * (1 - (self.draw or 1)), aim)
      zR = lerp(nil, zR, -0.3, aim)
      inR = lerp(nil, inR, 0.5, aim)
      spY = lerp(nil, spY, -0.22, aim)
      headX = lerp(nil, headX, 0, aim)
    end
    local pu = self.punch
    if T(pu) then
      pu.t += dt
      local u = pu.t / pu.dur
      if u >= 1 then
        self.punch = nil
      else
        local ext = if u < 0.32 then ss(nil, 0, 0.32, u) else 1 - ss(nil, 0.45, 1, u)
        if pu.kind == "swing" then
          local up = if u < 0.5 then ss(nil, 0, 0.34, u) else 1 - ss(nil, 0.5, 0.66, u)
          local dn = if u < 0.5 then 0 else ss(nil, 0.5, 0.66, u) * (1 - ss(nil, 0.78, 1, u))
          aR = lerp(nil, lerp(nil, aR, -2.75, up), -1.15, dn)
          fR = lerp(nil, lerp(nil, fR, -1.15, up), -0.12, dn)
          zR = lerp(nil, zR, 0.05, math.max(up, dn))
          spX = lerp(nil, lerp(nil, spX, -0.16, up), 0.3, dn)
          spY = lerp(nil, lerp(nil, spY, -0.2, up), 0.22, dn)
        elseif pu.kind == "swipe" then
          local up = if u < 0.42 then ss(nil, 0, 0.3, u) else 1 - ss(nil, 0.42, 0.56, u)
          local dn = if u < 0.42 then 0 else ss(nil, 0.42, 0.56, u) * (1 - ss(nil, 0.74, 1, u))
          aR = lerp(nil, lerp(nil, aR, -2.3, up), -1.35, dn)
          fR = lerp(nil, lerp(nil, fR, -1.5, up), -0.1, dn)
          zR = lerp(nil, lerp(nil, zR, -0.55, up), 0.42, dn)
          spY = lerp(nil, lerp(nil, spY, -0.45, up), 0.5, dn)
          spX = lerp(nil, lerp(nil, spX, -0.08, up), 0.24, dn)
          aL = lerp(nil, aL, -0.9, math.max(up, dn))
          fL = lerp(nil, fL, -1.1, math.max(up, dn))
        elseif pu.kind == "stab" then
          local bk = if u < 0.4 then ss(nil, 0, 0.32, u) else 1 - ss(nil, 0.4, 0.54, u)
          local out = if u < 0.4 then 0 else ss(nil, 0.4, 0.54, u) * (1 - ss(nil, 0.72, 1, u))
          aR = lerp(nil, lerp(nil, aR, 0.55, bk), -1.42, out)
          fR = lerp(nil, lerp(nil, fR, -1.9, bk), -0.08, out)
          zR = lerp(nil, zR, 0.06, out)
          spY = lerp(nil, lerp(nil, spY, -0.32, bk), 0.34, out)
          spX = lerp(nil, spX, 0.3, out)
          thL = lerp(nil, thL, -0.45, out)
        elseif pu.kind == "stomp" then
          local up = if u < 0.4 then ss(nil, 0, 0.34, u) else 1 - ss(nil, 0.4, 0.56, u)
          local dn = if u < 0.4 then 0 else ss(nil, 0.4, 0.56, u) * (1 - ss(nil, 0.72, 1, u))
          thR = lerp(nil, lerp(nil, thR, -1.65, up), -0.62, dn)
          shR = lerp(nil, lerp(nil, shR, 1.7, up), 0.3, dn)
          thL = lerp(nil, thL, -0.12, dn)
          shL = lerp(nil, shL, 0.25, dn)
          spX = lerp(nil, lerp(nil, spX, -0.1, up), 0.32, dn)
          zL = lerp(nil, zL, 0.7, up)
          zR = lerp(nil, zR, -0.7, up)
        elseif pu.kind == "kick" then
          thR = lerp(nil, thR, -1.55, ext)
          shR = lerp(nil, shR, 0.12, ext)
          thL = lerp(nil, thL, 0.15, ext)
          spX = lerp(nil, spX, -0.28, ext)
          aL = lerp(nil, aL, -0.9, ext)
          aR = lerp(nil, aR, 0.2, ext)
          zR = lerp(nil, zR, -0.6, ext)
        else
          if (pu.side or nan) > 0 then
            aR = lerp(nil, aR, -1.6, ext)
            fR = lerp(nil, fR, -0.06, ext)
            zR = lerp(nil, zR, 0.02, ext)
          else
            aL = lerp(nil, aL, -1.6, ext)
            fL = lerp(nil, fL, -0.06, ext)
            zL = lerp(nil, zL, -0.02, ext)
          end
          spY = lerp(nil, spY, R.num(pu.side) * 0.26, ext)
          spX = lerp(nil, spX, 0.15, ext)
          if (pu.side or nan) > 0 then
            thL = lerp(nil, thL, -0.25, ext)
          else
            thR = lerp(nil, thR, -0.25, ext)
          end
        end
      end
    end
    local rope = self.blend.rope
    if (rope or nan) > 0.01 then
      aL = lerp(nil, aL, -2.75, rope)
      aR = lerp(nil, aR, -2.5, rope)
      fL = lerp(nil, fL, -0.35, rope)
      fR = lerp(nil, fR, -0.6, rope)
      zL = lerp(nil, zL, -0.2, rope)
      zR = lerp(nil, zR, 0.2, rope)
      thL = lerp(nil, thL, -0.75, rope)
      shL = lerp(nil, shL, 1, rope)
      thR = lerp(nil, thR, -0.4, rope)
      shR = lerp(nil, shR, 0.85, rope)
      spX = lerp(nil, spX, 0.05, rope)
      headX = lerp(nil, headX, 0.3, rope)
    end
    if (self.hitT or nan) > 0 then
      self.hitT -= dt
      local h = math.min(1, self.hitT / 0.3)
      spX = lerp(nil, spX, -0.35, h)
      headX = lerp(nil, headX, -0.4, h)
      spY = lerp(nil, spY, (if (self.hitSide or 0) ~= 0 then self.hitSide else 1) * 0.3, h)
      aL = lerp(nil, aL, 0.35, h)
      aR = lerp(nil, aR, 0.3, h)
      zL = lerp(nil, zL, 0.55, h)
      zR = lerp(nil, zR, -0.55, h)
    end
    local ja = self.jack
    if (ja and ja ~= 0) then
      local u = ja.u
      local g = ss(nil, 0.04, 0.3, u) * (1 - ss(nil, 0.7, 0.96, u))
      local h = ss(nil, 0.4, 0.6, u) * (1 - ss(nil, 0.76, 1, u))
      local low = if T(ja.car) then 0.32 else 0
      local s_ = ja.side
      aL = lerp(nil, aL, lerp(nil, -1.42 + low, -0.72, h), g)
      aR = lerp(nil, aR, lerp(nil, -1.5 + low, -0.8, h), g)
      fL = lerp(nil, fL, lerp(nil, -0.18, -1.25, h), g)
      fR = lerp(nil, fR, lerp(nil, -0.1, -1.15, h), g)
      zL = lerp(nil, zL, 0.02 + 0.3 * h, g)
      zR = lerp(nil, zR, -0.02 - 0.3 * h, g)
      inL = lerp(nil, inL, -0.12, g)
      inR = lerp(nil, inR, 0.12, g)
      spX = lerp(nil, spX, lerp(nil, 0.3 + low * 0.9, -0.2, h), g)
      spY = lerp(nil, spY, R.num(s_) * lerp(nil, -0.1, 0.42, h), g)
      headX = lerp(nil, headX, lerp(nil, -0.12, 0.12, h), g)
      thL = lerp(nil, thL, lerp(nil, -0.42, 0.34, h), g)
      shL = lerp(nil, shL, 0.42, g)
      thR = lerp(nil, thR, lerp(nil, 0.22, -0.5, h), g)
      shR = lerp(nil, shR, 0.36, g)
      hipY -= 0.05 * (H or nan) * g
    end
    local away = 0
    local dg = self.dodge
    local bl = self.block
    if dg then
      local _t10 = dg.t + dt
      dg.t = _t10
      local u = _t10 / dg.dur
      if u >= 1 then
        self.dodge = nil
      else
        local k = ss(nil, 0, 0.22, u) * (1 - ss(nil, 0.55, 1, u))
        away = -dg.side * 0.62 * k
        spX = lerp(nil, spX, 0.3, k)
        headX = lerp(nil, headX, -0.2, k)
        hipY -= 0.085 * (H or nan) * k
        spY = lerp(nil, spY, R.num(dg.side) * 0.3, k)
        thL = lerp(nil, thL, -0.75, k)
        shL = lerp(nil, shL, 1.15, k)
        thR = lerp(nil, thR, -0.55, k)
        shR = lerp(nil, shR, 1, k)
        aL = lerp(nil, aL, -0.95, k)
        aR = lerp(nil, aR, -0.95, k)
        fL = lerp(nil, fL, -2, k)
        fR = lerp(nil, fR, -2, k)
        zL = lerp(nil, zL, 0.1, k)
        zR = lerp(nil, zR, -0.1, k)
      end
    end
    if T(bl) then
      local _t11 = bl.t + dt
      bl.t = _t11
      local u = _t11 / bl.dur
      if u >= 1 then
        self.block = nil
      else
        local k = ss(nil, 0, 0.1, u) * (1 - ss(nil, 0.62, 1, u))
        local jolt = math.exp(-bl.t * 11)
        aL = lerp(nil, aL, -1.62 + 0.2 * jolt, k)
        aR = lerp(nil, aR, -1.62 + 0.2 * jolt, k)
        fL = lerp(nil, fL, -1.5, k)
        fR = lerp(nil, fR, -1.5, k)
        zL = lerp(nil, zL, -0.02, k)
        zR = lerp(nil, zR, 0.02, k)
        inL = lerp(nil, inL, -0.38, k)
        inR = lerp(nil, inR, 0.38, k)
        spX = lerp(nil, spX, 0.24 - 0.3 * jolt, k)
        headX = lerp(nil, headX, 0.34, k)
        spY = lerp(nil, spY, 0, k)
        hipY -= 0.03 * (H or nan) * k
        thL = lerp(nil, thL, -0.4, k)
        shL = lerp(nil, shL, 0.5, k)
        thR = lerp(nil, thR, 0.24, k)
        shR = lerp(nil, shR, 0.3, k)
      end
    end
    local ro = self.roll
    if (ro and ro ~= 0) then
      local q = ro.tuck
      local e = ro.dive
      local up = (if (ro.rise or 0) ~= 0 then ro.rise else 0) * (1 - q)
      thL = lerp(nil, lerp(nil, thL, 0.25, e), -2.05, q)
      shL = lerp(nil, lerp(nil, shL, 0.75, e), 2.25, q)
      thR = lerp(nil, lerp(nil, thR, -0.55, e), -1.8, q)
      shR = lerp(nil, lerp(nil, shR, 1.15, e), 2.1, q)
      aL = lerp(nil, lerp(nil, aL, -2.3, e), -0.42, q)
      fL = lerp(nil, lerp(nil, fL, -0.4, e), -1, q)
      zL = lerp(nil, lerp(nil, zL, 0.35, e), 0.3, q)
      inL = lerp(nil, inL, -0.5, q)
      aR = lerp(nil, lerp(nil, aR, -2, e), -0.3, q)
      fR = lerp(nil, lerp(nil, fR, -0.6, e), -1.15, q)
      zR = lerp(nil, lerp(nil, zR, -0.45, e), -0.3, q)
      inR = lerp(nil, inR, 0.5, q)
      if (ro.loose or 0) ~= 0 then
        local w = ro.loose * (1 - q * 0.45)
        local g = ro.a
        local f = self.t * 7
        thL += w * 0.62 * math.sin(g + 0.6)
        thR += w * 0.62 * math.sin(g * 1.15 + 2.9)
        shL += w * 0.5 * (1 + math.sin(f))
        shR += w * 0.5 * (1 + math.sin(f * 0.8 + 2))
        aL += w * 1 * math.sin(f * 0.9 + 1)
        aR += w * 1 * math.sin(f + 3.4)
        zL += w * (0.75 + 0.4 * math.sin(f * 1.2))
        zR -= w * (0.75 + 0.4 * math.sin(f * 1.1 + 2))
        fL -= w * 0.5
        fR -= w * 0.35
        spY += w * 0.35 * math.sin(f * 0.6)
      end
      spX = lerp(nil, lerp(nil, spX, 0.2, e), 0.78, q) + up * 0.3
      headX = lerp(nil, lerp(nil, headX, -0.4, e), 0.62, q) - up * 0.25
      spY = lerp(nil, spY, 0, q)
      zL += up * 0.3
      zR -= up * 0.3
    end
    b.thighL.rotation:set(thL, 0, R.num(ride) * 0.18 + (squat or nan) * 0.24 + swL)
    b.thighR.rotation:set(thR, 0, -ride * 0.18 - (squat or nan) * 0.24 + swR)
    b.shinL.rotation:set(shL, 0, 0)
    b.shinR.rotation:set(shR, 0, 0)
    local step = moving * still * (1 - R.num(air))
    local function toe(_, th, kn)
      return clamp(nil, -(th + kn), -0.75, 0.75) * (1 - (fall or nan)) * (1 - R.num(air) * 0.6) + step * (0.55 * ss(nil, 0.08, 0.5, th) - 0.3 * ss(nil, 0.15, 0.5, -th) * (1 - ss(nil, 0.2, 0.7, kn))) + R.num(air) * 0.35 + (fall or nan) * 0.45
    end
    b.footL.rotation:set(toe(nil, thL, shL), (fall or nan) * 0.3, 0)
    b.footR.rotation:set(toe(nil, thR, shR), -fall * 0.3, 0)
    if step > 0.01 then
      local function reach(_, th, kn) return (J.hip - J.knee) * math.cos(th) + (J.knee - J.ankle) * math.cos(th + kn) end
      hipY = lerp(nil, hipY, math.max(reach(nil, thL, shL), reach(nil, thR, shR), J.hip - J.ankle - (0.03 + 0.012 * run) * (H or nan)) + J.ankle + run * math.abs(c) * 0.015 * (H or nan), step * (1 - R.num(crouch)) * (if (self.landDip or nan) > 0.001 or self.climbT ~= nil or T(self.punch) then 0.4 else 1))
    end
    local footX = 0
    local footZ = 0
    local tilt = away
    if self.o.limp then
      local k = (1 - (fall or nan)) * (1 - math.max(sit, ride))
      local w = step * k
      local busy = math.max(guard, phone, wave, eat, game_, aim, air, crouch, if T(pu) then 1 else 0)
      thR = lerp(nil, thR, thR * 0.55 - 0.36, k)
      shR = lerp(nil, shR, shR * 0.45 + 0.7, k)
      footX = 0.5 * (1 - (fall or nan) * 0.5)
      footZ = 0.32
      tilt = w * (0.055 + 0.075 * math.max(0, -c))
      spX += 0.05 * k
      hipY -= 0.006 * (H or nan) * w * (1 + c)
      aR = lerp(nil, aR, 0.12 - s * 0.1 * w, k * (1 - busy))
      fR = lerp(nil, fR, -1.35, k * (1 - busy))
      zR = lerp(nil, zR, -0.2, k * (1 - busy))
      inR = lerp(nil, inR, 0.3, k * (1 - busy))
      b.thighR.rotation.x = thR
      b.shinR.rotation.x = shR
      b.footR.rotation:set(clamp(nil, -(thR + shR), -0.75, 0.75) * k + footX, -fall * 0.3 + footZ, footZ * 0.6)
    end
    if (self.o.sway or 0) ~= 0 then
      local k = (1 - (fall or nan)) * (1 - moving)
      local q = self.t * 0.8
      tilt += 0.045 * math.sin(q) * k
      spX += 0.05 * math.sin(q * 0.7 + 1) * k
      headX += 0.1 * math.max(0, math.sin(q * 0.5)) * k
    end
    if (self.o.down or 0) ~= 0 then
      headX += R.num(self.o.down) * (1 - (fall or nan)) * (1 - (if (self.lookUp or 0) ~= 0 then self.lookUp else 0)) * (1 - (guard or nan) * 0.7)
    end
    if (self.o.hunch or 0) ~= 0 then
      local k = self.o.hunch * (1 - (fall or nan)) * (1 - R.num(ride))
      spX += k
      headX -= k * 0.62
      aL -= k * 0.85
      aR -= k * 0.85
    end
    local twist = 1
    if self.o.robot or (self.o.upright or 0) ~= 0 then
      local rb = self.o.robot
      local up = 1 - math.max(fall, ride, crouch)
      local k = up * (1 - run) * (1 - R.num(air)) * (1 - sit)
      local free = k * (1 - math.max(guard, phone, wave, eat, game_, aim, if T(pu) then 1 else 0))
      local q = clamp(nil, (if T(rb) then 2.4 else 1) * s, -1, 1) * moving
      twist = if T(rb) then 0.15 else 0.45
      spY = lerp(nil, spY, 0, 0.8 * up)
      spX = lerp(nil, spX, if T(rb) then 0 else -0.055, up * (1 - run))
      headX = lerp(nil, headX, if T(rb) then 0 else 0.015, up * (1 - run) * (1 - math.max(phone, game_)))
      if T(rb) then
        local function lift(_, a) return 0.3 * math.max(0, math.sin(a)) * moving end
        thL = lerp(nil, thL, q * 0.24, k)
        thR = lerp(nil, thR, -q * 0.24, k)
        shL = lerp(nil, shL, lift(nil, (ph or nan) - 1.2), k)
        shR = lerp(nil, shR, lift(nil, (ph or nan) + math.pi - 1.2), k)
        b.thighL.rotation.x = thL
        b.thighR.rotation.x = thR
        b.shinL.rotation.x = shL
        b.shinR.rotation.x = shR
        b.footL.rotation.x = lerp(nil, b.footL.rotation.x, -(thL + shL), k)
        b.footR.rotation.x = lerp(nil, b.footR.rotation.x, -(thR + shR), k)
        hipY = lerp(nil, hipY, J.hip - 0.004 * (H or nan) * math.abs(q) * moving, k)
        tilt += 0.035 * clamp(nil, 2 * c, -1, 1) * moving * k
        aL = lerp(nil, aL, -q * 0.4, free)
        aR = lerp(nil, aR, q * 0.4, free)
        fL = lerp(nil, fL, -1.5, free * moving)
        fR = lerp(nil, fR, -1.5, free * moving)
        zL = lerp(nil, zL, 0.05, free)
        zR = lerp(nil, zR, -0.05, free)
      else
        aL = lerp(nil, aL, -q * 0.24, free)
        aR = lerp(nil, aR, q * 0.24, free)
        fL = lerp(nil, fL, -0.06, free)
        fR = lerp(nil, fR, -0.06, free)
      end
    end
    b.hips.rotation:set(0, -s * (0.09 + run * 0.08) * step * twist, c * 0.035 * step * twist)
    b.hips.position.x = c * 0.008 * (H or nan) * step
    b.hips.position.y = hipY
    b.spine.rotation:set(spX, spY + s * (0.14 + run * 0.1) * step * twist, -c * 0.045 * step * twist + tilt)
    b.head.rotation:set(headX, if (self.lookYaw or 0) ~= 0 then self.lookYaw else 0, 0)
    b.armL.rotation:set(aL, 0, zL)
    b.armR.rotation:set(aR, 0, zR)
    b.foreL.rotation:set(fL, 0, inL)
    b.foreR.rotation:set(fR, 0, inR)
    self:hold(if (game_ or nan) > 0.5 or (phone or nan) > 0.5 then "phone" else if (cut or nan) > 0.5 then "clippers" else if (ride or nan) > 0.3 or (sit or nan) > 0.5 or (rope or nan) > 0.3 or (bag and ((fall or nan) > 0.3 or (self.blend.guard or nan) > 0.4 or (crouch or nan) > 0.5)) then nil else self.arm)
    if bag and self.held == self.arm then
      self.prop.rotation.x = -(aR + fR) * (point or nan)
    end
    if self.held == "jerry" or self.held == "jerry2" then
      self.prop.rotation.x = -(aR + fR + spX) + 1.02 * (pour or nan)
    end
    if self.held == "sling" then
      self.prop.userData:pull(aim * 0.36 * (self.draw or 1))
    end
    if T(self.gear) then
      self:stow(strum, drum, math.max(sit, ride))
    end
    local grip = math.max(guard, if T(pu) and pu.kind ~= "stomp" then 1 else 0, if (ja and ja ~= 0) or T(bl) then 0.9 else 0, ride, rope, carry, run * 0.8 * moving, if self.climbT ~= nil then 0.5 else 0)
    local lap = 1 - 0.5 * math.max(sit, ride, crouch)
    b.lapL.scale:set(lap, 1, lap)
    b.lapR.scale:set(lap, 1, lap)
    b.fistL.rotation:set(0, 0, -2.3 * math.max(grip, (game_ or nan) * 0.45, rope, if self.held == "sling" then 1 else if T(gun) then 0.7 * math.max(aim, armed) else 0))
    b.fistR.rotation:set(0, 0, 2.3 * math.max(grip, if T(self.o.stick) or (T(self.held) and self.held ~= "phone") then 1 else 0, aim, R.num(self.blend.phone) * 0.6, (eat or nan) * 0.7, (game_ or nan) * 0.45, (cut or nan) * 0.6))
    if self.o.limp then
      b.fistR.rotation.z = 0.35
    end
    b.root.rotation:set(-fall * math.pi / 2, 0, 0)
    b.root.position:set(0, (fall or nan) * 0.15, -fall * 0.2)
    if (ro and ro ~= 0) then
      self:wheel(ro, hipY, spX, headX, thL, shL, thR, shR, fall)
    end
  end
  Humanoid.wheel = function(self, ro, hipY, spX, headX, thL, shL, thR, shR, fall)
    local J = self.J
    local H = self.H
    local c = math.cos(ro.a)
    local s = math.sin(ro.a)
    local waist = hipY + J.waist - J.hip
    local sc = math.cos(spX)
    local sn = math.sin(spX)
    local low = 1000000000
    local my = 0
    local mz = 0
    local function at(_, y, z, r, w)
      low = math.min(low, y * c - z * s - r * (H or nan))
      my += y * w
      mz += z * w
    end
    at(nil, hipY, 0, 0.075, 0.3)
    at(nil, waist + 0.17 * (H or nan) * sc, 0.17 * (H or nan) * sn, 0.075, 0.4)
    at(nil, waist + 0.245 * (H or nan) * sc + 0.078 * (H or nan) * math.cos(spX + headX), 0.245 * (H or nan) * sn + 0.078 * (H or nan) * math.sin(spX + headX), 0.085, 0.1)
    for _, _t12 in { { thL, shL }, { thR, shR } } do
      local t, k_ = _t12[1], _t12[2]
      local ky = hipY - (J.hip - J.knee) * math.cos(t)
      local kz = -(J.hip - J.knee) * math.sin(t)
      at(nil, ky, kz, 0.04, 0.1)
      at(nil, ky - (J.knee - J.ankle) * math.cos(t + k_), kz - (J.knee - J.ankle) * math.sin(t + k_), 0.045, 0)
    end
    local R_ = self.bones.root
    local k = ro.k * (1 - (fall or nan))
    R_.rotation:set(lerp(nil, R_.rotation.x, ro.a, if k > 0 then 1 else 0), ro.d * k, ro.z * k)
    R_.position:set(0, lerp(nil, R_.position.y, -low, k), lerp(nil, R_.position.z, -(my * s + mz * c), k))
  end
  R.getters(Humanoid, { "reach" })
  E.Humanoid = Humanoid
  CARRY = { -0.26, -0.98 }
  SIT = 1.45
  ss = function(self, a, b, x)
    local t = clamp(nil, (x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)
  end
end
