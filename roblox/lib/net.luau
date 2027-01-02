--!nocheck
-- The way to the other players of the same server (src/game/online.js). P.net is what the place's own script gives
-- (place/client.client.luau); without it there is no online game, and the first page does not offer it.
return function(R, M, W)
local E = M["lib/net"]
local N = 18 -- numbers about where somebody is, four bytes each
function E.pack(l) local b = buffer.create(N * 4) for i = 1, N do local v = l[i] buffer.writef32(b, (i - 1) * 4, if type(v) == "number" and v == v then v else 0) end return b end
function E.unpack(b) local l = table.create(N) for i = 1, N do l[i] = buffer.readf32(b, (i - 1) * 4) end return l end
-- the school's people (src/game/folk.js): eleven whole numbers about each, 21 bytes. Where they are is in fiftieths
-- of a metre: three bytes each way, for it is nearly a kilometre to the market
local ROW, MID = 21, 2 ^ 23
function E.packFolk(l)
  local b, o = buffer.create(#l * ROW), 0
  for _, r in l do
    buffer.writeu16(b, o, r[1]) for i = 2, 4 do local v = math.clamp(r[i], 1 - MID, MID - 1) + MID buffer.writeu16(b, o + i * 2 - 2, v % 65536) if i ~= 3 then buffer.writeu8(b, o + 18 + i // 2, v // 65536) end end
    for i = 5, 7 do buffer.writeu8(b, o + i + 3, r[i]) end buffer.writeu32(b, o + 11, r[8]) for i = 9, 11 do buffer.writeu8(b, o + i + 6, r[i]) end
    o += ROW
  end
  return b
end
function E.unpackFolk(b)
  local l, o = {}, 0
  while o + ROW <= buffer.len(b) do
    local r = { buffer.readu16(b, o) } for i = 2, 4 do local v = buffer.readu16(b, o + i * 2 - 2) r[i] = if i == 3 then (if v > 32767 then v - 65536 else v) else v + buffer.readu8(b, o + 18 + i // 2) * 65536 - MID end
    for i = 5, 7 do r[i] = buffer.readu8(b, o + i + 3) end r[8] = buffer.readu32(b, o + 11) for i = 9, 11 do r[i] = buffer.readu8(b, o + i + 6) end
    table.insert(l, r) o += ROW
  end
  return l
end
function E.start(p)
  if not p then return nil end
  local net = { mode = false }
  function net.send(_, l) p.move(E.pack(l)) end
  function net.folk(_, l) p.folk(E.packFolk(l)) end
  function net.time() return p.time() end
  function net.me() return p.me() end
  function net.act(_, kind, a, b, c) p.act(kind, a, b, c) end
  function net.listen(_, f)
    p.chat()
    p.on(function(kind, id, a, b, c)
      if kind == "at" then if type(a) ~= "buffer" or buffer.len(a) ~= N * 4 then return end a = E.unpack(a) end
      if kind == "folk" then if type(a) ~= "buffer" then return end a = E.unpackFolk(a) end
      local ok, e = pcall(f, nil, kind, id, a, b, c) if not ok then R.report(e) end
    end)
  end
  function net.owns() return p.owns() end
  function net.robux() return p.robux() end
  function net.buy() p.buy() end
  return net
end
end
