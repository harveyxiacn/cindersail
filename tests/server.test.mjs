// 真实启动一个服务进程，走一遍账号、战斗、打造、离线
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
const PORT = 4899, U = `http://127.0.0.1:${PORT}`; let proc, code, p;
const call = async (n, b = {}, c = code) => { const r = await fetch(`${U}/api/${n}`, { method: 'POST', headers: { 'content-type': 'application/json', ...(c ? { 'x-code': c } : {}) }, body: JSON.stringify(b) }); return { s: r.status, ...(await r.json()) }; };
before(async () => { proc = spawn(process.execPath, ['--no-warnings', '--v8-pool-size=1', 'server/main.mjs'], { env: { ...process.env, PORT, CINDER_DATA: ':memory:', CINDER_TEST: '1', CINDER_WORKERS: '1', UV_THREADPOOL_SIZE: '1' }, stdio: ['ignore', 'pipe', 'inherit'] }); await new Promise((ok) => proc.stdout.once('data', ok)); });
after(() => proc.kill());
test('建档、登录、错误的续灯码', async () => { const r = await call('session', { name: '测试员' }, ''); assert.equal(r.ok, 1); code = r.code; p = r.p; assert.equal(p.name, '测试员'); assert.equal((await call('session', { code: code.toLowerCase().replace(/-/g, ' ') }, '')).ok, 1); assert.equal((await call('me', {}, 'AAAAA-BBBBB-CCCCC-DDDDD')).s, 401); });
test('名字不接受标签', async () => { assert.equal((await call('rename', { name: '<b>x</b>' })).s, 400); });
test('放映战斗由服务器复算并结算，重复结算被拒绝', async () => { const s = await call('battle/start', { stage: '1-1', lit: true, drv: 2 }); assert.equal(s.ok, 1); const r = await call('battle/finish', { id: s.id, log: [] }); assert.equal(r.res.win, true); assert.ok(r.gain.first && r.gain.xp > 0 && r.p.clear['1-1']); assert.equal(r.p.glow, 114); assert.equal((await call('battle/finish', { id: s.id, log: [] })).s, 400); });
test('伪造胜利拿不到奖励：手操但没有任何操作会输', async () => { const s = await call('battle/start', { stage: '1-2', lit: true, drv: 0 }); const log = [[0, 'd', 2, 0], [0, 'd', 3, 0]]; const r = await call('battle/finish', { id: s.id, log, win: true }); assert.equal(r.res.win, false); assert.ok(!r.p.clear['1-2']); });
test('未解锁关卡不能进', async () => { assert.equal((await call('battle/start', { stage: '5-1' })).s, 400); });
test('打造、强化、拆解、图纸', async () => { await call('test', { do: 'mats' }); const c = await call('craft', { bp: 'lamp.cannon', craft: 1 }); assert.equal(c.item.craft, 1); const e = await call('enhance', { id: c.item.id, n: 5 }); assert.equal(e.p.items.find((i) => i.id === c.item.id).plus, 5); assert.equal((await call('craft', { bp: 'sand.heavy' })).s, 400); assert.equal((await call('blueprint', { bp: 'sand.heavy' })).ok, 1); assert.equal((await call('salvage', { ids: [e.p.equip.cannon] })).s, 400); assert.equal((await call('salvage', { ids: [c.item.id] })).got.n, 1); });
test('传入原型上的名字一律拒绝，存档不受影响', async () => { const a = (await call('me')).p; for (const k of ['__proto__', 'constructor']) for (const [n, b] of [['battle/start', { stage: k }], ['battle/sweep', { stage: k }], ['route', { stage: k }], ['room', { id: k }], ['frame', { f: k }], ['card', { f: k, card: { rules: [{ c: 'always', o: 'press' }] } }], ['blueprint', { bp: k }], ['craft', { bp: k }], ['squad', { squad: ['dengxin', 'shuange', k] }]]) assert.equal((await call(n, b)).s, 400, n + ' ' + k); const s = await call('squad', { squad: ['dengxin', 'shuange', 'cetian'], pilots: ['__proto__', 'abo', ''] }); assert.deepEqual(s.p.pilots, ['', 'abo', '']); const z = (await call('me')).p; for (const k of ['coin', 'steel', 'pages']) assert.ok(Number.isFinite(z[k]) && z[k] >= a[k], k); });
test('快速放映', async () => { const g = (await call('me')).p.glow; const r = await call('battle/sweep', { stage: '1-1', n: 3 }); assert.equal(r.sum.runs, 3); assert.equal(r.p.glow, g - 6 * r.sum.wins); });
test('离线 8 小时', async () => { const r = await call('test', { do: 'offline' }); assert.ok(r.off && r.off.h > 7.9 && r.off.box === 1 && r.off.xp > 300); });

test('空续灯码不能意外新建存档，试驾不能作为战役结算', async () => {
  assert.equal((await call('session',{code:''},'')).s,401);
  assert.equal((await call('battle/start',{stage:'trial'})).s,400);
});
test('定格缺少后续指令时，不能将未结束的战斗计为战败或获取战录', async () => {
  const start = await call('battle/start',{stage:'1-1',lit:true,drv:1});
  const end = await call('battle/finish',{id:start.id,log:[]});
  assert.equal(end.s,400);
  const {p} = await call('me');
  for (const k of ['stat','xp','lv','glow']) assert.deepEqual(p[k],start.p[k]);
});
test('撤退不消耗余辉、不计战败、不发战录，记录不能重用', async () => {
  const start = await call('battle/start',{stage:'1-1',lit:true});
  const end = await call('battle/finish',{id:start.id,quit:1});
  assert.ok(end.res.quit);
  for (const k of ['stat','glow','xp','lv','frames']) assert.deepEqual(end.p[k],start.p[k]);
  assert.equal((await call('battle/finish',{id:start.id})).s,400);
});
test('首领构件遵循第十件保底且能选择工艺',async () => {
  await call('test',{do:'stages'});
  let {p} = await call('test',{do:'mats'});
  while ((p.crafts || 0) % 10 !== 9) {
    const r = await call('craft',{bp:'lamp.blade'});
    assert.ok(r.item); p = r.p;
  }
  const r = await call('craft',{bp:'relic.wumian',craft:1});
  assert.equal(r.item.r,5); assert.equal(r.item.craft,1);
});
test('固定放映路线并恢复自动选择进度最远的一关',async () => {
  const r = await call('route',{stage:'1-1'});
  assert.equal(r.p.routePinned,true);
  const a = await call('route',{auto:true});
  assert.equal(a.p.route,'8-5'); assert.equal(a.p.routePinned,false);
});
