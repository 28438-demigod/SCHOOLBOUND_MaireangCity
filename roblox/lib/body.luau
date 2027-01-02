--!nocheck
-- What people look like in Roblox: Roblox people. A broad block for the trunk, blocks for arms and legs, the well-known
-- drum of a head with two dark eyes and a smile, hair in chunks. Height, build, clothes, hair and everything worn come
-- from the same descriptions as in src/entities/body.js. Every shape belongs to one bone and is given in parts of the
-- body's height, where it is on a body standing straight, looking along +z. `full` false: the light body for people far away.
return function(R, M, W)
local E = M["entities/body"]
local THREE, util = M["lib/three"], M["core/util"]
local CF, V3, pi = W.CFrame, W.Vector3, math.pi
local J = E.JOINT
local prim, Col = THREE.prim, THREE.Color
local max, min, abs, sin, cos, sqrt = math.max, math.min, math.abs, math.sin, math.cos, math.sqrt
E.SKIN = M["lib/face"].SKIN
function E.bodyMaterial() return THREE.MeshStandardMaterial.new({ roughness = 0.85 }) end

-- what เมฆ has drawn on the player (`ink`: which design on which part of the body); worn by the body made next
local own = {}
function E.paintOwn(_, ink) own = if type(ink) == "table" then ink else {} end

-- Where a drawing for the chest lies on the front of the trunk (a block from 0.598 to 0.834, `wide` across): as large as it can be
-- between the collarbone and the line under the chest, which is at `low`. The part of the picture that the whole side shows.
local inked = {}
function E.onChest(name, wide, low)
  local d = M["lib/pictures"].PICS[name] if not d then return nil end
  local b = inked[name]
  if not b then -- (how far the ink itself goes)
    b = { 1e9, 1e9, -1e9, -1e9 } inked[name] = b local across = math.ceil(d[1] / 86)
    for i, l in d[4] do local tile = (i - 1) // #d[3] local left, top = tile % across * 86, tile // across * 86
      for k = 1, #l, 4 do local x, y, w, h = string.byte(l, k, k + 3) local function v(n) return n - (if n > 92 then 36 else 35) end x = left + v(x) y = top + v(y)
        b[1] = min(b[1], x) b[2] = min(b[2], y) b[3] = max(b[3], x + v(w)) b[4] = max(b[4], y + v(h)) end end
  end
  local top = 0.829 local k = max((b[3] - b[1]) / (wide * 0.93), (b[4] - b[2]) / (top - low)) -- (squares of the picture to one body height)
  return { name, "Back", (b[1] + b[3]) / 2 - wide * k / 2, (b[2] + b[4]) / 2 - (0.834 - (top + low) / 2) * k, wide * k, 0.236 * k, "once" }
end

-- how broad the blocks are (the bones follow: humanoid.js asks for `hx` and `shoulderX`)
J.hx = 0.077
local function broad(b) return (b or 1) ^ 0.7 end
local function has(v) return v ~= nil and v ~= false and v ~= 0 and v ~= "" end
local function trunkW(o) return (if has(o.female) then 0.284 else 0.326) * broad(o.build) * (0.5 + 0.5 * (tonumber(o.shoulders) or 1)) end
local function armW(o) return (if has(o.female) then 0.112 else 0.134) * (o.build or 1) ^ 0.45 end
E.shoulderX = function(_, o) return trunkW(o) / 2 + armW(o) / 2 + 0.001 end

local UP = CF.Angles(0, 0, pi / 2) -- (a cylinder's length runs along its x)
local colours = {}
local function col(c) local k = colours[c] if not k then k = Col.new(c) colours[c] = k end return k end
-- (which colour another was made from: shapes of one family may become one, lib/merge.luau)
local root = {}
local function from(c, new) if new ~= c and not root[new] then root[new] = root[c] or c end return new end
local function dim(c, k) return from(c, "#" .. Col.new(c):multiplyScalar(k):getHexString()) end
local function mix(a, b, t) return from(a, "#" .. Col.new(a):lerp(Col.new(b), t):getHexString()) end
local function str(v, otherwise) return if type(v) == "string" then v else otherwise end

function E.buildBody(_, o, full)
  table.clear(root)
  local own = if type(o.ink) == "table" then o.ink else own -- (another player has their own: src/game/online.js)
  if full == nil then full = true end
  local H, f, B, adult = o.height, has(o.female), o.build or 1, has(o.adult)
  local belly, slim = tonumber(o.belly) or 0, tonumber(o.slim) or 1
  local soil = tonumber(o.soil) or 0
  local shirt = if soil > 0 then mix(o.shirt, "#b08a4e", 0.42 * soil) else o.shirt
  local skin, style = o.skin, o.shirtStyle
  local nude = has(o.bare) and not f -- (a boxer without a shirt, boys and men only)
  if nude then shirt = skin end
  local long, tee, polo = style == "long" or has(o.longSleeve), style == "tee", style == "polo"
  local bones, n, hair = {}, 0, nil
  local fabric = if not nude and has(o.leopard) then "leopard" elseif not nude and (polo or has(o.track) or has(o.sport) or has(o.hoodie) or has(o.cardi) or has(o.varsity) or tee) then "knit" else "cloth" -- (for sport and at home: knitted; the uniform: smooth)
  local function add(bone, k, sx, sy, sz, c, colour)
    local l = bones[bone] if not l then l = {} bones[bone] = l end
    local p = c.Position n += 1
    local q = prim(k, max(sx, 0.0015) * H, max(sy, 0.0015) * H, max(sz, 0.0015) * H, CF.new(p.X * H, p.Y * H, p.Z * H) * c.Rotation, col(colour)) q.fam = root[colour] or colour
    -- what it is made of (render.luau lays the surface on it): skin, hair, cloth; small things are plain
    if max(sx, sy, sz) > 0.045 then q.stuff = if colour == skin then "skin" elseif bone == "head" and colour == hair then "hair" elseif fabric == "leopard" and colour == o.apron then "cloth" elseif string.sub(bone, 1, 4) == "foot" then nil else fabric end
    table.insert(l, q) return q
  end
  local function at(x, y, z) return CF.new(x, y, z or 0) end
  local function box(bone, x, y, z, sx, sy, sz, colour, r) return add(bone, "box", sx, sy, sz, if r then at(x, y, z) * r else at(x, y, z), colour) end
  -- a block from height y0 to y1
  local function block(bone, x, y0, y1, w, d, z, colour)
    local q = add(bone, "box", w, y1 - y0, d, at(x, (y0 + y1) / 2, z or 0), colour)
    -- (which of its sides get the shade that makes a block look round: not the one towards the other leg, nor under the arm)
    if full and bone ~= "head" and y1 - y0 > 0.075 and min(w, d) > 0.08 then q.shade = if x > 0.03 then "FBR" elseif x < -0.03 then "FBL" else "FBRL" end
    return q
  end
  local function drum(bone, y0, y1, d, z, colour, tilt) return add(bone, "cyl", y1 - y0, d, d, (if tilt then at(0, (y0 + y1) / 2, z or 0) * tilt else at(0, (y0 + y1) / 2, z or 0)) * UP, colour) end
  local function turn(x, y, z) return CF.Angles(x or 0, y or 0, z or 0) end

  -- ---------------------------------------------------------------- the trunk
  local knit = if has(o.hoodie) then o.hoodie elseif has(o.cardi) then o.cardi elseif has(o.open) then o.open elseif has(o.denim) then o.denim elseif has(o.varsity) or has(o.sport) or has(o.stripes) or has(o.track) then shirt else nil
  local untuck = not nude and (tee or knit ~= nil or (not has(o.belt) and not has(o.skirt) and not long))
  local coat = if has(o.jacket) then o.jacket elseif has(o.suit) then str(o.suit, shirt) else shirt
  local wide = (tonumber(o.baggy) or 0) * 3
  local TW, TD = trunkW(o) + wide, wide + (if f then 0.142 else 0.16) * B ^ 0.6
  local hx = J.hx * min(1.12, B ^ 0.95) * (if f then 1.02 else 1)
  local LW = min((if f then 0.136 else 0.15) * B ^ 0.7 * (0.6 + 0.4 * slim), hx * 2 - 0.003) local LD = max(LW * 1.02, TD * 0.88)
  local HW, HD = min(hx * 2 + LW, TW), TD - 0.004
  local skirt, shorts = has(o.skirt), o.pantsStyle == "shorts" and not has(o.skirt)
  local lower = if skirt then o.skirt else o.pants
  local F = TD / 2 -- (the chest's front)
  local paunch = belly * 0.026
  local function front(y) return if paunch > 0 and y < 0.752 and y > 0.6 then F + paunch else F end
  local chest = block("spine", 0, 0.598, 0.834, TW, TD, 0, coat)
  local neck
  if untuck then block("hips", 0, 0.528, 0.605, max(TW, HW) + 0.004, TD + 0.004, 0, coat) end
  block("hips", 0, 0.497, if untuck then 0.535 else 0.602, HW, HD, 0, lower)
  if paunch > (if full then 0.004 else 0.02) then block("spine", 0, 0.606, 0.752, TW * 0.93, TD, paunch, coat) if full and untuck and paunch > 0.012 then block("hips", 0, 0.54, 0.612, TW * 0.9, TD, paunch * 0.8, coat) end end
  if full then
    if not untuck and has(o.belt) and not skirt then block("hips", 0, 0.588, 0.612, max(HW, TW) + 0.006, TD + 0.006, 0, o.belt) box("hips", 0, 0.6, F + 0.004, 0.034, 0.02, 0.006, "#d8bd62") end
    neck = block("spine", 0, 0.83, 0.856, 0.085, 0.085, 0, skin)
  end

  -- ---------------------------------------------------------------- the head
  local near = full full = full or E.heads == true -- (in a few shapes the whole face costs no more than a bare one: it is there from any distance, user)
  local RH = if f then 0.103 else 0.107
  local Y0, Y1 = 0.848, if f then 1.03 else 1.036
  local TOP = Y1
  drum("head", if full then Y0 + 0.014 else Y0, Y1 - 0.012, RH * 2, 0, skin) if full then drum("head", Y0, Y1, RH * 2 - 0.026, 0, skin) end
  -- on the front of the head, `x` to the side; lies on its curve
  local function face(x, y, sx, sy, sz, colour, rz, out) local a = math.asin(math.clamp(x / RH, -0.95, 0.95)) return add("head", "box", sx, sy, sz, at(sin(a) * RH, y, cos(a) * RH + (out or 0)) * turn(0, a, rz), colour) end
  local eyeY, eyeX = 0.943, 0.034
  local cross = o.brows == "angry"
  if not has(o.shades) then for _, s in { 1, -1 } do
    face(s * eyeX, eyeY, 0.018, if f then 0.037 else 0.034, 0.006, "#15110f")
    if full then
      face(s * eyeX + 0.0038, eyeY + 0.009, 0.006, 0.0088, 0.008, "#ffffff")
      if f then face(s * (eyeX + 0.002), eyeY + 0.02, 0.027, 0.006, 0.008, "#15110f", s * 0.22) end
    end
  end end
  local hair0 = mix(o.hair or "#141414", "#6a5748", 0.13) -- (a little lighter: in black no lock shows)
  if full then
    for _, s in { 1, -1 } do face(s * (eyeX + 0.001), eyeY + (if cross then 0.0255 else 0.031), 0.036, if f then 0.0052 else 0.008, 0.006, dim(hair0, 0.9), s * (if cross then 0.42 else -0.1)) end
    if not has(o.mask) then
      local lip, y = if f then "#b8434c" else "#4a1f1a", 0.898
      if cross then face(0, y, 0.039, 0.0065, 0.006, lip) for _, s in { 1, -1 } do face(s * 0.0225, y - 0.0038, 0.014, 0.0065, 0.006, lip, -s * 0.6) end
      else face(0, y, 0.037, 0.0065, 0.006, lip) for _, s in { 1, -1 } do face(s * 0.0225, y + 0.0043, 0.015, 0.0065, 0.006, lip, s * 0.7) end end
    end
    if has(o.spots) then for _, q in { { -0.05, 0.915 }, { 0.052, 0.91 }, { -0.043, 0.9 }, { 0.044, 0.928 } } do face(q[1], q[2], 0.006, 0.006, 0.004, mix(skin, "#b0382c", 0.4)) end end
    face(0, 0.92, 0.017, 0.02, 0.018, mix(skin, "#7a3a26", 0.10), 0, 0.002) face(0, 0.9095, 0.02, 0.0045, 0.016, mix(skin, "#4a2418", 0.28), 0, 0.001) -- (the nose and the shade under it)
    if not f and not has(o.helmet) and not has(o.hood) and not has(o.hoodUp) then for _, s in { 1, -1 } do box("head", s * (RH + 0.004), 0.937, -0.006, 0.018, 0.038, 0.028, mix(skin, "#8a3c28", 0.08)) box("head", s * (RH + 0.0125), 0.938, -0.003, 0.003, 0.022, 0.014, mix(skin, "#4a2418", 0.3)) end end
    if has(o.beard) then face(0, 0.872, 0.05, 0.022, 0.014, mix(hair0, skin, 0.15)) end
  end

  -- ---------------------------------------------------------------- the hair
  local st = o.hairStyle or "short" hair = hair0
  if (tonumber(o.grey) or 0) > 0 then hair = mix(hair, "#b9b5af", 0.6 * tonumber(o.grey)) end
  local covered = has(o.helmet) or has(o.hood) or has(o.hoodUp)
  local hat = has(o.cap) or has(o.beret) or has(o.fedora)
  local D = RH * 2
  -- the top of the hair, from the hairline up, and what goes down behind and at the sides
  local function crown(y0, thick, wide) if not hat then drum("head", (y0 or 0.984) + 0.008, TOP + thick, D + (wide or 0.012), -0.002, hair) if full and thick > 0.006 then -- (locks on top, no two of a height: hair, not a lid)
    for i = -1, 1 do for j = -1, 1 do local k = (i * 7 + j * 11 + 40) % 5 add("head", "box", 0.066 + k * 0.003, 0.022, 0.074, at(i * 0.056, TOP + thick - 0.002 + k * 0.0022 - (i * i + j * j) * 0.004, j * 0.056 - 0.004) * turn(j * 0.14, k * 0.3 - 0.5 + i * 0.2, -i * 0.14), if k % 2 == 0 then hair else mix(hair, "#8a7464", 0.07)).stuff = "hair" end end
  end end end
  local function nape(low, wide, back) drum("head", low, 1.0, D + (wide or 0.01), -(back or 0.017), hair) end
  local function tuft(x, y, z, sx, sy, sz, rx, ry, rz) if full and not (hat and y > 0.985) then add("head", "box", sx, sy, sz, at(x, y, z) * turn(rx, ry, rz), hair) end end
  local function burns(low) if full then for _, s in { 1, -1 } do box("head", s * (RH + 0.001), (low + 0.99) / 2, 0.012, 0.012, 0.99 - low, 0.036, hair) end end end
  -- a straight sheet over the forehead, and one combed to a side
  local function sheet(y, w) if full and not hat then for _, s in { 0, 1, -1 } do local a = s * 0.52 add("head", "box", 0.06, w, 0.02, at(sin(a) * (RH + 0.002), y + 0.008, cos(a) * (RH + 0.002)) * turn(-0.08, a, 0), hair) end end end
  local function comb(s) if full and not hat then add("head", "box", 0.12, 0.034, 0.03, at(s * 0.016, 1.003, RH - 0.008) * turn(-0.1, s * 0.12, -s * 0.2), hair) add("head", "box", 0.05, 0.034, 0.05, at(-s * 0.069, 0.998, RH - 0.045) * turn(0, -s * 0.5, s * 0.3), hair) end end
  -- a lock of hair along a line of points, lying on the head: `w` broad, `t` thick, thinner towards its tip
  local function lock(w, t, c, ...) if hat then return end local l = { ... }
    for i = 1, #l - 1 do local a, b = V3.new(l[i][1], l[i][2], l[i][3]), V3.new(l[i + 1][1], l[i + 1][2], l[i + 1][3]) local y, m = (b - a).Unit, (a + b) / 2 local out = m - V3.new(0, 0.93, 0) out = (out - y * out:Dot(y)).Unit
      local k = 1 - (i - 1) * 0.16 add("head", "box", w * k, (b - a).Magnitude * 1.16, t * k, CF.fromMatrix(m, y:Cross(out), y, out), c or hair).stuff = "hair" end end
  local light = mix(hair, "#8a7464", 0.14)
  -- parted in the middle: from the parting over the forehead and down past the temples, like a curtain (two short pads looked like thick brows)
  local function part(low) if full and not hat then low = low or 0.945 for _, s in { 1, -1 } do lock(0.05, 0.022, hair, { s * 0.006, TOP + 0.008, RH * 0.72 }, { s * 0.046, TOP - 0.006, RH * 0.92 }, { s * 0.09, 0.996, RH * 0.66 }, { s * 0.112, low, RH * 0.3 }) end end end
  -- hair combed from the front over the top to the back, in `n` rows, `up` high in front
  local function back(n, up, w, x0) if not hat then for i = 1, n do local u = (i - (n + 1) / 2) / max(1, (n - 1) / 2) local x, d = u * 0.074 + (x0 or 0), 1 - u * u * 0.35
    lock(w, 0.03, if i % 2 == 0 then light else hair, { x, TOP - 0.03, RH * (0.98 - u * u * 0.3) }, { x * 1.02, TOP + up * d, RH * (0.86 - u * u * 0.25) }, { x, TOP + up * 0.55 * d + 0.008, 0 }, { x * 0.9, TOP - 0.01, -RH * 0.86 }) end end end
  -- cut down to the skin at the sides: two shades, darker as it goes up
  local function faded() local h = hair hair = mix(h, skin, 0.72) nape(0.915, 0.002, 0.008) hair = mix(h, skin, 0.5) nape(0.948, 0.0035, 0.009) hair = mix(h, skin, 0.25) nape(0.975, 0.005, 0.007) hair = h end
  -- long hair behind, as low as `low`, and the locks in front of the ears
  local function hang(low, w, z)
    w = w or D * 0.98 z = z or -RH + 0.012
    if low > 0.845 then block("head", 0, low, 0.99, w, 0.05, z, hair) else block("head", 0, 0.852, 0.99, w, 0.05, z, hair) block("spine", 0, low, 0.862, w * 0.96, 0.032, min(z - 0.002, -F - 0.012), hair) end
    if full then for _, s in { 1, -1 } do local l = max(low, 0.862) box("head", s * (RH + 0.003), (l + 0.99) / 2, 0.006, 0.016, 0.99 - l, 0.062, hair) end end
  end
  if covered then if f and not has(o.hood) then hang(0.87) end
  elseif st == "bald" then if full then for _, s in { 1, -1 } do box("head", s * RH, 0.945, -0.024, 0.01, 0.034, 0.07, hair) end end
  elseif st == "shaved" then local h = hair hair = mix(hair, skin, 0.4) crown(0.986, 0.001, 0.003) nape(0.945, 0.002, 0.01) hair = h
  elseif st == "crew" then local h = hair hair = mix(h, skin, 0.16) crown(0.986, 0.005, 0.004) hair = mix(h, skin, 0.34) nape(0.938, 0.003, 0.012) hair = h
  elseif st == "thin" then local h = hair hair = mix(hair, skin, 0.35) crown(0.996, 0.001, 0.002) hair = h nape(0.935, 0.006, 0.02)
  elseif st == "up" then -- gelled: the front stands like a wall, the rest lies short, the sides are clipped
    local h = hair hair = mix(h, skin, 0.3) nape(0.935, 0.004, 0.012) hair = h crown(0.998, 0.012, 0.004)
    if full and not hat then for i = -3, 3 do local k = (i * 5 + 21) % 3 lock(0.034, 0.03, if k == 1 then light else hair, { i * 0.027, TOP - 0.03, 0.098 - i * i * 0.0042 }, { i * 0.029, TOP + 0.03, 0.108 - i * i * 0.0044 }, { i * 0.032, TOP + 0.072 - i * i * 0.0035 + k * 0.005, 0.09 - i * i * 0.0042 }) end back(3, 0.016, 0.05) end
  elseif st == "spiky" then -- long points in every direction
    crown(0.984, 0.012) nape(0.925) burns(0.946)
    if full and not hat then for i, q in { { 0, 0.07 }, { 0.055, 0.052 }, { -0.055, 0.052 }, { 0.028, 0.012 }, { -0.028, 0.012 }, { 0.08, 0.002 }, { -0.08, 0.002 }, { 0, -0.03 }, { 0.055, -0.055 }, { -0.055, -0.055 }, { 0, -0.085 } } do
      local x, z, c = q[1], q[2], if i % 3 == 0 then light else hair local p = { x * 1.14, TOP + 0.022 - abs(x) * 0.15, z * 1.1 } local m = { x * 1.3, TOP + 0.042 - abs(x) * 0.2, z * 1.22 }
      lock(0.06, 0.06, c, { x * 0.9, TOP - 0.006, z * 0.9 }, p) lock(0.038, 0.038, c, p, m) lock(0.018, 0.018, c, m, { x * 1.5, TOP + 0.062 - abs(x) * 0.28, z * 1.36 })
    end end
  elseif st == "curly" or st == "perm" or st == "afro" then
    local big = if st == "afro" then 1.35 elseif f then 1 else 1.16 crown(0.986, 0.012 * big, 0.014 * big) nape(0.925, 0.016 * big)
    if not hat then for i = 0, if full then 13 else 4 do
      local a, q = i * 2.39996, sqrt((i + 0.5) / 14) add("head", "box", 0.05 * big, 0.044 * big, 0.05 * big, at(sin(a) * q * 0.088 * big, TOP + 0.02 - q * q * 0.032, cos(a) * q * 0.088 * big - 0.002) * turn(a, a * 1.7, 0.6), hair)
    end
      if full and not f then for i = 0, 10 do local a = 0.62 + i * 0.505 local k = i % 3 add("head", "box", 0.048, 0.046, 0.048, at(sin(a) * (RH + 0.008), 0.985 - k * 0.008, cos(a) * (RH + 0.008)) * turn(a, a * 1.3, 0.7), if k == 1 then light else hair).stuff = "hair" end -- (and a ring of curls round the head)
        for i = -2, 2 do add("head", "box", 0.038, 0.036, 0.03, at(i * 0.038, 1.0 + abs(i) * 0.002 - (i % 2) * 0.008, RH * 0.98 - i * i * 0.006) * turn(0.3, i * 0.4, 0.7 + i * 0.3), if i % 2 == 0 then light else hair).stuff = "hair" end end
    end
  elseif st == "bowl" then crown(0.99, 0.02, 0.024) nape(0.936, 0.022, 0.014) -- a pot over the head: one even edge just above the brows, all the way round
    if full and not hat then for i = -4, 4 do local a = i * 0.3 add("head", "box", 0.036, 0.062, 0.022, at(sin(a) * (RH + 0.007), 1.011 - (if abs(i) < 3 then 0.01 else 0) - (if i % 2 == 0 then 0.002 else 0), cos(a) * (RH + 0.007)) * turn(-0.06, a, 0), if i % 2 == 0 then hair else light).stuff = "hair" end end
  elseif st == "middle" or st == "curtain" then crown(0.992, 0.014) nape(0.915, 0.014) burns(0.925)
    if full and not hat then for _, s in { 1, -1 } do -- (three locks a side: the front one falls to the cheekbone, the next lie behind it)
      lock(0.056, 0.026, hair, { s * 0.004, TOP + 0.016, 0.062 }, { s * 0.044, TOP + 0.022, 0.096 }, { s * 0.088, 1.004, 0.084 }, { s * 0.112, 0.962, 0.056 }, { s * 0.113, 0.918, 0.036 })
      lock(0.062, 0.028, light, { s * 0.004, TOP + 0.018, 0.022 }, { s * 0.056, TOP + 0.022, 0.034 }, { s * 0.108, 1.0, 0.026 }, { s * 0.117, 0.95, 0.008 })
      lock(0.07, 0.026, hair, { s * 0.004, TOP + 0.016, -0.036 }, { s * 0.056, TOP + 0.016, -0.036 }, { s * 0.106, 0.996, -0.034 }, { s * 0.113, 0.94, -0.04 })
    end end
  elseif st == "mohawk" or st == "moha" then
    local h = hair hair = mix(hair, skin, 0.4) crown(0.986, 0.001, 0.003) nape(0.945, 0.002, 0.01) hair = h
    if not hat then for i = 0, if full then 5 else 2 do local a = if full then -0.95 + i * 0.4 else -0.8 + i * 0.8 add("head", "box", if i % 2 == 0 then 0.03 else 0.024, 0.104 - abs(a) * 0.03, if full then 0.046 else 0.08, at(0, 0.945 + (TOP - 0.945 + 0.03) * cos(a) ^ 0.5, -RH * sin(a)) * turn(-a * 0.7), if i % 2 == 0 then hair else light) end end
  elseif st == "samurai" then
    local h = hair hair = mix(hair, skin, 0.4) nape(0.94, 0.003, 0.012) hair = h crown(1.0, 0.006, 0.004) if full then back(5, 0.014, 0.036) end
    if not hat then box("head", 0, TOP + 0.014, -0.052, 0.046, 0.03, 0.046, hair) box("head", 0, TOP + 0.034, -0.056, 0.04, 0.014, 0.04, "#c0262f") box("head", 0, TOP + 0.062, -0.06, 0.062, 0.046, 0.058, hair, turn(0.25, 0.5, 0.15))
      if full then for i = -2, 2 do lock(0.02, 0.016, if i % 2 == 0 then hair else light, { i * 0.008, TOP + 0.075, -0.07 }, { i * 0.022, TOP + 0.098, -0.098 }, { i * 0.03, TOP + 0.07, -0.128 }) end end end
  elseif st == "mullet" then crown(0.984, 0.018) nape(0.92) burns(0.93) sheet(0.99, 0.026) block("head", 0, 0.852, 0.95, 0.15, 0.036, -RH - 0.004, hair) block("spine", 0, 0.775, 0.862, 0.13, 0.028, min(-RH - 0.002, -F - 0.012), hair)
    if full and not hat then back(5, 0.03, 0.036) for i = -2, 2 do box("spine", i * 0.03, 0.768 - (i % 2) * 0.014, min(-RH - 0.006, -F - 0.016), 0.022, 0.05, 0.02, if i % 2 == 0 then light else hair) end end
  elseif st == "fade" or st == "twoblock" or st == "lines" or st == "vintage" or st == "crop" then
    local h = hair hair = mix(hair, skin, 0.42) nape(0.94, 0.004, 0.013) burns(0.956) hair = h
    if st == "crop" then -- short locks side by side, no two of a height, and a broken edge over the forehead (one flat drum looked like a cap)
      hair = mix(h, skin, 0.1) crown(0.988, 0.006, 0.004) hair = h
      if not hat then
        local m = if full then 2 else 1 local w = 0.164 / (2 * m + 1)
        for i = -m, m do for j = -m, m do
          local u, v = i / m, j / m if full and abs(i) == 2 and abs(j) == 2 then continue end
          local k = (i * 7 + j * 11 + 40) % 5 local c = if k % 2 == 0 then h else mix(h, "#8a7464", 0.09)
          hair = c add("head", "box", w * 1.16, 0.03 + k * 0.0035, w * 1.2, at(u * 0.07, TOP + 0.008 + (1 - u * u * 0.5 - v * v * 0.4) * 0.011, v * 0.07) * turn(0.16 + v * 0.1, k * 0.12 - 0.2, -u * 0.16), c)
        end end hair = h
        for i = -3, 3 do local a, k = i * 0.235, (i * 5 + 21) % 3 tuft(sin(a) * (RH - 0.002), 1.013 - k * 0.0025, cos(a) * (RH - 0.002), 0.031, 0.034 + k * 0.004, 0.016, 0, a, 0) end -- (the hairline: joined to the hair above, well clear of the brows)
      end
    elseif st == "twoblock" then -- bare sides, and a heavy top that falls over the forehead in locks
      crown(1.0, 0.016, 0.012) if full and not hat then
        for i = -3, 3 do local a, k = i * 0.34, (i * 5 + 21) % 3 lock(0.044, 0.024, if k == 1 then light else hair, { sin(a) * 0.03 + i * 0.004, TOP + 0.024, 0.01 }, { sin(a) * 0.082, TOP + 0.016, cos(a) * 0.082 }, { sin(a + 0.1) * 0.116, 1.006, cos(a + 0.1) * 0.116 }, { sin(a + 0.16) * 0.117, 0.975 + k * 0.006 - (if i > 1 then 0.02 else 0), cos(a + 0.16) * 0.117 }) end
        for _, s in { 1, -1 } do lock(0.07, 0.024, hair, { s * 0.02, TOP + 0.02, -0.03 }, { s * 0.082, TOP + 0.006, -0.03 }, { s * 0.114, 0.99, -0.026 }) end
      end
    elseif st == "fade" then -- down to the skin, short on top and brushed up in front, edges as sharp as a ruler's
      faded() crown(1.008, 0.006, 0) if not hat then
        for j = 0, if full then 2 else 0 do for i = -2, 2 do local k = (i * 3 + j * 5 + 20) % 3 lock(0.036, 0.034, if k == 0 then light else hair, { i * 0.035, TOP - 0.022 + j * 0.008, 0.088 - j * 0.052 - i * i * 0.005 }, { i * 0.036, TOP + 0.036 - j * 0.009 + k * 0.006 - i * i * 0.002, 0.096 - j * 0.056 - i * i * 0.005 }) end end
      end
    elseif st == "vintage" then -- a pompadour: high in front, combed back, a hard parting shaved at one side
      crown(1.002, 0.01, 0.004) back(if full then 5 else 3, 0.056, if full then 0.038 else 0.06, 0.01)
      if full and not hat then lock(0.008, 0.02, mix(skin, "#ffffff", 0.1), { -0.083, TOP - 0.034, 0.074 }, { -0.088, TOP - 0.004, 0.03 }, { -0.086, TOP - 0.006, -0.04 }) burns(0.93) end
    else -- "lines": cropped short all over, and a flash of lightning shaved into either side and the back
      hair = mix(h, skin, 0.18) nape(0.932, 0.006, 0.01) hair = h crown(0.996, 0.01, 0.006) local cut = mix(skin, "#ffffff", 0.22)
      if full and not hat then
        for i = -3, 3 do local a = i * 0.26 tuft(sin(a) * (RH - 0.002), 1.014, cos(a) * (RH - 0.002), 0.03, 0.03, 0.014, 0, a, 0) end
        for _, s in { 1, -1 } do local x = s * (RH + 0.0035) for _, q in { { 1.006, 0.05, 0.972, 0.004 }, { 0.972, 0.004, 0.988, -0.012 }, { 0.988, -0.012, 0.946, -0.066 } } do
          local dy, dz = q[3] - q[1], q[4] - q[2] local m = (q[2] + q[4]) / 2 local r = sqrt(max(0.0001, (RH + 0.007) ^ 2 - (m + 0.008) ^ 2)) add("head", "box", 0.014, sqrt(dy * dy + dz * dz) + 0.006, 0.011, at(s * r, (q[1] + q[3]) / 2, m) * turn(0, 0, 0) * turn(math.atan2(dz, dy), 0, 0), cut) end end
      end
    end
  elseif not f then
    crown(0.984, 0.017) nape(0.926) burns(0.944)
    if (st == "side" or st == "sweep") and full and not hat then -- parted at one side, all of it swept over to the other with a wave in front
      for i = 0, 3 do local z = 0.088 - i * 0.05 local r = sqrt(max(0.001, 0.0118 - z * z)) lock(0.056, 0.03, if i % 2 == 0 then hair else light, { -r * 0.62, TOP + 0.002, z }, { -r * 0.1, TOP + 0.034 - i * 0.005, z + 0.008 }, { r * 0.66, TOP + 0.016 - i * 0.003, z }, { r * 1.03, 0.994 - (if i == 0 then 0.012 else 0), z * 0.72 }) end
    elseif st == "comma" and full and not hat then -- one long lock curls in over the forehead like a comma
      for i = 0, 2 do local z = 0.03 - i * 0.05 local r = sqrt(max(0.001, 0.0118 - z * z)) for _, s in { 1, -1 } do lock(0.056, 0.026, if (i + s) % 2 == 0 then light else hair, { -0.03, TOP + 0.018, z }, { -0.02 + s * r * 0.55, TOP + 0.02, z }, { s * r, 1.0, z }) end end
      lock(0.05, 0.026, hair, { -0.034, TOP + 0.01, 0.07 }, { 0.01, TOP + 0.018, 0.1 }, { 0.058, 1.006, 0.098 }, { 0.07, 0.976, 0.09 }, { 0.046, 0.962, 0.106 }) lock(0.04, 0.022, light, { -0.036, TOP + 0.008, 0.07 }, { -0.07, 1.012, 0.086 }, { -0.1, 0.985, 0.056 })
    else sheet(0.992, 0.028) tuft(0.03, TOP + 0.014, 0.01, 0.1, 0.02, 0.1, 0.05, 0.4, 0.05) end
  else -- girls and women: what hangs, what is tied, and what lies over the forehead
    crown(0.986, 0.015, 0.014) nape(0.915, 0.012)
    local fr = o.fringe
    if fr == "full" then sheet(0.976, 0.042) elseif fr == "see" then for i = -2, 2 do local a = i * 0.27 tuft(sin(a) * (RH + 0.002), 0.987, cos(a) * (RH + 0.002), 0.018, 0.036, 0.014, -0.06, a, -i * 0.06) end elseif fr == "side" then comb(1) elseif fr ~= "back" then part(0.93) end
    if st == "bob" then hang(0.852, D * 1.08) elseif st == "ear" then hang(0.88, D * 1.06)
    elseif st == "long" or st == "wavy" or st == "half" then
      hang(0.68)
      if st == "wavy" and full then for i = 0, 3 do for _, s in { 1, -1 } do add("spine", "box", 0.045, 0.045, 0.032, at(s * (D * 0.5 - 0.012), 0.70 + i * 0.043, -F - 0.012) * turn(0, 0, pi / 4), hair) end end end
      if st == "half" then box("head", 0, 0.99, -RH - 0.018, 0.046, 0.042, 0.036, hair, turn(0, 0, pi / 4)) box("head", 0, 0.99, -RH - 0.006, 0.05, 0.016, 0.02, str(o.band, "#1b1b1f")) end
    elseif st == "bun" or st == "topbun" then local y, z = if st == "topbun" then TOP + 0.045 else 0.962, if st == "topbun" then -0.024 else -RH - 0.026 box("head", 0, y, z, 0.062, 0.056, 0.056, hair, turn(0.2, pi / 4, 0)) if full then box("head", 0, y - (if st == "topbun" then 0.026 else 0), z + (if st == "topbun" then 0 else 0.028), 0.048, if st == "topbun" then 0.012 else 0.048, if st == "topbun" then 0.048 else 0.012, str(o.band, "#1b1b1f")) end
    elseif st == "pony" or st == "low" then
      local y = if st == "low" then 0.915 else 0.985
      box("head", 0, y, -RH - 0.016, 0.036, 0.036, 0.026, str(o.band, "#1b1b1f")) add("head", "box", 0.052, 0.075, 0.046, at(0, y - 0.022, -RH - 0.042) * turn(0.35), hair) add("head", "box", 0.044, 0.085, 0.036, at(0, y - 0.09, -RH - 0.05) * turn(-0.05), hair)
    elseif st == "twin" or st == "braids" then for _, s in { 1, -1 } do
      box("head", s * (RH + 0.008), 0.9, -0.036, 0.03, 0.022, 0.034, str(o.band, "#1b1b1f"))
      if st == "braids" and full then for i = 0, 3 do add(if i == 0 then "head" else "spine", "box", 0.034 - i * 0.002, 0.034 - i * 0.002, 0.03, at(s * (RH + 0.006 - i * 0.003), 0.868 - i * 0.034, -0.03 + i * 0.022) * turn(0, 0, pi / 4), hair) end
      else add("head", "box", 0.038, 0.11, 0.04, at(s * (RH + 0.016), 0.84, -0.036) * turn(0, 0, s * 0.16), hair) end
    end end
    if full and has(o.hairband) and type(o.hairband) == "string" then add("head", "cyl", 0.014, D + 0.026, D + 0.026, at(0, 1.01, -0.004) * turn(0.42) * UP, o.hairband) end
    if full and has(o.bow) and type(o.bow) == "string" then for _, s in { 1, -1 } do add("head", "box", 0.05, 0.036, 0.014, at(s * 0.028, 1.008, -RH - 0.026) * turn(0, 0, s * 0.3), o.bow) end box("head", 0, 1.006, -RH - 0.03, 0.016, 0.018, 0.018, o.bow) end
    if full and has(o.clip) and not hat then local s = if tonumber(o.clipSide) == -1 then -1 else 1 add("head", "box", 0.034, 0.009, 0.01, at(s * 0.058, 1.0, 0.086) * turn(0, s * 0.6, s * 0.3), str(o.clip, "#ff6fa3")) end
  end

  -- ------------------------------------------------------- worn on the head
  if has(o.cap) then
    local c = str(o.cap, "#17181c")
    drum("head", 0.988, TOP + 0.022, D + 0.02, -0.002, c) if full then drum("head", TOP + 0.016, TOP + 0.034, D - 0.03, -0.002, c) end
    box("head", 0, 0.994, RH + 0.03, 0.14, 0.012, 0.09, dim(c, 0.8), turn(0.1))
    if full and has(o.capMark) then box("head", 0, 1.02, RH + 0.008, 0.044, 0.026, 0.008, str(o.capMark, "#f4f4f4")) end
  elseif has(o.beret) then local c = str(o.beret, "#3a1f24") drum("head", 0.996, TOP + 0.01, D + 0.016, -0.002, c) add("head", "cyl", 0.026, D + 0.05, D + 0.05, at(0.014, TOP + 0.016, -0.004) * turn(0, 0, -0.16) * UP, c) if full then box("head", 0.04, 1.012, RH, 0.018, 0.02, 0.012, "#e0b84a") end
  elseif has(o.helmet) then
    local c = str(o.helmet, "#e8e8e4") drum("head", 0.984, TOP + 0.02, D + 0.036, -0.002, c) drum("head", TOP + 0.014, TOP + 0.042, D - 0.01, -0.002, c) drum("head", 0.978, 0.992, D + 0.062, 0.004, dim(c, 0.85))
  elseif has(o.fedora) then
    local c = str(o.fedora, "#17181b") drum("head", 0.99, TOP + 0.036, D + 0.01, -0.002, c) drum("head", 1.0, 1.022, D + 0.018, -0.002, str(o.hatBand, dim(c, 0.7))) add("head", "cyl", 0.01, D + 0.13, D + 0.13, at(0, 0.995, 0) * turn(0.05) * UP, c)
  elseif has(o.hoodUp) then -- the hood of a sweater over the head, open round the face
    local c = str(o.hoodUp, shirt) drum("head", 0.99, TOP + 0.016, D + 0.03, -0.006, c) drum("head", 0.852, 1.0, D + 0.026, -0.024, c)
    if full then local rim = dim(c, 1.3) for _, s in { 1, -1 } do box("head", s * (RH - 0.008), 0.925, 0.07, 0.022, 0.15, 0.03, rim) end end
  elseif has(o.hood) then local c = str(o.hood, shirt) drum("head", 0.99, TOP + 0.014, D + 0.024, -0.002, c) drum("head", 0.85, 1.0, D + 0.022, -0.02, c) block("spine", 0, 0.822, 0.866, D + 0.01, TD * 0.96, -0.004, c) end
  if full then
    if has(o.shades) or has(o.glasses) then
      local dark = has(o.shades) local c = if dark then "#0d0e11" else str(o.glasses, "#22242a")
      for _, s in { 1, -1 } do
        if dark then face(s * 0.036, 0.946, 0.062, 0.036, 0.012, c)
        else for _, q in { { 0, 0.022, 0.05, 0.0055 }, { 0, -0.022, 0.05, 0.0055 }, { 0.025, 0, 0.0055, 0.048 }, { -0.025, 0, 0.0055, 0.048 } } do face(s * 0.0355 + q[1], 0.944 + q[2], q[3], q[4], 0.012, c, 0, 0.002) end end
        box("head", s * (RH + 0.001), 0.951, 0.026, 0.006, 0.008, 0.086, c)
      end
      face(0, 0.951, 0.016, 0.0065, 0.014, c)
    end
    if has(o.mask) then drum("head", 0.866, 0.919, D + 0.008, 0.007, str(o.mask, "#e8eef2")) end
  end

  full = near
  -- ---------------------------------------------------------------- the legs
  local shoes, bare = o.shoes or "#1a1a1a", 0.86 -- (bare legs: a little less than cloth)
  for _, s in { 1, -1 } do
    local L, x = if s > 0 then "L" else "R", s * hx
    local thigh, shin = "thigh" .. L, "shin" .. L
    if skirt then if full and not has(o.long) then block(thigh, x, 0.27, 0.42, LW * bare, LD * bare, 0, skin) end
    elseif shorts then block(thigh, x, 0.335, 0.53, LW, LD, 0, o.pants) if full then block(thigh, x, 0.27, 0.345, LW * bare, LD * bare, 0, skin) end
    else block(thigh, x, 0.272, 0.53, LW, LD, 0, o.pants) end
    if has(o.rasta) then local y0, y1 = if shorts then 0.335 else 0.272, 0.494 local m = if full then 5 else 2 for i = 0, m do block(thigh, x, y0 + (y1 - y0) * i / (m + 1), y0 + (y1 - y0) * (i + 1) / (m + 1), LW + 0.004, LD + 0.004, 0, ({ "#1f8f3c", "#f6c81e", "#cf1f26" })[i % 3 + 1]) end end
    if skirt and has(o.long) then block(shin, x, 0.03, 0.12, LW * bare, LD * bare, 0, skin)
    elseif skirt or shorts then
      local top = tonumber(o.sockTop) or (if shorts or not adult then 0.135 else 0.03)
      block(shin, x, top, if full then 0.298 else 0.36, LW * bare * 0.99, LD * bare * 0.99, 0, skin) if top > 0.05 then block(shin, x, 0.03, top + 0.001, LW * bare * 1.02, LD * bare * 1.02, 0, if has(o.socks) then o.socks else skin) end
    elseif (tonumber(o.crop) or 0) > 0 then block(shin, x, o.crop, 0.296, LW * 0.985, LD * 0.985, 0, o.pants) block(shin, x, 0.034, o.crop + 0.002, LW * bare, LD * bare, 0, str(o.socks, skin))
    else block(shin, x, 0.034, 0.296, LW * 0.985, LD * 0.985, 0, o.pants) end
    block("foot" .. L, x, 0.001, 0.058, LW * 1.03, LD + 0.05, 0.024, shoes)
    if full then
      local pale = col(shoes) pale = (pale.r + pale.g + pale.b) / 3 > 0.35
      block("foot" .. L, x, 0, 0.014, LW * 1.06, LD + 0.056, 0.024, if pale then dim(shoes, 0.7) else "#3a3835")
      for i = 0, 2 do box("foot" .. L, x, 0.0585, LD / 2 + 0.004 + i * 0.013, LW * 0.5, 0.004, 0.005, if pale then dim(shoes, 0.72) else "#5a5854") end
      if not skirt and not shorts and (tonumber(o.crop) or 0) == 0 then block(shin, x, 0.034, 0.047, LW * 1.005, LD * 1.005, 0, dim(o.pants, 0.8)) elseif shorts then block(thigh, x, 0.335, 0.346, LW + 0.004, LD + 0.004, 0, dim(o.pants, 0.8)) end
    end
  end
  if skirt then
    local w, d = HW + 0.016, TD + 0.012
    block("hips", 0, 0.48, 0.606, w, d, 0, o.skirt)
    if has(o.long) then
      for _, s in { 1, -1 } do local L, x = if s > 0 then "L" else "R", s * w * 0.25 block("lap" .. L, x, 0.27, 0.5, w * 0.5, d, 0, o.skirt) block("shin" .. L, x, 0.075, 0.3, w * 0.5, d, 0, o.skirt) if full and has(o.hem) then block("shin" .. L, x, 0.08, 0.108, w * 0.5 + 0.004, d + 0.004, 0, o.hem) end end
    else
      for _, s in { 1, -1 } do
        local lap, x = if s > 0 then "lapL" else "lapR", s * w * 0.255
        if full then block(lap, x, 0.395, 0.5, w * 0.51, d * 1.05, 0, o.skirt) end block(lap, x * 1.05, 0.272, if full then 0.4 else 0.5, w * 0.55, d * 1.18, 0, o.skirt)
        if full and not adult then for i = -1, 1 do box(lap, x * 1.05 + i * w * 0.17, 0.336, d * 0.592, 0.006, 0.126, 0.005, dim(o.skirt, 0.72)) end end -- (the pleats)
      end
    end
  end

  -- ---------------------------------------------------------------- the arms
  local sx, aw = E.shoulderX(nil, o), armW(o) local ad = aw * 1.06
  local sleeves = if has(o.sleeves) then o.sleeves elseif has(o.jacket) then o.jacket elseif has(o.hoodie) then o.hoodie elseif has(o.cardi) then o.cardi elseif has(o.open) then o.open elseif has(o.denim) then o.denim elseif has(o.suit) then coat else shirt
  local longS = long or knit ~= nil or has(o.jacket) or has(o.suit) or has(o.varsity)
  local hand = if has(o.glove) then str(o.glove, "#c8202a") else skin
  -- a picture that goes all the way round an arm (its middle on the outside): a quarter on each side, the part of it at that height
  local BACK = { wings = { 0, 8, 200, 148 }, nine = { 0, 12, 200, 148 }, tigerBack = { -6, 18, 212, 168 }, naga = { -8, 0, 216, 200 }, spine = { 10, 10, 180, 190 } } -- (the part of the picture that is on the back)
  local function round4(q, name, s, y0, y1) local d = M["lib/pictures"].PICS[name] if not d or not q then return end
    q.pics = q.pics or {} local h = d[2] local function row(y) return h * (1 - math.clamp((y - 0.47) / (0.832 - 0.47), 0, 1)) end
    local w, at = d[1] / 4, { 0.375, 0.125, 0.625, 0.875 }
    for _, f in { { if s > 0 then "Right" else "Left", 1 }, { "Back", if s > 0 then 2 else 3 }, { "Front", if s > 0 then 3 else 2 }, { if s > 0 then "Left" else "Right", 4 } } do table.insert(q.pics, { name, f[1], at[f[2]] * d[1], row(y1), w, max(1, row(y0) - row(y1)) }) end
  end
  for _, s in { 1, -1 } do
    local L, x = if s > 0 then "L" else "R", s * sx
    local arm, fore = "arm" .. L, "fore" .. L
    local ink = if not full or longS then nil elseif has(o.own) and has(own["arm" .. L]) then "armL_" .. tostring(own["arm" .. L]) elseif has(o.tattoo) then "arm_all" else nil
    if nude then
      local a = block(arm, x, 0.622, 0.832, aw * 0.94, ad * 0.94, 0, skin) local b = block(fore, x, if has(o.glove) then 0.5 else 0.41, 0.656, aw * 0.88, ad * 0.88, 0, skin) if ink then round4(a, ink, s, 0.622, 0.832) round4(b, ink, s, 0.41, 0.63) end
    elseif longS then
      block(arm, x, 0.622, 0.832, aw, ad, 0, sleeves) block(fore, x, 0.48, 0.658, aw * 0.985, ad * 0.985, 0, sleeves) block(fore, x, 0.41, 0.49, aw * 0.88, ad * 0.88, 0, hand)
    else
      block(arm, x, 0.7, 0.832, aw + wide / 2, ad + wide / 2, 0, sleeves) local a = if full then block(arm, x, 0.622, 0.71, aw * 0.9, ad * 0.9, 0, skin) else nil local b = block(fore, x, if has(o.glove) then 0.5 else 0.41, if full then 0.656 else 0.71, aw * 0.88, ad * 0.88, 0, skin) if ink then round4(a, ink, s, 0.622, 0.71) round4(b, ink, s, 0.41, 0.63) end if has(o.glove) then block(fore, x, 0.408, 0.505, aw * 0.94, ad * 0.94, 0, hand) end
      if full and has(o.collar) then block(arm, x, 0.698, 0.714, aw + 0.004, ad + 0.004, 0, o.collar) end
    end
    if full and not has(o.glove) then box(fore, x - s * aw * 0.12, 0.452, ad * 0.45, aw * 0.22, 0.05, 0.022, hand, turn(-0.25)) for i = -1, 1 do box(fore, x + s * aw * 0.445, 0.428, i * ad * 0.21, 0.003, 0.036, 0.004, mix(skin, "#4a2418", 0.3)) end end -- (the thumb, and the fingers)
    if full and not nude and not longS and not has(o.collar) then block(arm, x, 0.699, 0.709, aw + wide / 2 + 0.003, ad + wide / 2 + 0.003, 0, dim(sleeves, 0.84)) end
    if full and longS then -- bands round the sleeves of a sweater
      local function round(y, h, c) block(if y > 0.64 then arm else fore, x, y, y + h, aw + 0.004, ad + 0.004, 0, c) end
      if has(o.sport) then round(0.73, 0.03, o.sport[1]) round(0.714, 0.009, o.sport[2] or o.sport[1]) end
      if has(o.track) then box(arm, x + s * (aw / 2 + 0.001), 0.727, 0, 0.004, 0.2, 0.014, o.track) box(fore, x + s * (aw / 2 + 0.001), 0.56, 0, 0.004, 0.14, 0.014, o.track) end
      if has(o.stripes) then for _, y in { 0.522, 0.58, 0.676, 0.734, 0.79 } do round(y, 0.028, o.stripes) end end
    end
    if has(o.glove) then block(fore, x, 0.402, 0.47, aw * 1.16, ad * 1.2, 0.004, hand) end
    if full and s > 0 and has(o.watch) then block(fore, x, 0.505, 0.522, aw * (if longS then 1.03 else 0.94), ad * (if longS then 1.03 else 0.94), 0, str(o.watch, "#15161a")) end
    if s < 0 and has(o.stick) then add(fore, "cyl", 0.42, 0.014, 0.014, at(x, 0.434, 0.18) * CF.Angles(0, pi / 2, 0), "#a9783f") end
  end

  -- ------------------------------------------------ on the chest, round the neck
  local wideK = TW / 0.2 -- (what is sewn on spreads with the chest)
  if has(o.race) then box("spine", 0, 0.755, F + 0.001, TW * 0.92, 0.026, 0.004, str(o.race, "#d8202a")) end
  if has(o.stripes) then for _, q in { 0.617, 0.669, 0.721, 0.773 } do block("spine", 0, q, q + 0.026, TW + 0.004, TD + 0.004, if q < 0.75 then paunch / 2 else 0, o.stripes) end end
  if has(o.vest) then local c = str(o.vest, "#2a2d2a") block("spine", 0, 0.62, 0.815, TW + 0.008, TD + 0.02 + paunch, paunch / 2, c) if full then for i = -1, 1 do box("spine", i * TW * 0.28, 0.668, F + 0.02 + paunch, TW * 0.22, 0.05, 0.02, dim(c, 0.8)) end end end
  if has(o.cape) then -- a cloak over the shoulders, open in front; the lining inside
    local c = str(o.cape, "#7a2430") block("spine", 0, 0.3, 0.836, TW + aw * 1.5, 0.014, -F - 0.024, c) block("spine", 0, 0.3, 0.314, TW + aw * 1.5 + 0.002, 0.016, -F - 0.024, "#c79a3c") block("spine", 0, 0.826, 0.862, TW * 0.72, TD + 0.05, -0.006, c)
    if full then for _, s in { 1, -1 } do box("spine", s * (TW / 2 + aw * 0.72), 0.57, -F * 0.5, 0.012, 0.52, TD * 0.5, c) end box("spine", 0, 0.836, F + 0.024, 0.03, 0.03, 0.01, "#c79a3c", turn(0, 0, pi / 4)) end
  end
  if has(o.robe) then for _, s in { 1, -1 } do add("spine", "box", 0.13, 0.27, 0.009, at(0.03, 0.715, s * F) * turn(0, 0, -0.42), str(o.robe, "#d9801a")) end end
  if has(o.wrap) then -- ผ้าขาวม้า round the waist, its knot in front, both ends hanging down
    local w, d = max(TW, HW) + 0.016, TD + 0.016 + paunch block("hips", 0, 0.562, 0.612, w, d, paunch / 2, "#c4474a")
    if full then block("hips", 0, 0.574, 0.581, w + 0.002, d + 0.002, paunch / 2, "#f1e9dc") block("hips", 0, 0.594, 0.6, w + 0.002, d + 0.002, paunch / 2, "#2f3f7c") local z = F + 0.014 + paunch box("hips", 0.03, 0.588, z, 0.045, 0.034, 0.02, "#a5383c") for i, q in { { 0.016, 0.505 }, { 0.055, 0.49 } } do box("hips", q[1], q[2], z - 0.002 + i * 0.002, 0.036, 0.15, 0.006, if i == 1 then "#c4474a" else "#b23f44") box("hips", q[1], q[2] - 0.05, z + i * 0.002, 0.037, 0.008, 0.006, "#f1e9dc") end end
  end
  if has(o.apron) then local c = str(o.apron, "#f4f4f0") box("spine", 0, 0.69, front(0.7) + 0.003, TW * 0.8, 0.17, 0.006, c) box("hips", 0, 0.52, F + 0.012 + paunch, TW * 0.92, 0.2, 0.006, c) end -- (from afar too: it is how one is known)
  if full and type(o.art) == "table" then chest.pics = {} local name, r1 = "print_" .. tostring(o.art[1]), 0.236 -- (the block's height: how large a picture on it is)
    local function on(face, y, size) local d = M["lib/pictures"].PICS[name] if d then table.insert(chest.pics, { name, face, 0, 0, d[1], d[2], 0.5, (0.834 - y) / r1, size * H * 1.35 }) end end
    on("Back", tonumber(o.art[2]) or 0.717, tonumber(o.art[3]) or 0.12) if tonumber(o.art[5]) then on("Front", o.art[4], o.art[5]) end
  end
  if full and has(o.own) then
    if nude and has(own.chest) then chest.pics = chest.pics or {} local w = E.onChest("chest_" .. own.chest, TW, if paunch > 0.004 then 0.755 else 0.716) if w then table.insert(chest.pics, w) end end
    if nude and has(own.back) then chest.pics = chest.pics or {} local v = BACK[own.back] or BACK.naga table.insert(chest.pics, { "back_" .. own.back, "Front", v[1], v[2], v[3], v[4] }) end
    if has(own.neck) then neck.pics = {} for _, q in { { "Back", 60 }, { "Right", 100 }, { "Left", 20 }, { "Front", 140 } } do table.insert(neck.pics, { "neck_" .. own.neck, q[1], q[2], 4, 40, 36 }) end end
  end
  if full then
    if nude then -- plain and sporty: a line under the chest, one down the middle and two across the belly, a shadow's worth (with a tattoo too)
      local c = dim(skin, 0.8)
      for _, q in { 1, -1 } do box("spine", q * TW * 0.225, 0.711, F, TW * 0.35, 0.006, 0.003, c) box("spine", q * TW * 0.4, 0.717, F, 0.006, 0.014, 0.003, c)
        for i, y in { 0.679, 0.647 } do box("spine", q * TW * 0.13, y, F, TW * (if i == 1 then 0.2 else 0.18), 0.005, 0.003, c) end end
      box("spine", 0, 0.662, F, 0.006, 0.093, 0.003, c)
    elseif not tee and not has(o.hood) and not has(o.hoodUp) then -- a collar: two points in front, and the skin between them
      local c = if has(o.collar) then o.collar elseif has(o.suit) then "#f7f7f4" else dim(shirt, 0.94)
      block("spine", 0, 0.828, 0.846, 0.112, 0.108, 0, c)
      for _, s in { 1, -1 } do add("spine", "box", 0.05, 0.03, 0.008, at(s * 0.032, 0.818, F + 0.001) * turn(0, 0, -s * 0.5), c) end
      if not has(o.tie) and not has(o.scarf) then add("spine", "box", 0.028, 0.028, 0.004, at(0, 0.824, F + 0.0005) * turn(0, 0, pi / 4), if has(o.under) then o.under else skin) end
    else block("spine", 0, 0.829, 0.842, 0.108, 0.104, 0, dim(coat, 0.82)) end
    if (style == "short" or polo or long) and not nude and not has(o.suit) and not knit and not has(o.jacket) then
      if polo then box("spine", 0, 0.785, F, 0.016, 0.06, 0.004, dim(shirt, 0.82)) elseif paunch < 0.004 then box("spine", 0, 0.71, F, 0.014, 0.206, 0.004, dim(shirt, 0.86)) end
      if not f and not has(o.crest) then box("spine", TW * 0.25, 0.752, F, TW * 0.2, 0.042, 0.005, dim(shirt, 0.92)) end
    end
    if has(o.emb) and not nude and not has(o.jacket) and type(o.art) ~= "table" then box("spine", TW * 0.25, 0.783, F + 0.001, TW * 0.17, 0.007, 0.005, o.emb) end
    if has(o.badge) then box("spine", TW * 0.27, 0.766, F + 0.001, 0.03, 0.03, 0.006, str(o.badge, "#f2c230"), turn(0, 0, pi / 4)) end
    if has(o.crest) then box("spine", TW * 0.25, 0.755, F + 0.001, 0.034, 0.036, 0.005, "#1338a8") box("spine", TW * 0.25, 0.755, F + 0.003, 0.018, 0.018, 0.005, "#f2ea2a", turn(0, 0, pi / 4)) end
    if has(o.tie) or has(o.suit) then local c = if has(o.suit) then str(o.tieColor, "#8c1d2f") else str(o.tie, "#1f2f6b") box("spine", 0, 0.82, F + 0.005, 0.028, 0.024, 0.012, dim(c, 0.85)) box("spine", 0, 0.74, front(0.74) + 0.003, 0.034, 0.14, 0.006, c) end
    if has(o.scarf) then local c = str(o.scarf, "#b52a2a") block("spine", 0, 0.826, 0.85, 0.13, 0.126, 0, c) for _, s in { 1, -1 } do add("spine", "box", 0.034, 0.09, 0.009, at(s * 0.02, 0.785, F + 0.003) * turn(0, 0, s * 0.24), c) end end
    if has(o.suit) then for _, s in { 1, -1 } do add("spine", "box", 0.04, 0.15, 0.007, at(s * 0.05, 0.766, F + 0.001) * turn(0, 0, -s * 0.2), dim(coat, 0.75)) end box("spine", 0, 0.775, F, 0.075, 0.12, 0.004, "#f7f7f4") end
    if has(o.jacket) then box("spine", 0, 0.715, front(0.715) + 0.001, 0.01, 0.22, 0.005, dim(o.jacket, 0.5)) block("spine", 0, 0.828, 0.862, 0.13, 0.126, -0.002, dim(o.jacket, 0.82)) end
    if has(o.open) or has(o.cardi) then box("spine", 0, 0.715, front(0.715), 0.09 * wideK, 0.236, 0.004, "#f4f5f2") end
    if has(o.hoodie) then block("spine", 0, 0.8, 0.858, 0.17, 0.05, -F - 0.012, dim(o.hoodie, 0.9)) for _, s in { 1, -1 } do box("spine", s * 0.022, 0.785, F + 0.002, 0.006, 0.055, 0.005, "#f4f5f2") end box("spine", 0, 0.645, front(0.645) + 0.001, TW * 0.6, 0.05, 0.006, dim(o.hoodie, 0.9)) end
    if has(o.sport) then for _, side in { 1, -1 } do for _, s in { 1, -1 } do for _, q in { { 0.735, 0.034, o.sport[1] }, { 0.705, 0.011, o.sport[2] or o.sport[1] } } do add("spine", "box", TW * 0.55, q[2], 0.005, at(s * TW * 0.23, q[1], side * F) * turn(0, 0, s * 0.4), q[3]) end end end end
    if has(o.track) then box("spine", 0, 0.7, F + 0.001, 0.008, 0.25, 0.005, "#c4c9ce") for _, side in { 1, -1 } do for _, s in { 1, -1 } do add("spine", "box", TW * 0.36, 0.009, 0.005, at(s * TW * 0.3, 0.782, side * F) * turn(0, 0, s * 0.42), o.track) end end block("spine", 0, 0.83, 0.866, 0.118, 0.114, 0, shirt) block("spine", 0, 0.862, 0.869, 0.121, 0.117, 0, o.track) end
    if type(o.candy) == "table" then local q = 0 for _, side in { 1, -1 } do for j = 0, 4 do for i = 0, 4 - j % 2 do local y = 0.618 + j * 0.04 local c = o.candy[(q * 7 + j * 3) % #o.candy + 1] q += 1 add("spine", "cyl", 0.005, 0.026, 0.026, at((i - (4 - j % 2) / 2) * 0.052 * wideK, y, if side > 0 then front(y) else -F) * turn(0, pi / 2, 0), c) end end end end
    if has(o.beads) then for i = 0, 10 do local t = i / 5 - 1 local y = 0.735 + 0.085 * abs(t) ^ 1.7 box("spine", t * 0.05, y, F + 0.004, 0.014, 0.014, 0.012, o.beads) end end
    if has(o.varsity) then local c = str(o.varsity, "#f4f5f2") box("spine", 0, 0.715, F, 0.014, 0.23, 0.005, c) block("hips", 0, 0.528, 0.542, max(TW, HW) + 0.008, TD + 0.008, 0, c) end
    if has(o.denim) then
      box("spine", 0, 0.715, F, 0.026, 0.236, 0.005, dim(o.denim, 0.86))
      for _, y in { 0.795, 0.735, 0.675, 0.615 } do box("spine", 0, y, F + 0.003, 0.011, 0.011, 0.005, "#d9a35f") end
      for _, s in { 1, -1 } do box("spine", s * TW * 0.27, 0.752, F, TW * 0.24, 0.036, 0.006, dim(o.denim, 0.84)) box("spine", s * TW * 0.27, 0.734, F + 0.001, TW * 0.24, 0.004, 0.006, "#c98f4e") end
    end
    if type(o.print) == "table" or R.T(o.print) and type(o.print) ~= "string" then local list = o.print for k = 0, 6 do local c = list[k % #list + 1] if type(c) == "string" then box("spine", (((k * 0.61) % 1) - 0.5) * TW * 0.8, 0.625 + ((k * 0.29) % 1) * 0.17, front(0.7), 0.02, 0.02, 0.004, c, turn(0, 0, pi / 4)) end end end
    if has(o.sash) then local c = str(o.sash, "#e0b84a") for _, s in { 1, -1 } do add("spine", "box", 0.075, 0.26, 0.007, at(0, 0.715, s * F) * turn(0, 0, -0.5), c) add("spine", "box", 0.01, 0.26, 0.009, at(0.036, 0.7, s * F) * turn(0, 0, -0.5), "#e0b84a") end end
    if has(o.catSuit) then box("spine", 0, 0.69, front(0.69), TW * 0.6, 0.13, 0.005, str(o.catSuit, "#f7f7f4")) end
    if has(o.amulet) then for _, s in { 1, -1 } do add("spine", "box", 0.006, 0.08, 0.005, at(s * 0.022, 0.795, F + 0.002) * turn(0, 0, -s * 0.5), "#e6bd4c") end box("spine", 0, 0.753, F + 0.004, 0.024, 0.028, 0.008, "#e6bd4c") end
    if has(o.whistle) then for _, s in { 1, -1 } do add("spine", "box", 0.005, 0.085, 0.005, at(s * 0.02, 0.792, F + 0.002) * turn(0, 0, -s * 0.42), "#c8202a") end box("spine", 0, 0.75, F + 0.006, 0.026, 0.018, 0.018, "#d5dae0") end
    if has(o.packStraps) or has(o.strap) then for _, s in (if has(o.packStraps) then { 1, -1 } else { 1 }) do local c = str(o.packStraps, str(o.strap, "#17181c")) box("spine", s * TW * 0.33, 0.735, F + 0.001, 0.032, 0.2, 0.007, c) box("spine", s * TW * 0.33, 0.836, 0, 0.032, 0.008, TD + 0.006, c) end end
    if soil > 0 then for i, q in { { -0.045, 0.7 }, { 0.03, 0.655 }, { 0.058, 0.725 }, { -0.02, 0.775 } } do box("spine", q[1] * wideK, q[2], front(q[2]), 0.044 - i * 0.004, 0.036, 0.004, mix(shirt, "#7a5426", 0.7), turn(0, 0, i * 0.7)) end end
  end
  local g = THREE.geo({}) g.bones = bones g.parts = n g.full = full
  return g
end
end
