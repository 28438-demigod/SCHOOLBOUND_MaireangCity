--!nocheck
-- The little of a web page that the game's menus are written with: elements, classes, HTML text, events.
-- gui.luau draws it. An element knows when something about it changes (`dirty`).
return function(R, M, W)
local E = M["lib/dom"]
local T = R.T
local function trim(s) return (string.match(s, "^%s*(.-)%s*$")) end
local El, GET, SET, FN = {}, {}, {}, {}
E.El = El E.FN = FN E.changed = {}
El.__index = function(o, k) local g = GET[k] if g then return g(o) end return FN[k] end
El.__newindex = function(o, k, v) local s = SET[k] if s then s(o, v) else rawset(o, k, v) end end
local camel = {}
local function kebab(k) local c = camel[k] if not c then c = (string.gsub(k, "%u", function(u) return "-" .. string.lower(u) end)) camel[k] = c end return c end

local serial = 0
-- something about it changed: "text" its words, "style" how it looks, "tree" what is in it
local function dirty(n) serial += 1 n.stamp = serial E.serial = serial local o = n while o do rawset(o, "deep", serial) o = o.parentNode end end
E.dirty = dirty
E.serial = 0

-- style: written by name (`style.left = …`) or as text
local Style = {}
Style.__index = function(s, k) if k == "setProperty" then return Style.setProperty elseif k == "cssText" then return "" end return s._v[kebab(k)] or "" end
Style.__newindex = function(s, k, v)
  if k == "cssText" then table.clear(s._v) E.parseStyle(v, s._v) dirty(s._n) return end
  k = kebab(k) if v == "" or v == nil then v = nil else v = R.S(v) end
  if s._v[k] ~= v then s._v[k] = v dirty(s._n) if k == "animation" and v ~= "none" then s._n.born = W.now() end end
end
Style.setProperty = function(s, k, v) v = R.S(v) if s._v[k] ~= v then s._v[k] = v dirty(s._n) end end
function E.parseStyle(text, into) for name, v in string.gmatch(text, "([%w%-]+)%s*:%s*([^;]+)") do into[name] = trim(v) end return into end

local Class = {} Class.__index = Class
local function anew(n) n.born = W.now() dirty(n) end
function Class:add(...) for i = 1, select("#", ...) do local c = select(i, ...) if not self.s[c] then self.s[c] = true anew(self.n) end end end
function Class:remove(...) for i = 1, select("#", ...) do local c = select(i, ...) if self.s[c] then self.s[c] = nil anew(self.n) end end end
function Class:toggle(c, on) if on == nil then on = not self.s[c] else on = T(on) end if on then self:add(c) else self:remove(c) end return on end
function Class:contains(c) return self.s[c] == true end

local function make(tag)
  local n = { tag = tag, tagName = string.upper(tag), nodes = {}, attrs = {}, dataset = {}, on = {}, stamp = 0, deep = 0, born = W.now() }
  n.style = setmetatable({ _v = {}, _n = n }, Style) n.classList = setmetatable({ s = {}, n = n }, Class)
  setmetatable(n, El) dirty(n) return n
end
E.make = make
local function text(s) return setmetatable({ text = s, nodes = {}, on = {}, stamp = 0, deep = 0 }, El) end
local function node(x) return if type(x) == "table" then x else text(R.S(x)) end

GET.children = function(o) if o._kidsAt ~= o.treeAt or not o._kids then local k = {} for _, c in o.nodes do if c.tag then table.insert(k, c) end end rawset(o, "_kids", k) rawset(o, "_kidsAt", o.treeAt) end return o._kids end
GET.firstChild = function(o) return o.nodes[1] end GET.lastChild = function(o) return o.nodes[#o.nodes] end
local function beside(o, by) local p = o.parentNode local i = p and table.find(p.nodes, o) return i and p.nodes[i + by] or nil end
GET.previousSibling = function(o) return beside(o, -1) end GET.nextSibling = function(o) return beside(o, 1) end
GET.firstElementChild = function(o) return o.children[1] end
GET.parentElement = function(o) return o.parentNode end
GET.isConnected = function(o) local n = o while n do if n == E.root then return true end n = n.parentNode end return false end
GET.className = function(o) local l = {} for c in o.classList.s do table.insert(l, c) end table.sort(l) return table.concat(l, " ") end
SET.className = function(o, v) table.clear(o.classList.s) for c in string.gmatch(v, "%S+") do o.classList.s[c] = true end anew(o) end
GET.id = function(o) return o.attrs.id or "" end SET.id = function(o, v) o.attrs.id = v dirty(o) end
GET.textContent = function(o) if o.text then return o.text end local l = {} for i, c in o.nodes do l[i] = c.textContent end return table.concat(l) end
local function tree(o) rawset(o, "treeAt", (o.treeAt or 0) + 1) dirty(o) end
local function empty(o) for _, c in o.nodes do rawset(c, "parentNode", nil) end table.clear(o.nodes) end
SET.textContent = function(o, v)
  v = R.S(v) local a = o.nodes[1] if #o.nodes == 1 and a.text then if a.text ~= v then rawset(a, "text", v) dirty(o) end return end
  empty(o) if v ~= "" then local t = text(v) rawset(t, "parentNode", o) o.nodes[1] = t end tree(o)
end
GET.innerHTML = function(o) return o.html or "" end
SET.innerHTML = function(o, v) v = R.S(v) if o.html == v and o.htmlAt == o.treeAt then return end empty(o) E.parse(o, v) tree(o) rawset(o, "html", v) rawset(o, "htmlAt", o.treeAt) end
GET.value = function(o) return o._value or o.attrs.value or "" end SET.value = function(o, v) o._value = R.S(v) dirty(o) end
GET.checked = function(o) if o._checked ~= nil then return o._checked end return o.attrs.checked ~= nil end SET.checked = function(o, v) o._checked = T(v) dirty(o) end
GET.disabled = function(o) return o.attrs.disabled ~= nil end SET.disabled = function(o, v) o.attrs.disabled = if T(v) then "" else nil dirty(o) end
GET.open = function(o) return o.attrs.open ~= nil end SET.open = function(o, v) o.attrs.open = if T(v) then "" else nil dirty(o) end
GET.type = function(o) return o.attrs.type end SET.type = function(o, v) o.attrs.type = v end
-- how far a list is scrolled (gui.luau knows)
E.scrollOf = function() return 0 end E.setScroll = function() end
GET.scrollTop = function(o) return E.scrollOf(o) end SET.scrollTop = function(o, v) E.setScroll(o, v) end
GET.title = function(o) return o.attrs.title or "" end SET.title = function(o, v) o.attrs.title = v end
local function box(o) return E.boxOf(o) end
GET.offsetWidth = function(o) return box(o).w end GET.offsetHeight = function(o) return box(o).h end
GET.clientWidth = GET.offsetWidth GET.clientHeight = GET.offsetHeight
E.boxOf = function() return { x = 0, y = 0, w = 0, h = 0 } end
function FN:getBoundingClientRect() local b = E.boxOf(self, true) return { left = b.x, top = b.y, right = b.x + b.w, bottom = b.y + b.h, width = b.w, height = b.h, x = b.x, y = b.y } end

function FN:remove() local p = self.parentNode if p then local i = table.find(p.nodes, self) if i then table.remove(p.nodes, i) end rawset(self, "parentNode", nil) tree(p) if E.focused == self then E.focused = nil end end end
function FN:appendChild(c) c = node(c) if c.parentNode then c:remove() end rawset(c, "parentNode", self) table.insert(self.nodes, c) tree(self) return c end
function FN:append(...) for i = 1, select("#", ...) do self:appendChild((select(i, ...))) end end
function FN:insertBefore(c, ref) if ref == nil then return self:appendChild(c) end if c.parentNode then c:remove() end rawset(c, "parentNode", self) table.insert(self.nodes, table.find(self.nodes, ref) or #self.nodes + 1, c) tree(self) return c end
function FN:prepend(c) return self:insertBefore(node(c), self.nodes[1]) end
function FN:after(c) local p = self.parentNode if p then local i = table.find(p.nodes, self) p:insertBefore(node(c), p.nodes[i + 1]) end end
function FN:removeChild(c) c:remove() return c end
function FN:replaceWith(c) local p = self.parentNode if p then p:insertBefore(node(c), self) self:remove() end end
function FN:setAttribute(k, v) self.attrs[k] = R.S(v) dirty(self) end
function FN:getAttribute(k) return self.attrs[k] end
function FN:scrollIntoView() self.root_scroll = W.now() E.scrollTo = self end
E.capture = {} -- finger -> what holds on to it
function FN:setPointerCapture(id) E.capture[id] = self end
function FN:releasePointerCapture(id) if E.capture[id] == self then E.capture[id] = nil end end
function FN:focus() if E.focused ~= self then local o = E.focused E.focused = self if o then dirty(o) end dirty(self) if E.onFocus then E.onFocus(self) end end end
function FN:blur() if E.focused == self then E.focused = nil dirty(self) end end
-- (only the cut to black uses it: a list of { opacity, offset } over so many milliseconds)
function FN:animate(frames, ms) rawset(self, "anim", { frames = frames, ms = if type(ms) == "table" then ms.duration else ms, t0 = W.now() }) dirty(self) return { cancel = function() rawset(self, "anim", nil) dirty(self) end } end
function FN:getContext() return W.canvas2d(self) end

-- -------------------------------------------------------------- events --
function FN:addEventListener(kind, f, o) local l = self.on[kind] if not l then l = {} self.on[kind] = l rawset(self, "hears", true) end table.insert(l, f) end
function FN:removeEventListener(kind, f) local l = self.on[kind] local i = l and table.find(l, f) if i then table.remove(l, i) end end
for _, k in { "click", "input", "change", "pointerenter", "pointerleave", "pointerdown", "pointerup", "contextmenu" } do SET["on" .. k] = function(o, f) rawset(o, "_on" .. k, f) rawset(o, "hears", true) end end
local Ev = {} Ev.__index = Ev
function Ev:preventDefault() self.defaultPrevented = true end
function Ev:stopPropagation() self.stopped = true end
Ev.stopImmediatePropagation = Ev.stopPropagation
E.window = { on = {} } -- (what listens to the whole page)
local function run(l, e) if l then for _, f in table.clone(l) do R.try(f, nil, e) end end end
function E.fire(target, kind, e)
  e = setmetatable(e or {}, Ev) e.type = kind e.target = target or E.root
  local n = target
  while n and not e.stopped do e.currentTarget = n run(n.on[kind], e) local f = n["_on" .. kind] if f then R.try(f, nil, e) end n = n.parentNode end
  if not e.stopped then run(E.window.on[kind], e) end
  return e
end
function FN:click() E.fire(self, "click", { clientX = 0, clientY = 0 }) end

-- ----------------------------------------------------------- selectors --
-- "#id", ".a.b", "tag", "[data-k=v]", ":focus" …, one after another (inside) or with ">" (straight inside)
local cache = {}
local simple
function simple(s)
  local o = { classes = {}, attrs = {}, pseudo = {}, spec = 0 }
  local i = 1
  while i <= #s do
    local c = string.sub(s, i, i)
    if c == "#" then local a, b = string.find(s, "^[%w_%-]+", i + 1) o.id = string.sub(s, a, b) o.spec += 100 i = b + 1
    elseif c == "." then local a, b = string.find(s, "^[%w_%-]+", i + 1) table.insert(o.classes, string.sub(s, a, b)) o.spec += 10 i = b + 1
    elseif c == "[" then local e = string.find(s, "]", i, true) local k, v = string.match(string.sub(s, i + 1, e - 1), "^([%w%-]+)=?[\"']?(.-)[\"']?$") table.insert(o.attrs, { k, v }) o.spec += 10 i = e + 1
    elseif c == ":" and string.sub(s, i, i + 4) == ":not(" then local e = string.find(s, ")", i, true) local q = simple(string.sub(s, i + 5, e - 1)) o.no = o.no or {} table.insert(o.no, q) o.spec += q.spec i = e + 1
    elseif c == ":" then local a, b = string.find(s, "^:?[%w%-]+", i + 1) local p = string.sub(s, a, b) if string.sub(p, 1, 1) == ":" then o.part = string.sub(p, 2) else table.insert(o.pseudo, p) o.spec += 10 end i = b + 1
    elseif c == "*" then i += 1
    else local a, b = string.find(s, "^[%w_%-]+", i) o.tag = string.sub(s, a, b) o.spec += 1 i = b + 1 end
  end
  return o
end
function E.selector(s)
  local r = cache[s] if r then return r end
  r = {}
  for one in string.gmatch(s, "[^,]+") do
    one = string.gsub(trim(one), "%s*>%s*", " > ") local chain, direct, spec = {}, false, 0
    for w in string.gmatch(one, "%S+") do if w == ">" then direct = true else local q = simple(w) q.direct = direct direct = false spec += q.spec table.insert(chain, q) end end
    chain.spec = spec chain.last = chain[#chain] table.insert(r, chain)
  end
  cache[s] = r return r
end
local PSEUDO = { focus = function(n) return E.focused == n end, hover = function(n) return E.hovered == n end, active = function(n) return E.pressed == n end, empty = function(n) return #n.nodes == 0 end, root = function(n) return n == E.root end }
PSEUDO["focus-visible"] = PSEUDO.focus
local function fits(n, q)
  if q.no then for _, o in q.no do if E.fits(n, o) then return false end end end
  if q.tag and q.tag ~= n.tag then return false end
  if q.id and n.attrs.id ~= q.id then return false end
  local cs = n.classList and n.classList.s for _, c in q.classes do if not cs[c] then return false end end
  for _, a in q.attrs do local k = a[1] local v = if string.sub(k, 1, 5) == "data-" then n.dataset[string.sub(k, 6)] else n.attrs[k] if v == nil or (a[2] ~= "" and v ~= a[2]) then return false end end
  for _, p in q.pseudo do local f = PSEUDO[p] if not f or not f(n) then return false end end
  return true
end
E.fits = fits
local function match(n, chain, i)
  if not fits(n, chain[i]) then return false end
  if i == 1 then return true end
  local p = n.parentNode
  if chain[i].direct then return p ~= nil and match(p, chain, i - 1) end
  while p do if match(p, chain, i - 1) then return true end p = p.parentNode end
  return false
end
E.match = match
function FN:matches(s) for _, c in E.selector(s) do if match(self, c, #c) then return true end end return false end
function FN:contains(q) while q do if q == self then return true end q = q.parentNode end return false end
function FN:closest(s) local n = self while n do if n.tag and n:matches(s) then return n end n = n.parentNode end return nil end
local function walk(n, sel, out, one) for _, c in n.nodes do if c.tag then for _, q in sel do if match(c, q, #q) then table.insert(out, c) break end end if one and #out > 0 then return end walk(c, sel, out, one) if one and #out > 0 then return end end end end
function FN:querySelectorAll(s) local out = {} walk(self, E.selector(s), out, false) return out end
function FN:querySelector(s) local out = {} walk(self, E.selector(s), out, true) return out[1] end

-- ---------------------------------------------------------------- HTML --
local ENT = { amp = "&", lt = "<", gt = ">", quot = '"', nbsp = "\u{a0}" }
local function plain(s) return (string.gsub(string.gsub(s, "&(%a+);", ENT), "&#(%d+);", function(d) return utf8.char(tonumber(d)) end)) end
local VOID = { br = true, img = true, input = true, hr = true, path = true, circle = true, rect = true, line = true }
function E.parse(into, s)
  local at, i = into, 1
  local function add(n) rawset(n, "parentNode", at) table.insert(at.nodes, n) end
  while i <= #s do
    local a = string.find(s, "<", i, true)
    local t = string.gsub(string.sub(s, i, (a or #s + 1) - 1), "%s+", " ")
    if t ~= "" and not (t == " " and (#at.nodes == 0 or not a)) then add(text(plain(t))) end
    if not a then break end
    -- to the end of the tag, past anything between quotes
    local e, q = a + 1, nil while true do local c = string.sub(s, e, e) if c == "" then break elseif q then if c == q then q = nil end elseif c == '"' or c == "'" then q = c elseif c == ">" then break end e += 1 end
    local body = string.sub(s, a + 1, e - 1) i = e + 1
    if string.sub(body, 1, 1) == "/" then local name = string.match(body, "^/(%w+)") local n = at while n ~= into and n.tag ~= name do n = n.parentNode end if n ~= into then at = n.parentNode end
    else
      local name = string.match(body, "^(%w+)") local n = make(name)
      for k, q2, v in string.gmatch(string.sub(body, #name + 1), "([%w%-:]+)%s*=%s*([\"'])(.-)%2") do
        v = plain(v)
        if k == "class" then for c in string.gmatch(v, "%S+") do n.classList.s[c] = true end elseif k == "style" then E.parseStyle(v, n.style._v) elseif string.sub(k, 1, 5) == "data-" then n.dataset[string.sub(k, 6)] = v else n.attrs[k] = v end
      end
      local bare = string.gsub(string.sub(body, #name + 1), "([%w%-:]+)%s*=%s*([\"'])(.-)%2", " ") for k in string.gmatch(bare, "[%w%-]+") do if k == "disabled" or k == "checked" or k == "open" then n.attrs[k] = "" end end
      add(n) if not VOID[name] and string.sub(body, -1) ~= "/" then at = n end
    end
  end
end

E.root = make("div") E.root.id = "ui"
E.body = make("body") rawset(E.root, "parentNode", E.body) table.insert(E.body.nodes, E.root)
E.document = {
  body = E.body, documentElement = E.body, hidden = false,
  createElement = function(_, t) return make(t) end, getElementById = function(_, id) if id == "ui" then return E.root end return E.root:querySelector("#" .. id) end,
  querySelector = function(_, s) return E.root:querySelector(s) end, querySelectorAll = function(_, s) return E.root:querySelectorAll(s) end,
  addEventListener = function(_, k, f) local l = E.window.on[k] or {} E.window.on[k] = l table.insert(l, f) end, removeEventListener = function(_, k, f) local l = E.window.on[k] local i = l and table.find(l, f) if i then table.remove(l, i) end end
}
setmetatable(E.document, { __index = function(_, k) if k == "activeElement" then return E.focused end return nil end })
end
