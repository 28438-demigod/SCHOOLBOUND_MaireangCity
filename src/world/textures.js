// Procedural canvas textures. Everything (signs with Thai text, walls,
// roofs, the running track...) is drawn at load time.
import { paintBoard } from '../entities/tattoos.js';
import * as THREE from 'three';
import { makeNoise, rng } from '../core/util.js';

export const FONT = '"Kanit","Sarabun","Noto Sans Thai","Leelawadee UI","Thonburi","Loma","Tahoma",sans-serif';
const cache = new Map();
let maxAniso = 4;
export function setAniso(n) { maxAniso = n; }

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

export function texFromCanvas(c, { repeat = true, srgb = true, mips = true } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  t.anisotropy = maxAniso;
  if (!mips) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; }
  return t;
}

function cached(key, make) {
  if (!cache.has(key)) cache.set(key, make());
  return cache.get(key);
}

const noise = makeNoise(11);

function speckle(ctx, w, h, base, amount, scale = 0.05, seed = 1) {
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const r = rng(seed);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4;
    const n = noise.fbm(x * scale + seed * 13, y * scale, 4) - 0.5;
    const k = 1 + n * amount + (r() - 0.5) * amount * 0.5;
    d[i] = Math.min(255, base[0] * k); d[i + 1] = Math.min(255, base[1] * k); d[i + 2] = Math.min(255, base[2] * k); d[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
}

// Normal map from the brightness of a texture's canvas (bright = raised).
export function normalOf(tex, strength = 2, key = '') {
  const k = 'n:' + (key || tex.uuid) + strength;
  return cached(k, () => {
    const src = tex.image, w = src.width, h = src.height;
    const sx = src.getContext('2d').getImageData(0, 0, w, h).data;
    const hgt = new Float32Array(w * h);
    for (let i = 0; i < w * h; i++) hgt[i] = (sx[i * 4] * 0.3 + sx[i * 4 + 1] * 0.59 + sx[i * 4 + 2] * 0.11) / 255;
    const c = canvas(w, h), x = c.getContext('2d');
    const img = x.createImageData(w, h), d = img.data;
    for (let y = 0; y < h; y++) for (let xx = 0; xx < w; xx++) {
      const l = hgt[y * w + (xx - 1 + w) % w], r = hgt[y * w + (xx + 1) % w];
      const u = hgt[((y - 1 + h) % h) * w + xx], dn = hgt[((y + 1) % h) * w + xx];
      let nx = (l - r) * strength, ny = (dn - u) * strength, nz = 1;
      const len = Math.hypot(nx, ny, nz); nx /= len; ny /= len; nz /= len;
      const i = (y * w + xx) * 4;
      d[i] = (nx * 0.5 + 0.5) * 255; d[i + 1] = (ny * 0.5 + 0.5) * 255; d[i + 2] = (nz * 0.5 + 0.5) * 255; d[i + 3] = 255;
    }
    x.putImageData(img, 0, 0);
    return texFromCanvas(c, { srgb: false });
  });
}

// Roughness map for a facade: glass is smooth, painted plaster is matt.
export function facadeRough(kind = 'window') {
  return cached('fr:' + kind, () => {
    const src = T.facade(kind).image, w = src.width, h = src.height;
    const sx = src.getContext('2d').getImageData(0, 0, w, h).data;
    const c = canvas(w, h), x = c.getContext('2d');
    const img = x.createImageData(w, h), d = img.data;
    for (let i = 0; i < w * h; i++) {
      const r = sx[i * 4], g = sx[i * 4 + 1], b = sx[i * 4 + 2];
      const lum = r * 0.3 + g * 0.59 + b * 0.11;
      const glass = b > r + 18 && lum < 170;
      const v = glass ? 28 : 235;
      d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; d[i * 4 + 3] = 255;
    }
    x.putImageData(img, 0, 0);
    return texFromCanvas(c, { srgb: false });
  });
}

export const T = {
  // faint grain multiplied into every plain-coloured surface (1 m repeat)
  detail: () => cached('detail', () => {
    const c = canvas(128, 128), x = c.getContext('2d');
    const img = x.createImageData(128, 128), d = img.data;
    const r = rng(99);
    for (let yy = 0; yy < 128; yy++) for (let xx = 0; xx < 128; xx++) {
      const n = noise.fbm(xx * 0.06, yy * 0.06, 3);
      const v = 222 + n * 30 + (r() - 0.5) * 10;
      const i = (yy * 128 + xx) * 4;
      d[i] = d[i + 1] = d[i + 2] = Math.min(255, v); d[i + 3] = 255;
    }
    x.putImageData(img, 0, 0);
    return texFromCanvas(c);
  }),
  grass: () => cached('grass', () => {
    const S = 512;
    const c = canvas(S, S), x = c.getContext('2d');
    speckle(x, S, S, [88, 128, 54], 0.5, 0.025, 3);
    const r = rng(5);
    // short blades in several greens and a few dry ones
    for (let i = 0; i < 9000; i++) {
      const dry = r() < 0.08;
      x.strokeStyle = dry ? `rgba(${r.int(150, 185)},${r.int(150, 170)},${r.int(70, 95)},${r.range(0.4, 0.8)})`
        : `rgba(${r.int(45, 105)},${r.int(105, 165)},${r.int(30, 65)},${r.range(0.35, 0.85)})`;
      x.lineWidth = r.range(0.8, 1.6);
      const px = r() * S, py = r() * S, l = r.range(3, 8), a = r.range(-0.5, 0.5);
      x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.sin(a) * l, py - Math.cos(a) * l); x.stroke();
    }
    // small shadows between tufts
    for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(20,40,10,${r.range(0.05, 0.14)})`; x.beginPath(); x.arc(r() * S, r() * S, r.range(2, 7), 0, 7); x.fill(); }
    return texFromCanvas(c);
  }),
  dryGrass: () => cached('dryGrass', () => {
    const c = canvas(256, 256), x = c.getContext('2d');
    speckle(x, 256, 256, [140, 150, 80], 0.6, 0.05, 8);
    return texFromCanvas(c);
  }),
  dirt: () => cached('dirt', () => {
    const c = canvas(256, 256), x = c.getContext('2d');
    speckle(x, 256, 256, [170, 140, 100], 0.5, 0.06, 4);
    return texFromCanvas(c);
  }),
  // old plaster: water streaks from the top, mould at the foot, bare patches
  grime: () => cached('grime', () => {
    const W = 512, H = 372, c = canvas(W, H), x = c.getContext('2d'), r = rng(23);
    speckle(x, W, H, [196, 193, 176], 0.2, 0.02, 21);
    for (let i = 0; i < 16; i++) { // paint gone, cement showing
      const px = r() * W, py = r() * H, s = r.range(8, 36);
      x.fillStyle = r.pick(['rgba(140,134,120,.4)', 'rgba(158,153,138,.45)', 'rgba(124,116,102,.3)']);
      x.beginPath();
      for (let k = 0; k < 11; k++) { const a = k / 11 * Math.PI * 2, q = s * r.range(0.55, 1.1); x[k ? 'lineTo' : 'moveTo'](px + Math.cos(a) * q * 1.3, py + Math.sin(a) * q); }
      x.closePath(); x.fill();
    }
    for (let i = 0; i < 70; i++) {
      const sx = r() * W, len = r.range(0.2, 0.95) * H, sw = r.range(2, 13), g = x.createLinearGradient(0, 0, 0, len), a = r.range(0.08, 0.34);
      g.addColorStop(0, `rgba(44,48,38,${a})`); g.addColorStop(0.5, `rgba(58,60,46,${a * 0.6})`); g.addColorStop(1, 'rgba(60,62,48,0)');
      x.fillStyle = g; x.fillRect(sx, 0, sw, len);
    }
    const f = x.createLinearGradient(0, H, 0, H * 0.62);
    f.addColorStop(0, 'rgba(52,62,36,.75)'); f.addColorStop(0.45, 'rgba(70,78,50,.32)'); f.addColorStop(1, 'rgba(70,78,50,0)');
    x.fillStyle = f; x.fillRect(0, H * 0.6, W, H * 0.4);
    for (let i = 0; i < 90; i++) { // mould creeping up in soft clumps
      const mx = r() * W, my = H - Math.pow(r(), 2.4) * H * 0.42, m = r.range(6, 22);
      for (let k = 0; k < 26; k++) { const q = Math.sqrt(r()) * m, a = r() * 6.28; x.fillStyle = `rgba(40,52,28,${r.range(0.05, 0.22)})`; x.fillRect(mx + Math.cos(a) * q * 1.4, my + Math.sin(a) * q, r.range(1, 4), r.range(1, 3.5)); }
    }
    return texFromCanvas(c);
  }),
  rust: () => cached('rust', () => {
    const c = canvas(256, 256), x = c.getContext('2d'), r = rng(8);
    speckle(x, 256, 256, [104, 96, 104], 0.35, 0.03, 12);
    for (let i = 0; i < 90; i++) { const px = r() * 256, w = r.range(3, 16), y = r() * 256, h = r.range(20, 140); x.fillStyle = `rgba(${r.pick(['126,72,40', '98,56,36', '150,92,52', '58,54,62'])},${r.range(0.12, 0.42)})`; x.fillRect(px, y, w, h); }
    for (let i = 0; i < 256; i += 16) { x.fillStyle = 'rgba(0,0,0,.28)'; x.fillRect(i, 0, 3, 256); x.fillStyle = 'rgba(255,255,255,.10)'; x.fillRect(i + 7, 0, 3, 256); }
    return texFromCanvas(c);
  }),
  gravel: () => cached('gravel', () => {
    const c = canvas(256, 256), x = c.getContext('2d'), r = rng(41);
    speckle(x, 256, 256, [203, 189, 160], 0.22, 0.05, 14);
    for (let i = 0; i < 2600; i++) { const v = r.range(0.62, 1.16); x.fillStyle = `rgba(${(200 * v) | 0},${(186 * v) | 0},${(160 * v) | 0},.75)`; x.fillRect(r() * 256, r() * 256, r.range(1, 3), r.range(1, 2.4)); }
    return texFromCanvas(c);
  }),
  // one bay upstairs in the long blue building of โรงเรียนวัดไม้เรียง: a row of pale panes under
  // the eaves and a row of white casements with louvres (4.75 by 3.2 m)
  louvreBay: () => cached('louvreBay', () => {
    const W = 512, H = 344, c = canvas(W, H), x = c.getContext('2d'), r = rng(31);
    x.fillStyle = '#79b9f8'; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(${r() < 0.5 ? '0,20,60' : '255,255,255'},${r.range(0.01, 0.05)})`; x.fillRect(r() * W, r() * H, r.range(20, 120), r.range(2, 24)); }
    x.fillStyle = 'rgba(0,0,0,.16)'; x.fillRect(0, 0, W, 16);
    const X = 30, L = W - 60;
    x.fillStyle = '#1d4f86'; x.fillRect(X - 5, 28, L + 10, 78);
    for (let i = 0; i < 6; i++) { const u = X + i * L / 6; x.fillStyle = '#8d979c'; x.fillRect(u + 2, 32, L / 6 - 4, 70); for (let k = 0; k < 9; k++) { x.fillStyle = k % 2 ? 'rgba(255,255,255,.2)' : 'rgba(0,0,0,.2)'; x.fillRect(u + 4, 35 + k * 7.4, L / 6 - 8, 3); } }
    x.fillStyle = '#e8e4d6'; x.fillRect(X - 12, 252, L + 24, 12); x.fillStyle = 'rgba(0,0,0,.3)'; x.fillRect(X - 12, 264, L + 24, 5);
    x.fillStyle = '#143a63'; x.fillRect(X - 5, 128, L + 10, 124);
    for (let i = 0; i < 8; i++) {
      const u = X + i * L / 8, w = L / 8, lit = r.range(0.75, 1); x.fillStyle = '#eef0ea'; x.fillRect(u + 2, 132, w - 4, 118); x.fillStyle = '#28333c'; x.fillRect(u + 9, 140, w - 18, 102);
      for (let k = 0; k < 11; k++) { x.fillStyle = `rgba(${190 * lit},${205 * lit},${210 * lit},.72)`; x.fillRect(u + 10, 142 + k * 9.2, w - 20, 5); }
    }
    return texFromCanvas(c);
  }),
  // the cords of a net, eight squares across
  net: () => cached('net', () => {
    const c = canvas(256, 256), x = c.getContext('2d');
    x.strokeStyle = '#22262c'; x.lineWidth = 5;
    for (let i = 0; i <= 8; i++) { x.beginPath(); x.moveTo(i * 32, 0); x.lineTo(i * 32, 256); x.moveTo(0, i * 32); x.lineTo(256, i * 32); x.stroke(); }
    return texFromCanvas(c);
  }),
  // rubbish trodden together: bags, paper, leaves, wrappers, mud
  trash: () => cached('trash', () => {
    const c = canvas(512, 512), x = c.getContext('2d'), r = rng(77), W = 512;
    speckle(x, W, W, [74, 62, 46], 0.35, 0.08, 16);
    const tint = ['#e9e6dc', '#cfcabb', '#1c1c20', '#26262b', '#5d6f3a', '#7d6a3c', '#b8a98a', '#3f6fb0', '#c5483a', '#d8b23a', '#7fb7c9', '#8a5a34', '#4a3a28', '#d98aa8', '#3a7a4a'];
    for (let i = 0; i < 620; i++) { // each again at the edges, so that it repeats
      const px = r() * W, py = r() * W, s = r.range(7, 34), a = r() * 7, col = tint[Math.floor(r() * tint.length)], n = 5 + Math.floor(r() * 4), pts = Array.from({ length: n }, (_, k) => [Math.cos(k / n * 6.283) * s * r.range(0.55, 1), Math.sin(k / n * 6.283) * s * r.range(0.3, 0.8)]), lit = r() < 0.4;
      for (const ox of [0, -W, W]) for (const oy of [0, -W, W]) {
        if (px + ox < -40 || px + ox > W + 40 || py + oy < -40 || py + oy > W + 40) continue;
        x.save(); x.translate(px + ox, py + oy); x.rotate(a); x.globalAlpha = 0.82; x.fillStyle = col; x.beginPath(); pts.forEach((p, k) => (k ? x.lineTo(...p) : x.moveTo(...p))); x.closePath();
        x.shadowColor = 'rgba(0,0,0,.7)'; x.shadowBlur = 5; x.shadowOffsetY = 2; x.fill(); x.shadowColor = 'transparent';
        x.globalAlpha = 0.35; x.strokeStyle = lit ? '#fff' : '#000'; x.lineWidth = 1.4; x.beginPath(); x.moveTo(-s * 0.5, 0); x.lineTo(s * 0.1, -s * 0.2); x.lineTo(s * 0.5, s * 0.1); x.stroke(); x.restore();
      }
    }
    return texFromCanvas(c);
  }),
  // long grass and creepers for places nobody looks after
  weed: () => cached('weed', () => {
    const c = canvas(128, 128), x = c.getContext('2d'), r = rng(5);
    for (let i = 0; i < 46; i++) {
      const bx = r.range(18, 110), tip = bx + r.range(-34, 34), h = r.range(46, 124), g = r.range(0.7, 1.15);
      x.fillStyle = `rgb(${(92 * g) | 0},${(116 * g) | 0},${(48 * g) | 0})`;
      x.beginPath(); x.moveTo(bx - 2.6, 128); x.quadraticCurveTo(bx, 128 - h * 0.6, tip, 128 - h); x.quadraticCurveTo(bx + 4, 128 - h * 0.5, bx + 3, 128); x.fill();
    }
    return texFromCanvas(c, { repeat: false });
  }),
  creeper: () => cached('creeper', () => {
    const c = canvas(256, 256), x = c.getContext('2d'), r = rng(9);
    for (let v = 0; v < 9; v++) {
      let px = r.range(10, 246), py = 256; const top = r.range(10, 190);
      x.strokeStyle = 'rgb(74,62,40)'; x.lineWidth = 2; x.beginPath(); x.moveTo(px, py);
      const pts = [];
      while (py > top) { px += r.range(-9, 9); py -= r.range(6, 11); x.lineTo(px, py); pts.push([px, py]); }
      x.stroke();
      for (const [lx, ly] of pts) for (let k = 0; k < 3; k++) {
        const g = r.range(0.65, 1.2); x.fillStyle = `rgb(${(66 * g) | 0},${(98 * g) | 0},${(40 * g) | 0})`;
        x.beginPath(); x.ellipse(lx + r.range(-11, 11), ly + r.range(-7, 7), r.range(3, 7), r.range(2.5, 5), r() * 3, 0, 7); x.fill();
      }
    }
    return texFromCanvas(c, { repeat: false });
  }),
  laterite: () => cached('laterite', () => {
    const c = canvas(256, 256), x = c.getContext('2d');
    speckle(x, 256, 256, [222, 205, 170], 0.35, 0.03, 9);
    const r = rng(2);
    for (let i = 0; i < 60; i++) {
      x.strokeStyle = `rgba(150,120,90,${r.range(0.1, 0.3)})`;
      x.beginPath(); const y = r() * 256; x.moveTo(0, y); x.bezierCurveTo(80, y + r.range(-8, 8), 160, y + r.range(-8, 8), 256, y + r.range(-6, 6)); x.stroke();
    }
    return texFromCanvas(c);
  }),
  concrete: () => cached('concrete', () => {
    const c = canvas(256, 256), x = c.getContext('2d');
    speckle(x, 256, 256, [196, 194, 186], 0.18, 0.05, 6);
    x.strokeStyle = 'rgba(90,90,90,0.45)'; x.lineWidth = 2;
    x.strokeRect(0, 0, 256, 256);
    const r = rng(12);
    for (let i = 0; i < 6; i++) {
      x.strokeStyle = `rgba(60,60,60,${r.range(0.08, 0.2)})`; x.lineWidth = 1;
      x.beginPath(); let px = r() * 256, py = r() * 256; x.moveTo(px, py);
      for (let k = 0; k < 5; k++) { px += r.range(-20, 20); py += r.range(-20, 20); x.lineTo(px, py); }
      x.stroke();
    }
    for (let i = 0; i < 20; i++) { x.fillStyle = `rgba(70,70,60,${r.range(0.03, 0.08)})`; x.beginPath(); x.arc(r() * 256, r() * 256, r.range(5, 25), 0, 7); x.fill(); }
    return texFromCanvas(c);
  }),
  asphalt: () => cached('asphalt', () => {
    const c = canvas(256, 256), x = c.getContext('2d');
    speckle(x, 256, 256, [78, 78, 82], 0.45, 0.2, 2);
    return texFromCanvas(c);
  }),
  // road strip: u across (0..1 = full width), v along (one repeat = 12 m)
  road: () => cached('road', () => {
    const c = canvas(256, 512), x = c.getContext('2d');
    speckle(x, 256, 512, [82, 82, 86], 0.4, 0.15, 21);
    x.fillStyle = '#e8e8e0';
    x.fillRect(6, 0, 5, 512); x.fillRect(245, 0, 5, 512);
    x.fillStyle = '#e39a35'; // (an unbroken orange line down the middle, as on the real road)
    x.fillRect(125, 0, 6, 512);
    return texFromCanvas(c);
  }),
  brick: () => cached('brick', () => {
    const c = canvas(256, 256), x = c.getContext('2d'), r = rng(57);
    x.fillStyle = '#b59a86'; x.fillRect(0, 0, 256, 256);
    for (let j = 0; j < 8; j++) for (let i = -1; i < 4; i++) { const k = r.range(0.82, 1.12); x.fillStyle = `rgb(${Math.round(158 * k)},${Math.round(88 * k)},${Math.round(66 * k)})`; x.fillRect(i * 64 + (j % 2) * 32 + 2, j * 32 + 2, 60, 28); }
    return texFromCanvas(c);
  }),
  track: () => cached('track', () => {
    const c = canvas(256, 256), x = c.getContext('2d');
    speckle(x, 256, 256, [178, 72, 58], 0.22, 0.25, 31);
    return texFromCanvas(c);
  }),
  tiles: (color = '#e9e2d0', line = '#c9c0aa', n = 4) => cached('tiles' + color + n, () => {
    const c = canvas(256, 256), x = c.getContext('2d');
    x.fillStyle = color; x.fillRect(0, 0, 256, 256);
    const r = rng(4);
    const s = 256 / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      x.fillStyle = `rgba(0,0,0,${r.range(0, 0.05)})`; x.fillRect(i * s, j * s, s, s);
      x.fillStyle = `rgba(255,255,255,${r.range(0, 0.08)})`; x.fillRect(i * s + 4, j * s + 4, s * 0.4, s * 0.2);
    }
    x.strokeStyle = line; x.lineWidth = 2;
    for (let i = 0; i <= n; i++) { x.beginPath(); x.moveTo(i * s, 0); x.lineTo(i * s, 256); x.stroke(); x.beginPath(); x.moveTo(0, i * s); x.lineTo(256, i * s); x.stroke(); }
    return texFromCanvas(c);
  }),
  wood: (base = [150, 100, 60]) => cached('wood' + base, () => {
    const c = canvas(128, 256), x = c.getContext('2d');
    const img = x.createImageData(128, 256);
    for (let yy = 0; yy < 256; yy++) for (let xx = 0; xx < 128; xx++) {
      const n = noise.fbm(xx * 0.03, yy * 0.4, 3);
      const k = 0.75 + 0.5 * Math.abs(Math.sin(n * 18 + xx * 0.05));
      const i = (yy * 128 + xx) * 4;
      img.data[i] = base[0] * k; img.data[i + 1] = base[1] * k; img.data[i + 2] = base[2] * k; img.data[i + 3] = 255;
    }
    x.putImageData(img, 0, 0);
    return texFromCanvas(c);
  }),
  // corrugated metal sheet roof, tinted by material colour
  roof: () => cached('roof', () => {
    const c = canvas(128, 128), x = c.getContext('2d');
    for (let i = 0; i < 128; i++) {
      const k = 200 + 55 * Math.sin((i / 128) * Math.PI * 2 * 8);
      x.fillStyle = `rgb(${k},${k},${k})`; x.fillRect(i, 0, 1, 128);
    }
    const r = rng(8);
    for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(80,60,40,${r.range(0.03, 0.1)})`; x.fillRect(r() * 128, r() * 128, r.range(4, 30), r.range(2, 12)); }
    return texFromCanvas(c, { srgb: false });
  }),
  tileRoof: () => cached('tileRoof', () => {
    const c = canvas(128, 128), x = c.getContext('2d');
    x.fillStyle = '#ddd'; x.fillRect(0, 0, 128, 128);
    for (let row = 0; row < 8; row++) for (let col = 0; col < 8; col++) {
      const ox = (row % 2) * 8;
      x.fillStyle = row % 2 ? '#f4f4f4' : '#e2e2e2';
      x.beginPath(); x.ellipse(col * 16 + ox, row * 16 + 12, 8, 10, 0, 0, Math.PI); x.fill();
      x.strokeStyle = '#999'; x.stroke();
    }
    return texFromCanvas(c, { srgb: false });
  }),
  // corrugated metal wall cladding (vertical trapezoid ribs), tinted by material colour
  cladding: () => cached('cladding', () => {
    const c = canvas(128, 128), x = c.getContext('2d');
    for (let i = 0; i < 128; i++) {
      const p = (i % 32) / 32;
      const k = p < 0.18 ? 255 : p < 0.3 ? 205 : p < 0.82 ? 228 : p < 0.94 ? 196 : 255;
      x.fillStyle = `rgb(${k},${k},${k})`; x.fillRect(i, 0, 1, 128);
    }
    const r = rng(19);
    for (let i = 0; i < 30; i++) { x.fillStyle = `rgba(60,50,40,${r.range(0.02, 0.07)})`; x.fillRect(r() * 128, r() * 128, r.range(2, 10), r.range(10, 50)); }
    return texFromCanvas(c, { srgb: false });
  }),
  plaster: () => cached('plaster', () => {
    const c = canvas(128, 128), x = c.getContext('2d');
    speckle(x, 128, 128, [235, 235, 235], 0.08, 0.08, 15);
    return texFromCanvas(c, { srgb: false });
  }),
  // Exterior facade: one bay (4 m wide x 3.4 m tall). Tinted by material colour,
  // so the wall paint stays white in the texture and windows are drawn dark.
  facade: (kind = 'window') => cached('facade' + kind, () => {
    const W = 256, H = 218;
    const c = canvas(W, H), x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, W, H);
    // subtle dirt
    const r = rng(kind.length);
    for (let i = 0; i < 25; i++) { x.fillStyle = `rgba(0,0,0,${r.range(0.01, 0.04)})`; x.fillRect(r() * W, r() * H, r.range(10, 60), r.range(2, 20)); }
    // floor band
    x.fillStyle = 'rgba(0,0,0,0.12)'; x.fillRect(0, H - 14, W, 14);
    if (kind === 'window' || kind === 'window2') {
      const wx = 30, wy = 62, ww = W - 60, wh = 104;
      x.fillStyle = '#5b6f7a'; x.fillRect(wx - 6, wy - 6, ww + 12, wh + 12);
      x.fillStyle = '#c9d6dc'; x.fillRect(wx - 3, wy - 3, ww + 6, wh + 6);
      const g = x.createLinearGradient(0, wy, 0, wy + wh);
      g.addColorStop(0, '#5c7f96'); g.addColorStop(0.5, '#2c4458'); g.addColorStop(1, '#3d5a70');
      x.fillStyle = g; x.fillRect(wx, wy, ww, wh);
      x.fillStyle = '#c9d6dc';
      const n = 4;
      for (let i = 1; i < n; i++) x.fillRect(wx + (ww / n) * i - 2, wy, 4, wh);
      x.fillRect(wx, wy + wh * 0.62, ww, 4);
      // reflections
      x.fillStyle = 'rgba(255,255,255,0.12)';
      for (let i = 0; i < n; i++) { x.beginPath(); x.moveTo(wx + (ww / n) * i + 8, wy + 4); x.lineTo(wx + (ww / n) * i + 24, wy + 4); x.lineTo(wx + (ww / n) * i + 6, wy + 50); x.lineTo(wx + (ww / n) * i + 2, wy + 50); x.fill(); }
      // louvre vents above
      x.fillStyle = 'rgba(0,0,0,0.25)';
      for (let i = 0; i < 4; i++) x.fillRect(wx, wy - 40 + i * 7, ww, 3);
    } else if (kind === 'vent') {
      // breeze-block pattern
      x.fillStyle = 'rgba(0,0,0,0.35)';
      for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { x.beginPath(); x.arc(30 + i * 38, 70 + j * 30, 10, 0, 7); x.fill(); }
    }
    return texFromCanvas(c);
  }),
  blackboard: (lines = [], green = true) => cached('bb' + lines.join('|') + green, () => {
    const c = canvas(512, 160), x = c.getContext('2d');
    x.fillStyle = green ? '#1f4d36' : '#f4f6f4'; x.fillRect(0, 0, 512, 160);
    x.strokeStyle = '#8a6a40'; x.lineWidth = 10; x.strokeRect(0, 0, 512, 160);
    x.fillStyle = green ? 'rgba(255,255,255,0.85)' : '#1d3e9a';
    x.font = `bold 22px ${FONT}`;
    lines.forEach((l, i) => x.fillText(l, 22, 40 + i * 30));
    return texFromCanvas(c, { repeat: false });
  }),
  sign: (text, opts = {}) => cached('sign' + text + JSON.stringify(opts), () => {
    const { bg = '#1338a8', fg = '#ffd21f', w = 512, h = 128, sub = '', border = '#ffd21f', font = 'bold', size = 0 } = opts;
    const c = canvas(w, h), x = c.getContext('2d');
    x.fillStyle = bg; x.fillRect(0, 0, w, h);
    if (border) { x.strokeStyle = border; x.lineWidth = Math.max(4, h * 0.05); x.strokeRect(x.lineWidth / 2, x.lineWidth / 2, w - x.lineWidth, h - x.lineWidth); }
    x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle';
    let fs = size || h * (sub ? 0.38 : 0.5);
    x.font = `${font} ${fs}px ${FONT}`;
    while (x.measureText(text).width > w * 0.9 && fs > 8) { fs -= 2; x.font = `${font} ${fs}px ${FONT}`; }
    x.fillText(text, w / 2, sub ? h * 0.38 : h / 2);
    if (sub) {
      let ss = h * 0.2; x.font = `${ss}px ${FONT}`;
      while (x.measureText(sub).width > w * 0.92 && ss > 6) { ss -= 1; x.font = `${ss}px ${FONT}`; }
      x.fillText(sub, w / 2, h * 0.75);
    }
    return texFromCanvas(c, { repeat: false });
  }),
  // Painted wall mural beside the breezeway of the green building: a sunset
  // over a field with a path and a big tree, inside a torn-paper edge.
  mural: () => cached('mural', () => {
    const W = 512, H = 256, c = canvas(W, H), x = c.getContext('2d'), r = rng(77);
    x.fillStyle = '#c4df58'; x.fillRect(0, 0, W, H);
    const edge = [];
    const jag = (x0, y0, x1, y1, n) => { for (let i = 0; i < n; i++) { const t = i / n; edge.push([x0 + (x1 - x0) * t + (r() - 0.5) * 14, y0 + (y1 - y0) * t + (r() - 0.5) * 14]); } };
    jag(30, 34, 482, 22, 22); jag(482, 22, 492, 236, 10); jag(492, 236, 24, 230, 22); jag(24, 230, 30, 34, 10);
    x.save(); x.beginPath(); edge.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); x.clip();
    const sky = x.createLinearGradient(0, 20, 0, 140);
    sky.addColorStop(0, '#3f8fa6'); sky.addColorStop(0.35, '#e07a3a'); sky.addColorStop(0.7, '#f4b23c'); sky.addColorStop(1, '#f7d35a');
    x.fillStyle = sky; x.fillRect(0, 0, W, 150);
    x.fillStyle = 'rgba(255,250,210,.95)'; x.beginPath(); x.arc(420, 112, 12, 0, 7); x.fill();
    x.fillStyle = '#2f5a2a';
    for (let i = 0; i < 70; i++) { const tx = i * 7.5 + r() * 4, th = 6 + r() * 16; x.beginPath(); x.ellipse(tx, 132 - th / 2, 5 + r() * 4, th / 2 + 3, 0, 0, 7); x.fill(); }
    const fld = x.createLinearGradient(0, 130, 0, 240);
    fld.addColorStop(0, '#9cbb34'); fld.addColorStop(1, '#4f8a22');
    x.fillStyle = fld; x.fillRect(0, 130, W, 120);
    for (let i = 0; i < 260; i++) { x.fillStyle = r() < 0.5 ? 'rgba(230,220,90,.6)' : 'rgba(40,90,30,.5)'; const fx = r() * W, fy = 134 + r() * 100; x.fillRect(fx, fy, 2, 6 + (fy - 130) * 0.08); }
    x.fillStyle = '#c46a33';
    x.beginPath(); x.moveTo(300, 134); x.bezierCurveTo(330, 160, 250, 180, 300, 205); x.lineTo(360, 240); x.lineTo(270, 240); x.bezierCurveTo(230, 200, 300, 170, 294, 134); x.closePath(); x.fill();
    x.fillStyle = '#4a3020'; x.fillRect(118, 70, 7, 70);
    x.fillStyle = '#244d22';
    for (let i = 0; i < 14; i++) { x.beginPath(); x.arc(121 + (r() - 0.5) * 60, 62 + (r() - 0.5) * 34, 14 + r() * 10, 0, 7); x.fill(); }
    x.restore();
    x.strokeStyle = 'rgba(90,110,30,.55)'; x.lineWidth = 2;
    x.beginPath(); edge.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); x.stroke();
    for (let i = 0; i < 8; i++) { const [a, b] = edge[Math.floor(r() * edge.length)]; x.beginPath(); x.moveTo(a, b); x.lineTo(a + (r() - 0.5) * 30, b + (r() - 0.5) * 30); x.stroke(); }
    return texFromCanvas(c, { repeat: false });
  }),
  thaiFlag: () => cached('thaiFlag', () => {
    const c = canvas(192, 128), x = c.getContext('2d');
    const s = 128 / 6;
    x.fillStyle = '#a51931'; x.fillRect(0, 0, 192, 128);
    x.fillStyle = '#f4f5f8'; x.fillRect(0, s, 192, s * 4);
    x.fillStyle = '#2d2a4a'; x.fillRect(0, s * 2, 192, s * 2);
    return texFromCanvas(c, { repeat: false });
  }),
  // designs of เมฆแทททู on the wall of the shop
  tattooBoard: () => cached('tattooBoard', () => { const c = canvas(768, 512); paintBoard(c.getContext('2d'), 768, 512); return texFromCanvas(c, { repeat: false }); }),
  // Placeholder school emblem in school colours (blue-yellow)
  emblem: () => cached('emblem', () => {
    const c = canvas(256, 256), x = c.getContext('2d');
    x.fillStyle = '#ffd21f'; x.beginPath(); x.arc(128, 128, 124, 0, 7); x.fill();
    x.fillStyle = '#1338a8'; x.beginPath(); x.arc(128, 128, 110, 0, 7); x.fill();
    x.fillStyle = '#ffd21f'; x.beginPath(); x.arc(128, 128, 78, 0, 7); x.fill();
    // stylised rubber leaf trio (Mai Riang = rubber country)
    x.fillStyle = '#1b7a3a';
    for (let i = 0; i < 3; i++) {
      x.save(); x.translate(128, 132); x.rotate(-0.7 + i * 0.7);
      x.beginPath(); x.ellipse(0, -34, 14, 34, 0, 0, 7); x.fill(); x.restore();
    }
    x.fillStyle = '#1338a8'; x.font = `bold 34px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText('ม.ป.', 128, 176);
    x.fillStyle = '#fff'; x.font = `bold 15px ${FONT}`;
    const txt = 'โรงเรียนไม้เรียงประชาสรรค์ • ';
    for (let i = 0; i < txt.length; i++) {
      x.save(); x.translate(128, 128); x.rotate(-Math.PI / 2 + (i / txt.length) * Math.PI * 2);
      x.fillText(txt[i], 0, -95); x.restore();
    }
    return texFromCanvas(c, { repeat: false });
  }),
  books: () => cached('books', () => {
    const c = canvas(256, 256), x = c.getContext('2d');
    x.fillStyle = '#5a3a22'; x.fillRect(0, 0, 256, 256);
    const r = rng(41);
    for (let shelf = 0; shelf < 4; shelf++) {
      let px = 4;
      const y0 = shelf * 64 + 6;
      while (px < 250) {
        const w = r.int(5, 12);
        x.fillStyle = `hsl(${r.int(0, 360)},${r.int(30, 70)}%,${r.int(30, 60)}%)`;
        const h = r.int(40, 54);
        x.fillRect(px, y0 + (54 - h), w, h);
        x.fillStyle = 'rgba(255,255,255,0.25)'; x.fillRect(px + 1, y0 + (54 - h) + 6, w - 2, 2);
        px += w + 1;
      }
      x.fillStyle = '#3c2614'; x.fillRect(0, shelf * 64 + 60, 256, 4);
    }
    return texFromCanvas(c, { repeat: false });
  }),
  poster: (title, color = '#ffd21f', lines = []) => cached('poster' + title + lines.join(), () => {
    const c = canvas(256, 360), x = c.getContext('2d');
    x.fillStyle = '#fbfbf5'; x.fillRect(0, 0, 256, 360);
    x.fillStyle = color; x.fillRect(0, 0, 256, 80);
    x.fillStyle = '#111'; x.font = `bold 30px ${FONT}`; x.textAlign = 'center';
    x.fillText(title, 128, 52);
    x.font = `20px ${FONT}`;
    lines.forEach((l, i) => x.fillText(l, 128, 130 + i * 34));
    return texFromCanvas(c, { repeat: false });
  }),
  // a torn piece of a cardboard box, written on with a marker
  cardboard: (lines) => cached('card' + lines.join('|'), () => {
    const c = canvas(512, lines.length > 1 ? 180 : 190), x = c.getContext('2d'), r = rng(lines[0].length * 31 + lines.length), h = c.height;
    x.fillStyle = '#b98f5c'; x.fillRect(0, 0, 512, h);
    for (let i = 0; i < 512; i += 7) { x.fillStyle = `rgba(90,60,25,${0.05 + r() * 0.07})`; x.fillRect(i, 0, 3, h); }
    x.strokeStyle = 'rgba(80,50,20,.35)'; x.lineWidth = 3; x.beginPath(); x.moveTo(0, h * 0.52); x.lineTo(512, h * 0.5); x.stroke();
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
    lines.forEach((t, i) => {
      let fs = lines.length > 1 ? (i ? 46 : 78) : 74; x.font = `bold ${fs}px ${FONT}`; while (x.measureText(t).width > 470) { fs -= 2; x.font = `bold ${fs}px ${FONT}`; }
      x.save(); x.translate(256 + r.range(-8, 8), lines.length > 1 ? (i ? h * 0.78 : h * 0.33) : h / 2); x.rotate(r.range(-0.045, 0.045)); x.transform(1, 0, -0.12, 1, 0, 0);
      for (let k = 0; k < 3; k++) { x.fillStyle = i ? 'rgba(170,20,24,.6)' : 'rgba(16,16,20,.6)'; x.fillText(t, r.range(-2.4, 2.4), r.range(-2, 2)); }
      x.restore();
    });
    return texFromCanvas(c, { repeat: false });
  }),
  // the class's pictures in ห้องศิลปะ
  painting: (i) => cached('painting' + i, () => {
    const c = canvas(256, 176), x = c.getContext('2d'), r = rng(900 + i * 17);
    const sky = [['#ff9a5a', '#ffd89a'], ['#8fd0f2', '#e8f6ff'], ['#bfe3b0', '#f4f8d8'], ['#f7c6d9', '#fff2e0'], ['#5a6fc0', '#c9b6ea'], ['#7fc8c0', '#f6e6b8']][i % 6];
    const g = x.createLinearGradient(0, 0, 0, 176); g.addColorStop(0, sky[0]); g.addColorStop(1, sky[1]);
    x.fillStyle = g; x.fillRect(0, 0, 256, 176);
    const hill = (y, col, a) => { x.fillStyle = col; x.beginPath(); x.moveTo(0, 176); for (let k = 0; k <= 32; k++) x.lineTo(k * 8, y + Math.sin(k * a + i) * 12 + Math.sin(k * a * 2.3) * 5); x.lineTo(256, 176); x.fill(); };
    if (i === 0) { x.fillStyle = '#ffe9a0'; x.beginPath(); x.arc(170, 92, 26, 0, 7); x.fill(); hill(112, '#2a6f8f', 0.2); hill(142, '#174a66', 0.5); x.fillStyle = '#3a2418'; x.beginPath(); x.moveTo(50, 128); x.lineTo(110, 128); x.lineTo(98, 142); x.lineTo(62, 142); x.fill(); x.fillRect(78, 92, 3, 36); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(82, 94); x.lineTo(106, 124); x.lineTo(82, 124); x.fill(); }
    else if (i === 1) { hill(110, '#7fb069', 0.3); for (let k = 0; k < 9; k++) { const u = 14 + k * 28; x.fillStyle = '#7a5a3c'; x.fillRect(u, 62, 5, 90); x.fillStyle = k % 2 ? '#3f7d3a' : '#5a9a48'; x.beginPath(); x.ellipse(u + 2, 52 + r() * 10, 19, 26, 0, 0, 7); x.fill(); } }
    else if (i === 2) { for (let k = 0; k < 16; k++) { const u = r.range(16, 240), v = r.range(24, 120), col = ['#e0567a', '#f2a03d', '#c94f9b', '#f2d03d'][k % 4]; x.strokeStyle = '#3f7d3a'; x.lineWidth = 3; x.beginPath(); x.moveTo(u, v); x.lineTo(u + 6, 176); x.stroke(); x.fillStyle = col; for (let q = 0; q < 6; q++) { x.beginPath(); x.arc(u + Math.cos(q * 1.05) * 9, v + Math.sin(q * 1.05) * 9, 7, 0, 7); x.fill(); } x.fillStyle = '#7a4a10'; x.beginPath(); x.arc(u, v, 5, 0, 7); x.fill(); } }
    else if (i === 3) { hill(128, '#8fb87a', 0.25); x.fillStyle = '#b2dc5c'; x.fillRect(44, 70, 168, 66); x.fillStyle = '#7a8a90'; x.beginPath(); x.moveTo(32, 72); x.lineTo(60, 48); x.lineTo(196, 48); x.lineTo(224, 72); x.fill(); x.fillStyle = '#35506a'; for (let q = 0; q < 6; q++) { x.fillRect(54 + q * 26, 78, 16, 16); x.fillRect(54 + q * 26, 108, 16, 18); } x.fillStyle = '#ddd'; x.fillRect(234, 26, 3, 114); x.fillStyle = '#c8202a'; x.fillRect(208, 28, 26, 16); x.fillStyle = '#fff'; x.fillRect(208, 32, 26, 8); x.fillStyle = '#22338a'; x.fillRect(208, 34, 26, 4); }
    else if (i === 4) { x.fillStyle = '#fff'; for (let k = 0; k < 40; k++) x.fillRect(r() * 256, r() * 110, 2, 2); x.fillStyle = '#fdf6d0'; x.beginPath(); x.arc(196, 44, 20, 0, 7); x.fill(); hill(118, '#2d3a78', 0.22); hill(142, '#1a2350', 0.4); }
    else for (let k = 0; k < 22; k++) { x.globalAlpha = 0.75; x.fillStyle = ['#e5383b', '#ffd21f', '#1f5fbf', '#3aa655', '#7b46b8'][k % 5]; x.beginPath(); x.ellipse(r() * 256, r() * 176, 10 + r() * 30, 8 + r() * 22, r() * 3, 0, 7); x.fill(); }
    x.globalAlpha = 1; x.strokeStyle = '#fbf8ee'; x.lineWidth = 10; x.strokeRect(0, 0, 256, 176);
    return texFromCanvas(c, { repeat: false });
  }),
  menuBoard: (title, items) => cached('menu' + title, () => {
    const c = canvas(512, 384), x = c.getContext('2d');
    x.fillStyle = '#fff6d8'; x.fillRect(0, 0, 512, 384);
    x.fillStyle = '#c0392b'; x.fillRect(0, 0, 512, 86);
    x.fillStyle = '#fff'; x.font = `bold 50px ${FONT}`; x.textAlign = 'center'; x.fillText(title, 256, 62);
    x.textAlign = 'left'; x.font = `bold 32px ${FONT}`; x.fillStyle = '#222';
    items.forEach((it, i) => { x.fillText(it[0], 26, 140 + i * 52); x.textAlign = 'right'; x.fillText(it[1] + ' ฿', 490, 140 + i * 52); x.textAlign = 'left'; });
    return texFromCanvas(c, { repeat: false });
  }),
  cloud: () => cached('cloud', () => {
    const c = canvas(256, 128), x = c.getContext('2d');
    const r = rng(77);
    for (let i = 0; i < 26; i++) {
      const cx = r.range(40, 216), cy = r.range(50, 90), rad = r.range(18, 44);
      const g = x.createRadialGradient(cx, cy, 0, cx, cy, rad);
      g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.beginPath(); x.arc(cx, cy, rad, 0, 7); x.fill();
    }
    return texFromCanvas(c, { repeat: false });
  }),
  leaves: (h = 110) => cached('leaves' + h, () => {
    const c = canvas(128, 128), x = c.getContext('2d');
    speckle(x, 128, 128, [70, h, 50], 0.7, 0.12, h);
    return texFromCanvas(c);
  }),
  bark: () => cached('bark', () => {
    const c = canvas(64, 128), x = c.getContext('2d');
    speckle(x, 64, 128, [120, 105, 90], 0.5, 0.15, 51);
    x.fillStyle = 'rgba(40,30,20,0.3)';
    for (let i = 0; i < 12; i++) x.fillRect(Math.random() * 64, 0, 2, 128);
    return texFromCanvas(c);
  }),
  rock: () => cached('rock', () => {
    const c = canvas(256, 256), x = c.getContext('2d');
    speckle(x, 256, 256, [215, 196, 160], 0.45, 0.03, 61);
    const r = rng(3);
    for (let i = 0; i < 40; i++) { x.strokeStyle = `rgba(120,90,60,${r.range(0.1, 0.3)})`; x.lineWidth = r.range(1, 3); x.beginPath(); const y = r() * 256; x.moveTo(0, y); x.lineTo(256, y + r.range(-20, 20)); x.stroke(); }
    return texFromCanvas(c);
  }),
  solar: () => cached('solar', () => {
    const c = canvas(128, 128), x = c.getContext('2d');
    x.fillStyle = '#c9ccd4'; x.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) {
      const g = x.createLinearGradient(0, 0, 32, 64);
      g.addColorStop(0, '#2b3f8c'); g.addColorStop(1, '#16224f');
      x.fillStyle = g; x.fillRect(i * 32 + 2, j * 64 + 2, 28, 60);
      x.strokeStyle = 'rgba(200,210,255,0.35)'; x.lineWidth = 1;
      for (let k = 1; k < 4; k++) { x.beginPath(); x.moveTo(i * 32 + 2, j * 64 + 2 + k * 15); x.lineTo(i * 32 + 30, j * 64 + 2 + k * 15); x.stroke(); }
    }
    return texFromCanvas(c);
  }),
  courtGreen: () => cached('courtGreen', () => {
    const c = canvas(256, 384), x = c.getContext('2d');
    speckle(x, 256, 384, [46, 128, 110], 0.15, 0.1, 71);
    x.strokeStyle = '#f5f5f5'; x.lineWidth = 4;
    x.strokeRect(14, 14, 228, 356);
    x.beginPath(); x.moveTo(14, 192); x.lineTo(242, 192); x.stroke();
    x.beginPath(); x.arc(128, 192, 34, 0, 7); x.stroke();
    x.beginPath(); x.arc(128, 14, 90, 0, Math.PI); x.stroke();
    x.beginPath(); x.arc(128, 370, 90, Math.PI, 0); x.stroke();
    x.strokeRect(98, 14, 60, 80); x.strokeRect(98, 290, 60, 80);
    return texFromCanvas(c, { repeat: false });
  }),
  hallFloor: () => cached('hallFloor', () => {
    const c = canvas(512, 256), x = c.getContext('2d');
    speckle(x, 512, 256, [80, 120, 170], 0.12, 0.1, 72);
    x.strokeStyle = '#ffd21f'; x.lineWidth = 3;
    x.strokeRect(20, 20, 472, 216);
    x.beginPath(); x.moveTo(256, 20); x.lineTo(256, 236); x.stroke();
    x.beginPath(); x.arc(256, 128, 30, 0, 7); x.stroke();
    return texFromCanvas(c, { repeat: false });
  }),
  paper: () => cached('paper', () => {
    const c = canvas(128, 128), x = c.getContext('2d');
    x.fillStyle = '#fffdf2'; x.fillRect(0, 0, 128, 128);
    x.strokeStyle = '#9ec3e6'; x.lineWidth = 1;
    for (let i = 1; i < 12; i++) { x.beginPath(); x.moveTo(0, i * 11); x.lineTo(128, i * 11); x.stroke(); }
    x.strokeStyle = '#e88'; x.beginPath(); x.moveTo(18, 0); x.lineTo(18, 128); x.stroke();
    x.fillStyle = '#123'; x.font = `14px ${FONT}`; x.fillText('การบ้าน ม.4', 24, 24);
    return texFromCanvas(c, { repeat: false });
  }),
  stars: () => cached('starsTex', () => {
    const c = canvas(32, 32), x = c.getContext('2d');
    const g = x.createRadialGradient(16, 16, 0, 16, 16, 16);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, 'rgba(255,255,255,0.6)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 32, 32);
    return texFromCanvas(c, { repeat: false });
  }),
  glow: (col = '255,230,150') => cached('glow' + col, () => {
    const c = canvas(64, 64), x = c.getContext('2d');
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, `rgba(${col},1)`); g.addColorStop(0.4, `rgba(${col},0.35)`); g.addColorStop(1, `rgba(${col},0)`);
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    return texFromCanvas(c, { repeat: false });
  }),
  marker: () => cached('marker', () => {
    const c = canvas(64, 128), x = c.getContext('2d');
    const g = x.createLinearGradient(0, 128, 0, 0);
    g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 128);
    return texFromCanvas(c, { repeat: true });
  })
};
