// ไอจี: pupils who gave the player their name for it (talk.js), ten at the most, and
// five more for every 100 baht paid in the app. Ring them up in the phone to ask where they are, or to challenge them to a boxing match (bout.js).
import { pic } from '../ui/icons.js';
import { G } from '../core/game.js';
import { el } from '../core/util.js';
import { saveGame } from './state.js';
import { boxes } from './bout.js';

// Letting go after a long press is not a tap on whatever has come under the finger by then.
function letGo() {
  const eat = (ev) => { ev.stopPropagation(); ev.preventDefault(); }, done = () => setTimeout(() => removeEventListener('click', eat, true), 60);
  addEventListener('click', eat, true);
  addEventListener('pointerup', done, { once: true }); addEventListener('pointercancel', done, { once: true });
}
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const MOST = 10, MORE = 5, PRICE = 100; // friends there is room for; how many places are sold at a time, and for how much (user)
const COLORS = ['#ff5f6d', '#ff9a3c', '#c86bff', '#4aa3ff', '#2bb673', '#e8478b', '#7a6cff'];
const hue = (n) => COLORS[[...n.id].reduce((s, c) => s + c.charCodeAt(0), 0) % COLORS.length];
const initial = (name) => [...name.replace(/^[เแโใไ]/, '')][0];

export class Friends {
  constructor() { this.track = null; }
  has(n) { return G.state.ig.includes(n.id); }
  get most() { return MOST + (G.state.igMore || 0); }
  get full() { return this.list.length >= this.most; } // (an old save may still name somebody who is no longer in the game)
  add(n) {
    if (this.has(n) || this.full) return;
    G.state.ig.push(n.id);
    saveGame(G.state);
    G.audio.message();
    G.hud.notify(`📷 <b>${n.name}</b> อยู่ในไอจีของคุณแล้ว (${this.list.length}/${this.most}) <small>เปิดมือถือ → ไอจี</small>`, 'money', 3.5);
  }
  fav(n) { return G.state.igFav.includes(n.id); }
  // the favourites first, the one added last at the top
  get list() { const s = G.state, top = s.igFav.filter((id) => s.ig.includes(id)); return [...top, ...s.ig.filter((id) => !top.includes(id))].map((id) => G.npcs.get(id)).filter(Boolean); }
  setFav(n, on) {
    G.state.igFav = G.state.igFav.filter((id) => id !== n.id);
    if (on) G.state.igFav.unshift(n.id);
    saveGame(G.state);
  }
  remove(n) {
    G.state.ig = G.state.ig.filter((id) => id !== n.id);
    this.setFav(n, false);
    if (this.track && this.track.n === n) this.track = null;
  }
  sub(n) { const t = n.title.split(' · ')[1]; return /^ม\./.test(n.title) && t ? t : 'นักเรียน ม.ป.'; } // (the class stands in the name)

  // ---- how they are just now
  riding(n) { return G.joyride.n === n && !!G.joyride.at; } // กีกี้ on the yellow scooter
  away(n) { return !n.present || (n.goal && n.goal.type === 'hide'); }
  inLesson(n) { return n.state === 'sit' && G.clock.inClass() && (n.goalKey || '').startsWith('seat:'); } // (not at the tables outside)
  status(n) {
    if (n.out) return ['⚫', 'พักรักษาตัวอยู่'];
    if (this.riding(n)) return ['🛵', 'ขี่รถวนรอบโรงเรียน'];
    if (this.away(n)) return ['⚪', 'ไม่ได้อยู่ที่โรงเรียน'];
    return this.inLesson(n) ? ['🟠', 'กำลังเรียน'] : ['🟢', 'ออนไลน์'];
  }
  // why they do not pick up, if they do not
  silent(n) {
    if (n.out || n.state === 'fall') return 'ไม่มีใครรับสาย';
    if (['brawl', 'flee', 'box'].includes(n.state) || G.time - n.hurtAt < 90) return `${n.name} ตัดสายทิ้ง น่าจะยังโกรธอยู่`;
    return null;
  }
  // the name of a place: a room and its building, or whatever is near
  placeName(x, y, z) {
    const r = G.activities.roomAt({ x, y, z });
    if (r && r.name) return r.buildingName && r.buildingName !== r.name ? `${r.name} ${r.buildingName}${r.floor ? ' ชั้น ' + (r.floor + 1) : ''}` : r.name;
    let best = '', bd = 45;
    const see = (name, bx, bz, size = 0) => { const d = Math.max(0, Math.hypot(bx - x, bz - z) - size); if (name && d < bd) { bd = d; best = name; } };
    for (const l of G.world.map.labels) see(l.text, l.x, l.z, l.text === 'สนามฟุตบอล' ? 22 : 2);
    for (const b of G.world.buildings) see(b.name, b.x, b.z, Math.min(b.hx, b.hz));
    return best ? (bd < 5 ? best : 'แถว' + best) : 'บนถนนหน้าโรงเรียน';
  }
  where(n) {
    const J = G.joyride;
    if (this.riding(n)) { this.track = null; G.hud.waypoint = { x: J.v.pos.x, z: J.v.pos.z, y: J.v.pos.y }; G.hud.routeT = 0; return `ขี่รถวนอยู่ ตอนนี้อยู่${this.placeName(J.v.pos.x, J.v.pos.y, J.v.pos.z)} เดี๋ยวก็กลับไปที่ศาลาเก่า`; }
    if (this.away(n)) return pick(['อยู่บ้านแล้ว ไว้เจอกันที่โรงเรียนนะ', 'หลบบ้านแล้ว พรุ่งนี้ค่อยเจอกัน']);
    const at = G.npcs.skits.inDrain(n) ? n.trip.q.place + ' อย่าถามว่าลงมาได้ไง' : this.placeName(n.pos.x, n.pos.y, n.pos.z);
    this.track = { n, until: G.time + 60 };
    G.hud.waypoint = { x: n.pos.x, z: n.pos.z, y: n.pos.y }; G.hud.routeT = 0;
    return this.inLesson(n) ? `เรียนอยู่ที่${at} กระซิบอยู่เนี่ย` : pick([`อยู่${at}`, `ตอนนี้อยู่${at}`, `อยู่${at} มาหาได้เลย`]);
  }

  // why they will not come to the ring just now
  cannot(n) {
    const p = G.player;
    if (this.riding(n)) return 'ขี่รถอยู่ รอให้จอดก่อนดิ';
    if (this.away(n)) return 'อยู่บ้านแล้วอะ พรุ่งนี้ค่อยว่ากัน';
    if (G.conduct.stars) return 'ครูไล่ตามอยู่ไม่ใช่หรือ หนีให้รอดก่อนเถอะ';
    if (p.vehicle || p.mount || p.climb || p.roll || !p.control) return 'จอดรถให้ดีก่อน แล้วค่อยโทรมาท้า';
    if (n.scripted) return 'ตอนนี้ยังไม่ว่าง เดี๋ยวค่อยโทรมาใหม่นะ';
    return null;
  }

  update() { if (this.track && (G.time > this.track.until || !this.track.n.present)) this.track = null; }
  // on the map: the one who has just said where they are
  blips(out) {
    if (this.track) { const q = this.track.n.pos; out.push({ x: q.x, y: q.y, z: q.z, color: '#ff8ad1', icon: initial(this.track.n.name) }); }
  }

  // ---- the app
  avatar(n, big = false) { return `<span class="ig-av${big ? ' big' : ''}"><i style="background:${hue(n)}">${initial(n.name)}</i></span>`; }
  // `ui`: { body, setItems(list), close } from the phone (menus.js)
  // Tap a name to ring them up; hold it down (or right click, or →) for what else can be done.
  page(ui) {
    const { body } = ui, all = this.list;
    body.innerHTML = `<div class="ig-head"><b>ไอจี</b><small>${`${all.length}/${this.most} คน${all.length ? ' · แตะ = โทร · กดค้าง = ตัวเลือก' : ''}`}</small></div>`;
    const l = el('div', 'plist');
    const rows = all.map((n) => {
      const [dot, text] = this.status(n), e = el('div', 'pitem ig-row', `${this.avatar(n)}<span class="who"><b>${this.fav(n) ? '<i class="fav">⭐</i> ' : ''}${n.name}</b><small>${this.sub(n)} · ${dot} ${text}</small></span><span class="call">📞</span>`);
      const more = e.more = () => this.options(n, ui, e, rows);
      let hold = 0, x = 0, y = 0, was = false;
      const stop = () => { clearTimeout(hold); e.classList.remove('press'); };
      e.addEventListener('pointerdown', (ev) => { was = false; if (ev.button) return; x = ev.clientX; y = ev.clientY; stop(); e.classList.add('press'); hold = setTimeout(() => { was = true; stop(); if (e.isConnected) { letGo(); if (navigator.vibrate) try { navigator.vibrate(18); } catch (_) {} more(); } }, 430); });
      e.addEventListener('pointermove', (ev) => { if (Math.hypot(ev.clientX - x, ev.clientY - y) > 10) stop(); });
      for (const t of ['pointerup', 'pointercancel', 'pointerleave']) e.addEventListener(t, stop);
      e.addEventListener('contextmenu', (ev) => { ev.preventDefault(); if (!was) { was = true; stop(); if (ev.pointerType === 'touch') letGo(); more(); } });
      e.onclick = () => { if (was) { was = false; return; } this.call(n, ui); };
      l.appendChild(e);
      return e;
    });
    if (!rows.length) l.appendChild(el('div', 'pitem', 'ยังไม่มีเพื่อนในไอจี<br><small>ไปคุยกับเพื่อนนักเรียน แล้วเลือก <b>ขอไอจี</b> ชื่อเขาจะมาอยู่ตรงนี้</small>'));
    const add = el('div', 'pitem ig-buy');
    const label = () => { add.classList.remove('sure'); add.innerHTML = `${pic('plus', 'in')} <b>เพิ่มพื้นที่เพื่อน ${MORE} คน</b><span class="price">฿${PRICE}</span>`; };
    label();
    add.onclick = () => {
      const s = G.state;
      if (s.money < PRICE) { G.audio.fail(); add.innerHTML = `เงินไม่พอ <small>มี ฿${Math.floor(s.money)} ต้องใช้ ฿${PRICE}</small>`; setTimeout(label, 1600); return; }
      if (!add.classList.contains('sure')) { G.audio.click(); add.classList.add('sure'); add.innerHTML = `กดอีกครั้งเพื่อจ่าย <b>฿${PRICE}</b>`; return; }
      s.money -= PRICE; s.igMore = (s.igMore || 0) + MORE; saveGame(s); G.audio.cash(); const top = ui.body.scrollTop;
      G.hud.notify(`📷 เพิ่มพื้นที่เพื่อนแล้ว เป็น <b>${this.most} คน</b>`, 'money', 3); this.page(ui); ui.body.scrollTop = top;
    };
    if (this.full) { l.prepend(add); rows.unshift(add); } else { l.appendChild(add); rows.push(add); }
    body.appendChild(l);
    ui.setItems(rows, 'ig');
  }
  // under the name that was held down: favourite, delete
  options(n, ui, row, rows) {
    G.audio.select();
    const old = ui.body.querySelector('.ig-more'), same = old && old.previousSibling === row;
    if (old) old.remove();
    ui.body.querySelectorAll('.ig-row.open').forEach((e) => e.classList.remove('open'));
    if (same) { ui.setItems(rows, 'ig', rows.indexOf(row)); return; }
    const m = el('div', 'ig-more'), on = this.fav(n), f = el('div', 'pitem', on ? '☆ เอาออกจากรายการโปรด' : '⭐ รายการโปรด'), d = el('div', 'pitem del', '🗑️ ลบเพื่อน');
    f.onclick = () => { G.audio.success(); this.setFav(n, !on); this.page(ui); if (!on) ui.body.scrollTop = 0; };
    let sure = false;
    d.onclick = () => {
      if (!sure) { sure = true; G.audio.click(); d.innerHTML = `กดอีกครั้งเพื่อลบ <b>${n.name}</b>`; d.classList.add('sure'); return; }
      G.audio.back(); this.remove(n); saveGame(G.state); this.page(ui);
      G.hud.notify(`ลบ <b>${n.name}</b> ออกจากไอจีแล้ว`, '', 2.5);
    };
    m.append(f, d);
    row.classList.add('open'); row.after(m);
    m.scrollIntoView({ block: 'nearest' });
    ui.setItems([f, d], 'ig-more');
  }
  call(n, ui) {
    const { body } = ui;
    G.audio.ring();
    body.innerHTML = `<div class="ig-call">${this.avatar(n, true)}<div><b>${n.name}</b><small class="st">กำลังโทร...</small></div></div><div class="ig-ans ans"></div>`;
    const st = body.querySelector('.st'), ans = body.querySelector('.ans'), l = el('div', 'plist');
    body.appendChild(l);
    const token = this.token = {}, live = () => this.token === token && body.isConnected && body.contains(l);
    const say = (t) => { ans.textContent = `“${t}”`; G.audio.click(); };
    const rows = (list) => {
      l.innerHTML = '';
      ui.setItems(list.map(([html, run]) => { const e = el('div', 'pitem', html); e.onclick = run; l.appendChild(e); return e; }), 'ig-call');
    };
    const bye = ['🔴 <b>วางสาย</b>', () => { this.token = null; G.audio.back(); this.page(ui); }];
    rows([bye]);
    setTimeout(() => {
      if (!live()) return;
      const no = this.silent(n);
      if (no) { st.textContent = no; G.audio.back(); return; }
      st.textContent = 'กำลังคุยสาย';
      say(pick(['ฮัลโหล ว่าไง?', 'ว่าไงเพื่อน', 'โทรมามีไหรหรือ?']));
      rows([
        ['📍 <b>อยู่ไหน?</b>', () => { const t = this.where(n); say(t); if (this.track && this.track.n === n) map.style.display = ''; }],
        ['🗺️ <b>ดูบนแผนที่</b>', () => { ui.close(); G.ui.openMap(); }],
        ...(boxes(n) ? [['🥊 <b>ท้าชกมวย</b>', () => {
          const no = this.cannot(n) || G.bout.refusal(n);
          say(no || G.bout.dare(n));
          if (!no) rows([['🥊 <b>ขึ้นสังเวียน</b>', () => { this.token = null; ui.close(); G.bout.accept(n); }], ['🏃 <b>หนี</b>', () => { say(G.bout.ran()); rows([bye]); }]]);
        }]] : []),
        bye
      ]);
      const map = l.children[1];
      map.style.display = 'none';
    }, 1300);
  }
}
