// 无头模拟：node tests/sim.mjs [关卡] [等级差] [局数]
import { createBattle, step, hashState, HZ } from '../shared/kernel.js';
import { STAGES, STAGE } from '../shared/stages.js';
import { CARDS, defaultCard } from '../shared/orders.js';
export const G = 1.055;
export const atkAt = (L) => 100 * G ** (L - 1);
export function initFor(id, { lv, seed = 1, squad = ['dengxin', 'shuange', 'cetian'], card } = {}) {
  const st = STAGE[id], L = lv ?? st.lv;
  return { seed, stage: st, refHp: 12 * atkAt(st.lv), mobHp: 6.75 * atkAt(st.lv), squad: squad.map((f) => ({ f, p: '', atk: atkAt(L), hp: 12 * atkAt(L), def: 0, k: {}, card: CARDS[card || defaultCard(f)], drv: 2 })) };
}
export function play(init, max = 40000) { const B = createBattle(init); while (B.status === 'run' && B.t < max) step(B, null); return B; }
if (process.argv[1].endsWith('sim.mjs')) {
  const ids = process.argv[2] && process.argv[2] !== 'all' ? process.argv[2].split(',') : STAGES.map((s) => s.id), diff = +(process.argv[3] ?? 0), n = +(process.argv[4] ?? 6);
  for (const id of ids) {
    let w = 0, t = 0, dn = 0, br = 0, left = 0; const why = {}, t0 = performance.now(); let ticks = 0, end = 0;
    for (let i = 0; i < n; i++) { const B = play(initFor(id, { lv: STAGE[id].lv + diff, seed: 77 + i * 31 })); ticks += B.t; if (B.status === 'win') { w++; t += B.t / HZ; const f = B.units.filter((u) => u.kind === 'frame'); left += f.reduce((a, u) => a + u.hp / u.mhp, 0) / f.length; } else { why[B.why || '超时'] = (why[B.why || '超时'] || 0) + 1; end += B.units.filter((u) => u.team && u.alive).reduce((a, u) => a + u.hp / u.mhp, 0); } dn += B.downs; br += B.broken.length; }
    console.log(id.padEnd(4), STAGE[id].kind.padEnd(6), `胜 ${w}/${n}`, `用时 ${w ? (t / w).toFixed(0) : '-'}s`.padEnd(9), `余血 ${w ? ((left / w) * 100).toFixed(0) : 0}%`.padEnd(8), `倒下 ${(dn / n).toFixed(1)}`, `拆 ${(br / n).toFixed(1)}`, `${(((performance.now() - t0) / ticks) * 1000).toFixed(0)}µs/tick`, Object.keys(why).length ? JSON.stringify(why) : '');
  }
}
