--!strict
--!nocheck
-- What JavaScript has and Luau has not: the game's modules (roblox/game, made from the web game's
-- own source) call these. Arrays are plain tables whose element k sits at k + 1; every function
-- takes `self` first, so callbacks are called f(nil, …).
local R = {}
local nan, inf = 0 / 0, math.huge
R.Math = { PI = math.pi }

-- ------------------------------------------------------------- values --
local function ascii(s) return not string.find(s, "[\128-\255]") end
local function slen(s) return if ascii(s) then #s else (utf8.len(s) or #s) end
function R.len(a) if type(a) == "table" then return #a elseif type(a) == "string" then return slen(a) elseif a == nil then error("length of nothing", 2) end return 0 end
function R.ix(k) return if type(k) == "number" then k + 1 else k end
function R.T(v) return v ~= nil and v ~= false and v ~= 0 and v ~= "" and v == v end
local function S(v)
  local t = type(v)
  if t == "string" then return v end
  if t == "number" then
    if v ~= v then return "NaN" elseif v == inf then return "Infinity" elseif v == -inf then return "-Infinity" elseif v == 0 then return "0" end
    if v == math.floor(v) and math.abs(v) < 1e21 then return string.format("%.0f", v) end
    return tostring(v)
  end
  if v == nil then return "undefined" end
  if t == "table" then
    if v.toString then return v:toString() end
    if v.message then return "Error: " .. S(v.message) end
    local o = {} for i, x in ipairs(v) do o[i] = S(x) end return table.concat(o, ",")
  end
  return tostring(v)
end
R.S = S
function R.add(a, b) if type(a) == "number" and type(b) == "number" then return a + b end if type(a) == "string" or type(b) == "string" then return S(a) .. S(b) end if a == nil or b == nil then return nan end return a + b end
function R.num(v) if type(v) == "number" then return v end if v == true then return 1 elseif v == false then return 0 elseif v == nil then return nan end if type(v) == "string" then local s = string.match(v, "^%s*(.-)%s*$") if s == "" then return 0 end return tonumber(s) or tonumber(string.match(s, "^[-+]?[%d.]+") or "") or nan end return nan end
function R.typeof(v) local t = type(v) return if t == "table" then "object" elseif t == "nil" then "undefined" else t end
function R.i32(v) return if v >= 2147483648 then v - 4294967296 else v end
function R.imul(a, b) a, b = bit32.band(a, 0xffffffff), bit32.band(b, 0xffffffff) local ah, al = bit32.rshift(a, 16), bit32.band(a, 0xffff) local r = bit32.band(bit32.band(ah * b, 0xffff) * 65536 + al * b, 0xffffffff) return R.i32(r) end
function R.hypot(...) local s = 0 for i = 1, select("#", ...) do local v = select(i, ...) s += v * v end return math.sqrt(s) end
function R.cbrt(x) return if x < 0 then -((-x) ^ (1 / 3)) else x ^ (1 / 3) end
function R.max(...) if select("#", ...) == 0 then return -inf end return math.max(...) end
function R.min(...) if select("#", ...) == 0 then return inf end return math.min(...) end
R.rand = math.random
function R.random() return R.rand() end
function R.Boolean(_, v) return R.T(v) end
function R.String(_, v) return S(v) end
function R.Number(_, v) return R.num(v) end
function R.N_isFinite(v) return type(v) == "number" and v == v and v ~= inf and v ~= -inf end
function R.N_isNaN(v) return v ~= v end
function R.N_isInteger(v) return type(v) == "number" and v == math.floor(v) end

-- ------------------------------------------------------------ classes --
function R.class(name, base)
  local C = { __name = name }
  C.__index = C
  if base then setmetatable(C, { __index = base }) C.__base = base if base.__get then R.getters(C, {}) end end
  C.new = function(...)
    local o = setmetatable({}, C)
    local k = C.constructor
    if k then k(o, ...) end
    return o
  end
  return C
end
-- properties that are worked out when they are read (only those whose name is an ordinary property elsewhere)
function R.getters(C, names)
  local g = if C.__get then table.clone(C.__get) else {} C.__get = g
  for _, n in names do g[n] = C["get_" .. n] end
  C.__index = function(o, k)
    local v = C[k]
    if v ~= nil then return v end
    local f = g[k]
    if f then return f(o) end
    return nil
  end
end
function R.is(o, C) if type(o) ~= "table" then return false end if C == R.Array then return R.isArray(o) end local m = getmetatable(o) while m do if m == C then return true end m = m.__base end return false end
function R.bind(f, me, ...) if type(f) == "table" then return f:bind(me, ...) end local n, a = select("#", ...), { ... } return function(_, ...) if n == 0 then return f(me, ...) end local b = table.clone(a) for i = 1, select("#", ...) do b[n + i] = (select(i, ...)) end return f(me, table.unpack(b, 1, n + select("#", ...))) end end

-- ------------------------------------------------------- Map and Set --
local Map = { isMap = true, __name = "Map" } Map.__index = Map
local Set = { isSet = true, __name = "Set" } Set.__index = Set
local GONE = {}
function Map.new(from) local m = setmetatable({ m = {}, at = {}, ks = {}, n = 0, cnt = 0 }, Map) if from then for _, e in R.iter(from) do m:set(e[1], e[2]) end end return m end
function Set.new(from) local m = setmetatable({ at = {}, ks = {}, n = 0, cnt = 0 }, Set) if from then for _, e in R.iter(from) do m:add(e) end end return m end
local function put(o, k) local n = o.n + 1 o.n = n o.ks[n] = k o.at[k] = n o.cnt += 1 end
local function tidy(o) if o.n > 32 and o.cnt < o.n / 2 then local ks, at, n = {}, {}, 0 for i = 1, o.n do local k = o.ks[i] if k ~= GONE then n += 1 ks[n] = k at[k] = n end end o.ks, o.at, o.n = ks, at, n end end
function Map:get(k) if k == nil then return nil end return self.m[k] end
function Map:set(k, v) if self.at[k] == nil then tidy(self) put(self, k) end self.m[k] = v return self end
function Map:has(k) return k ~= nil and self.at[k] ~= nil end
Map["delete"] = function(self, k) if k == nil then return false end local i = self.at[k] if not i then return false end self.ks[i] = GONE self.at[k] = nil self.m[k] = nil self.cnt -= 1 return true end
function Map:clear() self.m, self.at, self.ks, self.n, self.cnt = {}, {}, {}, 0, 0 end
function Map:keys() local o = {} for i = 1, self.n do local k = self.ks[i] if k ~= GONE then table.insert(o, k) end end return o end
function Map:values() local o = {} for i = 1, self.n do local k = self.ks[i] if k ~= GONE then table.insert(o, self.m[k]) end end return o end
function Map:entries() local o = {} for i = 1, self.n do local k = self.ks[i] if k ~= GONE then table.insert(o, { k, self.m[k] }) end end return o end
function Map:forEach(f) for _, e in self:entries() do f(nil, e[2], e[1], self) end end
function Set:add(k) if self.at[k] == nil then tidy(self) put(self, k) end return self end
function Set:has(k) return k ~= nil and self.at[k] ~= nil end
Set["delete"] = function(self, k) if k == nil then return false end local i = self.at[k] if not i then return false end self.ks[i] = GONE self.at[k] = nil self.cnt -= 1 return true end
function Set:clear() self.at, self.ks, self.n, self.cnt = {}, {}, 0, 0 end
Set.values = Map.keys Set.keys = Map.keys
function Set:forEach(f) for _, e in self:keys() do f(nil, e, e, self) end end
R.Map, R.Set = Map, Set
function R.size(o) return if o.ks then o.cnt else o.size end

-- ------------------------------------------------------------- arrays --
local function chars(s) local o = {} if ascii(s) then for i = 1, #s do o[i] = string.sub(s, i, i) end else for _, c in utf8.codes(s) do table.insert(o, utf8.char(c)) end end return o end
function R.iter(x)
  if type(x) == "table" then
    if x.ks then return if x.isMap then x:entries() else x:keys() end
    if x.next and x.co then local o = {} while true do local r = x:next() if r.done then break end table.insert(o, r.value) end return o end
    return x
  elseif type(x) == "string" then return chars(x) end
  error("nothing to go through: " .. type(x), 2)
end
function R.arr(x, copy) if type(x) == "table" and not x.ks and not x.co then return if copy then table.clone(x) else x end return R.iter(x) end
function R.join_(...) local o, n = {}, select("#", ...) for i = 1, n, 2 do local many, v = select(i, ...) if many then for _, e in R.iter(v) do table.insert(o, e) end elseif v ~= nil then table.insert(o, v) else o[#o + 1] = nil end end return o end
function R.unpack(a) if a.ks then a = R.iter(a) end return table.unpack(a, 1, #a) end
function R.isArray(x) return type(x) == "table" and getmetatable(x) == nil and (x[1] ~= nil or next(x) == nil) end
function R.A_isArray(x) return R.isArray(x) end
function R.A_from(x, f) local o = {} if type(x) == "table" and x.length and not x[1] and not x.ks then for i = 1, x.length do o[i] = if f then f(nil, nil, i - 1) else 0 end return o end for i, e in R.iter(x) do o[i] = if f then f(nil, e, i - 1) else e end return o end
function R.typed(x) return if type(x) == "number" then table.create(x, 0) else table.clone(x) end
function R.put(a, l, k) table.move(l, 1, #l, (k or 0) + 1, a) end
function R.setlen(a, n) if n == 0 then table.clear(a) else for i = #a, n + 1, -1 do a[i] = nil end end end
function R.dyn(o, m, ...) if type(o) == "table" then local f = o[m] if f then return f(o, ...) end end return R[m](o, ...) end
function R.push(a, ...) for i = 1, select("#", ...) do a[#a + 1] = (select(i, ...)) end return #a end
function R.pop(a) local n = #a local v = a[n] a[n] = nil return v end
function R.shift(a) if a.shift then return a:shift() end --[[ (rings.js: a view with a function of that name) ]] return table.remove(a, 1) end
function R.unshift(a, ...) for i = select("#", ...), 1, -1 do table.insert(a, 1, (select(i, ...))) end return #a end
function R.splice(a, s, del, ...)
  local n = #a if s < 0 then s = math.max(0, n + s) end s = math.min(s, n) del = if del == nil then n - s else math.max(0, math.min(del, n - s))
  local out, add = table.create(del), select("#", ...)
  for i = 1, del do out[i] = a[s + i] end
  if add == 0 then if del == 1 then table.remove(a, s + 1) elseif del > 0 then table.move(a, s + del + 1, n, s + 1) for i = n - del + 1, n do a[i] = nil end end return out end
  local tail = table.move(a, s + del + 1, n, 1, {}) for i = s + 1, n do a[i] = nil end
  for i = 1, add do a[s + i] = (select(i, ...)) end table.move(tail, 1, #tail, s + add + 1, a)
  return out
end
function R.map(a, f) if a.ks then a = R.iter(a) end local o = table.create(#a) for i = 1, #a do o[i] = f(nil, a[i], i - 1, a) end return o end
local T = R.T
function R.filter(a, f) if a.ks then a = R.iter(a) end local o = {} for i = 1, #a do local v = a[i] if v ~= nil or f ~= R.Boolean then if T(f(nil, v, i - 1, a)) then o[#o + 1] = v end end end return o end
function R.forEach(a, f) if a.ks then a:forEach(f) return end for i = 1, #a do f(nil, a[i], i - 1, a) end end
function R.reduce(a, f, v, ...) local i0 = 1 if v == nil then v = a[1] i0 = 2 end for i = i0, #a do v = f(nil, v, a[i], i - 1, a) end return v end
function R.some(a, f) for i = 1, #a do if T(f(nil, a[i], i - 1, a)) then return true end end return false end
function R.every(a, f) for i = 1, #a do if not T(f(nil, a[i], i - 1, a)) then return false end end return true end
function R.yes(...) local o = {} for i = 1, select("#", ...) do local v = select(i, ...) if T(v) then table.insert(o, v) end end return o end -- [a, b, c].filter(Boolean)
function R.find(a, f) for i = 1, #a do if T(f(nil, a[i], i - 1, a)) then return a[i] end end return nil end
function R.findLast(a, f) for i = #a, 1, -1 do if T(f(nil, a[i], i - 1, a)) then return a[i] end end return nil end
function R.findIndex(a, f) for i = 1, #a do if T(f(nil, a[i], i - 1, a)) then return i - 1 end end return -1 end
function R.flatMap(a, f) local o = {} for i = 1, #a do local v = f(nil, a[i], i - 1, a) if R.isArray(v) then for _, e in v do o[#o + 1] = e end else o[#o + 1] = v end end return o end
function R.flat(a) local o = {} for _, v in a do if R.isArray(v) then for _, e in v do o[#o + 1] = e end else o[#o + 1] = v end end return o end
function R.reverse(a) local n = #a for i = 1, n // 2 do a[i], a[n - i + 1] = a[n - i + 1], a[i] end return a end
function R.join(a, sep) local o = {} for i, v in a do o[i] = S(v) end return table.concat(o, sep or ",") end
function R.fill(a, v, s, e) if a.ops then a:fill() return end --[[ (a drawing, not a list) ]] for i = (s or 0) + 1, e or #a do a[i] = v end return a end
function R.keys(a) if a.ks then return a:keys() end local o = {} for i = 1, #a do o[i] = i - 1 end return o end
function R.values(a) if a.ks then return a:values() end return a end
function R.entries(a) if a.ks then return a:entries() end local o = {} for i = 1, #a do o[i] = { i - 1, a[i] } end return o end
-- (keeps the order of equals, as JavaScript does)
function R.sort(a, f)
  local n = #a if n < 2 then return a end
  local less = if f then function(x, y) local c = f(nil, x, y) return c == c and c > 0 end else function(x, y) return S(x) > S(y) end -- "x after y"
  if n <= 24 then for i = 2, n do local v, j = a[i], i - 1 while j > 0 and less(a[j], v) do a[j + 1] = a[j] j -= 1 end a[j + 1] = v end return a end
  local src, dst, w = a, table.create(n), 1
  while w < n do
    for lo = 1, n, 2 * w do
      local mid, hi = math.min(lo + w, n + 1), math.min(lo + 2 * w, n + 1) local i, j = lo, mid
      for k = lo, hi - 1 do if i < mid and (j >= hi or not less(src[i], src[j])) then dst[k] = src[i] i += 1 else dst[k] = src[j] j += 1 end end
    end
    src, dst = dst, src w *= 2
  end
  if src ~= a then table.move(src, 1, n, 1, a) end
  return a
end

-- ------------------------------------------------------------ strings --
local function sub(s, i, j) -- by letters, from i up to but not including j
  if ascii(s) then return string.sub(s, i + 1, j) end
  local n = utf8.len(s) j = math.min(j, n) if i >= j then return "" end
  return string.sub(s, utf8.offset(s, i + 1), utf8.offset(s, j + 1) - 1)
end
function R.slice(a, s, e)
  local str = type(a) == "string" local n = if str then slen(a) else #a
  s = s or 0 e = e or n if s < 0 then s = math.max(0, n + s) end if e < 0 then e = n + e end e = math.min(e, n) s = math.floor(s) e = math.floor(e)
  if str then return sub(a, s, e) end
  return if s >= e then {} else table.move(a, s + 1, e, 1, table.create(e - s))
end
function R.substring(s, i, j) local n = slen(s) j = math.clamp(j or n, 0, n) i = math.clamp(i, 0, n) if i > j then i, j = j, i end return sub(s, i, j) end
function R.index(s, k) if type(s) == "string" then return if k >= 0 and k < slen(s) then sub(s, k, k + 1) else nil end return s[if type(k) == "number" then k + 1 else k] end
function R.at(a, k) if type(a) == "string" then if k < 0 then k += slen(a) end return R.index(a, k) end return a[if k < 0 then #a + k + 1 else k + 1] end
function R.charAt(s, k) return R.index(s, k) or "" end
function R.charCodeAt(s, k) local c = R.index(s, k or 0) return if c then utf8.codepoint(c) else nan end
R.codePointAt = R.charCodeAt
function R.includes(a, v) if type(a) == "string" then return string.find(a, v, 1, true) ~= nil end return table.find(a, v) ~= nil end
function R.indexOf(a, v) if type(a) == "string" then local i = string.find(a, v, 1, true) return if i then (if ascii(a) then i - 1 else utf8.len(string.sub(a, 1, i - 1))) else -1 end return (table.find(a, v) or 0) - 1 end
function R.lastIndexOf(a, v) if type(a) == "string" then local at = -1 local i = string.find(a, v, 1, true) while i do at = i i = string.find(a, v, i + 1, true) end return if at < 0 then -1 else utf8.len(string.sub(a, 1, at - 1)) end for i = #a, 1, -1 do if a[i] == v then return i - 1 end end return -1 end
function R.concat(a, ...) if type(a) == "string" then for i = 1, select("#", ...) do a ..= S((select(i, ...))) end return a end local o = table.clone(a) for i = 1, select("#", ...) do local v = select(i, ...) if R.isArray(v) then for _, e in v do table.insert(o, e) end else table.insert(o, v) end end return o end
function R.startsWith(s, p) return string.sub(s, 1, #p) == p end
function R.endsWith(s, p) return p == "" or string.sub(s, -#p) == p end
function R.trim(s) return (string.match(s, "^%s*(.-)%s*$")) end
function R.trimEnd(s) return (string.match(s, "^(.-)%s*$")) end
function R.toUpperCase(s) return string.upper(s) end
function R.toLowerCase(s) return string.lower(s) end
function R.repeat_(s, n) return string.rep(s, n) end
function R.padStart(s, n, c) return string.rep(c or " ", math.max(0, n - slen(s))) .. s end
function R.padEnd(s, n, c) return s .. string.rep(c or " ", math.max(0, n - slen(s))) end
function R.normalize(s) if type(s) ~= "string" then return s:normalize() end return s end
function R.localeCompare(a, b) return if a < b then -1 elseif a > b then 1 else 0 end
function R.toFixed(n, d) return string.format("%." .. (d or 0) .. "f", n) end
function R.toString(n, b) if b == 16 then return string.format("%x", n) end return S(n) end
function R.toLocaleString(n) local s = string.format("%.0f", math.abs(n)) s = string.gsub(string.reverse(s), "(%d%d%d)", "%1,") s = string.reverse(s) if string.sub(s, 1, 1) == "," then s = string.sub(s, 2) end return (if n < 0 then "-" else "") .. s end

-- Patterns: enough of regular expressions for the few in the game, by letters (Thai vowels and all).
local Re = { isRe = true } Re.__index = Re
local reCache = {}
local function parse(p) -- -> a tree of alternatives of sequences
  local c, i, groups = chars(p), 1, 0
  local alt
  local function esc()
    local q = c[i] i += 1
    if q == "d" then return function(x) return x ~= nil and #x == 1 and string.find(x, "%d") ~= nil end elseif q == "s" then return function(x) return x ~= nil and #x == 1 and string.find(x, "%s") ~= nil end elseif q == "S" then return function(x) return x ~= nil and not string.find(x, "^%s$") end elseif q == "w" then return function(x) return x ~= nil and #x == 1 and string.find(x, "[%w_]") ~= nil end elseif q == "b" then return "\\b" end
    if q == "u" then local h if c[i] == "{" then local e = i while c[e] ~= "}" do e += 1 end h = table.concat(c, "", i + 1, e - 1) i = e + 1 else h = table.concat(c, "", i, i + 3) i += 4 end return utf8.char(tonumber(h, 16)) end
    if q == "n" then return "\n" end
    return q
  end
  local function class()
    local neg = false if c[i] == "^" then neg = true i += 1 end
    local items = {}
    while c[i] ~= "]" do
      local a = c[i] i += 1 if a == "\\" then a = esc() end
      if type(a) == "string" and c[i] == "-" and c[i + 1] ~= "]" then i += 1 local b = c[i] i += 1 if b == "\\" then b = esc() end local lo, hi = utf8.codepoint(a), utf8.codepoint(b) table.insert(items, function(x) local k = utf8.codepoint(x) return k >= lo and k <= hi end) else table.insert(items, if type(a) == "string" then function(x) return x == a end else a) end
    end
    i += 1
    return function(x) if x == nil then return false end local hit = false for _, f in items do if f(x) then hit = true break end end return hit ~= neg end
  end
  local function atom()
    local q = c[i] i += 1
    if q == "(" then
      local kind = "group" if c[i] == "?" then local k = c[i + 1] if k == ":" then kind = "plain" i += 2 elseif k == "!" then kind = "not" i += 2 elseif k == "=" then kind = "look" i += 2 end end
      local n if kind == "group" then groups += 1 n = groups end
      local a = alt() i += 1 return { k = kind, alt = a, n = n }
    elseif q == "[" then return { k = "set", f = class() } elseif q == "." then return { k = "set", f = function(x) return x ~= nil and x ~= "\n" end } elseif q == "^" then return { k = "^" } elseif q == "$" then return { k = "$" }
    elseif q == "\\" then local e = esc() if e == "\\b" then return { k = "b" } end return if type(e) == "string" then { k = "set", f = function(x) return x == e end } else { k = "set", f = e } end
    return { k = "set", f = function(x) return x == q end }
  end
  local function seq()
    local o = {}
    while i <= #c and c[i] ~= "|" and c[i] ~= ")" do
      local a = atom() local q = c[i] a.min, a.max = 1, 1
      if q == "*" then a.min, a.max = 0, inf i += 1 elseif q == "+" then a.min, a.max = 1, inf i += 1 elseif q == "?" then a.min, a.max = 0, 1 i += 1 elseif q == "{" and string.find(c[i + 1] or "", "%d") then local e = i while c[e] ~= "}" do e += 1 end local lo, com, hi = string.match(table.concat(c, "", i + 1, e - 1), "^(%d+)(,?)(%d*)$") a.min = tonumber(lo) a.max = if com == "" then a.min else (tonumber(hi) or inf) i = e + 1 end
      if c[i] == "?" and q ~= nil and string.find("*+?}", q, 1, true) then a.lazy = true i += 1 end
      table.insert(o, a)
    end
    return o
  end
  alt = function() local o = { seq() } while c[i] == "|" do i += 1 table.insert(o, seq()) end return o end
  return alt()
end
local function run(tree, s, at, caps) -- the place after the match, or nil
  local alts
  local function step(seq, k, p, done)
    local a = seq[k] if not a then return done(p) end
    if a.k == "^" then return if p == 1 then step(seq, k + 1, p, done) else nil elseif a.k == "$" then return if p == #s + 1 then step(seq, k + 1, p, done) else nil elseif a.k == "not" then return if alts(a.alt, p, function(q) return q end) == nil then step(seq, k + 1, p, done) else nil elseif a.k == "look" then return if alts(a.alt, p, function(q) return q end) ~= nil then step(seq, k + 1, p, done) else nil
    elseif a.k == "b" then local w = function(x) return x ~= nil and string.find(x, "^[%w_]$") ~= nil end return if w(s[p - 1]) ~= w(s[p]) then step(seq, k + 1, p, done) else nil end
    if a.k == "set" then
      local n = 0 if a.lazy then while n < a.min do if not a.f(s[p + n]) then return nil end n += 1 end while true do local r = step(seq, k + 1, p + n, done) if r then return r end if n >= a.max or not a.f(s[p + n]) then return nil end n += 1 end end
      while n < a.max and a.f(s[p + n]) do n += 1 end
      while n >= a.min do local r = step(seq, k + 1, p + n, done) if r then return r end n -= 1 end
      return nil
    end
    local function rep(n, q)
      if n < a.max then local r = alts(a.alt, q, function(e) if e == q then return nil end local old = a.n and caps[a.n] if a.n then caps[a.n] = { q, e } end local z = rep(n + 1, e) if not z and a.n then caps[a.n] = old end return z end) if r then return r end end
      return if n >= a.min then step(seq, k + 1, q, done) else nil
    end
    return rep(0, p)
  end
  alts = function(list, p, done) for _, q in list do local r = step(q, 1, p, done) if r then return r end end return nil end
  return alts(tree, at, function(p) return p end)
end
function R.re(p, flags) local key = p .. "/" .. (flags or "") local r = reCache[key] if not r then r = setmetatable({ tree = parse(p), g = string.find(flags or "", "g") ~= nil }, Re) reCache[key] = r end return r end
local function findAll(re, str, all) -- list of { from, to, text, caps… } in letters
  local s, out, p = chars(str), {}, 1
  while p <= #s + 1 do
    local caps = {} local e = run(re.tree, s, p, caps)
    if e then local m = { from = p, to = e, text = table.concat(s, "", p, e - 1), caps = {} } for k, c in caps do m.caps[k] = table.concat(s, "", c[1], c[2] - 1) end table.insert(out, m) if not all then break end p = if e == p then p + 1 else e else p += 1 end
  end
  return out, s
end
function Re:test(s) return #findAll(self, S(s), false) > 0 end
function Re:exec(s) local m = findAll(self, s, false)[1] if not m then return nil end local o = { m.text } for k, c in m.caps do o[k + 1] = c end return o end
function R.match(s, re) if type(re) == "string" then re = R.re(re) end if not re.g then return re:exec(s) end local o = {} for i, m in findAll(re, s, true) do o[i] = m.text end return if #o > 0 then o else nil end
function R.replace(s, pat, rep, all)
  local function by(text, caps) if type(rep) == "function" then return S(rep(nil, text, table.unpack(caps))) end return (string.gsub(rep, "%$(%d)", function(d) return caps[tonumber(d)] or "" end)) end
  if type(pat) == "string" then local i, j = string.find(s, pat, 1, true) if not i then return s end local r = string.sub(s, 1, i - 1) .. by(pat, {}) return if all then r .. R.replace(string.sub(s, j + 1), pat, rep, true) else r .. string.sub(s, j + 1) end
  local ms, c = findAll(pat, s, pat.g) if #ms == 0 then return s end
  local o, p = {}, 1 for _, m in ms do table.insert(o, table.concat(c, "", p, m.from - 1)) table.insert(o, by(m.text, m.caps)) p = m.to end table.insert(o, table.concat(c, "", p)) return table.concat(o)
end
function R.replaceAll(s, a, b) return R.replace(s, a, b, true) end
function R.split(s, sep) if sep == "" then return chars(s) end if type(sep) == "table" then local ms, c = findAll(sep, s, true) local o, p = {}, 1 for _, m in ms do table.insert(o, table.concat(c, "", p, m.from - 1)) p = m.to end table.insert(o, table.concat(c, "", p)) return o end return string.split(s, sep) end
function R.S_fromCharCode(...) return utf8.char(...) end

-- ------------------------------------------------------------ objects --
local order = setmetatable({}, { __mode = "k" }) -- (the order in which an object was written down)
function R.ord(t, names) order[t] = string.split(names, "|") return t end
local function back(k) return if type(k) == "number" then k - 1 else k end
function R.O_keys(o)
  if o.ks then return o:keys() end
  local out, seen = {}, {}
  if order[o] then for _, k in order[o] do k = if o[k] == nil and tonumber(k) then tonumber(k) else k if o[if type(k) == "number" then k + 1 else k] ~= nil then table.insert(out, k) seen[k] = true end end end
  local rest = {} for k in o do local b = back(k) if not seen[b] then table.insert(rest, b) end end
  table.sort(rest, function(a, b) if type(a) == type(b) then return a < b end return type(a) == "number" end)
  for _, k in rest do table.insert(out, k) end
  return out
end
function R.O_values(o) local out = {} for i, k in R.O_keys(o) do out[i] = o[R.ix(k)] end return out end
function R.O_entries(o) local out = {} for i, k in R.O_keys(o) do out[i] = { k, o[R.ix(k)] } end return out end
-- the names under which an object says "nothing" in so many words: laid over another object, it takes them away
local nulls, lists = setmetatable({}, { __mode = "k" }), {}
function R.nul(t, names) local l = lists[names] if not l then l = string.split(names, "|") lists[names] = l end nulls[t] = l return t end
local function lay(o, s) local q = nulls[s] if q then for _, k in q do o[k] = nil end end for k, v in s do o[k] = v end return q end
local function gone(o, a, b) if not b then return a end local l, seen = {}, {} for _, q in { a or {}, b } do for _, k in q do if o[k] == nil and not seen[k] then seen[k] = true table.insert(l, k) end end end return if #l > 0 then l else nil end
function R.O_assign(o, ...) for i = 1, select("#", ...) do local s = select(i, ...) if s then local q = lay(o, s) if q then nulls[o] = gone(o, nulls[o], q) end end end return o end
function R.merge(...) local o, n = {}, nil for i = 1, select("#", ...) do local s = select(i, ...) if s then local q = lay(o, s) if q then n = gone(o, n, q) end end end if n then nulls[o] = n end return o end
function R.omit(o, ...) local n = nulls[o] o = table.clone(o) for i = 1, select("#", ...) do o[(select(i, ...))] = nil end if n then nulls[o] = n end return o end
function R.O_fromEntries(e) local o = {} for _, p in R.iter(e) do o[R.ix(p[1])] = p[2] end return o end
function R.O_freeze(o) return o end
R.Array = {} R.Object = {}

-- Texts for saved games. Tables with numbers for keys (not arrays) are written { "#": [[k, v], …] }.
local function enc(v, o)
  local t = type(v)
  if t == "string" then table.insert(o, '"' .. string.gsub(string.gsub(v, '[\\"]', "\\%0"), "%c", function(c) return string.format("\\u%04x", string.byte(c)) end) .. '"') elseif t == "number" then table.insert(o, if v ~= v or v == inf or v == -inf then "null" elseif v == math.floor(v) and math.abs(v) < 1e15 then string.format("%.0f", v) else string.format("%.6f", v)) elseif t == "boolean" then table.insert(o, tostring(v))
  elseif t == "table" then
    if v[1] ~= nil and getmetatable(v) == nil then table.insert(o, "[") for i = 1, #v do if i > 1 then table.insert(o, ",") end enc(v[i], o) end table.insert(o, "]") return end
    local nums = false for k in v do if type(k) == "number" then nums = true end end
    if nums then table.insert(o, '{"#":[') local first = true for k, x in v do if not first then table.insert(o, ",") end first = false table.insert(o, "[") enc(k, o) table.insert(o, ",") enc(x, o) table.insert(o, "]") end table.insert(o, "]}") return end
    table.insert(o, "{") local first = true for _, k in R.O_keys(v) do local x = v[k] if type(x) ~= "function" then if not first then table.insert(o, ",") end first = false enc(k, o) table.insert(o, ":") enc(x, o) end end table.insert(o, "}")
  else table.insert(o, "null") end
end
function R.JSON_stringify(v) local o = {} enc(v, o) return table.concat(o) end
function R.JSON_parse(s)
  local i = 1
  local val
  local function ws() i = string.find(s, "%S", i) or #s + 1 end
  local function str() local o = {} i += 1 while true do local e = string.find(s, '["\\]', i) if not e then error("bad text", 0) end table.insert(o, string.sub(s, i, e - 1)) if string.sub(s, e, e) == '"' then i = e + 1 break end local c = string.sub(s, e + 1, e + 1) if c == "u" then table.insert(o, utf8.char(tonumber(string.sub(s, e + 2, e + 5), 16))) i = e + 6 else table.insert(o, if c == "n" then "\n" elseif c == "t" then "\t" else c) i = e + 2 end end return table.concat(o) end
  val = function()
    ws() local c = string.sub(s, i, i)
    if c == "{" then i += 1 local o = {} ws() if string.sub(s, i, i) == "}" then i += 1 return o end while true do ws() local k = str() ws() i += 1 o[k] = val() ws() local d = string.sub(s, i, i) i += 1 if d == "}" then break elseif d ~= "," then error("bad text", 0) end end if o["#"] then local q = {} for _, p in o["#"] do q[p[1]] = p[2] end return q end return o
    elseif c == "[" then i += 1 local o, n = {}, 0 ws() if string.sub(s, i, i) == "]" then i += 1 return o end while true do n += 1 o[n] = val() ws() local d = string.sub(s, i, i) i += 1 if d == "]" then break elseif d ~= "," then error("bad text", 0) end end return o
    elseif c == '"' then return str() end
    local a, b, w = string.find(s, "^([%w.+-]+)", i) if not a then error("bad text", 0) end i = b + 1
    if w == "true" then return true elseif w == "false" then return false elseif w == "null" then return nil end return tonumber(w)
  end
  return val()
end

-- ------------------------------------------- promises, async, generators --
local jobs, jn = {}, 0
-- runs f; what goes wrong is reported, with where, and the rest goes on
local function trace(e) if type(e) == "string" and not string.find(e, "\n") then return e .. "\n" .. debug.traceback(nil, 2) end return e end
function R.try(f, ...) local ok, e = xpcall(f, trace, ...) if not ok then R.report(e) end return ok end
function R.flush() local k = 1 while k <= jn do local j = jobs[k] jobs[k] = nil k += 1 R.try(j) end jn = 0 end
function R.report(e) warn(if type(e) == "table" then S(e) else e) end
local function later(f) jn += 1 jobs[jn] = f end
local Promise = { isPromise = true } Promise.__index = Promise
R.Promise = Promise
local function settle(p, state, v)
  if p.state then return end
  if state == "ok" and type(v) == "table" and v.isPromise then v["then"](v, function(_, x) settle(p, "ok", x) end, function(_, x) settle(p, "bad", x) end) return end
  p.state, p.value = state, v
  for _, c in p.cbs do later(function() c[state](v) end) end p.cbs = {}
end
function Promise.new(f) local p = setmetatable({ cbs = {} }, Promise) if f then f(nil, function(_, v) settle(p, "ok", v) end, function(_, v) settle(p, "bad", v) end) end return p end
Promise["then"] = function(self, ok, bad)
  local n = Promise.new()
  local function use(f, other) return function(v) if not f then settle(n, other, v) return end local good, r = pcall(f, nil, v) settle(n, if good then "ok" else "bad", r) end end
  local c = { ok = use(ok, "ok"), bad = use(bad, "bad") }
  if self.state then local st, v = self.state, self.value later(function() c[st](v) end) else table.insert(self.cbs, c) end
  return n
end
function Promise:catch(f) return self["then"](self, nil, f) end
function Promise:finally(f) return self["then"](self, function(_, v) f(nil) return v end, function(_, v) f(nil) error(v, 0) end) end
function Promise.resolve(_, v) if type(v) == "table" and v.isPromise then return v end local p = Promise.new() settle(p, "ok", v) return p end
function Promise.reject(_, v) local p = Promise.new() settle(p, "bad", v) return p end
function Promise.all(_, list) return Promise.new(function(_, res, rej) local out, left = {}, #list if left == 0 then res(nil, out) end for i, q in list do Promise.resolve(nil, q)["then"](q, function(_, v) out[i] = v left -= 1 if left == 0 then res(nil, out) end end, rej) end end) end
function Promise.race(_, list) return Promise.new(function(_, res, rej) for _, q in list do q["then"](q, res, rej) end end) end
local function wake(co, ...) local ok, e = coroutine.resume(co, ...) if not ok then R.report(e) end end
function R.await(p)
  if type(p) ~= "table" or not p.isPromise then return p end
  if not p.state then local co = coroutine.running() table.insert(p.cbs, { ok = function() wake(co) end, bad = function() wake(co) end }) coroutine.yield() end
  if p.state == "ok" then return p.value end
  error(p.value, 0)
end
function R.async(f) return function(...) local p = Promise.new() local co = coroutine.create(function(...) local r = table.pack(xpcall(f, function(e) if type(e) == "string" and not string.find(e, "\n") then return e .. "\n" .. debug.traceback() end return e end, ...)) settle(p, if r[1] then "ok" else "bad", r[2]) end) wake(co, ...) return p end end
function R.gen(f) return function(...) local a = table.pack(...) local g = { done = false } g.co = coroutine.create(function() return f(table.unpack(a, 1, a.n)) end) g.next = function() if g.done then return { done = true } end local ok, v = coroutine.resume(g.co) if not ok then error(v, 0) end if coroutine.status(g.co) == "dead" then g.done = true return { done = true, value = v } end return { done = false, value = v } end return g end end
local Err = R.class("Error") Err.constructor = function(self, m) self.message = m end
R.Error = Err
return R
