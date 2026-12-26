// 背包与追加装备：通用背包芯、飞翼/龙骑兵/战术背包、扎古飞弹翼、肩炮与腰轨炮。
// 每种背包都由可复用的根部挂架 + 层叠翼片 + 推进器 + 挂载武器组成。
import { H, panel, seam, slot, vent, thruster, bolt, bolts, tube, spike } from './common.js';

const WING_TABLE = {
  aile: { k: 'wide', span: 4.3, rise: 1.25, sweep: 0.3 },
  ootori: { k: 'wide', span: 4.7, rise: 1.6, sweep: 0.3, c2: 'acc2', c3: 'acc' },
  noir: { k: 'wide', span: 4.1, rise: 1.3, sweep: 0.3, c1: 'dark', c2: 'sec', c3: 'acc' },
  iwsp: { k: 'wide', span: 4.9, rise: 1.4, sweep: 0.3 },
  freedom: { k: 'tall', span: 3.4, rise: 1.15, sweep: 0.34 },
  justice: { k: 'wide', span: 4.5, rise: 1.55, sweep: 0.34 },
  aegis: { k: 'wide', span: 4.2, rise: 1.7, sweep: 0.34 },
  buster: { k: 'wide', span: 2.7, rise: 0.9, sweep: 0.26 },
  blitz: { k: 'wide', span: 4.0, rise: 1.25, sweep: 0.3, c1: 'dark', c2: 'sec', c3: 'acc' },
  duel: { k: 'wide', span: 3.0, rise: 0.9, sweep: 0.24, small: true },
  strikefreedom: { k: 'tall', span: 3.9, rise: 1.18, sweep: 0.32, sf: true, c1: 'main', c2: 'acc2', c3: 'sec', glow: true },
  infjustice: { k: 'wide', span: 4.7, rise: 1.7, sweep: 0.34 },
  destiny: { k: 'tall', span: 3.8, rise: 1.18, sweep: 0.34, glow: true, c1: 'main', c2: 'sec', c3: 'acc' },
  force: { k: 'wide', span: 4.2, rise: 1.3, sweep: 0.28 },
  sword: { k: 'wide', span: 2.4, rise: 0.8, sweep: 0.22 },
  blast: { k: 'wide', span: 2.6, rise: 0.8, sweep: 0.22, c1: 'main', c2: 'sec', c3: 'acc2' },
  eclipse: { k: 'wide', span: 4.8, rise: 1.6, sweep: 0.32, c1: 'sec', c2: 'dark', c3: 'acc2' },
  astrayflight: { k: 'wide', span: 3.8, rise: 1.2, sweep: 0.28 },
  tactical: { k: 'wide', span: 5.2, rise: 1.8, sweep: 0.34 },
  turnred: { k: 'wide', span: 4.6, rise: 1.55, sweep: 0.3, c1: 'acc', c2: 'dark', c3: 'acc2' },
  reddragon: { k: 'wide', span: 4.8, rise: 1.6, sweep: 0.32, c1: 'acc', c2: 'sec', c3: 'acc2' },
  blue: { k: 'wide', span: 3.1, rise: 0.9, sweep: 0.26, second: false },
  blue2: { k: 'wide', span: 4.4, rise: 1.4, sweep: 0.3 },
  blueD: { k: 'x', span: 4.0, rise: 1.0, sweep: 0.3, glow: true },
  mirage: { k: 'x', span: 4.1, rise: 1.0, sweep: 0.26, glow: true, c1: 'main', c2: 'sec', c3: 'acc2' },
  outframe: { k: 'wide', span: 2.8, rise: 0.8, sweep: 0.24, second: false },
  astrayNoir: { k: 'wide', span: 4.2, rise: 1.3, sweep: 0.3, c1: 'dark', c2: 'sec', c3: 'acc' },
  testament: { k: 'x', span: 4.5, rise: 1.1, sweep: 0.28, c1: 'dark', c2: 'sec', c3: 'acc', glow: true },
};

export function buildPacks(k, p) {
  k.node('pack', 'chest', 0, 1.45, -0.98);
  packBase(k, p);
  if (p.gear.head === 'monoeye') {
    packBaseMono(k, p);
    monoWings(k, p);
    monoPackExtra(k, p);
  } else {
    heroPackExtra(k, p);
    if (p.gear.pack === 'providence') providenceRing(k, p);
    else {
      const cfg = WING_TABLE[p.gear.pack] || WING_TABLE.aile;
      const o = resolveOpts(p, cfg);
      if (p.gear.pack === 'reddragon') for (const sx of [-1, 1]) dragonHead(k, p, 1.3, 1.52, -0.16, sx * 1.16, sx * 0.32);
      for (const [s, n] of [[1, 'L'], [-1, 'R']]) {
        k.node('wing' + n, 'pack', s * 0.58, 0.5, -0.16);
        k.rot(o.k === 'tall' ? -0.12 : o.k === 'x' ? 0.04 : 0, s * o.sweep, 0);
        wingGeo(k, p, s, o, false);
        if (o.second !== false) {
          k.node('wing' + n + '2', 'wing' + n, s * 0.3, -0.12, 0.04);
          k.rot(o.k === 'tall' ? -0.08 : 0, s * (o.sweep * 0.8), 0);
          wingGeo(k, p, s, o, true);
          k.hinge('wing' + n + '2', 'z', s > 0 ? -0.42 : 0.42, s > 0 ? 0.18 : -0.18);
        }
        k.hinge('wing' + n, 'z', s > 0 ? -0.68 : 0.68, s > 0 ? 0.26 : -0.26);
      }
    }
    // 特色背包追加件
    if (p.gear.pack === 'sword') stowedTwins(k, p);
    if (p.gear.pack === 'outframe') radarPack(k, p);
    if (p.gear.pack === 'tactical') tacticalPack(k, p);
  }
  k.on('root');
}

function resolveOpts(p, cfg) {
  const C = p.colors, o = { ...cfg };
  if (o.c1) o.c1 = C[o.c1] || o.c1;
  if (o.c2) o.c2 = C[o.c2] || o.c2;
  if (o.c3) o.c3 = C[o.c3] || o.c3;
  return o;
}

function packBase(k, p) {
  const C = p.colors, { main: W, sec: S, acc: A, acc2: Y, dark: D, metal: M, sub: J, glow: G } = C;
  const mono = p.gear.head === 'monoeye';
  // 内构与连接架
  k.box(1.26, 1.28, 0.62, J, { y: 0.12, z: 0.0, t: [0.86, 0.9], k: 0.14 });
  k.box(1.02, 1.08, 0.26, D, { y: 0.18, z: 0.34, t: [0.86, 0.9], k: 0.08 });
  k.box(0.9, 0.86, 0.28, S, { y: 0.26, z: -0.24, t: [0.82, 0.86], k: 0.12 });
  k.box(0.68, 0.3, 0.24, W, { y: 0.72, z: -0.2, t: [0.8, 0.86], k: 0.08 });
  k.box(0.36, 0.28, 0.32, D, { y: 0.78, z: 0.02, t: [0.78, 0.84], k: 0.07 });
  k.box(0.2, 0.18, 0.1, G, { y: 0.79, z: 0.21, glow: 0.65 });
  // 两侧挂点与推进器
  for (const sx of [-1, 1]) {
    k.cyl(0.26, 0.3, 0.4, M, { x: sx * 0.4, y: -0.46, z: -0.34, rx: H, n: 12 });
    thruster(k, sx * 0.34, -0.34, -0.36, 0.28, 0.58, { col: M, inner: D, glowCol: G });
    k.box(0.26, 0.7, 0.34, S, { x: sx * 0.64, y: 0.14, z: -0.04, t: [0.82, 0.88], k: 0.07 });
    if (!mono) {
      k.with({ x: sx * 0.67, y: 0.48, z: -0.16, rz: sx * 0.14 }, () => {
        k.cyl(0.085, 0.1, 0.78, W, { rx: -0.18, n: 10 });
        k.cyl(0.11, 0.11, 0.08, M, { y: 0.39, rx: -0.18, n: 10 });
        k.cyl(0.075, 0.075, 0.12, G, { y: -0.42, rx: -0.18, glow: 0.55, n: 9 });
        k.box(0.16, 0.1, 0.16, A, { y: 0.32, k: 0.03 });
      });
    } else {
      k.box(0.24, 0.62, 0.3, S, { x: sx * 0.64, y: 0.2, z: 0.14, t: [0.82, 0.86], k: 0.07 });
      if (k.fine) vent(k, { x: sx * 0.5, y: 0.34, z: 0.24, w: 0.26, h: 0.22, n: 2, frame: M, slat: D, back: D, d: 0.07 });
    }
  }
  // 中央散热格栅、接缝和螺钉
  vent(k, { x: 0, y: 0.22, z: -0.4, w: 0.62, h: 0.46, d: 0.08, n: 3, frame: M, slat: D, back: D });
  if (k.fine) {
    seam(k, [[-0.4, 0.52, -0.39], [0.4, 0.52, -0.39]], D, 0.021);
    bolts(k, [[-0.4, 0.64, -0.38], [0.4, 0.64, -0.38], [-0.4, -0.18, -0.38], [0.4, -0.18, -0.38]], 0.04, Y);
    for (let i = 0; i < 3; i++) slot(k, 0.34, 0.04, 0.04, M, 0, -0.08 - i * 0.09, -0.39);
  }
}

function wingGeo(k, p, s, o, small) {
  const C = p.colors, { main: W, sec: S, acc: A, acc2: Y, dark: D, eye: E, glow: G, metal: M } = C;
  const c1 = o.c1 || W, c2 = o.c2 || S, c3 = o.c3 || A;
  const L = o.span * (small ? 0.56 : 1), rise = o.rise || 1.2;
  const deg = small ? 0.9 : 1;
  // 翼根机械臂、转轴与喷口
  k.with({ x: s * 0.03, sx: s }, () => {
    k.box(0.3, 0.42, 0.38, D, { x: 0.08, y: 0, z: -0.02, k: 0.07 });
    k.cyl(0.2, 0.2, 0.46, M, { x: 0.14, y: 0.02, z: 0.02, rz: H, n: 12 });
    k.cyl(0.1, 0.1, 0.5, Y, { x: 0.14, y: 0.02, z: 0.02, rz: H, n: 8 });
    k.strut([0.16, 0.04, 0.03], [0.66 * deg, 0.2 * deg, 0.04], 0.095, M, { n: 7 });
    k.box(0.22, 0.18, 0.24, S, { x: 0.48 * deg, y: 0.12 * deg, z: 0.06, k: 0.04 });
    thruster(k, 0.24, -0.16, -0.04, 0.2 * deg, 0.44, { col: M, inner: D, glowCol: G });
    if (k.fine) {
      bolt(k, 0.14, 0.02, 0.24, 0.065, Y);
      k.box(0.16, 0.1, 0.09, G, { x: 0.49 * deg, y: 0.25 * deg, z: 0.03, glow: 0.55 });
      k.box(0.12, 0.1, 0.09, A, { x: 0.49 * deg, y: -0.02 * deg, z: 0.03 });
    }
    if (o.k === 'wide') wideWing(k, p, s, L, rise, c1, c2, c3, o, small);
    else if (o.k === 'tall') tallWing(k, p, s, L, rise, c1, c2, c3, o, small);
    else xWing(k, p, s, L, rise, c1, c2, c3, o, small);
  });
}

function wideWing(k, p, s, L, rise, c1, c2, c3, o, small) {
  const C = p.colors, D = C.dark, M = C.metal, Y = C.acc2, G = C.glow;
  const rr = rise / 1.2;
  const outer = [[0.06, 0.1], [0.38, 0.16], [L * 0.42, 0.55 * rr], [L * 0.78, 1.34 * rr], [L * 0.98, 1.22 * rr], [L * 0.9, 0.66 * rr], [L * 0.62, 0.16 * rr], [L * 0.32, -0.14], [0.12, -0.22], [-0.08, -0.08]];
  const inner = [[0.2, 0.08], [0.5, 0.12], [L * 0.46, 0.48 * rr], [L * 0.7, 0.94 * rr], [L * 0.8, 1.02 * rr], [L * 0.68, 0.52 * rr], [L * 0.48, 0.14 * rr], [0.3, -0.02]];
  const tip = [[L * 0.77, 1.3 * rr], [L * 0.97, 1.2 * rr], [L * 0.9, 0.72 * rr], [L * 0.8, 0.68 * rr]];
  const trim = [[0.1, -0.12], [L * 0.32, -0.08], [L * 0.58, 0.14 * rr], [L * 0.4, 0.17 * rr], [0.14, -0.03]];
  const strip = [[0.34, 0.15], [0.72, 0.34], [L * 0.6, 0.76 * rr], [L * 0.8, 1.1 * rr], [L * 0.78, 0.92 * rr], [L * 0.54, 0.46 * rr], [0.3, 0.05]];
  panel(k, outer, 0.12, D, { z: -0.06 }, 0.04);
  panel(k, outer, 0.17, c1, {}, 0.06);
  panel(k, inner, 0.11, c2, { z: 0.12 }, 0.045);
  panel(k, tip, 0.08, c3, { z: 0.13 }, 0.03);
  panel(k, trim, 0.065, c2, { z: 0.13 }, 0.025);
  if (o.glow || p.gear.pack === 'strikefreedom' || p.gear.pack === 'destiny') panel(k, strip, 0.045, G, { z: 0.19, glow: 0.68 }, 0.015);
  // 背面同色叠层：战斗镜头从背后看也能看到完整配色
  panel(k, outer, 0.06, c1, { z: -0.1 }, 0.035);
  panel(k, inner, 0.045, c2, { z: -0.135 }, 0.028);
  panel(k, trim, 0.035, c3, { z: -0.16 }, 0.02);
  if (o.glow || p.gear.pack === 'strikefreedom' || p.gear.pack === 'destiny') panel(k, strip, 0.03, G, { z: -0.178, glow: 0.58 }, 0.012);
  // 翼片刻线、铰链盖和调整片
  if (k.fine) {
    seam(k, [[L * 0.14, 0.06, 0.1], [L * 0.44, 0.44 * rr, 0.1], [L * 0.7, 0.92 * rr, 0.1]], D, 0.02);
    seam(k, [[L * 0.3, -0.02, 0.1], [L * 0.58, 0.32 * rr, 0.1], [L * 0.84, 0.76 * rr, 0.1]], D, 0.02);
    bolts(k, [[L * 0.24, 0.12 * rr, 0.11], [L * 0.5, 0.46 * rr, 0.115], [L * 0.72, 0.86 * rr, 0.115], [L * 0.86, 0.24 * rr, 0.11], [L * 0.36, -0.02, 0.11]], 0.042, Y);
    for (let i = 0; i < 3; i++) slot(k, L * 0.14, 0.06, 0.045, D, L * (0.46 + i * 0.11), 0.34 * rr + i * 0.14 * rr, 0.1, { rz: 0.52 });
    k.box(L * 0.3, 0.05, 0.05, c3, { x: L * 0.55, y: 0.16 * rr, z: 0.12, rz: 0.18 });
  }
  if (!small) {
    k.with({ x: L * 0.5, y: 0.4 * rr, z: 0.165 }, () => vent(k, { w: 0.34, h: 0.22, d: 0.065, n: 2, frame: M, slat: D, back: D }));
  }
}

function featherPts(L, H) {
  return {
    outer: [[0.04, 0.06], [0.36, 0.17], [L * 0.38, H * 0.28], [L * 0.52, H * 0.62], [L * 0.64, H * 0.94], [L * 0.72, H * 1.02], [L * 0.76, H * 0.95], [L * 0.66, H * 0.68], [L * 0.52, H * 0.38], [L * 0.3, H * 0.18], [0.12, H * 0.12]],
    inner: [[0.16, 0.09], [0.36, 0.2], [L * 0.42, H * 0.34], [L * 0.53, H * 0.64], [L * 0.63, H * 0.93], [L * 0.66, H * 0.8], [L * 0.58, H * 0.56], [L * 0.44, H * 0.3], [0.26, H * 0.13]],
    tip: [[L * 0.61, H * 0.9], [L * 0.71, H * 1.01], [L * 0.76, H * 0.96], [L * 0.67, H * 0.71], [L * 0.61, H * 0.73]],
    strip: [[0.23, H * 0.13], [0.3, H * 0.18], [L * 0.44, H * 0.47], [L * 0.57, H * 0.8], [L * 0.55, H * 0.86], [L * 0.42, H * 0.54], [0.24, H * 0.19]],
    trim: [[0.08, H * 0.06], [0.3, H * 0.1], [L * 0.42, H * 0.22], [L * 0.34, H * 0.24], [0.14, H * 0.11]],
  };
}

function tallFeather(k, p, L, H, c1, c2, c3, o, glow, small, rot = 0) {
  const C = p.colors, D = C.dark, Y = C.acc2, M = C.metal;
  const f = featherPts(L, H);
  k.with({ rz: rot }, () => {
    panel(k, f.outer, 0.11, D, { z: -0.055 }, 0.035);
    panel(k, f.outer, 0.16, c1, {}, 0.055);
    panel(k, f.inner, 0.1, c2, { z: 0.11 }, 0.04);
    panel(k, f.tip, 0.08, c3, { z: 0.12 }, 0.03);
    panel(k, f.trim, 0.06, Y, { z: 0.12 }, 0.025);
    if (glow) panel(k, f.strip, 0.045, C.glow, { z: 0.175, glow: 0.7 }, 0.015);
    if (k.fine) {
      seam(k, [[0.12, H * 0.08, 0.09], [L * 0.35, H * 0.32, 0.09], [L * 0.51, H * 0.66, 0.09]], D, 0.019);
      seam(k, [[0.25, H * 0.08, 0.09], [L * 0.48, H * 0.34, 0.09], [L * 0.64, H * 0.72, 0.09]], D, 0.019);
      bolts(k, [[L * 0.22, H * 0.15, 0.095], [L * 0.42, H * 0.4, 0.1], [L * 0.58, H * 0.74, 0.1], [L * 0.67, H * 0.88, 0.1]], 0.038, Y);
      for (let i = 0; i < 3; i++) slot(k, 0.22, 0.05, 0.04, D, L * 0.28 + i * 0.12, H * 0.2 + i * H * 0.12, 0.09);
    }
    // 背面叠层
    panel(k, f.outer, 0.055, c1, { z: -0.095 }, 0.032);
    panel(k, f.inner, 0.04, c2, { z: -0.13 }, 0.025);
    panel(k, f.trim, 0.03, Y, { z: -0.155 }, 0.02);
    if (glow) panel(k, f.strip, 0.028, C.glow, { z: -0.172, glow: 0.52 }, 0.012);
    if (!small) k.with({ x: L * 0.36, y: H * 0.3, z: 0.145 }, () => vent(k, { w: 0.28, h: 0.18, d: 0.06, n: 2, frame: M, slat: D, back: D }));
  });
}

function tallWing(k, p, s, L, rise, c1, c2, c3, o, small) {
  const C = p.colors, H = L * 0.94 * rise / 1.2;
  if (o.sf) {
    // 强袭自由：每侧 4 片龙骑兵翼（主翼节点 2 片，副翼节点 2 片）。
    tallFeather(k, p, L, H, c1, c2, c3, o, o.glow, small, 0.06);
    tallFeather(k, p, L * 0.86, H * 0.95, c2, c1, c3, o, o.glow, small, -0.13);
    // 龙骑兵的金色挂架与光束炮口
    k.with({ x: L * 0.15, y: H * 0.1, z: 0.06 }, () => {
      k.cyl(0.105, 0.105, 0.2, C.acc2, { rx: H, n: 10 });
      k.cyl(0.065, 0.065, 0.1, C.glow, { z: 0.13, rx: H, n: 9, glow: 0.75 });
      k.box(0.24, 0.12, 0.18, C.dark, { z: -0.1, k: 0.035 });
    });
  } else {
    tallFeather(k, p, L, H, c1, c2, c3, o, o.glow, small, 0);
    // 后面叠一片较短的稳定翼
    tallFeather(k, p, L * 0.72, H * 0.7, c2, c3, c1, o, false, true, -0.2);
    k.box(L * 0.4, 0.06, 0.06, C.acc2, { x: L * 0.36, y: H * 0.42, z: 0.13, rz: 0.62 });
    if (k.fine) bolts(k, [[L * 0.32, H * 0.32, 0.1], [L * 0.56, H * 0.74, 0.1]], 0.04, C.acc2);
  }
}

function xWing(k, p, s, L, rise, c1, c2, c3, o, small) {
  const C = p.colors, D = C.dark, Y = C.acc2, M = C.metal, G = C.glow;
  const H = L * 0.54 * (rise || 1);
  const up = [[0.04, 0.04], [0.42, 0.14], [L * 0.62, H * 0.34], [L * 0.91, H * 0.82], [L * 0.98, H * 1.0], [L * 0.84, H * 0.95], [L * 0.56, H * 0.52], [L * 0.26, H * 0.2], [0.08, 0.12]];
  const upIn = [[0.18, H * 0.1], [0.42, H * 0.17], [L * 0.58, H * 0.36], [L * 0.82, H * 0.72], [L * 0.86, H * 0.82], [L * 0.68, H * 0.58], [L * 0.44, H * 0.28]];
  const lo = [[0.04, -0.04], [0.46, 0.0], [L * 0.78, H * 0.18], [L * 0.97, H * 0.32], [L * 0.92, H * 0.43], [L * 0.66, H * 0.34], [L * 0.32, H * 0.16], [0.06, 0.08]];
  const loIn = [[0.2, H * 0.02], [0.5, H * 0.05], [L * 0.72, H * 0.18], [L * 0.86, H * 0.28], [L * 0.72, H * 0.28], [L * 0.48, H * 0.17]];
  const strip = [[0.26, H * 0.11], [0.42, H * 0.18], [L * 0.64, H * 0.44], [L * 0.86, H * 0.82], [L * 0.8, H * 0.76], [L * 0.6, H * 0.38], [0.28, H * 0.14]];
  for (const [pts, inp, col, tipc] of [[up, upIn, c1, c3], [lo, loIn, c2, c3]]) {
    panel(k, pts, 0.1, D, { z: -0.05 }, 0.035);
    panel(k, pts, 0.16, col, {}, 0.055);
    panel(k, inp, 0.09, c3, { z: 0.105 }, 0.035);
  }
  if (o.glow) panel(k, strip, 0.045, G, { z: 0.17, glow: 0.72 }, 0.015);
  for (const [pts, inp, col] of [[up, upIn, c1], [lo, loIn, c2]]) {
    panel(k, pts, 0.055, col, { z: -0.095 }, 0.032);
    panel(k, inp, 0.038, c3, { z: -0.13 }, 0.025);
  }
  if (o.glow) panel(k, strip, 0.028, G, { z: -0.152, glow: 0.56 }, 0.012);
  // 交叉翼根部机械框与端部
  k.box(0.6, 0.24, 0.3, D, { x: 0.26, y: H * 0.04, z: 0.02, k: 0.07 });
  k.cyl(0.14, 0.14, 0.38, M, { x: 0.32, y: H * 0.05, z: 0.03, rz: H, n: 10 });
  if (k.fine) {
    seam(k, [[0.22, H * 0.12, 0.09], [L * 0.5, H * 0.34, 0.09], [L * 0.8, H * 0.76, 0.09]], D, 0.02);
    seam(k, [[0.26, H * 0.02, 0.09], [L * 0.56, H * 0.16, 0.09], [L * 0.86, H * 0.3, 0.09]], D, 0.02);
    bolts(k, [[L * 0.3, H * 0.14, 0.1], [L * 0.54, H * 0.38, 0.102], [L * 0.78, H * 0.76, 0.102], [L * 0.52, H * 0.12, 0.1], [L * 0.78, H * 0.24, 0.1]], 0.038, Y);
    for (let i = 0; i < 2; i++) slot(k, 0.24, 0.05, 0.04, D, L * 0.38 + i * 0.16, H * 0.26 + i * H * 0.14, 0.09);
  }
}

function heroPackExtra(k, p) {
  const C = p.colors, { main: W, sec: S, acc: A, acc2: Y, dark: D, metal: M, glow: G } = C, kind = p.gear.pack;
  // 不同背包的中枢追加装甲
  if (['freedom', 'strikefreedom', 'destiny', 'justice', 'infjustice', 'providence'].includes(kind)) {
    k.box(1.0, 1.3, 0.24, S, { y: 0.36, z: 0.38, t: [0.84, 0.9], k: 0.1 });
    k.box(0.6, 1.05, 0.2, W, { y: 0.34, z: 0.51, t: [0.8, 0.86], k: 0.08 });
    k.box(0.26, 0.7, 0.12, A, { y: 0.34, z: 0.62, k: 0.04 });
    k.box(0.66, 0.22, 0.18, Y, { y: 0.92, z: 0.36, t: [0.8, 0.86], k: 0.05 });
    if (k.fine) {
      seam(k, [[-0.44, 0.94, 0.5], [-0.44, -0.18, 0.5]], D, 0.02);
      seam(k, [[0.44, 0.94, 0.5], [0.44, -0.18, 0.5]], D, 0.02);
      bolts(k, [[-0.39, 0.82, 0.595], [0.39, 0.82, 0.595], [-0.39, -0.06, 0.595], [0.39, -0.06, 0.595]], 0.04, Y);
      vent(k, { x: 0, y: 0.56, z: 0.625, w: 0.38, h: 0.2, d: 0.06, n: 2, frame: M, slat: D, back: D });
    }
    if (kind === 'destiny' || kind === 'strikefreedom' || kind === 'freedom') {
      for (const sx of [-1, 1]) {
        k.box(0.16, 0.48, 0.2, S, { x: sx * 0.68, y: 0.64, z: 0.12, t: [0.8, 0.86], k: 0.04 });
        k.box(0.1, 0.34, 0.1, G, { x: sx * 0.68, y: 0.64, z: 0.24, glow: 0.65 });
      }
    }
  }
  if (kind === 'buster') {
    for (const sx of [-1, 1]) {
      k.with({ x: sx * 0.64, y: 0.5, z: 0.08 }, () => {
        k.box(0.52, 0.62, 0.56, S, { t: [0.86, 0.9], k: 0.12 });
        k.box(0.4, 0.16, 0.44, W, { y: 0.26, k: 0.05 });
        k.cyl(0.19, 0.19, 0.58, M, { rx: H, n: 12 });
        k.cyl(0.12, 0.12, 0.64, D, { rx: H, n: 10 });
        k.box(0.3, 0.14, 0.2, A, { y: -0.28, z: 0.24, k: 0.03 });
      });
    }
  }
  if (kind === 'blast') {
    for (const sx of [-1, 1]) {
      k.box(0.56, 0.72, 0.52, D, { x: sx * 0.72, y: 0.44, z: 0.06, t: [0.86, 0.9], k: 0.12 });
      k.box(0.44, 0.22, 0.44, S, { x: sx * 0.72, y: 0.76, z: 0.06, k: 0.06 });
      k.cyl(0.18, 0.18, 0.56, M, { x: sx * 0.72, y: 0.46, z: 0.24, rx: H, n: 12 });
    }
  }
  if (kind === 'iwsp' || kind === 'eclipse') {
    for (const sx of [-1, 1]) {
      k.box(0.42, 0.74, 0.42, S, { x: sx * 0.7, y: 0.34, z: 0.1, t: [0.84, 0.88], k: 0.09 });
      k.box(0.3, 0.3, 0.16, sx > 0 ? W : A, { x: sx * 0.7, y: 0.58, z: 0.28, k: 0.05 });
      if (k.fine) bolts(k, [[sx * 0.7, 0.18, 0.34], [sx * 0.7, 0.5, 0.34]], 0.04, Y);
    }
  }
  if (kind === 'sword' || kind === 'blast' || kind === 'iwsp' || kind === 'force') {
    k.box(0.76, 0.5, 0.2, S, { y: -0.34, z: -0.12, t: [0.84, 0.9], k: 0.08 });
    k.box(0.4, 0.26, 0.14, A, { y: -0.34, z: -0.24, k: 0.04 });
  }
  if (kind === 'blitz' || kind === 'duel' || kind === 'astrayNoir' || kind === 'testament') {
    k.box(0.7, 0.46, 0.2, D, { y: 0.45, z: -0.34, t: [0.8, 0.88], k: 0.08 });
    k.box(0.4, 0.14, 0.1, A, { y: 0.46, z: -0.46, k: 0.03 });
  }
}

function providenceRing(k, p) {
  const C = p.colors, { main: W, sec: S, acc: A, acc2: Y, dark: D, eye: E, metal: M, glow: G } = C;
  k.with({ y: 1.6, z: -0.28 }, () => {
    // 圆环与加固支撑
    k.ring(2.16, 0.13, Y, { rx: H, n: 36, m: 6 });
    k.ring(2.0, 0.07, S, { rx: H, n: 32, m: 4, z: 0.05 });
    k.ring(2.3, 0.035, M, { rx: H, n: 34, m: 4, z: -0.05 });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * 6.283185 + 0.3927;
      const px = Math.sin(a) * 2.16, py = Math.cos(a) * 2.16;
      // 连接支架
      k.strut([Math.sin(a) * 1.72, Math.cos(a) * 1.72, 0.0], [px, py, 0.0], 0.085, M, { n: 6 });
      k.with({ x: Math.sin(a) * 1.86, y: Math.cos(a) * 1.86, z: 0.02 }, () => {
        k.cyl(0.15, 0.15, 0.28, D, { rx: H, n: 10 });
        k.cyl(0.08, 0.08, 0.34, Y, { rx: H, n: 8 });
      });
      // 龙骑兵吊舱：本体沿径向展开
      k.with({ x: px, y: py, z: 0, rz: -a, ry: 0.18 }, () => {
        k.box(0.56, 0.92, 0.42, D, { y: 0.3, t: [0.82, 0.86], k: 0.12 });
        k.box(0.48, 0.76, 0.34, i % 2 ? W : S, { y: 0.36, z: 0.1, t: [0.78, 0.84], k: 0.11 });
        panel(k, [[-0.2, 0.16], [0.2, 0.14], [0.24, -0.08], [0.12, -0.34], [-0.12, -0.34], [-0.24, -0.08]], 0.13, i % 2 ? S : W, { y: 0.4, z: 0.32 }, 0.04);
        k.box(0.18, 0.3, 0.08, G, { y: 0.72, z: 0.26, glow: 0.55 });
        // 光束炮口/姿态喷口
        k.cyl(0.12, 0.15, 0.24, Y, { y: 0.87, z: 0.08, n: 12 });
        k.cyl(0.07, 0.08, 0.1, G, { y: 1.0, z: 0.08, n: 10, glow: 0.85 });
        thruster(k, 0, -0.2, -0.06, 0.15, 0.34, { col: M, inner: D, glowCol: G });
        if (k.fine) {
          seam(k, [[-0.19, 0.5, 0.285], [0.18, 0.48, 0.285], [0.21, 0.16, 0.285]], D, 0.018);
          bolts(k, [[-0.18, 0.54, 0.29], [0.18, 0.52, 0.29], [-0.18, 0.16, 0.29], [0.18, 0.15, 0.29]], 0.035, Y);
          vent(k, { y: 0.08, z: 0.27, w: 0.28, h: 0.16, d: 0.055, n: 2, frame: M, slat: D, back: D });
        }
      });
    }
    // 中央连接盘
    k.cyl(0.48, 0.52, 0.22, M, { z: 0.1, rx: H, n: 14 });
    k.cyl(0.36, 0.4, 0.14, D, { z: 0.23, rx: H, n: 12 });
    k.cyl(0.16, 0.16, 0.1, G, { z: 0.32, rx: H, n: 10, glow: 0.7 });
    if (k.fine) {
      seam(k, [[-0.25, 1.18, 0.1], [0.25, 1.18, 0.1]], D, 0.02);
      bolts(k, [[-0.3, 0.0, 0.24], [0.3, 0.0, 0.24], [0, 0.32, 0.24], [0, -0.32, 0.24]], 0.05, Y, 'z');
    }
  });
}

function packBaseMono(k, p) {
  const C = p.colors, { main: W, sec: S, acc: A, acc2: Y, dark: D, metal: M, sub: J, glow: G } = C;
  // 扎古背部中央推进背包
  k.box(0.86, 0.98, 0.44, W, { y: 0.28, z: 0.02, t: [0.72, 0.8], k: 0.18 });
  k.box(0.66, 0.32, 0.3, S, { y: 0.84, z: 0.04, t: [0.78, 0.84], k: 0.08 });
  k.box(0.44, 0.24, 0.14, A, { y: 0.76, z: 0.26, k: 0.05 });
  k.box(0.62, 0.24, 0.12, D, { y: 0.3, z: -0.26, k: 0.05 });
  thruster(k, 0, 0.14, -0.3, 0.26, 0.46, { col: M, inner: D, glowCol: G });
  if (k.fine) {
    k.box(0.5, 0.08, 0.08, M, { y: 0.58, z: -0.25 });
    bolts(k, [[-0.28, 0.58, 0.2], [0.28, 0.58, 0.2], [-0.26, 0.08, 0.2], [0.26, 0.08, 0.2]], 0.042, Y);
  }
}

function monoWings(k, p) {
  const C = p.colors, mono = p.gear.pack;
  const ginn = mono === 'ginn' || mono === 'glaive';
  for (const [s, n] of [[1, 'L'], [-1, 'R']]) {
    k.on('pack');
    k.node('binder' + n, 'pack', s * 0.46, 0.26, -0.14);
    k.rot(-0.18, s * 0.3, 0);
    monoBinderBody(k, p, s, false, ginn);
    k.node('binder' + n + '2', 'binder' + n, s * 0.4, 0.5, 0);
    k.rot(0.12, s * 0.3, 0);
    monoBinderBody(k, p, s, true, ginn);
  }
  k.hinge('binderL', 'z', -0.34, 0.2); k.hinge('binderR', 'z', 0.34, -0.2);
  k.hinge('binderL2', 'z', -0.2, 0.12); k.hinge('binderR2', 'z', 0.2, -0.12);
}

function monoBinderBody(k, p, s, second, ginn) {
  const C = p.colors, { main: W, sec: S, acc: A, acc2: Y, dark: D, metal: M, sub: J, glow: G } = C;
  const trim = '#ded9ca';
  k.with({ sx: s }, () => {
    const outer = second
      ? [[0.02, 0.16], [0.5, 0.34], [1.55, 1.58], [1.38, 1.78], [0.92, 1.5], [0.34, 0.68], [-0.04, 0.24]]
      : (ginn
        ? [[0.08, 0.18], [0.6, 0.7], [1.18, 2.8], [1.0, 3.76], [0.5, 3.42], [0.14, 1.72], [-0.1, 0.36]]
        : [[0.08, 0.18], [0.68, 0.72], [1.42, 3.26], [1.2, 4.14], [0.56, 3.76], [0.14, 1.86], [-0.1, 0.36]]);
    const inner = second
      ? [[0.16, 0.28], [0.44, 0.36], [1.12, 1.2], [1.16, 1.38], [0.84, 1.16], [0.3, 0.56]]
      : [[0.26, 0.46], [0.64, 0.82], [1.12, 2.9], [0.98, 3.34], [0.64, 2.86], [0.3, 1.36]];
    panel(k, outer, 0.13, D, { z: -0.06 }, 0.04);
    panel(k, outer, 0.26, W, {}, 0.065);
    // 浅色折边与深色内板
    panel(k, outer.map(([x, y]) => [x * 0.82 + 0.06, y * 0.9 + 0.12]), 0.11, trim, { z: 0.16 }, 0.045);
    panel(k, inner, 0.1, S, { z: 0.22 }, 0.04);
    // 顶部/侧缘配色装甲
    const accent = second
      ? [[0.42, 0.5], [0.8, 0.74], [1.15, 1.2], [0.96, 1.25], [0.56, 0.8]]
      : [[0.46, 1.0], [0.76, 1.16], [1.08, 2.8], [0.94, 3.25], [0.72, 2.74], [0.5, 1.6]];
    panel(k, accent, 0.065, A, { z: 0.285 }, 0.03);
    // 飞弹荚：三组双联装
    if (!second) {
      const ys = ginn ? [1.0, 1.7, 2.4] : [1.15, 1.85, 2.55];
      for (let i = 0; i < 3; i++) {
        const yy = ys[i], xx = 0.4 + i * 0.06;
        k.with({ x: xx, y: yy, z: 0.3 }, () => {
          k.box(0.78, 0.42, 0.34, D, { rz: -0.28, t: [0.84, 0.9], k: 0.08 });
          k.box(0.66, 0.12, 0.28, S, { y: 0.2, z: 0.06, rz: -0.28, k: 0.04 });
          for (const dx of [-0.18, 0.18]) {
            k.cyl(0.14, 0.14, 0.16, D, { x: dx, z: 0.19, rx: H, n: 10 });
            k.cyl(0.105, 0.105, 0.12, A, { x: dx, z: 0.24, rx: H, n: 10 });
            k.cyl(0.075, 0.075, 0.08, D, { x: dx, z: 0.295, rx: H, n: 8 });
          }
          if (k.fine) bolts(k, [[-0.3, -0.12, 0.18], [0.3, -0.12, 0.18]], 0.035, trim);
        });
      }
    } else {
      // 副翼上的小型喷口与装饰
      k.box(0.42, 0.26, 0.22, D, { x: 0.34, y: 0.42, z: 0.12, k: 0.06 });
      k.cyl(0.1, 0.1, 0.18, G, { x: 0.34, y: 0.55, z: 0.14, n: 10, glow: 0.75 });
      k.cyl(0.18, 0.22, 0.34, M, { x: 0.22, y: 0.26, z: 0.04, rx: H, n: 10 });
    }
    // 背面同色外层
    panel(k, outer, 0.08, W, { z: -0.145 }, 0.04);
    panel(k, inner, 0.055, A, { z: -0.195 }, 0.03);
    // 根部挂架、喷口与刻线
    k.box(0.34, 0.52, 0.38, D, { x: 0.12, y: 0.2, z: -0.02, k: 0.08 });
    k.cyl(0.22, 0.22, 0.42, M, { x: 0.16, y: 0.2, rz: H, n: 12 });
    k.cyl(0.11, 0.11, 0.46, Y, { x: 0.16, y: 0.2, rz: H, n: 8 });
    thruster(k, 0.24, 0.2, 0.04, 0.2, 0.42, { col: M, inner: D, glowCol: G });
    if (k.fine) {
      seam(k, [[0.24, 0.62, 0.145], [0.76, 1.46, 0.145], [1.1, 2.74, 0.145]], D, 0.021);
      seam(k, [[0.42, 0.68, 0.145], [0.94, 1.64, 0.145], [1.24, 3.1, 0.145]], D, 0.021);
      bolts(k, [[0.32, 0.56, 0.15], [0.64, 1.06, 0.15], [0.98, 2.24, 0.155], [1.16, 3.12, 0.15]], 0.042, Y);
      for (let i = 0; i < 3; i++) slot(k, 0.055, 0.5, 0.045, D, 0.98 - i * 0.04, 2.05 + i * 0.42, 0.15, { rz: -0.25 });
    }
  });
}

function monoPackExtra(k, p) {
  const C = p.colors, { main: W, sec: S, acc: A, acc2: Y, dark: D, metal: M, glow: G } = C, kind = p.gear.pack;
  k.on('pack');
  if (kind === 'gunner') {
    // 炮击扎古：背包右侧炮架 + 长管重炮
    k.with({ x: -0.32, y: 0.84, z: -0.18, rx: -0.06, ry: -0.04 }, () => cannonBody(k, p, 4.3, 1.12, { heavy: true }));
  }
  if (kind === 'slash') {
    // 斩击扎古：背后交叉双斩舰刀
    for (const sx of [-1, 1]) {
      k.with({ x: sx * 0.34, y: 0.42, z: -0.32, rx: -1.24, rz: sx * 0.24, ry: sx * 0.12, sx }, () => {
        panel(k, [[-0.18, 0], [0.2, 0], [0.36, 2.6], [0.22, 4.5], [0.02, 4.86], [-0.2, 4.42], [-0.32, 2.4]], 0.15, D, { z: -0.04 }, 0.04);
        panel(k, [[-0.16, 0.1], [0.16, 0.1], [0.28, 2.58], [0.17, 4.38], [0.02, 4.7], [-0.13, 4.34], [-0.24, 2.36]], 0.13, M, { z: 0.02 }, 0.04);
        panel(k, [[0.02, 0.3], [0.12, 0.3], [0.2, 2.44], [0.12, 4.26], [0.02, 4.5], [-0.06, 4.2], [-0.03, 2.3]], 0.06, W, { z: 0.105 }, 0.025);
        k.box(0.38, 0.18, 0.18, S, { y: 0.02, z: 0.03, k: 0.045 });
        k.cyl(0.12, 0.13, 0.72, D, { y: -0.42, rx: H, n: 10 });
        if (k.fine) {
          k.box(0.055, 0.5, 0.05, G, { x: 0.155, y: 2.7, z: 0.1, glow: 0.55 });
          bolts(k, [[0.0, 0.88, 0.1], [0.0, 3.9, 0.1]], 0.038, Y);
        }
      });
    }
  }
  if (kind === 'ginn' || kind === 'glaive') {
    for (const sx of [-1, 1]) {
      k.box(0.28, 0.8, 0.26, S, { x: sx * 0.42, y: 0.5, z: -0.32, t: [0.74, 0.8], k: 0.08 });
      k.box(0.18, 0.48, 0.14, W, { x: sx * 0.42, y: 0.54, z: -0.46, t: [0.78, 0.84], k: 0.05 });
      if (sx > 0) k.box(0.24, 0.1, 0.2, A, { x: sx * 0.42, y: 0.92, z: -0.4, k: 0.03 });
    }
  }
}

// 通用肩炮/长管重炮：从挂载点为原点向 +Z 伸出
export function cannonBody(k, p, len, scale = 1, o = {}) {
  const C = p.colors, { main: W, sec: S, acc: A, acc2: Y, dark: D, eye: E, metal: M, sub: J, glow: G } = C;
  const s = scale;
  // 挂载座、俯仰轴
  k.box(0.42 * s, 0.42 * s, 0.56 * s, D, { z: 0.04, t: [0.86, 0.9], k: 0.09 });
  k.cyl(0.24 * s, 0.24 * s, 0.66 * s, M, { z: 0.06, rz: H, n: 12 });
  k.cyl(0.12 * s, 0.12 * s, 0.74 * s, Y, { z: 0.06, rz: H, n: 8 });
  // 机匣、散热盒、供弹鼓/能量包
  k.box(0.64 * s, 0.58 * s, 1.55 * s, o.heavy ? S : D, { z: 0.94 * s, y: 0.14 * s, t: [0.86, 0.9], k: 0.12 });
  k.box(0.76 * s, 0.2 * s, 1.22 * s, W, { z: 0.88 * s, y: 0.5 * s, t: [0.82, 0.88], k: 0.06 });
  k.box(0.3 * s, 0.34 * s, 0.72 * s, S, { z: 1.0 * s, y: 0.64 * s, t: [0.8, 0.88], k: 0.07 });
  k.box(0.22 * s, 0.15 * s, 0.56 * s, A, { z: 0.92 * s, y: 0.66 * s });
  k.cyl(0.26 * s, 0.26 * s, 0.72 * s, M, { x: 0.42 * s, y: 0.26 * s, z: 0.86 * s, rx: H, n: 12 });
  k.cyl(0.17 * s, 0.17 * s, 0.8 * s, D, { x: 0.42 * s, y: 0.26 * s, z: 0.9 * s, rx: H, n: 10 });
  // 冷却套、导轨与长炮管
  k.cyl(0.23 * s, 0.25 * s, 0.66 * s, M, { z: 1.86 * s, y: 0.14 * s, rx: H, n: 12 });
  for (let i = 0; i < 4; i++) k.ring(0.27 * s, 0.055 * s, i % 2 ? Y : D, { z: (1.66 + i * 0.15) * s, y: 0.14 * s, rx: H, n: 14, m: 4 });
  k.cyl(0.14 * s, 0.16 * s, len * s, M, { z: (2.36 + len / 2) * s, y: 0.14 * s, rx: H, n: 12 });
  k.cyl(0.105 * s, 0.115 * s, len * 0.86 * s, D, { z: (2.32 + len / 2) * s, y: 0.14 * s, rx: H, n: 10 });
  // 炮口制退器
  k.cyl(0.21 * s, 0.24 * s, 0.42 * s, D, { z: (2.44 + len) * s, y: 0.14 * s, rx: H, n: 12 });
  k.cyl(0.27 * s, 0.27 * s, 0.15 * s, M, { z: (2.62 + len) * s, y: 0.14 * s, rx: H, n: 14 });
  k.cyl(0.1 * s, 0.1 * s, 0.09 * s, G, { z: (2.71 + len) * s, y: 0.14 * s, rx: H, n: 10, glow: 0.8 });
  for (const ds of [-1, 1]) k.box(0.08 * s, 0.2 * s, 0.38 * s, D, { x: ds * 0.21 * s, y: 0.14 * s, z: (2.5 + len) * s, k: 0.02 });
  // 瞄准镜、线管、警示标
  k.with({ x: -0.34 * s, y: 0.46 * s, z: 0.72 * s, rx: -0.16 }, () => {
    k.box(0.2 * s, 0.2 * s, 0.74 * s, D, { t: [0.84, 0.88], k: 0.05 });
    k.cyl(0.1 * s, 0.1 * s, 0.16 * s, D, { z: 0.42 * s, rx: H, n: 10 });
    k.cyl(0.075 * s, 0.075 * s, 0.06 * s, G, { z: 0.5 * s, rx: H, n: 9, glow: 0.7 });
  });
  if (o.heavy) {
    k.box(0.46 * s, 0.34 * s, 0.8 * s, S, { x: -0.4 * s, y: -0.26 * s, z: 0.8 * s, t: [0.84, 0.88], k: 0.07 });
    k.cyl(0.14 * s, 0.14 * s, 1.0 * s, M, { x: -0.4 * s, y: -0.26 * s, z: 0.9 * s, rx: H, n: 10 });
  }
  if (k.fine) {
    seam(k, [[-0.27 * s, 0.44 * s, 1.3 * s], [0.27 * s, 0.44 * s, 1.3 * s]], D, 0.018);
    bolts(k, [[-0.26 * s, 0.36 * s, 1.6 * s], [0.26 * s, 0.36 * s, 1.6 * s], [-0.24 * s, -0.08 * s, 1.42 * s], [0.24 * s, -0.08 * s, 1.42 * s]], 0.036, Y);
    for (let i = 0; i < 3; i++) k.box(0.36 * s, 0.035 * s, 0.06 * s, D, { z: (0.62 + i * 0.1) * s, y: 0.32 * s, x: -0.4 * s });
  }
}

export function buildExtras(k, p) {
  const C = p.colors, { main: W, sec: S, acc: A, acc2: Y, dark: D, metal: M, sub: J, glow: G } = C;
  const extra = p.gear.extra || [];
  if (extra.includes('railguns')) {
    k.on('hips');
    for (const sx of [-1, 1]) {
      k.with({ x: sx * 1.5, y: 0.22, z: -0.14, ry: sx * 0.04 }, () => {
        k.box(0.56, 0.52, 1.95, S, { t: [0.84, 0.9], k: 0.14 });
        k.box(0.66, 0.24, 1.5, W, { y: 0.34, z: 0.04, t: [0.82, 0.88], k: 0.08 });
        k.box(0.46, 0.3, 0.44, D, { y: 0.02, z: -1.06, k: 0.09 });
        for (const dx of [-0.17, 0.17]) {
          k.box(0.12, 0.15, 1.76, M, { x: dx, y: 0.02, z: 0.98, k: 0.03 });
          k.box(0.075, 0.07, 1.72, D, { x: dx, y: 0.02, z: 1.0 });
        }
        k.box(0.46, 0.12, 0.1, G, { y: 0.02, z: 1.86, glow: 0.7 });
        k.cyl(0.16, 0.18, 0.28, M, { y: 0.04, z: 0.18, rz: H, n: 10 });
        if (k.fine) {
          bolts(k, [[-0.2, 0.34, 0.72], [0.2, 0.34, 0.72], [-0.2, 0.34, -0.7], [0.2, 0.34, -0.7]], 0.035, Y);
          vent(k, { x: 0, y: 0.47, z: 0.24, w: 0.32, h: 0.16, d: 0.06, n: 2, frame: M, slat: D, back: D });
        }
      });
    }
  }
  if (extra.includes('cannon') || extra.includes('twincannon')) {
    const pack = p.gear.pack;
    const twin = extra.includes('twincannon') || pack === 'buster' || pack === 'blast' || pack === 'iwsp';
    const heavy = pack === 'buster' || pack === 'blast' || pack === 'gunner';
    const mount = (name, x, yaw) => {
      k.on('chest');
      k.node(name, 'chest', x, 2.34, -0.42);
      k.rot(-0.2, yaw, 0);
      cannonBody(k, p, heavy ? 3.2 : 2.6, heavy ? 1.12 : 1, { heavy });
    };
    mount('cannon', -2.02, -0.05);
    if (twin) mount('cannonL', 2.02, 0.05);
    k.on('root');
  }
}

function stowedTwins(k, p) {
  const C = p.colors, { main: W, sec: S, acc: A, acc2: Y, dark: D, metal: M, glow: G } = C;
  k.on('pack');
  for (const sx of [-1, 1]) {
    k.with({ x: sx * 0.5, y: 0.42, z: -0.36, rz: sx * 0.28, ry: sx * 0.26, sx }, () => {
      panel(k, [[-0.2, 0], [0.22, 0], [0.4, 2.9], [0.24, 4.9], [0.02, 5.3], [-0.24, 4.84], [-0.36, 2.7]], 0.16, D, { z: -0.05 }, 0.045);
      panel(k, [[-0.16, 0.12], [0.17, 0.12], [0.3, 2.86], [0.18, 4.76], [0.02, 5.1], [-0.16, 4.7], [-0.26, 2.66]], 0.14, M, { z: 0.02 }, 0.045);
      panel(k, [[0.0, 0.4], [0.12, 0.4], [0.22, 2.72], [0.12, 4.64], [0.02, 4.9], [-0.08, 4.56], [-0.05, 2.52]], 0.06, W, { z: 0.11 }, 0.03);
      panel(k, [[0.07, 0.8], [0.12, 0.8], [0.17, 2.7], [0.11, 4.4], [0.07, 4.5], [0.055, 4.2]], 0.035, C.glow, { z: 0.15, glow: 0.45 }, 0.015);
      k.box(0.42, 0.2, 0.2, S, { y: 0.02, z: 0.03, k: 0.05 });
      k.cyl(0.12, 0.13, 0.8, D, { y: -0.46, z: 0.02, rx: H, n: 10 });
      k.cyl(0.14, 0.14, 0.16, Y, { y: 0.14, z: 0.02, rx: H, n: 10 });
      if (k.fine) {
        seam(k, [[-0.12, 1.0, 0.095], [-0.08, 3.0, 0.095], [0.0, 4.6, 0.095]], D, 0.019);
        seam(k, [[0.14, 0.8, 0.095], [0.18, 2.8, 0.095], [0.1, 4.46, 0.095]], D, 0.019);
        bolts(k, [[-0.14, 0.6, 0.1], [0.14, 0.62, 0.1], [0.1, 3.6, 0.105], [0.02, 4.54, 0.09]], 0.04, Y);
      }
    });
  }
  k.on('chest');
}

function radarPack(k, p) {
  const C = p.colors, { main: W, sec: S, acc: A, acc2: Y, dark: D, metal: M, glow: G } = C;
  k.on('pack');
  k.with({ x: 0.5, y: 1.02, z: -0.32, rx: -0.58, ry: 0.62, s: 1.18 }, () => {
    k.cyl(0.09, 0.11, 0.5, M, { y: 0.1, n: 10 });
    k.lathe([[0, 0.22], [0.2, 0.25], [0.46, 0.36], [0.66, 0.58], [0.76, 0.76], [0.7, 0.76], [0.48, 0.46], [0.22, 0.32], [0, 0.3]], S, { n: 16 });
    k.lathe([[0, 0.3], [0.24, 0.35], [0.5, 0.5], [0.68, 0.72], [0.68, 0.76], [0.48, 0.5], [0.22, 0.37], [0, 0.34]], W, { n: 16 });
    k.cyl(0.08, 0.08, 0.2, D, { y: 0.38, n: 9 });
    k.cyl(0.035, 0.035, 0.3, G, { y: 0.84, n: 8, glow: 0.55 });
    if (k.fine) bolts(k, [[-0.2, 0.32, 0.42], [0.2, 0.32, 0.42]], 0.03, Y);
  });
  k.on('chest');
}

function tacticalPack(k, p) {
  const C = p.colors, { main: W, sec: S, acc: A, acc2: Y, dark: D, metal: M, glow: G } = C;
  k.on('pack');
  // 战术武装：背包中心的大型折叠刃/V 形推进器
  k.box(1.0, 1.15, 0.34, S, { y: 0.52, z: -0.36, t: [0.8, 0.86], k: 0.12 });
  k.box(0.66, 0.9, 0.18, W, { y: 0.55, z: -0.52, t: [0.76, 0.82], k: 0.08 });
  k.box(0.32, 0.56, 0.12, A, { y: 0.55, z: -0.63, k: 0.045 });
  for (const sx of [-1, 1]) {
    k.box(0.16, 0.7, 0.24, D, { x: sx * 0.55, y: 0.52, z: -0.3, t: [0.8, 0.86], k: 0.05 });
    thruster(k, sx * 0.4, -0.08, -0.28, 0.22, 0.52, { col: M, inner: D, glowCol: G });
    k.with({ x: sx * 0.76, y: 0.72, z: -0.28, rz: sx * 0.42 }, () => {
      panel(k, [[-0.14, -0.55], [0.18, -0.55], [0.28, 0.3], [0.1, 1.1], [-0.12, 0.92], [-0.26, 0.2]], 0.13, D, { z: -0.04 }, 0.04);
      panel(k, [[-0.12, -0.5], [0.15, -0.5], [0.22, 0.3], [0.07, 1.0], [-0.09, 0.84], [-0.2, 0.18]], 0.11, S, { z: 0.03 }, 0.04);
      if (k.fine) bolts(k, [[0.02, -0.32, 0.095], [0.06, 0.36, 0.095], [0.02, 0.76, 0.095]], 0.036, Y);
    });
  }
  k.on('chest');
}

function dragonHead(k, p, sc, y0, z0, x0 = 0, ry = 0) {
  const C = p.colors, { main: W, sec: S, acc: A, acc2: Y, dark: D, metal: M, eye: E, glow: G } = C;
  k.on('pack');
  k.with({ x: x0, y: y0, z: z0, ry, s: sc }, () => {
    // 红龙：背包上方的龙首与龙颈，压在双翼之间
    k.box(0.8, 0.85, 0.7, D, { y: 0.1, z: 0.1, t: [0.72, 0.8], k: 0.18 });
    k.box(0.62, 0.66, 0.6, A, { y: 0.22, z: 0.3, t: [0.76, 0.82], k: 0.16 });
    k.box(0.4, 0.36, 0.7, A, { y: 0.18, z: 0.72, t: [0.72, 0.76], k: 0.12 });
    k.box(0.42, 0.2, 0.64, D, { y: 0.0, z: 0.8, t: [0.72, 0.8], k: 0.08 });
    k.box(0.28, 0.1, 0.46, S, { y: 0.36, z: 0.58, t: [0.76, 0.82], k: 0.05 });
    for (const sx of [-1, 1]) {
      k.box(0.08, 0.1, 0.14, G, { x: sx * 0.24, y: 0.34, z: 0.86, glow: 0.85 });
      k.box(0.07, 0.07, 0.1, D, { x: sx * 0.25, y: 0.35, z: 0.92 });
      // 龙角
      k.with({ x: sx * 0.25, y: 0.48, z: 0.36, rz: sx * 0.38, rx: 0.42 }, () => {
        k.cyl(0.08, 0.06, 0.9, Y, { y: 0.45, n: 10 });
        k.cyl(0.03, 0.08, 0.36, D, { y: 0.42, rz: sx * 0.4, n: 8 });
      });
      // 龙须/导轨
      k.cyl(0.035, 0.05, 0.7, Y, { x: sx * 0.3, y: 0.14, z: 1.02, rx: 1.05, rz: sx * 0.22, n: 8 });
      k.box(0.04, 0.28, 0.36, Y, { x: sx * 0.3, y: 0.26, z: 0.5, rz: sx * 0.14 });
    }
    k.box(0.3, 0.16, 0.12, M, { y: 0.7, z: 0.1, t: [0.7, 0.8], k: 0.04 });
    if (k.fine) {
      seam(k, [[-0.26, 0.52, 0.4], [0.25, 0.5, 0.4], [0.2, 0.1, 0.56]], D, 0.02);
      bolts(k, [[-0.2, 0.42, 0.62], [0.2, 0.4, 0.62], [-0.16, 0.12, 0.66], [0.16, 0.12, 0.66]], 0.04, Y);
    }
  });
  k.on('chest');
}

// 导出给武器/追加件复用
export { WING_TABLE };
