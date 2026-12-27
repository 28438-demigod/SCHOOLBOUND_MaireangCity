// Small math + helper utilities shared across the game.
import { art } from '../ui/icons.js';

export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (t) => t * t * (3 - 2 * t);
export const damp = (a, b, lambda, dt) => lerp(a, b, 1 - Math.exp(-lambda * dt));
export const TAU = Math.PI * 2;
export const DEG = Math.PI / 180;

export function angleDiff(a, b) {
  let d = (b - a) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return d;
}
export function dampAngle(a, b, lambda, dt) {
  return a + angleDiff(a, b) * (1 - Math.exp(-lambda * dt));
}

// Deterministic PRNG (mulberry32) so the world looks the same every load.
export function rng(seed = 1) {
  let s = seed >>> 0;
  const f = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  f.range = (a, b) => a + (b - a) * f();
  f.int = (a, b) => Math.floor(a + (b - a + 1) * f());
  f.pick = (arr) => arr[Math.floor(f() * arr.length)];
  f.chance = (p) => f() < p;
  return f;
}
export const R = rng(20260101);

export function dist2(ax, az, bx, bz) {
  const dx = ax - bx, dz = az - bz;
  return dx * dx + dz * dz;
}

// Rotate a local (x,z) offset by a three.js style yaw and add an origin.
export function localToWorld(ox, oz, rot, lx, lz) {
  const c = Math.cos(rot), s = Math.sin(rot);
  return [ox + lx * c + lz * s, oz - lx * s + lz * c];
}

export function fmtMoney(n) {
  return '฿' + Math.round(n).toLocaleString('th-TH');
}
export function fmtTime(min) {
  const m = ((Math.floor(min) % 1440) + 1440) % 1440;
  const h = Math.floor(m / 60), mm = m % 60;
  return String(h).padStart(2, '0') + ':' + String(mm).padStart(2, '0');
}

export function el(tag, cls, html) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html != null) e.innerHTML = art(html); // (its signs drawn: ui/icons.js)
  return e;
}

export const isTouch = () =>
  (typeof window !== 'undefined') && (('ontouchstart' in window) || navigator.maxTouchPoints > 0) &&
  window.matchMedia && window.matchMedia('(pointer: coarse)').matches;

// Value noise 2D used for textures and terrain.
export function makeNoise(seed = 7) {
  const r = rng(seed);
  const P = new Uint8Array(512);
  const perm = [...Array(256).keys()];
  for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [perm[i], perm[j]] = [perm[j], perm[i]]; }
  for (let i = 0; i < 512; i++) P[i] = perm[i & 255];
  const V = new Float32Array(256).map(() => r());
  const h = (x, y) => V[P[(P[x & 255] + y) & 511]];
  const n = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y);
    const xf = x - xi, yf = y - yi;
    const u = smooth(xf), v = smooth(yf);
    return lerp(lerp(h(xi, yi), h(xi + 1, yi), u), lerp(h(xi, yi + 1), h(xi + 1, yi + 1), u), v);
  };
  n.fbm = (x, y, oct = 4) => {
    let a = 0, amp = 0.5, f = 1, norm = 0;
    for (let i = 0; i < oct; i++) { a += amp * n(x * f, y * f); norm += amp; amp *= 0.5; f *= 2; }
    return a / norm;
  };
  return n;
}
// ดรีม: everything starts with a long "เพื่อน~....", and the words come one after another (hud.js)
// ครูพิณ and ครูแต๋น: every ค, and คว before a vowel, comes out as ฟ (user): ครู ฟรู, ความ ฟาม, ควร ฟวร
export const lisp = (t) => t.replace(/ค(ว(?=[\u0e30-\u0e3a\u0e47-\u0e4e])|(?<=[เแโใไ]ค)ว)?/g, 'ฟ');
// a name the player writes: it is shown in many places as it is
export const cleanName = (t) => String(t || '').replace(/[<>&"'`\\]/g, '').replace(/\s+/g, ' ').trim().slice(0, 16).trim();
export const drawl = (t) => (t.startsWith('เพื่อน~') ? t : 'เพื่อน~.... ' + t.replace(/ +(?![^<]*>)/g, '...'));
