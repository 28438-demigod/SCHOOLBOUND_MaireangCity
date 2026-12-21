// Sky dome, sun + ambient lighting, day/night cycle, clouds, rain, lamps.
import * as THREE from 'three';
import { G } from '../core/game.js';
import { clamp, lerp, rng, smooth } from '../core/util.js';
import { T } from './textures.js';
import { getMat } from './builder.js';

const SKY_VS = `
varying vec3 vDir;
void main(){ vDir = normalize(position); vec4 p = modelViewMatrix * vec4(position,1.0); gl_Position = projectionMatrix * p; gl_Position.z = gl_Position.w; }`;
const SKY_FS = `
uniform vec3 top; uniform vec3 horizon; uniform vec3 ground; uniform vec3 sunDir; uniform vec3 sunCol; uniform float night;
varying vec3 vDir;
void main(){
  vec3 d = normalize(vDir);
  float h = d.y;
  vec3 c = mix(horizon, top, pow(clamp(h,0.0,1.0), 0.55));
  c = mix(c, ground, clamp(-h*4.0,0.0,1.0));
  float s = max(dot(d, normalize(sunDir)), 0.0);
  c += sunCol * (pow(s, 600.0) * 2.5 + pow(s, 12.0) * 0.25);
  // stars
  if (night > 0.0 && h > 0.0) {
    vec3 q = floor(d * 220.0);
    float n = fract(sin(dot(q, vec3(12.9898,78.233,45.164))) * 43758.5453);
    c += vec3(step(0.9975, n)) * night * smoothstep(0.0, 0.3, h);
  }
  gl_FragColor = vec4(c, 1.0);
}`;

const KEYS = [
  // minute of day, top, horizon, sun colour, sun intensity, ambient intensity, fog colour
  [0, 0x050a1c, 0x101a35, 0x334466, 0.0, 0.18, 0x0a1226],
  [300, 0x0a1430, 0x2a3555, 0x445577, 0.0, 0.22, 0x1b2540],
  [345, 0x3d5a8a, 0xf2a46b, 0xffa060, 0.6, 0.45, 0xc99c86],
  [420, 0x4f86d4, 0xcfe0f2, 0xfff0d8, 1.6, 0.8, 0xbfd3e6],
  [720, 0x3f7fd6, 0xd8e8f8, 0xfffaf0, 2.3, 1.0, 0xcadcef],
  [990, 0x4a82d0, 0xdde6ee, 0xfff2dc, 1.9, 0.9, 0xcfdbe6],
  [1080, 0x41608f, 0xf5a564, 0xff9a50, 0.8, 0.55, 0xd59b7a],
  [1125, 0x1d2850, 0x6a4a6a, 0x884466, 0.1, 0.3, 0x3a3050],
  [1200, 0x070d22, 0x141d38, 0x334466, 0.0, 0.18, 0x0d152a],
  [1440, 0x050a1c, 0x101a35, 0x334466, 0.0, 0.18, 0x0a1226]
];

export class Sky {
  constructor(scene, renderer) {
    this.scene = scene;
    this.uniforms = {
      top: { value: new THREE.Color() }, horizon: { value: new THREE.Color() }, ground: { value: new THREE.Color(0x3a4a3a) },
      sunDir: { value: new THREE.Vector3(0, 1, 0) }, sunCol: { value: new THREE.Color(1, 1, 1) }, night: { value: 0 }
    };
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1400, 32, 16), new THREE.ShaderMaterial({
      vertexShader: SKY_VS, fragmentShader: SKY_FS, uniforms: this.uniforms, side: THREE.BackSide, depthWrite: false, fog: false
    }));
    dome.frustumCulled = false;
    dome.renderOrder = -10;
    scene.add(dome);
    this.dome = dome;

    this.hemi = new THREE.HemisphereLight(0xcfe6ff, 0x5d6b45, 0.8);
    scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight(0xffffff, 2);
    this.sun.position.set(50, 100, 30);
    this.sun.castShadow = false;
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.04;
    scene.add(this.sun);
    scene.add(this.sun.target);
    this.fog = new THREE.Fog(0xcadcef, 60, 520);
    scene.fog = this.fog;
    this.rain = 0;
    this.rainTarget = 0;
    this.weatherTimer = 600;
    this.r = rng(5);

    // clouds (billboards high in the sky)
    const cm = new THREE.SpriteMaterial({ map: T.cloud(), transparent: true, depthWrite: false, fog: false, opacity: 0.9 });
    this.clouds = [];
    for (let i = 0; i < 26; i++) {
      const s = new THREE.Sprite(cm);
      const a = this.r() * Math.PI * 2, d = 250 + this.r() * 600;
      s.position.set(Math.cos(a) * d + 90, 110 + this.r() * 90, Math.sin(a) * d);
      const sc = 120 + this.r() * 160;
      s.scale.set(sc, sc * 0.45, 1);
      s.renderOrder = -9;
      scene.add(s);
      this.clouds.push(s);
    }
    this.cloudMat = cm;

    // rain particles around the camera
    const N = 1600;
    const pos = new Float32Array(N * 6);
    for (let i = 0; i < N; i++) {
      const x = (this.r() - 0.5) * 60, y = this.r() * 30, z = (this.r() - 0.5) * 60;
      pos.set([x, y, z, x + 0.05, y - 0.7, z + 0.05], i * 6);
    }
    const rg = new THREE.BufferGeometry();
    rg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.rainMesh = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: 0xaabbcc, transparent: true, opacity: 0.0, fog: true }));
    this.rainMesh.frustumCulled = false;
    scene.add(this.rainMesh);

    // lamp glows (sprites), switched on at night
    this.lampSprites = [];
    this.lampLights = [];
    this.dayFactor = 1;
  }

  initLamps() {
    const gm = new THREE.SpriteMaterial({ map: T.glow(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 });
    for (const [x, y, z] of G.world.lamps) {
      const s = new THREE.Sprite(gm);
      s.position.set(x, y, z); s.scale.set(3, 3, 1);
      this.scene.add(s);
      this.lampSprites.push(s);
    }
    this.lampGlowMat = gm;
    // a few real point lights for the plaza at night (cheap count)
    for (const [x, z] of [[0, -10], [67, 20], [-50, -9]]) {
      const l = new THREE.PointLight(0xffd9a0, 0, 40, 1.6);
      l.position.set(x, 6, z);
      this.scene.add(l);
      this.lampLights.push(l);
    }
  }

  setShadows(enabled, size = 2048) {
    this.sun.castShadow = enabled;
    if (enabled) {
      this.sun.shadow.mapSize.set(size, size);
      const c = this.sun.shadow.camera;
      const ext = size >= 2048 ? 70 : 50;
      c.left = -ext; c.right = ext; c.top = ext; c.bottom = -ext; c.near = 1; c.far = 400;
      c.updateProjectionMatrix();
      if (this.sun.shadow.map) { this.sun.shadow.map.dispose(); this.sun.shadow.map = null; }
    }
  }

  update(dt, minute, camPos) {
    // interpolate key frames
    let a = KEYS[0], b = KEYS[1];
    for (let i = 0; i < KEYS.length - 1; i++) if (minute >= KEYS[i][0] && minute <= KEYS[i + 1][0]) { a = KEYS[i]; b = KEYS[i + 1]; break; }
    const t = smooth(clamp((minute - a[0]) / (b[0] - a[0] || 1), 0, 1));
    const col = (ia, ib) => new THREE.Color(ia).lerp(new THREE.Color(ib), t);
    const rainK = this.rain;
    const grey = new THREE.Color(0x8a939c);
    const top = col(a[1], b[1]).lerp(grey, rainK * 0.6);
    const hor = col(a[2], b[2]).lerp(grey, rainK * 0.5);
    this.uniforms.top.value.copy(top);
    this.uniforms.horizon.value.copy(hor);
    const sunC = col(a[3], b[3]);
    let sunI = lerp(a[4], b[4], t) * (1 - rainK * 0.65);
    let amb = lerp(a[5], b[5], t) * (1 - rainK * 0.25);
    this.fog.color.copy(col(a[6], b[6]).lerp(grey, rainK * 0.5));
    this.fog.far = lerp(520, 220, rainK);
    this.fog.near = lerp(60, 20, rainK);

    // sun path: rises east (~06:00), sets west (~18:30); tilted south (latitude 8°N)
    const dayT = (minute - 360) / (1110 - 360);
    const ang = dayT * Math.PI;
    const sd = new THREE.Vector3(Math.cos(ang), Math.sin(ang) * 0.95, 0.25).normalize();
    if (dayT < 0 || dayT > 1) sd.set(-0.3, 0.6, 0.2).normalize(); // moonlight
    this.uniforms.sunDir.value.copy(dayT < 0 || dayT > 1 ? new THREE.Vector3(0, -1, 0) : sd);
    this.uniforms.sunCol.value.copy(sunC).multiplyScalar(dayT < 0 || dayT > 1 ? 0 : 1);
    const night = 1 - clamp((sunI - 0.05) / 0.6, 0, 1);
    this.uniforms.night.value = night * (1 - rainK);
    this.dayFactor = 1 - night;

    if (dayT < 0 || dayT > 1) { sunI = 0.35; this.sun.color.set(0x8fa6d8); }
    else this.sun.color.copy(sunC);
    this.sun.intensity = sunI;
    this.hemi.intensity = amb * 1.25;
    this.hemi.color.copy(top).lerp(new THREE.Color(0xffffff), 0.5);
    this.hemi.groundColor.set(0x4e5a3c).multiplyScalar(0.4 + amb * 0.6);

    // shadow camera follows the player
    if (camPos) {
      const d = sd.clone().multiplyScalar(150);
      const snap = 4;
      const px = Math.round(camPos.x / snap) * snap, pz = Math.round(camPos.z / snap) * snap;
      this.sun.position.set(px + d.x, d.y + 10, pz + d.z);
      this.sun.target.position.set(px, 0, pz);
      this.dome.position.copy(camPos);
      this.rainMesh.position.set(camPos.x, camPos.y - 10, camPos.z);
    }

    // clouds drift slowly
    for (const c of this.clouds) {
      c.position.x += dt * 1.5;
      if (c.position.x > 900) c.position.x -= 1600;
    }
    this.cloudMat.color.setScalar(clamp(0.35 + sunI * 0.35, 0.25, 1)).lerp(new THREE.Color(0x777777), rainK * 0.6);

    // weather: occasional southern-Thailand showers
    this.weatherTimer -= dt;
    if (this.weatherTimer <= 0) {
      this.weatherTimer = 240 + this.r() * 420;
      this.rainTarget = this.r() < 0.28 ? 0.6 + this.r() * 0.4 : 0;
      if (this.forceWeather != null) this.rainTarget = this.forceWeather;
    }
    this.rain += (this.rainTarget - this.rain) * Math.min(1, dt * 0.15);
    this.rainMesh.material.opacity = this.rain * 0.55;
    this.rainMesh.visible = this.rain > 0.02;
    if (this.rainMesh.visible) {
      const p = this.rainMesh.geometry.attributes.position;
      const arr = p.array;
      for (let i = 0; i < arr.length; i += 6) {
        arr[i + 1] -= dt * 22; arr[i + 4] -= dt * 22;
        if (arr[i + 1] < 0) { arr[i + 1] += 30; arr[i + 4] += 30; }
      }
      p.needsUpdate = true;
    }

    // lamps
    const lampOn = night > 0.5 || rainK > 0.7 ? 1 : 0;
    const lm = getMat('lampOn');
    if (lm) lm.emissiveIntensity = lampOn * 1.2;
    if (this.lampGlowMat) this.lampGlowMat.opacity = lampOn * 0.8;
    for (const l of this.lampLights) l.intensity = lampOn * 30;
    const screen = getMat('screen');
    if (screen) screen.emissiveIntensity = 0.6 + night * 0.6;
  }
}
