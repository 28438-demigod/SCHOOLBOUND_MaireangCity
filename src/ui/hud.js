// HUD: radar minimap, clock/money/stars, prompts, subtitles, notifications,
// banners, speech bubbles, speedometer and the full-screen map.
import * as THREE from 'three';
import { G } from '../core/game.js';
import { el, fmtMoney, clamp, drawl, lisp } from '../core/util.js';
import { MAP as BOUNDS } from '../world/campus.js';
import { DAYS, DAY_COLORS } from '../game/clock.js';
import { FONT } from '../world/textures.js';
import { WEAPONS } from '../entities/arms.js';
import { ICONS, pic, paint, art } from './icons.js';

const MAP_SCALE = 2; // px per metre for the pre-rendered map
const WAY_VIEW = { x0: -150, x1: 1420, z0: -1400, z1: 190 }; // (all the way to the player's house)
const SCHOOL_VIEW = { x0: -112, x1: 112, z0: -142, z1: 100 };
const proj = new THREE.Vector3();

// a slow speaker: the rest of the words are not there yet (whole letters with their vowels and tone marks)
const LISP = new Set(['ครูพิณ', 'ครูแต๋น']);
const slowly = (sp) => { const l = sp.text.match(/.[\u0e31\u0e34-\u0e3a\u0e47-\u0e4e]*/gu) || []; return l.slice(0, Math.ceil((sp.dur - sp.t) * 9) + 7).join(''); };
export class HUD {
  constructor(root) {
    this.root = el('div', '', '');
    this.root.id = 'hud';
    root.appendChild(this.root);
    const h = this.root;
    this.stinkEl = el('div', 'stink'); h.appendChild(this.stinkEl);
    this.radarWrap = el('div', 'radar-wrap');
    this.radar = el('div', 'radar');
    this.radarCanvas = document.createElement('canvas');
    this.radarCanvas.width = this.radarCanvas.height = 256;
    this.radar.appendChild(this.radarCanvas);
    this.radarWrap.appendChild(this.radar);
    const bars = el('div', 'bars');
    this.hpBar = el('div', 'bar hp', '<i></i>');
    this.stBar = el('div', 'bar st', '<i></i>');
    bars.append(this.hpBar, this.stBar);
    this.radarWrap.classList.add('interactive');
    this.radarWrap.addEventListener('click', () => G.ui.openMap());
    h.appendChild(this.radarWrap);

    this.tr = el('div', 'topright');
    this.clockEl = el('div', 'clock');
    this.dayEl = el('div', 'dayline thin-outline');
    this.periodEl = el('div', 'periodline thin-outline');
    this.moneyEl = el('div', 'money');
    this.starsEl = el('div', 'stars');
    for (let i = 0; i < 5; i++) this.starsEl.appendChild(el('span', 's', '★'));
    this.conductEl = el('div', 'conduct thin-outline');
    this.armEl = el('div', 'armline');
    this.tr.append(this.clockEl, this.moneyEl, bars, this.starsEl, this.dayEl, this.periodEl, this.conductEl, this.armEl);
    h.appendChild(this.tr);

    this.objEl = el('div', 'objective outline hidden');
    this.subEl = el('div', 'subtitle outline hidden');
    this.promptEl = el('div', 'prompt hidden');
    this.cross = el('div', 'crosshair');
    this.notifyEl = el('div', 'notify-stack');
    this.timerEl = el('div', 'timer outline hidden');
    this.speedo = el('div', 'speedo outline hidden');
    this.bannerEl = el('div', 'banner hidden');
    this.bubbles = el('div', 'bubbles');
    this.dmg = el('div', 'dmgflash');
    this.fadeEl = el('div', 'fade');
    h.append(this.bubbles, this.objEl, this.subEl, this.promptEl, this.cross, this.notifyEl, this.timerEl, this.speedo, this.bannerEl, this.dmg);
    root.appendChild(this.fadeEl);
    this.bubblePool = [];
    this.subT = 0; this.bannerT = 0;
    this.lastMoney = null;
    this.mapCanvas = null;
    this.blips = [];      // {x,z,y,color,label,icon,kind}
    this.waypoint = null;
    this.route = null; this.routeT = 0;
    this.visible = true;
  }

  // -------------------------------------------------------- messaging --
  notify(html, kind = '', time = 3.5) {
    const n = el('div', 'notify ' + kind, html);
    this.notifyEl.appendChild(n);
    while (this.notifyEl.children.length > 4) this.notifyEl.removeChild(this.notifyEl.firstChild);
    setTimeout(() => { n.style.transition = 'opacity .4s'; n.style.opacity = '0'; setTimeout(() => n.remove(), 450); }, time * 1000);
  }
  objective(html) {
    if (!html) { this.objEl.classList.add('hidden'); this.objText = ''; return; }
    this.objText = html;
    this.objEl.innerHTML = art(html);
    this.objEl.classList.remove('hidden');
  }
  subtitle(who, text, time = 3.5) {
    this.subEl.innerHTML = (who ? `<span class="who">${who}:</span> ` : '') + art(text);
    this.subEl.classList.remove('hidden');
    this.subT = time;
    // whoever says it has the white bubble over their head as well, as long as the words stand below
    let words = text.replace(/\s*<span class="skip">.*$/, ''), v = this.voice, n = who && words && G.npcs && who !== G.state.name ? G.npcs.speaker(who) : null;
    if (n && n.name !== who) { who = n.name; this.subEl.querySelector('.who').textContent = who + ':'; } // (with the class)
    const dull = who !== G.state.name && (n ? n.def.lisp : LISP.has(who)); if (dull) { const t = lisp(words); this.subEl.innerHTML = `<span class="who">${who}:</span> ` + art(text.replace(words, () => t)); words = t; }
    if (n && n.def.slow) { const t = drawl(words); this.subEl.innerHTML = `<span class="who">${who}:</span> ` + text.replace(words, t); words = t; this.subT = time = Math.max(time, t.length * 0.13 + 1.5); }
    if (v && v.n.speech === v.speech && !(v.n === n && v.speech.text === words)) v.n.speech = null;
    if (n && !(n.speech && n.speech.text === words)) n.say(words, time);
    this.voice = n ? { n, speech: n.speech } : null;
    if (n) { // on a phone the little map and the row of buttons are at the top: the bubble goes between and under them
      const map = this.radarWrap.getBoundingClientRect(), row = G.touchUI && G.touchUI.btns && G.touchUI.btns.pause, r = row && row.getBoundingClientRect();
      this.room = { left: map.width && map.top < innerHeight * 0.3 ? map.right : 0, row: r && r.width ? r : null };
    }
  }
  banner(big, small = '', { fail = false, time = 3 } = {}) {
    this.bannerEl.innerHTML = `<div class="big${fail ? ' fail' : ''}">${art(big)}</div>${small ? `<div class="small outline">${art(small)}</div>` : ''}`;
    this.bannerEl.classList.remove('hidden');
    this.bannerEl.style.animation = 'none'; void this.bannerEl.offsetWidth; this.bannerEl.style.animation = '';
    this.bannerT = time;
  }
  timer(sec, warn = false) {
    if (sec == null) { this.timerEl.classList.add('hidden'); return; }
    const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
    this.timerEl.textContent = `${m}:${String(s).padStart(2, '0')}`;
    this.timerEl.classList.toggle('warn', warn);
    this.timerEl.classList.remove('hidden');
  }
  fade(on) { this.fadeEl.classList.toggle('on', on); }
  // a cut: black at once, for `sec`, then the new place comes up
  cut(sec = 0.2) {
    const e = this.fadeEl, up = 0.14;
    if (e.animate) this.cutting = e.animate([{ opacity: 1 }, { opacity: 1, offset: sec / (sec + up) }, { opacity: 0 }], (sec + up) * 1000);
  }
  flashDamage() { this.dmg.classList.remove('on'); void this.dmg.offsetWidth; this.dmg.classList.add('on'); }
  flashStars() { this.starsEl.classList.remove('pop'); void this.starsEl.offsetWidth; this.starsEl.classList.add('pop'); }
  setVisible(v) { this.visible = v; this.root.style.display = v ? '' : 'none'; }

  // ------------------------------------------------------------ update --
  update(dt) {
    const p = G.player, st = G.state, clock = G.clock;
    if (!p) return;
    this.clockEl.textContent = clock.hhmm;
    const ph = clock.phase();
    this.dayEl.innerHTML = `<span style="color:${DAY_COLORS[clock.dow]}">●</span> วัน${DAYS[clock.dow]}${clock.net ? '' : ` · วันที่ ${clock.day + 1}`}`;
    const subj = clock.subject();
    this.periodEl.textContent = ph.name + (subj ? ' · ' + subj : clock.free() ? ' · ว่าง' : '');
    if (st.money !== this.lastMoney) {
      if (this.lastMoney != null) {
        const d = st.money - this.lastMoney;
        this.notify(`${d > 0 ? '+' : '−'}${fmtMoney(Math.abs(d))}`, d > 0 ? 'money' : 'bad', 2);
      }
      this.lastMoney = st.money;
      this.moneyEl.textContent = fmtMoney(st.money);
    }
    const c = G.conduct;
    [...this.starsEl.children].forEach((s, i) => s.classList.toggle('on', i < c.stars));
    this.starsEl.classList.toggle('flash', c.stars > 0 && !c.seen);
    this.starsEl.style.display = c.stars > 0 ? '' : 'none';
    this.conductEl.textContent = `ความประพฤติ ${st.conduct}/100`;
    const arm = G.arms.inHand(), load = WEAPONS[arm].load, armHtml = pic(WEAPONS[arm].icon) + (load ? `<span><b${st[load] ? '' : ' class="no"'}>${st[load]}</b></span>` : '');
    if (armHtml !== this._arm) { this._arm = armHtml; this.armEl.innerHTML = armHtml; }
    this.hpBar.firstChild.style.width = p.health + '%';
    this.hpBar.classList.toggle('low', p.health < 25);
    this.stBar.firstChild.style.width = p.stamina + '%';
    this.stBar.classList.toggle('pep', p.pep > 0);

    if (this.subT > 0) { this.subT -= dt; if (this.subT <= 0) this.subEl.classList.add('hidden'); }
    if (this.bannerT > 0) { this.bannerT -= dt; if (this.bannerT <= 0) this.bannerEl.classList.add('hidden'); }

    // interaction prompt
    const cur = G.interact.current, ball = G.sports && !p.vehicle ? G.sports.canUse(p) : null;
    if ((cur || ball) && !G.touch) {
      this.promptEl.innerHTML = ball === 'shoot' || !cur ? `<kbd>คลิกซ้าย</kbd> ${{ shoot: 'ชู้ตบาส', kick: 'เตะบอล', bump: 'ตีวอลเลย์', spike: 'ตบวอลเลย์' }[ball]}` : `<kbd>E</kbd> ${cur.icon ? pic(cur.icon, 'in') + ' ' : ''}${cur.label}`;
      this.promptEl.classList.remove('hidden');
    } else if (p.lookedAway && !G.touch) {
      this.promptEl.innerHTML = '<kbd>B</kbd> มองไปข้างหน้า';
      this.promptEl.classList.remove('hidden');
    } else this.promptEl.classList.add('hidden');
    this.cross.style.display = (p.mode === 'fp' || load) && !p.vehicle && !G.cutCam ? '' : 'none';
    this.cross.classList.toggle('aim', !!load);

    // speedometer
    if (p.vehicle) {
      this.speedo.innerHTML = `${Math.round(Math.abs(p.vehicle.speed) * 3.6)}<small>กม./ชม. · ${p.vehicle.broken ? pic('spanner', 'in') + ' พังแล้ว' : p.vehicle.cond < 99 ? pic('spanner', 'in') + ' สภาพ ' + Math.ceil(p.vehicle.cond) + '%' : p.vehicle.name}</small>`;
      this.speedo.classList.remove('hidden');
    } else this.speedo.classList.add('hidden');

    this.updateBubbles();
    this.drawRadar(dt);
  }

  updateBubbles() {
    const cam = G.camera;
    const list = G.npcs ? G.npcs.speechList() : [], v = this.voice, lead = v && v.n.speech === v.speech ? v.n : null; // (lead: the one the player is talking with)
    if (lead) list.sort((a, b) => (b === lead) - (a === lead));
    const W = innerWidth, H = innerHeight, menu = lead && G.talk && G.talk.left != null ? G.talk.left : W;
    let used = 0;
    for (const n of list) {
      if (used >= 4) break;
      const d = n.pos.distanceTo(cam.position);
      if (d > (n.def.loud ? 32 : 20)) continue;
      proj.set(n.pos.x, n.pos.y + n.model.H + 0.35, n.pos.z).project(cam);
      if (proj.z > 1 || Math.abs(proj.x) > 1.1 || (Math.abs(proj.y) > 1.1 && n !== lead)) continue;
      let b = this.bubblePool[used];
      if (!b) { b = el('div', 'bubble'); this.bubbles.appendChild(b); this.bubblePool.push(b); }
      const html = `<b>${n.name}</b>${n.def.slow ? slowly(n.speech) : n.speech.text}`, s = clamp(8 / d, 0.65, 1.1) * (n.def.loud ? 1.25 : 1), at = (proj.x * 0.5 + 0.5) * W;
      let x = at, y = (-proj.y * 0.5 + 0.5) * H, right = menu, wide = 220, top = 6;
      if (n === lead) { // all of it on the screen, and beside the list of answers, not under it
        const { left, row } = this.room;
        if (this.root.classList.contains('cine')) top += H * 0.09;
        if (row && left && row.left - left > 200) right = Math.min(right, row.left); else if (row) top = Math.max(top, row.bottom + 4);
        wide = Math.min(wide, Math.floor((right - left - 12) / s));
      }
      b.style.display = '';
      if (b._h !== html || b._m !== wide) { b.innerHTML = html; b._h = html; b._m = wide; b.style.maxWidth = `${wide}px`; b._w = b.offsetWidth; b._t = b.offsetHeight; }
      if (n === lead) {
        const half = b._w * s / 2 + 6;
        x = Math.max(this.room.left + half, Math.min(x, right - half)); y = clamp(y, b._t * s + top, Math.max(b._t * s + top, H * 0.6));
      }
      b.style.setProperty('--tail', `${clamp((at - x) / s, 14 - b._w / 2, b._w / 2 - 14)}px`);
      b.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%) scale(${s})`;
      used++;
    }
    for (let i = used; i < this.bubblePool.length; i++) this.bubblePool[i].style.display = 'none';
  }

  // --------------------------------------------------------------- map --
  buildMapCanvas() {
    const W = (BOUNDS.x1 - BOUNDS.x0) * MAP_SCALE, H = (BOUNDS.z1 - BOUNDS.z0) * MAP_SCALE;
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const g = c.getContext('2d');
    const tx = (x) => (x - BOUNDS.x0) * MAP_SCALE, tz = (z) => (z - BOUNDS.z0) * MAP_SCALE;
    g.fillStyle = '#4f7a3f'; g.fillRect(0, 0, W, H);
    // plantation texture
    g.fillStyle = 'rgba(30,70,30,.35)';
    for (let x = 0; x < W; x += 12) for (let y = (x / 12) % 2 ? 6 : 0; y < H; y += 12) g.fillRect(x, y, 4, 4);
    const world = G.world;
    // campus ground (lighter)
    const cam = world.campus;
    g.fillStyle = '#7fa860';
    g.beginPath(); g.moveTo(tx(cam.x0), tz(cam.z0)); g.lineTo(tx(cam.x1), tz(cam.z0));
    for (let x = cam.x1; x >= cam.x0; x -= 4) g.lineTo(tx(x), tz(cam.zAt(x)));
    g.closePath(); g.fill();
    for (const p of world.map.polys) {
      g.fillStyle = p.color;
      g.beginPath(); p.pts.forEach(([x, z], i) => (i ? g.lineTo(tx(x), tz(z)) : g.moveTo(tx(x), tz(z)))); g.closePath(); g.fill();
    }
    for (const l of world.map.lines) {
      g.strokeStyle = l.color; g.lineWidth = l.width * MAP_SCALE; g.lineJoin = 'round'; g.lineCap = 'round';
      g.beginPath(); l.pts.forEach(([x, z], i) => (i ? g.lineTo(tx(x), tz(z)) : g.moveTo(tx(x), tz(z)))); g.stroke();
    }
    for (const b of world.buildings) {
      g.save(); g.translate(tx(b.x), tz(b.z)); g.rotate(-b.rot);
      g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(-b.hx * MAP_SCALE + 2, -b.hz * MAP_SCALE + 2, b.hx * 2 * MAP_SCALE, b.hz * 2 * MAP_SCALE);
      g.fillStyle = b.color; g.fillRect(-b.hx * MAP_SCALE, -b.hz * MAP_SCALE, b.hx * 2 * MAP_SCALE, b.hz * 2 * MAP_SCALE);
      g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 1.5; g.strokeRect(-b.hx * MAP_SCALE, -b.hz * MAP_SCALE, b.hx * 2 * MAP_SCALE, b.hz * 2 * MAP_SCALE);
      g.restore();
    }
    this.mapCanvas = c;
    this.mapTx = tx; this.mapTz = tz;
  }

  // the road on to ทานพอ and its market, off the edge of the drawn map: what lies near `by` only, if given
  drawWay(g, to, k, by = null) {
    const P = G.terrain.way.pts, near = (x, z, d) => !by || (Math.abs(x - by.x) < d && Math.abs(z - by.z) < d), bar = (x0, z0, x1, z1) => { const [a, b] = to(x0, z0), [c, d] = to(x1, z1); g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); };
    if (by && by.x < 250) return;
    g.lineJoin = 'round'; g.lineCap = 'round'; g.strokeStyle = '#5a5a60'; g.lineWidth = Math.max(8 * k, 3);
    for (let i = 0; i < P.length - 1; i += 3) { const a = P[i], b = P[Math.min(P.length - 1, i + 3)]; if (near(a[0], a[1], 190)) bar(a[0], a[1], b[0], b[1]); }
    g.lineCap = 'butt';
    for (const q of G.world.map.blocks) if (near(q.x, q.z, 150)) { g.strokeStyle = q.color; g.lineWidth = q.d * k; bar(q.x - q.hx * q.c, q.z + q.hx * q.s, q.x + q.hx * q.c, q.z - q.hx * q.s); }
  }

  drawRadar(dt) {
    if (!this.mapCanvas) this.buildMapCanvas();
    const cv = this.radarCanvas, g = cv.getContext('2d');
    const S = cv.width, R = S / 2;
    const p = G.player;
    const pos = p.vehicle ? p.vehicle.pos : p.pos;
    const zoom = p.vehicle ? 1.0 : 1.5;  // radar px per map px
    const yaw = G.cutCam ? 0 : p.yaw;
    g.fillStyle = '#3d5f33'; g.fillRect(0, 0, S, S);
    g.save();
    g.translate(R, R);
    // map rotates so that the camera direction is up
    g.rotate(Math.PI + yaw);
    g.scale(zoom, zoom);
    g.drawImage(this.mapCanvas, -this.mapTx(pos.x), -this.mapTz(pos.z));
    this.drawWay(g, (x, z) => [(x - pos.x) * MAP_SCALE, (z - pos.z) * MAP_SCALE], MAP_SCALE, pos);
    g.restore();
    // route line to waypoint
    const toR = (x, z) => {
      const dx = (x - pos.x) * MAP_SCALE * zoom, dz = (z - pos.z) * MAP_SCALE * zoom;
      const a = Math.PI + yaw, c = Math.cos(a), s = Math.sin(a);
      return [R + dx * c - dz * s, R + dx * s + dz * c];
    };
    this.routeT -= dt;
    if (this.waypoint && Math.hypot(this.waypoint.x - pos.x, this.waypoint.z - pos.z) < 5 && Math.abs((this.waypoint.y || pos.y) - pos.y) < 4) { this.waypoint = null; this.routeT = 0; } // (there: the pin has done its work)
    let target = this.waypoint || this.objTarget;
    if (target && this.routeT <= 0) { const W = G.terrain.way, past = (q) => (W.at(q.x, q.z)?.s ?? 0) > W.gate; if (past(target) !== past(pos)) { const s = G.farm.stop.stand; target = { x: s[0], y: s[1], z: s[2] }; } } // (past the shut road one goes with ลุงอูด: to them)
    if (target && this.routeT <= 0) {
      this.routeT = 1;
      const nav = G.world.nav, W = G.terrain.way, far = (q) => { const k = W.at(q.x, q.z); return k && k.s > 30 ? k.s : 0; };
      const from = far(pos), to = far(target), A = from && !to ? { x: W.pts[0][0], y: 0, z: W.pts[0][1] } : pos, Z = to && !from ? { x: W.pts[0][0], y: 0, z: W.pts[0][1] } : target;
      let way = []; if (from || to) { const d = from < to ? 1 : -1; for (let s = from; (to - s) * d > 0; s += d * 16) { const q = W.point(s); way.push([q.x, q.z]); } } // (along the road to ทานพอ)
      if (from && to) this.route = [...way, [target.x, target.z]];
      else {
        const close = (q, dy) => { const i = nav.nearest(q.x, q.y ?? 0, q.z, dy); return i < 0 ? nav.nearest(q.x, q.y ?? 0, q.z, 60) : i; }, a = close(A, 2.5), b = close(Z, 3); let path = nav.path(a, b);
        if (!path && b >= 0) { const met = new Set([b]), l = [b]; for (let i = 0; i < l.length; i++) for (const j of nav.adj[l[i]]) if (!met.has(j)) { met.add(j); l.push(j); } const c = nav.nearest(A.x, A.y, A.z, 60, (n) => met.has(n.id)); path = nav.path(c, b); } // (from a way that leads nowhere else: the nearest one that does)
        this.route = path ? [...(from ? way : []), ...path.map((i) => [nav.nodes[i].x, nav.nodes[i].z]), ...(to ? way : []), [target.x, target.z]] : null;
      }
    }
    if (!target) this.route = null;
    if (this.route) {
      g.strokeStyle = this.waypoint ? '#c86bff' : '#ffd21f'; g.lineWidth = 5; g.lineJoin = 'round'; g.lineCap = 'round';
      g.beginPath(); g.moveTo(R, R);
      for (const [x, z] of this.route) { const [rx, ry] = toR(x, z); g.lineTo(rx, ry); }
      g.stroke();
    }
    // where they look for the player, wider and wider; and at one or two stars, when nobody
    // tells the staff where to go, which way each of them is looking (npc.js hunters)
    const area = G.npcs && G.npcs.searching(), scale = MAP_SCALE * zoom, sneak = G.conduct && (G.conduct.stars === 1 || G.conduct.stars === 2);
    if (area) {
      const [rx, ry] = toR(area.x, area.z);
      g.fillStyle = 'rgba(255,50,50,.16)'; g.strokeStyle = `rgba(255,90,90,${(0.55 + 0.3 * Math.sin(G.time * 5)).toFixed(2)})`; g.lineWidth = 3;
      g.beginPath(); g.arc(rx, ry, area.r * scale, 0, Math.PI * 2); g.fill(); g.stroke();
    }
    if (sneak) for (const n of G.npcs.list) {
      if (!n.present || !G.npcs.looksOut(n) || Math.abs(n.pos.x - pos.x) + Math.abs(n.pos.z - pos.z) > 75) continue;
      const [rx, ry] = toR(n.pos.x, n.pos.z), a = Math.PI / 2 + Math.PI + yaw - n.heading, wide = n.type === 'guard' ? 1.2 : 1.55; // (heading 0 is +z, down on the map)
      g.fillStyle = n.state === 'chase' ? 'rgba(255,70,70,.2)' : 'rgba(110,170,255,.2)';
      g.beginPath(); g.moveTo(rx, ry); g.arc(rx, ry, 15 * scale, a - wide, a + wide); g.closePath(); g.fill();
    }
    // teachers (blue) + pursuers (red)
    if (G.npcs) for (const n of G.npcs.list) {
      if (!n.present) continue;
      const pursuer = n.state === 'chase';
      const staff = n.type === 'teacher' || n.type === 'discipline' || n.type === 'director' || n.type === 'office';
      if (!pursuer && !staff) continue;
      const [rx, ry] = toR(n.pos.x, n.pos.z);
      if ((rx - R) ** 2 + (ry - R) ** 2 > (R - 6) ** 2) continue;
      g.fillStyle = pursuer ? (Math.floor(G.time * 4) % 2 ? '#ff3b3b' : '#3b6bff') : 'rgba(90,150,255,.9)';
      g.beginPath(); g.arc(rx, ry, pursuer ? 6 : 4, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#000'; g.lineWidth = 1; g.stroke();
    }
    // blips
    const all = [...this.blips, ...G.force.blips()];
    if (this.objTarget) all.push({ ...this.objTarget, color: '#ffd21f', icon: '●', big: true });
    if (this.waypoint) all.push({ ...this.waypoint, color: '#c86bff', icon: '▼', big: true });
    for (const b of all) {
      let [rx, ry] = toR(b.x, b.z);
      const dx = rx - R, dy = ry - R, d = Math.hypot(dx, dy);
      const edge = R - 12;
      if (d > edge) { rx = R + dx / d * edge; ry = R + dy / d * edge; }
      this.drawBlip(g, rx, ry, b, b.y != null && b.y - pos.y > 2 ? '▲' : b.y != null && pos.y - b.y > 2 ? '▼' : '');
    }
    // player arrow
    g.save(); g.translate(R, R);
    g.rotate(p.vehicle ? -(p.vehicle.heading - yaw) : -(p.heading - yaw));
    g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(0, -11); g.lineTo(8, 9); g.lineTo(0, 4); g.lineTo(-8, 9); g.closePath(); g.fill(); g.stroke();
    g.restore();
    // north marker
    const na = Math.PI + yaw;
    const nx = R + Math.sin(-na) * 0 + (0 * Math.cos(na) - -1 * Math.sin(na)) * (R - 14), ny = R + (0 * Math.sin(na) + -1 * Math.cos(na)) * (R - 14);
    g.fillStyle = '#fff'; g.font = `bold 18px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.strokeStyle = '#000'; g.lineWidth = 4; g.strokeText('N', nx, ny); g.fillText('N', nx, ny);
    // floor indicator
    const above = pos.y - (G.terrain ? G.terrain.h(pos.x, pos.z) : 0);
    if (above > 1.5) {
      const fl = Math.floor((above + 0.5) / 3.4) + 1;
      g.font = `bold 20px ${FONT}`; g.strokeText('ชั้น ' + fl, R, S - 26); g.fillText('ชั้น ' + fl, R, S - 26);
    }
  }

  drawBlip(g, x, y, b, arrow = '') {
    g.save();
    g.translate(x, y);
    if (b.icon === 'home') { // the player's own house: a little house, not a round sign like the others (user)
      const box = (c, d) => { g.fillStyle = c; const q = new Path2D(d); g.fill(q); g.stroke(q); };
      g.strokeStyle = '#000'; g.lineWidth = 2; g.lineJoin = 'round';
      box('#fff6df', 'M-9 -1H9V11H-9z'); box('#e2382f', 'M0 -13L14 1H-14z'); g.lineWidth = 1.2; box('#7a4a22', 'M-6 3H-1V11H-6z'); box('#7fdcff', 'M2 3H7V7H2z');
      if (arrow) { g.fillStyle = '#fff'; g.font = `bold 12px ${FONT}`; g.textAlign = 'center'; g.fillText(arrow, 17, -9); }
      g.restore(); return;
    }
    const drawn = !!ICONS[b.icon], r = drawn ? 11 : b.big ? 10 : 9;
    g.fillStyle = b.color || '#ffd21f'; g.strokeStyle = '#000'; g.lineWidth = 2;
    g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fill(); g.stroke();
    g.fillStyle = '#000'; g.font = `bold ${b.icon && b.icon.length > 1 ? 11 : 14}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    if (drawn) paint(g, b.icon, 0, 0, 16, '#0b1024', b.color || '#ffd21f'); else g.fillText(b.icon || '', 0, 1);
    if (arrow) { g.fillStyle = '#fff'; g.font = `bold 12px ${FONT}`; g.fillText(arrow, r + 4, -r + 2); }
    g.restore();
  }

  // a sickly tinge round the edges near the rubbish heap, k 0 to 1 (entities/skits.js)
  stink(k) { k = k < 0.01 ? 0 : Math.round(k * 50) / 50; if (k !== this._stink) { this._stink = k; this.stinkEl.style.opacity = k; } }

  // full screen map (M)
  drawBigMap(cv) {
    if (!this.mapCanvas) this.buildMapCanvas();
    const W = cv.width, H = cv.height;
    const g = cv.getContext('2d');
    const mc = this.mapCanvas;
    // the school fills the screen; `mapFar` shows the road, the villages and the temple too
    const near = !this.mapFar, all = !!this.mapWay, V = all ? WAY_VIEW : near ? SCHOOL_VIEW : BOUNDS;
    const sc = Math.min(W / (V.x1 - V.x0), H / (V.z1 - V.z0)) / MAP_SCALE;
    const mid = (a, b, c, full) => { const o = c / 2 - ((a + b) / 2) * MAP_SCALE * sc; return all ? o : full * sc <= c ? (c - full * sc) / 2 : clamp(o, c - full * sc, 0); };
    const ox = mid(V.x0 - BOUNDS.x0, V.x1 - BOUNDS.x0, W, mc.width), oy = mid(V.z0 - BOUNDS.z0, V.z1 - BOUNDS.z0, H, mc.height);
    g.fillStyle = all ? '#3d5f33' : '#1d2a1d'; g.fillRect(0, 0, W, H);
    g.drawImage(mc, ox, oy, mc.width * sc, mc.height * sc);
    const toS = (x, z) => [ox + this.mapTx(x) * sc, oy + this.mapTz(z) * sc];
    if (all) this.drawWay(g, toS, MAP_SCALE * sc);
    this.bigMapXf = { ox, oy, sc };
    // labels
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const labels = all ? G.world.map.far : [...G.world.map.labels];
    if (!all) for (const b of G.world.buildings) if (b.name && b.rooms && (b.rooms.length || ['canteen', 'dome', 'garage', 'roadshop', 'temple', 'futsal', 'sala'].includes(b.id))) labels.push({ x: b.x, z: b.z, text: b.name });
    // each name goes as near its place as it can without covering another name
    // or an icon; one that had to move gets a thin line back to the place
    const seen = new Set(), fs = clamp(7 * sc, 11 * cv.width / (cv.clientWidth || cv.width), 13 * cv.width / (cv.clientWidth || cv.width)), h = fs * 1.25, taken = [];
    for (const b of [...this.blips, this.objTarget].filter((q) => q && (q.icon || q === this.objTarget))) { const [x, y] = toS(b.x, b.z); taken.push([x - 10, y - 10, x + 10, y + 10]); }
    const over = (a) => { let s = 0; for (const b of taken) { const w = Math.min(a[2], b[2]) - Math.max(a[0], b[0]), v = Math.min(a[3], b[3]) - Math.max(a[1], b[1]); if (w > 0 && v > 0) s += w * v; } return s; };
    g.font = `bold ${fs}px ${FONT}`;
    const put = [];
    for (const l of labels) {
      if (seen.has(l.text + Math.round(l.x / 30))) continue;
      seen.add(l.text + Math.round(l.x / 30));
      const [x, y] = toS(l.x, l.z);
      if (x < 0 || y < 0 || x > W || y > H) continue;
      const hw = g.measureText(l.text).width / 2 + 2;
      let best = null;
      for (let k = 0; k <= 7; k++) for (const s of k ? [-1, 1] : [1]) for (const u of [0, -0.5, 0.5, -1, 1, -1.5, 1.5]) {
        const cx = x + u * (hw + 8), cy = y + s * k * h * 0.5, box = [cx - hw, cy - h / 2, cx + hw, cy + h / 2];
        const cost = over(box) * 4 + Math.hypot(cx - x, (cy - y) * 1.2) + (box[0] < 0 || box[2] > W || box[1] < 0 || box[3] > H ? 1e4 : 0);
        if (!best || cost < best.cost) best = { cost, cx, cy, box };
      }
      taken.push(best.box); put.push({ l, x, y, ...best });
    }
    g.lineWidth = 1.5; g.strokeStyle = 'rgba(255,255,255,.75)';
    for (const q of put) if (q.x < q.box[0] || q.x > q.box[2] || q.y < q.box[1] - 3 || q.y > q.box[3] + 3) { g.beginPath(); g.moveTo(q.x, q.y); g.lineTo(clamp(q.x, q.box[0], q.box[2]), clamp(q.y, q.box[1], q.box[3])); g.stroke(); }
    g.lineWidth = 4; g.strokeStyle = 'rgba(0,0,0,.85)';
    for (const q of put) { g.strokeText(q.l.text, q.cx, q.cy); g.fillStyle = '#fff'; g.fillText(q.l.text, q.cx, q.cy); }
    for (const b of this.blips) { const [x, y] = toS(b.x, b.z); this.drawBlip(g, x, y, b); }
    if (this.objTarget) { const [x, y] = toS(this.objTarget.x, this.objTarget.z); this.drawBlip(g, x, y, { color: '#ffd21f', icon: '●', big: true }); }
    if (this.waypoint) { const [x, y] = toS(this.waypoint.x, this.waypoint.z); this.drawBlip(g, x, y, { color: '#c86bff', icon: '▼', big: true }); }
    const p = G.player, pos = p.vehicle ? p.vehicle.pos : p.pos;
    const [px, py] = toS(pos.x, pos.z);
    g.save(); g.translate(px, py); g.rotate(Math.PI - (p.vehicle ? p.vehicle.heading : p.heading));
    g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(0, -13); g.lineTo(9, 10); g.lineTo(0, 5); g.lineTo(-9, 10); g.closePath(); g.fill(); g.stroke();
    g.restore();
  }
  bigMapToWorld(sx, sy) {
    const { ox, oy, sc } = this.bigMapXf;
    return { x: (sx - ox) / sc / MAP_SCALE + BOUNDS.x0, z: (sy - oy) / sc / MAP_SCALE + BOUNDS.z0 };
  }
}
