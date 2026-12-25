// 最小 WebSocket 服务端（RFC 6455）：只收发文本帧，带掩码校验、分片拼接、心跳和大小上限。
import { createHash } from 'node:crypto';
const GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11', MAX = 64 * 1024;

export function accept(req, socket) {
  const key = req.headers['sec-websocket-key'];
  if (!key || Buffer.from(key, 'base64').length !== 16 || req.headers['sec-websocket-version'] !== '13') { socket.end('HTTP/1.1 400 Bad Request\r\n\r\n'); return null; }
  socket.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${createHash('sha1').update(key + GUID).digest('base64')}\r\n\r\n`);
  socket.setNoDelay(true); socket.setTimeout(0);
  const ws = { onmessage: null, onclose: null, open: true, alive: true, send, close, backlog: () => socket.writableLength };
  let buf = Buffer.alloc(0), parts = [], size = 0;
  function frame(op, data) { const n = data.length; const h = n < 126 ? Buffer.from([0x80 | op, n]) : n < 65536 ? Buffer.from([0x80 | op, 126, n >> 8, n & 255]) : (() => { const b = Buffer.alloc(10); b[0] = 0x80 | op; b[1] = 127; b.writeBigUInt64BE(BigInt(n), 2); return b; })(); return Buffer.concat([h, data]); }
  function send(s) { if (ws.open) socket.write(frame(1, Buffer.from(s))); }
  function close(code = 1000) { if (!ws.open) return; const b = Buffer.alloc(2); b.writeUInt16BE(code); try { socket.write(frame(8, b)); } catch {} done(); socket.end(); }
  function done() { if (!ws.open) return; ws.open = false; clearInterval(beat); ws.onclose?.(); }
  const beat = setInterval(() => { if (!ws.alive) { done(); socket.destroy(); return; } ws.alive = false; if (ws.open) socket.write(frame(9, Buffer.alloc(0))); }, 20000);
  socket.on('data', (d) => {
    buf = buf.length ? Buffer.concat([buf, d]) : d;
    for (;;) {
      if (buf.length < 2) return;
      const fin = buf[0] & 0x80, op = buf[0] & 15, masked = buf[1] & 0x80; let n = buf[1] & 127, o = 2;
      if (buf[0] & 0x70 || !masked) return close(1002);
      if (n === 126) { if (buf.length < 4) return; n = buf.readUInt16BE(2); o = 4; } else if (n === 127) return close(1009);
      if (n > MAX) return close(1009);
      if (buf.length < o + 4 + n) return;
      const m = buf.subarray(o, o + 4), data = Buffer.from(buf.subarray(o + 4, o + 4 + n)); for (let i = 0; i < n; i++) data[i] ^= m[i & 3];
      buf = buf.subarray(o + 4 + n); ws.alive = true;
      if (op === 8) return close(1000);
      if (op === 9) { socket.write(frame(10, data)); continue; }
      if (op === 10) continue;
      if (op === 2) return close(1003);
      size += n; if (size > MAX) return close(1009);
      parts.push(data); if (!fin) continue;
      const text = Buffer.concat(parts).toString('utf8'); parts = []; size = 0;
      try { ws.onmessage?.(text); } catch (e) { console.error('ws message', e); }
      if (!ws.open) return;
    }
  });
  socket.on('close', done); socket.on('error', done);
  return ws;
}
