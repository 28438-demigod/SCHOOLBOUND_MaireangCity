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
  for _, k in { "sex", "outfit", "skin", "hair" } do local v = l[k] if type(v) == "string" and #v <= 16 then o[k] = v end end o.glasses = l.glasses == true return o
end
-- a name others will read goes through Roblox's filter; one it does not like gives way to the name the player has on Roblox
local function named(p, s)
  if type(s) ~= "string" or #s == 0 or #s > 80 then return p.DisplayName end
  local ok, t = pcall(function() return Text:FilterStringAsync(s, p.UserId):GetNonChatStringForBroadcastAsync() end)
  return if ok and type(t) == "string" and not string.find(t, "#", 1, true) then t else p.DisplayName
end
local function often(h, k, gap) local t = os.clock() if t - (h.t[k] or -99) < gap then return true end h.t[k] = t return false end
local function began(a, v) local t = a.began[v] return t ~= nil and os.clock() - t < BEGAN end -- did a begin with v?
local DO = {}
function DO.join(p, name, look)
  if here[p] then return end
  local said = named(p, name) if not p.Parent or here[p] then return end
  local h = { name = said, look = clothes(look), t = {}, began = {}, last = {}, dead = false, safe = os.clock() + SAFE }
  for q, o in here do act:FireClient(p, "join", q.UserId, o.name, o.look, false) end
  here[p] = h everybody(p, "join", p.UserId, h.name, h.look, true)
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
function DO.did(p, kind, l)
  local h = here[p] if not h or h.dead or type(kind) ~= "string" or not HURT[kind] or type(l) ~= "table" or (#l ~= 1 and #l ~= 7) or often(h, "did", 0.12) then return end
  for i = 1, #l do if not number(l[i]) then return end end
  for q, o in here do if q ~= p and h.pos and o.pos and (h.pos - o.pos).Magnitude < 120 then act:FireClient(q, "did", p.UserId, kind, l) end end
end
function DO.dead(p, by)
  local h = here[p] if not h or h.dead then return end h.dead = true everybody(p, "died", p.UserId)
  for q, o in here do if q.UserId == by and q ~= p and h.last[q] and os.clock() - h.last[q] < LAST then act:FireClient(q, "killed", p.UserId, h.name, began(h, q)) end end
  for q, o in here do o.began[p] = nil o.last[p] = nil end h.began = {} h.last = {}
end
function DO.alive(p) local h = here[p] if h and h.dead then h.dead = false h.safe = os.clock() + SAFE end end
act.OnServerEvent:Connect(function(p, what, a, b, c) local f = type(what) == "string" and DO[what] if f then f(p, a, b, c) end end)
move.OnServerEvent:Connect(function(p, b)
  local h = here[p] if not h or type(b) ~= "buffer" or buffer.len(b) ~= 68 or often(h, "move", 0.05) then return end
  for i = 0, 16 do local v = buffer.readf32(b, i * 4) if v ~= v or math.abs(v) > 2e7 then return end end
  local x, y, z = buffer.readf32(b, 0), buffer.readf32(b, 4), buffer.readf32(b, 8) if not (number(x) and number(y) and number(z)) then return end
  h.pos = Vector3.new(x, y, z) for q in here do if q ~= p then move:FireClient(q, p.UserId, b) end end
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
move.Parent = home act.Parent = home
Players.PlayerRemoving:Connect(function(p) if here[p] then here[p] = nil for _, o in here do o.began[p] = nil o.last[p] = nil end everybody(p, "leave", p.UserId) end end)
Players.PlayerRemoving:Connect(function(p) write(p) kept[p] = nil changed[p] = nil ready[p] = nil end)
game:BindToClose(function() for _, p in Players:GetPlayers() do task.spawn(write, p) end task.wait(2) end)
while true do task.wait(45) for _, p in Players:GetPlayers() do write(p) end end
