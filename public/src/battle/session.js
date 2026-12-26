// 一场战斗的主控。三种打法只是给指令的方式不同，切换时战局不停也不变。
import { createBattle, step, fork, byId, hashState, DT, T, layerOf, HEAT, BTN, isFoe, partLocked, dist, defOf } from '../../shared/kernel.js';
import { applyEntry, cleanOrder } from '../../shared/replay.js';
import { ORDERS, pickTarget, pickPart, orangeFoe, makeOrder, safeSpot, decide } from '../../shared/orders.js';
import { danger } from '../../shared/attacks.js';
import { env } from '../render/engine.js';
import { BattleView } from './view.js';
import { Input } from './input.js';
import { Hud } from './hud.js';
import { store } from '../ui/dom.js';
import { sfx, music } from '../audio.js';

export const MODES = ['亲驾', '定格', '放映'];
const RUN_NEXT = new Set(['press', 'heavy', 'rush', 'guard', 'breakc', 'vent', 'skill', 'evade', 'move', 'away']);
export class Session {
  // o: { E, stageEl, canvas, overlay, init, title, mode, net, you, snap, opt, onEnd, onQuit }
  constructor(o) {
    this.o = o; this.E = o.E; this.coop = !!o.net; this.net = o.net; this.log = []; this.cmds = o.snap?.cmds || {}; this.acc = 0; this.speed = 1; this.paused = false; this.frozen = false; this.done = 0; this.tgt = 0; this.part = -1; this.alert = new Set(); this.lyq = -1; this.last = ''; this.q = []; this.opt = o.opt || {}; this.all = store.get('all', false) && !this.coop; this.until = store.get('until', true); this.reason = ''; this.srvT = 0; this.desync = 0; this.sinceSend = 0;
    this.B = o.snap ? Object.assign(o.snap.B, { init: o.init, st: o.init.stage, ev: [] }) : createBattle(o.init); this.frames = this.B.units.filter((u) => u.kind === 'frame'); this.me = o.you || this.frames[0].id; this.mode = o.mode ?? 0; this.t0 = this.B.t; if (this.coop) this.srvT = this.B.t;
    if (!this.coop && this.mode === 1 && this.all) for (const u of this.squad()) if (u.id !== this.me) this.entry([this.B.t, 'd', u.id, 1]);
    this.view = new BattleView(o.E, o.overlay, this.B, this.me, { calm: this.opt.calm, coop: this.coop, speed: () => this.speed, say: (e, u) => this.hud?.float(e, u), quote: (s, u) => this.hud?.quote(s, defOf(u.def)?.n), banner: (s) => this.hud?.banner(s), wave: (e) => this.hud?.wave(e), clear: () => this.hud?.banner('清场'), down: (u) => this.down(u) });
    this.input = new Input(o.canvas, { key: (c) => this.key(c), hand: () => this.mode === 0 && !this.paused, stick: (s) => this.hud.stick(s), drag: (x, y) => this.view.rig.drag(x, y), wheel: (d) => (this.mode === 0 ? this.cyclePart(d > 0 ? 1 : -1) : this.view.rig.wheel(d)), hover: (x, y) => this.hover(x, y), click: (x, y, b) => this.click(x, y, b) });
    this.input.auto = !!(this.opt.autofire ?? this.input.touch); this.input.noLock = this.opt.nolock; this.hud = new Hud(this, o.title); this.view.rig.set(['hand', 'macro', 'show'][this.mode]); this.aim(true); music(this.B.st.kind === 'boss' ? 'boss' : 'battle', this.B.st.vol || 1); this.hud.mode();
  }
  get u() { return byId(this.B, this.me); }
  squad() { return this.B.units.filter((u) => u.kind === 'frame' && u.team === 0); }
  entry(e) { if (this.coop) { const k = e[1]; if (k === 'd') this.net.send({ k: 'd', d: e[3] }); else this.net.send({ k, [k]: e.slice(3) }); return; } if (applyEntry(this.B, this.cmds, e)) this.log.push(e); }
  // —— 打法与机体切换 ——
  setMode(m) {
    if (m === this.mode || this.done) return; this.mode = m; this.entry([this.B.t, 'd', this.me, m]); if (!this.coop) for (const u of this.squad()) if (u.id !== this.me) { const d = m === 1 && this.all ? 1 : 2; if (u.drv !== d) this.entry([this.B.t, 'd', u.id, d]); }
    this.input.reset(); this.lyq = -1; this.last = ''; this.frozen = false; this.sel = this.clicked = this.mv = null; this.view.ghost = this.fore = null; if (m !== 0 && document.pointerLockElement) document.exitPointerLock?.(); this.view.rig.set(['hand', 'macro', 'show'][m]); if (m !== 2) this.speed = 1; this.aim(true); this.hud.mode(); sfx('ui2'); if (!this.o.trial) store.set('mode', m);
  }
  setAll(v) { this.all = v; if (!this.o.trial) store.set('all', v); if (this.mode === 1 && !this.coop) for (const u of this.squad()) if (u.id !== this.me) this.entry([this.B.t, 'd', u.id, v ? 1 : 2]); this.hud.mode(); }
  take(id) {
    if (this.coop || id === this.me || this.done) return; const n = byId(this.B, id), o = this.u; if (!n || !n.alive) return; if (this.mode !== 2) { if (o) this.entry([this.B.t, 'd', o.id, this.mode === 1 && this.all ? 1 : 2]); this.entry([this.B.t, 'd', id, this.mode]); }
    this.me = id; this.view.me = id; this.last = ''; this.lyq = -1;
    this.sel = this.clicked = this.mv = this.view.ghost = this.fore = null;
    this.aim(true);
    if (this.frozen) { this.frozen = false; this.freeze('切换机体'); }
    this.hud.mode(); sfx('ui');
  }
  down(u) { if (u.id !== this.me || this.coop) return; const n = this.squad().find((f) => f.alive && f.id !== u.id); if (n) { this.hud.banner('换到「' + this.hud.nameOf(n) + '」'); this.take(n.id); } }
  // —— 目标 ——
  aim(force) { const u = this.u; if (!u) return; const t = byId(this.B, this.tgt); if (!force && t && isFoe(u, t)) { const p = t.parts[this.part]; if (this.part >= 0 && (!p || p.dead)) this.part = pickPart(t, 'low'); return; } const n = pickTarget(this.B, u, force && t && isFoe(u, t) ? 'near' : this.mode === 0 ? 'near' : 'elite'); this.tgt = n ? n.id : 0; this.part = n ? pickPart(n, 'low') : -1; }
  cycle(d = 1) { const u = this.u, L = this.B.units.filter((v) => isFoe(u, v)); if (!L.length) return; const y = this.view.rig.yaw + this.view.rig.off, k = (v) => { let a = Math.atan2(v.x - u.x, v.z - u.z) - y; a = Math.atan2(Math.sin(a), Math.cos(a)); return a; }; L.sort((a, b) => k(b) - k(a)); const i = L.findIndex((v) => v.id === this.tgt), n = L[(i + d + L.length) % L.length]; this.tgt = n.id; this.part = pickPart(n, 'low'); sfx('ui'); this.preview(); }
  cyclePart(d = 1) { const t = byId(this.B, this.tgt); if (!t || !t.parts.length) return; const n = t.parts.length; let p = this.part; for (let i = 0; i < n + 1; i++) { p += d; if (p >= n) p = -1; if (p < -1) p = n - 1; if (p === -1 || (!t.parts[p].dead && !partLocked(t, p))) break; } this.part = p; sfx('ui'); this.preview(); }
  pickAt(x, y) { const r = this.view.pick(x, y); if (!r) return false; this.tgt = r.id; this.part = r.part >= 0 ? r.part : pickPart(byId(this.B, r.id), 'low'); this.preview(); sfx('ui'); return true; }
  hover(x, y) { if (this.mode === 0) return; const r = this.view.pick(x, y); this.view.hover = r ? r.id : 0; this.E.canvas.style.cursor = r ? 'pointer' : ''; }
  click(x, y) { if (this.mode === 1 && this.sel === 'move') { const g = this.view.ground(x, y); if (g) { this.mv = { ...this.mv, ...g }; this.preview(); return; } } if (this.mode === 2 && !this.pickAt(x, y)) return; if (this.mode !== 2) this.pickAt(x, y); }
  key(c) {
    if (this.done) return; if (c === 'Escape' || c === 'KeyP') return this.pause(!this.paused); if (this.paused) return; if (c === 'Tab') return this.setMode(this.mode === 1 ? 0 : 1); if (c === 'KeyT') return this.setMode(this.mode === 2 ? 0 : 2); if (c === 'KeyQ') return this.cycle(1); if (c === 'KeyX') return this.cyclePart(1); if (c === 'KeyH') return this.hud.help();
    const n = c.startsWith('Digit') ? +c.slice(5) : 0;
    if (this.mode === 1) { const K = Object.keys(ORDERS); if (n || c === 'Digit0') { const k = K[(n || 10) - 1]; if (this.sel === k) this.order(k); else { this.sel = k; this.preview(); } return; } if (c === 'Space' || c === 'Enter') { if (this.frozen || this.coop) this.order(this.sel || 'press'); else this.freeze('你叫了暂停'); return; } }
    else { if (n && n <= 3) { const f = this.squad()[n - 1]; if (f) this.take(f.id); return; } if (this.mode === 0) { if (c === 'Space') this.layer(1); if (c === 'ControlLeft' || c === 'KeyZ') this.layer(-1); } else if (c === 'Space') this.pause(true); }
  }
  layer(d) { const u = this.u; if (!u) return; const l = Math.max(0, Math.min(2, (this.lyq >= 0 ? this.lyq : u.layer) + d)); this.lyq = l; sfx('ui'); }
  pause(v) { if (this.coop) return this.hud.menu(true); this.paused = v; if (v) { this.input.reset(); this.lyq = -1; } if (v && document.pointerLockElement) document.exitPointerLock?.(); this.hud.menu(v); }
  // —— 定格 ——
  need() { return this.coop ? [] : this.squad().filter((u) => u.alive && u.drv === 1 && !u.ord && u.act !== 'over'); }
  hot(u) { const B = this.B; if (danger(B, u, u.x, u.z, layerOf(u), T(1.1)) * B.refHp > 0.035 * u.mhp) return '预兆即将命中'; if (orangeFoe(B, u) && u.cdH <= T(0.4)) return '橙色预兆：用重炮可以打断'; if (u.heat >= 80 && !u.b.noheat) return '热量 ' + Math.round(u.heat) + '，快过热了'; if (u.cdH <= 0 && u.heat < 73) return '重炮就绪'; if (u.cdS <= 0) return '机体技就绪'; const t = byId(B, this.tgt); if (!t || !t.alive) return '目标已倒下，选新目标'; return ''; }
  freeze(why) { if (this.frozen) return; this.frozen = true; this.clicked = this.mv = null; this.reason = why; this.aim(); const u = this.u, C = fork(this.B), cu = byId(C, this.me); cu.drv = 2; cu.ord = null; decide(C, cu); this.sug = cu.ord ? cu.ord.k : 'press'; this.sel = this.sug; if (u && !this.tgt) this.aim(true); this.preview(); this.hud.tray(); sfx('freeze'); }
  opts(k) { return k === 'move' ? { tgt: this.tgt, part: this.part, x: this.mv?.x, z: this.mv?.z, ly: this.mv?.ly ?? -1 } : { tgt: this.tgt, part: this.part, a: k === 'vent' ? 40 : 88 }; }
  preview() {
    this.view.ghost = null; this.fore = null; const u = this.u; if (this.mode !== 1 || !this.sel || !u || (!this.frozen && !this.coop)) { this.hud.tray(); return; } if (this.sel === 'move' && !this.mv) { const s = safeSpot(this.B, u, T(1.4)); this.mv = { x: s.x, z: s.z, ly: s.l }; }
    if (this.coop) return this.hud.tray(); const C = fork(this.B), c = byId(C, this.me); for (const f of C.units) if (f.kind === 'frame' && f.team === 0 && f !== c && f.drv === 1) f.drv = 2; c.drv = 1; c.ord = makeOrder(C, c, this.sel, this.opts(this.sel)); const d0 = C.dmg[c.slot] || 0, h0 = c.hp, k0 = C.taken[c.slot] || 0, path = [[c.x, c.y, c.z]], lim = Math.min(T(4), c.ord.d + 6); let br = C.broken.length, over = false, i = 0;
    for (; i < lim && C.status === 'run' && c.alive && c.ord; i++) { step(C, {}); if (c.act === 'over') over = true; if (i % 5 === 0) path.push([c.x, c.y, c.z]); } path.push([c.x, c.y, c.z]); this.fore = { k: this.sel, s: i / 30, dmg: (C.dmg[c.slot] || 0) - d0, heat: c.heat, hp: c.hp - h0, took: (C.taken[c.slot] || 0) - k0, broke: C.broken.length - br, over, dead: !c.alive }; this.view.ghost = path; this.hud.tray();
  }
  order(k) {
    const u = this.u; if (!u || !u.alive) return; if (k === 'skill' && u.cdS > 0) return; const o = this.opts(k), e = [this.B.t, 'o', this.me, k, o.tgt || 0, o.part ?? -1, round(o.x ?? u.x), round(o.z ?? u.z), o.ly ?? -1, o.a ?? 88]; if (this.coop) { this.net.send({ k: 'o', o: e.slice(3) }); this.hud.queued(k); sfx('ok'); return; }
    if (!cleanOrder(e.slice(3))) return; this.entry(e); for (const h of this.B.haz) this.alert.add(h.id); this.lastK = k; this.mv = null; sfx('ok'); const n = this.need(); if (n.length) { this.me = n[0].id; this.view.me = this.me; this.frozen = false; this.freeze(this.reason); this.hud.mode(); return; } this.frozen = false; this.view.ghost = null; this.fore = null; this.hud.tray();
  }
  // 定格推进一格之前：该停就停
  gate() {
    if (!this.frozen && !this.B.units.some((v) => v.alive && v.team !== 0)) return false; // 敌人还没登场，先别停
    const n = this.need(); for (const u of n) { const why = this.hot(u); if (this.until && !why && RUN_NEXT.has(this.lastK || 'x')) { const t = byId(this.B, this.tgt); this.entry([this.B.t, 'o', u.id, 'press', t ? t.id : 0, t ? this.part : -1, 0, 0, -1, 88]); continue; } if (u.id !== this.me) { this.me = u.id; this.view.me = u.id; this.hud.mode(); } this.freeze(why || '指令完成'); return true; }
    const u = this.u; if (u && u.alive && u.drv === 1 && u.ord && u.ord.k !== 'evade' && u.ord.k !== 'move' && this.B.t % 3 === 0) { const fresh = this.B.haz.filter((h) => h.dl <= 0 && h.team !== 0 && h.w > 0 && !this.alert.has(h.id)); if (fresh.length) { if (danger(this.B, u, u.x, u.z, layerOf(u), T(1.0)) * this.B.refHp > 0.035 * u.mhp) { for (const h of this.B.haz) this.alert.add(h.id); this.freeze('预兆即将命中'); return true; } if (fresh.some((h) => h.c === 1 && h.w < T(1.6)) && u.cdH <= T(0.5) && u.ord.k !== 'breakc') { for (const h of fresh) if (h.c === 1) this.alert.add(h.id); this.freeze('橙色预兆：用重炮可以打断'); return true; } } }
    return false;
  }
  // —— 手操 ——
  hand() {
    const u = this.u; if (!u) return; this.aim(); const r = this.input.read(this.view.rig.yaw + this.view.rig.off); let ly = -1; if (this.lyq >= 0) { ly = this.lyq; this.lyq = -1; } const a = [r.mx, r.mz, ly, r.b, this.tgt, this.part], key = a.join(); if (key === this.last) return; if (this.coop && ly < 0 && this.sinceSend < 2 && r.b === this.lastB) return; this.sinceSend = 0; this.lastB = r.b; this.last = ly >= 0 ? '' : key; this.entry([this.B.t, 'c', this.me, ...a]);
  }
  tick() { step(this.B, this.cmds); this.sinceSend++; this.view.tick(); this.hud.events(this.B.ev); }
  recv(m) { if (m.k === 't') { this.srvT = m.t; for (const e of m.e) if (e[0] >= this.t0) this.q.push(e); if (m.h !== undefined) this.hash = [m.t, m.h]; } else if (m.k === 'sig') { this.view.sig.set(m.id, { s: SIGS[m.n], t: 2.6 }); sfx('ui'); } else if (m.k === 'snap') this.o.onSnap?.(m, this); else if (m.k === 'end') this.finish(m); }
  update(dt) {
    dt = Math.min(dt, 0.1); const B = this.B, v = this.view; let sim = 0; const want = (this.mode === 1 && this.frozen) ? 1 : 0; env.uFreeze.value += (want - env.uFreeze.value) * Math.min(1, dt * 9);
    if (this.coop) { if (this.mode === 0 && B.status === 'run') this.hand(); const lag = this.srvT - B.t; this.acc += lag > 40 ? Math.min(90, lag - 8) * DT : dt * (lag > 8 ? 1.6 : 1); let n = 0; /* 落后超过一秒多就按实际差距追，不受帧率限制 */ while (this.acc >= DT && B.t < this.srvT && B.status === 'run' && n++ < 90) { while (this.q.length && this.q[0][0] <= B.t) { const e = this.q.shift(); applyEntry(B, this.cmds, e); if (e[1] === 'x' || e[1] === 'j') this.frames = this.squad(); } this.tick(); if (this.hash && this.hash[0] === B.t) { if (this.hash[1] !== hashState(B) && !this.desync) { this.desync = 1; this.net.send({ k: 'sync' }); } this.hash = null; } this.acc -= DT; sim += DT; } if (this.acc > DT) this.acc = DT; }
    else if (!this.paused && B.status === 'run') {
      const slow = v.slow > 0 ? ((v.slow -= dt), 0.25) : 1; this.acc += dt * this.speed * slow; let n = 0;
      while (this.acc >= DT && B.status === 'run' && n++ < 14) { if (this.mode === 0) this.hand(); if (this.mode === 1) { if (this.frozen || this.gate()) { this.acc = Math.min(this.acc, DT * 0.99); break; } } this.tick(); this.acc -= DT; sim += DT; } if (this.acc > DT) this.acc = DT;
    }
    v.sel = this.mode === 2 ? 0 : this.tgt; v.part = this.mode === 2 ? undefined : this.part; if (B.status !== 'run') { this.endT = (this.endT || 0) + dt; if (!this.done && !this.coop && this.endT > 1.5) this.finish(); sim = dt * 0.35; }
    v.frame(dt, Math.min(1, this.acc / DT), this.frozen || this.paused ? 0 : B.status === 'run' ? dt * this.speed : sim); this.hud.frame(dt);
  }
  // 直接看结果：剩下的全部交给放映快进
  skip() { if (this.coop || this.done) return; this.setMode(2); this.view.quiet = true; const t0 = performance.now(); while (this.B.status === 'run' && performance.now() - t0 < 4000) step(this.B, this.cmds); if (this.B.status !== 'run') this.endT = 9; this.view.quiet = false; }
  finish(m) { if (this.done) return; this.done = 1; if (document.pointerLockElement) document.exitPointerLock?.(); this.o.onEnd(m || { win: this.B.status === 'win', log: this.log, why: this.B.why }, this); }
  dispose() { this.input.dispose(); this.hud.dispose(); this.view.dispose(); this.E.canvas.style.cursor = ''; }
}
const round = (v) => Math.round(v * 100) / 100;
export const SIGS = ['看红圈，散开', '我来打断', '集火部位', '我要降温', '帮我分担', '干得漂亮'];
