--!nocheck
-- Shows the page of dom.luau on Roblox's screen: the rules of style.css (roblox/game/style.luau), where everything
-- goes (blocks, rows and columns, grids, things put at a place), and the frames and labels for it.
-- Only what changed since the last time is worked out again.
return function(R, M, W)
local E = M["lib/gui"]
local dom, sign = M["lib/dom"], M["lib/sign"]
local X = W.P.rbx
local Instance, Color3, UDim2, UDim, Vector2, Enum = X.Instance, X.Color3, X.UDim2, X.UDim, X.Vector2, X.Enum
local max, min, floor, abs, huge = math.max, math.min, math.floor, math.abs, math.huge
local colour = sign.colour

-- ------------------------------------------------------------- lengths --
-- "calc(14px + 4vh)" -> a function of the size of the screen, the letters and what 100% is
local VW, VH = 844, 390
local known, nKnown = {}, 0
local function lengths(s)
  local i = 1
  local function space() local _, b = string.find(s, "^%s+", i) if b then i = b + 1 end end
  local sum
  local function atom()
    space()
    local name = string.match(s, "^(%a+)%(", i)
    if name or string.sub(s, i, i) == "(" then
      i += #(name or "") + 1 local l = { sum() } space()
      while string.sub(s, i, i) == "," do i += 1 table.insert(l, (sum())) space() end
      i += 1
      if name == "min" then return function(e, p) local m = huge for _, f in l do m = min(m, f(e, p)) end return m end
      elseif name == "max" then return function(e, p) local m = -huge for _, f in l do m = max(m, f(e, p)) end return m end end
      return l[1]
    end
    local _, b, num, unit = string.find(s, "^([%+%-]?[%d.]+)([%a%%]*)", i)
    if not b then i = #s + 1 return function() return 0 end end
    i = b + 1 local v = tonumber(num) or 0
    if unit == "%" then return function(_, p) return (p or 0) * v / 100 end
    elseif unit == "vw" then return function() return VW * v / 100 end
    elseif unit == "vh" then return function() return VH * v / 100 end
    elseif unit == "em" then return function(e) return e * v end end
    return function() return v end
  end
  local function product() local a = atom() while true do space() local c = string.sub(s, i, i) if c == "*" or c == "/" then i += 1 local x, y = a, atom() if c == "*" then a = function(e, p) return x(e, p) * y(e, p) end else a = function(e, p) return x(e, p) / y(e, p) end end else return a end end end
  function sum() local a = product() while true do space() local c = string.sub(s, i, i) if (c == "+" or c == "-") and string.find(s, "^%s", i + 1) then i += 1 local x, y = a, product() if c == "+" then a = function(e, p) return x(e, p) + y(e, p) end else a = function(e, p) return x(e, p) - y(e, p) end end else return a end end end
  return sum()
end
-- { f, pct } or nil for auto
local function length(s)
  if not s or s == "auto" or s == "none" or s == "normal" then return nil end
  local k = known[s] if k then return k end
  if nKnown > 3000 then known = {} nKnown = 0 end
  k = { f = lengths(s), pct = string.find(s, "%%") ~= nil } known[s] = k nKnown += 1 return k
end
local function px(s, e, p) local l = length(s) return l and l.f(e, p) or 0 end

-- --------------------------------------------------------------- rules --
local SIDES = { "top", "right", "bottom", "left" }
local function words(v) local l, d, w = {}, 0, "" for c in string.gmatch(v, ".") do if c == "(" then d += 1 elseif c == ")" then d -= 1 end if c == " " and d == 0 then if w ~= "" then table.insert(l, w) end w = "" else w ..= c end end if w ~= "" then table.insert(l, w) end return l end
local function four(v) local l = words(v) return { l[1], l[2] or l[1], l[3] or l[1], l[4] or l[2] or l[1] } end
-- the short ways of writing ("margin: 0 4px") as the long ones
local function long(into, k, v)
  if k == "margin" or k == "padding" then local l = four(v) for i, s in SIDES do into[k .. "-" .. s] = l[i] end
  elseif k == "inset" then for _, s in SIDES do into[s] = v end
  elseif k == "border-width" or k == "border-color" then local l, t = four(v), string.sub(k, 7) for i, s in SIDES do into["border-" .. s .. t] = l[i] end
  elseif k == "border" or k == "border-top" or k == "border-right" or k == "border-bottom" or k == "border-left" then
    local w, c = "0", "#000" if v ~= "0" and v ~= "none" then for _, q in words(v) do if string.find(q, "^[%d.]+px$") then w = q elseif q ~= "solid" then c = q end end end
    for _, s in if k == "border" then SIDES else { string.sub(k, 8) } do into["border-" .. s .. "-width"] = w into["border-" .. s .. "-color"] = c end
  elseif k == "flex" then
    if v == "none" then into["flex-grow"] = "0" into["flex-shrink"] = "0" else into["flex-grow"] = string.match(v, "^[%d.]+") or "0" into["flex-basis"] = "0" into["flex-shrink"] = "1" end
  elseif k == "gap" then local l = words(v) into["row-gap"] = l[1] into["column-gap"] = l[2] or l[1]
  else into[k] = v end
end
local INHERIT = { "color", "font-size", "font-family", "font-weight", "font-style", "line-height", "text-align", "text-shadow", "white-space", "visibility", "-webkit-text-stroke", "text-transform" }
-- what a browser does by itself
local BLOCK = "div p h1 h2 h3 ul ol li details summary section label2 form hr" local TAGS = {}
for t in string.gmatch(BLOCK, "%S+") do TAGS[t] = { display = "block" } end
for _, t in { "b", "strong" } do TAGS[t] = { ["font-weight"] = "700" } end TAGS.i = { ["font-style"] = "italic" } TAGS.em = TAGS.i
TAGS.small = { ["font-size"] = ".83em" } TAGS.h2 = { display = "block", ["font-weight"] = "700", ["font-size"] = "1.5em" } TAGS.h3 = { display = "block", ["font-weight"] = "700", ["font-size"] = "1.17em" }
TAGS.button = { display = "inline-block", ["text-align"] = "center", ["white-space"] = "normal", ["font-size"] = "13.3px", ["font-weight"] = "400", ["text-shadow"] = "none", color = "#fff" }
TAGS.input = { display = "inline-block", width = "150px", height = "22px" } TAGS.canvas = { display = "inline-block" } TAGS.img = TAGS.canvas TAGS.svg = { display = "inline-block" }
TAGS.p = { display = "block", ["margin-top"] = "1em", ["margin-bottom"] = "1em" } TAGS.ul = { display = "block", ["padding-left"] = "18px" }
TAGS.summary = { display = "block" }
-- Roblox's own round button lies at the top left of the screen
local OWN = {
  { "body.touch .radar-wrap", { left = "calc(var(--bar) + var(--safe-l))" } }, -- (right of Roblox's own buttons)
  { "input[type=checkbox]", { width = "20px", height = "20px" } }
}
local rules, frames = {}, {}
local byId, byClass, byTag, any = {}, {}, {}, {}
do
  local d = W.JSONDecode(M["game/style"].text) frames = d.frames
  local n = 0
  local function add(r)
    local sel, media = r[1], r[3] local norm, imp = {}, nil
    for k, v in r[2] do if string.sub(v, -10) == "!important" then imp = imp or {} long(imp, k, (string.gsub(v, "%s*!important$", ""))) end end
    -- (short ones first, so that a long one written beside it holds)
    for k, v in r[2] do if string.sub(v, -10) ~= "!important" and (k == "border" or k == "margin" or k == "padding" or k == "inset" or k == "flex") then long(norm, k, v) end end
    for k, v in r[2] do if string.sub(v, -10) ~= "!important" and not (k == "border" or k == "margin" or k == "padding" or k == "inset" or k == "flex") then long(norm, k, v) end end
    for _, chain in dom.selector(sel) do
      n += 1 local q = chain.last local one = { chain = chain, d = norm, imp = imp, media = media, spec = chain.spec, n = n, part = q.part }
      local to if q.id then to = byId[q.id] or {} byId[q.id] = to elseif q.classes[1] then local c = q.classes[1] to = byClass[c] or {} byClass[c] = to elseif q.tag then to = byTag[q.tag] or {} byTag[q.tag] = to else to = any end
      table.insert(to, one) table.insert(rules, one)
    end
  end
  for _, r in d.rules do add(r) end
  for _, r in OWN do add(r) end
end
local function fitsScreen(m) return not m or ((not m.h or VH <= m.h) and (not m.w or VW <= m.w)) end
local function isTrue(n, chain) return dom.match(n, chain, #chain) end
-- what the rules say about an element (or its ::before / ::after)
local function declared(n, part)
  local l = {}
  local function look(t) if t then for _, r in t do if r.part == part and fitsScreen(r.media) and isTrue(n, r.chain) then table.insert(l, r) end end end end
  look(byId[n.attrs.id]) for c in n.classList.s do look(byClass[c]) end look(byTag[n.tag]) look(any)
  if #l == 0 then return nil end
  table.sort(l, function(a, b) if a.spec ~= b.spec then return a.spec < b.spec end return a.n < b.n end)
  local d, imp = {}, nil
  for _, r in l do for k, v in r.d do d[k] = v end end
  for _, r in l do if r.imp then imp = imp or {} for k, v in r.imp do d[k] = v imp[k] = true end end end
  if imp then d.__imp = imp end
  return d
end

-- --------------------------------------------------------------- style --
local epoch = 1 -- (the screen's size or what the whole page is like changed)
local SAFE = { ["--safe-l"] = "0px", ["--safe-r"] = "0px", ["--safe-t"] = "0px", ["--safe-b"] = "0px", ["--bar"] = "66px" }
local function put(v, vars)
  while string.find(v, "var(", 1, true) do
    local a = string.find(v, "var(", 1, true) local d, b = 0, a + 3 repeat local c = string.sub(v, b, b) if c == "(" then d += 1 elseif c == ")" then d -= 1 end b += 1 until d == 0 or c == ""
    local name, other = string.match(string.sub(v, a + 4, b - 2), "^%s*(%-%-[%w%-]+)%s*,?%s*(.-)%s*$")
    v = string.sub(v, 1, a - 1) .. (SAFE[name] or vars[name] or (if other ~= "" then other else "0px")) .. string.sub(v, b)
  end
  return v
end
local WEIGHT = { bold = 700, normal = 400 }
local function boolean(v) return v ~= nil end
-- the declarations -> what the layout and the painting need
local function resolve(n, d, up, tag)
  local base = TAGS[tag] or {}
  local vars = up.vars
  local inline = n.style and n.style._v
  for _, t in { d, inline or false } do if t then for k, v in t do if string.sub(k, 1, 2) == "--" and v ~= vars[k] then if vars == up.vars then vars = table.clone(vars) end vars[k] = put(v, vars) end end end end
  local own if inline and next(inline) then own = {} for k, v in inline do long(own, k, v) end end
  local imp = d and d.__imp
  local function get(k) local v if own and not (imp and imp[k]) then v = own[k] end if v == nil and d then v = d[k] end if v == nil then v = base[k] end if v and string.find(v, "var(", 1, true) then v = put(v, vars) end return v end
  local s = { vars = vars, tag = tag }
  local fs = get("font-size") s.fs = if fs then px(fs, up.fs, up.fs) else up.fs
  local e = s.fs
  s.color = get("color") if not s.color or s.color == "inherit" then s.color = up.color end
  local w = get("font-weight") s.fw = if w then WEIGHT[w] or tonumber(w) or 400 else up.fw
  local f = get("font-family") s.head = if f then string.find(f, "Kanit", 1, true) ~= nil else up.head
  local fst = get("font-style") s.italic = if fst then fst == "italic" else up.italic
  local lh = get("line-height") if lh then local v = tonumber(lh) s.lh = v s.lhpx = if v then nil else px(lh, e, e) else s.lh = up.lh s.lhpx = up.lhpx end
  local ls = get("letter-spacing") if ls then local v = px(ls, e, e) s.ls = if v and v >= 2 then v else nil else s.ls = up.ls end
  s.align = get("text-align") or up.align s.shadow = get("text-shadow") or up.shadow s.stroke = get("-webkit-text-stroke") or up.stroke
  s.nowrap = (get("white-space") or (if up.nowrap then "nowrap" else "")) == "nowrap" s.hide = (get("visibility") or (if up.hide then "hidden" else "")) == "hidden"
  s.upper = (get("text-transform") or (if up.upper then "uppercase" else "")) == "uppercase"
  s.display = get("display") or "inline" s.pos = get("position") or "static"
  local function len(k) return length(get(k)) end
  s.w = len("width") s.h = len("height") s.minW = len("min-width") s.maxW = len("max-width") s.minH = len("min-height") s.maxH = len("max-height")
  s.l = len("left") s.r = len("right") s.t = len("top") s.b = len("bottom")
  local mt, mr, mb, ml = get("margin-top"), get("margin-right"), get("margin-bottom"), get("margin-left")
  s.mt = length(mt) s.mr = length(mr) s.mb = length(mb) s.ml = length(ml) s.autoT = mt == "auto" s.autoL = ml == "auto" s.autoR = mr == "auto" s.autoB = mb == "auto"
  s.pt = px(get("padding-top"), e) s.pr = px(get("padding-right"), e) s.pb = px(get("padding-bottom"), e) s.pl = px(get("padding-left"), e)
  s.bt = px(get("border-top-width"), e) s.br = px(get("border-right-width"), e) s.bb = px(get("border-bottom-width"), e) s.bl = px(get("border-left-width"), e)
  s.bct = get("border-top-color") s.bcr = get("border-right-color") s.bcb = get("border-bottom-color") s.bcl = get("border-left-color")
  local rad = get("border-radius") if rad then local l = words(rad) s.round = l[1] s.flatBottom = l[3] == "0" and l[1] ~= "0" end
  local bg = get("background") if bg and bg ~= "none" and bg ~= "transparent" then s.bg = bg end
  if s.color == "transparent" and s.bg then s.color = string.match(s.bg, "(#%x+)%s+55%%") or string.match(s.bg, "#%x+") or "#fff" s.bg = nil end
  s.box = get("box-shadow") if s.box == "none" then s.box = nil end
  local o = get("outline") if o and o ~= "none" then s.outline = o end
  s.dir = get("flex-direction") or "row" s.jc = get("justify-content") or "flex-start" s.ai = get("align-items") or "stretch" s.wrap = get("flex-wrap") == "wrap"
  s.rowGap = px(get("row-gap"), e) s.colGap = px(get("column-gap"), e) s.grow = tonumber(get("flex-grow") or "0") or 0 s.basis0 = get("flex-basis") == "0" s.shrink = get("flex-shrink") ~= "0"
  local cols = get("grid-template-columns") if cols then s.cols = tonumber(string.match(cols, "repeat%((%d+)")) or #words(cols) end
  local ov = get("overflow") s.scroll = ov == "auto" s.clip = ov == "hidden" or s.scroll s.ellipsis = get("text-overflow") == "ellipsis"
  s.op = tonumber(get("opacity") or "1") or 1 s.tf = get("transform") if s.tf == "none" then s.tf = nil end s.origin = get("transform-origin")
  s.z = tonumber(get("z-index") or "0") or 0 s.pe = get("pointer-events") or up.pe s.anim = get("animation") if s.anim == "none" then s.anim = nil end s.trans = get("transition")
  s.fill = get("fill") s.sw = tonumber(get("stroke-width") or "") s.stk = get("stroke") if s.fill == "currentColor" then s.fill = s.color end if s.stk == "currentColor" then s.stk = s.color end s.anchor = get("text-anchor")
  s.content = get("content")
  s.bold = s.fw >= 600
  -- (a colour or a weight that differs from the parent's is what RichText must be told)
  return s
end
local TOP = { vars = {}, fs = 16, color = "#ffffff", fw = 400, head = false, italic = false, lh = 1.35, align = "left", pe = "auto", shadow = "none", display = "block" }
local function signature(n, up)
  local l = {} for c in n.classList.s do table.insert(l, c) end if #l > 1 then table.sort(l) end
  local s = n.tag .. "#" .. (n.attrs.id or "") .. "." .. table.concat(l, ".")
  if n.tag == "input" then s ..= "[" .. (n.attrs.type or "") elseif n.attrs.disabled then s ..= "!" end
  if dom.focused == n then s ..= ":f" end if dom.hovered == n then s ..= ":h" end if dom.pressed == n then s ..= ":a" end
  if #n.nodes == 0 then s ..= ":e" end
  return s
end
local PARTS = {} -- which classes and ids have a ::before / ::after at all
for _, r in rules do if r.part then local q = r.chain.last PARTS[q.id or q.classes[1] or q.tag] = true end end
local function part(n, which, up)
  local key = "_" .. which local d = declared(n, which)
  if not d or d.content == nil then if n[key] then rawset(n, key, nil) end return end
  local p = n[key] if not p then p = dom.make("span") rawset(p, "parentNode", n) rawset(p, "pseudo", which) rawset(n, key, p) end
  p.s = resolve(p, d, up, "span") p.sOf = up p.S = {} p.lay = dom.serial p.seen = dom.serial
end
local serialOf = 0
-- goes through what changed: true if where things go may have
local function style(n, up, force)
  if n.text then return end
  local changed = force or n.deep > (n.seen or -1)
  if not changed then return end
  local s, was = nil, n.s
  if force or n.stamp > (n.styled or -1) then
    local sig = signature(n) local inline = n.style._v
    local kids = up.S if not kids then kids = {} up.S = kids end
    local c = kids[sig]
    if not c then c = { d = declared(n, nil) } c.s = resolve({}, c.d, up.s, n.tag) kids[sig] = c end
    if next(inline) then s = resolve(n, c.d, up.s, n.tag) else s = c.s end
    if n.tag == "details" then n.shut = n.attrs.open == nil end
    if not inline or not next(inline) then n.S = c else n.S = { s = s } end
    n.s = s n.styled = dom.serial
    if s ~= was then
      n.lay = dom.serial
      if PARTS[n.attrs.id] or (function() for q in n.classList.s do if PARTS[q] then return true end end return false end)() then part(n, "before", s) part(n, "after", s) end
    end
  end
  if n.deep > (n.lay or -1) then n.lay = n.deep end
  local below = force or (s ~= nil and s ~= was)
  if n.s.display ~= "none" then for _, c in n.nodes do style(c, n.S, below) end elseif below then n.stale = true end
  if below and n.s.display ~= "none" then n.lay = dom.serial end
  n.seen = dom.serial
end

-- ------------------------------------------------------------- letters --
-- how wide each letter is, in ems: ordinary and bold. (Measured in Roblox's own font when the game starts.)
E.adv = { {}, {} }
local function guess(c, bold)
  if (c >= 0xe31 and c <= 0xe31) or (c >= 0xe34 and c <= 0xe3a) or (c >= 0xe47 and c <= 0xe4e) or c == 0xfe0f or c == 0x200d then return 0 end
  local w
  if c == 32 then w = 0.27 elseif c < 128 then w = if string.find("ilI.,:;'!|()[]jtfr/", string.char(c), 1, true) then 0.31 elseif string.find("mwMW@%", string.char(c), 1, true) then 0.85 elseif c >= 65 and c <= 90 then 0.65 else 0.555
  elseif c >= 0xe00 and c <= 0xe7f then w = if c == 0xe40 or c == 0xe30 or c == 0xe32 then (if c == 0xe40 then 0.33 else 0.48) elseif c >= 0xe41 and c <= 0xe45 then 0.42 else 0.61
  elseif c >= 0x2190 then w = if c >= 0x1f000 or (c >= 0x2600 and c < 0x2800) then 1.25 else 0.9 else w = 0.5 end
  return if bold and c >= 128 and c < 0x1000 then w * 1.05 elseif bold then w * 1.04 else w
end
local function adv(c, bold) local t = E.adv[if bold then 2 else 1] local w = t[c] if not w then w = guess(c, bold) t[c] = w end return w end
E.advance = adv
local DICT, LONGEST = {}, 0
for w in string.gmatch(M["game/words"].text, "%S+") do DICT[w] = true LONGEST = max(LONGEST, #w) end
local function mark(c) return c == 0xe31 or (c >= 0xe34 and c <= 0xe3a) or (c >= 0xe47 and c <= 0xe4e) or c == 0xfe0f or c == 0x200d or c == 0xe33 or c == 0xe30 or c == 0xe32 or c == 0xe45 or c == 0xe46 or c == 0xe2f end
-- a text in pieces a line may end after: { text, … }
local pieces, nPieces = {}, 0
local function split(t)
  local l = pieces[t] if l then return l end
  if nPieces > 1500 then pieces = {} nPieces = 0 end
  l = {} local i, n, from = 1, #t, 1
  local function cut(to) if to >= from then table.insert(l, string.sub(t, from, to)) from = to + 1 end end
  while i <= n do
    local b = string.byte(t, i)
    if b == 32 or b == 10 then cut(i) i += 1
    elseif b == 0xe0 and (string.byte(t, i + 1) == 0xb8 or string.byte(t, i + 1) == 0xb9) then
      -- the longest word known that begins here, or else as far as where the next one does
      local best for k = min(LONGEST, n - i + 1), 6, -3 do if DICT[string.sub(t, i, i + k - 1)] then best = k break end end
      if best then i += best while i <= n and string.byte(t, i) == 0xe0 and mark(utf8.codepoint(t, i)) do i += 3 end local c = string.byte(t, i) if c and c < 128 and c ~= 32 and string.find(")!?.,:;…\"", string.char(c), 1, true) then i += 1 end if string.byte(t, i) ~= 32 then cut(i - 1) end
      else i += 3 while i <= n and string.byte(t, i) == 0xe0 and mark(utf8.codepoint(t, i)) do i += 3 end end
    else i += if b < 0x80 then 1 elseif b < 0xe0 then 2 elseif b < 0xf0 then 3 else 4 end
  end
  cut(n) pieces[t] = l nPieces += 1 return l
end
E.split = split
local widths, nWidths = { {}, {} }, 0
local function width(t, bold)
  local m = widths[if bold then 2 else 1] local w = m[t] if w then return w end
  if nWidths > 6000 then widths = { {}, {} } nWidths = 0 m = widths[if bold then 2 else 1] end
  w = 0 if utf8.len(t) then for _, c in utf8.codes(t) do w += adv(c, bold) end else w = #t * 0.5 end
  m[t] = w nWidths += 1 return w
end
E.width = width
-- how many letters stand side by side in t (what is over and under them belongs to them, and so does ำ)
local function apart(c) return not mark(c) or c == 0xe30 or c == 0xe32 or c == 0xe45 or c == 0xe46 or c == 0xe2f end
local function count(t) local k = 0 for _, c in utf8.codes(t) do if apart(c) then k += 1 end end return k end
local function wide_(t, s) return width(t, s.bold) * s.fs + (if s.ls then count(t) * s.ls else 0) end
function E.forget() widths = { {}, {} } nWidths = 0 epoch += 1 end

-- ---------------------------------------------- what stands in a line --
local ATOM = { input = true, canvas = true, img = true, svg = true, button = true }
local function outOfFlow(n) return n.s and (n.s.pos == "absolute" or n.s.pos == "fixed") end
local function writing(n) return n.tag == "input" and n.attrs.type == "text" end -- (a line of its own, as wide as there is room, high enough for a finger)
local function inlineTag(n) if writing(n) then return false end return n.text ~= nil or (n.tag == "br") or (n.s.display == "inline" or n.s.display == "inline-block") end
-- the words of a run with how they look: { { t, s }, … }; "\n" for a new line
local function gather(n, s, into)
  if n.text then if n.text ~= "" then table.insert(into, { t = n.text, s = s }) end return end
  if n.tag == "br" then table.insert(into, { t = "\n", s = s }) return end
  local q = n.s if q.display == "none" then return end
  if ATOM[n.tag] then table.insert(into, { node = n, s = q }) return end
  local box = q.bg ~= nil or q.display == "inline-block"
  if box and q.bg then table.insert(into, { t = "\u{a0}", s = q, box = true }) for _, c in n.nodes do local k = #into gather(c, q, into) for i = k + 1, #into do into[i].box = true end end table.insert(into, { t = "\u{a0}", s = q, box = true }) return end
  for _, c in n.nodes do gather(c, q, into) end
end
local function tidy(run) -- spaces at the two ends and doubled ones go
  local out, last = {}, true
  for _, q in run do
    if q.node then table.insert(out, q) last = false
    elseif q.t == "\n" then local p = out[#out] if p and p.t and p.t ~= "\n" then p.t = string.gsub(p.t, " $", "") end table.insert(out, q) last = true
    else local t = q.t if last then t = string.gsub(t, "^ +", "") end if t ~= "" then table.insert(out, { t = t, s = q.s, box = q.box }) last = string.sub(t, -1) == " " end end
  end
  local p = out[#out] if p and p.t and p.t ~= "\n" then p.t = string.gsub(p.t, " +$", "") end
  return out
end
-- the children as they are laid out: elements, and runs of words between them
local function items(n)
  local I = n.items if I and I.at == n.lay then return I end
  I = { at = n.lay, abs = {} }
  if n.tag == "svg" then n.items = I return I end -- (drawn as a whole: E.special.svg)
  local s = n.s local flex = s.display == "flex" or s.display == "grid"
  local run
  local function close() if run then local r = tidy(run) if #r > 0 then table.insert(I, { run = r, s = s }) end run = nil end end
  local function kid(c)
    if c.s and c.s.display == "none" then return end
    if c.tag and outOfFlow(c) then table.insert(I.abs, { c, #I }) return end
    if flex then if c.text then if string.find(c.text, "%S") then table.insert(I, { run = tidy({ { t = c.text, s = s } }), s = s }) end elseif c.tag == "br" then return else table.insert(I, c) end return end
    if inlineTag(c) then run = run or {} gather(c, s, run) return end
    close() table.insert(I, c)
  end
  if n._before then kid(n._before) end
  for _, c in n.nodes do if not (n.shut and c.tag ~= "summary") then kid(c) end end
  close() if n._after then kid(n._after) end
  n.items = I return I
end

local place, pref, outer
local function lineHeight(s) return s.lhpx or s.fs * s.lh end
-- breaks a run into lines no wider than w: { lines = { { pieces }, … }, w, h }
local function lines(it, w)
  if it.at == epoch and it.for_ == w then return it.res end
  local out, line, x, wide, h = {}, {}, 0, 0, 0
  local s0 = it.s
  local function finish() local lh = 0 for _, q in line do lh = max(lh, if q.node then q.h else lineHeight(q.s)) end if #line == 0 then lh = lineHeight(s0) end local q = line[#line] if q and q.t and not q.box and string.sub(q.t, -1) == " " then local t = string.gsub(q.t, " +$", "") x -= wide_(q.t, q.s) - wide_(t, q.s) q.t = t end table.insert(out, { line, x, lh }) wide = max(wide, x) h += lh line = {} x = 0 end
  local function add(t, s, box) local q = line[#line] if q and q.t and q.s == s and q.box == box then q.t ..= t else table.insert(line, { t = t, s = s, box = box }) end x += wide_(t, s) end
  for _, q in it.run do
    if q.node then local a = q.node local nw = pref(a) local nh = outer(a, nw, nil) if x + nw > w + 0.5 and #line > 0 then finish() end table.insert(line, { node = a, x = x, w = nw, h = nh, s = a.s }) x += nw
    elseif q.t == "\n" then finish()
    elseif q.s.nowrap or w == huge then if not q.s.nowrap or #line == 0 or x + wide_(q.t, q.s) <= w + 0.5 then add(q.t, q.s, q.box) else finish() add(q.t, q.s, q.box) end
    else
      for _, p in split(q.t) do
        local pw = wide_(p, q.s)
        local bare = if string.sub(p, -1) == " " then pw - wide_(" ", q.s) else pw
        if x + bare > w + 0.5 and x > 0 and not q.box then finish() end
        if bare > w + 0.5 then -- longer than a line by itself: wherever it has to
          for _, c in utf8.codes(p) do local ch = utf8.char(c) local cw = wide_(ch, q.s) if x + cw > w and x > 0 and not mark(c) then finish() end add(ch, q.s, q.box) end
        else add(p, q.s, q.box) end
      end
    end
  end
  if #line > 0 or #out == 0 then finish() end
  it.at = epoch it.for_ = w it.res = { lines = out, w = wide, h = h } return it.res
end

-- how wide it would like to be, borders and all
local function limit(s, w, all) if s.maxW and not (s.maxW.pct and not all) then w = min(w, s.maxW.f(s.fs, all)) end if s.minW and not (s.minW.pct and not all) then w = max(w, s.minW.f(s.fs, all)) end return w end
local function sideMargins(s, all) return (if s.ml then s.ml.f(s.fs, all or 0) else 0) + (if s.mr then s.mr.f(s.fs, all or 0) else 0) end
local function own(c) -- things with a size of their own
  if c.tag == "canvas" then local v = c.style._v.width return if v then px(v, 16, VW) else c.width or 300, nil elseif c.tag == "input" then if c.attrs.type == "checkbox" then return 18, 18 end end return nil, nil
end
function pref(n)
  if n.run then return lines(n, huge).w end
  local c = n.P if c and c.at == n.lay and c.ep == epoch then return c.w end
  local s = n.s local w
  if s.w and not s.w.pct then w = s.w.f(s.fs, 0)
  elseif own(n) then w = own(n)
  else
    w = 0 local I = items(n)
    if s.display == "flex" and s.dir ~= "column" then for i, k in ipairs(I) do w += pref(k) + (if k.s and not k.run then sideMargins(k.s) else 0) + (if i > 1 then s.colGap else 0) end
    elseif s.display == "grid" then for _, k in ipairs(I) do w = max(w, pref(k)) end w = w * (s.cols or 1) + s.colGap * ((s.cols or 1) - 1)
    else for _, k in ipairs(I) do w = max(w, pref(k) + (if k.run then 0 else sideMargins(k.s))) end end
    w += s.pl + s.pr + s.bl + s.br
  end
  w = limit(s, w, nil) n.P = { at = n.lay, ep = epoch, w = w } return w
end

-- n (border and all) w wide; h if how high is already settled. Returns how high it is
function outer(n, w, all, given)
  local s = n.s local h = given
  if not h then if writing(n) then h = 48 elseif s.h and not (s.h.pct and not all) then h = s.h.f(s.fs, all) elseif n.tag == "input" and n.attrs.type == "checkbox" then h = 18 elseif n.tag == "canvas" then local a = n.height or 150 h = a * w / (n.width or 300) elseif n.tag == "img" then h = w * E.logo.h / E.logo.w end end
  local lo, hi = if s.minH then s.minH.f(s.fs, all or 0) else 0, if s.maxH then s.maxH.f(s.fs, all or 0) else huge
  if h then h = max(lo, min(hi, h)) end
  local q = place(n, w, h, lo, hi) return q
end
local function mv(k, x, y) if k.run then k.x = x k.y = y else local L = k.L L.x = x L.y = y end end
local function height(k, w, all, given) if k.run then return lines(k, w).h end return outer(k, w, all, given) end
local function margins(k, all) if k.run then return 0, 0, 0, 0 end local s = k.s local e = s.fs return if s.mt then s.mt.f(e, all) else 0, if s.mr then s.mr.f(e, all) else 0, if s.mb then s.mb.f(e, all) else 0, if s.ml then s.ml.f(e, all) else 0 end

-- the children of a box: cw × (ch or as high as they need), from x0, y0. Returns how high they are together
local function flow(n, I, cw, ch, x0, y0, limitH)
  local s = n.s local kind = s.display
  if kind == "grid" then
    local cols = s.cols or 1 local w = (cw - s.colGap * (cols - 1)) / cols local y = 0
    for i = 1, #I, cols do
      local h = 0 for j = i, min(#I, i + cols - 1) do h = max(h, height(I[j], w, nil)) end
      for j = i, min(#I, i + cols - 1) do local k = I[j] if not k.run and not k.s.h then height(k, w, nil, h) end mv(k, x0 + (j - i) * (w + s.colGap), y0 + y) end
      y += h + s.rowGap
    end
    return max(0, y - s.rowGap)
  elseif kind == "flex" and s.dir == "column" then
    local hs, total, grow, auto = {}, 0, 0, 0
    local ws = {}
    for i, k in ipairs(I) do
      local mt, mr, mb, ml = margins(k, cw) local ks = k.s
      local w if not k.run and ks.w then w = limit(ks, ks.w.f(ks.fs, cw), cw) elseif s.ai == "stretch" and not k.run then w = limit(ks, cw - ml - mr, cw) elseif k.run then w = if s.ai == "stretch" then cw else min(cw, pref(k)) else w = limit(ks, min(cw - ml - mr, pref(k)), cw) end
      ws[i] = w
      local h = if not k.run and ks.grow > 0 and ks.basis0 and ch then 0 else height(k, w, ch)
      hs[i] = h total += h + mt + mb + (if i > 1 then s.rowGap else 0) if not k.run then grow += ks.grow if ks.autoT then auto += 1 end if ks.autoB then auto += 1 end end
    end
    local room = ch or limitH
    if room and total > room + 0.5 then -- what can scroll gives way, then what may
      local over = total - room
      for pass = 1, 2 do for i, k in ipairs(I) do if over > 0.5 and not k.run and ((pass == 1 and (k.s.scroll or k.s.clip)) or (pass == 2 and k.s.shrink and #items(k) > 0 and k.s.minH and k.s.minH.f(16, 0) == 0)) then local cut = min(over, hs[i] - (if pass == 1 then 30 else 20)) if cut > 0 then hs[i] -= cut over -= cut total -= cut outer(k, ws[i], nil, hs[i]) end end end end
    end
    local free = if ch then ch - total else 0
    if ch and grow > 0 then for i, k in ipairs(I) do if not k.run and k.s.grow > 0 then hs[i] += max(0, free) * k.s.grow / grow outer(k, ws[i], nil, hs[i]) end end free = min(0, free) end
    local y, gap = 0, s.rowGap
    local each = if auto > 0 and free > 0 then free / auto else 0
    if each == 0 and free ~= 0 then if s.jc == "center" then y = free / 2 elseif s.jc == "flex-end" then y = free elseif s.jc == "space-between" and #I > 1 and free > 0 then gap += free / (#I - 1) elseif s.jc == "space-around" and free > 0 then y = free / #I / 2 gap += free / #I end end
    for i, k in ipairs(I) do
      local mt, mr, mb, ml = margins(k, cw) if not k.run and k.s.autoT then y += each end y += mt
      local x = if s.ai == "center" then (cw - ws[i] - ml - mr) / 2 + ml elseif s.ai == "flex-end" then cw - ws[i] - mr else ml
      if not k.run and k.s.autoL then x = cw - ws[i] - mr end
      if k.run then k.w = ws[i] end mv(k, x0 + x, y0 + y) y += hs[i] + mb + gap if not k.run and k.s.autoB then y += each end
    end
    return if ch then max(ch, 0) else total
  elseif kind == "flex" then
    -- rows: as many on each as fit
    local rows, row, x = {}, {}, 0
    for _, k in ipairs(I) do
      local _, mr, _, ml = margins(k, cw) local ks = k.s
      local w = if not k.run and ks.basis0 and ks.grow > 0 then ks.pl + ks.pr + ks.bl + ks.br elseif not k.run and ks.w then limit(ks, ks.w.f(ks.fs, cw), cw) else pref(k)
      if ks and not k.run then w = limit(ks, w, cw) end
      if s.wrap and #row > 0 and x + s.colGap + w + ml + mr > cw + 0.5 then table.insert(rows, row) row = {} x = 0 end
      if #row > 0 then x += s.colGap end x += w + ml + mr table.insert(row, { k = k, w = w, ml = ml, mr = mr }) row.w = x
    end
    if #row > 0 then table.insert(rows, row) end
    local y = 0
    for r, q in rows do
      local free = cw - q.w local grow = 0 for _, o in ipairs(q) do if not o.k.run then grow += o.k.s.grow end end
      if free > 0 and grow > 0 then for _, o in ipairs(q) do if not o.k.run then o.w += free * o.k.s.grow / grow end end free = 0
      elseif free < -0.5 then -- too wide: words may break
        local give = 0 for _, o in ipairs(q) do if o.k.run or (o.k.s.shrink and not (o.k.s.w and #items(o.k) == 0)) then give += o.w end end
        if give > 0 then for _, o in ipairs(q) do if o.k.run or (o.k.s.shrink and not (o.k.s.w and #items(o.k) == 0)) then o.w = max(if o.k.run or not o.k.s.minW then 10 else o.k.s.minW.f(16, cw), o.w + free * o.w / give) end end free = 0 end
      end
      local hh = 0 for _, o in ipairs(q) do local mt, _, mb = margins(o.k, cw) o.h = height(o.k, o.w, ch) o.mt = mt o.mb = mb hh = max(hh, o.h + mt + mb) end
      if ch and #rows == 1 then hh = max(ch, 0) end
      local gx, gap = 0, s.colGap if free > 0 then if s.jc == "center" then gx = free / 2 elseif s.jc == "flex-end" then gx = free elseif s.jc == "space-between" and #q > 1 then gap += free / (#q - 1) elseif s.jc == "space-around" then gx = free / #q / 2 gap += free / #q end end
      for _, o in ipairs(q) do
        local k = o.k gx += o.ml
        local yy = o.mt if s.ai == "center" then yy = (hh - o.h - o.mt - o.mb) / 2 + o.mt elseif s.ai == "flex-end" then yy = hh - o.h - o.mb elseif s.ai == "baseline" then yy = (hh - o.h) * 0.75 elseif s.ai == "stretch" and not k.run and not k.s.h and o.h < hh - o.mt - o.mb then outer(k, o.w, nil, hh - o.mt - o.mb) end
        if k.run then k.w = o.w end mv(k, x0 + gx, y0 + y + yy) gx += o.w + o.mr + gap
      end
      y += hh + (if r < #rows then s.rowGap else 0)
    end
    return y
  end
  -- one under the other
  local y, last = 0, 0
  for i, k in ipairs(I) do
    if k.run then
      y += last last = 0 k.w = cw local h = lines(k, cw).h mv(k, x0, y0 + y)
      for _, l in lines(k, cw).lines do for _, q in l[1] do if q.node then local all = k.s.align local dx = if all == "center" then (cw - l[2]) / 2 elseif all == "right" then cw - l[2] else 0 mv(q.node, x0 + dx + q.x, y0 + y + (l[3] - q.h) / 2) end end end
      y += h
    else
      local ks = k.s local mt, mr, mb, ml = margins(k, cw)
      local w = if ks.w then ks.w.f(ks.fs, cw) else cw - ml - mr w = limit(ks, w, cw)
      local h = outer(k, w, ch) y += max(last, mt)
      if i == 1 and s.pt + s.bt == 0 and n.tag == "div" and mt > 0 and kind == "block" then y -= 0 end
      mv(k, x0 + (if ks.autoL then cw - w - mr else ml), y0 + y) y += h last = mb
    end
  end
  return y + last
end

-- things put at a place inside `n`, whose padding box is w × h
local function putAt(n, I, w, h)
  local s = n.s
  for _, a in I.abs do
    local k = a[1] local ks = k.s local e = ks.fs
    -- (its place is measured from the nearest box that is itself put somewhere)
    local cb, cw, ch, ox, oy = n, w, h, 0, 0
    while cb.s.pos == "static" and cb.parentNode and cb.parentNode.L and cb ~= dom.root and not cb.pseudo do ox += cb.L.x or 0 oy += cb.L.y or 0 cb = cb.parentNode cw = (cb.L.w or 0) - cb.s.bl - cb.s.br ch = (cb.L.h or 0) - cb.s.bt - cb.s.bb end
    local mt, mr, mb, ml = margins(k, cw)
    local l, r, t, b = ks.l and ks.l.f(e, cw), ks.r and ks.r.f(e, cw), ks.t and ks.t.f(e, ch), ks.b and ks.b.f(e, ch)
    local kw = if ks.w then ks.w.f(e, cw) elseif l and r then cw - l - r - ml - mr else min(pref(k), cw - (l or 0) - (r or 0) - ml - mr)
    kw = limit(ks, kw, cw)
    local kh = outer(k, kw, ch, if not ks.h and t and b then ch - t - b - mt - mb else nil)
    local x = if l then l + ml elseif r then cw - r - kw - mr elseif s.display == "flex" then (if (s.dir == "column" and s.ai == "center") or (s.dir ~= "column" and s.jc == "center") then (cw - kw) / 2 else s.pl) else s.pl + ml
    local y = if t then t + mt elseif b then ch - b - kh - mb elseif s.display == "flex" then (if (s.dir == "column" and s.jc == "center") or (s.dir ~= "column" and s.ai == "center") then (ch - kh) / 2 else s.pt) else s.pt + mt
    mv(k, x - ox + s.bl, y - oy + s.bt)
  end
end
function place(n, w, h, lo, hi)
  local L = n.L if not L then L = { x = 0, y = 0 } n.L = L end
  if L.at == n.lay and L.ep == epoch and L.iw == w and L.ih == h and L.vw == VW then return L.h end
  local s = n.s local I = items(n)
  local x0, y0 = s.pl + s.bl, s.pt + s.bt local cw, extra = max(0, w - x0 - s.pr - s.br), y0 + s.pb + s.bb
  if #I == 0 and s.w and s.bl > 0 and w == 0 then w = s.bl + s.br end
  local ch = if h then max(0, h - extra) else nil
  local used = if #I > 0 then flow(n, I, cw, ch, x0, y0, if hi and hi < huge then hi - extra else nil) else 0
  local H = h or max(lo or 0, min(hi or huge, used + extra))
  -- a button's words stand in its middle
  if (n.tag == "button") and s.display ~= "flex" and H > used + extra + 0.5 then local d = (H - used - extra) / 2 for _, k in ipairs(I) do if k.run then k.y += d else k.L.y += d end end end
  if s.display == "flex" and s.dir ~= "column" and not h and H > used + extra + 0.5 then flow(n, I, cw, H - extra, x0, y0) end
  L.w = w L.h = H L.full = used + extra L.at = n.lay L.ep = epoch L.iw = w L.ih = h L.vw = VW L.ver = (L.ver or 0) + 1
  if #I.abs > 0 then putAt(n, I, w - s.bl - s.br, H - s.bt - s.bb) end
  return H
end

-- ------------------------------------------------------- movement (fx) --
-- "translate(12px, -50%) scale(1.2) rotate(45deg)" -> how far, how much larger, how much turned
local function transform(t, w, h, e)
  local tx, ty, sc, rot = 0, 0, 1, 0
  if not t then return tx, ty, sc, rot end
  for name, args in string.gmatch(t, "(%a+)(%b())") do
    args = string.sub(args, 2, -2)
    if name == "translate" then local d, a, b = 0, args, nil for i = 1, #args do local c = string.sub(args, i, i) if c == "(" then d += 1 elseif c == ")" then d -= 1 elseif c == "," and d == 0 then a = string.sub(args, 1, i - 1) b = string.sub(args, i + 1) break end end tx += lengths(a)(e, w) if b then ty += lengths(b)(e, h) end
    elseif name == "translateX" then tx += px(args, e, w) elseif name == "translateY" then ty += px(args, e, h)
    elseif name == "scale" then sc *= tonumber(args) or 1 elseif name == "scaleX" then sc *= 1 elseif name == "rotate" then rot += tonumber(string.match(args, "[%-%d.]+")) or 0 end
  end
  return tx, ty, sc, rot
end
local EASE = function(t) return 1 - (1 - t) ^ 3 end
local moving = {} -- node -> true: something about it goes on by itself
local function seconds(v) local a, u = string.match(v, "([%d.]+)(m?s)") return if a then tonumber(a) * (if u == "ms" then 0.001 else 1) else 0 end
-- opacity, transform now, with the running animations and changes
local function fx(n, s, now)
  local op, tf, still = s.op, s.tf, true
  if s.trans and string.find(s.trans, "opacity", 1, true) then
    local f = n.fade if not f then f = { to = op, from = op, t = -1e9 } n.fade = f end
    if f.to ~= op then local d = seconds(string.match(s.trans, "opacity [^,]*")) * 1000 local k = min(1, (now - f.t) / f.d) f.from = f.from + (f.to - f.from) * k f.to = op f.t = now f.d = max(1, d) end
    if f.d then local k = (now - f.t) / f.d if k < 1 then op = f.from + (f.to - f.from) * k still = false end else f.d = 1 end
  end
  local a = s.anim
  if a then
    local name = string.match(a, "^([%w%-]+)") local F = frames[name]
    if F and name ~= "artPan" and name ~= "rot" then
      local d = seconds(a) * 1000 local t = (now - (n.born or 0)) / d local loop = string.find(a, "infinite", 1, true)
      if loop then t %= 1 end
      if t < 1 then
        still = false local e = if loop then t else EASE(t)
        -- between the two frames around e; a missing first or last one is how it looks without
        local p, q = { 0, {} }, { 1, {} } for _, f in F do if f[1] <= e then p = f end end for i = #F, 1, -1 do if F[i][1] > e then q = F[i] end end
        local k = if q[1] > p[1] then (e - p[1]) / (q[1] - p[1]) else 0
        local o1, o2 = tonumber(p[2].opacity or op), tonumber(q[2].opacity or op) op = o1 + (o2 - o1) * k
        if p[2].transform or q[2].transform then local w, h = n.L.w, n.L.h local x1, y1, s1, r1 = transform(p[2].transform or tf, w, h, s.fs) local x2, y2, s2, r2 = transform(q[2].transform or tf, w, h, s.fs) return op, still, x1 + (x2 - x1) * k, y1 + (y2 - y1) * k, s1 + (s2 - s1) * k, r1 + (r2 - r1) * k end
      end
    end
  end
  local A = n.anim
  if A then
    local t = (now - A.t0) / A.ms
    if t < 1 then still = false local p, q for i, f in A.frames do local o = f.offset or (i - 1) / (#A.frames - 1) if o <= t then p = { o, f.opacity } elseif not q then q = { o, f.opacity } end end if p and q then op = p[2] + (q[2] - p[2]) * (t - p[1]) / (q[1] - p[1]) elseif p then op = p[2] end
    else rawset(n, "anim", nil) end
  end
  return op, still, transform(tf, n.L.w, n.L.h, s.fs)
end

-- ------------------------------------------------------------ painting --
local FROM0 = Vector2.new(0, 0)
local function set(o, I, k, v) local c = I.c if c[k] ~= v then c[k] = v o[k] = v end end
local function make(class, to) local f = Instance.new(class) if class ~= "UICorner" and class ~= "UIStroke" and class ~= "UIGradient" and class ~= "UIScale" then f.BorderSizePixel = 0 f.BackgroundTransparency = 1 end f.Parent = to return f end
local function piece(I, key, class, to) local p = I[key] if not p then p = { o = make(class, to), c = {} } I[key] = p end return p end
local function drop(I, key) local p = I[key] if p then p.o:Destroy() I[key] = nil end end
local owner = setmetatable({}, { __mode = "k" }) -- frame -> what it is the frame of
local function gone(n) -- its frames are no more, nor those of what is in it
  if n.I then n.I.dead = true n.I.o:Destroy() rawset(n, "I", nil) end
  local function down(q) if q.tag then rawset(q, "I", nil) if q._before then rawset(q._before, "I", nil) end if q._after then rawset(q._after, "I", nil) end for _, c in q.nodes do down(c) end end end
  down(n)
end
local grads = {}
local function gradient(v) -- linear-gradient(…) -> colours, how opaque, turned how far
  local g = grads[v] if g then return g end
  local body = string.match(v, "linear%-gradient(%b())") if not body then return nil end
  body = string.sub(body, 2, -2) local l, d, w = {}, 0, "" for c in string.gmatch(body, ".") do if c == "(" then d += 1 elseif c == ")" then d -= 1 end if c == "," and d == 0 then table.insert(l, w) w = "" else w ..= c end end table.insert(l, w)
  local turn = 90 local a = string.match(l[1], "^%s*([%-%d.]+)deg") if a then turn = tonumber(a) - 90 table.remove(l, 1) end
  local stops = {} for i, q in l do local c, p = string.match(q, "^%s*(.-)%s+([%d.]+)%%") c = c or string.match(q, "^%s*(.-)%s*$") table.insert(stops, { if p then tonumber(p) / 100 else (i - 1) / max(1, #l - 1), c }) end
  if stops[1][1] > 0 then table.insert(stops, 1, { 0, stops[1][2] }) end if stops[#stops][1] < 1 then table.insert(stops, { 1, stops[#stops][2] }) end
  local C, T = {}, {} local at = -1 for _, q in stops do local t = max(q[1], at + 0.001) if at < 0 then t = 0 end at = t t = min(1, t) local c, o = colour(q[2]) table.insert(C, X.ColorSequenceKeypoint.new(t, c)) table.insert(T, { t, o }) end
  g = { X.ColorSequence.new(C), T, turn } grads[v] = g return g
end
local function flat(v) -- a background that is no plain colour, as near as one colour comes
  if string.find(v, "gradient", 1, true) then local sum, n, r, g, b = 0, 0, 0, 0, 0 for q in string.gmatch(v, "#%x+") do local c = colour(q) r += c.R g += c.G b += c.B n += 1 sum += 1 end for q in string.gmatch(v, "rgba%b()") do local c, a = colour(q) r += c.R g += c.G b += c.B n += 1 sum += a end if n == 0 then return Color3.new(0, 0, 0), 0 end return Color3.new(r / n, g / n, b / n), sum / n end
  return colour(v)
end
local hexes = {}
local function hex(c) local h = hexes[c] if not h then local q = colour(c) h = string.format("#%02x%02x%02x", floor(q.R * 255 + 0.5), floor(q.G * 255 + 0.5), floor(q.B * 255 + 0.5)) hexes[c] = h end return h end
local ESC = { ["&"] = "&amp;", ["<"] = "&lt;", [">"] = "&gt;", ['"'] = "&quot;", ["'"] = "&apos;" }
local function escape(t) return (string.gsub(t, "[&<>\"']", ESC)) end
local function size(fs) return max(1, min(100, floor(fs * sign.em + 0.5))) end
local shadows = {}
local function shadow(s) -- text-shadow and -webkit-text-stroke -> an outline: how thick, its colour, how clear
  local k = (s.shadow or "") .. "|" .. (s.stroke or "") local r = shadows[k] if r then return r end
  r = { 0, Color3.new(0, 0, 0), 0 }
  if s.stroke then local w, c = string.match(s.stroke, "^([%d.]+)px%s+(.+)$") if w then r = { tonumber(w), colour(c), 0 } end
    local x, y, d = string.match(s.shadow or "", "^([%d.]+)px%s+([%d.]+)px%s+0%s+(#%x+)$") if x then r[4] = { tonumber(x), tonumber(y), colour(d) } end -- (a second copy of the words, behind and beside them)
  elseif s.shadow and s.shadow ~= "none" then
    local a = string.match(s.shadow, "^%-([%d.]+)px") if a then r = { tonumber(a), Color3.new(0, 0, 0), 0 } else local c, o = colour(string.match(s.shadow, "(#%x+)%s*$") or "#000") r = { 1, c, if o > 0 then 0.5 else 1 } end
  end
  shadows[k] = r return r
end
local function single(p) if p.one then for _, b in p.one do b.o:Destroy() end p.one = nil p.text = nil end end
-- a run of words -> labels, one for the whole of it (its lines broken here, not by Roblox)
local function words_(it, I, to, dx, dy, op, zi)
  local res = lines(it, it.w) local s = it.s
  local p = I if not p then p = { o = make("TextLabel", to), c = {} } p.o.RichText = true p.o.TextWrapped = false end
  local o = p.o
  if p.res ~= res or p.s ~= s then
    local list, big = {}, 0
    for i, l in res.lines do
      local parts = {}
      for _, q in l[1] do
        if q.t then
          local t = q.t if q.s.upper then t = string.upper(t) end t = escape(t) local qs = q.s
          if qs ~= s then
            local a = "" if qs.color ~= s.color then a ..= ` color="{hex(qs.color)}"` end if abs(qs.fs - s.fs) > 0.3 then a ..= ` size="{size(qs.fs)}"` end if qs.bold ~= s.bold then a ..= ` weight="{if qs.bold then "bold" else "medium"}"` end
            if qs.op < 1 then a ..= ` transparency="{string.format("%.2f", 1 - qs.op * op)}"` end
            if a ~= "" then t = `<font{a}>{t}</font>` end if qs.italic and not s.italic then t = `<i>{t}</i>` end
            if q.box and qs.bg then t = `<mark color="{hex(qs.bg)}" transparency="0">{t}</mark>` end
          end
          table.insert(parts, t) big = max(big, qs.fs)
        elseif q.node then big = max(big, s.fs) end
      end
      list[i] = table.concat(parts)
    end
    p.o.Text = table.concat(list, "\n") p.res = res p.s = s p.big = big
    local c, a = colour(s.color) p.alpha = a set(o, p, "TextColor3", c) set(o, p, "TextSize", size(s.fs)) set(o, p, "FontFace", sign.font(s.bold, not s.head, s.italic))
    set(o, p, "LineHeight", max(1, min(3, res.h / #res.lines / max(1, size(p.big or s.fs)))))
    set(o, p, "TextXAlignment", if s.align == "center" then Enum.TextXAlignment.Center elseif s.align == "right" then Enum.TextXAlignment.Right else Enum.TextXAlignment.Left)
    if s.ellipsis then set(o, p, "TextTruncate", Enum.TextTruncate.AtEnd) end
    local sh = shadow(s) if sh[1] > 0 then local k = piece(p, "stroke", "UIStroke", o) set(k.o, k, "Thickness", sh[1]) set(k.o, k, "Color", sh[2]) else drop(p, "stroke") end
    if sh[4] then
      local k = p.back if not k then k = { o = make("TextLabel", to), c = {} } p.back = k k.o.TextWrapped = false k.st = Instance.new("UIStroke") k.st.Parent = k.o end
      k.o.Text = table.concat(list, "\n") for _, v in { "TextSize", "FontFace", "LineHeight", "TextXAlignment" } do set(k.o, k, v, p.c[v]) end set(k.o, k, "TextColor3", sh[4][3]) k.st.Color = sh[4][3] k.st.Thickness = sh[1]
    elseif p.back then p.back.o:Destroy() p.back = nil end
  end
  set(o, p, "TextTransparency", 1 - p.alpha * op) if p.stroke then set(p.stroke.o, p.stroke, "Transparency", 1 - (1 - shadow(s)[3]) * op) end
  local first = it.first or 0 -- (room for what stands in the line before the words, such as a box to tick)
  -- the label is as wide as the words' room, and lines may stick out a little
  local w, x = it.w, it.x if s.align == "left" or s.align == nil then w += 12 elseif s.align == "center" then x -= 6 w += 12 else x -= 12 w += 12 end
  if s.ellipsis then w = it.w x = it.x end
  for _, l in res.lines do local q = l[1][1] if q and q.node then first = q.w break end end
  set(o, p, "Position", UDim2.fromOffset(x + dx + first, it.y + dy)) set(o, p, "Size", UDim2.fromOffset(w - first, res.h)) set(o, p, "ZIndex", zi)
  local apiece = s.ls and #res.lines == 1 and #res.lines[1][1] == 1 and res.lines[1][1][1].t
  if not apiece then single(p)
  else -- (Roblox has no room between letters: they stand there one by one)
    local l, t = res.lines[1], apiece
    if (p.text ~= t or p.at ~= x + dx or p.up ~= it.y + dy or p.of ~= p.res) then
      p.text = t p.at = x + dx p.up = it.y + dy p.of = p.res p.one = p.one or {}
      local L, at = {}, 0 for _, c in utf8.codes(if s.upper then string.upper(t) else t) do if apart(c) or #L == 0 then table.insert(L, { utf8.char(c), adv(c, s.bold) * s.fs }) else local k = L[#L] k[1] ..= utf8.char(c) k[2] += adv(c, s.bold) * s.fs end end
      local start = it.x + dx + (if s.align == "center" then (it.w - l[2]) / 2 + s.ls / 2 elseif s.align == "right" then it.w - l[2] + s.ls else 0)
      for i, k in L do
        local b = p.one[i] if not b then b = { o = make("TextLabel", to), c = {} } p.one[i] = b b.o.TextWrapped = false end
        for _, v in { "TextSize", "FontFace", "TextColor3" } do set(b.o, b, v, p.c[v]) end set(b.o, b, "TextXAlignment", Enum.TextXAlignment.Left)
        if p.stroke then local st = piece(b, "stroke", "UIStroke", b.o) set(st.o, st, "Thickness", p.stroke.c.Thickness) set(st.o, st, "Color", p.stroke.c.Color) end
        set(b.o, b, "Text", k[1]) set(b.o, b, "Position", UDim2.fromOffset(start + at, it.y + dy)) set(b.o, b, "Size", UDim2.fromOffset(k[2] + 12, res.h)) set(b.o, b, "ZIndex", zi) at += k[2] + s.ls
      end
      for i = #L + 1, #p.one do p.one[i].o:Destroy() p.one[i] = nil end
    end
    for _, b in p.one do set(b.o, b, "TextTransparency", 1 - p.alpha * op) if b.stroke then set(b.stroke.o, b.stroke, "Transparency", 1 - (1 - shadow(s)[3]) * op) end end
    set(o, p, "TextTransparency", 1) if p.stroke then set(p.stroke.o, p.stroke, "Transparency", 1) end
  end
  if p.back then local k, d = p.back, shadow(s)[4] set(k.o, k, "Position", UDim2.fromOffset(x + dx + first + d[1], it.y + dy + d[2])) set(k.o, k, "Size", p.c.Size) set(k.o, k, "ZIndex", zi - 1) set(k.o, k, "TextTransparency", 1 - op) k.st.Transparency = 1 - op end
  return p
end
E.special = {} -- what else can draw itself: canvas (map.luau), svg, img
-- the only picture there is: the game's logo, as rectangles and the lines round them (tools/logo.mjs). Its shadow, its shape in white, the ink on it
do
  local head, whole, ink, round1, round2 = string.match(M["game/logo"].text, "^(.-)|(.-)|(.-)|(.-)|(.-)$") local lw, lh, rim = string.match(head, "(%S+) (%S+) (%S+)")
  E.logo = { w = tonumber(lw), h = tonumber(lh), rim = tonumber(rim), list = {}, lines = {} }
  for i, s in { whole, whole, ink } do for x, y, w, h in string.gmatch(s, "(%d+) (%d+) (%d+) (%d+)") do table.insert(E.logo.list, { i, tonumber(x), tonumber(y), tonumber(w), tonumber(h) }) end end
  for i, s in { round1, round1, round2 } do for l in string.gmatch(s, "[^;]+") do local q = { i } for v in string.gmatch(l, "%d+") do table.insert(q, tonumber(v) / 10) end table.insert(E.logo.lines, q) end end
end
local INKS = { "#000000", "#ffffff", "#000000" }
local Point = X.Path2DControlPoint
-- a line round a shape of the logo; in several pieces when it has more corners than Roblox takes at once
local function trace(q, o, to)
  local W_, H_, d = E.logo.w, E.logo.h, if q[1] == 1 then 1 else 0 local n, most, i = (#q - 1) / 2, 50, 0
  while i < n do
    local p = Instance.new("Path2D") if i == 0 then local ok, m = pcall(function() return p:GetMaxControlPoints() end) if ok and type(m) == "number" and m > 3 then most = m end end
    local k, l = math.min(n - i, most - 1), {} for j = i, i + k do local a = j % n table.insert(l, Point.new(UDim2.fromScale((q[2 + a * 2] + d * 5) / W_, (q[3 + a * 2] + d * 6.6) / H_))) end
    p.Color3 = (colour(INKS[q[1]])) p.ZIndex = q[1] p:SetControlPoints(l) p.Parent = o table.insert(to, p) i += k
  end
end
E.special.img = function(n, o, w, h, op, I)
  local P = I.logo
  if not P then
    P = {} I.logo = P local W_, H_ = E.logo.w, E.logo.h I.rims = {}
    -- (each a little too large, down and to the right, so that nothing shows between two that touch)
    for k, q in E.logo.list do
      local f = Instance.new("Frame") f.BorderSizePixel = 0 f.BackgroundColor3 = (colour(INKS[q[1]])) f.ZIndex = q[1]
      local d = if q[1] == 1 then 1 else 0 f.Position = UDim2.fromScale((q[2] + d * 5) / W_, (q[3] + d * 6.6) / H_) f.Size = UDim2.fromScale((q[4] + 0.4) / W_, (q[5] + 0.4) / H_) f.Parent = o P[k] = f
    end
    if Point then pcall(function() for _, q in E.logo.lines do trace(q, o, I.rims) end end) end -- (an old Roblox has no lines: the logo is a hair thinner then)
  end
  if I.logoOp ~= op then I.logoOp = op for k, f in P do f.BackgroundTransparency = 1 - op end for _, l in I.rims do l.Visible = op > 0.4 end end
  if I.logoW ~= w then I.logoW = w for _, l in I.rims do l.Thickness = math.max(1, E.logo.rim * w / E.logo.w) end end
end
local paint
-- the frame of one element. up: { o = where it goes, dx, dy }, op: how opaque all of it is
function paint(n, to, dx, dy, op, zi, now, moved)
  local s, L = n.s, n.L
  local I = n.I
  if I and I.to ~= to then -- (it is in something else now; its frame went away with what it was in, or comes along)
    local u = I while u and not u.dead do u = u.up end
    if u then I = nil rawset(n, "I", nil) else I.to = to I.up = owner[to] I.o.Parent = to end
  end
  if s.display == "none" or not L or not L.w then if I then set(I.o, I, "Visible", false) end moving[n] = nil return end
  local fresh = not I
  if fresh then
    local class = if n.attrs and n.attrs.type == "text" then "TextBox" elseif s.scroll then "ScrollingFrame" else "Frame"
    I = { o = make(class, to), c = {}, t = {}, kids = {}, to = to, up = owner[to] } n.I = I owner[I.o] = I I.o.Name = if n.attrs.id then n.attrs.id else n.tag
    if class == "ScrollingFrame" then I.o.ScrollBarThickness = 4 I.o.ScrollingDirection = Enum.ScrollingDirection.Y I.o.ElasticBehavior = Enum.ElasticBehavior.WhenScrollable
    elseif class == "TextBox" then local o = I.o o.ClearTextOnFocus = false o.PlaceholderText = n.attrs.placeholder or "" o.Text = n.value o.TextXAlignment = Enum.TextXAlignment.Left if W.P.typed then W.P.typed(o, n) end end
  end
  local o = I.o
  set(o, I, "Visible", not s.hide)
  local fop, still, tx, ty, sc, rot = fx(n, s, now)
  if still then moving[n] = nil else moving[n] = true end
  local all = op * fop
  local w, h, x, y = L.w, L.h, L.x + dx, L.y + dy
  -- (a change of a bar's length takes a moment)
  if s.trans and string.find(s.trans, "width", 1, true) then local f = n.wide if not f then f = { v = w } n.wide = f end if abs(f.v - w) > 0.5 and now - (f.t or 0) < 400 then f.v += (w - f.v) * min(1, (now - f.t) / 70) moving[n] = true w = f.v else f.v = w end f.t = now end
  local b = if s.bt > 0 and s.bt == s.bl and s.bt == s.bb and s.bt == s.br then s.bt else 0
  local tail = s.bt > 0 and s.bb == 0 and s.bl > 0 and w <= s.bl + s.br + 0.5 and s.bcl ~= s.bct -- (a triangle, made of borders only)
  local ox, oy = 0.5, 0.5 if s.origin == "50% 100%" then oy = 1 elseif s.origin == "0 50%" then ox = 0 end
  local fw, fh = max(0, w - 2 * b), max(0, h - 2 * b)
  if tail then -- (bars, each shorter than the one above: a square turned by 45 degrees showed unturned on a phone)
    local W, H, c = floor(s.bl * 2 + 0.5), max(1, floor(s.bt + 0.5)), (colour(s.bct)) set(o, I, "BackgroundTransparency", 1) set(o, I, "Position", UDim2.fromOffset(floor(x + 0.5), floor(y + 0.5) - 2)) set(o, I, "Size", UDim2.fromOffset(W, H)) set(o, I, "ZIndex", zi)
    for k = 0, H - 1 do local r = piece(I, "row" .. k, "Frame", o) local w1 = max(1, W * (1 - (k + 0.5) / H)) set(r.o, r, "Position", UDim2.fromOffset((W - w1) / 2, k)) set(r.o, r, "Size", UDim2.fromOffset(w1, 1.6)) set(r.o, r, "BackgroundColor3", c) set(r.o, r, "BackgroundTransparency", 1 - all) end
    return
  end
  if tx ~= 0 or ty ~= 0 or sc ~= 1 or rot ~= 0 or I.turned then
    I.turned = true
    set(o, I, "AnchorPoint", Vector2.new(ox, oy)) set(o, I, "Position", UDim2.fromOffset(floor((x + w * ox + tx) * 4 + 0.5) / 4, floor((y + h * oy + ty) * 4 + 0.5) / 4)) set(o, I, "Rotation", rot)
    if sc ~= 1 or I.scale then local k = piece(I, "scale", "UIScale", o) set(k.o, k, "Scale", max(0.001, floor(sc * 100 + 0.5) / 100)) end
  else set(o, I, "Position", UDim2.fromOffset(x + b, y + b)) end
  I.tx = tx I.ty = ty I.sc = sc I.b = b
  set(o, I, "Size", UDim2.fromOffset(fw, fh)) set(o, I, "ZIndex", zi)
  if not fresh and not moved and I.at == n.lay and I.ver == L.ver and I.all == all then return end
  local again = I.s ~= s or I.all ~= all or I.ver ~= L.ver
  if again then
    set(o, I, "ClipsDescendants", s.clip)
    -- what is behind it
    local g = s.bg and gradient(s.bg)
    if g and not string.find(s.bg, "radial", 1, true) then
      set(o, I, "BackgroundColor3", Color3.new(1, 1, 1)) set(o, I, "BackgroundTransparency", 0) local k = piece(I, "grad", "UIGradient", o) set(k.o, k, "Color", g[1]) set(k.o, k, "Rotation", g[3])
      local T = {} for _, q in g[2] do table.insert(T, X.NumberSequenceKeypoint.new(q[1], 1 - q[2] * all)) end T[1] = X.NumberSequenceKeypoint.new(0, T[1].Value) T[#T] = X.NumberSequenceKeypoint.new(1, T[#T].Value) k.o.Transparency = X.NumberSequence.new(T)
    elseif s.bg then local c, a = flat(s.bg) if I.grad then drop(I, "grad") end if string.find(s.bg, "radial", 1, true) and n.classList and n.classList.s.stink then E.edges(I, o, c, all * 0.5, fw, fh) a = 0 end set(o, I, "BackgroundColor3", c) set(o, I, "BackgroundTransparency", 1 - a * all)
    else if I.grad then drop(I, "grad") end set(o, I, "BackgroundTransparency", 1) end
    if s.box and string.find(s.box, "^inset") then E.edges(I, o, (colour(string.match(s.box, "rgba%b()") or "#f00")), all * 0.75, fw, fh) end
    if s.round then local k = piece(I, "corner", "UICorner", o) local v = if string.find(s.round, "%%") then UDim.new(0.5, 0) else UDim.new(0, max(0, px(s.round, s.fs, 0) - b)) if k.r ~= v then k.r = v k.o.CornerRadius = v end elseif I.corner then drop(I, "corner") end
    -- round it: its border, or a line outside
    local line, lc = b, s.bct
    if s.outline then local a, c = string.match(s.outline, "^([%d.]+)px solid (.+)$") if a then line = tonumber(a) lc = c end
    elseif line == 0 and s.box then local a, c = string.match(s.box, "0 0 0 ([%d.]+)px ([^,]+%b())") if not a then a, c = string.match(s.box, "0 0 0 ([%d.]+)px (#%x+)") end if a then line = tonumber(a) lc = c end end
    if line > 0 then local k = piece(I, "line", "UIStroke", o) local c, a = colour(lc or "#000") set(k.o, k, "Thickness", line) set(k.o, k, "Color", c) set(k.o, k, "Transparency", 1 - a * all) if not k.mode then k.mode = true k.o.ApplyStrokeMode = Enum.ApplyStrokeMode.Border end elseif I.line then drop(I, "line") end
    if b == 0 then
      local function edge(key, bw, c, ex, ey, ew, eh) if bw > 0 and c then local k = piece(I, key, "Frame", o) local q, a = colour(c) set(k.o, k, "BackgroundColor3", q) set(k.o, k, "BackgroundTransparency", 1 - a * all) set(k.o, k, "Position", UDim2.fromOffset(ex, ey)) set(k.o, k, "Size", UDim2.fromOffset(ew, eh)) elseif I[key] then drop(I, key) end end
      edge("eT", s.bt, s.bct, 0, 0, w, s.bt) edge("eB", s.bb, s.bcb, 0, h - s.bb, w, s.bb) edge("eL", s.bl, s.bcl, 0, 0, s.bl, h) edge("eR", s.br, s.bcr, w - s.br, 0, s.br, h)
    end
  end
  if s.scroll then local cs = UDim2.fromOffset(0, floor(L.full - s.bt - s.bb)) set(o, I, "CanvasSize", cs) end
  if n.tag == "input" then E.input(n, I, s, fw, fh, all)
  elseif E.special[n.tag] then E.special[n.tag](n, o, fw, fh, all, I) end
  -- what is in it
  local list = items(n) local seen, z = {}, 1
  local function kid(k, zz) seen[k] = true local a = I.kids[k] if k.parentNode ~= n and not k.pseudo then paint(k, o, -b, -b, all, zz, now, again) else paint(k, o, -b, -b, all, zz, now, again) end I.kids[k] = true return a end
  local nt = 0
  for _, k in ipairs(list) do
    z += 1
    if k.run then
      local has = false for _, q in k.run do if q.t then has = true elseif q.node then kid(q.node, z) end end
      if has then nt += 1 I.t[nt] = words_(k, I.t[nt], o, -b, -b, all, z) end
    else kid(k, z + (if k.s.pos ~= "static" then 1000 else 0) + k.s.z * 10000) end
  end
  for _, a in list.abs do z += 1 kid(a[1], z + 1000 + a[1].s.z * 10000) end
  for i = #I.t, nt + 1, -1 do I.t[i].o:Destroy() if I.t[i].back then I.t[i].back.o:Destroy() end single(I.t[i]) I.t[i] = nil end
  for k in I.kids do if not seen[k] then I.kids[k] = nil if k.parentNode == nil or not k.isConnected then gone(k) elseif k.I then set(k.I.o, k.I, "Visible", false) end end end
  I.s = s I.all = all I.ver = L.ver I.at = n.lay
end
-- a colour that comes in from the edges of the screen
function E.edges(I, o, c, a, w, h)
  for i, turn in { 0, 90 } do
    local k = piece(I, "side" .. i, "Frame", o) set(k.o, k, "Size", UDim2.fromOffset(w, h)) set(k.o, k, "BackgroundColor3", c) set(k.o, k, "BackgroundTransparency", 0)
    local g = piece(k, "g", "UIGradient", k.o) set(g.o, g, "Rotation", turn)
    if g.a ~= a then g.a = a local N = X.NumberSequenceKeypoint.new g.o.Transparency = X.NumberSequence.new({ N(0, 1 - a * 0.8), N(0.22, 1), N(0.78, 1), N(1, 1 - a * 0.8) }) end
  end
end
-- something to slide, to tick or to write in
function E.input(n, I, s, w, h, op)
  local kind = n.attrs.type
  if kind == "range" then
    local lo, hi = tonumber(n.attrs.min) or 0, tonumber(n.attrs.max) or 100 local k = math.clamp(((tonumber(n.value) or lo) - lo) / (hi - lo), 0, 1)
    local a = piece(I, "rail", "Frame", I.o) set(a.o, a, "BackgroundTransparency", 0.6) set(a.o, a, "BackgroundColor3", Color3.new(1, 1, 1)) set(a.o, a, "Position", UDim2.fromOffset(0, h / 2 - 3)) set(a.o, a, "Size", UDim2.fromOffset(w, 6))
    local b = piece(I, "done", "Frame", I.o) set(b.o, b, "BackgroundTransparency", 0) set(b.o, b, "BackgroundColor3", (colour("#ffd21f"))) set(b.o, b, "Position", UDim2.fromOffset(0, h / 2 - 3)) set(b.o, b, "Size", UDim2.fromOffset(w * k, 6)) set(b.o, b, "ZIndex", 2)
    local c = piece(I, "knob", "Frame", I.o) set(c.o, c, "BackgroundTransparency", 0) set(c.o, c, "BackgroundColor3", Color3.new(1, 1, 1)) set(c.o, c, "Position", UDim2.fromOffset((w - 18) * k, h / 2 - 9)) set(c.o, c, "Size", UDim2.fromOffset(18, 18)) set(c.o, c, "ZIndex", 3)
    if not c.r then c.r = true local r = make("UICorner", c.o) r.CornerRadius = UDim.new(0.5, 0) end
  elseif kind == "checkbox" then
    set(I.o, I, "BackgroundColor3", if n.checked then (colour("#ffd21f")) else Color3.new(1, 1, 1)) set(I.o, I, "BackgroundTransparency", if n.checked then 0 else 0.75)
    local t = piece(I, "tick", "TextLabel", I.o) set(t.o, t, "Size", UDim2.fromOffset(w, h)) set(t.o, t, "Text", if n.checked then "✓" else "") set(t.o, t, "TextSize", 18) set(t.o, t, "TextColor3", Color3.new(0, 0, 0))
  elseif kind == "text" then
    set(I.o, I, "TextColor3", (colour(s.color))) set(I.o, I, "TextSize", size(s.fs)) set(I.o, I, "FontFace", sign.font(false, true)) set(I.o, I, "PlaceholderColor3", (colour("#aab4cc")))
    if not I.pad then I.pad = { o = make("UIScale", nil) } local p = Instance.new("UIPadding") p.PaddingLeft = UDim.new(0, 8) p.Parent = I.o end
  end
end

-- ------------------------------------------------------ pictures (svg) --
-- "M14 31c0-3 2-5 5-5…" -> its corners, one list for each part
local paths = {}
local function corners(d)
  local l = paths[d] if l then return l end
  l = {} local cur local x, y, sx, sy, cx, cy = 0, 0, 0, 0, 0, 0
  local i = 1 local cmd
  local function num() local _, b, v = string.find(d, "^[%s,]*([%+%-]?%d*%.?%d+)", i) if not b then return nil end i = b + 1 return tonumber(v) end
  local function to(a, b) x = a y = b table.insert(cur, { a, b }) end
  local function curve(a1, b1, a2, b2, a, b) local px0, py0 = x, y for k = 1, 6 do local t = k / 6 local u = 1 - t to(u ^ 3 * px0 + 3 * u * u * t * a1 + 3 * u * t * t * a2 + t ^ 3 * a, u ^ 3 * py0 + 3 * u * u * t * b1 + 3 * u * t * t * b2 + t ^ 3 * b) end end
  while i <= #d do
    local _, b, c = string.find(d, "^[%s,]*(%a)", i) if b then cmd = c i = b + 1 elseif string.find(d, "^[%s,]*$", i) then break end
    local rel = cmd == string.lower(cmd) local C = string.upper(cmd) local bx, by = if rel then x else 0, if rel then y else 0
    if C == "Z" then if cur and #cur > 0 then table.insert(cur, { sx, sy }) cur.shut = true end x = sx y = sy cmd = "M"
    elseif C == "M" then local a, q = num(), num() if not a then break end cur = {} table.insert(l, cur) to(bx + a, by + q) sx = x sy = y cmd = if rel then "l" else "L"
    elseif C == "L" then local a, q = num(), num() if not a then break end to(bx + a, by + q)
    elseif C == "H" then local a = num() if not a then break end to(bx + a, y) elseif C == "V" then local a = num() if not a then break end to(x, by + a)
    elseif C == "C" then local a1, b1, a2, b2, a, q = num(), num(), num(), num(), num(), num() if not q then break end cx = bx + a2 cy = by + b2 curve(bx + a1, by + b1, cx, cy, bx + a, by + q) continue
    elseif C == "S" then local a2, b2, a, q = num(), num(), num(), num() if not q then break end local r1, r2 = 2 * x - cx, 2 * y - cy cx = bx + a2 cy = by + b2 curve(r1, r2, cx, cy, bx + a, by + q) continue
    elseif C == "Q" then local a1, b1, a, q = num(), num(), num(), num() if not q then break end curve(x + (bx + a1 - x) * 2 / 3, y + (by + b1 - y) * 2 / 3, bx + a + (bx + a1 - bx - a) * 2 / 3, by + q + (by + b1 - by - q) * 2 / 3, bx + a, by + q)
    elseif C == "A" then
      local r, _, _, large, sweep, a, q = num(), num(), num(), num(), num(), num(), num() if not q then break end local ex, ey = bx + a, by + q
      local mx, my, dx2, dy2 = (x + ex) / 2, (y + ey) / 2, ex - x, ey - y local q2 = dx2 * dx2 + dy2 * dy2 local hh = math.sqrt(max(0, r * r - q2 / 4)) / math.sqrt(q2) if (large == 1) == (sweep == 1) then hh = -hh end
      local ax, ay = mx - dy2 * hh, my + dx2 * hh local t0, t1 = math.atan2(y - ay, x - ax), math.atan2(ey - ay, ex - ax) if sweep == 1 and t1 < t0 then t1 += math.pi * 2 elseif sweep == 0 and t1 > t0 then t1 -= math.pi * 2 end
      local n = max(2, math.ceil(abs(t1 - t0) / 0.12)) for k = 1, n do local t = t0 + (t1 - t0) * k / n to(ax + math.cos(t) * r, ay + math.sin(t) * r) end
    else i += 1 end
    cx = x cy = y
  end
  paths[d] = l return l
end
E.corners = corners
local line = sign.path
-- filled, by rows: every other stretch between the edges
local function rows(to, parts, map, col, alpha, z, step)
  local P, lo, hi = {}, huge, -huge for _, l in parts do local q = {} for j, p in ipairs(l) do local a, b = map(p[1], p[2]) q[j] = { a, b } lo = min(lo, b) hi = max(hi, b) end table.insert(P, q) end
  lo = math.floor(lo + 0.5) local h = step local n = max(1, math.ceil((hi - lo) / h - 0.25)) -- (whole pixels, so that no line of the background shows between two rows, and none lies on another)
  for i = 0, n - 1 do
    local y, xs = lo + (i + 0.5) * h, {}
    for _, q in P do for j = 1, #q do local a, b = q[j], q[j % #q + 1] if (a[2] > y) ~= (b[2] > y) then table.insert(xs, a[1] + (b[1] - a[1]) * (y - a[2]) / (b[2] - a[2])) end end end
    table.sort(xs) for j = 1, #xs - 1, 2 do local x0, x1 = math.floor(xs[j] + 0.5), math.floor(xs[j + 1] + 0.5) if x1 > x0 then sign.frame(to, x0, lo + i * h, x1 - x0, h, col, alpha, nil, z) end end
  end
end
E.special.svg = function(n, o, w, h, op, I)
  -- (only the inside knows when it changed: a class on one of its parts)
  -- (how clear it is goes into each of its pieces: drawn again when that changes; a large one, the wheel, not at each step of it)
  if I.svgAt == n.lay and I.svgW == w then local was = I.svgOp if was == op or (abs(was - op) < 0.35 and op < 0.99 and #o:GetChildren() > 150) then return end end I.svgAt = n.lay I.svgW = w I.svgOp = op
  for _, c in o:GetChildren() do if c.ClassName ~= "UIScale" then c:Destroy() end end
  local z = 1
  local function draw(q, map, k)
    if q.text or not q.s or q.s.display == "none" then return end
    local s, a = q.s, q.attrs local alpha = op * s.op z += 1
    if q ~= n and q.tag == "svg" then
      local x, y, qw = tonumber(a.x) or 0, tonumber(a.y) or 0, tonumber(a.width) or 64 local vb = {} for v in string.gmatch(a.viewBox or "0 0 64 64", "[%-%d.]+") do table.insert(vb, tonumber(v)) end
      local r = qw / vb[3] local m = map map = function(px1, py1) return m(x + (px1 - vb[1]) * r, y + (py1 - vb[2]) * r) end k *= r
    elseif q.tag == "g" and a.transform then local t, cx, cy = string.match(a.transform, "rotate%(([%-%d.]+)%s+([%-%d.]+)%s+([%-%d.]+)%)") if t then t = math.rad(tonumber(t)) cx = tonumber(cx) cy = tonumber(cy) local m, c, sn = map, math.cos(t), math.sin(t) map = function(px1, py1) local dx, dy = px1 - cx, py1 - cy return m(cx + dx * c - dy * sn, cy + dx * sn + dy * c) end end end
    local shape
    if q.tag == "path" then shape = corners(a.d) elseif q.tag == "circle" then shape = M["lib/icons"].ring(tonumber(a.cx) or 0, tonumber(a.cy) or 0, tonumber(a.r) or 1) elseif q.tag == "rect" then local x, y, qw, qh = tonumber(a.x) or 0, tonumber(a.y) or 0, tonumber(a.width), tonumber(a.height) shape = { { { x, y }, { x + qw, y }, { x + qw, y + qh }, { x, y + qh }, { x, y } } } end
    if shape then
      -- (an icon's own parts are filled like the svg they are in)
      local f = s.fill or q.fillOf if not f then local p = q.parentNode while p and p ~= n.parentNode do if p.s and p.s.fill then f = p.s.fill break end p = p.parentNode end end f = f or "#ffffff"
      if f ~= "none" then rows(o, shape, map, f, alpha, z, 1) local _, fa = colour(f)
        if Point and fa * alpha > 0.96 and not (s.stk and s.stk ~= "none") then for _, l in shape do
          local P, level = {}, true for i, p in ipairs(l) do local x, y = map(p[1], p[2]) P[i] = { x, y } if i > 1 and abs(x - P[i - 1][1]) > 0.3 and abs(y - P[i - 1][2]) > 0.3 then level = false end end
          if not level then line(o, P, true, w, h, 1, f, alpha, z) end -- (its edges, over the steps of the rows)
        end end
      end
      if s.stk and s.stk ~= "none" then local lw = max(1, (s.sw or 1) * k) for _, l in shape do local P = {} for i, p in ipairs(l) do local x, y = map(p[1], p[2]) P[i] = { x, y } end line(o, P, false, w, h, lw, s.stk, alpha, z + 1) end z += 1 end
    elseif q.tag == "text" then
      local x, y = map(tonumber(a.x), tonumber(a.y)) local t = q.textContent sign.text(o, x, y, t, s.fs * k, s.bold, "center", "alphabetic", s.fill or "#fff", width(t, s.bold) * s.fs * k, 0, alpha, z)
    end
    for _, c in q.nodes do draw(c, map, k) end
  end
  local vb = {} for v in string.gmatch(n.attrs.viewBox or "0 0 100 100", "[%-%d.]+") do table.insert(vb, tonumber(v)) end
  local r = w / vb[3] draw(n, function(x, y) return (x - vb[1]) * r, (y - vb[2]) * r end, r)
end

-- ----------------------------------------------------------- the whole --
local laid, screen = -1, nil
local body = { s = TOP, S = nil }
local bodyIs
-- styles and places, if anything changed since
local function arrange()
  if dom.serial == laid then return end
  local root = dom.root
  local is = dom.body.className local force = false
  if is ~= bodyIs then bodyIs = is force = true body = { s = TOP } end
  if VW ~= W.innerWidth or VH ~= W.innerHeight then VW = W.innerWidth VH = W.innerHeight epoch += 1 force = true body = { s = TOP } end
  style(root, body, force) laid = dom.serial
  local L = root.L if not L then L = { x = 0, y = 0 } root.L = L end
  place(root, VW, VH, 0, huge)
end
E.arrange = arrange
-- where it is on the screen, moved and scaled as it is
local ZERO = { x = 0, y = 0, w = 0, h = 0 }
dom.boxOf = function(n, real)
  arrange()
  local L = n.L if not L or not L.w or not n.isConnected then return ZERO end
  if not real then local q = n while q and q ~= dom.body do if q.s and q.s.display == "none" then return ZERO end q = q.parentNode end return { x = L.x, y = L.y, w = L.w, h = L.h } end
  local x, y, w, h = 0, 0, L.w, L.h
  local q = n
  while q and q ~= dom.body do
    local s, l = q.s, q.L if not s or not l or not l.x or s.display == "none" then return ZERO end
    if s.tf then local tx, ty, sc = transform(s.tf, l.w, l.h, s.fs) local ox, oy = 0.5, 0.5 if s.origin == "50% 100%" then oy = 1 elseif s.origin == "0 50%" then ox = 0 end x = l.w * ox + (x - l.w * ox) * sc + tx y = l.h * oy + (y - l.h * oy) * sc + ty w *= sc h *= sc end
    x += l.x y += l.y
    local p = q.parentNode if p and p.I and p.s and p.s.scroll then y -= E.scrolled(p) end
    q = p
  end
  return { x = x, y = y, w = w, h = h }
end
function E.scrolled(n) return if n.I and n.s.scroll then n.I.o.CanvasPosition.Y else 0 end
dom.scrollOf = E.scrolled dom.setScroll = function(n, v) if n.I and n.s and n.s.scroll then n.I.o.CanvasPosition = Vector2.new(0, v) end end
-- what lies at this place of the screen (the page's own order: what is painted later is on top)
function E.at(x, y)
  arrange()
  local function look(n, px1, py1)
    local s, L = n.s, n.L if not s or s.display == "none" or s.hide or not L or not L.w then return nil end
    if s.tf then local tx, ty, sc = transform(s.tf, L.w, L.h, s.fs) local ox, oy = 0.5, 0.5 if s.origin == "50% 100%" then oy = 1 elseif s.origin == "0 50%" then ox = 0 end px1 = (px1 - L.x - tx - L.w * ox) / max(0.01, sc) + L.w * ox py1 = (py1 - L.y - ty - L.h * oy) / max(0.01, sc) + L.h * oy else px1 -= L.x py1 -= L.y end
    local inside = px1 >= 0 and py1 >= 0 and px1 < L.w and py1 < L.h
    if s.clip and not inside then return nil end
    local list = items(n) local up = E.scrolled(n) local kids = {}
    for i, k in ipairs(list) do if k.run then for _, q in k.run do if q.node then table.insert(kids, { q.node, i }) end end else table.insert(kids, { k, i + (if k.s.pos ~= "static" then 1000 else 0) + k.s.z * 10000 }) end end
    for i, a in list.abs do table.insert(kids, { a[1], 1000 + #list + i + a[1].s.z * 10000 }) end
    table.sort(kids, function(a, b) return a[2] > b[2] end)
    for _, k in kids do if not k[1].pseudo then local hit = look(k[1], px1, py1 + up) if hit then return hit end end end
    if inside and s.pe ~= "none" then
      -- (words with a click of their own inside a line, such as a link, are not told apart)
      return n
    end
    return nil
  end
  return look(dom.root, x, y)
end
-- a scrolled list: to where the game puts it
local function scrolls()
  local t = dom.scrollTo if t then dom.scrollTo = nil
    local p = t.parentNode while p and not (p.s and p.s.scroll) do p = p.parentNode end
    if p and p.I and t.L then local y, q = 0, t while q ~= p do y += q.L.y q = q.parentNode end local at, h = p.I.o.CanvasPosition.Y, p.L.h if y < at then p.I.o.CanvasPosition = Vector2.new(0, y) elseif y + t.L.h > at + h then p.I.o.CanvasPosition = Vector2.new(0, y + t.L.h - h) end end
  end
end
local lastSerial = -1
-- once a frame: `to` is the ScreenGui
function E.draw(to, now)
  arrange()
  if dom.serial ~= lastSerial then
    lastSerial = dom.serial paint(dom.root, to, 0, 0, 1, 1, now, false) scrolls()
  elseif next(moving) then
    local l = {} for n in moving do table.insert(l, n) end
    for _, n in l do
      local I = n.I if not I or not n.isConnected then moving[n] = nil else local p = n.parentNode local pI = p and p.I local up = if pI then pI.all or 1 else 1 local b = if pI then pI.b or 0 else 0 paint(n, I.o.Parent, -b, -b, up, I.c.ZIndex, now, false) end
    end
  end
  if E.eachFrame then E.eachFrame(now) end
end
function E.safe(l, t, r, b, free) SAFE["--bar"] = (free or 66) .. "px" SAFE["--safe-l"] = l .. "px" SAFE["--safe-t"] = t .. "px" SAFE["--safe-r"] = r .. "px" SAFE["--safe-b"] = b .. "px" epoch += 1 bodyIs = nil laid = -1 end
-- the letters of the font that is really there: `measure(text, bold)` -> how wide 100 px of Roblox's text size makes it
-- ahead(list): gets all of it at once first, { { text, bold } … } (asked for one after the other each takes a frame: that was most of the wait at the start)
function E.learn(measure, ahead)
  local REF, web = "กินข้าวที่โรงเรียนไม้เรียง 0123456789 abcdefg", 0
  local chars = {} for c = 32, 126 do table.insert(chars, c) end for c = 0xe01, 0xe5b do if not (c > 0xe3a and c < 0xe3f) then table.insert(chars, c) end end for _, c in { 0xb7, 0x2013, 0x2014, 0x2026, 0x25cf, 0x25bc, 0x25b6, 0x25c0, 0x2605, 0xe3f } do table.insert(chars, c) end
  if ahead then local all = { { REF, false } } for _, bold in { false, true } do table.insert(all, { "กกกก", bold }) for _, c in chars do table.insert(all, { "กก" .. utf8.char(c) .. "กก", bold }) end end ahead(all) end
  for _, c in utf8.codes(REF) do web += guess(c, false) end
  local w = measure(REF, false) if not w or w < 10 then return end
  sign.em = math.clamp(web * 100 / w, 0.8, 1.7) -- (so that a line is as long as on the web)
  for i, bold in { false, true } do
    local t = {}
    for _, c in chars do local a = measure("กก" .. utf8.char(c) .. "กก", bold) t[c] = a and max(0, a) end
    local none = measure("กกกก", bold) for c, a in t do t[c] = max(0, (a - none)) / 100 * sign.em end
    E.adv[i] = t
  end
  widths = { {}, {} } nWidths = 0 epoch += 1 bodyIs = nil laid = -1
end
end
