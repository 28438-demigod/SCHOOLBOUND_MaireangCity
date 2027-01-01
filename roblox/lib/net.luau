--!nocheck
-- The way to the other players of the same server (src/game/online.js). P.net is what the place's own script gives
-- (place/client.client.luau); without it there is no online game, and the first page does not offer it.
return function(R, M, W)
local E = M["lib/net"]
local N = 17 -- numbers about where somebody is, four bytes each
function E.pack(l) local b = buffer.create(N * 4) for i = 1, N do local v = l[i] buffer.writef32(b, (i - 1) * 4, if type(v) == "number" and v == v then v else 0) end return b end
function E.unpack(b) local l = table.create(N) for i = 1, N do l[i] = buffer.readf32(b, (i - 1) * 4) end return l end
function E.start(p)
  if not p then return nil end
  local net = { mode = false }
  function net.send(_, l) p.move(E.pack(l)) end
  function net.act(_, kind, a, b, c) p.act(kind, a, b, c) end
  function net.listen(_, f)
    p.chat()
    p.on(function(kind, id, a, b, c)
      if kind == "at" then if type(a) ~= "buffer" or buffer.len(a) ~= N * 4 then return end a = E.unpack(a) end
      local ok, e = pcall(f, nil, kind, id, a, b, c) if not ok then R.report(e) end
    end)
  end
  function net.owns() return p.owns() end
  function net.robux() return p.robux() end
  function net.buy() p.buy() end
  return net
end
end
