// 战术卡编辑：从上往下看，第一条成立的规则生效。
import { h, fill, modal, toast } from './dom.js';
import { S, api } from '../net.js';
import { CARDS, CONDS, ORDERS, TSEL, PSEL, defaultCard } from '../../shared/orders.js';
import { FRAMES } from '../../shared/frames.js';
import { sfx } from '../audio.js';
const pick = (map, v, on, label) => h('select', { 'aria-label': label, onchange: (e) => on(e.target.value) }, Object.entries(map).map(([k, n]) => h('option', { value: k, selected: k === v }, typeof n === 'string' ? n : n.n)));
export function openCard(f, done) {
  const src = S.p.cards[f] || CARDS[defaultCard(f)], c = { t: src.t, p: src.p, preset: src.preset, rules: src.rules.map((r) => ({ ...r })) }, box = h('div.card-ed'), O = Object.fromEntries(Object.entries(ORDERS).filter(([k]) => k !== 'move'));
  const num = (r, k, d, label) => h('input.num', { type: 'number', min: '0', max: '100', value: String(r[k] ?? d), 'aria-label': label, onchange: (e) => { r[k] = Math.max(0, Math.min(100, Math.round(+e.target.value || 0))); c.preset = undefined; } });
  const draw = () => fill(box,
    h('div.row', h('span', '套用'), Object.entries(CARDS).map(([k, q]) => h('button.chip', { title: q.d, onclick: () => { c.t = q.t; c.p = q.p; c.preset = k; c.rules = q.rules.map((r) => ({ ...r })); draw(); sfx('ui'); } }, q.n))),
    h('div.row', h('label', '先打 ', pick(TSEL, c.t, (v) => { c.t = v; }, '目标')), h('label', '部位 ', pick(PSEL, c.p, (v) => { c.p = v; }, '部位'))),
    h('p.note', '从上往下看，第一条成立的规则生效。'),
    h('ol.rules-ed', c.rules.map((r, i) => h('li', h('i', i + 1), pick(CONDS, r.c, (v) => { r.c = v; r.v = CONDS[v].def || 0; draw(); }, '条件'), CONDS[r.c].def !== undefined ? h('span', num(r, 'v', CONDS[r.c].def, '数值'), CONDS[r.c].u || '') : h('span'), h('b', '就'), pick(O, r.o, (v) => { r.o = v; if (v === 'vent') r.a = 40; draw(); }, '动作'), r.o === 'vent' ? h('span', '到', num(r, 'a', 40, '散热到')) : h('span'),
      h('span.mv', h('button', { 'aria-label': '上移', disabled: !i, onclick: () => { c.rules.splice(i - 1, 0, c.rules.splice(i, 1)[0]); draw(); } }, '↑'), h('button', { 'aria-label': '下移', disabled: i === c.rules.length - 1, onclick: () => { c.rules.splice(i + 1, 0, c.rules.splice(i, 1)[0]); draw(); } }, '↓'), h('button', { 'aria-label': '删除', disabled: c.rules.length < 2, onclick: () => { c.rules.splice(i, 1); draw(); } }, '×'))))),
    c.rules.length < 8 && h('button.btn.sm', { onclick: () => { c.rules.splice(Math.max(0, c.rules.length - 1), 0, { c: 'heat', v: 60, o: 'press' }); draw(); } }, '加一条规则'));
  draw(); const save = async (card) => { try { await api('card', { f, card }); toast('战术卡已保存'); done?.(); } catch (e) { toast(e.message, 1); } };
  modal(FRAMES[f].n + ' 的战术卡', box, [['恢复默认', () => save(null)], ['保存', () => save(c), 'pri']], { wide: 1 });
}
