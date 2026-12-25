// 真实启动一个服务进程，走一遍账号、战斗、打造、离线、联机
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createBattle, step } from '../shared/kernel.js';
import { applyEntry } from '../shared/replay.js';
import { hashState } from '../shared/kernel.js';
const PORT = 4899, U = `http://127.0.0.1:${PORT}`; let proc, code, p;
const call = async (n, b = {}, c = code) => { const r = await fetch(`${U}/api/${n}`, { method: 'POST', headers: { 'content-type': 'application/json', ...(c ? { 'x-code': c } : {}) }, body: JSON.stringify(b) }); return { s: r.status, ...(await r.json()) }; };
before(async () => { proc = spawn(process.execPath, ['--no-warnings', 'server/main.mjs'], { env: { ...process.env, PORT, CINDER_DATA: ':memory:', CINDER_TEST: '1' }, stdio: ['ignore', 'pipe', 'inherit'] }); await new Promise((ok) => proc.stdout.once('data', ok)); });
after(() => proc.kill());
test('建档、登录、错误的续灯码', async () => { const r = await call('session', { name: '测试员' }, ''); assert.equal(r.ok, 1); code = r.code; p = r.p; assert.equal(p.name, '测试员'); assert.equal((await call('session', { code: code.toLowerCase().replace(/-/g, ' ') }, '')).ok, 1); assert.equal((await call('me', {}, 'AAAAA-BBBBB-CCCCC-DDDDD')).s, 401); });
test('名字不接受标签', async () => { assert.equal((await call('rename', { name: '<b>x</b>' })).s, 400); });
test('放映战斗由服务器复算并结算，重复结算被拒绝', async () => { const s = await call('battle/start', { stage: '1-1', lit: true, drv: 2 }); assert.equal(s.ok, 1); const r = await call('battle/finish', { id: s.id, log: [] }); assert.equal(r.res.win, true); assert.ok(r.gain.first && r.gain.xp > 0 && r.p.clear['1-1']); assert.equal(r.p.glow, 114); assert.equal((await call('battle/finish', { id: s.id, log: [] })).s, 400); });
test('伪造胜利拿不到奖励：手操但没有任何操作会输', async () => { const s = await call('battle/start', { stage: '1-2', lit: true, drv: 0 }); const log = [[0, 'd', 2, 0], [0, 'd', 3, 0]]; const r = await call('battle/finish', { id: s.id, log, win: true }); assert.equal(r.res.win, false); assert.ok(!r.p.clear['1-2']); });
test('未解锁关卡不能进', async () => { assert.equal((await call('battle/start', { stage: '5-1' })).s, 400); });
test('打造、强化、拆解、图纸', async () => { await call('test', { do: 'mats' }); const c = await call('craft', { bp: 'lamp.cannon', craft: 1 }); assert.equal(c.item.craft, 1); const e = await call('enhance', { id: c.item.id, n: 5 }); assert.equal(e.p.items.find((i) => i.id === c.item.id).plus, 5); assert.equal((await call('craft', { bp: 'sand.heavy' })).s, 400); assert.equal((await call('blueprint', { bp: 'sand.heavy' })).ok, 1); assert.equal((await call('salvage', { ids: [e.p.equip.cannon] })).s, 400); assert.equal((await call('salvage', { ids: [c.item.id] })).got.n, 1); });
test('快速放映', async () => { const g = (await call('me')).p.glow; const r = await call('battle/sweep', { stage: '1-1', n: 3 }); assert.equal(r.sum.runs, 3); assert.equal(r.p.glow, g - 6 * r.sum.wins); });
test('离线 8 小时', async () => { const r = await call('test', { do: 'offline' }); assert.ok(r.off && r.off.h > 7.9 && r.off.box === 1 && r.off.xp > 300); });
test('世界首领：三种打法同场，锁步与服务器状态一致', { timeout: 60000 }, async () => {
  const codes = [code]; for (let i = 0; i < 2; i++) codes.push((await call('session', {}, '')).code);
  const out = await Promise.all(codes.map((c, i) => new Promise((ok, no) => { const ws = new WebSocket(`ws://127.0.0.1:${PORT}/ws`); let B, cmds = {}, checks = 0, you = 0; const to = setTimeout(() => { ws.close(); ok({ checks, B, you }); }, 24000);
    ws.onopen = () => ws.send(JSON.stringify({ k: 'hi', code: c })); ws.onerror = no;
    ws.onmessage = (m) => { m = JSON.parse(m.data); if (m.k === 'hi') ws.send(JSON.stringify({ k: 'join', f: ['dengxin', 'shuange', 'cetian'][i], drv: i })); if (m.k === 'go') { B = createBattle(m.init); you = m.you; } if (m.k === 'snap') { clearTimeout(to); no(new Error('不该需要快照')); }
      if (m.k === 't') { let j = 0; while (B.t < m.t && B.status === 'run') { while (j < m.e.length && m.e[j][0] <= B.t) applyEntry(B, cmds, m.e[j++]); step(B, cmds); } if (m.h !== undefined) { if (m.h !== hashState(B)) { clearTimeout(to); no(new Error('状态不一致 @' + B.t)); } checks++; } if (i === 0 && B.t % 10 === 0) ws.send(JSON.stringify({ k: 'c', c: [Math.sin(B.t / 40), 0.3, -1, 1, 0, -1] })); if (i === 1 && B.t % 90 === 0) ws.send(JSON.stringify({ k: 'o', o: ['press', 0, -1, 0, 0, -1, 80] })); } }; })));
  for (const o of out) assert.ok(o.checks >= 4, 'checks ' + o.checks); assert.equal(new Set(out.map((o) => o.you)).size, 3);
});
