-- Made from the web game's src/ui/icons.js by roblox/tools/build.mjs. Change that file, not this one.
--!nocheck
--!nolint
return function(R, M, W)
local E = M["ui/icons"]
local len, ix, T, S, add, iter, nan = R.len, R.ix, R.T, R.S, R.add, R.iter, 0 / 0
local function round(x) return math.floor(x + 0.5) end
local function trunc(x) return x < 0 and math.ceil(x) or math.floor(x) end
local function hypot(a, b) return math.sqrt(a * a + b * b) end
local random = R.random
  local art = M["lib/icons"].art
  local paint = M["lib/icons"].paint
  local function man(_, x, y, ...)
    local d = { ... }
    return "<circle cx=\"" .. S(x) .. "\" cy=\"" .. S(y) .. "\" r=\"6\"/>" .. S(R.dyn(R.map(d, function(_, p) return "<path class=\"b\" d=\"M" .. S(p) .. "\"/>" end), "join", ""))
  end
  local function spin(_, n, s, cx, cy)
    if cx == nil then
      cx = 32
    end
    if cy == nil then
      cy = 32
    end
    return R.join(R.A_from({ length = n }, function(_, _, i) return "<g transform=\"rotate(" .. R.toFixed((i * 360 / n), 1) .. " " .. S(cx) .. " " .. S(cy) .. ")\">" .. s .. "</g>" end), "")
  end
  local TICKS = spin(nil, 4, "<rect x=\"29.5\" y=\"3\" width=\"5\" height=\"15\" rx=\"2\"/>")
  local ICONS = R.ord({
    fist = "<path d=\"M14 31c0-3 2-5 5-5h1v-6c0-3 2-5 5-5 2 0 3 1 4 2 1-2 3-3 5-3s4 1 5 3c1-1 2-1 4-1 3 0 5 2 5 5v2c4 0 6 2 6 6v9c0 6-3 10-7 13v5H22v-6c-5-4-8-9-8-15z\"/><path class=\"cut\" d=\"M29 18v10M39 18v10M48 22v7M20 27c6-1 15 0 17 3 1 4-3 6-8 6\"/>",
    stick = "<g transform=\"rotate(45 32 32)\"><rect x=\"26.5\" y=\"1\" width=\"11\" height=\"42\" rx=\"2\"/><rect x=\"28\" y=\"44\" width=\"8\" height=\"18\" rx=\"2\"/><path class=\"cut\" d=\"M32 5v33M27 48h10M27 52.5h10M27 57h10\"/></g>",
    sling = "<path d=\"M29 62V42L15 22l1-12h6l0 11 10 13 10-13 0-11h6l1 12-14 20v20z\"/><path class=\"line\" d=\"M19 14C20 4 44 4 45 14\"/><rect x=\"26\" y=\"4\" width=\"12\" height=\"6\" rx=\"3\"/>",
    popgun = "<g transform=\"rotate(-32 32 32)\"><path d=\"M10 22h34v20H10z\"/><rect x=\"16\" y=\"19\" width=\"6\" height=\"26\" rx=\"3\"/><rect x=\"33\" y=\"19\" width=\"6\" height=\"26\" rx=\"3\"/><rect x=\"43\" y=\"18\" width=\"7\" height=\"28\" rx=\"3.500\"/><path d=\"M4 29h7v6H4z\"/><circle cx=\"2\" cy=\"32\" r=\"6\"/><path class=\"cut\" d=\"M25 28h6M25 34h4\"/><circle cx=\"61\" cy=\"32\" r=\"5\"/><path class=\"line\" d=\"M56 20l5-5M56 44l5 5\"/></g>",
    breaker = "<g transform=\"rotate(24 40 28)\"><path d=\"M28 17h34v11H28z\"/><rect x=\"18\" y=\"18.500\" width=\"9\" height=\"8\" rx=\"1.500\"/></g><path d=\"M10 25l12 0 14 8 0 8-12 0-2 4 5 15-12 3-7-20z\"/><path class=\"line\" d=\"M25 42c0 7 9 7 9 0\"/>",
    aim = "<path class=\"b t\" d=\"M32 15a17 17 0 1 1-.1 0z\"/>" .. S(TICKS) .. "<circle cx=\"32\" cy=\"32\" r=\"3.6\"/>",
    jump = man(nil, 37, 11, "34 23L29 39", "34 24L45 21 51 10", "34 24L22 25 15 16", "29 39L41 42 38 54", "29 39L20 47 9 43") .. "<path class=\"line\" d=\"M15 60h11M40 60h11\"/>",
    run = man(nil, 41, 11, "36 23L28 38", "36 24L45 32 54 26", "35 24L22 23 16 33", "28 38L40 44 37 58", "28 38L22 50 8 50"),
    crouch = man(nil, 41, 20, "34 30L22 42", "35 31L43 40 51 36", "22 42L39 44 36 58 43 58", "22 42L24 57 30 57"),
    up = man(nil, 24, 12, "23 24L23 41 37 41 37 57", "23 28L34 32") .. "<path d=\"M10 30h6v18h15v6H16v6h-6z\"/><path d=\"M52 6l9 13h-5.5v15h-7V19H43z\"/>",
    hand = "<path d=\"M22 35V11a5 5 0 0 1 10 0v15c1-2 8-2 9 1 2-2 8-1 8 3 3-1 7 1 7 5v9c0 10-7 17-16 17h-4c-6 0-9-2-12-7L12 42c-2-3-1-6 1-8 3-2 5-1 7 1z\"/><path class=\"cut\" d=\"M41 29v8M49 32v6M32 27v9\"/>",
    talk = "<path d=\"M8 12h48a4 4 0 0 1 4 4v26a4 4 0 0 1-4 4H31L17 58V46H8a4 4 0 0 1-4-4V16a4 4 0 0 1 4-4z\"/><circle class=\"hole\" cx=\"19\" cy=\"29\" r=\"3.6\"/><circle class=\"hole\" cx=\"32\" cy=\"29\" r=\"3.6\"/><circle class=\"hole\" cx=\"45\" cy=\"29\" r=\"3.6\"/>",
    sit = man(nil, 25, 11, "23 23L23 40 39 40 39 56", "23 27L36 33") .. "<path d=\"M9 22h6v23h16v6h-1v9h-6v-9h-9v9H9z\"/>",
    sneak = "<path d=\"M32 5c13 0 20 9 20 21 0 16-8 33-20 33S12 42 12 26C12 14 19 5 32 5z\"/><path class=\"hole\" d=\"M15 22c11 5 23 5 34 0 1 5 0 9-1 12-10 4-22 4-32 0-1-3-2-7-1-12z\"/><path d=\"M20 27l9 3c-2 3-7 3-9-3zM44 27l-9 3c2 3 7 3 9-3z\"/>",
    basketball = "<circle cx=\"32\" cy=\"32\" r=\"26\"/><path class=\"cut\" d=\"M32 6v52M6 32h52M14 13c12 11 12 27 0 38M50 13c-12 11-12 27 0 38\"/>",
    football = "<circle cx=\"32\" cy=\"32\" r=\"26\"/><path class=\"hole\" d=\"M32 21l10.5 7.6-4 12.4h-13l-4-12.4z\"/>" .. S(spin(nil, 5, "<path class=\"cut\" d=\"M32 21V12\"/><path class=\"hole\" d=\"M25 6.9C29 5.6 35 5.6 39 6.900L32 12.500z\"/>")),
    volleyball = "<circle cx=\"32\" cy=\"32\" r=\"26\"/>" .. S(spin(nil, 3, "<path class=\"cut\" d=\"M32 32C31 22 36 12 46 10M32 32C40 28 50 30 57 37M40 9C31 14 26 21 26 29\"/>")),
    car = "<path d=\"M5 42v-8c0-3 2-5 5-6l8-2 8-9c2-2 4-3 7-3h9c3 0 5 1 7 3l6 9c3 1 4 3 4 6v10h-4a8 8 0 0 0-16 0H26a8 8 0 0 0-16 0z\"/><path class=\"hole\" d=\"M24 26l6-7c1-1 2-1 3-1h2v8zM39 18h3c2 0 3 1 4 2l4 6H39z\"/><circle cx=\"18\" cy=\"43\" r=\"5.600\"/><circle cx=\"47\" cy=\"43\" r=\"5.600\"/>",
    moto = "<path class=\"b w\" d=\"M13 33a11 11 0 1 1-.1 0zM51 33a11 11 0 1 1-.1 0z\"/><path d=\"M12 25h18l5 5h8l-5-13h-6v-5h9l3 1 9 27-5 3-3-6-8 10H25l-3-6-10-6z\"/><circle cx=\"13\" cy=\"44\" r=\"3\"/><circle cx=\"51\" cy=\"44\" r=\"3\"/>",
    bicycle = "<path class=\"b w\" d=\"M14 31a11.500 11.500 0 1 1-.1 0zM50 31a11.500 11.500 0 1 1-.1 0z\"/><path class=\"b w\" d=\"M14 42l9-18h20l7 18M23 24l9 18h-18M32 42l11-18-3-9h8M23 24l-3-7M15 17h10\"/>",
    getoff = man(nil, 37, 12, "35 24L33 39", "35 25L46 31 51 27", "34 26L26 34", "33 39L42 46 41 58", "33 39L30 50 22 57") .. "<path d=\"M4 8h16v6H10v38h9v6H4z\"/>",
    helicopter = "<path d=\"M3 9h50v5H31v5h6c11 0 20 7 21 18 0 3-2 5-5 5H31c-6 0-10-3-12-8L8 30 3 21h6l5 5h7c1-4 3-6 5-7V14H3z\"/><path class=\"hole\" d=\"M41 23c6 1 10 5 11 11H41z\"/><path class=\"b w\" d=\"M26 43v7M44 43v7M16 53h36\"/>",
    police = "<path d=\"M5 48v-8c0-3 2-5 5-6l8-2 7-8c2-2 4-3 7-3h9c3 0 5 1 7 3l6 8c3 1 5 3 5 6v10h-4a8 8 0 0 0-16 0H26a8 8 0 0 0-16 0z\"/><path class=\"hole\" d=\"M24 32l5-6c1-1 2-1 3-1h3v7zM39 25h3c2 0 3 1 4 2l4 5H39z\"/><circle cx=\"18\" cy=\"49\" r=\"5.600\"/><circle cx=\"47\" cy=\"49\" r=\"5.600\"/><rect x=\"29\" y=\"11\" width=\"15\" height=\"8\" rx=\"3\"/><path class=\"line\" d=\"M22 12l-6-4M51 12l6-4M36 7V2\"/>",
    gas = "<path d=\"M22 5h20a5 5 0 0 1 5 5v38a5 5 0 0 1-5 5H22a5 5 0 0 1-5-5V10a5 5 0 0 1 5-5z\"/><path class=\"cut\" d=\"M24 15h16M24 24h16M24 33h16M24 42h16\"/><path d=\"M27 53h10v7H27z\"/>",
    brake = "<path d=\"M11 13h42a6 6 0 0 1 6 6v20a6 6 0 0 1-6 6H11a6 6 0 0 1-6-6V19a6 6 0 0 1 6-6z\"/><path class=\"cut\" d=\"M16 21v16M24 21v16M32 21v16M40 21v16M48 21v16\"/><path d=\"M27 45h10v11H27z\"/>",
    left = "<path class=\"j\" d=\"M43 11L13 32l30 21z\"/>",
    right = "<path class=\"j\" d=\"M21 11l30 21-30 21z\"/>",
    horn = "<path d=\"M3 26h7v12H3zM12 27c15 0 27-4 35-15h5v40h-5C39 41 27 37 12 37z\"/><path class=\"b w\" d=\"M18 38c0 16 18 15 18 4M58 24c3 5 3 11 0 16\"/>",
    drift = "<path class=\"b\" d=\"M32 14a18 18 0 1 0 0.01 0\"/><path class=\"b\" d=\"M9 15a29 29 0 0 0 0 34M55 15a29 29 0 0 1 0 34\"/><path class=\"b w\" d=\"M27 42V23h6a5.5 5.5 0 0 1 0 11h-6\"/>",
    recenter = "<path class=\"b t\" d=\"M6 24V12a6 6 0 0 1 6-6h12M40 6h12a6 6 0 0 1 6 6v12M58 40v12a6 6 0 0 1-6 6H40M24 58H12a6 6 0 0 1-6-6V40\"/><path d=\"M32 15l13 32-13-8-13 8z\"/>",
    view = "<path d=\"M8 17h30a4 4 0 0 1 4 4v22a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4V21a4 4 0 0 1 4-4zM46 28l14-9v26l-14-9z\"/><circle class=\"hole\" cx=\"16\" cy=\"27\" r=\"3.600\"/>",
    map = "<path d=\"M5 14l17-7v42L5 57zM25 7l15 7v43l-15-8zM43 14l16-7v42l-16 8z\"/><path class=\"cut\" d=\"M10 27l8-4M30 34l6 4M47 36l8-10\"/>",
    phone = "<path d=\"M22 3h20a6 6 0 0 1 6 6v46a6 6 0 0 1-6 6H22a6 6 0 0 1-6-6V9a6 6 0 0 1 6-6z\"/><path class=\"hole\" d=\"M21 11h22v37H21z\"/><circle class=\"hole\" cx=\"32\" cy=\"54.500\" r=\"2.800\"/>",
    pause = "<rect x=\"14\" y=\"10\" width=\"13\" height=\"44\" rx=\"3\"/><rect x=\"37\" y=\"10\" width=\"13\" height=\"44\" rx=\"3\"/>",
    star = "<path class=\"j\" d=\"M32 6l8 17 18 2-13 13 3 19-16-9-16 9 3-19L6 25l18-2z\"/>",
    baht = "<circle cx=\"32\" cy=\"32\" r=\"27\"/><path class=\"cut c\" d=\"M25 18h8c10 0 10 13 0 13h-8zM25 31h10c11 0 11 15 0 15H25zM30 11v42\"/>",
    food = "<path d=\"M4 33h56c0 11-7 19-16 23v3H20v-3C11 52 4 44 4 33z\"/><path d=\"M11 29c2-9 11-14 21-14s19 5 21 14z\"/><path class=\"cut\" d=\"M22 24l5-3M33 25l5-3\"/><path class=\"b w\" d=\"M42 14L56 3\"/>",
    book = "<path d=\"M14 5h34a4 4 0 0 1 4 4v46a4 4 0 0 1-4 4H14a4 4 0 0 1-4-4V9a4 4 0 0 1 4-4z\"/><path class=\"cut\" d=\"M19 5v54M27 18h17M27 27h17M27 36h11\"/>",
    recycle = spin(nil, 3, "<path class=\"b\" d=\"M20 21L27 11h10l5 8\"/><path d=\"M50 14l-3 17-14-8z\"/>", 32, 35),
    mail = "<path d=\"M7 12h50a4 4 0 0 1 4 4v32a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V16a4 4 0 0 1 4-4z\"/><path class=\"cut c\" d=\"M7 18l25 18 25-18\"/>",
    scissors = "<path class=\"b w\" d=\"M16 38a8.500 8.500 0 1 1-.1 0zM48 38a8.500 8.500 0 1 1-.1 0z\"/><path d=\"M40 3l5 3-21 37-6-3zM24 3l-5 3 21 37 6-3z\"/>",
    tattoo = "<g transform=\"rotate(38 32 32)\"><path d=\"M25 34h14v15l-4 4h-6l-4-4z\"/><path d=\"M30.500 52h3L32 64z\"/><path d=\"M14 6h36v7H14zM16 15h13v17H16zM36 15h12v17H36z\"/><path class=\"cut\" d=\"M18 20h9M18 26h9M38 20h8M38 26h8\"/></g>",
    shirt = "<path class=\"j\" d=\"M23 8c3 5 15 5 18 0l19 9-6 14-8-2v28H18V29l-8 2L4 17z\"/><path class=\"cut\" d=\"M32 14v42\"/>",
    spanner = "<path d=\"M58 15l-9 9-9-1-1-9 9-9C39 2 30 8 30 18c0 2 0 4 1 5L8 46c-7 7 4 17 11 10l22-23c11 4 21-7 17-18z\"/><circle class=\"hole\" cx=\"13.500\" cy=\"51\" r=\"2.800\"/>",
    tasks = "<path d=\"M14 9h8a10 7 0 0 1 20 0h8a4 4 0 0 1 4 4v42a4 4 0 0 1-4 4H14a4 4 0 0 1-4-4V13a4 4 0 0 1 4-4z\"/><path class=\"cut\" d=\"M29 27h17M29 38h17M29 49h11M17 26l3 3 5-6M17 37l3 3 5-6M17 48l3 3 5-6\"/>",
    calendar = "<path d=\"M10 11h44a4 4 0 0 1 4 4v39a4 4 0 0 1-4 4H10a4 4 0 0 1-4-4V15a4 4 0 0 1 4-4z\"/><path class=\"b w\" d=\"M19 6v8M45 6v8\"/><path class=\"cut\" d=\"M6 24h52\"/><path class=\"hole\" d=\"M14 31h8v7h-8zM28 31h8v7h-8zM42 31h8v7h-8zM14 44h8v7h-8zM28 44h8v7h-8z\"/>",
    chart = "<path d=\"M7 36h11v22H7zM26 20h11v38H26zM45 6h11v52H45z\"/>",
    camera = "<path d=\"M10 17h9l4-7h18l4 7h9a5 5 0 0 1 5 5v28a5 5 0 0 1-5 5H10a5 5 0 0 1-5-5V22a5 5 0 0 1 5-5z\"/><path class=\"cut k\" d=\"M32 24a11 11 0 1 1-.1 0z\"/><circle class=\"hole\" cx=\"50\" cy=\"25\" r=\"2.400\"/>",
    call = "<path d=\"M18 5l10 13-6 8c3 8 8 13 16 16l8-6 13 10c0 8-6 14-13 14C24 60 4 40 4 18 4 11 10 5 18 5z\"/>",
    music = "<path d=\"M22 12l34-8v39a10 8 0 1 1-6-7V18l-22 5v28a10 8 0 1 1-6-7z\"/>",
    torch = "<path d=\"M22 5h20c2 0 3 1 3 3v8c0 6-5 8-6 14v26c0 3-2 5-5 5h-4c-3 0-5-2-5-5V30c-1-6-6-8-6-14V8c0-2 1-3 3-3z\"/><path class=\"cut\" d=\"M20 15h24\"/><rect class=\"hole\" x=\"29.500\" y=\"33\" width=\"5\" height=\"9\" rx=\"2.500\"/>",
    leaf = "<path d=\"M56 5c4 26-3 44-23 47-6 1-11-1-14-4l-9 12-6-4 11-14C8 21 29 8 56 5z\"/><path class=\"cut\" d=\"M18 45C28 33 37 23 48 14M29 32l1-12M38 23l10 1\"/>",
    save = "<path d=\"M10 5h35l14 14v35a5 5 0 0 1-5 5H10a5 5 0 0 1-5-5V10a5 5 0 0 1 5-5z\"/><path class=\"hole\" d=\"M18 10h24v13H18zM16 34h32v20H16z\"/><path d=\"M34 12h5v9h-5zM21 40h22v3H21zM21 47h22v3H21z\"/>",
    close = "<path class=\"b\" d=\"M14 14l36 36M50 14L14 50\"/>",
    plus = "<path class=\"b\" d=\"M32 9v46M9 32h46\"/>",
    check = "<path class=\"b\" d=\"M9 34l15 15L55 15\"/>",
    bag = "<path class=\"b t\" d=\"M22 18v-6a10 8 0 0 1 20 0v6\"/><path d=\"M14 17h36c4 0 7 3 8 7l3 27a7 7 0 0 1-7 8H10a7 7 0 0 1-7-8l3-27c1-4 4-7 8-7z\"/><path class=\"j\" d=\"M17 34h30v6H17zM28 30h8v14h-8z\"/>",
    box = "<path class=\"b t\" d=\"M14 8h36a6 6 0 0 1 6 6v36a6 6 0 0 1-6 6H14a6 6 0 0 1-6-6V14a6 6 0 0 1 6-6z\"/>",
    play = "<path class=\"j\" d=\"M16 9l38 23-38 23z\"/>",
    bell = "<path d=\"M32 4a5 5 0 0 1 5 5c9 3 13 10 13 20 0 9 2 14 6 18v3H8v-3c4-4 6-9 6-18 0-10 4-17 13-20a5 5 0 0 1 5-5zM24 53h16a8 8 0 0 1-16 0z\"/>",
    glove = "<path d=\"M20 6h20c10 0 16 7 16 17v8c0 7-4 11-9 13v3H18V36c-7-1-11-6-11-12 0-5 3-8 7-8 0-6 2-10 6-10z\"/><path d=\"M18 50h29v9H18z\"/><path class=\"cut\" d=\"M14 17c1 6 5 9 12 9h9\"/>",
    bulb = "<path d=\"M32 3c12 0 21 9 21 20 0 8-5 12-8 17-1 2-2 4-2 6H21c0-2-1-4-2-6-3-5-8-9-8-17C11 12 20 3 32 3zM22 49h20v5H22zM26 57h12c0 3-3 5-6 5s-6-2-6-5z\"/>",
    heart = "<path d=\"M32 58C16 46 5 36 5 22 5 13 12 7 19 7c6 0 10 3 13 8 3-5 7-8 13-8 7 0 14 6 14 15 0 14-11 24-27 36z\"/>",
    bin = "<path d=\"M24 4h16l2 5h13v7H9V9h13zM13 20h38l-3 36a5 5 0 0 1-5 4H21a5 5 0 0 1-5-4z\"/><path class=\"cut\" d=\"M25 28l1 24M39 28l-1 24\"/>",
    clock = "<circle cx=\"32\" cy=\"32\" r=\"27\"/><path class=\"cut c\" d=\"M32 15v18l12 7\"/>",
    hangup = "<g transform=\"rotate(135 32 32)\"><path d=\"M18 5l10 13-6 8c3 8 8 13 16 16l8-6 13 10c0 8-6 14-13 14C24 60 4 40 4 18 4 11 10 5 18 5z\"/></g>",
    lock = "<path class=\"b w\" d=\"M19 30V19a13 13 0 0 1 26 0v11\"/><path d=\"M13 27h38a4 4 0 0 1 4 4v25a4 4 0 0 1-4 4H13a4 4 0 0 1-4-4V31a4 4 0 0 1 4-4z\"/><path class=\"cut c\" d=\"M32 39v8\"/>",
    search = "<path class=\"b t\" d=\"M26 8a18 18 0 1 1-.1 0z\"/><path class=\"b\" d=\"M40 40l16 16\"/>",
    radio = "<path class=\"b w\" d=\"M12 18L46 5\"/><path d=\"M8 18h48a4 4 0 0 1 4 4v32a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4V22a4 4 0 0 1 4-4z\"/><circle class=\"hole\" cx=\"21\" cy=\"38\" r=\"10\"/><path class=\"cut\" d=\"M38 30h15M38 38h15M38 46h15\"/>",
    pin = "<path d=\"M32 2c12 0 21 9 21 21 0 14-13 24-21 39C24 47 11 37 11 23 11 11 20 2 32 2z\"/><circle class=\"hole\" cx=\"32\" cy=\"23\" r=\"8\"/>",
    face = "<circle cx=\"32\" cy=\"19\" r=\"14\"/><path d=\"M6 60c0-15 11-23 26-23s26 8 26 23z\"/>",
    school = "<path d=\"M32 3l2 1v3l11 3-11 4v4l22 11v30H8V29l22-11V4z\"/><path class=\"hole\" d=\"M27 43h10v16H27zM15 34h7v7h-7zM42 34h7v7h-7zM15 47h7v7h-7zM42 47h7v7h-7z\"/><circle class=\"hole\" cx=\"32\" cy=\"30\" r=\"4.500\"/>",
    home = "<path class=\"j\" d=\"M32 8L7 31h7v24h36V31h7z\"/><path class=\"hole\" d=\"M26 38h12v20H26z\"/>",
    pad = "<path d=\"M18 16h28c10 0 16 11 16 26 0 9-9 12-14 4l-3-5H19l-3 5c-5 8-14 5-14-4 0-15 6-26 16-26z\"/><path class=\"cut c\" d=\"M20 23v10M15 28h10\"/><circle class=\"hole\" cx=\"41\" cy=\"32\" r=\"3\"/><circle class=\"hole\" cx=\"48\" cy=\"25\" r=\"3\"/>",
    signal = "<rect x=\"4\" y=\"42\" width=\"11\" height=\"14\"/><rect x=\"19\" y=\"32\" width=\"11\" height=\"24\"/><rect x=\"34\" y=\"21\" width=\"11\" height=\"35\"/><rect x=\"49\" y=\"9\" width=\"11\" height=\"47\"/>",
    battery = "<path class=\"b t\" d=\"M6 20h46v26H6z\"/><rect x=\"12\" y=\"26\" width=\"27\" height=\"14\"/><rect x=\"56\" y=\"27\" width=\"6\" height=\"12\"/>",
    homekey = "<circle cx=\"32\" cy=\"32\" r=\"22\"/>",
    ban = "<path class=\"b\" d=\"M32 8a24 24 0 1 1-.1 0zM15 15l34 34\"/>",
    gear = S(spin(nil, 8, "<path d=\"M26 3h12l2 13H24z\"/>")) .. "<circle cx=\"32\" cy=\"32\" r=\"20\"/><circle class=\"hole\" cx=\"32\" cy=\"32\" r=\"8\"/>"
  }, "fist|stick|sling|popgun|breaker|aim|jump|run|crouch|up|hand|talk|sit|sneak|basketball|football|volleyball|car|moto|bicycle|getoff|helicopter|police|gas|brake|left|right|horn|drift|recenter|view|map|phone|pause|star|baht|food|book|recycle|mail|scissors|tattoo|shirt|spanner|tasks|calendar|chart|camera|call|music|torch|leaf|save|close|plus|check|bag|box|play|bell|glove|bulb|heart|bin|clock|hangup|lock|search|radio|pin|face|school|home|pad|signal|battery|homekey|ban|gear")
  E.ICONS = ICONS
  local function pic(_, k, cls)
    if cls == nil then
      cls = ""
    end
    return if T(ICONS[ix(k)]) then "<svg class=\"ic " .. cls .. "\" viewBox=\"0 0 64 64\" aria-hidden=\"true\">" .. S(ICONS[ix(k)]) .. "</svg>" else if T(k) then k else ""
  end
  E.pic = pic
  local SIGNS = R.ord({
    ["🔦"] = "torch",
    ["⭐"] = "star",
    ["🛵"] = "moto",
    ["🏍"] = "moto",
    ["🔔"] = "bell",
    ["🥊"] = "glove",
    ["📷"] = "camera",
    ["🏐"] = "volleyball",
    ["🏀"] = "basketball",
    ["⚽"] = "football",
    ["🍛"] = "food",
    ["🔧"] = "spanner",
    ["📞"] = "call",
    ["💡"] = "bulb",
    ["🏃"] = "run",
    ["🚶"] = "run",
    ["❤"] = "heart",
    ["♻"] = "recycle",
    ["🗑"] = "bin",
    ["🕐"] = "clock",
    ["🔴"] = "hangup",
    ["🔒"] = "lock",
    ["🔍"] = "search",
    ["📻"] = "radio",
    ["📍"] = "pin",
    ["💾"] = "save",
    ["🍃"] = "leaf",
    ["✖"] = "close",
    ["✅"] = "check",
    ["⬜"] = "box",
    ["📚"] = "book",
    ["📖"] = "book",
    ["💰"] = "baht",
    ["👤"] = "face",
    ["👕"] = "shirt",
    ["👊"] = "fist",
    ["🏫"] = "school",
    ["🏠"] = "home",
    ["🎮"] = "pad",
    ["🕹"] = "pad",
    ["🗺"] = "map",
    ["📱"] = "phone",
    ["➕"] = "plus",
    ["⚙"] = "gear",
    ["🚫"] = "ban",
    ["🚨"] = "police",
    ["🎥"] = "recenter",
    ["👁"] = "view",
    ["📢"] = "horn"
  }, "🔦|⭐|🛵|🏍|🔔|🥊|📷|🏐|🏀|⚽|🍛|🔧|📞|💡|🏃|🚶|❤|♻|🗑|🕐|🔴|🔒|🔍|📻|📍|💾|🍃|✖|✅|⬜|📚|📖|💰|👤|👕|👊|🏫|🏠|🎮|🕹|🗺|📱|➕|⚙|🚫|🚨|🎥|👁|📢")
  E.SIGNS = SIGNS
  local TINT = { "heart", "star", "hangup", "leaf" }
  E.TINT = TINT
  local DOTS = R.ord({ ["🟢"] = "#4fd16a", ["🟠"] = "#ff9f3d", ["⚪"] = "#c9cfdb", ["⚫"] = "#3a3f4b", ["🟤"] = "#9a6a43" }, "🟢|🟠|⚪|⚫|🟤")
  E.DOTS = DOTS
  E.art = art
  local cache = R.Map.new()
  local function parts(_, k)
    if not T(cache:has(k)) then
      local walk
      local root = W.DOMParser.new():parseFromString("<svg xmlns=\"http://www.w3.org/2000/svg\">" .. S(ICONS[ix(k)]) .. "</svg>", "image/svg+xml").documentElement
      local out = {}
      walk = function(_, el, turns)
        for _, e in iter(el.children) do
          local _t2 = R.re("rotate\\(([-\\d.]+) ([-\\d.]+) ([-\\d.]+)\\)", "")
          local _t1 = e:getAttribute("transform")
          local r = _t2:exec(if T(_t1) then _t1 else "")
          local t = if T(r) then R.join_(true, turns, false, R.dyn(R.slice(r, 1), "map", R.Number)) else turns
          local function a(_, n)
            local _t3 = R.num(e:getAttribute(n))
            return if (_t3 or 0) ~= 0 then _t3 else 0
          end
          if e.tagName == "g" then
            walk(nil, e, t)
            continue
          end
          local p
          if e.tagName == "path" then
            p = W.Path2D.new(e:getAttribute("d"))
          else
            p = W.Path2D.new()
            if e.tagName == "circle" then
              p:arc(a(nil, "cx"), a(nil, "cy"), a(nil, "r"), 0, 7)
            else
              p:rect(a(nil, "x"), a(nil, "y"), a(nil, "width"), a(nil, "height"))
            end
          end
          local _t6 = out
          local _t5 = p
          local _t4 = e:getAttribute("class")
          table.insert(_t6, { _t5, if T(_t4) then _t4 else "", t })
        end
      end
      walk(nil, root, {})
      cache:set(k, out)
    end
    return cache:get(k)
  end
  local WIDE = R.ord({ b = 7.5, ["b w"] = 5, ["b t"] = 5.5, j = 3 }, "b|b w|b t|j")
  E.paint = paint
end
