// Touch controls for phones/tablets in landscape: floating joystick on the
// left, drag-to-look on the right, context buttons. In a vehicle the joystick
// gives way to buttons: steer left/right, accelerate, brake, get off, horn.
import { G } from '../core/game.js';
import { el } from '../core/util.js';
import { WEAPONS } from '../entities/arms.js';
import { pic } from './icons.js';

// the picture on a button and the word under it
const face = (icon, word = '') => pic(icon) + (word === '' ? '' : `<span>${word}</span>`);
// what kind of thing the yellow button does, by its words (interact.js), where the thing has no picture of its own
const KINDS = [[/^(คุย|ทัก|ถาม|เรียก|สั่ง)/, 'talk'], [/^นั่งกิน|^กิน/, 'food'], [/^(นั่ง|นอน)/, 'sit'], [/^(ลุก|เลิกเรียน)/, 'up'], [/เรียนคาบ|อ่าน|หนังสือ/, 'book'], [/^(ซื้อ|ขาย|จ่าย)/, 'baht'], [/ขยะ/, 'recycle'], [/กลับบ้าน|เข้า|ออก|ประตู/, 'getoff']];
const ride = (v) => v.spec.car ? 'car' : v.spec.engine ? 'moto' : 'bicycle';
const kind = (c) => c.icon || (/^(ขึ้น|ขับ|ขี่|ปั่น)/.test(c.label) && G.vehicles.nearest(G.player.pos.x, G.player.pos.z, 3.5) ? ride(G.vehicles.nearest(G.player.pos.x, G.player.pos.z, 3.5)) : '') || (KINDS.find(([re]) => re.test(c.label)) || [, 'hand'])[1];

export class Touch {
  constructor(root) {
    const t = this.root = el('div', '');
    t.id = 'touch';
    root.appendChild(t);
    const left = el('div', 'tc-zone left'), right = el('div', 'tc-zone right');
    t.append(left, right);
    this.joy = el('div', 'tc-joy hidden');
    this.knob = el('div', 'tc-knob');
    this.joy.appendChild(this.knob);
    t.appendChild(this.joy);
    this.joyId = null; this.lookId = null;
    const R = 55;

    left.addEventListener('touchstart', (e) => {
      e.preventDefault();
      const tt = e.changedTouches[0], m = G.hud.radarWrap.getBoundingClientRect();
      // (this zone lies over the small map: a tap there opens the big one)
      if (m.width && tt.clientX < m.right + 6 && tt.clientY < m.bottom + 6 && !G.cutCam) { this.mapId = tt.identifier; return; }
      if (this.joyId !== null || this.driving) return;
      this.joyId = tt.identifier;
      this.ox = tt.clientX; this.oy = tt.clientY;
      this.joy.style.left = this.ox + 'px'; this.joy.style.top = this.oy + 'px';
      this.joy.classList.remove('hidden');
      this.knob.style.transform = '';
      G.input.lastDevice = 'touch';
    }, { passive: false });
    const moveJoy = (e) => {
      for (const tt of e.changedTouches) {
        if (tt.identifier === this.joyId) {
          let dx = tt.clientX - this.ox, dy = tt.clientY - this.oy;
          const d = Math.hypot(dx, dy);
          if (d > R) { dx *= R / d; dy *= R / d; }
          this.knob.style.transform = `translate(${dx}px, ${dy}px)`;
          G.input.vMove.x = dx / R; G.input.vMove.y = -dy / R;
        } else if (tt.identifier === this.lookId) {
          G.input.vLook.x += tt.clientX - this.lx; G.input.vLook.y += tt.clientY - this.ly;
          this.lx = tt.clientX; this.ly = tt.clientY;
        }
      }
    };
    // a quick tap anywhere (not a drag) skips the current dialogue line
    const taps = new Map();
    addEventListener('touchstart', (e) => { for (const tt of e.changedTouches) taps.set(tt.identifier, [tt.clientX, tt.clientY, performance.now()]); }, { passive: true });
    addEventListener('touchend', (e) => {
      for (const tt of e.changedTouches) {
        const s0 = taps.get(tt.identifier); taps.delete(tt.identifier);
        if (s0 && tt.identifier !== this.mapId && performance.now() - s0[2] < 280 && Math.hypot(tt.clientX - s0[0], tt.clientY - s0[1]) < 14 && !e.target.closest('.tc-btn,.talk,.wheel,.modal-layer *')) G.skipDialog = true;
      }
    }, { passive: true });
    const endJoy = (e) => {
      for (const tt of e.changedTouches) {
        if (tt.identifier === this.joyId) {
          this.dropJoy();
        }
        if (tt.identifier === this.lookId) this.lookId = null;
        if (tt.identifier === this.mapId) { this.mapId = null; if (e.type === 'touchend' && !G.ui.modal) { G.audio.click(); G.ui.openMap(); } }
      }
    };
    right.addEventListener('touchstart', (e) => {
      e.preventDefault();
      const tt = e.changedTouches[0];
      if (this.lookId !== null) return;
      this.lookId = tt.identifier; this.lx = tt.clientX; this.ly = tt.clientY;
    }, { passive: false });
    addEventListener('touchmove', (e) => { if (this.joyId !== null || this.lookId !== null) { moveJoy(e); } }, { passive: false });
    addEventListener('touchend', endJoy);
    addEventListener('touchcancel', endJoy);

    // A second finger gets no click and no scrolling from the browser while another one is down, so with the
    // stick held (or a pedal) the telephone opened and nothing in it answered (user). It is done here instead.
    const extra = new Map(), scroller = (q) => { for (; q && q !== document.body; q = q.parentElement) if (q.scrollHeight > q.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(q).overflowY)) return q; return null; };
    addEventListener('touchstart', (e) => {
      if (e.touches.length < 2) return;
      for (const tt of e.changedTouches) { const q = tt.target; if (!q.closest || !q.closest('.modal-layer')) continue; const box = scroller(q); extra.set(tt.identifier, { q, x: tt.clientX, y: tt.clientY, box, top: box ? box.scrollTop : 0, moved: false }); }
    }, { passive: true, capture: true });
    addEventListener('touchmove', (e) => {
      for (const tt of e.changedTouches) {
        const s = extra.get(tt.identifier); if (!s) continue;
        const dy = tt.clientY - s.y; if (!s.moved && Math.hypot(tt.clientX - s.x, dy) > 9) s.moved = true;
        if (s.moved && s.box) s.box.scrollTop = s.top - dy;
      }
    }, { passive: true, capture: true });
    addEventListener('touchend', (e) => {
      for (const tt of e.changedTouches) {
        const s = extra.get(tt.identifier); if (!s) continue;
        extra.delete(tt.identifier); if (e.cancelable) e.preventDefault(); // (one click, not two)
        if (!s.moved && s.q.isConnected) { if (/^(INPUT|TEXTAREA|SELECT)$/.test(s.q.tagName)) s.q.focus(); s.q.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window, clientX: tt.clientX, clientY: tt.clientY })); }
      }
    }, { passive: false, capture: true });
    addEventListener('touchcancel', (e) => { for (const tt of e.changedTouches) extra.delete(tt.identifier); }, { capture: true });

    // buttons
    this.btns = {};
    const btn = (id, label, action, x, y, cls = '', mode = 'hold', side = 'right') => {
      const b = el('div', 'tc-btn ' + cls, face(...label));
      b.style[side] = `calc(${x}px + var(--safe-${side[0]}))`;
      if (y < 0) b.style.top = `calc(${-y}px + var(--safe-t))`; else b.style.bottom = `calc(${y}px + var(--safe-b))`;
      t.appendChild(b);
      const down = (e) => {
        e.preventDefault(); e.stopPropagation();
        b.classList.add('active');
        if (mode === 'toggle') { this.setSprint(!this.sprintToggle); return; }
        if (mode === 'wheel' && G.wheel.on) G.wheel.close(); else G.input.setVirtual(action, true);
      };
      const up = (e) => {
        e.preventDefault(); e.stopPropagation();
        if (mode === 'toggle') return; // stays lit while it is on
        b.classList.remove('active');
        if (mode === 'wheel' && G.wheel.on && e.type === 'touchend') { const q = e.changedTouches[0], k = G.wheel.slide(q.clientX, q.clientY); if (k) G.wheel.pick(k); }
        G.input.setVirtual(action, false); // (a short tap still counts: core/input.js)
      };
      b.addEventListener('touchstart', down, { passive: false });
      if (mode === 'wheel') b.addEventListener('touchmove', (e) => { e.preventDefault(); G.wheel.slide(e.changedTouches[0].clientX, e.changedTouches[0].clientY); }, { passive: false });
      b.addEventListener('touchend', up, { passive: false });
      b.addEventListener('touchcancel', up, { passive: false });
      this.btns[id] = b;
      return b;
    };
    btn('jump', ['jump', 'กระโดด'], 'jump', 24, 30, 'big');
    btn('action', ['fist', 'ต่อย'], 'action', 112, 22, 'hit');
    btn('sprint', ['run', 'วิ่ง'], 'sprint', 28, 122, '', 'toggle');
    btn('interact', ['hand', 'E'], 'interact', 112, 106, 'ctx big');
    btn('vehicle', ['car', 'ขึ้นรถ'], 'vehicle', 196, 158, 'sm');
    btn('crouch', ['crouch', 'ย่อ'], 'crouch', 196, 96, 'sm');
    btn('weapon', ['fist'], 'weapon', 16, -10, 'arms', 'wheel'); // in the corner of the screen, like the great city games (user); opens the wheel (ui/wheel.js)
    // driving
    btn('left', ['left'], 'left', 22, 34, 'drive', 'hold', 'left');
    btn('right', ['right'], 'right', 124, 34, 'drive', 'hold', 'left');
    btn('gas', ['gas', 'เร่ง'], 'forward', 22, 30, 'drive gas');
    btn('brake', ['brake', 'เบรก'], 'back', 124, 24, 'drive brake');
    btn('getoff', ['getoff', 'ลงรถ'], 'vehicle', 30, 134);
    btn('horn', ['horn', 'แตร'], 'horn', 128, 126);
    btn('recenter', ['recenter', 'มองหน้า'], 'recenter', 226, 40, 'ctx'); // only while looking away from the road
    // small system buttons sit left of the clock/money block
    btn('camera', ['view'], 'camera', 238, -8, 'sm top');
    btn('map', ['map'], 'map', 284, -8, 'sm top');
    btn('phone', ['phone'], 'phone', 330, -8, 'sm top');
    btn('pause', ['pause'], 'pause', 376, -8, 'sm top');
    this.setDriving(false);
  }

  setSprint(on) { this.sprintToggle = G.touchSprint = on; this.btns.sprint.classList.toggle('active', on); }
  // letting go of the stick only stops: the run button keeps its state until it is pressed again
  dropJoy() {
    this.joyId = null; G.input.vMove.x = G.input.vMove.y = 0;
    this.joy.classList.add('hidden');
  }
  // swap between the walking and the driving controls; nothing stays held down
  setDriving(on) {
    this.driving = on;
    this.dropJoy();
    for (const a of ['forward', 'back', 'left', 'right', 'horn', 'recenter', 'jump', 'action']) G.input.setVirtual(a, false);
    for (const id of ['left', 'right', 'gas', 'brake', 'getoff', 'horn']) { this.btns[id].classList.toggle('hidden', !on); this.btns[id].classList.remove('active'); }
    { const s = this.btns.interact.style; s.right = `calc(${on ? 238 : 112}px + var(--safe-r))`; s.bottom = `calc(${on ? 118 : 106}px + var(--safe-b))`; } // (clear of the pedals and the horn)
    document.body.classList.toggle('driving', on); // (with the telephone out they move to its left: style.css)
    this.btns.recenter.classList.add('hidden'); this.btns.recenter.classList.remove('active');
    for (const id of ['jump', 'action', 'sprint', 'crouch', 'vehicle']) { this.btns[id].classList.toggle('hidden', on); this.btns[id].classList.remove('active'); }
    this.setSprint(!!this.sprintToggle); // (still on after a ride)
  }

  // with the telephone out: the pedals stand to the left of it, one above the other
  beside(on) {
    this.aside = on;
    for (const [id, x, y, bx, by] of [['gas', 22, 30, 336, 24], ['brake', 124, 24, 336, 122]]) { const s = this.btns[id].style; s.right = `calc(${on ? bx : x}px + var(--safe-r))`; s.bottom = `calc(${on ? by : y}px + var(--safe-b))`; }
  }

  update() {
    const p = G.player;
    if (!p) return;
    if (!!p.vehicle !== this.driving) this.setDriving(!!p.vehicle);
    if (this.driving && G.input.phone !== !!this.aside) this.beside(G.input.phone);
    const cur = G.interact.current;
    const ib = this.btns.interact;
    if (cur) {
      ib.classList.remove('hidden');
      const lab = cur.label.replace(/\s*\(F\)/, '');
      this.put('interact', kind(cur), lab.length <= 22 ? lab : lab.slice(0, 21) + '…');
    } else ib.classList.add('hidden');
    this.btns.weapon.classList.toggle('off', this.driving);
    if (this.driving) { this.btns.recenter.classList.toggle('hidden', !p.lookedAway); return; }
    const near = G.vehicles && G.vehicles.nearest(p.pos.x, p.pos.z, 2.8);
    this.btns.vehicle.classList.toggle('hidden', !near);
    if (near) this.put('vehicle', ride(near), 'ขึ้นรถ');
    this.put('jump', ...(p.seat ? ['up', 'ลุก'] : ['jump', 'กระโดด']));
    const arm = G.arms.inHand(), load = WEAPONS[arm].load;
    this.put('action', ...({ shoot: ['basketball', 'ชู้ต'], kick: ['football', 'เตะ'], bump: ['volleyball', 'ตี'], spike: ['volleyball', 'ตบ'] }[G.sports && G.sports.canUse(p)] || { stick: ['stick', 'ฟาด'], sling: ['aim', 'ยิง'], popgun: ['aim', 'ยิง'], breaker: ['aim', 'ยิง'] }[arm] || ['fist', 'ต่อย']));
    this.put('weapon', WEAPONS[arm].icon, load ? `<b${G.state[load] ? '' : ' class="no"'}>${G.state[load]}</b>` : '');
    this.btns.weapon.classList.toggle('off', G.bout.on || !!p.seat);
  }
  put(id, icon, word) { const b = this.btns[id], l = icon + '|' + word; if (b._l !== l) { b._l = l; b.innerHTML = face(icon, word); } }
  setVisible(v) { this.root.style.display = v ? '' : 'none'; }
}
