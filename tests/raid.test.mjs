// 真实的 WebSocket 联机：三个客户端、三种打法，各自推进内核并核对哈希
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createBattle, step, hashState } from '../shared/kernel.js';
import { applyEntry } from '../shared/replay.js';
const PORT = 4898, U = `http://127.0.0.1:${PORT}`; let proc;
before(async () => { proc = spawn(process.execPath, ['--no-warnings', '--v8-pool-size=1', 'server/main.mjs'], { env: { ...process.env, PORT, CINDER_DATA: ':memory:', CINDER_TEST: '1', CINDER_WAIT: '2', CINDER_WORKERS: '1', UV_THREADPOOL_SIZE: '1' }, stdio: ['ignore', 'pipe', 'inherit'] }); await new Promise((ok) => proc.stdout.once('data', ok)); });
after(() => proc.kill());
test('三种打法同场，锁步与服务器状态一致', { timeout: 40000 }, async () => {
  const codes = []; for (let i = 0; i < 3; i++) codes.push((await (await fetch(U + '/api/session', { method: 'POST', body: '{}' })).json()).code);
  const out = await Promise.all(codes.map((c, i) => new Promise((ok, no) => {
    const ws = new WebSocket(`ws://127.0.0.1:${PORT}/ws`); let B, cmds = {}, checks = 0, you = 0, bytes = 0, t0 = 0; const end = (e) => { ws.close(); e ? no(e) : ok({ checks, you, kb: bytes / 1024 / ((Date.now() - t0) / 1000) }); }; ws.onerror = () => no(new Error('连接失败')); ws.onopen = () => ws.send(JSON.stringify({ k: 'hi', code: c }));
    ws.onmessage = (e) => {
      const m = JSON.parse(e.data); if (m.k === 'hi') ws.send(JSON.stringify({ k: 'join', f: ['dengxin', 'shuange', 'cetian'][i], drv: i })); if (m.k === 'go') { B = createBattle(m.init); you = m.you; t0 = Date.now(); } if (m.k === 'snap') return end(new Error('不该需要快照')); if (m.k !== 't') return;
      bytes += e.data.length; let j = 0; while (B.t < m.t && B.status === 'run') { while (j < m.e.length && m.e[j][0] <= B.t) applyEntry(B, cmds, m.e[j++]); step(B, cmds); }
      if (m.h !== undefined) { if (m.h !== hashState(B)) return end(new Error('状态不一致 @' + B.t)); if (++checks >= 5) return end(); }
      if (i === 0 && B.t % 10 === 0) ws.send(JSON.stringify({ k: 'c', c: [Math.sin(B.t / 40), 0.3, -1, 1, 0, -1] })); if (i === 1 && B.t % 90 === 0) ws.send(JSON.stringify({ k: 'o', o: ['press', 0, -1, 0, 0, -1, 80] }));
    };
  })));
  assert.equal(new Set(out.map((o) => o.you)).size, 3); console.log('每人下行', out.map((o) => o.kb.toFixed(1) + ' KB/s').join('，'));
});
