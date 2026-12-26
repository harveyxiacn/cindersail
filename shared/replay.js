// 战斗记录：[tick, 类型, 单位, ...]。单机结算、联机锁步用的是同一种格式。
//   d 切换打法 [t,'d',id,drv]   o 战术指令 [t,'o',id,k,tgt,part,x,z,ly,a]   c 手操 [t,'c',id,mx,mz,ly,b,tgt,part]
import { createBattle, step, byId, addFrame, ev, dist, T } from './kernel.js';
import { ORDERS, makeOrder } from './orders.js';
import { own } from './math.js';

const num = (v, a, b, d = 0) => { v = +v; return Number.isFinite(v) ? (v < a ? a : v > b ? b : v) : d; };
const q2 = (v) => Math.round(v * 100) / 100;
export function cleanCmd(a) { return { mx: q2(num(a[0], -1, 1)), mz: q2(num(a[1], -1, 1)), ly: Math.round(num(a[2], -1, 2, -1)), b: num(a[3], 0, 63) | 0, tgt: num(a[4], 0, 1e7) | 0, part: Math.round(num(a[5], -1, 12, -1)) }; }
export function cleanOrder(a) { return own(ORDERS, a[0]) ? { k: a[0], tgt: num(a[1], 0, 1e7) | 0, part: Math.round(num(a[2], -1, 12, -1)), x: q2(num(a[3], -200, 200)), z: q2(num(a[4], -200, 200)), ly: Math.round(num(a[5], -1, 2, -1)), a: Math.round(num(a[6], 0, 100, 40)) } : null; }

// 返回 false 表示这条记录无效
export function applyEntry(B, cmds, e) {
  if (e[1] === 'j') { joinFrame(B, e[3], e[4]); return true; }
  const u = byId(B, e[2]); if (!u || u.kind !== 'frame' || u.team !== 0) return false;
  if (e[1] === 'd') { const d = e[3] | 0; if (d < 0 || d > 2) return false; if (u.drv !== d) { u.drv = d; if (d !== 1 || !B.init.coop) u.ord = null; u.q = []; if (d !== 0) delete cmds[u.id]; } return true; }
  if (e[1] === 'c') { cmds[u.id] = cleanCmd(e.slice(3)); return true; }
  if (e[1] === 'o') {
    const o = cleanOrder(e.slice(3)); if (!o) return false;
    if (B.init.coop) { u.q = u.q || []; if (u.q.length < 3) u.q.push(o); if (u.ord && u.v.auto) { u.ord = null; } } else { u.ord = makeOrder(B, u, o.k, o); }
    return true;
  }
  if (e[1] === 'x') { u.alive = false; u.gone = true; B.units = B.units.filter((v) => v !== u); return true; }
  return false;
}
// 联机中途加入：首领血量按人数补上
export function joinFrame(B, spec, slot) {
  const u = addFrame(B, spec, slot, 0); u.x = ((slot % 5) - 2) * 9; u.z = -B.R * 0.55; u.inv = T(2);
  if (spec.grow) for (const b of B.units) if (b.kind === 'boss' && b.alive) { const r = b.hp / b.mhp; b.mhp = Math.round(b.mhp * spec.grow); b.hp = Math.round(b.mhp * r); for (const p of b.parts) { p.max = Math.round(p.max * spec.grow); p.hp = Math.round(p.hp * spec.grow); } }
  ev(B, 'join', { id: u.id }); return u;
}
export function replay(init, log, maxTicks = 24000) {
  const B = createBattle(init), cmds = {}; let i = 0;
  while (B.status === 'run' && B.t < maxTicks) {
    while (i < log.length && log[i][0] <= B.t) { applyEntry(B, cmds, log[i]); i++; }
    // 定格打法下没有指令时，时间不会前进；记录里缺指令就视为中断
    if (!init.coop && i >= log.length && B.units.some(u => u.alive && u.team !== 0) && B.units.some((u) => u.kind === 'frame' && u.alive && u.drv === 1 && !u.ord && u.act !== 'over')) break;
    step(B, cmds);
  }
  return { win: B.status === 'win', status: B.status, why: B.why, t: B.t, kills: B.kills, broken: B.broken, downs: B.downs, dmg: B.dmg, taken: B.taken };
}
