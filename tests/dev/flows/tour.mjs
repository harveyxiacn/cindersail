// 菜单巡览：中期存档，每页一张图
export default async (T) => {
  const { page } = T, pages = (process.env.PAGES || 'home,map,hangar,dock,craft,tower,raid').split(',');
  await page.goto(T.url); await page.waitForSelector('.title', { timeout: 60000 });
  await page.evaluate(async () => { const r = await (await fetch('./api/session', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"name":"听潮人"}' })).json(); localStorage.setItem('cindersail.code', JSON.stringify(r.code)); localStorage.setItem('cindersail.tips', '["m1","m2","go","go2","blaze","vent","orange","red","part","over"]'); });
  for (const d of ['stages', 'level', 'level', 'gear', 'mats']) await T.api('test', { do: d }); await page.reload(); await page.waitForSelector('.home', { timeout: 60000 });
  for (const p of pages) {
    if (p === 'craft') await page.evaluate(async () => { (await import('./src/ui/dock.js')).dock('craft'); }); else await page.evaluate((p) => window.__G.go(p), p);
    await T.sleep(2600); await T.shot('m-' + p); if (T.mobile && ['map', 'hangar', 'dock'].includes(p)) { await page.evaluate(() => document.querySelector('.side').classList.add('open')); await T.sleep(400); await T.shot('m-' + p + '-side'); }
  }
};
