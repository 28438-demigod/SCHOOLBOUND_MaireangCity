// ต้าเรดด็อก ม.3/2 stands over a small one of ม.1/2 and will not let them go (user). Talking to
// either brings up "help the little one" (talk.js): five points, the small one gets away for the day,
// and ต้าเรดด็อก comes after the player. A teacher who sees that runs up and settles it on the
// player's side. Hitting back is no offence (npc.js `began`).
import { G } from '../core/game.js';
import { saveGame } from '../game/state.js';

const POINTS = 5, HELPERS = 2, STAMPS = 5;
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const SCENE = [
  [['big', 'เอาการบ้านมาให้พี่ลอกดิ'], ['small', 'พี่... ผมอยู่ ม.1 นะครับ']],
  [['big', 'ไหนเรียกพี่ว่าไหรนะ?'], ['small', 'พี่ต้าเรดด็อกสุดหล่อครับ...']],
  [['big', 'ยืนตรงนี้ก่อน ยังไม่ให้ไป'], ['small', 'เข้าเรียนสายแล้วครับพี่']],
  [['big', 'บีบนวดให้พี่หน่อย เมื่อยไหล่'], ['small', 'ผมสูงไม่ถึงครับ']],
  [['big', 'ร้องเพลงชาติถอยหลังให้ฟังที'], ['small', 'มะ... ไม่เป็นครับพี่']]
];
const PLEA = ['พี่ครับ ช่วยผมด้วย!', 'พี่ ๆ ช่วยหน่อยครับ!'];
const GRUDGE = ['วันนี้ฝากไว้ก่อนนะ', 'น้องมันมีคนช่วยได้ไง', 'อย่าไปฟ้องครูนะ'], FREE = ['พี่คนเมื่อกี้โคตรเท่เลย', 'ขอบคุณที่ช่วยผมนะครับพี่', 'ต่อไปผมจะไม่เดินคนเดียวแล้ว'];
const SEEN = ['ต้าเรดด็อก! หยุดเดี๋ยวนี้!', 'นั่น! รังแกเพื่อนอีกแล้วนะ!', 'หยุด! ครูเห็นหมดแล้ว!'], WHILE = ['รังแกน้องใช่มั้ย!', 'นี่แน่ะ! นี่แน่ะ!', 'จำไว้นะ!'], SORRY = ['โอ๊ย! ยอมแล้วครับครู!', 'ไม่ทำแล้วครับ!', 'โอ๊ย ๆ ครู พอแล้ว!'];
const WELL = ['ดีมากที่ช่วยน้อง ไปเรียนต่อได้', 'ช่วยน้องแบบนี้สิ ครูภูมิใจ', 'ไม่เจ็บตรงไหนนะ? เดี๋ยวครูจัดการต่อเอง'];

export class Bully {
  constructor(mgr) { this.mgr = mgr; this.aid = []; this.sayT = 5; this.eyeT = 0; }
  init() { this.big = this.mgr.get('tareddog'); this.small = this.mgr.get('dek12'); this.lines = [this.big, this.small].map((n) => n.def.say); }

  // the small one has been helped today: the two go to their lessons like everybody else
  get freed() { return G.state.helped === G.clock.day; }
  off(n) { return (n === this.big || n === this.small) && this.freed; }
  there(n) { const p = n.def.post; return n.present && n.state === 'idle' && !n.out && n.goalKey === 'stay:post' && Math.hypot(n.pos.x - p[0], n.pos.z - p[1]) < 0.6; }
  get on() { return !this.freed && this.there(this.big) && this.there(this.small); }
  has(n) { return (n === this.big || n === this.small) && this.on; }

  rescue() {
    if (!this.on) return;
    const { big, small } = this, st = G.state, got = Math.min(100, st.conduct + POINTS) - st.conduct;
    st.helped = G.clock.day; st.conduct += got; saveGame(st); G.audio.success();
    G.hud.notify(`🤝 ช่วยน้อง ม.1/2 ไว้ได้ <span style="color:#8dffa0">${got ? `+${got} คะแนนความประพฤติ` : 'คะแนนความประพฤติเต็มร้อยอยู่แล้ว'}</span>`, 'good', 4.5);
    small.say('ขอบคุณครับพี่!!', 2.6); small.runT = G.time + 14;
    const words = pick(['ยุ่งไหรด้วย! มานี่เลย!', 'อยากเป็นฮีโร่หรือ? ได้!', 'งั้นมาแทนน้องมันเลย!']); big.say(words, 2.4); G.hud.subtitle(big.name, words, 2.2);
    big.gone = 0; big.model.set('point', false);
    this.mgr.provoke(big, 0.7); big.pack = true; big.fightT = 60; this.seenT = 1.4; this.fight = true;
  }

  update(dt) {
    const { big, small } = this; if (!big) return;
    const f = this.freed; if (f !== this.was) { this.was = f; [big, small].forEach((n, i) => { n.def.say = f ? [GRUDGE, FREE][i] : this.lines[i]; }); }
    const d = big.pos.distanceTo(G.player.pos);
    if (this.on && d < 40) {
      const busy = big.talkT > 0 || small.talkT > 0;
      if (!busy) { small.model.lookUp = 1; const c = G.time % 5.2; big.model.set('point', c < 1.5); if (c > 0.35 && c < 0.45 && !(small.model.hitT > 0)) small.model.hitT = 0.12; }
      if ((this.sayT -= dt) <= 0 && d < 16 && !busy && !G.cutCam) {
        if (this.next) { const [k, s] = this.next; this[k].say(s, 2.6); this.next = null; this.sayT = 6 + Math.random() * 5; }
        else if (d < 9 && Math.random() < 0.35) { small.say(pick(PLEA), 2.6); this.sayT = 7; }
        else { const [a, b] = pick(SCENE); this[a[0]].say(a[1], 2.6); this.next = b; this.sayT = 2.7; }
      }
    } else this.next = null;
    if (this.fight) this.watch(dt);
  }

  // ---- a teacher who sees ต้าเรดด็อก at it (there is shouting: they look that way, npc.js witnesses `loud`)
  get fighting() { return this.big.began && this.big.present && !this.big.out && ['brawl', 'fall'].includes(this.big.state); }
  watch(dt) {
    const { big, mgr } = this;
    for (const n of [...this.aid]) if (n.state !== 'errand') this.leave(n); // (hit, or called away)
    if (!this.fighting && !this.aid.length) { this.fight = false; return; }
    if (G.conduct.stars || !this.fighting || this.aid.length >= HELPERS || (this.seenT -= dt) > 0) return;
    this.seenT = 0.35;
    const free = (n) => !n.scripted && !n.def.keeps && !n.def.holy && !['errand', 'chase', 'fall', 'box'].includes(n.state);
    const n = mgr.witnesses(big.pos.x, big.pos.y, big.pos.z, 40, true).filter(free).sort((a, b) => a.pos.distanceToSquared(big.pos) - b.pos.distanceToSquared(big.pos))[0];
    if (n) this.join(n);
  }
  join(n) {
    if (n === this.mgr.follower) this.mgr.unfollow();
    if (G.talk.n === n) G.talk.drop();
    n.releaseSeat(); n.setPose(null); n.path = n.way = null; n.scripted = true; n.errand = this; n.state = 'errand'; n.goalKey = 'aid';
    n.aidT = 0; n.aidCd = 0; n.aidHit = 0; n.aidEnd = 0; this.aid.push(n);
    if (this.aid.length === 1) { this.k = 0; const s = pick(SEEN); n.say(s, 2.6); G.hud.subtitle(n.name, s, 2.4); G.audio.whistle(n.pos); G.hud.notify(`<b>${n.name}</b> เห็นแล้ว วิ่งมาช่วย!`, 'good', 3.5); }
  }
  leave(n) {
    this.aid = this.aid.filter((q) => q !== n);
    n.errand = undefined; n.scripted = false; n.goalKey = ''; n.way = null; n.aidHit = 0; if (n.state === 'errand') n.state = 'idle';
  }
  // the clock jumps, or another game is loaded
  reset() { for (const n of [...this.aid]) this.leave(n); this.fight = false; this.next = null; if (this.big && this.big.state === 'brawl') this.mgr.calm(this.big); }

  step(n, dt) { // (npc.js, `errand`)
    const r = this.big, R = this.mgr.runner, face = (x, z) => { n.heading += Math.atan2(Math.sin(Math.atan2(x - n.pos.x, z - n.pos.z) - n.heading), Math.cos(Math.atan2(x - n.pos.x, z - n.pos.z) - n.heading)) * Math.min(1, dt * 11); };
    n.aidT += dt; n.aidCd -= dt;
    if (r.out || !r.present) { // done: a word to the player
      if (!n.aidEnd) { n.aidEnd = 3.4; if (this.aid[0] === n) { const s = pick(WELL); n.say(s, 3.2); G.hud.subtitle(n.name, s, 3); } }
      face(G.player.pos.x, G.player.pos.z); if ((n.aidEnd -= dt) <= 0) this.leave(n); return 0;
    }
    if (G.conduct.stars || !this.fighting || n.aidT > 30) { this.leave(n); return 0; }
    if (r.state === 'fall') { // beside where they lie, on either side
      const bx = -Math.sin(r.heading), bz = -Math.cos(r.heading), s = this.aid.indexOf(n) ? -1 : 1, mx = r.pos.x + bx * 0.75, mz = r.pos.z + bz * 0.75, at = (n.aidAt ||= { x: 0, y: 0, z: 0 });
      at.x = mx + bz * s * 0.62; at.z = mz - bx * s * 0.62; at.y = r.pos.y; r.fallT = Math.max(r.fallT, 1.6);
      const far = Math.hypot(at.x - n.pos.x, at.z - n.pos.z);
      if (n.aidHit > 0 && (n.aidHit -= dt) <= 0) this.stamp(n);
      if (far > 0.4 && n.aidT < 24) return R.go(n, at, 4.6, dt, { hold: 0.15 });
      face(mx, mz);
      if (n.aidCd <= 0) { n.aidCd = 0.78; n.model.punch = { kind: 'stomp', side: 1, t: 0, dur: 0.62 }; n.aidHit = 0.33; }
      return 0;
    }
    const d = n.pos.distanceTo(r.pos);
    if (n.aidHit > 0) { // the foot is on its way
      face(r.pos.x, r.pos.z);
      if ((n.aidHit -= dt) <= 0 && d < 1.9) { const x = r.pos.x - n.pos.x, z = r.pos.z - n.pos.z, l = Math.hypot(x, z) || 1; G.audio.blow('kick', 1, r.pos); G.audio.ouch(r); this.mgr.knock(r, x / l, z / l, 2.4, 'fight'); r.fallT = 5; n.say(pick(WHILE), 2); }
      return 0;
    }
    if (d < 1.35 && n.aidCd <= 0) { n.aidCd = 0.9; n.aidHit = 0.19; n.model.punch = { kind: 'kick', side: 1, t: 0, dur: 0.5 }; return 0; }
    return R.go(n, r.pos, 5.4, dt, { hold: 1.0 });
  }
  stamp(n) {
    const r = this.big; if (r.out || r.state !== 'fall') return;
    G.audio.blow('stomp', 1, r.pos); r.model.hitT = 0.3; r.model.hitSide = Math.random() < 0.5 ? 1 : -1;
    if (++this.k >= STAMPS) { G.audio.ouch(r, true); this.mgr.finish(r); return; }
    if (this.k % 2) { G.audio.ouch(r); r.say(pick(SORRY), 1.8); } else n.say(pick(WHILE), 1.6);
  }
}
