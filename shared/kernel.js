// 战斗内核：纯数据 + 固定步长，不碰 DOM、时间、Math.random。
// 三种打法只是“谁来给出指令”不同：手操给按键，定格给战术指令，放映由战术卡给指令。
import { dsin, dcos, datan2, clamp, wrap, turnTo, rnd, rndRange, PI, TAU } from './math.js';
import { FRAMES, ROLES, TYPE_MUL } from './frames.js';
import { MOBS, ELITES, SHIPS, MINIS, SATS, TIERS, ALLIES } from './enemies.js';
import { BOSSES } from './bosses.js';
import { startAttack, updateHaz, cancelOrange } from './attacks.js';
import { useSkill, skillTick } from './skills.js';
import { execOrder, decide } from './orders.js';

export const HZ = 30;
export const DT = 1 / HZ;
export const T = (s) => Math.round(s * HZ);
export const LAYER_Y = [0, 15, 30];
export const HEAT = { cold: 30, blaze: 70, max: 100, passive: 4, vent: 52, lock: 3.5, reset: 45 };
export const BTN = { light: 1, heavy: 2, melee: 4, dash: 8, vent: 16, skill: 32 };
export const NONE = Object.freeze({ mx: 0, mz: 0, ly: -1, b: 0, tgt: 0, part: -1 });

export const kv = (u, k) => u.k[k] || 0;
export const layerOf = (u) => (u.y < 7.5 ? 0 : u.y < 22.5 ? 1 : 2);
export const byId = (B, id) => { if (!id) return null; for (const u of B.units) if (u.id === id) return u; return null; };
export const dist = (a, b) => { const x = a.x - b.x, z = a.z - b.z; return Math.sqrt(x * x + z * z); };
export const ev = (B, k, o) => { o.k = k; B.ev.push(o); };
export const isFoe = (a, b) => a.team !== b.team && b.alive && !b.hide;
export const defOf = (key) => MOBS[key] || ELITES[key] || SHIPS[key] || MINIS[key] || SATS[key] || BOSSES[key] || ALLIES[key];
export const kindOf = (key) => (MOBS[key] ? 'mob' : ELITES[key] ? 'elite' : SHIPS[key] || ALLIES[key] ? 'ship' : MINIS[key] ? 'mini' : SATS[key] ? 'sat' : 'boss');
const POISE = { mob: 24, elite: 100, mini: 170, boss: 260, ship: 200, sat: 9999 };

export function partPos(u, i) {
  const p = u.parts[i];
  if (!p) return { x: u.x, y: u.y + u.h * 0.5, z: u.z };
  const s = dsin(u.yaw), c = dcos(u.yaw);
  return { x: u.x + p.ox * c + p.oz * s, y: u.y + p.oy, z: u.z - p.ox * s + p.oz * c };
}
export const partLocked = (u, i) => {
  const p = u.parts[i]; if (!p) return false;
  const need = u.lock && u.lock[p.id]; if (!need) return false;
  let n = 0; for (const q of u.parts) if (q.dead) n++;
  return n < need;
};

function baseUnit(B, o) {
  return { id: B.nid++, team: 1, kind: 'mob', def: '', f: '', x: 0, z: 0, y: 0, layer: 0, yaw: 0, vx: 0, vz: 0, r: 2, h: 8, spd: 10,
    hp: 1, mhp: 1, sh: 0, shT: 0, atk: 0, dm: 1, dt: 1, alive: true, hide: false, heat: 0, act: '', at: 0, ad: 0,
    tgt: 0, part: -1, cdH: 0, cdD: 0, cdS: 0, inv: 0, parts: [], arm: 'bare', poise: 0, pmax: 24, stag: 0, stun: 0, slow: 0,
    b: {}, v: {}, k: {}, busy: 0, cds: [], ord: null, drv: 3, ...o };
}

export function addFrame(B, s, i, team = 0) {
  const F = FRAMES[s.f], R = ROLES[F.role];
  const n = B.init.squad.length || 1;
  const u = baseUnit(B, { team, kind: 'frame', f: s.f, p: s.p, slot: i, owner: s.owner ?? 0, name: s.name || '', r: 2.2, h: 12, spd: 17 * R.spd * (1 + (s.k?.spdP || 0)),
    hp: Math.round(s.hp * R.hp), mhp: Math.round(s.hp * R.hp), atk: s.atk * R.atk, dt: 1 - clamp(s.def || 0, 0, 0.6), k: s.k || {}, card: s.card, drv: s.drv ?? 2,
    x: (i - (n - 1) / 2) * 9, z: -B.R * 0.45, heat: 25, pmax: 9999, rpart: R.part, keep: R.keep });
  u.v = { store: 0, combo: 0, comboT: 0, lightN: 0, lock: 0, lockT: 0, recount: 0, objection: 0, oldroad: 0, cyc: 0, taken: 0, ventFrom: 0, hvN: 0, back: 0 };
  B.units.push(u);
  return u;
}

export function addEnemy(B, key, x, z, team = 1, o = {}) {
  const D = defOf(key), kind = kindOf(key), tier = TIERS[kind];
  const mhp = Math.round(B.mobHp * tier.hp * (D.hp || 1) * (D.hpMul || 1) * (D.half ? 0.5 : 1) * (BOSSES[key]?.twin ? 0.5 : 1) * (kind === 'mob' ? 1 : B.scale * (B.st.mul || 1)) * (o.hpMul || 1));
  const u = baseUnit(B, { team, kind, def: key, x, z, r: D.r, h: D.h, spd: D.spd, hp: mhp, mhp, layer: D.layer || 0, y: LAYER_Y[D.layer || 0], arm: D.arm,
    yaw: PI, pmax: POISE[kind], ai: D.ai, keep: D.keep || 20, lock: D.lock || null, dm: B.foeDmg, front: D.front || 0 });
  if (D.parts) u.parts = D.parts.map(([id, n, f, ox, oy, oz]) => ({ id, n, hp: Math.round(mhp * f), max: Math.round(mhp * f), dead: false, ox, oy, oz }));
  if (D.atk) u.cds = D.atk.map((a, i) => T(a.cd * (0.35 + 0.5 * rnd(B)) + (i ? 1.2 : 0)));
  if (kind === 'boss') u.bs = { ph: 0, i: 0, wait: T(2.4), entered: -1 };
  if (kind === 'sat') u.chg = { t: T(D.charge), max: T(D.charge), n: 0 };
  if (o.echo) { u.echo = o.echo; }
  B.units.push(u);
  ev(B, 'spawn', { id: u.id });
  return u;
}

export function createBattle(init) {
  const st = init.stage;
  const B = { v: 1, t: 0, rs: init.seed | 0, nid: 1, init, st, R: st.R, status: 'run', units: [], shots: [], haz: [], zones: [], props: [], wrecks: [],
    wave: -1, wt: T(1.2), ev: [], broken: [], kills: {}, downs: 0, dmg: {}, taken: {}, wit: 0, dark: 0, armT: 0, flipT: 0,
    refHp: init.refHp, mobHp: init.mobHp, foeDmg: init.foeDmg ?? 1, scale: init.scale ?? 1, limit: T(init.limit ?? 720), why: '' };
  buildArena(B);
  init.squad.forEach((s, i) => addFrame(B, s, i));
  if (st.ward) {
    const w = baseUnit(B, { team: 0, kind: 'ward', def: 'ward', name: st.ward, r: 5, h: 8, spd: 0, x: 0, z: -B.R * 0.12, hp: Math.round(B.refHp * 3.4), k: {}, arm: 'plate', pmax: 9999 });
    w.mhp = w.hp; B.units.push(w); B.ward = w.id;
  }
  if (st.kind === 'fleet') for (let i = 0; i < 3; i++) {
    const a = addEnemy(B, 'youjun', (i - 1) * 34, -B.R * (i === 1 ? 0.72 : 0.6), 0);
    a.hp = a.mhp = Math.round(B.refHp * 4.5); a.yaw = 0; a.dm = 1;
  }
  return B;
}

function buildArena(B) {
  const n = { ice: 9, dust: 5, reef: 9, field: 7, scrap: 11, ridge: 7, under: 8, star: 8 }[B.st.style] || 7;
  const big = B.st.kind === 'boss' || B.st.kind === 'sat';
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + rndRange(B, -0.25, 0.25), d = B.R * rndRange(B, big ? 0.42 : 0.28, 0.72);
    const x = dsin(a) * d, z = dcos(a) * d;
    if (z < -B.R * 0.3 && x > -16 && x < 16) continue;
    if (B.st.kind === 'fleet' && z > 0) continue;
    B.props.push({ id: i + 1, x, z, r: rndRange(B, 3.2, 6), h: rndRange(B, 9, 22), yaw: rndRange(B, 0, TAU), v: Math.floor(rnd(B) * 3), t: -1 });
  }
}

// —— 伤害 ————————————————————————————————————————————————
export function bandMul(u) {
  if (u.kind !== 'frame') return 1;
  const inv = FRAMES[u.f].invert;
  if (u.heat >= HEAT.blaze) return (inv ? 0.9 : 1.3) + kv(u, 'blazeP');
  if (u.heat < HEAT.cold) return inv ? 1.3 : 0.9;
  return 1;
}
export function power(B, u, kind, pow) {
  let m = 1 + kv(u, 'dmgP') + kv(u, kind + 'P');
  if (u.b.glow) m += 0.12;
  if (u.b.lamp) m += 0.1;
  if (u.b.swap) m += kv(u, 'swap');
  if (kv(u, 'lowDmg')) m += kv(u, 'lowDmg') * (1 - u.hp / u.mhp);
  if (kv(u, 'stand')) { let d = 0; for (const f of B.units) if (f.kind === 'frame' && f.team === u.team && !f.alive) d++; m += kv(u, 'stand') * d; }
  if (B.st.rule === 'trace' && u.heat < 35) m += 0.12;
  if (B.st.rule === 'flip') m += layerOf(u) === 2 ? 0.15 : layerOf(u) === 0 ? -0.15 : 0;
  m += B.wit * 0.06;
  if (u.b.allout) m += 0.18;
  let a = u.atk * pow * bandMul(u) * m;
  if (u.b.stealth && !u.v.sneak) { a *= 1.6; u.v.sneak = 1; }
  return a;
}

export function addHeat(B, u, h, scorch = false) {
  if (u.kind !== 'frame' || !u.alive || u.act === 'over') return;
  if (h > 0) {
    if (u.b.noheat && !scorch) return;
    if (u.b.blaze && !scorch) h *= 0.5;
    if (u.b.noheat) h *= 0.5;
    h *= 1 + kv(u, 'heatGen');
    if (!u.b.share) for (const f of B.units) if (f.b.share && f.alive && f.team === u.team && f !== u && dist(f, u) < 30 && f.act !== 'over') { f.heat = Math.min(f.heat + h * 0.5, 96); h *= 0.5; break; }
  }
  const was = u.heat;
  u.heat = Math.max(0, u.heat + h);
  if (scorch && kv(u, 'capScorch') && u.heat > 90) u.heat = Math.max(was, Math.min(u.heat, 90));
  if (was < HEAT.blaze && u.heat >= HEAT.blaze && kv(u, 'firstBlaze') && !u.b.fbcd) { u.b.noheat = Math.max(u.b.noheat || 0, T(2)); u.b.fbcd = T(9); }
  if (u.heat >= HEAT.max) {
    u.heat = HEAT.max; u.act = 'over'; u.at = 0; u.ad = T(HEAT.lock * (1 - kv(u, 'lockP')));
    ev(B, 'over', { id: u.id });
  }
}

export function heal(B, u, amt) {
  if (!u.alive) return;
  const v = Math.min(amt, u.mhp - u.hp); if (v <= 0) return;
  u.hp += v; ev(B, 'heal', { id: u.id, v: Math.round(v) });
}

// 敌方招式对目标的伤害：frac 是基准生命的比例
export function foeHit(B, src, t, frac, o = {}) {
  if (!t.alive || t.hide) return 0;
  if (t.inv > 0) { ev(B, 'evade', { id: t.id }); return 0; }
  let d = frac * B.refHp * (src ? src.dm : B.foeDmg);
  if (t.kind === 'frame') {
    if (o.haz) d *= 1 - kv(t, 'hazDef');
    if (t.act === 'over') d *= 1.3;
    if (t.act === 'vent') d *= 1.15 + kv(t, 'ventRisk');
    if (t.b.share) d *= 0.75;
    if (t.b.brace) d *= 0.6;
    if (kv(t, 'highDef') && layerOf(t) === 2) d *= 1 - kv(t, 'highDef');
    if (kv(t, 'stand')) { let n = 0; for (const f of B.units) if (f.kind === 'frame' && f.team === t.team && !f.alive) n++; d *= 1 - kv(t, 'stand') * n; }
    if (B.st.rule === 'flip') d *= layerOf(t) === 2 ? 1.15 : layerOf(t) === 0 ? 0.85 : 1;
    if (kv(t, 'oldroad') && t.v.oldroad <= 0) { t.v.oldroad = T(kv(t, 'oldroad')); ev(B, 'evade', { id: t.id }); return 0; }
    if (o.heat) addHeat(B, t, o.heat, true);
    if (o.slow) t.slow = Math.max(t.slow, T(o.slow));
    t.v.taken += d;
  }
  return lose(B, src, t, d, o);
}
export function lose(B, src, t, d, o = {}) {
  d = Math.max(1, Math.round(d * t.dt));
  if (t.sh > 0) { const s = Math.min(t.sh, d); t.sh -= s; d -= s; if (d <= 0) { ev(B, 'shield', { id: t.id }); return 0; } }
  if (d >= t.hp && t.kind === 'frame' && kv(t, 'objection') && !t.v.objection) { t.v.objection = 1; t.hp = 1; t.inv = T(1.5); ev(B, 'say', { id: t.id, s: '异议！' }); return 0; }
  t.hp -= d;
  if (src) { const key = src.kind === 'frame' ? src.slot : -1; if (t.team !== 0 && key >= 0) B.dmg[key] = (B.dmg[key] || 0) + d; }
  if (t.kind === 'frame') B.taken[t.slot] = (B.taken[t.slot] || 0) + d;
  ev(B, 'hurt', { id: t.id, v: d, w: o.w || 0, src: src ? src.id : 0, x: o.x, y: o.y, z: o.z });
  if (t.hp <= 0) die(B, t, src);
  return d;
}

// 我方招式命中。o: kind type part brk poise back x y z
export function hit(B, u, t, amount, o = {}) {
  if (!t.alive || t.hide || t.inv > 0) return 0;
  let m = 1, weak = 0;
  const type = o.type || 'iron';
  m *= u.b.pierceArm ? Math.max(1, TYPE_MUL[type][t.arm]) : TYPE_MUL[type][t.arm];
  if (t.kind !== 'frame') {
    if (t.stag > 0) { m *= 1.25; weak = 1; }
    if (t.b.mark) m *= 1.15;
    if (t.b.scale) m *= 1 + t.v.scale;
    if (t.b.guard) m *= 0.4;
    if (t.sailDown) m *= 1.12;
    for (const zn of B.zones) if (zn.k === 'beacon' && zn.team === u.team && dist(zn, t) < zn.r + t.r) { m *= 1.15; break; }
    if (t.guarded) m *= 0.4;
    if (t.twinLock) m *= 0.2;
    const a = datan2(u.x - t.x, u.z - t.z), facing = Math.abs(wrap(a - t.yaw));
    if (t.front && facing < 1.05 && !(t.parts[0] && t.parts[0].dead)) m *= t.front;
    if (u.v.back > 0 && o.kind === 'melee') { m *= 1.5; u.v.back--; weak = 1; }
    else if (facing > 2.2 && t.kind !== 'sat' && t.kind !== 'ship') m *= 1.15;
  }
  const dd = dist(u, t);
  if (kv(u, 'farDmg') && dd > 35) m *= 1 + kv(u, 'farDmg');
  if (kv(u, 'recount')) { if (u.v.rcT === t.id) u.v.recount = Math.min(u.v.recount + 1, 10); else { u.v.rcT = t.id; u.v.recount = 0; } m *= 1 + kv(u, 'recount') * u.v.recount; }
  if (kv(u, 'slowHit')) t.slow = Math.max(t.slow, T(1.2));
  if (B.st.rule === 'salvo' && o.kind === 'heavy') {
    if (t.v.salvo && t.v.salvo !== u.id && B.t - t.v.salvoT < T(1.5)) { m *= 1.35; weak = 1; ev(B, 'salvo', { id: t.id }); t.v.salvo = 0; }
    else { t.v.salvo = u.id; t.v.salvoT = B.t; }
  }
  let pi = o.part ?? -1;
  if (pi >= 0 && (!t.parts[pi] || t.parts[pi].dead)) pi = -1;
  if (pi >= 0 && partLocked(t, pi)) { ev(B, 'ping', { id: t.id, p: pi }); pi = -1; m *= 0.5; }
  const d = amount * m;
  const w = weak ? 2 : pi >= 0 ? 1 : 0;
  const pos = pi >= 0 ? partPos(t, pi) : { x: o.x ?? t.x, y: o.y ?? t.y + t.h * 0.5, z: o.z ?? t.z };
  if (pi >= 0) partDamage(B, u, t, pi, d * (o.brk || 1));
  if (u.b.sort && t.parts.length && pi >= 0) for (let i = 0; i < t.parts.length; i++) if (i !== pi && !t.parts[i].dead && !partLocked(t, i)) partDamage(B, u, t, i, d * 0.45);
  if (t.pmax < 9000) {
    t.poise += (o.poise || 2) * (1 + kv(u, 'poiseP'));
    if (o.kind === 'heavy' && cancelOrange(B, t)) { t.poise += 45; ev(B, 'break', { id: t.id, s: '打断' }); }
    if (t.poise >= t.pmax && t.stag <= 0) stagger(B, t);
  }
  return lose(B, u, t, d, { w, ...pos });
}
export function stagger(B, t) {
  t.poise = 0; t.stag = t.kind === 'mob' ? T(0.8) : T(4); t.busy = 0; cancelOrange(B, t, true);
  if (t.kind !== 'mob') ev(B, 'stag', { id: t.id });
}
function partDamage(B, u, t, i, d) {
  const p = t.parts[i]; let m = u.rpart || 1;
  m += kv(u, 'partP'); if (kv(u, 'lowPart') && u.hp < u.mhp * 0.5) m += kv(u, 'lowPart');
  if (p.loose > 0) m *= 1.35;
  if (u.b.thresh) p.loose = T(5);
  p.hp -= d * m * 0.62;
  if (p.hp <= 0) breakPart(B, u, t, i);
}
export function breakPart(B, u, t, i) {
  const p = t.parts[i]; p.hp = 0; p.dead = true;
  B.broken.push([t.def, p.id]);
  t.poise += 40;
  if (/sail|vent|engine|tape|net|ring/.test(p.id)) t.sailDown = true; else t.dm *= 0.92;
  if (p.id === 'engine') t.spd *= 0.4;
  if (p.id === 'hangar') t.noSummon = true;
  if (t.chg && p.id !== 'core') { t.chg.t = Math.min(t.chg.t + T(8), t.chg.max); t.chg.n++; }
  ev(B, 'part', { id: t.id, p: i, n: p.n, ...partPos(t, i) });
  for (const f of B.units) if (f.kind === 'frame' && f.team === (u ? u.team : 0) && f.alive) {
    heal(B, f, f.mhp * 0.07);
    if (f.b.obit && f.v.obit === t.id) { f.cdH = 0; f.heat = Math.max(0, f.heat - 30); }
    if (kv(f, 'breakCool')) f.b.noheat = Math.max(f.b.noheat || 0, T(kv(f, 'breakCool')));
  }
}
export function die(B, t, src) {
  if (!t.alive) return;
  t.alive = false; t.hp = 0; t.act = ''; t.ord = null;
  B.haz = B.haz.filter((h) => h.src !== t.id || (h.w <= 0 && h.s !== 'emit' && h.s !== 'sweep' && h.s !== 'dial'));
  ev(B, 'die', { id: t.id, x: t.x, y: t.y, z: t.z, r: t.r, kind: t.kind });
  if (t.kind === 'frame') { if (t.team === 0) B.downs++; t.v.downT = B.t; return; }
  if (t.team === 0) return;
  B.kills[t.def] = (B.kills[t.def] || 0) + 1;
  const D = defOf(t.def);
  if (D && D.boom) startAttack(B, t, { k: 'circle', at: 'self', wind: 0.55, c: 0, lay: 7, ff: 1, ...D.boom }, true);
  for (const f of B.units) if (f.kind === 'frame' && f.team === 0 && f.alive) heal(B, f, f.mhp * (t.kind === 'mob' ? 0.012 : 0.07));
  if (B.st.rule === 'wreck') B.wrecks.push({ x: t.x, z: t.z, t: T(25), big: t.kind !== 'mob' });
  if (src && src.kind === 'frame' && src.b.obit) { src.cdH = 0; src.heat = Math.max(0, src.heat - 30); }
  if (D && D.twin !== undefined || (D && D.half)) for (const o of B.units) if (o.alive && o !== t && o.kind === 'boss') { o.twinLock = false; }
}

// —— 弹体 ————————————————————————————————————————————————
export function shoot(B, u, t, o) {
  const a = o.from || { x: u.x + dsin(u.yaw) * 2.5, y: u.y + u.h * 0.55, z: u.z + dcos(u.yaw) * 2.5 };
  const p = o.to || (t ? partPos(t, o.part ?? -1) : { x: a.x + dsin(u.yaw) * 40, y: a.y, z: a.z + dcos(u.yaw) * 40 });
  let dx = p.x - a.x, dy = p.y - a.y, dz = p.z - a.z;
  const h = Math.sqrt(dx * dx + dz * dz) + 1e-6;
  const yaw = datan2(dx, dz) + (o.off || 0), sp = (o.spd || 70) * DT, vy = (dy / h);
  const n = Math.sqrt(1 + vy * vy);
  B.shots.push({ id: B.nid++, team: u.team, src: u.id, x: a.x, y: a.y, z: a.z, vx: (dsin(yaw) * sp) / n, vy: (vy * sp) / n, vz: (dcos(yaw) * sp) / n,
    life: Math.round(((o.rng || 60) / (o.spd || 70)) * HZ * 1.25), t: 0, sp, dmg: o.dmg || 0, frac: o.frac || 0, kind: o.kind || 'light', type: o.type || 'iron', tgt: t ? t.id : 0, part: o.part ?? -1,
    home: o.home || 0, r: o.r || 0.7, pierce: o.pierce || 0, splash: o.splash || 0, heat: o.heat || 0, brk: o.brk || 1, poise: o.poise || 2, big: o.big || 0, hits: [] });
}
function updateShots(B) {
  const keep = [];
  for (const s of B.shots) {
    s.t++;
    const t = s.tgt ? byId(B, s.tgt) : null;
    if (t && t.alive && !t.hide && s.home) {
      const p = partPos(t, s.part), dx = p.x - s.x, dy = p.y - s.y, dz = p.z - s.z, d = Math.sqrt(dx * dx + dy * dy + dz * dz) + 1e-6, k = s.home;
      s.vx += ((dx / d) * s.sp - s.vx) * k; s.vy += ((dy / d) * s.sp - s.vy) * k; s.vz += ((dz / d) * s.sp - s.vz) * k;
      const v = Math.sqrt(s.vx * s.vx + s.vy * s.vy + s.vz * s.vz) + 1e-6; s.vx *= s.sp / v; s.vy *= s.sp / v; s.vz *= s.sp / v;
    }
    s.x += s.vx; s.y += s.vy; s.z += s.vz;
    let dead = s.t > s.life || s.y < -1;
    for (const p of B.props) { const dx = p.x - s.x, dz = p.z - s.z; if (s.y < p.h && dx * dx + dz * dz < p.r * p.r && !(p.team === s.team && p.t >= 0)) { dead = true; ev(B, 'spark', { x: s.x, y: s.y, z: s.z }); if (p.hp) { p.hp--; } break; } }
    if (!dead) for (const u of B.units) {
      if (u.team === s.team || !u.alive || u.hide || s.hits.includes(u.id)) continue;
      const dx = u.x - s.x, dz = u.z - s.z, rr = u.r + s.r;
      let on = dx * dx + dz * dz < rr * rr && s.y > u.y - 2 && s.y < u.y + u.h + 2;
      if (!on && u.id === s.tgt && s.part >= 0) { const p = partPos(u, s.part), ex = p.x - s.x, ey = p.y - s.y, ez = p.z - s.z; on = ex * ex + ey * ey + ez * ez < 9; }
      if (!on) continue;
      s.hits.push(u.id);
      impact(B, s, u);
      if (s.pierce > 0) { s.pierce--; continue; }
      dead = true; break;
    }
    if (!dead) keep.push(s);
  }
  B.shots = keep;
}
function impact(B, s, u) {
  const src = byId(B, s.src);
  if (s.frac) foeHit(B, src, u, s.frac, { heat: s.heat, x: s.x, y: s.y, z: s.z });
  else if (src) hit(B, src, u, s.dmg, { kind: s.kind, type: s.type, part: u.id === s.tgt ? s.part : -1, brk: s.brk, poise: s.poise, x: s.x, y: s.y, z: s.z });
  if (s.splash) {
    ev(B, 'boom', { x: s.x, y: s.y, z: s.z, r: s.splash, c: s.team ? 1 : 0 });
    for (const o of B.units) if (o !== u && o.team !== s.team && o.alive && Math.abs(o.y - u.y) < 13) { const d = dist(o, s) - o.r; if (d < s.splash) { if (s.frac) foeHit(B, src, o, s.frac * 0.6); else if (src) hit(B, src, o, s.dmg * 0.6, { kind: s.kind, type: s.type, poise: s.poise * 0.5 }); } }
  } else ev(B, 'spark', { x: s.x, y: s.y, z: s.z, c: s.team ? 1 : 0 });
}
export function beam(B, u, t, o) {
  const yaw = o.yaw ?? (t ? datan2(partPos(t, o.part ?? -1).x - u.x, partPos(t, o.part ?? -1).z - u.z) : u.yaw);
  const sx = dsin(yaw), sz = dcos(yaw), ty = t ? partPos(t, o.part ?? -1).y : u.y + 6;
  let far = o.rng;
  for (const v of B.units) {
    if (!isFoe(u, v)) continue;
    const dx = v.x - u.x, dz = v.z - u.z, f = dx * sx + dz * sz, side = Math.abs(dx * sz - dz * sx);
    if (f < -v.r || f > o.rng + v.r || side > o.w + v.r) { if (!(t === v && (o.part ?? -1) >= 0 && f < o.rng + 14)) continue; }
    if (Math.abs(v.y - (t ? t.y : u.y)) > 18) continue;
    hit(B, u, v, v === t ? o.dmg : o.dmg * 0.6, { ...o, part: v === t ? o.part : -1 });
  }
  ev(B, 'beam', { x: u.x + sx * 3, y: u.y + u.h * 0.6, z: u.z + sz * 3, x2: u.x + sx * far, y2: ty + (ty - u.y - u.h * 0.6) * 0.2, z2: u.z + sz * far, w: o.w, type: o.type, id: u.id });
}
export function blast(B, u, x, z, y, r, amount, o) {
  ev(B, 'boom', { x, y: y + 3, z, r, c: 0, type: o.type });
  let n = 0;
  for (const v of B.units) if (isFoe(u, v) && Math.abs(v.y - y) < 17 + v.h * 0.4) { const dx = v.x - x, dz = v.z - z; if (Math.sqrt(dx * dx + dz * dz) < r + v.r) { hit(B, u, v, amount, { ...o, part: v.id === o.tid ? o.part : -1 }); n++; if (o.push && v.kind === 'mob') { const d = Math.sqrt(dx * dx + dz * dz) + 0.1; v.vx += (dx / d) * o.push; v.vz += (dz / d) * o.push; } } }
  return n;
}

// —— 机体 ————————————————————————————————————————————————
const LIGHT_T = 0.4, MELEE_T = 0.6;
function startAct(u, k, d) { u.act = k; u.at = 0; u.ad = d; }
function frameTick(B, u, c) {
  const F = FRAMES[u.f], rule = B.st.rule;
  for (const k in u.b) if (--u.b[k] <= 0) { delete u.b[k]; if (k === 'stealth') u.v.sneak = 0; if (k === 'rider') u.v.rider = 0; }
  if (u.cdH > 0) u.cdH--; if (u.cdD > 0) u.cdD--; if (u.cdS > 0) u.cdS--; if (u.inv > 0) u.inv--; if (u.slow > 0) u.slow--;
  if (u.v.oldroad > 0) u.v.oldroad--; if (u.v.comboT > 0) u.v.comboT--; if (u.shT > 0 && --u.shT <= 0) u.sh = 0;
  let cool = HEAT.passive;
  if (rule === 'cold') cool = 8; if (B.dark > 0) cool += 10;
  if (rule === 'ember') cool = shaded(B, u) ? 12 : 0.8;
  if (u.act !== 'over' && u.act !== 'vent') u.heat = Math.max(0, u.heat - cool * DT);
  for (const zn of B.zones) if (zn.k === 'fire' && zn.team !== u.team && dist(zn, u) < zn.r && layerOf(u) === 0) { addHeat(B, u, 9 * DT, true); if (B.t % 15 === 0) foeHit(B, null, u, 0.012, {}); }

  const t = byId(B, c.tgt);
  const tgt = t && isFoe(u, t) ? t : null;
  if (tgt && tgt.id !== u.tgt) { u.v.lock = 0; if (kv(u, 'swap')) u.b.swap = T(3); }
  u.tgt = tgt ? tgt.id : 0; u.part = c.part;
  if (u.f === 'changsuan') { if (tgt) { if (++u.v.lockT >= T(1.2)) { u.v.lockT = 0; u.v.lock = Math.min(5, u.v.lock + 1); } } else u.v.lock = 0; }
  if (c.ly >= 0 && u.act !== 'over') u.layer = c.ly;

  const frozen = rule === 'cold' && u.heat < 20;
  let mul = frozen ? 0.75 : 1; if (u.slow > 0) mul *= 0.6; if (u.b.gust) mul *= 1.4; if (u.b.blaze && mul > 0) mul *= 1.35;
  let yawWant = tgt ? datan2(tgt.x - u.x, tgt.z - u.z) : c.mx || c.mz ? datan2(c.mx, c.mz) : u.yaw;

  if (u.act) {
    u.at++;
    const a = u.act, at = u.at;
    if (a === 'light') {
      mul *= 0.85;
      if (at === Math.max(1, Math.round(u.ad * 0.25))) fireLight(B, u, tgt, F);
      if (at >= u.ad) u.act = '';
    } else if (a === 'heavy') {
      const w = u.v.hw; mul *= 0.4;
      if ((F.heavy.form === 'slam') && tgt && at < w && at > w * 0.35) { const d = dist(u, tgt); if (d > tgt.r + 4) { u.vx = dsin(yawWant) * 34; u.vz = dcos(yawWant) * 34; mul = -1; } u.layer = Math.min(2, layerOf(tgt)); }
      if (at === w) fireHeavy(B, u, tgt, F);
      if (at > w && u.v.pierce > 0) { u.v.pierce--; mul = -1; }
      if (at >= u.ad) { u.act = ''; }
    } else if (a === 'melee') {
      const hitAt = Math.round(u.ad * 0.42);
      if (at < hitAt && tgt) { const d = dist(u, tgt), want = tgt.r + 3.2; if (d > want) { const sp = Math.min(62, (d - want) * HZ); u.vx = dsin(yawWant) * sp; u.vz = dcos(yawWant) * sp; mul = -1; } u.layer = clamp(layerOf(tgt), 0, 2); }
      else mul *= 0.5;
      if (at === hitAt) swing(B, u, tgt, F);
      if (at >= u.ad) { u.act = ''; u.v.comboT = T(0.5); }
    } else if (a === 'dash') {
      mul = -1; if (at >= u.ad) { u.act = ''; u.vx *= 0.4; u.vz *= 0.4; }
    } else if (a === 'vent') {
      const open = T(kv(u, 'ventFast') ? 0.15 : 0.3), shut = T(kv(u, 'ventFast') ? 0.1 : 0.2);
      mul *= u.f === 'xintian' ? 1.35 : 0.45;
      if (u.v.shut) { if (++u.v.shut > shut) { u.act = ''; u.v.shut = 0; } }
      else if (at === open) {
        u.v.ventFrom = u.heat;
        if (u.heat >= HEAT.blaze) { const p = (u.heat - 55) * 0.032; ev(B, 'burst', { id: u.id, x: u.x, y: u.y, z: u.z, r: 17 }); blast(B, u, u.x, u.z, u.y, 17, power(B, u, 'burst', p), { kind: 'burst', type: 'ray', poise: 14, push: 16 }); }
        else ev(B, 'vent', { id: u.id });
        for (const f of B.units) if (f !== u && f.team === u.team && f.kind === 'frame' && kv(f, 'echoVent')) f.heat = Math.max(0, f.heat - kv(f, 'echoVent'));
        if (u.v.ventFrom >= HEAT.blaze && kv(u, 'ventShield')) { u.sh = Math.max(u.sh, u.mhp * kv(u, 'ventShield')); u.shT = T(6); }
      } else if (at > open) {
        let r = HEAT.vent * (1 + kv(u, 'ventP')) * (rule === 'wind' ? 1.25 : 1);
        u.heat = Math.max(0, u.heat - r * DT);
        const min = at > open + T(0.35);
        if ((min && !(c.b & BTN.vent)) || u.heat <= 0) {
          u.v.shut = 1;
          if (u.v.ventFrom >= HEAT.blaze && u.heat >= 34 && u.heat <= 50) { u.b.glow = T(4); ev(B, 'perfect', { id: u.id }); }
        }
      }
    } else if (a === 'over') { mul *= 0.45; if (at >= u.ad) { u.act = ''; u.heat = HEAT.reset; } }
    else if (a === 'skill') { mul *= 0.6; if (at === Math.round(u.ad * 0.5)) useSkill(B, u, tgt); if (at >= u.ad) u.act = ''; }
  }
  // 冲刺可以取消射击与重炮后摇
  const canCancel = !u.act || u.act === 'light' || (u.act === 'heavy' && u.at > u.v.hw) || (u.act === 'melee' && u.at > u.ad * 0.5) || (u.act === 'vent' && u.v.shut);
  if ((c.b & BTN.dash) && canCancel && (u.cdD <= 0 || u.b.gust)) {
    let dx = c.mx, dz = c.mz; if (!dx && !dz) { dx = -dsin(u.yaw); dz = -dcos(u.yaw); }
    const l = Math.sqrt(dx * dx + dz * dz) || 1;
    u.vx = (dx / l) * 52; u.vz = (dz / l) * 52; u.inv = Math.max(u.inv, T(0.34)); u.v.shut = 0;
    startAct(u, 'dash', T(0.3)); u.cdD = T(kv(u, 'dash') ? 0.85 : 1.15);
    if (!u.b.gust) addHeat(B, u, kv(u, 'dash') ? 3 : 8);
    ev(B, 'dash', { id: u.id }); mul = -1;
  } else if (!u.act) {
    const b = c.b;
    if ((b & BTN.vent) && u.heat > 6) { startAct(u, 'vent', 9999); u.v.shut = 0; }
    else if ((b & BTN.skill) && u.cdS <= 0) { startAct(u, 'skill', T(0.5)); u.cdS = T(F.skill.cd * (1 - kv(u, 'skillP'))); }
    else if ((b & BTN.heavy) && u.cdH <= 0) {
      const rig = u.b.setup ? 0.7 : 1; u.v.hw = Math.max(4, T(F.heavy.wind * rig));
      startAct(u, 'heavy', u.v.hw + T(0.5)); ev(B, 'charge', { id: u.id, t: u.v.hw });
    } else if ((b & BTN.melee) && tgt && dist(u, tgt) < 30 + tgt.r) { startAct(u, 'melee', T(MELEE_T * (1 - kv(u, 'meleeSpd')))); }
    else if (b & BTN.light) startAct(u, 'light', T(LIGHT_T * (frozen ? 1.2 : 1)));
  }
  if (u.b.setup) mul = 0;
  // 移动
  if (mul >= 0) {
    let sp = u.spd * mul, wx = 0;
    if (rule === 'wind') { wx = 3.4; if (c.mx > 0.3) sp *= 1.15; }
    u.vx += (c.mx * sp + wx - u.vx) * 0.24; u.vz += (c.mz * sp - u.vz) * 0.24;
  }
  u.yaw = turnTo(u.yaw, yawWant, u.act === 'dash' ? 0.1 : 0.32);
  skillTick(B, u, tgt);
}
function fireLight(B, u, t, F) {
  const L = F.light, n = L.n + kv(u, 'lightN'); let pw = L.pow * (1 + kv(u, 'lightPow'));
  u.v.lightN++;
  if (kv(u, 'sixth') && u.v.lightN % 6 === 0) pw *= 2;
  const dmg = power(B, u, 'light', pw), rng = L.rng * (u.b.setup ? 1.5 : 1);
  for (let i = 0; i < n; i++) shoot(B, u, t, { dmg, kind: 'light', type: L.type, spd: L.spd, rng, off: (i - (n - 1) / 2) * L.spread, home: 0.16, part: u.part, pierce: kv(u, 'pierce'), splash: L.splash || 0, poise: 1.6 / n, r: 0.8 });
  addHeat(B, u, 5);
  ev(B, 'fire', { id: u.id, type: L.type });
}
function fireHeavy(B, u, t, F) {
  const H = F.heavy; let form = H.form, pw = H.pow, heat = 26 + kv(u, 'heavyHeat');
  if (u.v.store) { pw *= 1 + u.v.store * 0.04; u.v.store = 0; ev(B, 'say', { id: u.id, s: '添油' }); }
  if (u.b.rider) { pw *= 1.6; delete u.b.rider; }
  if (u.f === 'changsuan') { pw *= 1 + u.v.lock * 0.12; u.v.lock = 0; }
  if (form === 'cycle') { form = ['beam', 'shell', 'volley'][u.v.cyc++ % 3]; }
  const dmg = power(B, u, 'heavy', pw), o = { dmg, kind: 'heavy', type: H.type, part: u.part, brk: H.brk, poise: H.poise, w: H.w, rng: H.rng * (u.b.setup ? 1.5 : 1) };
  if (form === 'beam') beam(B, u, t, o);
  else if (form === 'shell') shoot(B, u, t, { ...o, spd: 64, splash: H.rad, home: 0.12, big: 1, r: 1.2 });
  else if (form === 'volley') { const n = H.n || 4; for (let i = 0; i < n; i++) shoot(B, u, t, { ...o, dmg: dmg / n, poise: H.poise / n, off: (i - (n - 1) / 2) * 0.35, spd: 58, home: 0.2, r: 1 }); }
  else if (form === 'slam') { const p = t && dist(u, t) < 14 + t.r ? t : null; blast(B, u, p ? (u.x + p.x) / 2 : u.x, p ? (u.z + p.z) / 2 : u.z, u.y, H.rad, dmg, { ...o, tid: u.tgt, push: 9 }); }
  else if (form === 'hook' || form === 'grab') {
    if (t && dist(u, t) < H.rng + t.r) {
      ev(B, 'hook', { id: u.id, t: t.id, p: u.part });
      if (form === 'grab' && t.parts.length) { const live = []; t.parts.forEach((p, i) => { if (!p.dead && !partLocked(t, i)) live.push(i); }); const k = Math.max(1, Math.min(4, live.length)); for (let i = 0; i < k; i++) hit(B, u, t, dmg / k, { ...o, poise: H.poise / k, part: live[i] ?? -1 }); }
      else hit(B, u, t, dmg, o);
      if (t.kind === 'mob') { const y = datan2(u.x - t.x, u.z - t.z); t.vx += dsin(y) * 34; t.vz += dcos(y) * 34; }
    }
  } else if (form === 'pierce') {
    const y = t ? datan2(t.x - u.x, t.z - u.z) : u.yaw; u.vx = dsin(y) * 88; u.vz = dcos(y) * 88; u.v.pierce = T(0.3); u.inv = Math.max(u.inv, T(0.36));
    beam(B, u, t, { ...o, yaw: y, rng: 30, w: H.w });
  }
  if (u.b.twice) { u.v.hvN++; u.cdH = 2; if (u.v.hvN === 2) heat = 0; if (u.v.hvN >= 2) { delete u.b.twice; u.cdH = T(4.5); } }
  else u.cdH = T(4.5 * (1 - kv(u, 'heavyCd')) * (u.b.setup ? 0.5 : 1));
  addHeat(B, u, heat);
}
function swing(B, u, t, F) {
  if (u.v.comboT > 0) u.v.combo++; else u.v.combo = 0;
  const third = u.v.combo % 3 === 2, reach = 7 * (1 + kv(u, 'meleeReach'));
  const dmg = power(B, u, 'melee', F.melee * (third ? 1.5 : 1));
  ev(B, 'swing', { id: u.id, n: u.v.combo % 3 });
  let any = 0;
  for (const v of B.units) if (isFoe(u, v) && dist(u, v) < reach + v.r && Math.abs(v.y - u.y) < 14 + v.h * 0.3) { hit(B, u, v, v === t ? dmg : dmg * 0.7, { kind: 'melee', type: 'iron', part: v === t ? u.part : -1, brk: 1.25, poise: third ? 14 : 7 }); any = 1; }
  if (any && kv(u, 'meleeCool')) u.heat = Math.max(0, u.heat - kv(u, 'meleeCool'));
  addHeat(B, u, 8);
}
export function shaded(B, u) {           // 掩体背光面：光从战场中央（或首领）照出来
  let lx = 0, lz = B.R * 0.9; for (const b of B.units) if (b.kind === 'boss' && b.alive) { lx = b.x; lz = b.z; break; }
  const dx = u.x - lx, dz = u.z - lz, d = Math.sqrt(dx * dx + dz * dz) + 1e-6;
  for (const p of B.props) { const f = ((p.x - lx) * dx + (p.z - lz) * dz) / d; if (f < 2 || f > d - 1 || d - f > 20) continue; const s = Math.abs((p.x - lx) * dz - (p.z - lz) * dx) / d; if (s < p.r + 0.8 && layerOf(u) <= (p.h > 15 ? 1 : 0)) return true; }
  return false;
}

// —— 敌人 ————————————————————————————————————————————————
export function pickFoe(B, u) {
  let best = null, bs = 1e9;
  for (const v of B.units) {
    if (!isFoe(u, v)) continue;
    let s = dist(u, v);
    if (v.b.taunt) s -= 200;
    if (v.b.stealth) s += 400;
    if (v.kind === 'frame') { if (kv(v, 'hush') && v.heat < 30) s += 60; if (B.st.rule === 'trace') s -= v.heat * 0.9; if (FRAMES[v.f].role === 'bulwark') s -= 8; }
    if (v.kind === 'ward') s -= u.id % 2 ? 26 : 0;
    if (u.kind === 'ship' && v.kind === 'ship') s -= u.id % 3 ? 45 : 0;
    if (s < bs) { bs = s; best = v; }
  }
  return best;
}
function foeTick(B, u) {
  for (const k in u.b) if (--u.b[k] <= 0) delete u.b[k];
  for (const p of u.parts) if (p.loose > 0) p.loose--;
  if (u.slow > 0) u.slow--; if (u.shT > 0 && --u.shT <= 0) u.sh = 0;
  if (u.poise > 0 && u.stag <= 0) u.poise = Math.max(0, u.poise - (u.pmax * 0.02) * DT);
  let zslow = 1; for (const zn of B.zones) if (zn.team !== u.team && (zn.k === 'slow' || zn.k === 'beacon') && dist(zn, u) < zn.r + u.r) zslow = Math.min(zslow, zn.k === 'slow' ? 0.65 : 0.8);
  if (u.stag > 0 || u.stun > 0) { if (u.stag > 0) u.stag--; if (u.stun > 0) u.stun--; u.vx *= 0.8; u.vz *= 0.8; return; }
  if ((B.t + u.id) % 12 === 0 || !byId(B, u.tgt)?.alive) { const f = pickFoe(B, u); u.tgt = f ? f.id : 0; }
  const t = byId(B, u.tgt), D = defOf(u.def);
  if (u.hide) { if (u.b.sub === undefined) { u.hide = false; ev(B, 'surface', { id: u.id }); } }
  if (!t) { u.vx *= 0.9; u.vz *= 0.9; return; }
  const d = dist(u, t), yaw = datan2(t.x - u.x, t.z - u.z);
  if (u.busy > 0) { u.busy -= zslow < 1 && B.t % 3 === 0 ? 0 : 1; }
  const turn = u.kind === 'boss' ? 0.02 : u.kind === 'ship' ? 0.008 : u.kind === 'sat' ? 0 : 0.09;
  if (u.busy <= 0) u.yaw = turnTo(u.yaw, yaw, turn * zslow);
  let mx = 0, mz = 0, sp = u.spd * zslow * (u.slow > 0 ? 0.7 : 1);
  if (u.ai === 'range' || u.ai === 'fly') {
    const near = d - t.r; const s = near > u.keep + 4 ? 1 : near < u.keep - 5 ? -0.8 : 0;
    const side = (u.id % 2 ? 1 : -1) * 0.6; mx = dsin(yaw) * s + dcos(yaw) * side; mz = dcos(yaw) * s - dsin(yaw) * side;
    if (u.ai === 'fly' && (B.t + u.id * 7) % T(6) === 0) u.layer = 1 + (Math.floor(B.t / T(6)) + u.id) % 2;
  } else if (u.ai === 'melee') { const s = d > u.keep + t.r ? 1 : 0; mx = dsin(yaw) * s; mz = dcos(yaw) * s; if (d < 30) u.layer = t.kind === 'frame' ? Math.min(layerOf(t), u.kind === 'mob' ? 1 : 2) : 0; }
  else if (u.ai === 'ship') { const a = (u.id * 1.7) % 6.28; mx = dsin(B.t * 0.004 + a) * 0.8; mz = d > 58 ? -0.5 : 0.2; }
  else if (u.ai === 'boss' && u.spd > 0 && u.busy <= 0) { const s = d > 26 ? 1 : 0; mx = dsin(yaw) * s; mz = dcos(yaw) * s; }
  if (u.busy > 0 && u.v.cx === undefined) { mx *= 0.25; mz *= 0.25; }
  if (u.v.cx !== undefined) { u.vx = u.v.cx; u.vz = u.v.cz; if (--u.v.ct <= 0) { delete u.v.cx; u.vx *= 0.2; u.vz *= 0.2; } }
  else { u.vx += (mx * sp - u.vx) * 0.12; u.vz += (mz * sp - u.vz) * 0.12; }
  if (u.kind === 'boss') return bossTick(B, u, D);
  if (u.kind === 'sat') satTick(B, u, D);
  for (let i = 0; i < u.cds.length; i++) if (u.cds[i] > 0) u.cds[i] -= zslow < 1 && B.t % 3 === 0 ? 0 : 1;
  if (u.busy <= 0) for (let i = 0; i < u.cds.length; i++) {
    const a = D.atk[i];
    if (u.cds[i] > 0 || d - t.r > a.range) continue;
    if (a.k === 'summon' && (u.noSummon || countDef(B, a.d) >= (a.max || 9))) { u.cds[i] = T(3); continue; }
    if (a.k === 'heal' && !B.units.some((v) => v.team === u.team && v.alive && v.hp < v.mhp * 0.8 && dist(u, v) < a.r)) { u.cds[i] = T(1.5); continue; }
    startAttack(B, u, a);
    u.cds[i] = T(a.cd * (u.sailDown ? 1.2 : 1) * rndRange(B, 0.9, 1.15));
    break;
  }
}
const countDef = (B, k) => { let n = 0; for (const u of B.units) if (u.alive && u.def === k) n++; return n; };
function bossTick(B, u, D) {
  const r = u.hp / u.mhp;
  if (D.twin || D.half) { let o = null; for (const v of B.units) if (v.kind === 'boss' && v !== u && v.alive) o = v; u.twinLock = !!o && r < o.hp / o.mhp - 0.12; }
  let ph = 0; for (let i = 0; i < D.phases.length; i++) if (r <= D.phases[i].hp) ph = i;
  const P = D.phases[Math.max(ph, u.bs.ph)];
  if (ph > u.bs.ph || u.bs.entered < 0) {
    u.bs.ph = Math.max(ph, u.bs.ph); u.bs.i = 0; u.bs.entered = 1;
    if (B.t > T(3) && ph > 0) { u.inv = T(1.4); cancelOrange(B, u, true); }
    ev(B, 'phase', { id: u.id, n: u.bs.ph, s: D.phases[u.bs.ph].say || '' });
    u.busy = T(1.6); const E = D.phases[u.bs.ph].enter; if (E && B.t > T(3)) { let m = 0; for (const a of E) m = Math.max(m, startAttack(B, u, a)); u.busy = Math.max(u.busy, m); }
    u.bs.wait = T(1); return;
  }
  if (u.inv > 0) u.inv--;
  if (u.hide || u.busy > 0) return;
  if (u.bs.wait > 0) { u.bs.wait--; return; }
  const step = P.loop[u.bs.i % P.loop.length]; u.bs.i++;
  let m = 0; for (const a of step) { if (a.k === 'summon' && countDef(B, a.d) >= (a.max || 9)) continue; m = Math.max(m, startAttack(B, u, a)); }
  u.busy = m; u.bs.wait = T(P.gap * (u.sailDown ? 1.2 : 1));
}
function satTick(B, u, D) {
  if (--u.chg.t <= 0) { u.chg.t = u.chg.max; startAttack(B, u, { k: 'satgun', wpn: D.wpn, wind: 3.2, c: 2, dmg: 0.4, pw: u.chg.n }); }
}

// —— 主循环 ——————————————————————————————————————————————
function spawnWave(B) {
  const W = B.st.waves[B.wave]; let shipN = 0; const ships = W.reduce((n, [k, c]) => n + (SHIPS[k] || MINIS[k]?.ai === 'ship' ? c : 0), 0);
  for (const [key, n, team = 1] of W) for (let i = 0; i < n; i++) {
    const D = defOf(key); let x, z;
    if (kindOf(key) === 'boss') { x = D.twin ? -24 : 0; z = B.R * 0.3; addEnemy(B, key, x, z, 1); if (D.twin) addEnemy(B, D.twin, 24, z, 1); continue; }
    if (kindOf(key) === 'sat') { x = 0; z = B.R * 0.62; }
    else if (D.ai === 'ship') { x = (shipN - (ships - 1) / 2) * (D.r * 3.1 + 6); z = B.R * (D.flag ? 0.72 : 0.5); shipN++; }
    else if (D.ai === 'turret') { x = 0; z = B.R * 0.45; }
    else { const base = team === 2 ? 1.0 : B.st.kind === 'melee' ? -1.0 : 0; const a = base + rndRange(B, -0.75, 0.75), d = B.R * rndRange(B, 0.5, 0.8); x = dsin(a) * d; z = dcos(a) * d; }
    addEnemy(B, key, x, z, team);
  }
  ev(B, 'wave', { n: B.wave + 1, of: B.st.waves.length });
}
function waves(B) {
  let foes = 0, mine = 0;
  for (const u of B.units) if (u.alive) { if (u.team !== 0) foes++; else if (u.kind === 'frame') mine++; }
  if (!mine) return end(B, 'lose', '全队失去行动能力');
  if (B.ward && !byId(B, B.ward)?.alive) return end(B, 'lose', `${B.st.ward}被击毁`);
  if (B.t > B.limit) return end(B, 'lose', '余辉耗尽');
  const flag = B.units.find((u) => u.alive && defOf(u.def)?.flag);
  if (flag) flag.guarded = B.units.some((u) => u.alive && u.kind === 'ship' && u !== flag);
  if (foes > 0) return;
  if (B.wave >= B.st.waves.length - 1 && B.wave >= 0) { if (!B.haz.some((h) => h.w > 0 && h.team !== 0)) end(B, 'win', ''); return; }
  if (B.wt > 0) { if (--B.wt === 0) { B.wave++; spawnWave(B); } return; }
  // 清场：修复、救起倒下的机体
  B.wt = T(2.2); if (B.ward) B.wit++;
  for (const u of B.units) if (u.kind === 'frame' && u.team === 0) {
    if (!u.alive) { u.alive = true; u.hp = Math.round(u.mhp * 0.35); u.heat = 30; u.act = ''; u.b = {}; u.ord = null; u.inv = T(1); ev(B, 'revive', { id: u.id }); }
    else heal(B, u, u.mhp * 0.16);
  }
  ev(B, 'clear', { n: B.wave + 1 });
}
function end(B, s, why) { B.status = s; B.why = why; ev(B, 'end', { s }); }

export function step(B, cmds) {
  if (B.status !== 'run') return B;
  B.ev = []; B.t++;
  waves(B); if (B.status !== 'run') return B;
  if (B.dark > 0) B.dark--;
  if (B.flipT > 0 && --B.flipT === 0) for (const u of B.units) if (u.kind === 'frame') u.layer = 2 - u.layer;
  const n = B.units.length;
  for (let i = 0; i < n; i++) {
    const u = B.units[i];
    if (!u.alive) { if (B.init.coop && u.kind === 'frame' && B.t - u.v.downT > T(12)) { u.alive = true; u.hp = Math.round(u.mhp * 0.5); u.heat = 30; u.b = {}; u.inv = T(1.5); u.x = 0; u.z = -B.R * 0.5; ev(B, 'revive', { id: u.id }); } continue; }
    if (u.kind === 'frame') {
      let c;
      if (u.drv === 0) c = (cmds && cmds[u.id]) || NONE;
      else { if (u.drv === 2 || B.init.coop) decide(B, u); c = execOrder(B, u); }
      frameTick(B, u, c);
    } else if (u.kind === 'ward' || u.kind === 'decoy') { for (const k in u.b) if (--u.b[k] <= 0) delete u.b[k]; if (u.life && --u.life <= 0) endDecoy(B, u); }
    else foeTick(B, u);
  }
  // 位移、边界、掩体、互相推开
  for (const u of B.units) {
    if (!u.alive) continue;
    u.x += u.vx * DT; u.z += u.vz * DT;
    const ty = u.kind === 'frame' || u.kind === 'mob' || u.kind === 'elite' || u.kind === 'mini' ? LAYER_Y[u.layer] : u.y, dy = ty - u.y, my = 42 * DT;
    u.y += dy > my ? my : dy < -my ? -my : dy;
    if (u.kind === 'sat' || u.kind === 'ward') { u.vx = u.vz = 0; continue; }
    for (const p of B.props) { if (u.y > p.h - 2 || u.kind === 'boss' || u.kind === 'ship') continue; const dx = u.x - p.x, dz = u.z - p.z, d = Math.sqrt(dx * dx + dz * dz), m = p.r + u.r * 0.8; if (d < m && d > 0.001) { u.x = p.x + (dx / d) * m; u.z = p.z + (dz / d) * m; } }
    const d = Math.sqrt(u.x * u.x + u.z * u.z), lim = B.R - 2; if (d > lim) { u.x *= lim / d; u.z *= lim / d; }
  }
  for (let i = 0; i < B.units.length; i++) { const a = B.units[i]; if (!a.alive || a.hide) continue; for (let j = i + 1; j < B.units.length; j++) { const b = B.units[j]; if (!b.alive || b.hide || Math.abs(a.y - b.y) > 9) continue; const dx = b.x - a.x, dz = b.z - a.z, m = (a.r + b.r) * 0.82, d2 = dx * dx + dz * dz; if (d2 >= m * m || d2 < 1e-6) continue; const d = Math.sqrt(d2), q = (m - d) * 0.35, wa = b.r * b.r / (a.r * a.r + b.r * b.r); a.x -= (dx / d) * q * wa * 2; a.z -= (dz / d) * q * wa * 2; b.x += (dx / d) * q * (1 - wa) * 2; b.z += (dz / d) * q * (1 - wa) * 2; } }
  updateShots(B); updateHaz(B);
  if (B.zones.length) B.zones = B.zones.filter((z) => --z.t > 0);
  if (B.props.some((p) => p.t >= 0)) B.props = B.props.filter((p) => p.t < 0 || (--p.t > 0 && (p.hp === undefined || p.hp > 0)));
  if (B.wrecks.length) B.wrecks = B.wrecks.filter((w) => { if (--w.t <= 0) return false; for (const u of B.units) if (u.kind === 'frame' && u.alive && dist(u, w) < 6 && layerOf(u) === 0) { heal(B, u, u.mhp * (w.big ? 0.12 : 0.05)); u.heat = Math.max(0, u.heat - 12); ev(B, 'pick', { id: u.id }); return false; } return true; });
  if (B.t % 90 === 0) B.units = B.units.filter((u) => u.alive || u.kind === 'frame' || u.kind === 'ward');
  return B;
}
function endDecoy(B, u) { u.alive = false; ev(B, 'boom', { x: u.x, y: u.y + 5, z: u.z, r: 14, c: 2 }); for (const f of B.units) if (f.kind === 'frame' && f.team === u.team && f.alive) f.heat = Math.max(0, f.heat - 25); }

export function fork(B) {
  const { init, st, ev: _e, ...rest } = B;
  const C = structuredClone(rest); C.init = init; C.st = st; C.ev = [];
  return C;
}
export function hashState(B) {
  let h = B.t | 0;
  for (const u of B.units) { h = Math.imul(h ^ (u.x * 4096), 16777619); h = Math.imul(h ^ (u.z * 4096), 16777619); h = Math.imul(h ^ u.hp, 16777619); h = Math.imul(h ^ (u.heat * 256), 16777619); }
  return (h ^ B.rs) >>> 0;
}
