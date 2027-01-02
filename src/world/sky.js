// Sky dome with drifting tropical cumulus, sun and moon, day/night cycle,
// image-based lighting from the sky (PMREM), sun shadows, rain and lamps.
import * as THREE from 'three';
import { G } from '../core/game.js';
import { clamp, lerp, rng, smooth } from '../core/util.js';
import { NightLights } from './nightlights.js';
import { getMat } from './builder.js';

const COVER = { x0: -160, x1: 340, z0: -275, z1: 190, cell: 0.5 };

const SKY_VS = `
varying vec3 vDir;
void main(){ vDir = position; vec4 p = modelViewMatrix * vec4(position,1.0); gl_Position = projectionMatrix * p; gl_Position.z = gl_Position.w; }`;

const SKY_FS = `
uniform vec3 top; uniform vec3 horizon; uniform vec3 ground; uniform vec3 sunDir; uniform vec3 sunCol; uniform vec3 moonDir;
uniform float night; uniform float uTime; uniform float uCover; uniform float uRain; uniform float uSunUp;
varying vec3 vDir;
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p){
  vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p){
  float a = 0.5, s = 0.0;
  for (int i = 0; i < OCT; i++) { s += a * vnoise(p); p = p * 2.07 + vec2(1.7, 9.2); a *= 0.5; }
  return s;
}
void main(){
  vec3 d = normalize(vDir);
  float h = d.y;
  vec3 c = mix(horizon, top, pow(clamp(h, 0.0, 1.0), 0.48));
  c = mix(c, horizon * 1.04, exp(-max(h, 0.0) * 14.0) * 0.45);
  c = mix(c, ground, smoothstep(0.0, -0.06, h));
  vec3 sd = normalize(sunDir);
  float s = max(dot(d, sd), 0.0);
  c += sunCol * uSunUp * (pow(s, 6.0) * 0.16 + pow(s, 48.0) * 0.4);
  float disc = smoothstep(0.99955, 0.99975, s) * uSunUp;
#ifdef CLOUDS
  if (h > 0.0) {
    vec2 uv = d.xz / (h + 0.09) * 2.2 + vec2(uTime * 0.006, uTime * 0.002);
    float base = vnoise(uv * 0.23 + 7.0);
    float n = fbm(uv);
    float thr = mix(0.66, 0.34, uCover) + (0.5 - base) * 0.22;
    float dens = smoothstep(thr, thr + 0.13, n);
    float thick = smoothstep(thr + 0.05, thr + 0.32, n);
    float n2 = fbm(uv + sd.xz * 0.05);
    float lit = clamp(0.62 + (n - n2) * 5.0, 0.0, 1.0);
    vec3 cLit = mix(vec3(1.0), sunCol * 1.1, 0.35) * mix(1.05, 0.05, night);
    vec3 cShade = mix(vec3(0.62, 0.66, 0.74), horizon, 0.35) * mix(1.0, 0.55, uRain) * mix(1.0, 0.12, night);
    vec3 cc = mix(cLit, cShade, thick * 0.75 * (1.0 - lit * 0.6));
    cc = mix(cc, cShade * 0.8, uRain * 0.5);
    cc += sunCol * uSunUp * pow(s, 14.0) * (1.0 - thick) * 1.4;
    float a = dens * smoothstep(0.0, 0.14, h);
    disc *= 1.0 - a;
    c = mix(c, cc, a);
  }
#endif
  c += sunCol * disc * 8.0;
#ifdef CLOUDS
  if (night > 0.0 && h > 0.0) {
    vec3 q = floor(d * 260.0);
    float n = fract(sin(dot(q, vec3(12.9898, 78.233, 45.164))) * 43758.5453);
    float tw = 0.7 + 0.3 * sin(uTime * 3.0 + n * 60.0);
    c += vec3(step(0.9972, n)) * night * smoothstep(0.02, 0.3, h) * tw * (1.0 - uRain);
    float m = dot(d, normalize(moonDir));
    c += vec3(0.85, 0.9, 1.0) * smoothstep(0.99935, 0.9996, m) * night * 1.4;
    c += vec3(0.25, 0.3, 0.45) * pow(max(m, 0.0), 40.0) * night * 0.35;
  }
#endif
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

const KEYS = [
  // minute of day, top, horizon, sun colour, sun intensity, ambient intensity, fog colour
  // (the nights are lighter than they would be: user)
  [0, 0x0c1a40, 0x223462, 0x334466, 0.0, 0.46, 0x1c2a4c],
  [300, 0x0d1c44, 0x26386a, 0x445577, 0.0, 0.46, 0x202e54],
  [345, 0x34507e, 0xf0a070, 0xff9a58, 0.7, 0.42, 0xc49a88],
  [420, 0x3f78c8, 0xc8daee, 0xffe8cc, 2.0, 0.75, 0xb9cde2],
  [720, 0x2f6cc8, 0xcfe1f4, 0xfff6ea, 2.6, 0.9, 0xc4d7ec],
  [990, 0x3a74c6, 0xd6e2ec, 0xffeed6, 2.4, 0.85, 0xcad8e6],
  [1080, 0x3b5a8a, 0xf2a060, 0xff9248, 1.3, 0.6, 0xd2987a],
  [1125, 0x1b2550, 0x6a4868, 0x884466, 0.12, 0.42, 0x3a3050],
  [1200, 0x0c1a40, 0x223462, 0x334466, 0.0, 0.44, 0x1c2a4c],
  [1440, 0x0c1a40, 0x223462, 0x334466, 0.0, 0.46, 0x1c2a4c]
];

// The setting "always day": from morning to afternoon the light is that of the clock; for the
// rest of the day and all night the sun goes slowly back to where it stood in the morning, so
// that it never jumps. The clock itself and everything that follows it go on as ever.
const DAY = [480, 960];
export const dayLight = (m) => (m >= DAY[0] && m <= DAY[1] ? m : DAY[1] - (DAY[1] - DAY[0]) * smooth(((m - DAY[1] + 1440) % 1440) / (1440 - DAY[1] + DAY[0])));

const _c1 = new THREE.Color(), _c2 = new THREE.Color(), _grey = new THREE.Color(0x8a939c);

const SPELL = 420; // seconds
export class Sky {
  constructor(scene, renderer, quality = 'high') {
    this.scene = scene;
    this.renderer = renderer;
    this.uniforms = {
      top: { value: new THREE.Color() }, horizon: { value: new THREE.Color() }, ground: { value: new THREE.Color(0x3a4a3a) },
      sunDir: { value: new THREE.Vector3(0, 1, 0) }, sunCol: { value: new THREE.Color(1, 1, 1) }, night: { value: 0 },
      moonDir: { value: new THREE.Vector3(-0.4, 0.6, 0.3).normalize() },
      uTime: { value: 0 }, uCover: { value: 0.45 }, uRain: { value: 0 }, uSunUp: { value: 1 }
    };
    const oct = quality === 'low' ? 3 : quality === 'medium' ? 4 : 5;
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1400, 48, 24), new THREE.ShaderMaterial({
      vertexShader: SKY_VS, fragmentShader: SKY_FS, uniforms: this.uniforms, side: THREE.BackSide, depthWrite: false, fog: false,
      defines: { OCT: oct, CLOUDS: 1 }
    }));
    dome.frustumCulled = false;
    dome.renderOrder = -10;
    scene.add(dome);
    this.dome = dome;

    this.hemi = new THREE.HemisphereLight(0xcfe6ff, 0x5d6b45, 0.6);
    scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight(0xffffff, 2);
    this.sun.position.set(50, 100, 30);
    this.sun.castShadow = false;
    this.sun.shadow.bias = -0.0003;
    this.sun.shadow.normalBias = 0.035;
    this.sun.shadow.radius = 3;
    this.sun.shadow.blurSamples = 12;
    scene.add(this.sun);
    scene.add(this.sun.target);
    this.fog = new THREE.Fog(0xcadcef, 70, 620);
    scene.fog = this.fog;
    this.rain = 0;
    this.rainTarget = 0;
    this.weatherTimer = 600; this.net = this.spell = null;
    this.cover = 0.45;
    this.r = rng(5);
    this.time = 0;

    // image-based lighting: the sky (without clouds) plus a dark ground,
    // filtered into an environment map for reflections and soft ambient
    this.useEnv = quality !== 'low';
    if (this.useEnv) {
      this.renderer = renderer; this.pmrem = new THREE.PMREMGenerator(renderer);
      this.envScene = new THREE.Scene();
      const envMat = new THREE.ShaderMaterial({
        vertexShader: SKY_VS, fragmentShader: SKY_FS, uniforms: this.uniforms, side: THREE.BackSide, depthWrite: false, fog: false,
        defines: { OCT: 1 }
      });
      this.envScene.add(new THREE.Mesh(new THREE.SphereGeometry(100, 32, 16), envMat));
      this.envGround = new THREE.Mesh(new THREE.CircleGeometry(90, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x3d4a30 }));
      this.envGround.position.y = -2;
      this.envScene.add(this.envGround);
      this.envRT = null;
      this.envKey = '';
      this.envTimer = 0;
    }

    // rain streaks around the camera: [x, y, z, height of the roof over that spot]
    const N = 1600;
    const pos = new Float32Array(N * 6), drops = this.drops = new Float32Array(N * 4);
    for (let i = 0; i < N; i++) {
      const x = (this.r() - 0.5) * 60, y = this.r() * 30, z = (this.r() - 0.5) * 60;
      drops.set([x, y, z, NaN], i * 4);
    }
    const rg = new THREE.BufferGeometry();
    rg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.rainMesh = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: 0xaabbcc, transparent: true, opacity: 0.0, fog: true }));
    this.rainMesh.frustumCulled = false;
    scene.add(this.rainMesh);

    this.lampSprites = [];
    this.lampLights = []; this.search = null; this.lent = null;
    this.dayFactor = 1; this.alwaysDay = false;
    this.hillMats = (G.world && G.world.hillMats) || [];
  }

  // Nothing falls through a roof: the height of whatever is on top at every spot,
  // read once from a picture of the finished map taken straight from above.
  buildCover() {
    const { x0, x1, z0, z1 } = COVER, w = (x1 - x0) / COVER.cell, h = (z1 - z0) / COVER.cell, r = this.renderer;
    const cam = new THREE.OrthographicCamera((x0 - x1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, (z0 - z1) / 2, 1, 400);
    cam.position.set((x0 + x1) / 2, 200, (z0 + z1) / 2); cam.up.set(0, 0, -1); cam.lookAt(cam.position.x, 0, cam.position.z);
    const mat = new THREE.ShaderMaterial({
      side: THREE.DoubleSide, fog: false, toneMapped: false,
      vertexShader: 'varying float vH; void main(){ vec4 p = modelMatrix * vec4(position, 1.0); vH = p.y; gl_Position = projectionMatrix * viewMatrix * p; }',
      fragmentShader: 'varying float vH; void main(){ float k = clamp((vH + 60.0) / 120.0, 0.0, 0.9999) * 255.0; gl_FragColor = vec4(floor(k) / 255.0, fract(k), 0.0, 1.0); }'
    });
    const rt = new THREE.WebGLRenderTarget(w, h, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false });
    const kids = this.scene.children, seen = kids.map((o) => o.visible), auto = r.shadowMap.autoUpdate, cc = r.getClearColor(new THREE.Color()), ca = r.getClearAlpha();
    for (const o of kids) o.visible = !!(o.isMesh && o.userData.chunk);
    this.scene.overrideMaterial = mat; r.shadowMap.autoUpdate = false;
    r.setRenderTarget(rt); r.setClearColor(0, 0); r.clear(); r.render(this.scene, cam);
    const px = new Uint8Array(w * h * 4);
    r.readRenderTargetPixels(rt, 0, 0, w, h, px);
    r.setRenderTarget(null); r.setClearColor(cc, ca);
    this.scene.overrideMaterial = null; r.shadowMap.autoUpdate = auto;
    kids.forEach((o, i) => { o.visible = seen[i]; });
    rt.dispose(); mat.dispose();
    const top = this.cover2d = new Float32Array(w * h);
    for (let i = 0; i < w * h; i++) top[i] = (px[i * 4] + px[i * 4 + 1] / 255) / 255 * 120 - 60;
    this.coverW = w; this.coverH = h;
  }
  // height of the topmost thing at (x, z); -60 where there is only sky over the ground
  topAt(x, z) {
    if (!this.cover2d) return -60;
    const i = Math.floor((x - COVER.x0) / COVER.cell), j = Math.floor((COVER.z1 - z) / COVER.cell);
    return i < 0 || j < 0 || i >= this.coverW || j >= this.coverH ? this.farRoof(x, z) : this.cover2d[j * this.coverW + i];
  }
  farRoof(x, z) { const r = G.world && G.world.spots.home && G.world.spots.home.roof; return r && x > r[0] && x < r[1] && z > r[2] && z < r[3] ? r[4] : -60; } // (our house lies beyond that picture)
  covered(x, y, z) { return this.topAt(x, z) > y; }

  // The drops stay where they are in the world while the camera moves; those that
  // leave the box round it come back in on the other side.
  fallRain(dt, cam) {
    const D = this.drops, p = this.rainMesh.geometry.attributes.position, A = p.array, wrap = (v, c, lo, len) => c + lo + (((v - c - lo) % len) + len) % len;
    const v = G.player && G.player.vehicle, cab = v && v.spec.car ? 7 : 0; // dry inside the cab
    for (let i = 0, q = 0; i < D.length; i += 4, q += 6) {
      const x = D[i], z = D[i + 2];
      if (Math.abs(x - cam.x) > 30 || Math.abs(z - cam.z) > 30 || D[i + 3] !== D[i + 3]) {
        D[i] = wrap(x, cam.x, -30, 60); D[i + 2] = wrap(z, cam.z, -30, 60);
        D[i + 3] = this.topAt(D[i], D[i + 2]);
      }
      D[i + 1] = wrap(D[i + 1] - dt * 22, cam.y, -10, 30);
      const dry = D[i + 1] - 0.35 < D[i + 3] || (cab && (D[i] - cam.x) ** 2 + (D[i + 2] - cam.z) ** 2 < cab), y = dry ? -500 : D[i + 1];
      A[q] = D[i]; A[q + 1] = y; A[q + 2] = D[i + 2];
      A[q + 3] = D[i] + 0.05; A[q + 4] = dry ? -500 : y - 0.7; A[q + 5] = D[i + 2] + 0.05;
    }
    p.needsUpdate = true;
  }

  initLamps() {
    this.night = new NightLights(this.scene);
    this.lampSprites = this.night.sprites; this.lampLights = this.night.lights;
  }

  setShadows(enabled, size = 2048) {
    this.sun.castShadow = enabled;
    if (enabled) {
      this.sun.shadow.mapSize.set(size, size);
      const c = this.sun.shadow.camera;
      const ext = size >= 4096 ? 95 : size >= 2048 ? 72 : 50;
      c.left = -ext; c.right = ext; c.top = ext; c.bottom = -ext; c.near = 1; c.far = 420;
      c.updateProjectionMatrix();
      this.shadowSnap = (ext * 2) / size * 4;
      if (this.sun.shadow.map) { this.sun.shadow.map.dispose(); this.sun.shadow.map = null; }
    }
  }

  updateEnv(force) {
    if (!this.useEnv) return;
    const key = Math.round(this.uniforms.top.value.r * 60) + ',' + Math.round(this.uniforms.horizon.value.g * 60) + ',' + Math.round(this.sun.intensity * 10) + ',' + Math.round(this.rain * 10);
    if (!force && key === this.envKey) return;
    this.envKey = key;
    const old = this.envRT;
    const fogOld = this.envScene.fog;
    this.envRT = this.pmrem.fromScene(this.envScene, 0, 0.1, 200);
    this.envScene.fog = fogOld;
    this.scene.environment = this.envRT.texture;
    if (old) old.dispose();
  }

  // The phone's screen was off and the browser took the graphics chip away: pictures come back by
  // themselves, but not what was painted on the chip. The light from the sky is such a thing: it came
  // back black, and the whole map was dark (user). So it is made again.
  renew() {
    if (!this.useEnv) return;
    this.pmrem = new THREE.PMREMGenerator(this.renderer); this.envRT = null; this.envKey = ''; this.envTimer = 0;
    this.updateEnv(true);
  }

  setAlwaysDay(on) { if (this.alwaysDay !== !!on) { this.alwaysDay = !!on; this.envTimer = 0; } }

  update(dt, minute, camPos) {
    this.time += dt;
    if (this.alwaysDay) minute = dayLight(minute);
    let a = KEYS[0], b = KEYS[1];
    for (let i = 0; i < KEYS.length - 1; i++) if (minute >= KEYS[i][0] && minute <= KEYS[i + 1][0]) { a = KEYS[i]; b = KEYS[i + 1]; break; }
    const t = smooth(clamp((minute - a[0]) / (b[0] - a[0] || 1), 0, 1));
    const col = (ia, ib, out) => out.set(ia).lerp(_c2.set(ib), t);
    const rainK = this.rain;
    const U = this.uniforms;
    col(a[1], b[1], U.top.value).lerp(_grey, rainK * 0.6);
    col(a[2], b[2], U.horizon.value).lerp(_grey, rainK * 0.5);
    const sunC = col(a[3], b[3], new THREE.Color());
    let sunI = lerp(a[4], b[4], t) * (1 - rainK * 0.7);
    const amb = lerp(a[5], b[5], t) * (1 - rainK * 0.25);
    col(a[6], b[6], this.fog.color).lerp(_grey, rainK * 0.5);
    this.fog.far = lerp(620, 230, rainK);
    this.fog.near = lerp(70, 20, rainK);

    // sun path: rises in the east around 06:00, sets west around 18:30, a little to the south (8°N)
    const dayT = (minute - 360) / (1110 - 360);
    const ang = dayT * Math.PI;
    const sd = new THREE.Vector3(Math.cos(ang), Math.sin(ang) * 0.95, 0.25).normalize();
    const isDay = dayT >= -0.02 && dayT <= 1.02;
    U.sunDir.value.copy(isDay ? sd : new THREE.Vector3(0, -1, 0));
    U.sunCol.value.copy(sunC);
    U.uSunUp.value = clamp((sd.y + 0.04) * 8, 0, 1) * (isDay ? 1 : 0) * (1 - rainK * 0.85);
    const night = 1 - clamp((sunI - 0.05) / 0.6, 0, 1);
    U.night.value = night;
    U.uTime.value = this.time;
    U.uRain.value = rainK;
    U.uCover.value = clamp(this.cover + rainK * 0.6, 0, 1);
    this.dayFactor = 1 - night;

    if (!isDay) { sunI = 0.85 * (1 - rainK * 0.4); this.sun.color.set(0x9db4ea); } // (the moon)
    else this.sun.color.copy(sunC);
    this.sun.intensity = sunI;
    // with an environment map most of the ambient comes from the sky itself
    const envK = this.useEnv ? 0.45 : 1.15;
    this.hemi.intensity = amb * envK;
    this.hemi.color.copy(U.top.value).lerp(_c1.set(0xffffff), 0.5);
    this.hemi.groundColor.set(0x4e5a3c).multiplyScalar(0.4 + amb * 0.6);
    this.scene.environmentIntensity = 0.3 + amb * 0.6;
    if (this.envGround) this.envGround.material.color.set(0x46543a).multiplyScalar(0.15 + amb * 0.85);

    if (camPos) {
      const d = sd.clone().multiplyScalar(160);
      if (!isDay) d.set(-48, 96, 32);
      const snap = this.shadowSnap || 2;
      const px = Math.round(camPos.x / snap) * snap, pz = Math.round(camPos.z / snap) * snap;
      this.sun.position.set(px + d.x, d.y + 10, pz + d.z);
      this.sun.target.position.set(px, 0, pz);
      this.dome.position.copy(camPos);
    }

    // distant hills take the colour of the air in front of them
    for (const m of this.hillMats) {
      m.uniforms.uHaze.value.copy(this.fog.color);
      m.uniforms.uLight.value = clamp(0.25 + sunI * 0.28, 0.12, 1.1);
      m.uniforms.uAmt.value = lerp(0.55, 0.8, rainK);
    }

    // weather: occasional southern-Thai showers, clouds come and go
    if (this.net) { // (several players: everybody has the same rain. It goes by the clock they share, a new weather every seven minutes)
      const t = this.net(), k = Math.floor(t / SPELL);
      if (k !== this.spell) { const r = rng(k % 100000 * 7 + 5), first = this.spell === null; r(); this.spell = k; this.rainTarget = r() < 0.28 ? 0.6 + r() * 0.4 : 0; if (this.forceWeather != null) this.rainTarget = this.forceWeather; this.coverTarget = 0.3 + r() * 0.35; if (first) { this.rain = this.rainTarget; this.cover = this.coverTarget; } }
    } else if ((this.weatherTimer -= dt) <= 0) {
      this.weatherTimer = 240 + this.r() * 420;
      this.rainTarget = this.r() < 0.28 ? 0.6 + this.r() * 0.4 : 0;
      if (this.forceWeather != null) this.rainTarget = this.forceWeather;
      this.coverTarget = 0.3 + this.r() * 0.35;
    }
    if (this.coverTarget != null) this.cover += (this.coverTarget - this.cover) * Math.min(1, dt * 0.02);
    this.rain += (this.rainTarget - this.rain) * Math.min(1, dt * 0.15);
    this.rainMesh.material.opacity = this.rain * 0.55;
    this.rainMesh.visible = this.rain > 0.02;
    if (this.rainMesh.visible && camPos) this.fallRain(dt, camPos);

    // refresh reflections when the sky has changed enough
    if (this.useEnv) {
      this.envTimer -= dt;
      if (this.envTimer <= 0 || !this.envRT) { this.envTimer = 1.5; this.updateEnv(!this.envRT); }
    }

    // lamps
    const lampOn = night > 0.5 || rainK > 0.7 ? 1 : 0;
    const lm = getMat('lampOn');
    if (lm) lm.emissiveIntensity = lampOn * 2.5;
    // the helicopter's searchlight (game/force.js) borrows the lamp that is furthest away
    const s = this.search;
    if (s && !this.lent && this.night) { this.lent = this.lampLights.reduce((a, l) => (Math.hypot(l.position.x - s.x, l.position.z - s.z) > Math.hypot(a.position.x - s.x, a.position.z - s.z) ? l : a)); this.lent.color.set('#e4edff'); }
    if (s && this.lent) { this.lent.position.set(s.x, s.y + 6.5, s.z); this.lent.intensity = 90; } else if (this.lent) { this.lent.intensity = 0; this.lent.userData.lamp = this.lent.userData.next = -1; this.lent.color.set('#ffd9a0'); this.lent = null; }
    if (this.night) this.night.update(dt, lampOn, camPos, this.lent);
    const screen = getMat('screen');
    if (screen) screen.emissiveIntensity = 0.6 + night * 0.6;
  }
}

// Shader for the far hills: vertex colours lit by a single factor and
// blended into the haze colour (aerial perspective) instead of plain fog.
export function hillMaterial() {
  const m = new THREE.ShaderMaterial({
    uniforms: { uHaze: { value: new THREE.Color(0xcadcef) }, uAmt: { value: 0.55 }, uLight: { value: 1 } },
    vertexColors: true,
    side: THREE.DoubleSide,
    fog: false,
    vertexShader: `varying vec3 vCol; varying float vH;
      void main(){ vCol = color; vH = position.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform vec3 uHaze; uniform float uAmt; uniform float uLight; varying vec3 vCol; varying float vH;
      void main(){
        vec3 c = vCol * uLight;
        float k = uAmt * (1.0 - smoothstep(0.0, 260.0, vH) * 0.35);
        gl_FragColor = vec4(mix(c, uHaze, k), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  return m;
}
