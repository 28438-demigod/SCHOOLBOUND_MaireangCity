--!nocheck
-- Drawing on a canvas: kept as a list of what was drawn, in the same form as the signs that come with the
-- school (tools/export-entry.js), so that sign.luau can show either.
return function(R, M, W)
local E = M["lib/canvas"]
local pi, cos, sin, sqrt, atan2 = math.pi, math.cos, math.sin, math.sqrt, math.atan2
local X = {} X.__index = X
local function none() end
for _, k in { "clearRect", "clip", "rect", "setLineDash", "putImageData", "resetTransform" } do X[k] = none end
E.new = function(c) c.ops = c.ops or {} return setmetatable({ canvas = c, ops = c.ops, m = { 1, 0, 0, 1, 0, 0 }, stack = {}, path = {}, fillStyle = "#000000", strokeStyle = "#000000", lineWidth = 1, globalAlpha = 1, font = "10px sans-serif", textAlign = "start", textBaseline = "alphabetic" }, X) end
local function at(x, a, b) local m = x.m return m[1] * a + m[3] * b + m[5], m[2] * a + m[4] * b + m[6], sqrt(m[1] ^ 2 + m[2] ^ 2), sqrt(m[3] ^ 2 + m[4] ^ 2), atan2(m[2], m[1]) end
local function colour(s) return if type(s) == "table" then s.mean else s end
local function mul(x, a, b, c, d, e, f) local m = x.m x.m = { m[1] * a + m[3] * b, m[2] * a + m[4] * b, m[1] * c + m[3] * d, m[2] * c + m[4] * d, m[1] * e + m[3] * f + m[5], m[2] * e + m[4] * f + m[6] } end
function X:save() table.insert(self.stack, { m = self.m, fillStyle = self.fillStyle, strokeStyle = self.strokeStyle, lineWidth = self.lineWidth, globalAlpha = self.globalAlpha, font = self.font, textAlign = self.textAlign, textBaseline = self.textBaseline }) end
function X:restore() local s = table.remove(self.stack) if s then for k, v in s do self[k] = v end end end
function X:translate(a, b) mul(self, 1, 0, 0, 1, a, b) end
function X:scale(a, b) mul(self, a, 0, 0, b, 0, 0) end
function X:rotate(t) mul(self, cos(t), sin(t), -sin(t), cos(t), 0, 0) end
function X:setTransform(a, b, c, d, e, f) self.m = { a, b, c, d, e, f } end
-- (a round gradient that ends in nothing is a glow or a puff of smoke: Roblox has pictures of its own for those)
local function faint(s) return type(s) == "table" and s.round and string.find(s[#s] or "", "[ ,]0?%.?0%)$") ~= nil end
function X:fillRect(a, b, w, h) if faint(self.fillStyle) then local c = self.canvas rawset(c, "soft", (rawget(c, "soft") or 0) + 1) return end local x, y, sx, sy, r = at(self, a, b) table.insert(self.ops, { "r", x, y, w * sx, h * sy, colour(self.fillStyle), self.globalAlpha, r }) end
function X:strokeRect(a, b, w, h) local x, y, sx, sy = at(self, a, b) table.insert(self.ops, { "o", x, y, w * sx, h * sy, colour(self.strokeStyle), self.lineWidth * sx, self.globalAlpha }) end
local function letters(t) return utf8.len((string.gsub(string.gsub(t, "\u{e31}", ""), "\u{e47}", ""))) or #t end
function X:measureText(t) local px = tonumber(string.match(self.font, "([%d.]+)px")) or 10 local n = 0 for _, c in utf8.codes(t) do if not (c == 0xe31 or (c >= 0xe34 and c <= 0xe3a) or (c >= 0xe47 and c <= 0xe4e)) then n += if c < 128 then 0.55 elseif c > 0x2000 then 1.15 else 0.6 end end return { width = n * px } end
function X:fillText(t, a, b, mw) t = R.S(t) local x, y, sx, sy, r = at(self, a, b) local w = self:measureText(t).width if mw and w > mw then w = mw end table.insert(self.ops, { "t", x, y, t, self.font, self.textAlign, self.textBaseline, colour(self.fillStyle), w * sx, sy, r, self.globalAlpha }) local q = self.around if q then self.around = nil if q[1] == t and q[2] == a and q[3] == b then local o = self.ops[#self.ops] o[13] = q[4] o[14] = q[5] end end end
-- (an outline: drawn with the letters that follow, at the same place)
function X:strokeText(t, a, b) local _, _, sx = at(self, 0, 0) self.around = { R.S(t), a, b, colour(self.strokeStyle), self.lineWidth * sx } end
-- only the map of the school is ever drawn as a picture (map.luau)
function X:drawImage(img, a, b, w) if type(img) == "table" and img.isMap then local x, y, sx, _, r = at(self, a, b) table.insert(self.ops, { "m", x, y, if w then w / img.width * sx else sx, r }) end end
function X:beginPath() self.path = {} end
function X:moveTo(a, b) local x, y = at(self, a, b) table.insert(self.path, { "m", x, y }) end
function X:lineTo(a, b) local x, y = at(self, a, b) table.insert(self.path, { "l", x, y }) end
function X:quadraticCurveTo(_, _, a, b) self:lineTo(a, b) end
function X:bezierCurveTo(_, _, _, _, a, b) self:lineTo(a, b) end
function X:arc(a, b, r, s, e) local x, y, sx = at(self, a, b) table.insert(self.path, { "c", x, y, r * sx, r * sx, math.abs(e - s), s, e }) end
function X:ellipse(a, b, rx, ry, _, s, e) local x, y, sx, sy = at(self, a, b) table.insert(self.path, { "c", x, y, rx * sx, ry * sy, math.abs(e - s) }) end
function X:roundRect(a, b, w, h, r) local x, y, sx, sy = at(self, a, b) table.insert(self.path, { "q", x, y, w * sx, h * sy, (if type(r) == "table" then r[1] else r or 0) * sx }) end
-- (back to where this part of the path began)
function X:closePath() for i = #self.path, 1, -1 do local p = self.path[i] if p[1] == "m" then if i < #self.path then table.insert(self.path, { "l", p[2], p[3] }) end return end end end
-- (an outline written down as on the web, "M14 31c…")
W.Path2D = { new = function(d) return { d = d } end }
local function follow(x, p) x:beginPath() for _, l in M["lib/gui"].corners(p.d) do for i, q in ipairs(l) do if i == 1 then x:moveTo(q[1], q[2]) else x:lineTo(q[1], q[2]) end end end end
function X:fill(p) if type(p) == "table" then follow(self, p) end if #self.path > 0 then table.insert(self.ops, { "f", table.clone(self.path), colour(self.fillStyle), self.globalAlpha, 0 }) end end
function X:stroke(p) if type(p) == "table" then follow(self, p) end if #self.path > 0 then local _, _, sx = at(self, 0, 0) table.insert(self.ops, { "s", table.clone(self.path), colour(self.strokeStyle), self.globalAlpha, self.lineWidth * sx, if type(self.strokeStyle) == "table" then self.strokeStyle else nil }) end end
local Grad = { __index = { addColorStop = function(g, at, c) g.mean = g.mean or c table.insert(g, c) g.at = g.at or {} table.insert(g.at, at) end } }
function X:createLinearGradient() return setmetatable({}, Grad) end
function X:createRadialGradient() return setmetatable({ round = true }, Grad) end
function X:createPattern() return nil end
W.canvas2d = function(node) local c = node.ctx if not c then c = E.new(node) rawset(node, "ctx", c) end return c end
end
