-- Made from the web game's src/game/state.js by roblox/tools/build.mjs. Change that file, not this one.
--!nocheck
--!nolint
return function(R, M, W)
local E = M["game/state"]
local len, ix, T, S, add, iter, nan = R.len, R.ix, R.T, R.S, R.add, R.iter, 0 / 0
local function round(x) return math.floor(x + 0.5) end
local function trunc(x) return x < 0 and math.ceil(x) or math.floor(x) end
local function hypot(a, b) return math.sqrt(a * a + b * b) end
local random = R.random
  local memSave
  local KEY = "sbmc_save_v1"
  local online = false
  local function useSave(self, on)
    online = on
    KEY = if T(on) then "sbmc_online_v1" else "sbmc_save_v1"
    memSave = nil
  end
  E.useSave = useSave
  local SET_KEY = "sbmc_settings_v1"
  local DEFAULT_SETTINGS = R.ord({
    sensitivity = 1,
    invertY = false,
    fullscreen = true,
    fov = 75,
    quality = "auto",
    volume = 0.8,
    music = 0.5,
    sfx = 0.9,
    timeScale = 0.25,
    alwaysDay = true,
    headBob = true,
    showHelp = true,
    touchLayout = "default",
    v = 2
  }, "sensitivity|invertY|fullscreen|fov|quality|volume|music|sfx|timeScale|alwaysDay|headBob|showHelp|touchLayout|v")
  E.DEFAULT_SETTINGS = DEFAULT_SETTINGS
  local function newState(self, look)
    if look == nil then
      look = {}
    end
    return R.nul({
      version = 1,
      created = W.Date:now(),
      name = if T(look.name) then look.name else "นักเรียนใหม่",
      cls = if T(look.cls) then look.cls else "4/1",
      look = R.O_assign({ outfit = "white", skin = "tan", hair = "spiky", sex = "m" }, look),
      money = 120,
      day = 0,
      minute = 435,
      conduct = 100,
      health = 100,
      grades = { attended = 0, quizRight = 0, quizTotal = 0 },
      stats = { distance = 0, sprint = 0, bikeDist = 0, shoves = 0, busted = 0, fainted = 0, foodEaten = 0, litter = 0, goals = 0, hoops = 0, volleys = 0, playSeconds = 0 },
      missions = { done = {}, best = {} },
      inventory = {},
      outfitsOwned = { "white", "pe" },
      inkOwned = {},
      collectibles = {},
      ig = {},
      igMore = 0,
      igFav = {},
      weapons = if online then { "stick", "sling" } else {},
      arm = "fist",
      ammo = if online then 10 else 0,
      shells = 0,
      slugs = 0,
      cars = {},
      canMend = false,
      darkPsy = false,
      boutDay = -1,
      fine = { day = -1, n = 0 },
      raidDay = -1,
      helped = -1,
      order = nil,
      fitness = 0,
      tutorialDone = false,
      pos = nil
    }, "order|pos")
  end
  E.newState = newState
  local function loadSettings(self)
    local _t1, _t2, _t3 = pcall(function()
      local _t4 = W.localStorage:getItem(SET_KEY)
      local s = R.JSON_parse(if T(_t4) then _t4 else "{}")
      if not ((s.v or nan) >= 2) then
        s.timeScale = nil
        s.alwaysDay = nil
        s.v = 2
      end
      return "return", R.O_assign({}, DEFAULT_SETTINGS, s)
    end)
    if not _t1 then
      local _ = _t2
      return R.merge(DEFAULT_SETTINGS)
    elseif _t2 == "return" then
      return _t3
    end
  end
  E.loadSettings = loadSettings
  local function saveSettings(self, s)
    local _t5, _t6, _t7 = pcall(function()
      W.localStorage:setItem(SET_KEY, R.JSON_stringify(s))
    end)
    if not _t5 then
      local _ = _t6
    end
  end
  E.saveSettings = saveSettings
  memSave = nil
  local function readSave(self)
    local _t8, _t9, _t10 = pcall(function()
      local v = W.localStorage:getItem(KEY)
      if T(v) then
        return "return", v
      end
    end)
    if not _t8 then
      local _ = _t9
    elseif _t9 == "return" then
      return _t10
    end
    return memSave
  end
  local function hasSave(self) return not not T(readSave(nil)) end
  E.hasSave = hasSave
  local function loadGame(self)
    local _t11, _t12, _t13 = pcall(function()
      local s = R.JSON_parse(readSave(nil))
      if not T(s) or s.version ~= 1 then
        return "return", nil
      end
      if T(s.look) then
        local _t14 = ({ lavender = "pe", whiteShorts = "white", activity = "houseGreen" })[ix(s.look.outfit)]
        s.look.outfit = if T(_t14) then _t14 else s.look.outfit
      end
      if s.outfitsOwned then
        s.outfitsOwned = R.filter(R.arr(R.Set.new(R.dyn(s.outfitsOwned, "map", function(_, o) return if o == "activity" then "house" else o end)), true), function(_, o) return o ~= "lavender" and o ~= "whiteShorts" end)
      end
      if s.pos and (s.pos[1] or nan) > 290 and (s.pos[1] or nan) < 346 and (s.pos[3] or nan) > -272 and (s.pos[3] or nan) < -214 then
        s.pos = nil
      end
      local base = newState(nil, s.look)
      return "return", R.O_assign(base, s, { stats = R.O_assign(base.stats, s.stats or {}), missions = R.O_assign(base.missions, s.missions or {}) })
    end)
    if not _t11 then
      local _ = _t12
      return nil
    elseif _t12 == "return" then
      return _t13
    end
  end
  E.loadGame = loadGame
  local function saveGame(self, state)
    local json = R.JSON_stringify(state)
    memSave = json
    local _t15, _t16, _t17 = pcall(function()
      W.localStorage:setItem(KEY, json)
      return "return", true
    end)
    if not _t15 then
      local _ = _t16
      return true
    elseif _t16 == "return" then
      return _t17
    end
  end
  E.saveGame = saveGame
  local function deleteSave(self)
    memSave = nil
    local _t18, _t19, _t20 = pcall(function()
      W.localStorage:removeItem(KEY)
    end)
    if not _t18 then
      local _ = _t19
    end
  end
  E.deleteSave = deleteSave
end
