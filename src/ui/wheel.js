// The weapon wheel, GTA V style: a ring with the fist and every weapon the player owns.
// It opens with the weapon button (X, LB). The world goes on slowly behind it.
// Phone: tap the button and then a weapon, or slide from the button to one and let go.
// Mouse: move towards one and let go of X; after a short press, click or press X again.
import { G } from '../core/game.js';
import { WEAPONS } from '../entities/arms.js';

const R1 = 192, R0 = 84, GAP = 0.022, SLOW = 0.22;
// silhouettes in a box of 64
const ICON = {
  fist: '<path d="M14 31c0-3 2-5 5-5h1v-6c0-3 2-5 5-5 2 0 3 1 4 2 1-2 3-3 5-3s4 1 5 3c1-1 2-1 4-1 3 0 5 2 5 5v2c4 0 6 2 6 6v9c0 6-3 10-7 13v5H22v-6c-5-4-8-9-8-15z"/><path class="cut" d="M29 18v10M39 18v10M48 22v7M20 27c6-1 15 0 17 3 1 4-3 6-8 6"/>',
  stick: '<g transform="rotate(45 32 32)"><rect x="26.5" y="1" width="11" height="42" rx="2"/><rect x="28" y="44" width="8" height="18" rx="2"/><path class="cut" d="M32 5v33M27 48h10M27 52.5h10M27 57h10"/></g>',
  sling: '<path d="M29 62V42L15 22l1-12h6l0 11 10 13 10-13 0-11h6l1 12-14 20v20z"/><path class="line" d="M19 14C20 4 44 4 45 14"/><rect x="26" y="4" width="12" height="6" rx="3"/>',
  popgun: '<g transform="rotate(45 32 32)"><rect x="25" y="-2" width="14" height="46" rx="3"/><rect x="29.5" y="44" width="5" height="13"/><rect x="25" y="57" width="14" height="7" rx="3"/><path class="cut" d="M25 5h14M25 19h14M25 35h14M32 23v8"/></g>'
};
const svg = (k) => ICON[k] || '';

export class Wheel {
  constructor(root) {
    this.on = false;
    const r = this.root = document.createElement('div');
    r.className = 'wheel hidden';
    root.appendChild(r);
    // anywhere outside the ring, or its middle: leave things as they are
    r.addEventListener('pointerdown', (e) => { e.preventDefault(); this.finger = e.pointerType !== 'mouse'; const k = this.at(e.clientX, e.clientY); if (k) this.hover(k); });
    r.addEventListener('pointermove', (e) => { const k = this.at(e.clientX, e.clientY); if (k) this.hover(k); });
    r.addEventListener('pointerup', (e) => { const k = this.at(e.clientX, e.clientY); if (k) this.pick(k); else this.close(); });
    r.addEventListener('touchstart', (e) => { e.preventDefault(); e.stopPropagation(); }, { passive: false });
  }
  get speed() { return this.on ? SLOW : 1; }
  get slots() { return Object.keys(WEAPONS); }

  open() {
    if (this.on) return;
    this.on = true; this.t = 0; this.vx = this.vy = 0; this.moved = false; this.sel = null;
    const own = G.arms.owned, l = this.slots, w = Math.PI * 2 / l.length;
    const pt = (r, a) => `${(Math.sin(a) * r).toFixed(1)} ${(-Math.cos(a) * r).toFixed(1)}`;
    this.root.innerHTML = `<svg viewBox="-200 -200 400 400">${l.map((k, i) => {
      const a0 = (i - 0.5) * w + GAP, a1 = (i + 0.5) * w - GAP, big = w > Math.PI ? 1 : 0, m = i * w, x = Math.sin(m) * 137, y = -Math.cos(m) * 137, has = own.includes(k), n = WEAPONS[k].load && has ? ` · ${G.state[WEAPONS[k].load]}` : '';
      return `<g class="seg${has ? '' : ' none'}" data-k="${k}"><path class="s" d="M${pt(R1, a0)}A${R1} ${R1} 0 ${big} 1 ${pt(R1, a1)}L${pt(R0, a1)}A${R0} ${R0} 0 ${big} 0 ${pt(R0, a0)}Z"/>
        <svg class="i" x="${x - 31}" y="${y - 41}" width="62" height="62" viewBox="0 0 64 64">${svg(k)}</svg><text x="${x}" y="${y + 40}">${has ? WEAPONS[k].name + n : 'ยังไม่มี'}</text></g>`;
    }).join('')}</svg><div class="mid"><b></b><small></small></div>`;
    this.segs = new Map([...this.root.querySelectorAll('.seg')].map((e) => [e.dataset.k, e]));
    this.root.classList.remove('hidden');
    document.body.classList.add('wheeling');
    this.hover(own.includes(G.state.arm) ? G.state.arm : 'fist', true);
    G.audio.tone(520, 0.07, { vol: 0.08, type: 'triangle' });
  }
  close() {
    if (!this.on) return;
    this.on = false;
    this.root.classList.add('hidden');
    document.body.classList.remove('wheeling');
  }
  pick(k) {
    if (!G.arms.owned.includes(k)) { G.audio.back(); return; }
    this.close();
    if (k !== G.state.arm) G.arms.use(k); else G.audio.click();
  }
  hover(k, quiet = false) {
    if (k === this.sel) return;
    this.sel = k;
    for (const [id, e] of this.segs) e.classList.toggle('sel', id === k);
    const has = G.arms.owned.includes(k), [b, s] = this.root.querySelectorAll('.mid > *');
    b.textContent = WEAPONS[k].name;
    s.textContent = !has ? 'ซื้อได้ที่ห้องการงานอาชีพ 1' : WEAPONS[k].load ? `${k === 'popgun' ? 'สองนัดจอด · ' : ''}กระสุน ${G.state[WEAPONS[k].load]} ${k === 'popgun' ? 'นัด' : 'ลูก'}` : k === 'fist' ? 'ต่อยและเตะ' : 'แรงกว่าหมัด 2 เท่า';
    if (!quiet) G.audio.tone(980, 0.03, { vol: 0.05, type: 'square' });
  }
  // which one lies in this direction from the middle
  toward(x, y) { const n = this.slots.length, a = Math.atan2(x, -y); return this.slots[(Math.round(a / (Math.PI * 2 / n)) + n) % n]; }
  at(cx, cy) {
    const b = this.root.firstChild && this.root.firstChild.getBoundingClientRect();
    if (!b) return null;
    const x = cx - b.left - b.width / 2, y = cy - b.top - b.height / 2, d = Math.hypot(x, y) / b.width * 400;
    return d > R0 * 0.75 && d < 212 ? this.toward(x, y) : null;
  }
  // a finger that began on the button: over the ring, and let go there
  slide(cx, cy) { const k = this.on && this.at(cx, cy); if (k) { this.moved = true; this.hover(k); } return k; }

  update(dt) {
    if (!this.on) return;
    const p = G.player, inp = G.input;
    if (G.ui.modal || p.vehicle || p.seat || p.down || !p.control || p.mount || p.climb || G.bout.on || G.cutCam || G.mode !== 'play') { this.close(); return; }
    this.t += dt;
    const lx = inp.look.x, ly = inp.look.y, own = G.arms.owned;
    if (inp.menuPressed('pause') || inp.menuPressed('cancel')) { inp.consume('pause'); inp.consume('cancel'); this.close(); return; }
    if (!G.touch && (lx || ly)) { // the mouse or the right stick
      if (inp.pad && Math.hypot(inp.pad.lx, inp.pad.ly) > 0.5) { this.vx = inp.pad.lx; this.vy = inp.pad.ly; } else { this.vx += lx * 2.2; this.vy += ly * 2.2; }
      const l = Math.hypot(this.vx, this.vy);
      if (l > 1) { this.vx /= l; this.vy /= l; }
      if (l > 0.3) { const k = this.toward(this.vx, this.vy); if (k !== this.sel) this.moved = true; this.hover(k); }
    }
    if (inp.wheelDelta) { this.moved = true; const i = own.indexOf(this.sel); this.hover(own[(i + inp.wheelDelta + own.length * 9) % own.length]); }
    for (let i = 0; i < own.length; i++) if (inp.pressed('opt' + (i + 1))) { inp.consume('opt' + (i + 1)); this.pick(own[i]); return; }
    const again = inp.pressed('weapon') && this.t > 0.05, click = inp.pressed('action') || inp.pressed('interact') || inp.menuPressed('confirm');
    for (const a of ['weapon', 'action', 'interact', 'confirm']) inp.consume(a);
    if (again || click) { this.pick(this.sel); return; }
    // held down until now, and let go
    if (!G.touch && !inp.held('weapon') && !this.let) { this.let = true; if (this.t > 0.28 && (this.moved || this.t > 0.6)) { this.pick(this.sel); return; } }
    if (inp.held('weapon')) this.let = false;
    inp.look.x = inp.look.y = 0; // the view stays where it is
  }
}
