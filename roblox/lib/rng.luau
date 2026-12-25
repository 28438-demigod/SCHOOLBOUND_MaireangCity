-- The same row of chance numbers as on the web (mulberry32, src/core/util.js), from the same seed.
return function(R, M)
  local E = M["lib/rng"]
  local imul, band, bxor, rshift, bor = R.imul, bit32.band, bit32.bxor, bit32.rshift, bit32.bor
  local Rng = {}
  Rng.__index = Rng
  Rng.__call = function(self)
    local s = band(self.s + 0x6d2b79f5, 0xffffffff)
    self.s = s
    local t = imul(bxor(s, rshift(s, 15)), bor(s, 1))
    t = bxor(t, band(t + imul(bxor(t, rshift(t, 7)), bor(t, 61)), 0xffffffff))
    return bxor(t, rshift(t, 14)) / 4294967296
  end
  function Rng:range(a, b) return a + (b - a) * self() end
  function Rng:int(a, b) return math.floor(a + (b - a + 1) * self()) end
  function Rng:pick(arr) return arr[math.floor(self() * #arr) + 1] end
  function Rng:chance(p) return self() < p end
  E.rng = function(_, seed) return setmetatable({ s = band(seed or 1, 0xffffffff) }, Rng) end
end
