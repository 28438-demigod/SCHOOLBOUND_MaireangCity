// Puts the shapes of roblox/build/models (models.mjs) on Roblox (Open Cloud, the key's network secret adds itself) and writes their
// numbers to roblox/models.json. Only those that are not there yet go up; it can be stopped and begun again at any time.
//   CREATOR=<number of the account> node roblox/tools/models_up.mjs [how many at most]
import { readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { execFile } from 'node:child_process';
const dir = new URL('..', import.meta.url).pathname, from = dir + 'build/models/', list = dir + 'models.json', who = process.env.CREATOR; if (!who) { console.log('CREATOR?'); process.exit(1); }
const ids = existsSync(list) ? JSON.parse(readFileSync(list, 'utf8')) : {}, all = readdirSync(from).filter((f) => f.endsWith('.mesh')).map((f) => f.slice(0, -5)), todo = all.filter((h) => !ids[h]).slice(0, +process.argv[2] || 1e9), t0 = Date.now();
console.log('shapes', all.length, 'to go up', todo.length);
const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
const curl = (...a) => new Promise((ok) => execFile('curl', ['-sS', '-m', '60', '-w', '\n%{http_code}', ...a], { maxBuffer: 1e7 }, (e, out) => { const i = (out || '').lastIndexOf('\n'); let d = null; try { d = JSON.parse(out.slice(0, i)); } catch { /* not JSON */ } ok([+(out || '').slice(i + 1) || 0, d, e]); }));
let pause = 0, done = 0, bad = 0, next = 0; const save = () => writeFileSync(list, JSON.stringify(Object.fromEntries(Object.entries(ids).sort(([a], [b]) => (a < b ? -1 : 1))), null, 0).replace(/,/g, ',\n'));
const ask = async (...a) => { for (let n = 0; n < 12; n++) { const d = pause - Date.now(); if (d > 0) await wait(d); const r = await curl(...a); if (r[0] !== 429 && r[0] < 500 && r[0]) return r; if (r[0] === 429) { pause = Date.now() + 6000; console.log('too quick', done); } await wait(1500 * (n + 1)); } return [0, null]; };
async function one(h) {
  const [code, d] = await ask('-X', 'POST', 'https://apis.roblox.com/assets/v1/assets', '--form-string', 'request=' + JSON.stringify({ assetType: 'Mesh', displayName: 'map ' + h.slice(0, 8), description: 'made for the game', creationContext: { creator: { userId: who } } }), '-F', `fileContent=@${from}${h}.mesh;type=model/x-file-mesh-data`);
  if (!d || !(d.operationId || d.response)) { bad++; console.log(h, code, JSON.stringify(d).slice(0, 200)); return; }
  for (let n = 0, r = d.response; n < 25; n++) { if (r && r.assetId) { const s = (r.moderationResult || {}).moderationState; if (s && !/approved/i.test(s)) console.log(h, r.assetId, s); if (!/reject/i.test(s || '')) ids[h] = r.assetId; else bad++; done++; if (done % 25 === 0) { save(); console.log(done, 'of', todo.length, Math.round((Date.now() - t0) / 1000) + ' s', 'bad', bad); } return; } await wait(1000 + n * 400); const q = (await ask('https://apis.roblox.com/assets/v1/operations/' + d.operationId))[1]; if (q && q.done && !q.response) { bad++; console.log(h, JSON.stringify(q).slice(0, 200)); return; } r = q && q.response; }
  bad++; console.log(h, 'no answer');
}
await Promise.all(Array.from({ length: +process.env.J || 6 }, async () => { while (next < todo.length) await one(todo[next++]); })); save();
console.log('up', done, 'bad', bad, 'missing', all.filter((h) => !ids[h]).length, Math.round((Date.now() - t0) / 1000) + ' s');
