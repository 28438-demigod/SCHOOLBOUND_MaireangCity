// Sound. The effects are recordings (assets/sounds; CREDITS.txt there says where each one is from),
// cut and levelled so that they are all equally loud at volume 1. One that has not come in yet, or
// cannot be loaded, is synthesised instead; the music, the anthem and the band always are.
import { G } from './game.js';
import { clamp, lerp, rng } from './util.js';
import BANK from './sounds.json';
import PACKS from './packs.json';

// A loop goes on for this long past both of its ends in the file: whatever silence an mp3 coder puts
// in front, the part between PAD and PAD + loop is one whole round.
const PAD = 0.12;
const MOST = 26; // one-shots sounding at the same time

// Engines: the loops from idling to full revs with the pitch each was recorded at (sounds.json), the
// pitch of the engine when idling and at the top, and how fast each gear goes (1 = top speed).
// shut: another loop, heard instead while the throttle is shut; wait: how long starting it takes.
// Every make sounds like itself (user): loops of its own, or eq: [kind of filter, pitch, narrowness, dB] laid over
// them; cvt: a belt instead of gears, the revs jump up to there and the speed follows; pops, valve: how loud the
// petrol cracks in the pipe when the throttle shuts, and the turbo's valve blows off.
const VOICES = {
  bike: { two: true, loops: ['bike_idle', 'bike_lo', 'bike_mid', 'bike_hi'], idle: 16, top: 78, gears: [0.24, 0.45, 0.72, 1.1], vol: 0.42, start: 'bike_start' },
  tuned: { two: true, loops: ['bike_idle', 'bike_lo', 'bike_mid', 'bike_top'], idle: 18, top: 96, gears: [0.22, 0.42, 0.68, 1.1], vol: 0.58, start: 'bike_start' },
  // ไข่โอ้ต's Crystal (user): a two-stroke fires at every turn, so it howls an octave above the others; the
  // throttle shut, it gargles. Kicked over, it is given a handful before it settles down
  crystal: { two: true, loops: ['crystal_idle', 'crystal_lo', 'crystal_mid', 'crystal_hi'], shut: 'crystal_off', idle: 23, top: 142, gears: [0.26, 0.47, 0.72, 1.1], vol: 0.6, start: 'crystal_start', wait: 1.55 },
  // the two scooters: one deep and even, the other lighter and brighter
  filano: { two: true, loops: ['scoot_idle', 'scoot_run'], idle: 14, top: 56, cvt: 0.55, vol: 0.4, start: 'bike_start', eq: [['lowpass', 1500, 0.6], ['peaking', 230, 1.2, 4]] },
  giorno: { two: true, loops: ['scoot_idle', 'scoot_run'], idle: 17, top: 72, cvt: 0.62, vol: 0.38, start: 'bike_start', startRate: 1.12, eq: [['highpass', 130, 0.7], ['peaking', 900, 1.1, 7]] },
  // The cars (user: they sounded small): deep loops of a whole engine with its pipe and the body that booms along, close enough to one
  // another that none is bent far; `air`: how far the sound opens (Hz) with the throttle shut and wide open. The last gear is a long one.
  // Honda Civic: smooth, then a hard howl
  honda: { loops: ['civic_idle', 'civic_lo', 'civic_mid', 'civic_hi'], idle: 25, top: 172, gears: [0.17, 0.31, 0.49, 0.72, 1.32], vol: 1, air: [1500, 7000], start: 'car_start', startRate: 1.06 },
  // Toyota: a round full hum
  car: { loops: ['car_idle', 'car_lo', 'car_mid', 'car_hi'], idle: 23, top: 136, gears: [0.19, 0.35, 0.55, 0.78, 1.36], vol: 1, air: [1300, 5600], start: 'car_start', startRate: 0.96 },
  // an old one rattles, and misses a beat
  old: { loops: ['old_idle', 'old_lo', 'old_run'], idle: 20, top: 92, gears: [0.24, 0.44, 0.7, 1.2], vol: 0.95, air: [1400, 6000], start: 'car_start', startRate: 0.82, wait: 1.1 },
  // diesels: a new one with its turbo whistling, an old one that hammers, the one from the plantation with a hole in its silencer, the van, the army's lorry
  diesel: { loops: ['turbo_idle', 'turbo_lo', 'turbo_run'], idle: 23, top: 80, gears: [0.16, 0.3, 0.48, 0.7, 1.25], vol: 1, air: [1400, 6000], start: 'diesel_start' },
  hammer: { loops: ['hammer_idle', 'hammer_run'], idle: 20, top: 66, gears: [0.18, 0.36, 0.6, 0.84, 1.2], vol: 1, air: [1400, 6000], start: 'diesel_start', startRate: 0.94 },
  farm: { loops: ['hammer_idle', 'hammer_run'], idle: 17, top: 58, gears: [0.22, 0.44, 0.72, 1.1], vol: 1.05, air: [1700, 8000], start: 'diesel_start', startRate: 0.82, wait: 1, eq: [['peaking', 300, 0.9, 4]] },
  van: { loops: ['turbo_idle', 'turbo_lo', 'turbo_run'], idle: 21, top: 70, gears: [0.18, 0.36, 0.6, 0.84, 1.2], vol: 1.05, air: [1000, 3200], start: 'diesel_start', startRate: 0.94, eq: [['lowshelf', 170, 0.7, 2]] },
  lorry: { loops: ['hammer_idle', 'hammer_run'], idle: 13, top: 46, gears: [0.14, 0.28, 0.44, 0.62, 0.82, 1.1], vol: 1.15, air: [1100, 3800], start: 'diesel_start', startRate: 0.7, eq: [['lowshelf', 160, 0.7, 4]] },
  // กระป๊อ: two small cylinders, pup-pup-pup
  kapo: { loops: ['kapo_idle', 'kapo_lo', 'kapo_run'], idle: 16, top: 70, gears: [0.24, 0.46, 0.74, 1.15], vol: 0.95, air: [1400, 6000], start: 'car_start', startRate: 1.2 },
  // ครูบอล's (user: a tuned pipe): it lopes at a standstill, roars, howls right up, cracks and spits when the throttle shuts
  // เอ็มออนิว's: a diesel with a big turbo and nothing left in its silencer
  boost: { loops: ['turbo_idle', 'turbo_lo', 'turbo_run'], idle: 24, top: 118, gears: [0.13, 0.25, 0.4, 0.58, 0.8, 1.12], vol: 1.2, air: [2200, 9500], start: 'diesel_start', startRate: 1.08, valve: 0.3, eq: [['lowshelf', 150, 0.7, 4], ['peaking', 420, 0.8, 3]] },
  racer: { loops: ['pipe_idle', 'pipe_lo', 'pipe_mid', 'pipe_hi'], idle: 21, top: 168, gears: [0.19, 0.35, 0.55, 0.78, 1.14], vol: 1.15, air: [1900, 9000], start: 'car_start', startRate: 0.86, pops: 0.55, valve: 0.3 },
  // what the player can buy (user): a big V of two cylinders, potato-potato, and with an open pipe; a flat six that howls; a sports silencer
  harley: { two: true, loops: ['bike_idle', 'bike_lo', 'bike_mid'], idle: 9, top: 44, gears: [0.2, 0.4, 0.66, 1.15], vol: 0.66, start: 'bike_start', startRate: 0.7, eq: [['lowshelf', 180, 0.7, 7], ['lowpass', 2600, 0.6]] },
  hog: { two: true, loops: ['bike_idle', 'bike_lo', 'bike_mid'], idle: 9, top: 46, gears: [0.2, 0.4, 0.66, 1.15], vol: 0.85, start: 'bike_start', startRate: 0.7, eq: [['lowshelf', 200, 0.7, 9], ['peaking', 700, 0.9, 4]] },
  boxer: { loops: ['civic_idle', 'civic_lo', 'civic_mid', 'civic_hi'], idle: 22, top: 158, gears: [0.16, 0.29, 0.45, 0.64, 0.84, 1.2], vol: 1.1, air: [1800, 8500], start: 'car_start', startRate: 0.92, eq: [['lowshelf', 200, 0.7, 4], ['peaking', 900, 0.9, 4]] },
  sport: { loops: ['civic_idle', 'civic_lo', 'civic_mid', 'civic_hi'], idle: 23, top: 160, gears: [0.18, 0.33, 0.52, 0.75, 1.25], vol: 1.1, air: [1900, 8500], start: 'car_start', startRate: 0.95, pops: 0.25, valve: 0.12, eq: [['lowshelf', 180, 0.7, 5]] }
};
for (const V of Object.values(VOICES)) V.loops = V.loops.filter((n) => BANK[n]);

export class Audio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.vol = { master: 0.8, sfx: 0.9, music: 0.45, ambient: 0.6 };
    this.engines = new Map();
    this.music = null;
    this.ambient = null;
    this.smp = new Map(); // name -> [{ buf, from }]
    this.raw = []; // [name, bytes] waiting to be unpacked
    this.gone = new Set(); // names that could not be had
    this.last = {}; this.live = 0;
    this.ear = { x: 0, y: 0, z: 0, rx: 1, rz: 0 };
    const OC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    try { this.dec = OC ? new OC(1, 1, 44100) : null; } catch (_) { this.dec = null; } // (unpacks them before the first touch, when no real context may run yet)
    this.loading = this.load();
  }

  // The recordings come in a few packs (build.mjs), what is needed first in the first, while the school is being
  // built. A pack that fails is asked for again and again: a poor connection must not leave the stand-ins for good.
  async load() {
    const todo = PACKS.map((p, i) => [p, `assets/sounds/pack${i + 1}.mp3`]);
    const some = async () => {
      for (let q; (q = todo.shift());) {
        const [pack, url] = q;
        for (let t = 0; ; t++) {
          const stop = new AbortController(), late = setTimeout(() => stop.abort(), 90000);
          try {
            const r = await fetch(url, { signal: stop.signal, cache: t ? 'reload' : 'default' });
            if (!r.ok) throw new Error(url);
            const all = await r.arrayBuffer();
            if (all.byteLength !== pack.size) throw new Error(url); // (cut short, or an old copy)
            let at = 0;
            for (const [name, n] of pack.has) { this.gone.delete(name); this.raw.push([name, all.slice(at, at += n)]); }
            this.unpack();
            break;
          } catch (_) {
            if (t === 2 || location.protocol === 'file:') for (const [name] of pack.has) this.gone.add(name);
            if (location.protocol === 'file:') break;
          } finally { clearTimeout(late); }
          await new Promise((f) => { const w = setTimeout(f, Math.min(15000, 1000 * 2 ** t)); addEventListener('online', () => { clearTimeout(w); f(); }, { once: true }); });
        }
      }
    };
    await Promise.all([some(), some()]);
  }
  // it is on its way
  due(name) { return !!BANK[name] && !this.gone.has(name) && !this.smp.has(name); }
  async unpack() {
    const by = this.dec || this.ctx;
    if (!by || this.busy) return;
    this.busy = true;
    const some = async () => { for (let q; (q = this.raw.shift());) {
      try {
        const buf = await new Promise((ok, no) => { const p = by.decodeAudioData(q[1], ok, no); if (p) p.catch(no); }), d = buf.getChannelData(0);
        let i = 0;
        if (!BANK[q[0]].loop) while (i < d.length && Math.abs(d[i]) < 0.008) i++; // (the silence in front, so that a blow is heard when it lands)
        if (!this.smp.has(q[0])) this.smp.set(q[0], []);
        this.smp.get(q[0]).push({ buf, from: Math.max(0, i / buf.sampleRate - 0.003) });
      } catch (_) { this.gone.add(q[0]); }
    } };
    await Promise.all(Array.from({ length: 8 }, some));
    this.busy = false;
    if (this.raw.length) this.unpack();
  }

  init() {
    if (this.ctx) { if (this.ctx.state !== 'running' && !document.hidden) this.ctx.resume().catch(() => {}); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.vol.master;
    const lim = this.ctx.createDynamicsCompressor(); // (a fight next to a running engine must not crackle)
    lim.threshold.value = -9; lim.knee.value = 6; lim.ratio.value = 12; lim.attack.value = 0.003; lim.release.value = 0.16;
    this.master.connect(lim); lim.connect(this.ctx.destination); this.out = lim;
    this.sfx = this.ctx.createGain(); this.sfx.gain.value = this.vol.sfx; this.sfx.connect(this.master);
    this.run = this.ctx.createGain(); this.run.connect(this.sfx); // what goes on by itself: engines, sirens, the helicopter
    this.mus = this.ctx.createGain(); this.mus.gain.value = this.vol.music; this.mus.connect(this.master);
    this.amb = this.ctx.createGain(); this.amb.gain.value = this.ambVol; this.amb.connect(this.master);
    // shared noise buffer
    const len = this.ctx.sampleRate * 2;
    this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.unpack();
  }
  get ambVol() { return this.vol.ambient * Math.min(1, this.vol.sfx / 0.9); }

  // the page went into the background (true) or came back (false)
  sleep(on) {
    if (!this.ctx) return;
    if (on) this.ctx.suspend().catch(() => {}); else this.ctx.resume().catch(() => {});
  }

  setVolumes(v) {
    Object.assign(this.vol, v);
    if (!this.ctx) return;
    this.master.gain.value = this.vol.master;
    this.sfx.gain.value = this.vol.sfx;
    this.mus.gain.value = this.vol.music;
    this.amb.gain.value = this.ambVol * (this.stopped ? 0.35 : 1);
  }

  get t() { return this.ctx ? this.ctx.currentTime : 0; }

  // the game is stopped (a menu is open): no engines, and the world far away
  still(on) {
    if (!this.ctx || on === this.stopped) return;
    this.stopped = on;
    this.run.gain.setTargetAtTime(on ? 0 : 1, this.t, 0.06); this.amb.gain.setTargetAtTime(this.ambVol * (on ? 0.35 : 1), this.t, 0.15);
  }

  // whose ears: the camera's, `yaw` the way it looks
  hear(x, y, z, yaw) { const e = this.ear; e.x = x; e.y = y; e.z = z; e.rx = -Math.cos(yaw); e.rz = Math.sin(yaw); }
  // how loud (0..1) and from which side (-1..1) something at `at` is heard: full up to `near` metres, nothing from `far` on
  from(at, near = 4, far = 45) {
    const e = this.ear, dx = at.x - e.x, dz = at.z - e.z, d = Math.hypot(dx, (at.y ?? e.y) - e.y, dz);
    return [d >= far ? 0 : d <= near ? 1 : near / d * (1 - (d - near) / (far - near)), clamp((dx * e.rx + dz * e.rz) / Math.max(d, 2.5), -1, 1) * 0.8];
  }

  // A recording, once. False when there is none (yet): then it is synthesised.
  // `at`: where it happens (anything with x, y, z)
  play(name, vol = 1, { rate = 1, vary = 0.05, delay = 0, at = null, pan = 0, near = 4, far = 45, len = 0, dest = null } = {}) {
    const l = this.smp.get(name), c = this.ctx;
    if (!c || !l) return false;
    if (c.state !== 'running' || this.live >= MOST) return true;
    const [k, side] = at ? this.from(at, near, far) : [1, pan], v = vol * k * (BANK[name].gain || 1);
    if (v < 0.004) return true;
    let i = Math.floor(Math.random() * l.length); if (i === this.last[name]) i = (i + 1) % l.length; // (not the same one twice running)
    this.last[name] = i;
    const s = c.createBufferSource(), g = c.createGain(), t = this.t + delay;
    let out = g;
    s.buffer = l[i].buf; s.playbackRate.value = rate * (1 + (Math.random() * 2 - 1) * vary); g.gain.value = v; s.connect(g);
    if (Math.abs(side) > 0.05 && c.createStereoPanner) { out = c.createStereoPanner(); out.pan.value = side; g.connect(out); }
    out.connect(dest || this.sfx);
    s.start(t, l[i].from);
    if (len) { g.gain.setTargetAtTime(0, t + len, 0.04); s.stop(t + len + 0.25); }
    this.live++; s.onended = () => { this.live--; out.disconnect(); };
    return true;
  }
  // A recording that goes on and on, silent at first; null when there is none (yet).
  hum(name, dest) {
    dest = dest || this.run;
    const l = this.smp.get(name), c = this.ctx;
    if (!c || !l) return null;
    const s = c.createBufferSource(), g = c.createGain(), pan = c.createStereoPanner ? c.createStereoPanner() : null, L = BANK[name].loop, K = BANK[name].gain || 1;
    s.buffer = l[0].buf; s.loop = true; s.loopStart = PAD; s.loopEnd = PAD + L; g.gain.value = 0;
    s.connect(g); if (pan) { g.connect(pan); pan.connect(dest); } else g.connect(dest);
    s.start(0, PAD + Math.random() * L);
    return {
      set: (v, tc = 0.08, rate = null, side = null) => {
        const t = this.t;
        g.gain.setTargetAtTime(v * K, t, tc);
        if (rate != null) s.playbackRate.setTargetAtTime(rate, t, 0.04);
        if (side != null && pan) pan.pan.setTargetAtTime(side, t, 0.1);
      },
      stop: (tc = 0.08) => { g.gain.cancelScheduledValues(this.t); g.gain.setTargetAtTime(0, this.t, tc); s.stop(this.t + tc * 6); s.onended = () => (pan || g).disconnect(); }
    };
  }

  tone(freq, dur, { type = 'sine', vol = 0.3, attack = 0.005, release = null, slide = 0, delay = 0, dest = null } = {}) {
    if (!this.ctx) return;
    const t0 = this.t + delay;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), t0 + dur);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + (release ?? dur));
    o.connect(g); g.connect(dest || this.sfx);
    o.start(t0); o.stop(t0 + (release ?? dur) + 0.05);
  }

  noise(dur, { vol = 0.3, freq = 1000, q = 1, type = 'bandpass', delay = 0, attack = 0.002, dest = null } = {}) {
    if (!this.ctx) return;
    const t0 = this.t + delay;
    const s = this.ctx.createBufferSource();
    s.buffer = this.noiseBuf;
    s.playbackRate.value = 0.8 + Math.random() * 0.4;
    const f = this.ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(f); f.connect(g); g.connect(dest || this.sfx);
    s.start(t0, Math.random()); s.stop(t0 + dur + 0.05);
  }

  // ---- game sounds ----
  step(surface = 'concrete', vol = 1, wet = false) {
    const n = { concrete: 'step_concrete', grass: 'step_grass', tile: 'step_tile', track: 'step_track' }[surface] || 'step_tile';
    if (this.play(n, 0.2 * vol, { vary: 0.08 })) { if (wet) this.play('step_wet', 0.11 * vol, { vary: 0.1 }); return; }
    const f = { concrete: 900, grass: 500, tile: 1400, wood: 600, metal: 2000, track: 700 }[surface] || 900;
    this.noise(0.08, { vol: 0.12 * vol, freq: f * (0.85 + Math.random() * 0.3), q: 1.2 });
    this.tone(90 + Math.random() * 30, 0.06, { vol: 0.08 * vol, type: 'sine' });
  }
  jump() { if (!this.play('cloth', 0.16, { vary: 0.1 })) this.noise(0.06, { vol: 0.07, freq: 500 }); }
  climb() { if (!this.play('cloth', 0.26, { rate: 0.85 })) this.noise(0.1, { vol: 0.12, freq: 900 }); }
  land() { if (this.play('land', 0.4)) return; this.noise(0.15, { vol: 0.25, freq: 400 }); this.tone(70, 0.12, { vol: 0.2 }); }
  // the buttons
  click() { if (!this.play('click', 0.24, { vary: 0 })) this.tone(1200, 0.05, { vol: 0.12, type: 'square' }); }
  move() { if (!this.play('click', 0.12, { rate: 1.25, vary: 0 })) this.tone(700, 0.04, { vol: 0.05, type: 'triangle' }); }
  select() { if (this.play('select', 0.26, { vary: 0 })) return; this.tone(880, 0.06, { vol: 0.1, type: 'triangle' }); this.tone(1320, 0.08, { vol: 0.08, type: 'triangle', delay: 0.05 }); }
  back() { if (this.play('back', 0.24, { vary: 0 })) return; this.tone(660, 0.06, { vol: 0.1, type: 'triangle' }); this.tone(440, 0.08, { vol: 0.08, type: 'triangle', delay: 0.05 }); }
  cash() {
    if (this.play('coins', 0.34)) return;
    [1568, 2093, 2637].forEach((f, i) => this.tone(f, 0.12, { vol: 0.12, type: 'square', delay: i * 0.06 }));
    this.noise(0.2, { vol: 0.08, freq: 5000, delay: 0.15 });
  }
  pickup() { if (this.play('pickup', 0.3, { vary: 0.03 })) return; [660, 990, 1320].forEach((f, i) => this.tone(f, 0.1, { vol: 0.12, type: 'triangle', delay: i * 0.05 })); }
  success() {
    if (this.play('success', 0.42, { vary: 0 })) return;
    // short triumphant pentatonic flourish
    const notes = [523, 659, 784, 1047, 784, 1047, 1319];
    notes.forEach((f, i) => this.tone(f, 0.22, { vol: 0.14, type: 'square', delay: i * 0.09 }));
    [131, 196, 262].forEach((f, i) => this.tone(f, 0.6, { vol: 0.12, type: 'triangle', delay: i * 0.18 }));
  }
  fail() { if (this.play('fail', 0.42, { vary: 0 })) return; [392, 370, 349, 262].forEach((f, i) => this.tone(f, 0.35, { vol: 0.14, type: 'sawtooth', delay: i * 0.22 })); }

  // ---- fights
  // an arm, a leg or (`stick`) a stave going through the air
  swing(vol = 1, stick = false, at = null) { if (!this.play(stick ? 'swing_stick' : 'swing', (stick ? 0.3 : 0.2) * vol, { vary: 0.1, at, near: 3, far: 16 })) this.noise(0.09, { vol: 0.09 * vol, freq: stick ? 1500 : 1800, q: 0.6 }); }
  // a blow that lands: 'punch', 'kick', 'stick', 'stomp', 'shot' (a pellet), 'block' (on the guard)
  blow(kind = 'punch', vol = 1, at = null) {
    const o = { vary: 0.09, at, near: 4, far: 30 }, n = { stick: 'stick', block: 'block', kick: 'heavy', stomp: 'heavy' }[kind] || 'punch';
    if (this.play(n, { punch: 0.6, heavy: 0.68, stick: 0.62, block: 0.36 }[n] * vol, o)) return;
    this.noise(0.07, { vol: 0.32 * vol, freq: { stick: 620, stomp: 260, block: 700 }[kind] || 380, q: 0.8 }); this.tone(95, 0.09, { vol: 0.25 * vol, slide: -40 });
  }
  // The one who is hit cries out, just after the blow: `big` when it brings them down for good. Everybody has a
  // voice of their own (the player: no `n`), and enough breath for two cries a second.
  ouch(n = null, big = false) {
    const who = n || G.player, L = n ? n.def.look || {} : { female: G.state.look.sex === 'f' };
    if (!big && G.time - (who.criedT ?? -9) < 0.45) return;
    if (!who.pitch) { let h = 7; for (const c of n ? n.def.id : 'me') h = (h * 31 + c.charCodeAt(0)) % 997; who.pitch = 0.95 + h / 997 * 0.12 + (n && (n.def.junior || n.def.cls < 6) ? 0.06 : 0) - (L.adult ? 0.07 : 0); }
    who.criedT = G.time;
    if (this.play((big ? 'yell_' : 'cry_') + (L.female ? 'f' : 'm'), (n ? 0.52 : 0.4) * (big ? 1.1 : 1), { rate: who.pitch, vary: 0.03, delay: 0.06, at: n && n.pos, near: 4, far: 36 })) return;
    this.tone((L.female ? 430 : 260) * who.pitch, big ? 0.45 : 0.24, { vol: 0.08, type: 'sawtooth', attack: 0.02, slide: -90, delay: 0.06 });
  }
  // the player is hurt
  hit(big = false) { this.ouch(null, big); if (this.play('hurt', 0.62)) return; this.noise(0.18, { vol: 0.4, freq: 300, q: 0.7 }); this.tone(110, 0.15, { vol: 0.3, slide: -60 }); }
  // somebody or something heavy comes down
  thud(at = null, vol = 1) { if (!this.play('fall', 0.46 * vol, { at, near: 5, far: 34 })) this.noise(0.12, { vol: 0.25 * vol, freq: 250 }); }
  gong(delay = 0) { if (!this.play('gong', 0.42, { vary: 0, delay })) for (const [f, v] of [[620, 0.2], [1240, 0.1], [1870, 0.06]]) this.tone(f, 0.7, { vol: v, type: 'sine', delay }); }
  // the people round the ring (or a goal)
  cheer(vol = 1) { this.play('cheer', 0.4 * vol, { vary: 0.03 }); }
  clap(vol = 1) { this.play('clap', 0.3 * vol, { vary: 0.03 }); }

  // ---- balls
  kick(at = null) { if (this.play('kick', 0.5, { at, near: 5, far: 50, vary: 0.08 })) return; this.noise(0.08, { vol: 0.3, freq: 600 }); this.tone(160, 0.08, { vol: 0.25, slide: -80 }); }
  bounce(at = null, vol = 1) { if (!this.play('bounce', 0.4 * vol, { at, near: 5, far: 40, vary: 0.06 })) this.tone(220, 0.07, { vol: 0.18 * vol, slide: -60 }); }

  // ---- weapons
  arm() { if (!this.play('cloth', 0.3, { rate: 1.2 })) this.noise(0.08, { vol: 0.08, freq: 900 }); }
  stretch() { if (!this.play('cloth', 0.16, { rate: 1.3, vary: 0.1 })) this.noise(0.2, { vol: 0.05, freq: 700, q: 2 }); }
  sling(k = 1) { if (this.play('sling', 0.46 * k, { vary: 0.07 })) return; this.tone(320, 0.09, { vol: 0.16 * k, slide: -180 }); this.noise(0.05, { vol: 0.14 * k, freq: 2400, q: 0.7 }); }
  // a pellet or a bullet that hits something hard (`car`: sheet metal)
  chip(at = null, car = false, vol = 1) { if (!this.play(car ? 'ping' : 'chip', 0.24 * vol, { at, near: 4, far: 30, vary: 0.15 })) this.noise(0.05, { vol: 0.1 * vol, freq: car ? 3200 : 1400, q: 1.5 }); }
  // a bullet going past the ear
  whizz() { if (!this.play('whizz', 0.3, { vary: 0.15 })) this.noise(0.07, { vol: 0.12, freq: 3600, q: 5 }); }
  gunshot(k = 1, big = false, at = null) {
    if (this.play('shot', (big ? 0.95 : 0.8) * k, { rate: big ? 0.82 : 1, vary: 0.05, at, near: 14, far: 160 })) return;
    this.noise(big ? 0.22 : 0.13, { vol: 0.3 * k, freq: big ? 700 : 1300, q: 0.4 }); this.noise(0.03, { vol: 0.22 * k, freq: 4200, q: 0.6 });
    this.tone(big ? 130 : 175, 0.09, { vol: 0.2 * k, type: 'triangle', slide: -110 });
  }
  // ฉับโผง: a hollow "pong" out of bamboo
  pop(k = 1) {
    if (this.play('pop', 0.75 * k, { vary: 0.06 })) return;
    this.noise(0.05, { vol: 0.34 * k, freq: 1500, q: 0.5 }); this.tone(420, 0.13, { vol: 0.34 * k, type: 'triangle', slide: -290 }); this.tone(150, 0.16, { vol: 0.24 * k, slide: -70 });
  }

  // ปืนหักคอ: the same bamboo, two tubes of it and far more wind behind it
  breaker(k = 1) { this.play('pop', 0.8 * k, { rate: 0.62, vary: 0.04 }); this.play('shot', 0.34 * k, { rate: 0.7, vary: 0.05 }); this.noise(0.24, { vol: 0.3 * k, freq: 520, q: 0.4 }); this.tone(120, 0.2, { vol: 0.28 * k, type: 'triangle', slide: -80 }); }
  // ...broken open, and shut again
  hinge(shut = false) { this.noise(0.03, { vol: 0.16, freq: shut ? 1500 : 2300, q: 2 }); this.tone(shut ? 240 : 330, 0.05, { vol: 0.12, type: 'square', slide: -90 }); }

  // ---- the police, the army and the discipline teachers
  // called every few seconds while the siren is on; it dies away when it is no longer called
  siren(k = 1) {
    if (this.wail || (this.wail = this.hum('siren'))) {
      this.wail.set(0.42 * k, 0.5); clearTimeout(this.wailT);
      this.wailT = setTimeout(() => { this.wail.stop(0.35); this.wail = null; }, 3700);
      return;
    }
    for (let i = 0; i < 8; i++) this.tone(i % 2 ? 720 : 960, 0.42, { vol: 0.07 * k, type: 'triangle', delay: i * 0.4 });
  }
  // the helicopter (or, synthesised: chopped-up noise, and the whine of the turbine)
  heliStart() {
    if (!this.ctx || this.heli) return;
    const h = this.hum('heli');
    if (h) { this.heli = { h }; return; }
    const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), chop = c.createGain(), g = c.createGain(), l = c.createOscillator(), lg = c.createGain(), w = c.createOscillator(), wg = c.createGain();
    s.buffer = this.noiseBuf; s.loop = true; f.type = 'lowpass'; f.frequency.value = 420; chop.gain.value = 0.5; l.type = 'sawtooth'; l.frequency.value = 10.5; lg.gain.value = 0.5; w.type = 'triangle'; w.frequency.value = 410; wg.gain.value = 0.018; g.gain.value = 0;
    s.connect(f); f.connect(chop); l.connect(lg); lg.connect(chop.gain); chop.connect(g); w.connect(wg); wg.connect(g); g.connect(this.run);
    s.start(); l.start(); w.start();
    this.heli = { g, all: [s, l, w] };
  }
  heliSet(k, side = 0) {
    if (!this.heli) return;
    if (this.heli.h) this.heli.h.set(0.8 * k * k, 0.15, 0.94 + 0.08 * k, side); else this.heli.g.gain.setTargetAtTime(0.62 * k * k, this.t, 0.15);
  }
  heliStop() {
    const h = this.heli;
    if (!h) return;
    this.heli = null;
    if (h.h) { h.h.stop(0.2); return; }
    h.g.gain.setTargetAtTime(0, this.t, 0.1);
    setTimeout(() => { for (const o of h.all) try { o.stop(); } catch (_) {} h.g.disconnect(); }, 700);
  }
  whistle(at = null) {
    if (!this.ctx || this.play('whistle', 0.42, { vary: 0.04, at, near: 8, far: 70 })) return;
    for (let k = 0; k < 2; k++) {
      const t0 = this.t + k * 0.32;
      const o = this.ctx.createOscillator(), g = this.ctx.createGain(), lfo = this.ctx.createOscillator(), lg = this.ctx.createGain();
      o.type = 'sine'; o.frequency.value = 2900;
      lfo.frequency.value = 38; lg.gain.value = 140; lfo.connect(lg); lg.connect(o.frequency);
      g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(0.16, t0 + 0.02);
      g.gain.setValueAtTime(0.16, t0 + 0.22); g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.28);
      o.connect(g); g.connect(this.sfx); o.start(t0); lfo.start(t0); o.stop(t0 + 0.3); lfo.stop(t0 + 0.3);
    }
  }

  // ---- on the road
  horn(kind = 'bike', at = null) {
    if (this.play({ bell: 'bicycle', car: 'horn_car' }[kind] || 'horn_bike', 0.4, { vary: 0.02, at, near: 6, far: 60 })) return;
    if (kind === 'bell') { [0, 0.12].forEach((d) => { this.tone(2350, 0.25, { vol: 0.1, type: 'sine', delay: d }); this.tone(3100, 0.2, { vol: 0.05, type: 'sine', delay: d }); }); return; }
    const f = kind === 'bike' ? 420 : 330;
    this.tone(f, 0.35, { vol: 0.18, type: 'square', release: 0.35 });
    this.tone(f * 1.26, 0.35, { vol: 0.12, type: 'square', release: 0.35 });
  }
  door(at = null) { if (!this.play('door', 0.4, { at, near: 5, far: 34 })) this.noise(0.12, { vol: 0.25, freq: 250 }); }
  // `k`: how hard (0..1); `glass`: something breaks
  crash(k = 1, glass = false, at = null) {
    const o = { at, near: 6, far: 60, vary: 0.08 };
    if (this.play('crash', 0.35 + 0.45 * k, { ...o, rate: 1.12 - 0.2 * k })) { if (glass) this.play('glass', 0.3 * k, { ...o, delay: 0.05 }); return; }
    this.noise(0.12, { vol: 0.25, freq: 250 }); this.noise(0.16, { vol: 0.34 * k, freq: 900, q: 0.6 }); if (glass) this.noise(0.3, { vol: 0.2 * k, freq: 3200, q: 1.4 });
  }
  // a vehicle blows up
  boom(at = null) {
    if (this.play('boom', 1.15, { at, near: 16, far: 260, vary: 0.05 })) return;
    this.noise(0.9, { vol: 0.5, freq: 160, q: 0.4, type: 'lowpass' }); this.noise(0.3, { vol: 0.35, freq: 900, q: 0.5 }); this.tone(80, 0.7, { vol: 0.4, slide: -50 });
  }
  // tyres that do not hold
  screech(k = 1, at = null, len = 0.7) { if (!this.play('screech', 0.36 * k, { at, near: 6, far: 60, len, vary: 0.08 })) this.noise(0.35, { vol: 0.12 * k, freq: 1700, q: 3 }); }

  // ---- animals, clothes, paper
  bark(at = null, small = false) { if (!this.play('bark', 0.4, { at, near: 4, far: 40, rate: small ? 1.18 : 1, vary: 0.08 })) this.tone(520, 0.07, { vol: 0.12, slide: -160 }); }
  zip() { this.play('zip', 0.3); }
  rustle() { this.play('cloth', 0.34, { rate: 0.9 }); }
  needle() { for (let i = 0; i < 3; i++) { this.tone(118, 0.42, { vol: 0.05, type: 'sawtooth', delay: i * 0.5 }); this.tone(236, 0.42, { vol: 0.025, type: 'square', delay: i * 0.5 }); } } // เมฆ's machine
  scissors() { if (this.t > (this.cutT || 0)) { this.cutT = this.t + 0.9; this.play('scissors', 0.4, { vary: 0.04 }); } } // (however fast the styles are tried on)
  page() { this.play('page', 0.3); }

  // Westminster-style school bell chime (public-domain melody)
  bell(vol = 1) {
    if (this.play('bell', 0.75 * vol, { vary: 0 })) return;
    const E5 = 659.3, C5 = 523.3, D5 = 587.3, G4 = 392;
    const seq = [E5, C5, D5, G4, 0, G4, D5, E5, C5];
    seq.forEach((f, i) => {
      if (!f) return;
      const d = i * 0.55;
      this.tone(f, 1.6, { vol: 0.16 * vol, type: 'sine', delay: d, release: 1.6 });
      this.tone(f * 2.01, 0.9, { vol: 0.05 * vol, type: 'sine', delay: d, release: 0.9 });
      this.tone(f * 3.0, 0.4, { vol: 0.025 * vol, type: 'triangle', delay: d, release: 0.4 });
    });
  }
  // a short, solemn original fanfare used for the flag ceremony cutscene
  anthem() {
    const N = { G3: 196, C4: 261.6, D4: 293.7, E4: 329.6, F4: 349.2, G4: 392, A4: 440, B4: 493.9, C5: 523.3 };
    const seq = [['G3', 1], ['C4', 1], ['E4', 1.5], ['D4', 0.5], ['C4', 1], ['E4', 1], ['G4', 2], ['A4', 1], ['G4', 1], ['E4', 1.5], ['F4', 0.5], ['D4', 2], ['G4', 1], ['C5', 1], ['B4', 1], ['A4', 1], ['G4', 1.5], ['E4', 0.5], ['C4', 3]];
    let t = 0;
    const beat = 0.42;
    for (const [n, d] of seq) {
      const f = N[n];
      this.tone(f, d * beat * 1.05, { vol: 0.09, type: 'triangle', delay: t, release: d * beat });
      this.tone(f / 2, d * beat * 1.05, { vol: 0.06, type: 'sine', delay: t, release: d * beat });
      t += d * beat;
    }
    for (let i = 0; i < 12; i++) this.noise(0.12, { vol: 0.06, freq: 160, type: 'lowpass', delay: i * beat * 2 });
  }
  // the phone comes out of the pocket; somebody is called; something came in
  phone() { if (this.play('phone', 0.28, { vary: 0 })) return; [1318, 1568, 1318, 1568].forEach((f, i) => this.tone(f, 0.08, { vol: 0.08, type: 'square', delay: i * 0.09 })); }
  ring() { if (!this.play('ring', 0.3, { vary: 0 })) this.phone(); }
  message() { if (this.play('message', 0.34, { vary: 0 })) return; this.tone(1760, 0.08, { vol: 0.1, type: 'sine' }); this.tone(2349, 0.12, { vol: 0.1, type: 'sine', delay: 0.09 }); }
  splash() { if (!this.play('splash', 0.42)) this.noise(0.4, { vol: 0.2, freq: 1200, q: 0.5 }); }
  eat() { if (!this.play('eat', 0.36)) for (let i = 0; i < 3; i++) this.noise(0.06, { vol: 0.12, freq: 1800, delay: i * 0.18 }); }
  drink() { if (!this.play('drink', 0.36)) for (let i = 0; i < 3; i++) this.tone(300 + i * 40, 0.1, { vol: 0.1, delay: i * 0.2, slide: 80 }); }
  checkpoint() { if (this.play('checkpoint', 0.32, { vary: 0 })) return; this.tone(1046, 0.12, { vol: 0.14, type: 'square' }); this.tone(1568, 0.18, { vol: 0.12, type: 'square', delay: 0.08 }); }
  countdown(final) { if (!this.play(final ? 'go' : 'beep', 0.3, { vary: 0 })) this.tone(final ? 1046 : 523, final ? 0.5 : 0.18, { vol: 0.16, type: 'square' }); }

  // ---- engines (continuous) ----
  // `voice`: one of VOICES; `start`: the starter is heard first
  engineStart(id, voice = 'bike', start = false) {
    if (!this.ctx || this.engines.has(id)) return;
    const V = VOICES[voice] || VOICES.bike;
    if (V.loops.length && V.loops.every((n) => this.smp.has(n))) {
      const eq = (V.eq || []).map(([type, f, q, db = 0]) => { const b = this.ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.gain.value = db; return b; });
      const air = V.air ? this.ctx.createBiquadFilter() : null; if (air) { air.type = 'lowpass'; air.frequency.value = V.air[0] * 2; air.Q.value = 0.5; eq.push(air); }
      eq.forEach((b, i) => b.connect(eq[i + 1] || this.run));
      this.engines.set(id, {
        V, eq, air, gear: 0, rev: 0, load: 1, gas: false, pops: 0, popT: 0, from: this.t + (start && this.play(V.start, 0.42, { vary: 0.02, rate: V.startRate || 1 }) ? V.wait || 0.7 : 0), all: V.loops.map((n) => ({ h: this.hum(n, eq[0]), hz: BANK[n].hz })),
        shut: V.shut && this.smp.has(V.shut) ? { h: this.hum(V.shut), hz: BANK[V.shut].hz } : null
      });
      return;
    }
    const o1 = this.ctx.createOscillator(), o2 = this.ctx.createOscillator();
    o1.type = 'sawtooth'; o2.type = 'square';
    const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900;
    const g = this.ctx.createGain(); g.gain.value = 0;
    o1.connect(f); o2.connect(f); f.connect(g); g.connect(this.run);
    o1.start(); o2.start();
    this.engines.set(id, { o1, o2, f, g, two: !!V.two, voice });
  }
  // `k`: the speed (1 = as fast as it goes) and a little more on the throttle; `side`, `dop`: where it is heard, and higher or lower as it comes or goes;
  // `gas`: whether the throttle is open. True when a flame has just come out of the pipe
  engineSet(id, k, vol = 1, side = 0, dop = 1, gas = true) {
    let e = this.engines.get(id);
    if (!e) return;
    const t = this.t;
    if (!e.all && (VOICES[e.voice] || VOICES.bike).loops.every((n) => this.smp.has(n))) { this.engineStop(id); this.engineStart(id, e.voice); e = this.engines.get(id); } // (the recording has come in: no more stand-in)
    if (e.all) {
      const V = e.V, G = V.gears || [1.1], top = G.length - 1;
      if (t < e.from) return;
      e.from = t + 0.04; // (often enough: what is set glides)
      // the revs climb with the speed, drop at every change of gear and climb again
      const was = e.gear;
      while (e.gear < top && k > G[e.gear]) e.gear++;
      while (e.gear > 0 && k < G[e.gear - 1] * 0.82) e.gear--;
      if (e.air && e.gear > was && gas) e.cut = t + 0.13; // (the clutch is down)
      const want = V.cvt ? (k < 0.04 ? 0 : clamp(V.cvt * (gas ? 1 : 0.7) + (1 - V.cvt) * k, 0, 1.05)) : clamp(k / G[e.gear], 0, 1.05);
      e.rev = lerp(e.rev, want, 0.45);
      const hz = lerp(V.idle, V.top, e.rev), v0 = clamp(vol, 0, 1) * V.vol * (V.air ? (0.7 + 0.3 * e.load) * (t < (e.cut || 0) ? 0.5 : 1) * (0.9 + 0.1 * e.rev) : 0.6 + 0.4 * e.rev), L = e.all, S = e.shut;
      e.load = lerp(e.load, gas ? 1 : 0, gas ? 0.5 : 0.25);
      if (e.air) e.air.frequency.setTargetAtTime(lerp(V.air[0], V.air[1], e.load * (0.35 + 0.65 * e.rev)) * (0.45 + 0.55 * clamp(vol, 0, 1)), t, 0.05); // (far off it is a rumble)
      const g = S ? (1 - e.load) * clamp((e.rev - 0.12) / 0.15, 0, 1) : 0, v = v0 * Math.sqrt(1 - g * 0.92); // (idling it sounds the same)
      if (S) S.h.set(v0 * Math.sqrt(g) * 0.85, 0.06, hz / S.hz * dop, side);
      for (let i = 0; i < L.length; i++) {
        // each loop is full at its own pitch and gone at its neighbours'
        const u = hz <= L[i].hz ? (i ? Math.log(hz / L[i - 1].hz) / Math.log(L[i].hz / L[i - 1].hz) : 1) : i < L.length - 1 ? 1 - Math.log(hz / L[i].hz) / Math.log(L[i + 1].hz / L[i].hz) : 1;
        L[i].h.set(u > 0 ? v * Math.sin(Math.min(1, u) * Math.PI / 2) : 0, 0.06, hz / L[i].hz * dop, side);
      }
      let flame = false;
      if (V.pops) {
        const shut = e.gas && !gas;
        if ((shut || e.gear > was) && e.rev > 0.5 && t > (e.valveT || 0)) { e.valveT = t + 0.5; this.play('blowoff', V.valve * vol, { pan: side, vary: 0.06 }); }
        if (shut && e.rev > 0.42) { e.pops = 2 + Math.floor(Math.random() * 4); e.popT = t + 0.1; } else if (gas) e.pops = e.gear > was && Math.random() < 0.6 ? 1 : 0;
        if (e.pops > 0 && t >= e.popT) { e.pops--; e.popT = t + 0.12 + Math.random() * 0.36; flame = true; this.play('backfire', V.pops * vol * (0.7 + Math.random() * 0.45), { pan: side, vary: 0.12 }); }
        e.gas = gas;
      }
      return flame;
    }
    const fr = (e.two ? 38 : 30) + k * (e.two ? 120 : 80);
    e.o1.frequency.setTargetAtTime(fr, t, 0.05);
    e.o2.frequency.setTargetAtTime(fr * 0.5, t, 0.05);
    e.f.frequency.setTargetAtTime(500 + k * 1800, t, 0.05);
    e.g.gain.setTargetAtTime(clamp(vol, 0, 1) * (0.05 + k * 0.07), t, 0.08);
  }
  // tyres on the road and the wind round the car the player sits in: `v` m/s, `k` how much of a car it is
  roll(v = 0, k = 1) {
    let h = this.tyres;
    if (!h) { if (v < 0.5 || !this.ctx || !this.smp.has('road')) return; h = this.tyres = this.hum('road'); }
    if (!k) { this.tyres = null; h.stop(0.15); return; }
    const f = clamp(v / 28, 0, 1.4); h.set(k * 0.5 * Math.pow(f, 1.15), 0.12, 0.62 + 0.5 * f, 0);
  }
  engineStop(id) {
    const e = this.engines.get(id);
    if (!e) return;
    this.engines.delete(id);
    if (e.all) { for (const q of e.shut ? [...e.all, e.shut] : e.all) q.h.stop(0.12); if (e.eq.length) setTimeout(() => e.eq[e.eq.length - 1].disconnect(), 1200); return; }
    e.g.gain.setTargetAtTime(0, this.t, 0.05);
    setTimeout(() => { try { e.o1.stop(); e.o2.stop(); } catch (_) {} }, 300);
  }

  // ---- ambience: insects and birds by day, crickets by night, wind, rain (another sound under a
  // roof), thunder, the pupils
  startAmbient() {
    if (!this.ctx || this.ambient) return;
    // [the recording, or the noise that stands in for it: pitch, narrowness, how loud]
    const mk = (name, freq, q, k) => ({ name, freq, q, k, h: null, g: null });
    this.ambient = { day: mk('day', 5200, 8, 0.2), night: mk('night', 3800, 8, 0.2), wind: mk('wind', 400, 0.5, 0.3), rain: mk('rain', 2500, 0.4, 0.5), roof: mk('roof', 1500, 0.4, 0.4), kids: mk('kids', 700, 0.8, 0.25), cafe: mk('cafe', 600, 0.7, 0.2) };
    this._bed = 0; this._bird = 1; this._boom = 8; this._cock = 5; this._cic = 6;
  }
  bed(a, v, tc = 0.5) {
    if (a.g && this.smp.has(a.name)) { const { g, s } = a; g.gain.setTargetAtTime(0, this.t, 0.3); s.stop(this.t + 2); s.onended = () => g.disconnect(); a.g = a.s = null; } // (the recording has come in)
    if (!a.h && !a.g) {
      if (v < 0.002) return;
      a.h = this.hum(a.name, this.amb);
      if (!a.h) {
        if (this.due(a.name)) return;
        const c = this.ctx, s = a.s = c.createBufferSource(), f = c.createBiquadFilter(), g = a.g = c.createGain();
        s.buffer = this.noiseBuf; s.loop = true; f.type = 'bandpass'; f.frequency.value = a.freq; f.Q.value = a.q; g.gain.value = 0;
        s.connect(f); f.connect(g); g.connect(this.amb); s.start();
      }
    }
    if (a.h) a.h.set(v, tc); else a.g.gain.setTargetAtTime(v * a.k, this.t, tc);
  }
  // `day`, `rain`, `crowd`, `cafe` (how much is going on in the canteen, from here): 0..1; `indoor`: under a roof; `minute`: of the day
  updateAmbient(dt, { day = 1, rain = 0, crowd = 0, cafe = 0, indoor = 0, minute = 720 }) {
    const a = this.ambient;
    if (!a) return;
    const out = 1 - indoor * 0.55, dry = 1 - Math.min(1, rain * 1.6);
    if ((this._bed -= dt) <= 0) {
      this._bed = 0.2;
      this.bed(a.day, 0.2 * day * out * (0.15 + 0.85 * dry), 1);
      this.bed(a.night, 0.26 * (1 - day) * out * (0.3 + 0.7 * dry), 1);
      this.bed(a.wind, (0.1 + 0.12 * rain) * out, 1);
      this.bed(a.rain, rain * (indoor ? 0.2 : 0.6));
      this.bed(a.roof, rain * (indoor ? 0.5 : 0.06));
      this.bed(a.kids, crowd * 0.3 * out * (1 - cafe * 0.5), 0.8);
      this.bed(a.cafe, cafe * 0.4, 0.8);
    }
    // birds
    this._bird -= dt;
    if (this._bird <= 0 && day > 0.5 && rain < 0.3) {
      this._bird = 3 + Math.random() * 8;
      if (!this.play('bird', (0.1 + Math.random() * 0.16) * out, { vary: 0.08, at: this.round(12), near: 12, far: 99, dest: this.amb }) && !this.due('bird')) {
        const base = 2200 + Math.random() * 1800, n = 2 + Math.floor(Math.random() * 4);
        for (let i = 0; i < n; i++) this.tone(base + Math.random() * 400, 0.08, { vol: 0.03 * out, type: 'sine', delay: i * 0.11, slide: 600, dest: this.amb });
      }
    }
    // a cicada in one of the trees starts up, when it is hot
    this._cic -= dt;
    if (this._cic <= 0) { this._cic = 12 + Math.random() * 26; if (day > 0.8 && rain < 0.15 && minute > 540) this.play('cicada', (0.05 + Math.random() * 0.07) * out, { vary: 0.07, at: this.round(12), near: 12, far: 99, dest: this.amb }); }
    // cocks in the village before and after sunrise; frogs when it rains at night
    this._cock -= dt;
    if (this._cock <= 0) {
      this._cock = 14 + Math.random() * 26;
      if (minute > 290 && minute < 440 && rain < 0.5) this.play('cock', 0.16 * out, { vary: 0.1, at: this.round(12), near: 12, far: 99, dest: this.amb });
      else if (day < 0.4) this.play(rain > 0.2 || Math.random() < 0.5 ? 'frog' : 'bark', 0.13 * out, { vary: 0.12, at: this.round(12), near: 12, far: 99, dest: this.amb });
    }
    this._boom -= dt;
    if (this._boom <= 0) { this._boom = 16 + Math.random() * 30; if (rain > 0.45) this.play('thunder', (0.3 + Math.random() * 0.4) * (0.6 + 0.4 * out), { vary: 0.12, dest: this.amb }); }
  }
  // somewhere round about, `d` metres off
  round(d) { const a = Math.random() * Math.PI * 2; return { x: this.ear.x + Math.sin(a) * d, z: this.ear.z + Math.cos(a) * d }; }

  // ---- simple procedural music (title + motorbike radio) ----
  startMusic(seed = 3, style = 'title') {
    if (!this.ctx) return;
    this.stopMusic();
    const r = rng(seed);
    // Thai-flavoured pentatonic (C D E G A)
    const scale = [0, 2, 4, 7, 9];
    const root = style === 'radio' ? 55 : 50;
    const bpm = style === 'radio' ? 118 : 96;
    const beat = 60 / bpm;
    const melody = [];
    for (let i = 0; i < 32; i++) melody.push(r() < 0.22 ? null : scale[r.int(0, 4)] + 12 * r.int(0, 1));
    const bass = [0, 0, 7, 7, 9, 9, 7, 4];
    let step = 0;
    const next = { t: this.t + 0.1 };
    const midi = (m) => 440 * Math.pow(2, (m - 69) / 12);
    const tick = () => {
      if (!this.music) return;
      while (next.t < this.t + 0.3) {
        const s = step % 32;
        const m = melody[s];
        const d = next.t - this.t;
        if (m != null) this.tone(midi(root + 12 + m), beat * 0.9, { vol: 0.07, type: 'triangle', delay: d, dest: this.mus });
        if (s % 2 === 0) this.tone(midi(root - 12 + bass[(s / 4) | 0]), beat * 1.6, { vol: 0.1, type: 'sine', delay: d, dest: this.mus });
        if (s % 4 === 0) this.noise(0.12, { vol: 0.1, freq: 120, type: 'lowpass', delay: d, dest: this.mus });
        if (s % 4 === 2) this.noise(0.08, { vol: 0.05, freq: 3000, delay: d, dest: this.mus });
        if (style === 'radio' && s % 2 === 1) this.noise(0.03, { vol: 0.03, freq: 8000, type: 'highpass', delay: d, dest: this.mus });
        next.t += beat / 2;
        step++;
      }
    };
    this.music = setInterval(tick, 100);
    tick();
  }
  stopMusic() {
    if (!this.music) return;
    clearInterval(this.music); this.music = null;
    // cut the notes already on their way as well: the next song gets a fresh bus
    const old = this.mus;
    old.gain.setTargetAtTime(0, this.t, 0.03);
    setTimeout(() => old.disconnect(), 300);
    this.mus = this.ctx.createGain(); this.mus.gain.value = this.vol.music; this.mus.connect(this.master);
  }
}
