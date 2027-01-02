// The school's staff: only the people on the list the student council wrote
// for the game. Each entry: who they are, what they wear, where they spend the
// day and what they say.
import { SKIN, PALE, FAIR } from './face.js';
import { WEAR } from './humanoid.js';

const KHAKI = { shirt: '#b9a57a', pants: '#a8956a', shirtStyle: 'long', emb: '#7a6a45' };
const ARMY = { shirt: '#5d6845', pants: '#56613f', shirtStyle: 'long', shoes: '#15130f', belt: '#2a2d1e', camo: ['#3d4a2c', '#7b7a52', '#4a3f2a', '#6f7d55'], beret: '#3a1f24' };
const SPORT = { shirtStyle: 'polo', pants: '#8b9096', slim: 0.84, shoes: '#f4f4f4', belt: null, whistle: true, emb: '#ffffff' };
const PURPLE = { shirt: '#7d4fb0', shirtStyle: 'polo', pants: '#17171b', emb: '#e8dcf5' };
const dress = (color, o = {}) => ({ shirt: color, skirt: color, shirtStyle: 'short', belt: null, ...o });
const thai = (blouse, cloth, sash) => ({ shirt: blouse, shirtStyle: 'long', skirt: cloth, long: true, hem: '#e0b84a', sash, belt: null, hairStyle: 'bun' });
const F = (o) => ({ female: true, adult: true, height: 1.58, skin: SKIN.light, hairStyle: 'long', hair: '#1a1410', emb: '#333333', socks: SKIN.light, ...o });
const PUPIL = (o) => M({ adult: false, ...o }); // (npc.js dresses them for the day: `dressK`)
const M = (o) => ({ female: false, adult: true, height: 1.7, skin: SKIN.tan, hairStyle: 'short', hair: '#111111', emb: '#333333', ...o });
const STOUT = { build: 1.2, belly: 1 }, PLUMP = { build: 1.15, belly: 0.6 }, THIN = { build: 0.86 };

// where: room + seat, `wander`, `post` [x, z, heading], or `route` (nav nodes).
// `teach`: the rooms where classes come to them (see npc.js lessons). In a period
// with a class they are there, otherwise at their place (`room`, usually a staff
// room), so whoever has two rooms or more goes back and forth with the bell.
// `rare`: they seldom go to that room. `subj`: what they teach the player's class.
// `desk` = at the desk of the room; `stay` = in that room all day; `plays` = at its
// instrument.
export const CAST = [
  { id: 'dir', type: 'director', name: 'ผอ.แอ๊ด', title: 'ผู้อำนวยการโรงเรียน', look: F({ ...KHAKI, skirt: '#a8956a', height: 1.6, ...PLUMP, hairStyle: 'bob' }),
    say: ['สวัสดีจ้ะ เรียนสนุกม้ายลูก?', 'มีอะไรให้โรงเรียนช่วย บอก ผอ. ได้เสมอนะ', 'ช่วยกันดูแลโรงเรียนของเรานะลูก'] },
  { id: 'dep', name: 'รอง ผอ.ชำนาญ', title: 'รองผู้อำนวยการ', room: 'deputy', seat: 0, look: M({ ...KHAKI, height: 1.69 }),
    say: ['สวัสดีครับ ตั้งใจเรียนนะ', 'ช่วงนี้งานโรงเรียนเยอะ แต่สนุกดี', 'มีอะไรปรึกษารองได้นะ'] },
  { id: 'somkid', name: 'ครูศรีธรรมโศกราช', title: 'ครูการงานอาชีพ', subj: ['การงานอาชีพ'], teach: ['home-ec'], room: 'staff4', seat: 0, breaks: true, look: M({ ...ARMY, hairStyle: 'crew', height: 1.72, hunch: 0.3 }),
    say: ['ยืดอกหน่อย เดินให้สง่า!', 'มีวินัยในตัวเอง ไปได้ไกลนะ', 'วันนี้อากาศดี เหมาะกับฝึกแถว'] },
  { id: 'd0', type: 'discipline', name: 'ครูออย', title: 'ครูวิทยาศาสตร์ · ฝ่ายปกครอง', teach: ['science'], room: 'staff4', seat: 2, walk: 1.45, look: M({ ...KHAKI, height: 1.74, hairStyle: 'crew' }),
    say: ['แต่งกายเรียบร้อยดีมาก', 'เดินในอาคาร อย่าวิ่งนะ', 'มีเรื่องอะไรมาบอกครูได้'] },
  { id: 't0', type: 'teacher', name: 'ครูตา', title: 'ครูเคมี · ครูประจำชั้น ม.4/1', subj: ['เคมี', 'แนะแนว', 'ชุมนุม', 'พัฒนาผู้เรียน', 'โฮมรูม'], teach: ['lab'], room: 'academic', seat: 0, lunch: true, look: F(dress('#f3e6ea', { height: 1.6, ...PLUMP, hairStyle: 'bob', print: ['#e0567a', '#f2a03d', '#5aa36a', '#c94f9b'] })),
    say: ['ชุดดอกไม้ตัวนี้ครูชอบมากเลย', 'กินข้าวเที่ยงให้ครบนะลูก', 'วันนี้ดอกไม้หน้าอาคารสวยจัง'] },
  { id: 't2', type: 'teacher', name: 'ครูใหม่', title: 'ครูชีววิทยา', subj: ['ชีววิทยา'], teach: ['biolab'], room: 'academic', seat: 1, lunch: true, look: F({ shirt: '#1b1b1f', shirtStyle: 'long', pants: '#151518', hairStyle: 'ear', emb: '#3a3a40' }),
    say: ['สวัสดีจ้ะ', 'ส่งงานครบหรือยังเอ่ย?', 'สีดำใส่ง่ายดีนะ'] },
  { id: 't9', type: 'teacher', name: 'ครูจ๊ะ', title: 'ครูภาษาไทย', subj: [], teach: ['thai3'], room: 'office', seat: 3, lunch: true, look: F(dress('#d977b8', { print: ['#9a5fd0', '#f0a9d6', '#7b46b8'], hem: '#8a55c8' })),
    say: ['ยิ้มเข้าไว้นะลูก', 'ชมพูกับม่วงเข้ากันดีม้าย?', 'มีเรื่องไม่สบายใจมาคุยได้นะ'] },
  { id: 'nurse', type: 'teacher', name: 'ครูบุ๋ม', title: 'ครูสังคมศึกษา', subj: ['สังคมศึกษา', 'ประวัติศาสตร์'], teach: ['social2'], room: 'social2', desk: true, lunch: true, look: F({ shirt: '#f0b8a8', shirtStyle: 'short', pants: '#2b2f3a', skirt: '#3a3f55', ...THIN, hairStyle: 'long' }),
    say: ['ดูข่าวบ้างนะลูก เดี๋ยวครูถาม', 'แผนที่ประเทศไทย วาดเองได้หรือยัง?', 'ประวัติศาสตร์สนุกนะ ถ้าฟังให้จบ'] },
  { id: 'thawi', name: 'ครูทวีพร', title: 'ครู', slides: true, look: M({ shirt: '#1f8fd6', shirtStyle: 'tee', emb: '#1f8fd6', pants: '#1f8fd6', belt: null, shoes: '#f4f4f4', glove: '#f7f7f4', catSuit: true, longSleeve: true, hood: '#1f8fd6', height: 1.68, ...STOUT }),
    say: ['ทางลาดตรงนี้ลื่นจังหู!', 'โอ๊ย... ไม่เจ็บ ๆ ชุดมันนุ่ม', 'วันนี้ใส่ชุดแมวสีฟ้ามา เด็ก ๆ ชอบกันใหญ่', 'ขออีกรอบ!'] },
  { id: 'ef', name: 'ครูเอฟ', title: 'ครู · รด.', subj: ['ลูกเสือ/รด.'], teach: [], room: 'staff4', seat: 1, breaks: true, look: M({ ...ARMY, beret: null, cap: '#4a5538', height: 1.75 }),
    say: ['พร้อมลุยเสมอครับ', 'ซ้อมบ่อย ๆ เดี๋ยวก็เก่ง', 'ดื่มน้ำเยอะ ๆ นะ แดดแรง'] },
  { id: 'tb', type: 'teacher', name: 'ครูบอล', title: 'ครูดนตรี', subj: ['ดนตรี'], teach: ['music'], room: 'music', plays: true, look: M({ shirt: '#8a8f96', shirtStyle: 'tee', emb: '#8a8f96', race: ['#d8262e', '#ffd21f'], pants: '#26282d', shoes: '#e8e8e8', skin: SKIN.dark, height: 1.85, build: 1.3, belly: 1.25 }),
    say: ['เข้าห้องดนตรีมาเลย อยากลองเล่นอะไร?', 'ฟังจังหวะให้ดี แล้วค่อยตีกลองนะ', 'เสื้อลายรถแข่งตัวนี้ตัวโปรดเลยนะ'] },
  { id: 't3', type: 'teacher', name: 'ครูอารมณ์', title: 'ครูภาษาอังกฤษ', subj: ['ภาษาอังกฤษ'], teach: ['eng1'], room: 'eng1', desk: true, lunch: true, look: F({ shirt: '#8fb8d8', shirtStyle: 'short', pants: '#2b2f3a', ...THIN, mask: '#dbe7f0', hairStyle: 'pony' }),
    say: ['Good morning จ้ะ!', 'ฝุ่นเยอะ ใส่แมสไว้ดีกว่า', 'วันนี้ตั้งใจเรียนนะลูก'] },
  { id: 'd1', type: 'discipline', name: 'ครูปอ', title: 'ครูสุขศึกษา · มวย · ครูเวร', subj: ['สุขศึกษา'], teach: ['health', 'boxing'], rare: true, walk: 1.4, room: 'academic', seat: 3, look: M({ ...SPORT, shirt: '#2f9e57', height: 1.7, ...PLUMP, stick: true }),
    say: ['เห็นไม้นี่ม้าย? เข้าเรียนให้ตรงเวลานะ!', 'เดินดี ๆ อย่าวิ่งบนระเบียง', 'ใครโดดเรียน ครูตามเจอทุกคน'] },
  { id: 'thong', name: 'ครูธง', title: 'ครูสังคมศึกษา', subj: [], teach: ['social1'], rare: true, route: 'court', room: 'academic', seat: 2, look: M({ ...SPORT, shirt: '#1f5fbf', ...THIN, hairStyle: 'thin' }),
    say: ['วอร์มร่างกายก่อนเล่นกีฬานะ', 'ไปวิ่งกับครูม้าย?', 'เล่นกีฬาแล้วสดชื่นดี'] },
  { id: 't5', type: 'teacher', name: 'ครูด้วง', title: 'ครูพลศึกษา', subj: ['พลศึกษา'], teach: [], route: 'track', look: M({ ...SPORT, shirt: '#d9772b', ...THIN }),
    say: ['เดินรอบสนามวันละรอบ สุขภาพดี', 'สนามเพิ่งตัดหญ้า วิ่งสบายเลย', 'มาเล่นบอลกันตอนเย็นนะ'] },
  { id: 't6', type: 'teacher', name: 'ครูแบงค์', title: 'ครูคอมพิวเตอร์', subj: ['คอมพิวเตอร์'], teach: ['computer'], stay: true, room: 'computer', desk: true, look: M({ shirt: '#4f6d8f', shirtStyle: 'polo', pants: '#26282d', ...PLUMP }),
    say: ['เซฟงานบ่อย ๆ นะ ไฟดับขึ้นมาจะร้อง', 'ครูอยู่ห้องคอมทั้งวันแหละ', 'ลองปิดแล้วเปิดใหม่ดูหรือยัง?'] },
  { id: 'ray', type: 'teacher', name: 'ครูเรย์', title: 'ครูภาษาอังกฤษ', subj: [], teach: ['eng3'], room: 'academic', seat: 4, feeds: true, look: F({ shirt: '#5f8f7a', shirtStyle: 'long', pants: '#2f3f55', helmet: '#e8e8ea', hairStyle: 'bob' }),
    say: ['น้องหมาหิวแล้ว มากินข้าวกันลูก', 'ลูบหัวได้นะ ไม่กัด', 'หมวกกันน็อกหรือ? เดี๋ยวขับรถต่อ เลยไม่ถอด'] },
  { id: 'pin', type: 'teacher', name: 'ครูพิณ', title: 'ครูฟิสิกส์', lisp: true, subj: ['ฟิสิกส์'], teach: ['physics'], room: 'staff2', seat: 1, lunch: true, look: F({ ...PURPLE, ...THIN, hairStyle: 'long' }),
    say: ['สวัสดีจ้ะ', 'วันนี้ใส่สีม่วงมาคู่กับครูกบเลย', 'แรงเท่ากับมวลฟูณฟวามเร่งนะลูก'] },
  { id: 'phat', type: 'teacher', name: 'ครูพัช', title: 'ครู', subj: [], teach: [], room: 'staff2', seat: 3, lunch: true, look: F({ shirt: '#f2d16b', shirtStyle: 'short', skirt: '#4a5a86', height: 1.47, hairStyle: 'bob' }),
    say: ['กระดานข้างบนเอื้อมไม่ถึง ลบให้ครูหน่อยลูก', 'อ่านหนังสือวันละหน้านะ', 'รู้จักบ้านเราให้มากกว่าในหนังสือนะ'] },
  { id: 'kob', type: 'teacher', name: 'ครูกบ', title: 'ครูคณิตศาสตร์', subj: [], teach: ['math1'], room: 'staff2', seat: 0, lunch: true, look: F({ ...PURPLE, ...THIN, hairStyle: 'pony' }),
    say: ['สีม่วงสวยใช่ม้าย?', 'สู้ ๆ นะลูก', 'เย็นนี้กลับบ้านดี ๆ นะ'] },
  { id: 'sai', name: 'ครูทราย', title: 'ห้องนาฏศิลป์', teach: ['dance'], room: 'dance', seat: 0, look: F({ shirt: '#f6f1e4', shirtStyle: 'short', skirt: '#a83246', height: 1.48, ...THIN, hairStyle: 'bun' }),
    say: ['มาซ้อมรำกันม้าย?', 'ครูอยู่ห้องนี้ทั้งวันแหละ แวะมาได้', 'ตั้งวงสวย ๆ หลังตรงนะลูก'] },
  { id: 't4', name: 'ครูAonz อริยสัจ', title: 'บรรณารักษ์', room: 'library', desk: true, look: M({ shirt: '#23283a', suit: '#2e3550', shirtStyle: 'long', pants: '#23283a', tieColor: '#b3202e', emb: '#23283a', hairStyle: 'up', height: 1.74 }),
    say: ['ทุกปัญหามีสาเหตุ และมีทางแก้เสมอ', 'ผมตั้งแบบนี้ใช้เวลาครึ่งชั่วโมงเลยนะ', 'มีสติทุกก้าวนะครับ'] },
  { id: 't7', type: 'teacher', lisp: true, name: 'ครูแต๋น', title: 'ครูภาษาไทย', subj: ['ภาษาไทย'], teach: ['thai1'], room: 'office', seat: 1, look: F({ ...thai('#f7ead2', '#8c2f4a', '#d95f86'), ...PLUMP }),
    say: ['ชุดไทยใส่แล้วสวยทุกคนแหละ', 'วันสำคัญแต่งไทยมาด้วยกันนะ', 'ยิ้มสวย ไหว้สวย ลูก'] },
  { id: 'don', type: 'teacher', name: 'ครูดล', title: 'ครูภาษาไทย', subj: [], teach: ['thai2'], room: 'office', seat: 2, look: F({ ...thai('#f3f0e6', '#2f5f4a', '#e0a83a'), ...PLUMP }),
    say: ['ผ้าไทยเย็นสบาย ใส่ได้ทุกวัน', 'อ่านออกเสียงให้ชัด ๆ นะลูก', 'สวัสดีจ้ะลูก'] },
  { id: 'jaeng', type: 'teacher', name: 'ครูแจง', title: 'ครูภาษาอังกฤษ', subj: [], teach: ['eng4'], room: 'office', seat: 0, lunch: true, look: F(dress('#6fa8c9', { height: 1.48, ...THIN, print: ['#e9f3f8'], hairStyle: 'pony' })),
    say: ['Hello จ้ะ วันนี้ท่องศัพท์มาหรือยัง?', 'ค่อย ๆ ทำ เดี๋ยวก็เสร็จ', 'พักบ้างนะลูก'] },
  { id: 't1', type: 'teacher', name: 'ครูวะ', title: 'ครูคณิตศาสตร์', subj: ['คณิตศาสตร์'], teach: ['math3'], room: 'math3', desk: true, lunch: true, look: M({ ...KHAKI }),
    say: ['สวัสดีครับ', 'การบ้านส่งวันนี้นะ', 'ตั้งใจเรียนนะพวกเรา'] },
  { id: 't8', type: 'teacher', name: 'ครูธร', title: 'ครูภาษาอังกฤษ · โค้ชเปตอง', coach: ['เล็งลูกเป้าก่อน แล้วค่อยโยน', 'ข้อมือนิ่ง ๆ ลูกจะไม่ส่าย', 'ลูกนี้สวย! เอาอีกลูก', 'ยืนในวงให้เต็มเท้านะลูก', 'เก่ง ดาด้า ดูครูโยนนะ'], subj: ['กิจกรรม 3R'], teach: ['eng2'], room: 'eng2', desk: true, look: M({ shirt: '#f6f6f2', shirtStyle: 'short', pants: '#17171b', emb: '#d8d8d2', amulet: true, hairStyle: 'crew' }),
    say: ['คิดดี ทำดีนะลูก', 'เดินทางปลอดภัยนะ', 'ไหว้พระก่อนสอบ แล้วต้องอ่านหนังสือด้วยนะ'] },
  { id: 'orawan', type: 'teacher', name: 'ครูอ้อย', title: 'ครูศิลปะ', subj: ['ศิลปะ'], teach: ['art'], room: 'staff2', seat: 2, look: F(dress('#7a2f55', { ...PLUMP, print: ['#e0b84a', '#c98f3a'], hem: '#e0b84a', hairStyle: 'bun' })),
    say: ['วาดผิดไม่มีหรอก มีแต่วาดไม่เหมือนใคร', 'ลายไทยชุดนี้สวยใช่ม้าย?', 'เดินทางกลับบ้านดี ๆ นะลูก', 'สวัสดีจ้ะ'] },
  { id: 'ti', type: 'teacher', name: 'ครูตี่', title: 'ครูคณิตศาสตร์', subj: [], teach: ['math2'], room: 'math2', desk: true, lunch: true, look: F({ shirt: '#3f8f8a', shirtStyle: 'short', skirt: '#2b3350', height: 1.6, build: 1.3, belly: 1.2, hairStyle: 'bob', glasses: true }),
    say: ['สูตรคูณท่องได้ถึงแม่ไหนแล้วลูก?', 'โจทย์ข้อนี้ไม่ยาก ค่อย ๆ คิด', 'ใครทำเสร็จก่อน ครูมีขนมให้'] },
  { id: 'boem', name: 'นายทะเบียนเบิ้ม', title: 'งานทะเบียน', room: 'office', seat: 4, lunch: true, look: M({ shirt: '#e9eef4', shirtStyle: 'short', pants: '#2b2f3a', height: 1.72, build: 1.24, belly: 1.05, glasses: true, emb: '#c9d2dc' }),
    say: ['มาติดต่องานทะเบียนหรือครับ?', 'เอกสารกองนี้ต้องเสร็จวันนี้', 'ใบ ปพ. ขอล่วงหน้าสามวันนะ'] },
  { id: 'big', name: 'นายทะเบียนบิ๊ก', title: 'งานทะเบียน', room: 'office', seat: 5, lunch: true, look: M({ shirt: '#a9c6e8', shirtStyle: 'short', pants: '#22252c', height: 1.8, build: 1.12, hairStyle: 'side', skin: SKIN.brown, emb: '#8aa9cc' }),
    say: ['กรอกชื่อให้ครบทุกช่องนะครับ', 'เครื่องพิมพ์กระดาษติดอีกแล้ว', 'รอแป๊บนะ เดี๋ยวหาแฟ้มให้'] },
  // a student who cuts his friends' hair at a dining table at the back of the canteen, on the quiet
  { id: 'golf', type: 'barber', seat: 1, dressK: 0, pose: 'game', name: 'กอล์ฟ', tag: 'บาร์เบอร์', title: 'นักเรียน · ช่างตัดผมประจำแก๊ง', look: PUPIL({ height: 1.72, hairStyle: 'twoblock' }),
    say: ['จะตัดผมม้าย? ยืนในวงแดงเลย เดี๋ยวลุกไปตัดให้', 'แป๊บนะ ขอจบตานี้ก่อน', 'ตัดฟรี เลี้ยงน้ำแก้วเดียวพอ', 'ถ้าครูถาม บอกว่าเรานั่งกินข้าวอยู่นะ', 'เมื่อวานมือลั่นนิดเดียวเอง ไม่ต้องกลัว'] },
  { id: 'janitor', type: 'janitor', name: 'นักการภารโรง 1', title: 'นักการภารโรง', walk: 1.0, look: M({ shirt: '#17171a', shirtStyle: 'long', pants: '#141416', cap: '#17171a', trimmer: true, height: 1.66, emb: '#17171a' }),
    say: ['เพิ่งตัดหญ้าเสร็จ สวยม้าย?', 'ทิ้งขยะลงถังด้วยนะหู', 'ระวังเศษหญ้ากระเด็นนะ'] },
  { id: 'janitor2', type: 'janitor', name: 'นักการภารโรง 2', title: 'นักการภารโรง', walk: 1.05, look: M({ shirt: '#17171a', shirtStyle: 'long', pants: '#141416', trimmer: true, height: 1.7, emb: '#17171a', skin: SKIN.brown }),
    say: ['หญ้าโตไวจัง หน้าฝนนี่', 'เครื่องนี้หนักเอาเรื่องอยู่', 'เดี๋ยวไปตัดข้างสนามต่อ'] },
  { id: 'nakob', type: 'driver', name: 'น้ากบรถตู้', title: 'คนขับรถตู้', post: [-25.3, 13.6, Math.PI], look: M({ shirt: '#c8202a', shirtStyle: 'tee', emb: '#c8202a', emblem: 'bull', pants: '#131316', slim: 0.8, belt: null, shoes: '#e8e8e8', skin: SKIN.brown }),
    say: ['ขึ้นรถตู้กับน้าม้าย?', 'มอไซคันแดงนั่น น้าแต่งเองกับมือ', 'คาดเข็มขัดก่อนนะหู'] }
];

// The women's fringes and figures: people come in all shapes.
const FIGURE = {
  dir: ['side', { bust: 1.2, waist: 0.93 }], t0: ['see', { bust: 1.35, waist: 0.89, hips: 1.03 }], t2: ['side', { bust: 1.05, waist: 0.92 }], t9: ['part', { bust: 1.25, waist: 0.89, hips: 1.05 }],
  nurse: ['part', { bust: 0.85, waist: 0.94 }], t3: ['see', { bust: 0.9, waist: 0.93 }], ray: ['side', { bust: 1.15, waist: 0.9, hips: 1.04 }], pin: ['part', { bust: 1.2, waist: 0.92, hips: 1.05 }],
  phat: ['full', { bust: 0.95, waist: 0.98 }], kob: ['see', { bust: 0.75, waist: 0.94 }], sai: ['part', { bust: 1.1, waist: 0.9, hips: 1.05 }], t7: ['part', { bust: 1.2, waist: 0.9, hips: 1.04 }],
  don: ['side', { bust: 1.3, waist: 0.92, hips: 1.03 }], jaeng: ['side', { bust: 0.85, waist: 0.93 }], orawan: ['side', { bust: 1.1, waist: 0.97 }], ti: ['side', { bust: 1.35, waist: 0.94 }]
};
// How old the staff are, in years, and how grey their hair has gone (0 to 1).
const AGE = {
  dir: [57, 0.3], dep: [57, 0.7], somkid: [55, 0.5], d0: [46, 0.15], t0: [53, 0.25], t2: [39], t9: [45, 0.1], nurse: [46, 0.1], thawi: [48, 0.2], ef: [40], tb: [39], t3: [51, 0.2], d1: [48, 0.2], thong: [58, 0.8], t5: [55, 0.6],
  t6: [38], ray: [41], pin: [40], phat: [53, 0.3], kob: [43], sai: [39], t4: [46, 0.2], t7: [56, 0.45], don: [57, 0.6], jaeng: [45, 0.1], t1: [58, 0.75], t8: [50, 0.35], orawan: [55, 0.4], ti: [53, 0.35], boem: [51, 0.3], big: [42],
  janitor: [54, 0.4], janitor2: [52, 0.35], nakob: [47, 0.15]
};
for (const o of CAST) {
  if (FIGURE[o.id]) Object.assign(o.look, { fringe: FIGURE[o.id][0] }, FIGURE[o.id][1]);
  if (AGE[o.id]) [o.look.age, o.look.grey = 0] = AGE[o.id];
}

// The man at the gate, ป้าจิ๊บ of the shop across the road, who also brings food on a motorbike (game/delivery.js),
// and ครูหมี before the shut gate of โรงเรียนวัดไม้เรียง (user; `keeps`: never leaves the place, see talk.js)
export const GATE = [
  { id: 'guard', name: 'ลุงยาม', type: 'guard', title: 'ยามโรงเรียน', walk: 1.1, look: M({ skin: SKIN.brown, hair: '#20160f', build: 0.97, height: 1.7, hairStyle: 'crew', shirt: '#1d2a4a', shirtStyle: 'short', pants: '#1d2a4a', cap: '#1d2a4a', emb: '#ffd21f' }) },
  { id: 'shopkeeper', name: 'ป้าจิ๊บ', type: 'shopkeeper', title: 'ร้านตามสั่งป้าจิ๊บ', walk: 1.0, look: F({ skin: SKIN.light, hair: '#1a1410', build: 1.035, height: 1.635, hairStyle: 'pony', shirt: '#e74c3c', shirtStyle: 'short', pants: '#333', apron: '#f4f4f4', bust: 1.3, waist: 0.93, hips: 1.05 }) },
  { id: 'mee', name: 'ครูหมี', type: 'warden', title: 'ครูเวรประตู ร.ร.วัดไม้เรียง', walk: 1.15, keeps: true, tough: 1.4, power: 1.3, look: M({ skin: SKIN.tan, height: 1.66, build: 1.2, belly: 1.05, hairStyle: 'crew', shirt: '#17171a', shirtStyle: 'polo', pants: '#141416', emb: '#17171a', belt: '#0d0d0f', shoes: '#131313', whistle: '#f2f2ee', age: 44 }),
    say: ['ประตูยังไม่เปิดนะ ไว้วันหลังค่อยมา', 'ครูเฝ้าอยู่นี่แหละ ไม่ไปไหน', 'ข้ามถนนดูรถด้วยนะ แถวนี้รถเร็ว', 'แดดร้อนจัง ขอยืนใต้ป้ายหน่อย', 'โรงเรียนประถมนะ เธอตัวโตไปแล้ว'],
    angry: ['ปรี๊ด!! ทำอะไรของเธอ!', 'กล้ามากนะ มานี่เลย!'] }
];

// The four who sell in the canteen, in the order of its stalls (buildings.js STALLS)
export const VENDORS = [
  { name: 'ป้าจอย', look: F({ height: 1.6, build: 1.42, belly: 1.45, shoulders: 0.92, skin: SKIN.tan, hairStyle: 'low', fringe: 'back', shirt: '#f08cb4', shirtStyle: 'tee', emb: '#f08cb4', pants: '#3a3f52', socks: '#3a3f52', belt: null, apron: '#fdf6ea', shoes: '#4a3a34', age: 50, grey: 0.15 }),
    say: ['เส้นเล็กหรือเส้นใหญ่ดีลูก?', 'น้ำซุปนี่ป้าเคี่ยวตั้งแต่ตีห้า', 'ชิมก่อนปรุงนะลูก พริกป้าเผ็ดจริง', 'ผักเพิ่มได้ ไม่คิดตังค์'] },
  { name: 'พี่เต้ย', look: M({ height: 1.75, build: 0.84, skin: SKIN.tan, hairStyle: 'twoblock', shirt: '#f2f2ee', shirtStyle: 'tee', emb: '#f2f2ee', pants: '#23262e', belt: null, apron: '#2f3a4c', shoes: '#26282c', age: 29 }),
    say: ['ต้มหรือทอดดีน้อง? ผสมก็มี', 'น้ำจิ้มสูตรพี่เอง ขิงถึง พริกถึง', 'เอาหนังไม่เอาหนัง บอกได้เลย', 'น้ำซุปเติมได้ ไม่ต้องเกรงใจ'] },
  { name: 'ลุงเล็ก', look: M({ height: 1.76, build: 0.98, belly: 0.45, skin: SKIN.tan, hair: '#ffffff', hairStyle: 'side', shirt: '#e9e2cf', shirtStyle: 'short', emb: '#e9e2cf', pants: '#4a4238', belt: '#2c211a', apron: '#7a4a2c', shoes: '#2c211a', age: 64 }),
    say: ['ชาเย็นหรือชาร้อนดีหลาน?', 'ลุงชงแบบโบราณ ใช้ถุงผ้า หอมกว่า', 'หวานน้อยบอกลุงก่อนนะ', 'แก้วนี้แก่ชานิด กินแล้วไม่ง่วงในคาบ'] },
  {
    name: 'พี่น้อย', look: M({ hair: '#d8a23a', hairStyle: 'side', height: 1.78, build: 1.1, belly: 0.65, shirt: '#dca253', shirtStyle: 'tee', emb: '#dca253', pants: '#dca253', leopard: true, apron: '#7b46b8', belt: null, shoes: '#f4f4f4' }),
    say: ['มาจ้ะน้อง วันนี้เอาแกงอะไรดีจ๊ะ?', 'ข้าวสวยร้อน ๆ เพิ่มข้าวฟรีจ้า', 'ลายเสือดาวทั้งชุด ตัวโปรดพี่เลยนะ', 'ไข่เจียวกรอบ ๆ พี่ทอดใหม่ให้เลย', 'กินให้อิ่มนะจ๊ะ บ่ายจะได้ไม่หลับในห้อง']
  }
];

// The athletes at the track, all day long: they do not go to lessons (nicknames from the
// council's list, looks made up).
// Hit one and all of them come (npc.js rally). `jog`: runs laps, starting that
// far round; otherwise warms up at `post` [x, z] beside the start.
const RUN = (o) => M({ adult: false, shirt: '#1f5fbf', shirtStyle: 'tee', emb: '#ffd21f', pants: '#15182a', pantsStyle: 'shorts', belt: null, shoes: '#f0f0f0', slim: 0.92, ...o });
// A pupil's name as the game shows it: with the class behind it (user), so that two people of one name can
// be told apart. `tag` stands there instead where no class is known.
export const fullName = (d) => { const c = d.tag || (/^ม\.(\d\/\d)/.exec(d.title || '') || [])[1]; return c && !d.name.endsWith(c) ? d.name + ' ' + c : d.name; };
export const ATHLETES = [
  { id: 'eggoat', name: 'ไข่โอ้ต', title: 'ม.6/1 · นักกีฬาวิ่ง', post: [31, 34.2], face: Math.PI, look: RUN({ shirt: '#d8262e', hairStyle: 'twoblock', skin: SKIN.brown, height: 1.73 }),
    say: ['มาซ้อมวิ่งกันม้าย? เข้ามาในวงแดงเลย', 'วิ่งทุกวัน เดี๋ยวก็เร็วขึ้นเอง', 'หายใจให้เป็นจังหวะ อย่ากลั้น', 'คริสตัลเขียวของเราแอบไว้หลังบ้านตรงข้ามโรงเรียน อย่าบอกครูนะ'] },
  { id: 'pop', name: 'ป็อปปี้', title: 'นักกีฬาวิ่ง', tag: 'นักวิ่ง', jog: 0, look: RUN({ hairStyle: 'crew', height: 1.76 }),
    say: ['อีกรอบเดียว!', 'วันนี้ลมดี วิ่งสบาย', 'อย่าขวางลู่นะ'] },
  { id: 'omsin', name: 'ออมสิน', title: 'ม.6/2 · นักกีฬาวิ่ง', jog: 6, look: RUN({ hairStyle: 'side', height: 1.7, ...THIN, hunch: 0.16, amulet: true }),
    say: ['เก็บแรงไว้โค้งสุดท้าย', 'หิวน้ำจังหู', 'วิ่งคู่กันม้าย?'] },
  { id: 'tonkla', name: 'ต้นกล้า', title: 'นักกีฬาวิ่ง', tag: 'นักวิ่ง', post: [21.5, 41.5], look: RUN({ hairStyle: 'middle', height: 1.75 }),
    say: ['ยืดเส้นก่อนวิ่งทุกครั้งนะ', 'เมื่อวานซ้อมหนัก ขายังตึงอยู่เลย'] },
  { id: 'arm', name: 'อาร์ม', title: 'นักกีฬาวิ่ง', tag: 'นักวิ่ง', post: [24, 42.6], look: RUN({ hairStyle: 'short', height: 1.76, build: 1.08 }),
    say: ['แข่งคราวหน้าต้องได้เหรียญ', 'ใครเร็วสุดในกลุ่มหรือ? ก็ไข่โอ้ตนั่นแหละ'] },
  { id: 'dan', crew: 'm41', name: 'แดน', title: 'ม.4/1 · นักกีฬาวิ่ง', jog: 3, look: RUN({ hairStyle: 'spiky', height: 1.7, skin: SKIN.brown }),
    say: ['พักแป๊บ เดี๋ยววิ่งต่อ', 'รองเท้าคู่นี้วิ่งดีจัง', 'วิ่งทั้งวัน ดีกว่านั่งทั้งวัน'] }
].map((o) => ({ type: 'athlete', squad: true, walk: 1.4, ...o }));
// Two more whose pictures hang with theirs (user): ครูด้วง, and ฟีฟ่า, who has left school
// and is only a picture (never one of the people who walk about)
export const HONOURS = [
  { name: 'ครูด้วง สปอร์ต', sub: 'ครูพลศึกษา · โรงเรียนไม้เรียงประชาสรรค์', look: CAST.find((o) => o.id === 't5').look },
  { name: 'ฟีฟ่า', sub: 'ศิษย์เก่า · โรงเรียนไม้เรียงประชาสรรค์', look: RUN({ hairStyle: 'sweep', height: 1.74, skin: SKIN.tan }) }
];

// Two pupils who wander about the school with their eyes on the ground, and the two who
// sell things in the workshop. (Made-up people: the names and looks are the council's.)
// power: how hard they hit against an ordinary pupil. life: blows they can take.
// bumps: walked into that many times they strike at once; between the two, by the mood of the day.
export const ROAMERS = [
  { id: 'prachya', type: 'roamer', name: 'ปรัชญา', title: 'ม.3/3', junior: true, dressK: 1, walk: 1.3, temper: true, bumps: [2, 2], power: 1.5, life: 5, loop: 0, look: PUPIL({ height: 1.8, build: 1.22, skin: SKIN.light, hairStyle: 'crew', down: 0.42, hunch: 0.1 }),
    say: ['อย่ามายุ่ง', 'มองไหร', 'หลีกไป', 'วันนี้อารมณ์ไม่ดี'], angry: ['อยากมีเรื่องหรือ!', 'หาเรื่องหรือ!', 'มาดิ!'], hit: ['หนอย!', 'เจอนี่!'] },
  { id: 'chu', type: 'roamer', name: 'ชูมิวสิค', title: 'ม.6/4', dressK: 0, walk: 1.15, pen: true, touchy: 4, bumps: [2, 3], power: 5, loop: 1, look: PUPIL({ height: 1.56, build: 0.84, skin: SKIN.brown, hairStyle: 'short', down: 0.46, hunch: 0.16, soil: 1, gear: 'speaker' }),
    say: ['...', 'หลีกหน่อย', 'เดินดูพื้นอยู่ อย่ากวน', 'ไม่มีไหร'], angry: ['อย่ามาแตะ!', 'เตือนแล้วนะ!'], hit: ['บอกแล้วว่าอย่า!'] },
  // the pupils' president, busy with papers, who never sees the hole in the drain (skits.js)
  { id: 'tonor', type: 'roamer', name: 'ประธานต้นอ้อ', title: 'ประธานนักเรียน', wear: 'pe', dressK: 1, walk: 1.3, trips: 'drain', nonstop: true, route: ['drainC', 'drainD', 'drainE', 'drainA'], look: F({ adult: false, headScale: 1.045, height: 1.6, build: 1.44, belly: 1.45, shoulders: 0.9, skin: PALE, socks: PALE, hairStyle: 'pony', arm: 'board' }),
    say: ['สภานักเรียนยินดีรับฟังทุกปัญหา', 'เดี๋ยวประชุมต่อ ขอเดินคิดก่อน', 'เอกสารเยอะจนไม่ได้มองทางเลย', 'ใครเห็นฝาท่อบ้าง?'], angry: ['เรื่องนี้เข้าที่ประชุมแน่!', 'ใจเย็นก่อน คุยกันดี ๆ!'] }
];
// Pupils the council added by nickname, each with things of their own. `cls`: the class whose
// lessons they follow (npc.js CLASSES), `title`: the class they say they are in. at: [room,
// seat] where they sit with their friends at breaks, or a place in the yard.
// Against an ordinary pupil: tough = blows they take, power = how hard they hit, haste = how
// fast they strike, pace = how fast they move in a fight, rise = how fast they are up again,
// stagger = seconds they reel from a blow, evade = 30 blows in 100 come to nothing (user; npc.js evades).
// touchy: teased that many times, they go for the player. smell: they smell of work and mud, and of what.
// day: where they stay all day instead (a room and their `place` in it, or the pétanque courts).
// gang: they come to school and go home together. loud: heard from further off.
// crew: a gang they belong to as well (or without coming to school with it); a gang helps its own (npc.js rally).
// eats: queues in the canteen at noon. kicks: plays football after school.
const HOODY = (c) => ({ shirt: c, shirtStyle: 'long', hoodie: c, crest: false, emb: c, collar: '#f4f5f2' });
const HOODED = (c, sleeves) => ({ ...HOODY(c), sleeves, hoodUp: sleeves, scarf: null, beret: null }); // (the hood pulled up over the head)
const JACKET = (c) => ({ shirt: c, shirtStyle: 'long', jacket: c, collar: null, crest: false, scarf: null, beret: null, tie: null, emb: c, belt: null });
const OPEN = (c) => ({ shirt: c, shirtStyle: 'long', open: c, crest: false, emb: c, collar: '#f4f5f2' }), VARSITY = { shirt: '#c22a34', shirtStyle: 'long', varsity: '#f4f5f2', sleeves: '#f4f5f2', collar: null, crest: false, scarf: null, beret: null, tie: null, emb: '#f4f5f2' }; // (open: the zip not done up)
const DENIM = (c) => ({ shirt: c, shirtStyle: 'long', denim: c, crest: false, emb: c, collar: '#4f7093', scarf: null, beret: null, tie: null });
const TEAM = (c, ...bands) => ({ shirt: c, shirtStyle: 'long', sport: bands, collar: null, crest: false, scarf: null, beret: null, tie: null, emb: c }), STRIPED = (c, band) => ({ ...TEAM(c), sport: null, stripes: band }); // sweaters: a chevron over the chest and bands round the arms, or stripes all the way down
const TRACK = (c, piping) => ({ shirt: c, shirtStyle: 'long', track: piping, collar: null, crest: false, scarf: null, beret: null, tie: null, emb: c }); // a sports jacket zipped up: two pipings down the arms
const NAVY = '#2450a8', RED = '#c22a34', YELLOW = '#e8b92a';
const GIRL = (o) => F({ adult: false, headScale: 1.045, ...o }), GANG_G = { type: 'student', cls: 9, title: 'ม.5/2', gang: 'girls52', often: true }, GANG_B = { type: 'student', cls: 9, title: 'ม.5/2', gang: 'boys52', often: true };
const G41 = { type: 'student', cls: 6, title: 'ม.4/1', gang: 'm41' }, G61 = { type: 'student', cls: 10, title: 'ม.6/1' }, G62 = { type: 'student', cls: 11, title: 'ม.6/2' };
const G21 = { type: 'student', cls: 2, title: 'ม.2/1', eats: true }, G31 = { type: 'student', cls: 4, title: 'ม.3/1', eats: true, often: true }, G42 = { type: 'student', cls: 7, title: 'ม.4/2', gang: 'chimi', eats: true, often: true };
const G23 = { ...G21, title: 'ม.2/3', gang: 'b23' }, G12 = { type: 'student', cls: 1, title: 'ม.1/2', gang: 'm1', eats: true };
const G64 = { ...G62, title: 'ม.6/4' }, G63 = { ...G62, title: 'ม.6/3' }, NAMTABLE = { gang: 'namtable', day: 'namtable' }, FARM = { gang: 'farm', from: 'vroad8' }, WELD = { glove: '#9a6a3a', apron: '#7a5232' }, SHOP = { gang: 'shop', day: 'career1', pals: true }; // (ม.6/3 and ม.6/4 have no lessons in the game: these have a place of their own all day)
const G32 = { type: 'student', cls: 5, title: 'ม.3/2' }, B32 = { ...G32, gang: 'b32', wear: 'uniform' }, G51 = { type: 'student', cls: 8, title: 'ม.5/1' }, G53 = { ...G51, title: 'ม.5/3', gang: 'b53' }; // (nor has ม.5/3)
const TWIN = { height: 1.72, build: 0.84, skin: PALE, hairStyle: 'long', fringe: 'part', look: 90 };
export const CLASSMATES = [
  { id: 'mek', type: 'student', cls: 11, title: 'ม.6/2', k: 5, name: 'เมฆ', day: 'tattoo', sells: 'ink', tough: 2, power: 2.5, evade: 'block', up: 0.005, touchy: 4, smell: '(คลุกกับหมามาก่อนเปิดร้าน)', look: PUPIL({ height: 1.68, build: 1.27, belly: 1.25, hairStyle: 'curtain', under: '#ff7fb0', soil: 1 }),
    say: ['เมฆแทททู เชิญครับ ดูลายก่อนได้', 'ลายเสือวันนี้คมมาก มาลองดิ', 'หิวอีกแล้วหู เที่ยงยัง?', 'ร้านอยู่ในห้องน้ำ แต่เข็มเปลี่ยนใหม่ทุกคนนะ'], angry: ['อย่ามาเล่นแรงนะ เราหนักกว่า!', 'จะเอาใช่ม้าย!'] },
  { id: 'ta', type: 'student', cls: 10, title: 'ม.6/1', k: 5, name: 'ตาต้า', at: ['b1stone', 12], boxer: true, home: true, tough: 1.2, power: 1.2, haste: 6, pace: 1.5, evade: 'dodge', up: 0.005, stagger: 0.2, look: PUPIL({ height: 1.71, build: 1.08, shoulders: 1.07, skin: SKIN.brown, hairStyle: 'crop', gear: 'pack', packStraps: '#1d1f25' }),
    say: ['เย็นนี้ไปซ้อมห้องครูปอ', 'งานวัดปีนี้ขึ้นชกอีก มาเชียร์ด้วย', 'การ์ดอย่าตก จำไว้เลย'], angry: ['มาดิ ซ้อมมาทุกวัน!', 'เข้ามาเลย!'], hit: ['ช้าไป!', 'การ์ดตก!'] },
  // the girls of ม.5/2, always together; all of ม.5/2 sit in the second pavilion by the pétanque courts, and often (user)
  { ...GANG_G, id: 'fa', k: 5, name: 'ฟ้า', at: ['petsalas', 10], over: HOODY(NAVY), look: GIRL({ height: 1.63, skin: SKIN.tan, hairStyle: 'pony', fringe: 'see', look: 91 }), say: ['วันนี้ไปนั่งศาลาเดิมนะ ข้างลานเปตอง', 'รอแฝดก่อน เดี๋ยวตามมา', 'ถ่ายรูปกัน ๆ ครบหกคนพอดี'] },
  { ...GANG_G, id: 'baikhao', k: 6, name: 'ใบข้าว', at: ['petsalas', 11], over: HOODY(RED), look: GIRL({ height: 1.58, build: 1.12, belly: 0.5, skin: SKIN.tan, hairStyle: 'bob', fringe: 'full', look: 92 }), say: ['ใครมีขนมบ้าง แบ่งกัน', 'เที่ยงนี้กินอะไรกันดี', 'การบ้านข้อสามใครทำได้มั่ง'] },
  { ...GANG_G, id: 'khana', k: 7, name: 'คะน้า', at: ['petsalas', 12], over: HOODY(YELLOW), look: GIRL({ ...TWIN, band: YELLOW }), say: ['เราคะน้า คนใส่เสื้อเหลือง จำไว้นะ', 'หมูกรอบอยู่ไหน เห็นม้าย?', 'พี่คนโตคือเรา ห้านาที'] },
  { ...GANG_G, id: 'mukrop', k: 8, name: 'หมูกรอบ', at: ['petsalas', 15], over: HOODY(NAVY), look: GIRL({ ...TWIN, band: NAVY }), say: ['เราหมูกรอบ ไม่ใช่คะน้า', 'ครูเรียกผิดคนทั้งเทอมเลย', 'อย่าสั่งผัดคะน้าหมูกรอบต่อหน้าเรานะ'] },
  { ...GANG_G, id: 'mochi', k: 9, name: 'โมจิ', at: ['petsalas', 16], look: GIRL({ height: 1.64, build: 1.24, belly: 0.95, skin: SKIN.brown, hairStyle: 'low', fringe: 'side', hairband: '#ff6f9c', look: 93 }), say: ['ไปโรงอาหารกันม้าย เราเลี้ยงน้ำ', 'ขำจนปวดท้องแล้วหู', 'เย็นนี้ร้านป้าจิ๊บนะ'] },
  { ...GANG_G, id: 'niu', k: 10, name: 'นิว', at: ['petsalas', 17], look: GIRL({ height: 1.63, build: 0.85, skin: SKIN.brown, hairStyle: 'ear', fringe: 'side', clip: '#f2c21c', look: 94 }), say: ['เราวิ่งไปจองศาลาไว้แล้ว', 'คาบหน้าใครนั่งกับเรา', 'เบาเสียงหน่อย ครูเดินมา'] },
  // the boys of ม.5/2: two of them play in the MP band, at assembly and after school in ครูบอล's room
  { ...GANG_B, id: 'kan', k: 11, name: 'กาน', at: ['petsalas', 13], band: 'strum', look: PUPIL({ height: 1.67, build: 1.14, belly: 0.55, skin: SKIN.light, hairStyle: 'bowl', gear: 'guitar', strap: '#3a2a20' }), say: ['เย็นนี้ซ้อมวงห้องครูบอล มาดูได้', 'สายกีตาร์ขาดอีกแล้ว', 'เพลงใหม่ใกล้ได้แล้ว เหลือท่อนโซโล่'] },
  { ...GANG_B, id: 'ko', k: 13, name: 'โก้', at: ['petsalas', 14], fan: 2, look: PUPIL({ height: 1.7, build: 1.0, skin: SKIN.brown, hairStyle: 'side', beard: true, arm: 'tea' }), say: ['ชาเย็นแก้วนี้หวานกำลังดี', 'ยามหน้าโรงเรียนยกมือไหว้เราทุกเช้า', 'เดี๋ยวไปนั่งฟังพวกมันซ้อมวง'] },
  { ...GANG_B, id: 'kit', k: 14, name: 'กิต', at: ['petsalas', 18], idles: true, band: 'drum', look: PUPIL({ height: 1.61, build: 1.25, belly: 1.05, skin: SKIN.light, hairStyle: 'curly', gear: 'drum', arm: 'sticks' }), say: ['ตุ้ม ตุ้ม แต๊ก!', 'ไม้กลองคู่นี้ครูบอลให้มา', 'ใครเคาะม้านั่ง จังหวะดีนิ', 'ฟ้า3/2 ฟังท่อนนี้ดิ ตุ้ม แต๊ก ตุ้มตุ้ม แต๊ก'] },
  // ฟ้า 3/2 (the class is part of the name) and กิต like to sit together (user): side by side in the pavilion, out of every other lesson (`idles`), and at band practice
  { ...G32, id: 'fa32', k: 5, name: 'ฟ้า', gang: 'boys52', at: ['petsalas', 19], idles: true, fan: 3, look: GIRL({ height: 1.61, build: 0.82, skin: PALE, socks: PALE, hairStyle: 'half', fringe: 'see', bow: '#5aa8d8', look: 129 }), say: ['ฟ้า3/2 ค่ะ คนละฟ้ากับ 5/2 นะ', 'กิตเคาะม้านั่งทั้งวัน เราจำจังหวะได้หมดแล้ว', 'ศาลานี้ลมดี เสียงกลองก็ดี', 'กิต ท่อนเมื่อกี้เอาอีกรอบดิ'] },
  { id: 'khiao', type: 'student', cls: 7, title: 'ม.4/4', k: 6, name: 'เขียว', at: ['b1stone', 17], touchy: 3, smell: '(ช่วยที่บ้านกรีดยางมา)', look: PUPIL({ height: 1.75, build: 1.15, belly: 0.6, skin: SKIN.dark, hairStyle: 'short', down: 0.44, hunch: 0.12, soil: 1 }),
    say: ['...', 'เสื้อนี้เพิ่งซักเมื่อวาน...', 'ช่วยพ่อกรีดยางมา ยังไม่ได้นอนเลย'], angry: ['พอแล้ว!!', 'ทนมานานแล้วนะ!'] },
  { ...G63, id: 'than', k: 31, name: 'ธัน', day: 'petsalas', place: 1, look: PUPIL({ height: 1.66, build: 0.85, skin: SKIN.light, hairStyle: 'side', brows: true, arm: 'bag' }),
    say: ['กระเป๋าใบนี้เบา เพราะลืมเอาหนังสือมา', 'มองคิ้วเราทำไม', 'เห็นคะน้าม้าย... เปล่า ๆ ไม่มีไหร'], angry: ['เล่นแรงไปแล้วนะ!', 'กระเป๋าเรา! ระวังดิ!'] },
  // the player's own class: at their lessons, and in free periods and breaks at the tables under the white building
  { ...G41, id: 'thee', k: 9, name: 'ทีน', at: ['b2-under1', 4], look: PUPIL({ height: 1.69, build: 0.95, skin: SKIN.light, hairStyle: 'twoblock', fringe: 'low', watch: '#15161a' }), say: ['นั่งนี่แหละ ลมเย็นดี', 'กี่โมงแล้ว... อ๋อ นาฬิกาอยู่ที่เรานี่เอง', 'ผมยาวแล้ว ครูยังไม่เห็น เงียบ ๆ ไว้'] },
  { ...G41, id: 'thanat', k: 10, name: 'ธนัท', at: ['b2-under1', 5], look: PUPIL({ height: 1.65, build: 1.27, belly: 1.05, skin: SKIN.tan, hairStyle: 'side' }), say: ['พลังในตัวเรายังไม่ตื่น... รอก่อน', 'เมื่อคืนดูถึงตอนจบเลย', 'ใครมีขนมบ้าง'] },
  { ...G41, id: 'tonkhao', k: 11, name: 'ต้นข้าว', at: ['b2-under1', 0], look: GIRL({ height: 1.56, build: 0.84, skin: SKIN.dark, socks: SKIN.dark, hairStyle: 'pony', fringe: 'see', look: 95 }), say: ['โต๊ะนี้ของห้องเรา', 'คาบนี้ครูเข้าม้าย?', 'ใครลืมสมุดไว้ใต้โต๊ะนิ'] },
  { ...G41, id: 'baitong', k: 12, name: 'ใบตอง', at: ['b2-under1', 1], over: HOODY('#f2a3c0'), look: GIRL({ height: 1.63, build: 0.91, skin: SKIN.light, hairStyle: 'long', fringe: 'part', look: 96 }), say: ['นั่งใต้อาคารเย็นกว่าในห้องอีก', 'รอจูนกับโบอิ้งก่อน', 'การบ้านเสร็จแล้ว ห้ามขอลอกนะ'] },
  { ...G41, id: 'june', k: 13, name: 'จูน', at: ['b2-under1', 2], look: GIRL({ height: 1.58, build: 1.15, belly: 0.5, skin: FAIR, hairStyle: 'wavy', waves: 2.1, fringe: 'side', look: 97 }), say: ['ผมหยักศกธรรมชาตินะ ไม่ได้ดัด', 'ไปซื้อน้ำกันม้าย', 'ขำอะไรกัน เล่าให้ฟังมั่ง'] },
  { ...G41, id: 'boeing', k: 14, name: 'โบอิ้ง', at: ['b2-under1', 3], look: GIRL({ height: 1.6, build: 1.14, belly: 0.55, skin: SKIN.light, hairStyle: 'bob', fringe: 'full', look: 98 }), say: ['ใครเอาปากกาเราไป', 'เที่ยงนี้เราเลี้ยงลูกชิ้น', 'นั่งด้วยกันดิ ที่ว่างอยู่'] },
  // ม.6/2 (เมฆ is above, ออมสิน at the track). The boys: two more for the MP band
  { ...G62, gang: 'boys62', id: 'gan', k: 6, name: 'กัน', at: ['sala', 4], band: 'strum', look: PUPIL({ height: 1.78, build: 0.8, skin: SKIN.tan, hairStyle: 'comma', gear: 'bass', strap: '#1c1c20' }), say: ['เบสสายสี่ขาดอีกแล้ว', 'เย็นนี้ซ้อมวง อย่าลืมนะแบท', 'ฟังเสียงต่ำ ๆ ดิ นั่นแหละเบสเรา'] },
  { ...G62, gang: 'boys62', id: 'bat', k: 7, name: 'แบท', at: ['sala', 5], band: 'strum', look: PUPIL({ height: 1.65, build: 1.26, belly: 1.05, skin: SKIN.brown, hairStyle: 'sweep', fringe: 'low', gear: 'electric', strap: '#8a2f3c' }), say: ['โซโล่ท่อนนี้ซ้อมมาทั้งอาทิตย์', 'ผมไม่ได้บังตา เราหลับตาเล่นได้', 'ใครเห็นปิ๊กเราบ้าง'] },
  { ...G62, crew: 'boys62', id: 'jo', k: 8, name: 'จ๋อ', day: 'barber', place: 2, pose: 'eat', look: PUPIL({ height: 1.63, build: 1.25, belly: 0.5, shoulders: 1.1, skin: SKIN.brown, hairStyle: 'crew' }), say: ['เย็นนี้ยกเวทต่ออีกสองเซ็ต', 'กินไข่ไปหกฟองเมื่อเช้า', 'ใครจะงัดข้อ มา ๆ', 'กอล์ฟ ตานี้ชนะยัง? ข้าวเย็นหมดแล้ว'], angry: ['ซ้อมมาทุกวันนะเว้ย!', 'เล่นแรงใช่ม้าย!'] },
  { ...G62, id: 'keng', crew: 'boys62', k: 9, name: 'เก่ง', day: 'petanque', look: PUPIL({ height: 1.72, skin: SKIN.tan, hairStyle: 'sweep', arm: 'bag' }), say: ['รอคนอยู่ เดี๋ยวก็มา', 'ลูกนี้ชิดแก่นเลย เห็นม้าย', 'โทรศัพท์สั่นทั้งวัน ตอบไม่ทัน'] },
  // the girls: four who are always together...
  { ...G62, gang: 'girls62', id: 'muai', k: 10, name: 'หมวย', at: ['sala', 0], look: GIRL({ height: 1.65, build: 1.57, belly: 1.9, shoulders: 0.9, skin: SKIN.light, hairStyle: 'low', fringe: 'part', hairband: '#e0405a', look: 99 }), say: ['มองไหร มีไหรจะพูดก็พูดมา', 'พูดตรงแบบนี้แหละ รับไม่ได้ก็เดินผ่านไป', 'ซิม เอาน้ำมาแก้วนึง เร็ว ๆ'], angry: ['มือบอนนักนะ! เดี๋ยวได้รู้เรื่อง!', 'กล้าดียังไงห๊ะ!'] },
  { ...G62, gang: 'girls62', id: 'sim', k: 11, name: 'ซิม', at: ['sala', 2], over: JACKET('#f1f2ee'), look: GIRL({ height: 1.65, build: 1.44, belly: 1.5, shoulders: 0.9, skin: SKIN.dark, socks: SKIN.dark, hairStyle: 'bob', fringe: 'side', look: 100 }), say: ['แจ็กเก็ตขาว ห้ามใครเอามือเปื้อนมาจับ', 'หมวยมันปากร้าย แต่ใจดีนะ', 'ใครจะไปโรงอาหารบ้าง'] },
  { ...G62, gang: 'girls62', id: 'tong', k: 12, name: 'ตอง', at: ['sala', 1], look: GIRL({ height: 1.65, build: 0.84, skin: PALE, hairStyle: 'long', fringe: 'see', look: 101 }), say: ['หมวยเบา ๆ หน่อย คนมองหมดแล้ว', 'แดดแรงจัง นั่งในศาลานี่แหละ', 'ปรางถ่ายรูปให้หน่อย'] },
  { ...G62, gang: 'girls62', id: 'prang', k: 13, name: 'ปราง', at: ['sala', 3], look: GIRL({ height: 1.6, build: 1.27, belly: 0.9, shoulders: 0.94, skin: SKIN.light, hairStyle: 'ear', fringe: 'full', hairband: '#7ac8e8', look: 102 }), say: ['วันนี้ใครเลี้ยงน้ำ', 'เล่ามา ๆ เมื่อกี้พลาดท่อนไหนไป', 'การบ้านเหลืออีกสองข้อเอง'] },
  // ...and three with พั้นช์ of ม.6/1, who is น้ำเพชร's girlfriend
  { ...G62, gang: 'greentable', id: 'namphet', k: 14, name: 'น้ำเพชร', at: ['b1table', 0], look: GIRL({ height: 1.67, build: 0.95, skin: SKIN.light, hairStyle: 'long', fringe: 'part', clip: '#f4f4f4', look: 103 }), say: ['นั่งข้างพั้นช์แล้วไม่ง่วงเลย', 'ตูนอย่าแย่งขนมชมพู่ดิ', 'เย็นนี้กลับพร้อมกันนะพั้นช์'] },
  { ...G62, gang: 'greentable', id: 'toon', k: 15, name: 'ตูน', at: ['b1table', 2], look: GIRL({ height: 1.69, build: 1.42, belly: 1.45, shoulders: 0.9, skin: SKIN.dark, socks: SKIN.dark, hairStyle: 'pony', fringe: 'full', hairband: '#5ab84a', look: 104 }), say: ['ผักในจานใครไม่กิน เอามานี่', 'เดินช้า ๆ ก็ถึงเหมือนกัน', 'สองคนนั้นหวานกันอีกแล้ว ชมพู่ดูดิ'] },
  { ...G62, gang: 'greentable', id: 'chomphu', k: 16, name: 'ชมพู่', at: ['b1table', 3], look: GIRL({ height: 1.65, build: 0.96, skin: PALE, hairStyle: 'half', fringe: 'see', bow: '#ff8fb0', look: 105 }), say: ['ชมพู่คนนะ ไม่ใช่ผลไม้', 'โบว์อันนี้เพิ่งซื้อมา สวยม้าย', 'หมาครูเรย์มองขนมเราอีกแล้ว'] },
  // ม.6/1 (ตาต้า is above, ไข่โอ้ต at the track)
  { ...G61, id: 'tiwly', crew: 'girls61', k: 6, name: 'ทิวลี่', day: 'art', place: 26, pose: 'play', loud: true, look: PUPIL({ height: 1.8, build: 1.42, belly: 1.45, shoulders: 0.9, skin: SKIN.dark, hairStyle: 'ear', fringe: 'side', hairband: '#ff6f9c' }),
    say: ['ว้ายยย! ใครเอาพู่กันเบอร์แปดของหนูไปคะ!!', 'เดินเบา ๆ ค่ะคุณ! สีหกหมดแล้ว!!', 'รูปนี้สวยมาก หนูวาดเอง จบนะคะ!', 'ห้องศิลปะอยู่ชั้นนี้ค่า! ไม่ใช่ทางลัด!!', 'ได้ยินถึงสนามเลยหรือคะ? ดีค่ะ!!'], angry: ['ว้าย! มือหนักนักนะคะ!!', 'เดี๋ยวแม่สาดสีเลยค่ะ!!'] },
  { ...G61, gang: 'girls61', id: 'khaofang', k: 7, name: 'ข้าวฟ่าง', at: ['salas', 6], look: GIRL({ height: 1.55, build: 1.42, belly: 1.45, shoulders: 0.9, skin: SKIN.light, hairStyle: 'braids', fringe: 'see', band: '#f2c21c', look: 106 }), say: ['...หือ? เมื่อกี้ใครเรียกเรานะ', 'เดินมาทำไหรตรงนี้นะ ลืมแล้ว', 'วันนี้วันพุธใช่ม้าย... อ้าว ไม่ใช่หรือ'] },
  { ...G61, id: 'dada', crew: 'girls61', k: 8, name: 'ดาด้า', day: 'petanque', bowls: true, look: GIRL({ height: 1.63, build: 0.94, skin: SKIN.light, hairStyle: 'wavy', fringe: 'side', look: 107 }), say: ['อีกตาเดียวน่า ลูกนี้เข้าแน่', 'สนามสามพื้นดีสุด เชื่อเรา', 'อยู่ตรงนี้ทั้งวัน ใครจะมาแข่งก็มา'] },
  { ...G61, gang: 'greentable', id: 'punch', crew: 'girls61', k: 9, name: 'พั้นช์', at: ['b1table', 1], look: GIRL({ height: 1.65, build: 1.41, belly: 1.4, shoulders: 0.9, skin: SKIN.dark, socks: SKIN.dark, hairStyle: 'long', fringe: 'full', look: 108 }), say: ['น้ำเพชรหิวน้ำม้าย เดี๋ยวไปซื้อให้', 'แฟนเราอยู่ห้องข้าง ๆ พักทีไรก็วิ่งมาหา', 'ที่ตรงนี้จองไว้ให้น้ำเพชร'] },
  { ...G61, gang: 'girls61', id: 'noei', k: 10, name: 'เนย', at: ['salas', 3], look: GIRL({ height: 1.6, build: 1.28, belly: 0.9, shoulders: 0.94, skin: SKIN.dark, socks: SKIN.dark, hairStyle: 'bob', fringe: 'full', bow: '#f2c21c', look: 109 }), say: ['ขนมปังปิ้งร้านป้าจิ๊บหรอยจัง', 'ว่านเอาการบ้านมาแลกกันดู', 'ลมตรงนี้เย็นดี'] },
  { ...G61, gang: 'girls61', id: 'wan', k: 11, name: 'ว่าน', at: ['salas', 4], look: GIRL({ height: 1.6, build: 1.29, belly: 0.95, shoulders: 0.94, skin: SKIN.light, hairStyle: 'low', fringe: 'see', hairband: '#5ab88a', look: 110 }), say: ['ข้าวฟ่างเหม่ออีกแล้ว ใครสะกิดที', 'คาบหน้าสอบเก็บคะแนนนะ', 'แลกขนมกันม้าย'] },
  { ...G61, gang: 'girls61', id: 'thuek', k: 12, name: 'ถึก', at: ['salas', 5], look: GIRL({ height: 1.64, build: 1.32, belly: 1.0, shoulders: 0.94, skin: SKIN.dark, socks: SKIN.dark, hairStyle: 'pony', fringe: 'side', bow: '#ff6f9c', look: 111 }), say: ['โต๊ะตัวนั้นเรายกเองคนเดียว', 'ใครให้ช่วยถือของ บอกมาเลย', 'ปรัชญาได้ยินชื่อเราทีไร หันขวับทุกที'] },
  { ...G61, gang: 'girls61', id: 'mini', k: 13, name: 'มินิ', at: ['salas', 7], look: GIRL({ height: 1.58, build: 1.28, belly: 0.95, shoulders: 0.94, skin: SKIN.tan, hairStyle: 'twin', fringe: 'full', band: '#b58af0', look: 112 }), say: ['ชื่อมินิ แต่กินไซซ์ใหญ่นะ', 'ข้าวฟ่างอยู่กับเรา ไม่หลงหรอก', 'วันนี้ใครมีไพ่ยูโน่มั่ง'] },
  { ...G61, ...NAMTABLE, id: 'nam', crew: 'girls61', k: 14, name: 'หนาม', place: 0, pose: 'eat', look: GIRL({ height: 1.67, build: 0.8, skin: PALE, hairStyle: 'wavy', fringe: 'part', look: 113 }), say: ['โต๊ะนี้ของเรา นั่งมาตั้งแต่เปิดเทอม', 'พี่เต้ยสับไก่รอบใหม่ตอนสิบโมง จำไว้', 'ไม่ไปไหนหรอก ข้าวอยู่นี่'] },
  { ...G61, id: 'pinny', crew: 'girls61', k: 15, name: 'ปิ่น', at: [23.4, 14.35], dogs: true, look: GIRL({ height: 1.68, build: 0.97, skin: SKIN.brown, hairStyle: 'pony', fringe: 'see', bow: '#20242c', look: 114 }), say: ['เจ้าน้ำตาลขอมือได้แล้วนะ เมฆสอนเอง', 'มานี่มา ๆ เกาพุงให้', 'เมฆแบ่งลูกชิ้นให้หมาหมดเลย ไม่เหลือให้เรา'] },
  // หนาม's table in the canteen, next to กอล์ฟ's: the four who sit there with her all day
  { ...G64, ...NAMTABLE, id: 'phrae', k: 6, name: 'แพร', place: 1, pose: 'eat', look: GIRL({ height: 1.62, build: 1.09, belly: 0.3, skin: SKIN.light, hair: '#4c2f1e', hairStyle: 'long', fringe: 'part', look: 115 }), say: ['ข้าวมันไก่พี่เต้ยวันนี้หนังกรอบมาก', 'หนามจองโต๊ะไว้ให้ทุกเช้าเลย', 'ผมสีนี้ธรรมชาตินะ ครูถามทุกเทอม'] },
  { ...G62, ...NAMTABLE, id: 'pluem', k: 17, name: 'ปลื้ม', place: 2, pose: 'game', look: GIRL({ height: 1.66, build: 0.91, skin: SKIN.tan, hairStyle: 'ear', fringe: 'side', watch: '#15161a', look: 116 }), say: ['ใครจะไปซื้อน้ำ ฝากแก้วนึง เดี๋ยวเลี้ยงคืน', 'ตานี้แบกทั้งทีม ดูไว้', 'โต๊ะนี้มีไหรบอกปลื้ม เดี๋ยวจัดการให้'], angry: ['เอาดิ มาตัว ๆ เลย!', 'กล้านักนะ!'] },
  { ...G64, ...NAMTABLE, id: 'fang', k: 8, name: 'ฟ่าง', place: 3, pose: 'eat', over: HOODY('#1d1e22'), look: GIRL({ height: 1.6, build: 0.84, skin: SKIN.light, hairStyle: 'ear', fringe: 'full', clip: '#e58aa8', look: 117 }), say: ['พัดลมโรงอาหารเป่าตรงนี้พอดี หนาว', 'ฟ่างเฉย ๆ นะ ข้าวฟ่างอยู่ ม.6/1 โน่น', 'เสื้อตัวนี้ซักแล้ว มีสามตัวเหมือนกัน'] },
  { ...G64, ...NAMTABLE, id: 'anda', k: 9, name: 'อันดา', place: 4, pose: 'eat', look: GIRL({ height: 1.63, build: 0.76, skin: SKIN.tan, hairStyle: 'half', fringe: 'see', bow: '#5aa8d8', look: 118 }), say: ['ชาเย็นลุงเล็กแก้วที่สองแล้ว', 'ใครเอาช้อนเราไป', 'เสาร์นี้ไปทะเลกันม้าย'] },
  // sells: at a stall of their own all day (the sour plum sweets, behind the toilet beside the gym)
  { ...G64, id: 'namo', crew: 'backwc', k: 18, name: 'เอเย่นต์นะโม', day: 'backwc', sells: 'plum', look: PUPIL({ height: 1.68, skin: SKIN.brown, hairStyle: 'short', watch: '#d8b24a' }),
    say: ['บ๊วยจอมพลังม้ายเพื่อน ซองละห้าบาทเอง', 'เปรี้ยวจี๊ด ตาสว่างยันคาบบ่าย', 'เอเย่นต์ใหญ่สุดในไม้เรียง สาขาหลังห้องน้ำ', 'ของแท้ต้องซองม่วง จำไว้', 'อยู่ตรงนี้ทั้งวัน อยากกินเมื่อไหร่ก็มา'], angry: ['อย่าทำแผงพังนะเว้ย!', 'บ๊วยหกหมดแล้ว!'] },
  // ...and the best customer, on the plank beside the stall
  { ...G64, id: 'spy', crew: 'backwc', k: 19, name: 'สปาย', day: 'backwc', place: 8, pose: 'eat', look: PUPIL({ height: 1.75, build: 1.31, belly: 1.2, skin: SKIN.brown, hairStyle: 'sweep', spots: true }),
    say: ['ซองที่เก้าแล้ววันนี้ ยังไหว', 'นะโมลดให้เราคนเดียวนะ ลูกค้ารายใหญ่', 'ค่าขนมทั้งอาทิตย์อยู่ในกระปุกนี้แหละ', 'รสนี้ต้องอมช้า ๆ อย่าเพิ่งเคี้ยว', 'ขาดเราไปคน ร้านนี้เจ๊งแน่'], angry: ['อย่ามายุ่งกับบ๊วยกู!', 'กินอยู่ดี ๆ นะเว้ย!'] },
  // eight of ม.6/3 and ม.6/4 (user). `post`: where they stand all day; `route`: they walk round it.
  // four of ม.6/3 weld steel all day at แปลงเกษตร (user; world/farm.js, welders.js). `from`: they come by the small road.
  // ตูน's red motorbike still stands in the deputy's yard, by itself (vehicle.js: a drive at noon and after school)
  { ...G63, ...FARM, id: 'toonb', k: 20, name: 'ตูน', post: [-31.4, -124.38, 0], pose: 'weld', weld: 'torch', over: { glove: '#9a6a3a' }, look: PUPIL({ height: 1.74, build: 1.24, belly: 0.95, skin: SKIN.tan, hairStyle: 'short', watch: '#15161a' }), say: ['เหล็กดัดหน้าต่างอันนี้ ครูการงานสั่งมา', 'รอยเชื่อมต้องเรียงเหมือนเกล็ดปลา ดูดิ', 'ทรงเชงต้องแบบนี้ โหลดเบา ๆ พอสวย', 'พักเที่ยงไปขับเล่นหน้าโรงเรียนกันม้าย', 'รถจอดไว้หลังห้องท่านรอง ขอลองได้ แต่อย่าให้ล้ม'], angry: ['คนเชื่อมเหล็กอยู่ อย่ามาเล่น!', 'เล่นแรงใช่ม้าย!'] },
  { ...G63, ...FARM, id: 'getpak', k: 21, name: 'เก็ตปากน้ำ', post: [-33.2, -120.02, 0], pose: 'weld', weld: 'torch', over: WELD, look: PUPIL({ height: 1.67, build: 0.82, skin: SKIN.brown, hairStyle: 'short' }), say: ['เก็ตปากน้ำครับ ไม่ใช่เก็ตทีเร็ก คนละเก็ต', 'ประตูบานนี้ของคอกไก่ ไก่จะได้เดินเข้าอย่างเท่', 'เที่ยงนี้ขอซ้อนท้ายนะตูน', 'ลวดเชื่อมหมดอีกแล้ว ใครไปเบิกที'] },
  // เก็ตทีเร็ก: a bad foot and wrist (humanoid.js limp), and walks round the yard all day all the same
  { ...G63, id: 'getrex', k: 23, name: 'เก็ตทีเร็ก', walk: 0.85, route: ['pz2,-28', 'flag', 'pz-26,6', 'pz2,6', 'pz30,6', 'court', 'pz30,-16', 'pz16,-16'], look: PUPIL({ height: 1.84, build: 0.84, skin: SKIN.tan, hairStyle: 'short', limp: true }), say: ['เดินรอบโรงเรียนวันละสิบรอบ ใครจะแข่งมา', 'ทีเร็กมาแล้ว หลีกทางหน่อย', 'ตัวสูงก็ดี มองเห็นคิวโรงอาหารแต่ไกล', 'ไม่รีบ เดี๋ยวก็ถึง'] },
  // ดรีม: with the others behind the toilet beside the gym all day, eating บ๊วยจอมพลัง, half asleep; speaks slowly (`slow`)
  { ...G63, id: 'dream', crew: 'backwc', k: 24, name: 'ดรีม', slow: true, day: 'backwc', place: 10, pose: 'eat', look: PUPIL({ height: 1.74, build: 1.42, belly: 1.4, skin: SKIN.tan, hairStyle: 'short', down: 0.3, hunch: 0.14, sway: true }), say: ['เพื่อน~.... วันนี้...วันไหรนะ....', 'เพื่อน~.... ลมเย็น...ดีจัง....', 'เพื่อน~.... นั่งก่อน...ไม่ต้องรีบ....', 'เพื่อน~.... รถสีดำ...ในโรงรถ...ของเรา....', 'เพื่อน~.... บ๊วย...เปรี้ยว...ดีจัง....', 'เพื่อน~.... เมื่อกี้...พูดถึงไหนแล้ว....'], angry: ['เพื่อน~.... ทำไหรนิ....', 'เพื่อน~.... เจ็บนะ....'] },
  // three who are always with พีคุง and ไข่ด้วง in the workshop room
  { ...G64, ...SHOP, id: 'wia', k: 25, name: 'เวียร์', place: 0, look: PUPIL({ height: 1.66, skin: SKIN.tan, hairStyle: 'short' }), say: ['พีคุงลดให้เราหน่อยดิ คนกันเอง', 'นั่งนี่แหละ พัดลมตรงพอดี', 'วันนี้ขายได้กี่ชิ้นแล้ว'] },
  { ...G64, ...SHOP, id: 'phakon', k: 26, name: 'ภากร', place: 1, pose: 'eat', look: PUPIL({ height: 1.6, build: 1.42, belly: 1.4, skin: SKIN.dark, hairStyle: 'short' }), say: ['เฝ้าร้านให้ คิดค่าแรงเป็นลูกชิ้น', 'ใครมาซื้อของ ต่อแถวตรงนี้', 'ครูมา! ...ล้อเล่น'] },
  { ...G64, ...SHOP, id: 'mo', k: 27, name: 'โม', place: 2, pose: 'game', look: PUPIL({ height: 1.75, build: 0.82, skin: PALE, hairStyle: 'sweep', fringe: 'low' }), say: ['ตานี้อย่าเพิ่งเรียก', 'ผมบังตาก็เล่นแม่นนะ', 'ไข่ด้วง ยืมที่ชาร์จหน่อย'] },
  // two small ones of ม.1/2 with a tank of fighting fish between them, up and down the yard all day (skits.js)
  { type: 'student', cls: 1, title: 'ม.1/2', gang: 'betta', id: 'sriphut', k: 20, name: 'ศรีพุท', carry: true, walk: 0.95, route: ['pz30,6', 'pz30,-28'], look: PUPIL({ height: 1.41, build: 0.86, skin: SKIN.tan, hairStyle: 'crew' }), say: ['ตู้นี้หนักกว่าผมอีก', 'ค่อย ๆ ก้าว น้ำจะหก', 'ตัวแดงชื่อพายุ ตัวน้ำเงินชื่อสายฟ้า', 'ขาวมี ซ้ายหน่อย ๆ!'], angry: ['อย่า! เดี๋ยวตู้แตก!', 'ทำเด็กทำไมนิ!'] },
  { type: 'student', cls: 1, title: 'ม.1/2', gang: 'betta', id: 'khaomi', k: 21, name: 'ขาวมี', carry: true, walk: 0.95, look: PUPIL({ height: 1.44, build: 0.9, skin: SKIN.tan, hairStyle: 'short' }), say: ['ศรีพุท เดินช้า ๆ ดิ ผมเดินถอยหลังอยู่!', 'ปลากัดห้ามอยู่ห้องเดียวกันนะพี่', 'จะไปไหนไม่รู้ แต่ต้องแบกไปก่อน', 'พี่ช่วยแบกม้าย?'], angry: ['พี่อย่าแกล้งผม!', 'ปลาตกใจหมดแล้ว!'] },
  // ---- round 34 (user): behind the toilet beside the gym all day
  { type: 'student', cls: 4, title: 'ม.3/3', id: 'bao', crew: 'backwc', k: 20, name: 'บ่าว', day: 'backwc', place: 3, pose: 'eat', look: PUPIL({ height: 1.72, build: 0.82, skin: SKIN.brown, hairStyle: 'crew' }), say: ['ข้าวปุ้นห้องเรา เผาโรงเรียนกี่รอบก็ไม่ติด', 'นะโม ซองนี้แถมม้าย', 'ลมหลังห้องน้ำเย็นกว่าในห้องอีก', 'เต้ เล่าเรื่องเมื่อวานต่อดิ'] },
  { type: 'student', cls: 11, title: 'แก๊งหลังห้องน้ำ', id: 'te', crew: 'backwc', k: 28, name: 'เต้ กต.', day: 'backwc', place: 4, look: PUPIL({ height: 1.7, build: 1.44, belly: 1.45, skin: PALE, hairStyle: 'short' }), say: ['เต้ กต. มารายงานตัว', 'บ่าว เมื่อวานถึงไหนแล้วนะ อ้อ ตอนฝนตก', 'ใครมีน้ำเย็นมั่ง ขอจิบนึง', 'ตรงนี้ที่ประชุมใหญ่ของเราเลยนะ'] },
  // ม.3/1: ตู้ and ตี้ are always together
  { ...G31, id: 'tu', k: 5, name: 'ตู้', gang: 'm31', at: ['b1stone', 24], look: PUPIL({ height: 1.74, build: 1.42, belly: 1.4, skin: SKIN.dark, hairStyle: 'short', under: '#f4f5f2' }), say: ['ตี้! ไปโรงอาหารกัน', 'ตู้ครับ ไม่ใช่ตู้กดน้ำ หยอดเหรียญไม่ได้', 'การบ้านเลขข้อสุดท้าย ใครทำได้มั่ง'] },
  { ...G31, id: 'tii', kicks: true, k: 6, name: 'ตี้', gang: 'm31', at: ['b1stone', 25], look: PUPIL({ height: 1.77, build: 1.26, belly: 0.95, skin: SKIN.tan, hairStyle: 'short', under: '#c8202c' }), say: ['ตู้อยู่ไหน เราอยู่นั่นแหละ', 'ตู้กับตี้ ครูเรียกสลับกันทั้งปี', 'เย็นนี้เตะบอลกันม้าย ขาดประตูคนนึง'] },
  { ...G31, id: 'alek', kicks: true, k: 7, name: 'อเล็ก', gang: 'm31', at: ['b1stone', 28], band: 'strum', look: PUPIL({ height: 1.62, build: 0.86, skin: SKIN.tan, hairStyle: 'short', gear: 'trumpet', strap: '#2a2a2e' }), say: ['ผมเป่าทรัมเป็ตวง MP band', 'เป่าจนปากชาแล้ว', 'เย็นนี้ซ้อมวงห้องครูบอล มาฟังได้', 'อเล็กมี ก.ไก่ นะ ไม่ใช่อเล็กซ์', 'ขอนั่งด้วยคนดิ', 'เมื่อคืนดูบอลจบตีสอง'] },
  { ...G31, id: 'love', kicks: true, k: 8, name: 'เลิฟ', gang: 'm31', at: ['b1stone', 29], look: PUPIL({ height: 1.65, build: 0.82, skin: SKIN.light, hairStyle: 'side' }), say: ['ชื่อเลิฟ แต่รักการนอนที่สุด', 'ใครเรียกเลิฟ หันกันทั้งห้องเลย', 'อเล็ก ลอกข้อสามมาผิดนะ'] },
  { ...G31, id: 'bumbim', k: 9, name: 'บุ๋มบิ๋ม', gang: 'g31', at: ['smallsalas', 2], look: GIRL({ height: 1.57, build: 1.1, belly: 0.3, skin: PALE, socks: PALE, hair: '#7d5426', hairStyle: 'long', fringe: 'part', look: 119 }), say: ['ผมสีนี้โดนแดดมา ครูถามทุกคาบ', 'แก้มไปซ้อมวิ่งอีกแล้วเหรอ', 'กินน้ำแดงกันม้าย เดี๋ยวไปซื้อ'] },
  // แก้ม carries her pink bag about, and after school runs on the track in a pink shirt (`trains`)
  { ...G31, id: 'kaem', k: 10, name: 'แก้ม', gang: 'g31', holds: 'pinkbag', trains: 3, stroll: ['pz16,-28', 'pz16,-16', 'pz30,-16', 'pz30,-28'], look: GIRL({ height: 1.6, build: 0.82, skin: SKIN.dark, socks: SKIN.dark, hairStyle: 'pony', fringe: 'side', look: 120 }), say: ['เลิกเรียนเจอกันที่ลู่วิ่งนะ', 'กระเป๋าใบนี้มีแต่รองเท้าวิ่ง', 'บุ๋มบิ๋ม จับเวลาให้หน่อยเย็นนี้'] },
  // ม.2/1
  { ...G21, id: 'phupha', kicks: true, k: 5, name: 'ภูผา', stroll: ['pz-12,6', 'pz-12,-4', 'pz-26,-4', 'pz-26,6'], look: PUPIL({ height: 1.65, build: 0.82, skin: SKIN.brown, hairStyle: 'short', hunch: 0.3, gear: 'satchel', packStraps: '#1b2c4a' }), say: ['ในกระเป๋ามีหนังสือครบทุกวิชาเลย', 'ชื่อภูผา แต่บ้านอยู่ริมคลอง', 'คาบต่อไปห้องไหนนะ'] },
  { ...G21, id: 'thun', kicks: true, k: 6, name: 'ทูน', wear: 'uniform', gang: 'b21', at: ['petsalas', 6], over: OPEN(NAVY), look: PUPIL({ height: 1.7, build: 0.84, skin: SKIN.brown, hairStyle: 'short', spots: true }), say: ['ไม่รูดซิป มันเท่กว่า', 'ห้องสมุดแอร์เย็น เลยต้องใส่ไว้ก่อน', 'ภานุเดินผ่านไปอีกรอบแล้ว'] },
  { ...G21, id: 'phanu', kicks: true, k: 7, name: 'ภานุ', stroll: ['pz-12,-28', 'pz-12,-16', 'pz2,-16', 'pz2,-28'], look: PUPIL({ height: 1.7, build: 0.95, skin: SKIN.tan, hairStyle: 'sweep', upright: true }), say: ['เพื่อนเรียกบอยมายเมทเนท ไม่รู้เริ่มตอนไหน', 'หลังตรงไว้ ครูปกครองชมทุกเช้า', 'เดินแบบนี้หนังสือวางบนหัวได้เลย'] },
  { ...G21, id: 'kla', k: 8, name: 'ต้นกล้า', title: 'ม.2/1 · น้องต้นอ้อ', gang: 'b21', at: ['petsalas', 7], look: PUPIL({ height: 1.63, build: 1.42, belly: 1.4, skin: SKIN.light, hairStyle: 'short', hunch: 0.28 }), say: ['พ้มเป็นน้องพี่ต้นอ้อครับ', 'พี่ต้นอ้อตกท่ออีกแล้ว พ้มเตือนทุกเช้า', 'พ้มขอทำการบ้านแป๊บ', 'พ้มไม่ลงสมัครประธานหรอก กลัวท่อ'], angry: ['อย่าทำพ้ม!', 'พ้มจะฟ้องพี่ต้นอ้อ!'] },
  { ...G21, id: 'botan', k: 9, name: 'โบตั๋น', stroll: ['pz16,6', 'pz2,6', 'pz2,-4', 'pz16,-4'], look: GIRL({ height: 1.54, build: 1.3, belly: 0.9, shoulders: 0.94, skin: SKIN.light, hairStyle: 'ear', fringe: 'full', robot: true, look: 121 }), say: ['ปี๊บ ปี๊บ... โบตั๋นกำลังเดินเครื่อง', 'เลี้ยวขวา เก้าสิบองศา เรียบร้อย', 'แบตใกล้หมด ขอชานมหนึ่งแก้ว'] },
  { ...G21, id: 'baio', k: 10, name: 'ไบโอ', gang: 'g21', at: ['b1stone', 4], look: GIRL({ height: 1.63, build: 1.2, belly: 0.65, skin: PALE, socks: PALE, hairStyle: 'ear', fringe: 'side', look: 122 }), say: ['ชื่อไบโอ แต่ได้ชีวะเกรดสอง', 'วีนัส เธอจองโต๊ะไว้ยัง', 'โบตั๋นเดินรอบที่สามแล้ว'] },
  { ...G21, id: 'venus', k: 11, name: 'วีนัส', gang: 'g21', at: ['b1stone', 2], look: GIRL({ height: 1.7, build: 1.57, belly: 1.9, shoulders: 0.9, skin: SKIN.brown, socks: SKIN.brown, hairStyle: 'pony', fringe: 'full', band: '#8a5ad0', look: 123 }), say: ['วีนัสมาแล้ว ดาวดวงที่สว่างสุดในห้อง', 'ใครยังไม่ส่งงานกลุ่ม วีนัสเห็นนะ', 'พลอย มานั่งข้างเรานี่มา'] },
  { ...G21, id: 'aura', k: 12, name: 'ออร่า', gang: 'g21', at: ['b1stone', 6], look: GIRL({ height: 1.58, build: 0.95, skin: SKIN.light, hairStyle: 'ear', fringe: 'see', look: 124 }), say: ['ออร่าจับตั้งแต่เข้าแถว', 'ถ่ายรูปกลุ่มกันหน่อยเร็ว', 'คาบหน้าท่องศัพท์ยี่สิบคำนะ'] },
  { ...G21, id: 'ploy', k: 13, name: 'พลอย', gang: 'g21', at: ['b1stone', 3], look: GIRL({ height: 1.4, build: 0.9, skin: SKIN.tan, socks: SKIN.tan, hairStyle: 'ear', fringe: 'full', clip: '#f2c21c', look: 125 }), say: ['พลอยเก็บยางลบได้อีกก้อนแล้ว ของใคร', 'โบตั๋นเดินผ่านไปอีกแล้ว ปี๊บ ปี๊บ', 'วีนัสเก็บที่ไว้ให้เราทุกวันเลย'] },
  // ม.4/2: แก๊งชิมิ, in the first small pavilion beside ศาลาแดง (user). often: there in every other lesson too, and once they have eaten
  { ...G42, id: 'chimi', k: 5, name: 'ชิมิ', at: ['redsalas', 0], over: HOODY('#1d1e22'), look: GIRL({ height: 1.58, build: 1.2, belly: 0.6, skin: SKIN.brown, socks: SKIN.brown, hairStyle: 'long', fringe: 'part', look: 126 }), say: ['แก๊งชิมิมาครบยัง', 'ชิมิแปลว่าใช่ม้าย ใช่แหละ', 'ซินกับรุ้งใส่เสื้อคู่กันอีกแล้ว เราใส่ดำคนเดียว'] },
  { ...G42, id: 'sim42', k: 8, name: 'ซิน', at: ['redsalas', 1], over: VARSITY, look: GIRL({ height: 1.65, build: 0.97, skin: FAIR, socks: FAIR, eyes: 'round', hairStyle: 'wavy', fringe: 'see', look: 127 }), say: ['ซิน น.หนู นะ คนที่ชื่อซิมอยู่ ม.6/2', 'เสื้อตัวนี้ซื้อคู่กับรุ้ง ลดครึ่งราคา', 'ชิมิ เมื่อกี้ครูว่าไหรนะ'] },
  { ...G42, id: 'rung', k: 9, name: 'รุ้ง', at: ['redsalas', 2], over: VARSITY, look: GIRL({ height: 1.6, build: 0.96, skin: FAIR, socks: FAIR, bridge: 1.55, hairStyle: 'half', fringe: 'side', bow: '#c22a34', look: 128 }), say: ['ฝนหยุดเมื่อไหร่ รุ้งมาเมื่อนั้น', 'แก๊งนี้หัวหน้าคือชิมิ รองคือชิมิ', 'เสื้อแดงขาวอยู่ไหน ซินอยู่นั่น'] },
  // ---- round 40 (user): the boys of ม.3/2, in one of the little salas between the gym and the white building
  { ...B32, id: 'bangkat', k: 6, name: 'บังกัส', at: ['b1stone', 9], over: DENIM('#5b81a8'), look: PUPIL({ height: 1.75, skin: SKIN.tan, hairStyle: 'short', hunch: 0.13 }), say: ['แจ็กเก็ตยีนส์ตัวนี้ใส่ได้ทุกฤดู', 'ข้าวปุ้นหายไปหน้าห้องน้ำทั้งวัน ถือแกลลอนไปทำไหรไม่รู้', 'ร้อนก็ร้อนแหละ แต่ถอดแล้วไม่ใช่บังกัส'] },
  { ...B32, cls: 4, title: 'ม.3/3', id: 'khaopan', k: 21, name: 'ข้าวปุ้น', post: [-54.45, -46.85, 1.9], pose: 'pour', burn: 'jerry', over: JACKET('#6b3fa0'), look: PUPIL({ height: 1.79, build: 0.82, skin: SKIN.tan, hairStyle: 'crew' }), say: ['ราดไปสามแกลลอนแล้ว ทำไมยังไม่ติดอีก', 'ข้าวปุ้นครับ ชื่อคน กินไม่ได้', 'วันนี้โรงเรียนต้องไหม้! ...เดี๋ยวขอไปเติมแกลลอนก่อน', 'อย่าบอกครูนะ บอกว่าล้างห้องน้ำอยู่'] },
  { ...B32, id: 'toekp', k: 8, name: 'เตอร์กะเปียด', at: ['b1stone', 20], over: JACKET('#1f2024'), look: PUPIL({ height: 1.72, skin: SKIN.brown, hairStyle: 'side' }), say: ['เตอร์คนที่สองของโรงเรียนแล้ว เลยต้องมีกะเปียดต่อท้าย', 'บ่าว รอด้วยดิ เดินไวจัง', 'สีดำดีที่สุด เปื้อนไหรก็ไม่รู้'] },
  { ...B32, id: 'baokp', k: 9, name: 'บ่าวกะเปียด', at: ['b1stone', 21], look: PUPIL({ height: 1.66, skin: SKIN.tan, hairStyle: 'short', down: 0.42 }), say: ['อ้อ... หวัดดี', 'บ่าวกะเปียดครับ คนละบ่าวกับ 3/3', 'กำลังคิดเลขข้อเมื่อกี้อยู่'] },
  // ม.5/1: มอส plays in the MP band, and sits beside อิ้ง of ม.4/1 under the white building, แชมป์ opposite (user); the girls in the second small one beside ศาลาแดง
  { ...G51, id: 'mos', k: 6, name: 'มอส', gang: 'b51', at: ['b2-under1', 8], band: 'strum', look: PUPIL({ height: 1.77, build: 0.82, skin: PALE, hairStyle: 'curly', gear: 'guitar', strap: '#b3262e' }), say: ['เย็นนี้วงซ้อมที่ห้องครูบอลนะ มาดูได้', 'คอร์ดนี้กดจนนิ้วด้านแล้ว', 'แชมป์ ฟังท่อนนี้หน่อย เพี้ยนม้าย', 'กิตตีไวไปครึ่งจังหวะ แต่มันส์ดี', 'อิ้ง เก็บที่ข้าง ๆ ไว้ให้แล้วใช่ม้าย', 'พักทีไร ขามันเดินมาโต๊ะ 4/1 เองทุกที'] },
  { ...G51, id: 'champ', kicks: true, k: 7, name: 'แชมป์', gang: 'b51', at: ['b2-under1', 10], look: PUPIL({ height: 1.73, build: 0.83, skin: SKIN.tan, hairStyle: 'bowl' }), say: ['ชื่อแชมป์ แต่ได้ที่สองทุกงาน', 'มอสซ้อมเพลงเดิมมาสามวันแล้ว', 'มอสจะมานั่งกับอิ้ง เราก็ได้มาด้วย', 'เย็นนี้เตะบอลกันม้าย'] },
  // (ข้าวจ้าว talks about nothing but lessons)
  { ...G51, id: 'khaojao', k: 8, name: 'ข้าวจ้าว', gang: 'g51', wear: 'uniform', at: ['redsalas', 4], over: OPEN('#f08db4'), look: GIRL({ height: 1.7, build: 0.83, skin: PALE, socks: PALE, spots: true, hairStyle: 'low', fringe: 'part', look: 130 }),
    say: ['ข้อเจ็ดใช้สูตรเดียวกับข้อสาม แค่กลับข้าง', 'พรุ่งนี้สอบย่อยชีวะ บทที่สี่ถึงหก อ่านยัง?', 'อ่านวันละสองบท ไม่หนักหรอก', 'ศัพท์วันนี้ยี่สิบคำ ท่องได้สิบแปดแล้ว', 'ใครจะติวเลขด้วยกัน พักเที่ยงเจอกันที่ศาลาเล็ก'], angry: ['สมุดการบ้านเรา!', 'เสียเวลาอ่านหนังสือหมดเลย!'] },
  { ...G51, id: 'pai', k: 9, name: 'ปาย', gang: 'g51', at: ['redsalas', 5], look: GIRL({ height: 1.6, build: 1.46, belly: 1.5, shoulders: 0.92, skin: SKIN.light, hairStyle: 'bob', fringe: 'full', look: 131 }), say: ['ปายที่ไม่มีทะเลหมอก', 'ข้าวจ้าวติวให้ตั้งแต่เช้า สมองเต็มแล้ว', 'องุ่น ไปซื้อน้ำแดงกันม้าย'] },
  { ...G51, id: 'angun', k: 10, name: 'องุ่น', gang: 'g51', at: ['redsalas', 6], over: STRIPED('#c22a34', '#f4f5f2'), look: GIRL({ height: 1.64, skin: SKIN.brown, socks: SKIN.brown, hairStyle: 'pony', fringe: 'side', look: 132 }), say: ['องุ่นมาแล้ว มาทั้งพวง', 'ข้าวจ้าวพูดเรื่องอื่นเป็นม้ายนิ', 'เสื้อแดงขาวตัวนี้ ปายหาเราเจอทุกที'] },
  // ม.5/3. ซูโม่ is behind the toilet all day, for บ๊วยจอมพลัง (a sour plum sweet), and talks of nothing else
  { ...G53, gang: null, id: 'sumo', crew: 'backwc', k: 21, name: 'ซูโม่', day: 'backwc', place: 1, pose: 'eat', look: PUPIL({ height: 1.82, build: 1.74, belly: 2.55, skin: SKIN.dark, hairStyle: 'short' }),
    say: ['บ๊วยจอมพลังซองที่สิบสองของวันนี้', 'บ๊วยต้องอมก่อนสามวิ แล้วค่อยเคี้ยว', 'นะโม เก็บบ๊วยจอมพลังไว้ให้เราสองซองนะ', 'บ๊วยจอมพลังคู่กับน้ำเย็น ที่สุดในสามโลก', 'ใครมีบ๊วยเหลือมั่ง เราเอาบ๊วยแลก'], angry: ['บ๊วยเรา! หกหมดแล้ว!', 'อย่ามายุ่งกับบ๊วยจอมพลังนะ!'] },
  // กีกี้ rides a yellow scooter round the school (game/joyride.js), and stands beside it in the garage in between
  { ...G53, id: 'kiki', k: 22, name: 'กีกี้', post: [89.9, -6.5, 0], over: HOODY('#8f959c'), look: PUPIL({ height: 1.76, build: 0.82, skin: SKIN.tan, hairStyle: 'short' }), say: ['จีออโน่คันนี้ เติมร้อยเดียวอยู่ทั้งอาทิตย์', 'วนรอบโรงเรียนมาแล้ว ลมเย็นดี', 'สีเหลืองเห็นแต่ไกล ครูเลยจำได้ก่อนเพื่อน', 'จะขี่ก็เอาไปดิ แต่เอามาคืนที่เดิมนะ'] },
  { ...G53, id: 'boss53', k: 23, name: 'บอส', day: 'salas', place: 12, over: TEAM('#6a35a8', '#f4f5f2', '#f2c21c'), look: PUPIL({ height: 1.68, skin: SKIN.brown, hairStyle: 'crew' }), say: ['บอสเฉย ๆ ไม่ใช่บอสใหญ่', 'กีกี้ไปวนรถอีกแล้ว เดี๋ยวก็กลับ', 'เสื้อทีมปีที่แล้ว ใส่แล้วยิงเข้าทุกลูก', 'ใครเห็นเกมมั่ง เดินผ่านไปรอบที่ห้าแล้ว'] },
  { ...G53, gang: null, id: 'gem', k: 24, name: 'เกม', walk: 1.05, route: ['pz30,6', 'pz16,6', 'pz16,-4', 'pz2,-4', 'pz2,-16', 'pz-12,-16', 'pz-12,-28', 'pz2,-28', 'pz16,-28', 'pz30,-28', 'rampWest', 'rampTop', 'court', 'walk1', 'walkTop', 'pz42,6'], look: PUPIL({ height: 1.55, skin: PALE, hairStyle: 'sweep', down: 0.52, hunch: 0.05 }), say: ['ชื่อเกมครับ แต่แบตมือถือหมดตั้งแต่เช้า', '...สองร้อยสิบสาม สองร้อยสิบสี่... อ้าว ลืมเลย นับก้าวอยู่', 'เดินไปเรื่อย ๆ เดี๋ยวก็ถึงเย็นเอง', 'เจอเหรียญบาทนึงข้างลานเสาธง ของใคร'] },
  // ---- round 45 (user): กัส sits with บุ๋มบิ๋ม in the pavilions beside the gym, and อิฐ repairs vehicles at แปลงเกษตร, beside those who weld (game/repair.js)
  { ...G31, id: 'gus31', k: 11, name: 'กัส', gang: 'g31', at: ['smallsalas', 3], over: TRACK('#17181b', '#f4f5f2'), look: GIRL({ height: 1.55, build: 0.94, skin: SKIN.dark, socks: SKIN.dark, hairStyle: 'ear', fringe: 'side', look: 133 }), say: ['แจ็กเก็ตตัวนี้ใส่ซ้อมทุกเย็น', 'บุ๋มบิ๋มจองศาลานี้ไว้แล้ว นั่งได้เลย', 'กัส 3/1 นะ บังกัส 3/2 นั่นคนละคน', 'ลมข้างโรงยิมเย็นกว่าในห้องอีก', 'วิ่งแข่งกันถึงเสาธงม้าย?'] },
  { ...G63, ...FARM, id: 'it', k: 32, name: 'อิฐ การช่าง', title: 'ม.6/3 · ช่างซ่อมรถ', holds: 'wrench', power: 3, post: [-17.9, -125.1, 1.571], over: { shirt: '#2f3f5e', shirtStyle: 'short', emb: '#f2c21c', crest: false, collar: null, scarf: null, beret: null, tie: null, pants: '#26282d', pantsStyle: 'long', socks: '#26282d', belt: null, glove: '#4a4d52' }, look: PUPIL({ height: 1.73, build: 0.82, skin: SKIN.brown, hairStyle: 'bowl' }), say: ['รถเป็นไหร ขี่เข้ามาในวงเลย ห้าสิบบาทจบ', 'ซ่อมได้ทุกคัน ยกเว้นคันที่เจ้าของไม่ยอมจอด', 'ได้ยินเสียงก็รู้แล้วว่าน็อตหลวมตัวไหน', 'พวกนั้นเชื่อมเหล็ก เราเชื่อมใจกับเครื่อง', 'ควันขึ้นแล้วอย่าฝืนขับ เดี๋ยวได้ระเบิด'], angry: ['ประแจอยู่ในมือนะ คิดดี ๆ!', 'รถใครรถมัน แต่ตัวใครตัวมันเหมือนกัน!'], hit: ['ขันให้แน่น!', 'เจอนี่หน่อย!'] },
  // ---- round 46 (user): two at the pétanque courts all day, one more behind the toilet, and the boys of ม.2/3 and ม.1
  { ...G41, gang: null, id: 'nam41', k: 15, name: 'น้ำ', day: 'petanque', bowls: true, look: GIRL({ height: 1.6, build: 0.86, skin: SKIN.brown, socks: SKIN.brown, hairStyle: 'pony', cap: '#3f9be0', look: 152 }), say: ['ลูกเป้าอยู่ไหน เรามองเห็นคนเดียวมั้ง', 'ลูกนี้ขอเบา ๆ ... เบาไปหน่อย', 'ไวท์ วัดดิ ใครใกล้กว่า', 'หมวกฟ้านี่ของนำโชค ใส่แล้วไม่เคยแพ้ไวท์', 'ครูธรบอกอีกนิดก็ติดทีมโรงเรียนแล้ว'], angry: ['ลูกเหล็กหนักนะ คิดดี ๆ!', 'คนกำลังเล็งอยู่!'] },
  { ...G42, gang: null, often: false, id: 'white42', k: 10, name: 'ไวท์', day: 'petanque', bowls: true, look: PUPIL({ height: 1.63, build: 1.26, belly: 0.95, skin: SKIN.dark, hairStyle: 'short', cap: '#c8232e' }), say: ['ตานี้ใครแพ้เลี้ยงน้ำแดง', 'เมื่อกี้ลมมันพัด ไม่นับ', 'น้ำ โยนแล้วอย่าเดินตามลูกดิ บังเพื่อนหมด', 'หมวกแดงอยู่ตรงไหน แชมป์อยู่ตรงนั้น', 'หมุนข้อมือนิดเดียวพอ เดี๋ยวลูกมันไปเอง'], angry: ['ใครปาอะไรมา!', 'มาโยนแข่งกันดีกว่ามาตีกันม้าย!'] },
  { ...G62, title: 'แก๊งหลังห้องน้ำ', id: 'tle', crew: 'backwc', k: 33, name: 'เติ้ล คลองขัน', day: 'backwc', place: 2, pose: 'eat', look: PUPIL({ height: 1.6, skin: SKIN.tan, hairStyle: 'short', headScale: 1.3 }), say: ['บ๊วยจอมพลังซองนี้เปรี้ยวสะใจ', 'เติ้ล คลองขัน มานั่งก่อนใครทุกวัน', 'นะโม ลงบัญชีไว้ก่อนได้ม้าย', 'ซูโม่ แลกกันซองนึง ของเราลูกใหญ่กว่า', 'นั่งตรงนี้แหละ ลมดี บ๊วยก็อร่อย'] },
  { ...G23, id: 'kaptan23', kicks: true, k: 14, name: 'กัปตัน กะเปียด', at: ['petsalas', 2], look: PUPIL({ height: 1.63, skin: SKIN.light, hair: '#5a2a1a', hairStyle: 'sweep' }), say: ['ชื่อกัปตัน แต่นั่งเรือแล้วเมา', 'ผมสีนี้มาแต่เกิด ครูถามทุกเทอม', 'กะเปียดมาโรงเรียนนี้กันเพียบเลย', 'มังกร การบ้านอังกฤษหน้าไหนนะ'] },
  { ...G23, id: 'mangkon23', kicks: true, k: 15, name: 'มังกร', at: ['petsalas', 3], look: PUPIL({ height: 1.69, skin: SKIN.brown, hairStyle: 'crew', spots: true }), say: ['มังกร 2/3 ครับ อีกมังกรอยู่ ม.1', 'พ่นไฟไม่ได้ แต่กินส้มตำเผ็ดได้', 'ตะวัน เย็นนี้เตะบอลม้าย', 'กัปตันลืมสมุดอีกแล้ว'] },
  { ...G23, id: 'tawan23', kicks: true, k: 16, name: 'ตะวัน', at: ['petsalas', 4], look: PUPIL({ height: 1.6, skin: SKIN.dark, hairStyle: 'short' }), say: ['ตะวันมาแล้ว สายกว่าตะวันจริงนิดเดียว', 'เที่ยงนี้กินไหรดี', 'ดูพี่เขาโยนเปตองดิ แม่นจัด', 'คาบบ่ายง่วงทุกวัน ใครช่วยสะกิดที'] },
  { ...G12, id: 'chun12', k: 5, name: 'ชุ้น', at: ['salas', 0], look: PUPIL({ height: 1.63, build: 1.42, belly: 1.4, skin: SKIN.brown, hairStyle: 'short' }), say: ['ชุ้นครับ พี่ ม.ไหนอะ', 'ห้องเรียนที่นี่เยอะจัง หลงทุกวันเลย', 'เมฆ ไปโรงอาหารกัน เดี๋ยวแถวยาว', 'พี่ ๆ ห้องวิทย์ไปทางไหนครับ'], angry: ['พี่ทำผมทำไม!', 'ผมฟ้องครูแน่!'] },
  { ...G12, id: 'mek12', k: 6, name: 'เมฆ', at: ['salas', 1], look: PUPIL({ height: 1.63, skin: SKIN.brown, hairStyle: 'crew' }), say: ['เมฆ 1/2 ครับ พี่เมฆ 6/2 คนนู้นเปิดร้านสัก', 'ม.1 ต้องเข้าแถวหน้าสุดทุกเช้าเลย', 'ชุ้น เก็บที่ไว้ให้มังกรด้วย', 'วันนี้ศรีพุทแบกตู้ปลาผ่านไปอีกแล้ว'], angry: ['พี่อย่าแกล้งดิ!', 'ผมก็สู้คนนะ!'] },
  { ...G12, title: 'ม.1/3', id: 'mangkon13', k: 7, name: 'มังกร', at: ['salas', 2], look: PUPIL({ height: 1.65, build: 0.82, skin: PALE, hairStyle: 'bowl' }), say: ['มังกรตัวเล็กครับ ตัวใหญ่อยู่ 2/3', 'อยู่คนละห้องกับชุ้น แต่พักเที่ยงก็มาเจอกัน', 'ผมยาวถึงคิ้วพอดี ครูยังไม่ว่า', 'การ์ตูนตอนใหม่ออกแล้ว ใครดูยัง'], angry: ['โอ๊ย! พี่ใจร้าย!', 'เดี๋ยวฟ้องพี่มังกร 2/3 เลย!'] },
  // ---- round 49 (user): more of ม.4/1 under the white building; มอส 5/1 sits beside อิ้ง, and จ๋า goes to the track at breaks to cheer แดน on (`cheers`, skits.js)
  { ...G41, id: 'ing', k: 16, name: 'อิ้ง', at: ['b2-under1', 9], look: GIRL({ height: 1.67, build: 0.97, skin: SKIN.tan, hairStyle: 'half', fringe: 'see', bow: '#5aa8d8', look: 134 }), say: ['ที่ข้าง ๆ นี้จองให้มอสแล้ว', 'มอสมานั่งทีไร ได้ฟังเพลงฟรีทุกที', 'แชมป์ก็มาด้วยตลอด โต๊ะนี้เลยเต็ม', 'ชื่ออิ้ง แต่วิชาอิ้งได้เกรดสาม'] },
  { ...G41, id: 'jaaram', k: 17, name: 'จ๋า มีแรง', tough: 1.4, power: 1.5, at: ['b2-under1', 13], look: GIRL({ height: 1.63, build: 0.84, skin: PALE, socks: PALE, hairStyle: 'pony', fringe: 'full', band: '#c8232e', look: 135 }), say: ['ตัวเล็กแต่มีแรงนะ โต๊ะนี้ยกคนเดียวก็ได้', 'ถังน้ำสองถัง ข้างละถัง สบาย', 'งัดข้อกันม้าย แพ้เลี้ยงน้ำแดง', 'จ๋ามีสองคน เราคนที่มีแรง'], angry: ['บอกแล้วว่ามีแรง!', 'มาลองแรงกันดูม้าย!'], hit: ['นี่เบาแล้วนะ!', 'ฮึบ!'] },
  { ...G41, id: 'jaa', k: 18, name: 'จ๋า', at: ['b2-under1', 12], cheers: { who: 'dan', at: [34.4, 34.0, Math.PI] }, look: GIRL({ height: 1.63, build: 0.98, skin: SKIN.tan, hairStyle: 'long', fringe: 'part', clip: '#f2c21c', look: 136 }), say: ['แดนวิ่งไปกี่รอบแล้ววันนี้ เลิกนับแล้ว', 'พักเดี๋ยวเอาน้ำไปให้แดนที่ลู่วิ่ง', 'จ๋าอีกคนน่ะมีแรง ส่วนเราแรงเชียร์', 'แดนบอกอีกรอบเดียว มาตั้งแต่เช้าแล้ว'] },
  { ...G41, id: 'aitim41', k: 19, name: 'ไอติม', at: ['b2-under1', 6], over: HOODED('#1d1e22', '#7b8088'), look: GIRL({ height: 1.63, build: 0.95, skin: SKIN.dark, socks: SKIN.dark, hairStyle: 'ear', fringe: 'full', look: 137 }), say: ['ใส่ฮู้ดไว้ แดดก็ไม่ร้อน ลมก็ไม่หนาว', 'ไอติมแต่ขี้หนาว แปลกม้าย', 'ในกระเป๋าเสื้อมีลูกอม เอาม้าย', 'ไอติมอีกคนอยู่ 4/2 นะ'] },
  { ...G41, id: 'taengmo', k: 20, name: 'แตงโม', at: ['b2-under1', 7], look: GIRL({ height: 1.65, build: 0.82, skin: PALE, socks: PALE, hairStyle: 'wavy', waves: 1.6, fringe: 'see', bow: '#2f9e57', look: 138 }), say: ['แตงโมกับไอติม นั่งโต๊ะเดียวกัน เย็นทั้งโต๊ะ', 'ใครมีเกลือมั่ง แตงโมต้องจิ้มเกลือ', 'สมุดเลขเราอยู่กับใครนิ'] },
  { ...G41, id: 'baifern', k: 21, name: 'ใบเฟิน', at: ['b2-under1', 14], look: GIRL({ height: 1.63, build: 1.2, belly: 0.6, skin: FAIR, socks: FAIR, hairStyle: 'bob', fringe: 'side', clip: '#e0567a', look: 139 }), say: ['ใบเฟินชอบที่ร่ม ๆ โต๊ะนี้แหละใช่เลย', 'เที่ยงนี้ฝากซื้อข้าวไข่เจียวด้วยคน', 'น้ำขิง รอด้วย เดินขายาวไปแล้ว'] },
  { ...G41, id: 'namkhing', k: 22, name: 'น้ำขิง', at: ['b2-under1', 15], look: GIRL({ height: 1.69, build: 0.96, skin: FAIR, socks: FAIR, bridge: 1.3, hairStyle: 'low', fringe: 'part', look: 140 }), say: ['น้ำขิงร้อน ๆ แก้หวัดได้นะ', 'ใบเฟินเดินช้า แต่กินไวสุดในโต๊ะ', 'ใครอยากได้บัวลอย บอกน้ำขิง'] },
  // ม.4/2: three girls and คิม in the old pavilions second and first from the drive; two more at the pétanque courts and กุน in the art room, all day
  { ...G42, gang: 'g42', id: 'ice42', k: 12, name: 'ไอซ์', at: ['salas', 8], look: GIRL({ height: 1.59, build: 1.21, belly: 0.65, skin: PALE, socks: PALE, hairStyle: 'ear', fringe: 'full', hairband: '#8fd0ea', look: 141 }), say: ['ไอซ์กับไอติม แค่ชื่อก็เย็นแล้ว', 'ศาลานี้เห็นคนเข้าออกหมดเลย', 'กิมลั้ง การบ้านไทยหน้าไหนนะ'] },
  { ...G42, gang: 'g42', id: 'aitim42', k: 13, name: 'ไอติม', at: ['salas', 9], look: GIRL({ height: 1.59, build: 0.82, skin: PALE, socks: PALE, hairStyle: 'twin', fringe: 'see', look: 142 }), say: ['ไอติม 4/2 จ้า คนใส่ฮู้ดนั่น 4/1', 'ไอติมกะทิป้าคนนั้นมาวันไหนนะ', 'ไอซ์ นั่งขยับหน่อย แดดส่อง'] },
  { ...G42, gang: 'g42', id: 'kimlang', k: 14, name: 'กิมลั้ง', at: ['salas', 10], look: GIRL({ height: 1.63, build: 0.82, skin: SKIN.brown, socks: SKIN.brown, hairStyle: 'pony', fringe: 'side', band: '#e8b92a', look: 143 }), say: ['กิมลั้งคนเดียวในโรงเรียน ไม่ต้องบอกห้องก็ได้', 'บ้านเราทำก๋วยจั๊บ แวะมากินได้', 'สองคนนี้ชื่อเย็น แต่บ่นร้อนทั้งวัน'] },
  { ...G42, gang: 'g42', id: 'kim42', kicks: true, k: 15, name: 'คิม', at: ['salas', 11], look: PUPIL({ height: 1.76, build: 0.85, skin: SKIN.brown, hairStyle: 'twoblock' }), say: ['ตัวสูง นั่งหลังห้องตลอด', 'หัวโขกขื่อศาลามาแล้วสองรอบ', 'บาสขาดคนม้าย เรียกได้', 'บอส ขอนั่งด้วย ศาลานี้เย็นสุดแล้ว'] },
  { ...G42, gang: null, often: false, id: 'nun42', k: 16, name: 'นุ่น', day: 'petanque', bowls: true, look: GIRL({ height: 1.54, build: 0.92, skin: PALE, socks: PALE, hairStyle: 'pony', fringe: 'full', band: '#f08db4', look: 144 }), say: ['ฝ้าย ตานี้แข่งกันสามลูกนะ', 'นุ่นกับฝ้าย เบาแต่ชื่อ โยนหนักนะ', 'ใกล้ลูกเป้าสุดคือเราอีกแล้ว', 'เปตองอีกตานึงแล้วค่อยกลับบ้าน'], angry: ['ลูกเปตองหนักนะบอกก่อน!', 'กำลังจะชนะอยู่แล้วเชียว!'] },
  { ...G42, gang: null, often: false, id: 'fai42', k: 17, name: 'ฝ้าย', day: 'petanque', bowls: true, look: GIRL({ height: 1.54, build: 0.9, skin: FAIR, socks: FAIR, hairStyle: 'braids', fringe: 'see', look: 145 }), say: ['นุ่น เมื่อกี้เหยียบเส้นนะ เห็นอยู่', 'ดาด้าสอนท่านี้มา ได้ผลจริง', 'ลมมาทางซ้าย ต้องเผื่อหน่อย', 'โยนทั้งวันไม่เบื่อ เบื่อแต่เดินไปเก็บ'], angry: ['ขัดจังหวะอะ!', 'มาแข่งเปตองแทนดิ!'] },
  { ...G42, gang: null, often: false, id: 'gun42', crew: 'artroom', k: 18, name: 'กุน', day: 'art', place: 25, pose: 'play', look: PUPIL({ height: 1.65, build: 0.82, skin: SKIN.brown, hairStyle: 'ear', fringe: 'part', clip: '#8a5ad0' }), say: ['สีน้ำต้องใจเย็น ๆ นะคะ รอมันแห้งก่อน', 'พี่ทิวลี่เสียงดังแต่ลงสีเบามือมาก', 'ภาพนี้จะส่งประกวดค่ะ ห้ามแอบดู', 'อยู่ห้องนี้ทั้งวันเลยค่ะ สงบดี ถ้าพี่ทิวลี่ไม่พูด'] },
  // two of ม.6/4 in the art room with ทิวลี่ all day
  { ...G64, id: 'chicken', crew: 'artroom', k: 34, name: 'ชิกเก้น', day: 'art', place: 27, pose: 'play', look: PUPIL({ height: 1.65, build: 1.44, belly: 1.45, skin: SKIN.light, hairStyle: 'curtain', hairband: '#ffcf3d' }), say: ['ชิกเก้นค่ะ ไก่ตัวนี้ถนัดสีโปสเตอร์', 'ป้ายงานกีฬาสีปีนี้ฝีมือห้องเราทั้งนั้น', 'หมูทู่ ขอยืมพู่กันเบอร์แปดหน่อย', 'วาดเสร็จแล้วแขวนหน้าห้องเลย สวย!'] },
  { ...G64, id: 'mootoo', crew: 'artroom', k: 35, name: 'หมูทู่', day: 'art', place: 28, pose: 'play', look: PUPIL({ height: 1.7, build: 0.94, shoulders: 1.02, skin: SKIN.tan, hairStyle: 'comma' }), say: ['หมูทู่ค่ะ วาดคนเก่งสุดในห้อง', 'ใครขยับ เดี๋ยวแรเงาเบี้ยว', 'เบอร์แปดอยู่กับชิกเก้นตั้งแต่อาทิตย์ก่อนแล้วค่ะ', 'ปั้นดินเสร็จ มือเลอะแต่ใจสะอาด'] },
  // ม.3/1 and ม.3/2: at the tables beside the boys of ม.3/1
  { ...G31, id: 'ben31', gang: 'g31b', wear: 'pe', kicks: true, k: 12, name: 'เบญ', at: ['b2-under2', 0], look: GIRL({ height: 1.6, build: 0.82, skin: SKIN.brown, socks: SKIN.brown, hairStyle: 'ear', fringe: 'side', look: 146 }), say: ['ผมสั้นแค่ติ่งหู เย็นหัวดี', 'เย็นนี้เตะบอลกับพวกตี้ ขาดคนม้าย', 'ผักบุ้ง ใครแกล้งบอกเบญ', 'กระเป๋าใครหนัก เดี๋ยวเบญถือให้'] },
  { ...G31, id: 'phakbung', gang: 'g31b', k: 13, name: 'ผักบุ้ง', at: ['b2-under2', 1], look: GIRL({ height: 1.6, build: 0.82, skin: SKIN.brown, socks: SKIN.brown, hairStyle: 'pony', fringe: 'see', bow: '#2f9e57', look: 147 }), say: ['ผักบุ้งไฟแดง อย่าสั่งต่อหน้าเรานะ', 'เบญวิ่งไวกว่าเด็กผู้ชายอีก', 'วิสา เที่ยงนี้กินไหร'] },
  { ...G31, id: 'kakhae', gang: 'g31b', k: 14, name: 'คาแคร์', at: ['b2-under2', 2], look: GIRL({ height: 1.6, build: 1.44, belly: 1.45, shoulders: 0.92, skin: SKIN.brown, socks: SKIN.brown, hairStyle: 'half', fringe: 'full', bow: '#c22a34', look: 148 }), say: ['คาแคร์ แคร์ทุกคนเลย ยกเว้นการบ้าน', 'ใครยังไม่ได้กินข้าว เดี๋ยวแบ่งให้', 'ตู้กับตี้ เบาเสียงหน่อย โต๊ะนี้ท่องศัพท์อยู่'] },
  { ...G31, id: 'wisa', gang: 'g31b', k: 15, name: 'วิสา', at: ['b2-under2', 3], look: GIRL({ height: 1.62, build: 1.2, belly: 0.6, skin: SKIN.brown, socks: SKIN.brown, hairStyle: 'long', fringe: 'part', look: 149 }), say: ['คาแคร์พูดคนเดียวมาครึ่งชั่วโมงแล้ว', 'พรุ่งนี้เวรใครกวาดห้อง', 'วิสาจดเลขไว้ครบ ใครขาดมาลอก... เอ๊ย มาอ่าน'] },
  { ...G32, id: 'im32', gang: 'g32', k: 10, name: 'อิม', at: ['b2-under2', 8], look: GIRL({ height: 1.56, build: 1.21, belly: 0.62, skin: SKIN.brown, socks: SKIN.brown, hairStyle: 'bob', fringe: 'see', clip: '#5aa8d8', look: 150 }), say: ['อิ่มก็อิม หิวก็อิม', 'ลูกปัด ร้อยสร้อยเส้นใหม่ให้หน่อย', 'บังกัสใส่ยีนส์มาอีกแล้ว ไม่ร้อนหรือไง'] },
  { ...G32, id: 'lukpat', gang: 'g32', k: 11, name: 'ลูกปัด', at: ['b2-under2', 9], look: GIRL({ height: 1.63, build: 0.82, skin: SKIN.dark, socks: SKIN.dark, hairStyle: 'twin', fringe: 'full', look: 151 }), say: ['ร้อยลูกปัดเส้นนี้สามวันแล้ว เหลืออีกคืบ', 'อิม นับเม็ดให้หน่อย ถึงไหนแล้ว', 'ใครอยากได้กำไล บอกสีมาเลย'] },
  // ---- round 57 (user): with ข้าวปุ้น before the dirty toilet, always about to set fire to the school, which never catches (firebugs.js)
  { ...B32, id: 'phomop', k: 12, name: 'ผมอบ หวาดระแวง', post: [-53.05, -46.3, 3.0], pose: 'match', burn: 'match', nervous: true, look: PUPIL({ height: 1.73, skin: SKIN.tan, hairStyle: 'crew', gear: 'sidebag', strap: '#1c241d' }), say: ['ก้านนี้ติดแน่... ดับอีกแล้ว', 'มีคนมองเราอยู่ใช่ม้าย', 'ไม้ขีดกล่องที่ห้าแล้วนะ ไฟไม่เคยอยู่เกินสามวิ', 'ถ้าใครถาม บอกว่าจุดยากันยุงนะ'] },
  { ...B32, id: 'junior32', k: 13, name: 'จูเนียร์', post: [-51.95, -46.95, -1.75], pose: 'pour', burn: 'jerry2', look: PUPIL({ height: 1.7, build: 1.5, belly: 1.5, skin: PALE, hairStyle: 'short' }), say: ['ราดตรงนี้อีกหน่อย พื้นจะได้... สะอาด?', 'เขาบอกว่าน้ำมัน แต่ทำไมมันใสจัง', 'ข้าวปุ้น ครูเดินผ่านมา! ทำเป็นรดน้ำต้นไม้เร็ว', 'ถ้าโรงเรียนไหม้ พรุ่งนี้ไม่ต้องส่งการบ้าน แผนดีป่ะ'] },
  // and ต้าเรดด็อก, who picks on a small one of ม.1/2 until somebody steps in (bully.js)
  { ...B32, id: 'tareddog', k: 14, name: 'ต้าเรดด็อก', at: ['b1stone', 8], post: [24.6, 9.9, 1.571], power: 1.3, over: JACKET('#a81f2b'), look: PUPIL({ height: 1.76, build: 1.12, skin: SKIN.tan, hairStyle: 'spiky' }), say: ['มองไหร? ไม่เกี่ยวกับมึง', 'เราเล่นกับน้องเฉย ๆ ใช่ม้ายน้อง?', 'ต้าเรดด็อก 3/2 จำชื่อไว้'] },
  { type: 'student', cls: 1, title: 'ม.1/2', id: 'dek12', k: 22, name: 'เด็ก ม.1/2', gang: 'm1', post: [25.55, 9.9, -1.571], look: PUPIL({ height: 1.4, build: 0.84, skin: SKIN.light, hairStyle: 'crew', gear: 'satchel', packStraps: '#1b2c4a' }), say: ['พี่ครับ... ช่วยผมด้วย', 'ผมแค่จะเดินไปเรียนเองครับ', 'พี่เขาไม่ให้ผมไปไหนเลย'] },
  // ---- round 58 (user): whatever is said to them, one of two answers (`only`, talk.js)
  { ...G61, id: 'paipk', k: 16, name: 'ไผ่pk', at: [27.6, 13.4], only: ['ฮาย~555', 'เฮ~555'], look: GIRL({ height: 1.55, build: 1.3, belly: 0.95, shoulders: 0.94, skin: SKIN.tan, hairStyle: 'bob', fringe: 'side', look: 115 }), say: ['ฮาย~555', 'เฮ~555'], angry: ['ฮาย!!', 'เฮ!!'], hit: ['เฮ!'] }
].map((o) => ({ walk: 1.35, dressK: o.k, ...(o.tough ? { life: 10 * o.tough } : {}), ...o }));

// A man of the village who walks along the road and round through the school with his eyes on the
// ground and a loudspeaker in his hand (npc.js boomPlays). meek: never hits anybody.
export const VILLAGERS = [
  { id: 'khaitit', type: 'villager', name: 'ไข่ติด', title: 'ชาวบ้านไม้เรียง', walk: 0.95, meek: true, route: ['roadMW', 'gateOut', 'gateIn', 'drive32', 'drive0', 'court', 'pz30,-16', 'pz2,-28', 'flag', 'pz-26,6', 'pz2,6', 'pz30,6', 'drive32', 'gateIn', 'gateOut', 'roadE', 'gateOut', 'roadMW', 'roadW'],
    look: M({ height: 1.62, build: 0.83, skin: SKIN.brown, hairStyle: 'short', down: 0.44, hunch: 0.14, age: 34, shirt: '#3f6b4a', shirtStyle: 'tee', emb: '#e8d9a0', pants: '#4a4238', pantsStyle: 'shorts', belt: null, shoes: '#3a2c22', socks: SKIN.brown, arm: 'boom' }),
    say: ['หา? ว่าไหรนะ เพลงมันดัง!', 'เพลงนี้มันส์นะน้อง', 'ลำโพงตัวนี้ชาร์จทีเดียวอยู่ได้ทั้งวัน', 'เดินฟังเพลงไปเรื่อยแหละ'], angry: ['โอ๊ย! อย่าทำพี่เลย!', 'พี่ไม่สู้ใครหรอกน้อง!', 'ระวังลำโพงพี่!'] },
  // ---- round 49 (user): น้องแว่น on top of the hill beside the school, who has a course to sell (talk.js)
  { id: 'waen', type: 'roamer', name: 'น้องแว่น ลำปาง', title: 'ยืนคิดอยู่บนเขา', dressK: 0, post: [-98.4, -9.4, 1.35], from: 'hill4', guru: true, look: PUPIL({ height: 1.64, build: 0.8, skin: PALE, hairStyle: 'bowl', glasses: 'round' }), over: { ...JACKET('#2a2438'), pants: '#1f2025', pantsStyle: 'long', socks: '#1f2025', belt: null, shoes: '#d9d9d6' },
    say: ['คนเราน่ะ มองจากข้างบนก็รู้หมดแล้วว่าใครคิดไร', 'ลมบนนี้เย็นดี เหมาะแก่การอ่านใจคน', 'เราจากลำปาง มานั่งดูโรงเรียนนี้สามวันละ', 'อย่าเพิ่งพูด... เรารู้ว่านายจะพูดอะไร', 'ขึ้นมาถึงนี่ได้ แปลว่ามีเรื่องคาใจ'], angry: ['เรารู้อยู่แล้วว่านายจะทำแบบนี้!', 'แว่นเรา!! อย่าโดนแว่น!'] },
  // เอ็มออนิว of the yellow pickup, up and down the road in it, or beside it before the repair shop (vehicle.js outings)
  { id: 'luangpor', type: 'monk', name: 'หลวงพ่อธรรมมะ ชัยโย!', title: 'วัดไม้เรียง', holy: true, look: M({ height: 1.66, build: 0.98, skin: SKIN.tan, hairStyle: 'shaved', hair: '#8f857a', age: 66, shirt: '#b8600f', shirtStyle: 'tee', emb: '#b8600f', robe: '#d9801a', skirt: '#cf7416', long: true, pants: '#cf7416', belt: null, shoes: '#5a3c22', socks: SKIN.tan }), say: ['เจริญพร โยม', 'นั่งพักก่อนก็ได้นะโยม'] },
  // ร้านชำลุงกับป้า east of ป้าจิ๊บ's, and หมอแปลก behind it (user; an own figure: homespun robe, topknot, beads; sorcerer.js)
  { id: 'lung', type: 'villager', name: 'ลุงร้านชำ', title: 'ร้านชำลุงกับป้า', grocer: 'chair', meek: true, walk: 0.9, look: M({ height: 1.63, build: 0.95, belly: 0.6, skin: SKIN.brown, hairStyle: 'thin', hair: '#8d8a86', grey: 1, age: 65, shirt: '#e9ecef', shirtStyle: 'tee', emb: '#e9ecef', pants: '#4b5a52', pantsStyle: 'shorts', belt: null, shoes: '#3a2c22', socks: SKIN.brown }),
    say: ['นั่งก่อนลูก ร้อน ๆ พักให้หายเหนื่อย', 'กินข้าวแล้วม้าย? ไม่มีตังก็บอกลุง', 'ลุงอยู่ตรงนี้มาสี่สิบปีแล้ว ถนนยังเป็นดินแดงอยู่เลย', 'ขี่รถช้า ๆ นะลูก ลุงเป็นห่วง', 'ตั้งใจเรียนนะ แต่เล่นบ้างก็ได้'], angry: ['ใจเย็นลูก มีไหรค่อยพูดค่อยจากัน', 'ลุงไม่โกรธหรอก แต่เจ็บนะลูก'] },
  { id: 'paa', type: 'villager', name: 'ป้าร้านชำ', title: 'ร้านชำลุงกับป้า', grocer: 'counter', meek: true, walk: 0.9, look: F({ height: 1.52, build: 1.12, belly: 0.5, skin: SKIN.tan, hairStyle: 'bun', hair: '#7f7a75', grey: 1, age: 65, shirt: '#b9a3d6', shirtStyle: 'short', print: ['#f4eefc'], skirt: '#6a3f5c', long: true, pants: '#6a3f5c', shoes: '#5a3c22' }),
    say: ['เอาไหรดีลูก หยิบดูได้เลย', 'ขนมถุงนี้ป้าแถมให้ ไม่ต้องเกรงใจ', 'ผอมจังลูก กินเยอะ ๆ นะ', 'ลุงแกบ่นคิดถึงหลาน เห็นเด็กมาก็ดีใจ', 'กลับบ้านดี ๆ นะลูก'], angry: ['ไอ้หยา! ใจเย็น ๆ ลูก!', 'ป้าแก่แล้วนะลูก'] },
  // ลุงอูด (user), beside the songthaew: home, the market and back (farm.js)
  { id: 'ood', type: 'villager', name: 'ลุงอูด', title: 'รถสองแถว ไม้เรียง–ทานพอ', ferry: true, meek: true, look: M({ height: 1.66, build: 1.0, belly: 0.7, skin: SKIN.brown, hairStyle: 'short', hair: '#8d8a86', grey: 0.7, age: 58, shirt: '#2f6f9f', shirtStyle: 'short', emb: '#2f6f9f', pants: '#3a3a42', pantsStyle: 'long', belt: '#3a2a1c', shoes: '#3a2c22', socks: SKIN.brown }),
    say: ['ไปไหนลูก ขึ้นรถลุง', 'สองแถวลุงอูด ถึงช้าแต่ถึงแน่', 'เบาะหลังนั่งได้สิบสอง ถ้าเบียด ๆ ก็ยี่สิบ', 'รถลุงไม่เก็บตังเด็ก ม.ป.'], angry: ['ใจเย็นลูก ลุงแก่แล้ว!'], hit: ['โอ๊ย!'] },
  // four stalls in the market of ทานพอ (farm.js shop); no names of anybody real
  { id: 'mkbait', type: 'villager', name: 'แม่ค้าขายเหยื่อ', title: 'ตลาดทานพอ', market: 'bait', meek: true, look: F({ height: 1.55, build: 1.05, belly: 0.3, skin: SKIN.brown, hairStyle: 'bun', hair: '#1c1715', age: 45, shirt: '#2f8f8a', shirtStyle: 'tee', emb: '#2f8f8a', skirt: '#4b3a2c', long: true, pants: '#4b3a2c', shoes: '#3a2c22' }),
    say: ['เหยื่อสด ๆ ลูก ปลากินแน่', 'ปลามาขายก็ได้ ป้ารับหมด', 'วันนี้ปลาช่อนราคาดี'], angry: ['อย่ามาเกเรแถวนี้!'], hit: ['โอ๊ย!'] },
  { id: 'mkseed', type: 'villager', name: 'พ่อค้าเมล็ดพันธุ์', title: 'ตลาดทานพอ', market: 'seed', meek: true, look: M({ height: 1.68, build: 0.95, skin: SKIN.tan, hairStyle: 'short', hair: '#2a2522', age: 42, shirt: '#4f8a3a', shirtStyle: 'tee', emb: '#4f8a3a', pants: '#3b4350', pantsStyle: 'long', belt: null, shoes: '#3a2c22', socks: SKIN.tan }),
    say: ['ทุเรียน เงาะ มังคุด ปลูกไว้ ลูกหลานได้กิน', 'ใส่ปุ๋ยหน่อย โตไวเห็นทันตา', 'ออกผลแล้วเอาไปขายร้านข้าง ๆ นะ เขารับซื้อผลไม้'], angry: ['ใจเย็นน้อง!'], hit: ['โอ๊ย!'] },
  { id: 'mkhen', type: 'villager', name: 'แม่ค้าขายไก่ไข่', title: 'ตลาดทานพอ', market: 'hen', meek: true, look: F({ height: 1.58, build: 1.15, belly: 0.5, skin: SKIN.tan, hairStyle: 'pony', hair: '#241d1a', age: 50, shirt: '#d98a2b', shirtStyle: 'tee', emb: '#d98a2b', skirt: '#3f4f6e', long: true, pants: '#3f4f6e', shoes: '#5a3c22' }),
    say: ['ไก่ไข่ตัวเมียล้วน ไข่ดกทุกตัว', 'ให้อาหารก่อนนะ หิวแล้วไม่ไข่', 'ไข่มีเหลือเอามาขายได้ลูก'], angry: ['ไก่ตกใจหมดแล้ว!'], hit: ['โอ๊ย!'] },
  { id: 'mkfruit', type: 'villager', name: 'แม่ค้ารับซื้อผลไม้', title: 'ตลาดทานพอ', market: 'fruit', meek: true, look: F({ height: 1.56, build: 1.1, belly: 0.4, skin: SKIN.brown, hairStyle: 'bob', hair: '#2a2019', age: 48, shirt: '#b8385a', shirtStyle: 'short', print: ['#ffe3a0'], skirt: '#35523c', long: true, pants: '#35523c', shoes: '#4a3524' }),
    say: ['ทุเรียน เงาะ มังคุด รับซื้อหมดลูก', 'ราคาเป็นกันเอง ไม่กดราคาเด็ก', 'เก็บมาเท่าไหร่ก็เอามา ป้าชั่งให้'], angry: ['เดี๋ยวทุเรียนหล่นใส่หัว!'], hit: ['โอ๊ย!'] },
  { id: 'plaek', type: 'villager', name: 'หมอแปลก', title: 'ผู้เฝ้าศิลา', spell: true, meek: true, post: [311, -17.3, 0], look: M({ height: 1.79, build: 0.94, skin: SKIN.tan, hairStyle: 'bun', hair: '#77736f', grey: 0.9, age: 57, beard: true, shirt: '#2f3560', shirtStyle: 'long', emb: '#2f3560', skirt: '#2a2f55', long: true, pants: '#2a2f55', belt: null, shoes: '#4a3524', cape: '#7a2430', beads: '#8a5a2a' }),
    say: ['ชื่อเป็นแค่เสียง แต่ศิลาจำได้ทุกเสียง', 'ห้าสิบบาท แลกกับชื่อใหม่ ยุติธรรมดี', 'ลุงกับป้าให้ที่ยืน เราก็ช่วยเฝ้าหลังบ้านให้', 'อย่าเอามือมาแกว่งแถวนี้ เดี๋ยวหลุด', 'บางวันศิลาก็อุ่น บางวันก็เงียบ'] },
  { id: 'moon', type: 'villager', name: 'ไมเคิลแจ๊คสัน', title: 'นักเต้นมูนวอล์ก', moonwalk: true, post: [-67.35, 1.0, 0.15], life: 10, look: M({ height: 1.75, build: 0.84, skin: SKIN.tan, hairStyle: 'curly', hair: '#15110f', age: 28, fedora: '#17181b', hatBand: '#f1f1ee', ...JACKET('#17181b'), pants: '#17181b', crop: 0.095, socks: '#f6f6f3', shoes: '#0e0e10' }),
    say: ['ฮี่ฮี่!', 'อ๊าว!', 'ถอยหลังแต่ไปข้างหน้า เข้าใจไหม', 'พื้นตรงนี้ลื่นดี'], angry: ['อ๊าว! มาเลย!'], hit: ['อ๊าว!'] },
  { id: 'emonew', type: 'villager', name: 'เอ็มออนิว รังสิต ลู้ลู้กัลอยู่', title: 'ชาวบ้านสายซิ่ง · กระบะออนิว', drives: true, post: [23.6, 114.8, -2.74], life: 7, pistol: true, look: M({ height: 1.72, build: 0.96, skin: SKIN.tan, hairStyle: 'mullet', hair: '#3a2214', age: 27, shirt: '#f7c81a', shirtStyle: 'tee', emb: '#f7c81a', candy: ['#d3202a', '#1f62c9', '#2f9e44', '#ef7a1a', '#6a3d20'], amulet: true, tattoo: true, pants: '#3b3f46', pantsStyle: 'shorts', belt: null, shoes: '#e8e8e8', socks: SKIN.tan }),
    say: ['ลู้ลู้กัลอยู่!', 'ออนิวคันนี้ สองร้อยวิ่งสบาย ๆ', 'โหลดขนาดนี้ เจอหลังเต่าต้องเอียงขึ้นนะน้อง', 'รังสิตมาไม้เรียง สิบชั่วโมงเขาว่า เราว่าเจ็ด', 'สติ๊กเกอร์ติดเองกับมือ ไม่เบี้ยวเลยเห็นม้าย', 'เสียงเทอร์โบนี่ฟังแล้วหลับสบาย'], angry: ['ลู้ลู้กันหน่อยมั้ยล่ะ!', 'อยากลองของใช่ม้าย!', 'หลวงพ่อที่คอไม่ช่วยน้องนะ!'] },
  // สแน็ป: sure that somebody is behind them, and so never sees the open drain before the light blue building (skits.js)
  { id: 'snap', type: 'roamer', name: 'สแน็ปหวาดระแวง', title: 'นักเรียน', dressK: 0, walk: 1.5, trips: 'drain2', nervous: true, route: ['drain2C', 'drain2D', 'drain2E', 'drain2A'], look: PUPIL({ height: 1.67, build: 0.82, skin: SKIN.tan, hairStyle: 'short' }),
    say: ['ใครอะ... ใครตามมา', 'สแน็ปหวาดระแวง ชื่อเฟสเราเอง ตั้งเองกับมือ', 'เมื่อกี้ได้ยินเสียงฝีเท้าม้าย? ของนายเหรอ... แน่นะ', 'อย่าเดินมาข้างหลังเราแบบนี้ดิ', 'กล้องตัวนั้นหันตามเราแน่ ๆ', 'ชู่ว์... เบา ๆ มันได้ยิน'], angry: ['ว่าแล้ว! นายก็พวกมัน!', 'อย่าเข้ามา!'], hit: ['โอ๊ย! ว่าแล้วว่าต้องมีคนตามมา!'] },
  // ---- round 39 (user): two more of ม.6/3, with ตูน and เก็ตปากน้ำ at แปลงเกษตร
  { ...G63, ...FARM, id: 'kengw', k: 29, name: 'เก่งอ้วน', post: [-26.8, -121.78, 0], pose: 'weldlow', weld: 'torch', over: WELD, look: PUPIL({ height: 1.65, build: 1.62, belly: 2.0, shoulders: 0.94, skin: SKIN.tan, hairStyle: 'short' }), say: ['ประตูรั้วบานนี้ใหญ่สุดเท่าที่เคยเชื่อมแล้ว', 'เชื่อมเสร็จวันนี้ครูการงานเลี้ยงข้าวมันไก่ สู้ตาย', 'ใครหยิบฉากเหล็กไป เอามาคืนด้วย', 'อยู่ตรงนี้ลมดี ป่าทั้งป่าเป็นแอร์', 'ถอยไปนิด เดี๋ยวสะเก็ดไฟโดน'], angry: ['มาแกล้งคนทำงานใช่ม้าย!', 'วางหน้ากากแล้วเจอกัน!'] },
  { ...G63, ...FARM, id: 'toe63', k: 30, name: 'เตอร์', post: [-23.87, -124.6, 1.571], pose: 'grind', weld: 'grinder', over: WELD, look: PUPIL({ height: 1.75, skin: SKIN.dark, hairStyle: 'short', spots: true }), say: ['เตอร์ 6/3 ครับ คนละเตอร์กับเตอร์กะเปียด', 'เจียรให้เรียบก่อน แล้วค่อยพ่นสี', 'เสียงดังหน่อยนะ พูดดัง ๆ ไม่ได้ยิน!', 'ห้องข้าง ๆ ล็อกไว้ กุญแจอยู่ที่ครู', 'สะเก็ดไฟสวยใช่ม้าย แต่อย่ามายืนตรงนี้'], angry: ['เฮ้ย เครื่องเจียรอยู่ในมือนะ... วางก่อน แล้วมา!', 'เอาดิ!'] }
];

const SELL = ['ไม้คมแฝก หนังสติ๊ก กระสุน ดูก่อนได้', 'ฉับโผงยักษ์กระบอกละห้าร้อย นัดเดียวจอด', 'ปืนหักคอมาใหม่ ลำละพัน ยิงทีแตกเป็นกลุ่ม', 'ของดี ทำเองกับมือ', 'อย่าไปบอกครูนะ', 'กระสุนดินเผา ซองละ 15 ลูก'];
export const SELLERS = [
  { id: 'peekung', crew: 'shop', type: 'seller', name: 'พีคุง คลองไชย', title: 'นักเรียนชาย · ขายของในห้องการงาน', dressK: 1, shooter: true, stand: 0, look: PUPIL({ height: 1.79, build: 1.02, skin: SKIN.dark, hairStyle: 'short', headScale: 1.16, spots: true }), say: SELL },
  { id: 'khaiduang', crew: 'shop', type: 'seller', name: 'ไข่ด้วง คลองไชย', title: 'นักเรียนชาย · ขายของในห้องการงาน', dressK: 0, shooter: true, stand: 1, look: PUPIL({ height: 1.8, build: 1.04, skin: SKIN.brown, hairStyle: 'short', cap: '#1c2740' }),
    over: JACKET('#4a5f7d'), say: SELL }
];

// Who comes when the teachers cannot cope (conduct.js): the police with ซ้อน้ำ at four stars,
// the army with เสี่ยหนู at five. Characters of the game, nobody real.
// ride: which car they come in (game/force.js); rope: down from the helicopter instead.
// ซ้อน้ำ takes and gives two and a half times what a policeman does; เสี่ยหนู three times a soldier.
const COP = (o) => M({ shirt: '#77664a', shirtStyle: 'short', pants: '#665740', belt: '#17120d', cap: '#584a35', badge: true, emb: '#77664a', hairStyle: 'crew', shoes: '#101010', build: 1.08, arm: 'baton', ...o });
const GI = (o) => M({ ...ARMY, beret: null, helmet: '#4b5437', vest: '#454d33', hairStyle: 'crew', build: 1.1, arm: 'rifle', ...o });
const RAID = (o) => M({ shirt: '#1b1d22', shirtStyle: 'long', pants: '#1b1d22', belt: '#0e0f11', emb: '#1b1d22', shoes: '#0b0b0c', vest: '#26292f', helmet: '#15171b', shades: true, glove: null, hairStyle: 'crew', build: 1.12, arm: 'smg', ...o });
const TONES = [SKIN.tan, SKIN.brown, SKIN.light, SKIN.brown, SKIN.tan, SKIN.dark, SKIN.tan, SKIN.brown], TALL = [1.74, 1.7, 1.77, 1.72, 1.79, 1.71, 1.75, 1.69];
const LAW = ['หยุดนะ!', 'ยกมือขึ้น!', 'อย่าขัดขืน!', 'ล้อมไว้ อย่าให้หนี!', 'มอบตัวซะ!'];
const FIRE = ['หยุด ไม่งั้นยิง!', 'ล้อมมันไว้!', 'เป้าหมายอยู่นั่น!', 'ยิงคุ้มกันด้วย!', 'วางอาวุธ!'];
export const FORCES = [
  { id: 'sonam', type: 'boss', star: 4, boss: true, ride: 0, name: 'ซ้อน้ำ', title: 'มากับตำรวจ', life: 18, power: 1.75, look: F({ height: 1.73, build: 1.12, skin: SKIN.light, hairStyle: 'side', shirt: '#23262f', suit: '#2b2f3a', shirtStyle: 'long', pants: '#23262f', belt: '#0e0e10', tieColor: '#7a1626', emb: '#23262f', shoes: '#0e0e10', socks: '#23262f', shades: true, arm: 'umbrella' }), say: ['ใครมันกล้าทำครู!', 'ซ้อมาเอง ตำรวจล้อมไว้!', 'เด็กคนนี้ต้องโดนดี!', 'หนีซ้อไม่พ้นหรอก!'] },
  ...TALL.map((height, i) => ({ id: 'pol' + i, type: 'police', star: 4, ride: [0, 0, 1, 1, 1, 2, 2, 2][i], name: 'ตำรวจ', title: 'ตำรวจ', life: 7, power: 0.7, look: COP({ height, skin: TONES[i] }), say: LAW })),
  { id: 'sia', type: 'boss', star: 5, boss: true, ride: 0, gun: 'goldgun', name: 'เสี่ยหนู', title: 'มากับทหาร', life: 27, power: 2.2, look: M({ height: 1.72, build: 1.26, belly: 1.1, skin: SKIN.light, shirt: '#ece6d8', suit: '#f1ecdf', shirtStyle: 'long', pants: '#ece6d8', tieColor: '#c9a24a', emb: '#ece6d8', shoes: '#f4f4f4', hairStyle: 'side', shades: true, arm: 'cane' }), say: ['ล้มซ้อได้ก็มาเจอเสี่ย!', 'ทหาร จัดการ!', 'เสี่ยไม่เคยแพ้ใคร!', 'ยกมาทั้งกองทัพเลย!'] },
  ...TALL.map((height, i) => ({ id: 'sol' + i, type: 'soldier', star: 5, ride: [0, 0, 1, 1, 1, 2, 2, 2][i], gun: 'rifle', name: 'ทหาร', title: 'ทหาร', life: 9, look: GI({ height, skin: TONES[7 - i] }), say: FIRE })),
  ...[1.76, 1.73, 1.78, 1.74].map((height, i) => ({ id: 'asu' + i, type: 'soldier', star: 5, rope: i, gun: 'smg', name: 'หน่วยจู่โจม', title: 'หน่วยจู่โจม', life: 10, look: RAID({ height, skin: TONES[i] }), say: ['บุก!', 'เข้าเคลียร์พื้นที่!', 'เจอเป้าหมาย!', 'หมอบลง!'] })),
  // two brothers who come last of all, in the online game only (conduct.js): as fast as the best runner, and nothing keeps them down (user)
  ...[['bossprem', 'ท่านเปรม', 1.75, SKIN.tan], ['bosspluem', 'ท่านปลื้ม', 1.65, SKIN.light]].map(([id, name, height, skin]) => ({ id, type: 'boss', star: 6, boss: true, ever: true, run: 8.4, blow: 34, name, title: 'มาจัดการเอง', life: 99, look: M({ ...WEAR.pe.boy, height, skin, build: 1.24, belly: 1.1, hairStyle: 'crew', glasses: true, cape: '#3f8fe0' }), say: ['หยุดอยู่ตรงนั้น!', 'พี่น้องมาแล้ว!', 'หนีไม่พ้นหรอก!', 'วิ่งไปก็เท่านั้น!'] }))
];
Object.assign(FORCES.find((o) => o.id === 'sonam').look, { bust: 0.55 });
