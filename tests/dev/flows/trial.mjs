// 新存档试驾未解锁的机体和驾驶者，验证三种模式、复盘、退出和存档隔离。
import assert from 'node:assert/strict';
export default async T => {
  const {page} = T;
  const click = s => page.locator(s).first().click({timeout:60000});
  const see = s => page.waitForSelector(s, {timeout:60000});
  await page.goto(T.url); await see('.title'); await T.shot('front');
  await click('.enter .link'); await click('.sheet footer .pri');
  assert.equal(await page.evaluate(() => localStorage.getItem('cindersail.code')), null);
  await click('.sheet .x');
  await page.evaluate(async () => {
    const {login} = await import('./src/net.js');
    await login({name:'试灯员'});
    document.querySelector('.title').remove();
    window.__G.go('hangar');
  });
  const before = await T.api('me');
  await click('.frame.no'); await see('.frame-title'); await T.shot('bay');
  await click('.frame-title button');
  await page.selectOption('.drill select','qipo'); await click('.drill input');
  await click('.drill-pick button:nth-child(2)'); await T.shot('drill');
  await click('.sheet footer .pri'); await see('.hud');
  await page.evaluate(() => {
    const s = window.__G.sess;
    if (s.u.p !== 'qipo' || s.squad().length !== 3 || s.B.st.vol !== 5) throw Error('试驾参数错误');
    s.setMode(1);
  });
  await see('.tray'); await click('.unit:nth-child(2)');
  await page.evaluate(() => { const s = window.__G.sess; if (!s.fore || s.u.slot !== 1) throw Error('切换机体后预测没有更新'); s.skip(); });
  await see('.sheet .readings'); await T.shot('debrief');
  await click('.sheet footer .pri'); await see('.hud'); await click('.hd-l .ib');
  await click('.menu .dan'); await see('.frames');
  const after = await T.api('me');
  for(const key of ['squad','pilots','frames','clear','stat','glow','items','xp','coin']) assert.deepEqual(before.p[key],after.p[key],key);
  assert.equal(await page.evaluate(() => localStorage.getItem('cindersail.mode')), null);
};
