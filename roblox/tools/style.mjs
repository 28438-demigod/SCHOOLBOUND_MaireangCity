// style.css -> roblox/game/style.luau: the rules as a list for lib/gui.luau (which knows only what the game uses).
import { readFileSync, writeFileSync } from 'node:fs';
const root = new URL('../..', import.meta.url).pathname;
const SKIP = /^(-webkit-(tap|touch|overflow|user)|user-select|touch-action|overscroll|cursor|filter|-webkit-overflow)/;
export function readStyle(css) {
  css = css.replace(/\/\*[\s\S]*?\*\//g, ''); const rules = [], frames = {}; let i = 0;
  const decls = (t) => { const o = {}; for (const d of t.split(';')) { const k = d.indexOf(':'); if (k < 0) continue; const n = d.slice(0, k).trim(), v = d.slice(k + 1).trim(); if (n && !SKIP.test(n)) o[n] = v.replace(/\s+/g, ' '); } return o; };
  const block = (from) => { let d = 1, j = from; while (d) { const c = css[j++]; if (c === '{') d++; else if (c === '}') d--; } return j; };
  const list = (end, media) => {
    while (i < end) {
      const a = css.indexOf('{', i); if (a < 0 || a >= end) break; const head = css.slice(i, a).trim(), b = block(a + 1), body = css.slice(a + 1, b - 1);
      if (head.startsWith('@media')) { const m = {}; const h = head.match(/max-height:\s*(\d+)px/), w = head.match(/max-width:\s*(\d+)px/); if (h) m.h = +h[1]; if (w) m.w = +w[1]; const save = i; if (h || w) { i = a + 1; list(b - 1, m); } void save; }
      else if (head.startsWith('@keyframes')) { const n = head.split(/\s+/)[1], l = []; for (const q of body.matchAll(/([^{}]+)\{([^{}]*)\}/g)) for (const s of q[1].split(',')) { const t = s.trim(); l.push([t === 'from' ? 0 : t === 'to' ? 1 : parseFloat(t) / 100, decls(q[2])]); } frames[n] = l.sort((x, y) => x[0] - y[0]); }
      else if (!/^(html|@)/.test(head) && !/::-webkit|#view|#app|#rotate|:root/.test(head)) { const d = decls(body); if (Object.keys(d).length) rules.push(media ? [head.replace(/\s+/g, ' '), d, media] : [head.replace(/\s+/g, ' '), d]); }
      else if (head === ':root') rules.push(['#ui', decls(body)]);
      i = b;
    }
  };
  list(css.length, null); return { rules, frames };
}
export function writeStyle() { const s = readStyle(readFileSync(root + 'style.css', 'utf8')); s.rules.unshift(['#ui', { color: '#fff', 'font-size': '16px', 'line-height': '1.35', 'font-family': 'var(--font)' }]); const t = JSON.stringify(s); if (t.includes(']=]')) throw new Error('style'); writeFileSync(root + 'roblox/game/style.luau', `return [=[${t}]=]\n`); return s; }
if (process.argv[1].endsWith('style.mjs')) { const s = writeStyle(); console.log('rules', s.rules.length, 'animations', Object.keys(s.frames).join(' ')); }
