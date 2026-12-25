// 开场：新存档或用续灯码接回旧存档。
import { h, toast, modal } from './dom.js';
import { login } from '../net.js';
import { openSettings } from './settings.js';
const A = '听补守望等寻记数量修点渡追收续'.split(''), B = '灯潮风帆桅火钟石谷桥穹雪砂星'.split(''), C = '人者客生翁'.split('');
const any = (l) => l[Math.floor(Math.random() * l.length)];
export function title(root, done) {
  const name = h('input', { type: 'text', maxlength: '12', value: any(A) + any(B) + any(C), 'aria-label': '你的名字', autocomplete: 'off', onkeydown: (e) => { if (e.key === 'Enter') go(); } }), btn = h('button.btn.pri.big', { onclick: () => go() }, '点灯');
  const el = h('section.title', h('div.logo', h('h1', '炽帆'), h('p', 'CINDERSAIL')), h('p.pitch', '机甲靠帆散热，热量越高打得越狠。一场仗，随时能在即时、回合和自动之间切换。'), h('div.enter', h('label', '守塔人的名字', name), btn, h('button.link', { onclick: () => code() }, '我有续灯码')), h('button.btn.sm.tset', { onclick: () => openSettings() }, '设置'));
  root.append(el); let busy = false;
  const go = async (o) => { if (busy) return; busy = true; btn.disabled = true; try { const r = await login(o || { name: name.value }); el.remove(); done(r, !o); } catch (e) { toast(e.message, 1); btn.disabled = false; busy = false; } };
  const code = () => { const i = h('input', { type: 'text', 'aria-label': '续灯码', placeholder: '把续灯码粘贴到这里', autocomplete: 'off' }); modal('接回存档', h('div.code', h('p', '续灯码在“设置”里，换设备时用它找回存档。'), h('div', i)), [['取消'], ['接回', () => { go({ code: i.value.trim() }); }, 'pri']]); i.focus(); };
}
