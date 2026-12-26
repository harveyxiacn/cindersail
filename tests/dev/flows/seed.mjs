export default async T => {
  const { page } = T;
  await page.goto(T.url); await page.waitForSelector('.title', { timeout: 60000 });
  await page.evaluate(async () => {
    const { login } = await import('./src/net.js');
    await login({ name: 'SEED测试员' });
    document.querySelector('.title')?.remove();
  });
  for (const id of ['freedom','strikefreedom','destiny','providence','eclipse','redframe','zakuwarrior','blueframeD']) {
    await page.evaluate((id) => window.__G.go('hangar', id), id);
    await T.sleep(350);
    await page.locator('.inspect').click();
    await page.waitForSelector('.model-studio', { timeout: 30000 });
    await T.sleep(400);
    await page.evaluate(() => { const s = window.__G.studio; s.yaw = 0.65; s.pitch = 0.2; s.zoom = 1.08; s.dirty = true; s.frame(0); });
    await T.sleep(250);
    await T.shot('seed-' + id);
    await page.locator('.kit-close').click();
    await T.sleep(250);
  }
};
