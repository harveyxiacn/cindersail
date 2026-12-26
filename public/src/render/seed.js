// SEED / SEED Destiny 机体装配入口。
// 按公开说明书的分件顺序拼装：内构与躯干 → 头部 → 手臂 → 双腿 → 背包/飞翼 → 追加装甲/肩炮 → 盾牌 → 武器。
// 每个部分来自 parts/ 下的共享零件库；左右对称的腿、上臂、前臂直接共用同一份 BufferGeometry。
import { SEED_PROFILES } from '../../../shared/seed.js';
import { buildBody } from './parts/body.js';
import { buildArms } from './parts/arms.js';
import { buildLegs } from './parts/legs.js';
import { buildPacks, buildExtras } from './parts/packs.js';
import { buildShield, buildWeapons } from './parts/weapons.js';

const PROFILE = Object.fromEntries(SEED_PROFILES.map((p) => [p.id, p]));

export function buildSeedMech(k, id) {
  const p = PROFILE[id];
  if (!p) throw new Error('未知 SEED 机体 ' + id);
  k.skeletal = true;
  k.motion = p.motion;
  buildBody(k, p);      // 1. 骨盆/裙甲/腹部内构/胸甲/头部
  buildArms(k, p);      // 2. 肩甲/上臂/前臂/手
  buildLegs(k, p);      // 3. 大腿/小腿/脚/脚尖
  buildPacks(k, p);     // 4. 背包与飞翼/扎古飞弹翼，或神意龙骑兵环
  buildExtras(k, p);    // 5. 强袭尸装、腰轨炮、肩炮
  buildShield(k, p);    // 6. 手臂盾牌
  buildWeapons(k, p);   // 7. 步枪与近战武器，并登记挂载切换
  k.on('root');
  k.mz(0, 7.6, 4.8);
}
