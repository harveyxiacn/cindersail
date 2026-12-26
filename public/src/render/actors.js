// 会动的角色：把模型节点搭成骨架，按战斗状态摆姿势。动作由代码驱动，没有动画文件。
// 新机型用 motions.js 的骨骼动作层；旧机型沿用节点命名约定并在其上增加了呼吸、摆臂、落脚和受击反冲。
import { THREE, printMat } from './engine.js';
import { MOTIONS } from './motions.js';
const V = new THREE.Vector3(), clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), ez = (t) => t * t * (3 - 2 * t), out = (t) => 1 - (1 - t) * (1 - t);
const PARTY = new Set(['gun', 'gun2', 'mem', 'hangar', 'spray', 'tank', 'engine']);   // 同一船型的不同配置：战斗数据里没有的部位不画
const ZERO = [0, 0, 0];

export class Actor {
  constructor(scene, built, o = {}) {
    this.scene = scene; this.root = new THREE.Group(); this.body = new THREE.Group(); this.root.add(this.body); this.mat = printMat({ tint: o.tint || '#ffffff', heat: o.heat ?? 0.3 }); this.n = {}; this.base = {}; this.rot = {}; this.baseRot = {}; this.b = built; this.scale = (built.scale || 1) * (o.scale || 1);
    for (const k in built.nodes) {
      const d = built.nodes[k], g = new THREE.Group(); g.position.set(...d.at);
      const br = d.rot ? [...d.rot] : ZERO; this.baseRot[k] = br; g.rotation.set(br[0], br[1], br[2]);
      if (d.geo) { const m = new THREE.Mesh(d.geo, this.mat); m.frustumCulled = false; g.add(m); }
      this.n[k] = g; this.base[k] = g.position.clone(); this.rot[k] = [0, 0, 0]; (d.parent ? this.n[d.parent] : this.body).add(g);
    }
    this.root.scale.setScalar(this.scale); scene.add(this.root); this.fx = this.mat.uniforms.uFx.value; this.open = 0.15; this.ph = Math.random() * 6; this.lean = [0, 0]; this.flash = 0; this.fade = 0; this.dead = 0; this.kick = 0; this.cast = 0; this.castT = 1; this.lunge = 0; this.sw = 0; this.rise = 0; this.sink = 0; this.spin = 0; this.arch = 0; this.crouch = 0;
    this.hitK = 0; this.hitS = 1;
    this.motion = built.motion ? MOTIONS[built.motion] : null;
    this.sailQ = built.sails.map((s) => (typeof s[1] === 'number' ? new THREE.Vector3(Math.cos(s[1]), 0, -Math.sin(s[1])) : null));
    this.applySwaps('');
  }
  parts(u) { if (!u.parts?.length) return; for (const k of PARTY) if (this.n[k] && !u.parts.some((p) => p.id === k)) this.n[k].visible = false; }
  partOff(id) { const g = this.n[id]; if (g) g.visible = false; }
  // 关节角度平滑跟随目标；带静止朝向的骨骼在此基础上叠加。
  set(k, x = 0, y = 0, z = 0, f = 1) { const r = this.rot[k]; if (!r) return; const e = Math.min(1, this.k * f); r[0] += (x - r[0]) * e; r[1] += (y - r[1]) * e; r[2] += (z - r[2]) * e; const b = this.baseRot[k]; this.n[k].rotation.set(b[0] + r[0], b[1] + r[1], b[2] + r[2]); }
  off(k, x, y, z) { const g = this.n[k]; if (g) g.position.set(this.base[k].x + x, this.base[k].y + y, this.base[k].z + z); }
  // 受击反冲：由战斗画面在受伤事件里调用。
  react(power, side = 1) { this.hitK = Math.min(1.6, Math.max(this.hitK, power)); this.hitS = side >= 0 ? 1 : -1; }
  applySwaps(act) { if (!this.b.swaps) return; for (const [k, list] of this.b.swaps) { const g = this.n[k]; if (g) g.visible = list.includes(act); } }
  common(dt, u) {
    this.k = 1 - Math.exp(-dt * 16); this.flash = Math.max(0, this.flash - dt * 7); this.kick = Math.max(0, this.kick - dt * 5.5); this.lunge = Math.max(0, this.lunge - dt * 3.4); this.hitK = Math.max(0, this.hitK - dt * (3.2 + this.hitK * 1.8)); if (this.cast > 0) this.cast = Math.max(0, this.cast - dt); this.spin += dt;
    this.fx.y = this.flash; for (const [n, ax, sp] of this.b.spins) if (this.n[n]) this.n[n].rotation[ax] += sp * dt;
    this.b.sails.forEach(([n, ax, a, b, sc], i) => { const g = this.n[n], o = this.open, v = a + (b - a) * o + (this.flut || 0) * Math.sin(this.spin * 13 + i * 1.7) * 0.05; if (this.sailQ[i]) g.quaternion.setFromAxisAngle(this.sailQ[i], v); else g.rotation[ax] = v; if (sc) g.scale.set(sc[0] + (1 - sc[0]) * o, sc[1] + (1 - sc[1]) * o, sc[2] + (1 - sc[2]) * o); });
    // 新机型的翼和护板：姿态层会用自己的角度覆盖；敌方残响等不跑动作层的，按展开度摆好。
    if (this.b.hinges) for (const [n, ax, a, b, sc] of this.b.hinges) { const g = this.n[n]; if (!g) continue; const v = a + (b - a) * this.open; if (typeof ax === 'number') { g.quaternion.setFromAxisAngle(new THREE.Vector3(Math.cos(ax), 0, -Math.sin(ax)), v); } else { const br = this.baseRot[n] || ZERO; g.rotation.set(br[0], br[1], br[2]); g.rotation[ax] = (br[{ x: 0, y: 1, z: 2 }[ax]] || 0) + v; } if (sc) g.scale.set(sc[0] + (1 - sc[0]) * this.open, sc[1] + (1 - sc[1]) * this.open, sc[2] + (1 - sc[2]) * this.open); }
    for (const [n, x, y, d] of this.b.slides || []) { const e = 1 + d * this.open * 0.55; this.n[n].position.set(x * e, y * e, 0); }
  }
  // 机体
  frame(u, x, y, z, yaw, dt, hw) {
    const n = this.n, sx = Math.sin(yaw), cz = Math.cos(yaw), f = (u.vx * sx + u.vz * cz) / 20, s = (u.vx * cz - u.vz * sx) / 20, ground = y < 1.2, spd = Math.min(1.4, Math.hypot(f, s)), a = u.act, at = u.at;
    const wantOpen = a === 'vent' ? 1 : a === 'over' ? 0.8 : u.b.gust ? 0.8 : 0.1 + (u.heat / 100) * 0.22; this.open += (wantOpen - this.open) * (1 - Math.exp(-dt * (a === 'vent' ? 13 : 6))); this.flut = a === 'vent' ? 1.4 : spd * 0.6;
    this.common(dt, u); this.ph += dt * (2 + spd * 9.5); const p = this.ph, k = this.k;
    if (!u.alive) this.dead = Math.min(1, this.dead + dt * 1.6); else this.dead = Math.max(0, this.dead - dt * 3);
    const dash = a === 'dash', lp = clamp(f * 0.3 + (dash ? 0.45 * Math.sign(f || 1) : 0), -0.6, 0.75), lr = clamp(-s * 0.26, -0.5, 0.5); this.lean[0] += (lp - this.lean[0]) * k * 0.7; this.lean[1] += (lr - this.lean[1]) * k * 0.7;
    let bob = ground && spd > 0.15 ? Math.abs(Math.sin(p)) * 0.28 * spd : Math.sin(p * 0.8) * (ground ? 0.06 : 0.35);
    const w = ground ? Math.min(1, spd) : 0;
    this.applySwaps(a);
    let pose = { bob, up: 0, leanX: this.lean[0], leanZ: this.lean[1], bx: 0, bz: 0, by: 0 };
    if (this.motion) {
      const S = { a, at, ad: u.ad || 1, f, s, spd, ground, p, dt, hw, combo: u.v?.combo || 0, comboT: u.v?.comboT || 0, open: this.open, dead: this.dead, w, dash, kick: this.kick };
      const o = this.motion(this, u, S); if (o) pose = { ...pose, ...o };
    } else {
      // —— 原有帆机的通用骨架动作 ——
      let up = 0, tx = 0, ty = 0, back = 0; const leg = (id, ph, sgn = 1) => { const sw = Math.sin(p + ph) * 0.62 * w; this.set('leg' + id, ground ? -sw * Math.sign(f || 1) * 1 : 0.35 + Math.sin(p * 0.5 + ph) * 0.06, 0, ground ? 0 : 0); this.set('shin' + id, ground ? Math.max(0, Math.cos(p + ph)) * 0.75 * w : 0.55, 0, 0); };
      if (n.legL) { leg('L', 0); leg('R', Math.PI); } else if (n.leg3) { leg(0, 0); leg(1, Math.PI); leg(2, Math.PI); leg(3, 0); } else if (n.leg2) { leg(0, 0); leg(1, 2.1); leg(2, 4.2); }
      let aL = [0.1, 0, 0.12], aR = [0.1, 0, -0.12], fL = [0.1, 0, 0], fR = [0, 0, 0], g = 0; const aim = -0.15;
      if (a === 'light') { const t = at / Math.max(1, u.ad); this.kick = Math.max(this.kick, t < 0.4 ? 0.5 : 0); aR = [aim, 0.1, -0.1]; }
      if (a === 'heavy') { const t = at / Math.max(1, hw || 18); if (t < 1) { back = ez(clamp(t)); aR = [-0.35 * back, -0.3 * back, -0.2]; aL = [-0.9 * back, 0.3, 0.3]; ty = 0.35 * back; tx = -0.12 * back; up = -0.4 * back; } else { const q = out(clamp((at - hw) / 8)); aR = [0.25 * (1 - q), 0.25, 0]; aL = [0.4, 0, 0.4]; ty = -0.3 * (1 - q); tx = 0.2 * (1 - q); } g = back; }
      if (a === 'melee') { const t = at / Math.max(1, u.ad), c = u.v.combo % 3, q = t < 0.42 ? -ez(t / 0.42) : 1 - out(clamp((t - 0.42) / 0.4)) * 1; const h = t < 0.42 ? q : q * 1.7; if (c === 0) { ty = h * -0.9; aR = [-1.2, h * 1.3, -0.3]; fR = [0, h * 0.5, 0]; } else if (c === 1) { ty = h * 0.9; aL = [-1.2, -h * 1.3, 0.3]; fL = [0, -h * 0.5, 0]; } else { tx = h * 0.7; aR = [-2.2 + Math.max(0, h) * 2.0, 0.2, -0.2]; aL = [-2.2 + Math.max(0, h) * 2.0, -0.2, 0.2]; } }
      if (a === 'vent') { tx = -0.16; aL = [0.4, 0, 0.75]; aR = [0.4, 0, -0.75]; up = 0.25; } if (a === 'over') { tx = 0.42; aL = [0.5, 0, 0.1]; aR = [0.5, 0, -0.1]; up = -0.9; }
      if (a === 'skill') { const t = ez(clamp(at / Math.max(1, u.ad) * 2)); tx = -0.14 * t; aL = [-1.6 * t, 0, 0.5 * t]; aR = [-1.6 * t, 0, -0.5 * t]; up = 0.5 * t; } if (dash) { aL = [0.9, 0, 0.35]; aR = [0.9, 0, -0.35]; }
      if (n.bar) { aL = aL.map((v, i) => (i === 0 ? -v * 0.8 : v)); aR = aR.map((v, i) => (i === 0 ? -v * 0.8 : v)); }     // 倒吊的人偶：手臂方向相反
      if (n.breech && (!a || a === 'idle')) { fL = [n.shield ? .34 : .84, -.09, 0]; fR = [.24, .04, 0]; }
      // 非炮座机体的呼吸、摆臂和头部跟随：让旧帆机也不那么僵。
      if (!n.breech && (!a || a === 'idle')) {
        const br = Math.sin(p * 0.62), sw = Math.sin(p) * w;
        tx += br * 0.012; ty += sw * 0.13 + br * 0.035; aL[0] -= sw * 0.3 - br * 0.03; aR[0] += sw * 0.3 + br * 0.03;
        aL[2] += br * 0.025 + Math.abs(sw) * 0.02; aR[2] -= br * 0.025 + Math.abs(sw) * 0.02;
      }
      if (n.breech) {
        // 炮管在导轨内后坐。迈步时让同侧裙甲避开大腿，踝关节抵消小腿俯仰。
        if (n.shield) n.shield.rotation.set(-.31, -.55, 0);
        this.off('breech', 0, 0, -.65 * this.kick - .16 * back);
        this.set('head', -.46 * tx, -.55 * ty + .06 * Math.sin(p * .5));
        for (const side of ['L', 'R']) {
          const thigh = this.rot['leg' + side][0], shin = this.rot['shin' + side][0];
          this.set('foot' + side, ground ? -thigh - shin - this.lean[0] : .18, side === 'L' ? .14 : -.14);
          this.set('skirt' + side, Math.min(0, thigh) * .85);
          this.set('mantle' + side, -this.rot['arm' + side][0] * .54);
        }
      }
      if (n.jib0) for (let i = 0; i < 4; i++) { const q = a === 'melee' ? Math.sin((at / u.ad) * 6.28 + i) * 0.8 : a === 'heavy' ? back * 0.7 : Math.sin(p * 0.5 + i) * 0.08; this.set('jib' + i, -q * 0.6, 0, q * (i % 2 ? 0.3 : -0.3)); this.set('claw' + i, q, 0, 0); }
      if (n.neck) this.set('neck', a === 'melee' ? 0.5 : -0.08 + Math.sin(p) * 0.05 * w, 0, 0); if (n.tail) this.set('tail', -f * 0.5, 0, -s * 0.5); if (n.gun) { this.off('gun', 0, 0, -this.kick * 1.1 - g * 0.5); }
      for (let i = 0; i < (this.b.tape || 0); i++) { this.set('tape' + i, 0.12 + clamp(f, -0.4, 1.4) * 0.16 + Math.sin(p * 1.2 - i * 0.8) * 0.12, 0, Math.cos(p * 0.9 - i * 0.7) * 0.05); const c = 0.55 + (u.heat / 100) * 0.95; n['tape' + i].scale.y = i ? 1 : c; }
      // 受击反冲叠在躯干和另一只手臂上
      const hk = this.hitK, hs = this.hitS;
      if (hk > 0.002) { ty += hs * hk * 0.35; tx -= hk * 0.06; aL[0] -= hk * 0.14; aR[0] -= hk * 0.14; }
      this.set('torso', tx, ty, 0); this.set('armL', ...aL); this.set('armR', ...aR); if (!this.b.sails.some((q) => q[0] === 'foreL')) { this.set('foreL', ...fL); this.set('foreR', ...fR); }
      if (!n.breech && n.head) this.set('head', -tx * 0.35 + Math.sin(p * 0.5) * 0.022 - hk * 0.06, -ty * 0.55 + Math.sin(p * 0.33) * 0.035 - hs * hk * 0.25, 0);
      // 有踝关节的通用机体，落脚时把脚掌放平
      if (!n.breech && n.footL && n.footR && n.shinL && n.shinR) {
        if (ground) { this.set('footL', -(this.rot.legL[0] + this.rot.shinL[0]), 0, 0); this.set('footR', -(this.rot.legR[0] + this.rot.shinR[0]), 0, 0); }
        else { this.set('footL', 0.18, 0, 0); this.set('footR', 0.18, 0, 0); }
      }
      pose = { bob, up, leanX: this.lean[0] - this.kick * 0.07, leanZ: this.lean[1], bx: 0, bz: 0, by: 0 };
    }
    const hk = this.hitK, hs = this.hitS;
    this.root.position.set(x, y + pose.bob + pose.up - this.dead * 1.5, z);
    this.root.rotation.set(0, yaw, 0);
    this.body.rotation.set(pose.leanX + pose.bx - hk * 0.085 + this.dead * 1.15, 0, pose.leanZ + pose.bz + hs * hk * 0.095 + this.dead * 0.3);
    this.body.position.y = pose.by || 0;
    this.fx.x = u.alive ? clamp(u.heat / 100) : 0.02; if (a === 'over') this.fx.x = 0.75 + Math.sin(this.spin * 22) * 0.25; this.fx.z += ((u.b.stealth ? 0.55 : u.alive ? 0 : 0.3) - this.fx.z) * k; this.fx.w = this.dead * 0.6;
  }
  // 精英、头目、舰艇、首领
  foe(u, x, y, z, yaw, dt, B) {
    const n = this.n, sx = Math.sin(yaw), cz = Math.cos(yaw), f = (u.vx * sx + u.vz * cz) / 14, s = (u.vx * cz - u.vz * sx) / 14, spd = Math.min(1.3, Math.hypot(f, s)), big = u.kind === 'boss' || u.kind === 'ship' || u.kind === 'sat', stag = u.stag > 0 || u.stun > 0;
    this.open += ((u.cast ? 0.9 : 0.55) - this.open) * (1 - Math.exp(-dt * 5)); this.flut = 0.4; this.common(dt, u); this.ph += dt * (1.6 + spd * 6); const p = this.ph, k = this.k; const wind = this.cast > 0 ? ez(1 - this.cast / this.castT) : 0, hit = this.lunge;
    if (n.legL && n.shinL) { const w = Math.min(1, spd); for (const [id, q] of [['L', 0], ['R', Math.PI]]) { this.set('leg' + id, -Math.sin(p + q) * 0.6 * w); this.set('shin' + id, Math.max(0, Math.cos(p + q)) * 0.7 * w); } }
    if (n.torso && !big) this.set('torso', stag ? 0.5 : -wind * 0.22 + hit * 0.35, wind * 0.35 - hit * 0.6, 0); if (n.armL) this.set('armL', -wind * 1.4 + hit * 0.6, 0, 0.1); if (n.armR && !n.armA) this.set('armR', -wind * 1.4 + hit * 0.6, 0, -0.1);
    const d = u.def; let bobY = 0, rx = 0, rz = 0;
    if (u.kind === 'ship' || (u.kind === 'boss' && /tingchao|liangan|lanjiang/.test(d)) || u.ai === 'ship') { bobY = Math.sin(this.spin * 0.7 + u.id) * 0.8; rz = Math.sin(this.spin * 0.5 + u.id) * 0.025; rx = -hit * 0.04; }
    else if (big && u.kind !== 'sat') { rx = -wind * 0.05 + hit * 0.06 + (stag ? 0.16 : 0); }
    if (d === 'wumian') { const w = Math.min(1, spd * 5) || 0; ['legL', 'legR', 'legB'].forEach((id, i) => { this.set(id, Math.sin(p * 0.6 + i * 2.1) * 0.13 * w, 0, 0); this.off(id, 0, Math.max(0, Math.sin(p * 0.6 + i * 2.1 + 1.5)) * 1.8 * w, 0); }); bobY = Math.sin(p * 1.2) * 0.3 * w; if (n.lamp) n.lamp.rotation.y += dt * (0.5 + wind * 3); }
    if (d === 'heng') { const t = Math.sin(this.spin * 0.7) * 0.05 + wind * 0.1; this.off('panL', 0, Math.sin(this.spin * 0.7) * 0.9 + wind * 2, 0); this.off('panR', 0, -Math.sin(this.spin * 0.7) * 0.9 - wind * 2, 0); this.set('gavel', -wind * 1.0 + hit * 1.0, 0, t); }
    if (d === 'minglu') { this.set('armL', -wind * 0.9 + hit * 0.7 + Math.sin(p * 0.5) * 0.06, 0, 0.05); this.set('armR', -wind * 0.9 + hit * 0.7 - Math.sin(p * 0.5) * 0.06, 0, -0.05); this.set('tags', Math.sin(this.spin) * 0.04, 0, 0); }
    if (d === 'weijing') { this.set('armA', -wind * 0.6 + Math.sin(this.spin * 0.9) * 0.1); this.set('armB', -wind * 0.6 - Math.sin(this.spin * 0.9) * 0.1); if (B.st.rule === 'flip' || true) this.off('hopper', 0, Math.sin(this.spin) * 0.2, 0); }
    if (d === 'sichen') { if (n.hour) n.hour.rotation.z -= dt * (0.1 + wind * 0.6); if (n.minute) n.minute.rotation.z -= dt * (0.4 + wind * 2); if (n.pend) n.pend.rotation.z = Math.sin(this.spin * 1.6) * 0.32; if (n.ringp) n.ringp.rotation.z += dt * 0.2; }
    if (u.kind === 'sat') { const c = u.chg ? 1 - u.chg.t / u.chg.max : 0; for (let i = 1; i < 7; i++) this.set('p' + i, 0, (i - 3.5) * -0.14 * c, 0); if (n.core) n.core.rotation.z += dt * (0.2 + c * 2); this.fx.x = 0.35 + c * 0.65; }
    this.sink += ((u.hide ? 1 : 0) - this.sink) * (1 - Math.exp(-dt * 3.5)); this.root.position.set(x, y + bobY - this.sink * (u.h + 26), z); this.root.rotation.set(0, yaw, 0);
    const hk = this.hitK, hs = this.hitS;
    this.body.rotation.set(rx + clamp(f * 0.12, -0.2, 0.25) * (big ? 0.3 : 1) - hk * 0.05, 0, rz - clamp(s * 0.12, -0.2, 0.2) * (big ? 0.2 : 1) + hs * hk * 0.07);
    if (u.kind !== 'sat') { const h = 0.45 + wind * 0.5 + (stag ? Math.sin(this.spin * 24) * 0.2 : 0); this.fx.x += (clamp(h) - this.fx.x) * k; } this.fx.z += ((u.echo ? 0.42 : 0) - this.fx.z) * k; this.fx.w = u.echo ? 0.35 : u.b?.guard ? 0.3 : u.twinLock || u.guarded ? 0.28 : 0;
  }
  dispose() { this.scene.remove(this.root); this.mat.dispose(); for (const k in this.b.nodes) this.b.nodes[k].geo?.dispose(); }
}
