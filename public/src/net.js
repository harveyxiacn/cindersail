// 接口与联机连接。所有地址都是相对路径，部署在子目录下也能用。
import { store } from './ui/dom.js';
export const S = { p: null, code: store.get('code', ''), test: false, skew: 0, subs: new Set() };
export const now = () => Date.now() + S.skew;
export const onState = (f) => { S.subs.add(f); return () => S.subs.delete(f); };
const push = (r) => { if (r.p) { S.p = r.p; S.test = !!r.test; if (r.now) S.skew = r.now - Date.now(); for (const f of S.subs) f(S.p, r); } return r; };
export class NetErr extends Error { constructor(m, code) { super(m); this.code = code; } }
export async function api(name, body = {}, o = {}) {
  let r; try { r = await fetch('./api/' + name, { method: 'POST', headers: { 'content-type': 'application/json', ...(S.code ? { 'x-code': S.code } : {}) }, body: JSON.stringify(body), signal: AbortSignal.timeout(o.wait || 25000) }); } catch { throw new NetErr('连不上服务器，请检查网络后重试', 0); }
  let j; try { j = await r.json(); } catch { throw new NetErr('服务器没有正常回应（' + r.status + '）', r.status); } if (!j.ok) throw new NetErr(j.m || '操作失败', r.status); return push(j);
}
export async function login(o) { const r = await api('session', o); S.code = r.code || o.code || S.code; store.set('code', S.code); return r; }
export function socket(on) {
  const u = new URL('./ws', location.href); u.protocol = u.protocol === 'https:' ? 'wss:' : 'ws:'; const ws = new WebSocket(u); let open = false;
  ws.onopen = () => { open = true; ws.send(JSON.stringify({ k: 'hi', code: S.code })); }; ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.p) push({ p: m.p, test: S.test, ok: 1 }); on(m); }; ws.onclose = (e) => on({ k: 'close', clean: open, code: e.code });
  return { send: (o) => ws.readyState === 1 && ws.send(JSON.stringify(o)), close: () => { ws.onclose = null; ws.close(); }, lag: () => ws.bufferedAmount };
}
