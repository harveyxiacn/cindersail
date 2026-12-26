import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FRAMES } from '../shared/frames.js';
import { buildMech } from '../public/src/render/mechs.js';
import { MOTIONS } from '../public/src/render/motions.js';
import { newProfile, hasFrame } from '../shared/economy.js';
import { createBattle, step, BTN } from '../shared/kernel.js';
import { initFor } from './sim.mjs';

const JOINTS = ['hips', 'torso', 'chest', 'head', 'shoulderL', 'shoulderR', 'armL', 'armR', 'foreL', 'foreR', 'handL', 'handR', 'legL', 'legR', 'shinL', 'shinR', 'footL', 'footR', 'toeL', 'toeR'];

test('完美突击与扎古：初始解锁，节点层级是完整骨骼并带铰链和换装', () => {
  const p = newProfile('骨骼测试');
  for (const id of ['wanmei', 'zaku']) {
    assert.ok(FRAMES[id] && hasFrame(p, id), id);
    const lite = buildMech(id, {}, false), fine = buildMech(id, {}, true);
    for (const k of JOINTS) assert.ok(fine.nodes[k], `${id} 缺关节 ${k}`);
    assert.ok(fine.bones.length >= 35 && fine.hinges.length >= 4 && fine.swaps.length === 4, id);
    assert.deepEqual(Object.keys(fine.nodes), Object.keys(lite.nodes));
    assert.deepEqual(fine.sails, lite.sails);
    assert.deepEqual(fine.muzzle, lite.muzzle);
    for (const [name, node] of Object.entries(fine.nodes)) {
      assert.equal(node.parent, lite.nodes[name].parent);
      assert.deepEqual(node.at, lite.nodes[name].at);
      assert.deepEqual(node.rot, lite.nodes[name].rot);
    }
  }
});

test('动作层输出有限的关节角度，待机、行走、攻击、技能姿态各不相同', () => {
  const calls = [];
  const A = {
    hitK: 0, hitS: 1, spin: 1.25, flut: 0.8,
    set(k, x = 0, y = 0, z = 0) { assert.ok([x, y, z].every(Number.isFinite), `关节 ${k} 角度无效`); calls.push([k, +x.toFixed(4), +y.toFixed(4), +z.toFixed(4)]); },
    off(k, x, y, z) { assert.ok([x, y, z].every(Number.isFinite), `位移 ${k} 无效`); },
  };
  for (const id of ['perfect', 'zaku']) {
    const pose = (a, at = 6, o = {}) => {
      calls.length = 0;
      const u = { stag: 0, stun: 0 };
      const out = MOTIONS[id](A, u, { a, at, ad: 18, f: 0.5, s: 0, spd: 0.5, p: 1.2, hw: 20, combo: 0, comboT: 0, open: 0.3, dead: 0, ground: true, ...o });
      assert.ok(Object.values(out).every(Number.isFinite), id + ' 根姿态无效');
      return JSON.stringify(calls);
    };
    const idle = pose(''), walk = pose('', 6, { spd: 1.0 }), light = pose('light', 4), heavy = pose('heavy', 12), melee = pose('melee', 8), skill = pose('skill', 8);
    for (const [name, q] of [['行走', walk], ['主炮', light], ['重炮', heavy], ['近战', melee], ['机体技', skill]]) assert.notEqual(q, idle, id + ' ' + name);
    // 近战三连的三刀姿态必须不同
    assert.notEqual(pose('melee', 8, { combo: 0 }), pose('melee', 8, { combo: 1, comboT: 20 }), id + ' 近战连段');
    // 受击时骨骼有反冲
    A.hitK = 1; A.hitS = 1; const hurt = pose(''); A.hitK = 0;
    assert.notEqual(hurt, idle, id + ' 受击反冲');
  }
});

test('完美突击与扎古的机体技真的生效', () => {
  const B = createBattle(initFor('1-1', { seed: 3, squad: ['wanmei', 'zaku', 'dengxin'] }));
  const w = B.units.find((u) => u.kind === 'frame' && u.f === 'wanmei'), z = B.units.find((u) => u.kind === 'frame' && u.f === 'zaku');
  w.drv = 0; z.drv = 0; w.cdH = 120; w.cdS = 0;
  step(B, { [w.id]: { mx: 0, mz: 0, ly: -1, b: BTN.skill, tgt: 0, part: -1 } });
  for (let i = 0; i < 12; i++) step(B, {});
  assert.ok(w.b.allout > 0 && w.cdH === 0, '全装突击应当立即装填重炮并获得增伤');
  z.cdS = 0; z.cdD = 120;
  step(B, { [z.id]: { mx: 1, mz: 0, ly: -1, b: BTN.skill, tgt: 0, part: -1 } });
  for (let i = 0; i < 12; i++) step(B, {});
  assert.ok(z.b.blaze > 0 && z.b.thresh > 0 && z.cdD === 0, '烈焰推进应当加速度、减热并打松部位');
});
