// All recordings of the web game one after the other in ONE file, so that one upload is enough to have them on Roblox:
// roblox/sounds/Schoolbound_sounds.ogg (and the same as .mp3). Where each of them lies in it: roblox/lib/sheet.luau.
// node roblox/tools/sounds.mjs   (needs ffmpeg; only when a recording has changed)
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';

const root = new URL('../..', import.meta.url).pathname, out = root + 'roblox/sounds/';
const RATE = 44100, GAP = 0.4, PAD = 0.12; // (PAD: how far a loop goes on past both of its ends, as in src/core/audio.js)
const bank = JSON.parse(readFileSync(root + 'src/core/sounds.json', 'utf8'));
const decode = (f) => { const b = execFileSync('ffmpeg', ['-v', 'error', '-i', f, '-f', 'f32le', '-ac', '1', '-ar', String(RATE), '-'], { maxBuffer: 1 << 28 }); return new Float32Array(b.buffer, b.byteOffset, b.byteLength >> 2); };
const parts = [new Float32Array(RATE / 2)], at = {}; let n = RATE / 2;
const put = (a) => { parts.push(a); n += a.length; };
// (what came with a later version stands at the end: a file that was uploaded with an earlier one still fits)
const LATER = [/^crystal_/, /^(civic|car_(lo|mid|hi)|old|turbo|hammer|kapo|scoot|pipe)_?|^(boom|backfire|blowoff|road)/], late = ([k]) => LATER.findIndex((r) => r.test(k)) + 1;
for (const [name, b] of Object.entries(bank).sort((a, b) => late(a) - late(b))) for (let i = 1; i <= b.n; i++) {
  const key = b.n > 1 ? name + i : name; let d = decode(`${root}assets/sounds/${key}.mp3`), len;
  if (b.loop) { at[key] = [n / RATE + PAD, b.loop, 1]; } else {
    let p = 0, q = d.length; while (p < q && Math.abs(d[p]) < 0.008) p++; while (q > p && Math.abs(d[q - 1]) < 0.002) q--;
    p = Math.max(0, p - Math.round(0.003 * RATE)); d = d.slice(p, Math.min(d.length, q + Math.round(0.02 * RATE))); len = d.length / RATE; at[key] = [n / RATE, len];
  }
  let top = 0; for (const v of d) top = Math.max(top, Math.abs(v)); if (top > 0.9) { d = d.map((v) => v * 0.9 / top); at[key][3] = top / 0.9; } // (nothing may be cut off at the top; the game turns it up again)
  put(d); put(new Float32Array(Math.round(GAP * RATE)));
}
const all = new Float32Array(n); let o = 0; for (const p of parts) { all.set(p, o); o += p.length; }
mkdirSync(out, { recursive: true });
const raw = out + 'all.f32'; writeFileSync(raw, Buffer.from(all.buffer));
const from = ['-v', 'error', '-y', '-f', 'f32le', '-ar', String(RATE), '-ac', '1', '-i', raw, '-map_metadata', '-1', '-fflags', '+bitexact', '-flags:a', '+bitexact'];
execFileSync('ffmpeg', [...from, '-c:a', 'libvorbis', '-q:a', '3', out + 'Schoolbound_sounds.ogg']);
execFileSync('ffmpeg', [...from, '-c:a', 'libmp3lame', '-b:a', '80k', out + 'Schoolbound_sounds.mp3']);
rmSync(raw);
const f = (v) => String(+v.toFixed(3));
writeFileSync(root + 'roblox/lib/sheet.luau', `-- Written by tools/sounds.mjs: where each recording lies in roblox/sounds/Schoolbound_sounds.ogg: { from, how long, goes round, how much louder }
return function(R, M)
M["lib/sheet"].at = {
${Object.entries(at).map(([k, v]) => `  ${k} = { ${f(v[0])}, ${f(v[1])}${v[3] ? `, ${!!v[2]}, ${f(v[3])}` : v[2] ? ', true' : ''} }`).join(',\n')}
}
end
`);
console.log(Object.keys(at).length, 'recordings', (n / RATE).toFixed(1), 's');
