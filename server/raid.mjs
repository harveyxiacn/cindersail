// 世界首领：每 2 小时换一位，全服共享进度；单个房间最多 8 人，不足 4 人由余辉投影补位。
import * as db from './db.mjs';
import * as E from '../shared/economy.js';
import { createBattle, step, fork, hashState, byId, HZ } from '../shared/kernel.js';
import { applyEntry, cleanCmd, cleanOrder } from '../shared/replay.js';
import { BOSSES, RAID_IDS } from '../shared/bosses.js';
import { STAGES } from '../shared/stages.js';
import { FRAMES, PILOTS } from '../shared/frames.js';
import { CARDS, defaultCard } from '../shared/orders.js';

const LEN = 2 * 3600e3, SYNC = 30, MAX = 8, FILL = 4, WAIT = +(process.env.CINDER_WAIT || 12), FULL_RUNS = 3;
export const MILES = [0.25, 0.5, 0.75, 1];

export function current() {
  const now = Date.now(); let r = db.raid.now(now); if (r) return r;
  const last = db.raid.last(), i = last ? (RAID_IDS.indexOf(last.boss) + 1) % RAID_IDS.length : 0, people = last ? db.raid.count(last.id) : 0;
  const start = Math.floor(now / LEN) * LEN; db.raid.add(RAID_IDS[i], start, start + LEN, Math.max(4, Math.round(people * 1.5))); return db.raid.now(now);
}
export function info(pid) {
  const r = current(), me = pid ? db.raid.mine(r.id, pid) : null, prog = r.dmg / r.goal;
  return { boss: r.boss, starts: r.starts, ends: r.ends, goal: r.goal, dmg: Math.round(r.dmg * 100) / 100, prog, miles: MILES, me: { dmg: me?.dmg || 0, runs: me?.runs || 0, claimed: me?.claimed || 0, full: FULL_RUNS, back: [...rooms].some((x) => x.B?.status === 'run' && (x.lost.has(pid) || [...x.seats.values()].some((s) => s.pid === pid))) }, top: db.raid.top(r.id), people: db.raid.count(r.id), rooms: [...rooms].filter((x) => x.raid === r.id && x.B?.status !== 'win').map((x) => ({ n: x.seats.size, hp: x.B ? hpOf(x.B) : 1, on: !!x.B })) };
}
export function claim(pid, p, R) {
  const r = current(), me = db.raid.mine(r.id, pid); if (!me) return null; const prog = r.dmg / r.goal; let n = me.claimed; const from = n; while (n < MILES.length && prog >= MILES[n]) n++;
  if (n === from || !db.raid.claim(n, r.id, pid)) return null;
  const k = n - from, g = { coin: E.coinUnit(p.lv) * 6 * k, steel: 25 * k, ember: 6 * k, pages: 5 * k, mats: { [r.boss]: 3 * k }, items: [], xp: 150 * k };
  if (n === MILES.length) g.items.push(E.rollItem(p, R, { lv: p.lv, r: 4 })); E.apply(p, g); return g;
}
function runGain(p, boss, share, runs, R, broken) {
  const f = (runs < FULL_RUNS ? 1 : 1 / 3) * Math.min(1, 0.35 + share), g = { coin: Math.round(E.coinUnit(p.lv) * 7 * f), steel: Math.round(26 * f), ember: Math.round(8 * f), pages: Math.round(6 * f), xp: Math.round(300 * f), mats: { [boss]: Math.max(1, Math.round((3 + Math.min(5, broken)) * f)) }, items: [] };
  if (runs < FULL_RUNS && share >= 1) g.items.push(E.rollItem(p, R, { lv: p.lv, r: R() < 0.12 ? 5 : R() < 0.5 ? 4 : 3 })); E.apply(p, g); p.stat.raid++; return g;
}

// —— 房间 ——
const rooms = new Set(), KEEP = 90 * HZ, late = new Map(); let api = null;   // 掉线保留席位 90 秒；late：掉线期间打完的，等人回来补送结算
export const _rooms = rooms;      // 给测试用
export const bind = (a) => { api = a; };
const hpOf = (B) => { let h = 0, m = 0; for (const u of B.units) if (u.kind === 'boss') { h += Math.max(0, u.hp); m += u.mhp; } return m ? h / m : 0; };
const bossStage = (boss) => { const s = STAGES.find((x) => x.kind === 'boss' && x.waves[0][0][0] === boss); return { ...s, mul: 1, id: 'raid', lv: SYNC, R: 92 }; }; // 单人关卡的血量系数不带进来
// 等级同步：只保留构筑差异，战力影响压到 0.9–1.25
function spec(p, f, pilot, slot, owner) {
  const k0 = E.statsOf(p), ratio = Math.max(0.9, Math.min(1.25, k0.power / E.stagePower(p.lv))), k = { ...k0.k };
  if (pilot && PILOTS[pilot]) for (const [a, v] of Object.entries(PILOTS[pilot].k)) k[a] = (k[a] || 0) + v;
  return { f, p: pilot, name: p.name, owner, atk: Math.round(E.atkBase(SYNC) * ratio * 1.15 * 100) / 100, hp: Math.round(12 * E.atkBase(SYNC) * Math.min(1.15, ratio)), def: Math.min(0.4, k0.def), k, card: E.cleanCard(p.cards?.[f]) || CARDS[defaultCard(f)], drv: 2 };
}
const BOTS = [['shuange', 'abo'], ['cetian', 'huosanjiao'], ['huisheng', 'wenrensu'], ['liangjia', 'tiandachun'], ['fajing', 'zhuangbuyi']];
const botSpec = (i) => { const [f, pl] = BOTS[i % BOTS.length]; return { f, p: pl, name: PILOTS[pl].n + '·投影', owner: 0, bot: 1, atk: E.atkBase(SYNC), hp: Math.round(12 * E.atkBase(SYNC)), def: 0, k: { ...PILOTS[pl].k }, card: CARDS[defaultCard(f)], drv: 2 }; };
const scaleFor = (n) => 0.5 + 0.5 * n;

class Room {
  constructor(r) { this.raid = r.id; this.boss = r.boss; this.seats = new Map(); this.left = WAIT * HZ; this.B = null; this.cmds = {}; this.pend = []; this.out = []; this.slot = 0; this.done = 0; this.lost = new Map(); rooms.add(this); }
  join(ws, pid, p, f, pilot, drv) {
    const s = { ws, pid, f, pilot, drv, name: p.name, uid: 0, dmgSlot: this.slot++, rate: 0 }; this.seats.set(ws, s); ws.room = this;
    if (!this.B) this.lobby();
    else { const bots = this.B.units.filter((u) => u.kind === 'frame' && this.botIds?.has(u.id)); if (bots.length) { this.pend.push(['x', bots[0].id]); this.botIds.delete(bots[0].id); }
      const n = this.B.units.filter((u) => u.kind === 'frame').length, sp = { ...spec(p, f, pilot, s.dmgSlot, pid), drv, grow: bots.length ? 1 : scaleFor(n + 1) / scaleFor(n) }; s.spec = sp; this.pend.push(['j', 0, sp, s.dmgSlot]); s.wait = 1; }
  }
  // quit：自己点了离开。否则当作掉线，机体交给战术卡，席位留着
  leave(ws, quit) {
    const s = this.seats.get(ws); if (!s) return; this.seats.delete(ws); ws.room = null; if (s.spec) s.spec.drv = 2;
    if (this.B?.status === 'run' && s.uid) { this.pend.push(['d', s.uid, 2]); if (!quit) { s.until = this.B.t + KEEP; this.lost.set(s.pid, s); } }
    if (!this.vacant() && !this.B) this.lobby();
  }
  vacant() { if (this.seats.size || this.lost.size) return false; rooms.delete(this); this.closed = 1; return true; }
  back(ws, s, drv) { this.lost.delete(s.pid); Object.assign(s, { ws, drv, wait: 0, fresh: 0, join: 1 }); this.seats.set(ws, s); ws.room = this; this.pend.push(['d', s.uid, drv]); }
  cast(o) { const s = JSON.stringify(o); for (const q of this.seats.values()) if (!q.wait) q.ws.send(s); }
  lobby() { this.cast({ k: 'lobby', boss: this.boss, left: Math.ceil(this.left / HZ), seats: [...this.seats.values()].map((s) => [s.name, s.f, s.drv]) }); }
  begin() {
    const list = [...this.seats.values()], squad = []; for (const s of list) { const p = api.load(s.pid); squad.push({ ...spec(p, s.f, s.pilot, s.dmgSlot, s.pid), drv: s.drv }); }
    const nb = Math.max(0, FILL - squad.length); for (let i = 0; i < nb; i++) squad.push(botSpec(i));
    const st = bossStage(this.boss); this.init = { seed: (Math.random() * 2 ** 31) | 0, stage: st, refHp: Math.round(12 * E.atkBase(SYNC)), mobHp: Math.round(6.75 * E.atkBase(SYNC)), squad, coop: 1, scale: scaleFor(squad.length) * 0.62, limit: 480 };
    this.B = createBattle(this.init); this.slot = squad.length; const fr = this.B.units.filter((u) => u.kind === 'frame'); this.botIds = new Set(); fr.forEach((u, i) => { if (list[i]) { list[i].uid = u.id; list[i].dmgSlot = u.slot; } else this.botIds.add(u.id); });
    for (const s of list) s.ws.send(JSON.stringify({ k: 'go', init: this.init, you: s.uid }));
  }
  tick() {
    if (this.closed) return;
    if (!this.B) { this.left--; if (this.left % HZ === 0) this.lobby(); if (this.left <= 0 || this.seats.size >= MAX) this.begin(); return; }
    const B = this.B; if (B.status !== 'run') return;
    if (this.lost.size && B.t % HZ === 0) { for (const [id, s] of this.lost) if (s.until <= B.t) this.lost.delete(id); if (this.vacant()) return; }
    for (const e of this.pend) { const row = [B.t, ...e]; const before = B.nid; applyEntry(B, this.cmds, row); if (e[0] === 'j') { const s = [...this.seats.values()].find((x) => x.wait && x.dmgSlot === e[3]); if (s) { s.uid = before; s.fresh = 1; } } this.out.push(row); }
    this.pend = []; step(B, this.cmds);
    for (const s of this.seats.values()) if (s.fresh) { s.fresh = 0; s.wait = 0; s.join = 1; }
    if (B.t % 2 === 0 || B.status !== 'run') { const m = { k: 't', t: B.t, e: this.out }; if (B.t % 60 === 0) m.h = hashState(B); this.out = [];
      const txt = JSON.stringify(m); for (const s of this.seats.values()) { if (s.wait) continue; if (s.join) { s.join = 0; s.ws.send(this.snap(s)); } else s.ws.send(txt); if (s.ws.backlog() > 1e6) s.ws.close(1013); } }
    if (B.status !== 'run') this.finish();
  }
  snap(s) { const { init, st, ev, ...rest } = this.B; return JSON.stringify({ k: 'snap', init: this.init, B: rest, cmds: this.cmds, you: s.uid }); }
  finish() {
    const B = this.B, won = B.status === 'win', share = 1 - hpOf(B), total = Object.values(B.dmg).reduce((a, b) => a + b, 0) || 1; let r = db.raid.get(this.raid); db.raid.dmg(share, this.raid);
    const seats = [...this.seats.values(), ...this.lost.values()], people = seats.length || 1, now = Date.now(); for (const [id, l] of late) if (now - l.at > 6e5) late.delete(id);
    for (const s of seats) { try { const p = api.touch(s.pid), mine = db.raid.mine(this.raid, s.pid), runs = mine?.runs || 0; db.raid.part(this.raid, s.pid, share / people); const g = runGain(p, this.boss, share, runs, Math.random, B.broken.length); api.commit(s.pid, p); const txt = JSON.stringify({ k: 'end', win: won, why: B.why, share, mine: (B.dmg[s.dmgSlot] || 0) / total, rank: [...B.units].filter((u) => u.kind === 'frame').map((u) => [u.name || FRAMES[u.f].n, u.f, Math.round(((B.dmg[u.slot] || 0) / total) * 1000) / 10]).sort((a, b) => b[2] - a[2]), gain: g, p }); if (this.lost.has(s.pid)) late.set(s.pid, { txt, at: now }); else s.ws.send(txt); } catch (e) { console.error('raid finish', e); } }
    for (const s of seats) s.ws.room = null; rooms.delete(this); this.closed = 1;
  }
}
let next = Date.now(); const loop = setInterval(() => { const now = Date.now(); if (now - next > 1000) next = now - 100; while (next <= now) { for (const r of rooms) { try { r.tick(); } catch (e) { console.error('room', e); r.closed = 1; rooms.delete(r); for (const s of r.seats.values()) { s.ws.room = null; s.ws.send(JSON.stringify({ k: 'err', m: '房间出错了，请重新加入' })); } } } next += 1000 / HZ; } }, 8); loop.unref();

export function onSocket(ws) {
  let pid = 0, n = 0, t0 = Date.now(); const say = (m) => ws.send(JSON.stringify({ k: 'err', m }));
  const timer = setTimeout(() => { if (!pid) ws.close(1008); }, 8000); timer.unref();
  ws.onclose = () => { clearTimeout(timer); ws.room?.leave(ws); };
  ws.onmessage = (txt) => {
    const now = Date.now(); if (now - t0 > 1000) { t0 = now; n = 0; } if (++n > 90) return ws.close(1008);
    let m; try { m = JSON.parse(txt); } catch { return ws.close(1007); } if (!m || typeof m !== 'object') return;
    if (m.k === 'hi') { pid = db.findByCode(m.code) || 0; if (!pid) { say('续灯码不对'); return ws.close(1008); } return ws.send(JSON.stringify({ k: 'hi', raid: info(pid) })); }
    if (!pid) return;
    if (m.k === 'join') {
      if (ws.room) return; const p = api.touch(pid); if (!E.hasFrame(p, m.f)) return say('你还没有这台机体'); for (const r of rooms) for (const s of r.seats.values()) if (s.pid === pid) s.ws.close(4001);   // 同一个存档只留最新的连接
      const cur = current(), pilot = E.pilotOk(p, m.p) ? m.p : '', drv = [0, 1, 2].includes(m.drv) ? m.drv : 0;
      for (const r of rooms) { const s = r.lost.get(pid); if (s && r.B.status === 'run') return r.back(ws, s, drv); }
      const l = late.get(pid); late.delete(pid); if (m.back) return l ? ws.send(l.txt) : say('这场战斗已经结束了');
      let room = null; for (const r of rooms) if (r.raid === cur.id && !r.closed && r.seats.size + r.lost.size < MAX && (!r.B || (r.B.status === 'run' && hpOf(r.B) > 0.4))) { room = r; if (!r.B) break; } (room || new Room(cur)).join(ws, pid, p, m.f, pilot, drv); return;
    }
    const r = ws.room, s = r?.seats.get(ws); if (!r) return;
    if (m.k === 'leave') return r.leave(ws, 1);
    if (!r.B || !s.uid) return;
    if (m.k === 'c' && Array.isArray(m.c)) { const c = cleanCmd(m.c); r.pend = r.pend.filter((e) => !(e[0] === 'c' && e[1] === s.uid && e[4] < 0 )); r.pend.push(['c', s.uid, c.mx, c.mz, c.ly, c.b, c.tgt, c.part]); }
    else if (m.k === 'o' && Array.isArray(m.o)) { const o = cleanOrder(m.o); if (o) r.pend.push(['o', s.uid, o.k, o.tgt, o.part, o.x, o.z, o.ly, o.a]); }
    else if (m.k === 'd') { const d = m.d | 0; if (d >= 0 && d <= 2) { s.drv = d; r.pend.push(['d', s.uid, d]); } }
    else if (m.k === 'sig') { const i = m.n | 0; if (i >= 0 && i < 6 && now - s.rate > 1500) { s.rate = now; r.cast({ k: 'sig', id: s.uid, n: i }); } }
    else if (m.k === 'sync') ws.send(r.snap(s));
  };
}
export const stats = () => ({ rooms: rooms.size, seats: [...rooms].reduce((n, r) => n + r.seats.size, 0) });
