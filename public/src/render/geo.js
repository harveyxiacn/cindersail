// 程序化建模工具：所有机体、敌人、舰船都由这些基本体拼成，合并后按“节点”输出，方便做骨架动画。
// 顶点属性：position normal color glow（glow 是发热遮罩，只有热的地方会亮）
import * as THREE from '../../vendor/three/three.module.js';
THREE.ColorManagement.enabled = false;
const C = new Map();
export const rgb = (h) => { let c = C.get(h); if (!c) { const n = parseInt(h.slice(1), 16); C.set(h, (c = [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255])); } return c; };

export class Kit {
  constructor(pal) { this.pal = pal; this.n = {}; this.cur = null; this.node('root'); this.ctx = null; this.neg = false; this.links = {}; }
  node(name, parent = 'root', x = 0, y = 0, z = 0) { this.n[name] = { name, parent: name === 'root' ? null : parent, at: [x, y, z], p: [], c: [], g: [], tf: [] }; this.cur = this.n[name]; return this; }
  on(name) { this.cur = this.n[name]; return this; }
  // 骨骼的静止朝向（度数为弧度），动画在它之上叠加。
  rot(x = 0, y = 0, z = 0) { this.cur.rot = [x, y, z]; return this; }
  // 可开合的翼、护板：随展帆滑杆展开，也由动作层驱动。
  hinge(name, axis, shut, open, sc = null) { (this.hinges ||= []).push([name, axis, shut, open, sc]); return this; }
  // 同一个零件在左右两侧完全对称时，直接共享已经生成的 BufferGeometry，不重复占显存。
  reuse(target, source) { this.links[target] = source; return this; }
  // 子零件装配坐标系：在局部位置/朝向里建模，再装进当前节点。
  with(o, fn) {
    const prev = this.ctx, prevNeg = this.neg, s = o.s ?? 1;
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx || 0, o.ry || 0, o.rz || 0, o.order || 'XYZ'));
    const m = new THREE.Matrix4().compose(new THREE.Vector3(o.x || 0, o.y || 0, o.z || 0), q,
      new THREE.Vector3(o.sx ?? s, o.sy ?? s, o.sz ?? s));
    this.ctx = prev ? prev.clone().multiply(m) : m; this.neg = this.ctx.determinant() < 0;
    try { fn(); } finally { this.ctx = prev; this.neg = prevNeg; }
    return this;
  }
  // tris: 每三个点一个三角形；o: x y z rx ry rz s glow
  push(tris, col, o = {}) {
    const { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1, glow = 0 } = o, c = rgb(this.pal[col] || col);
    const cx = Math.cos(rx), sx = Math.sin(rx), cy = Math.cos(ry), sy = Math.sin(ry), cz = Math.cos(rz), sz = Math.sin(rz), q = this.cur, fl = o.flip ? -1 : 1;
    const m = this.ctx, e = m && m.elements, swap = (fl < 0) !== this.neg;
    const sm = o.smooth ? 1 : 0;
    for (let i = 0, n = tris.length / 3; i < n; i++) q.tf.push(sm);
    for (const t of tris) {
      let [a, b, d] = t; a *= s * fl; b *= s; d *= s;
      let u = b * cx - d * sx, v = b * sx + d * cx; b = u; d = v;
      u = a * cy + d * sy; v = -a * sy + d * cy; a = u; d = v;
      u = a * cz - b * sz; v = a * sz + b * cz; a = u + x; b = v + y; d += z;
      if (e) { const X = e[0] * a + e[4] * b + e[8] * d + e[12], Y = e[1] * a + e[5] * b + e[9] * d + e[13], Z = e[2] * a + e[6] * b + e[10] * d + e[14]; a = X; b = Y; d = Z; }
      q.p.push(a, b, d); q.c.push(c[0], c[1], c[2]); q.g.push(glow);
    }
    if (swap) { const n = tris.length * 3, st = q.p.length - n; for (let i = st; i < q.p.length; i += 9) for (let j = 0; j < 3; j++) { const t = q.p[i + 3 + j]; q.p[i + 3 + j] = q.p[i + 6 + j]; q.p[i + 6 + j] = t; } }
    return this;
  }
  // 收口盒：t 顶面缩放 [x,z]，k 竖棱倒角，sh 顶面前后平移
  box(w, h, d, col, o = {}) {
    const [tx, tz] = o.t || [1, 1], k = Math.min(o.k ?? 0.12 * Math.min(w, d), w / 2, d / 2), sh = o.sh || 0;
    if (k <= 0.036) { // 小倒角/薄片直接用四角棱柱，省去看不见的倒角环
      const A = [[-w / 2, -h / 2, -d / 2], [w / 2, -h / 2, -d / 2], [w / 2, -h / 2, d / 2], [-w / 2, -h / 2, d / 2]];
      const B = A.map(([x, y, z]) => [x * tx, -y, z * tz + sh]);
      return this.push(loft(A, B), col, o);
    }
    const ring = (W, D, K) => [[-W / 2 + K, -D / 2], [W / 2 - K, -D / 2], [W / 2, -D / 2 + K], [W / 2, D / 2 - K], [W / 2 - K, D / 2], [-W / 2 + K, D / 2], [-W / 2, D / 2 - K], [-W / 2, -D / 2 + K]];
    const A = ring(w, d, k).map(([x, z]) => [x, -h / 2, z]), B = ring(w * tx, d * tz, k * Math.min(tx, tz)).map(([x, z]) => [x, h / 2, z + sh]);
    return this.push(loft(A, B), col, o);
  }
  cyl(r1, r2, h, col, o = {}) { const n = o.n || 10, A = [], B = []; for (let i = 0; i < n; i++) { const a = (i / n) * 6.28318 + (o.tw || 0); A.push([Math.sin(a) * r2, -h / 2, Math.cos(a) * r2]); B.push([Math.sin(a) * r1, h / 2, Math.cos(a) * r1]); } return this.push(loft(A, B, o.open), col, o); }
  // 旋转体：pts = [[半径, 高度], ...] 自下而上
  lathe(pts, col, o = {}) { const n = o.n || 12, T = [], a0 = o.a0 || 0, a1 = o.a1 || 6.28318; const P = (r, y, i) => { const a = a0 + ((a1 - a0) * i) / n; return [Math.sin(a) * r, y, Math.cos(a) * r]; }; for (let j = 0; j < pts.length - 1; j++) for (let i = 0; i < n; i++) { const [r, y] = pts[j], [R, Y] = pts[j + 1], a = P(r, y, i), b = P(r, y, i + 1), c = P(R, Y, i + 1), d = P(R, Y, i); if (r > 1e-4) T.push(a, b, c); if (R > 1e-4) T.push(a, c, d); if (o.two) { if (r > 1e-4) T.push(a, c, b); if (R > 1e-4) T.push(a, d, c); } } return this.push(T, col, o); }
  ball(r, col, o = {}) { const m = o.m || 5, pts = []; for (let i = 0; i <= m; i++) { const a = -1.5708 + ((o.cut ?? 1) * 3.14159 * i) / m; pts.push([Math.cos(a) * r, Math.sin(a) * r]); } return this.lathe(pts, col, { n: 9, ...o }); }
  ring(R, r, col, o = {}) { const n = o.n || 18, m = o.m || 5, T = [], P = (i, j) => { const a = (i / n) * (o.arc || 6.28318) + (o.a0 || 0), b = (j / m) * 6.28318; const q = R + Math.cos(b) * r; return [Math.sin(a) * q, Math.sin(b) * r * (o.fl || 1), Math.cos(a) * q]; }; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = P(i, j), b = P(i + 1, j), c = P(i + 1, j + 1), d = P(i, j + 1); T.push(a, b, c, a, c, d); } return this.push(T, col, o); }
  // 板：xy 平面多边形挤出厚度 th，用来做帆、牌、刀
  plate(pts, th, col, o = {}) { let A = 0; for (let i = 0; i < pts.length; i++) { const [x, y] = pts[i], [X, Y] = pts[(i + 1) % pts.length]; A += x * Y - X * y; } const P = A < 0 ? [...pts].reverse() : pts, F = P.map(([x, y]) => [x, y, th / 2]), K = P.map(([x, y]) => [x, y, -th / 2]), T = []; for (let i = 1; i < P.length - 1; i++) { T.push(F[0], F[i], F[i + 1], K[0], K[i + 1], K[i]); } for (let i = 0; i < P.length; i++) { const j = (i + 1) % P.length; T.push(K[i], K[j], F[j], K[i], F[j], F[i]); } return this.push(T, col, o); }
  strut(a, b, r, col, o = {}) { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d), h = Math.hypot(d[0], d[2]); const n = o.n || 6, A = [], B = [], u = d.map((v) => v / L), ref = h < 0.01 ? [1, 0, 0] : [0, 1, 0], s = nrm(crs(ref, u)), t = crs(u, s); const r2 = o.r2 ?? r; for (let i = 0; i < n; i++) { const g = (i / n) * 6.28318, c = Math.cos(g), q = Math.sin(g); A.push([0, 1, 2].map((k) => a[k] + (s[k] * c + t[k] * q) * r)); B.push([0, 1, 2].map((k) => b[k] + (s[k] * c + t[k] * q) * r2)); } return this.push(loft(A, B), col, o); }
  // 船体式放样：secs = [[z, 半宽, 半高, y中心, x中心], ...]，截面是圆角方
  hull(secs, col, o = {}) {
    const n = o.n || 8, sq = o.sq ?? 0.35, ring = ([z, w, h, y = 0, x = 0]) => Array.from({ length: n }, (_, i) => { const a = ((i + 0.5) / n) * 6.28318, c = Math.cos(a), s = Math.sin(a), k = 1 + sq * (1 / Math.max(Math.abs(c), Math.abs(s)) - 1); return [x + c * k * w, y + s * k * h * (s < 0 ? o.belly ?? 1 : 1), z]; });
    const T = []; let A = ring(secs[0]); for (let i = 2; i < n; i++) T.push(A[0], A[i], A[i - 1]);
    for (let j = 1; j < secs.length; j++) { const B = ring(secs[j]); for (let i = 0; i < n; i++) { const q = (i + 1) % n; T.push(A[i], A[q], B[q], A[i], B[q], B[i]); } A = B; } for (let i = 2; i < n; i++) T.push(A[0], A[i - 1], A[i]);
    return this.push(orient(T), col, o);
  }
  // 褶帆：下边 a→b，上边 c→d，折成 n 褶，amp 是褶深
  pleat(a, b, c, d, n, amp, col, o = {}) { const L = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, (p[2] || 0) + ((q[2] || 0) - (p[2] || 0)) * t], T = []; const P = []; for (let i = 0; i <= n; i++) { const t = i / n, e = i % 2 ? amp : -amp, x = L(a, b, t), y = L(c, d, t); x[2] += e; y[2] += e; P.push([x, y]); } for (let i = 0; i < n; i++) { const [x, y] = P[i], [u, v] = P[i + 1]; T.push(x, u, v, x, v, y); } this.push(T, col, { glow: 1, ...o }); if (o.rib !== 0) for (let i = 0; i <= n; i += o.rs || 1) this.strut(P[i][0], P[i][1], o.rib || 0.07, 'd', { n: 4, x: o.x, y: o.y, z: o.z, rx: o.rx, ry: o.ry, rz: o.rz }); return this; }
  fan(r0, R, a0, a1, n, amp, col, o = {}) { const T = [], P = []; for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n, e = i % 2 ? amp : -amp; P.push([[Math.sin(a) * r0, Math.cos(a) * r0, 0], [Math.sin(a) * R, Math.cos(a) * R, e]]); } for (let i = 0; i < n; i++) T.push(P[i][0], P[i + 1][0], P[i + 1][1], P[i][0], P[i + 1][1], P[i][1]); this.push(T, col, { glow: 1, ...o }); if (o.rib !== 0) for (let i = 0; i <= n; i += o.rs || 1) this.strut(P[i][0], P[i][1], o.rib || 0.07, 'd', { n: 4, x: o.x, y: o.y, z: o.z, rx: o.rx, ry: o.ry, rz: o.rz }); return this; }
  // 登记会动的零件：帆（合→开）、常转件、炮口
  sail(name, axis, shut, open, sc = null) { (this.sails ||= []).push([name, axis, shut, open, sc]); return this; }
  // 只在一个动作中出现的零件（例如近战才举起的刀）
  swap(name, acts) { (this.swaps ||= []).push([name, acts]); return this; }
  spin(name, axis, sp) { (this.spins ||= []).push([name, axis, sp]); return this; }
  mz(x, y, z) { this.muzzle = [x, y, z]; return this; }
  each(sides, f) { for (const s of sides) f(s); return this; }
  build() {
    const out = {};
    for (const k in this.n) { const q = this.n[k]; out[k] = { parent: q.parent, at: q.at, ...(q.rot ? { rot: q.rot } : {}), geo: q.p.length ? geom(q) : null }; }
    for (const to in this.links) { const from = this.links[to]; if (out[to] && out[from]?.geo) out[to].geo = out[from].geo; }
    const bones = Object.keys(this.n).map((name) => ({ name, parent: this.n[name].parent }));
    return { nodes: out, bones, hinges: this.hinges || [], sails: this.sails || [], spins: this.spins || [], swaps: this.swaps || [], motion: this.motion || null, skeletal: !!this.skeletal, muzzle: this.muzzle || [0, 7, 3] };
  }
  // 全部节点压成一个几何体，给实例化用
  flat() { const all = { p: [], c: [], g: [] }; const off = (q) => { let [x, y, z] = q.at, p = q.parent; while (p) { const a = this.n[p]; x += a.at[0]; y += a.at[1]; z += a.at[2]; p = a.parent; } return [x, y, z]; }; for (const k in this.n) { const q = this.n[k], [x, y, z] = off(q); for (let i = 0; i < q.p.length; i += 3) all.p.push(q.p[i] + x, q.p[i + 1] + y, q.p[i + 2] + z); for (const v of q.c) all.c.push(v); for (const v of q.g) all.g.push(v); } return geom(all); }
}
const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const nrm = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
function loft(A, B, open) { const T = [], n = A.length; for (let i = 0; i < n; i++) { const j = (i + 1) % n; T.push(A[i], B[j], A[j], A[i], B[i], B[j]); } if (!open) for (let i = 1; i < n - 1; i++) { T.push(A[0], A[i], A[i + 1]); T.push(B[0], B[i + 1], B[i]); } return orient(T); }
// loft 的环可能顺时针也可能逆时针：按质心判断整体朝向，必要时翻面
function orient(T) { let c = [0, 0, 0]; for (const p of T) for (let k = 0; k < 3; k++) c[k] += p[k] / T.length; let s = 0; for (let i = 0; i < T.length; i += 3) { const [a, b, d] = [T[i], T[i + 1], T[i + 2]], n = crs(b.map((v, k) => v - a[k]), d.map((v, k) => v - a[k])); s += n[0] * (a[0] - c[0]) + n[1] * (a[1] - c[1]) + n[2] * (a[2] - c[2]); } if (s < 0) for (let i = 0; i < T.length; i += 3) { const m = T[i + 1]; T[i + 1] = T[i + 2]; T[i + 2] = m; } return T; }
function geom(q) {
  const P = new Float32Array(q.p), N = new Float32Array(P.length);
  for (let i = 0; i < P.length; i += 9) { const ax = P[i + 3] - P[i], ay = P[i + 4] - P[i + 1], az = P[i + 5] - P[i + 2], bx = P[i + 6] - P[i], by = P[i + 7] - P[i + 1], bz = P[i + 8] - P[i + 2]; let x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx; const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l; for (let j = 0; j < 9; j += 3) { N[i + j] = x; N[i + j + 1] = y; N[i + j + 2] = z; } }
  const tf = q.tf;
  if (tf && tf.some((v) => v)) {
    // 曲面板件：按共享顶点位置平均同组面法线，保留其他装甲的硬边。
    const acc = new Map(), keyOf = (i) => `${Math.round(P[i] * 1000)},${Math.round(P[i + 1] * 1000)},${Math.round(P[i + 2] * 1000)}`;
    for (let tri = 0; tri < tf.length; tri++) {
      if (!tf[tri]) continue;
      const i = tri * 9, x = N[i], y = N[i + 1], z = N[i + 2];
      for (let j = 0; j < 9; j += 3) {
        const key = keyOf(i + j); let a = acc.get(key); if (!a) acc.set(key, (a = [0, 0, 0]));
        a[0] += x; a[1] += y; a[2] += z;
      }
    }
    for (let tri = 0; tri < tf.length; tri++) {
      if (!tf[tri]) continue;
      const i = tri * 9;
      for (let j = 0; j < 9; j += 3) {
        const a = acc.get(keyOf(i + j)), l = Math.hypot(a[0], a[1], a[2]) || 1;
        N[i + j] = a[0] / l; N[i + j + 1] = a[1] / l; N[i + j + 2] = a[2] / l;
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  g.setAttribute('tone', new THREE.BufferAttribute(new Uint8Array(q.c.map((v) => Math.round(v * 255))), 3, true)); g.setAttribute('glow', new THREE.BufferAttribute(new Uint8Array(q.g.map((v) => Math.round(v * 255))), 1, true));
  g.computeBoundingSphere(); return g;
}
