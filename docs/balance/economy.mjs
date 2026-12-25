// 成长与经济推演：node docs/balance/economy.mjs
// 1 份 = 一场“点亮”的标准战斗（约 3 分钟）的收益。所有产出和造价都折算成份数再比较。
const GROWTH = 1.055;                       // 每级属性成长
const C = {
  litPerDay: 20,                            // 余辉 120 / 每场 6
  offlineFull: 12, offlineRate: 2 / 3, offlineTail: 0.5, offlineCap: 24,
  unlit: 1 / 3, firstClear: 3, stages: 80,
};
const need = (L) => 2 + 0.4 * L + 0.017 * L * L;          // 从 L 级升到 L+1 级需要的份数
const stageLevel = (i) => 1 + Math.round((i * 58) / 79);  // 第 i 关(0 起)的推荐等级
const offline = (h) => {
  h = Math.min(h, C.offlineCap);
  return Math.min(h, C.offlineFull) * C.offlineRate + Math.max(0, h - C.offlineFull) * C.offlineRate * C.offlineTail;
};
// gap：推进主线时，相对推荐等级要高出几级；push：每天最多推几关；raid：联机收益（份/天）
const KINDS = {
  挂机型: { minutes: 10, unlit: 0, offH: 23.8, gap: 3, push: 3, raid: 1.5 },
  普通型: { minutes: 60, unlit: 2, offH: 23, gap: 0, push: 4, raid: 3 },
  重度型: { minutes: 180, unlit: 34, offH: 21, gap: -2, push: 8, raid: 6 },
};
const tierOf = (L) => Math.min(6, Math.ceil(L / 10));
const normal = {};

console.log('—— 升级节奏 ——');
for (const [name, k] of Object.entries(KINDS)) {
  let L = 1, xp = 0, stage = 0, day = 0;
  const mark = {}, src = { 点亮: 0, 离线: 0, 首通: 0, 联机: 0, 未点亮: 0 };
  const days = Array(7).fill(0), income = Array(7).fill(0);
  const gain = (n, s) => {
    src[s] += n; income[tierOf(L)] += n; xp += n;
    while (L < 60 && xp >= need(L)) { xp -= need(L); L++; if (L % 10 === 0) mark[L] = day; }
  };
  while (L < 60 && day < 500) {
    day++; days[tierOf(L)]++;
    if (day > 1) gain(offline(k.offH), '离线');
    for (let r = 0, p = 0; r < C.litPerDay; r++) {
      if (p < k.push && stage < C.stages && L >= stageLevel(stage) + k.gap) { stage++; p++; gain(C.firstClear, '首通'); }
      gain(1, '点亮');
    }
    if (L >= 8) gain(k.raid, '联机');
    gain(k.unlit * C.unlit, '未点亮');
  }
  const sum = Object.values(src).reduce((a, b) => a + b, 0);
  console.log(name, `每天${k.minutes}分`, Object.entries(mark).map(([l, d]) => `${l}级:第${d}天`).join('  '), `主线${stage}/80`);
  console.log('   来源', Object.entries(src).map(([s, v]) => `${s}${((v / sum) * 100).toFixed(0)}%`).join(' '));
  if (name === '普通型') Object.assign(normal, { days, income });
}

console.log('\n—— 离线 ——', [4, 8, 12, 24].map((h) => `${h}小时=${offline(h).toFixed(1)}份`).join('  '));

console.log('\n—— 各阶装备造价核对（普通型）——');
const STEEL = 10, EMBER = 1.5;              // 每份产出的帆钢、余烬
const COST = {                               // 单件：打造 + 强化到 +15
  1: { steel: 40, ember: 5 }, 2: { steel: 110, ember: 14 }, 3: { steel: 230, ember: 28 },
  4: { steel: 390, ember: 48 }, 5: { steel: 560, ember: 70 }, 6: { steel: 740, ember: 92 },
};
for (let t = 1; t <= 6; t++) {
  const s = normal.income[t] * STEEL, e = normal.income[t] * EMBER, c = COST[t];
  console.log(`T${t}`, `${normal.days[t]}天`.padStart(4), `收入${normal.income[t].toFixed(0)}份`.padStart(8),
    `整套帆钢${c.steel * 6}`.padStart(10), `占${((c.steel * 600) / s).toFixed(0)}%`, `整套余烬${c.ember * 6}`.padStart(9), `占${((c.ember * 600) / e).toFixed(0)}%`);
}

console.log('\n—— 基准数值 ——');
const r3 = (x) => { const m = 10 ** Math.max(0, Math.floor(Math.log10(x)) - 2); return Math.round(x / m) * m; };
console.log('等级  攻击  机体血量  杂兵  精英  头目  关底');
for (const L of [1, 10, 20, 30, 40, 50, 60]) {
  const atk = 100 * GROWTH ** (L - 1), squad = 2.7 * atk;   // 三机小队每秒伤害
  console.log(L, r3(atk), r3(12 * atk), ...[2.5, 25, 75, 200].map((s) => r3(squad * s)));
}
console.log('世界 Boss 200 席、同步 30 级、三阶段 300/360/240 秒：',
  [300, 360, 240].map((s) => r3(200 * 2.7 * 100 * GROWTH ** 29 * s * 0.6).toLocaleString('en-US')).join(' / '));
