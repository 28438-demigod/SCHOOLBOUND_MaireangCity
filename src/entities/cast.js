// The school's named staff, from the list the student council wrote for the
// game. Each entry: who they are, what they wear, where they spend the day and
// what they say. They are friendly characters: `safe` people cannot be
// punched or run over (see npc.js).
import { SKIN } from './humanoid.js';

const KHAKI = { shirt: '#b9a57a', pants: '#a8956a', shirtStyle: 'long', emb: '#7a6a45' };
const ARMY = { shirt: '#5d6845', pants: '#56613f', shirtStyle: 'long', shoes: '#15130f', belt: '#2a2d1e', camo: ['#3d4a2c', '#7b7a52', '#4a3f2a', '#6f7d55'], beret: '#3a1f24' };
const SPORT = { shirtStyle: 'polo', pants: '#8b9096', slim: 0.84, shoes: '#f4f4f4', belt: null, whistle: true, emb: '#ffffff' };
const PURPLE = { shirt: '#7d4fb0', shirtStyle: 'polo', pants: '#17171b', emb: '#e8dcf5' };
const dress = (color, o = {}) => ({ shirt: color, skirt: color, shirtStyle: 'short', belt: null, ...o });
const thai = (blouse, cloth, sash) => ({ shirt: blouse, shirtStyle: 'long', skirt: cloth, long: true, hem: '#e0b84a', sash, belt: null, hairStyle: 'bun' });
const F = (o) => ({ female: true, height: 1.58, skin: SKIN.light, hairStyle: 'long', hair: '#1a1410', emb: '#333333', socks: SKIN.light, ...o });
const M = (o) => ({ female: false, height: 1.7, skin: SKIN.tan, hairStyle: 'short', hair: '#111111', emb: '#333333', ...o });
const STOUT = { build: 1.2, belly: 1 }, PLUMP = { build: 1.15, belly: 0.6 }, THIN = { build: 0.86 };

// where: room + seat, `wander`, `post` [x, z, heading], or `route` (nav nodes)
export const CAST = [
  { id: 'dir', type: 'director', name: 'ผอ.แอ๊ด', title: 'ผู้อำนวยการโรงเรียน', look: F({ ...KHAKI, skirt: '#a8956a', height: 1.6, ...PLUMP, hairStyle: 'bob' }),
    say: ['สวัสดีจ้ะ เรียนสนุกม้ายลูก?', 'มีอะไรให้โรงเรียนช่วย บอก ผอ. ได้เสมอนะ', 'ช่วยกันดูแลโรงเรียนของเรานะลูก'] },
  { id: 'dep', name: 'รอง ผอ.ชำนาญ', title: 'รองผู้อำนวยการ', room: 'academic', seat: 0, look: M({ ...KHAKI, height: 1.69 }),
    say: ['สวัสดีครับ ตั้งใจเรียนนะ', 'ช่วงนี้งานโรงเรียนเยอะ แต่สนุกดี', 'มีอะไรปรึกษารองได้นะ'] },
  { id: 'somkid', name: 'ครูสมคิด', title: 'ครู', wander: true, look: M({ ...ARMY, hairStyle: 'crew', height: 1.72 }),
    say: ['ยืดอกหน่อย เดินให้สง่า!', 'มีวินัยในตัวเอง ไปได้ไกลนะ', 'วันนี้อากาศดี เหมาะกับฝึกแถว'] },
  { id: 'd0', type: 'discipline', name: 'ครูอนุสิทธิ์', title: 'ครูฝ่ายปกครอง', walk: 1.45, look: M({ ...KHAKI, height: 1.74, hairStyle: 'crew' }),
    say: ['แต่งกายเรียบร้อยดีมาก', 'เดินในอาคาร อย่าวิ่งนะ', 'มีเรื่องอะไรมาบอกครูได้'] },
  { id: 'ta', name: 'ครูตา', title: 'ครู', room: 'teachers2', seat: 0, lunch: true, look: F(dress('#f3e6ea', { height: 1.6, ...PLUMP, hairStyle: 'bob', print: ['#e0567a', '#f2a03d', '#5aa36a', '#c94f9b'] })),
    say: ['ชุดดอกไม้ตัวนี้ครูชอบมากเลย', 'กินข้าวเที่ยงให้ครบนะลูก', 'วันนี้ดอกไม้หน้าอาคารสวยจัง'] },
  { id: 'mai', name: 'ครูใหม่', title: 'ครู', room: 'teachers2', seat: 1, lunch: true, look: F({ shirt: '#1b1b1f', shirtStyle: 'long', pants: '#151518', hairStyle: 'ear', emb: '#3a3a40' }),
    say: ['สวัสดีจ้ะ', 'ส่งงานครบหรือยังเอ่ย?', 'สีดำใส่ง่ายดีนะ'] },
  { id: 'ja', name: 'ครูจ๊ะ', title: 'ครู', room: 'guidance', seat: 0, lunch: true, look: F(dress('#d977b8', { print: ['#9a5fd0', '#f0a9d6', '#7b46b8'], hem: '#8a55c8' })),
    say: ['ยิ้มเข้าไว้นะลูก', 'ชมพูกับม่วงเข้ากันดีม้าย?', 'มีเรื่องไม่สบายใจมาคุยได้นะ'] },
  { id: 'arom', name: 'ครูอารม', title: 'ครู', room: 'office', seat: 0, look: F({ shirt: '#8fb8d8', shirtStyle: 'short', pants: '#2b2f3a', ...THIN, mask: '#dbe7f0', hairStyle: 'pony' }),
    say: ['ล้างมือบ่อย ๆ นะ', 'ฝุ่นเยอะ ใส่แมสไว้ดีกว่า', 'ดูแลสุขภาพด้วยนะลูก'] },
  { id: 'thawi', name: 'ครูทวีพร', title: 'ครู', post: [35.5, 21.5, 0], look: M({ shirt: '#1f8fd6', shirtStyle: 'tee', emb: '#1f8fd6', pants: '#1f8fd6', belt: null, shoes: '#f4f4f4', glove: '#f7f7f4', catSuit: true, longSleeve: true, hood: '#1f8fd6', height: 1.68, ...STOUT }),
    say: ['วันนี้ใส่ชุดแมวสีฟ้ามา เด็ก ๆ ชอบกันใหญ่', 'ทางลาดตรงนี้ลื่น เดินดี ๆ นะ', 'อยากได้ของวิเศษอะไรล่ะ?'] },
  { id: 'ef', name: 'ครูเอฟ', title: 'ครู', wander: true, look: M({ ...ARMY, beret: null, cap: '#4a5538', height: 1.75 }),
    say: ['พร้อมลุยเสมอครับ', 'ซ้อมบ่อย ๆ เดี๋ยวก็เก่ง', 'ดื่มน้ำเยอะ ๆ นะ แดดแรง'] },
  { id: 'ball', name: 'ครูบอล', title: 'ครู', post: [82.6, 25.5, -Math.PI / 2], look: M({ shirt: '#8a8f96', shirtStyle: 'tee', emb: '#8a8f96', race: ['#d8262e', '#ffd21f'], pants: '#26282d', shoes: '#e8e8e8', skin: SKIN.dark, ...STOUT }),
    say: ['เสื้อลายรถแข่งตัวโปรดเลยนะ', 'ขับรถในโรงเรียนช้า ๆ นะครับ', 'ใส่หมวกกันน็อกทุกครั้งนะ'] },
  { id: 'bum', name: 'ครูบุ๋ม', title: 'ครู', room: 'office', seat: 1, lunch: true, look: F({ shirt: '#f0b8a8', shirtStyle: 'short', pants: '#2b2f3a', skirt: '#3a3f55', ...THIN, hairStyle: 'long' }),
    say: ['สวัสดีจ้ะ มาติดต่ออะไร?', 'อย่าลืมกินข้าวเช้านะ', 'วันนี้ตั้งใจเรียนนะลูก'] },
  { id: 'thong', name: 'ครูธง', title: 'ครู', route: 'court', look: M({ ...SPORT, shirt: '#1f5fbf', ...THIN, hairStyle: 'thin' }),
    say: ['วอร์มร่างกายก่อนเล่นกีฬานะ', 'ไปวิ่งกับครูม้าย?', 'เล่นกีฬาแล้วสดชื่นดี'] },
  { id: 'duang', name: 'ครูด้วง', title: 'ครู', route: 'track', look: M({ ...SPORT, shirt: '#d9772b', ...THIN }),
    say: ['เดินรอบสนามวันละรอบ สุขภาพดี', 'สนามเพิ่งตัดหญ้า วิ่งสบายเลย', 'มาเล่นบอลกันตอนเย็นนะ'] },
  { id: 'ray', name: 'ครูเรย์', title: 'ครู', post: [46.5, -20.5, 0], feeds: true, look: F({ shirt: '#5f8f7a', shirtStyle: 'long', pants: '#2f3f55', helmet: '#e8e8ea', hairStyle: 'bob' }),
    say: ['น้องหมาหิวแล้ว มากินข้าวกันลูก', 'ลูบหัวได้นะ ไม่กัด', 'หมวกกันน็อกหรือ? เดี๋ยวขับรถต่อ เลยไม่ถอด'] },
  { id: 'pin', name: 'ครูพิณ', title: 'ครู', room: 'academic', seat: 1, look: F({ ...PURPLE, ...THIN, hairStyle: 'long' }),
    say: ['สวัสดีจ้ะ', 'วันนี้ใส่สีม่วงมาคู่กับครูกบเลย', 'เอกสารต้องส่งวันนี้นะ'] },
  { id: 'phat', name: 'ครูพัช', title: 'ครู', room: 'library', seat: 0, look: F({ shirt: '#f2d16b', shirtStyle: 'short', skirt: '#4a5a86', height: 1.47, hairStyle: 'bob' }),
    say: ['หนังสือชั้นบนเอื้อมไม่ถึง หยิบให้ครูหน่อยลูก', 'อ่านหนังสือวันละหน้านะ', 'ห้องสมุดเย็นสบายดี'] },
  { id: 'kob', name: 'ครูกบ', title: 'ครู', room: 'academic', seat: 2, look: F({ ...PURPLE, ...THIN, hairStyle: 'pony' }),
    say: ['สีม่วงสวยใช่ม้าย?', 'สู้ ๆ นะลูก', 'เย็นนี้กลับบ้านดี ๆ นะ'] },
  { id: 'sai', name: 'ครูทราย', title: 'ห้องนาฏศิลป์', room: 'dance', seat: 0, look: F({ shirt: '#f6f1e4', shirtStyle: 'short', skirt: '#a83246', height: 1.48, ...THIN, hairStyle: 'bun' }),
    say: ['มาซ้อมรำกันม้าย?', 'ครูอยู่ห้องนี้ทั้งวันแหละ แวะมาได้', 'ตั้งวงสวย ๆ หลังตรงนะลูก'] },
  { id: 'aonz', name: 'ครูAonz อริยสัจ', title: 'ครู', wander: true, look: M({ shirt: '#23283a', suit: '#2e3550', shirtStyle: 'long', pants: '#23283a', tieColor: '#b3202e', emb: '#23283a', hairStyle: 'up', height: 1.74 }),
    say: ['ทุกปัญหามีสาเหตุ และมีทางแก้เสมอ', 'ผมตั้งแบบนี้ใช้เวลาครึ่งชั่วโมงเลยนะ', 'มีสติทุกก้าวนะครับ'] },
  { id: 'taen', name: 'ครูแต๋น', title: 'ครู', room: 'music', seat: 0, look: F({ ...thai('#f7ead2', '#8c2f4a', '#d95f86'), ...PLUMP }),
    say: ['ชุดไทยใส่แล้วสวยทุกคนแหละ', 'วันสำคัญแต่งไทยมาด้วยกันนะ', 'ยิ้มสวย ไหว้สวย ลูก'] },
  { id: 'don', name: 'ครูดล', title: 'ครู', room: 'pr', seat: 0, look: F({ ...thai('#f3f0e6', '#2f5f4a', '#e0a83a'), ...PLUMP }),
    say: ['ผ้าไทยเย็นสบาย ใส่ได้ทุกวัน', 'เดี๋ยวประกาศเสียงตามสายนะ', 'สวัสดีจ้ะลูก'] },
  { id: 'jaeng', name: 'ครูแจง', title: 'ครู', room: 'guidance', seat: 1, lunch: true, look: F(dress('#6fa8c9', { height: 1.48, ...THIN, print: ['#e9f3f8'], hairStyle: 'pony' })),
    say: ['อยากเรียนต่ออะไรดีล่ะ?', 'ค่อย ๆ ทำ เดี๋ยวก็เสร็จ', 'พักบ้างนะลูก'] },
  { id: 'wa', name: 'ครูวะ', title: 'ครู', room: 'b1-1-1', seat: 0, lunch: true, look: M({ ...KHAKI }),
    say: ['สวัสดีครับ', 'การบ้านส่งวันนี้นะ', 'ตั้งใจเรียนนะพวกเรา'] },
  { id: 'thon', name: 'ครูธร', title: 'ครู', room: 'b1-1-1', seat: 1, look: M({ shirt: '#f6f6f2', shirtStyle: 'short', pants: '#17171b', emb: '#d8d8d2', amulet: true, hairStyle: 'crew' }),
    say: ['คิดดี ทำดีนะลูก', 'เดินทางปลอดภัยนะ', 'ไหว้พระก่อนสอบ แล้วต้องอ่านหนังสือด้วยนะ'] },
  { id: 'orawan', name: 'ครูอรวรรณ', title: 'ครู', room: 'office', seat: 2, look: F(dress('#7a2f55', { ...PLUMP, print: ['#e0b84a', '#c98f3a'], hem: '#e0b84a', hairStyle: 'bun' })),
    say: ['ลายไทยชุดนี้สวยใช่ม้าย?', 'ใช้เงินอย่างประหยัดนะลูก', 'สวัสดีจ้ะ'] },
  { id: 'janitor', type: 'janitor', name: 'นักการภารโรง 1', title: 'นักการภารโรง', walk: 1.0, look: M({ shirt: '#17171a', shirtStyle: 'long', pants: '#141416', cap: '#17171a', trimmer: true, height: 1.66, emb: '#17171a' }),
    say: ['เพิ่งตัดหญ้าเสร็จ สวยม้าย?', 'ทิ้งขยะลงถังด้วยนะหู', 'ระวังเศษหญ้ากระเด็นนะ'] },
  { id: 'janitor2', type: 'janitor', name: 'นักการภารโรง 2', title: 'นักการภารโรง', walk: 1.05, look: M({ shirt: '#17171a', shirtStyle: 'long', pants: '#141416', trimmer: true, height: 1.7, emb: '#17171a', skin: SKIN.brown }),
    say: ['หญ้าโตไวจัง หน้าฝนนี่', 'เครื่องนี้หนักเอาเรื่องอยู่', 'เดี๋ยวไปตัดข้างสนามต่อ'] },
  { id: 'nakob', type: 'driver', name: 'น้ากบรถตู้', title: 'คนขับรถตู้', post: [51.4, -67.2, Math.PI], look: M({ shirt: '#c8202a', shirtStyle: 'tee', emb: '#c8202a', emblem: 'bull', pants: '#131316', slim: 0.8, belt: null, shoes: '#e8e8e8', skin: SKIN.brown }),
    say: ['ขึ้นรถตู้กับน้าม้าย?', 'มอไซคันแดงนั่น น้าแต่งเองกับมือ', 'คาดเข็มขัดก่อนนะหู'] }
];

// Two of the subject teachers are people from the same list.
export const CAST_TEACHERS = {
  t5: { name: 'ครูปอ', title: 'ครูพลศึกษา', female: false, look: M({ ...SPORT, shirt: '#2f9e57', height: 1.7, ...PLUMP }),
    say: ['เป่านกหวีดเมื่อไหร่ เริ่มวิ่งได้เลย', 'ออกกำลังกายวันละนิด แข็งแรงแน่นอน', 'ชุดพละใส่ให้เรียบร้อยนะ'] },
  t6: { name: 'ครูแบงค์', title: 'ห้องคอมพิวเตอร์', female: false, look: M({ shirt: '#4f6d8f', shirtStyle: 'polo', pants: '#26282d', ...PLUMP, glasses: false }),
    say: ['เซฟงานบ่อย ๆ นะ ไฟดับขึ้นมาจะร้อง', 'ครูอยู่ห้องคอมทั้งวันแหละ', 'ลองปิดแล้วเปิดใหม่ดูหรือยัง?'] }
};

// The clown of the sports field: a costumed bear, nobody in particular.
export const MASCOT = { id: 'mascot', type: 'mascot', name: 'น้องหมีมาสคอต', title: 'มาสคอตกีฬาสี', look: M({ shirt: '#a8713c', shirtStyle: 'tee', emb: '#a8713c', pants: '#a8713c', shoes: '#8a5a2e', glove: '#8a5a2e', mascot: '#a8713c', catSuit: '#e9c79a', longSleeve: true, hairStyle: 'none', belt: null, height: 1.72, ...STOUT }),
  say: ['ลื่นจังหู!', 'โอ๊ย... ไม่เจ็บ ๆ ชุดมันนุ่ม', 'ขออีกรอบ!'] };
