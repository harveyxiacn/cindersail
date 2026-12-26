// 菜单外壳：顶栏、导航、左右面板。页面只管填内容。
import { h, fill, fmt, modal } from './dom.js';
import { S, now, onState, api } from '../net.js';
import { G } from '../game.js';
import { need, glowCap, GLOW, MAX_LV } from '../../shared/economy.js';
import { openSettings } from './settings.js';
import { openHelp } from './help.js';
import { sfx } from '../audio.js';

export const TABS = [['home', '夜原'], ['map', '战役'], ['hangar', '机库'], ['dock', '船坞'], ['tower', '高塔'], ['raid', '首领']];
export const phone = () => innerWidth <= 860 && innerHeight > 520; // 竖屏手机；横屏用左右分栏
let el, top, nav, main, side, off, timer;

export const clock = (ms) => { const s = Math.max(0, Math.floor(ms / 1000)), p = (n) => String(n).padStart(2, '0'); return s >= 3600 ? `${Math.floor(s / 3600)}:${p(Math.floor(s / 60) % 60)}:${p(s % 60)}` : `${Math.floor(s / 60)}:${p(s % 60)}`; };
export const RES = { coin: ['流明', '强化、打造、扩建都要用'], steel: ['帆钢', '拆解构件和战斗掉落'], ember: ['余烬', '精英和首领掉落，打造和突破用'], pages: ['残页', '换图纸和机体'] };

export function mount(root) {
  top = h('header.top'); nav = h('nav.nav', { 'aria-label': '主导航' }); main = h('main.pane', { hidden: true }); side = h('aside.side', { hidden: true });
  el = h('div.menu-ui', top, main, side, nav); root.append(el);
  off = onState(() => bar()); timer = setInterval(tick, 1000); bar();
}
export function unmount() { off?.(); clearInterval(timer); el?.remove(); el = null; }
export const mounted = () => !!el;

function bar() {
  const p = S.p; if (!el || !p) return; const cap = glowCap(p);
  fill(top, h('button.me', { onclick: () => openSettings(), 'aria-label': '设置与存档' }, h('span.seal', '塔'), h('span', h('b', p.name), h('i', '等级 ', h('em', p.lv)), h('span.xp', h('i', { style: { transform: `scaleX(${p.lv >= MAX_LV ? 1 : p.xp / need(p.lv)})` } })))),
    h('div.res', h('button.glow', { onclick: glowInfo }, h('i', '余辉'), h('span', h('b', p.glow), h('s', '/' + cap))), Object.entries(RES).map(([k, [n, d]]) => h('button', { onclick: () => modal(n, h('p', d + '。现在有 ' + p[k].toLocaleString('en-US') + '。'), [['好', null, 'pri']]) }, h('i', n), h('b', fmt(p[k]))))),
    h('div.tools', S.test && h('button.btn.sm', { onclick: testPanel }, '测试工具'), h('button.btn.sm', { onclick: openHelp }, '玩法'), h('button.btn.sm', { onclick: () => openSettings() }, '设置')));
  fill(nav, TABS.map(([k, n]) => h('button' + (G.screen === k ? '.on' : ''), { onclick: () => { if (G.screen !== k) { sfx('ui2'); G.go(k); } }, 'aria-current': G.screen === k ? 'page' : null }, n)));
}
function glowInfo() { const p = S.p, cap = glowCap(p), left = p.glow >= cap ? 0 : (cap - p.glow) / GLOW.perHour * 3600e3 - (now() - p.glowAt); modal('余辉', h('div.help', h('p', `点亮一场战斗用 ${GLOW.cost} 点，每小时恢复 ${GLOW.perHour} 点，上限 ${cap}。`), h('p', left > 0 ? `${clock(left)} 后回满。` : '已经满了。'), h('p', '不点亮也能打，拿到的战录和流明是三分之一，也不掉构件。首次通关不受影响。')), [['好', null, 'pri']]); }
const ticks = new Set(); export const everySecond = (f) => ticks.add(f);
let n = 0; function tick() { for (const f of ticks) f(); if (++n % 60 === 0 && S.p && !G.sess && !document.hidden) { const p = S.p, g = Math.floor((now() - p.glowAt) / 3600e3 * GLOW.perHour); if (g > 0 && p.glow < glowCap(p)) { p.glow = Math.min(glowCap(p), p.glow + g); p.glowAt += g / GLOW.perHour * 3600e3; bar(); } } }

// left / right 是内容；wide 让左侧更宽；flow 表示手机上右侧内容直接接在下面
export function show(left, right, o = {}) {
  ticks.clear(); el.dataset.screen = G.screen; bar(); main.hidden = !left; side.hidden = !right || (o.flow && phone()); main.className = 'pane' + (o.wide ? ' wide' : '') + (o.cls ? ' ' + o.cls : ''); side.className = 'side';
  if (left) { fill(main, left, o.flow && phone() ? right : null); main.scrollTop = 0; } else fill(main); if (right && !(o.flow && phone())) fill(side, h('button.x', { 'aria-label': '关闭', onclick: closeSide }, '×'), right); else fill(side);
  if (left) fit(); else requestAnimationFrame(fit);
}
export const setSide = (c, open) => { if (!el) return; side.hidden = !c; fill(side, h('button.x', { 'aria-label': '关闭', onclick: closeSide }, '×'), c); if (open) side.classList.add('open'); side.scrollTop = 0; requestAnimationFrame(fit); };
export const closeSide = () => side.classList.remove('open');
export const setMain = (c) => { const y = main.scrollTop; fill(main, c); main.scrollTop = y; };
// 告诉 3D 场景哪块是空的
export function fit() {
  if (!el || !G.night) return; const W = innerWidth, H = innerHeight, m = main.hidden ? null : main.getBoundingClientRect(), s = side.hidden ? null : side.getBoundingClientRect(); let l = 0, t = 56, r = W, b = H - 60;
  if (phone()) { t = 100; if (m && m.top > 120) b = m.top; } else { if (m) l = m.right; if (s) r = s.left; if (r - l < 160) { l = 0; r = W; } }
  const home = el.querySelector('.home')?.getBoundingClientRect(); if (home) { if (phone()) b = home.top; else l = home.right; } G.night.free(l, t, r, Math.max(t + 120, b));
}
addEventListener('resize', () => requestAnimationFrame(fit));

export function testPanel() {
  const go = (d, n) => h('button.btn', { onclick: async () => { try { const r = await api('test', { do: d }); G.go(G.screen); if (r.off) G.ui.offline(r.off); else (await import('./dom.js')).toast(n); } catch (e) { (await import('./dom.js')).toast(e.message, 1); } } }, n);
  modal('测试工具', h('div', h('p.note', '只在测试服出现，直接改当前存档。'), h('div.grid2', go('mats', '加一批材料'), go('level', '升 10 级'), go('gear', '换上一套明亮构件'), go('stages', '解锁全部关卡和机体'), go('glow', '补满余辉'), go('offline', '模拟离线 8 小时'))), [['关闭', null, 'pri']]);
}
