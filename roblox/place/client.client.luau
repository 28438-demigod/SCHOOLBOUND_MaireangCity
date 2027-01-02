--!nocheck
-- Runs on the player's own device: puts the parts of the game together and starts it. (LocalScript in StarterPlayerScripts)
-- Whoever plays alone has the whole school to themself. In the online game the players see and meet each other (lib/net.luau).
-- What the others are told goes through the server (server.server.luau).
local RunService, UIS, Http, Gui = game:GetService("RunService"), game:GetService("UserInputService"), game:GetService("HttpService"), game:GetService("GuiService")
local Players, Lighting, SoundService, Storage = game:GetService("Players"), game:GetService("Lighting"), game:GetService("SoundService"), game:GetService("ReplicatedStorage")
local StarterGui, Text = game:GetService("StarterGui"), game:GetService("TextService")
local me = Players.LocalPlayer
local home = Storage:WaitForChild("Schoolbound")
local function module(name) return require(home:WaitForChild((string.gsub(name, "/", "_")))) end

-- Roblox's own list of players, backpack and health are not wanted (the menu button stays)
task.spawn(function() for _, k in { "PlayerList", "Backpack", "Health", "EmotesMenu", "Chat" } do for _ = 1, 8 do if pcall(StarterGui.SetCoreGuiEnabled, StarterGui, Enum.CoreGuiType[k], false) then break end task.wait(0.5) end end end)
pcall(function() me:WaitForChild("PlayerScripts") end)
pcall(function() Gui.TouchControlsEnabled = false end)

-- the screen: one ScreenGui, right to the edges
local pg = me:WaitForChild("PlayerGui")
local screen = Instance.new("ScreenGui") screen.Name = "Schoolbound" screen.IgnoreGuiInset = true screen.ResetOnSpawn = false screen.ZIndexBehavior = Enum.ZIndexBehavior.Sibling screen.DisplayOrder = 10
pcall(function() screen.ScreenInsets = Enum.ScreenInsets.None end) screen.Parent = pg
pcall(function() pg.ScreenOrientation = Enum.ScreenOrientation.LandscapeSensor end)
-- Three empty frames to measure with, all in the numbers Roblox gives for a finger too: the whole screen, what of it is
-- free of notches and round corners, and what of the bar at the top Roblox's own buttons leave free.
local function sheet(gui) local f = Instance.new("Frame") f.Name = "Measure" f.BackgroundTransparency = 1 f.Size = UDim2.fromScale(1, 1) f.ZIndex = -1000 f.Parent = gui return f end
local function probe(name, insets) local g = Instance.new("ScreenGui") g.Name = name g.ResetOnSpawn = false g.DisplayOrder = -10 local known = pcall(function() g.ScreenInsets = Enum.ScreenInsets[insets] end) local f = sheet(g) g.Parent = pg return f, known end
local all, area, bar, barKnown = sheet(screen), probe("SafeArea", "DeviceSafeInsets"), nil, false bar, barKnown = probe("TopBar", "TopbarSafeInsets")
-- the page with the logo (place/loading.client.luau put it up long before this runs): how far it is, and in what time what was done
local page, clock0 = pg:FindFirstChild("SchoolboundLoading"), os.clock()
local times = { { "แมพ", clock0 - (page and page:GetAttribute("Since") or clock0) } }
local function took(what) local t = os.clock() table.insert(times, { what, t - clock0 }) clock0 = t end
local function told(k, text) if page then page:SetAttribute("Far", k) if text then page:SetAttribute("Doing", text) end end end
local breath = os.clock() local function breathe() if os.clock() - breath > 0.03 then task.wait() breath = os.clock() end end
local wait1 = if page then nil else Instance.new("TextLabel") if wait1 then wait1.Size = UDim2.fromScale(1, 1) wait1.BackgroundColor3 = Color3.fromRGB(10, 14, 32) wait1.TextColor3 = Color3.new(1, 1, 1) wait1.TextSize = 24 wait1.Text = "SCHOOLBOUND: MAIREANG CITY" wait1.ZIndex = 1000 wait1.Parent = screen end
task.wait()

-- what is kept: the server has it (server.server.luau); a copy here answers at once
local ask, put = home:WaitForChild("Load"), home:WaitForChild("Save")
local kept, asked = {}, false task.spawn(function() local ok, t = pcall(function() return ask:InvokeServer() end) if ok and type(t) == "table" then kept = t end asked = true end) -- (meanwhile the code is read)

local camera = workspace.CurrentCamera camera.CameraType = Enum.CameraType.Scriptable
local stage = Instance.new("Folder") stage.Name = "School" stage.Parent = workspace
local function one(parent, class) local o = parent:FindFirstChildOfClass(class) if not o then o = Instance.new(class) o.Parent = parent end return o end
local terrain = workspace.Terrain
-- (how the light looks: render.luau sets the rest hour by hour)
pcall(function() Lighting.LightingStyle = Enum.LightingStyle.Soft Lighting.PrioritizeLightingQuality = true end) -- (shadows with edges; render.luau lets them go on a slow phone)
pcall(function() Lighting.AmbientOcclusionIntensity = 0.5 end) -- (corners a little darker, where Roblox can do it)
pcall(function() Lighting.GeographicLatitude = 24 Lighting.ShadowSoftness = 0.25 Lighting.EnvironmentDiffuseScale = 0.3 Lighting.EnvironmentSpecularScale = 0.45 local b = one(Lighting, "BloomEffect") b.Intensity = 0.15 b.Size = 16 b.Threshold = 2.2 local s = one(Lighting, "SunRaysEffect") s.Intensity = 0.03 s.Spread = 0.6 end)
local X = {
  Instance = Instance, Enum = Enum, Color3 = Color3, Vector3 = Vector3, Vector2 = Vector2, CFrame = CFrame, UDim = UDim, UDim2 = UDim2, Font = Font, ColorSequence = ColorSequence, ColorSequenceKeypoint = ColorSequenceKeypoint,
  Path2DControlPoint = Path2DControlPoint, NumberSequence = NumberSequence, NumberSequenceKeypoint = NumberSequenceKeypoint, NumberRange = NumberRange, Rect = Rect,
  stage = stage, camera = camera, Lighting = Lighting, atmosphere = one(Lighting, "Atmosphere"), clouds = one(terrain, "Clouds"), colour = one(Lighting, "ColorCorrectionEffect"),
  bulk = function(parts, places) workspace:BulkMoveTo(parts, places, Enum.BulkMoveMode.FireCFrameChanged) end
}
local t0 = os.clock()
local margins = { 0, 0, 0, 0, 66 }
local touch = UIS.TouchEnabled and not (UIS.MouseEnabled and UIS.KeyboardEnabled)
pcall(function() if UIS.TouchEnabled and UIS.PreferredInput == Enum.PreferredInput.Touch then touch = true end end)
local P = {
  CFrame = CFrame, Vector3 = Vector3, now = function() return (os.clock() - t0) * 1000 end, time = os.time, warn = warn, touch = touch,
  JSONDecode = function(s) return Http:JSONDecode(s) end, JSONEncode = function(o) return Http:JSONEncode(o) end,
  size = function() local v = all.AbsoluteSize if v.X < 50 then v = camera.ViewportSize end return math.max(320, v.X), math.max(200, v.Y) end,
  load = function(k) return kept[k] end, save = function(k, v) if kept[k] ~= v then kept[k] = v put:FireServer(k, v) end end,
  Instance = Instance, soundHome = SoundService, rbx = X, studs = 1 / 0.28,
  version = "__VERSION__", said = {}, meter = {},
  owner = function() return me:GetAttribute("SchoolboundOwner") == true end,
  info = function() return { touch = UIS.TouchEnabled, mouse = UIS.MouseEnabled, keys = UIS.KeyboardEnabled, safe = margins } end,
  reload = function() pcall(function() game:GetService("TeleportService"):Teleport(game.PlaceId, me) end) end, -- (back to the first page: come in again)
  -- the shapes of the map (tools/models.mjs), and fetching some of them: f(part, whether it came)
  models = function() local f = home:FindFirstChild("Models") return if f and #f:GetChildren() > 0 then f else nil end,
  fetch = function(parts, f)
    local of = {} for _, p in parts do local id = string.match(p.MeshId, "%d+") or "" of[id] = of[id] or {} table.insert(of[id], p) end
    local done = {} local function told_(id, ok) for _, p in of[id] or {} do if not done[p] then done[p] = true pcall(f, p, ok) end end end
    local left = 0 for i = 1, #parts, 30 do left += 1 local some = table.move(parts, i, math.min(#parts, i + 29), 1, {})
      task.spawn(function()
        pcall(function() game:GetService("ContentProvider"):PreloadAsync(some, function(id, how) told_(string.match(tostring(id), "%d+") or "", how == Enum.AssetFetchStatus.Success) end) end)
        for _, p in some do if not done[p] then done[p] = true local ok, how = pcall(function() return game:GetService("ContentProvider"):GetAssetFetchStatus(p.MeshId) end) pcall(f, p, ok and how == Enum.AssetFetchStatus.Success) end end -- (nothing was said of it)
      end) end
  end,
  lock = function(on) UIS.MouseBehavior = if on then Enum.MouseBehavior.LockCenter else Enum.MouseBehavior.Default UIS.MouseIconEnabled = not on end
}
-- the other players
do
  local ok, move, act, folk = pcall(function() local m, a, f = home:WaitForChild("Move", 15), home:WaitForChild("Act", 15), home:WaitForChild("Folk", 15) assert(m and a and f) return m, a, f end)
  if ok then
    local Market, Chat = game:GetService("MarketplaceService"), game:GetService("TextChatService")
    local product, price = home:FindFirstChild("BreakerProduct"), nil product = if product then product.Value else 0
    if product > 0 then task.spawn(function() for turn = 1, 3 do local good, i = pcall(Market.GetProductInfo, Market, product, Enum.InfoType.Product) if good and i then price = i.PriceInRobux return end task.wait(10 * turn) end end) end
    local told
    P.net = {
      move = function(b) move:FireServer(b) end, act = function(...) act:FireServer(...) end,
      folk = function(b) folk:FireServer(b) end, time = function() return workspace:GetServerTimeNow() end, me = function() return me.UserId end,
      on = function(f) told = f folk.OnClientEvent:Connect(function(id, b) f("folk", id, b) end) move.OnClientEvent:Connect(function(id, b) f("at", id, b) end) act.OnClientEvent:Connect(f) end,
      owns = function() return me:GetAttribute("Breaker") == true end, robux = function() return price end,
      buy = function() pcall(Market.PromptProductPurchase, Market, me, product) end,
      -- is that place on the screen under the chat's window?
      over = function(at)
        if not told then return false end
        local good, yes = pcall(function() local w = Chat.ChatWindowConfiguration local p, s = w.AbsolutePosition, w.AbsoluteSize return StarterGui:GetCore("ChatActive") and at.X >= p.X and at.X <= p.X + s.X and at.Y >= p.Y and at.Y <= p.Y + s.Y end) return good and yes == true
      end,
      -- Roblox's own chat, which Roblox filters: shut to begin with (its button is at the top); what is said also shows over the head
      chat = function()
        task.spawn(function() for _ = 1, 8 do if pcall(StarterGui.SetCoreGuiEnabled, StarterGui, Enum.CoreGuiType.Chat, true) then break end task.wait(0.5) end task.wait(1) pcall(StarterGui.SetCore, StarterGui, "ChatActive", false) end)
        pcall(function() Chat.MessageReceived:Connect(function(m) local s = m.TextSource if s and s.UserId ~= me.UserId and told then told("say", s.UserId, m.Text) end end) end)
      end
    }
  end
end
local R = module("lib/rt")
local M = setmetatable({}, { __index = function(t, k) local v = {} rawset(t, k, v) return v end })
local seen = {} R.report = function(e) local s = if type(e) == "table" then R.S(e) else tostring(e) local q = seen[s] if q then q[2] += 1 return end q = { s, 1 } seen[s] = q table.insert(P.said, q) warn("[Schoolbound] " .. s) end
local W = module("lib/host")(R, P)
for _, n in { "style", "words", "logo" } do M["game/" .. n].text = module("game/" .. n) end
local order = module("lib/order")(P.JSONDecode(module("game/order")))
told(0.04, "กำลังเปิดเกม...")
for i, n in order do
  told(0.04 + 0.16 * i / #order) breathe()
  local f = module(n)
  if n == "lib/dom" then f(R, M, W) W.listen(M["lib/dom"]) elseif type(f) == "function" then f(R, M, W) end
end
took("โค้ด") if not asked then told(0.2, "กำลังเปิดเซฟ...") while not asked do task.wait() end end took("เซฟ") P.times = times
local gui, input, boot = M["lib/gui"], M["lib/input"], M["lib/boot"]
-- the sounds: the one file with the game's own recordings, if its number is known; and which of Roblox's are there
do
  local sounds, file = M["lib/sounds"], home:FindFirstChild("SoundFile")
  -- (the file is used once Roblox has really given it: a place it has not been shared with keeps the sounds of Roblox)
  local function take()
    local v = file.Value if v <= 0 then sounds.use(0) return end
    task.spawn(function()
      for turn = 1, 3 do
        local q, bad = Instance.new("Sound"), false q.SoundId = "rbxassetid://" .. string.format("%.0f", v)
        local ok = pcall(function() game:GetService("ContentProvider"):PreloadAsync({ q }, function(_, how) if how ~= Enum.AssetFetchStatus.Success then bad = true end end) end)
        q:Destroy() if file.Value ~= v then return end
        if ok and not bad then sounds.use(v) pcall(M["core/audio"].again) return end
        task.wait(20 * turn)
      end
    end)
  end
  if file then take() file:GetPropertyChangedSignal("Value"):Connect(take) end
  task.spawn(function() while not P.up do task.wait(0.5) end -- (not while there is so much else to fetch)
    local l = {} for i, id in sounds.all() do l[i] = Instance.new("Sound") l[i].SoundId = id end
    local n = 0 pcall(function() game:GetService("ContentProvider"):PreloadAsync(l, function(id, how) if how == Enum.AssetFetchStatus.Failure or how == Enum.AssetFetchStatus.TimedOut then n += 1 sounds.missing(id) end end) end)
    for _, q in l do q:Destroy() end if n > 0 then pcall(M["core/audio"].again) end
  end)
end

-- the surfaces drawn for the game (MaterialService has them, tools/surfaces.py): each is laid over Roblox's own material once its
-- pictures have really come. Where they do not, all stays as Roblox makes it.
task.spawn(function() -- (beside the rest: whatever goes wrong here, the game starts)
  local Service, Content, Scene = game:GetService("MaterialService"), game:GetService("ContentProvider"), M["lib/scene"]
  P.surfaces = { 0, 0 }
  local function came(list) local bad = #list == 0 local ok = pcall(function() Content:PreloadAsync(list, function(_, how) if how ~= Enum.AssetFetchStatus.Success then bad = true end end) end) return ok and not bad end
  local function lay(m, name)
    pcall(function() Service:SetBaseMaterialOverride(m, name) end)
    local ok, now = pcall(function() return Service:GetBaseMaterialOverride(m) end) if ok and now == name then return end
    Scene.cover(m, name, function() task.wait() end) -- (part by part, where it may not be said once for all)
  end
  local function try(what, f) P.surfaces[2] += 1 task.spawn(function() for turn = 1, 4 do if came(what) then P.surfaces[1] += 1 local ok, e = pcall(f) if not ok then R.report(e) end return end task.wait(15 * turn) end end) end
  for _, v in Service:GetChildren() do
    if v.Name == "Surfaces" and v:IsA("StringValue") then
      for _, q in string.split(v.Value, ";") do local name, number, a, b, own = table.unpack(string.split(q, "|"))
        local mat = nil for _, m in Enum.Material:GetEnumItems() do if m.Value == tonumber(number) then mat = m end end
        if mat and b then try({ a, b }, function() if own ~= "" then M["lib/render"].have(own) else lay(mat, name) end end) end end
    elseif (v.Name == "Shade" or v.Name == "Blob") and v.Value ~= "" then try({ v.Value }, function() M["lib/render"].have(string.lower(v.Name), v.Value) end)
    elseif v.Name == "Dirt" and v.Value ~= "" then try({ v.Value }, function() while not Scene.ready do task.wait(0.5) end Scene.dirt(v.Value, function() task.wait() end) end) end
  end
end)

-- something to write in
P.typed = function(box, node)
  box:GetPropertyChangedSignal("Text"):Connect(function() local most = tonumber(node.attrs.maxlength) or 24 local t = box.Text if utf8.len(t) and utf8.len(t) > most then t = string.sub(t, 1, utf8.offset(t, most + 1) - 1) box.Text = t end if node.value ~= t then node.value = t M["lib/dom"].fire(node, "input", {}) end end)
  box.Focused:Connect(function() node:focus() end) box.FocusLost:Connect(function() node:blur() end)
end
P.write = function(node) task.defer(function() local box = node.I and node.I.o if box and box.Parent and not box:IsFocused() then box:CaptureFocus() end end) end
-- how wide the letters are that Roblox really shows (found out beside the rest: until then the widths of the web hold)
task.spawn(function()
  local since = os.clock()
  local sign = M["lib/sign"] for _, f in sign.FONTS do if pcall(function() assert(#Text:GetFamilyInfoAsync(f).Faces > 0) end) then sign.KANIT = f break end end sign.SARABUN = sign.KANIT
  local known, lost = { {}, {} }, false
  local function ask1(t, bold) local q = Instance.new("GetTextBoundsParams") q.Font = sign.font(bold, true) q.Size = 100 q.Width = 1e5 q.Text = t local ok, v = pcall(Text.GetTextBoundsAsync, Text, q) if ok then known[if bold then 2 else 1][t] = v.X else lost = true end end
  local function ahead(list)
    ask1(list[1][1], false) if lost then return end -- (the first one brings the letters)
    local left = 0 for i, q in list do left += 1 task.spawn(function() ask1(q[1], q[2]) left -= 1 end) if i % 80 == 0 then task.wait() end end
    local t = os.clock() while left > 0 and os.clock() - t < 20 do task.wait() end if left > 0 then lost = true end
  end
  gui.learn(function(t, bold) return if lost then nil else known[if bold then 2 else 1][t] end, ahead)
  table.insert(times, { "ตัวอักษร (เบื้องหลัง)", os.clock() - since })
end)
local function safe()
  local a, A, p, s = all.AbsolutePosition, all.AbsoluteSize, area.AbsolutePosition, area.AbsoluteSize if A.X < 50 or s.X < 50 then return end
  local l, t, r, b = math.max(0, p.X - a.X), math.max(0, p.Y - a.Y), math.max(0, a.X + A.X - p.X - s.X), math.max(0, a.Y + A.Y - p.Y - s.Y)
  local free = 66 if barKnown and bar.AbsoluteSize.X > 50 then free = math.max(12, bar.AbsolutePosition.X - a.X - l + 8) end -- (where Roblox's own buttons end)
  gui.safe(l, t, r, b, free) margins[1], margins[2], margins[3], margins[4], margins[5] = l, t, r, b, free
end
local function turned() pcall(safe) input.anew() M["lib/dom"].fire(nil, "resize", {}) end
pcall(safe) for _, f in { all, area, bar } do for _, k in { "AbsoluteSize", "AbsolutePosition" } do f:GetPropertyChangedSignal(k):Connect(turned) end end

local function text(name) local m = home:FindFirstChild("world_" .. name) return m and require(m) end
local function whole(name) local s, k = text(name), 1 while true do local more = text(name .. k) if not more then return s end s ..= more k += 1 end end
local function draw() local ok, e = pcall(gui.draw, screen, P.now()) if not ok then R.report(e) end end
P.loading = function(k, text) told(0.2 + 0.78 * k, text) end
local begun, why = xpcall(boot.boot, function(e) return tostring(if type(e) == "table" then R.S(e) else e) .. "\n" .. debug.traceback() end, { text = text, Render = M["lib/render"].start(whole) }, function() if page then breathe() return end draw() if wait1 then wait1:Destroy() wait1 = nil end task.wait() end)
P.loading = nil P.up = true took("โรงเรียน")
if begun and page then draw() told(1, "พร้อมแล้ว") task.delay(0.1, function() page:SetAttribute("Done", true) end) elseif page then page:Destroy() end
if not begun then -- (whoever sees this can send a photograph of it)
  warn("[Schoolbound] " .. why)
  local l = Instance.new("TextLabel") l.Size = UDim2.fromScale(1, 1) l.BackgroundColor3 = Color3.fromRGB(10, 14, 32) l.TextColor3 = Color3.new(1, 1, 1) l.TextSize = 14 l.TextWrapped = true l.ZIndex = 1000 l.TextXAlignment = Enum.TextXAlignment.Left l.Text = "เปิดเกมไม่สำเร็จ ถ่ายรูปหน้านี้ส่งมาได้เลย (รุ่น " .. P.version .. ")\n" .. string.sub(why, 1, 900) l.Parent = screen
  return
end
input.connect(UIS, all, function() return Gui.MenuIsOpen end, function(x) -- (beside what Roblox's own buttons leave free of the bar?)
  if not barKnown or bar.AbsoluteSize.X < 50 then return x < margins[1] + 66 end local a = bar.AbsolutePosition.X - all.AbsolutePosition.X return x < a or x > a + bar.AbsoluteSize.X
end)
-- (the strips by which a finger's place is checked: nobody sees them, and nothing stops at them)
pcall(function() for axis, n in { X = 40, Y = 20 } do for i = 0, n - 1 do
  local f = sheet(screen) f.Name = "Strip" if axis == "X" then f.Position = UDim2.fromScale(i / n, 0) f.Size = UDim2.fromScale(1 / n, 1) else f.Position = UDim2.fromScale(0, i / n) f.Size = UDim2.fromScale(1, 1 / n) end
  f.InputBegan:Connect(function(o) input.strip(o, all, axis, i / n, (i + 1) / n) end)
end end end)
-- Roblox's own menu is opened: the game waits too
pcall(function() Gui.MenuOpened:Connect(function() local G = M["core/game"].G input.leave() if G.running and G.ui and not G.ui.modal then G.ui:openPause() end end) end)
P.setSound = function(n) M["lib/sounds"].use(n) pcall(M["core/audio"].again) local e = home:FindFirstChild("SetSoundFile") if e then e:FireServer(n) end end
local count = { n = 0, t = 0, a = 0, b = 0, long = 0 }
RunService:BindToRenderStep("Schoolbound", Enum.RenderPriority.Camera.Value + 1, function(dt)
  local a = os.clock() local ok, e = pcall(boot.frame, dt) if not ok then R.report(e) W.requestAnimationFrame(nil, M["main"].loop) end
  local b = os.clock() input.frame() draw() local c = os.clock()
  local m, q = P.meter, count q.n += 1 q.t += dt q.a += b - a q.b += c - b if dt > q.long then q.long = dt end
  if q.t >= 1 then m.fps = q.n / q.t m.low = 1 / q.long m.game = q.a / q.n * 1000 m.draw = q.b / q.n * 1000 q.n, q.t, q.a, q.b, q.long = 0, 0, 0, 0, 0 end
end)
