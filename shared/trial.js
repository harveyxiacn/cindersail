// 试驾只构造本地战斗快照。固定地形和敌人出生点，方便逐次比较。
import { battleInit } from './economy.js';
import { VOLUMES } from './stages.js';

export const DRILLS = [
  { n: '破冰', vol: 1, d: '两波轻装敌人。贴近后在炽区展帆，用炽流同时击中多个目标。', waves: [[['lamp', 2], ['pick', 1]], [['skiff', 2], ['lamp', 2]]] },
  { n: '拆舰', vol: 5, d: '击毁护卫舰。先拆炮台压低火力，再靠近残骸修复机体。', waves: [[['huwei', 1], ['drone', 3]]] },
  { n: '无眠', vol: 7, d: '挑战首领投影。升空增加伤害，落到低空减伤，留好冲刺躲红圈。', waves: [[['wumian', 1]]], boss: true },
];
export function trialInit(p, { frame, pilot, drill, team, mode }) {
  const d = DRILLS[drill], v = VOLUMES[d.vol - 1];
  const at = Math.max(0, p.squad.indexOf(frame)), squad = [frame], pilots = [pilot];
  if (team) p.squad.forEach((f, i) => {
    if (i === at) return;
    squad.push(f);
    pilots.push(pilot && p.pilots[i] === pilot ? p.pilots[at] : p.pilots[i]);
  });
  const stage = { id: 'trial', n: d.n, vol: v.id, style: v.style, rule: v.rule, lv: p.lv,
    R: d.boss ? 82 : 63, kind: d.boss ? 'boss' : 'battle', waves: d.waves };
  const init = battleInit({ ...p, squad, pilots }, stage, 3721 + drill, 2);
  init.squad[0].drv = mode;
  init.mobHp = Math.round(init.mobHp * (team ? 1.5 : 0.78));
  init.scale = d.boss ? (team ? 0.25 : 0.15) : 1;
  init.foeDmg = team ? 0.95 : 0.58;
  init.limit = 90;
  return init;
}
