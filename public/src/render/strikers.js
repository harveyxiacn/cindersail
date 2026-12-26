// 完美突击（Grand Slam 装备型）与烈焰扎古幻影／勇士。
// 造型按公开拼装说明书的骨架 → 装甲 → 背包 → 武器顺序装配，全部复用 parts/ 零件库。
import { buildBody } from './parts/body.js';
import { buildArms } from './parts/arms.js';
import { buildLegs } from './parts/legs.js';
import { buildPacks, cannonBody } from './parts/packs.js';
import { buildShield, buildWeapons } from './parts/weapons.js';

const PROFILE_WANMEI = {
  id: 'wanmei', motion: 'perfect',
  colors: { main: '#eef1f5', sec: '#2148ad', acc: '#cc2633', acc2: '#f4c537', dark: '#171d27', eye: '#7df7d2', glow: '#68bcff', metal: '#a3aebb', sub: '#29313f' },
  gear: { head: 'hero', chest: 'hero', shoulder: 'standard', pack: 'aile', shield: 'strike', sword: 'greatsword', rifle: 'beam' },
};

const PROFILE_ZAKU = {
  id: 'zaku', motion: 'zaku',
  colors: { main: '#718a5a', sec: '#3e5132', acc: '#c76b26', acc2: '#b8322e', dark: '#13191c', eye: '#ff6682', glow: '#ff7c5e', metal: '#a9b3b2', sub: '#232d2f' },
  gear: { head: 'monoeye', chest: 'zaku', shoulder: 'spike', pack: 'zaku', shield: 'zaku', sword: 'hawk', rifle: 'zaku' },
};

export function perfectStrike(k) {
  const p = PROFILE_WANMEI;
  k.skeletal = true; k.motion = p.motion;
  buildBody(k, p);
  buildArms(k, p);
  buildLegs(k, p);
  buildPacks(k, p);            // Aile 空战飞翼
  // Grand Slam 追加：左肩 Agni 长管炮 + 右肩光束炮
  k.on('chest');
  k.node('cannon', 'chest', -2.02, 2.34, -0.42).rot(-0.2, -0.05, 0);
  cannonBody(k, p, 2.4, 0.94, { heavy: false });
  k.node('launcher', 'chest', 2.02, 2.34, -0.42).rot(-0.2, 0.05, 0);
  cannonBody(k, p, 3.4, 1.24, { heavy: true });
  k.on('root');
  buildShield(k, p);
  buildWeapons(k, p);          // 光束步枪、斩舰刀与背后挂载，登记 4 个换装位
  k.on('root');
  k.mz(0, 7.6, 4.8);
}

export function zaku(k) {
  const p = PROFILE_ZAKU;
  k.skeletal = true; k.motion = p.motion;
  buildBody(k, p);
  buildArms(k, p);
  buildLegs(k, p);
  buildPacks(k, p);
  buildShield(k, p);
  buildWeapons(k, p);
  k.on('root');
  k.mz(0, 7.6, 4.8);
}

export { PROFILE_WANMEI, PROFILE_ZAKU };
