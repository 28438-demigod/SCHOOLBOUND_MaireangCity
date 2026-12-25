// The athletes' medal posters. Each is a canvas with a frame and a caption; the
// picture in it is the game's own figure of that athlete, photographed once with
// the game's renderer when everybody has been made (no real person's likeness).
import * as THREE from 'three';
import { FONT, texFromCanvas } from './textures.js';
import { Humanoid } from '../entities/humanoid.js';

const W = 384, H = 544, PIC = { x: 22, y: 78, w: 340, h: 356 };
const BACK = ['#1338a8', '#0f7a4a', '#8a1c2a', '#5b2a86', '#b0560f', '#0d6a80'];
const made = [];

export function posterTexture(o) {
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const x = c.getContext('2d'), back = BACK[made.length % BACK.length];
  const tex = texFromCanvas(c, { repeat: false }), p = { o, x, back, tex };
  made.push(p);
  draw(p);
  return tex;
}

function draw({ o, x, back }, shot) {
  x.fillStyle = '#fbf8ee'; x.fillRect(0, 0, W, H);
  x.fillStyle = '#d8262e'; x.fillRect(0, 0, W, 66);
  x.fillStyle = '#ffd21f'; x.fillRect(0, 66, W, 5);
  x.textAlign = 'center';
  x.fillStyle = '#fff'; x.font = `bold 34px ${FONT}`; x.fillText('นักกีฬาเหรียญรางวัล', W / 2, 46);
  const g = x.createRadialGradient(W / 2, 220, 30, W / 2, 256, 260);
  g.addColorStop(0, '#fff3c4'); g.addColorStop(0.35, back); g.addColorStop(1, '#0a0f24');
  x.fillStyle = g; x.fillRect(PIC.x, PIC.y, PIC.w, PIC.h);
  if (shot) x.drawImage(shot, PIC.x, PIC.y, PIC.w, PIC.h);
  // the medal itself, large, in the corner of the picture
  const mx = 312, my = 372;
  x.fillStyle = '#1f5fbf'; x.beginPath(); x.moveTo(mx - 26, my - 74); x.lineTo(mx - 6, my - 74); x.lineTo(mx + 10, my - 20); x.lineTo(mx - 6, my - 20); x.fill();
  x.fillStyle = '#d8262e'; x.beginPath(); x.moveTo(mx + 26, my - 74); x.lineTo(mx + 6, my - 74); x.lineTo(mx - 10, my - 20); x.lineTo(mx + 6, my - 20); x.fill();
  x.fillStyle = '#b8860b'; x.beginPath(); x.arc(mx, my + 8, 36, 0, 7); x.fill();
  x.fillStyle = '#ffd84a'; x.beginPath(); x.arc(mx, my + 8, 31, 0, 7); x.fill();
  x.fillStyle = '#8a5a00'; x.font = `bold 25px ${FONT}`; x.fillText('ม.ป.', mx, my + 17);
  x.fillStyle = '#14172b'; x.font = `bold ${o.name.length > 9 ? 42 : 48}px ${FONT}`; x.fillText(o.name, W / 2, 486);
  x.fillStyle = '#5a5f78'; x.font = `22px ${FONT}`; x.fillText(o.sub || 'กรีฑา · โรงเรียนไม้เรียงประชาสรรค์', W / 2, 522);
}

// Photograph each figure into its poster. The renderer's own canvas is used for a
// moment (before the game is shown), so colours come out as they do in the game.
export function paintPosters(renderer) {
  if (!made.length) return;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(20, PIC.w / PIC.h, 0.1, 20);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8a7a66, 2.1));
  const sun = new THREE.DirectionalLight(0xfff2dc, 2.6); sun.position.set(-2, 3, 4); scene.add(sun);
  const size = renderer.getSize(new THREE.Vector2()), dpr = renderer.getPixelRatio(), shadows = renderer.shadowMap.enabled;
  const clear = renderer.getClearColor(new THREE.Color()), alpha = renderer.getClearAlpha(), tone = renderer.toneMapping;
  renderer.shadowMap.enabled = false;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.setPixelRatio(1);
  renderer.setSize(PIC.w, PIC.h, false);
  const shot = document.createElement('canvas'); shot.width = PIC.w; shot.height = PIC.h;
  const sx = shot.getContext('2d', { willReadFrequently: true });
  for (const p of made) {
    const m = new Humanoid(p.o.look, false), h = p.o.look.height;
    m.set('cheer', true);
    for (let i = 0; i < 30; i++) m.update(0.05, 0);
    m.mesh.rotation.y = 0.18;
    scene.add(m.mesh);
    cam.position.set(0, h * 0.82, 3.6); cam.lookAt(0, h * 0.8, 0);
    renderer.setClearColor(0x00ff00, 1); // cut out against a colour nobody wears
    renderer.render(scene, cam);
    sx.clearRect(0, 0, PIC.w, PIC.h);
    sx.drawImage(renderer.domElement, 0, 0);
    const im = sx.getImageData(0, 0, PIC.w, PIC.h), d = im.data;
    for (let i = 0; i < d.length; i += 4) {
      const over = d[i + 1] - Math.max(d[i], d[i + 2]);
      if (over > 150) d[i + 3] = 0;
      else if (over > 40) { d[i + 3] = 255 * (1 - (over - 40) / 110); d[i + 1] = Math.max(d[i], d[i + 2]); }
    }
    sx.putImageData(im, 0, 0);
    draw(p, shot);
    p.tex.needsUpdate = true;
    scene.remove(m.mesh); m.dispose();
  }
  renderer.setClearColor(clear, alpha);
  renderer.toneMapping = tone;
  renderer.shadowMap.enabled = shadows;
  renderer.setPixelRatio(dpr);
  renderer.setSize(size.x, size.y, false);
}
