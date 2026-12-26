// SEED / SEED Destiny 通用机体骨架与分件生成器。所有机体沿用同一套关节节点，动作层复用 motions.js。
import { panel, grille, hose, H, sides } from './fittings.js';
import { SEED_PROFILES } from '../../../shared/seed.js';

const PROFILE = Object.fromEntries(SEED_PROFILES.map((p) => [p.id, p]));
const TRIM = '#e8e3d4';
const mirror = (pts, s) => pts.map(([x, y]) => [x * s, y]);
const monoOf = (p) => p.gear.head === 'monoeye';
const ginnOf = (p) => p.gear.pack === 'ginn' || p.gear.pack === 'glaive';

// —— 腿部 ——
function gLeg(k, p, s) {
  const C = p.colors, n = s > 0 ? 'L' : 'R', W = C.main, S = C.sec, A = C.acc, Y = C.acc2, D = C.dark, G = C.metal, J = C.sub;
  k.node('leg' + n, 'hips', s * 1.04, -0.28, 0);
  k.ball(0.46, J).cyl(0.38, 0.38, 0.72, G, { rz: H, n: 10 }).strut([0, -0.35, 0], [0, -2.05, 0], 0.29, J, { r2: 0.24, n: 8 });
  k.box(1.04, 1.62, 1.12, W, { y: -1.06, z: 0.05, t: [0.82, 0.86], k: 0.16 });
  panel(k, [[-0.3, 0.7], [0.3, 0.7], [0.34, -0.2], [0.12, -0.6], [-0.22, -0.55]], 0.2, S, { x: s * 0.5, y: -0.92, z: 0.02, ry: s * H, flip: s < 0 });
  k.box(0.5, 0.55, 0.82, D, { y: -1.72, z: 0.18, t: [0.9, 0.9] });
  if (k.fine) k.box(0.9, 0.16, 0.7, W, { y: -0.45, z: -0.12 });

  k.node('shin' + n, 'leg' + n, 0, -2.24, 0.04);
  k.cyl(0.43, 0.43, 0.92, J, { rz: H, n: 10 }).ball(0.5, J, { x: s * 0.36, z: 0.05 });
  k.strut([0, -0.2, 0], [0, -1.95, 0.02], 0.25, J, { r2: 0.2, n: 8 });
  k.box(1.18, 1.12, 1.2, W, { y: -0.7, z: 0.02, t: [1.06, 1.06], k: 0.17 });
  k.box(0.98, 1.18, 1.06, W, { y: -1.62, z: 0.05, t: [0.86, 0.86], k: 0.15 });
  panel(k, [[-0.5, 0.56], [0.5, 0.56], [0.44, 0.12], [0.2, -0.24], [-0.3, -0.24], [-0.48, 0.14]], 0.22, C.acc, { y: -0.26, z: 0.56 });
  panel(k, [[-0.24, 0.26], [0.24, 0.26], [0.18, -0.08], [0, -0.22], [-0.18, -0.08]], 0.14, S, { y: -0.15, z: 0.69 });
  k.box(0.8, 0.32, 0.34, S, { y: -1.66, z: 0.62, t: [0.85, 0.8] });
  k.box(0.66, 0.2, 0.22, G, { y: -1.12, z: 0.78 });
  panel(k, [[-0.34, 0.6], [0.34, 0.6], [0.42, -0.72], [0, -0.96], [-0.38, -0.78]], 0.26, S, { x: s * 0.59, y: -0.9, z: 0.0, ry: s * H, flip: s < 0 }, 0.07);
  k.box(1.06, 0.14, 0.32, D, { y: -2.12, z: -0.34 });
  if (k.fine) {
    k.cyl(0.24, 0.24, 0.1, G, { x: s * 0.5, y: -0.48, z: 0.12, rz: H, n: 10 });
    for (let i = 0; i < 3; i++) k.box(0.08, 0.34, 0.5, Y, { x: s * 0.58, y: -1.18 - i * 0.19, z: -0.16 });
    hose(k, [[s * 0.2, -1.98, -0.5], [s * 0.36, -1.82, -0.55], [s * 0.42, -1.5, -0.42]], 0.07);
  }
  k.node('foot' + n, 'shin' + n, 0, -2.22, 0.08);
  k.ball(0.36, J).box(0.96, 0.36, 1.5, D, { y: -0.28, z: 0.34, t: [0.86, 0.88], k: 0.16 });
  k.box(0.9, 0.34, 0.7, W, { y: -0.05, z: 0.24, t: [0.78, 0.82] });
  k.box(0.72, 0.28, 0.38, S, { y: -0.08, z: -0.34, t: [0.84, 0.9] });
  k.box(1.04, 0.16, 0.92, A, { y: -0.48, z: 0.18 });
  k.box(0.84, 0.14, 0.34, A, { y: -0.4, z: -0.48 });
  k.node('toe' + n, 'foot' + n, 0, -0.3, 0.85).box(1.02, 0.34, 0.72, W, { y: 0, z: 0.3, t: [0.74, 0.7], k: 0.14 }).box(0.98, 0.16, 0.66, A, { y: -0.23, z: 0.28, t: [0.82, 0.8] });
  if (k.fine) k.box(0.55, 0.09, 0.08, G, { y: 0.1, z: 0.58 });
}

function mLeg(k, p, s) {
  const C = p.colors, n = s > 0 ? 'L' : 'R', W = C.main, S = C.sec, A = C.acc, G = C.metal, D = C.dark, J = C.sub, T = TRIM;
  k.node('leg' + n, 'hips', s * 1.04, -0.22, 0);
  k.ball(0.5, J).cyl(0.36, 0.36, 0.86, G, { rz: H, n: 9 });
  k.strut([0, -0.35, 0], [0, -2.02, 0], 0.31, J, { r2: 0.26, n: 8 });
  k.box(1.1, 1.5, 1.16, W, { y: -1.02, z: 0.03, t: [0.9, 0.92], k: 0.19 });
  panel(k, [[-0.36, 0.56], [0.38, 0.56], [0.46, 0.06], [0.22, -0.5], [-0.24, -0.46], [-0.44, 0.06]], 0.2, S, { y: -0.92, z: 0.63 }, 0.06);
  k.box(0.64, 0.16, 0.72, D, { y: -0.34, z: -0.06 });
  k.node('shin' + n, 'leg' + n, 0, -2.2, 0.04);
  k.ball(0.44, J).cyl(0.4, 0.4, 1.0, J, { rz: H, n: 9 }).strut([0, -0.2, 0], [0, -1.96, 0], 0.26, J, { r2: 0.22, n: 8 });
  k.box(1.2, 1.0, 1.2, W, { y: -0.64, z: 0.02, t: [0.98, 1.0], k: 0.18 });
  k.box(1.18, 0.72, 1.16, W, { y: -1.38, z: 0.03, t: [1.08, 1.1], k: 0.18 });
  k.box(1.26, 0.9, 1.18, W, { y: -1.56, z: 0.03, t: [1.12, 1.12], k: 0.18 });
  k.box(1.32, 0.2, 1.26, T, { y: -2.02, z: 0.03, t: [0.92, 0.94], k: 0.08 });
  panel(k, [[-0.42, 0.54], [0.42, 0.54], [0.48, 0.16], [0.24, -0.3], [-0.28, -0.3], [-0.46, 0.14]], 0.24, S, { y: -0.28, z: 0.58 }, 0.07);
  k.box(0.52, 0.28, 0.2, A, { y: -0.82, z: 0.66 });
  panel(k, [[-0.36, 0.56], [0.36, 0.56], [0.44, -0.74], [0.16, -0.98], [-0.3, -0.86], [-0.42, -0.2]], 0.24, D, { x: s * 0.64, y: -1.18, z: 0.0, ry: s * H, flip: s < 0 }, 0.07);
  k.box(1.06, 0.16, 0.42, D, { y: -2.08, z: -0.32 });
  if (k.fine) {
    for (let i = 0; i < 3; i++) k.box(0.07, 0.3, 0.34, D, { x: s * 0.66, y: -1.08 - i * 0.2, z: -0.2 });
    k.cyl(0.13, 0.13, 0.12, G, { x: s * 0.58, y: -0.38, z: 0.18, rz: H, n: 8 });
    k.box(0.62, 0.09, 0.08, T, { y: -1.2, z: 0.74 });
  }
  k.node('foot' + n, 'shin' + n, 0, -2.24, 0.08);
  k.ball(0.38, J).box(1.0, 0.42, 1.5, D, { y: -0.34, z: 0.34, t: [0.88, 0.9], k: 0.16 });
  k.box(1.06, 0.42, 1.05, W, { y: -0.06, z: 0.1, t: [0.82, 0.86], k: 0.17 });
  k.box(0.82, 0.26, 0.34, T, { y: -0.13, z: -0.36, t: [0.86, 0.9] });
  k.box(0.68, 0.22, 0.22, D, { y: 0.14, z: -0.28 });
  k.node('toe' + n, 'foot' + n, 0, -0.34, 0.84).box(0.98, 0.38, 0.82, W, { y: 0.02, z: 0.3, t: [0.76, 0.72], k: 0.15 }).box(0.92, 0.16, 0.74, D, { y: -0.24, z: 0.28, t: [0.82, 0.8] }).box(0.4, 0.12, 0.16, A, { y: 0.18, z: 0.52 });
  if (k.fine) k.box(0.5, 0.08, 0.08, G, { y: 0.12, z: 0.64 });
}

// —— 手臂 ——
function gArm(k, p, s) {
  const C = p.colors, n = s > 0 ? 'L' : 'R', W = C.main, S = C.sec, A = C.acc, Y = C.acc2, D = C.dark, G = C.metal, J = C.sub;
  const st = p.gear.shoulder;
  k.node('shoulder' + n, 'chest', s * 2.2, 1.72, 0.05).ball(0.48, J);
  if (st === 'large' || st === 'aegis') {
    k.box(1.4, 1.34, 1.7, W, { x: s * 0.28, y: 0.2, z: 0.02, t: [0.72, 0.78], rz: s * -0.14, k: 0.22 });
    panel(k, [[-0.58, 0.34], [0.58, 0.34], [0.48, -0.46], [0, -0.62], [-0.5, -0.44]], 0.22, S, { x: s * 0.33, y: 0.48, z: 0.45, rz: s * -0.14 });
    panel(k, [[-0.46, 0.36], [0.46, 0.36], [0.38, -0.32], [0, -0.46], [-0.38, -0.32]], 0.16, st === 'aegis' ? A : W, { x: s * 0.36, y: 0.3, z: 0.82, rz: s * -0.14 });
    k.box(0.48, 0.16, 1.22, st === 'aegis' ? Y : A, { x: s * 0.4, y: 0.65, z: 0.32, rz: s * -0.14 });
  } else if (st === 'assault') {
    k.box(1.55, 1.46, 1.9, W, { x: s * 0.28, y: 0.2, z: 0.02, t: [0.72, 0.78], rz: s * -0.15, k: 0.24 });
    k.box(1.5, 0.46, 1.72, G, { x: s * 0.28, y: 0.68, z: 0.02, t: [0.78, 0.82], rz: s * -0.15, k: 0.1 });
    panel(k, [[-0.55, 0.36], [0.55, 0.36], [0.46, -0.45], [0, -0.6], [-0.48, -0.42]], 0.22, S, { x: s * 0.34, y: 0.38, z: 0.58, rz: s * -0.15 });
  } else if (st === 'astray') {
    k.box(1.12, 1.04, 1.52, W, { x: s * 0.25, y: 0.16, z: 0.02, t: [0.74, 0.8], rz: s * -0.14, k: 0.2 });
    panel(k, [[-0.42, 0.3], [0.42, 0.3], [0.36, -0.38], [0, -0.52], [-0.36, -0.38]], 0.18, S, { x: s * 0.3, y: 0.36, z: 0.42, rz: s * -0.14 });
    panel(k, [[-0.3, 0.24], [0.3, 0.24], [0.24, -0.28], [0, -0.38], [-0.24, -0.28]], 0.14, A, { x: s * 0.34, y: 0.28, z: 0.78, rz: s * -0.14 });
  } else {
    k.box(1.22, 1.12, 1.46, W, { x: s * 0.26, y: 0.16, z: 0.02, t: [0.72, 0.78], rz: s * -0.14, k: 0.2 });
    panel(k, [[-0.52, 0.28], [0.52, 0.28], [0.42, -0.42], [0, -0.56], [-0.44, -0.4]], 0.2, S, { x: s * 0.3, y: 0.42, z: 0.4, rz: s * -0.14 });
    panel(k, [[-0.42, 0.34], [0.42, 0.34], [0.36, -0.3], [0, -0.44], [-0.36, -0.3]], 0.16, W, { x: s * 0.34, y: 0.28, z: 0.72, rz: s * -0.14 });
    if (k.fine) k.box(0.7, 0.12, 0.12, A, { x: s * 0.34, y: 0.58, z: 0.74, rz: s * -0.14 });
  }
  k.node('arm' + n, 'shoulder' + n, 0, -0.08, 0).ball(0.38, J).strut([0, -0.2, 0], [0, -1.62, 0], 0.27, J, { r2: 0.23, n: 8 });
  k.box(0.94, 1.28, 1.02, W, { y: -0.92, z: 0.03, t: [0.86, 0.88], k: 0.15 });
  k.box(0.8, 0.2, 0.9, S, { y: -1.48, z: 0.04 });
  if (k.fine) k.box(0.34, 0.6, 0.12, C.acc, { x: s * 0.48, y: -0.98, z: 0.06 });
  k.node('fore' + n, 'arm' + n, 0, -1.7, 0).ball(0.36, J).cyl(0.3, 0.3, 0.74, G, { rz: H, n: 10 }).strut([0, -0.1, 0], [0, -1.5, 0], 0.23, J, { r2: 0.2, n: 8 });
  k.box(1.02, 1.36, 1.1, W, { y: -0.88, z: 0.02, t: [0.86, 0.9], k: 0.15 });
  k.box(0.94, 0.24, 1.04, S, { y: -1.38, z: 0.02 });
  k.box(0.7, 0.46, 0.16, C.acc2, { y: -0.86, z: 0.57 });
  if (k.fine) k.cyl(0.11, 0.11, 0.14, G, { x: s * 0.52, y: -0.92, z: 0.02, rz: H, n: 6 });
  k.node('hand' + n, 'fore' + n, 0, -1.72, 0.02).ball(0.26, J).box(0.56, 0.48, 0.62, D, { y: -0.18, z: 0.08, t: [0.9, 0.9], k: 0.1 });
  for (let i = 0; i < 3; i++) k.box(0.16, 0.34, 0.2, J, { x: (i - 1) * 0.18, y: -0.5, z: 0.26, rx: 0.25 });
}

function mArm(k, p, s) {
  const C = p.colors, n = s > 0 ? 'L' : 'R', W = C.main, S = C.sec, A = C.acc, G = C.metal, D = C.dark, J = C.sub, T = TRIM;
  const ginn = ginnOf(p), spike = s > 0 && !ginn;
  k.node('shoulder' + n, 'chest', s * 2.12, 1.66, 0.02).ball(0.5, J);
  if (spike) {
    k.box(2.05, 2.55, 2.25, W, { x: 0.62, y: 0.72, z: 0.02, t: [0.78, 0.84], rz: -0.06, k: 0.34 });
    k.box(2.18, 0.3, 2.36, T, { x: 0.6, y: 1.9, z: 0.02, t: [0.78, 0.84], rz: -0.06, k: 0.1 });
    k.plate([[-1.12, 0.54], [0.48, 0.54], [0.35, -0.62], [-0.66, -0.88], [-1.22, -0.3]], 0.2, T, { x: 0.62, y: 0.9, z: 1.13, rz: -0.04 });
    k.plate([[-0.96, 0.42], [0.34, 0.42], [0.2, -0.5], [-0.62, -0.72], [-1.04, -0.28]], 0.12, S, { x: 0.62, y: 0.9, z: 1.24, rz: -0.04 });
    for (let i = 0; i < 3; i++) {
      const x = 0.08 + i * 0.58, y = 2.0 + (i === 1 ? 0.1 : 0);
      k.cyl(0.03, 0.34, 0.64, i === 1 ? S : W, { x, y, z: 0.36, rx: 0.16, rz: -0.08, n: 9 });
      k.cyl(0.045, 0.13, 0.14, A, { x, y: y + 0.34, z: 0.43, rx: 0.16, rz: -0.08, n: 9 });
    }
    k.box(0.34, 0.22, 1.5, D, { x: 1.48, y: 0.5, z: 0, t: [0.8, 0.86] });
    if (k.fine) {
      k.box(1.4, 0.11, 0.14, A, { x: 0.62, y: 1.48, z: 1.14 });
      for (let i = 0; i < 3; i++) k.box(0.07, 0.34, 0.34, D, { x: 1.32, y: 0.2 - i * 0.24, z: -0.62 });
    }
  } else {
    k.box(ginn ? 1.26 : 1.4, 1.34, 1.5, W, { x: s * 0.2, y: 0.32, z: 0.02, t: [0.74, 0.78], rz: s * -0.14, k: 0.28 });
    k.box(ginn ? 1.3 : 1.44, 0.24, 1.6, T, { x: s * 0.2, y: 1.0, z: 0.02, t: [0.76, 0.8], rz: s * -0.14, k: 0.1 });
    panel(k, [[-0.46, 0.42], [0.48, 0.42], [0.42, -0.34], [0, -0.52], [-0.42, -0.38]], 0.2, S, { x: s * 0.27, y: 0.38, z: 0.66, rz: s * -0.1 });
    if (!ginn && s < 0) k.cyl(0.03, 0.25, 0.48, S, { x: -0.62, y: 1.06, z: 0.2, rx: 0.2, rz: -0.34, n: 8 });
    if (k.fine) k.box(0.9, 0.1, 0.12, A, { x: s * 0.22, y: 0.56, z: 0.78, rz: s * -0.1 });
  }
  k.node('arm' + n, 'shoulder' + n, 0, -0.08, 0).ball(0.38, J).strut([0, -0.2, 0], [0, -1.62, 0], 0.28, J, { r2: 0.24, n: 8 });
  k.box(0.98, 1.26, 1.06, W, { y: -0.92, z: 0.03, t: [0.87, 0.9], k: 0.16 });
  k.box(0.84, 0.2, 0.92, D, { y: -1.47, z: 0.03 });
  if (k.fine) k.box(0.28, 0.52, 0.13, S, { x: s * 0.5, y: -0.95, z: 0.05 });
  k.node('fore' + n, 'arm' + n, 0, -1.72, 0).ball(0.37, J).cyl(0.31, 0.31, 0.74, G, { rz: H, n: 9 }).strut([0, -0.1, 0], [0, -1.52, 0], 0.24, J, { r2: 0.21, n: 8 });
  k.box(1.06, 1.32, 1.12, W, { y: -0.86, z: 0.02, t: [0.88, 0.92], k: 0.16 });
  k.box(1.14, 0.26, 1.2, T, { y: -1.34, z: 0.02 });
  k.box(0.76, 0.5, 0.16, S, { y: -0.86, z: 0.58 });
  k.box(0.54, 0.2, 0.14, A, { y: -0.56, z: 0.62 });
  if (k.fine) k.cyl(0.11, 0.11, 0.14, G, { x: s * 0.54, y: -0.9, z: 0.02, rz: H, n: 6 });
  k.node('hand' + n, 'fore' + n, 0, -1.74, 0.02).ball(0.27, J).box(0.58, 0.5, 0.64, D, { y: -0.18, z: 0.08, t: [0.9, 0.9], k: 0.1 });
  for (let i = 0; i < 4; i++) k.box(0.14, 0.34, 0.2, J, { x: (i - 1.5) * 0.16, y: -0.5, z: 0.26, rx: 0.25 });
}

// —— 躯干、腰甲、头部 ——
function body(k, p) {
  const C = p.colors, mono = monoOf(p), ginn = ginnOf(p), W = C.main, S = C.sec, A = C.acc, Y = C.acc2, D = C.dark, G = C.metal, J = C.sub, T = mono ? TRIM : W;
  k.node('hips', 'root', 0, 5.35, 0);
  k.box(1.98, 0.88, 1.46, D, { y: 0.08, t: [0.9, 0.92], k: 0.16 });
  k.cyl(0.78, 0.86, 0.56, G, { y: 0.42, n: 12 });
  k.box(2.72, 0.42, 1.54, T, { y: 0.42, t: [0.92, 0.94], k: 0.14 });
  k.box(0.72, 0.72, 0.34, mono ? A : A, { y: 0.08, z: 0.66, t: [0.72, 0.86] });
  k.box(0.44, 0.34, 0.2, T, { y: -0.06, z: 0.78, t: [0.7, 0.8] });
  for (const s of [1, -1]) {
    k.node('skirt' + (s > 0 ? 'L' : 'R'), 'hips', s * 1.18, 0.16, 0.34);
    panel(k, [[-0.34, 0.5], [0.4, 0.46], [0.5, -0.72], [0.14, -1.54], [-0.28, -1.4], [-0.44, -0.52]], 0.26, mono ? W : W,
      { x: s * 0.05, y: -0.2, z: 0, ry: s * (H * 0.8), rz: s * -0.08, flip: s < 0 }, 0.07);
    panel(k, [[-0.1, 0.36], [0.12, 0.33], [0.13, -0.34], [0.04, -0.56], [-0.08, -0.5], [-0.11, -0.3]], 0.08, A, { x: s * 0.19, y: -0.46, z: 0.045, ry: s * (H * 0.8), rz: s * -0.08, flip: s < 0 }, 0.025);
    k.node('skirtF' + (s > 0 ? 'L' : 'R'), 'hips', s * 0.62, 0.1, 0.78);
    panel(k, [[-0.38, 0.05], [0.38, 0.05], [0.42, -0.86], [0.12, -1.5], [-0.28, -1.36], [-0.42, -0.72]], 0.26, mono ? W : W, { z: 0.04, y: -0.36, rx: -0.03, flip: s < 0 }, 0.07);
    k.box(0.46, 0.16, 0.08, S, { y: -0.85, z: 0.17 });
    k.box(0.24, 0.44, 0.1, mono ? A : Y, { y: -1.22, z: 0.16 });
  }
  k.node('skirtB', 'hips', 0, 0.12, -0.78).rot(0, Math.PI, 0);
  panel(k, [[-0.72, 0.05], [0.72, 0.05], [0.62, -1.1], [0.26, -1.62], [-0.26, -1.62], [-0.62, -1.1]], 0.28, W, { y: -0.34 }, 0.07);
  k.box(0.5, 0.16, 0.09, S, { y: -0.86, z: 0.17 });
  k.on('hips');

  k.node('torso', 'hips', 0, 0.48, 0);
  k.cyl(0.58, 0.68, 0.72, J, { y: 0.08, n: 12 });
  k.box(1.38, 0.86, 1.16, mono ? W : A, { y: 0.42, z: 0.04, t: [0.88, 0.9], k: 0.14 });
  for (const s of [1, -1]) {
    k.box(0.3, 0.62, 1.02, T, { x: s * 0.66, y: 0.42, z: 0.03, t: [0.85, 0.9] });
    k.box(0.12, 0.42, 0.32, Y, { x: s * 0.66, y: 0.46, z: 0.6 });
  }
  k.node('chest', 'torso', 0, 1.38, 0);
  if (mono) {
    // 单眼量产机胸口
    k.box(1.54, 1.24, 1.28, J, { y: 0.88, z: 0.02, t: [0.92, 0.94] });
    for (const s of [1, -1]) {
      k.box(1.56, 1.42, 1.64, W, { x: s * 0.92, y: 1.02, z: 0.08, t: [0.88, 0.88], rz: s * -0.035, k: 0.24 });
      panel(k, [[-0.62, 0.52], [0.66, 0.48], [0.72, 0.1], [0.3, -0.46], [-0.42, -0.52], [-0.7, -0.1]], 0.22, S,
        { x: s * 0.94, y: 1.0, z: 0.92, rz: s * -0.035, flip: s < 0 }, 0.08);
      k.box(1.38, 0.34, 1.34, W, { x: s * 0.94, y: 1.9, z: 0.08, t: [0.8, 0.86], rz: s * 0.1, k: 0.16 });
      k.box(0.56, 0.2, 0.5, A, { x: s * 0.76, y: 1.72, z: 0.62, t: [0.84, 0.88] });
      k.box(0.26, 0.56, 0.22, D, { x: s * 1.5, y: 0.96, z: 0.3, t: [0.86, 0.9] });
      grille(k, s * 1.52, 0.96, 0.45, 0.22, 0.44, 3);
    }
    k.box(1.02, 1.1, 0.72, D, { y: 0.98, z: 0.84, t: [0.9, 0.9], k: 0.16 });
    k.box(0.84, 0.68, 0.24, T, { y: 1.06, z: 1.22, t: [0.86, 0.9] });
    k.box(0.56, 0.42, 0.26, D, { y: 1.06, z: 1.32, t: [0.9, 0.9] });
    k.box(0.44, 0.28, 0.1, G, { y: 1.06, z: 1.46 });
    k.box(1.02, 0.4, 1.3, D, { y: 2.24, z: 0.02, t: [0.84, 0.9] });
    k.cyl(0.34, 0.42, 0.5, G, { y: 2.42, n: 12 });
    // 动力管
    for (const s of [1, -1]) {
      k.node('cable' + (s > 0 ? 'L' : 'R'), 'torso', s * 1.16, 0.56, 0.58);
      for (let i = 0; i < 6; i++) {
        const a = 0.2 + i * 0.34, x = s * Math.sin(a) * 0.78, z = -Math.cos(a) * 0.78;
        k.cyl(0.2, 0.2, 0.25, D, { x, y: -0.2 - i * 0.03, z, rx: H + 0.1, n: 8 });
        k.ring(0.215, 0.065, i % 2 ? C.acc2 : G, { x, y: -0.2 - i * 0.03, z, rx: H + 0.1, n: 10, m: 4 });
      }
    }
  } else {
    const chestC = p.gear.chest === 'astray' ? W : S;
    k.box(1.52, 1.26, 1.3, J, { y: 0.86, z: 0.02, t: [0.92, 0.94] });
    for (const s of [1, -1]) {
      k.box(1.56, 1.44, 1.72, chestC, { x: s * 0.9, y: 1.02, z: 0.1, t: [0.88, 0.86], rz: s * -0.035, k: 0.22 });
      panel(k, [[-0.68, 0.54], [0.72, 0.5], [0.78, 0.12], [0.34, -0.5], [-0.46, -0.56], [-0.74, -0.14]], 0.22, p.gear.chest === 'astray' ? S : S,
        { x: s * 0.92, y: 0.98, z: 0.94, rz: s * -0.035, flip: s < 0 }, 0.07);
      k.box(1.42, 0.36, 1.4, W, { x: s * 0.92, y: 1.92, z: 0.1, t: [0.8, 0.86], rz: s * 0.12, k: 0.16 });
      panel(k, [[-0.34, 0.34], [0.38, 0.32], [0.42, -0.02], [0.16, -0.36], [-0.24, -0.34], [-0.4, 0.0]], 0.14, Y,
        { x: s * 0.86, y: 0.46, z: 1.08, flip: s < 0 }, 0.035);
      k.box(0.36, 0.75, 0.22, D, { x: s * 1.52, y: 0.94, z: 0.34, t: [0.86, 0.9] });
      grille(k, s * 1.54, 0.94, 0.49, 0.3, 0.52, 4);
      if (k.fine) k.box(0.08, 0.6, 0.8, S, { x: s * 1.62, y: 1.0, z: 0.06, rz: s * -0.05 });
    }
    k.box(0.8, 1.04, 0.34, A, { y: 0.9, z: 0.83, t: [0.86, 0.9], k: 0.12 });
    k.box(0.5, 0.66, 0.18, W, { y: 0.88, z: 1.0, t: [0.8, 0.86] });
    k.box(0.28, 0.27, 0.12, Y, { y: 0.92, z: 1.1 });
    k.box(1.02, 0.42, 1.3, D, { y: 2.28, z: 0.04, t: [0.84, 0.9] });
    k.cyl(0.36, 0.42, 0.5, G, { y: 2.46, n: 12 });
  }

  // —— 头部 ——
  k.node('head', 'chest', 0, 2.78, 0.14);
  if (mono) {
    k.cyl(0.25, 0.32, 0.46, J, { y: 0.02, n: 10 });
    k.lathe([[0, 0.16], [0.55, 0.24], [0.82, 0.66], [0.78, 1.12], [0.5, 1.42], [0, 1.5]], W, { n: 14 });
    k.box(0.82, 0.58, 0.6, W, { y: 0.72, z: 0.42, t: [0.84, 0.86], k: 0.16 });
    k.box(0.68, 0.28, 0.34, D, { y: 0.96, z: 0.68, t: [0.92, 0.9] });
    k.box(0.78, 0.22, 0.16, D, { y: 0.64, z: 0.76, t: [0.86, 0.9] });
    k.box(0.58, 0.26, 0.28, S, { y: 0.42, z: 0.6, t: [0.86, 0.88] });
    k.box(0.46, 0.14, 0.18, A, { y: 0.42, z: 0.76 });
    k.box(0.72, 0.16, 0.2, D, { y: 0.82, z: 0.8, t: [0.92, 0.9] });
    k.node('monoeye', 'head', 0, 0.82, 0.88).cyl(0.17, 0.17, 0.14, D, { rx: H, n: 12 }).cyl(0.115, 0.115, 0.08, C.eye, { rx: H, z: 0.06, n: 12, glow: 1 }).box(0.06, 0.2, 0.06, '#ffd0df', { z: 0.13, glow: 0.7 });
    k.on('head');
    if (!ginn) {
      k.plate([[-0.12, 0], [0.16, 0.06], [0.3, 0.86], [0.06, 1.02], [-0.2, 0.48]], 0.14, S, { y: 1.3, z: -0.2, rx: -0.22 });
      k.box(0.5, 0.16, 0.26, S, { y: 1.36, z: 0.32, t: [0.72, 0.84] });
      k.box(0.42, 0.14, 0.18, T, { y: 1.32, z: 0.5 });
    } else {
      k.box(0.62, 0.16, 0.3, S, { y: 1.28, z: 0.12, t: [0.78, 0.82] });
      k.cyl(0.06, 0.06, 0.65, G, { y: 1.7, z: -0.05, rx: -0.22, n: 6 });
    }
    for (const s of [1, -1]) {
      k.box(0.2, 0.26, 0.5, W, { x: s * 0.68, y: 0.74, z: 0.26, t: [0.84, 0.88] });
      k.cyl(0.11, 0.11, 0.44, D, { x: s * 0.5, y: 0.36, z: 0.52, rx: 0.45, rz: s * 0.4, n: 8 });
      for (let i = 0; i < 3; i++) k.ring(0.125, 0.035, G, { x: s * (0.5 + i * 0.015), y: 0.33 - i * 0.02, z: 0.56 + i * 0.015, rx: 0.45, rz: s * 0.4, n: 8, m: 3 });
      k.cyl(0.1, 0.1, 0.28, D, { x: s * 0.78, y: 0.98, z: 0.12, rz: s * 0.12, n: 7 });
    }
    if (k.fine) k.box(0.5, 0.1, 0.08, D, { y: 0.74, z: 1.08 });
  } else {
    k.cyl(0.24, 0.31, 0.46, J, { y: 0.02, n: 10 });
    k.lathe([[0, 0.18], [0.5, 0.26], [0.75, 0.72], [0.69, 1.24], [0.45, 1.52], [0, 1.6]], W, { n: 14 });
    k.box(0.92, 0.56, 0.5, W, { y: 0.9, z: 0.36, t: [0.8, 0.86], k: 0.14 });
    k.box(0.76, 0.22, 0.26, D, { y: 1.02, z: 0.58 });
    k.box(0.6, 0.1, 0.1, C.eye, { y: 1.03, z: 0.68, glow: 0.95 });
    k.box(0.3, 0.28, 0.28, A, { y: 0.66, z: 0.58, t: [0.72, 0.8], k: 0.08 });
    for (const s of [1, -1]) {
      k.box(0.22, 0.58, 0.46, W, { x: s * 0.48, y: 0.92, z: 0.3, t: [0.8, 0.85] });
      k.cyl(0.1, 0.1, 0.34, G, { x: s * 0.57, y: 1.0, z: 0.44, rz: s * 0.1, n: 6 });
      k.box(0.26, 0.22, 0.24, S, { x: s * 0.72, y: 0.92, z: 0.1, t: [0.85, 0.9] });
      const fin = p.gear.head === 'astray'
        ? [[0, 0], [0.3, 0.03], [1.55, 0.66], [1.72, 0.94], [1.12, 0.7], [0.17, 0.25], [0, 0.17]]
        : [[0, 0], [0.25, 0.03], [1.25, 0.58], [1.42, 0.86], [0.96, 0.66], [0.17, 0.25], [0, 0.17]];
      k.plate(mirror(fin, s), 0.09, C.acc2, { x: s * 0.12, y: 1.36, z: 0.54, rz: s * 0.02 });
      if (p.gear.head === 'commander') {
        k.box(0.45, 0.24, 0.22, C.acc, { x: s * 0.28, y: 1.26, z: 0.34, rz: s * 0.32 });
        k.plate(mirror([[0, 0], [0.15, 0.02], [0.9, 0.46], [0.45, 0.26], [0, 0.12]], s), 0.07, C.acc, { x: s * 0.42, y: 1.34, z: 0.42, rz: s * 0.12 });
      }
      k.box(0.64, 0.12, 0.35, W, { x: s * 0.06, y: 1.55, z: 0.3, rz: s * 0.1, t: [0.85, 0.8] });
    }
    k.box(0.32, 0.3, 0.22, p.gear.head === 'astray' ? S : A, { y: 1.5, z: 0.55, t: [0.78, 0.85] });
    k.box(0.21, 0.17, 0.12, C.acc2, { y: 1.54, z: 0.68 });
    k.box(0.52, 0.14, 0.44, W, { y: 1.72, z: 0.14, t: [0.82, 0.84] });
    if (p.gear.head === 'commander') k.box(0.24, 0.2, 0.4, C.acc, { y: 1.82, z: 0.26 });
    if (k.fine) grille(k, 0, 0.98, 0.64, 0.36, 0.16, 2);
  }
}

// —— 背包与飞翼 ——
function wingPair(k, p, s, { name = 'wing', parent = 'pack', x = 0.58, y = 0.5, z = -0.16, kind = 'wide', col1, col2, col3, span = 4.2, rise = 1.2, sweep = 0.28, glow = 0, small = false }) {
  const C = p.colors, c1 = col1 || C.main, c2 = col2 || C.sec, c3 = col3 || C.acc;
  const L = span * (small ? 0.62 : 1);
  const pts = kind === 'tall'
    ? [[0.08, 0.15], [0.55, 0.48], [L * 0.56, L * 0.5], [L * 0.74, L * 0.94], [L * 0.57, L * 0.88], [L * 0.3, L * 0.5], [0.38, L * 0.24], [0.04, 0.32]]
    : kind === 'x'
      ? [[0.04, 0.06], [0.42, 0.24], [L * 0.66, L * 0.46], [L * 0.62, L * 0.56], [0.36, 0.56], [-0.06, 0.22]]
      : [[0.12, 0.22], [1.15, 0.78], [L * 0.94, 1.5 * (rise / 1.2)], [L, 1.2 * (rise / 1.2)], [L * 0.86, 0.38], [L * 0.5, -0.1], [0.62, -0.32], [0.1, -0.16]];
  const inner = kind === 'tall'
    ? [[0.34, 0.36], [0.72, 0.58], [L * 0.44, L * 0.52], [L * 0.6, L * 0.84], [L * 0.49, L * 0.78], [L * 0.28, L * 0.48], [0.32, L * 0.3]]
    : kind === 'x'
      ? [[0.28, 0.2], [0.66, 0.34], [L * 0.56, L * 0.46], [L * 0.54, L * 0.5], [0.5, 0.42]]
      : [[0.5, 0.28], [1.35, 0.74], [L * 0.8, 1.28 * (rise / 1.2)], [L * 0.9, 1.12 * (rise / 1.2)], [L * 0.66, 0.55], [1.2, 0.1], [0.62, 0.02]];
  const nodeName = name === 'wing2' ? 'wing' + (s > 0 ? 'L' : 'R') + '2' : name + (s > 0 ? 'L' : 'R');
  k.node(nodeName, parent, x, y, z);
  k.rot(kind === 'tall' ? -0.12 : kind === 'x' ? 0.04 : 0, s * sweep, 0);
  k.plate(mirror(pts, s), small ? 0.11 : 0.16, c1, {});
  k.plate(mirror(inner, s), 0.08, c2, { z: 0.1 });
  k.plate(mirror(inner.map(([px, py]) => [px * 0.68 + 0.14, py * 0.72 + 0.02]), s), 0.05, c3, { z: 0.15, glow });
  k.box(0.22, 0.22, 0.24, C.dark, { x: s * 0.14, y: 0, z: -0.02 });
  if (kind === 'tall') for (let i = 0; i < 3; i++) k.box(0.13, 0.17, 0.06, C.glow, { x: s * (0.34 + i * 0.14), y: 0.6 + i * (L * 0.19), z: 0.11, glow: 0.72 });
  else if (glow) for (let i = 0; i < 3; i++) k.box(0.08, Math.min(0.62, 0.26 + i * 0.08), 0.07, C.glow, { x: s * (0.4 + i * 0.27 + i * i * 0.03), y: 0.52 + i * (L * 0.15), z: 0.17, glow: 0.7 });
}

function zakuBinders(k, p) {
  const C = p.colors, W = C.main, S = C.sec, A = C.acc, D = C.dark, G = C.metal;
  for (const [s, n] of sides) {
    k.node('binder' + n, 'pack', s * 0.46, 0.26, -0.14);
    k.rot(-0.18, s * 0.3, 0);
    const pts = [[0.1, 0.2], [0.72, 0.82], [1.45, 3.6], [1.22, 4.55], [0.56, 4.18], [0.12, 2.1], [-0.12, 0.42]];
    k.plate(mirror(pts, s), 0.28, W, {});
    k.plate(mirror(pts.map(([x, y]) => [x * 0.62 + 0.1, y * 0.84 + 0.18]), s), 0.12, TRIM, { z: 0.16 });
    k.plate(mirror([[0.46, 0.85], [0.92, 1.25], [1.2, 3.4], [0.88, 3.95], [0.52, 3.5], [0.34, 1.65]], s), 0.1, S, { z: 0.22 });
    for (let i = 0; i < 3; i++) {
      const yy = 2.28 + i * 0.55;
      k.box(0.74, 0.44, 0.38, D, { x: s * 0.62, y: yy, z: 0.14, t: [0.86, 0.9], k: 0.08 });
      for (const x of [0.48, 0.83]) {
        k.cyl(0.14, 0.14, 0.16, D, { x: s * x, y: yy, z: 0.34, rx: H, n: 8 });
        k.cyl(0.105, 0.105, 0.08, A, { x: s * x, y: yy, z: 0.44, rx: H, n: 8, glow: 0.35 });
      }
    }
    k.cyl(0.22, 0.3, 0.5, D, { x: s * 0.36, y: 0.4, z: -0.16, rx: H, n: 9 });
    k.cyl(0.16, 0.16, 0.08, C.glow, { x: s * 0.36, y: 0.42, z: -0.42, rx: H, n: 9, glow: 0.8 });
    k.box(0.84, 0.18, 0.18, A, { x: s * 0.6, y: 3.62, z: 0.16, rz: s * 0.1 });
  }
  for (const [s, n] of sides) {
    k.node('binder' + n + '2', 'binder' + n, s * 0.4, 0.5, 0.0);
    k.rot(0.12, s * 0.3, 0);
    const pts = [[0.02, 0.16], [0.5, 0.36], [1.55, 1.55], [1.36, 1.74], [0.34, 0.66], [-0.04, 0.22]];
    k.plate(mirror(pts, s), 0.16, W, {});
    k.plate(mirror(pts.map(([x, y]) => [x * 0.62 + 0.1, y * 0.84 + 0.18]), s), 0.08, TRIM, { z: 0.16 });
    k.plate(mirror([[0.2, 0.28], [0.56, 0.46], [1.22, 1.32], [1.02, 1.42], [0.42, 0.74]], s), 0.1, S, { z: 0.22 });
    k.cyl(0.17, 0.24, 0.4, D, { x: s * 0.28, y: 0.22, z: -0.12, rx: H, n: 8 });
    k.cyl(0.12, 0.12, 0.06, C.glow, { x: s * 0.29, y: 0.22, z: -0.32, rx: H, n: 8, glow: 0.8 });
  }
  k.hinge('binderL', 'z', -0.34, 0.2); k.hinge('binderR', 'z', 0.34, -0.2);
  k.hinge('binderL2', 'z', -0.2, 0.12); k.hinge('binderR2', 'z', 0.2, -0.12);
}

function packBase(k, p) {
  const C = p.colors;
  k.node('pack', 'chest', 0, 1.45, -0.98);
  k.box(1.22, 1.32, 0.58, C.dark, { y: 0.1, z: 0.04, t: [0.86, 0.9], k: 0.14 });
  k.box(0.96, 0.36, 0.62, C.sec, { y: 0.72, z: 0.02, t: [0.84, 0.9] });
  k.box(0.62, 0.42, 0.2, C.main, { y: 0.64, z: 0.34 });
  for (const s of [1, -1]) {
    k.cyl(0.25, 0.3, 0.5, C.metal, { x: s * 0.34, y: -0.48, z: -0.36, rx: H, n: 10 });
    k.cyl(0.19, 0.19, 0.08, C.glow, { x: s * 0.34, y: -0.5, z: -0.63, rx: H, n: 10, glow: 0.85 });
    k.box(0.24, 0.8, 0.24, C.sec, { x: s * 0.6, y: 0.14, z: -0.1 });
  }
}

function gunOn(k, p, x, y, z, len, col) {
  const C = p.colors;
  k.box(0.58, 0.54, 1.7, col || C.sec, { x, y: y + 0.12, z: z + 0.45, t: [0.88, 0.88], k: 0.14 });
  k.box(0.7, 0.2, 1.3, C.main, { x, y: y + 0.46, z: z + 0.35, t: [0.8, 0.86] });
  k.cyl(0.2, 0.22, len, C.metal, { x, y: y + 0.12, z: z + 0.95 + len / 2, rx: H, n: 11 });
  k.cyl(0.3, 0.24, 0.5, C.dark, { x, y: y + 0.12, z: z + 1.42 + len, rx: H, n: 11 });
  k.cyl(0.18, 0.18, 0.06, C.glow, { x, y: y + 0.12, z: z + 1.7 + len, rx: H, n: 10, glow: 0.8 });
  if (k.fine) k.cyl(0.1, 0.1, 0.8, C.dark, { x, y: y + 0.58, z: z + 0.8, rx: H, n: 8 });
}

function pack(k, p) {
  const C = p.colors, kind = p.gear.pack, extra = p.gear.extra || [], mono = monoOf(p);
  packBase(k, p);
  if (mono) {
    if (kind === 'ginn' || kind === 'glaive') {
      k.box(0.82, 1.55, 0.5, C.main, { y: 0.35, z: -0.35, t: [0.7, 0.78], k: 0.18 });
      k.box(0.6, 0.5, 0.3, C.sec, { y: 0.85, z: -0.45 });
      for (const s of [1, -1]) k.box(0.3, 0.7, 0.28, C.sec, { x: s * 0.42, y: 0.56, z: -0.32, rz: s * -0.25 });
      if (kind === 'glaive') {
        k.plate([[-0.1, 0], [0.1, 0], [0.28, 2.4], [0, 2.9], [-0.28, 2.4]], 0.12, C.metal, { x: 0, y: 1.0, z: -0.6, ry: 0 });
      }
    } else {
      zakuBinders(k, p);
      if (kind === 'gunner') gunOn(k, p, -0.42, 0.9, -0.25, 4.2, C.main);
      if (kind === 'slash') {
        for (const s of [1, -1]) k.plate([[0, 0], [0.35, 0.1], [2.2, 3.9], [1.75, 4.2], [-0.2, 0.6]], 0.12, C.main, { x: s * 0.28, y: 0.2, z: -0.3, ry: s * 0.35, rz: s * 0.18 });
      }
    }
  } else {
    const wingStyles = {
      aile: { kind: 'wide', col1: C.main, col2: C.sec, col3: C.acc, span: 4.3 },
      ootori: { kind: 'wide', col1: C.main, col2: C.acc2, col3: C.acc, span: 4.7, rise: 1.6 },
      noir: { kind: 'wide', col1: C.main, col2: C.sec, col3: C.acc, span: 4.1, rise: 1.3 },
      iwsp: { kind: 'wide', col1: C.main, col2: C.sec, col3: C.acc2, span: 4.9, rise: 1.4 },
      freedom: { kind: 'tall', col1: C.main, col2: C.sec, col3: C.acc, span: 3.4, sweep: 0.34 },
      justice: { kind: 'wide', col1: C.main, col2: C.sec, col3: C.acc2, span: 4.5, rise: 1.5 },
      aegis: { kind: 'wide', col1: C.main, col2: C.sec, col3: C.acc2, span: 4.2, rise: 1.7, sweep: 0.34 },
      buster: { kind: 'wide', col1: C.main, col2: C.acc, col3: C.sec, span: 2.7, rise: 0.9 },
      blitz: { kind: 'wide', col1: C.main, col2: C.sec, col3: C.acc, span: 4.0, rise: 1.2 },
      duel: { kind: 'wide', col1: C.main, col2: C.sec, col3: C.acc, span: 3.0, rise: 0.9, small: true },
      strikefreedom: { kind: 'tall', col1: C.main, col2: C.acc2, col3: C.sec, span: 3.9, sweep: 0.34, glow: 0.35 },
      infjustice: { kind: 'wide', col1: C.main, col2: C.sec, col3: C.main, span: 4.7, rise: 1.7 },
      destiny: { kind: 'tall', col1: C.main, col2: C.sec, col3: C.acc, span: 3.8, sweep: 0.34, glow: 0.55 },
      force: { kind: 'wide', col1: C.main, col2: C.sec, col3: C.acc, span: 4.2, rise: 1.3 },
      sword: { kind: 'wide', col1: C.main, col2: C.sec, col3: C.acc, span: 2.4, rise: 0.8 },
      blast: { kind: 'wide', col1: C.main, col2: C.acc, col3: C.sec, span: 2.6, rise: 0.8 },
      eclipse: { kind: 'wide', col1: C.dark, col2: C.acc, col3: C.acc2, span: 4.8, rise: 1.6 },
      astrayflight: { kind: 'wide', col1: C.main, col2: C.sec, col3: C.acc, span: 3.8, rise: 1.2 },
      tactical: { kind: 'wide', col1: C.main, col2: C.acc, col3: C.acc2, span: 5.2, rise: 1.8 },
      turnred: { kind: 'wide', col1: C.main, col2: C.acc, col3: C.acc2, span: 4.6, rise: 1.5 },
      reddragon: { kind: 'wide', col1: C.main, col2: C.acc, col3: C.acc2, span: 4.8, rise: 1.6 },
      blue: { kind: 'wide', col1: C.main, col2: C.sec, col3: C.main, span: 3.1, rise: 0.9, small: true },
      blue2: { kind: 'wide', col1: C.main, col2: C.sec, col3: C.acc, span: 4.4, rise: 1.4 },
      blueD: { kind: 'x', col1: C.main, col2: C.sec, col3: C.acc, span: 4.0, sweep: 0.3 },
      mirage: { kind: 'x', col1: C.main, col2: C.sec, col3: C.acc2, span: 4.1, sweep: 0.26 },
      outframe: { kind: 'wide', col1: C.main, col2: C.sec, col3: C.acc, span: 2.8, rise: 0.8 },
      astrayNoir: { kind: 'wide', col1: C.main, col2: C.sec, col3: C.acc, span: 4.2, rise: 1.3 },
      testament: { kind: 'x', col1: C.main, col2: C.sec, col3: C.acc, span: 4.5, sweep: 0.28 },
    };
    const st = wingStyles[kind] || wingStyles.aile;
    if (kind !== 'providence') {
      for (const s of [1, -1]) wingPair(k, p, s, { ...st, name: 'wing', parent: 'pack' });
      const second = kind !== 'blue' && kind !== 'outframe';
      if (second) for (const s of [1, -1]) wingPair(k, p, s, { ...st, kind: st.kind || 'wide', span: (st.span || 4) * 0.6, rise: (st.rise || 1.1) * 0.7, name: 'wing2', parent: 'wing' + (s > 0 ? 'L' : 'R'), x: s * 0.3, y: -0.12, z: 0.04, small: true });
      k.hinge('wingL', 'z', -0.68, 0.26); k.hinge('wingR', 'z', 0.68, -0.26);
      if (second) { k.hinge('wingL2', 'z', -0.42, 0.18); k.hinge('wingR2', 'z', 0.42, -0.18); }
    }
    // 特色追加件
    if (kind === 'providence') {
      k.on('pack');
      k.ring(2.32, 0.16, C.acc2, { y: 1.65, z: -0.18, rx: H, n: 24, m: 4 });
      k.ring(2.12, 0.1, C.main, { y: 1.65, z: -0.16, rx: H, n: 22, m: 4 });
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * 6.283 + 0.39;
        const px = Math.sin(a) * 2.35, py = 1.65 + Math.cos(a) * 2.35;
        k.box(0.58, 0.86, 0.42, i % 2 ? C.main : C.dark, { x: px, y: py, z: -0.22, rz: -a, ry: a * 0.35 });
        k.box(0.36, 0.5, 0.2, C.sec, { x: px, y: py, z: 0.03, rz: -a, ry: a * 0.35 });
        k.cyl(0.14, 0.14, 0.08, C.glow, { x: px, y: py, z: 0.16, rx: H, n: 8, glow: 0.75 });
      }
    }
    if (kind === 'strikefreedom') {
      k.on('pack');
      for (const s of [1, -1]) for (let i = 0; i < 2; i++) {
        k.plate(mirror([[0, 0], [0.42, 0.06], [3.35, 1.45 + i * 0.55], [3.05, 1.95 + i * 0.55], [0, 0.42]], s), 0.1, i ? C.acc2 : C.main, { x: s * 0.32, y: 0.58 + i * 0.26, z: -0.36 - i * 0.03, ry: s * (0.3 + i * 0.12), glow: 0.2 });
      }
    }
    if (kind === 'infjustice' || kind === 'justice') {
      k.on('pack');
      for (const s of [1, -1]) k.plate(mirror([[0, 0.1], [0.4, 0.25], [2.3, 1.2], [1.9, 1.35], [0.1, 0.45]], s), 0.12, C.acc2, { y: 0.9, z: -0.5, ry: s * 0.25 });
    }
    if (kind === 'sword') {
      k.on('pack');
      for (const s of [1, -1]) k.plate([[0, 0], [0.55, 0], [1.0, 3.6], [0.5, 4.6], [-0.2, 3.5]], 0.14, C.main, { x: s * 1.3 - 0.2, y: 0.6, z: -0.45, ry: s * 0.28, rz: s * 0.24 });
    }
    if (kind === 'reddragon') {
      k.on('pack');
      k.box(1.15, 0.85, 1.5, C.main, { y: 1.75, z: -0.35, t: [0.8, 0.85], k: 0.2 });
      k.box(0.66, 0.46, 0.8, C.acc, { y: 1.82, z: 0.45, t: [0.7, 0.76] });
      for (const s of [1, -1]) k.cyl(0.02, 0.2, 1.0, C.acc2, { x: s * 0.52, y: 2.2, z: -0.6, rx: -0.5, rz: s * 0.38, n: 7 });
      k.cyl(0.08, 0.08, 0.08, C.glow, { y: 1.85, z: 0.88, rx: H, n: 8, glow: 0.8 });
    }
    if (kind === 'outframe') {
      k.on('pack');
      k.cyl(0.85, 0.22, 0.36, C.metal, { y: 1.15, z: -0.35, rx: -0.55, n: 12 }).cyl(0.12, 0.12, 0.7, C.dark, { y: 0.8, z: -0.35, rx: -0.55, n: 6 });
      k.box(0.7, 0.3, 0.2, C.glow, { y: 1.16, z: -0.54, rx: -0.55, glow: 0.8 });
    }
    if (kind === 'mirage') {
      k.on('pack');
      for (const s of [1, -1]) k.plate([[0, 0], [0.26, 0.06], [3.8, 1.6], [3.4, 1.95], [0, 0.4]], 0.1, C.sec, { y: 0.9, z: -0.42, ry: s * 0.36, rz: s * 0.2 });
    }
    if (kind === 'blueD') {
      k.on('pack');
      for (const s of [1, -1]) for (let i = 0; i < 2; i++) k.plate([[0, 0], [0.3, 0.05], [4.0, 1.35 + i * 0.5], [3.7, 1.75 + i * 0.5], [0, 0.42]], 0.11, i ? C.sec : C.main, { y: 0.7 + i * 0.28, z: -0.55 - i * 0.04, ry: s * (0.45 + i * 0.13), rz: s * 0.1 });
    }
  }
  // 肩炮与双联炮
  if (extra.includes('cannon') || extra.includes('twincannon')) {
    k.on('chest');
    k.node('cannon', 'chest', -2.05, 2.36, -0.45);
    k.rot(-0.22, -0.05, 0);
    gunOn(k, p, 0, 0, 0, 2.6, p.gear.pack === 'buster' || p.gear.pack === 'blast' ? C.sec : C.acc);
    if (extra.includes('twincannon')) {
      k.node('cannonL', 'chest', 2.05, 2.36, -0.45);
      k.rot(-0.22, 0.05, 0);
      gunOn(k, p, 0, 0, 0, 2.6, p.gear.pack === 'buster' || p.gear.pack === 'blast' ? C.sec : C.acc);
    }
  }
  k.on('root');
}

// —— 盾与武器 ——
function shieldOn(k, p) {
  const style = p.gear.shield;
  if (!style || monoOf(p)) return;
  const C = p.colors, W = C.main, S = C.sec, A = C.acc, Y = C.acc2;
  k.node('shield', 'foreL', 0.52, -0.86, 0.28).rot(0.02, 0.24, 0.06);
  if (style === 'aegis') {
    k.plate([[0, 1.85], [0.85, 1.3], [1.15, 0.1], [0.82, -1.35], [0.28, -1.9], [-0.28, -1.9], [-0.82, -1.35], [-1.15, 0.1], [-0.85, 1.3]], 0.22, W);
    k.plate([[0, 1.36], [0.6, 0.92], [0.8, 0.06], [0.58, -0.95], [0.2, -1.45], [-0.2, -1.45], [-0.58, -0.95], [-0.8, 0.06], [-0.6, 0.92]], 0.1, S, { z: 0.13 });
    k.plate([[0, 0.95], [0.4, 0.5], [0.45, 0.02], [0.2, -0.25], [-0.2, -0.25], [-0.45, 0.02], [-0.4, 0.5]], 0.08, A, { z: 0.18 });
  } else if (style === 'blitz') {
    k.plate([[0, 1.7], [0.72, 1.1], [0.86, 0.12], [0.45, -1.45], [0, -1.7], [-0.45, -1.45], [-0.86, 0.12], [-0.72, 1.1]], 0.2, C.dark);
    k.plate([[0, 1.2], [0.48, 0.72], [0.56, 0.08], [0.28, -0.9], [0, -1.1], [-0.28, -0.9], [-0.56, 0.08], [-0.48, 0.72]], 0.09, C.sec, { z: 0.12 });
    k.plate([[0, 0.76], [0.26, 0.42], [0.3, 0.04], [-0.3, 0.04], [-0.26, 0.42]], 0.07, C.eye, { z: 0.17, glow: 0.55 });
  } else {
    const slim = style === 'astray' || style === 'iwsp';
    const sx = slim ? 0.86 : 1.0, sy = slim ? 0.9 : 1.0;
    k.plate([[0, 1.62 * sy], [0.92 * sx, 1.05 * sy], [1.16 * sx, 0.12], [0.88 * sx, -1.28 * sy], [0.34 * sx, -1.72 * sy], [-0.34 * sx, -1.72 * sy], [-0.88 * sx, -1.28 * sy], [-1.16 * sx, 0.12], [-0.92 * sx, 1.05 * sy]], 0.22, W);
    k.plate([[0, 1.26 * sy], [0.68 * sx, 0.82 * sy], [0.86 * sx, 0.08], [0.64 * sx, -0.95 * sy], [0.22 * sx, -1.34 * sy], [-0.22 * sx, -1.34 * sy], [-0.64 * sx, -0.95 * sy], [-0.86 * sx, 0.08], [-0.68 * sx, 0.82 * sy]], 0.1, S, { z: 0.13 });
    k.plate([[0, 0.92 * sy], [0.4 * sx, 0.58 * sy], [0.5 * sx, 0.04], [0.24 * sx, -0.2], [-0.24 * sx, -0.2], [-0.5 * sx, 0.04], [-0.4 * sx, 0.58 * sy]], 0.08, style === 'iwsp' ? Y : A, { z: 0.18 });
    k.box(0.26, 1.55, 0.08, W, { z: 0.24, y: 0.06 });
    if (style === 'iwsp') for (let i = 0; i < 3; i++) k.box(0.7, 0.12, 0.1, Y, { y: -0.5 - i * 0.35, z: 0.22 });
  }
  k.on('root');
}

function rifleGeo(k, p, scale = 1, style = 'beam') {
  const C = p.colors, len = style === 'short' ? 1.55 : style === 'zaku' ? 2.1 : 2.5;
  k.box(0.42 * scale, 0.5 * scale, 1.35 * scale, C.dark, { z: 1.06 * scale, y: 0.12 * scale, t: [0.9, 0.88], k: 0.12 });
  k.box(0.3 * scale, 0.42 * scale, 0.66 * scale, C.metal, { z: 0.1 * scale, y: 0.02 * scale });
  k.box(0.3 * scale, 0.5 * scale, 0.28 * scale, C.dark, { z: 0.28 * scale, y: -0.3 * scale, rx: 0.22 });
  k.cyl(0.14 * scale, 0.13 * scale, len * scale, C.metal, { z: (1.35 + len / 2) * scale, y: 0.14 * scale, rx: H, n: 9 });
  k.cyl(0.2 * scale, 0.17 * scale, 0.42 * scale, C.dark, { z: (1.35 + len) * scale, y: 0.14 * scale, rx: H, n: 9 });
  k.cyl(0.085 * scale, 0.085 * scale, 0.1 * scale, C.eye, { z: (1.58 + len) * scale, y: 0.14 * scale, rx: H, n: 8, glow: 0.7 });
  k.box(0.24 * scale, 0.26 * scale, 0.9 * scale, C.sec, { z: 1.12 * scale, y: 0.5 * scale, t: [0.88, 0.9] });
  k.box(0.34 * scale, 0.16 * scale, 0.7 * scale, C.acc, { z: 1.42 * scale, y: 0.18 * scale });
  if (k.fine) for (let i = 0; i < 3; i++) k.box(0.22 * scale, 0.08 * scale, 0.08 * scale, C.dark, { z: 1.5 * scale + i * 0.22 * scale, y: -0.16 * scale });
}

function swordGeo(k, p, style = 'saber', scale = 1) {
  const C = p.colors;
  if (style === 'hawk') {
    k.cyl(0.14 * scale, 0.16 * scale, 2.3 * scale, C.dark, { z: 0.85 * scale, rx: H, n: 9 });
    k.cyl(0.17 * scale, 0.17 * scale, 0.2 * scale, C.metal, { z: 1.93 * scale, rx: H, n: 9 });
    k.box(0.3 * scale, 0.74 * scale, 0.28 * scale, C.main, { z: 2.18 * scale, y: -0.26 * scale, t: [0.8, 0.86] });
    k.plate([[0, 0.26], [0.64, 0.5], [1.12, 0.28], [1.02, -0.1], [1.34, -0.62], [0.64, -0.58], [0.08, -0.28]], 0.2, C.main, { x: 0.1 * scale, y: 0.26 * scale, z: 2.18 * scale, rz: -0.18 });
    k.plate([[0.56, 0.36], [1.0, 0.24], [0.92, -0.08], [1.2, -0.5], [0.68, -0.46], [0.36, -0.18]], 0.11, C.glow, { x: 0.14 * scale, y: 0.26 * scale, z: 2.3 * scale, rz: -0.18, glow: 0.85 });
    k.box(0.32 * scale, 0.56 * scale, 0.26 * scale, C.dark, { z: 2.18 * scale, y: -0.26 * scale });
    return;
  }
  if (style === 'saber') {
    k.cyl(0.15 * scale, 0.17 * scale, 0.9 * scale, C.dark, { z: 0.2 * scale, rx: H, n: 10 });
    k.box(0.36 * scale, 0.16 * scale, 0.24 * scale, C.sec, { z: 0.68 * scale });
    k.box(0.2 * scale, 0.2 * scale, 0.3 * scale, C.glow, { z: 0.84 * scale, glow: 0.85 });
    k.box(0.15 * scale, 0.2 * scale, 3.8 * scale, C.glow, { z: 2.95 * scale, t: [0.75, 0.95], glow: 0.95 });
    k.box(0.06 * scale, 0.07 * scale, 3.4 * scale, '#ffffff', { z: 2.9 * scale, glow: 0.6 });
    return;
  }
  const katana = style === 'katana', dark = style === 'dark';
  const L = katana ? 4.8 : 5.5;
  k.cyl(0.15 * scale, 0.17 * scale, (katana ? 1.5 : 1.1) * scale, C.dark, { z: 0.25 * scale, rx: H, n: 10 });
  k.box(katana ? 0.52 : 1.05, katana ? 0.18 : 0.34, 0.3 * scale, katana ? C.acc : C.sec, { z: 0.68 * scale });
  k.box(0.34 * scale, 0.32 * scale, 0.3 * scale, C.acc, { z: 0.68 * scale, y: 0.02 * scale });
  k.hull([[0.82 * scale, 0.24 * scale, 0.075 * scale, 0], [1.4 * scale, katana ? 0.34 : 0.46, 0.085 * scale, 0.02 * scale], [L * 0.72, 0.36 * scale, 0.065 * scale, 0.05 * scale], [L * 0.93, 0.2 * scale, 0.045 * scale, 0.1 * scale], [L, 0.015 * scale, 0.02 * scale, 0.12 * scale]], dark ? C.metal : C.acc2 === '#e8e3d4' ? C.main : '#dde2e6', { sq: 0.18, n: 10 });
  k.box(0.1 * scale, 0.17 * scale, (L - 1.6) * scale, C.acc, { z: (L / 2 + 0.8) * scale, y: 0.06 * scale });
  k.box(0.3 * scale, 0.2 * scale, 0.8 * scale, C.acc2, { z: 1.0 * scale });
  if (dark) k.box(0.24 * scale, 0.15 * scale, L * 0.8 * scale, C.eye, { z: L * 0.48 * scale, y: 0.05 * scale, glow: 0.5 });
}

function weapons(k, p) {
  const mono = monoOf(p), meleeNode = mono ? 'hawkR' : 'swordR', stowMelee = mono ? 'hawkStow' : 'swordStow';
  const C = p.colors;
  k.node('rifleR', 'handR', 0, -0.34, 0.3);
  rifleGeo(k, p, 1, mono ? 'zaku' : p.gear.rifle || 'beam');
  k.node(meleeNode, 'handR', 0, -0.36, 0.26);
  const meleeStyle = mono ? (p.gear.sword === 'greatsword' ? 'greatsword' : 'hawk') : p.gear.sword || 'saber';
  swordGeo(k, p, meleeStyle);
  k.node('rifleStow', 'pack', -0.72, 0.24, -0.36).rot(-1.3, 0.14, -0.36);
  rifleGeo(k, p, 0.86, mono ? 'zaku' : p.gear.rifle || 'beam');
  k.node(stowMelee, 'pack', 0.72, -0.1, -0.42).rot(-1.34, 0.2, -0.42);
  swordGeo(k, p, meleeStyle, 0.82);
  k.on('root');
  k.swap('rifleR', ['', 'light', 'heavy', 'dash', 'vent', 'skill', 'over', 'idle']);
  k.swap('rifleStow', ['melee']);
  k.swap(meleeNode, ['melee']);
  k.swap(stowMelee, ['', 'light', 'heavy', 'dash', 'vent', 'skill', 'over', 'idle']);
}

export function buildSeedMech(k, id) {
  const p = PROFILE[id]; if (!p) throw new Error('未知 SEED 机体 ' + id);
  const C = p.colors, mono = monoOf(p), extra = p.gear.extra || [];
  k.skeletal = true; k.motion = p.motion;
  body(k, p);
  for (const s of [1, -1]) (mono ? mLeg : gLeg)(k, p, s);
  for (const s of [1, -1]) (mono ? mArm : gArm)(k, p, s);
  k.on('root');
  if ((extra.includes('assault'))) {
    for (const s of [1, -1]) {
      k.on('leg' + (s > 0 ? 'L' : 'R')).box(1.4, 1.3, 1.5, C.metal, { x: s * 0.32, y: -0.9, z: 0.02, t: [0.86, 0.9], k: 0.18 });
      k.on('shin' + (s > 0 ? 'L' : 'R')).box(1.3, 1.0, 1.34, C.metal, { x: s * 0.16, y: -0.52, z: 0.05, t: [0.86, 0.88], k: 0.18 });
      k.on('shoulder' + (s > 0 ? 'L' : 'R')).box(0.44, 1.1, 1.5, C.metal, { x: s * 0.72, y: 0.3, z: 0.02, t: [0.75, 0.8], k: 0.16 });
    }
    k.on('chest').box(2.9, 0.9, 0.55, C.metal, { y: 0.88, z: 0.58, t: [0.86, 0.9], k: 0.14 });
    k.on('root');
  }
  if (extra.includes('railguns')) {
    for (const s of [1, -1]) k.on('hips').box(0.55, 0.52, 2.0, C.main, { x: s * 1.55, y: 0.24, z: -0.15, t: [0.82, 0.86], k: 0.14 }).cyl(0.14, 0.16, 1.7, C.metal, { x: s * 1.55, y: 0.3, z: 0.6, rx: H, n: 9 }).cyl(0.12, 0.12, 0.08, C.glow, { x: s * 1.55, y: 0.3, z: 1.46, rx: H, n: 8, glow: 0.75 });
    k.on('root');
  }
  pack(k, p);
  shieldOn(k, p);
  weapons(k, p);
  k.mz(0, 7.6, 4.8);
}
