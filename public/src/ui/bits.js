// 各页面共用的小部件。
import { h, store } from './dom.js';
import { S } from '../net.js';
import { FRAMES, PILOTS, ROLES, TYPES, ARMORS } from '../../shared/frames.js';
import { STAGE, KINDS, RULES, VOLUMES } from '../../shared/stages.js';
import { MOBS } from '../../shared/enemies.js';
import { RARITY, SLOTS, MAKERS, RELICS, AFFIX, CRAFT, itemName, itemPower } from '../../shared/gear.js';
import { atkBase, statsOf, stagePower } from '../../shared/economy.js';
import { defOf } from '../../shared/kernel.js';
import { sfx } from '../audio.js';

export const NUM = ['零', '一', '二', '三', '四', '五', '六', '七', '八'];
export const MODE_INFO = [['亲驾', '即时', '亲自驾驶，队友自动配合'], ['定格', '回合', '暂停时间，预判后下令'], ['放映', '自动', '按战术卡作战，可快进']];
export const getMode = () => store.get('mode', 0);
// 三选一：战斗模式
export function modePick(onpick) {
  const box = h('div.seg', { role: 'group', 'aria-label': '战斗模式' }), tip = h('p.note', MODE_INFO[getMode()][2] + '。战中可随时切换。');
  const draw = () => [...box.children].forEach((b, i) => { b.classList.toggle('on', i === getMode()); b.setAttribute('aria-pressed', i === getMode()); });
  MODE_INFO.forEach(([a, b, d], i) => box.append(h('button', { onclick: () => { store.set('mode', i); tip.textContent = d + '。战中可随时切换。'; draw(); sfx('ui'); onpick?.(i); } }, h('b', a), h('i', b)))); draw(); return h('div.modepick', box, tip);
}
export const sealOf = (pid) => h('span.seal', PILOTS[pid]?.seal || '空');
export const frameLine = (f) => { const F = FRAMES[f]; return `${ROLES[F.role].n} · 主炮${TYPES[F.light.type]} · 重炮${TYPES[F.heavy.type]}`; };
export const pct = (v) => (v > 0 ? '+' : '') + Math.round(v * 1000) / 10 + '%';

// 构件
export const color = (r) => RARITY[r].c;
export const mainStat = (it) => { const v = itemPower({ ...it, lv: Math.min(it.lv, S.p.lv + 2) }, atkBase); return SLOTS[it.slot].main === 'atk' ? '攻击 ' + Math.round(v) : '生命 ' + Math.round(v * 12); };
export function itemRow(it, o = {}) {
  const d = o.diff; return h((o.onclick ? 'button.item' : 'div.item') + (o.on ? '.on' : ''), { style: { '--r': color(it.r) }, onclick: o.onclick }, h('i.pip'), h('span', h('b', itemName(it), it.plus ? h('em', ' +' + it.plus) : null), h('small', `${RARITY[it.r].n} · ${it.lv} 级 · ${mainStat(it)}`)), o.worn && h('u', '装着'), it.lock && h('u', '锁'), d !== undefined && d !== 0 && !o.worn && h('strong' + (d > 0 ? '.good' : '.bad'), (d > 0 ? '+' : '') + d));
}
export const affixText = ([a, q]) => { const A = AFFIX[a]; return [A[0], pct(A[1] * q), Math.round(q * 100)]; };
export const craftText = (it) => [it.relic && RELICS[it.relic].d, it.craft != null && CRAFT[it.slot][it.craft].slice(0, 2).join('：')].filter(Boolean).join('。');
export const makerOf = (it) => (it.relic ? null : MAKERS[it.maker]);
export const powerWith = (it) => statsOf(S.p, it).power - statsOf(S.p).power;

// 关卡
export const stageTitle = (st) => `${st.id} ${st.n}`;
export const volOf = (st) => VOLUMES[st.vol - 1];
export const kindTag = (st) => h('span.kind.k-' + st.kind, KINDS[st.kind]);
export function foesOf(st) { const m = new Map(); for (const w of st.waves) for (const [id, n] of w) m.set(id, (m.get(id) || 0) + n); return [...m].map(([id, n]) => { const D = defOf(id); return { id, n, name: D.n, arm: ARMORS[D.arm], mob: !!MOBS[id] }; }); }
export function gauge(st) { const mine = statsOf(S.p).power, want = stagePower(st.lv), r = mine / want; return { mine, want, r, word: r >= 1.15 ? '高' : r >= 0.9 ? '过半' : r >= 0.7 ? '不大' : '很低', cls: r >= 0.9 ? 'good' : r >= 0.7 ? 'warn' : 'bad' }; }
export function firstGifts(st) { const out = []; for (const f in FRAMES) if (FRAMES[f].get.stage === st.id) out.push('机体 ' + FRAMES[f].n); for (const id in PILOTS) if (PILOTS[id].need === st.id) out.push('驾驶者 ' + PILOTS[id].n); const b = st.kind === 'boss' && RELICS[st.waves[0][0][0]]; if (b) out.push('图纸 ' + b.n); return out; }
export { STAGE, RULES };

// 对比的是整队实际穿戴后的属性，包含等级限制和套装。
export function compareGear(next) {
  const base = statsOf(S.p), changes = [];
  for (const [id, maker] of Object.entries(MAKERS)) for (const [n, key] of [[2, 'two'], [4, 'four']]) {
    const on = next.sets[id] >= n;
    if (on === (base.sets[id] >= n)) continue;
    changes.push(h('p.' + (on ? 'good' : 'bad'), (on ? '激活 ' : '失去 ') + maker.n + ' ' + n + ' 件 · ' + maker[key][0]));
  }
  return h('div.comparison',
    h('div.readings', [['power', '战力'], ['atk', '攻击'], ['hp', '生命']].map(([key, n]) => {
      const value = Math.round(next[key]), d = value - Math.round(base[key]);
      return h('span', n, h('b', value), h('i' + (d > 0 ? '.good' : d < 0 ? '.bad' : ''), d ? (d > 0 ? '+' : '') + d : '不变'));
    })), changes);
}
