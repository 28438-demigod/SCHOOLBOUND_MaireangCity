// Procedural building generators. Everything is built in the building's
// local frame (x = length, z = depth, corridor on -z) through the Batcher,
// with colliders, nav nodes and room records registered as we go.
import * as THREE from 'three';
import { G } from '../core/game.js';
import { hipRoofGeo, gableRoofGeo, thaiRoofGeo, beamGeo } from './builder.js';
import {
  MT, signMat, texMat, studentDesk, teacherDesk, officeDesk, shelf, cabinet, canteenTable, stall,
  bed, sink, toiletStalls, labBench, computerDesk, fridge, productShelf, sofaSet, ceilingFan, flagStand,
  pottedPlant, bench, waterCooler, bulletinBoard, trashBins, shoeRack, goal
} from './props.js';
import { T } from './textures.js';

const WALLS = {
  lime: ['limeWin', 'limePlain', 'limeVent'],
  cream: ['creamWin', 'creamPlain', 'creamPlain'],
  white: ['whiteWin', 'white', 'white'],
  sky: ['skyWin', 'skyPlain', 'skyVent'],
  blue: ['blueWin', 'bluePlain', 'bluePlain']
};

function seatRecord(B, lx, ly, lz, lh) {
  const [x, y, z] = B.toWorld(lx, ly, lz);
  return { x, y, z, h: lh + B.frame.rot, taken: null };
}

// ------------------------------------------------------- classroom block --
export function classroomBlock(B, spec) {
  const H = spec.floorH ?? 3.4, P = spec.plinth ?? 0.3;
  const corW = spec.corW ?? 2.6, roomD = spec.roomD ?? 7.4, D = corW + roomD;
  const stairW = spec.stairW ?? 3.8;
  const floors = spec.floors;
  const widths = spec.rooms[0].map((r) => r.w);
  // `ownWidths`: every floor divided its own way (same total); the columns
  // follow the floor with the most rooms
  const widthsAt = (L) => (spec.ownWidths ? spec.rooms[L].map((r) => r.w) : widths);
  const colW = spec.ownWidths ? spec.rooms.reduce((a, b) => (b.length > a.length ? b : a)).map((r) => r.w) : widths;
  const roomsLen = widths.reduce((a, b) => a + b, 0);
  const sL = spec.stairs && spec.stairs.left ? stairW : 0;
  const sR = spec.stairs && spec.stairs.right ? stairW : 0;
  const Lx = sL + roomsLen + sR;
  const x0 = -Lx / 2, xr0 = x0 + sL, xr1 = xr0 + roomsLen, x1 = Lx / 2;
  const zFront = -D / 2, zf = zFront + corW, zBack = D / 2;
  const zB = zf + 2.8; // end of each half flight (10 steps x 0.28)
  const [winK, plainK, ventK] = WALLS[spec.wall || 'lime'];
  const mWin = MT[winK], mPlain = MT[plainK], mVent = MT[ventK];
  const mCol = spec.colMat || MT.green;
  const world = G.world, nav = world.nav;
  B.setFrame(spec.x, 0, spec.z, spec.rot);
  B.chunkOverride = 'b:' + spec.id;
  const bld = { id: spec.id, name: spec.name, x: spec.x, z: spec.z, rot: spec.rot, hx: Lx / 2, hz: D / 2, floors, H, P, color: spec.mapColor || '#b2dc5c', rooms: [] };
  world.buildings.push(bld);

  const yL = (L) => P + L * H;
  const wallH = H - 0.2;
  const topY = yL(floors);

  // plinth + ground finish
  B.box(MT.concreteDark, 0, P / 2, 0, Lx + 0.6, P, D + 0.6, { collide: true, tag: 'floor' });
  // where the ground falls away beside it, the foundation goes down to meet it
  const below = (lx, lz) => { const [x, y, z] = B.toWorld(lx, 0, lz); return y - G.terrain.h(x, z); };
  let drop = 0;
  for (let i = 0; i <= 60; i++) for (const q of [-1, 1]) {
    const u = i / 30 - 1;
    drop = Math.max(drop, below(u * (Lx / 2 + 0.4), q * (D / 2 + 0.4)), below(q * (Lx / 2 + 0.4), u * (D / 2 + 0.4)));
  }
  if (drop > 0.04) B.box(MT.concreteDark, 0, -(drop + 0.3) / 2, 0, Lx + 0.6, drop + 0.3, D + 0.6, { collide: true, tag: 'floor', cast: false });
  const bays = [];
  if (sL) bays.push({ bx0: x0, bx1: x0 + stairW, side: 'L', open: spec.stairs.left === 'open' });
  if (sR) bays.push({ bx0: xr1, bx1: x1, side: 'R' });

  const apron = [];
  for (let L = 0; L < floors; L++) {
    const y0 = yL(L);
    const rooms = spec.rooms[L] || spec.rooms[0];
    // ---- slabs ----
    if (L > 0) {
      B.box(MT.ceiling, 0, y0 - 0.11, (zFront + zf) / 2, Lx, 0.18, corW, { collide: true, tag: 'floor' });
      B.box(MT.ceiling, (xr0 + xr1) / 2, y0 - 0.11, (zf + zBack) / 2, roomsLen, 0.18, roomD, { collide: true, tag: 'floor' });
    }
    B.box(MT.corridorTile, 0, y0 + 0.005, (zFront + zf) / 2, Lx, 0.02, corW);
    B.box(MT.floorTile, (xr0 + xr1) / 2, y0 + 0.005, (zf + zBack) / 2, roomsLen, 0.02, roomD);
    if (L === 0) for (const b of bays) B.box(MT.corridorTile, (b.bx0 + b.bx1) / 2, y0 + 0.005, (zf + zBack) / 2, stairW, 0.02, roomD);

    // ---- corridor columns + railing ----
    const colXs = [x0 + 0.2, x1 - 0.2];
    let acc = xr0;
    colXs.push(acc);
    for (const w of colW) { acc += w; colXs.push(acc); }
    for (const cx of colXs) {
      B.box(mCol, cx, y0 + wallH / 2, zFront + 0.2, 0.36, wallH, 0.36, { collide: 'wall', cast: true });
    }
    if (L > 0) {
      B.box(spec.railMat || mPlain, 0, y0 + 0.5, zFront + 0.08, Lx, 1.0, 0.14, { collide: 'wall' });
      B.box(MT.white, 0, y0 + 1.03, zFront + 0.08, Lx + 0.04, 0.08, 0.22);
      // painted slab edge between floors (the yellow bands seen in the 2018 video)
      if (spec.trimMat) B.box(spec.trimMat, 0, y0 - 0.12, zFront + 0.02, Lx + 0.1, 0.3, 0.12);
      B.collider(0, y0 + 0.6, zFront + 0.08, Lx, 1.2, 0.2, { walkable: false });
      // end railings at the corridor ends
      B.box(mPlain, x0 + 0.07, y0 + 0.5, (zFront + zf) / 2, 0.14, 1.0, corW, { collide: 'wall' });
      B.box(mPlain, x1 - 0.07, y0 + 0.5, (zFront + zf) / 2, 0.14, 1.0, corW, { collide: 'wall' });
    }
    else for (const q of [-1, 1]) { // a parapet where the corridor ends above a drop
      if (below(q * (Lx / 2 + 0.4), (zFront + zf) / 2) > 0.8) B.box(mPlain, q * (Lx / 2 - 0.12), y0 + 0.5, (zFront + zf) / 2 + 0.19, 0.14, 1.0, corW - 0.38, { collide: 'wall' });
    }
    // back exterior columns
    for (const cx of [x0 + 0.15, x1 - 0.15]) B.box(mCol, cx, y0 + wallH / 2, zBack - 0.15, 0.3, wallH, 0.3);

    // ---- rooms ----
    let rx0 = xr0;
    const corrNodes = [];
    rooms.forEach((room, i) => {
      const w = widthsAt(L)[i], rx1 = rx0 + w, cx = (rx0 + rx1) / 2, cz = (zf + zBack) / 2;
      if (room.type === 'open') {
        // open ground under the building, beside an open flight of stairs:
        // floor, columns and beams only (the next room's wall closes one side)
        for (const px of [rx0, cx]) B.box(mCol, px, y0 + wallH / 2, zBack - 0.18, 0.36, wallH, 0.36, { collide: 'wall', cast: true });
        for (const px of [rx0 + 0.15, cx]) B.box(mPlain, px, y0 + wallH - 0.2, cz, 0.3, 0.4, roomD);
        B.box(mPlain, (rx0 - stairW + rx1) / 2, y0 + wallH - 0.22, zBack - 0.15, w + stairW, 0.44, 0.3);
        B.box(MT.corridorTile, cx, y0 + 0.006, cz, w, 0.02, roomD);
        const at = (lx, lz) => { const [x, , z] = B.toWorld(lx, 0, lz); return nav.addAt(x, y0 + B.frameGround(), z, null, 'corr'); };
        const pc = at(cx, zFront + corW / 2 + 0.2), pm = at(cx - 1, cz);
        const [bx, , bz] = B.toWorld(cx - 1.8, 0, zBack + 1.6);
        const pb = nav.add(bx, 0, bz, null, 'apron');
        nav.chain([pc, pm, pb]);
        corrNodes.push({ x: cx, id: pc });
        bld.open = { rx0, rx1, L, back: pb, mid: pm };
        rx0 = rx1;
        return;
      }
      if (room.type === 'under') {
        // open ground under a building on columns; `benches`: rows of them, facing the front
        const last = i === rooms.length - 1;
        for (const px of last ? [rx0, cx, rx1 - 0.18] : [rx0, cx]) B.box(mCol, px, y0 + wallH / 2, zBack - 0.18, 0.36, wallH, 0.36, { collide: 'wall', cast: true });
        for (const px of last ? [cx, rx1 - 0.15] : [cx]) B.box(mPlain, px, y0 + wallH - 0.2, cz, 0.3, 0.4, roomD);
        B.box(mPlain, cx, y0 + wallH - 0.22, zBack - 0.15, w, 0.44, 0.3);
        if (i === 0 && sL) B.box(mPlain, rx0, y0 + wallH / 2, cz, 0.15, wallH, roomD, { collide: 'wall' }); // (the side of the stairs)
        else B.box(mPlain, rx0, y0 + wallH - 0.2, cz, 0.3, 0.4, roomD);
        const at = (lx, lz) => { const [x, , z] = B.toWorld(lx, 0, lz); return nav.addAt(x, y0 + B.frameGround(), z, null, 'corr'); };
        const px = rx0 + 2.4, pc = at(px, zFront + corW / 2 + 0.2), pm = at(px, cz);
        const [bx, , bz] = B.toWorld(px, 0, zBack + 1.6), [ax, , az] = B.toWorld(px, 0, zFront - 1.6);
        const pb = nav.add(bx, 0, bz, null, 'apron'), pa = nav.add(ax, 0, az, null, 'apron');
        nav.chain([pa, pc, pm, pb]);
        corrNodes.push({ x: px, id: pc });
        apron.push({ x: px, id: pa });
        if (room.benches) {
          const rec = {
            id: `${spec.id}-under${i}`, name: 'ใต้' + spec.name, label: 'ใต้' + spec.name, type: 'yard', building: spec.id, buildingName: spec.name, floor: 0, seats: [], teacher: null, nodes: { corr: pc, door: pc, center: pm },
            bounds: { x: 0, z: 0, hx: w / 2 - 0.1, hz: roomD / 2 - 0.1, rot: spec.rot, y0: y0 + B.frameGround(), y1: y0 + wallH + B.frameGround() }, center: B.toWorld(px, y0, cz)
          };
          [rec.bounds.x, , rec.bounds.z] = B.toWorld(cx, 0, cz);
          for (let k = 0; k < 4; k++) {
            const lz = zf + 1.1 + k * 1.65;
            bench(B, rx0 + 5.8, y0, lz, 0, 3.0);
            for (const q of [-0.9, 0, 0.9]) rec.seats.push(seatRecord(B, rx0 + 5.8 + q, y0, lz, Math.PI));
          }
          world.rooms.set(rec.id, rec);
        }
        rx0 = rx1;
        return;
      }
      if (room.type === 'passage') {
        // open breezeway through the ground floor (front to back), side walls only
        B.box(mPlain, rx0, y0 + wallH / 2, cz, 0.15, wallH, roomD, { collide: 'wall' });
        if (i === rooms.length - 1) B.box(mPlain, rx1, y0 + wallH / 2, cz, 0.15, wallH, roomD, { collide: 'wall' });
        B.box(MT.corridorTile, cx, y0 + 0.006, cz, w, 0.02, roomD);
        const [px, , pz] = B.toWorld(cx, 0, zFront + corW / 2 + 0.2);
        const pc = nav.addAt(px, y0 + B.frameGround(), pz, null, 'corr');
        const [mx, , mz] = B.toWorld(cx, 0, cz);
        const pm = nav.addAt(mx, y0 + B.frameGround(), mz, null, 'corr');
        const [bx, , bz] = B.toWorld(cx, 0, zBack + 1.6);
        const pb = nav.add(bx, 0, bz, null, 'apron');
        nav.chain([pc, pm, pb]);
        corrNodes.push({ x: cx, id: pc });
        if (!bld.passages) bld.passages = [];
        bld.passages.push({ rx0, rx1, L, back: pb });
        rx0 = rx1;
        return;
      }
      const doorX0 = rx1 - 1.5, doorX1 = rx1 - 0.4, doorC = (doorX0 + doorX1) / 2;
      // front wall (corridor side) with door gap
      const fz = zf + 0.075;
      const lenA = doorX0 - rx0;
      const nWin = Math.max(1, Math.round(lenA / 3.2));
      B.box(room.type === 'toilet' ? mPlain : mWin, (rx0 + doorX0) / 2, y0 + wallH / 2, fz, lenA, wallH, 0.15, { collide: 'wall', uv: [lenA / nWin, 3.2] });
      B.box(mPlain, (doorX1 + rx1) / 2, y0 + wallH / 2, fz, rx1 - doorX1, wallH, 0.15, { collide: 'wall' });
      B.box(mPlain, doorC, y0 + 2.25 + (wallH - 2.25) / 2, fz, doorX1 - doorX0, wallH - 2.25, 0.15, { collide: 'wall' });
      B.box(MT.woodDark, doorC, y0 + 2.2, fz, doorX1 - doorX0 + 0.1, 0.1, 0.2);
      // back wall (exterior)
      const nB = Math.max(1, Math.round(w / 3.4));
      B.box(room.type === 'toilet' ? mVent : mWin, cx, y0 + wallH / 2, zBack - 0.075, w, wallH, 0.15, { collide: 'wall', uv: [w / nB, 3.2] });
      // left partition (room boundary)
      B.box(mPlain, rx0, y0 + wallH / 2, cz, 0.15, wallH, roomD, { collide: 'wall' });
      if (i === rooms.length - 1) B.box(mPlain, rx1, y0 + wallH / 2, cz, 0.15, wallH, roomD, { collide: 'wall' });
      // door sign (a big navy name board for rooms like the library)
      if (room.bigSign) B.plane(signMat(room.bigSign[0], { bg: '#1b2a6b', fg: '#ffffff', w: 768, h: 224, sub: room.bigSign[1] || '', border: '#e6e6f0' }), doorC - 0.8, y0 + 2.75, zf - 0.03, 3.0, 0.88, { rot: Math.PI });
      else if (room.name) B.plane(signMat(room.name, spec.signStyle || { bg: '#1338a8', fg: '#fff', w: 384, h: 96, border: '#ffd21f' }), doorC, y0 + 2.55, zf - 0.02, 1.2, 0.3, { rot: Math.PI });
      if (L === 0 && spec.shoeRacks && !['toilet', 'library', 'store'].includes(room.type || 'class')) shoeRack(B, doorX0 - 0.75, y0, zf - 0.22, Math.PI);
      // interior
      const rid = room.id || `${spec.id}-${L}-${i}`;
      const rec = {
        id: rid, name: room.name || '', label: room.label || room.name || '', type: room.type || 'class', building: spec.id, buildingName: spec.name, floor: L,
        seats: [], teacher: null, nodes: {},
        bounds: { x: 0, z: 0, hx: w / 2 - 0.1, hz: roomD / 2 - 0.1, rot: spec.rot, y0: y0 + B.frameGround(), y1: y0 + wallH + B.frameGround() }
      };
      [rec.bounds.x, , rec.bounds.z] = B.toWorld(cx, 0, cz);
      rec.center = B.toWorld(cx, y0, cz);
      furnishRoom(B, rec, room, rx0, rx1, zf, zBack, y0, wallH);
      world.rooms.set(rid, rec);
      bld.rooms.push(rec);
      // nav: corridor node in front of door, inner door node, centre node
      const [ncx, , ncz] = B.toWorld(doorC, 0, zFront + corW / 2 + 0.2);
      const cn = nav.addAt(ncx, y0 + B.frameGround(), ncz, null, 'corr');
      const [dix, , diz] = B.toWorld(doorC, 0, zf + 0.7);
      const di = nav.addAt(dix, y0 + B.frameGround(), diz, null, 'door');
      const [rcx, , rcz] = B.toWorld(cx + 0.4, 0, cz);
      const rc = nav.addAt(rcx, y0 + B.frameGround(), rcz, 'room:' + rid, 'room');
      nav.chain([cn, di, rc]);
      rec.nodes = { corr: cn, door: di, center: rc };
      corrNodes.push({ x: doorC, id: cn });
      if (L === 0) {
        const [ax, , az] = B.toWorld(doorC, 0, zFront - 1.6);
        const an = nav.add(ax, 0, az, null, 'apron');
        nav.link(an, cn);
        apron.push({ x: doorC, id: an });
      }
      rx0 = rx1;
    });

    // ---- stair bays ----
    for (const b of bays) {
      const bc = (b.bx0 + b.bx1) / 2;
      const laneA = b.side === 'L' ? (b.bx0 + bc) / 2 : (bc + b.bx1) / 2;
      const laneB = b.side === 'L' ? (bc + b.bx1) / 2 : (b.bx0 + bc) / 2;
      const laneW = stairW / 2 - 0.25;
      const zL = b.open ? zB + 1.6 : zBack; // the landing stops short: a toilet stands behind the stairs
      const [fx, , fz2] = B.toWorld(bc, 0, zFront + corW / 2 + 0.2);
      const F = nav.addAt(fx, y0 + B.frameGround(), fz2, null, 'corr');
      corrNodes.push({ x: bc, id: F });
      b['F' + L] = F;
      if (L === 0) {
        const [ax, , az] = B.toWorld(bc, 0, zFront - 1.6);
        const an = nav.add(ax, 0, az, null, 'apron');
        nav.link(an, F);
        apron.push({ x: bc, id: an });
      }
      // outer + back walls of the bay
      const outerX = b.side === 'L' ? b.bx0 + 0.075 : b.bx1 - 0.075;
      B.box(spec.endMat || mVent, outerX, y0 + wallH / 2, (zf + zBack) / 2, 0.15, wallH, roomD, { collide: 'wall', uv: [3.7, 3.2] });
      if (spec.endMat) B.box(spec.endMat, outerX, y0 + H - 0.1, (zf + zBack) / 2, 0.15, 0.2, roomD);
      if (!b.open) B.box(mVent, bc, y0 + wallH / 2, zBack - 0.075, stairW, wallH, 0.15, { collide: 'wall', uv: [3.8, 3.2] });
      else {
        if (L > 0) {
          B.box(mWin, bc, y0 + wallH / 2, zBack - 0.075, stairW, wallH, 0.15, { collide: 'wall', uv: [3.8, 3.2] });
          B.box(MT.ceiling, bc, y0 - 0.11, (zL + zBack) / 2, stairW, 0.18, zBack - zL, { collide: true, tag: 'floor' });
        }
        B.box(mPlain, bc, y0 + H / 2, zL + 0.075, stairW, H, 0.15, { collide: 'wall' });
        if (L === 0) stairToilet(B, spec, bld, b, { y0, wallH, zL, zBack, mPlain, mVent });
      }
      // central dividing wall between the two flights
      B.box(mPlain, bc, y0 + H / 2, (zf + zB) / 2, 0.14, H, zB - zf, { collide: 'wall' });
      if (L < floors - 1) {
        const rise = H / 20, tread = 0.28;
        // flight A: lane A, from zf up to zB (+z), y0 -> y0 + H/2
        for (let s = 0; s < 10; s++) {
          const top = y0 + (s + 1) * rise;
          B.box(MT.corridorTile, laneA, top - 0.175, zf + (s + 0.5) * tread, laneW, 0.35, tread, { collide: true, tag: 'stair', cast: false });
        }
        // mid landing
        const my = y0 + H / 2;
        B.box(MT.corridorTile, bc, my - 0.1, (zB + zL) / 2, stairW - 0.2, 0.2, zL - zB, { collide: true, tag: 'floor' });
        // flight B: lane B, from zB back down to zf (-z) rising to next floor
        for (let s = 0; s < 10; s++) {
          const top = my + (s + 1) * rise;
          B.box(MT.corridorTile, laneB, top - 0.175, zB - (s + 0.5) * tread, laneW, 0.35, tread, { collide: true, tag: 'stair', cast: false });
        }
        if (b.open) {
          // seen from the side: a closed string wall with a black steel railing on it
          const ex = b.bx1 - 0.07, end = zf + 0.02;
          for (let s = 0; s < 10; s++) {
            const top = my + (s + 1) * rise, z = zB - (s + 0.5) * tread;
            B.box(mPlain, ex, (y0 + top) / 2, z, 0.12, top - y0, tread, { collide: 'wall' });
            B.collider(ex, top + 0.5, z, 0.1, 1.0, tread, { walkable: false });
            if (s % 2 === 0) B.box(MT.black, ex, top + 0.5, z, 0.04, 1.0, 0.04);
          }
          B.box(mPlain, ex, (y0 + my) / 2, (zB + zL) / 2, 0.12, my - y0, zL - zB, { collide: 'wall' });
          B.collider(ex, my + 0.5, (zB + zL) / 2, 0.1, 1.0, zL - zB, { walkable: false });
          for (const q of [0.5, 1.0]) {
            B.geo(MT.black, beamGeo([ex, my + q, zB], [ex, y0 + H + q, end], 0.05, 0.05), { lx: 0, ly: 0, lz: 0 });
            B.box(MT.black, ex, my + q, (zB + zL) / 2, 0.05, 0.05, zL - zB);
          }
        }
        // keep ground lane B clear from walking under the flight
        if (L === 0) B.box(MT.potGreen, laneB, 0.3 + 0.45, zf + 0.6, laneW, 0.9, 0.3, { collide: 'wall' });
        // nav for the stairs
        const [abx, , abz] = B.toWorld(laneA, 0, zf - 0.5);
        const [atx, , atz] = B.toWorld(laneA, 0, zB - 0.3);
        const [mx, , mz] = B.toWorld(bc, 0, zB + (b.open ? 0.8 : 1.0));
        const [bbx, , bbz] = B.toWorld(laneB, 0, zB - 0.3);
        const [btx, , btz] = B.toWorld(laneB, 0, zf - 0.5);
        const n1 = nav.addAt(abx, y0 + B.frameGround(), abz, null, 'stair');
        const n2 = nav.addAt(atx, my + B.frameGround(), atz, null, 'stair');
        const n3 = nav.addAt(mx, my + B.frameGround(), mz, null, 'stair');
        const n4 = nav.addAt(bbx, my + rise + B.frameGround(), bbz, null, 'stair');
        const n5 = nav.addAt(btx, y0 + H + B.frameGround(), btz, null, 'stair');
        nav.chain([F, n1, n2, n3, n4, n5]);
        b['up' + L] = n5;
      } else if (floors > 1) {
        // top floor: guard rail across the up-lane opening
        B.box(mPlain, laneA, y0 + 0.5, zf + 0.05, laneW + 0.2, 1.0, 0.12, { collide: 'wall' });
      }
      if (L > 0 && b['up' + (L - 1)] != null) nav.link(b['up' + (L - 1)], F);
    }

    // chain corridor nodes along x
    corrNodes.sort((a, b) => a.x - b.x);
    nav.chain(corrNodes.map((c) => c.id));

    // ceiling lights/fans in corridor
    if (spec.banner && L === floors - 1 && floors > 1) {
      B.plane(signMat(spec.banner, { bg: '#1338a8', fg: '#ffd21f', w: 1024, h: 96, border: '#ffffff' }), 0, y0 + 0.55, zFront - 0.02, Math.min(Lx - 8, 30), 0.7, { rot: Math.PI });
    }
  }
  apron.sort((a, b) => a.x - b.x);
  nav.chain(apron.map((a) => a.id));
  bld.apron = apron.map((a) => a.id);

  // ---- roof ----
  B.box(MT.ceiling, 0, topY - 0.1, 0, Lx, 0.2, D, { collide: true, tag: 'roof' });
  B.box(spec.bandMat || MT.white, 0, topY + 0.15 + (spec.bandMat ? 0.1 : 0), 0, Lx + 0.3, spec.bandMat ? 0.5 : 0.3, D + 0.3);
  const rTop = topY + (spec.bandMat ? 0.5 : 0.3);
  if (spec.roofType === 'thai') {
    // Thai hip-and-gable roof (จั่วผสมปั้นหยา) with white bargeboards
    const rh = spec.roofH ?? 4.2, ow = Lx + 2.6, od = D + 2.6;
    const tr = thaiRoofGeo(ow, od, rh, 1.2, Math.min(4.5, D * 0.45));
    B.geo(spec.roofMat || MT.roofMaroonTile, tr.roof, { lx: 0, ly: rTop, lz: 0, cast: true });
    B.geo(spec.gableMat || MT.turquoise, tr.gables, { lx: 0, ly: rTop, lz: 0 });
    for (const [x, [y0r, z0r], [y1r, z1r]] of tr.rakes) {
      const sx = Math.sign(x) * 0.08;
      B.geo(MT.white, beamGeo([x + sx, y0r + 0.1, z0r * 1.04], [x + sx, y1r + 0.35, z1r], 0.16, 0.32), { lx: 0, ly: rTop, lz: 0 });
    }
    B.geo(MT.white, beamGeo([-ow / 2 + tr.r, rh + 0.05, 0], [ow / 2 - tr.r, rh + 0.05, 0], 0.22, 0.22), { lx: 0, ly: rTop, lz: 0 });
    // ช่อฟ้า-like finials at the gable peaks
    for (const sx of [-1, 1]) B.geo(MT.gold, new THREE.ConeGeometry(0.12, 0.9, 6), { lx: sx * (ow / 2 - tr.r) + sx * 0.1, ly: rTop + rh + 0.55, lz: 0 });
  } else {
    const ov = spec.overhang ?? 0.9, rw = Lx + 2 * ov, rd = D + 2 * ov, rh = spec.roofH ?? 2.4;
    const roofGeo = (spec.roofType === 'gable' ? gableRoofGeo : hipRoofGeo)(rw, rd, rh, 1.6);
    B.geo(spec.roofMat || MT.roofTeal, roofGeo, { lx: 0, ly: rTop, lz: 0, cast: true });
    if (ov > 1.2) B.box(MT.white, 0, rTop - 0.04, 0, rw - 0.3, 0.06, rd - 0.3); // deep white soffit under the eaves
    if (spec.solar && spec.roofType === 'gable') {
      const slen = Math.hypot(rh, rd / 2);
      for (const side of [-1, 1]) {
        const pg = new THREE.PlaneGeometry(rw - 2.4, slen - 1.2);
        pg.rotateX(side < 0 ? Math.atan2(-(rd / 2), -rh) : -Math.atan2(-(rd / 2), -rh) - Math.PI);
        B.geo(MT.solar, pg, { lx: 0, ly: rTop + rh / 2 + 0.08, lz: side * rd / 4, cast: false });
      }
    }
  }
  if (spec.emblem) {
    // school emblem high on both end walls
    B.plane(MT.emblem, x0 - 0.02, topY - 1.0, (zf + zBack) / 2, 1.7, 1.7, { rot: -Math.PI / 2 });
    B.plane(MT.emblem, x1 + 0.02, topY - 1.0, (zf + zBack) / 2, 1.7, 1.7, { rot: Math.PI / 2 });
  }
  // building name plate on the end wall
  if (spec.name) {
    const endX = sL ? x0 - 0.01 : x0 - 0.01, ny = spec.emblem ? topY - 2.35 : topY - 1.0;
    B.plane(signMat(spec.name, { bg: '#ffd21f', fg: '#1338a8', w: 512, h: 128, border: '#1338a8' }), endX, ny, spec.emblem ? (zf + zBack) / 2 : 0, 3.6, 0.9, { rot: -Math.PI / 2 });
    B.plane(signMat(spec.name, { bg: '#ffd21f', fg: '#1338a8', w: 512, h: 128, border: '#1338a8' }), x1 + 0.01, ny, spec.emblem ? (zf + zBack) / 2 : 0, 3.6, 0.9, { rot: Math.PI / 2 });
    if (spec.frontSign) B.plane(signMat(spec.name, { bg: '#1338a8', fg: '#ffd21f', w: 768, h: 128, border: '#ffd21f' }), 0, topY + 0.15 + (spec.bandMat ? 0.1 : 0), zFront - 0.17, Math.min(10, Lx * 0.4), 0.48, { rot: Math.PI });
  }
  B.chunkOverride = null;
  bld.geom = { Lx, D, x0, x1, xr0, xr1, zFront, zf, zBack, H, P, floors, widths, topY, rTop };
  return bld;
}

// The toilet behind an open flight of stairs (อาคาร 1, user's photo): a wall of
// vent blocks set back from the front, door on the open ground beside it.
function stairToilet(B, spec, bld, b, { y0, wallH, zL, zBack, mPlain, mVent }) {
  const nav = G.world.nav, bc = (b.bx0 + b.bx1) / 2, w = b.bx1 - b.bx0;
  const zi = zL + 0.15, zT = zBack - 1.6, d0 = zi + 0.25, d1 = d0 + 1.0, sx = b.bx1 - 0.075;
  B.box(mVent, bc, y0 + wallH / 2, zT - 0.075, w, wallH, 0.15, { collide: 'wall', uv: [3.8, 3.2] });
  B.box(mPlain, sx, y0 + wallH / 2, (zi + d0) / 2, 0.15, wallH, d0 - zi, { collide: 'wall' });
  B.box(mPlain, sx, y0 + wallH / 2, (d1 + zT) / 2, 0.15, wallH, zT - d1, { collide: 'wall' });
  B.box(mPlain, sx, y0 + 2.15 + (wallH - 2.15) / 2, (d0 + d1) / 2, 0.15, wallH - 2.15, 1.0, { collide: 'wall' });
  B.plane(signMat('ห้องน้ำ', { bg: '#1338a8', fg: '#fff', w: 256, h: 96, border: '#ffd21f' }), b.bx1 + 0.01, y0 + 2.4, (d0 + d1) / 2, 0.9, 0.34, { rot: Math.PI / 2 });
  B.box(MT.floorTile, bc, y0 + 0.012, (zi + zT) / 2, w - 0.15, 0.02, zT - zi);
  toiletStalls(B, bc, y0, zT - 0.85, Math.PI, 3, 1.15, 1.3);
  sink(B, bc - 0.75, y0, zi + 0.32, 0, 2);
  const rec = {
    id: 'toiletM', name: 'ห้องน้ำ', label: 'ห้องน้ำ', type: 'toilet', building: spec.id, buildingName: spec.name, floor: 0, seats: [], teacher: null, nodes: {},
    bounds: { x: 0, z: 0, hx: w / 2 - 0.1, hz: (zT - zi) / 2 - 0.1, rot: spec.rot, y0: y0 + B.frameGround(), y1: y0 + wallH + B.frameGround() }
  };
  [rec.bounds.x, , rec.bounds.z] = B.toWorld(bc, 0, (zi + zT) / 2);
  const dz = (d0 + d1) / 2, at = (lx, name, tag) => { const [x, , z] = B.toWorld(lx, 0, dz); return nav.addAt(x, y0 + B.frameGround(), z, name, tag); };
  const o = at(b.bx1 + 0.7, null, 'corr'), i = at(b.bx1 - 0.55, null, 'door'), c = at(bc + 0.55, 'room:toiletM', 'room');
  nav.chain([bld.open.mid, o, i, c]);
  rec.nodes = { corr: o, door: i, center: c };
  rec.center = B.toWorld(bc + 0.55, y0, dz);
  G.world.rooms.set(rec.id, rec);
  bld.rooms.push(rec);
}

// split air-conditioner over the back windows (the condenser hangs outside)
function airCon(B, x, y, z) {
  B.box(MT.white, x, y, z - 0.13, 0.95, 0.3, 0.22);
  B.box(MT.darkGray, x, y - 0.13, z - 0.245, 0.8, 0.03, 0.01);
}

// ---------------------------------------------------------- furnishing ----
function furnishRoom(B, rec, room, rx0, rx1, zf, zBack, y0, wallH) {
  const cx = (rx0 + rx1) / 2, cz = (zf + zBack) / 2;
  const type = room.type || 'class';
  const ceil = y0 + wallH;
  const fans = () => { ceilingFan(B, cx - 1.8, ceil, cz); ceilingFan(B, cx + 1.8, ceil, cz); };
  if (type === 'class') {
    // board on the left partition, students face -x
    B.box(MT.woodDark, rx0 + 0.1, y0 + 1.55, cz, 0.06, 1.3, 4.2);
    B.plane(Math.random() < 0.5 ? MT.board : MT.whiteboard, rx0 + 0.14, y0 + 1.55, cz, 4.0, 1.2, { rot: Math.PI / 2 });
    B.plane(MT.emblem, rx0 + 0.14, y0 + 2.6, cz, 0.6, 0.6, { rot: Math.PI / 2 });
    flagStand(B, rx0 + 0.5, y0, zBack - 0.6, Math.PI / 2);
    if (room.own) { officeDesk(B, rx0 + 1.4, y0, cz + 1.6, Math.PI / 2); rec.desk = seatRecord(B, rx0 + 0.75, y0, cz + 1.6, Math.PI / 2); }
    else teacherDesk(B, rx0 + 1.4, y0, cz + 1.6, Math.PI / 2);
    rec.teacher = seatRecord(B, rx0 + 1.2, y0, cz, Math.PI / 2);
    const rows = Math.max(3, Math.floor((rx1 - rx0 - 2.6) / 0.95));
    for (let r = 0; r < rows; r++) for (let c = 0; c < 5; c++) {
      const dx = rx0 + 2.6 + r * 0.95, dz = zf + 1.0 + c * 1.25;
      if (dz > zBack - 0.6 || (c === 0 && dx > rx1 - 1.5)) continue; // (keep the doorway clear)
      studentDesk(B, dx, y0, dz, -Math.PI / 2);
      rec.seats.push(seatRecord(B, dx + 0.48, y0, dz, -Math.PI / 2));
    }
    // timetable + poster on back partition
    B.plane(texMat('tt', T.poster('ตารางเรียน', '#7ed957', ['คาบ 1  08:20', 'คาบ 2  09:10', 'คาบ 3  10:10', 'คาบ 4  11:00', 'พักเที่ยง 11:50'])), rx1 - 0.09, y0 + 1.6, cz, 0.9, 1.25, { rot: -Math.PI / 2 });
    fans();
  } else if (type === 'office' || type === 'teachers') {
    const n = type === 'teachers' ? 6 : 4;
    const cols = rx1 - rx0 < 7.4 ? 2 : 3;
    for (let i = 0; i < Math.min(n, cols * 2); i++) {
      const dx = rx0 + 1.4 + (i % cols) * 2.2, dz = zf + 1.6 + Math.floor(i / cols) * (zBack - zf > 8.5 ? 3.8 : 2.6);
      officeDesk(B, dx, y0, dz, Math.PI);
      rec.seats.push(seatRecord(B, dx, y0, dz + 0.65, Math.PI));
    }
    cabinet(B, rx1 - 0.5, y0, zBack - 0.5, Math.PI);
    cabinet(B, rx1 - 1.5, y0, zBack - 0.5, Math.PI);
    shelf(B, rx0 + 1.2, y0, zBack - 0.3, Math.PI, 2, 2);
    pottedPlant(B, rx1 - 0.5, y0, zf + 0.6);
    fans();
  } else if (type === 'director') {
    officeDesk(B, cx, y0, zBack - 1.6, 0);
    rec.seats.push(seatRecord(B, cx, y0, zBack - 1.0, Math.PI));
    sofaSet(B, cx - 1.6, y0, zf + 1.4, 0);
    if (rec.id === 'deputy') { // a bench by the wall, where ลุงยาม rests
      bench(B, rx0 + 0.5, y0, cz + 0.6, Math.PI / 2, 1.8);
      rec.seats.push(seatRecord(B, rx0 + 0.5, y0, cz + 0.6, Math.PI / 2));
    }
    flagStand(B, rx0 + 0.6, y0, zBack - 0.5, 0);
    flagStand(B, rx1 - 0.6, y0, zBack - 0.5, 0);
    B.plane(MT.emblem, cx, y0 + 2.3, zBack - 0.09, 0.9, 0.9, { rot: Math.PI });
    cabinet(B, rx1 - 0.35, y0, cz + 0.5, -Math.PI / 2); // against the side wall, clear of the door
    fans();
  } else if (type === 'discipline') {
    officeDesk(B, cx, y0, zBack - 1.8, 0, false);
    rec.seats.push(seatRecord(B, cx, y0, zBack - 1.2, Math.PI));
    bench(B, cx, y0, zf + 1.4, 0, 2.4);
    B.plane(texMat('rules', T.poster('กฎระเบียบ ม.ป.', '#e5383b', ['แต่งกายให้ถูกระเบียบ', 'ไม่ขับรถในโรงเรียน', 'ไม่หนีเรียน', 'เคารพครู', 'รักษาความสะอาด'])), cx, y0 + 1.6, zBack - 0.09, 1.2, 1.7, { rot: Math.PI });
    fans();
  } else if (type === 'library') {
    for (let i = 0; i < Math.floor((rx1 - rx0 - 0.6) / 2.1); i++) shelf(B, rx0 + 1.3 + i * 2.1, y0, zBack - 0.3, Math.PI, 2, 2.1);
    shelf(B, rx0 + 0.3, y0, cz, Math.PI / 2, 3, 2.1);
    for (let i = 0; i < 2; i++) {
      const tx = cx - 1.5 + i * 3, tz = cz - 0.4;
      B.box(MT.wood, tx, y0 + 0.74, tz, 2.0, 0.05, 1.0, { collide: true });
      B.box(MT.metal, tx, y0 + 0.37, tz, 1.8, 0.7, 0.05);
      rec.seats.push(seatRecord(B, tx - 0.5, y0, tz - 0.8, 0), seatRecord(B, tx + 0.5, y0, tz + 0.8, Math.PI));
    }
    if (rx1 - rx0 > 14) for (const tx of [cx - 4.6, cx + 4.6]) { // a big library: more tables, and shelves standing across the room
      const tz = cz - 0.4;
      B.box(MT.wood, tx, y0 + 0.74, tz, 2.0, 0.05, 1.0, { collide: true });
      B.box(MT.metal, tx, y0 + 0.37, tz, 1.8, 0.7, 0.05);
      rec.seats.push(seatRecord(B, tx - 0.5, y0, tz - 0.8, 0), seatRecord(B, tx + 0.5, y0, tz + 0.8, Math.PI));
    }
    if (room.desk) {
      // the librarian's desk, facing the door
      officeDesk(B, rx1 - 2.4, y0, zBack - 2.3, Math.PI);
      B.plane(signMat('บรรณารักษ์', { bg: '#1b2a6b', fg: '#fff', w: 320, h: 80, border: '#e6e6f0' }), rx1 - 2.4, y0 + 0.5, zBack - 2.63, 0.9, 0.22, { rot: Math.PI });
      rec.desk = seatRecord(B, rx1 - 2.4, y0, zBack - 1.65, Math.PI);
    }
    B.plane(signMat('เงียบ ๆ นะ', { bg: '#fff', fg: '#c0392b', w: 256, h: 96 }), cx, y0 + 2.4, zBack - 0.09, 1.0, 0.36, { rot: Math.PI });
    fans();
  } else if (type === 'lab') {
    for (let i = 0; i < 3; i++) labBench(B, rx0 + 2.2 + i * 2.2, y0, cz, Math.PI / 2, 3);
    for (const dz of [0, -1, 1]) for (let i = 0; i < 3; i++) {
      const sx = rx0 + 2.2 + i * 2.2 + 0.85;
      rec.seats.push(seatRecord(B, sx, y0, cz + dz, -Math.PI / 2));
      B.cylinder(MT.wood, sx, y0 + 0.21, cz + dz, 0.16, 0.17, 0.42, 10);
    }
    rec.teacher = seatRecord(B, rx0 + 0.8, y0, cz, Math.PI / 2);
    if (room.own) { officeDesk(B, rx0 + 1.4, y0, cz + 2.6, Math.PI / 2, false); rec.desk = seatRecord(B, rx0 + 0.75, y0, cz + 2.6, Math.PI / 2); }
    cabinet(B, rx1 - 0.5, y0, zBack - 0.5, Math.PI);
    B.box(MT.white, rx0 + 0.1, y0 + 1.55, cz, 0.06, 1.2, 3.6);
    B.plane(MT.whiteboard, rx0 + 0.14, y0 + 1.55, cz, 3.4, 1.1, { rot: Math.PI / 2 });
    fans();
  } else if (type === 'computer') {
    // three rows of four, the middle of the room left free; the teacher's desk by the wall
    const dc = cx + 0.7;
    for (const dz of [2.0, 3.7, 6.3]) {
      computerDesk(B, dc, y0, zf + dz, 0, 4.8, 4);
      for (let i = 0; i < 4; i++) rec.seats.push(seatRecord(B, dc + (i - 1.5) * 1.2, y0, zf + dz - 0.55, 0));
    }
    officeDesk(B, rx0 + 1.15, y0, zBack - 2.0, Math.PI / 2);
    rec.desk = seatRecord(B, rx0 + 0.5, y0, zBack - 2.0, Math.PI / 2);
    B.plane(signMat('ห้องคอมพิวเตอร์', { bg: '#0b1d4a', fg: '#7ed957', w: 512, h: 96 }), cx, y0 + 2.4, zBack - 0.09, 2.6, 0.5, { rot: Math.PI });
    fans();
  } else if (type === 'nurse') {
    const bz = zBack - 1.25; // beds along the back wall, the middle of the room stays free
    bed(B, rx0 + 1.2, y0, bz, 0);
    bed(B, rx0 + 2.8, y0, bz, 0);
    rec.beds = [1.2, 2.8].map((q) => ({ at: B.toWorld(rx0 + q, y0, bz - 1.35), bed: B.toWorld(rx0 + q, y0 + 0.62, bz + 0.75), h: B.frame.rot }));
    cabinet(B, rx1 - 0.6, y0, zBack - 0.5, Math.PI);
    B.plane(signMat('+', { bg: '#fff', fg: '#e5383b', w: 128, h: 128, border: '' }), rx1 - 0.09, y0 + 2.1, cz, 0.5, 0.5, { rot: -Math.PI / 2 });
    bench(B, rx0 + 0.5, y0, zf + 1.5, Math.PI / 2, 1.8);
    rec.seats.push(seatRecord(B, rx0 + 0.55, y0, zf + 1.2, Math.PI / 2), seatRecord(B, rx0 + 0.55, y0, zf + 1.9, Math.PI / 2));
    fans();
  } else if (type === 'music' && rec.id === 'dance') {
    // Thai dance room: practice floor, long mirror, headdress stand, teacher's desk
    const w = rx1 - rx0;
    B.box(MT.wood, cx + 0.6, y0 + 0.03, cz + 0.5, w - 3.2, 0.06, 3.2);
    B.box(MT.steel, cx + 0.6, y0 + 1.15, zBack - 0.12, w - 3.4, 1.7, 0.04);
    B.box(MT.white, cx + 0.6, y0 + 1.15, zBack - 0.15, w - 3.56, 1.56, 0.02);
    B.box(MT.wood, rx0 + 1.6, y0 + 0.37, zf + 2.0, 1.3, 0.74, 0.6, { collide: true });
    B.box(MT.wood, rx1 - 0.6, y0 + 0.45, zf + 3.0, 0.7, 0.9, 0.7, { collide: true });
    for (const [dy, r0, r1, h] of [[0.98, 0.15, 0.13, 0.16], [1.12, 0.12, 0.09, 0.12], [1.3, 0.07, 0.01, 0.26]]) B.cylinder(MT.gold || MT.yellow, rx1 - 0.6, y0 + dy, zf + 3.0, r1, r0, h, 12);
    rec.seats.push(seatRecord(B, rx0 + 1.6, y0, zf + 1.3, 0));
    for (let i = 0; i < 5; i++) rec.seats.push(seatRecord(B, rx0 + 2.9 + i * 0.75, y0, zf + 1.1, 0));
    for (const q of [[rx0 + 1.6, 1.3], ...[0, 1, 2, 3, 4].map((i) => [rx0 + 2.9 + i * 0.75, 1.1])]) B.cylinder(MT.red, q[0], y0 + 0.21, zf + q[1], 0.17, 0.19, 0.42, 10);
    B.plane(texMat('dance', T.poster('ห้องนาฏศิลป์', '#ff9ec7', ['รำไทย', 'โนรา', 'ตั้งวง · จีบ'])), rx1 - 1.0, y0 + 1.75, zBack - 0.09, 0.9, 1.2, { rot: Math.PI });
    fans();
  } else if (type === 'music') {
    for (let i = 0; i < 3; i++) B.cylinder(MT.red, cx - 1 + i * 0.7, y0 + 0.3, cz + 1.5, 0.28, 0.28, 0.5, 12, { collide: true });
    B.box(MT.black, cx + 1.5, y0 + 0.8, cz, 1.4, 0.12, 0.4, { collide: true });
    B.box(MT.white, cx + 1.5, y0 + 0.87, cz + 0.1, 1.3, 0.02, 0.15);
    for (const dx of [-0.55, 0.55]) B.box(MT.steel, cx + 1.5 + dx, y0 + 0.37, cz, 0.05, 0.74, 0.32);
    // the teacher plays behind the keyboard, facing two rows of stools
    rec.desk = seatRecord(B, cx + 1.5, y0, cz + 0.62, Math.PI);
    B.cylinder(MT.black, cx + 1.5, y0 + 0.21, cz + 0.62, 0.19, 0.19, 0.42, 10);
    for (let i = 0; i < 12; i++) {
      const sx = rx0 + 1.3 + (i % 6) * 0.9 + (i > 5 ? 0.3 : 0), sz = zf + (i > 5 ? 1.3 : 2.4);
      rec.seats.push(seatRecord(B, sx, y0, sz, 0)); B.cylinder(MT.red, sx, y0 + 0.21, sz, 0.17, 0.19, 0.42, 10);
    }
    B.plane(texMat('music', T.poster('ห้องดนตรี', '#ffd21f', ['♪ ♫ ♪', 'ดนตรีไทย', 'วงโยธวาทิต'])), cx, y0 + 1.7, zBack - 0.09, 1.0, 1.4, { rot: Math.PI });
    fans();
  } else if (type === 'toilet') {
    toiletStalls(B, cx, y0, zBack - 0.95, Math.PI, Math.max(2, Math.floor((rx1 - rx0 - 0.6) / 1.1)));
    sink(B, cx, y0, zf + 0.6, Math.PI, 3);
  } else if (type === 'shop') {
    B.box(MT.wood, cx, y0 + 0.5, zf + 1.6, rx1 - rx0 - 1.6, 1.0, 0.7, { collide: true });
    productShelf(B, cx - 1.6, y0, zBack - 0.4, Math.PI);
    productShelf(B, cx + 0.6, y0, zBack - 0.4, Math.PI);
    fridge(B, rx1 - 0.6, y0, zBack - 0.6, Math.PI);
    rec.seats.push(seatRecord(B, cx, y0, zf + 2.4, Math.PI));
    fans();
  } else if (type === 'workshop') {
    for (let i = 0; i < 2; i++) {
      B.box(MT.wood, cx - 1.6 + i * 3.2, y0 + 0.85, cz, 2.4, 0.08, 1.2, { collide: true });
      B.box(MT.metal, cx - 1.6 + i * 3.2, y0 + 0.42, cz, 2.2, 0.84, 1.0);
      rec.seats.push(seatRecord(B, cx - 1.6 + i * 3.2, y0, cz - 0.9, 0));
    }
    shelf(B, rx0 + 1.3, y0, zBack - 0.3, Math.PI, 2, 1.8);
    fans();
  } else if (type === 'store') {
    for (let i = 0; i < 6; i++) B.box(MT.wood, rx0 + 1 + (i % 3) * 1.1, y0 + 0.3 + Math.floor(i / 3) * 0.6, zBack - 0.8, 0.9, 0.55, 0.7, { collide: true });
  }
  if (room.ac) airCon(B, cx, ceil - 0.35, zBack - 0.15);
  rec.center = B.toWorld(cx, y0, cz);
}

// --------------------------------------------------------------- halls ----
// Open-sided hall (canteen / multipurpose dome). Ridge along the longer side.
export function hall(B, spec) {
  const { w, d } = spec;
  const P = spec.plinth ?? 0.25, eave = spec.eave ?? 5, roofH = spec.roofH ?? 3.2;
  const world = G.world, nav = world.nav;
  B.setFrame(spec.x, 0, spec.z, spec.rot || 0);
  B.chunkOverride = 'b:' + spec.id;
  world.buildings.push({ id: spec.id, name: spec.name, x: spec.x, z: spec.z, rot: spec.rot || 0, hx: w / 2, hz: d / 2, floors: 1, color: spec.mapColor || '#c98a6a', rooms: [] });
  B.box(MT.concreteDark, 0, P / 2, 0, w + 0.4, P, d + 0.4, { collide: true, tag: 'floor' });
  B.box(spec.floorMat || MT.hallFloor, 0, P + 0.005, 0, w, 0.02, d);
  // columns
  const nx = Math.max(2, Math.round(w / 5)), nz = Math.max(2, Math.round(d / 5));
  for (let i = 0; i <= nx; i++) for (const zz of [-d / 2 + 0.2, d / 2 - 0.2]) {
    B.box(spec.colMat || MT.white, -w / 2 + 0.2 + (i / nx) * (w - 0.4), P + eave / 2, zz, 0.4, eave, 0.4, { collide: 'wall', cast: true });
  }
  for (let j = 1; j < nz; j++) for (const xx of [-w / 2 + 0.2, w / 2 - 0.2]) {
    B.box(spec.colMat || MT.white, xx, P + eave / 2, -d / 2 + 0.2 + (j / nz) * (d - 0.4), 0.4, eave, 0.4, { collide: 'wall', cast: true });
  }
  // enclosed walls: yellow frame, blue corrugated panels, round windows
  const doorNodes = [];
  if (spec.enclosed) {
    const E = spec.enclosed;
    const sides = [
      { along: 'x', at: -d / 2 + 0.2, n: nx, rot: Math.PI, out: -1 },
      { along: 'x', at: d / 2 - 0.2, n: nx, rot: 0, out: 1 },
      { along: 'z', at: -w / 2 + 0.2, n: nz, rot: -Math.PI / 2, out: -1 },
      { along: 'z', at: w / 2 - 0.2, n: nz, rot: Math.PI / 2, out: 1 }
    ];
    const disc = new THREE.CircleGeometry(0.85, 24);
    for (const sd of sides) {
      const L = (sd.along === 'x' ? w : d) - 0.4;
      for (let i = 0; i < sd.n; i++) {
        const t0 = -L / 2 + (i / sd.n) * L, t1 = -L / 2 + ((i + 1) / sd.n) * L, tc = (t0 + t1) / 2, bw = t1 - t0 - 0.4;
        const door = E.door(sd, i);
        const put = (m, y, h, th, coll) => {
          if (sd.along === 'x') B.box(m, tc, y, sd.at, bw, h, th, coll ? { collide: 'wall' } : {});
          else B.box(m, sd.at, y, tc, th, h, bw, coll ? { collide: 'wall' } : {});
        };
        const lo = door ? 3.1 : 0;
        if (!door) put(MT.yellowPlain, P + 0.55, 1.1, 0.24, true);
        const p0 = door ? lo : 1.1, p1 = eave - 0.6;
        put(MT.cladBlue, P + (p0 + p1) / 2, p1 - p0, 0.12, !door);
        if (door) put(MT.yellowPlain, P + lo - 0.1, 0.2, 0.26, false);
        put(MT.yellowPlain, P + eave - 0.3, 0.6, 0.26, false);
        // round porthole in a yellow square on alternate bays
        if (!door && i % 2 === 1) {
          const off = sd.out * 0.14, y = P + eave - 2.0;
          const [lx, lz] = sd.along === 'x' ? [tc, sd.at + off] : [sd.at + off, tc];
          B.plane(MT.yellowPlain, lx, y, lz, 2.3, 2.3, { rot: sd.rot });
          const [qx, qz] = sd.along === 'x' ? [tc, sd.at + off * 1.15] : [sd.at + off * 1.15, tc];
          B.geo(MT.porthole, disc, { lx: qx, ly: y, lz: qz, rot: sd.rot });
        }
        if (door) {
          const [ox, oz] = sd.along === 'x' ? [tc, sd.at + sd.out * 2.2] : [sd.at + sd.out * 2.2, tc];
          const [ix, iz] = sd.along === 'x' ? [tc, sd.at - sd.out * 2.2] : [sd.at - sd.out * 2.2, tc];
          doorNodes.push({ out: B.toWorld(ox, 0, oz), in: B.toWorld(ix, 0, iz) });
        }
      }
    }
  }
  // a solid back wall behind the stalls (local -x), with doors and windows
  // outside: the canteen is an old blue row (user photo)
  if (spec.backWall) {
    const bw = spec.backWall, x0 = -w / 2 + 0.2, wm = bw.mat || MT.bluePlain;
    B.box(wm, x0, P + eave / 2, 0, 0.2, eave, d - 0.4, { collide: 'wall' });
    const nb = Math.max(2, Math.round(d / 4));
    for (let i = 0; i < nb; i++) {
      const z = -d / 2 + (i + 0.5) * (d / nb);
      if (i % 3 === 1) B.plane(i % 6 === 4 ? MT.doorYellow : MT.doorLightBlue, x0 - 0.11, P + 1.05, z, 1.0, 2.1, { rot: -Math.PI / 2 });
      else {
        B.plane(MT.porthole, x0 - 0.11, P + 1.55, z, 1.8, 1.1, { rot: -Math.PI / 2 });
        B.box(MT.white, x0 - 0.13, P + 0.98, z, 0.06, 0.06, 1.9);
      }
    }
    B.box(MT.white, x0 - 0.12, P + 0.15, 0, 0.04, 0.3, d - 0.4);
  }
  // eave beams
  B.box(MT.white, 0, P + eave + 0.2, -d / 2 + 0.2, w, 0.4, 0.3);
  B.box(MT.white, 0, P + eave + 0.2, d / 2 - 0.2, w, 0.4, 0.3);
  B.box(MT.white, -w / 2 + 0.2, P + eave + 0.2, 0, 0.3, 0.4, d);
  B.box(MT.white, w / 2 - 0.2, P + eave + 0.2, 0, 0.3, 0.4, d);
  // trusses
  const alongX = w >= d;
  const span = alongX ? d : w, len = alongX ? w : d;
  for (let i = 1; i < Math.round(len / 5); i++) {
    const t = -len / 2 + i * (len / Math.round(len / 5));
    if (alongX) B.box(MT.metal, t, P + eave + 0.45, 0, 0.12, 0.12, span);
    else B.box(MT.metal, 0, P + eave + 0.45, t, span, 0.12, 0.12);
  }
  // roof: two slopes, optional solar panels on one (solar: 2 → both)
  const rw = (alongX ? w : d) + 1.6, rd = (alongX ? d : w) + 1.6;
  const geo = gableRoofGeo(rw, rd, roofH, 1.6);
  B.geo(spec.roofMat || MT.roofGray, geo, { lx: 0, ly: P + eave + 0.4, lz: 0, rot: alongX ? 0 : Math.PI / 2, cast: true });
  if (spec.solar) {
    const slen = Math.hypot(roofH, rd / 2);
    const ry = alongX ? 0 : Math.PI / 2;
    for (const side of spec.solar === 2 ? [-1, 1] : [spec.solarSide || -1]) {
      // panel array lying on the slope that faces roof-local `side` z
      const pg = new THREE.PlaneGeometry(rw - 2.4, slen - 1.2);
      pg.rotateX(side < 0 ? Math.atan2(-(rd / 2), -roofH) : -Math.atan2(-(rd / 2), -roofH) - Math.PI);
      const off = side * rd / 4;
      B.geo(MT.solar, pg, { lx: off * Math.sin(ry), ly: P + eave + 0.4 + roofH / 2 + 0.08, lz: off * Math.cos(ry), rot: ry, cast: false });
    }
  }
  // nav: four corner-ish nodes + centre
  const ids = [];
  for (const [lx, lz] of [[-w / 2 + 2, -d / 2 + 2], [w / 2 - 2, -d / 2 + 2], [w / 2 - 2, d / 2 - 2], [-w / 2 + 2, d / 2 - 2], [0, 0]]) {
    const [x, , z] = B.toWorld(lx, 0, lz);
    ids.push(nav.addAt(x, P + B.frameGround(), z, ids.length === 4 ? 'room:' + spec.id : null, 'hall'));
  }
  nav.chain([ids[0], ids[1], ids[2], ids[3], ids[0]]);
  for (let i = 0; i < 4; i++) nav.link(ids[4], ids[i]);
  // doors of an enclosed hall: inside node → nearest hall node, outside node is an apron
  for (const dn of doorNodes) {
    const a = nav.addAt(dn.out[0], P + B.frameGround(), dn.out[2], null, 'apron');
    const b = nav.addAt(dn.in[0], P + B.frameGround(), dn.in[2], null, 'hall');
    nav.link(a, b);
    let best = ids[4], bd = Infinity;
    for (const id of ids) { const n = nav.nodes[id]; const dd = (n.x - dn.in[0]) ** 2 + (n.z - dn.in[2]) ** 2; if (dd < bd) { bd = dd; best = id; } }
    nav.link(b, best);
  }
  const rec = {
    id: spec.id, name: spec.name, label: spec.name, type: spec.kind || 'hall', building: spec.id, buildingName: spec.name, floor: 0, seats: [], nodes: { center: ids[4] },
    bounds: { x: spec.x, z: spec.z, hx: w / 2, hz: d / 2, rot: spec.rot || 0, y0: P + B.frameGround(), y1: P + eave + B.frameGround() }, center: B.toWorld(0, P, 0), hallNodes: ids
  };
  world.rooms.set(spec.id, rec);
  if (spec.kind === 'canteen') furnishCanteen(B, rec, w, d, P);
  if (spec.kind === 'dome') furnishDome(B, rec, w, d, P, eave);
  B.chunkOverride = null;
  return rec;
}

const STALLS = [
  { name: 'ข้าวแกงปักษ์ใต้', color: 'orange', items: [['ข้าวแกงไตปลา', 30], ['ข้าวผัดกะเพรา', 35], ['ข้าวมันไก่', 35], ['แกงเหลือง', 30]] },
  { name: 'ขนมจีนน้ำยา', color: 'red', items: [['ขนมจีนน้ำยาปู', 30], ['ขนมจีนแกงเขียวหวาน', 30], ['ผักเหนาะ', 0]] },
  { name: 'ก๋วยเตี๋ยว', color: 'blue', items: [['ก๋วยเตี๋ยวน้ำใส', 30], ['ก๋วยเตี๋ยวต้มยำ', 35], ['เกาเหลา', 35]] },
  { name: 'ไก่ทอด-ข้าวเหนียว', color: 'yellow', items: [['ไก่ทอด', 20], ['ข้าวเหนียว', 5], ['ลูกชิ้นทอด', 15]] },
  { name: 'น้ำปั่น-น้ำหวาน', color: 'pink', items: [['ชาเย็น', 20], ['น้ำแดงโซดา', 15], ['โกโก้ปั่น', 25], ['น้ำเปล่า', 7]] }
];
export { STALLS };

function furnishCanteen(B, rec, w, d, P) {
  // stalls along the back long side (local +x side when d > w is the long axis)
  const alongX = w >= d;
  const L = alongX ? w : d;
  const n = STALLS.length;
  rec.stalls = [];
  for (let i = 0; i < n; i++) {
    const t = -L / 2 + 4 + i * ((L - 8) / (n - 1));
    let x, z, rot;
    if (alongX) { x = t; z = d / 2 - 2.6; rot = Math.PI; }
    else { x = -w / 2 + 2.6; z = t; rot = Math.PI / 2; }
    stall(B, x, P, z, rot, STALLS[i].name, STALLS[i].items.filter((it) => it[1] > 0), STALLS[i].color);
    const front = alongX ? B.toWorld(x, P, z - 1.3) : B.toWorld(x + 1.3, P, z);
    const vendor = alongX ? B.toWorld(x, P, z + 0.75) : B.toWorld(x - 0.75, P, z);
    rec.stalls.push({ ...STALLS[i], front, vendor, h: (alongX ? Math.PI : Math.PI / 2) + B.frame.rot });
  }
  // tables in rows (a narrow hall keeps a 1.7 m aisle in front of the stalls)
  const x0 = alongX ? 0 : -w / 2 + (w < 14 ? 6.0 : 7.5);
  const cols = alongX ? Math.floor((w - 8) / 3.4) : Math.max(1, Math.floor((w / 2 - 1.8 - x0) / 3.2) + 1);
  const rows = alongX ? 4 : Math.floor((d - 6) / 3.0);
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    let x, z;
    if (alongX) { x = -w / 2 + 5 + i * 3.4; z = -d / 2 + 3 + j * 2.6; }
    else { x = x0 + i * 3.2; z = -d / 2 + 3.5 + j * 3.0; }
    if (!alongX && x > w / 2 - 1.8) continue;
    canteenTable(B, x, P, z, alongX ? 0 : Math.PI / 2);
    for (const s of [-1, 1]) for (const k of [-0.5, 0.5]) {
      if (alongX) rec.seats.push(seatRecord(B, x + k, P, z + s * 0.65, s > 0 ? Math.PI : 0));
      else rec.seats.push(seatRecord(B, x + s * 0.65, P, z + k, s > 0 ? -Math.PI / 2 : Math.PI / 2));
    }
  }
  const sx = alongX ? 0 : w / 2 - 1.2, sz = alongX ? -d / 2 + 1.2 : d / 2 - 2;
  waterCooler(B, alongX ? w / 2 - 2 : w / 2 - 1, P, alongX ? -d / 2 + 1 : -d / 2 + 2, alongX ? 0 : -Math.PI / 2);
  trashBins(B, sx, P, sz, alongX ? 0 : -Math.PI / 2);
  B.plane(signMat('โรงอาหาร ม.ป.', { bg: '#c0392b', fg: '#fff', w: 512, h: 128, border: '#ffd21f' }), 0, P + 4.5, -d / 2 - 0.25, 6, 1.4, { rot: Math.PI });
  B.plane(signMat('โรงอาหาร ม.ป.', { bg: '#c0392b', fg: '#fff', w: 512, h: 128, border: '#ffd21f' }), 0, P + 4.5, d / 2 + 0.25, 6, 1.4);
  // (boards behind the signs, or they read mirrored through the open hall)
  for (const q of [-1, 1]) B.box(MT.concreteDark, 0, P + 4.5, q * (d / 2 + 0.2), 6, 1.4, 0.05);
  // over the open front as well, where the road goes by
  if (!alongX) B.plane(signMat('โรงอาหาร ม.ป.', { bg: '#c0392b', fg: '#fff', w: 512, h: 128, border: '#ffd21f' }), w / 2 + 0.25, P + 3.75, 0, 5, 1.1, { rot: Math.PI / 2 });
  sink(B, alongX ? -w / 2 + 2 : w / 2 - 1, P, alongX ? -d / 2 + 1 : d / 2 - 5, alongX ? 0 : -Math.PI / 2, 4);
}

function furnishDome(B, rec, w, d, P, eave) {
  // stage at the north end (local -z), court markings, flags
  const sd = 6;
  B.box(MT.woodDark, 0, P + 0.55, -d / 2 + sd / 2 + 0.3, w - 4, 1.1, sd, { collide: true, tag: 'floor' });
  for (let s = 0; s < 3; s++) B.box(MT.woodDark, 0, P + 0.18 + s * 0.35, -d / 2 + sd + 0.55 + (2 - s) * 0.35, 4, 0.36 + s * 0.35, 0.35, { collide: true, tag: 'stair' });
  B.box(MT.curtain, 0, P + 3.2, -d / 2 + 0.45, w - 4, 4.4, 0.1, { collide: 'wall' });
  B.plane(MT.emblem, 0, P + 4.0, -d / 2 + 0.52, 2.2, 2.2);
  B.plane(signMat('โรงเรียนไม้เรียงประชาสรรค์', { bg: '#1338a8', fg: '#ffd21f', w: 1024, h: 128, border: '' }), 0, P + 2.5, -d / 2 + 0.52, 10, 1.25);
  flagStand(B, -w / 2 + 4, P + 1.1, -d / 2 + 1.4, 0);
  flagStand(B, w / 2 - 4, P + 1.1, -d / 2 + 1.4, 0);
  B.plane(MT.court, 0, P + 0.02, 3, 15, 26, { flat: true, rot: Math.PI / 2 });
  rec.stage = B.toWorld(0, P + 1.1, -d / 2 + 3);
  // chair stacks
  for (let i = 0; i < 4; i++) B.box(MT.blue, w / 2 - 1.5, P + 0.6, d / 2 - 3 - i * 1.2, 0.6, 1.2, 0.6, { collide: true });
}

// ----------------------------------------------------------- small stuff --
export function shed(B, spec) {
  const { w, d } = spec;
  const h0 = spec.h0 ?? 2.6, h1 = spec.h1 ?? 3.3;
  B.setFrame(spec.x, 0, spec.z, spec.rot || 0);
  B.chunkOverride = 'b:' + spec.id;
  G.world.buildings.push({ id: spec.id, name: spec.name, x: spec.x, z: spec.z, rot: spec.rot || 0, hx: w / 2, hz: d / 2, floors: 1, color: '#e8ecef', rooms: [] });
  B.box(MT.concrete, 0, 0.05, 0, w, 0.1, d, { collide: true, tag: 'floor' });
  const n = Math.max(2, Math.round(w / 4));
  for (let i = 0; i <= n; i++) {
    const x = -w / 2 + 0.15 + (i / n) * (w - 0.3);
    B.box(MT.metal, x, h0 / 2, -d / 2 + 0.15, 0.12, h0, 0.12, { collide: 'wall', cast: true });
    B.box(MT.metal, x, h1 / 2, d / 2 - 0.15, 0.12, h1, 0.12, { collide: 'wall', cast: true });
  }
  const slope = Math.atan2(h1 - h0, d);
  const g = new THREE.BoxGeometry(w + 0.6, 0.05, Math.hypot(d + 0.8, h1 - h0));
  g.rotateX(-slope);
  const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / 1.6, uv.getY(i) * d / 1.6);
  B.geo(spec.roofMat || MT.roofWhite, g, { lx: 0, ly: (h0 + h1) / 2 + 0.05, lz: 0, cast: true });
  if (spec.sign) B.plane(signMat(spec.sign, { bg: '#1338a8', fg: '#fff', w: 512, h: 96 }), 0, h0 - 0.3, -d / 2 + 0.05, 3.2, 0.6, { rot: Math.PI });
  B.chunkOverride = null;
}

// Open sitting pavilion (ศาลาไว้นั่ง): columns, gable roof, benches along both sides.
export function openSala(B, spec) {
  B.setFrame(spec.x, 0, spec.z, spec.rot || 0);
  B.chunkOverride = 'b:' + spec.id;
  const w = spec.w ?? 10, d = spec.d ?? 5, eave = spec.eave ?? 2.9;
  G.world.buildings.push({ id: spec.id, name: spec.name, x: spec.x, z: spec.z, rot: spec.rot || 0, hx: w / 2, hz: d / 2, floors: 1, color: spec.mapColor || '#e6c3a0', rooms: [] });
  B.box(MT.concreteDark, 0, 0.12, 0, w + 0.6, 0.24, d + 0.6, { collide: true, tag: 'floor' });
  B.box(MT.corridorTile, 0, 0.245, 0, w, 0.01, d);
  const n = Math.max(1, Math.round(w / 3.2));
  for (let i = 0; i <= n; i++) for (const sz of [-1, 1]) {
    B.box(MT.white, -w / 2 + 0.15 + (i / n) * (w - 0.3), 0.24 + eave / 2, sz * (d / 2 - 0.15), 0.24, eave, 0.24, { collide: 'wall', cast: true });
  }
  for (const sz of [-1, 1]) {
    B.box(MT.white, 0, 0.24 + eave + 0.1, sz * (d / 2 - 0.15), w, 0.2, 0.2);
    for (let i = 0; i < n; i++) bench(B, -w / 2 + (i + 0.5) * (w / n), 0.24, sz * (d / 2 - 0.55), 0, Math.min(2.4, w / n - 0.5));
  }
  const roof = gableRoofGeo(w + 1.0, d + 1.4, spec.roofH ?? 1.6, 1.2);
  B.geo(spec.roofMat || MT.roofRed, roof, { lx: 0, ly: 0.24 + eave + 0.2, lz: 0, cast: true });
  if (spec.table) for (let i = 0; i < n; i++) B.box(MT.woodDark, -w / 2 + (i + 0.5) * (w / n), 0.24 + 0.72, 0, 1.6, 0.05, 0.8, { collide: true });
  const [cx, , cz] = B.toWorld(0, 0, 0);
  G.world.spots[spec.id] = [cx, 0.24 + B.frameGround(), cz];
  B.chunkOverride = null;
}

// Futsal court under a light green fabric dome (barrel vault on steel arches).
export function futsalDome(B, spec) {
  const w = spec.w ?? 18, d = spec.d ?? 26, spring = spec.spring ?? 2.6, rise = spec.rise ?? 4.4;
  B.setFrame(spec.x, 0, spec.z, spec.rot || 0);
  B.chunkOverride = 'b:' + spec.id;
  G.world.buildings.push({ id: spec.id, name: spec.name, x: spec.x, z: spec.z, rot: spec.rot || 0, hx: w / 2, hz: d / 2, floors: 1, color: '#3aa864', rooms: [], open: true });
  B.box(MT.concrete, 0, 0.04, 0, w + 1, 0.08, d + 1, { collide: true, tag: 'floor' });
  B.plane(MT.court, 0, 0.085, 0, w - 1.6, d - 1.6, { flat: true });
  // white lines: boundary, halfway, centre circle, penalty arcs
  const cw = w - 3, cd = d - 3, lt = 0.08, ly = 0.09;
  for (const s of [-1, 1]) {
    B.box(MT.white, s * cw / 2, ly, 0, lt, 0.005, cd);
    B.box(MT.white, 0, ly, s * cd / 2, cw, 0.005, lt);
  }
  B.box(MT.white, 0, ly, 0, cw, 0.005, lt);
  const ring = new THREE.RingGeometry(2.9, 3.0, 32); ring.rotateX(-Math.PI / 2);
  B.geo(MT.white, ring, { lx: 0, ly, lz: 0 });
  for (const s of [-1, 1]) {
    const arc = new THREE.RingGeometry(5.9, 6.0, 24, 1, s > 0 ? 0 : Math.PI, Math.PI); arc.rotateX(-Math.PI / 2);
    B.geo(MT.white, arc, { lx: 0, ly, lz: s * cd / 2 });
    goal(B, 0, 0.08, s * (cd / 2 + 0.05), s > 0 ? Math.PI : 0, 3, 2);
  }
  // steel arches: posts to the springing line, then an elliptical arch
  const nA = Math.max(3, Math.round(d / 4.3));
  const SEG = 12;
  const pts = [];
  for (let k = 0; k <= SEG; k++) { const a = Math.PI * k / SEG; pts.push([-Math.cos(a) * w / 2, spring + Math.sin(a) * rise]); }
  for (let j = 0; j <= nA; j++) {
    const z = -d / 2 + (j / nA) * d;
    for (const sx of [-1, 1]) B.box(MT.steel, sx * (w / 2), spring / 2, z, 0.16, spring, 0.16, { collide: 'wall', cast: true });
    for (let k = 0; k < SEG; k++) {
      const [x0, y0] = pts[k], [x1, y1] = pts[k + 1];
      B.geo(MT.steel, beamGeo([x0, y0, z], [x1, y1, z], 0.12, 0.12), { lx: 0, ly: 0, lz: 0 });
    }
  }
  // fabric skin: half-cylinder squashed into the arch profile
  const cyl = new THREE.CylinderGeometry(w / 2, w / 2, d + 0.6, 28, 1, true, -Math.PI / 2, Math.PI);
  cyl.rotateX(-Math.PI / 2); // axis along z, the half-shell on top
  cyl.scale(1, rise / (w / 2), 1);
  B.geo(MT.fabricGreen, cyl, { lx: 0, ly: spring + 0.06, lz: 0, cast: true });
  // low net-fence along the sides behind the goals
  for (const s of [-1, 1]) B.box(MT.metal, 0, 1.0, s * (d / 2 + 0.3), w, 0.04, 0.04);
  const [cx, , cz] = B.toWorld(0, 0, 0);
  G.world.spots.futsal = [cx, 0.1 + B.frameGround(), cz];
  B.chunkOverride = null;
}

export function house(B, spec) {
  const w = spec.w ?? 7, d = spec.d ?? 6, h = spec.h ?? 3.0;
  B.setFrame(spec.x, 0, spec.z, spec.rot || 0);
  const drop = B.fitGround(w / 2 + 0.2, d / 2 + 0.2);
  B.chunkOverride = spec.chunk || null;
  if (spec.stilts) { if (drop > 0.04) for (const sx of [-1, 0, 1]) for (const sz of [-1, 1]) B.box(MT.concrete, sx * (w / 2 - 0.2), -drop / 2, sz * (d / 2 - 0.2), 0.25, drop + 0.05, 0.25); }
  else B.footing(MT.concreteDark, w / 2 + 0.2, d / 2 + 0.2, drop);
  if (spec.map !== false) G.world.buildings.push({ id: spec.id || 'house', name: spec.name || '', x: spec.x, z: spec.z, rot: spec.rot || 0, hx: w / 2, hz: d / 2, floors: 1, color: spec.mapColor || '#c9b79a', rooms: [] });
  const stilts = spec.stilts ? 1.2 : 0.3;
  if (spec.stilts) for (const sx of [-1, 0, 1]) for (const sz of [-1, 1]) B.box(MT.concrete, sx * (w / 2 - 0.2), stilts / 2, sz * (d / 2 - 0.2), 0.25, stilts, 0.25, { collide: 'wall' });
  else B.box(MT.concreteDark, 0, 0.15, 0, w + 0.4, 0.3, d + 0.4, { collide: true });
  const wm = spec.wallMat || MT.creamWin;
  B.box(wm, 0, stilts + h / 2, 0, w, h, d, { collide: 'wall', uv: [w / Math.max(1, Math.round(w / 3.5)), 3.2] });
  B.box(MT.woodDark, 0, stilts + 1.0, -d / 2 - 0.01, 0.9, 2.0, 0.04);
  const roof = gableRoofGeo(w + 1.0, d + 1.0, spec.roofH ?? 1.8, 1.6);
  B.geo(spec.roofMat || MT.roofRed, roof, { lx: 0, ly: stilts + h, lz: 0, cast: true });
  if (spec.sign) B.plane(signMat(spec.sign, spec.signOpts || { bg: '#fff', fg: '#c0392b', w: 512, h: 128 }), 0, stilts + h - 0.4, -d / 2 - 0.3, Math.min(w - 0.5, 4), 0.8, { rot: Math.PI });
  B.chunkOverride = null;
}

// Open-front roadside shop (enterable)
export function roadShop(B, spec) {
  const w = spec.w ?? 7, d = spec.d ?? 6, h = 3.2;
  B.setFrame(spec.x, 0, spec.z, spec.rot || 0);
  B.chunkOverride = 'b:' + spec.id;
  B.footing(MT.concreteDark, w / 2 + 0.15, d / 2 + 0.15, B.fitGround(w / 2 + 0.15, d / 2 + 1.0));
  G.world.buildings.push({ id: spec.id, name: spec.name, x: spec.x, z: spec.z, rot: spec.rot || 0, hx: w / 2, hz: d / 2, floors: 1, color: '#f0c060', rooms: [] });
  B.box(MT.concreteDark, 0, 0.12, 0, w + 0.3, 0.24, d + 0.3, { collide: true, tag: 'floor' });
  B.box(MT.floorTile, 0, 0.25, 0, w, 0.02, d);
  B.box(MT.creamPlain, 0, h / 2 + 0.24, d / 2 - 0.08, w, h, 0.16, { collide: 'wall' });
  B.box(MT.creamPlain, -w / 2 + 0.08, h / 2 + 0.24, 0, 0.16, h, d, { collide: 'wall' });
  B.box(MT.creamPlain, w / 2 - 0.08, h / 2 + 0.24, 0, 0.16, h, d, { collide: 'wall' });
  B.box(MT.ceiling, 0, h + 0.3, 0, w, 0.12, d);
  B.geo(MT.roofBlue, gableRoofGeo(w + 1, d + 1.4, 1.4, 1.6), { lx: 0, ly: h + 0.36, lz: 0, cast: true });
  B.box(MT.roofBlue, 0, h - 0.2, -d / 2 - 0.9, w, 0.06, 1.8); // awning
  productShelf(B, -w / 2 + 1.4, 0.25, d / 2 - 0.4, Math.PI, 1.8);
  productShelf(B, 0.6, 0.25, d / 2 - 0.4, Math.PI, 1.8);
  fridge(B, w / 2 - 0.6, 0.25, d / 2 - 1.2, -Math.PI / 2);
  fridge(B, w / 2 - 0.6, 0.25, d / 2 - 2.0, -Math.PI / 2);
  B.box(MT.wood, -0.5, 0.75, -0.6, 2.4, 1.0, 0.7, { collide: true });
  B.plane(signMat(spec.sign || 'ร้านค้า', { bg: '#ffd21f', fg: '#c0392b', w: 768, h: 160, sub: spec.sub || '', border: '#c0392b' }), 0, h - 0.2 + 0.5, -d / 2 - 1.82, w - 0.6, 1.0, { rot: Math.PI });
  const counter = B.toWorld(-0.5, 0.25, -1.3);
  const keeper = B.toWorld(-0.5, 0.25, 0.1);
  B.chunkOverride = null;
  return { counter, keeper, h: B.frame.rot };
}

export function waterTower(B, x, z, style = 'frame') {
  B.setFrame(x, 0, z, 0);
  if (style === 'mushroom') {
    // หอถังสูงรูปเห็ด (concrete column with a wide conical tank), as in the 2018 video
    B.box(MT.concrete, 0, 0.15, 0, 3.4, 0.3, 3.4, { collide: true });
    B.cylinder(MT.white, 0, 7.5, 0, 0.55, 0.7, 15, 14, { collide: 'wall', cast: true });
    B.cylinder(MT.white, 0, 15.6, 0, 3.0, 0.75, 2.4, 24, { cast: true });
    B.cylinder(MT.white, 0, 17.3, 0, 3.0, 3.0, 1.0, 24, { cast: true });
    B.cylinder(MT.roofBlue, 0, 18.1, 0, 0.4, 3.15, 0.7, 24, { cast: true });
    B.cylinder(MT.blue, 0, 17.3, 0, 3.03, 3.03, 0.25, 24);
    for (let i = 0; i < 14; i++) B.box(MT.metal, 0.62, 1.2 + i * 1.0, 0, 0.06, 0.06, 0.5); // ladder rungs
    B.cylinder(MT.blue, 2.6, 0.9, 1.8, 0.75, 0.75, 1.8, 14, { collide: true, cast: true });
    return;
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.box(MT.metal, sx * 1.1, 3, sz * 1.1, 0.15, 6, 0.15, { cast: true });
  B.box(MT.concrete, 0, 0.1, 0, 3, 0.2, 3, { collide: true });
  B.collider(0, 3, 0, 2.5, 6, 2.5, { walkable: false });
  B.box(MT.metal, 0, 6.05, 0, 2.6, 0.1, 2.6);
  B.cylinder(MT.blue, 0, 7.1, 0, 1.15, 1.15, 2.0, 16, { cast: true });
  B.cylinder(MT.blue, 0, 8.2, 0, 0.2, 1.15, 0.3, 16);
  // ground tanks
  B.cylinder(MT.blue, 2.4, 0.9, 1.8, 0.75, 0.75, 1.8, 14, { collide: true, cast: true });
  B.cylinder(MT.blue, 2.4, 0.9, -0.2, 0.75, 0.75, 1.8, 14, { collide: true, cast: true });
}
