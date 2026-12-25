// 确定性数学。浏览器与 Node 必须算出逐位相同的结果，
// 所以战斗内核里只允许 + - * / sqrt floor imul，三角函数一律用这里的多项式版本。
export const PI = 3.141592653589793;
export const TAU = 6.283185307179586;

export function wrap(a) {               // 归一到 (-PI, PI]
  a = a - TAU * Math.floor((a + PI) / TAU);
  return a;
}
export function dsin(a) {
  a = wrap(a);
  if (a > PI / 2) a = PI - a; else if (a < -PI / 2) a = -PI - a;
  const x = a * a;
  return a * (1 - x * (0.16666666666 - x * (0.00833333315 - x * (0.000198409 - x * 0.0000027526))));
}
export const dcos = (a) => dsin(a + PI / 2);
export function datan2(y, x) {
  const ax = x < 0 ? -x : x, ay = y < 0 ? -y : y;
  if (ax === 0 && ay === 0) return 0;
  const inv = ay > ax, z = inv ? ax / ay : ay / ax, s = z * z;
  let r = z * (0.99997726 + s * (-0.33262347 + s * (0.19354346 + s * (-0.11643287 + s * (0.05265332 - s * 0.01172120)))));
  if (inv) r = PI / 2 - r;
  if (x < 0) r = PI - r;
  return y < 0 ? -r : r;
}
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const len = (x, z) => Math.sqrt(x * x + z * z);
export const angDiff = (a, b) => wrap(a - b);
export function turnTo(cur, want, step) {
  const d = wrap(want - cur);
  return wrap(cur + (d > step ? step : d < -step ? -step : d));
}

// mulberry32：状态只有一个 32 位整数，方便随战斗状态一起克隆
export function rnd(holder) {
  let a = (holder.rs + 0x6d2b79f5) | 0;
  holder.rs = a;
  let t = Math.imul(a ^ (a >>> 15), a | 1);
  t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export const rndRange = (h, a, b) => a + (b - a) * rnd(h);
export const rndInt = (h, n) => Math.floor(rnd(h) * n);
export const pick = (h, arr) => arr[rndInt(h, arr.length)];

export function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}
// 按玩家传来的名字查表：只认表里自己的键，挡掉 __proto__、constructor 之类
export const own = (o, k) => (typeof k === 'string' && Object.hasOwn(o, k) ? o[k] : undefined);
