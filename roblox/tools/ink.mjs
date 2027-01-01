// เมฆแทททู in Roblox: the designs of src/entities/tattoos.js again, in deep black and full all round the arm (user). All drawn
// for this game; nobody's real tattoo, name or picture is copied. White is bare skin: the colour of the skin goes over it.
// Each part of the body has a canvas of its own (body.js puts them on): the chest and the back 512 x 512
// from the neck down to the waist; an arm 1536 x 1024 all the way round, from the shoulder down to the wrist,
// 384 to a side: the outside has its middle at 256, the front and the back at 640 and -128, the inside at 1024; the elbow at 563; the neck 512 x 232, the front in the middle.
import { FONT } from '../../src/world/textures.js';

// Black and grey (user: deep black like real ink, sharp, no green): what used to be a colour is a wash of the same ink.
const INK = '#08090b', SKIN = '#ffffff';
// Some are black and grey, others in colour (user): strong colours, drawn round in black.
const GREY = { DARK: '#1b1d20', DEEP: '#2c2f33', MID: '#45494e', WASH: '#a4a7aa', LEAF: INK }, BRIGHT = { DARK: '#c8141c', DEEP: '#1d5fb0', MID: '#138070', WASH: '#f2a51a', LEAF: '#1b7a3c' };
const COLOURED = { gorilla: { ...BRIGHT, LEAF: BRIGHT.DARK }, claws: BRIGHT, naga: { ...BRIGHT, MID: '#45494e' }, tigerBack: { ...GREY, WASH: BRIGHT.WASH, DARK: BRIGHT.DARK, LEAF: BRIGHT.LEAF }, tigers: { ...GREY, WASH: BRIGHT.WASH }, sun: { ...BRIGHT, DEEP: GREY.DEEP }, panther: BRIGHT, thorns: BRIGHT, rose: BRIGHT };
let DARK, DEEP, MID, WASH, LEAF, vivid = false;
const palette = (id) => { ({ DARK, DEEP, MID, WASH, LEAF } = COLOURED[id] || GREY); vivid = !!COLOURED[id]; }; palette();
const TAU = Math.PI * 2;
const random = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const fill = (g, d, c = INK) => { g.fillStyle = c; g.fill(typeof d === 'string' ? new Path2D(d) : d); };
const line = (g, d, w = 3, c = INK) => { g.strokeStyle = c; g.lineWidth = w; g.stroke(new Path2D(d)); };
const put = (g, x, y, k, a, draw) => { g.save(); g.translate(x, y); g.rotate(a); if (Array.isArray(k)) g.scale(...k); else g.scale(k, k); draw(g); g.restore(); };
const both = (g, draw) => { g.save(); draw(g, 1); g.scale(-1, 1); draw(g, -1); g.restore(); }; // (the right half and its mirror image)
const dot = (g, x, y, r, c = INK) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
const ring = (g, x, y, r, w = 3, c = INK) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); };
// grey shading, soft at the edge
const shade = (g, x, y, rx, ry = rx, a = 0.4, c = '8,9,11') => { g.save(); g.translate(x, y); g.scale(rx, ry); const s = g.createRadialGradient(0, 0, 0, 0, 0, 1); s.addColorStop(0, `rgba(${c},${a})`); s.addColorStop(0.5, `rgba(${c},${a * 0.6})`); s.addColorStop(1, `rgba(${c},0)`); g.fillStyle = s; g.fillRect(-1, -1, 2, 2); g.restore(); };
const words = (g, text, x, y, size, { c = INK, slant = -0.18, most = 400, weight = 800 } = {}) => { g.save(); g.translate(x, y); g.transform(1, 0, slant, 1, 0, 0); g.font = `${weight} ${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = c; g.fillText(text, 0, 0, most); g.restore(); };

// ---------------------------------------------------------- the pieces --
const feather = (g, x, y, len, a, w, c = INK, light = SKIN) => put(g, x, y, 1, a, () => { // along +x
  fill(g, `M0 0C${len * 0.2} ${-w} ${len * 0.75} ${-w} ${len} ${w * 0.15}C${len * 0.72} ${w * 0.85} ${len * 0.2} ${w * 0.9} 0 0z`, light); line(g, `M0 0C${len * 0.2} ${-w} ${len * 0.75} ${-w} ${len} ${w * 0.15}C${len * 0.72} ${w * 0.85} ${len * 0.2} ${w * 0.9} 0 0z`, 2.6, c);
  fill(g, `M${len * 0.42} 0C${len * 0.6} ${-w * 0.75} ${len * 0.8} ${-w * 0.6} ${len} ${w * 0.15}C${len * 0.8} ${w * 0.55} ${len * 0.6} ${w * 0.6} ${len * 0.42} 0z`, c);
  line(g, `M2 0L${len * 0.94} ${w * 0.1}`, 1.8, c); for (let k = 0; k < 4; k++) { const u = len * (0.5 + k * 0.11); line(g, `M${u} 0l${w * 0.5} ${-w * 0.5}M${u} 0l${w * 0.5} ${w * 0.42}`, 1.3, light); }
});
// one wing, its shoulder at 0,0, reaching out along +x and hanging down
const wing = (g, k = 1, { lift = 0, c = INK, c2 = INK, c3 = INK } = {}) => {
  const rows = [[11, 178, 17, 1, c], [10, 118, 15, 0.72, c2], [9, 66, 13, 0.42, c3]];
  for (const [n, len, w, , col] of rows) for (let i = 0; i < n; i++) {
    const t = i / (n - 1), x = 8 + 128 * t, y = -34 * Math.sin(t * 2.3) - lift * t, a = 1.72 - 1.42 * Math.pow(t, 1.15), l = len * (0.62 + 0.38 * Math.sin(0.5 + t * 1.75));
    feather(g, x * k, y * k, l * k, a, w * k, col);
  }
  g.lineCap = 'round'; line(g, `M${-2 * k} ${4 * k}C${30 * k} ${-34 * k} ${84 * k} ${-50 * k - lift * k * 0.6} ${140 * k} ${-30 * k - lift * k}`, 11 * k, c); line(g, `M${4 * k} ${1 * k}C${34 * k} ${-31 * k} ${84 * k} ${-46 * k - lift * k * 0.6} ${130 * k} ${-31 * k - lift * k}`, 2.4 * k, SKIN);
};
const cross = (g, h = 60, w = 13) => { const a = h * 0.36; fill(g, `M${-w} ${-h * 0.5}L0 ${-h * 0.56}L${w} ${-h * 0.5}L${w * 0.62} ${-h * 0.24}L${a} ${-h * 0.3}L${a + 6} ${-h * 0.17}L${a} ${-h * 0.05}L${w * 0.62} ${-h * 0.1}L${w} ${h * 0.5}L0 ${h * 0.6}L${-w} ${h * 0.5}L${-w * 0.62} ${-h * 0.1}L${-a} ${-h * 0.05}L${-a - 6} ${-h * 0.17}L${-a} ${-h * 0.3}L${-w * 0.62} ${-h * 0.24}z`); line(g, `M0 ${-h * 0.46}V${h * 0.5}M${-a * 0.85} ${-h * 0.17}H${a * 0.85}`, 2.4, SKIN); };
const thorn = (g, x, y, a, l = 17) => put(g, x, y, 1, a, () => fill(g, `M-6 1C-2 -4 0 ${-l * 0.6} 2 ${-l}C4 ${-l * 0.6} 5 -4 8 1z`));
const leaf = (g, x, y, l, a, c = LEAF) => put(g, x, y, 1, a, () => { fill(g, `M0 0C${l * 0.2} ${-l * 0.36} ${l * 0.7} ${-l * 0.3} ${l} 0C${l * 0.7} ${l * 0.3} ${l * 0.2} ${l * 0.36} 0 0z`, c); if (c !== INK) line(g, `M0 0C${l * 0.2} ${-l * 0.36} ${l * 0.7} ${-l * 0.3} ${l} 0C${l * 0.7} ${l * 0.3} ${l * 0.2} ${l * 0.36} 0 0z`, 5); line(g, `M${l * 0.08} 0H${l * 0.86}M${l * 0.3} 0l${l * 0.16} ${-l * 0.15}M${l * 0.3} 0l${l * 0.16} ${l * 0.15}M${l * 0.52} 0l${l * 0.14} ${-l * 0.12}M${l * 0.52} 0l${l * 0.14} ${l * 0.12}`, 1.7, SKIN); });
const rose = (g, r, tone = INK) => { const c = vivid ? INK : tone, paper = vivid && tone !== INK ? tone : SKIN; // seen from the front, its petals opening round a bud
  g.lineCap = g.lineJoin = 'round'; dot(g, 0, 0, r, paper); shade(g, 0, r * 0.2, r * 1.05, r, paper === SKIN ? 0.75 : 0.35, c === INK ? '8,9,11' : '8,9,11');
  for (const [n, q, s, off] of [[5, 0.66, 0.5, 0.3], [5, 0.42, 0.4, 0.95], [3, 0.2, 0.28, 0.2]]) for (let i = 0; i < n; i++) put(g, 0, 0, 1, off + i / n * TAU, () => { const a = r * q, b = r * s, d = `M${-b} ${-a * 0.6}C${-b * 1.1} ${-a - b * 0.9} ${b * 1.1} ${-a - b * 0.9} ${b} ${-a * 0.6}C${b * 0.4} ${-a * 0.85} ${-b * 0.4} ${-a * 0.85} ${-b} ${-a * 0.6}z`; fill(g, d, paper !== SKIN ? paper : q > 0.5 ? SKIN : '#e9e9e9'); line(g, d, r * 0.055 + 0.8, c); shade(g, 0, -a * 0.72, b * 0.9, b * 0.5, paper === SKIN ? 0.75 : 0.3, c === INK ? '8,9,11' : '8,9,11'); });
  line(g, `M${-r * 0.1} ${-r * 0.06}C${r * 0.02} ${-r * 0.2} ${r * 0.2} ${-r * 0.02} ${r * 0.04} ${r * 0.1}C${-r * 0.14} ${r * 0.14} ${-r * 0.2} ${-r * 0.02} ${-r * 0.1} ${-r * 0.06}`, r * 0.07 + 0.6, c);
};
const flower = (g, r, tone = INK) => { const c = vivid ? INK : tone, paper = vivid && tone !== INK ? tone : SKIN; for (let i = 0; i < 5; i++) put(g, 0, 0, 1, i / 5 * TAU, () => { const d = `M0 0C${-r * 0.62} ${-r * 0.3} ${-r * 0.6} ${-r * 0.95} ${-r * 0.18} ${-r}L0 ${-r * 0.82}L${r * 0.18} ${-r}C${r * 0.6} ${-r * 0.95} ${r * 0.62} ${-r * 0.3} 0 0z`; fill(g, d, paper); shade(g, 0, -r * 0.2, r * 0.4, r * 0.4, 0.8, c === INK ? '8,9,11' : '8,9,11'); line(g, d, r * 0.06 + 1, INK); line(g, `M0 ${-r * 0.1}V${-r * 0.5}`, 1.6); dot(g, 0, -r * 0.52, r * 0.06); }); dot(g, 0, 0, r * 0.12); };
// a tiger's head from the front, roaring; about 200 wide
const tiger = (g, eye = WASH) => {
  g.lineJoin = g.lineCap = 'round';
  both(g, () => fill(g, 'M0 -82C24 -84 42 -76 53 -64C60 -84 88 -86 90 -62C91 -46 82 -36 76 -30C88 -8 86 16 78 32L92 50L70 50L74 66L56 64C44 84 24 98 0 100z', SKIN));
  shade(g, 0, 10, 84, 90, 0.3); shade(g, 0, 60, 46, 40, 0.35);
  both(g, () => {
    line(g, 'M0 -82C24 -84 42 -76 53 -64C60 -84 88 -86 90 -62C91 -46 82 -36 76 -30C88 -8 86 16 78 32L92 50L70 50L74 66L56 64C44 84 24 98 0 100', 5);
    fill(g, 'M60 -62C66 -76 82 -76 81 -61C81 -50 76 -44 70 -40z');
    fill(g, 'M0 -76L7 -56L0 -38zM12 -78C23 -66 24 -50 17 -38C13 -50 10 -64 12 -78zM30 -74C43 -64 48 -48 44 -36C35 -45 28 -60 30 -74zM50 -58C62 -48 66 -36 64 -26C55 -34 49 -46 50 -58z'); // the forehead
    fill(g, 'M0 -34L9 -28C6 -22 3 -18 0 -14z');
    fill(g, 'M82 -22C68 -18 60 -10 55 -1C67 -1 78 -6 84 -12zM85 2C69 1 59 8 53 17C66 18 80 14 85 10zM82 20C68 19 58 26 52 34C64 36 76 32 80 28z'); // the cheeks
    fill(g, 'M10 -12C18 -28 42 -30 54 -16C50 0 24 4 10 -12z'); fill(g, 'M19 -13C26 -22 40 -23 47 -15C40 -5 27 -5 19 -13z', eye); dot(g, 34, -14, 4.2); dot(g, 36, -16, 1.4, SKIN);
    line(g, 'M9 -6C12 4 14 12 17 18', 3); fill(g, 'M0 14L17 16C20 26 8 34 0 36z'); line(g, 'M5 24C9 21 12 22 13 26', 1.8, SKIN);
    line(g, 'M0 36C4 46 22 52 38 42', 4); fill(g, 'M0 48C14 58 30 56 40 48C40 74 24 90 0 90z'); // the open mouth, its teeth and tongue
    fill(g, 'M13 53L27 54L21 76z', SKIN); fill(g, 'M11 88L20 85L15 70z', SKIN); fill(g, 'M0 53L4 54L3 60L0 60zM5 55L10 55L8 61z', SKIN); fill(g, 'M0 70C6 70 9 76 8 88L0 89z', DARK);
    for (const [x, y] of [[22, 34], [28, 32], [34, 34], [26, 39]]) dot(g, x, y, 1.8); line(g, 'M34 32C52 28 74 30 100 22M36 37C56 37 78 42 102 40', 1.6);
  });
};
const skull = (g, { teeth = true } = {}) => { // about 150 wide
  g.lineJoin = g.lineCap = 'round'; const h = 'M0 -86C48 -88 78 -54 73 -12C71 4 62 10 60 24L54 44C42 44 38 50 38 62L35 86C24 94 10 95 0 95';
  both(g, () => fill(g, h + 'z', SKIN)); shade(g, -40, -10, 46, 70, 0.4); shade(g, 44, 6, 40, 60, 0.5); shade(g, 0, 58, 50, 30, 0.35);
  both(g, () => {
    line(g, h, 5); fill(g, 'M11 -6C16 -24 48 -26 55 -7C58 12 42 24 28 22C14 20 7 8 11 -6z'); fill(g, 'M0 14L11 36C9 43 3 43 0 39z');
    line(g, 'M56 24C48 30 44 38 40 46M62 -30C52 -40 40 -42 30 -40M8 -30C10 -36 10 -44 6 -50', 2.6); line(g, 'M22 -84L30 -66L24 -58L32 -46', 2.2);
    if (teeth) { fill(g, 'M0 58C14 60 28 57 38 52L36 72C24 78 12 79 0 79z'); for (let k = 0; k < 4; k++) { fill(g, `M${1 + k * 9} 58h7.4l-.6 9.500h-6.200z`, SKIN); fill(g, `M${1 + k * 8.6} 78h7l-.6 -8.500h-6z`, SKIN); } }
  });
};
const sword = (g, l = 250) => { // pointing down; 0,0 is the guard
  fill(g, `M-7 0H7V${l - 24}L0 ${l}L-7 ${l - 24}z`, SKIN); line(g, `M-7 0H7V${l - 24}L0 ${l}L-7 ${l - 24}zM0 4V${l - 22}`, 3); fill(g, `M1.500 4H6V${l - 26}L1.500 ${l - 14}z`);
  fill(g, 'M-30 -3C-34 -12 -26 -14 -20 -8H20C26 -14 34 -12 30 -3C26 5 18 2 12 2H-12C-18 2 -26 5 -30 -3z'); fill(g, 'M-5.500 -10H5.500V-52H-5.500z'); for (let k = 0; k < 5; k++) line(g, `M-5 ${-16 - k * 7}L5 ${-20 - k * 7}`, 2, SKIN); dot(g, 0, -57, 8); dot(g, 0, -57, 3, SKIN);
};
const gorilla = (g) => { // the head, a crown pushed to one side; about 180 wide
  g.lineJoin = g.lineCap = 'round';
  both(g, () => { fill(g, 'M0 -98C36 -100 64 -76 70 -42C92 -30 98 4 88 32C78 66 46 98 0 100z'); fill(g, 'M0 -30C18 -44 48 -44 55 -24C62 -4 56 6 50 14C64 34 54 70 30 80C16 86 0 86 0 86z', SKIN); });
  shade(g, 0, 26, 60, 64, 0.55); shade(g, 0, 60, 40, 22, 0.35);
  both(g, () => {
    fill(g, 'M0 -34C14 -42 48 -46 56 -22C44 -28 24 -24 10 -8C6 -4 2 -4 0 -4z'); fill(g, 'M13 -5C22 -18 40 -17 47 -7C40 4 22 6 13 -5z'); dot(g, 30, -7, 5.500, WASH); dot(g, 30, -7, 2.600); dot(g, 32, -9, 1.200, SKIN);
    line(g, 'M14 6C24 12 40 10 50 2M52 18C44 24 38 32 38 42', 2.6); line(g, 'M8 2C10 10 14 14 20 18', 3);
    fill(g, 'M0 14C10 10 26 16 27 28C26 38 10 38 0 34z'); fill(g, 'M7 22C13 19 20 23 20 28C15 31 8 30 7 22z', '#707377');
    line(g, 'M0 58C14 50 34 52 44 62', 5); line(g, 'M8 68C18 66 28 68 34 74M0 44V54M16 42C18 46 18 48 17 51M32 44C33 47 32 50 31 52', 2.2);
    for (let k = 0; k < 9; k++) { const a = -1.5 + k * 0.3; line(g, `M${Math.cos(a) * 74} ${Math.sin(a) * 78 + 4}l${Math.cos(a) * 12} ${Math.sin(a) * 12 + 5}`, 2.2, '#85898d'); }
  });
  put(g, 12, -98, 1, 0.16, () => { const d = 'M-50 12L-58 -40L-30 -14L-16 -50L0 -18L16 -50L30 -14L58 -40L50 12C20 20 -20 20 -50 12z'; fill(g, d, WASH); line(g, d, 4.500); for (const [x, y] of [[-58, -43], [-16, -54], [16, -54], [58, -43]]) { dot(g, x, y, 6, SKIN); ring(g, x, y, 6, 3); } line(g, 'M-50 2C-20 9 20 9 50 2', 3); for (const x of [-26, 0, 26]) dot(g, x, -2, 5, DARK); });
};
const kabuto = (g) => { // a samurai's helmet over a skull; about 260 wide, 330 high
  put(g, 0, 40, 0.98, 0, () => skull(g)); g.lineJoin = g.lineCap = 'round';
  both(g, () => {
    const horn = 'M10 -84C40 -100 82 -104 104 -166C122 -116 92 -66 36 -58z'; fill(g, horn, WASH); line(g, horn, 4); line(g, 'M34 -74C66 -80 90 -100 103 -136', 2.200);
    const guard = 'M70 -34L118 -26C130 0 134 34 128 64L88 50C92 20 86 -6 70 -34z'; fill(g, guard, DARK); line(g, guard, 4.500); for (let k = 1; k < 4; k++) line(g, `M${74 + k * 4} ${-34 + k * 21}L${120 + k * 3} ${-26 + k * 22}`, 3.500); for (const x of [92, 106, 118]) line(g, `M${x} -26C${x + 6} 0 ${x + 8} 30 ${x + 4} 56`, 1.8, SKIN);
    fill(g, 'M0 -100C48 -100 80 -72 82 -34L0 -24z'); for (const [x, y, q] of [[16, -98, 12], [36, -90, 34], [54, -78, 56]]) line(g, `M${x * 0.5} -98C${x} ${y} ${q + 4} -60 ${q} -30`, 2.2, SKIN);
    const brim = 'M0 -34C34 -38 62 -44 88 -40L100 -18C64 -24 30 -20 0 -8z'; fill(g, brim, SKIN); line(g, brim, 4.500); line(g, 'M4 -20C34 -28 64 -32 92 -28', 2); for (const x of [18, 42, 66]) dot(g, x, -27 - x * 0.06, 2.600);
  });
  dot(g, 0, -86, 20, WASH); ring(g, 0, -86, 20, 4); for (let k = 0; k < 8; k++) put(g, 0, -86, 1, k / 8 * TAU, () => line(g, 'M0 -6V-15', 3));
};
const eyeBig = (g, r = 80) => { // an open eye with its lids
  g.lineCap = 'round'; const d = `M${-r} 0C${-r * 0.5} ${-r * 0.62} ${r * 0.45} ${-r * 0.64} ${r} ${-r * 0.02}C${r * 0.5} ${r * 0.5} ${-r * 0.5} ${r * 0.52} ${-r} 0z`;
  shade(g, 0, -r * 0.3, r * 1.25, r * 0.75, 0.75); fill(g, d, SKIN); g.save(); g.clip(new Path2D(d)); dot(g, 0, -r * 0.05, r * 0.4); for (let k = 0; k < 26; k++) put(g, 0, -r * 0.05, 1, k / 26 * TAU, () => line(g, `M0 ${-r * 0.2}V${-r * 0.35}`, 2.4, '#9a9da0')); dot(g, 0, -r * 0.05, r * 0.17, '#000'); dot(g, r * 0.12, -r * 0.18, r * 0.075, SKIN); shade(g, 0, -r * 0.5, r, r * 0.3, 0.7); g.restore();
  line(g, d, 5); line(g, `M${-r * 0.95} ${-r * 0.22}C${-r * 0.5} ${-r * 0.85} ${r * 0.5} ${-r * 0.86} ${r * 0.98} ${-r * 0.26}`, 3.500); line(g, `M${-r * 0.7} ${r * 0.42}C${-r * 0.3} ${r * 0.72} ${r * 0.3} ${r * 0.7} ${r * 0.7} ${r * 0.4}`, 2);
  for (let k = 0; k < 9; k++) { const t = -0.85 + k * 0.21, y = -r * 0.46 * (1 - t * t); line(g, `M${t * r} ${y}q${t * 6 - 2} ${-9} ${t * 16} ${-r * 0.2}`, 2.8); }
};
const stag = (g) => { // the head of a stag with its antlers; about 260 wide, 330 high
  g.lineJoin = g.lineCap = 'round';
  both(g, () => {
    line(g, 'M16 -44C30 -84 72 -88 86 -128C94 -150 92 -170 84 -190', 10); line(g, 'M30 -74C24 -100 30 -120 44 -140M58 -96C74 -100 92 -98 116 -114M86 -128C100 -136 112 -148 118 -168M89 -152C80 -162 70 -172 66 -190', 7); line(g, 'M20 -52C34 -82 68 -92 80 -124', 2, SKIN);
    fill(g, 'M20 -30C40 -48 66 -50 88 -40C74 -20 50 -10 26 -12z'); fill(g, 'M34 -28C48 -38 62 -40 76 -37C64 -26 50 -20 36 -20z', SKIN);
    fill(g, 'M0 -52C18 -52 30 -40 32 -22C34 0 24 24 21 48C20 66 12 78 0 80z', SKIN); line(g, 'M0 -52C18 -52 30 -40 32 -22C34 0 24 24 21 48C20 66 12 78 0 80', 5);
    fill(g, 'M12 -16C18 -24 28 -20 30 -12C24 -6 16 -6 12 -16z'); dot(g, 22, -15, 1.8, SKIN); fill(g, 'M0 54C8 52 16 54 17 60C16 70 8 74 0 74z'); line(g, 'M6 60C9 58 12 60 12 63', 1.600, SKIN); fill(g, 'M0 -46L7 -30L0 6z'); line(g, 'M14 6C14 24 12 36 12 48M24 10C20 26 18 34 18 44', 2.2);
  });
  shade(g, 0, 20, 24, 60, 0.4);
  both(g, () => { fill(g, 'M22 52C36 70 44 96 46 130C34 122 28 124 22 136C18 118 10 104 0 96L0 82C10 80 18 70 22 52z'); line(g, 'M24 74C30 88 34 100 36 116M12 86C16 94 20 102 22 114', 2, SKIN); });
};
const shark = (g) => { // swimming to the left; about 300 long
  g.lineJoin = 'round'; const d = 'M-150 6C-120 -26 -70 -40 -20 -38L14 -84C24 -70 28 -50 28 -32C64 -26 96 -14 118 -2L156 -48C158 -26 148 -8 138 4C148 14 152 26 150 44L112 14C80 24 40 28 6 28L-18 66C-28 54 -30 40 -28 28C-76 26 -120 22 -150 6z';
  fill(g, d); fill(g, 'M-140 9C-100 6 -60 12 -20 12C30 12 80 10 116 6C80 20 40 24 6 24C-50 26 -112 20 -140 9z', SKIN); line(g, d, 3.500); dot(g, -112, -8, 5, SKIN); dot(g, -113, -8, 2.600); line(g, 'M-66 -14C-60 -6 -60 2 -64 10M-54 -16C-48 -7 -48 2 -52 11M-42 -17C-36 -8 -36 2 -40 11', 2.800, SKIN);
  fill(g, 'M-138 12C-124 8 -108 8 -94 14C-104 22 -124 22 -138 12z', INK); for (let k = 0; k < 6; k++) fill(g, `M${-132 + k * 6.500} 10.500l5 0l-2.500 6z`, SKIN);
};
const swallow = (g, c = DEEP) => { g.lineJoin = 'round'; const d = 'M-46 -4C-38 -16 -24 -18 -12 -10C-10 -40 14 -62 52 -66C38 -46 34 -26 30 -10C44 -2 62 4 90 2C72 12 58 14 46 14L78 40C54 36 34 26 22 14C20 34 6 50 -20 60C-14 40 -14 24 -16 10C-28 10 -38 6 -46 -4z'; fill(g, d, c); line(g, d, 4); fill(g, 'M-40 -2C-32 8 -20 10 -10 8C-14 0 -28 -4 -40 -2z', DARK); dot(g, -31, -9, 2.400, SKIN); line(g, 'M2 -20C12 -36 24 -46 36 -52M8 -8C14 -22 22 -32 30 -38M-6 26C-4 38 -8 46 -12 50', 2.400, SKIN); };
const cloud = (g, k = 1, c = INK) => { g.lineCap = g.lineJoin = 'round'; for (const [x, y, r, s] of [[-52, 8, 24, 1], [-14, -14, 32, 1], [34, -4, 27, -1], [68, 14, 18, -1]]) { const X = x * k, Y = y * k, R = r * k; dot(g, X, Y, R + 3, SKIN); shade(g, X, Y + R * 0.4, R, R * 0.8, 0.55); g.strokeStyle = c; g.lineWidth = 4.500 * k + 0.6; g.beginPath(); for (let i = 0; i <= 40; i++) { const t = i / 40, a = -Math.PI * 0.9 + t * 9.2, q = R * (1 - t * 0.86); g[i ? 'lineTo' : 'moveTo'](X + s * Math.cos(a) * q, Y + Math.sin(a) * q); } g.stroke(); } line(g, `M${-78 * k} ${30 * k}C${-40 * k} ${40 * k} ${40 * k} ${40 * k} ${92 * k} ${30 * k}M${-50 * k} ${42 * k}C${-10 * k} ${50 * k} ${30 * k} ${48 * k} ${64 * k} ${42 * k}`, 4 * k, c); };
// a breaking wave with fingers of foam; about 200 wide
const wave = (g, c = DEEP) => { g.lineJoin = g.lineCap = 'round'; const d = 'M-110 70C-80 40 -72 -10 -30 -44C6 -72 60 -62 76 -24C84 -2 72 16 54 18C62 4 58 -12 42 -18C18 -26 -8 -4 -4 26C0 52 40 64 110 62L110 84L-110 84z'; fill(g, d, c); line(g, d, 5); line(g, 'M-84 66C-54 34 -46 -4 -14 -30M-58 70C-34 44 -30 12 -8 -14M-30 72C-20 58 -20 40 -16 22M10 70C-2 60 -10 48 -10 34', 3.500, SKIN); for (const [x, y, r] of [[78, -30, 10], [70, -46, 9], [54, -58, 10], [36, -66, 9], [80, -10, 9], [70, 8, 8], [18, -68, 8], [92, -44, 5], [84, -62, 4], [98, -20, 4]]) { dot(g, x, y, r, SKIN); ring(g, x, y, r, 3); } };
const claws = (g) => { for (const [x, k] of [[0, 1], [32, 1.12], [66, 1.05], [98, 0.86]]) put(g, x, 0, [1, k], 0.32, () => { fill(g, 'M-10 -84C4 -40 6 10 -4 92C-22 34 -24 -24 -10 -84z'); line(g, 'M-10 -48C-4 -14 -6 20 -8 52', 7, DARK); }); };
// a curling flame of the Thai kind (กนก); its root at 0,0, growing up
const kanok = (g, k = 1, c = INK) => put(g, 0, 0, k, 0, () => { g.lineJoin = 'round'; const d = 'M-16 0C-34 -26 -26 -58 2 -62C22 -64 30 -44 16 -36C24 -58 -2 -54 -2 -34C-2 -14 24 -18 30 -44C36 -72 18 -92 10 -126C44 -100 62 -62 50 -30C42 -8 20 4 -16 0z'; fill(g, d, c); line(g, 'M-8 -8C-20 -26 -16 -46 0 -52M8 -10C28 -14 42 -34 40 -58C38 -74 30 -88 24 -100', 2.6, SKIN); });

const vine = (g, pts, w = 7) => { g.lineCap = g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = w; g.beginPath(); pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0], p[1])); g.stroke(); for (let i = 3; i < pts.length - 2; i += 5) { const a = Math.atan2(pts[i + 1][1] - pts[i - 1][1], pts[i + 1][0] - pts[i - 1][0]); thorn(g, pts[i][0], pts[i][1], a + (i % 2 ? 0 : Math.PI), 13 + w * 1.1); } };

// a serpent of the Mekong, crested, coiling down the back
const naga = (g) => {
  g.lineJoin = g.lineCap = 'round'; const n = 150, body = Array.from({ length: n }, (_, i) => { const t = i / (n - 1); return [256 + Math.sin(t * 7.4 + 0.5) * (108 - 60 * t), 150 + t * 330, 31 * (1 - Math.pow(t, 2.2) * 0.9)]; });
  const path = (k, c) => body.forEach(([x, y, r]) => dot(g, x, y, r * k, c)); path(1.17, INK); path(1, '#d6d7d9');
  for (let i = 2; i < n - 2; i += 3) { const [x, y, r] = body[i], a = Math.atan2(body[i + 1][1] - body[i - 1][1], body[i + 1][0] - body[i - 1][0]); put(g, x, y, 1, a, () => { g.strokeStyle = MID; g.lineWidth = 2.8; for (let q = -2; q <= 2; q++) { g.beginPath(); g.arc((q % 2) * 3.500, q * r * 0.38, r * 0.24, -1.4, 1.4); g.stroke(); } if (i % 6 === 2) { fill(g, `M-5 ${-r}Q3 ${-r - 16} 14 ${-r - 14}Q8 ${-r - 6} 9 ${-r}z`, DARK); line(g, `M-5 ${-r}Q3 ${-r - 16} 14 ${-r - 14}Q8 ${-r - 6} 9 ${-r}z`, 2); } }); }
  put(g, 262, 122, 1, 0.1, () => { // the head, turned to the left
    const d = 'M66 40C72 0 54 -34 16 -40C-14 -44 -30 -30 -62 -30C-84 -30 -98 -18 -92 -6C-70 -8 -50 -4 -34 6C-52 6 -72 10 -86 24C-60 34 -20 36 4 52C20 62 50 62 66 40z'; fill(g, d, '#d6d7d9'); line(g, d, 6);
    fill(g, 'M-90 -6C-70 -8 -50 -4 -34 6C-52 6 -72 10 -84 22C-80 8 -84 2 -90 -6z', DARK); for (const [x, y] of [[-76, -5], [-62, -3], [-50, 1]]) fill(g, `M${x} ${y}l8 1l-4 11z`, SKIN);
    fill(g, 'M-14 -26C-2 -34 14 -28 16 -18C4 -12 -8 -14 -14 -26z'); dot(g, 2, -22, 4.500, WASH); dot(g, 1, -22, 2); dot(g, -80, -20, 3); line(g, 'M10 6C24 10 34 22 36 38M24 -4C40 4 50 18 52 34', 3, MID);
    for (const [x, y, k, a, c] of [[12, -36, 0.62, -0.1, DARK], [34, -30, 0.8, 0.3, WASH], [54, -12, 0.66, 0.85, DARK], [66, 14, 0.5, 1.35, WASH]]) put(g, x, y, k, a, () => { kanok(g, 1, c); line(g, 'M10 -126C44 -100 62 -62 50 -30C42 -8 20 4 -16 0C-34 -26 -26 -58 2 -62', 4); });
  });
};
const spire = (g, h, turns = 3) => { g.lineCap = 'round'; g.strokeStyle = INK; g.lineWidth = 3.200; g.beginPath(); for (let i = 0; i <= 34; i++) { const t = i / 34, a = t * TAU * 1.6 - 1.57, r = 10 * (1 - t * 0.8); g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, -14 + Math.sin(a) * r); } g.stroke(); let d = 'M0 -24'; for (let k = 0; k < turns * 2; k++) d += `Q${(k % 2 ? 1 : -1) * 9 * (1 - k / (turns * 2.6))} ${-24 - (k + 0.5) * (h / turns / 2)} 0 ${-24 - (k + 1) * (h / turns / 2)}`; line(g, d, 3.200); };

// ================================================================ the list ==
// zone: where; `kind`: how the shop groups them
const chest = {
  tigers: { label: 'เสือคู่คำราม', price: 450, draw: (g) => { shade(g, 256, 170, 210, 90, 0.4); put(g, 134, 166, 0.93, -0.1, () => tiger(g)); put(g, 378, 166, 0.93, 0.1, () => tiger(g)); for (let k = 0; k < 9; k++) for (const s of [-1, 1]) leaf(g, 256 + s * (4 + k * 3), 236 - k * 19, 34, s > 0 ? -0.7 : Math.PI + 0.7, INK); } },
  claws: { label: 'กรงเล็บ × ลายมือ', price: 320, draw: (g) => { put(g, 306, 178, 1, 0, () => claws(g)); words(g, 'เกิดมา', 164, 122, 56, { most: 150 }); words(g, 'สู้', 166, 192, 84, { most: 150 }); line(g, 'M92 256C130 244 190 244 236 258C200 256 140 256 92 256z', 4); } },
  samurai: { label: 'ซามูไรหน้ากะโหลก', price: 520, draw: (g) => { shade(g, 256, 190, 190, 130, 0.5); put(g, 256, 186, 0.98, 0, () => kabuto(g)); for (const s of [-1, 1]) { put(g, 256 + s * 178, 124, [0.62 * s, 0.62], 0, () => cloud(g)); put(g, 256 + s * 186, 214, 0.9, s * 0.3, () => flower(g, 30, DARK)); } } },
  gorilla: { label: 'กอริลลาราชา', price: 480, draw: (g) => { shade(g, 256, 180, 200, 110, 0.45); put(g, 256, 192, 1.04, 0, () => gorilla(g)); for (const s of [-1, 1]) for (let k = 0; k < 5; k++) leaf(g, 256 + s * (106 + k * 16), 226 - k * 26, 62, s > 0 ? -0.35 - k * 0.12 : Math.PI + 0.35 + k * 0.12); } },
  swords: { label: 'กะโหลกปักดาบ', price: 420, draw: (g) => { shade(g, 256, 180, 200, 100, 0.4); put(g, 112, 92, 1.02, -1.13, () => sword(g, 330)); put(g, 400, 92, 1.02, 1.13, () => sword(g, 330)); put(g, 256, 176, 1.06, 0, () => skull(g)); for (const s of [-1, 1]) put(g, 256 + s * 104, 240, 1, 0, () => rose(g, 34, DARK)); } },
  bird: { label: 'พญาอินทรีกางปีก', price: 460, draw: (g) => { for (const s of [-1, 1]) put(g, 256 + s * 22, 138, [s * 0.98, 0.94], s * -0.1, () => wing(g, 1, { lift: 24, c: INK, c2: MID, c3: DARK })); put(g, 256, 170, 0.98, 0, () => { fill(g, 'M-26 -20C-22 -50 22 -50 26 -20C34 16 20 56 0 84C-20 56 -34 16 -26 -20z', SKIN); line(g, 'M-26 -20C-22 -50 22 -50 26 -20C34 16 20 56 0 84C-20 56 -34 16 -26 -20z', 5); for (let r = 0; r < 5; r++) for (let q = -2; q <= 2; q++) if (Math.abs(q) < 3 - r * 0.45) line(g, `M${q * 10 - 5} ${-2 + r * 14}q5 9 10 0`, 2.600, DARK); fill(g, 'M-20 -38C-18 -66 14 -72 22 -50L42 -42L22 -32C10 -22 -12 -22 -20 -38z', SKIN); line(g, 'M-20 -38C-18 -66 14 -72 22 -50L42 -42L22 -32C10 -22 -12 -22 -20 -38z', 4.500); fill(g, 'M20 -50L42 -42L22 -34z', WASH); dot(g, 9, -49, 4.200); }); } },
  clouds: { label: 'เมฆกับคลื่น (ลายประจำร้าน)', price: 280, draw: (g) => { // one great wave on one side, clouds on the other
    put(g, 344, 104, 1, 0, () => { dot(g, 0, 0, 40, DARK); ring(g, 0, 0, 49, 3.500); }); put(g, 366, 142, 0.98, 0, () => cloud(g)); put(g, 330, 206, 0.66, 0, () => cloud(g)); put(g, 152, 92, [-0.62, 0.62], 0, () => cloud(g)); put(g, 186, 186, 1.02, -0.06, () => wave(g));
    for (const [x, y, r] of [[300, 92, 5], [286, 112, 4], [410, 218, 5]]) ring(g, x, y, r, 3); } }
};
const back = {
  spine: { label: 'เถาหนามกลางหลัง', price: 380, draw: (g) => { both2(g, 256, 74, 0.42, (h) => wing(h, 1, { lift: 30 })); put(g, 256, 78, 1.05, 0, () => cross(g, 74, 12)); vine(g, Array.from({ length: 74 }, (_, i) => [256 + Math.sin(i * 0.42) * 8, 124 + i * 5]), 7); vine(g, Array.from({ length: 74 }, (_, i) => [256 - Math.sin(i * 0.42) * 8, 124 + i * 5]), 5); } },
  wings: { label: 'ปีกใหญ่กับกางเขน', price: 550, draw: (g) => { both2(g, 256, 118, 1.02, (h) => wing(h, 1, { lift: 26 })); put(g, 256, 178, 1.3, 0, () => cross(g, 150, 17)); } },
  naga: { label: 'พญานาคพันหลัง', price: 600, draw: naga },
  nine: { label: 'ลายเก้ายอด', price: 400, draw: (g) => { put(g, 256, 0, 1, 0, () => { for (const [x, y, h] of [[0, 128, 74], [-34, 142, 56], [34, 142, 56], [-68, 160, 46], [68, 160, 46], [-102, 180, 38], [102, 180, 38], [-134, 202, 30], [134, 202, 30]]) put(g, x, y, 1, 0, () => spire(g, h)); for (let r = 0; r < 6; r++) { const y = 204 + r * 25, w = 140 - r * 21; line(g, `M${-w} ${y}H${w}`, 3.500); for (let k = 0; k < 9 - r; k++) { const u = -w + (k + 0.5) * 2 * w / (9 - r); line(g, `M${u - 9} ${y + 20}L${u} ${y + 6}L${u + 9} ${y + 20}z`, 2.400); dot(g, u, y + 15, 2.200); } } line(g, 'M-150 204L0 380L150 204M-166 200L0 398L166 200', 3.500); for (const s of [-1, 1]) put(g, s * 126, 296, [s * 0.5, 0.5], 0, () => kanok(g, 1.2)); }); } },
  tigerBack: { label: 'เสือใหญ่ในป่าไผ่', price: 580, draw: (g) => { shade(g, 256, 220, 220, 190, 0.5); for (const [x, a] of [[92, 0.05], [136, -0.04], [388, 0.05], [428, -0.05]]) put(g, x, 60, 1, a, () => { for (let k = 0; k < 6; k++) { fill(g, `M-9 ${k * 62}H9V${k * 62 + 56}H-9z`, SKIN); line(g, `M-9 ${k * 62}H9V${k * 62 + 56}H-9z`, 3.500); fill(g, `M2 ${k * 62}H9V${k * 62 + 56}H2z`); } for (let k = 1; k < 6; k++) leaf(g, 0, k * 62, 56, (k % 2 ? -0.5 : Math.PI + 0.5)); }); put(g, 256, 232, 1.62, 0, () => tiger(g)); } }
};
function both2(g, x, y, k, draw) { for (const s of [-1, 1]) put(g, x + s * 10 * k, y, [s * k, k], 0, () => draw(g)); }

const every = (g, draw) => { for (const dx of [-1536, -1024, -512, 0, 512, 1024]) { g.save(); g.translate(dx, 0); draw(g); g.restore(); } }; // (a pattern, round the arm without a seam)
const once = (g, draw) => { for (const dx of [-1536, 0, 1536]) { g.save(); g.translate(dx, 0); draw(g); g.restore(); } }; // (a picture there is one of on the arm)
const band = (g, y, h, c = INK) => { g.fillStyle = c; g.fillRect(-512, y, 1536, h); };
// What goes behind and between the big pieces, all the way round, so that the inside of the arm is as full as
// the outside: black smoke, tongues of flame licking up through it and fine dots where it fades out.
const clear = (g, x, y, rx, ry = rx) => { g.save(); g.translate(x, y); g.scale(rx, ry); const s = g.createRadialGradient(0, 0, 0, 0, 0, 1); s.addColorStop(0, '#ffffff'); s.addColorStop(0.72, '#ffffff'); s.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = s; g.fillRect(-1, -1, 2, 2); g.restore(); };
// (an even wash, so that it stays clean, and every flame with a rim of bare skin: it stands out from the next)
const FLAME = 'M-16 0C-34 -26 -26 -58 2 -62C22 -64 30 -44 16 -36C24 -58 -2 -54 -2 -34C-2 -14 24 -18 30 -44C36 -72 18 -92 10 -126C44 -100 62 -62 50 -30C42 -8 20 4 -16 0z';
const flame = (g) => { g.lineJoin = 'round'; line(g, FLAME, 17, SKIN); fill(g, FLAME); line(g, 'M2 -14C22 -16 36 -34 38 -56C40 -76 32 -92 24 -104', 5, SKIN); };
const ground = (g, y0, y1, k = 1, rows = 118) => {
  band(g, y0, y1 - y0, '#8b8b8b'); band(g, y0, 7); band(g, y0 + 12, 4, SKIN); band(g, y1 - 7, 7);
  if (k) for (let j = 0, y = y0 + 150; y < y1 - 4; j++, y += rows) for (let i = 0; i < 6; i++) { const x = (i + (j % 2) / 2) * 85.33, m = (i + j) % 2 ? -1 : 1; every(g, () => put(g, x, y, [m * k, k], 0, () => flame(g))); }
};
const arm = {
  sleeve: { label: 'เต็มแขนสายญี่ปุ่น', price: 650, draw: (g) => {
    band(g, 0, 1010, '#8b8b8b');
    for (let j = 0; j < 15; j++) for (let i = 0; i < 6; i++) if ((j < 5 || j > 10)) { const x = (i + (j % 2) / 2) * 85.33, y = 40 + j * 66; every(g, () => { for (const [r, c] of [[42, SKIN], [37, INK], [30, SKIN], [25, INK], [17, SKIN], [12, INK]]) { g.fillStyle = c; g.beginPath(); g.arc(x, y + 24, r, Math.PI, TAU); g.fill(); } }); }
once(g, () => {
      for (const [x, y, k] of [[256, 210, 1.7], [-150, 330, -1.4], [660, 300, 1.4], [1010, 200, -1.5], [300, 800, -1.6], [-110, 850, 1.4], [690, 790, 1.5], [1060, 800, 1.3]]) put(g, x, y, [k, Math.abs(k)], 0, () => wave(g, INK));
      for (const [x, y, k] of [[200, 490, 1.5], [440, 570, 1.2], [-120, 560, 1.4], [700, 520, 1.45], [980, 470, 1.3]]) put(g, x, y, k, 0, () => cloud(g));
      for (const [x, y, r] of [[120, 340, 62], [400, 380, 70], [150, 650, 74], [400, 930, 60], [-60, 130, 60], [-230, 680, 66], [560, 130, 62], [800, 660, 70], [900, 330, 60], [1000, 620, 66], [1180, 920, 56]]) put(g, x, y, 1, x, () => flower(g, r, DARK)); });
    band(g, 992, 10, INK); } },
  stag: { label: 'กวาง ดวงตา เรขาคณิต', price: 560, draw: (g) => {
    ground(g, 14, 930); once(g, () => { clear(g, 256, 150, 118); clear(g, 256, 440, 168, 150); clear(g, 256, 760, 176, 190); clear(g, 640, 190, 120, 150); clear(g, 640, 620, 130, 250); clear(g, -128, 250, 130, 240); clear(g, -128, 700, 130, 170); clear(g, 1024, 230, 130); clear(g, 1024, 660, 130, 210); });
    once(g, () => { put(g, 256, 150, 1, 0, () => { for (let k = 0; k < 12; k++) put(g, 0, 0, 1, k / 12 * TAU, () => fill(g, 'M-12 -78L-8 -100H8L12 -78z')); dot(g, 0, 0, 80); dot(g, 0, 0, 58, SKIN); for (let k = 0; k < 6; k++) put(g, 0, 0, 1, k / 6 * TAU, () => fill(g, 'M-7 0L-5 -60H5L7 0z')); dot(g, 0, 0, 20); dot(g, 0, 0, 9, SKIN); });
      put(g, 256, 440, 1.45, 0, () => eyeBig(g)); line(g, 'M256 352L120 560H392z', 3); ring(g, 256, 440, 150, 2.600); put(g, 256, 770, 1.02, 0, () => stag(g)); ring(g, 256, 700, 172, 3); line(g, 'M256 528L96 860H416z', 2.600);
      // the front: a skull over a sword; the back: roses; the inside: a rose in a ring
      put(g, 640, 190, 1.5, 0, () => skull(g)); put(g, 640, 620, 1.35, 0, () => sword(g, 300));
      for (const [x, y, k] of [[-128, 200, 92], [-170, 390, 62], [-128, 700, 96], [1024, 230, 88]]) { for (const a of [0.5, 2.5, 4.4]) leaf(g, x + Math.cos(a) * k * 0.8, y + Math.sin(a) * k * 0.8, k * 1.05, a); put(g, x, y, 1, x, () => rose(g, k, DARK)); } ring(g, 1024, 230, 124, 3);
      put(g, 1024, 660, 1.2, 0, () => { line(g, 'M0 -150L-110 60H110zM0 150L-110 -60H110z', 4); ring(g, 0, 0, 124, 3); put(g, 0, 0, 0.8, 0, () => eyeBig(g)); }); });
    band(g, 940, 12); band(g, 962, 26); band(g, 998, 6); } },
  sun: { label: 'ตะวันไฟกับฉลาม', price: 480, draw: (g) => { // (on clean skin: a red sun with black flames, a shark leaping across it, a bull below)
    once(g, () => {
      put(g, 256, 186, 1.18, 0, () => {
        for (let k = 0; k < 12; k++) put(g, 0, 0, 1, k / 12 * TAU, () => { const d = 'M-22 -80C-30 -104 -4 -118 -14 -152C14 -136 26 -108 20 -80z'; fill(g, d); line(g, 'M-2 -90C0 -106 6 -116 2 -130', 3, SKIN); });
        dot(g, 0, 0, 84, DARK); dot(g, 10, 8, 56, WASH); dot(g, 18, 14, 40, SKIN); ring(g, 0, 0, 84, 7); for (let k = 0; k < 30; k++) put(g, 0, 0, 1, k / 30 * TAU, () => line(g, `M0 -80V${k % 2 ? -66 : -58}`, 3.5)); });
      put(g, 262, 200, 0.9, 0.55, () => { // (light, with a dark back)
        const d = 'M-150 6C-120 -26 -70 -40 -20 -38L14 -84C24 -70 28 -50 28 -32C64 -26 96 -14 118 -2L156 -48C158 -26 148 -8 138 4C148 14 152 26 150 44L112 14C80 24 40 28 6 28L-18 66C-28 54 -30 40 -28 28C-76 26 -120 22 -150 6z';
        line(g, d, 24, SKIN); fill(g, d, SKIN); fill(g, 'M-146 2C-118 -26 -70 -40 -20 -38L14 -84C24 -70 28 -50 28 -32C64 -26 96 -14 118 -2C70 -10 20 -14 -30 -16C-70 -16 -110 -10 -146 2z'); line(g, d, 8); dot(g, -108, 0, 7); line(g, 'M-132 14C-118 8 -104 10 -92 16', 5); line(g, 'M-62 -6V14M-48 -6V16', 5); });
      for (const q of [-1, 1]) for (const [x, y, k, a] of [[40, 352, 0.34, 1.1], [74, 336, 0.3, 1.5], [18, 368, 0.28, 0.6]]) put(g, 256 + q * x, y, [q * k, k], a * 0.4, () => fill(g, 'M-16 0C-34 -26 -26 -58 2 -62C22 -64 30 -44 16 -36C24 -58 -2 -54 -2 -34C-2 -14 24 -18 30 -44C44 -20 20 4 -16 0z')); // (the splash)
      for (let k = 0; k < 9; k++) ring(g, 150 + k * 27, 322 - (k % 3) * 13, 4 + k % 3 * 2, 3.5);
      // the bull
      put(g, 256, 520, 1.12, 0, () => { both(g, () => {
        const horn = 'M22 -46C52 -50 84 -62 88 -112C116 -82 110 -34 70 -20C52 -14 36 -18 24 -24z'; fill(g, horn, SKIN); line(g, horn, 6); line(g, 'M60 -50C78 -58 90 -72 94 -88M46 -40C64 -44 80 -52 92 -66', 3);
        fill(g, 'M34 -16C56 -22 78 -14 92 2C74 14 52 12 36 2z'); fill(g, 'M0 -56C22 -56 36 -44 38 -24C40 0 32 18 30 38C34 54 30 76 0 78z'); fill(g, 'M0 30C16 28 27 38 26 52C25 66 14 72 0 72z', SKIN);
        fill(g, 'M6 46C12 40 20 44 20 52C14 56 8 54 6 46z'); fill(g, 'M12 -14C20 -22 30 -18 32 -10C26 -4 16 -4 12 -14z', DARK); dot(g, 23, -12, 3); line(g, 'M4 -46C14 -42 24 -38 30 -30M6 -2C10 8 16 16 22 22', 3.2, SKIN); });
        ring(g, 0, 74, 14, 5); });
      for (const [x, y, a] of [[104, 408, 0.3], [414, 384, -0.14]]) put(g, x, y, 0.86, a, () => { fill(g, 'M-44 -64H44V64H-44z'); fill(g, 'M-34 -54H34V54H-34z', DARK); line(g, 'M-27 -47H27V47H-27z', 3.5); put(g, 0, 0, 1, 0.4, () => flower(g, 30)); }); // (two dark red cards)
      line(g, 'M176 668C216 684 296 684 336 668', 6); for (let k = 0; k < 6; k++) fill(g, `M${186 + k * 25} ${692 + [0, 5, 8, 8, 5, 0][k]}l14 2l-3 20l-12 -2z`); }); } },
  panther: { label: 'เสือดำ กุหลาบ ตัวหนังสือ', price: 460, draw: (g) => {
    ground(g, 14, 960); once(g, () => { clear(g, 256, 180, 170, 168); clear(g, 1024, 250, 130, 190); clear(g, 256, 398, 290, 92); });
    once(g, () => { shade(g, 256, 180, 200, 170, 0.45); put(g, 256, 176, 1.5, 0, () => { tiger(g, WASH); g.globalAlpha = 0.72; both(g, () => fill(g, 'M0 -82C24 -84 42 -76 53 -64C60 -84 88 -86 90 -62C91 -46 82 -36 76 -30C88 -8 86 16 78 32L92 50L70 50L74 66L56 64L44 44C30 52 12 50 0 40L0 14L17 16L10 -12C24 4 50 0 54 -16C42 -30 18 -28 10 -12L0 -20z')); g.globalAlpha = 1; });
      words(g, 'สู้ไม่ถอย', 256, 398, 104, { most: 330 }); line(g, 'M96 456C190 442 320 442 416 454', 6); put(g, 1024, 250, 2.3, 0, () => cross(g, 130, 17));
      for (const [x, y, r] of [[170, 590, 82], [350, 680, 88], [170, 800, 78], [350, 890, 64], [640, 190, 100], [560, 440, 76], [720, 560, 84], [590, 720, 90], [730, 870, 72], [-128, 160, 92], [-60, 380, 80], [-210, 520, 84], [-90, 690, 92], [-220, 870, 74], [1024, 590, 86], [930, 770, 70], [1100, 880, 70]]) { for (const a of [0.5, 2.4, 4.4]) leaf(g, x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.8, r * 0.95, a); put(g, x, y, 1, x, () => rose(g, r, DARK)); } }); } },
  kanok: { label: 'กนกเปลวกับใบยาง', price: 420, draw: (g) => {
    for (const [y, n, k, off] of [[250, 5, 1.3, 0.5], [330, 5, 1.3, 0], [500, 6, 0.95, 0], [560, 6, 0.95, 0.5], [705, 6, 0.85, 0.5], [760, 6, 0.9, 0], [880, 7, 0.8, 0], [932, 7, 0.8, 0.5]]) for (let i = 0; i < n; i++) every(g, () => put(g, (i + off) * 512 / n, y, [i % 2 ? -k : k, k], 0, () => flame(g)));
    for (const y of [340, 570, 770, 940]) { band(g, y - 6, 52, SKIN); band(g, y, 10); band(g, y + 40, 6); every(g, () => { for (let k = 0; k < 16; k++) dot(g, k * 32 + 16, y + 25, 8); }); }
    every(g, () => { for (let k = 0; k < 3; k++) for (const a of [-2.25, -1.57, -0.89]) leaf(g, 85 + k * 171, 118, 100, a, INK); }); } },
  thorns: { label: 'เถาหนามพันแขน', price: 340, draw: (g) => { every(g, () => { for (const o of [0, 170, 340]) vine(g, Array.from({ length: 130 }, (_, i) => [o - 512 + i * 9, 10 + i * 7.6 + Math.sin(i * 0.5) * 9]), 15); for (const [x, y, r] of [[256, 250, 66], [290, 640, 62], [10, 130, 58], [20, 440, 62], [0, 760, 64], [256, 900, 52]]) { for (const a of [0.3, 2.6, 4.6]) leaf(g, x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.8, r, a); put(g, x, y, 1, 0, () => rose(g, r, DARK)); } }); } },
  bands: { label: 'แถบดำคู่', price: 120, draw: (g) => { band(g, 650, 74); band(g, 748, 14); band(g, 786, 40); band(g, 430, 40); every(g, () => { for (let k = 0; k < 16; k++) { const x = k * 32; fill(g, `M${x} 430l16 -34l16 34zM${x} 826l16 34l16 -34z`); line(g, `M${x} 470l16 22l16 -22`, 4); dot(g, x + 16, 736, 5); dot(g, x + 16, 775, 5); dot(g, x + 16, 884, 4); } }); } }
};
const neck = {
  rose: { label: 'กุหลาบข้างคอ', price: 200, draw: (g) => { for (const s of [-1, 1]) { const x = 256 + s * 118; for (const a of [-0.4, 0.9, 2.4, 3.6]) leaf(g, x + Math.cos(a) * 32, 64 + Math.sin(a) * 24, 46, a); put(g, x, 62, 0.86, 0, () => rose(g, 46, DARK)); } } },
  swallows: { label: 'นกนางแอ่นคู่', price: 180, draw: (g) => { for (const s of [-1, 1]) put(g, 256 + s * 112, 62, [s * 0.86, 0.86], 0, () => swallow(g)); } },
  thornband: { label: 'ปลอกหนาม', price: 150, draw: (g) => { for (const o of [0, 1]) vine(g, Array.from({ length: 70 }, (_, i) => [i * 7.5, 68 + Math.sin(i * 0.46 + o * Math.PI) * 11]), 6); } }
};

export const ZONES = { chest: 'หน้าอก', back: 'กลางหลัง', armL: 'แขนซ้าย', armR: 'แขนขวา', neck: 'คอ' };
export const DESIGNS = { chest, back, armL: arm, armR: arm, neck };
export const SIZE = { chest: [512, 512], back: [512, 512], armL: [1536, 1024], armR: [1536, 1024], neck: [512, 232] };
export function paintTattoo(g, zone, id) {
  const d = DESIGNS[zone][id]; if (!d) return;
  palette(id); g.save(); g.lineCap = g.lineJoin = 'round'; if (zone.startsWith('arm')) g.translate(512, 0); d.draw(g); g.restore(); palette();
}
// the board in the shop: some of them side by side on paper
export function paintBoard(g, w, h) {
  g.fillStyle = '#17181c'; g.fillRect(0, 0, w, h);
  [['chest', 'tigers'], ['back', 'wings'], ['chest', 'samurai'], ['chest', 'swords'], ['back', 'naga'], ['chest', 'gorilla']].forEach(([zone, id], i) => {
    const s = h / 2 - 16, x = 12 + (i % 3) * (w - 12) / 3, y = 10 + Math.floor(i / 3) * h / 2, W = (w - 12) / 3 - 12; g.save(); g.fillStyle = '#efe6d2'; g.fillRect(x, y, W, s); g.beginPath(); g.rect(x, y, W, s); g.clip();
    const k = Math.min(W, s) / 420; g.translate(x + W / 2 - 256 * k, y + s / 2 - (zone === 'back' ? 235 : 180) * k); g.scale(k, k); g.globalCompositeOperation = 'multiply'; paintTattoo(g, zone, id); g.restore();
  });
}
