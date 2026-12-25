// 复算放在工作线程里，不卡住联机房间的主循环。
// 共享机器上线程数可能有上限：线程开不出来就稍后再试，任务留在队列里，等太久才报忙。
import { Worker } from 'node:worker_threads';
const N = +(process.env.CINDER_WORKERS || 2), WAIT = 20000, LIMIT = 25000, BUSY = '服务器繁忙，请稍后再试';
const slots = Array.from({ length: N }, () => ({ w: null, job: null, timer: null })), queue = []; let seq = 1, again = null;

function start(s) {
  let w; try { w = new Worker(new URL('./replay-worker.mjs', import.meta.url)); } catch { return false; }
  const lost = (e) => { if (s.w !== w) return; s.w = null; const j = s.job; s.job = null; clearTimeout(s.timer); j?.no(e); later(); };
  w.on('message', (m) => { const j = s.job; clearTimeout(s.timer); s.job = null; s.w?.unref(); if (j && j.id === m.id) m.err ? j.no(new Error(m.err)) : j.ok(m.res); pump(); });
  w.on('error', lost); w.on('exit', () => lost(new Error('复算线程退出'))); w.unref(); s.w = w; return true;
}
const later = () => { again ??= setTimeout(() => { again = null; pump(); }, 400); };
function pump() {
  const now = Date.now(); while (queue.length && now - queue[0].at > WAIT) queue.shift().no(new Error(BUSY));
  for (const s of slots) {
    if (!queue.length) return; if (s.job) continue; if (!s.w && !start(s)) { later(); continue; }
    const j = (s.job = queue.shift()); s.w.ref(); s.timer = setTimeout(() => { const w = s.w; s.w = null; s.job = null; j.no(new Error('复算超时')); w?.terminate(); pump(); }, LIMIT); s.w.postMessage({ id: j.id, ...j.msg });
  }
}
export const warm = () => slots.forEach((s) => s.w || start(s));      // 服务启动时先占好线程
export function run(msg) { if (queue.length > 200) return Promise.reject(new Error(BUSY)); return new Promise((ok, no) => { queue.push({ id: seq++, at: Date.now(), msg, ok, no }); pump(); }); }
export const stop = () => Promise.all(slots.map((s) => { const w = s.w; s.w = null; return w?.terminate(); }));
