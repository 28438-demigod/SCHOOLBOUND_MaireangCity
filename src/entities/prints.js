// Pictures printed on shirts, and patterned cloth: painted here for the sheet that everybody's
// clothes come from (body.js). All drawn for this game: no shop's or make's own artwork.
import { FONT } from '../world/textures.js';

export const PRINT_SHIRT = { farm: '#17181c', optic: '#18305f', che: '#b5161f' }; // the colour of the shirt each one is on

const star = (g, x, y, r, turn = 0) => { g.beginPath(); for (let k = 0; k < 10; k++) { const a = turn - Math.PI / 2 + k * Math.PI / 5, q = k % 2 ? r * 0.42 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fill(); };
const words = (g, text, x, y, size, fill, edge = null, w = 0, most = 236) => {
  g.font = `900 ${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  if (edge) { g.strokeStyle = edge; g.lineWidth = w; g.strokeText(text, x, y, most); }
  g.fillStyle = fill; g.fillText(text, x, y, most);
};
const shape = (g, color, d) => { g.fillStyle = color; g.fill(new Path2D(d)); };

// `g` is a square of 256
export function paintPrint(g, kind) {
  g.fillStyle = PRINT_SHIRT[kind]; g.fillRect(0, 0, 256, 256);
  g.fillStyle = 'rgba(0,0,0,.05)'; g.fillRect(0, 0, 256, 256); // (as dark as the woven cloth round it)
  if (kind === 'farm') { // a fighting cock before the rising sun, the name of the farm across it
    g.fillStyle = '#f6b81c'; g.beginPath(); g.arc(128, 96, 72, 0, 7); g.fill();
    g.fillStyle = '#e8641b'; g.beginPath(); g.arc(128, 96, 58, 0, 7); g.fill();
    shape(g, '#0d1f1c', 'M92 104C70 100 52 84 50 52 64 44 78 58 84 72 80 50 88 32 104 34 98 52 102 72 110 88z'); // tail
    shape(g, '#1d6b52', 'M88 100C74 92 64 78 62 62 74 66 86 80 94 92z');
    shape(g, '#a51418', 'M88 100c8 32 62 40 82 4 10-20 6-42 2-56l-18-6c-2 22-14 38-34 42-14 2-26 6-32 16z'); // body and neck
    shape(g, '#f2c230', 'M154 42c-2 20-10 34-26 41 12 8 32 6 42-8 4-10 4-20 2-28z');
    shape(g, '#0d1f1c', 'M100 100c6 20 40 24 54 2-14 4-36 2-54-2z');
    shape(g, '#e02a22', 'M150 40c-4-12 2-18 6-12 0-12 8-12 10-3 4-8 12-4 10 6 6 0 6 8 0 12z'); // comb
    shape(g, '#c9201c', 'M153 42c4-8 20-8 23 2l2 8c-4 8-20 8-24 2z'); shape(g, '#e02a22', 'M168 54c6 2 8 12 3 16-6-2-8-10-3-16z');
    shape(g, '#f6d568', 'M176 42l15 6-14 5z'); g.fillStyle = '#fff'; g.beginPath(); g.arc(169, 45, 3, 0, 7); g.fill(); g.fillStyle = '#000'; g.beginPath(); g.arc(169.6, 45, 1.5, 0, 7); g.fill();
    g.strokeStyle = '#f6d568'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(118, 126); g.lineTo(112, 156); g.moveTo(112, 156); g.lineTo(98, 160); g.moveTo(112, 156); g.lineTo(126, 160); g.moveTo(140, 126); g.lineTo(148, 154); g.moveTo(148, 154); g.lineTo(136, 160); g.moveTo(148, 154); g.lineTo(164, 157); g.stroke();
    words(g, 'อภิเชษฐ์ฟาร์ม', 128, 192, 42, '#ffd93a', '#a51418', 9, 212); words(g, '★ ไก่ชน ไก่ไข่ ★', 128, 233, 21, '#f4f4f0');
  } else if (kind === 'optic') { // a pair of spectacles over the name
    g.fillStyle = 'rgba(255,255,255,.14)'; for (const x of [80, 176]) { g.beginPath(); g.ellipse(x, 66, 38, 34, 0, 0, 7); g.fill(); }
    g.strokeStyle = '#ffcf2a'; g.lineWidth = 12; g.lineCap = 'round'; for (const x of [80, 176]) { g.beginPath(); g.ellipse(x, 66, 38, 34, 0, 0, 7); g.stroke(); }
    g.beginPath(); g.moveTo(116, 58); g.quadraticCurveTo(128, 46, 140, 58); g.moveTo(42, 58); g.lineTo(20, 48); g.moveTo(214, 58); g.lineTo(236, 48); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 6; for (const x of [66, 162]) { g.beginPath(); g.moveTo(x, 62); g.lineTo(x + 14, 46); g.stroke(); }
    words(g, 'KT Optic', 128, 150, 60, '#ffffff'); g.fillStyle = '#ffcf2a'; g.fillRect(20, 184, 216, 7); words(g, 'มองชัด ซิ่งชัด', 128, 217, 30, '#ffcf2a');
  } else if (kind === 'che') { // a stencil in black: long hair, a beret with a star, a beard, looking up and away
    const k = '#160a0b', r = PRINT_SHIRT.che;
    shape(g, k, 'M58 118C44 84 60 44 108 34 150 24 198 40 204 72 208 86 202 98 196 104 208 130 206 164 196 190L172 206 150 244 104 244 84 208C56 196 50 150 58 118z');
    shape(g, r, 'M88 122C104 106 150 100 178 108 184 132 182 160 172 180 160 196 146 206 132 206 114 204 98 188 92 168z'); // the face
    shape(g, k, 'M96 132c10-8 24-8 32-3l-1 5c-10-3-20-2-30 3zM142 129c10-5 22-5 30 1l-2 5c-8-4-18-4-27-1z'); // brows
    shape(g, k, 'M102 142c7-5 17-5 22 1-7 5-16 5-22-1zM146 142c6-5 15-5 20 0-5 5-14 5-20 0z');
    shape(g, k, 'M133 142l6 24-14 4c4 3 12 4 17 1z');
    shape(g, k, 'M110 182c8-8 20-10 25-6 6-4 18-1 25 5 6-2 10-8 13-14-1 22-12 42-38 46-26-2-40-22-44-46 4 8 11 14 19 15z'); shape(g, r, 'M118 186c10-5 26-5 35 0-10 5-26 5-35 0z');
    g.strokeStyle = r; g.lineWidth = 3; g.beginPath(); g.moveTo(64, 104); g.quadraticCurveTo(130, 82, 199, 99); g.stroke(); g.fillStyle = r; star(g, 134, 68, 17, 0.1); star(g, 28, 32, 9); star(g, 228, 216, 9);
  }
}

// ผ้าขาวม้า: checks of red, white and a little blue, woven through each other
export function paintKhaoma(g) {
  g.fillStyle = '#f1e9dc'; g.fillRect(0, 0, 256, 256);
  for (let k = 0; k < 16; k++) { g.fillStyle = k % 4 === 3 ? 'rgba(28,46,110,.62)' : 'rgba(186,22,30,.62)'; g.fillRect(k * 16, 0, 9, 256); g.fillRect(0, k * 16, 256, 9); }
  for (let k = 0; k < 64; k++) { g.fillStyle = 'rgba(0,0,0,.07)'; g.fillRect(0, k * 4, 256, 1.2); }
}
// the colours of reggae all the way down a trouser leg (the folds go over them)
export function paintBands(g) {
  const c = ['#1f8f3c', '#f6c81e', '#cf1f26']; for (let k = 0; k < 9; k++) { g.fillStyle = c[k % 3]; g.fillRect(0, 256 * k / 9, 256, 256 / 9 + 1); g.fillStyle = '#15130f'; g.fillRect(0, 256 * k / 9, 256, 3); }
}
// a tattoo all the way round an arm and a neck: curling flames and waves, shaded, with the skin showing
// between them. White is bare skin (the colour of the skin goes over it)
export function paintInk(g) {
  let seed = 58; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647, ink = '#26363f';
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 256, 256);
  const both = (draw) => { for (const dx of [-256, 0, 256]) { g.save(); g.translate(dx, 0); draw(); g.restore(); } }; // (round the arm without a seam)
  g.globalAlpha = 0.34; g.fillStyle = ink; // soft shading underneath
  for (let k = 0; k < 26; k++) { const x = R() * 256, y = R() * 256, r = 14 + R() * 22; both(() => { const s = g.createRadialGradient(x, y, 0, x, y, r); s.addColorStop(0, ink); s.addColorStop(1, 'rgba(38,54,63,0)'); g.fillStyle = s; g.fillRect(x - r, y - r, r * 2, r * 2); }); }
  g.globalAlpha = 0.88; g.lineCap = g.lineJoin = 'round';
  const curl = (x, y, r, a, s, color = ink) => both(() => { // a flame that rolls up into itself
    g.save(); g.translate(x, y); g.rotate(a); g.scale(s, 1); g.strokeStyle = g.fillStyle = color;
    g.beginPath(); g.moveTo(0, r * 1.5); g.bezierCurveTo(-r * 1.5, r * 0.7, -r * 1.2, -r * 1.1, r * 0.1, -r); g.bezierCurveTo(r * 1.1, -r * 0.9, r * 0.9, r * 0.5, 0, r * 0.35); g.bezierCurveTo(-r * 0.5, r * 0.2, -r * 0.3, -r * 0.45, r * 0.15, -r * 0.35);
    g.bezierCurveTo(-r * 0.75, -r * 0.8, -r * 1.0, r * 0.4, 0, r * 1.5); g.fill(); g.lineWidth = 2.6; g.stroke();
    g.beginPath(); g.moveTo(r * 0.5, -r * 1.0); g.quadraticCurveTo(r * 1.2, -r * 1.7, r * 0.8, -r * 2.2); g.quadraticCurveTo(r * 0.5, -r * 1.5, -r * 0.1, -r * 1.1); g.fill(); g.restore();
  });
  for (let j = 0; j < 6; j++) for (let i = 0; i < 5; i++) curl((i + (j % 2) * 0.5) * 51.2 + (R() - 0.5) * 10, j * 44 + 18 + (R() - 0.5) * 8, 13 + R() * 5, (R() - 0.5) * 1.3 + (j % 2) * 2.6, R() < 0.5 ? 1 : -1, R() < 0.16 ? '#8f2a26' : ink);
  g.strokeStyle = ink; // bands round the arm: at the wrist, the elbow and the top
  for (const y of [8, 120, 250]) { g.lineWidth = 7; g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); for (let k = 0; k < 16; k++) { g.beginPath(); g.moveTo(k * 16 + 2, y + 4); g.lineTo(k * 16 + 8, y + 13); g.lineTo(k * 16 + 14, y + 4); g.fillStyle = ink; g.fill(); } }
  g.globalAlpha = 1;
}
