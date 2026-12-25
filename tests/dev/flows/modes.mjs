// 同一场战斗里来回切三种打法，各截一张：node tests/dev/play.mjs modes（环境变量 STAGE、NAME）
export default async (T) => {
  const { page } = T, stage = process.env.STAGE || '1-5', name = process.env.NAME || 'x', see = (s) => page.waitForSelector(s, { timeout: 60000 });
  await page.goto(T.url); await see('.title'); await page.evaluate(async () => { const r = await (await fetch('./api/session', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"name":"听潮人"}' })).json(); localStorage.setItem('cindersail.code', JSON.stringify(r.code)); localStorage.setItem('cindersail.tips', '["m1","m2","go","go2","blaze","vent","orange","red","part","over"]'); });
  for (const d of ['stages', 'level', 'level', 'gear', 'mats']) await T.api('test', { do: d }); await page.reload(); await see('.home');
  await page.evaluate((s) => window.__G.play(s, { seen: s, mode: 0 }), stage); for (let i = 0; i < 40 && !(await page.$('.hud')); i++) { if (await page.$('.story .skip')) await page.click('.story .skip'); await T.sleep(250); } await see('.hud');
  const step = async (f, n) => { await page.evaluate(f); await T.sleep(+process.env.HOLD || 2600); await T.shot(`${name}-${n}`); T.log(n, JSON.stringify(await page.evaluate(() => { const s = window.__G.sess; return s && { t: s.B.t, mode: s.mode, frozen: s.frozen, hp: s.squad().map((u) => Math.round((u.hp / u.mhp) * 100)), calls: window.__E.stat }; }))); };
  await step(() => { const s = window.__G.sess; s.input.auto = true; s.input.k.add('KeyW'); }, 'hand');
  await step(() => { const s = window.__G.sess; s.input.k.clear(); s.setMode(1); }, 'macro'); await step(() => { const s = window.__G.sess; s.order('press'); }, 'macro2');
  await step(() => { const s = window.__G.sess; s.setMode(2); }, 'show');
};
