// What the villagers who ride past on the road look like: no two quite the same.
import { SKIN } from './humanoid.js';

// some women fuller, some slighter, the waist not following the chest
const WOMEN = [{ bust: 1.25, waist: 0.9, hips: 1.04 }, { bust: 0.9, waist: 0.93 }, { bust: 1.1, waist: 0.97, hips: 1.03 }, { bust: 1.3, waist: 0.93, hips: 1.05 }];

export function villagerLook(R) {
  const female = R() < 0.5;
  const o = {
    female, adult: true, skin: R.pick([SKIN.light, SKIN.tan, SKIN.tan, SKIN.brown, SKIN.brown, SKIN.dark]), hair: R.pick(['#111', '#1a1410', '#20160f', '#2a1d12']), build: R.range(0.92, 1.1),
    height: R.range(1.55, 1.75), hairStyle: female ? 'bob' : 'short', shirt: R.pick(['#c0392b', '#2980b9', '#27ae60', '#7f8c8d', '#d35400']), shirtStyle: 'tee', pants: R.pick(['#333', '#4a3b2a', '#2c3e50']), pantsStyle: 'long', emb: '#fff', cap: R.chance(0.3) ? '#c0392b' : null
  };
  return female ? { ...o, ...WOMEN[Math.round(o.height * 1000) % WOMEN.length] } : o;
}
