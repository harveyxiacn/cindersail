// 成长与经济的全部公式。客户端用来显示，服务器用来结算，两边是同一份。
import { FRAMES, FRAME_IDS, PILOTS } from './frames.js';
import { SLOT_IDS, SLOTS, RARITY, AFFIX, AFFIX_IDS, MAKER_IDS, BLUEPRINTS, RELICS, CRAFT, itemPower, sumPerks, bpId } from './gear.js';
import { STAGES, STAGE } from './stages.js';
import { CARDS, CONDS, ORDERS, TSEL, PSEL, defaultCard } from './orders.js';
import { kindOf, defOf } from './kernel.js';
import { own } from './math.js';

export const MAX_LV = 60;
export const atkBase = (L) => 100 * Math.pow(1.055, L - 1);
export const need = (L) => Math.round((2 + 0.4 * L + 0.017 * L * L) * 100);   // 升到下一级要的战录
export const coinUnit = (L) => Math.round(60 * Math.pow(1.045, L));
export const GLOW = { cap: 120, perHour: 5, cost: 6 };
export const OFFLINE = { full: 12, cap: 24, tail: 0.5, perHour: 2 / 3, box: 8 };
export const UNLIT = 1 / 3;

export const ROOMS = {
  mirror: { n: '集光镜', d: '离线收益', v: (l) => l * 0.04, f: (l) => `离线收益 +${l * 4}%` },
  dock: { n: '船坞', d: '打造与强化花费', v: (l) => l * 0.02, f: (l) => `打造、强化花费 -${l * 2}%` },
  archive: { n: '档案厅', d: '战录', v: (l) => l * 0.02, f: (l) => `战斗战录 +${l * 2}%` },
  furnace: { n: '炉室', d: '帆钢与余烬', v: (l) => l * 0.03, f: (l) => `帆钢、余烬产出 +${l * 3}%` },
  beacon: { n: '瞭望台', d: '余辉上限', v: (l) => l * 6, f: (l) => `余辉上限 +${l * 6}` },
};
export const roomLv = (p, id) => p.rooms?.[id] || 0;
export const roomCost = (l) => ({ coin: Math.round(400 * Math.pow(1.75, l)), steel: Math.round(30 * Math.pow(1.5, l)) });
export const glowCap = (p) => GLOW.cap + ROOMS.beacon.v(roomLv(p, 'beacon'));

const disc = (p) => 1 - ROOMS.dock.v(roomLv(p, 'dock'));
export const craftCost = (p, lv) => ({ steel: Math.round((14 + 2.2 * lv) * disc(p)), ember: Math.round((2 + 0.28 * lv) * disc(p)), coin: Math.round(coinUnit(lv) * 4 * disc(p)) });
export const relicCost = (p, lv) => ({ ...craftCost(p, lv), mat: 12 });
export const enhanceCost = (p, it) => ({ steel: Math.round((3 + 0.26 * it.lv) * (1 + it.plus * 0.14) * disc(p)), ember: (it.plus + 1) % 5 === 0 ? Math.round((3 + 0.3 * it.lv) * disc(p)) : 0, coin: Math.round(coinUnit(it.lv) * (0.5 + it.plus * 0.1) * disc(p)) });
export const salvageGain = (it) => ({ steel: Math.round((2 + 0.26 * it.lv) * RARITY[it.r].m + it.plus * (1.2 + 0.1 * it.lv)), ember: it.r >= 3 ? it.r - 1 + Math.floor(it.lv / 15) : 0 });
export const calibCost = (it) => ({ steel: Math.round(6 + it.lv * 0.5), coin: Math.round(coinUnit(it.lv) * 1.2) });
export const MASTERY = [0, 5, 15, 30, 60, 100];
export const masteryLv = (n) => { let l = 0; while (l < 5 && n >= MASTERY[l + 1]) l++; return l; };

// —— 属性 ——
export function equipped(p) { return SLOT_IDS.map((s) => p.items.find((i) => i.id === p.equip[s]) || null); }
// 构件的等级效力不超过自身等级 +2，避免越级掉落滚雪球
export function statsOf(p, swap) {
  let items = equipped(p); if (swap) items = items.map((it, i) => (SLOT_IDS[i] === swap.slot ? swap : it));
  return statsForItems(p, items);
}
const mainValue = (p, it) => itemPower({ ...it, lv: Math.min(it.lv, p.lv + 2) }, atkBase);
function statsForItems(p, items, values) {
  const { k, sets } = sumPerks(items, values ? Object.create(null) : {}), base = atkBase(p.lv);
  let atk = base * 0.3, hp = base * 0.46;
  for (const it of items) if (it) { const v = values ? values.get(it) : mainValue(p, it); if (SLOTS[it.slot].main === 'atk') atk += v; else hp += v; }
  atk *= 1 + (k.atkP || 0); hp *= 12 * (1 + (k.hpP || 0));
  const power = Math.round(atk * (1 + 0.5 * ((k.lightP || 0) + (k.heavyP || 0) + (k.dmgP || 0)) + (k.blazeP || 0)) + hp / 12 / (1 - Math.min(0.5, k.def || 0)));
  return { atk, hp, def: k.def || 0, k, sets, power };
}
// 单件提升可能小于失去的套装加成。同步试换同工坊的两件，保留战力更高的方案。
// 每轮只接受严格提升，至多六轮。客户端预览和服务器穿戴使用相同的顺序。
export function recommendGear(p) {
  const values = new Map(p.items.map(it => [it, mainValue(p, it)]));
  let items = equipped(p), power = statsForItems(p, items, values).power;
  const groups = SLOT_IDS.map((slot) => p.items.filter((it) => it.slot === slot));
  for (let pass = 0; pass < SLOT_IDS.length; pass++) {
    let next = items;
    const trial = [...items];
    const consider = () => {
      const stats = statsForItems(p, trial, values);
      if (stats.power > power) { power = stats.power; next = [...trial]; }
    };
    for (let i = 0; i < groups.length; i++) {
      for (const a of groups[i]) {
        if (a === items[i]) continue;
        trial[i] = a;
        consider();
        if (a.relic) continue;
        for (let j = i + 1; j < groups.length; j++) {
          for (const b of groups[j]) {
            if (b === items[j] || b.relic || a.maker !== b.maker) continue;
            trial[j] = b;
            consider();
          }
          trial[j] = items[j];
        }
      }
      trial[i] = items[i];
    }
    if (next === items) break;
    items = next;
  }
  return { items, stats: statsForItems(p, items) };
}

export const stagePower = (lv) => Math.round(atkBase(lv) * 2.1);
export function squadSpecs(p, drv = 2) {
  const s = statsOf(p);
  return p.squad.map((f, i) => {
    const pilot = p.pilots[i] && PILOTS[p.pilots[i]] ? p.pilots[i] : '', k = { ...s.k, dmgP: (s.k.dmgP || 0) + masteryLv(p.frames[f]?.n || 0) * 0.01 };
    if (pilot) for (const [a, v] of Object.entries(PILOTS[pilot].k)) k[a] = (k[a] || 0) + v;
    return { f, p: pilot, atk: Math.round(s.atk * 100) / 100, hp: Math.round(s.hp), def: Math.min(0.45, s.def), k, card: cleanCard(p.cards?.[f]) || CARDS[defaultCard(f)], drv };
  });
}
export function battleInit(p, stage, seed, drv) {
  return { seed, stage, refHp: Math.round(12 * atkBase(stage.lv)), mobHp: Math.round(6.75 * atkBase(stage.lv)), squad: squadSpecs(p, drv) };
}
export function cleanCard(c) {      // 战术卡来自玩家输入，只放行认识的字段
  if (!c || !Array.isArray(c.rules)) return null;
  const num = (v, d) => (Number.isFinite(+v) ? Math.max(0, Math.min(100, Math.round(+v))) : d);
  const rules = c.rules.slice(0, 8).filter((r) => r && own(CONDS, r.c) && own(ORDERS, r.o) && r.o !== 'move').map((r) => ({ c: r.c, v: num(r.v, CONDS[r.c].def || 0), o: r.o, a: r.o === 'vent' ? num(r.a, 40) : undefined }));
  return { t: own(TSEL, c.t) ? c.t : 'elite', p: own(PSEL, c.p) ? c.p : 'low', rules, preset: own(CARDS, c.preset) ? c.preset : undefined };
}

// —— 进度 ——
export const cleared = (p, id) => !!own(p.clear, id);
export const unlocked = (p, id) => { const s = own(STAGE, id); return !!s && (s.i === 0 || cleared(p, STAGES[s.i - 1].id)); };
export const frontier = (p) => STAGES.find((s) => !cleared(p, s.id)) || STAGES.at(-1);
export const hasFrame = (p, f) => !!own(p.frames, f) && !!own(FRAMES, f);
export const pilotOk = (p, id) => !!own(PILOTS, id) && (!PILOTS[id].need || cleared(p, PILOTS[id].need));

export function newProfile(name) {
  const p = { v: 1, name, lv: 1, xp: 0, coin: 300, steel: 40, ember: 4, pages: 0, mats: {}, glow: GLOW.cap, glowAt: 0, items: [], nid: 1, equip: {}, frames: {}, squad: ['dengxin', 'shuange', 'cetian'], pilots: ['songli', 'abo', ''],
    cards: {}, clear: {}, bps: {}, rooms: {}, route: '', offAt: 0, stat: { win: 0, lose: 0, kill: 0, raid: 0 }, raid: {}, tut: 0 };
  for (const f of FRAME_IDS) if (FRAMES[f].get.init) p.frames[f] = { n: 0 };
  for (const s of SLOT_IDS) { const it = { id: p.nid++, slot: s, maker: 'lamp', lv: 1, r: 1, plus: 0, affix: [], craft: null }; p.items.push(it); p.equip[s] = it.id; p.bps[bpId('lamp', s)] = 1; }
  return p;
}
export function gainXp(p, xp) { let up = 0; p.xp += Math.round(xp); while (p.lv < MAX_LV && p.xp >= need(p.lv)) { p.xp -= need(p.lv); p.lv++; up++; } if (p.lv >= MAX_LV) p.xp = Math.min(p.xp, need(MAX_LV)); return up; }

export function rollItem(p, R, { lv, r, slot, maker, craft = null }) {
  const it = { id: p.nid++, slot: slot || SLOT_IDS[Math.floor(R() * 6)], maker: maker || MAKER_IDS[Math.floor(R() * 5)], lv: Math.max(1, Math.min(MAX_LV, lv)), r, plus: 0, affix: [], craft };
  const pool = [...AFFIX_IDS]; for (let i = 0; i < RARITY[r].affix; i++) { const a = pool.splice(Math.floor(R() * pool.length), 1)[0]; it.affix.push([a, Math.round((0.6 + 0.4 * R()) * 100) / 100]); }
  return it;
}
export const BAG = 120;
const rollR = (R, bonus = 0) => { const x = R() * 100 - bonus; return x < 1.2 ? 5 : x < 7 ? 4 : x < 24 ? 3 : x < 58 ? 2 : 1; };

// 一场战斗的收益。lit 点亮；first 首通；res = { win, kills, broken, t }
export function settle(p, stage, res, { lit, first, R, squad = p.squad }) {
  const out = { win: res.win, lit, first, xp: 0, coin: 0, steel: 0, ember: 0, pages: 0, mats: {}, items: [], frames: [], pilots: [], bps: [], up: 0, over: 0 };
  if (!res.win) { p.stat.lose++; out.xp = Math.round(8 * (lit ? 1 : UNLIT)); out.up = gainXp(p, out.xp); return out; }
  const over = Math.max(0, p.lv - stage.lv), fall = Math.max(0.15, 1 - Math.max(0, over - 4) * 0.06), big = stage.kind === 'boss' ? 1.4 : ['mini', 'fleet', 'sat'].includes(stage.kind) ? 1.2 : 1, m = big * (lit ? 1 : UNLIT) + (first ? 3 : 0), res2 = 1 + ROOMS.furnace.v(roomLv(p, 'furnace'));
  out.xp = Math.round(100 * m * fall * (1 + ROOMS.archive.v(roomLv(p, 'archive'))));
  out.coin = Math.round(coinUnit(stage.lv) * m); out.steel = Math.round(10 * m * res2);
  if (lit || first) {
    let el = 0; for (const k in res.kills) if (kindOf(k) !== 'mob') el += res.kills[k];
    out.ember = Math.round((0.8 + el * 0.7) * (first ? 2 : 1) * res2); out.pages = 1 + Math.min(3, Math.floor(el / 2)) + (first ? 5 : 0);
    let n = 0; for (const k in res.kills) { const c = { mob: 0.035, elite: 0.35, ship: 0.3, mini: 0.8, sat: 0.9, boss: 1.6 }[kindOf(k)]; n += c * res.kills[k]; }
    n = Math.min(4, Math.floor(n + R())) + (first ? 1 : 0);
    for (let i = 0; i < n; i++) out.items.push(rollItem(p, R, { lv: stage.lv + Math.floor(R() * 3), r: Math.max(first && !i ? 2 : 1, rollR(R, stage.kind === 'boss' ? 6 : 0)), maker: R() < 0.45 ? MAKER_IDS[(stage.vol - 1) % 5] : undefined }));
    for (const k of Object.keys(res.kills)) if (RELICS[k]) out.mats[k] = (out.mats[k] || 0) + 2 + Math.min(5, res.broken.filter((b) => b[0] === k || (k === 'liangan' && b[0] === 'liangan_b')).length) + (first ? 3 : 0);
  }
  if (first) {
    p.clear[stage.id] = 1;
    for (const f of FRAME_IDS) if (FRAMES[f].get.stage === stage.id && !p.frames[f]) { p.frames[f] = { n: 0 }; out.frames.push(f); }
    for (const id in PILOTS) if (PILOTS[id].need === stage.id) out.pilots.push(id);
    if (stage.kind === 'boss' && !p.bps['relic.' + stage.waves[0][0][0]]) { const b = 'relic.' + stage.waves[0][0][0]; p.bps[b] = 1; out.bps.push(b); }
  }
  apply(p, out); p.stat.win++; for (const k in res.kills) p.stat.kill += res.kills[k];
  for (const f of squad) if (p.frames[f]) p.frames[f].n++;
  return out;
}
export function apply(p, g) {
  p.coin += g.coin || 0; p.steel += g.steel || 0; p.ember += g.ember || 0; p.pages += g.pages || 0;
  for (const k in g.mats || {}) p.mats[k] = (p.mats[k] || 0) + g.mats[k];
  for (const it of g.items || []) { if (p.items.length < BAG) p.items.push(it); else { const s = salvageGain(it); p.steel += s.steel; p.ember += s.ember; g.steel = (g.steel || 0) + s.steel; g.ember = (g.ember || 0) + s.ember; g.over = (g.over || 0) + 1; } }
  if (g.xp) g.up = gainXp(p, g.xp);
}

// 离线：前 12 小时满额，之后到 24 小时减半
export const offUnits = (h) => { h = Math.min(h, OFFLINE.cap); return Math.min(h, OFFLINE.full) * OFFLINE.perHour + Math.max(0, h - OFFLINE.full) * OFFLINE.perHour * OFFLINE.tail; };
export function regenGlow(p, now) { const cap = glowCap(p), h = (now - p.glowAt) / 3600e3; if (p.glow >= cap) { p.glowAt = now; return; } const g = Math.floor(h * GLOW.perHour); if (g > 0) { p.glow = Math.min(cap, p.glow + g); p.glowAt = p.glow >= cap ? now : p.glowAt + (g / GLOW.perHour) * 3600e3; } }
// 每个“单位”相当于一场点亮的战斗；界面预估和实际结算用同一个速率
export function offlineRate(p) {
  const st = STAGE[p.route] && cleared(p, p.route) ? STAGE[p.route] : null, lv = st ? st.lv : 1;
  if (!st) return { stage: '', lv, xp: 0, coin: 0, steel: 0, ember: 0 };
  const m = 1 + ROOMS.mirror.v(roomLv(p, 'mirror')), res = 1 + ROOMS.furnace.v(roomLv(p, 'furnace')), fall = Math.max(0.3, 1 - Math.max(0, p.lv - lv - 6) * 0.05);
  return { stage: st?.id || '', lv, xp: 100 * m * fall, coin: coinUnit(lv) * m, steel: 10 * m * res, ember: 0.6 * m * res };
}
export function offlineSum(p, now) {
  const r = offlineRate(p), real = r.stage ? Math.max(0, (now - p.offAt) / 3600e3) : 0, h = Math.min(real, OFFLINE.cap), n = offUnits(h);
  return { h, real, stage: r.stage, lv: r.lv, xp: Math.round(r.xp * n), coin: Math.round(r.coin * n), steel: Math.round(r.steel * n), ember: Math.round(r.ember * n), box: Math.floor(h / OFFLINE.box) };
}
export function settleOffline(p, now, R) {
  const s = offlineSum(p, now); if (s.real < 0.05) return null; p.offAt = now;      // 不足 3 分钟不结算，也不清零计时
  const g = { ...s, pages: 0, items: [] };
  for (let i = 0; i < g.box; i++) { g.pages += 2 + Math.floor(R() * 3); g.items.push(rollItem(p, R, { lv: Math.max(1, g.lv), r: rollR(R, 4) })); }
  apply(p, g); return g;
}
export { FRAMES, FRAME_IDS, STAGE, STAGES, BLUEPRINTS, CRAFT, defOf };
