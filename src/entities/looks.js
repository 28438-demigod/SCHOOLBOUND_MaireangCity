// Who looks like what. The pupils of a class must be told apart from a few steps away,
// so each gets a haircut, a figure and things of their own, dealt from decks of
// different lengths: neighbours differ, and the same whole does not come round again.
import { clamp, rng } from '../core/util.js';

const G_HAIR = ['bob', 'long', 'pony', 'braids', 'ear', 'wavy', 'low', 'twin', 'half', 'pony', 'bob'], FRINGE = ['see', 'part', 'full', 'side', 'see', 'part', 'full'];
const B_HAIR = ['short', 'comma', 'crew', 'bangs', 'middle', 'spiky', 'side', 'short', 'bowl', 'curly', 'crew', 'bangs', 'middle'];
// [build, belly]: thin, middling, chubby, fat; slighter than grown-ups, boys and girls alike
const FIGURE = [[0.94, 0], [0.88, 0], [1.08, 0.35], [0.83, 0], [0.98, 0], [1.2, 0.85], [0.91, 0], [0.86, 0], [1.03, 0.2]];
const HOOD = ['#2f3a56', '#8a2f3c', '#6b7280', '#2f6b5a', '#d9a62e', '#7a5fae', '#33343a', '#4f86b8', '#c97f8e'], KNIT = ['#e2cfa8', '#c98a94', '#3a4a6b', '#7d8f6a', '#8a6a4a', '#a9a2c4', '#5a5a66'];
const BOBBLE = ['#e0405a', '#3f8fd8', '#f2c21c', '#20242c', '#ff8fb0', '#5ab88a', '#20242c'];
const BRIGHT = ['#f4f4f4', '#ff6f9c', '#f2c21c', '#e0405a', '#5fc3f0', '#ff6f9c', '#b58af0'];
const pick = (list, k) => list[k % list.length];

let girls = 0, boys = 0;
export const dealAgain = () => { girls = boys = 0; };
// what is left of `look`: whether a boy or a girl, about how tall, and the odd pair of glasses
export function pupilLook(look, junior) {
  const f = look.female, i = f ? girls++ : boys++, R = rng(i * 977 + (f ? 31 : 5)), [build, belly] = pick(FIGURE, i * 2 + (f ? 0 : 1));
  const mid = f ? 1.575 : 1.68, height = clamp(mid + (look.height - (f ? 1.58 : 1.665)) * 1.25 - (junior ? 0.035 : 0), f ? 1.46 : 1.5, f ? 1.7 : 1.84);
  const o = { ...look, look: i, height, build: build + (R() - 0.5) * 0.04, belly, shoulders: (f ? 0.965 : 1) + (R() - 0.5) * (f ? 0.06 : 0.09) };
  o.hairStyle = pick(f ? G_HAIR : B_HAIR, i);
  if (f) {
    o.headScale = 1.045;
    o.fringe = pick(FRINGE, i); o.band = pick(BOBBLE, i * 3);
    o.bow = ['long', 'pony', 'half', 'bob'].includes(o.hairStyle) && i % 4 === 1 ? pick(['#1338a8', '#20242c', '#f4f4f4'], i) : null;
    // short hair, or tied behind the head: something bright on it, to be seen from across the yard
    if (['ear', 'bob'].includes(o.hairStyle)) { if (i % 2) o.bow = pick(BRIGHT, i); else { o.hairband = pick(BRIGHT, i); o.bow = null; } } else if (['low', 'pony'].includes(o.hairStyle) && !o.bow) o.hairband = pick(BRIGHT, i + 2);
    if (!o.bow && !o.hairband && i % 3 === 0) { o.clip = pick(['#ff7aa0', '#f2c21c', '#7ac8e8', '#f4f4f4'], i); o.clipSide = i % 2 ? 1 : -1; }
  }
  if (o.glasses || i % 9 === 4) { o.glasses = i % 2 ? 'round' : true; o.frame = pick(['#15161a', '#b8893a', '#7a3040', '#5b6470'], i); }
  if (i % 3 === 1) o.watch = pick(['#20242c', '#e8e8e8', '#c98a94', '#2f6b9a'], i);
  return o;
}
// a quarter of them wear something of their own over it, whatever the day (not over the scouts' uniform)
export function pupilOver(look) {
  const i = look.look; if (i % 4 !== 2) return undefined;
  const knit = look.female ? i % 8 === 2 : i % 16 === 2, c = knit ? pick(KNIT, i >> 2) : pick(HOOD, i >> 2);
  return { shirt: c, shirtStyle: 'long', [knit ? 'cardi' : 'hoodie']: c, crest: false, emb: c, collar: '#f4f5f2' };
}
// grown women outside the staff: some fuller, some slighter, the waist not following the chest
const WOMEN = [{ bust: 1.25, waist: 0.9, hips: 1.04 }, { bust: 0.9, waist: 0.93 }, { bust: 1.1, waist: 0.97, hips: 1.03 }, { bust: 1.3, waist: 0.93, hips: 1.05 }];
export const womanFigure = (look) => WOMEN[Math.round(look.height * 1000) % WOMEN.length];
