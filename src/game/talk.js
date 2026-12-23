// What to say to a teacher. Talking to one brings up short choices at the upper
// right, as in GTA; nothing has to be chosen, and the player can just walk on.
// "Come with me": they follow on foot (npc.js follow). The other is a pupil's
// cheek, and the teacher always has an answer to it.
import { G } from '../core/game.js';
import { el } from '../core/util.js';
import { BANTER, BANTER_ANY, FED_UP } from './banter.js';

const TIME = 9; // seconds the choices stay up
const pick = (a) => a[Math.floor(Math.random() * a.length)];

export const isTeacher = (n) => /^(ครู|ผอ\.|รอง ผอ\.)/.test(n.name);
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
    if (!isTeacher(n) || G.conduct.stars || (n.scripted && n !== G.npcs.follower)) return;
    this.drop();
    this.n = n; this.t = TIME; n.heed = true;
    this.opts = [
      n === G.npcs.follower ? ['ไม่ต้องตามแล้ว', () => this.dismiss(n)] : ['ตามผมมาหน่อย', () => this.ask(n)],
      ['ด่าครู (ขำ ๆ)', () => this.tease(n)]
    ];
    const keys = G.touch ? null : G.input.lastDevice === 'pad' ? ['◀', '▶'] : ['1', '2'];
    this.root.innerHTML = '';
    this.opts.forEach(([label], i) => {
      const b = el('div', 't', (keys ? `<kbd>${keys[i]}</kbd>` : '') + label);
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); this.choose(i); });
      this.root.appendChild(b);
    });
    this.bar = el('div', 'left');
    this.root.appendChild(this.bar);
    this.root.classList.remove('hidden');
  }
  hide() { this.opts = []; this.root.classList.add('hidden'); }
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

  ask(n) {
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
    for (const i of [0, 1]) if (G.input.pressed('opt' + (i + 1))) { this.choose(i); return; }
    if (this.t <= 0) this.drop();
  }
}
