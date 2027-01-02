--!nocheck
-- Reads what tools/world.mjs wrote down of the school (roblox/world/*.luau): the ground, the roofs, everything
-- that is in the way, and all the game knows of the place. Makes G.terrain, G.world, G.loose and G.physics' boxes.
return function(R, M, W)
local E = M["lib/world"]
local G = M["core/game"].G
local floor = math.floor

local AT, N = {}, 0
for c = 33, 126 do if c ~= 92 and c ~= 93 then AT[c] = N N += 1 end end -- (keep in step with tools/world.mjs)
E.AT = AT
-- reads one number after the other
local function reader(s)
  local i, byte = 1, string.byte
  return function()
    local z = AT[byte(s, i)] i += 1
    if z == N - 1 then local a, b, c, d = byte(s, i, i + 3) z = ((AT[a] * N + AT[b]) * N + AT[c]) * N + AT[d] i += 4 end
    return if z % 2 == 0 then z / 2 else -(z + 1) / 2
  end
end

-- what is named "@12" in the list is thing number 12 of it
local function objects(list, keys)
  local made, names = {}, {}
  for i, k in keys do names[i] = table.concat(k, "|") for j, q in k do if string.match(q, "^%d+$") then k[j] = tonumber(q) + 1 end end end
  local get
  local function value(v)
    if type(v) ~= "string" or string.sub(v, 1, 1) ~= "@" then return v end
    local r = string.sub(v, 2)
    if r == "u" then return nil elseif r == "i" then return math.huge elseif r == "j" then return -math.huge elseif r == "n" then return 0 / 0 elseif string.sub(r, 1, 1) == "@" then return r end
    return get(tonumber(r) + 1)
  end
  get = function(i)
    local o = made[i] if o then return o end
    local l = list[i] local kind = l[1]
    if kind == 0 then o = table.create(#l - 1) made[i] = o for k = 2, #l do o[k - 1] = value(l[k]) end
    elseif kind == 1 then o = {} made[i] = o local ks = keys[l[2] + 1] for k, name in ks do o[name] = value(l[k + 2]) end if #ks > 0 then R.ord(o, names[l[2] + 1]) end
    elseif kind == 2 then o = R.Map.new() made[i] = o for k = 2, #l, 2 do o:set(value(l[k]), value(l[k + 1])) end
    elseif kind == 3 then o = R.Set.new() made[i] = o for k = 2, #l do o:add(value(l[k])) end
    else o = M["lib/three"].Vector3.new(l[2], l[3], l[4]) made[i] = o end
    return o
  end
  return value
end

function E.load(text) -- text(name): one of the files of roblox/world
  local function whole(name) local s, k = text(name), 1 while true do local more = text(name .. k) if not more then return s end s ..= more k += 1 end end
  local D = W.JSONDecode(whole("things"))
  -- the ground
  local x0, z0, step, nx, nz = table.unpack(D.ground)
  local H = buffer.create(nx * nz * 4)
  do
    local r, k, above, row = reader(whole("ground")), 0, {}, {}
    for j = 1, nz do
      for i = 1, nx do
        local v = r() + (if i > 1 and j > 1 then row[i - 1] + above[i] - above[i - 1] elseif i > 1 then row[i - 1] elseif j > 1 then above[i] else 0)
        row[i] = v buffer.writef32(H, k, v * 0.005) k += 4
      end
      above, row = row, above
    end
  end
  local rf = buffer.readf32
  local far, FX = {}, 81 do local r = reader(whole("far")) for i = 1, 81 * 82 do far[i] = r() / 20 end end
  local function wide(x, z) -- (beyond the part that is walked on: every 20 m)
    local fx, fz = math.clamp((x + 710) / 20, 0, 79.999), math.clamp((z + 810) / 20, 0, 80.999)
    local i, j = floor(fx), floor(fz) local tx, tz, k = fx - i, fz - j, j * FX + i + 1
    return (far[k] * (1 - tx) + far[k + 1] * tx) * (1 - tz) + (far[k + FX] * (1 - tx) + far[k + FX + 1] * tx) * tz
  end
  local mx, mz = nx - 1, nz - 1
  local way = M["world/way"].Way.new(nil, nil, W.JSONDecode(whole("tanpho"))) -- (the road to the market: way.js)
  local function h(x, z)
    local fx, fz = (x - x0) / step, (z - z0) / step
    if x > 300 and z < -205 then local y = way:h(x, z) if y then return y end end
    if fx < 0 or fz < 0 or fx >= mx or fz >= mz then return wide(x, z) end
    local ix, iz = floor(fx), floor(fz) local tx, tz, k = fx - ix, fz - iz, (iz * nx + ix) * 4
    local b, c = rf(H, k + 4), rf(H, k + nx * 4)
    if tx + tz <= 1 then local a = rf(H, k) return a + tx * (b - a) + tz * (c - a) end
    local e = rf(H, k + nx * 4 + 4)
    return e + (1 - tx) * (c - e) + (1 - tz) * (b - e)
  end
  G.terrain = { way = way, h = function(_, x, z) return h(x, z) end, height = h, grid = D.ground, bare = whole("earth"), roadProfile = D.road }
  -- the roofs, seen from above
  local w, d = D.cover[1], D.cover[2]
  local top = buffer.create(w * d * 2)
  do local r, k, v = reader(whole("cover")), 0, 0 while k < w * d do v += r() for _ = 1, r() do buffer.writei16(top, k * 2, v) k += 1 end end end
  E.topAt = function(x, z) local i, j = floor((x + 160) * 2), floor((190 - z) * 2) if i < 0 or j < 0 or i >= w or j >= d then return -60 end return buffer.readi16(top, (j * w + i) * 2) / 20 end

  -- everything that is in the way
  local P = G.physics
  for _, c in W.JSONDecode(whole("colliders")) do
    local f = c[8]
    P:add({ x = c[1], z = c[2], hx = c[3], hz = c[4], rot = c[5], minY = c[6], maxY = c[7], tag = D.tags[f // 4 + 1], walkable = f % 2 == 1, solid = f % 4 >= 2 })
  end
  -- what the game knows of the place
  local value = objects(W.JSONDecode(whole("objects")), D.keys)
  local world = value(D.roots.world)
  G.world = world P.pits = value(D.roots.pits)
  setmetatable(world.nav, M["world/nav"].NavGraph)
  local tk = M["world/campus"].P.track
  -- at the head of the player's class: it can change (campus.js)
  world.spots.playerLine = nil
  setmetatable(world.spots, { __index = function(_, k) return if k == "playerLine" then { -20, -25 + (11 - M["game/clock"].myLine(nil)) * 2.1 } else nil end })
  world.spots.trackOut = function(_, x, z)
    local c, s = math.cos(tk.rot), math.sin(tk.rot) local u = math.clamp((x - tk.x) * c - (z - tk.z) * s, -tk.L / 2, tk.L / 2)
    local dx, dz = x - tk.x - u * c, z - tk.z + u * s local l = math.sqrt(dx * dx + dz * dz) if l == 0 then l = 1 end
    return { dx / l, dz / l }
  end
  world.campus.zAt = M["world/campus"].wallZAt
  -- cones and lamp posts
  local L = M["world/loose"].Loose.new() G.loose = L
  L.cones = D.loose.cones L.posts = D.loose.posts L.poles = D.loose.poles L.stakes = D.loose.stakes or {}
  for _, l in { L.cones, L.posts, L.poles, L.stakes } do for _, o in l do o.col = P.colliders[o.col + 1] end end
  for _, l in { L.cones, L.stakes } do for _, o in l do table.insert(L.light, o) end end -- (what flies when a vehicle touches it)
  for _, o in L.posts do o.col.post = o end for _, o in L.poles do o.col.pole = o end
  return world
end
end
