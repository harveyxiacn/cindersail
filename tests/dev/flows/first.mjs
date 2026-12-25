// 第一次进游戏：开场 → 剧情 → 1-1 → 结算 → 夜原 → 逐页截图
export default async (T) => {
  const { page } = T, see = (s) => page.waitForSelector(s, { timeout: 60000 });
  await page.goto(T.url); await see('.title'); await T.sleep(1200); await T.shot('t-title');
  await page.click('.enter .btn.pri'); await see('.story'); await T.sleep(900); await T.shot('t-story'); await page.click('.story .skip'); await see('.hud'); await T.sleep(5000); await T.shot('t-battle');
  // 剩下的交给放映，直接看结果；中间可能先放一段剧情
  await page.click('.modes button:nth-child(3)'); await T.sleep(600); await page.click('.speed .wide'); await see('.story, .sheet .result'); while (await page.$('.story .skip')) { await page.click('.story .skip'); await T.sleep(300); } await see('.sheet .result');
  await T.sleep(400); await T.shot('t-result'); await page.click('.sheet footer .btn:nth-child(1)'); await see('.home'); await T.sleep(2500); await T.shot('t-home');
  T.log('结束', await page.evaluate(() => window.__G.screen));
};
