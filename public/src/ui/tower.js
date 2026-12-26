// 归航塔：扩建房间，查看离线放映。
import { h, fmt, toast } from './dom.js';
import { S, api } from '../net.js';
import { G } from '../game.js';
import { show } from './shell.js';
import { ROOMS, roomLv, roomCost, offlineRate, OFFLINE, frontier } from '../../shared/economy.js';
import { STAGE } from '../../shared/stages.js';
import { sfx } from '../audio.js';
export function tower() { const p = S.p; G.night.place(frontier(p).vol); G.night.squad(p.squad); G.night.look('tower'); show(rooms(), away(), { flow: 1 }); }
function rooms() {
  const p = S.p; return [h('h1', '归航塔'), h('p.blurb', '塔收集战斗留下的余光，你靠它重回那些战场。每扩建一层，收得更多一点。'),
    h('ol.rooms', Object.entries(ROOMS).map(([id, R]) => { const l = roomLv(p, id), c = roomCost(l), ok = p.coin >= c.coin && p.steel >= c.steel; return h('li', h('div', h('b', R.n), h('i', l + ' 层'), h('span.floors', { 'aria-hidden': 'true' }, Array.from({ length: 10 }, (_, i) => h('s' + (i < l ? '.on' : ''))))), h('p', l ? R.f(l) : R.d + '，还没有加成', l < 10 && h('em', '下一层：' + R.f(l + 1))), l < 10 ? h('button.btn', { disabled: !ok, onclick: async () => { try { await api('room', { id }); sfx('forge'); if (G.screen === 'tower' && !G.sess) { show(rooms(), away(), { flow: 1 }); G.night.towerHeat = Math.min(1, G.night.towerHeat + 0.1); } } catch (e) { toast(e.message, 1); } } }, h('span', '扩建'), h('small', h('i' + (p.coin < c.coin ? '.bad' : ''), '流明 ' + fmt(c.coin)), h('i' + (p.steel < c.steel ? '.bad' : ''), '帆钢 ' + fmt(c.steel)))) : h('span.note', '到顶了')); }))];
}
function away() {
  const p = S.p, r = offlineRate(p), u = OFFLINE.perHour, st = STAGE[r.stage];
  return h('div.away', h('h2', '离线放映'), h('p', st ? ['正在放映 ', h('b', `${st.id} ${st.n}`), '。'] : '还没有路线。通关任意一关后，会自动放映最远的那一关。'), h('table', h('tbody', [['战录', r.xp], ['流明', r.coin], ['帆钢', r.steel], ['余烬', r.ember]].map(([n, v]) => h('tr', h('td', n), h('td', h('b', fmt(v * u * 10) === '0' ? '0' : (Math.round(v * u * 10) / 10).toLocaleString('en-US')), ' 每小时'))))),
    h('p.note', `前 ${OFFLINE.full} 小时满额，之后到 ${OFFLINE.cap} 小时减半。每满 ${OFFLINE.box} 小时多一箱：一件构件和几张残页。关掉网页也会继续。`), h('button.btn', { onclick: () => G.go('map', r.stage || undefined) }, '换一条路线'),
    p.routePinned ? h('button.btn.sm', {onclick: async () => {
      try { const r = await api('route', {auto:true}); if (r.off) G.ui.offline(r.off); if (G.screen === 'tower') tower(); }
      catch (e) { toast(e.message, 1); }
    }}, '恢复自动跟随进度') : st && h('p.note', '通关新关卡后自动更新路线。'));
}
