// 完美突击（Grand Slam 装备型）与烈焰扎古幻影／勇士。
// 造型按公开拼装说明书的骨架 → 装甲 → 背包 → 武器顺序装配，全部复用 parts/ 零件库。
import { buildBody } from './parts/body.js';
import { buildArms } from './parts/arms.js';
import { buildLegs } from './parts/legs.js';
import { buildPacks, cannonBody } from './parts/packs.js';
import { buildShield, buildWeapons } from './parts/weapons.js';

const PROFILE_WANMEI = {
  id: 'wanmei', motion: 'perfect',
  colors: { main: '#e9e7df', sec: '#24509b', acc: '#c22f2a', acc2: '#f0c330', dark: '#1a202b', eye: '#78f5c0', glow: '#6db8ff', metal: '#8d98a4', sub: '#2b3543' },
  gear: { head: 'hero', chest: 'hero', shoulder: 'standard', pack: 'aile', shield: 'strike', sword: 'greatsword', rifle: 'beam' },
};

const PROFILE_ZAKU = {
  id: 'zaku', motion: 'zaku',
  colors: { main: '#5d7245', sec: '#3d4b2c', acc: '#d27b2c', acc2: '#b3332a', dark: '#1b2026', eye: '#ff5b8b', glow: '#ff7466', metal: '#7b848d', sub: '#2c333c' },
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
