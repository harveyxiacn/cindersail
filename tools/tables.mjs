// 从游戏数据生成 docs/data.md，保证文档和实际数值一致：node tools/tables.mjs
import { writeFileSync } from 'node:fs';
import { FRAMES, FRAME_IDS, PILOTS, PILOT_IDS, ROLES, TYPES, ARMORS } from '../shared/frames.js';
import { TIERS, MOBS, ELITES, SHIPS, MINIS, SATS } from '../shared/enemies.js';
import { BOSSES, RAID_IDS } from '../shared/bosses.js';
import { STAGES, VOLUMES, KINDS, RULES } from '../shared/stages.js';
import { MAKERS, SLOTS, RARITY, CRAFT, RELICS, AFFIX } from '../shared/gear.js';
import { defOf } from '../shared/kernel.js';
import { stagePower, need, coinUnit } from '../shared/economy.js';

const out = [], w = (...l) => out.push(...l, ''), table = (head, rows) => w([`| ${head.join(' | ')} |`, `|${head.map(() => '---').join('|')}|`, ...rows.map((r) => `| ${r.map((c) => String(c ?? '').replaceAll('|', '／').replaceAll('\n', ' ')).join(' | ')} |`)].join('\n'));
const FORM = { beam: '光束', slam: '砸地', volley: '齐射', shell: '曲射', hook: '钩索', grab: '钳抓', pierce: '贯穿', cycle: '轮换' }, name = (id) => defOf(id)?.n || id;
const how = (g) => (g.init ? '初始' : g.pages ? `${g.pages} 残页` : `通关 ${g.stage}`);

w('# 数据表', '由 `node tools/tables.mjs` 从 `shared/` 生成，不要手改。');
w('## 帆机'); table(['名字', '卷', '定位', '原型', '主炮', '重炮', '机体技', '获得'], FRAME_IDS.map((id) => { const f = FRAMES[id]; return [f.n, f.vol, ROLES[f.role].n, f.from, TYPES[f.light.type], `${FORM[f.heavy.form] || f.heavy.form}·${TYPES[f.heavy.type]}`, `**${f.skill.n}** ${f.skill.d}（${f.skill.cd} 秒）`, how(f.get)]; }));
w('## 驾驶者'); table(['名字', '卷', '身份', '习惯', '效果', '加入'], PILOT_IDS.map((id) => { const p = PILOTS[id]; return [p.n, p.vol, p.d, p.hab, p.hd, p.need ? '通关 ' + p.need : '初始']; }));
w('## 战场'); table(['卷', '名字', '规则', '说明'], VOLUMES.map((v) => [v.id, v.n, RULES[v.rule].n, RULES[v.rule].d]));
w('## 关卡'); table(['编号', '名字', '类型', '等级', '建议战力', '各波敌人'], STAGES.map((s) => [s.id, s.n, KINDS[s.kind], s.lv, stagePower(s.lv), s.waves.map((v) => v.map(([id, n, t]) => `${name(id)}${n > 1 ? '×' + n : ''}${t === 2 ? '（乙方）' : ''}`).join('、')).join('；')]));
const foe = (o) => Object.entries(o).map(([, d]) => [d.n, ARMORS[d.arm], d.h ? d.h + ' 米' : '', (d.parts || []).map((p) => p[1]).join('、') || '无', d.d || d.tip || '']);
w('## 敌人', '分级系数见 `shared/enemies.js` 的 `TIERS`：' + Object.keys(TIERS).join('、') + '。');
for (const [n, o] of [['杂兵', MOBS], ['精英', ELITES], ['舰船', SHIPS], ['头目', MINIS], ['星工', SATS]]) { w('### ' + n); table(['名字', '装甲', '高度', '部位', '说明'], foe(o)); }
w('## 首领'); table(['名字', '称号', '装甲', '阶段', '部位', '要点', '材料'], RAID_IDS.map((id) => { const b = BOSSES[id]; return [b.n, b.t, ARMORS[b.arm], (b.phases || []).length, b.parts.map((p) => p[1]).join('、'), b.tip, b.mat]; }));
w('## 构件'); table(['位置', '主属性', '工艺一', '工艺二'], Object.entries(SLOTS).map(([k, s]) => [s.n, s.main === 'atk' ? '攻击' : '生命', CRAFT[k][0].slice(0, 2).join('：'), CRAFT[k][1].slice(0, 2).join('：')]));
table(['稀有度', '主属性倍率', '词条'], RARITY.slice(1).map((r) => [r.n, '×' + r.m, r.affix])); table(['工坊', '方向', '两件', '四件'], Object.values(MAKERS).map((m) => [m.n, m.d, m.two[0], m.four[0]]));
table(['词条', '满值'], Object.values(AFFIX).map(([n, v]) => [n, (v > 0 ? '+' : '') + Math.round(v * 1000) / 10 + '%'])); w('### 首领构件'); table(['名字', '来自', '位置', '效果'], Object.entries(RELICS).map(([k, r]) => [r.n, BOSSES[k].n, SLOTS[r.slot].n, r.d]));
w('## 成长'); table(['等级', '升下一级要的战录', '建议战力', '每场流明'], [1, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 59].map((l) => [l, need(l).toLocaleString('en-US'), stagePower(l).toLocaleString('en-US'), coinUnit(l).toLocaleString('en-US')]));
writeFileSync(new URL('../docs/data.md', import.meta.url), out.join('\n')); console.log('docs/data.md', out.length, '段');
