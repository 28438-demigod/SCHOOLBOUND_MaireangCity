// Full-screen flows: loading, title, character creator.
import { G } from '../core/game.js';
import { el, cleanName } from '../core/util.js';
import { pic } from './icons.js';
import { UPPER_ROOMS } from '../game/clock.js';
import { SKIN, HAIR_CHOICES, HAIR_GIRL } from '../entities/humanoid.js';

// The game's logo (artwork by the project's author), with a text fallback.
const LOGO = `<div class="logo"><img src="assets/logo.png" alt="SCHOOLBOUND: MAIREANGCITY" draggable="false"
  onerror="this.replaceWith(Object.assign(document.createElement('div'),{className:'logo-text',innerHTML:'<b>SCHOOLBOUND:</b><i>MaireangCity</i>'}))">
  <span class="l3">โรงเรียนไม้เรียงประชาสรรค์ · เวอร์ชันเบต้า</span></div>`;

const TIPS = [
  'โรงเรียนไม้เรียงประชาสรรค์ (ม.ป.) เปิดสอนครั้งแรกปี 2537 เป็นสาขาของโรงเรียนฉวางรัชดาภิเษก',
  'สีประจำโรงเรียนคือ น้ำเงิน–เหลือง และต้นไม้ประจำโรงเรียนคือ พญาสัตบรรณ',
  'รอบโรงเรียนเต็มไปด้วยสวนยางพารา — พืชเศรษฐกิจหลักของ ต.ไม้เรียง',
  'ภาษาใต้: "หรอยจังหู" = อร่อยมาก, "แหลง" = พูด, "หลบบ้าน" = กลับบ้าน',
  'ติดดาวแล้วครูจะตามมาตี เลือดหมดเมื่อไหร่คือโดนจับ — วิ่งหนีให้พ้นสายตาจนดาวหาย!',
  '1 ดาว ครูไม่รู้ว่าเราอยู่ไหน แต่ถ้าใครเห็นเราจะวิ่งมาจับ · 3 ดาวขึ้นไป หนีไปไหนครูก็รู้',
  'หลังห้องน้ำข้างโรงยิมมีเอเย่นต์นะโม 6/4 ขายบ๊วยจอมพลังทั้งวัน กินแล้ววิ่งไม่เหนื่อย',
  'เข้าแถวเคารพธงชาติ 07:45 น. ทุกเช้า อย่ามาสายนะ',
  'นั่งที่โต๊ะในห้องเรียนแล้วกด E ระหว่างคาบเพื่อเข้าเรียน ได้คะแนนเก็บเป็นเงิน',
  'เก็บขยะไปขายที่ธนาคารขยะ 3R ได้ชิ้นละ 2 บาท',
  'มีใบยางทองคำ 20 ใบ ซ่อนอยู่ทั่วโรงเรียน ลองตามหาดู!',
  'ทางทิศตะวันตกของสนามคือหน้าผาบ่อลูกรังเก่า ที่เห็นในภาพสำรวจสนามฟุตบอลของโรงเรียน'
];

export function showLoading(root) {
  const s = el('div', 'screen', `<div class="load-art"></div>${LOGO}
    <div class="tip"></div><div class="loadbox"><span>กำลังโหลด</span><div class="loadbar"><i></i></div></div>`);
  s.id = 'loading';
  root.appendChild(s);
  const bar = s.querySelector('.loadbar i'), tip = s.querySelector('.tip');
  let ti = Math.floor(Math.random() * TIPS.length);
  tip.innerHTML = pic('bulb', 'in') + ' ' + TIPS[ti];
  const iv = setInterval(() => { ti = (ti + 1) % TIPS.length; tip.innerHTML = pic('bulb', 'in') + ' ' + TIPS[ti]; }, 3500);
  return {
    set(p, text) { bar.style.width = Math.round(p * 100) + '%'; if (text) tip.textContent = text; },
    done() { clearInterval(iv); s.remove(); }
  };
}

export function showTitle(root, { hasSave, onNew, onContinue, onMode, onBack, online }) {
  const s = el('div', 'screen');
  s.id = 'title';
  s.innerHTML = LOGO;
  const btns = el('div', 'title-menu');
  const mk = (label, cls, fn) => {
    const b = el('button', 'tm-item ' + cls, label);
    b.onclick = () => { G.audio.init(); G.audio.select(); fn(); };
    b.onpointerenter = () => b.focus({ preventScroll: true });
    btns.appendChild(b); return b;
  };
  if (onMode) {
    mk('เล่นออนไลน์ (10 คน)', 'primary', () => { s.remove(); onMode(true); });
    mk('เล่นคนเดียว', '', () => { s.remove(); onMode(false); });
  } else if (hasSave) mk('เล่นต่อ', 'primary', () => { s.remove(); onContinue(); });
  if (!onMode) mk(hasSave ? (onBack ? 'เริ่มเล่นใหม่' : 'เริ่มเกมใหม่') : onBack ? 'เริ่มเล่น' : 'เริ่มเกม', hasSave ? '' : 'primary', () => {
    const go = () => { s.remove(); onNew(); };
    if (!hasSave) return go();
    // asked inside the game: a page shown in a frame may not open the browser's own confirm()
    G.ui.panel(`<p>เซฟ${onBack ? (online ? 'ออนไลน์' : 'เล่นคนเดียว') : ''}เดิมจะถูกลบ (เงิน ภารกิจ ใบยางทองคำ และคะแนนที่สะสมไว้)</p>`, {
      title: 'เริ่มเกมใหม่?', name: 'newgame', pause: false,
      buttons: [{ label: 'เริ่มใหม่เลย', onClick: go }, { label: 'ยกเลิก' }]
    });
  });
  // (once it is chosen how to play, only what begins the game, and the way back: user)
  if (onBack) mk('เลือกโหมดใหม่', '', () => { s.remove(); onBack(); });
  else {
    mk('ตั้งค่า', '', () => G.ui.openSettings());
    mk('วิธีเล่น', '', () => G.ui.openHelp());
    mk('เกี่ยวกับ', '', () => G.ui.openAbout());
  }
  s.appendChild(btns);
  s.appendChild(el('div', 'title-foot', `${G.net ? '' : '<b>รีเฟรชเว็บก่อนเล่น เพื่อไม่พลาดอัปเดตใหม่</b><br>'}${G.touch ? 'เล่นแนวนอน · แนะนำให้เปิดเต็มจอ' : 'แนะนำ: เมาส์ + คีย์บอร์ด หรือจอยเกม'} · ตัวละครทั้งหมดเป็นตัวละครสมมติ · ผังโรงเรียนจำลองจากภาพดาวเทียม`));
  root.appendChild(s);
  // arrow keys / W S move through the menu like a console title screen
  s.addEventListener('keydown', (e) => {
    const items = [...btns.children], i = items.indexOf(document.activeElement);
    const d = e.key === 'ArrowDown' || e.key === 's' ? 1 : e.key === 'ArrowUp' || e.key === 'w' ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    items[(i + d + items.length) % items.length].focus();
    G.audio.click && G.audio.click();
  });
  setTimeout(() => btns.firstChild && btns.firstChild.focus(), 50);
  return s;
}

export function showCreator(root, onDone) {
  const look = { name: '', outfit: 'white', skin: 'tan', hair: 'spiky', glasses: false, sex: 'm', cls: '4/1' }, last = { m: 'spiky', f: 'bob' };
  const hair = (list, sex) => `<div class="choices" data-k="hair" data-sex="${sex}">${Object.entries(list).map(([k, n]) => `<button class="choice" data-v="${k}">${n}</button>`).join('')}</div>`;
  const s = el('div', 'screen');
  s.id = 'creator';
  const wrap = el('div', 'creator-wrap');
  const preview = el('div', 'creator-preview', '<div class="tag">สูง 171 ซม. · ลากเพื่อหมุนตัวละคร</div>');
  const form = el('div', 'panel creator-form');
  form.innerHTML = `<div class="creator-scroll"><h2>สร้างตัวละคร</h2>
    <div class="field"><label>ชื่อเล่น (แสดงในเกม)</label><input type="text" id="cr-name" maxlength="16" placeholder="เช่น บ่าวเก่ง" autocomplete="off"></div>
    <div class="field"><label>เพศ</label><div class="choices" data-k="sex">
      <button class="choice" data-v="m">ชาย</button><button class="choice" data-v="f">หญิง</button></div></div>
    <div class="field"><label>ห้องเรียน</label><div class="choices" data-k="cls">
      ${UPPER_ROOMS.map((c) => `<button class="choice" data-v="${c}">ม.${c}</button>`).join('')}</div></div>
    <div class="field"><label>ชุด</label><div class="choices" data-k="outfit">
      <button class="choice" data-v="white">ชุดนักเรียน</button><button class="choice" data-v="pe">ชุดพละ</button></div></div>
    <div class="field"><label>สีผิว</label><div class="choices" data-k="skin">
      ${Object.entries(SKIN).map(([k, c]) => `<button class="choice swatch" data-v="${k}" style="background:${c}" title="${k}"></button>`).join('')}</div></div>
    <div class="field"><label>ทรงผม</label>${hair(HAIR_CHOICES, 'm')}${hair(HAIR_GIRL, 'f')}</div>
    <div class="field"><label>แว่นตา</label><div class="choices" data-k="glasses">
      <button class="choice" data-v="0">ไม่ใส่</button><button class="choice" data-v="1">ใส่แว่น</button></div></div>
    <p style="font-size:13px;opacity:.75">ส่วนสูง 171 ซม. · นักเรียนย้ายมาใหม่</p></div>`;
  const go = el('button', 'btn primary', 'เริ่มวันแรกที่ ม.ป. ▶');
  form.appendChild(go);
  wrap.append(preview, form);
  s.appendChild(wrap);
  root.appendChild(s);
  const sync = () => {
    form.querySelectorAll('.choices').forEach((c) => {
      const k = c.dataset.k; if (c.dataset.sex) c.style.display = c.dataset.sex === look.sex ? '' : 'none';
      c.querySelectorAll('.choice').forEach((b) => b.classList.toggle('on', String(k === 'glasses' ? (look.glasses ? 1 : 0) : look[k]) === b.dataset.v));
    });
    G.player.setLook(look);
  };
  form.querySelectorAll('.choices').forEach((c) => c.querySelectorAll('.choice').forEach((b) => {
    b.onclick = () => { const k = c.dataset.k; if (k === 'sex' && b.dataset.v !== look.sex) { last[look.sex] = look.hair; look.hair = last[b.dataset.v]; }
      look[k] = k === 'glasses' ? b.dataset.v === '1' : b.dataset.v; G.creatorHead = !['outfit', 'sex', 'cls'].includes(k); G.audio.click(); sync(); };
  }));
  // drag to rotate
  let drag = null;
  preview.addEventListener('pointerdown', (e) => { drag = e.clientX; preview.setPointerCapture(e.pointerId); });
  preview.addEventListener('pointermove', (e) => { if (drag != null) { G.player.heading += (e.clientX - drag) * 0.01; drag = e.clientX; G.creatorSpin = false; } });
  preview.addEventListener('pointerup', () => { drag = null; });
  const nameIn = form.querySelector('#cr-name');
  go.onclick = () => {
    look.name = cleanName(nameIn.value) || 'นักเรียนใหม่';
    G.audio.select();
    s.remove();
    onDone(look);
  };
  sync();
  setTimeout(() => { if (!G.touch) nameIn.focus(); }, 100);
  return s;
}
