// Build script: bundles the game into dist/ as plain files that work
// from any static host (GitHub Pages) or straight from the file system.
import * as esbuild from 'esbuild';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const watch = process.argv.includes('--watch');
const serve = process.argv.includes('--serve');
const debug = process.argv.includes('--debug');

mkdirSync('dist', { recursive: true });

// The 150-odd recordings travel in a few packs (one after the other in one file): fewer trips, so they are there
// sooner and none is left behind on a poor connection. src/core/packs.json says how many bytes each one takes.
function packSounds() {
  const BANK = JSON.parse(readFileSync('src/core/sounds.json', 'utf8')), PACK = 640e3, packs = [];
  let now = null, parts = [];
  const put = (f, data) => { if (!existsSync(f) || !readFileSync(f).equals(data)) writeFileSync(f, data); };
  const shut = () => { if (now) { packs.push(now); put(`assets/sounds/pack${packs.length}.mp3`, Buffer.concat(parts)); } now = null; };
  for (const [name, b] of Object.entries(BANK)) for (let i = 1; i <= b.n; i++) {
    const d = readFileSync(`assets/sounds/${name}${b.n > 1 ? i : ''}.mp3`);
    if (now && now.size + d.length > PACK) shut();
    if (!now) { now = { size: 0, has: [] }; parts = []; }
    now.size += d.length; now.has.push([name, d.length]); parts.push(d);
  }
  shut();
  put('src/core/packs.json', Buffer.from(JSON.stringify(packs) + '\n'));
}
packSounds();

function copyStatic() {
  // index.html at the root plays the built game too: GitHub Pages serves the repository from there.
  // The number after each file changes with what is in it, so that a refresh never plays an old copy.
  const of = (f) => createHash('sha256').update(readFileSync(f)).digest('hex').slice(0, 8);
  const page = readFileSync('index.html', 'utf8')
    .replace(/href="style\.css[^"]*"/, `href="style.css?v=${of('style.css')}"`)
    .replace(/src="dist\/game\.js[^"]*"/, `src="dist/game.js?v=${of('dist/game.js')}"`);
  if (!watch && !serve && !debug) writeFileSync('index.html', page);
  const html = page.replace(/style\.css\?v=\w+/, 'style.css').replace(/dist\/game\.js\?v=\w+/, 'game.js');
  writeFileSync('dist/index.html', html);
  cpSync('style.css', 'dist/style.css');
  rmSync('dist/assets', { recursive: true, force: true }); // (what is no longer in assets/ goes)
  cpSync('assets', 'dist/assets', { recursive: true });
}

const options = {
  entryPoints: ['src/main.js'],
  bundle: true,
  format: 'iife',
  minify: !watch && !serve && !debug,
  sourcemap: watch || serve || debug ? 'inline' : false,
  target: ['es2020'],
  outfile: 'dist/game.js',
  legalComments: 'none',
  logLevel: 'info',
  plugins: [{
    name: 'static-copy',
    setup(build) { build.onEnd(() => copyStatic()); }
  }]
};

if (watch || serve) {
  const ctx = await esbuild.context(options);
  await ctx.watch();
  if (serve) {
    const { port } = await ctx.serve({ servedir: 'dist', port: 8080, host: '0.0.0.0' });
    console.log(`Serving on http://localhost:${port}`);
  }
} else {
  await esbuild.build(options);
}
