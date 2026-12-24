// All sound is synthesised with WebAudio: no audio files to download.
import { clamp, rng } from './util.js';

export class Audio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.vol = { master: 0.8, sfx: 0.9, music: 0.45, ambient: 0.6 };
    this.engines = new Map();
    this.music = null;
    this.ambient = null;
  }

  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended' && !document.hidden) this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.vol.master;
    this.master.connect(this.ctx.destination);
    this.sfx = this.ctx.createGain(); this.sfx.gain.value = this.vol.sfx; this.sfx.connect(this.master);
    this.mus = this.ctx.createGain(); this.mus.gain.value = this.vol.music; this.mus.connect(this.master);
    this.amb = this.ctx.createGain(); this.amb.gain.value = this.vol.ambient; this.amb.connect(this.master);
    // shared noise buffer
    const len = this.ctx.sampleRate * 2;
    this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  }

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
    this.amb.gain.value = this.vol.ambient;
  }

  get t() { return this.ctx ? this.ctx.currentTime : 0; }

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
  step(surface = 'concrete', vol = 1) {
    const f = { concrete: 900, grass: 500, tile: 1400, wood: 600, metal: 2000, track: 700 }[surface] || 900;
    this.noise(0.08, { vol: 0.12 * vol, freq: f * (0.85 + Math.random() * 0.3), q: 1.2 });
    this.tone(90 + Math.random() * 30, 0.06, { vol: 0.08 * vol, type: 'sine' });
  }
  land() { this.noise(0.15, { vol: 0.25, freq: 400 }); this.tone(70, 0.12, { vol: 0.2 }); }
  click() { this.tone(1200, 0.05, { vol: 0.12, type: 'square' }); }
  select() { this.tone(880, 0.06, { vol: 0.1, type: 'triangle' }); this.tone(1320, 0.08, { vol: 0.08, type: 'triangle', delay: 0.05 }); }
  back() { this.tone(660, 0.06, { vol: 0.1, type: 'triangle' }); this.tone(440, 0.08, { vol: 0.08, type: 'triangle', delay: 0.05 }); }
  cash() {
    [1568, 2093, 2637].forEach((f, i) => this.tone(f, 0.12, { vol: 0.12, type: 'square', delay: i * 0.06 }));
    this.noise(0.2, { vol: 0.08, freq: 5000, delay: 0.15 });
  }
  pickup() { [660, 990, 1320].forEach((f, i) => this.tone(f, 0.1, { vol: 0.12, type: 'triangle', delay: i * 0.05 })); }
  success() {
    // short triumphant pentatonic flourish
    const notes = [523, 659, 784, 1047, 784, 1047, 1319];
    notes.forEach((f, i) => this.tone(f, 0.22, { vol: 0.14, type: 'square', delay: i * 0.09 }));
    [131, 196, 262].forEach((f, i) => this.tone(f, 0.6, { vol: 0.12, type: 'triangle', delay: i * 0.18 }));
  }
  fail() { [392, 370, 349, 262].forEach((f, i) => this.tone(f, 0.35, { vol: 0.14, type: 'sawtooth', delay: i * 0.22 })); }
  hit() { this.noise(0.18, { vol: 0.4, freq: 300, q: 0.7 }); this.tone(110, 0.15, { vol: 0.3, slide: -60 }); }
  thud() { this.noise(0.12, { vol: 0.25, freq: 250 }); }
  kick() { this.noise(0.08, { vol: 0.3, freq: 600 }); this.tone(160, 0.08, { vol: 0.25, slide: -80 }); }
  bounce() { this.tone(220, 0.07, { vol: 0.18, slide: -60 }); }
  siren(k = 1) { for (let i = 0; i < 8; i++) this.tone(i % 2 ? 720 : 960, 0.42, { vol: 0.07 * k, type: 'triangle', delay: i * 0.4 }); }
  gunshot(k = 1, big = false) {
    this.noise(big ? 0.22 : 0.13, { vol: 0.3 * k, freq: big ? 700 : 1300, q: 0.4 }); this.noise(0.03, { vol: 0.22 * k, freq: 4200, q: 0.6 });
    this.tone(big ? 130 : 175, 0.09, { vol: 0.2 * k, type: 'triangle', slide: -110 });
  }
  // ฉับโผง: a hollow "pong" out of bamboo
  pop(k = 1) {
    this.noise(0.05, { vol: 0.34 * k, freq: 1500, q: 0.5 }); this.tone(420, 0.13, { vol: 0.34 * k, type: 'triangle', slide: -290 }); this.tone(150, 0.16, { vol: 0.24 * k, slide: -70 });
  }
  // the helicopter: chopped-up noise, and the whine of the turbine
  heliStart() {
    if (!this.ctx || this.heli) return;
    const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), chop = c.createGain(), g = c.createGain(), l = c.createOscillator(), lg = c.createGain(), w = c.createOscillator(), wg = c.createGain();
    s.buffer = this.noiseBuf; s.loop = true; f.type = 'lowpass'; f.frequency.value = 420; chop.gain.value = 0.5; l.type = 'sawtooth'; l.frequency.value = 10.5; lg.gain.value = 0.5; w.type = 'triangle'; w.frequency.value = 410; wg.gain.value = 0.018; g.gain.value = 0;
    s.connect(f); f.connect(chop); l.connect(lg); lg.connect(chop.gain); chop.connect(g); w.connect(wg); wg.connect(g); g.connect(this.sfx);
    s.start(); l.start(); w.start();
    this.heli = { g, all: [s, l, w] };
  }
  heliSet(k) { if (this.heli) this.heli.g.gain.setTargetAtTime(0.62 * k * k, this.t, 0.15); }
  heliStop() {
    const h = this.heli;
    if (!h) return;
    this.heli = null; h.g.gain.setTargetAtTime(0, this.t, 0.1);
    setTimeout(() => { for (const o of h.all) try { o.stop(); } catch (_) {} h.g.disconnect(); }, 700);
  }
  whistle() {
    if (!this.ctx) return;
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
  horn(kind = 'bike') {
    if (kind === 'bell') { [0, 0.12].forEach((d) => { this.tone(2350, 0.25, { vol: 0.1, type: 'sine', delay: d }); this.tone(3100, 0.2, { vol: 0.05, type: 'sine', delay: d }); }); return; }
    const f = kind === 'bike' ? 420 : 330;
    this.tone(f, 0.35, { vol: 0.18, type: 'square', release: 0.35 });
    this.tone(f * 1.26, 0.35, { vol: 0.12, type: 'square', release: 0.35 });
  }
  // Westminster-style school bell chime (public-domain melody)
  bell(vol = 1) {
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
  phone() { [1318, 1568, 1318, 1568].forEach((f, i) => this.tone(f, 0.08, { vol: 0.08, type: 'square', delay: i * 0.09 })); }
  message() { this.tone(1760, 0.08, { vol: 0.1, type: 'sine' }); this.tone(2349, 0.12, { vol: 0.1, type: 'sine', delay: 0.09 }); }
  splash() { this.noise(0.4, { vol: 0.2, freq: 1200, q: 0.5 }); }
  eat() { for (let i = 0; i < 3; i++) this.noise(0.06, { vol: 0.12, freq: 1800, delay: i * 0.18 }); }
  drink() { for (let i = 0; i < 3; i++) this.tone(300 + i * 40, 0.1, { vol: 0.1, delay: i * 0.2, slide: 80 }); }
  checkpoint() { this.tone(1046, 0.12, { vol: 0.14, type: 'square' }); this.tone(1568, 0.18, { vol: 0.12, type: 'square', delay: 0.08 }); }
  countdown(final) { this.tone(final ? 1046 : 523, final ? 0.5 : 0.18, { vol: 0.16, type: 'square' }); }

  // ---- engines (continuous) ----
  engineStart(id, kind = 'bike') {
    if (!this.ctx || this.engines.has(id)) return;
    const o1 = this.ctx.createOscillator(), o2 = this.ctx.createOscillator();
    o1.type = 'sawtooth'; o2.type = 'square';
    const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900;
    const g = this.ctx.createGain(); g.gain.value = 0;
    o1.connect(f); o2.connect(f); f.connect(g); g.connect(this.sfx);
    o1.start(); o2.start();
    this.engines.set(id, { o1, o2, f, g, kind });
  }
  engineSet(id, rpm01, vol = 1) {
    const e = this.engines.get(id);
    if (!e) return;
    const base = e.kind === 'bike' ? 38 : e.kind === 'car' ? 30 : 0;
    if (!base) return;
    const fr = base + rpm01 * (e.kind === 'bike' ? 120 : 80);
    const t = this.t;
    e.o1.frequency.setTargetAtTime(fr, t, 0.05);
    e.o2.frequency.setTargetAtTime(fr * 0.5, t, 0.05);
    e.f.frequency.setTargetAtTime(500 + rpm01 * 1800, t, 0.05);
    e.g.gain.setTargetAtTime(clamp(vol, 0, 1) * (0.05 + rpm01 * 0.07), t, 0.08);
  }
  engineStop(id) {
    const e = this.engines.get(id);
    if (!e) return;
    e.g.gain.setTargetAtTime(0, this.t, 0.05);
    setTimeout(() => { try { e.o1.stop(); e.o2.stop(); } catch (_) {} }, 300);
    this.engines.delete(id);
  }

  // ---- ambience: cicadas/insects by day, crickets by night, rain ----
  startAmbient() {
    if (!this.ctx || this.ambient) return;
    const mk = (freq, q) => {
      const s = this.ctx.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true;
      const f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
      const g = this.ctx.createGain(); g.gain.value = 0;
      s.connect(f); f.connect(g); g.connect(this.amb); s.start();
      return { s, f, g };
    };
    this.ambient = {
      cicada: mk(5200, 8),
      wind: mk(400, 0.5),
      rain: mk(2500, 0.4),
      crowd: mk(700, 0.8)
    };
    // cicada amplitude pulsing
    const lfo = this.ctx.createOscillator(); lfo.frequency.value = 7;
    const lg = this.ctx.createGain(); lg.gain.value = 0.02;
    lfo.connect(lg); lg.connect(this.ambient.cicada.g.gain); lfo.start();
    this._bird = 0;
  }
  updateAmbient(dt, { day = 1, rain = 0, crowd = 0, indoor = 0 }) {
    if (!this.ambient) return;
    const t = this.t;
    const a = this.ambient;
    const outdoor = 1 - indoor * 0.7;
    a.cicada.g.gain.setTargetAtTime((0.015 + 0.02 * day) * outdoor * (1 - rain * 0.8), t, 0.5);
    a.cicada.f.frequency.setTargetAtTime(day > 0.5 ? 5200 : 3800, t, 1);
    a.wind.g.gain.setTargetAtTime(0.03 * outdoor + rain * 0.05, t, 0.5);
    a.rain.g.gain.setTargetAtTime(rain * 0.22 * (1 - indoor * 0.5), t, 0.5);
    a.crowd.g.gain.setTargetAtTime(crowd * 0.05, t, 0.4);
    // birds
    this._bird -= dt;
    if (this._bird <= 0 && day > 0.5 && rain < 0.3) {
      this._bird = 2 + Math.random() * 6;
      const base = 2200 + Math.random() * 1800;
      const n = 2 + Math.floor(Math.random() * 4);
      for (let i = 0; i < n; i++) this.tone(base + Math.random() * 400, 0.08, { vol: 0.03 * outdoor, type: 'sine', delay: i * 0.11, slide: 600, dest: this.amb });
    }
  }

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
