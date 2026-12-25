// 装备：六个构件位，全队共用一套，换机体不用换装备。
export const SLOTS = {
  cannon: { n: '主炮构件', main: 'atk', w: 0.34 }, heavy: { n: '重炮构件', main: 'atk', w: 0.2 }, blade: { n: '近战构件', main: 'atk', w: 0.12 },
  sail: { n: '帆', main: 'hp', w: 0.14 }, furnace: { n: '炉', main: 'atk', w: 0.14 }, mast: { n: '桅', main: 'hp', w: 0.42 },
};
export const SLOT_IDS = Object.keys(SLOTS);
// 稀有度用烧红的铁的颜色：越热越稀有
export const RARITY = [null,
  { n: '暗红', c: '#b0462f', m: 1.0, affix: 0 }, { n: '赤橙', c: '#f07a2b', m: 1.07, affix: 1 }, { n: '明黄', c: '#f2c53d', m: 1.15, affix: 2 },
  { n: '炽白', c: '#f6efe0', m: 1.24, affix: 3 }, { n: '幽蓝', c: '#6fb7ff', m: 1.34, affix: 4 }];

export const AFFIX = {   // [显示名, 满值, 是否百分比]
  lightP: ['主炮伤害', 0.10], heavyP: ['重炮伤害', 0.12], meleeP: ['近战伤害', 0.14], burstP: ['炽流伤害', 0.30], partP: ['部位伤害', 0.14],
  blazeP: ['炽区增伤', 0.04], ventP: ['展帆散热', 0.14], heatGen: ['热量产生', -0.06], skillP: ['机体技等待缩短', 0.08], hazDef: ['预兆减伤', 0.07],
  spdP: ['移动速度', 0.05], poiseP: ['架势伤害', 0.16], atkP: ['攻击', 0.05], hpP: ['生命', 0.07],
};
export const AFFIX_IDS = Object.keys(AFFIX);

// 五家工坊，各有六件图纸；两件、四件有套装效果
export const MAKERS = {
  lamp: { n: '霜檐灯行', d: '散热与光武器', two: ['展帆散热 +18%', { ventP: 0.18 }], four: ['炽流伤害 +60%，重炮等待 -8%', { burstP: 0.6, heavyCd: 0.08 }] },
  hull: { n: '半舷船厂', d: '装甲与护盾', two: ['生命 +10%', { hpP: 0.1 }], four: ['炽区展帆时获得 10% 生命的护盾', { ventShield: 0.1 }] },
  crane: { n: '鹤嘴工造', d: '拆解部位', two: ['部位伤害 +16%', { partP: 0.16 }], four: ['任意部位被毁后，6 秒内不产生热量', { breakCool: 6 }] },
  chart: { n: '静海测绘', d: '预判与距离', two: ['预兆减伤 +10%', { hazDef: 0.1 }], four: ['35 米外伤害 +12%，机体技等待 -10%', { farDmg: 0.12, skillP: 0.1 }] },
  sand: { n: '赤砂炮坊', d: '高热与爆发', two: ['重炮伤害 +14%', { heavyP: 0.14 }], four: ['炽区增伤再 +9%，过热停机 -35%', { blazeP: 0.09, lockP: 0.35 }] },
};
export const MAKER_IDS = Object.keys(MAKERS);

// 工艺分支：打造时二选一，改变构件的行为
export const CRAFT = {
  cannon: [['连发', '每次多射一发，单发威力 -36%', { lightN: 1, lightPow: -0.36 }], ['贯穿', '弹体可穿透一个目标，威力 -6%', { pierce: 1, lightPow: -0.06 }]],
  heavy: [['速装', '重炮等待 -22%，威力 -10%', { heavyCd: 0.22, heavyP: -0.1 }], ['重装', '重炮威力 +22%，产热 +7', { heavyP: 0.22, heavyHeat: 7 }]],
  blade: [['长柄', '近战范围 +40%', { meleeReach: 0.4 }], ['快刃', '近战速度 +22%', { meleeSpd: 0.18 }]],
  sail: [['宽帆', '展帆散热 +24%，展帆时受伤 +12%', { ventP: 0.24, ventRisk: 0.12 }], ['短帆', '开合时间减半', { ventFast: 1 }]],
  furnace: [['高压', '炽区增伤 +7%', { blazeP: 0.07 }], ['稳压', '热量产生 -9%', { heatGen: -0.09 }]],
  mast: [['加固', '受到的伤害 -8%', { def: 0.08 }], ['轻桅', '移动速度 +9%', { spdP: 0.09 }]],
};

// 首领图纸：每个首领一件，带独有效果
export const RELICS = {
  wumian: { n: '未冷的灯丝', slot: 'furnace', d: '展帆散热 +20%，炽流伤害 +80%', k: { ventP: 0.2, burstP: 0.8 } },
  tingchao: { n: '无声簧片', slot: 'mast', d: '热量低于 30 时敌人优先攻击别人，生命 +8%', k: { hush: 1, hpP: 0.08 } },
  liangan: { n: '两岸栈桥', slot: 'heavy', d: '重炮等待 -26%', k: { heavyCd: 0.26 } },
  heng: { n: '未封口的判词', slot: 'cannon', d: '主炮伤害 +22%，攻击使目标减速', k: { lightP: 0.22, slowHit: 1 } },
  minglu: { n: '磨平的名牌', slot: 'blade', d: '近战伤害 +30%，近战命中降温 3', k: { meleeP: 0.3, meleeCool: 3 } },
  lanjiang: { n: '烧断的网绳', slot: 'sail', d: '冲刺产热 -60%，移动 +10%', k: { dash: 1, spdP: 0.1 } },
  weijing: { n: '没用上的穹砖', slot: 'mast', d: '受到的伤害 -14%', k: { def: 0.14 } },
  sichen: { n: '停住的一秒', slot: 'furnace', d: '机体技等待 -25%，炽区增伤 +6%', k: { skillP: 0.25, blazeP: 0.06 } },
};
export const bpId = (maker, slot) => `${maker}.${slot}`;
export const BLUEPRINTS = Object.fromEntries(MAKER_IDS.flatMap((m) => SLOT_IDS.map((s) => [bpId(m, s), { maker: m, slot: s, pages: 20 }])));

export const itemName = (it) => it.relic ? RELICS[it.relic].n : `${MAKERS[it.maker].n}·${SLOTS[it.slot].n}${it.craft != null ? `「${CRAFT[it.slot][it.craft][0]}」` : ''}`;
export const tierOf = (lv) => Math.min(6, Math.max(1, Math.ceil(lv / 10)));
// 一件构件提供的主属性：按等级基准的比例。阶每升一级约 +70%，强化每级 +3%
export function itemPower(it, atkBase) {
  const mid = atkBase(it.lv);
  return mid * SLOTS[it.slot].w * RARITY[it.r].m * (1 + it.plus * 0.03) * (it.relic ? 1.08 : 1);
}
export function sumPerks(items) {
  const k = {}, add = (o, m = 1) => { for (const x in o) k[x] = (k[x] || 0) + o[x] * m; };
  const sets = {};
  for (const it of items) {
    if (!it) continue;
    for (const [a, q] of it.affix || []) add({ [a]: AFFIX[a][1] }, q);
    if (it.craft != null) add(CRAFT[it.slot][it.craft][2]);
    if (it.relic) add(RELICS[it.relic].k); else sets[it.maker] = (sets[it.maker] || 0) + 1;
  }
  for (const m in sets) { if (sets[m] >= 2) add(MAKERS[m].two[1]); if (sets[m] >= 4) add(MAKERS[m].four[1]); }
  return { k, sets };
}
