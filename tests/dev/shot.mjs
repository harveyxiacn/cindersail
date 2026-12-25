// 截单张图：node tests/dev/shot.mjs 输出.png 'dev/sheet.html?kind=mech' [宽] [高]
import { serve } from './serve.mjs';
import { launch } from './browser.mjs';
const [, , out, url, w = 1600, h = 1000] = process.argv, port = 4870 + (process.pid % 60), s = await serve(port), b = await launch(), t = Date.now();
try {
  const p = await b.newPage({ viewport: { width: +w, height: +h } }); p.on('console', (m) => console.log('[页面]', m.text())); p.on('pageerror', (e) => console.log('[错误]', e.message));
  await p.goto(`http://127.0.0.1:${port}/${url}`); await p.waitForFunction(() => document.title === 'done', null, { timeout: 60000 }).catch((e) => console.log('超时', e.message));
  console.log(JSON.stringify(await p.evaluate(() => window.DONE)), Date.now() - t, 'ms'); await p.screenshot({ path: out });
} finally { await b.close(); s.close(); }
