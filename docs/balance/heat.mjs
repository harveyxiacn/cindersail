// 热量机制推演：node docs/balance/heat.mjs
// 同一套动作数据，换不同的“展帆时机”打 10 分钟木桩，比较平均输出。伤害单位是攻击力的倍数。
const HZ = 30;
const sec = (s) => Math.round(s * HZ);

const P = {
  light: { ticks: sec(0.4), power: 0.55, heat: 5 },
  melee: { ticks: sec(0.6), power: 1.05, heat: 8 },
  heavy: { ticks: sec(1.2), power: 3.0, heat: 26, cd: sec(4.5) },
  passive: 4 / HZ,                       // 自然散热：每秒 4 点
  ventOpen: sec(0.3), ventClose: sec(0.2),
  ventRate: 52 / HZ,                     // 展帆散热：每秒 52 点
  bands: [[0, 30, 0.9], [30, 70, 1.0], [70, 100, 1.3]],
  overheatLock: sec(3.5), overheatTo: 45,
  burstPerHeat: 0.022,                   // 炽区展帆时，每散 1 点热量换成的炽流伤害
  scorchEvery: 7 * HZ, scorchHeat: 12,   // 敌方灼烧：平均 7 秒一次，每次 +12 热量
};

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const bandMul = (h) => (P.bands.find(([a, b]) => h >= a && h < b) ?? P.bands.at(-1))[2];

// theta：热量到多少开始展帆；phi：散到多少收帆；careful：下一招会过热时先展帆
function run({ theta, phi, careful, seed, seconds = 600, meleeShare = 0.35 }) {
  const R = rng(seed), T = seconds * HZ;
  let t = 0, h = 20, dmg = 0, cd = 0, over = 0, vents = 0, hot = 0;
  const tick = (cool) => {
    t++; if (cd > 0) cd--;
    h = Math.max(0, h - cool);
    if (R() < 1 / P.scorchEvery) h += P.scorchHeat;
    if (h >= 70 && h < 100) hot++;
  };
  const wait = (n) => { for (let i = 0; i < n; i++) tick(P.passive); };
  while (t < T) {
    if (h >= 100) { over++; wait(P.overheatLock); h = P.overheatTo; continue; }
    const act = cd <= 0 ? P.heavy : R() < meleeShare ? P.melee : P.light;
    if (h >= theta || (careful && h >= 70 && h + act.heat >= 100)) {
      vents++;
      const from = h;
      wait(P.ventOpen);
      while (h > phi && h < 100) tick(P.ventRate);
      if (from >= 70) dmg += Math.max(0, from - h) * P.burstPerHeat;
      wait(P.ventClose);
      continue;
    }
    dmg += act.power * bandMul(h);
    h += act.heat;
    if (act === P.heavy) cd = P.heavy.cd;
    wait(act.ticks);
  }
  const min = seconds / 60;
  return { dps: dmg / seconds, over: over / min, vents: vents / min, hot: hot / T };
}
function avg(o, n = 80) {
  const s = { dps: 0, over: 0, vents: 0, hot: 0 };
  for (let i = 0; i < n; i++) { const r = run({ ...o, seed: 1000 + i * 7 }); for (const k in s) s[k] += r[k] / n; }
  return s;
}

const rows = [];
for (const careful of [false, true])
  for (const theta of [40, 50, 60, 70, 80, 85, 90, 95, 99]) {
    const best = [0, 10, 20, 30, 40, 50, 60].filter((phi) => phi < theta - 5)
      .map((phi) => ({ careful, theta, phi, ...avg({ theta, phi, careful }) }))
      .reduce((a, b) => (b.dps > a.dps ? b : a));
    rows.push(best);
  }
const naive = rows.find((r) => !r.careful && r.theta === 50).dps;
const show = (name, r) => console.log(name.padEnd(26), r.dps.toFixed(2), `${((r.dps / naive) * 100).toFixed(0)}%`.padStart(5),
  `过热${r.over.toFixed(1)}/分`.padStart(9), `展帆${r.vents.toFixed(0)}/分`.padStart(8), `炽区${(r.hot * 100).toFixed(0)}%`.padStart(7));
for (const r of rows) show(`${r.careful ? '会预判' : '不预判'} 热${r.theta}展 散到${r.phi}`, r);
show('从不主动展帆', avg({ theta: Infinity, phi: 0, careful: false }));
