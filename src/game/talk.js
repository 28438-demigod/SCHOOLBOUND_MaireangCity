// What to say to a teacher or a pupil. Talking to one brings up short choices at the
// upper right, as in GTA; nothing has to be chosen, and the player can just walk on.
// "Come with me": a teacher follows on foot (npc.js follow). Cheek always gets an answer.
// Pupils may give their ไอจี (friends.js), take up a boxing challenge or not (bout.js),
// and two of them sell things (weapons.js).
import { G } from '../core/game.js';
import { el } from '../core/util.js';
import { BANTER, BANTER_ANY, FED_UP, PALS, PALS_OWN, PALS_FED_UP, PALS_LAST, PALS_SNAP } from './banter.js';
import { PUPILS } from '../entities/npc.js';
import { boxes } from './bout.js';
import { MOST } from './friends.js';

const TIME = 9; // seconds the choices stay up
const pick = (a) => a[Math.floor(Math.random() * a.length)];

export const isTeacher = (n) => /^(ครู|ผอ\.|รอง ผอ\.)/.test(n.name);
const isPal = (n) => PUPILS.includes(n.type);
const call = (n) => n.name.split(' ')[0]; // ครูตา, ผอ.แอ๊ด, รอง
const self = (n) => (n.name.startsWith('ครู') ? 'ครู' : n.name.startsWith('รอง') ? 'รอง' : 'ผอ.');

export class Talk {
  constructor(root) {
    this.root = el('div', 'talk hidden');
    root.appendChild(this.root);
    this.n = null; this.t = 0; this.opts = []; this.next = null; this.told = new Map();
  }

  // ---- the choices
  offer(n) {
    const pal = isPal(n);
    if ((!pal && !isTeacher(n)) || G.conduct.stars || (n.scripted && n !== G.npcs.follower)) return;
    this.drop();
    this.n = n; n.heed = true;
    this.show(pal ? this.toPal(n) : [
      n === G.npcs.follower ? ['ไม่ต้องตามแล้ว', () => this.dismiss(n)] : ['ตามผมมาหน่อย', () => this.ask(n)],
      ['ด่าครู (ขำ ๆ)', () => this.tease(n)]
    ]);
  }
  show(opts) {
    this.opts = opts; this.t = TIME;
    const keys = G.touch ? null : G.input.lastDevice === 'pad' ? ['◀', '▶', '▼', '▲'] : ['1', '2', '3', '4'];
    this.root.innerHTML = '';
    this.opts.forEach(([label], i) => {
      const b = el('div', 't', (keys ? `<kbd>${keys[i]}</kbd>` : '') + label);
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); this.choose(i); });
      this.root.appendChild(b);
    });
    this.bar = el('div', 'left');
    this.root.appendChild(this.bar);
    this.root.classList.remove('hidden'); document.body.classList.add('talking');
    this.left = this.root.offsetLeft; // (hud.js keeps the speech bubble clear of the list)
  }
  toPal(n) {
    const o = [];
    if (n.type === 'seller') o.push(['ดูของที่ขาย', () => { this.drop(); G.arms.shop(n); }]);
    if (G.npcs.skits.inDrain(n)) o.push(['ช่วยดึงขึ้นมา', () => this.pullUp(n)]);
    if (n.def.sells) o.push(['ซื้อบ๊วยจอมพลัง', () => { this.drop(); G.activities.plumMenu(n); }]);
    o.push(['แซวขำ ๆ', () => this.teasePal(n)]);
    if (!G.friends.has(n)) o.push(['ขอไอจี', () => this.askIg(n)]);
    if (boxes(n)) o.push(['ท้าชกมวย', () => this.challenge(n)]);
    return o;
  }
  hide() { this.opts = []; this.left = null; this.root.classList.add('hidden'); document.body.classList.remove('talking'); }
  // let the teacher get on with their day
  drop() { this.hide(); this.next = null; if (this.n) { this.n.heed = false; this.n = null; } }
  choose(i) {
    const o = this.opts[i];
    if (!o || !this.near()) return;
    this.hide();
    G.audio.select();
    o[1]();
  }

  // still there to talk to
  near(far = 4.5) {
    const n = this.n, p = G.player;
    return !!n && n.present && !p.vehicle && p.control && !G.ui.modal && !G.conduct.stars && n.state !== 'fall' && n.state !== 'chase' &&
      Math.hypot(n.pos.x - p.pos.x, n.pos.z - p.pos.z) < far && Math.abs(n.pos.y - p.pos.y) < 1.8;
  }
  me(text, sec = 2.4) { this.n.talkT = sec + 3; G.hud.subtitle(G.state.name, text, sec + 0.3); }
  they(text, sec = 3.2) {
    const n = this.n;
    n.talkT = sec; n.say(text, sec); G.hud.subtitle(n.name, text, sec);
    if (n.state === 'idle') { n.model.set('point', true); setTimeout(() => n.model.set('point', false), 900); }
  }
  then(sec, run) { this.next = { t: sec, run }; }

  // ---- pupils
  pullUp(n) { // a hand for whoever is down in a drain (skits.js)
    this.me('จับมือไว้ ฮึบ!', 1.4); G.npcs.skits.help(n);
    this.then(1.3, () => { this.they(G.npcs.skits.thanks(n), 2.8); this.drop(); });
  }
  teasePal(n) {
    const own = [...(PALS_OWN[n.id] || []), ...(PALS_OWN[n.def.gang] || [])], told = this.told.get(n.id) || [], fresh = (l) => l.filter((b) => !told.includes(b));
    const joke = pick(fresh(own).length ? fresh(own) : own.length > 2 ? own.filter((b) => b !== told[0]) : fresh(PALS)), [mine, theirs] = joke; // (their own first, then round again, or the common ones)
    this.told.set(n.id, [joke, ...told].slice(0, 6));
    if (n.def.temper) { // ปรัชญา: one word of it, and they come at you
      this.me('ถึกๆๆๆๆๆๆๆๆ', 1.6);
      this.then(0.7, () => { this.drop(); n.say(pick(['ใครถึก! มานี่เลย!', 'ว่าไงนะ!! มาดิ!', 'พูดอีกทีซิ!!']), 2); G.npcs.provoke(n, 0.35); });
      return;
    }
    if (G.time - (n.teaseAt ?? -99) > 60) n.teases = 0;
    n.teases++; n.teaseAt = G.time;
    this.me(mine, 2.8);
    const touchy = n.def.touchy, mad = !touchy && n.teases > 3;
    if (touchy && n.teases >= touchy) { // once too often: they go for the player at once
      n.teases = 0;
      this.then(1.5, () => { this.drop(); n.say(pick(PALS_SNAP), 2.2); G.hud.subtitle(n.name, n.speech.text, 2); G.npcs.provoke(n, 0.35); });
      return;
    }
    n.fun = mad ? null : G.clock.day; // (a laugh together today: askIg)
    this.then(2.8, () => {
      this.they(mad ? pick(PALS_FED_UP) : n.teases === touchy - 1 ? pick(PALS_LAST) : theirs, 3.2);
      if (!mad) { this.then(1.8, () => this.offer(n)); return; }
      this.drop();
    });
  }
  askIg(n) {
    if (G.friends.full) { G.audio.back(); G.hud.notify(`📷 ไอจีเต็มแล้ว (${MOST} คน) <small>ลบเพื่อนในมือถือก่อน ถึงจะเพิ่มได้</small>`, 'bad', 4); this.offer(n); return; }
    this.me(pick(['ขอไอจีหน่อยดิ', 'เล่นไอจีม้าย? ขอหน่อย', 'แลกไอจีกันม้าย']));
    this.then(2.2, () => {
      // a boy always gives it; a girl says no seven times in ten, and that is her answer for the day.
      // Joking with her first (and not until she has had enough) makes it a yes eight times in ten.
      const again = n.igNo === G.clock.day, fun = n.def.look.female && n.fun === G.clock.day;
      if (again || (n.def.look.female && Math.random() < (fun ? 0.2 : 0.7))) {
        n.igNo = G.clock.day;
        this.they(pick(again ? ['บอกแล้วไงว่าไม่ให้', 'วันนี้ไม่ต้องถามแล้ว ไม่ให้'] : ['ไม่ให้อะ ยังไม่ค่อยรู้จักกันเลย', 'ไม่ดีกว่า เราไม่ค่อยเล่นไอจี', 'ไว้ก่อนนะ', 'ไอจีเราไม่ให้ใครอะ โทษที']));
        this.then(1.8, () => this.offer(n));
        return;
      }
      this.they(n.def.temper ? 'เออ เอาไป ทักมาเรื่องดี ๆ ละกัน' : n.def.pen ? '...ได้ แต่ตอบช้านะ' : fun ? pick(['ฮ่า ๆ คุยหนุกดี อะ เอาไปเลย', 'เห็นว่าตลกหรอกนะ ถึงให้', 'กวนดีนิ... แอดมาเลย']) : pick(['ได้ดิ แอดมาเลย', 'เอาไปเลย อย่าลืมกดหัวใจให้ด้วยนะ', 'ได้ ๆ มีไรโทรมา', 'แอดแล้วอย่ามาส่องอย่างเดียวนะ']));
      G.friends.add(n);
      this.then(1.8, () => this.offer(n));
    });
  }
  challenge(n) {
    this.me(pick(['ท้าชกมวย ที่ห้องครูปอ กล้าม้าย?', 'ไปใส่นวมชกกันสักยกม้าย?']));
    this.then(2.3, () => {
      const no = G.bout.refusal(n);
      this.they(no || G.bout.dare(n));
      if (no) { this.drop(); return; }
      this.then(1.4, () => this.show([
        ['ขึ้นสังเวียน', () => { this.drop(); G.bout.accept(n); }],
        ['หนี', () => { this.me(pick(['เอ่อ... ลืมว่ามีธุระ ไปก่อนนะ!', 'ไว้วันหลังละกัน!']), 1.6); this.then(1.5, () => { this.they(G.bout.ran()); this.drop(); }); }]
      ]));
    });
  }

  ask(n) {
    if (n.def.keeps) { this.me(`${call(n)}ครับ ตามผมมาหน่อยได้ไหมครับ`); this.then(2.2, () => { this.they(pick(['ไม่ได้หรอก ครูต้องเฝ้าประตู', 'ถ้าครูไป แล้วใครจะเฝ้า?', 'ครูขยับไม่ได้ เดี๋ยวเด็กแอบเข้า'])); this.drop(); }); return; }
    const me = self(n), busy = G.clock.inClass() && G.npcs.lessons(G.clock.phase().period).teacher.has(n.id);
    this.me(`${call(n)}ครับ ตามผมมาหน่อยได้ไหมครับ`);
    this.then(2.3, () => {
      this.they(pick(busy ? [`ได้ แต่แป๊บเดียวนะ ${me}สอนอยู่`, 'เด็ก ๆ ทำแบบฝึกหัดรอไปก่อนนะ... เอ้า นำไปเลย'] : ['ได้สิ นำไปเลย', `มีอะไรหรือ? ไป ๆ เดี๋ยว${me}เดินตาม`, `เอาสิ ${me}ว่างพอดี`, 'ไปไหนล่ะ? เดินช้า ๆ หน่อยนะ']));
      G.npcs.follow(n);
      this.drop();
    });
  }
  dismiss(n) {
    this.me('ไม่มีอะไรแล้วครับ ขอบคุณครับ', 1.8);
    this.then(1.7, () => {
      this.they(pick(['จ้า ไปก่อนนะ', `งั้น${self(n)}ไปทำงานต่อนะ`, 'พาเดินซะเมื่อย! ไปละนะ']));
      this.drop();
      G.npcs.unfollow();
    });
  }
  tease(n) {
    const own = BANTER[n.id] || [], told = this.told.get(n.id) || [], fresh = (l) => l.filter((b) => !told.includes(b));
    const joke = pick(fresh(own).length && (Math.random() < 0.7 || !told.length) ? fresh(own) : fresh(BANTER_ANY)), [mine, theirs] = joke;
    this.told.set(n.id, [joke, ...told].slice(0, 6)); // not the same one again for a while
    if (G.time - (n.teaseAt ?? -99) > 60) n.teases = 0;
    n.teases++; n.teaseAt = G.time;
    this.me(`${call(n)}ครับ ${mine}`, 3);
    const mad = n.teases > (n.type === 'discipline' ? 2 : 3); // enough is enough
    this.then(3, () => {
      this.they((mad ? pick(FED_UP) : theirs).replace(/\{me\}/g, self(n)), 3.6);
      if (mad) {
        G.state.conduct = Math.max(0, G.state.conduct - 1);
        G.hud.notify('แซวครูเยอะไปแล้ว <span style="color:#ff8a8a">−1 คะแนนความประพฤติ</span>', 'bad', 3);
        G.conduct.checkPoints();
        this.drop();
      } else this.then(2, () => this.offer(n));
    });
  }

  update(dt) {
    if (!this.n) return;
    if (!this.near(this.next ? 7 : 4.5)) { this.drop(); return; }
    if (this.next) {
      this.next.t -= dt;
      if (this.next.t <= 0) { const { run } = this.next; this.next = null; run(); }
      return;
    }
    if (!this.opts.length) return;
    this.t -= dt;
    this.n.talkT = Math.max(this.n.talkT, 0.3);
    this.bar.style.transform = `scaleX(${Math.max(0, this.t / TIME)})`;
    for (const i of [0, 1, 2, 3]) if (G.input.pressed('opt' + (i + 1))) { this.choose(i); return; }
    if (this.t <= 0) this.drop();
  }
}
