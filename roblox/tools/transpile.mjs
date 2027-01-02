// The web game's modules -> roblox/game/*.luau. Used by build.mjs.
import { readFileSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { posix } from 'node:path';
import { luaStr, Program, Gen, N, S, B, A, O, F, U, X } from './js2luau.mjs';

export const MODULES = ['core/game', 'core/util', 'core/audio', 'core/input', ['world/sky', ['KEYS', 'dayLight']], 'core/physics', 'core/rigid', ['ui/icons', ['ICONS', 'pic', 'SIGNS', 'TINT', 'DOTS', 'art', 'paint']], 'world/nav', ['world/way', ['Way']], ['world/campus', ['BOUNDS', 'MAP', 'roadZAt', 'roadNearest', 'roadLength', 'roadAt', 'P', 'wallZAt']],
  ['entities/body', ['BONES', 'JOINT', 'shoulderX']], 'entities/looks', ['entities/tattoos', ['DESIGNS', 'ZONES']], ['entities/prints', ['PRINT_SHIRT']], 'entities/arms', 'entities/humanoid', 'entities/cast', 'entities/chassis', 'entities/models', 'entities/wreck', 'entities/roll', 'entities/lane', 'entities/vehicle', 'entities/passby', 'entities/runner', 'entities/player', 'entities/skits', 'entities/welders', 'entities/haul', 'entities/firebugs', 'entities/bully', 'entities/raid', 'entities/npc', 'entities/dogs', 'world/loose',
  'game/state', 'game/quiz', 'game/clock', 'game/conduct', 'game/interact', 'game/rings', 'game/repair', 'game/oddities', 'game/sorcerer', 'game/trails', 'game/drops', ['world/nightlights', ['torch']], 'game/banter', 'game/farm', 'game/activities', 'game/roads', 'game/rider', 'game/delivery', 'game/joyride', 'game/fleet', 'game/garage', 'game/folk', 'game/online', 'game/force', 'game/friends', 'game/sports', 'game/bout', 'game/weapons', 'game/talk', 'game/missions',
  'ui/hud', 'ui/menus', 'ui/screens', 'ui/touch', 'ui/wheel', ['main', ['loop', 'title', 'creator', 'startGame', 'useTouch']]];
// written by hand for Roblox (roblox/lib): what the browser and three.js do on the web
const SHIMS = { three: 'three', shapes: 'shapes', rng: 'rng', 'three/examples/jsm/utils/BufferGeometryUtils.js': 'three', 'three/examples/jsm/geometries/RoundedBoxGeometry.js': 'three', 'world/builder': 'builder', 'world/textures': 'textures', 'entities/face': 'face', 'core/render': 'render', 'world/posters': 'textures', 'world/trees': 'builder', 'core/credits.json': '../core/credits', 'core/sounds.json': 'sounds', 'core/packs.json': 'sounds', icons: 'icons' };

const num = [N], pt = [N];
const NUMBERS = 'still nose half top dur phase swingT fallT subT sideStep left right ox oy oz roll lean dmg vx vy ey heal ph k0 dressK k castK'.split(' '); // (numbers, where there are any)
// methods that are written by hand for Roblox (lib/audio.luau)
const DROP = { 'world/way': ['build'], 'core/audio': ['load', 'unpack', 'due', 'init', 'sleep', 'setVolumes', 'still', 'play', 'hum', 'tone', 'noise', 'stopMusic', 'bed'], 'game/activities': ['buildFlag'] };
// and functions (lib/shapes.luau)
const HAND = { 'game/drops': { heap: 'shapes', moneyMat: 'shapes' }, 'entities/humanoid': { bendWrist: 'shapes' }, 'core/util': { rng: 'rng' }, 'ui/icons': { paint: 'icons', art: 'icons' }, 'entities/models': { loft: 'shapes', hull: 'shapes', dent: 'shapes', burn: 'shapes', skin: 'shapes', patch: 'shapes', quad: 'shapes', guard: 'shapes' } };
// what reads differently there: the logo is drawn by gui.luau (a picture would have to be uploaded to Roblox first), and it is always the whole screen
const SAYS = { 'entities/models': [["egg(P, K, 0.05, 0.09, 0.03, s * 0.82, 1.32, 1.36);", "lump(P, K, 0.11, 0.19, 0.05, s * 0.82, 1.32, 1.36); bx(P, '#8fa0ae', 0.084, 0.14, 0.008, s * 0.82, 1.32, 1.333); arch(P, color, s * 0.69, 0.3, 1.02, 0.285, 0.06, 0.034); for (const z of [-1.0]) bx(P, K, 0.16, 0.2, 0.016, s * 0.6, 0.34, z - 0.36);"],
    ["for (const m of [-1, 1]) for (const z of [2.05, -1.55, -2.7]) addWheel(m * 0.92, 0.5, z, 0.5, 0.32);", "for (const m of [-1, 1]) { arch(P, dk, m * 0.98, 0.52, 2.05, 0.56, 0.24, 0.05, 7, 0.1, Math.PI - 0.1); bx(P, dk, 0.3, 0.05, 2.1, m * 0.95, 1.12, -2.12); bx(P, K, 0.3, 0.34, 0.03, m * 0.95, 0.75, -3.32); bx(P, dk, 0.3, 0.4, 0.9, m * 0.85, 0.72, 0.35); bx(P, K, 0.02, 0.9, 0.02, m * 1.045, 1.6, 1.3); bx(P, K, 0.03, 0.04, 0.16, m * 1.05, 1.75, 1.42); for (const z of [2.05, -1.55, -2.7]) add(steel(0.5, 0.32, color, dk), m * 0.92, 0.5, z); }"]],
  'ui/icons': [[/const SIGN = new RegExp[^\n]*\n/, ''], [/export const art = [^\n]*\n/, 'export function art(html) { return html; }\n']], 'ui/screens': [[/<img src="assets\/logo\.png"[^]*?<\/i>'\}\)\)">/, '<img alt="SCHOOLBOUND: MAIREANGCITY">'], ['เล่นแนวนอน · แนะนำให้เปิดเต็มจอ', 'เล่นแนวนอน']],
  'ui/menus': [[/\$\{G\.touch \? `<label><input type="checkbox" id="st-fs"[^]*?<\/label>` : ''\}/, '']] };
// the vehicles: what tools/vehicles.js draws for Roblox takes the place of what models.js draws for the web (whole functions, and whole kinds)
const ownVehicles = (s) => {
  for (const q of readFileSync(new URL('./vehicles.js', import.meta.url), 'utf8').split(/^\/\/= /m).slice(1)) {
    const i = q.indexOf('\n'), [what, name] = q.slice(0, i).trim().split(' '), text = q.slice(i + 1);
    if (what === 'new') { s = s.replace('// ---- a car: hatchback', () => text + '// ---- a car: hatchback'); continue; }
    if (what === 'last') { const a = s.indexOf('{', s.indexOf('\n  } else { // police') + 9) + 1; s = s.slice(0, a) + '\n' + text.trimEnd() + s.slice(s.indexOf('\n  }\n  if (color === PAINT)', a)); continue; }
    const from = what === 'kind' ? s.indexOf(`kind === '${name}'`) : s.indexOf(`\nfunction ${name}(`); if (from < 0) throw new Error('no ' + q.slice(0, i));
    if (what === 'kind') { const a = s.indexOf(') {', from) + 3, rest = s.slice(a), e = rest.search(/\n  } else/); s = s.slice(0, a) + '\n' + text.trimEnd() + rest.slice(e); } else { const e = s.indexOf('\n}\n', from) + 3; s = s.slice(0, from + 1) + text + s.slice(e); }
  }
  return s;
};
const read = (src, n) => (n === 'entities/models' ? ownVehicles : (s) => s)((SAYS[n] || []).reduce((s, [a, b]) => { const t = s.replace(a, b); if (t === s) throw new Error('nothing to change in ' + n + ': ' + a); return t; }, readFileSync(`${src}/${n}.js`, 'utf8')));
// functions whose parameters are all numbers
const NUMERIC = { 'core/util': ['clamp', 'lerp', 'damp', 'smooth', 'angleDiff', 'dampAngle', 'dist2', 'localToWorld', 'fmtMoney', 'fmtTime', 'n', 'h', 'fbm', 'range', 'int'], 'core/physics': ['key', 'query', 'groundAt', 'footing', 'obstacleTop', 'free', 'ceilingAt', 'lineOfSight', 'slab'], 'world/campus': ['roadZAt', 'roadNearest', 'roadAt', 'bow', 'wallZAt'], 'entities/humanoid': ['ss'], 'entities/vehicle': ['ss'] };
export function transpile({ src, out, extern = {}, quiet = false }) {
  const names = MODULES.map((m) => (Array.isArray(m) ? m[0] : m));
  const assert = Object.fromEntries('x y z w h r t rot heading yaw pitch time minute day dt speed health stamina money conduct stars len max min dist hx hz minY maxY price total width height'.split(' ').map((k) => [k, num]));
  const propTypes = { ...extern, ...assert, pos: [O], vel: [O], position: [O], rotation: [O], scale: [O] };
  const prog = new Program({ propTypes: { ...propTypes, ...Object.fromEntries(NUMBERS.map((k) => [k, num])) }, assert: [...Object.keys(assert), ...NUMBERS, 'pos', 'vel', 'position'], sure: [...Object.keys(assert), 'pos', 'vel', 'position'], numeric: NUMERIC, shimMethods: ['set', 'get', 'add', 'has', 'delete', 'clear', 'clone', 'copy'], shimRet: { length: pt, distanceTo: pt, dot: pt, distanceToSquared: pt, lengthSq: pt, getComponent: pt, getX: pt, getY: pt, getZ: pt } });
  for (const m of MODULES) { const [name, keep] = Array.isArray(m) ? m : [m, null]; prog.add(name, read(src, name), { keep, drop: DROP[name], hand: HAND[name] }); }
  const where = (from, at) => { if (SHIMS[from]) return 'lib/' + SHIMS[from]; const p = posix.normalize(posix.join(posix.dirname(at), from)).replace(/\.js$/, ''); if (p === 'entities/body' || p === 'world/campus') return p; if (SHIMS[p]) return posix.normalize('lib/' + SHIMS[p]); if (!names.includes(p)) throw new Error(`${at} needs ${p}`); return p; };
  prog.link(where);
  prog.infer(); prog.tuples();
  // the order in which they run, and which of them need each other both ways
  const deps = new Map(names.map((n) => [n, [...new Set(prog.mods.get(n).imports.map((i) => i.from).filter((f) => prog.mods.has(f)))]]));
  const order = [], state = new Map(), visit = (n) => { if (state.has(n)) return; state.set(n, 1); for (const d of deps.get(n)) visit(d); state.set(n, 2); order.push(n); };
  names.forEach(visit);
  const cyclic = (a, b) => prog.mods.has(b) && order.indexOf(b) >= order.indexOf(a);
  rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
  const files = [];
  for (const n of names) { const code = new Gen(prog, prog.mods.get(n), { cyclic }).module(); const f = n.replace('/', '_') + '.luau'; writeFileSync(`${out}/${f}`, code); files.push([n, f, code.length]); }
  // plain data
  const lua = (v) => (Array.isArray(v) ? `{ ${v.map(lua).join(', ')} }` : v && typeof v === 'object' ? `{ ${Object.entries(v).map(([k, q]) => `[${luaStr(k)}] = ${lua(q)}`).join(', ')} }` : typeof v === 'string' ? luaStr(v) : String(v));
  for (const n of ['core/credits', 'core/sounds']) { const v = JSON.parse(readFileSync(`${src}/${n}.json`, 'utf8')); writeFileSync(`${out}/${n.replace('/', '_')}.luau`, `-- Made from the web game's src/${n}.json by roblox/tools/build.mjs.\nreturn function(R, M) M["${n}"].default = ${Array.isArray(v) ? lua(v) : `R.ord(${lua(v)}, ${luaStr(Object.keys(v).join('|'))})`} end\n`); order.unshift(n); }
  writeFileSync(`${out}/order.json`, JSON.stringify(order));
  return { prog, order, files };
}
if (process.argv[1].endsWith('transpile.mjs')) {
  const root = new URL('../..', import.meta.url).pathname; const t0 = Date.now();
  const { prog, order, files } = transpile({ src: root + 'src', out: root + 'roblox/game' });
  console.log(order.join(' ')); console.log(files.map((f) => `${f[0]} ${f[2]}`).join(', ')); console.log('rounds', prog.rounds, 'ms', Date.now() - t0);
  console.log('globals', [...prog.globals].map((g) => g.join(':')).join(' '));
  const R = prog.report; console.log(R.length, 'notes'); if (process.env.NOTES) writeFileSync(process.env.NOTES, R.join('\n'));
  const nm = (m) => ['N', 'S', 'B', 'A', 'O', 'F', 'U', 'X'].filter((_, i) => m & (1 << i)).join(''); console.log('mixed', [...prog.prop].filter(([k, t]) => t[0] & S && t[0] & N).map(([k, t]) => k + ':' + nm(t[0])).join(' ')); console.log('unknown', [...prog.prop].filter(([k, t]) => t[0] & X && !(t[0] & S && t[0] & N)).map(([k, t]) => k + ':' + nm(t[0])).join(' '));
  console.log('getters', [...prog.getters].map((g) => g + (prog.plainGet.has(g) ? '' : '*')).join(' ')); console.log('tuples', [...prog.tupleM].map((g) => g.join(':')).join(' '));
}
