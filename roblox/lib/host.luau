--!nocheck
-- The browser's part: clock, timers, the size of the screen, what is kept from one visit to the next.
-- P is what it runs on: { CFrame, Vector3, now() in ms, JSONDecode, JSONEncode, size() -> w, h, touch, load(key), save(key, text) }.
return function(R, P)
local W = { CFrame = P.CFrame, Vector3 = P.Vector3, JSONDecode = P.JSONDecode, JSONEncode = P.JSONEncode, P = P }
local now = P.now
W.now = now
W.performance = { now = function() return now() end }
W.Date = { now = function() return math.floor(P.time() * 1000) end }
W.console = { log = function(_, ...) print(...) end, warn = function(_, ...) P.warn(...) end, error = function(_, ...) for i = 1, select("#", ...) do R.report((select(i, ...))) end end }
W.navigator = { maxTouchPoints = if P.touch then 5 else 0 }
W.location = { reload = function() if P.reload then P.reload() end end }
W.screen = { orientation = { lock = function() return R.Promise.resolve(R.Promise) end } }
W.devicePixelRatio = 1
W.window = { matchMedia = function() return { matches = P.touch } end }
if P.touch then W.window.ontouchstart = true end

-- timers: run by tick(), one list
local timers, n, count = {}, 0, 0
local function timer(f, ms, every) n += 1 count += 1 timers[n] = { f = f, at = now() + (ms or 0), every = every, id = n } return n end
W.setTimeout = function(_, f, ms) return timer(f, ms) end
W.setInterval = function(_, f, ms) return timer(f, ms, ms) end
W.clearTimeout = function(_, id) if id and timers[id] then timers[id] = nil count -= 1 end end
W.clearInterval = W.clearTimeout
W.requestAnimationFrame = function(_, f) W.frame = f return 0 end
local due = {}
function W.tick()
  if count > 0 then
    local t = now() table.clear(due)
    for _, q in timers do if q.at <= t then table.insert(due, q) end end
    if #due > 1 then table.sort(due, function(a, b) if a.at ~= b.at then return a.at < b.at end return a.id < b.id end) end
    for _, q in due do
      if timers[q.id] == q then
        if q.every then q.at = t + q.every else timers[q.id] = nil count -= 1 end
        R.try(q.f, nil)
      end
    end
  end
  R.flush()
end

W.localStorage = {
  getItem = function(_, k) return P.load(k) end,
  setItem = function(_, k, v) P.save(k, v) end,
  removeItem = function(_, k) P.save(k, nil) end
}
-- (the size of the screen changes)
W.scale = 1
setmetatable(W, { __index = function(_, k) if k == "innerWidth" then local w = P.size() return w / W.scale elseif k == "innerHeight" then local _, h = P.size() return h / W.scale end return nil end })
function W.listen(dom) -- dom.luau is there now
  W.document = dom.document
  local on = dom.window.on
  W.addEventListener = function(_, kind, f, o) local l = on[kind] or {} on[kind] = l if type(o) == "table" and o.once then local g = f f = function(...) W.removeEventListener(nil, kind, f) return g(...) end end table.insert(l, f) end
  W.removeEventListener = function(_, kind, f) local l = on[kind] local i = l and table.find(l, f) if i then table.remove(l, i) end end
end
return W
end
