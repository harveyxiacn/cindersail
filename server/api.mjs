// 全部游戏接口。规则都在 shared/economy.js，这里只做校验、扣费、落库。
import { randomInt } from 'node:crypto';
import * as db from './db.mjs';
import { run } from './pool.mjs';
import * as E from '../shared/economy.js';
import { FRAMES, FRAME_IDS } from '../shared/frames.js';
import { BLUEPRINTS, RELICS, CRAFT, SLOTS, AFFIX, RARITY } from '../shared/gear.js';
import { STAGE, STAGES } from '../shared/stages.js';
import { own } from '../shared/math.js';
import * as raid from './raid.mjs';

export const TEST = process.env.CINDER_TEST === '1';
export class Bad extends Error { constructor(m, code = 400) { super(m); this.code = code; } }
const bad = (m, c) => { throw new Bad(m, c); };
const R = () => randomInt(0, 2 ** 40) / 2 ** 40;
export function cleanName(s) { s = String(s ?? '').normalize('NFC').trim(); return /^[\p{Script=Han}A-Za-z0-9·_-]{2,12}$/u.test(s) ? s : null; }

export function touch(id) { const p = db.load(id); if (!p) bad('存档不存在，请重新登录', 401); const now = Date.now(); if (!p.glowAt) p.glowAt = now; if (!p.offAt) p.offAt = now; p.frames ||= {}; for (const f of FRAME_IDS) if (FRAMES[f].get.init && !own(p.frames, f)) p.frames[f] = { n: 0 }; E.regenGlow(p, now); return p; }
export function commit(id, p) { db.save(id, p, E.statsOf(p).power, Object.keys(p.clear).length); return p; }
const pay = (p, c, mat) => { if (p.coin < (c.coin || 0)) bad('流明不够'); if (p.steel < (c.steel || 0)) bad('帆钢不够'); if (p.ember < (c.ember || 0)) bad('余烬不够'); if (c.mat && (p.mats[mat] || 0) < c.mat) bad('首领材料不够'); p.coin -= c.coin || 0; p.steel -= c.steel || 0; p.ember -= c.ember || 0; if (c.mat) p.mats[mat] -= c.mat; };
const item = (p, id) => p.items.find((i) => i.id === id) || bad('找不到这件构件');
const view = (id, p, x = {}) => ({ ok: 1, now: Date.now(), test: TEST, p, ...x });

export const routes = {
  'session'(_, b) {
    if (Object.hasOwn(b, 'code')) { if (!String(b.code || '').trim()) bad('请输入续灯码', 401); const id = db.findByCode(b.code); if (!id) bad('续灯码不对，请检查后重试', 401); return routes.me(id); }
    const name = cleanName(b.name) || '守塔人' + randomInt(1000, 9999), p = E.newProfile(name), now = Date.now(); p.glowAt = p.offAt = now;
    const { id, code } = db.createPlayer(name, p); return view(id, p, { code });
  },
  'me'(id) { const p = touch(id), off = E.settleOffline(p, Date.now(), R); commit(id, p); return view(id, p, { off }); },
  'rename'(id, b) { const p = touch(id); p.name = cleanName(b.name) || bad('名字要 2 到 12 个字，只能用汉字、字母、数字'); return view(id, commit(id, p)); },

  'battle/start'(id, b) {
    const p = touch(id), st = own(STAGE, b.stage); if (!st || !E.unlocked(p, st.id)) bad('这一关还没有解锁');
    const lit = !!b.lit && p.glow >= E.GLOW.cost, drv = [0, 1, 2].includes(b.drv) ? b.drv : 2;
    const init = E.battleInit(p, st, randomInt(1, 2 ** 31 - 1), 2); init.squad[0].drv = drv;
    db.battle.void(id); const bid = db.makeCode(); db.battle.add(bid, id, st.id, init.seed, JSON.stringify(init), lit ? 1 : 0, Date.now());
    return view(id, p, { id: bid, init, lit });
  },
  async 'battle/finish'(id, b) {
    const row = db.battle.get(String(b.id || ''), id); if (!row) bad('这场战斗已经结算过了');
    const log = Array.isArray(b.log) ? b.log : []; if (log.length > 60000 || !log.every((e, i) => Array.isArray(e) && e.length <= 10 && Number.isInteger(e[0]) && (!i || e[0] >= log[i - 1][0]) && 'doc'.includes(e[1]))) bad('战斗记录格式不对');
    if (!db.battle.hold(row.id)) bad('这场战斗正在结算');
    if (b.quit) { db.battle.end('done', row.id); return view(id, touch(id), { res: { win: false, quit: true }, gain: { xp: 0 } }); }
    const init = JSON.parse(row.init);
    let res; try { res = await run({ init, log }); } catch (e) { db.battle.free(row.id); bad(e.message, 503); } db.battle.end('done', row.id);
    if (res.status === 'run') bad('战斗记录不完整，本场未结算');
    const p = touch(id), st = STAGE[row.stage]; let lit = !!row.lit && p.glow >= E.GLOW.cost; if (lit && res.win) { if (p.glow >= E.glowCap(p)) p.glowAt = Date.now(); p.glow -= E.GLOW.cost; }
    const first = res.win && !E.cleared(p, st.id), gain = E.settle(p, st, res, { lit, first, R, squad: init.squad.map((s) => s.f) });
    if (res.win && !p.route) { p.route = st.id; p.offAt = Date.now(); }
    else if (first && !p.routePinned && STAGE[p.route].i < st.i) p.route = st.id;
    return view(id, commit(id, p), { res: { win: res.win, why: res.why, t: res.t, downs: res.downs, dmg: res.dmg, taken: res.taken, broken: res.broken?.length || 0, squad: init.squad.map(s => s.f) }, gain });
  },
  async 'battle/sweep'(id, b) {
    let p = touch(id); const st = own(STAGE, b.stage); if (!st || !E.cleared(p, st.id)) bad('先通关一次，才能快速放映');
    const n = Math.max(1, Math.min(20, b.n | 0, Math.floor(p.glow / E.GLOW.cost))); if (p.glow < E.GLOW.cost) bad('余辉不够点亮一场战斗');
    const init = E.battleInit(p, st, 1, 2); let res; try { res = await run({ init, seeds: Array.from({ length: n }, () => randomInt(1, 2 ** 31 - 1)) }); } catch (e) { bad(e.message, 503); }
    p = touch(id); const sum = { runs: 0, wins: 0, xp: 0, coin: 0, steel: 0, ember: 0, pages: 0, mats: {}, items: [], up: 0, over: 0 };
    for (const r of res) { if (p.glow < E.GLOW.cost) break; sum.runs++; if (r.win) { if (p.glow >= E.glowCap(p)) p.glowAt = Date.now(); p.glow -= E.GLOW.cost; sum.wins++; } const g = E.settle(p, st, r, { lit: true, first: false, R }); for (const k of ['xp', 'coin', 'steel', 'ember', 'pages', 'up', 'over']) sum[k] += g[k] || 0; for (const k in g.mats) sum.mats[k] = (sum.mats[k] || 0) + g.mats[k]; sum.items.push(...g.items); }
    return view(id, commit(id, p), { sum });
  },

  'equip'(id, b) { const p = touch(id), it = item(p, b.id); p.equip[it.slot] = it.id; return view(id, commit(id, p)); },
  'equip/best'(id) { const p = touch(id); for (const it of E.recommendGear(p).items) if (it) p.equip[it.slot] = it.id; return view(id, commit(id, p)); },
  'lock'(id, b) { const p = touch(id), it = item(p, b.id); it.lock = !it.lock; return view(id, commit(id, p)); },
  'enhance'(id, b) { const p = touch(id), it = item(p, b.id), n = Math.max(1, Math.min(15, b.n | 0)); let done = 0; for (let i = 0; i < n && it.plus < 15; i++) { const c = E.enhanceCost(p, it); if (i && (p.coin < c.coin || p.steel < c.steel || p.ember < c.ember)) break; pay(p, c); it.plus++; done++; } if (!done) bad('已经强化到顶了'); return view(id, commit(id, p), { done }); },
  'calib'(id, b) { const p = touch(id), it = item(p, b.id), a = it.affix[b.i | 0] || bad('没有这条词条'); if (a[1] >= 1) bad('这条已经校准到满值'); pay(p, E.calibCost(it)); a[1] = Math.min(1, Math.round((a[1] + 0.08 + R() * 0.07) * 100) / 100); return view(id, commit(id, p)); },
  'salvage'(id, b) { const p = touch(id), ids = new Set((Array.isArray(b.ids) ? b.ids : []).slice(0, 200)), worn = new Set(Object.values(p.equip)), g = { steel: 0, ember: 0, n: 0 }; p.items = p.items.filter((it) => { if (!ids.has(it.id) || worn.has(it.id) || it.lock) return true; const s = E.salvageGain(it); g.steel += s.steel; g.ember += s.ember; g.n++; return false; }); if (!g.n) bad('没有可以拆解的构件'); p.steel += g.steel; p.ember += g.ember; return view(id, commit(id, p), { got: g }); },
  'craft'(id, b) {
    const p = touch(id), relic = String(b.bp || '').startsWith('relic.') ? b.bp.slice(6) : ''; if (!own(p.bps, b.bp) || (relic ? !own(RELICS, relic) : !own(BLUEPRINTS, b.bp))) bad('还没有这张图纸'); if (p.items.length >= E.BAG) bad('仓库满了，先拆解一些');
    const slot = relic ? RELICS[relic].slot : BLUEPRINTS[b.bp].slot, craft = b.craft === 1 ? 1 : 0, lv = p.lv; pay(p, relic ? E.relicCost(p, lv) : E.craftCost(p, lv), relic);
    p.crafts = (p.crafts || 0) + 1; const x = R() * 100, r = p.crafts % 10 === 0 ? 5 : relic ? (x < 25 ? 5 : 4) : x < 6 ? 5 : x < 30 ? 4 : 3, it = E.rollItem(p, R, { lv, r, slot, maker: relic ? 'lamp' : BLUEPRINTS[b.bp].maker, craft }); if (relic) it.relic = relic; p.items.push(it);
    return view(id, commit(id, p), { item: it });
  },
  'blueprint'(id, b) { const p = touch(id), B = own(BLUEPRINTS, b.bp) || bad('没有这张图纸'); if (own(p.bps, b.bp)) bad('已经有这张图纸了'); if (p.pages < B.pages) bad('图纸残页不够'); p.pages -= B.pages; p.bps[b.bp] = 1; return view(id, commit(id, p)); },
  'frame'(id, b) { const p = touch(id), F = own(FRAMES, b.f) || bad('没有这台机体'); if (own(p.frames, b.f)) bad('已经拥有这台机体'); if (!F.get.pages) bad(`通关 ${F.get.stage} 后获得`); if (p.pages < F.get.pages) bad('图纸残页不够'); p.pages -= F.get.pages; p.frames[b.f] = { n: 0 }; return view(id, commit(id, p)); },
  'squad'(id, b) { const p = touch(id), s = b.squad, pl = b.pilots || []; if (!Array.isArray(s) || s.length !== 3 || new Set(s).size !== 3 || !s.every((f) => E.hasFrame(p, f))) bad('编队需要三台不同的机体'); const q = [0, 1, 2].map((i) => (E.pilotOk(p, pl[i]) ? pl[i] : '')); const seen = new Set(); p.squad = [...s]; p.pilots = q.map((x) => (x && !seen.has(x) ? (seen.add(x), x) : '')); return view(id, commit(id, p)); },
  'card'(id, b) { const p = touch(id); if (!own(FRAMES, b.f)) bad('没有这台机体'); const c = b.card ? E.cleanCard(b.card) : null; if (b.card && (!c || !c.rules.length)) bad('战术卡至少要有一条规则'); if (c) p.cards[b.f] = c; else delete p.cards[b.f]; return view(id, commit(id, p)); },
  'room'(id, b) { const p = touch(id); if (!own(E.ROOMS, b.id)) bad('没有这个房间'); const l = E.roomLv(p, b.id); if (l >= 10) bad('已经是最高级'); pay(p, E.roomCost(l)); p.rooms[b.id] = l + 1; return view(id, commit(id, p)); },
  'route'(id, b) {
    const p = touch(id), auto = b.auto === true;
    const stage = auto ? STAGES.findLast(s => E.cleared(p, s.id))?.id : b.stage;
    if (!E.cleared(p, stage)) bad('只能选择通关过的关卡');
    const off = E.settleOffline(p, Date.now(), R);
    p.route = stage; p.routePinned = !auto;
    return view(id, commit(id, p), { off });
  },
  'plain'() { const now = Date.now(); return { ok: 1, n: db.playerCount(), lights: db.lights(400).map((r) => [r.id, r.name, r.lv, r.stage, Math.round((now - r.seen) / 60000)]), top: db.top() }; },
  'raid'(id) { return { ok: 1, ...raid.info(id) }; },
  'raid/claim'(id) { const p = touch(id), g = raid.claim(id, p, R); if (!g) bad('现在没有可以领取的奖励'); return view(id, commit(id, p), { gain: g, raid: raid.info(id) }); },
  'test'(id, b) {
    if (!TEST) bad('测试工具没有开启', 403); const p = touch(id);
    if (b.do === 'mats') { p.coin += 200000; p.steel += 5000; p.ember += 600; p.pages += 300; for (const k in RELICS) p.mats[k] = (p.mats[k] || 0) + 24; }
    else if (b.do === 'level') { p.lv = Math.min(E.MAX_LV, p.lv + 10); p.xp = 0; }
    else if (b.do === 'stages') { for (const s of STAGES) if (s.i < STAGES.length - 1) p.clear[s.id] = 1; if (!p.route) { p.route = '1-1'; p.offAt = Date.now(); } for (const k in RELICS) p.bps['relic.' + k] = 1; for (const f of FRAME_IDS) if (!p.frames[f]) p.frames[f] = { n: 0 }; }
    else if (b.do === 'glow') p.glow = E.glowCap(p);
    else if (b.do === 'offline') { if (!p.route) bad('先通关一场战斗'); p.offAt -= 8 * 3600e3; commit(id, p); return routes.me(id); }
    else if (b.do === 'gear') { for (const s in SLOTS) { const it = E.rollItem(p, R, { lv: p.lv, r: 4, slot: s, craft: randomInt(0, 2) }); it.plus = 6; p.items.push(it); p.equip[s] = it.id; } }
    return view(id, commit(id, p));
  },
};
