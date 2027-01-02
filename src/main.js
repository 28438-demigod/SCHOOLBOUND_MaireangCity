// SCHOOLBOUND: MAIREANG CITY — entry point. Builds the world, runs the title
// screen, the character creator and the main game loop.
import * as THREE from 'three';
import { G } from './core/game.js';
import { Physics } from './core/physics.js';
import { Input } from './core/input.js';
import { Audio } from './core/audio.js';
import { isTouch, clamp, lerp, damp, dampAngle } from './core/util.js';
import { setAniso } from './world/textures.js';
import { setMaterialTier } from './world/builder.js';
import { Render } from './core/render.js';
import { buildCampus, roadZAt } from './world/campus.js';
import { paintPosters } from './world/posters.js';
import { Sky } from './world/sky.js';
import { wind } from './world/trees.js';
import { Player } from './entities/player.js';
import { NPCs } from './entities/npc.js';
import { Vehicles } from './entities/vehicle.js';
import { Dogs } from './entities/dogs.js';
import { Clock, myClass } from './game/clock.js';
import { Online } from './game/online.js';
import { Conduct } from './game/conduct.js';
import { Missions } from './game/missions.js';
import { Talk } from './game/talk.js';
import { Arms } from './game/weapons.js';
import { Friends } from './game/friends.js';
import { Bout } from './game/bout.js';
import { Force } from './game/force.js';
import { Drops } from './game/drops.js';
import { Activities } from './game/activities.js';
import { Delivery } from './game/delivery.js';
import { Farm } from './game/farm.js';
import { Joyride } from './game/joyride.js';
import { Sports } from './game/sports.js';
import { Interactions } from './game/interact.js';
import { useSave, newState, loadGame, hasSave, loadSettings, deleteSave, saveGame } from './game/state.js';
import { HUD } from './ui/hud.js';
import { UI } from './ui/menus.js';
import { Touch } from './ui/touch.js';
import { Wheel } from './ui/wheel.js';
import { showLoading, showTitle, showCreator } from './ui/screens.js';

const view = document.getElementById('view');
const uiRoot = document.getElementById('ui');
const nextFrame = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));

function detectQuality() {
  if (!G.touch) return 'high';
  const mem = navigator.deviceMemory || 4, cores = navigator.hardwareConcurrency || 4;
  return mem <= 3 || cores <= 4 ? 'low' : 'medium';
}

function applyQuality() {
  const q = G.settings.quality === 'auto' ? detectQuality() : G.settings.quality;
  G.quality = q;
  const dpr = window.devicePixelRatio || 1;
  G.renderer.setPixelRatio(q === 'high' ? Math.min(dpr, 2) : q === 'medium' ? Math.min(dpr, 1.5) : Math.min(dpr, 1));
  const shadows = q !== 'low';
  G.best = { ratio: G.renderer.getPixelRatio(), shadows };
  G.renderer.shadowMap.enabled = shadows;
  G.sky.setShadows(shadows, q === 'high' ? 4096 : 2048);
  G.sky.sun.shadow.radius = q === 'high' ? 3 : 1.5;
  G.camera.far = q === 'low' ? 700 : 1500;
  G.render.setQuality(q);
  G.camera.updateProjectionMatrix();
  // material refresh so shadow uniforms recompile
  G.scene.traverse((o) => { if (o.material) { const m = Array.isArray(o.material) ? o.material : [o.material]; m.forEach((mm) => { mm.needsUpdate = true; }); } });
  resize();
}

G.applySettings = () => {
  const s = G.settings;
  G.input.sensitivity = s.sensitivity;
  G.input.invertY = s.invertY;
  G.camera.fov = s.fov; G.camera.updateProjectionMatrix();
  G.audio.setVolumes({ master: s.volume, music: s.music, sfx: s.sfx });
  if (G.clock) { G.clock.scale = s.timeScale; G.clock.always = !!s.alwaysDay || !!G.clock.net; }
  if (G.sky) { G.sky.net = G.clock ? G.clock.net : null; G.sky.setAlwaysDay(!!s.alwaysDay || !!G.sky.net); }
  if (G.quality !== (s.quality === 'auto' ? detectQuality() : s.quality)) applyQuality();
};

function resize() {
  const w = innerWidth, h = innerHeight;
  G.renderer.setSize(w, h, false);
  G.camera.aspect = w / h;
  G.camera.updateProjectionMatrix();
  if (G.render) G.render.setSize();
}

async function boot() {
  G.touch = isTouch();
  document.body.classList.toggle('touch', G.touch);
  G.settings = loadSettings();
  const loading = showLoading(uiRoot);
  await nextFrame();

  // canvas signs are drawn with the web fonts, so give them a moment to arrive
  try {
    await Promise.race([
      Promise.all(['800 20px Kanit', '400 20px Kanit', '700 20px Sarabun'].map((f) => document.fonts.load(f, 'กขค ABC'))),
      new Promise((r) => setTimeout(r, 2500))
    ]);
  } catch (_) {}
  // materials are created once, so their tier follows the quality chosen at start
  const q0 = G.settings.quality === 'auto' ? detectQuality() : G.settings.quality;
  G.materialTier = q0;
  setMaterialTier(q0);
  const renderer = new THREE.WebGLRenderer({ antialias: q0 === 'low' && !G.touch, powerPreference: 'high-performance' });
  renderer.shadowMap.type = THREE.PCFShadowMap;
  view.appendChild(renderer.domElement);
  G.renderer = renderer;
  setAniso(Math.min(8, renderer.capabilities.getMaxAnisotropy()));
  const scene = G.scene = new THREE.Scene();
  const camera = G.camera = new THREE.PerspectiveCamera(G.settings.fov, innerWidth / innerHeight, 0.05, 1500);
  scene.add(camera);
  G.physics = new Physics(8);
  G.input = new Input(renderer.domElement);
  G.audio = new Audio();
  G.interact = new Interactions();
  G.state = newState();
  G.clock = new Clock({ minute: 990, day: 0 });
  G.ui = new UI(uiRoot);
  loading.set(0.08, 'กำลังสร้างโรงเรียนไม้เรียงประชาสรรค์...');
  await nextFrame();

  buildCampus(scene);
  loading.set(0.5, 'กำลังปลูกต้นยางพารา...');
  await nextFrame();
  G.render = new Render(renderer, scene, camera);
  G.sky = new Sky(scene, renderer, q0);
  G.sky.initLamps();
  G.sky.buildCover();
  G.player = new Player(scene, G.state.look);
  G.player.spawn(66.5, 0, 82, Math.PI);
  loading.set(0.62, 'นักเรียนกำลังเดินทางมาโรงเรียน...');
  await nextFrame();
  G.npcs = new NPCs(scene);
  G.npcs.spawnAll();
  paintPosters(renderer);
  G.vehicles = new Vehicles(scene);
  G.vehicles.spawnAll();
  G.dogs = new Dogs(scene);
  G.dogs.spawnAll(G.world.spots.dogs);
  G.conduct = new Conduct();
  G.missions = new Missions(scene);
  G.missions.init();
  G.sports = new Sports(scene);
  G.activities = new Activities(scene);
  G.hud = new HUD(uiRoot);
  G.talk = new Talk(uiRoot);
  G.arms = new Arms(scene);
  G.force = new Force(scene);
  G.drops = new Drops(scene);
  G.friends = new Friends();
  G.delivery = new Delivery();
  G.farm = new Farm(scene);
  G.joyride = new Joyride();
  G.bout = new Bout(uiRoot);
  G.wheel = new Wheel(uiRoot);
  G.hud.setVisible(false);
  loading.set(0.8, 'กำลังเตรียมกราฟิก...');
  await nextFrame();
  applyQuality();
  G.applySettings();
  addEventListener('resize', resize);
  addEventListener('orientationchange', () => setTimeout(resize, 300));
  try { renderer.compile(scene, camera); } catch (_) {}
  loading.set(1);
  await nextFrame();
  loading.done();

  G.on('bell', () => {
    const p = G.player.pos;
    const inside = G.conduct.inCampus(p.x, p.z);
    G.audio.bell(inside ? 1 : 0.35);
  });
  G.on('phase', (ph) => {
    if (!G.running) return;
    const subj = G.clock.subject(ph.period);
    if (ph.id === 'assembly') G.hud.notify('🔔 07:45 เข้าแถวเคารพธงชาติที่ลานหน้าเสาธง');
    else if (ph.id === 'lunch') G.hud.notify('🔔 พักกลางวัน — ไปกินข้าวที่โรงอาหารกัน! 🍛');
    else if (ph.id === 'after') G.hud.notify('🔔 เลิกเรียนแล้ว! เล่นกีฬา ทำภารกิจ หรือกลับบ้านที่ประตูโรงเรียน');
    else if (ph.period && subj) G.hud.notify(`🔔 ${ph.name}: ${subj}`);
    else if (G.clock.free(ph.period)) G.hud.notify(`🔔 ${ph.name}: ว่าง — ${myClass() === '4/1' ? 'เพื่อน ม.4/1 นั่งอยู่ใต้อาคารขาว' : 'ไม่มีเรียน พักได้ตามสบาย'}`);
  });

  renderer.domElement.addEventListener('click', () => {
    G.audio.init();
    if (G.running && !G.ui.modal && !G.touch) G.input.requestLock();
  });
  document.addEventListener('pointerlockchange', () => {
    if (!document.pointerLockElement && G.running && !G.ui.modal && !G.touch && G.mode === 'play') setTimeout(() => { if (!G.ui.modal && !document.pointerLockElement) G.ui.openPause(); }, 50);
  });
  document.addEventListener('visibilitychange', () => {
    G.audio.sleep(document.hidden); // no sound from a page nobody is looking at
    if (document.hidden && G.running && !G.ui.modal) G.ui.openPause();
    autoQ = { t: 0, frames: 0, slow: 0 }; // (the first moments after coming back say nothing about how fast this device is)
    if (!document.hidden && lost) giveUp();
  });
  // Screen off for a while: many phones take the graphics away from the page and give them back later.
  // three.js puts its pictures back; what had been painted there is made again here (Sky.renew).
  let lost = false, wait = 0;
  const giveUp = () => { clearTimeout(wait); wait = setTimeout(() => { if (lost && !document.hidden) offerReload(); }, 4000); };
  renderer.domElement.addEventListener('webglcontextlost', () => { lost = true; if (!document.hidden) giveUp(); });
  renderer.domElement.addEventListener('webglcontextrestored', () => {
    lost = false; clearTimeout(wait);
    const ratio = renderer.getPixelRatio(), shadows = renderer.shadowMap.enabled, note = document.getElementById('reload'); if (note) note.remove();
    G.sky.renew(); applyQuality();
    if (ratio < renderer.getPixelRatio()) { renderer.setPixelRatio(ratio); resize(); } // (as it had been turned down)
    if (!shadows && renderer.shadowMap.enabled) { renderer.shadowMap.enabled = false; G.sky.setShadows(false); }
    autoQ = { t: 0, frames: 0, slow: 0 };
  });
  document.addEventListener('pointerdown', () => { if (G.audio.ctx) G.audio.init(); }, { capture: true, passive: true }); // (some phones resume sound only after a touch)
  addEventListener('pagehide', () => G.audio.sleep(true));
  addEventListener('pageshow', () => G.audio.sleep(document.hidden));
  // Phones drop out of fullscreen when the player switches apps (the game
  // pauses then). Going back in (เล่นต่อ, or any tap while playing) asks for
  // fullscreen again; the canvas is re-measured once the browser settles.
  G.enterFullscreen = requestFullscreenLandscape;
  const refit = () => { resize(); setTimeout(resize, 150); setTimeout(resize, 500); };
  document.addEventListener('fullscreenchange', refit);
  document.addEventListener('webkitfullscreenchange', refit);
  if (window.visualViewport) visualViewport.addEventListener('resize', () => setTimeout(resize, 50));
  const tapBack = () => { if (G.touch && document.activeElement?.tagName !== 'INPUT' && ((G.running && G.mode === 'play') || G.mode === 'creator') && !isFullscreen() && G.settings.fullscreen !== false) requestFullscreenLandscape(); };
  document.addEventListener('touchend', tapBack, { capture: true, passive: true });
  document.addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') tapBack(); }, { capture: true, passive: true });

  title();
  requestAnimationFrame(loop);
}

// ------------------------------------------------------------- flows ---
function title(chosen = false) {
  G.mode = 'title';
  G.clock.minute = 1000; G.clock.frozen = true;
  G.npcs.placeAll();
  // Roblox: first of all alone, or with others? Each has a save of its own (user)
  if (G.net && !chosen) { showTitle(uiRoot, { onMode: (on) => { useSave(on); G.net.mode = on; title(true); } }); return; }
  showTitle(uiRoot, {
    onBack: G.net ? () => title() : null, online: !!(G.net && G.net.mode),
    hasSave: hasSave() && !!loadGame(),
    onNew: () => creator(),
    onContinue: () => startGame(loadGame(), false)
  });
}

function creator() {
  G.mode = 'creator';
  if (G.touch && G.settings.fullscreen !== false) requestFullscreenLandscape(); // called from the menu tap
  G.creatorSpin = true; G.creatorClose = 0; G.creatorHead = false;
  G.player.spawn(-8, 0, -18, Math.PI / 2); // on the plaza, the morning sun on the face
  G.player.mode = 'tp';
  G.clock.minute = 540;
  G.npcs.placeAll();
  showCreator(uiRoot, (look) => {
    deleteSave();
    const st = newState(look);
    st.minute = 428; st.day = 0;
    startGame(st, true);
  });
}

function startGame(state, isNew) {
  G.audio.init();
  G.audio.startAmbient();
  G.state = state;
  G.delivery.begin(); G.joyride.begin();
  G.clock.minute = state.minute; G.clock.day = state.day; G.clock.frozen = false;
  if (G.net && G.net.mode) { G.clock.follow(() => G.net.time()); G.applySettings(); } // (the same hour for everybody, and the same weather)
  G.clock.last = G.clock.phase();
  G.clock.scale = G.settings.timeScale;
  const p = G.player;
  p.setLook(state.look);
  p.mode = 'tp'; // (user: from behind; 👁 or V for one's own eyes)
  p.forceShowHead = false;
  p.health = state.health ?? 100;
  if (!isNew && state.pos) p.spawn(state.pos[0], state.pos[1], state.pos[2], state.pos[3]);
  else p.spawn(66.5, 0, 87, Math.PI);
  if (G.clock.over) G.clock.toMorning(); // (always day, and saved in the evening)
  G.conduct.lineChecked = G.clock.day;
  G.activities.init();
  G.npcs.placeAll();
  G.hud.setVisible(true);
  G.hud.lastMoney = null;
  if (G.touch) showTouch();
  G.camera.fov = G.settings.fov; G.camera.clearViewOffset(); G.camera.updateProjectionMatrix();
  G.mode = 'play';
  G.running = true;
  if (!G.touch) G.input.requestLock();
  else requestFullscreenLandscape();
  if (G.net && G.net.mode) { G.online = new Online(G.net); G.online.begin(); }
  if (isNew) {
    saveGame(G.state);
    // free to go anywhere from the first step; the story waits beside the guard
    G.hud.banner('ยินดีต้อนรับสู่ ม.ป.', `วัน${G.clock.dayName} ${G.clock.hhmm} · ไปไหนก็ได้ตามใจ`, { time: 4 });
    G.hud.subtitle('', '🏃 วงแดงบนแผนที่ = ซ้อมวิ่งกับไข่โอ้ต 6/1 · ★ ข้างลุงยาม = เนื้อเรื่องวันแรก (ไม่ทำก็ได้)', 9);
  } else {
    G.hud.banner(`วัน${G.clock.dayName} ${G.clock.hhmm}`, `ยินดีต้อนรับกลับ ${G.state.name}`, { time: 3 });
  }
}

function showTouch() { if (!G.touchUI) { G.touchUI = new Touch(uiRoot); uiRoot.insertBefore(G.touchUI.root, G.ui.layer); } }
// a finger after all, on what was taken for a computer (the Roblox version asks for it: roblox/lib/input.luau)
export function useTouch() {
  if (G.touch) return;
  G.touch = true; document.body.classList.add('touch'); G.input.releaseLock();
  if (G.running) showTouch();
}

function isFullscreen() { return !!(document.fullscreenElement || document.webkitFullscreenElement); }
function requestFullscreenLandscape() {
  const el = document.documentElement;
  if (isFullscreen()) { try { screen.orientation.lock('landscape').catch(() => {}); } catch (_) {} return; }
  try {
    const p = el.requestFullscreen ? el.requestFullscreen({ navigationUI: 'hide' }) : el.webkitRequestFullscreen && el.webkitRequestFullscreen();
    if (p && p.then) p.then(() => { try { screen.orientation.lock('landscape').catch(() => {}); } catch (_) {} }).catch(() => {});
  } catch (_) {}
}

// -------------------------------------------------------------- loop ---
let last = performance.now();
let orbitA = 0;
let autoQ = { t: 0, frames: 0, slow: 0 };
const rise = { calm: 0, wait: 12, since: 99 };
function useShadows(on) {
  G.renderer.shadowMap.enabled = on; G.sky.setShadows(on, G.quality === 'high' ? 4096 : 2048);
  G.scene.traverse((o) => { if (o.material && o.material.needsUpdate !== undefined) o.material.needsUpdate = true; });
}

// hide small signs/posters far from the camera (they are unreadable anyway)
const detail = { list: null, t: 0 };
function cullDetail(dt, cam) {
  detail.rebuild = (detail.rebuild || 0) - dt;
  if (!detail.list || detail.rebuild <= 0) {
    detail.list = [];
    detail.rebuild = 3;
    for (const o of G.scene.children) if (o.isMesh && o.userData.detail) detail.list.push(o);
  }
  detail.t -= dt;
  if (detail.t > 0) return;
  detail.t = 0.25;
  const far = G.cutCam ? 140 : 70;
  for (const m of detail.list) {
    if (m.matrixAutoUpdate) { m.visible = cam.position.distanceTo(m.position) < far * 0.8; continue; }
    if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere();
    const bs = m.geometry.boundingSphere;
    m.visible = cam.position.distanceTo(bs.center) - bs.radius < far;
  }
}
const tmpV = new THREE.Vector3();

let due = 0; // when the next picture is
function loop(now) {
  requestAnimationFrame(loop);
  // sixty pictures a second are enough: a phone with a faster screen would only get hot, and slow for it
  if (now < due - 2) return;
  due = Math.max(due + 1000 / 60, now - 1000 / 60);
  const real = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;
  G.input.update(real);
  G.wheel.update(real);
  G.ui.update(real);
  const dt = real * G.wheel.speed; // slow while a weapon is being chosen
  G.time += dt;
  wind.value = G.time;
  const cam = G.camera;

  if (G.mode === 'title') {
    orbitA += dt * 0.04;
    cam.position.set(14 + Math.cos(orbitA) * 105, 38 + Math.sin(orbitA * 0.7) * 8, 18 + Math.sin(orbitA) * 105);
    cam.lookAt(8, 2, 12);
    G.dtGame = dt; G.audio.still(true);
    G.npcs.update(dt);
    G.vehicles.update(dt);
    G.dogs.update(dt);
    G.sky.update(dt, G.clock.minute, cam.position);
    G.render.render(dt, G.time);
    return;
  }
  if (G.mode === 'creator') {
    const p = G.player;
    // choosing skin, hair or glasses: up to the head, which turns a little from side to side
    const near = G.creatorClose = damp(G.creatorClose, G.creatorHead ? 1 : 0, 6, dt);
    if (G.creatorSpin && G.creatorHead) p.heading = dampAngle(p.heading, Math.PI / 2 + Math.sin(G.time * 0.9) * 0.55, 5, dt);
    else if (G.creatorSpin) p.heading += dt * 0.5;
    p.model.update(dt, 0);
    p.model.mesh.position.copy(p.pos);
    p.model.mesh.rotation.y = p.heading;
    p.model.bones.head.scale.setScalar(1);
    // the whole figure, at the ground's real height, in the middle of the part the form leaves free
    const pv = document.querySelector('.creator-preview'), r = pv && pv.getBoundingClientRect();
    cam.fov = 28;
    cam.position.set(p.pos.x + lerp(4.3, 1.5, near), p.pos.y + lerp(1.0, 1.55, near), p.pos.z);
    cam.lookAt(p.pos.x, p.pos.y + lerp(0.9, 1.52, near), p.pos.z);
    cam.setViewOffset(innerWidth, innerHeight, r ? innerWidth / 2 - (r.left + r.width / 2) : 0, 0, innerWidth, innerHeight);
    G.sky.update(dt, G.clock.minute, cam.position);
    G.render.render(dt, G.time);
    return;
  }

  const paused = G.paused && !G.online; // (the others do not wait)
  G.dtGame = paused ? 0 : dt;
  G.audio.still(paused);
  if (!paused) {
    G.clock.update(dt);
    G.player.update(dt);
    G.vehicles.update(dt);
    G.loose.update(dt);
    G.dogs.update(dt);
    G.npcs.update(dt);
    G.force.update(dt);
    G.delivery.update(dt);
    G.farm.update(dt);
    G.joyride.update(dt);
    G.arms.update(dt);
    if (G.online) G.online.update(dt);
    G.drops.update(dt);
    G.bout.update(dt);
    G.friends.update();
    G.sports.update(dt);
    G.conduct.update(dt);
    G.interact.update(dt);
    G.talk.update(dt);
    G.missions.update(dt);
    G.activities.update(dt);
    G.state.stats.playSeconds += dt;
    const p = G.player.pos;
    // the voices round about, and those in the canteen (12 x 30 m)
    let crowd = 0, eating = 0;
    const hall = G.world.rooms.get('canteen').center, off = Math.hypot(Math.max(0, Math.abs(p.x - hall[0]) - 6), Math.max(0, Math.abs(p.z - hall[2]) - 15));
    for (const n of G.npcs.list) {
      if (!n.present || Math.abs(n.pos.x - p.x) > 45 || Math.abs(n.pos.z - p.z) > 45) continue;
      if (Math.abs(n.pos.x - p.x) < 25 && Math.abs(n.pos.z - p.z) < 25) crowd++;
      if (off < 24 && Math.abs(n.pos.x - hall[0]) < 6 && Math.abs(n.pos.z - hall[2]) < 15) eating++;
    }
    const M = G.clock.minute, lesson = (M > 500 && M < 710) || (M > 770 && M < 920); // (in class they are quieter)
    G.audio.updateAmbient(dt, { day: G.sky.dayFactor, rain: G.sky.rain, crowd: Math.min(1, crowd / 25) * (lesson ? 0.45 : 1), cafe: Math.min(1, eating / 14) * Math.max(0, 1 - off / 24) ** 2, indoor: G.sky.covered(p.x, p.y + 1.9, p.z) ? 1 : 0, minute: M });
  }
  G.player.updateCamera(dt, cam);
  { const d = cam.getWorldDirection(tmpV), p = G.cutCam ? cam.position : G.player.pos; G.audio.hear(p.x, p.y + (G.cutCam ? 0 : 1.5), p.z, Math.atan2(d.x, d.z)); }
  cullDetail(dt, cam);
  if (G.hills) { const h = G.hills.position, c = cam.position; h.x = Math.max(0, c.x - 480) + Math.min(0, c.x + 200); h.z = Math.min(0, c.z + 300) + Math.max(0, c.z - 300); } // (the hills on the horizon are never reached)
  G.sky.update(paused ? 0 : dt, G.clock.minute, cam.position);
  G.hud.update(dt);
  if (G.touchUI) { G.touchUI.update(); G.touchUI.setVisible(!G.ui.modal || G.ui.modal === 'phone'); }
  G.render.render(dt, G.time);

  // automatic quality: a coarser picture when the frame rate stays low, and the sharp one again (one step at a
  // time) once it has run smoothly for a while. Too soon: next time it waits twice as long
  if (G.settings.quality === 'auto' && !paused) {
    autoQ.t += real; autoQ.frames++;
    if (autoQ.t > 4) {
      const fps = autoQ.frames / autoQ.t, ratio = G.renderer.getPixelRatio();
      rise.calm = fps > 45 ? rise.calm + autoQ.t : 0; rise.since += autoQ.t;
      if (fps < 28 && ratio > 0.75) {
        if (rise.since < 16) rise.wait = Math.min(240, rise.wait * 2);
        rise.since = 99;
        G.renderer.setPixelRatio(Math.max(0.75, ratio - 0.25));
        resize();
        if (fps < 22 && G.renderer.shadowMap.enabled) useShadows(false);
      } else if (rise.calm > rise.wait && (ratio < G.best.ratio || G.best.shadows !== G.renderer.shadowMap.enabled)) {
        rise.calm = rise.since = 0;
        if (ratio < G.best.ratio) { G.renderer.setPixelRatio(Math.min(G.best.ratio, ratio + 0.25)); resize(); } else useShadows(true);
      }
      autoQ.t = 0; autoQ.frames = 0;
    }
  }
}

// the graphics did not come back: what has been played is kept, and a tap loads the page again
function offerReload() {
  if (document.getElementById('reload')) return;
  if (G.mode === 'play' && G.state) saveGame(captureSave());
  const d = document.createElement('div'); d.id = 'reload';
  d.style.cssText = 'position:fixed;inset:0;background:rgba(6,12,32,.92);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;text-align:center;font:18px sans-serif;z-index:999;padding:20px';
  const p = document.createElement('div'); p.textContent = 'มือถือปิดภาพของเกมไปตอนจอดับ บันทึกเกมไว้ให้แล้ว';
  const b = document.createElement('button'); b.textContent = 'โหลดใหม่ แล้วเล่นต่อ'; b.style.cssText = 'font:700 20px sans-serif;padding:12px 26px;border:0;border-radius:10px;background:#ffd21f;color:#10131c';
  b.addEventListener('click', () => location.reload());
  d.append(p, b); document.body.appendChild(d);
}

function bootFailed(e) {
  console.error(e);
  const d = document.createElement('div');
  d.style.cssText = 'position:fixed;inset:0;background:#0b1d4a;color:#fff;padding:30px;font:16px sans-serif;z-index:999';
  const h = document.createElement('h2'); h.textContent = 'เกิดข้อผิดพลาดในการโหลดเกม';
  const pre = document.createElement('pre'); pre.style.whiteSpace = 'pre-wrap'; pre.textContent = String(e && e.stack || e);
  const p = document.createElement('p'); p.textContent = 'ลองรีเฟรชหน้า หรือใช้ Chrome/Edge/Safari รุ่นใหม่';
  d.append(h, pre, p);
  document.body.appendChild(d);
}

// Keep progress when the hosting page hot-reloads to a new version:
// the current game is snapshotted and offered again as "Continue".
function captureSave() {
  const p = G.player;
  if (!p.vehicle && p.onGround && !G.missions.active) G.state.pos = [p.pos.x, p.pos.y, p.pos.z, p.yaw];
  G.state.minute = G.clock.minute; G.state.day = G.clock.day; G.state.health = p.health;
  return JSON.parse(JSON.stringify(G.state));
}
const hot = window.claude && window.claude.hot;
const start = (d) => {
  if (d && d.save) saveGame(d.save);
  boot().catch(bootFailed);
};
if (hot && hot.ready) hot.ready(start); else start((hot && hot.data) || {});
if (hot && hot.snapshot) hot.snapshot(() => (G.mode === 'play' && G.state ? { save: captureSave() } : {}));

// expose for debugging in the console
window.G = G;
