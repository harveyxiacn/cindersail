// 夜原：打开游戏看到的第一屏。只回答三件事：接下来打什么、离线攒了什么、首领还剩多少。
import { h, fill, fmt, toast, store } from './dom.js';
import { S, api, now } from '../net.js';
import { G } from '../game.js';
import { show, everySecond, clock } from './shell.js';
import { modePick, kindTag, volOf, gauge, NUM, getMode } from './bits.js';
import { frontier, cleared, offlineSum, GLOW } from '../../shared/economy.js';
import { STAGE } from '../../shared/stages.js';
import { BOSSES } from '../../shared/bosses.js';

export let raidInfo = null; let raidAt = 0;
export async function loadRaid(force) { if (!force && raidInfo && Date.now() - raidAt < 20000) return raidInfo; raidInfo = await api('raid'); raidAt = Date.now(); return raidInfo; }

export function home() {
  const p = S.p, st = frontier(p), done = cleared(p, st.id), g = gauge(st), v = volOf(st); G.night.place(st.vol); G.night.squad(p.squad); G.night.look('home'); G.night.towerHeat = 0.5 + Math.min(0.5, Object.keys(p.clear).length / 60);
  const off = h('div.line'), raid = h('div.line');
  const drawOff = () => { const s = offlineSum(p, now()); fill(off, h('b', '放映'), h('span', s.stage ? `${s.stage} ${STAGE[s.stage].n}` : '还没有路线', h('i', !s.stage ? '通关第一关后，离线时会自动放映' : s.real < 0.05 ? '刚刚收过，过几分钟再来' : `已攒 ${clock(s.real * 3600e3)}，战录 ${fmt(s.xp)}，流明 ${fmt(s.coin)}`)), h('button.btn.sm', { disabled: s.real < 0.05, onclick: async () => { try { const r = await api('me'); if (r.off) G.ui.offline(r.off); G.go('home'); } catch (e) { toast(e.message, 1); } } }, '收取')); };
  const drawRaid = () => { const r = raidInfo; fill(raid, h('b', '首领'), r ? h('span', BOSSES[r.boss].n, h('i', `全服进度 ${Math.min(100, Math.round(r.prog * 100))}%，还剩 ${clock(r.ends - now())}`)) : h('span', '正在瞭望'), h('button.btn.sm', { onclick: () => G.go('raid') }, '查看')); };
  drawOff(); drawRaid(); loadRaid().then(drawRaid, () => {}); const lit = store.get('lit', true) && p.glow >= GLOW.cost;
  show(null, null); const old = document.querySelector('.home'); old?.remove();
  document.querySelector('.menu-ui').append(h('section.home', { 'aria-label': '接下来' },
    h('p.where', `第${NUM[st.vol]}卷 ${v.n}，${v.place}`), h('h1', done ? '星图已经点亮' : st.n), h('p.meta', h('b', st.id), kindTag(st), h('span', '建议等级 ' + st.lv), h('span.' + g.cls, '胜算' + g.word)),
    modePick(), h('div.row', h('button.btn.pri.big', { onclick: () => G.play(st.id, { lit, mode: getMode() }) }, done ? '再打一次' : '出击'), h('button.btn', { onclick: () => G.go('map', st.id) }, '看战役')), h('div.lines', off, raid)));
  everySecond(() => { drawOff(); drawRaid(); });
}
export const leaveHome = () => document.querySelector('.home')?.remove();
