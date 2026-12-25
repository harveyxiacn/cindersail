// 存档：一名玩家一行，内容是 JSON。node:sqlite 是 Node 自带的，不需要装依赖。
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { createHash, randomBytes } from 'node:crypto';

const dir = process.env.CINDER_DATA || new URL('../data/', import.meta.url).pathname;
if (dir !== ':memory:') mkdirSync(dir, { recursive: true });
const db = new DatabaseSync(dir === ':memory:' ? ':memory:' : dir.replace(/\/?$/, '/') + 'cinder.db');
db.exec(`PRAGMA journal_mode=WAL; PRAGMA synchronous=NORMAL; PRAGMA busy_timeout=3000;
CREATE TABLE IF NOT EXISTS players(id INTEGER PRIMARY KEY, code_hash TEXT UNIQUE NOT NULL, name TEXT NOT NULL, lv INTEGER NOT NULL DEFAULT 1, power INTEGER NOT NULL DEFAULT 0, stage INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL, seen INTEGER NOT NULL, data TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS battles(id TEXT PRIMARY KEY, player INTEGER NOT NULL, stage TEXT NOT NULL, seed INTEGER NOT NULL, init TEXT NOT NULL, lit INTEGER NOT NULL, at INTEGER NOT NULL, state TEXT NOT NULL DEFAULT 'open');
CREATE INDEX IF NOT EXISTS battles_player ON battles(player, state);
CREATE TABLE IF NOT EXISTS raids(id INTEGER PRIMARY KEY, boss TEXT NOT NULL, starts INTEGER NOT NULL, ends INTEGER NOT NULL, goal REAL NOT NULL, dmg REAL NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS raid_parts(raid INTEGER NOT NULL, player INTEGER NOT NULL, dmg REAL NOT NULL DEFAULT 0, runs INTEGER NOT NULL DEFAULT 0, claimed INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(raid, player));`);

const q = (s) => db.prepare(s);
const S = {
  byHash: q('SELECT id, data FROM players WHERE code_hash=?'), byId: q('SELECT id, data FROM players WHERE id=?'),
  add: q('INSERT INTO players(code_hash,name,created,seen,data) VALUES(?,?,?,?,?)'),
  save: q('UPDATE players SET name=?, lv=?, power=?, stage=?, seen=?, data=? WHERE id=?'),
  lights: q('SELECT id, name, lv, stage, seen FROM players ORDER BY seen DESC LIMIT ?'), count: q('SELECT COUNT(*) n FROM players'),
  top: q('SELECT name, lv, power, stage FROM players ORDER BY stage DESC, power DESC LIMIT 20'),
  bAdd: q('INSERT INTO battles(id,player,stage,seed,init,lit,at) VALUES(?,?,?,?,?,?,?)'), bGet: q("SELECT * FROM battles WHERE id=? AND player=? AND state='open'"),
  bHold: q("UPDATE battles SET state='busy' WHERE id=? AND state='open'"), bFree: q("UPDATE battles SET state='open' WHERE id=? AND state='busy'"), bEnd: q("UPDATE battles SET state=?, init='' WHERE id=? AND state='busy'"), bVoid: q("UPDATE battles SET state='void', init='' WHERE player=? AND state='open'"), bPrune: q('DELETE FROM battles WHERE at<?'),
  rNow: q('SELECT * FROM raids WHERE starts<=? AND ends>? ORDER BY id DESC LIMIT 1'), rLast: q('SELECT * FROM raids ORDER BY id DESC LIMIT 1'), rGet: q('SELECT * FROM raids WHERE id=?'),
  rAdd: q('INSERT INTO raids(boss,starts,ends,goal) VALUES(?,?,?,?)'), rDmg: q('UPDATE raids SET dmg=dmg+? WHERE id=?'),
  pAdd: q('INSERT INTO raid_parts(raid,player,dmg,runs) VALUES(?,?,?,1) ON CONFLICT(raid,player) DO UPDATE SET dmg=dmg+excluded.dmg, runs=runs+1'),
  pGet: q('SELECT * FROM raid_parts WHERE raid=? AND player=?'), pClaim: q('UPDATE raid_parts SET claimed=? WHERE raid=? AND player=? AND claimed<?'),
  pTop: q('SELECT p.name, r.dmg, r.runs FROM raid_parts r JOIN players p ON p.id=r.player WHERE r.raid=? ORDER BY r.dmg DESC LIMIT 10'), pCount: q('SELECT COUNT(*) n FROM raid_parts WHERE raid=?'),
};
db.exec("UPDATE battles SET state='open' WHERE state='busy'");      // 上次结算到一半就停机的战斗，允许重新结算
const sha = (s) => createHash('sha256').update(s).digest('hex');
const AL = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';     // 去掉易混的 I L O 0 1
export function makeCode() { const b = randomBytes(20); let s = ''; for (let i = 0; i < 20; i++) s += (i && i % 5 === 0 ? '-' : '') + AL[b[i] % AL.length]; return s; }
export const normCode = (c) => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/(.{5})(?=.)/g, '$1-');

const cache = new Map();      // id -> 存档对象；单进程，内存里的就是权威
export function createPlayer(name, profile) { const code = makeCode(), now = Date.now(); const r = S.add.run(sha(code), name, now, now, JSON.stringify(profile)); const id = Number(r.lastInsertRowid); cache.set(id, { p: profile, seen: now }); return { id, code }; }
export function findByCode(code) { const r = S.byHash.get(sha(normCode(code))); return r ? r.id : null; }
export function load(id) { let c = cache.get(id); if (!c) { const r = S.byId.get(id); if (!r) return null; c = { p: JSON.parse(r.data), seen: 0 }; cache.set(id, c); if (cache.size > 2000) cache.delete(cache.keys().next().value); } return c.p; }
export function save(id, p, power, stage) { const now = Date.now(); S.save.run(p.name, p.lv, power, stage, now, JSON.stringify(p), id); }
export const lights = (n = 400) => S.lights.all(n), playerCount = () => S.count.get().n, top = () => S.top.all();
export const battle = { add: (...a) => S.bAdd.run(...a), get: (id, pl) => S.bGet.get(id, pl), hold: (id) => S.bHold.run(id).changes === 1, free: (id) => S.bFree.run(id), end: (st, id) => S.bEnd.run(st, id).changes, void: (pl) => S.bVoid.run(pl), prune: (t) => S.bPrune.run(t) };
export const raid = { now: (t) => S.rNow.get(t, t), last: () => S.rLast.get(), get: (id) => S.rGet.get(id), add: (...a) => Number(S.rAdd.run(...a).lastInsertRowid), dmg: (d, id) => S.rDmg.run(d, id), part: (r, pl, d) => S.pAdd.run(r, pl, d), mine: (r, pl) => S.pGet.get(r, pl), claim: (n, r, pl) => S.pClaim.run(n, r, pl, n).changes, top: (r) => S.pTop.all(r), count: (r) => S.pCount.get(r).n };
export const close = () => db.close();
