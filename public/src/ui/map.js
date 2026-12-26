// 战役：八卷四十八关。左边选卷和关，右边看这一关值不值得打。
import { h, toast, store } from './dom.js';
import { S, api } from '../net.js';
import { G } from '../game.js';
import { show, setSide, setMain, phone } from './shell.js';
import { modePick, getMode, kindTag, foesOf, gauge, firstGifts, NUM } from './bits.js';
import { unlocked, cleared, frontier, GLOW, glowCap } from '../../shared/economy.js';
import { VOLUMES, STAGES, STAGE, RULES } from '../../shared/stages.js';
import { STORY } from '../../shared/story.js';
import { openStory } from './story.js';

let vol = 0, sel = '';
export function map(id) {
  const p = S.p; if (id && STAGE[id]) { sel = id; vol = STAGE[id].vol; } if (!vol) { const f = frontier(p); sel = f.id; vol = f.vol; }
  G.night.place(vol); G.night.squad(p.squad); G.night.look('map'); show(list(), detail(), { cls: 'maps' }); peek(); if (id && phone()) document.querySelector('.side').classList.add('open');
}
const peek = () => requestAnimationFrame(() => document.querySelector('.vols .on')?.scrollIntoView?.({ block: 'nearest', inline: 'center' }));
function list() {
  const p = S.p, v = VOLUMES[vol - 1], open = (n) => unlocked(p, n + '-1');
  return [h('div.vols', { role: 'tablist', 'aria-label': '卷' }, VOLUMES.map((q) => { const n = STAGES.filter((s) => s.vol === q.id && cleared(p, s.id)).length; return h('button' + (q.id === vol ? '.on' : ''), { role: 'tab', 'aria-selected': q.id === vol, disabled: !open(q.id), onclick: () => { vol = q.id; const L = STAGES.filter((s) => s.vol === vol); sel = (L.find((s) => unlocked(p, s.id) && !cleared(p, s.id)) || L[0]).id; G.night.place(vol); G.night.squad(p.squad); setMain(list()); setSide(detail()); peek(); } }, h('i', NUM[q.id]), h('b', q.n), h('s', open(q.id) ? n + '/6' : '未到')); })),
    h('div.vol', h('h1', v.n), h('p', v.tone), h('p.rule-line', h('b', RULES[v.rule].n), RULES[v.rule].d)),
    h('ol.route', STAGES.filter((s) => s.vol === vol).map((s) => { const ok = unlocked(p, s.id), c = cleared(p, s.id); return h('li' + (c ? '.done' : ok ? '.now' : '.shut') + (s.kind === 'boss' ? '.boss-row' : ''), h('button' + (s.id === sel ? '.on' : ''), { disabled: !ok, onclick: () => { sel = s.id; setMain(list()); setSide(detail(), true); } }, h('i', s.id), h('b', s.n), kindTag(s), h('em', s.lv + ' 级'))); }))];
}
function detail() {
  const p = S.p, st = STAGE[sel], c = cleared(p, sel), ok = unlocked(p, sel), g = gauge(st), gifts = firstGifts(st), can = p.glow >= GLOW.cost, lit = h('input', { type: 'checkbox', checked: store.get('lit', true) && can, disabled: !can, onchange: (e) => store.set('lit', e.target.checked) }), n = Math.min(10, Math.floor(p.glow / GLOW.cost));
  const sweep = async (k) => { try { const r = await api('battle/sweep', { stage: sel, n: k }); G.ui.sweep(r.sum); setSide(detail(), true); } catch (e) { toast(e.message, 1); } };
  return h('div.stage', h('h2', st.id + ' ' + st.n), h('p.blurb', STORY[st.id]?.b || ''),
    h('p.power', h('span', '战力 ', h('b', g.mine)), h('span', '建议 ', h('b', g.want)), h('span.' + g.cls, '胜算' + g.word)),
    h('div.foes', foesOf(st).map((f) => h('span' + (f.mob ? '' : '.big'), f.name, f.n > 1 && h('i', '×' + f.n), h('em', f.arm)))),
    gifts.length > 0 && !c && h('p.gift', h('b', '首次通关'), gifts.join('，')),
    ok ? [modePick(), h('label.lit', lit, h('span', '点亮这场战斗', h('i', can ? `用 ${GLOW.cost} 余辉（现有 ${p.glow}/${glowCap(p)}），掉构件，收益三倍` : '余辉不够，先不点亮也能打'))), h('div.row', h('button.btn.pri.big', { onclick: () => G.play(sel, { lit: lit.checked, mode: getMode() }) }, '出击'), STORY[st.id] && (c || STORY[st.id].a) && h('button.btn', { onclick: () => openStory(st.id, c) }, '看剧情')),
      c && h('div.row', h('button.btn.sm', { disabled: !n, onclick: () => sweep(1) }, '快速放映一次'), n > 1 && h('button.btn.sm', { onclick: () => sweep(n) }, `放映 ${n} 次`), p.route === sel && p.routePinned ? h('span.note', '已固定离线放映') : h('button.btn.sm', { onclick: async () => { try { const r = await api('route', { stage: sel }); toast('离线时会反复放映 ' + sel); if (r.off) G.ui.offline(r.off); setSide(detail(), true); } catch (e) { toast(e.message, 1); } } }, p.route === sel ? '固定离线放映' : '离线放映这里')),
      c && h('p.note', '快速放映由服务器按你的战术卡实际打一遍，输了不扣余辉。')] : h('p.note', '先通关前一关。'));
}
