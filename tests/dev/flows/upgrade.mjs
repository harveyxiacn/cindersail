import assert from 'node:assert/strict';
export default async T => {
  const {page} = T;
  const click = s => page.locator(s).first().click({timeout:60000});
  const see = s => page.waitForSelector(s,{timeout:60000});
  await page.goto(T.url); await see('.title'); await T.shot('start');
  await click('.enter .btn.pri'); await see('.story'); await click('.story .skip'); await see('.hud');
  await page.evaluate(() => { const s = window.__G.sess; s.input.auto = true; });
  await T.advance(6); await T.shot('fight');
  await page.evaluate(() => { const s = window.__G.sess; s.paused = false; s.skip(); });
  await see('.story, .sheet .result');
  while (await page.$('.story .skip')) { await click('.story .skip'); await T.sleep(300); }
  await see('.report'); await click('.report summary'); await T.shot('rewards');
  await click('.result .item'); await see('.comparison'); await click('.sheet:has(.drill) footer .pri');
  await see('.item u'); await click('.sheet:has(.result) footer .btn'); await see('.home');
  await page.evaluate(() => { window.__G.night.cut = true; }); await T.sleep(500); await T.shot('plain');
  await page.evaluate(async () => {
    const {api} = await import('./src/net.js');
    for (const op of ['level','gear']) await api('test',{do:op});
    window.__G.go('hangar'); window.__G.night.cut = true;
  });
  await see('.frames'); await T.sleep(500); await T.shot('hangar-new');
  await page.evaluate(async () => {
    const {api,S} = await import('./src/net.js');
    for (const it of S.p.items.slice(0,6)) await api('equip',{id:it.id});
    window.__G.go('dock','gear');
  });
  const power = () => page.locator('.pane .power b').first().evaluate(e=>Number(e.textContent));
  const old = await power();
  await click('.pane .power button'); await see('.comparison'); await T.shot('plan'); await click('.sheet footer .pri');
  await page.waitForFunction(n=>Number(document.querySelector('.pane .power b').textContent)>n,old);
  assert.ok((await power())>old);
};
