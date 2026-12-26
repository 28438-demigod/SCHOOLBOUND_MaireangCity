// Unified input: keyboard + mouse (pointer lock), touch (virtual controls
// written by ui/touch.js) and gamepad. Systems read actions, never keys.
import { clamp } from './util.js';

const KEYMAP = {
  forward: ['KeyW', 'ArrowUp'],
  back: ['KeyS', 'ArrowDown'],
  left: ['KeyA', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
  sprint: ['ShiftLeft', 'ShiftRight'],
  jump: ['Space'],
  crouch: ['KeyC', 'ControlLeft'],
  interact: ['KeyE'],
  vehicle: ['KeyF'],
  phone: ['KeyT', 'Backquote'],
  map: ['KeyM', 'Tab'],
  pause: ['Escape', 'KeyP'],
  camera: ['KeyV'],
  recenter: ['KeyB'], // driving: look ahead again
  horn: ['KeyH'],
  action: ['KeyR'],
  confirm: ['Enter', 'NumpadEnter'],
  cancel: ['Backspace'],
  up: ['ArrowUp', 'KeyW'],
  down: ['ArrowDown', 'KeyS'],
  skip: ['KeyQ'],
  opt1: ['Digit1', 'Numpad1'], // what to say (talk.js)
  opt2: ['Digit2', 'Numpad2'],
  opt3: ['Digit3', 'Numpad3'],
  opt4: ['Digit4', 'Numpad4'],
  opt5: ['Digit5', 'Numpad5'],
  opt6: ['Digit6', 'Numpad6'],
  weapon: ['KeyX'],
  torch: ['KeyL'],
  navL: ['ArrowLeft'], navR: ['ArrowRight'] // in the phone
};
// With the phone out the letters walk and the arrows move about its screen.
const PHONE = { forward: ['KeyW'], back: ['KeyS'], left: ['KeyA'], right: ['KeyD'], up: ['ArrowUp'], down: ['ArrowDown'] };

export class Input {
  constructor(dom) {
    this.dom = dom;
    this.keys = new Set();
    this.prev = new Set();
    this.now = new Set();
    this.virtual = new Map();     // action -> bool (touch buttons)
    // A press counts even when it is over before the next picture (a slow phone draws few of them, and a tap is short):
    this.fresh = new Set(); this.over = new Set(); // touch buttons pressed since the last picture, and those let go again
    this.quick = new Set(); this.late = new Set(); // the same for keys and mouse buttons
    this.vMove = { x: 0, y: 0 };  // touch joystick
    this.vLook = { x: 0, y: 0 };  // touch look delta (pixels) accumulated
    this.mouse = { x: 0, y: 0 };  // pointer-lock delta accumulated
    this.move = { x: 0, y: 0 };
    this.look = { x: 0, y: 0 };   // radians to apply this frame
    this.sensitivity = 1;
    this.invertY = false;
    this.locked = false;
    this.enabled = true;
    this.mouseButtons = new Set();
    this.wheel = 0;
    this.phone = false; this.dragging = false; // (phone out: the mouse is free for its screen, and drags the view beside it)
    this.lastDevice = 'kbm';

    addEventListener('keydown', (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (['Tab', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Backquote'].includes(e.code)) e.preventDefault();
      if (!this.keys.has(e.code)) this.quick.add(e.code);
      this.keys.add(e.code); this.late.delete(e.code);
      this.lastDevice = 'kbm';
    });
    addEventListener('keyup', (e) => { if (this.quick.has(e.code)) this.late.add(e.code); else this.keys.delete(e.code); });
    addEventListener('blur', () => { this.keys.clear(); this.mouseButtons.clear(); this.quick.clear(); this.late.clear(); });
    addEventListener('mousemove', (e) => {
      if (this.locked || (this.phone && this.dragging && e.buttons)) { this.mouse.x += e.movementX || 0; this.mouse.y += e.movementY || 0; }
    });
    addEventListener('mousedown', (e) => { if (this.locked) { this.mouseButtons.add(e.button); this.quick.add(e.button); this.late.delete(e.button); } this.dragging = !(e.target && e.target.closest && e.target.closest('.phone')); });
    addEventListener('mouseup', (e) => { if (this.quick.has(e.button)) this.late.add(e.button); else this.mouseButtons.delete(e.button); });
    addEventListener('wheel', (e) => { this.wheel += Math.sign(e.deltaY); }, { passive: true });
    document.addEventListener('pointerlockchange', () => {
      this.locked = document.pointerLockElement === this.dom;
    });
  }

  requestLock() {
    if (this.dom && this.dom.requestPointerLock && !this.locked) {
      try {
        const p = this.dom.requestPointerLock({ unadjustedMovement: true });
        if (p && p.catch) p.catch(() => { try { this.dom.requestPointerLock(); } catch (_) {} });
      } catch (_) { try { this.dom.requestPointerLock(); } catch (__) {} }
    }
  }
  releaseLock() { if (document.pointerLockElement) document.exitPointerLock(); }

  setVirtual(action, down) {
    if (down) { this.virtual.set(action, true); this.fresh.add(action); this.over.delete(action); this.lastDevice = 'touch'; } else if (this.fresh.has(action)) this.over.add(action); else this.virtual.set(action, false);
  }

  rawHeld(action) {
    if (this.virtual.get(action)) return true;
    if (action === 'action' && this.mouseButtons.has(0)) return true;
    if (action === 'interact' && this.mouseButtons.has(2)) return true;
    const ks = (this.phone && PHONE[action]) || KEYMAP[action];
    if (ks) for (const k of ks) if (this.keys.has(k)) return true;
    if (this.pad && this.pad.held.has(action)) return true;
    return false;
  }

  held(action) { return this.enabled && this.now.has(action); }
  pressed(action) { return this.enabled && this.now.has(action) && !this.prev.has(action); }
  // Menus work even when gameplay input is disabled
  menuPressed(action) { return this.now.has(action) && !this.prev.has(action); }
  consume(action) { this.prev.add(action); }

  pollPad() {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const gp = pads && [...pads].find((p) => p && p.connected);
    if (!gp) { this.pad = null; return; }
    const dz = (v) => (Math.abs(v) < 0.15 ? 0 : v);
    const b = (i) => gp.buttons[i] && gp.buttons[i].pressed;
    const held = new Set();
    if (b(0)) held.add('jump');
    if (b(1)) held.add('crouch');
    if (b(2)) held.add('interact');
    if (b(3)) held.add('vehicle');
    if (b(5) || b(10)) held.add('sprint');
    if (b(7)) held.add('action');
    if (b(6)) held.add('horn');
    if (b(9)) held.add('pause');
    if (b(8)) held.add('map');
    if (b(12)) held.add('phone');
    if (b(11)) held.add('camera');
    if (b(0)) held.add('confirm');
    if (b(1)) held.add('cancel');
    if (b(12)) held.add('up');
    if (b(13)) held.add('down');
    if (b(14)) { held.add('opt1'); held.add('navL'); }
    if (b(15)) { held.add('opt2'); held.add('navR'); }
    if (b(13)) held.add('opt3');
    if (b(12)) held.add('opt4');
    if (b(5)) held.add('opt5');
    if (b(4)) held.add('opt6');
    if (b(4)) held.add('weapon');
    this.pad = {
      held,
      mx: dz(gp.axes[0] || 0), my: -dz(gp.axes[1] || 0),
      lx: dz(gp.axes[2] || 0), ly: dz(gp.axes[3] || 0)
    };
    if (held.size || this.pad.mx || this.pad.my || this.pad.lx || this.pad.ly) this.lastDevice = 'pad';
  }

  update(dt) {
    this.pollPad();
    this.prev = this.now;
    for (const a of this.fresh) this.prev.delete(a); // (let go and pressed again in between)
    this.now = new Set();
    for (const a of Object.keys(KEYMAP)) if (this.rawHeld(a)) this.now.add(a);
    if (this.rawHeld('action')) this.now.add('action');

    let mx = 0, my = 0;
    if (this.rawHeld('forward')) my += 1;
    if (this.rawHeld('back')) my -= 1;
    if (this.rawHeld('right')) mx += 1;
    if (this.rawHeld('left')) mx -= 1;
    mx += this.vMove.x; my += this.vMove.y;
    if (this.pad) { mx += this.pad.mx; my += this.pad.my; }
    const len = Math.hypot(mx, my);
    if (len > 1) { mx /= len; my /= len; }
    this.move.x = this.enabled ? mx : 0;
    this.move.y = this.enabled ? my : 0;

    const s = this.sensitivity;
    let lx = this.mouse.x * 0.0022 * s + this.vLook.x * 0.0052 * s;
    let ly = this.mouse.y * 0.0022 * s + this.vLook.y * 0.0052 * s;
    if (this.pad) { lx += this.pad.lx * 2.6 * s * dt; ly += this.pad.ly * 2.0 * s * dt; }
    if (this.invertY) ly = -ly;
    this.look.x = this.enabled ? clamp(lx, -0.6, 0.6) : 0;
    this.look.y = this.enabled ? clamp(ly, -0.6, 0.6) : 0;
    this.mouse.x = this.mouse.y = 0;
    this.vLook.x = this.vLook.y = 0;
    this.wheelDelta = this.wheel; this.wheel = 0;
    // what was let go in the meantime ends now
    for (const a of this.over) this.virtual.set(a, false);
    for (const k of this.late) { this.keys.delete(k); this.mouseButtons.delete(k); }
    this.fresh.clear(); this.over.clear(); this.quick.clear(); this.late.clear();
  }
}
