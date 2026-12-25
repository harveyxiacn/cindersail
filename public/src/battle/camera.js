// 三种打法三套镜头：手操跟身、定格俯瞰、放映自动切镜。
import { THREE } from '../render/engine.js';
const wrap = (a) => { a = (a + Math.PI) % 6.283185; return a < 0 ? a + Math.PI : a - Math.PI; }, V3 = (x, y, z) => new THREE.Vector3(x, y, z);
export class Rig {
  constructor(cam, R) { this.cam = cam; this.R = R; this.pos = V3(0, 30, -R); this.look = V3(0, 6, 0); this.yaw = 0; this.off = 0; this.pit = 0.36; this.zoom = 1; this.oy = 0.5; this.op = 0.82; this.mode = 'hand'; this.shake = 0; this.shot = 0; this.st = 0; this.cut = true; this.fov = 56; this.idle = 9; this.t = 0; this.inset = [0, 0]; this.iy = 0; }
  set(mode) { if (this.mode === mode) return; this.mode = mode; this.st = 0; if (mode === 'macro') this.oy = this.yaw; }
  drag(dx, dy) { this.idle = 0; if (this.mode === 'hand') { this.off = Math.max(-2.6, Math.min(2.6, this.off - dx * 0.0042)); this.pit = Math.max(0.1, Math.min(1.0, this.pit + dy * 0.003)); } else { this.oy -= dx * 0.005; this.op = Math.max(0.2, Math.min(1.35, this.op + dy * 0.004)); this.manual = 6; } }
  wheel(d) { this.zoom = Math.max(0.6, Math.min(1.7, this.zoom * (d > 0 ? 1.08 : 0.93))); }
  // me/tgt: {x,y,z,u}
  update(dt, me, tgt, center, B) {
    this.t += dt; this.idle += dt; const c = this.cam, tall = c.aspect < 1 ? 1.32 : c.aspect < 1.4 ? 1.12 : 1; let P, L, k = 7, fov = 56;
    if (this.mode === 'hand' && me) {
      const big = tgt ? Math.min(1, (tgt.u.h || 8) / 38) : 0; if (tgt) { const a = Math.atan2(tgt.x - me.x, tgt.z - me.z), d = Math.hypot(tgt.x - me.x, tgt.z - me.z); this.yaw += wrap(a - this.yaw) * (1 - Math.exp(-dt * (d < 9 ? 1.4 : 4.6))); if (this.idle > 1.6) this.off *= Math.exp(-dt * 1.5); } else { this.yaw += this.off; this.off = 0; }
      const y = this.yaw + this.off, d = (23 + big * 13) * this.zoom * tall, h = 6 + Math.sin(this.pit) * d; P = V3(me.x - Math.sin(y) * d * Math.cos(this.pit), me.y + h, me.z - Math.cos(y) * d * Math.cos(this.pit)); const f = 15 + big * 7; L = V3(me.x + Math.sin(y) * f, me.y + 5.4 + big * 7, me.z + Math.cos(y) * f); k = 11; fov = 57 + (me.u.act === 'dash' ? 7 : 0);
    } else if (this.mode === 'macro') {
      const m = center, free = Math.max(0.5, 1 - (this.inset[0] + this.inset[1]) / (this.h || 720)), d = Math.min(this.R * 1.7, (38 + m.s * 1.45) / free) * this.zoom * tall; P = V3(m.x - Math.sin(this.oy) * d * Math.cos(this.op), m.y * 0.5 + d * Math.sin(this.op), m.z - Math.cos(this.oy) * d * Math.cos(this.op)); L = V3(m.x, m.y * 0.6 + 4, m.z); k = 4.6; fov = 46;
    } else {
      this.st -= dt; if (this.manual > 0) this.manual -= dt; const f = me || center; if (this.st <= 0) { this.shot = (this.shot + 1 + ((B.t >> 3) % 2)) % 4; this.st = [8, 6.5, 6, 5.5][this.shot]; this.cut = true; this.sa = B.t * 0.7; }
      if (this.manual > 0) { const d = 62 * this.zoom * tall, m = center; P = V3(m.x - Math.sin(this.oy) * d * Math.cos(this.op), m.y * 0.5 + d * Math.sin(this.op), m.z - Math.cos(this.oy) * d * Math.cos(this.op)); L = V3(m.x, m.y * 0.6 + 4, m.z); this.st = 0.1; this.cut = false; }
      else { const a = tgt ? Math.atan2(tgt.x - f.x, tgt.z - f.z) : this.sa, big = tgt ? Math.min(1, tgt.u.h / 38) : 0, e = this.st;
        if (this.shot === 0) { const o = this.sa + this.t * 0.07, d = (54 + center.s * 0.34) * tall; P = V3(center.x + Math.sin(o) * d, 25 + center.y * 0.5, center.z + Math.cos(o) * d); L = V3(center.x, center.y * 0.7 + 6 + big * 5, center.z); }
        else if (this.shot === 1) { const y = a + 0.42, d = (25 + big * 10) * tall; P = V3(f.x - Math.sin(y) * d, f.y + 11, f.z - Math.cos(y) * d); L = V3(f.x + Math.sin(a) * 16, f.y + 7 + big * 8, f.z + Math.cos(a) * 16); }
        else if (this.shot === 2) { const y = a + 1.45, d = 31 * tall; P = V3(f.x + Math.sin(y) * d + Math.sin(a) * 6, f.y + 7, f.z + Math.cos(y) * d + Math.cos(a) * 6); L = V3(f.x + Math.sin(a) * 9, f.y + 6, f.z + Math.cos(a) * 9); }
        else { const g = tgt || f, d = (g.u?.r || 3) + 22; P = V3(g.x + Math.sin(a + 0.35) * d * 0.9, (g.y || 0) + 9 + big * 22, g.z + Math.cos(a + 0.35) * d * 0.9); L = V3(f.x, f.y + 6, f.z); } k = 3.2; fov = 50; }
    }
    const q = this.cut ? 1 : 1 - Math.exp(-dt * k); this.cut = false; this.pos.lerp(P, q); this.look.lerp(L, Math.min(1, q * 1.25)); const lim = this.R * 1.55, r = Math.hypot(this.pos.x, this.pos.z); if (r > lim) { this.pos.x *= lim / r; this.pos.z *= lim / r; } if (this.pos.y < 2.2) this.pos.y = 2.2;
    this.fov += (fov - this.fov) * (1 - Math.exp(-dt * 6)); this.shake = Math.max(0, this.shake - dt * 2.6); const s = this.shake * this.shake * (this.soft ? 0.25 : 1), t = this.t * 38; c.position.set(this.pos.x + Math.sin(t) * s, this.pos.y + Math.sin(t * 1.3 + 1) * s, this.pos.z + Math.cos(t * 0.9) * s); c.lookAt(this.look.x, this.look.y + Math.sin(t * 1.1) * s * 0.6, this.look.z); // 画面中心让到界面没遮住的那块区域
    const iy = (this.inset[1] - this.inset[0]) / 2; this.iy += (iy - this.iy) * q; c.fov = this.fov; if (Math.abs(this.iy) > 0.5) c.setViewOffset(this.w, this.h, 0, this.iy, this.w, this.h); else if (c.view?.enabled) c.clearViewOffset(); else c.updateProjectionMatrix();
  }
}
