--!nocheck
-- What is painted on a canvas on the web is kept as a list of what was drawn (canvas.luau) and shown with labels.
return function(R, M, W)
local E = M["lib/textures"]
local THREE = M["lib/three"]
E.FONT = "Kanit"
function E.texFromCanvas(_, c, o) return THREE.CanvasTexture.new(c) end
local glows, flag = {}, nil
E.T = {
  glow = function(_, col)
    if type(col) ~= "string" then col = "255,230,150" end local g = glows[col]
    if not g then local r, y, b = string.match(col, "(%d+),(%d+),(%d+)") g = THREE.Texture.new(nil) g.kind = "glow" g.tint = { tonumber(r) / 255, tonumber(y) / 255, tonumber(b) / 255 } glows[col] = g end return g
  end,
  thaiFlag = function() if not flag then flag = THREE.Texture.new(nil) flag.kind = "flag" end return flag end
}
end
