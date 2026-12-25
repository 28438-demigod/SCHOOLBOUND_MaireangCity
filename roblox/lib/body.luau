--!nocheck
return function(R, M, W)
local E = M["entities/body"]
local THREE = M["lib/three"]
E.SKIN = M["lib/face"].SKIN
function E.bodyMaterial() return THREE.MeshStandardMaterial.new({}) end
function E.buildBody(_, o, full) return THREE.BufferGeometry.new() end
end
