// The Thai words the game uses -> roblox/game/words.luau, so that gui.luau can break a line between two of them
// (a browser knows Thai words by itself, Roblox does not).
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
const root = new URL('../..', import.meta.url).pathname;
const seg = new Intl.Segmenter('th', { granularity: 'word' });
export function writeWords() {
  const all = new Set();
  const walk = (d) => { for (const e of readdirSync(d, { withFileTypes: true })) { if (e.isDirectory()) walk(d + e.name + '/'); else if (/\.(js|json)$/.test(e.name)) for (const m of readFileSync(d + e.name, 'utf8').matchAll(/[\u0e01-\u0e5b]+/g)) for (const s of seg.segment(m[0])) if ([...s.segment].length > 1) all.add(s.segment); } };
  walk(root + 'src/');
  const l = [...all].sort(); writeFileSync(root + 'roblox/game/words.luau', `return "${l.join(' ')}"\n`); return l;
}
if (process.argv[1].endsWith('words.mjs')) { const l = writeWords(); console.log('words', l.length, 'longest', Math.max(...l.map((w) => w.length))); }
