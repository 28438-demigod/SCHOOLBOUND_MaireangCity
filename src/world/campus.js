// The campus layout of โรงเรียนไม้เรียงประชาสรรค์, measured from satellite
// imagery (see docs/RESEARCH.md). Units: metres. x = east, z = south.
// Origin ≈ 8.45553 N, 99.47645 E (middle of the concrete assembly plaza).
import * as THREE from 'three';
import { G } from '../core/game.js';
import { rng, localToWorld, clamp } from '../core/util.js';
import { Batcher, M, setTerrainTexture, polyGeo, ribbonGeo, stadiumPoints, stadiumRingGeo, loopLineGeo } from './builder.js';
import { NavGraph } from './nav.js';
import { T, normalOf } from './textures.js';
import {
  MT, initMaterials, signMat, texMat, bench, lampPost, powerPole, spiritHouse, goldenStatue, bulletinBoard, goal, hoop,
  fenceRun, trashBins, volleyNet, pottedPlant, waterCooler, acUnit, picnicTable
} from './props.js';
import { shrineSala, petanqueGround, dirtyToilet, oldToilet, rubbishHeap, oldSalas, smallSalas, foldingChair } from './places.js';
import { classroomBlock, hall, shed, openSala, futsalDome, house, waterTower } from './buildings.js';
import { beamGeo } from './builder.js';
import { temple, templeClear, templePads, templeTrees } from './temple.js';
import { watPlan, watPads, watSchool, watTrees } from './watschool.js';
import { shopPlan, shopPads, foodShop, shopTrees } from './foodshop.js';
import { HOME, home, homeClear, homePads, homeTrees } from './home.js';
import { stop } from './songthaew.js';
import { tanpho, tanphoTrees } from './tanpho.js';
import { CROSS } from './way.js';
import { lookout, lookoutPads, lookoutClear, PATH as HILL } from './lookout.js';
import { farmPlan, farmPads, farmClear, farmTrees, buildFarm } from './farm.js';
import { groceryPads, groceryClear, grocery, groceryTrees } from './grocery.js';
import { roadsidePlan, roadsidePads, roadsideClear, roadside, roadsideTrees, onTrack as onTrackUp } from './roadside.js';
import { Loose } from './loose.js';
import { myLine } from '../game/clock.js';
import { Vegetation } from './trees.js';
import { hillMaterial } from './sky.js';
import { Terrain, drapeGeo, terrainSplat, wideLand } from './terrain.js';

const LINE_Z = (i) => -25 + (11 - i) * 2.1; // where a class stands in line: classes 0 to 11 (npc.js CLASSES)
export const BOUNDS = { x0: -150, x1: 376, z0: -160, z1: 175 };
export const MAP = { ...BOUNDS, x1: 452 }; // what the map shows: on past the end of the road, to the far side of วัดไม้เรียง

// Road centreline from the satellite tracing
const ROAD_RAW = [
  [-384, 198], [-313, 130], [-248, 118], [-189, 130], [-118, 148], [-53, 142], [0, 112], [44, 92], [65, 77], [118, 47],
  [165, 21], [236, 15], [313, 12], [360, -6], [390, -41], [402, -100], [405, -159], [416, -219]
];

function catmull(points, segs = 6) {
  const out = [];
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)], p1 = points[i], p2 = points[i + 1], p3 = points[Math.min(points.length - 1, i + 2)];
    for (let s = 0; s < segs; s++) {
      const t = s / segs, t2 = t * t, t3 = t2 * t;
      const f = (a, b, c, d) => 0.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  out.push(points[points.length - 1]);
  return out;
}
export const ROAD = catmull(ROAD_RAW, 8);

export function roadZAt(x) {
  for (let i = 0; i < ROAD.length - 1; i++) {
    const a = ROAD[i], b = ROAD[i + 1];
    if ((x >= a[0] && x <= b[0]) || (x <= a[0] && x >= b[0])) {
      const t = (x - a[0]) / ((b[0] - a[0]) || 1);
      return a[1] + (b[1] - a[1]) * t;
    }
  }
  return 999;
}
// The front wall follows the road; past the bend of the running track it stands
// a little closer to it, so that all the lanes fit inside (user).
const bow = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const wallZAt = (x) => roadZAt(x) - 9.5 + 1.5 * bow(14, 36, x) * (1 - bow(52, 58, x));
// nearest point on road polyline -> {x,z,dist,tx,tz,s}
export function roadNearest(x, z) {
  let best = { dist: Infinity };
  let acc = 0;
  for (let i = 0; i < ROAD.length - 1; i++) {
    const a = ROAD[i], b = ROAD[i + 1];
    const dx = b[0] - a[0], dz = b[1] - a[1];
    const L = Math.hypot(dx, dz);
    let t = ((x - a[0]) * dx + (z - a[1]) * dz) / (L * L);
    t = Math.max(0, Math.min(1, t));
    const px = a[0] + dx * t, pz = a[1] + dz * t;
    const d = Math.hypot(x - px, z - pz);
    if (d < best.dist) best = { x: px, z: pz, dist: d, tx: dx / L, tz: dz / L, s: acc + L * t };
    acc += L;
  }
  return best;
}
export function roadLength() {
  let acc = 0;
  for (let i = 0; i < ROAD.length - 1; i++) acc += Math.hypot(ROAD[i + 1][0] - ROAD[i][0], ROAD[i + 1][1] - ROAD[i][1]);
  return acc;
}
export function roadAt(s) {
  let acc = 0;
  for (let i = 0; i < ROAD.length - 1; i++) {
    const a = ROAD[i], b = ROAD[i + 1];
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (acc + L >= s) {
      const t = (s - acc) / L;
      return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, tx: (b[0] - a[0]) / L, tz: (b[1] - a[1]) / L };
    }
    acc += L;
  }
  const a = ROAD[ROAD.length - 2], b = ROAD[ROAD.length - 1];
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return { x: b[0], z: b[1], tx: (b[0] - a[0]) / L, tz: (b[1] - a[1]) / L };
}

// Key campus coordinates shared with gameplay systems
export const P = {
  plaza: [0, -10],
  flagpole: [-30, -12],
  gateOut: [66.5, 84],
  gateIn: [66, 62],
  track: { x: 8, z: 62, rot: 0.26, L: 46, r0: 22, r1: 30 },
  // อาคาร 1, the green building: 2 storeys, corridor facing the track (user photos)
  mainBld: { x: -4, z: 21.9, rot: 0.26 + Math.PI },
  admin: { x: 32, z: -51, rot: Math.PI },
  dome: { x: -17, z: -50 },          // อาคารอเนกประสงค์ (grey roof, north-west of the plaza)
  srt: { x: -45, z: -10, rot: -Math.PI / 2 + 0.15 }, // อาคารศรีธรรมโศก (maroon roof, behind the flagpole)
  oldWc: { x: -61.5, z: -9.5, rot: -Math.PI / 2 + 0.15 }, // the closed toilet block behind it (user)
  backWc: { x: -51.5, z: -50.5, rot: 0 },  // the students' dirty toilet beside the gym; behind it they eat บ๊วยจอมพลัง (user)
  phra: { x: 35.6, z: 12.9, rot: Math.PI / 2 }, // ศาลาพระ, off the end of อาคาร 1 (user; small square in the satellite image)
  petanque: { x: -51, z: 20, rot: 0.2 },   // six courts south of ศรีธรรมโศก and the old toilets (user)
  petSalas: { id: 'petsalas', name: 'ศาลาข้างลานเปตอง', rot: 0.26, long: true, at: [[15.75, -1, -39.15], [14.68, -1, -35.13]] }, // two big pavilions between the courts and the bins; ครูบอล's red car stands in front of them (user; vehicle.js)
  workshop: { x: 80, z: -5, rot: Math.PI / 2 }, // อาคารการงาน, the green single-storey block beside the drive
  // โรงอาหาร: the old blue building beside the futsal dome (user), level with the
  // lower road like the court (user). Its open side faces that road
  canteen: { x: 60, z: -45.6, rot: 0 },
  garage: { x: 90, z: -14.5, rot: -Math.PI / 2 }, // the motorcycle garage behind อาคารการงาน (user; long white roof in the satellite image)
  sala: { x: 40, z: -3.5, rot: Math.PI / 2 },        // ศาลา (sitting pavilion, red roof)
  redSalas: { id: 'redsalas', name: 'ศาลาเล็กข้างศาลาแดง', x: 40, rot: Math.PI / 2, red: true, at: [[-13.75, -1], [-18.25, -1]] }, // two small ones beside it, open towards the plaza: แก๊งชิมิ are often here (user)
  court: { x: 57.6, z: -6 },            // futsal court under the green fabric dome
  hoopCourt: { x: 30.6, z: -21 },     // basketball hoops on the east side of the plaza
  volley: { x: 15.6, z: -21.5 },      // สนามวอลเลย์ beside it, on the side of the flagpole (user)
  dump: { x: -62.9, z: -33, rot: Math.PI / 2 }, // where all the school's rubbish ends up, to the right of ห้องน้ำร้าง as you face it (user)
  deputy: { x: 99, z: 36, rot: Math.PI / 2 }, // ห้องท่านรองชำนาญ, near the fence (user)
  phra2: { x: 88.5, z: 32.6, rot: -Math.PI / 2 }, // the second ศาลาพระ, in front of it (user)
  salas: { x: 58, z: 13.7 },          // five old pavilions along the walk south of the court (user)
  smallSalas: { x: 10, at: [[-58.4, 1], [-54.2, 1], [-45.8, -1], [-41.6, -1]] }, // between the gym and the white building, clear of the gym's door (user)
  recycle: [63.4, 19.6], // beside the road, not on it
  roadShop: null,
  home: [66.5, 90]
};

// Drop the triangles of a (local-frame, y-up) geometry whose centre fails keep(x, z).
const FLAT = { h: () => 0 };
function clipGeo(geo, keep) {
  const g = drapeGeo(geo, FLAT, 0, 1.2); // fine triangles → clean cut
  const P = g.attributes.position, names = Object.keys(g.attributes);
  const out = Object.fromEntries(names.map((n) => [n, []]));
  for (let i = 0; i < P.count; i += 3) {
    const cx = (P.getX(i) + P.getX(i + 1) + P.getX(i + 2)) / 3, cz = (P.getZ(i) + P.getZ(i + 1) + P.getZ(i + 2)) / 3;
    if (!keep(cx, cz)) continue;
    for (const n of names) { const a = g.attributes[n]; for (let k = 0; k < 3; k++) for (let c = 0; c < a.itemSize; c++) out[n].push(a.array[(i + k) * a.itemSize + c]); }
  }
  const r = new THREE.BufferGeometry();
  for (const n of names) r.setAttribute(n, new THREE.Float32BufferAttribute(out[n], g.attributes[n].itemSize));
  return r;
}

function decalMat(key, opts) {
  const m = M(key, opts);
  m.polygonOffset = true; m.polygonOffsetFactor = -1; m.polygonOffsetUnits = -4;
  return m;
}

export function buildCampus(scene) {
  initMaterials();
  G.loose = new Loose();
  const world = G.world = {
    nav: new NavGraph(),
    rooms: new Map(),
    buildings: [],
    interactables: [],
    fans: [],
    lamps: [],
    map: { polys: [], lines: [], labels: [], far: [], blocks: [] }, // (far: names on the map that goes on to ทานพอ; blocks: the houses of its market)
    lineup: [],
    pickups: [],
    spots: {},
    veg: null
  };
  const B = new Batcher(96);
  const nav = world.nav;
  const R = rng(4242);

  // ----------------------------------------------------------- terrain --
  // Real ground heights (public 30 m elevation model), levelled under the
  // buildings, plaza and track; the road keeps a level cross-section.
  const TR = G.terrain = new Terrain();
  // the gate and main road lie well below the campus (the school is on a hill)
  TR.setValley(ROAD, 5, 14, 58, [-90, -30, 150, 220]);
  TR.setRoad(ROAD, 5.5, 9);
  campusPads(TR);
  const farm = farmPlan(catmull); farmPads(TR, farm); lookoutPads(TR); homePads(TR); // แปลงเกษตร, the top of the hill
  const side = roadsidePlan({ roadNearest, roadZAt }); roadsidePads(TR, side);
  TR.finalize();
  setTerrainTexture(TR.texture(), TR.texRect);
  B.drape = true;
  const mGround = M('terrain', { map: T.grass(), color: 0xd6d6b4, tile: [6, 6], rough: 0.95, normalMap: normalOf(T.grass(), 2), normalScale: 0.6, variation: 0.32, envI: 0.6, keep: true });
  terrainSplat(mGround, T.laterite());
  scene.add(wideLand(TR, mGround)); // (round the road to the market of ทานพอ: way.js)
  scene.add(TR.buildMesh(mGround, G.materialTier === 'low' ? 8 : 5, DRAINS.map((d) => { const e = d.along === 'z'; return { x0: d.x0 - (e ? 0.06 : 0.12), x1: d.x1 + (e ? 0.06 : 0.12), z0: d.z0 - (e ? 0.12 : 0.06), z1: d.z1 + (e ? 0.12 : 0.06) }; })));

  const decal = (pts, mat, y = 0.02, tile = 4, edge = 3) => {
    B.setFrame(0, 0, 0, 0);
    B.geo(mat, drapeGeo(polyGeo(pts, tile), TR, y, edge), { cast: false, noDrape: true });
  };
  const mPlaza = decalMat('plazaDecal', { map: T.concrete(), tile: [4, 4], rough: 0.9, normalMap: normalOf(T.concrete(), 2.5), variation: 0.1, varScale: 0.08 });
  const mDirt = decalMat('dirtDecal', { map: T.dirt(), tile: [5, 5], rough: 0.95, normalMap: normalOf(T.dirt(), 2), variation: 0.25 });
  const mDry = decalMat('dryDecal', { map: T.dryGrass(), tile: [6, 6], rough: 0.95, variation: 0.25 });
  const mRoad = decalMat('roadDecal', { map: T.road(), tile: [1, 12], rough: 0.78, normalMap: normalOf(T.asphalt(), 1.5), variation: 0.12, varScale: 0.1 });
  const mRoadPlain = decalMat('roadPlainDecal', { map: T.asphalt(), tile: [6, 6], rough: 0.85, normalMap: normalOf(T.asphalt(), 1.5), variation: 0.12, varScale: 0.1 });
  const mGravel = decalMat('gravelDecal', { map: T.concrete(), tile: [1.7, 1.7], color: 0xa59b8d, rough: 0.98, normalMap: normalOf(T.asphalt(), 3), variation: 0.3, varScale: 0.25 });
  const mTrack = decalMat('trackDecal', { map: T.track(), tile: [3, 3], rough: 0.9, normalMap: normalOf(T.track(), 1.5), variation: 0.1 });
  const mField = decalMat('fieldDecal', { map: T.grass(), tile: [5, 5], color: 0xcfe6b8, rough: 0.95, normalMap: normalOf(T.grass(), 2), normalScale: 0.6, variation: 0.3, envI: 0.6 });
  const mWhite = decalMat('lineDecal', { color: 0xf4f4f4, keep: true });
  const mShoulder = decalMat('shoulderDecal', { map: T.dirt(), tile: [4, 4], color: 0xe0d0b0, rough: 0.95, variation: 0.2 });

  // concrete assembly plaza (the big concrete yard in the middle)
  // (it reaches out a little where the basketball court ends)
  const plaza = [[-34, -33], [22.2, -33], [22.2, -34.7], [39, -34.7], [39, -33], [41, -33], [41, -24], [46, -24], [46, 12], [26, 13.5], [-34, 29], [-34, 12]];
  decal(plaza, mPlaza, 0.03, 4);
  world.map.polys.push({ pts: plaza, color: '#c9c6bd' });
  // walkway to canteen + dome front + driveway
  // the road in from the gate: level across, and from b4 on the futsal
  // court and the canteen beside it are at its level (user)
  const drive = [[67.93, -62], [72.05, -62], [72.05, 40], [72, 60], [76, 72], [60, 76], [63.5, 60], [66.4, 40], [67.2, 9.5], [67.93, 7.2]];
  decal(drive, mPlaza, 0.07, 4, 1.5); // the drive climbs the hill: drape it finely
  world.map.polys.push({ pts: drive, color: '#c9c6bd' });
  // the way up from it, a road too, between the canteen and the futsal court
  // (user; cracked old asphalt in the user's photo)
  const mOld = decalMat('oldAsphaltDecal', { map: T.asphalt(), tile: [3, 3], color: 0xc9c3b8, rough: 0.92, normalMap: normalOf(T.asphalt(), 1.5), variation: 0.3, varScale: 0.15 });
  const ramp = [[41.1, -28.1], [67.95, -28.1], [67.95, -21.9], [46.1, -21.9], [46.1, -24.1], [41.1, -24.1]];
  // (not under the covers of the drain, which lie level with it)
  const dz = DRAIN.z1 + 0.08, [da, db] = DRAIN.run;
  decal([[41.1, -28.1], [da, -28.1], [da, dz], [db, dz], [db, -28.1], [67.95, -28.1], [67.95, -21.9], [46.1, -21.9], [46.1, -24.1], [41.1, -24.1]], mOld, 0.05, 3, 1.2);
  world.map.polys.push({ pts: ramp, color: '#b9b4ab' });
  // the ground in front of the canteen and the court runs on into the road, and
  // a concrete walk goes along the south side of the court (user)
  const footwalk = [[49.4, 8.25], [67.98, 8.25], [67.6, 11.65], [49.4, 11.65]];
  const canteenYard = [[65.6, -61.2], [67.98, -61.2], [67.98, -28.1], [65.6, -28.1]];
  decal(footwalk, mPlaza, 0.05, 4);
  decal(canteenYard, mPlaza, 0.045, 4);
  decal([[66.6, -21.9], [67.98, -21.9], [67.98, 8.25], [66.6, 8.25]], mPlaza, 0.045, 4);
  world.map.polys.push({ pts: footwalk, color: '#c9c6bd' }, { pts: canteenYard, color: '#c9c6bd' });
  // laterite track to the motorcycle garage behind อาคารการงาน
  const garageLane = [[72, -38], [98, -38], [98, 24], [92.8, 24], [92.8, -33.6], [72, -33.6]];
  decal(garageLane, mDirt, 0.03, 5);
  world.map.polys.push({ pts: garageLane, color: '#b59b74' });
  const lane = [[67.93, -62], [72.05, -62], [71.5, -98], [66, -98]];
  decal(lane, mDirt, 0.025, 5);
  world.map.polys.push({ pts: lane, color: '#b59b74' });
  const parking = [[84, 22], [108, 22], ...[108, 102, 96, 90].map((x) => [x, wallZAt(x) - 0.35]), [84, 52]]; // (as far as the front wall)
  decal(parking, mPlaza, 0.03, 4);
  world.map.polys.push({ pts: parking, color: '#c9c6bd' });
  // dry patch west (towards the quarry)
  decal([[-80, 20], [-55, 22], [-50, 95], [-80, 110]], mDry, 0.015, 6);

  // ---------------------------------------------------------- the road --
  B.setFrame(0, 0, 0, 0);
  const roadGeo = drapeGeo(ribbonGeo(ROAD, 7.2, 12, 0), TR, 0.09, 3);
  B.geo(mRoad, roadGeo, { cast: false, chunk: 'road', noDrape: true });
  const shoulder = ribbonGeo(ROAD, 10.4, 4, 0);
  const suv = shoulder.attributes.uv; for (let i = 0; i < suv.count; i++) suv.setX(i, suv.getX(i) * 2.5);
  B.geo(mShoulder, drapeGeo(shoulder, TR, 0.03, 3), { cast: false, chunk: 'road', noDrape: true });
  world.map.lines.push({ pts: ROAD, width: 8, color: '#5a5a60' });
  TR.way.build(scene, mGround, [mRoad, mRoadPlain]);

  // ----------------------------------------------------- track + field --
  const tk = P.track;
  B.setFrame(tk.x, 0, tk.z, tk.rot);
  const insideFence = (lx, lz) => { const [x, , z] = B.toWorld(lx, 0, lz, true); return z < wallZAt(x) - 0.3; };
  const ring = stadiumRingGeo(tk.L, tk.r0, tk.r1, 24, 3);
  ring.translate(0, 0.045, 0);
  B.geo(mTrack, ring, { cast: false, chunk: 'track' });
  for (let k = 1; k < 8; k++) {
    const lg = loopLineGeo(stadiumPoints(tk.L, tk.r0 + k, 24), 0.07);
    lg.translate(0, 0.05, 0);
    B.geo(mWhite, lg, { cast: false, chunk: 'track' });
  }
  const field = polyGeo(stadiumPoints(tk.L, tk.r0, 24), 5);
  field.translate(0, 0.04, 0);
  B.geo(mField, field, { cast: false, chunk: 'track' });
  // football pitch lines
  const pitch = [[-38, -18], [38, -18], [38, 18], [-38, 18]];
  const pl = loopLineGeo(pitch, 0.12); pl.translate(0, 0.055, 0); B.geo(mWhite, pl, { cast: false, chunk: 'track' });
  const mid = ribbonGeo([[0, -18], [0, 18]], 0.12, 1, 0.055); B.geo(mWhite, mid, { cast: false, chunk: 'track' });
  const circ = []; for (let i = 0; i < 32; i++) { const a = i / 32 * Math.PI * 2; circ.push([Math.cos(a) * 6, Math.sin(a) * 6]); }
  const cl = loopLineGeo(circ, 0.12); cl.translate(0, 0.055, 0); B.geo(mWhite, cl, { cast: false, chunk: 'track' });
  for (const s of [-1, 1]) {
    const box = [[s * 38, -10], [s * 30, -10], [s * 30, 10], [s * 38, 10]];
    const bl = loopLineGeo(box, 0.12); bl.translate(0, 0.055, 0); B.geo(mWhite, bl, { cast: false, chunk: 'track' });
    goal(B, s * 38.3, 0, 0, s > 0 ? -Math.PI / 2 : Math.PI / 2, 5, 2.1);
  }
  world.spots.goals = [B.toWorld(38.3, 0, 0), B.toWorld(-38.3, 0, 0)];
  world.spots.fieldCenter = B.toWorld(0, 0, 0);
  world.spots.penalty = [B.toWorld(27, 0, 0), B.toWorld(-27, 0, 0)];
  // map
  const trackOuter = stadiumPoints(tk.L, tk.r1, 16).map(([x, z]) => localToWorld(tk.x, tk.z, tk.rot, x, z));
  const trackInner = stadiumPoints(tk.L, tk.r0, 16).map(([x, z]) => localToWorld(tk.x, tk.z, tk.rot, x, z));
  world.map.polys.push({ pts: trackOuter, color: '#b8503c' });
  world.map.polys.push({ pts: trackInner, color: '#5f9a45' });
  world.spots.trackOuter = trackOuter; world.spots.trackInner = trackInner;
  // track nav ring
  // (twelve of them have names; the ones between keep the runners in their lane round the bends)
  const ringNodes = [], round = [], bend = 12, named = Array.from({ length: 12 }, (_, i) => { const q = Math.floor(i * 14 / 12); return (q > 6 ? bend + 1 : 0) + (q % 7) * 2; });
  stadiumPoints(tk.L, (tk.r0 + tk.r1) / 2, bend).forEach((p, k) => {
    const [x, z] = localToWorld(tk.x, tk.z, tk.rot, p[0], p[1]), i = named.indexOf(k), id = nav.add(x, 0, z, i < 0 ? null : 'track' + i, 'path');
    round.push(id); if (i >= 0) ringNodes[i] = id;
  });
  nav.chain([...round, round[0]]);
  // which way is outwards from the middle of the field, for keeping to another lane
  world.spots.trackOut = (x, z) => {
    const c = Math.cos(tk.rot), s = Math.sin(tk.rot), u = clamp((x - tk.x) * c - (z - tk.z) * s, -tk.L / 2, tk.L / 2), dx = x - tk.x - u * c, dz = z - tk.z + u * s, l = Math.hypot(dx, dz) || 1;
    return [dx / l, dz / l];
  };
  const fc = nav.add(world.spots.fieldCenter[0], 0, world.spots.fieldCenter[2], 'field', 'path');
  nav.link(fc, ringNodes[3]); nav.link(fc, ringNodes[9]);
  // The field sits ~2.5 m below the buildings (user photos): concrete terraces
  // set into the north bank, a white railing round the track, and steel stairs
  // down the bank where the paths come in.
  B.setFrame(tk.x, 0, tk.z, tk.rot);
  const bankH = -TRACK_Y, bank0 = tk.r1 + 1, bankW = 3.5;
  const nSteps = 5, stand = { x0: -17, x1: 7 };
  for (let i = 0; i < nSteps; i++) {
    const top = bankH * (i + 1) / nSteps, z = -(bank0 + (i + 0.5) * (bankW / nSteps));
    B.box(MT.concrete, (stand.x0 + stand.x1) / 2, (top - 0.4) / 2, z, stand.x1 - stand.x0, top + 0.4, bankW / nSteps + 0.02, { collide: true, tag: 'floor' });
  }
  // openings in the railing: the terraces, plus stairs towards each access path
  const toLocal = (x, z) => { const dx = x - tk.x, dz = z - tk.z, c = Math.cos(tk.rot), s = Math.sin(tk.rot); return [dx * c - dz * s, dx * s + dz * c]; };
  const railR = tk.r1 + 0.6;
  const onOutline = (lx, lz) => { // nearest point + outward normal on the railing outline
    const cx = Math.max(-tk.L / 2, Math.min(tk.L / 2, lx)), dx = lx - cx, d = Math.hypot(dx, lz) || 1;
    return { cx, x: cx + dx / d * railR, z: lz / d * railR, nx: dx / d, nz: lz / d };
  };
  const gaps = [];
  for (const [ax, az] of [[40, 26], [-44, 34]]) {
    const [lx, lz] = toLocal(ax, az);
    const o = onOutline(lx, lz);
    gaps.push(o);
    // Steel stairs up the bank, outward along the normal, fitted to the real
    // ground: steep enough that no step is buried, then a landing to the crest.
    const yaw = Math.atan2(o.nx, o.nz);
    const hAt = (dist) => { const [x, , z] = B.toWorld(o.cx + o.nx * dist, 0, o.nz * dist, true); return TR.h(x, z) - TRACK_Y; };
    let topH = 0, crest = tk.r1 + 5;
    for (let q = tk.r1 + 0.5; q < tk.r1 + 6.5; q += 0.1) topH = Math.max(topH, hAt(q));
    for (let q = tk.r1 + 0.5; q < tk.r1 + 6.5; q += 0.1) if (hAt(q) > topH - 0.12) { crest = q; break; }
    const s0 = tk.r1 + 0.45;
    let slope = topH / (crest - s0);
    for (let q = s0 + 1.2; q < crest; q += 0.1) slope = Math.max(slope, Math.min(topH, hAt(q) + 0.32) / (q - s0));
    const s1 = s0 + topH / slope, n = Math.ceil(topH / 0.2), run = s1 - s0;
    for (let k = 0; k < n; k++) {
      const top = topH * (k + 1) / n, dist = s0 + (k + 0.5) * (run / n);
      B.box(MT.steel, o.cx + o.nx * dist, (top - 0.3) / 2, o.nz * dist, 1.6, top + 0.3, run / n + 0.02, { rot: yaw, collide: true, tag: 'stair' });
    }
    const landing = crest + 0.4 - s1, mid = s1 + landing / 2;
    B.box(MT.steel, o.cx + o.nx * mid, topH - 0.2, o.nz * mid, 1.6, 0.42, landing, { rot: yaw, collide: true, tag: 'stair' });
    for (const side of [-1, 1]) {
      const px = o.cx - o.nz * side * 0.85, pz = o.nx * side * 0.85;
      const a = [o.nx * s0 + px, 1.0, o.nz * s0 + pz], b = [o.nx * s1 + px, topH + 1.0, o.nz * s1 + pz], e = [o.nx * (crest + 0.4) + px, topH + 1.0, o.nz * (crest + 0.4) + pz];
      B.geo(MT.steel, beamGeo(a, b, 0.06, 0.06), { lx: 0, ly: 0, lz: 0 });
      B.geo(MT.steel, beamGeo(b, e, 0.06, 0.06), { lx: 0, ly: 0, lz: 0 });
      for (const q of [a, b, e]) B.box(MT.steel, q[0], q[1] - 0.5, q[2], 0.06, 1.0, 0.06);
    }
    o.foot = s0 - 0.35; o.base = s0 + 0.05; o.head = s1; o.crest = crest + 0.8;
  }
  // where people walk on and off the two flights
  world.spots.bankStairs = gaps.map((o) => ['foot', 'base', 'head', 'crest'].map((k) => { const [x, , z] = B.toWorld(o.cx + o.nx * o[k], 0, o.nz * o[k], true); return [x, z]; }));
  { // the bank beside the eastern stairs, where ครูทวีพร slides down
    const o = gaps[0], at = (dist, side) => { const [x, , z] = B.toWorld(o.cx + o.nx * dist - o.nz * side, 0, o.nz * dist + o.nx * side, true); return [x, 0, z]; };
    const pts = { top: at(o.crest, 2.1), bottom: at(bank0 + 0.2, 2.1), stairFoot: at(o.foot, 0), stairTop: at(o.crest, 0) };
    for (const k in pts) pts[k][1] = TR.h ? TR.h(pts[k][0], pts[k][2]) : 0;
    world.spots.slide = pts;
  }
  const inGap = (lx, lz) => {
    if (lz < 0 && lx > stand.x0 + 0.5 && lx < stand.x1 - 0.5 && Math.abs(lz + railR) < 1) return true;
    return gaps.some((g) => Math.hypot(lx - g.x, lz - g.z) < 1.2);
  };
  const outline = stadiumPoints(tk.L, railR, 40);
  const rail = (x0, z0, x1, z1) => { // one straight run of railing
    const len = Math.hypot(x1 - x0, z1 - z0);
    if (len < 0.2) return;
    const yaw = Math.atan2(-(z1 - z0), x1 - x0), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
    B.box(MT.steel, mx, 0.98, mz, len + 0.04, 0.05, 0.05, { rot: yaw });
    B.box(MT.steel, mx, 0.1, mz, len + 0.04, 0.04, 0.04, { rot: yaw });
    B.collider(mx, 0.6, mz, len, 1.2, 0.15, { rot: yaw, walkable: false });
    const nb = Math.max(1, Math.round(len / 0.3));
    for (let k = 0; k <= nb; k++) {
      const t = k / nb, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t;
      if (k % 8 === 0 || k === nb) B.box(MT.white, x, 0.56, z, 0.11, 1.12, 0.11, { cast: true });
      else B.box(MT.white, x, 0.54, z, 0.03, 0.88, 0.03);
    }
  };
  for (let i = 0; i < outline.length; i++) {
    const [ax, az] = outline[i], [bx, bz] = outline[(i + 1) % outline.length];
    const len = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(len / 0.5));
    let run = null;
    for (let k = 0; k <= n; k++) {
      const t = k / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t;
      const ok = k < n && !inGap(x, z) && insideFence(x, z);
      if (ok && !run) run = [x, z];
      if ((!ok || k === n) && run) { rail(run[0], run[1], x, z); run = null; }
    }
  }

  // -------------------------------------------------------- buildings --
  const eng = (n) => ({ w: 8, name: 'ห้องภาษาอังกฤษ ' + n, type: 'class', id: 'eng' + n, own: true, ac: true });
  const com = (n) => ({ w: 8, name: 'ห้องคอมพิวเตอร์ ' + n, type: 'computer', id: n > 1 ? 'computer' + n : 'computer', ac: true });
  // อาคาร 1 — the green building (user photos + the user's room list): two
  // storeys, the open corridor faces the track. Rooms run east → west, from the
  // ศาลาพระ end. That end of the ground floor is open, with stairs up, a toilet
  // behind them and murals; then the library, which has taken over the classroom
  // next to it and has computers at its far end; then a way through to the plaza,
  // the Thai dance room and the music room. Upstairs the order is the user's.
  const main = classroomBlock(B, {
    id: 'b1', name: 'อาคาร 1', ...P.mainBld, floors: 2, wall: 'lime', roofMat: MT.roofGray, colMat: MT.green,
    corW: 3.0, roomD: 9, overhang: 2.4, roofH: 1.8, shoeRacks: true,
    stairs: { left: 'open', right: 'toilet' }, ownWidths: true,
    rooms: [
      [{ w: 8, type: 'open' }, { w: 32, name: 'ห้องสมุด', type: 'library', id: 'library', desk: true, doors: [14.5, 29.6], bigSign: ['ห้องสมุด', 'โรงเรียนไม้เรียงประชาสรรค์'] },
        { w: 8, type: 'passage' }, { w: 8, name: 'ห้องนาฏศิลป์', type: 'music', id: 'dance' }, { w: 8, name: 'ห้องดนตรี', type: 'music', id: 'music' }],
      [{ w: 8, name: 'ห้องวิชาการ', type: 'teachers', id: 'academic', ac: true }, eng(1), com(1), com(2), eng(2),
        { w: 8, name: 'ห้องเคมี', type: 'lab', id: 'lab', own: true }, { w: 8, name: 'ห้องชีววิทยา', type: 'lab', id: 'biolab', own: true }, eng(3)]
    ]
  });
  dressGreenBuilding(B, main);
  // the white building beside the gym (user): four storeys, three rooms on each. The
  // ground floor is open; the stairs are at the gym's end (its left as you face it),
  // with wooden tables and benches next to them. The rooms are listed here from the
  // far end to the stairs, so the user's "first room" is the last of each row.
  const math = (id, who) => ({ w: 34 / 3, name: 'ห้องคณิตศาสตร์ ' + who, type: 'class', id, own: true });
  const admin = classroomBlock(B, {
    id: 'b2', name: 'อาคารขาว', ...P.admin, floors: 4, wall: 'white', roofMat: MT.roofGray, colMat: MT.white, mapColor: '#f4f4f0',
    stairs: { left: false, right: true }, ownWidths: true, colW: Array(6).fill(34 / 6),
    rooms: [
      [{ w: 34 / 3, type: 'under' }, { w: 34 / 3, type: 'under', tables: true }, { w: 34 / 3, type: 'under', tables: true }],
      [math('math1', 'ครูกบ'), { w: 34 / 3, name: 'ห้องพักครู', label: 'ห้องพักครู (อาคารขาว)', type: 'office', id: 'staff2', names: ['ครูกบ', 'ครูพิณ', 'ครูอ้อย', 'ครูพัช'] }, { w: 34 / 3, name: 'ห้องพยาบาล', type: 'nurse', id: 'nurse' }],
      [math('math2', 'ครูตี่'), { w: 34 / 3, name: 'ม.4/1', type: 'class', id: 'm41', medals: true }, { w: 34 / 3, name: 'ห้องฟิสิกส์ ครูพิณ', type: 'lab', id: 'physics', physics: true, own: true }],
      [math('math3', 'ครูวะ'), { w: 34 / 3, name: 'ห้องวิทยาศาสตร์ ครูออย', type: 'lab', id: 'science', own: true }, { w: 34 / 3, name: 'ห้องศิลปะ ครูอ้อย', type: 'class', id: 'art', art: true, own: true }]
    ]
  });
  // อาคารศรีธรรมโศก, the blue building behind the flagpole: corridors facing the
  // plaza, Thai hip-and-gable roof, light blue walls with yellow trim (user, 2018
  // video). The ground floor is one open hall; the stairs are on the right as you
  // face it, with the stage next to them, and the rooms run from them (user).
  const room = (w, id, name, o = {}) => ({ w, name, type: 'class', id, own: true, ...o });
  classroomBlock(B, {
    id: 'b6', name: 'อาคารศรีธรรมโศก', ...P.srt, floors: 4, wall: 'sky', colMat: MT.skyPlain, mapColor: '#6fb0ea',
    roofType: 'thai', roofMat: MT.roofMaroonTile, bandMat: MT.turquoise, gableMat: MT.turquoise, trimMat: MT.yellowPlain,
    railMat: MT.yellowPlain, endMat: MT.yellowPlain, emblem: true, frontSign: true, corW: 2.8, roomD: 8,
    stairs: { left: true, right: false }, ownWidths: true, colW: Array(4).fill(7.95),
    rooms: [
      [{ w: 7.95, type: 'under', stage: true }, { w: 7.95, type: 'under' }, { w: 7.95, type: 'under' }, { w: 7.95, type: 'under' }],
      [{ w: 6.6, name: 'ห้องผู้อำนวยการ', type: 'director', id: 'director', ac: true }, { w: 9.6, name: 'ห้องพักครู', label: 'ห้องพักครู (ตึกฟ้า)', type: 'teachers', id: 'office', names: ['ครูแจง', 'ครูแต๋น', 'ครูดล', 'ครูจ๊ะ', 'ทะเบียน · เบิ้ม', 'ทะเบียน · บิ๊ก'] },
        room(7.8, 'thai1', 'ห้องภาษาไทย ครูแต๋น'), room(7.8, 'thai2', 'ห้องภาษาไทย ครูดล')],
      [room(10.6, 'thai3', 'ห้องภาษาไทย ครูจ๊ะ'), room(10.6, 'health', 'ห้องสุขศึกษา ครูปอ'), room(10.6, 'social1', 'ห้องสังคมศึกษา ครูธง')],
      [room(10.6, 'social2', 'ห้องสังคมศึกษา ครูบุ๋ม'), room(10.6, 'eng4', 'ห้องภาษาอังกฤษ ครูแจง'), { w: 10.6, name: 'ห้องเก็บของ', type: 'store', id: 'supply' }]
    ]
  });
  // the long single-storey block behind it: toilets that have been closed for years (user)
  oldToilet(B, { id: 'b3', name: 'ห้องน้ำร้าง', ...P.oldWc, w: 35, d: 11 });
  rubbishHeap(B, P.dump);
  // อาคารการงาน (user): the green single-storey block beside the entrance drive; its
  // rooms are listed from the right as you face it
  const work = (n) => ({ w: 10, name: 'ห้องการงานอาชีพ ' + n, type: 'workshop', id: 'career' + n });
  const ws = classroomBlock(B, {
    id: 'b4', name: 'อาคารการงาน', ...P.workshop, floors: 1, wall: 'lime', roofMat: MT.roofGray, colMat: MT.green,
    rooms: [[{ w: 10, name: 'ห้องการงาน ครูศรีธรรมโศกราช', type: 'workshop', id: 'home-ec', own: true }, { w: 8, name: 'ห้องพักครู', label: 'ห้องพักครู (ตึกการงาน)', type: 'office', id: 'staff4', names: ['ครูศรีธรรมฯ', 'ครูเอฟ', 'ครูออย'] },
      { w: 10, name: 'ห้องชกมวย ครูปอ', type: 'boxing', id: 'boxing' }, { w: 8, name: 'ห้องเก็บอุปกรณ์กีฬา', type: 'sports', id: 'sports' }, work(1), work(2)]]
  });
  // โรงอาหาร: the old blue building beside the futsal court (user), level with
  // the road: blue back wall with doors, asbestos roof
  const canteen = hall(B, {
    id: 'canteen', name: 'โรงอาหาร', kind: 'canteen', ...P.canteen, w: 12, d: 30, eave: 3.4, roofH: 1.5,
    roofMat: MT.roofAsb, colMat: MT.bluePlain, floorMat: MT.floorTile, mapColor: '#5d7fd0', backWall: {}
  });
  // the motorcycle garage behind it: a long open shed under a white roof (user)
  shed(B, { id: 'garage', name: 'โรงรถมอเตอร์ไซค์', ...P.garage, w: 35, d: 5.4, sign: 'โรงรถมอเตอร์ไซค์' });
  retainingWalls(B); for (const d of DRAINS) openDrain(B, d);
  // broken concrete blocks along the edge of the way up (user photo)
  for (const [x, z, r, t] of [[65.4, -22.35, 0.1, 0.25], [63.3, -22.3, -0.15, -0.35], [60.6, -22.4, 0.2, 0.2]]) {
    B.setFrame(x, 0, z, r);
    B.box(MT.concrete, 0, 0.15, 0, 1.2, 0.35, 0.6, { rot: 0, collide: true });
    B.geo(MT.concreteDark, new THREE.BoxGeometry(0.8, 0.25, 0.5).rotateZ(t), { lx: 0.1, ly: 0.42, lz: 0.05 });
  }
  // อาคารอเนกประสงค์: enclosed hall — blue corrugated walls in a yellow frame,
  // round windows, low light roof (2018 video)
  const dome = hall(B, {
    id: 'dome', name: 'อาคารอเนกประสงค์', kind: 'dome', x: P.dome.x, z: P.dome.z, w: 48, d: 25, eave: 6, roofH: 2.2, roofMat: MT.roofWhite, colMat: MT.yellowPlain, mapColor: '#3f78d8',
    enclosed: { door: (sd, i) => (sd.along === 'x' && sd.out > 0 && (i === 1 || i === 4 || i === 5 || i === sd.n - 2)) || (sd.along === 'z' && i === Math.floor(sd.n / 2)) }
  });
  // ห้องท่านรองชำนาญ: his office near the fence, where ลุงยาม rests too, with a
  // second ศาลาพระ in front (user)
  const deputy = classroomBlock(B, {
    id: 'b7', name: 'ห้องท่านรองชำนาญ', ...P.deputy, floors: 1, wall: 'pink', roofMat: MT.roofWhite, colMat: MT.white, corW: 2.2, roomD: 6, mapColor: '#e3c0b3',
    rooms: [[{ w: 9, name: 'ห้องท่านรองชำนาญ', type: 'director', id: 'deputy', ac: true, bigSign: ['ห้องท่านรองชำนาญ', 'รองผู้อำนวยการโรงเรียน'] }]]
  });
  { // the compressor of the deputy's air conditioner, on the blank wall towards the road (user: oddities.js)
    B.setFrame(P.deputy.x, 0, P.deputy.z, P.deputy.rot);
    const x = -4.72, z = 1.7; acUnit(B, x, 0.66, z, -Math.PI / 2); B.collider(x, 0.5, z, 0.36, 1.0, 0.9, { walkable: false });
    for (const s of [-0.36, 0.36]) B.box(MT.metal, x, 0.17, z + s, 0.3, 0.34, 0.05, { cast: false }); B.box(MT.white, -4.54, 1.75, z + 0.36, 0.07, 1.9, 0.07, { cast: false }); B.box(MT.white, -4.54, 0.86, z + 0.38, 0.12, 0.07, 0.07, { cast: false });
    world.spots.comp = { at: B.toWorld(-5.5, 0, z), stand: B.toWorld(-5.42, 0.02, z), fan: B.toWorld(x - 0.152, 0.66, z + 0.08), h: P.deputy.rot + Math.PI / 2 };
  }
  shrineSala(B, { id: 'phra2', name: 'ศาลาพระ', ...P.phra2 });
  waterTower(B, -58, -40, 'mushroom');
  shrineSala(B, { id: 'phra', name: 'ศาลาพระ', ...P.phra });
  dirtyToilet(B, { id: 'backwc', name: 'ห้องน้ำข้างโรงยิม', ...P.backWc });
  petanqueGround(B, P.petanque);
  const petSalas = smallSalas(B, P.petSalas);
  oldSalas(B, P.salas);
  // four little salas in the gap between the gym and the white building (user)
  const small = smallSalas(B, P.smallSalas);
  foldingChair(B, 26.8, 36.8, Math.PI - 0.15);
  // ศาลาแดง: open sitting pavilion east of the plaza (what used to be drawn as toilets); แก๊งชาย and แก๊งหญิง of ม.6/2 sit here (user)
  openSala(B, { id: 'sala', name: 'ศาลาแดง', label: 'ศาลาแดงหน้าอาคารเขียว', ...P.sala, w: 12, d: 5, roofMat: MT.roofRed, table: true });
  const redSalas = smallSalas(B, P.redSalas);

  // recycling station (ธนาคารขยะ 3R)
  world.spots.recycle = P.recycle;
  B.setFrame(P.recycle[0], 0, P.recycle[1], 0);
  B.box(MT.concrete, 0, 0.06, 0, 6, 0.12, 4, { collide: true, tag: 'floor' });
  for (const sx of [-1, 1]) B.box(MT.metal, sx * 2.8, 1.4, 1.8, 0.1, 2.8, 0.1);
  B.box(MT.roofTeal, 0, 2.6, 0.4, 6.4, 0.06, 4.4, { cast: true });
  trashBins(B, 0, 0.12, 1.2, 0);
  B.plane(signMat('ธนาคารขยะ 3R', { bg: '#3aa655', fg: '#fff', w: 512, h: 128, sub: 'Reduce • Reuse • Recycle' }), 0, 2.0, 1.95, 3, 0.75, { rot: Math.PI });
  B.plane(signMat('ธนาคารขยะ 3R', { bg: '#3aa655', fg: '#fff', w: 512, h: 128, sub: 'Reduce • Reuse • Recycle' }), 0, 2.0, -1.6, 3, 0.75);

  // สนามฟุตซอล: the green court is a football court under a thin green fabric dome
  futsalDome(B, { id: 'futsal', name: 'สนามฟุตซอล', x: P.court.x, z: P.court.z, w: 18, d: 26 });
  // basketball hoops on the east side of the plaza
  B.setFrame(P.hoopCourt.x, 0, P.hoopCourt.z, 0);
  hoop(B, 0, 0, -12.6, 0);
  hoop(B, 0, 0, 12.6, Math.PI);
  for (const s of [-1, 1]) {
    B.box(mWhite, s * 7, 0.05, 0, 0.08, 0.005, 26);
    B.box(mWhite, 0, 0.05, s * 13, 14, 0.005, 0.08);
    B.box(mWhite, 0, 0.05, s * 7.2, 4.9, 0.005, 0.08);
    for (const t of [-1, 1]) B.box(mWhite, t * 2.45, 0.05, s * 10.1, 0.08, 0.005, 5.8);
  }
  B.box(mWhite, 0, 0.05, 0, 14, 0.005, 0.08);
  world.spots.hoops = [B.toWorld(0, 3.05, -12.3), B.toWorld(0, 3.05, 12.3)];
  bench(B, -8.3, 0, 9.6, Math.PI / 2, 1.8);
  world.map.labels.push({ x: P.hoopCourt.x, z: P.hoopCourt.z, text: 'แป้นบาส' });
  { // สนามวอลเลย์ beside it (user): 9 by 18 metres, painted on the concrete, the net across the middle
    const { x, z } = P.volley, hw = 4.5, hl = 9, mBlue = decalMat('volleyDecal', { map: T.concrete(), tile: [4, 4], color: 0x5f93bd, rough: 0.9, normalMap: normalOf(T.concrete(), 2), variation: 0.16, varScale: 0.1 });
    decal([[x - hw, z - hl], [x + hw, z - hl], [x + hw, z + hl], [x - hw, z + hl]], mBlue, 0.036, 4);
    B.setFrame(x, 0, z, 0);
    for (const s of [-1, 1]) {
      B.box(mWhite, s * hw, 0.05, 0, 0.07, 0.006, hl * 2 + 0.07, { cast: false }); // sides, ends, attack lines
      for (const q of [hl, 3]) B.box(mWhite, 0, 0.05, s * q, hw * 2, 0.006, 0.07, { cast: false });
    }
    B.box(mWhite, 0, 0.05, 0, hw * 2, 0.006, 0.07, { cast: false });
    volleyNet(B, 0, 0, 0, hw * 2 + 1);
    world.map.lines.push({ pts: [[x - hw, z - hl], [x + hw, z - hl], [x + hw, z + hl], [x - hw, z + hl], [x - hw, z - hl]], width: 0.35, color: '#3f7fb0' }, { pts: [[x - hw, z], [x + hw, z]], width: 0.5, color: '#ffffff' });
    world.map.labels.push({ x, z, text: 'สนามวอลเลย์' });
    world.spots.volley = { x, z, hw, hl, top: 2.3 };
  }
  world.map.labels.push({ x: P.track.x, z: P.track.z, text: 'สนามฟุตบอล' });

  // --------------------------------------------- flagpole + line-up area --
  const [fx, fz] = P.flagpole;
  B.setFrame(fx, 0, fz, 0);
  for (let i = 0; i < 3; i++) B.cylinder(i === 2 ? MT.white : MT.concrete, 0, 0.15 + i * 0.3, 0, 4.6 - i * 1.2, 4.6 - i * 1.2, 0.3, 24, { collide: true });
  // colliders as stepped boxes for walking on
  for (let i = 0; i < 3; i++) B.collider(0, 0.15 + i * 0.3, 0, (4.6 - i * 1.2) * 1.5, 0.3, (4.6 - i * 1.2) * 1.5, { tag: 'floor' });
  B.cylinder(MT.white, 0, 0.9 + 6, 0, 0.07, 0.12, 12, 8, { cast: true });
  B.cylinder(MT.gold, 0, 13, 0, 0.14, 0.14, 0.25, 8);
  B.collider(0, 6, 0, 0.3, 12, 0.3, { walkable: false });
  B.plane(MT.emblem, 0, 1.0, 2.0, 1.0, 1.0, { rot: 0.0 });
  world.spots.flagpole = [fx, 0.9, fz];
  // line-up positions: 12 classes in rows facing west toward the flag, ม.6 on the right of them and ม.1 on the left (user)
  const classes = ['ม.1/1', 'ม.1/2', 'ม.2/1', 'ม.2/2', 'ม.3/1', 'ม.3/2', 'ม.4/1', 'ม.4/2', 'ม.5/1', 'ม.5/2', 'ม.6/1', 'ม.6/2'];
  classes.forEach((c, i) => {
    const z = LINE_Z(i);
    const row = [];
    for (let k = 0; k < 18; k++) row.push([-20 + k * 1.1, z]);
    world.lineup.push({ cls: c, row });
  });
  world.spots.lineupTeacher = [-24, 0, -12];
  Object.defineProperty(world.spots, 'playerLine', { enumerable: true, get: () => [-20, LINE_Z(myLine())] }); // (at the head of their class: it can change)
  world.map.labels.push({ x: fx, z: fz - 6, text: 'เสาธง' });

  // ------------------------------------------- gate, name wall, statues --
  // south fence runs along the road ~9 m north of its centreline
  const fencePts = [];
  for (let x = -82; x <= 112; x += 6) fencePts.push([x, wallZAt(x)]);
  for (let i = 1; i < fencePts.length; i++) {
    const [ax, az] = fencePts[i - 1], [bx, bz] = fencePts[i];
    if (bx > 59 && ax < 74) continue; // gate opening
    fenceRun(B.setFrame(0, 0, 0, 0), ax, az, bx, bz, 0, 'wall');
  }
  const gw = fencePts.find((p) => p[0] > 59) || [60, 70];
  const gateL = [58.5, roadZAt(58.5) - 9.5], gateR = [74.5, roadZAt(74.5) - 9.5];
  B.setFrame(0, 0, 0, 0);
  goldenStatue(B, gateL[0], 0, gateL[1], 0.5);
  goldenStatue(B, gateR[0], 0, gateR[1], 0.5);
  // fill between last fence segment and statues
  fenceRun(B, 56, wallZAt(56), gateL[0] - 0.6, gateL[1], 0, 'wall');
  fenceRun(B, gateR[0] + 0.6, gateR[1], 78, wallZAt(78), 0, 'wall');
  // big name wall facing the road, west of the gate
  const nwx = 40, nwz = wallZAt(40) + 0.7;
  const nrot = Math.atan2(-(wallZAt(48) - wallZAt(32)), 16);
  B.setFrame(nwx, 0, nwz, nrot);
  B.box(MT.white, 0, 1.0, 0, 14, 2.0, 0.5, { collide: 'wall', cast: true });
  B.box(MT.yellowPlain, 0, 2.1, 0, 14.2, 0.2, 0.6);
  B.plane(signMat('โรงเรียนไม้เรียงประชาสรรค์', { bg: '#1338a8', fg: '#ffd21f', w: 1024, h: 160, sub: 'สังกัดองค์การบริหารส่วนจังหวัดนครศรีธรรมราช', border: '#ffd21f' }), 0, 1.15, 0.26, 13, 1.7);
  B.plane(MT.emblem, -6.0, 1.15, 0.27, 1.3, 1.3);
  world.map.labels.push({ x: 66, z: 70, text: 'ประตู' });
  // spirit house + flowers near the gate
  B.setFrame(0, 0, 0, 0);
  spiritHouse(B, 80, 0, 56, -Math.PI / 2); // (it faces the drive)
  for (let i = 0; i < 5; i++) pottedPlant(B, 61 + i * 0.1, 0, 66 - i * 3.2);
  // gate nav
  const gOut = nav.add(P.gateOut[0], 0, P.gateOut[1], 'gateOut', 'path');
  const gIn = nav.add(P.gateIn[0], 0, P.gateIn[1], 'gateIn', 'path');
  nav.link(gOut, gIn);

  // ----------------------------------------------------- school fences --
  B.setFrame(0, 0, 0, 0);
  const fx0 = -82, fx1 = 112, fz0 = -100;
  fenceRun(B, fx0, fz0, fx0, wallZAt(fx0), 0, 'wire');
  fenceRun(B, fx0, fz0, farm.gap[0], fz0, 0, 'wire'); fenceRun(B, farm.gap[1], fz0, fx1, fz0, 0, 'wire'); // (open where the lane goes through to แปลงเกษตร)
  fenceRun(B, fx1, fz0, fx1, wallZAt(fx1), 0, 'wire');
  for (const pts of [[[fx0, wallZAt(fx0)], [fx0, fz0], [farm.gap[0], fz0]], [[farm.gap[1], fz0], [fx1, fz0], [fx1, wallZAt(fx1)]]]) world.map.lines.push({ pts, width: 0.6, color: '#ffffff' });
  world.map.lines.push({ pts: fencePts.filter((p) => p[0] < 59), width: 0.8, color: '#a85a44' });
  world.map.lines.push({ pts: fencePts.filter((p) => p[0] > 74), width: 0.8, color: '#a85a44' });
  world.campus = { x0: fx0, x1: fx1, z0: fz0, zAt: wallZAt, farm: farm.area };

  // ------------------------------------------------- teacher housing ----
  for (const [hx, hz, i] of [[42, -84, 1], [56, -86, 2], [76, -84, 3]]) house(B, { id: 'th' + i, name: 'บ้านพักครู', x: hx, z: hz, rot: 0, w: 7, d: 6, stilts: i === 2, roofMat: i === 2 ? MT.roofBlue : MT.roofRed, mapColor: '#c9b79a' });
  world.map.labels.push({ x: 56, z: -92, text: 'บ้านพักครู' });

  // ------------------- ร้านตามสั่งป้าจิ๊บ, opposite โรงเรียนวัดไม้เรียง (user) --
  const eat = shopPlan({ roadNearest, roadZAt }), rs = foodShop(B, eat, { decal, mDirt, mGravel: decalMat('stonyDecal', { map: T.gravel(), tile: [2.5, 2.5], color: 0xcdbca6, rough: 0.97, normalMap: normalOf(T.gravel(), 1.6), variation: 0.25, varScale: 0.4 }) });
  P.roadShop = [rs.counter[0], rs.counter[2]];
  grocery(B, { decal, mDirt, mGravel: decalMat('stonyDecal') }); // ร้านชำลุงกับป้า, หมอแปลก behind it (user)
  world.spots.roadShop = rs;

  buildFarm(B, farm, { decal, mDirt, mPlaza, mDry });
  lookout(B, { mDirt }, catmull);
  { // boards to dance on, behind the closed toilets
    const x = -67.35, z = 1.0; B.setFrame(x, 0, z, 0.15); for (let i = 0; i < 4; i++) B.box(i % 2 ? MT.wood : MT.woodDark, 0, 0.03, -3.75 + i * 2.5, 1.5, 0.05, 2.46, { cast: false }); B.setFrame(0, 0, 0, 0);
  }
  home(B, { mDirt, decal }); // the player's own house (user), out among the fields: with the songthaew of ลุงอูด
  stop(B, 'school', 'หน้าโรงเรียน', 'ไปโรงเรียน', 86, 92, 1.9); stop(B, 'home', 'บ้านของเรา', 'กลับบ้านเรา', HOME.x - 11, HOME.z + 6.6, Math.PI / 2);
  tanpho(B); // on along the real road to the market of ทานพอ
  world.map.far.push({ x: 0, z: 0, text: 'โรงเรียนไม้เรียงประชาสรรค์' }, { x: HOME.x, z: HOME.z, text: 'บ้านเรา' }, { x: 405, z: -20, text: 'วัดไม้เรียง' }, { x: CROSS[0], z: CROSS[1], text: 'ตลาดทานพอ' });

  // houses along the road
  const houseSpots = [[-40, 1, 0], [-10, 1, 1], [20, 1, 0], [112, 1, 1], [-75, 1, 0], [-110, 1, 1], [-140, 1, 0], [-95, -1, 1], [130, -1, 0], [150, -1, 1]];
  houseSpots.forEach(([x, side, k], i) => {
    const s = roadNearest(x, roadZAt(x));
    const nnx = -s.tz, nnz = s.tx;
    const sg = (nnz > 0 ? 1 : -1) * side;
    const d = 14 + R.range(0, 6);
    const spec = {
      id: 'h' + i, x: s.x + nnx * sg * d, z: s.z + nnz * sg * d, rot: Math.atan2(-s.tz, s.tx) + (sg > 0 ? 0 : Math.PI),
      w: R.range(6, 9), d: R.range(5, 7), stilts: k === 1, wallMat: R.pick([MT.creamWin, MT.whiteWin, MT.blueWin]), roofMat: R.pick([MT.roofRed, MT.roofBlue, MT.roofGray]),
      chunk: 'houses' + (i % 3), sign: i === 2 ? 'ร้านซ่อมรถ' : i === 5 ? 'ร้านก๋วยเตี๋ยว' : null
    };
    if (i < 8 && i !== 3) house(B, spec); // (east of the school stand the real ones: roadside.js)
  });
  // what stands between the two schools (user: after Google Street View)
  roadside(B, side, { decal, mDirt, mPlaza, mRoadPlain, mWhite, mGravel: decalMat('stonyDecal'), near: gOut, pink: deputy });

  // โรงเรียนวัดไม้เรียง (across the road, south-east): shut, with ครูหมี at the gate (user)
  const wat = watPlan({ roadAt, roadNearest, roadZAt });
  watSchool(B, wat, { decal, mPlaza, mDirt: mGravel, mRoadPlain, roadAt });

  // วัดไม้เรียง beyond the lane (user): what is seen of it from outside
  temple(B, { decal, mPlaza, mRoadPlain, mStone: decalMat('templeDecal', { map: T.concrete(), tile: [2.2, 2.2], color: 0xd9d2c4, rough: 0.98, normalMap: normalOf(T.asphalt(), 2.4), variation: 0.3, varScale: 0.16 }) });

  // ---------------------------------------------- the quarry cliff (west) --
  // the laterite quarry face on the hill west of the field (map outline)
  world.map.polys.push({ pts: [[-150, -15], [-118, -22], [-90, 0], [-78, 40], [-82, 95], [-100, 125], [-150, 128]], color: '#d9b48a' });
  world.map.labels.push({ x: -112, z: 55, text: 'บ่อลูกรัง' });

  // ------------------------------------------------------- roadside ----
  const L = roadLength();
  for (let s = 10; s < L; s += 38) {
    let p = roadAt(s);
    if (p.x > 53 && p.x < 82) p = roadAt(s + 82 - p.x); // (not in the middle of the gateway)
    if (p.x > 116 && p.x < 137) p = roadAt(s + 137.5 - p.x); // (nor before the west gate of โรงเรียนวัดไม้เรียง)
    if (p.x > 271 && p.x < 292) p = roadAt(s + 269.5 - p.x); // (nor in the way up to ป้าจิ๊บ's: it stands to the left of the awning)
    if (p.x < BOUNDS.x0 - 40 || p.x > BOUNDS.x1 + 40) continue;
    if (p.x > 90 && p.x < 104) p = roadAt(s + 104 - p.x); // (nor before the shelter)
    // between the two schools they stand on the south side, behind the wall of โรงเรียนวัดไม้เรียง (Street View)
    const south = p.x > 74 && p.x < 262, d = south ? (p.x > 140 ? 11.7 : 7.4) : 6.5;
    const nnx = -p.tz, nnz = p.tx, sg = (nnz > 0 ? -1 : 1) * (south ? -1 : 1);
    const x = p.x + nnx * sg * d, z = p.z + nnz * sg * d;
    powerPole(B.setFrame(0, 0, 0, 0), x, 0, z, Math.atan2(nnx, nnz), -sg); // (its arm across the road, a light at the end of it: user)
  }
  // street lamps on the driveway + plaza
  B.setFrame(0, 0, 0, 0);
  for (let z = -30; z <= 55; z += 17) lampPost(B, 72.6, 0, z, Math.PI);
  for (const [x, z] of [[-30, -31], [10, -31], [43, -30], [-32, 10], [43.4, 9.1]]) lampPost(B, x, 0, z, 0, 6);
  // (user) along the lane to the teachers' houses, and at the dark end behind the light blue building
  for (const [x, z, r] of [[73, -47, Math.PI], [73, -64, Math.PI], [66.4, -80.6, Math.PI / 2], [49.5, -80.4, Math.PI / 2], [34.6, -76.6, -Math.PI / 2], [-54.6, -34, Math.PI / 2], [-55.6, 8, 0]]) lampPost(B, x, 0, z, r, 6);
  { const q = roadNearest(67, roadZAt(67)), sg = q.tx > 0 ? 1 : -1; lampPost(B, q.x - q.tz * sg * 6.2, 0, q.z + q.tx * sg * 6.2, Math.atan2(-q.tx * sg, -q.tz * sg) , 6); } // (opposite the gate)
  // benches around the plaza + trash bins
  for (const [x, z, r] of [[-10, -31.5, 0], [0, -31.5, 0], [44, -15, Math.PI / 2], [44, 0, Math.PI / 2], [-32.5, 20, -Math.PI / 2]]) bench(B, x, 0, z, r, 2.2);
  trashBins(B, 22, 0, -31.5, 0);
  trashBins(B, -32, 0, 14, Math.PI / 2);
  bulletinBoard(B, 45.7, 0, -9, -Math.PI / 2, 'ประกาศ', ['สอบกลางภาค', 'ส่งงานครูทุกวันศุกร์', 'ชมรมฟุตบอล', 'เย็นนี้ 16:00']);
  waterCooler(B, -33.2, 0.25, -2, Math.PI / 2);

  // Road blocks at the edge of the beta map
  for (const xb of [BOUNDS.x0 + 8]) { // (to the east it goes on to ทานพอ)
    const s = roadNearest(xb, roadZAt(xb));
    const rot = Math.atan2(-s.tz, s.tx);
    B.setFrame(s.x, 0, s.z, rot + Math.PI / 2);
    for (let i = -2; i <= 2; i++) {
      B.box(i % 2 ? MT.red : MT.white, i * 1.6, 0.5, 0, 1.5, 0.25, 0.15, { cast: true });
      B.box(MT.metal, i * 1.6, 0.25, 0, 0.1, 0.5, 0.5);
    }
    B.collider(0, 1, 0, 14, 2, 1.2, { walkable: false });
    B.plane(signMat('ถนนปิด', { bg: '#e67e22', fg: '#000', w: 512, h: 160, sub: 'ไม้เรียงซิตี้ — เปิดในอัปเดตหน้า' }), 0, 1.6, 0.2, 3, 0.95);
    B.plane(signMat('ถนนปิด', { bg: '#e67e22', fg: '#000', w: 512, h: 160, sub: 'ไม้เรียงซิตี้ — เปิดในอัปเดตหน้า' }), 0, 1.6, -0.2, 3, 0.95, { rot: Math.PI });
  }

  // --------------------------------------------------- vegetation -------
  const veg = world.veg = new Vegetation();
  const inCampus = (x, z) => x > -84 && x < 114 && z > -102 && z < roadZAt(x) - 7;
  const nearRoad = (x, z) => roadNearest(x, z).dist < 9;
  const quarry = (x, z) => TR.bare(x, z) > 0.22 || TR.slope(x, z) > 0.75;
  const blocked = (x, z) => inCampus(x, z) || nearRoad(x, z) || quarry(x, z) || (z > roadZAt(x) && templeClear(x, z)) ||
    (x > 124 && x < 372 && z > roadZAt(x) && z < 112) || (x > 259 && x < 298 && z > -13) || roadsideClear(side, x, z, 1) || groceryClear(x, z, 1) || nearHouse(x, z);
  const houseList = world.buildings.filter((b) => b.id.startsWith('h') || b.id === 'roadshop');
  function nearHouse(x, z) { return houseList.some((b) => Math.abs(x - b.x) < 9 && Math.abs(z - b.z) < 9); }
  // rubber plantations around the school
  veg.plantation('rubber', -150, -260, 340, -106, 6, 7, 0.08, blocked);
  veg.plantation('rubber', -260, -100, -152, 220, 6, 7, 0.1, null);
  veg.plantation('rubber', -150, -75, -86, 175, 6.5, 7, 0.1, blocked, 0.6);
  veg.plantation('orchard', -60, 125, 140, 230, 8, 8, -0.4, blocked);
  veg.plantation('rubber', 140, 105, 360, 260, 6, 7, 0.05, blocked);
  veg.plantation('rubber', 225, -100, 380, 30, 6, 7, 0.0, blocked);
  // (trees are set on the ground once all are placed — see below)
  // school trees: พญาสัตบรรณ around the plaza and drive
  for (const [x, z] of [[-34, -36], [6, -36], [46, -36], [-36, 33], [40, 20], [52, 30], [-70, -32], [-72, 18], [-60, 40], [86, -45], [86, 30]]) veg.add('alstonia', x, z, 1.0);
  // trees along the track's east edge (satellite) and between track + road
  for (let i = 0; i < 9; i++) veg.add('round', 60 + R.range(-1.5, 1.5), 18 + i * 6.5, R.range(0.7, 1.0));
  for (let x = -40; x < 60; x += 11) veg.add('round', x + R.range(-2, 2), roadZAt(x) - 14 + R.range(-1, 1), R.range(0.6, 0.9));
  // coconut palms + bananas near houses and gate
  for (const b of houseList) for (let k = 0; k < 2; k++) { const q = [R.chance(0.6) ? 'palm' : 'banana', b.x + R.range(-6, 6), b.z + R.range(5, 8) * (R.chance(0.5) ? 1 : -1)]; if (b.id !== 'roadshop') veg.add(...q); }
  for (const [x, z] of [[80, 70], [52, 72], [100, 58], [20, 74], [-20, 88], [-60, 102]]) veg.add('palm', x, z);
  // hedges along the plaza edge
  for (let x = -30; x < 40; x += 3.2) veg.add('bush', x, -34.5, 0.7);
  veg.items = veg.items.filter((v) => !(v.type === 'bush' && v.z === -34.5 && v.x > 21)); // (not across the end of the basketball court: the cars behind it drive out there)
  for (let z = 25; z < 60; z += 3) veg.add('bush', 74, z, 0.6);
  // north campus trees
  for (let i = 0; i < 40; i++) {
    const x = R.range(-80, 110), z = R.range(-99, -66);
    if (Math.abs(x - 56) < 26 && z < -76) continue;
    if (x > -40 && x < 70 && z > -66) continue;
    veg.add(R.chance(0.6) ? 'rubber' : 'round', x, z);
  }
  // west campus strip (between canteen and fence)
  for (let i = 0; i < 25; i++) veg.add('rubber', R.range(-81, -70), R.range(-90, 15));
  watTrees(veg, wat); shopTrees(veg, eat); farmTrees(veg); templeTrees(veg); roadsideTrees(veg, side); groceryTrees(veg); homeTrees(veg, R); tanphoTrees(veg);
  // never let a tree grow through a building (crowns poking into classrooms)
  const insideBuilding = (it) => world.buildings.some((b) => {
    const dx = it.x - b.x, dz = it.z - b.z, c = Math.cos(b.rot || 0), s = Math.sin(b.rot || 0);
    const lx = dx * c - dz * s, lz = dx * s + dz * c, m = 0.8 + it.cr * 0.75;
    return Math.abs(lx) < b.hx + m && Math.abs(lz) < b.hz + m;
  });
  // ...or stand on a road, a path, the plaza or the running track
  const inPoly = (x, z, pts) => {
    let c = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, zi] = pts[i], [xj, zj] = pts[j];
      if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c;
    }
    return c;
  };
  const [rx, rz] = P.recycle, station = [[rx - 3, rz - 5], [rx + 3, rz - 5], [rx + 3, rz + 2], [rx - 3, rz + 2]];
  const tc = Math.cos(tk.rot), ts = Math.sin(tk.rot);
  const onTrack = (x, z, m) => {
    const dx = x - tk.x, dz = z - tk.z, lx = dx * tc - dz * ts, lz = dx * ts + dz * tc;
    return Math.hypot(Math.max(0, Math.abs(lx) - tk.L / 2), lz) < tk.r1 + m;
  };
  const onPaving = (it) => {
    const m = 0.6 + it.cr * 0.5;
    if (roadNearest(it.x, it.z).dist < 3.6 + 1.4 + m) return true;
    if (onTrack(it.x, it.z, 1.2 + m) || lookoutClear(it.x, it.z) || homeClear(it.x, it.z, m) || farmClear(farm, it.x, it.z, m) || onTrackUp(it.x, it.z, m * 0.6)) return true;
    return [plaza, drive, ramp, lane, parking, footwalk, canteenYard, garageLane, world.spots.dump.poly, world.spots.petanque.poly, world.spots.backwc.poly, station, ...Object.values(side.polys), ...world.spots.temple.polys].some((pts) => inPoly(it.x, it.z, pts));
  };
  veg.items = veg.items.filter((it) => !insideBuilding(it) && !onPaving(it));
  for (const it of veg.items) it.y = TR.h(it.x, it.z) - 0.05;
  veg.build(scene);

  // -------------------------------------------------- outdoor nav -------
  buildOutdoorNav(world, { main, admin, ws, deputy, canteen, dome, ringNodes, gIn, gOut, small, pet: petSalas, red: redSalas, eat });

  // ----------------------------------------- distant hills (Khao Luang) --
  buildHills(scene);

  // finish
  B.build(scene);
  G.loose.build(scene, MT);
  world.batcher = B;
  world.staticMeshes = B.meshes;
  return world;
}

function buildOutdoorNav(world, h) {
  const nav = world.nav;
  const add = (name, x, z, y = 0) => nav.add(x, y, z, name, 'path');
  // plaza grid
  const pg = [];
  for (const x of [-26, -12, 2, 16, 30, 42]) for (const z of [-28, -16, -4, 6]) pg.push(add(`pz${x},${z}`, x === 42 && z === -4 ? 45.1 : x === 30 && z < -10 ? 27 : x === 16 && z < -10 ? 21.5 : x, z)); // (the open pavilion stands on that spot; the hoop; and the volleyball net: they pass between the two courts)
  const id = (x, z) => nav.id(`pz${x},${z}`);
  const xs = [-26, -12, 2, 16, 30, 42], zs = [-28, -16, -4, 6];
  for (let i = 0; i < xs.length; i++) for (let j = 0; j < zs.length; j++) {
    if (i + 1 < xs.length) nav.link(id(xs[i], zs[j]), id(xs[i + 1], zs[j]));
    if (j + 1 < zs.length) nav.link(id(xs[i], zs[j]), id(xs[i], zs[j + 1]));
  }
  // driveway spine
  const dr = [];
  for (const z of [62, 48, 32, 16, 0, -16, -32]) dr.push(add('drive' + z, z > 40 ? 68.5 : 69.7, z));
  nav.chain(dr);
  nav.link(h.gIn, dr[0]);
  // lane north to teacher houses
  const ln = [add('lane1', 69.7, -60), add('lane2', 69, -78), add('houses', 56, -78), add('home1', 42, -78), add('home2', 32.5, -78.4)]; nav.link('home2', 'homeDoor');
  nav.chain([dr[dr.length - 1], ...ln]);
  { // on through the fence to แปลงเกษตร, and round to the main road
    const F = world.spots.farm, way = F.walk.map(([x, z], i) => add('farm' + i, x, z)), hall = F.inside.map(([x, z], i) => add('farmhall' + i, x, z)), out = F.out.map(([x, z], i) => add('vroad' + i, x, z));
    nav.chain([ln[1], add('laneN', 69.3, -96), ...way, hall[0], hall[1], hall[2], hall[3]]); nav.link(hall[2], hall[4]); nav.chain([...out, way[0]]);
  }
  { // up the hill to the lookout
    const up = HILL.map(([x, z], i) => add('hill' + i, x, z)); nav.chain(up); nav.link(up[0], nav.nearest(HILL[0][0] + 6, 0, HILL[0][1] + 3)); const top = add('hillTop', -98.4, -9.6), room = world.rooms.get('lookout'); nav.link(up[up.length - 1], top); room.nodes = { corr: top, door: top, center: top }; for (const s of room.seats) s.node = top;
  }
  // the yard in front of the deputy director's room
  const yard = add('deputyYard', 92, 39.5);
  nav.link(yard, 'drive32');
  nav.link(yard, 'drive48');
  // recycle
  const rc = add('recycle', P.recycle[0], P.recycle[1] - 3.4);
  nav.link(rc, 'drive16');
  // court
  const ct = add('court', P.court.x, P.court.z);
  nav.link(ct, 'drive0'); nav.link(ct, 'drive-16');
  // the road up from the lower road, between the canteen and the futsal court
  const rampB = add('rampBot', 69.7, -25), rampM = add('rampMid', 60, -25), rampT = add('rampTop', 52, -25), rampW = add('rampWest', 44, -25);
  nav.chain([rampB, rampM, rampT, rampW]);
  nav.link(rampB, 'drive-16'); nav.link(rampB, 'drive-32');
  nav.link(rampW, id(42, -28)); nav.link(rampW, id(42, -16));
  h.drain = () => { // along the covers of a drain: E, A before the gap; B behind it, and C, D back round (A and B not joined: only the one who falls in goes that way)
    for (const d of DRAINS) {
      const mx = (d.x0 + d.x1) / 2, mz = (d.z0 + d.z1) / 2, at = (k, s, l) => add(d.id + k, mx + d.dir[0] * s + d.side[0] * l, mz + d.dir[1] * s + d.side[1] * l);
      const E = at('E', -2.9, 0), A = at('A', -1.25, 0), C = at('B', 1.25, 0), b = at('C', 1.25, 1.9), e = at('D', -2.9, 1.9);
      nav.chain([C, b, e, E, A]);
      if (d === DRAIN) { nav.link(b, rampM); nav.link(b, rampT); nav.link(e, rampB); } else { nav.link(b, id(-26, -28)); nav.link(b, id(-26, -16)); nav.link(e, id(-26, -16)); }
    }
  };
  // the walk south of the court, and the steps up from it to the plaza
  const wk = [66.8, 58, 49.8].map((x, i) => add('walk' + i, x, 9.95)), stT = add('walkTop', 45.7, 9.95);
  nav.chain([...wk, stT]);
  nav.link(wk[0], 'drive16'); nav.link(wk[0], 'drive0'); nav.link(wk[0], rc); nav.link(ct, wk[1]);
  nav.link(stT, id(42, 6)); nav.link(stT, id(42, -4)); // (mbE as well, below)
  nav.link('room:salas', wk[1]);
  // ศาลาแดง, from both of its ends, and the table in front of the green building
  const red = world.rooms.get('sala').ends, tb = world.rooms.get('b1table').nodes.door; // (ends: the one towards the green building first)
  nav.link(red[0], id(42, 6)); nav.link(red[0], id(30, 6)); nav.link(red[1], id(30, -16));
  { // the two small ones past its far end: round either side of them (between them runs the way from pz30 to pz42)
    const [w, e] = [37.9, 42.2].map((x) => nav.add(x, 0, -11.2, null, 'path')), f = h.red.map((q) => { const k = nav.add(q.out[0], 0, q.out[1], null, 'path'); nav.link(k, q.node); nav.link(k, id(30, -16)); return k; });
    nav.chain([id(42, -16), e, red[1], w, ...f]);
  }
  nav.link(tb, id(30, 6)); nav.link(tb, id(16, 6)); nav.link(tb, id(30, -4));
  { const f = world.rooms.get('b1stone').front; for (const [i, x] of [[0, 16], [2, 2], [3, 2], [5, -12], [6, -12]]) nav.link(f[i], id(x, 6)); } // (the stone tables along it)
  // round the ends of อาคารศรีธรรมโศก to the alley behind it
  const srtN = add('srtN', -47, -34), srtS = add('srtS', -38.4, 12.2);
  nav.link(srtN, id(-26, -28));
  const oldS = [[-57.6, 10.6], [-68.4, 10.6], [-68.8, 1], [-68.9, -9]].map(([x, z], i) => add('oldwc' + i, x, z)); nav.chain(oldS); // round the end of the closed toilets, to the back
  // the toilet beside the gym: along its front and round both ends to the back
  const bw = (lx, lz) => localToWorld(P.backWc.x, P.backWc.z, P.backWc.rot, lx, lz);
  const wcRing = [[8.7, 4.9], [8.7, -1], [8.7, -5.2], [-8.7, -5.2], [-8.7, -1], [-8.7, 4.9], [0, 4.9]].map(([lx, lz], i) => { const [x, z] = bw(lx, lz); return add(i === 6 ? 'backwc' : 'gymwc' + i, x, z); });
  nav.chain([wcRing[6], ...wcRing]);
  nav.link('room:backwc', wcRing[2]); nav.link('room:backwc', wcRing[3]);
  world.rooms.get('backwc').stand.round.forEach((i, k) => nav.link(i, wcRing[2 + k]));
  nav.link(wcRing[6], srtN); nav.link(wcRing[0], srtN); nav.link(wcRing[5], srtN);
  const alley = [[-54.4, -30], [-53.3, -18], [-51.7, -6], [-50, 6]].map(([x, z], i) => add('alley' + i, x, z));
  nav.chain([srtN, ...alley, add('courtN', -49.2, 10.1), add('signN', -43.6, 10.6), srtS]); // (between the building and the name board of the courts)
  nav.link(oldS[0], 'courtN');
  { const d = world.spots.dump, k = add('dump', d.at[0], d.at[1]); nav.link(k, alley[0]); nav.link(k, srtN); }
  h.pet.forEach((q) => { const f = nav.add(q.out[0], 0, q.out[1], null, 'path'); nav.link(f, srtS); nav.link(f, q.node); });
  // the green building: a path along the top of the bank in front of its corridor
  const mb = (lx, lz) => localToWorld(P.mainBld.x, P.mainBld.z, P.mainBld.rot, lx, lz);
  const bankPath = [-40, -27, -13, 0, 13, 27, 40].map((lx, i) => { const [x, z] = mb(lx, -7.0); return add('bank' + i, x, z); });
  nav.chain(bankPath);
  // round the building ends to the plaza
  const [wx, wz] = mb(41, 2);
  const mbE = add('mbE', 39.6, 10.6), mbW = add('mbW', wx, wz); // (east: round ศาลาพระ)
  nav.link(mbE, bankPath[0]); nav.link(mbW, bankPath[bankPath.length - 1]); nav.link(mbW, world.rooms.get('tattoo').nodes.corr);
  nav.link(mbE, stT); nav.link(mbE, id(30, 6)); nav.link(mbE, id(42, 6)); nav.link(mbW, id(-26, 6));
  const ptE = add('petanque', -36.6, 21); nav.link(ptE, mbW);
  // on the courts themselves: from circle to circle, and through between the benches of the roof strip
  const pt = (lx, lz) => nav.add(...((q) => [q[0], 0, q[1]])(localToWorld(P.petanque.x, P.petanque.z, P.petanque.rot, lx, lz)), null, 'path');
  const rings = world.spots.petanque.courts.map((c) => nav.add(c.x, 0, c.z, null, 'path')), pass = [-1, 1].map((sx) => [-2.45, 2.45].map((lz) => pt(sx * 2.6, lz)));
  for (const s of [0, 1]) { const r = rings.slice(s * 3, s * 3 + 3); nav.chain([...r, r[0]]); for (const a of r) for (const b of pass[s]) nav.link(a, b); nav.link(pass[0][s], pass[1][s]); }
  nav.link(rings[2], nav.id('courtN')); nav.link(rings[4], nav.id('courtN')); nav.link(rings[5], ptE); nav.link(rings[3], mbW); nav.link(rings[5], mbW);
  // the track round อาคารการงาน, past the motorcycle garage
  const wbN = add('wbN', 90, -36), wbS = add('wbS', 90, 23);
  const east = [[95.5, -30], [95.5, -14], [95.5, 2], [95.5, 16]].map(([x, z], i) => add('wbE' + i, x, z));
  nav.chain([wbN, ...east, wbS]);
  nav.link(wbN, 'drive-32'); nav.link(wbS, 'drive32'); nav.link(wbS, 'deputyYard');
  const gar = add('garageIn', 94.3, -6.7); nav.link(gar, east[1]); nav.link(gar, east[2]); nav.link(gar, add('garage', 91.6, -6.75)); // (in between the motorbikes, to กีกี้'s and ตูน's)
  // flagpole + west
  const fp = add('flag', -26, -12);
  nav.link(fp, id(-26, -16)); nav.link(fp, id(-26, -4));
  const west = add('westwalk', -30.6, 17); nav.link(west, world.rooms.get('b1stone').front[8]);
  nav.link(west, id(-26, 6)); nav.link(west, ptE); nav.link(srtS, id(-26, 6)); // (the pavilions stand between)
  // track access: from plaza south-east corner and from drive
  // (down the steel stairs, not straight over the bank)
  const flight = (tag, pts) => {
    const ids = pts.map(([x, z], i) => nav.addAt(x, G.physics.groundAt(x, z, G.terrain.h(x, z) + 3, 0), z, i === 3 ? 'trackAccess' + tag : i === 0 ? 'trackFoot' + tag : null, 'path'));
    nav.chain(ids);
    return [ids[3], ids[0]];
  };
  const toRing = (a, [x, z]) => {
    let best = null, bd = Infinity;
    for (const n of h.ringNodes) { const nn = nav.nodes[n]; const d = (nn.x - x) ** 2 + (nn.z - z) ** 2; if (d < bd) { bd = d; best = n; } }
    nav.link(a, best);
  };
  const [tAcc, tFoot] = flight('', world.spots.bankStairs[0]);
  nav.link(tAcc, id(30, 6)); nav.link(tAcc, id(42, 6)); nav.link(tAcc, 'drive32'); nav.link(tAcc, mbE);
  toRing(tFoot, world.spots.bankStairs[0][0]);
  // west track access past the main building
  const [tTopW, tFootW] = flight('W', world.spots.bankStairs[1]);
  nav.link(tTopW, mbW); nav.link(tTopW, bankPath[bankPath.length - 1]);
  toRing(tFootW, world.spots.bankStairs[1][0]);
  // walkway in front of the administration building (its aprons face the plaza)
  const adm = [14, 22, 32, 40, 49].map((x) => add('adm' + x, x, -40));
  nav.chain(adm);
  nav.link(adm[0], id(16, -28)); nav.link(adm[2], id(30, -28)); nav.link(adm[3], id(42, -28)); nav.link(adm[4], id(42, -28));
  nav.link(adm[0], id(2, -28));
  // the lane between the gym and the white building, past the four little salas
  const gapX = 12.1, gz = [-60.6, ...h.small.map((q) => q.front), -39.4].sort((a, b) => a - b), gap = gz.map((z, i) => add('gap' + i, gapX, z));
  nav.chain(gap);
  h.small.forEach((q) => { const f = nav.add(P.smallSalas.x, 0, q.front, null, 'path'); nav.link(f, gap[gz.indexOf(q.front)]); nav.link(f, q.node); });
  nav.link(gap[gap.length - 1], adm[0]);
  if (h.admin.apron) nav.link(gap[gap.length - 1], h.admin.apron[h.admin.apron.length - 1]);
  // drop outdoor links that run through walls (e.g. a grid node inside the toilet block)
  const isPath = (n) => n.tag === 'path';
  // Can someone walk straight from A to B? Follow the ground: no ledge higher
  // than a kerb, nothing solid in the way.
  const clear = (A, B) => {
    const P = G.physics, d = Math.hypot(B.x - A.x, B.z - A.z), n = Math.max(1, Math.ceil(d / 0.2));
    let prev = null;
    for (let i = 0; i <= n; i++) {
      const t = i / n, x = A.x + (B.x - A.x) * t, z = A.z + (B.z - A.z) * t;
      const ref = Math.max(A.y + (B.y - A.y) * t, G.terrain.h(x, z)) + 0.45, g = P.groundAt(x, z, ref, 0.02);
      if (P.groundAt(x, z, ref + 0.5, 0.02) > g + 0.1) return false; // a plinth: go round it
      if (prev != null && Math.abs(g - prev) > 0.4) return false;
      if (!P.free(x, g + 0.45, z, 0.12, 1.2)) return false;
      prev = g;
    }
    return true;
  };
  for (let a = 0; a < nav.nodes.length; a++) {
    const A = nav.nodes[a];
    nav.adj[a] = nav.adj[a].filter((b) => {
      const B = nav.nodes[b];
      if (A.tag !== 'path' && B.tag !== 'path') return true;
      return clear(A, B);
    });
  }
  // building aprons → nearest outdoor path node that can actually be walked to
  // (compare heights above the ground: the campus slopes)
  const above = (n) => n.y - G.terrain.h(n.x, n.z);
  for (const A of nav.nodes) {
    if (A.tag !== 'apron') continue;
    let best = -1, bd = 18 * 18;
    for (const B of nav.nodes) {
      if (!isPath(B) || Math.abs(above(A) - above(B)) > 0.8) continue;
      const d = (A.x - B.x) ** 2 + (A.z - B.z) ** 2;
      if (d < bd && clear(A, B)) { bd = d; best = B.id; }
    }
    if (best >= 0) nav.link(A.id, best);
  }
  // halls
  for (const hr of [h.canteen, h.dome]) {
    for (const hn of hr.hallNodes) {
      const n = nav.nodes[hn];
      let b2 = -1, d2 = 22 * 22;
      for (const p of nav.nodes) { if (!isPath(p)) continue; const d = (p.x - n.x) ** 2 + (p.z - n.z) ** 2; if (d < d2 && clear(n, p)) { d2 = d; b2 = p.id; } }
      if (b2 >= 0) nav.link(hn, b2);
    }
  }
  // road nodes for arriving / leaving students
  const west2 = add('roadW', -60, roadZAt(-60) - 4.5);
  const east2 = add('roadE', 140, roadZAt(140) - 4.5);
  const midW = add('roadMW', 20, roadZAt(20) - 4.5);
  nav.chain([west2, midW, h.gOut, east2]); nav.link(east2, 'vroad0');
  { // to ป้าจิ๊บ's along the other side of the road, and over the crossing
    const rs = world.spots.roadShop, off = (s, d) => { const q = roadAt(s); return [q.x + q.tz * d, q.z - q.tx * d]; }, at = (x) => off(roadNearest(x, roadZAt(x)).s, 5.7);
    const side = [168, 198, 228, 256].map((x, i) => add('roadN' + i, ...at(x))), up = add('roadshopFront', ...h.eat.at(-3.2, -9.8)), c = nav.add(...rs.counter, 'roadshop', 'path'), over = add('roadN4', ...off(world.spots.wat.cross, 5.7));
    nav.chain([east2, ...side, up, over]); nav.link(up, c); nav.link(c, add('roadshopIn', ...rs.behind)); nav.link(over, 'groFront'); nav.link(over, 'groEast');
  }
  { // before the gate of โรงเรียนวัดไม้เรียง, across the road
    const w = world.spots.wat, a = add('watgate', ...w.apron), p = add('watpost', w.post[0], w.post[1]), e = add('watE', ...w.home);
    nav.chain([east2, ...w.path.map((q, i) => add('watr' + i, ...q)), a, e]); nav.link(a, p); nav.link(a, 'roadN4');
  }
  h.drain();
}

// Level pads under everything built on campus. The plaza is the datum
// (y = 0); the east side steps down towards the road; the track is cut into
// the foot of the laterite hill on its west end.
// Details of the green building from the user's photos: murals and black sign
// boards at the breezeway, AC condensers and little curved awnings on the
// plaza side, picnic tables along the walkway.
function dressGreenBuilding(B, bld) {
  const g = bld.geom, { H, P: P0, zf, zBack } = g, W = G.world;
  B.setFrame(bld.x, 0, bld.z, bld.rot);
  B.chunkOverride = 'b:' + bld.id;
  const board = (title, sub) => signMat(title, { bg: '#15171d', fg: '#ffffff', w: 512, h: 256, sub, border: '#cfcfcf' });
  // the open end: mural on the library's side wall with three sign boards over it
  const op = bld.open, wx = op.rx1 - 0.075, cz = (zf + zBack) / 2;
  B.plane(MT.mural, wx - 0.012, P0 + 1.3, cz + 0.4, 6.2, 2.0, { rot: -Math.PI / 2 });
  [['ปรัชญา', 'นตฺถิ ปญฺญา สมา อาภา — แสงใดสว่างเสมอด้วยปัญญาไม่มี'], ['คำขวัญ', 'รักสถาบัน ยึดมั่นคุณธรรม นำวิชาการ ประสานชุมชน'], ['วิสัยทัศน์', 'โรงเรียนไม้เรียงประชาสรรค์']].forEach(([t, u], k) => {
    const z = cz - 1.9 + k * 2.25;
    B.box(MT.black, wx - 0.03, P0 + 2.72, z, 0.05, 0.8, 1.96);
    B.plane(board(t, u), wx - 0.062, P0 + 2.72, z, 1.9, 0.74, { rot: -Math.PI / 2 });
  });
  { // where ครูเรย์ feeds the dogs, on the open ground floor
    const [x, y, z] = B.toWorld(op.rx0 + 5.6, P0, cz - 1.0);
    W.spots.dogs = { x, y, z };
  }
  // plaza side. One long metal awning over the ground floor on curved brackets
  const ay = P0 + 2.98, x0 = g.x0 + 0.2, x1 = g.x1 - 0.2, mx = (x0 + x1) / 2, len = x1 - x0;
  const curve = [[0.05, 0.02], [0.75, 0.1], [1.35, -0.02], [1.7, -0.2]];
  for (let k = 1; k < curve.length; k++) B.geo(MT.roofGray, beamGeo([mx, ay + curve[k - 1][1], zBack + curve[k - 1][0]], [mx, ay + curve[k][1], zBack + curve[k][0]], len, 0.03), { lx: 0, ly: 0, lz: 0 });
  for (let x = x0 + 0.2; x < x1; x += 2.6) {
    B.geo(MT.metal, beamGeo([x, ay - 0.62, zBack + 0.03], [x, ay - 0.2, zBack + 0.95], 0.04, 0.04), { lx: 0, ly: 0, lz: 0 });
    B.geo(MT.metal, beamGeo([x, ay - 0.2, zBack + 0.95], [x, ay - 0.16, zBack + 1.62], 0.04, 0.04), { lx: 0, ly: 0, lz: 0 });
  }
  // condensers under the upper windows, only where the room has air-conditioning
  const up = W.rooms;
  let x = g.xr0;
  bld.rooms.filter((r) => r.floor === 1).forEach((r, i) => {
    const cx = x + 4; x += 8;
    if (up.get(r.id).type === 'lab') { B.cylinder(MT.steel, x - 0.3, (P0 + 2 * H + 0.3) / 2, zBack + 0.12, 0.05, 0.05, P0 + 2 * H + 0.3, 6); return; }
    for (const s of i === 0 ? [-3.2, 1.6] : [2.3]) acUnit(B, cx + s, P0 + H + 0.28, zBack + 0.2, 0);
    if (i % 3 === 1) B.cylinder(MT.steel, x - 0.3, (P0 + 2 * H + 0.3) / 2, zBack + 0.12, 0.05, 0.05, P0 + 2 * H + 0.3, 6);
  });
  // paved walkway with a kerb, and the line of drain covers across the yard
  const zw0 = zBack + 0.3, zw1 = zBack + 4.2, top = 0.08;
  B.box(MT.concreteDark, mx, 0, (zw0 + zw1) / 2, len + 0.4, top * 2, zw1 - zw0, { collide: true, tag: 'floor', cast: false });
  for (let q = x0 + 0.5; q < x1; q += 1.0) { B.box(MT.concreteDark, q, 0.045, zw1 + 1.5, 0.9, 0.03, 0.5, { cast: false }); for (const k of [-0.2, 0.2]) B.box(MT.darkGray, q + k, 0.062, zw1 + 1.5, 0.08, 0.005, 0.08, { cast: false }); }
  // ground floor: condensers beside the walls, dark wooden tables, then marble ones
  for (const q of [op.rx1 + 1.4, op.rx1 + 9.6, op.rx1 + 26]) acUnit(B, q, top + 0.32, zBack + 0.25, 0);
  for (const q of [g.xr0 - 1.6, op.rx1 + 2.6, op.rx1 + 6.2]) picnicTable(B, q, top, zBack + 2.5, 0);
  { // the one nearest to ศาลาแดง is where น้ำเพชร, ตูน and ชมพู่ sit (user)
    const q = g.xr0 - 1.6, z = zBack + 2.5, name = 'โต๊ะหน้าอาคารเขียว', y = B.frameGround(), at = (lx, lz) => W.nav.addAt(...B.toWorld(lx, top, lz), null, 'path');
    const side = [at(q, z - 1.35), at(q, z + 1.35)], end = at(q - 1.7, z);
    W.nav.chain([side[0], end, side[1]]);
    const [x, , zz] = B.toWorld(q, 0, z);
    W.rooms.set('b1table', {
      id: 'b1table', name, label: name, type: 'yard', building: bld.id, buildingName: bld.name || 'อาคาร 1', floor: 0, teacher: null, nodes: { corr: side[1], door: side[1], center: side[1] }, center: B.toWorld(q, top, z + 1.35),
      bounds: { x, z: zz, hx: 1.9, hz: 1.6, rot: bld.rot, y0: y, y1: y + 2.4 },
      seats: [-1, 1].flatMap((s) => [-0.45, 0.45].map((k) => { const [sx, sy, sz] = B.toWorld(q + k, top, z + s * 0.64); return { x: sx, y: sy, z: sz, h: (s > 0 ? Math.PI : 0) + bld.rot, taken: null, node: side[s > 0 ? 1 : 0] }; }))
    });
  }
  const stones = [11, 15.4, 19.6, 24.8, 29, 40.6, 45].map((q) => op.rx1 + q), z = zBack + 2.5;
  for (const q of stones) marbleTable(B, q, top, z);
  { // anybody can sit down at them, and at the two wooden ones (user)
    const y = B.frameGround(), seat = (lx, lz, h, node) => { const [sx, sy, sz] = B.toWorld(lx, top, lz); return { x: sx, y: sy, z: sz, h: h + bld.rot, taken: null, node }; };
    const a = op.rx1 + 1, b = stones[6] + 1.6, [x, , zz] = B.toWorld((a + b) / 2, 0, z), near = W.rooms.get('b1table').nodes.door, name = 'โต๊ะหินหน้าอาคารเขียว';
    // the way along them on the side of the yard, a stop at each; round the wooden ones to the bench by the wall
    const at = (lx, lz) => W.nav.addAt(...B.toWorld(lx, top, lz), null, 'path'), wood = [2.6, 6.2].map((q) => op.rx1 + q), front = [...wood, ...stones].map((q) => at(q, z + 1.5));
    const behind = wood.map((q, i) => { const c = at(q, z - 1.35), e = at(q + 1.7, z); W.nav.chain([front[i], e, c]); return c; });
    W.nav.chain([near, ...front]);
    W.rooms.set('b1stone', {
      id: 'b1stone', name, label: name, type: 'yard', building: bld.id, buildingName: bld.name || 'อาคาร 1', floor: 0, teacher: null, nodes: { corr: near, door: near, center: near }, center: B.toWorld((a + b) / 2, top, z + 1.35),
      bounds: { x, z: zz, hx: (b - a) / 2, hz: 1.7, rot: bld.rot, y0: y, y1: y + 2.4 },
      front,
      seats: [...wood.flatMap((q, i) => [-1, 1].flatMap((s) => [-0.45, 0.45].map((k) => seat(q + k, z + s * 0.64, s > 0 ? Math.PI : 0, s > 0 ? front[i] : behind[i])))),
        ...stones.flatMap((q, i) => [[0.95, 0], [-0.95, 0], [0, 0.95], [0, -0.95]].map(([dx, dz]) => seat(q + dx, z + dz, Math.atan2(-dx, -dz), front[i + 2])))]
    });
  }
  B.chunkOverride = null;
}

// ชุดโต๊ะหินอ่อน: a pale terrazzo table with four curved seats (user's photo)
function marbleTable(B, x, y, z) {
  B.cylinder(MT.marble, x, y + 0.72, z, 0.52, 0.5, 0.07, 18, { cast: true });
  B.cylinder(MT.marble, x, y + 0.35, z, 0.13, 0.22, 0.7, 10);
  for (const [dx, dz] of [[0.95, 0], [-0.95, 0], [0, 0.95], [0, -0.95]]) {
    const along = dx ? [0.36, 0.7] : [0.7, 0.36];
    B.box(MT.marble, x + dx, y + 0.42, z + dz, along[0], 0.07, along[1], { cast: true });
    B.box(MT.marble, x + dx, y + 0.2, z + dz, along[0] * 0.6, 0.4, along[1] * 0.45);
  }
  B.collider(x, y + 0.38, z, 1.0, 0.76, 1.0, { tag: 'furn' });
  for (const [dx, dz] of [[0.95, 0], [-0.95, 0], [0, 0.95], [0, -0.95]]) B.collider(x + dx, y + 0.23, z + dz, dx ? 0.36 : 0.7, 0.46, dx ? 0.7 : 0.36, { tag: 'furn' });
}

// The road from the gate, the canteen and the futsal court lie at one level, about
// two metres below the other buildings (user). A concrete wall with a railing
// holds up the plaza behind them; low walls run beside the way up between the
// two, and steps lead up from the walk south of the court.
const LOW_ROAD = -2.15, ROAD_X = 69.7, RAMP = [44, 60];
// Drains with one cover missing, and somebody who always finds the place (user;
// entities/skits.js): along the canteen's side of the way up, and at the edge of the yard in
// front of อาคารศรีธรรมโศก. y: the ground, floor: the bottom, run: from the first cover to the
// last (along x, or along z), dir: the way that somebody goes, side: where they walk round.
const DRAIN = { id: 'drain', place: 'ในท่อข้างโรงอาหาร', x0: 62.7, x1: 63.8, z0: -27.95, z1: -27.17, y: LOW_ROAD, floor: LOW_ROAD - 0.8, run: [60.7, 66.8], dir: [-1, 0], side: [0, 1], cone: [62.95, -26.62] };
const DRAIN2 = { id: 'drain2', place: 'ในท่อหน้าตึกฟ้า', along: 'z', x0: -34.92, x1: -34.14, z0: -21.55, z1: -20.45, y: 0, floor: -0.8, run: [-24.6, -17.4], dir: [0, -1], side: [1, 0], cone: [-33.6, -20.6] };
const DRAINS = [DRAIN, DRAIN2];
function openDrain(B, D) {
  const { x0, x1, z0, z1, y, floor } = D, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, az = D.along === 'z', L = az ? z1 - z0 : x1 - x0, w = az ? x1 - x0 : z1 - z0, h = L / 2, [a, b] = D.run.map((v) => v - (az ? mz : mx)), deep = y - floor;
  B.setFrame(mx, 0, mz, az ? -Math.PI / 2 : 0); // (here x runs along the drain)
  const g0 = B.frameGround() - y; // (0: the road itself)
  for (const s of [-1, 1]) B.box(MT.concreteDark, 0, -g0 + (0.062 - deep) / 2, s * (w / 2 + 0.05), L + 2.1, deep + 0.062, 0.1, { cast: false }); // the channel's sides
  for (const s of [-1, 1]) for (const [u0, u1] of [[a, -h - 1.05], [h + 1.05, b]]) if (u1 > u0) B.box(MT.concreteDark, (u0 + u1) / 2, -g0 + 0.02, s * (w / 2 + 0.05), u1 - u0, 0.084, 0.1, { cast: false });
  B.box(MT.concreteDark, 0, -g0 - deep - 0.03, 0, L + 2.1, 0.06, w, { cast: false });
  B.box(M('drainWet', { color: 0x1d2320, rough: 0.12, keep: true }), 0, -g0 - deep + 0.004, 0, L + 2.1, 0.012, w - 0.16, { cast: false }); // a little water in it
  for (const s of [-1, 1]) B.box(MT.darkGray, s * (h + 1.03), -g0 - deep / 2, 0, 0.04, deep, w, { cast: false });
  const cover = (x) => { B.box(MT.concrete, x, -g0 + 0.02, 0, 0.96, 0.07, w - 0.02, { cast: false }); for (const k of [-0.24, 0.24]) B.box(MT.darkGray, x + k, -g0 + 0.056, 0, 0.16, 0.004, 0.05, { cast: false }); };
  for (let x = -h - 0.5; x > a; x -= 1) cover(x);
  for (let x = h + 0.5; x < b; x += 1) cover(x);
  for (const [x, s] of [[a, -1], [b, 1]]) B.box(MT.concreteDark, x + s * 0.05, -g0 + 0.02, 0, 0.1, 0.084, w + 0.2, { cast: false });
  for (const [u0, u1] of [[a, -h - 0.9], [h + 0.9, b]]) if (u1 > u0) B.box(MT.darkGray, (u0 + u1) / 2, -g0 + 0.004, 0, u1 - u0, 0.02, w, { cast: false }); // (the dark between the covers)
  // somebody put a cone there once
  const cx = az ? D.cone[1] - mz : D.cone[0] - mx, cz = az ? mx - D.cone[0] : D.cone[1] - mz;
  G.loose.cone(...B.toWorld(cx, -g0 + 0.048, cz), B.frame.rot, B.collider(cx, -g0 + 0.3, cz, 0.2, 0.6, 0.2, { tag: 'furn', walkable: false }));
  // the sides, to stand against and climb out over
  for (const s of [-1, 1]) {
    B.collider(0, -g0 - deep / 2, s * (w / 2 + 0.4), L + 1.6, deep, 0.8, { tag: 'floor' });
    B.collider(s * (h + 0.4), -g0 - deep / 2, 0, 0.8, deep, w, { tag: 'floor' });
  }
  G.physics.pits.push(D); (G.world.spots.drains ||= {})[D.id] = D;
}
const rampY = (x) => LOW_ROAD * Math.min(1, Math.max(0, (x - RAMP[0]) / (RAMP[1] - RAMP[0])));
function retainingWalls(B) {
  const slab = (x0, x1, z0, z1, top) => {
    B.setFrame((x0 + x1) / 2, 0, (z0 + z1) / 2, 0);
    B.box(MT.concrete, 0, (top + LOW_ROAD - 0.6) / 2 - B.frameGround(), 0, x1 - x0, top - LOW_ROAD + 0.6, z1 - z0, { collide: true, tag: 'floor', cast: true });
  };
  const rail = (x0, z0, x1, z1, y) => {
    const len = Math.hypot(x1 - x0, z1 - z0), rot = Math.atan2(-(z1 - z0), x1 - x0), n = Math.max(1, Math.round(len / 2));
    B.setFrame((x0 + x1) / 2, 0, (z0 + z1) / 2, rot);
    const q = y - B.frameGround();
    for (const k of [0.5, 0.95]) B.box(MT.steel, 0, q + k, 0, len, 0.05, 0.05);
    for (let i = 0; i <= n; i++) B.box(MT.white, -len / 2 + (i / n) * len, q + 0.5, 0, 0.08, 1.0, 0.08, { cast: true });
    B.collider(0, q + 0.5, 0, len, 1.0, 0.1, { walkable: false });
  };
  // (the ground is a 2 m grid: the drops fall between x 46 and 48, and 50 and 52)
  const s0 = 8.2, s1 = 11.7; // the steps
  slab(46, 47, -21.6, s0, 0.03); rail(46.85, -21.5, 46.85, s0 - 0.1, 0.03);
  slab(46, 47, s1, 16, 0.03); rail(46.85, s1 + 0.1, 46.85, 15.9, 0.03);
  slab(50.6, 52, -62, -28.1, 0.03); rail(51.85, -61.9, 51.85, -28.3, 0.03);
  // beside the way up
  for (let x = 46; x < RAMP[1]; x += 2) {
    slab(x, x + 2, -21.95, -21.6, rampY(x) + 0.5);
    slab(x, x + 2, -28.45, -28.1, x < 52 ? 0.5 : rampY(x) + 0.5);
  }
  const n = 11, x0 = 46, run = 3.4 / n;
  for (let i = 0; i < n; i++) slab(x0 + i * run, x0 + (i + 1) * run + 0.01, s0, s1, 0.03 + (LOW_ROAD * i) / n);
  B.setFrame(x0, 0, (s0 + s1) / 2, 0);
  const g0 = B.frameGround();
  for (const z of [-1.67, 1.67]) {
    B.geo(MT.steel, beamGeo([0, 1 - g0, z], [3.4, LOW_ROAD + 1 - g0, z], 0.06, 0.06), { lx: 0, ly: 0, lz: 0 });
    for (const t of [0, 0.5, 1]) B.box(MT.steel, 3.4 * t, LOW_ROAD * t + 0.5 - g0, z, 0.06, 1.0, 0.06);
  }
}

const TRACK_Y = -2.5;
function campusPads(TR) {
  const pad = (x, z, hx, hz, rot = 0, h = null, f = 10) => TR.addPad({ x, z, hx, hz, rot, h, f });
  // a pad that slopes from h (at `a`) to h1 (at `b`) along x or z
  const slope = (axis, a, b, mid, half, h, h1, f = 0.9) => TR.addPad(axis === 'z'
    ? { x: mid, z: (a + b) / 2, hx: half, hz: (b - a) / 2, rot: 0, h, h1, f }
    : { x: (a + b) / 2, z: mid, hx: half, hz: (b - a) / 2, rot: Math.PI / 2, h, h1, f });
  pad(-13, -17, 63, 53, 0, 0, 16); // plaza, flagpole, west block, hall, admin
  pad(P.mainBld.x, P.mainBld.z, 38, 8, P.mainBld.rot, 0, 6);
  // the track and field sit ~2.5 m below the buildings, ringed by a grass bank
  TR.addPad({ x: P.track.x, z: P.track.z, hx: P.track.L / 2 + P.track.r1 + 1, hz: P.track.r1 + 1, rot: P.track.rot, h: TRACK_Y, f: 3.5, capsule: true });
  pad(P.admin.x, P.admin.z, 23, 11, 0, 0, 10);
  pad(P.workshop.x, P.workshop.z, 32, 7, P.workshop.rot, null, 7);
  pad(P.garage.x, P.garage.z, 18.5, 3.5, P.garage.rot, null, 5);
  pad(96, 37, 14, 17, 0, null, 9); // the deputy director's room + yard
  pad(59, -85, 24, 7, 0, null, 8); // teacher houses
  watPads(TR, slope, { roadZAt }); // โรงเรียนวัดไม้เรียง
  templePads(TR, slope);
  shopPads(TR, shopPlan({ roadNearest, roadZAt })); groceryPads(TR);
  pad(P.recycle[0], P.recycle[1], 3.2, 2.6, 0, LOW_ROAD, 3);
  // The canteen and the futsal court lie level with the road past them, about two
  // metres below the plaza (user). Grass banks at the north and south ends, walls
  // (see retainingWalls) on the plaza side, a road up between the two.
  pad(62, -64.5, 5, 1.5, 0, LOW_ROAD, 6);
  pad(59, 12, 8.5, 4, 0, LOW_ROAD, 4);
  pad(57.65, -2, 9.65, 18, 0, LOW_ROAD, 0.9);
  pad(59.65, -45.8, 7.65, 16.2, 0, LOW_ROAD, 0.9);
  const zs = [14, 22, 30, 38, 46, 54, 62], hs = zs.map((z, i) => (i === 0 ? LOW_ROAD : Math.min(LOW_ROAD, (TR.withRoad(68, z) + TR.withRoad(ROAD_X, z) + TR.withRoad(71.5, z)) / 3)));
  slope('x', RAMP[1], 67.3, -25, 3.15, LOW_ROAD, LOW_ROAD); // the way up
  slope('x', RAMP[0], RAMP[1], -25, 3.15, 0, LOW_ROAD);
  slope('z', -78, -62, ROAD_X, 2.6, -2.6, LOW_ROAD);
  slope('z', -62, 14, ROAD_X, 2.6, LOW_ROAD, LOW_ROAD);
  for (let i = 1; i < zs.length; i++) slope('z', zs[i - 1], zs[i], ROAD_X, 2.6, hs[i - 1], hs[i], 2.2);
}


function buildHills(scene) {
  // a ring of low-poly hills on the horizon; Khao Luang range to the west
  const R = rng(8);
  const geo = new THREE.BufferGeometry();
  const pos = [], col = [];
  const N = 96, r0 = 900, r1 = 1150;
  const cA = new THREE.Color(0x2f4a30), cB = new THREE.Color(0x4f6c4c);
  const hts = [];
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * Math.PI * 2;
    const west = Math.max(0, -Math.cos(a));
    hts.push(40 + R() * 60 + west * 220 * (0.6 + 0.4 * Math.sin(a * 7)) + Math.sin(a * 5) * 25);
  }
  for (let i = 0; i < N; i++) {
    const a0 = (i / N) * Math.PI * 2, a1 = ((i + 1) / N) * Math.PI * 2;
    const p = (a, r, h) => [Math.cos(a) * r + 90, h, Math.sin(a) * r];
    const A = p(a0, r0, -45), B2 = p(a1, r0, -45), C = p(a1, r1, hts[i + 1]), D = p(a0, r1, hts[i]);
    pos.push(...A, ...C, ...B2, ...A, ...D, ...C);
    for (let k = 0; k < 6; k++) { const c = k === 1 || k === 4 || k === 5 ? cB : cA; col.push(c.r, c.g, c.b); }
  }
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.computeVertexNormals();
  const mat = hillMaterial();
  const m = new THREE.Mesh(geo, mat);
  m.frustumCulled = false;
  scene.add(m); G.hills = m; // (they keep their distance on the way to ทานพอ: main.js)
  (G.world.hillMats = G.world.hillMats || []).push(mat);
}
