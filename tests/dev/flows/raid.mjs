// 世界首领：浏览器里一人手操，另一人（Node 客户端）中途加入，核对两边推进是否一致
import { hashState, step } from '../../../shared/kernel.js';
import { applyEntry } from '../../../shared/replay.js';
export default async (T) => {
  const { page } = T, see = (s, t = 60000) => page.waitForSelector(s, { timeout: t }), state = () => page.evaluate(() => { const s = window.__G.sess; return s && { t: s.B.t, srv: s.srvT, mode: s.mode, desync: s.desync, squad: s.squad().map((u) => u.name || u.f), boss: Math.round((s.B.units.find((u) => u.kind === 'boss')?.hp / s.B.units.find((u) => u.kind === 'boss')?.mhp) * 100) }; });
  await page.goto(T.url); await see('.title'); await page.evaluate(async () => { const r = await (await fetch('./api/session', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"name":"听潮人"}' })).json(); localStorage.setItem('cindersail.code', JSON.stringify(r.code)); localStorage.setItem('cindersail.tips', '["m1","m2","go","go2","blaze","vent","orange","red","part","over"]'); });
  for (const d of ['stages', 'level', 'level', 'gear']) await T.api('test', { do: d }); await page.goto(T.url); await see('.home'); await page.evaluate(() => window.__G.go('raid')); await see('.pool'); await page.click('.pane .btn.pri.big'); await see('.lobby'); await T.shot('raid-lobby'); await see('.hud', 30000);
  await page.evaluate(() => { const s = window.__G.sess; s.input.auto = true; }); await T.sleep(6000); await T.shot('raid-hand'); T.log('开打', JSON.stringify(await state()));
  // 第二个人中途加入，自己跑内核核对哈希
  const code = (await (await fetch(T.url + 'api/session', { method: 'POST', body: '{"name":"补船人"}' })).json()).code, ws = new WebSocket(T.url.replace('http', 'ws') + 'ws'); let B, cmds, ok = 0, bad = 0, you = 0;
  ws.onopen = () => ws.send(JSON.stringify({ k: 'hi', code })); ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.k === 'hi') ws.send(JSON.stringify({ k: 'join', f: 'shuange', drv: 2 })); if (m.k === 'snap') { B = Object.assign(m.B, { init: m.init, st: m.init.stage, ev: [] }); cmds = m.cmds; you = m.you; } if (m.k === 't' && B) { let j = 0; const L = m.e.filter((x) => x[0] >= B.t); while (B.t < m.t && B.status === 'run') { while (j < L.length && L[j][0] <= B.t) applyEntry(B, cmds, L[j++]); step(B, cmds); } if (m.h !== undefined) m.h === hashState(B) ? ok++ : bad++; } };
  await T.sleep(9000); await page.evaluate(() => window.__G.sess.setMode(1)); await T.sleep(2500); await T.shot('raid-macro'); T.log('加入后', JSON.stringify(await state()), '第二人', JSON.stringify({ you, ok, bad })); await page.evaluate(() => window.__G.sess.setMode(2)); await T.sleep(5000); T.log('放映', JSON.stringify(await state())); await T.shot('raid-show');
  ws.close(); const s = await state(); if (!s || s.desync || bad || ok < 3 || s.srv - s.t > 90) throw new Error('联机不一致或跟不上 ' + JSON.stringify({ s, ok, bad }));
  await page.evaluate(() => window.__G.sess.o.onQuit(window.__G.sess)); await see('.pool'); T.log('已离开');
};
