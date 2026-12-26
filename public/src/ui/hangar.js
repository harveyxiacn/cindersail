// 机库：二十六台机体、十八位驾驶者。
import { h, toast, modal } from './dom.js';
import { S, api } from '../net.js';
import { G } from '../game.js';
import { show, setMain, setSide } from './shell.js';
import { sealOf, frameLine } from './bits.js';
import { inspect } from './studio.js';
import { trial } from './trial.js';
import { openCard } from './card.js';
import { FRAMES, FRAME_IDS, PILOTS, PILOT_IDS, ROLES, TYPES } from '../../shared/frames.js';
import { CARDS, defaultCard } from '../../shared/orders.js';
import { statsOf, hasFrame, pilotOk, masteryLv, MASTERY } from '../../shared/economy.js';
import { sfx } from '../audio.js';

let sel = '', role = '';
export function hangar(id) { const p = S.p; if (id) sel = id; if (!sel || !FRAMES[sel]) sel = p.squad[0]; stand(); show(list(), info()); }
const stand = () => { G.night.squad([sel]); G.night.look('hangar'); };
const put = async (squad, pilots) => { try { await api('squad', { squad, pilots }); sfx('ok'); setMain(list()); setSide(info()); } catch (e) { toast(e.message, 1); } };
function list() {
  const p = S.p; return [h('h1', '机库'), h('div.slots', p.squad.map((f, i) => h('div.slot' + (f === sel ? '.on' : ''), h('button', { onclick: () => pilots(i), 'aria-label': '换驾驶者' }, sealOf(p.pilots[i])), h('button.sf', { onclick: () => { sel = f; stand(); setMain(list()); setSide(info(), true); } }, h('b', FRAMES[f].n), h('i', PILOTS[p.pilots[i]]?.n || '未安排')), h('kbd', i + 1)))),
    h('div.row.filter', h('button.chip' + (role ? '' : '.on'), { onclick: () => { role = ''; setMain(list()); } }, '全部'), Object.entries(ROLES).map(([k, r]) => h('button.chip' + (role === k ? '.on' : ''), { onclick: () => { role = k; setMain(list()); } }, r.n))),
    h('div.frames', FRAME_IDS.filter((f) => !role || FRAMES[f].role === role).map((f) => { const own = hasFrame(p, f), n = p.squad.indexOf(f); return h('button.frame' + (f === sel ? '.on' : '') + (own ? '' : '.no'), { onclick: () => { sel = f; stand(); setMain(list()); setSide(info(), true); sfx('ui'); } }, h('b', FRAMES[f].n), h('i', ROLES[FRAMES[f].role].n), n >= 0 ? h('u', n + 1) : !own && h('u.lock', FRAMES[f].get.stage || '图纸')); }))];
}
function info() {
  const p = S.p, F = FRAMES[sel], own = hasFrame(p, sel), r = ROLES[F.role], n = p.frames[sel]?.n || 0, m = masteryLv(n), at = p.squad.indexOf(sel), form = { beam: '光束', slam: '砸地', volley: '齐射', shell: '曲射', hook: '钩索', grab: '钳抓', pierce: '贯穿', cycle: '轮换' }[F.heavy.form] || '', card = p.cards[sel];
  const stats = statsOf(p), pilot = PILOTS[p.pilots[at]];
  return h('div.finfo', h('div.frame-title', h('h2', F.n), h('button.btn.pri.sm', {onclick: () => trial(sel)}, '模拟试驾'), h('button.chip.inspect', {onclick: () => inspect(sel)}, '模型检视')), h('p.blurb', F.from + '。' + F.sail + '。'), h('p.meta', h('span', frameLine(sel))), h('p.note', r.d + '。'),
    h('div.readings', [['攻击', Math.round(r.atk * stats.atk)], ['生命', Math.round(r.hp * Math.round(stats.hp))], ['移速', (17 * r.spd * (1 + (stats.k.spdP || 0))).toFixed(1)]].map(([k,v]) => h('span',k,h('b',v)))),
    h('div.skill', h('b', F.skill.n), h('i', Math.round(F.skill.cd * (1 - (stats.k.skillP || 0)) * 10) / 10 + ' 秒'), h('p', F.skill.d)),
    pilot && h('div.bio', h('b', pilot.n + ' · ' + pilot.hab), h('p', pilot.hd)),
    h('dl', h('dt', '主炮'), h('dd', F.light.n + (stats.k.lightN || 0) + ' 发 · 射程 ' + F.light.rng + ' 米'), h('dt', '重炮'), h('dd', `${form}，${TYPES[F.heavy.type]}`), h('dt', '近战'), h('dd', F.melee >= 1.08 ? '强' : F.melee >= 0.95 ? '一般' : '弱'), own && h('dt', '熟练'), own && h('dd', m >= 5 ? '5 级，伤害 +5%' : `${m} 级，再打 ${MASTERY[m + 1] - n} 场升级，每级伤害 +1%`), h('dt', '战术卡'), h('dd', card ? CARDS[card.preset]?.n || '自定' : CARDS[defaultCard(sel)].n + '（默认）')),
    own ? [h('div.row', [0, 1, 2].map((i) => h('button.btn.sm' + (at === i ? '.on' : ''), { disabled: at === i, onclick: () => { const s = [...p.squad], q = [...p.pilots]; if (at >= 0) { s[at] = s[i]; s[i] = sel; const t = q[at]; q[at] = q[i]; q[i] = t; } else s[i] = sel; put(s, q); } }, at === i ? `${i + 1} 号位` : `换到 ${i + 1} 号`))), h('div.row', h('button.btn', { onclick: () => openCard(sel, () => setSide(info(), true)) }, '改战术卡'), at >= 0 && h('button.btn', { onclick: () => pilots(at) }, '换驾驶者'))]
      : F.get.pages ? h('div.row', h('button.btn.pri', { disabled: p.pages < F.get.pages, onclick: async () => { try { await api('frame', { f: sel }); toast('「' + F.n + '」入库'); sfx('forge'); setMain(list()); setSide(info(), true); } catch (e) { toast(e.message, 1); } } }, `用 ${F.get.pages} 残页拼出图纸`), h('span.note', '现有 ' + p.pages)) : h('p.note', `通关 ${F.get.stage} 后加入。`));
}
function pilots(i) {
  const p = S.p; const close = modal(FRAMES[p.squad[i]].n + ' 的驾驶者', h('div.pilots', h('button.pilot' + (p.pilots[i] ? '' : '.on'), { onclick: () => set('') }, sealOf(''), h('span', h('b', '不安排'), h('i', '没有习惯加成'))), PILOT_IDS.map((id) => { const P = PILOTS[id], ok = pilotOk(p, id), w = p.pilots.indexOf(id); return h('button.pilot' + (w === i ? '.on' : ''), { disabled: !ok, onclick: () => set(id) }, sealOf(id), h('span', h('b', P.n, h('em', P.hab)), h('i', ok ? P.hd : `通关 ${P.need} 后加入`)), w >= 0 && w !== i && h('u', FRAMES[p.squad[w]].n)); })), [], { wide: 1 });
  const set = (id) => { const q = [...p.pilots], w = id ? q.indexOf(id) : -1; if (w >= 0) q[w] = q[i]; q[i] = id; close(); put([...p.squad], q); };
}
