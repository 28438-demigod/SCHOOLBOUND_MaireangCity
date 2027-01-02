// Geometry batching + collider helpers. Static world geometry is written
// through a Batcher which merges everything per material and per spatial
// chunk (so frustum culling still works) and registers physics boxes.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { G } from '../core/game.js';

const matCache = new Map();

// Material tier: 'low' keeps cheap Lambert shading, 'medium'/'high' use
// physically based materials lit by the sky's environment map.
let tier = 'high';
export function setMaterialTier(q) { tier = q; vcMat = null; }
export function materialTier() { return tier; }

// Shader additions shared by world materials:
//   SB_VAR  large-scale colour variation in world space (breaks up tiling on grass, dirt...)
//   SB_AO   cheap ambient occlusion: walls darken near each floor and ceiling of a storey
const SB_NOISE = `
float sbHash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float sbNoise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(sbHash(i), sbHash(i + vec2(1.0, 0.0)), u.x), mix(sbHash(i + vec2(0.0, 1.0)), sbHash(i + vec2(1.0, 1.0)), u.x), u.y); }`;
// Ground height texture shared by every material (set once the terrain exists)
const TERRAIN_U = { sbTerrain: { value: null }, sbTerrainRect: { value: new THREE.Vector4(0, 0, 0, 0) } };
export function setTerrainTexture(tex, rect) { TERRAIN_U.sbTerrain.value = tex; TERRAIN_U.sbTerrainRect.value.copy(rect); }

export function enhance(m, { variation = 0, ao = false, varScale = 0.045 } = {}) {
  if (tier === 'low' && !variation) return m;
  if (!variation && !ao) return m;
  const key = `sb${variation}|${ao}|${varScale}`;
  m.customProgramCacheKey = () => key;
  m.onBeforeCompile = (sh) => {
    if (ao) { sh.uniforms.sbTerrain = TERRAIN_U.sbTerrain; sh.uniforms.sbTerrainRect = TERRAIN_U.sbTerrainRect; }
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vSbW; varying vec3 vSbN;')
      .replace('#include <project_vertex>', `#include <project_vertex>
        vec4 sbWp = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          sbWp = instanceMatrix * sbWp;
        #endif
        sbWp = modelMatrix * sbWp; vSbW = sbWp.xyz;
        vSbN = normalize(mat3(modelMatrix) * objectNormal);`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vSbW; varying vec3 vSbN;' + (ao ? 'uniform sampler2D sbTerrain; uniform vec4 sbTerrainRect;' : '') + SB_NOISE)
      .replace('#include <map_fragment>', `#include <map_fragment>
        ${variation ? `{ float sbn = sbNoise(vSbW.xz * ${varScale.toFixed(4)}) * 0.6 + sbNoise(vSbW.xz * ${(varScale * 4.7).toFixed(4)}) * 0.4;
          diffuseColor.rgb *= mix(vec3(${(1 - variation * 0.9).toFixed(3)}, ${(1 - variation * 0.7).toFixed(3)}, ${(1 - variation).toFixed(3)}), vec3(${(1 + variation * 0.5).toFixed(3)}, ${(1 + variation * 0.35).toFixed(3)}, ${(1 + variation * 0.1).toFixed(3)}), sbn); }` : ''}
        ${ao ? `{ float sbV = 1.0 - abs(vSbN.y);
          float sbY = vSbW.y - texture2D(sbTerrain, (vSbW.xz - sbTerrainRect.xy) * sbTerrainRect.zw).r;
          float sbF = mod(sbY - 0.3, 3.4);
          float sbA = min(mix(0.6, 1.0, smoothstep(0.0, 0.9, sbF)), mix(0.62, 1.0, smoothstep(0.0, 0.8, sbY)));
          sbA *= mix(0.8, 1.0, smoothstep(3.4, 2.9, sbF));
          diffuseColor.rgb *= mix(1.0, sbA, sbV); }` : ''}`);
  };
  return m;
}

// Material factory. `tile` = metres per texture repeat (u, v).
// Extra PBR options: rough, metal, normalMap, normalScale, roughMap, envI.
export function M(key, o = {}) {
  if (matCache.has(key)) return matCache.get(key);
  const params = { color: o.color ?? 0xffffff };
  if (o.map) params.map = o.map;
  if (o.side) params.side = o.side;
  if (o.transparent) { params.transparent = true; params.opacity = o.opacity ?? 1; params.depthWrite = o.depthWrite ?? false; }
  if (o.alphaTest) params.alphaTest = o.alphaTest;
  if (o.emissive != null) { params.emissive = new THREE.Color(o.emissive); params.emissiveIntensity = o.emissiveIntensity ?? 1; }
  if (o.vertexColors) params.vertexColors = true;
  if (o.fog === false) params.fog = false;
  let m;
  if (o.basic) m = new THREE.MeshBasicMaterial(params);
  else if (tier !== 'low') {
    params.roughness = o.rough ?? 0.88;
    params.metalness = o.metal ?? 0;
    if (o.normalMap && tier === 'high' || o.normalMap && o.normalAlways) { params.normalMap = o.normalMap; const ns = o.normalScale ?? 1; params.normalScale = new THREE.Vector2(ns, ns); }
    if (o.roughMap) params.roughnessMap = o.roughMap;
    if (o.envI != null) params.envMapIntensity = o.envI;
    m = new THREE.MeshStandardMaterial(params);
  } else m = new THREE.MeshLambertMaterial(params);
  m.userData.tile = o.tile || [1, 1];
  m.userData.key = key;
  m.userData.noShadow = !!o.noShadow;
  if (o.keep) m.userData.keep = true;
  if (o.variation || o.ao) enhance(m, { variation: o.variation || 0, ao: !!o.ao, varScale: o.varScale });
  matCache.set(key, m);
  return m;
}
export function getMat(key) { return matCache.get(key); }

// A lit material in the current tier (for characters, vehicles and props built outside the Batcher).
export function litMat(params = {}, pbr = {}) {
  if (tier === 'low') return new THREE.MeshLambertMaterial(params);
  return new THREE.MeshStandardMaterial({ roughness: 0.8, metalness: 0, ...params, ...pbr });
}

// A yellow line round all that is in `g` (what is ready, or wants something): every piece once more, a little larger and seen
// from within. `w`: how thick, in metres. (Roblox has its own outline: roblox/lib/builder.luau.)
const rimMat = new THREE.MeshBasicMaterial({ color: 0xffd21f, side: THREE.BackSide });
export function rim(g, on, w = 0.02) {
  if (!on === !g.userData.rim) return;
  if (!g.userData.rims) {
    if (!on) return; const l = [], all = [], size = new THREE.Vector3(); g.traverse((o) => { if (o.isMesh) all.push(o); });
    for (const o of all) { o.geometry.computeBoundingBox(); o.geometry.boundingBox.getSize(size).multiply(o.scale); const q = new THREE.Mesh(o.geometry, rimMat); q.scale.set(1 + 2 * w / Math.max(size.x, 0.01), 1 + 2 * w / Math.max(size.y, 0.01), 1 + 2 * w / Math.max(size.z, 0.01)); o.add(q); l.push(q); }
    g.userData.rims = l;
  }
  g.userData.rim = !!on; for (const q of g.userData.rims) q.visible = !!on;
}

// Plain-colour materials are baked into vertex colours and share one
// material, so a whole chunk of them is a single draw call. A faint detail
// texture (1 m repeat) keeps the flat colours from looking like plastic.
let vcMat = null;
let detailTex = null;
export function setDetailTexture(t) { detailTex = t; vcMat = null; }
function getVc() {
  if (vcMat) return vcMat;
  vcMat = tier === 'low'
    ? new THREE.MeshLambertMaterial({ vertexColors: true })
    : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0, map: detailTex || null });
  vcMat.userData.key = 'vc';
  enhance(vcMat, { ao: true });
  return vcMat;
}
function bakeable(m) {
  const plain = m.isMeshLambertMaterial || (m.isMeshStandardMaterial && m.metalness === 0 && Math.abs(m.roughness - 0.88) < 0.001 && !m.normalMap && !m.roughnessMap);
  return plain && !m.map && !m.transparent && m.side === THREE.FrontSide && !m.vertexColors &&
    (!m.emissive || m.emissive.getHex() === 0) && !m.alphaTest && m.fog !== false && !m.userData.keep;
}

// Scale box UVs so textures tile in metres instead of stretching per face.
export function scaleBoxUV(geo, sx, sy, sz, tu, tv) {
  const uv = geo.attributes.uv;
  const dims = [[sz, sy], [sz, sy], [sx, sz], [sx, sz], [sx, sy], [sx, sy]];
  for (let f = 0; f < 6; f++) {
    const [w, h] = dims[f];
    for (let k = 0; k < 4; k++) {
      const i = f * 4 + k;
      uv.setXY(i, uv.getX(i) * (w / tu), uv.getY(i) * (h / tv));
    }
  }
  uv.needsUpdate = true;
  return geo;
}

const _m4 = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _v = new THREE.Vector3();
const _s = new THREE.Vector3(1, 1, 1);
const _up = new THREE.Vector3(0, 1, 0);

export class Batcher {
  constructor(chunkSize = 48) {
    this.chunk = chunkSize;
    this.groups = new Map();
    this.frame = { x: 0, y: 0, z: 0, rot: 0, world: true, gy: 0 };
    this.drape = false;
    this.chunkOverride = null;
    this.meshes = [];
  }

  // Heights in a frame are relative to the ground. A frame placed somewhere
  // (a building, a prop group) sits rigidly on the ground at its origin; the
  // world frame (0,0,0,0) drapes each element onto the ground under it.
  setFrame(x = 0, y = 0, z = 0, rot = 0) {
    const world = x === 0 && z === 0 && rot === 0;
    const T = this.drape ? G.terrain : null;
    this.frame = { x, y, z, rot, world, gy: T && !world ? T.h(x, z) : 0 };
    return this;
  }
  frameGround() { return this.frame.gy; }
  // Sit the current frame level on sloping ground: raise it to the highest
  // point under the footprint and return how far the ground drops below it.
  fitGround(hx, hz) {
    const T = this.drape ? G.terrain : null, f = this.frame;
    if (!T) return 0;
    const c = Math.cos(f.rot), s = Math.sin(f.rot);
    let hi = -Infinity, lo = Infinity;
    for (const u of [-1, 0, 1]) for (const v of [-1, 0, 1]) {
      const lx = u * hx, lz = v * hz, y = T.h(f.x + lx * c + lz * s, f.z - lx * s + lz * c);
      hi = Math.max(hi, y); lo = Math.min(lo, y);
    }
    f.gy = hi;
    return hi - lo;
  }
  // concrete footing under a fitted frame (hidden on flat ground)
  footing(m, hx, hz, drop) {
    if (drop < 0.04) return;
    this.box(m, 0, -(drop + 0.3) / 2 + 0.02, 0, hx * 2, drop + 0.34, hz * 2, { cast: false });
  }

  toWorld(lx, ly, lz, raw = false) {
    const f = this.frame, c = Math.cos(f.rot), s = Math.sin(f.rot);
    const wx = f.x + lx * c + lz * s, wz = f.z - lx * s + lz * c;
    let gy = 0;
    if (!raw && this.drape && G.terrain) gy = f.world ? G.terrain.h(wx, wz) : f.gy;
    return [wx, f.y + ly + gy, wz];
  }

  // Add an arbitrary geometry expressed in the current local frame.
  geo(m, geometry, opt = {}) {
    const f = this.frame;
    const [wx, wy, wz] = this.toWorld(opt.lx || 0, opt.ly || 0, opt.lz || 0, !!opt.noDrape);
    _q.setFromAxisAngle(_up, f.rot + (opt.rot || 0));
    _v.set(wx, wy, wz);
    _m4.compose(_v, _q, opt.scale ? _s.set(opt.scale[0], opt.scale[1], opt.scale[2]) : _s.set(1, 1, 1));
    const g = geometry.index ? geometry.toNonIndexed() : geometry.clone();
    g.applyMatrix4(_m4);
    if (!g.attributes.uv) {
      const n = g.attributes.position.count;
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    }
    const bake = bakeable(m);
    if (bake) {
      const n = g.attributes.position.count, col = new Float32Array(n * 3), c = m.color;
      for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
      g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    } else if (g.attributes.color && !m.vertexColors) g.deleteAttribute('color');
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k);
    const ck = opt.chunk || this.chunkOverride || `${Math.floor(wx / this.chunk)},${Math.floor(wz / this.chunk)}`;
    const cast = opt.cast !== false && !m.userData.noShadow;
    const gm = bake ? getVc() : m;
    const key = gm.userData.key + '|' + ck + '|' + (cast ? 1 : 0) + (opt.detail ? '|d' : '');
    let grp = this.groups.get(key);
    if (!grp) { grp = { m: gm, geos: [], cast, chunk: ck, detail: !!opt.detail }; this.groups.set(key, grp); }
    grp.geos.push(g);
    return g;
  }

  // Axis-aligned (in local frame) box. Centre lx,ly,lz; size sx,sy,sz.
  box(m, lx, ly, lz, sx, sy, sz, opt = {}) {
    const t = opt.uv || m.userData.tile || [1, 1];
    const g = new THREE.BoxGeometry(sx, sy, sz);
    scaleBoxUV(g, sx, sy, sz, t[0], t[1]);
    this.geo(m, g, { lx, ly, lz, rot: opt.rot, cast: opt.cast, chunk: opt.chunk });
    if (opt.collide) this.collider(lx, ly, lz, sx, sy, sz, { rot: opt.rot, tag: opt.tag, walkable: opt.collide !== 'wall' });
    return g;
  }

  // a thin bar between two places given in the world (a wire from post to post)
  beamWorld(m, a, b, thick, high = thick) {
    const f = this.frame, d = this.drape; this.frame = { x: 0, y: 0, z: 0, rot: 0, world: true, gy: 0 }; this.drape = false;
    const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], off = (p) => p.map((v, i) => v - mid[i]);
    this.geo(m, beamGeo(off(a), off(b), thick, high), { lx: mid[0], ly: mid[1], lz: mid[2] });
    this.frame = f; this.drape = d;
  }

  collider(lx, ly, lz, sx, sy, sz, opt = {}) {
    const [wx, wy, wz] = this.toWorld(lx, ly, lz);
    return G.physics.add({
      x: wx, z: wz, hx: sx / 2, hz: sz / 2, rot: this.frame.rot + (opt.rot || 0),
      minY: wy - sy / 2, maxY: wy + sy / 2, tag: opt.tag, walkable: opt.walkable !== false, solid: opt.solid !== false
    });
  }

  // Vertical plane (sign / poster) facing local +z unless rotated.
  plane(m, lx, ly, lz, w, h, opt = {}) {
    const g = new THREE.PlaneGeometry(w, h);
    if (opt.uvRepeat) { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * opt.uvRepeat[0], uv.getY(i) * opt.uvRepeat[1]); }
    if (opt.flat) g.rotateX(-Math.PI / 2);
    // small signs/posters are "detail": hidden at a distance (see main.js cullDetail)
    return this.geo(m, g, { lx, ly, lz, rot: opt.rot, cast: false, chunk: opt.chunk, detail: w * h < 4 });
  }

  cylinder(m, lx, ly, lz, rTop, rBot, h, seg = 8, opt = {}) {
    const g = new THREE.CylinderGeometry(rTop, rBot, h, seg, 1, !!opt.open);
    if (opt.uv) { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * opt.uv[0], uv.getY(i) * opt.uv[1]); }
    this.geo(m, g, { lx, ly, lz, rot: opt.rot, cast: opt.cast, chunk: opt.chunk });
    if (opt.collide) this.collider(lx, ly, lz, rBot * 1.6, h, rBot * 1.6, { tag: opt.tag, walkable: opt.collide !== 'wall' });
  }

  build(scene) {
    for (const grp of this.groups.values()) {
      if (!grp.geos.length) continue;
      const merged = mergeGeometries(grp.geos, false);
      if (!merged) { console.warn('merge failed', grp.m.userData.key); continue; }
      merged.computeBoundingSphere();
      merged.computeBoundingBox();
      const mesh = new THREE.Mesh(merged, grp.m);
      mesh.castShadow = grp.cast;
      mesh.receiveShadow = !grp.m.transparent;
      mesh.matrixAutoUpdate = false;
      mesh.updateMatrix();
      mesh.userData.chunk = grp.chunk;
      if (grp.detail) mesh.userData.detail = true;
      scene.add(mesh);
      this.meshes.push(mesh);
      for (const g of grp.geos) g.dispose();
    }
    this.groups.clear();
    return this.meshes;
  }
}

// ---------------------------------------------------------------- roofs ----
// Hip roof over a w x d rectangle centred at origin, eaves at y=0.
export function hipRoofGeo(w, d, h, tile = 2) {
  const hw = w / 2, hd = d / 2;
  const ridge = Math.max(0, hw - hd);
  const pts = [];
  const quad = (a, b, c, d2) => { pts.push(a, b, c, a, c, d2); };
  const tri = (a, b, c) => { pts.push(a, b, c); };
  const A = [-hw, 0, -hd], B = [hw, 0, -hd], C = [hw, 0, hd], D = [-hw, 0, hd];
  const R1 = [-ridge, h, 0], R2 = [ridge, h, 0];
  quad(A, R1, R2, B); // front slope (-z)
  quad(C, R2, R1, D); // back slope (+z)
  tri(D, R1, A);      // left
  tri(B, R2, C);      // right
  return trianglesToGeo(pts, tile);
}

// Thai hip-and-gable roof (จั่วผสมปั้นหยา): hipped at the eaves, with a small
// vertical gable at each end above the hips. Returns { roof, gables, rakes }
// where `rakes` are the gable edges [x, [y0, z0], [y1, z1]] for bargeboards.
export function thaiRoofGeo(w, d, h, tile = 1.2, endRun = 2.2) {
  const hw = w / 2, hd = d / 2;
  const s = h / hd, r = Math.min(endRun, hw * 0.4), h1 = s * r, g = hd - r;
  const pts = [];
  const quad = (a, b, c, d2) => { pts.push(a, b, c, a, c, d2); };
  for (const sz of [-1, 1]) {
    const A = [-hw, 0, sz * hd], B = [hw, 0, sz * hd], C = [hw - r, h1, sz * g], D = [hw - r, h, 0], E = [-hw + r, h, 0], F = [-hw + r, h1, sz * g];
    if (sz < 0) { quad(A, F, C, B); quad(F, E, D, C); } else { quad(B, C, F, A); quad(C, D, E, F); }
  }
  for (const sx of [-1, 1]) {
    const a = [sx * hw, 0, -hd], b = [sx * hw, 0, hd], c = [sx * (hw - r), h1, g], d2 = [sx * (hw - r), h1, -g];
    if (sx < 0) quad(b, c, d2, a); else quad(a, d2, c, b);
  }
  const roof = trianglesToGeo(pts, tile);
  const gp = [];
  for (const sx of [-1, 1]) {
    const x = sx * (hw - r);
    const a = [x, h1, -g], b = [x, h, 0], c = [x, h1, g];
    if (sx < 0) gp.push(c, b, a); else gp.push(a, b, c); // face outwards (±x)
  }
  const gables = trianglesToGeo(gp, 2);
  const rakes = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) rakes.push([sx * (hw - r), [h1, sz * g], [h, 0]]);
  return { roof, gables, rakes, h1, g, r };
}

// A box stretched between two points (beams, bargeboards, braces).
export function beamGeo(p0, p1, thick = 0.15, height = 0.3) {
  const v0 = new THREE.Vector3(...p0), v1 = new THREE.Vector3(...p1);
  const L = v0.distanceTo(v1);
  const g = new THREE.BoxGeometry(thick, height, L);
  const dir = v1.clone().sub(v0).normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir);
  g.applyQuaternion(q);
  const m = v0.clone().add(v1).multiplyScalar(0.5);
  g.translate(m.x, m.y, m.z);
  return g;
}

export function gableRoofGeo(w, d, h, tile = 2) {
  const hw = w / 2, hd = d / 2;
  const pts = [];
  const A = [-hw, 0, -hd], B = [hw, 0, -hd], C = [hw, 0, hd], D = [-hw, 0, hd];
  const R1 = [-hw, h, 0], R2 = [hw, h, 0];
  pts.push(A, R1, R2, A, R2, B);
  pts.push(C, R2, R1, C, R1, D);
  // gable ends
  pts.push(D, R1, A);
  pts.push(B, R2, C);
  return trianglesToGeo(pts, tile);
}

export function trianglesToGeo(pts, tile) {
  const pos = new Float32Array(pts.length * 3);
  const uv = new Float32Array(pts.length * 2);
  for (let i = 0; i < pts.length; i += 3) {
    const a = pts[i], b = pts[i + 1], c = pts[i + 2];
    // planar UV per triangle: project on dominant plane
    const ux = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const vx = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const n = [ux[1] * vx[2] - ux[2] * vx[1], ux[2] * vx[0] - ux[0] * vx[2], ux[0] * vx[1] - ux[1] * vx[0]];
    const an = n.map(Math.abs);
    for (let k = 0; k < 3; k++) {
      const p = pts[i + k];
      pos.set(p, (i + k) * 3);
      // corrugations run from eave to ridge: u follows the eave line
      let u, v;
      if (an[2] >= an[0]) { u = p[0]; v = Math.abs(p[2]) + p[1]; }
      else { u = p[2]; v = Math.abs(p[0]) + p[1]; }
      uv[(i + k) * 2] = u / tile; uv[(i + k) * 2 + 1] = v / tile;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

// Flat polygon (XZ) at y=0 with world-scale UVs; points [[x,z],...]
export function polyGeo(points, tile = 4) {
  const shape = new THREE.Shape(points.map(([x, z]) => new THREE.Vector2(x, -z)));
  const g = new THREE.ShapeGeometry(shape);
  g.rotateX(-Math.PI / 2);
  const pos = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / tile, pos.getZ(i) / tile);
  return g;
}

// Ribbon along a polyline (roads, paths). Returns geometry with u across, v along.
export function ribbonGeo(points, width, vTile = 12, y = 0) {
  const pos = [], uv = [], idx = [];
  let acc = 0;
  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    const a = points[Math.max(0, i - 1)], b = points[Math.min(points.length - 1, i + 1)];
    let dx = b[0] - a[0], dz = b[1] - a[1];
    const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    const nx = -dz, nz = dx;
    if (i > 0) acc += Math.hypot(p[0] - points[i - 1][0], p[1] - points[i - 1][1]);
    pos.push(p[0] + nx * width / 2, y, p[1] + nz * width / 2, p[0] - nx * width / 2, y, p[1] - nz * width / 2);
    uv.push(1, acc / vTile, 0, acc / vTile);
    // counter-clockwise seen from above, so the strip faces up (and is not culled)
    if (i > 0) { const k = i * 2; idx.push(k - 2, k, k - 1, k - 1, k, k + 1); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  // ensure normals point up
  const n = g.attributes.normal;
  for (let i = 0; i < n.count; i++) if (n.getY(i) < 0) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i));
  return g;
}

// Stadium (rounded rectangle) outline points; straight length L, radius r.
export function stadiumPoints(L, r, seg = 16) {
  const pts = [];
  for (let i = 0; i <= seg; i++) { const a = -Math.PI / 2 + (i / seg) * Math.PI; pts.push([L / 2 + Math.cos(a) * r, Math.sin(a) * r]); }
  for (let i = 0; i <= seg; i++) { const a = Math.PI / 2 + (i / seg) * Math.PI; pts.push([-L / 2 + Math.cos(a) * r, Math.sin(a) * r]); }
  return pts;
}

// Ring between two stadium outlines (running track)
export function stadiumRingGeo(L, r0, r1, seg = 20, tile = 2) {
  const inner = stadiumPoints(L, r0, seg), outer = stadiumPoints(L, r1, seg);
  const pos = [], uv = [], idx = [];
  for (let i = 0; i < inner.length; i++) {
    pos.push(inner[i][0], 0, inner[i][1], outer[i][0], 0, outer[i][1]);
    uv.push(inner[i][0] / tile, inner[i][1] / tile, outer[i][0] / tile, outer[i][1] / tile);
    const n = inner.length;
    const j = (i + 1) % n;
    idx.push(i * 2, j * 2, i * 2 + 1, i * 2 + 1, j * 2, j * 2 + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  const n = g.attributes.normal;
  for (let i = 0; i < n.count; i++) if (n.getY(i) < 0) n.setXYZ(i, 0, 1, 0);
  return g;
}

// Closed line loop as thin ribbon (lane markings)
export function loopLineGeo(points, width = 0.08) {
  const pts = [...points, points[0]];
  return ribbonGeo(pts, width, 1, 0);
}
