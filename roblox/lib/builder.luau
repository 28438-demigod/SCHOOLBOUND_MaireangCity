--!nocheck
-- Materials for people, vehicles and things (src/world/builder.js): a colour and how it takes the light.
return function(R, M, W)
local E = M["lib/builder"]
local THREE = M["lib/three"]
E.wind = { value = 0 }
function E.rim(_, g, on) g.rim = R.T(on) end -- (a line round all that is in it: drawn by render.luau)
function E.litMat(_, p, pbr) return THREE.MeshStandardMaterial.new(R.merge({ roughness = 0.8, metalness = 0 }, p, pbr)) end
-- those that loose.luau and the world share by name
local function lit(o) return E.litMat(nil, o) end
E.MT = { metal = lit({ color = "#8d949b", roughness = 0.45, metalness = 0.5 }), lampOn = lit({ color = "#fff4d0", emissive = "#ffe9b0", roughness = 0.4 }), concrete = lit({ color = "#b9b5ab", roughness = 0.95 }) }
end
