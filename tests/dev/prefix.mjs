// 模拟反向代理的子目录部署：node tests/dev/prefix.mjs 目标端口 监听端口 /前缀/
// 用来确认客户端没有写死根路径，WebSocket 也能穿过代理
import http from 'node:http';
import net from 'node:net';

export function serve(target, port, prefix) {
  const cut = (u) => (u.startsWith(prefix) ? '/' + u.slice(prefix.length) : null), srv = http.createServer((q, r) => {
    if (q.url === prefix.slice(0, -1)) { r.writeHead(308, { location: prefix }); return r.end(); }
    const path = cut(q.url); if (!path) { srv.outside.push(q.url); r.writeHead(404); return r.end(); }
    const headers = { ...q.headers }; delete headers.cookie;
    q.pipe(http.request({ port: target, method: q.method, path, headers }, (s) => { r.writeHead(s.statusCode, s.headers); s.pipe(r); }).on('error', () => { r.writeHead(502); r.end(); }));
  });
  srv.live = new Set(); srv.cut = () => { for (const a of srv.live) a.destroy(); };   // 掐断所有联机连接，用来测重连
  srv.outside = [];                                                   // 跑到前缀外面去的请求，应当为空
  srv.on('upgrade', (q, a) => {
    const path = cut(q.url); if (!path) { srv.outside.push(q.url); return a.destroy(); }
    const b = net.connect(target, '127.0.0.1', () => { b.write(`GET ${path} HTTP/1.1\r\n` + Object.entries(q.headers).filter(([k]) => k !== 'cookie').map(([k, v]) => `${k}: ${v}`).join('\r\n') + '\r\n\r\n'); a.pipe(b); b.pipe(a); }); a.on('error', () => b.destroy()); b.on('error', () => a.destroy());
    srv.live.add(a); a.on('close', () => { srv.live.delete(a); b.destroy(); });
  });
  return new Promise((ok) => srv.listen(port, '127.0.0.1', () => ok(srv)));
}
if (process.argv[1]?.endsWith('prefix.mjs')) { const [t = 4860, p = 4870, x = '/sub/'] = process.argv.slice(2); await serve(+t, +p, x); console.log(`http://127.0.0.1:${p}${x}`); }
