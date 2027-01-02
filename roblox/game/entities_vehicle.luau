-- Made from the web game's src/entities/vehicle.js by roblox/tools/build.mjs. Change that file, not this one.
--!nocheck
--!nolint
return function(R, M, W)
local E = M["entities/vehicle"]
local len, ix, T, S, add, iter, nan = R.len, R.ix, R.T, R.S, R.add, R.iter, 0 / 0
local function round(x) return math.floor(x + 0.5) end
local function trunc(x) return x < 0 and math.ceil(x) or math.floor(x) end
local function hypot(a, b) return math.sqrt(a * a + b * b) end
local random = R.random
  local THREE = M["lib/three"]
  local litMat = M["lib/builder"].litMat
  local mergeGeometries = M["lib/three"].mergeGeometries
  local G = M["core/game"].G
  local clamp = M["core/util"].clamp
  local damp = M["core/util"].damp
  local dampAngle = M["core/util"].dampAngle
  local lerp = M["core/util"].lerp
  local rng = M["core/util"].rng
  local angleDiff = M["core/util"].angleDiff
  local roadAt = M["world/campus"].roadAt
  local roadLength = M["world/campus"].roadLength
  local roadNearest = M["world/campus"].roadNearest
  local roadZAt = M["world/campus"].roadZAt
  local BOUNDS = M["world/campus"].BOUNDS
  local Humanoid = M["entities/humanoid"].Humanoid
  local villagerLook = M["entities/looks"].villagerLook
  local buildModel = M["entities/models"].buildModel
  local buildOwn = M["entities/models"].buildOwn
  local bx = M["entities/models"].bx
  local letter = M["entities/models"].letter
  local sink = M["entities/models"].sink
  local vmatF = M["entities/models"].vmatF
  local Wrecks = M["entities/wreck"].Wrecks
  local calm = M["entities/chassis"].calm
  local follow = M["entities/chassis"].follow
  local loosen = M["entities/chassis"].loosen
  local tumble = M["entities/chassis"].tumble
  local right = M["entities/chassis"].right
  local pose = M["entities/chassis"].pose
  local place = M["entities/chassis"].place
  local tilt = M["entities/chassis"].tilt
  local settle = M["entities/chassis"].settle
  local look = M["entities/lane"].look
  local inside = M["entities/lane"].inside
  local apart = M["entities/lane"].apart
  local leap = M["entities/roll"].leap
  local seatOf = M["entities/roll"].seatOf
  local toss = M["entities/roll"].toss
  local Hauls = M["entities/haul"].Hauls
  local function rideY(_, spec, H) return spec.seatY + 0.06 - 0.52 * (H or nan) end
  local CAR = 100 / 3.6
  local BIKE = 80 / 3.6
  local OPEN = R.ord({ x0 = BOUNDS.x0 - 60, x1 = BOUNDS.x1 + 90, z0 = BOUNDS.z0 - 60, z1 = BOUNDS.z1 + 60 }, "x0|x1|z0|z1")
  local SPECS = R.ord({
    bike = {
    name = "เวฟ 110i",
    max = BIKE,
    accel = 6.5,
    brake = 14,
    rev = 2.5,
    wheelbase = 1.25,
    steer = 0.6,
    r = 0.38,
    len = 0.65,
    seatY = 0.72,
    eye = 0.9,
    camDist = 3.6,
    wheelR = 0.3,
    engine = "bike",
    voice = "bike",
    lean = true
  },
    bicycle = R.nul({
    name = "จักรยาน",
    max = 8.5,
    accel = 3.2,
    brake = 9,
    rev = 1.2,
    wheelbase = 1.05,
    steer = 0.7,
    r = 0.32,
    len = 0.55,
    seatY = 0.85,
    eye = 0.82,
    camDist = 3.2,
    wheelR = 0.34,
    engine = nil,
    lean = true
  }, "engine"),
    pickup = {
    name = "รถกระบะ",
    max = CAR,
    accel = 5.5,
    brake = 12,
    rev = 4,
    wheelbase = 3,
    steer = 0.55,
    r = 0.95,
    len = 1.55,
    seatY = 0.75,
    eye = 0.62,
    camDist = 6.5,
    wheelR = 0.38,
    engine = "car",
    voice = "diesel",
    lean = false,
    car = true,
    tinted = true
  },
    van = {
    name = "รถตู้",
    max = CAR,
    accel = 4.8,
    brake = 12,
    rev = 4,
    wheelbase = 3.1,
    steer = 0.55,
    r = 1,
    len = 1.75,
    seatY = 1.05,
    eye = 0.62,
    camDist = 7.4,
    wheelR = 0.36,
    engine = "car",
    voice = "van",
    lean = false,
    car = true
  },
    redbike = {
    name = "มอไซค์แต่งน้ากบ",
    tuned = true,
    max = 32,
    accel = 9.6,
    brake = 17,
    rev = 2.5,
    wheelbase = 1.25,
    steer = 0.6,
    r = 0.38,
    len = 0.65,
    seatY = 0.66,
    eye = 0.9,
    camDist = 3.6,
    wheelR = 0.3,
    engine = "bike",
    voice = "tuned",
    lean = true
  },
    tuner = {
    name = "รถแต่งครูบอล",
    tuned = true,
    max = 41.7,
    accel = 11.5,
    brake = 20,
    rev = 5,
    wheelbase = 2.56,
    steer = 0.55,
    r = 0.88,
    len = 1.3,
    seatY = 0.42,
    eye = 0.68,
    camDist = 6,
    wheelR = 0.32,
    engine = "car",
    voice = "racer",
    lean = false,
    car = true,
    tinted = true
  },
    chengA = {
    name = "มอไซค์แต่งของตูน 6/3",
    tuned = true,
    max = 33.4,
    accel = 10,
    brake = 17,
    rev = 2.5,
    wheelbase = 1.25,
    steer = 0.6,
    r = 0.36,
    len = 0.65,
    seatY = 0.66,
    eye = 0.9,
    camDist = 3.6,
    wheelR = 0.3,
    engine = "bike",
    voice = "tuned",
    lean = true
  },
    chengB = {
    name = "มอไซค์แต่งของดรีม 6/3",
    tuned = true,
    max = 33.4,
    accel = 10,
    brake = 17,
    rev = 2.5,
    wheelbase = 1.25,
    steer = 0.6,
    r = 0.36,
    len = 0.65,
    seatY = 0.66,
    eye = 0.9,
    camDist = 3.6,
    wheelR = 0.3,
    engine = "bike",
    voice = "tuned",
    lean = true
  },
    onew = {
    name = "กระบะซิ่งออนิว",
    tuned = true,
    max = 55.6,
    accel = 12.5,
    brake = 24,
    rev = 5,
    wheelbase = 3.1,
    steer = 0.55,
    r = 0.93,
    len = 1.55,
    seatY = 0.6,
    eye = 0.62,
    camDist = 6.5,
    wheelR = 0.35,
    engine = "car",
    voice = "boost",
    lean = false,
    car = true,
    tinted = true
  },
    filano = {
    name = "แกรนด์ฟิลาโน่ของป้าจิ๊บ",
    max = BIKE,
    accel = 6,
    brake = 13,
    rev = 2.5,
    wheelbase = 1.26,
    steer = 0.62,
    r = 0.38,
    len = 0.62,
    seatY = 0.77,
    eye = 0.9,
    camDist = 3.6,
    wheelR = 0.24,
    engine = "bike",
    voice = "filano",
    lean = true
  },
    giorno = {
    name = "จีออโน่ของกีกี้ 5/3",
    max = BIKE,
    accel = 6.4,
    brake = 13,
    rev = 2.5,
    wheelbase = 1.24,
    steer = 0.62,
    r = 0.38,
    len = 0.62,
    seatY = 0.77,
    eye = 0.9,
    camDist = 3.6,
    wheelR = 0.24,
    engine = "bike",
    voice = "giorno",
    lean = true
  },
    crystal = {
    name = "คริสตัลเขียวของไข่โอ้ต 6/1",
    tuned = true,
    max = 27.8,
    accel = 8,
    brake = 13,
    rev = 2.5,
    wheelbase = 1.25,
    steer = 0.62,
    r = 0.36,
    len = 0.65,
    seatY = 0.7,
    eye = 0.9,
    camDist = 3.6,
    wheelR = 0.3,
    engine = "bike",
    voice = "crystal",
    smoky = { -0.16, 0.44, -0.92 },
    lean = true
  },
    civic = {
    name = "ฮอนด้า ซีวิค",
    max = CAR,
    accel = 7.6,
    brake = 15,
    rev = 4.5,
    wheelbase = 2.7,
    steer = 0.57,
    r = 0.88,
    len = 1.42,
    seatY = 0.4,
    eye = 0.7,
    camDist = 6.2,
    wheelR = 0.32,
    engine = "car",
    voice = "honda",
    lean = false,
    car = true,
    tinted = true
  },
    camry = {
    name = "โตโยต้า แคมรี่",
    max = CAR,
    accel = 7.2,
    brake = 15,
    rev = 4.5,
    wheelbase = 2.8,
    steer = 0.55,
    r = 0.9,
    len = 1.52,
    seatY = 0.42,
    eye = 0.72,
    camDist = 6.4,
    wheelR = 0.33,
    engine = "car",
    voice = "car",
    lean = false,
    car = true,
    tinted = true
  },
    vios = {
    name = "โตโยต้า วีออส",
    max = CAR,
    accel = 6.2,
    brake = 14,
    rev = 4.5,
    wheelbase = 2.56,
    steer = 0.57,
    r = 0.86,
    len = 1.34,
    seatY = 0.42,
    eye = 0.72,
    camDist = 6,
    wheelR = 0.3,
    engine = "car",
    voice = "car",
    lean = false,
    car = true,
    tinted = true
  },
    corolla = {
    name = "โตโยต้ารุ่นเก่า",
    max = CAR,
    accel = 4.6,
    brake = 10,
    rev = 4,
    wheelbase = 2.4,
    steer = 0.55,
    r = 0.8,
    len = 1.3,
    seatY = 0.4,
    eye = 0.7,
    camDist = 5.8,
    wheelR = 0.285,
    engine = "car",
    voice = "old",
    lean = false,
    car = true,
    tinted = true
  },
    tiger = {
    name = "กระบะไทเกอร์",
    max = CAR,
    accel = 5.2,
    brake = 11.5,
    rev = 4,
    wheelbase = 3,
    steer = 0.55,
    r = 0.88,
    len = 1.56,
    seatY = 0.72,
    eye = 0.62,
    camDist = 6.5,
    wheelR = 0.35,
    engine = "car",
    voice = "hammer",
    lean = false,
    car = true,
    tinted = true
  },
    palm = {
    name = "กระบะสวนปาล์ม",
    max = CAR,
    accel = 3.9,
    brake = 9.5,
    rev = 3.5,
    wheelbase = 3.04,
    steer = 0.55,
    r = 0.89,
    len = 1.6,
    seatY = 0.72,
    eye = 0.62,
    camDist = 6.8,
    wheelR = 0.36,
    engine = "car",
    voice = "farm",
    lean = false,
    car = true,
    tinted = true
  },
    kapo = {
    name = "รถกระป๊อ",
    max = CAR,
    accel = 3.6,
    brake = 9,
    rev = 3,
    wheelbase = 2.02,
    steer = 0.66,
    r = 0.7,
    len = 1.02,
    seatY = 0.62,
    eye = 0.72,
    camDist = 5.8,
    wheelR = 0.26,
    engine = "car",
    voice = "kapo",
    lean = false,
    car = true,
    tinted = true
  },
    wave125 = {
    name = "เวฟ 125i",
    own = true,
    max = 90 / 3.6,
    accel = 7.4,
    brake = 15,
    rev = 2.5,
    wheelbase = 1.25,
    steer = 0.6,
    r = 0.38,
    len = 0.65,
    seatY = 0.72,
    eye = 0.9,
    camDist = 3.6,
    wheelR = 0.3,
    engine = "bike",
    voice = "bike",
    lean = true
  },
    yaris = {
    name = "โตโยต้า ยาริส",
    own = true,
    max = CAR,
    accel = 6.6,
    brake = 14.5,
    rev = 4.5,
    wheelbase = 2.54,
    steer = 0.58,
    r = 0.85,
    len = 1.15,
    seatY = 0.44,
    eye = 0.72,
    camDist = 5.8,
    wheelR = 0.33,
    engine = "car",
    voice = "car",
    lean = false,
    car = true,
    tinted = true
  },
    fourdoor = {
    name = "กระบะสี่ประตู",
    own = true,
    max = CAR,
    accel = 6,
    brake = 12.5,
    rev = 4,
    wheelbase = 3.1,
    steer = 0.55,
    r = 0.95,
    len = 1.55,
    seatY = 0.75,
    eye = 0.62,
    camDist = 6.5,
    wheelR = 0.38,
    engine = "car",
    voice = "diesel",
    lean = false,
    car = true,
    tinted = true
  },
    harley = {
    name = "ฮาร์เล่ย์",
    own = true,
    tuned = true,
    max = 140 / 3.6,
    accel = 9.4,
    brake = 16,
    rev = 2.5,
    wheelbase = 1.56,
    steer = 0.52,
    r = 0.42,
    len = 0.8,
    seatY = 0.72,
    eye = 0.9,
    camDist = 4,
    wheelR = 0.31,
    engine = "bike",
    voice = "harley",
    lean = true
  },
    civicx = {
    name = "ฮอนด้า ซีวิค",
    own = true,
    tuned = true,
    max = 120 / 3.6,
    accel = 8.2,
    brake = 16,
    rev = 4.5,
    wheelbase = 2.7,
    steer = 0.57,
    r = 0.88,
    len = 1.42,
    seatY = 0.4,
    eye = 0.7,
    camDist = 6.2,
    wheelR = 0.33,
    engine = "car",
    voice = "honda",
    lean = false,
    car = true,
    tinted = true
  },
    fortuner = {
    name = "ฟอร์จูนเนอร์",
    own = true,
    tuned = true,
    max = 110 / 3.6,
    accel = 6.6,
    brake = 13,
    rev = 4,
    wheelbase = 2.8,
    steer = 0.55,
    r = 0.95,
    len = 1.45,
    seatY = 0.78,
    eye = 0.66,
    camDist = 6.8,
    wheelR = 0.38,
    engine = "car",
    voice = "diesel",
    lean = false,
    car = true,
    tinted = true
  },
    porsche = {
    name = "Porsche 911",
    own = true,
    tuned = true,
    max = 200 / 3.6,
    accel = 13,
    brake = 24,
    rev = 5,
    wheelbase = 2.44,
    steer = 0.55,
    r = 0.9,
    len = 1.36,
    seatY = 0.34,
    eye = 0.68,
    camDist = 6,
    wheelR = 0.33,
    engine = "car",
    voice = "boxer",
    lean = false,
    car = true,
    tinted = true
  },
    police = {
    name = "รถตำรวจ",
    max = CAR,
    accel = 7,
    brake = 14,
    rev = 5,
    wheelbase = 3,
    steer = 0.6,
    r = 0.95,
    len = 1.55,
    seatY = 0.75,
    eye = 0.62,
    camDist = 6.5,
    wheelR = 0.38,
    engine = "car",
    voice = "diesel",
    lean = false,
    car = true
  },
    jeep = {
    name = "รถทหาร",
    max = CAR,
    accel = 6.5,
    brake = 13,
    rev = 5,
    wheelbase = 2.7,
    steer = 0.6,
    r = 0.98,
    len = 1.35,
    seatY = 0.85,
    eye = 0.62,
    camDist = 6.5,
    wheelR = 0.44,
    engine = "car",
    voice = "hammer",
    lean = false,
    car = true
  },
    army = {
    name = "รถบรรทุกทหาร",
    max = CAR,
    accel = 4.4,
    brake = 11,
    rev = 4,
    wheelbase = 3.7,
    steer = 0.6,
    r = 1.1,
    len = 2.2,
    seatY = 1.35,
    eye = 0.7,
    camDist = 9,
    wheelR = 0.5,
    engine = "car",
    voice = "lorry",
    lean = false,
    car = true
  }
  }, "bike|bicycle|pickup|van|redbike|tuner|chengA|chengB|onew|filano|giorno|crystal|civic|camry|vios|corolla|tiger|palm|kapo|wave125|yaris|fourdoor|harley|civicx|fortuner|porsche|police|jeep|army")
  E.SPECS = SPECS
  for _, _t1 in R.O_entries({
    bike = { seat = { 0, -0.15 }, stand = { 0.62, -0.05 }, mountT = 0.8 },
    redbike = { seat = { 0, -0.15 }, stand = { 0.62, -0.05 }, mountT = 0.8 },
    bicycle = { seat = { 0, -0.15 }, stand = { 0.55, -0.05 }, mountT = 0.75 },
    crystal = { seat = { 0, -0.15 }, stand = { 0.62, -0.05 }, mountT = 0.8 },
    pickup = { seat = { -0.4, 0.4 }, view = { 1.6, 1.2 }, stand = { 1.42, 0.45 }, mountT = 1.15, door = { x = 0.935, y = 0.46, z = 1.27, h = 1.22, w = 1.1 } },
    onew = { seat = { -0.4, 0.4 }, view = { 1.43, 1.2 }, stand = { 1.42, 0.45 }, mountT = 1.1, door = { x = 0.94, y = 0.29, z = 1.27, h = 1.22, w = 1.06 } },
    tiger = { seat = { -0.38, 0.35 }, view = { 1.52, 1.1 }, stand = { 1.38, 0.4 }, mountT = 1.15, door = { x = 0.885, y = 0.46, z = 1.18, h = 1.16, w = 1.02 } },
    palm = { seat = { -0.38, 0.45 }, view = { 1.53, 1.12 }, stand = { 1.38, 0.5 }, mountT = 1.15, door = { x = 0.895, y = 0.46, z = 1.2, h = 1.16, w = 0.94 } },
    civic = { seat = { -0.39, 0.05 }, view = { 1.24, 0.9 }, stand = { 1.4, 0.2 }, mountT = 1.1, door = { x = 0.905, y = 0.24, z = 1, h = 1.06, w = 1.08 } },
    camry = { seat = { -0.4, 0.05 }, view = { 1.28, 0.86 }, stand = { 1.4, 0.2 }, mountT = 1.1, door = { x = 0.92, y = 0.24, z = 0.95, h = 1.1, w = 1.1 } },
    vios = { seat = { -0.38, 0.05 }, view = { 1.28, 0.86 }, stand = { 1.36, 0.2 }, mountT = 1.1, door = { x = 0.865, y = 0.24, z = 0.93, h = 1.1, w = 1.02 } },
    corolla = { seat = { -0.36, 0 }, view = { 1.2, 0.78 }, stand = { 1.3, 0.1 }, mountT = 1.1, door = { x = 0.81, y = 0.24, z = 0.75, h = 1.04, w = 1.02 } },
    kapo = { seat = { -0.32, 0.82 }, view = { 1.5, 1.42 }, stand = { 1.2, 0.85 }, mountT = 1, door = { x = 0.705, y = 0.4, z = 1.24, h = 1.26, w = 0.7 } },
    wave125 = { seat = { 0, -0.15 }, stand = { 0.62, -0.05 }, mountT = 0.8 },
    harley = { seat = { 0, -0.28 }, stand = { 0.68, -0.15 }, mountT = 0.9 },
    yaris = { seat = { -0.38, 0.05 }, view = { 1.3, 0.86 }, stand = { 1.36, 0.2 }, mountT = 1.1, door = { x = 0.86, y = 0.24, z = 0.93, h = 1.12, w = 1.02 } },
    fourdoor = { seat = { -0.4, 0.4 }, view = { 1.6, 1.2 }, stand = { 1.42, 0.45 }, mountT = 1.15, door = { x = 0.935, y = 0.46, z = 1.27, h = 1.22, w = 1.1 } },
    civicx = { seat = { -0.39, 0.05 }, view = { 1.24, 0.9 }, stand = { 1.4, 0.2 }, mountT = 1.1, door = { x = 0.905, y = 0.24, z = 1, h = 1.06, w = 1.08 } },
    fortuner = { seat = { -0.4, 0.3 }, view = { 1.62, 1.04 }, stand = { 1.42, 0.35 }, mountT = 1.15, door = { x = 0.935, y = 0.42, z = 1.12, h = 1.28, w = 1.06 } },
    porsche = { seat = { -0.38, 0.05 }, view = { 1.14, 0.74 }, stand = { 1.38, 0.15 }, mountT = 1.1, door = { x = 0.935, y = 0.22, z = 0.86, h = 0.98, w = 1.16 } },
    police = { seat = { -0.4, 0.45 }, view = { 1.72, 1.6 }, stand = { 1.4, 0.35 }, mountT = 1.15, door = { x = 0.9, y = 0.5, z = 1.2, h = 1.12, w = 1.05 } },
    jeep = { seat = { -0.42, 0.2 }, view = { 1.85, 0.8 }, stand = { 1.45, 0.1 }, mountT = 1.15, door = { x = 0.93, y = 0.62, z = 0.95, h = 1.1, w = 0.98 } },
    army = { seat = { -0.45, 2.1 }, view = { 2.6, 2.95 }, stand = { 1.6, 2 }, mountT = 1.3, door = { x = 1.07, y = 0.95, z = 2.65, h = 1.35, w = 1 } },
    tuner = { seat = { -0.38, 0.05 }, view = { 1.42, 0.5 }, stand = { 1.36, 0.1 }, mountT = 1.15, door = { x = 0.87, y = 0.26, z = 0.72, h = 0.96, w = 1.12 } },
    chengA = { seat = { 0, -0.15 }, stand = { 0.62, -0.05 }, mountT = 0.8 },
    chengB = { seat = { 0, -0.15 }, stand = { 0.62, -0.05 }, mountT = 0.8 },
    filano = { seat = { 0, -0.15 }, stand = { 0.64, -0.05 }, mountT = 0.8 },
    giorno = { seat = { 0, -0.15 }, stand = { 0.64, -0.05 }, mountT = 0.8 },
    van = { seat = { -0.4, 1.35 }, view = { 1.98, 2.25 }, stand = { 1.42, 1.2 }, mountT = 1.15, door = { x = 0.94, y = 0.42, z = 1.85, h = 1.55, w = 1.05 } }
  }) do
    local k, o = _t1[1], _t1[2]
    R.O_assign(SPECS[ix(k)], o)
  end
  for _, _t2 in R.O_entries({
    bicycle = 85,
    bike = 190,
    redbike = 190,
    pickup = 1700,
    onew = 1600,
    van = 2000,
    tuner = 1200,
    chengA = 180,
    chengB = 180,
    filano = 165,
    giorno = 160,
    police = 1900,
    jeep = 1900,
    army = 5200,
    crystal = 170,
    civic = 1290,
    camry = 1520,
    vios = 1100,
    corolla = 920,
    tiger = 1550,
    palm = 2300,
    kapo = 720,
    wave125 = 185,
    yaris = 1080,
    fourdoor = 1850,
    harley = 390,
    civicx = 1300,
    fortuner = 2050,
    porsche = 1450
  }) do
    local k, mass = _t2[1], _t2[2]
    SPECS[ix(k)].mass = mass
  end
  for _, _t3 in R.O_entries({
    bicycle = { 9, 10 },
    bike = { 15, 10 },
    crystal = { 14, 10 },
    filano = { 14, 10 },
    giorno = { 14.5, 11 },
    redbike = { 19, 13 },
    chengA = { 19.5, 13 },
    chengB = { 19.5, 13 },
    tuner = { 24, 14 },
    onew = { 23, 13 },
    civic = { 16.5, 11 },
    camry = { 15.5, 10 },
    vios = { 14, 10 },
    corolla = { 11.5, 8 },
    kapo = { 8.5, 9 },
    pickup = { 13, 9 },
    tiger = { 12, 8.5 },
    wave125 = { 15.5, 10 },
    yaris = { 14.5, 10.5 },
    fourdoor = { 13, 9 },
    harley = { 15, 9.5 },
    civicx = { 17.5, 11.5 },
    fortuner = { 12.5, 8.5 },
    porsche = { 26, 14 },
    palm = { 9.5, 7 },
    van = { 10, 8 },
    police = { 16, 11 },
    jeep = { 11.5, 9 },
    army = { 7.5, 6 }
  }) do
    local k = _t3[1]
    local _t4 = _t3[2]
    local grip, quick = _t4[1], _t4[2]
    R.O_assign(SPECS[ix(k)], { grip = grip, quick = quick })
  end
  for _, _t5 in R.O_entries({
    bike = { 0, 0.63, 0.33, 0.93, 1.05, 0.5 },
    redbike = { 0, 0.63, 0.32, 0.93, 1.1, 0.5 },
    chengA = { 0, 0.63, 0.31, 0.95, 1.1, 0.5 },
    chengB = { 0, 0.63, 0.31, 0.95, 1.1, 0.5 },
    filano = { 0, 0.63, 0.32, 0.92, 1.1, 0.48 },
    giorno = { 0, 0.63, 0.33, 0.92, 1.1, 0.48 },
    bicycle = { 0, 0.54, 0.28, 0.87, 1, 0.5 },
    crystal = { 0, 0.63, 0.32, 0.95, 1.08, 0.5 },
    pickup = { 0.83, 1.55, 0.95, 2.5, 1.79, 0.66, { -0.64, 0.72 } },
    onew = { 0.85, 1.55, 0.96, 2.52, 1.6, 0.5, { -0.28, 0.72 } },
    tiger = { 0.78, 1.5, 0.9, 2.46, 1.71, 0.64, { -0.28, 0.68 } },
    palm = { 0.79, 1.52, 0.91, 2.5, 1.75, 0.72, { -2.3, 0.72 } },
    civic = { 0.8, 1.35, 0.92, 2.31, 1.42, 0.5, { -0.98, 0.3 } },
    camry = { 0.83, 1.4, 0.93, 2.42, 1.46, 0.52, { -0.86, 0.3 } },
    vios = { 0.775, 1.28, 0.87, 2.2, 1.47, 0.52, { -0.82, 0.3 } },
    corolla = { 0.715, 1.2, 0.82, 2.12, 1.37, 0.5, { -0.86, 0.36 } },
    kapo = { 0.625, 1.01, 0.73, 1.75, 1.78, 0.6, { 0.5, 1.05 } },
    wave125 = { 0, 0.63, 0.33, 0.93, 1.05, 0.5 },
    harley = { 0, 0.78, 0.36, 1.12, 1.1, 0.46 },
    yaris = { 0.77, 1.27, 0.87, 1.98, 1.49, 0.53, { -1.2, 0.32 } },
    fourdoor = { 0.83, 1.55, 0.95, 2.5, 1.8, 0.66, { -0.64, 0.72 } },
    civicx = { 0.8, 1.35, 0.92, 2.31, 1.42, 0.5, { -0.98, 0.3 } },
    fortuner = { 0.83, 1.4, 0.95, 2.4, 1.87, 0.72, { -1.7, 0.6 } },
    porsche = { 0.83, 1.22, 0.95, 2.26, 1.3, 0.44, { -0.5, 0.22 } },
    police = { 0.82, 1.55, 0.95, 2.5, 1.77, 0.66, { -2.2, 1.4 } },
    van = { 0.84, 1.6, 0.98, 2.58, 2.15, 0.8, { -2.4, 1.7 } },
    tuner = { 0.79, 1.28, 0.95, 2.18, 1.35, 0.48, { -0.9, 0.5 } },
    jeep = { 0.84, 1.36, 0.95, 2.15, 2, 0.78, { -1.9, 0.5 } },
    army = { 0.92, 2.1, 1.1, 3.4, 2.9, 1.1, { -3.2, 2.7 } }
  }) do
    local k = _t5[1]
    local _t6 = _t5[2]
    local track, axle, half, nose, top, com, roof = _t6[1], _t6[2], _t6[3], _t6[4], _t6[5], _t6[6], _t6[7]
    R.O_assign(SPECS[ix(k)], { track = track, axle = axle, half = half, nose = nose, top = top, com = com, roof = roof })
  end
  local function ss(_, a, b, x)
    local t = clamp(nil, (x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)
  end
  local JACK = 1.05
  local function mountAt(self, spec, H, u, side)
    local ry = rideY(nil, spec, H)
    local sx, sz = spec.seat[1], spec.seat[2]
    local tx, tz = spec.stand[1], spec.stand[2]
    if T(spec.car) then
      local k_ = ss(nil, 0.3, 0.74, u)
      return {
        x = lerp(nil, R.num(side) * tx, sx, k_),
        y = lerp(nil, 0, ry, ss(nil, 0.34, 0.8, u)),
        z = lerp(nil, tz, sz, k_),
        h = lerp(nil, -side * math.pi / 2, 0, ss(nil, 0.36, 0.86, u)),
        door = ss(nil, 0, 0.26, u) * (1 - ss(nil, 0.8, 1, u))
      }
    end
    local k = ss(nil, 0.3, 0.8, u)
    return {
      x = lerp(nil, R.num(side) * tx, sx, k),
      y = lerp(nil, 0, ry, ss(nil, 0.4, 0.88, u)) + 0.09 * math.sin(math.pi * ss(nil, 0.25, 0.85, u)),
      z = lerp(nil, tz, sz, k),
      h = -side * 0.45 * (1 - ss(nil, 0, 0.42, u)),
      door = 0
    }
  end
  local COATS = { { "#eef0f1", "ขาว" }, { "#17181b", "ดำ" }, { "#c3c8ce", "เงิน" }, { "#6f757d", "เทา" }, { "#c8202a", "แดง" }, { "#1d3fa8", "น้ำเงิน" }, { "#4fa8e8", "ฟ้า" }, { "#f4c21b", "เหลือง" }, { "#f07a18", "ส้ม" }, { "#1f9a4c", "เขียว" }, { "#8a3cc8", "ม่วง" }, { "#f07ab4", "ชมพู" } }
  E.COATS = COATS
  local INKS = { { "#f4f4f0", "ขาว" }, { "#17181b", "ดำ" }, { "#d8202a", "แดง" }, { "#f5c21b", "เหลือง" }, { "#2f6fe0", "น้ำเงิน" }, { "#2fbf5f", "เขียว" }, { "#f07a18", "ส้ม" }, { "#f05aa8", "ชมพู" } }
  E.INKS = INKS
  local function crushed(_, hard) return if hard > 2.5 then math.pow(hard - 2.5, 1.3) * 2.3 else 0 end
  local Vehicle = R.class("Vehicle")
  Vehicle.constructor = function(self, kind, color, x, z, heading, opts)
    if opts == nil then
      opts = {}
    end
    self.kind = kind
    self.color = color
    self.spec = SPECS[ix(kind)]
    self.name = if T(opts.name) then opts.name else self.spec.name
    self.fallen = 0
    self.cond = 100
    self.dented = false
    self.broken = false
    local m = if T(self.spec.own) then buildOwn(nil, kind) else buildModel(nil, kind, color, opts.trim)
    self.group = m.group
    self.group.rotation.order = "YXZ"
    self.wheels = m.wheels
    self.front = m.front
    self.body = m.body
    self.full = m.full
    self.shape = m.body.geometry
    self.skins = m.skins or { m.body }
    self.shapes = R.dyn(self.skins, "map", function(_, q) return q.geometry end)
    if T(self.spec.own) then
      self.dressed = m.dress
      self:tune(opts.tune)
    end
    self.pos = THREE.Vector3.new(x, add(if (opts.y or 0) ~= 0 then opts.y else 0, if T(G.terrain) then G.terrain:h(x, z) else 0), z)
    self.heading = heading
    self.speed = 0
    self.knock = nil
    self.steerAng = 0
    self.turnTo = 0
    self.turn = 0
    self.lean = 0
    self.rearing = 0
    self.up = false
    self.vy = 0
    self.turnP = 0
    self.gap = 0
    self.air = 0
    self.roll = 0
    self.pitch = 0
    self.takeP = 0
    self.lastSp = 0
    self.dip = 0
    self.rollOut = 0
    self.sway = 0
    self.ease = nil
    self.tip = nil
    self.tum = nil
    self.driver = nil
    self.ai = opts.ai or nil
    self.parked = not self.ai
    self.owner = if T(opts.owner) then opts.owner else nil
    local _t7 = (if (Vehicle.nextId or 0) ~= 0 then Vehicle.nextId else 0) + 1
    Vehicle.nextId = _t7
    self.id = "veh" .. S(_t7)
    self.camDist = self.spec.camDist
    self.eyeOffset = self.spec.eye
    self.kick = 0
    self.wheelRot = 0
    self.hornT = 0
  end
  Vehicle.tune = function(self, t)
    local S_ = SPECS[ix(self.kind)]
    local _t8 = R.merge({ c = 0, e = 0, r = 0, l = 0, d = 0, dc = 0, p = 0 }, t)
    self.has = _t8
    local q = _t8
    local low = sink(nil, self.kind, q.l)
    self.color = COATS[ix(q.c)][1]
    self:dressed({ color = self.color, dcol = INKS[ix(q.dc)][1], r = q.r, l = q.l, d = q.d, p = q.p })
    self.spec = R.merge(S_, R.nul({
      max = math.min(64, S_.max * (1 + 0.05 * q.e)),
      accel = S_.accel * (1 + 0.13 * q.e),
      tuned = not not S_.tuned or (q.e or nan) > 0,
      grip = R.num(S_.grip) * (1 + 0.05 * q.l),
      seatY = S_.seatY - low,
      com = S_.com - low * 0.8,
      voice = if not T(q.p) then S_.voice else if (S_.lean or 0) ~= 0 then if self.kind == "harley" then "hog" else "tuned" else if S_.voice == "diesel" then "boost" else if q.p == 1 then "sport" else "racer"
    }, "voice"))
    if (q.d or 0) ~= 0 then
      local i = len(self.skins) - 1
      self.shapes[i + 1] = self.skins[i + 1].geometry
    end
    if (self.door or 0) ~= 0 then
      self.group:remove(self.door.g, self.door.hole)
      self.door = nil
    end
  end
  Vehicle.seatWorld = function(self)
    local x, z = self.spec.seat[1], self.spec.seat[2]
    local w = { self:toWorld(x, z) }
    return { x = w[1], y = self.pos.y + self.spec.seatY, z = w[2] }
  end
  Vehicle.toWorld = function(self, x, z)
    local c = math.cos(self.heading)
    local s = math.sin(self.heading)
    return self.pos.x + x * c + z * s, self.pos.z - x * s + z * c
  end
  Vehicle.sideOf = function(self, x, z) return if (x - self.pos.x) * math.cos(self.heading) - (z - self.pos.z) * math.sin(self.heading) < 0 then -1 else 1 end
  Vehicle.seatY = function(self, H) return rideY(nil, self.spec, H) end
  Vehicle.openDoor = function(self, side, k)
    local D = self.spec.door
    if not (D and D ~= 0) then
      return
    end
    if not ((self.door or 0) ~= 0) then
      local g_ = THREE.Group.new()
      local P = {}
      local glass = D.h * 0.36
      bx(nil, P, self.color, 0.05, D.h - glass, D.w, 0, (D.h - glass) / 2, -D.w / 2)
      bx(nil, P, "#1d2a3a", 0.04, glass, D.w * 0.92, 0, D.h - glass / 2, -D.w / 2)
      g_:add(THREE.Mesh.new(mergeGeometries(nil, P), vmatF(nil)))
      local hole_ = THREE.Mesh.new(THREE.BoxGeometry.new(0.02, D.h * 0.94, D.w * 0.94), litMat(nil, { color = 789776 }))
      self.door = { g = g_, hole = hole_ }
      self.group:add(g_, hole_)
    end
    local _t9 = self.door
    local g = _t9.g
    local hole = _t9.hole
    local _t10 = (k or nan) > 0.01
    hole.visible = _t10
    g.visible = _t10
    g.position:set(R.num(side) * D.x, D.y, D.z)
    g.rotation.y = -side * (k or nan) * 1.15
    hole.position:set(R.num(side) * (D.x + 0.008), D.y + D.h / 2, D.z - D.w / 2)
  end
  Vehicle.forward = function(self) return math.sin(self.heading), math.cos(self.heading) end
  E.Vehicle = Vehicle
  local Vehicles = R.class("Vehicles")
  Vehicles.constructor = function(self, scene)
    self.scene = scene
    self.list = {}
    self.wrecks = Wrecks.new(scene, self)
    self.hauls = Hauls.new(self)
    self.R = rng(nil, 99)
  end
  Vehicles.add = function(self, v)
    R.dyn(self.list, "push", v)
    self.scene:add(v.group)
    settle(nil, v)
    self:sync(v, 0)
    return v
  end
  Vehicles.remove = function(self, v)
    local i = R.indexOf(self.list, v)
    if (i or nan) >= 0 then
      R.splice(self.list, i, 1)
      self.scene:remove(v.group)
    end
  end
  Vehicles.spawnAll = function(self)
    local R_ = self.R
    local colors = { "#c0392b", "#1d3fa8", "#111111", "#e8e8e8", "#c0392b", "#1d3fa8", "#111111" }
    do
      for i = 0, 8 do
        local c = R_:pick(colors)
        local h = math.pi / 2 + R_:range(-0.1, 0.1)
        if i < 8 then
          self:add(Vehicle.new("bike", c, 89.9, -29.6 + i * 2.1 + math.floor(i / 3) * 1.1, h))
        end
      end
    end
    do
      for i = 0, 3 do
        self:add(Vehicle.new("bike", colors[i + 1], 89.9, -3.9 + i * 1.65, math.pi / 2 + R_:range(-0.1, 0.1)))
      end
    end
    self:staffCars()
    self:add(Vehicle.new("bike", "#111111", 89.6, 44.6, -math.pi / 2))
    self:add(Vehicle.new("bicycle", "#ffd21f", 74.4, 16.2, 0))
    local L = roadLength(nil)
    self.roadMin = self:roadS(BOUNDS.x0 + 20)
    self.roadMax = self:roadS(BOUNDS.x1 - 20)
    do
      for i = 0, 6 do
        local kind = if i % 3 == 2 then "pickup" else "bike"
        local dir = if i % 2 ~= 0 then 1 else -1
        local s = lerp(nil, self.roadMin, self.roadMax, (i + 0.5) / 7)
        local p = roadAt(nil, s)
        local v = self:add(Vehicle.new(kind, R_:pick(if kind == "pickup" then { "#e8e8e8", "#2c3e50", "#c0392b", "#7f8c8d" } else colors), p.x, p.z, 0, { ai = { s = s, dir = dir, cruise = if kind == "pickup" then R_:range(9, 12) else R_:range(8, 11), lane = if kind == "pickup" then 1.9 else 2.6 } }))
        v.riderModel = Humanoid.new(villagerLook(nil, R_), true)
        v.group:add(v.riderModel.mesh)
        v.riderModel:set("ride", true)
        if kind == "pickup" then
          v.riderModel.mesh.visible = false
        else
          v.riderModel.mesh.position:set(0, rideY(nil, v.spec, v.riderModel.H), -0.15)
        end
        v.round = { cruise = v.ai.cruise, lane = v.ai.lane }
        local o = v.riderModel.o
        v.rider = G.npcs:add({
          id = "rider" .. S(i),
          name = "ชาวบ้าน",
          type = "villager",
          title = "ชาวบ้านไม้เรียง",
          look = o,
          rides = v,
          life = 6,
          say = { "ขับรถดี ๆ กันนะ", "รีบไปตลาดหู", "ถนนเส้นนี้รถเร็วนะ ระวังกันด้วย" }
        }, rng(nil, 700 + i))
      end
    end
    G:on("timeSkip", function(_)
      for _, v in iter(self.list) do
        if T(v.round) and not v.ai and not T(v.driver) and not v.ghost then
          self:backToTraffic(v)
        end
      end
    end)
    self:spawnNakob()
    self.toonBike = self:add(Vehicle.new("chengA", "#cf1420", 89.9, -7.9, math.pi / 2 - 0.05))
    letter(nil, self.toonBike, "ตูน 6/3", "#ffffff", { { 0.22, 0.105, 0.565, -0.2, math.pi / 2 }, { 0.22, -0.105, 0.565, -0.2, -math.pi / 2 } })
    self.dreamBike = self:add(Vehicle.new("chengB", "#17181c", 89.9, -10.6, math.pi / 2 + 0.05))
    letter(nil, self.dreamBike, "DREAM", "#e0b84a", { { 0.22, 0.105, 0.565, -0.2, math.pi / 2 }, { 0.22, -0.105, 0.565, -0.2, -math.pi / 2 } })
    do
      local n = G.npcs:get("toonb")
      local v = self.toonBike
      v.rider = n
      local _t11 = Humanoid.new(n.def.look, true)
      v.riderModel = _t11
      v.crew = _t11
      v.crew:set("ride", true)
      v.crew.mesh.visible = false
      v.crew.mesh.position:set(0, rideY(nil, v.spec, v.crew.H), -0.15)
      v.group:add(v.crew.mesh)
    end
    self.tuner = self:add(Vehicle.new("tuner", "#d3161f", -37.6, 9.3, math.pi / 2 + 0.13))
    letter(nil, self.tuner, "ครูบอล", "#ffffff", { { 1.15, 0.862, 0.47, 0.12, math.pi / 2 }, { 1.15, -0.862, 0.47, 0.12, -math.pi / 2 } })
    R.O_assign(self.tuner, { keeper = "tb", words = "นั่นรถครู! ขับดี ๆ อย่าให้มีรอยนะลูก!" })
    R.O_assign(self.toonBike, {
      keeper = "toonb",
      words = "เฮ้ย รถกู! บิดเบา ๆ นะ เพิ่งแต่งมา!",
      grab = { "เฮ้ย ๆ มึงจะทำไหร!", "ปล่อย! อย่ามาจับรถกู!" },
      lost = { "เฮ้ย! เอารถกูคืนมา!", "มึงงง! เพิ่งแต่งเสร็จนะเว้ย!", "กลับมานี่เลยมึง!" }
    })
    R.O_assign(self.dreamBike, { keeper = "dream", words = "เพื่อน~.... นั่น...รถ...เรา...." })
    local _t12 = self:add(Vehicle.new("onew", "#f8d010", 24.2, 112.6, 1.974))
    self.onew = _t12
    local on = _t12
    local em = G.npcs:get("emonew")
    letter(nil, on, "ออนิว", "#ffffff", { { 1.15, 0.946, 0.52, 0.5, math.pi / 2 }, { 1.15, -0.946, 0.52, 0.5, -math.pi / 2 }, { 0.95, 0, 1.3, -0.412, math.pi, 0.12 } })
    letter(nil, on, "ออนิว", "#15161a", { { 1.15, 0, 0.62, -2.512, math.pi }, { 0.84, 0, 0.862, 2.08, 0, -1.452 }, { 0.95, 0, 0.922, -1.98, math.pi, -1.25 } })
    R.O_assign(on, {
      rider = em,
      riderModel = Humanoid.new(em.def.look, true),
      keeper = "emonew",
      words = "เฮ้ย! นั่นออนิวกู! สองร้อยนะเว้ย จับพวงมาลัยดี ๆ!",
      grab = { "เฮ้ย ๆ! ลู้ลู้กัลอยู่!", "อย่ามาแตะออนิวกู!" },
      lost = { "เอาออนิวกูคืนมา!", "รถเพิ่งโหลดเสร็จ! อย่าไปครูดหลังเต่านะเว้ย!", "กลับมานี่! ลู้ลู้กัลอยู่!" }
    })
    on.riderModel.mesh.visible = false
    on.group:add(on.riderModel.mesh)
    self.prized = R.filter(self.list, function(_, v) return not v.ai and v ~= self.van and v ~= self.redbike end)
    for _, v in self.prized do
      v.home = { v.pos.x, v.pos.y, v.pos.z, v.heading }
      v.day = G.clock.day
    end
    G:on("timeSkip", function(_)
      for _, v in self.prized do
        self:carHome(v, true)
      end
      self.wrecks:dawn()
    end)
    R.dyn(self.outings, "push", R.nul({
      id = "emonew",
      away = nil,
      cruise = 19,
      weekend = true,
      when = function(_, m) return if ((m or nan) >= 470 and (m or nan) < 700) or ((m or nan) >= 790 and (m or nan) < 1080) then on else nil end
    }, "away"))
    self:outing(R.dyn(self.outings, "at", -1), true)
    R.dyn(self.outings, "push", R.nul({ id = "toonb", away = nil, when = function(_, m) return if ((m or nan) >= 716 and (m or nan) < 764) or ((m or nan) >= 934 and (m or nan) < 1000) then self.toonBike else nil end }, "away"))
    self:outing(R.dyn(self.outings, "at", -1), true)
    G.interact:provider(function(_, px, py, pz)
      local v = self:byHand(px, pz)
      if not T(v) then
        local w = self:nearest(px, pz, 2.6, true)
        return if T(w) then { R.merge({ x = w.pos.x, y = w.pos.y, z = w.pos.z, r = 2.6, any = true }, (G.missions and G.missions.repairs:self(w)) or { label = "รถพังแล้ว", run = function(_) return self:wreckWords() end }) } else w
      end
      if T(v.lock) then
        local _t13 = self:side(v, px, pz)
        local x_, z_ = _t13[1], _t13[2]
        return { { x = x_, y = v.pos.y, z = z_, r = 2.2, any = true, priority = -0.4, label = "รถของ " .. S(v.lock) .. " ล็อกอยู่", run = function(_) return G.audio:play("door", 0.3) end } }
      end
      if T(v.route) or v.getOn or (not v.ai and T(self:ridden(v))) or (v.ai and math.abs(v.speed) >= 2.2) then
        return nil
      end
      local _t14 = self:side(v, px, pz)
      local x, z = _t14[1], _t14[2]
      return { {
        x = x,
        y = v.pos.y,
        z = z,
        r = 2.6,
        any = true,
        priority = if v.ai then 0.5 else -0.1,
        label = (if v.ai then "ขโมย" else "ขึ้น") .. S(v.name),
        run = function(_) return self:enter(G.player, v, not not v.ai) end
      } }
    end)
  end
  Vehicles.staffCars = function(self)
    local function park(_, kind, color, x, z, h, o) return self:add(Vehicle.new(kind, color, x, z, h, o)) end
    local grey = "#8b9096"
    local white = "#eef0f1"
    local black = { rim = "#101113" }
    park(nil, "camry", white, 23.2, -36.9, 0, { name = "โตโยต้า แคมรี่ สีขาว" })
    park(nil, "civic", white, 26.2, -36.9, 0.02, { name = "ฮอนด้า ซีวิค สีขาว" })
    park(nil, "pickup", "#17181b", 34.6, -36.9, 0, { name = "กระบะสีดำ", trim = black })
    park(nil, "pickup", "#7d8288", 37.7, -36.9, -0.03, { name = "กระบะสีเทา" })
    local g = math.pi / 2 + 0.26
    local tuned = { name = "ฮอนด้า ซีวิค เทาแม็กดำ", trim = black }
    park(nil, "civic", grey, -19.9, 12.3, g, tuned)
    park(nil, "tiger", "#1c4c9e", -9.6, 9.65, g, { name = "กระบะไทเกอร์สีน้ำเงิน" })
    park(nil, "civic", grey, -4, 8.15, g + math.pi, tuned)
    park(nil, "palm", "#8f959b", 8.2, 2.9, g, { name = "กระบะสวนปาล์ม" })
    park(nil, "corolla", "#e9dcb8", -37.2, -22.4, 0, { name = "โตโยต้ารุ่นเก่าสีครีมน้ำตาล" })
    park(nil, "civic", grey, -37.4, -27.6, 0, tuned)
    park(nil, "vios", white, -30, -2.4, -math.pi / 2, { name = "โตโยต้า วีออส สีขาว" })
    park(nil, "vios", grey, -30, 0.9, -math.pi / 2, { name = "โตโยต้า อัลติส สีเทา" })
    local _t15 = park(nil, "corolla", "#efe3c2", -33.2, 6.1, math.pi / 2 + 0.13, { name = "รถเก๋าของน้องกิต", trim = { id = "kit", dolls = true, low = "#8a5a34" } })
    self.kitCar = _t15
    local kit = _t15
    letter(nil, kit, "น้องกิต", "#d6336c", { { 0.95, 0.812, 0.74, -0.25, math.pi / 2 }, { 0.95, -0.812, 0.74, -0.25, -math.pi / 2 }, { 0.7, 0, 0.8, -2.08, math.pi } })
    park(nil, "vios", "#7a1f24", 231.4, -4.6, 0.1, { name = "โตโยต้า วีออส สีแดงเลือดหมู" })
    park(nil, "pickup", "#17181b", 268.6, 2.4, 0, { name = "กระบะสีดำ", trim = black })
    park(nil, "kapo", "#2e9a4c", 65.1, 24, math.pi, { name = "รถกระป๊อสีเขียว" })
    self.crystal = park(nil, "crystal", "#1f8f3e", 70.8, 105.2, 1.1)
    R.O_assign(self.crystal, { keeper = "eggoat", words = "เฮ้ย! ไปเจอคริสตัลเราได้ไง! ขี่ดี ๆ นะ" })
  end
  Vehicles.get_nakobAway = function(self) return self.outings[1].away end
  Vehicles.isOut = function(self, id)
    local _t17 = not not self.outings and R.some(self.outings, function(_, o) return o.id == id and o.away end)
    if not _t17 then
      local _t16 = not not T(G.joyride) and G.joyride.at
      _t17 = if T(_t16) then id == G.joyride.n.id else _t16
    end
    return _t17
  end
  Vehicles.spawnNakob = function(self)
    local n = G.npcs:get("nakob")
    self.van = self:add(Vehicle.new("van", "#eceef0", -26.3, 15.8, math.pi / 2 + 0.26))
    self.redbike = self:add(Vehicle.new("redbike", "#c8202a", -22.8, 12.2, math.pi * 0.8))
    for _, v in { self.van, self.redbike } do
      v.home = { v.pos.x, v.pos.y, v.pos.z, v.heading }
      v.crew = Humanoid.new(n.def.look, true)
      v.crew:set("ride", true)
      v.crew.mesh.visible = false
      v.crew.mesh.position:set(v.spec.seat[1], rideY(nil, v.spec, v.crew.H), if T(v.spec.car) then 1.2 else -0.15)
      v.group:add(v.crew.mesh)
      v.rider = n
      v.riderModel = v.crew
      R.O_assign(v, {
        grab = { "เฮ้ย ๆ หู! จะทำไหรน้า!", "ปล่อย! น้าขับรถอยู่นะ!" },
        lost = if T(v.spec.car) then { "เอารถตู้น้าคืนมา!", "เฮ้ย! นั่นรถรับส่งนักเรียนนะหู!", "กลับมานี่เลย! น้าต้องไปส่งเด็ก!" } else { "เอามอไซน้าคืนมา!", "คันนั้นน้าแต่งเองกับมือนะ!", "กลับมานี่เลยหู!" }
      })
    end
    self.outings = { R.nul({
      id = "nakob",
      away = nil,
      when = function(_, m)
      return if ((m or nan) >= 425 and (m or nan) < 480) or ((m or nan) >= 930 and (m or nan) < 1000) then self.van else if (m or nan) >= 712 and (m or nan) < 768 then self.redbike else nil
    end
    }, "away") }
    G:on("timeSkip", function(_)
      for _, o in self.outings do
        self:outing(o, true)
      end
    end)
    self:outing(self.outings[1], true)
  end
  Vehicles.outing = function(self, o, force)
    if force == nil then
      force = false
    end
    local c = G.clock
    local p = if G.player then G.player.pos else nil
    local n = G.npcs:get(o.id)
    if G.online and not G.online.folk:get_hosting() then
      return
    end
    local want = if c.weekend and not o.weekend and not (c.always and o.id ~= "nakob") then nil else o:when(c.minute)
    if o.lost == c.day and not T(o.away) then
      want = nil
    end
    if T(want) and not T(o.away) and want.day == c.day and hypot(want.pos.x - R.index(want.home, 0), want.pos.z - R.index(want.home, 2)) > 1.5 then
      want = nil
    end
    if T(want) and not T(o.away) and (T(n.out) or R.includes(({ "brawl", "flee", "box", "fall", "chase" }), n.state) or (n.def.type == "student" and not n.present and not force)) then
      want = nil
    end
    if want == o.away then
      return
    end
    local yaw = if p then if T(G.player.vehicle) or not R.includes(({ "fp", "tp" }), G.player.mode) then nil else G.player.yaw else 0
    local function sees(_, x, z)
      if not p then
        return false
      end
      local dx = (x or nan) - p.x
      local dz = (z or nan) - p.z
      local d = hypot(dx, dz)
      return d < 70 and (d < 14 or yaw == nil or dx * math.sin(yaw) + dz * math.cos(yaw) > -0.2 * d)
    end
    local function seen(_, v) return sees(nil, v.pos.x, v.pos.z) end
    local from = if T(o.away) then o.away else want
    if T(from.driver) or (T(want) and T(want.driver)) then
      return
    end
    if not force and (seen(nil, from) or (n.present and seen(nil, n)) or (T(o.away) and sees(nil, R.index(from.home, 0), R.index(from.home, 2)))) then
      return
    end
    if T(o.away) then
      local v = o.away
      v.ai = nil
      v.parked = true
      if T(v.crew) then
        v.crew.mesh.visible = false
      end
      v.pos:set(R.index(v.home, 0), R.index(v.home, 1), R.index(v.home, 2))
      v.heading = R.index(v.home, 3)
      calm(nil, v)
      self.wrecks:mend(v)
      o.away = nil
      local g = G.npcs:decide(n)
      n.goal = g
      n.goalKey = g.key
      local t = if g.type == "hide" then nil else G.npcs:goalTarget(n)
      if t then
        n:appear(t.x, t.y, t.z)
        G.npcs:arrive(n)
      else
        n:hide()
      end
    end
    o.away = want
    if T(want) then
      local s = lerp(nil, self.roadMin, self.roadMax, if o.id == "nakob" then 0.25 else if T(o.cruise) then 0.5 else 0.7)
      local r = roadAt(nil, s)
      want.ai = { s = s, dir = 1, cruise = if T(o.cruise) then o.cruise else if T(want.spec.car) then 10 else 11, lane = 1.7 }
      want.parked = false
      want.pos:set(r.x, G.terrain:h(r.x, r.z), r.z)
      want.heading = math.atan2(r.tx, r.tz)
      calm(nil, want)
      self.wrecks:mend(want)
      if T(want.crew) then
        if n.type == "student" then
          want.crew:wear(n.model.o)
        end
        want.crew.mesh.visible = true
        want.crew.mesh.position.x = want.spec.seat[1]
        want.crew.mesh.rotation.z = 0
      end
      n:hide()
      n.goal = { key = "drive", type = "hide", node = "houses" }
      n.goalKey = "drive"
    end
  end
  Vehicles.carHome = function(self, v, force)
    if force == nil then
      force = false
    end
    local p = G.player and G.player.pos
    if v.day == G.clock.day or T(v.driver) or v.ai or T(v.route) or v.getOn or T(v.holder) then
      return
    end
    local F = if G.online then G.online.fleet else nil
    if T(F) and (not T(F:leads(v)) or not F:lonely(v.pos.x, v.pos.z, 60) or not F:lonely(R.index(v.home, 0), R.index(v.home, 2), 60)) then
      return
    end
    if T(F) and ((v.broken or 0) ~= 0 or (v.cond or nan) < 100 or v.tip or (v.fallen or nan) > 0 or hypot(v.pos.x - R.index(v.home, 0), v.pos.z - R.index(v.home, 2)) > 0.05 or math.abs(angleDiff(nil, v.heading, R.index(v.home, 3))) > 0.02) then
      v.stir = true
    end
    if not force and p and math.min(v.pos:distanceTo(p), hypot(R.index(v.home, 0) - p.x, R.index(v.home, 2) - p.z)) < 60 then
      return
    end
    v.day = G.clock.day
    v.parked = true
    v.pos:set(R.index(v.home, 0), R.index(v.home, 1), R.index(v.home, 2))
    v.heading = R.index(v.home, 3)
    calm(nil, v)
    self.wrecks:mend(v)
    self:sync(v, 0)
  end
  Vehicles.roadS = function(self, x) return roadNearest(nil, x, roadZAt(nil, x)).s end
  Vehicles.nearest = function(self, x, z, maxD, wreck)
    if wreck == nil then
      wreck = false
    end
    local best = nil
    local bd = maxD
    for _, v in iter(self.list) do
      local d = hypot(v.pos.x - x, v.pos.z - z)
      if d < (bd or nan) and not T(v.driver) and not v.tum and v.broken == wreck then
        bd = d
        best = v
      end
    end
    return best
  end
  Vehicles.byHand = function(self, x, z, most)
    if most == nil then
      most = 1.7
    end
    local best = nil
    local bd = most
    for _, v in iter(self.list) do
      if T(v.driver) or v.tum or (v.broken or 0) ~= 0 or math.abs(v.pos.x - x) > 6 or math.abs(v.pos.z - z) > 6 then
        continue
      end
      local _t18 = self:side(v, x, z)
      local a, b = _t18[1], _t18[2]
      local d = hypot(a - x, b - z)
      if d < bd then
        bd = d
        best = v
      end
    end
    return best
  end
  Vehicles.side = function(self, v, x, z)
    local c = math.cos(v.heading)
    local s = math.sin(v.heading)
    local dx = x - v.pos.x
    local dz = z - v.pos.z
    local h = (if (v.spec.half or 0) ~= 0 then v.spec.half else 0.4) * 0.8
    local l = (if (v.spec.nose or 0) ~= 0 then v.spec.nose else 0.9) * 0.9
    local a = clamp(nil, dx * c - dz * s, -h, h)
    local b = clamp(nil, dx * s + dz * c, -l, l)
    return { v.pos.x + a * c + b * s, v.pos.z - a * s + b * c }
  end
  Vehicles.ridden = function(self, v) return not v.ai and not not T(v.riderModel) and v.riderModel.mesh.visible end
  Vehicles.tryEnter = function(self, player)
    local v = self:byHand(player.pos.x, player.pos.z)
    if T(v) and T(v.lock) then
      G.hud:notify("รถของ <b>" .. S(v.lock) .. "</b> ล็อกอยู่", "bad", 2)
      return
    end
    if T(v) and (T(v.route) or v.getOn or T(self:ridden(v))) then
      if T(v.route) and T(v.wait) then
        G.hud:subtitle(v.rider.name, v.wait, 3)
      end
      return
    end
    if T(v) and not v.ai then
      self:enter(player, v)
    elseif T(v) and v.ai and math.abs(v.speed) < 2.2 then
      self:enter(player, v, true)
    elseif not T(v) and T(self:nearest(player.pos.x, player.pos.z, 2.8, true)) then
      self:wreckWords()
    end
  end
  Vehicles.wreckWords = function(self) G.hud:notify("🔧 รถคันนี้<b>พังแล้ว</b> พรุ่งนี้ช่างถึงจะซ่อมเสร็จ หาคันอื่นก่อนนะ", "bad", 3) end
  Vehicles.enter = function(self, player, v, jacked)
    if jacked == nil then
      jacked = false
    end
    if T(player.vehicle) then
      return
    end
    local side = v:sideOf(player.pos.x, player.pos.z)
    local jack = if jacked then JACK else 0
    if not v.borrowed and not v.force and (v.owner == "student" or (not T(v.owner) and v.parked)) and G.conduct:report("borrow", v.pos, { vehicle = v }) then
      v.borrowed = true
    end
    local x, z = v:toWorld(side * v.spec.stand[1], v.spec.stand[2])
    local far = hypot(x - player.pos.x, z - player.pos.z)
    local go = if far < 0.15 then 0 else math.min(0.75, far / 3)
    player.mount = R.nul({
      v = v,
      side = side,
      t = 0,
      go = go,
      jack = jack,
      walk = go + jack,
      dur = v.spec.mountT,
      sp = if (go and go ~= 0) then far / go else 0,
      x = x,
      z = z,
      from = player.pos:clone(),
      h0 = player.heading,
      ai = if (jack and jack ~= 0) then v.ai else nil
    }, "ai")
    if (jack and jack ~= 0) then
      local own = v.grab
      local w = own or { "เฮ้ย ๆ ๆ จะทำไหร!", "ปล่อย! อย่ามาจับ!", "เฮ้ย! รถพี่นะนิ!" }
      G.hud:subtitle(if own then v.rider.name else "ชาวบ้าน", w[math.floor(random() * #w) + 1], 1.6)
    end
    player.dismount = nil
    player.vehicle = v
    v.driver = player
    v.goal = nil
    if v.tip then
      G.audio:play("cloth", 0.3)
      right(nil, v, 0.7)
    end
    v.parked = false
    v.ai = nil
    v.speed = 0
    player.seat = nil
    player.crouching = false
    player.vel:set(0, 0, 0)
    player.lookOffset = angleDiff(nil, v.heading, player.yaw)
    player.recentering = true
    G.audio:click()
    G.hud:notify("ขึ้น" .. S(v.name) .. (if G.touch then "" else " — <kbd>F</kbd> ลงจากรถ"), "", 3)
    if T(v.keeper) then
      local t = G.npcs:get(v.keeper)
      if T(t) and t.present and not T(t.out) and R.includes(({ "idle", "walk", "pause", "sit" }), t.state) and t.pos:distanceTo(v.pos) < 22 then
        t:say(v.words, 3.5)
        G.hud:subtitle(t.name, t.speech.text, 3)
      end
    end
    G:emit("enterVehicle", v)
  end
  Vehicles.mountStep = function(self, player, v, dt)
    local m = player.mount
    local M_ = player.model
    local mesh = M_.mesh
    m.t += dt
    if (m.t or nan) < (m.go or nan) then
      local k_ = m.t / m.go
      local dx = m.x - m.from.x
      local dz = m.z - m.from.z
      mesh.position:set(m.from.x + dx * k_, lerp(nil, m.from.y, v.pos.y, k_), m.from.z + dz * k_)
      local to = if k_ < 0.7 then math.atan2(dx, dz) else v.heading
      m.h0 = dampAngle(nil, m.h0, to, 14, dt)
      mesh.rotation:set(0, m.h0, 0, "YXZ")
      return
    end
    m.sp = 0
    if (m.t or nan) < (m.walk or nan) then
      self:jackStep(player, v, (m.t - m.go) / m.jack, dt)
      return
    end
    if (m.jack or 0) ~= 0 and (M_.jack or 0) ~= 0 then
      self:pullOut(player, v)
      player.glance = nil
      M_.jack = nil
    end
    local u = math.min(1, (m.t - m.walk) / m.dur)
    local q = mountAt(nil, v.spec, M_.H, u, m.side)
    if (m.jack or 0) ~= 0 then
      q.door = 1 - ss(nil, 0.8, 1, u)
    end
    M_.mount = { u = u, side = m.side, car = not not T(v.spec.car) }
    local k = ss(nil, 0.35, 0.95, u)
    place(nil, v, q.x, q.y, q.z, mesh.position, k)
    m.h0 = dampAngle(nil, m.h0, v.heading + q.h, if u < 0.3 then 14 else 30, dt)
    mesh.rotation:set(0, if u < 0.5 then m.h0 else v.heading + q.h, 0, "YXZ")
    mesh.quaternion:premultiply(tilt(nil, v, k))
    v:openDoor(m.side, q.door)
    v.fallen *= 1 - ss(nil, 0, 0.5, u)
    if u >= 1 then
      self:mounted(player, v)
    end
  end
  Vehicles.jackStep = function(self, player, v, u, dt)
    local m = player.mount
    local M_ = player.model
    local S_ = v.spec
    local side = m.side
    local grab = ss(nil, 0.06, 0.34, u)
    local heave = ss(nil, 0.4, 0.66, u)
    M_.jack = { u = u, side = side, car = not not T(S_.car) }
    if not m.felt and u > 0.3 then
      m.felt = true
      G.audio:rustle()
      player.shake = math.min(1, player.shake + 0.12)
    end
    if T(S_.car) and not m.opened then
      m.opened = true
      G.audio:door()
    end
    local rm = if T(v.riderModel) then v.riderModel.mesh else v.riderModel
    if (rm and rm ~= "") and not m.done then
      local k = ss(nil, 0.34, 0.52, u)
      rm.position.x = S_.seat[1] * (if T(S_.car) then 1 else 0) + R.num(side) * 0.24 * k
      rm.rotation.z = -side * 0.5 * k
    end
    if u > 0.52 then
      self:pullOut(player, v)
    end
    local c = math.cos(v.heading)
    local s = math.sin(v.heading)
    local step = R.num(side) * (-0.1 * grab + 0.3 * heave - 0.2 * ss(nil, 0.8, 1, u))
    local back = -0.12 * heave * (1 - ss(nil, 0.8, 1, u))
    M_.mesh.position:set(m.x + step * c + back * s, v.pos.y, m.z - step * s + back * c)
    m.h0 = dampAngle(nil, m.h0, v.heading - R.num(side) * (lerp(nil, if T(S_.car) then 1.45 else 1.3, 2.5, heave * (1 - ss(nil, 0.78, 1, u))) - (if T(S_.car) then 0 else 0.85 * ss(nil, 0.78, 1, u))), 16, dt)
    M_.mesh.rotation:set(0, m.h0, 0, "YXZ")
    if T(S_.car) then
      v:openDoor(side, ss(nil, 0, 0.3, u))
    end
    player.glance = {
      yaw = -side * (if T(S_.car) then lerp(nil, 0.7, 2.6, ss(nil, 0.3, 0.54, u)) else lerp(nil, 1.5, 2.35, heave)),
      pitch = -0.26 - 0.24 * heave,
      k = ss(nil, 0.02, 0.24, u) * (1 - ss(nil, 0.76, 1, u))
    }
  end
  Vehicles.pullOut = function(self, player, v)
    local m = player.mount
    if m.done then
      return
    end
    m.done = true
    local c = math.cos(v.heading)
    local s = math.sin(v.heading)
    local a = R.num(m.side) * 0.62
    local b = -0.78
    v.ai = m.ai
    local n = self:unseat(v, c * a + s * b, -s * a + c * b, 3.1, "jack", m.side)
    v.ai = nil
    m.ai = nil
    G.audio:swing(1.1)
    G.audio:climb()
    player.shake = math.min(1, player.shake + 0.2)
    G.conduct:report("steal", v.pos, { victim = n })
    if not T(n) then
      return
    end
    local own = not not ((v.lost or 0) ~= 0)
    local words = if (v.lost or 0) ~= 0 then v.lost else { "เฮ้ย! รถพี่นะนั่น!", "โอ๊ย! เอารถพี่คืนมา!", "ขโมยรถ! ช่วยกันที!", "แล้วพี่จะกลับบ้านพรือ!" }
    local say = words[math.floor(random() * len(words)) + 1]
    G.hud:subtitle(if own then n.name else "ชาวบ้าน", say, 2.5)
    G.audio:ouch(n)
    if own then
      G.npcs:resent(n)
    else
      n.after = if random() < 0.5 then "brawl" else nil
    end
  end
  Vehicles.mounted = function(self, player, v)
    player.mount = nil
    player.model.jack = nil
    player.model.mount = nil
    v.fallen = 0
    v:openDoor(1, 0)
    v.cold = 2.6
    if T(v.spec.car) then
      G.audio:door()
    end
    G.audio:engineStop(v.id)
    if T(v.spec.engine) then
      G.audio:engineStart(v.id, v.spec.voice, true)
    end
    if (v.spec.lean or 0) ~= 0 and T(v.spec.engine) and not self.taught then
      self.taught = true
      G.hud:notify("💡 กด<b>" .. (if G.touch then "เร่ง" else "เดินหน้า") .. "สองที</b>แล้วกดค้าง = <b>ยกล้อ</b>", "", 4)
    end
  end
  Vehicles.beside = function(self, v, pref)
    local y = v.pos.y
    local near = R.filter(self.list, function(_, o)
      local _t19 = o ~= v and o.spec.car
      return if T(_t19) then hypot(o.pos.x - v.pos.x, o.pos.z - v.pos.z) < 6 else _t19
    end)
    local function inCar(_, x, z)
      return R.some(near, function(_, o)
        local dx = x - o.pos.x
        local dz = z - o.pos.z
        local c = math.cos(o.heading)
        local s = math.sin(o.heading)
        return math.abs(dx * c - dz * s) < o.spec.half + 0.32 and math.abs(dx * s + dz * c) < o.spec.nose + 0.32
      end)
    end
    for _, _t20 in { { 0.15, 0 }, { 0.15, 0.55 }, { 0.15, -0.55 }, { 0.4, 0 } } do
      local out, along = _t20[1], _t20[2]
      for _, side in { pref, -pref } do
        local x, z = v:toWorld(R.num(side) * (v.spec.stand[1] + out), v.spec.stand[2] + along)
        local g = G.physics:groundAt(x, z, y + 0.6)
        if math.abs(g - y) < 0.7 and (G.physics:free(x, add(g, 0.35), z, 0.28, 1.35) or 0) ~= 0 and not inCar(nil, x, z) and G.physics:lineOfSight(v.pos.x, y + 1, v.pos.z, x, y + 1, z) then
          return { side = side, at = { x, z } }
        end
      end
    end
    return { side = pref, at = { v:toWorld(R.num(pref) * (if T(v.spec.car) then 1.5 else 0.8), 0) } }
  end
  Vehicles.exit = function(self, player, quick)
    if quick == nil then
      quick = false
    end
    local v = player.vehicle
    if not T(v) then
      return
    end
    if player.hauled then
      self.hauls:drop(player.hauled)
    end
    local m = player.mount
    local u0 = if m then clamp(nil, (m.t - m.walk) / m.dur, 0, 1) else 1
    local side0 = if m then m.side else 0
    local sp = v.speed
    local H = player.model.H
    local out = not quick and not m and math.abs(sp) > 4.5 and (player.health or nan) > 0
    local seat = if out then seatOf(nil, v, H, rideY(nil, v.spec, H)):clone() else nil
    player.vehicle = nil
    player.mount = nil
    player.glance = nil
    player.model.jack = nil
    player.model.mount = nil
    v:openDoor(1, 0)
    v.driver = nil
    v.stir = true
    v.parked = true
    if m and m.ai and not m.done then
      v.ai = m.ai
      v.parked = false
      self:seat(v)
      v.hitT = math.max(if (v.hitT or 0) ~= 0 then v.hitT else 0, 1.5)
    end
    if T(v.spec.engine) then
      G.audio:engineStop(v.id)
    end
    local y = v.pos.y
    local _t21 = self:beside(v, if T(side0) then side0 else if T(v.spec.car) then -1 else 1)
    local side = _t21.side
    local at = _t21.at
    player.pos:set(R.index(at, 0), y + 0.05, R.index(at, 1))
    G.physics:resolveCircle(player.pos, 0.3, player.pos.y + 0.45, player.pos.y + 1.7)
    local _t22 = v.heading
    player.heading = _t22
    player.yaw = _t22
    player.lookOffset = 0
    player.recentering = false
    player.model:set("ride", false)
    player.model.mesh.visible = true
    if T(v.home) then
      v.day = G.clock.day
    end
    if out then
      leap(nil, player, v, side, sp, seat, math.max(2, (math.abs(sp) - 4) * 1.5))
      self:abandon(v, side)
    elseif quick or math.abs(v.speed) > 3 or (player.health or nan) <= 0 or u0 < 0.3 then
      player.vel:set(v.speed * math.sin(v.heading) * 0.5, 0, v.speed * math.cos(v.heading) * 0.5)
    else
      v.speed = 0
      v.steerAng = 0
      player.vel:set(0, 0, 0)
      player.dismount = { v = v, side = side, t = (1 - u0) * v.spec.mountT * 0.85, dur = v.spec.mountT * 0.85 }
    end
    G:emit("exitVehicle", v)
  end
  Vehicles.abandon = function(self, v, side)
    v.strayT = G.time
    if T(v.spec.car) then
      v.flap = { side = side, t = 0 }
      G.audio:door()
      return
    end
    v.fallSide = side
    local fx, fz = v:forward()
    local b = loosen(nil, v)
    local c = math.cos(v.heading)
    local s = math.sin(v.heading)
    b.w.x += fx * R.num(side) * 1.9
    b.w.z += fz * R.num(side) * 1.9
    b.v.x -= c * R.num(side) * 0.7
    b.v.z += s * R.num(side) * 0.7
  end
  Vehicles.stray = function(self, v) return v.strayT ~= nil and G.time - v.strayT < 9 end
  Vehicles.dismountStep = function(self, player, dt)
    local m = player.dismount
    local v = m.v
    local M_ = player.model
    local mesh = M_.mesh
    m.t += dt
    local u = math.max(0, 1 - m.t / m.dur)
    local q = mountAt(nil, v.spec, M_.H, u, m.side)
    local k = 1 - ss(nil, 0.1, 0.8, u)
    local sx, sz = v:toWorld(R.num(m.side) * v.spec.stand[1], v.spec.stand[2])
    M_.mount = { u = u, side = m.side, car = not not T(v.spec.car) }
    local t = ss(nil, 0.35, 0.95, u)
    local at = place(nil, v, q.x, q.y, q.z, mesh.position, t)
    at:set(at.x + (player.pos.x - sx) * k, lerp(nil, at.y, player.pos.y, 1 - ss(nil, 0, 0.5, u)), at.z + (player.pos.z - sz) * k)
    mesh.rotation:set(0, v.heading + q.h * ss(nil, 0, 0.3, u), 0, "YXZ")
    mesh.quaternion:premultiply(tilt(nil, v, t))
    v:openDoor(m.side, q.door)
    if u > 0 then
      return true
    end
    M_.mount = nil
    player.dismount = nil
    v:openDoor(1, 0)
    mesh.rotation:set(0, player.heading, 0)
    if T(v.spec.car) then
      G.audio:door()
    end
    return false
  end
  Vehicles.unseat = function(self, v, dx, dz, force, cause, side)
    if side == nil then
      side = 0
    end
    local n = v.rider
    if not T(n) or not T(v.riderModel) or not v.riderModel.mesh or n.present then
      return nil
    end
    G.npcs:take(n)
    local car = v.spec.car
    local _t23 = if T(car) then { v:toWorld(R.num(if T(side) then side else 1) * (v.spec.half + 0.3), -0.35) } else { v.pos.x, v.pos.z }
    local x, z = _t23[1], _t23[2]
    local sp = v.speed
    local fx, fz = v:forward()
    local by = if T(v.route) then v.route.by else v.route
    v.route = nil
    v.ai = nil
    v.getOn = nil
    v.parked = false
    v.riderModel.mesh.visible = false
    if T(by) then
      by:thrown(v)
    end
    for _, o in self.outings do
      if o.away == v then
        o.away = nil
        o.lost = G.clock.day
        v.day = G.clock.day
      end
    end
    if not ((n.life or nan) > 0) then
      n.life = if (n.def.life or 0) ~= 0 then n.def.life else 10
    end
    n.out = false
    n:appear(x, v.pos.y, z, v.heading)
    n.goalKey = ""
    n.after = nil
    G.npcs:knock(n, dx, dz, force, "thrown")
    n.knockV.x += fx * sp * 0.5
    n.knockV.z += fz * sp * 0.5
    n.fallT = 3.2
    if not T(car) then
      n.pos.y += math.max(0, rideY(nil, v.spec, n.model.H))
      n.fly = if cause == "jack" then 1.6 else clamp(nil, 1.6 + force * 0.35, 2.2, 5)
      n.spin = (if random() < 0.5 then -1 else 1) * (if cause == "jack" then 1 else 4.5)
      v.fallen = 0.001
      v.speed = sp * 0.75
      v.fallSide = if random() < 0.5 then -1 else 1
      if cause ~= "jack" and math.abs(sp) > 2 then
        local b = loosen(nil, v)
        b.w.x += fx * R.num(v.fallSide) * 2.4
        b.w.z += fz * R.num(v.fallSide) * 2.4
      end
      n.model.blend.ride = 1
      n.model.blend.fall = 0
    end
    n:say(({ "โอ๊ยยย!", "เฮ้ย ๆ ๆ!", "ว้ากกก!" })[math.floor(random() * 3) + 1], 2)
    return n
  end
  Vehicles.riderAt = function(self, x, y, z, fx, fz, reach, cone)
    if cone == nil then
      cone = 0.45
    end
    local best = nil
    local bd = reach
    for _, v in iter(self.list) do
      if not (v.ai or T(v.route)) or not T(v.rider) or T(v.spec.car) or not T(v.riderModel.mesh.visible) then
        continue
      end
      local dx = v.pos.x - x
      local dz = v.pos.z - z
      local d = hypot(dx, dz)
      if d < bd and math.abs(v.pos.y - y) < 1.6 and (dx * fx + dz * fz) / (if (d or 0) ~= 0 then d else 1) > cone then
        bd = d
        best = v
      end
    end
    return best
  end
  Vehicles.toBike = function(self, n, dt)
    local v = n.def.rides
    if T(v.driver) or v.ai or n.pos:distanceTo(v.pos) > 45 then
      n.state = "idle"
      n.goalKey = ""
      return 0
    end
    local side = v:sideOf(n.pos.x, n.pos.z)
    local x, z = v:toWorld(side * v.spec.stand[1], v.spec.stand[2])
    local d = hypot(x - n.pos.x, z - n.pos.z)
    n.backT = (if (n.backT or 0) ~= 0 then n.backT else 0) + (dt or nan)
    if d > 0.2 and (n.backT or nan) < 25 then
      local g = G.physics:groundAt(x, z, v.pos.y + 0.6)
      G.npcs:stepToward(n, x, g, z, 1.9, dt)
      return 1.9
    end
    n.backT = 0
    self:backToTraffic(v, side)
    return 0
  end
  Vehicles.backToTraffic = function(self, v, side)
    if side == nil then
      side = 0
    end
    local n = v.rider
    local m = v.riderModel
    if n.present then
      n:hide()
    end
    if T(n.out) or not (side and side ~= 0) then
      n.out = false
      n.life = if (n.def.life or 0) ~= 0 then n.def.life else 10
    end
    n.hp = 100
    n.goalKey = ""
    n.fly = nil
    n.model:set("fall", false)
    if not (side and side ~= 0) then
      local p = G.player.pos
      local s = 0
      do
        for i = 0, 11 do
          s = lerp(nil, self.roadMin, self.roadMax, random())
          local r__ = roadAt(nil, s)
          if hypot(r__.x - p.x, r__.z - p.z) > 80 then
            break
          end
        end
      end
      local r_ = roadAt(nil, s)
      v.pos:set(r_.x, G.terrain:h(r_.x, r_.z), r_.z)
      v.heading = math.atan2(r_.tx, r_.tz)
    end
    local r = roadNearest(nil, v.pos.x, v.pos.z)
    local dir = if math.sin(v.heading) * r.tx + math.cos(v.heading) * r.tz < 0 then -1 else 1
    v.ai = R.merge({ s = r.s, dir = dir }, v.round, { off = if (side and side ~= 0) then (v.pos.x - r.x) * r.tz * dir - (v.pos.z - r.z) * r.tx * dir - v.round.lane else 0 })
    calm(nil, v)
    self.wrecks:mend(v)
    v.parked = false
    v.borrowed = false
    v.goneT = 0
    m.mesh.visible = not T(v.spec.car)
    v.getOn = if (side and side ~= 0) and not T(v.spec.car) then { side = side, t = 0 } else nil
  end
  Vehicles.pushCircle = function(self, pos, r, y)
    for _, v in iter(self.list) do
      if v.driver == G.player then
        continue
      end
      if math.abs(v.pos.x - pos.x) > 4 or math.abs(v.pos.z - pos.z) > 4 or math.abs(v.pos.y - y) > 1.5 then
        continue
      end
      for _, _t24 in { self:circles(v) } do
        local cx, cz = _t24[1], _t24[2]
        local dx = pos.x - cx
        local dz = pos.z - cz
        local d = hypot(dx, dz)
        local m = (r or nan) + v.spec.r * (if T(v.spec.car) then 1 else 0.7)
        if d < m and d > 0.0001 then
          pos.x += dx / d * (m - d)
          pos.z += dz / d * (m - d)
        end
      end
    end
  end
  Vehicles.circles = function(self, v)
    local fx, fz = v:forward()
    local L = v.spec.len
    return { v.pos.x + fx * L, v.pos.z + fz * L }, { v.pos.x - fx * L, v.pos.z - fz * L }, { v.pos.x, v.pos.z }
  end
  Vehicles.update = function(self, dt)
    local player = G.player
    self.nakobT = (if (self.nakobT or 0) ~= 0 then self.nakobT else 0) - (dt or nan)
    if (self.nakobT or nan) <= 0 then
      self.nakobT = 2
      for _, o in self.outings do
        self:outing(o)
      end
      for _, v in self.prized do
        self:carHome(v)
      end
    end
    for _, v in iter(self.list) do
      v.restT = if math.abs(v.speed) < 0.7 and not v.tum and not v.knock then (v.restT or 99) + (dt or nan) else 0
      if v.ghost and not T(v.driver) and G.online.folk:drive(v, dt) then
        self:sync(v, dt)
        continue
      end
      if v.tum then
        self:tumbling(v, dt)
      else
        local _t34 = v.tip and not T(v.goal)
        if _t34 then
          local _t33 = T(v.driver) or v.ai
          if not _t33 then
            local _t32
            if G.online then
              local _t30 = G.online.fleet:leads(v)
              local _t31 = if T(_t30) then not ((v.broken or 0) ~= 0) else _t30
              _t32 = if T(_t31) then G.online.fleet:lonely(v.pos.x, v.pos.z, 90) else _t31
            else
              _t32 = v.pos:distanceTo(player.pos) > 90
            end
            _t33 = T(_t32)
          end
          _t34 = _t33
        end
        if _t34 then
          v.tip.t += dt
          if v.driver == player then
            self:carry(v)
          end
          if v.driver == player and player.control and (not T(G.ui.modal) or G.ui.modal == "phone") and T(G.input:pressed("vehicle")) then
            G.input:consume("vehicle")
            self:exit(player, true)
          elseif (v.tip.t or nan) > (if T(v.driver) then 1.1 else 2.2) then
            right(nil, v)
            v.stir = true
            if v.ai then
              v.hitT = 1.1
            end
          end
        elseif v.driver == player then
          self:drive(v, dt)
        elseif v.ai then
          self:traffic(v, dt)
        elseif T(v.route) then
          local _ = (if T(v.route.by) then v.route.by else G.force):steer(v, dt)
        else
          local stray = self:stray(v)
          v.speed = damp(nil, v.speed, 0, if stray and T(v.spec.car) and math.abs(v.speed) > 2 then 0.4 else 3, dt)
          if stray then
            v.steerAng = damp(nil, v.steerAng, 0, 1.5, dt)
          end
          if math.abs(v.speed) > 0.05 or v.knock or (v.air or nan) > 0 then
            self:move(v, dt, false)
          end
          if T(v.round) and not v.ghost and not v.rider.present then
            v.goneT = if v.pos:distanceTo(player.pos) > 90 then (if (v.goneT or 0) ~= 0 then v.goneT else 0) + (dt or nan) else 0
            if (v.goneT or nan) > (if T(v.rider.out) then 240 else 25) then
              self:backToTraffic(v)
            end
          end
        end
      end
      if (v.fallen or nan) > 0 and not T(v.driver) then
        v.fallen = math.min(1, v.fallen + (dt or nan) * 2.6)
      end
      if v.flap then
        local f = v.flap
        f.t += dt
        local k = if T(v.driver) then 0 else ss(nil, 0, 0.14, f.t) * (1 - ss(nil, 1.5, 1.72, f.t)) * (0.86 + 0.14 * math.sin(f.t * 9))
        v:openDoor(f.side, k)
        if (f.t or nan) > 1.72 or T(v.driver) then
          v.flap = nil
          if not T(v.driver) then
            G.audio:door(v.pos)
          end
        end
      end
      self:sync(v, dt)
    end
    if not T(player.vehicle) then
      G.audio:roll(0, 0)
    end
    self.hauls:update(dt)
    self.wrecks:update(dt)
    self:passing(dt)
  end
  Vehicles.passing = function(self, dt)
    local _t35 = (if (self.passT or 0) ~= 0 then self.passT else 0) - (dt or nan)
    self.passT = _t35
    if _t35 > 0 then
      return
    end
    self.passT = 0.06
    local A = G.audio
    local near = {}
    local function hush(_, v)
      if (v.heard or 0) ~= 0 then
        v.heard = false
        if not T(v.driver) and not T(v.route) then
          A:engineStop(v.id)
        end
      end
    end
    for _, v in iter(self.list) do
      local _t36 = if v.ai and T(v.spec.engine) and not ((v.broken or 0) ~= 0) then A:from(v.pos, 5, 65) else { 0 }
      local k, side = _t36[1], _t36[2]
      if k > 0.004 then
        table.insert(near, { k, side, v })
      else
        hush(nil, v)
      end
    end
    R.forEach(R.sort(near, function(_, a, b) return b[1] - a[1] end), function(_, _p37, i)
      local k, side, v = _p37[1], _p37[2], _p37[3]
      if (i or nan) > 2 then
        hush(nil, v)
        return
      end
      local fx, fz = v:forward()
      local dx = A.ear.x - v.pos.x
      local dz = A.ear.z - v.pos.z
      local to = (fx * dx + fz * dz) / math.max(1, hypot(dx, dz)) * v.speed
      v.heard = true
      A:engineStart(v.id, v.spec.voice)
      A:engineSet(v.id, math.abs(v.speed) / v.spec.max, k * (if T(v.spec.car) then 0.8 else 1), side, 1 + clamp(nil, to / 340, -0.06, 0.06))
    end)
  end
  Vehicles.drive = function(self, v, dt)
    local inp = G.input
    local S_ = v.spec
    local ctrl = G.player.control and (not T(G.ui.modal) or G.ui.modal == "phone") and not G.player.mount and not (v.ease and (v.ease.hop or 0) ~= 0) and not self.hauls:get_fast()
    if T(ctrl) and T(inp:pressed("vehicle")) then
      inp:consume("vehicle")
      self:exit(G.player)
      return
    end
    local function axis(_, plus, minus, v_)
      local k = (if T(inp:held(plus)) then 1 else 0) - (if T(inp:held(minus)) then 1 else 0)
      return if (k or 0) ~= 0 then k else v_
    end
    local pull = self.wrecks:pull(v)
    local top = S_.max * (if (pull or 0) ~= 0 then pull else 1)
    local push = if T(ctrl) and not ((v.hold or 0) ~= 0) then axis(nil, "forward", "back", inp.move.y) else 0
    local throttle = if (v.air or nan) < 0.15 and (pull and pull ~= 0) and not self.wrecks:misses(v) then push else 0
    local steerIn = if T(ctrl) and not ((v.hold or 0) ~= 0) then -axis(nil, "right", "left", inp.move.x) else 0
    if (S_.lean or 0) ~= 0 and T(S_.engine) then
      self:rear(v, push, dt)
    end
    local boost = if T(ctrl) and T(inp:held("sprint")) then 1.15 else 1
    if throttle > 0.05 then
      if (v.speed or nan) < -0.3 then
        v.speed += S_.brake * (dt or nan)
      elseif S_.tuned then
        v.speed += S_.accel * (pull or nan) * boost * throttle * (dt or nan) * (1 - math.pow(math.max(0, v.speed) / top, 3))
      elseif T(S_.engine) then
        v.speed += S_.accel * (pull or nan) * boost * throttle * (dt or nan) * (1 - math.pow(math.min(1, math.max(0, v.speed) / (top * 1.04)), 2))
      else
        v.speed += S_.accel * throttle * (dt or nan) * (1 - math.max(0, v.speed) / (top * boost))
      end
    elseif throttle < -0.05 then
      if (v.speed or nan) > 0.3 then
        v.speed -= S_.brake * (dt or nan) * (-throttle)
      else
        v.speed = math.max(-S_.rev, v.speed - S_.accel * 0.6 * (dt or nan))
      end
    else
      v.speed = damp(nil, v.speed, 0, if (v.air or nan) > 0.1 then 0.05 else if math.abs(v.speed) < 0.7 then 5 else if (pull and pull ~= 0) then 0.6 else 1.5, dt)
    end
    if (v.air or nan) < 0.1 and (math.abs(throttle) > 0.05 or math.abs(v.speed) > 0.7) then
      v.speed -= math.sin(v.pitch) * (if T(S_.engine) then 6.5 else 2) * (dt or nan)
    end
    if T(S_.engine) and not S_.tuned and (v.speed or nan) > (S_.max or nan) then
      v.speed = math.max(S_.max, v.speed - 5 * (dt or nan))
    end
    local _t38 = if T(ctrl) then not ((v.hold or 0) ~= 0) else ctrl
    local brake = if T(_t38) then inp:held("jump") else _t38
    if (v.hold or 0) ~= 0 then
      v.speed = damp(nil, v.speed, 0, 7, dt)
    elseif T(brake) then
      v.speed = damp(nil, v.speed, 0, if (v.slip or 0) ~= 0 or (math.abs(steerIn) > 0.2 and (v.speed or nan) > 5) then if throttle > 0.3 then 0.42 else 0.7 else 2.8, dt)
    end
    self:slide(v, brake, steerIn, throttle, dt)
    local turn = if math.abs(steerIn) > 0.6 then math.sign(steerIn) else 0
    if turn ~= v.turnTo then
      v.turnTo = turn
      v.turn = 0
    end
    v.turn = if (turn and turn ~= 0) then math.min(1, v.turn + (dt or nan) / 0.75) else 0
    v.steerAng = damp(nil, v.steerAng, steerIn * self:lock(v) * (1 - 0.55 * clamp(nil, v.rearing / 0.5, 0, 1)), S_.quick, dt)
    if T(ctrl) and T(inp:pressed("horn")) then
      G.audio:horn(if T(v.spec.car) then "car" else if v.kind == "bicycle" then "bell" else "bike")
      self:honked(v)
    end
    self:move(v, dt, true)
    if T(S_.engine) and (pull and pull ~= 0) and G.audio:engineSet(v.id, clamp(nil, math.abs(v.speed) / S_.max, 0, 1) * 0.9 + (if throttle > 0 then 0.1 else 0) + v.rearing * 0.12, 1, 0, 1, throttle > 0.05) then
      self.wrecks:flame(v)
    end
    G.audio:roll(if (v.air or nan) > 0.1 then 0 else math.abs(v.speed), if T(S_.car) then 1 else if T(S_.engine) then 0.45 else 0.2)
    if S_.smoky and not G.player.mount then
      self.wrecks:exhaust(v, throttle > 0.05, dt)
    end
    G.state.stats.bikeDist += math.abs(v.speed) * (dt or nan)
    local c = G.world.campus
    if v.kind ~= "bicycle" and math.abs(v.speed) > 7 and v.pos.x > (c.x0 or nan) and v.pos.x < (c.x1 or nan) and v.pos.z > (c.z0 or nan) and v.pos.z < (c:zAt(v.pos.x) or nan) then
      v.speedT = (if (v.speedT or 0) ~= 0 then v.speedT else 0) + (dt or nan)
      if (v.speedT or nan) > 1.5 then
        local warned = G.time - (self.speedWarn or -1000000000) < 90
        v.speedT = if warned then -6 else -5
        if warned then
          G.conduct:report("speeding", v.pos, {})
        else
          local w = G.npcs:witnesses(v.pos.x, v.pos.y, v.pos.z)
          if #w ~= 0 then
            self.speedWarn = G.time
            w[1]:say("ขับช้า ๆ หน่อย! ในโรงเรียนนะ!")
            G.hud:subtitle(w[1].name, "ขับช้า ๆ หน่อย! ในโรงเรียนนะ!", 3)
          end
        end
      end
    end
    if v.driver == G.player then
      self:carry(v)
    end
  end
  Vehicles.lock = function(self, v, k)
    if k == nil then
      k = v.turn
    end
    local S_ = v.spec
    local r = S_.wheelbase / math.tan(R.num(S_.steer) * (1 + 0.24 * (k or nan)))
    local f = v.speed * v.speed / (R.num(S_.grip) * (1 + 0.45 * (k or nan)))
    return math.atan(S_.wheelbase / math.sqrt(r * r + f * f))
  end
  Vehicles.slide = function(self, v, brake, steer, gas, dt)
    local S_ = v.spec
    local fast = clamp(nil, (v.speed - 4) / 6, 0, 1)
    local most = if T(S_.car) then 0.85 else 0.5
    if (v.air or nan) > 0.1 or v.knock or (v.speed or nan) < 3.5 then
      v.loose = damp(nil, if (v.loose or 0) ~= 0 then v.loose else 0, 0, 6, dt)
      if not ((v.slip or 0) ~= 0) and (v.loose or nan) < 0.02 then
        v.spin = 0
        v.loose = 0
        v.squealT = 0
        return
      end
    end
    local was = if (v.slip or 0) ~= 0 then v.slip else 0
    local side = math.sign(was)
    local deep = math.abs(was)
    local _t39 = if T(brake) then (v.speed or nan) > 4.5 else brake
    local _t40 = if T(_t39) then (v.air or nan) < 0.1 else _t39
    local on = if T(_t40) then not v.knock else _t40
    local power = (gas or nan) > 0.3 and (fast or nan) > 0.35
    if T(on) and (math.abs(steer) > 0.2 or deep > 0.1) then
      v.loose = math.min(1, (if (v.loose or 0) ~= 0 then v.loose else 0) + (dt or nan) * 6)
    else
      v.loose = math.max(0, (if (v.loose or 0) ~= 0 then v.loose else 0) - (dt or nan) * (if power and deep > 0.12 then if (steer or nan) * side > 0.2 then 0.1 else 0.3 else 1.9))
    end
    local L = v.loose
    if not (L and L ~= 0) and not T(was) then
      v.spin = 0
      v.squealT = 0
      return
    end
    local into = (steer or nan) * side
    local want
    if T(on) then
      want = (steer or nan) * most
    elseif not power then
      want = (steer or nan) * most * 0.35
    elseif math.abs(steer) < 0.2 then
      want = was * 0.96
    elseif into > 0 or deep < 0.08 then
      want = math.sign(steer) * most * (0.35 + 0.5 * math.abs(steer))
    else
      want = (steer or nan) * most * 0.55
    end
    want *= fast * math.min(1, (L or nan) * 1.6)
    local k0 = if T(on) then 22 else 15
    local d0 = if T(on) then 6.6 else 6.2
    v.spin = clamp(nil, (if (v.spin or 0) ~= 0 then v.spin else 0) + (((want or nan) - was) * k0 - (if (v.spin or 0) ~= 0 then v.spin else 0) * d0) * (dt or nan), -2.6, 2.6)
    local now = clamp(nil, was + v.spin * (dt or nan), -1.15, 1.15)
    if not (L and L ~= 0) and math.abs(now) < 0.012 and math.abs(v.spin) < 0.08 then
      v.spin = 0
      now = 0
    end
    v.slip = now
    v.heading += now - was
    local d = math.abs(now)
    local sd = math.sign(now)
    local pull = R.num(if T(S_.grip) then S_.grip else 9) * 1.1 * math.min(1, d / 0.45) * clamp(nil, 0.85 + 0.4 * (steer or nan) * sd, 0.35, 1.25)
    v.arc = sd * math.min(1.5, pull / math.max(5, v.speed))
    local k = clamp(nil, d / most, 0, 1)
    if (k or nan) < 0.16 then
      v.squealT = 0
      return
    end
    v.speed -= v.speed * (if power then 0.1 else 0.3) * k * (dt or nan)
    v.squealT = (if (v.squealT or 0) ~= 0 then v.squealT else 0) - (dt or nan)
    if (v.squealT or nan) <= 0 then
      v.squealT = 0.42
      G.audio:screech(0.45 + 0.5 * k, nil, 0.55)
    end
    self.wrecks:tyres(v, k, dt)
  end
  Vehicles.rear = function(self, v, push, dt)
    local on = push > 0.6
    if on and not v.gasOn then
      if G.time - (v.gasAt or -9) < 0.42 then
        v.up = true
        v.upT = 0
      end
      v.gasAt = G.time
    end
    v.gasOn = on
    if T(v.up) and (not on or (v.air or nan) > 0.5 or (v.broken or 0) ~= 0 or (v.speed or nan) < -0.5 or G.player.mount) then
      v.up = false
    end
    if T(v.up) then
      v.upT += dt
    end
    local to = if T(v.up) then 0.72 * clamp(nil, 0.55 + v.speed / 9, 0, 1) + 0.05 * math.sin(v.upT * 5.2) else 0
    local was = v.rearing
    v.rearing = damp(nil, was, to, if T(v.up) then 4.6 else 7.5, dt)
    if (v.rearing or nan) < 0.004 and not T(v.up) then
      v.rearing = 0
    end
    if (was or nan) > 0.12 and (v.rearing or nan) <= 0.12 and not T(v.up) and (v.air or nan) < 0.1 then
      v.dip = 0.05
      G.audio:thud(nil, 0.4)
      G.player.shake = math.min(1, G.player.shake + 0.12)
    end
  end
  Vehicles.carry = function(self, v)
    local s = v:seatWorld()
    G.player.pos:set(s.x, v.pos.y, s.z)
    G.player.heading = v.heading
  end
  Vehicles.move = function(self, v, dt, isPlayer)
    local n = math.min(6, math.max(1, math.ceil(math.abs(v.speed) * (dt or nan) / 0.55)))
    local who = v.driver
    do
      local i = 0
      while i < n and not ((i and i ~= 0) and (v.tum or v.driver ~= who)) do
        self:advance(v, (dt or nan) / n, isPlayer)
        i += 1
      end
    end
  end
  Vehicles.advance = function(self, v, dt, isPlayer)
    local S_ = v.spec
    local P = G.physics
    local L = S_.len
    local V0 = { self:velOf(v) }
    if (v.air or nan) < 0.15 then
      local w = v.speed / S_.wheelbase * math.tan(v.steerAng)
      if isPlayer and (v.slip or 0) ~= 0 then
        local u = clamp(nil, math.abs(v.slip) / 0.3, 0, 1)
        w += ((if (v.arc or 0) ~= 0 then v.arc else 0) - w) * u
      end
      v.heading += w * (dt or nan)
    end
    if (v.slip or 0) ~= 0 and not isPlayer then
      v.slip = if math.abs(v.slip) < 0.02 then 0 else damp(nil, v.slip, 0, 4, dt)
    end
    local fx = math.sin(v.heading)
    local fz = math.cos(v.heading)
    local flat = math.cos(v.pitch)
    local goes = v.heading - (if (v.slip or 0) ~= 0 then v.slip else 0)
    v.pos.x += math.sin(goes) * v.speed * flat * (dt or nan)
    v.pos.z += math.cos(goes) * v.speed * flat * (dt or nan)
    local K = v.knock
    if K then
      v.pos.x += K.x * (dt or nan)
      v.pos.z += K.z * (dt or nan)
      v.heading += K.w * (dt or nan)
      local l = hypot(K.x, K.z)
      local left = if l > 0 then math.max(0, l - (if (v.air or nan) > 0.1 then 0 else if (v.fallen or 0) ~= 0 then 5.5 else 4.6) * (dt or nan)) / l * math.exp(-0.5 * (dt or nan)) else 0
      K.x *= left
      K.z *= left
      K.w *= math.exp(-2.4 * (dt or nan))
      if l < 0.2 and math.abs(K.w) < 0.12 then
        v.knock = nil
      end
    end
    local vx, vz = self:velOf(v)
    G.loose:touch(v, vx, vz)
    local hit = 0
    for _, k in { 1, -1, 0 } do
      local cx = v.pos.x + fx * L * k
      local cz = v.pos.z + fz * L * k
      local c = { x = cx, z = cz }
      local y = v.pos.y + math.tan(v.pitch) * L * k
      if not ((P:resolveCircle(c, S_.r, y + 0.35, y + 1.3, 2) or 0) ~= 0) then
        continue
      end
      v.pos.x += c.x - cx
      v.pos.z += c.z - cz
      hit += 1
      local n = P.lastNormal
      local V = { self:velOf(v) }
      local hard = -(V[1] * n.x + V[2] * n.z)
      if hard > 0.2 then
        self:wall(v, n, hard, c.x - n.x * S_.r, c.z - n.z * S_.r, isPlayer, V0)
      end
      if v.tum or (isPlayer and v.driver ~= G.player) then
        return
      end
    end
    if (hit and hit ~= 0) then
      v.speed *= math.pow(0.3, dt)
    end
    if self:bump(v, isPlayer) then
      return
    end
    local mine = isPlayer or self:stray(v)
    if G.npcs and not T(v.route) and math.abs(v.speed) > 2.5 then
      local e = if (v.speed or nan) < 0 then -L else L
      local hits = G.npcs:hitAt(v.pos.x + fx * e, v.pos.z + fz * e, S_.r + 0.2, fx * v.speed, fz * v.speed, math.abs(v.speed), mine, if T(S_.car) then 1 else if v.kind == "bicycle" then 0.45 else 0.93, v.pos.y)
      if (hits and hits ~= 0) then
        v.speed *= math.pow(if T(S_.car) then 0.6 else if v.kind == "bicycle" then 0.35 else 0.45, hits)
        if isPlayer or not mine then
          G.player.shake = math.min(1, G.player.shake + 0.35)
        end
      end
    end
    if G.online and mine and math.abs(v.speed) > 2.5 and G.online:ram(v, fx, fz, v.speed, L, S_) then
      v.speed *= 0.6
    end
    local land = follow(nil, v, dt)
    if (land or nan) > 2.5 then
      v.dip = math.min(0.16, land * 0.016)
      if (land or nan) > 6 then
        self.wrecks:harm(v, (land - 5) * 3, v.pos.x + fx * L, v.pos.z + fz * L, 0.35)
      end
      if isPlayer then
        G.audio:thud(nil, clamp(nil, land / 9, 0.3, 1))
        G.player.shake = math.min(1, G.player.shake + land / 16)
        if (land or nan) > 8.5 then
          G.player:damage((land - 6.5) * 2, "รถตก")
        end
      end
      if not T(S_.car) and isPlayer and ((land or nan) > 10.5 or math.abs(v.pitch - v.takeP) > 1.05) then
        self:spill(v, land)
        return
      end
    end
    if (v.air or nan) < 0.1 then
      v.takeP = v.pitch
    end
    if T(S_.car) and (((v.gap or nan) > 0.5 and (v.air or nan) > 0.14) or math.abs(v.roll) > 0.74 or math.abs(v.pitch) > 1.12) then
      loosen(nil, v)
    end
    self:bounds(v)
  end
  Vehicles.bounds = function(self, v)
    local q = G.terrain.way:keep(v.pos.x, v.pos.z, OPEN, 1, true)
    if q then
      local at = R.dyn(G.terrain.way, "at", v.pos.x, v.pos.z)
      self:nudge(v, q.x - v.pos.x, q.z - v.pos.z)
      if T(at) and (at.s or nan) > G.terrain.way.gate - 4 then
        v.speed *= 0.6
      end
    end
  end
  Vehicles.beyond = function(self, x, z) return not not G.terrain.way:keep(x, z, OPEN, 1, true) end
  Vehicles.nudge = function(self, v, dx, dz)
    v.pos.x += dx
    v.pos.z += dz
    if v.tum then
      v.tum.p.x += dx
      v.tum.p.z += dz
    end
  end
  Vehicles.tumbling = function(self, v, dt)
    local mine = v.driver == G.player
    local P = G.player
    local b = v.tum
    local wall = 0
    local col = nil
    local wx = 0
    local wz = 0
    local vx, vz = self:velOf(v)
    G.loose:touch(v, vx, vz)
    local done = false
    do
      local i = 0
      local n = math.min(6, math.max(1, math.ceil(hypot(vx, vz) * (dt or nan) / 0.45)))
      while i < n and not done do
        done = tumble(nil, v, (dt or nan) / n, function(_, nx, nz, hard, c)
          if (hard or nan) > (wall or nan) then
            wall = hard
            col = c
            wx = nx
            wz = nz
          end
        end)
        i += 1
      end
    end
    local near = clamp(nil, 1 - P.pos:distanceTo(v.pos) / 45, 0, 1)
    if (wall or nan) > 2 or (b.jolt or nan) > 2 then
      local k = math.max(wall, b.jolt * 0.8)
      if (wall or nan) > 2.5 then
        G.loose:struck(col, wall, wx, wz, v.spec.mass)
      end
      if k > 3 and (G.time or nan) > (if (v.knockT or 0) ~= 0 then v.knockT else 0) then
        v.knockT = G.time + 0.25
        local o = if (wall or nan) > b.jolt * 0.8 then { -wx, -wz } else { random() - 0.5, random() - 0.5 }
        self.wrecks:harm(v, (k - 2.5) * 2.2, v.pos.x + o[1] * 2, v.pos.z + o[2] * 2, v.spec.top * (0.4 + random() * 0.5))
      end
      if (near or nan) > 0 and (G.time or nan) > ((if T(v.loudT) then v.loudT else 0) or nan) then
        v.loudT = G.time + 0.14
        if T(v.spec.car) and k > 3 then
          G.audio:crash(clamp(nil, k / 15, 0.12, 1), k > 8, if mine then nil else v.pos)
        else
          G.audio:thud(if mine then nil else v.pos, clamp(nil, k / 6, 0.3, 1))
        end
      end
      if mine then
        P.shake = math.min(1, P.shake + k / 12)
        if k > 7 then
          local d = math.min((k - 6) * 1.5, math.max(0, 38 - (if (v.hurt or 0) ~= 0 then v.hurt else 0)))
          v.hurt = (if (v.hurt or 0) ~= 0 then v.hurt else 0) + d
          P:damage(d, "รถพลิกคว่ำ")
        end
      end
    end
    if mine and v.driver == P then
      self:carry(v)
      if T(v.spec.engine) and not ((v.broken or 0) ~= 0) then
        G.audio:engineSet(v.id, 0.25, 1)
      end
      if P.control and (not T(G.ui.modal) or G.ui.modal == "phone") and T(G.input:pressed("vehicle")) then
        G.input:consume("vehicle")
        self:exit(P)
      end
    end
    if done then
      v.hurt = 0
      v.takeP = v.pitch
      if v.ai and not v.tip then
        v.hitT = math.max(if (v.hitT or 0) ~= 0 then v.hitT else 0, 0.9)
      end
      if T(v.route) then
        local _ = (if T(v.route.by) then v.route.by else G.force):halt(v)
      end
      return
    end
    if self:bump(v, mine) then
      return
    end
    local ux, uz = self:velOf(v)
    local sp = hypot(ux, uz)
    if sp > 3 and (v.gap or nan) < 2 then
      G.npcs:hitAt(v.pos.x, v.pos.z, v.spec.len * 0.7 + v.spec.r * 0.6, ux, uz, sp, mine or self:stray(v), if T(v.spec.car) then 1 else 0.8, v.pos.y)
    end
    self:bounds(v)
  end
  Vehicles.bump = function(self, v, isPlayer)
    local S_ = v.spec
    local was = v.tum
    local mine = if (isPlayer or 0) ~= 0 then isPlayer else self:stray(v)
    for _, o in iter(self.list) do
      if o == v or math.abs(o.pos.x - v.pos.x) > 6 or math.abs(o.pos.z - v.pos.z) > 6 or math.abs(o.pos.y - v.pos.y) > math.max(S_.top, o.spec.top) then
        continue
      end
      for _, _t41 in { self:circles(v) } do
        local ax, az = _t41[1], _t41[2]
        for _, _t42 in { self:circles(o) } do
          local bx2, bz2 = _t42[1], _t42[2]
          local dx = ax - bx2
          local dz = az - bz2
          local d = hypot(dx, dz)
          local m = S_.r + o.spec.r
          if d < m and d > 0.0001 then
            local push = (m - d) * 0.5
            self:nudge(v, dx / d * push, dz / d * push)
            if (T(v.route) and T(v.route.by) and o.driver ~= G.player) or (T(o.route) and T(o.route.by) and not (isPlayer and isPlayer ~= 0)) then
              continue
            end
            if not T(o.driver) and not T(o.route) and not o.tip and (not o.ai or (o.hitT or nan) > 0) then
              self:nudge(o, -dx / d * push, -dz / d * push)
              o.stir = true
            end
            if (mine and mine ~= 0) and (o.ai or T(o.route)) and T(o.rider) and not T(o.spec.car) and o.driver ~= G.player then
              local ox2, oz2 = self:velOf(o)
              local mx, mz = self:velOf(v)
              local rx = mx - ox2
              local rz = mz - oz2
              local hitV = -(rx * dx + rz * dz) / d
              if hitV > 3.5 and hypot(mx, mz) > 3 then
                local _t43 = hypot(rx, rz)
                local f = if (_t43 or 0) ~= 0 then _t43 else 1
                local n = self:unseat(o, rx / f, rz / f, math.min(9, f * 0.7), "ram")
                if T(n) then
                  G.conduct:report("hit", o.pos, { victim = n })
                  if (isPlayer and isPlayer ~= 0) then
                    G.player.shake = math.min(1, G.player.shake + 0.5)
                  end
                  if G.npcs:hurt(n, f * 0.26) then
                    G.npcs:finish(n)
                  else
                    G.npcs:resent(n)
                  end
                end
              end
            end
            self:hit(v, o, dx / d, dz / d, (ax + bx2) / 2, (az + bz2) / 2, isPlayer)
            if ((isPlayer and isPlayer ~= 0) and v.driver ~= G.player) or (v.tum and not was) then
              return true
            end
          end
        end
      end
    end
    return false
  end
  Vehicles.wall = function(self, v, n, hard, px, pz, isPlayer, V0)
    local S_ = v.spec
    local rx = px - v.pos.x
    local rz = pz - v.pos.z
    local rn = rz * n.x - rx * n.z
    local j = (if hard > 3 then 1.2 else 1) * hard / (1 + rn * rn / (S_.len * S_.len + 0.8))
    if hard > 2.5 then
      G.loose:struck(n.collider, hard, n.x, n.z, S_.mass)
      local near = if isPlayer then 1 else clamp(nil, 1 - G.player.pos:distanceTo(v.pos) / 45, 0, 1)
      if near > 0 and (G.time or nan) > ((if T(v.loudT) then v.loudT else 0) or nan) then
        v.loudT = G.time + 0.2
        G.audio:crash(clamp(nil, hard / 16, 0.15, 1), hard > 11 and not not T(S_.car), if isPlayer then nil else v.pos)
      end
      if isPlayer then
        G.player.shake = math.min(1, G.player.shake + 0.2 + hard / 18)
      end
      self.wrecks:harm(v, crushed(nil, hard), px, pz, if T(S_.car) then 0.6 else 0.5)
    end
    if T(S_.car) and hard > 9.5 then
      local b = loosen(nil, v)
      R.dyn(b, "push", n.x * j, j * 0.05, n.z * j, px, b.p.y - 0.36, pz)
      if isPlayer then
        G.player:damage((hard - 8.5) * 1.6, "รถชน")
      end
      return
    end
    self:shove(v, n.x * j, n.z * j, px, pz)
    if not T(S_.car) and isPlayer and hard > 7.5 then
      self:spill(v, hard, V0)
      if v.tum then
        R.dyn(v.tum, "push", -n.x * hard * 0.3, 1.2, -n.z * hard * 0.3, v.pos.x, v.tum.p.y + 0.45, v.pos.z)
      end
    end
  end
  Vehicles.spill = function(self, v, sp, V, over)
    if V == nil then
      V = { self:velOf(v) }
    end
    if over == nil then
      over = 0
    end
    v.fallSide = if (v.lean or nan) > 0 then 1 else if (v.lean or nan) < 0 then -1 else if random() < 0.5 then -1 else 1
    local fx, fz = v:forward()
    local at = v.speed
    local P = G.player
    local from = seatOf(nil, v, P.model.H, rideY(nil, v.spec, P.model.H)):clone()
    local _t44 = hypot(V[1], V[2])
    local l = if (_t44 or 0) ~= 0 then _t44 else 1
    local k = math.min(17, l * 0.72) / l
    v.speed = 0
    self:exit(P, true)
    v.speed = at
    local b = loosen(nil, v)
    b.w.x += fx * R.num(v.fallSide) * 2.2
    b.w.z += fz * R.num(v.fallSide) * 2.2
    b.v.y = math.max(b.v.y, 0.8)
    toss(nil, P, { from = from, vx = V[1] * k, vy = clamp(nil, 2.2 + l * 0.13, 2.6, 5) + over, vz = V[2] * k, hurt = math.min(26, sp * 1.8), why = "รถล้ม", v = v })
    G.hud:notify("รถล้ม! ระวังหน่อยนะ", "bad")
  end
  Vehicles.velOf = function(self, q)
    if q.tum then
      return q.tum.v.x, q.tum.v.z
    end
    local h = q.heading - (if (q.slip or 0) ~= 0 then q.slip else 0)
    local fx = math.sin(h)
    local fz = math.cos(h)
    local K = q.knock
    return fx * q.speed + (if K then K.x else 0), fz * q.speed + (if K then K.z else 0)
  end
  Vehicles.hit = function(self, v, o, nx, nz, px, pz, isPlayer)
    local ax, az = self:velOf(v)
    local bx2, bz2 = self:velOf(o)
    local rel = (ax - bx2) * (nx or nan) + (az - bz2) * (nz or nan)
    if rel > -0.4 then
      return 0
    end
    local function arm(_, q)
      local r = ((pz or nan) - q.pos.z) * (nx or nan) - ((px or nan) - q.pos.x) * (nz or nan)
      return 1 + r * r / (q.spec.len * q.spec.len + 1.6)
    end
    local a = v.spec.mass
    local b = o.spec.mass
    local j = -1.55 * rel / (arm(nil, v) / a + arm(nil, o) / b)
    local da = j / a
    local db = j / b
    self:shove(v, (nx or nan) * da, (nz or nan) * da, px, pz)
    self:shove(o, -nx * db, -nz * db, px, pz)
    local hard = -rel
    local near = clamp(nil, 1 - G.player.pos:distanceTo(v.pos) / 45, 0, 1)
    if hard > 2.5 then
      self.wrecks:harm(v, crushed(nil, da), px, pz)
      self.wrecks:harm(o, crushed(nil, db), px, pz)
    end
    if hard > 2 and (near or nan) > 0 then
      G.audio:crash(math.min(1, hard / 12), hard > 7, if (isPlayer and isPlayer ~= 0) or o.driver == G.player then nil else v.pos)
    end
    if (isPlayer and isPlayer ~= 0) or o.driver == G.player then
      local mine = if (isPlayer and isPlayer ~= 0) then da else db
      local my = if (isPlayer and isPlayer ~= 0) then v else o
      if hard > 2 then
        G.player.shake = math.min(1, G.player.shake + hard / 14)
      end
      if not T(my.spec.car) and mine > 6.5 then
        self:spill(my, mine, if my == v then { ax, az } else { bx2, bz2 }, 1.7)
      elseif T(my.spec.car) and mine > 7 then
        G.player:damage((mine - 6) * 1.6, "รถชน")
      end
      if hard > 4 and o.ai and (T(o.spec.car) or o == self.toonBike) and not (G.time - (self.crossT or -99) < 6) then
        self.crossT = G.time
        G.audio:horn(if T(o.spec.car) then "car" else "bike", o.pos)
        G.hud:subtitle(if o == self.van then "น้ากบรถตู้" else if o == self.toonBike then "ตูน 6/3" else "ชาวบ้าน", ({ "เฮ้ย! ขับรถประสาไหรนิ!", "รถพี่! ดูทางมั่งดิน้อง!", "โอ๊ย กันชนใหม่ของพี่!" })[math.floor(random() * 3) + 1], 2.6)
      end
    end
    return hard
  end
  Vehicles.shove = function(self, q, dx, dz, px, pz)
    if q.ghost and q.ai then
      return
    end
    q.stir = true
    if T(q.goal) then
      q.goal = nil
      if q.tip and T(q.tip.q) and q.tip.q.y ~= nil and math.abs(q.tip.q.x) + math.abs(q.tip.q.z) < 0.1 then
        q.tip = nil
      end
    end
    local fx, fz = q:forward()
    local S_ = q.spec
    local dv = hypot(dx, dz)
    local _t45 = if T(q.driver) then not G.player.mount else q.driver
    local steered = if T(_t45) then _t45 else q.route
    if q.tum then
      R.dyn(q.tum, "push", dx, dv * 0.08, dz, px, q.tum.p.y + 0.1, pz)
      return
    end
    local side = math.abs(dx * fz - dz * fx) / (if (dv or 0) ~= 0 then dv else 1)
    if if T(S_.car) then dv > 10 - 4 * side else not T(q.driver) and not q.ai and not T(q.route) and dv > 2 then
      local b = loosen(nil, q)
      local up = if T(S_.car) then 0.1 + 0.08 * side else 0.28
      R.dyn(b, "push", dx, dv * up, dz, px, b.p.y + (if T(S_.car) then S_.top * 0.2 else 0.05), pz, if T(S_.car) then 1 else 0.6)
      if q.ai then
        q.hitT = 2.2
      end
      return
    end
    if q.tip then
      local b = loosen(nil, q)
      R.dyn(b, "push", dx, dv * 0.1, dz, px, b.p.y, pz)
      return
    end
    local _t47 = q.knock
    if not _t47 then
      local _t46 = { x = 0, z = 0, w = 0 }
      q.knock = _t46
      _t47 = _t46
    end
    local K = _t47
    local rx = px - q.pos.x
    local rz = pz - q.pos.z
    K.w = clamp(nil, K.w + (rz * dx - rx * dz) / (S_.len * S_.len + 0.8) * (if T(steered) then clamp(nil, 0.25 + dv * 0.09, 0.3, 0.9) else 0.9), -3.6, 3.6)
    if T(steered) then
      local along = dx * fx + dz * fz
      q.speed += along
      dx -= along * fx
      dz -= along * fz
    elseif q.ai and dv > 1.2 then
      K.x += fx * q.speed * 0.6
      K.z += fz * q.speed * 0.6
      q.speed = 0
      q.hitT = 2.2
    end
    K.x += dx
    K.z += dz
    if dv > 4 and not T(steered) then
      q.pos.y += 0.06
      q.vy = math.min(2.8, dv * 0.32)
      q.air = 0.01
    end
  end
  Vehicles.rejoin = function(self, v)
    local r = roadNearest(nil, v.pos.x, v.pos.z)
    local ai = v.ai
    ai.s = clamp(nil, r.s, self.roadMin, self.roadMax)
    ai.off = (v.pos.x - r.x) * r.tz * ai.dir - (v.pos.z - r.z) * r.tx * ai.dir - ai.lane
    v.speed = 0
    v.knock = nil
    v.hitT = 0
    v.fallen = 0
  end
  Vehicles.honked = function(self, v)
    local fx, fz = v:forward()
    for _, n in iter(G.npcs.list) do
      if not n.present then
        continue
      end
      local dx = n.pos.x - v.pos.x
      local dz = n.pos.z - v.pos.z
      local d = hypot(dx, dz)
      if d < 10 and (dx * fx + dz * fz) / (if (d or 0) ~= 0 then d else 1) > 0.5 and random() < 0.5 then
        n:sayRandom("scared")
      end
    end
  end
  Vehicles.climbing = function(self, v, dt)
    local g = v.getOn
    if not g then
      return false
    end
    local M_ = v.riderModel
    local _t48 = g.t + dt
    g.t = _t48
    local k = math.min(1, _t48 / 1.1)
    local u = if T(g.off) then 1 - k else k
    local q = mountAt(nil, v.spec, M_.H, u, g.side)
    if T(g.at) then
      local sx, sz = v:toWorld(R.num(g.side) * v.spec.stand[1], v.spec.stand[2])
      local dx = R.index(g.at, 0) - sx
      local dz = R.index(g.at, 1) - sz
      local c = math.cos(v.heading)
      local s = math.sin(v.heading)
      local e = 1 - ss(nil, 0.1, 0.8, u)
      q.x += (dx * c - dz * s) * e
      q.z += (dx * s + dz * c) * e
    end
    M_.mount = { u = u, side = g.side, car = false }
    M_.mesh.position:set(q.x, q.y, q.z)
    M_.mesh.rotation.y = q.h
    v.speed = 0
    if k < 1 then
      return true
    end
    v.getOn = nil
    M_.mount = nil
    return false
  end
  Vehicles.seat = function(self, v)
    local M_ = v.riderModel
    local q = mountAt(nil, v.spec, M_.H, 1, 1)
    M_.mount = nil
    M_.target.ride = 1
    M_.blend.ride = 1
    M_.mesh.position:set(q.x, q.y, q.z)
    M_.mesh.rotation:set(0, 0, 0)
  end
  Vehicles.traffic = function(self, v, dt)
    local ai = v.ai
    if (v.hitT or nan) > 0 then
      v.hitT -= dt
      v.speed = damp(nil, v.speed, 0, 3, dt)
      v.steerAng = 0
      self:move(v, dt, false)
      if v.ai and (v.hitT or nan) <= 0 then
        self:rejoin(v)
      end
      return
    end
    if self:climbing(v, dt) then
      return
    end
    local fx, fz = v:forward()
    local want = ai.cruise
    local way = look(nil, self, v, dt)
    if (ai.gone or 0) ~= 0 then
      self:backToTraffic(v)
      return
    end
    local player = G.player
    local function checkObs(_, x_, z_, rad)
      local dx = x_ - v.pos.x
      local dz = z_ - v.pos.z
      local ahead = dx * fx + dz * fz
      local lat = math.abs(-dx * fz + dz * fx)
      if ahead > 0 and ahead < 14 and lat < rad then
        want = math.min(want, math.max(0, (ahead - 4) * 1.2))
      end
    end
    local pp = if T(player.vehicle) then player.vehicle.pos else player.pos
    if not T(player.vehicle) then
      checkObs(nil, pp.x, pp.z, 1.4)
    elseif not (way.skip and R.includes(way.skip, player.vehicle)) then
      checkObs(nil, pp.x, pp.z, 1.8)
    end
    if G.online then
      for _, q in iter(G.online.list) do
        if q.present then
          checkObs(nil, q.pos.x, q.pos.z, if T(q.v) then 1.8 else 1.4)
        end
      end
    end
    for _, o in iter(self.list) do
      if o ~= v and not (way.skip and R.includes(way.skip, o)) and (o.ai or T(o.driver) or T(o.route)) then
        checkObs(nil, o.pos.x, o.pos.z, 1.6)
        if T(o.route) then
          checkObs(nil, o.pos.x + math.sin(o.heading) * o.speed * 0.9, o.pos.z + math.cos(o.heading) * o.speed * 0.9, 1.8)
        end
      end
    end
    for _, n in iter(G.npcs.list) do
      if n.present and math.abs(n.pos.x - v.pos.x) < 15 and math.abs(n.pos.z - v.pos.z) < 15 then
        checkObs(nil, n.pos.x, n.pos.z, 1.4)
      end
    end
    want = math.min(want, way.want)
    if (ai.turnT or nan) > 0 then
      ai.turnT -= dt
      want = math.min(want, 2.6)
      way.slope = 1
    end
    if not T(player.vehicle) then
      if (want or nan) < 1 and (v.speed or nan) < 1.5 and T(self:byHand(pp.x, pp.z, 3)) then
        ai.stayT = 2.5
      elseif (ai.stayT or nan) > 0 then
        ai.stayT -= dt
        want = 0
      end
    else
      ai.stayT = 0
    end
    if (want or nan) < 1 and (ai.cruise or nan) > 0 then
      ai.waitT = (if T(ai.waitT) then ai.waitT else 0) + (dt or nan)
      if (ai.waitT or nan) > 1.5 then
        ai.waitT = -4
        G.audio:horn(if T(v.spec.car) then "car" else "bike", v.pos)
      end
    end
    v.speed = damp(nil, v.speed, want, if (want or nan) < (v.speed or nan) then 3 else 1.2, dt)
    local s0 = ai.s
    local off0 = if T(ai.off) then ai.off else 0
    local x0 = v.pos.x
    local z0 = v.pos.z
    local deep = inside(nil, self, v)
    ai.s += v.speed * (dt or nan) * ai.dir
    if (ai.s or nan) > (self.roadMax or nan) or (ai.s or nan) < (self.roadMin or nan) then
      ai.dir *= -1
      ai.s = clamp(nil, ai.s, self.roadMin, self.roadMax)
    end
    local p = roadAt(nil, ai.s)
    local tx = p.tx * ai.dir
    local tz = p.tz * ai.dir
    local lx = tz
    local lz = -tx
    local side = way.lat - ai.lane - R.num(off0)
    local go = math.sign(side) * math.min(math.abs(side), way.slope * math.abs(v.speed) * (dt or nan), math.abs(side) * 3 * (dt or nan) + 0.002)
    ai.off = if math.abs(R.num(off0) + go) < 0.01 and way.lat == ai.lane then 0 else R.num(off0) + go
    local yaw = math.atan(clamp(nil, go / math.max(0.02, math.abs(v.speed) * (dt or nan)), -1, 1)) * (if (v.speed or nan) < 0 then -0.5 else 1) * clamp(nil, math.abs(v.speed), 0, 1)
    local lane = ai.lane + R.num(if T(ai.off) then ai.off else 0)
    local x = p.x + lx * lane
    local z = p.z + lz * lane
    v.pos.x = damp(nil, v.pos.x, x, 6, dt)
    v.pos.z = damp(nil, v.pos.z, z, 6, dt)
    if (deep or nan) > 0.06 then
      local q = apart(nil, self, v, ai.dir, p.tx, p.tz)
      if q then
        ai.s += q.s * (dt or nan)
        ai.off = R.num(if T(ai.off) then ai.off else 0) + R.num(q.off) * (dt or nan)
        v.pos.x += (p.tx * q.s + p.tz * R.num(q.off) * ai.dir) * (dt or nan)
        v.pos.z += (p.tz * q.s - p.tx * R.num(q.off) * ai.dir) * (dt or nan)
      end
    end
    if (deep or nan) < 0.3 and (deep or nan) < inside(nil, self, v) - 0.004 and inside(nil, self, v) > 0.06 then
      v.pos.x = x0
      v.pos.z = z0
      ai.s = s0
      ai.off = off0
      v.speed = 0
    end
    v.heading = dampAngle(nil, v.heading, math.atan2(tx, tz) + yaw, if (ai.turnT or nan) > 0 then 1.7 else 5, dt)
    v.pos.y = add(G.terrain:h(v.pos.x, v.pos.z), 0.05)
    do
      local A = v.spec.axle
      local sx = math.sin(v.heading) * A
      local sz = math.cos(v.heading) * A
      local T_ = G.terrain
      v.pitch = damp(nil, v.pitch, math.atan((T_:h(v.pos.x + sx, v.pos.z + sz) - T_:h(v.pos.x - sx, v.pos.z - sz)) / (2 * A)), 10, dt)
      v.roll = 0
      v.vy = 0
      v.air = 0
    end
    v.steerAng = 0
    if G.npcs and (v.speed or nan) > 3 then
      G.npcs:hitAt(v.pos.x + fx * v.spec.len, v.pos.z + fz * v.spec.len, v.spec.r, fx * v.speed, fz * v.speed, v.speed, false, 1, v.pos.y)
    end
    self:graze(v, fx, fz)
  end
  Vehicles.graze = function(self, v, fx, fz)
    local player = G.player
    if not T(player.vehicle) and not (T(player.seat) and T(player.seat.cab)) and (v.speed or nan) > 4 then
      local d = hypot(player.pos.x - (v.pos.x + fx * v.spec.len), player.pos.z - (v.pos.z + fz * v.spec.len))
      if d < v.spec.r + 0.35 and player.pos.y < 1 then
        player:damage(v.speed * 2.2, "ถูกรถชน")
        player.vel.x += fx * v.speed * 0.8
        player.vel.z += fz * v.speed * 0.8
        player.vel.y = 3
        player.onGround = false
        v.speed = 0
      end
    end
  end
  Vehicles.sync = function(self, v, dt)
    local S_ = v.spec
    if (S_.lean or 0) ~= 0 then
      local target = if T(v.driver) or v.ai or (T(v.route) and not v.getOn) then clamp(nil, -v.steerAng * v.speed * 0.12, -0.55, 0.55) else 0.12
      v.lean = damp(nil, v.lean, target, 6, if (dt or 0) ~= 0 then dt else 1)
      if (v.fallen or nan) > 0 then
        v.lean = lerp(nil, v.lean, R.num(if T(v.fallSide) then v.fallSide else 1) * 1.36, v.fallen * v.fallen)
      end
    else
      v.lean = 0
    end
    pose(nil, v, dt)
    v.wheelRot += v.speed * (if (dt or 0) ~= 0 then dt else 0) / S_.wheelR
    local still = not T(v.driver) and not v.ai and not T(v.route) and not v.getOn and math.abs(v.speed) < 0.05 and not v.knock and not v.tum
    local whole = still and not v.dented
    if T(v.full) and v.full.visible ~= whole then
      v.full.visible = whole
      v.body.visible = not whole
      for _, w in iter(v.wheels) do
        w.visible = not whole
      end
      if T(v.front) then
        v.front.visible = not whole
      end
    end
    if still then
      return
    end
    R.forEach(v.wheels, function(_, w, i)
      w.rotation.x = v.wheelRot
      if if T(v.spec.car) then w.position.z > 0 else i == 0 then
        w.rotation.y = R.num(if (v.slip or 0) ~= 0 then clamp(nil, R.num(v.steerAng) - v.slip * 0.8, -0.62, 0.62) else v.steerAng) * (if T(v.spec.car) then 1 else 0.6)
      end
    end)
    if T(v.front) then
      v.front.rotation.y = R.num(v.steerAng) * 0.6
    end
    local rider = if T(v.crew) and T(v.crew.mesh.visible) then v.crew else v.riderModel
    if (rider and rider ~= "") and T(rider.mesh.visible) then
      rider:setFar(G.camera.position:distanceToSquared(v.pos) > 170)
      rider:update(if (dt or 0) ~= 0 then dt else 0, 0)
    end
    if v.driver == G.player and G.player.mount then
      self:mountStep(G.player, v, if (dt or 0) ~= 0 then dt else 0)
      G.player.model.mesh.visible = true
    elseif v.driver == G.player then
      local m = G.player.model.mesh
      place(nil, v, S_.seat[1], rideY(nil, S_, G.player.model.H), S_.seat[2], m.position)
      m.rotation.order = "YXZ"
      m.quaternion:copy(v.group.quaternion)
      m.visible = not T(v.spec.car) or (G.player.mode == "tp" and not v.spec.tinted)
    end
  end
  E.Vehicles = Vehicles
end
