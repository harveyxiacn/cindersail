// 开场：新存档或用续灯码接回旧存档。
import { h, toast, modal } from './dom.js';
import { login } from '../net.js';
import { openSettings } from './settings.js';
import { modePick } from './bits.js';

const any = (l) => l[Math.floor(Math.random() * l.length)];
const randomName = () => any('听补守望等寻记数量修点渡追收续') + any('灯潮风帆桅火钟石谷桥穹雪砂星') + any('人者客生翁');
const paths = {
  dice: 'M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2 M8 8h.3M16 8h.3M12 12h.3M8 16h.3M16 16h.3',
  arrow: 'M4 5l7 7-7 7M12 5l7 7-7 7',
  recover: 'M3 11a9 9 0 1 1 2 7M3 4v7h7M12 7v5l3 2',
  tune: 'M3 7h4m4 0h10M3 17h10m4 0h4M7 7a2 2 0 1 0 4 0 2 2 0 1 0-4 0M13 17a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
};
function icon(key) {
  const ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg'), path = document.createElementNS(ns, 'path');
  svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('aria-hidden', 'true');
  path.setAttribute('d', paths[key]); svg.append(path); return svg;
}
export function title(root, done) {
  let busy = false;
  const name = h('input', { id: 'keeper', type: 'text', maxlength: '12', value: randomName(), 'aria-label': '你的名字', autocomplete: 'off',
    onkeydown: (e) => { if (!e.isComposing && e.key === 'Enter') go(); } });
  const btn = h('button.btn.pri.big', { onclick: () => go() }, '点灯出击', icon('arrow'));
  const el = h('section.title',
    h('div.sparks', { 'aria-hidden': 'true' }, Array.from({length: 26}, (_, i) => h('i', {style: { left: (i * 37 % 99) + '%', bottom: (i * 13 % 45) + '%', animationDelay: -(i % 7) + 's', animationDuration: 5 + (i % 6) + 's' }}))),
    h('div.logo', h('h1', '炽帆'), h('p', 'CINDERSAIL')),
    h('div.enter',
      h('label', {for: 'keeper'}, '守塔人的名字'),
      h('div.namefield', name, h('button', { 'aria-label': '随机名字', title: '随机名字', onclick: () => { name.value = randomName(); } }, icon('dice'))),
      modePick(), btn, h('button.link', { onclick: () => code() }, icon('recover'), '我有续灯码')),
    h('button.btn.sm.tset', { onclick: () => openSettings() }, icon('tune'), '设置'));
  root.append(el);
  const go = async (o, close) => {
    if (busy) return;
    const keeper = name.value.normalize('NFC').trim();
    if (!o && !/^[\p{Script=Han}A-Za-z0-9·_-]{2,12}$/u.test(keeper)) {
      toast('名字要 2 到 12 个字，可用汉字、字母、数字和 · _ -', 1); name.focus(); return;
    }
    busy = btn.disabled = true;
    try { const r = await login(o || { name: keeper }); close?.(); el.remove(); done(r, !o); }
    catch (e) { toast(e.message, 1); btn.disabled = busy = false; }
  };
  const code = () => {
    if (busy) return;
    const submit = () => {
      if (!i.value.trim()) toast('请输入续灯码', 1);
      else go({ code: i.value.trim() }, close);
      return false;
    };
    const i = h('input', { type: 'text', 'aria-label': '续灯码', placeholder: '把续灯码粘贴到这里', autocomplete: 'off',
      onkeydown: (e) => { if (!e.isComposing && e.key === 'Enter') submit(); } });
    const close = modal('接回存档', h('div.code', h('p', '续灯码在“设置”里，换设备时用它找回存档。'), h('div', i)), [['取消'], ['接回', submit, 'pri']]); i.focus();
  };
}
