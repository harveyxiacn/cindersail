// 把战斗状态画出来。只读 B，不改 B；每 tick 调一次 tick()，每帧调一次 frame()。
import { THREE, env, printMat, Inst } from '../render/engine.js';
import { World, mixHex } from '../render/world.js';
import { Fx, rgb } from '../render/fx.js';
import { Actor } from '../render/actors.js';
import { buildMech } from '../render/mechs.js';
import { buildFoe, flatFoe } from '../render/foes.js';
import { Rig } from './camera.js';
import { defOf, partPos, partLocked, layerOf } from '../../shared/kernel.js';
import { FRAMES, PILOTS } from '../../shared/frames.js';
import { VOLUMES } from '../../shared/stages.js';
import { sfx } from '../audio.js';

const wrap = (a) => { a = (a + Math.PI) % 6.283185; return a < 0 ? a + Math.PI : a - Math.PI; }, lerp = (a, b, t) => a + (b - a) * t;
const NUM = '"Cindersail Numerals", "Cindersail Serif", sans-serif', TXT = '"Cindersail Serif", "Songti SC", serif';
export const mechPal = (id, P) => ({ a: P.light, b: VOLUMES[FRAMES[id].vol - 1].pal.mid, d: P.ink, m: '#8b9196', s: '#2a1512' });
export const foePal = (P, team = 1) => (team === 2 ? { a: P.sun, b: mixHex(P.deep, P.mid, 0.35), d: P.ink, m: '#6f6a66', s: '#2a1512' } : { a: P.foe2, b: P.foe, d: P.ink, m: '#6f6a66', s: '#2a1512' });

export class BattleView {
  constructor(E, canvas2d, B, meId, o = {}) {
    this.E = E; this.B = B; this.me = meId; this.o = o; this.vol = VOLUMES[(B.st.vol || 1) - 1]; this.P = this.vol.pal; this.world = new World(E, this.vol, B.R); this.fx = new Fx(E, this.P, B.R); this.rig = new Rig(E.cam, B.R); this.rig.soft = o.calm; this.vis = new Map(); this.mobs = new Map(); this.num = []; this.cv = canvas2d; this.g = canvas2d.getContext('2d'); this.tm = 0; this.sel = 0; this.selPart = -1; this.hover = 0; this.ghost = null; this.slow = 0; this.sig = new Map();
    this.warn = 0; this.size(); this.tick(true);
  }
  size() { const d = Math.min(1.75, devicePixelRatio || 1), w = this.cv.clientWidth || innerWidth, h = this.cv.clientHeight || innerHeight; this.cv.width = w * d; this.cv.height = h * d; this.d = d; this.w = this.rig.w = w; this.h = this.rig.h = h; }
  make(u) {
    const v = { id: u.id, u, x: u.x, y: u.y, z: u.z, yaw: u.yaw, p: [u.x, u.y, u.z, u.yaw], c: [u.x, u.y, u.z, u.yaw], flash: 0, born: 0, cast: 0, castT: 1, ph: (u.id * 1.7) % 6 };
    if (u.kind === 'frame') v.a = new Actor(this.E.scene, buildMech(u.f, mechPal(u.f, this.P)), { heat: 0.25 });
    else if (u.kind === 'mob') { const D = defOf(u.def), key = D.model + u.team; let m = this.mobs.get(key); if (!m) this.mobs.set(key, (m = new Inst(this.E.scene, flatFoe(D.model, foePal(this.P, u.team)), 48, printMat({ heat: 0.85, tint: '#ffffff' })))); v.m = m; }
    else { const D = defOf(u.def) || {}, md = u.kind === 'ward' ? 'ward' : u.kind === 'decoy' ? 'decoy' : D.model; v.a = new Actor(this.E.scene, u.echo ? buildMech(u.echo, foePal(this.P)) : buildFoe(md, u.team === 0 ? { a: this.P.light, b: this.P.mid, d: this.P.ink, m: '#8b9196', s: '#2a1512' } : foePal(this.P, u.team)), { heat: 0.5, tint: u.echo ? this.P.sun : '#ffffff' }); v.a.parts(u); for (const p of u.parts) if (p.dead) v.a.partOff(p.id); }
    this.vis.set(u.id, v); return v;
  }
  get(id) { return this.vis.get(id); }
  // —— 每个逻辑 tick ——
  tick(first) {
    const B = this.B; const seen = new Set();
    for (const u of B.units) { let v = this.vis.get(u.id); if (!v) { if (!u.alive && u.kind !== 'frame') continue; v = this.make(u); } v.u = u; seen.add(u.id); const q = v.c; v.p = q; v.c = [u.x, u.y, u.z, u.yaw]; if (first || Math.hypot(q[0] - u.x, q[2] - u.z) > 9) v.p = [...v.c]; }
    for (const [id, v] of this.vis) if (!seen.has(id) || (!v.u.alive && v.u.kind !== 'frame')) { if (v.a) { v.gone = (v.gone || 0) + 1; if (v.gone > 26 || !seen.has(id)) { v.a.dispose(); this.vis.delete(id); } } else this.vis.delete(id); }
    if (!first) for (const e of B.ev) this.event(e);
  }
  near(v) { const m = this.get(this.me); return !m || !v ? 0.6 : Math.max(0.12, 1 - Math.hypot(m.c[0] - v.c[0], m.c[2] - v.c[2]) / 130); }
  text(s, x, y, z, c, size, life = 0.8, o = {}) { if (this.num.length > 60) this.num.shift(); const n = { s, x, y, z, c, size, life, t: 0, dx: (Math.random() - 0.5) * 34, ...o }; this.num.push(n); return n; }
  // 伤害数字：同一来源几乎同时命中的合成一个，免得叠成一团
  hitText(v, e, x, y, z, me, big) { const h = v.hit; if (h && h.src === e.src && h.w === e.w && h.n.t < 0.12) { h.v += e.v; h.n.s = String(h.v); return; } v.hit = { src: e.src, w: e.w, v: e.v, n: this.text(String(e.v), x, y + 1.4, z, e.w === 2 ? '#ffd35a' : e.w === 1 ? '#ff9a45' : '#fff6e6', (me ? 19 : 13) + (big ? 9 : 0), me ? 0.75 : 0.55, { w: e.w }) }; }
  event(e) {
    const B = this.B, F = this.fx, v = this.get(e.id), u = v?.u, mine = e.id === this.me, near = mine || !this.o.coop, P = this.P; if (this.quiet) return;
    switch (e.k) {
      case 'hurt': { if (!v) break; if (v.a) v.a.flash = u.kind === 'boss' || u.kind === 'sat' ? 0.35 : 0.8; else v.flash = 1; if (v.a) { const src = e.src ? this.get(e.src) : null; let side = 1; if (src) { const dx = src.x - v.x, dz = src.z - v.z; side = Math.sign(dx * Math.cos(u.yaw) - dz * Math.sin(u.yaw)) || 1; } const heavy = u.kind === 'boss' || u.kind === 'ship' || u.kind === 'sat'; v.a.react(heavy ? 0.3 : Math.min(1.35, 0.32 + (e.v / (u.mhp || 1)) * 2.2), side); } const own = u.team === 0, big = e.w === 2 || e.v > (u.mhp || 1) * 0.12; const x = e.x ?? u.x, y = e.y ?? u.y + u.h * 0.6, z = e.z ?? u.z;
        if (own) { if (u.kind === 'frame' || u.kind === 'ward') this.text(String(e.v), u.x, u.y + u.h + 1, u.z, '#ff5a4a', mine ? 25 : 16, 0.9); if (mine) { this.rig.shake = Math.min(1.5, this.rig.shake + 0.25 + (e.v / u.mhp) * 3.4); this.hurtF = 1; sfx('hurt', 0.9); } } else { const src = this.get(e.src), me = e.src === this.me; if (src?.u.kind === 'frame' && (me || e.w || !this.o.coop)) this.hitText(v, e, x, y, z, me, big); if (me && big) this.rig.shake = Math.max(this.rig.shake, 0.4); if (me) sfx(big ? 'hitBig' : 'hit', this.near(v)); } break; }
      case 'heal': if (v && u.team === 0 && e.v > u.mhp * 0.03) this.text('+' + e.v, u.x, u.y + u.h, u.z, '#8fe0b0', 17); break;
      case 'evade': if (v && near) this.text('闪开', u.x, u.y + u.h, u.z, '#fff6e6', 18, 0.6, { cn: 1 }); break;
      case 'shield': if (v && near) this.text('护盾', u.x, u.y + u.h, u.z, '#9fd6ff', 15, 0.5, { cn: 1 }); break;
      case 'say': if (v) this.o.say?.(e, u); break;
      case 'over': if (v) { this.text('过热停机', u.x, u.y + u.h + 2, u.z, '#ff5a4a', 24, 1.6, { cn: 1 }); for (let i = 0; i < 10; i++) F.puff(u.x, u.y + 8, u.z, 1.4, F.light, 1.2, [(Math.random() - 0.5) * 9, 7, (Math.random() - 0.5) * 9]); if (mine) { sfx('over'); this.rig.shake = 0.8; } } break;
      case 'vent': if (v) for (let i = 0; i < 8; i++) F.puff(u.x - Math.sin(u.yaw) * 3, u.y + 8, u.z - Math.cos(u.yaw) * 3, 1.1, F.light, 0.8, [-Math.sin(u.yaw) * 9 + (Math.random() - 0.5) * 8, 4, -Math.cos(u.yaw) * 9 + (Math.random() - 0.5) * 8]); if (mine) sfx('vent'); break;
      case 'burst': F.burst(e.x, e.y, e.z, e.r); if (mine) { this.rig.shake = Math.max(this.rig.shake, 0.7); this.E.flash.value = Math.max(this.E.flash.value, this.o.calm ? 0.08 : 0.24); } sfx('burst', mine ? 1 : 0.5); break;
      case 'perfect': if (v && near) this.text('余温 +12%', u.x, u.y + u.h + 2, u.z, '#ffd35a', 20, 1, { cn: 1 }); if (mine) sfx('perfect'); break;
      case 'dash': if (v) for (let i = 0; i < 5; i++) F.puff(u.x, u.y + 3 + i, u.z, 1.3, i % 2 ? F.light : F.heat, 0.4, [-u.vx * 0.2, 0, -u.vz * 0.2], i % 2 ? 0 : 0.8); if (mine) sfx('dash'); break;
      case 'charge': if (v?.a) v.a.kick = Math.max(v.a.kick, 0.4); if (mine) sfx('charge'); break;
      case 'fire': if (v) { const s = Math.sin(u.yaw), c = Math.cos(u.yaw), y = u.y + u.h * 0.55; F.puff(u.x + s * 3.4, y, u.z + c * 3.4, 0.7, u.team ? F.foe : [1, 0.95, 0.8], 0.14, [0, 0, 0], 1); if (v.a) v.a.kick = Math.max(v.a.kick, 0.6); sfx(u.team ? 'foeShot' : mine ? 'shot' : 'shotFar', mine ? 0.8 : this.near(v) * 0.5); } break;
      case 'beam': { const c = v && u.team ? F.foe : e.type === 'shock' ? [0.72, 0.86, 1] : F.heat; F.beam(e.x, e.y, e.z, e.x2, e.y2, e.z2, Math.max(0.5, e.w * 0.42), c, 0.34); if (v?.a) v.a.kick = 1.6; F.bit(e.x, e.y, e.z, c, 20, 8); if (mine) { this.rig.shake = Math.max(this.rig.shake, 0.55); sfx('beam'); } else sfx('beam', 0.35); break; }
      case 'hook': { const t = this.get(e.t); if (v && t) { const p = partPos(t.u, e.p); F.beam(u.x, u.y + 7, u.z, p.x, p.y, p.z, 0.22, F.foe2, 0.4); sfx('hook', 0.7); } break; }
      case 'swing': if (v) { const s = Math.sin(u.yaw), c = Math.cos(u.yaw); F.ring(u.x + s * 4, u.y + 5.5, u.z + c * 4, 6 + e.n, [1, 0.97, 0.9], 0.22, 1); F.bit(u.x + s * 6, u.y + 6, u.z + c * 6, F.heat, 16, 5); if (v.a) v.a.kick = Math.max(v.a.kick, 0.4); sfx('swing', mine ? 0.9 : 0.35); } break;
      case 'spark': F.spark(e.x, e.y, e.z, e.c); break;
      case 'boom': F.boom(e.x, e.y, e.z, e.r, e.c); sfx(e.r > 9 ? 'boomBig' : 'boom', e.r > 9 ? 0.75 : 0.5); if (e.r > 9) this.rig.shake = Math.max(this.rig.shake, 0.45); break;
      case 'die': F.boom(e.x, e.y + 3, e.z, Math.max(3.4, e.r * (e.kind === 'mob' ? 1.7 : 1.9)), 1); if (e.kind !== 'mob' && e.kind !== 'frame') { for (let i = 0; i < 5; i++) setTimeout(() => !this.off && this.fx.boom(e.x + (Math.random() - 0.5) * e.r * 2, e.y + Math.random() * e.r * 2, e.z + (Math.random() - 0.5) * e.r * 2, e.r * 0.9, i % 2), i * 140); this.rig.shake = 1.4; this.E.flash.value = this.o.calm ? 0.1 : 0.4; } sfx(e.kind === 'mob' ? 'die' : 'dieBig', 0.8); if (e.kind === 'frame') this.o.down?.(u); break;
      case 'part': { const p = u?.parts[e.p]; if (v?.a && p) v.a.partOff(p.id); F.boom(e.x, e.y, e.z, 6.5, 0); for (let i = 0; i < 8; i++) F.bit(e.x, e.y, e.z, F.foe2, 22, 2, 0, 1.1, 30, 0.8); this.text('拆下 ' + e.n, e.x, e.y + 3, e.z, '#ffd35a', 26, 1.5, { cn: 1 }); this.rig.shake = Math.max(this.rig.shake, 0.8); sfx('part'); break; }
      case 'break': if (v) { this.text(e.s, u.x, u.y + u.h * 0.7, u.z, '#ffb03a', 32, 1.2, { cn: 1 }); F.ring(u.x, u.y + u.h * 0.5, u.z, u.r + 8, [1, 0.7, 0.25], 0.5); if (v.a) v.a.react(1.05, 1); this.slow = 0.12; sfx('break'); } break;
      case 'stag': if (v) { this.text('失衡', u.x, u.y + u.h * 0.8, u.z, '#ffd35a', 30, 1.4, { cn: 1 }); F.ring(u.x, u.y + 1, u.z, u.r + 12, [1, 0.95, 0.8], 0.6); if (v.a) v.a.react(1.2, 1); sfx('stag'); } break;
      case 'salvo': if (v) this.text('齐射 +35%', u.x, u.y + u.h * 0.7, u.z, '#ffd35a', 22, 1, { cn: 1 }); break;
      case 'ping': if (v) { const p = partPos(u, e.p); this.text('锁定中', p.x, p.y, p.z, '#b9c2c8', 14, 0.6, { cn: 1 }); } break;
      case 'stamp': if (v) this.text('戳 ' + e.n + '/4', u.x, u.y + u.h * 0.8, u.z, '#ffd35a', 18, 0.8, { cn: 1 }); break;
      case 'cast': if (v) { const s = Math.max(0.1, e.t / 30); if (v.a) { v.a.cast = s; v.a.castT = s; setTimeout(() => { if (v.a) v.a.lunge = 1; }, s * 1000 / (this.o.speed?.() || 1)); } v.cast = s; v.castT = s; v.cc = e.c; if (e.c === 1) sfx('warnO', 0.7); else if (e.c === 2) sfx('warnR', 0.55); } break;
      case 'strike': this.strike(e); break;
      case 'satgun': this.o.banner?.({ burn: '天烛开始照射', tide: '潮锤落下', drop: '坠索抛射' }[e.wpn] || '兵器启动', 1); sfx('alarm'); break;
      case 'phase': if (e.n > 0 || B.t < 90) { if (e.s) this.o.quote?.(e.s, u); if (e.n > 0) { F.burst(u.x, u.y, u.z, u.r + 16); this.rig.shake = 1.2; sfx('phase'); } } break;
      case 'spawn': if (v) { v.born = 0; F.puff(u.x, u.y + 2, u.z, u.r * 1.1, F.ink, 0.5); } break;
      case 'skill': if (v) { this.text(FRAMES[e.f].skill.n, u.x, u.y + u.h + 2.4, u.z, '#fff6e6', mine ? 27 : 19, 1.1, { cn: 1 }); F.ring(u.x, u.y + 2, u.z, 10, F.light, 0.5); sfx('skill', mine ? 1 : 0.4); } break;
      case 'wave': this.o.wave?.(e); sfx('wave'); break; case 'clear': this.o.clear?.(e); break;
      case 'revive': case 'join': if (v) { F.ring(u.x, 1, u.z, 9, F.light, 0.7); this.text(e.k === 'join' ? '加入' : '重新起身', u.x, u.y + u.h, u.z, '#8fe0b0', 20, 1.2, { cn: 1 }); sfx('revive', 0.7); } break;
      case 'pick': if (v) { this.text('拆取残骸', u.x, u.y + u.h, u.z, '#8fe0b0', 16, 0.9, { cn: 1 }); sfx('pick', 0.6); } break;
      case 'dark': this.o.banner?.('熄灯'); sfx('dark'); break; case 'sub': this.o.banner?.('它潜下去了，别出声'); break;
      case 'surface': if (v) { F.boom(u.x, 2, u.z, u.r + 5, 1); this.rig.shake = 1; } break; case 'flip': this.o.banner?.('翻面：高低层互换'); this.E.flash.value = 0.25; sfx('phase'); break;
      case 'verdict': this.o.banner?.('换壳：' + { mirror: '镜面', plate: '板甲', bare: '裸架' }[e.arm]); break;
    }
  }
  strike(e) {
    const F = this.fx, lay = e.lay & 1 ? 0 : e.lay & 2 ? 1 : 2, y = [0, 15, 30][lay] + 1.5, c = F.foe;
    if (e.s === 'circle') { if (e.big) { F.beam(e.x, 90, e.z, e.x, 0, e.z, e.r * 0.5, F.heat, 0.5); this.rig.shake = Math.max(this.rig.shake, 0.6); } F.boom(e.x, y, e.z, e.r, 1); sfx('boom', 0.45); }
    else if (e.s === 'line') { const L = Math.min(e.len, this.B.R * 2.2), x2 = e.x + Math.sin(e.yaw) * L, z2 = e.z + Math.cos(e.yaw) * L; F.beam(e.x, e.up ? 12 : y + 3, e.z, x2, e.up ? 12 : y + 3, z2, e.wid * (e.up ? 0.8 : 0.42), e.up ? F.heat : c, e.up ? 0.7 : 0.34); if (e.up) { this.rig.shake = 1.2; this.E.flash.value = this.o.calm ? 0.06 : 0.22; sfx('beamBig'); } else sfx('beam', 0.45); }
    else if (e.s === 'cone') { for (let i = 0; i < 9; i++) { const a = e.yaw + (i / 8 - 0.5) * e.ang, d = e.r * (0.45 + (i % 3) * 0.2); F.puff(e.x + Math.sin(a) * d, y + 1, e.z + Math.cos(a) * d, e.r * 0.13 + 0.5, i % 2 ? c : F.ink, 0.45, [Math.sin(a) * 14, 3, Math.cos(a) * 14], i % 2 ? 0.9 : 0); } sfx('slam', 0.5); }
    else if (e.s === 'half') { for (let i = 0; i < 16; i++) { const d = Math.random() * this.B.R, a = Math.random() * 3.14 + (e.side > 0 ? Math.PI : 0) + e.yaw - 0; F.boom(Math.cos(a) * d, 1, -Math.sin(a) * d, 7, 1); } this.rig.shake = 1.4; sfx('boomBig'); }
    else if (e.s === 'flare') { this.E.flash.value = this.o.calm ? 0.25 : 0.85; this.rig.shake = 0.8; sfx('flare'); } else if (e.s === 'charge') sfx('slam', 0.6);
  }
  // —— 每帧 ——
  frame(dt, al, sim = dt) {
    const B = this.B; this.tm += dt; const sh = []; for (const m of this.mobs.values()) m.begin(); let cx = 0, cy = 0, cz = 0, cn = 0, sp = 0; const foc = []; const meV = this.get(this.me);
    for (const v of this.vis.values()) {
      const u = v.u, p = v.p, c = v.c; v.x = lerp(p[0], c[0], al); v.y = lerp(p[1], c[1], al); v.z = lerp(p[2], c[2], al); v.yaw = p[3] + wrap(c[3] - p[3]) * al; v.born += sim; v.flash = Math.max(0, v.flash - dt * 7); if (v.cast > 0) v.cast = Math.max(0, v.cast - sim);
      if (v.a) { if (u.kind === 'frame') v.a.frame(u, v.x, v.y, v.z, v.yaw, sim, u.v.hw); else if (u.kind === 'ward' || u.kind === 'decoy') { v.a.common(sim, u); v.a.open = 1; v.a.fx.x = 0.55 + Math.sin(this.tm * 3) * 0.1; v.a.root.position.set(v.x, v.y, v.z); v.a.root.rotation.y = v.yaw; } else v.a.foe(u, v.x, v.y, v.z, v.yaw, sim, B); if (!u.alive && u.kind !== 'frame') { v.a.fx.z = Math.min(1.6, (v.gone || 0) / 12); v.a.root.position.y -= (v.gone || 0) * 0.12 * (u.h / 12); } }
      else if (u.alive) { const s = Math.hypot(u.vx, u.vz), w = v.cast > 0 ? 1 - v.cast / v.castT : 0, st = u.stun > 0 || u.stag > 0, b = Math.abs(Math.sin(this.tm * (4 + s * 0.5) + v.ph)) * Math.min(0.7, s * 0.05); v.m.put(v.x, v.y + b, v.z, Math.min(0.35, s * 0.018) - w * 0.4 + (st ? 0.6 : 0), v.yaw, st ? Math.sin(this.tm * 20) * 0.1 : 0, 1 + w * 0.12, 1 - w * 0.1, 1 + w * 0.12, w > 0 ? 1 : 0.8, v.flash, Math.max(0, 1 - v.born * 2.2), 0); }
      if (u.alive && !u.hide) { sh.push([v.x, v.y, v.z, u.kind === 'sat' ? 0.1 : u.kind === 'ship' || u.kind === 'boss' ? u.r * 1.15 : u.r * 1.25, u.team, u.id === this.me]); if (u.kind === 'frame' && u.team === 0) { cx += v.x; cy += v.y; cz += v.z; cn++; foc.push([v, 6]); } }
    }
    for (const m of this.mobs.values()) m.end(); if (cn) { cx /= cn; cy /= cn; cz /= cn; const t = this.get(this.sel) || this.get(meV?.u.tgt); if (t?.u.alive && !t.u.hide) { cx = (cx + t.x) / 2; cy = (cy + t.y + t.u.h * 0.4) / 2; cz = (cz + t.z) / 2; foc.push([t, t.u.r + t.u.h * 0.3]); } for (const [v, r] of foc) sp = Math.max(sp, Math.hypot(v.x - cx, v.z - cz) + r); }
    this.fx.hazards(B, meV?.u, al, this.vis); this.fx.update(B, sim, al); this.fx.shadows(sh); this.world.update(B, dt, this.tm); const tv = this.get(this.sel) || (meV && this.get(meV.u.tgt)); this.rig.update(dt, meV, tv?.u.alive && !tv.u.hide ? tv : null, { x: cx, y: cy, z: cz, s: sp }, B); this.world.clear(this.E.cam.position, this.rig.mode === 'macro' ? null : meV); this.unblock(meV, tv, dt); this.E.render(dt); this.overlay(dt, meV, tv);
  }
  // 挡在镜头和自己之间的友机、小型机变成网点；大家伙本来就是主角，不动
  unblock(me, tv, dt) { const c = this.E.cam.position, on = me && this.rig.mode !== 'macro', dx = on ? me.x - c.x : 0, dz = on ? me.z - c.z : 0, L = Math.hypot(dx, dz) || 1, k = 1 - Math.exp(-dt * 9); for (const v of this.vis.values()) { if (!v.a || v === me || v.u.kind === 'boss' || v.u.kind === 'ship' || v.u.kind === 'sat') continue; const ax = v.x - c.x, az = v.z - c.z, f = (ax * dx + az * dz) / L, hit = on && v.u.alive && (v !== tv && f > 0 && f < L - 4 && Math.abs(ax * dz - az * dx) / L < 4.2 && Math.abs(v.y - me.y) < 11 || Math.hypot(ax, az, (v.y + 6 - c.y) * 0.7) < 14); v.thin = (v.thin || 0) + ((hit ? 0.68 : 0) - (v.thin || 0)) * k; if (v.thin > 0.02) v.a.fx.z = Math.max(v.a.fx.z, v.thin); } }
  proj(x, y, z) { const v = this._v || (this._v = new THREE.Vector3()); v.set(x, y, z).project(this.E.cam); return { x: (v.x * 0.5 + 0.5) * this.w, y: (-v.y * 0.5 + 0.5) * this.h, f: v.z > 1 || v.z < -1 }; }
  overlay(dt, me, tv) {
    const g = this.g, B = this.B, P = this.P; g.setTransform(this.d, 0, 0, this.d, 0, 0); g.clearRect(0, 0, this.w, this.h); if (this.hideUi) return; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    const bar = (x, y, w, h, r, c) => { g.fillStyle = 'rgba(8,12,18,.72)'; g.fillRect(x - w / 2 - 1.5, y - 1.5, w + 3, h + 3); g.fillStyle = c; g.fillRect(x - w / 2, y, w * Math.max(0, Math.min(1, r)), h); }, label = (s, x, y, size, c, w = 3.4, f = TXT, wt = 700) => { g.font = `${wt} ${size}px ${f}`; g.strokeStyle = 'rgba(8,11,16,.86)'; g.lineWidth = w; g.strokeText(s, x, y); g.fillStyle = c; g.fillText(s, x, y); };
    for (const v of this.vis.values()) {
      const u = v.u; if (!u.alive || u.hide) continue; const q = this.proj(v.x, v.y + u.h + (u.kind === 'mob' ? 1 : 2), v.z); if (q.f || q.x < -60 || q.x > this.w + 60 || q.y < -40 || q.y > this.h + 40) continue; const T = u.id === tv?.id;
      if (u.kind === 'mob') { if (u.hp < u.mhp || T) bar(q.x, q.y, 30, 3, u.hp / u.mhp, u.team === 2 ? P.sun : '#ff6a4a'); }
      else if (u.kind === 'frame') { if (u.id === this.me) { if (this.rig.mode !== 'hand') this.mine(v, u, label); } else { bar(q.x, q.y, 44, 4, u.hp / u.mhp, '#8fe0b0'); label(u.name || (u.p ? PILOTS[u.p].n : FRAMES[u.f].n), q.x, q.y - 11, 12, '#f6efe0', 3); } const s = this.sig.get(u.id); if (s) { s.t -= dt; if (s.t <= 0) this.sig.delete(u.id); else label(s.s, q.x, q.y - 30, 17, '#ffd35a', 4); } }
      else if (u.kind === 'ward') { bar(q.x, q.y, 80, 5, u.hp / u.mhp, '#ffd35a'); label(u.name, q.x, q.y - 12, 14, '#ffe9b0'); }
      else if (u.kind !== 'decoy' && u.kind !== 'boss' && u.kind !== 'sat') { bar(q.x, q.y, u.team === 0 ? 40 : 62, 4, u.hp / u.mhp, u.team === 0 ? '#8fe0b0' : '#ff6a4a'); if (u.team) { bar(q.x, q.y + 6, 62, 2, u.poise / u.pmax, '#ffd35a'); label((defOf(u.def) || {}).n || '', q.x, q.y - 11, 13, '#ffe2cf', 3); } }
      if (v.cast > 0 && v.cc === 1 && u.team) { const c = this.proj(v.x, v.y + u.h * 0.55, v.z); g.lineWidth = 7; g.strokeStyle = 'rgba(8,11,16,.7)'; g.beginPath(); g.arc(c.x, c.y, 25, 0, 7); g.stroke(); g.lineWidth = 4.5; g.strokeStyle = '#ffa21f'; g.beginPath(); g.arc(c.x, c.y, 25, -1.57, -1.57 + 6.283 * (1 - v.cast / v.castT)); g.stroke(); label('打断', c.x, c.y, 15, '#ffd98a'); }
      if (this.hover === u.id && !T) { const c = this.proj(v.x, v.y + u.h * 0.5, v.z); g.strokeStyle = '#fff6e6'; g.lineWidth = 1.5; g.setLineDash([4, 4]); g.beginPath(); g.arc(c.x, c.y, 24, 0, 7); g.stroke(); g.setLineDash([]); }
    }
    if (tv?.u.alive && !tv.u.hide) this.reticle(tv, me, label);
    // 画面外的目标与橙色读条
    if (tv?.u.alive) this.edge(tv, '#ffd35a'); for (const v of this.vis.values()) if (v.cast > 0 && v.cc === 1 && v.u.team && v.u.alive) this.edge(v, '#ffa21f', '打断');
    if (this.ghost) this.path(this.ghost); this.num = this.num.filter((n) => { n.t += dt; const k = n.t / n.life; if (k >= 1) return false; const q = this.proj(n.x, n.y, n.z); if (q.f) return true; const pop = k < 0.12 ? 0.7 + k * 4.2 : 1.2 - Math.min(0.2, (k - 0.12) * 1.2), a = k > 0.7 ? (1 - k) / 0.3 : 1; g.globalAlpha = a; label(n.s, q.x + n.dx * (n.cn ? 0.1 : 1), q.y - 34 * Math.sqrt(k) - (n.cn ? 6 : 0), n.size * pop, n.c, n.cn ? 4 : 3.6, n.cn ? TXT : NUM, n.cn ? 900 : 600); g.globalAlpha = 1; return true; });
    if (this.hurtF > 0) { this.hurtF -= dt * 2.6; const a = Math.max(0, this.hurtF) * 0.34, G = g.createRadialGradient(this.w / 2, this.h / 2, Math.min(this.w, this.h) * 0.36, this.w / 2, this.h / 2, Math.max(this.w, this.h) * 0.62); G.addColorStop(0, 'rgba(190,20,20,0)'); G.addColorStop(1, `rgba(190,20,20,${a})`); g.fillStyle = G; g.fillRect(0, 0, this.w, this.h); }
  }
  // 俯瞰和放映时，在自己脚下标出名字；队友的名字在头顶，叠在一起也分得清
  mine(v, u, label) { const g = this.g, q = this.proj(v.x, v.y, v.z); if (q.f) return; g.fillStyle = '#ffd35a'; g.strokeStyle = 'rgba(8,11,16,.86)'; g.lineWidth = 4; g.beginPath(); g.moveTo(q.x, q.y + 9); g.lineTo(q.x + 7, q.y + 19); g.lineTo(q.x - 7, q.y + 19); g.closePath(); g.stroke(); g.fill(); label(FRAMES[u.f].n, q.x, q.y + 29, 14, '#ffd35a', 3.4, TXT, 900); }
  reticle(tv, me, label) {
    const g = this.g, u = tv.u, live = u.parts.length > 0, sel = this.part ?? me?.u.part ?? -1; const p0 = sel >= 0 && u.parts[sel] && !u.parts[sel].dead ? this.partAt(tv, sel) : { x: tv.x, y: tv.y + u.h * 0.5, z: tv.z }, c = this.proj(p0.x, p0.y, p0.z); if (c.f) return; const s = 17 + Math.sin(this.tm * 5) * 1.6; g.lineWidth = 5; for (const k of [0, 1]) { g.strokeStyle = k ? '#ffd35a' : 'rgba(8,11,16,.8)'; if (k) g.lineWidth = 2.4; g.beginPath(); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { g.moveTo(c.x + a * s, c.y + b * (s - 8)); g.lineTo(c.x + a * s, c.y + b * s); g.lineTo(c.x + a * (s - 8), c.y + b * s); } g.stroke(); }
    if (live) u.parts.forEach((p, i) => { if (p.dead) return; const w = this.partAt(tv, i), q = this.proj(w.x, w.y, w.z); if (q.f) return; const lk = partLocked(u, i), r = i === sel ? 9 : 6.5; g.fillStyle = 'rgba(8,11,16,.75)'; g.beginPath(); g.arc(q.x, q.y, r + 2.5, 0, 7); g.fill(); g.strokeStyle = lk ? '#8b949c' : i === sel ? '#ffd35a' : '#ff9a45'; g.lineWidth = 2.6; g.beginPath(); g.arc(q.x, q.y, r, -1.57, -1.57 + 6.283 * (p.hp / p.max)); g.stroke(); if (lk) label('锁', q.x, q.y, 10, '#c4ccd2', 2); else if (i === sel) label(p.n, q.x, q.y + 20, 13, '#ffe2a8', 3); });
  }
  partAt(v, i) { const p = v.u.parts[i], s = Math.sin(v.yaw), c = Math.cos(v.yaw); return { x: v.x + p.ox * c + p.oz * s, y: v.y + p.oy, z: v.z - p.ox * s + p.oz * c }; }
  edge(v, col, s) { const q = this.proj(v.x, v.y + v.u.h * 0.5, v.z), m = 46; let { x, y } = q; if (q.f) { x = this.w - x; y = this.h; } else if (x > m && x < this.w - m && y > m && y < this.h - m) return; const g = this.g, cx = this.w / 2, cy = this.h / 2, dx = x - cx, dy = y - cy, k = Math.min((cx - m) / Math.max(1, Math.abs(dx)), (cy - m * 1.6) / Math.max(1, Math.abs(dy))), px = cx + dx * k, py = cy + dy * k, a = Math.atan2(dy, dx); g.save(); g.translate(px, py); g.rotate(a); g.fillStyle = 'rgba(8,11,16,.8)'; g.beginPath(); g.moveTo(19, 0); g.lineTo(-11, -14); g.lineTo(-5, 0); g.lineTo(-11, 14); g.fill(); g.fillStyle = col; g.beginPath(); g.moveTo(14, 0); g.lineTo(-7, -9); g.lineTo(-3, 0); g.lineTo(-7, 9); g.fill(); g.restore(); if (s) { g.font = `700 13px ${TXT}`; g.fillStyle = col; g.fillText(s, px - Math.cos(a) * 26, py - Math.sin(a) * 22); } }
  path(G) { const g = this.g; g.lineWidth = 3; g.setLineDash([7, 6]); g.strokeStyle = '#ffd35a'; g.beginPath(); let on = 0; for (const [x, y, z] of G) { const q = this.proj(x, y + 1, z); if (q.f) { on = 0; continue; } on ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y); on = 1; } g.stroke(); g.setLineDash([]); const e = G.at(-1); if (e) { const q = this.proj(e[0], e[1] + 1, e[2]); if (!q.f) { g.fillStyle = '#ffd35a'; g.beginPath(); g.arc(q.x, q.y, 6, 0, 7); g.fill(); } } }
  // 点选：返回离指针最近的敌人（及部位）
  pick(px, py) { let best = null, bd = 70; for (const v of this.vis.values()) { const u = v.u; if (!u.alive || u.team === 0 || u.hide) continue; if (u.parts.length) u.parts.forEach((p, i) => { if (p.dead) return; const w = this.partAt(v, i), q = this.proj(w.x, w.y, w.z); if (q.f) return; const d = Math.hypot(q.x - px, q.y - py) - 6; if (d < bd) { bd = d; best = { id: u.id, part: i }; } }); const q = this.proj(v.x, v.y + u.h * 0.5, v.z); if (q.f) continue; const d = Math.hypot(q.x - px, q.y - py); if (d < bd) { bd = d; best = { id: u.id, part: -1 }; } } return best; }
  ground(px, py, y = 0) { const r = new THREE.Raycaster(); r.setFromCamera(new THREE.Vector2((px / this.w) * 2 - 1, 1 - (py / this.h) * 2), this.E.cam); const o = r.ray.origin, d = r.ray.direction, t = (y - o.y) / d.y; if (!(t > 0)) return null; let x = o.x + d.x * t, z = o.z + d.z * t; const l = Math.hypot(x, z), m = this.B.R - 4; if (l > m) { x *= m / l; z *= m / l; } return { x, z }; }
  dispose() { this.off = 1; for (const v of this.vis.values()) v.a?.dispose(); for (const m of this.mobs.values()) m.dispose(); this.fx.dispose(); this.world.dispose(); this.g.setTransform(1, 0, 0, 1, 0, 0); this.g.clearRect(0, 0, this.cv.width, this.cv.height); env.uDark.value = 0; env.uFreeze.value = 0; }
}
