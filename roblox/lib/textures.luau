--!nocheck
-- What is painted on a canvas on the web is kept as a list of what was drawn (canvas.luau) and shown with labels.
return function(R, M, W)
local E = M["lib/textures"]
local THREE = M["lib/three"]
E.FONT = "Kanit"
function E.texFromCanvas(_, c, o) return THREE.CanvasTexture.new(c) end
local glow, flag
E.T = {
  glow = function() if not glow then glow = THREE.Texture.new(nil) glow.kind = "glow" end return glow end,
  thaiFlag = function() if not flag then flag = THREE.Texture.new(nil) flag.kind = "flag" end return flag end
}
end
