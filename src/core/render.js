// Frame rendering with quality tiers.
//   low    : straight to the screen, filmic tone mapping only
//   medium : composer with tone mapping, colour grade + vignette, FXAA
//   high   : MSAA half-float target, soft bloom, colour grade + vignette
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { FXAAShader } from 'three/examples/jsm/shaders/FXAAShader.js';

// Warm, slightly punchy grade (sunny southern-Thai afternoon) with a soft
// vignette, a touch of film grain and a hook for screen flashes.
const GradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uSat: { value: 1.08 },
    uContrast: { value: 1.06 },
    uTint: { value: new THREE.Color(1.02, 1.0, 0.96) },
    uVignette: { value: 0.32 },
    uGrain: { value: 0.025 },
    uFlash: { value: new THREE.Vector4(1, 1, 1, 0) },
    uAspect: { value: 1.6 }
  },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform float uTime, uSat, uContrast, uVignette, uGrain, uAspect;
    uniform vec3 uTint; uniform vec4 uFlash; varying vec2 vUv;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main(){
      vec3 c = texture2D(tDiffuse, vUv).rgb;
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c = mix(vec3(l), c, uSat);
      c = (c - 0.5) * uContrast + 0.5;
      // lift the shadows a little towards blue, keep highlights warm
      c = mix(c * vec3(0.96, 0.99, 1.05), c * uTint, smoothstep(0.15, 0.75, l));
      vec2 q = (vUv - 0.5) * vec2(uAspect, 1.0);
      c *= 1.0 - uVignette * smoothstep(0.35, 1.05, length(q));
      c += (hash(vUv * vec2(1931.0, 1093.0) + fract(uTime * 7.31)) - 0.5) * uGrain;
      c = mix(c, uFlash.rgb, uFlash.a);
      gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
    }`
};

export class Render {
  constructor(renderer, scene, camera) {
    this.renderer = renderer;
    this.scene = scene;
    this.camera = camera;
    this.quality = 'low';
    this.composer = null;
    this.grade = null;
    this.flash = 0;
    this.flashCol = new THREE.Color(1, 1, 1);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.9;
    renderer.info.autoReset = false;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
  }

  setQuality(q) {
    this.quality = q;
    if (this.composer) { this.composer.dispose(); this.composer = null; }
    this.bloom = null; this.fxaa = null; this.grade = null;
    if (q === 'low') return;
    const r = this.renderer;
    const size = r.getDrawingBufferSize(new THREE.Vector2());
    const rt = new THREE.WebGLRenderTarget(size.x, size.y, {
      type: THREE.HalfFloatType,
      samples: q === 'high' && r.capabilities.isWebGL2 ? 4 : 0
    });
    const c = new EffectComposer(r, rt);
    c.addPass(new RenderPass(this.scene, this.camera));
    if (q === 'high') {
      this.bloom = new UnrealBloomPass(new THREE.Vector2(size.x / 2, size.y / 2), 0.22, 0.55, 0.92);
      c.addPass(this.bloom);
    }
    c.addPass(new OutputPass());
    this.grade = new ShaderPass(GradeShader);
    c.addPass(this.grade);
    if (q !== 'high') {
      this.fxaa = new ShaderPass(FXAAShader);
      c.addPass(this.fxaa);
    }
    this.composer = c;
    this.setSize();
  }

  setSize() {
    if (!this.composer) return;
    const r = this.renderer;
    const pr = r.getPixelRatio();
    const w = r.domElement.clientWidth || innerWidth, h = r.domElement.clientHeight || innerHeight;
    this.composer.setPixelRatio(pr);
    this.composer.setSize(w, h);
    if (this.fxaa) this.fxaa.material.uniforms.resolution.value.set(1 / (w * pr), 1 / (h * pr));
    if (this.grade) this.grade.uniforms.uAspect.value = w / h;
  }

  // brief full-screen flash (camera shutter, hits)
  flashScreen(color = 0xffffff, amount = 0.8) { this.flashCol.set(color); this.flash = amount; }

  render(dt = 0.016, time = 0) {
    this.renderer.info.reset();
    if (!this.composer) { this.renderer.render(this.scene, this.camera); return; }
    const u = this.grade.uniforms;
    u.uTime.value = time;
    this.flash = Math.max(0, this.flash - dt * 2.5);
    u.uFlash.value.set(this.flashCol.r, this.flashCol.g, this.flashCol.b, this.flash);
    this.composer.render(dt);
  }
}
