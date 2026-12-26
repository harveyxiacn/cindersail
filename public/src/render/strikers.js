// 两台按公开拼装说明书结构重建的机体：完美突击（Grand Slam 装备型）与烈焰扎古幻影／勇士。
// 参考：manual.bandai-hobby.net/menus/detail/4490 与 /2599。全部由基本体拼成，每个可动关节都是独立节点（骨骼），没有引用说明书图片。
import { panel, grille, hose, H, sides } from './fittings.js';

// —— 配色（固定色，不随卷变化）——
const PS = {
  w: '#e9e7df', w2: '#cfd3d6', blue: '#24509b', blue2: '#18376f', red: '#c22f2a', red2: '#8b1d1d',
  yel: '#f0c330', grey: '#8d98a4', grey2: '#5c6774', dark: '#1a202b', joint: '#2b3543', green: '#445f39',
  green2: '#2d4428', eye: '#78f5c0', thr: '#6db8ff', missile: '#cf3b30', gold: '#d19a36', blade: '#dfe5ea', stone: '#b9c2cb', glow: '#9fe8ff',
};
const ZK = {
  g: '#586b3d', g2: '#6d8150', g3: '#3d4b2c', dark: '#1b2026', joint: '#2c333c', grey: '#7b848d', grey2: '#4a535d',
  white: '#dedbc9', cream: '#c9c5b1', orange: '#d27b2c', red: '#b3332a', eye: '#ff5b8b', thr: '#ff7466', blade: '#ff4f9a',
  steel: '#9aa3a8',
};

const mirror = (pts, s) => pts.map(([x, y]) => [x * s, y]);

// —— 完美突击 ——
function psLeg(k, s) {
  const n = s > 0 ? 'L' : 'R';
  k.node('leg' + n, 'hips', s * 1.06, -0.28, 0);
  k.ball(0.46, PS.joint).cyl(0.38, 0.38, 0.72, PS.grey2, { rz: H, n: 10 });
  k.strut([0, -0.35, 0], [0, -2.05, 0], 0.29, PS.joint, { r2: 0.24, n: 8 });
  // 大腿白甲与内侧蓝甲
  k.box(1.04, 1.62, 1.12, PS.w, { y: -1.06, z: 0.05, t: [0.82, 0.86], k: 0.16 });
  panel(k, [[-0.3, 0.7], [0.3, 0.7], [0.34, -0.2], [0.12, -0.6], [-0.22, -0.55]], 0.2, PS.blue, { x: s * 0.5, y: -0.92, z: 0.02, ry: s * H, flip: s < 0 });
  k.box(0.5, 0.55, 0.82, PS.grey2, { y: -1.72, z: 0.18, t: [0.9, 0.9] });
  if (k.fine) k.box(0.9, 0.16, 0.7, PS.w2, { y: -0.45, z: -0.12 });

  k.node('shin' + n, 'leg' + n, 0, -2.24, 0.04);
  k.cyl(0.43, 0.43, 0.92, PS.joint, { rz: H, n: 10 }).ball(0.5, PS.joint, { x: s * 0.36, z: 0.05 });
  k.strut([0, -0.2, 0], [0, -1.95, 0.02], 0.25, PS.joint, { r2: 0.2, n: 8 });
  // 小腿：上宽下窄，膝前白色护甲，侧裙蓝色
  k.box(1.18, 1.12, 1.2, PS.w, { y: -0.7, z: 0.02, t: [1.06, 1.06], k: 0.17 });
  k.box(0.98, 1.18, 1.06, PS.w, { y: -1.62, z: 0.05, t: [0.86, 0.86], k: 0.15 });
  panel(k, [[-0.5, 0.56], [0.5, 0.56], [0.44, 0.12], [0.2, -0.24], [-0.3, -0.24], [-0.48, 0.14]], 0.22, PS.w2, { y: -0.26, z: 0.56 });
  panel(k, [[-0.24, 0.26], [0.24, 0.26], [0.18, -0.08], [0, -0.22], [-0.18, -0.08]], 0.14, PS.blue, { y: -0.15, z: 0.69 });
  k.box(0.8, 0.32, 0.34, PS.blue, { y: -1.66, z: 0.62, t: [0.85, 0.8] });
  k.box(0.66, 0.2, 0.22, PS.grey, { y: -1.12, z: 0.78 });
  panel(k, [[-0.34, 0.6], [0.34, 0.6], [0.42, -0.72], [0, -0.96], [-0.38, -0.78]], 0.26, PS.blue, { x: s * 0.59, y: -0.9, z: 0.0, ry: s * H, flip: s < 0 }, 0.07);
  k.box(1.06, 0.14, 0.32, PS.grey2, { y: -2.12, z: -0.34 });
  if (k.fine) {
    k.cyl(0.24, 0.24, 0.1, PS.grey, { x: s * 0.5, y: -0.48, z: 0.12, rz: H, n: 10 });
    for (let i = 0; i < 3; i++) k.box(0.08, 0.34, 0.5, PS.grey2, { x: s * 0.58, y: -1.18 - i * 0.19, z: -0.16 });
    hose(k, [[s * 0.2, -1.98, -0.5], [s * 0.36, -1.82, -0.55], [s * 0.42, -1.5, -0.42]], 0.07);
  }

  k.node('foot' + n, 'shin' + n, 0, -2.22, 0.08);
  k.ball(0.36, PS.joint).box(0.96, 0.36, 1.5, PS.dark, { y: -0.28, z: 0.34, t: [0.86, 0.88], k: 0.16 });
  k.box(0.9, 0.34, 0.7, PS.w, { y: -0.05, z: 0.24, t: [0.78, 0.82] });
  k.box(0.72, 0.28, 0.38, PS.blue, { y: -0.08, z: -0.34, t: [0.84, 0.9] });
  k.box(1.04, 0.16, 0.92, PS.red, { y: -0.48, z: 0.18 });
  k.box(0.84, 0.14, 0.34, PS.red, { y: -0.4, z: -0.48 });
  k.node('toe' + n, 'foot' + n, 0, -0.3, 0.85);
  k.box(1.02, 0.34, 0.72, PS.w, { y: 0.0, z: 0.3, t: [0.74, 0.7], k: 0.14 });
  k.box(0.98, 0.16, 0.66, PS.red, { y: -0.23, z: 0.28, t: [0.82, 0.8] });
  if (k.fine) k.box(0.55, 0.09, 0.08, PS.grey, { y: 0.1, z: 0.58 });
}

function psArm(k, s) {
  const n = s > 0 ? 'L' : 'R';
  k.node('shoulder' + n, 'chest', s * 2.2, 1.72, 0.05);
  k.ball(0.48, PS.joint);
  // 肩甲：白底蓝边，向外倾斜
  k.box(1.22, 1.12, 1.46, PS.w, { x: s * 0.26, y: 0.16, z: 0.02, t: [0.72, 0.78], rz: s * -0.14, k: 0.2 });
  panel(k, [[-0.52, 0.28], [0.52, 0.28], [0.42, -0.42], [0, -0.56], [-0.44, -0.4]], 0.2, PS.blue, { x: s * 0.3, y: 0.42, z: 0.4, rz: s * -0.14 });
  panel(k, [[-0.42, 0.34], [0.42, 0.34], [0.36, -0.3], [0, -0.44], [-0.36, -0.3]], 0.16, PS.w, { x: s * 0.34, y: 0.28, z: 0.72, rz: s * -0.14 });
  if (k.fine) {
    k.box(0.7, 0.12, 0.12, PS.yel, { x: s * 0.34, y: 0.58, z: 0.74, rz: s * -0.14 });
    for (let i = 0; i < 2; i++) k.box(0.07, 0.3, 0.38, PS.grey2, { x: s * 0.62, y: 0.02 - i * 0.26, z: -0.4 });
  }

  k.node('arm' + n, 'shoulder' + n, 0, -0.08, 0);
  k.ball(0.38, PS.joint).strut([0, -0.2, 0], [0, -1.62, 0], 0.27, PS.joint, { r2: 0.23, n: 8 });
  k.box(0.94, 1.28, 1.02, PS.w, { y: -0.92, z: 0.03, t: [0.86, 0.88], k: 0.15 });
  k.box(0.8, 0.2, 0.9, PS.blue, { y: -1.48, z: 0.04 });
  if (k.fine) {
    k.box(0.34, 0.6, 0.12, PS.w2, { x: s * 0.48, y: -0.98, z: 0.06 });
    k.cyl(0.1, 0.1, 0.1, PS.grey, { x: 0.48 * s, y: -0.94, z: 0.05, rz: H, n: 6 });
  }

  k.node('fore' + n, 'arm' + n, 0, -1.7, 0);
  k.ball(0.36, PS.joint).cyl(0.3, 0.3, 0.74, PS.grey2, { rz: H, n: 10 });
  k.strut([0, -0.1, 0], [0, -1.5, 0], 0.23, PS.joint, { r2: 0.2, n: 8 });
  k.box(1.02, 1.36, 1.1, PS.w, { y: -0.88, z: 0.02, t: [0.86, 0.9], k: 0.15 });
  k.box(0.94, 0.24, 1.04, PS.blue, { y: -1.38, z: 0.02 });
  k.box(0.7, 0.46, 0.16, PS.w2, { y: -0.86, z: 0.57 });
  if (k.fine) {
    k.cyl(0.11, 0.11, 0.14, PS.grey, { x: s * 0.52, y: -0.92, z: 0.02, rz: H, n: 6 });
    for (let i = 0; i < 2; i++) k.box(0.08, 0.36, 0.22, PS.grey2, { x: s * 0.48, y: -1.08, z: -0.28 - i * 0.12 });
  }

  k.node('hand' + n, 'fore' + n, 0, -1.72, 0.02);
  k.ball(0.26, PS.joint).box(0.56, 0.48, 0.62, PS.dark, { y: -0.18, z: 0.08, t: [0.9, 0.9], k: 0.1 });
  for (let i = 0; i < 3; i++) k.box(0.16, 0.34, 0.2, PS.grey2, { x: (i - 1) * 0.18, y: -0.5, z: 0.26, rx: 0.25 });
  k.box(0.18, 0.34, 0.22, PS.grey2, { x: s * 0.3, y: -0.34, z: 0.12, rz: s * 0.35 });
}

function psRifleGeometry(k, scale = 1) {
  k.box(0.4 * scale, 0.5 * scale, 1.42 * scale, PS.dark, { z: 1.12 * scale, y: 0.12 * scale, t: [0.9, 0.88], k: 0.12 });
  k.box(0.3 * scale, 0.42 * scale, 0.66 * scale, PS.grey2, { z: 0.1 * scale, y: 0.02 * scale });
  k.box(0.3 * scale, 0.5 * scale, 0.28 * scale, PS.dark, { z: 0.28 * scale, y: -0.3 * scale, rx: 0.22 });
  k.cyl(0.14 * scale, 0.13 * scale, 2.5 * scale, PS.grey, { z: 2.78 * scale, y: 0.14 * scale, rx: H, n: 9 });
  k.cyl(0.2 * scale, 0.17 * scale, 0.42 * scale, PS.dark, { z: 4.1 * scale, y: 0.14 * scale, rx: H, n: 9 });
  k.cyl(0.09 * scale, 0.09 * scale, 0.1 * scale, PS.eye, { z: 4.32 * scale, y: 0.14 * scale, rx: H, n: 8, glow: 0.7 });
  k.box(0.24 * scale, 0.26 * scale, 0.9 * scale, PS.blue, { z: 1.12 * scale, y: 0.5 * scale, t: [0.88, 0.9] });
  k.box(0.18 * scale, 0.18 * scale, 0.5 * scale, PS.w, { z: 0.98 * scale, y: 0.68 * scale });
  k.box(0.34 * scale, 0.16 * scale, 0.7 * scale, PS.blue, { z: 1.42 * scale, y: 0.18 * scale });
  if (k.fine) {
    k.cyl(0.09 * scale, 0.09 * scale, 0.08 * scale, PS.grey, { z: 4.16 * scale, y: 0.14 * scale, rx: H, n: 8 });
    for (let i = 0; i < 3; i++) k.box(0.22 * scale, 0.08 * scale, 0.08 * scale, PS.grey2, { z: 1.5 * scale + i * 0.22 * scale, y: -0.16 * scale });
  }
}

function psSwordGeometry(k, scale = 1, col = PS.blade) {
  // 握柄沿 +Z，单手大剑
  k.cyl(0.16 * scale, 0.18 * scale, 1.0 * scale, PS.dark, { z: 0.15 * scale, rx: H, n: 10 });
  k.cyl(0.2 * scale, 0.2 * scale, 0.16 * scale, PS.grey, { z: -0.32 * scale, rx: H, n: 10 });
  k.box(1.08 * scale, 0.34 * scale, 0.3 * scale, PS.blue, { z: 0.68 * scale, y: 0.02 * scale, t: [0.86, 0.9], k: 0.08 });
  k.box(0.92 * scale, 0.22 * scale, 0.18 * scale, PS.w, { z: 0.6 * scale, y: 0.02 * scale });
  k.box(0.32 * scale, 0.42 * scale, 0.34 * scale, PS.red, { z: 0.68 * scale, y: 0.02 * scale });
  k.hull([
    [0.78 * scale, 0.3 * scale, 0.075 * scale, 0],
    [1.5 * scale, 0.46 * scale, 0.085 * scale, 0.02 * scale],
    [4.1 * scale, 0.38 * scale, 0.07 * scale, 0.06 * scale],
    [5.25 * scale, 0.22 * scale, 0.045 * scale, 0.1 * scale],
    [5.95 * scale, 0.015 * scale, 0.02 * scale, 0.12 * scale],
  ], col, { sq: 0.18, n: 10 });
  k.box(0.11 * scale, 0.17 * scale, 3.5 * scale, PS.blue, { z: 3.25 * scale, y: 0.06 * scale, rx: 0.01 });
  k.box(0.2 * scale, 0.19 * scale, 0.66 * scale, PS.gold, { z: 0.92 * scale, y: 0.02 * scale });
  k.box(0.66, 0.18, 1.35, PS.stone, { z: 1.9 * scale, y: -0.06 * scale });
  if (k.fine) {
    for (let i = 0; i < 4; i++) k.box(0.07 * scale, 0.09 * scale, 0.22 * scale, PS.grey2, { z: (1.5 + i * 0.9) * scale, y: 0.15 * scale });
    k.box(0.5 * scale, 0.05 * scale, 0.5 * scale, PS.glow, { z: 0.72 * scale, y: 0.19 * scale, glow: 0.35 });
  }
}

function psWing(k, s, name, parent, big, at = [0, 0, 0]) {
  const pts = big
    ? [[0.12, 0.22], [1.15, 0.92], [3.92, 1.62], [4.72, 1.34], [4.2, 0.5], [2.55, -0.08], [0.62, -0.34], [0.1, -0.16]]
    : [[0.06, 0.12], [0.95, 0.44], [2.95, 0.26], [3.2, -0.02], [2.62, -0.44], [0.55, -0.36]];
  k.node(name, parent, ...at);
  k.rot(big ? 0 : 0.16, s * 0.24, 0);
  k.plate(mirror(pts, s), big ? 0.16 : 0.12, PS.w, { rx: 0, ry: 0 });
  const inner = big
    ? [[0.55, 0.32], [1.42, 0.84], [3.62, 1.36], [4.18, 1.18], [3.7, 0.62], [2.2, 0.14], [0.95, 0.02]]
    : [[0.28, 0.15], [0.95, 0.33], [2.35, 0.16], [2.5, 0.02], [1.85, -0.22], [0.56, -0.19]];
  k.plate(mirror(inner, s), 0.08, PS.blue, { z: 0.1 });
  k.plate(mirror(inner.map(([x, y]) => [x * 0.72 + 0.18, y * 0.7 - 0.02]), s), 0.05, PS.w2, { z: 0.15 });
  k.box(0.22, 0.22, 0.24, PS.dark, { x: s * 0.14, y: 0, z: -0.02 });
  if (big) {
    k.box(0.16, 0.12, 1.3, PS.blue2, { x: s * 2.4, y: 0.22, z: -0.04, rz: s * 0.22 });
    k.box(0.36, 0.16, 0.22, PS.yel, { x: s * 4.35, y: 1.16, z: 0.02, rz: s * 0.24 });
  }
  if (k.fine) {
    for (let i = 0; i < 4; i++) k.box(0.05, 0.48 - i * 0.05, 0.1, PS.grey, { x: s * (1.8 + i * 0.6), y: 0.72 - i * 0.08, z: 0.14, rz: s * 0.28 });
  }
}

function psBackpack(k) {
  k.node('pack', 'chest', 0, 1.45, -0.98);
  k.box(1.22, 1.32, 0.58, PS.dark, { y: 0.1, z: 0.04, t: [0.86, 0.9], k: 0.14 });
  k.box(0.96, 0.36, 0.62, PS.blue, { y: 0.72, z: 0.02, t: [0.84, 0.9] });
  k.box(0.62, 0.42, 0.2, PS.w, { y: 0.64, z: 0.34 });
  for (const s of [1, -1]) {
    k.cyl(0.25, 0.3, 0.5, PS.grey2, { x: s * 0.34, y: -0.48, z: -0.36, rx: H, n: 10 });
    k.cyl(0.19, 0.19, 0.08, PS.thr, { x: s * 0.34, y: -0.5, z: -0.63, rx: H, n: 10, glow: 0.85 });
    k.box(0.24, 0.8, 0.24, PS.blue2, { x: s * 0.6, y: 0.14, z: -0.1 });
  }
  for (const [s, n] of sides) k.node('wingRoot' + n, 'pack', s * 0.58, 0.5, -0.16).rot(0, -s * 0.1, 0);
  psWing(k, 1, 'wingL', 'wingRootL', true); psWing(k, -1, 'wingR', 'wingRootR', true);
  psWing(k, 1, 'wingL2', 'wingL', false, [0.42, -0.2, 0.04]); psWing(k, -1, 'wingR2', 'wingR', false, [-0.42, -0.2, 0.04]);
  k.on('pack');
  k.cyl(0.13, 0.18, 0.65, PS.grey, { x: 0.25, y: 1.02, z: 0.08, n: 6 });
  k.cyl(0.1, 0.1, 0.12, PS.red, { x: 0.25, y: 1.38, z: 0.08, n: 6 });
  k.hinge('wingL', 'z', -0.68, 0.26); k.hinge('wingR', 'z', 0.68, -0.26);
  k.hinge('wingL2', 'z', -0.42, 0.18); k.hinge('wingR2', 'z', 0.42, -0.18);
}

function psShoulderWeapons(k) {
  // 左肩：绿色 8 联装飞弹荚
  k.node('launcher', 'chest', 2.02, 2.42, -0.42);
  k.rot(-0.06, 0.05, 0.03);
  k.box(1.42, 1.16, 1.82, PS.green, { x: 0.18, y: 0.02, z: 0, t: [0.88, 0.9], k: 0.2 });
  k.box(1.5, 0.24, 1.9, PS.green2, { x: 0.18, y: -0.52, z: 0 });
  k.box(1.26, 0.18, 1.72, PS.green2, { x: 0.18, y: 0.6, z: 0 });
  panel(k, [[-0.55, 0.46], [0.55, 0.46], [0.5, -0.42], [-0.5, -0.42]], 0.16, PS.green2, { x: 0.18, y: 0.02, z: -0.92, ry: Math.PI });
  for (const x of [-0.34, 0.34]) for (const y of [-0.34, 0, 0.34]) {
    k.cyl(0.2, 0.2, 0.22, PS.dark, { x: x + 0.18, y, z: 0.92, rx: H, n: 9 });
    k.cyl(0.14, 0.14, 0.1, PS.missile, { x: x + 0.18, y, z: 1.03, rx: H, n: 8, glow: 0.3 });
  }
  k.box(0.5, 0.16, 0.12, PS.w, { x: 0.18, y: 0.6, z: 0.92 });
  k.box(0.34, 0.26, 0.16, PS.yel, { x: 0.86, y: 0.4, z: 0.3, rz: 0.2 });
  if (k.fine) {
    k.cyl(0.12, 0.12, 0.12, PS.grey, { x: 0.9, y: -0.1, z: 0.55, rz: H, n: 8 });
    grille(k, 0.18, 0.18, -0.95, 0.7, 0.55, 4, -1);
  }

  // 右肩：Agni 脉冲炮（绿色炮身，长炮管）
  k.node('cannon', 'chest', -2.05, 2.36, -0.45);
  k.rot(-0.22, -0.05, 0);
  k.box(0.8, 0.76, 2.1, PS.green, { y: 0.06, z: 0.56, t: [0.88, 0.86], k: 0.18 });
  k.box(0.9, 0.26, 1.74, PS.green2, { y: 0.48, z: 0.46, t: [0.78, 0.86] });
  k.box(0.24, 0.8, 1.1, PS.w, { x: -0.38, y: 0.1, z: 0.6 });
  k.box(0.24, 0.62, 0.8, PS.w2, { x: 0.34, y: 0.08, z: 0.5 });
  k.cyl(0.24, 0.28, 3.3, PS.grey, { y: 0.12, z: 2.72, rx: H, n: 12 });
  k.cyl(0.34, 0.34, 0.72, PS.green2, { y: 0.12, z: 1.94, rx: H, n: 12 });
  k.cyl(0.38, 0.3, 0.62, PS.dark, { y: 0.12, z: 4.38, rx: H, n: 12 });
  k.cyl(0.24, 0.24, 0.06, PS.thr, { y: 0.12, z: 4.7, rx: H, n: 12, glow: 0.8 });
  k.box(0.36, 0.2, 1.2, PS.green, { y: 0.16, z: -0.28 });
  k.box(0.5, 0.32, 0.9, PS.green2, { y: 0.66, z: 0.72 });
  if (k.fine) {
    k.cyl(0.06, 0.06, 1.26, PS.grey2, { x: 0.28, y: 0.8, z: 1.1, rx: H, n: 6 });
    for (let i = 0; i < 3; i++) k.box(0.05, 0.28, 0.42, PS.green2, { x: 0.26, y: -0.2 - i * 0.14, z: 0.5 });
  }
}

function psShield(k) {
  k.node('shield', 'foreL', 0.52, -0.86, 0.28);
  k.rot(0.02, 0.24, 0.06);
  k.plate([[0, 1.62], [0.92, 1.05], [1.16, 0.12], [0.88, -1.28], [0.34, -1.72], [-0.34, -1.72], [-0.88, -1.28], [-1.16, 0.12], [-0.92, 1.05]], 0.22, PS.w);
  k.plate([[0, 1.26], [0.68, 0.82], [0.86, 0.08], [0.64, -0.95], [0.22, -1.34], [-0.22, -1.34], [-0.64, -0.95], [-0.86, 0.08], [-0.68, 0.82]], 0.1, PS.blue, { z: 0.13 });
  k.plate([[0, 0.92], [0.4, 0.58], [0.5, 0.04], [0.24, -0.2], [-0.24, -0.2], [-0.5, 0.04], [-0.4, 0.58]], 0.08, PS.red, { z: 0.18 });
  k.box(0.26, 1.55, 0.08, PS.w, { z: 0.24, y: 0.06 });
  k.box(0.92, 0.26, 0.08, PS.w, { z: 0.24, y: 0.18 });
  k.box(0.16, 1.48, 0.1, PS.grey2, { z: -0.13, y: 0.04 });
  if (k.fine) {
    k.box(0.68, 0.1, 0.1, PS.yel, { z: 0.14, y: 0.94 });
    k.cyl(0.08, 0.08, 0.12, PS.grey, { x: 0.72, y: 0.42, z: 0.12, rz: H, n: 8 });
    for (let i = 0; i < 4; i++) k.box(0.06, 0.5, 0.06, PS.grey2, { x: -0.86 + i * 0.04, y: -0.5 - i * 0.2, z: -0.04, rz: 0.2 });
  }
}

function perfectStrike(k) {
  k.skeletal = true;
  k.node('hips', 'root', 0, 5.35, 0);
  k.box(1.95, 0.86, 1.42, PS.dark, { y: 0.08, t: [0.9, 0.92], k: 0.16 });
  k.cyl(0.78, 0.86, 0.56, PS.grey2, { y: 0.42, n: 12 });
  k.box(2.72, 0.42, 1.54, PS.w, { y: 0.42, t: [0.92, 0.94], k: 0.14 });
  k.box(0.72, 0.72, 0.34, PS.red, { y: 0.08, z: 0.66, t: [0.72, 0.86] });
  k.box(0.44, 0.34, 0.2, PS.w, { y: -0.06, z: 0.78, t: [0.7, 0.8] });
  for (const s of [1, -1]) {
    k.node('skirt' + (s > 0 ? 'L' : 'R'), 'hips', s * 1.18, 0.16, 0.34);
    panel(k, [[-0.34, 0.5], [0.4, 0.46], [0.5, -0.72], [0.14, -1.54], [-0.28, -1.4], [-0.44, -0.52]], 0.26, PS.w,
      { x: s * 0.05, y: -0.2, z: 0, ry: s * (H * 0.8), rz: s * -0.08, flip: s < 0 }, 0.07);
    panel(k, [[-0.1, 0.36], [0.12, 0.33], [0.13, -0.34], [0.04, -0.56], [-0.08, -0.5], [-0.11, -0.3]], 0.08, PS.blue,
      { x: s * 0.19, y: -0.46, z: 0.045, ry: s * (H * 0.8), rz: s * -0.08, flip: s < 0 }, 0.025);
    k.node('skirtF' + (s > 0 ? 'L' : 'R'), 'hips', s * 0.62, 0.1, 0.78);
    panel(k, [[-0.38, 0.05], [0.38, 0.05], [0.42, -0.86], [0.12, -1.5], [-0.28, -1.36], [-0.42, -0.72]], 0.26, PS.w,
      { z: 0.04, y: -0.36, rx: -0.03, flip: s < 0 }, 0.07);
    k.box(0.46, 0.16, 0.08, PS.blue, { y: -0.85, z: 0.17 });
    k.box(0.24, 0.44, 0.1, PS.yel, { y: -1.22, z: 0.16 });
  }
  k.node('skirtB', 'hips', 0, 0.12, -0.78).rot(0, Math.PI, 0);
  panel(k, [[-0.72, 0.05], [0.72, 0.05], [0.62, -1.1], [0.26, -1.62], [-0.26, -1.62], [-0.62, -1.1]], 0.28, PS.w, { y: -0.34 }, 0.07);
  k.box(0.5, 0.16, 0.09, PS.blue, { y: -0.86, z: 0.17 });
  k.on('hips');

  // 腰腹与胸腔：腰是一节，胸腔可以独立扭转
  k.node('torso', 'hips', 0, 0.48, 0);
  k.cyl(0.58, 0.68, 0.72, PS.joint, { y: 0.08, n: 12 });
  k.box(1.38, 0.86, 1.16, PS.red, { y: 0.42, z: 0.04, t: [0.88, 0.9], k: 0.14 });
  for (const s of [1, -1]) {
    k.box(0.3, 0.62, 1.02, PS.w, { x: s * 0.66, y: 0.42, z: 0.03, t: [0.85, 0.9] });
    k.box(0.12, 0.42, 0.32, PS.yel, { x: s * 0.66, y: 0.46, z: 0.6 });
  }
  k.node('chest', 'torso', 0, 1.38, 0);
  k.box(1.52, 1.26, 1.3, PS.joint, { y: 0.86, z: 0.02, t: [0.92, 0.94] });
  for (const s of [1, -1]) {
    // 蓝色胸甲、白色领口、黄色散热口
    k.box(1.56, 1.44, 1.72, PS.blue, { x: s * 0.9, y: 1.02, z: 0.1, t: [0.88, 0.86], rz: s * -0.035, k: 0.22 });
    panel(k, [[-0.68, 0.54], [0.72, 0.5], [0.78, 0.12], [0.34, -0.5], [-0.46, -0.56], [-0.74, -0.14]], 0.22, PS.blue2,
      { x: s * 0.92, y: 0.98, z: 0.94, rz: s * -0.035, flip: s < 0 }, 0.07);
    k.box(1.42, 0.36, 1.4, PS.w, { x: s * 0.92, y: 1.92, z: 0.1, t: [0.8, 0.86], rz: s * 0.12, k: 0.16 });
    panel(k, [[-0.34, 0.34], [0.38, 0.32], [0.42, -0.02], [0.16, -0.36], [-0.24, -0.34], [-0.4, 0.0]], 0.14, PS.yel,
      { x: s * 0.86, y: 0.46, z: 1.08, flip: s < 0 }, 0.035);
    k.box(0.36, 0.75, 0.22, PS.grey2, { x: s * 1.52, y: 0.94, z: 0.34, t: [0.86, 0.9] });
    grille(k, s * 1.54, 0.94, 0.49, 0.3, 0.52, 4);
    if (k.fine) {
      k.box(0.08, 0.6, 0.8, PS.blue2, { x: s * 1.62, y: 1.0, z: 0.06, rz: s * -0.05 });
      k.cyl(0.08, 0.08, 0.1, PS.grey, { x: s * 0.44, y: 1.68, z: 0.88, rx: H, n: 8 });
    }
  }
  // 胸口中央驾驶舱与白色散热片
  k.box(0.8, 1.04, 0.34, PS.red, { y: 0.9, z: 0.83, t: [0.86, 0.9], k: 0.12 });
  k.box(0.5, 0.66, 0.18, PS.w, { y: 0.88, z: 1.0, t: [0.8, 0.86] });
  k.box(0.28, 0.27, 0.12, PS.yel, { y: 0.92, z: 1.1 });
  k.box(1.02, 0.42, 1.3, PS.dark, { y: 2.28, z: 0.04, t: [0.84, 0.9] });
  k.cyl(0.36, 0.42, 0.5, PS.grey2, { y: 2.46, n: 12 });
  // 颈部与头盔
  k.node('head', 'chest', 0, 2.78, 0.14);
  k.cyl(0.24, 0.31, 0.46, PS.joint, { y: 0.02, n: 10 });
  k.lathe([[0, 0.18], [0.5, 0.26], [0.75, 0.72], [0.69, 1.24], [0.45, 1.52], [0, 1.6]], PS.w, { n: 14 });
  k.box(0.92, 0.56, 0.5, PS.w, { y: 0.9, z: 0.36, t: [0.8, 0.86], k: 0.14 });
  k.box(0.76, 0.22, 0.26, PS.dark, { y: 1.02, z: 0.58 });
  k.box(0.6, 0.1, 0.1, PS.eye, { y: 1.03, z: 0.68, glow: 0.95 });
  k.box(0.3, 0.28, 0.28, PS.red, { y: 0.66, z: 0.58, t: [0.72, 0.8], k: 0.08 });
  k.box(0.12, 0.14, 0.14, PS.grey2, { x: 0.2, y: 0.64, z: 0.66 });
  k.box(0.12, 0.14, 0.14, PS.grey2, { x: -0.2, y: 0.64, z: 0.66 });
  // 白色面甲与红色下巴
  for (const s of [1, -1]) {
    k.box(0.22, 0.58, 0.46, PS.w, { x: s * 0.48, y: 0.92, z: 0.3, t: [0.8, 0.85] });
    k.cyl(0.1, 0.1, 0.34, PS.grey, { x: s * 0.57, y: 1.0, z: 0.44, rz: s * 0.1, n: 6 });
    k.box(0.26, 0.22, 0.24, PS.blue, { x: s * 0.72, y: 0.92, z: 0.1, t: [0.85, 0.9] });
    // 黄色 V 形天线
    k.plate(mirror([[0, 0], [0.25, 0.03], [1.25, 0.58], [1.42, 0.86], [0.96, 0.66], [0.17, 0.25], [0, 0.17]], s), 0.09, PS.yel,
      { x: s * 0.12, y: 1.36, z: 0.54, rz: s * 0.02 });
    k.box(0.64, 0.12, 0.35, PS.w, { x: s * 0.06, y: 1.55, z: 0.3, rz: s * 0.1, t: [0.85, 0.8] });
  }
  k.box(0.32, 0.3, 0.22, PS.red, { y: 1.5, z: 0.55, t: [0.78, 0.85] });
  k.box(0.21, 0.17, 0.12, PS.yel, { y: 1.54, z: 0.68 });
  k.box(0.52, 0.14, 0.44, PS.w, { y: 1.72, z: 0.14, t: [0.82, 0.84] });
  k.box(0.24, 0.12, 0.4, PS.red, { y: 1.68, z: 0.24 });
  if (k.fine) {
    grille(k, 0, 0.98, 0.64, 0.36, 0.16, 2);
    for (let i = 0; i < 2; i++) k.box(0.06, 0.22, 0.16, PS.grey2, { x: 0.53 * (i ? 1 : -1), y: 1.2, z: -0.1 });
  }

  for (const s of [1, -1]) psArm(k, s);
  psBackpack(k);
  psShoulderWeapons(k);
  psShield(k);

  // 右手：平时持光束步枪，近战时换成大剑；另一把收在背后
  k.node('rifleR', 'handR', 0, -0.34, 0.3);
  psRifleGeometry(k);
  k.node('swordR', 'handR', 0, -0.36, 0.26);
  psSwordGeometry(k, 1.0);
  k.node('swordStow', 'pack', -0.18, 0.16, -0.42).rot(-1.06, 0.12, -0.68);
  psSwordGeometry(k, 0.92, PS.w);
  k.node('rifleStow', 'pack', 0.72, 0.28, -0.38).rot(-1.28, 0.12, -0.32);
  psRifleGeometry(k, 0.86);
  k.on('root');
  // 默认持枪；近战动作出现时拔剑、把枪收回背后
  k.swap('rifleR', ['', 'light', 'heavy', 'dash', 'vent', 'skill', 'over', 'idle']);
  k.swap('rifleStow', ['melee']);
  k.swap('swordR', ['melee']);
  k.swap('swordStow', ['', 'light', 'heavy', 'dash', 'vent', 'skill', 'over', 'idle']);
  for (const s of [1, -1]) psLeg(k, s);
  k.mz(0, 7.6, 4.8);
  k.motion = 'perfect';
}

// —— 烈焰扎古幻影／勇士 ——
function zkLeg(k, s) {
  const n = s > 0 ? 'L' : 'R';
  k.node('leg' + n, 'hips', s * 1.04, -0.22, 0);
  k.ball(0.5, ZK.joint).cyl(0.36, 0.36, 0.86, ZK.grey2, { rz: H, n: 9 });
  k.strut([0, -0.35, 0], [0, -2.02, 0], 0.31, ZK.joint, { r2: 0.26, n: 8 });
  k.box(1.1, 1.5, 1.16, ZK.g, { y: -1.02, z: 0.03, t: [0.9, 0.92], k: 0.19 });
  panel(k, [[-0.36, 0.56], [0.38, 0.56], [0.46, 0.06], [0.22, -0.5], [-0.24, -0.46], [-0.44, 0.06]], 0.2, ZK.g2, { y: -0.92, z: 0.63 }, 0.06);
  k.box(0.64, 0.16, 0.72, ZK.g3, { y: -0.34, z: -0.06 });

  k.node('shin' + n, 'leg' + n, 0, -2.2, 0.04);
  k.ball(0.44, ZK.joint).cyl(0.4, 0.4, 1.0, ZK.joint, { rz: H, n: 9 });
  k.strut([0, -0.2, 0], [0, -1.96, 0], 0.26, ZK.joint, { r2: 0.22, n: 8 });
  // 扎古标志性的喇叭形小腿
  k.box(1.2, 1.0, 1.2, ZK.g, { y: -0.64, z: 0.02, t: [0.98, 1.0], k: 0.18 });
  k.box(1.18, 0.72, 1.16, ZK.g, { y: -1.38, z: 0.03, t: [1.08, 1.1], k: 0.18 });
  k.box(1.26, 0.9, 1.18, ZK.g, { y: -1.56, z: 0.03, t: [1.12, 1.12], k: 0.18 });
  k.box(1.32, 0.2, 1.26, ZK.white, { y: -2.02, z: 0.03, t: [0.92, 0.94], k: 0.08 });
  panel(k, [[-0.42, 0.54], [0.42, 0.54], [0.48, 0.16], [0.24, -0.3], [-0.28, -0.3], [-0.46, 0.14]], 0.24, ZK.g2, { y: -0.28, z: 0.58 }, 0.07);
  k.box(0.52, 0.28, 0.2, ZK.orange, { y: -0.82, z: 0.66 });
  panel(k, [[-0.36, 0.56], [0.36, 0.56], [0.44, -0.74], [0.16, -0.98], [-0.3, -0.86], [-0.42, -0.2]], 0.24, ZK.g3, { x: s * 0.64, y: -1.18, z: 0.0, ry: s * H, flip: s < 0 }, 0.07);
  k.box(1.06, 0.16, 0.42, ZK.dark, { y: -2.08, z: -0.32 });
  if (k.fine) {
    for (let i = 0; i < 3; i++) k.box(0.07, 0.3, 0.34, ZK.g3, { x: s * 0.66, y: -1.08 - i * 0.2, z: -0.2 });
    k.cyl(0.13, 0.13, 0.12, ZK.steel, { x: s * 0.58, y: -0.38, z: 0.18, rz: H, n: 8 });
    k.box(0.62, 0.09, 0.08, ZK.white, { y: -1.2, z: 0.74 });
  }

  k.node('foot' + n, 'shin' + n, 0, -2.24, 0.08);
  k.ball(0.38, ZK.joint);
  k.box(1.0, 0.42, 1.5, ZK.dark, { y: -0.34, z: 0.34, t: [0.88, 0.9], k: 0.16 });
  k.box(1.06, 0.42, 1.05, ZK.g, { y: -0.06, z: 0.1, t: [0.82, 0.86], k: 0.17 });
  k.box(0.82, 0.26, 0.34, ZK.white, { y: -0.13, z: -0.36, t: [0.86, 0.9] });
  k.box(0.68, 0.22, 0.22, ZK.g3, { y: 0.14, z: -0.28 });
  k.node('toe' + n, 'foot' + n, 0, -0.34, 0.84);
  k.box(0.98, 0.38, 0.82, ZK.g, { y: 0.02, z: 0.3, t: [0.76, 0.72], k: 0.15 });
  k.box(0.92, 0.16, 0.74, ZK.dark, { y: -0.24, z: 0.28, t: [0.82, 0.8] });
  k.box(0.4, 0.12, 0.16, ZK.orange, { y: 0.18, z: 0.52 });
  if (k.fine) k.box(0.5, 0.08, 0.08, ZK.steel, { y: 0.12, z: 0.64 });
}

function zkArm(k, s) {
  const n = s > 0 ? 'L' : 'R';
  k.node('shoulder' + n, 'chest', s * 2.12, 1.66, 0.02);
  k.ball(0.5, ZK.joint);
  if (s > 0) {
    // 左肩：巨大的带刺肩盾，白边橄榄绿
    k.box(2.05, 2.55, 2.25, ZK.g, { x: 0.62, y: 0.72, z: 0.02, t: [0.78, 0.84], rz: -0.06, k: 0.34 });
    k.box(2.18, 0.3, 2.36, ZK.white, { x: 0.6, y: 1.9, z: 0.02, t: [0.78, 0.84], rz: -0.06, k: 0.1 });
    k.plate([[-1.12, 0.54], [0.48, 0.54], [0.35, -0.62], [-0.66, -0.88], [-1.22, -0.3]], 0.2, ZK.white, { x: 0.62, y: 0.9, z: 1.13, rz: -0.04 });
    k.plate([[-0.96, 0.42], [0.34, 0.42], [0.2, -0.5], [-0.62, -0.72], [-1.04, -0.28]], 0.12, ZK.g2, { x: 0.62, y: 0.9, z: 1.24, rz: -0.04 });
    for (let i = 0; i < 3; i++) {
      const x = 0.08 + i * 0.58, y = 2.0 + (i === 1 ? 0.1 : 0);
      k.cyl(0.03, 0.34, 0.64, i === 1 ? ZK.g2 : ZK.g, { x, y, z: 0.36, rx: 0.16, rz: -0.08, n: 9 });
      k.cyl(0.045, 0.13, 0.14, ZK.g3, { x, y: y + 0.34, z: 0.43, rx: 0.16, rz: -0.08, n: 9 });
    }
    k.box(0.34, 0.22, 1.5, ZK.g3, { x: 1.48, y: 0.5, z: 0, t: [0.8, 0.86] });
    if (k.fine) {
      k.box(1.4, 0.11, 0.14, ZK.orange, { x: 0.62, y: 1.48, z: 1.14 });
      k.cyl(0.11, 0.11, 0.16, ZK.steel, { x: 1.24, y: 1.2, z: 1.05, rx: H, n: 8 });
      for (let i = 0; i < 3; i++) k.box(0.07, 0.34, 0.34, ZK.g3, { x: 1.32, y: 0.2 - i * 0.24, z: -0.62 });
    }
  } else {
    // 右肩：圆润的扎古肩甲
    k.box(1.5, 1.5, 1.6, ZK.g, { x: -0.22, y: 0.26, z: 0.02, t: [0.74, 0.78], rz: s * -0.16, k: 0.3 });
    k.box(1.44, 0.24, 1.68, ZK.white, { x: -0.22, y: 0.94, z: 0.02, t: [0.76, 0.8], rz: s * -0.16, k: 0.1 });
    panel(k, [[-0.46, 0.42], [0.48, 0.42], [0.42, -0.34], [0, -0.52], [-0.42, -0.38]], 0.2, ZK.g2, { x: -0.3, y: 0.34, z: 0.62, rz: s * -0.1 });
    k.cyl(0.03, 0.25, 0.48, ZK.g2, { x: -0.62, y: 1.0, z: 0.2, rx: 0.2, rz: -0.34, n: 8 });
    if (k.fine) k.box(0.9, 0.1, 0.12, ZK.orange, { x: -0.24, y: 0.52, z: 0.72, rz: s * -0.1 });
  }

  k.node('arm' + n, 'shoulder' + n, 0, -0.08, 0);
  k.ball(0.38, ZK.joint).strut([0, -0.2, 0], [0, -1.62, 0], 0.28, ZK.joint, { r2: 0.24, n: 8 });
  k.box(0.98, 1.26, 1.06, ZK.g, { y: -0.92, z: 0.03, t: [0.87, 0.9], k: 0.16 });
  k.box(0.84, 0.2, 0.92, ZK.g3, { y: -1.47, z: 0.03 });
  if (k.fine) {
    k.box(0.28, 0.52, 0.13, ZK.g2, { x: s * 0.5, y: -0.95, z: 0.05 });
    k.cyl(0.1, 0.1, 0.1, ZK.steel, { x: s * 0.5, y: -0.9, z: 0.06, rz: H, n: 6 });
  }

  k.node('fore' + n, 'arm' + n, 0, -1.72, 0);
  k.ball(0.37, ZK.joint).cyl(0.31, 0.31, 0.74, ZK.grey2, { rz: H, n: 9 });
  k.strut([0, -0.1, 0], [0, -1.52, 0], 0.24, ZK.joint, { r2: 0.21, n: 8 });
  k.box(1.06, 1.32, 1.12, ZK.g, { y: -0.86, z: 0.02, t: [0.88, 0.92], k: 0.16 });
  k.box(1.14, 0.26, 1.2, ZK.white, { y: -1.34, z: 0.02 });
  k.box(0.76, 0.5, 0.16, ZK.g2, { y: -0.86, z: 0.58 });
  k.box(0.54, 0.2, 0.14, ZK.orange, { y: -0.56, z: 0.62 });
  if (k.fine) {
    k.cyl(0.11, 0.11, 0.14, ZK.steel, { x: s * 0.54, y: -0.9, z: 0.02, rz: H, n: 6 });
    for (let i = 0; i < 2; i++) k.box(0.08, 0.32, 0.22, ZK.g3, { x: s * 0.5, y: -1.08, z: -0.28 - i * 0.12 });
  }

  k.node('hand' + n, 'fore' + n, 0, -1.74, 0.02);
  k.ball(0.27, ZK.joint).box(0.58, 0.5, 0.64, ZK.dark, { y: -0.18, z: 0.08, t: [0.9, 0.9], k: 0.1 });
  for (let i = 0; i < 4; i++) k.box(0.14, 0.34, 0.2, ZK.grey2, { x: (i - 1.5) * 0.16, y: -0.5, z: 0.26, rx: 0.25 });
  k.box(0.18, 0.34, 0.22, ZK.grey2, { x: s * 0.32, y: -0.34, z: 0.1, rz: s * 0.35 });
}

function zkRifleGeometry(k, scale = 1) {
  k.box(0.42 * scale, 0.5 * scale, 1.35 * scale, ZK.dark, { z: 1.05 * scale, y: 0.12 * scale, t: [0.9, 0.86], k: 0.12 });
  k.box(0.3 * scale, 0.4 * scale, 0.64 * scale, ZK.grey2, { z: 0.08 * scale, y: 0 });
  k.box(0.3 * scale, 0.52 * scale, 0.3 * scale, ZK.dark, { z: 0.26 * scale, y: -0.32 * scale, rx: 0.24 });
  k.box(0.48 * scale, 0.34 * scale, 0.9 * scale, ZK.g, { z: 1.27 * scale, y: 0.2 * scale, t: [0.84, 0.88] });
  k.box(0.3 * scale, 0.16 * scale, 0.62 * scale, ZK.white, { z: 1.15 * scale, y: 0.42 * scale });
  k.cyl(0.14 * scale, 0.13 * scale, 2.35 * scale, ZK.grey, { z: 2.72 * scale, y: 0.14 * scale, rx: H, n: 9 });
  k.cyl(0.19 * scale, 0.17 * scale, 0.42 * scale, ZK.dark, { z: 4.02 * scale, y: 0.14 * scale, rx: H, n: 9 });
  k.cyl(0.085 * scale, 0.085 * scale, 0.1 * scale, ZK.eye, { z: 4.25 * scale, y: 0.14 * scale, rx: H, n: 8, glow: 0.6 });
  k.box(0.24 * scale, 0.24 * scale, 0.84 * scale, ZK.grey2, { z: 1.14 * scale, y: 0.5 * scale, t: [0.88, 0.9] });
  k.box(0.16 * scale, 0.2 * scale, 0.5 * scale, ZK.orange, { z: 2.7 * scale, y: -0.06 * scale });
  if (k.fine) for (let i = 0; i < 3; i++) k.box(0.2 * scale, 0.08 * scale, 0.08 * scale, ZK.grey2, { z: 1.62 * scale + i * 0.2 * scale, y: -0.15 * scale });
}

function zkTomahawk(k, scale = 1) {
  k.cyl(0.14 * scale, 0.16 * scale, 2.3 * scale, ZK.dark, { z: 0.85 * scale, rx: H, n: 9 });
  k.cyl(0.17 * scale, 0.17 * scale, 0.2 * scale, ZK.grey2, { z: 1.93 * scale, rx: H, n: 9 });
  k.box(0.3 * scale, 0.74 * scale, 0.28 * scale, ZK.g, { z: 2.18 * scale, y: -0.26 * scale, t: [0.8, 0.86] });
  // 战斧斧刃：向一侧张开，刃口发光
  k.plate([[0, 0.26], [0.64, 0.5], [1.12, 0.28], [1.02, -0.1], [1.34, -0.62], [0.64, -0.58], [0.08, -0.28]], 0.2, ZK.g, { x: 0.1 * scale, y: 0.26 * scale, z: 2.18 * scale, rz: -0.18 });
  k.plate([[0.56, 0.36], [1.0, 0.24], [0.92, -0.08], [1.2, -0.5], [0.68, -0.46], [0.36, -0.18]], 0.11, ZK.blade, { x: 0.14 * scale, y: 0.26 * scale, z: 2.3 * scale, rz: -0.18, glow: 0.8 });
  k.box(0.32 * scale, 0.56 * scale, 0.26 * scale, ZK.dark, { z: 2.18 * scale, y: -0.26 * scale });
  k.box(0.2 * scale, 0.24 * scale, 0.56 * scale, ZK.g, { z: 1.42 * scale, y: -0.02 * scale });
  if (k.fine) k.box(0.08 * scale, 0.46 * scale, 0.1 * scale, ZK.white, { z: 2.38 * scale, y: -0.24 * scale });
}

function zkBinder(k, s, name, parent, main) {
  k.node(name, parent, s * (main ? 0.46 : 0.4), main ? 0.26 : 0.5, main ? -0.14 : 0.0);
  k.rot(main ? -0.18 : 0.12, s * 0.3, 0);
  const pts = main
    ? [[0.1, 0.2], [0.72, 0.82], [1.45, 3.6], [1.22, 4.55], [0.56, 4.18], [0.12, 2.1], [-0.12, 0.42]]
    : [[0.02, 0.16], [0.5, 0.36], [1.55, 1.55], [1.36, 1.74], [0.34, 0.66], [-0.04, 0.22]];
  k.plate(mirror(pts, s), main ? 0.28 : 0.16, ZK.g, {});
  k.plate(mirror(pts.map(([x, y]) => [x * 0.62 + 0.1, y * 0.84 + 0.18]), s), main ? 0.12 : 0.08, ZK.white, { z: 0.16 });
  const core = main
    ? [[0.46, 0.85], [0.92, 1.25], [1.2, 3.4], [0.88, 3.95], [0.52, 3.5], [0.34, 1.65]]
    : [[0.2, 0.28], [0.56, 0.46], [1.22, 1.32], [1.02, 1.42], [0.42, 0.74]];
  k.plate(mirror(core, s), 0.1, ZK.g2, { z: 0.22 });
  if (main) {
    // 三联装飞弹荚，红色弹头
    for (let i = 0; i < 3; i++) {
      const y = 2.28 + i * 0.55;
      k.box(0.74, 0.44, 0.38, ZK.g3, { x: s * 0.62, y, z: 0.14, t: [0.86, 0.9], k: 0.08 });
      k.cyl(0.14, 0.14, 0.16, ZK.dark, { x: s * 0.48, y, z: 0.34, rx: H, n: 8 });
      k.cyl(0.105, 0.105, 0.08, ZK.red, { x: s * 0.48, y, z: 0.44, rx: H, n: 8, glow: 0.35 });
      k.cyl(0.14, 0.14, 0.16, ZK.dark, { x: s * 0.83, y, z: 0.34, rx: H, n: 8 });
      k.cyl(0.105, 0.105, 0.08, ZK.red, { x: s * 0.83, y, z: 0.44, rx: H, n: 8, glow: 0.35 });
    }
    k.cyl(0.22, 0.3, 0.5, ZK.dark, { x: s * 0.36, y: 0.4, z: -0.16, rx: H, n: 9 });
    k.cyl(0.16, 0.16, 0.08, ZK.thr, { x: s * 0.36, y: 0.42, z: -0.42, rx: H, n: 9, glow: 0.8 });
    k.box(0.84, 0.18, 0.18, ZK.orange, { x: s * 0.6, y: 3.62, z: 0.16, rz: s * 0.1 });
  } else {
    k.cyl(0.17, 0.24, 0.4, ZK.dark, { x: s * 0.28, y: 0.22, z: -0.12, rx: H, n: 8 });
    k.cyl(0.12, 0.12, 0.06, ZK.thr, { x: s * 0.29, y: 0.22, z: -0.32, rx: H, n: 8, glow: 0.8 });
  }
  if (k.fine) for (let i = 0; i < 3; i++) k.box(0.06, 0.5, 0.12, ZK.g3, { x: s * (0.36 + i * 0.08), y: 1.5 + i * 0.5, z: 0.25, rz: s * 0.2 });
}

function zaku(k) {
  k.skeletal = true;
  k.node('hips', 'root', 0, 5.32, 0);
  k.box(2.0, 0.86, 1.5, ZK.dark, { y: 0.08, t: [0.9, 0.92], k: 0.16 });
  k.cyl(0.44, 0.5, 0.58, ZK.g3, { y: 0.44, n: 12 });
  k.box(2.7, 0.46, 1.56, ZK.g, { y: 0.44, t: [0.92, 0.94], k: 0.16 });
  k.box(0.6, 0.34, 1.0, ZK.dark, { y: 0.42, z: 0.74 });
  k.box(0.42, 0.28, 0.34, ZK.orange, { y: 0.44, z: 0.8 });
  for (const s of [1, -1]) {
    k.node('skirt' + (s > 0 ? 'L' : 'R'), 'hips', s * 1.16, 0.18, 0.38);
    panel(k, [[-0.42, 0.48], [0.42, 0.48], [0.54, -0.5], [0.22, -1.44], [-0.28, -1.46], [-0.52, -0.56]], 0.28, ZK.g,
      { x: s * 0.08, y: -0.2, ry: s * (H * 0.82), rz: s * -0.06, flip: s < 0 }, 0.08);
    panel(k, [[-0.13, 0.3], [0.13, 0.3], [0.14, -0.14], [-0.12, -0.14]], 0.07, ZK.white,
      { x: s * 0.23, y: -0.66, z: 0.045, ry: s * (H * 0.82), rz: s * -0.06, flip: s < 0 }, 0.025);
    k.node('skirtF' + (s > 0 ? 'L' : 'R'), 'hips', s * 0.64, 0.12, 0.8);
    panel(k, [[-0.42, 0.06], [0.42, 0.06], [0.5, -0.78], [0.2, -1.34], [-0.26, -1.28], [-0.46, -0.62]], 0.28, ZK.g,
      { z: 0.04, y: -0.34, flip: s < 0 }, 0.08);
    k.box(0.48, 0.16, 0.1, ZK.white, { y: -0.94, z: 0.19 });
    k.box(0.24, 0.42, 0.1, ZK.orange, { y: -1.18, z: 0.2 });
  }
  k.node('skirtB', 'hips', 0, 0.14, -0.82).rot(0, Math.PI, 0);
  panel(k, [[-0.72, 0.06], [0.72, 0.06], [0.64, -1.1], [0.24, -1.58], [-0.24, -1.58], [-0.64, -1.1]], 0.3, ZK.g, { y: -0.34 }, 0.08);
  k.box(0.88, 0.16, 0.1, ZK.white, { y: -0.84, z: 0.2 });
  k.on('hips');

  k.node('torso', 'hips', 0, 0.5, 0);
  k.cyl(0.58, 0.68, 0.7, ZK.joint, { y: 0.06, n: 12 });
  k.box(1.42, 0.82, 1.22, ZK.g, { y: 0.42, z: 0.03, t: [0.9, 0.92], k: 0.15 });
  // 腰部的动力管：一节节黑色软管 + 银色束环
  for (const s of [1, -1]) {
    k.node('cable' + (s > 0 ? 'L' : 'R'), 'torso', s * 1.16, 0.56, 0.58);
    for (let i = 0; i < 6; i++) {
      const a = 0.2 + i * 0.34, x = s * Math.sin(a) * 0.78, z = -Math.cos(a) * 0.78;
      k.cyl(0.2, 0.2, 0.25, ZK.dark, { x, y: -0.2 - i * 0.03, z, rx: H + 0.1, n: 8 });
      k.ring(0.215, 0.065, i % 2 ? ZK.cream : ZK.steel, { x, y: -0.2 - i * 0.03, z, rx: H + 0.1, n: 10, m: 4 });
    }
  }
  // 胸部：绿色胸甲，中央黑色驾驶舱块，白色进气口
  k.node('chest', 'torso', 0, 1.36, 0);
  k.box(1.54, 1.24, 1.28, ZK.joint, { y: 0.88, z: 0.02, t: [0.92, 0.94] });
  for (const s of [1, -1]) {
    k.box(1.56, 1.42, 1.64, ZK.g, { x: s * 0.92, y: 1.02, z: 0.08, t: [0.88, 0.88], rz: s * -0.035, k: 0.24 });
    panel(k, [[-0.62, 0.52], [0.66, 0.48], [0.72, 0.1], [0.3, -0.46], [-0.42, -0.52], [-0.7, -0.1]], 0.22, ZK.g2,
      { x: s * 0.94, y: 1.0, z: 0.92, rz: s * -0.035, flip: s < 0 }, 0.08);
    k.box(1.38, 0.34, 1.34, ZK.g, { x: s * 0.94, y: 1.9, z: 0.08, t: [0.8, 0.86], rz: s * 0.1, k: 0.16 });
    k.box(0.56, 0.2, 0.5, ZK.orange, { x: s * 0.76, y: 1.72, z: 0.62, t: [0.84, 0.88] });
    k.box(0.26, 0.56, 0.22, ZK.dark, { x: s * 1.5, y: 0.96, z: 0.3, t: [0.86, 0.9] });
    grille(k, s * 1.52, 0.96, 0.45, 0.22, 0.44, 3);
    if (k.fine) {
      k.box(0.08, 0.55, 0.8, ZK.g3, { x: s * 1.6, y: 1.0, z: 0.04, rz: s * -0.05 });
      k.cyl(0.09, 0.09, 0.1, ZK.steel, { x: s * 0.48, y: 1.62, z: 0.86, rx: H, n: 8 });
    }
  }
  // 中央黑色胸块 + 白色方口
  k.box(1.02, 1.1, 0.72, ZK.dark, { y: 0.98, z: 0.84, t: [0.9, 0.9], k: 0.16 });
  k.box(0.84, 0.68, 0.24, ZK.white, { y: 1.06, z: 1.22, t: [0.86, 0.9] });
  k.box(0.56, 0.42, 0.26, ZK.dark, { y: 1.06, z: 1.32, t: [0.9, 0.9] });
  k.box(0.44, 0.28, 0.1, ZK.grey2, { y: 1.06, z: 1.46 });
  k.box(1.02, 0.4, 1.3, ZK.dark, { y: 2.24, z: 0.02, t: [0.84, 0.9] });
  k.cyl(0.34, 0.42, 0.5, ZK.grey2, { y: 2.42, n: 12 });

  // 头部：独眼、动力管、头顶冠饰
  k.node('head', 'chest', 0, 2.74, 0.12);
  k.cyl(0.25, 0.32, 0.46, ZK.joint, { y: 0.02, n: 10 });
  k.lathe([[0, 0.16], [0.55, 0.24], [0.82, 0.66], [0.78, 1.12], [0.5, 1.42], [0, 1.5]], ZK.g, { n: 14 });
  // 面部与口鼻
  k.box(0.82, 0.58, 0.6, ZK.g, { y: 0.72, z: 0.42, t: [0.84, 0.86], k: 0.16 });
  k.box(0.68, 0.28, 0.34, ZK.dark, { y: 0.96, z: 0.68, t: [0.92, 0.9] });
  k.box(0.78, 0.22, 0.16, ZK.dark, { y: 0.64, z: 0.76, t: [0.86, 0.9] });
  for (let i = -2; i <= 2; i++) k.box(0.05, 0.18, 0.08, ZK.grey2, { x: i * 0.12, y: 0.64, z: 0.86 });
  k.box(0.58, 0.26, 0.28, ZK.g2, { y: 0.42, z: 0.6, t: [0.86, 0.88] });
  k.box(0.46, 0.14, 0.18, ZK.orange, { y: 0.42, z: 0.76 });
  // 独眼轨道与可动的粉红独眼
  k.box(0.72, 0.16, 0.2, ZK.dark, { y: 0.82, z: 0.8, t: [0.92, 0.9] });
  k.node('monoeye', 'head', 0, 0.82, 0.88);
  k.cyl(0.17, 0.17, 0.14, ZK.dark, { rx: H, n: 12 });
  k.cyl(0.115, 0.115, 0.08, ZK.eye, { rx: H, z: 0.06, n: 12, glow: 1 });
  k.box(0.06, 0.2, 0.06, '#ffd0df', { z: 0.13, glow: 0.7 });
  k.on('head');
  // 头顶冠饰与前后传感器
  k.plate([[-0.12, 0], [0.16, 0.06], [0.3, 0.86], [0.06, 1.02], [-0.2, 0.48]], 0.14, ZK.g2, { y: 1.3, z: -0.2, rx: -0.22 });
  k.box(0.5, 0.16, 0.26, ZK.g2, { y: 1.36, z: 0.32, t: [0.72, 0.84] });
  k.box(0.42, 0.14, 0.18, ZK.white, { y: 1.32, z: 0.5 });
  for (const s of [1, -1]) {
    k.box(0.2, 0.26, 0.5, ZK.g, { x: s * 0.68, y: 0.74, z: 0.26, t: [0.84, 0.88] });
    k.cyl(0.11, 0.11, 0.44, ZK.dark, { x: s * 0.5, y: 0.36, z: 0.52, rx: 0.45, rz: s * 0.4, n: 8 });
    for (let i = 0; i < 3; i++) k.ring(0.125, 0.035, ZK.steel, { x: s * (0.5 + i * 0.015), y: 0.33 - i * 0.02, z: 0.56 + i * 0.015, rx: 0.45, rz: s * 0.4, n: 8, m: 3 });
    k.cyl(0.1, 0.1, 0.28, ZK.grey2, { x: s * 0.78, y: 0.98, z: 0.12, rz: s * 0.12, n: 7 });
  }
  if (k.fine) {
    k.box(0.5, 0.1, 0.08, ZK.dark, { y: 0.74, z: 1.08 });
    for (let i = 0; i < 2; i++) k.box(0.06, 0.22, 0.18, ZK.dark, { x: 0.56 * (i ? 1 : -1), y: 0.6, z: 0.2 });
  }

  for (const s of [1, -1]) zkArm(k, s);

  // 烈焰背包：一对巨大的飞弹翼
  k.node('pack', 'chest', 0, 1.42, -0.98);
  k.box(1.32, 1.42, 0.66, ZK.dark, { y: 0.08, z: 0.04, t: [0.88, 0.9], k: 0.18 });
  k.box(0.94, 0.44, 0.7, ZK.g, { y: 0.78, z: 0.02, t: [0.84, 0.9] });
  k.box(0.62, 0.5, 0.3, ZK.g2, { y: 0.62, z: 0.44 });
  k.box(0.42, 0.16, 0.12, ZK.orange, { y: 0.64, z: 0.62 });
  for (const [s, n] of sides) {
    k.cyl(0.25, 0.3, 0.46, ZK.dark, { x: s * 0.34, y: -0.5, z: -0.32, rx: H, n: 9 });
    k.cyl(0.18, 0.18, 0.08, ZK.thr, { x: s * 0.34, y: -0.5, z: -0.58, rx: H, n: 9, glow: 0.8 });
  }
  zkBinder(k, 1, 'binderL', 'pack', true); zkBinder(k, -1, 'binderR', 'pack', true);
  zkBinder(k, 1, 'binderL2', 'binderL', false); zkBinder(k, -1, 'binderR2', 'binderR', false);
  k.on('pack');
  k.hinge('binderL', 'z', -0.34, 0.2); k.hinge('binderR', 'z', 0.34, -0.2);
  k.hinge('binderL2', 'z', -0.2, 0.12); k.hinge('binderR2', 'z', 0.2, -0.12);

  // 右手武器：平时光束突击步枪，近战换上光束战斧；备用武器挂在背包
  k.node('rifleR', 'handR', 0, -0.34, 0.3);
  zkRifleGeometry(k);
  k.node('hawkR', 'handR', 0, -0.36, 0.26);
  zkTomahawk(k);
  k.node('rifleStow', 'pack', -0.74, 0.24, -0.36).rot(-1.3, 0.14, -0.36);
  zkRifleGeometry(k, 0.86);
  k.node('hawkStow', 'pack', 0.7, -0.14, -0.42).rot(-1.34, 0.2, -0.42);
  zkTomahawk(k, 0.82);
  k.on('root');
  k.swap('rifleR', ['', 'light', 'heavy', 'dash', 'vent', 'skill', 'over', 'idle']);
  k.swap('rifleStow', ['melee']);
  k.swap('hawkR', ['melee']);
  k.swap('hawkStow', ['', 'light', 'heavy', 'dash', 'vent', 'skill', 'over', 'idle']);
  for (const s of [1, -1]) zkLeg(k, s);
  k.mz(0, 7.6, 4.8);
  k.motion = 'zaku';
}

export { perfectStrike, zaku };
