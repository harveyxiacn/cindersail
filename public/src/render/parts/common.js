// 通用分件工具：装甲倒角板、刻线、散热口、喷口、动力管、铆钉与尖刺。
// 所有机体共用这一套零件，只传入各自的配色和少量尺寸参数。
import { panel as bevelPanel, grille, hose, H, sides, piston } from '../fittings.js';
export { H, sides, piston, hose, grille };

export const TAU = Math.PI * 2;
export const INK = '#151c29', IRON = '#374456', STEEL = '#8494a0', SILVER = '#c6d1d3';
export const c3 = (k, col) => k.pal[col] || col;

// 带倒角的装甲板。lite 档位里自动退化为平面挤出板，保持轮廓与挂点一致。
export const panel = (k, pts, depth, col, o = {}, cut = 0.055) => bevelPanel(k, pts, depth, col, o, cut);

// 细小贴纸/警示标记：亮色底 + 深色符号，只出现在精修档。
export function decal(k, x, y, z, o = {}) {
  if (!k.fine) return;
  const { w = .36, h = .1, col = '#f4efdd', ink = INK, rx = 0, ry = 0, rz = 0 } = o;
  k.with({ x, y, z, rx, ry, rz }, () => {
    k.box(w, h, .018, col, { k: .006 });
    k.box(w * .4, h * .3, .026, ink, { x: -w * .18, k: .003 });
    k.box(w * .11, h * .46, .026, ink, { x: w * .07, k: .003 });
    k.box(w * .11, h * .46, .026, ink, { x: w * .22, k: .003 });
  });
}

// 圆角套甲：沿竖直 y 轴放样的圆角矩形壳体，用于肩甲、胸甲、腿甲和头盔等大曲面。
// secs = [[y, 半宽x, 半深z, z中心, x中心], ...]；sq 越大越接近方盒，n 控制圆周分段。
export function shell(k, secs, col, o = {}) {
  const { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, n = 12, sq = 0.55, ...rest } = o;
  const hs = secs.map(([yy, w, d, cz = 0, cx = 0]) => [yy, w, d, -(cz || 0), cx || 0]);
  k.with({ x, y, z, rx: rx - H, ry, rz }, () => k.hull(hs, col, { n, sq, smooth: true, ...rest }));
  return k;
}

// 横向套甲：沿 x 轴放样的圆角壳体（用于肩甲、护腕等左右延伸的曲面）。
// secs = [[x, 半深z, 半高y, y中心, z中心], ...]
export function shellX(k, secs, col, o = {}) {
  const { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, n = 12, sq = 0.55, ...rest } = o;
  const hs = secs.map(([xx, d, h, cy = 0, cz = 0]) => [xx, d, h, cy || 0, -(cz || 0)]);
  k.with({ x, y, z, rx, ry: (ry || 0) + H, rz }, () => k.hull(hs, col, { n, sq, smooth: true, ...rest }));
  return k;
}

// 零件内部的渗线/接缝：贴着表面的细黑线，只在精修档位生成。
export function seam(k, pts, col = INK, r = 0.022, o = {}) {
  if (!k.fine) return;
  const P = pts.map((p) => (p.length > 2 ? p : [p[0], p[1], 0]));
  for (let i = 1; i < P.length; i++) k.strut(P[i - 1], P[i], r, col, { n: 4, ...o });
}

// 短槽：装甲表面的散热槽/刻线凹槽。
export function slot(k, w, h, d, col, x, y, z, o = {}) {
  if (!k.fine) return;
  k.box(w, h, d, col, { x, y, z, k: Math.min(w, h) * 0.18, ...o });
}

// 百叶式散热口：外框 + 深色内腔 + 金属叶片。
export function vent(k, o = {}) {
  const { x = 0, y = 0, z = 0, w = 0.56, h = 0.36, d = 0.1, n = 3, frame = STEEL, slat = INK, back = INK, rx = 0, ry = 0, rz = 0 } = o;
  k.with({ x, y, z, rx, ry, rz }, () => {
    k.box(w, h, d, back, { k: 0.02 });
    const fw = k.fine ? 0.045 : 0.03;
    k.box(w + fw * 1.4, fw * 2.1, d * 1.45, frame, { y: h / 2 + fw * 0.2, k: 0.02 });
    k.box(w + fw * 1.4, fw * 2.1, d * 1.45, frame, { y: -h / 2 - fw * 0.2, k: 0.02 });
    k.box(fw * 2.1, h + fw, d * 1.45, frame, { x: w / 2 + fw * 0.2, k: 0.02 });
    k.box(fw * 2.1, h + fw, d * 1.45, frame, { x: -w / 2 - fw * 0.2, k: 0.02 });
    for (let i = 0; i < n; i++) {
      const yy = h * (0.34 - (i / Math.max(1, n - 1)) * 0.68);
      k.box(w * 0.88, h / (n * 2.4), d * 1.1, slat, { y: yy, z: d * 0.18, rx: -0.3, k: 0.015 });
    }
  });
}

// 推进器喷口：外钟形壳 + 深色内壁 + 发光喉部，默认朝 -Z（向后）。
export function thruster(k, x, y, z, r, len, o = {}) {
  const n = o.n || (k.fine ? 10 : 8), col = o.col || STEEL, inner = o.inner || INK, gc = o.glowCol || '#6db8ff';
  k.with({ x, y, z, rx: o.rx || 0, ry: o.ry || 0, rz: o.rz || 0 }, () => {
    k.lathe([[r * 0.52, 0], [r * 0.78, len * 0.34], [r * 0.96, len * 0.72], [r, len * 0.98], [r * 0.88, len]], col, { n, rx: -H });
    k.lathe([[r * 0.82, len * 0.95], [r * 0.64, len * 0.48], [r * 0.34, len * 0.18], [0, len * 0.16]], inner, { n, rx: -H });
    k.lathe([[0, len * 0.3], [r * 0.34, len * 0.34], [r * 0.56, len * 0.16]], gc, { n: n - 2, rx: -H, glow: o.glow ?? 0.78 });
    if (k.fine && r > 0.2) k.box(r * 0.26, r * 0.16, len * 0.44, inner, { x: r * 0.36, y: -r * 0.34, rx: -H + 0.3 });
  });
}

// 螺钉/铆钉（六角头），默认朝 +Z；dir='x' 朝侧面。
export function bolt(k, x, y, z, r = 0.045, col = STEEL, dir = 'z') {
  if (!k.fine) return;
  const o = { x, y, z, n: 6 };
  if (dir === 'z') o.rx = H; else if (dir === 'x') o.rz = H; else if (dir === 'y') o.rx = 0;
  k.cyl(r, r, 0.05, col, o);
}
export function bolts(k, pts, r = 0.045, col = STEEL, dir = 'z') {
  if (!k.fine) return;
  for (const p of pts) bolt(k, p[0], p[1], p[2], p[1] === undefined ? r : r, col, dir);
}

// 动力管/电缆：折线管 + 金属束环。
export function tube(k, pts, r, col = INK, o = {}) {
  const n = o.n || 7, ringEvery = o.ringEvery || 0, rc = o.ringCol || STEEL;
  for (let i = 1; i < pts.length; i++) {
    k.strut(pts[i - 1], pts[i], r * (1 - (o.taper || 0) * (i - 1) / Math.max(1, pts.length - 1)), col, { n });
    if (i < pts.length - 1) k.ball(r * 1.02, col, { x: pts[i][0], y: pts[i][1], z: pts[i][2], n: 8, m: 4 });
    if (ringEvery && i % ringEvery === 0 && i < pts.length) k.ball(r * 1.18, rc, { x: pts[i][0], y: pts[i][1], z: pts[i][2], n: 10, m: 4 });
  }
}

// 圆锥尖刺：用于扎古肩盾与散热刺。
export function spike(k, x, y, z, r, len, col, o = {}) {
  k.with({ x, y, z, rx: o.rx || 0, ry: o.ry || 0, rz: o.rz || 0 }, () => {
    k.cyl(r * 1.08, r * 1.16, len * 0.14, o.base || INK, { y: len * 0.07, n: 10 });
    k.cyl(r * 0.05, r * 0.96, len, col, { y: len * 0.56, n: 10 });
    k.cyl(0, r * 0.16, len * 0.14, o.tip || col, { y: len * 1.1, n: 8 });
  });
}

// 圆盘关节盖：用于肩、肘、膝、踝外侧。
export function jointCap(k, x, y, z, r, s, o = {}) {
  k.with({ x, y, z }, () => {
    k.cyl(r, r, 0.14, o.col || STEEL, { rz: H, n: 12 });
    k.cyl(r * 0.72, r * 0.72, 0.18, o.inner || INK, { rz: H, n: 12 });
    k.cyl(r * 0.32, r * 0.32, 0.2, o.hub || '#d7b24e', { rz: H * s, n: 8 });
    if (k.fine) for (let i = 0; i < 6; i++) {
      const a = i * TAU / 6;
      k.cyl(r * 0.075, r * 0.075, 0.21, o.bolt || STEEL, { y: Math.sin(a) * r * 0.52, z: Math.cos(a) * r * 0.52, rz: H, n: 6 });
    }
  });
}

// 机械活动框架：一个带轴套的圆柱关节。
export function joint(k, x, y, z, r, axis = 'x', o = {}) {
  const rot = axis === 'x' ? { rz: H } : axis === 'z' ? { rx: H } : {};
  k.cyl(r, r, o.w || r * 1.25, o.col || IRON, { x, y, z, ...rot, n: o.n || 10 });
  if (o.ring) k.ring(r * 1.05, r * 0.12, o.ring, { x, y, z, rx: axis === 'x' ? 0 : H, rz: axis === 'x' ? H : 0, n: 12, m: 4 });
}
