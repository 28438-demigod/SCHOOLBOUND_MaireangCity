// The light of the night (user: brighter at midnight, street lights along the road, a torch in the
// phone). Every lamp has its glow and a pool of light on the ground; the few real lights there are go to
// the lamps nearest to the player. One more, a cone, is the torch of the phone, or the headlight of
// whatever the player drives.
import * as THREE from 'three';
import { G } from '../core/game.js';
import { clamp, damp } from '../core/util.js';
import { drapeGeo } from './terrain.js';
import { T as TEX } from './textures.js';

const COUNT = 3, WARM = '#ffd9a0', FAR = 48;
const a = new THREE.Vector3();

// the torch in the phone, on or off: the app (ui/menus.js) or a key (player.js)
export function torch(on = !G.torch) { G.torch = on; G.audio.click(); G.hud.notify(on ? '🔦 เปิดไฟฉาย' : '🔦 ปิดไฟฉาย', '', 1.6); }

export class NightLights {
  constructor(scene) {
    this.lamps = G.world.lamps; this.sprites = []; this.t = 0; this.on = 0;
    this.glowMat = new THREE.SpriteMaterial({ map: TEX.glow(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, fog: false });
    for (const [x, y, z] of this.lamps) { const s = new THREE.Sprite(this.glowMat); s.position.set(x, y, z); s.scale.set(3, 3, 1); scene.add(s); this.sprites.push(s); }
    this.lights = Array.from({ length: COUNT }, () => { const l = new THREE.PointLight(WARM, 0, 40, 1.6); l.position.set(0, -80, 0); l.userData.lamp = -1; scene.add(l); return l; });
    this.torch = new THREE.SpotLight('#fff3da', 0, 46, 0.52, 0.6, 1.15); this.torch.castShadow = false; this.torch.position.set(0, -80, 0);
    scene.add(this.torch, this.torch.target);
    this.pools(scene);
  }
  // What a lamp does to the ground under it: the picture that is there, brighter (dst x src + dst), a little warm
  pools(scene) {
    const T = G.terrain, P = [], U = [], R = 11;
    for (const [x, y, z, big] of this.lamps) {
      if (y - T.h(x, z) > 9) continue;
      const g = drapeGeo(new THREE.CircleGeometry(R, 24).rotateX(-Math.PI / 2).translate(x, 0, z), T, 0.2, 4), q = g.index ? g.toNonIndexed() : g, p = q.attributes.position;
      for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); U.push((p.getX(i) - x) / R * 0.5 + 0.5, (p.getZ(i) - z) / R * 0.5 + 0.5, big ? 1.9 : 1); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('at', new THREE.Float32BufferAttribute(U, 3));
    this.poolMat = new THREE.ShaderMaterial({
      uniforms: { k: { value: 0 } }, transparent: true, depthWrite: false, toneMapped: false, fog: false,
      blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.DstColorFactor, blendDst: THREE.OneFactor,
      vertexShader: 'attribute vec3 at; varying vec3 vUv; void main(){ vUv = vec3(at.xy * 2.0 - 1.0, at.z); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform float k; varying vec3 vUv; void main(){ float d = 1.0 - min(1.0, length(vUv.xy)); gl_FragColor = vec4(vec3(1.0, 0.84, 0.58) * k * vUv.z * d * d * (3.0 - 2.0 * d), 1.0); }'
    });
    this.pool = new THREE.Mesh(g, this.poolMat); this.pool.renderOrder = 3; this.pool.frustumCulled = false; this.pool.visible = false;
    scene.add(this.pool);
  }
  lit(i) { return this.sprites[i].visible; } // (a post that has come down has gone out: loose.js)

  // on: 1 when the lamps burn; lent: a light somebody else has at the moment (force.js)
  update(dt, on, cam, lent) {
    this.on = on;
    this.glowMat.opacity = on * 0.85; this.pool.visible = on > 0; this.poolMat.uniforms.k.value = on * 2.0;
    if (cam && (this.t -= dt) <= 0) {
      this.t = 0.3;
      const near = on ? this.lamps.map((l, i) => [Math.hypot(l[0] - cam.x, l[2] - cam.z), i]).filter(([d, i]) => d < FAR && this.lit(i)).sort((p, q) => p[0] - q[0]).slice(0, COUNT).map((q) => q[1]) : [];
      const free = [];
      for (const l of this.lights) { if (l === lent) continue; const u = l.userData; const k = near.indexOf(u.lamp); if (k >= 0) { near.splice(k, 1); u.next = u.lamp; } else free.push(l); }
      for (const l of free) l.userData.next = near.length ? near.shift() : -1;
    }
    for (const l of this.lights) { // out at the old one before it comes on at the next, so that nothing jumps
      if (l === lent) continue;
      const u = l.userData, stay = u.lamp === u.next && u.lamp >= 0 && on;
      l.intensity = stay ? damp(l.intensity, this.lamps[u.lamp][3] ? 48 : 24, 5, dt) : damp(l.intensity, 0, 9, dt);
      if (!stay && l.intensity < 0.6) { l.intensity = 0; u.lamp = u.next ?? -1; if (u.lamp >= 0) { const p = this.lamps[u.lamp]; l.position.set(p[0], p[1] - 0.25, p[2]); } }
    }
    this.beam(dt);
  }
  // at night the lamps of a motor vehicle are on by themselves; the torch is the player's own (menus.js)
  beam(dt) {
    const p = G.player, L = this.torch; if (!p) return;
    const v = p.vehicle, own = !v && !!G.torch && !p.down && p.health > 0, drive = !!v && !!v.spec.engine && !v.broken && this.on > 0;
    const want = own ? 60 : drive ? 150 : 0;
    L.intensity = damp(L.intensity, want, 14, dt); if (L.intensity < 0.05) L.intensity = 0;
    if (!want && !L.intensity) return;
    let h, tilt, y;
    if (v) { const [fx, fz] = v.forward(), S = v.spec; h = v.heading; tilt = -0.09 - v.pitch; y = v.pos.y + (S.car ? 0.95 : 0.95); L.position.set(v.pos.x + fx * (S.nose + 0.05), y + Math.sin(v.pitch) * S.nose, v.pos.z + fz * (S.nose + 0.05)); L.angle = 0.6; }
    else {
      const fp = p.mode === 'fp'; h = fp ? p.yaw : p.heading; tilt = fp ? clamp(p.pitch, -1.2, 1.2) : -0.16; y = p.pos.y + (p.crouching ? 0.85 : 1.2);
      const s = Math.sin(h), c = Math.cos(h); L.position.set(p.pos.x + s * 0.42 - c * 0.2, y, p.pos.z + c * 0.42 + s * 0.2); L.angle = 0.5;
    }
    const q = Math.cos(tilt); a.set(Math.sin(h) * q, Math.sin(tilt), Math.cos(h) * q);
    L.target.position.copy(L.position).addScaledVector(a, 10); L.target.updateMatrixWorld();
  }
}
