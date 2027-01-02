-- What is loaded before what: the web game's modules (game: their order, from roblox/game/order.json) and the
-- hand-written ones of roblox/lib in between.
return function(game)
  local before = { ["core/audio"] = { "lib/sheet", "lib/sounds" }, ["entities/body"] = { "lib/shapes" } }
  local after = { ["core/audio"] = { "lib/audio" }, ["entities/body"] = { "lib/body" }, ["entities/arms"] = { "lib/mild" }, ["entities/wreck"] = { "lib/smoke" }, ["game/activities"] = { "lib/flag" }, ["game/trails"] = { "lib/trails" } }
  local list = { "lib/three", "lib/rng", "lib/dom", "lib/canvas", "lib/icons", "lib/builder", "lib/pictures", "lib/face", "lib/textures" }
  for _, n in game do
    for _, q in before[n] or {} do table.insert(list, q) end
    table.insert(list, n)
    for _, q in after[n] or {} do table.insert(list, q) end
  end
  for _, q in { "lib/sign", "lib/gui", "lib/map", "lib/input", "lib/world", "lib/scene", "lib/nature", "lib/merge", "lib/render", "lib/goods", "lib/sky", "lib/net", "lib/boot", "lib/report" } do table.insert(list, q) end
  return list
end
