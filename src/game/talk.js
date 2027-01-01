// What to say to a teacher or a pupil. Talking to one brings up short choices at the
// upper right, as in GTA; nothing has to be chosen, and the player can just walk on.
// "Come with me": a teacher follows on foot (npc.js follow). Cheek always gets an answer.
// Pupils may give their ไอจี (friends.js), take up a boxing challenge or not (bout.js),
// and some sell things (activities.js shopOf): buying is one of the choices too (user).
import { G } from '../core/game.js';
import { el } from '../core/util.js';
import { BANTER, BANTER_ANY, FED_UP, PALS, PALS_OWN, PALS_FED_UP, PALS_LAST, PALS_SNAP, SELLERS, SELLERS_FED_UP } from './banter.js';
import { PUPILS } from '../entities/npc.js';
import { boxes } from './bout.js';
import { saveGame } from './state.js';

// Whoever never gives anything away: they go for the player at once, every time (user)
const HARD = new Set(['spy', 'mo', 'wia', 'mek', 'jo', 'ta', 'kiki', 'boss53', 'thee', 'kaptan23', 'toekp', 'tle']);
const hard = (n) => n.type === 'athlete' || !!n.def.shooter || HARD.has(n.id) || (n.def.day === 'petanque' && !n.def.look.female);
const COURSE = 400, LESSON = 400; // baht: น้องแว่น's course, อิฐ's lesson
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
    if (n.def.moonwalk) {
      this.drop(); this.n = n; n.heed = true;
      this.show([['ขัดสีผิว (เปลี่ยนสีผิว)', () => { this.drop(); G.activities.odd.skin(); }], ['เต้นต่อเลย', () => this.drop()]]);
      return;
    }
    if (n.def.ferry) { if (G.farm.riding) return; this.drop(); this.n = n; n.heed = true; this.show([...G.farm.rides(n), ['แซวขำ ๆ', () => this.teaseSeller(n)], ['ยังไม่ไป', () => this.drop()]]); return; }
    if (SELLERS[n.id]) {
      const shop = G.activities.shopOf(n);
      if (n.scripted || G.activities.mage.act) return;
      this.drop(); this.n = n; n.heed = true;
      this.show([...(shop ? [[shop[0], () => { this.drop(); shop[1](); }]] : []), ['แซวขำ ๆ', () => this.teaseSeller(n)]]);
      return;
    }
    const hot = G.conduct.stars > 0; // somebody is after the player: a word and a purchase, but no errands (user)
    if (hot && n.id === 'eggoat') { G.hud.subtitle(n.name, 'ครูตามอยู่นี่! หนีให้พ้นก่อน แล้วค่อยมาซ้อมกันนะ', 3); n.say('ครูตามอยู่นี่! หนีให้พ้นก่อน แล้วค่อยมาซ้อมกันนะ', 3); return; }
    if ((!pal && !isTeacher(n)) || (n.scripted && n !== G.npcs.follower)) return;
    this.drop();
    this.n = n; n.heed = true;
    this.show(pal ? this.toPal(n) : [
      ...(n.id === 'd0' && G.npcs.raid.can ? [['ฟ้องว่ามีคนกินบ๊วยจอมพลัง', () => this.tellOn(n)]] : []),
      ...(hot ? [] : [n === G.npcs.follower ? ['ไม่ต้องตามแล้ว', () => this.dismiss(n)] : ['ตามผมมาหน่อย', () => this.ask(n)]]),
      ['ด่าครู (ขำ ๆ)', () => this.tease(n)]
    ]);
  }
  show(opts) {
    this.opts = opts; this.t = TIME;
    const keys = G.touch ? null : G.input.lastDevice === 'pad' ? ['◀', '▶', '▼', '▲', 'RB', 'LB'] : ['1', '2', '3', '4', '5', '6'];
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
    const o = [], shop = G.activities.shopOf(n), hot = G.conduct.stars > 0;
    if (shop) o.push([shop[0], () => { this.drop(); shop[1](); }]);
    if (!hot && G.npcs.bully.has(n)) o.push(['ช่วยน้อง', () => this.standUp()]);
    if (G.npcs.skits.inDrain(n)) o.push(['ช่วยดึงขึ้นมา', () => this.pullUp(n)]);
    o.push(['แซวขำ ๆ', () => this.teasePal(n)]);
    if (!G.friends.has(n)) o.push(['ขอไอจี', () => this.askIg(n)]);
    if (!hot && boxes(n)) o.push(['ท้าชกมวย', () => this.challenge(n)]);
    if (n.def.guru && !G.state.darkPsy) o.unshift([`เรียนจิตวิทยาสายดาร์ก (${COURSE} บาท)`, () => this.course(n)]);
    if (n.id === 'it') { if (!G.state.canMend) o.unshift([`เรียนวิธีซ่อมรถ (${LESSON} บาท)`, () => this.lesson(n)]); }
    else if (G.state.darkPsy && !n.def.guru && n.type !== 'barber' && n.state !== 'drain' && n.gaveDay !== G.clock.day) o.push(['ไถตัง', () => this.shake(n)]);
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
    return !!n && n.present && !p.vehicle && p.control && !G.ui.modal && n.state !== 'fall' && n.state !== 'chase' &&
      Math.hypot(n.pos.x - p.pos.x, n.pos.z - p.pos.z) < far && Math.abs(n.pos.y - p.pos.y) < 1.8;
  }
  me(text, sec = 2.4) { this.n.talkT = sec + 3; G.hud.subtitle(G.state.name, text, sec + 0.3); }
  they(text, sec = 3.2) {
    const n = this.n;
    n.talkT = sec; n.say(text, sec); G.hud.subtitle(n.name, text, sec);
    if (n.state === 'idle') { n.model.set('point', true); setTimeout(() => n.model.set('point', false), 900); }
  }
  then(sec, run) { this.next = { t: sec, run }; }

  // ---- things to learn (user), paid for at once and known at once: whoever walks off before the end has learned it too
  pay(k, n, poor) {
    const st = G.state;
    if (st.money >= k) { st.money -= k; G.audio.cash(); return true; }
    G.audio.fail(); this.they(poor, 3); this.then(2.2, () => this.offer(n)); return false;
  }
  course(n) {
    this.me('ขอเรียนจิตวิทยาสายดาร์กหน่อย', 1.8);
    this.then(1.8, () => {
      if (!this.pay(COURSE, n, 'สี่ร้อย ไม่มีก็ไม่สอน เห็นม้าย... นี่แหละบทที่หนึ่ง')) return;
      G.state.darkPsy = true; saveGame(G.state); G.audio.success();
      G.hud.notify('🧠 เรียนจบ <b>จิตวิทยาสายดาร์ก</b> แล้ว <small>ลองไปคุยกับนักเรียนดูสิ</small>', 'good', 5);
      this.they('ดี... บทแรก สบตาให้นิ่ง ยืนให้ชิด แล้วเงียบ', 3.2);
      this.then(3.2, () => {
        this.they('บทสอง พูดเบา ๆ ว่า "ขอยืมหน่อยดิ" แต่ในใจคือไม่คืน', 3.4);
        this.then(3.4, () => {
          this.they('จบหลักสูตร แต่จำไว้ ครึ่งนึงเขากลัว อีกครึ่งนึงเขาต่อย', 3.4);
          this.then(2.6, () => this.drop());
        });
      });
    });
  }
  lesson(n) {
    this.me('อิฐ สอนซ่อมรถหน่อยดิ', 1.8);
    this.then(1.8, () => {
      if (!this.pay(LESSON, n, 'ค่าสอนสี่ร้อยนะ ไปหามาก่อน เดี๋ยวอิฐรอ')) return;
      G.state.canMend = true; saveGame(G.state); G.audio.success();
      G.hud.notify('🔧 <b>ซ่อมรถเป็นแล้ว!</b> จอดตรงไหนก็ซ่อมเองได้ คันละ 75 บาท', 'good', 5);
      this.they('ได้! ดูมืออิฐนะ หมุนตามเข็มแน่น ทวนเข็มหลวม', 3.2);
      this.then(3.2, () => {
        this.they('หัวเทียน สายพาน น้ำมันเครื่อง... ถ้าเคาะแล้วดังกุก ๆ แปลว่าหาย', 3.4);
        this.then(3.4, () => {
          this.they('เป็นละ! เอาประแจตัวเล็กไปเลย ค่าอะไหล่คันละเจ็ดสิบห้า', 3.4);
          this.then(2.6, () => this.drop());
        });
      });
    });
  }
  // Money or a fight, one as often as the other; with some of them always a fight. Their friends
  // come too (npc.js rally), and a teacher who sees it does not just stand there.
  shake(n) {
    this.me(pick(['ขอยืมตังหน่อยดิ... ไม่คืนนะ', 'มีตังเท่าไหร่ แบ่งมาหน่อย', 'เอ้า ค่าผ่านทาง จ่ายมา', 'วันนี้ได้ค่าขนมมาเท่าไหร่ ไหนดูดิ']), 1.9);
    this.then(1.9, () => {
      const pays = !hard(n) && Math.random() < 0.7, at = n.pos;
      if (pays) {
        const k = 50 + Math.floor(Math.random() * 76);
        n.gaveDay = G.clock.day; G.state.money += k;
        this.they(pick([`เอาไปเลย ๆ มีแค่${k}บาทนี่แหละ`, 'ค่าน้ำเรานะนั่น... เอาไปเถอะ', 'อะ ๆ เอาไป อย่ายืนใกล้ดิ', 'เออ ๆ ให้ก็ได้ วันหลังไม่ให้แล้วนะ']), 2.8);
        this.drop(); G.audio.cash(); G.hud.notify(`+฿${k} จาก<b>${n.name}</b>`, 'money', 3);
        saveGame(G.state);
      } else {
        this.drop();
        n.say(pick(['ไถใครไม่ไถ มาไถเรา!', 'อยากได้ตังนัก เอาหมัดไปก่อน!', 'ฝันไปเถอะ! มานี่เลย!', 'มึงเอาจริงดิ? ได้!']), 2.4); G.hud.subtitle(n.name, n.speech.text, 2.2);
        G.npcs.provoke(n, 0.35); G.npcs.rally(n);
      }
      G.conduct.report('extort', at, { victim: n });
    });
  }

  // ---- pupils
  pullUp(n) { // a hand for whoever is down in a drain (skits.js)
    this.me('จับมือไว้ ฮึบ!', 1.4); G.npcs.skits.help(n);
    this.then(1.3, () => { this.they(G.npcs.skits.thanks(n), 2.8); this.drop(); });
  }
  standUp() { // for the small one ต้าเรดด็อก will not let go (bully.js)
    this.me(pick(['เฮ้ย! ปล่อยน้องเขาไปเดี๋ยวนี้', 'แกล้งน้อง ม.1 สนุกหรือ? พอได้แล้ว']), 1.6);
    this.then(1.6, () => { this.drop(); G.npcs.bully.rescue(); });
  }
  // to ครูออย, about the ones behind the toilet (raid.js)
  tellOn(n) {
    this.me('ครูออยครับ มีคนแอบกินบ๊วยจอมพลังอยู่หลังห้องน้ำข้างโรงยิม', 2.8);
    this.then(2.8, () => {
      this.they('ว่าไงนะ! อีกแล้วหรือ! ครูธง ครูปอ ไปด้วยกันเดี๋ยวนี้!', 2.8);
      this.then(2.2, () => { this.drop(); G.npcs.raid.start(); });
    });
  }
  teasePal(n) {
    if (n.def.only) { // ไผ่pk: one of two answers, whatever it was (user)
      const joke = pick(PALS.filter((b) => b !== (this.told.get(n.id) || [])[0])); this.told.set(n.id, [joke]);
      this.me(joke[0], 2.8); this.then(2.8, () => { n.laugh = !n.laugh; this.they(n.def.only[n.laugh ? 0 : 1], 2.4); this.then(1.6, () => this.offer(n)); });
      return;
    }
    if (n.def.guru) { // น้องแว่น: whatever it was, "thank you" (user)
      const own = PALS.filter((b) => b !== (this.told.get(n.id) || [])[0]), joke = pick(own); this.told.set(n.id, [joke]);
      this.me(joke[0], 2.8); this.then(2.8, () => { this.they('ขอบคุณครับ', 2.6); this.then(1.6, () => this.offer(n)); });
      return;
    }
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
  // at a counter: nobody minds, they only run out of time for it
  teaseSeller(n) {
    const own = SELLERS[n.id], told = this.told.get(n.id) || [], fresh = own.filter((b) => !told.includes(b)), joke = pick(fresh.length ? fresh : own.filter((b) => b !== told[0]));
    this.told.set(n.id, fresh.length ? [joke, ...told] : [joke]);
    if (G.time - (n.teaseAt ?? -99) > 60) n.teases = 0;
    n.teases++; n.teaseAt = G.time;
    this.me(joke[0], 2.8);
    this.then(2.8, () => { this.they(n.teases > 4 ? pick(SELLERS_FED_UP) : joke[1], 3.2); this.then(1.8, () => this.offer(n)); });
  }
  askIg(n) {
    if (G.friends.full) { G.audio.back(); G.hud.notify(`📷 ไอจีเต็มแล้ว (${G.friends.most} คน) <small>เปิดมือถือ → ไอจี ซื้อพื้นที่เพิ่ม หรือลบเพื่อนก่อน</small>`, 'bad', 4); this.offer(n); return; }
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
    for (const i of [0, 1, 2, 3, 4, 5]) if (G.input.pressed('opt' + (i + 1))) { this.choose(i); return; }
    if (this.t <= 0) this.drop();
  }
}
