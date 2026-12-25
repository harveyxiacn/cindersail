// 菜单逻辑：真实接口 + DOM 替身，把每页每个按钮都点一遍，任何异常都算失败
import { test } from 'node:test';
import assert from 'node:assert/strict';
Object.assign(process.env, { CINDER_DATA: ':memory:', CINDER_TEST: '1' });
const { install } = await import('./dev/dom-shim.mjs'), body = install();
const db = await import('../server/db.mjs'), raid = await import('../server/raid.mjs'), { routes, Bad, touch, commit } = await import('../server/api.mjs');
raid.bind({ touch, commit, load: db.load }); const calls = [], played = [], errors = [];
// 战斗复算需要线程，这里换成固定结果；其余接口都走真的
globalThis.fetch = async (url, o) => {
  const name = url.replace('./api/', ''), b = JSON.parse(o.body), id = name === 'session' ? 0 : db.findByCode(o.headers['x-code']); calls.push(name);
  try { if (name === 'battle/sweep') { const p = touch(id); return { status: 200, json: async () => ({ ok: 1, now: Date.now(), test: true, p, sum: { runs: 2, wins: 1, xp: 90, coin: 100, steel: 5, ember: 1, pages: 1, mats: { wumian: 2 }, items: [p.items[0]], up: 1, over: 2 } }) }; } const r = await routes[name](id, b); return { status: 200, json: async () => JSON.parse(JSON.stringify(r)) }; } catch (e) { if (!(e instanceof Bad)) errors.push(name + ' ' + e.stack); return { status: e.code || 500, json: async () => ({ ok: 0, m: e.message }) }; }
};
let ws; globalThis.WebSocket = class { constructor() { this.readyState = 1; this.sent = []; ws = this; } send(s) { this.sent.push(JSON.parse(s)); } close() { this.shut = 1; } };
process.on('unhandledRejection', (e) => errors.push('未处理 ' + (e?.stack || e)));

const base = '../public/src/', { G } = await import(base + 'game.js'), net = await import(base + 'net.js'), shell = await import(base + 'ui/shell.js'), result = await import(base + 'ui/result.js');
const pages = { home: (await import(base + 'ui/home.js')).home, map: (await import(base + 'ui/map.js')).map, hangar: (await import(base + 'ui/hangar.js')).hangar, dock: (await import(base + 'ui/dock.js')).dock, tower: (await import(base + 'ui/tower.js')).tower, raid: (await import(base + 'ui/raid.js')).raid };
const night = new Proxy({ towerHeat: 0.5 }, { get: (t, k) => (k in t ? t[k] : () => {}) }); G.night = night; G.ui = result; G.play = (id, o) => played.push([id, o]); G.end = () => {};
G.go = (s, a) => { G.screen = s; if (!shell.mounted()) shell.mount(body); document.querySelector('.home')?.remove(); return pages[s](a); };
const idle = () => new Promise((r) => setTimeout(r, 4)), text = () => body.textContent, closeAll = () => { for (const v of body.querySelectorAll('.veil')) v.remove(); for (const s of body.querySelectorAll('.story .skip')) s.click(); for (const v of body.querySelectorAll('.toasts')) v.replaceChildren(); };
const label = (b) => (b.attrs['aria-label'] || b.textContent).slice(0, 24);
// 点一遍当前页面上的所有按钮。弹窗里的也逐个点：点完一个关掉了，就重新打开再点下一个
const key = (b) => b.parentNode.className + '|' + b.className.replace(/ on\b/, '') + '|' + label(b).replace(/[\d:,.+%-]+/g, '#'), top = () => body.querySelectorAll('.veil').at(-1);
const live = () => [...body.querySelectorAll('.side button'), ...body.querySelectorAll('.menu-ui button')].filter((x) => !x.disabled && !x.closest('.nav'));
async function sweepButtons(page, open, skip = /^$/) {
  const seen = new Set(); let hit = 0;
  while (hit < 260) {
    if (G.screen !== page.split(':')[0] || !shell.mounted()) await open(); await idle(); const b = live().find((x) => !seen.has(key(x)) && !skip.test(label(x))); if (!b) break; const k = key(b), name = label(b); seen.add(k);
    try {
      b.click(); hit++; await idle(); let m = top();
      for (let j = 0; m && j < 12; j++) { if (!m.isConnected) { closeAll(); const again = live().find((x) => key(x) === k); if (!again) break; again.click(); await idle(); m = top(); if (!m) break; } for (const s of m.querySelectorAll('select')) s.fire('change'); const c = m.querySelectorAll('button')[j]; if (!c) break; if (!c.disabled) { c.click(); hit++; await idle(); const n = top(); if (n && n !== m) { n.querySelectorAll('button').at(-1).click(); await idle(); } } }
    } catch (e) { errors.push(`${page}「${name}」${e.stack}`); }
    closeAll();
  }
  return hit;
}
const check = (why) => { assert.deepEqual(errors.splice(0), [], why); assert.ok(!/undefined|NaN|\[object/.test(text()), why + '：' + (text().match(/.{0,30}(undefined|NaN|\[object).{0,30}/) || [])[0]); };

test('新存档：每页都能打开，文字没有缺漏', async () => {
  await net.login({ name: '试灯人' }); for (const p of Object.keys(pages)) { await G.go(p); await idle(); check(p); assert.ok(text().length > 60, p); }
  await G.go('home'); assert.match(text(), /第三十七盏灯/); assert.match(text(), /1-1/); await G.go('map'); assert.match(text(), /修灯|末檐镇/);
});
test('新存档：把所有按钮点一遍', { timeout: 60000 }, async () => { let n = 0; for (const p of Object.keys(pages)) { await G.go(p); await idle(); n += await sweepButtons(p, () => G.go(p), /测试工具/); check(p); } assert.ok(n > 60, String(n)); assert.ok(played.length > 0 && played.every(([id]) => id === '1-1')); });
test('后期存档：把所有按钮点一遍', { timeout: 90000 }, async () => {
  for (const d of ['stages', 'level', 'level', 'level', 'gear', 'mats', 'gear', 'offline']) await net.api('test', { do: d }); await net.api('card', { f: 'dengxin', card: { t: 'near', p: 'gun', rules: [{ c: 'heat', v: 50, o: 'vent', a: 20 }, { c: 'always', o: 'press' }] } });
  await G.go('map', '3-2'); assert.match(text(), /郦元桢数了四年/); let n = await sweepButtons('map', () => G.go('map', '3-2')); check('已通关的关卡');
  for (const p of ['home', 'map', 'hangar', 'dock', 'tower', 'raid']) { await G.go(p); await idle(); n += await sweepButtons(p, () => G.go(p)); check(p); } await G.go('dock', 'craft'); n += await sweepButtons('dock:craft', () => G.go('dock', 'craft')); check('craft'); assert.ok(n > 200, String(n));
  // 换装：选一件没装着的，换上，存档里真的变了
  await G.go('dock', 'gear'); const row = body.querySelectorAll('.items .item').find((b) => !/装着/.test(b.textContent)), was = { ...net.S.p.equip }; row.click(); await idle(); body.querySelectorAll('.side button').find((b) => b.textContent === '换上').click(); await idle(); await idle(); assert.notDeepEqual(net.S.p.equip, was, '没有换上'); check('换装');
  for (const c of ['battle/sweep', 'equip', 'enhance', 'craft', 'salvage', 'room', 'route', 'squad', 'card', 'lock', 'calib', 'blueprint']) assert.ok(calls.includes(c), '没点到 ' + c);
});
test('结算窗口：赢、输、首通、离线', async () => {
  const { STAGE } = await import('../shared/stages.js'), p = net.S.p, g = { win: true, lit: true, first: true, xp: 400, coin: 90, steel: 40, ember: 5, pages: 6, mats: { wumian: 5 }, items: p.items.slice(0, 3), frames: ['lianghuo'], pilots: ['peijiuheng'], bps: ['relic.wumian'], up: 1, over: 0 };
  result.result(STAGE['1-5'], { res: { win: true, t: 3000, dmg: { 0: 1000, 1: 500 }, taken: { 0: 30 }, broken: 2 }, gain: g }, { opt: {}, close() {} }); assert.match(text(), /1,500/); assert.match(text(), /裴九衡/); check('赢'); closeAll();
  result.result(STAGE['8-6'], { res: { win: false, why: '全队失去行动能力', t: 900, dmg: {}, taken: {}, broken: 0 }, gain: { xp: 8, up: 0 } }, { opt: {}, close() {} }); assert.match(text(), /全队失去行动能力/); assert.match(text(), /拆下部位 0/, '数字 0 也要显示出来'); check('输'); closeAll(); result.offline({ h: 24, real: 30, stage: '3-4', xp: 10, coin: 10, steel: 1, ember: 1, pages: 3, items: [], up: 0 }); assert.match(text(), /24:00:00/); check('离线'); closeAll(); shell.unmount();
});
test('世界首领：候场、开打、收场', async () => {
  let o = null; G.battle = async (x) => { o = x; }; closeAll(); await G.go('raid'); await idle(); body.querySelectorAll('.pane button').find((b) => b.textContent === '加入战斗').click(); await idle(); const say = (m) => ws.onmessage({ data: JSON.stringify(m) }); ws.onopen?.(); say({ k: 'hi' }); assert.equal(ws.sent.at(-1).k, 'join');
  say({ k: 'lobby', left: 7, seats: [['试灯人', 'dengxin', 0], ['补船人', 'shuange', 2]] }); assert.match(text(), /候场 7 秒/); assert.match(text(), /补船人/); check('候场'); say({ k: 'go', init: { stage: {} }, you: 3 }); await idle(); assert.equal(o.you, 3); assert.match(o.title, /世界首领/); assert.ok(o.net);
  o.onEnd({ k: 'end', win: true, share: 1, mine: 0.42, rank: [['试灯人', 'dengxin', 42], ['补船人', 'shuange', 0]], gain: { xp: 900, coin: 300, steel: 20, ember: 3, pages: 0, mats: { wumian: 4 }, items: net.S.p.items.slice(0, 2), up: 0, over: 0 } }); assert.match(text(), /这一队打掉了 100% 的首领，你的伤害占 42%/); assert.match(text(), /补船人.*0%/); assert.ok(ws.shut); check('收场'); closeAll();
  // 战斗中断线：自动连回去，带上当前打法；连不回去才退出
  const wait = (ms) => new Promise((r) => setTimeout(r, ms)), hud = []; let ended = 0, got = null; G.end = () => { ended++; G.sess = null; }; G.sess = null; await G.go('raid'); await idle(); body.querySelectorAll('.pane button').find((b) => b.textContent === '加入战斗').click(); const first = ws; ws.onopen?.(); say({ k: 'hi' }); say({ k: 'go', init: { stage: {} }, you: 3 }); G.sess = { coop: true, done: 0, mode: 2, B: { status: 'run' }, hud: { banner: (s) => hud.push(s) }, recv: (m) => { got = m; } };
  first.onclose({ code: 1006 }); assert.match(hud[0], /重连/); assert.equal(ended, 0); await wait(700); assert.notEqual(ws, first, '应当发起新连接'); ws.onopen?.(); say({ k: 'hi' }); assert.deepEqual([ws.sent.at(-1).k, ws.sent.at(-1).back, ws.sent.at(-1).drv], ['join', 1, 2]); say({ k: 'snap', init: {}, B: {}, cmds: {}, you: 3 }); assert.equal(got.k, 'snap'); assert.deepEqual(ws.sent.at(-1), { k: 'd', d: 2 }); o.net.send({ k: 'sync' }); assert.equal(ws.sent.at(-1).k, 'sync', '战斗要改用新连接');
  const second = ws; second.onclose({ code: 4001 }); assert.equal(ended, 1, '被别处顶掉就不再抢回来'); await wait(700); assert.equal(ws, second); check('重连'); closeAll();
});
