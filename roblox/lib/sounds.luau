--!nocheck
-- Which sound stands for which.
-- The web game's own recordings are all in ONE file, roblox/sounds/Schoolbound_sounds.ogg (or .mp3): put it on Roblox once
-- (create.roblox.com, Audio), and give its number to the game: in the page "เช็กเครื่อง" (the owner of the game sees a box for it
-- there), or in the value ReplicatedStorage.Schoolbound.SoundFile. Until then the game makes do with what comes with Roblox:
-- few sounds, soft ones. What Roblox has nothing fitting for stays silent: no sound is better than a wrong one.
-- (A single recording that was uploaded by itself: OWN = { punch1 = 1234567890 })
local OWN = {}

return function(R, M)
local E = M["lib/sounds"]
local BANK, SHEET = M["core/sounds"].default, M["lib/sheet"].at
E.default = BANK E.OWN = OWN
E.file = nil -- the number of the one file ("rbxassetid://…")
E.long = nil -- how long that file is, once that is known: one from an earlier version ends before the newest recordings
local function has(cut) return cut ~= nil and (E.long == nil or cut[1] + cut[2] < E.long + 0.3) end
local lost = {} -- sounds of Roblox's that this device does not have
local function s(file, speed, vol, len) return { id = "rbxasset://sounds/" .. file, speed = speed or 1, vol = vol or 1, len = len } end
-- What every Roblox player has, because Roblox's own figure walks, jumps and lands with it:
local THUD, RUSH, FEET, WATER, OUCH, FALL, RISE = "action_jump_land.mp3", "action_jump.mp3", "action_footsteps_plastic.mp3", "impact_water.mp3", "uuhhh.mp3", "action_falling.ogg", "action_get_up.mp3"
local PING, CLICK, SNAP = "electronicpingshort.wav", "clickfast.wav", "snap.mp3"
E.PING = { id = s(PING).id, hz = 1000, vol = 0.7 } -- (notes)
E.DRUM, E.TICK, E.PUFF = s(THUD, 1, 0.5), s(CLICK, 1, 0.25), s(RUSH, 1, 0.35) -- (noises: low, high, between)
local function cry(vol, ...) local l = { other = {} } for i, v in { ... } do l[i] = s(OUCH, v, vol) l.other[i] = s("ouch.ogg", v, vol) end return l end
local function wind(speed, vol) return { s(FALL, speed, vol), other = { s("action_falling.mp3", speed, vol) } } end
local function feet(speed, vol) return { s("bfsl-minifigfoots1.mp3", speed, vol, 0.16), s("bfsl-minifigfoots2.mp3", speed, vol, 0.16), other = { s(FEET, speed * 1.4, vol, 0.16) } } end
local WITH_ROBLOX = {
  click = { s(CLICK, 1, 0.6) }, select = { s("button.wav", 1.2, 0.5), other = { s(CLICK, 1.2, 0.6) } }, back = { s("switch.wav", 1, 0.6), other = { s(CLICK, 0.8, 0.6) } },
  phone = { s(PING, 1.5, 0.35) }, pickup = { s(PING, 1.1, 0.4) }, coins = { s(PING, 1.9, 0.4) }, message = { s(PING, 1.35, 0.4) }, checkpoint = { s(PING, 1.6, 0.4) }, success = { s("victory.wav", 1, 0.35), other = { s(PING, 1.6, 0.5) } },
  fail = { s(PING, 0.6, 0.5) }, beep = { s(PING, 0.8, 0.5) }, go = { s(PING, 1.7, 0.5) }, ring = { s(PING, 1.45, 0.4) }, ping = { s(PING, 2.4, 0.2) }, whistle = { s(PING, 2.8, 0.35) },
  step_concrete = feet(1, 0.6), step_grass = feet(0.72, 0.5), step_tile = feet(1.2, 0.6), step_track = feet(0.85, 0.5), step_wet = { s(WATER, 2, 0.25, 0.2) },
  cloth = { s(RUSH, 1.4, 0.5) }, land = { s(THUD, 1, 0.8) }, swing = { s(RUSH, 1.6, 0.6), s(RUSH, 1.85, 0.6) }, swing_stick = { s(RUSH, 1.25, 0.6) }, whizz = { s(RUSH, 2.3, 0.5) }, fall = { s(THUD, 0.8, 0.8) },
  punch = { s(THUD, 1.7, 0.75, 0.22), s(THUD, 1.9, 0.75, 0.22), s(THUD, 1.55, 0.75, 0.22) }, heavy = { s(THUD, 1.25, 0.95, 0.35), s(THUD, 1.1, 0.95, 0.35) }, stick = { s(SNAP, 0.85, 0.45) }, block = { s(THUD, 2.2, 0.5, 0.2) }, hurt = { s(THUD, 1.35, 0.7, 0.3) },
  cry_m = cry(0.45, 0.95, 1.08, 0.86), cry_f = cry(0.4, 1.35, 1.5), yell_m = cry(0.55, 0.8), yell_f = cry(0.5, 1.28),
  kick = { s(THUD, 1.8, 0.65, 0.2) }, bounce = { s(THUD, 1.5, 0.55, 0.2) }, sling = { s("Rubber band sling shot.wav", 1, 0.45), other = { s(SNAP, 1.4, 0.35) } }, pop = { s(SNAP, 1.2, 0.45) }, shot = { s(SNAP, 0.65, 0.8) }, chip = { s(SNAP, 1.7, 0.25) }, glass = { s(SNAP, 2, 0.35) },
  door = { s("SWITCH3.wav", 0.7, 0.5), other = { s(CLICK, 0.6, 0.6) } }, crash = { s(THUD, 0.55, 1), s(THUD, 0.65, 1) }, car_start = { s(CLICK, 0.7, 0.4) }, bike_start = { s(CLICK, 0.8, 0.4) }, diesel_start = { s(CLICK, 0.6, 0.4) },
  splash = { s(WATER, 1, 0.5) }, drink = { s(WATER, 1.8, 0.2, 0.3) }, eat = { s(SNAP, 1.5, 0.12) }, zip = { s(RISE, 1.3, 0.3) }, scissors = { s(SNAP, 2.4, 0.15) }, page = { s("pageturn.wav", 1, 0.5) }, thunder = { s("HalloweenThunder.wav", 1, 0.35) },
  -- on the road one hears the wind go by, more of it the faster it goes; standing still, nothing
  bike_mid = wind(0.55, 0.3), bike_hi = wind(0.8, 0.35), bike_top = wind(0.9, 0.35), crystal_start = { s(CLICK, 0.9, 0.4) }, crystal_mid = wind(0.65, 0.26), crystal_hi = wind(0.9, 0.35), civic_mid = wind(0.5, 0.25), civic_hi = wind(0.65, 0.35), car_mid = wind(0.45, 0.25), car_hi = wind(0.55, 0.35), old_run = wind(0.5, 0.3), turbo_run = wind(0.5, 0.35), hammer_run = wind(0.45, 0.35), kapo_run = wind(0.6, 0.25), scoot_run = wind(0.6, 0.22), pipe_mid = wind(0.6, 0.3), pipe_hi = wind(0.8, 0.4),
  boom = { s(THUD, 0.42, 1), s(THUD, 0.48, 1) }, backfire = { s(SNAP, 0.75, 0.6) }, blowoff = { s(RUSH, 2, 0.45) }, heli = wind(0.45, 0.6)
}
-- played with notes when there is no recording (the web game does the same): chimes, horns, the siren
E.NOTES = { bell = true, gong = true, horn_bike = true, horn_car = true, bicycle = true, siren = true }
local KIN = { crystal_idle = "bike_idle", crystal_lo = "bike_lo", crystal_mid = "bike_mid", crystal_hi = "bike_hi", crystal_start = "bike_start" } -- (what stands in for a recording that an older file does not have)
local cache = {}
local function there(l) local r = {} for _, q in ipairs(l or {}) do if not lost[q.id] then table.insert(r, q) end end return r end
-- the sounds there are for a name: { { id, speed, vol, len, from, loop } … }
function E.ids(name)
  local l = cache[name] if l then return l end
  l = {} cache[name] = l
  local n = BANK[name] and BANK[name].n or 1
  for i = 1, n do
    local k = if n > 1 then name .. i else name local own, cut = OWN[k], SHEET[k] if E.long and not has(cut) then cut = SHEET[KIN[k]] end
    if own then table.insert(l, { id = "rbxassetid://" .. string.format("%d", own), speed = 1, vol = 1 }) elseif E.file and has(cut) then table.insert(l, { id = E.file, speed = 1, vol = cut[4] or 1, from = cut[1], len = cut[2], loop = cut[3] }) end
  end
  if #l == 0 and WITH_ROBLOX[name] then l = there(WITH_ROBLOX[name]) if #l == 0 then l = there(WITH_ROBLOX[name].other) end cache[name] = l end
  return l
end
-- every sound of Roblox's that is used (the client asks which of them are really there: `missing`)
function E.all() local r, seen = {}, {} for _, l in WITH_ROBLOX do for _, t in { l, l.other or {} } do for _, q in ipairs(t) do if not seen[q.id] then seen[q.id] = true table.insert(r, q.id) end end end end if not seen[E.PING.id] then table.insert(r, E.PING.id) end return r end
function E.missing(id) lost[id] = true table.clear(cache) end
E.lost = lost
-- the number of the one file with everything in it; 0 or nothing: do without
function E.use(n) n = tonumber(n) E.file = if n and n > 0 then "rbxassetid://" .. string.format("%.0f", n) else nil E.long = nil table.clear(cache) end
-- it is `t` seconds long: how many recordings are not in it
function E.ends(t) E.long = t local n = 0 for _, cut in SHEET do if not has(cut) then n += 1 end end E.short = n if n > 0 then table.clear(cache) end return n end
end
