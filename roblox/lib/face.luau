--!nocheck
return function(R, M, W)
local E = M["lib/face"]
E.PALE, E.FAIR = "#f2d2b6", "#d9a884"
E.SKIN = R.ord({ light = "#e8b98f", tan = "#c99572", brown = "#b07a55", dark = "#8a5a3c" }, "light|tan|brown|dark")
end
