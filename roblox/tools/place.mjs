// The whole game as one Roblox place: roblox/Schoolbound.rbxlx, made from roblox/{lib,game,world,place}.
import { readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs';

const root = new URL('../..', import.meta.url).pathname, dir = root + 'roblox/';
const xml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const cdata = (s) => `<![CDATA[${s.split(']]>').join(']]]]><![CDATA[>')}]]>`;
const prop = (k, v) => { const [t, x] = v; return t === 'Content' ? `<Content name="${k}">${x ? `<url>${xml(x)}</url>` : '<null></null>'}</Content>` : t === 'source' ? `<ProtectedString name="Source">${cdata(x)}</ProtectedString>` : t === 'Vector3' ? `<Vector3 name="${k}"><X>${x[0]}</X><Y>${x[1]}</Y><Z>${x[2]}</Z></Vector3>` : t === 'color' ? `<Color3 name="${k}"><R>${x[0]}</R><G>${x[1]}</G><B>${x[2]}</B></Color3>` : `<${t} name="${k}">${xml(String(x))}</${t}>`; };
let n = 0;
const item = (cls, name, props = {}, kids = []) => `<Item class="${cls}" referent="R${n++}"><Properties>${prop('Name', ['string', name])}${Object.entries(props).map(([k, v]) => prop(k, v)).join('')}</Properties>${kids.join('')}</Item>\n`;
const SOUNDS = '110682868297770'; // roblox/sounds/Schoolbound_sounds.ogg as it is on Roblox
const BREAKER_PRODUCT = '3758077180'; // the developer product for ปืนหักคอ (50 Robux), made by the map's owner; 0: not for sale
export const VERSION = '61.3'; // (shown on the first page: which file is it that one is playing?)
const LIMIT = 199000; // (a script may not be longer than 200,000 letters)

// The game's own surfaces (drawn by surfaces.py, put on Roblox by upload.sh): one for each of Roblox's materials. They are only
// laid over those once a player's device has really got the pictures (place/client.client.luau). [picture, material, studs a side]
const SURFACES = [['grass', 1280, 11, 1], ['earth', 1360, 15, 1], ['concrete', 816, 19, 0], ['asphalt', 1376, 13, 1], ['plaster', 2310, 17, 0], ['sheet', 256, 15, 0], ['leaves', 1284, 6, 1],
  ['cloth', 1312, 3.4, 1, 1], ['knit', 1312, 3.4, 1, 1], ['leopard', 1312, 2.2, 1, 1], ['skin', 1312, 2.6, 1, 1], ['hair', 1312, 1.5, 1, 1], ['paint', 1088, 9, 1, 1]]; // (the last 1: only where the game asks for it, not for all of that material)
function surfaces() {
  const ids = JSON.parse(readFileSync(dir + 'textures/ids.json', 'utf8')), url = (k) => ['Content', ids[k] ? 'rbxassetid://' + ids[k][0] : ''];
  return [...SURFACES.map(([n, base, size, organic]) => item('MaterialVariant', 'Schoolbound ' + n, { BaseMaterial: ['token', base], ColorMap: url(n), NormalMap: url(n + '_n'), RoughnessMap: url(n + '_r'), MetalnessMap: ['Content', ''], StudsPerTile: ['float', size], MaterialPattern: ['token', organic] })), ...[['Dirt', 'dirt'], ['Shade', 'shade'], ['Blob', 'blob']].map(([k, f]) => item('StringValue', k, { Value: ['string', url(f)[1]] })),
    // (the same once more in words: a game's own script may not read the pictures of a MaterialVariant)
    item('StringValue', 'Surfaces', { Value: ['string', SURFACES.map(([n, base, , , own]) => ['Schoolbound ' + n, base, url(n)[1], url(n + '_n')[1], own ? n : ''].join('|')).join(';')] })];
}
// The shapes of the map (models.mjs) that are on Roblox (models_up.mjs, models.json): lib/scene.luau takes them from here.
function models() {
  const D = JSON.parse(readdirSync(dir + 'world').filter((f) => /^models\d*\.luau$/.test(f)).sort((a, b) => (+a.match(/\d+/) || 0) - (+b.match(/\d+/) || 0)).map((f) => readFileSync(`${dir}world/${f}`, 'utf8').replace(/^return \[=\[|\]=\]\n$/g, '')).join('')), ids = existsSync(dir + 'models.json') ? JSON.parse(readFileSync(dir + 'models.json', 'utf8')) : {}, S = 1 / 0.28;
  const one = (hash, name, size) => (ids[hash] ? [item('MeshPart', String(name), { MeshId: ['Content', 'rbxassetid://' + ids[hash]], InitialSize: ['Vector3', size.map((v) => v * S)], size: ['Vector3', size.map((v) => v * S)], Anchored: ['bool', true], CanCollide: ['bool', false], CanTouch: ['bool', false], CanQuery: ['bool', false], RenderFidelity: ['token', 1], CollisionFidelity: ['token', 2] })] : []);
  return item('Folder', 'Models', {}, [...D.map.flatMap((q, i) => (q[0] ? one(q[0], i + 1, q[12]) : [])), ...[...D.trees, ...D.hills, ...D.rides].flatMap((q) => one(q[0], q[1], q[3]))]);
}
function loadingPage(src) { // with the logo in it: as rectangles, there at once, and the number of its picture, which is finer
  const t = readFileSync(dir + 'game/logo.luau', 'utf8'), [head, whole, ink] = t.slice(t.indexOf('return "') + 8).split('|'), ids = JSON.parse(readFileSync(dir + 'textures/ids.json', 'utf8'));
  return src.replace('__HEAD__', head).replace('__WHOLE__', whole).replace('__INK__', ink).replace('__PICTURE__', ids.logo ? ids.logo[0] : '').replace('__VERSION__', VERSION);
}
export function writePlace() {
  n = 0;
  const mods = [], names = new Set();
  const add = (name, code) => { const len = [...code].length; if (len > LIMIT) throw new Error(`${name} is too long for a script: ${len}`); if (names.has(name)) throw new Error(name + ' twice'); names.add(name); mods.push(item('ModuleScript', name, { Source: ['source', code] })); };
  for (const [d, pre] of [['lib', 'lib_'], ['game', ''], ['world', 'world_']]) for (const f of readdirSync(dir + d).sort()) {
    const s = readFileSync(`${dir}${d}/${f}`, 'utf8');
    if (f.endsWith('.luau')) { const name = f.slice(0, -5); add(d === 'game' && !name.includes('_') && name !== 'main' ? 'game_' + name : pre + name, s); }
    else if (f === 'order.json') add('game_order', `return [==[${s}]==]`);
  }
  // game/* and lib/* that the loader asks for must all be there
  const order = JSON.parse(readFileSync(dir + 'game/order.json', 'utf8')), tail = readFileSync(dir + 'lib/order.luau', 'utf8').match(/"lib\/\w+"/g).map((q) => q.slice(1, -1));
  for (const m of [...order, ...tail, 'lib/rt', 'lib/host', 'lib/order', 'game/style', 'game/words', 'game/logo']) if (!names.has(m.replace('/', '_'))) throw new Error('missing module ' + m);
  const read = (f) => readFileSync(dir + 'place/' + f, 'utf8');
  const out = `<roblox xmlns:xmime="http://www.w3.org/2005/05/xmlmime" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:noNamespaceSchemaLocation="http://www.roblox.com/roblox.xsd" version="4">\n`
    + item('Workspace', 'Workspace', { StreamingEnabled: ['bool', false], FallenPartsDestroyHeight: ['float', -50000] })
    + item('Players', 'Players', { CharacterAutoLoads: ['bool', false] })
    + item('Lighting', 'Lighting', { Technology: ['token', 3], LightingStyle: ['token', 1], PrioritizeLightingQuality: ['bool', true], GlobalShadows: ['bool', true], Brightness: ['float', 1.75], ClockTime: ['float', 9] })
    + item('MaterialService', 'MaterialService', { Use2022MaterialsXml: ['bool', true] }, surfaces()) // (the finer grass, concrete, wood … of Roblox)
    + item('ReplicatedStorage', 'ReplicatedStorage', {}, [item('Folder', 'Schoolbound', {}, [...mods, models(), item('IntValue', 'SoundFile', { Value: ['int64', SOUNDS] }), item('IntValue', 'BreakerProduct', { Value: ['int64', BREAKER_PRODUCT] })])])
    + item('ReplicatedFirst', 'ReplicatedFirst', {}, [item('LocalScript', 'Loading', { Source: ['source', loadingPage(read('loading.client.luau'))] })]) // (runs before the rest of the place has come)
    + item('ServerScriptService', 'ServerScriptService', {}, [item('Script', 'Server', { Source: ['source', read('server.server.luau')] })])
    + item('TextChatService', 'TextChatService', { ChatVersion: ['token', 1], CreateDefaultTextChannels: ['bool', true], CreateDefaultCommands: ['bool', true] })
    + item('StarterGui', 'StarterGui', { ScreenOrientation: ['token', 2], ResetPlayerGuiOnSpawn: ['bool', false] })
    // (empty ones under these names keep Roblox's own camera and walking controls away)
    + item('StarterPlayer', 'StarterPlayer', { EnableMouseLockOption: ['bool', false] }, [item('StarterPlayerScripts', 'StarterPlayerScripts', {}, [
      item('LocalScript', 'Client', { Source: ['source', read('client.client.luau').replace('__VERSION__', VERSION)] }), item('LocalScript', 'PlayerScriptsLoader', { Source: ['source', '-- not used: the game has its own controls\n'] }),
      item('LocalScript', 'RbxCharacterSounds', { Source: ['source', '-- not used\n'] }), item('ModuleScript', 'PlayerModule', { Source: ['source', 'return {}\n'] })])])
    + '</roblox>\n';
  writeFileSync(dir + 'Schoolbound.rbxlx', out);
  return { modules: mods.length, bytes: Buffer.byteLength(out) };
}
if (process.argv[1].endsWith('place.mjs')) console.log(existsSync(dir + 'world') ? writePlace() : 'no world yet: node roblox/tools/build.mjs');
