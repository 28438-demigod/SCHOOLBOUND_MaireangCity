// Makes the Roblox version from the web game: node roblox/tools/build.mjs
//   1. src/*.js -> roblox/game/*.luau   2. style.css, the Thai words and the logo -> roblox/game   3. the school -> roblox/world
//   4. all of it -> roblox/Schoolbound.rbxlx, the place file Roblox takes.
// `--code` leaves out step 3 (which needs a browser and takes a minute).
import { transpile } from './transpile.mjs';
import { writeStyle } from './style.mjs';
import { writeWords } from './words.mjs';
import { writeLogo } from './logo.mjs';
import { writePlace } from './place.mjs';

const root = new URL('../..', import.meta.url).pathname, t0 = Date.now();
const { files } = transpile({ src: root + 'src', out: root + 'roblox/game' }); console.log('scripts', files.length);
writeStyle(); writeWords(); writeLogo();
if (!process.argv.includes('--code')) { const { exportWorld } = await import('./export.mjs'), { writeData } = await import('./world.mjs'); writeData(await exportWorld(), root + 'roblox/world'); console.log('the school is made'); const { writeModels } = await import('./models.mjs'); console.log('shapes', writeModels()); }
console.log('place', writePlace(), 'ms', Date.now() - t0);
