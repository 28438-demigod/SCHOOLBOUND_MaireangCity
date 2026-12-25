--!nocheck
-- Which sound stands for which. The web game's recordings (assets/sounds/*.mp3) can be put on Roblox under your
-- own account; write their numbers in OWN, by the name of the file without ".mp3", and they are heard instead of
-- the ones that come with Roblox. Example: OWN = { punch1 = 1234567890, bell = 1234567891 }
local OWN = {}

return function(R, M)
local E = M["lib/sounds"]
local BANK = M["core/sounds"].default
E.default = BANK
E.OWN = OWN
local function s(file, speed, vol, len) return { id = "rbxasset://sounds/" .. file, speed = speed or 1, vol = vol or 1, len = len } end
E.PING = { id = "rbxasset://sounds/electronicpingshort.wav", hz = 1000, vol = 1.1 } -- (notes)
E.PUFF = { id = "rbxasset://sounds/swoosh.wav", vol = 0.9 } -- (rushing air)
local ROAR = "Rocket whoosh 01.wav"
local WITH_ROBLOX = {
  click = { s("clickfast.wav") }, select = { s("button.wav", 1.2, 0.8) }, back = { s("switch.wav") }, phone = { s("electronicpingshort.wav", 1.5, 0.7) }, pickup = { s("electronicpingshort.wav", 1.1) },
  coins = { s("electronicpingshort.wav", 1.9) }, message = { s("electronicpingshort.wav", 1.35) }, checkpoint = { s("electronicpingshort.wav", 1.6) }, success = { s("victory.wav") }, fail = { s("bass.wav", 0.6) },
  beep = { s("electronicpingshort.wav", 0.8) }, go = { s("electronicpingshort.wav", 1.7, 1.2) }, ring = { s("electronicpingshort.wav", 1.45) },
  step_concrete = { s("bfsl-minifigfoots1.mp3", 1, 0.7, 0.16), s("bfsl-minifigfoots2.mp3", 1, 0.7, 0.16) }, step_grass = { s("bfsl-minifigfoots1.mp3", 0.7, 0.6, 0.18), s("bfsl-minifigfoots2.mp3", 0.7, 0.6, 0.18) },
  step_tile = { s("bfsl-minifigfoots1.mp3", 1.25, 0.7, 0.14), s("bfsl-minifigfoots2.mp3", 1.25, 0.7, 0.14) }, step_track = { s("bfsl-minifigfoots1.mp3", 0.85, 0.6, 0.16), s("bfsl-minifigfoots2.mp3", 0.85, 0.6, 0.16) }, step_wet = { s("splat.wav", 1.7, 0.4) },
  cloth = { s("swoosh.wav", 1.5, 0.5) }, land = { s("action_jump_land.mp3") },
  punch = { s("hit.wav", 0.8), s("collide.wav", 0.8), s("hit.wav", 0.95) }, heavy = { s("collide.wav", 0.55, 1.2), s("hit.wav", 0.6, 1.2) }, stick = { s("snap.mp3", 0.8), s("hit.wav", 1.2) }, block = { s("collide.wav", 1.3) },
  hurt = { s("collide.wav", 0.7) }, cry_m = { s("uuhhh.mp3", 0.95), s("uuhhh.mp3", 1.08), s("uuhhh.mp3", 0.85) }, cry_f = { s("uuhhh.mp3", 1.4), s("uuhhh.mp3", 1.55) }, yell_m = { s("uuhhh.mp3", 0.78, 1.3) }, yell_f = { s("uuhhh.mp3", 1.3, 1.3) },
  fall = { s("Kerplunk.wav", 0.8) }, swing = { s("swoosh.wav", 1.1), s("swoosh.wav", 1.25) }, swing_stick = { s("swordlunge.wav", 0.9, 0.7) }, kick = { s("collide.wav", 0.9) }, bounce = { s("collide.wav", 1.1, 0.8) },
  sling = { s("Rubber band sling shot.wav") }, pop = { s("snap.mp3", 1.2) }, shot = { s("Rocket shot.wav", 2.2) }, chip = { s("snap.mp3", 1.6, 0.7) }, ping = { s("electronicpingshort.wav", 2.4, 0.6) }, whizz = { s("swoosh.wav", 2.2) },
  whistle = { s("electronicpingshort.wav", 2.8, 0.9) }, gong = { s("electronicpingshort.wav", 0.5, 1.3) }, siren = { s("electronicpingshort.wav", 0.9, 0.5) },
  horn_bike = { s("bass.wav", 1.7) }, horn_car = { s("bass.wav", 1.2) }, bicycle = { s("electronicpingshort.wav", 2.1) }, door = { s("SWITCH3.wav", 0.7) }, crash = { s("collide.wav", 0.4, 1.5) }, glass = { s("snap.mp3", 1.9) }, screech = { s("swordslash.wav", 0.6, 0.7) },
  car_start = { s(ROAR, 0.5, 0.6, 0.8) }, bike_start = { s(ROAR, 0.8, 0.5, 0.7) }, diesel_start = { s(ROAR, 0.35, 0.7, 0.9) },
  bike_idle = { s(ROAR, 0.42, 0.7) }, bike_lo = { s(ROAR, 0.6, 0.7) }, bike_mid = { s(ROAR, 0.87, 0.7) }, bike_hi = { s(ROAR, 1.24, 0.7) }, bike_top = { s(ROAR, 1.29, 0.7) }, moped = { s(ROAR, 1.1, 0.5) },
  car_idle = { s(ROAR, 0.4, 0.7) }, car_run = { s(ROAR, 0.74, 0.7) }, diesel_idle = { s(ROAR, 0.3, 0.8) }, heli = { s(ROAR, 0.5, 1.2) },
  splash = { s("impact_water.mp3") }, drink = { s("splat.wav", 1.4, 0.4) }, eat = { s("splat.wav", 1.8, 0.4) }, zip = { s("unsheath.wav", 1.5, 0.5) }, scissors = { s("unsheath.wav", 2, 0.4) }, page = { s("pageturn.wav") },
  thunder = { s("HalloweenThunder.wav", 1, 0.8) }, wind = { s(ROAR, 0.22, 0.25) }, rain = { s(ROAR, 0.5, 0.35) }, roof = { s(ROAR, 0.65, 0.35) }
}
local cache = {}
-- the sounds there are for a name: { { id, speed, vol, len } … }
function E.ids(name)
  local l = cache[name] if l then return l end
  l = {} cache[name] = l
  local n = BANK[name] and BANK[name].n or 1
  for i = 1, n do local own = OWN[if n > 1 then name .. i else name] if own then table.insert(l, { id = if type(own) == "number" then "rbxassetid://" .. string.format("%d", own) else own, speed = 1, vol = 1 }) end end
  if #l == 0 then for _, q in WITH_ROBLOX[name] or {} do table.insert(l, q) end end
  return l
end
end
