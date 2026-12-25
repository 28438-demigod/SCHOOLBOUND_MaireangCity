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
Players.PlayerRemoving:Connect(function(p) write(p) kept[p] = nil changed[p] = nil ready[p] = nil end)
game:BindToClose(function() for _, p in Players:GetPlayers() do task.spawn(write, p) end task.wait(2) end)
while true do task.wait(45) for _, p in Players:GetPlayers() do write(p) end end
