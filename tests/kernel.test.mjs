// 内核确定性、数据完整性、经济公式
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createBattle, step, fork, hashState, defOf } from '../shared/kernel.js';
import { replay, applyEntry, cleanOrder } from '../shared/replay.js';
import { STAGES, STAGE, VOLUMES, KINDS } from '../shared/stages.js';
import { FRAMES, FRAME_IDS, PILOTS, ROLES } from '../shared/frames.js';
import { BOSSES, RAID_IDS } from '../shared/bosses.js';
import { STORY } from '../shared/story.js';
import { RELICS } from '../shared/gear.js';
import * as E from '../shared/economy.js';
import { dsin, dcos, datan2 } from '../shared/math.js';
import { chars } from '../tools/chars.mjs';
import { initFor } from './sim.mjs';

const run = (B, n, cmds = {}) => { for (let i = 0; i < n && B.status === 'run'; i++) step(B, cmds); return B; };

test('同样的种子跑两遍，状态完全相同；换种子就不同', () => {
  for (const id of ['1-3', '3-3', '7-2']) { const a = hashState(run(createBattle(initFor(id, { seed: 5 })), 900)), b = hashState(run(createBattle(initFor(id, { seed: 5 })), 900)), c = hashState(run(createBattle(initFor(id, { seed: 6 })), 900)); assert.equal(a, b, id); assert.notEqual(a, c, id); }
});
test('战斗状态经过 JSON 往返后继续跑，结果不变', () => {
  for (const id of ['1-6', '4-6', '8-6']) { const init = initFor(id, { seed: 9 }), A = run(createBattle(init), 700), { init: _i, st, ev, ...rest } = A; const C = Object.assign(JSON.parse(JSON.stringify(rest)), { init, st: init.stage, ev: [] }); assert.equal(hashState(A), hashState(C)); run(A, 600); run(C, 600); assert.equal(hashState(A), hashState(C), id); }
});
test('预演用的副本不会影响原来的战斗', () => {
  const A = run(createBattle(initFor('2-4', { seed: 3 })), 500), B = run(createBattle(initFor('2-4', { seed: 3 })), 500); run(fork(A), 300); assert.equal(hashState(A), hashState(B)); run(A, 300); run(B, 300); assert.equal(hashState(A), hashState(B));
});
test('三种打法混用的记录能原样重放', () => {
  const init = initFor('1-2', { seed: 21 }), B = createBattle(init), cmds = {}, log = [], me = B.units.find((u) => u.kind === 'frame').id; let drv = 2; const put = (e) => { log.push(e); applyEntry(B, cmds, e); };
  while (B.status === 'run' && B.t < 6000) {
    if (B.t % 300 === 0) { drv = (drv + 1) % 3; put([B.t, 'd', me, drv]); }
    const u = B.units.find((v) => v.id === me); if (drv === 0 && B.t % 7 === 0) put([B.t, 'c', me, Math.round(Math.sin(B.t / 30) * 100) / 100, 0.4, -1, B.t % 60 < 40 ? 1 : 16, 0, -1]); if (drv === 1 && u?.alive && !u.ord && u.act !== 'over') put([B.t, 'o', me, ['press', 'heavy', 'vent', 'evade'][(B.t >> 4) % 4], 0, -1, 0, 0, -1, 40]);
    step(B, cmds);
  }
  const r = replay(init, log); assert.equal(r.t, B.t); assert.equal(r.status, B.status); assert.deepEqual(r.dmg, B.dmg); assert.deepEqual(r.kills, B.kills);
});
test('自带三角函数的误差', () => { let m = 0; for (let i = -4000; i < 4000; i++) { const a = i * 0.0037; m = Math.max(m, Math.abs(dsin(a) - Math.sin(a)), Math.abs(dcos(a) - Math.cos(a)), Math.abs(datan2(Math.sin(a), Math.cos(a)) - Math.atan2(Math.sin(a), Math.cos(a)))); } assert.ok(m < 1e-5, String(m)); });

test('关卡、敌人、机体、驾驶者互相引用都有效', () => {
  assert.equal(STAGES.length, 48); assert.equal(FRAME_IDS.length, 26); assert.equal(RAID_IDS.length, 8);
  for (const s of STAGES) { assert.ok(KINDS[s.kind] && VOLUMES[s.vol - 1], s.id); for (const w of s.waves) for (const [id, n] of w) assert.ok(defOf(id)?.n && n > 0, s.id + ' ' + id); }
  for (const f of FRAME_IDS) { const g = FRAMES[f].get; assert.ok(ROLES[FRAMES[f].role] && (g.init || g.pages || STAGE[g.stage]), f); } for (const p in PILOTS) assert.ok(!PILOTS[p].need || STAGE[PILOTS[p].need], p); for (const b of RAID_IDS) assert.ok(BOSSES[b].tip && RELICS[b], b);
  assert.equal(new Set(Object.values(PILOTS).map((p) => p.seal)).size, Object.keys(PILOTS).length, '印章重复');
});
test('每一关都有简介、战前和战后剧情，说话人有效', () => {
  for (const s of STAGES) { const q = STORY[s.id]; assert.ok(q?.b && q.a.length >= 2 && q.z.length >= 1, s.id); for (const [who, text] of [...q.a, ...q.z]) { assert.ok(text.length > 0 && text.length < 90, s.id + ' ' + text); assert.ok(!who || PILOTS[who] || /^[\u4e00-\u9fff]+$/.test(who), s.id + ' ' + who); } }
  assert.equal(Object.keys(STORY).length, 48);
});
test('标题字体包含界面上要用的全部字', () => { const have = new Set(readFileSync(new URL('../tools/chars.txt', import.meta.url), 'utf8')), miss = [...chars].filter((c) => !have.has(c)); assert.equal(miss.join(''), '', '缺字，请重新运行 tools/fonts.py'); });

test('离线收益：不到 3 分钟不清零，24 小时封顶，后半段减半', () => {
  const p = E.newProfile('甲'); p.offAt = 1e12;
  assert.equal(E.settleOffline(p, 1e12 + 86400e3, () => 0.5), null);
  assert.equal(E.offlineSum(p, 1e12 + 86400e3).box, 0);
  p.clear['1-1'] = 1; p.route = '1-1';
  assert.equal(E.settleOffline(p, 1e12 + 60e3, () => 0.5), null); assert.equal(p.offAt, 1e12);
  assert.ok(Math.abs(E.offUnits(12) - 8) < 1e-9); assert.ok(Math.abs(E.offUnits(24) - 12) < 1e-9); assert.equal(E.offUnits(24), E.offUnits(99)); const g = E.settleOffline(p, 1e12 + 30 * 3600e3, () => 0.5); assert.equal(g.box, 3); assert.equal(g.items.length, 3); assert.equal(p.offAt, 1e12 + 30 * 3600e3);
});
test('战术卡清洗：不认识的字段一律丢掉', () => {
  assert.equal(E.cleanCard({ rules: 'x' }), null); const c = E.cleanCard({ t: '<b>', p: 'low', rules: [{ c: 'heat', v: 999, o: 'vent', a: -5, x: 1 }, { c: '__proto__', o: 'press' }, { c: 'always', o: 'move' }, { c: 'always', o: 'press' }] }); assert.equal(c.t, 'elite'); assert.deepEqual(c.rules.map((r) => [r.c, r.v, r.o]), [['heat', 100, 'vent'], ['always', 0, 'press']]); assert.equal(c.rules[0].a, 0);
});
test('查表不认原型上的名字', () => {
  const p = E.newProfile('乙'); for (const k of ['__proto__', 'constructor', 'toString']) { assert.equal(E.cleared(p, k), false); assert.equal(E.unlocked(p, k), false); assert.equal(E.hasFrame(p, k), false); assert.equal(E.pilotOk(p, k), false); assert.equal(cleanOrder([k, 0]), null); }
});
