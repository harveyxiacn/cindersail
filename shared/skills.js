// 原有 26 台机体技 + SEED 系的通用机体技（按 skill.k 分派）
import { dsin, dcos, datan2, TAU } from './math.js';
import { T, dist, ev, isFoe, hit, power, heal, blast, partPos, stagger } from './kernel.js';
import { FRAMES } from './frames.js';
import { cancelOrange } from './attacks.js';

const allies = (B, u) => B.units.filter((v) => v.alive && v.kind === 'frame' && v.team === u.team);
function wall(B, u, n, d, spread, secs) {
  for (let i = 0; i < n; i++) { const a = u.yaw + (i - (n - 1) / 2) * spread; B.props.push({ id: B.nid++, x: u.x + dsin(a) * d, z: u.z + dcos(a) * d, r: 4.2, h: 14, yaw: a, v: 8, t: T(secs), team: u.team }); }
}
export function stamp(B, u, t, n) {
  if (!t || !t.alive) return;
  t.v.stamp = (t.v.stamp || 0) + n; ev(B, 'stamp', { id: t.id, n: t.v.stamp });
  if (t.v.stamp >= 4) { t.v.stamp = 0; const p = partPos(t, u.part); ev(B, 'boom', { ...p, r: 12, c: 0, type: 'shock' }); hit(B, u, t, power(B, u, 'skill', 4.2), { kind: 'skill', type: 'shock', part: u.part, brk: 2.4, poise: 30 }); }
}

export function useSkill(B, u, t) {
  ev(B, 'skill', { id: u.id, f: u.f });
  const kind = FRAMES[u.f]?.skill?.k;
  if (kind) {
    switch (kind) {
      case 'allout': u.b.allout = T(8); u.cdH = 0; u.b.pierceArm = T(8); break;
      case 'phase': u.b.brace = T(8); u.sh = Math.max(u.sh, Math.round(u.mhp * 0.35)); u.shT = T(8); u.heat = Math.max(0, u.heat - 20); break;
      case 'mirage': u.b.stealth = T(8); u.b.noheat = T(8); u.v.sneak = 0; u.cdD = 0; for (const v of B.units) if (v.tgt === u.id) v.tgt = 0; break;
      case 'jet': u.b.blaze = T(8); u.b.thresh = T(8); u.cdD = 0; break;
      case 'burst': u.b.allout = T(8); u.cdH = 0; u.b.sort = T(8); break;
    }
    return;
  }
  switch (u.f) {
    case 'dengxin': { const s = Math.max(0, Math.min(60, u.heat - 5)); u.heat -= s; u.v.store = s; break; }
    case 'shuange': u.b.share = T(8); break;
    case 'lianghuo': if (t) { const d = Math.max(0, u.heat - 35); u.heat -= d; t.v.scale = d * 0.004; t.b.scale = T(8); } break;
    case 'moyugu': u.b.stealth = T(8); u.b.noheat = T(8); u.v.sneak = 0; for (const v of B.units) if (v.tgt === u.id && v.team !== u.team) v.tgt = 0; break;
    case 'huisheng': { const p = t || { x: u.x + dsin(u.yaw) * 20, z: u.z + dcos(u.yaw) * 20 }; B.zones.push({ k: 'beacon', x: p.x, z: p.z, r: 22, t: T(10), team: u.team }); break; }
    case 'qianzhui':
      if (!t) break; ev(B, 'hook', { id: u.id, t: t.id, p: u.part });
      if (t.kind === 'mob') { for (const v of B.units) if (isFoe(u, v) && v.kind === 'mob' && dist(v, t) < 12) { v.x = u.x + dsin(u.yaw) * 7 + (v.id % 3 - 1) * 2.5; v.z = u.z + dcos(u.yaw) * 7; v.stun = T(1.6); hit(B, u, v, power(B, u, 'skill', 1.4), { kind: 'skill', type: 'iron' }); } }
      else hit(B, u, t, power(B, u, 'skill', 1.9 * (1 + Math.min(60, dist(u, t)) / 60)), { kind: 'skill', type: 'iron', part: u.part, brk: 2.2, poise: 26 });
      break;
    case 'shijiu': u.b.twice = T(14); u.v.hvN = 0; u.cdH = 0; break;
    case 'changsuan': u.v.lock = 5; u.b.pierceArm = T(6); break;
    case 'zhanqiao': wall(B, u, 3, 11, 0.62, 10); break;
    case 'fajing': ev(B, 'boom', { x: u.x, y: u.y + 6, z: u.z, r: 22, c: 2 }); for (const v of B.units) if (isFoe(u, v) && dist(u, v) < 22 + v.r) { if (v.kind === 'mob') { cancelOrange(B, v, true); v.stun = T(2.5); } else if (cancelOrange(B, v)) { v.poise += 40; ev(B, 'break', { id: v.id, s: '肃静' }); if (v.poise >= v.pmax) stagger(B, v); } } break;
    case 'liangjia': u.b.thresh = T(5); break;
    case 'daocaoren': {
      const d = { id: B.nid++, team: u.team, kind: 'decoy', def: 'decoy', f: '', x: u.x + dsin(u.yaw) * 9, z: u.z + dcos(u.yaw) * 9, y: 0, layer: 0, yaw: u.yaw, vx: 0, vz: 0, r: 2.2, h: 11, spd: 0, hp: Math.round(u.mhp * 0.8), mhp: Math.round(u.mhp * 0.8), sh: 0, shT: 0, atk: 0, dm: 1, dt: 1, alive: true, hide: false, heat: 95, act: '', at: 0, ad: 0, tgt: 0, part: -1, cdH: 0, cdD: 0, cdS: 0, inv: 0, parts: [], arm: 'bare', poise: 0, pmax: 9999, stag: 0, stun: 0, slow: 0, b: { taunt: T(8) }, v: {}, k: {}, busy: 0, cds: [], ord: null, drv: 3, life: T(8) };
      B.units.push(d); ev(B, 'spawn', { id: d.id }); break; }
    case 'wuzhu': u.b.rider = T(12); u.cdH = 0; heal(B, u, u.mhp * 0.08); break;
    case 'fugao': if (t) { t.b.mark = T(10); u.b.obit = T(10); u.v.obit = t.id; } break;
    case 'bashou': u.b.sort = T(6); break;
    case 'xintian': u.b.gust = T(6); break;
    case 'yima': for (const f of allies(B, u)) { f.sh = Math.max(f.sh, Math.round(u.mhp * 0.18)); f.shT = T(8); } break;
    case 'youchuo': stamp(B, u, t, 2); break;
    case 'daozhong': B.zones.push({ k: 'slow', x: t ? (t.x + u.x) / 2 : u.x, z: t ? (t.z + u.z) / 2 : u.z, r: 26, t: T(8), team: u.team }); break;
    case 'xuansi': if (t) { const y = t.kind === 'sat' ? u.yaw + 3.14 : t.yaw; u.x = t.x - dsin(y) * (t.r + 4); u.z = t.z - dcos(y) * (t.r + 4); u.vx = u.vz = 0; u.inv = T(0.5); u.v.back = 3; u.yaw = datan2(t.x - u.x, t.z - u.z); } break;
    case 'cetian': u.b.setup = T(8); u.cdH = 0; break;
    case 'shouye': for (const f of allies(B, u)) if (f.act !== 'over') { f.heat = 75; f.b.lamp = T(6); f.b.noheat = Math.max(f.b.noheat || 0, T(1)); } break;
    case 'qiongzhuan': wall(B, u, 3, 10, 0.9, 12); u.sh = Math.round(u.mhp * 0.15 + Math.min(u.v.taken * 0.3, u.mhp * 0.15)); u.shT = T(8); u.v.taken = 0; break;
    case 'yanxing': u.heat = 0; u.b.noheat = T(5); break;
    case 'wanmei': u.b.allout = T(8); u.cdH = 0; u.b.pierceArm = T(8); break;
    case 'zaku': u.b.blaze = T(8); u.b.thresh = T(8); u.cdD = 0; break;
  }
}
export function skillTick() {}
