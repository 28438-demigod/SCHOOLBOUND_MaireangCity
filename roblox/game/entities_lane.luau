-- Made from the web game's src/entities/lane.js by roblox/tools/build.mjs. Change that file, not this one.
--!nocheck
--!nolint
return function(R, M, W)
local E = M["entities/lane"]
local len, ix, T, S, add, iter, nan = R.len, R.ix, R.T, R.S, R.add, R.iter, 0 / 0
local function round(x) return math.floor(x + 0.5) end
local function trunc(x) return x < 0 and math.ceil(x) or math.floor(x) end
local function hypot(a, b) return math.sqrt(a * a + b * b) end
local random = R.random
  local G = M["core/game"].G
  local clamp = M["core/util"].clamp
  local roadNearest = M["world/campus"].roadNearest
  local behind, turn, inside
  local LEFT = 4.6
  local RIGHT = 3.7
  local WORDS = { "ใครมาจอดขวางถนนนิ!", "เฮ้ย! ถอยรถไปทีต้า!", "จอดพันนี้ใครอิผ่านได้!" }
  local function spot(self, o)
    local q = o.onRoad
    if T(q) and math.abs(q.x - o.pos.x) < 0.04 and math.abs(q.z - o.pos.z) < 0.04 and math.abs(q.h - o.heading) < 0.02 then
      return q
    end
    local r = roadNearest(nil, o.pos.x, o.pos.z)
    local a = o.heading - math.atan2(r.tx, r.tz)
    local c = math.abs(math.cos(a))
    local s = math.abs(math.sin(a))
    local half = o.spec.half + (if o.tip and not T(o.spec.car) then 0.35 else 0)
    local _t1 = {
      x = o.pos.x,
      z = o.pos.z,
      h = o.heading,
      s = r.s,
      lat = (o.pos.x - r.x) * r.tz - (o.pos.z - r.z) * r.tx,
      along = c * o.spec.nose + s * half,
      across = s * o.spec.nose + c * half
    }
    o.onRoad = _t1
    return _t1
  end
  local function stands(_, o) return not o.tum and (o.restT or nan) > (if o.ai or T(o.route) then 4 else if T(o.driver) then 1 else 0.2) end
  local function look(self, all, v, dt)
    local ai = v.ai
    local dir = ai.dir
    local S_ = v.spec
    local now = ai.lane + R.num(if T(ai.off) then ai.off else 0)
    local far = 13 + v.speed * 1.6
    local l = {}
    local out = R.nul({ want = math.huge, lat = ai.lane, slope = 0.3, skip = nil }, "skip")
    for _, o in iter(all.list) do
      if o == v or math.abs(o.pos.x - v.pos.x) > 40 or math.abs(o.pos.z - v.pos.z) > 40 or math.abs(o.pos.y - v.pos.y) > 2 or not stands(nil, o) then
        continue
      end
      local q = spot(nil, o)
      local lat = q.lat * (dir or nan)
      local d = (q.s - ai.s) * (dir or nan)
      if math.abs(lat) - q.across > 5.5 then
        continue
      end
      local gap_ = d - q.along - S_.nose
      if gap_ < far and d + q.along + S_.nose > 0 then
        table.insert(l, { o = o, gap = gap_, ["end"] = d + q.along, lo = lat - q.across, hi = lat + q.across })
      end
    end
    ai.block = nil
    if not (#l ~= 0) then
      ai.heldT = 0
      ai.back = false
      return out
    end
    out.skip = R.map(l, function(_, b) return b.o end)
    local w = S_.half + (if T(S_.car) then 0.3 else 0.34)
    local function free(_, x) return R.every(l, function(_, b) return x + w <= b.lo + 0.000001 or x - w >= b.hi - 0.000001 end) end
    local best = nil
    local cost = math.huge
    for _, x in R.join_(false, ai.lane, true, R.flatMap(l, function(_, b) return { b.lo - w, b.hi + w } end)) do
      if x + S_.half > LEFT or x - S_.half < -RIGHT or not free(nil, x) then
        continue
      end
      local c = math.abs(x - ai.lane) + (if x - S_.half < 0.1 then 1.2 else 0) - (if ai.round ~= nil and math.abs(x - R.num(ai.round)) < 0.3 then 0.8 else 0)
      if c < cost then
        cost = c
        best = x
      end
    end
    local t = S_.half + 0.1
    local gap = math.huge
    local end_ = 0
    for _, b in l do
      end_ = math.max(end_, b["end"])
      if now + t > (b.lo or nan) and now - t < (b.hi or nan) then
        if (b.gap or nan) < (gap or nan) then
          gap = b.gap
          ai.block = b.o
        end
      end
    end
    local wait_ = false
    if best ~= nil and best - S_.half < 0.1 and now - S_.half > 0.1 then
      for _, o in iter(all.list) do
        if o == v or (o.restT or nan) > 2.5 or not (o.ai or T(o.driver) or T(o.route)) or math.abs(o.pos.x - v.pos.x) > 70 or math.abs(o.pos.z - v.pos.z) > 70 then
          continue
        end
        local q = spot(nil, o)
        local d = (q.s - ai.s) * (dir or nan)
        local on = if o.ai then o.ai.dir * (dir or nan) < 0 else math.abs(o.speed) > 1 and q.lat * (dir or nan) < 0.5
        if on and math.abs(q.lat) < 5 and d > -2 and d < end_ + 14 + math.abs(o.speed) * 3.2 then
          wait_ = true
          break
        end
      end
    end
    ai.round = if best == nil or wait_ then nil else best
    if ai.round ~= nil then
      out.lat = best
    end
    local D = math.abs(out.lat - now)
    local stuck = (gap or nan) < math.huge
    if stuck then
      out.want = math.max(0, ((gap or nan) - (if ai.round == nil then 1.3 else 0.5)) * 1.1)
      if ai.round ~= nil then
        if (gap or nan) > D / 0.3 + 4 then
          out.lat = if now > ai.lane - 0.3 and now < ai.lane + 0.3 then ai.lane else now
        else
          out.slope = clamp(nil, D / math.max(0.4, (gap or nan) - 0.4), 0.3, 1.1)
          out.want = math.min(out.want, 2 + (gap or nan) * 0.5)
        end
        if not T(ai.back) and (gap or nan) < math.min(2, D * 0.6) and math.abs(v.speed) < 0.6 then
          ai.back = true
        end
        if T(ai.back) and ((gap or nan) > D / 0.75 + 1 or behind(nil, all, v)) then
          ai.back = false
        end
        if T(ai.back) then
          out.want = -1.6
          out.slope = 0.3
        end
      else
        ai.back = false
      end
    else
      ai.back = false
      if D < 0.6 or out.lat ~= ai.lane then
        out.want = if T(S_.car) then 5 else 6.5
      end
    end
    ai.heldT = if stuck and not T(ai.back) and (v.speed or nan) < 0.4 then (if (ai.heldT or 0) ~= 0 then ai.heldT else 0) + (dt or nan) else math.max(0, (if (ai.heldT or 0) ~= 0 then ai.heldT else 0) - (dt or nan) * 2)
    if (ai.heldT or nan) > 2 and not ((all.jamT or nan) > (G.time or nan)) and T(ai.block) and v.pos:distanceTo(G.player.pos) < 22 and not (T(v.rider) and v.rider.present) then
      all.jamT = G.time + 14
      G.hud:subtitle(if v == all.van then "น้ากบรถตู้" else if v == all.toonBike then "ตูน 6/3" else "ชาวบ้าน", WORDS[math.floor(random() * #WORDS) + 1], 2.4)
    end
    if inside(nil, all, v) > 0.3 then
      out.want = 2
      ai.back = false
    else
      local _t7 = (ai.heldT or nan)
      local _t6 = ai.most
      if not T(_t6) then
        local _t5 = 9 + random() * 7
        ai.most = _t5
        _t6 = _t5
      end
      if _t7 > _t6 and (not behind(nil, all, v, 0.6) or (ai.heldT or nan) > 25) then
        turn(nil, v)
      elseif (ai.heldT or nan) > 18 and T(v.round) and v.pos:distanceTo(G.player.pos) > 90 then
        ai.heldT = 0
        ai.gone = true
      end
    end
    return out
  end
  E.look = look
  behind = function(self, all, v, m)
    if m == nil then
      m = 1.4
    end
    local fx, fz = v:forward()
    return R.some(all.list, function(_, o)
      if o == v then
        return false
      end
      local x = o.pos.x - v.pos.x
      local z = o.pos.z - v.pos.z
      local d = -(x * fx + z * fz)
      return d > 0 and d < v.spec.nose + o.spec.nose + m and math.abs(x * fz - z * fx) < v.spec.half + o.spec.half + 0.3
    end) or R.some(G.npcs.list, function(_, n)
      if not n.present then
        return false
      end
      local x = n.pos.x - v.pos.x
      local z = n.pos.z - v.pos.z
      local d = -(x * fx + z * fz)
      return d > 0 and d < v.spec.nose + 0.9 and math.abs(x * fz - z * fx) < v.spec.half + 0.4
    end)
  end
  turn = function(self, v)
    local ai = v.ai
    ai.off = -(ai.lane + R.num(if T(ai.off) then ai.off else 0)) - ai.lane
    ai.dir *= -1
    ai.turnT = 3
    ai.heldT = 0
    ai.most = 0
    ai.round = nil
    ai.back = false
  end
  inside = function(self, all, v)
    local m = 0
    for _, o in iter(all.list) do
      if o == v or math.abs(o.pos.x - v.pos.x) > 6 or math.abs(o.pos.z - v.pos.z) > 6 or math.abs(o.pos.y - v.pos.y) > 1.5 then
        continue
      end
      for _, _t8 in { all:circles(v) } do
        local a, b = _t8[1], _t8[2]
        for _, _t9 in { all:circles(o) } do
          local c, d = _t9[1], _t9[2]
          m = math.max(m, v.spec.r + o.spec.r - hypot(a - c, b - d))
        end
      end
    end
    return m
  end
  E.inside = inside
  local function apart(self, all, v, dir, tx, tz)
    local m = 0.05
    local x = 0
    local z = 0
    for _, o in iter(all.list) do
      if o == v or math.abs(o.pos.x - v.pos.x) > 6 or math.abs(o.pos.z - v.pos.z) > 6 or math.abs(o.pos.y - v.pos.y) > 1.5 then
        continue
      end
      for _, _t10 in { all:circles(v) } do
        local a, b = _t10[1], _t10[2]
        for _, _t11 in { all:circles(o) } do
          local c, d = _t11[1], _t11[2]
          local l = hypot(a - c, b - d)
          local k = v.spec.r + o.spec.r - l
          if k > m then
            m = k
            x = if (l and l ~= 0) then (a - c) / l else 1
            z = if (l and l ~= 0) then (b - d) / l else 0
          end
        end
      end
    end
    return if (x and x ~= 0) or (z and z ~= 0) then { s = (x * (tx or nan) + z * (tz or nan)) * 1.5, off = (x * (tz or nan) - z * (tx or nan)) * (dir or nan) * 1.5 } else nil
  end
  E.apart = apart
end
