// 菜单巡览：中期存档，每页一张图。PAGES=home,map 只看其中几页
export default async (T) => {
  const { page } = T, pages = (process.env.PAGES || 'home,map,hangar,dock,craft,tower,raid').split(',');
  await page.goto(T.url); await page.waitForSelector('.title', { timeout: 60000 });
  await page.evaluate(async () => { const r = await (await fetch('./api/session', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"name":"听潮人"}' })).json(); localStorage.setItem('cindersail.code', JSON.stringify(r.code)); localStorage.setItem('cindersail.tips', '["m1","m2","go","go2","blaze","vent","orange","red","part","over"]'); });
  for (const d of ['stages', 'level', 'level', 'gear', 'mats']) await T.api('test', { do: d }); if (process.env.ROUTE) await T.api('route', { stage: process.env.ROUTE }); await page.goto(T.url); await page.waitForSelector('.home', { timeout: 60000 });
  // 软件渲染帧率很低，镜头来不及慢慢转到位，截图前直接切过去
  const settle = async () => { await T.sleep(500); await page.evaluate(() => { window.__G.night.cut = true; }); await T.sleep(900); };
  for (const p of pages) {
    if (p === 'craft') await page.evaluate(async () => { (await import('./src/ui/dock.js')).dock('craft'); }); else await page.evaluate((p) => window.__G.go(p), p);
    await settle(); await T.shot('m-' + p);
    // 机库：拖动左侧空白处，机体要跟着转
    if (p === 'hangar' && !T.tag) { const spin = () => page.evaluate(() => window.__G.night.spin), a = await spin(), x = T.W * 0.5; await page.mouse.move(x, 300); await page.mouse.down(); await page.mouse.move(x + 90, 300, { steps: 4 }); await page.mouse.up(); await page.mouse.move(x + 200, 300); const b = await spin(); T.log('拖动旋转', a, '→', b.toFixed(2)); if (!(b > a + 0.5 && b < a + 1.2)) throw new Error('拖动没有让机体转起来'); await T.sleep(500); await T.shot('m-hangar-spin'); }
    if (T.tag === '-m' && ['map', 'hangar', 'dock'].includes(p)) { await page.evaluate(() => document.querySelector('.side').classList.add('open')); await T.sleep(400); await T.shot('m-' + p + '-side'); }
  }
};
