// Shared materials + static furniture / street props written into a Batcher.
import * as THREE from 'three';
import { M, setDetailTexture, beamGeo } from './builder.js';
import { T, normalOf, facadeRough } from './textures.js';
import { G } from '../core/game.js';

export const MT = {};

export function initMaterials() {
  setDetailTexture(T.detail());
  // facades: glass panes reflect the sky, plaster stays matt; walls get storey AO
  const FAC = { rough: 1, roughMap: facadeRough('window'), normalMap: normalOf(T.facade('window'), 2.5), normalScale: 0.8, ao: true, envI: 1.2 };
  const PL = { rough: 0.9, normalMap: normalOf(T.plaster(), 1.2), normalScale: 0.6, ao: true };
  // corrugated metal sheet roofs
  const MR = { rough: 0.48, metal: 0.45, normalMap: normalOf(T.roof(), 4), normalAlways: true };
  Object.assign(MT, {
    // walls
    limeWin: M('limeWin', { color: 0xb2dc5c, map: T.facade('window'), tile: [4, 3.2], ...FAC }),
    limePlain: M('limePlain', { color: 0xb2dc5c, map: T.plaster(), tile: [2, 2], ...PL }),
    limeVent: M('limeVent', { color: 0xb2dc5c, map: T.facade('vent'), tile: [4, 3.2], ...PL, normalMap: normalOf(T.facade('vent'), 3) }),
    green: M('green', { color: 0x7cc23a, map: T.plaster(), tile: [2, 2], ...PL }),
    creamWin: M('creamWin', { color: 0xf1e7c8, map: T.facade('window'), tile: [4, 3.2], ...FAC }),
    creamPlain: M('creamPlain', { color: 0xf1e7c8, map: T.plaster(), tile: [2, 2], ...PL }),
    whiteWin: M('whiteWin', { color: 0xf3f3ee, map: T.facade('window'), tile: [4, 3.2], ...FAC }),
    white: M('white', { color: 0xf3f3ee, map: T.plaster(), tile: [2, 2], ...PL }),
    blueWin: M('blueWin', { color: 0x9db8e8, map: T.facade('window'), tile: [4, 3.2], ...FAC }),
    bluePlain: M('bluePlain', { color: 0x3a62c9, map: T.plaster(), tile: [2, 2], ...PL }),
    // อาคารศรีธรรมโศก: light blue
    skyWin: M('skyWin', { color: 0x7db4ec, map: T.facade('window'), tile: [4, 3.2], ...FAC }),
    skyPlain: M('skyPlain', { color: 0x7db4ec, map: T.plaster(), tile: [2, 2], ...PL }),
    skyVent: M('skyVent', { color: 0x7db4ec, map: T.facade('vent'), tile: [4, 3.2], ...PL, normalMap: normalOf(T.facade('vent'), 3) }),
    // โรงเรียนวัดไม้เรียง (watschool.js): blue and yellow, as it is
    watBlue: M('watBlue', { color: 0x4a9cf2, map: T.plaster(), tile: [2, 2], ...PL }),
    watWall: M('watWall', { color: 0x84bdf0, map: T.plaster(), tile: [2, 2], ...PL, variation: 0.25, varScale: 0.6 }),
    watSky: M('watSky', { color: 0xc3e0f6, map: T.plaster(), tile: [2, 2], ...PL }),
    watWin: M('watWin', { color: 0x6fb2f5, map: T.facade('window'), tile: [4, 3.2], ...FAC }),
    watBay: M('watBay', { map: T.louvreBay(), tile: [4.75, 3.2], rough: 0.7, normalMap: normalOf(T.louvreBay(), 2), normalScale: 0.7, ao: true }),
    watVent: M('watVent', { color: 0xffcc55, map: T.facade('vent'), tile: [2, 1.6], ...PL, normalMap: normalOf(T.facade('vent'), 3) }),
    watGold: M('watGold', { color: 0xffbe50, map: T.plaster(), tile: [2, 2], ...PL }),
    watRust: M('watRust', { color: 0xd98a62, map: T.plaster(), tile: [2, 2], ...PL }),
    watStone: M('watStone', { color: 0x15171c, rough: 0.25 }),
    watFlag: M('watFlag', { color: 0xf5c81e, side: THREE.DoubleSide }),
    // places that are old or not looked after (places.js)
    grime: M('grime', { map: T.grime(), tile: [4, 2.9], rough: 0.95, normalMap: normalOf(T.plaster(), 1.6), ao: true }),
    roofRust: M('roofRust', { map: T.rust(), tile: [2.2, 2.2], side: THREE.DoubleSide, rough: 0.85, metal: 0.15, normalMap: normalOf(T.roof(), 3), normalAlways: true }),
    doorOld: M('doorOld', { color: 0x9fc0cc, map: T.grime(), tile: [1.7, 2.1], rough: 0.8 }),
    darkHole: M('darkHole', { color: 0x14150f, rough: 1, envI: 0.1 }),
    puddle: M('puddle', { color: 0x2f342c, rough: 0.06, metal: 0.1, transparent: true, opacity: 0.55, envI: 1.4 }),
    gravel: M('gravel', { map: T.gravel(), tile: [2.5, 2.5], rough: 0.97, normalMap: normalOf(T.gravel(), 1.6), variation: 0.15 }),
    weed: M('weed', { map: T.weed(), alphaTest: 0.4, side: THREE.DoubleSide, rough: 0.95, envI: 0.5 }),
    netMesh: M('netMesh', { map: T.net(), alphaTest: 0.35, side: THREE.DoubleSide, rough: 0.9 }),
    trashHeap: M('trashHeap', { map: T.trash(), tile: [1.6, 1.6], rough: 0.95, normalMap: normalOf(T.trash(), 3), variation: 0.2 }),
    creeper: M('creeper', { map: T.creeper(), alphaTest: 0.4, side: THREE.DoubleSide, rough: 0.95, envI: 0.5 }),
    plumPack: M('plumPack', { color: 0x8e1f4f, rough: 0.35 }),
    yellowPlain: M('yellowPlain', { color: 0xffd21f, map: T.plaster(), tile: [2, 2], ...PL }),
    ceiling: M('ceiling', { color: 0xfafafa, map: T.plaster(), tile: [2, 2], ...PL }),
    // floors
    floorTile: M('floorTile', { color: 0xffffff, map: T.tiles('#e8e1cf', '#c7bea6', 4), tile: [1.2, 1.2], rough: 0.32, normalMap: normalOf(T.tiles('#e8e1cf', '#c7bea6', 4), 1.5), ao: true }),
    corridorTile: M('corridorTile', { color: 0xffffff, map: T.tiles('#d9c3a5', '#b49c7a', 4), tile: [1.2, 1.2], rough: 0.4, normalMap: normalOf(T.tiles('#d9c3a5', '#b49c7a', 4), 1.5) }),
    hallFloor: M('hallFloor', { color: 0xffffff, map: T.tiles('#9fb1c4', '#7f91a6', 2), tile: [2, 2], rough: 0.35 }),
    concrete: M('concrete', { map: T.concrete(), tile: [4, 4], rough: 0.92, normalMap: normalOf(T.concrete(), 2.5), ao: true }),
    concreteDark: M('concreteDark', { color: 0xb8b4aa, map: T.concrete(), tile: [3, 3], rough: 0.92, normalMap: normalOf(T.concrete(), 2.5), ao: true }),
    asphalt: M('asphalt', { map: T.asphalt(), tile: [6, 6], rough: 0.85, normalMap: normalOf(T.asphalt(), 1.5) }),
    road: M('road', { map: T.road(), tile: [1, 12], rough: 0.8 }),
    grass: M('grass', { map: T.grass(), color: 0xd6d6b4, tile: [6, 6], rough: 0.95, normalMap: normalOf(T.grass(), 2), normalScale: 0.6, variation: 0.32, envI: 0.6 }),
    dryGrass: M('dryGrass', { map: T.dryGrass(), tile: [6, 6], rough: 0.95, variation: 0.25 }),
    dirt: M('dirt', { map: T.dirt(), tile: [5, 5], rough: 0.95, normalMap: normalOf(T.dirt(), 2), variation: 0.25 }),
    laterite: M('laterite', { map: T.laterite(), tile: [10, 10], rough: 0.95, normalMap: normalOf(T.laterite(), 2.5), variation: 0.2 }),
    track: M('track', { map: T.track(), tile: [3, 3], rough: 0.9, normalMap: normalOf(T.track(), 1.5) }),
    court: M('court', { map: T.courtGreen() }),
    // roofs
    roofGray: M('roofGray', { color: 0xa7adb2, map: T.roof(), tile: [1.6, 1.6], side: THREE.DoubleSide, ...MR }),
    roofTeal: M('roofTeal', { color: 0x9fc2bd, map: T.roof(), tile: [1.6, 1.6], side: THREE.DoubleSide, ...MR }),
    roofMaroon: M('roofMaroon', { color: 0x8e3d2c, map: T.roof(), tile: [1.6, 1.6], side: THREE.DoubleSide, ...MR, metal: 0.25 }),
    roofWhite: M('roofWhite', { color: 0xeef1f3, map: T.roof(), tile: [1.6, 1.6], side: THREE.DoubleSide, ...MR }),
    roofBlue: M('roofBlue', { color: 0x3c5fc0, map: T.roof(), tile: [1.6, 1.6], side: THREE.DoubleSide, ...MR, metal: 0.25 }),
    roofOrange: M('roofOrange', { color: 0xd65a2a, map: T.tileRoof(), tile: [1.2, 1.2], side: THREE.DoubleSide, rough: 0.6, normalMap: normalOf(T.tileRoof(), 3), normalAlways: true }),
    roofRed: M('roofRed', { color: 0xb8342a, map: T.tileRoof(), tile: [1.2, 1.2], side: THREE.DoubleSide, rough: 0.6, normalMap: normalOf(T.tileRoof(), 3), normalAlways: true }),
    roofMaroonTile: M('roofMaroonTile', { color: 0x84301f, map: T.tileRoof(), tile: [1.2, 1.2], side: THREE.DoubleSide, rough: 0.55, normalMap: normalOf(T.tileRoof(), 3), normalAlways: true }),
    solar: M('solar', { map: T.solar(), tile: [2, 2], rough: 0.18, metal: 0.3 }),
    // corrugated metal wall cladding (อาคารอเนกประสงค์) and accent bands
    cladBlue: M('cladBlue', { color: 0x2d6ad8, map: T.cladding(), tile: [0.8, 3], rough: 0.42, metal: 0.35, normalMap: normalOf(T.cladding(), 3), normalAlways: true }),
    turquoise: M('turquoise', { color: 0x2bb3b1, map: T.plaster(), tile: [2, 2], ...PL }),
    roofAsb: M('roofAsb', { color: 0x8e8f8b, map: T.roof(), tile: [0.7, 0.7], side: THREE.DoubleSide, rough: 0.85, metal: 0.05, normalMap: normalOf(T.roof(), 4), normalAlways: true }),
    roofOld: M('roofOld', { color: 0x5d504a, map: T.roof(), tile: [0.7, 0.7], side: THREE.DoubleSide, rough: 0.9, metal: 0.02, normalMap: normalOf(T.roof(), 4), normalAlways: true }), // (ป้าจิ๊บ's: foodshop.js)
    // along the main road (roadside.js)
    brick: M('brick', { color: 0xd9c6be, map: T.brick(), tile: [0.9, 0.6], rough: 0.92, normalMap: normalOf(T.brick(), 2.5) }),
    brickCap: M('brickCap', { color: 0x9a6350, map: T.plaster(), tile: [2, 2], ...PL }),
    lilac: M('lilac', { color: 0xcdb9e6, map: T.plaster(), tile: [2, 2], ...PL }),
    pinkWin: M('pinkWin', { color: 0xe3c0b3, map: T.facade('window'), tile: [4, 3.2], ...FAC }),
    pinkPlain: M('pinkPlain', { color: 0xe3c0b3, map: T.plaster(), tile: [2, 2], ...PL }),
    roofSlate: M('roofSlate', { color: 0x565b66, map: T.tileRoof(), tile: [1.2, 1.2], side: THREE.DoubleSide, rough: 0.7, normalMap: normalOf(T.tileRoof(), 3), normalAlways: true }),
    kioskGreen: M('kioskGreen', { color: 0x4fae63, map: T.cladding(), tile: [0.8, 3], rough: 0.55 }),
    kioskCloth: M('kioskCloth', { color: 0x1f8f6a, rough: 0.9, side: THREE.DoubleSide }),
    lilacDark: M('lilacDark', { color: 0x8f4f9f, map: T.plaster(), tile: [2, 2], ...PL }),
    stoneWall: M('stoneWall', { color: 0xd3cfc4, map: T.plaster(), tile: [2, 2], ...PL }),
    roofSoot: M('roofSoot', { color: 0x4b4a49, map: T.roof(), tile: [0.7, 0.7], side: THREE.DoubleSide, rough: 0.9, metal: 0.02, normalMap: normalOf(T.roof(), 4), normalAlways: true }),
    woodOld: M('woodOld', { color: 0xffffff, map: T.wood([136, 118, 100]), tile: [1.6, 0.9], rough: 0.85 }),
    awningBlue: M('awningBlue', { color: 0x3f7fc6, map: T.roof(), tile: [0.7, 0.7], side: THREE.DoubleSide, rough: 0.6 }),
    umbrellaRed: M('umbrellaRed', { color: 0xc9483f, rough: 0.75, side: THREE.DoubleSide }),
    jarClay: M('jarClay', { color: 0xc9b393, rough: 0.7, side: THREE.DoubleSide }),
    croton: M('croton', { color: 0xa83a2a, rough: 0.8 }),
    beacon: M('beacon', { color: 0xd8261c, emissive: 0xff2a1c, emissiveIntensity: 0.9, keep: true }),
    awningRed: M('awningRed', { color: 0xb5433c, rough: 0.9, side: THREE.DoubleSide }),
    tarpBlack: M('tarpBlack', { color: 0x23262a, rough: 0.6, side: THREE.DoubleSide }),
    umbrella: M('umbrellaBlue', { color: 0x2a5fc4, rough: 0.75, side: THREE.DoubleSide }),
    doorLightBlue: M('doorLightBlue', { color: 0xa8d6e8, rough: 0.55 }),
    doorYellow: M('doorYellow', { color: 0xe0b040, rough: 0.55 }),
    fabricGreen: M('fabricGreen', { color: 0x3aa864, rough: 0.92, side: THREE.DoubleSide, emissive: 0x0c3318, emissiveIntensity: 0.35 }),
    mural: M('mural', { map: T.mural(), rough: 0.9 }),
    porthole: M('porthole', { color: 0x1b3d7a, rough: 0.12, metal: 0.2, envI: 1.6 }),
    // furniture
    wood: M('wood', { map: T.wood(), tile: [1, 1], rough: 0.6, normalMap: normalOf(T.wood(), 1) }),
    woodDark: M('woodDark', { map: T.wood([95, 60, 35]), tile: [1, 1], rough: 0.55 }),
    metal: M('metal', { color: 0x5b6270, rough: 0.45, metal: 0.6 }),
    steel: M('steel', { color: 0xc5cbd2, rough: 0.35, metal: 0.8 }),
    black: M('black', { color: 0x222428 }),
    darkGray: M('darkGray', { color: 0x45484f }),
    red: M('red', { color: 0xc0392b }),
    orange: M('orange', { color: 0xe67e22 }),
    blue: M('blue', { color: 0x1d3fa8 }),
    yellow: M('yellow', { color: 0xffd21f }),
    bronze: M('bronze', { color: 0xb8723a, rough: 0.35, metal: 0.9 }),
    gold: M('gold', { color: 0xe8b630, emissive: 0x3a2800, emissiveIntensity: 0.25, rough: 0.28, metal: 1 }),
    greenDark: M('greenDark', { color: 0x1f6d3a }),
    teal: M('teal', { color: 0x2c8f84 }),
    fabricBlue: M('fabricBlue', { color: 0x2747b0 }),
    curtain: M('curtain', { color: 0x2a4fbf }),
    board: M('board', { map: T.blackboard(['ยินดีต้อนรับสู่ ม.ป.', 'รักสถาบัน ยึดมั่นคุณธรรม', 'นำวิชาการ ประสานชุมชน']) }),
    whiteboard: M('whiteboard', { map: T.blackboard(['คณิตศาสตร์  x² + 2x + 1 = 0', 'วิทยาศาสตร์  F = ma', 'English: Where is the canteen?'], false) }),
    books: M('books', { map: T.books() }),
    screen: M('screen', { color: 0x1b2b44, emissive: 0x1d4f8a, emissiveIntensity: 0.6, rough: 0.15 }),
    mirror: M('mirror', { color: 0xd3e2ea, rough: 0.04, metal: 0.95, envI: 1.7 }),
    glass: M('glass', { color: 0x9fc3d8, transparent: true, opacity: 0.35, rough: 0.05, envI: 1.5 }),
    glassDoor: M('glassDoor', { color: 0x9fbfd4, emissive: 0x2f5f86, emissiveIntensity: 0.25, rough: 0.08, envI: 1.6 }),
    bark: M('barkProp', { map: T.bark(), tile: [1, 2], normalMap: normalOf(T.bark(), 3) }),
    rock: M('rock', { map: T.rock(), tile: [8, 8], rough: 0.95, normalMap: normalOf(T.rock(), 3), variation: 0.2 }),
    flagTex: M('flagTex', { map: T.thaiFlag(), side: THREE.DoubleSide }),
    tattooBoard: M('tattooBoard', { map: T.tattooBoard(), roughness: 0.7 }),
    emblem: M('emblem', { map: T.emblem(), transparent: true, alphaTest: 0.5, side: THREE.DoubleSide }),
    lampOn: M('lampOn', { color: 0xfff3c4, emissive: 0xfff0b0, emissiveIntensity: 0.0, keep: true }),
    paper: M('paperM', { map: T.paper() }),
    potGreen: M('potGreen', { color: 0x3f8f3a }),
    pink: M('pink', { color: 0xe05a9a }),
    marble: M('marble', { color: 0xc4d3c8 }),
    trashBlue: M('trashBlue', { color: 0x2f62d0 }),
    trashGreen: M('trashGreen', { color: 0x3aa655 }),
    trashYellow: M('trashYellow', { color: 0xf2c418 }),
    trashRed: M('trashRed', { color: 0xd23b2f }),
    // the rubbish heap (places.js)
    bagBlack: M('bagBlack', { color: 0x17181c, rough: 0.34, envI: 1.2 }),
    bagWhite: M('bagWhite', { color: 0xdedfe0, rough: 0.4 }),
    bagBlue: M('bagBlue', { color: 0x4a7fc4, rough: 0.4 }),
    bagGreen: M('bagGreen', { color: 0x5f9a4e, rough: 0.4 }),
    bagPink: M('bagPink', { color: 0xd98fae, rough: 0.4 }),
    bottle: M('bottle', { color: 0xa9d3e2, rough: 0.15 }),
    carton: M('carton', { color: 0xa67c4e }),
    rind: M('rind', { color: 0x4f7a35 }),
    rot: M('rot', { color: 0x5a3b22 }),
    dumpEarth: M('dumpEarth', { map: T.dirt(), tile: [1, 1], color: 0x54483a, rough: 0.98 })
  });
  return MT;
}

const signMats = new Map();
export function signMat(text, opts = {}) {
  const key = 'sign:' + text + JSON.stringify(opts);
  if (!signMats.has(key)) signMats.set(key, M(key, { map: T.sign(text, opts), side: THREE.DoubleSide }));
  return signMats.get(key);
}
export function texMat(key, tex, opts = {}) {
  return M('tex:' + key, { map: tex, side: opts.side ?? THREE.FrontSide, transparent: opts.transparent, alphaTest: opts.alphaTest });
}

// ------------------------------------------------------------- furniture --
// All furniture helpers work in the Batcher's current local frame.
// rot: extra yaw; positions are local; y = floor level.
function rotXZ(x, z, rot) { const c = Math.cos(rot), s = Math.sin(rot); return [x * c + z * s, -x * s + z * c]; }
function part(B, m, cx, cz, rot, ox, y, oz, sx, sy, sz, opt = {}) {
  const [dx, dz] = rotXZ(ox, oz, rot);
  B.box(m, cx + dx, y, cz + dz, sx, sy, sz, { rot, cast: opt.cast ?? false, collide: opt.collide, uv: opt.uv });
}

export function studentDesk(B, x, y, z, rot = 0) {
  part(B, MT.wood, x, z, rot, 0, y + 0.72, 0, 0.6, 0.04, 0.45);
  part(B, MT.metal, x, z, rot, -0.27, y + 0.36, 0, 0.04, 0.72, 0.4);
  part(B, MT.metal, x, z, rot, 0.27, y + 0.36, 0, 0.04, 0.72, 0.4);
  part(B, MT.wood, x, z, rot, 0, y + 0.55, 0.05, 0.52, 0.02, 0.32);
  // chair behind (facing +z in local desk frame)
  part(B, MT.wood, x, z, rot, 0, y + 0.44, -0.48, 0.42, 0.04, 0.4);
  part(B, MT.wood, x, z, rot, 0, y + 0.72, -0.68, 0.42, 0.34, 0.03);
  part(B, MT.metal, x, z, rot, -0.19, y + 0.22, -0.48, 0.03, 0.44, 0.36);
  part(B, MT.metal, x, z, rot, 0.19, y + 0.22, -0.48, 0.03, 0.44, 0.36);
  B.collider(x, y + 0.4, z, 0.62, 0.8, 0.5, { rot, tag: 'furn' });
}

export function teacherDesk(B, x, y, z, rot = 0) {
  part(B, MT.woodDark, x, z, rot, 0, y + 0.75, 0, 1.4, 0.05, 0.7);
  part(B, MT.woodDark, x, z, rot, 0, y + 0.37, 0.3, 1.36, 0.74, 0.05);
  part(B, MT.woodDark, x, z, rot, -0.66, y + 0.37, 0, 0.05, 0.74, 0.66);
  part(B, MT.woodDark, x, z, rot, 0.66, y + 0.37, 0, 0.05, 0.74, 0.66);
  part(B, MT.paper, x, z, rot, 0.3, y + 0.79, 0, 0.3, 0.02, 0.22);
  part(B, MT.blue, x, z, rot, -0.3, y + 0.8, 0, 0.25, 0.05, 0.18);
  B.collider(x, y + 0.4, z, 1.42, 0.8, 0.72, { rot, tag: 'furn' });
}

export function officeDesk(B, x, y, z, rot = 0, withPC = true) {
  teacherDesk(B, x, y, z, rot);
  if (withPC) {
    part(B, MT.black, x, z, rot, 0, y + 1.0, 0.15, 0.5, 0.32, 0.03);
    part(B, MT.screen, x, z, rot, 0, y + 1.0, 0.13, 0.46, 0.28, 0.01);
    part(B, MT.black, x, z, rot, 0, y + 0.8, 0.18, 0.08, 0.1, 0.08);
  }
  part(B, MT.black, x, z, rot, 0, y + 0.48, -0.6, 0.5, 0.06, 0.5);
  part(B, MT.black, x, z, rot, 0, y + 0.8, -0.82, 0.5, 0.6, 0.06);
}

export function shelf(B, x, y, z, rot = 0, w = 2, h = 2, d = 0.4) {
  part(B, MT.woodDark, x, z, rot, 0, y + h / 2, 0, w, h, d, { collide: true });
  part(B, MT.books, x, z, rot, 0, y + h / 2, d / 2 + 0.005, w - 0.06, h - 0.06, 0.01);
}

export function cabinet(B, x, y, z, rot = 0, w = 0.9, h = 1.8) {
  part(B, MT.steel, x, z, rot, 0, y + h / 2, 0, w, h, 0.45, { collide: true });
  part(B, MT.darkGray, x, z, rot, 0, y + h / 2, 0.23, 0.02, h - 0.1, 0.01);
}

export function canteenTable(B, x, y, z, rot = 0) {
  part(B, MT.steel, x, z, rot, 0, y + 0.74, 0, 1.8, 0.04, 0.8);
  part(B, MT.metal, x, z, rot, -0.8, y + 0.37, 0, 0.06, 0.74, 0.6);
  part(B, MT.metal, x, z, rot, 0.8, y + 0.37, 0, 0.06, 0.74, 0.6);
  part(B, MT.steel, x, z, rot, 0, y + 0.44, -0.65, 1.8, 0.04, 0.3);
  part(B, MT.steel, x, z, rot, 0, y + 0.44, 0.65, 1.8, 0.04, 0.3);
  part(B, MT.metal, x, z, rot, 0, y + 0.22, -0.65, 1.6, 0.44, 0.04);
  part(B, MT.metal, x, z, rot, 0, y + 0.22, 0.65, 1.6, 0.44, 0.04);
  B.collider(x, y + 0.4, z, 1.8, 0.8, 0.8, { rot, tag: 'furn' });
}

export function bench(B, x, y, z, rot = 0, len = 1.8) {
  part(B, MT.wood, x, z, rot, 0, y + 0.45, 0, len, 0.06, 0.4);
  part(B, MT.metal, x, z, rot, -len / 2 + 0.15, y + 0.22, 0, 0.06, 0.44, 0.36);
  part(B, MT.metal, x, z, rot, len / 2 - 0.15, y + 0.22, 0, 0.06, 0.44, 0.36);
  B.collider(x, y + 0.24, z, len, 0.48, 0.42, { rot, tag: 'furn' });
}

export function stall(B, x, y, z, rot, name, items, color = 'red', show = null) {
  const m = MT[color] || MT.red;
  part(B, MT.steel, x, z, rot, 0, y + 0.45, 0, 2.6, 0.9, 0.8, { collide: true });
  part(B, m, x, z, rot, 0, y + 0.45, 0.405, 2.6, 0.7, 0.01);
  part(B, MT.steel, x, z, rot, 0, y + 0.93, 0, 2.7, 0.06, 0.9);
  // on the counter: pots; or what they sell there
  const on = (m, ox, oy, oz, rTop, rBot, h, seg = 10) => { const [dx, dz] = rotXZ(ox, oz, rot); B.cylinder(m, x + dx, y + oy, z + dz, rTop, rBot, h, seg); };
  for (let i = 0; i < 3; i++) if (!show || (i === 0 && show !== 'tea') || (i === 2 && show === 'noodle')) on(MT.steel, -0.8 + i * 0.8, 1.08, -0.1, 0.2, 0.18, 0.26);
  if (show === 'chicken') { // a glass case with chickens on hooks, a chopping block
    part(B, MT.glass, x, z, rot, 0.72, y + 1.22, 0.12, 0.96, 0.52, 0.36); part(B, MT.steel, x, z, rot, 0.72, y + 1.49, 0.12, 1.0, 0.03, 0.4); part(B, MT.steel, x, z, rot, 0.72, y + 1.43, 0.12, 0.92, 0.014, 0.014);
    for (let i = 0; i < 4; i++) {
      const [dx, dz] = rotXZ(0.38 + i * 0.225, 0.12, rot), m = i % 2 ? MT.bronze : MT.creamPlain;
      B.geo(m, new THREE.SphereGeometry(0.075, 10, 8).scale(0.85, 1.35, 0.8), { lx: x + dx, ly: y + 1.24, lz: z + dz, rot }); on(m, 0.38 + i * 0.225, 1.365, 0.12, 0.018, 0.03, 0.1, 7);
      for (const s of [-1, 1]) on(m, 0.38 + i * 0.225 + s * 0.034, 1.12, 0.12, 0.024, 0.013, 0.11, 7);
    }
    on(MT.wood, -0.18, 0.99, 0.02, 0.17, 0.17, 0.07, 16); part(B, MT.steel, x, z, rot, -0.14, y + 1.032, 0.03, 0.2, 0.008, 0.1); part(B, MT.black, x, z, rot, -0.3, y + 1.034, 0.03, 0.11, 0.022, 0.028);
  } else if (show === 'noodle') { // bowls, a stack of them, chopsticks, jars of chilli and sugar
    for (let i = 0; i < 4; i++) on(MT.white, -0.3, 1.0 + i * 0.028, 0.12, 0.1, 0.055, 0.05, 14);
    for (const ox of [0.0, 0.26]) { on(MT.white, ox, 0.995, 0.16, 0.1, 0.055, 0.06, 14); on(MT.bronze, ox, 1.02, 0.16, 0.088, 0.088, 0.012, 14); on(MT.greenDark, ox + 0.02, 1.03, 0.17, 0.025, 0.03, 0.012, 6); }
    on(MT.red, 0.46, 1.02, 0.2, 0.036, 0.036, 0.12, 10); for (let i = 0; i < 5; i++) on(MT.wood, 0.446 + i * 0.007, 1.12, 0.195 + (i % 2) * 0.014, 0.004, 0.004, 0.2, 4);
    for (const [ox, m] of [[-0.52, MT.red], [-0.43, MT.white]]) on(m, ox, 1.0, 0.24, 0.036, 0.036, 0.08, 10);
  } else if (show === 'tea') { // the urn, tins of milk, glasses of iced tea in a row, the cloth strainer
    on(MT.steel, -0.92, 1.2, -0.06, 0.17, 0.17, 0.48, 16); on(MT.steel, -0.92, 1.47, -0.06, 0.05, 0.17, 0.07, 16); on(MT.black, -0.92, 1.525, -0.06, 0.022, 0.022, 0.04, 8); part(B, MT.bronze, x, z, rot, -0.92, y + 1.05, 0.15, 0.03, 0.03, 0.09);
    for (let i = 0; i < 3; i++) { on(i === 1 ? MT.white : MT.blue, -0.5 + i * 0.1, 1.02, -0.22, 0.042, 0.042, 0.11, 12); on(MT.steel, -0.5 + i * 0.1, 1.078, -0.22, 0.042, 0.042, 0.006, 12); }
    for (let i = 0; i < 6; i++) { const m = [MT.orange, MT.orange, MT.woodDark, MT.orange, MT.plumPack, MT.woodDark][i]; on(MT.glass, 0.02 + i * 0.19, 1.045, 0.2, 0.05, 0.038, 0.17, 12); on(m, 0.02 + i * 0.19, 1.03, 0.2, 0.043, 0.034, 0.125, 10); }
    on(MT.steel, 0.45, 1.05, -0.16, 0.1, 0.085, 0.18, 14); on(MT.paper, 0.45, 1.17, -0.16, 0.085, 0.085, 0.05, 12); on(MT.steel, 0.78, 1.04, -0.16, 0.075, 0.085, 0.15, 14); on(MT.steel, 0.9, 1.07, -0.16, 0.012, 0.018, 0.08, 6);
  }
  // back counter + sign
  part(B, MT.steel, x, z, rot, 0, y + 0.45, -1.4, 2.6, 0.9, 0.6, { collide: true });
  const [sx, sz] = rotXZ(0, 0.46, rot);
  B.plane(signMat(name, { bg: '#c0392b', fg: '#fff', w: 512, h: 128, border: '#ffd21f' }), x + sx, y + 2.35, z + sz, 2.6, 0.62, { rot });
  if (items) {
    const [mx, mz] = rotXZ(0, -1.69, rot);
    B.plane(texMat('menu' + name, T.menuBoard(name, items)), x + mx, y + 1.7, z + mz, 1.6, 1.2, { rot });
  }
  // posts holding the sign
  part(B, MT.metal, x, z, rot, -1.25, y + 1.6, 0.42, 0.06, 1.4, 0.06);
  part(B, MT.metal, x, z, rot, 1.25, y + 1.6, 0.42, 0.06, 1.4, 0.06);
}

export function bed(B, x, y, z, rot = 0) {
  part(B, MT.steel, x, z, rot, 0, y + 0.3, 0, 0.9, 0.6, 1.9, { collide: true });
  part(B, MT.white, x, z, rot, 0, y + 0.62, 0, 0.86, 0.08, 1.86);
  part(B, MT.fabricBlue, x, z, rot, 0, y + 0.66, 0.4, 0.86, 0.04, 1.0);
  part(B, MT.white, x, z, rot, 0, y + 0.7, -0.75, 0.5, 0.1, 0.3);
}

export function sink(B, x, y, z, rot = 0, n = 3) {
  part(B, MT.white, x, z, rot, 0, y + 0.42, 0, n * 0.7, 0.84, 0.55, { collide: true });
  for (let i = 0; i < n; i++) {
    part(B, MT.steel, x, z, rot, (i - (n - 1) / 2) * 0.7, y + 0.85, 0, 0.45, 0.03, 0.35);
    part(B, MT.steel, x, z, rot, (i - (n - 1) / 2) * 0.7, y + 1.0, -0.22, 0.04, 0.3, 0.04);
  }
  part(B, MT.glass, x, z, rot, 0, y + 1.6, -0.27, n * 0.7, 0.8, 0.02);
}

export function toiletStalls(B, x, y, z, rot = 0, n = 3, w = 1.1, d = 1.5) {
  for (let i = 0; i <= n; i++) part(B, MT.blue, x, z, rot, -n * w / 2 + i * w, y + 1.0, 0, 0.05, 2.0, d, { collide: 'wall' });
  for (let i = 0; i < n; i++) {
    const cx = -n * w / 2 + (i + 0.5) * w;
    part(B, MT.white, x, z, rot, cx, y + 0.2, -d / 2 + 0.35, 0.4, 0.4, 0.5);
    // door half-open
    part(B, MT.blue, x, z, rot, cx - 0.2, y + 1.0, d / 2, 0.6, 1.8, 0.04);
  }
}

export function labBench(B, x, y, z, rot = 0, len = 3) {
  part(B, MT.white, x, z, rot, 0, y + 0.43, 0, len, 0.86, 1.2, { collide: true });
  part(B, MT.black, x, z, rot, 0, y + 0.88, 0, len + 0.05, 0.04, 1.25);
  part(B, MT.steel, x, z, rot, 0, y + 0.95, 0, 0.5, 0.1, 0.4);
  part(B, MT.steel, x, z, rot, 0, y + 1.15, 0, 0.04, 0.35, 0.04);
  // beakers
  B.cylinder(MT.glass, x + 0.8, y + 0.98, z, 0.05, 0.05, 0.16, 8);
  B.cylinder(MT.glass, x - 0.8, y + 0.98, z + 0.2, 0.05, 0.05, 0.16, 8);
}

export function computerDesk(B, x, y, z, rot = 0, len = 3, n = 3) {
  part(B, MT.white, x, z, rot, 0, y + 0.74, 0, len, 0.04, 0.7);
  part(B, MT.metal, x, z, rot, -len / 2 + 0.05, y + 0.37, 0, 0.04, 0.74, 0.65);
  part(B, MT.metal, x, z, rot, len / 2 - 0.05, y + 0.37, 0, 0.04, 0.74, 0.65);
  for (let i = 0; i < n; i++) {
    const ox = (i - (n - 1) / 2) * (len / n);
    part(B, MT.black, x, z, rot, ox, y + 1.0, 0.15, 0.5, 0.32, 0.03);
    part(B, MT.screen, x, z, rot, ox, y + 1.0, 0.132, 0.46, 0.28, 0.01);
    part(B, MT.black, x, z, rot, ox, y + 0.77, -0.1, 0.42, 0.02, 0.14);
    part(B, MT.black, x, z, rot, ox, y + 0.47, -0.55, 0.42, 0.05, 0.42);
  }
  B.collider(x, y + 0.4, z, len, 0.8, 0.72, { rot, tag: 'furn' });
}

export function fridge(B, x, y, z, rot = 0) {
  part(B, MT.red, x, z, rot, 0, y + 0.95, 0, 0.75, 1.9, 0.7, { collide: true });
  part(B, MT.glassDoor, x, z, rot, 0, y + 1.0, 0.355, 0.6, 1.5, 0.01);
  part(B, MT.white, x, z, rot, 0, y + 1.8, 0.36, 0.7, 0.18, 0.01);
}

export function productShelf(B, x, y, z, rot = 0, w = 1.8) {
  part(B, MT.white, x, z, rot, 0, y + 0.8, 0, w, 1.6, 0.45, { collide: true });
  const cols = [MT.red, MT.yellow, MT.blue, MT.orange, MT.trashGreen, MT.pink];
  for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) {
    part(B, cols[(r * 2 + i) % cols.length], x, z, rot, -w / 2 + 0.17 + i * (w - 0.3) / 5, y + 0.3 + r * 0.38, 0.165, 0.16, 0.24, 0.18); // (they stand out a little)
  }
}

export function sofaSet(B, x, y, z, rot = 0) {
  part(B, MT.woodDark, x, z, rot, 0, y + 0.4, 0, 2.0, 0.4, 0.8, { collide: true });
  part(B, MT.woodDark, x, z, rot, 0, y + 0.75, -0.35, 2.0, 0.5, 0.15);
  part(B, MT.wood, x, z, rot, 0, y + 0.25, 1.1, 1.2, 0.5, 0.6, { collide: true });
}

export function trashBins(B, x, y, z, rot = 0) {
  const ms = [MT.trashBlue, MT.trashGreen, MT.trashYellow, MT.trashRed];
  ms.forEach((m, i) => {
    const [dx, dz] = rotXZ((i - 1.5) * 0.62, 0, rot);
    B.cylinder(m, x + dx, y + 0.42, z + dz, 0.27, 0.24, 0.84, 10, { cast: true });
    B.cylinder(MT.darkGray, x + dx, y + 0.86, z + dz, 0.29, 0.29, 0.05, 10);
  });
  B.collider(x, y + 0.45, z, 2.5, 0.9, 0.6, { rot, tag: 'furn' });
}

export function ceilingFan(B, x, y, z) {
  B.cylinder(MT.white, x, y - 0.25, z, 0.02, 0.02, 0.5, 6);
  B.cylinder(MT.white, x, y - 0.52, z, 0.12, 0.1, 0.1, 10);
  if (G.world) G.world.fans.push(B.toWorld(x, y - 0.56, z));
}

// The marching band's drums, put away on an open rack `w` wide (user): the big ones stand on their rims
// at the bottom, the drums that hang from a strap in two rows above. Open towards local -z.
export function drumRack(B, x, y, z, w = 2.3, rot = 0, k0 = 0) {
  const at = (ox, oz) => { const [dx, dz] = rotXZ(ox, oz, rot); return [x + dx, z + dz]; };
  const put = (m, g, ox, oy, oz) => { const [q, l] = at(ox, oz); B.geo(m, g, { lx: q, ly: y + oy, lz: l, rot }); };
  const shells = [MT.red, MT.blue, MT.white, MT.teal], D = 0.56, rows = [0.1, 0.84, 1.4];
  for (const s of [-1, 1]) for (const t of [-1, 1]) part(B, MT.metal, x, z, rot, s * (w / 2 - 0.02), y + 0.97, t * (D / 2 - 0.02), 0.04, 1.94, 0.04);
  for (const h of [...rows, 1.93]) part(B, MT.wood, x, z, rot, 0, y + h - 0.015, 0, w, 0.03, D);
  part(B, MT.metal, x, z, rot, 0, y + 1.62, D / 2 - 0.02, w, 0.03, 0.02);
  // a drum: shell, two heads, hoops and the rods between them. `side`: on its rim, a head to the front
  const drum = (m, ox, oy, r, h, side) => {
    const add = (mat, g, along) => { g.translate(0, along, 0); if (side) g.rotateX(Math.PI / 2); put(mat, g, ox, oy, side ? 0 : -0.02); };
    add(m, new THREE.CylinderGeometry(r, r, h, 20), 0);
    for (const t of [-1, 1]) { add(MT.steel, new THREE.CylinderGeometry(r + 0.012, r + 0.012, 0.03, 20), t * (h / 2 - 0.013)); add(m === MT.white ? MT.yellow : MT.white, new THREE.CylinderGeometry(r - 0.012, r - 0.012, 0.006, 20), t * (h / 2 + 0.003)); }
    for (let i = 0; i < 8; i++) { const a = (i + 0.5) * Math.PI / 4, g = new THREE.CylinderGeometry(0.006, 0.006, h - 0.04, 4); g.translate(Math.sin(a) * (r + 0.01), 0, Math.cos(a) * (r + 0.01)); add(MT.steel, g, 0); }
  };
  const strap = (ox, top, r) => { // the strap, thrown over the drum and hanging down in front
    const m = MT.black, box = (sx, sy, sz, dx, dy, dz) => put(m, new THREE.BoxGeometry(sx, sy, sz), ox + dx, top + dy, dz);
    box(0.045, 0.006, r * 1.9, 0.05, 0.012, -0.04); box(0.045, 0.2, 0.006, 0.05, -0.09, -r - 0.045); box(0.075, 0.03, 0.02, 0.05, -0.19, -r - 0.05);
  };
  const n0 = Math.max(1, Math.floor((w - 0.1) / 0.72)), n1 = Math.max(1, Math.floor((w - 0.1) / 0.5)), step = (n, i) => ((i + 0.5) / n - 0.5) * (w - 0.1);
  for (let i = 0; i < n0; i++) drum(shells[(i + k0) % 2 ? 1 : 0], step(n0, i), rows[0] + 0.32, 0.305, 0.36, true);
  for (let i = 0; i < n1; i++) { const r = 0.185; drum(shells[(i + k0) % 4], step(n1, i), rows[1] + 0.16, r, 0.31); strap(step(n1, i), rows[1] + 0.32, r); }
  for (let i = 0; i < n1; i++) { const r = 0.17; drum(shells[(i + k0 + 2) % 4], step(n1, i), rows[2] + 0.12, r, 0.23); strap(step(n1, i), rows[2] + 0.24, r); }
  B.collider(x, y + 0.97, z, w, 1.94, D, { rot, tag: 'furn', walkable: false });
}

export function wallFan(B, x, y, z, rot) {
  part(B, MT.white, x, z, rot, 0, y, 0, 0.35, 0.35, 0.12);
}

export function flagStand(B, x, y, z, rot = 0) {
  B.cylinder(MT.gold, x, y + 1.0, z, 0.02, 0.02, 2.0, 6);
  const [dx, dz] = rotXZ(0.3, 0, rot);
  B.plane(MT.flagTex, x + dx, y + 1.7, z + dz, 0.6, 0.4, { rot });
}

export function pottedPlant(B, x, y, z) {
  B.cylinder(MT.orange, x, y + 0.2, z, 0.25, 0.18, 0.4, 8, { collide: true });
  const g = new THREE.IcosahedronGeometry(0.4, 0);
  B.geo(MT.potGreen, g, { lx: x, ly: y + 0.7, lz: z });
}

// Street lights and power poles give way to a vehicle, so they are drawn by loose.js.
export function lampPost(B, x, y, z, rot = 0, h = 6) {
  const [dx, dz] = rotXZ(0.7, 0, rot), at = B.toWorld(x, y, z);
  G.world.lamps.push([...B.toWorld(x + dx, y + h - 0.3, z + dz)]);
  G.loose.post(...at, B.frame.rot + rot, h, B.collider(x, y + h / 2, z, 0.144, h, 0.144), G.world.lamps.length - 1);
}
// `rot`: the way its arm points (local z)
// `light`: 1 or -1, on which end of its arm a street light hangs out over the road (0: none)
export function powerPole(B, x, y, z, rot = 0, light = 0) {
  const at = B.toWorld(x, y, z), r = B.frame.rot + rot;
  if (light) G.world.lamps.push([at[0] + Math.sin(r) * light * 2.75, at[1] + 7.05, at[2] + Math.cos(r) * light * 2.75, 1]); // (the last: a strong one, high over dark asphalt)
  G.loose.pole(...at, r, B.collider(x, y + 4.5, z, 0.256, 9, 0.256), light);
}

export function spiritHouse(B, x, y, z, rot = 0) {
  B.cylinder(MT.white, x, y + 0.65, z, 0.12, 0.14, 1.3, 8, { collide: true });
  part(B, MT.gold, x, z, rot, 0, y + 1.35, 0, 0.9, 0.1, 0.9);
  part(B, MT.white, x, z, rot, 0, y + 1.65, 0, 0.6, 0.5, 0.6);
  part(B, MT.red, x, z, rot, 0, y + 1.65, 0.3, 0.25, 0.35, 0.01);
  const roof = new THREE.ConeGeometry(0.55, 0.7, 4);
  B.geo(MT.gold, roof, { lx: x, ly: y + 2.25, lz: z, rot: rot + Math.PI / 4 });
  // garlands
  part(B, MT.pink, x, z, rot, 0, y + 1.45, 0.42, 0.6, 0.08, 0.04);
  part(B, MT.yellow, x, z, rot, 0.3, y + 1.43, 0.4, 0.1, 0.1, 0.1);
}

// Golden deity figure on a white pillar (seen in school activity photos)
export function goldenStatue(B, x, y, z, rot = 0) {
  B.box(MT.white, x, y + 1.3, z, 1.1, 2.6, 1.1, { rot, collide: 'wall', cast: true });
  B.box(MT.white, x, y + 2.7, z, 1.3, 0.2, 1.3, { rot });
  B.cylinder(MT.gold, x, y + 3.05, z, 0.35, 0.45, 0.5, 10);
  B.cylinder(MT.gold, x, y + 3.75, z, 0.22, 0.32, 0.9, 10);
  const head = new THREE.SphereGeometry(0.18, 10, 8);
  B.geo(MT.gold, head, { lx: x, ly: y + 4.35, lz: z });
  const crown = new THREE.ConeGeometry(0.13, 0.55, 8);
  B.geo(MT.gold, crown, { lx: x, ly: y + 4.75, lz: z });
  const [ax, az] = rotXZ(0, 0.22, rot);
  B.box(MT.gold, x + ax, y + 3.7, z + az, 0.5, 0.12, 0.14, { rot });
}

export function bulletinBoard(B, x, y, z, rot, title, lines) {
  part(B, MT.woodDark, x, z, rot, 0, y + 1.5, 0, 2.4, 1.4, 0.08, { collide: 'wall' });
  part(B, MT.metal, x, z, rot, -1.0, y + 0.5, 0, 0.08, 1.0, 0.08);
  part(B, MT.metal, x, z, rot, 1.0, y + 0.5, 0, 0.08, 1.0, 0.08);
  const [dx, dz] = rotXZ(0, 0.05, rot);
  B.plane(texMat('bb' + title, T.poster(title, '#ffd21f', lines)), x + dx - Math.cos(rot) * 0.6, y + 1.5, z + dz + Math.sin(rot) * 0.6, 0.85, 1.2, { rot });
  B.plane(texMat('bb2' + title, T.poster('ข่าวสาร ม.ป.', '#7ed957', ['กีฬาสี', 'สอบกลางภาค', 'กิจกรรม 3R'])), x + dx + Math.cos(rot) * 0.5, y + 1.5, z + dz - Math.sin(rot) * 0.5, 0.85, 1.2, { rot });
}

export function waterCooler(B, x, y, z, rot = 0) {
  part(B, MT.steel, x, z, rot, 0, y + 0.55, 0, 1.4, 1.1, 0.5, { collide: true });
  for (let i = 0; i < 3; i++) part(B, MT.darkGray, x, z, rot, -0.45 + i * 0.45, y + 0.9, 0.26, 0.08, 0.08, 0.06);
  part(B, signMat('น้ำดื่ม', { bg: '#1d3fa8', fg: '#fff', w: 256, h: 96 }), x, z, rot, 0, y + 1.25, 0.26, 0.6, 0.22, 0.01);
}

// shoe rack by a classroom door (students leave shoes outside), with a pair or two on the floor
export function shoeRack(B, x, y, z, rot = 0) {
  part(B, MT.woodDark, x, z, rot, -0.42, y + 0.5, 0, 0.04, 1.0, 0.3);
  part(B, MT.woodDark, x, z, rot, 0.42, y + 0.5, 0, 0.04, 1.0, 0.3);
  for (let i = 0; i < 4; i++) part(B, MT.woodDark, x, z, rot, 0, y + 0.12 + i * 0.27, 0, 0.84, 0.03, 0.3);
  for (let i = 0; i < 3; i++) part(B, MT.black, x, z, rot, -0.25 + i * 0.25, y + 0.2 + (i % 2) * 0.27, 0, 0.1, 0.08, 0.24);
  for (const k of [0, 1]) part(B, MT.black, x, z, rot, 0.75 + k * 0.14, y + 0.04, 0.32, 0.1, 0.08, 0.26);
  B.collider(x, y + 0.5, z, 0.9, 1.0, 0.32, { rot, tag: 'furn' });
}
// air-conditioner condenser on an outside wall
export function acUnit(B, x, y, z, rot = 0) {
  part(B, MT.white, x, z, rot, 0, y, 0, 0.82, 0.56, 0.28, { cast: true });
  const [dx, dz] = rotXZ(0.08, 0.145, rot);
  B.geo(MT.black, new THREE.CircleGeometry(0.2, 14), { lx: x + dx, ly: y, lz: z + dz, rot });
  part(B, MT.metal, x, z, rot, 0, y - 0.3, -0.05, 0.86, 0.04, 0.36);
}
// wooden picnic table with black steel frame (along the green building)
export function picnicTable(B, x, y, z, rot = 0) {
  part(B, MT.woodDark, x, z, rot, 0, y + 0.74, 0, 1.8, 0.05, 0.75, { cast: true });
  for (const s of [-1, 1]) part(B, MT.woodDark, x, z, rot, 0, y + 0.45, s * 0.62, 1.8, 0.04, 0.28);
  for (const s of [-1, 1]) {
    part(B, MT.black, x, z, rot, s * 0.75, y + 0.36, 0, 0.05, 0.72, 0.05);
    part(B, MT.black, x, z, rot, s * 0.75, y + 0.42, 0, 0.05, 0.05, 1.4);
    part(B, MT.black, x, z, rot, s * 0.75, y + 0.21, s * 0.6, 0.05, 0.42, 0.05);
    part(B, MT.black, x, z, rot, s * 0.75, y + 0.21, -s * 0.6, 0.05, 0.42, 0.05);
  }
  B.collider(x, y + 0.4, z, 1.8, 0.8, 1.5, { rot, tag: 'furn' });
}
// A plain wooden table (ใต้อาคารขาว, user)
export function woodTable(B, x, y, z, rot = 0, len = 2.2, w = 0.8) {
  part(B, MT.wood, x, z, rot, 0, y + 0.73, 0, len, 0.06, w, { cast: true });
  for (const s of [-1, 1]) {
    part(B, MT.woodDark, x, z, rot, s * (len / 2 - 0.25), y + 0.35, 0, 0.08, 0.7, w - 0.16);
    part(B, MT.woodDark, x, z, rot, s * (len / 2 - 0.25), y + 0.04, 0, 0.12, 0.08, w - 0.04);
  }
  part(B, MT.woodDark, x, z, rot, 0, y + 0.3, 0, len - 0.5, 0.08, 0.05);
  B.collider(x, y + 0.38, z, len, 0.76, w, { rot, tag: 'furn' });
}
// a punch bag on a chain from the ceiling
export function punchBag(B, x, y, z, ceil, color = MT.red) {
  B.cylinder(MT.steel, x, (y + 1.65 + ceil) / 2, z, 0.015, 0.015, ceil - y - 1.65, 5);
  B.cylinder(MT.black, x, y + 1.6, z, 0.17, 0.19, 0.1, 14);
  B.cylinder(color, x, y + 1.05, z, 0.19, 0.19, 1.0, 14, { cast: true });
  B.cylinder(MT.black, x, y + 0.52, z, 0.19, 0.17, 0.06, 14);
  B.collider(x, y + 1.05, z, 0.34, 1.1, 0.34, { walkable: false });
}
// One athlete's poster (the picture is painted from the game's own figure, see
// world/posters.js) in a thin frame; (x, y, z) is its middle, against a wall.
export function medalPoster(B, x, y, z, rot, tex, w = 0.92, h = 1.3) {
  part(B, MT.gold, x, z, rot, 0, y, 0.008, w + 0.06, h + 0.06, 0.016);
  const [dx, dz] = rotXZ(0, 0.022, rot);
  B.plane(texMat('medal' + tex.uuid, tex), x + dx, y, z + dz, w, h, { rot });
}
export function goal(B, x, y, z, rot = 0, w = 5, h = 2.1) {
  part(B, MT.white, x, z, rot, -w / 2, y + h / 2, 0, 0.1, h, 0.1, { collide: 'wall', cast: true });
  part(B, MT.white, x, z, rot, w / 2, y + h / 2, 0, 0.1, h, 0.1, { collide: 'wall', cast: true });
  part(B, MT.white, x, z, rot, 0, y + h, 0, w + 0.1, 0.1, 0.1, { cast: true });
  part(B, MT.glass, x, z, rot, 0, y + h / 2, -1.0, w, h, 0.02);
  part(B, MT.glass, x, z, rot, 0, y + h, -0.5, w, 0.02, 1.0);
}

export function hoop(B, x, y, z, rot = 0) {
  part(B, MT.metal, x, z, rot, 0, y + 1.6, -0.6, 0.12, 3.2, 0.12, { collide: 'wall', cast: true });
  part(B, MT.metal, x, z, rot, 0, y + 3.15, -0.3, 0.08, 0.08, 0.6);
  part(B, MT.white, x, z, rot, 0, y + 3.35, 0, 1.8, 1.05, 0.05, { cast: true });
  part(B, MT.red, x, z, rot, 0, y + 3.2, 0.03, 0.6, 0.45, 0.01);
  const ring = new THREE.TorusGeometry(0.23, 0.02, 6, 16);
  ring.rotateX(Math.PI / 2);
  const [dx, dz] = rotXZ(0, 0.3, rot);
  B.geo(MT.orange, ring, { lx: x + dx, ly: y + 3.05, lz: z + dz });
}

// A volleyball net across x, `w` metres between the posts. One cannot walk through it, only
// stoop under it, and a ball drops off it (game/sports.js).
export function volleyNet(B, x, y, z, w, top = 2.3) {
  for (const s of [-1, 1]) {
    B.cylinder(MT.metal, x + s * w / 2, y + 1.24, z, 0.045, 0.05, 2.48, 10, { cast: true });
    B.cylinder(MT.fabricBlue, x + s * w / 2, y + 0.85, z, 0.1, 0.1, 1.5, 10, { cast: true }); // padded
    B.box(MT.concreteDark, x + s * w / 2, y + 0.05, z, 0.5, 0.1, 0.5, { cast: false });
    B.collider(x + s * w / 2, y + 1.24, z, 0.2, 2.48, 0.2, { walkable: false });
    B.geo(MT.metal, beamGeo([x + s * w / 2, y + 2.4, z], [x + s * (w / 2 + 0.85), y + 0.03, z], 0.014, 0.014), { lx: 0, ly: 0, lz: 0, cast: false });
  }
  const g = new THREE.PlaneGeometry(w - 0.1, 1), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / 0.8, uv.getY(i) / 0.8);
  B.geo(MT.netMesh, g, { lx: x, ly: y + top - 0.5, lz: z, cast: false });
  B.box(MT.white, x, y + top - 0.03, z, w - 0.1, 0.07, 0.016); B.box(MT.white, x, y + top - 0.98, z, w - 0.1, 0.04, 0.014, { cast: false });
  for (const s of [-1, 1]) { B.box(MT.white, x + s * (w / 2 - 0.5), y + top - 0.5, z, 0.05, 0.98, 0.014, { cast: false }); B.cylinder(MT.red, x + s * (w / 2 - 0.5), y + top + 0.1, z, 0.008, 0.008, 1.5, 5, { cast: false }); }
  B.collider(x, y + top - 0.5, z, w, 1.0, 0.06, { walkable: false, tag: 'net' });
}

export function fenceRun(B, x0, z0, x1, z1, y = 0, kind = 'wire') {
  const len = Math.hypot(x1 - x0, z1 - z0);
  const rot = Math.atan2(-(z1 - z0), x1 - x0);
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  if (kind === 'wall') { // the front of the school: a foot and posts of brick, dark steel bars between (Street View)
    B.box(MT.brick, cx, y + 0.1, cz, len, 0.9, 0.2, { rot, collide: 'wall' });
    B.box(MT.brickCap, cx, y + 0.58, cz, len, 0.07, 0.27, { rot });
    B.collider(cx, y + 1.0, cz, len, 2.0, 0.24, { rot, walkable: false });
    const n = Math.max(1, Math.floor(len / 3)), step = len / n, bars = Math.round(step / 0.24);
    for (const h of [0.78, 1.5]) B.box(MT.black, cx, y + h, cz, len, 0.06, 0.05, { rot });
    for (let i = 0; i < n * bars; i++) { const t = (i + 0.5) / (n * bars); B.box(MT.black, x0 + (x1 - x0) * t, y + 1.1, z0 + (z1 - z0) * t, 0.03, 0.98, 0.03, { rot, cast: false }); }
    for (let i = 0; i <= n; i++) {
      const t = i / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t;
      B.box(MT.brick, x, y + 0.7, z, 0.42, 2.0, 0.42, { rot }); B.box(MT.brickCap, x, y + 1.74, z, 0.52, 0.09, 0.52, { rot });
    }
  } else {
    // post by post, so that the wires and what stops you go up and down with the ground
    const n = Math.max(1, Math.floor(len / 2.5)), at = (i) => B.toWorld(x0 + (x1 - x0) * i / n, y, z0 + (z1 - z0) * i / n);
    for (let i = 0; i <= n; i++) {
      const x = x0 + (x1 - x0) * i / n, z = z0 + (z1 - z0) * i / n;
      B.box(MT.concrete, x, y + 0.9, z, 0.12, 1.8, 0.12, { rot });
      if (!i) continue;
      const p = at(i - 1), q = at(i), low = Math.min(p[1], q[1]), high = Math.max(p[1], q[1]);
      for (const [h, d] of [[1.75, 0.04], [1.1, 0.03], [0.45, 0.03]]) B.beamWorld(MT.metal, [p[0], p[1] + h, p[2]], [q[0], q[1] + h, q[2]], d);
      G.physics.add({ x: (p[0] + q[0]) / 2, z: (p[2] + q[2]) / 2, hx: len / n / 2, hz: 0.1, rot: B.frame.rot + rot, minY: low - 0.1, maxY: high + 1.9, walkable: false, tag: 'wire' });
    }
  }
}
