--!nocheck
-- The first thing a player sees (LocalScript in ReplicatedFirst: it runs before the rest of the place has come): the game's logo,
-- a bar, and what is being done. client.client.luau says how far it is (Far, Doing) and takes the page away (Done).
local First, Players, Run = game:GetService("ReplicatedFirst"), game:GetService("Players"), game:GetService("RunService")
local pg = Players.LocalPlayer:WaitForChild("PlayerGui")
local function make(class, props, parent) local o = Instance.new(class) for k, v in props do o[k] = v end o.Parent = parent return o end
local function rgb(r, g, b) return Color3.fromRGB(r, g, b) end
local page = Instance.new("ScreenGui") page.Name = "SchoolboundLoading" page.IgnoreGuiInset = true page.ResetOnSpawn = false page.DisplayOrder = 100 page.ZIndexBehavior = Enum.ZIndexBehavior.Sibling
pcall(function() page.ScreenInsets = Enum.ScreenInsets.None end)
page:SetAttribute("Since", os.clock()) page:SetAttribute("Far", 0) page:SetAttribute("Doing", "กำลังโหลดแมพ...")
local all = make("Frame", { Name = "All", Size = UDim2.fromScale(1, 1), BackgroundColor3 = rgb(255, 255, 255), BorderSizePixel = 0 }, page)
make("UIGradient", { Rotation = 90, Color = ColorSequence.new(rgb(24, 38, 92), rgb(8, 11, 26)) }, all)
-- the logo
local HEAD, WHOLE, INK = "__HEAD__", "__WHOLE__", "__INK__"
local lw, lh = string.match(HEAD, "(%d+) (%d+)") lw, lh = tonumber(lw), tonumber(lh)
local logo = make("Frame", { Name = "Logo", AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.42), Size = UDim2.fromScale(0.56, 0.5), BackgroundTransparency = 1 }, all)
make("UIAspectRatioConstraint", { AspectRatio = lw / lh }, logo)
local drawn = make("Frame", { Name = "Drawn", Size = UDim2.fromScale(1, 1), BackgroundTransparency = 1 }, logo)
for z, text in { WHOLE, INK } do
  local colour = if z == 1 then rgb(255, 255, 255) else rgb(0, 0, 0)
  for x, y, w, h in string.gmatch(text, "(%d+) (%d+) (%d+) (%d+)") do
    make("Frame", { BorderSizePixel = 0, BackgroundColor3 = colour, ZIndex = z, Position = UDim2.fromScale(x / lw, y / lh), Size = UDim2.new(w / lw, 1, h / lh, 1) }, drawn) -- (a pixel more: no gaps between them)
  end
end
local PICTURE = "__PICTURE__"
local fine = if PICTURE ~= "" then make("ImageLabel", { Name = "Picture", Size = UDim2.fromScale(1, 1), BackgroundTransparency = 1, Image = "rbxassetid://" .. PICTURE, ImageTransparency = 0.98, ZIndex = 2 }, logo) else nil
-- under it "Loading..." and "Loading.." by turns (from the left, so that only the dot comes and goes)
local dots = make("TextLabel", { Name = "Loading", AnchorPoint = Vector2.new(0, 0), Position = UDim2.new(0.5, -62, 0.66, 0), Size = UDim2.fromOffset(160, 34), BackgroundTransparency = 1, TextColor3 = rgb(255, 255, 255), TextSize = 28, TextXAlignment = Enum.TextXAlignment.Left, Font = Enum.Font.SourceSansBold, Text = "Loading..." }, all)
-- the bar
local doing = make("TextLabel", { Name = "Doing", AnchorPoint = Vector2.new(0.5, 1), Position = UDim2.new(0.5, 0, 0.82, -8), Size = UDim2.new(0.8, 0, 0, 24), BackgroundTransparency = 1, TextColor3 = rgb(214, 222, 255), TextSize = 17, Font = Enum.Font.SourceSans, Text = "" }, all)
local rail = make("Frame", { Name = "Rail", AnchorPoint = Vector2.new(0.5, 0), Position = UDim2.fromScale(0.5, 0.82), Size = UDim2.new(0.42, 0, 0, 8), BackgroundColor3 = rgb(255, 255, 255), BackgroundTransparency = 0.82, BorderSizePixel = 0 }, all) make("UICorner", { CornerRadius = UDim.new(1, 0) }, rail)
local bar = make("Frame", { Name = "Bar", Size = UDim2.fromScale(0, 1), BackgroundColor3 = rgb(255, 205, 64), BorderSizePixel = 0 }, rail) make("UICorner", { CornerRadius = UDim.new(1, 0) }, bar)
make("TextLabel", { Name = "Version", AnchorPoint = Vector2.new(1, 1), Position = UDim2.new(1, -24, 1, -12), Size = UDim2.fromOffset(160, 18), BackgroundTransparency = 1, TextColor3 = rgb(140, 152, 200), TextSize = 13, TextXAlignment = Enum.TextXAlignment.Right, Font = Enum.Font.SourceSans, Text = "รุ่น __VERSION__" }, all)
page.Parent = pg
pcall(function() pg.ScreenOrientation = Enum.ScreenOrientation.LandscapeSensor end)
pcall(function() First:RemoveDefaultLoadingScreen() end)
-- what goes wrong while it loads is shown here: whoever waits too long can send a photograph of it
local wrong = nil
pcall(function() game:GetService("LogService").MessageOut:Connect(function(text, kind) if kind == Enum.MessageType.MessageError and not wrong then wrong = string.sub(text, 1, 220) end end) end)
local trouble = make("TextLabel", { Name = "Trouble", AnchorPoint = Vector2.new(0.5, 0), Position = UDim2.new(0.5, 0, 0.82, 18), Size = UDim2.new(0.8, 0, 0, 44), BackgroundTransparency = 1, TextColor3 = rgb(255, 160, 150), TextSize = 13, TextWrapped = true, Font = Enum.Font.SourceSans, Text = "" }, all)
local since, far, link, gone, fading = os.clock(), 0, nil, nil, {}
link = Run.RenderStepped:Connect(function(dt)
  local want = math.clamp(page:GetAttribute("Far") or 0, 0, 1)
  far += (want - far) * math.min(1, dt * 6) bar.Size = UDim2.fromScale(far, 1)
  local s = math.floor(os.clock() - since) doing.Text = (page:GetAttribute("Doing") or "") .. (if s >= 8 then " (" .. s .. " วินาที)" else "")
  if s >= 20 and wrong and trouble.Text == "" then trouble.Text = "โหลดไม่ผ่าน ถ่ายรูปหน้านี้ส่งได้เลย: " .. wrong end
  dots.Text = if math.floor(os.clock() * 2) % 2 == 0 then "Loading..." else "Loading.."
  if not fine then logo.Rotation = math.sin(os.clock() * 1.3) * 0.5 end -- (one picture is easy to turn, hundreds of pieces are not)
  if fine and fine.IsLoaded then fine.ImageTransparency = math.max(0, fine.ImageTransparency - dt * 4) if fine.ImageTransparency == 0 then drawn:Destroy() fine = nil end end -- (not there, or not allowed here: the drawn one stays)
  if page:GetAttribute("Done") then -- (everything fades together)
    if not gone then gone = 0 bar.Size = UDim2.fromScale(1, 1) if fine and fine.ImageTransparency > 0.5 then fine:Destroy() fine = nil end
      for _, o in page:GetDescendants() do if o:IsA("GuiObject") then local k = if o:IsA("ImageLabel") then "ImageTransparency" elseif o:IsA("TextLabel") then "TextTransparency" else "BackgroundTransparency" if o[k] < 1 then table.insert(fading, { o, k, o[k] }) end end end
    end
    gone = math.min(1, gone + dt / 0.4) for _, q in fading do q[1][q[2]] = q[3] + (1 - q[3]) * gone end
    if gone == 1 then link:Disconnect() page:Destroy() end
  end
end)
