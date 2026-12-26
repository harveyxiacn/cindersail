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
  const offText = h('span'), raidText = h('span');
  let collecting = false, checking = false;
  const collect = h('button.btn.sm', { onclick: async () => {
    if (collecting) return;
    collecting = collect.disabled = true;
    try {
      const r = await api('me');
      if (G.screen === 'home' && !G.sess) { G.go('home'); if (r.off) G.ui.offline(r.off); }
    } catch (e) { toast(e.message, 1); }
    finally { collecting = false; }
  } }, '收取');
  const off = h('div.line', h('b', '放映'), offText, collect);
  const raid = h('div.line', h('b', '首领'), raidText, h('button.btn.sm', {onclick: () => G.go('raid')}, '查看'));
  // 每秒只换计时文字，保留玩家正在按的按钮和键盘焦点。
  const drawOff = () => {
    const s = offlineSum(S.p, now());
    collect.disabled = collecting || s.real < 0.05;
    fill(offText, s.stage ? s.stage + ' ' + STAGE[s.stage].n : '还没有路线',
      h('i', !s.stage ? '通关第一关后，离线时会自动放映' : s.real < 0.05 ? '刚刚收过，过几分钟再来' :
        '已攒 ' + clock(s.h * 3600e3) + '，战录 ' + fmt(s.xp) + '，流明 ' + fmt(s.coin)));
  };
  const drawRaid = () => {
    const r = raidInfo;
    if (r) fill(raidText, BOSSES[r.boss].n, h('i', '全服进度 ' + Math.min(100, Math.round(r.prog * 100)) + '%，还剩 ' + clock(r.ends - now())));
    else fill(raidText, '正在瞭望');
    if (!checking && Date.now() - raidAt >= 20000) {
      checking = true;
      loadRaid().then(drawRaid, () => { raidAt = Date.now(); if (!r) fill(raidText, '暂时连不上瞭望台'); }).finally(() => { checking = false; });
    }
  };
  drawOff(); drawRaid(); const lit = () => store.get('lit', true) && S.p.glow >= GLOW.cost;
  show(null, null); const old = document.querySelector('.home'); old?.remove();
  document.querySelector('.menu-ui').append(h('section.home', { 'aria-label': '接下来' },
    h('p.where', `第${NUM[st.vol]}卷 ${v.n}，${v.place}`), h('h1', done ? '星图已经点亮' : st.n), h('p.meta', h('b', st.id), kindTag(st), h('span', '建议等级 ' + st.lv), h('span.' + g.cls, '胜算' + g.word)),
    modePick(), h('div.row', h('button.btn.pri.big', { onclick: () => G.play(st.id, { lit: lit(), mode: getMode() }) }, done ? '再打一次' : '出击'), h('button.btn', { onclick: () => G.go('map', st.id) }, '看战役')), h('div.lines', off, raid)));
  everySecond(() => { drawOff(); drawRaid(); });
}
export const leaveHome = () => document.querySelector('.home')?.remove();
