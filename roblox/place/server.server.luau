--!nocheck
-- Keeps what each player saves (Script in ServerScriptService). The game itself runs on the player's device.
local Stores, Players, Storage = game:GetService("DataStoreService"), game:GetService("Players"), game:GetService("ReplicatedStorage")
local home = Storage:WaitForChild("Schoolbound")
local ask, put = Instance.new("RemoteFunction"), Instance.new("RemoteEvent") ask.Name = "Load" put.Name = "Save"
-- (there is no store while a place is tried out that is not online yet: then nothing is kept)
local store do local ok, s = pcall(Stores.GetDataStore, Stores, "SchoolboundSave1") store = if ok then s else nil end
local kept, changed, ready = {}, {}, {}
local MOST = 60000 -- characters of one thing kept; and no more than eight things
local function read(p)
  if ready[p] then return end
  local t = {}
  if store then for try = 1, 3 do local ok, v = pcall(store.GetAsync, store, "u" .. p.UserId) if ok then if type(v) == "table" then t = v end ready[p] = true break end task.wait(try) end else ready[p] = true end
  if kept[p] == nil then kept[p] = t end
end
local function write(p)
  -- (never over a save that could not be read)
  if not store or not changed[p] or not ready[p] then return end
  changed[p] = nil local v = kept[p] local ok = pcall(store.SetAsync, store, "u" .. p.UserId, v) if not ok then changed[p] = true end
end
ask.OnServerInvoke = function(p) read(p) return kept[p] or {} end
put.OnServerEvent:Connect(function(p, k, v)
  if type(k) ~= "string" or #k > 40 or not (v == nil or (type(v) == "string" and #v <= MOST)) then return end
  local t = kept[p] if not t then return end
  if t[k] == nil then local n = 0 for _ in t do n += 1 end if n >= 8 then return end end
  t[k] = v changed[p] = true
end)
ask.Parent = home put.Parent = home
-- The owner of the game may give the number of the file with all the recordings (roblox/sounds) while playing: it is kept
-- for everybody (lib/sounds.luau tells what it is for). Nobody else is listened to.
local file, tell = home:WaitForChild("SoundFile"), Instance.new("RemoteEvent") tell.Name = "SetSoundFile"
local common if store then local ok, s = pcall(Stores.GetDataStore, Stores, "SchoolboundGame1") common = if ok then s else nil end
local function owner(p)
  if game.CreatorId == 0 then return true end -- (tried out on the owner's own computer)
  if game.CreatorType == Enum.CreatorType.User then return p.UserId == game.CreatorId end
  local ok, rank = pcall(p.GetRankInGroup, p, game.CreatorId) return ok and rank >= 255
end
local function welcome(p) if owner(p) then p:SetAttribute("SchoolboundOwner", true) end end
Players.PlayerAdded:Connect(welcome) for _, p in Players:GetPlayers() do task.spawn(welcome, p) end
if common then task.spawn(function() for try = 1, 3 do local ok, v = pcall(common.GetAsync, common, "sounds") if ok then if type(v) == "number" and v > 0 then file.Value = v end return end task.wait(try * 2) end end) end
tell.OnServerEvent:Connect(function(p, n)
  if type(n) ~= "number" or n ~= n or n < 0 or n > 9e15 or n % 1 ~= 0 or not p:GetAttribute("SchoolboundOwner") then return end
  file.Value = n if common then pcall(common.SetAsync, common, "sounds", n) end
end)
tell.Parent = home
-- ------------------------------------------------------------------ the online game (src/game/online.js)
-- Each player's device says where its player is; that goes on to the others. What a blow does is settled here, from what the
-- server itself knows: who stands where, how long since the last blow. Distances in metres, as in the game.
local move, act = Instance.new("UnreliableRemoteEvent"), Instance.new("RemoteEvent") move.Name = "Move" act.Name = "Act"
local folk = Instance.new("UnreliableRemoteEvent") folk.Name = "Folk"
local Text, Market = game:GetService("TextService"), game:GetService("MarketplaceService")
local here = {} -- [player] = what is known of them
local HURT = { punch = 10, kick = 10, stomp = 10, stick = 20, sling = 10, popgun = 20, breaker = 50 } -- of a hundred
local REACH = { punch = 5, kick = 5, stomp = 5, stick = 6, sling = 60, popgun = 60, breaker = 20 }
local PAUSE = { punch = 0.2, kick = 0.2, stomp = 0.3, stick = 0.35, sling = 0.5, popgun = 0.65, breaker = 0.95 }
local BEGAN, LAST, SAFE = 60, 10, 3 -- seconds: how long it counts who began; since the blow that killed; after a new start
local function number(v) return type(v) == "number" and v == v and math.abs(v) < 1e5 end
local function everybody(but, ...) for q in here do if q ~= but then act:FireClient(q, ...) end end end
local function clothes(l)
  local o = {} if type(l) ~= "table" then return o end
  for _, k in { "sex", "outfit", "skin", "hair" } do local v = l[k] if type(v) == "string" and #v <= 16 then o[k] = v end end o.glasses = l.glasses == true
  if type(l.ink) == "table" then o.ink = {} for _, k in { "chest", "back", "armL", "armR", "neck" } do local v = l.ink[k] if type(v) == "string" and #v <= 16 and not (o.sex == "f" and (k == "chest" or k == "back")) then o.ink[k] = v end end end
  return o
end
-- a name others will read goes through Roblox's filter; one it does not like gives way to the name the player has on Roblox
local function named(p, s)
  if type(s) ~= "string" or #s == 0 or #s > 80 then return p.DisplayName end
  local ok, t = pcall(function() return Text:FilterStringAsync(s, p.UserId):GetNonChatStringForBroadcastAsync() end)
  return if ok and type(t) == "string" and not string.find(t, "#", 1, true) then t else p.DisplayName
end
local function often(h, k, gap) local t = os.clock() if t - (h.t[k] or -99) < gap then return true end h.t[k] = t return false end
local function began(a, v) local t = a.began[v] return t ~= nil and os.clock() - t < BEGAN end -- did a begin with v?
-- The school's people are led by one of the devices (`host`: who has been here longest and is heard of) and, one by one, by those
-- who have to do with them (`lead`: which number, which player): src/game/folk.js.
local host, lead, turns = nil, {}, 0
local cars = {} -- [number of a vehicle] = the last word about it (DO.car)
local function choose()
  local now, best = os.clock(), nil for q, o in here do if now - o.heard < 3 and (not best or o.turn < here[best].turn) then best = q end end
  if best and best ~= host and not (host and here[host] and now - here[host].heard < 3) then host = best everybody(nil, "host", best.UserId) end
end
local function numbers(l) if type(l) ~= "table" or #l > 400 then return false end for i = 1, #l do local v = l[i] if not number(v) or v % 1 ~= 0 or v < 0 or v >= 2000 then return false end end return true end
local function let(p) local l = {} for i, q in lead do if q == p then lead[i] = nil table.insert(l, i) end end if #l > 0 then everybody(nil, "lead", 0, l) end end
local DO = {}
function DO.join(p, name, look)
  if here[p] then return end
  local said = named(p, name) if not p.Parent or here[p] then return end
  turns += 1 local h = { turn = turns, heard = os.clock(), top = 0, name = said, look = clothes(look), t = {}, began = {}, last = {}, dead = false, safe = os.clock() + SAFE }
  for q, o in here do act:FireClient(p, "join", q.UserId, o.name, o.look, false) end
  here[p] = h everybody(p, "join", p.UserId, h.name, h.look, true)
  for q, o in here do if o.ride then act:FireClient(p, "ride", q.UserId, o.ride.id, o.ride.n) end end
  for id, l in cars do act:FireClient(p, "car", 0, id, l) end
  for q, o in here do if o.own then act:FireClient(p, "own", q.UserId, o.own) end end
  if host and here[host] then act:FireClient(p, "host", host.UserId) end choose()
  local by = {} for i, q in lead do by[q] = by[q] or {} table.insert(by[q], i) end for q, l in by do act:FireClient(p, "lead", q.UserId, l) end
end
function DO.look(p, look) local h = here[p] if not h or often(h, "look", 0.3) then return end h.look = clothes(look) everybody(p, "look", p.UserId, h.look) end
function DO.hit(p, id, kind, k)
  local h, hurt = here[p], type(kind) == "string" and HURT[kind] if not h or not hurt or h.dead or not number(k) then return end
  local v, o = nil, nil for q, w in here do if q.UserId == id then v, o = q, w end end if not v or v == p or o.dead or not h.pos or not o.pos then return end
  local now, far = os.clock(), (h.pos - o.pos).Magnitude if now < o.safe or far > REACH[kind] or often(h, "hit", PAUSE[kind]) then return end
  h.safe = 0 k = math.clamp(k, 0, 1)
  if kind == "sling" then hurt += 24 * k elseif kind == "breaker" then hurt *= math.clamp(1 - (far - 6) / 13, 0.2, 1) * k end
  if not began(o, p) then h.began[v] = now end o.last[p] = now
  act:FireClient(v, "hurt", p.UserId, hurt, kind, began(h, v))
end
function DO.take(p, l) if not here[p] or not numbers(l) then return end for _, i in l do lead[i] = p end everybody(nil, "lead", p.UserId, l) end
function DO.free(p, l) if not here[p] or not numbers(l) then return end local o = {} for _, i in l do if lead[i] == p then lead[i] = nil table.insert(o, i) end end if #o > 0 then everybody(nil, "lead", 0, o) end end
-- Run into with a vehicle. The speed is no more than what the server has seen of it, and whoever was not in its way by then has
-- got out of it. Under 7 metres a second they only stagger; from there it costs 30 to 50, and only at 200 km/h (user) is it the end at once.
local FAST = 192 / 3.6 -- (200 on the clock, less what is lost on the way here)
function DO.ram(p, id, speed)
  local h = here[p] if not h or h.dead or not number(speed) or not h.pos or not h.car then return end
  local v, o = nil, nil for q, w in here do if q.UserId == id then v, o = q, w end end if not v or v == p or o.dead or not o.pos or o.car or o.ride then return end
  local now = os.clock() if now < o.safe then return end
  speed = math.min(math.abs(speed), h.top + 0.5, h.went * 1.5 + 2)
  local d, way = o.pos - h.pos, if h.speed < 0 then -1 else 1 local fx, fz = math.sin(h.head) * way, math.cos(h.head) * way
  local on, off = d.X * fx + d.Z * fz, math.abs(d.X * fz - d.Z * fx)
  if speed < 4.5 or on < -2.5 - speed * 0.06 or on > 4.5 + speed * 0.25 or off > 2 or math.abs(d.Y) > 2.2 or often(h, "ram" .. v.UserId, 1) then return end
  local hurt = if speed < 7 then 0 elseif speed < FAST then 30 + 20 * (speed - 7) / (FAST - 7) else 100
  h.safe = 0 if hurt > 0 then if not began(o, p) then h.began[v] = now end o.last[p] = now end
  act:FireClient(v, "rammed", p.UserId, hurt, { fx * speed, fz * speed }, began(h, v))
end
-- What has no driver: where it was last left, how it lies, how whole it is (src/game/fleet.js). The last word about each is kept for those who come later
function DO.car(p, id, l)
  local h = here[p] if not h or not number(id) or id % 1 ~= 0 or id < 1 or id > 400 or type(l) ~= "table" or #l ~= 20 then return end
  for i = 1, 20 do if not number(l[i]) then return end end
  local now = os.clock() h.purse = math.min(60, (h.purse or 60) + (now - (h.purseT or now)) * 40) h.purseT = now if h.purse < 1 then return end h.purse -= 1
  local k = table.clone(l) k[15] = -1 k[16] = 0 k[17] = 0 k[18] = 0 k[20] = 0
  local was = cars[id] if l[12] < 0 and was then for i = 1, 12 do k[i] = was[i] end end cars[id] = k
  everybody(if l[16] > 0 or l[12] < 0 then p else nil, "car", p.UserId, id, l)
end
-- A player's own vehicle where it has been left (src/game/online.js): which, how it looks, where; nil: it is being driven, or gone
function DO.own(p, l)
  local h = here[p] if not h then return end
  if l ~= nil then
    if type(l) ~= "table" or #l ~= 6 or often(h, "own", 0.3) then return end
    for i = 1, 6 do local v = l[i] if type(v) ~= "number" or v ~= v or math.abs(v) > (if i == 2 then 2e7 else 1e5) then return end end
    if l[1] % 1 ~= 0 or l[1] < 1 or l[2] % 1 ~= 0 or l[2] < 0 then return end
  end
  h.own = l everybody(p, "own", p.UserId, l)
end
-- A seat beside somebody who drives
function DO.ride(p, id, most)
  local h = here[p] if not h or h.dead or h.car or h.ride or not number(most) or often(h, "ride", 0.3) then return end
  local v, o = nil, nil for q, w in here do if q.UserId == id then v, o = q, w end end
  local seat = nil if v and v ~= p and o.car and not o.dead and h.pos and o.pos and (h.pos - o.pos).Magnitude < 9 and math.abs(o.speed or 0) < 6 then
    local full = {} for _, w in here do if w.ride and w.ride.id == id then full[w.ride.n] = true end end
    for n = 1, math.clamp(math.floor(most), 0, 6) do if not full[n] then seat = n break end end
  end
  if not seat then act:FireClient(p, "ride", p.UserId, 0, 0) return end
  h.ride = { id = id, n = seat } everybody(nil, "ride", p.UserId, id, seat)
end
function DO.off(p) local h = here[p] if h and h.ride then h.ride = nil everybody(p, "ride", p.UserId, 0, 0) end end
function DO.did(p, kind, l)
  local h = here[p] if not h or h.dead or type(kind) ~= "string" or not HURT[kind] or type(l) ~= "table" or (#l ~= 1 and #l ~= 7) or often(h, "did", 0.12) then return end
  for i = 1, #l do if not number(l[i]) then return end end
  for q, o in here do if q ~= p and h.pos and o.pos and (h.pos - o.pos).Magnitude < 120 then act:FireClient(q, "did", p.UserId, kind, l) end end
end
function DO.dead(p, by)
  local h = here[p] if not h or h.dead then return end h.dead = true DO.off(p) everybody(p, "died", p.UserId)
  for q, o in here do if q.UserId == by and q ~= p and h.last[q] and os.clock() - h.last[q] < LAST then act:FireClient(q, "killed", p.UserId, h.name, began(h, q)) end end
  for q, o in here do o.began[p] = nil o.last[p] = nil end h.began = {} h.last = {}
end
function DO.alive(p) local h = here[p] if h and h.dead then h.dead = false h.safe = os.clock() + SAFE end end
act.OnServerEvent:Connect(function(p, what, a, b, c) local f = type(what) == "string" and DO[what] if f then f(p, a, b, c) end end)
move.OnServerEvent:Connect(function(p, b)
  local h = here[p] if not h or type(b) ~= "buffer" or buffer.len(b) ~= 72 or often(h, "move", 0.05) then return end
  for i = 0, 17 do local v = buffer.readf32(b, i * 4) if v ~= v or math.abs(v) > 2e7 then return end end
  local x, y, z = buffer.readf32(b, 0), buffer.readf32(b, 4), buffer.readf32(b, 8) if not (number(x) and number(y) and number(z)) then return end
  -- how fast it is said to go (the most of the last moment), and how fast it has really gone
  local now, at = os.clock(), Vector3.new(x, y, z) local dt = math.max(now - h.heard, 0.05)
  h.speed = buffer.readf32(b, 16) h.head = buffer.readf32(b, 12) h.car = buffer.readf32(b, 32) > 0 h.top = math.max(math.min(math.abs(h.speed), 66), h.top - 20 * dt)
  h.went = math.max(if h.pos then math.min((at - h.pos).Magnitude / dt, 80) else 0, (h.went or 0) - 20 * dt) h.heard = now
  if not often(h, "choose", 1) then choose() end
  h.pos = at for q in here do if q ~= p then move:FireClient(q, p.UserId, b) end end
end)
folk.OnServerEvent:Connect(function(p, b)
  local h = here[p] if not h or type(b) ~= "buffer" or buffer.len(b) > 870 or buffer.len(b) % 21 ~= 0 or often(h, "folk", 0.05) then return end
  for q in here do if q ~= p then folk:FireClient(q, p.UserId, b) end end
end)
-- ปืนหักคอ for Robux: the number of the product is in BreakerProduct (place.mjs); 0: it is not for sale that way
local product, bought = home:FindFirstChild("BreakerProduct"), nil if store then local ok, s = pcall(Stores.GetDataStore, Stores, "SchoolboundBought1") bought = if ok then s else nil end
local function owns(p) if not bought then return end for try = 1, 3 do local ok, v = pcall(bought.GetAsync, bought, "u" .. p.UserId) if ok then if type(v) == "table" and v.breaker then p:SetAttribute("Breaker", true) end return end task.wait(try) end end
if product and product.Value > 0 then
  Players.PlayerAdded:Connect(owns) for _, p in Players:GetPlayers() do task.spawn(owns, p) end
  Market.ProcessReceipt = function(r)
    local later, done = Enum.ProductPurchaseDecision.NotProcessedYet, Enum.ProductPurchaseDecision.PurchaseGranted
    if r.ProductId ~= product.Value or not bought then return later end
    if not pcall(bought.SetAsync, bought, "u" .. r.PlayerId, { breaker = tostring(r.PurchaseId) }) then return later end
    local p = Players:GetPlayerByUserId(r.PlayerId) if p then p:SetAttribute("Breaker", true) if here[p] then act:FireClient(p, "owned", p.UserId) end end
    return done
  end
end
folk.Parent = home move.Parent = home act.Parent = home
Players.PlayerRemoving:Connect(function(p) if here[p] then here[p] = nil if host == p then host = nil end let(p) choose() for _, o in here do o.began[p] = nil o.last[p] = nil end everybody(p, "leave", p.UserId) end end)
Players.PlayerRemoving:Connect(function(p) write(p) kept[p] = nil changed[p] = nil ready[p] = nil end)
game:BindToClose(function() for _, p in Players:GetPlayers() do task.spawn(write, p) end task.wait(2) end)
while true do task.wait(45) for _, p in Players:GetPlayers() do write(p) end end
