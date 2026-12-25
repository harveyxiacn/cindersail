// 剧情播放：一次一句，点击或空格继续，随时能跳过。
import { h, fill } from './dom.js';
import { STORY } from '../../shared/story.js';
import { PILOTS } from '../../shared/frames.js';
import { STAGE, VOLUMES } from '../../shared/stages.js';
import { NUM } from './bits.js';
import { sfx } from '../audio.js';

export function play(lines, title) {
  return new Promise((done) => {
    let i = -1, t = 0, full = '', shown = 0; const text = h('p.say'), name = h('b.who'), seal = h('span.seal'), next = h('i.next', '继续'), box = h('div.talk', h('div.tag', seal, name), text, next);
    const w = h('div.story', { role: 'dialog', 'aria-label': '剧情' }, title && h('div.chap', title.map((s, k) => (k ? h('b', s) : h('i', s)))), box, h('button.btn.sm.skip', { onclick: (e) => { e.stopPropagation(); end(); } }, '跳过'));
    const end = () => { clearInterval(timer); removeEventListener('keydown', key, true); w.remove(); done(); };
    const step = () => { if (shown < full.length) { shown = full.length; text.textContent = full; return; } if (++i >= lines.length) return end(); const [who, s] = lines[i], P = PILOTS[who]; full = s; shown = 0; box.classList.toggle('nar', !who); seal.hidden = !P; seal.textContent = P?.seal || ''; name.textContent = P ? P.n : who; text.textContent = ''; sfx('ui'); };
    const key = (e) => { if (e.code === 'Escape') { e.preventDefault(); e.stopPropagation(); end(); } else if (['Space', 'Enter', 'ArrowRight'].includes(e.code)) { e.preventDefault(); e.stopPropagation(); step(); } };
    const timer = setInterval(() => { if (shown < full.length) { shown = Math.min(full.length, shown + 2); text.textContent = full.slice(0, shown); } next.classList.toggle('on', shown >= full.length); }, 34);
    w.addEventListener('click', step); addEventListener('keydown', key, true); document.body.append(w); fill(text); step(); t++;
  });
}
const head = (st) => [`第${NUM[st.vol]}卷 ${VOLUMES[st.vol - 1].n}`, `${st.id} ${st.n}`];
export const before = (id) => (STORY[id]?.a ? play(STORY[id].a, head(STAGE[id])) : Promise.resolve());
export const after = (id) => (STORY[id]?.z ? play(STORY[id].z) : Promise.resolve());
export async function openStory(id, done) { await before(id); if (done) await after(id); }
