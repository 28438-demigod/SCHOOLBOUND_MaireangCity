// Touch controls for phones/tablets in landscape: floating joystick on the
// left, drag-to-look on the right, context buttons.
import { G } from '../core/game.js';
import { el } from '../core/util.js';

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
      const tt = e.changedTouches[0];
      if (this.joyId !== null) return;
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
          // push to the edge = sprint
          G.touchSprint = this.sprintToggle || d > R * 1.35;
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
        if (s0 && performance.now() - s0[2] < 280 && Math.hypot(tt.clientX - s0[0], tt.clientY - s0[1]) < 14 && !e.target.closest('.tc-btn,.modal-layer *')) G.skipDialog = true;
      }
    }, { passive: true });
    const endJoy = (e) => {
      for (const tt of e.changedTouches) {
        if (tt.identifier === this.joyId) {
          this.joyId = null; G.input.vMove.x = G.input.vMove.y = 0; this.joy.classList.add('hidden');
          G.touchSprint = this.sprintToggle;
        }
        if (tt.identifier === this.lookId) this.lookId = null;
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

    // buttons
    this.btns = {};
    const btn = (id, label, action, x, y, cls = '', mode = 'hold') => {
      const b = el('div', 'tc-btn ' + cls, label);
      b.style.right = `calc(${x}px + var(--safe-r))`;
      if (y < 0) b.style.top = `calc(${-y}px + var(--safe-t))`; else b.style.bottom = `calc(${y}px + var(--safe-b))`;
      t.appendChild(b);
      const down = (e) => {
        e.preventDefault(); e.stopPropagation();
        b.classList.add('active');
        if (mode === 'toggle') { this.sprintToggle = !this.sprintToggle; G.touchSprint = this.sprintToggle; b.classList.toggle('on', this.sprintToggle); return; }
        G.input.setVirtual(action, true);
        b._t = performance.now();
      };
      const up = (e) => {
        e.preventDefault(); e.stopPropagation();
        b.classList.remove('active');
        if (mode === 'toggle') { b.classList.toggle('active', this.sprintToggle); return; }
        // keep short taps alive for at least two frames so `pressed` sees them
        const held = performance.now() - b._t;
        setTimeout(() => G.input.setVirtual(action, false), held < 60 ? 70 : 0);
      };
      b.addEventListener('touchstart', down, { passive: false });
      b.addEventListener('touchend', up, { passive: false });
      b.addEventListener('touchcancel', up, { passive: false });
      this.btns[id] = b;
      return b;
    };
    btn('jump', 'กระโดด', 'jump', 24, 30, 'big');
    btn('action', '👊<br>ต่อย', 'action', 112, 22);
    btn('sprint', 'วิ่ง', 'sprint', 28, 122, '', 'toggle');
    btn('interact', 'E', 'interact', 112, 106, 'ctx big');
    btn('vehicle', 'ขึ้นรถ', 'vehicle', 196, 30, 'sm');
    btn('crouch', 'ย่อ', 'crouch', 196, 96, 'sm');
    btn('horn', 'แตร', 'horn', 196, 96, 'sm');
    // small system buttons sit left of the clock/money block
    btn('camera', '👁', 'camera', 196, -8, 'sm');
    btn('map', '🗺', 'map', 246, -8, 'sm');
    btn('phone', '📱', 'phone', 296, -8, 'sm');
    btn('pause', '⏸', 'pause', 346, -8, 'sm');
    this.btns.horn.classList.add('hidden');
  }

  update() {
    const p = G.player;
    if (!p) return;
    const cur = G.interact.current;
    const ib = this.btns.interact;
    if (cur) {
      ib.classList.remove('hidden');
      const lab = cur.label.replace(/\s*\(F\)/, '');
      if (ib._l !== lab) { ib.innerHTML = lab.length > 14 ? lab.slice(0, 13) + '…' : lab; ib._l = lab; }
    } else ib.classList.add('hidden');
    const nearVeh = p.vehicle || (G.vehicles && G.vehicles.nearest(p.pos.x, p.pos.z, 2.8));
    this.btns.vehicle.classList.toggle('hidden', !nearVeh);
    this.btns.vehicle.innerHTML = p.vehicle ? 'ลงรถ' : 'ขึ้นรถ';
    this.btns.horn.classList.toggle('hidden', !p.vehicle);
    this.btns.crouch.classList.toggle('hidden', !!p.vehicle);
    this.btns.jump.innerHTML = p.vehicle ? 'เบรก' : p.seat ? 'ลุก' : 'กระโดด';
    this.btns.action.classList.toggle('hidden', !!p.vehicle);
    const act = { shoot: '🏀<br>ชู้ต', kick: '⚽<br>เตะ' }[!p.vehicle && G.sports && G.sports.canUse(p)] || '👊<br>ต่อย';
    if (this.btns.action._l !== act) { this.btns.action.innerHTML = act; this.btns.action._l = act; }
    this.btns.sprint.innerHTML = p.vehicle ? 'เร่ง' : 'วิ่ง';
  }
  setVisible(v) { this.root.style.display = v ? '' : 'none'; }
}
