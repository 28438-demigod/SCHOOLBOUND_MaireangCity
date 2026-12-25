-- Made from the web game's src/entities/cast.js by roblox/tools/build.mjs. Change that file, not this one.
--!nocheck
--!nolint
return function(R, M, W)
local E = M["entities/cast"]
local len, ix, T, S, add, iter, nan = R.len, R.ix, R.T, R.S, R.add, R.iter, 0 / 0
local function round(x) return math.floor(x + 0.5) end
local function trunc(x) return x < 0 and math.ceil(x) or math.floor(x) end
local function hypot(a, b) return math.sqrt(a * a + b * b) end
local random = R.random
  local SKIN = M["lib/face"].SKIN
  local PALE = M["lib/face"].PALE
  local FAIR = M["lib/face"].FAIR
  local M_
  local KHAKI = R.ord({ shirt = "#b9a57a", pants = "#a8956a", shirtStyle = "long", emb = "#7a6a45" }, "shirt|pants|shirtStyle|emb")
  local ARMY = R.ord({ shirt = "#5d6845", pants = "#56613f", shirtStyle = "long", shoes = "#15130f", belt = "#2a2d1e", camo = { "#3d4a2c", "#7b7a52", "#4a3f2a", "#6f7d55" }, beret = "#3a1f24" }, "shirt|pants|shirtStyle|shoes|belt|camo|beret")
  local SPORT = R.ord(R.nul({ shirtStyle = "polo", pants = "#8b9096", slim = 0.84, shoes = "#f4f4f4", belt = nil, whistle = true, emb = "#ffffff" }, "belt"), "shirtStyle|pants|slim|shoes|belt|whistle|emb")
  local PURPLE = R.ord({ shirt = "#7d4fb0", shirtStyle = "polo", pants = "#17171b", emb = "#e8dcf5" }, "shirt|shirtStyle|pants|emb")
  local function dress(_, color, o)
    if o == nil then
      o = {}
    end
    return R.merge(R.nul({ shirt = color, skirt = color, shirtStyle = "short", belt = nil }, "belt"), o)
  end
  local function thai(_, blouse, cloth, sash) return R.nul({ shirt = blouse, shirtStyle = "long", skirt = cloth, long = true, hem = "#e0b84a", sash = sash, belt = nil, hairStyle = "bun" }, "belt") end
  local function F(_, o)
    return R.merge({ female = true, adult = true, height = 1.58, skin = SKIN.light, hairStyle = "long", hair = "#1a1410", emb = "#333333", socks = SKIN.light }, o)
  end
  local function PUPIL(_, o) return M_(nil, R.merge({ adult = false }, o)) end
  M_ = function(_, o) return R.merge({ female = false, adult = true, height = 1.7, skin = SKIN.tan, hairStyle = "short", hair = "#111111", emb = "#333333" }, o) end
  local STOUT = R.ord({ build = 1.2, belly = 1 }, "build|belly")
  local PLUMP = R.ord({ build = 1.15, belly = 0.6 }, "build|belly")
  local THIN = { build = 0.86 }
  local CAST = { {
    id = "dir",
    type = "director",
    name = "ผอ.แอ๊ด",
    title = "ผู้อำนวยการโรงเรียน",
    look = F(nil, R.merge(KHAKI, { skirt = "#a8956a", height = 1.6 }, PLUMP, { hairStyle = "bob" })),
    say = { "สวัสดีจ้ะ เรียนสนุกม้ายลูก?", "มีอะไรให้โรงเรียนช่วย บอก ผอ. ได้เสมอนะ", "ช่วยกันดูแลโรงเรียนของเรานะลูก" }
  }, {
    id = "dep",
    name = "รอง ผอ.ชำนาญ",
    title = "รองผู้อำนวยการ",
    room = "deputy",
    seat = 0,
    look = M_(nil, R.merge(KHAKI, { height = 1.69 })),
    say = { "สวัสดีครับ ตั้งใจเรียนนะ", "ช่วงนี้งานโรงเรียนเยอะ แต่สนุกดี", "มีอะไรปรึกษารองได้นะ" }
  }, {
    id = "somkid",
    name = "ครูศรีธรรมโศกราช",
    title = "ครูการงานอาชีพ",
    subj = { "การงานอาชีพ" },
    teach = { "home-ec" },
    room = "staff4",
    seat = 0,
    breaks = true,
    look = M_(nil, R.merge(ARMY, { hairStyle = "crew", height = 1.72, hunch = 0.3 })),
    say = { "ยืดอกหน่อย เดินให้สง่า!", "มีวินัยในตัวเอง ไปได้ไกลนะ", "วันนี้อากาศดี เหมาะกับฝึกแถว" }
  }, {
    id = "d0",
    type = "discipline",
    name = "ครูออย",
    title = "ครูวิทยาศาสตร์ · ฝ่ายปกครอง",
    teach = { "science" },
    room = "staff4",
    seat = 2,
    walk = 1.45,
    look = M_(nil, R.merge(KHAKI, { height = 1.74, hairStyle = "crew" })),
    say = { "แต่งกายเรียบร้อยดีมาก", "เดินในอาคาร อย่าวิ่งนะ", "มีเรื่องอะไรมาบอกครูได้" }
  }, {
    id = "t0",
    type = "teacher",
    name = "ครูตา",
    title = "ครูเคมี · ครูประจำชั้น ม.4/1",
    subj = { "เคมี", "แนะแนว", "ชุมนุม", "พัฒนาผู้เรียน", "โฮมรูม" },
    teach = { "lab" },
    room = "academic",
    seat = 0,
    lunch = true,
    look = F(nil, dress(nil, "#f3e6ea", R.merge({ height = 1.6 }, PLUMP, { hairStyle = "bob", print = { "#e0567a", "#f2a03d", "#5aa36a", "#c94f9b" } }))),
    say = { "ชุดดอกไม้ตัวนี้ครูชอบมากเลย", "กินข้าวเที่ยงให้ครบนะลูก", "วันนี้ดอกไม้หน้าอาคารสวยจัง" }
  }, {
    id = "t2",
    type = "teacher",
    name = "ครูใหม่",
    title = "ครูชีววิทยา",
    subj = { "ชีววิทยา" },
    teach = { "biolab" },
    room = "academic",
    seat = 1,
    lunch = true,
    look = F(nil, { shirt = "#1b1b1f", shirtStyle = "long", pants = "#151518", hairStyle = "ear", emb = "#3a3a40" }),
    say = { "สวัสดีจ้ะ", "ส่งงานครบหรือยังเอ่ย?", "สีดำใส่ง่ายดีนะ" }
  }, {
    id = "t9",
    type = "teacher",
    name = "ครูจ๊ะ",
    title = "ครูภาษาไทย",
    subj = {},
    teach = { "thai3" },
    room = "office",
    seat = 3,
    lunch = true,
    look = F(nil, dress(nil, "#d977b8", { print = { "#9a5fd0", "#f0a9d6", "#7b46b8" }, hem = "#8a55c8" })),
    say = { "ยิ้มเข้าไว้นะลูก", "ชมพูกับม่วงเข้ากันดีม้าย?", "มีเรื่องไม่สบายใจมาคุยได้นะ" }
  }, {
    id = "nurse",
    type = "nurse",
    name = "ครูบุ๋ม",
    title = "ครูสังคมศึกษา · ห้องพยาบาล",
    subj = { "สังคมศึกษา", "ประวัติศาสตร์" },
    teach = { "social2" },
    look = F(nil, R.merge({ shirt = "#f0b8a8", shirtStyle = "short", pants = "#2b2f3a", skirt = "#3a3f55" }, THIN, { hairStyle = "long" })),
    say = { "ล้างมือบ่อย ๆ นะ", "ปวดหัวหรือ? มานอนพักที่เตียงได้นะ", "ดูแลสุขภาพด้วยนะลูก" }
  }, {
    id = "thawi",
    name = "ครูทวีพร",
    title = "ครู",
    slides = true,
    look = M_(nil, R.merge(R.nul({
    shirt = "#1f8fd6",
    shirtStyle = "tee",
    emb = "#1f8fd6",
    pants = "#1f8fd6",
    belt = nil,
    shoes = "#f4f4f4",
    glove = "#f7f7f4",
    catSuit = true,
    longSleeve = true,
    hood = "#1f8fd6",
    height = 1.68
  }, "belt"), STOUT)),
    say = { "ทางลาดตรงนี้ลื่นจังหู!", "โอ๊ย... ไม่เจ็บ ๆ ชุดมันนุ่ม", "วันนี้ใส่ชุดแมวสีฟ้ามา เด็ก ๆ ชอบกันใหญ่", "ขออีกรอบ!" }
  }, {
    id = "ef",
    name = "ครูเอฟ",
    title = "ครู · รด.",
    subj = { "ลูกเสือ/รด." },
    teach = {},
    room = "staff4",
    seat = 1,
    breaks = true,
    look = M_(nil, R.merge(ARMY, R.nul({ beret = nil, cap = "#4a5538", height = 1.75 }, "beret"))),
    say = { "พร้อมลุยเสมอครับ", "ซ้อมบ่อย ๆ เดี๋ยวก็เก่ง", "ดื่มน้ำเยอะ ๆ นะ แดดแรง" }
  }, {
    id = "tb",
    type = "teacher",
    name = "ครูบอล",
    title = "ครูดนตรี",
    subj = { "ดนตรี" },
    teach = { "music" },
    room = "music",
    plays = true,
    look = M_(nil, {
    shirt = "#8a8f96",
    shirtStyle = "tee",
    emb = "#8a8f96",
    race = { "#d8262e", "#ffd21f" },
    pants = "#26282d",
    shoes = "#e8e8e8",
    skin = SKIN.dark,
    height = 1.85,
    build = 1.3,
    belly = 1.25
  }),
    say = { "เข้าห้องดนตรีมาเลย อยากลองเล่นอะไร?", "ฟังจังหวะให้ดี แล้วค่อยตีกลองนะ", "เสื้อลายรถแข่งตัวนี้ตัวโปรดเลยนะ" }
  }, {
    id = "t3",
    type = "teacher",
    name = "ครูอารมณ์",
    title = "ครูภาษาอังกฤษ",
    subj = { "ภาษาอังกฤษ" },
    teach = { "eng1" },
    room = "eng1",
    desk = true,
    lunch = true,
    look = F(nil, R.merge({ shirt = "#8fb8d8", shirtStyle = "short", pants = "#2b2f3a" }, THIN, { mask = "#dbe7f0", hairStyle = "pony" })),
    say = { "Good morning จ้ะ!", "ฝุ่นเยอะ ใส่แมสไว้ดีกว่า", "วันนี้ตั้งใจเรียนนะลูก" }
  }, {
    id = "d1",
    type = "discipline",
    name = "ครูปอ",
    title = "ครูสุขศึกษา · มวย · ครูเวร",
    subj = { "สุขศึกษา" },
    teach = { "health", "boxing" },
    rare = true,
    walk = 1.4,
    room = "academic",
    seat = 3,
    look = M_(nil, R.merge(SPORT, { shirt = "#2f9e57", height = 1.7 }, PLUMP, { stick = true })),
    say = { "เห็นไม้นี่ม้าย? เข้าเรียนให้ตรงเวลานะ!", "เดินดี ๆ อย่าวิ่งบนระเบียง", "ใครโดดเรียน ครูตามเจอทุกคน" }
  }, {
    id = "thong",
    name = "ครูธง",
    title = "ครูสังคมศึกษา",
    subj = {},
    teach = { "social1" },
    rare = true,
    route = "court",
    room = "academic",
    seat = 2,
    look = M_(nil, R.merge(SPORT, { shirt = "#1f5fbf" }, THIN, { hairStyle = "thin" })),
    say = { "วอร์มร่างกายก่อนเล่นกีฬานะ", "ไปวิ่งกับครูม้าย?", "เล่นกีฬาแล้วสดชื่นดี" }
  }, {
    id = "t5",
    type = "teacher",
    name = "ครูด้วง",
    title = "ครูพลศึกษา",
    subj = { "พลศึกษา" },
    teach = {},
    route = "track",
    look = M_(nil, R.merge(SPORT, { shirt = "#d9772b" }, THIN)),
    say = { "เดินรอบสนามวันละรอบ สุขภาพดี", "สนามเพิ่งตัดหญ้า วิ่งสบายเลย", "มาเล่นบอลกันตอนเย็นนะ" }
  }, {
    id = "t6",
    type = "teacher",
    name = "ครูแบงค์",
    title = "ครูคอมพิวเตอร์",
    subj = { "คอมพิวเตอร์" },
    teach = { "computer" },
    stay = true,
    room = "computer",
    desk = true,
    look = M_(nil, R.merge({ shirt = "#4f6d8f", shirtStyle = "polo", pants = "#26282d" }, PLUMP)),
    say = { "เซฟงานบ่อย ๆ นะ ไฟดับขึ้นมาจะร้อง", "ครูอยู่ห้องคอมทั้งวันแหละ", "ลองปิดแล้วเปิดใหม่ดูหรือยัง?" }
  }, {
    id = "ray",
    type = "teacher",
    name = "ครูเรย์",
    title = "ครูภาษาอังกฤษ",
    subj = {},
    teach = { "eng3" },
    room = "academic",
    seat = 4,
    feeds = true,
    look = F(nil, { shirt = "#5f8f7a", shirtStyle = "long", pants = "#2f3f55", helmet = "#e8e8ea", hairStyle = "bob" }),
    say = { "น้องหมาหิวแล้ว มากินข้าวกันลูก", "ลูบหัวได้นะ ไม่กัด", "หมวกกันน็อกหรือ? เดี๋ยวขับรถต่อ เลยไม่ถอด" }
  }, {
    id = "pin",
    type = "teacher",
    name = "ครูพิณ",
    title = "ครูฟิสิกส์",
    subj = { "ฟิสิกส์" },
    teach = { "physics" },
    room = "staff2",
    seat = 1,
    lunch = true,
    look = F(nil, R.merge(PURPLE, THIN, { hairStyle = "long" })),
    say = { "สวัสดีจ้ะ", "วันนี้ใส่สีม่วงมาคู่กับครูกบเลย", "แรงเท่ากับมวลฟูณฟวามเร่งนะลูก" }
  }, {
    id = "phat",
    type = "teacher",
    name = "ครูพัช",
    title = "ครู",
    subj = {},
    teach = {},
    room = "staff2",
    seat = 3,
    lunch = true,
    look = F(nil, { shirt = "#f2d16b", shirtStyle = "short", skirt = "#4a5a86", height = 1.47, hairStyle = "bob" }),
    say = { "กระดานข้างบนเอื้อมไม่ถึง ลบให้ครูหน่อยลูก", "อ่านหนังสือวันละหน้านะ", "รู้จักบ้านเราให้มากกว่าในหนังสือนะ" }
  }, {
    id = "kob",
    type = "teacher",
    name = "ครูกบ",
    title = "ครูคณิตศาสตร์",
    subj = {},
    teach = { "math1" },
    room = "staff2",
    seat = 0,
    lunch = true,
    look = F(nil, R.merge(PURPLE, THIN, { hairStyle = "pony" })),
    say = { "สีม่วงสวยใช่ม้าย?", "สู้ ๆ นะลูก", "เย็นนี้กลับบ้านดี ๆ นะ" }
  }, {
    id = "sai",
    name = "ครูทราย",
    title = "ห้องนาฏศิลป์",
    teach = { "dance" },
    room = "dance",
    seat = 0,
    look = F(nil, R.merge({ shirt = "#f6f1e4", shirtStyle = "short", skirt = "#a83246", height = 1.48 }, THIN, { hairStyle = "bun" })),
    say = { "มาซ้อมรำกันม้าย?", "ครูอยู่ห้องนี้ทั้งวันแหละ แวะมาได้", "ตั้งวงสวย ๆ หลังตรงนะลูก" }
  }, {
    id = "t4",
    name = "ครูAonz อริยสัจ",
    title = "บรรณารักษ์",
    room = "library",
    desk = true,
    look = M_(nil, { shirt = "#23283a", suit = "#2e3550", shirtStyle = "long", pants = "#23283a", tieColor = "#b3202e", emb = "#23283a", hairStyle = "up", height = 1.74 }),
    say = { "ทุกปัญหามีสาเหตุ และมีทางแก้เสมอ", "ผมตั้งแบบนี้ใช้เวลาครึ่งชั่วโมงเลยนะ", "มีสติทุกก้าวนะครับ" }
  }, {
    id = "t7",
    type = "teacher",
    name = "ครูแต๋น",
    title = "ครูภาษาไทย",
    subj = { "ภาษาไทย" },
    teach = { "thai1" },
    room = "office",
    seat = 1,
    look = F(nil, R.merge(thai(nil, "#f7ead2", "#8c2f4a", "#d95f86"), PLUMP)),
    say = { "ชุดไทยใส่แล้วสวยทุกคนแหละ", "วันสำคัญแต่งไทยมาด้วยกันนะ", "ยิ้มสวย ไหว้สวย ลูก" }
  }, {
    id = "don",
    type = "teacher",
    name = "ครูดล",
    title = "ครูภาษาไทย",
    subj = {},
    teach = { "thai2" },
    room = "office",
    seat = 2,
    look = F(nil, R.merge(thai(nil, "#f3f0e6", "#2f5f4a", "#e0a83a"), PLUMP)),
    say = { "ผ้าไทยเย็นสบาย ใส่ได้ทุกวัน", "อ่านออกเสียงให้ชัด ๆ นะลูก", "สวัสดีจ้ะลูก" }
  }, {
    id = "jaeng",
    type = "teacher",
    name = "ครูแจง",
    title = "ครูภาษาอังกฤษ",
    subj = {},
    teach = { "eng4" },
    room = "office",
    seat = 0,
    lunch = true,
    look = F(nil, dress(nil, "#6fa8c9", R.merge({ height = 1.48 }, THIN, { print = { "#e9f3f8" }, hairStyle = "pony" }))),
    say = { "Hello จ้ะ วันนี้ท่องศัพท์มาหรือยัง?", "ค่อย ๆ ทำ เดี๋ยวก็เสร็จ", "พักบ้างนะลูก" }
  }, {
    id = "t1",
    type = "teacher",
    name = "ครูวะ",
    title = "ครูคณิตศาสตร์",
    subj = { "คณิตศาสตร์" },
    teach = { "math3" },
    room = "math3",
    desk = true,
    lunch = true,
    look = M_(nil, R.merge(KHAKI)),
    say = { "สวัสดีครับ", "การบ้านส่งวันนี้นะ", "ตั้งใจเรียนนะพวกเรา" }
  }, {
    id = "t8",
    type = "teacher",
    name = "ครูธร",
    title = "ครูภาษาอังกฤษ · โค้ชเปตอง",
    coach = { "เล็งลูกเป้าก่อน แล้วค่อยโยน", "ข้อมือนิ่ง ๆ ลูกจะไม่ส่าย", "ลูกนี้สวย! เอาอีกลูก", "ยืนในวงให้เต็มเท้านะลูก", "เก่ง ดาด้า ดูครูโยนนะ" },
    subj = { "กิจกรรม 3R" },
    teach = { "eng2" },
    room = "eng2",
    desk = true,
    look = M_(nil, { shirt = "#f6f6f2", shirtStyle = "short", pants = "#17171b", emb = "#d8d8d2", amulet = true, hairStyle = "crew" }),
    say = { "คิดดี ทำดีนะลูก", "เดินทางปลอดภัยนะ", "ไหว้พระก่อนสอบ แล้วต้องอ่านหนังสือด้วยนะ" }
  }, {
    id = "orawan",
    type = "teacher",
    name = "ครูอ้อย",
    title = "ครูศิลปะ",
    subj = { "ศิลปะ" },
    teach = { "art" },
    room = "staff2",
    seat = 2,
    look = F(nil, dress(nil, "#7a2f55", R.merge(PLUMP, { print = { "#e0b84a", "#c98f3a" }, hem = "#e0b84a", hairStyle = "bun" }))),
    say = { "วาดผิดไม่มีหรอก มีแต่วาดไม่เหมือนใคร", "ลายไทยชุดนี้สวยใช่ม้าย?", "เดินทางกลับบ้านดี ๆ นะลูก", "สวัสดีจ้ะ" }
  }, {
    id = "ti",
    type = "teacher",
    name = "ครูตี่",
    title = "ครูคณิตศาสตร์",
    subj = {},
    teach = { "math2" },
    room = "math2",
    desk = true,
    lunch = true,
    look = F(nil, { shirt = "#3f8f8a", shirtStyle = "short", skirt = "#2b3350", height = 1.6, build = 1.3, belly = 1.2, hairStyle = "bob", glasses = true }),
    say = { "สูตรคูณท่องได้ถึงแม่ไหนแล้วลูก?", "โจทย์ข้อนี้ไม่ยาก ค่อย ๆ คิด", "ใครทำเสร็จก่อน ครูมีขนมให้" }
  }, {
    id = "boem",
    name = "นายทะเบียนเบิ้ม",
    title = "งานทะเบียน",
    room = "office",
    seat = 4,
    lunch = true,
    look = M_(nil, { shirt = "#e9eef4", shirtStyle = "short", pants = "#2b2f3a", height = 1.72, build = 1.24, belly = 1.05, glasses = true, emb = "#c9d2dc" }),
    say = { "มาติดต่องานทะเบียนหรือครับ?", "เอกสารกองนี้ต้องเสร็จวันนี้", "ใบ ปพ. ขอล่วงหน้าสามวันนะ" }
  }, {
    id = "big",
    name = "นายทะเบียนบิ๊ก",
    title = "งานทะเบียน",
    room = "office",
    seat = 5,
    lunch = true,
    look = M_(nil, { shirt = "#a9c6e8", shirtStyle = "short", pants = "#22252c", height = 1.8, build = 1.12, hairStyle = "side", skin = SKIN.brown, emb = "#8aa9cc" }),
    say = { "กรอกชื่อให้ครบทุกช่องนะครับ", "เครื่องพิมพ์กระดาษติดอีกแล้ว", "รอแป๊บนะ เดี๋ยวหาแฟ้มให้" }
  }, {
    id = "golf",
    type = "barber",
    seat = 1,
    dressK = 0,
    pose = "game",
    name = "กอล์ฟ",
    tag = "บาร์เบอร์",
    title = "นักเรียน · ช่างตัดผมประจำแก๊ง",
    look = PUPIL(nil, { height = 1.72, hairStyle = "twoblock" }),
    say = { "จะตัดผมม้าย? ยืนในวงแดงเลย เดี๋ยวลุกไปตัดให้", "แป๊บนะ ขอจบตานี้ก่อน", "ตัดฟรี เลี้ยงน้ำแก้วเดียวพอ", "ถ้าครูถาม บอกว่าเรานั่งกินข้าวอยู่นะ", "เมื่อวานมือลั่นนิดเดียวเอง ไม่ต้องกลัว" }
  }, {
    id = "janitor",
    type = "janitor",
    name = "นักการภารโรง 1",
    title = "นักการภารโรง",
    walk = 1,
    look = M_(nil, { shirt = "#17171a", shirtStyle = "long", pants = "#141416", cap = "#17171a", trimmer = true, height = 1.66, emb = "#17171a" }),
    say = { "เพิ่งตัดหญ้าเสร็จ สวยม้าย?", "ทิ้งขยะลงถังด้วยนะหู", "ระวังเศษหญ้ากระเด็นนะ" }
  }, {
    id = "janitor2",
    type = "janitor",
    name = "นักการภารโรง 2",
    title = "นักการภารโรง",
    walk = 1.05,
    look = M_(nil, { shirt = "#17171a", shirtStyle = "long", pants = "#141416", trimmer = true, height = 1.7, emb = "#17171a", skin = SKIN.brown }),
    say = { "หญ้าโตไวจัง หน้าฝนนี่", "เครื่องนี้หนักเอาเรื่องอยู่", "เดี๋ยวไปตัดข้างสนามต่อ" }
  }, {
    id = "nakob",
    type = "driver",
    name = "น้ากบรถตู้",
    title = "คนขับรถตู้",
    post = { -25.3, 13.6, math.pi },
    look = M_(nil, R.nul({ shirt = "#c8202a", shirtStyle = "tee", emb = "#c8202a", emblem = "bull", pants = "#131316", slim = 0.8, belt = nil, shoes = "#e8e8e8", skin = SKIN.brown }, "belt")),
    say = { "ขึ้นรถตู้กับน้าม้าย?", "มอไซคันแดงนั่น น้าแต่งเองกับมือ", "คาดเข็มขัดก่อนนะหู" }
  } }
  E.CAST = CAST
  local FIGURE = R.ord({
    dir = { "side", { bust = 1.2, waist = 0.93 } },
    t0 = { "see", { bust = 1.35, waist = 0.89, hips = 1.03 } },
    t2 = { "side", { bust = 1.05, waist = 0.92 } },
    t9 = { "part", { bust = 1.25, waist = 0.89, hips = 1.05 } },
    nurse = { "part", { bust = 0.85, waist = 0.94 } },
    t3 = { "see", { bust = 0.9, waist = 0.93 } },
    ray = { "side", { bust = 1.15, waist = 0.9, hips = 1.04 } },
    pin = { "part", { bust = 1.2, waist = 0.92, hips = 1.05 } },
    phat = { "full", { bust = 0.95, waist = 0.98 } },
    kob = { "see", { bust = 0.75, waist = 0.94 } },
    sai = { "part", { bust = 1.1, waist = 0.9, hips = 1.05 } },
    t7 = { "part", { bust = 1.2, waist = 0.9, hips = 1.04 } },
    don = { "side", { bust = 1.3, waist = 0.92, hips = 1.03 } },
    jaeng = { "side", { bust = 0.85, waist = 0.93 } },
    orawan = { "side", { bust = 1.1, waist = 0.97 } },
    ti = { "side", { bust = 1.35, waist = 0.94 } }
  }, "dir|t0|t2|t9|nurse|t3|ray|pin|phat|kob|sai|t7|don|jaeng|orawan|ti")
  local AGE = R.ord({
    dir = { 57, 0.3 },
    dep = { 57, 0.7 },
    somkid = { 55, 0.5 },
    d0 = { 46, 0.15 },
    t0 = { 53, 0.25 },
    t2 = { 39 },
    t9 = { 45, 0.1 },
    nurse = { 46, 0.1 },
    thawi = { 48, 0.2 },
    ef = { 40 },
    tb = { 39 },
    t3 = { 51, 0.2 },
    d1 = { 48, 0.2 },
    thong = { 58, 0.8 },
    t5 = { 55, 0.6 },
    t6 = { 38 },
    ray = { 41 },
    pin = { 40 },
    phat = { 53, 0.3 },
    kob = { 43 },
    sai = { 39 },
    t4 = { 46, 0.2 },
    t7 = { 56, 0.45 },
    don = { 57, 0.6 },
    jaeng = { 45, 0.1 },
    t1 = { 58, 0.75 },
    t8 = { 50, 0.35 },
    orawan = { 55, 0.4 },
    ti = { 53, 0.35 },
    boem = { 51, 0.3 },
    big = { 42 },
    janitor = { 54, 0.4 },
    janitor2 = { 52, 0.35 },
    nakob = { 47, 0.15 }
  }, "dir|dep|somkid|d0|t0|t2|t9|nurse|thawi|ef|tb|t3|d1|thong|t5|t6|ray|pin|phat|kob|sai|t4|t7|don|jaeng|t1|t8|orawan|ti|boem|big|janitor|janitor2|nakob")
  for _, o in CAST do
    if T(FIGURE[ix(o.id)]) then
      R.O_assign(o.look, { fringe = FIGURE[ix(o.id)][1] }, FIGURE[ix(o.id)][2])
    end
    if T(AGE[ix(o.id)]) then
      local _t1 = AGE[ix(o.id)]
      o.look.age = _t1[1]
      local _t2 = _t1[2]
      if _t2 == nil then
        _t2 = 0
      end
      o.look.grey = _t2
    end
  end
  local GATE = { {
    id = "guard",
    name = "ลุงยาม",
    type = "guard",
    title = "ยามโรงเรียน",
    walk = 1.1,
    look = M_(nil, {
    skin = SKIN.brown,
    hair = "#20160f",
    build = 0.97,
    height = 1.7,
    hairStyle = "crew",
    shirt = "#1d2a4a",
    shirtStyle = "short",
    pants = "#1d2a4a",
    cap = "#1d2a4a",
    emb = "#ffd21f"
  })
  }, {
    id = "shopkeeper",
    name = "ป้าจิ๊บ",
    type = "shopkeeper",
    title = "ร้านตามสั่งป้าจิ๊บ",
    walk = 1,
    look = F(nil, {
    skin = SKIN.light,
    hair = "#1a1410",
    build = 1.035,
    height = 1.635,
    hairStyle = "pony",
    shirt = "#e74c3c",
    shirtStyle = "short",
    pants = "#333",
    apron = "#f4f4f4",
    bust = 1.3,
    waist = 0.93,
    hips = 1.05
  })
  }, {
    id = "mee",
    name = "ครูหมี",
    type = "warden",
    title = "ครูเวรประตู ร.ร.วัดไม้เรียง",
    walk = 1.15,
    keeps = true,
    tough = 1.4,
    power = 1.3,
    look = M_(nil, {
    skin = SKIN.tan,
    height = 1.66,
    build = 1.2,
    belly = 1.05,
    hairStyle = "crew",
    shirt = "#17171a",
    shirtStyle = "polo",
    pants = "#141416",
    emb = "#17171a",
    belt = "#0d0d0f",
    shoes = "#131313",
    whistle = "#f2f2ee",
    age = 44
  }),
    say = { "ประตูยังไม่เปิดนะ ไว้วันหลังค่อยมา", "ครูเฝ้าอยู่นี่แหละ ไม่ไปไหน", "ข้ามถนนดูรถด้วยนะ แถวนี้รถเร็ว", "แดดร้อนจัง ขอยืนใต้ป้ายหน่อย", "โรงเรียนประถมนะ เธอตัวโตไปแล้ว" },
    angry = { "ปรี๊ด!! ทำอะไรของเธอ!", "กล้ามากนะ มานี่เลย!" }
  } }
  E.GATE = GATE
  local VENDORS = { {
    name = "ป้าจอย",
    look = F(nil, R.nul({
    height = 1.6,
    build = 1.42,
    belly = 1.45,
    shoulders = 0.92,
    skin = SKIN.tan,
    hairStyle = "low",
    fringe = "back",
    shirt = "#f08cb4",
    shirtStyle = "tee",
    emb = "#f08cb4",
    pants = "#3a3f52",
    socks = "#3a3f52",
    belt = nil,
    apron = "#fdf6ea",
    shoes = "#4a3a34",
    age = 50,
    grey = 0.15
  }, "belt")),
    say = { "เส้นเล็กหรือเส้นใหญ่ดีลูก?", "น้ำซุปนี่ป้าเคี่ยวตั้งแต่ตีห้า", "ชิมก่อนปรุงนะลูก พริกป้าเผ็ดจริง", "ผักเพิ่มได้ ไม่คิดตังค์" }
  }, {
    name = "พี่เต้ย",
    look = M_(nil, R.nul({
    height = 1.75,
    build = 0.84,
    skin = SKIN.tan,
    hairStyle = "twoblock",
    shirt = "#f2f2ee",
    shirtStyle = "tee",
    emb = "#f2f2ee",
    pants = "#23262e",
    belt = nil,
    apron = "#2f3a4c",
    shoes = "#26282c",
    age = 29
  }, "belt")),
    say = { "ต้มหรือทอดดีน้อง? ผสมก็มี", "น้ำจิ้มสูตรพี่เอง ขิงถึง พริกถึง", "เอาหนังไม่เอาหนัง บอกได้เลย", "น้ำซุปเติมได้ ไม่ต้องเกรงใจ" }
  }, {
    name = "ลุงเล็ก",
    look = M_(nil, {
    height = 1.76,
    build = 0.98,
    belly = 0.45,
    skin = SKIN.tan,
    hair = "#ffffff",
    hairStyle = "side",
    shirt = "#e9e2cf",
    shirtStyle = "short",
    emb = "#e9e2cf",
    pants = "#4a4238",
    belt = "#2c211a",
    apron = "#7a4a2c",
    shoes = "#2c211a",
    age = 64
  }),
    say = { "ชาเย็นหรือชาร้อนดีหลาน?", "ลุงชงแบบโบราณ ใช้ถุงผ้า หอมกว่า", "หวานน้อยบอกลุงก่อนนะ", "แก้วนี้แก่ชานิด กินแล้วไม่ง่วงในคาบ" }
  }, {
    name = "พี่น้อย",
    look = M_(nil, R.nul({
    hair = "#d8a23a",
    hairStyle = "side",
    height = 1.78,
    build = 1.1,
    belly = 0.65,
    shirt = "#f3a6c0",
    shirtStyle = "tee",
    emb = "#f3a6c0",
    pants = "#e8923a",
    tiger = true,
    belt = nil,
    apron = "#fdf6ea",
    shoes = "#f4f4f4"
  }, "belt")),
    say = { "มาจ้ะน้อง วันนี้เอาแกงอะไรดีจ๊ะ?", "ข้าวสวยร้อน ๆ เพิ่มข้าวฟรีจ้า", "กางเกงลายเสือตัวนี้ตัวโปรดพี่เลยนะ", "ไข่เจียวกรอบ ๆ พี่ทอดใหม่ให้เลย", "กินให้อิ่มนะจ๊ะ บ่ายจะได้ไม่หลับในห้อง" }
  } }
  E.VENDORS = VENDORS
  local function RUN(_, o)
    return M_(nil, R.merge(R.nul({ adult = false, shirt = "#1f5fbf", shirtStyle = "tee", emb = "#ffd21f", pants = "#15182a", pantsStyle = "shorts", belt = nil, shoes = "#f0f0f0", slim = 0.92 }, "belt"), o))
  end
  local function fullName(_, d)
    local _t4 = d.tag
    if not T(_t4) then
      local _t3 = R.re("^ม\\.(\\d\\/\\d)", ""):exec(if T(d.title) then d.title else "")
      _t4 = (if T(_t3) then _t3 else {})[2]
    end
    local c = _t4
    return if T(c) and not R.endsWith(d.name, c) then S(d.name) .. " " .. S(c) else d.name
  end
  E.fullName = fullName
  local ATHLETES = R.map(({ {
    id = "eggoat",
    name = "ไข่โอ้ต",
    title = "ม.6/1 · นักกีฬาวิ่ง",
    post = { 31, 34.2 },
    face = math.pi,
    look = RUN(nil, { shirt = "#d8262e", hairStyle = "twoblock", skin = SKIN.brown, height = 1.73 }),
    say = { "มาซ้อมวิ่งกันม้าย? เข้ามาในวงแดงเลย", "วิ่งทุกวัน เดี๋ยวก็เร็วขึ้นเอง", "หายใจให้เป็นจังหวะ อย่ากลั้น" }
  }, {
    id = "pop",
    name = "ป็อปปี้",
    title = "นักกีฬาวิ่ง",
    tag = "นักวิ่ง",
    jog = 0,
    look = RUN(nil, { hairStyle = "crew", height = 1.76 }),
    say = { "อีกรอบเดียว!", "วันนี้ลมดี วิ่งสบาย", "อย่าขวางลู่นะ" }
  }, {
    id = "omsin",
    name = "ออมสิน",
    title = "ม.6/2 · นักกีฬาวิ่ง",
    jog = 6,
    look = RUN(nil, R.merge({ hairStyle = "side", height = 1.7 }, THIN, { hunch = 0.16, amulet = true })),
    say = { "เก็บแรงไว้โค้งสุดท้าย", "หิวน้ำจังหู", "วิ่งคู่กันม้าย?" }
  }, {
    id = "tonkla",
    name = "ต้นกล้า",
    title = "นักกีฬาวิ่ง",
    tag = "นักวิ่ง",
    post = { 21.5, 41.5 },
    look = RUN(nil, { hairStyle = "middle", height = 1.75 }),
    say = { "ยืดเส้นก่อนวิ่งทุกครั้งนะ", "เมื่อวานซ้อมหนัก ขายังตึงอยู่เลย" }
  }, {
    id = "arm",
    name = "อาร์ม",
    title = "นักกีฬาวิ่ง",
    tag = "นักวิ่ง",
    post = { 24, 42.6 },
    look = RUN(nil, { hairStyle = "short", height = 1.76, build = 1.08 }),
    say = { "แข่งคราวหน้าต้องได้เหรียญ", "ใครเร็วสุดในกลุ่มหรือ? ก็ไข่โอ้ตนั่นแหละ" }
  }, {
    id = "dan",
    crew = "m41",
    name = "แดน",
    title = "ม.4/1 · นักกีฬาวิ่ง",
    jog = 3,
    look = RUN(nil, { hairStyle = "spiky", height = 1.7, skin = SKIN.brown }),
    say = { "พักแป๊บ เดี๋ยววิ่งต่อ", "รองเท้าคู่นี้วิ่งดีจัง", "วิ่งทั้งวัน ดีกว่านั่งทั้งวัน" }
  } }), function(_, o) return R.merge({ type = "athlete", squad = true, walk = 1.4 }, o) end)
  E.ATHLETES = ATHLETES
  local HONOURS = { { name = "ครูด้วง สปอร์ต", sub = "ครูพลศึกษา · โรงเรียนไม้เรียงประชาสรรค์", look = R.find(CAST, function(_, o) return o.id == "t5" end).look }, { name = "ฟีฟ่า", sub = "ศิษย์เก่า · โรงเรียนไม้เรียงประชาสรรค์", look = RUN(nil, { hairStyle = "sweep", height = 1.74, skin = SKIN.tan }) } }
  E.HONOURS = HONOURS
  local ROAMERS = { {
    id = "prachya",
    type = "roamer",
    name = "ปรัชญา",
    title = "ม.3/3",
    junior = true,
    dressK = 1,
    walk = 1.3,
    temper = true,
    bumps = { 2, 2 },
    power = 1.5,
    life = 5,
    loop = 0,
    look = PUPIL(nil, { height = 1.8, build = 1.22, skin = SKIN.light, hairStyle = "crew", down = 0.42, hunch = 0.1 }),
    say = { "อย่ามายุ่ง", "มองไหร", "หลีกไป", "วันนี้อารมณ์ไม่ดี" },
    angry = { "อยากมีเรื่องหรือ!", "หาเรื่องหรือ!", "มาดิ!" },
    hit = { "หนอย!", "เจอนี่!" }
  }, {
    id = "chu",
    type = "roamer",
    name = "ชูมิวสิค",
    title = "ม.6/4",
    dressK = 0,
    walk = 1.15,
    pen = true,
    touchy = 4,
    bumps = { 2, 3 },
    power = 5,
    loop = 1,
    look = PUPIL(nil, { height = 1.56, build = 0.84, skin = SKIN.brown, hairStyle = "short", down = 0.46, hunch = 0.16, soil = 1, gear = "speaker" }),
    say = { "...", "หลีกหน่อย", "เดินดูพื้นอยู่ อย่ากวน", "ไม่มีไหร" },
    angry = { "อย่ามาแตะ!", "เตือนแล้วนะ!" },
    hit = { "บอกแล้วว่าอย่า!" }
  }, {
    id = "tonor",
    type = "roamer",
    name = "ประธานต้นอ้อ",
    title = "ประธานนักเรียน",
    wear = "pe",
    dressK = 1,
    walk = 1.3,
    trips = "drain",
    nonstop = true,
    route = { "drainC", "drainD", "drainE", "drainA" },
    look = F(nil, { adult = false, headScale = 1.045, height = 1.6, build = 1.44, belly = 1.45, shoulders = 0.9, skin = PALE, socks = PALE, hairStyle = "pony", arm = "board" }),
    say = { "สภานักเรียนยินดีรับฟังทุกปัญหา", "เดี๋ยวประชุมต่อ ขอเดินคิดก่อน", "เอกสารเยอะจนไม่ได้มองทางเลย", "ใครเห็นฝาท่อบ้าง?" },
    angry = { "เรื่องนี้เข้าที่ประชุมแน่!", "ใจเย็นก่อน คุยกันดี ๆ!" }
  } }
  E.ROAMERS = ROAMERS
  local function HOODY(_, c) return { shirt = c, shirtStyle = "long", hoodie = c, crest = false, emb = c, collar = "#f4f5f2" } end
  local function JACKET(_, c)
    return R.nul({ shirt = c, shirtStyle = "long", jacket = c, collar = nil, crest = false, scarf = nil, beret = nil, tie = nil, emb = c, belt = nil }, "collar|scarf|beret|tie|belt")
  end
  local function OPEN(_, c) return { shirt = c, shirtStyle = "long", open = c, crest = false, emb = c, collar = "#f4f5f2" } end
  local VARSITY = R.ord(R.nul({ shirt = "#c22a34", shirtStyle = "long", varsity = "#f4f5f2", sleeves = "#f4f5f2", collar = nil, crest = false, scarf = nil, beret = nil, tie = nil, emb = "#f4f5f2" }, "collar|scarf|beret|tie"), "shirt|shirtStyle|varsity|sleeves|collar|crest|scarf|beret|tie|emb")
  local function DENIM(_, c)
    return R.nul({ shirt = c, shirtStyle = "long", denim = c, crest = false, emb = c, collar = "#4f7093", scarf = nil, beret = nil, tie = nil }, "scarf|beret|tie")
  end
  local function TEAM(_, c, ...)
    local bands = { ... }
    return R.nul({ shirt = c, shirtStyle = "long", sport = bands, collar = nil, crest = false, scarf = nil, beret = nil, tie = nil, emb = c }, "collar|scarf|beret|tie")
  end
  local function STRIPED(_, c, band) return R.merge(TEAM(nil, c), R.nul({ sport = nil, stripes = band }, "sport")) end
  local NAVY = "#2450a8"
  local RED = "#c22a34"
  local YELLOW = "#e8b92a"
  local function GIRL(_, o) return F(nil, R.merge({ adult = false, headScale = 1.045 }, o)) end
  local GANG_G = R.ord({ type = "student", cls = 9, title = "ม.5/2", gang = "girls52" }, "type|cls|title|gang")
  local GANG_B = R.ord({ type = "student", cls = 9, title = "ม.5/2", gang = "boys52" }, "type|cls|title|gang")
  local G41 = R.ord({ type = "student", cls = 6, title = "ม.4/1", gang = "m41" }, "type|cls|title|gang")
  local G61 = R.ord({ type = "student", cls = 10, title = "ม.6/1" }, "type|cls|title")
  local G62 = R.ord({ type = "student", cls = 11, title = "ม.6/2" }, "type|cls|title")
  local G21 = R.ord({ type = "student", cls = 2, title = "ม.2/1", eats = true }, "type|cls|title|eats")
  local G31 = R.ord({ type = "student", cls = 4, title = "ม.3/1", eats = true }, "type|cls|title|eats")
  local G42 = R.ord({ type = "student", cls = 7, title = "ม.4/2", gang = "chimi", eats = true, often = true }, "type|cls|title|gang|eats|often")
  local G64 = R.merge(G62, { title = "ม.6/4" })
  local G63 = R.merge(G62, { title = "ม.6/3" })
  local NAMTABLE = R.ord({ gang = "namtable", day = "namtable" }, "gang|day")
  local YARD = { gang = "yard" }
  local FARM = R.ord({ gang = "farm", from = "vroad8" }, "gang|from")
  local WELD = R.ord({ glove = "#9a6a3a", apron = "#7a5232" }, "glove|apron")
  local SHOP = R.ord({ gang = "shop", day = "career1", pals = true }, "gang|day|pals")
  local G32 = R.ord({ type = "student", cls = 5, title = "ม.3/2" }, "type|cls|title")
  local B32 = R.merge(G32, { gang = "b32", wear = "uniform" })
  local G51 = R.ord({ type = "student", cls = 8, title = "ม.5/1" }, "type|cls|title")
  local G53 = R.merge(G51, { title = "ม.5/3", gang = "b53" })
  local TWIN = R.ord({ height = 1.72, build = 0.84, skin = PALE, hairStyle = "long", fringe = "part", look = 90 }, "height|build|skin|hairStyle|fringe|look")
  local CLASSMATES = R.map(({ {
    id = "mek",
    type = "student",
    cls = 11,
    title = "ม.6/2",
    k = 5,
    name = "เมฆ",
    at = { 22.9, 13.2 },
    dogs = true,
    tough = 2,
    power = 2.5,
    touchy = 4,
    smell = "(คลุกกับหมามาทั้งเช้า)",
    look = PUPIL(nil, { height = 1.68, build = 1.27, belly = 1.25, hairStyle = "curtain", under = "#ff7fb0", soil = 1 }),
    say = { "หมาตัวนี้ชื่ออะไรไม่รู้ แต่มันรู้จักเรา", "หิวอีกแล้วหู เที่ยงยัง?", "ไปซื้อลูกชิ้นมาให้หมาไม้นึง", "เสื้อเลอะก็ซักได้ หมาไม่มีใครเล่นด้วยนี่ดิ" },
    angry = { "อย่ามาเล่นแรงนะ เราหนักกว่า!", "จะเอาใช่ม้าย!" }
  }, {
    id = "ta",
    type = "student",
    cls = 10,
    title = "ม.6/1",
    k = 5,
    name = "ตาต้า",
    at = { "smallsalas", 1 },
    boxer = true,
    home = true,
    tough = 1.2,
    power = 1.2,
    haste = 6,
    pace = 1.5,
    up = 0.005,
    stagger = 0.2,
    look = PUPIL(nil, { height = 1.71, build = 1.08, shoulders = 1.07, hairStyle = "crop", cap = "#141519", capMark = "#f1f1ee", gear = "pack", packStraps = "#1d1f25" }),
    say = { "เย็นนี้ไปซ้อมห้องครูปอ", "งานวัดปีนี้ขึ้นชกอีก มาเชียร์ด้วย", "การ์ดอย่าตก จำไว้เลย" },
    angry = { "มาดิ ซ้อมมาทุกวัน!", "เข้ามาเลย!" },
    hit = { "ช้าไป!", "การ์ดตก!" }
  }, R.merge(GANG_G, {
    id = "fa",
    k = 5,
    name = "ฟ้า",
    at = { "b2-under1", 8 },
    over = HOODY(nil, NAVY),
    look = GIRL(nil, { height = 1.63, skin = SKIN.tan, hairStyle = "pony", fringe = "see", look = 91 }),
    say = { "วันนี้ไปนั่งโต๊ะเดิมนะ", "รอแฝดก่อน เดี๋ยวตามมา", "ถ่ายรูปกัน ๆ ครบหกคนพอดี" }
  }), R.merge(GANG_G, {
    id = "baikhao",
    k = 6,
    name = "ใบข้าว",
    at = { "b2-under1", 9 },
    over = HOODY(nil, RED),
    look = GIRL(nil, { height = 1.58, build = 1.12, belly = 0.5, skin = SKIN.tan, hairStyle = "bob", fringe = "full", look = 92 }),
    say = { "ใครมีขนมบ้าง แบ่งกัน", "เที่ยงนี้กินอะไรกันดี", "การบ้านข้อสามใครทำได้มั่ง" }
  }), R.merge(GANG_G, {
    id = "khana",
    k = 7,
    name = "คะน้า",
    at = { "b2-under1", 10 },
    over = HOODY(nil, YELLOW),
    look = GIRL(nil, R.merge(TWIN, { band = YELLOW })),
    say = { "เราคะน้า คนใส่เสื้อเหลือง จำไว้นะ", "หมูกรอบอยู่ไหน เห็นม้าย?", "พี่คนโตคือเรา ห้านาที" }
  }), R.merge(GANG_G, {
    id = "mukrop",
    k = 8,
    name = "หมูกรอบ",
    at = { "b2-under1", 11 },
    over = HOODY(nil, NAVY),
    look = GIRL(nil, R.merge(TWIN, { band = NAVY })),
    say = { "เราหมูกรอบ ไม่ใช่คะน้า", "ครูเรียกผิดคนทั้งเทอมเลย", "อย่าสั่งผัดคะน้าหมูกรอบต่อหน้าเรานะ" }
  }), R.merge(GANG_G, {
    id = "mochi",
    k = 9,
    name = "โมจิ",
    at = { "b2-under1", 12 },
    look = GIRL(nil, { height = 1.64, build = 1.24, belly = 0.95, skin = SKIN.brown, hairStyle = "low", fringe = "side", hairband = "#ff6f9c", look = 93 }),
    say = { "ไปโรงอาหารกันม้าย เราเลี้ยงน้ำ", "ขำจนปวดท้องแล้วหู", "เย็นนี้ร้านป้าจิ๊บนะ" }
  }), R.merge(GANG_G, {
    id = "niu",
    k = 10,
    name = "นิว",
    at = { "b2-under1", 13 },
    look = GIRL(nil, { height = 1.63, build = 0.85, skin = SKIN.brown, hairStyle = "ear", fringe = "side", clip = "#f2c21c", look = 94 }),
    say = { "เราวิ่งไปจองโต๊ะไว้แล้ว", "คาบหน้าใครนั่งกับเรา", "เบาเสียงหน่อย ครูเดินมา" }
  }), R.merge(GANG_B, {
    id = "kan",
    k = 11,
    name = "กาน",
    at = { "b2-under2", 0 },
    band = "strum",
    look = PUPIL(nil, { height = 1.67, build = 1.14, belly = 0.55, skin = SKIN.light, hairStyle = "bowl", gear = "guitar", strap = "#3a2a20" }),
    say = { "เย็นนี้ซ้อมวงห้องครูบอล มาดูได้", "สายกีตาร์ขาดอีกแล้ว", "เพลงใหม่ใกล้ได้แล้ว เหลือท่อนโซโล่" }
  }), R.merge(GANG_B, {
    id = "ko",
    k = 13,
    name = "โก้",
    at = { "b2-under2", 1 },
    fan = 2,
    look = PUPIL(nil, { height = 1.7, build = 1, skin = SKIN.brown, hairStyle = "side", beard = true, arm = "tea" }),
    say = { "ชาเย็นแก้วนี้หวานกำลังดี", "ยามหน้าโรงเรียนยกมือไหว้เราทุกเช้า", "เดี๋ยวไปนั่งฟังพวกมันซ้อมวง" }
  }), R.merge(GANG_B, {
    id = "kit",
    k = 14,
    name = "กิต",
    at = { "b2-under2", 2 },
    idles = true,
    band = "drum",
    look = PUPIL(nil, { height = 1.61, build = 1.25, belly = 1.05, skin = SKIN.light, hairStyle = "curly", gear = "drum", arm = "sticks" }),
    say = { "ตุ้ม ตุ้ม แต๊ก!", "ไม้กลองคู่นี้ครูบอลให้มา", "ใครเคาะโต๊ะ จังหวะดีนิ", "ฟ้า3/2 ฟังท่อนนี้ดิ ตุ้ม แต๊ก ตุ้มตุ้ม แต๊ก" }
  }), R.merge(G32, {
    id = "fa32",
    k = 5,
    name = "ฟ้า",
    gang = "boys52",
    at = { "b2-under2", 3 },
    idles = true,
    fan = 3,
    look = GIRL(nil, { height = 1.61, build = 0.82, skin = PALE, socks = PALE, hairStyle = "half", fringe = "see", bow = "#5aa8d8", look = 129 }),
    say = { "ฟ้า3/2 ค่ะ คนละฟ้ากับ 5/2 นะ", "กิตเคาะโต๊ะทั้งวัน เราจำจังหวะได้หมดแล้ว", "โต๊ะนี้ลมดี เสียงกลองก็ดี", "กิต ท่อนเมื่อกี้เอาอีกรอบดิ" }
  }), {
    id = "khiao",
    type = "student",
    cls = 7,
    title = "ม.4/4",
    k = 6,
    name = "เขียว",
    at = { "smallsalas", 12 },
    touchy = 3,
    smell = "(ช่วยที่บ้านกรีดยางมา)",
    look = PUPIL(nil, { height = 1.75, build = 1.15, belly = 0.6, skin = SKIN.dark, hairStyle = "short", down = 0.44, hunch = 0.12, soil = 1 }),
    say = { "...", "เสื้อนี้เพิ่งซักเมื่อวาน...", "ช่วยพ่อกรีดยางมา ยังไม่ได้นอนเลย" },
    angry = { "พอแล้ว!!", "ทนมานานแล้วนะ!" }
  }, R.merge(G63, {
    id = "than",
    k = 31,
    name = "ธัน",
    day = "petsalas",
    place = 1,
    look = PUPIL(nil, { height = 1.66, build = 0.85, skin = SKIN.light, hairStyle = "side", brows = true, arm = "bag" }),
    say = { "กระเป๋าใบนี้เบา เพราะลืมเอาหนังสือมา", "มองคิ้วเราทำไม", "เห็นคะน้าม้าย... เปล่า ๆ ไม่มีไหร" },
    angry = { "เล่นแรงไปแล้วนะ!", "กระเป๋าเรา! ระวังดิ!" }
  }), R.merge(G41, {
    id = "thee",
    k = 9,
    name = "ที",
    at = { "b2-under1", 4 },
    look = PUPIL(nil, { height = 1.69, build = 0.95, skin = SKIN.light, hairStyle = "twoblock", fringe = "low", watch = "#15161a" }),
    say = { "นั่งนี่แหละ ลมเย็นดี", "กี่โมงแล้ว... อ๋อ นาฬิกาอยู่ที่เรานี่เอง", "ผมยาวแล้ว ครูยังไม่เห็น เงียบ ๆ ไว้" }
  }), R.merge(G41, {
    id = "thanat",
    k = 10,
    name = "ธนัท",
    at = { "b2-under1", 5 },
    look = PUPIL(nil, { height = 1.65, build = 1.27, belly = 1.05, skin = SKIN.tan, hairStyle = "side" }),
    say = { "พลังในตัวเรายังไม่ตื่น... รอก่อน", "เมื่อคืนดูถึงตอนจบเลย", "ใครมีขนมบ้าง" }
  }), R.merge(G41, {
    id = "tonkhao",
    k = 11,
    name = "ต้นข้าว",
    at = { "b2-under1", 0 },
    look = GIRL(nil, { height = 1.56, build = 0.84, skin = SKIN.dark, socks = SKIN.dark, hairStyle = "pony", fringe = "see", look = 95 }),
    say = { "โต๊ะนี้ของห้องเรา", "คาบนี้ครูเข้าม้าย?", "ใครลืมสมุดไว้ใต้โต๊ะนิ" }
  }), R.merge(G41, {
    id = "baitong",
    k = 12,
    name = "ใบตอง",
    at = { "b2-under1", 1 },
    over = HOODY(nil, "#f2a3c0"),
    look = GIRL(nil, { height = 1.63, build = 0.91, skin = SKIN.light, hairStyle = "long", fringe = "part", look = 96 }),
    say = { "นั่งใต้อาคารเย็นกว่าในห้องอีก", "รอจูนกับโบอิ้งก่อน", "การบ้านเสร็จแล้ว ห้ามขอลอกนะ" }
  }), R.merge(G41, {
    id = "june",
    k = 13,
    name = "จูน",
    at = { "b2-under1", 2 },
    look = GIRL(nil, { height = 1.58, build = 1.15, belly = 0.5, skin = FAIR, hairStyle = "wavy", waves = 2.1, fringe = "side", look = 97 }),
    say = { "ผมหยักศกธรรมชาตินะ ไม่ได้ดัด", "ไปซื้อน้ำกันม้าย", "ขำอะไรกัน เล่าให้ฟังมั่ง" }
  }), R.merge(G41, {
    id = "boeing",
    k = 14,
    name = "โบอิ้ง",
    at = { "b2-under1", 3 },
    look = GIRL(nil, { height = 1.6, build = 1.14, belly = 0.55, skin = SKIN.light, hairStyle = "bob", fringe = "full", look = 98 }),
    say = { "ใครเอาปากกาเราไป", "เที่ยงนี้เราเลี้ยงลูกชิ้น", "นั่งด้วยกันดิ ที่ว่างอยู่" }
  }), R.merge(G62, {
    gang = "boys62",
    id = "gan",
    k = 6,
    name = "กัน",
    at = { "sala", 4 },
    band = "strum",
    look = PUPIL(nil, { height = 1.78, build = 0.8, skin = SKIN.tan, hairStyle = "comma", gear = "bass", strap = "#1c1c20" }),
    say = { "เบสสายสี่ขาดอีกแล้ว", "เย็นนี้ซ้อมวง อย่าลืมนะแบท", "ฟังเสียงต่ำ ๆ ดิ นั่นแหละเบสเรา" }
  }), R.merge(G62, {
    gang = "boys62",
    id = "bat",
    k = 7,
    name = "แบท",
    at = { "sala", 5 },
    band = "strum",
    look = PUPIL(nil, { height = 1.65, build = 1.26, belly = 1.05, skin = SKIN.brown, hairStyle = "sweep", fringe = "low", gear = "electric", strap = "#8a2f3c" }),
    say = { "โซโล่ท่อนนี้ซ้อมมาทั้งอาทิตย์", "ผมไม่ได้บังตา เราหลับตาเล่นได้", "ใครเห็นปิ๊กเราบ้าง" }
  }), R.merge(G62, {
    gang = "boys62",
    id = "jo",
    k = 8,
    name = "จ๋อ",
    at = { "sala", 6 },
    look = PUPIL(nil, { height = 1.63, build = 1.25, belly = 0.5, shoulders = 1.1, skin = SKIN.brown, hairStyle = "crew" }),
    say = { "เย็นนี้ยกเวทต่ออีกสองเซ็ต", "กินไข่ไปหกฟองเมื่อเช้า", "ใครจะงัดข้อ มา ๆ" },
    angry = { "ซ้อมมาทุกวันนะเว้ย!", "เล่นแรงใช่ม้าย!" }
  }), R.merge(G62, {
    id = "keng",
    crew = "boys62",
    k = 9,
    name = "เก่ง",
    day = "petanque",
    look = PUPIL(nil, { height = 1.72, skin = SKIN.tan, hairStyle = "sweep", arm = "bag" }),
    say = { "รอคนอยู่ เดี๋ยวก็มา", "ลูกนี้ชิดแก่นเลย เห็นม้าย", "โทรศัพท์สั่นทั้งวัน ตอบไม่ทัน" }
  }), R.merge(G62, {
    gang = "girls62",
    id = "muai",
    k = 10,
    name = "หมวย",
    at = { "sala", 0 },
    look = GIRL(nil, { height = 1.65, build = 1.57, belly = 1.9, shoulders = 0.9, skin = SKIN.light, hairStyle = "low", fringe = "part", hairband = "#e0405a", look = 99 }),
    say = { "มองไหร มีไหรจะพูดก็พูดมา", "พูดตรงแบบนี้แหละ รับไม่ได้ก็เดินผ่านไป", "ซิม เอาน้ำมาแก้วนึง เร็ว ๆ" },
    angry = { "มือบอนนักนะ! เดี๋ยวได้รู้เรื่อง!", "กล้าดียังไงห๊ะ!" }
  }), R.merge(G62, {
    gang = "girls62",
    id = "sim",
    k = 11,
    name = "ซิม",
    at = { "sala", 2 },
    over = JACKET(nil, "#f1f2ee"),
    look = GIRL(nil, { height = 1.65, build = 1.44, belly = 1.5, shoulders = 0.9, skin = SKIN.dark, socks = SKIN.dark, hairStyle = "bob", fringe = "side", look = 100 }),
    say = { "แจ็กเก็ตขาว ห้ามใครเอามือเปื้อนมาจับ", "หมวยมันปากร้าย แต่ใจดีนะ", "ใครจะไปโรงอาหารบ้าง" }
  }), R.merge(G62, {
    gang = "girls62",
    id = "tong",
    k = 12,
    name = "ตอง",
    at = { "sala", 1 },
    look = GIRL(nil, { height = 1.65, build = 0.84, skin = PALE, hairStyle = "long", fringe = "see", look = 101 }),
    say = { "หมวยเบา ๆ หน่อย คนมองหมดแล้ว", "แดดแรงจัง นั่งในศาลานี่แหละ", "ปรางถ่ายรูปให้หน่อย" }
  }), R.merge(G62, {
    gang = "girls62",
    id = "prang",
    k = 13,
    name = "ปราง",
    at = { "sala", 3 },
    look = GIRL(nil, { height = 1.6, build = 1.27, belly = 0.9, shoulders = 0.94, skin = SKIN.light, hairStyle = "ear", fringe = "full", hairband = "#7ac8e8", look = 102 }),
    say = { "วันนี้ใครเลี้ยงน้ำ", "เล่ามา ๆ เมื่อกี้พลาดท่อนไหนไป", "การบ้านเหลืออีกสองข้อเอง" }
  }), R.merge(G62, {
    gang = "greentable",
    id = "namphet",
    k = 14,
    name = "น้ำเพชร",
    at = { "b1table", 0 },
    look = GIRL(nil, { height = 1.67, build = 0.95, skin = SKIN.light, hairStyle = "long", fringe = "part", clip = "#f4f4f4", look = 103 }),
    say = { "นั่งข้างพั้นช์แล้วไม่ง่วงเลย", "ตูนอย่าแย่งขนมชมพู่ดิ", "เย็นนี้กลับพร้อมกันนะพั้นช์" }
  }), R.merge(G62, {
    gang = "greentable",
    id = "toon",
    k = 15,
    name = "ตูน",
    at = { "b1table", 2 },
    look = GIRL(nil, { height = 1.69, build = 1.42, belly = 1.45, shoulders = 0.9, skin = SKIN.dark, socks = SKIN.dark, hairStyle = "pony", fringe = "full", hairband = "#5ab84a", look = 104 }),
    say = { "ผักในจานใครไม่กิน เอามานี่", "เดินช้า ๆ ก็ถึงเหมือนกัน", "สองคนนั้นหวานกันอีกแล้ว ชมพู่ดูดิ" }
  }), R.merge(G62, {
    gang = "greentable",
    id = "chomphu",
    k = 16,
    name = "ชมพู่",
    at = { "b1table", 3 },
    look = GIRL(nil, { height = 1.65, build = 0.96, skin = PALE, hairStyle = "half", fringe = "see", bow = "#ff8fb0", look = 105 }),
    say = { "ชมพู่คนนะ ไม่ใช่ผลไม้", "โบว์อันนี้เพิ่งซื้อมา สวยม้าย", "หมาครูเรย์มองขนมเราอีกแล้ว" }
  }), R.merge(G61, {
    id = "tiwly",
    crew = "girls61",
    k = 6,
    name = "ทิวลี่",
    day = "art",
    place = 26,
    pose = "play",
    loud = true,
    look = PUPIL(nil, { height = 1.8, build = 1.42, belly = 1.45, shoulders = 0.9, skin = SKIN.dark, hairStyle = "ear", fringe = "side", hairband = "#ff6f9c" }),
    say = { "ว้ายยย! ใครเอาพู่กันเบอร์แปดของหนูไปคะ!!", "เดินเบา ๆ ค่ะคุณ! สีหกหมดแล้ว!!", "รูปนี้สวยมาก หนูวาดเอง จบนะคะ!", "ห้องศิลปะอยู่ชั้นนี้ค่า! ไม่ใช่ทางลัด!!", "ได้ยินถึงสนามเลยหรือคะ? ดีค่ะ!!" },
    angry = { "ว้าย! มือหนักนักนะคะ!!", "เดี๋ยวแม่สาดสีเลยค่ะ!!" }
  }), R.merge(G61, {
    gang = "girls61",
    id = "khaofang",
    k = 7,
    name = "ข้าวฟ่าง",
    at = { "salas", 6 },
    look = GIRL(nil, { height = 1.55, build = 1.42, belly = 1.45, shoulders = 0.9, skin = SKIN.light, hairStyle = "braids", fringe = "see", band = "#f2c21c", look = 106 }),
    say = { "...หือ? เมื่อกี้ใครเรียกเรานะ", "เดินมาทำไหรตรงนี้นะ ลืมแล้ว", "วันนี้วันพุธใช่ม้าย... อ้าว ไม่ใช่หรือ" }
  }), R.merge(G61, {
    id = "dada",
    crew = "girls61",
    k = 8,
    name = "ดาด้า",
    day = "petanque",
    bowls = true,
    look = GIRL(nil, { height = 1.63, build = 0.94, skin = SKIN.light, hairStyle = "wavy", fringe = "side", look = 107 }),
    say = { "อีกตาเดียวน่า ลูกนี้เข้าแน่", "สนามสามพื้นดีสุด เชื่อเรา", "อยู่ตรงนี้ทั้งวัน ใครจะมาแข่งก็มา" }
  }), R.merge(G61, {
    gang = "greentable",
    id = "punch",
    crew = "girls61",
    k = 9,
    name = "พั้นช์",
    at = { "b1table", 1 },
    look = GIRL(nil, { height = 1.65, build = 1.41, belly = 1.4, shoulders = 0.9, skin = SKIN.dark, socks = SKIN.dark, hairStyle = "long", fringe = "full", look = 108 }),
    say = { "น้ำเพชรหิวน้ำม้าย เดี๋ยวไปซื้อให้", "แฟนเราอยู่ห้องข้าง ๆ พักทีไรก็วิ่งมาหา", "ที่ตรงนี้จองไว้ให้น้ำเพชร" }
  }), R.merge(G61, {
    gang = "girls61",
    id = "noei",
    k = 10,
    name = "เนย",
    at = { "salas", 3 },
    look = GIRL(nil, { height = 1.6, build = 1.28, belly = 0.9, shoulders = 0.94, skin = SKIN.dark, socks = SKIN.dark, hairStyle = "bob", fringe = "full", bow = "#f2c21c", look = 109 }),
    say = { "ขนมปังปิ้งร้านป้าจิ๊บหรอยจัง", "ว่านเอาการบ้านมาแลกกันดู", "ลมตรงนี้เย็นดี" }
  }), R.merge(G61, {
    gang = "girls61",
    id = "wan",
    k = 11,
    name = "ว่าน",
    at = { "salas", 4 },
    look = GIRL(nil, { height = 1.6, build = 1.29, belly = 0.95, shoulders = 0.94, skin = SKIN.light, hairStyle = "low", fringe = "see", hairband = "#5ab88a", look = 110 }),
    say = { "ข้าวฟ่างเหม่ออีกแล้ว ใครสะกิดที", "คาบหน้าสอบเก็บคะแนนนะ", "แลกขนมกันม้าย" }
  }), R.merge(G61, {
    gang = "girls61",
    id = "thuek",
    k = 12,
    name = "ถึก",
    at = { "salas", 5 },
    look = GIRL(nil, { height = 1.64, build = 1.32, belly = 1, shoulders = 0.94, skin = SKIN.dark, socks = SKIN.dark, hairStyle = "pony", fringe = "side", bow = "#ff6f9c", look = 111 }),
    say = { "โต๊ะตัวนั้นเรายกเองคนเดียว", "ใครให้ช่วยถือของ บอกมาเลย", "ปรัชญาได้ยินชื่อเราทีไร หันขวับทุกที" }
  }), R.merge(G61, {
    gang = "girls61",
    id = "mini",
    k = 13,
    name = "มินิ",
    at = { "salas", 7 },
    look = GIRL(nil, { height = 1.58, build = 1.28, belly = 0.95, shoulders = 0.94, skin = SKIN.tan, hairStyle = "twin", fringe = "full", band = "#b58af0", look = 112 }),
    say = { "ชื่อมินิ แต่กินไซซ์ใหญ่นะ", "ข้าวฟ่างอยู่กับเรา ไม่หลงหรอก", "วันนี้ใครมีไพ่ยูโน่มั่ง" }
  }), R.merge(G61, NAMTABLE, {
    id = "nam",
    crew = "girls61",
    k = 14,
    name = "หนาม",
    place = 0,
    pose = "eat",
    look = GIRL(nil, { height = 1.67, build = 0.8, skin = PALE, hairStyle = "wavy", fringe = "part", look = 113 }),
    say = { "โต๊ะนี้ของเรา นั่งมาตั้งแต่เปิดเทอม", "พี่เต้ยสับไก่รอบใหม่ตอนสิบโมง จำไว้", "ไม่ไปไหนหรอก ข้าวอยู่นี่" }
  }), R.merge(G61, {
    id = "pinny",
    crew = "girls61",
    k = 15,
    name = "ปิ่น",
    at = { 23.4, 14.35 },
    dogs = true,
    look = GIRL(nil, { height = 1.68, build = 0.97, skin = SKIN.brown, hairStyle = "pony", fringe = "see", bow = "#20242c", look = 114 }),
    say = { "เจ้าน้ำตาลขอมือได้แล้วนะ เมฆสอนเอง", "มานี่มา ๆ เกาพุงให้", "เมฆแบ่งลูกชิ้นให้หมาหมดเลย ไม่เหลือให้เรา" }
  }), R.merge(G64, NAMTABLE, {
    id = "phrae",
    k = 6,
    name = "แพร",
    place = 1,
    pose = "eat",
    look = GIRL(nil, { height = 1.62, build = 1.09, belly = 0.3, skin = SKIN.light, hair = "#4c2f1e", hairStyle = "long", fringe = "part", look = 115 }),
    say = { "ข้าวมันไก่พี่เต้ยวันนี้หนังกรอบมาก", "หนามจองโต๊ะไว้ให้ทุกเช้าเลย", "ผมสีนี้ธรรมชาตินะ ครูถามทุกเทอม" }
  }), R.merge(G62, NAMTABLE, {
    id = "pluem",
    k = 17,
    name = "ปลื้ม",
    place = 2,
    pose = "game",
    look = GIRL(nil, { height = 1.66, build = 0.91, skin = SKIN.tan, hairStyle = "ear", fringe = "side", watch = "#15161a", look = 116 }),
    say = { "ใครจะไปซื้อน้ำ ฝากแก้วนึง เดี๋ยวเลี้ยงคืน", "ตานี้แบกทั้งทีม ดูไว้", "โต๊ะนี้มีไหรบอกปลื้ม เดี๋ยวจัดการให้" },
    angry = { "เอาดิ มาตัว ๆ เลย!", "กล้านักนะ!" }
  }), R.merge(G64, NAMTABLE, {
    id = "fang",
    k = 8,
    name = "ฟ่าง",
    place = 3,
    pose = "eat",
    over = HOODY(nil, "#1d1e22"),
    look = GIRL(nil, { height = 1.6, build = 0.84, skin = SKIN.light, hairStyle = "ear", fringe = "full", clip = "#e58aa8", look = 117 }),
    say = { "พัดลมโรงอาหารเป่าตรงนี้พอดี หนาว", "ฟ่างเฉย ๆ นะ ข้าวฟ่างอยู่ ม.6/1 โน่น", "เสื้อตัวนี้ซักแล้ว มีสามตัวเหมือนกัน" }
  }), R.merge(G64, NAMTABLE, {
    id = "anda",
    k = 9,
    name = "อันดา",
    place = 4,
    pose = "eat",
    look = GIRL(nil, { height = 1.63, build = 0.76, skin = SKIN.tan, hairStyle = "half", fringe = "see", bow = "#5aa8d8", look = 118 }),
    say = { "ชาเย็นลุงเล็กแก้วที่สองแล้ว", "ใครเอาช้อนเราไป", "เสาร์นี้ไปทะเลกันม้าย" }
  }), R.merge(G64, {
    id = "namo",
    crew = "backwc",
    k = 18,
    name = "เอเย่นต์นะโม",
    day = "backwc",
    sells = "plum",
    look = PUPIL(nil, { height = 1.68, skin = SKIN.brown, hairStyle = "short", watch = "#d8b24a" }),
    say = { "บ๊วยจอมพลังม้ายเพื่อน ซองละห้าบาทเอง", "เปรี้ยวจี๊ด ตาสว่างยันคาบบ่าย", "เอเย่นต์ใหญ่สุดในไม้เรียง สาขาหลังห้องน้ำ", "ของแท้ต้องซองม่วง จำไว้", "อยู่ตรงนี้ทั้งวัน อยากกินเมื่อไหร่ก็มา" },
    angry = { "อย่าทำแผงพังนะเว้ย!", "บ๊วยหกหมดแล้ว!" }
  }), R.merge(G64, {
    id = "spy",
    crew = "backwc",
    k = 19,
    name = "สปาย",
    day = "backwc",
    place = 8,
    pose = "eat",
    look = PUPIL(nil, { height = 1.75, build = 1.31, belly = 1.2, skin = SKIN.brown, hairStyle = "sweep", spots = true }),
    say = { "ซองที่เก้าแล้ววันนี้ ยังไหว", "นะโมลดให้เราคนเดียวนะ ลูกค้ารายใหญ่", "ค่าขนมทั้งอาทิตย์อยู่ในกระปุกนี้แหละ", "รสนี้ต้องอมช้า ๆ อย่าเพิ่งเคี้ยว", "ขาดเราไปคน ร้านนี้เจ๊งแน่" },
    angry = { "อย่ามายุ่งกับบ๊วยกู!", "กินอยู่ดี ๆ นะเว้ย!" }
  }), R.merge(G63, FARM, {
    id = "toonb",
    k = 20,
    name = "ตูน",
    post = { -31.4, -124.38, 0 },
    pose = "weld",
    weld = "torch",
    over = { glove = "#9a6a3a" },
    look = PUPIL(nil, { height = 1.74, build = 1.24, belly = 0.95, skin = SKIN.tan, hairStyle = "short", watch = "#15161a" }),
    say = { "เหล็กดัดหน้าต่างอันนี้ ครูการงานสั่งมา", "รอยเชื่อมต้องเรียงเหมือนเกล็ดปลา ดูดิ", "ทรงเชงต้องแบบนี้ โหลดเบา ๆ พอสวย", "พักเที่ยงไปขับเล่นหน้าโรงเรียนกันม้าย", "รถจอดไว้หลังห้องท่านรอง ให้เตอร์ 6/4 ดูให้" },
    angry = { "คนเชื่อมเหล็กอยู่ อย่ามาเล่น!", "เล่นแรงใช่ม้าย!" }
  }), R.merge(G63, FARM, {
    id = "getpak",
    k = 21,
    name = "เก็ตปากน้ำ",
    post = { -33.2, -120.02, 0 },
    pose = "weld",
    weld = "torch",
    over = WELD,
    look = PUPIL(nil, { height = 1.67, build = 0.82, skin = SKIN.brown, hairStyle = "short" }),
    say = { "เก็ตปากน้ำครับ ไม่ใช่เก็ตทีเร็ก คนละเก็ต", "ประตูบานนี้ของคอกไก่ ไก่จะได้เดินเข้าอย่างเท่", "เที่ยงนี้ขอซ้อนท้ายนะตูน", "ลวดเชื่อมหมดอีกแล้ว ใครไปเบิกที" }
  }), R.merge(G64, YARD, {
    id = "toe",
    k = 22,
    name = "เตอร์",
    post = { 96, 46.7, 2.5 },
    look = PUPIL(nil, { height = 1.78, build = 0.96, shoulders = 1.06, skin = SKIN.brown, hairStyle = "curly" }),
    say = { "ผมหยิกธรรมชาติ ไม่ได้ดัด", "ลมยางหน้าอ่อนไปนิดนะ", "ขอลองบิดสักรอบดิ" }
  }), R.merge(G63, {
    id = "getrex",
    k = 23,
    name = "เก็ตทีเร็ก",
    walk = 0.85,
    route = { "pz2,-28", "flag", "pz-26,6", "pz2,6", "pz30,6", "court", "pz30,-16", "pz16,-16" },
    look = PUPIL(nil, { height = 1.84, build = 0.84, skin = SKIN.tan, hairStyle = "short", limp = true }),
    say = { "เดินรอบโรงเรียนวันละสิบรอบ ใครจะแข่งมา", "ทีเร็กมาแล้ว หลีกทางหน่อย", "ตัวสูงก็ดี มองเห็นคิวโรงอาหารแต่ไกล", "ไม่รีบ เดี๋ยวก็ถึง" }
  }), R.merge(G63, {
    id = "dream",
    k = 24,
    name = "ดรีม",
    slow = true,
    post = { -68.6, -5.6, -0.35 },
    look = PUPIL(nil, { height = 1.74, build = 1.42, belly = 1.4, skin = SKIN.tan, hairStyle = "short", down = 0.3, hunch = 0.14, sway = true }),
    say = { "เพื่อน~.... วันนี้...วันไหรนะ....", "เพื่อน~.... ลมเย็น...ดีจัง....", "เพื่อน~.... นั่งก่อน...ไม่ต้องรีบ....", "เพื่อน~.... รถสีดำนั่น...ของเรา....", "เพื่อน~.... เมื่อกี้...พูดถึงไหนแล้ว...." },
    angry = { "เพื่อน~.... ทำไหรนิ....", "เพื่อน~.... เจ็บนะ...." }
  }), R.merge(G64, SHOP, {
    id = "wia",
    k = 25,
    name = "เวียร์",
    place = 0,
    look = PUPIL(nil, { height = 1.66, skin = SKIN.tan, hairStyle = "short" }),
    say = { "พีคุงลดให้เราหน่อยดิ คนกันเอง", "นั่งนี่แหละ พัดลมตรงพอดี", "วันนี้ขายได้กี่ชิ้นแล้ว" }
  }), R.merge(G64, SHOP, {
    id = "phakon",
    k = 26,
    name = "ภากร",
    place = 1,
    pose = "eat",
    look = PUPIL(nil, { height = 1.6, build = 1.42, belly = 1.4, skin = SKIN.dark, hairStyle = "short" }),
    say = { "เฝ้าร้านให้ คิดค่าแรงเป็นลูกชิ้น", "ใครมาซื้อของ ต่อแถวตรงนี้", "ครูมา! ...ล้อเล่น" }
  }), R.merge(G64, SHOP, {
    id = "mo",
    k = 27,
    name = "โม",
    place = 2,
    pose = "game",
    look = PUPIL(nil, { height = 1.75, build = 0.82, skin = PALE, hairStyle = "sweep", fringe = "low" }),
    say = { "ตานี้อย่าเพิ่งเรียก", "ผมบังตาก็เล่นแม่นนะ", "ไข่ด้วง ยืมที่ชาร์จหน่อย" }
  }), {
    type = "student",
    cls = 1,
    title = "ม.1/2",
    gang = "betta",
    id = "sriphut",
    k = 20,
    name = "ศรีพุท",
    carry = true,
    walk = 0.95,
    route = { "pz30,6", "pz30,-28" },
    look = PUPIL(nil, { height = 1.41, build = 0.86, skin = SKIN.tan, hairStyle = "crew" }),
    say = { "ตู้นี้หนักกว่าผมอีก", "ค่อย ๆ ก้าว น้ำจะหก", "ตัวแดงชื่อพายุ ตัวน้ำเงินชื่อสายฟ้า", "ขาวมี ซ้ายหน่อย ๆ!" },
    angry = { "อย่า! เดี๋ยวตู้แตก!", "ทำเด็กทำไมนิ!" }
  }, {
    type = "student",
    cls = 1,
    title = "ม.1/2",
    gang = "betta",
    id = "khaomi",
    k = 21,
    name = "ขาวมี",
    carry = true,
    walk = 0.95,
    look = PUPIL(nil, { height = 1.44, build = 0.9, skin = SKIN.tan, hairStyle = "short" }),
    say = { "ศรีพุท เดินช้า ๆ ดิ ผมเดินถอยหลังอยู่!", "ปลากัดห้ามอยู่ห้องเดียวกันนะพี่", "จะไปไหนไม่รู้ แต่ต้องแบกไปก่อน", "พี่ช่วยแบกม้าย?" },
    angry = { "พี่อย่าแกล้งผม!", "ปลาตกใจหมดแล้ว!" }
  }, {
    type = "student",
    cls = 4,
    title = "ม.3/3",
    id = "bao",
    crew = "backwc",
    k = 20,
    name = "บ่าว",
    day = "backwc",
    place = 3,
    pose = "eat",
    look = PUPIL(nil, { height = 1.72, build = 0.82, skin = SKIN.brown, hairStyle = "crew" }),
    say = { "ม.3/3 มีเราคนเดียวที่มาตรงนี้", "นะโม ซองนี้แถมม้าย", "ลมหลังห้องน้ำเย็นกว่าในห้องอีก", "เต้ เล่าเรื่องเมื่อวานต่อดิ" }
  }, {
    type = "student",
    cls = 11,
    title = "แก๊งหลังห้องน้ำ",
    id = "te",
    crew = "backwc",
    k = 28,
    name = "เต้ กต.",
    day = "backwc",
    place = 4,
    look = PUPIL(nil, { height = 1.7, build = 1.44, belly = 1.45, skin = PALE, hairStyle = "short" }),
    say = { "เต้ กต. มารายงานตัว", "บ่าว เมื่อวานถึงไหนแล้วนะ อ้อ ตอนฝนตก", "ใครมีน้ำเย็นมั่ง ขอจิบนึง", "ตรงนี้ที่ประชุมใหญ่ของเราเลยนะ" }
  }, R.merge(G31, {
    id = "tu",
    k = 5,
    name = "ตู้",
    gang = "m31",
    at = { "b2-under2", 4 },
    look = PUPIL(nil, { height = 1.74, build = 1.42, belly = 1.4, skin = SKIN.dark, hairStyle = "short", under = "#f4f5f2" }),
    say = { "ตี้! ไปโรงอาหารกัน", "ตู้ครับ ไม่ใช่ตู้กดน้ำ หยอดเหรียญไม่ได้", "การบ้านเลขข้อสุดท้าย ใครทำได้มั่ง" }
  }), R.merge(G31, {
    id = "tii",
    kicks = true,
    k = 6,
    name = "ตี้",
    gang = "m31",
    at = { "b2-under2", 5 },
    look = PUPIL(nil, { height = 1.77, build = 1.26, belly = 0.95, skin = SKIN.tan, hairStyle = "short", under = "#c8202c" }),
    say = { "ตู้อยู่ไหน เราอยู่นั่นแหละ", "ตู้กับตี้ ครูเรียกสลับกันทั้งปี", "เย็นนี้เตะบอลกันม้าย ขาดประตูคนนึง" }
  }), R.merge(G31, {
    id = "alek",
    kicks = true,
    k = 7,
    name = "อเล็ก",
    gang = "m31",
    at = { "b2-under2", 6 },
    look = PUPIL(nil, { height = 1.62, build = 0.86, skin = SKIN.tan, hairStyle = "short" }),
    say = { "อเล็กมี ก.ไก่ นะ ไม่ใช่อเล็กซ์", "ขอนั่งด้วยคนดิ", "เมื่อคืนดูบอลจบตีสอง" }
  }), R.merge(G31, {
    id = "love",
    kicks = true,
    k = 8,
    name = "เลิฟ",
    gang = "m31",
    at = { "b2-under2", 7 },
    look = PUPIL(nil, { height = 1.65, build = 0.82, skin = SKIN.light, hairStyle = "side" }),
    say = { "ชื่อเลิฟ แต่รักการนอนที่สุด", "ใครเรียกเลิฟ หันกันทั้งห้องเลย", "อเล็ก ลอกข้อสามมาผิดนะ" }
  }), R.merge(G31, {
    id = "bumbim",
    k = 9,
    name = "บุ๋มบิ๋ม",
    gang = "g31",
    at = { "salas", 11 },
    look = GIRL(nil, { height = 1.57, build = 1.1, belly = 0.3, skin = PALE, socks = PALE, hair = "#7d5426", hairStyle = "long", fringe = "part", look = 119 }),
    say = { "ผมสีนี้โดนแดดมา ครูถามทุกคาบ", "แก้มไปซ้อมวิ่งอีกแล้วเหรอ", "กินน้ำแดงกันม้าย เดี๋ยวไปซื้อ" }
  }), R.merge(G31, {
    id = "kaem",
    k = 10,
    name = "แก้ม",
    gang = "g31",
    holds = "pinkbag",
    trains = 3,
    stroll = { "pz16,-28", "pz16,-16", "pz30,-16", "pz30,-28" },
    look = GIRL(nil, { height = 1.6, build = 0.82, skin = SKIN.dark, socks = SKIN.dark, hairStyle = "pony", fringe = "side", look = 120 }),
    say = { "เลิกเรียนเจอกันที่ลู่วิ่งนะ", "กระเป๋าใบนี้มีแต่รองเท้าวิ่ง", "บุ๋มบิ๋ม จับเวลาให้หน่อยเย็นนี้" }
  }), R.merge(G21, {
    id = "phupha",
    kicks = true,
    k = 5,
    name = "ภูผา",
    stroll = { "pz-12,6", "pz-12,-4", "pz-26,-4", "pz-26,6" },
    look = PUPIL(nil, { height = 1.65, build = 0.82, skin = SKIN.brown, hairStyle = "short", hunch = 0.3, gear = "satchel", packStraps = "#1b2c4a" }),
    say = { "ในกระเป๋ามีหนังสือครบทุกวิชาเลย", "ชื่อภูผา แต่บ้านอยู่ริมคลอง", "คาบต่อไปห้องไหนนะ" }
  }), R.merge(G21, {
    id = "thun",
    kicks = true,
    k = 6,
    name = "ทูน",
    wear = "uniform",
    gang = "b21",
    at = { "petsalas", 6 },
    over = OPEN(nil, NAVY),
    look = PUPIL(nil, { height = 1.7, build = 0.84, skin = SKIN.brown, hairStyle = "short", spots = true }),
    say = { "ไม่รูดซิป มันเท่กว่า", "ห้องสมุดแอร์เย็น เลยต้องใส่ไว้ก่อน", "ภานุเดินผ่านไปอีกรอบแล้ว" }
  }), R.merge(G21, {
    id = "phanu",
    kicks = true,
    k = 7,
    name = "ภานุ",
    stroll = { "pz-12,-28", "pz-12,-16", "pz2,-16", "pz2,-28" },
    look = PUPIL(nil, { height = 1.7, build = 0.95, skin = SKIN.tan, hairStyle = "sweep", upright = true }),
    say = { "เพื่อนเรียกบอยมายเมทเนท ไม่รู้เริ่มตอนไหน", "หลังตรงไว้ ครูปกครองชมทุกเช้า", "เดินแบบนี้หนังสือวางบนหัวได้เลย" }
  }), R.merge(G21, {
    id = "kla",
    k = 8,
    name = "ต้นกล้า",
    title = "ม.2/1 · น้องต้นอ้อ",
    gang = "b21",
    at = { "petsalas", 7 },
    look = PUPIL(nil, { height = 1.63, build = 1.42, belly = 1.4, skin = SKIN.light, hairStyle = "short", hunch = 0.28 }),
    say = { "พ้มเป็นน้องพี่ต้นอ้อครับ", "พี่ต้นอ้อตกท่ออีกแล้ว พ้มเตือนทุกเช้า", "พ้มขอทำการบ้านแป๊บ", "พ้มไม่ลงสมัครประธานหรอก กลัวท่อ" },
    angry = { "อย่าทำพ้ม!", "พ้มจะฟ้องพี่ต้นอ้อ!" }
  }), R.merge(G21, {
    id = "botan",
    k = 9,
    name = "โบตั๋น",
    stroll = { "pz16,6", "pz2,6", "pz2,-4", "pz16,-4" },
    look = GIRL(nil, { height = 1.54, build = 1.3, belly = 0.9, shoulders = 0.94, skin = SKIN.light, hairStyle = "ear", fringe = "full", robot = true, look = 121 }),
    say = { "ปี๊บ ปี๊บ... โบตั๋นกำลังเดินเครื่อง", "เลี้ยวขวา เก้าสิบองศา เรียบร้อย", "แบตใกล้หมด ขอชานมหนึ่งแก้ว" }
  }), R.merge(G21, {
    id = "baio",
    k = 10,
    name = "ไบโอ",
    gang = "g21",
    at = { "smallsalas", 4 },
    look = GIRL(nil, { height = 1.63, build = 1.2, belly = 0.65, skin = PALE, socks = PALE, hairStyle = "ear", fringe = "side", look = 122 }),
    say = { "ชื่อไบโอ แต่ได้ชีวะเกรดสอง", "วีนัส เธอจองโต๊ะไว้ยัง", "โบตั๋นเดินรอบที่สามแล้ว" }
  }), R.merge(G21, {
    id = "venus",
    k = 11,
    name = "วีนัส",
    gang = "g21",
    at = { "smallsalas", 5 },
    look = GIRL(nil, { height = 1.7, build = 1.57, belly = 1.9, shoulders = 0.9, skin = SKIN.brown, socks = SKIN.brown, hairStyle = "pony", fringe = "full", band = "#8a5ad0", look = 123 }),
    say = { "วีนัสมาแล้ว ดาวดวงที่สว่างสุดในห้อง", "ใครยังไม่ส่งงานกลุ่ม วีนัสเห็นนะ", "พลอย มานั่งข้างเรานี่มา" }
  }), R.merge(G21, {
    id = "aura",
    k = 12,
    name = "ออร่า",
    gang = "g21",
    at = { "smallsalas", 6 },
    look = GIRL(nil, { height = 1.58, build = 0.95, skin = SKIN.light, hairStyle = "ear", fringe = "see", look = 124 }),
    say = { "ออร่าจับตั้งแต่เข้าแถว", "ถ่ายรูปกลุ่มกันหน่อยเร็ว", "คาบหน้าท่องศัพท์ยี่สิบคำนะ" }
  }), R.merge(G21, {
    id = "ploy",
    k = 13,
    name = "พลอย",
    gang = "g21",
    at = { "smallsalas", 7 },
    look = GIRL(nil, { height = 1.4, build = 0.9, skin = SKIN.tan, socks = SKIN.tan, hairStyle = "ear", fringe = "full", clip = "#f2c21c", look = 125 }),
    say = { "พลอยเก็บยางลบได้อีกก้อนแล้ว ของใคร", "โบตั๋นเดินผ่านไปอีกแล้ว ปี๊บ ปี๊บ", "วีนัสเก็บที่ไว้ให้เราทุกวันเลย" }
  }), R.merge(G42, {
    id = "chimi",
    k = 5,
    name = "ชิมิ",
    at = { "redsalas", 0 },
    over = HOODY(nil, "#1d1e22"),
    look = GIRL(nil, { height = 1.58, build = 1.2, belly = 0.6, skin = SKIN.brown, socks = SKIN.brown, hairStyle = "long", fringe = "part", look = 126 }),
    say = { "แก๊งชิมิมาครบยัง", "ชิมิแปลว่าใช่ม้าย ใช่แหละ", "ซินกับรุ้งใส่เสื้อคู่กันอีกแล้ว เราใส่ดำคนเดียว" }
  }), R.merge(G42, {
    id = "sim42",
    k = 8,
    name = "ซิน",
    at = { "redsalas", 1 },
    over = VARSITY,
    look = GIRL(nil, { height = 1.65, build = 0.97, skin = FAIR, socks = FAIR, eyes = "round", hairStyle = "wavy", fringe = "see", look = 127 }),
    say = { "ซิน น.หนู นะ คนที่ชื่อซิมอยู่ ม.6/2", "เสื้อตัวนี้ซื้อคู่กับรุ้ง ลดครึ่งราคา", "ชิมิ เมื่อกี้ครูว่าไหรนะ" }
  }), R.merge(G42, {
    id = "rung",
    k = 9,
    name = "รุ้ง",
    at = { "redsalas", 2 },
    over = VARSITY,
    look = GIRL(nil, { height = 1.6, build = 0.96, skin = FAIR, socks = FAIR, bridge = 1.55, hairStyle = "half", fringe = "side", bow = "#c22a34", look = 128 }),
    say = { "ฝนหยุดเมื่อไหร่ รุ้งมาเมื่อนั้น", "แก๊งนี้หัวหน้าคือชิมิ รองคือชิมิ", "เสื้อแดงขาวอยู่ไหน ซินอยู่นั่น" }
  }), R.merge(B32, {
    id = "bangkat",
    k = 6,
    name = "บังกัส",
    at = { "smallsalas", 8 },
    over = DENIM(nil, "#5b81a8"),
    look = PUPIL(nil, { height = 1.75, skin = SKIN.tan, hairStyle = "short", hunch = 0.13 }),
    say = { "แจ็กเก็ตยีนส์ตัวนี้ใส่ได้ทุกฤดู", "ข้าวปั้น วันนี้ใครเลี้ยงน้ำ", "ร้อนก็ร้อนแหละ แต่ถอดแล้วไม่ใช่บังกัส" }
  }), R.merge(B32, {
    id = "khaopan",
    k = 7,
    name = "ข้าวปั้น",
    at = { "smallsalas", 9 },
    over = JACKET(nil, "#6b3fa0"),
    look = PUPIL(nil, { height = 1.79, build = 0.82, skin = SKIN.tan, hairStyle = "crew" }),
    say = { "ข้าวปั้นครับ ชื่อคน กินไม่ได้", "บังกัส เมื่อคืนเล่นถึงกี่โมง", "ศาลาหลังนี้ของ 3/2 นะ จองไว้แล้ว" }
  }), R.merge(B32, {
    id = "toekp",
    k = 8,
    name = "เตอร์กะเปียด",
    at = { "smallsalas", 10 },
    over = JACKET(nil, "#1f2024"),
    look = PUPIL(nil, { height = 1.72, skin = SKIN.brown, hairStyle = "side" }),
    say = { "เตอร์คนที่สามของโรงเรียนแล้ว เลยต้องมีกะเปียดต่อท้าย", "บ่าว รอด้วยดิ เดินไวจัง", "สีดำดีที่สุด เปื้อนไหรก็ไม่รู้" }
  }), R.merge(B32, {
    id = "baokp",
    k = 9,
    name = "บ่าวกะเปียด",
    at = { "smallsalas", 11 },
    look = PUPIL(nil, { height = 1.66, skin = SKIN.tan, hairStyle = "short", down = 0.42 }),
    say = { "อ้อ... หวัดดี", "บ่าวกะเปียดครับ คนละบ่าวกับ 3/3", "กำลังคิดเลขข้อเมื่อกี้อยู่" }
  }), R.merge(G51, {
    id = "mos",
    k = 6,
    name = "มอส",
    gang = "b51",
    at = { "salas", 9 },
    band = "strum",
    look = PUPIL(nil, { height = 1.77, build = 0.82, skin = PALE, hairStyle = "curly", gear = "guitar", strap = "#b3262e" }),
    say = { "เย็นนี้วงซ้อมที่ห้องครูบอลนะ มาดูได้", "คอร์ดนี้กดจนนิ้วด้านแล้ว", "แชมป์ ฟังท่อนนี้หน่อย เพี้ยนม้าย", "กิตตีไวไปครึ่งจังหวะ แต่มันส์ดี" }
  }), R.merge(G51, {
    id = "champ",
    kicks = true,
    k = 7,
    name = "แชมป์",
    gang = "b51",
    at = { "salas", 10 },
    look = PUPIL(nil, { height = 1.73, build = 0.83, skin = SKIN.tan, hairStyle = "bowl" }),
    say = { "ชื่อแชมป์ แต่ได้ที่สองทุกงาน", "มอสซ้อมเพลงเดิมมาสามวันแล้ว", "เย็นนี้เตะบอลกันม้าย" }
  }), R.merge(G51, {
    id = "khaojao",
    k = 8,
    name = "ข้าวจ้าว",
    gang = "g51",
    wear = "uniform",
    at = { "redsalas", 4 },
    over = OPEN(nil, "#f08db4"),
    look = GIRL(nil, { height = 1.7, build = 0.83, skin = PALE, socks = PALE, spots = true, hairStyle = "low", fringe = "part", look = 130 }),
    say = { "ข้อเจ็ดใช้สูตรเดียวกับข้อสาม แค่กลับข้าง", "พรุ่งนี้สอบย่อยชีวะ บทที่สี่ถึงหก อ่านยัง?", "อ่านวันละสองบท ไม่หนักหรอก", "ศัพท์วันนี้ยี่สิบคำ ท่องได้สิบแปดแล้ว", "ใครจะติวเลขด้วยกัน พักเที่ยงเจอกันที่ศาลาเล็ก" },
    angry = { "สมุดการบ้านเรา!", "เสียเวลาอ่านหนังสือหมดเลย!" }
  }), R.merge(G51, {
    id = "pai",
    k = 9,
    name = "ปาย",
    gang = "g51",
    at = { "redsalas", 5 },
    look = GIRL(nil, { height = 1.6, build = 1.46, belly = 1.5, shoulders = 0.92, skin = SKIN.light, hairStyle = "bob", fringe = "full", look = 131 }),
    say = { "ปายที่ไม่มีทะเลหมอก", "ข้าวจ้าวติวให้ตั้งแต่เช้า สมองเต็มแล้ว", "องุ่น ไปซื้อน้ำแดงกันม้าย" }
  }), R.merge(G51, {
    id = "angun",
    k = 10,
    name = "องุ่น",
    gang = "g51",
    at = { "redsalas", 6 },
    over = STRIPED(nil, "#c22a34", "#f4f5f2"),
    look = GIRL(nil, { height = 1.64, skin = SKIN.brown, socks = SKIN.brown, hairStyle = "pony", fringe = "side", look = 132 }),
    say = { "องุ่นมาแล้ว มาทั้งพวง", "ข้าวจ้าวพูดเรื่องอื่นเป็นม้ายนิ", "เสื้อแดงขาวตัวนี้ ปายหาเราเจอทุกที" }
  }), R.merge(G53, R.nul({
    gang = nil,
    id = "sumo",
    crew = "backwc",
    k = 21,
    name = "ซูโม่",
    day = "backwc",
    place = 1,
    pose = "eat",
    look = PUPIL(nil, { height = 1.82, build = 1.74, belly = 2.55, skin = SKIN.dark, hairStyle = "short" }),
    say = { "บ๊วยจอมพลังซองที่สิบสองของวันนี้", "บ๊วยต้องอมก่อนสามวิ แล้วค่อยเคี้ยว", "นะโม เก็บบ๊วยจอมพลังไว้ให้เราสองซองนะ", "บ๊วยจอมพลังคู่กับน้ำเย็น ที่สุดในสามโลก", "ใครมีบ๊วยเหลือมั่ง เราเอาบ๊วยแลก" },
    angry = { "บ๊วยเรา! หกหมดแล้ว!", "อย่ามายุ่งกับบ๊วยจอมพลังนะ!" }
  }, "gang")), R.merge(G53, {
    id = "kiki",
    k = 22,
    name = "กีกี้",
    post = { 67.33, 14.34, 1.571 },
    over = HOODY(nil, "#8f959c"),
    look = PUPIL(nil, { height = 1.76, build = 0.82, skin = SKIN.tan, hairStyle = "short" }),
    say = { "จีออโน่คันนี้ เติมร้อยเดียวอยู่ทั้งอาทิตย์", "วนรอบโรงเรียนมาแล้ว ลมเย็นดี", "สีเหลืองเห็นแต่ไกล ครูเลยจำได้ก่อนเพื่อน", "จะขี่ก็เอาไปดิ แต่เอามาคืนที่เดิมนะ" }
  }), R.merge(G53, {
    id = "boss53",
    k = 23,
    name = "บอส",
    day = "salas",
    place = 12,
    over = TEAM(nil, "#6a35a8", "#f4f5f2", "#f2c21c"),
    look = PUPIL(nil, { height = 1.68, skin = SKIN.brown, hairStyle = "crew" }),
    say = { "บอสเฉย ๆ ไม่ใช่บอสใหญ่", "กีกี้ไปวนรถอีกแล้ว เดี๋ยวก็กลับ", "เสื้อทีมปีที่แล้ว ใส่แล้วยิงเข้าทุกลูก", "ใครเห็นเกมมั่ง เดินผ่านไปรอบที่ห้าแล้ว" }
  }), R.merge(G53, R.nul({
    gang = nil,
    id = "gem",
    k = 24,
    name = "เกม",
    walk = 1.05,
    route = { "pz30,6", "pz16,6", "pz16,-4", "pz2,-4", "pz2,-16", "pz-12,-16", "pz-12,-28", "pz2,-28", "pz16,-28", "pz30,-28", "rampWest", "rampTop", "court", "walk1", "walkTop", "pz42,6" },
    look = PUPIL(nil, { height = 1.55, skin = PALE, hairStyle = "sweep", down = 0.52, hunch = 0.05 }),
    say = { "ชื่อเกมครับ แต่แบตมือถือหมดตั้งแต่เช้า", "...สองร้อยสิบสาม สองร้อยสิบสี่... อ้าว ลืมเลย นับก้าวอยู่", "เดินไปเรื่อย ๆ เดี๋ยวก็ถึงเย็นเอง", "เจอเหรียญบาทนึงข้างลานเสาธง ของใคร" }
  }, "gang")) }), function(_, o) return R.merge({ walk = 1.35, dressK = o.k }, if (o.tough or 0) ~= 0 then { life = 10 * o.tough } else {}, o) end)
  E.CLASSMATES = CLASSMATES
  local VILLAGERS = { {
    id = "khaitit",
    type = "villager",
    name = "ไข่ติด",
    title = "ชาวบ้านไม้เรียง",
    walk = 0.95,
    meek = true,
    route = { "roadMW", "gateOut", "gateIn", "drive32", "drive0", "court", "pz30,-16", "pz2,-28", "flag", "pz-26,6", "pz2,6", "pz30,6", "drive32", "gateIn", "gateOut", "roadE", "gateOut", "roadMW", "roadW" },
    look = M_(nil, R.nul({
    height = 1.62,
    build = 0.83,
    skin = SKIN.brown,
    hairStyle = "short",
    down = 0.44,
    hunch = 0.14,
    age = 34,
    shirt = "#3f6b4a",
    shirtStyle = "tee",
    emb = "#e8d9a0",
    pants = "#4a4238",
    pantsStyle = "shorts",
    belt = nil,
    shoes = "#3a2c22",
    socks = SKIN.brown,
    arm = "boom"
  }, "belt")),
    say = { "หา? ว่าไหรนะ เพลงมันดัง!", "เพลงนี้มันส์นะน้อง", "ลำโพงตัวนี้ชาร์จทีเดียวอยู่ได้ทั้งวัน", "เดินฟังเพลงไปเรื่อยแหละ" },
    angry = { "โอ๊ย! อย่าทำพี่เลย!", "พี่ไม่สู้ใครหรอกน้อง!", "ระวังลำโพงพี่!" }
  }, {
    id = "snap",
    type = "roamer",
    name = "สแน็ปหวาดระแวง",
    title = "นักเรียน",
    dressK = 0,
    walk = 1.5,
    trips = "drain2",
    nervous = true,
    route = { "drain2C", "drain2D", "drain2E", "drain2A" },
    look = PUPIL(nil, { height = 1.67, build = 0.82, skin = SKIN.tan, hairStyle = "short" }),
    say = { "ใครอะ... ใครตามมา", "สแน็ปหวาดระแวง ชื่อเฟสเราเอง ตั้งเองกับมือ", "เมื่อกี้ได้ยินเสียงฝีเท้าม้าย? ของนายเหรอ... แน่นะ", "อย่าเดินมาข้างหลังเราแบบนี้ดิ", "กล้องตัวนั้นหันตามเราแน่ ๆ", "ชู่ว์... เบา ๆ มันได้ยิน" },
    angry = { "ว่าแล้ว! นายก็พวกมัน!", "อย่าเข้ามา!" },
    hit = { "โอ๊ย! ว่าแล้วว่าต้องมีคนตามมา!" }
  }, R.merge(G63, FARM, {
    id = "kengw",
    k = 29,
    name = "เก่งอ้วน",
    post = { -26.8, -121.78, 0 },
    pose = "weldlow",
    weld = "torch",
    over = WELD,
    look = PUPIL(nil, { height = 1.65, build = 1.62, belly = 2, shoulders = 0.94, skin = SKIN.tan, hairStyle = "short" }),
    say = { "ประตูรั้วบานนี้ใหญ่สุดเท่าที่เคยเชื่อมแล้ว", "เชื่อมเสร็จวันนี้ครูการงานเลี้ยงข้าวมันไก่ สู้ตาย", "ใครหยิบฉากเหล็กไป เอามาคืนด้วย", "อยู่ตรงนี้ลมดี ป่าทั้งป่าเป็นแอร์", "ถอยไปนิด เดี๋ยวสะเก็ดไฟโดน" },
    angry = { "มาแกล้งคนทำงานใช่ม้าย!", "วางหน้ากากแล้วเจอกัน!" }
  }), R.merge(G63, FARM, {
    id = "toe63",
    k = 30,
    name = "เตอร์",
    post = { -23.87, -124.6, 1.571 },
    pose = "grind",
    weld = "grinder",
    over = WELD,
    look = PUPIL(nil, { height = 1.75, skin = SKIN.dark, hairStyle = "short", spots = true }),
    say = { "เตอร์ 6/3 ครับ คนละเตอร์กับ 6/4", "เจียรให้เรียบก่อน แล้วค่อยพ่นสี", "เสียงดังหน่อยนะ พูดดัง ๆ ไม่ได้ยิน!", "ห้องข้าง ๆ ล็อกไว้ กุญแจอยู่ที่ครู", "สะเก็ดไฟสวยใช่ม้าย แต่อย่ามายืนตรงนี้" },
    angry = { "เฮ้ย เครื่องเจียรอยู่ในมือนะ... วางก่อน แล้วมา!", "เอาดิ!" }
  }) }
  E.VILLAGERS = VILLAGERS
  local SELL = { "ไม้คมแฝก หนังสติ๊ก กระสุน ดูก่อนได้", "ฉับโผงยักษ์กระบอกละห้าพัน สองนัดจอด", "ของดี ทำเองกับมือ", "อย่าไปบอกครูนะ", "กระสุนดินเผา ซองละ 15 ลูก" }
  local SELLERS = { {
    id = "peekung",
    crew = "shop",
    type = "seller",
    name = "พีคุง คลองไชย",
    title = "นักเรียนชาย · ขายของในห้องการงาน",
    dressK = 1,
    shooter = true,
    stand = 0,
    look = PUPIL(nil, { height = 1.79, build = 1.02, skin = SKIN.dark, hairStyle = "short", headScale = 1.16, spots = true }),
    say = SELL
  }, {
    id = "khaiduang",
    crew = "shop",
    type = "seller",
    name = "ไข่ด้วง คลองไชย",
    title = "นักเรียนชาย · ขายของในห้องการงาน",
    dressK = 0,
    shooter = true,
    stand = 1,
    look = PUPIL(nil, { height = 1.8, build = 1.04, skin = SKIN.brown, hairStyle = "short", cap = "#1c2740" }),
    over = JACKET(nil, "#4a5f7d"),
    say = SELL
  } }
  E.SELLERS = SELLERS
  local function COP(_, o)
    return M_(nil, R.merge({
      shirt = "#77664a",
      shirtStyle = "short",
      pants = "#665740",
      belt = "#17120d",
      cap = "#584a35",
      badge = true,
      emb = "#77664a",
      hairStyle = "crew",
      shoes = "#101010",
      build = 1.08,
      arm = "baton"
    }, o))
  end
  local function GI(_, o) return M_(nil, R.merge(ARMY, R.nul({ beret = nil, helmet = "#4b5437", vest = "#454d33", hairStyle = "crew", build = 1.1, arm = "rifle" }, "beret"), o)) end
  local function RAID(_, o)
    return M_(nil, R.merge(R.nul({
      shirt = "#1b1d22",
      shirtStyle = "long",
      pants = "#1b1d22",
      belt = "#0e0f11",
      emb = "#1b1d22",
      shoes = "#0b0b0c",
      vest = "#26292f",
      helmet = "#15171b",
      shades = true,
      glove = nil,
      hairStyle = "crew",
      build = 1.12,
      arm = "smg"
    }, "glove"), o))
  end
  local TONES = { SKIN.tan, SKIN.brown, SKIN.light, SKIN.brown, SKIN.tan, SKIN.dark, SKIN.tan, SKIN.brown }
  local TALL = { 1.74, 1.7, 1.77, 1.72, 1.79, 1.71, 1.75, 1.69 }
  local LAW = { "หยุดนะ!", "ยกมือขึ้น!", "อย่าขัดขืน!", "ล้อมไว้ อย่าให้หนี!", "มอบตัวซะ!" }
  local FIRE = { "หยุด ไม่งั้นยิง!", "ล้อมมันไว้!", "เป้าหมายอยู่นั่น!", "ยิงคุ้มกันด้วย!", "วางอาวุธ!" }
  local FORCES = R.join_(false, {
    id = "sonam",
    type = "boss",
    star = 4,
    boss = true,
    ride = 0,
    name = "ซ้อน้ำ",
    title = "มากับตำรวจ",
    life = 18,
    power = 1.75,
    look = F(nil, {
    height = 1.73,
    build = 1.12,
    skin = SKIN.light,
    hairStyle = "side",
    shirt = "#23262f",
    suit = "#2b2f3a",
    shirtStyle = "long",
    pants = "#23262f",
    belt = "#0e0e10",
    tieColor = "#7a1626",
    emb = "#23262f",
    shoes = "#0e0e10",
    socks = "#23262f",
    shades = true,
    arm = "umbrella"
  }),
    say = { "ใครมันกล้าทำครู!", "ซ้อมาเอง ตำรวจล้อมไว้!", "เด็กคนนี้ต้องโดนดี!", "หนีซ้อไม่พ้นหรอก!" }
  }, true, R.map(TALL, function(_, height, i)
    return {
      id = "pol" .. S(i),
      type = "police",
      star = 4,
      ride = ({ 0, 0, 1, 1, 1, 2, 2, 2 })[ix(i)],
      name = "ตำรวจ",
      title = "ตำรวจ",
      life = 7,
      power = 0.7,
      look = COP(nil, { height = height, skin = TONES[ix(i)] }),
      say = LAW
    }
  end), false, {
    id = "sia",
    type = "boss",
    star = 5,
    boss = true,
    ride = 0,
    gun = "goldgun",
    name = "เสี่ยหนู",
    title = "มากับทหาร",
    life = 27,
    power = 2.2,
    look = M_(nil, {
    height = 1.72,
    build = 1.26,
    belly = 1.1,
    skin = SKIN.light,
    shirt = "#ece6d8",
    suit = "#f1ecdf",
    shirtStyle = "long",
    pants = "#ece6d8",
    tieColor = "#c9a24a",
    emb = "#ece6d8",
    shoes = "#f4f4f4",
    hairStyle = "side",
    shades = true,
    arm = "cane"
  }),
    say = { "ล้มซ้อได้ก็มาเจอเสี่ย!", "ทหาร จัดการ!", "เสี่ยไม่เคยแพ้ใคร!", "ยกมาทั้งกองทัพเลย!" }
  }, true, R.map(TALL, function(_, height, i)
    return {
      id = "sol" .. S(i),
      type = "soldier",
      star = 5,
      ride = ({ 0, 0, 1, 1, 1, 2, 2, 2 })[ix(i)],
      gun = "rifle",
      name = "ทหาร",
      title = "ทหาร",
      life = 9,
      look = GI(nil, { height = height, skin = TONES[7 - i + 1] }),
      say = FIRE
    }
  end), true, R.map(({ 1.76, 1.73, 1.78, 1.74 }), function(_, height, i)
    return {
      id = "asu" .. S(i),
      type = "soldier",
      star = 5,
      rope = i,
      gun = "smg",
      name = "หน่วยจู่โจม",
      title = "หน่วยจู่โจม",
      life = 10,
      look = RAID(nil, { height = height, skin = TONES[ix(i)] }),
      say = { "บุก!", "เข้าเคลียร์พื้นที่!", "เจอเป้าหมาย!", "หมอบลง!" }
    }
  end))
  E.FORCES = FORCES
  R.O_assign(R.find(FORCES, function(_, o) return o.id == "sonam" end).look, { bust = 0.55 })
end
