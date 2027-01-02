// Persistent save state (localStorage).
let KEY = 'sbmc_save_v1', online = false;
// the online game has a save of its own (user)
export function useSave(on) { online = on; KEY = on ? 'sbmc_online_v1' : 'sbmc_save_v1'; memSave = null; }
const SET_KEY = 'sbmc_settings_v1';

export const DEFAULT_SETTINGS = {
  sensitivity: 1, invertY: false, fullscreen: true, fov: 75, quality: 'auto', volume: 0.8, music: 0.5, sfx: 0.9, timeScale: 0.25,
  alwaysDay: true, headBob: true, showHelp: true, touchLayout: 'default', v: 2
};

export function newState(look = {}) {
  return {
    version: 1,
    created: Date.now(),
    name: look.name || 'นักเรียนใหม่',
    cls: look.cls || '4/1', // chosen at the start; หมอแปลก's stone gives another (sorcerer.js)
    look: Object.assign({ outfit: 'white', skin: 'tan', hair: 'spiky', sex: 'm' }, look),
    money: 120,
    day: 0,
    minute: 435,
    conduct: 100,
    health: 100,
    grades: { attended: 0, quizRight: 0, quizTotal: 0 },
    stats: { distance: 0, sprint: 0, bikeDist: 0, shoves: 0, busted: 0, fainted: 0, foodEaten: 0, litter: 0, goals: 0, hoops: 0, volleys: 0, playSeconds: 0 },
    missions: { done: [], best: {} },
    inventory: {},
    outfitsOwned: ['white', 'pe'],
    inkOwned: [],      // tattoos paid for at เมฆแทททู, 'zone:design' (rings.js); the ones worn are in look.ink
    collectibles: [],
    ig: [],            // pupils in the player's ไอจี (friends.js)
    igMore: 0,         // places for friends bought in the app, over the ten everybody has
    igFav: [],         // of those, the ones kept at the top of the list
    weapons: online ? ['stick', 'sling'] : [], arm: 'fist', ammo: online ? 10 : 0, shells: 0, slugs: 0, // bought from พีคุง and ไข่ด้วง (weapons.js)
    cars: {},          // the player's own vehicles and how อิฐ has changed them (garage.js)
    canMend: false,    // has learned from อิฐ how vehicles are repaired (repair.js)
    darkPsy: false,    // has taken น้องแว่น's course (talk.js)
    boutDay: -1,       // the day the last boxing prize was paid (bout.js)
    fine: { day: -1, n: 0 }, // how often the teachers have caught the player that day (conduct.js)
    raidDay: -1,       // the day the plum gang was last told on (raid.js)
    helped: -1,        // the day the small one of ม.1/2 was last helped (bully.js)
    order: null,       // food paid for that ป้าจิ๊บ has not brought yet (delivery.js)
    fitness: 0, // training runs with ไข่โอ้ต: faster and longer sprints
    tutorialDone: false,
    pos: null
  };
}

export function loadSettings() {
  try {
    const s = JSON.parse(localStorage.getItem(SET_KEY) || '{}');
    if (!(s.v >= 2)) { delete s.timeScale; delete s.alwaysDay; s.v = 2; } // (new to begin with (user): always day, a minute every four seconds; once for those who have played before)
    return Object.assign({}, DEFAULT_SETTINGS, s);
  } catch (_) { return { ...DEFAULT_SETTINGS }; }
}
export function saveSettings(s) {
  try { localStorage.setItem(SET_KEY, JSON.stringify(s)); } catch (_) {}
}
// in-memory copy for browsers/frames where localStorage is unavailable
let memSave = null;
function readSave() {
  try { const v = localStorage.getItem(KEY); if (v) return v; } catch (_) {}
  return memSave;
}
export function hasSave() { return !!readSave(); }
export function loadGame() {
  try {
    const s = JSON.parse(readSave());
    if (!s || s.version !== 1) return null;
    // clothes that are gone from older saves: one uniform for every year, the green activity shirt is a house shirt
    if (s.look) s.look.outfit = { lavender: 'pe', whiteShorts: 'white', activity: 'houseGreen' }[s.look.outfit] || s.look.outfit;
    if (s.outfitsOwned) s.outfitsOwned = [...new Set(s.outfitsOwned.map((o) => (o === 'activity' ? 'house' : o)))].filter((o) => o !== 'lavender' && o !== 'whiteShorts');
    if (s.pos && s.pos[0] > 290 && s.pos[0] < 346 && s.pos[2] > -272 && s.pos[2] < -214) s.pos = null; // (the house stood there once: start anew at the gate)
    const base = newState(s.look);
    return Object.assign(base, s, { stats: Object.assign(base.stats, s.stats || {}), missions: Object.assign(base.missions, s.missions || {}) });
  } catch (_) { return null; }
}
export function saveGame(state) {
  const json = JSON.stringify(state);
  memSave = json;
  try { localStorage.setItem(KEY, json); return true; } catch (_) { return true; }
}
export function deleteSave() { memSave = null; try { localStorage.removeItem(KEY); } catch (_) {} }
