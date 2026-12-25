// 复算放在工作线程里，不卡住联机房间的主循环
import { Worker } from 'node:worker_threads';
const N = +(process.env.CINDER_WORKERS || 2), workers = [], queue = []; let seq = 1;
function spawn(i) {
  const w = new Worker(new URL('./replay-worker.mjs', import.meta.url)); const slot = { w, job: null, timer: null };
  w.on('message', (m) => { const j = slot.job; clearTimeout(slot.timer); slot.job = null; if (j && j.id === m.id) m.err ? j.no(new Error(m.err)) : j.ok(m.res); pump(); });
  w.on('error', (e) => { slot.job?.no(e); slot.job = null; spawn(i); pump(); });
  w.unref(); workers[i] = slot;
}
for (let i = 0; i < N; i++) spawn(i);
function pump() {
  for (let i = 0; i < workers.length && queue.length; i++) { const s = workers[i]; if (s.job) continue; const j = queue.shift(); s.job = j; s.w.ref();
    s.timer = setTimeout(() => { s.job?.no(new Error('复算超时')); s.job = null; s.w.terminate(); spawn(i); pump(); }, 25000); s.w.postMessage({ id: j.id, ...j.msg }); }
}
export function run(msg) { if (queue.length > 200) return Promise.reject(new Error('服务器繁忙，请稍后再试')); return new Promise((ok, no) => { queue.push({ id: seq++, msg, ok, no }); pump(); }); }
export const stop = () => Promise.all(workers.map((s) => s.w.terminate()));
