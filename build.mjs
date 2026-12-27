// Build script: bundles the game into dist/ as plain files that work
// from any static host (GitHub Pages) or straight from the file system.
import * as esbuild from 'esbuild';
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const watch = process.argv.includes('--watch');
const serve = process.argv.includes('--serve');
const debug = process.argv.includes('--debug');

mkdirSync('dist', { recursive: true });

function copyStatic() {
  // (index.html at the root plays the built game too: GitHub Pages serves the repository from there)
  const html = readFileSync('index.html', 'utf8')
    .replace('<script src="dist/game.js"></script>', '<script src="game.js"></script>');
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
