// Shared game context. Every system registers itself here so modules can
// talk to each other without long constructor argument lists.
export const G = {
  scene: null,
  camera: null,
  renderer: null,
  physics: null,
  input: null,
  audio: null,
  world: null,      // campus data: nav graph, rooms, interactables, map shapes
  sky: null,
  player: null,
  npcs: null,
  vehicles: null,
  clock: null,
  conduct: null,
  missions: null,
  state: null,      // persistent save state
  hud: null,
  ui: null,
  time: 0,          // real seconds since game start
  paused: false,
  running: false,
  touch: false,
  quality: 'medium',
  see: { far: 170, step: 45, one: 3, limbs: 90 }, // people: seen from so many metres, moved only every third picture beyond `step`, their limbs as far as that (the Roblox version sets it)
  events: new Map(),
  on(name, fn) {
    if (!this.events.has(name)) this.events.set(name, new Set());
    this.events.get(name).add(fn);
    return () => this.events.get(name).delete(fn);
  },
  emit(name, ...args) {
    const s = this.events.get(name);
    if (s) for (const fn of [...s]) fn(...args);
  }
};
