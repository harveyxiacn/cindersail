// 战术指令：定格由玩家选，放映由战术卡选，执行方式完全一样。
import { dsin, dcos, datan2, wrap, TAU } from './math.js';
import { T, HZ, BTN, NONE, byId, dist, isFoe, layerOf, partLocked, kv, HEAT } from './kernel.js';
import { FRAMES } from './frames.js';
import { danger } from './attacks.js';

export const ORDERS = {
  press: { n: '压制', s: 4, need: 'foe', d: '保持射程，主炮持续打指定部位。接近过热会自动停火。' },
  heavy: { n: '重击', s: 4, need: 'foe', d: '重炮就绪就打一发，其余时间主炮补射。' },
  rush: { n: '突进', s: 4, need: 'foe', d: '冲到近身，打完一套近战。' },
  vent: { n: '展帆', s: 4, need: '', d: '散热到指定刻度。炽区展帆会放出一圈炽流。' },
  move: { n: '转移', s: 4, need: 'pos', d: '移动到指定位置和高度，边走边打。' },
  evade: { n: '规避', s: 2, need: '', d: '离开所有已知预兆的范围，来不及就冲刺。' },
  guard: { n: '掩护', s: 4, need: 'foe', d: '挡在最虚弱的友军前面，自身受伤 -40%。' },
  breakc: { n: '打断', s: 5, need: 'foe', d: '留着重炮，等橙色预兆出现时打断它。' },
  skill: { n: '机体技', s: 1, need: 'foe', d: '施放这台机体的专属技。' },
  away: { n: '拉开', s: 2.5, need: 'foe', d: '退到最远距离。' },
};
export const CONDS = {
  danger: { n: '即将中招', u: '%', def: 5, d: '0.9 秒内会受到超过生命 x% 的预兆伤害' },
  orange: { n: '出现橙色预兆', d: '有敌人在读可打断的招式' },
  heat: { n: '热量 ≥', u: '', def: 82 },
  cool: { n: '热量 <', u: '', def: 30 },
  hp: { n: '自身生命 <', u: '%', def: 40 },
  ally: { n: '有友军生命 <', u: '%', def: 35 },
  stag: { n: '目标失衡', d: '目标架势被打空，受伤 +25%' },
  near: { n: '14 米内敌人 ≥', u: '个', def: 3 },
  skill: { n: '机体技就绪' },
  heavy: { n: '重炮就绪', d: '且开火后不会过热' },
  always: { n: '其他情况' },
};
export const TSEL = { elite: '先打最强的', mob: '先清杂兵', near: '最近的', weak: '血最少的', focus: '跟随一号机' };
export const PSEL = { sail: '先拆散热部位', gun: '先拆武器', low: '最快能拆掉的', none: '不挑部位' };

const R = (c, v, o, a) => ({ c, v, o, a });
export const CARDS = {
  steady: { n: '稳健', d: '先活下来，再打伤害', t: 'elite', p: 'low', rules: [R('danger', 5, 'evade'), R('orange', 0, 'breakc'), R('heat', 82, 'vent', 40), R('skill', 0, 'skill'), R('heavy', 0, 'heavy'), R('stag', 0, 'rush'), R('always', 0, 'press')] },
  brave: { n: '强攻', d: '贴身，热量压到极限', t: 'elite', p: 'none', rules: [R('danger', 11, 'evade'), R('heat', 88, 'vent', 42), R('skill', 0, 'skill'), R('heavy', 0, 'heavy'), R('always', 0, 'rush')] },
  parts: { n: '拆件', d: '专打部位，多拿材料', t: 'elite', p: 'low', rules: [R('danger', 6, 'evade'), R('heat', 84, 'vent', 40), R('skill', 0, 'skill'), R('heavy', 0, 'heavy'), R('stag', 0, 'rush'), R('always', 0, 'press')] },
  escort: { n: '护航', d: '清杂兵，替队友挡伤害', t: 'mob', p: 'none', rules: [R('danger', 7, 'evade'), R('ally', 40, 'guard'), R('orange', 0, 'breakc'), R('heat', 80, 'vent', 35), R('skill', 0, 'skill'), R('near', 2, 'rush'), R('heavy', 0, 'heavy'), R('always', 0, 'press')] },
};
export const defaultCard = (frameId) => ({ strike: 'brave', gunner: 'steady', bulwark: 'escort', breaker: 'parts', beacon: 'steady' })[FRAMES[frameId].role];

const RANK = { mob: 0, elite: 2, ship: 2, mini: 3, sat: 3, boss: 4 };
export function pickTarget(B, u, mode) {
  if (mode === 'focus') { const lead = B.units.find((f) => f.kind === 'frame' && f.team === u.team && f.slot === 0 && f.alive); const t = lead && lead !== u && byId(B, lead.tgt); if (t && isFoe(u, t)) return t; mode = 'elite'; }
  // 杂兵堆起来时，僚机先去清场，一号机继续打主目标
  if (mode === 'elite' && u.slot > 0) { let n = 0; for (const v of B.units) if (v.kind === 'mob' && isFoe(u, v)) n++; if (n >= 3) mode = 'mob'; }
  let best = null, bs = 1e9;
  for (const v of B.units) {
    if (!isFoe(u, v)) continue;
    let s = dist(u, v) - v.r;
    if (mode === 'elite') s -= RANK[v.kind] * 60; else if (mode === 'mob') s += RANK[v.kind] * 60; else if (mode === 'weak') s = (v.hp / v.mhp) * 100 + s * 0.2;
    if (v.echo && u.slot > 0) s -= 400;          // 残响会被首领收回去回血，僚机优先清掉
    if (v.guarded) s += 400; if (v.twinLock) s += 200; if (v.inv > 0) s += 50;
    if (v.id === u.tgt) s -= 8;
    if (s < bs) { bs = s; best = v; }
  }
  return best;
}
const COOL = /sail|vent|engine|tape|net|ring|tank/, CORE = /core|lamp|heart|tower|bridge|plate/;
export function pickPart(t, mode) {
  if (!t || !t.parts.length || mode === 'none') return -1;
  let best = -1, bs = 1e9;
  t.parts.forEach((p, i) => { if (p.dead || partLocked(t, i)) return; let s = p.hp / t.mhp; if (mode === 'sail' && COOL.test(p.id)) s -= 10; if (mode === 'gun' && !COOL.test(p.id) && !CORE.test(p.id)) s -= 10; if (p.loose > 0) s -= 0.05; if (s < bs) { bs = s; best = i; } });
  return best;
}
export const orangeFoe = (B, u) => { for (const h of B.haz) if (h.c === 1 && h.w > 3 && h.dl <= 0 && h.team !== u.team) { const s = byId(B, h.src); if (s && s.alive && !s.hide) return s; } return null; };

export function makeOrder(B, u, k, o = {}) {
  const t = o.tgt ? byId(B, o.tgt) : pickTarget(B, u, o.sel || 'elite');
  return { k, t: 0, d: T(ORDERS[k].s), tgt: t ? t.id : 0, part: o.part ?? pickPart(t, o.psel || 'low'), x: o.x ?? u.x, z: o.z ?? u.z, ly: o.ly ?? -1, a: o.a ?? (k === 'vent' ? 40 : 88), sx: 0, sz: 0, sl: -1, st: 0 };
}

function test(B, u, r, card) {
  switch (r.c) {
    case 'danger': return danger(B, u, u.x, u.z, layerOf(u), T(0.9)) * B.refHp > (r.v / 100) * u.mhp;
    case 'orange': return u.cdH <= T(0.6) && !!orangeFoe(B, u);
    case 'heat': return u.heat >= r.v && !u.b.noheat;
    case 'cool': return u.heat < r.v;
    case 'hp': return u.hp < (u.mhp * r.v) / 100;
    case 'ally': return B.units.some((f) => f !== u && f.kind === 'frame' && f.team === u.team && f.alive && f.hp < (f.mhp * r.v) / 100);
    case 'stag': { const t = pickTarget(B, u, card.t); return !!t && t.stag > T(0.5); }
    case 'near': { let n = 0; for (const v of B.units) if (isFoe(u, v) && dist(u, v) < 14 + v.r) n++; return n >= r.v; }
    case 'skill': return u.cdS <= 0 && B.units.some((v) => isFoe(u, v) && dist(u, v) < 70 + v.r);
    case 'heavy': return u.cdH <= 0 && (u.heat + 27 < HEAT.max || !!u.b.noheat);
    default: return true;
  }
}
// 放映：战术卡从上到下第一条成立的生效。即将中招、橙色预兆会打断当前指令。
export function decide(B, u) {
  if (u.act === 'over' || !u.alive) return;
  if (u.drv === 1 && !u.ord && u.q && u.q.length) { const q = u.q.shift(); u.ord = makeOrder(B, u, q.k, q); u.v.auto = 0; return; }
  const card = u.card || CARDS.steady;
  if (u.ord) {
    if ((B.t + u.id) % 5 || u.drv === 1) return;
    if (u.ord.k === 'evade' || (u.act === 'heavy' && u.at < u.v.hw)) return;
    for (let i = 0; i < card.rules.length; i++) {
      const r = card.rules[i];
      if (r.c !== 'danger' && r.c !== 'orange') { if (r.c === 'heat' && u.ord.k !== 'vent' && test(B, u, r, card)) { set(i, r); return; } continue; }
      if (u.ord.k === r.o) continue;
      if (test(B, u, r, card)) { set(i, r); return; }
    }
    return;
  }
  for (let i = 0; i < card.rules.length; i++) if (test(B, u, card.rules[i], card)) { set(i, card.rules[i]); return; }
  set(-1, { o: 'press' });
  function set(i, r) {
    let sel = {}; const o = r.c === 'orange' ? orangeFoe(B, u) : null;
    if (o) sel = { tgt: o.id, part: pickPart(o, card.p) };
    u.ord = makeOrder(B, u, r.o, { sel: card.t, psel: card.p, a: r.a, ...sel }); u.v.rule = i; u.v.auto = 1;
    if (u.ord.k === 'press' || u.ord.k === 'heavy' || u.ord.k === 'rush') u.ord.d = T(1.6);
  }
}

export function safeSpot(B, u, hor) {
  const l0 = layerOf(u); let best = { x: u.x, z: u.z, l: l0 }, bs = danger(B, u, u.x, u.z, l0, hor) * 100;
  if (bs <= 0) return { ...best, s: 0 };
  const t = byId(B, u.tgt);
  const flare = B.haz.find((h) => h.s === 'flare' && h.dl <= 0 && h.team !== u.team);
  if (flare) for (const p of B.props) {            // 耀斑：去最近的掩体背光面
    const dx = p.x - flare.x, dz = p.z - flare.z, d = Math.sqrt(dx * dx + dz * dz) + 1e-6, k = (d + p.r + 4) / d, x = flare.x + dx * k, z = flare.z + dz * k;
    if (x * x + z * z > (B.R - 3) * (B.R - 3)) continue;
    const s = danger(B, u, x, z, 0, hor) * 100 + dist(u, { x, z }) * 0.1; if (s < bs) { bs = s; best = { x, z, l: 0 }; }
  }
  for (let l = 0; l < 3; l++) for (let i = 0; i < 25; i++) {
    const d = i === 0 ? 0 : i <= 8 ? 7 : i <= 16 ? 14 : 22, a = (i * TAU) / 8 + (i > 8 ? 0.39 : 0);
    let x = u.x + dsin(a) * d, z = u.z + dcos(a) * d;
    if (x * x + z * z > (B.R - 4) * (B.R - 4)) continue;
    const s = danger(B, u, x, z, l, hor) * 100 + d * 0.05 + (l > l0 ? l - l0 : l0 - l) * 0.5 + (t ? Math.abs(dist({ x, z }, t) - t.r - u.keep) * 0.012 : 0);
    if (s < bs) { bs = s; best = { x, z, l }; }
  }
  return { ...best, s: bs };
}

const go = (c, u, x, z) => { const dx = x - u.x, dz = z - u.z, d = Math.sqrt(dx * dx + dz * dz); if (d > 1) { const m = d > 5 ? 1 : d / 5; c.mx = (dx / d) * m; c.mz = (dz / d) * m; } return d; };
function hold(B, c, u, t, keep) {
  const d = dist(u, t) - t.r, y = datan2(t.x - u.x, t.z - u.z), s = d > keep + 5 ? 1 : d < keep - 6 ? -1 : 0, side = (((B.t >> 7) + u.slot) & 1 ? 1 : -1) * 0.7;
  c.mx = dsin(y) * s + dcos(y) * side; c.mz = dcos(y) * s - dsin(y) * side;
  const m = Math.sqrt(c.mx * c.mx + c.mz * c.mz); if (m > 1) { c.mx /= m; c.mz /= m; }
  return d;
}

// 持续旋转的光束（司辰的指针）：放映会找一个扫不到的高度层待着
function clearLayer(B, u) {
  let mask = 0; for (const h of B.haz) if (h.s === 'dial' && h.dl <= 0 && h.team !== u.team && h.w < T(0.9)) mask |= h.lay;
  return mask ? (mask & 4 ? (mask & 1 ? 1 : 0) : 2) : -1;
}
export function execOrder(B, u) {
  const o = u.ord; if (!o) return NONE;
  const c = { mx: 0, mz: 0, ly: -1, b: 0, tgt: o.tgt, part: o.part };
  let t = byId(B, o.tgt);
  if (ORDERS[o.k].need === 'foe' && (!t || !isFoe(u, t))) { t = pickTarget(B, u, 'near'); if (!t) { u.ord = null; return NONE; } o.tgt = t.id; o.part = pickPart(t, 'low'); c.tgt = o.tgt; c.part = o.part; }
  if (t && o.part >= 0 && (!t.parts[o.part] || t.parts[o.part].dead)) { o.part = pickPart(t, 'low'); c.part = o.part; }
  const fire = (lim) => { if (u.heat + 6 < lim || u.b.noheat) c.b |= BTN.light; };
  const flyTo = () => { if (t && t.kind !== 'boss' && t.kind !== 'sat' && t.kind !== 'ship') { const l = layerOf(t); if (l !== layerOf(u) && o.t % 20 === 0) c.ly = l; } };
  o.t++;
  let done = o.t >= o.d;
  switch (o.k) {
    case 'press': hold(B, c, u, t, u.keep); flyTo(); fire(o.a); break;
    case 'heavy': hold(B, c, u, t, Math.min(u.keep, 30)); flyTo(); if (u.cdH <= 0 && !o.st) { c.b |= BTN.heavy; if (u.act === 'heavy') o.st = 1; } else if (o.st) fire(o.a); if (o.st && u.act === '' && o.t > T(1.4)) done = done || u.drv !== 1; break;
    case 'rush': { const d = dist(u, t) - t.r; const y = datan2(t.x - u.x, t.z - u.z); if (d > 6) { c.mx = dsin(y); c.mz = dcos(y); } flyTo(); if (d > 24 && u.cdD <= 0) c.b |= BTN.dash; if (d < 24 && u.heat + 9 < 96) c.b |= BTN.melee; else if (d >= 24) fire(o.a); break; }
    case 'vent': if (t) { const y = datan2(u.x - t.x, u.z - t.z); c.mx = dsin(y) * 0.5; c.mz = dcos(y) * 0.5; } if (u.act === 'vent') o.st = 1; if (u.heat > o.a && !(o.st && u.act === '')) c.b |= BTN.vent; else if (o.st || u.heat <= o.a) done = done || u.act !== 'vent'; break;
    case 'move': { const d = go(c, u, o.x, o.z); if (o.ly >= 0) c.ly = o.ly; if (d < 1.5 && o.t > 6) done = true; if (t && isFoe(u, t)) fire(o.a); break; }
    case 'evade': {
      if (o.t % 5 === 1) { const s = safeSpot(B, u, T(1.3)); o.sx = s.x; o.sz = s.z; o.sl = s.l; o.st = s.s > 0 || danger(B, u, u.x, u.z, layerOf(u), T(1.3)) > 0 ? 0 : o.st + 1; }
      const d = go(c, u, o.sx, o.sz); c.ly = o.sl;
      if (u.cdD <= 0) {
        const l = layerOf(u);
        if (d > 5 && danger(B, u, u.x, u.z, l, T(0.45), false) > 0) c.b |= BTN.dash;
        else if (danger(B, u, u.x, u.z, l, 5, true) > 0) { c.b |= BTN.dash; if (!c.mx && !c.mz) c.mx = 1; }   // 会扫过来的：贴脸时冲刺穿过去
      }
      if (t && isFoe(u, t)) fire(80); if (o.st >= 2) done = true; break;
    }
    case 'guard': { let a = null; for (const f of B.units) if (f !== u && f.team === u.team && (f.kind === 'frame' || f.kind === 'ward') && f.alive && (!a || f.hp / f.mhp < a.hp / a.mhp)) a = f; if (a) { const y = datan2(t.x - a.x, t.z - a.z); go(c, u, a.x + dsin(y) * (a.r + 6), a.z + dcos(y) * (a.r + 6)); c.ly = layerOf(a); } u.b.brace = 2; u.b.taunt = 2; fire(o.a); break; }
    case 'breakc': { const f = orangeFoe(B, u); if (f) { c.tgt = f.id; c.part = f.id === o.tgt ? o.part : -1; const d = hold(B, c, u, f, Math.min(u.keep, 24)); if (u.cdH <= 0 && d < FRAMES[u.f].heavy.rng) c.b |= BTN.heavy; o.st = 1; } else { hold(B, c, u, t, u.keep); fire(62); if (o.st && u.act !== 'heavy') done = true; if (u.drv === 2) done = true; } break; }
    case 'skill': hold(B, c, u, t, Math.min(u.keep, 26)); if (u.cdS <= 0 && !o.st) c.b |= BTN.skill; if (u.act === 'skill') o.st = 1; if (o.st && u.act !== 'skill') done = true; break;
    case 'away': { const y = datan2(u.x - t.x, u.z - t.z); c.mx = dsin(y); c.mz = dcos(y); if (u.cdD <= 0 && dist(u, t) < 20) c.b |= BTN.dash; fire(o.a); break; }
  }
  if (u.drv === 2 && o.k !== 'evade') { const l = clearLayer(B, u); if (l >= 0) { c.ly = l; c.b &= ~BTN.melee; if (FRAMES[u.f].heavy.form === 'slam' || FRAMES[u.f].heavy.form === 'pierce') c.b &= ~BTN.heavy; if (o.k === 'rush') fire(o.a); } }
  if (done && u.act !== 'heavy') u.ord = null;
  return c;
}
