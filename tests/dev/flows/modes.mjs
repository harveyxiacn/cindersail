// 同一场战斗里来回切三种打法，各截一张：node tests/dev/play.mjs modes [宽 高]（环境变量 STAGE、NAME）
export default async (T) => {
  const { page } = T, stage = process.env.STAGE || '1-5', name = process.env.NAME || 'x', see = (s) => page.waitForSelector(s, { timeout: 60000 });
  await page.goto(T.url); await see('.title'); await page.evaluate(async () => { const r = await (await fetch('./api/session', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"name":"听潮人"}' })).json(); localStorage.setItem('cindersail.code', JSON.stringify(r.code)); localStorage.setItem('cindersail.tips', '["m1","m2","go","go2","blaze","vent","orange","red","part","over"]'); });
  for (const d of ['stages', 'level', 'level', 'gear', 'mats']) await T.api('test', { do: d }); await page.goto(T.url); await see('.home');
  await page.evaluate((s) => window.__G.play(s, { seen: s, mode: 0 }), stage); for (let i = 0; i < 40 && !(await page.$('.hud')); i++) { const b = await page.$('.story .skip'); if (b) await b.click(); await T.sleep(250); } await see('.hud');
  const snap = async (n) => { await T.shot(name + '-' + n); T.log(n, JSON.stringify(await page.evaluate(() => { const s = window.__G.sess; return { t: s.B.t, mode: s.mode, frozen: s.frozen, status: s.B.status, hp: s.squad().map((u) => Math.round((u.hp / u.mhp) * 100)), stat: window.__E.stat }; }))); };
  await page.evaluate(() => { const s = window.__G.sess; s.input.auto = true; s.input.k.add('KeyW'); }); await T.advance(6); await snap('hand');
  await page.evaluate(() => { const s = window.__G.sess; s.input.k.clear(); s.setMode(1); }); for (let i = 0; i < 4; i++) { await T.advance(5); await page.evaluate(() => { const s = window.__G.sess; if (s.frozen) s.order(s.sug || 'press'); }); } await T.advance(6); await snap('macro'); for (let i = 0; i < 12 && !(await page.evaluate(() => window.__G.sess.frozen)); i++) await T.advance(1); await snap('tray');
  await page.evaluate(() => window.__G.sess.setMode(2)); if (await page.evaluate(() => window.__G.sess.view.ghost)) throw new Error('切走定格后预测线还在'); await T.advance(5); await snap('show');
};
