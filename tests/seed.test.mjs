import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FRAMES, FRAME_IDS } from '../shared/frames.js';
import { SEED_PROFILES, SEED_SKILLS } from '../shared/seed.js';
import { newProfile, hasFrame } from '../shared/economy.js';
import { createBattle, step, BTN } from '../shared/kernel.js';
import { initFor } from './sim.mjs';

test('SEED 与 SEED Destiny 的 38 台机体全部入册并初始解锁', () => {
  assert.equal(SEED_PROFILES.length, 38);
  assert.equal(new Set(SEED_PROFILES.map((p) => p.id)).size, 38);
  assert.equal(new Set(SEED_PROFILES.map((p) => p.n)).size, 38);
  const p = newProfile('图鉴测试');
  for (const s of SEED_PROFILES) {
    assert.ok(FRAME_IDS.includes(s.id), s.id);
    assert.ok(hasFrame(p, s.id), s.id);
    const f = FRAMES[s.id];
    assert.equal(f.n, s.n);
    assert.equal(f.skill.n, s.sk);
    assert.equal(f.skill.k, s.skill);
    assert.ok(SEED_SKILLS[f.skill.k], s.id);
    assert.ok(f.light && f.heavy && f.melee > 0 && f.sail && f.from, s.id);
  }
});

test('五种 SEED 机体技各自产生对应效果', () => {
  const cases = [
    ['strikeiwsp', 'allout', (u) => { assert.ok(u.b.allout > 0); assert.ok(u.b.pierceArm > 0); assert.equal(u.cdH, 0); }],
    ['duel', 'phase', (u) => { assert.ok(u.b.brace > 0); assert.ok(u.sh >= Math.round(u.mhp * 0.35)); assert.ok(u.shT > 0); assert.ok(u.heat <= 40); }],
    ['noir', 'mirage', (u, B) => { assert.ok(u.b.stealth > 0); assert.ok(u.b.noheat > 0); assert.equal(u.cdD, 0); assert.ok(B.units.every((v) => v.tgt !== u.id)); }],
    ['strike', 'jet', (u) => { assert.ok(u.b.blaze > 0); assert.ok(u.b.thresh > 0); assert.equal(u.cdD, 0); }],
    ['providence', 'burst', (u) => { assert.ok(u.b.allout > 0); assert.ok(u.b.sort > 0); assert.equal(u.cdH, 0); }],
  ];
  for (const [f, kind, check] of cases) {
    assert.equal(FRAMES[f].skill.k, kind);
    const B = createBattle(initFor('1-1', { seed: 3, squad: [f, 'dengxin', 'cetian'] }));
    const u = B.units.find((v) => v.kind === 'frame' && v.f === f);
    u.drv = 0; u.cdS = 0; u.heat = 60; u.cdH = 120; u.cdD = 120;
    for (const v of B.units) if (v.team !== u.team) v.tgt = u.id;
    step(B, { [u.id]: { mx: 0, mz: 0, ly: 0, b: BTN.skill, tgt: 0, part: -1 } });
    for (let i = 0; i < 10; i++) step(B, {});
    check(u, B);
  }
});

test('模块化分件与零件复用：左右肢体共享几何，精修细节更多且没有坏点', async () => {
  const { buildMech } = await import('../public/src/render/mechs.js');
  for (const id of [...SEED_PROFILES.map((p) => p.id), 'wanmei', 'zaku']) {
    const lite = buildMech(id, {}, false), fine = buildMech(id, {}, true);
    for (const k of ['leg', 'shin', 'foot', 'toe', 'arm', 'fore']) {
      assert.ok(fine.nodes[k + 'L'].geo && fine.nodes[k + 'L'].geo === fine.nodes[k + 'R'].geo, `${id} ${k} 左右未复用同一份几何`);
    }
    let a = 0, b = 0;
    for (const n of Object.values(lite.nodes)) if (n.geo) { assert.ok(Number.isFinite(n.geo.boundingSphere.radius)); a += n.geo.attributes.position.count; }
    for (const n of Object.values(fine.nodes)) if (n.geo) { assert.ok(Number.isFinite(n.geo.boundingSphere.radius), id); b += n.geo.attributes.position.count; }
    assert.ok(b > a, id + ' 精修档应当有更多倒角与细节');
    assert.ok(b / 3 <= 45000, id + ` 精修面数 ${b / 3} 超出预算`);
  }
});
