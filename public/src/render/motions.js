// 机体的骨骼动作层。每台机体的节点层级就是它的骨骼：关节角度在这里按战斗状态平滑驱动。
// 动作全部由时间相位算出，没有动画文件；dt 的平滑在 actors.js 的 set() 里。
const PI = Math.PI;
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const ez = (t) => t * t * (3 - 2 * t);
const lerp = (a, b, t) => a + (b - a) * t;
const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const mixPose = (a, b, t) => {
  const o = { ...a };
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const x = a[k], y = b[k];
    if (Array.isArray(x) && Array.isArray(y)) o[k] = mix3(x, y, t);
    else if (typeof x === 'number' && typeof y === 'number') o[k] = lerp(x, y, t);
    else if (y !== undefined) o[k] = y;
  }
  return o;
};
// 通用应用：所有新机体使用同一套关节名，缺失的节点自动忽略。
function applyPose(A, P, L1, L2) {
  const dropL = L1 * Math.cos(P.legL[0]) + L2 * Math.cos(P.legL[0] + P.shinL[0]);
  const dropR = L1 * Math.cos(P.legR[0]) + L2 * Math.cos(P.legR[0] + P.shinR[0]);
  const floor = Math.max(dropL, dropR) - (L1 + L2);
  A.set('footL', -(P.legL[0] + P.shinL[0]) + P.footL[0], P.footL[1], P.footL[2]);
  A.set('footR', -(P.legR[0] + P.shinR[0]) + P.footR[0], P.footR[1], P.footR[2]);
  for (const k of ['hips', 'torso', 'chest', 'head', 'shoulderL', 'shoulderR', 'armL', 'armR', 'foreL', 'foreR', 'handL', 'handR',
    'legL', 'legR', 'shinL', 'shinR', 'toeL', 'toeR', 'skirtL', 'skirtR', 'skirtFL', 'skirtFR', 'skirtB', 'shield', 'cannon', 'launcher',
    'wingL', 'wingR', 'wingL2', 'wingR2', 'binderL', 'binderR', 'binderL2', 'binderR2', 'cableL', 'cableR']) {
    const v = P[k]; if (v) A.set(k, v[0], v[1], v[2]);
  }
  A.off('cannon', 0, 0, P.cannonZ || 0);
  A.off('monoeye', P.eyeX || 0, 0, 0);
  return { bob: floor + (P.bob || 0), up: P.up || 0, leanX: P.leanX || 0, leanZ: P.leanZ || 0, bx: P.bx || 0, bz: P.bz || 0, by: P.by || 0 };
}

// —— 完美突击 ——
function psBase(dep) {
  return {
    legL: [-0.06, 0, 0.045], shinL: [0.2, 0, 0], footL: [0, 0, 0], toeL: [0, 0, 0],
    legR: [0.04, 0, -0.045], shinR: [0.18, 0, 0], footR: [0, 0, 0], toeR: [0, 0, 0],
    skirtL: [0.02, 0, -0.02], skirtR: [0.01, 0, 0.02], skirtFL: [0.02, 0, 0], skirtFR: [0.02, 0, 0], skirtB: [-0.02, 0, 0],
    hips: [0, 0.08, 0], torso: [0.05, 0.1, 0], chest: [0.01, -0.17, 0], head: [-0.03, 0.07, 0],
    shoulderL: [0, 0, 0.02], shoulderR: [0, 0, -0.02],
    armL: [-0.34, 0.08, 0.32], foreL: [-1.12, -0.28, 0.18], handL: [0.06, 0, 0],
    armR: [-0.38, -0.1, -0.22], foreR: [-0.96, 0.12, -0.12], handR: [0.1, 0.03, 0],
    shield: [0, 0, 0], cannon: [0, 0, 0], launcher: [0, 0, 0], cannonZ: 0,
    wingL: [0, 0, -0.68 + 0.94 * dep], wingR: [0, 0, 0.68 - 0.94 * dep],
    wingL2: [0, 0, -0.42 + 0.6 * dep], wingR2: [0, 0, 0.42 - 0.6 * dep],
    bob: 0, up: 0, leanX: 0.025, leanZ: 0, bx: 0, bz: 0, by: 0,
  };
}

function movePerfect(P, S, mv) {
  const { p, f, s, open } = S, sn = Math.sin(p), cs = Math.cos(p);
  // 步行循环：腿、骨盆、反向扭转的胸甲和手臂摆动
  const lL = -sn * 0.72 * mv - 0.03, lR = sn * 0.72 * mv + 0.02;
  P.legL[0] = lL; P.legR[0] = lR;
  P.shinL[0] = Math.max(0, cs) * 0.92 * mv + 0.14;
  P.shinR[0] = Math.max(0, -cs) * 0.92 * mv + 0.14;
  P.footL[0] = Math.max(0, sn) * 0.16 * mv;
  P.footR[0] = Math.max(0, -sn) * 0.16 * mv;
  P.toeL[0] = Math.max(0, -cs) * 0.18 * mv;
  P.toeR[0] = Math.max(0, cs) * 0.18 * mv;
  P.skirtL[0] = lL * 0.42; P.skirtR[0] = lR * 0.42;
  P.skirtFL[0] = lL * 0.55 + 0.02; P.skirtFR[0] = lR * 0.55 + 0.02;
  P.hips = [0.015, 0.08 + sn * 0.14 * mv, Math.sin(p) * 0.025 * mv];
  P.torso = [0.05 + 0.05 * mv, 0.1 - sn * 0.08 * mv, -Math.sin(p) * 0.03 * mv];
  P.chest = [0.01 + 0.04 * mv, -0.17 + sn * 0.15 * mv, 0];
  P.head = [-0.03 - 0.03 * mv, 0.07 - sn * 0.09 * mv, 0];
  P.armL = [-0.34 - sn * 0.4 * mv, 0.08, 0.32 + Math.abs(sn) * 0.02];
  P.foreL = [-1.12 + sn * 0.14 * mv, -0.28, 0.18];
  P.armR = [-0.38 + sn * 0.12 * mv, -0.1, -0.22];
  P.foreR = [-0.96 - sn * 0.05 * mv, 0.12, -0.12];
  P.wingL[2] += Math.sin(p + 0.6) * 0.04 * mv - 0.06 * mv;
  P.wingR[2] -= Math.sin(p + 0.6) * 0.04 * mv - 0.06 * mv;
  P.leanX = 0.025 + 0.065 * mv;
  P.leanZ = -s * 0.045 * mv + Math.sin(p) * 0.012 * mv;
  P.bob = -0.015 * Math.abs(sn) * mv;
  P.shoulderL[0] = sn * 0.06 * mv; P.shoulderR[0] = -sn * 0.06 * mv;
}

function perfectMotion(A, u, S) {
  const { a, at, ad, f, s, spd, p, hw, combo, comboT, open, ground, dead } = S;
  const hk = A.hitK, hs = A.hitS;
  const dep = clamp(0.5 + 0.5 * clamp((open - 0.08) * 1.45), 0.35, 1.05);
  const br = Math.sin(p * 0.62);
  const P = psBase(dep);
  // 待机呼吸
  P.chest[0] += br * 0.014; P.head[0] += br * 0.01; P.torso[0] += br * 0.008;
  P.armL[2] += br * 0.012; P.armR[2] -= br * 0.012;
  P.shoulderL[2] += br * 0.012; P.shoulderR[2] -= br * 0.012;
  P.wingL[2] += br * 0.018; P.wingR[2] -= br * 0.018;
  P.wingL2[2] += br * 0.012; P.wingR2[2] -= br * 0.012;

  if (dead > 0.05) {
    P.armL = [0.15, 0, 0.45]; P.armR = [0.1, 0, -0.45]; P.foreL = [-0.2, 0, 0]; P.foreR = [-0.2, 0, 0];
    P.head[0] = 0.25; P.wingL[2] = -0.55; P.wingR[2] = 0.55; P.bob = -0.25;
    return applyPose(A, P, 2.24, 2.22);
  }

  if (u.stag > 0 || u.stun > 0) {
    const gt = A.spin, q = Math.sin(gt * 19), q2 = Math.sin(gt * 27 + 1.3);
    P.leanZ += q * 0.06; P.chest[1] += q * 0.16; P.torso[2] += q2 * 0.08; P.head[1] -= q * 0.2;
    P.armL[0] -= 0.25 + q2 * 0.18; P.armR[0] -= 0.2 - q2 * 0.16; P.foreL[0] += 0.2; P.foreR[0] += 0.15;
    P.legL[0] -= 0.16; P.legR[0] += 0.12; P.shinL[0] += 0.2; P.shinR[0] += 0.16; P.bob -= 0.1;
    return applyPose(A, P, 2.24, 2.22);
  }

  if (a === 'over') {
    const q = ez(clamp(at / 16));
    P.legL = [-1.0 * q - 0.06, 0, 0.14 * q + 0.045]; P.shinL = [1.7 * q + 0.2, 0, 0];
    P.legR = [0.5 * q + 0.04, 0, -0.1 * q - 0.045]; P.shinR = [1.5 * q + 0.18, 0, 0];
    P.bob = -0.28 * q;
    P.torso = [0.5 * q + 0.05, 0.1, 0.05 * q]; P.chest = [0.3 * q + 0.01, -0.1, 0.04 * q];
    P.head = [0.32 * q - 0.03, 0.02, 0];
    P.armL = [-0.12, 0.2, 0.3]; P.foreL = [-0.35, -0.1, 0.15]; P.armR = [0.05, -0.1, -0.28]; P.foreR = [-0.25, 0.1, -0.1];
    P.wingL[2] = -0.66; P.wingR[2] = 0.66; P.wingL2[2] = -0.38; P.wingR2[2] = 0.38;
    P.shield = [0.2 * q, -0.1, 0.2 * q];
    return applyPose(A, P, 2.24, 2.22);
  }

  if (a === 'vent') {
    const fl = A.flut || 0, wob = Math.sin(A.spin * 17) * 0.02 * fl;
    P.legL = [-0.2, 0, 0.12]; P.shinL = [0.3, 0, 0]; P.legR = [-0.02, 0, -0.12]; P.shinR = [0.3, 0, 0];
    P.torso = [-0.04, 0.08, 0]; P.chest = [-0.06, -0.12, 0]; P.head = [-0.16, 0.06, 0];
    P.armL = [-0.28, 0.05, 0.72]; P.foreL = [-0.85, -0.2, 0.3];
    P.armR = [-0.3, -0.05, -0.68]; P.foreR = [-0.75, 0.15, -0.25];
    P.wingL[2] = 0.28 + wob; P.wingR[2] = -0.28 - wob; P.wingL2[2] = 0.19 - wob; P.wingR2[2] = -0.19 + wob;
    P.shield = [0, 0.12, 0.06]; P.cannon = [0.16, 0.02, 0]; P.launcher = [-0.06, 0, 0];
    P.leanX = -0.03; P.bob = -0.04; P.up = 0.06;
    return applyPose(A, P, 2.24, 2.22);
  }

  if (a === 'dash') {
    const q = ez(clamp(at / Math.max(1, ad)));
    P.legL = [0.42, 0, 0.06]; P.shinL = [0.55, 0, 0]; P.legR = [-0.62, 0, -0.06]; P.shinR = [0.42, 0, 0];
    P.footL[0] = 0.15; P.footR[0] = 0.1;
    P.torso = [0.2, 0.06, 0]; P.chest = [0.16, -0.1, 0]; P.head = [-0.22, 0.02, 0];
    P.armL = [0.62, 0.12, 0.36]; P.foreL = [-0.45, -0.15, 0.12];
    P.armR = [0.5, -0.12, -0.3]; P.foreR = [-0.6, 0.12, -0.1];
    P.wingL[2] = 0.12; P.wingR[2] = -0.12; P.wingL2[2] = 0.06; P.wingR2[2] = -0.06;
    P.leanX = 0.26 + q * 0.04; P.leanZ = -s * 0.05; P.bob = -0.06; P.up = 0.04;
    P.cannon = [0.1, 0, 0];
    return applyPose(A, P, 2.24, 2.22);
  }

  if (a === 'light') {
    const t = at / Math.max(1, ad), rec = Math.exp(-Math.pow((t - 0.29) / 0.13, 2)), prep = ez(clamp(t / 0.2));
    P.legL = [-0.14, 0, 0.07]; P.shinL = [0.24, 0, 0]; P.legR = [0.06, 0, -0.08]; P.shinR = [0.26, 0, 0];
    P.torso = [0.04, -0.02, 0]; P.chest = [0.02 - rec * 0.035, -0.26 + prep * 0.03, -0.02];
    P.head = [-0.015, 0.17, 0];
    P.armR = [-1.22 + rec * 0.2, -0.04, -0.16]; P.foreR = [-0.34 + rec * 0.24, 0.05, 0]; P.handR = [0, 0, 0];
    P.armL = [-0.82, 0.34, 0.46]; P.foreL = [-1.2, -0.34, 0.24]; P.shield = [0.02, 0.12, 0];
    P.shoulderR = [-0.12 * prep, 0, 0];
    P.wingL[2] += 0.1 * prep + rec * 0.08; P.wingR[2] -= 0.1 * prep + rec * 0.08;
    P.leanX = 0.045 - rec * 0.07; P.bob = -0.02 - rec * 0.03;
    return applyPose(A, P, 2.24, 2.22);
  }

  if (a === 'heavy') {
    const wT = Math.max(1, hw), dtf = at - hw;
    const prep = ez(clamp(at / Math.max(1, wT * 0.75)));
    const rec = dtf >= 0 ? Math.exp(-dtf / 5.2) : 0;
    const aim = dtf >= 0 ? 1 : prep;
    P.legL = [-0.27, 0, 0.1]; P.shinL = [0.36, 0, 0]; P.legR = [0.19, 0, -0.11]; P.shinR = [0.42, 0, 0];
    P.footL[0] = 0.02; P.footR[0] = 0.02;
    P.torso = [-0.08 * prep + rec * 0.16, -0.02, 0];
    P.chest = [0.02 - rec * 0.1, -0.22, 0];
    P.head = [-0.05 - rec * 0.04, 0.08, 0];
    P.cannon = [0.2 * aim - 0.28 * rec, 0.05 * aim, 0];
    P.cannonZ = -0.46 * rec;
    P.launcher = [-0.08 * prep - 0.05 * rec, 0.02 * aim, 0];
    P.armR = [0.16 * prep + rec * 0.22, -0.24, -0.36]; P.foreR = [-0.92, 0.16, -0.15];
    P.armL = [-0.62 - 0.14 * prep, 0.32, 0.5]; P.foreL = [-1.24, -0.32, 0.24]; P.shield = [0.04, 0.16, 0.02];
    P.wingL[2] = -0.68 + 0.94 * Math.max(dep, 0.84) + rec * 0.1; P.wingR[2] = 0.68 - 0.94 * Math.max(dep, 0.84) - rec * 0.1;
    P.wingL2[2] = -0.42 + 0.6 * 0.86; P.wingR2[2] = 0.42 - 0.6 * 0.86;
    P.leanX = 0.03 + 0.02 * prep - rec * 0.1; P.bob = -0.12 - 0.07 * prep - rec * 0.06;
    return applyPose(A, P, 2.24, 2.22);
  }

  if (a === 'skill') {
    const t = at / Math.max(1, ad), q = ez(clamp((t - 0.2) / 0.3)), c = 1 - q;
    P.legL = [-0.18 - 0.12 * c, 0, 0.13 + 0.03 * c]; P.shinL = [0.28 + 0.24 * c, 0, 0];
    P.legR = [0.02 - 0.06 * c, 0, -0.13 - 0.03 * c]; P.shinR = [0.28 + 0.22 * c, 0, 0];
    P.torso = [-0.08 * q + 0.05 * c, 0.08, 0]; P.chest = [-0.1 * q, -0.12 - 0.04 * q, 0]; P.head = [-0.18 * q, 0.02, 0];
    P.armL = [-0.56, -0.04, 0.55 + 0.42 * q]; P.foreL = [-0.98 + 0.25 * q, -0.2, 0.2];
    P.armR = [-0.6, 0.06, -0.5 - 0.4 * q]; P.foreR = [-0.82 + 0.15 * q, 0.12, -0.12];
    P.cannon = [0.18 * q, 0.06 * q, 0]; P.launcher = [-0.1 * q, 0.03 * q, 0]; P.shield = [0, 0.16 * q, 0.03];
    P.wingL[2] = 0.27 + Math.sin(A.spin * 24) * 0.03 * q; P.wingR[2] = -0.27 - Math.sin(A.spin * 24) * 0.03 * q;
    P.wingL2[2] = 0.19; P.wingR2[2] = -0.19;
    P.leanX = 0.03 - 0.08 * q; P.leanZ = Math.sin(A.spin * 18) * 0.008 * q; P.up = 0.16 * q; P.bob = -0.18 * c;
    return applyPose(A, P, 2.24, 2.22);
  }

  if (a === 'melee') {
    const hitAt = 0.42, t = at / Math.max(1, ad), u1 = clamp(t / hitAt), u2 = clamp((t - hitAt) / 0.22), u3 = clamp((t - hitAt - 0.22) / 0.36);
    const ci = (at < hitAt * ad ? combo + (comboT > 0 ? 1 : 0) : combo) % 3;
    const st = psBase(Math.max(dep, 0.55));
    // 弓步基础
    st.legL = [-0.38, 0, 0.1]; st.shinL = [0.44, 0, 0]; st.legR = [0.24, 0, -0.1]; st.shinR = [0.32, 0, 0];
    st.leanX = 0.09; st.bob = -0.06; st.shield = [0.03, 0.16, 0.02];
    st.armL = [-0.7, 0.3, 0.42]; st.foreL = [-1.2, -0.3, 0.22];
    let W, H;
    if (ci === 0) {
      W = { ...st, torso: [-0.04, -0.58, 0], chest: [-0.04, -0.4, -0.05], head: [0, 0.55, 0], armR: [-2.35, 0.25, -0.62], foreR: [-0.62, 0.05, -0.1], leanX: 0.02, bob: -0.04, wingL: [0, 0, -0.1], wingR: [0, 0, 0.34] };
      H = { ...st, torso: [0.12, 0.48, 0.05], chest: [0.12, 0.58, 0.08], head: [-0.04, -0.32, 0], armR: [-0.78, -0.25, 0.62], foreR: [-0.22, -0.05, 0.1], leanX: 0.2, bob: -0.12, legL: [-0.5, 0, 0.1], shinL: [0.56, 0, 0], wingL: [0, 0, 0.2], wingR: [0, 0, 0.1] };
    } else if (ci === 1) {
      W = { ...st, torso: [0.02, 0.46, -0.05], chest: [-0.02, 0.52, -0.08], head: [0, -0.4, 0], armR: [-1.42, -0.2, 0.86], foreR: [-0.95, 0.1, 0.2], leanX: 0.04, bob: -0.05, wingL: [0, 0, 0.12], wingR: [0, 0, -0.2] };
      H = { ...st, torso: [0.1, -0.5, 0.06], chest: [0.1, -0.62, 0.08], head: [-0.03, 0.36, 0], armR: [-1.0, 0.24, -0.62], foreR: [-0.26, -0.08, -0.1], leanX: 0.17, bob: -0.11, legL: [-0.44, 0, 0.1], shinL: [0.5, 0, 0], wingL: [0, 0, 0.1], wingR: [0, 0, -0.12] };
    } else {
      W = { ...st, torso: [-0.2, 0.08, 0], chest: [-0.16, 0.04, 0], head: [0.12, 0, 0], armR: [-2.92, 0.04, -0.1], foreR: [-0.4, 0, 0], armL: [-1.28, 0.2, 0.36], foreL: [-0.72, -0.2, 0.18], leanX: -0.05, bob: -0.14, legL: [-0.3, 0, 0.12], shinL: [0.52, 0, 0], legR: [0.16, 0, -0.12], shinR: [0.5, 0, 0], wingL: [0, 0, 0.24], wingR: [0, 0, -0.24] };
      H = { ...st, torso: [0.38, 0.06, 0], chest: [0.26, -0.04, 0], head: [-0.2, 0.02, 0], armR: [-0.62, -0.04, 0.06], foreR: [-0.12, 0, 0], armL: [-0.2, 0.26, 0.48], foreL: [-0.9, -0.26, 0.2], leanX: 0.22, bob: -0.22, legL: [-0.62, 0, 0.12], shinL: [0.78, 0, 0], legR: [0.3, 0, -0.12], shinR: [0.62, 0, 0], wingL: [0, 0, -0.06], wingR: [0, 0, 0.06] };
    }
    // 蓄力 → 斩击 → 收势
    let Q;
    if (t < hitAt) Q = mixPose(st, W, ez(u1));
    else if (t < hitAt + 0.22) Q = mixPose(W, H, ez(u2));
    else Q = mixPose(H, st, ez(u3));
    // 刀锋的滞后：翅膀和头再晚一点跟上
    const lag = Math.sin(clamp((t - hitAt) / 0.5) * PI);
    Q.wingL[2] += -lag * 0.12; Q.wingR[2] += lag * 0.12;
    Q.head[1] *= 0.9;
    return applyPose(A, Q, 2.24, 2.22);
  }

  // 普通行走 / 待机
  const mv = clamp(spd / 0.55, 0, 1);
  if (mv > 0.01) movePerfect(P, S, mv);
  // 受击：胸、头、手臂一起晃
  if (hk > 0.002) {
    P.chest[1] += hs * hk * 0.34; P.torso[1] += hs * hk * 0.16; P.torso[2] += hs * hk * 0.1;
    P.head[1] -= hs * hk * 0.3; P.head[0] -= hk * 0.08;
    P.armL[0] -= hk * 0.16; P.armR[0] -= hk * 0.14; P.foreL[0] -= hk * 0.1;
    P.wingL[2] += hk * 0.06; P.wingR[2] -= hk * 0.06;
  }
  return applyPose(A, P, 2.24, 2.22);
}

// —— 扎古 ——
function zkBase(dep) {
  return {
    legL: [-0.12, 0, 0.07], shinL: [0.3, 0, 0], footL: [0, 0, 0], toeL: [0, 0, 0],
    legR: [0.07, 0, -0.06], shinR: [0.26, 0, 0], footR: [0, 0, 0], toeR: [0, 0, 0],
    skirtL: [0.02, 0, -0.02], skirtR: [0.01, 0, 0.02], skirtFL: [0.02, 0, 0], skirtFR: [0.02, 0, 0], skirtB: [-0.02, 0, 0],
    hips: [0, 0.04, 0], torso: [0.09, 0.02, 0.03], chest: [0.06, -0.12, -0.03], head: [-0.02, -0.02, 0.02],
    shoulderL: [-0.06, 0.02, 0.08], shoulderR: [0, 0, -0.02],
    armL: [-0.42, 0.12, 0.36], foreL: [-0.95, -0.22, 0.16], handL: [0.05, 0, 0],
    armR: [-0.42, -0.14, -0.26], foreR: [-0.92, 0.12, -0.12], handR: [0.1, 0.03, 0],
    shield: [0, 0, 0], cannon: [0, 0, 0], launcher: [0, 0, 0], cannonZ: 0,
    binderL: [0, 0, -0.34 + 0.54 * dep], binderR: [0, 0, 0.34 - 0.54 * dep],
    binderL2: [0, 0, -0.2 + 0.32 * dep], binderR2: [0, 0, 0.2 - 0.32 * dep],
    cableL: [0.02, 0, 0], cableR: [0.02, 0, 0], eyeX: 0,
    bob: 0, up: 0, leanX: 0.05, leanZ: 0.012, bx: 0, bz: 0, by: 0,
  };
}

function moveZaku(P, S, mv) {
  const { p, s, open } = S, sn = Math.sin(p), cs = Math.cos(p);
  const lL = -sn * 0.68 * mv - 0.06, lR = sn * 0.68 * mv + 0.04;
  P.legL[0] = lL; P.legR[0] = lR;
  P.shinL[0] = Math.max(0, cs) * 1.0 * mv + 0.2;
  P.shinR[0] = Math.max(0, -cs) * 1.0 * mv + 0.2;
  P.footL[0] = Math.max(0, sn) * 0.18 * mv; P.footR[0] = Math.max(0, -sn) * 0.18 * mv;
  P.toeL[0] = Math.max(0, -cs) * 0.2 * mv; P.toeR[0] = Math.max(0, cs) * 0.2 * mv;
  P.skirtL[0] = lL * 0.42; P.skirtR[0] = lR * 0.42;
  P.skirtFL[0] = lL * 0.55 + 0.02; P.skirtFR[0] = lR * 0.55 + 0.02;
  P.hips = [0.02, 0.04 + sn * 0.16 * mv, Math.sin(p) * 0.055 * mv];
  P.torso = [0.09 + 0.05 * mv, 0.02 - sn * 0.1 * mv, 0.03 - Math.sin(p) * 0.05 * mv];
  P.chest = [0.06 + 0.04 * mv, -0.12 + sn * 0.15 * mv, -0.03 + Math.sin(p) * 0.03 * mv];
  P.head = [-0.02 - 0.03 * mv, -0.02 - sn * 0.08 * mv, 0.02];
  P.armL = [-0.42 - sn * 0.16 * mv, 0.12, 0.36 + Math.abs(sn) * 0.02];
  P.foreL = [-0.95 + sn * 0.1 * mv, -0.22, 0.16];
  P.armR = [-0.42 + sn * 0.2 * mv, -0.14, -0.26];
  P.foreR = [-0.92 - sn * 0.08 * mv, 0.12, -0.12];
  P.shoulderL[0] = sn * 0.05 * mv; P.shoulderR[0] = -sn * 0.05 * mv;
  P.binderL[2] += Math.sin(p + 0.5) * 0.05 * mv; P.binderR[2] -= Math.sin(p + 0.5) * 0.05 * mv;
  P.binderL2[2] += Math.sin(p * 2 + 1) * 0.035 * mv; P.binderR2[2] -= Math.sin(p * 2 + 1) * 0.035 * mv;
  P.cableL = [0.02 + Math.sin(p + 0.4) * 0.05 * mv, 0, Math.sin(p) * 0.03 * mv];
  P.cableR = [0.02 - Math.sin(p + 0.4) * 0.05 * mv, 0, Math.sin(p) * 0.03 * mv];
  P.leanX = 0.05 + 0.07 * mv; P.leanZ = -s * 0.05 * mv + Math.sin(p) * 0.03 * mv;
  P.bob = -0.025 * Math.abs(sn) * mv;
}

function zakuMotion(A, u, S) {
  const { a, at, ad, f, s, spd, p, hw, combo, comboT, open, ground, dead } = S;
  const hk = A.hitK, hs = A.hitS;
  const dep = clamp(0.4 + 0.6 * clamp((open - 0.08) * 1.45), 0.25, 1.05);
  const br = Math.sin(p * 0.58);
  const P = zkBase(dep);
  // 独眼扫视与待机呼吸
  P.eyeX = Math.sin(A.spin * 0.85 + 0.4) * 0.24 + Math.sin(A.spin * 0.31) * 0.06;
  P.chest[0] += br * 0.016; P.head[0] += br * 0.012; P.torso[0] += br * 0.01;
  P.armL[2] += br * 0.018; P.armR[2] -= br * 0.014;
  P.shoulderL[2] += br * 0.016; P.shoulderR[2] -= br * 0.012;
  P.binderL[2] += br * 0.02; P.binderR[2] -= br * 0.02;
  P.binderL2[2] += br * 0.015; P.binderR2[2] -= br * 0.015;
  P.cableL[0] += br * 0.02; P.cableR[0] += br * 0.02;

  if (dead > 0.05) {
    P.eyeX = 0; P.armL = [0.15, 0, 0.5]; P.armR = [0.1, 0, -0.45]; P.foreL = [-0.2, 0, 0]; P.foreR = [-0.2, 0, 0];
    P.head[0] = 0.25; P.binderL[2] = -0.3; P.binderR[2] = 0.3; P.bob = -0.28;
    return applyPose(A, P, 2.2, 2.24);
  }

  if (u.stag > 0 || u.stun > 0) {
    const q = Math.sin(A.spin * 20), q2 = Math.sin(A.spin * 29 + 0.7);
    P.eyeX = q2 * 0.28; P.leanZ += q * 0.07; P.chest[1] += q * 0.17; P.torso[2] += q2 * 0.08; P.head[1] -= q * 0.22;
    P.armL[0] -= 0.28 + q2 * 0.2; P.armR[0] -= 0.22 - q2 * 0.18;
    P.foreL[0] += 0.22; P.foreR[0] += 0.16; P.legL[0] -= 0.16; P.legR[0] += 0.12;
    P.shinL[0] += 0.22; P.shinR[0] += 0.18; P.bob -= 0.1;
    P.cableL = [0.02 + q * 0.08, 0, 0]; P.cableR = [0.02 - q * 0.08, 0, 0];
    return applyPose(A, P, 2.2, 2.24);
  }

  if (a === 'over') {
    const q = ez(clamp(at / 16));
    P.legL = [-1.0 * q - 0.1, 0, 0.16 * q + 0.07]; P.shinL = [1.75 * q + 0.3, 0, 0];
    P.legR = [0.5 * q + 0.07, 0, -0.12 * q - 0.06]; P.shinR = [1.55 * q + 0.26, 0, 0];
    P.bob = -0.3 * q; P.torso = [0.5 * q + 0.09, 0.02, 0.06 * q]; P.chest = [0.3 * q + 0.06, -0.1, 0.04 * q];
    P.head = [0.34 * q - 0.02, 0.02, 0]; P.eyeX = Math.sin(A.spin * 9) * 0.08 * q;
    P.armL = [-0.12, 0.2, 0.36]; P.foreL = [-0.32, -0.1, 0.16]; P.armR = [0.05, -0.1, -0.3]; P.foreR = [-0.26, 0.1, -0.1];
    P.binderL[2] = -0.34; P.binderR[2] = 0.34; P.binderL2[2] = -0.18; P.binderR2[2] = 0.18;
    return applyPose(A, P, 2.2, 2.24);
  }

  if (a === 'vent') {
    const fl = A.flut || 0, wob = Math.sin(A.spin * 17) * 0.022 * fl;
    P.legL = [-0.22, 0, 0.14]; P.shinL = [0.32, 0, 0]; P.legR = [-0.04, 0, -0.14]; P.shinR = [0.3, 0, 0];
    P.torso = [-0.04, 0.03, 0]; P.chest = [-0.07, -0.1, 0]; P.head = [-0.16, 0.02, 0]; P.eyeX = 0;
    P.armL = [-0.32, 0.06, 0.72]; P.foreL = [-0.8, -0.2, 0.28];
    P.armR = [-0.36, -0.06, -0.66]; P.foreR = [-0.72, 0.15, -0.24];
    P.binderL[2] = 0.22 + wob; P.binderR[2] = -0.22 - wob; P.binderL2[2] = 0.14 - wob; P.binderR2[2] = -0.14 + wob;
    P.shield = [0, 0.12, 0.06]; P.leanX = -0.03; P.bob = -0.05; P.up = 0.05;
    P.cableL = [0.02, 0, 0]; P.cableR = [0.02, 0, 0];
    return applyPose(A, P, 2.2, 2.24);
  }

  if (a === 'dash') {
    P.legL = [0.42, 0, 0.1]; P.shinL = [0.62, 0, 0]; P.legR = [-0.55, 0, -0.1]; P.shinR = [0.48, 0, 0];
    P.footL[0] = 0.14; P.footR[0] = 0.1;
    P.torso = [0.22, 0.02, 0]; P.chest = [0.18, -0.08, 0]; P.head = [-0.22, 0.02, 0]; P.eyeX = 0;
    P.armL = [0.3, 0.16, 0.46]; P.foreL = [-0.72, -0.2, 0.16]; P.shield = [0.02, 0.14, 0.04];
    P.armR = [0.58, -0.14, -0.34]; P.foreR = [-0.58, 0.12, -0.12];
    P.binderL[2] = 0.18; P.binderR[2] = -0.18; P.binderL2[2] = 0.12; P.binderR2[2] = -0.12;
    P.leanX = 0.27; P.leanZ = -s * 0.05; P.bob = -0.07; P.up = 0.04;
    P.cableL = [0.08, 0, 0]; P.cableR = [0.08, 0, 0];
    return applyPose(A, P, 2.2, 2.24);
  }

  if (a === 'light') {
    const t = at / Math.max(1, ad), rec = Math.exp(-Math.pow((t - 0.29) / 0.14, 2)), prep = ez(clamp(t / 0.2));
    P.legL = [-0.16, 0, 0.08]; P.shinL = [0.28, 0, 0]; P.legR = [0.08, 0, -0.09]; P.shinR = [0.28, 0, 0];
    P.torso = [0.06, -0.06, 0]; P.chest = [0.05 - rec * 0.04, -0.2, -0.02]; P.head = [-0.02, 0.14, 0]; P.eyeX = 0.02;
    P.armR = [-1.2 + rec * 0.28, -0.04, -0.18]; P.foreR = [-0.4 + rec * 0.3, 0.05, 0]; P.handR = [0, 0, 0];
    P.armL = [-0.8, 0.32, 0.48]; P.foreL = [-1.15, -0.32, 0.24]; P.shield = [0.02, 0.14, 0];
    P.shoulderR = [-0.1 * prep, 0, 0];
    P.binderL[2] += 0.08 * prep + rec * 0.1; P.binderR[2] -= 0.08 * prep + rec * 0.1;
    P.binderL2[2] += 0.05 * prep; P.binderR2[2] -= 0.05 * prep;
    P.leanX = 0.045 - rec * 0.075; P.bob = -0.02 - rec * 0.03;
    return applyPose(A, P, 2.2, 2.24);
  }

  if (a === 'heavy') {
    const wT = Math.max(1, hw), dtf = at - hw;
    const prep = ez(clamp(at / Math.max(1, wT * 0.78)));
    const rec = dtf >= 0 ? Math.exp(-dtf / 5.6) : 0;
    const slamming = dtf >= 0;
    const base = zkBase(Math.max(dep, 0.7));
    const W = {
      ...base, legL: [-0.26, 0, 0.12], shinL: [0.46, 0, 0], legR: [0.12, 0, -0.12], shinR: [0.46, 0, 0],
      torso: [-0.1, 0.3, -0.04], chest: [-0.1, 0.18, -0.06], head: [-0.02, -0.26, 0], eyeX: 0,
      armL: [-2.18, 0.16, -0.18], foreL: [-0.5, -0.12, 0.2], shoulderL: [-0.18, 0, 0.18], shield: [0.06, 0.1, 0],
      armR: [0.24, -0.2, -0.36], foreR: [-0.72, 0.14, -0.12],
      binderL: [0, 0, 0.12], binderR: [0, 0, -0.12], binderL2: [0, 0, 0.06], binderR2: [0, 0, -0.06],
      leanX: -0.05, bob: -0.18, up: 0,
    };
    const H = {
      ...base, legL: [-0.5, 0, 0.14], shinL: [0.76, 0, 0], legR: [0.2, 0, -0.14], shinR: [0.66, 0, 0],
      torso: [0.34, -0.14, 0.04], chest: [0.26, -0.1, 0.03], head: [-0.16, 0.1, 0], eyeX: 0,
      armL: [-0.06, 0.2, 0.22], foreL: [-0.28, -0.1, 0.16], shoulderL: [0.1, 0, 0.05], shield: [0.04, 0.16, 0],
      armR: [-0.16, -0.12, -0.42], foreR: [-0.82, 0.14, -0.14],
      binderL: [0, 0, 0.2], binderR: [0, 0, -0.2], binderL2: [0, 0, 0.13], binderR2: [0, 0, -0.13],
      leanX: 0.18, bob: -0.24, up: 0,
    };
    let Q;
    if (!slamming) Q = mixPose(base, W, prep);
    else Q = mixPose(H, base, ez(clamp((at - hw) / Math.max(1, ad - hw))));
    if (slamming) {
      const vibr = rec * 0.03;
      Q.bob -= vibr; Q.torso[2] += Math.sin(A.spin * 40) * 0.01 * rec;
      Q.armL[0] += rec * 0.08; Q.shield[0] -= rec * 0.04;
    }
    return applyPose(A, Q, 2.2, 2.24);
  }

  if (a === 'skill') {
    const t = at / Math.max(1, ad), q = ez(clamp((t - 0.2) / 0.3)), c = 1 - q;
    P.legL = [-0.18 - 0.14 * c, 0, 0.13 + 0.04 * c]; P.shinL = [0.28 + 0.28 * c, 0, 0];
    P.legR = [0.02 - 0.08 * c, 0, -0.13 - 0.04 * c]; P.shinR = [0.28 + 0.26 * c, 0, 0];
    P.torso = [0.06 + 0.1 * q, 0.03, 0]; P.chest = [0.04 + 0.1 * q, -0.1, 0]; P.head = [-0.14 * q, 0.02, 0]; P.eyeX = 0;
    P.armL = [-0.52, 0.1, 0.52 + 0.2 * q]; P.foreL = [-0.92 + 0.18 * q, -0.22, 0.18]; P.shield = [0.02, 0.16 * q, 0];
    P.armR = [-0.54, -0.1, -0.5 - 0.3 * q]; P.foreR = [-0.82 + 0.14 * q, 0.12, -0.12];
    P.binderL[2] = 0.22 + Math.sin(A.spin * 26) * 0.035 * q; P.binderR[2] = -0.22 - Math.sin(A.spin * 26) * 0.035 * q;
    P.binderL2[2] = 0.14; P.binderR2[2] = -0.14;
    P.cableL = [0.08 * q, 0, 0]; P.cableR = [0.08 * q, 0, 0];
    P.leanX = 0.05 + 0.16 * q; P.leanZ = Math.sin(A.spin * 20) * 0.01 * q; P.up = 0.14 * q; P.bob = -0.2 * c;
    return applyPose(A, P, 2.2, 2.24);
  }

  if (a === 'melee') {
    const hitAt = 0.42, t = at / Math.max(1, ad), u1 = clamp(t / hitAt), u2 = clamp((t - hitAt) / 0.22), u3 = clamp((t - hitAt - 0.22) / 0.36);
    const ci = (at < hitAt * ad ? combo + (comboT > 0 ? 1 : 0) : combo) % 3;
    const st = zkBase(Math.max(dep, 0.55));
    st.legL = [-0.4, 0, 0.12]; st.shinL = [0.5, 0, 0]; st.legR = [0.24, 0, -0.12]; st.shinR = [0.4, 0, 0];
    st.leanX = 0.1; st.bob = -0.08; st.shield = [0.04, 0.16, 0.02]; st.eyeX = 0.02;
    st.armL = [-0.78, 0.3, 0.5]; st.foreL = [-1.14, -0.3, 0.22];
    let W, H;
    if (ci === 0) {
      W = { ...st, torso: [-0.06, -0.58, 0], chest: [-0.06, -0.42, -0.05], head: [0, 0.56, 0], armR: [-2.32, 0.24, -0.64], foreR: [-0.58, 0.05, -0.1], leanX: 0.02, bob: -0.05, binderL: [0, 0, 0.08], binderR: [0, 0, 0.24] };
      H = { ...st, torso: [0.14, 0.5, 0.05], chest: [0.14, 0.6, 0.08], head: [-0.05, -0.34, 0], armR: [-0.72, -0.26, 0.64], foreR: [-0.2, -0.06, 0.1], leanX: 0.22, bob: -0.15, legL: [-0.56, 0, 0.12], shinL: [0.66, 0, 0], binderL: [0, 0, 0.26], binderR: [0, 0, -0.02] };
    } else if (ci === 1) {
      W = { ...st, torso: [0.02, 0.48, -0.05], chest: [-0.02, 0.54, -0.08], head: [0, -0.42, 0], armR: [-1.46, -0.22, 0.88], foreR: [-0.92, 0.1, 0.2], leanX: 0.04, bob: -0.06, binderL: [0, 0, 0.2], binderR: [0, 0, 0.02] };
      H = { ...st, torso: [0.12, -0.52, 0.06], chest: [0.12, -0.64, 0.08], head: [-0.04, 0.38, 0], armR: [-0.94, 0.26, -0.64], foreR: [-0.24, -0.08, -0.1], leanX: 0.19, bob: -0.14, legL: [-0.5, 0, 0.12], shinL: [0.58, 0, 0], binderL: [0, 0, 0.04], binderR: [0, 0, -0.2] };
    } else {
      W = { ...st, torso: [-0.22, 0.08, 0], chest: [-0.18, 0.04, 0], head: [0.14, 0, 0], armR: [-2.94, 0.04, -0.1], foreR: [-0.38, 0, 0], armL: [-1.3, 0.2, 0.34], foreL: [-0.68, -0.2, 0.18], leanX: -0.06, bob: -0.16, legL: [-0.32, 0, 0.14], shinL: [0.58, 0, 0], legR: [0.16, 0, -0.14], shinR: [0.56, 0, 0], binderL: [0, 0, 0.24], binderR: [0, 0, -0.24] };
      H = { ...st, torso: [0.4, 0.06, 0], chest: [0.28, -0.04, 0], head: [-0.22, 0.02, 0], armR: [-0.6, -0.04, 0.06], foreR: [-0.12, 0, 0], armL: [-0.24, 0.26, 0.52], foreL: [-0.86, -0.26, 0.2], leanX: 0.24, bob: -0.25, legL: [-0.68, 0, 0.14], shinL: [0.86, 0, 0], legR: [0.32, 0, -0.14], shinR: [0.7, 0, 0], binderL: [0, 0, -0.06], binderR: [0, 0, 0.06] };
    }
    let Q;
    if (t < hitAt) Q = mixPose(st, W, ez(u1));
    else if (t < hitAt + 0.22) Q = mixPose(W, H, ez(u2));
    else Q = mixPose(H, st, ez(u3));
    const lag = Math.sin(clamp((t - hitAt) / 0.5) * PI);
    Q.binderL[2] += -lag * 0.14; Q.binderR[2] += lag * 0.14;
    return applyPose(A, Q, 2.2, 2.24);
  }

  const mv = clamp(spd / 0.55, 0, 1);
  if (mv > 0.01) moveZaku(P, S, mv);
  if (hk > 0.002) {
    P.chest[1] += hs * hk * 0.34; P.torso[1] += hs * hk * 0.16; P.torso[2] += hs * hk * 0.1;
    P.head[1] -= hs * hk * 0.3; P.head[0] -= hk * 0.08;
    P.armL[0] -= hk * 0.16; P.armR[0] -= hk * 0.14; P.foreL[0] -= hk * 0.1;
    P.binderL[2] += hk * 0.08; P.binderR[2] -= hk * 0.08;
    P.eyeX = Math.max(-0.26, Math.min(0.26, P.eyeX + hs * hk * 0.2));
  }
  return applyPose(A, P, 2.2, 2.24);
}

export const MOTIONS = { perfect: perfectMotion, zaku: zakuMotion };
