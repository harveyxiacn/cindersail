import http from 'node:http';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { brotliCompressSync, gzipSync, constants } from 'node:zlib';
import { createHash } from 'node:crypto';
import { join, extname } from 'node:path';
import * as db from './db.mjs';
import * as raid from './raid.mjs';
import { accept } from './ws.mjs';
import { routes, Bad, touch, commit, TEST } from './api.mjs';
import { stop, warm } from './pool.mjs';

const PORT = +(process.env.PORT || 4860), HOST = process.env.HOST || '127.0.0.1', ROOT = new URL('..', import.meta.url).pathname;
raid.bind({ touch, commit, load: db.load });
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8', '.webmanifest': 'application/manifest+json' };

// 静态文件启动时全部读进内存并压缩；没有打包步骤，改完重启即可
const files = new Map();
function scan(dir, base) { for (const n of readdirSync(dir)) { if (n.startsWith('.')) continue; const f = join(dir, n); if (statSync(f).isDirectory()) scan(f, `${base}${n}/`); else if (MIME[extname(n)]) add(base + n, readFileSync(f)); } }
function add(path, raw) { const e = extname(path), text = /\.(html|js|css|json|svg|txt|webmanifest)$/.test(e), big = raw.length > 400000; files.set(path, { raw, type: MIME[e], tag: '"' + createHash('sha1').update(raw).digest('base64url').slice(0, 16) + '"', br: text ? brotliCompressSync(raw, { params: { [constants.BROTLI_PARAM_QUALITY]: big ? 7 : 9 } }) : null, gz: text ? gzipSync(raw, { level: 7 }) : null }); }
scan(join(ROOT, 'public'), '/'); scan(join(ROOT, 'shared'), '/shared/');
{ // 预加载全部模块，避免逐层 import 造成的往返
  const mods = [...files.keys()].filter((p) => p.endsWith('.js') && !p.includes('/vendor/three/three.core')).map((p) => `<link rel="modulepreload" href=".${p}">`).join('\n');
  const h = files.get('/index.html'); if (h) add('/index.html', Buffer.from(h.raw.toString().replace('<!--modules-->', mods + '\n<link rel="modulepreload" href="./vendor/three/three.core.js">')));
}
const csp = (host) => `default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self' ws://${host} wss://${host}; manifest-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`;

const buckets = new Map();
function limit(ip, kind, rate, burst) { const k = kind + ip, now = Date.now(); let b = buckets.get(k); if (!b) { if (buckets.size > 20000) buckets.clear(); buckets.set(k, (b = { n: burst, t: now })); } b.n = Math.min(burst, b.n + ((now - b.t) / 1000) * rate); b.t = now; if (b.n < 1) return false; b.n--; return true; }
const ipOf = (req) => String(req.headers['x-forwarded-for'] || req.socket.remoteAddress).split(',')[0].trim();
const sameOrigin = (req) => { const o = req.headers.origin; if (!o) return true; try { return new URL(o).host === req.headers.host; } catch { return false; } };
const json = (res, code, o) => { const s = Buffer.from(JSON.stringify(o)); res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'content-length': s.length }); res.end(s); };
function body(req, max) { return new Promise((ok, no) => { let n = 0; const a = []; req.on('data', (d) => { n += d.length; if (n > max) { no(new Bad('请求太大', 413)); req.destroy(); } else a.push(d); }); req.on('end', () => { try { ok(a.length ? JSON.parse(Buffer.concat(a).toString()) : {}); } catch { no(new Bad('请求格式不对')); } }); req.on('error', no); }); }

const busy = new Set();
async function api(req, res, name) {
  const ip = ipOf(req); if (!limit(ip, 'a', 15, 60)) return json(res, 429, { ok: 0, m: '操作太快了，请稍等' });
  if (req.method !== 'POST' || !sameOrigin(req)) return json(res, 405, { ok: 0, m: '不支持的请求' });
  if (!Object.hasOwn(routes, name)) return json(res, 404, { ok: 0, m: '没有这个接口' });
  let id = 0;
  try {
    const b = await body(req, name === 'battle/finish' ? 1.8e6 : 32e3); if (!b || typeof b !== 'object') throw new Bad('请求格式不对');
    if (name === 'session') { if (!limit(ip, 's', 1 / 60, 30)) throw new Bad('新建存档太频繁，请稍后再试', 429); return json(res, 200, await routes.session(0, b)); }
    id = db.findByCode(req.headers['x-code']); if (!id) throw new Bad('请先登录', 401);
    if (busy.has(id)) { id = 0; throw new Bad('上一个操作还没完成', 409); } busy.add(id);
    json(res, 200, await routes[name](id, b));
  } catch (e) { if (e instanceof Bad) json(res, e.code, { ok: 0, m: e.message }); else { console.error(name, e); json(res, 500, { ok: 0, m: '服务器出错了' }); } } finally { if (id) busy.delete(id); }
}
const server = http.createServer((req, res) => {
  let path; try { path = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { res.writeHead(400).end(); return; }
  if (path === '/healthz') return json(res, 200, { ok: 1, up: Math.round(process.uptime()), mem: Math.round(process.memoryUsage().rss / 1e6), ...raid.stats() });
  if (path.startsWith('/api/')) return void api(req, res, path.slice(5));
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405).end(); return; }
  const f = files.get(path === '/' ? '/index.html' : path); if (!f) { res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }); res.end('没有这个页面'); return; }
  const h = { 'content-type': f.type, etag: f.tag, 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff', 'referrer-policy': 'same-origin', vary: 'accept-encoding', 'content-security-policy': csp(req.headers.host || '') };
  if (req.headers['if-none-match'] === f.tag || req.headers['if-none-match'] === 'W/' + f.tag) { res.writeHead(304, h); res.end(); return; }
  const enc = String(req.headers['accept-encoding'] || ''); let b = f.raw; if (f.br && enc.includes('br')) { b = f.br; h['content-encoding'] = 'br'; } else if (f.gz && enc.includes('gzip')) { b = f.gz; h['content-encoding'] = 'gzip'; }
  h['content-length'] = b.length; res.writeHead(200, h); res.end(req.method === 'HEAD' ? undefined : b);
});
server.on('upgrade', (req, socket) => { if (new URL(req.url, 'http://x').pathname !== '/ws' || !sameOrigin(req) || !limit(ipOf(req), 'w', 0.5, 12)) { socket.end('HTTP/1.1 403 Forbidden\r\n\r\n'); return; } const ws = accept(req, socket); if (ws) raid.onSocket(ws); });
server.headersTimeout = 15000; server.requestTimeout = 60000;
warm(); server.listen(PORT, HOST, () => console.log(`炽帆 http://${HOST}:${PORT}  文件 ${files.size}  测试工具 ${TEST ? '开' : '关'}`));
db.battle.prune(Date.now() - 3 * 864e5); setInterval(() => db.battle.prune(Date.now() - 3 * 864e5), 6 * 3600e3).unref();
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => { server.close(); server.closeAllConnections?.(); setTimeout(() => { db.close(); process.exit(0); }, 150); });
