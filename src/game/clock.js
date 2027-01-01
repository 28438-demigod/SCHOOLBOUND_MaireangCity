// Game clock + school timetable. 1 real second = `scale` game minutes.
import { G } from '../core/game.js';
import { fmtTime } from '../core/util.js';

export const DAYS = ['จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์', 'เสาร์', 'อาทิตย์'];
export const DAY_COLORS = ['#ffd21f', '#ff7eb6', '#3cba54', '#ff8c1a', '#4aa3ff', '#9b59b6', '#e74c3c'];

// The bell timetable. Times in minutes after midnight.
export const SCHEDULE = [
  { id: 'night', name: 'กลางคืน', start: 0, end: 360 },
  { id: 'dawn', name: 'เช้ามืด', start: 360, end: 420 },
  { id: 'morning', name: 'ก่อนเข้าแถว', start: 420, end: 465 },
  { id: 'assembly', name: 'เข้าแถวเคารพธงชาติ', start: 465, end: 500 },
  { id: 'homeroom', name: 'โฮมรูม', start: 500, end: 500 },
  { id: 'p1', name: 'คาบ 1', start: 500, end: 550, period: 1 },
  { id: 'p2', name: 'คาบ 2', start: 550, end: 600, period: 2 },
  { id: 'break', name: 'พัก 10 นาที', start: 600, end: 610 },
  { id: 'p3', name: 'คาบ 3', start: 610, end: 660, period: 3 },
  { id: 'p4', name: 'คาบ 4', start: 660, end: 710, period: 4 },
  { id: 'lunch', name: 'พักกลางวัน', start: 710, end: 770 },
  { id: 'p5', name: 'คาบ 5', start: 770, end: 820, period: 5 },
  { id: 'p6', name: 'คาบ 6', start: 820, end: 870, period: 6 },
  { id: 'p7', name: 'คาบ 7', start: 870, end: 920, period: 7 },
  { id: 'after', name: 'หลังเลิกเรียน', start: 920, end: 1050 },
  { id: 'evening', name: 'ตอนเย็น', start: 1050, end: 1200 },
  { id: 'late', name: 'กลางคืน', start: 1200, end: 1440 }
].filter((p) => p.end > p.start);

// Timetable for ม.4/1 (the class the player starts in). Index [dow][period-1]. null: nothing on, two a day
// (user: the class goes to its lessons, and sits under the white building when it is free).
export const TIMETABLE = [
  ['คณิตศาสตร์', 'ภาษาไทย', 'เคมี', null, 'สังคมศึกษา', 'พลศึกษา', null],
  ['ภาษาอังกฤษ', null, 'ประวัติศาสตร์', 'ชีววิทยา', 'คอมพิวเตอร์', null, 'แนะแนว'],
  ['เคมี', 'ฟิสิกส์', 'ภาษาไทย', null, 'การงานอาชีพ', null, 'ลูกเสือ/รด.'],
  ['ภาษาไทย', null, 'คณิตศาสตร์', 'สุขศึกษา', 'ดนตรี', null, 'กิจกรรม 3R'],
  ['คณิตศาสตร์', null, 'ภาษาอังกฤษ', 'ศิลปะ', null, 'พลศึกษา', 'พัฒนาผู้เรียน']
];
// Where each subject is taught (room id); default = the class's own room
export const SUBJECT_ROOM = {
  'เคมี': 'lab', 'ชีววิทยา': 'biolab', 'ฟิสิกส์': 'physics', 'ภาษาอังกฤษ': 'eng1', 'คอมพิวเตอร์': 'computer', 'ดนตรี': 'music', 'พลศึกษา': 'field', 'ลูกเสือ/รด.': 'field',
  'การงานอาชีพ': 'home-ec', 'กิจกรรม 3R': 'recycle', 'คณิตศาสตร์': 'math3', 'ภาษาไทย': 'thai1', 'สังคมศึกษา': 'social2', 'ประวัติศาสตร์': 'social2', 'ศิลปะ': 'art', 'สุขศึกษา': 'health'
};

// หมอแปลก's stone puts the player into any of these nine (user; sorcerer.js). Each has the week above in an
// order of its own (from which day on, how many periods later), so chosen that it never needs the room or the
// teacher ม.4/1 has at that time. `line`: whose lessons and line-up it shares (npc.js CLASSES: there are two
// a year, and the third room goes with the class its pupils go with).
const UPPER = {
  '4/1': { line: 6 }, '4/2': { line: 7, day: 2, turn: 0 }, '4/3': { line: 7, day: 3, turn: 0 },
  '5/1': { line: 8, day: 1, turn: 2 }, '5/2': { line: 9, day: 2, turn: 4 }, '5/3': { line: 8, day: 3, turn: 4 },
  '6/1': { line: 10, day: 4, turn: 1 }, '6/2': { line: 11, day: 1, turn: 4 }, '6/3': { line: 11, day: 4, turn: 5 }
};
export const UPPER_ROOMS = Object.keys(UPPER);
// where they have what ม.4/1 has with its own teachers, by the year
const YEAR_ROOM = {
  4: { 'คณิตศาสตร์': 'math1', 'ภาษาไทย': 'thai2', 'ภาษาอังกฤษ': 'eng4' }, 5: { 'คณิตศาสตร์': 'math2', 'ภาษาไทย': 'thai3', 'ภาษาอังกฤษ': 'eng3' }, 6: { 'คณิตศาสตร์': 'math1', 'ภาษาไทย': 'thai3', 'ภาษาอังกฤษ': 'eng4' }
};
export const myClass = () => (G.state && UPPER[G.state.cls] ? G.state.cls : '4/1');
export const myLine = () => UPPER[myClass()].line;
export function subjectOf(cls, dow, period) { const u = UPPER[cls]; return TIMETABLE[(dow + (u.day || 0)) % 5][(period - 1 + (u.turn || 0)) % 7]; }
export function roomOf(cls, subj) { return !subj ? null : cls === '4/1' ? SUBJECT_ROOM[subj] || 'm41' : YEAR_ROOM[+cls[0]][subj] || SUBJECT_ROOM[subj] || 'library'; }

// The setting "always day" (user: so that there are always pupils in the school): only the
// hours at school are played, 07:30 to 16:40, and then the next school day begins
// (activities.js nextMorning). Nights and weekends are passed over.
export const SCHOOL_DAY = [450, 1000];

// Several players (user: the same hour for everybody): the hour goes by the clock all of Roblox's servers share, so nobody has to
// be told. Only the hours at school, as with "always day" above, and only school days: a day takes 36 minutes and 40 seconds.
const PACE = 0.25, SINCE = 1798761600;
export function shared(t) {
  const s = Math.max(0, t - SINCE), long = (SCHOOL_DAY[1] - SCHOOL_DAY[0]) / PACE, k = Math.floor(s / long);
  return [Math.floor(k / 5) * 7 + k % 5, SCHOOL_DAY[0] + (s - k * long) * PACE];
}

export class Clock {
  constructor(state) {
    this.net = null; // (several players: what gives the seconds)
    this.always = false;
    this.minute = state.minute ?? 435;
    this.day = state.day ?? 0;
    this.scale = 0.5; // game minutes per real second
    this.frozen = false;
    this.last = this.phase();
    this.lastMinute = Math.floor(this.minute);
  }
  get dow() { return this.day % 7; }
  get weekend() { return this.dow >= 5; }
  get dayName() { return DAYS[this.dow]; }
  get hhmm() { return fmtTime(this.minute); }

  phase(min = this.minute) {
    const m = ((min % 1440) + 1440) % 1440;
    if (this.weekend && m >= 420 && m < 1050) return { id: 'weekend', name: 'วันหยุด', start: 420, end: 1050 };
    return SCHEDULE.find((p) => m >= p.start && m < p.end) || SCHEDULE[0];
  }
  isSchoolTime() { const p = this.phase(); return !!p.period || p.id === 'assembly' || p.id === 'homeroom'; }
  inClass() { return !!this.phase().period; }
  subject(period = this.phase().period, cls = myClass()) {
    if (!period || this.weekend) return null;
    return subjectOf(cls, this.dow, period);
  }
  // a period of today with nothing on for the player's class
  free(period = this.phase().period) { return !!period && !this.weekend && !this.subject(period); }
  subjectRoom(period = this.phase().period, cls = myClass()) {
    return roomOf(cls, this.subject(period, cls));
  }

  // always day: outside the hours that are played; the clock stands until the new day begins
  get over() { return this.always && (this.weekend || this.minute < SCHOOL_DAY[0] || this.minute >= SCHOOL_DAY[1]); }
  // on to the next morning at school
  toMorning() {
    if (this.net) return;
    const before = this.minute, day0 = this.day;
    if (this.minute >= SCHOOL_DAY[0]) this.day++;
    while (this.weekend) this.day++;
    this.minute = SCHOOL_DAY[0];
    this.last = this.phase();
    this.lastMinute = this.minute;
    G.emit('timeSkip', before, this.minute);
    if (this.day !== day0) G.emit('newDay', this.day);
  }

  // jump forward to a minute (same or next day)
  skipTo(min, nextDay = false) {
    if (this.net) return; // (nobody sleeps the others' day away)
    const before = this.minute, day0 = this.day;
    if (nextDay || min <= this.minute) { this.day++; }
    this.minute = min;
    this.last = this.phase();
    this.lastMinute = Math.floor(min);
    G.emit('timeSkip', before, min);
    if (this.day !== day0) G.emit('newDay', this.day);
  }
  advance(minutes) {
    if (this.net) return;
    let m = this.minute + minutes;
    const day0 = this.day;
    while (m >= 1440) { m -= 1440; this.day++; }
    this.minute = m;
    this.last = this.phase();
    this.lastMinute = Math.floor(m);
    G.emit('timeSkip');
    if (this.day !== day0) G.emit('newDay', this.day);
  }

  follow(net) { this.net = net; this.always = true; [this.day, this.minute] = shared(net()); this.last = this.phase(); this.lastMinute = Math.floor(this.minute); }
  update(dt) {
    if (this.frozen) return;
    if (this.net) {
      const [day, min] = shared(this.net()), was = this.day, gone = min - this.minute; this.day = day; this.minute = min;
      if (day !== was || gone > 15 || gone < -15) { // (the next morning; or the device was asleep)
        this.last = this.phase(); this.lastMinute = Math.floor(min); G.emit('timeSkip');
        if (day !== was) G.emit('newDay', day);
        return;
      }
    } else {
      if (this.over) return;
      this.minute += dt * this.scale;
      if (this.minute >= 1440) { this.minute -= 1440; this.day++; G.emit('newDay', this.day); }
    }
    const mi = Math.floor(this.minute);
    if (mi !== this.lastMinute) { this.lastMinute = mi; G.emit('minute', mi); }
    const p = this.phase();
    if (p.id !== this.last.id) {
      const prev = this.last;
      this.last = p;
      G.emit('phase', p, prev);
      if (!this.weekend && ['assembly', 'p1', 'p2', 'break', 'p3', 'p4', 'lunch', 'p5', 'p6', 'p7', 'after'].includes(p.id)) G.emit('bell', p);
    }
  }
}
