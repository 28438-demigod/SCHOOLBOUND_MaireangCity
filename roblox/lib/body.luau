--!nocheck
-- What people look like in Roblox: the same proportions, clothes and hair as src/entities/body.js, but built of
-- drums, balls and boxes that become Parts. Every shape belongs to one bone and is given in metres where it is
-- on a body standing straight. `full` false: the light body for people far away.
return function(R, M, W)
local E = M["entities/body"]
local THREE, util = M["lib/three"], M["core/util"]
local CF, V3, pi = W.CFrame, W.Vector3, math.pi
local J = E.JOINT
local prim, Col = THREE.prim, THREE.Color
local max, min, abs, sin, cos = math.max, math.min, math.abs, math.sin, math.cos
E.SKIN = M["lib/face"].SKIN
function E.bodyMaterial() return THREE.MeshStandardMaterial.new({ roughness = 0.85 }) end

local UP = CF.Angles(0, 0, pi / 2) -- (a cylinder's length runs along its x)
local colours = {}
local function col(c) local k = colours[c] if not k then k = Col.new(c) colours[c] = k end return k end
local function dim(c, k) return "#" .. Col.new(c):multiplyScalar(k):getHexString() end
local function mix(a, b, t) return "#" .. Col.new(a):lerp(Col.new(b), t):getHexString() end
local function has(v) return v ~= nil and v ~= false and v ~= 0 and v ~= "" end

function E.buildBody(_, o, full)
  if full == nil then full = true end
  local H, f, B, adult = o.height, has(o.female), o.build or 1, has(o.adult)
  local bw, bd, belly, slim = B ^ 0.95, B ^ 0.8, tonumber(o.belly) or 0, tonumber(o.slim) or 1
  local wide = tonumber(o.shoulders) or 1
  local soil = tonumber(o.soil) or 0
  local shirt = if soil > 0 then mix(o.shirt, "#b08a4e", 0.42 * soil) else o.shirt
  local skin, style = o.skin, o.shirtStyle
  local long, tee, polo = style == "long" or has(o.longSleeve), style == "tee", style == "polo"
  local bones, n = {}, 0
  local function add(bone, k, sx, sy, sz, c, colour)
    local l = bones[bone] if not l then l = {} bones[bone] = l end
    local p = c.Position n += 1
    local q = prim(k, max(sx, 0.002) * H, max(sy, 0.002) * H, max(sz, 0.002) * H, CF.new(p.X * H, p.Y * H, p.Z * H) * c.Rotation, col(colour))
    table.insert(l, q) return q
  end
  local function at(x, y, z) return CF.new(x, y, z or 0) end
  -- a drum standing up, as wide as `w` and as deep as `d`: a box with a round post at either end
  local function drum(bone, x, y0, y1, w, d, z, colour, tilt)
    local h, c = y1 - y0, at(x, (y0 + y1) / 2, z or 0) if tilt then c *= CF.Angles(tilt, 0, 0) end
    if w - d < 0.012 then add(bone, "cyl", h, (w + d) / 2, (w + d) / 2, c * UP, colour) return end
    add(bone, "box", w - d, h, d, c, colour)
    for _, s in { -1, 1 } do add(bone, "cyl", h, d, d, c * at(s * (w - d) / 2, 0) * UP, colour) end
  end
  local function limb(bone, x, y0, y1, r, z, colour) add(bone, "cyl", y1 - y0, r * 2, r * 2, at(x, (y0 + y1) / 2, z or 0) * UP, colour) end
  local function ball(bone, x, y, z, sx, sy, sz, colour) return add(bone, "ball", sx, sy, sz, at(x, y, z), colour) end
  local function box(bone, x, y, z, sx, sy, sz, colour, r) return add(bone, "box", sx, sy, sz, if r then at(x, y, z) * r else at(x, y, z), colour) end

  -- ---------------------------------------------------------------- the trunk
  local knit = if has(o.hoodie) then o.hoodie elseif has(o.cardi) then o.cardi elseif has(o.open) then o.open elseif has(o.denim) then o.denim elseif has(o.varsity) or has(o.sport) or has(o.stripes) then shirt else nil
  local untuck = tee or knit ~= nil or (not has(o.belt) and not has(o.skirt) and not long)
  local coat = if has(o.jacket) then o.jacket elseif has(o.suit) then (if type(o.suit) == "string" then o.suit else shirt) else shirt
  local chestW, chestD = (if f then 0.178 else 0.206) * bw * wide, (if f then 0.105 else 0.115) * bd
  local waistW, waistD = (if f then 0.152 else 0.170) * bw * (0.6 + 0.4 * (tonumber(o.waist) or 1)) + belly * 0.024, (if f then 0.098 else 0.104) * bd + belly * 0.034
  local hipW, hipD = (if f then 0.190 else 0.184) * bw * (0.5 + 0.5 * (tonumber(o.hips) or 1)) + belly * 0.012, 0.122 * bd + belly * 0.012
  local puff = if has(o.jacket) then 0.014 elseif knit then 0.008 else 0
  local lower = if has(o.skirt) then o.skirt else o.pants
  if full then
    drum("hips", 0, 0.505, if untuck then 0.56 else 0.6, hipW, hipD, -0.004, lower)
    drum("spine", 0, 0.6, 0.665, waistW + 0.006 + puff, waistD + puff, belly * 0.014, coat)
    drum("spine", 0, 0.66, 0.74, (waistW + chestW) / 2 + 0.004 + puff, (waistD + chestD) / 2 + 0.004 + puff, belly * 0.007, coat)
    drum("spine", 0, 0.735, 0.8, chestW + puff, chestD + puff, 0, coat) drum("spine", 0, 0.798, 0.818, chestW * 0.9 + puff, chestD * 0.95 + puff, -0.002, coat)
    drum("spine", 0, 0.805, 0.836, chestW * 0.74, chestD * 0.86, -0.004, coat)
    if untuck then drum("hips", 0, 0.528, 0.606, max(hipW, waistW) + 0.012 + puff, max(hipD, waistD) + 0.01 + puff, belly * 0.008, coat) elseif has(o.belt) and not has(o.skirt) then
      drum("hips", 0, 0.588, 0.61, max(waistW, hipW * 0.95) + 0.006, max(waistD, hipD * 0.93) + 0.006, belly * 0.012, o.belt) box("hips", 0, 0.599, max(waistD, hipD * 0.93) / 2 + 0.005 + belly * 0.012, 0.026, 0.017, 0.004, "#c9b26a")
    end
    if belly > 1.2 then ball("spine", 0, 0.655, belly * 0.013, waistW + 0.014 + puff, 0.2, waistD + 0.016 + puff, coat) end
  else
    drum("hips", 0, 0.505, 0.6, hipW, hipD, 0, if untuck then coat else lower)
    drum("spine", 0, 0.598, 0.83, (waistW + chestW) / 2 + 0.006 + puff, (waistD + chestD) / 2 + puff, belly * 0.008, coat)
  end
  local front = function(y) local k = util.clamp(nil, (y - 0.63) / 0.12, 0, 1) return (waistD * (1 - k) + chestD * k) / 2 + puff / 2 + belly * 0.014 * (1 - k) + 0.0035 end
  limb("spine", 0, 0.82, 0.885, (if f then 0.0235 else 0.0305) * math.sqrt(B), 0, skin)

  -- ---------------------------------------------------------------- the head
  local HC = J.headC
  local hd, hw, hh = 0.112, if f then 0.092 else 0.096, 0.134
  ball("head", 0, HC, 0.001, hw, hh, hd, skin)
  ball("head", 0, HC - 0.032, 0.008, hw * 0.8, 0.066, hd * 0.8, skin) -- (the jaw)
  if full then
    local eyeX, eyeY, z = 0.0195, HC + 0.001, 0.0505
    for _, s in { 1, -1 } do
      ball("head", s * hw * 0.485, HC - 0.004, 0, 0.012, 0.034, 0.02, skin)
      if not has(o.shades) then
        ball("head", s * eyeX, eyeY, z - 0.0005, 0.0185, 0.0125, 0.008, "#fbfaf6")
        ball("head", s * eyeX, eyeY, z + 0.0028, 0.0095, 0.0112, 0.005, "#1c1410")
        ball("head", s * eyeX + 0.0018, eyeY + 0.0024, z + 0.005, 0.003, 0.003, 0.002, "#ffffff")
        if f then box("head", s * eyeX, eyeY + 0.0062, z + 0.0012, 0.0205, 0.0022, 0.005, "#17110e", CF.Angles(0, s * 0.25, s * 0.08)) end
      end
      box("head", s * eyeX, eyeY + 0.0172, z + 0.0008, 0.0215, if f then 0.0028 else 0.0042, 0.005, dim(o.hair or "#141414", 0.9), CF.Angles(0, s * 0.3, -s * (if o.brows == "angry" then -0.3 else 0.08)))
    end
    ball("head", 0, HC - 0.0135, 0.0555, 0.0135, 0.0165, 0.0165, mix(skin, "#8a3f2a", 0.07))
    if not has(o.mask) then box("head", 0, HC - 0.0315, 0.0535, if f then 0.0205 else 0.0235, 0.0042, 0.0045, if f then mix(skin, "#c2434a", 0.55) else mix(skin, "#7a3428", 0.5)) end
    if has(o.spots) then for i, q in { { -0.03, -0.014 }, { 0.031, -0.018 }, { -0.024, -0.026 }, { 0.026, -0.007 }, { 0.012, 0.03 }, { -0.014, 0.034 } } do ball("head", q[1], HC + q[2], 0.0505 - abs(q[1]) * 0.42, 0.0042, 0.0042, 0.0026, mix(skin, "#b0382c", 0.45)) end end
    if has(o.beard) then ball("head", 0, HC - 0.046, 0.024, hw * 0.62, 0.032, 0.06, mix(o.hair or "#141414", skin, 0.25)) end
  end

  -- ---------------------------------------------------------------- the hair
  local st, hair = o.hairStyle or "short", o.hair or "#141414"
  if (tonumber(o.grey) or 0) > 0 then hair = mix(hair, "#b9b5af", 0.55 * tonumber(o.grey)) end
  local covered = has(o.helmet) or has(o.hood)
  local hat = has(o.cap) or has(o.beret)
  -- the shell over the skull: how thick on the sides, on top, and how far down behind
  local function shell(side, top, back, fore)
    ball("head", 0, HC + 0.0135 + top * 0.25, -0.0075, hw + side * 2, hh * 0.86 + (if hat then 0 else top), hd - 0.006 + side, hair)
    if back then ball("head", 0, HC - back * 0.5 + 0.008, -0.019, hw * 0.96 + side, 0.05 + back, hd * 0.74, hair) end
    if fore and not hat and full then ball("head", 0, HC + 0.048, 0.024, hw * 0.88 + side, 0.034 + top, 0.062, hair) end
  end
  local function lock(x, y, z, len, w, rx, rz) if full and not (hat and y > HC + 0.012) then add("head", "ball", w, len, w * 0.7, at(x, y, z) * CF.Angles(rx or 0, 0, rz or 0), hair) end end
  local function fringe(k, y, w, len, span) if full and not hat then for i = 1, k do local t = if k > 1 then (i - 1) / (k - 1) * 2 - 1 else 0 lock(t * span, y - abs(t) * 0.004, 0.0505 - t * t * 0.017, len, w, -0.12, -t * 0.3) end end end
  local function hanging(len, w, d, z) -- long hair at the back, moving with the shoulders below the neck
    local low = HC - len ball("head", 0, HC - 0.012, -0.018, hw + 0.026, 0.115, hd * 0.86, hair)
    if len > 0.06 then drum(if len > 0.1 then "spine" else "head", 0, low, HC - 0.02, w or hw * 0.98, d or 0.03, z or -0.046, hair) end
    if full then for _, s in { 1, -1 } do add("head", "ball", 0.02, min(len, 0.13), 0.04, at(s * (hw / 2 + 0.003), HC - min(len, 0.13) * 0.4, -0.006), hair) end end
  end
  if covered then
    if f then hanging(0.07) end
  elseif st == "bald" then if full then for _, s in { 1, -1 } do ball("head", s * hw * 0.46, HC + 0.006, -0.022, 0.012, 0.03, 0.05, hair) end end
  elseif st == "shaved" or st == "thin" or st == "crew" then shell(0.0012, if st == "crew" then 0.004 else 0, 0.004)
  elseif st == "spiky" or st == "up" then
    shell(0.003, 0.006, 0.008, true)
    if full and not hat then for i = 0, 10 do local a, q = i * 2.39996, math.sqrt((i + 0.4) / 11) local x, z = sin(a) * q * 0.04, cos(a) * q * 0.042 add("head", "ball", 0.02, if st == "up" then 0.05 else 0.038, 0.02, at(x, HC + 0.076 - q * q * 0.018, z) * CF.Angles(z * 7, 0, -x * 8), hair) end end
  elseif st == "curly" or st == "perm" or st == "afro" then
    shell(0.005, 0.008, 0.012, true)
    if not hat then for i = 0, if full then 14 else 4 do local q = math.sqrt((i + 0.4) / 15) local a = i * 2.39996 ball("head", sin(a) * q * 0.05, HC + 0.074 - q * q * 0.05, cos(a) * q * 0.052 - 0.002, 0.03, 0.028, 0.03, hair) end end
  elseif st == "bowl" then shell(0.007, 0.01, 0.014, true) fringe(6, HC + 0.034, 0.022, 0.036, 0.036)
  elseif st == "middle" then shell(0.006, 0.01, 0.012, true) for _, s in { 1, -1 } do lock(s * 0.024, HC + 0.04, 0.044, 0.046, 0.03, -0.3, s * 0.75) end
  elseif st == "mohawk" or st == "moha" then shell(0.0012, 0, 0.004) if full and not hat then for i = 0, 5 do local a = -0.9 + i * 0.36 add("head", "ball", 0.018, 0.05, 0.03, at(0, HC + 0.066 * cos(a), -0.062 * sin(a)) * CF.Angles(-a, 0, 0), hair) end end
  elseif st == "samurai" then shell(0.003, 0.006, 0.004, true) ball("head", 0, HC + 0.074, -0.034, 0.034, 0.034, 0.034, hair)
  elseif st == "mullet" then shell(0.004, 0.009, 0.014, true) fringe(5, HC + 0.042, 0.02, 0.03, 0.03) drum("head", 0, HC - 0.075, HC - 0.02, 0.07, 0.022, -0.044, hair)
  elseif st == "fade" or st == "twoblock" or st == "lines" or st == "vintage" then shell(0.001, 0.012, nil, true) fringe(if st == "vintage" then 0 else 5, HC + 0.045, 0.021, 0.028, 0.03)
  elseif not f then shell(0.004, 0.009, 0.01, true) if st == "sweep" or st == "side" then for i = 0, 2 do lock(-0.02 + i * 0.022, HC + 0.05 - i * 0.004, 0.044 - i * 0.004, 0.05, 0.026, -0.2, 1.1) end else fringe(5, HC + 0.044, 0.02, 0.026, 0.031) end
  else -- girls and women: what hangs, what is tied, and what lies over the forehead
    shell(0.005, 0.009, 0.014, true)
    local fr = o.fringe
    if fr == "full" or fr == "see" then fringe(if fr == "see" then 4 else 7, HC + 0.031, 0.018, 0.038, 0.035) elseif fr == "side" then for i = 0, 2 do lock(-0.014 + i * 0.02, HC + 0.043 - i * 0.006, 0.047 - i * 0.004, 0.052, 0.024, -0.2, 0.95) end
    elseif fr ~= "back" then for _, s in { 1, -1 } do lock(s * 0.026, HC + 0.036, 0.042, 0.05, 0.022, -0.25, s * 0.6) end end
    if st == "bob" or st == "ear" then hanging(if st == "ear" then 0.045 else 0.072, hw * 1.04, 0.05, -0.03)
    elseif st == "long" or st == "wavy" or st == "half" then hanging(if st == "wavy" then 0.18 else 0.2, hw * 0.98, 0.03) if st == "half" then ball("head", 0, HC + 0.03, -0.062, 0.03, 0.03, 0.02, hair) end
    elseif st == "bun" or st == "topbun" then ball("head", 0, if st == "topbun" then HC + 0.078 else HC + 0.012, if st == "topbun" then -0.02 else -0.074, 0.05, 0.046, 0.044, hair)
    elseif st == "pony" or st == "low" then
      local y = if st == "low" then HC - 0.03 else HC + 0.03
      ball("head", 0, y, -0.062, 0.026, 0.026, 0.022, if has(o.band) then o.band else "#1b1b1f") add("head", "ball", 0.036, 0.13, 0.034, at(0, y - 0.062, -0.077) * CF.Angles(0.14, 0, 0), hair)
    elseif st == "twin" or st == "braids" then for _, s in { 1, -1 } do
      ball("head", s * 0.045, HC - 0.032, -0.03, 0.022, 0.022, 0.022, if has(o.band) then o.band else "#1b1b1f")
      if st == "braids" and full then for i = 0, 3 do ball("spine", s * (0.05 + i * 0.002), HC - 0.056 - i * 0.026, -0.022 + i * 0.006, 0.027 - i * 0.002, 0.032, 0.026 - i * 0.002, hair) end else add("head", "ball", 0.03, 0.11, 0.03, at(s * 0.052, HC - 0.085, -0.026), hair) end
    end end
    if full and has(o.hairband) and type(o.hairband) == "string" then add("head", "cyl", 0.008, hw + 0.03, hw + 0.03, at(0, HC + 0.024, 0.006) * CF.Angles(0.35, 0, 0) * CF.Angles(pi / 2, 0, 0) * CF.Angles(0, pi / 2, 0), o.hairband) end
    if full and has(o.bow) and type(o.bow) == "string" then for _, s in { 1, -1 } do add("head", "ball", 0.03, 0.02, 0.01, at(s * 0.014, HC + 0.045, -0.066) * CF.Angles(0, 0, s * 0.35), o.bow) end ball("head", 0, HC + 0.045, -0.068, 0.011, 0.011, 0.011, o.bow) end
  end

  -- ------------------------------------------------------- worn on the head
  if has(o.cap) then
    local c = if type(o.cap) == "string" then o.cap else "#17181c"
    ball("head", 0, HC + 0.03, -0.004, hw + 0.016, 0.094, hd + 0.012, c)
    if full then add("head", "cyl", 0.006, 0.084, 0.082, at(0, HC + 0.032, 0.052) * CF.Angles(0.12, 0, 0) * UP, dim(c, 0.85)) end
  elseif has(o.beret) then ball("head", 0.01, HC + 0.05, -0.004, hw + 0.03, 0.05, hd + 0.022, if type(o.beret) == "string" then o.beret else "#3a1f24")
  elseif has(o.helmet) then
    local c = if type(o.helmet) == "string" then o.helmet else "#e8e8e4" ball("head", 0, HC + 0.034, -0.006, hw + 0.036, 0.1, hd + 0.034, c) add("head", "cyl", 0.008, hw + 0.044, hd + 0.044, at(0, HC + 0.022, -0.004) * CF.Angles(0.06, 0, 0) * UP, dim(c, 0.85))
  elseif has(o.hood) then ball("head", 0, HC + 0.004, -0.009, hw + 0.03, hh + 0.022, hd + 0.006, if type(o.hood) == "string" then o.hood else shirt) end
  if full then
    if has(o.shades) or has(o.glasses) then
      local dark = has(o.shades) local c = if dark then "#0d0e11" elseif type(o.glasses) == "string" then o.glasses else "#22242a"
      for _, s in { 1, -1 } do
        if dark then box("head", s * 0.0205, HC + 0.001, 0.0565, 0.034, 0.021, 0.005, c)
        else for _, q in { { 0, 0.0095, 0.03, 0.0022 }, { 0, -0.0095, 0.03, 0.0022 }, { 0.0145, 0, 0.0022, 0.02 }, { -0.0145, 0, 0.0022, 0.02 } } do box("head", s * 0.0205 + q[1], HC + 0.001 + q[2], 0.0575, q[3], q[4], 0.003, c) end end
        box("head", s * (hw / 2 + 0.002), HC + 0.005, 0.028, 0.0025, 0.004, 0.058, c)
      end
      box("head", 0, HC + 0.004, 0.058, 0.01, 0.0028, 0.003, c)
    end
    if has(o.mask) then ball("head", 0, HC - 0.026, 0.026, hw * 0.84, 0.05, 0.075, if type(o.mask) == "string" then o.mask else "#e8eef2") end
  end

  -- ---------------------------------------------------------------- the legs
  local skirt, shorts = has(o.skirt), o.pantsStyle == "shorts" and not has(o.skirt)
  local hx = J.hx * min(1.12, bw) * (if f then 1.02 else 1)
  local tw = (if f then 0.95 else 1) * B ^ 0.9 * slim
  local shoes = o.shoes or "#1a1a1a"
  for _, s in { 1, -1 } do
    local L, x = if s > 0 then "L" else "R", s * hx
    local thigh, shin, foot = "thigh" .. L, "shin" .. L, "foot" .. L
    if skirt then
      if not has(o.long) then limb(thigh, x, 0.285, 0.46, 0.036 * tw, 0, skin) end
    elseif shorts then
      limb(thigh, x, 0.36, 0.5, 0.0545 * tw, 0, o.pants) ball(thigh, x, 0.5, 0, 0.108 * tw, 0.09, 0.116 * tw, o.pants) limb(thigh, x, 0.28, 0.365, 0.0315 * tw, 0, skin)
    else limb(thigh, x, 0.285, 0.5, 0.0455 * tw, 0, o.pants) ball(thigh, x, 0.5, 0, 0.1 * tw, 0.09, 0.112 * tw, o.pants) ball(thigh, x, 0.285, 0, 0.082 * tw, 0.076 * tw, 0.082 * tw, o.pants) end
    if skirt or shorts then
      if not (skirt and has(o.long)) then
        ball(thigh, x, 0.287, 0, 0.06 * tw, 0.062 * tw, 0.062 * tw, skin)
        local top = tonumber(o.sockTop) or (if shorts or not adult then 0.125 else 0.052)
        limb(shin, x, top, 0.285, 0.0275 * tw, -0.003, skin) if full then ball(shin, x, 0.205, -0.009, 0.054 * tw, 0.12, 0.058 * tw, skin) end
        limb(shin, x, 0.035, top + 0.002, 0.0225 * tw, -0.001, if has(o.socks) then o.socks else skin)
      else limb(shin, x, 0.035, 0.09, 0.02 * tw, 0, skin) end
    else limb(shin, x, 0.036, 0.285, 0.0375 * tw, -0.001, o.pants) end
    -- the shoe: a sole, and an upper higher at the ankle than at the toes
    local fm = if f then 0.92 else 1
    box(foot, x + s * 0.003, 0.0065, 0.031, 0.05 * fm, 0.013, 0.14 * fm, if Col.new(shoes):getHSL({}).l > 0.5 then "#d9d9d6" else dim(shoes, 0.55))
    if full then ball(foot, x + s * 0.004, 0.0175, 0.06, 0.053 * fm, 0.034, 0.083 * fm, shoes) ball(foot, x, 0.026, -0.004, 0.049 * fm, 0.056, 0.078, shoes) else box(foot, x + s * 0.003, 0.024, 0.028, 0.046, 0.026, 0.128, shoes) end
  end
  if skirt then
    local w, d = max(hipW, waistW) + 0.004, max(hipD, waistD) + 0.004
    if has(o.long) then
      drum("hips", 0, 0.5, 0.606, w, d, 0, o.skirt)
      for _, s in { 1, -1 } do local L, x = if s > 0 then "L" else "R", s * (w * 0.235) add("lap" .. L, "cyl", 0.25, w * 0.62, w * 0.62, at(x, 0.4, 0) * UP, o.skirt) add("shin" .. L, "cyl", 0.215, w * 0.6, w * 0.6, at(x, 0.18, 0) * UP, o.skirt) ball("lap" .. L, x, 0.285, 0, w * 0.62, w * 0.6, w * 0.62, o.skirt) if has(o.hem) and full then add("shin" .. L, "cyl", 0.02, w * 0.615, w * 0.615, at(x, 0.09, 0) * UP, o.hem) end end
    else
      drum("hips", 0, 0.49, 0.606, w, d, 0, o.skirt)
      for _, s in { 1, -1 } do
        local L, x = if s > 0 then "L" else "R", s * w * 0.24
        for i, q in (if full then { { 0.43, 0.51, 0.545, 1.03 }, { 0.375, 0.435, 0.565, 1.07 }, { 0.32, 0.38, 0.585, 1.11 }, { 0.266, 0.325, 0.605, 1.15 } } else { { 0.375, 0.51, 0.55, 1.05 }, { 0.266, 0.38, 0.59, 1.12 } }) do drum("lap" .. L, x * (0.98 + i * 0.02), q[1], q[2], w * q[3], d * q[4], 0, o.skirt) end
        if full and not adult then for i = -1, 1 do box("lap" .. L, x * 1.05 + i * w * 0.14, 0.323, d * 0.572, 0.0035, 0.112, 0.004, dim(o.skirt, 0.72)) end end -- (the pleats)
      end
    end
    if full and has(o.sash) then add("spine", "box", 0.03, 0.25, 0.008, at(0.012, 0.72, front(0.72)) * CF.Angles(0, 0, 0.62), if type(o.sash) == "string" then o.sash else "#e0b84a") end
  end

  -- ---------------------------------------------------------------- the arms
  local sx, aw = E.shoulderX(nil, o), B ^ 0.8 * (if f then 0.86 else 1)
  local sleeves = if has(o.sleeves) then o.sleeves elseif has(o.jacket) then o.jacket elseif has(o.hoodie) then o.hoodie elseif has(o.cardi) then o.cardi elseif has(o.open) then o.open elseif has(o.denim) then o.denim elseif has(o.suit) then coat else shirt
  local longS = long or knit ~= nil or has(o.jacket) or has(o.suit) or has(o.varsity)
  local hand = if has(o.glove) then (if type(o.glove) == "string" then o.glove else "#c8202a") else skin
  for _, s in { 1, -1 } do
    local L, x = if s > 0 then "L" else "R", s * sx
    local arm, fore, fist = "arm" .. L, "fore" .. L, "fist" .. L
    local th = if longS then 1.12 else 1
    ball(arm, x - s * 0.004, 0.793, 0, 0.068 * aw * th, 0.07 * th, 0.074 * aw * th, sleeves)
    if longS then
      limb(arm, x, 0.64, 0.795, 0.0315 * aw, 0, sleeves) ball(arm, x, 0.64, 0, 0.06 * aw, 0.06 * aw, 0.06 * aw, sleeves) limb(fore, x, 0.5, 0.64, 0.0268 * aw, 0, sleeves)
    else
      limb(arm, x, if tee then 0.69 else 0.7, 0.795, 0.0355 * aw, 0, sleeves) limb(arm, x, 0.64, 0.71, 0.0232 * aw, 0, skin) ball(fore, x, 0.64, 0, 0.0455 * aw, 0.046 * aw, 0.0455 * aw, skin) limb(fore, x, 0.495, 0.64, 0.0205 * aw, 0, skin)
      if full and has(o.collar) then add(arm, "cyl", 0.012, 0.0735 * aw, 0.0735 * aw, at(x, 0.707, 0) * UP, o.collar) end
    end
    if full and longS then -- bands round the sleeves of a sweater, the cuffs of a jeans jacket
      local function round(y, h, c) add(if y > 0.64 then arm else fore, "cyl", h, (if y > 0.64 then 0.0665 else 0.0565) * aw, (if y > 0.64 then 0.0665 else 0.0565) * aw, at(x, y + h / 2, 0) * UP, c) end
      if has(o.sport) then round(0.722, 0.026, o.sport[1]) round(0.708, 0.008, o.sport[2] or o.sport[1]) end
      if has(o.stripes) then for _, y in { 0.512, 0.564, 0.608, 0.668, 0.72 } do round(y, 0.026, o.stripes) end end
      if has(o.denim) then round(0.501, 0.019, dim(o.denim, 0.88)) round(0.5205, 0.002, "#c98f4e") end
    end
    local big = (if has(o.glove) then 1.3 else 1) * (if f then 0.9 else 1)
    ball(fore, x, 0.47, 0, 0.026 * big, 0.058 * big, 0.046 * big, hand)
    ball(fist, x - s * 0.004, 0.425, 0, 0.022 * big, 0.052 * big, 0.044 * big, hand)
    if full then add(fore, "ball", 0.013 * big, 0.042 * big, 0.014 * big, at(x - s * 0.006, 0.46, 0.024 * big) * CF.Angles(-0.3, 0, 0), hand) end
    if full and s > 0 and has(o.watch) then add(fore, "cyl", 0.013, 0.05 * aw * th, 0.05 * aw * th, at(x, 0.509, 0) * UP, if type(o.watch) == "string" then o.watch else "#15161a") end
    if s < 0 and has(o.stick) then add(fore, "cyl", 0.4, 0.012, 0.012, at(x, 0.434, 0.15) * CF.Angles(0, pi / 2, 0), "#a9783f") end
  end

  -- ------------------------------------------------ on the chest, round the neck
  if full then
    local z = front(0.79)
    if not tee and not has(o.hood) then -- a collar: two points in front, and the skin between them
      local c = if has(o.collar) then o.collar elseif has(o.suit) then "#f7f7f4" else shirt
      limb("spine", 0, 0.828, 0.848, (if f then 0.034 else 0.041) * math.sqrt(B), -0.001, c)
      for _, s in { 1, -1 } do add("spine", "box", 0.03, 0.02, 0.005, at(s * 0.021, 0.829, 0.041 * math.sqrt(B)) * CF.Angles(-0.75, 0, -s * 0.55), c) end
      if not has(o.tie) and not has(o.scarf) then add("spine", "ball", 0.024, 0.034, 0.012, at(0, 0.824, chestD * 0.44) * CF.Angles(-0.5, 0, 0), if has(o.under) then o.under else skin) end
    else add("spine", "cyl", 0.008, 0.074 * math.sqrt(B), 0.074 * math.sqrt(B), at(0, 0.836, -0.001) * UP, dim(coat, 0.85)) end
    if has(o.under) and tee == false and not has(o.collar) then add("spine", "box", 0.03, 0.03, 0.004, at(0, 0.812, z - 0.006) * CF.Angles(-0.25, 0, 0), o.under) end
    if (style == "short" or long) and not has(o.suit) and not knit and not has(o.jacket) then
      for i = 0, 3 do box("spine", 0, 0.795 - i * 0.045, front(0.795 - i * 0.045), 0.0045, 0.0045, 0.003, dim(shirt, 0.78)) end
      if not f then box("spine", 0.047 * bw, 0.762, front(0.762) - 0.002, 0.036, 0.034, 0.004, dim(shirt, 0.955)) end
    end
    if has(o.emb) and not has(o.jacket) then box("spine", (if f then 0.044 else 0.047) * bw, 0.784, front(0.784) - 0.002, 0.026, 0.004, 0.004, o.emb) end
    if has(o.badge) then ball("spine", 0.045 * bw, 0.77, front(0.77) - 0.001, 0.022, 0.022, 0.006, if type(o.badge) == "string" then o.badge else "#f2c230") end
    if has(o.crest) then ball("spine", 0.045 * bw, 0.765, front(0.765) - 0.001, 0.026, 0.028, 0.006, "#1338a8") end
    if has(o.tie) then local c = if type(o.tie) == "string" then o.tie else "#1f2f6b" box("spine", 0, 0.823, 0.05 * bd, 0.018, 0.016, 0.012, c) add("spine", "box", 0.024, 0.13, 0.004, at(0, 0.752, front(0.752) + 0.003) * CF.Angles(-0.03, 0, 0), c) end
    if has(o.scarf) then local c = if type(o.scarf) == "string" then o.scarf else "#b52a2a" limb("spine", 0, 0.828, 0.85, 0.045, 0, c) for _, s in { 1, -1 } do add("spine", "box", 0.022, 0.07, 0.006, at(s * 0.012, 0.795, z + 0.002) * CF.Angles(0, 0, s * 0.2), c) end end
    if has(o.suit) then for _, s in { 1, -1 } do add("spine", "box", 0.024, 0.13, 0.005, at(s * 0.024, 0.775, front(0.775)) * CF.Angles(-0.06, 0, -s * 0.2), dim(coat, 0.8)) end add("spine", "box", 0.034, 0.1, 0.004, at(0, 0.79, front(0.79) - 0.001), "#f7f7f4") end
    if has(o.vest) then local c = if type(o.vest) == "string" then o.vest else "#2a2d2a" drum("spine", 0, 0.62, 0.8, chestW * 0.96 + 0.012, max(chestD, waistD) + 0.018, 0.002, c) for i = -1, 1 do box("spine", i * 0.045, 0.665, max(chestD, waistD) / 2 + 0.016, 0.036, 0.045, 0.02, dim(c, 0.82)) end end
    if has(o.jacket) then box("spine", 0, 0.715, front(0.715) + 0.003, 0.006, 0.2, 0.004, dim(o.jacket, 0.5)) limb("spine", 0, 0.832, 0.872, 0.047, -0.002, dim(o.jacket, 0.8)) end
    if has(o.open) or has(o.cardi) then add("spine", "box", 0.05, 0.2, 0.004, at(0, 0.735, front(0.735) - 0.0005), "#f4f5f2") end
    if has(o.hoodie) then add("spine", "ball", 0.1, 0.05, 0.05, at(0, 0.83, -chestD * 0.42), dim(o.hoodie, 0.93)) for _, s in { 1, -1 } do box("spine", s * 0.014, 0.79, z + 0.002, 0.0035, 0.045, 0.003, "#f4f5f2") end end
    if has(o.sport) then for _, side in { 1, -1 } do for _, s in { 1, -1 } do for _, q in { { 0.728, 0.03, o.sport[1] }, { 0.7, 0.009, o.sport[2] or o.sport[1] } } do add("spine", "box", chestW * 0.5, q[2], 0.004, at(s * chestW * 0.21, q[1], if side > 0 then front(q[1]) + 0.001 else -front(q[1]) - 0.001) * CF.Angles(0, 0, s * 0.4), q[3]) end end end end
    if has(o.stripes) then for _, q in { { 0.617, waistW + 0.0145, waistD + 0.0145, belly * 0.014 }, { 0.669, (waistW + chestW) / 2 + 0.018, (waistD + chestD) / 2 + 0.018, belly * 0.007 }, { 0.721, (waistW + chestW) / 2 + 0.018, (waistD + chestD) / 2 + 0.018, belly * 0.007 }, { 0.773, chestW + 0.014, chestD + 0.014, 0 } } do drum("spine", 0, q[1], q[1] + 0.026, q[2], q[3], q[4], o.stripes) end end
    if has(o.denim) then
      box("spine", 0, 0.7, front(0.7) - 0.0005, 0.018, 0.23, 0.004, dim(o.denim, 0.86))
      for _, y in { 0.795, 0.75, 0.705, 0.66, 0.615 } do ball("spine", 0, y, front(y) + 0.002, 0.008, 0.008, 0.004, "#d9a35f") end
      for _, s in { 1, -1 } do box("spine", s * 0.0105, 0.7, front(0.7) + 0.0005, 0.0018, 0.23, 0.004, "#c98f4e") box("spine", s * 0.05 * bw, 0.748, front(0.748), 0.04, 0.02, 0.005, dim(o.denim, 0.86)) box("spine", s * 0.05 * bw, 0.7385, front(0.7385) + 0.001, 0.04, 0.0018, 0.005, "#c98f4e") end
    end
    if has(o.apron) then local c = if type(o.apron) == "string" then o.apron else "#f4f4f0" box("spine", 0, 0.7, front(0.66) + 0.004, 0.1 * bw, 0.17, 0.005, c) box("hips", 0, 0.52, hipD / 2 + 0.008 + belly * 0.02, 0.15 * bw, 0.2, 0.005, c) end
    if has(o.race) then box("spine", 0, 0.755, front(0.755) + 0.001, chestW * 0.86, 0.022, 0.003, if type(o.race) == "string" then o.race else "#d8202a") end
    if has(o.amulet) then for _, s in { 1, -1 } do add("spine", "box", 0.0035, 0.07, 0.003, at(s * 0.017, 0.8, z + 0.001) * CF.Angles(-0.1, 0, -s * 0.45), "#d8b04a") end ball("spine", 0, 0.768, front(0.768) + 0.002, 0.016, 0.02, 0.006, "#d8b04a") end
    if has(o.whistle) then for _, s in { 1, -1 } do add("spine", "box", 0.003, 0.075, 0.003, at(s * 0.015, 0.8, z + 0.001) * CF.Angles(-0.1, 0, -s * 0.36), "#c8202a") end box("spine", 0, 0.76, front(0.76) + 0.005, 0.018, 0.012, 0.012, "#c9ced4") end
    if has(o.packStraps) or has(o.strap) then for _, s in (if has(o.packStraps) then { 1, -1 } else { 1 }) do local c = if type(o.packStraps) == "string" then o.packStraps elseif type(o.strap) == "string" then o.strap else "#17181c" add("spine", "box", 0.02, 0.17, 0.005, at(s * 0.052, 0.752, front(0.752) - 0.001), c) add("spine", "box", 0.02, 0.012, chestD * 0.9, at(s * 0.052, 0.836, 0), c) end end
    if soil > 0 then for i, q in { { -0.045, 0.7 }, { 0.03, 0.655 }, { 0.058, 0.725 }, { -0.02, 0.775 } } do ball("spine", q[1], q[2], front(q[2]) - 0.001, 0.034 - i * 0.003, 0.03, 0.004, mix(shirt, "#7a5426", 0.7)) end end
  end
  local g = THREE.geo({}) g.bones = bones g.parts = n
  return g
end
end
