// 键鼠、触屏、手柄统一成一份输入状态。
import { BTN } from '../../shared/kernel.js';
const MAP = { KeyF: 'melee', ShiftLeft: 'dash', ShiftRight: 'dash', KeyR: 'vent', KeyC: 'vent', KeyE: 'skill', KeyJ: 'light', KeyK: 'heavy' };
export class Input {
  constructor(el, on) {
    this.el = el; this.on = on; this.k = new Set(); this.b = 0; this.tap = 0; this.mx = 0; this.mz = 0; this.stick = null; this.touch = matchMedia('(pointer:coarse)').matches; this.drags = new Map(); this.lyq = 0; this.off = []; this.auto = false; this.pad = 0;
    const L = (t, e, f, o) => { t.addEventListener(e, f, o); this.off.push(() => t.removeEventListener(e, f, o)); };
    L(window, 'keydown', (e) => { if (e.target.closest?.('input,textarea,select,.veil')) {
      if (e.code === 'Escape' && e.target.closest?.('.menu')) on.key(e.code);
      return;
    } if (['Tab', 'Space', 'ControlLeft'].includes(e.code)) e.preventDefault(); if (e.repeat) return; if (on.hand()) { if (MAP[e.code]) this.press(MAP[e.code]); this.k.add(e.code); } on.key(e.code, e); });
    L(window, 'keyup', (e) => { this.k.delete(e.code); if (MAP[e.code]) this.release(MAP[e.code]); }); L(window, 'blur', () => this.reset());
    const mouseAction = (button) => button === 2 ? 'heavy' : button === 1 ? 'melee' : 'light';
    // 鼠标同时按两键时，pointerup 只在最后一个键松开时触发。
    L(el, 'mousedown', (e) => { if (!this.touch && on.hand() && e.button <= 2) this.press(mouseAction(e.button)); });
    L(window, 'mouseup', (e) => { if (e.button <= 2) this.release(mouseAction(e.button)); });
    L(el, 'pointerdown', (e) => { this.touch = e.pointerType === 'touch'; if (e.pointerType === 'mouse' && on.hand() && !document.pointerLockElement && !this.noLock) { try { const r = el.requestPointerLock?.(); r?.catch?.(() => {}); } catch { /* 有些浏览器不给锁定，照常玩 */ } } el.setPointerCapture?.(e.pointerId); const left = !this.stick && this.touch && on.hand() && e.clientX < innerWidth * 0.45 && e.clientY > innerHeight * 0.3; this.drags.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now(), stick: left, hand: on.hand() && !this.touch, b: e.button }); if (left) { this.stick = { x: e.clientX, y: e.clientY, dx: 0, dy: 0 }; on.stick(this.stick); } });
    L(window, 'pointermove', (e) => { if (document.pointerLockElement === el) { on.drag(e.movementX, e.movementY); return; } const d = this.drags.get(e.pointerId); if (!d) { if (e.pointerType === 'mouse') on.hover(e.clientX, e.clientY); return; } if (d.stick) { let dx = e.clientX - d.sx, dy = e.clientY - d.sy; const l = Math.hypot(dx, dy), m = 56; if (l > m) { dx *= m / l; dy *= m / l; } this.stick.dx = dx; this.stick.dy = dy; on.stick(this.stick); } else on.drag(e.clientX - d.x, e.clientY - d.y); d.x = e.clientX; d.y = e.clientY; });
    const up = (e) => { if (e.type === 'pointercancel' && e.pointerType === 'mouse') this.reset(); const d = this.drags.get(e.pointerId); if (!d) return; this.drags.delete(e.pointerId); if (d.stick) { this.stick = null; on.stick(null); } else if (!d.hand && e.type === 'pointerup' && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < 9 && performance.now() - d.t < 420) on.click(e.clientX, e.clientY, d.b); }; L(window, 'pointerup', up); L(window, 'pointercancel', up);
    L(el, 'wheel', (e) => { e.preventDefault(); on.wheel(e.deltaY); }, { passive: false }); L(el, 'contextmenu', (e) => e.preventDefault());
  }
  reset() {
    this.k.clear(); this.tap = this.b = 0; this.drags.clear();
    if (this.stick) { this.stick = null; this.on.stick(null); }
  }
  press(n) { this.b |= BTN[n]; this.tap |= BTN[n]; } release(n) { this.b &= ~BTN[n]; }
  // 相机朝向下的移动向量
  read(yaw) {
    let f = 0, r = 0; const k = this.k; if (k.has('KeyW') || k.has('ArrowUp')) f++; if (k.has('KeyS') || k.has('ArrowDown')) f--; if (k.has('KeyD') || k.has('ArrowRight')) r++; if (k.has('KeyA') || k.has('ArrowLeft')) r--; if (this.stick) { r += this.stick.dx / 50; f -= this.stick.dy / 50; } let b = this.b | this.tap; this.tap = 0;
    const g = navigator.getGamepads?.()[0]; if (g?.connected) { const z = (v = 0) => (Math.abs(v) < 0.16 ? 0 : v); r += z(g.axes[0]); f -= z(g.axes[1]); if (z(g.axes[2]) || z(g.axes[3])) this.on.drag(z(g.axes[2]) * 13, z(g.axes[3]) * 9); const P = (i) => g.buttons[i]?.pressed; if (P(7)) b |= BTN.light; if (P(6)) b |= BTN.heavy; if (P(2)) b |= BTN.melee; if (P(0)) b |= BTN.dash; if (P(1)) b |= BTN.vent; if (P(3)) b |= BTN.skill; let now = 0; for (const [i, c] of [[12, 'Space'], [13, 'KeyZ'], [5, 'KeyQ'], [4, 'KeyX'], [9, 'Escape'], [8, 'Tab']]) if (P(i)) { now |= 1 << i; if (!(this.pad & (1 << i))) this.on.key(c); } this.pad = now; }
    const l = Math.hypot(f, r); if (l > 1) { f /= l; r /= l; } if (this.auto) b |= BTN.light; const s = Math.sin(yaw), c = Math.cos(yaw), q = (v) => Math.round(v * 50) / 50; return { mx: q(s * f - c * r), mz: q(c * f + s * r), b };
  }
  dispose() { for (const f of this.off) f(); if (document.pointerLockElement) document.exitPointerLock?.(); }
}
