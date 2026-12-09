#!/usr/bin/env node
// Builds data/*.json for 水無瀬病院 ― 七番の瓶 from the tables below (one place for the layout, the valves, the tasks and the words).
//   node tools/gen-data.mjs
// Coordinates are absolute metres (x east, z south). The ground floor (1F) is floor 1; the basement and the long passage are floor 0.
// The rule of the game (docs/brief.md): あれは、水のある所しか進めない。止水弁を回して水を抜けば、そこで止まる。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const wr = (p, v) => { fs.writeFileSync(path.join(ROOT, p), JSON.stringify(v, null, 2) + '\n'); console.log('wrote', p); };
const P = (k) => `assets/photos/${k}.webp`;

// ---------------------------------------------------------------- rooms
const R = (id, name, x, z, w, d, floor, type, extra = {}) => ({ id, name, x, z, w, d, floor, kind: extra.kind || (type === 'corridor' ? 'corridor' : 'room'), type, furnish: false, ...extra });
const rooms = [
  // 1F (the front is south, z 26)
  R('GENKAN', '玄関ホール', 0, 18, 6, 8, 1, 'corridor', { kind: 'room', floorTex: 'tile_floor_dirty', wallTex: 'plaster_water_stain', leak: 0.2 }),
  R('MACHI', '外来の待合', 6, 18, 10, 8, 1, 'hospital', { floorTex: 'linoleum_green', wallTex: 'plaster_water_stain', leak: 0.3 }),
  R('UKE', '受付', 16, 18, 4, 8, 1, 'office', { floorTex: 'linoleum_grey', wallTex: 'plaster_mold', leak: 0.15 }),
  R('ROKA', '一階の廊下', 0, 15, 20, 3, 1, 'corridor', { floorTex: 'linoleum_grey', wallTex: 'plaster_water_stain', leak: 0.15 }),
  R('KARTE', 'カルテ庫', 0, 9, 6, 6, 1, 'office', { floorTex: 'linoleum_grey', wallTex: 'plaster_mold', leak: 0.1 }),
  R('SHIN', '診察室', 6, 9, 6, 6, 1, 'hospital', { floorTex: 'tile_hospital_large', wallTex: 'plaster_water_stain', leak: 0.12 }),
  R('KAIDAN', '階段ホール', 12, 9, 8, 6, 1, 'corridor', { kind: 'room', floorTex: 'tile_floor_dirty', wallTex: 'plaster_mold', leak: 0.1 }),
  // B1 of the main building
  R('B_ROKA', '地下の廊下', 0, 6, 20, 3, 0, 'corridor', { floorTex: 'concrete_wet', wallTex: 'concrete_stained', leak: 0.05 }),
  R('B_STAIR', '地下の階段下', 12, 9, 8, 6, 0, 'corridor', { kind: 'room', floorTex: 'concrete_wet', wallTex: 'concrete_stained', leak: 0.05 }),
  R('PUMP', 'ポンプ室', 0, 9, 6, 6, 0, 'workshop', { floorTex: 'concrete_damp', wallTex: 'concrete_stained', leak: 0.04 }),
  R('JIMU', '病理事務室', 6, 9, 6, 6, 0, 'office', { floorTex: 'linoleum_grey', wallTex: 'plaster_mold', leak: 0.03 }),
  R('MOUTH', '防水扉の前', 0, -1, 6, 7, 0, 'workshop', { floorTex: 'concrete_wet', wallTex: 'concrete_stained', leak: 0.03 }),
  R('REIAN', '霊安室', 6, 0, 8, 6, 0, 'hospital', { floorTex: 'tile_hospital_large', wallTex: 'tile_bathroom_white', leak: 0.03 }),
  // the long passage to the research wing (about 150 m), then the specimen room at its end
  R('P1', '配管の通路', 1.6, -41, 2, 40, 0, 'corridor', { kind: 'corridor', floorTex: 'concrete_damp', wallTex: 'concrete_stained' }),
  R('P2', '低い通路', -18.6, -42.6, 22.2, 1.6, 0, 'corridor', { kind: 'corridor', floorTex: 'concrete_wet', wallTex: 'rust_heavy' }),
  R('P3', '水の通路', -18.6, -81, 2, 38.4, 0, 'corridor', { kind: 'corridor', floorTex: 'wet_floor', wallTex: 'concrete_damp' }),
  R('P4A', '二枚目の防水扉の手前', -18.6, -82.6, 14.6, 1.6, 0, 'corridor', { kind: 'corridor', floorTex: 'concrete_wet', wallTex: 'tile_broken_white' }),
  R('P4B', '二枚目の防水扉の先', -4, -82.6, 14, 1.6, 0, 'corridor', { kind: 'corridor', floorTex: 'concrete_wet', wallTex: 'tile_broken_white' }),
  R('P5', '下りの通路', 8, -100, 2, 17.4, 0, 'corridor', { kind: 'corridor', floorTex: 'concrete_cracked', wallTex: 'concrete_stained' }),
  // 1.9.0: the cistern (貯水槽) - a short cut from behind the second watertight door to the mouth of the low passage. js/ext/cistern.js
  R('Q1', '貯水槽への通路', 3.6, -81, 2, 7, 0, 'corridor', { kind: 'corridor', floorTex: 'concrete_wet', wallTex: 'concrete_stained' }),
  R('QT', '貯水槽', 0.6, -74, 8, 22, 0, 'workshop', { kind: 'room', floorTex: 'concrete_wet', wallTex: 'concrete_damp' }),
  R('Q3', '貯水槽の裏の通路', 3.6, -52, 2, 11, 0, 'corridor', { kind: 'corridor', floorTex: 'concrete_wet', wallTex: 'concrete_stained' }),
  R('HYOHON', '病理標本室', 5, -108, 8, 8, 0, 'hospital', { floorTex: 'tile_hospital_large', wallTex: 'tile_bathroom_white' }),
];

// ---------------------------------------------------------------- doors
const D = (id, a, b, x, z, look, o = {}) => ({ id, a, b, x, z, width: o.width || 1.1, look, ...o });
const doors = [
  D('D_MACHI', 'GENKAN', 'MACHI', 6, 22, 'none', { open: true, width: 2.4, reason: '玄関ホールから外来の待合へ、扉のない広い入口' }),
  D('D_ROKA1', 'GENKAN', 'ROKA', 3, 18, 'none', { open: true, width: 1.6, reason: '玄関ホールの奥が一階の廊下' }),
  D('D_ROKA2', 'MACHI', 'ROKA', 11, 18, 'none', { open: true, width: 2.0, reason: '待合の奥も一階の廊下につながる' }),
  D('D_UKE', 'MACHI', 'UKE', 16, 24.6, 'swing', { closable: true, reason: '待合の東の、受付の中への扉' }),
  // 1.2.0 (#5): the reception window is an opening in the wall; dress.js puts the counter and the glass in it
  D('D_MADO', 'MACHI', 'UKE', 16, 21.2, 'none', { open: true, width: 2.0, reason: '受付の窓口（カウンターとガラスでふさがっている）' }),
  D('D_KARTE', 'ROKA', 'KARTE', 3, 15, 'swing', { closable: true, unlock: 'ward', hint: 'カルテ庫の扉。……今は、ひなたと黒木さんの話が先だ。' }),
  D('D_SHIN', 'ROKA', 'SHIN', 9, 15, 'swing', { closable: true, unlock: 'ward', hint: '診察室の扉。……今は、ひなたと黒木さんの話が先だ。' }),
  D('D_KAIDAN', 'ROKA', 'KAIDAN', 16, 15, 'swing', { closable: true, unlock: 'ward', hint: '階段ホールの防火扉。南京錠がかかっている。受付に鍵があるかもしれない。' }),
  D('D_BSTAIR', 'B_STAIR', 'B_ROKA', 16, 9, 'none', { open: true, width: 1.6, reason: '階段を降りた先が地下の廊下' }),
  D('D_PUMP', 'B_ROKA', 'PUMP', 3, 9, 'swing', { closable: true, unlock: 'b1', hint: 'ポンプ室の扉。' }),
  D('D_JIMU', 'B_ROKA', 'JIMU', 9, 9, 'swing', { closable: true, unlock: 'b1', hint: '病理事務室の扉。' }),
  D('D_MOUTH', 'B_ROKA', 'MOUTH', 3, 6, 'none', { open: true, width: 1.6, reason: '地下の廊下の西の端から、研究棟への通路口へ' }),
  D('D_REIAN', 'B_ROKA', 'REIAN', 10, 6, 'swing', { closable: true, unlock: 'b1', hint: '霊安室の扉。' }),
  // the watertight door (防水扉) between the main building and the passage: story.js locks it and turns its handle
  D('D_P1', 'MOUTH', 'P1', 2.6, -1, 'slide', { width: 1.2, unlock: 'passage', hint: '厚い鉄の防水扉。ハンドルで閉めてある。' }),
  D('D_P12', 'P1', 'P2', 2.6, -41, 'none', { open: true, width: 1.6 }),
  D('D_P23', 'P2', 'P3', -17.6, -42.6, 'none', { open: true, width: 1.6 }),
  D('D_P34', 'P3', 'P4A', -17.6, -81, 'none', { open: true, width: 1.6 }),
  D('D_GATE', 'P4A', 'P4B', -4, -81.8, 'slide', { width: 1.2, unlock: 'passage', hint: '二枚目の防水扉。小さな丸い窓がある。' }),
  D('D_P45', 'P4B', 'P5', 9, -82.6, 'none', { open: true, width: 1.6 }),
  D('D_END', 'P5', 'HYOHON', 9, -100, 'swing', { closable: true, width: 1.2 }),
  D('D_QN', 'P4B', 'Q1', 4.6, -81, 'swing', { closable: true, width: 1.2, unlock: 'passage', hint: '南の壁の鉄の扉。「貯水槽」と書いてある。', reason: '二枚目の防水扉の先から、貯水槽を抜ける近道（1.9.0）' }),
  D('D_Q1T', 'Q1', 'QT', 4.6, -74, 'none', { open: true, width: 1.4, reason: '通路の先が貯水槽の足場' }),
  D('D_QT3', 'QT', 'Q3', 4.6, -52, 'none', { open: true, width: 1.4, reason: '足場の先が裏の通路' }),
  D('D_QS', 'P2', 'Q3', 3.6, -41.8, 'swing', { closable: true, width: 1.1, unlock: 'passage', hint: '鉄の扉。「貯水槽」と書いてある。', reason: '低い通路の手前へ出る、貯水槽の裏の扉。閂は貯水槽の側（1.9.0）' }),
];
doors.push({ id: 'ST_DOWN', a: 'B_STAIR', b: 'KAIDAN', kind: 'stairs', look: 'ladder', width: 1.2, unlock: 'down',
  hint: '壁の点検口の、鉄のはしご。階段は崩れて、エレベーターは止まっている。下から、水の流れる音がする。',
  ends: { a: { x: 18.6, z: 12, dir: 'e', arrive: [15.4, 12], yaw: Math.PI / 2, label: 'はしごで一階へ上がる' }, b: { x: 18.6, z: 12, dir: 'e', arrive: [15.4, 12], yaw: Math.PI / 2, label: 'はしごで地下へ降りる' } },
  reason: '階段は崩れ、エレベーターは止まっている。階段ホールの点検口のはしごで地下へ（1.2.0 #11）' });

// ---------------------------------------------------------------- valves (止水弁) on the passage, the route she walks, the grates (side quest)
const water = {
  // valves: two red wheels at the sides of the passage, a drain grate across the floor between them. x / z = the middle of the passage
  posts: [
    { id: 'K_LESSON', room: 'P4B', x: 2.0, z: -81.8, along: 'x', label: '止水弁' },
    { id: 'K_P5', room: 'P5', x: 9, z: -98.8, along: 'z', label: '止水弁' },
    { id: 'K_P5B', room: 'P5', x: 9, z: -84.0, along: 'z', label: '止水弁' },
    { id: 'K_P4', room: 'P4A', x: -9.0, z: -81.8, along: 'x', label: '止水弁' },
    { id: 'K_P3A', room: 'P3', x: -17.6, z: -78.6, along: 'z', label: '止水弁' },
    { id: 'K_P3B', room: 'P3', x: -17.6, z: -60.0, along: 'z', label: '止水弁' },
    { id: 'K_P3C', room: 'P3', x: -17.6, z: -45.0, along: 'z', label: '止水弁' },
    { id: 'K_P1A', room: 'P1', x: 2.6, z: -28.0, along: 'z', label: '止水弁' },
    { id: 'K_P1B', room: 'P1', x: 2.6, z: -10.0, along: 'z', label: '止水弁' },
    // 1.9.0: the cistern. Each valve empties one sunken chamber the walkway crosses (gap: its extent along the way; wheels at both ends)
    { id: 'K_QA', room: 'QT', x: 4.6, z: -68.1, along: 'z', label: '止水弁', gap: 3.0, across: 1.1 },
    { id: 'K_QB', room: 'QT', x: 4.6, z: -57.9, along: 'z', label: '止水弁', gap: 3.0, across: 1.1 },
    { id: 'K_Q3', room: 'Q3', x: 4.6, z: -48.4, along: 'z', label: '止水弁' },
    { id: 'K_QC', room: 'QT', x: 2.95, z: -63.0, along: 'x', label: '止水弁', gap: 2.2, across: 1.1 },
  ],
  // the clogged floor grates of the water passage (side quest: cleared, the water comes back more slowly)
  grates: [
    { id: 'G_1', room: 'P3', x: -18.0, z: -50.0, label: '詰まった排水口' },
    { id: 'G_2', room: 'P3', x: -17.2, z: -67.6, label: '詰まった排水口' },
    { id: 'G_3', room: 'P3', x: -18.0, z: -74.0, label: '詰まった排水口' },
  ],
  route: [[9, -104], [9, -100], [9, -81.8], [4.6, -81.8], [-17.6, -81.8], [-17.6, -41.8], [2.6, -41.8], [2.6, -0.6]],
  // 1.9.0: the short way through the cistern (the same up to the door D_QN and from the end of P1 on)
  routeShort: [[9, -104], [9, -100], [9, -81.8], [4.6, -81.8], [4.6, -41.8], [2.6, -41.8], [2.6, -0.6]],
};

// ---------------------------------------------------------------- stations
const S = (id, room, x, z, label, o = {}) => ({ id, room, x, z, label, ...o });
const stations = [
  S('S_HINA1', 'GENKAN', 1.0, 21.2, 'ひなた'),
  S('S_FRONT', 'GENKAN', 3.0, 25.45, '鎖の扉（黒木さん）'),
  S('S_KEYBOX', 'UKE', 19.75, 20.0, '受付のキーボックス', { look: 'pinbox', mount: 'wall' }),
  S('S_GEN', 'PUMP', 0.75, 12.0, '非常用発電機'),
  S('S_HINA2', 'PUMP', 4.3, 13.9, 'ひなた'),
  S('S_PUMPSW', 'PUMP', 5.5, 11.4, '排水ポンプの制御盤', { look: 'power', mount: 'wall' }),
  S('S_CAB', 'JIMU', 10.9, 14.45, '鍵のかかった台帳の棚'),
  S('S_DESK', 'JIMU', 7.2, 14.4, '事務机', { look: 'plan', mount: 'top' }),
  S('S_DRAIN', 'JIMU', 9.0, 11.6, '床の排水口'),
  S('S_SQ1', 'REIAN', 6.6, 3.5, '霊安室の机', { look: 'plan', mount: 'top' }),
  S('S_HEARSE', 'REIAN', 13.55, 3.0, '搬出口'),
  S('S_LAMP1', 'P1', 1.95, -4.2, '非常灯のスイッチ', { look: 'shutterbox', mount: 'wall' }),
  S('S_LAMP2', 'P3', -18.25, -44.2, '非常灯のスイッチ', { look: 'shutterbox', mount: 'wall' }),
  S('S_LAMP3', 'P4A', -16.0, -82.25, '非常灯のスイッチ', { look: 'shutterbox', mount: 'wall' }),
  S('S_LAMP4', 'P5', 9.65, -84.8, '非常灯のスイッチ', { look: 'shutterbox', mount: 'wall' }),
  S('S_SHELF', 'HYOHON', 9, -107.3, '標本の戸棚'),
];

// hides: lockers on a raised step (out of the water, she loses you). 1.2.0 (#14): only at the corners, never in the middle of a corridor
const hides = [
  { id: 'H_MOUTH', room: 'MOUTH', x: 0.55, z: 2.4, look: 'locker', label: '台の上のロッカー' },
  { id: 'H_P3', room: 'P4A', x: -18.0, z: -82.17, look: 'locker', label: '台の上のロッカー' },
  { id: 'H_P5', room: 'P4B', x: 9.4, z: -81.42, look: 'locker', label: '台の上のロッカー' },
];

// ---------------------------------------------------------------- furniture (kit props, against the walls)
// 1.7.0 (5th play test #2 「机が他のオブジェクトに比べて小さく感じる（キャラの大きさに合わせて）」): every desk 1.6 x 0.8 m, top 0.76 m
// (ひなた 1.6 m, eyes 1.65 m); 5 cm off the wall it backs on
const DESK = { w: 1.6, d: 0.8, args: [1.6, 0.8, 0.76] };
const F = (id, room, kind, x, z, rot, o = {}) => ({ id, room, kind, x, z, rot, w: o.w || 1, d: o.d || 0.5, ...(o.args ? { args: o.args } : {}), ...(o.opts ? { opts: o.opts } : {}) });
const furniture = [
  F('F_GEN_BENCH', 'GENKAN', 'bench', 0.4, 23.4, 90, { w: 1.8, d: 0.45 }),
  F('F_GEN_SHOE', 'GENKAN', 'locker', 5.65, 25.2, -90),
  F('F_GEN_BIN', 'GENKAN', 'trashBin', 0.35, 25.6, 0),
  F('F_MA_B1', 'MACHI', 'bench', 9.2, 21.0, 0, { w: 2.4, d: 0.5 }),
  F('F_MA_B2', 'MACHI', 'bench', 9.2, 23.2, 0, { w: 2.4, d: 0.5 }),
  F('F_MA_B3', 'MACHI', 'bench', 13.2, 21.0, 0, { w: 2.4, d: 0.5 }),
  F('F_MA_B4', 'MACHI', 'bench', 13.2, 23.2, 0, { w: 2.4, d: 0.5 }),
  F('F_MA_VEND', 'MACHI', 'vendingMachine', 7.0, 18.5, 0, { w: 0.9, d: 0.8 }),
  F('F_MA_PLANT', 'MACHI', 'plant', 15.5, 25.5, 0, { w: 0.5, d: 0.5 }),
  F('F_MA_EXT', 'MACHI', 'extinguisher', 15.85, 19.0, -90),
  F('F_UKE_DESK', 'UKE', 'desk', 19.5, 23.4, -90, DESK),
  F('F_UKE_CAB', 'UKE', 'filingCabinet', 18.0, 25.65, 180, { w: 0.5, d: 0.6 }),
  F('F_ROKA_BENCH', 'ROKA', 'bench', 6.5, 17.65, 180, { w: 1.6, d: 0.45 }),
  F('F_ROKA_EXT', 'ROKA', 'extinguisher', 13.0, 17.85, 180),
  F('F_KA_RACK1', 'KARTE', 'fileRack', 0.4, 12.0, 90, { w: 5, d: 0.5, args: [5, 2.1] }),
  F('F_KA_RACK2', 'KARTE', 'fileRack', 3.6, 9.4, 0, { w: 3.6, d: 0.5, args: [3.6, 2.1] }),
  F('F_KA_DESK', 'KARTE', 'desk', 5.5, 12.4, -90, DESK),
  F('F_SH_BED', 'SHIN', 'bed', 10.9, 10.6, 90, { w: 2, d: 0.9 }),
  F('F_SH_DESK', 'SHIN', 'desk', 6.5, 11.2, 90, DESK),
  F('F_SH_CHAIR', 'SHIN', 'pipeChair', 7.3, 11.2, -90),
  F('F_SH_SHELF', 'SHIN', 'shelf', 11.7, 13.6, -90, { w: 1.2, d: 0.45, args: [1.2, 1.8, 0.45, 4, 'boxes'] }),
  F('F_KD_EXT', 'KAIDAN', 'extinguisher', 12.25, 9.6, 90),
  F('F_BR_DRUM', 'B_ROKA', 'drum', 19.4, 7.5, 0, { w: 0.6, d: 0.6 }),
  F('F_BR_DRUM2', 'B_ROKA', 'drum', 18.7, 8.4, 0, { w: 0.6, d: 0.6 }),
  F('F_PU_DESK', 'PUMP', 'steelDesk', 3.6, 14.5, 180, DESK),
  F('F_PU_SHELF', 'PUMP', 'shelf', 5.65, 13.6, -90, { w: 1.2, d: 0.45, args: [1.2, 1.8, 0.45, 9, 'boxes'] }),
  F('F_JI_FILE1', 'JIMU', 'filingCabinet', 6.35, 10.0, 90, { w: 0.5, d: 0.6 }),
  F('F_JI_FILE2', 'JIMU', 'filingCabinet', 6.35, 10.6, 90, { w: 0.5, d: 0.6 }),
  F('F_JI_DESK', 'JIMU', 'desk', 7.2, 14.5, 180, DESK),
  F('F_JI_CHAIR', 'JIMU', 'officeChair', 7.2, 13.8, 0),
  F('F_MO_DRUM', 'MOUTH', 'drum', 0.5, 4.8, 0, { w: 0.6, d: 0.6 }),
  F('F_MO_CRATE', 'MOUTH', 'crate', 0.55, 3.6, 0, { w: 0.7, d: 0.7 }),
  F('F_RE_BODY', 'REIAN', 'bodyCabinets', 10.0, 0.45, 0, { w: 4, d: 0.9, args: [4] }),
  F('F_RE_BED', 'REIAN', 'bed', 11.0, 4.6, 0, { w: 2, d: 0.9 }),
  F('F_RE_DESK', 'REIAN', 'desk', 6.5, 3.2, 90, DESK),
];

const plan = {
  rooms, doors, stations, hides, furniture, start: 'GENKAN',
  spawn: { x: 3.0, z: 23.6, yaw: 0, floor: 1 },
  lampPool: true,
  exits: ['GENKAN'],
  floorNames: { 0: '地下', 1: '一階' },
  checks: { ignore: ['no-loop', 'exits-few', 'direct-total', 'no-corridor'], why: '出口は鎖をかけられた正面の扉一つ（閉じ込められる話）。研究棟への地下通路は、水の通路と貯水槽の二つの道（1.9.0）を、止水弁を回しながら逃げる場面として作った。' },
};

// ---------------------------------------------------------------- items
const items = [
  { id: 'FLASH', name: '懐中電灯', start: true, kind: 'flashlight', photo: P('item-flash'), desc: '撮影用に持って来た、手のひらほどの懐中電灯。', why: '電気の来ていない病院の中を照らす。', feeling: '電池は新しい。……ひなたが用意してくれた。' },
  { id: 'RADIO', name: '無線機', start: true, kind: 'walkie-talkie', photo: P('item-radio'), desc: 'ひなたが撮影用に持って来た、二台一組の無線機の一台。もう一台はひなたが持っている。', why: '離れても、ひなたと話せる。携帯は黒木さんに取られた。', feeling: '小さなランプが緑に光っている。' },
  { id: 'REN_PAPER', name: '蓮の紙', given: 'T_FRONT', kind: 'paper', photo: P('item-ren'), desc: '黒木さんが鎖のすき間から押しこんできた紙。弟の蓮さんが書いたもの。紙いっぱいに、鉛筆で「7」とだけ、何十回も書いてある。', why: '去年この地下に入った蓮さんは、出て来てから「7」ばかり書いている。', feeling: '筆圧が強くて、紙が破れかけている。' },
  { id: 'KEY_B1', name: '防火扉の鍵', given: 'T_KEY', kind: 'key', photo: P('item-key'), desc: '受付のキーボックスにあった小さな鍵。プラスチックの札に、マジックで「階段 防火扉」。', why: '階段ホールの防火扉の南京錠を開ける。地下へ降りるはしごはその奥。', feeling: '札の文字が、にじんでいる。' },
  { id: 'JAR', name: '七番の瓶', given: 'T_JAR', kind: 'jar', photo: P('item-jar'), desc: '病理標本室の戸棚の、いちばん奥にあった瓶。黄色く濁ったホルマリンの液の中に、握りこぶしほどの、灰色の心臓が沈んでいる。ふたのラベルには番号だけ。「7」。', why: '黒木さんが「持って来い」と言った瓶。', feeling: '瓶が冷たい。中の液が、ゆっくり揺れている。' },
  { id: 'NAMETAG', name: '名札と鍵', given: 'T_JAR', kind: 'name-badge', photo: P('item-nametag'), desc: '七番の瓶の首に、ひもで結びつけてあった名札と、小さな鍵。名札は水で白くなっているが、読める。「検査科　浅井早苗」。', why: '誰かが、瓶と一緒に残していった。鍵は小さく、引き出しか棚の鍵のようだ。', feeling: '名札の安全ピンが、外れずに残っている。' },
  { id: 'HEARSE_KEY', name: '搬出口の鍵', given: 'T_LEDGER', kind: 'key', photo: P('item-key2'), desc: '台帳の棚の中に、台帳と一緒に入っていた鍵。札に「霊安室 搬出口」。', why: '霊安室の搬出口（亡くなった人を車で運び出す裏の出口）を開ける。正面の扉を通らずに外へ出られる。', feeling: '黒木さんたちは、この出口を知らない。' },
  { id: 'PAGE1', name: '日誌の一枚目', room: 'SHIN', x: 6.45, z: 11.6, y: 0.78, kind: 'paper', stage: 'L2', photo: P('item-page'), desc: '診察室の机の上にあった、手帳から破いた紙。「1996年3月」。', why: '誰かの日誌の切れ端。三枚そろえて、日付の順に並べる（寄り道）。', feeling: '女の人の字だ。' },
  { id: 'PAGE2', name: '日誌の二枚目', room: 'REIAN', x: 11.0, z: 4.6, y: 0.55, kind: 'paper', stage: 'L3', photo: P('item-page'), desc: '霊安室のストレッチャーの上に、濡れて張りついていた紙。「1999年6月」。', why: '日誌の切れ端（寄り道）。三枚そろえて、霊安室の机で並べる。', feeling: '一枚目と同じ字だ。' },
  { id: 'PAGE3', name: '日誌の三枚目', room: 'P5', x: 8.25, z: -96.5, y: 0.39, kind: 'paper', stage: 'L3', photo: P('item-page'), desc: '下りの通路の、配管の上に置いてあった紙。ビニールの袋に入っていて、乾いている。「1999年9月」。', why: '日誌の切れ端（寄り道）。三枚そろえて、霊安室の机で並べる。', feeling: '濡れないように、誰かが袋に入れた。' },
  { id: 'REN_PHONE', name: '蓮さんの携帯', room: 'QT', x: 1.25, z: -63.0, y: 1.14, kind: 'phone', stage: 'L3', photo: P('item-renphone'), desc: '貯水槽の、離れた足場の木箱の上にあった携帯電話。透明な防水の袋に入っている。画面にひび。電池は切れている。裏に、名前のシール。「黒木 蓮」。', why: '去年この地下に入った蓮さんの物。黒木さんに渡せば、電池をつないで中を見られる。', feeling: '袋の口が、二重に折ってある。……濡らしたくない物が、入っているんだ。' },
];

// ---------------------------------------------------------------- documents
const docs = [
  { id: 'DOC_HEISA', paper: 'notice', title: '閉院のお知らせ（玄関の掲示）', room: 'GENKAN', x: 0.3, z: 21.0, y: 1.5, stage: 'L1', photo: P('doc-heisa'),   /* 1.3.0: pasted on the board, which hangs off the wall now */
    text: '閉院のお知らせ\n当院は、平成十一年九月の台風による地下の浸水のため、診療を続けることができなくなりました。\n平成十一年十二月をもって閉院いたします。\n長いあいだのご利用、ありがとうございました。\n医療法人 水無瀬会　水無瀬病院',
    feeling: '平成十一年は、1999年。……二十七年前に閉まった病院だ。地下が水につかって。' },
  { id: 'DOC_MAP', paper: 'map', title: '院内案内図', room: 'UKE', x: 18.6, z: 18.06, y: 1.5, stage: 'L1', photo: P('doc-map'),
    text: '院内案内図\n一階：玄関・外来の待合・受付・カルテ庫・診察室・階段\n地下：ポンプ室・病理事務室・霊安室\n研究棟（地下の渡り通路でつながる）：病理標本室\n※地下の渡り通路は、大雨のとき防水扉を閉めます',
    feeling: '病理標本室は、研究棟の地下。本館の地下から、長い通路を通って行く。' },
  { id: 'DOC_CHART', paper: 'chart', title: 'カルテ「浅井庄一」', room: 'KARTE', x: 5.55, z: 12.0, y: 0.76, stage: 'L2', photo: P('doc-chart'),
    text: '診療録　浅井庄一（あさい しょういち）　五十八歳\n平成八年（1996年）三月九日　心不全のため死亡\n病理解剖：葛城（病理科・副院長）\n臓器の保存について、ご家族の同意：（空欄）\n――カルテの表紙に、手書きの付箋。「七」とだけ書いて、丸で囲んである。',
    feeling: '「七」。……黒木さんの言う七番と、同じ数字だ。病理解剖は、亡くなった人の体を調べて、死んだ理由を確かめること。' },
  { id: 'DOC_NEWS', paper: 'news', title: '新聞の切り抜き（1999年9月17日）', room: 'SHIN', x: 6.45, z: 10.7, y: 0.78, stage: 'L2', photo: P('doc-news'),
    text: '水無瀬病院で技師不明　台風で地下浸水\n十五日夜の台風で、水無瀬病院（水無瀬町）の地下が浸水した。病院によると、当直の検査技師、浅井早苗さん（二十九）の行方が分からなくなっている。\n葛城副院長は「浅井さんは浸水の前に病院を出た。増水した川に流されたのではないか」と話している。',
    feeling: '浅井。……カルテの浅井庄一さんと、同じ名字だ。' },
  { id: 'DOC_LOG', paper: 'log', title: '排水日誌（ポンプ室）', room: 'PUMP', x: 3.2, z: 14.45, y: 0.75, stage: 'L3', photo: P('doc-log'),
    text: '平成十一年九月十五日（台風）\n22:10 地下の廊下に浸水。排水ポンプ一号、二号とも運転。\n23:20 研究棟の地下で水位が急に上がる。ポンプが追いつかない。\n23:40 研究棟側の防水扉を閉鎖。（葛城副院長の指示）\n23:45 研究棟に浅井技師の姿　――この一行だけ、太い線で消してある。',
    feeling: '防水扉を閉めた五分あとに、研究棟に浅井さんがいた。……それを、誰かが消した。' },
  // 1.5.0 (3rd play test #10 「キメラがなぜこの姿か」): the record on the way in, one piece at a time, all of one mechanism (葛城's 合成標本:
  // the organs and limbs kept without consent, sewn into one body in the tank; the flood of 1999 took 早苗 into it)
  { id: 'DOC_NURSE', paper: 'notice', title: '看護師の伝言メモ（配管の通路の掲示）', room: 'P1', x: 3.56, z: -22.5, y: 1.45, stage: 'L3', photo: P('doc-nurse'),
    text: '九月十五日　夜\n検査の浅井さんが、研究棟の標本室へ行くと言って出ていった。「父の瓶を、返してもらいに行く」と。台風なのに。\n二十三時四十五分、まだ戻らない。葛城先生に伝えた。\n「研究棟の扉は、もう閉めた。向こうには誰もいない」と言われた。\n――水が引いてから、ここに貼る。忘れないように。　詰所　宮下',
    feeling: '「父の瓶」……？　浅井さんが戻らないうちに、扉は閉められた。' },
  // 1.6.0 (4th play test #2): what floats on the knee water of P3 - a chart, a ledger page, a consent form, a photograph - each a document you
  // pick out of the water and read (the picture pinned on it), lying on the surface (hospital.js keeps them on it and bobbing)
  { id: 'DOC_F_KARTE', paper: 'chart', title: '水に浮いていたカルテ', room: 'P3', x: -17.2, z: -58.0, y: 0.43, stage: 'L3', photo: P('th-p3-karte'),
    text: '診療録　水無瀬病院\n氏名：（黒く塗りつぶしてある）　五十八歳\n病名：心不全　三月九日　死亡確認\n病理解剖：葛城\n臓器保存　家族同意（　　）\n――右下に、赤い丸で「七」。',
    feeling: '名前を消して、番号にして……。七番は、ここでも出てくる。' },
  { id: 'DOC_F_LEDGER', paper: 'ledger', title: '水に浮いていた台帳の切れ端', room: 'P3', x: -17.9, z: -63.4, y: 0.43, stage: 'L3', photo: P('doc-float-ledger'),
    text: '標本台帳（切れ端）\n番号　氏名　臓器　同意\n三　――　右腕　無\n七　――　心臓　無\n十一　――　眼球　無\n十七　――　皮膚（背）　無\n――氏名の欄は、どの行も赤い線で消してある。下に「合成標本へ」。',
    feeling: '同意は、どれも「無」。……家族は、何も知らされていない。' },
  { id: 'DOC_F_CONSENT', paper: 'typed', title: '水に浮いていた同意書', room: 'P3', x: -17.3, z: -66.8, y: 0.43, stage: 'L3', photo: P('doc-float-consent'),
    text: '臓器保存についての同意書\n解剖のあと、臓器の一部を研究のために病院で保存することに同意します。\nご家族の署名：（空欄）\n担当医：葛城\n――署名はないのに、印鑑だけが押してある。',
    feeling: '家族の名前はないのに、判だけある。……誰かが、勝手に押した。' },
  { id: 'DOC_F_PHOTO', paper: 'note', title: '水に浮いていた写真', room: 'P3', x: -18.0, z: -52.5, y: 0.43, stage: 'L3', photo: P('doc-float-photo'),
    text: '古い写真。白衣の若い女の人が、病室のベッドの年配の男の人の横で笑っている。\n裏に、にじんだ字で「父と。平成八年二月」。\n――角が一つ、ちぎれている。',
    feeling: '白衣……検査の人だ。お父さんは、この一か月あとに亡くなった。カルテの、五十八歳の人。' },
  { id: 'DOC_TANK', paper: 'notice', title: '貯水槽の渡り方（扉を入った壁の掲示）', room: 'Q1', x: 5.56, z: -78.6, y: 1.45, stage: 'L3', photo: P('doc-tank'),
    text: '貯水槽を通って本館側へ戻る手順\n一　足場が水に沈んでいる所が二つある。手前の止水弁を回し、その区画の水を抜いてから渡る。\n二　止水弁は一度に一つしか効かない。次の弁を回すと、前の区画には水が戻る。\n三　裏の扉の閂（かんぬき）は、貯水槽の側からしか外せない。\n――下に、手書きで。「足場の下を、のぞかないこと」',
    feeling: 'ここを抜ければ、低い通路の手前に出る。水の通路を回るより、ずっと近い。' },
  { id: 'DOC_KATSU', paper: 'chart', title: '葛城医師のメモ（二枚目の防水扉の手前）', room: 'P4A', x: -13.0, z: -82.56, y: 1.45, stage: 'L3', photo: P('doc-katsu'),
    text: '覚え書き　合成標本\n瓶のままでは、どれも長くはもたない。\n三号、十一号、十七号は、槽へ。\n足りないところは、次の解剖を待つ。\n七番は、最後に。\n――葛城',
    feeling: '三号は、右腕。……最後に、何を？' },
  { id: 'DOC_FLOOD', paper: 'log', title: '研究棟　地下の水位の記録（1999年9月15日）', room: 'P5', x: 8.04, z: -93.0, y: 1.45, stage: 'L3', photo: P('doc-flood'),
    text: '22:00　床の上 5cm\n22:40　30cm　ポンプ室に連絡\n23:20　90cm　標本室の槽があふれる\n23:40　研究棟側の防水扉、閉鎖\n23:45　標本室に、まだ人がいる。瓶を抱えて　――ここから字が乱れている\n23:50　手が\n翌朝　2m10cm',
    feeling: 'その夜の記録は、「手が」で途切れている。……誰の手が、どうしたんだろう。' },
];

// ---------------------------------------------------------------- things to look at
const T = (id, room, x, z, y, label, text, feeling, o = {}) => ({ id, room, position: [x, z], y, label, text, feeling, size: o.size || 0.7, ...(o.photo ? { photo: P(o.photo) } : {}), ...(o.requires ? { requires: o.requires } : {}) });
const things = [
  T('GEN_DOOR', 'GENKAN', 1.6, 25.85, 1.2, '正面の扉', ['ガラスの扉の取っ手に、外から鎖が巻いてある。押すと、鎖がじゃらりと鳴って止まる。', 'すき間から、黒木さんたちの懐中電灯の光が見える。'], '外は雨だ。', { photo: 'th-gen-door' }),
  T('GEN_PUDDLE', 'GENKAN', 4.4, 20.4, 0.1, '雨漏りの水たまり', ['天井のしみから、水がぽたぽた落ちて、床に水たまりができている。'], '建物じゅうが、雨を吸っている。', { photo: 'th-gen-puddle' }),
  T('MA_BENCH', 'MACHI', 9.2, 23.2, 0.5, '待合の長椅子', ['長椅子の座面に、水がたまっている。上の天井が抜けかけている。'], '', { photo: 'th-ma-bench' }),
  T('MA_SLIPPER', 'MACHI', 7.2, 25.4, 0.1, 'スリッパ', ['病院のスリッパが一足。片方だけ、ぐっしょり濡れている。'], 'ここまで、誰かが水の中を歩いて来た？', { photo: 'th-ma-slipper' }),
  T('MA_CEIL', 'MACHI', 12.0, 22.1, 2.6, '天井', ['天井板が水を吸ってたわみ、すき間から雨水が糸のように落ちている。'], '', { photo: 'th-ma-ceil' }),
  T('UKE_WINDOW', 'UKE', 16.0, 21.2, 1.5, '受付の窓口', ['窓口のガラスの内側に、手のひらの跡が並んでいる。内側から。……濡れた手で。'], '', { photo: 'th-uke-window' }),
  T('KA_RACK', 'KARTE', 0.55, 12.0, 1.4, 'カルテの棚', ['カルテが年ごとに並んでいる。平成八年（1996年）の棚だけ、ところどころ抜けている。'], '抜けているカルテは、どこへ行ったんだろう。', { photo: 'th-ka-rack' }),
  T('KA_FLOOR', 'KARTE', 2.4, 11.0, 0.1, '床のカルテ', ['床にカルテが散らばっている。どれも濡れて、字がにじんでいる。'], '', { photo: 'th-ka-floor' }),
  T('SH_SINK', 'SHIN', 8.8, 9.2, 1.0, '洗面台', ['蛇口から、水がひとすじ流れ続けている。止めても、止まらない。', '排水口の奥で、ごぼごぼと音がする。'], '水道は、とっくに止まっているはずなのに。', { photo: 'th-sh-sink' }),
  T('KD_FOOT', 'KAIDAN', 14.5, 12.0, 0.1, '濡れた足跡', ['地下への階段から上がって来た、濡れた足跡。裸足の跡が、いくつも重なっている。', '階段ホールの真ん中で、ぷつりと消えている。'], '', { photo: 'th-kd-foot' }),
  T('KD_STAIRS', 'KAIDAN', 13.4, 11.3, 0.4, '崩れた階段', ['地下への階段が、途中から崩れ落ちている。手すりが曲がって、下は真っ暗。', '下の水の中に、折れた段が積み重なっているのが見える。'], '降りられない。……ほかの道を探す。', { photo: 'th-kd-stairs' }),
  T('KD_LIFT', 'KAIDAN', 19.85, 13.95, 1.3,   /* 1.3.0 (#5): the lift moved to the east wall */ '止まったエレベーター', ['エレベーターの扉が、手のひらの幅だけ開いたまま止まっている。すき間の奥は、真っ暗な縦穴。', 'ボタンを押しても、灯りはつかない。'], '電気が来ていない。', { photo: 'th-kd-lift' }),
  T('BR_WATER', 'B_ROKA', 6.0, 7.5, 0.1, '地下の廊下の水', ['くるぶしまでの水。壁のすき間から、雨水が流れこんでいる。', '水の底に、割れたガラスが光っている。'], '', { photo: 'th-br-water' }),
  T('PU_GAUGE', 'PUMP', 1.6, 9.08, 1.5, '水位計', ['壁の水位計。針が、赤い目盛りの手前でふるえている。'], '', { photo: 'th-pu-gauge' }),
  T('JI_PHOTO', 'JIMU', 7.3, 9.06, 1.5, '職員の写真', ['白衣の職員の集合写真。前の列の端の、若い女の人の顔だけ、水のしみで見えなくなっている。'], '', { photo: 'th-ji-photo' }),
  T('RE_DRAWER', 'REIAN', 10.0, 1.0, 1.0, '遺体の保管庫', ['金属の引き出しが並んでいる。一つだけ少し開いて、中から水が垂れている。', '中は空だ。底に、水がたまっているだけ。'], '', { photo: 'th-re-drawer' }),
  T('MO_DOOR', 'MOUTH', 1.5, -0.8, 1.6, '防水扉の窓', ['厚い鉄の扉に、小さな丸い窓。向こうは真っ暗。', '窓の内側に、水の筋が垂れている。'], '', { photo: 'th-mo-door' }),
  T('P1_LEAK', 'P1', 3.3, -12.0, 2.5, '配管の水もれ', ['天井の配管の継ぎ目から、水が噴き出している。'], '', { photo: 'th-p1-leak' }),
  T('P1_HAIR', 'P1', 1.75, -16.0, 1.3, '配管の髪', ['壁の配管に、長い黒髪がからまっている。何本も。'], '女の人の髪だ。', { photo: 'th-p1-hair' }),
  T('P2_HANDS', 'P2', -7.2, -41.15, 0.6, '濡れた手の跡', ['水の線のすぐ上の壁に、濡れた手の跡が並んでいる。奥からこちらへ、壁に手をつきながら来たように。右手、右手、左手、右手。……数が合わない。'], '足跡は、一つもない。', { photo: 'th-p2-hands' }),
  // 1.6.0 (4th play test #2 「水に浮いている紙などもアイテムみたいな形で表示するべきです。写真も」): the papers on the water are documents now (docs: DOC_F_*)
  T('P4_GLASS', 'P4B', 6.0, -82.2, 0.25, '割れた瓶', ['割れたガラス瓶の破片が、床に散らばっている。つんと鼻を刺すにおい。ホルマリン（標本を腐らせないための薬）だ。'], '', { photo: 'th-p4-glass' }),
  T('P5_DRAG', 'P5', 8.6, -89.0, 0.1, '引きずった跡', ['湿った床に、何かを引きずった跡。奥から来て、奥へ戻っている。'], '', { photo: 'th-p5-drag' }),
  // 1.9.0: the cistern
  T('QT_WATER', 'QT', 5.75, -71.6, 0.6, '足場の下の水', ['手すりの下は、黒い水。懐中電灯を向けても、底が見えない。', '光の先で、白いものがゆっくり裏返って、また沈んだ。'], '……布だ。布だと思う。', { photo: 'th-qt-water' }),
  T('QT_SEVEN', 'QT', 0.72, -62.4, 1.5, '壁の「7」', ['壁のコンクリートに、石でひっかいた字。「7」「7」「7」。', '上の字は小さくそろっている。下へいくほど、大きく、ゆがんでいく。'], '蓮さんは、ここで水が引くのを待ったんだ。……一晩じゅう。', { photo: 'th-qt-seven' }),
  T('Q3_LINE', 'Q3', 3.72, -47.0, 1.3, '壁の水の跡', ['壁の、胸の高さに、茶色い水の跡。', 'その上に、もう一本。天井のすぐ下に、爪の跡のついた線。'], '天井まで、水が来た夜がある。', { photo: 'th-q3-line' }),
  T('HY_TANK', 'HYOHON', 6.3, -104.0, 0.4, 'ホルマリンの槽', ['床に埋めた大きな槽に、黄色く濁った液がたまっている。表面に、白い布の切れ端と、太いゴムのホースが浮いている。', '槽のふちに、太い糸と、外科の針が何本も落ちている。'], '見ないほうがいい。', { photo: 'th-hy-tank' }),
  T('HY_JARS', 'HYOHON', 12.6, -106.2, 2.25, '標本の瓶の列', ['壁の棚に、ガラス瓶が何十本も並んでいる。黄色い液の中に、人の臓器。', 'ラベルは番号だけ。名前は、どこにも書いていない。'], '', { photo: 'th-hy-jars' }),
  // 1.7.0 (5th play test #9 「ホルマリン漬けは調べられるようにして具体的に何かを記載してほしい。最低でも２０種類」): 22 jars of the
  // shelves and the floor, each [E] - what it is, a detail, the tag on its neck (number, date); the picture is the jar itself (in-game render)
  T('HY_JAR01', 'HYOHON', 12.73, -106.8, 1.21, '標本の瓶（眼球）', ['眼球が二つ、液の中で同じ方向を向いている。片方だけ、虹彩が薄い茶色。', '首の荷札「第十二号　平成九年二月　両眼」。'], '片方ずつ、別の人の目かもしれない。', { photo: 'jar-eyes', size: 0.3 }),
  T('HY_JAR02', 'HYOHON', 12.73, -105.3, 1.21, '標本の瓶（足）', ['左足。土踏まずが高い。足の裏に、古い釘を踏んだような丸い傷あと。', '首の荷札「第十三号　平成九年四月　左足」。'], '釘を踏んだ日のことを、家族は覚えているだろうか。', { photo: 'jar-foot', size: 0.3 }),
  T('HY_JAR03', 'HYOHON', 12.73, -104.1, 1.21, '標本の瓶（心臓）', ['心臓。太い血管の切り口が、三つ上を向いている。表面に、白い脂がまだらについている。', '首の荷札「第九号　平成八年十一月」。……七番ではない。'], '七番は、これじゃない。……でも、これにも名前があった。', { photo: 'jar-heart', size: 0.3 }),
  T('HY_JAR04', 'HYOHON', 12.73, -102.9, 1.21, '標本の瓶（脳）', ['脳。左右の真ん中で、きれいに切り分けてある。切り口の白と灰色の層。', '首の荷札「第十六号　平成九年九月　脳」。'], '考えたことも、覚えていたことも、ここに。', { photo: 'jar-brain', size: 0.3 }),
  T('HY_JAR05', 'HYOHON', 12.73, -101.1, 1.21, '標本の瓶（指）', ['切り落とされた指が四本。人差し指の爪だけ、きれいに整えてある。', '首の荷札「第十八号　平成十年四月　右手指」。'], '爪を切ったばかりの手だ。', { photo: 'jar-fingers', size: 0.3 }),
  T('HY_JAR06', 'HYOHON', 12.73, -105.3, 1.71, '標本の瓶（腎臓）', ['腎臓が二つ、並んで浮いている。片方だけ、ひとまわり小さい。', '首の荷札「第二十三号　平成十年十二月　両腎」。'], '小さいほうを、ずっとかばって生きた人だ。', { photo: 'jar-kidney', size: 0.3 }),
  T('HY_JAR07', 'HYOHON', 12.73, -103.8, 1.71, '標本の瓶（眼球）', ['小さな眼球が一つ。子どもの目だ。視神経が、糸のように長く垂れている。', '首の荷札「第二十号　平成十年八月」。名前の欄は、墨で塗りつぶしてある。'], '名前だけ、どうしてそんなに消したかったんだろう。', { photo: 'jar-eyes', size: 0.3 }),
  T('HY_JAR08', 'HYOHON', 12.73, -102.3, 1.71, '標本の瓶（手）', ['右手。指を開いて、手のひらをガラスに押し当てている。中から、外へ。', '首の荷札「第十四号　平成九年五月　右手」。'], '目をそらしたあとも、手のひらがこっちを向いている。', { photo: 'jar-hand', size: 0.3 }),
  T('HY_JAR09', 'HYOHON', 5.27, -106.8, 1.21, '標本の瓶（手）', ['左手。手の甲に、細い傷が何本も平行に走っている。', '首の荷札「第二十一号　平成十年十月」。'], '猫を飼っていたのかな。……ひなたの手にも、同じ傷がある。', { photo: 'jar-hand', size: 0.3 }),
  T('HY_JAR10', 'HYOHON', 5.27, -105.3, 1.21, '標本の瓶（心臓）', ['小さな心臓。手のひらに乗りそうなくらい。', '首の荷札「第二十二号　平成十年十二月　小児」。'], '……小さすぎる。', { photo: 'jar-heart', size: 0.3 }),
  T('HY_JAR11', 'HYOHON', 5.27, -104.1, 1.21, '標本の瓶（脳）', ['脳の表面に、赤黒いしみが広がっている。', '首の荷札「第二十六号　平成十一年三月」。字が、ほかの札よりあわてている。'], '急いで書いた字だ。誰かに見つかりそうだったのか。', { photo: 'jar-brain', size: 0.3 }),
  T('HY_JAR12', 'HYOHON', 5.27, -102.3, 1.21, '標本の瓶（指）', ['指が三本。薬指に、指輪の跡が白く残っている。', '首の荷札「第二十四号　平成十一年一月」。'], '指輪は、家族に返したんだろうか。', { photo: 'jar-fingers', size: 0.3 }),
  T('HY_JAR13', 'HYOHON', 5.27, -106.8, 1.71, '標本の瓶（手）', ['右手。薬指の付け根に、指輪の跡。爪の間に、黒い土。', '首の荷札「第三十三号　平成十一年九月十五日」。……あの夜の日付だ。'], '閉じこめられた夜に、誰が札を書いたんだろう。', { photo: 'jar-hand', size: 0.3 }),
  T('HY_JAR14', 'HYOHON', 5.27, -105.6, 1.71, '標本の瓶（心臓）', ['心臓の片側が、黒っぽく変色している。発作の跡だろうか。', '首の荷札「第十五号　平成九年七月」。'], '苦しかっただろうな。', { photo: 'jar-heart', size: 0.3 }),
  T('HY_JAR15', 'HYOHON', 5.27, -103.8, 1.71, '標本の瓶（足）', ['足首から先。爪が一枚、はがれかけて、液の中でゆれている。', '首の荷札「第二十九号　平成十一年六月」。'], '液は、動いていないはずなのに。', { photo: 'jar-foot', size: 0.3 }),
  T('HY_JAR16', 'HYOHON', 5.27, -102.6, 1.71, '標本の瓶（指）', ['親指が一本だけ。爪が、赤いマニキュアのまま。', '首の荷札「第三十号　平成十一年七月」。'], 'どこかへ出かけるつもりで、塗ったんだ。', { photo: 'jar-fingers', size: 0.3 }),
  T('HY_JAR17', 'HYOHON', 12.3, -106.55, 0.3, '標本の瓶（腕）', ['前腕。手首に、病院の名札のバンドが巻かれたまま。字は、液ににじんで読めない。', '首の荷札「第二十五号　平成十一年二月　右前腕」。'], '名札を外す時間も、なかった。', { photo: 'jar-arm', size: 0.45 }),
  T('HY_JAR18', 'HYOHON', 12.3, -105.2, 0.3, '標本の瓶（足）', ['大きな瓶に、すねから下の足。かかとが、ガラスの底に押しつけられて白い。', '首の荷札「第八号　平成八年十月　左下腿」。'], '立とうとしているみたいに見える。', { photo: 'jar-foot', size: 0.45 }),
  T('HY_JAR19', 'HYOHON', 12.3, -103.5, 0.3, '標本の瓶（脳）', ['大きな瓶の底に、脳が沈んでいる。上の液は、ほとんど透けない。', '首の荷札「第三十一号　平成十一年八月」。九月の、ひと月前だ。'], 'このころは、まだ続けるつもりだったんだ。', { photo: 'jar-brain', size: 0.45 }),
  T('HY_JAR20', 'HYOHON', 12.3, -101.6, 0.3, '標本の瓶（腕）', ['ひじから先の腕。骨の切り口が、のこぎりの跡で波打っている。', '首の荷札「第十号　平成八年十二月」。'], '急いで切ったような跡だ。', { photo: 'jar-arm', size: 0.45 }),
  T('HY_JAR21', 'HYOHON', 5.7, -106.55, 0.3, '標本の瓶（足）', ['大きな瓶に、右足。足の甲に、青い血管が浮いたまま固まっている。', '首の荷札「第十九号　平成十年六月　右下腿」。'], 'ほかの瓶より、ほこりが少ない。', { photo: 'jar-foot', size: 0.45 }),
  T('HY_JAR22', 'HYOHON', 5.7, -101.5, 0.3, '標本の瓶（腕）', ['大きな瓶に、肩から先の腕が丸ごと。指が、少しだけ曲がっている。', '首の荷札「第二十七号　平成十一年四月　左上肢」。'], 'さっきは、指が伸びていなかったか。', { photo: 'jar-arm', size: 0.45 }),
  // 1.5.0 (3rd play test #10): a label and a tape on the way; (#14) the mortuary, the last room, has something to say at every wall
  T('P4_LABELS', 'P4B', 1.0, -82.55, 1.4, '壁に貼られたラベル', ['瓶からはがしたラベルが、壁に何十枚も貼ってある。「第三号　右腕」「第十一号　眼球」「第十七号　皮膚（背）」「第七号　心臓」。', 'どのラベルにも、名前の欄に赤い線。上に「合成標本へ」と書きこんである。'], '一つ一つが、誰かの体だった。', { photo: 'th-p4-labels' }),
  T('HY_TAPE', 'HYOHON', 10.4, -101.0, 0.1, '床のカセットレコーダー', ['床に、古いカセットレコーダー。ラベルに「口述　九月」。', '再生ボタンを押すと、男の声が流れた。'], '葛城医師の声だ。……水に流されて、ここまで来たのか。', { photo: 'th-hy-tape' }),
  T('RE_BOARD', 'REIAN', 6.05, 1.4, 1.5, '搬出の記録板', ['壁の白い板に、ご遺体を送り出した日付が並んでいる。', '「平成十一年九月十六日　なし」「十七日　なし」。……そのあと、板には何も書かれていない。'], '行方不明の技師、浅井早苗さんの名前は、どこにもない。出て行った記録が、ない。', { photo: 'th-re-board' }),
  T('RE_TAGS', 'REIAN', 6.4, 2.55, 0.8, '足札の箱', ['机の上の箱に、ご遺体の足に結ぶ札が束になっている。', '「浅井庄一　平成八年三月」。「解剖ののち、ご家族へ返送」の「返送」が線で消され、「保存」と書き直してある。'], '「返送」が、「保存」に。……家には、何が帰ったんだろう。', { photo: 'th-re-tags', size: 0.4 }),
  T('RE_INCENSE', 'REIAN', 9.9, 5.35, 0.1, '線香立て', ['ストレッチャーの足もとの床に、小さな線香立てと、短いろうそく。灰が、まだ新しい。', '下に、古い名刺。「看護師　宮下」。'], '看護師さんの名刺だ。……毎年、ここに来ていたのかもしれない。', { photo: 'th-re-incense', size: 0.4 }),
  T('RE_COAT', 'REIAN', 7.4, 5.95, 1.5, '壁の白衣', ['壁のフックに、白衣が一着。胸の名札は「葛城」。', 'ポケットに、印鑑だけ押した「臓器保存の同意書」の束。家族の名前の欄は、どれも空いている。'], '家族の名前より先に、判が押してある。', { photo: 'th-re-coat' }),
  T('RE_SHEET', 'REIAN', 11.7, 4.6, 0.7, 'シーツの盛り上がり', ['ストレッチャーのシーツが、人の形に盛り上がっている。', 'そっとめくると、濡れた検査着が丸めてあるだけ。胸に「検査科」の刺しゅう。'], '早苗さんの服……？　誰が、ここへ運んだんだろう。', { photo: 'th-re-sheet' }),
  T('RE_SIGN', 'REIAN', 13.9, 1.2, 1.8, '搬出口の札', ['搬出口の上に、色あせた札。「ご遺族のもとへ　ここからお送りします」。'], 'ここは、亡くなった人が家へ帰る出口だ。', { photo: 'th-re-sign' }),
  T('HY_COAT', 'HYOHON', 10.8, -107.4, 0.4, '白衣の切れ端', ['戸棚の下に、白衣の切れ端が落ちている。胸のポケットに、水を吸った手帳。表紙に「葛城」。', '「七番は、まだ棚に置く。ほかは、少しずつ槽へ。」', '「当直が、夜中に槽のふたが鳴ると言う。馬鹿な。」……そこから先は、にじんで読めない。'], '槽のふたは、どこにもない。', { photo: 'th-hy-coat' }),
];

// ---------------------------------------------------------------- stages
const stages = {
  goal: { title: '七番の瓶を持って来て、ひなたと二人で病院を出る', short: '七番の瓶を取って、二人で外へ出る', sub: '鎖を外させるには、瓶を持って来るしかない。', meter: '進み' },
  levels: [
    { id: 'L1', name: '鎖の扉', title: 'ひなたと話し、扉の外の黒木さんと話し、受付で地下への鍵を探す', recap: '私は戸川湊、大学一年。幼なじみのひなたと心霊動画を撮りに来た廃病院で、地元の先輩の黒木さんに携帯を取られ、正面の扉を外から鎖で閉められた。「地下の標本室の、七番の瓶を持って来い」。', text: '左上の目標を、一つずつ。', unlocks: ['front'] },
    { id: 'L2', name: '一階の病棟', title: 'カルテ庫で「七」の手がかりを探し、階段の防火扉を開けて地下へ降りる', recap: '黒木さんの弟の蓮さんは、去年この地下に入ってから話さなくなり、「7」とばかり書いている。受付で階段の防火扉の鍵を見つけた。標本室は研究棟の地下にある。', text: '地下へ降りる道は、階段ホールの防火扉の奥。', unlocks: ['ward', 'down'] },
    { id: 'L3', name: '水の地下', title: '発電機を動かし、ひなたと無線を合わせ、防水扉の先の長い通路を標本室まで行く', recap: 'はしごで地下へ降りた。地下は水につかっている。標本室のある研究棟へは、長い通路を通って行く。1999年の台風の夜、検査技師の浅井早苗さんが行方不明になった。', text: '通路は長い。非常灯をつけておけば、帰り道が明るい。', unlocks: ['b1', 'passage'] },
    { id: 'L4', name: '七番の瓶', title: '七番の瓶を取り、止水弁で「あれ」を止めながら防水扉まで戻る。止まったポンプを動かし、ひなたを助ける', recap: '水の中に「あれ」がいた。あれは水のない所へは来られない。止水弁を回すと、その前後の水が抜けて、あれは止まる。通路の突き当たりの標本室に着いた。戸棚の奥に、七番の瓶がある。', text: '瓶を持っていると、あれが来る。止水弁で止めて、防水扉まで逃げる。', unlocks: [] },
    { id: 'L5', name: '水無瀬病院の謎', title: '病理事務室で、七番の瓶が誰の物かを確かめ、瓶をどうするか決める', recap: '防水扉を閉めて、あれを通路に閉じこめた。ポンプ室のひなたを助けた。瓶の首には「検査科　浅井早苗」の名札と、小さな鍵が結んであった。', text: '台帳の棚の鍵は、名札についていた小さな鍵。', unlocks: [] },
  ],
  facts: [
    { from: 'L1', text: '黒木さんは、正面の扉に外から鎖をかけた。七番の瓶を持って来るまで外さないと言った。' },
    { from: 'L1', text: '黒木さんの弟の蓮さんは、去年この病院の地下に入ってから話さなくなった。紙に「7」とばかり書いている。' },
    { from: 'L2', text: '病院は1999年の台風で地下が水につかり、閉院した。その夜、検査技師の浅井早苗さんが行方不明になった。' },
    { from: 'L2', text: 'カルテ「浅井庄一」（1996年に死亡）の表紙に「七」の付箋。病理解剖をしたのは、副院長の葛城。' },
    { from: 'L4', text: 'あれは、水のある所しか進めない。止水弁を回して水を抜けば、そこで止まる（水は、しばらくで戻る）。台の上のロッカーに隠れれば、見失う。' },
    { from: 'L4', text: '標本室からの帰り道は二つ。水の通路を回る道と、二枚目の防水扉の手前の鉄の扉から貯水槽を抜ける近道。' },
  ],
  unlocks: {
    front: { name: '玄関ホール・外来の待合・受付・一階の廊下', icon: 'home', desc: '最初から歩ける。' },
    ward: { name: 'カルテ庫・診察室・階段ホール', icon: 'door', desc: 'ひなたと黒木さんの話を聞いたあと。' },
    down: { name: '地下へのはしご', icon: 'stairs', desc: '階段ホールの防火扉を、受付の鍵で開けた先。階段は崩れているので、点検口のはしごで降りる。' },
    b1: { name: '地下の廊下・ポンプ室・病理事務室・霊安室', icon: 'door', desc: '地下へ降りると歩ける。' },
    passage: { name: '研究棟への長い通路と病理標本室', icon: 'door', desc: '防水扉のハンドルを回して開ける。' },
  },
};

// ---------------------------------------------------------------- tasks
const stepRoom = (text, room, body) => ({ text, body, done: 'room', room });
const stepLook = (st, text, body) => ({ text, body, done: 'look', emphasis: `station:${st}` });
const stepDo = (text, body) => ({ text, body, done: 'task' });
const tasks = [
  // L1
  { id: 'T_HINA', stage: 'L1', room: 'GENKAN', station: 'S_HINA1', title: 'ひなたと話す',
    meaning: '閉じこめられた。どうするか、ひなたと決める。', hint: '玄関ホールの左の、長椅子のそば。',
    steps: [stepLook('S_HINA1', 'ひなたの前に立つ', '左の長椅子のそば。'), stepDo('[E] で話す')] },
  { id: 'T_FRONT', stage: 'L1', room: 'GENKAN', station: 'S_FRONT', needs: ['T_HINA'], title: '鎖の扉ごしに、黒木さんと話す',
    meaning: 'なぜ七番の瓶なのか。本当に、持って来れば開けてくれるのか。', hint: '玄関ホールの南の、ガラスの正面の扉。',
    steps: [stepLook('S_FRONT', '正面の扉の前に立つ', '鎖のすき間から、外の光が見える。'), stepDo('[E] で話しかける')] },
  { id: 'T_KEY', stage: 'L1', room: 'UKE', station: 'S_KEYBOX', needs: ['T_FRONT'], title: '受付のキーボックスで、地下への鍵を探す',
    meaning: '地下へ降りる道は、階段ホールの防火扉の奥。その鍵を探す。', hint: '外来の待合をまっすぐ抜けた、突き当たりの扉から受付の中へ。奥の壁のキーボックス。',
    steps: [stepRoom('外来の待合を抜けて、受付の中へ', 'UKE', '待合の、突き当たりの扉。'), stepLook('S_KEYBOX', '奥の壁のキーボックスの前に立つ'), stepDo('[E] で鍵を探す')] },
  // L2
  { id: 'T_KARTE', stage: 'L2', room: 'KARTE', title: 'カルテ庫で「七」の手がかりを探す',
    meaning: '七番の瓶の「七」が何の番号なのか。病院の記録が残っているのは、カルテ庫。', hint: '一階の廊下の西の端の扉。東の壁の机に、カルテが一冊。',
    steps: [stepRoom('一階の廊下の西の、カルテ庫へ', 'KARTE'), stepDo('机のカルテを読む', '東の壁の机。')] },
  { id: 'T_KAIDAN', stage: 'L2', room: 'KAIDAN', needs: ['T_KARTE'], title: '階段ホールの防火扉を開けて、地下へ降りる',
    meaning: '標本室は、研究棟の地下。本館の地下から、長い通路で行く。', hint: '一階の廊下の東の、南京錠のかかった防火扉。受付の鍵で開く。',
    steps: [stepRoom('受付の鍵で防火扉を開けて、階段ホールへ', 'KAIDAN'), stepRoom('点検口のはしごで地下へ降りる', 'B_STAIR', '階段は崩れている。東の壁のはしごの前で [E]。')] },
  // L3
  { id: 'T_GEN', stage: 'L3', room: 'PUMP', station: 'S_GEN', title: 'ポンプ室の非常用発電機を動かす',
    meaning: '地下は水につかっている。発電機が動けば、排水ポンプで水を抜ける。非常灯もつく。', hint: '地下の廊下の西の、ポンプ室。西の壁の大きな機械。',
    minigame: { type: 'pump-gauge', cfg: { title: '発電機の燃料を送る', help: '手押しのポンプで燃料を送る。押すたびに針が上がり、少しずつ下がる。針を緑の帯に保って、下の目盛りを満たす。', lo: 0.55, hi: 0.8, per: 0.1, leak: 0.13, sec: 3, look: 'pump', ok: '発電機が、低くうなりはじめた。' } },
    steps: [stepRoom('地下の廊下の西の、ポンプ室へ', 'PUMP'), stepLook('S_GEN', '西の壁の発電機の前に立つ'), stepDo('[E] で燃料を送る')] },
  { id: 'T_RADIO', stage: 'L3', room: 'PUMP', station: 'S_HINA2', needs: ['T_GEN'], title: 'ひなたと無線の周波数を合わせる',
    meaning: 'ひなたは足を痛めて、ここに残る。私が奥へ行くあいだ、無線でつながっていられるように。', hint: 'ポンプ室の奥の、机のそばのひなた。',
    minigame: { type: 'tune-radio', cfg: { title: '無線機の周波数を合わせる', help: 'つまみを回して、雑音の奥のひなたの声を探す。合ったところで少し止める。', target: 0.41, width: 0.04, hold: 1.0, lo: '1', hi: '20', unit: 'ch', ok: '「……聞こえる？　湊」ひなたの声が、手の中の無線機から聞こえた。' } },
    steps: [stepLook('S_HINA2', 'ひなたの前に立つ'), stepDo('[E] で周波数を合わせる')] },
  { id: 'T_BOUSUI', stage: 'L3', room: 'MOUTH', needs: ['T_RADIO'], title: '防水扉のハンドルを回して開ける',
    meaning: '研究棟への通路は、厚い鉄の防水扉の向こう。ハンドルで閉めてある。', hint: '地下の廊下の西の端から、防水扉の前へ。北の壁の鉄の扉。',
    minigame: { type: 'timing', cfg: { title: '防水扉のハンドルを回す', help: '錆びたハンドルに体重をかける。揺れる印が赤い帯に来た瞬間に押す。三回で回りきる。', need: 3, half: 0.12, speed: 1.1, look: 'hammer', ok: 'ハンドルが回りきった。扉が、重くきしんで開く。' } },
    steps: [stepRoom('地下の廊下の西の、防水扉の前へ', 'MOUTH'), stepDo('防水扉に向いて [E] でハンドルを回す', '北の壁の鉄の扉。')] },
  { id: 'T_LAMP1', stage: 'L3', room: 'P1', station: 'S_LAMP1', needs: ['T_BOUSUI'], title: '配管の通路の非常灯をつける',
    meaning: '発電機が動いているので、通路の非常灯がつく。帰りに走るとき、道が見えるように。', hint: '防水扉を抜けてすぐ、左の壁の灰色の箱。',
    steps: [stepLook('S_LAMP1', '壁のスイッチの前に立つ'), stepDo('[E] でつける')] },
  { id: 'T_LAMP2', stage: 'L3', room: 'P3', station: 'S_LAMP2', needs: ['T_LAMP1'], title: '水の通路の非常灯をつける',
    meaning: 'ここから先は、水がひざまで来る。足もとの見えるうちに、明かりを一つつけておく。', hint: '配管の通路を北へ、突き当たりを左の低い通路（しゃがんで進む）、その先を右。水の通路の入口の左の壁。',
    steps: [stepRoom('配管の通路を北へ進む', 'P1'), stepRoom('突き当たりを左、低い通路をしゃがんで進む', 'P2', 'しゃがむと通れる。配管が低い。'), stepRoom('右へ曲がって、水の通路へ', 'P3'), stepLook('S_LAMP2', '壁のスイッチの前に立つ'), stepDo('[E] でつける')] },
  { id: 'T_LAMP3', stage: 'L3', room: 'P4A', station: 'S_LAMP3', optional: true, needs: ['T_LAMP2'], title: '（寄り道）二枚目の防水扉の手前の非常灯をつける',
    meaning: '角を曲がると、うしろの明かりが届かない。鉄の扉を開ける前に、手もとを明るくする。', hint: '水の通路を北の突き当たりまで歩き、右へ。',
    steps: [stepRoom('水の通路を北の突き当たりまで歩く', 'P4A', '水がひざまである。ゆっくりしか歩けない。'), stepLook('S_LAMP3', '壁のスイッチの前に立つ'), stepDo('[E] でつける')] },
  { id: 'T_GATE', stage: 'L3', room: 'P4A', needs: ['T_LAMP2'], title: '二枚目の防水扉を開ける',
    meaning: '標本室へは、この扉の先。', hint: '水の通路を突き当たりまで歩いて、右へ。窓のある鉄の扉。',
    steps: [stepRoom('水の通路を突き当たりまで歩いて、右へ', 'P4A', '水がひざまである。ゆっくりしか歩けない。'), { text: '窓のある鉄の扉に向いて [E]', done: 'task' }] },
  { id: 'T_POST', stage: 'L3', room: 'P4B', needs: ['T_GATE'], title: '止水弁を回して、来るものを止める',
    meaning: 'あれは水のない所へは来られない。止水弁を回せば、その前後の水が抜ける。帰りに必ず使う。', hint: '扉の先の、壁の両側に赤いハンドルがあるところ。弁に向いて [E]。',
    steps: [{ text: '止水弁に向いて [E] で回す', done: 'task' }] },
  { id: 'T_LAMP4', stage: 'L3', room: 'P5', station: 'S_LAMP4', needs: ['T_POST'], title: '下りの通路の非常灯をつける',
    meaning: '標本室は、この通路の突き当たり。あれが来ても見えるように、明るくしてから入る。', hint: '通路の東の突き当たりを左（北）へ。入口の右の壁。',
    steps: [stepRoom('通路の東の端から、北の下りの通路へ', 'P5'), stepLook('S_LAMP4', '壁のスイッチの前に立つ'), stepDo('[E] でつける')] },
  { id: 'T_HYOHON', stage: 'L3', room: 'HYOHON', needs: ['T_LAMP4'], title: '通路の突き当たりの、病理標本室に入る',
    meaning: '七番の瓶は、病理標本室にある。', hint: '下りの通路の突き当たりの扉。',
    steps: [stepRoom('突き当たりの扉を開けて、病理標本室へ', 'HYOHON')] },
  // L4
  { id: 'T_JAR', stage: 'L4', room: 'HYOHON', station: 'S_SHELF', title: '戸棚から七番の瓶を取り出す',
    meaning: '黒木さんが「持って来い」と言った瓶。持って帰れば、鎖は外される。', hint: '標本室の北の壁の、ガラス戸の戸棚。',
    minigame: { type: 'steady-hand', cfg: { title: '瓶をそっと持ち上げる', help: '瓶の首には、ひもで何かが結んである。液をこぼさないように、指先（印）をゆっくり動く輪の中に保つ。', sec: 6, r: 0.2, speed: 0.6, look: 'flame', ok: '七番の瓶を、戸棚から出した。' } },
    steps: [stepLook('S_SHELF', '北の壁の戸棚の前に立つ'), stepDo('[E] で瓶を取り出す')] },
  { id: 'T_ESCAPE', stage: 'L4', room: 'MOUTH', needs: ['T_JAR'], title: '瓶を持って、本館の防水扉まで逃げる',
    meaning: '瓶を持っていると、あれが追ってくる。止水弁で止めながら、防水扉まで戻る。', hint: '左の鉄の扉から貯水槽を渡る近道か、正面の二枚目の防水扉から来た道か。どちらも配管の通路に出る。',
    steps: [{ ...stepRoom('下りの通路を抜ける', 'P4B', '後ろから来たら、止水弁に [E]。'), past: ['P4A', 'P3', 'Q1', 'QT', 'Q3', 'P2', 'P1', 'MOUTH'] }, { ...stepRoom('左の扉（近道）か、正面の防水扉（来た道）へ', 'P4A', '近道は、止水弁を二つ回して足場を渡る。'), past: ['P3', 'Q1', 'QT', 'Q3', 'P2', 'P1', 'MOUTH'] }, { ...stepRoom('水の通路を戻り、低い通路へ', 'P2'), past: ['P1', 'MOUTH'], byRoom: { Q1: '止水弁を回して足場を渡る', QT: '止水弁を回して足場を渡り、奥の扉へ', Q3: '奥の扉の閂を外して、外へ出る' } }, { ...stepRoom('配管の通路を戻る', 'P1'), past: ['MOUTH'] }, stepRoom('防水扉を抜けて、本館へ', 'MOUTH')] },
  { id: 'T_SEAL', stage: 'L4', room: 'MOUTH', needs: ['T_ESCAPE'], title: '防水扉を閉める',
    meaning: '閉めてハンドルを回せば、水も、あれも通らない。', hint: '抜けてきたばかりの、北の壁の防水扉。',
    steps: [stepDo('防水扉に向いて [E] ですぐに閉める')] },
  { id: 'T_RESCUE', stage: 'L4', room: 'PUMP', station: 'S_PUMPSW', needs: ['T_SEAL'], title: 'ポンプ室へ行き、止まった排水ポンプを動かす',
    meaning: 'ひなたの無線が切れた。ポンプ室に水がたまっている。ポンプを動かさないと、ひなたが危ない。', hint: '地下の廊下の西の、ポンプ室。東の壁の制御盤。',
    minigame: { type: 'pump-gauge', cfg: { title: '排水ポンプを動かす', help: '手動のレバーで、ポンプに呼び水の圧をかける。針を緑の帯に保って、下の目盛りを満たす。', lo: 0.5, hi: 0.78, per: 0.1, leak: 0.16, sec: 3.5, look: 'pump', ok: 'ポンプが回りだした。水が、渦を巻いて引いていく。' } },
    steps: [stepRoom('地下の廊下の西の、ポンプ室へ', 'PUMP'), stepLook('S_PUMPSW', '東の壁の制御盤の前に立つ'), stepDo('[E] でポンプを動かす')] },
  // L5
  { id: 'T_LEDGER', stage: 'L5', room: 'JIMU', station: 'S_CAB', title: '病理事務室の台帳の棚を開け、標本と名前を照らし合わせる',
    meaning: '名札についていた小さな鍵は、この棚の鍵かもしれない。標本の番号と、亡くなった人の名前がつながる。', hint: '地下の廊下の、ポンプ室のとなりの部屋。奥（南）の壁の、鍵のかかった棚。',
    minigame: { type: 'sort-items', cfg: { title: '台帳の番号と、カルテの名前を照らし合わせる', help: '台帳には番号と年と臓器だけ。棚のカルテの写しを、同じ年・同じ臓器の番号へ運ぶ。', bins: [{ id: 'n3', label: '二番（1994年・肺）' }, { id: 'n5', label: '五番（1995年・肝臓）' }, { id: 'n6', label: '六番（1995年・脳）' }, { id: 'n7', label: '七番（1996年・心臓）' }], items: [{ id: 'a', label: '浅井庄一（1996年3月・心不全）', bin: 'n7', why: '心不全は、心臓の病気。亡くなったのは1996年。' }, { id: 'b', label: '田村ふみ（1995年7月・脳出血）', bin: 'n6', why: '脳出血は、脳の病気。' }, { id: 'c', label: '小野寺功（1994年2月・肺炎）', bin: 'n3', why: '肺炎は、肺の病気。亡くなったのは1994年。' }, { id: 'd', label: '森川清（1995年11月・肝硬変）', bin: 'n5', why: '肝硬変は、肝臓の病気。' }], ok: '番号に、名前が戻った。七番は、浅井庄一さんの心臓。' } },
    steps: [stepRoom('地下の廊下の、病理事務室へ', 'JIMU'), stepLook('S_CAB', '奥（南）の壁の棚の前に立つ'), stepDo('[E] で名札の鍵を使う')] },
  { id: 'T_THINK', stage: 'L5', room: 'JIMU', station: 'S_DESK', needs: ['T_LEDGER'], title: '集めた物を並べて考える',
    meaning: 'ひなたが排水口のふたを押さえているあいだに、集めた物から答えを出す。間違えるたびに、水が上がる。', hint: '病理事務室の南の壁の事務机。',
    steps: [stepLook('S_DESK', '事務机の前に立つ'), stepDo('[E] で、集めた物を並べて考える')] },
  { id: 'T_RETURN', stage: 'L5', room: 'JIMU', station: 'S_DRAIN', needs: ['T_THINK'], title: '七番の瓶を返す',
    meaning: '早苗さんが取り戻しに来たのは、父の心臓だった。返せば、あれはもう追ってこないかもしれない。', hint: '病理事務室の床の排水口。',
    steps: [stepLook('S_DRAIN', '床の排水口の前に立つ'), stepDo('[E] で瓶を返す')] },
  { id: 'T_END', stage: 'L5', room: 'REIAN', station: 'S_HEARSE', needs: ['T_RETURN'], title: 'ひなたと、霊安室の搬出口から外へ出る',
    meaning: '搬出口の鍵がある。黒木さんの鎖の扉を通らずに、外へ出られる。', hint: '地下の廊下の、霊安室。東の壁の両開きの扉。',
    steps: [stepRoom('地下の廊下の霊安室へ', 'REIAN'), stepLook('S_HEARSE', '東の壁の搬出口の前に立つ'), stepDo('[E] で鍵を開ける')] },
  { id: 'T_REN', stage: 'L5', room: 'GENKAN', station: 'S_FRONT', optional: true, needs: ['T_RETURN'], title: '（蓮さんの携帯を、鎖の扉の黒木さんに渡す）',
    meaning: '蓮さんが地下で何を見たのか、黒木さんは知りたがっていた。携帯に、残っているかもしれない。', hint: '地下の廊下の東の端のはしごで一階へ。玄関ホールの正面の扉。' },
  { id: 'T_GIVE', stage: 'L5', room: 'GENKAN', station: 'S_FRONT', optional: true, needs: ['T_RESCUE'], title: '（瓶を、鎖の扉の黒木さんに渡す）',
    meaning: '言われたとおりに持って来た。渡せば、鎖は外される。', hint: '玄関ホールの正面の扉。' },
  // side quests
  { id: 'T_SQ1', stage: 'L3', room: 'REIAN', station: 'S_SQ1', optional: true, title: '（寄り道）日誌の三枚を、日付の順に並べる',
    meaning: '病院のあちこちに、同じ字の日誌の切れ端がある。三枚を順に読めば、書いた人が何をしようとしていたかが分かる。', hint: '一階の診察室の机、霊安室のストレッチャー、研究棟への下りの通路。三枚そろえて、霊安室の机へ。',
    minigame: { type: 'order-steps', cfg: { title: '日誌：書いた順に', help: '札を二つ続けて押すと入れ替わる。書いた順に並べたら「これで確かめる」。', steps: ['1996年3月：父が死んだ。病理解剖は葛城先生。「臓器は全部お返ししました」と言われた。', '1999年6月：標本室の戸棚に、父の亡くなった日と同じ日付の瓶。ラベルは番号だけ。「7」。', '1999年9月10日：葛城先生の机から、台帳の棚の鍵を持ち出した。名前を、家族に返す。', '1999年9月15日：台風。今夜なら、誰も地下へ来ない。お父さんを、連れて帰る。　浅井早苗'], seed: 4, ok: '日誌がつながった。書いたのは浅井早苗さん。七番は、早苗さんの父の心臓だった。' } },
    steps: [{ text: '日誌の切れ端を三枚集める', body: '診察室の机・霊安室のストレッチャー・下りの通路。', done: 'look', emphasis: 'station:S_SQ1' }, stepDo('霊安室の机で、[E] で書いた順に並べる')] },
  { id: 'T_SQ2', stage: 'L3', room: 'P3', optional: true, title: '（寄り道）水の通路の、詰まった排水口を掃除する',
    meaning: '水の通路の床の排水口が、ごみで詰まっている。掃除すれば、止水弁で抜いた水が戻るのが遅くなる。', hint: '水の通路の床。格子の上に、布やごみがたまっている所が三つ。',
    steps: [{ text: '詰まった排水口を三つ掃除する', done: 'task' }] },
  { id: 'T_SQ3', stage: 'L3', room: 'Q3', optional: true, needs: ['T_POST'], title: '（寄り道）貯水槽を渡って、裏の扉の閂を外す',
    meaning: '貯水槽を抜ければ、水の通路と低い通路を通らずに戻れる。先に閂を外しておけば、帰りの近道になる。', hint: '二枚目の防水扉の先、南の壁の鉄の扉から。水に沈んだ足場は、手前の止水弁で水を抜いて渡る。',
    steps: [{ ...stepRoom('二枚目の防水扉の先の、南の壁の鉄の扉へ', 'Q1'), past: ['QT', 'Q3'] }, { ...stepRoom('貯水槽の足場へ上がる', 'QT'), past: ['Q3'] }, stepRoom('止水弁で水を抜いて、足場を渡りきる', 'Q3', '沈んだ所が二つ。弁は一度に一つしか効かない。'), { text: '突き当たりの右の扉に向いて [E] で閂を外す', done: 'task' }] },
];

// ---------------------------------------------------------------- endings
const endings = [
  // 1.5.0 (3rd play test #19 「エンディングが短い」): what came after, told by 湊: the people at the front door, ひなた, 黒木 and 蓮, 早苗 and her
  // father, 葛城, the nurse 宮下, the hospital; the picture changes as the story goes (scenes: the line from which each one shows)
  { id: 'E3', title: '名前を呼ぶ', kind: 'good', kicker: '二十七年ぶりに、名前で呼ばれた', photo: P('end-e3'), requires: { flags: ['end_name'] },
    scenes: [{ at: 3, photo: P('end-e3-b') }, { at: 8, photo: P('end-e3-c') }],
    text: '搬出口の外は、雨が上がりかけていた。ひなたの肩を支えて、坂を下った。\n正面に回ると、黒木さんたちはまだ鎖の前にいた。私たちが裏から出てきたのを見て、黒木さんは何も言わずに鎖を外した。\n空の手を見せると、黒木さんは「そうか」とだけ言って、携帯を返してくれた。その手が、ふるえていた。\n朝、私たちは警察に地下のことを全部話した。台帳と、早苗さんの日誌と、葛城医師のメモを渡した。\n数日後、研究棟の地下の槽の底から、縫い合わされた標本と、一人の女性の遺骨が見つかった。浅井早苗さんだった。腕の中に、七番の瓶があったという。\n---\n台帳の名前をたよりに、三十四人分の標本が、それぞれの家族に返された。葛城医師は十年前に亡くなっていて、罪に問われることはなかった。\n伝言メモの宮下さんは、八十を過ぎていた。「あの夜、扉を開けてと言えなかった」と、警察の人の前で泣いたそうだ。\nひなたの足首は、ひびが入っていた。撮った動画は、二人で消した。\n早苗さんとお父さんは、同じお墓に入った。納骨の日、黒木さんと蓮さんも来た。\n蓮さんは、それから少しずつ話すようになった。最初に言ったのは、「名前、呼んでくれた？」だったという。\n雨の夜、もう排水口は鳴らない。' },
  { id: 'E2', title: '七番の瓶', kind: 'normal', kicker: '標本は、名前のある人に戻った', photo: P('end-e2'), requires: { flags: ['end_return'] },
    scenes: [{ at: 3, photo: P('end-e2-b') }, { at: 8, photo: P('end-e2-c') }],
    text: '搬出口の外は、まだ雨だった。ひなたと二人、ストレッチャーに座りこんで、しばらく動けなかった。\n夜明け前に正面へ回ると、黒木さんたちの車はもうなかった。鎖だけが、取っ手に巻かれたまま残っていた。携帯は、玄関の石段に置いてあった。\n私たちは警察に地下のことを話して、台帳を渡した。\n地下の標本は、台帳の名前をたよりに、一つずつ家族のもとへ返された。三十四人分。どの家族も、何も知らされていなかった。\n葛城医師は、十年前に亡くなっていた。\n槽の底は、何度さらっても空だった。七番の瓶だけは、地下のどこからも見つからなかった。\n---\n黒木さんからは一度だけ連絡があった。「蓮が、7と書くのをやめた」。それだけだった。\nひなたは、撮った動画を誰にも見せずに消した。私も、あの夜のことは、あまり話さない。\n浅井早苗さんの行方は、今も分からないことになっている。\n雨の夜、水無瀬病院の地下の水は、今もゆっくりと上がるという。誰かが、まだ名前を待っているみたいに。' },
  { id: 'E1', title: '持って来た瓶', kind: 'bad', kicker: '言われたとおりに、持って来た', photo: P('end-e1'), requires: { flags: ['end_give'] },
    scenes: [{ at: 2, photo: P('end-e1-b') }, { at: 7, photo: P('end-e1-c') }],
    text: '黒木さんは瓶を受け取ると、鎖を外し、携帯を投げて返した。「……悪かったな」。\n仲間の二人は、瓶を見ようともしなかった。黒木さんは瓶を助手席に乗せて、一人で車を出した。\nひなたは、足を引きずりながら、ずっと黙っていた。帰りのバスで一度だけ、「あの人、最後に何て言ってた？」と聞いた。「かえして」と答えると、窓の外を向いてしまった。\n一週間後、また雨が降った。黒木さんの家の排水口から、水があふれたと聞いた。黄色く濁った、鼻を刺すにおいの水だったという。\n---\n黒木さんとは、それから連絡がつかない。家の人は「瓶を持って、病院へ返しに行った」と言っている。\n蓮さんは、今も紙に「7」と書き続けている。数字の横に、手の形が増えたそうだ。\n地下の標本のことは、誰にも知られないままだ。葛城医師の名前も、早苗さんの名前も。\nひなたとは、あれから会っていない。\n雨の夜になると、私の部屋の流しの排水口の奥で、ごぼごぼと音がする。……何かを、探しているみたいに。' },
  { id: 'E4', title: '開いた鎖', kind: 'good', kicker: '番号ではなく、名前を持って帰った', photo: P('end-e4'), requires: { flags: ['end_ren'] },
    scenes: [{ at: 2, photo: P('end-e4-b') }, { at: 5, photo: P('end-e4-c') }], text: '' },
];

// 1.7.0 (5th play test #13 「最後も音声をつけてあげてください。もう少し含みがあってもいい」): each ending told as kamishibai cards (kit
// js/kamishibai.js), one picture and a line or two per card, read aloud by 湊 (tools/gen-voice.mjs ks-*); the last card leaves something unsaid.
// 1.8.0 (2026-11-27 #2 「同じ画像が連続して表示される」): every card its own picture - '' the ending's photo, else assets/photos/end-<e>-<key>.webp
// (check-playtest P68)
const PAGES = {
  E4: [
    ['', '黒木さんは自分で鎖を外して、雨の玄関へ入って来た。「もう一人は、下か」'],
    ['p2', '黒木さんは地下へのはしごを降りて、ひなたを背負って上がって来た。ひざまで濡れて、何も言わなかった。'],
    ['b', '正面の扉から、外へ出た。雨は、上がりかけていた。'],
    ['p4', '次の日、蓮さんに名前を伝えた。蓮さんは鉛筆を持って、紙いっぱいの「7」の横に、ゆっくり書いた。「さなえ」。'],
    ['p5', '地下の標本は、台帳の名前をたよりに、三十三人の家族のもとへ返された。七番の瓶は、どこにもなかった。'],
    ['c', '蓮さんは、少しずつ話すようになった。最初の言葉は「腹へった」だったと、黒木さんが電話で笑った。'],
    ['p7', '携帯の動画は、最後に一分だけ、何も映らないまま続いている。黒木さんは、いつもそこで止める。'],
    ['p8', '……水の音の下で、誰かが小さく、蓮さんの名前を呼び返しているから。'],
  ],
  E3: [
    ['', '搬出口の外は、雨が上がりかけていた。ひなたの肩を支えて、坂を下った。'],
    ['p2', '正面に回ると、黒木さんたちはまだ鎖の前にいた。黒木さんは、何も言わずに鎖を外した。'],
    ['p3', '空の手を見せると、黒木さんは「そうか」とだけ言って、携帯を返してくれた。その手が、ふるえていた。'],
    ['b', '数日後、地下の槽の底から、一人の女性の遺骨が見つかった。腕の中に、七番の瓶があったという。……ほかに何があったのかは、教えてもらえなかった。'],
    ['p5', '七番を入れて三十四人分の標本が、それぞれの家族に返された。葛城医師は十年前に亡くなっていて、罪に問われることはなかった。'],
    ['p6', '伝言メモの宮下さんは、警察の人の前で泣いたそうだ。「あの夜、扉を開けてと言えなかった」と。'],
    ['c', '早苗さんとお父さんは、同じお墓に入った。納骨の日、蓮さんが小さな声で聞いた。「名前、呼んでくれた？」'],
    ['p8', '雨の夜、もう排水口は鳴らない。'],
    ['p9', '……ただ、返された標本は三十四人分。台帳の番号は、三十五まであった。'],
  ],
  E2: [
    ['', '搬出口の外は、まだ雨だった。ひなたと二人、ストレッチャーに座りこんで、しばらく動けなかった。'],
    ['p2', '夜明け前に正面へ回ると、黒木さんたちの車はもうなかった。家の人に呼ばれたらしい。鎖は取っ手に巻かれたまま、携帯は石段に置いてあった。'],
    ['b', '地下の標本は、台帳の名前をたよりに、一つずつ家族へ返された。七番のほかの、三十三人分。どの家族も、何も知らされていなかった。'],
    ['p4', '槽の底は、何度さらっても空だった。七番の瓶だけは、地下のどこからも見つからなかった。'],
    ['p5', '黒木さんからは一度だけ連絡があった。「蓮が、7と書くのをやめた」。それだけだった。'],
    ['p6', 'ひなたは、撮った動画を誰にも見せずに消した。……消す前に一度だけ、最後まで見ていた。'],
    ['p7', '浅井早苗さんの行方は、今も分からないことになっている。'],
    ['c', '雨の夜、水無瀬病院の地下の水は、今もゆっくりと上がるという。誰かが、まだ名前を待っているみたいに。'],
  ],
  E1: [
    ['p1', '黒木さんは瓶を受け取ると、鎖を外し、携帯を投げて返した。「……悪かったな」。'],
    ['b', '黒木さんは瓶を助手席に乗せて、一人で車を出した。仲間の二人は、瓶を見ようともしなかった。'],
    ['p3', '帰りのバスで一度だけ、ひなたが聞いた。「あの人、最後に何て言ってた？」「かえして」と答えると、窓の外を向いてしまった。'],
    ['c', '一週間後、また雨が降った。黒木さんの家の排水口から、黄色く濁った水があふれたと聞いた。'],
    ['p5', '黒木さんとは、それから連絡がつかない。家の人は「瓶を持って、病院へ返しに行った」と言っている。'],
    ['p6', '蓮さんは、今も紙に「7」と書き続けている。数字の横に、手の形が増えたそうだ。'],
    ['p7', 'ひなたとは、あれから会っていない。'],
    ['', '雨の夜、私の部屋の流しの奥で、ごぼごぼと音がする。……数えると、いつも七回で止まる。'],
  ],
};
for (const e of endings) { const id = e.id.toLowerCase(), ph = (k) => (k === '' ? e.photo : P(`end-${id}-${k}`)); e.text = PAGES[e.id].map((x) => x[1]).join(String.fromCharCode(10)); e.pages = PAGES[e.id].map(([k, t], i) => ({ photo: ph(k), text: t, voice: `assets/voice/ks-${id}-${String(i + 1).padStart(2, '0')}.mp3` })); }

// ---------------------------------------------------------------- talk
const HI = 'ひなた', K = '黒木', A = '水の中の声', AS = '浅井早苗', I = '私', RN = '蓮';
const talk = {
  opening: [
    { who: I, text: '私は戸川湊、大学一年。幼なじみの篠原ひなたと、心霊動画を撮りに、山あいの廃病院へ来た。', img: P('op-hospital') },
    { who: I, text: '水無瀬病院。二十七年前、台風の夜に地下が水につかって、そのまま閉まった病院だ。今夜も雨が降っている。', img: P('op-rain') },
    { who: I, text: '玄関ホールで撮りはじめたとき、地元の先輩の黒木さんたちが入って来た。携帯を二人とも取り上げられた。', img: P('op-kuroki') },
    { who: I, text: '黒木さんたちは外へ出て、正面の扉の取っ手に鎖を巻いた。裏口も窓も、板で打ちつけてある。', img: P('op-chain') },
    { who: K, where: '鎖の扉の外', text: '地下の標本室に、七番の瓶がある。それを持って来い。持って来るまで、鎖は外さねえ。', img: P('op-chain') },
    // 1.4.2 (dot rollout #3, story clarity): what the opening means and what to do first
    { who: I, text: '出るには、地下の七番の瓶を持って来るしかない。まずは、ひなたと相談しよう。', img: P('op-chain') },
  ],
  hina1: [
    { who: HI, text: '湊、ごめん。私が撮りに行こうって言ったから。' },
    { who: I, text: 'ひなたのせいじゃない。……黒木さん、本気だ。' },
    { who: HI, text: '無線機は取られなかった。撮影で使うつもりだった二台。離れても、これで話せる。' },
    { who: HI, text: '黒木さん、なんで「七番」なんだろう。……扉のところで、聞いてみて。' },
  ],
  front: [
    { who: I, text: '黒木さん、開けてください。こんなの、ただの肝試しじゃないですか。' },
    { who: K, where: '鎖の扉の外', text: '肝試しじゃねえよ。……去年、俺の弟の蓮が、ここの地下まで入った。', img: P('tk-kuroki-door') },
    { who: K, where: '鎖の扉の外', text: '携帯もなくして、ずぶ濡れで出て来た。それから一言もしゃべらねえ。紙に「7」って、そればっかり書いてる。' },
    { who: I, text: '鎖のすき間から、くしゃくしゃの紙が押しこまれた。紙いっぱいに、鉛筆の「7」。' },
    { who: K, where: '鎖の扉の外', text: 'ここで働いてた人に聞いた。番号がついてるのは、地下の標本室の瓶だけだ。' },
    { who: K, where: '鎖の扉の外', text: '蓮が下で何を見たのか、知りたい。俺は、怖くて下まで行けなかった。……だから、七番を持って来い。' },
    { who: K, where: '鎖の扉の外', text: '持って来たら、鎖は外す。携帯も返す。……持って来なけりゃ、朝になっても開けねえ。' },
    { who: HI, text: '湊。……受付に、鍵の箱があったよ。地下へ降りる階段の鍵、あるかもしれない。' },
  ],
  key_done: [
    { who: I, text: '「階段 防火扉」の札のついた鍵。……これで、地下へ降りられる。' },
    { who: HI, text: '待って。七番って何の番号か分かんないまま行くの、こわい。カルテ庫を見てからにしよう。廊下の西の端。' },
  ],
  karte_done: [
    { who: HI, text: '浅井庄一さん。……カルテに「七」の付箋。亡くなった人の体を、地下で調べたってこと？' },
    { who: I, text: '病理解剖。死んだ理由を確かめるために、体を調べる。……「臓器の保存」の、家族の同意が空欄だ。' },
    { who: HI, text: '七番の瓶って、もしかして。……ううん、行こう。階段は、廊下の東の防火扉の奥。' },
  ],
  down: [
    { who: I, text: '階段は途中から崩れ落ちていた。エレベーターも止まっている。壁の点検口の鉄のはしごで、地下へ降りた。' },
    { who: I, text: '地下は、くるぶしまで水につかっていた。雨水が、壁のすき間から流れこんでいる。' },
    { who: HI, text: 'いっ……！　ごめん、はしごの最後の段で、すべった。足首……ひねったかも。' },
    { who: I, text: 'ひなたは立てるけれど、まともには歩けない。……水の中を、長い通路の奥までは無理だ。' },
    { who: HI, text: 'ポンプ室って、案内図にあったよね。発電機が動けば、水が抜けるかも。そこまでなら行ける。' },
  ],
  gen_done: [
    { who: I, text: '発電機がうなり、天井の非常灯が、ぽつぽつとついた。壁の水位計の針が、ゆっくり下がりはじめる。' },
    { who: HI, text: '私、ここに残る。ポンプを見てる。水が上がってきたら、無線で知らせるから。' },
    { who: HI, text: 'だから湊、無線の周波数、合わせておこう。私のと同じところに。' },
  ],
  radio_done: [
    { who: HI, where: '無線', text: 'よし、聞こえる。……湊、何かあったら、すぐ呼んで。ほんとに。' },
    { who: I, text: '研究棟への通路は、地下の廊下の西の端。防水扉の向こうだ。' },
  ],
  bousui_done: [
    { who: I, text: '防水扉の向こうは、配管の通路。真っ暗で、ずっと奥まで続いている。水の流れる音。' },
    { who: HI, where: '無線', text: '湊、通路の壁に、非常灯のスイッチがあるはず。帰りに道が見えるように、つけていって。' },
  ],
  gate: [
    { who: I, text: '二枚目の防水扉の、窓の向こう。水が、窓の高さまで満ちている。……水の中に、何かいる。' },
    { who: A, where: '窓の向こうの水の中', text: '……かえして……。' },
    { who: I, text: '窓に、手のひらが貼りついた。もう一つ。……もう一つ。どれも、大きさがちがう。' },
    { who: I, text: 'ひなた、扉の向こうが水でいっぱいだ。……何かいる。ポンプで、この先の水を抜けないか。' },
    { who: HI, where: '無線', text: 'やってみる。研究棟側のポンプ、二号に切りかえる。……今！' },
    { who: I, text: '窓の向こうの水が、渦を巻いて引いていく。水が下がると、あれも一緒に沈んで、見えなくなった。' },
    { who: I, text: '……水から出てこない。水が引くと、あれは一緒に退いた。' },
  ],
  post_ok: [
    { who: I, text: '止まった。乾いた床の手前で、あれが身をよじっている。……でも、床の溝から、水がにじみ戻ってくる。' },
  ],
  post_done: [
    { who: I, text: '水が戻った。……あれは水から跳ね起きて、一歩こっちへ来て――また水の中へ沈んでいった。' },
    { who: HI, where: '無線', text: '湊！　大丈夫？　何があったの。' },
    { who: I, text: 'あれは、水のある所しか進めない。止水弁を回して水を抜けば、そこで止まる。でも、水はしばらくで戻ってくる。' },
    { who: I, text: '通路のロッカーは、一段高い台の上にある。中に入れば、足が水から上がる。あれは、私を見失うかもしれない。' },
  ],
  hyohon: [
    { who: I, text: '病理標本室。壁の棚に、ガラス瓶が何十本も並んでいる。黄色い液の中に、人の臓器。', img: P('in-hyohon') },
    { who: I, text: 'つんと鼻を刺すにおい。ホルマリン。標本を腐らせないための薬だ。床の槽にも、同じ液がたまっている。' },
    { who: I, text: '北の壁の、ガラス戸の戸棚。いちばん奥に、ラベルに「7」とだけ書いた瓶がある。' },
    { who: HI, where: '無線', text: '湊、聞こえる？　……雨が強くなってる。水位計の針が、また上がりはじめた。急いで。' },
  ],
  rise: [
    { who: I, text: '瓶の首に、ひもで名札と小さな鍵が結んである。名札は「検査科　浅井早苗」。……新聞の、行方不明の技師の人だ。' },
    { who: A, where: 'うしろの槽から', text: '……かえして……それは、わたしの……。' },
    { who: I, text: '懐中電灯が、ばちっと消えた。非常灯の明かりの中で、槽の液が盛り上がる。' },
    { who: I, text: '何かが、立ち上がる。腕が、多い。ガラスのこすれる音がする。いちばん上に、濡れた長い髪。……顔は、見えない。' },
    { who: I, text: '……逃げろ。止水弁であれを止めながら、本館の防水扉まで。' },
    { who: HI, where: '無線', text: '湊！　研究棟の排水が逆流して……通路に水が……ポンプが、と……ザザッ……' },
  ],
  top: [
    { who: I, text: '防水扉を抜けた。うしろの通路の水の中から、あれが来る。……扉を閉めないと！' },
  ],
  seal_done: [
    { who: I, text: '扉を閉めて、ハンドルを回しきった。向こうから叩く音が、しだいに遠ざかる。' },
    { who: I, text: '……ひなた？　ひなた、聞こえるか。' },
    { who: I, text: '無線は雑音だけだ。地下の廊下の水が、また上がっている。……ポンプ室だ。' },
  ],
  rescue_in: [
    { who: HI, text: '湊……！　ポンプが止まって、水が……。足が、動かなくて。' },
    { who: I, text: 'ひなたは机の上に上がっている。床の水は、私の膝の上まである。東の壁の制御盤で、ポンプを動かさないと。' },
  ],
  // 1.9.0: you came by the cistern: sooner, the water lower
  rescue_in_short: [
    { who: HI, text: '湊……！　早かったね。ポンプが止まって、水が……でも、まだ、すねの下。' },
    { who: I, text: 'ひなたは机の上に上がっている。貯水槽を抜けた分だけ、間に合った。東の壁の制御盤で、ポンプを動かそう。' },
  ],
  rescue_done: [
    { who: HI, text: '……ありがとう。死ぬかと思った。' },
    { who: I, text: '瓶の首に、名札と小さな鍵がついていた。「検査科　浅井早苗」。二十七年前の台風の夜に、いなくなった人だ。' },
    { who: HI, text: '鍵……病理事務室に、鍵のかかった棚があった。地下に降りて来たとき、廊下から見えたの。' },
    { who: HI, text: 'あそこを開ければ、何か分かるかも。……肩、貸して。私も行く。' },
  ],
  ledger_done: [
    { who: I, text: '台帳に、番号と、名前が戻った。七番の欄にも、名前が一つ。……名札の人が抱えていた瓶を、誰が戸棚に戻したんだろう。' },
    { who: I, text: '台帳のいちばん後ろに「合成標本」。名前の欄はなくて、標本の番号ばかりがいくつも並んでいる。署名は、葛城。……番号を、数えるのをやめた。' },
    { who: I, text: '棚の奥に、もう一つ鍵があった。札に「霊安室 搬出口」。……正面の扉を通らずに、外へ出られる。' },
    { who: HI, text: '湊……床の排水口。水が、噴き出してる！' },
    { who: I, text: '病理事務室の床の排水口から、黄色い水が湧いている。……排水管は、研究棟とつながっているんだ。' },
    { who: HI, text: '排水口のふた、私が押さえてる！　湊、机で調べて。何を返してほしいのか、分かれば……！' },
  ],
  // 1.3.0 (2nd play test #15 「選択中にバーを表示するや、早くしてくれなどの声を」): ひなた holding the check valve while the form waits
  // 1.7.0 (5th #11): what ひなた says between the blows from under the drain (story.js holdBeat)
  hold_urge: [
    { who: HI, text: '……っ、下から、押してくる……！　湊、机！　早く！' },
    { who: HI, text: '手が……ふたの下から、指が出てくる……！' },
    { who: HI, text: 'まだ大丈夫……まだ……っ！　答え、見つけて……！' },
    { who: HI, text: 'ふたが、浮いてくる……！　もう、そんなに、もたない……！' },
  ],
  think_urge: [
    { who: HI, text: '湊……水が、上がってきてる。' },
    { who: HI, text: '早く……！　もう、手が……！' },
    { who: HI, text: '湊、決めて……！　押さえきれない……！' },
  ],
  think_done: [
    { who: I, text: '浅井早苗さんは、父の心臓が、黙って標本にされていたことを知った。' },
    { who: I, text: '台風の夜、父を連れて帰ろうと、標本室へ降りた。葛城医師は、早苗さんがいると知りながら、防水扉を閉めた。' },
    { who: I, text: '早苗さんは、二十七年前の水の中から、まだ帰っていない。……お父さんも。' },
    { who: I, text: '「かえして」。……あれは、そういう意味だったのか。' },
    { who: HI, text: '……押す力が、弱くなった。手は出てるけど、待ってるみたい。' },
    { who: I, text: '排水口の水の中から、手が伸びている。……あの手に返すか。一階の黒木さんに渡して、鎖を外してもらうか。決めるのは、私だ。' },
    { who: HI, text: 'ここは私が見てる。湊、決めてきて。' },
  ],
  give: [
    { who: K, where: '鎖の扉の外', text: '……持って来たのか。本当に。', img: P('tk-kuroki-door') },
    { who: I, text: '鎖のすき間から、瓶を差し出した。黒木さんは、それを両手で受け取った。' },
    { who: K, where: '鎖の扉の外', text: 'これが、七番。……蓮は、これを見たのか。' },
    { who: HI, where: '無線', text: '湊……排水口の水の音が、急に遠くなった。どこかへ、流れていくみたい。' },
  ],
  // 1.9.0: 蓮's phone, through the gap of the chained door (ending E4)
  ren: [
    { who: K, where: '鎖の扉の外', text: '……瓶は。', img: P('tk-kuroki-door') },
    { who: I, text: 'ありません。持ち主に、返しました。……代わりに、これを。貯水槽の足場に置いてありました。蓮さんの携帯です。' },
    { who: K, where: '鎖の扉の外', text: '蓮の……。待て。車の充電器、つなぐ。' },
    { who: I, text: '鎖のすき間で、ひびの入った画面が光った。最後の動画は、去年の秋。真っ暗で、水の音だけがする。', img: P('tk-ren-phone') },
    { who: RN, where: '携帯の動画', text: 'にいちゃん。……水の中に、人がいる。名前、きいたんだけど。こたえてくれない。' },
    { who: RN, where: '携帯の動画', text: '棚の札、名前が消してある。番号だけ。なな、って。……わすれないように、書いとく。ここ出たら、だれかに、名前、きくから。' },
    { who: K, where: '鎖の扉の外', text: '……あいつ。怖くて書いてたんじゃ、なかったのか。' },
    { who: I, text: '浅井早苗さんです。七番は、早苗さんのお父さんの、庄一さん。……蓮さんに、伝えてあげてください。' },
    { who: I, text: '返事はなかった。しばらくして、鎖が、じゃらりと石段に落ちた。' },
  ],
  return_name: [
    { who: I, text: '瓶を、排水口の水の上へ差し出した。何本もの手が、瓶を包むように受け取った。' },
    { who: I, text: '浅井早苗さん。……あなたの名前です。お父さんは、浅井庄一さん。台帳に、ちゃんと書いてあります。' },
    { who: A, where: '排水口の水の中', text: '……なまえ。……わたしの。' },
    { who: I, text: '何本もあった手が、ほどけるように一つずつ消えて、最後に、細い二本の手だけが残った。瓶を、胸に抱いている。' },
    { who: A, where: '排水口の水の中', clear: true, text: 'お父さん、見つけた。……ありがとう。呼んでくれて。' },
    { who: I, text: '水が、すうっと排水口に吸いこまれていった。床には、濡れた名札の跡だけが残っていた。' },
    { who: HI, text: '……行こう、湊。霊安室の搬出口から。' },
  ],
  return_plain: [
    { who: I, text: '瓶を、排水口の水の上へ差し出した。何本もの手が、瓶を包むように受け取った。' },
    { who: A, where: '排水口の水の中', text: '……お父さん……。' },
    { who: I, text: '水が、すうっと排水口に吸いこまれていった。瓶も、手も、一緒に消えた。' },
    { who: I, text: '名前は知っていたのに、呼べなかった。……あの人が書き残した日誌を、私は最後まで読んでいない。' },
    { who: HI, text: '……行こう、湊。霊安室の搬出口から。' },
  ],
  hearse: [
    { who: I, text: '搬出口の鍵が、重い音を立てて回った。両開きの扉の外から、雨のにおいがする。' },
    { who: HI, text: '黒木さんたち、まだ正面にいるよね。……蓮くんにも、ちゃんと話そう。何があったのか。' },
  ],
  sq1_done: [
    { who: I, text: '日誌を書いたのは、早苗さんだった。' },
    { who: I, text: '七番の瓶は、早苗さんのお父さんの心臓。早苗さんは台風の夜、お父さんを連れて帰ろうとして、地下へ降りた。……瓶を返すときは、番号じゃなく、名前で呼ぼう。' },
  ],
  whisper1: [{ who: A, where: '通路の奥', text: '……どこ……。' }],
  whisper2: [{ who: A, where: 'すぐうしろ', text: '……かえして……。' }],
  // 1.5.2: her voice in the beat while a dry band holds her (chimera.js pressBeat, story.js): she asks for the valve, so she is held, not through
  press_open: [{ who: A, where: '乾いた床の向こう', text: '……あけて……。' }],
  // 1.2.0 (#9): 黒木 at the chained door, when you go back to it before you have the jar
  kuroki_wait: [
    { who: K, where: '鎖の扉の外', text: 'まだか。……瓶を持って来るまで、ここは開けねえ。', img: P('tk-kuroki-door') },
    { who: K, where: '鎖の扉の外', text: '蓮は、今夜も書いてる。7、7、7って。……頼む。' },
  ],
  // 1.2.0 (#13): what ひなた says as she sets off (js/ext/hina.js GOING), then walks there
  hm_roka: [{ who: HI, text: '私、先に廊下に出てるね。カルテ庫の前で待ってる。' }],
  hm_kaidan: [{ who: HI, text: '階段ホールの前まで行ってる。南京錠のかかった防火扉のところ。' }],
  hm_pump: [{ who: HI, text: 'ポンプ室、廊下の西の端だよね。……足、引きずって行くから、先に行って。' }],
  hm_jimu: [{ who: HI, text: '病理事務室、行こう。壁につかまって行くから、大丈夫。' }],
  hm_drain: [{ who: HI, text: '排水口、私が押さえる！' }],
  hm_reian: [{ who: HI, text: '霊安室の前で待ってる。搬出口、あそこだよね。' }],
  // 1.2.0 (#12): [E] on ひなた while she waits (one line each time, in turn; js/ext/hina.js waitKey)
  hw_genkan: [{ who: HI, text: '黒木さん、まだ扉の外にいる。……七番のこと、聞いてみて。' }, { who: HI, text: '受付は、待合の東の扉から入れるよ。' }],
  hw_roka: [{ who: HI, text: 'カルテ庫、鍵はかかってないみたい。廊下の西の端。' }, { who: HI, text: '……さっきから、床の下で水の音がする。' }, { who: HI, text: '湊、無線の電池、まだある？　私のは大丈夫。' }],
  hw_kaidan: [{ who: HI, text: '防火扉の南京錠、受付の鍵で開くといいけど。' }, { who: HI, text: '奥、真っ暗だね。……懐中電灯、先に照らして。' }],
  hw_bstair: [{ who: HI, text: 'いたた……。大丈夫、ちょっと休めば歩ける。' }, { who: HI, text: 'ポンプ室まで、一緒に行こう。廊下の西。' }],
  hw_pump_gen: [{ who: HI, text: '発電機、西の壁の大きいのだよ。手押しのポンプで燃料を送るんだと思う。' }, { who: HI, text: '足首は、冷たい水で冷やしてるから平気。……たぶん。' }],
  hw_pump: [{ who: HI, text: '水位計の針、下がってる。今のうちに行って。防水扉は、廊下の西の端。' }, { who: HI, text: 'ポンプの音、ずっと聞いてる。止まったら、すぐ無線で言う。' }, { who: HI, text: '……ほんとに、一人で行くの？　気をつけて。' }],
  hw_pump_after: [{ who: HI, text: '湊、無事でよかった。' }],
  hw_rescue: [{ who: HI, text: '湊……制御盤！　東の壁の！' }],
  hw_jimu: [{ who: HI, text: '台帳の棚、名札の鍵で開くはず。' }, { who: HI, text: '浅井早苗さん……お父さんを探しに来たのかな。' }, { who: HI, text: '……さっきは、本当にありがとう。' }],
  hw_drain: [{ who: HI, text: '押さえてる！　湊、早く……あの人が何をしたいのか、考えて！' }],
  hw_reian: [{ who: HI, text: '搬出口の鍵、持ってる？' }, { who: HI, text: '……ここ、寒い。早く外に出よう。' }],
  radio1: [{ who: HI, where: '無線', text: '湊、聞こえる？　今どのへん？　……こっちは、水位計の針が下がってる。大丈夫。' }],
  // 1.5.0 (3rd play test #10): the tape on the floor of the specimen room
  tape: [
    { who: '葛城', where: '録音', text: '九月十五日、二十三時五十分。研究棟の地下は、もう水の中だ。' },
    { who: '葛城', where: '録音', text: '……浅井くんが、まだ標本室にいる。父親の瓶を抱えて。扉を閉めるように言ったのは、私だ。' },
    { who: '葛城', where: '録音', text: '管の奥で、音がする。叩くような……いや、水だ。水に決まっている。……記録は、ここで止める。' },
  ],
  radio2: [{ who: HI, where: '無線', text: '湊。……さっきから、配管の中を何かが流れていく音がする。ごぼごぼって。……気のせいだよね。' }],
};

// ---------------------------------------------------------------- the questions at the desk (T_THINK). why: the line when the pick is wrong
const think = {
  intro: '事務机に、集めた物を並べた。カルテ、新聞の切り抜き、排水日誌、台帳、名札。……あの人が何をしたいのか、一つずつ確かめる。',
  questions: [
    { q: '七番の瓶の心臓は、誰のものか。', options: [
      { id: 'sanae', label: '浅井早苗さん本人', why: '台帳の七番は1996年の心臓。早苗さんがいなくなったのは1999年だ。' },
      { id: 'ren', label: '黒木さんの弟の、蓮さん', why: '蓮さんは生きている。台帳の七番は1996年だ。' },
      { id: 'father', label: '浅井庄一さん（早苗さんの父）', ok: true, why: '台帳の七番は1996年の心臓、浅井庄一さん。カルテには「七」の付箋と、空欄の家族の同意。名札は、娘の早苗さん。' } ] },
    { q: '早苗さんは、台風の夜、なぜ研究棟の地下へ降りたのか。', options: [
      { id: 'duty', label: '当直で、水を抜く仕事があったから', why: '水を見ていたのはポンプ室だ。早苗さんがいたのは標本室。名札は、七番の瓶に結んであった。' },
      { id: 'father', label: '父の心臓を、取り戻すため', ok: true, why: '名札と台帳の鍵は、七番の瓶に結んであった。父の瓶と、名前の分かる鍵を、一緒に持ち出そうとした。' },
      { id: 'sell', label: '標本を盗んで、売るため', why: '早苗さんが持っていたのは、七番の瓶と、名前の分かる台帳の鍵だけだ。' } ] },
    { q: '研究棟側の防水扉を閉めたのは、誰か。', options: [
      { id: 'sanae', label: '早苗さん自身', why: '防水扉のハンドルは、本館側にある。中にいる人には閉められない。排水日誌に、誰の指示と書いてあった？' },
      { id: 'katsuragi', label: '副院長の葛城医師', ok: true, why: '排水日誌：23時40分、防水扉を閉鎖（葛城副院長の指示）。5分後の「研究棟に浅井技師の姿」の一行は消してあった。新聞では「病院を出た」と話した。' },
      { id: 'kuroki', label: '黒木さんたち', why: '黒木さんたちが来たのは今夜だ。扉が閉められたのは、1999年の台風の夜。' } ] },
    { q: '水の中のあれは、何を探しているのか。', options: [
      { id: 'revenge', label: '瓶を持ち出した者に、仕返しがしたい', why: '瓶を取ってから、ずっと追ってきた。でも、言ったのは「かえして」だけだ。仕返しではない。' },
      { id: 'out', label: '病院から外へ出たい', why: '出口には目もくれなかった。追っていたのは、七番の瓶だ。' },
      { id: 'father', label: '父の心臓を、自分の手に取り戻したい', ok: true, why: '七番の瓶を取ると「それは、わたしの」と言って追ってきた。早苗さんが取り戻しに来た、父の心臓だ。' } ] },
  ],
};

// ---------------------------------------------------------------- monsters: none of the kit's (あれ is the ext's own); the file turns on the hiding places
const monsters = { early: { stages: 1 }, hints: { run: '走れ！', turn: '曲がれ！', hide: '隠れろ！' }, monsters: [] };

const releaseNotes = { version: '1.3.0', notes: [{ version: '1.3.0', date: '2026-11-21', title: '二度目のプレイの指摘を直した', items: [{ type: 'change', text: 'タイトル画面で「七番の瓶」を二行目に出すようにした。' }, { type: 'fix', text: '玄関の掲示板やポンプ室の計器が壁とちらついていたのを直した（壁から少し浮かせた）。' }, { type: 'change', text: '蓮さんの紙を、鉛筆で「7」が何十回も書かれた紙の写真にした。' }, { type: 'fix', text: '声が重ならないようにした。話の途中の声は終わるまで待ち、急ぎの声だけが割りこむ。' }, { type: 'fix', text: 'ひなたが壁や机にめりこむ、机に乗ったまま空中を歩く、を直した。待つ場所と歩く道を全部調べてある。' }, { type: 'fix', text: 'エレベーターを東の壁に移した。裏に地下の通路が見えることはもうない。' }, { type: 'fix', text: '「〜できるようになった」の案内が他の通知と重ならない。続けて出るときは順番に出る。' }, { type: 'change', text: 'ポンプ室の非常用発電機が動いている間、低くうなる音と振動が聞こえる。' }, { type: 'fix', text: '天井の低い所では、Cを押しても立ち上がらない（「天井が低くて、立てない」と出る）。' }, { type: 'change', text: '水が引くときは、ごぼごぼ鳴りながら数秒かけて下がり、壁に水の跡、床にぬれた跡としずくが残る。' }, { type: 'change', text: '待合の天井を、本当に穴が開いて板が垂れ下がり、配管の継ぎ目から水が落ちる形に作り直した。' }, { type: 'change', text: 'はしごは一瞬で移動せず、横木を踏む音とともに上り下りする。' }, { type: 'change', text: '事務室の照合問題を、古い「標本照合票」の用紙に記入する見た目にした。' }, { type: 'change', text: '照合の間は時間のバーが減り、ひなたが「早く……！」と急かす。時間切れでも勝手に選ばれないが、水が少し上がる。' }] }, { version: '1.2.0', date: '2026-11-20', title: 'プレイの指摘を直した', items: [
  { type: 'fix', text: 'しゃがんだまま捕まると、ボタンが消えて止まってしまう不具合を直した。続きから始めても、止めた「あれ」が道をふさがない。' },
  { type: 'change', text: 'あれに触れると、つかまる。止水弁はどこでも効き、効くと水に沈んで消える。最初は遅く、近くでは水の音と光で分かる。' },
  { type: 'change', text: 'しゃがむ所は、入口の黄色と黒の梁で分かるようにし、立ったままでは入れない。しゃがむ・走る・ライトの操作は、必要な時に大きく出す。メニューに「操作方法」。' },
  { type: 'change', text: 'ひなたは行き先を言ってから歩いて移動し、待つ間は壁にもたれる。話しかけると、その場に合ったことを言う。' },
  { type: 'change', text: '書類を紙の形で見せる。調べた物の絵をその場で出す。受付の窓口、洗面台、水たまり、手の跡、髪を作り直した。階段は崩れ、エレベーターは止まり、地下へははしごで降りる。' },
] }, { version: '1.1.0', date: '2026-11-16', title: '襲ってくるものを、キメラに', items: [
  { type: 'change', text: '水の中から追ってくる「あれ」を、標本を縫い合わせたキメラにした（腕の長さも色も違い、頭が二つ、瓶のガラスと排水のホースが体に食いこむ）。誰が、なぜ作ったのかも、台帳・白衣の手帳・事務机の問いで分かる。' },
  { type: 'change', text: '瓶を取ったあとの帰り道を、非常灯で見えやすくした。絵の中の文字をなくし、外の景色の絵を、病院の中の絵にかえた。' },
] }, { version: '1.0.0', date: '2026-11-16', title: 'β版を公開', items: [
  { type: 'new', text: '雨の廃病院と、水につかった地下の長い通路。止水弁で水を抜いて「あれ」を止める仕掛け、七番の瓶を持って逃げる場面、水が上がるなかの謎解き、三つの結末と二つの寄り道。' },
] }] };

// ---------------------------------------------------------------- the words to remember in each task (shown bold: **…**; copy-review rule)
const EMPH = {
  T_HINA: ['ひなた'], T_FRONT: ['七番の瓶', '正面の扉'], T_KEY: ['キーボックス', '防火扉'], T_KARTE: ['カルテ庫', '机'], T_KAIDAN: ['防火扉', '研究棟の地下'],
  T_GEN: ['発電機', '非常灯'], T_RADIO: ['無線'], T_BOUSUI: ['防水扉'], T_LAMP1: ['非常灯', '灰色の箱'], T_LAMP2: ['しゃがんで', '左の壁'], T_LAMP3: ['右へ'],
  T_GATE: ['窓のある鉄の扉'], T_POST: ['水のない所へは来られない', '赤いハンドル'], T_LAMP4: ['入口の右の壁'], T_HYOHON: ['病理標本室'],
  T_JAR: ['ガラス戸の戸棚'], T_ESCAPE: ['止水弁で止めながら'], T_SEAL: ['防水扉'], T_RESCUE: ['ひなたが危ない', '制御盤'],
  T_LEDGER: ['名札についていた小さな鍵'], T_THINK: ['間違えるたびに、水が上がる', '事務机'], T_RETURN: ['父の心臓', '床の排水口'],
  T_END: ['搬出口'], T_GIVE: ['鎖は外される'], T_SQ1: ['日付の順'], T_SQ2: ['水が戻るのが遅くなる', '三つ'], T_SQ3: ['帰りの近道', '南の壁の鉄の扉'], T_REN: ['蓮さんが地下で何を見たのか'],
};
for (const t of tasks) for (const w of EMPH[t.id] || []) for (const k of ['meaning', 'hint']) if (t[k] && t[k].includes(w) && !t[k].includes(`**${w}`)) { t[k] = t[k].replace(w, `**${w}**`); break; }

// ---------------------------------------------------------------- write
wr('data/plan.json', plan);
wr('data/water.json', { ...water, think });
wr('data/items.json', items.map((i) => { const t = i.given && tasks.find((x) => x.id === i.given); return { stage: t ? t.stage : 'L1', room: t ? t.room : 'GENKAN', ...i }; }));
wr('data/docs.json', docs);
wr('data/things.json', things);
wr('data/stages.json', stages);
wr('data/tasks.json', tasks);
wr('data/endings.json', endings);
for (const [k, seq] of Object.entries(talk)) seq.forEach((L, i) => { L.id = `${k}-${i + 1}`; if (L.where === '無線') L.vfx = 'phone'; else if (L.who === '水の中の声' && !L.clear) L.vfx = 'wall'; delete L.clear; if (fs.existsSync(path.join(ROOT, 'assets/voice', `${L.id}.mp3`))) L.voice = `assets/voice/${L.id}.mp3`; });
wr('data/talk.json', talk);
wr('data/monsters.json', monsters);
// data/release-notes.json is kept by hand since 1.4.0 (the dot version's releases); the table above stays as the record up to 1.3.0
void releaseNotes;
