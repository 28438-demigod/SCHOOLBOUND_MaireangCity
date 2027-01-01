-- Made from the web game's src/entities/tattoos.js by roblox/tools/build.mjs. Change that file, not this one.
--!nocheck
--!nolint
return function(R, M, W)
local E = M["entities/tattoos"]
local len, ix, T, S, add, iter, nan = R.len, R.ix, R.T, R.S, R.add, R.iter, 0 / 0
local function round(x) return math.floor(x + 0.5) end
local function trunc(x) return x < 0 and math.ceil(x) or math.floor(x) end
local function hypot(a, b) return math.sqrt(a * a + b * b) end
local random = R.random
  local FONT = M["lib/textures"].FONT
  local both2
  local INK = "#1c252b"
  local RED = "#a8262a"
  local GOLD = "#c98a1e"
  local GREEN = "#2f7350"
  local BLUE = "#2b5a86"
  local SKIN = "#ffffff"
  local TAU = math.pi * 2
  local function random_(_, seed) return function(_)
      local _t1 = math.fmod(seed * 16807, 2147483647)
      seed = _t1
      return _t1 / 2147483647
    end end
  local function fill(_, g, d, c)
    if c == nil then
      c = INK
    end
    g.fillStyle = c
    R.fill(g, if type(d) == "string" then W.Path2D.new(d) else d)
  end
  local function line(_, g, d, w, c)
    if w == nil then
      w = 3
    end
    if c == nil then
      c = INK
    end
    g.strokeStyle = c
    g.lineWidth = w
    g:stroke(W.Path2D.new(d))
  end
  local function put(_, g, x, y, k, a, draw)
    g:save()
    g:translate(x, y)
    g:rotate(a)
    if T(R.A_isArray(k)) then
      g:scale(R.unpack(k))
    else
      g:scale(k, k)
    end
    draw(nil, g)
    g:restore()
  end
  local function both(_, g, draw)
    g:save()
    draw(nil, g, 1)
    g:scale(-1, 1)
    draw(nil, g, -1)
    g:restore()
  end
  local function dot(_, g, x, y, r, c)
    if c == nil then
      c = INK
    end
    g.fillStyle = c
    g:beginPath()
    g:arc(x, y, r, 0, TAU)
    R.fill(g)
  end
  local function ring(_, g, x, y, r, w, c)
    if w == nil then
      w = 3
    end
    if c == nil then
      c = INK
    end
    g.strokeStyle = c
    g.lineWidth = w
    g:beginPath()
    g:arc(x, y, r, 0, TAU)
    g:stroke()
  end
  local function shade(_, g, x, y, rx, ry, a, c)
    if ry == nil then
      ry = rx
    end
    if a == nil then
      a = 0.4
    end
    if c == nil then
      c = "28,37,43"
    end
    g:save()
    g:translate(x, y)
    g:scale(rx, ry)
    local s = g:createRadialGradient(0, 0, 0, 0, 0, 1)
    s:addColorStop(0, "rgba(" .. c .. "," .. S(a) .. ")")
    s:addColorStop(0.5, "rgba(" .. c .. "," .. S(a * 0.6) .. ")")
    s:addColorStop(1, "rgba(" .. c .. ",0)")
    g.fillStyle = s
    g:fillRect(-1, -1, 2, 2)
    g:restore()
  end
  local function words(_, g, text, x, y, size, _p2)
    local _t3 = _p2
    if _t3 == nil then
      _t3 = {}
    end
    local c = _t3.c
    if c == nil then
      c = INK
    end
    local slant = _t3.slant
    if slant == nil then
      slant = -0.18
    end
    local most = _t3.most
    if most == nil then
      most = 400
    end
    local weight = _t3.weight
    if weight == nil then
      weight = 800
    end
    g:save()
    g:translate(x, y)
    g:transform(1, 0, slant, 1, 0, 0)
    g.font = S(weight) .. " " .. S(size) .. "px " .. S(FONT)
    g.textAlign = "center"
    g.textBaseline = "middle"
    g.fillStyle = c
    g:fillText(text, 0, 0, most)
    g:restore()
  end
  local function feather(_, g, x, y, len_, a, w, c, light)
    if c == nil then
      c = INK
    end
    if light == nil then
      light = SKIN
    end
    return put(nil, g, x, y, 1, a, function(_)
      fill(nil, g, "M0 0C" .. S(len_ * 0.2) .. " " .. S(-w) .. " " .. S(len_ * 0.75) .. " " .. S(-w) .. " " .. S(len_) .. " " .. S(w * 0.15) .. "C" .. S(len_ * 0.72) .. " " .. S(w * 0.85) .. " " .. S(len_ * 0.2) .. " " .. S(w * 0.9) .. " 0 0z", light)
      line(nil, g, "M0 0C" .. S(len_ * 0.2) .. " " .. S(-w) .. " " .. S(len_ * 0.75) .. " " .. S(-w) .. " " .. S(len_) .. " " .. S(w * 0.15) .. "C" .. S(len_ * 0.72) .. " " .. S(w * 0.85) .. " " .. S(len_ * 0.2) .. " " .. S(w * 0.9) .. " 0 0z", 2.6, c)
      fill(nil, g, "M" .. S(len_ * 0.42) .. " 0C" .. S(len_ * 0.6) .. " " .. S(-w * 0.75) .. " " .. S(len_ * 0.8) .. " " .. S(-w * 0.6) .. " " .. S(len_) .. " " .. S(w * 0.15) .. "C" .. S(len_ * 0.8) .. " " .. S(w * 0.55) .. " " .. S(len_ * 0.6) .. " " .. S(w * 0.6) .. " " .. S(len_ * 0.42) .. " 0z", c)
      line(nil, g, "M2 0L" .. S(len_ * 0.94) .. " " .. S(w * 0.1), 1.8, c)
      do
        for k = 0, 3 do
          local u = len_ * (0.5 + k * 0.11)
          line(nil, g, "M" .. S(u) .. " 0l" .. S(w * 0.5) .. " " .. S(-w * 0.5) .. "M" .. S(u) .. " 0l" .. S(w * 0.5) .. " " .. S(w * 0.42), 1.3, light)
        end
      end
    end)
  end
  local function wing(_, g, k, _p4)
    if k == nil then
      k = 1
    end
    local _t5 = _p4
    if _t5 == nil then
      _t5 = {}
    end
    local lift = _t5.lift
    if lift == nil then
      lift = 0
    end
    local c = _t5.c
    if c == nil then
      c = INK
    end
    local c2 = _t5.c2
    if c2 == nil then
      c2 = INK
    end
    local c3 = _t5.c3
    if c3 == nil then
      c3 = INK
    end
    local rows = { { 11, 178, 17, 1, c }, { 10, 118, 15, 0.72, c2 }, { 9, 66, 13, 0.42, c3 } }
    for _, _t6 in rows do
      local n = _t6[1]
      local len_ = _t6[2]
      local w = _t6[3]
      local col = _t6[5]
      do
        for i = 0, math.ceil(n) - 1 do
          local t = i / (n - 1)
          local x = 8 + 128 * t
          local y = -34 * math.sin(t * 2.3) - lift * t
          local a = 1.72 - 1.42 * math.pow(t, 1.15)
          local l = len_ * (0.62 + 0.38 * math.sin(0.5 + t * 1.75))
          feather(nil, g, x * k, y * k, l * k, a, w * k, col)
        end
      end
    end
    g.lineCap = "round"
    line(nil, g, "M" .. S(-2 * k) .. " " .. S(4 * k) .. "C" .. S(30 * k) .. " " .. S(-34 * k) .. " " .. S(84 * k) .. " " .. S(-50 * k - lift * k * 0.6) .. " " .. S(140 * k) .. " " .. S(-30 * k - lift * k), 11 * k, c)
    line(nil, g, "M" .. S(4 * k) .. " " .. S(1 * k) .. "C" .. S(34 * k) .. " " .. S(-31 * k) .. " " .. S(84 * k) .. " " .. S(-46 * k - lift * k * 0.6) .. " " .. S(130 * k) .. " " .. S(-31 * k - lift * k), 2.4 * k, SKIN)
  end
  local function cross(_, g, h, w)
    if h == nil then
      h = 60
    end
    if w == nil then
      w = 13
    end
    local a = h * 0.36
    fill(nil, g, "M" .. S(-w) .. " " .. S(-h * 0.5) .. "L0 " .. S(-h * 0.56) .. "L" .. S(w) .. " " .. S(-h * 0.5) .. "L" .. S(w * 0.62) .. " " .. S(-h * 0.24) .. "L" .. S(a) .. " " .. S(-h * 0.3) .. "L" .. S(a + 6) .. " " .. S(-h * 0.17) .. "L" .. S(a) .. " " .. S(-h * 0.05) .. "L" .. S(w * 0.62) .. " " .. S(-h * 0.1) .. "L" .. S(w) .. " " .. S(h * 0.5) .. "L0 " .. S(h * 0.6) .. "L" .. S(-w) .. " " .. S(h * 0.5) .. "L" .. S(-w * 0.62) .. " " .. S(-h * 0.1) .. "L" .. S(-a) .. " " .. S(-h * 0.05) .. "L" .. S(-a - 6) .. " " .. S(-h * 0.17) .. "L" .. S(-a) .. " " .. S(-h * 0.3) .. "L" .. S(-w * 0.62) .. " " .. S(-h * 0.24) .. "z")
    line(nil, g, "M0 " .. S(-h * 0.46) .. "V" .. S(h * 0.5) .. "M" .. S(-a * 0.85) .. " " .. S(-h * 0.17) .. "H" .. S(a * 0.85), 2.4, SKIN)
  end
  local function thorn(_, g, x, y, a, l)
    if l == nil then
      l = 17
    end
    return put(nil, g, x, y, 1, a, function(_) return fill(nil, g, "M-6 1C-2 -4 0 " .. S(-l * 0.6) .. " 2 " .. S(-l) .. "C4 " .. S(-l * 0.6) .. " 5 -4 8 1z") end)
  end
  local function leaf(_, g, x, y, l, a, c)
    if c == nil then
      c = INK
    end
    return put(nil, g, x, y, 1, a, function(_)
      fill(nil, g, "M0 0C" .. S(l * 0.2) .. " " .. S(-l * 0.36) .. " " .. S(l * 0.7) .. " " .. S(-l * 0.3) .. " " .. S(l) .. " 0C" .. S(l * 0.7) .. " " .. S(l * 0.3) .. " " .. S(l * 0.2) .. " " .. S(l * 0.36) .. " 0 0z", c)
      line(nil, g, "M" .. S(l * 0.08) .. " 0H" .. S(l * 0.86) .. "M" .. S(l * 0.3) .. " 0l" .. S(l * 0.16) .. " " .. S(-l * 0.15) .. "M" .. S(l * 0.3) .. " 0l" .. S(l * 0.16) .. " " .. S(l * 0.15) .. "M" .. S(l * 0.52) .. " 0l" .. S(l * 0.14) .. " " .. S(-l * 0.12) .. "M" .. S(l * 0.52) .. " 0l" .. S(l * 0.14) .. " " .. S(l * 0.12), 1.7, SKIN)
    end)
  end
  local function rose(_, g, r, c)
    if c == nil then
      c = INK
    end
    g.lineJoin = "round"
    g.lineCap = "round"
    dot(nil, g, 0, 0, r, SKIN)
    shade(nil, g, 0, r * 0.2, r * 1.05, r, 0.75, if c == INK then "28,37,43" else "168,38,42")
    for _, _t7 in { { 5, 0.66, 0.5, 0.3 }, { 5, 0.42, 0.4, 0.95 }, { 3, 0.2, 0.28, 0.2 } } do
      local n, q, s, off = _t7[1], _t7[2], _t7[3], _t7[4]
      do
        for i = 0, math.ceil(n) - 1 do
          put(nil, g, 0, 0, 1, off + i / n * TAU, function(_)
            local a = r * q
            local b = r * s
            local d = "M" .. S(-b) .. " " .. S(-a * 0.6) .. "C" .. S(-b * 1.1) .. " " .. S(-a - b * 0.9) .. " " .. S(b * 1.1) .. " " .. S(-a - b * 0.9) .. " " .. S(b) .. " " .. S(-a * 0.6) .. "C" .. S(b * 0.4) .. " " .. S(-a * 0.85) .. " " .. S(-b * 0.4) .. " " .. S(-a * 0.85) .. " " .. S(-b) .. " " .. S(-a * 0.6) .. "z"
            fill(nil, g, d, if q > 0.5 then SKIN else "#e9e9e9")
            line(nil, g, d, r * 0.055 + 0.8, c)
            shade(nil, g, 0, -a * 0.72, b * 0.9, b * 0.5, 0.75, if c == INK then "28,37,43" else "168,38,42")
          end)
        end
      end
    end
    line(nil, g, "M" .. S(-r * 0.1) .. " " .. S(-r * 0.06) .. "C" .. S(r * 0.02) .. " " .. S(-r * 0.2) .. " " .. S(r * 0.2) .. " " .. S(-r * 0.02) .. " " .. S(r * 0.04) .. " " .. S(r * 0.1) .. "C" .. S(-r * 0.14) .. " " .. S(r * 0.14) .. " " .. S(-r * 0.2) .. " " .. S(-r * 0.02) .. " " .. S(-r * 0.1) .. " " .. S(-r * 0.06), r * 0.07 + 0.6, c)
  end
  local function flower(_, g, r, c)
    if c == nil then
      c = INK
    end
    do
      for i = 0, 4 do
        put(nil, g, 0, 0, 1, i / 5 * TAU, function(_)
          local d = "M0 0C" .. S(-r * 0.62) .. " " .. S(-r * 0.3) .. " " .. S(-r * 0.6) .. " " .. S(-r * 0.95) .. " " .. S(-r * 0.18) .. " " .. S(-r) .. "L0 " .. S(-r * 0.82) .. "L" .. S(r * 0.18) .. " " .. S(-r) .. "C" .. S(r * 0.6) .. " " .. S(-r * 0.95) .. " " .. S(r * 0.62) .. " " .. S(-r * 0.3) .. " 0 0z"
          fill(nil, g, d, SKIN)
          shade(nil, g, 0, -r * 0.2, r * 0.4, r * 0.4, 0.8, if c == INK then "28,37,43" else "168,38,42")
          line(nil, g, d, r * 0.06 + 1, INK)
          line(nil, g, "M0 " .. S(-r * 0.1) .. "V" .. S(-r * 0.5), 1.6)
          dot(nil, g, 0, -r * 0.52, r * 0.06)
        end)
      end
    end
    dot(nil, g, 0, 0, r * 0.12)
  end
  local function tiger(_, g, eye)
    if eye == nil then
      eye = GOLD
    end
    g.lineCap = "round"
    g.lineJoin = "round"
    both(nil, g, function(_)
      return fill(nil, g, "M0 -82C24 -84 42 -76 53 -64C60 -84 88 -86 90 -62C91 -46 82 -36 76 -30C88 -8 86 16 78 32L92 50L70 50L74 66L56 64C44 84 24 98 0 100z", SKIN)
    end)
    shade(nil, g, 0, 10, 84, 90, 0.3)
    shade(nil, g, 0, 60, 46, 40, 0.35)
    both(nil, g, function(_)
      line(nil, g, "M0 -82C24 -84 42 -76 53 -64C60 -84 88 -86 90 -62C91 -46 82 -36 76 -30C88 -8 86 16 78 32L92 50L70 50L74 66L56 64C44 84 24 98 0 100", 5)
      fill(nil, g, "M60 -62C66 -76 82 -76 81 -61C81 -50 76 -44 70 -40z")
      fill(nil, g, "M0 -76L7 -56L0 -38zM12 -78C23 -66 24 -50 17 -38C13 -50 10 -64 12 -78zM30 -74C43 -64 48 -48 44 -36C35 -45 28 -60 30 -74zM50 -58C62 -48 66 -36 64 -26C55 -34 49 -46 50 -58z")
      fill(nil, g, "M0 -34L9 -28C6 -22 3 -18 0 -14z")
      fill(nil, g, "M82 -22C68 -18 60 -10 55 -1C67 -1 78 -6 84 -12zM85 2C69 1 59 8 53 17C66 18 80 14 85 10zM82 20C68 19 58 26 52 34C64 36 76 32 80 28z")
      fill(nil, g, "M10 -12C18 -28 42 -30 54 -16C50 0 24 4 10 -12z")
      fill(nil, g, "M19 -13C26 -22 40 -23 47 -15C40 -5 27 -5 19 -13z", eye)
      dot(nil, g, 34, -14, 4.2)
      dot(nil, g, 36, -16, 1.4, SKIN)
      line(nil, g, "M9 -6C12 4 14 12 17 18", 3)
      fill(nil, g, "M0 14L17 16C20 26 8 34 0 36z")
      line(nil, g, "M5 24C9 21 12 22 13 26", 1.8, SKIN)
      line(nil, g, "M0 36C4 46 22 52 38 42", 4)
      fill(nil, g, "M0 48C14 58 30 56 40 48C40 74 24 90 0 90z")
      fill(nil, g, "M13 53L27 54L21 76z", SKIN)
      fill(nil, g, "M11 88L20 85L15 70z", SKIN)
      fill(nil, g, "M0 53L4 54L3 60L0 60zM5 55L10 55L8 61z", SKIN)
      fill(nil, g, "M0 70C6 70 9 76 8 88L0 89z", RED)
      for _, _t8 in { { 22, 34 }, { 28, 32 }, { 34, 34 }, { 26, 39 } } do
        local x, y = _t8[1], _t8[2]
        dot(nil, g, x, y, 1.8)
      end
      line(nil, g, "M34 32C52 28 74 30 100 22M36 37C56 37 78 42 102 40", 1.6)
    end)
  end
  local function skull(_, g, _p9)
    local _t10 = _p9
    if _t10 == nil then
      _t10 = {}
    end
    local teeth = _t10.teeth
    if teeth == nil then
      teeth = true
    end
    g.lineCap = "round"
    g.lineJoin = "round"
    local h = "M0 -86C48 -88 78 -54 73 -12C71 4 62 10 60 24L54 44C42 44 38 50 38 62L35 86C24 94 10 95 0 95"
    both(nil, g, function(_) return fill(nil, g, h .. "z", SKIN) end)
    shade(nil, g, -40, -10, 46, 70, 0.4)
    shade(nil, g, 44, 6, 40, 60, 0.5)
    shade(nil, g, 0, 58, 50, 30, 0.35)
    both(nil, g, function(_)
      line(nil, g, h, 5)
      fill(nil, g, "M11 -6C16 -24 48 -26 55 -7C58 12 42 24 28 22C14 20 7 8 11 -6z")
      fill(nil, g, "M0 14L11 36C9 43 3 43 0 39z")
      line(nil, g, "M56 24C48 30 44 38 40 46M62 -30C52 -40 40 -42 30 -40M8 -30C10 -36 10 -44 6 -50", 2.6)
      line(nil, g, "M22 -84L30 -66L24 -58L32 -46", 2.2)
      if T(teeth) then
        fill(nil, g, "M0 58C14 60 28 57 38 52L36 72C24 78 12 79 0 79z")
        do
          for k = 0, 3 do
            fill(nil, g, "M" .. S(1 + k * 9) .. " 58h7.4l-.6 9.500h-6.200z", SKIN)
            fill(nil, g, "M" .. S(1 + k * 8.6) .. " 78h7l-.6 -8.500h-6z", SKIN)
          end
        end
      end
    end)
  end
  local function sword(_, g, l)
    if l == nil then
      l = 250
    end
    fill(nil, g, "M-7 0H7V" .. S(l - 24) .. "L0 " .. S(l) .. "L-7 " .. S(l - 24) .. "z", SKIN)
    line(nil, g, "M-7 0H7V" .. S(l - 24) .. "L0 " .. S(l) .. "L-7 " .. S(l - 24) .. "zM0 4V" .. S(l - 22), 3)
    fill(nil, g, "M1.500 4H6V" .. S(l - 26) .. "L1.500 " .. S(l - 14) .. "z")
    fill(nil, g, "M-30 -3C-34 -12 -26 -14 -20 -8H20C26 -14 34 -12 30 -3C26 5 18 2 12 2H-12C-18 2 -26 5 -30 -3z")
    fill(nil, g, "M-5.500 -10H5.500V-52H-5.500z")
    do
      for k = 0, 4 do
        line(nil, g, "M-5 " .. S(-16 - k * 7) .. "L5 " .. S(-20 - k * 7), 2, SKIN)
      end
    end
    dot(nil, g, 0, -57, 8)
    dot(nil, g, 0, -57, 3, SKIN)
  end
  local function gorilla(_, g)
    g.lineCap = "round"
    g.lineJoin = "round"
    both(nil, g, function(_)
      fill(nil, g, "M0 -98C36 -100 64 -76 70 -42C92 -30 98 4 88 32C78 66 46 98 0 100z")
      fill(nil, g, "M0 -30C18 -44 48 -44 55 -24C62 -4 56 6 50 14C64 34 54 70 30 80C16 86 0 86 0 86z", SKIN)
    end)
    shade(nil, g, 0, 26, 60, 64, 0.55)
    shade(nil, g, 0, 60, 40, 22, 0.35)
    both(nil, g, function(_)
      fill(nil, g, "M0 -34C14 -42 48 -46 56 -22C44 -28 24 -24 10 -8C6 -4 2 -4 0 -4z")
      fill(nil, g, "M13 -5C22 -18 40 -17 47 -7C40 4 22 6 13 -5z")
      dot(nil, g, 30, -7, 5.5, GOLD)
      dot(nil, g, 30, -7, 2.6)
      dot(nil, g, 32, -9, 1.2, SKIN)
      line(nil, g, "M14 6C24 12 40 10 50 2M52 18C44 24 38 32 38 42", 2.6)
      line(nil, g, "M8 2C10 10 14 14 20 18", 3)
      fill(nil, g, "M0 14C10 10 26 16 27 28C26 38 10 38 0 34z")
      fill(nil, g, "M7 22C13 19 20 23 20 28C15 31 8 30 7 22z", "#6f7679")
      line(nil, g, "M0 58C14 50 34 52 44 62", 5)
      line(nil, g, "M8 68C18 66 28 68 34 74M0 44V54M16 42C18 46 18 48 17 51M32 44C33 47 32 50 31 52", 2.2)
      do
        for k = 0, 8 do
          local a = -1.5 + k * 0.3
          line(nil, g, "M" .. S(math.cos(a) * 74) .. " " .. S(math.sin(a) * 78 + 4) .. "l" .. S(math.cos(a) * 12) .. " " .. S(math.sin(a) * 12 + 5), 2.2, "#8b9296")
        end
      end
    end)
    put(nil, g, 12, -98, 1, 0.16, function(_)
      local d = "M-50 12L-58 -40L-30 -14L-16 -50L0 -18L16 -50L30 -14L58 -40L50 12C20 20 -20 20 -50 12z"
      fill(nil, g, d, GOLD)
      line(nil, g, d, 4.5)
      for _, _t11 in { { -58, -43 }, { -16, -54 }, { 16, -54 }, { 58, -43 } } do
        local x, y = _t11[1], _t11[2]
        dot(nil, g, x, y, 6, SKIN)
        ring(nil, g, x, y, 6, 3)
      end
      line(nil, g, "M-50 2C-20 9 20 9 50 2", 3)
      for _, x in { -26, 0, 26 } do
        dot(nil, g, x, -2, 5, RED)
      end
    end)
  end
  local function kabuto(_, g)
    put(nil, g, 0, 40, 0.98, 0, function(_) return skull(nil, g) end)
    g.lineCap = "round"
    g.lineJoin = "round"
    both(nil, g, function(_)
      local horn = "M10 -84C40 -100 82 -104 104 -166C122 -116 92 -66 36 -58z"
      fill(nil, g, horn, GOLD)
      line(nil, g, horn, 4)
      line(nil, g, "M34 -74C66 -80 90 -100 103 -136", 2.2)
      local guard = "M70 -34L118 -26C130 0 134 34 128 64L88 50C92 20 86 -6 70 -34z"
      fill(nil, g, guard, RED)
      line(nil, g, guard, 4.5)
      do
        for k = 1, 3 do
          line(nil, g, "M" .. S(74 + k * 4) .. " " .. S(-34 + k * 21) .. "L" .. S(120 + k * 3) .. " " .. S(-26 + k * 22), 3.5)
        end
      end
      for _, x in { 92, 106, 118 } do
        line(nil, g, "M" .. S(x) .. " -26C" .. S(x + 6) .. " 0 " .. S(x + 8) .. " 30 " .. S(x + 4) .. " 56", 1.8, SKIN)
      end
      fill(nil, g, "M0 -100C48 -100 80 -72 82 -34L0 -24z")
      for _, _t12 in { { 16, -98, 12 }, { 36, -90, 34 }, { 54, -78, 56 } } do
        local x, y, q = _t12[1], _t12[2], _t12[3]
        line(nil, g, "M" .. S(x * 0.5) .. " -98C" .. S(x) .. " " .. S(y) .. " " .. S(q + 4) .. " -60 " .. S(q) .. " -30", 2.2, SKIN)
      end
      local brim = "M0 -34C34 -38 62 -44 88 -40L100 -18C64 -24 30 -20 0 -8z"
      fill(nil, g, brim, SKIN)
      line(nil, g, brim, 4.5)
      line(nil, g, "M4 -20C34 -28 64 -32 92 -28", 2)
      for _, x in { 18, 42, 66 } do
        dot(nil, g, x, -27 - x * 0.06, 2.6)
      end
    end)
    dot(nil, g, 0, -86, 20, GOLD)
    ring(nil, g, 0, -86, 20, 4)
    do
      for k = 0, 7 do
        put(nil, g, 0, -86, 1, k / 8 * TAU, function(_) return line(nil, g, "M0 -6V-15", 3) end)
      end
    end
  end
  local function eyeBig(_, g, r)
    if r == nil then
      r = 80
    end
    g.lineCap = "round"
    local d = "M" .. S(-r) .. " 0C" .. S(-r * 0.5) .. " " .. S(-r * 0.62) .. " " .. S(r * 0.45) .. " " .. S(-r * 0.64) .. " " .. S(r) .. " " .. S(-r * 0.02) .. "C" .. S(r * 0.5) .. " " .. S(r * 0.5) .. " " .. S(-r * 0.5) .. " " .. S(r * 0.52) .. " " .. S(-r) .. " 0z"
    shade(nil, g, 0, -r * 0.3, r * 1.25, r * 0.75, 0.75)
    fill(nil, g, d, SKIN)
    g:save()
    g:clip(W.Path2D.new(d))
    dot(nil, g, 0, -r * 0.05, r * 0.4)
    do
      for k = 0, 25 do
        put(nil, g, 0, -r * 0.05, 1, k / 26 * TAU, function(_) return line(nil, g, "M0 " .. S(-r * 0.2) .. "V" .. S(-r * 0.35), 2.4, "#9aa3a6") end)
      end
    end
    dot(nil, g, 0, -r * 0.05, r * 0.17, "#000")
    dot(nil, g, r * 0.12, -r * 0.18, r * 0.075, SKIN)
    shade(nil, g, 0, -r * 0.5, r, r * 0.3, 0.7)
    g:restore()
    line(nil, g, d, 5)
    line(nil, g, "M" .. S(-r * 0.95) .. " " .. S(-r * 0.22) .. "C" .. S(-r * 0.5) .. " " .. S(-r * 0.85) .. " " .. S(r * 0.5) .. " " .. S(-r * 0.86) .. " " .. S(r * 0.98) .. " " .. S(-r * 0.26), 3.5)
    line(nil, g, "M" .. S(-r * 0.7) .. " " .. S(r * 0.42) .. "C" .. S(-r * 0.3) .. " " .. S(r * 0.72) .. " " .. S(r * 0.3) .. " " .. S(r * 0.7) .. " " .. S(r * 0.7) .. " " .. S(r * 0.4), 2)
    do
      for k = 0, 8 do
        local t = -0.85 + k * 0.21
        local y = -r * 0.46 * (1 - t * t)
        line(nil, g, "M" .. S(t * r) .. " " .. S(y) .. "q" .. S(t * 6 - 2) .. " " .. S(-9) .. " " .. S(t * 16) .. " " .. S(-r * 0.2), 2.8)
      end
    end
  end
  local function stag(_, g)
    g.lineCap = "round"
    g.lineJoin = "round"
    both(nil, g, function(_)
      line(nil, g, "M16 -44C30 -84 72 -88 86 -128C94 -150 92 -170 84 -190", 10)
      line(nil, g, "M30 -74C24 -100 30 -120 44 -140M58 -96C74 -100 92 -98 116 -114M86 -128C100 -136 112 -148 118 -168M89 -152C80 -162 70 -172 66 -190", 7)
      line(nil, g, "M20 -52C34 -82 68 -92 80 -124", 2, SKIN)
      fill(nil, g, "M20 -30C40 -48 66 -50 88 -40C74 -20 50 -10 26 -12z")
      fill(nil, g, "M34 -28C48 -38 62 -40 76 -37C64 -26 50 -20 36 -20z", SKIN)
      fill(nil, g, "M0 -52C18 -52 30 -40 32 -22C34 0 24 24 21 48C20 66 12 78 0 80z", SKIN)
      line(nil, g, "M0 -52C18 -52 30 -40 32 -22C34 0 24 24 21 48C20 66 12 78 0 80", 5)
      fill(nil, g, "M12 -16C18 -24 28 -20 30 -12C24 -6 16 -6 12 -16z")
      dot(nil, g, 22, -15, 1.8, SKIN)
      fill(nil, g, "M0 54C8 52 16 54 17 60C16 70 8 74 0 74z")
      line(nil, g, "M6 60C9 58 12 60 12 63", 1.6, SKIN)
      fill(nil, g, "M0 -46L7 -30L0 6z")
      line(nil, g, "M14 6C14 24 12 36 12 48M24 10C20 26 18 34 18 44", 2.2)
    end)
    shade(nil, g, 0, 20, 24, 60, 0.4)
    both(nil, g, function(_)
      fill(nil, g, "M22 52C36 70 44 96 46 130C34 122 28 124 22 136C18 118 10 104 0 96L0 82C10 80 18 70 22 52z")
      line(nil, g, "M24 74C30 88 34 100 36 116M12 86C16 94 20 102 22 114", 2, SKIN)
    end)
  end
  local function shark(_, g)
    g.lineJoin = "round"
    local d = "M-150 6C-120 -26 -70 -40 -20 -38L14 -84C24 -70 28 -50 28 -32C64 -26 96 -14 118 -2L156 -48C158 -26 148 -8 138 4C148 14 152 26 150 44L112 14C80 24 40 28 6 28L-18 66C-28 54 -30 40 -28 28C-76 26 -120 22 -150 6z"
    fill(nil, g, d)
    fill(nil, g, "M-140 9C-100 6 -60 12 -20 12C30 12 80 10 116 6C80 20 40 24 6 24C-50 26 -112 20 -140 9z", SKIN)
    line(nil, g, d, 3.5)
    dot(nil, g, -112, -8, 5, SKIN)
    dot(nil, g, -113, -8, 2.6)
    line(nil, g, "M-66 -14C-60 -6 -60 2 -64 10M-54 -16C-48 -7 -48 2 -52 11M-42 -17C-36 -8 -36 2 -40 11", 2.8, SKIN)
    fill(nil, g, "M-138 12C-124 8 -108 8 -94 14C-104 22 -124 22 -138 12z", INK)
    do
      for k = 0, 5 do
        fill(nil, g, "M" .. S(-132 + k * 6.5) .. " 10.500l5 0l-2.500 6z", SKIN)
      end
    end
  end
  local function swallow(_, g, c)
    if c == nil then
      c = BLUE
    end
    g.lineJoin = "round"
    local d = "M-46 -4C-38 -16 -24 -18 -12 -10C-10 -40 14 -62 52 -66C38 -46 34 -26 30 -10C44 -2 62 4 90 2C72 12 58 14 46 14L78 40C54 36 34 26 22 14C20 34 6 50 -20 60C-14 40 -14 24 -16 10C-28 10 -38 6 -46 -4z"
    fill(nil, g, d, c)
    line(nil, g, d, 4)
    fill(nil, g, "M-40 -2C-32 8 -20 10 -10 8C-14 0 -28 -4 -40 -2z", RED)
    dot(nil, g, -31, -9, 2.4, SKIN)
    line(nil, g, "M2 -20C12 -36 24 -46 36 -52M8 -8C14 -22 22 -32 30 -38M-6 26C-4 38 -8 46 -12 50", 2.4, SKIN)
  end
  local function cloud(_, g, k, c)
    if k == nil then
      k = 1
    end
    if c == nil then
      c = INK
    end
    g.lineJoin = "round"
    g.lineCap = "round"
    for _, _t13 in { { -52, 8, 24, 1 }, { -14, -14, 32, 1 }, { 34, -4, 27, -1 }, { 68, 14, 18, -1 } } do
      local x, y, r, s = _t13[1], _t13[2], _t13[3], _t13[4]
      local X = x * k
      local Y = y * k
      local R_ = r * k
      dot(nil, g, X, Y, R_ + 3, SKIN)
      shade(nil, g, X, Y + R_ * 0.4, R_, R_ * 0.8, 0.55)
      g.strokeStyle = c
      g.lineWidth = 4.5 * k + 0.6
      g:beginPath()
      do
        for i = 0, 40 do
          local t = i / 40
          local a = -math.pi * 0.9 + t * 9.2
          local q = R_ * (1 - t * 0.86)
          g[if (i and i ~= 0) then "lineTo" else "moveTo"](g, X + s * math.cos(a) * q, Y + math.sin(a) * q)
        end
      end
      g:stroke()
    end
    line(nil, g, "M" .. S(-78 * k) .. " " .. S(30 * k) .. "C" .. S(-40 * k) .. " " .. S(40 * k) .. " " .. S(40 * k) .. " " .. S(40 * k) .. " " .. S(92 * k) .. " " .. S(30 * k) .. "M" .. S(-50 * k) .. " " .. S(42 * k) .. "C" .. S(-10 * k) .. " " .. S(50 * k) .. " " .. S(30 * k) .. " " .. S(48 * k) .. " " .. S(64 * k) .. " " .. S(42 * k), 4 * k, c)
  end
  local function wave(_, g, c)
    if c == nil then
      c = BLUE
    end
    g.lineCap = "round"
    g.lineJoin = "round"
    local d = "M-110 70C-80 40 -72 -10 -30 -44C6 -72 60 -62 76 -24C84 -2 72 16 54 18C62 4 58 -12 42 -18C18 -26 -8 -4 -4 26C0 52 40 64 110 62L110 84L-110 84z"
    fill(nil, g, d, c)
    line(nil, g, d, 5)
    line(nil, g, "M-84 66C-54 34 -46 -4 -14 -30M-58 70C-34 44 -30 12 -8 -14M-30 72C-20 58 -20 40 -16 22M10 70C-2 60 -10 48 -10 34", 3.5, SKIN)
    for _, _t14 in { { 78, -30, 10 }, { 70, -46, 9 }, { 54, -58, 10 }, { 36, -66, 9 }, { 80, -10, 9 }, { 70, 8, 8 }, { 18, -68, 8 }, { 92, -44, 5 }, { 84, -62, 4 }, { 98, -20, 4 } } do
      local x, y, r = _t14[1], _t14[2], _t14[3]
      dot(nil, g, x, y, r, SKIN)
      ring(nil, g, x, y, r, 3)
    end
  end
  local function claws(_, g)
    for _, _t15 in { { 0, 1 }, { 32, 1.12 }, { 66, 1.05 }, { 98, 0.86 } } do
      local x, k = _t15[1], _t15[2]
      put(nil, g, x, 0, { 1, k }, 0.32, function(_)
        fill(nil, g, "M-10 -84C4 -40 6 10 -4 92C-22 34 -24 -24 -10 -84z")
        line(nil, g, "M-10 -48C-4 -14 -6 20 -8 52", 2, RED)
      end)
    end
  end
  local function kanok(_, g, k, c)
    if k == nil then
      k = 1
    end
    if c == nil then
      c = INK
    end
    return put(nil, g, 0, 0, k, 0, function(_)
      g.lineJoin = "round"
      local d = "M-16 0C-34 -26 -26 -58 2 -62C22 -64 30 -44 16 -36C24 -58 -2 -54 -2 -34C-2 -14 24 -18 30 -44C36 -72 18 -92 10 -126C44 -100 62 -62 50 -30C42 -8 20 4 -16 0z"
      fill(nil, g, d, c)
      line(nil, g, "M-8 -8C-20 -26 -16 -46 0 -52M8 -10C28 -14 42 -34 40 -58C38 -74 30 -88 24 -100", 2.6, SKIN)
    end)
  end
  local function vine(_, g, pts, w)
    if w == nil then
      w = 7
    end
    g.lineJoin = "round"
    g.lineCap = "round"
    g.strokeStyle = INK
    g.lineWidth = w
    g:beginPath()
    R.forEach(pts, function(_, p, i) return g[if T(i) then "lineTo" else "moveTo"](g, p[1], p[2]) end)
    g:stroke()
    do
      -- step 5
      for i = 3, (#pts - 2) - 1, 5 do
        local a = math.atan2(pts[i + 2][2] - pts[i][2], pts[i + 2][1] - pts[i][1])
        thorn(nil, g, pts[i + 1][1], pts[i + 1][2], a + (if i % 2 ~= 0 then 0 else math.pi), 13 + w * 1.1)
      end
    end
  end
  local function naga(_, g)
    g.lineCap = "round"
    g.lineJoin = "round"
    local n = 150
    local body = R.A_from({ length = n }, function(_, _, i)
      local t = i / (n - 1)
      return { 256 + math.sin(t * 7.4 + 0.5) * (108 - 60 * t), 150 + t * 330, 31 * (1 - math.pow(t, 2.2) * 0.9) }
    end)
    local function path(_, k, c) return R.forEach(body, function(_, _p16)
        local x, y, r = _p16[1], _p16[2], _p16[3]
        return dot(nil, g, x, y, r * k, c)
      end) end
    path(nil, 1.17, INK)
    path(nil, 1, "#cfe2d6")
    do
      -- step 3
      for i = 2, (n - 2) - 1, 3 do
        local _t17 = body[i + 1]
        local x, y, r = _t17[1], _t17[2], _t17[3]
        local a = math.atan2(body[i + 2][2] - body[i][2], body[i + 2][1] - body[i][1])
        put(nil, g, x, y, 1, a, function(_)
          g.strokeStyle = GREEN
          g.lineWidth = 2.8
          do
            for q = -2, 2 do
              g:beginPath()
              g:arc(math.fmod(q, 2) * 3.5, q * r * 0.38, r * 0.24, -1.4, 1.4)
              g:stroke()
            end
          end
          if i % 6 == 2 then
            fill(nil, g, "M-5 " .. S(-r) .. "Q3 " .. S(-r - 16) .. " 14 " .. S(-r - 14) .. "Q8 " .. S(-r - 6) .. " 9 " .. S(-r) .. "z", RED)
            line(nil, g, "M-5 " .. S(-r) .. "Q3 " .. S(-r - 16) .. " 14 " .. S(-r - 14) .. "Q8 " .. S(-r - 6) .. " 9 " .. S(-r) .. "z", 2)
          end
        end)
      end
    end
    put(nil, g, 262, 122, 1, 0.1, function(_)
      local d = "M66 40C72 0 54 -34 16 -40C-14 -44 -30 -30 -62 -30C-84 -30 -98 -18 -92 -6C-70 -8 -50 -4 -34 6C-52 6 -72 10 -86 24C-60 34 -20 36 4 52C20 62 50 62 66 40z"
      fill(nil, g, d, "#cfe2d6")
      line(nil, g, d, 6)
      fill(nil, g, "M-90 -6C-70 -8 -50 -4 -34 6C-52 6 -72 10 -84 22C-80 8 -84 2 -90 -6z", RED)
      for _, _t18 in { { -76, -5 }, { -62, -3 }, { -50, 1 } } do
        local x, y = _t18[1], _t18[2]
        fill(nil, g, "M" .. S(x) .. " " .. S(y) .. "l8 1l-4 11z", SKIN)
      end
      fill(nil, g, "M-14 -26C-2 -34 14 -28 16 -18C4 -12 -8 -14 -14 -26z")
      dot(nil, g, 2, -22, 4.5, GOLD)
      dot(nil, g, 1, -22, 2)
      dot(nil, g, -80, -20, 3)
      line(nil, g, "M10 6C24 10 34 22 36 38M24 -4C40 4 50 18 52 34", 3, GREEN)
      for _, _t19 in { { 12, -36, 0.62, -0.1, RED }, { 34, -30, 0.8, 0.3, GOLD }, { 54, -12, 0.66, 0.85, RED }, { 66, 14, 0.5, 1.35, GOLD } } do
        local x, y, k, a, c = _t19[1], _t19[2], _t19[3], _t19[4], _t19[5]
        put(nil, g, x, y, k, a, function(_)
          kanok(nil, g, 1, c)
          line(nil, g, "M10 -126C44 -100 62 -62 50 -30C42 -8 20 4 -16 0C-34 -26 -26 -58 2 -62", 4)
        end)
      end
    end)
  end
  local function spire(_, g, h, turns)
    if turns == nil then
      turns = 3
    end
    g.lineCap = "round"
    g.strokeStyle = INK
    g.lineWidth = 3.2
    g:beginPath()
    do
      for i = 0, 34 do
        local t = i / 34
        local a = t * TAU * 1.6 - 1.57
        local r = 10 * (1 - t * 0.8)
        g[if (i and i ~= 0) then "lineTo" else "moveTo"](g, math.cos(a) * r, -14 + math.sin(a) * r)
      end
    end
    g:stroke()
    local d = "M0 -24"
    do
      for k = 0, math.ceil(turns * 2) - 1 do
        d = d .. "Q" .. S((if k % 2 ~= 0 then 1 else -1) * 9 * (1 - k / (turns * 2.6))) .. " " .. S(-24 - (k + 0.5) * (h / turns / 2)) .. " 0 " .. S(-24 - (k + 1) * (h / turns / 2))
      end
    end
    line(nil, g, d, 3.2)
  end
  local chest = R.ord({
    tigers = {
    label = "เสือคู่คำราม",
    price = 450,
    draw = function(_, g)
    shade(nil, g, 256, 170, 210, 90, 0.4)
    put(nil, g, 134, 166, 0.93, -0.1, function(_) return tiger(nil, g) end)
    put(nil, g, 378, 166, 0.93, 0.1, function(_) return tiger(nil, g) end)
    do
      for k = 0, 8 do
        for _, s in { -1, 1 } do
          leaf(nil, g, 256 + s * (4 + k * 3), 236 - k * 19, 34, if s > 0 then -0.7 else math.pi + 0.7, INK)
        end
      end
    end
  end
  },
    claws = {
    label = "กรงเล็บ × ลายมือ",
    price = 320,
    draw = function(_, g)
    put(nil, g, 306, 178, 1, 0, function(_) return claws(nil, g) end)
    words(nil, g, "เกิดมา", 164, 122, 56, { most = 150 })
    words(nil, g, "สู้", 166, 192, 84, { most = 150 })
    line(nil, g, "M92 256C130 244 190 244 236 258C200 256 140 256 92 256z", 4)
  end
  },
    samurai = {
    label = "ซามูไรหน้ากะโหลก",
    price = 520,
    draw = function(_, g)
    shade(nil, g, 256, 190, 190, 130, 0.5)
    put(nil, g, 256, 186, 0.98, 0, function(_) return kabuto(nil, g) end)
    for _, s in { -1, 1 } do
      put(nil, g, 256 + s * 178, 124, { 0.62 * s, 0.62 }, 0, function(_) return cloud(nil, g) end)
      put(nil, g, 256 + s * 186, 214, 0.9, s * 0.3, function(_) return flower(nil, g, 30, RED) end)
    end
  end
  },
    gorilla = {
    label = "กอริลลาราชา",
    price = 480,
    draw = function(_, g)
    shade(nil, g, 256, 180, 200, 110, 0.45)
    put(nil, g, 256, 192, 1.04, 0, function(_) return gorilla(nil, g) end)
    for _, s in { -1, 1 } do
      do
        for k = 0, 4 do
          leaf(nil, g, 256 + s * (106 + k * 16), 226 - k * 26, 62, if s > 0 then -0.35 - k * 0.12 else math.pi + 0.35 + k * 0.12)
        end
      end
    end
  end
  },
    swords = {
    label = "กะโหลกปักดาบ",
    price = 420,
    draw = function(_, g)
    shade(nil, g, 256, 180, 200, 100, 0.4)
    put(nil, g, 112, 92, 1.02, -1.13, function(_) return sword(nil, g, 330) end)
    put(nil, g, 400, 92, 1.02, 1.13, function(_) return sword(nil, g, 330) end)
    put(nil, g, 256, 176, 1.06, 0, function(_) return skull(nil, g) end)
    for _, s in { -1, 1 } do
      put(nil, g, 256 + s * 104, 240, 1, 0, function(_) return rose(nil, g, 34, RED) end)
    end
  end
  },
    bird = {
    label = "พญาอินทรีกางปีก",
    price = 460,
    draw = function(_, g)
    for _, s in { -1, 1 } do
      put(nil, g, 256 + s * 22, 138, { s * 0.98, 0.94 }, s * (-0.1), function(_) return wing(nil, g, 1, { lift = 24, c = INK, c2 = GREEN, c3 = RED }) end)
    end
    put(nil, g, 256, 170, 0.98, 0, function(_)
      fill(nil, g, "M-26 -20C-22 -50 22 -50 26 -20C34 16 20 56 0 84C-20 56 -34 16 -26 -20z", SKIN)
      line(nil, g, "M-26 -20C-22 -50 22 -50 26 -20C34 16 20 56 0 84C-20 56 -34 16 -26 -20z", 5)
      do
        for r = 0, 4 do
          do
            for q = -2, 2 do
              if math.abs(q) < 3 - r * 0.45 then
                line(nil, g, "M" .. S(q * 10 - 5) .. " " .. S(-2 + r * 14) .. "q5 9 10 0", 2.6, RED)
              end
            end
          end
        end
      end
      fill(nil, g, "M-20 -38C-18 -66 14 -72 22 -50L42 -42L22 -32C10 -22 -12 -22 -20 -38z", SKIN)
      line(nil, g, "M-20 -38C-18 -66 14 -72 22 -50L42 -42L22 -32C10 -22 -12 -22 -20 -38z", 4.5)
      fill(nil, g, "M20 -50L42 -42L22 -34z", GOLD)
      dot(nil, g, 9, -49, 4.2)
    end)
  end
  },
    clouds = {
    label = "เมฆกับคลื่น (ลายประจำร้าน)",
    price = 280,
    draw = function(_, g)
    put(nil, g, 344, 104, 1, 0, function(_)
      dot(nil, g, 0, 0, 40, RED)
      ring(nil, g, 0, 0, 49, 3.5)
    end)
    put(nil, g, 366, 142, 0.98, 0, function(_) return cloud(nil, g) end)
    put(nil, g, 330, 206, 0.66, 0, function(_) return cloud(nil, g) end)
    put(nil, g, 152, 92, { -0.62, 0.62 }, 0, function(_) return cloud(nil, g) end)
    put(nil, g, 186, 186, 1.02, -0.06, function(_) return wave(nil, g) end)
    for _, _t20 in { { 300, 92, 5 }, { 286, 112, 4 }, { 410, 218, 5 } } do
      local x, y, r = _t20[1], _t20[2], _t20[3]
      ring(nil, g, x, y, r, 3)
    end
  end
  }
  }, "tigers|claws|samurai|gorilla|swords|bird|clouds")
  local back = R.ord({
    spine = {
    label = "เถาหนามกลางหลัง",
    price = 380,
    draw = function(_, g)
    both2(nil, g, 256, 74, 0.42, function(_, h) return wing(nil, h, 1, { lift = 30 }) end)
    put(nil, g, 256, 78, 1.05, 0, function(_) return cross(nil, g, 74, 12) end)
    vine(nil, g, R.A_from({ length = 74 }, function(_, _, i) return { 256 + math.sin(i * 0.42) * 8, 124 + i * 5 } end), 7)
    vine(nil, g, R.A_from({ length = 74 }, function(_, _, i) return { 256 - math.sin(i * 0.42) * 8, 124 + i * 5 } end), 5)
  end
  },
    wings = {
    label = "ปีกใหญ่กับกางเขน",
    price = 550,
    draw = function(_, g)
    both2(nil, g, 256, 118, 1.02, function(_, h) return wing(nil, h, 1, { lift = 26 }) end)
    put(nil, g, 256, 178, 1.3, 0, function(_) return cross(nil, g, 150, 17) end)
  end
  },
    naga = { label = "พญานาคพันหลัง", price = 600, draw = naga },
    nine = {
    label = "ลายเก้ายอด",
    price = 400,
    draw = function(_, g)
    put(nil, g, 256, 0, 1, 0, function(_)
      for _, _t21 in { { 0, 128, 74 }, { -34, 142, 56 }, { 34, 142, 56 }, { -68, 160, 46 }, { 68, 160, 46 }, { -102, 180, 38 }, { 102, 180, 38 }, { -134, 202, 30 }, { 134, 202, 30 } } do
        local x, y, h = _t21[1], _t21[2], _t21[3]
        put(nil, g, x, y, 1, 0, function(_) return spire(nil, g, h) end)
      end
      do
        for r = 0, 5 do
          local y = 204 + r * 25
          local w = 140 - r * 21
          line(nil, g, "M" .. S(-w) .. " " .. S(y) .. "H" .. S(w), 3.5)
          do
            for k = 0, math.ceil(9 - r) - 1 do
              local u = -w + (k + 0.5) * 2 * w / (9 - r)
              line(nil, g, "M" .. S(u - 9) .. " " .. S(y + 20) .. "L" .. S(u) .. " " .. S(y + 6) .. "L" .. S(u + 9) .. " " .. S(y + 20) .. "z", 2.4)
              dot(nil, g, u, y + 15, 2.2)
            end
          end
        end
      end
      line(nil, g, "M-150 204L0 380L150 204M-166 200L0 398L166 200", 3.5)
      for _, s in { -1, 1 } do
        put(nil, g, s * 126, 296, { s * 0.5, 0.5 }, 0, function(_) return kanok(nil, g, 1.2) end)
      end
    end)
  end
  },
    tigerBack = {
    label = "เสือใหญ่ในป่าไผ่",
    price = 580,
    draw = function(_, g)
    shade(nil, g, 256, 220, 220, 190, 0.5)
    for _, _t22 in { { 92, 0.05 }, { 136, -0.04 }, { 388, 0.05 }, { 428, -0.05 } } do
      local x, a = _t22[1], _t22[2]
      put(nil, g, x, 60, 1, a, function(_)
        do
          for k = 0, 5 do
            fill(nil, g, "M-9 " .. S(k * 62) .. "H9V" .. S(k * 62 + 56) .. "H-9z", SKIN)
            line(nil, g, "M-9 " .. S(k * 62) .. "H9V" .. S(k * 62 + 56) .. "H-9z", 3.5)
            fill(nil, g, "M2 " .. S(k * 62) .. "H9V" .. S(k * 62 + 56) .. "H2z")
          end
        end
        do
          for k = 1, 5 do
            leaf(nil, g, 0, k * 62, 56, if k % 2 ~= 0 then -0.5 else math.pi + 0.5)
          end
        end
      end)
    end
    put(nil, g, 256, 232, 1.62, 0, function(_) return tiger(nil, g) end)
  end
  }
  }, "spine|wings|naga|nine|tigerBack")
  both2 = function(self, g, x, y, k, draw)
    for _, s in { -1, 1 } do
      put(nil, g, x + s * 10 * k, y, { s * k, k }, 0, function(_) return draw(nil, g) end)
    end
  end
  local function every(_, g, draw)
    for _, dx in { -512, 0, 512 } do
      g:save()
      g:translate(dx, 0)
      draw(nil, g)
      g:restore()
    end
  end
  local function band(_, g, y, h, c)
    if c == nil then
      c = INK
    end
    g.fillStyle = c
    g:fillRect(0, y, 512, h)
  end
  local arm = R.ord({
    sleeve = {
    label = "เต็มแขนสายญี่ปุ่น",
    price = 650,
    draw = function(_, g)
    local R_ = random_(nil, 91)
    band(nil, g, 0, 1010, "#59656c")
    do
      for k = 0, 59 do
        local x = R_(nil) * 512
        local y = R_(nil) * 1000
        local r = 40 + R_(nil) * 70
        every(nil, g, function(_) return shade(nil, g, x, y, r, r * 0.6, 0.55) end)
      end
    end
    do
      for j = 0, 14 do
        do
          for i = 0, 5 do
            if j < 5 or j > 10 then
              local x = (i + j % 2 / 2) * 85.33
              local y = 40 + j * 66
              every(nil, g, function(_)
                for _, _t23 in { { 42, SKIN }, { 37, INK }, { 30, SKIN }, { 25, INK }, { 17, SKIN }, { 12, INK } } do
                  local r, c = _t23[1], _t23[2]
                  g.fillStyle = c
                  g:beginPath()
                  g:arc(x, y + 24, r, math.pi, TAU)
                  R.fill(g)
                end
              end)
            end
          end
        end
      end
    end
    every(nil, g, function(_)
      put(nil, g, 256, 210, 1.5, 0, function(_) return wave(nil, g) end)
      put(nil, g, 30, 350, 1.25, 0, function(_) return cloud(nil, g) end)
      put(nil, g, 270, 470, 1.35, 0, function(_) return cloud(nil, g) end)
      put(nil, g, 20, 640, 1.3, 0, function(_) return wave(nil, g, INK) end)
      put(nil, g, 300, 760, 1.35, 0, function(_) return wave(nil, g) end)
    end)
    every(nil, g, function(_)
      for _, _t24 in { { 120, 90, 58 }, { 410, 330, 62 }, { 150, 540, 66 }, { 400, 610, 58 }, { 96, 820, 56 }, { 420, 900, 54 } } do
        local x, y, r = _t24[1], _t24[2], _t24[3]
        put(nil, g, x, y, 1, x, function(_) return flower(nil, g, r, RED) end)
      end
    end)
    band(nil, g, 992, 10, INK)
  end
  },
    stag = {
    label = "กวาง ดวงตา เรขาคณิต",
    price = 560,
    draw = function(_, g)
    do
      for k = 0, 13 do
        every(nil, g, function(_) return shade(nil, g, (k * 137) % 512, 60 + k * 66, 90, 70, 0.38) end)
      end
    end
    every(nil, g, function(_)
      put(nil, g, 256, 150, 1, 0, function(_)
        do
          for k = 0, 11 do
            put(nil, g, 0, 0, 1, k / 12 * TAU, function(_) return fill(nil, g, "M-12 -78L-8 -100H8L12 -78z") end)
          end
        end
        dot(nil, g, 0, 0, 80)
        dot(nil, g, 0, 0, 58, SKIN)
        do
          for k = 0, 5 do
            put(nil, g, 0, 0, 1, k / 6 * TAU, function(_) return fill(nil, g, "M-7 0L-5 -60H5L7 0z") end)
          end
        end
        dot(nil, g, 0, 0, 20)
        dot(nil, g, 0, 0, 9, SKIN)
      end)
      line(nil, g, "M0 268H512M0 282H512", 3.5)
      do
        for k = 0, 7 do
          local x = k * 64
          line(nil, g, "M" .. S(x + 6) .. " 332L" .. S(x + 32) .. " 292L" .. S(x + 58) .. " 332z", 3)
          dot(nil, g, x + 32, 320, 4)
        end
      end
      line(nil, g, "M0 344H512", 3.5)
      put(nil, g, 256, 440, 1.45, 0, function(_) return eyeBig(nil, g) end)
      line(nil, g, "M256 352L120 560H392z", 3)
      ring(nil, g, 256, 440, 150, 2.6)
      put(nil, g, 256, 770, 1.02, 0, function(_) return stag(nil, g) end)
      ring(nil, g, 256, 700, 172, 3)
      line(nil, g, "M256 528L96 860H416z", 2.6)
      put(nil, g, 0, 440, 1.1, 0, function(_) return rose(nil, g, 62) end)
      do
        for k = 0, 8 do
          dot(nil, g, 0, 540 + k * 38, 13)
          dot(nil, g, -4, 536 + k * 38, 4, SKIN)
        end
      end
      for _, a in { 0.6, 2.5 } do
        leaf(nil, g, 0, 440, 118, a)
      end
    end)
    band(nil, g, 940, 12)
    band(nil, g, 962, 26)
    band(nil, g, 998, 6)
  end
  },
    sun = {
    label = "ตะวันไฟกับฉลาม",
    price = 480,
    draw = function(_, g)
    every(nil, g, function(_)
      put(nil, g, 256, 190, 1, 0, function(_)
        do
          for k = 0, 13 do
            put(nil, g, 0, 0, 1, k / 14 * TAU, function(_)
              local d = if k % 2 ~= 0 then "M-18 -74C-26 -108 6 -118 -2 -156C26 -132 28 -100 16 -74z" else "M-14 -76L0 -132L14 -76z"
              fill(nil, g, d, if k % 2 ~= 0 then RED else GOLD)
              line(nil, g, d, 4)
            end)
          end
        end
        dot(nil, g, 0, 0, 78, GOLD)
        ring(nil, g, 0, 0, 78, 6)
        ring(nil, g, 0, 0, 62, 3)
        both(nil, g, function(_)
          fill(nil, g, "M10 -14C20 -26 38 -24 46 -12C36 -6 20 -4 10 -14z")
          line(nil, g, "M8 -30C22 -42 40 -40 50 -28M0 28C12 34 24 32 32 22M0 -8L7 14L0 18", 4)
        end)
      end)
      put(nil, g, 262, 470, 1.32, -0.16, function(_) return shark(nil, g) end)
      put(nil, g, 0, 470, 1.1, 0.2, function(_) return rose(nil, g, 50) end)
      for _, _t25 in { { 130, 650, 1 }, { 380, 660, 1 }, { 255, 800, 1 }, { 0, 800, 1 } } do
        local x, y, s = _t25[1], _t25[2], _t25[3]
        put(nil, g, x, y, { 1.24 * s, 1.24 }, 0, function(_) return wave(nil, g) end)
      end
      do
        for k = 0, 11 do
          ring(nil, g, (k * 97) % 512, 330 + (k * 53) % 90, 5 + k % 3 * 3, 3, BLUE)
        end
      end
    end)
    band(nil, g, 916, 34, BLUE)
    band(nil, g, 916, 6)
    band(nil, g, 948, 8)
  end
  },
    panther = {
    label = "เสือดำ กุหลาบ ตัวหนังสือ",
    price = 460,
    draw = function(_, g)
    every(nil, g, function(_)
      shade(nil, g, 256, 180, 200, 170, 0.45)
      put(nil, g, 256, 176, 1.5, 0, function(_)
        tiger(nil, g, "#d8e24a")
        g.globalAlpha = 0.72
        both(nil, g, function(_)
          return fill(nil, g, "M0 -82C24 -84 42 -76 53 -64C60 -84 88 -86 90 -62C91 -46 82 -36 76 -30C88 -8 86 16 78 32L92 50L70 50L74 66L56 64L44 44C30 52 12 50 0 40L0 14L17 16L10 -12C24 4 50 0 54 -16C42 -30 18 -28 10 -12L0 -20z")
        end)
        g.globalAlpha = 1
      end)
      words(nil, g, "สู้ไม่ถอย", 256, 398, 118, { most = 400 })
      line(nil, g, "M70 462C180 446 330 446 446 460", 6)
      put(nil, g, 0, 250, 1.9, 0, function(_) return cross(nil, g, 130, 17) end)
      for _, _t26 in { { 200, 590, 78 }, { 350, 700, 74 }, { 180, 800, 64 }, { 0, 640, 70 }, { 20, 850, 58 }, { 340, 880, 54 } } do
        local x, y, r = _t26[1], _t26[2], _t26[3]
        for _, a in { 0.5, 2.4, 4.4 } do
          leaf(nil, g, x + math.cos(a) * r * 0.8, y + math.sin(a) * r * 0.8, r * 0.95, a)
        end
        put(nil, g, x, y, 1, x, function(_) return rose(nil, g, r, RED) end)
      end
    end)
  end
  },
    kanok = {
    label = "กนกเปลวกับใบยาง",
    price = 420,
    draw = function(_, g)
    every(nil, g, function(_)
      for _, _t27 in { { 330, 5, 1.55, 0 }, { 560, 6, 1.15, 0.5 }, { 760, 6, 1.05, 0 }, { 930, 7, 0.85, 0.5 } } do
        local y, n, k, off = _t27[1], _t27[2], _t27[3], _t27[4]
        do
          for i = 0, math.ceil(n) - 1 do
            put(nil, g, (i + off) * 512 / n, y, { if i % 2 ~= 0 then -k else k, k }, 0, function(_) return kanok(nil, g) end)
          end
        end
      end
    end)
    for _, y in { 340, 570, 770, 940 } do
      band(nil, g, y, 10)
      band(nil, g, y + 40, 6)
      every(nil, g, function(_)
        do
          for k = 0, 15 do
            dot(nil, g, k * 32 + 16, y + 25, 8)
          end
        end
      end)
    end
    every(nil, g, function(_)
      do
        for k = 0, 2 do
          for _, a in { -2.25, -1.57, -0.89 } do
            leaf(nil, g, 85 + k * 171, 150, 116, a, GREEN)
          end
        end
      end
    end)
  end
  },
    thorns = {
    label = "เถาหนามพันแขน",
    price = 340,
    draw = function(_, g)
    every(nil, g, function(_)
      for _, o in { 0, 256 } do
        vine(nil, g, R.A_from({ length = 130 }, function(_, _, i) return { o - 512 + i * 9, 10 + i * 8.1 + math.sin(i * 0.5) * 9 } end), 16)
      end
      for _, _t28 in { { 250, 250, 66 }, { 290, 640, 60 }, { 30, 470, 54 } } do
        local x, y, r = _t28[1], _t28[2], _t28[3]
        for _, a in { 0.3, 2.6, 4.6 } do
          leaf(nil, g, x + math.cos(a) * r * 0.8, y + math.sin(a) * r * 0.8, r, a)
        end
        put(nil, g, x, y, 1, 0, function(_) return rose(nil, g, r, RED) end)
      end
    end)
  end
  },
    bands = {
    label = "แถบดำคู่",
    price = 120,
    draw = function(_, g)
    band(nil, g, 650, 74)
    band(nil, g, 748, 14)
    band(nil, g, 786, 40)
    band(nil, g, 430, 40)
  end
  }
  }, "sleeve|stag|sun|panther|kanok|thorns|bands")
  local neck = R.ord({
    rose = {
    label = "กุหลาบข้างคอ",
    price = 200,
    draw = function(_, g)
    for _, s in { -1, 1 } do
      local x = 256 + s * 118
      for _, a in { -0.4, 0.9, 2.4, 3.6 } do
        leaf(nil, g, x + math.cos(a) * 32, 64 + math.sin(a) * 24, 46, a)
      end
      put(nil, g, x, 62, 0.86, 0, function(_) return rose(nil, g, 46, RED) end)
    end
  end
  },
    swallows = {
    label = "นกนางแอ่นคู่",
    price = 180,
    draw = function(_, g)
    for _, s in { -1, 1 } do
      put(nil, g, 256 + s * 112, 62, { s * 0.86, 0.86 }, 0, function(_) return swallow(nil, g) end)
    end
  end
  },
    thornband = {
    label = "ปลอกหนาม",
    price = 150,
    draw = function(_, g)
    for _, o in { 0, 1 } do
      vine(nil, g, R.A_from({ length = 70 }, function(_, _, i) return { i * 7.5, 68 + math.sin(i * 0.46 + o * math.pi) * 11 } end), 6)
    end
  end
  }
  }, "rose|swallows|thornband")
  local ZONES = R.ord({ chest = "หน้าอก", back = "กลางหลัง", armL = "แขนซ้าย", armR = "แขนขวา", neck = "คอ" }, "chest|back|armL|armR|neck")
  E.ZONES = ZONES
  local DESIGNS = R.ord({ chest = chest, back = back, armL = arm, armR = arm, neck = neck }, "chest|back|armL|armR|neck")
  E.DESIGNS = DESIGNS
end
