// 世界首领房间：不走网络，直接推进房间，几秒内打完一整场
import { test } from 'node:test';
import assert from 'node:assert/strict';
Object.assign(process.env, { CINDER_DATA: ':memory:', CINDER_TEST: '1', CINDER_WAIT: '1', CINDER_WORKERS: '1' });
const db = await import('../server/db.mjs'), raid = await import('../server/raid.mjs'), api = await import('../server/api.mjs');
const { createBattle, step, hashState } = await import('../shared/kernel.js'), { applyEntry } = await import('../shared/replay.js');
raid.bind({ touch: api.touch, commit: api.commit, load: db.load });

class Peer {
  // code：用同一个存档再连一次；back：客户端断线重连时会带上
  constructor(name, f, drv, code, back) { this.code = code || api.routes.session(0, { name }).code; this.f = f; this.checks = 0; this.bad = 0; this.snaps = 0; this.ws = { send: (s) => this.on(JSON.parse(s)), close() {}, backlog: () => 0 }; raid.onSocket(this.ws); this.say({ k: 'hi', code: this.code }); this.say({ k: 'join', f, p: '', drv, back }); }
  say(o) { this.ws.onmessage(JSON.stringify(o)); }
  on(m) {
    if (m.k === 'go') { this.B = createBattle(m.init); this.cmds = {}; this.you = m.you; this.from = 0; }
    if (m.k === 'snap') { this.B = Object.assign(m.B, { init: m.init, st: m.init.stage, ev: [] }); this.cmds = m.cmds; this.you = m.you; this.from = m.B.t; this.snaps++; }
    if (m.k === 't' && this.B) { const q = m.e.filter((e) => e[0] >= this.from); while (this.B.t < m.t && this.B.status === 'run') { while (q.length && q[0][0] <= this.B.t) applyEntry(this.B, this.cmds, q.shift()); step(this.B, this.cmds); } if (m.h !== undefined) { this.checks++; if (m.h !== hashState(this.B)) this.bad++; } }
    if (m.k === 'end') this.end = m; if (m.k === 'err') this.err = m.m;
  }
}
const frames = (B) => B.units.filter((u) => u.kind === 'frame');
const tick = (r, n) => { for (let i = 0; i < n && !r.closed; i++) r.tick(); };

test('补位、中途加入替下投影、快照重连、掉线托管、结算与领奖', () => {
  const a = new Peer('甲方', 'dengxin', 2), r = [...raid._rooms][0]; assert.ok(r && !r.B); tick(r, 31); assert.ok(r.B, '候场结束应当开打'); assert.equal(frames(r.B).length, 4, '一人加三个投影'); tick(r, 200);
  const b = new Peer('乙方', 'shuange', 2); assert.equal(raid._rooms.size, 1, '应当进同一间'); tick(r, 4); assert.equal(b.snaps, 1); assert.equal(frames(r.B).length, 4, '真人替下一个投影'); assert.notEqual(a.you, b.you); assert.ok(frames(r.B).some((u) => u.id === b.you && u.name === '乙方'));
  tick(r, 187); a.say({ k: 'sync' }); assert.equal(a.snaps, 1); a.say({ k: 'c', c: [0.5, 0.5, -1, 1, 0, -1] }); a.say({ k: 'd', d: 0 }); tick(r, 240); a.say({ k: 'd', d: 1 }); a.say({ k: 'o', o: ['heavy', 0, -1, 0, 0, -1, 80] }); a.say({ k: 'o', o: ['nope', 0] }); tick(r, 240); a.say({ k: 'd', d: 2 });
  assert.ok(a.checks >= 6 && b.checks >= 6, `${a.checks} ${b.checks}`); assert.equal(a.bad + b.bad, 0, '各端状态必须一致');
  b.ws.onclose(); tick(r, 2); assert.equal(r.B.units.find((u) => u.id === b.you).drv, 2, '掉线后由战术卡接手'); let n = 0; while (!r.closed && n++ < 20) tick(r, 1000);
  assert.ok(a.end, '应当收到结算'); assert.equal(a.bad, 0); assert.ok(a.end.gain.xp > 0 && a.end.share > 0.05 && a.end.share <= 1, JSON.stringify(a.end.share)); assert.ok(Math.abs(a.end.rank.reduce((s, x) => s + x[2], 0) - 100) < 2); assert.equal(raid._rooms.size, 0);
  const id = db.findByCode(a.code), cur = raid.current(); assert.equal(raid.info(id).me.runs, 1); const p = api.touch(id); if (cur.dmg / cur.goal < 0.25) assert.equal(raid.claim(id, p, Math.random), null, '进度不够不能领'); db.raid.dmg(cur.goal, cur.id); const g = raid.claim(id, p, Math.random); assert.ok(g.items.length === 1 && g.mats[cur.boss] === 12); assert.equal(raid.claim(id, p, Math.random), null, '不能重复领');
});
test('乱填的机体、驾驶者和指令不会弄崩房间', () => { const a = new Peer('丁方', '__proto__', 0); assert.match(a.err, /机体/); const b = new Peer('戊方', 'dengxin', 1); b.ws.room.seats.get(b.ws).pilot = ''; const r = [...raid._rooms][0]; tick(r, 40); for (const o of [['__proto__', 0], ['constructor'], [], ['move', 1e99, 'x', NaN, null, 7, {}]]) b.say({ k: 'o', o }); b.say({ k: 'c', c: ['a', null, 99, 1e9, -5, 99] }); b.say({ k: 'd', d: 9 }); tick(r, 200); assert.ok(r.B.status === 'run' && !r.closed); assert.equal(b.bad, 0); b.say({ k: 'leave' }); assert.equal(raid._rooms.size, 0); });
test('没有的机体不能参战', () => { const a = new Peer('丙方', 'sichen_not_exist', 0); assert.match(a.err, /机体/); assert.equal(raid._rooms.size, 0); });
test('手操指令到达后真的开火：有伤害、会升温；松手就停', () => {
  for (const r of [...raid._rooms]) { r.closed = 1; raid._rooms.delete(r); } const a = new Peer('己方', 'dengxin', 0), r = [...raid._rooms][0]; tick(r, 32); const me = () => r.B.units.find((u) => u.id === a.you);
  tick(r, 60); assert.equal(r.B.dmg[me().slot] || 0, 0, '没下指令时不该开火'); const boss = r.B.units.find((u) => u.kind === 'boss'); assert.ok(boss, '首领应当已经登场'); a.say({ k: 'c', c: [0, 0.6, -1, 1, boss.id, -1] }); let peak = 0; for (let i = 0; i < 150; i++) { tick(r, 1); peak = Math.max(peak, me().heat); } const d = r.B.dmg[me().slot] || 0; assert.ok(d > 0, '开火后要有伤害'); assert.ok(peak > 5, '开火要升温，最高只有 ' + peak);
  a.say({ k: 'c', c: [0, 0, -1, 0, 0, -1] }); tick(r, 90); const e = r.B.dmg[me().slot]; tick(r, 90); assert.equal(r.B.dmg[me().slot], e, '松手后不该继续开火'); assert.equal(a.bad, 0); assert.equal(hashState(a.B), hashState(r.B));
});
test('断线：席位保留 90 秒，回来还是原来的机体；掉线期间打完也有奖励', () => {
  for (const r of [...raid._rooms]) { r.closed = 1; raid._rooms.delete(r); } const a = new Peer('庚方', 'dengxin', 1), r = [...raid._rooms][0], id = db.findByCode(a.code); tick(r, 40); const n = frames(r.B).length, unit = () => r.B.units.find((u) => u.id === a.you);
  a.ws.onclose(); tick(r, 300); assert.ok(!r.closed && raid._rooms.size === 1, '只剩掉线的人时房间也要留着'); assert.equal(unit().drv, 2); assert.equal(raid.info(id).me.back, true);
  const b = new Peer('', 'shuange', 1, a.code, 1); tick(r, 4); assert.equal(b.snaps, 1); assert.equal(b.you, a.you, '要回到原来的机体'); assert.equal(unit().drv, 1, '打法也要还原'); assert.equal(frames(r.B).length, n, '不能多出一台'); tick(r, 180); assert.ok(b.checks >= 2 && !b.bad, '重连后状态一致');
  // 旧连接还没断，新连接先到：旧的让位，不会占两个席位
  let kicked = 0; b.ws.close = (c) => { kicked = c; b.ws.onclose(); }; const c = new Peer('', 'dengxin', 2, a.code); tick(r, 4); assert.equal(kicked, 4001); assert.equal(c.you, a.you); assert.equal(r.seats.size, 1);
  // 掉线期间打完：奖励进账号，回来补送结算
  c.ws.onclose(); r.B.units.find((u) => u.kind === 'boss').hp = 1; const coin = api.touch(id).coin; let k = 0; while (!r.closed && k++ < 60) tick(r, 30); assert.ok(r.closed && r.B.status === 'win'); assert.ok(api.touch(id).coin > coin, '奖励要入账'); const d = new Peer('', 'dengxin', 2, a.code, 1); assert.ok(d.end?.win && !d.err); assert.equal(raid._rooms.size, 0, '不该因此新开一间'); const e = new Peer('', 'dengxin', 2, a.code, 1); assert.match(e.err, /结束/);
  // 自己点离开，或者超过 90 秒没回来，房间就散
  const f = new Peer('辛方', 'dengxin', 2), q = [...raid._rooms][0]; tick(q, 40); f.ws.onclose(); tick(q, 2650); assert.ok(!q.closed || q.B.status !== 'run'); tick(q, 90); assert.ok(q.closed); const g = new Peer('壬方', 'dengxin', 2), v = [...raid._rooms][0]; tick(v, 40); g.say({ k: 'leave' }); assert.ok(v.closed);
});
