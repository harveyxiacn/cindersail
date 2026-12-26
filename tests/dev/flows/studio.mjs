import assert from 'node:assert/strict';
export default async T => {
  const {page} = T;
  const click = s => page.locator(s).first().click({timeout:60000});
  await page.goto(T.url); await page.waitForSelector('.title',{timeout:60000});
  await page.evaluate(async () => {
    const {login} = await import('./src/net.js');
    await login({name:'造船员'});
    document.querySelector('.title').remove();
    window.__G.go('hangar');
  });
  if (T.mobile) await click('.frame');
  await click('.inspect');
  await page.waitForSelector('.model-studio',{timeout:30000});
  assert.equal(await page.locator('#ui').evaluate(el=>getComputedStyle(el).opacity),'0');
  await T.shot('kit');
  const download = page.waitForEvent('download');
  await click('.kit-save');
  const file = await download;
  assert.equal(file.suggestedFilename(),'cindersail-dengxin.glb');
  await file.saveAs(T.out+'browser-dengxin'+T.tag+'.glb');
  const yaw=()=>page.evaluate(()=>window.__G.studio.yaw), start=await yaw();
  await page.mouse.move(T.W*.5,T.H*.5); await page.mouse.down();
  await page.mouse.move(T.W*.5+80,T.H*.5); await page.mouse.up();
  assert.ok(Math.abs(start-await yaw())>.65);
  await page.evaluate(() => {
    const s=window.__G.studio;
    s.zoom=1.77; s.panY=2.1; s.yaw=-.32; s.dirty=true; s.frame(0);
  });
  await T.shot('kit-detail');
  await click('.kit-options button:last-child');
  await page.locator('.kit-sliders input').last().fill('100');
  await T.sleep(200); await T.shot('kit-split');
  await click('.next');
  await T.shot('kit-next');
  await page.evaluate(async () => {
    const {FRAME_IDS}=await import('./shared/frames.js');
    const s=window.__G.studio;
    for(let i=1;i<FRAME_IDS.indexOf('cetian');i++) document.querySelector('.kit-arrow.next').click();
    s.frame(0);
  });
  await T.shot('kit-scope');
  await click('.next');
  await T.shot('kit-guard');
  assert.equal(await page.locator('.kit-id h1').textContent(),'守夜');
  await click('.kit-close');
  await page.waitForFunction(()=>window.__G.studio===null);
  await page.waitForSelector('.frame-title');
};
