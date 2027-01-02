// Modal UI: GTA-style list menus (shops), phone, pause, settings, big map,
// generic info panels. Keyboard / mouse / touch / gamepad friendly.
import { torch } from '../world/nightlights.js';
import { G } from '../core/game.js';
import { el, fmtMoney, fmtTime } from '../core/util.js';
import { DAYS, SCHEDULE, myClass, roomOf, subjectOf } from '../game/clock.js';
import { saveGame, saveSettings } from '../game/state.js';
import { TREES, FISH } from '../game/farm.js';
import { WEAPONS } from '../entities/arms.js';
import CREDITS from '../core/credits.json';
import { pic, art } from './icons.js';

const LICENCES = { 'CC BY 3.0': 'https://creativecommons.org/licenses/by/3.0/', 'CC BY 4.0': 'https://creativecommons.org/licenses/by/4.0/', 'CC0 1.0': 'https://creativecommons.org/publicdomain/zero/1.0/' };
const plain = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;'), link = (url, s) => `<a href="${url}" target="_blank" rel="noopener">${plain(s)}</a>`;

export class UI {
  constructor(root) {
    this.root = root;
    this.modal = null;     // name of the open modal
    this.layer = el('div', 'modal-layer');
    root.appendChild(this.layer);
    this.onKey = null;
  }

  open(name, node, onKey, { pause = false, lock = false } = {}) {
    this.close(true);
    this.modal = name;
    this.setPhone(name === 'phone');
    this.node = node;
    this.onKey = onKey;
    this.layer.appendChild(node);
    this.pausedByModal = pause;
    if (pause) G.paused = true;
    if (!lock) G.input.releaseLock();
  }
  close(silent = false) {
    if (!this.modal) return;
    if (this.modal === 'phone') this.leaveRadio();
    const cb = this.onClose; this.onClose = null;
    this.layer.innerHTML = '';
    if (this.pausedByModal) G.paused = false;
    this.modal = null; this.node = null; this.onKey = null;
    this.setPhone(false);
    if (!silent && cb) cb();
    if (!silent && !G.touch && G.running) G.input.requestLock();
    if (!silent && G.touch && G.running && G.settings.fullscreen !== false && G.enterFullscreen) G.enterFullscreen();
  }

  // the one thing that can be open while the player walks on (player.js, input.js)
  setPhone(on) { G.input.phone = on; document.body.classList.toggle('phoning', on); }

  update(dt) {
    const inp = G.input;
    if (this.modal && this.onKey) {
      for (const a of ['up', 'down', 'confirm', 'cancel', 'pause', 'phone', 'map', 'interact', 'left', 'right']) {
        const k = inp.phone ? { left: 'navL', right: 'navR' }[a] || a : a;
        if (inp.menuPressed(k)) { inp.consume(k); this.onKey(a); break; }
      }
      if (this.modal === 'map') this.drawMap();
      return;
    }
    if (!G.running || G.ui.blockHotkeys) return;
    if (inp.menuPressed('pause')) { inp.consume('pause'); this.openPause(); }
    else if (inp.menuPressed('phone')) { inp.consume('phone'); this.openPhone(); }
    else if (inp.menuPressed('map')) { inp.consume('map'); this.openMap(); }
  }

  // ------------------------------------------------------- list menu --
  // `ok`: a narrow menu at the side for trying things on, with a button of that name to confirm
  menu({ title, sub = '', items, onClose, footer = '', name = 'menu', start = 0, onFocus = null, ok = '', goods = false }) {
    const node = el('div', 'menu' + (ok ? ' side' : '') + (goods && G.goods ? ' wares' : ''));
    node.appendChild(el('div', 'mhead', title));
    if (sub) node.appendChild(el('div', 'msub', sub));
    const list = el('div', 'mlist');
    const desc = el('div', 'mdesc');
    node.append(list, desc);
    node.appendChild(el('div', 'mfoot', footer || (G.touch ? 'แตะเพื่อเลือก · แตะซ้ำเพื่อยืนยัน' : '<kbd>↑</kbd><kbd>↓</kbd> เลือก · <kbd>Enter</kbd> ยืนยัน · <kbd>Backspace</kbd> ออก')));
    const closeBtn = el('button', 'btn small', 'ปิด');
    let okBtn = null;
    if (ok) { okBtn = el('button', 'btn small primary', ok); okBtn.onclick = () => activate(); } else closeBtn.style.margin = '6px 16px 12px';
    closeBtn.onclick = () => { G.audio.back(); this.close(); };
    if (ok) { const row = el('div', 'mbtns'); row.append(okBtn, closeBtn); node.appendChild(row); } else node.appendChild(closeBtn);
    let sel = start, seen = start;
    const rows = items.map((it, i) => {
      const r = el('div', 'mitem' + (it.disabled ? ' dis' : ''), `${goods && G.goods ? `<goods data-k="${G.goods(it.label)}"></goods>` : ''}<span>${it.label}</span>${it.price != null ? `<span class="price">${it.price === 0 ? 'ฟรี' : fmtMoney(it.price)}</span>` : it.right ? `<span class="price">${it.right}</span>` : ''}`);
      r.onclick = () => { if (sel === i) activate(); else { sel = i; render(); G.audio.click(); } };
      list.appendChild(r);
      return r;
    });
    const render = () => {
      rows.forEach((r, i) => r.classList.toggle('sel', i === sel));
      const it = items[sel];
      desc.innerHTML = it ? art(it.desc || '') : '';
      if (okBtn && it) { okBtn.textContent = it.disabled ? 'เงินไม่พอ' : it.price ? 'ซื้อ ' + fmtMoney(it.price) : ok; okBtn.classList.toggle('dim', !!it.disabled); }
      rows[sel] && rows[sel].scrollIntoView({ block: 'nearest' });
      if (onFocus && sel !== seen) onFocus(items[sel]);
      seen = sel;
    };
    const activate = () => {
      const it = items[sel];
      if (!it || it.disabled) { G.audio.back(); return; }
      G.audio.select();
      const keep = it.onSelect && it.onSelect(it);
      if (keep === 'refresh') render();
      else if (!keep) this.close();
    };
    this.onClose = onClose;
    this.open(name, node, (a) => {
      if (a === 'up') { sel = (sel - 1 + items.length) % items.length; render(); G.audio.click(); }
      else if (a === 'down') { sel = (sel + 1) % items.length; render(); G.audio.click(); }
      else if (a === 'confirm' || a === 'interact') activate();
      else if (a === 'cancel' || a === 'pause') { G.audio.back(); this.close(); }
    });
    this.onClose = onClose;
    render();
    return { refresh: render, items, rows };
  }

  // ------------------------------------------------------------ panel --
  panel(html, { title = '', buttons = [{ label: 'ตกลง' }], name = 'panel', pause = true, onClose } = {}) {
    const wrap = el('div', 'screen');
    wrap.style.background = 'rgba(0,0,0,.45)';
    const p = el('div', 'panel', (title ? `<h2>${title}</h2>` : '') + html);
    const row = el('div', 'row');
    row.style.marginTop = '14px';
    let focus = 0;
    const btns = buttons.map((b, i) => {
      const e = el('button', 'btn' + (i === 0 ? ' primary' : ''), b.label);
      e.onclick = () => { G.audio.select(); const keep = b.onClick && b.onClick(); if (!keep) this.close(); };
      row.appendChild(e);
      return e;
    });
    p.appendChild(row);
    wrap.appendChild(p);
    this.onClose = onClose;
    this.open(name, wrap, (a) => {
      if (a === 'confirm' || a === 'interact') btns[focus] && btns[focus].click();
      else if (a === 'cancel' || a === 'pause') { this.close(); }
      else if (a === 'right' || a === 'down') { focus = (focus + 1) % btns.length; btns[focus].focus(); }
      else if (a === 'left' || a === 'up') { focus = (focus - 1 + btns.length) % btns.length; btns[focus].focus(); }
    }, { pause });
    this.onClose = onClose;
    return p;
  }

  // ------------------------------------------------------------- pause --
  openPause() {
    const wrap = el('div', 'screen');
    wrap.style.background = 'rgba(3,8,24,.78)';
    const p = el('div', 'panel');
    p.innerHTML = `<h2>หยุดเกมชั่วคราว</h2><p style="opacity:.8">${G.state.name} · ${DAYS[G.clock.dow]} ${G.clock.hhmm} · ${fmtMoney(G.state.money)}</p>`;
    const grid = el('div', 'pause-grid');
    const items = [
      [pic('play', 'in') + ' เล่นต่อ', () => this.close()],
      ...(G.missions.active ? [[G.missions.active.def.training ? '✖ เลิกซ้อม' : '✖ ยกเลิกภารกิจ', () => { this.close(); G.missions.fail('ยกเลิกแล้ว เริ่มใหม่ได้ทุกเมื่อ'); }]] : []),
      ['⚙ ตั้งค่า', () => this.openSettings(() => this.openPause())],
      ['🎮 วิธีเล่น', () => this.openHelp(() => this.openPause())],
      ['💾 เซฟเกม', () => { this.doSave(); }],
      ['🏫 เกี่ยวกับโรงเรียน', () => this.openAbout(() => this.openPause())],
      ...(G.more ? G.more(() => this.openPause()) : []), // (the Roblox version has a page of its own: roblox/lib/report.luau)
      ['🏠 กลับหน้าหลัก', () => { this.doSave(); location.reload(); }]
    ];
    const btns = items.map(([label, fn], i) => {
      const b = el('button', 'btn' + (i === 0 ? ' primary' : ''), label);
      b.onclick = () => { G.audio.select(); fn(); };
      grid.appendChild(b);
      return b;
    });
    p.appendChild(grid);
    wrap.appendChild(p);
    let f = 0;
    this.open('pause', wrap, (a) => {
      if (a === 'pause' || a === 'cancel') this.close();
      else if (a === 'down' || a === 'right') { f = (f + 1) % btns.length; btns[f].focus(); }
      else if (a === 'up' || a === 'left') { f = (f - 1 + btns.length) % btns.length; btns[f].focus(); }
      else if (a === 'confirm') btns[f].click();
    }, { pause: true });
    setTimeout(() => btns[0].focus(), 30);
  }

  doSave() {
    const p = G.player;
    if (!p.vehicle && p.onGround && !G.missions.active) G.state.pos = [p.pos.x, p.pos.y, p.pos.z, p.yaw];
    G.state.minute = G.clock.minute; G.state.day = G.clock.day; G.state.health = p.health;
    const ok = saveGame(G.state);
    G.hud.notify(ok ? '💾 เซฟเกมแล้ว' : 'เซฟไม่สำเร็จ (พื้นที่เบราว์เซอร์เต็ม?)', ok ? 'money' : 'bad');
  }

  // ---------------------------------------------------------- settings --
  openSettings(back) {
    const s = G.settings, net = !!(G.clock && G.clock.net); // (several players: the world is the same for all of them, nobody sets it: user)
    const html = `
      <div class="slider-row">ความไวเมาส์/การหมุน <input type="range" min="0.3" max="2.5" step="0.05" id="st-sens" value="${s.sensitivity}"></div>
      <div class="slider-row">มุมกล้องกว้าง (FOV) <input type="range" min="60" max="95" step="1" id="st-fov" value="${s.fov}"></div>
      <div class="slider-row">เสียงรวม <input type="range" min="0" max="1" step="0.05" id="st-vol" value="${s.volume}"></div>
      <div class="slider-row">เพลง <input type="range" min="0" max="1" step="0.05" id="st-mus" value="${s.music}"></div>
      ${net ? '<div class="field"><label>🌐 ออนไลน์ทุกคนใช้เวลาและอากาศเดียวกัน ปรับความเร็วเวลาหรือกลางวันตลอดไม่ได้</label></div>' : `<div class="slider-row">ความเร็วเวลา <input type="range" min="0.25" max="2" step="0.25" id="st-time" value="${s.timeScale}"> <span id="st-time-l"></span></div>`}
      <div class="field"><label>คุณภาพกราฟิก</label><div class="choices" id="st-q">
        ${(G.tiers || ['auto', 'low', 'medium', 'high']).map((q) => `<button class="choice${s.quality === q ? ' on' : ''}" data-q="${q}">${{ auto: 'อัตโนมัติ', lowest: 'ต่ำมาก (ลื่นสุด)', low: 'ต่ำ (ลื่น)', medium: 'กลาง', high: 'สูง' }[q]}</button>`).join('')}
      </div></div>
      ${G.sights ? `<div class="field"><label>ระยะมองเห็น (ตึก ต้นไม้ รถ คน เท่ากันทุกระดับกราฟิก)</label><div class="choices" id="st-far">${G.sights.map((q) => `<button class="choice${(s.sight || 'normal') === q ? ' on' : ''}" data-q="${q}">${{ near: 'ใกล้ (ลื่นสุด)', normal: 'ปกติ', far: 'ไกล', most: 'ไกลสุด' }[q]}</button>`).join('')}</div></div>` : ''}
      <div class="row">${net ? '' : `<label><input type="checkbox" id="st-day" ${s.alwaysDay ? 'checked' : ''}> กลางวันตลอด (Always Day)</label>`}
      <label><input type="checkbox" id="st-inv" ${s.invertY ? 'checked' : ''}> กลับแกน Y</label>
      <label><input type="checkbox" id="st-bob" ${s.headBob ? 'checked' : ''}> กล้องโยกตอนเดิน</label>
      ${G.touch ? `<label><input type="checkbox" id="st-fs" ${s.fullscreen !== false ? 'checked' : ''}> เต็มจอเสมอ</label>` : ''}</div>`;
    const p = this.panel(html, { title: 'ตั้งค่า', name: 'settings', buttons: [{ label: 'บันทึก', onClick: () => { apply(); saveSettings(s); if (back) { back(); return true; } } }] });
    const $ = (id) => p.querySelector('#' + id);
    const tl = $('st-time-l');
    const upd = () => { tl.textContent = `1 นาทีในเกม = ${(1 / parseFloat($('st-time').value)).toFixed(1)} วินาที`; };
    if (!net) { $('st-time').oninput = upd; upd(); }
    for (const g of ['#st-q', '#st-far']) p.querySelectorAll(g + ' .choice').forEach((b) => { b.onclick = () => { p.querySelectorAll(g + ' .choice').forEach((x) => x.classList.remove('on')); b.classList.add('on'); }; });
    const apply = () => {
      s.sensitivity = parseFloat($('st-sens').value); s.fov = parseFloat($('st-fov').value);
      s.volume = parseFloat($('st-vol').value); s.music = parseFloat($('st-mus').value);
      if (!net) {
        s.timeScale = parseFloat($('st-time').value);
        if ($('st-day').checked && !s.alwaysDay && G.running) G.hud.notify('☀️ กลางวันตลอด: มีเพื่อน ๆ อยู่เต็มโรงเรียนทั้งวันทุกวัน');
        s.alwaysDay = $('st-day').checked;
      }
      s.invertY = $('st-inv').checked; s.headBob = $('st-bob').checked;
      if ($('st-fs')) s.fullscreen = $('st-fs').checked;
      const q = p.querySelector('#st-q .choice.on'); if (q) s.quality = q.dataset.q;
      const w = p.querySelector('#st-far .choice.on'); if (w) s.sight = w.dataset.q;
      G.applySettings();
    };
  }

  openHelp(back) {
    const touch = G.touch;
    const html = touch ? `
      <div class="keys-table">
      🕹️ <b>จอยซ้าย</b> เดิน · <b>ลากจอขวา</b> หันกล้อง<br>
      <b>วิ่ง</b> กดครั้งเดียววิ่งตลอด ปล่อยจอยก็ยังอยู่โหมดวิ่ง กดซ้ำเพื่อเดิน (หยุดยืน นั่ง หรือขี่รถ แรงจะฟื้น) · <b>กระโดด</b> (กดใส่กำแพง/รั้วเพื่อปีนข้าม) · <b>ย่อ</b><br>
      <b>E</b> ปุ่มกลางขวา = คุย/ซื้อ/นั่ง/ใช้ของ (ขึ้นตามสถานการณ์)<br>
      <b>รถ</b> ขึ้น/ลงรถ (ขับด้วยปุ่ม ◀ ▶ ซ้าย, <b>เร่ง</b> <b>เบรก</b> ขวา เบรกค้าง = ถอย <b>เบรกมือ</b> ติดกับเบรก กดค้างตอนเลี้ยว = ดริฟต์ หันกล้องไปทางอื่นแล้วกด 🎥 เพื่อมองข้างหน้า) · <b>👊 ต่อย</b> กดต่อเนื่อง = ต่อย-ต่อย-เตะ (คนล้มอยู่ = กระทืบ, ใกล้บอล = เตะบอล) · <b>👁</b> สลับมุมกล้อง<br>
      <b>${pic('fist', 'in')} อาวุธ</b> มุมขวาบน เปิดวงล้อ แตะเลือกหมัดหรืออาวุธที่มี (หนังสติ๊ก: กด <b>ยิง</b> ค้างแล้วปล่อย ค้างนานยิ่งแรง · ฉับโผงกับปืนหักคอ: กดทีเดียว)<br>
      <b>${pic('phone', 'in')}</b> โทรศัพท์ · <b>${pic('map', 'in')}</b> หรือแตะมินิแมป = แผนที่ · <b>${pic('pause', 'in')}</b> หยุดเกม</div>` : `
      <div class="keys-table">
      <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> เดิน · <kbd>Shift</kbd> วิ่งเร็ว · <kbd>Space</kbd> กระโดด / ปีนข้าม / เบรกมือ (กดค้างตอนเลี้ยว = ดริฟต์) · <kbd>C</kbd> ย่อตัว<br>
      <kbd>เมาส์</kbd> หันกล้อง · <kbd>คลิกซ้าย</kbd>/<kbd>R</kbd> ต่อย (ต่อย-ต่อย-เตะ คนล้มอยู่ = กระทืบ) / เตะบอล · <kbd>E</kbd> คุย/ซื้อ/นั่ง/ใช้ของ<br>
      <kbd>F</kbd> ขึ้น/ลงรถ · <kbd>H</kbd> บีบแตร · <kbd>V</kbd> สลับบุคคลที่ 1/3 · <kbd>B</kbd> มองข้างหน้าตอนขับรถ · <kbd>ล้อเมาส์</kbd> ระยะกล้อง<br>
      <kbd>T</kbd> โทรศัพท์ · <kbd>M</kbd> แผนที่ · <kbd>L</kbd> ไฟฉาย · <kbd>Esc</kbd> หยุดเกม · <kbd>Q</kbd> ข้ามบทพูด · <kbd>1</kbd>–<kbd>4</kbd> เลือกคำพูด · <kbd>X</kbd> ค้าง = วงล้ออาวุธ (หนังสติ๊ก: กดโจมตีค้างแล้วปล่อย ค้างนานยิ่งแรง · ฉับโผงกับปืนหักคอ: กดทีเดียว)<br>
      รองรับจอยเกม (Gamepad) ด้วย</div>`;
    this.panel(html + `
      <h3>เป้าหมาย</h3>
      <p>ใช้ชีวิตเป็นนักเรียน ม.4/1 ที่ <b>โรงเรียนไม้เรียงประชาสรรค์</b> — เข้าแถว เข้าเรียน กินข้าว ทำภารกิจ หาเงิน และสะสม <b>ใบยางทองคำ</b> 20 ใบ</p>
      <p>⭐ <b>ระดับความผิด</b>: ได้ดาวเมื่อครูเห็นคุณ<b>ทำร้ายคน ขับรถชนคน แย่งรถ หรือขับเร็วทั้งที่โดนเตือนแล้ว</b> (โดดเรียนโดนดุอย่างเดียว ไม่มีดาว)<br>ครูจะไล่ตามมาตีจนเลือดหมดถึงจะโดนจับ — สู้กลับ หลบไม้ หรือวิ่งหนีให้พ้นสายตาจนดาวหาย<br><b>1 ดาว</b>: ครูไม่รู้ว่าเราอยู่ไหน แต่ใครเห็นเราจะวิ่งมาจับ (บนแผนที่เล็กเห็นว่าครูมองไปทางไหน) · <b>2 ดาว</b>: ครูหมดสภาพ 2 คนขึ้นไป ครูบอกต่อกัน ออกตามหาเป็นวงกว้างขึ้นเรื่อย ๆ และมากันหลายคน · <b>3 ดาว</b>: ครูหมดสภาพ 5 คนขึ้นไป ครูรู้ที่อยู่เราตลอด<br>ครูหมดสภาพ 70% ขึ้นไปในวันเดียว = 4 ดาว ซ้อน้ำยกตำรวจมา · ล้มซ้อน้ำได้ = 5 ดาว เสี่ยหนูพาทหารถือปืน หน่วยจู่โจม และเฮลิคอปเตอร์มา (หลบหลังกำแพง หรือขับรถหนี)<br>ต่อยชาวบ้านให้ชาวบ้านคนอื่นเห็น ตำรวจจะมาตั้งแต่ดาวแรก · ระหว่างติดดาวยังคุยและซื้อของได้ แต่รับภารกิจไม่ได้</p>
      <p>💸 <b>ค่าปรับ</b>: โดนจับครั้งแรกของวันเสีย 100 บาท ครั้งต่อไปเพิ่มทีละ 100 ขึ้นวันใหม่เริ่มนับใหม่ · หมดสติเพราะเรื่องอื่นเสีย 100 บาท<br>💵 <b>เงินตก</b>: คนที่หมดสภาพเพราะเราทำเงินตกไว้ เดินไปเก็บได้</p>
      <p>📷 <b>ไอจี</b>: มีเพื่อนได้ 10 คน โทรถามได้ว่าอยู่ไหน หรือท้าชกมวย · กดค้างที่ชื่อเพื่อตั้งเป็นรายการโปรด หรือลบเพื่อน</p>
      <p>🍛 <b>เลือด</b>: ค่อย ๆ ฟื้นเองถึง 70 ที่เหลือต้องกินอาหาร (โรงอาหาร สหกรณ์ ร้านป้าจิ๊บ) นั่งกินได้เลือดเยอะกว่ายืนกิน<br>📞 ไม่อยากเดินไปซื้อก็โทรสั่ง: โทรศัพท์ → <b>โทร</b> → ป้าจิ๊บ แล้วรอรับข้าวที่ไหนก็ได้</p>
      <p>😏 <b>แซว</b>: บางคนใจเย็น บางคนทนได้ไม่กี่ครั้ง ถ้าเขาเตือนแล้วยังแซวต่อ ระวังโดนวิ่งไล่</p>
      <p>🚗 <b>รถของตัวเอง</b>: ซื้อในแอป <b>รถ</b> บนโทรศัพท์ แล้วกดเรียกให้มาจอดข้าง ๆ ได้ทุกที่ที่มีที่จอด</p>
      <p>🔧 <b>แต่งรถ</b>: ขับรถของตัวเองไปหาอิฐ การช่าง 6/3 ที่แปลงเกษตร เปลี่ยนสี แต่งเครื่อง เปลี่ยนแม็ก โหลดต่ำ ติดลาย แต่งท่อได้ · จ่าย 400 บาทให้อิฐสอนซ่อม แล้วซ่อมรถเองที่ไหนก็ได้ ครั้งละ 75 บาท (ลงมายืนข้างรถ)</p>
      <p>🏠 <b>บ้านของเรา</b>: อยู่ไกลออกไปกลางสวน เลยตลาดทานพอไปตามถนน ขับรถไปเองไม่ได้ ต้องให้<b>ลุงอูด</b>ไปส่ง คุยกับลุงข้างรถสองแถวหน้าโรงเรียนหรือที่ตลาดทานพอ ไปส่งฟรี ตอนกลางคืนนอนบนเตียงถึงเช้าได้ เซฟเกมให้ด้วย ดูรูปบ้านในแผนที่ ในบ้านเปลี่ยนได้เฉพาะชุดที่มีแล้ว ชุดใหม่ซื้อที่ห้องน้ำอาคารเขียว ถ้าไม่นอน ตีสองก็หลับเอง<br>🔦 กลางคืนมืดตรงไหน เปิด <b>ไฟฉาย</b> ในโทรศัพท์</p>
      <p>🎣 <b>ที่บ้าน</b>: มีบ่อตกปลาใหญ่ข้างแปลงปลูก ปลูกทุเรียน มังคุด เงาะได้ 9 แปลง เลี้ยงไก่ไข่ได้ 4 คอกหลังบ้าน ข้างบ้านมีเตาย่าง ต้นไม้กับไก่โตต่อแม้ไม่ได้เล่น · <b>ไก่มีกรอบเหลืองกับเครื่องหมาย !</b> = หิว · <b>ไก่ตัวเหลือง</b> = เก็บไข่ได้ · <b>ผลไม้มีกรอบเหลือง</b> = สุกแล้ว<br>🛒 <b>ตลาดทานพอ</b>: ซื้อเหยื่อ เมล็ด ปุ๋ย ไก่ไข่ อาหารไก่ และขายปลา ไข่ ทุเรียน เงาะ มังคุด ไปกับลุงอูดก็ได้ หรือขับรถไปเองตามถนน 1 กม. (ดูแผนที่ กดซูมออก)<br>🎒 ของที่มีทั้งหมดดูได้ในโทรศัพท์ → <b>กระเป๋า</b></p>
      <p>🕐 เวลาในเกมเดินตลอด: 07:45 เข้าแถว · 08:20 เริ่มคาบ 1 · 11:50 พักเที่ยง · 15:20 เลิกเรียน</p>`,
    { title: 'วิธีเล่น', name: 'help', buttons: [{ label: 'เข้าใจแล้ว', onClick: () => { if (back) { back(); return true; } } }] });
  }

  openAbout(back) {
    this.panel(`
      <div class="info-card"><b>โรงเรียนไม้เรียงประชาสรรค์</b> (ม.ป.) ต.ไม้เรียง อ.ฉวาง จ.นครศรีธรรมราช<br>
      สังกัดองค์การบริหารส่วนจังหวัดนครศรีธรรมราช · ก่อตั้ง พ.ศ. 2537 (สาขา ร.ร.ฉวางรัชดาภิเษก) ตั้งเป็นโรงเรียน 14 ม.ค. 2542<br>
      สีประจำโรงเรียน <b style="color:#4a7bff">น้ำเงิน</b>–<b style="color:#ffd21f">เหลือง</b> · ต้นไม้ประจำโรงเรียน พญาสัตบรรณ<br>
      คติพจน์ "รักสถาบัน ยึดมั่นคุณธรรม นำวิชาการ ประสานชุมชน"</div>
      <p style="font-size:13px;opacity:.8">ผังโรงเรียนในเกมจำลองจากภาพถ่ายดาวเทียมและภาพกิจกรรมบนเว็บไซต์โรงเรียน บางอาคาร/ห้องเป็นการอนุมาน
      ตัวละครทุกคนในเกมเป็นตัวละครสมมติ ไม่ได้อ้างอิงบุคคลจริง</p>
      <p style="font-size:13px;opacity:.8">SCHOOLBOUND: MAIREANG CITY — เวอร์ชันเบต้า 0.1 · สร้างด้วย Three.js · ภาพและเพลงสร้างขึ้นด้วยโค้ดทั้งหมด ส่วนเสียงเอฟเฟกต์มาจากเสียงที่เจ้าของแจกให้ใช้ฟรีบนอินเตอร์เน็ต</p>
      <details class="credits"><summary>ที่มาของเสียงเอฟเฟกต์</summary>
      <p>ทุกเสียงผ่านการตัด ปรับความดัง ซ้อนกัน หรือทำให้เล่นวน จึงไม่เหมือนต้นฉบับ รายละเอียดของแต่ละไฟล์อยู่ใน assets/sounds/CREDITS.txt</p>
      <ul>${CREDITS.map(([t, lic, url]) => `<li>${link(url, t)} · ${LICENCES[lic] ? link(LICENCES[lic], lic) : lic}</li>`).join('')}</ul></details>`,
    { title: 'เกี่ยวกับ', name: 'about', buttons: [{ label: 'ปิด', onClick: () => { if (back) { back(); return true; } } }] });
  }

  // --------------------------------------------------------------- map --
  openMap() {
    const wrap = el('div', 'bigmap');
    const cv = document.createElement('canvas');
    const dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = Math.floor(innerWidth * 0.96 * dpr); cv.height = Math.floor(innerHeight * 0.92 * dpr);
    cv.style.width = Math.floor(innerWidth * 0.96) + 'px';
    wrap.appendChild(cv);
    const legend = el('div', 'legend', `<b>แผนที่ ม.ป.</b><br><span style="color:#ffd21f">●</span> เป้าหมายภารกิจ · <span style="color:#c86bff">▼</span> จุดหมาย<br>
      <span style="color:#5a96ff">●</span> ครู · <span style="color:#ff3b3b">●</span> ครูที่ตามจับ<br>${G.touch ? 'แตะ' : 'คลิก'}บนแผนที่เพื่อปักหมุดจุดหมาย`);
    const close = el('button', 'btn small close', 'ปิด ✕');
    close.onclick = () => this.close();
    // the wide map opens first when the player or the goal is off campus
    const at = [G.player.vehicle ? G.player.vehicle.pos : G.player.pos, G.hud.objTarget, G.hud.waypoint].filter(Boolean);
    G.hud.mapFar = at.some((q) => Math.abs(q.x) > 110 || Math.abs(q.z) > 98); G.hud.mapWay = at.some((q) => q.x > 452 || q.z < -290);
    const zoom = el('button', 'btn small zoom');
    const zl = () => { zoom.innerHTML = art(G.hud.mapWay ? '🔍 ในโรงเรียน' : G.hud.mapFar ? '🔍 ทั้งหมด' : '🔍 ดูรอบ ๆ'); };
    zoom.onclick = () => { const H = G.hud; if (H.mapWay) { H.mapWay = false; H.mapFar = false; } else if (H.mapFar) H.mapWay = true; else H.mapFar = true; zl(); G.audio.click(); };
    zl();
    wrap.append(legend, zoom, close);
    cv.addEventListener('click', (e) => {
      const r = cv.getBoundingClientRect();
      const sx = (e.clientX - r.left) * cv.width / r.width, sy = (e.clientY - r.top) * cv.height / r.height;
      const w = G.hud.bigMapToWorld(sx, sy);
      const wp = G.hud.waypoint;
      if (wp && Math.hypot(wp.x - w.x, wp.z - w.z) < 12) { G.hud.waypoint = null; G.audio.back(); }
      else { G.hud.waypoint = { x: w.x, z: w.z, y: 0 }; G.audio.select(); }
      G.hud.routeT = 0;
    });
    this.mapCv = cv;
    this.open('map', wrap, (a) => { if (a === 'map' || a === 'cancel' || a === 'pause') this.close(); });
  }
  drawMap() { if (this.mapCv) G.hud.drawBigMap(this.mapCv); }

  // ------------------------------------------------------------- phone --
  // everything carried, one line for each kind: what it is, how many, what it is for
  bagRows(again) {
    const s = G.state, a = G.farm.acre, A = G.activities, rows = [], row = (ico, name, n, unit, use) => { if (n > 0) rows.push({ html: `${ico} <b>${name}</b> × ${n} ${unit}<br><small>${use}</small>` }); };
    for (const f of [A.food, ...A.more]) if (f) rows.push({ html: `🍱 <b>${f.name}</b><br><small>${f === A.food ? 'อยู่ในมือ · กดตรงนี้เพื่อกิน' : 'กินได้เมื่อหมดอันที่ถือ'} · เลือด +${f.heal}</small>`, onClick: f === A.food ? () => { A.eat(false); again(); } : null });
    row('🪱', 'เหยื่อตกปลา', a.bait, 'ตัว', 'ใช้ตกปลาที่บ่อข้างบ้าน'); row('🧪', 'ปุ๋ย', a.fert, 'ถุง', 'ใส่ต้นไม้ที่บ้าน ออกผลเร็วขึ้นเท่าตัว');
    row('🐔', 'แม่ไก่ไข่', a.hens, 'ตัว', 'ยังไม่ได้ปล่อย เอาไปใส่คอกที่บ้าน'); row('🌾', 'อาหารไก่', a.feed, 'ถุง', 'ให้ไก่ในคอก แล้วไก่จะออกไข่');
    for (const t of TREES) row('🌱', `เมล็ด${t.name}`, a.seeds[t.id] || 0, 'เมล็ด', 'ปลูกที่แปลงข้างบ้าน');
    for (const t of TREES) row('🧺', t.name, a.fruit[t.id] || 0, 'ลูก', `ขายร้านรับซื้อผลไม้ที่ตลาดทานพอ ลูกละ ${fmtMoney(t.pays)}`);
    for (const f of FISH) row('🐟', f.name, a.fish[f.id] || 0, 'ตัว', `ย่างกินที่บ้าน หรือขายที่ตลาดทานพอ ตัวละ ${fmtMoney(f.pays)}`);
    row('🥚', 'ไข่ไก่', a.eggs, 'ฟอง', 'ปิ้งกินที่บ้าน หรือขายที่ตลาดทานพอ');
    for (const k of s.weapons) { const w = WEAPONS[k]; if (w) rows.push({ html: `${pic(w.icon, 'in')} <b>${w.name}</b>${w.load ? ` · ลูก ${s[w.load]} นัด` : ''}<br><small>อาวุธ เลือกใช้จากวงล้ออาวุธ</small>` }); }
    for (const k of Object.keys(s.inventory)) { if (k === 'litter') row('♻️', 'ขยะรีไซเคิล', s.inventory[k], 'ชิ้น', 'ขายที่ธนาคารขยะ 3R'); else row('✏️', k, s.inventory[k], 'ชิ้น', 'ของใช้'); }
    if (!rows.length) rows.push({ html: 'กระเป๋ายังว่าง<br><small>ซื้อเหยื่อ เมล็ด ปุ๋ย และไก่ได้ที่ตลาดทานพอ ให้ลุงอูดไปส่ง</small>' });
    rows.unshift({ html: `💰 เงิน <b>${fmtMoney(s.money)}</b>` });
    return rows;
  }
  openPhone(app = null) {
    const node = el('div', 'phone');
    const screen = el('div', 'phone-screen');
    const status = el('div', 'phone-status', `<span>${G.clock.hhmm}</span><span>ม.ป. 4G ${pic('signal', 'in')} ${pic('battery', 'in')}</span>`);
    const body = el('div', 'phone-body');
    const nav = el('div', 'phone-nav');
    const bBack = el('button', '', '◀ กลับ'), bHome = el('button', '', pic('homekey', 'in')), bClose = el('button', '', pic('close', 'in') + ' ปิด');
    nav.append(bBack, bHome, bClose);
    screen.append(status, body, nav);
    node.appendChild(screen);
    let sel = 0, cur = null, items = [];
    const APPS = [
      { id: 'missions', ico: 'tasks', name: 'ภารกิจ', bg: '#ffd21f' },
      { id: 'bag', ico: 'bag', name: 'กระเป๋า', bg: '#b0622b' },
      { id: 'map', ico: 'map', name: 'แผนที่', bg: '#3cba54' },
      { id: 'timetable', ico: 'calendar', name: 'ตารางเรียน', bg: '#4aa3ff' },
      { id: 'ig', ico: 'camera', name: 'ไอจี', bg: 'linear-gradient(45deg,#ffb13d,#f0376b 50%,#8a3cf0)' },
      { id: 'stats', ico: 'chart', name: 'สถิติ', bg: '#e85d75' },
      { id: 'dial', ico: 'call', name: 'โทร', bg: '#2fae62' },
      { id: 'music', ico: 'music', name: 'วิทยุ', bg: '#9b59b6' },
      { id: 'collect', ico: 'leaf', name: 'ใบยางทองคำ', bg: '#e8b630' },
      { id: 'torch', ico: 'torch', name: 'ไฟฉาย', bg: '#f5b400' },
      { id: 'save', ico: 'save', name: 'เซฟเกม', bg: '#34495e' },
      { id: 'settings', ico: 'gear', name: 'ตั้งค่า', bg: '#7f8c8d' },
      { id: 'cars', ico: 'car', name: 'รถ', bg: '#e0482e' }
    ];
    const home = () => {
      if (cur === 'music') this.leaveRadio();
      cur = null; sel = Math.min(sel, APPS.length - 1);
      body.innerHTML = `<div class="phone-title">สวัสดี ${G.state.name}</div>${G.touch ? '' : '<div class="phone-hint">เล่นไปเดินไปขับรถไปได้: WASD เดิน/ขับ · ลูกศรเลือก · ลากเมาส์หันมอง</div>'}`;
      const grid = el('div', 'apps');
      items = APPS.map((a, i) => {
        const e = el('div', 'app' + (i === sel ? ' sel' : ''), `<div class="ico" style="background:${a.bg}">${pic(a.ico)}</div>${a.name}${a.id === 'torch' && G.torch ? ' <b>เปิด</b>' : ''}`);
        e.onclick = () => { sel = i; openApp(a.id); };
        grid.appendChild(e);
        return e;
      });
      body.appendChild(grid);
    };
    const list = (title, rows) => {
      body.innerHTML = `<div class="phone-title">${title}</div>`;
      const l = el('div', 'plist');
      items = rows.map((r, i) => {
        const e = el('div', 'pitem' + (r.done ? ' done' : ''), r.html);
        e.onclick = () => { sel = i; render(); r.onClick && r.onClick(); };
        l.appendChild(e);
        return e;
      });
      body.appendChild(l);
      sel = 0; render();
    };
    const render = () => items.forEach((e, i) => e.classList.toggle('sel', i === sel));
    const radio = (on) => { G.radioOn = on; if (on) G.audio.startMusic(Math.floor(Math.random() * 99), 'radio'); else G.audio.stopMusic(); };
    this.leaveRadio = () => { if (G.radioOn && !G.radioKeep) radio(false); };
    const openApp = (id) => {
      if (id === 'torch') { torch(); home(); return; }
      G.audio.click();
      cur = id;
      if (id === 'map') { this.close(true); this.openMap(); return; }
      if (id === 'missions') {
        list('ภารกิจ', G.missions.phoneList().map((m) => ({
          done: m.done, html: `${m.icon ? pic(m.icon, 'in') + ' ' : ''}<b>${m.title}</b>${m.done ? ' ✔' : ''}<br>${m.desc}<br><small>📍 ${m.where} · 🕐 ${m.when}</small>`,
          onClick: () => { if (m.pos) { G.hud.waypoint = { x: m.pos[0], z: m.pos[2], y: m.pos[1] }; G.hud.routeT = 0; G.hud.notify('ปักหมุดไปที่ ' + m.title); } }
        })));
      } else if (id === 'timetable') {
        const c = G.clock, d = c.dow;
        const rows = [];
        if (d >= 5) rows.push({ html: 'วันนี้วันหยุด 🎉 ไปเที่ยว/ทำภารกิจได้เต็มที่' });
        else SCHEDULE.filter((p) => p.period).forEach((p) => {
          const cls = myClass(), subj = subjectOf(cls, d, p.period);
          if (!subj) { rows.push({ html: `${c.phase().id === p.id ? '▶ ' : ''}<b>คาบ ${p.period}</b> ${fmtTime(p.start)}–${fmtTime(p.end)}<br>ว่าง · ${cls === '4/1' ? 'นั่งเล่นใต้อาคารขาว' : 'พักได้ตามสบาย'}`, onClick: () => { const s = G.world.rooms.get('b2-under1').seats[0]; G.hud.waypoint = { x: s.x, z: s.z, y: s.y }; G.hud.routeT = 0; } }); return; }
          const room = roomOf(cls, subj);
          const rn = room === 'field' ? 'สนามฟุตบอล' : room === 'recycle' ? 'ธนาคารขยะ 3R' : (G.world.rooms.get(room)?.name || 'ม.4/1');
          const now = c.phase().id === p.id;
          rows.push({ html: `${now ? '▶ ' : ''}<b>คาบ ${p.period}</b> ${fmtTime(p.start)}–${fmtTime(p.end)}<br>${subj} · ${rn}`, onClick: () => { const r = G.world.rooms.get(room); if (r) { G.hud.waypoint = { x: r.center[0], z: r.center[2], y: r.center[1] }; G.hud.routeT = 0; } } });
        });
        rows.unshift({ html: `<b>วัน${DAYS[d]}</b> · ห้อง ม.${myClass()}${myClass() === '4/1' ? ' (อาคารขาว ชั้น 3)' : ''}<br>07:45 เข้าแถว · 11:50 พักเที่ยง · 15:20 เลิกเรียน` });
        list('ตารางเรียน', rows);
      } else if (id === 'bag') { // what the player has with them (user)
        list('กระเป๋า', this.bagRows(() => openApp('bag')));
      } else if (id === 'stats') {
        const s = G.state, st = s.stats, gr = s.grades;
        list('สถิติ', [
          { html: `👤 <b>${s.name}</b> · ม.${myClass()} · สูง 171 ซม.` },
          { html: `💰 เงิน <b>${fmtMoney(s.money)}</b> · ⭐ ความประพฤติ <b>${s.conduct}</b>/100` },
          { html: `📚 เข้าเรียน ${gr.attended} คาบ · ตอบถูก ${gr.quizRight}/${gr.quizTotal}` },
          { html: `🚶 เดิน ${(st.distance / 1000).toFixed(2)} กม. · 🏍️ ขี่รถ ${(st.bikeDist / 1000).toFixed(2)} กม. · 🏃 ฝีเท้า ${s.fitness || 0}/8` },
          { html: `🍛 กินอาหาร ${st.foodEaten} ครั้ง · ♻️ เก็บขยะ ${st.litter} ชิ้น` },
          { html: `⚽ ยิงประตู ${st.goals} · 🏀 ชู้ตลง ${st.hoops} · 🏐 วอลเลย์ ${st.volleys || 0} แต้ม` },
          { html: `🚨 โดนจับ ${st.busted} · 😵 หมดสติ ${st.fainted} · ต่อยคน ${st.shoves}` },
          { html: `✅ ภารกิจสำเร็จ ${s.missions.done.length}/${G.missions.defs.length}` }
        ]);
      } else if (id === 'collect') {
        const n = G.state.collectibles.length;
        list('ใบยางทองคำ', [{ html: `เก็บแล้ว <b>${n}/20</b> ใบ<br>ใบยางทองคำซ่อนอยู่ทั่วโรงเรียน: บนชั้นสูง ใต้บันได หลังอาคาร ข้างสนาม... ครบ 20 ใบรับรางวัลพิเศษ!` },
          { html: `รางวัล: ใบละ ฿20 · ครบ 10 ใบ = ชุดคณะสี · ครบ 20 ใบ = ชุดไปรเวท` }]);
      } else if (id === 'music') {
        // plays only while this page is open, unless "keep playing" is on
        const page = () => list('วิทยุ', [
          { html: G.radioOn ? '⏹️ <b>หยุดเพลง</b>' : '▶️ <b>เล่นเพลง</b>', onClick: () => { radio(!G.radioOn); page(); } },
          { html: `${G.radioKeep ? '✅' : '⬜'} เล่นต่อหลังปิดโทรศัพท์`, onClick: () => { G.radioKeep = !G.radioKeep; page(); } },
          { html: G.radioOn ? '📻 กำลังเล่น: <b>ไม้เรียง FM 98.5</b><br>เพลงลูกทุ่งใต้ (ดนตรีสังเคราะห์)' : '📻 วิทยุปิดอยู่' }
        ]);
        if (!G.radioOn) radio(true);
        page();
      } else if (id === 'ig' || id === 'dial' || id === 'cars') {
        (id === 'ig' ? G.friends : id === 'cars' ? G.garage : G.delivery).page({ body, close: () => this.close(true), setItems: (l, page, at = 0) => { items.forEach((e) => e.classList.remove('sel')); items = l; cur = page; sel = at; render(); } });
      } else if (id === 'save') {
        this.doSave();
        list('เซฟเกม', [{ html: 'บันทึกความคืบหน้าแล้ว ✔<br><small>เกมจะเซฟอัตโนมัติเมื่อจบภารกิจและตอนกลับบ้าน</small>' }]);
      } else if (id === 'settings') { this.close(true); this.openSettings(); }
    };
    const back = () => { if (cur === 'ig-call' || cur === 'ig-more') openApp('ig'); else if (cur === 'dial-call') openApp('dial'); else if (cur) home(); else this.close(); };
    bBack.onclick = () => { G.audio.back(); back(); };
    bHome.onclick = () => { G.audio.back(); home(); };
    bClose.onclick = () => this.close();
    home();
    G.audio.phone();
    this.open('phone', node, (a) => {
      if (a === 'phone' || a === 'pause') { this.close(); return; }
      if (a === 'cancel') { back(); return; }
      const cols = cur ? 1 : 3;
      if (a === 'right' && cur === 'ig' && items[sel] && items[sel].more) { items[sel].more(); return; }
      if (a === 'down') sel = Math.min(items.length - 1, sel + cols);
      else if (a === 'up') sel = Math.max(0, sel - cols);
      else if (a === 'right' && !cur) sel = Math.min(items.length - 1, sel + 1);
      else if (a === 'left' && !cur) sel = Math.max(0, sel - 1);
      else if (a === 'confirm' || a === 'interact') { if (!cur) openApp(APPS[sel].id); else items[sel] && items[sel].click(); return; }
      if (!cur) items.forEach((e, i) => e.classList.toggle('sel', i === sel)); else render();
      G.audio.click();
    });
    if (app) openApp(app);
  }
}
