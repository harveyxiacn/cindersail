// 战斗界面。只负责显示和把点击交给 Session。
import { h, fill, fmt, store } from '../ui/dom.js';
import { byId, defOf, bandMul, layerOf, dist, partLocked, T, HEAT } from '../../shared/kernel.js';
import { ORDERS, CONDS, CARDS } from '../../shared/orders.js';
import { FRAMES, PILOTS, TYPES, ARMORS, TYPE_MUL } from '../../shared/frames.js';
import { RULES } from '../../shared/stages.js';
import { BOSSES } from '../../shared/bosses.js';
import { MODES, SIGS } from './session.js';
import { sfx } from '../audio.js';
import { openSettings } from '../ui/settings.js';

// 指令与按钮用的小图形，全部是手写路径
export const ICON = {
  light: 'M3 12h11M14 9l6 3-6 3z', heavy: 'M2 9h12v6H2zM14 6l8 6-8 6z', melee: 'M5 19 17 5l2 0 0 2L7 21zM4 15l5 5', dash: 'M3 6l7 6-7 6M11 6l7 6-7 6', vent: 'M12 21V4M12 5 4 9v9l8 3M12 5l8 4v9l-8 3', skill: 'M12 2l2.6 7.4L22 12l-7.4 2.6L12 22l-2.6-7.4L2 12l7.4-2.6z', up: 'M12 4l7 8h-4v8H9v-8H5z', down: 'M12 20l-7-8h4V4h6v8h4z', target: 'M12 3v5M12 16v5M3 12h5M16 12h5M12 9a3 3 0 100 6 3 3 0 000-6z', pause: 'M7 4v16M17 4v16',
  press: 'M3 7h10M3 12h16M3 17h10', rush: 'M4 18 18 6M18 6h-8M18 6v8', move: 'M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3', evade: 'M4 17c6 0 5-10 15-10M15 3l4 4-4 4', guard: 'M12 3l8 3v6c0 5-3.5 7.6-8 9-4.5-1.4-8-4-8-9V6z', breakc: 'M13 2 5 13h6l-1 9 9-12h-6z', away: 'M20 12H5M10 6l-6 6 6 6',
};
export const icon = (k, s = 22) => { const n = 'http://www.w3.org/2000/svg', e = document.createElementNS(n, 'svg'), p = document.createElementNS(n, 'path'); e.setAttribute('viewBox', '0 0 24 24'); e.setAttribute('width', s); e.setAttribute('height', s); e.setAttribute('aria-hidden', 'true'); p.setAttribute('d', ICON[k] || ICON.skill); e.append(p); return e; };
const KEYS = { light: '左键', heavy: '右键', melee: 'F', dash: 'Shift', vent: 'R', skill: 'E', up: '空格', down: 'Z' }, NAMES = { light: '主炮', heavy: '重炮', melee: '近战', dash: '冲刺', vent: '展帆', skill: '机体技', up: '升', down: '降' };
const ARM_TIP = (a, ty) => { const m = TYPE_MUL[ty][a]; return m > 1 ? ['克制', 'good'] : m < 1 ? ['被克', 'bad'] : ['普通', '']; };

export class Hud {
  constructor(s, title) {
    this.s = s; const T2 = s.input.touch, B = s.B, st = B.st; this.cache = {}; this.tips = new Set(store.get('tips', []));
    this.el = h('div.hud' + (T2 ? '.touch' : ''), h('div.hd-l', h('button.ib', { 'aria-label': s.coop ? '菜单' : '暂停', onclick: () => s.pause(!s.paused) }, icon('pause', 18)), h('div.hd-t', h('b', title || ''), h('span', (this.wv = h('em')), h('button.rule', { onclick: () => this.banner(RULES[st.rule].d, 4200) }, RULES[st.rule].n)))),
      (this.md = h('div.modes', { role: 'group', 'aria-label': '战斗模式' }, MODES.map((n, i) => h('button', { onclick: () => s.setMode(i) }, h('b', n), h('i', ['即时', '回合', '自动'][i]))))), (this.sp = h('div.speed', [1, 2, 4].map((n) => h('button', { onclick: () => { s.speed = n; this.mode(); } }, '×' + n)), h('button.wide', { onclick: () => s.skip() }, '直接看结果'))),
      (this.boss = h('div.boss')), (this.sq = h('div.squad')), (this.tg = h('div.tgt')), (this.ht = h('div.heat', h('div.heat-b', (this.hf = h('i')), h('u', { style: { left: '30%' } }), h('u', { style: { left: '70%' } }), (this.wb = h('s'))), (this.hn = h('b', '0')), (this.hs = h('span')), (this.lay = h('div.lay', { 'aria-hidden': 'true' }, [2, 1, 0].map((l) => h('i', ['低', '中', '高'][l])))))),
      (this.act = h('div.acts')), (this.tr = h('div.tray', { hidden: true })), (this.ru = h('div.rules', { hidden: true })), (this.bn = h('div.banner', { role: 'status', 'aria-live': 'polite' })), (this.qt = h('div.quote', { 'aria-live': 'polite' })), (this.tp = h('div.coach', { role: 'status', 'aria-live': 'polite' })), (this.jo = h('div.joy', { hidden: true }, h('i'))));
    s.o.stageEl.append(this.el); this.btn = {}; for (const k of ['up', 'down', 'melee', 'vent', 'skill', 'dash', 'heavy', 'light']) { const b = h('button.act.a-' + k, { 'aria-label': NAMES[k] }, h('svg-i', icon(k, 24)), h('b', NAMES[k]), h('kbd', KEYS[k]), h('em')); const dn = (e) => { e.preventDefault(); if (k === 'up') return s.layer(1); if (k === 'down') return s.layer(-1); b.setPointerCapture?.(e.pointerId); s.input.press(k); b.classList.add('on'); }, up = () => { if (k !== 'up' && k !== 'down') s.input.release(k); b.classList.remove('on'); }; b.addEventListener('pointerdown', dn); b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('contextmenu', (e) => e.preventDefault()); this.btn[k] = b; this.act.append(b); }
    this.t = 0; this.squad();
  }
  nameOf(u) { return u.name || FRAMES[u.f].n; }
  once(id, s, ms = 6500) { if (this.tips.has(id) || this.coachT > 0) return; this.tips.add(id); store.set('tips', [...this.tips]); fill(this.tp, h('b', '提示'), h('span', s)); this.tp.classList.add('on'); this.coachT = ms / 1000; }
  squad() { const s = this.s; this.cards = s.squad().map((u, i) => { const p = PILOTS[u.p], c = { id: u.id }; c.el = h('button.unit', { onclick: () => s.take(u.id), 'aria-label': '切换到' + FRAMES[u.f].n }, h('span.seal', p ? p.seal : FRAMES[u.f].n[0]), h('span.un', h('b', u.name || FRAMES[u.f].n), (c.st = h('i'))), h('span.bars', (c.hp = h('i.hp')), (c.ht = h('i.ht'))), !s.coop && h('kbd', i + 1)); return c; }); fill(this.sq, s.coop && this.shout(), this.cards.map((c) => c.el)); this.n = this.cards.length; this.sq.className = 'squad' + (s.coop ? ' coop' : '') + (this.n > 4 ? ' many' : ''); this.stack(); }
  // 联机喊话：一个按钮，点开选一句
  shout() { const list = h('div.sig-l', { hidden: true }, SIGS.map((t, i) => h('button', { onclick: () => { this.s.net.send({ k: 'sig', n: i }); flip(false); } }, t))), btn = h('button.sig-t', { 'aria-expanded': 'false', onclick: () => flip(list.hidden) }, '喊话'), flip = (on) => { list.hidden = !on; btn.setAttribute('aria-expanded', String(on)); }; return h('div.sig', btn, list); }
  mode() { const s = this.s; [...this.md.children].forEach((b, i) => { b.classList.toggle('on', i === s.mode); b.setAttribute('aria-pressed', i === s.mode); }); this.el.dataset.mode = s.mode; this.sp.hidden = s.mode !== 2 || s.coop; [...this.sp.children].forEach((b, i) => b.classList.toggle('on', s.speed === [1, 2, 4][i])); this.act.hidden = s.mode !== 0; this.ht.hidden = s.mode === 2; this.ru.hidden = s.mode !== 2; this.ruleId = ''; if (s.mode === 2) this.once('m2', '放映：机体按战术卡自己打。左侧高亮的是正在生效的规则，战术卡可以在机库里改。'); if (s.mode === 1) this.once('m1', '定格：轮到你下令时，时间会停住。选指令能先看到结果，满意了再执行。'); this.tray(); this.inset(); }
  // 竖屏时首领血条、编队、目标三块从上往下排，各自多高量出来交给样式
  stack() { this.el.style.setProperty('--bh', this.boss.offsetHeight + 'px'); this.el.style.setProperty('--sh', this.sq.offsetHeight + 'px'); this.inset(); }
  // 哪些地方被界面盖住了，镜头要让开。定格时托盘一开一合，按打开时的高度算，免得画面来回跳
  inset() { const s = this.s, r = s.view?.rig; if (!r) return; const tall = innerWidth <= 760 && innerHeight > 500, end = (e) => e.offsetTop + e.offsetHeight; if (s.mode === 1) { if (!this.tr.hidden) { const th = this.tr.offsetHeight; this.th = th + (tall ? 62 : 12); this.el.style.setProperty('--th', th + 'px'); } r.inset = [tall ? end(this.tg.hidden ? this.sq : this.tg) : 64, Math.min(this.th || (tall ? 340 : 230), innerHeight * 0.5)]; } else r.inset = tall ? [end(this.sq), 240] : [0, 0]; }
  // —— 定格托盘 ——
  tray() {
    const s = this.s, on = s.mode === 1 && (s.frozen || s.coop); this.tr.hidden = !on; if (!on) { this.trk = ''; return; } const u = s.u; if (!u) return; const f = s.fore, K = Object.keys(ORDERS);
    const info = !f ? (s.coop ? h('span', '联机时时间不停：最多排 3 条指令，排空了由战术卡接手。') : h('span', '选一条指令')) : h('span.fore', h('em', `约 ${f.s.toFixed(1)} 秒`), h('em', '造成 ', h('b', fmt(f.dmg))), h('em' + (f.heat >= 70 ? '.hot' : ''), '热量到 ', h('b', Math.round(f.heat))), h('em' + (f.took > 0 ? '.bad' : '.good'), f.took > 0 ? ['承伤 ', h('b', fmt(f.took))] : '不会受伤'), f.broke > 0 && h('em.good', '拆下部位'), f.over && h('em.bad', '会过热停机'), f.dead && h('em.bad', '会倒下'));
    fill(this.tr, h('div.tr-h', h('b', FRAMES[u.f].n + '：' + (s.coop ? '下达指令' : s.reason)), info, h('span.tr-o', !s.coop && h('label', h('input', { type: 'checkbox', checked: s.until, onchange: (e) => { s.until = e.target.checked; if (!s.o.trial) store.set('until', s.until); } }), '遇事再停'), !s.coop && h('label', h('input', { type: 'checkbox', checked: s.all, onchange: (e) => s.setAll(e.target.checked) }), '全队听令'))),
      h('div.tr-c', K.map((k, i) => { const O = ORDERS[k], cd = k === 'skill' ? u.cdS / 30 : k === 'heavy' || k === 'breakc' ? u.cdH / 30 : 0, dis = k === 'skill' && u.cdS > 0; return h('button.ord' + (s.sel === k ? '.on' : '') + (s.sug === k && s.frozen ? '.sug' : ''), { disabled: dis, title: O.d, onclick: () => { if (s.sel === k && (s.input.touch || s.sel === s.clicked)) s.order(k); else { s.sel = s.clicked = k; s.preview(); sfx('ui'); } } }, h('kbd', (i + 1) % 10), icon(k, 24), h('b', k === 'skill' ? FRAMES[u.f].skill.n : O.n), h('i', cd > 0 ? `差 ${cd.toFixed(1)} 秒` : s.sug === k && s.frozen ? '建议' : O.s + ' 秒')); })),
      h('div.tr-f', h('p', s.sel ? (s.sel === 'skill' ? FRAMES[u.f].skill.d : ORDERS[s.sel].d) : ''), s.sel === 'move' && h('span.tr-l', '点地面选位置，高度：', ['低', '中', '高'].map((n, l) => h('button.chip' + ((s.mv?.ly ?? -1) === l ? '.on' : ''), { onclick: () => { s.mv = { ...s.mv, ly: l }; s.preview(); } }, n))), h('button.btn.pri', { onclick: () => s.order(s.sel || 'press') }, s.coop ? '排入' : '执行', h('kbd', '空格'))));
    this.inset();
  }
  queued(k) { this.banner('已排入：' + ORDERS[k].n, 900); }
  // —— 放映规则 ——
  rules(u) { const c = u.card || CARDS.steady, id = u.id + ':' + c.rules.length; if (this.ruleId !== id) { this.ruleId = id; fill(this.ru, h('b', FRAMES[u.f].n + ' 的战术卡'), (this.rl = c.rules.map((r) => h('div', h('span', CONDS[r.c].n + (CONDS[r.c].def !== undefined ? ' ' + r.v + (CONDS[r.c].u || '') : '')), h('i', ORDERS[r.o].n))))); } this.rl.forEach((e, i) => e.classList.toggle('on', u.ord && u.v.rule === i)); }
  stick(p) { this.jo.hidden = !p; if (p) { this.jo.style.left = p.x + 'px'; this.jo.style.top = p.y + 'px'; this.jo.firstChild.style.transform = `translate(${p.dx}px,${p.dy}px)`; } }
  banner(s, ms = 2200) { this.bn.textContent = s; this.bn.classList.add('on'); clearTimeout(this.bT); this.bT = setTimeout(() => this.bn.classList.remove('on'), ms); }
  quote(s, who) { fill(this.qt, h('i', who || ''), h('b', s)); this.qt.classList.add('on'); clearTimeout(this.qT); this.qT = setTimeout(() => this.qt.classList.remove('on'), 5200); }
  float(e, u) { this.quote(e.s, u.kind === 'frame' ? (u.p ? PILOTS[u.p].n : FRAMES[u.f].n) : defOf(u.def)?.n); }
  wave(e) { if (e.of > 1) this.banner(`第 ${e.n} 波`, 1500); const st = this.s.B.st; if (e.n === 1) { const b = st.waves[0][0][0]; if (BOSSES[b]) this.banner(BOSSES[b].tip, 6500); } }
  events(ev) { const s = this.s; for (const e of ev) { if (e.k === 'cast' && e.c === 1) this.once('orange', '橙色条纹是可以打断的招式：趁读条时用重炮命中它。'); if (e.k === 'cast' && e.c === 2) this.once('red', '红色区域必须躲开。冲刺途中不会受伤，升降高度也能躲。'); if (e.k === 'part') this.once('part', '拆下部位会削弱敌人，也会多掉材料。滚轮或 X 键换部位。'); if (e.k === 'over' && e.id === s.me) this.once('over', '过热会停机 3.5 秒，而且受到的伤害更高。热量到 80 左右就该展帆了。'); } }
  menu(v) { this.mn?.remove(); this.mn = null; if (!v) return; const s = this.s, back = () => (s.coop ? this.menu(false) : s.pause(false)); this.mn = h('div.veil', { onclick: (e) => e.target === this.mn && back() }, h('section.sheet.menu', { role: 'dialog', 'aria-label': '暂停' }, h('header', h('h2', s.coop ? '菜单' : '暂停')), h('div.sheet-b', h('button.btn.pri', { onclick: back }, '继续'), h('button.btn', { onclick: () => this.help() }, '操作说明'), h('button.btn', { onclick: () => openSettings(s) }, '设置'), h('button.btn.dan', { onclick: () => s.o.onQuit(s) }, s.coop ? '离开战斗（机体交给战术卡）' : s.o.trial ? '结束试驾，回机库' : '放弃这场战斗')))); document.body.append(this.mn); this.mn.querySelector('.btn').focus(); }
  help() { import('../ui/help.js').then((m) => m.openHelp()); }
  // —— 每帧 ——
  frame(dt) {
    const s = this.s, B = s.B, u = s.u; if (!u) return; const C = this.cache, set = (k, el, p, v) => { if (C[k] !== v) { C[k] = v; if (p === 'text') el.textContent = v; else if (p === 'w') el.style.transform = `scaleX(${v})`; else if (p === 'clip') el.style.clipPath = `inset(0 ${v}% 0 0)`; else el.className = v; } };
    if (this.coachT > 0 && (this.coachT -= dt) <= 0) this.tp.classList.remove('on'); if (u.heat >= 70 && u.act !== 'over') this.once('blaze', FRAMES[u.f].invert ? '这台机体在冷区伤害更高，展帆降温。' : '热量到 70 就进入炽区，伤害提升。到 100 会过热停机。'); if (u.heat >= 82) this.once('vent', s.mode === 0 ? `按住${s.input.touch ? '「展帆」' : ' R '}散热。炽区展帆还会放出一圈炽流，降到 34–50 收帆，有 4 秒增伤。` : '选「展帆」散热。炽区展帆会放出一圈炽流。');
    if (s.mode === 0 && B.t > 20 && !s.input.touch) this.once('go', 'WASD 移动，左键主炮，右键重炮，F 近战，Shift 冲刺。随时按 Tab 切到回合制，按 T 交给自动。', 9000); if (s.mode === 0 && s.input.touch && B.t > 20) this.once('go2', '左侧拖动移动，右侧拖动转镜头。上方可以随时切换即时、回合、自动。', 9000);
    set('hf', this.hf, 'clip', Math.max(0, 100 - Math.round(u.heat * 2) / 2)); const zone = u.act === 'over' ? 'over' : u.heat >= 70 ? 'blaze' : u.heat < 30 ? 'cold' : 'warm'; set('hz', this.ht, 'class', 'heat ' + zone + (u.act === 'vent' && u.v.ventFrom >= 70 ? ' venting' : '')); set('hn', this.hn, 'text', String(Math.round(u.heat))); set('hs', this.hs, 'text', u.act === 'over' ? '过热停机' : u.b.glow ? '余温 +12%' : zone === 'warm' ? '温区' : (zone === 'blaze' ? '炽区 ' : '冷区 ') + (bandMul(u) >= 1 ? '+' : '') + Math.round((bandMul(u) - 1) * 100) + '%');
    if ((this.t += dt) < 0.066) return; this.t = 0; const L = layerOf(u); if (C.L !== L) { C.L = L; [...this.lay.children].forEach((e, i) => e.classList.toggle('on', 2 - i === L)); }
    set('wv', this.wv, 'text', s.o.trial ? '剩余 ' + Math.max(0, Math.ceil((B.limit - B.t) / 30)) + ' 秒' : B.st.kind === 'boss' || B.st.id === 'raid' ? '首领战' : `第 ${Math.max(1, B.wave + 1)} / ${B.st.waves.length} 波`); if (s.squad().length !== this.n) this.squad();
    for (const c of this.cards) { const f = byId(B, c.id); if (!f) { c.el.className = 'unit gone'; continue; } set('h' + c.id, c.hp, 'w', Math.max(0, Math.round((f.hp / f.mhp) * 100) / 100)); set('t' + c.id, c.ht, 'w', Math.round(f.heat) / 100); set('c' + c.id, c.el, 'class', 'unit' + (c.id === s.me ? ' on' : '') + (f.alive ? '' : ' down') + (f.heat >= 70 ? ' blaze' : '') + (f.act === 'over' ? ' over' : '')); set('s' + c.id, c.st, 'text', !f.alive ? '已倒下' : f.act === 'over' ? '停机' : f.drv === 0 ? '亲驾' : f.ord ? ORDERS[f.ord.k].n : f.drv === 1 ? '待令' : '观察'); }
    if (s.mode === 0) {
      if (this.skillFrame !== u.f) {
        this.skillFrame = u.f;
        const skill = FRAMES[u.f].skill;
        this.btn.skill.querySelector('b').textContent = skill.n;
        this.btn.skill.title = skill.n + ' · ' + skill.d;
        this.btn.skill.setAttribute('aria-label', '机体技 ' + skill.n);
      }
      const cd = (k, v, max) => { const b = this.btn[k], q = v > 0 ? Math.min(1, v / max) : 0, t = v > 6 ? (v / 30).toFixed(1) : ''; if (C['q' + k] !== t) { C['q' + k] = t; b.style.setProperty('--cd', q); b.lastChild.textContent = t; b.classList.toggle('cd', v > 6); } }; cd('heavy', u.cdH, T(4.5)); cd('dash', u.cdD, T(1.15)); cd('skill', u.cdS, T(FRAMES[u.f].skill.cd)); this.btn.vent.classList.toggle('hot', u.heat >= 80); }
    if (s.mode === 2) this.rules(u); this.target(u); this.bosses();
  }
  target(u) {
    const s = this.s, auto = s.mode === 2, t = byId(s.B, auto ? u.tgt : s.tgt), part = auto ? u.part : s.part;
    const key = t && t.alive ? [t.id, t.arm, part, u.f, s.mode, t.parts.map((p,i) => p.dead ? 'x' : +partLocked(t,i)).join('')].join(':') : ''; if (this.cache.tg !== key) { this.cache.tg = key; this.tg.hidden = !key; if (key) { const D = defOf(t.def) || {}, F = FRAMES[u.f], a = ARM_TIP(t.arm, F.light.type), b = ARM_TIP(t.arm, F.heavy.type); fill(this.tg, h('div.tg-h', h('b', D.n || ''), (this.range = h('i.range')), h('span.arm', ARMORS[t.arm])),
        h('div.target-hp', this.hp = h('i')), h('div.tg-m', h('span', '主炮·' + TYPES[F.light.type] + ' ', h('i.' + (a[1] || 'n'), a[0])), h('span', '重炮·' + TYPES[F.heavy.type] + ' ', h('i.' + (b[1] || 'n'), b[0]))), t.parts.length ? h('div.tg-p', t.parts.map((p, i) => h('button' + (i === part ? '.on' : '') + (p.dead ? '.dead' : ''), { disabled: p.dead || auto || partLocked(t, i), onclick: () => { s.part = part === i ? -1 : i; s.preview(); } }, p.n, partLocked(t, i) ? ' · 锁' : ''))) : null); } if (s.mode === 1) this.inset(); }
    if (key) {
      const distance = dist(u,t), tooFar = distance > FRAMES[u.f].light.rng * (u.b.setup ? 1.5 : 1) + t.r;
      const range = Math.round(distance) + ' 米';
      if (this.range.textContent !== range) this.range.textContent = range;
      this.range.classList.toggle('warn', tooFar);
      this.range.title = tooFar ? '目标在主炮射程外' : '目标距离';
      this.hp.style.transform = 'scaleX(' + Math.max(0,t.hp / t.mhp) + ')';
    }
  }
  bosses() {
    const B = this.s.B, L = B.units.filter((u) => u.alive && u.team === 1 && (u.kind === 'boss' || u.kind === 'mini' || u.kind === 'sat')); const key = L.map((u) => u.id).join(); if (this.cache.bk !== key) { this.cache.bk = key; this.bb = L.map((u) => { const D = defOf(u.def), q = {}; q.id = u.id; q.el = h('div.bb', h('div.bb-n', h('b', D.n), D.t && h('span', D.t), (q.st = h('i'))), h('div.bb-h', (q.hp = h('i')), (D.phases || []).slice(1).map((p) => h('u', { style: { left: p.hp * 100 + '%' } }))), h('div.bb-p', (q.po = h('i')))); return q; }); fill(this.boss, this.bb.map((q) => q.el)); this.stack(); }
    for (const q of this.bb || []) { const u = byId(B, q.id); if (!u) continue; q.hp.style.transform = `scaleX(${Math.max(0, u.hp / u.mhp)})`; q.po.style.transform = `scaleX(${u.kind === 'sat' ? 1 - u.chg.t / u.chg.max : Math.min(1, u.poise / u.pmax)})`; const t = u.stag > 0 ? `失衡 ${(u.stag / 30).toFixed(1)}s` : u.twinLock ? '血量差太多，先打另一艘' : u.b.guard ? '减伤中' : u.kind === 'sat' ? `充能 ${Math.ceil(u.chg.t / 30)}s` : (u.hp / u.mhp * 100).toFixed(0) + '%'; if (q.tx !== t) { q.tx = t; q.st.textContent = t; } q.el.classList.toggle('stag', u.stag > 0); q.el.classList.toggle('sat', u.kind === 'sat'); }
  }
  dispose() { this.el.remove(); this.mn?.remove(); clearTimeout(this.bT); clearTimeout(this.qT); }
}
