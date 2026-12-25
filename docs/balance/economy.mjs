// 成长节奏推演：node docs/balance/economy.mjs
// 直接调用游戏里的结算、离线、强化代码，模拟一个每天把余辉用完、其余时间挂机的玩家。只看成长，不实际打仗。
import * as E from '../../shared/economy.js';
let s = 5; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
const p = E.newProfile('推演'), show = new Set([1, 2, 3, 5, 7, 10, 14, 20, 30, 40, 50, 60]), last = () => Object.keys(p.clear).at(-1) || '';
for (let day = 1; day <= 60 && p.lv < E.MAX_LV; day++) {
  if (day > 1) { p.offAt = 0; p.route = last(); E.settleOffline(p, 23 * 3600e3, R); }
  for (let i = 0; i < 20; i++) {
    // 战力达到建议值的 95% 就推主线，否则重复最远的一关
    const f = E.frontier(p), push = !E.cleared(p, f.id) && E.statsOf(p).power >= E.stagePower(f.lv) * 0.95, st = push ? f : E.STAGE[last() || '1-1'], kills = {};
    for (const w of st.waves) for (const [k, n] of w) kills[k] = (kills[k] || 0) + n;
    E.settle(p, st, { win: true, kills, broken: [], t: 0 }, { lit: true, first: !E.cleared(p, st.id), R });
    for (const it of p.items) if (E.statsOf(p, it).power > E.statsOf(p).power) p.equip[it.slot] = it.id;
    for (const sl in p.equip) { const it = p.items.find((x) => x.id === p.equip[sl]); while (it.plus < 15) { const c = E.enhanceCost(p, it); if (p.steel < c.steel + 40 || p.coin < c.coin || p.ember < c.ember) break; p.steel -= c.steel; p.coin -= c.coin; p.ember -= c.ember; it.plus++; } }
    const worn = new Set(Object.values(p.equip)); if (p.items.length >= 60) p.items = p.items.filter((x) => { if (worn.has(x.id)) return true; const g = E.salvageGain(x); p.steel += g.steel; p.ember += g.ember; return false; });
  }
  if (show.has(day) || p.lv >= E.MAX_LV) console.log(`第 ${day} 天  ${p.lv} 级  主线 ${Object.keys(p.clear).length}/48  战力 ${E.statsOf(p).power}（同级基准 ${E.stagePower(p.lv)}）  帆钢 ${p.steel}  余烬 ${p.ember}  残页 ${p.pages}  流明 ${p.coin}`);
}
