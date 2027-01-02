// Vehicles: motorbikes (มอไซค์), bicycles and pickups (กระบะ). Arcade driving for the player,
// simple lane-following traffic on the road (drive on the left); how they sit on the ground
// and tumble after a crash is in chassis.js.
import * as THREE from 'three';
import { litMat } from '../world/builder.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { G } from '../core/game.js';
import { clamp, damp, dampAngle, lerp, rng, angleDiff } from '../core/util.js';
import { roadAt, roadLength, roadNearest, roadZAt, BOUNDS } from '../world/campus.js';
import { Humanoid } from './humanoid.js';
import { villagerLook } from './looks.js';
import { buildModel, buildOwn, bx, letter, sink, vmatF } from './models.js';
import { Wrecks } from './wreck.js';
import { calm, follow, loosen, tumble, right, pose, place, tilt, settle } from './chassis.js';
import { look, inside, apart } from './lane.js';
import { leap, seatOf, toss } from './roll.js';
import { Hauls } from './haul.js';

// feet height that puts a rider of height H on the seat
const rideY = (spec, H) => spec.seatY + 0.06 - 0.52 * H;

// (user) what is not tuned: cars go up to 100 km/h, motorbikes to 80; how soon they get there is each one's own (accel)
const CAR = 100 / 3.6, BIKE = 80 / 3.6;
const OPEN = { x0: BOUNDS.x0 - 60, x1: BOUNDS.x1 + 90, z0: BOUNDS.z0 - 60, z1: BOUNDS.z1 + 60 }; // (how far one gets round the school; the road to ทานพอ: way.js)
export const SPECS = {
  bike: { name: 'เวฟ 110i', max: BIKE, accel: 6.5, brake: 14, rev: 2.5, wheelbase: 1.25, steer: 0.6, r: 0.38, len: 0.65, seatY: 0.72, eye: 0.9, camDist: 3.6, wheelR: 0.3, engine: 'bike', voice: 'bike', lean: true },
  bicycle: { name: 'จักรยาน', max: 8.5, accel: 3.2, brake: 9, rev: 1.2, wheelbase: 1.05, steer: 0.7, r: 0.32, len: 0.55, seatY: 0.85, eye: 0.82, camDist: 3.2, wheelR: 0.34, engine: null, lean: true },
  pickup: { name: 'รถกระบะ', max: CAR, accel: 5.5, brake: 12, rev: 4, wheelbase: 3.0, steer: 0.55, r: 0.95, len: 1.55, seatY: 0.75, eye: 0.62, camDist: 6.5, wheelR: 0.38, engine: 'car', voice: 'diesel', lean: false, car: true, tinted: true },
  van: { name: 'รถตู้', max: CAR, accel: 4.8, brake: 12, rev: 4, wheelbase: 3.1, steer: 0.55, r: 1.0, len: 1.75, seatY: 1.05, eye: 0.62, camDist: 7.4, wheelR: 0.36, engine: 'car', voice: 'van', lean: false, car: true },
  // tuned ones (user) are a class of their own: they pull hard nearly up to their highest speed, and get there (`tuned`, Vehicles.control)
  redbike: { name: 'มอไซค์แต่งน้ากบ', tuned: true, max: 32, accel: 9.6, brake: 17, rev: 2.5, wheelbase: 1.25, steer: 0.6, r: 0.38, len: 0.65, seatY: 0.66, eye: 0.9, camDist: 3.6, wheelR: 0.3, engine: 'bike', voice: 'tuned', lean: true },
  // ครูบอล's: low, wide and loud, 150 km/h (user). Its film is so dark that nobody is seen inside
  tuner: { name: 'รถแต่งครูบอล', tuned: true, max: 41.7, accel: 11.5, brake: 20, rev: 5, wheelbase: 2.56, steer: 0.55, r: 0.88, len: 1.3, seatY: 0.42, eye: 0.68, camDist: 6, wheelR: 0.32, engine: 'car', voice: 'racer', lean: false, car: true, tinted: true },
  // two pupils' motorbikes (user), ทรงเชง: slim, thin wheels, the seat cut flat, let down a little
  chengA: { name: 'มอไซค์แต่งของตูน 6/3', tuned: true, max: 33.4, accel: 10, brake: 17, rev: 2.5, wheelbase: 1.25, steer: 0.6, r: 0.36, len: 0.65, seatY: 0.66, eye: 0.9, camDist: 3.6, wheelR: 0.3, engine: 'bike', voice: 'tuned', lean: true },
  chengB: { name: 'มอไซค์แต่งของดรีม 6/3', tuned: true, max: 33.4, accel: 10, brake: 17, rev: 2.5, wheelbase: 1.25, steer: 0.6, r: 0.36, len: 0.65, seatY: 0.66, eye: 0.9, camDist: 3.6, wheelR: 0.3, engine: 'bike', voice: 'tuned', lean: true },
  // เอ็มออนิว's (user): a yellow show pickup let right down, with its name on it, 200 km/h
  onew: { name: 'กระบะซิ่งออนิว', tuned: true, max: 55.6, accel: 12.5, brake: 24, rev: 5, wheelbase: 3.1, steer: 0.55, r: 0.93, len: 1.55, seatY: 0.6, eye: 0.62, camDist: 6.5, wheelR: 0.35, engine: 'car', voice: 'boost', lean: false, car: true, tinted: true },
  // ป้าจิ๊บ's (user): a round automatic with a flat floor and chrome trim, green, on which she brings the food (game/delivery.js)
  filano: { name: 'แกรนด์ฟิลาโน่ของป้าจิ๊บ', max: BIKE, accel: 6, brake: 13, rev: 2.5, wheelbase: 1.26, steer: 0.62, r: 0.38, len: 0.62, seatY: 0.77, eye: 0.9, camDist: 3.6, wheelR: 0.24, engine: 'bike', voice: 'filano', lean: true },
  // กีกี้'s (user): a rounder one, yellow, on which they ride about the school (game/joyride.js)
  giorno: { name: 'จีออโน่ของกีกี้ 5/3', max: BIKE, accel: 6.4, brake: 13, rev: 2.5, wheelbase: 1.24, steer: 0.62, r: 0.38, len: 0.62, seatY: 0.77, eye: 0.9, camDist: 3.6, wheelR: 0.24, engine: 'bike', voice: 'giorno', lean: true },
  // ไข่โอ้ต's (user): an old green two-stroke, 100 km/h and not one more, hidden behind the white house over the road. smoky: where its white smoke comes out (wreck.js exhaust)
  crystal: { name: 'คริสตัลเขียวของไข่โอ้ต 6/1', tuned: true, max: 27.8, accel: 8, brake: 13, rev: 2.5, wheelbase: 1.25, steer: 0.62, r: 0.36, len: 0.65, seatY: 0.7, eye: 0.9, camDist: 3.6, wheelR: 0.3, engine: 'bike', voice: 'crystal', smoky: [-0.16, 0.44, -0.92], lean: true },
  // what the staff drive to school (user). Glass that cannot be seen through: nobody is drawn inside
  civic: { name: 'ฮอนด้า ซีวิค', max: CAR, accel: 7.6, brake: 15, rev: 4.5, wheelbase: 2.7, steer: 0.57, r: 0.88, len: 1.42, seatY: 0.4, eye: 0.7, camDist: 6.2, wheelR: 0.32, engine: 'car', voice: 'honda', lean: false, car: true, tinted: true },
  camry: { name: 'โตโยต้า แคมรี่', max: CAR, accel: 7.2, brake: 15, rev: 4.5, wheelbase: 2.8, steer: 0.55, r: 0.9, len: 1.52, seatY: 0.42, eye: 0.72, camDist: 6.4, wheelR: 0.33, engine: 'car', voice: 'car', lean: false, car: true, tinted: true },
  vios: { name: 'โตโยต้า วีออส', max: CAR, accel: 6.2, brake: 14, rev: 4.5, wheelbase: 2.56, steer: 0.57, r: 0.86, len: 1.34, seatY: 0.42, eye: 0.72, camDist: 6, wheelR: 0.3, engine: 'car', voice: 'car', lean: false, car: true, tinted: true },
  corolla: { name: 'โตโยต้ารุ่นเก่า', max: CAR, accel: 4.6, brake: 10, rev: 4, wheelbase: 2.4, steer: 0.55, r: 0.8, len: 1.3, seatY: 0.4, eye: 0.7, camDist: 5.8, wheelR: 0.285, engine: 'car', voice: 'old', lean: false, car: true, tinted: true },
  tiger: { name: 'กระบะไทเกอร์', max: CAR, accel: 5.2, brake: 11.5, rev: 4, wheelbase: 3.0, steer: 0.55, r: 0.88, len: 1.56, seatY: 0.72, eye: 0.62, camDist: 6.5, wheelR: 0.35, engine: 'car', voice: 'hammer', lean: false, car: true, tinted: true },
  palm: { name: 'กระบะสวนปาล์ม', max: CAR, accel: 3.9, brake: 9.5, rev: 3.5, wheelbase: 3.04, steer: 0.55, r: 0.89, len: 1.6, seatY: 0.72, eye: 0.62, camDist: 6.8, wheelR: 0.36, engine: 'car', voice: 'farm', lean: false, car: true, tinted: true },
  kapo: { name: 'รถกระป๊อ', max: CAR, accel: 3.6, brake: 9, rev: 3, wheelbase: 2.02, steer: 0.66, r: 0.7, len: 1.02, seatY: 0.62, eye: 0.72, camDist: 5.8, wheelR: 0.26, engine: 'car', voice: 'kapo', lean: false, car: true, tinted: true },
  // what the player can buy on the telephone (user: names, speeds, seats and prices; game/garage.js). own: made of parts that อิฐ changes
  wave125: { name: 'เวฟ 125i', own: true, max: 90 / 3.6, accel: 7.4, brake: 15, rev: 2.5, wheelbase: 1.25, steer: 0.6, r: 0.38, len: 0.65, seatY: 0.72, eye: 0.9, camDist: 3.6, wheelR: 0.3, engine: 'bike', voice: 'bike', lean: true },
  yaris: { name: 'โตโยต้า ยาริส', own: true, max: CAR, accel: 6.6, brake: 14.5, rev: 4.5, wheelbase: 2.54, steer: 0.58, r: 0.85, len: 1.15, seatY: 0.44, eye: 0.72, camDist: 5.8, wheelR: 0.33, engine: 'car', voice: 'car', lean: false, car: true, tinted: true },
  fourdoor: { name: 'กระบะสี่ประตู', own: true, max: CAR, accel: 6, brake: 12.5, rev: 4, wheelbase: 3.1, steer: 0.55, r: 0.95, len: 1.55, seatY: 0.75, eye: 0.62, camDist: 6.5, wheelR: 0.38, engine: 'car', voice: 'diesel', lean: false, car: true, tinted: true },
  harley: { name: 'ฮาร์เล่ย์', own: true, tuned: true, max: 140 / 3.6, accel: 9.4, brake: 16, rev: 2.5, wheelbase: 1.56, steer: 0.52, r: 0.42, len: 0.8, seatY: 0.72, eye: 0.9, camDist: 4, wheelR: 0.31, engine: 'bike', voice: 'harley', lean: true },
  civicx: { name: 'ฮอนด้า ซีวิค', own: true, tuned: true, max: 120 / 3.6, accel: 8.2, brake: 16, rev: 4.5, wheelbase: 2.7, steer: 0.57, r: 0.88, len: 1.42, seatY: 0.4, eye: 0.7, camDist: 6.2, wheelR: 0.33, engine: 'car', voice: 'honda', lean: false, car: true, tinted: true },
  fortuner: { name: 'ฟอร์จูนเนอร์', own: true, tuned: true, max: 110 / 3.6, accel: 6.6, brake: 13, rev: 4, wheelbase: 2.8, steer: 0.55, r: 0.95, len: 1.45, seatY: 0.78, eye: 0.66, camDist: 6.8, wheelR: 0.38, engine: 'car', voice: 'diesel', lean: false, car: true, tinted: true },
  porsche: { name: 'Porsche 911', own: true, tuned: true, max: 200 / 3.6, accel: 13, brake: 24, rev: 5, wheelbase: 2.44, steer: 0.55, r: 0.9, len: 1.36, seatY: 0.34, eye: 0.68, camDist: 6, wheelR: 0.33, engine: 'car', voice: 'boxer', lean: false, car: true, tinted: true },
  // what the police and the army come in (game/force.js)
  police: { name: 'รถตำรวจ', max: CAR, accel: 7, brake: 14, rev: 5, wheelbase: 3.0, steer: 0.6, r: 0.95, len: 1.55, seatY: 0.75, eye: 0.62, camDist: 6.5, wheelR: 0.38, engine: 'car', voice: 'diesel', lean: false, car: true },
  jeep: { name: 'รถทหาร', max: CAR, accel: 6.5, brake: 13, rev: 5, wheelbase: 2.7, steer: 0.6, r: 0.98, len: 1.35, seatY: 0.85, eye: 0.62, camDist: 6.5, wheelR: 0.44, engine: 'car', voice: 'hammer', lean: false, car: true },
  army: { name: 'รถบรรทุกทหาร', max: CAR, accel: 4.4, brake: 11, rev: 4, wheelbase: 3.7, steer: 0.6, r: 1.1, len: 2.2, seatY: 1.35, eye: 0.7, camDist: 9, wheelR: 0.5, engine: 'car', voice: 'lorry', lean: false, car: true }
};

// The seat, and where one stands to get in or on (x: left of the vehicle, z: ahead).
// Thai cars have the wheel on the right. view: the driver's eye in first person (above the ground, ahead), in front of the windscreen.
for (const [k, o] of Object.entries({
  bike: { seat: [0, -0.15], stand: [0.62, -0.05], mountT: 0.8 }, redbike: { seat: [0, -0.15], stand: [0.62, -0.05], mountT: 0.8 }, bicycle: { seat: [0, -0.15], stand: [0.55, -0.05], mountT: 0.75 },
  crystal: { seat: [0, -0.15], stand: [0.62, -0.05], mountT: 0.8 },
  pickup: { seat: [-0.4, 0.4], view: [1.6, 1.2], stand: [1.42, 0.45], mountT: 1.15, door: { x: 0.935, y: 0.46, z: 1.27, h: 1.22, w: 1.1 } },
  onew: { seat: [-0.4, 0.4], view: [1.43, 1.2], stand: [1.42, 0.45], mountT: 1.1, door: { x: 0.94, y: 0.29, z: 1.27, h: 1.22, w: 1.06 } },
  tiger: { seat: [-0.38, 0.35], view: [1.52, 1.1], stand: [1.38, 0.4], mountT: 1.15, door: { x: 0.885, y: 0.46, z: 1.18, h: 1.16, w: 1.02 } },
  palm: { seat: [-0.38, 0.45], view: [1.53, 1.12], stand: [1.38, 0.5], mountT: 1.15, door: { x: 0.895, y: 0.46, z: 1.2, h: 1.16, w: 0.94 } },
  civic: { seat: [-0.39, 0.05], view: [1.24, 0.9], stand: [1.4, 0.2], mountT: 1.1, door: { x: 0.905, y: 0.24, z: 1.0, h: 1.06, w: 1.08 } },
  camry: { seat: [-0.4, 0.05], view: [1.28, 0.86], stand: [1.4, 0.2], mountT: 1.1, door: { x: 0.92, y: 0.24, z: 0.95, h: 1.1, w: 1.1 } },
  vios: { seat: [-0.38, 0.05], view: [1.28, 0.86], stand: [1.36, 0.2], mountT: 1.1, door: { x: 0.865, y: 0.24, z: 0.93, h: 1.1, w: 1.02 } },
  corolla: { seat: [-0.36, 0.0], view: [1.2, 0.78], stand: [1.3, 0.1], mountT: 1.1, door: { x: 0.81, y: 0.24, z: 0.75, h: 1.04, w: 1.02 } },
  kapo: { seat: [-0.32, 0.82], view: [1.5, 1.42], stand: [1.2, 0.85], mountT: 1.0, door: { x: 0.705, y: 0.4, z: 1.24, h: 1.26, w: 0.7 } },
  wave125: { seat: [0, -0.15], stand: [0.62, -0.05], mountT: 0.8 }, harley: { seat: [0, -0.28], stand: [0.68, -0.15], mountT: 0.9 },
  yaris: { seat: [-0.38, 0.05], view: [1.3, 0.86], stand: [1.36, 0.2], mountT: 1.1, door: { x: 0.86, y: 0.24, z: 0.93, h: 1.12, w: 1.02 } },
  fourdoor: { seat: [-0.4, 0.4], view: [1.6, 1.2], stand: [1.42, 0.45], mountT: 1.15, door: { x: 0.935, y: 0.46, z: 1.27, h: 1.22, w: 1.1 } },
  civicx: { seat: [-0.39, 0.05], view: [1.24, 0.9], stand: [1.4, 0.2], mountT: 1.1, door: { x: 0.905, y: 0.24, z: 1.0, h: 1.06, w: 1.08 } },
  fortuner: { seat: [-0.4, 0.3], view: [1.62, 1.04], stand: [1.42, 0.35], mountT: 1.15, door: { x: 0.935, y: 0.42, z: 1.12, h: 1.28, w: 1.06 } },
  porsche: { seat: [-0.38, 0.05], view: [1.14, 0.74], stand: [1.38, 0.15], mountT: 1.1, door: { x: 0.935, y: 0.22, z: 0.86, h: 0.98, w: 1.16 } },
  police: { seat: [-0.4, 0.45], view: [1.72, 1.6], stand: [1.4, 0.35], mountT: 1.15, door: { x: 0.9, y: 0.5, z: 1.2, h: 1.12, w: 1.05 } },
  jeep: { seat: [-0.42, 0.2], view: [1.85, 0.8], stand: [1.45, 0.1], mountT: 1.15, door: { x: 0.93, y: 0.62, z: 0.95, h: 1.1, w: 0.98 } },
  army: { seat: [-0.45, 2.1], view: [2.6, 2.95], stand: [1.6, 2.0], mountT: 1.3, door: { x: 1.07, y: 0.95, z: 2.65, h: 1.35, w: 1.0 } },
  tuner: { seat: [-0.38, 0.05], view: [1.42, 0.5], stand: [1.36, 0.1], mountT: 1.15, door: { x: 0.87, y: 0.26, z: 0.72, h: 0.96, w: 1.12 } },
  chengA: { seat: [0, -0.15], stand: [0.62, -0.05], mountT: 0.8 }, chengB: { seat: [0, -0.15], stand: [0.62, -0.05], mountT: 0.8 }, filano: { seat: [0, -0.15], stand: [0.64, -0.05], mountT: 0.8 }, giorno: { seat: [0, -0.15], stand: [0.64, -0.05], mountT: 0.8 },
  van: { seat: [-0.4, 1.35], view: [1.98, 2.25], stand: [1.42, 1.2], mountT: 1.15, door: { x: 0.94, y: 0.42, z: 1.85, h: 1.55, w: 1.05 } }
})) Object.assign(SPECS[k], o);
// kg, with somebody on it (collisions: Vehicles.hit)
for (const [k, mass] of Object.entries({ bicycle: 85, bike: 190, redbike: 190, pickup: 1700, onew: 1600, van: 2000, tuner: 1200, chengA: 180, chengB: 180, filano: 165, giorno: 160, police: 1900, jeep: 1900, army: 5200, crystal: 170, civic: 1290, camry: 1520, vios: 1100, corolla: 920, tiger: 1550, palm: 2300, kapo: 720, wave125: 185, yaris: 1080, fourdoor: 1850, harley: 390, civicx: 1300, fortuner: 2050, porsche: 1450 })) SPECS[k].mass = mass;
// How it answers to the wheel (user: that depends on the vehicle): the sideways pull its tyres hold (m/s²; the more, the tighter
// it still turns when it goes fast: Vehicles.lock), and how quickly the wheels follow
for (const [k, [grip, quick]] of Object.entries({
  bicycle: [9, 10], bike: [15, 10], crystal: [14, 10], filano: [14, 10], giorno: [14.5, 11], redbike: [19, 13], chengA: [19.5, 13], chengB: [19.5, 13],
  tuner: [24, 14], onew: [23, 13], civic: [16.5, 11], camry: [15.5, 10], vios: [14, 10], corolla: [11.5, 8], kapo: [8.5, 9], pickup: [13, 9], tiger: [12, 8.5], wave125: [15.5, 10], yaris: [14.5, 10.5], fourdoor: [13, 9], harley: [15, 9.5], civicx: [17.5, 11.5], fortuner: [12.5, 8.5], porsche: [26, 14], palm: [9.5, 7], van: [10, 8], police: [16, 11], jeep: [11.5, 9], army: [7.5, 6]
})) Object.assign(SPECS[k], { grip, quick });
// how it stands on the ground (chassis.js): half the track, half the wheelbase, half its width, half its length, its height, its centre of mass, the roof's ends
for (const [k, [track, axle, half, nose, top, com, roof]] of Object.entries({
  bike: [0, 0.63, 0.33, 0.93, 1.05, 0.5], redbike: [0, 0.63, 0.32, 0.93, 1.1, 0.5], chengA: [0, 0.63, 0.31, 0.95, 1.1, 0.5], chengB: [0, 0.63, 0.31, 0.95, 1.1, 0.5], filano: [0, 0.63, 0.32, 0.92, 1.1, 0.48], giorno: [0, 0.63, 0.33, 0.92, 1.1, 0.48], bicycle: [0, 0.54, 0.28, 0.87, 1.0, 0.5],
  crystal: [0, 0.63, 0.32, 0.95, 1.08, 0.5], pickup: [0.83, 1.55, 0.95, 2.5, 1.79, 0.66, [-0.64, 0.72]], onew: [0.85, 1.55, 0.96, 2.52, 1.6, 0.5, [-0.28, 0.72]], tiger: [0.78, 1.5, 0.9, 2.46, 1.71, 0.64, [-0.28, 0.68]], palm: [0.79, 1.52, 0.91, 2.5, 1.75, 0.72, [-2.3, 0.72]],
  civic: [0.8, 1.35, 0.92, 2.31, 1.42, 0.5, [-0.98, 0.3]], camry: [0.83, 1.4, 0.93, 2.42, 1.46, 0.52, [-0.86, 0.3]], vios: [0.775, 1.28, 0.87, 2.2, 1.47, 0.52, [-0.82, 0.3]], corolla: [0.715, 1.2, 0.82, 2.12, 1.37, 0.5, [-0.86, 0.36]], kapo: [0.625, 1.01, 0.73, 1.75, 1.78, 0.6, [0.5, 1.05]],
  wave125: [0, 0.63, 0.33, 0.93, 1.05, 0.5], harley: [0, 0.78, 0.36, 1.12, 1.1, 0.46], yaris: [0.77, 1.27, 0.87, 1.98, 1.49, 0.53, [-1.2, 0.32]], fourdoor: [0.83, 1.55, 0.95, 2.5, 1.8, 0.66, [-0.64, 0.72]],
  civicx: [0.8, 1.35, 0.92, 2.31, 1.42, 0.5, [-0.98, 0.3]], fortuner: [0.83, 1.4, 0.95, 2.4, 1.87, 0.72, [-1.7, 0.6]], porsche: [0.83, 1.22, 0.95, 2.26, 1.3, 0.44, [-0.5, 0.22]],
  police: [0.82, 1.55, 0.95, 2.5, 1.77, 0.66, [-2.2, 1.4]], van: [0.84, 1.6, 0.98, 2.58, 2.15, 0.8, [-2.4, 1.7]],
  tuner: [0.79, 1.28, 0.95, 2.18, 1.35, 0.48, [-0.9, 0.5]], jeep: [0.84, 1.36, 0.95, 2.15, 2.0, 0.78, [-1.9, 0.5]], army: [0.92, 2.1, 1.1, 3.4, 2.9, 1.1, [-3.2, 2.7]]
})) Object.assign(SPECS[k], { track, axle, half, nose, top, com, roof });
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const JACK = 1.05; // seconds it takes to pull somebody off their motorbike, or out of their car

// Where a body is while getting on (u from 0, standing beside, to 1, seated), in
// the vehicle's frame. side: 1 from its left, -1 from its right.
function mountAt(spec, H, u, side) {
  const ry = rideY(spec, H), [sx, sz] = spec.seat, [tx, tz] = spec.stand;
  if (spec.car) {
    const k = ss(0.3, 0.74, u);
    return { x: lerp(side * tx, sx, k), y: lerp(0, ry, ss(0.34, 0.8, u)), z: lerp(tz, sz, k), h: lerp(-side * Math.PI / 2, 0, ss(0.36, 0.86, u)), door: ss(0, 0.26, u) * (1 - ss(0.8, 1, u)) };
  }
  const k = ss(0.3, 0.8, u);
  return { x: lerp(side * tx, sx, k), y: lerp(0, ry, ss(0.4, 0.88, u)) + 0.09 * Math.sin(Math.PI * ss(0.25, 0.85, u)), z: lerp(tz, sz, k), h: -side * 0.45 * (1 - ss(0, 0.42, u)), door: 0 };
}

// what อิฐ has in his tins, and the stickers (game/garage.js sells them; the order is kept in the players' saves)
export const COATS = [['#eef0f1', 'ขาว'], ['#17181b', 'ดำ'], ['#c3c8ce', 'เงิน'], ['#6f757d', 'เทา'], ['#c8202a', 'แดง'], ['#1d3fa8', 'น้ำเงิน'], ['#4fa8e8', 'ฟ้า'], ['#f4c21b', 'เหลือง'], ['#f07a18', 'ส้ม'], ['#1f9a4c', 'เขียว'], ['#8a3cc8', 'ม่วง'], ['#f07ab4', 'ชมพู']];
export const INKS = [['#f4f4f0', 'ขาว'], ['#17181b', 'ดำ'], ['#d8202a', 'แดง'], ['#f5c21b', 'เหลือง'], ['#2f6fe0', 'น้ำเงิน'], ['#2fbf5f', 'เขียว'], ['#f07a18', 'ส้ม'], ['#f05aa8', 'ชมพู']];

// what a knock costs: `hard` metres a second against something that does not give, in per cent off a small car (45 km/h: about half of it)
const crushed = (hard) => (hard > 2.5 ? Math.pow(hard - 2.5, 1.3) * 2.3 : 0);

export class Vehicle {
  constructor(kind, color, x, z, heading, opts = {}) {
    this.kind = kind; this.color = color;
    this.spec = SPECS[kind]; this.name = opts.name || this.spec.name;
    this.fallen = 0; // lying on its side
    this.cond = 100; this.broken = this.dented = false; // (wreck.js)
    const m = this.spec.own ? buildOwn(kind) : buildModel(kind, color, opts.trim);
    this.group = m.group; this.group.rotation.order = 'YXZ'; this.wheels = m.wheels; this.front = m.front; this.body = m.body; this.full = m.full; this.shape = m.body.geometry;
    this.skins = m.skins || [m.body]; this.shapes = this.skins.map((q) => q.geometry); // (what a knock dents, and how it was before: wreck.js)
    if (this.spec.own) { this.dressed = m.dress; this.tune(opts.tune); }
    this.pos = new THREE.Vector3(x, (opts.y || 0) + (G.terrain ? G.terrain.h(x, z) : 0), z);
    this.heading = heading;
    this.speed = 0;
    this.knock = null; // { x, z, w }: thrown sideways and round by a collision
    this.steerAng = 0; this.turn = this.turnTo = 0; // (how long the wheel has been held over, and which way)
    this.lean = 0; this.rearing = 0; this.up = false; // (up on its back wheel: how far, in radians)
    this.vy = 0;
    this.pitch = this.roll = this.air = this.gap = this.turnP = 0; // (up in front, up on the left; chassis.js)
    this.sway = this.rollOut = this.dip = this.lastSp = this.takeP = 0;
    this.tum = this.tip = this.ease = null; // tumbling, lying on its side or its roof, being set right
    this.driver = null;
    this.ai = opts.ai || null;
    this.parked = !this.ai;
    this.owner = opts.owner || null;
    this.id = 'veh' + (Vehicle.nextId = (Vehicle.nextId || 0) + 1);
    this.camDist = this.spec.camDist;
    this.eyeOffset = this.spec.eye;
    this.kick = 0; // bike kickstand lean when parked
    this.wheelRot = 0;
    this.hornT = 0;
  }
  // one of the player's own (game/garage.js). t: { c colour, e engine, r rims, l lowered, d sticker, dc its colour, p pipe }, each a number, 0 as sold
  tune(t) {
    const S = SPECS[this.kind], q = this.has = { c: 0, e: 0, r: 0, l: 0, d: 0, dc: 0, p: 0, ...t }, low = sink(this.kind, q.l);
    this.color = COATS[q.c][0]; this.dressed({ color: this.color, dcol: INKS[q.dc][0], r: q.r, l: q.l, d: q.d, p: q.p });
    this.spec = { ...S, max: Math.min(64, S.max * (1 + 0.05 * q.e)), accel: S.accel * (1 + 0.13 * q.e), tuned: !!S.tuned || q.e > 0, grip: S.grip * (1 + 0.05 * q.l), seatY: S.seatY - low, com: S.com - low * 0.8, voice: !q.p ? S.voice : S.lean ? (this.kind === 'harley' ? 'hog' : 'tuned') : S.voice === 'diesel' ? 'boost' : q.p === 1 ? 'sport' : 'racer' };
    if (q.d) { const i = this.skins.length - 1; this.shapes[i] = this.skins[i].geometry; }
    if (this.door) { this.group.remove(this.door.g, this.door.hole); this.door = null; } // (made anew in its colour)
  }
  seatWorld() { const [x, z] = this.spec.seat, w = this.toWorld(x, z); return { x: w[0], y: this.pos.y + this.spec.seatY, z: w[1] }; }
  toWorld(x, z) { const c = Math.cos(this.heading), s = Math.sin(this.heading); return [this.pos.x + x * c + z * s, this.pos.z - x * s + z * c]; }
  // which side of the vehicle a place is on: 1 left, -1 right
  sideOf(x, z) { return (x - this.pos.x) * Math.cos(this.heading) - (z - this.pos.z) * Math.sin(this.heading) < 0 ? -1 : 1; }
  // a door that only shows while somebody gets in or out
  seatY(H) { return rideY(this.spec, H); } // how high somebody that tall sits in it
  openDoor(side, k) {
    const D = this.spec.door;
    if (!D) return;
    if (!this.door) {
      const g = new THREE.Group(), P = [], glass = D.h * 0.36;
      bx(P, this.color, 0.05, D.h - glass, D.w, 0, (D.h - glass) / 2, -D.w / 2); bx(P, '#1d2a3a', 0.04, glass, D.w * 0.92, 0, D.h - glass / 2, -D.w / 2);
      g.add(new THREE.Mesh(mergeGeometries(P), vmatF()));
      const hole = new THREE.Mesh(new THREE.BoxGeometry(0.02, D.h * 0.94, D.w * 0.94), litMat({ color: 0x0c0d10 }));
      this.door = { g, hole }; this.group.add(g, hole);
    }
    const { g, hole } = this.door;
    g.visible = hole.visible = k > 0.01;
    g.position.set(side * D.x, D.y, D.z); g.rotation.y = -side * k * 1.15;
    hole.position.set(side * (D.x + 0.008), D.y + D.h / 2, D.z - D.w / 2);
  }
  forward() { return [Math.sin(this.heading), Math.cos(this.heading)]; }
}

export class Vehicles {
  constructor(scene) {
    this.scene = scene;
    this.list = [];
    this.wrecks = new Wrecks(scene, this); this.hauls = new Hauls(this);
    this.R = rng(99);
  }
  add(v) { this.list.push(v); this.scene.add(v.group); settle(v); this.sync(v, 0); return v; }
  remove(v) { const i = this.list.indexOf(v); if (i >= 0) { this.list.splice(i, 1); this.scene.remove(v.group); } }

  spawnAll() {
    const R = this.R;
    // the pupils' motorbikes in the garage behind อาคารการงาน, no bicycles (user); between the two rows of them ดรีม's, ตูน's and กีกี้'s (user; the scooter: game/joyride.js)
    const colors = ['#c0392b', '#1d3fa8', '#111111', '#e8e8e8', '#c0392b', '#1d3fa8', '#111111'];
    for (let i = 0; i < 9; i++) { const c = R.pick(colors), h = Math.PI / 2 + R.range(-0.1, 0.1); if (i < 8) this.add(new Vehicle('bike', c, 89.9, -29.6 + i * 2.1 + Math.floor(i / 3) * 1.1, h)); }
    for (let i = 0; i < 4; i++) this.add(new Vehicle('bike', colors[i], 89.9, -3.9 + i * 1.65, Math.PI / 2 + R.range(-0.1, 0.1)));
    this.staffCars();
    this.add(new Vehicle('bike', '#111111', 89.6, 44.6, -Math.PI / 2)); // guard's bike, by the deputy's room
    this.add(new Vehicle('bicycle', '#ffd21f', 74.4, 16.2, 0));    // near 3R station, clear of the way in
    // traffic on the road (keeps left)
    const L = roadLength();
    this.roadMin = this.roadS(BOUNDS.x0 + 20); this.roadMax = this.roadS(BOUNDS.x1 - 20);
    for (let i = 0; i < 7; i++) {
      const kind = i % 3 === 2 ? 'pickup' : 'bike';
      const dir = i % 2 ? 1 : -1;
      const s = lerp(this.roadMin, this.roadMax, (i + 0.5) / 7);
      const p = roadAt(s);
      const v = this.add(new Vehicle(kind, R.pick(kind === 'pickup' ? ['#e8e8e8', '#2c3e50', '#c0392b', '#7f8c8d'] : colors), p.x, p.z, 0, { ai: { s, dir, cruise: kind === 'pickup' ? R.range(9, 12) : R.range(8, 11), lane: kind === 'pickup' ? 1.9 : 2.6 } }));
      v.riderModel = new Humanoid(villagerLook(R), true);
      v.group.add(v.riderModel.mesh);
      v.riderModel.set('ride', true);
      if (kind === 'pickup') v.riderModel.mesh.visible = false;
      else v.riderModel.mesh.position.set(0, rideY(v.spec, v.riderModel.H), -0.15);
      v.round = { cruise: v.ai.cruise, lane: v.ai.lane };
      // the same person on foot, for when they come off it
      const o = v.riderModel.o;
      v.rider = G.npcs.add({ id: 'rider' + i, name: 'ชาวบ้าน', type: 'villager', title: 'ชาวบ้านไม้เรียง', look: o, rides: v, life: 6, say: ['ขับรถดี ๆ กันนะ', 'รีบไปตลาดหู', 'ถนนเส้นนี้รถเร็วนะ ระวังกันด้วย'] }, rng(700 + i));
    }
    G.on('timeSkip', () => { for (const v of this.list) if (v.round && !v.ai && !v.driver && !v.ghost) this.backToTraffic(v); });
    this.spawnNakob();
    // ตูน's red bike and ดรีม's black one, side by side in the garage (user)
    this.toonBike = this.add(new Vehicle('chengA', '#cf1420', 89.9, -7.9, Math.PI / 2 - 0.05));
    letter(this.toonBike, 'ตูน 6/3', '#ffffff', [[0.22, 0.105, 0.565, -0.2, Math.PI / 2], [0.22, -0.105, 0.565, -0.2, -Math.PI / 2]]);
    this.dreamBike = this.add(new Vehicle('chengB', '#17181c', 89.9, -10.6, Math.PI / 2 + 0.05));
    letter(this.dreamBike, 'DREAM', '#e0b84a', [[0.22, 0.105, 0.565, -0.2, Math.PI / 2], [0.22, -0.105, 0.565, -0.2, -Math.PI / 2]]);
    { const n = G.npcs.get('toonb'), v = this.toonBike; v.rider = n; v.crew = v.riderModel = new Humanoid(n.def.look, true); v.crew.set('ride', true); v.crew.mesh.visible = false; v.crew.mesh.position.set(0, rideY(v.spec, v.crew.H), -0.15); v.group.add(v.crew.mesh); }
    // ครูบอล's car, in front of the pavilions by the pétanque courts (user)
    this.tuner = this.add(new Vehicle('tuner', '#d3161f', -37.6, 9.3, Math.PI / 2 + 0.13));
    letter(this.tuner, 'ครูบอล', '#ffffff', [[1.15, 0.862, 0.47, 0.12, Math.PI / 2], [1.15, -0.862, 0.47, 0.12, -Math.PI / 2]]);
    // (keeper: who has something to say when the player gets into it)
    Object.assign(this.tuner, { keeper: 'tb', words: 'นั่นรถครู! ขับดี ๆ อย่าให้มีรอยนะลูก!' }); Object.assign(this.toonBike, { keeper: 'toonb', words: 'เฮ้ย รถกู! บิดเบา ๆ นะ เพิ่งแต่งมา!' , grab: ['เฮ้ย ๆ มึงจะทำไหร!', 'ปล่อย! อย่ามาจับรถกู!'], lost: ['เฮ้ย! เอารถกูคืนมา!', 'มึงงง! เพิ่งแต่งเสร็จนะเว้ย!', 'กลับมานี่เลยมึง!'] }); Object.assign(this.dreamBike, { keeper: 'dream', words: 'เพื่อน~.... นั่น...รถ...เรา....' });
    // เอ็มออนิว's pickup, before the repair shop over the road (user)
    const on = this.onew = this.add(new Vehicle('onew', '#f8d010', 24.2, 112.6, 1.974)), em = G.npcs.get('emonew');
    letter(on, 'ออนิว', '#ffffff', [[1.15, 0.946, 0.52, 0.5, Math.PI / 2], [1.15, -0.946, 0.52, 0.5, -Math.PI / 2], [0.95, 0, 1.3, -0.412, Math.PI, 0.12]]);
    letter(on, 'ออนิว', '#15161a', [[1.15, 0, 0.62, -2.512, Math.PI], [0.84, 0, 0.862, 2.08, 0, -1.452], [0.95, 0, 0.922, -1.98, Math.PI, -1.25]]);
    Object.assign(on, { rider: em, riderModel: new Humanoid(em.def.look, true), keeper: 'emonew', words: 'เฮ้ย! นั่นออนิวกู! สองร้อยนะเว้ย จับพวงมาลัยดี ๆ!',
      grab: ['เฮ้ย ๆ! ลู้ลู้กัลอยู่!', 'อย่ามาแตะออนิวกู!'], lost: ['เอาออนิวกูคืนมา!', 'รถเพิ่งโหลดเสร็จ! อย่าไปครูดหลังเต่านะเว้ย!', 'กลับมานี่! ลู้ลู้กัลอยู่!'] });
    on.riderModel.mesh.visible = false; on.group.add(on.riderModel.mesh);
    // every one that stands somewhere has its place, and is back there the next day
    this.prized = this.list.filter((v) => !v.ai && v !== this.van && v !== this.redbike);
    for (const v of this.prized) { v.home = [v.pos.x, v.pos.y, v.pos.z, v.heading]; v.day = G.clock.day; }
    G.on('timeSkip', () => { for (const v of this.prized) this.carHome(v, true); this.wrecks.dawn(); });
    // เอ็มออนิว is on the road most of the day, faster than anybody else on it
    this.outings.push({ id: 'emonew', away: null, cruise: 19, weekend: true, when: (m) => (m >= 470 && m < 700) || (m >= 790 && m < 1080) ? on : null });
    this.outing(this.outings.at(-1), true);
    // ตูน drives round at noon and after school
    this.outings.push({ id: 'toonb', away: null, when: (m) => (m >= 716 && m < 764) || (m >= 934 && m < 1000) ? this.toonBike : null });
    this.outing(this.outings.at(-1), true);
    G.interact.provider((px, py, pz) => {
      const v = this.byHand(px, pz);
      if (!v) { const w = this.nearest(px, pz, 2.6, true); return w && [{ x: w.pos.x, y: w.pos.y, z: w.pos.z, r: 2.6, any: true, ...(G.missions && G.missions.repairs.self(w) || { label: 'รถพังแล้ว', run: () => this.wreckWords() }) }]; }
      if (v.lock) { const [x, z] = this.side(v, px, pz); return [{ x, y: v.pos.y, z, r: 2.2, any: true, priority: -0.4, label: `รถของ ${v.lock} ล็อกอยู่`, run: () => G.audio.play('door', 0.3) }]; } // (another player's own: online.js)
      if (v.route || v.getOn || (!v.ai && this.ridden(v)) || (v.ai && Math.abs(v.speed) >= 2.2)) return null;
      // (one button for both (user); how near it is goes by its nearest side, not by its middle, so that somebody standing about does not get in the way)
      const [x, z] = this.side(v, px, pz);
      return [{ x, y: v.pos.y, z, r: 2.6, any: true, priority: v.ai ? 0.5 : -0.1, label: (v.ai ? 'ขโมย' : 'ขึ้น') + v.name, run: () => this.enter(G.player, v, !!v.ai) }];
    });
  }

  // What stands in front of the buildings (user), and the two that somebody keeps out of sight
  staffCars() {
    const park = (kind, color, x, z, h, o) => this.add(new Vehicle(kind, color, x, z, h, o)), grey = '#8b9096', white = '#eef0f1', black = { rim: '#101113' };
    // the white building
    park('camry', white, 23.2, -36.9, 0, { name: 'โตโยต้า แคมรี่ สีขาว' }); park('civic', white, 26.2, -36.9, 0.02, { name: 'ฮอนด้า ซีวิค สีขาว' });
    park('pickup', '#17181b', 34.6, -36.9, 0, { name: 'กระบะสีดำ', trim: black }); park('pickup', '#7d8288', 37.7, -36.9, -0.03, { name: 'กระบะสีเทา' });
    // the green one, along its drain
    const g = Math.PI / 2 + 0.26, tuned = { name: 'ฮอนด้า ซีวิค เทาแม็กดำ', trim: black };
    park('civic', grey, -19.9, 12.3, g, tuned); park('tiger', '#1c4c9e', -9.6, 9.65, g, { name: 'กระบะไทเกอร์สีน้ำเงิน' }); park('civic', grey, -4.0, 8.15, g + Math.PI, tuned); park('palm', '#8f959b', 8.2, 2.9, g, { name: 'กระบะสวนปาล์ม' });
    // the blue one
    park('corolla', '#e9dcb8', -37.2, -22.4, 0, { name: 'โตโยต้ารุ่นเก่าสีครีมน้ำตาล' }); park('civic', grey, -37.4, -27.6, 0, tuned);
    park('vios', white, -30, -2.4, -Math.PI / 2, { name: 'โตโยต้า วีออส สีขาว' }); park('vios', grey, -30, 0.9, -Math.PI / 2, { name: 'โตโยต้า อัลติส สีเทา' });
    // น้องกิต's, beside ครูบอล's: two dolls on the bonnet, two on the roof
    const kit = this.kitCar = park('corolla', '#efe3c2', -33.2, 6.1, Math.PI / 2 + 0.13, { name: 'รถเก๋าของน้องกิต', trim: { id: 'kit', dolls: true, low: '#8a5a34' } });
    letter(kit, 'น้องกิต', '#d6336c', [[0.95, 0.812, 0.74, -0.25, Math.PI / 2], [0.95, -0.812, 0.74, -0.25, -Math.PI / 2], [0.7, 0, 0.8, -2.08, Math.PI]]);
    // before the houses along the main road (roadside.js; Street View)
    park('vios', '#7a1f24', 231.4, -4.6, 0.1, { name: 'โตโยต้า วีออส สีแดงเลือดหมู' }); park('pickup', '#17181b', 268.6, 2.4, 0, { name: 'กระบะสีดำ', trim: black });
    // the green กระป๊อ on the grass by the rubbish station, clear of the lane, and ไข่โอ้ต's Crystal, hidden behind the white house over the road (user)
    park('kapo', '#2e9a4c', 65.1, 24.0, Math.PI, { name: 'รถกระป๊อสีเขียว' });
    this.crystal = park('crystal', '#1f8f3e', 70.8, 105.2, 1.1); Object.assign(this.crystal, { keeper: 'eggoat', words: 'เฮ้ย! ไปเจอคริสตัลเราได้ไง! ขี่ดี ๆ นะ' });
  }

  // ---- น้ากบ: drives the van before and after school, the red bike at noon,
  // and waits beside them the rest of the day
  get nakobAway() { return this.outings[0].away; }
  isOut(id) { return (!!this.outings && this.outings.some((o) => o.id === id && o.away)) || (!!G.joyride && G.joyride.at && id === G.joyride.n.id); }
  spawnNakob() {
    const n = G.npcs.get('nakob');
    this.van = this.add(new Vehicle('van', '#eceef0', -26.3, 15.8, Math.PI / 2 + 0.26));
    this.redbike = this.add(new Vehicle('redbike', '#c8202a', -22.8, 12.2, Math.PI * 0.8));
    for (const v of [this.van, this.redbike]) {
      v.home = [v.pos.x, v.pos.y, v.pos.z, v.heading];
      v.crew = new Humanoid(n.def.look, true);
      v.crew.set('ride', true);
      v.crew.mesh.visible = false;
      v.crew.mesh.position.set(v.spec.seat[0], rideY(v.spec, v.crew.H), v.spec.car ? 1.2 : -0.15);
      v.group.add(v.crew.mesh);
      v.rider = n; v.riderModel = v.crew; // (user: they can be taken from น้ากบ too)
      Object.assign(v, { grab: ['เฮ้ย ๆ หู! จะทำไหรน้า!', 'ปล่อย! น้าขับรถอยู่นะ!'], lost: v.spec.car ? ['เอารถตู้น้าคืนมา!', 'เฮ้ย! นั่นรถรับส่งนักเรียนนะหู!', 'กลับมานี่เลย! น้าต้องไปส่งเด็ก!'] : ['เอามอไซน้าคืนมา!', 'คันนั้นน้าแต่งเองกับมือนะ!', 'กลับมานี่เลยหู!'] });
    }
    this.outings = [{ id: 'nakob', away: null, when: (m) => (m >= 425 && m < 480) || (m >= 930 && m < 1000) ? this.van : m >= 712 && m < 768 ? this.redbike : null }];
    G.on('timeSkip', () => { for (const o of this.outings) this.outing(o, true); });
    this.outing(this.outings[0], true);
  }
  // Somebody with a car of their own takes it on the road at certain hours. o: { id, when(minute) -> car, away: the car they are in }
  outing(o, force = false) {
    const c = G.clock, p = G.player ? G.player.pos : null, n = G.npcs.get(o.id);
    if (G.online && !G.online.folk.hosting) return;
    let want = c.weekend && !o.weekend && !(c.always && o.id !== 'nakob') ? null : o.when(c.minute);
    if (o.lost === c.day && !o.away) want = null; // (it was taken from them today)
    if (want && !o.away && want.day === c.day && Math.hypot(want.pos.x - want.home[0], want.pos.z - want.home[2]) > 1.5) want = null; // (the player left it somewhere today: there it stays, user)
    if (want && !o.away && (n.out || ['brawl', 'flee', 'box', 'fall', 'chase'].includes(n.state) || n.def.type === 'student' && !n.present && !force)) want = null; // (not today, or busy just now)
    if (want === o.away) return;
    // (they stand by the yard, where the player often is: what is behind the player's back is not seen)
    const yaw = p ? (G.player.vehicle || !['fp', 'tp'].includes(G.player.mode) ? null : G.player.yaw) : 0;
    const sees = (x, z) => { if (!p) return false; const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz); return d < 70 && (d < 14 || yaw == null || dx * Math.sin(yaw) + dz * Math.cos(yaw) > -0.2 * d); }, seen = (v) => sees(v.pos.x, v.pos.z);
    const from = o.away || want;
    // never change over in front of the player, or while the player has the vehicle
    if (from.driver || (want && want.driver)) return;
    if (!force && (seen(from) || (n.present && seen(n)) || (o.away && sees(from.home[0], from.home[2])))) return;
    if (o.away) { // park where it belongs
      const v = o.away;
      v.ai = null; v.parked = true; if (v.crew) v.crew.mesh.visible = false;
      v.pos.set(v.home[0], v.home[1], v.home[2]); v.heading = v.home[3]; calm(v); this.wrecks.mend(v);
      o.away = null;
      const g = G.npcs.decide(n); // back beside the van at once (nobody is looking)
      n.goal = g; n.goalKey = g.key;
      const t = g.type === 'hide' ? null : G.npcs.goalTarget(n);
      if (t) { n.appear(t.x, t.y, t.z); G.npcs.arrive(n); } else n.hide();
    }
    o.away = want;
    if (want) {
      const s = lerp(this.roadMin, this.roadMax, o.id === 'nakob' ? 0.25 : o.cruise ? 0.5 : 0.7), r = roadAt(s);
      want.ai = { s, dir: 1, cruise: o.cruise || (want.spec.car ? 10 : 11), lane: 1.7 }; want.parked = false;
      want.pos.set(r.x, G.terrain.h(r.x, r.z), r.z); want.heading = Math.atan2(r.tx, r.tz);
      calm(want); this.wrecks.mend(want); if (want.crew) { if (n.type === 'student') want.crew.wear(n.model.o); want.crew.mesh.visible = true; want.crew.mesh.position.x = want.spec.seat[0]; want.crew.mesh.rotation.z = 0; } // (in what they have on today)
      n.hide(); n.goal = { key: 'drive', type: 'hide', node: 'houses' }; n.goalKey = 'drive';
    }
  }

  // Left somewhere: the next day it stands in its place again (put there out of the player's sight).
  carHome(v, force = false) {
    const p = G.player && G.player.pos;
    if (v.day === G.clock.day || v.driver || v.ai || v.route || v.getOn || v.holder) return;
    const F = G.online ? G.online.fleet : null; // (several players: one device does it for all, and only where nobody looks on)
    if (F && (!F.leads(v) || !F.lonely(v.pos.x, v.pos.z, 60) || !F.lonely(v.home[0], v.home[2], 60))) return;
    if (F && (v.broken || v.cond < 100 || v.tip || v.fallen > 0 || Math.hypot(v.pos.x - v.home[0], v.pos.z - v.home[2]) > 0.05 || Math.abs(angleDiff(v.heading, v.home[3])) > 0.02)) v.stir = true;
    if (!force && p && Math.min(v.pos.distanceTo(p), Math.hypot(v.home[0] - p.x, v.home[2] - p.z)) < 60) return;
    v.day = G.clock.day; v.parked = true;
    v.pos.set(v.home[0], v.home[1], v.home[2]); v.heading = v.home[3]; calm(v); this.wrecks.mend(v); this.sync(v, 0);
  }

  roadS(x) { return roadNearest(x, roadZAt(x)).s; }

  // (`wreck`: one that is broken down, otherwise only those that go)
  nearest(x, z, maxD, wreck = false) {
    let best = null, bd = maxD;
    for (const v of this.list) {
      const d = Math.hypot(v.pos.x - x, v.pos.z - z);
      if (d < bd && !v.driver && !v.tum && v.broken === wreck) { bd = d; best = v; }
    }
    return best;
  }

  // the vehicle within reach of somebody's hands: how far its side is, not its middle (a van is five metres long)
  byHand(x, z, most = 1.7) {
    let best = null, bd = most;
    for (const v of this.list) {
      if (v.driver || v.tum || v.broken || Math.abs(v.pos.x - x) > 6 || Math.abs(v.pos.z - z) > 6) continue;
      const [a, b] = this.side(v, x, z), d = Math.hypot(a - x, b - z); if (d < bd) { bd = d; best = v; }
    }
    return best;
  }
  // the point of its outline that is nearest to (x, z)
  side(v, x, z) {
    const c = Math.cos(v.heading), s = Math.sin(v.heading), dx = x - v.pos.x, dz = z - v.pos.z, h = (v.spec.half || 0.4) * 0.8, l = (v.spec.nose || 0.9) * 0.9, a = clamp(dx * c - dz * s, -h, h), b = clamp(dx * s + dz * c, -l, l);
    return [v.pos.x + a * c + b * s, v.pos.z - a * s + b * c];
  }

  // somebody still sits on it who is not in the traffic
  ridden(v) { return !v.ai && !!v.riderModel && v.riderModel.mesh.visible; }
  tryEnter(player) {
    const v = this.byHand(player.pos.x, player.pos.z);
    if (v && v.lock) { G.hud.notify(`รถของ <b>${v.lock}</b> ล็อกอยู่`, 'bad', 2); return; }
    if (v && (v.route || v.getOn || this.ridden(v))) { if (v.route && v.wait) G.hud.subtitle(v.rider.name, v.wait, 3); return; } // (still driving up, or somebody is getting off it)
    if (v && !v.ai) this.enter(player, v);
    else if (v && v.ai && Math.abs(v.speed) < 2.2) this.enter(player, v, true);
    else if (!v && this.nearest(player.pos.x, player.pos.z, 2.8, true)) this.wreckWords();
  }

  wreckWords() { G.hud.notify('🔧 รถคันนี้<b>พังแล้ว</b> พรุ่งนี้ช่างถึงจะซ่อมเสร็จ หาคันอื่นก่อนนะ', 'bad', 3); }

  enter(player, v, jacked = false) {
    if (player.vehicle) return;
    const side = v.sideOf(player.pos.x, player.pos.z), jack = jacked ? JACK : 0; // (somebody sits in it: they are pulled out of it first, GTA style: jackStep)
    if (!v.borrowed && !v.force && (v.owner === 'student' || (!v.owner && v.parked)) && G.conduct.report('borrow', v.pos, { vehicle: v })) v.borrowed = true;
    // walk up to it, then on or in: the view follows the body (mountStep)
    const [x, z] = v.toWorld(side * v.spec.stand[0], v.spec.stand[1]), far = Math.hypot(x - player.pos.x, z - player.pos.z), go = far < 0.15 ? 0 : Math.min(0.75, far / 3);
    player.mount = { v, side, t: 0, go, jack, walk: go + jack, dur: v.spec.mountT, sp: go ? far / go : 0, x, z, from: player.pos.clone(), h0: player.heading, ai: jack ? v.ai : null };
    if (jack) { const own = v.grab, w = own || ['เฮ้ย ๆ ๆ จะทำไหร!', 'ปล่อย! อย่ามาจับ!', 'เฮ้ย! รถพี่นะนิ!']; G.hud.subtitle(own ? v.rider.name : 'ชาวบ้าน', w[Math.floor(Math.random() * w.length)], 1.6); }
    player.dismount = null;
    player.vehicle = v;
    v.driver = player;
    v.goal = null; if (v.tip) { G.audio.play('cloth', 0.3); right(v, 0.7); }
    v.parked = false; v.ai = null; v.speed = 0;
    player.seat = null;
    player.crouching = false;
    player.vel.set(0, 0, 0);
    player.lookOffset = angleDiff(v.heading, player.yaw); player.recentering = true;
    G.audio.click();
    G.hud.notify(`ขึ้น${v.name}${G.touch ? '' : ' — <kbd>F</kbd> ลงจากรถ'}`, '', 3);
    if (v.keeper) { const t = G.npcs.get(v.keeper); if (t && t.present && !t.out && ['idle', 'walk', 'pause', 'sit'].includes(t.state) && t.pos.distanceTo(v.pos) < 22) { t.say(v.words, 3.5); G.hud.subtitle(t.name, t.speech.text, 3); } }
    G.emit('enterVehicle', v);
  }

  // Getting on: the body walks up, swings a leg over (or opens the door and sits
  // down), and only then does the engine start.
  mountStep(player, v, dt) {
    const m = player.mount, M = player.model, mesh = M.mesh;
    m.t += dt;
    if (m.t < m.go) {
      const k = m.t / m.go, dx = m.x - m.from.x, dz = m.z - m.from.z;
      mesh.position.set(m.from.x + dx * k, lerp(m.from.y, v.pos.y, k), m.from.z + dz * k);
      const to = k < 0.7 ? Math.atan2(dx, dz) : v.heading;
      m.h0 = dampAngle(m.h0, to, 14, dt);
      mesh.rotation.set(0, m.h0, 0, 'YXZ');
      return;
    }
    m.sp = 0;
    if (m.t < m.walk) { this.jackStep(player, v, (m.t - m.go) / m.jack, dt); return; }
    if (m.jack && M.jack) { this.pullOut(player, v); M.jack = player.glance = null; }
    const u = Math.min(1, (m.t - m.walk) / m.dur), q = mountAt(v.spec, M.H, u, m.side); if (m.jack) q.door = 1 - ss(0.8, 1, u); // (it stands open already)
    M.mount = { u, side: m.side, car: !!v.spec.car };
    const k = ss(0.35, 0.95, u); place(v, q.x, q.y, q.z, mesh.position, k);
    m.h0 = dampAngle(m.h0, v.heading + q.h, u < 0.3 ? 14 : 30, dt);
    mesh.rotation.set(0, u < 0.5 ? m.h0 : v.heading + q.h, 0, 'YXZ'); mesh.quaternion.premultiply(tilt(v, k));
    v.openDoor(m.side, q.door);
    v.fallen *= 1 - ss(0, 0.5, u);
    if (u >= 1) this.mounted(player, v);
  }
  // Somebody is sitting in it (user: an animation of taking it from them). u from 0 to 1: the door, both
  // hands on them, a heave, and they come flying out past the player.
  jackStep(player, v, u, dt) {
    const m = player.mount, M = player.model, S = v.spec, side = m.side, grab = ss(0.06, 0.34, u), heave = ss(0.4, 0.66, u);
    M.jack = { u, side, car: !!S.car };
    if (!m.felt && u > 0.3) { m.felt = true; G.audio.rustle(); player.shake = Math.min(1, player.shake + 0.12); }
    if (S.car && !m.opened) { m.opened = true; G.audio.door(); }
    const rm = v.riderModel && v.riderModel.mesh; // they are dragged over towards the player first
    if (rm && !m.done) { const k = ss(0.34, 0.52, u); rm.position.x = S.seat[0] * (S.car ? 1 : 0) + side * 0.24 * k; rm.rotation.z = -side * 0.5 * k; }
    if (u > 0.52) this.pullOut(player, v);
    // squarely in front of them, a step in, and with the heave a step back and round
    const c = Math.cos(v.heading), s = Math.sin(v.heading), step = side * (-0.1 * grab + 0.3 * heave - 0.2 * ss(0.8, 1, u)), back = -0.12 * heave * (1 - ss(0.8, 1, u));
    M.mesh.position.set(m.x + step * c + back * s, v.pos.y, m.z - step * s + back * c);
    m.h0 = dampAngle(m.h0, v.heading - side * (lerp(S.car ? 1.45 : 1.3, 2.5, heave * (1 - ss(0.78, 1, u))) - (S.car ? 0 : 0.85 * ss(0.78, 1, u))), 16, dt);
    M.mesh.rotation.set(0, m.h0, 0, 'YXZ');
    if (S.car) v.openDoor(side, ss(0, 0.3, u));
    player.glance = { yaw: -side * (S.car ? lerp(0.7, 2.6, ss(0.3, 0.54, u)) : lerp(1.5, 2.35, heave)), pitch: -0.26 - 0.24 * heave, k: ss(0.02, 0.24, u) * (1 - ss(0.76, 1, u)) }; // (from inside their head: at whom they pull out)
  }
  // out they come; from now on it is the player's, and stolen
  pullOut(player, v) {
    const m = player.mount;
    if (m.done) return;
    m.done = true;
    const c = Math.cos(v.heading), s = Math.sin(v.heading), a = m.side * 0.62, b = -0.78;
    v.ai = m.ai; const n = this.unseat(v, c * a + s * b, -s * a + c * b, 3.1, 'jack', m.side); v.ai = null; m.ai = null;
    G.audio.swing(1.1); G.audio.climb(); player.shake = Math.min(1, player.shake + 0.2);
    G.conduct.report('steal', v.pos, { victim: n });
    if (!n) return;
    const own = !!v.lost, words = (v.lost || ['เฮ้ย! รถพี่นะนั่น!', 'โอ๊ย! เอารถพี่คืนมา!', 'ขโมยรถ! ช่วยกันที!', 'แล้วพี่จะกลับบ้านพรือ!']), say = words[Math.floor(Math.random() * words.length)];
    G.hud.subtitle(own ? n.name : 'ชาวบ้าน', say, 2.5); G.audio.ouch(n);
    if (own) G.npcs.resent(n); else n.after = Math.random() < 0.5 ? 'brawl' : null; // (half of them do not leave it at that)
  }
  mounted(player, v) {
    player.mount = null; player.model.mount = player.model.jack = null; v.fallen = 0;
    v.openDoor(1, 0); v.cold = 2.6; // (wreck.js exhaust)
    if (v.spec.car) G.audio.door();
    G.audio.engineStop(v.id); if (v.spec.engine) G.audio.engineStart(v.id, v.spec.voice, true);
    if (v.spec.lean && v.spec.engine && !this.taught) { this.taught = true; G.hud.notify(`💡 กด<b>${G.touch ? 'เร่ง' : 'เดินหน้า'}สองที</b>แล้วกดค้าง = <b>ยกล้อ</b>`, '', 4); }
  }

  // where there is room to stand next to it, rather on the side `pref`
  beside(v, pref) {
    const y = v.pos.y, near = this.list.filter((o) => o !== v && o.spec.car && Math.hypot(o.pos.x - v.pos.x, o.pos.z - v.pos.z) < 6);
    const inCar = (x, z) => near.some((o) => { const dx = x - o.pos.x, dz = z - o.pos.z, c = Math.cos(o.heading), s = Math.sin(o.heading); return Math.abs(dx * c - dz * s) < o.spec.half + 0.32 && Math.abs(dx * s + dz * c) < o.spec.nose + 0.32; });
    for (const [out, along] of [[0.15, 0], [0.15, 0.55], [0.15, -0.55], [0.4, 0]]) for (const side of [pref, -pref]) {
      const [x, z] = v.toWorld(side * (v.spec.stand[0] + out), v.spec.stand[1] + along), g = G.physics.groundAt(x, z, y + 0.6);
      if (Math.abs(g - y) < 0.7 && G.physics.free(x, g + 0.35, z, 0.28, 1.35) && !inCar(x, z) && G.physics.lineOfSight(v.pos.x, y + 1, v.pos.z, x, y + 1, z)) return { side, at: [x, z] };
    }
    return { side: pref, at: v.toWorld(pref * (v.spec.car ? 1.5 : 0.8), 0) };
  }
  // `quick`: thrown off, arrested or fainted — no climbing down
  exit(player, quick = false) {
    const v = player.vehicle;
    if (!v) return;
    if (player.hauled) this.hauls.drop(player.hauled);
    const m = player.mount, u0 = m ? clamp((m.t - m.walk) / m.dur, 0, 1) : 1, side0 = m ? m.side : 0, sp = v.speed, H = player.model.H;
    const out = !quick && !m && Math.abs(sp) > 4.5 && player.health > 0, seat = out ? seatOf(v, H, rideY(v.spec, H)).clone() : null; // at speed: a leap, and rolling along the ground (roll.js)
    player.vehicle = null; player.mount = null; player.model.mount = player.model.jack = player.glance = null; v.openDoor(1, 0);
    v.driver = null; v.stir = true;
    v.parked = true;
    if (m && m.ai && !m.done) { v.ai = m.ai; v.parked = false; this.seat(v); v.hitT = Math.max(v.hitT || 0, 1.5); } // (stopped before they were out of it: they keep it)
    if (v.spec.engine) G.audio.engineStop(v.id);
    // the kickstand side of a bike, the driver's door of a car; the other side when there is no room
    const y = v.pos.y, { side, at } = this.beside(v, side0 || (v.spec.car ? -1 : 1));
    player.pos.set(at[0], y + 0.05, at[1]);
    G.physics.resolveCircle(player.pos, 0.3, player.pos.y + 0.45, player.pos.y + 1.7);
    player.yaw = player.heading = v.heading;
    player.lookOffset = 0; player.recentering = false;
    player.model.set('ride', false);
    player.model.mesh.visible = true; // (inside a car it is not drawn: sync)
    if (v.home) v.day = G.clock.day; // (stays where it was left, today)
    if (out) { leap(player, v, side, sp, seat, Math.max(2, (Math.abs(sp) - 4) * 1.5)); this.abandon(v, side); }
    else if (quick || Math.abs(v.speed) > 3 || player.health <= 0 || u0 < 0.3) player.vel.set(v.speed * Math.sin(v.heading) * 0.5, 0, v.speed * Math.cos(v.heading) * 0.5);
    else { v.speed = 0; v.steerAng = 0; player.vel.set(0, 0, 0); player.dismount = { v, side, t: (1 - u0) * v.spec.mountT * 0.85, dur: v.spec.mountT * 0.85 }; }
    G.emit('exitVehicle', v);
  }
  // Left while it still goes: a car runs on with its door open, a motorbike goes down and slides away. Whoever
  // it hits then was hit by the player.
  abandon(v, side) {
    v.strayT = G.time;
    if (v.spec.car) { v.flap = { side, t: 0 }; G.audio.door(); return; }
    v.fallSide = side;
    const [fx, fz] = v.forward(), b = loosen(v), c = Math.cos(v.heading), s = Math.sin(v.heading);
    b.w.x += fx * side * 1.9; b.w.z += fz * side * 1.9; b.v.x -= c * side * 0.7; b.v.z += s * side * 0.7;
  }
  stray(v) { return v.strayT != null && G.time - v.strayT < 9; }
  // Getting off: the same way back, ending where player.pos already is. False when done.
  dismountStep(player, dt) {
    const m = player.dismount, v = m.v, M = player.model, mesh = M.mesh;
    m.t += dt;
    const u = Math.max(0, 1 - m.t / m.dur), q = mountAt(v.spec, M.H, u, m.side), k = 1 - ss(0.1, 0.8, u);
    const [sx, sz] = v.toWorld(m.side * v.spec.stand[0], v.spec.stand[1]);
    M.mount = { u, side: m.side, car: !!v.spec.car };
    const t = ss(0.35, 0.95, u), at = place(v, q.x, q.y, q.z, mesh.position, t);
    at.set(at.x + (player.pos.x - sx) * k, lerp(at.y, player.pos.y, 1 - ss(0, 0.5, u)), at.z + (player.pos.z - sz) * k);
    mesh.rotation.set(0, v.heading + q.h * ss(0, 0.3, u), 0, 'YXZ'); mesh.quaternion.premultiply(tilt(v, t));
    v.openDoor(m.side, q.door);
    if (u > 0) return true;
    M.mount = null; player.dismount = null; v.openDoor(1, 0); mesh.rotation.set(0, player.heading, 0);
    if (v.spec.car) G.audio.door();
    return false;
  }

  // ---- villagers coming off their bikes: rammed, hit, or pulled off
  // The rider flies along (dx, dz) and the bike goes down. Returns the person.
  unseat(v, dx, dz, force, cause, side = 0) {
    const n = v.rider;
    if (!n || !v.riderModel || !v.riderModel.mesh || n.present) return null;
    G.npcs.take(n);
    const car = v.spec.car, [x, z] = car ? v.toWorld((side || 1) * (v.spec.half + 0.3), -0.35) : [v.pos.x, v.pos.z], sp = v.speed, [fx, fz] = v.forward();
    const by = v.route && v.route.by;
    v.ai = v.route = null; v.getOn = null; v.parked = false; v.riderModel.mesh.visible = false; if (by) by.thrown(v);
    for (const o of this.outings) if (o.away === v) { o.away = null; o.lost = G.clock.day; v.day = G.clock.day; } // (ตูน's ride is over for today; the bike is back in its place tomorrow)
    if (!(n.life > 0)) n.life = n.def.life || 10; n.out = false;
    n.appear(x, v.pos.y, z, v.heading);
    n.goalKey = ''; n.after = null;
    G.npcs.knock(n, dx, dz, force, 'thrown');
    n.knockV.x += fx * sp * 0.5; n.knockV.z += fz * sp * 0.5;
    n.fallT = 3.2;
    if (!car) {
      n.pos.y += Math.max(0, rideY(v.spec, n.model.H)); n.fly = cause === 'jack' ? 1.6 : clamp(1.6 + force * 0.35, 2.2, 5); n.spin = (Math.random() < 0.5 ? -1 : 1) * (cause === 'jack' ? 1 : 4.5);
      v.fallen = 0.001; v.speed = sp * 0.75; v.fallSide = Math.random() < 0.5 ? -1 : 1;
      if (cause !== 'jack' && Math.abs(sp) > 2) { const b = loosen(v); b.w.x += fx * v.fallSide * 2.4; b.w.z += fz * v.fallSide * 2.4; } // (goes down on its side and slides on)
      n.model.blend.ride = 1; n.model.blend.fall = 0;
    }
    n.say(['โอ๊ยยย!', 'เฮ้ย ๆ ๆ!', 'ว้ากกก!'][Math.floor(Math.random() * 3)], 2);
    return n;
  }
  // a rider within reach of the player's arm (npc.js meleeHit) or in the way of a shot
  riderAt(x, y, z, fx, fz, reach, cone = 0.45) {
    let best = null, bd = reach;
    for (const v of this.list) {
      if (!(v.ai || v.route) || !v.rider || v.spec.car || !v.riderModel.mesh.visible) continue;
      const dx = v.pos.x - x, dz = v.pos.z - z, d = Math.hypot(dx, dz);
      if (d < bd && Math.abs(v.pos.y - y) < 1.6 && (dx * fx + dz * fz) / (d || 1) > cone) { bd = d; best = v; }
    }
    return best;
  }
  // back on their feet: pick the bike up and ride on, unless somebody has taken it
  toBike(n, dt) {
    const v = n.def.rides;
    if (v.driver || v.ai || n.pos.distanceTo(v.pos) > 45) { n.state = 'idle'; n.goalKey = ''; return 0; }
    const side = v.sideOf(n.pos.x, n.pos.z), [x, z] = v.toWorld(side * v.spec.stand[0], v.spec.stand[1]), d = Math.hypot(x - n.pos.x, z - n.pos.z);
    n.backT = (n.backT || 0) + dt;
    if (d > 0.2 && n.backT < 25) { const g = G.physics.groundAt(x, z, v.pos.y + 0.6); G.npcs.stepToward(n, x, g, z, 1.9, dt); return 1.9; }
    n.backT = 0;
    this.backToTraffic(v, side);
    return 0;
  }
  backToTraffic(v, side = 0) {
    const n = v.rider, m = v.riderModel;
    if (n.present) n.hide();
    if (n.out || !side) { n.out = false; n.life = n.def.life || 10; } // (riding on does not make them whole again: npc.js hurt)
    n.hp = 100; n.goalKey = ''; n.fly = null; n.model.set('fall', false);
    if (!side) { // out of sight: somewhere on the road, away from the player
      const p = G.player.pos;
      let s = 0;
      for (let i = 0; i < 12; i++) { s = lerp(this.roadMin, this.roadMax, Math.random()); const r = roadAt(s); if (Math.hypot(r.x - p.x, r.z - p.z) > 80) break; }
      const r = roadAt(s); v.pos.set(r.x, G.terrain.h(r.x, r.z), r.z);
      v.heading = Math.atan2(r.tx, r.tz);
    }
    const r = roadNearest(v.pos.x, v.pos.z), dir = Math.sin(v.heading) * r.tx + Math.cos(v.heading) * r.tz < 0 ? -1 : 1;
    v.ai = { s: r.s, dir, ...v.round, off: side ? (v.pos.x - r.x) * r.tz * dir - (v.pos.z - r.z) * r.tx * dir - v.round.lane : 0 };
    calm(v); this.wrecks.mend(v); v.parked = false; v.borrowed = false; v.goneT = 0;
    m.mesh.visible = !v.spec.car;
    v.getOn = side && !v.spec.car ? { side, t: 0 } : null;
  }

  pushCircle(pos, r, y) {
    for (const v of this.list) {
      if (v.driver === G.player) continue;
      if (Math.abs(v.pos.x - pos.x) > 4 || Math.abs(v.pos.z - pos.z) > 4 || Math.abs(v.pos.y - y) > 1.5) continue;
      for (const [cx, cz] of this.circles(v)) {
        const dx = pos.x - cx, dz = pos.z - cz, d = Math.hypot(dx, dz), m = r + v.spec.r * (v.spec.car ? 1 : 0.7);
        if (d < m && d > 1e-4) { pos.x += dx / d * (m - d); pos.z += dz / d * (m - d); }
      }
    }
  }
  circles(v) {
    const [fx, fz] = v.forward(), L = v.spec.len;
    return [[v.pos.x + fx * L, v.pos.z + fz * L], [v.pos.x - fx * L, v.pos.z - fz * L], [v.pos.x, v.pos.z]];
  }

  update(dt) {
    const player = G.player;
    this.nakobT = (this.nakobT || 0) - dt;
    if (this.nakobT <= 0) { this.nakobT = 2; for (const o of this.outings) this.outing(o); for (const v of this.prized) this.carHome(v); }
    for (const v of this.list) {
      v.restT = Math.abs(v.speed) < 0.7 && !v.tum && !v.knock ? (v.restT ?? 99) + dt : 0; // (how long it has been standing)
      if (v.ghost && !v.driver && G.online.folk.drive(v, dt)) { this.sync(v, dt); continue; } // (led by another player's device)
      if (v.tum) this.tumbling(v, dt);
      else if (v.tip && !v.goal && (v.driver || v.ai || (G.online ? G.online.fleet.leads(v) && !v.broken && G.online.fleet.lonely(v.pos.x, v.pos.z, 90) : v.pos.distanceTo(player.pos) > 90))) { // on its side or its roof: somebody inside gets it up again
        v.tip.t += dt; if (v.driver === player) this.carry(v);
        if (v.driver === player && player.control && (!G.ui.modal || G.ui.modal === 'phone') && G.input.pressed('vehicle')) { G.input.consume('vehicle'); this.exit(player, true); }
        else if (v.tip.t > (v.driver ? 1.1 : 2.2)) { right(v); v.stir = true; if (v.ai) v.hitT = 1.1; }
      } else if (v.driver === player) this.drive(v, dt);
      else if (v.ai) this.traffic(v, dt);
      else if (v.route) (v.route.by || G.force).steer(v, dt);
      else {
        const stray = this.stray(v); v.speed = damp(v.speed, 0, stray && v.spec.car && Math.abs(v.speed) > 2 ? 0.4 : 3, dt); if (stray) v.steerAng = damp(v.steerAng, 0, 1.5, dt); // (nobody brakes it)
        if (Math.abs(v.speed) > 0.05 || v.knock || v.air > 0) this.move(v, dt, false);
        // taken and left somewhere: back on the road once the player has gone away
        if (v.round && !v.ghost && !v.rider.present) { v.goneT = v.pos.distanceTo(player.pos) > 90 ? (v.goneT || 0) + dt : 0; if (v.goneT > (v.rider.out ? 240 : 25)) this.backToTraffic(v); }
      }
      if (v.fallen > 0 && !v.driver) v.fallen = Math.min(1, v.fallen + dt * 2.6);
      if (v.flap) { const f = v.flap; f.t += dt; const k = v.driver ? 0 : ss(0, 0.14, f.t) * (1 - ss(1.5, 1.72, f.t)) * (0.86 + 0.14 * Math.sin(f.t * 9)); v.openDoor(f.side, k); if (f.t > 1.72 || v.driver) { v.flap = null; if (!v.driver) G.audio.door(v.pos); } } // (the door it was left by)
      this.sync(v, dt);
    }
    if (!player.vehicle) G.audio.roll(0, 0);
    this.hauls.update(dt);
    this.wrecks.update(dt);
    this.passing(dt);
  }
  // the engines of those who ride past: the three nearest
  passing(dt) {
    if ((this.passT = (this.passT || 0) - dt) > 0) return;
    this.passT = 0.06;
    const A = G.audio, near = [], hush = (v) => { if (v.heard) { v.heard = false; if (!v.driver && !v.route) A.engineStop(v.id); } };
    for (const v of this.list) {
      const [k, side] = v.ai && v.spec.engine && !v.broken ? A.from(v.pos, 5, 65) : [0];
      if (k > 0.004) near.push([k, side, v]); else hush(v);
    }
    near.sort((a, b) => b[0] - a[0]).forEach(([k, side, v], i) => {
      if (i > 2) { hush(v); return; }
      const [fx, fz] = v.forward(), dx = A.ear.x - v.pos.x, dz = A.ear.z - v.pos.z, to = (fx * dx + fz * dz) / Math.max(1, Math.hypot(dx, dz)) * v.speed;
      v.heard = true;
      A.engineStart(v.id, v.spec.voice);
      A.engineSet(v.id, Math.abs(v.speed) / v.spec.max, k * (v.spec.car ? 0.8 : 1), side, 1 + clamp(to / 340, -0.06, 0.06)); // (higher as it comes, lower as it goes)
    });
  }

  drive(v, dt) {
    const inp = G.input, S = v.spec;
    const ctrl = G.player.control && (!G.ui.modal || G.ui.modal === 'phone') && !G.player.mount && !(v.ease && v.ease.hop) && !this.hauls.fast;
    if (ctrl && inp.pressed('vehicle')) { inp.consume('vehicle'); this.exit(G.player); return; }
    // keys and buttons are either down or up: steering is full even with the throttle on
    const axis = (plus, minus, v) => { const k = (inp.held(plus) ? 1 : 0) - (inp.held(minus) ? 1 : 0); return k || v; };
    const pull = this.wrecks.pull(v), top = S.max * (pull || 1); // (what a damaged one still gives)
    const push = ctrl && !v.hold ? axis('forward', 'back', inp.move.y) : 0; // (hold: อิฐ has a spanner on it, game/repair.js)
    const throttle = v.air < 0.15 && pull && !this.wrecks.misses(v) ? push : 0; // (nothing to push against in the air)
    const steerIn = ctrl && !v.hold ? -axis('right', 'left', inp.move.x) : 0;
    if (S.lean && S.engine) this.rear(v, push, dt);
    const boost = ctrl && inp.held('sprint') ? 1.15 : 1;
    if (throttle > 0.05) {
      if (v.speed < -0.3) v.speed += S.brake * dt;
      else if (S.tuned) v.speed += S.accel * pull * boost * throttle * dt * (1 - Math.pow(Math.max(0, v.speed) / top, 3));
      else if (S.engine) v.speed += S.accel * pull * boost * throttle * dt * (1 - Math.pow(Math.min(1, Math.max(0, v.speed) / (top * 1.04)), 2)); // (sprint: harder, not faster)
      else v.speed += S.accel * throttle * dt * (1 - Math.max(0, v.speed) / (top * boost));
    } else if (throttle < -0.05) {
      if (v.speed > 0.3) v.speed -= S.brake * dt * -throttle;
      else v.speed = Math.max(-S.rev, v.speed - S.accel * 0.6 * dt);
    } else v.speed = damp(v.speed, 0, v.air > 0.1 ? 0.05 : Math.abs(v.speed) < 0.7 ? 5 : pull ? 0.6 : 1.5, dt);
    // uphill it labours, downhill it runs
    if (v.air < 0.1 && (Math.abs(throttle) > 0.05 || Math.abs(v.speed) > 0.7)) v.speed -= Math.sin(v.pitch) * (S.engine ? 6.5 : 2) * dt;
    if (S.engine && !S.tuned && v.speed > S.max) v.speed = Math.max(S.max, v.speed - 5 * dt); // (and not beyond it, not even downhill)
    const brake = ctrl && !v.hold && inp.held('jump'); // the handbrake (user: to drift with, see slide())
    if (v.hold) v.speed = damp(v.speed, 0, 7, dt); else if (brake) v.speed = damp(v.speed, 0, v.slip || Math.abs(steerIn) > 0.2 && v.speed > 5 ? (throttle > 0.3 ? 0.42 : 0.7) : 2.8, dt);
    this.slide(v, brake, steerIn, throttle, dt);
    // held over, it turns tighter still (user), little by little
    const turn = Math.abs(steerIn) > 0.6 ? Math.sign(steerIn) : 0;
    if (turn !== v.turnTo) { v.turnTo = turn; v.turn = 0; }
    v.turn = turn ? Math.min(1, v.turn + dt / 0.75) : 0;
    v.steerAng = damp(v.steerAng, steerIn * this.lock(v) * (1 - 0.55 * clamp(v.rearing / 0.5, 0, 1)), S.quick, dt);
    if (ctrl && inp.pressed('horn')) { G.audio.horn(v.spec.car ? 'car' : v.kind === 'bicycle' ? 'bell' : 'bike'); this.honked(v); }
    this.move(v, dt, true);
    // engine sound
    if (S.engine && pull && G.audio.engineSet(v.id, clamp(Math.abs(v.speed) / S.max, 0, 1) * 0.9 + (throttle > 0 ? 0.1 : 0) + v.rearing * 0.12, 1, 0, 1, throttle > 0.05)) this.wrecks.flame(v);
    G.audio.roll(v.air > 0.1 ? 0 : Math.abs(v.speed), S.car ? 1 : S.engine ? 0.45 : 0.2);
    if (S.smoky && !G.player.mount) this.wrecks.exhaust(v, throttle > 0.05, dt);
    G.state.stats.bikeDist += Math.abs(v.speed) * dt;
    // offences: fast driving inside campus
    const c = G.world.campus;
    if (v.kind !== 'bicycle' && Math.abs(v.speed) > 7 && v.pos.x > c.x0 && v.pos.x < c.x1 && v.pos.z > c.z0 && v.pos.z < c.zAt(v.pos.x)) {
      v.speedT = (v.speedT || 0) + dt;
      // the first time a teacher only shouts; keep going like that and it counts
      if (v.speedT > 1.5) {
        const warned = G.time - (this.speedWarn ?? -1e9) < 90;
        v.speedT = warned ? -6 : -5;
        if (warned) G.conduct.report('speeding', v.pos, {});
        else { const w = G.npcs.witnesses(v.pos.x, v.pos.y, v.pos.z); if (w.length) { this.speedWarn = G.time; w[0].say('ขับช้า ๆ หน่อย! ในโรงเรียนนะ!'); G.hud.subtitle(w[0].name, 'ขับช้า ๆ หน่อย! ในโรงเรียนนะ!', 3); } }
      }
    }
    if (v.driver === G.player) this.carry(v);
  }
  // How far the wheels turn (user): all the way as soon as they are asked to while it goes slowly, less and
  // less the faster it goes. The tightest bend at a speed is as tight as its tyres hold (`grip`, m/s²); `turn`: held over
  lock(v, k = v.turn) { const S = v.spec, r = S.wheelbase / Math.tan(S.steer * (1 + 0.24 * k)), f = v.speed * v.speed / (S.grip * (1 + 0.45 * k)); return Math.atan(S.wheelbase / Math.sqrt(r * r + f * f)); }
  // Drifting (user: as in the great city games and in racing games). Two things turn apart from each other: the way the vehicle goes
  // (`arc`, what its tyres can still pull it round with) and its nose (`slip`: how far it points away from that way; `spin`: how fast
  // that grows). The handbrake in a bend takes the grip off the back tyres (`loose`, 1: none left) and the tail swings out, with a
  // swing of its own. Then the throttle keeps it sliding: steering into the bend deepens it, letting go of the wheel holds it,
  // steering against it gathers it up, and held longer throws it over to the other side. Off the throttle the tyres grip again.
  slide(v, brake, steer, gas, dt) {
    const S = v.spec, fast = clamp((v.speed - 4) / 6, 0, 1), most = S.car ? 0.85 : 0.5;
    if (v.air > 0.1 || v.knock || v.speed < 3.5) { v.loose = damp(v.loose || 0, 0, 6, dt); if (!v.slip && v.loose < 0.02) { v.loose = v.spin = 0; v.squealT = 0; return; } }
    const was = v.slip || 0, side = Math.sign(was), deep = Math.abs(was), on = brake && v.speed > 4.5 && v.air < 0.1 && !v.knock;
    const power = gas > 0.3 && fast > 0.35;
    if (on && (Math.abs(steer) > 0.2 || deep > 0.1)) v.loose = Math.min(1, (v.loose || 0) + dt * 6);
    else v.loose = Math.max(0, (v.loose || 0) - dt * (power && deep > 0.12 ? (steer * side > 0.2 ? 0.1 : 0.3) : 1.9));
    const L = v.loose;
    if (!L && !was) { v.spin = 0; v.squealT = 0; return; }
    // how far out the tail wants to be
    const into = steer * side; let want;
    if (on) want = steer * most; else if (!power) want = steer * most * 0.35;
    else if (Math.abs(steer) < 0.2) want = was * 0.96; else if (into > 0 || deep < 0.08) want = Math.sign(steer) * most * (0.35 + 0.5 * Math.abs(steer)); else want = steer * most * 0.55;
    want *= fast * Math.min(1, L * 1.6);
    const k0 = on ? 22 : 15, d0 = on ? 6.6 : 6.2;
    v.spin = clamp((v.spin || 0) + ((want - was) * k0 - (v.spin || 0) * d0) * dt, -2.6, 2.6);
    let now = clamp(was + v.spin * dt, -1.15, 1.15); if (!L && Math.abs(now) < 0.012 && Math.abs(v.spin) < 0.08) now = v.spin = 0;
    v.slip = now; v.heading += now - was;
    // the way it goes: round with the tail, tighter with the wheel turned in, wider when it is turned against it
    const d = Math.abs(now), sd = Math.sign(now), pull = (S.grip || 9) * 1.1 * Math.min(1, d / 0.45) * clamp(0.85 + 0.4 * steer * sd, 0.35, 1.25);
    v.arc = sd * Math.min(1.5, pull / Math.max(5, v.speed));
    const k = clamp(d / most, 0, 1); if (k < 0.16) { v.squealT = 0; return; }
    v.speed -= v.speed * (power ? 0.1 : 0.3) * k * dt;
    v.squealT = (v.squealT || 0) - dt; if (v.squealT <= 0) { v.squealT = 0.42; G.audio.screech(0.45 + 0.5 * k, null, 0.55); }
    this.wrecks.tyres(v, k, dt);
  }
  // The throttle twice, quickly, and held (user): a motorbike goes up on its back wheel, for as long as it is held
  rear(v, push, dt) {
    const on = push > 0.6;
    if (on && !v.gasOn) { if (G.time - (v.gasAt ?? -9) < 0.42) { v.up = true; v.upT = 0; } v.gasAt = G.time; }
    v.gasOn = on;
    if (v.up && (!on || v.air > 0.5 || v.broken || v.speed < -0.5 || G.player.mount)) v.up = false;
    if (v.up) v.upT += dt;
    // (it comes up with a jerk, hangs there swaying a little, and drops back when the throttle shuts)
    const to = v.up ? 0.72 * clamp(0.55 + v.speed / 9, 0, 1) + 0.05 * Math.sin(v.upT * 5.2) : 0, was = v.rearing;
    v.rearing = damp(was, to, v.up ? 4.6 : 7.5, dt); if (v.rearing < 0.004 && !v.up) v.rearing = 0;
    if (was > 0.12 && v.rearing <= 0.12 && !v.up && v.air < 0.1) { v.dip = 0.05; G.audio.thud(null, 0.4); G.player.shake = Math.min(1, G.player.shake + 0.12); }
  }
  // keep the player attached
  carry(v) { const s = v.seatWorld(); G.player.pos.set(s.x, v.pos.y, s.z); G.player.heading = v.heading; }

  // in steps of half a metre: at 150 km/h one frame would carry it right through a wall
  move(v, dt, isPlayer) {
    const n = Math.min(6, Math.max(1, Math.ceil(Math.abs(v.speed) * dt / 0.55))), who = v.driver;
    for (let i = 0; i < n && !(i && (v.tum || v.driver !== who)); i++) this.advance(v, dt / n, isPlayer);
  }
  advance(v, dt, isPlayer) {
    const S = v.spec, P = G.physics, L = S.len, V0 = this.velOf(v);
    if (v.air < 0.15) { let w = (v.speed / S.wheelbase) * Math.tan(v.steerAng); if (isPlayer && v.slip) { const u = clamp(Math.abs(v.slip) / 0.3, 0, 1); w += ((v.arc || 0) - w) * u; } v.heading += w * dt; }
    if (v.slip && !isPlayer) v.slip = Math.abs(v.slip) < 0.02 ? 0 : damp(v.slip, 0, 4, dt);
    const fx = Math.sin(v.heading), fz = Math.cos(v.heading), flat = Math.cos(v.pitch), goes = v.heading - (v.slip || 0); // (up a slope it covers less ground; sliding it does not go where its nose points)
    v.pos.x += Math.sin(goes) * v.speed * flat * dt;
    v.pos.z += Math.cos(goes) * v.speed * flat * dt;
    const K = v.knock;
    if (K) { // sliding on after a collision, until the tyres hold again
      v.pos.x += K.x * dt; v.pos.z += K.z * dt; v.heading += K.w * dt;
      const l = Math.hypot(K.x, K.z), left = l > 0 ? Math.max(0, l - (v.air > 0.1 ? 0 : v.fallen ? 5.5 : 4.6) * dt) / l * Math.exp(-0.5 * dt) : 0;
      K.x *= left; K.z *= left; K.w *= Math.exp(-2.4 * dt);
      if (l < 0.2 && Math.abs(K.w) < 0.12) v.knock = null;
    }
    // cones and lamp posts give way (loose.js), everything else does not: front, back and centre circles
    const [vx, vz] = this.velOf(v);
    G.loose.touch(v, vx, vz);
    let hit = 0;
    for (const k of [1, -1, 0]) {
      const cx = v.pos.x + fx * L * k, cz = v.pos.z + fz * L * k, c = { x: cx, z: cz }, y = v.pos.y + Math.tan(v.pitch) * L * k;
      if (!P.resolveCircle(c, S.r, y + 0.35, y + 1.3, 2)) continue;
      v.pos.x += c.x - cx; v.pos.z += c.z - cz; hit++;
      const n = P.lastNormal, V = this.velOf(v), hard = -(V[0] * n.x + V[1] * n.z);
      if (hard > 0.2) this.wall(v, n, hard, c.x - n.x * S.r, c.z - n.z * S.r, isPlayer, V0);
      if (v.tum || (isPlayer && v.driver !== G.player)) return; // (turned over, or thrown off)
    }
    if (hit) v.speed *= Math.pow(0.3, dt);
    if (this.bump(v, isPlayer)) return;
    const mine = isPlayer || this.stray(v);
    // people
    if (G.npcs && !v.route && Math.abs(v.speed) > 2.5) {
      const e = v.speed < 0 ? -L : L, hits = G.npcs.hitAt(v.pos.x + fx * e, v.pos.z + fz * e, S.r + 0.2, fx * v.speed, fz * v.speed, Math.abs(v.speed), mine, S.car ? 1 : v.kind === 'bicycle' ? 0.45 : 0.93, v.pos.y);
      if (hits) { v.speed *= Math.pow(S.car ? 0.6 : v.kind === 'bicycle' ? 0.35 : 0.45, hits); if (isPlayer || !mine) G.player.shake = Math.min(1, G.player.shake + 0.35); } // each one takes a good part of the speed
    }
    if (G.online && mine && Math.abs(v.speed) > 2.5 && G.online.ram(v, fx, fz, v.speed, L, S)) v.speed *= 0.6;
    // the ground under the wheels
    const land = follow(v, dt);
    if (land > 2.5) {
      v.dip = Math.min(0.16, land * 0.016);
      if (land > 6) this.wrecks.harm(v, (land - 5) * 3, v.pos.x + fx * L, v.pos.z + fz * L, 0.35);
      if (isPlayer) { G.audio.thud(null, clamp(land / 9, 0.3, 1)); G.player.shake = Math.min(1, G.player.shake + land / 16); if (land > 8.5) G.player.damage((land - 6.5) * 2, 'รถตก'); }
      if (!S.car && isPlayer && (land > 10.5 || Math.abs(v.pitch - v.takeP) > 1.05)) { this.spill(v, land); return; }
    }
    if (v.air < 0.1) v.takeP = v.pitch;
    // a car that falls, or tips over on a bank, is on its own
    if (S.car && ((v.gap > 0.5 && v.air > 0.14) || Math.abs(v.roll) > 0.74 || Math.abs(v.pitch) > 1.12)) loosen(v);
    this.bounds(v);
  }
  bounds(v) {
    const q = G.terrain.way.keep(v.pos.x, v.pos.z, OPEN, 1, true);
    if (q) { const at = G.terrain.way.at(v.pos.x, v.pos.z); this.nudge(v, q.x - v.pos.x, q.z - v.pos.z); if (at && at.s > G.terrain.way.gate - 4) v.speed *= 0.6; } // (the shut road: it comes to a stand)
  }
  beyond(x, z) { return !!G.terrain.way.keep(x, z, OPEN, 1, true); } // (where no vehicle can be)
  nudge(v, dx, dz) { v.pos.x += dx; v.pos.z += dz; if (v.tum) { v.tum.p.x += dx; v.tum.p.z += dz; } }

  // off its wheels, turning over: chassis.js does the moving
  tumbling(v, dt) {
    const mine = v.driver === G.player, P = G.player, b = v.tum;
    let wall = 0, col = null, wx = 0, wz = 0;
    const [vx, vz] = this.velOf(v);
    G.loose.touch(v, vx, vz);
    let done = false; // (in short steps as well, or it is through the wall)
    for (let i = 0, n = Math.min(6, Math.max(1, Math.ceil(Math.hypot(vx, vz) * dt / 0.45))); i < n && !done; i++) done = tumble(v, dt / n, (nx, nz, hard, c) => { if (hard > wall) { wall = hard; col = c; wx = nx; wz = nz; } });
    const near = clamp(1 - P.pos.distanceTo(v.pos) / 45, 0, 1);
    if (wall > 2 || b.jolt > 2) { // against a wall, against the ground
      const k = Math.max(wall, b.jolt * 0.8);
      if (wall > 2.5) G.loose.struck(col, wall, wx, wz, v.spec.mass);
      if (k > 3 && G.time > (v.knockT || 0)) { v.knockT = G.time + 0.25; const o = wall > b.jolt * 0.8 ? [-wx, -wz] : [Math.random() - 0.5, Math.random() - 0.5]; this.wrecks.harm(v, (k - 2.5) * 2.2, v.pos.x + o[0] * 2, v.pos.z + o[1] * 2, v.spec.top * (0.4 + Math.random() * 0.5)); }
      if (near > 0 && G.time > (v.loudT || 0)) { v.loudT = G.time + 0.14; if (v.spec.car && k > 3) G.audio.crash(clamp(k / 15, 0.12, 1), k > 8, mine ? null : v.pos); else G.audio.thud(mine ? null : v.pos, clamp(k / 6, 0.3, 1)); }
      if (mine) { P.shake = Math.min(1, P.shake + k / 12); if (k > 7) { const d = Math.min((k - 6) * 1.5, Math.max(0, 38 - (v.hurt || 0))); v.hurt = (v.hurt || 0) + d; P.damage(d, 'รถพลิกคว่ำ'); } }
    }
    if (mine && v.driver === P) {
      this.carry(v);
      if (v.spec.engine && !v.broken) G.audio.engineSet(v.id, 0.25, 1);
      if (P.control && (!G.ui.modal || G.ui.modal === 'phone') && G.input.pressed('vehicle')) { G.input.consume('vehicle'); this.exit(P); }
    }
    if (done) { v.hurt = 0; v.takeP = v.pitch; if (v.ai && !v.tip) v.hitT = Math.max(v.hitT || 0, 0.9); if (v.route) (v.route.by || G.force).halt(v); return; }
    if (this.bump(v, mine)) return;
    const [ux, uz] = this.velOf(v), sp = Math.hypot(ux, uz);
    if (sp > 3 && v.gap < 2) G.npcs.hitAt(v.pos.x, v.pos.z, v.spec.len * 0.7 + v.spec.r * 0.6, ux, uz, sp, mine || this.stray(v), v.spec.car ? 1 : 0.8, v.pos.y);
    this.bounds(v);
  }

  // Against other vehicles. True when that was the end of the ride (thrown off, turned over).
  bump(v, isPlayer) {
    const S = v.spec, was = v.tum, mine = isPlayer || this.stray(v);
    for (const o of this.list) {
      if (o === v || Math.abs(o.pos.x - v.pos.x) > 6 || Math.abs(o.pos.z - v.pos.z) > 6 || Math.abs(o.pos.y - v.pos.y) > Math.max(S.top, o.spec.top)) continue;
      for (const [ax, az] of this.circles(v)) for (const [bx2, bz2] of this.circles(o)) {
        const dx = ax - bx2, dz = az - bz2, d = Math.hypot(dx, dz), m = S.r + o.spec.r;
        if (d < m && d > 1e-4) {
          const push = (m - d) * 0.5;
          this.nudge(v, dx / d * push, dz / d * push);
          if ((v.route && v.route.by && o.driver !== G.player) || (o.route && o.route.by && !isPlayer)) continue; // (ป้าจิ๊บ squeezes past)
          if (!o.driver && !o.route && !o.tip && (!o.ai || o.hitT > 0)) { this.nudge(o, -dx / d * push, -dz / d * push); o.stir = true; }
          // into somebody's motorbike: they come off it
          if (mine && (o.ai || o.route) && o.rider && !o.spec.car && o.driver !== G.player) {
            const [ox2, oz2] = this.velOf(o), [mx, mz] = this.velOf(v), rx = mx - ox2, rz = mz - oz2, hitV = -(rx * dx + rz * dz) / d;
            if (hitV > 3.5 && Math.hypot(mx, mz) > 3) {
              const f = Math.hypot(rx, rz) || 1, n = this.unseat(o, rx / f, rz / f, Math.min(9, f * 0.7), 'ram');
              if (n) { G.conduct.report('hit', o.pos, { victim: n }); if (isPlayer) G.player.shake = Math.min(1, G.player.shake + 0.5); if (G.npcs.hurt(n, f * 0.26)) G.npcs.finish(n); else G.npcs.resent(n); }
            }
          }
          this.hit(v, o, dx / d, dz / d, (ax + bx2) / 2, (az + bz2) / 2, isPlayer);
          if ((isPlayer && v.driver !== G.player) || (v.tum && !was)) return true;
        }
      }
    }
    return false;
  }

  // Into something that does not give: thrown back from it by how squarely it was hit, turned by how far off
  // the middle. n points away from the wall, `hard` metres a second into it, (px, pz) the place.
  wall(v, n, hard, px, pz, isPlayer, V0) {
    const S = v.spec, rx = px - v.pos.x, rz = pz - v.pos.z, rn = rz * n.x - rx * n.z, j = (hard > 3 ? 1.2 : 1) * hard / (1 + rn * rn / (S.len * S.len + 0.8));
    if (hard > 2.5) {
      G.loose.struck(n.collider, hard, n.x, n.z, S.mass);
      const near = isPlayer ? 1 : clamp(1 - G.player.pos.distanceTo(v.pos) / 45, 0, 1);
      if (near > 0 && G.time > (v.loudT || 0)) { v.loudT = G.time + 0.2; G.audio.crash(clamp(hard / 16, 0.15, 1), hard > 11 && !!S.car, isPlayer ? null : v.pos); }
      if (isPlayer) G.player.shake = Math.min(1, G.player.shake + 0.2 + hard / 18);
      this.wrecks.harm(v, crushed(hard), px, pz, S.car ? 0.6 : 0.5);
    }
    if (S.car && hard > 9.5) { const b = loosen(v); b.push(n.x * j, j * 0.05, n.z * j, px, b.p.y - 0.36, pz); if (isPlayer) G.player.damage((hard - 8.5) * 1.6, 'รถชน'); return; } // (the back comes up)
    this.shove(v, n.x * j, n.z * j, px, pz);
    if (!S.car && isPlayer && hard > 7.5) { this.spill(v, hard, V0); if (v.tum) v.tum.push(-n.x * hard * 0.3, 1.2, -n.z * hard * 0.3, v.pos.x, v.tum.p.y + 0.45, v.pos.z); }
  }
  // the player comes off a motorbike or a bicycle, which goes down; V: how fast they were going
  spill(v, sp, V = this.velOf(v), over = 0) {
    v.fallSide = v.lean > 0 ? 1 : v.lean < 0 ? -1 : Math.random() < 0.5 ? -1 : 1;
    const [fx, fz] = v.forward(), at = v.speed, P = G.player, from = seatOf(v, P.model.H, rideY(v.spec, P.model.H)).clone(), l = Math.hypot(V[0], V[1]) || 1, k = Math.min(17, l * 0.72) / l;
    v.speed = 0; this.exit(P, true); v.speed = at;
    const b = loosen(v); b.w.x += fx * v.fallSide * 2.2; b.w.z += fz * v.fallSide * 2.2; b.v.y = Math.max(b.v.y, 0.8);
    toss(P, { from, vx: V[0] * k, vy: clamp(2.2 + l * 0.13, 2.6, 5) + over, vz: V[1] * k, hurt: Math.min(26, sp * 1.8), why: 'รถล้ม', v }); // (user: the rider flies off and rolls as well)
    G.hud.notify('รถล้ม! ระวังหน่อยนะ', 'bad');
  }

  // Two vehicles meet. (nx, nz) points from `o` to `v`, (px, pz) is where they touch. Each is
  // thrown back by how heavy the other one is and how fast they came together.
  velOf(q) { if (q.tum) return [q.tum.v.x, q.tum.v.z]; const h = q.heading - (q.slip || 0), fx = Math.sin(h), fz = Math.cos(h), K = q.knock; return [fx * q.speed + (K ? K.x : 0), fz * q.speed + (K ? K.z : 0)]; }
  hit(v, o, nx, nz, px, pz, isPlayer) {
    const [ax, az] = this.velOf(v), [bx2, bz2] = this.velOf(o), rel = (ax - bx2) * nx + (az - bz2) * nz;
    if (rel > -0.4) return 0;
    // (off the middle it turns them rather than throwing them back)
    const arm = (q) => { const r = (pz - q.pos.z) * nx - (px - q.pos.x) * nz; return 1 + r * r / (q.spec.len * q.spec.len + 1.6); };
    const a = v.spec.mass, b = o.spec.mass, j = -1.55 * rel / (arm(v) / a + arm(o) / b), da = j / a, db = j / b;
    this.shove(v, nx * da, nz * da, px, pz); this.shove(o, -nx * db, -nz * db, px, pz);
    const hard = -rel, near = clamp(1 - G.player.pos.distanceTo(v.pos) / 45, 0, 1);
    if (hard > 2.5) { this.wrecks.harm(v, crushed(da), px, pz); this.wrecks.harm(o, crushed(db), px, pz); }
    if (hard > 2 && near > 0) G.audio.crash(Math.min(1, hard / 12), hard > 7, isPlayer || o.driver === G.player ? null : v.pos);
    if (isPlayer || o.driver === G.player) {
      const mine = isPlayer ? da : db, my = isPlayer ? v : o;
      if (hard > 2) G.player.shake = Math.min(1, G.player.shake + hard / 14);
      if (!my.spec.car && mine > 6.5) this.spill(my, mine, my === v ? [ax, az] : [bx2, bz2], 1.7); // (as fast as before they met, and over the bonnet)
      else if (my.spec.car && mine > 7) G.player.damage((mine - 6) * 1.6, 'รถชน');
      if (hard > 4 && o.ai && (o.spec.car || o === this.toonBike) && !(G.time - (this.crossT ?? -99) < 6)) { this.crossT = G.time; G.audio.horn(o.spec.car ? 'car' : 'bike', o.pos); G.hud.subtitle(o === this.van ? 'น้ากบรถตู้' : o === this.toonBike ? 'ตูน 6/3' : 'ชาวบ้าน', ['เฮ้ย! ขับรถประสาไหรนิ!', 'รถพี่! ดูทางมั่งดิน้อง!', 'โอ๊ย กันชนใหม่ของพี่!'][Math.floor(Math.random() * 3)], 2.6); }
    }
    return hard;
  }
  // a push of (dx, dz) metres a second at (px, pz): along its wheels a driven one keeps it as
  // speed, everything else slides and turns. Parked bikes fall over.
  shove(q, dx, dz, px, pz) {
    if (q.ghost && q.ai) return;
    q.stir = true; if (q.goal) { q.goal = null; if (q.tip && q.tip.q && q.tip.q.y !== undefined && Math.abs(q.tip.q.x) + Math.abs(q.tip.q.z) < 0.1) q.tip = null; } // (several players: told to the others, fleet.js)
    const [fx, fz] = q.forward(), S = q.spec, dv = Math.hypot(dx, dz), steered = (q.driver && !G.player.mount) || q.route;
    if (q.tum) { q.tum.push(dx, dv * 0.08, dz, px, q.tum.p.y + 0.1, pz); return; }
    const side = Math.abs(dx * fz - dz * fx) / (dv || 1);
    // hard enough, it leaves its wheels: a car hit from the side rolls over, a motorbike goes flying
    if (S.car ? dv > 10 - 4 * side : !q.driver && !q.ai && !q.route && dv > 2) {
      const b = loosen(q), up = S.car ? 0.1 + 0.08 * side : 0.28;
      b.push(dx, dv * up, dz, px, b.p.y + (S.car ? S.top * 0.2 : 0.05), pz, S.car ? 1 : 0.6);
      if (q.ai) q.hitT = 2.2;
      return;
    }
    if (q.tip) { const b = loosen(q); b.push(dx, dv * 0.1, dz, px, b.p.y, pz); return; }
    const K = q.knock || (q.knock = { x: 0, z: 0, w: 0 }), rx = px - q.pos.x, rz = pz - q.pos.z;
    K.w = clamp(K.w + (rz * dx - rx * dz) / (S.len * S.len + 0.8) * (steered ? clamp(0.25 + dv * 0.09, 0.3, 0.9) : 0.9), -3.6, 3.6);
    if (steered) { const along = dx * fx + dz * fz; q.speed += along; dx -= along * fx; dz -= along * fz; }
    else if (q.ai && dv > 1.2) { K.x += fx * q.speed * 0.6; K.z += fz * q.speed * 0.6; q.speed = 0; q.hitT = 2.2; }
    K.x += dx; K.z += dz;
    if (dv > 4 && !steered) { q.pos.y += 0.06; q.vy = Math.min(2.8, dv * 0.32); q.air = 0.01; } // (off the ground for a moment)
  }
  // on the road again after being knocked off it
  rejoin(v) {
    const r = roadNearest(v.pos.x, v.pos.z), ai = v.ai;
    ai.s = clamp(r.s, this.roadMin, this.roadMax);
    ai.off = (v.pos.x - r.x) * r.tz * ai.dir - (v.pos.z - r.z) * r.tx * ai.dir - ai.lane;
    v.speed = 0; v.knock = null; v.hitT = 0; v.fallen = 0;
  }

  honked(v) {
    // NPCs in front step aside / complain
    const [fx, fz] = v.forward();
    for (const n of G.npcs.list) {
      if (!n.present) continue;
      const dx = n.pos.x - v.pos.x, dz = n.pos.z - v.pos.z, d = Math.hypot(dx, dz);
      if (d < 10 && (dx * fx + dz * fz) / (d || 1) > 0.5 && Math.random() < 0.5) n.sayRandom('scared');
    }
  }

  // Its rider picks the bike up and swings a leg over it (`off`: the other way round), from where they stand (`at`). True while it lasts.
  climbing(v, dt) {
    const g = v.getOn;
    if (!g) return false;
    const M = v.riderModel, k = Math.min(1, (g.t += dt) / 1.1), u = g.off ? 1 - k : k, q = mountAt(v.spec, M.H, u, g.side);
    if (g.at) { const [sx, sz] = v.toWorld(g.side * v.spec.stand[0], v.spec.stand[1]), dx = g.at[0] - sx, dz = g.at[1] - sz, c = Math.cos(v.heading), s = Math.sin(v.heading), e = 1 - ss(0.1, 0.8, u); q.x += (dx * c - dz * s) * e; q.z += (dx * s + dz * c) * e; }
    M.mount = { u, side: g.side, car: false }; M.mesh.position.set(q.x, q.y, q.z); M.mesh.rotation.y = q.h; v.speed = 0;
    if (k < 1) return true;
    v.getOn = null; M.mount = null;
    return false;
  }
  // its rider in the saddle at once
  seat(v) { const M = v.riderModel, q = mountAt(v.spec, M.H, 1, 1); M.mount = null; M.blend.ride = M.target.ride = 1; M.mesh.position.set(q.x, q.y, q.z); M.mesh.rotation.set(0, 0, 0); }
  traffic(v, dt) {
    const ai = v.ai;
    if (v.hitT > 0) { v.hitT -= dt; v.speed = damp(v.speed, 0, 3, dt); v.steerAng = 0; this.move(v, dt, false); if (v.ai && v.hitT <= 0) this.rejoin(v); return; } // (run into: gathering their wits)
    if (this.climbing(v, dt)) return;
    // obstacle check ahead
    const [fx, fz] = v.forward();
    let want = ai.cruise;
    const way = look(this, v, dt); // round whatever stands in the road
    if (ai.gone) { this.backToTraffic(v); return; }
    const player = G.player;
    const checkObs = (x, z, rad) => {
      const dx = x - v.pos.x, dz = z - v.pos.z, ahead = dx * fx + dz * fz;
      const lat = Math.abs(-dx * fz + dz * fx);
      if (ahead > 0 && ahead < 14 && lat < rad) want = Math.min(want, Math.max(0, (ahead - 4) * 1.2));
    };
    const pp = player.vehicle ? player.vehicle.pos : player.pos;
    if (!player.vehicle) checkObs(pp.x, pp.z, 1.4); else if (!(way.skip && way.skip.includes(player.vehicle))) checkObs(pp.x, pp.z, 1.8);
    if (G.online) for (const q of G.online.list) if (q.present) checkObs(q.pos.x, q.pos.z, q.v ? 1.8 : 1.4);
    for (const o of this.list) if (o !== v && !(way.skip && way.skip.includes(o)) && (o.ai || o.driver || o.route)) { checkObs(o.pos.x, o.pos.z, 1.6); if (o.route) checkObs(o.pos.x + Math.sin(o.heading) * o.speed * 0.9, o.pos.z + Math.cos(o.heading) * o.speed * 0.9, 1.8); } // (and whoever is about to cross)
    for (const n of G.npcs.list) if (n.present && Math.abs(n.pos.x - v.pos.x) < 15 && Math.abs(n.pos.z - v.pos.z) < 15) checkObs(n.pos.x, n.pos.z, 1.4);
    want = Math.min(want, way.want);
    if (ai.turnT > 0) { ai.turnT -= dt; want = Math.min(want, 2.6); way.slope = 1; }
    // brought to a stand by the player on foot, they stay put a moment longer: time to get round to the door
    if (!player.vehicle) { if (want < 1 && v.speed < 1.5 && this.byHand(pp.x, pp.z, 3)) ai.stayT = 2.5; else if (ai.stayT > 0) { ai.stayT -= dt; want = 0; } } else ai.stayT = 0;
    if (want < 1 && ai.cruise > 0) { ai.waitT = (ai.waitT || 0) + dt; if (ai.waitT > 1.5) { ai.waitT = -4; G.audio.horn(v.spec.car ? 'car' : 'bike', v.pos); } }
    v.speed = damp(v.speed, want, want < v.speed ? 3 : 1.2, dt);
    const s0 = ai.s, off0 = ai.off || 0, x0 = v.pos.x, z0 = v.pos.z, deep = inside(this, v);
    ai.s += v.speed * dt * ai.dir;
    if (ai.s > this.roadMax || ai.s < this.roadMin) {
      // turn around off-screen-ish at the closed ends
      ai.dir *= -1;
      ai.s = clamp(ai.s, this.roadMin, this.roadMax);
    }
    const p = roadAt(ai.s);
    const tx = p.tx * ai.dir, tz = p.tz * ai.dir;
    // left-hand traffic: lane on the left of the travel direction
    const lx = tz, lz = -tx;
    const side = way.lat - ai.lane - off0, go = Math.sign(side) * Math.min(Math.abs(side), way.slope * Math.abs(v.speed) * dt, Math.abs(side) * 3 * dt + 0.002);
    ai.off = Math.abs(off0 + go) < 0.01 && way.lat === ai.lane ? 0 : off0 + go;
    const yaw = Math.atan(clamp(go / Math.max(0.02, Math.abs(v.speed) * dt), -1, 1)) * (v.speed < 0 ? -0.5 : 1) * clamp(Math.abs(v.speed), 0, 1);
    const lane = ai.lane + (ai.off || 0), x = p.x + lx * lane, z = p.z + lz * lane;
    v.pos.x = damp(v.pos.x, x, 6, dt); v.pos.z = damp(v.pos.z, z, 6, dt);
    if (deep > 0.06) { const q = apart(this, v, ai.dir, p.tx, p.tz); if (q) { ai.s += q.s * dt; ai.off = (ai.off || 0) + q.off * dt; v.pos.x += (p.tx * q.s + p.tz * q.off * ai.dir) * dt; v.pos.z += (p.tz * q.s - p.tx * q.off * ai.dir) * dt; } }
    if (deep < 0.3 && deep < inside(this, v) - 0.004 && inside(this, v) > 0.06) { v.pos.x = x0; v.pos.z = z0; ai.s = s0; ai.off = off0; v.speed = 0; } // (never into another one)
    v.heading = dampAngle(v.heading, Math.atan2(tx, tz) + yaw, ai.turnT > 0 ? 1.7 : 5, dt);
    v.pos.y = G.terrain.h(v.pos.x, v.pos.z) + 0.05;
    { const A = v.spec.axle, sx = Math.sin(v.heading) * A, sz = Math.cos(v.heading) * A, T = G.terrain; v.pitch = damp(v.pitch, Math.atan((T.h(v.pos.x + sx, v.pos.z + sz) - T.h(v.pos.x - sx, v.pos.z - sz)) / (2 * A)), 10, dt); v.roll = 0; v.vy = 0; v.air = 0; }
    v.steerAng = 0;
    if (G.npcs && v.speed > 3) G.npcs.hitAt(v.pos.x + fx * v.spec.len, v.pos.z + fz * v.spec.len, v.spec.r, fx * v.speed, fz * v.speed, v.speed, false, 1, v.pos.y);
    this.graze(v, fx, fz);
  }
  // hitting the player on foot
  graze(v, fx, fz) {
    const player = G.player;
    if (!player.vehicle && !(player.seat && player.seat.cab) && v.speed > 4) {
      const d = Math.hypot(player.pos.x - (v.pos.x + fx * v.spec.len), player.pos.z - (v.pos.z + fz * v.spec.len));
      if (d < v.spec.r + 0.35 && player.pos.y < 1) {
        player.damage(v.speed * 2.2, 'ถูกรถชน');
        player.vel.x += fx * v.speed * 0.8; player.vel.z += fz * v.speed * 0.8; player.vel.y = 3;
        player.onGround = false;
        v.speed = 0;
      }
    }
  }

  sync(v, dt) {
    const S = v.spec;
    if (S.lean) {
      const target = v.driver || v.ai || (v.route && !v.getOn) ? clamp(-v.steerAng * v.speed * 0.12, -0.55, 0.55) : 0.12;
      v.lean = damp(v.lean, target, 6, dt || 1);
      if (v.fallen > 0) v.lean = lerp(v.lean, (v.fallSide || 1) * 1.36, v.fallen * v.fallen);
    } else v.lean = 0;
    pose(v, dt);
    v.wheelRot += v.speed * (dt || 0) / S.wheelR;
    const still = !v.driver && !v.ai && !v.route && !v.getOn && Math.abs(v.speed) < 0.05 && !v.knock && !v.tum;
    const whole = still && !v.dented; // (dents are only in the body)
    if (v.full && v.full.visible !== whole) {
      v.full.visible = whole; v.body.visible = !whole;
      for (const w of v.wheels) w.visible = !whole;
      if (v.front) v.front.visible = !whole;
    }
    if (still) return;
    v.wheels.forEach((w, i) => {
      w.rotation.x = v.wheelRot;
      if (v.spec.car ? w.position.z > 0 : i === 0) w.rotation.y = (v.slip ? clamp(v.steerAng - v.slip * 0.8, -0.62, 0.62) : v.steerAng) * (v.spec.car ? 1 : 0.6); // (sliding, the front wheels point where it goes)
    });
    if (v.front) v.front.rotation.y = v.steerAng * 0.6; // (fork and mudguard go round with the wheel)
    const rider = v.crew && v.crew.mesh.visible ? v.crew : v.riderModel;
    if (rider && rider.mesh.visible) { rider.setFar(G.camera.position.distanceToSquared(v.pos) > 170); rider.update(dt || 0, 0); }
    // player model rides along
    if (v.driver === G.player && G.player.mount) { this.mountStep(G.player, v, dt || 0); G.player.model.mesh.visible = true; } else if (v.driver === G.player) {
      const m = G.player.model.mesh;
      place(v, S.seat[0], rideY(S, G.player.model.H), S.seat[1], m.position); m.rotation.order = 'YXZ'; m.quaternion.copy(v.group.quaternion);
      m.visible = !v.spec.car || (G.player.mode === 'tp' && !v.spec.tinted);
    }
  }
}
