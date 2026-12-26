// The villagers on the road meet a vehicle that stands in it (user: they used to ride straight through):
// they slow down and go round it, over the other half if nobody comes along there; where there is no room
// they stop and sound the horn, and in the end turn back. Everything is measured along the road:
// `s` metres of it, `lat` metres to the left of its middle as one rides.
import { G } from '../core/game.js';
import { clamp } from '../core/util.js';
import { roadNearest } from '../world/campus.js';

const LEFT = 4.6, RIGHT = 3.7; // how far from the middle a wheel may go: on to the verge, and over there
const WORDS = ['ใครมาจอดขวางถนนนิ!', 'เฮ้ย! ถอยรถไปทีต้า!', 'จอดพันนี้ใครอิผ่านได้!'];

// where it stands on the road: s, lat (seen by whoever rides towards more s), and half its size along and across
function spot(o) {
  const q = o.onRoad;
  if (q && Math.abs(q.x - o.pos.x) < 0.04 && Math.abs(q.z - o.pos.z) < 0.04 && Math.abs(q.h - o.heading) < 0.02) return q;
  const r = roadNearest(o.pos.x, o.pos.z), a = o.heading - Math.atan2(r.tx, r.tz), c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a)), half = o.spec.half + (o.tip && !o.spec.car ? 0.35 : 0);
  return (o.onRoad = { x: o.pos.x, z: o.pos.z, h: o.heading, s: r.s, lat: (o.pos.x - r.x) * r.tz - (o.pos.z - r.z) * r.tx, along: c * o.spec.nose + s * half, across: s * o.spec.nose + c * half });
}
// in the way for good, not just slowing down
const stands = (o) => !o.tum && o.restT > (o.ai || o.route ? 4 : o.driver ? 1 : 0.2);

// What the one at the handlebars does about it. Returns { want: no faster than that, lat: where to ride,
// slope: metres to the side for each metre ahead, skip: the vehicles it has dealt with }
export function look(all, v, dt) {
  const ai = v.ai, dir = ai.dir, S = v.spec, now = ai.lane + (ai.off || 0), far = 13 + v.speed * 1.6, l = [];
  const out = { want: Infinity, lat: ai.lane, slope: 0.3, skip: null };
  for (const o of all.list) {
    if (o === v || Math.abs(o.pos.x - v.pos.x) > 40 || Math.abs(o.pos.z - v.pos.z) > 40 || Math.abs(o.pos.y - v.pos.y) > 2 || !stands(o)) continue;
    const q = spot(o), lat = q.lat * dir, d = (q.s - ai.s) * dir;
    if (Math.abs(lat) - q.across > 5.5) continue;
    const gap = d - q.along - S.nose;
    if (gap < far && d + q.along + S.nose > 0) l.push({ o, gap, end: d + q.along, lo: lat - q.across, hi: lat + q.across });
  }
  ai.block = null;
  if (!l.length) { ai.heldT = 0; ai.back = false; return out; }
  out.skip = l.map((b) => b.o);
  const w = S.half + (S.car ? 0.3 : 0.34), free = (x) => l.every((b) => x + w <= b.lo + 1e-6 || x - w >= b.hi - 1e-6);
  let best = null, cost = Infinity;
  for (const x of [ai.lane, ...l.flatMap((b) => [b.lo - w, b.hi + w])]) {
    if (x + S.half > LEFT || x - S.half < -RIGHT || !free(x)) continue;
    const c = Math.abs(x - ai.lane) + (x - S.half < 0.1 ? 1.2 : 0) - (ai.round != null && Math.abs(x - ai.round) < 0.3 ? 0.8 : 0);
    if (c < cost) { cost = c; best = x; }
  }
  // the nearest one that it would run into where it is now
  const t = S.half + 0.1;
  let gap = Infinity, end = 0;
  for (const b of l) { end = Math.max(end, b.end); if (now + t > b.lo && now - t < b.hi) { if (b.gap < gap) { gap = b.gap; ai.block = b.o; } } }
  // over the other half: only when nobody comes along it
  let wait = false;
  if (best != null && best - S.half < 0.1 && now - S.half > 0.1) for (const o of all.list) {
    if (o === v || o.restT > 2.5 || !(o.ai || o.driver || o.route) || Math.abs(o.pos.x - v.pos.x) > 70 || Math.abs(o.pos.z - v.pos.z) > 70) continue;
    const q = spot(o), d = (q.s - ai.s) * dir, on = o.ai ? o.ai.dir * dir < 0 : Math.abs(o.speed) > 1 && q.lat * dir < 0.5;
    if (on && Math.abs(q.lat) < 5 && d > -2 && d < end + 14 + Math.abs(o.speed) * 3.2) { wait = true; break; }
  }
  ai.round = best == null || wait ? null : best;
  if (ai.round != null) out.lat = best;
  const D = Math.abs(out.lat - now), stuck = gap < Infinity;
  if (stuck) {
    out.want = Math.max(0, (gap - (ai.round == null ? 1.3 : 0.5)) * 1.1);
    if (ai.round != null) {
      if (gap > D / 0.3 + 4) out.lat = now > ai.lane - 0.3 && now < ai.lane + 0.3 ? ai.lane : now; // (not yet)
      else { out.slope = clamp(D / Math.max(0.4, gap - 0.4), 0.3, 1.1); out.want = Math.min(out.want, 2 + gap * 0.5); }
      // too near to get round it: back a little
      if (!ai.back && gap < Math.min(2, D * 0.6) && Math.abs(v.speed) < 0.6) ai.back = true;
      if (ai.back && (gap > D / 0.75 + 1 || behind(all, v))) ai.back = false;
      if (ai.back) { out.want = -1.6; out.slope = 0.3; }
    } else ai.back = false;
  } else { ai.back = false; if (D < 0.6 || out.lat !== ai.lane) out.want = S.car ? 5 : 6.5; } // (past it with care)
  ai.heldT = stuck && !ai.back && v.speed < 0.4 ? (ai.heldT || 0) + dt : Math.max(0, (ai.heldT || 0) - dt * 2);
  if (ai.heldT > 2 && !(all.jamT > G.time) && ai.block && v.pos.distanceTo(G.player.pos) < 22 && !(v.rider && v.rider.present)) { all.jamT = G.time + 14; G.hud.subtitle(v === all.van ? 'น้ากบรถตู้' : v === all.toonBike ? 'ตูน 6/3' : 'ชาวบ้าน', WORDS[Math.floor(Math.random() * WORDS.length)], 2.4); }
  if (inside(all, v) > 0.3) { out.want = 2; ai.back = false; } // (right in one: off and away)
  else if (ai.heldT > (ai.most || (ai.most = 9 + Math.random() * 7)) && (!behind(all, v, 0.6) || ai.heldT > 25)) turn(v);
  else if (ai.heldT > 18 && v.round && v.pos.distanceTo(G.player.pos) > 90) { ai.heldT = 0; ai.gone = true; } // (a jam nobody sees: somewhere else on the road)
  return out;
}
// somebody right behind it
function behind(all, v, m = 1.4) {
  const [fx, fz] = v.forward();
  return all.list.some((o) => { if (o === v) return false; const x = o.pos.x - v.pos.x, z = o.pos.z - v.pos.z, d = -(x * fx + z * fz); return d > 0 && d < v.spec.nose + o.spec.nose + m && Math.abs(x * fz - z * fx) < v.spec.half + o.spec.half + 0.3; }) ||
    G.npcs.list.some((n) => { if (!n.present) return false; const x = n.pos.x - v.pos.x, z = n.pos.z - v.pos.z, d = -(x * fx + z * fz); return d > 0 && d < v.spec.nose + 0.9 && Math.abs(x * fz - z * fx) < v.spec.half + 0.4; });
}
// back the way it came
function turn(v) {
  const ai = v.ai;
  ai.off = -(ai.lane + (ai.off || 0)) - ai.lane; ai.dir *= -1; ai.turnT = 3; ai.heldT = 0; ai.most = 0; ai.round = null; ai.back = false;
}
// how deep it is in another vehicle, at most (circles, as in Vehicles.bump)
export function inside(all, v) {
  let m = 0;
  for (const o of all.list) {
    if (o === v || Math.abs(o.pos.x - v.pos.x) > 6 || Math.abs(o.pos.z - v.pos.z) > 6 || Math.abs(o.pos.y - v.pos.y) > 1.5) continue;
    for (const [a, b] of all.circles(v)) for (const [c, d] of all.circles(o)) m = Math.max(m, v.spec.r + o.spec.r - Math.hypot(a - c, b - d));
  }
  return m;
}
// The way out of one that it is in all the same (put down on top of it): { s, off } metres a second, or null
export function apart(all, v, dir, tx, tz) {
  let m = 0.05, x = 0, z = 0;
  for (const o of all.list) {
    if (o === v || Math.abs(o.pos.x - v.pos.x) > 6 || Math.abs(o.pos.z - v.pos.z) > 6 || Math.abs(o.pos.y - v.pos.y) > 1.5) continue;
    for (const [a, b] of all.circles(v)) for (const [c, d] of all.circles(o)) { const l = Math.hypot(a - c, b - d), k = v.spec.r + o.spec.r - l; if (k > m) { m = k; x = l ? (a - c) / l : 1; z = l ? (b - d) / l : 0; } }
  }
  return x || z ? { s: (x * tx + z * tz) * 1.5, off: (x * tz - z * tx) * dir * 1.5 } : null;
}
