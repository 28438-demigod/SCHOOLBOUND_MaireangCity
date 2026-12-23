// ไอจี: pupils who gave the player their name for it (talk.js). Ring them up in the phone
// to ask where they are, or agree on a place on the map; then they walk there and wait.
import { G } from '../core/game.js';
import { el } from '../core/util.js';
import { saveGame } from './state.js';

// Letting go after a long press is not a tap on whatever has come under the finger by then.
function letGo() {
  const eat = (ev) => { ev.stopPropagation(); ev.preventDefault(); }, done = () => setTimeout(() => removeEventListener('click', eat, true), 60);
  addEventListener('click', eat, true);
  addEventListener('pointerup', done, { once: true }); addEventListener('pointercancel', done, { once: true });
}
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const WAIT = 260;  // seconds from the call until a friend gives up waiting
const STAY = 40;   // seconds they stay once the player has come
const COLORS = ['#ff5f6d', '#ff9a3c', '#c86bff', '#4aa3ff', '#2bb673', '#e8478b', '#7a6cff'];
const hue = (n) => COLORS[[...n.id].reduce((s, c) => s + c.charCodeAt(0), 0) % COLORS.length];
const initial = (name) => [...name.replace(/^[เแโใไ]/, '')][0];

export class Friends {
  constructor() { this.track = null; }
  has(n) { return G.state.ig.includes(n.id); }
  add(n) {
    if (this.has(n)) return;
    G.state.ig.push(n.id);
    saveGame(G.state);
    G.audio.phone();
    G.hud.notify(`📷 <b>${n.name}</b> อยู่ในไอจีของคุณแล้ว <small>เปิดมือถือ → ไอจี</small>`, 'money', 3.5);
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
    if (n.meet) { if (G.hud.waypoint && Math.hypot(G.hud.waypoint.x - n.meet.x, G.hud.waypoint.z - n.meet.z) < 2) G.hud.waypoint = null; this.drop(n); }
    if (this.track && this.track.n === n) this.track = null;
    if (n === G.npcs.follower) G.npcs.unfollow();
  }
  sub(n) { return n.def.cls != null ? n.title : 'นักเรียน ม.ป.'; }

  // ---- how they are just now
  away(n) { return !n.present || (n.goal && n.goal.type === 'hide'); }
  status(n) {
    if (n.out) return ['⚫', 'พักรักษาตัวอยู่'];
    if (n.meet) return ['🤝', 'นัดเจอกันอยู่'];
    if (this.away(n)) return ['⚪', 'ไม่ได้อยู่ที่โรงเรียน'];
    return n.state === 'sit' && G.clock.inClass() ? ['🟠', 'กำลังเรียน'] : ['🟢', 'ออนไลน์'];
  }
  // why they do not pick up, if they do not
  silent(n) {
    if (n.out || n.state === 'fall') return 'ไม่มีใครรับสาย';
    if (['brawl', 'flee', 'box'].includes(n.state) || G.time - n.hurtAt < 90) return `${n.name}ตัดสายทิ้ง น่าจะยังโกรธอยู่`;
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
    if (this.away(n)) return pick(['อยู่บ้านแล้ว ไว้เจอกันที่โรงเรียนนะ', 'หลบบ้านแล้ว พรุ่งนี้ค่อยเจอกัน']);
    const at = this.placeName(n.pos.x, n.pos.y, n.pos.z);
    this.track = { n, until: G.time + 60 };
    G.hud.waypoint = { x: n.pos.x, z: n.pos.z, y: n.pos.y }; G.hud.routeT = 0;
    return n.state === 'sit' && G.clock.inClass() ? `เรียนอยู่ที่${at} กระซิบอยู่เนี่ย` : pick([`อยู่${at}`, `ตอนนี้อยู่${at}`, `อยู่${at} มาหาได้เลย`]);
  }

  // ---- meeting
  cannot(n) {
    if (this.away(n)) return 'อยู่บ้านแล้วอะ พรุ่งนี้ค่อยนัดกันนะ';
    if (G.clock.minute > 985 || G.clock.weekend) return 'จะหลบบ้านแล้วนิ ไว้พรุ่งนี้นะ';
    if (n.scripted || G.missions.active) return 'ตอนนี้ยังไม่ว่าง เดี๋ยวค่อยโทรมาใหม่นะ';
    return null;
  }
  // where somebody can stand and wait near a spot on the map
  snap(x, z, n) {
    const nav = G.world.nav, T = G.terrain;
    const near = nav.nodes.filter((q) => q.y - T.h(q.x, q.z) < 1.1).map((q) => [Math.hypot(q.x - x, q.z - z), q]).filter(([d]) => d < 26).sort((a, b) => a[0] - b[0]).slice(0, 6);
    const from = G.npcs.nodeAt(n);
    for (const [, q] of near) if (nav.path(from, q.id)) return q;
    return null;
  }
  // agree on a place: true when it is settled, otherwise what they say to it
  meetAt(n, x, z) {
    const q = this.snap(x, z, n);
    if (!q) return 'ตรงนั้นไปไม่ถึงนะ เลือกที่อื่นที';
    if (G.clock.isSchoolTime() && !G.conduct.inCampus(q.x, q.z)) return 'ออกนอกโรงเรียนตอนนี้ไม่ได้หรอก เลือกในโรงเรียนนะ';
    for (const o of this.list) if (o !== n && o.meet && Math.hypot(o.meet.x - q.x, o.meet.z - q.z) < 1) o.meet.x += 0.9; // (not on the same spot)
    const at = this.placeName(q.x, q.y, q.z);
    n.meet = { x: q.x, y: q.y, z: q.z, node: q.id, at, until: G.time + WAIT, met: false, here: false };
    this.track = null;
    G.hud.waypoint = { x: q.x, z: q.z, y: q.y }; G.hud.routeT = 0;
    const text = pick(['โอเค เดี๋ยวไปเดี๋ยวนี้', 'ได้ ๆ เจอกันนะ', 'เออ รอแป๊บ กำลังไป']) + ` (${at})`;
    G.hud.subtitle(n.name, text, 3.5);
    return true;
  }
  drop(n, text = '') {
    n.meet = null; n.goalKey = '';
    if (text) G.hud.notify(`💬 <b>${n.name}</b>: ${text}`, '', 3.5);
  }

  update() {
    const p = G.player;
    for (const n of this.list) {
      const m = n.meet;
      if (!m) continue;
      if (n.out || n === G.npcs.follower) { n.meet = null; continue; }
      const d = Math.hypot(n.pos.x - p.pos.x, n.pos.z - p.pos.z), here = n.present && Math.hypot(n.pos.x - m.x, n.pos.z - m.z) < 1.5;
      if (here && !m.here) { m.here = true; if (d > 8) G.hud.notify(`💬 <b>${n.name}</b>: ถึงแล้วนะ อยู่${m.at}`, '', 3.5); }
      if (!m.met && here && d < 5 && Math.abs(n.pos.y - p.pos.y) < 1.8 && !p.vehicle) {
        m.met = true; m.until = G.time + STAY;
        n.model.set('wave', true); setTimeout(() => n.model.set('wave', false), 1400);
        const text = pick(['มาแล้ว ๆ มีไหรหรือ?', 'ว่าไง นัดมาทำไหร', 'ทางนี้ ๆ!']);
        n.talkT = 3; n.say(text); G.hud.subtitle(n.name, text, 3);
        if (G.hud.waypoint && Math.hypot(G.hud.waypoint.x - m.x, G.hud.waypoint.z - m.z) < 2) G.hud.waypoint = null;
      }
      if (G.time > m.until || (m.met && d > 30)) this.drop(n, m.met ? '' : 'รอไม่ไหวแล้ว ไปก่อนนะ');
    }
    if (this.track && (G.time > this.track.until || !this.track.n.present)) this.track = null;
  }
  // friends on the map: those who are waiting, and the one who has just said where they are
  blips(out) {
    for (const n of this.list) if (n.meet && n.present) out.push({ x: n.pos.x, y: n.pos.y, z: n.pos.z, color: '#ff8ad1', icon: '🤝' });
    if (this.track && !this.track.n.meet) { const q = this.track.n.pos; out.push({ x: q.x, y: q.y, z: q.z, color: '#ff8ad1', icon: initial(this.track.n.name) }); }
  }

  // ---- the app
  avatar(n, big = false) { return `<span class="ig-av${big ? ' big' : ''}"><i style="background:${hue(n)}">${initial(n.name)}</i></span>`; }
  // `ui`: { body, setItems(list), close } from the phone (menus.js)
  // Tap a name to ring them up; hold it down (or right click, or →) for what else can be done.
  page(ui) {
    const { body } = ui, all = this.list;
    body.innerHTML = `<div class="ig-head"><b>ไอจี</b><small>${all.length ? 'แตะ = โทร · กดค้าง = ตัวเลือก' : '0 คน'}</small></div>`;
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
    G.audio.phone();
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
        ['🤝 <b>นัดเจอกัน</b> <small>เลือกจุดบนแผนที่</small>', () => { const no = this.cannot(n); if (no) { say(no); return; } ui.close(); this.choose(n); }],
        bye
      ]);
      const map = l.children[1];
      map.style.display = 'none';
    }, 1300);
  }
  choose(n) {
    G.ui.openMap({
      title: `นัดเจอ <b>${n.name}</b> ที่ไหนดี?`,
      pick: (w) => { const r = this.meetAt(n, w.x, w.z); if (r === true) { G.audio.success(); return true; } G.audio.back(); return r; }
    });
  }
}
