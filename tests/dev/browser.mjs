// 启动无界面浏览器。共享机器上进程数可能有上限，所以先等够名额再开，并尽量少开进程。
import { createRequire } from 'node:module';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
// 浏览器和 playwright-core 不放进仓库。位置用环境变量给，或写在不提交的 deploy/local/browser.json 里：{"core": "...", "browsers": "..."}
const local = (() => { try { return JSON.parse(readFileSync(new URL('../../deploy/local/browser.json', import.meta.url), 'utf8')); } catch { return {}; } })();
const { chromium } = createRequire(import.meta.url)(process.env.PW || local.core || 'playwright-core');
const dir = process.env.PLAYWRIGHT_BROWSERS_PATH || local.browsers || homedir() + '/.cache/ms-playwright';
function binary() { if (process.env.CHROME) return process.env.CHROME; for (const kind of ['chromium_headless_shell-', 'chromium-']) for (const d of existsSync(dir) ? readdirSync(dir).filter((n) => n.startsWith(kind)).sort().reverse() : []) for (const s of readdirSync(dir + '/' + d)) for (const n of ['chrome-headless-shell', 'chrome']) { const f = [dir, d, s, n].join('/'); if (existsSync(f)) return f; } }
const read = (f) => { try { return readFileSync(f, 'utf8').trim(); } catch { return ''; } };

// 当前 cgroup 链路上还能再开多少个任务
export function room() {
  let p = '/sys/fs/cgroup' + read('/proc/self/cgroup').split('::').pop(), best = Infinity;
  while (p.length > '/sys/fs/cgroup'.length) { const m = read(p + '/pids.max'), c = read(p + '/pids.current'); if (m && m !== 'max') best = Math.min(best, +m - +c); p = p.slice(0, p.lastIndexOf('/')); }
  return best;
}
export async function waitRoom(need, limit = 45000) { const t = Date.now(); while (room() < need) { if (Date.now() - t > limit) throw new Error(`进程名额不够：还剩 ${room()}，需要 ${need}`); await new Promise((r) => setTimeout(r, 700)); } }

export async function launch(need = 95) {
  await waitRoom(need);
  return chromium.launch({ executablePath: binary(), args: ['--no-sandbox', '--no-zygote', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--in-process-gpu', '--renderer-process-limit=1', '--disable-extensions', '--disable-background-networking', '--disable-component-update', '--disable-breakpad', '--disable-features=site-per-process,Translate,MediaRouter,OptimizationHints', '--js-flags=--single-threaded-gc'] });
}
