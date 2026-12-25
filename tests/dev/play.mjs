// 用真浏览器走流程并截图：node tests/dev/play.mjs 流程名 [宽 高]。PREFIX=/sub/ 时隔一层代理，放在子目录下跑
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { launch, room } from './browser.mjs';
import { serve } from './prefix.mjs';

const [name, W = 1280, H = 720] = process.argv.slice(2), PORT = 4900 + Math.floor(Math.random() * 90);
const root = new URL('../..', import.meta.url).pathname, out = root + 'tests/out/'; mkdirSync(out, { recursive: true });
const t0 = Date.now(), log = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(1), ...a);
log('剩余名额', room()); const b = await launch();
const srv = spawn(process.execPath, ['--no-warnings', '--v8-pool-size=1', 'server/main.mjs'], { cwd: root, env: { ...process.env, PORT, CINDER_DATA: ':memory:', CINDER_TEST: '1', CINDER_WAIT: '2', CINDER_WORKERS: '1', UV_THREADPOOL_SIZE: '1' }, stdio: ['ignore', 'pipe', 'inherit'] });
const PRE = process.env.PREFIX, px = PRE && (await serve(PORT, PORT + 100, PRE));
const mobile = +W < 900 || +H < 500, errs = [];
const T = {
  W: +W, H: +H, mobile, out, log, url: PRE ? `http://127.0.0.1:${PORT + 100}${PRE}` : `http://127.0.0.1:${PORT}/`, tag: mobile ? (+W > +H ? '-l' : '-m') : '',
  shot: async (n) => { await T.page.screenshot({ path: `${out}${n}${T.tag}.png`, timeout: 60000 }); log('截图', n + T.tag); },
  // 存成文档用图
  doc: async (n) => { mkdirSync(root + 'docs/img', { recursive: true }); await T.page.screenshot({ path: root + 'docs/img/' + n + '.jpg', type: 'jpeg', quality: 84, timeout: 60000 }); log('文档图', n); },
  api: (n, d) => T.page.evaluate(async ([n, d]) => { const code = JSON.parse(localStorage.getItem('cindersail.code')); return (await fetch('./api/' + n, { method: 'POST', headers: { 'content-type': 'application/json', 'x-code': code }, body: JSON.stringify(d || {}) })).json(); }, [n, d]),
  // 往前推 n 秒并停住：中间不渲染，最后画一帧
  advance: (n) => T.page.evaluate((n) => { const s = window.__G.sess, E = window.__E, r = E.render; s.paused = false; E.render = () => {}; for (let i = 0; i < n * 60 && s.B.status === 'run'; i++) s.update(1 / 60); E.render = r; s.paused = true; s.update(1 / 60); return s.B.t; }, n),
  cut: px && (() => px.cut()),
  sleep: (ms) => T.page.waitForTimeout(ms),
};
let code = 0;
try {
  await new Promise((ok, no) => { srv.stdout.once('data', ok); srv.once('error', no); srv.once('exit', () => no(new Error('服务没有启动'))); });
  const ctx = await b.newContext({ viewport: { width: +W, height: +H }, hasTouch: mobile, isMobile: mobile, reducedMotion: 'reduce' }); T.ctx = ctx; T.page = await ctx.newPage();
  T.page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|swiftshader/i.test(m.text())) errs.push(m.text().slice(0, 300)); }); T.page.on('pageerror', (e) => errs.push('异常 ' + String(e.stack).slice(0, 600)));
  await (await import(`./flows/${name}.mjs`)).default(T); if (px) { log('前缀之外的请求', px.outside.length); if (px.outside.length) throw new Error(px.outside.slice(0, 5).join(' ')); }
} catch (e) { log('失败', String(e.message).slice(0, 900)); await T.shot(name + '-fail').catch(() => {}); code = 1; } finally {
  console.log('控制台问题', errs.length); for (const s of [...new Set(errs)].slice(0, 8)) console.log('  ', s); await b.close().catch(() => {}); srv.kill();
}
process.exit(code || (errs.length ? 2 : 0));
